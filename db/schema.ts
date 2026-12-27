import { relations, sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// Contas da equipe (admin/professor): e-mail + senha com hash (scrypt).
export const userRoleEnum = pgEnum("user_role", ["admin", "teacher"]);

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: userRoleEnum("role").notNull().default("teacher"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Sessões opacas: o cookie guarda o token; o banco guarda só o SHA-256 dele.
export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    role: text("role").notNull(), // "admin" | "teacher" | "student"
    subjectId: text("subject_id").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("sessions_subject_idx").on(t.subjectId)]
);

export const students = pgTable("students", {
  userId: text("user_id").primaryKey(),
  name: text("name").notNull(),
  birthDate: text("birth_date"),
  grade: integer("grade"),
  schoolName: text("school_name"),
  unit: text("unit"),
  city: text("city"),
  state: text("state"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  userImageSrc: text("user_image_src").notNull().default("/user.png"),
  classId: integer("class_id").references(() => classes.id, { onDelete: "set null" }),
  // Login por código: guardamos apenas o HMAC do código (nunca o código).
  codeHash: text("code_hash").unique(),
  codeIssuedAt: timestamp("code_issued_at"),
  active: boolean("active").notNull().default(true),
});

export const studentsRelations = relations(students, ({ many }) => ({
  examAttempts: many(examAttempts),
}));

export const exams = pgTable("exams", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  isActive: boolean("is_active").default(true).notNull(),
  // Tempo limite validado no servidor (minutos) e nº máximo de tentativas por aluno.
  durationMinutes: integer("duration_minutes").notNull().default(60),
  maxAttempts: integer("max_attempts").notNull().default(1),
  // Se true, a tela de resultado mostra o gabarito comentado após a finalização.
  showAnswers: boolean("show_answers").notNull().default(false),
  // Professor dono da prova (nulo = criada pelo admin/legada: só admin vê).
  ownerId: text("owner_id").references(() => users.id, { onDelete: "set null" }),
  // Provas da mesma série (ex.: "diagnostico-2026") com round 1, 2... permitem medir evolução.
  series: text("series"),
  round: integer("round").notNull().default(1),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const examsRelations = relations(exams, ({ many }) => ({
  questions: many(questions),
  examAttempts: many(examAttempts),
}));

export const examAttempts = pgTable(
  "exam_attempts",
  {
    id: serial("id").primaryKey(),
    studentId: text("user_id")
      .notNull()
      .references(() => students.userId, { onDelete: "cascade" }),
    examId: integer("exam_id")
      .notNull()
      .references(() => exams.id, { onDelete: "cascade" }),
    startedAt: timestamp("started_at").defaultNow().notNull(),
    // Prazo calculado no servidor ao iniciar. Nulo = tentativa antiga (usa startedAt + duração).
    expiresAt: timestamp("expires_at"),
    completedAt: timestamp("completed_at"),
  },
  (t) => [
    index("exam_attempts_student_exam_idx").on(t.studentId, t.examId),
    // No máximo uma tentativa aberta por aluno/prova (evita corrida e duplicação).
    uniqueIndex("exam_attempts_one_open_idx")
      .on(t.studentId, t.examId)
      .where(sql`${t.completedAt} is null`),
  ]
);

export const examAttemptsRelations = relations(
  examAttempts,
  ({ one, many }) => ({
    exam: one(exams, {
      fields: [examAttempts.examId],
      references: [exams.id],
    }),
    students: one(students, {
      fields: [examAttempts.studentId],
      references: [students.userId],
    }),
    examAnswers: many(examAnswers),
    examResults: many(examResults),
    examEvents: many(examEvents),
  })
);

export const questionsEnum = pgEnum("question_type", [
  "multiple_choice",
  "true_false",
]);

export const questions = pgTable(
  "questions",
  {
    id: serial("id").primaryKey(),
    examId: integer("exam_id")
      .notNull()
      .references(() => exams.id, { onDelete: "cascade" }),
    type: questionsEnum("type").notNull(),
    content: text("content").notNull(),
    imageSrc: text("image_src"),
    order: integer("order").notNull(),
    // "matematica" | "portugues" | "outra" (usado nas estatísticas por disciplina)
    subject: text("subject"),
  },
  (t) => [index("questions_exam_idx").on(t.examId)]
);

export const questionsRelations = relations(questions, ({ many, one }) => ({
  exam: one(exams, {
    fields: [questions.examId],
    references: [exams.id],
  }),
  options: many(questionOptions), // Aqui diz que uma questão tem várias opções
  examAnswers: many(examAnswers),
}));

export const questionOptions = pgTable(
  "question_options",
  {
    id: serial("id").primaryKey(),
    questionId: integer("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    content: text("content").notNull(),
    isCorrect: boolean("is_correct").default(false).notNull(),
    imageSrc: text("image_src"),
  },
  (t) => [index("question_options_question_idx").on(t.questionId)]
);

export const questionOptionsRelations = relations(
  questionOptions,
  ({ one }) => ({
    question: one(questions, {
      fields: [questionOptions.questionId], // Campo na tabela question_options
      references: [questions.id],          // Campo na tabela questions
    }),
  })
);

export const examResults = pgTable(
  "exam_results",
  {
    id: serial("id").primaryKey(),
    examAttemptId: integer("exam_attempt_id")
      .notNull()
      .references(() => examAttempts.id, { onDelete: "cascade" }),
    score: integer("score").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    completedAt: timestamp("completed_at").notNull(),
  },
  (t) => [uniqueIndex("exam_results_attempt_uq").on(t.examAttemptId)]
);

export const examResultsRelations = relations(examResults, ({ one }) => ({
  examAttempt: one(examAttempts, {
    fields: [examResults.examAttemptId],
    references: [examAttempts.id],
  }),
}));

export const examAnswers = pgTable(
  "exam_answers",
  {
    id: serial("id").primaryKey(),
    examAttemptId: integer("exam_attempt_id")
      .notNull()
      .references(() => examAttempts.id, { onDelete: "cascade" }),
    questionId: integer("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    optionId: integer("option_id").references(() => questionOptions.id, {
      onDelete: "set null",
    }),
    markedForReview: boolean("marked_for_review").notNull().default(false),
  },
  (t) => [
    // Uma resposta por questão em cada tentativa (permite upsert/autosave).
    uniqueIndex("exam_answers_attempt_question_uq").on(
      t.examAttemptId,
      t.questionId
    ),
  ]
);

export const examAnswersRelations = relations(examAnswers, ({ one }) => ({
  examAttempt: one(examAttempts, {
    fields: [examAnswers.examAttemptId],
    references: [examAttempts.id],
  }),
  question: one(questions, {
    fields: [examAnswers.questionId],
    references: [questions.id],
  }),
  option: one(questionOptions, {
    fields: [examAnswers.optionId],
    references: [questionOptions.id],
  }),
}));

export const announcements = pgTable("announcements", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Eventos de foco registrados pelo servidor (saiu da aba, saiu da tela cheia, etc.).
export const examEvents = pgTable(
  "exam_events",
  {
    id: serial("id").primaryKey(),
    examAttemptId: integer("exam_attempt_id")
      .notNull()
      .references(() => examAttempts.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("exam_events_attempt_idx").on(t.examAttemptId)]
);

export const examEventsRelations = relations(examEvents, ({ one }) => ({
  examAttempt: one(examAttempts, {
    fields: [examEvents.examAttemptId],
    references: [examAttempts.id],
  }),
}));

// Contadores simples de rate limiting (janela fixa), atômicos via upsert.
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  windowStart: timestamp("window_start").defaultNow().notNull(),
});

// Turmas pertencem a um professor; alunos entram numa turma; provas são liberadas por turma.
export const classes = pgTable("classes", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  ownerId: text("owner_id")
    .notNull()
    .references(() => users.id, { onDelete: "restrict" }),
  // Transparência pública (definidos só pelo admin): unidade, grupo e autorização de divulgação.
  unit: text("unit"),
  cohort: text("cohort").notNull().default("edukhan"), // "edukhan" | "control"
  publicReport: boolean("public_report").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const examClasses = pgTable(
  "exam_classes",
  {
    examId: integer("exam_id")
      .notNull()
      .references(() => exams.id, { onDelete: "cascade" }),
    classId: integer("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.examId, t.classId] })]
);
