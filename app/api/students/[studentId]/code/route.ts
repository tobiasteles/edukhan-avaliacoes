import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import db from "@/db/drizzle";
import { students } from "@/db/schema";
import { newUniqueCode } from "@/lib/access-code";
import { handle, HttpError } from "@/lib/http";
import { assertStudent } from "@/lib/scope";
import { destroySessionsFor, requireStaff } from "@/lib/session";

type P = { studentId: string };

// Gera um NOVO código e derruba as sessões abertas do aluno.
export const POST = handle<P>(async (_req, { params }) => {
  const user = await requireStaff();
  const { studentId } = await params;
  await assertStudent(user, studentId);
  const { code, hash } = await newUniqueCode();
  const [updated] = await db
    .update(students)
    .set({ codeHash: hash, codeIssuedAt: new Date() })
    .where(eq(students.userId, studentId))
    .returning({ userId: students.userId });
  if (!updated) throw new HttpError(404, "Estudante não encontrado");
  await destroySessionsFor(studentId);
  return NextResponse.json({ code });
});
