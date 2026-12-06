// Escopo por dono: admin enxerga tudo; professor só o que é dele.
// Recurso de outro professor responde 404 (não revela que o ID existe).
import { and, eq, inArray, type SQL } from "drizzle-orm";
import db from "@/db/drizzle";
import {
  classes,
  examAttempts,
  examResults,
  exams,
  questionOptions,
  questions,
  students,
} from "@/db/schema";
import { HttpError } from "@/lib/http";
import type { SessionUser } from "@/lib/session";

const isAdmin = (u: SessionUser) => u.role === "admin";
const notFound = (what: string) => new HttpError(404, `${what} não encontrado(a)`);

export const examOwner = (u: SessionUser): SQL | undefined =>
  isAdmin(u) ? undefined : eq(exams.ownerId, u.id);
export const classOwner = (u: SessionUser): SQL | undefined =>
  isAdmin(u) ? undefined : eq(classes.ownerId, u.id);

/** Subconsultas usadas para filtrar listas. */
export const ownedExamIds = (u: SessionUser) =>
  db.select({ id: exams.id }).from(exams).where(examOwner(u));
export const ownedClassIds = (u: SessionUser) =>
  db.select({ id: classes.id }).from(classes).where(classOwner(u));
export const ownedQuestionIds = (u: SessionUser) =>
  db.select({ id: questions.id }).from(questions).where(inArray(questions.examId, ownedExamIds(u)));
export const ownedAttemptIds = (u: SessionUser) =>
  db
    .select({ id: examAttempts.id })
    .from(examAttempts)
    .where(inArray(examAttempts.examId, ownedExamIds(u)));

export async function assertExam(u: SessionUser, examId: number) {
  const exam = await db.query.exams.findFirst({
    where: and(eq(exams.id, examId), examOwner(u)),
  });
  if (!exam) throw notFound("Prova");
  return exam;
}

export async function assertClass(u: SessionUser, classId: number) {
  const row = await db.query.classes.findFirst({
    where: and(eq(classes.id, classId), classOwner(u)),
  });
  if (!row) throw notFound("Turma");
  return row;
}

export async function assertClasses(u: SessionUser, ids: number[]) {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return unique;
  const rows = await db
    .select({ id: classes.id })
    .from(classes)
    .where(and(inArray(classes.id, unique), classOwner(u)));
  if (rows.length !== unique.length) throw notFound("Turma");
  return unique;
}

export async function assertQuestion(u: SessionUser, questionId: number) {
  const [row] = await db
    .select({ q: questions })
    .from(questions)
    .innerJoin(exams, eq(exams.id, questions.examId))
    .where(and(eq(questions.id, questionId), examOwner(u)))
    .limit(1);
  if (!row) throw notFound("Questão");
  return row.q;
}

export async function assertOption(u: SessionUser, optionId: number) {
  const [row] = await db
    .select({ o: questionOptions })
    .from(questionOptions)
    .innerJoin(questions, eq(questions.id, questionOptions.questionId))
    .innerJoin(exams, eq(exams.id, questions.examId))
    .where(and(eq(questionOptions.id, optionId), examOwner(u)))
    .limit(1);
  if (!row) throw notFound("Alternativa");
  return row.o;
}

export async function assertStudent(u: SessionUser, studentId: string) {
  const [row] = await db
    .select({ s: students })
    .from(students)
    .leftJoin(classes, eq(classes.id, students.classId))
    .where(and(eq(students.userId, studentId), classOwner(u)))
    .limit(1);
  if (!row) throw notFound("Aluno");
  return row.s;
}

export async function assertResult(u: SessionUser, resultId: number) {
  const [row] = await db
    .select({ r: examResults })
    .from(examResults)
    .innerJoin(examAttempts, eq(examAttempts.id, examResults.examAttemptId))
    .innerJoin(exams, eq(exams.id, examAttempts.examId))
    .where(and(eq(examResults.id, resultId), examOwner(u)))
    .limit(1);
  if (!row) throw notFound("Resultado");
  return row.r;
}
