import { desc, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import db from "@/db/drizzle";
import { questions } from "@/db/schema";
import { handle, listResponse, readJson } from "@/lib/http";
import { assertExam, ownedExamIds } from "@/lib/scope";
import { requireStaff } from "@/lib/session";
import { questionInput } from "@/lib/validators";

export const GET = handle(async () => {
  const user = await requireStaff();
  const data = await db.query.questions.findMany({
    where: user.role === "admin" ? undefined : inArray(questions.examId, ownedExamIds(user)),
    orderBy: [desc(questions.id)],
  });
  return listResponse("questions", data);
});

export const POST = handle(async (req) => {
  const user = await requireStaff();
  const body = questionInput.parse(await readJson(req));
  await assertExam(user, body.examId);
  const [created] = await db.insert(questions).values(body).returning();
  return NextResponse.json(created, { status: 201 });
});
