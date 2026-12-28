"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import db from "@/db/drizzle";
import { examAttempts } from "@/db/schema";
import {
  finalizeAttempt,
  getDeadline,
  persistAnswers,
  SUBMIT_GRACE_MS,
} from "@/lib/exam-service";
import { rateLimit } from "@/lib/rate-limit";
import { requireStudent } from "@/lib/session";

const input = z.object({
  attemptId: z.number().int().positive(),
  answers: z
    .array(
      z.object({
        questionId: z.number().int().positive(),
        optionId: z.number().int().positive().nullable(),
      })
    )
    .max(500),
});

// Idempotente. A nota é calculada no servidor; o payload só serve para
// "descarregar" respostas pendentes dentro do prazo (+ tolerância).
export async function submitExam(
  attemptIdInput: number,
  answersInput: { questionId: number; optionId: number | null }[]
) {
  const user = await requireStudent();
  const { attemptId, answers } = input.parse({
    attemptId: attemptIdInput,
    answers: answersInput,
  });

  if (!(await rateLimit(`submit:${user.id}`, 15, 60))) {
    throw new Error("Muitas tentativas. Aguarde um instante.");
  }

  const attempt = await db.query.examAttempts.findFirst({
    where: and(eq(examAttempts.id, attemptId), eq(examAttempts.studentId, user.id)),
    with: { exam: true },
  });
  if (!attempt) throw new Error("Tentativa não encontrada");
  if (attempt.completedAt) return { success: true as const };

  const deadline = getDeadline(attempt, attempt.exam);
  if (Date.now() <= deadline.getTime() + SUBMIT_GRACE_MS) {
    await persistAnswers(attempt, answers);
  }

  await finalizeAttempt(attempt.id);
  return { success: true as const };
}
