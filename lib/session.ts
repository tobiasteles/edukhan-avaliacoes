// Sessão própria: cookie HttpOnly com token opaco; o banco guarda só o hash.
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt, lt } from "drizzle-orm";
import db from "@/db/drizzle";
import { sessions, students, users } from "@/db/schema";
import { HttpError } from "@/lib/http";

export const SESSION_COOKIE = "edukhan_session";
export const STUDENT_SESSION_SECONDS = 12 * 60 * 60;
export const STAFF_SESSION_SECONDS = 7 * 24 * 60 * 60;

export type Role = "admin" | "teacher" | "student";
export type SessionUser = { id: string; role: Role; name: string };

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(role: Role, subjectId: string, ttlSeconds: number) {
  const token = randomBytes(32).toString("base64url");
  await db.insert(sessions).values({
    id: hashToken(token),
    role,
    subjectId,
    expiresAt: new Date(Date.now() + ttlSeconds * 1000),
  });
  if (Math.random() < 0.05) {
    await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  }
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ttlSeconds,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.id, hashToken(token)));
  jar.delete(SESSION_COOKIE);
}

/** Encerra todas as sessões de uma pessoa (código regenerado, conta desativada...). */
export async function destroySessionsFor(subjectId: string) {
  await db.delete(sessions).where(eq(sessions.subjectId, subjectId));
}

export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await db.query.sessions.findFirst({
    where: and(eq(sessions.id, hashToken(token)), gt(sessions.expiresAt, new Date())),
  });
  if (!session) return null;

  if (session.role === "student") {
    const student = await db.query.students.findFirst({
      where: eq(students.userId, session.subjectId),
    });
    if (!student || !student.active) return null;
    return { id: student.userId, role: "student", name: student.name };
  }

  const user = await db.query.users.findFirst({ where: eq(users.id, session.subjectId) });
  if (!user || !user.active) return null;
  return { id: user.id, role: user.role, name: user.name };
});

/** Server Actions e rotas de API: lança 401 se não houver sessão. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new HttpError(401, "Não autenticado");
  return user;
}

export async function requireStudent(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "student") throw new HttpError(403, "Acesso negado");
  return user;
}

/** Equipe (admin ou professor). Cada rota deve restringir ao que pertence ao professor (lib/scope.ts). */
export async function requireStaff(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role === "student") throw new HttpError(403, "Acesso negado");
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "admin") throw new HttpError(403, "Acesso negado");
  return user;
}

/** Páginas do aluno: sem sessão -> /entrar; equipe -> /admin. */
export async function requireUserPage(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/entrar");
  if (user.role !== "student") redirect("/admin");
  return user;
}
