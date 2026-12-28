import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";

/** Código de um aluno de demonstração (gerado por `npm run seed:demo -- --yes`). */
export function code(name: string) {
  const line = readFileSync("codigos-demo.csv", "utf8").split(/\r?\n/).find((l) => l.includes(`Aluno Demo ${name};`));
  if (!line) throw new Error(`Aluno Demo ${name} não está no codigos-demo.csv. Rode o seed.`);
  return line.split(";")[2].trim();
}

function env(key: string) {
  const v = process.env[key];
  if (!v) throw new Error(`Defina a variável ${key}`);
  return v;
}

export const teacher = () => ({ email: "professor.demo@edukhan.local", password: env("DEMO_PASSWORD") });
export const admin = () => ({ email: process.env.E2E_ADMIN_EMAIL ?? "admin.demo@edukhan.local", password: env("E2E_ADMIN_PASSWORD") });

export async function loginStudent(page: Page, accessCode: string) {
  await page.goto("/entrar");
  await page.getByLabel("Seu código de acesso").fill(accessCode);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL("**/dashboard");
}

export async function loginStaff(page: Page, who: { email: string; password: string }) {
  await page.goto("/entrar/professor");
  await page.getByLabel("E-mail").fill(who.email);
  await page.getByLabel("Senha").fill(who.password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL("**/admin**");
}

export async function startExam(page: Page, title: RegExp) {
  await page.getByText(title).click();
  await page.getByRole("button", { name: "Começar prova" }).click();
  await page.waitForURL("**/take");
  await expect(page.getByRole("heading", { name: /Questão 1 de/ })).toBeVisible();
}
