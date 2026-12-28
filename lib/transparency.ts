// Monta o relatório público e ANONIMIZADO a partir do banco.
// Só entram turmas com publicReport = true (autorização explícita do admin).
import { and, count, eq, inArray, isNotNull, ne } from "drizzle-orm";
import db from "@/db/drizzle";
import {
  classes,
  examAnswers,
  examAttempts,
  examResults,
  exams,
  questionOptions,
  questions,
  students,
} from "@/db/schema";
import {
  buildSeriesReport,
  METHOD_NOTES,
  type Cohort,
  type Observation,
} from "@/lib/transparency-stats";

export function minGroupSize() {
  const n = Number(process.env.PUBLIC_MIN_GROUP ?? 5);
  return Number.isFinite(n) ? Math.max(3, Math.floor(n)) : 5;
}

const chunk = <T,>(a: T[], size: number) =>
  Array.from({ length: Math.ceil(a.length / size) }, (_, i) => a.slice(i * size, i * size + size));

export async function buildTransparencyReport(opts: { series?: string } = {}) {
  const k = minGroupSize();

  const rows = await db
    .select({
      attemptId: examAttempts.id,
      studentId: examAttempts.studentId,
      examId: examAttempts.examId,
      series: exams.series,
      round: exams.round,
      unit: classes.unit,
      cohort: classes.cohort,
      score: examResults.score,
    })
    .from(examAttempts)
    .innerJoin(exams, eq(exams.id, examAttempts.examId))
    .innerJoin(examResults, eq(examResults.examAttemptId, examAttempts.id))
    .innerJoin(students, eq(students.userId, examAttempts.studentId))
    .innerJoin(classes, eq(classes.id, students.classId))
    .where(
      and(
        isNotNull(examAttempts.completedAt),
        isNotNull(exams.series),
        ne(exams.series, ""),
        eq(classes.publicReport, true),
        opts.series ? eq(exams.series, opts.series) : undefined
      )
    );

  // Só a PRIMEIRA tentativa concluída de cada aluno em cada prova.
  const firstByKey = new Map<string, (typeof rows)[number]>();
  for (const r of [...rows].sort((a, b) => a.attemptId - b.attemptId)) {
    const key = `${r.studentId}|${r.examId}`;
    if (!firstByKey.has(key)) firstByKey.set(key, r);
  }
  const chosen = [...firstByKey.values()];
  if (chosen.length === 0) {
    return { generatedAt: new Date().toISOString(), minGroupSize: k, method: METHOD_NOTES(k), series: [] };
  }

  // Total de questões por prova e disciplina
  const examIds = [...new Set(chosen.map((c) => c.examId))];
  const totals = await db
    .select({ examId: questions.examId, subject: questions.subject, total: count() })
    .from(questions)
    .where(inArray(questions.examId, examIds))
    .groupBy(questions.examId, questions.subject);
  const examTotal = new Map<number, number>();
  const subjectTotal = new Map<string, number>(); // `${examId}|${subject}`
  for (const t of totals) {
    examTotal.set(t.examId, (examTotal.get(t.examId) ?? 0) + t.total);
    if (t.subject) subjectTotal.set(`${t.examId}|${t.subject}`, t.total);
  }

  // Acertos por tentativa e disciplina
  const correct = new Map<string, number>(); // `${attemptId}|${subject}`
  for (const ids of chunk(chosen.map((c) => c.attemptId), 1000)) {
    const res = await db
      .select({ attemptId: examAnswers.examAttemptId, subject: questions.subject, correct: count() })
      .from(examAnswers)
      .innerJoin(questions, eq(questions.id, examAnswers.questionId))
      .innerJoin(questionOptions, eq(questionOptions.id, examAnswers.optionId))
      .where(
        and(
          inArray(examAnswers.examAttemptId, ids),
          eq(questionOptions.isCorrect, true),
          eq(questionOptions.questionId, examAnswers.questionId)
        )
      )
      .groupBy(examAnswers.examAttemptId, questions.subject);
    for (const r of res) if (r.subject) correct.set(`${r.attemptId}|${r.subject}`, r.correct);
  }

  const bySeries = new Map<string, Observation[]>();
  for (const c of chosen) {
    const total = examTotal.get(c.examId) ?? 0;
    if (!c.series || total === 0) continue;
    const bySubject: Record<string, number> = {};
    for (const subject of ["matematica", "portugues", "outra"]) {
      const st = subjectTotal.get(`${c.examId}|${subject}`);
      if (st) bySubject[subject] = Math.min(100, ((correct.get(`${c.attemptId}|${subject}`) ?? 0) / st) * 100);
    }
    const obs: Observation = {
      studentId: c.studentId,
      unit: c.unit,
      cohort: (c.cohort === "control" ? "control" : "edukhan") as Cohort,
      round: c.round,
      overall: Math.min(100, (c.score / total) * 100),
      bySubject,
    };
    bySeries.set(c.series, [...(bySeries.get(c.series) ?? []), obs]);
  }

  const series = [...bySeries.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, obs]) => buildSeriesReport(key, obs, k));

  return { generatedAt: new Date().toISOString(), minGroupSize: k, method: METHOD_NOTES(k), series };
}
