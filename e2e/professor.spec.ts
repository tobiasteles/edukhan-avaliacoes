import { expect, test, type Page } from "@playwright/test";
import { admin, code, loginStaff, loginStudent, teacher } from "./helpers";

const stamp = Date.now().toString().slice(-6);
const CLASS = `[DEMO] Turma E2E ${stamp}`;
const EXAM = `[DEMO] Prova E2E ${stamp}`;
const QUESTION = `Quanto é 2 + 2? (${stamp})`;

const save = (page: Page) => page.getByRole("button", { name: "Save" }).click();
async function pick(page: Page, label: string | RegExp, option: string | RegExp) {
  await page.getByRole("combobox", { name: label }).click();
  await page.getByRole("option", { name: option }).click();
  await page.keyboard.press("Escape");
}

test("senha errada é recusada", async ({ page }) => {
  await page.goto("/entrar/professor");
  await page.getByLabel("E-mail").fill("ninguem@edukhan.local");
  await page.getByLabel("Senha").fill("senha-errada-123");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText("E-mail ou senha incorretos.")).toBeVisible();
});

test("turma, aluno, lote, código, prova, questão e alternativa", async ({ page, browser }) => {
  test.setTimeout(180_000);
  await loginStaff(page, teacher());
  await expect(page.getByRole("menuitem", { name: "Turmas" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: /Announcements|Avisos|Professores/ })).toHaveCount(0);

  await page.goto("/admin#/classes/create");
  await page.getByLabel(/Nome da turma/).fill(CLASS);
  await save(page);
  await page.goto("/admin#/classes");
  await expect(page.getByRole("cell", { name: CLASS })).toBeVisible();

  await page.goto("/admin#/students/create");
  await page.getByLabel(/Nome/).fill(`Aluno E2E ${stamp}`);
  await pick(page, /Turma|Class/, CLASS) // hoje a tela mostra "Class";
  await save(page);
  const note = page.getByText(/Código de Aluno E2E/);
  await expect(note).toBeVisible();
  const first = (await note.textContent())!.match(/[A-Z0-9]{4}-[A-Z0-9]{4}/)![0];

  await page.getByRole("button", { name: "Cadastrar vários alunos" }).click();
  await page.locator("#bulk-class").selectOption({ label: CLASS });
  await page.locator("#bulk-names").fill(`Lote A ${stamp}\nLote B ${stamp}`);
  await page.getByRole("button", { name: "Cadastrar", exact: true }).click();
  await expect(page.getByText("2 aluno(s) cadastrado(s)")).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Baixar CSV" }).click();
  expect((await download).suggestedFilename()).toBe("codigos-alunos.csv");
  await page.getByRole("button", { name: "Concluir" }).click();

  await page.goto("/admin#/students");
  await page.getByRole("cell", { name: `Aluno E2E ${stamp}` }).click();
  page.on("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Gerar novo código" }).click();
  const renewed = page.getByText(/Novo código de/);
  await expect(renewed).toBeVisible();
  const second = (await renewed.textContent())!.match(/[A-Z0-9]{4}-[A-Z0-9]{4}/)![0];
  expect(second).not.toBe(first);

  await page.goto("/admin#/exams/create");
  await page.getByLabel(/Título/).fill(EXAM);
  await page.getByLabel(/Descrição/).fill("Criada pelo teste automatizado");
  await pick(page, /Turmas que podem fazer a prova/, CLASS);
  await save(page);
  await page.goto("/admin#/exams");
  await expect(page.getByRole("cell", { name: EXAM })).toBeVisible();

  await page.goto("/admin#/questions/create");
  await page.getByLabel(/Enunciado/).fill(QUESTION);
  await pick(page, /Tipo da questão/, "Múltipla Escolha");
  await pick(page, /Vincular ao Exame|Exam/, EXAM);
  await page.getByLabel(/Ordem de exibição/).fill("1");
  await save(page);
  await expect(page.getByText("Element created")).toBeVisible();

  await page.goto("/admin#/question_options/create");
  await pick(page, /Vincular à Questão|Question/, QUESTION);
  await page.getByLabel(/Texto da Alternativa/).fill(`Quatro ${stamp}`);
  await page.getByLabel(/Esta é a resposta correta/).check();
  await save(page);
  await expect(page.getByText("Element created")).toBeVisible();

  // O código antigo para de funcionar; o novo entra e enxerga a prova.
  const ctx = await browser.newContext();
  const student = await ctx.newPage();
  await student.goto("/entrar");
  await student.getByLabel("Seu código de acesso").fill(first);
  await student.getByRole("button", { name: "Entrar" }).click();
  await expect(student.getByText("Código não encontrado")).toBeVisible();
  await loginStudent(student, second);
  await expect(student.getByText(EXAM)).toBeVisible();
  await ctx.close();
});

test("lista de alternativas mostra o texto de cada uma", async ({ page }) => {
  await loginStaff(page, teacher());
  await page.goto("/admin#/question_options");
  await expect(page.getByRole("cell", { name: "egoísta" }).first()).toBeVisible();
});

test("resultados mostram a contagem de saídas de foco", async ({ page }) => {
  await loginStaff(page, teacher());
  await page.goto("/admin#/exam_results");
  const row = page.getByRole("row", { name: /Aluno Demo E03/ });
  await expect(row).toBeVisible();
  await expect(row.locator(".column-focusEvents")).toHaveText("2");
});

test("admin publica aviso, vê a lista e o aluno recebe", async ({ page, browser }) => {
  await loginStaff(page, admin());
  await page.goto("/admin#/announcements/create");
  await page.getByLabel(/Título/).fill(`Aviso E2E ${stamp}`);
  await page.getByLabel(/Conteúdo/).fill("Texto do aviso de teste");
  await save(page);
  await expect(page.getByText("Element created")).toBeVisible();

  const ctx = await browser.newContext();
  const student = await ctx.newPage();
  await loginStudent(student, code("E04"));
  await student.goto("/announcements");
  await expect(student.getByText(`Aviso E2E ${stamp}`)).toBeVisible();
  await ctx.close();

  await page.goto("/admin#/announcements");
  await expect(page.getByRole("cell", { name: `Aviso E2E ${stamp}` })).toBeVisible();
});

test.afterAll(async ({ browser, baseURL }) => {
  // Limpeza: remove o que este arquivo criou.
  const page = await browser.newPage({ baseURL });
  await loginStaff(page, admin());
  const headers = { Origin: new URL(baseURL!).origin };
  const list = async (r: string) => (await page.request.get(`/api/${r}`)).json();
  for (const e of await list("exams")) if (e.title === EXAM) await page.request.delete(`/api/exams/${e.id}`, { headers });
  for (const s of await list("students")) if (s.name.endsWith(stamp)) await page.request.delete(`/api/students/${s.id}`, { headers });
  for (const c of await list("classes")) if (c.name === CLASS) await page.request.delete(`/api/classes/${c.id}`, { headers });
  for (const a of await list("announcements")) if (a.title.endsWith(stamp)) await page.request.delete(`/api/announcements/${a.id}`, { headers });
  await page.close();
});
