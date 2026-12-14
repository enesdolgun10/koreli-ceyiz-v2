import { expect, test } from "./helpers";

test("ana sayfa açılır ve koleksiyona götürür", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "tr");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.goto("/koleksiyonlar");
  await page.getByRole("main").getByRole("link", { name: /Havlular/ }).first().click();
  await expect(page).toHaveURL("/kategori/havlular");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Havlular");
});

test("ürün sayfası fiyat, indirim, WhatsApp ve yapısal veri içerir", async ({ page }) => {
  await page.goto("/urun/shine-ceyiz-seti");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Shine çeyiz seti");
  await expect(page.getByText("9.500 TL").first()).toBeVisible();
  await expect(page.getByText("%24 indirim").first()).toBeVisible();
  const href = await page.getByRole("link", { name: "WhatsApp'tan bilgi al" }).getAttribute("href");
  expect(decodeURIComponent(href!)).toContain("/urun/shine-ceyiz-seti");
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  const product = blocks.map((text) => JSON.parse(text)).find((data) => data["@type"] === "Product");
  expect(product).toMatchObject({ name: "Shine çeyiz seti", offers: { priceCurrency: "TRY" } });
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/urun\/shine-ceyiz-seti$/);
});

for (const path of ["/olmayan-sayfa", "/urun/olmayan-urun", "/kategori/olmayan", "/urun/gizli-havlu"]) {
  test(`gerçek 404 döner: ${path}`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
}

// Google sayfayı böyle okur: içerik taslağın arkasında değil, doğrudan ana bölümde olmalı.
for (const [path, heading] of [["/urun/shine-ceyiz-seti", "Shine çeyiz seti"], ["/kategori/havlular", "Havlular"]]) {
  test(`içerik HTML'de doğrudan gelir: ${path}`, async ({ request }) => {
    const html = await (await request.get(path)).text();
    const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
    expect(main).toContain("<h1");
    expect(main).toContain(heading);
    expect(main).not.toContain("aria-busy");
  });
}

test("site içinde gezerken koleksiyondan ürüne ve geri dönülür", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  await page.goto("/kategori/havlular");
  await page.getByRole("main").getByRole("link", { name: /Bambu havlu/i }).first().click();
  await expect(page).toHaveURL("/urun/bambu-havlu");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Bambu havlu/i);
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Havlular");
  expect(errors).toEqual([]);
});

test("eski adresler 301 ile taşınır", async ({ request }) => {
  const at = async (path: string) => {
    const response = await request.get(path, { maxRedirects: 0 });
    return [response.status(), new URL(response.headers().location, "http://127.0.0.1:3100").pathname];
  };
  expect(await at("/products/12")).toEqual([301, "/urun/bambu-havlu"]);
  expect(await at("/categories/havlular")).toEqual([301, "/kategori/havlular"]);
  expect(await at("/products/99999")).toEqual([302, "/koleksiyonlar"]);
});

test("site haritası gizli ürünü içermez, robots yönetimi kapatır", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/urun/bambu-havlu");
  expect(sitemap).not.toContain("gizli-havlu");
  expect(sitemap).toContain("/ceyiz-listesi");
  expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /admin");
});

test("arama Türkçe karaktersiz yazımı bulur", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Ürün ara" }).click();
  await page.getByRole("searchbox", { name: "Aranacak kelime" }).fill("CEYIZ seti");
  await page.getByRole("dialog").getByRole("link", { name: /Shine/ }).click();
  await expect(page).toHaveURL("/urun/shine-ceyiz-seti");
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("favori eklenir, yenilemede kalır ve çıkarılır", async ({ page }) => {
  await page.goto("/urun/bambu-havlu");
  await page.getByRole("button", { name: "Favorilere ekle: Bambu havlu" }).click();
  await page.reload();
  await page.getByRole("link", { name: "Favoriler, 1 ürün" }).click();
  await expect(page.getByRole("main").getByRole("link", { name: /Bambu havlu/ }).first()).toBeVisible();
  await page.getByRole("button", { name: "Favorilerden çıkar: Bambu havlu" }).click();
  await expect(page.getByRole("main").getByRole("link", { name: /Bambu havlu/ })).toHaveCount(0);
});

test.describe("telefon", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("menü açılır ve sayfaya götürür", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Menüyü aç" }).click();
    await page.getByRole("dialog", { name: "Menü" }).getByRole("link", { name: /İletişim/ }).click();
    await expect(page).toHaveURL("/iletisim");
    await expect(page.getByRole("dialog", { name: "Menü" })).toBeHidden();
  });

  for (const path of ["/", "/koleksiyonlar", "/kategori/havlular", "/urun/shine-ceyiz-seti", "/favoriler", "/magazamiz", "/hakkimizda", "/iletisim", "/ceyiz-listesi", "/sepet", "/mesafeli-satis-sozlesmesi", "/teslimat-ve-iade", "/gizlilik"]) {
    test(`yatay taşma yok: ${path}`, async ({ page }) => {
      await page.goto(path);
      const [content, screen] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      expect(content).toBeLessThanOrEqual(screen);
    });
  }
});

test("hareket azaltma açıkken içerik görünür kalır", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("telefonda havlu alt çubuğun arkasına taşar, sonraki bölümün yeri değişmez", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await page.goto("/");
  const box = (selector: string) => page.locator(selector).evaluate((el) => el.getBoundingClientRect().toJSON() as DOMRect);
  // Safari, ekranın %105'inden uzun yapışkan öğenin rengini alt çubuğa boyamaz.
  expect((await box(".silk-stage")).height).toBeGreaterThan(760 * 1.1);
  // Sahne ayrı bir katmanın içinde durmazsa Safari onu alt çubuğun çizgisinde keser.
  expect(await page.locator(".silk-hero").evaluate((el) => getComputedStyle(el).transform)).not.toBe("none");
  const hero = await box(".silk-hero");
  expect(hero.height).toBeCloseTo(760 * 2.35, 0);
  expect((await box("#koleksiyonlar")).top).toBeCloseTo(hero.bottom, 0);
  // Havlu kalkana kadar sahne yerinde durur, sonra sonraki bölüm taşan kısmın üstünden gelir.
  await page.evaluate(() => window.scrollTo({ top: 760 * 1.34, behavior: "instant" }));
  expect((await box(".silk-stage")).top).toBeCloseTo(0, 0);
  await page.evaluate(() => window.scrollTo({ top: 760 * 1.65, behavior: "instant" }));
  expect((await box(".silk-stage")).top).toBeCloseTo(760 * -0.3, 0);
  expect(await page.evaluate(() => document.elementFromPoint(195, 750)?.closest("#koleksiyonlar") !== null)).toBe(true);
  await context.close();
});
