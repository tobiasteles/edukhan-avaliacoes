import { count, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import db from "@/db/drizzle";
import { classes, students, users } from "@/db/schema";
import { handle, HttpError, parseId, readJson } from "@/lib/http";
import { assertClass } from "@/lib/scope";
import { requireStaff } from "@/lib/session";
import { classInput } from "@/lib/validators";

type P = { classId: string };

export const GET = handle<P>(async (_req, { params }) => {
  const user = await requireStaff();
  return NextResponse.json(await assertClass(user, parseId((await params).classId)));
});

export const PUT = handle<P>(async (req, { params }) => {
  const user = await requireStaff();
  const id = parseId((await params).classId);
  await assertClass(user, id);
  const body = classInput.parse(await readJson(req));

  const set: {
    name: string;
    ownerId?: string;
    unit?: string | null;
    cohort?: string;
    publicReport?: boolean;
  } = { name: body.name };
  if (user.role === "admin") {
    if (body.unit !== undefined) set.unit = body.unit || null;
    if (body.cohort !== undefined) set.cohort = body.cohort;
    if (body.publicReport !== undefined) set.publicReport = body.publicReport;
  }
  if (user.role === "admin" && body.ownerId) {
    const owner = await db.query.users.findFirst({ where: eq(users.id, body.ownerId) });
    if (!owner) throw new HttpError(400, "Professor responsável não encontrado");
    set.ownerId = owner.id;
  }
  const [updated] = await db.update(classes).set(set).where(eq(classes.id, id)).returning();
  return NextResponse.json(updated);
});

export const DELETE = handle<P>(async (_req, { params }) => {
  const user = await requireStaff();
  const id = parseId((await params).classId);
  await assertClass(user, id);
  const [{ total }] = await db.select({ total: count() }).from(students).where(eq(students.classId, id));
  if (total > 0) throw new HttpError(409, "Mova ou remova os alunos antes de excluir a turma.");
  const [deleted] = await db.delete(classes).where(eq(classes.id, id)).returning();
  return NextResponse.json(deleted);
});
