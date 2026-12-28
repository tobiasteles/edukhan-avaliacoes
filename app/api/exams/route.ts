import { desc } from "drizzle-orm";
import { NextResponse } from "next/server";
import db from "@/db/drizzle";
import { examClasses, exams } from "@/db/schema";
import { withClassIds } from "@/lib/exam-classes";
import { handle, listResponse, readJson } from "@/lib/http";
import { assertClasses, examOwner } from "@/lib/scope";
import { requireStaff } from "@/lib/session";
import { examInput } from "@/lib/validators";

export const GET = handle(async () => {
  const user = await requireStaff();
  const data = await db.query.exams.findMany({
    where: examOwner(user),
    orderBy: [desc(exams.id)],
  });
  return listResponse("exams", await withClassIds(data));
});

export const POST = handle(async (req) => {
  const user = await requireStaff();
  const { classIds, ...body } = examInput.parse(await readJson(req));
  const ids = await assertClasses(user, classIds ?? []);
  const [created] = await db
    .insert(exams)
    .values({ ...body, ownerId: user.id })
    .returning();
  if (ids.length) {
    await db.insert(examClasses).values(ids.map((classId) => ({ examId: created.id, classId })));
  }
  return NextResponse.json({ ...created, classIds: ids }, { status: 201 });
});
