"use server";

import { auth } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import db from "@/db/drizzle";
import { examAttempts, students } from "@/db/schema";

type StudentInput = {
  name: string;
  birthDate: string; // vem do input type="date"
  grade: number;
  schoolName: string;
  unit: string;
  city: string;
  state: string;
};

export async function upsertStudent(data: StudentInput) {
  const { userId } = await auth();
  if (!userId) throw new Error("Usuário não autenticado");

  const existing = await db
    .select()
    .from(students)
    .where(eq(students.userId, userId))
    .limit(1);

  const studentData = {
    name: data.name,
    birthDate: data.birthDate,
    grade: data.grade,
    schoolName: data.schoolName,
    unit: data.unit,
    city: data.city,
    state: data.state,
  };

  if (existing.length > 0) {
    await db
      .update(students)
      .set(studentData)
      .where(eq(students.userId, userId));
    return;
  }

  await db.insert(students).values({ userId, ...studentData });
}

export async function createExamAttempt(examId: number) {
  const { userId } = await auth();
  if (!userId) throw new Error("Usuário não autenticado");

  const [newAttempt] = await db
    .insert(examAttempts)
    .values({ examId, studentId: userId, startedAt: new Date() })
    .returning({ id: examAttempts.id });

  return newAttempt.id;
}
