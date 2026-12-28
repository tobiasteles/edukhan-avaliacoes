"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import db from "@/db/drizzle";
import { examAttempts } from "@/db/schema";
import { getDeadline, persistAnswers, SUBMIT_GRACE_MS } from "@/lib/exam-service";
import { rateLimit } from "@/lib/rate-limit";
import { requireStudent } from "@/lib/session";

const input = z.object({
  attemptId: z.number().int().positive(),
  questionId: z.number().int().positive(),
  optionId: z.number().int().positive().nullable(),
  marked: z.boolean().optional(),
});

export async function saveAnswer(data: z.input<typeof input>) {
  const user = await requireStudent();
  const { attemptId, questionId, optionId, marked } = input.parse(data);

  if (!(await rateLimit(`save:${attemptId}`, 120, 60))) {
    return { ok: false as const, reason: "rate" as const };
  }

  const attempt = await db.query.examAttempts.findFirst({
    where: and(eq(examAttempts.id, attemptId), eq(examAttempts.studentId, user.id)),
    with: { exam: true },
  });
  if (!attempt || attempt.completedAt) return { ok: false as const, reason: "closed" as const };

  const deadline = getDeadline(attempt, attempt.exam);
  if (Date.now() > deadline.getTime() + SUBMIT_GRACE_MS) {
    return { ok: false as const, reason: "expired" as const };
  }

  await persistAnswers(attempt, [{ questionId, optionId, marked }]);
  return { ok: true as const };
}
