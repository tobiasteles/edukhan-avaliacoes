"use server";

import { and, eq } from "drizzle-orm";
import db from "@/db/drizzle";
import { examAnswers, examAttempts } from "@/db/schema";
import { finalizeAttempt, getDeadline } from "@/lib/exam-service";
import { requireStudent } from "@/lib/session";

// Carrega a prova para uma tentativa. O examId vem SEMPRE da tentativa (nunca da URL)
// e o gabarito (isCorrect) nunca é selecionado.
export async function getExamWithQuestions(attemptId: number) {
  const user = await requireStudent();

  const attempt = await db.query.examAttempts.findFirst({
    where: and(eq(examAttempts.id, attemptId), eq(examAttempts.studentId, user.id)),
    with: {
      exam: {
        with: {
          questions: {
            orderBy: (q, { asc }) => [asc(q.order)],
            with: {
              options: {
                columns: { id: true, content: true, imageSrc: true },
                orderBy: (o, { asc }) => [asc(o.id)],
              },
            },
          },
        },
      },
    },
  });

  if (!attempt) return { status: "notfound" as const };
  if (attempt.completedAt) return { status: "done" as const };

  const deadline = getDeadline(attempt, attempt.exam);
  if (!attempt.exam.isActive || new Date() >= deadline) {
    await finalizeAttempt(attempt.id);
    return { status: "done" as const };
  }

  const saved = await db.query.examAnswers.findMany({
    where: eq(examAnswers.examAttemptId, attempt.id),
  });

  return {
    status: "ok" as const,
    attempt: { id: attempt.id, examId: attempt.examId },
    expiresAt: deadline.toISOString(),
    serverNow: Date.now(),
    exam: {
      id: attempt.exam.id,
      title: attempt.exam.title,
      description: attempt.exam.description ?? undefined,
      questions: attempt.exam.questions.map((q) => ({
        id: q.id,
        content: q.content,
        imageSrc: q.imageSrc ?? undefined,
        options: q.options.map((o) => ({
          id: o.id,
          content: o.content,
          imageSrc: o.imageSrc ?? undefined,
        })),
      })),
    },
    saved: saved.map((a) => ({
      questionId: a.questionId,
      optionId: a.optionId,
      marked: a.markedForReview,
    })),
  };
}
