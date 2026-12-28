import { desc } from "drizzle-orm";
import { NextResponse } from "next/server";
import db from "@/db/drizzle";
import { announcements } from "@/db/schema";
import { handle, readJson } from "@/lib/http";
import { requireAdmin } from "@/lib/session";
import { announcementInput } from "@/lib/validators";

export const GET = handle(async () => {
  await requireAdmin();
  const data = await db.query.announcements.findMany({
    orderBy: [desc(announcements.createdAt)],
  });
  return NextResponse.json(data);
});

export const POST = handle(async (req) => {
  await requireAdmin();
  const body = announcementInput.parse(await readJson(req));
  const [data] = await db.insert(announcements).values(body).returning();
  return NextResponse.json(data, { status: 201 });
});
