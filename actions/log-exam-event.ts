"use server";

import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import db from "@/db/drizzle";
import { examAttempts, examEvents } from "@/db/schema";
import { rateLimit } from "@/lib/rate-limit";
import { requireStudent } from "@/lib/session";
import { examEventTypes } from "@/lib/validators";

const input = z.object({
  attemptId: z.number().int().positive(),
  type: z.enum(examEventTypes),
});

export async function logExamEvent(data: z.input<typeof input>) {
  const user = await requireStudent();
  const { attemptId, type } = input.parse(data);
  if (!(await rateLimit(`event:${attemptId}`, 60, 600))) return;

  const attempt = await db.query.examAttempts.findFirst({
    where: and(
      eq(examAttempts.id, attemptId),
      eq(examAttempts.studentId, user.id),
      isNull(examAttempts.completedAt)
    ),
  });
  if (!attempt) return;

  await db.insert(examEvents).values({ examAttemptId: attemptId, type });
}
