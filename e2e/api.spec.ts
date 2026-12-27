import { expect, test } from "@playwright/test";
import { admin, code, loginStaff, loginStudent, teacher } from "./helpers";

const ROUTES = ["announcements", "classes", "exam_results", "exams", "question_options", "questions", "students", "users"];

test("rotas privadas exigem login", async ({ request }) => {
  for (const r of ROUTES) {
    expect((await request.get(`/api/${r}`)).status(), `GET ${r}`).toBe(401);
    expect((await request.post(`/api/${r}`, { data: {} })).status(), `POST ${r}`).toBe(401);
  }
  for (const r of ["students/bulk", "students/x/code"])
    expect((await request.post(`/api/${r}`, { data: {} })).status(), r).toBe(401);
});

test("cookie falso não autentica", async ({ request }) => {
  for (const r of ROUTES) {
    const res = await request.get(`/api/${r}`, { headers: { Cookie: "edukhan_session=falso" } });
    expect(res.status(), r).toBe(401);
  }
});

test("aluno não acessa o painel", async ({ page }) => {
  await loginStudent(page, code("E05"));
  for (const r of ROUTES) expect((await page.request.get(`/api/${r}`)).status(), r).toBe(403);
});

test("professor não acessa rotas de admin nem escreve sem Origin", async ({ page }) => {
  await loginStaff(page, teacher());
  for (const r of ["users", "announcements"]) expect((await page.request.get(`/api/${r}`)).status()).toBe(403);
  expect((await page.request.post("/api/classes", { data: { name: "x" } })).status()).toBe(403);
});

test("professor não enxerga dados de outro professor", async ({ page, browser, baseURL }) => {
  await loginStaff(page, admin());
  const headers = { Origin: new URL(baseURL!).origin };
  const email = `outro${Date.now()}@edukhan.local`;
  const other = await (await page.request.post("/api/users", { headers, data: { name: "Outro", email, role: "teacher", password: "OutraSenha123456" } })).json();
  const exam = (await (await page.request.get("/api/exams")).json())[0];
  const ctx = await browser.newContext({ baseURL });
  const p2 = await ctx.newPage();
  await loginStaff(p2, { email, password: "OutraSenha123456" });
  expect(await (await p2.request.get("/api/exams")).json()).toEqual([]);
  expect((await p2.request.get(`/api/exams/${exam.id}`)).status()).toBe(404);
  await ctx.close();
  await page.request.delete(`/api/users/${other.id}`, { headers });
});

test("transparência pública responde sem identificadores", async ({ request }) => {
  const res = await request.get("/api/public/transparency");
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body).toHaveProperty("series");
  expect(body).toHaveProperty("minGroupSize");
  expect(JSON.stringify(body)).not.toMatch(/Aluno Demo|studentId|codeHash|DEMO\] Turma/);
  expect((await request.get("/api/public/transparency?series=INVALIDA!")).status()).toBe(400);
});
