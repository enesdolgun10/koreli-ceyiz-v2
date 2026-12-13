import { expect, test as base, type Page } from "@playwright/test";
import { TEST_ADMIN } from "../mock/credentials.mts";

/** Her testte tarayıcı konsolu temiz kalmalı; beklenen 404 ve bilerek üretilen 413 hariç. */
export const test = base.extend<{ cleanConsole: void }>({
  cleanConsole: [
    async ({ page }, run) => {
      const problems: string[] = [];
      page.on("pageerror", (error) => problems.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error" && !/status of (404|413)/.test(message.text())) problems.push(message.text());
      });
      await run();
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export async function login(page: Page) {
  await page.goto("/admin/giris");
  await page.getByLabel("E-posta").fill(TEST_ADMIN.email);
  await page.getByLabel("Şifre").fill(TEST_ADMIN.password);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await expect(page.getByRole("heading", { name: "Ürünler", level: 1 })).toBeVisible();
}

/** Sahte posta sunucusuna bu adres için ulaşan e-postalar. */
export async function mailsTo(address: string): Promise<string[]> {
  const mails = (await (await fetch("http://127.0.0.1:54399/mails")).json()) as string[];
  return mails.filter((mail) => mail.includes(`\nTo: ${address}`));
}
