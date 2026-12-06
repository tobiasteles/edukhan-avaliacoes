import { randomUUID } from "node:crypto";
import { desc } from "drizzle-orm";
import { NextResponse } from "next/server";
import db from "@/db/drizzle";
import { users } from "@/db/schema";
import { handle, HttpError, listResponse, readJson } from "@/lib/http";
import { hashPassword } from "@/lib/password";
import { requireAdmin } from "@/lib/session";
import { userCreateInput } from "@/lib/validators";

const publicColumns = { passwordHash: false } as const;

export const GET = handle(async () => {
  await requireAdmin();
  const data = await db.query.users.findMany({
    columns: publicColumns,
    orderBy: [desc(users.createdAt)],
  });
  return listResponse("users", data);
});

export const POST = handle(async (req) => {
  await requireAdmin();
  const { password, ...body } = userCreateInput.parse(await readJson(req));
  const [created] = await db
    .insert(users)
    .values({ ...body, id: randomUUID(), passwordHash: await hashPassword(password) })
    .onConflictDoNothing({ target: users.email })
    .returning({ id: users.id, name: users.name, email: users.email, role: users.role, active: users.active });
  if (!created) throw new HttpError(409, "Já existe uma conta com este e-mail");
  return NextResponse.json(created, { status: 201 });
});
