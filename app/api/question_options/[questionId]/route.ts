import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import db from "@/db/drizzle";
import { questionOptions } from "@/db/schema";
import { handle, parseId, readJson } from "@/lib/http";
import { assertOption, assertQuestion } from "@/lib/scope";
import { requireStaff } from "@/lib/session";
import { optionInput } from "@/lib/validators";

// O segmento [questionId] guarda, na verdade, o ID da OPÇÃO (nome mantido por compatibilidade).
type P = { questionId: string };

export const GET = handle<P>(async (_req, { params }) => {
  const user = await requireStaff();
  return NextResponse.json(await assertOption(user, parseId((await params).questionId)));
});

export const PUT = handle<P>(async (req, { params }) => {
  const user = await requireStaff();
  const id = parseId((await params).questionId);
  await assertOption(user, id);
  const body = optionInput.partial().parse(await readJson(req));
  if (body.questionId) await assertQuestion(user, body.questionId);
  const [updated] = await db
    .update(questionOptions)
    .set(body)
    .where(eq(questionOptions.id, id))
    .returning();
  return NextResponse.json(updated);
});

export const DELETE = handle<P>(async (_req, { params }) => {
  const user = await requireStaff();
  const id = parseId((await params).questionId);
  await assertOption(user, id);
  const [deleted] = await db.delete(questionOptions).where(eq(questionOptions.id, id)).returning();
  return NextResponse.json(deleted);
});
