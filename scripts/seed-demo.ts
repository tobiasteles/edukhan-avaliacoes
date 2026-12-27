// Dados de DEMONSTRAÇÃO para testar provas, escopo de professor e a API de transparência.
//
//   npm run seed:demo -- --yes                      cria professor, 2 turmas, 12 alunos e 2 provas
//   npm run seed:demo -- --yes --with-results       + tentativas concluídas SINTÉTICAS (Prova 1 e Prova 2)
//   npm run seed:demo -- --yes --with-results --public   + turmas autorizadas p/ a API pública
//   npm run seed:demo -- --clean                    remove TUDO que o seed criou
//
// Requer DEMO_PASSWORD (10+ caracteres) para a senha do professor de teste.
// Tudo é marcado com "[DEMO]". NUNCA use --with-results --public em produção:
// os resultados são inventados e apareceriam no site de transparência.
import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { config } from "dotenv";

config({ path: ".env.local" });
config();

const PREFIX = "[DEMO]";
const TEACHER_EMAIL = "professor.demo@edukhan.local";
const SERIES = "demo-diagnostico";
const PER_CLASS = 6;

const args = new Set(process.argv.slice(2));

type Q = { subject: "matematica" | "portugues"; text: string; options: string[]; correct: number };

const BANK: Q[] = [
  { subject: "matematica", text: "Quanto é 7 × 8?", options: ["54", "56", "58", "64"], correct: 1 },
  { subject: "matematica", text: "Maria tinha 45 figurinhas e ganhou 18. Com quantas ficou?", options: ["53", "67", "63", "73"], correct: 2 },
  { subject: "matematica", text: "Qual fração representa a metade de uma pizza?", options: ["1/3", "1/4", "2/3", "1/2"], correct: 3 },
  { subject: "matematica", text: "Qual é o resultado de 100 − 37?", options: ["63", "67", "73", "137"], correct: 0 },
  { subject: "matematica", text: "Um retângulo tem lados de 4 cm e 6 cm. Qual é o seu perímetro?", options: ["10 cm", "20 cm", "24 cm", "48 cm"], correct: 1 },
  { subject: "portugues", text: "Qual palavra está escrita corretamente?", options: ["exeção", "excessão", "exceção", "eceção"], correct: 2 },
  { subject: "portugues", text: "Qual é o plural de \"cidadão\"?", options: ["cidadões", "cidadãos", "cidadães", "cidadãoes"], correct: 1 },
  { subject: "portugues", text: "Em \"O gato dormiu no sofá\", qual é o sujeito da oração?", options: ["dormiu", "no sofá", "O gato", "sofá"], correct: 2 },
  { subject: "portugues", text: "Qual é o antônimo de \"generoso\"?", options: ["gentil", "alegre", "rico", "egoísta"], correct: 3 },
  { subject: "portugues", text: "Qual frase está pontuada corretamente?", options: ["Ana, comprou pão.", "Ana comprou, pão leite e ovos.", "Ana comprou pão, leite e ovos.", "Ana comprou pão leite, e ovos."], correct: 2 },
];

// PRNG determinístico (resultados reproduzíveis)
function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hostOf(url?: string) {
  try {
    return url ? new URL(url).host : "(DATABASE_URL ausente)";
  } catch {
    return "(DATABASE_URL inválida)";
  }
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    console.error("Recusado: NODE_ENV=production.");
    process.exit(1);
  }
  const host = hostOf(process.env.DATABASE_URL);
  console.log(`Banco de dados: ${host}`);

  const { default: db } = await import("@/db/drizzle");
  const s = await import("@/db/schema");
  const { eq, inArray, like } = await import("drizzle-orm");

  // ---------------- limpeza ----------------
  if (args.has("--clean")) {
    const demoClasses = await db.select({ id: s.classes.id }).from(s.classes).where(like(s.classes.name, `${PREFIX}%`));
    const classIds = demoClasses.map((c) => c.id);
    if (classIds.length) {
      const stu = await db.select({ id: s.students.userId }).from(s.students).where(inArray(s.students.classId, classIds));
      const stuIds = stu.map((x) => x.id);
      if (stuIds.length) await db.delete(s.sessions).where(inArray(s.sessions.subjectId, stuIds));
      await db.delete(s.students).where(inArray(s.students.classId, classIds)); // cascata: tentativas, respostas, resultados
    }
    await db.delete(s.exams).where(like(s.exams.title, `${PREFIX}%`)); // cascata: questões, alternativas, vínculos
    if (classIds.length) await db.delete(s.classes).where(inArray(s.classes.id, classIds));
    const teacher = await db.query.users.findFirst({ where: eq(s.users.email, TEACHER_EMAIL) });
    if (teacher) {
      await db.delete(s.sessions).where(eq(s.sessions.subjectId, teacher.id));
      await db.delete(s.users).where(eq(s.users.id, teacher.id));
    }
    console.log("Dados [DEMO] removidos.");
    return;
  }

  if (!args.has("--yes")) {
    console.log("\nNada foi alterado. Confira o banco acima e rode de novo com --yes para criar os dados de demonstração.");
    return;
  }

  const password = process.env.DEMO_PASSWORD ?? "";
  if (password.length < 10) {
    console.error("Defina DEMO_PASSWORD com 10+ caracteres (senha do professor de teste).");
    process.exit(1);
  }

  const already =
    (await db.query.users.findFirst({ where: eq(s.users.email, TEACHER_EMAIL) })) ||
    (await db.select({ id: s.classes.id }).from(s.classes).where(like(s.classes.name, `${PREFIX}%`)).limit(1)).length > 0;
  if (already) {
    console.error("Já existem dados [DEMO]. Rode primeiro: npm run seed:demo -- --clean");
    process.exit(1);
  }

  const { hashPassword } = await import("@/lib/password");
  const { newUniqueCode } = await import("@/lib/access-code");
  const isPublic = args.has("--public");

  // ---------------- professor ----------------
  const teacherId = randomUUID();
  await db.insert(s.users).values({
    id: teacherId,
    name: "Professor Demo",
    email: TEACHER_EMAIL,
    passwordHash: await hashPassword(password),
    role: "teacher",
    active: true,
  });

  // ---------------- turmas ----------------
  const [edukhanClass] = await db
    .insert(s.classes)
    .values({ name: `${PREFIX} Turma Edukhan`, ownerId: teacherId, unit: "Unidade Demo", cohort: "edukhan", publicReport: isPublic })
    .returning();
  const [controlClass] = await db
    .insert(s.classes)
    .values({ name: `${PREFIX} Turma Controle`, ownerId: teacherId, unit: "Unidade Demo", cohort: "control", publicReport: isPublic })
    .returning();

  // ---------------- alunos + códigos ----------------
  const csv = ["turma;nome;codigo"];
  const studentRows: { id: string; classId: number; cohort: "edukhan" | "control" }[] = [];
  for (const [cls, label, cohort] of [
    [edukhanClass, "E", "edukhan"],
    [controlClass, "C", "control"],
  ] as const) {
    for (let i = 1; i <= PER_CLASS; i++) {
      const { code, hash } = await newUniqueCode();
      const id = randomUUID();
      const name = `Aluno Demo ${label}${String(i).padStart(2, "0")}`;
      await db.insert(s.students).values({ userId: id, name, classId: cls.id, codeHash: hash, codeIssuedAt: new Date() });
      studentRows.push({ id, classId: cls.id, cohort });
      csv.push(`${cls.name};${name};${code}`);
    }
  }
  writeFileSync("codigos-demo.csv", csv.join("\n") + "\n", { mode: 0o600 });

  // ---------------- provas (mesmo conteúdo, rodadas 1 e 2) ----------------
  const examIds: number[] = [];
  for (const round of [1, 2]) {
    const [exam] = await db
      .insert(s.exams)
      .values({
        title: `${PREFIX} Prova ${round} — ${round === 1 ? "Diagnóstica" : "Final"}`,
        description: "Prova de demonstração (5 questões de Matemática e 5 de Português).",
        isActive: true,
        durationMinutes: 20,
        maxAttempts: 2,
        showAnswers: round === 2,
        ownerId: teacherId,
        series: SERIES,
        round,
      })
      .returning();
    examIds.push(exam.id);

    for (const [idx, q] of BANK.entries()) {
      const [created] = await db
        .insert(s.questions)
        .values({ examId: exam.id, order: idx + 1, type: "multiple_choice", content: q.text, subject: q.subject })
        .returning();
      await db.insert(s.questionOptions).values(
        q.options.map((content, i) => ({ questionId: created.id, content, isCorrect: i === q.correct }))
      );
    }
    await db.insert(s.examClasses).values([
      { examId: exam.id, classId: edukhanClass.id },
      { examId: exam.id, classId: controlClass.id },
    ]);
  }

  // ---------------- resultados sintéticos (opcional) ----------------
  if (args.has("--with-results")) {
    const { finalizeAttempt } = await import("@/lib/exam-service");
    const rnd = mulberry32(2026);
    const DAY = 86_400_000;

    for (const [roundIdx, examId] of examIds.entries()) {
      const qs = await db.query.questions.findMany({
        where: eq(s.questions.examId, examId),
        with: { options: true },
      });
      for (const st of studentRows) {
        const ability = 0.4 + rnd() * 0.2;
        const gain = st.cohort === "edukhan" ? 0.12 : 0.03;
        const p = Math.max(0.05, Math.min(0.95, roundIdx === 0 ? ability : ability + gain + (rnd() - 0.5) * 0.1));

        const startedAt = new Date(Date.now() - (roundIdx === 0 ? 90 : 7) * DAY + Math.floor(rnd() * 600) * 60_000);
        const expiresAt = new Date(startedAt.getTime() + 20 * 60_000);
        const [attempt] = await db
          .insert(s.examAttempts)
          .values({ studentId: st.id, examId, startedAt, expiresAt })
          .returning({ id: s.examAttempts.id });

        const answers = qs.flatMap((q) => {
          if (rnd() < 0.05) return []; // em branco
          const right = q.options.find((o) => o.isCorrect)!;
          const wrong = q.options.filter((o) => !o.isCorrect);
          const pick = rnd() < p ? right : wrong[Math.floor(rnd() * wrong.length)];
          return [{ examAttemptId: attempt.id, questionId: q.id, optionId: pick.id }];
        });
        if (answers.length) await db.insert(s.examAnswers).values(answers);
        await finalizeAttempt(attempt.id);
      }
    }
  }

  console.log(`
Pronto. Dados de demonstração criados.

Professor de teste : ${TEACHER_EMAIL}  (senha = DEMO_PASSWORD)  → /entrar/professor
Alunos             : códigos em codigos-demo.csv (apague o arquivo ao terminar) → /entrar
Provas             : "${PREFIX} Prova 1" e "${PREFIX} Prova 2" (20 min, 2 tentativas, série "${SERIES}")
Resultados         : ${args.has("--with-results") ? "SINTÉTICOS gerados (Prova 1 e Prova 2 de todos os alunos)" : "nenhum (os alunos farão as provas no teste)"}
API pública        : ${isPublic ? "turmas AUTORIZADAS → GET /api/public/transparency" : "turmas NÃO autorizadas (use --public para testar a API)"}
Remover tudo       : npm run seed:demo -- --clean
`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
