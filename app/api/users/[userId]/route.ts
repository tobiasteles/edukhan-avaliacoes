import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import db from "@/db/drizzle";
import { users } from "@/db/schema";
import { handle, HttpError, readJson } from "@/lib/http";
import { hashPassword } from "@/lib/password";
import { destroySessionsFor, requireAdmin } from "@/lib/session";
import { userUpdateInput } from "@/lib/validators";

type P = { userId: string };
const publicColumns = { passwordHash: false } as const;

export const GET = handle<P>(async (_req, { params }) => {
  await requireAdmin();
  const { userId } = await params;
  const data = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: publicColumns,
  });
  if (!data) throw new HttpError(404, "Usuário não encontrado");
  return NextResponse.json(data);
});

export const PUT = handle<P>(async (req, { params }) => {
  const me = await requireAdmin();
  const { userId } = await params;
  const { password, ...body } = userUpdateInput.parse(await readJson(req));

  // Evita o admin se trancar para fora do sistema.
  if (userId === me.id && (body.active === false || (body.role && body.role !== "admin"))) {
    throw new HttpError(400, "Você não pode desativar nem rebaixar a própria conta.");
  }

  const [updated] = await db
    .update(users)
    .set({ ...body, ...(password ? { passwordHash: await hashPassword(password) } : {}) })
    .where(eq(users.id, userId))
    .returning({ id: users.id, name: users.name, email: users.email, role: users.role, active: users.active });
  if (!updated) throw new HttpError(404, "Usuário não encontrado");

  if (password || body.active === false) await destroySessionsFor(userId);
  return NextResponse.json(updated);
});

export const DELETE = handle<P>(async (_req, { params }) => {
  const me = await requireAdmin();
  const { userId } = await params;
  if (userId === me.id) throw new HttpError(400, "Você não pode excluir a própria conta.");
  const [deleted] = await db
    .delete(users)
    .where(eq(users.id, userId))
    .returning({ id: users.id });
  if (!deleted) throw new HttpError(404, "Usuário não encontrado");
  await destroySessionsFor(userId);
  return NextResponse.json(deleted);
});
