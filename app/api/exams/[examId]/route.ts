import { and, eq, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import db from "@/db/drizzle";
import { examClasses, exams } from "@/db/schema";
import { withClassIds } from "@/lib/exam-classes";
import { handle, parseId, readJson } from "@/lib/http";
import { assertClasses, assertExam, ownedClassIds } from "@/lib/scope";
import { requireStaff } from "@/lib/session";
import { examInput } from "@/lib/validators";

type P = { examId: string };

export const GET = handle<P>(async (_req, { params }) => {
  const user = await requireStaff();
  const exam = await assertExam(user, parseId((await params).examId));
  const [data] = await withClassIds([exam]);
  return NextResponse.json(data);
});

export const PUT = handle<P>(async (req, { params }) => {
  const user = await requireStaff();
  const id = parseId((await params).examId);
  await assertExam(user, id);
  const { classIds, ...body } = examInput.partial().parse(await readJson(req));

  const [updated] = await db.update(exams).set(body).where(eq(exams.id, id)).returning();

  if (classIds) {
    const ids = await assertClasses(user, classIds);
    // Professor só altera os vínculos com as PRÓPRIAS turmas; admin altera todos.
    await db
      .delete(examClasses)
      .where(
        and(
          eq(examClasses.examId, id),
          user.role === "admin" ? undefined : inArray(examClasses.classId, ownedClassIds(user))
        )
      );
    if (ids.length) {
      await db
        .insert(examClasses)
        .values(ids.map((classId) => ({ examId: id, classId })))
        .onConflictDoNothing();
    }
  }
  const [data] = await withClassIds([updated]);
  return NextResponse.json(data);
});

export const DELETE = handle<P>(async (_req, { params }) => {
  const user = await requireStaff();
  const id = parseId((await params).examId);
  await assertExam(user, id);
  const [deleted] = await db.delete(exams).where(eq(exams.id, id)).returning();
  return NextResponse.json(deleted);
});
