import { expect, login, test } from "./helpers";

const IBAN = "TR33 0006 1005 1978 6457 8413 26";

test("kapalıyken sepet yok, açılınca sipariş verilir ve panelden yürütülür", async ({ page }) => {
  test.setTimeout(120_000);

  // Bilgiler girilmeden: sadece WhatsApp.
  await page.goto("/urun/bambu-havlu");
  await expect(page.getByRole("link", { name: "WhatsApp'tan bilgi al" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sepete ekle" })).toHaveCount(0);
  await page.goto("/siparis");
  await expect(page.getByText("Online sipariş şu an kapalı.")).toBeVisible();

  // Eksik bilgiyle açılamaz.
  await login(page);
  await page.goto("/admin/ayarlar");
  await page.getByRole("checkbox", { name: /Online sipariş açık/ }).check();
  const save = page.getByRole("button", { name: "Satış bilgilerini kaydet" });
  await save.click();
  await expect(page.getByText("Sipariş almak için IBAN yazın")).toBeVisible();
  await page.getByRole("textbox", { name: /^Firma unvanı/ }).fill("Deneme Tekstil");
  await page.getByRole("textbox", { name: /^Vergi dairesi/ }).fill("Deneme");
  await page.getByRole("textbox", { name: /^Vergi numarası/ }).fill("1234567890");
  await page.getByRole("textbox", { name: /^IBAN/ }).fill(IBAN);
  await page.getByRole("textbox", { name: "Kargo ücreti (TL)" }).fill("149,90");
  await page.getByRole("textbox", { name: "Kaç TL üstü ücretsiz?" }).fill("9.000");
  await save.click();
  await expect(page.getByText("Site online sipariş alıyor.")).toBeVisible();

  // Ürüne renk eklenir (fotoğrafsız örnek ürün yayında kaydedilemediği için önce fotoğraf gerekir; bu yüzden doğrudan sunucuya yazılır).
  const { TEST_ADMIN } = await import("../mock/credentials.mts");
  const token = await (await fetch("http://127.0.0.1:54399/auth/v1/token?grant_type=password", { method: "POST", body: JSON.stringify(TEST_ADMIN) })).json();
  await fetch("http://127.0.0.1:54399/rest/v1/products?id=eq.11", { method: "PATCH", headers: { authorization: `Bearer ${token.access_token}` }, body: JSON.stringify({ options: ["Sarı", "Bej"] }) });
  await page.getByRole("button", { name: "Siteyi yenile" }).click();
  await expect(page.getByText("Site güncel bilgilerle yenilendi.")).toBeVisible();

  // Renk seçmeden eklenmez.
  await page.goto("/urun/shine-ceyiz-seti");
  await page.getByRole("button", { name: "Sepete ekle" }).click();
  await expect(page.getByText("Sepete eklemek için önce birini seçin.")).toBeVisible();
  await page.getByText("Bej", { exact: true }).click();
  await page.getByRole("button", { name: "Sepete ekle" }).click();
  await expect(page.getByText("Sepetinize eklendi.")).toBeVisible();

  // 9.500 TL: kargo ücretsiz. Çıkarıp havlu ekleyince kargo gelir.
  await page.getByRole("link", { name: "Sepete git" }).click();
  await expect(page.getByRole("heading", { name: "Sepetiniz", level: 1 })).toBeVisible();
  await expect(page.getByText("Ücretsiz", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Shine çeyiz seti sepetten çıkar" }).click();
  await expect(page.getByText("Sepetiniz boş.")).toBeVisible();

  await page.goto("/urun/bambu-havlu");
  await page.getByRole("button", { name: "Sepete ekle" }).click();
  await page.goto("/sepet");
  await page.getByRole("button", { name: "Artır" }).click();
  const total = page.locator("dd").last();
  const shown = (await total.textContent())!;
  await page.getByRole("link", { name: "Siparişe geç" }).click();

  // Boş form: alanların yanında hata, sipariş yok.
  const order = page.getByRole("button", { name: "Siparişi onayla ve ödemeye geç" });
  await order.click();
  await expect(page.getByText("Adınızı ve soyadınızı yazın")).toBeVisible();
  await expect(page.getByText("Devam etmek için onaylamanız gerekir")).toBeVisible();
  await expect(page.getByRole("radio", { name: /Banka ya da kredi kartı/ })).toBeDisabled();

  await page.getByRole("textbox", { name: "Ad soyad" }).fill("Ayşe Deneme");
  await page.getByRole("textbox", { name: "Cep telefonu" }).fill("0532 123 45 67");
  await page.getByRole("textbox", { name: "E-posta" }).fill("ayse@ornek.test");
  await page.getByRole("combobox", { name: /^İl/ }).selectOption("İzmir");
  await page.getByRole("textbox", { name: "İlçe" }).fill("Bornova");
  await page.getByRole("textbox", { name: "Açık adres" }).fill("Deneme mahallesi 1. sokak no 2");
  await page.getByRole("checkbox", { name: /okudum, onaylıyorum/ }).check();
  await order.click();

  await expect(page.getByRole("heading", { name: "Siparişinizi aldık" })).toBeVisible();
  await expect(page).toHaveURL(/\/siparis\/[0-9a-f-]{36}$/);
  const url = page.url();
  await expect(page.getByText(IBAN, { exact: true })).toBeVisible();
  await expect(page.locator("main")).toContainText(shown);
  await page.getByText("Ön bilgilendirme ve satış sözleşmeniz").click();
  await expect(page.getByText("Unvan: Deneme Tekstil").first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Sepet", exact: true }).first()).toBeVisible();

  // Panel: sipariş görünür, kargoya verilir, müşteri takip bilgisini görür ama iç notu görmez.
  await page.goto("/admin");
  await page.getByRole("link", { name: /1 sipariş ödeme bekliyor/ }).click();
  await page.getByRole("link", { name: /Ayşe Deneme, İzmir/ }).click();
  await page.getByRole("combobox", { name: "Durum" }).selectOption({ label: "Kargoda" });
  await page.getByRole("textbox", { name: "Kargo takibi" }).fill("Aras Kargo 123456");
  await page.getByRole("textbox", { name: "Kendinize not" }).fill("gizli not");
  await page.getByRole("button", { name: "Siparişi kaydet" }).click();
  await expect(page.getByText(/Sipariş \d+ kaydedildi\./)).toBeVisible();
  await page.goto(url);
  await expect(page.getByText("Aras Kargo 123456")).toBeVisible();
  await expect(page.getByText("gizli not")).toHaveCount(0);

  // Girişsiz ziyaretçi uydurma adresle sipariş göremez.
  await page.goto("/siparis/00000000-0000-4000-8000-000000000000");
  await expect(page.getByRole("heading", { name: "Siparişinizi aldık" })).toHaveCount(0);

  // Kapatınca sepet kalkar.
  await page.goto("/admin/ayarlar");
  await page.getByRole("checkbox", { name: /Online sipariş açık/ }).uncheck();
  await save.click();
  await expect(page.getByText("Online sipariş kapalı.")).toBeVisible();
});
