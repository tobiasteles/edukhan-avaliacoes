import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import db from "@/db/drizzle";
import { students } from "@/db/schema";
import { handle, HttpError, readJson } from "@/lib/http";
import { assertClass, assertStudent } from "@/lib/scope";
import { destroySessionsFor, requireStaff } from "@/lib/session";
import { studentInput } from "@/lib/validators";

type P = { studentId: string };

export const GET = handle<P>(async (_req, { params }) => {
  const user = await requireStaff();
  const { studentId } = await params;
  const { codeHash: _omit, ...data } = await assertStudent(user, studentId);
  return NextResponse.json({ ...data, id: data.userId });
});

export const PUT = handle<P>(async (req, { params }) => {
  const user = await requireStaff();
  const { studentId } = await params;
  await assertStudent(user, studentId);
  const body = studentInput.partial().parse(await readJson(req));
  if (body.classId) await assertClass(user, body.classId); // não mover para turma alheia
  if (body.classId === null && user.role !== "admin") throw new HttpError(400, "Escolha uma turma");
  const [updated] = await db
    .update(students)
    .set(body)
    .where(eq(students.userId, studentId))
    .returning({ userId: students.userId, name: students.name, active: students.active, classId: students.classId });
  if (!updated) throw new HttpError(404, "Falha ao atualizar");
  if (body.active === false) await destroySessionsFor(studentId);
  return NextResponse.json({ ...updated, id: updated.userId });
});

export const DELETE = handle<P>(async (_req, { params }) => {
  const user = await requireStaff();
  const { studentId } = await params;
  await assertStudent(user, studentId);
  const [deleted] = await db
    .delete(students)
    .where(eq(students.userId, studentId))
    .returning({ userId: students.userId });
  if (!deleted) throw new HttpError(404, "Falha ao deletar");
  await destroySessionsFor(studentId);
  return NextResponse.json({ id: deleted.userId });
});
