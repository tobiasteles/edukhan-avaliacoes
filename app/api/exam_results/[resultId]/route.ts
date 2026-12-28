import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import db from "@/db/drizzle";
import { examResults } from "@/db/schema";
import { handle, HttpError, parseId, readJson } from "@/lib/http";
import { assertResult } from "@/lib/scope";
import { requireAdmin, requireStaff } from "@/lib/session";
import { resultInput } from "@/lib/validators";

type P = { resultId: string };

export const GET = handle<P>(async (_req, { params }) => {
  const user = await requireStaff();
  const id = parseId((await params).resultId);
  return NextResponse.json(await assertResult(user, id));
});

export const PUT = handle<P>(async (req, { params }) => {
  await requireAdmin();
  const id = parseId((await params).resultId);
  // Só nota e data podem ser ajustadas; a tentativa vinculada é imutável.
  const body = resultInput.pick({ score: true, completedAt: true }).partial().parse(await readJson(req));
  const [updated] = await db.update(examResults).set(body).where(eq(examResults.id, id)).returning();
  if (!updated) throw new HttpError(404, "Não encontrado");
  return NextResponse.json(updated);
});

export const DELETE = handle<P>(async (_req, { params }) => {
  await requireAdmin();
  const id = parseId((await params).resultId);
  const [deleted] = await db.delete(examResults).where(eq(examResults.id, id)).returning();
  if (!deleted) throw new HttpError(404, "Não encontrado");
  return NextResponse.json(deleted);
});
