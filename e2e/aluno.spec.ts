import { expect, test } from "@playwright/test";
import { code, loginStudent, startExam } from "./helpers";

test("código inválido é recusado", async ({ page }) => {
  await page.goto("/entrar");
  await page.getByLabel("Seu código de acesso").fill("AAAA-AAAA");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText("Código não encontrado")).toBeVisible();
  await expect(page).toHaveURL(/\/entrar$/);
});

test("sem sessão, área do aluno redireciona para /entrar", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/entrar$/);
});

test("painel, avisos, progresso, lojinha e sair", async ({ page }) => {
  // A lojinha consome um serviço externo: aqui ele é simulado.
  await page.route("https://sga.edukhan.ong.br/api/premios", (r) =>
    r.fulfill({ json: [{ id: "1", nome: "Prêmio de teste", valor: 10, quantidade: 1, imagemUrl: null, unidadeId: "Teste" }] }));
  await loginStudent(page, code("E01"));
  await expect(page.getByText("Painel do Aluno")).toBeVisible();
  await page.goto("/announcements");
  await expect(page.getByRole("heading", { name: "Mural de Avisos" })).toBeVisible();
  await page.goto("/progress");
  await expect(page.getByRole("heading", { name: "Meu Progresso" })).toBeVisible();
  await page.goto("/pointBank");
  await expect(page.getByText("Prêmio de teste")).toBeVisible();
  await page.getByRole("button", { name: "Sair" }).click();
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/entrar$/);
});

test("faz a prova: mapa, salvamento, recarga, envio e resultado", async ({ page }) => {
  await loginStudent(page, code("E02"));
  await startExam(page, /\[DEMO\] Prova 2/);
  await page.getByText("56", { exact: true }).click(); // correta
  await expect(page.getByText("Salvo", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /^Próxima/ }).first().click();
  await page.getByRole("button", { name: "Marcar para revisar" }).click();
  await page.getByRole("button", { name: /^Questão 4: em branco/ }).click();
  await expect(page.getByRole("heading", { name: /Questão 4 de/ })).toBeVisible();
  await page.getByText("67", { exact: true }).click(); // errada
  await expect(page.getByText("Salvo", { exact: true })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("button", { name: "Questão 1: respondida" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Questão 2: em branco, marcada para revisão" })).toBeVisible();

  await page.getByRole("button", { name: "Finalizar", exact: true }).first().click();
  const dialog = page.getByRole("alertdialog");
  await expect.soft(dialog).toContainText("8 questões em branco"); // não bloqueia o resto do fluxo
  await expect(dialog).toContainText("Marcadas para revisão: 2");
  await dialog.getByRole("button", { name: "Enviar prova" }).click();
  await page.waitForURL("**/result");
  await expect(page.getByRole("heading", { name: "Prova enviada" })).toBeVisible();
  await expect(page.getByText("1 de 10")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Revisão das questões" })).toBeVisible();
});

test("saída de aba e cópia geram aviso (simulado)", async ({ page }) => {
  await loginStudent(page, code("E03"));
  await startExam(page, /\[DEMO\] Prova 1/);
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    document.dispatchEvent(new Event("visibilitychange"));
    document.dispatchEvent(new Event("copy"));
  });
  await expect(page.getByText("Você saiu da tela da prova 2 vezes")).toBeVisible();
  await page.waitForTimeout(1500); // dá tempo de registrar no servidor
  await page.getByRole("button", { name: "Finalizar", exact: true }).first().click();
  await page.getByRole("button", { name: "Enviar prova" }).click();
  await page.waitForURL("**/result");
  await expect(page.getByRole("heading", { name: "Revisão das questões" })).toHaveCount(0); // gabarito oculto
});
