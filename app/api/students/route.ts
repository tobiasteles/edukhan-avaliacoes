import { randomUUID } from "node:crypto";
import { desc, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import db from "@/db/drizzle";
import { students } from "@/db/schema";
import { newUniqueCode } from "@/lib/access-code";
import { handle, HttpError, listResponse, readJson } from "@/lib/http";
import { assertClass, ownedClassIds } from "@/lib/scope";
import { requireStaff } from "@/lib/session";
import { studentInput } from "@/lib/validators";

export const GET = handle(async () => {
  const user = await requireStaff();
  const data = await db.query.students.findMany({
    columns: { codeHash: false },
    where: user.role === "admin" ? undefined : inArray(students.classId, ownedClassIds(user)),
    orderBy: [desc(students.createdAt)],
  });
  return listResponse("students", data.map((s) => ({ ...s, id: s.userId })));
});

// Cria o aluno e devolve o código UMA vez (o banco guarda só o hash).
export const POST = handle(async (req) => {
  const user = await requireStaff();
  const body = studentInput.parse(await readJson(req));
  if (user.role !== "admin" && !body.classId) throw new HttpError(400, "Escolha uma turma");
  if (body.classId) await assertClass(user, body.classId);

  const { code, hash } = await newUniqueCode();
  const [created] = await db
    .insert(students)
    .values({ ...body, userId: randomUUID(), codeHash: hash, codeIssuedAt: new Date() })
    .returning({ userId: students.userId, name: students.name, active: students.active, classId: students.classId });
  return NextResponse.json({ ...created, id: created.userId, accessCode: code }, { status: 201 });
});
