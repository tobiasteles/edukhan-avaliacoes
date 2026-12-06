import { desc, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import db from "@/db/drizzle";
import { questionOptions } from "@/db/schema";
import { handle, listResponse, readJson } from "@/lib/http";
import { assertQuestion, ownedQuestionIds } from "@/lib/scope";
import { requireStaff } from "@/lib/session";
import { optionInput } from "@/lib/validators";

export const GET = handle(async () => {
  const user = await requireStaff();
  const data = await db.query.questionOptions.findMany({
    where:
      user.role === "admin"
        ? undefined
        : inArray(questionOptions.questionId, ownedQuestionIds(user)),
    orderBy: [desc(questionOptions.id)],
  });
  return listResponse("question_options", data);
});

export const POST = handle(async (req) => {
  const user = await requireStaff();
  const body = optionInput.parse(await readJson(req));
  await assertQuestion(user, body.questionId);
  const [created] = await db.insert(questionOptions).values(body).returning();
  return NextResponse.json(created, { status: 201 });
});
