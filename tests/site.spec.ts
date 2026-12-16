import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
  await page.goto("/");
  await expect(page.locator(".metrics strong").first()).toHaveText(/^\d/);
});
test.afterEach(() => expect(errors).toEqual([]));
test("все лаборатории, пошаговый просмотр, тема, история", async ({ page }) => {
  await page.screenshot({ path: "test-results/desktop.png" });
  await page.getByLabel("Назад").click();
  await expect(page.locator(".player b")).toHaveText("79 / 80");
  await page.getByLabel("Вперёд").click();
  await page.getByLabel("Воспроизвести").click();
  await page.getByLabel("Пауза").click();
  await page.getByTitle("Сменить тему").click();
  await page.getByRole("button", { name: "Запустить" }).click();
  await expect(page.getByText("Запустить")).toBeEnabled();
  await page.getByLabel("Сохранить конфигурацию").click();
  await page.getByLabel("Закрыть").click();
  for (let i = 1; i < 10; i++) {
    await page
      .locator("aside>div:not(.mobile):not(.foot)>button")
      .nth(i)
      .click();
    await expect(page.locator(".metrics strong").first()).toHaveText(/^\d/);
  }
  await page.getByText("Сравнить эксперименты").click();
  await expect(page.getByText("Повторить")).toBeVisible();
});
test("импорт CSV и восстановление PNG, JSON, экспорт отчёта", async ({
  page,
}) => {
  const upload = async (name: string, buffer: Buffer) => {
    await page.getByTitle("Импорт").click();
    await page
      .getByLabel("Файл")
      .setInputFiles({ name, mimeType: "application/octet-stream", buffer });
  };
  await upload("grid.csv", Buffer.from("1,1\n1,1"));
  await expect(page.locator(".metrics strong").first()).toHaveText("3");
  for (const title of [
    "Отчёт по лабораторной",
    "Поле · CSV",
    "Эксперимент · JSON",
    "Визуализация · PNG",
  ]) {
    await page.getByText("Экспорт", { exact: true }).click();
    const pending = page.waitForEvent("download");
    await page.getByText(title).click();
    const d = await pending,
      bytes = readFileSync(await d.path());
    await page.getByLabel("Закрыть").click();
    if (title.endsWith("PNG") || title.endsWith("JSON")) {
      await upload(d.suggestedFilename(), bytes);
      await expect(page.locator(".metrics strong").first()).toHaveText("3");
    } else if (title.includes("Отчёт"))
      expect(bytes.toString()).toContain("Найден точный минимум");
    else expect(bytes.toString()).toBe("1,1\n1,1");
  }
  await upload("bad.csv", Buffer.from("1,2\n0,1"));
  await expect(page.getByRole("alert")).toBeVisible();
});
test("учебник, печать, Typst, практика, билет и защита", async ({ page }) => {
  await page.getByText("Теория", { exact: true }).click();
  await expect(page.locator(".print .katex")).toHaveCount(11);
  await expect(
    page
      .locator(".print figure figcaption")
      .filter({ hasText: "Расчёт иллюстрации" }),
  ).toHaveCount(0);
  await page.pdf({
    path: "test-results/handbook.pdf",
    format: "A4",
    printBackground: true,
    margin: { top: "15mm", bottom: "15mm", left: "18mm", right: "18mm" },
  });
  const wait = page.waitForEvent("download");
  await page.getByText("Typst").click();
  await (await wait).saveAs("test-results/mai.typ");
  await page.locator("nav").getByText("Тренажёр").click();
  await page.getByText("Практика", { exact: true }).click();
  await page.getByText("Начать").click();
  await page.getByPlaceholder("Число", { exact: false }).fill("9999");
  await page.getByText("Проверить").click();
  await expect(page.getByRole("status")).toContainText("Нужно повторить");
  await page.getByText("Билет", { exact: true }).click();
  await page.getByText("Начать").click();
  await expect(page.locator(".quiz small")).toContainText("1 / 3");
  await page.getByText("Устная защита", { exact: true }).click();
  await page.getByText("Начать").click();
  await page.getByText("Открыть эталон").click();
  await page.getByText("Ответил верно").click();
  await expect(page.getByRole("status")).toContainText("Верно");
});
test("мобильный экран", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.screenshot({ path: "test-results/phone.png" });
  for (const t of ["Учебник", "Тренажёр", "Эксперименты", "Лаборатория"]) {
    await page.getByLabel("Меню").click();
    await page.locator("aside").getByText(t, { exact: true }).click();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(375);
  }
});
