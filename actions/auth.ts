"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import db from "@/db/drizzle";
import { students, users } from "@/db/schema";
import { hashAccessCode, normalizeAccessCode, CODE_LENGTH } from "@/lib/access-code";
import { verifyDummy, verifyPassword } from "@/lib/password";
import { getClientIp, isRateLimited, rateLimit } from "@/lib/rate-limit";
import {
  createSession,
  destroySession,
  STAFF_SESSION_SECONDS,
  STUDENT_SESSION_SECONDS,
} from "@/lib/session";

export type AuthState = { error?: string };

const BLOCKED = "Muitas tentativas. Aguarde alguns minutos e tente de novo.";

// Só tentativas que FALHAM contam no limite (uma turma inteira atrás do mesmo
// IP escolar não é bloqueada por entradas válidas).
export async function loginStudent(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const ipKey = `login:student:ip:${await getClientIp()}`;
  const globalKey = "login:student:global";
  if ((await isRateLimited(ipKey, 20, 600)) || (await isRateLimited(globalKey, 600, 600))) {
    return { error: BLOCKED };
  }

  const code = normalizeAccessCode(String(formData.get("code") ?? ""));
  const student =
    code.length === CODE_LENGTH
      ? await db.query.students.findFirst({ where: eq(students.codeHash, hashAccessCode(code)) })
      : undefined;

  if (!student || !student.active) {
    await rateLimit(ipKey, 20, 600);
    await rateLimit(globalKey, 600, 600);
    return { error: "Código não encontrado. Confira as letras e os números." };
  }

  await createSession("student", student.userId, STUDENT_SESSION_SECONDS);
  redirect("/dashboard");
}

export async function loginStaff(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase().slice(0, 254);
  const password = String(formData.get("password") ?? "").slice(0, 128);
  const ipKey = `login:staff:ip:${await getClientIp()}`;
  const emailKey = `login:staff:email:${email}`;

  if ((await isRateLimited(ipKey, 20, 900)) || (await isRateLimited(emailKey, 8, 900))) {
    return { error: BLOCKED };
  }

  const user = email ? await db.query.users.findFirst({ where: eq(users.email, email) }) : undefined;
  const valid = user ? await verifyPassword(password, user.passwordHash) : (await verifyDummy(password), false);

  if (!user || !valid || !user.active) {
    await rateLimit(ipKey, 20, 900);
    await rateLimit(emailKey, 8, 900);
    return { error: "E-mail ou senha incorretos." };
  }

  await createSession(user.role, user.id, STAFF_SESSION_SECONDS);
  redirect("/admin");
}

export async function logout() {
  await destroySession();
  redirect("/");
}
