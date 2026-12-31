import { desc, eq, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import db from "@/db/drizzle";
import { questionOptions, questions } from "@/db/schema";
import { handle, listResponse, readJson } from "@/lib/http";
import { assertExam, ownedExamIds } from "@/lib/scope";
import { requireStaff } from "@/lib/session";
import { questionWithOptions } from "@/lib/validators";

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
  const { alternativas, correta, ...body } = questionWithOptions.parse(await readJson(req));
  await assertExam(user, body.examId);
  const [created] = await db.insert(questions).values(body).returning();
  if (alternativas) {
    const opcoes = alternativas.flatMap((content, i) =>
      content ? [{ questionId: created.id, content, isCorrect: i === correta }] : []
    );
    try {
      await db.insert(questionOptions).values(opcoes);
    } catch (error) {
      // não deixa uma questão sem alternativas para trás
      await db.delete(questions).where(eq(questions.id, created.id));
      throw error;
    }
  }
  return NextResponse.json(created, { status: 201 });
});
