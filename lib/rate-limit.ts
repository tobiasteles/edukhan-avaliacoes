import { headers } from "next/headers";
import { and, eq, sql } from "drizzle-orm";
import db from "@/db/drizzle";
import { rateLimits } from "@/db/schema";

export async function getClientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    "unknown"
  );
}

const seconds = (n: number) => sql.raw(String(Math.trunc(n)));

/** Registra uma ocorrência e retorna true se ainda está dentro do limite. */
export async function rateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<boolean> {
  const expired = sql`${rateLimits.windowStart} < now() - ${seconds(windowSeconds)} * interval '1 second'`;
  const [row] = await db
    .insert(rateLimits)
    .values({ key, count: 1 })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${expired} then 1 else ${rateLimits.count} + 1 end`,
        windowStart: sql`case when ${expired} then now() else ${rateLimits.windowStart} end`,
      },
    })
    .returning({ count: rateLimits.count });

  // Limpeza oportunista de chaves antigas.
  if (Math.random() < 0.01) {
    await db
      .delete(rateLimits)
      .where(sql`${rateLimits.windowStart} < now() - interval '1 day'`);
  }
  return row.count <= limit;
}

/** Somente consulta: true se a chave já estourou o limite na janela atual. */
export async function isRateLimited(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<boolean> {
  const row = await db.query.rateLimits.findFirst({
    where: and(
      eq(rateLimits.key, key),
      sql`${rateLimits.windowStart} >= now() - ${seconds(windowSeconds)} * interval '1 second'`
    ),
  });
  return !!row && row.count >= limit;
}
