import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import db from "@/db/drizzle";
import { students } from "@/db/schema";
import { newUniqueCode } from "@/lib/access-code";
import { handle, readJson } from "@/lib/http";
import { assertClass } from "@/lib/scope";
import { requireStaff } from "@/lib/session";
import { bulkStudentsInput } from "@/lib/validators";

// Cadastra vários alunos de uma vez e devolve os códigos (exibidos uma única vez).
export const POST = handle(async (req) => {
  const user = await requireStaff();
  const { classId, names } = bulkStudentsInput.parse(await readJson(req));
  await assertClass(user, classId);

  const result: { id: string; name: string; code: string }[] = [];
  for (const name of names) {
    const { code, hash } = await newUniqueCode();
    const id = randomUUID();
    await db.insert(students).values({ userId: id, name, classId, codeHash: hash, codeIssuedAt: new Date() });
    result.push({ id, name, code });
  }
  return NextResponse.json(result, { status: 201 });
});
