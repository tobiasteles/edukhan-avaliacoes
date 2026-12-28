import { and, count, eq, inArray, isNull } from "drizzle-orm";
import db from "@/db/drizzle";
import {
  examAnswers,
  examAttempts,
  examClasses,
  examResults,
  exams,
  questionOptions,
  questions,
  students,
} from "@/db/schema";

type Attempt = typeof examAttempts.$inferSelect;
type Exam = typeof exams.$inferSelect;

/** Tolerância (ms) para latência de rede no envio final. */
export const SUBMIT_GRACE_MS = 60_000;

export function getDeadline(
  attempt: Pick<Attempt, "startedAt" | "expiresAt">,
  exam: Pick<Exam, "durationMinutes">
): Date {
  return (
    attempt.expiresAt ??
    new Date(attempt.startedAt.getTime() + exam.durationMinutes * 60_000)
  );
}

/** Prova disponível para o aluno: ativa E liberada para a turma dele. */
export async function getAvailableExam(userId: string, examId: number) {
  const student = await db.query.students.findFirst({
    where: eq(students.userId, userId),
    columns: { classId: true },
  });
  if (!student?.classId) return undefined;

  const [row] = await db
    .select({ exam: exams })
    .from(exams)
    .innerJoin(examClasses, eq(examClasses.examId, exams.id))
    .where(
      and(
        eq(exams.id, examId),
        eq(exams.isActive, true),
        eq(examClasses.classId, student.classId)
      )
    )
    .limit(1);
  return row?.exam;
}

/** Nota calculada SOMENTE no servidor, a partir das respostas salvas. */
async function computeScore(attemptId: number, examId: number) {
  const [row] = await db
    .select({ total: count() })
    .from(examAnswers)
    .innerJoin(questionOptions, eq(questionOptions.id, examAnswers.optionId))
    .innerJoin(questions, eq(questions.id, examAnswers.questionId))
    .where(
      and(
        eq(examAnswers.examAttemptId, attemptId),
        eq(questionOptions.isCorrect, true),
        eq(questionOptions.questionId, examAnswers.questionId),
        eq(questions.examId, examId)
      )
    );
  return row?.total ?? 0;
}

/** Idempotente: pode ser chamada várias vezes (duplo clique, expiração, retry). */
export async function finalizeAttempt(attemptId: number) {
  const attempt = await db.query.examAttempts.findFirst({
    where: eq(examAttempts.id, attemptId),
    with: { exam: true },
  });
  if (!attempt) return null;

  const now = new Date();
  const deadline = getDeadline(attempt, attempt.exam);
  const completedAt = attempt.completedAt ?? (now > deadline ? deadline : now);
  const score = await computeScore(attempt.id, attempt.examId);

  await db
    .update(examAttempts)
    .set({ completedAt })
    .where(and(eq(examAttempts.id, attemptId), isNull(examAttempts.completedAt)));

  await db
    .insert(examResults)
    .values({ examAttemptId: attemptId, score, completedAt })
    .onConflictDoNothing({ target: examResults.examAttemptId });

  return score;
}

type AnswerInput = {
  questionId: number;
  optionId: number | null;
  marked?: boolean;
};

/** Grava respostas validando que questão/opção pertencem ao exame da tentativa. */
export async function persistAnswers(
  attempt: Pick<Attempt, "id" | "examId">,
  answers: AnswerInput[]
) {
  if (answers.length === 0) return;

  const optionIds = answers
    .map((a) => a.optionId)
    .filter((v): v is number => v !== null);

  const examQuestions = await db
    .select({ id: questions.id })
    .from(questions)
    .where(eq(questions.examId, attempt.examId));
  const validQuestions = new Set(examQuestions.map((q) => q.id));

  const optionOwner = new Map<number, number>();
  if (optionIds.length > 0) {
    const rows = await db
      .select({ id: questionOptions.id, questionId: questionOptions.questionId })
      .from(questionOptions)
      .where(inArray(questionOptions.id, optionIds));
    rows.forEach((r) => optionOwner.set(r.id, r.questionId));
  }

  // Última resposta por questão vence; descarta qualquer par inválido.
  const byQuestion = new Map<number, AnswerInput>();
  for (const a of answers) {
    if (!validQuestions.has(a.questionId)) continue;
    if (a.optionId !== null && optionOwner.get(a.optionId) !== a.questionId) continue;
    byQuestion.set(a.questionId, a);
  }
  if (byQuestion.size === 0) return;

  for (const a of byQuestion.values()) {
    await db
      .insert(examAnswers)
      .values({
        examAttemptId: attempt.id,
        questionId: a.questionId,
        optionId: a.optionId,
        markedForReview: a.marked ?? false,
      })
      .onConflictDoUpdate({
        target: [examAnswers.examAttemptId, examAnswers.questionId],
        set: {
          optionId: a.optionId,
          ...(a.marked !== undefined ? { markedForReview: a.marked } : {}),
        },
      });
  }
}

/** Dados da tela de resultado — só para o dono da tentativa. */
export async function getResultForUser(attemptId: number, userId: string) {
  const attempt = await db.query.examAttempts.findFirst({
    where: and(eq(examAttempts.id, attemptId), eq(examAttempts.studentId, userId)),
    with: { exam: true },
  });
  if (!attempt) return { status: "notfound" as const };

  if (!attempt.completedAt) {
    if (new Date() < getDeadline(attempt, attempt.exam)) {
      return { status: "open" as const, examId: attempt.examId };
    }
    await finalizeAttempt(attempt.id);
  }

  let result = await db.query.examResults.findFirst({
    where: eq(examResults.examAttemptId, attempt.id),
  });
  if (!result) {
    await finalizeAttempt(attempt.id);
    result = await db.query.examResults.findFirst({
      where: eq(examResults.examAttemptId, attempt.id),
    });
  }
  if (!result) return { status: "notfound" as const };

  const fresh = await db.query.examAttempts.findFirst({
    where: eq(examAttempts.id, attempt.id),
  });

  const examQuestions = await db.query.questions.findMany({
    where: eq(questions.examId, attempt.examId),
    orderBy: (q, { asc }) => [asc(q.order)],
    with: { options: true },
  });
  const saved = await db.query.examAnswers.findMany({
    where: eq(examAnswers.examAttemptId, attempt.id),
  });
  const savedByQuestion = new Map(saved.map((a) => [a.questionId, a.optionId]));
  const answered = saved.filter((a) => a.optionId !== null).length;

  const [used] = await db
    .select({ total: count() })
    .from(examAttempts)
    .where(
      and(eq(examAttempts.examId, attempt.examId), eq(examAttempts.studentId, userId))
    );

  // O gabarito só sai do servidor se a prova permitir e a tentativa estiver encerrada.
  const review = attempt.exam.showAnswers
    ? examQuestions.map((q) => {
        const selected = savedByQuestion.get(q.id) ?? null;
        const correct = q.options.find((o) => o.isCorrect)?.id ?? null;
        return {
          id: q.id,
          content: q.content,
          imageSrc: q.imageSrc,
          selectedOptionId: selected,
          correctOptionId: correct,
          options: q.options.map((o) => ({
            id: o.id,
            content: o.content,
            imageSrc: o.imageSrc,
          })),
        };
      })
    : null;

  return {
    status: "ok" as const,
    exam: {
      id: attempt.exam.id,
      title: attempt.exam.title,
      maxAttempts: attempt.exam.maxAttempts,
    },
    startedAt: attempt.startedAt,
    completedAt: fresh?.completedAt ?? result.completedAt,
    score: result.score,
    total: examQuestions.length,
    answered,
    attemptsLeft: Math.max(0, attempt.exam.maxAttempts - (used?.total ?? 0)),
    review,
  };
}
