import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import db from "@/db/drizzle";
import { announcements } from "@/db/schema";
import { handle, HttpError, parseId, readJson } from "@/lib/http";
import { requireAdmin } from "@/lib/session";
import { announcementInput } from "@/lib/validators";

type P = { announcementId: string };

export const GET = handle<P>(async (_req, { params }) => {
  await requireAdmin();
  const id = parseId((await params).announcementId);
  const data = await db.query.announcements.findFirst({ where: eq(announcements.id, id) });
  if (!data) throw new HttpError(404, "Anúncio não encontrado");
  return NextResponse.json(data);
});

export const PUT = handle<P>(async (req, { params }) => {
  await requireAdmin();
  const id = parseId((await params).announcementId);
  const body = announcementInput.parse(await readJson(req));
  const [updated] = await db
    .update(announcements)
    .set(body)
    .where(eq(announcements.id, id))
    .returning();
  if (!updated) throw new HttpError(404, "Anúncio não encontrado");
  return NextResponse.json(updated);
});

export const DELETE = handle<P>(async (_req, { params }) => {
  await requireAdmin();
  const id = parseId((await params).announcementId);
  const [deleted] = await db.delete(announcements).where(eq(announcements.id, id)).returning();
  if (!deleted) throw new HttpError(404, "Anúncio não encontrado");
  return NextResponse.json(deleted);
});
