"use server";

import { and, count, eq, isNull } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import db from "@/db/drizzle";
import { examAttempts } from "@/db/schema";
import { finalizeAttempt, getAvailableExam, getDeadline } from "@/lib/exam-service";
import { rateLimit } from "@/lib/rate-limit";
import { requireStudent } from "@/lib/session";

export async function startExam(examIdInput: number): Promise<{ error: string } | never> {
  const user = await requireStudent();
  const examId = z.number().int().positive().parse(examIdInput);

  if (!(await rateLimit(`start:${user.id}`, 20, 60))) {
    return { error: "Muitas tentativas. Aguarde um minuto." };
  }

  const exam = await getAvailableExam(user.id, examId);
  if (!exam) return { error: "Esta prova não está disponível." };

  const open = await db.query.examAttempts.findFirst({
    where: and(
      eq(examAttempts.examId, examId),
      eq(examAttempts.studentId, user.id),
      isNull(examAttempts.completedAt)
    ),
  });

  if (open) {
    if (new Date() < getDeadline(open, exam)) {
      redirect(`/exam/${examId}/attempt/${open.id}/take`);
    }
    await finalizeAttempt(open.id); // expirada: encerra e conta como tentativa usada
  }

  const [used] = await db
    .select({ total: count() })
    .from(examAttempts)
    .where(and(eq(examAttempts.examId, examId), eq(examAttempts.studentId, user.id)));
  if ((used?.total ?? 0) >= exam.maxAttempts) {
    return { error: "Você já usou todas as tentativas desta prova." };
  }

  const expiresAt = new Date(Date.now() + exam.durationMinutes * 60_000);
  const [created] = await db
    .insert(examAttempts)
    .values({ studentId: user.id, examId, expiresAt })
    .onConflictDoNothing()
    .returning({ id: examAttempts.id });

  // Corrida (duplo clique): o índice único barrou a 2ª; reaproveita a aberta.
  const attemptId =
    created?.id ??
    (
      await db.query.examAttempts.findFirst({
        where: and(
          eq(examAttempts.examId, examId),
          eq(examAttempts.studentId, user.id),
          isNull(examAttempts.completedAt)
        ),
      })
    )?.id;
  if (!attemptId) return { error: "Não foi possível iniciar a prova." };

  redirect(`/exam/${examId}/attempt/${attemptId}/take`);
}
