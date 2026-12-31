import { z } from "zod";

const int = z.coerce.number().int();
const optionalText = (max: number) => z.string().trim().max(max).nullish();
const imageUrl = z
  .string()
  .trim()
  .max(500)
  .nullish()
  .refine((v) => !v || /^https:\/\//.test(v) || v.startsWith("/"), "URL inválida");

export const examInput = z.object({
  series: z.string().trim().toLowerCase().max(60).regex(/^[a-z0-9-]*$/, "Use letras minúsculas, números e hífen").nullish(),
  round: int.min(1).max(20).optional(),
  classIds: z.array(int.positive()).max(200).optional(),
  title: z.string().trim().min(1).max(200),
  description: optionalText(2000),
  isActive: z.boolean().optional(),
  durationMinutes: int.min(1).max(600).optional(),
  maxAttempts: int.min(1).max(20).optional(),
  showAnswers: z.boolean().optional(),
});

export const questionInput = z.object({
  examId: int.positive(),
  type: z.enum(["multiple_choice", "true_false"]),
  subject: z.enum(["matematica", "portugues", "outra"]).nullish(),
  content: z.string().trim().min(1).max(5000),
  imageSrc: imageUrl,
  order: int.min(0).max(10000),
});

// Tela "Nova questão": a questão já chega com as alternativas.
export const questionWithOptions = questionInput
  .extend({
    alternativas: z.array(z.string().trim().max(1000).nullish()).max(6).optional(),
    correta: int.min(0).max(5).optional(),
  })
  .refine(
    (q) =>
      !q.alternativas ||
      (q.alternativas.filter(Boolean).length >= 2 && q.correta != null && !!q.alternativas[q.correta]),
    { message: "Escreva ao menos duas alternativas e marque a certa.", path: ["correta"] }
  );

export const optionInput = z.object({
  questionId: int.positive(),
  content: z.string().trim().min(1).max(1000),
  isCorrect: z.boolean().optional().default(false),
  imageSrc: imageUrl,
});

// Cadastro de aluno: só o nome é obrigatório (minimização de dados — LGPD).
export const studentInput = z.object({
  name: z.string().trim().min(1).max(120),
  active: z.boolean().optional(),
  classId: int.positive().nullish(),
});

export const classInput = z.object({
  name: z.string().trim().min(1).max(120),
  ownerId: z.string().trim().min(1).max(64).optional(), // só admin pode definir
  // Campos de transparência: só o admin pode definir (professor é ignorado)
  unit: z.string().trim().max(120).nullish(),
  cohort: z.enum(["edukhan", "control"]).optional(),
  publicReport: z.boolean().optional(),
});

export const bulkStudentsInput = z.object({
  classId: int.positive(),
  names: z.array(z.string().trim().min(1).max(120)).min(1).max(80),
});

const password = z.string().min(10, "Mínimo de 10 caracteres").max(128);

export const userCreateInput = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  role: z.enum(["admin", "teacher"]),
  active: z.boolean().optional(),
  password,
});

export const userUpdateInput = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()).optional(),
  role: z.enum(["admin", "teacher"]).optional(),
  active: z.boolean().optional(),
  password: password.optional().or(z.literal("")),
});

export const announcementInput = z.object({
  title: z.string().trim().min(1).max(200),
  content: z.string().trim().min(1).max(5000),
});

export const resultInput = z.object({
  examAttemptId: int.positive(),
  score: int.min(0).max(10000),
  completedAt: z.coerce.date().optional(),
});

export const examEventTypes = [
  "tab_hidden",
  "fullscreen_exit",
  "copy_attempt",
  "paste_attempt",
  "context_menu",
] as const;
