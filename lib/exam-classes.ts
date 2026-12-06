import { inArray } from "drizzle-orm";
import db from "@/db/drizzle";
import { examClasses } from "@/db/schema";

/** Acrescenta `classIds` (turmas liberadas) a cada prova, como o painel espera. */
export async function withClassIds<T extends { id: number }>(rows: T[]) {
  if (rows.length === 0) return [];
  const links = await db
    .select()
    .from(examClasses)
    .where(inArray(examClasses.examId, rows.map((r) => r.id)));
  return rows.map((r) => ({
    ...r,
    classIds: links.filter((l) => l.examId === r.id).map((l) => l.classId),
  }));
}
