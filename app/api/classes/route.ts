import { desc } from "drizzle-orm";
import { NextResponse } from "next/server";
import db from "@/db/drizzle";
import { classes, users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { handle, HttpError, listResponse, readJson } from "@/lib/http";
import { classOwner } from "@/lib/scope";
import { requireStaff } from "@/lib/session";
import { classInput } from "@/lib/validators";

export const GET = handle(async () => {
  const user = await requireStaff();
  const data = await db.query.classes.findMany({
    where: classOwner(user),
    orderBy: [desc(classes.id)],
  });
  return listResponse("classes", data);
});

export const POST = handle(async (req) => {
  const user = await requireStaff();
  const body = classInput.parse(await readJson(req));

  let ownerId = user.id;
  if (user.role === "admin" && body.ownerId) {
    const owner = await db.query.users.findFirst({ where: eq(users.id, body.ownerId) });
    if (!owner) throw new HttpError(400, "Professor responsável não encontrado");
    ownerId = owner.id;
  }
  const adminOnly =
    user.role === "admin"
      ? { unit: body.unit || null, cohort: body.cohort, publicReport: body.publicReport }
      : {};
  const [created] = await db
    .insert(classes)
    .values({ name: body.name, ownerId, ...adminOnly })
    .returning();
  return NextResponse.json(created, { status: 201 });
});
