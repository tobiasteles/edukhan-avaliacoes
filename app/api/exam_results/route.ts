import { count, desc, inArray } from "drizzle-orm";
import { ownedAttemptIds } from "@/lib/scope";
import { NextResponse } from "next/server";
import db from "@/db/drizzle";
import { examEvents, examResults } from "@/db/schema";
import { handle, HttpError, listResponse, readJson } from "@/lib/http";
import { requireAdmin, requireStaff } from "@/lib/session";
import { resultInput } from "@/lib/validators";

export const GET = handle(async () => {
  const user = await requireStaff();
  const data = await db.query.examResults.findMany({
    where: user.role === "admin" ? undefined : inArray(examResults.examAttemptId, ownedAttemptIds(user)),
    orderBy: [desc(examResults.id)],
    with: { examAttempt: { with: { students: true, exam: true } } },
  });

  // Nº de eventos de foco (saiu da aba etc.) por tentativa, para o professor avaliar.
  const attemptIds = data.map((r) => r.examAttemptId);
  const events = attemptIds.length
    ? await db
        .select({ attemptId: examEvents.examAttemptId, total: count() })
        .from(examEvents)
        .where(inArray(examEvents.examAttemptId, attemptIds))
        .groupBy(examEvents.examAttemptId)
    : [];
  const leaves = new Map(events.map((e) => [e.attemptId, e.total]));

  const rows = data.map((item) => ({
    id: item.id,
    examAttemptId: item.examAttemptId,
    score: item.score,
    createdAt: item.createdAt,
    startedAt: item.examAttempt?.startedAt,
    completedAt: item.completedAt,
    studentName: item.examAttempt?.students?.name || "Não encontrado",
    examTitle: item.examAttempt?.exam?.title || "Prova não encontrada",
    focusEvents: leaves.get(item.examAttemptId) ?? 0,
  }));
  return listResponse("exam_results", rows);
});

// Lançar/editar/excluir notas manualmente é restrito ao admin.
export const POST = handle(async (req) => {
  await requireAdmin();
  const body = resultInput.parse(await readJson(req));
  const [created] = await db
    .insert(examResults)
    .values({ ...body, completedAt: body.completedAt ?? new Date() })
    .onConflictDoNothing({ target: examResults.examAttemptId })
    .returning();
  if (!created) throw new HttpError(409, "Já existe resultado para esta tentativa");
  return NextResponse.json(created, { status: 201 });
});
