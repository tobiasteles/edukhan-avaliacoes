import { createHmac, randomInt } from "node:crypto";
import { eq } from "drizzle-orm";
import db from "@/db/drizzle";
import { students } from "@/db/schema";

// 31 símbolos, sem I, L, O, 0 e 1 (evita confusão ao ditar/digitar). 8 símbolos ≈ 39,6 bits.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 8;

export function normalizeAccessCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function formatAccessCode(code: string): string {
  const c = normalizeAccessCode(code);
  return c.length > 4 ? `${c.slice(0, 4)}-${c.slice(4)}` : c;
}

export function generateAccessCode(): string {
  let out = "";
  for (let i = 0; i < CODE_LENGTH; i++) out += ALPHABET[randomInt(ALPHABET.length)];
  return formatAccessCode(out);
}

// HMAC com segredo do servidor: um vazamento do banco sozinho não permite
// recuperar/forçar os códigos offline.
export function hashAccessCode(code: string): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET ausente ou curto (mínimo 32 caracteres).");
  }
  return createHmac("sha256", secret).update(normalizeAccessCode(code)).digest("hex");
}

/** Gera um código ainda não usado e devolve (código em claro, hash). */
export async function newUniqueCode(): Promise<{ code: string; hash: string }> {
  for (let i = 0; i < 8; i++) {
    const code = generateAccessCode();
    const hash = hashAccessCode(code);
    const clash = await db.query.students.findFirst({
      where: eq(students.codeHash, hash),
      columns: { userId: true },
    });
    if (!clash) return { code, hash };
  }
  throw new Error("Não foi possível gerar um código único.");
}
