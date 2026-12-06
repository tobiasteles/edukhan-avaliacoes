import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import db from "@/db/drizzle";
import { questions } from "@/db/schema";
import { handle, parseId, readJson } from "@/lib/http";
import { assertExam, assertQuestion } from "@/lib/scope";
import { requireStaff } from "@/lib/session";
import { questionInput } from "@/lib/validators";

type P = { questionId: string };

export const GET = handle<P>(async (_req, { params }) => {
  const user = await requireStaff();
  return NextResponse.json(await assertQuestion(user, parseId((await params).questionId)));
});

export const PUT = handle<P>(async (req, { params }) => {
  const user = await requireStaff();
  const id = parseId((await params).questionId);
  await assertQuestion(user, id);
  const body = questionInput.partial().parse(await readJson(req));
  if (body.examId) await assertExam(user, body.examId); // não mover para prova alheia
  const [updated] = await db.update(questions).set(body).where(eq(questions.id, id)).returning();
  return NextResponse.json(updated);
});

export const DELETE = handle<P>(async (_req, { params }) => {
  const user = await requireStaff();
  const id = parseId((await params).questionId);
  await assertQuestion(user, id);
  const [deleted] = await db.delete(questions).where(eq(questions.id, id)).returning();
  return NextResponse.json(deleted);
});
