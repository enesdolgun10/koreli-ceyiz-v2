import sharp from "sharp";
import { formatPrice } from "../../src/lib/price";
import { TEST_ADMIN } from "../mock/credentials.mts";
import { expect, login, test } from "./helpers";

// Next gezilen sayfaları gizli tutar; getByRole gizli kopyaları saymadığı için alanlar rolle aranır.
const MOCK = "http://127.0.0.1:54399";
const photo = (color: string) => sharp({ create: { width: 2400, height: 3600, channels: 3, background: color } }).jpeg().toBuffer();

test("girişsiz ziyaretçi yönetime giremez", async ({ page }) => {
  await page.goto("/admin/urun/11");
  await expect(page).toHaveURL("/admin/giris");
});

test("yanlış şifre açıkça söylenir", async ({ page }) => {
  await page.goto("/admin/giris");
  await page.getByLabel("E-posta").fill("biri@ornek.test");
  await page.getByLabel("Şifre").fill("yanlis");
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await expect(page.getByText("E-posta ya da şifre hatalı.")).toBeVisible();
});

test("ürün fotoğrafla eklenir, sitede görünür, düzenlenir, gizlenir ve silinir", async ({ page }) => {
  test.setTimeout(90_000);
  await login(page);
  await page.getByRole("link", { name: "Yeni ürün" }).click();
  await expect(page.getByRole("heading", { name: "Yeni ürün" })).toBeVisible();

  // Boş form: hatalar alanların yanında.
  await page.getByRole("button", { name: "Ürünü ekle" }).click();
  await expect(page.getByText("Ürün adını yazın")).toBeVisible();
  await expect(page.getByText("Sitede görünmesi için en az bir fotoğraf ekleyin")).toBeVisible();

  // İki fotoğraf art arda kırpılır.
  await page.getByLabel("Fotoğraf dosyası").setInputFiles([
    { name: "bir.jpg", mimeType: "image/jpeg", buffer: await photo("#966842") },
    { name: "iki.jpg", mimeType: "image/jpeg", buffer: await photo("#2a2a2a") },
  ]);
  const crop = page.getByRole("dialog", { name: "Fotoğrafı kırp" });
  await expect(crop.getByText("2 fotoğraf kaldı")).toBeVisible();
  await crop.getByRole("button", { name: "Kırp ve yükle" }).click();
  await expect(crop.getByText("2 fotoğraf kaldı")).toBeHidden();
  await crop.getByRole("button", { name: "Kırp ve yükle" }).click();
  await expect(crop).toBeHidden();
  const uploaded = page.getByRole("img", { name: "1. fotoğraf" });
  await expect(uploaded).toBeVisible();

  // Yüklenen dosya gerçekten küçültülmüş WebP mi?
  const src = new URL((await uploaded.getAttribute("src"))!, "http://127.0.0.1:3100").searchParams.get("url")!;
  expect(src).toMatch(/\/catalog\/urun\/[\w-]+\.webp$/);
  const meta = await sharp(Buffer.from(await (await fetch(src)).arrayBuffer())).metadata();
  expect(meta).toMatchObject({ format: "webp", width: 1200, height: 1600 });

  await page.getByRole("textbox", { name: "Ürün adı" }).fill("Gülşah nevresim");
  await page.getByRole("combobox", { name: /^Kategori(?!ye)/ }).selectOption({ label: "Havlular" });
  await page.getByRole("textbox", { name: "Satış fiyatı (TL)" }).fill("2.950");
  await page.getByRole("textbox", { name: "Eski fiyat (TL)" }).fill("3.500");
  await page.getByRole("button", { name: "Ürünü ekle" }).click();
  await expect(page.getByText("“Gülşah nevresim” eklendi ve sitede yayında.")).toBeVisible();
  await expect(page.getByText("Kaydedilmedi.")).toBeHidden();
  await expect(page).toHaveURL("/admin");

  // Önbellek yenilendi: ürün sayfası ve kategori güncel.
  expect((await page.request.get("/urun/gulsah-nevresim")).status()).toBe(200);
  expect(await (await page.request.get("/kategori/havlular")).text()).toContain("Gülşah nevresim");

  // Düzenleme: ad değişse de adres aynı kalır.
  await page.getByRole("link", { name: "Gülşah nevresim düzenle" }).click();
  await page.getByRole("textbox", { name: "Ürün adı" }).fill("Gülşah nevresim takımı");
  await page.getByRole("textbox", { name: "Satış fiyatı (TL)" }).fill("2750,50");
  await page.getByRole("button", { name: "Değişiklikleri kaydet" }).click();
  await expect(page.getByText("“Gülşah nevresim takımı” kaydedildi.")).toBeVisible();
  const html = await (await page.request.get("/urun/gulsah-nevresim")).text();
  expect(html).toContain("2.750,5 TL");

  // Gizle: site 404 verir.
  await page.getByRole("button", { name: "Gülşah nevresim takımı gizle" }).click();
  await expect(page.getByText("“Gülşah nevresim takımı” siteden gizlendi.")).toBeVisible();
  expect((await page.request.get("/urun/gulsah-nevresim")).status()).toBe(404);

  // Düzenleme ekranı eski hâli hatırlamaz: gizlenen ürün yanlışlıkla yeniden yayınlanmaz.
  await page.getByRole("link", { name: "Gülşah nevresim takımı düzenle" }).click();
  await expect(page.getByRole("checkbox", { name: /Sitede göster/ })).not.toBeChecked();
  await page.getByRole("link", { name: "Ürünlere dön" }).click();

  // Sil: dosyası da depodan gider.
  const confirm = page.getByRole("dialog", { name: "Ürün sil" });
  await expect(async () => {
    // Geri dönünce önce saklanan liste görünür, hemen ardından tazesi gelir ve açık pencere kapanabilir.
    if (!(await confirm.isVisible())) await page.getByRole("button", { name: "Gülşah nevresim takımı sil" }).click({ timeout: 1000 });
    await page.waitForTimeout(400);
    await expect(confirm).toBeVisible({ timeout: 100 });
  }).toPass();
  await confirm.getByRole("button", { name: "Sil" }).click();
  await expect(page.getByText("“Gülşah nevresim takımı” silindi.")).toBeVisible();
  expect((await fetch(src)).status).toBe(404);
});

test("kategori: içinde ürün varken silinmez, boşken silinir", async ({ page }) => {
  await login(page);
  await page.goto("/admin/kategori/2");
  const remove = async () => {
    await page.getByRole("button", { name: /sil$/ }).click();
    await page.getByRole("dialog", { name: "Kategori sil" }).getByRole("button", { name: "Sil" }).click();
  };
  await remove();
  await expect(page.getByText("Bu kategoride ürün var.")).toBeVisible();
  await page.goto("/admin/kategori/yeni");
  await page.getByRole("textbox", { name: "Kategori adı" }).fill("Deneme");
  await page.getByRole("button", { name: "Kategoriyi ekle" }).click();
  await expect(page.getByText("“Deneme” eklendi.")).toBeVisible();
  await page.getByRole("link", { name: /Deneme/ }).click();
  await remove();
  await expect(page.getByText("“Deneme” silindi.")).toBeVisible();
});

test("kayıtlı fotoğraf yeniden kırpılır, kapaksız kategori ürün fotoğrafını kırpar", async ({ page }) => {
  const token = await (await fetch(`${MOCK}/auth/v1/token?grant_type=password`, { method: "POST", body: JSON.stringify(TEST_ADMIN) })).json();
  const headers = { authorization: `Bearer ${token.access_token}` };
  const stored = `${MOCK}/storage/v1/object/public/catalog/`;
  // Üstü kırmızı, altı mavi: kadrajın gerçekten değiştiği renkten anlaşılır.
  const red = await sharp({ create: { width: 1200, height: 800, channels: 3, background: "#b02020" } }).png().toBuffer();
  const image = await sharp({ create: { width: 1200, height: 1600, channels: 3, background: "#2020b0" } }).composite([{ input: red, left: 0, top: 0 }]).webp().toBuffer();
  for (const path of ["kategori/eski.webp", "urun/bir.webp", "urun/iki.webp"]) {
    const form = new FormData();
    form.append("", new Blob([new Uint8Array(image)], { type: "image/webp" }));
    expect((await fetch(`${MOCK}/storage/v1/object/catalog/${path}`, { method: "POST", headers, body: form })).status).toBe(200);
  }
  const patch = (row: string, body: object) => fetch(`${MOCK}/rest/v1/${row}`, { method: "PATCH", headers, body: JSON.stringify(body) });
  await patch("categories?id=eq.2", { image: "kategori/eski.webp" });
  await patch("products?id=eq.11", { images: ["urun/bir.webp", "urun/iki.webp"] });
  const read = async (table: string, id: number) => (await (await fetch(`${MOCK}/rest/v1/${table}?id=eq.${id}`, { headers })).json())[0];
  const meta = async (path: string) => sharp(Buffer.from(await (await fetch(stored + path)).arrayBuffer())).metadata();

  await login(page);
  const crop = page.getByRole("dialog", { name: "Fotoğrafı kırp" });
  const confirm = crop.getByRole("button", { name: "Kırp", exact: true });

  // Kategori kapağı: yakınlaştır, yukarı kaydır, kaydet. Eski dosya depodan gider.
  await page.goto("/admin/kategori/2");
  await page.getByRole("button", { name: "1. fotoğrafı kırp" }).click();
  await expect(confirm).toBeEnabled();
  await expect(crop.getByRole("checkbox", { name: "Işığı ve rengi düzelt" })).not.toBeChecked();
  await crop.getByRole("slider", { name: "Yakınlaştır" }).fill("2");
  const stage = (await crop.locator("[data-testid=container]").boundingBox())!;
  await page.mouse.move(stage.x + stage.width / 2, stage.y + stage.height / 2);
  await page.mouse.down();
  await page.mouse.move(stage.x + stage.width / 2, stage.y + stage.height * 3, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(400);
  await confirm.click();
  await expect(crop).toBeHidden();
  await page.getByRole("button", { name: "Değişiklikleri kaydet" }).click();
  await expect(page.getByText("“Havlular” kaydedildi.")).toBeVisible();
  const cover = (await read("categories", 2)).image as string;
  expect(cover).toMatch(/^kategori\/[\w-]+\.webp$/);
  expect(await meta(cover)).toMatchObject({ width: 600, height: 800 });
  const { channels } = await sharp(Buffer.from(await (await fetch(stored + cover)).arrayBuffer())).stats();
  expect(channels[0].mean).toBeGreaterThan(150);
  expect(channels[2].mean).toBeLessThan(60);
  expect((await fetch(`${stored}kategori/eski.webp`)).status).toBe(404);

  // Kapaksız kategori: ürünün fotoğrafı kırpılıp kapak olur, ürününki yerinde kalır.
  await page.goto("/admin/kategori/1");
  await page.getByRole("button", { name: "Ürün fotoğrafını kırpıp kapak yap" }).click();
  await confirm.click();
  await expect(crop).toBeHidden();
  await page.getByRole("button", { name: "Değişiklikleri kaydet" }).click();
  await expect(page.getByText("“Çeyiz paketleri” kaydedildi.")).toBeVisible();
  expect((await read("categories", 1)).image).toMatch(/^kategori\//);
  expect((await fetch(`${stored}urun/bir.webp`)).status).toBe(200);

  // Ürün: ikinci fotoğraf kırpılınca sırası değişmez.
  await page.goto("/admin/urun/11");
  await page.getByRole("button", { name: "2. fotoğrafı kırp" }).click();
  await confirm.click();
  await expect(crop).toBeHidden();
  await page.getByRole("button", { name: "Değişiklikleri kaydet" }).click();
  await expect(page.getByText("“Shine çeyiz seti” kaydedildi.")).toBeVisible();
  const { images } = await read("products", 11);
  expect(images).toHaveLength(2);
  expect(images[0]).toBe("urun/bir.webp");
  expect(images[1]).not.toBe("urun/iki.webp");

  // Diğer testler fotoğrafsız örnek veriyi bekler.
  await patch("categories?id=in.(1,2)", { image: null });
  await patch("products?id=eq.11", { images: [] });
});

test("açılamayan fotoğraftan sonra form kaydedilebilir", async ({ page }) => {
  await login(page);
  await page.goto("/admin/kategori/3");
  // Sayfa doğrudan açıldı: React alanlara bağlanmadan verilen dosya görülmez (gerçekte pencereyi zaten React açar).
  await expect.poll(() => page.getByLabel("Fotoğraf dosyası").evaluate((input) => Object.keys(input).some((key) => key.startsWith("__reactProps")))).toBe(true);
  await page.getByLabel("Fotoğraf dosyası").setInputFiles({ name: "bozuk.jpg", mimeType: "image/jpeg", buffer: Buffer.from("resim degil") });
  await expect(page.getByText(/bozuk\.jpg: Bu dosya açılamadı/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Değişiklikleri kaydet" })).toBeEnabled();
});

test("çalışma saatleri değişince sitede de değişir", async ({ page }) => {
  await login(page);
  await page.goto("/admin/ayarlar");
  await page.getByLabel("Hafta içi ve cumartesi").fill("10:00 - 20:00");
  await page.getByRole("button", { name: "Saatleri kaydet" }).click();
  await expect(page.getByText("Çalışma saatleri kaydedildi.")).toBeVisible();
  expect(await (await page.request.get("/iletisim")).text()).toContain("10:00");
});

test("panel dışından değişen veri “Siteyi yenile” ile siteye yansır", async ({ page }) => {
  const price = 1700 + test.info().repeatEachIndex;
  const token = await (await fetch(`${MOCK}/auth/v1/token?grant_type=password`, { method: "POST", body: JSON.stringify(TEST_ADMIN) })).json();
  await fetch(`${MOCK}/rest/v1/products?id=eq.12`, { method: "PATCH", headers: { authorization: `Bearer ${token.access_token}` }, body: JSON.stringify({ price }) });
  expect(await (await page.request.get("/urun/bambu-havlu")).text()).not.toContain(formatPrice(price));
  await login(page);
  await page.goto("/admin/ayarlar");
  await page.getByRole("button", { name: "Siteyi yenile" }).click();
  await expect(page.getByText("Site güncel bilgilerle yenilendi.")).toBeVisible();
  expect(await (await page.request.get("/urun/bambu-havlu")).text()).toContain(formatPrice(price));
});

test("yükleme hatası sessiz kalmaz", async ({ page }) => {
  await login(page);
  await page.getByRole("link", { name: "Yeni ürün" }).click();
  await expect(page.getByRole("heading", { name: "Yeni ürün" })).toBeVisible();
  await page.getByLabel("Fotoğraf dosyası").setInputFiles({ name: "bozuk.jpg", mimeType: "image/jpeg", buffer: Buffer.from("resim degil") });
  await expect(page.getByText(/bozuk\.jpg: Bu dosya açılamadı/)).toBeVisible();
  await page.route(`${MOCK}/storage/**`, (route) => (route.request().method() === "POST" ? route.fulfill({ status: 413, headers: { "access-control-allow-origin": "*" }, json: { statusCode: "413", error: "Payload too large", message: "Dosya çok büyük" } }) : route.continue()));
  await page.getByLabel("Fotoğraf dosyası").setInputFiles({ name: "bir.jpg", mimeType: "image/jpeg", buffer: await photo("#966842") });
  await page.getByRole("button", { name: "Kırp ve yükle" }).click();
  await expect(page.getByText(/Fotoğraf yüklenemedi: Dosya çok büyük/)).toBeVisible();
});

test("büyük harfli ad düzelir, ekran görüntüsü ayıklanır", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page);
  await page.getByRole("link", { name: "Yeni ürün" }).click();
  const name = page.getByRole("textbox", { name: "Ürün adı" });
  await name.fill("ÖZDİLEK SHINE CEYIZ SETİ");
  await name.blur();
  await expect(name).toHaveValue("Özdilek Shine çeyiz seti");

  const info = page.getByRole("textbox", { name: "Açıklama" });
  await info.fill("YASTIK KILIFI: 50X70 CM");
  await info.blur();
  await expect(info).toHaveValue("Yastık kılıfı: 50x70 cm");

  // Beyaz telefon ekranının ortasında renkli bir ürün fotoğrafı, üstte saat.
  const product = await sharp({ create: { width: 1080, height: 1080, channels: 3, background: "#8c5a50" } }).png().toBuffer();
  const clock = await sharp({ create: { width: 200, height: 40, channels: 3, background: "#111" } }).png().toBuffer();
  const shot = await sharp({ create: { width: 1080, height: 2340, channels: 3, background: "#fff" } })
    .composite([{ input: product, left: 0, top: 600 }, { input: clock, left: 60, top: 40 }])
    .png()
    .toBuffer();
  await page.getByLabel("Fotoğraf dosyası").setInputFiles({ name: "IMG_1.png", mimeType: "image/png", buffer: shot });
  const crop = page.getByRole("dialog", { name: "Fotoğrafı kırp" });
  await expect(crop.getByText("Bu bir ekran görüntüsüne benziyor.")).toBeVisible();
  await expect(crop.getByRole("button", { name: "Kırp ve yükle" })).toBeInViewport({ ratio: 1 });
  await crop.getByRole("checkbox", { name: "Işığı ve rengi düzelt" }).uncheck();
  await page.waitForTimeout(500);
  await crop.getByRole("button", { name: "Kırp ve yükle" }).click();
  await expect(crop).toBeHidden();

  const src = new URL((await page.getByRole("img", { name: "1. fotoğraf" }).getAttribute("src"))!, "http://127.0.0.1:3100").searchParams.get("url")!;
  const { channels } = await sharp(Buffer.from(await (await fetch(src)).arrayBuffer())).stats();
  // Beyaz boşluk kalsaydı en açık piksel 255'e yaklaşırdı.
  expect(channels[1].max).toBeLessThan(120);
});

test("telefonda yönetim yatay taşmaz", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page);
  for (const path of ["/admin", "/admin/urun/11", "/admin/kategoriler", "/admin/siparisler", "/admin/ayarlar"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  }
});
