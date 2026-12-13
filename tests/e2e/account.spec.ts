import { TEST_ADMIN, TEST_CODE } from "../mock/credentials.mts";
import { expect, mailsTo, test } from "./helpers";

const MOCK = "http://127.0.0.1:54399";
const EMAIL = "uye@ornek.test";
const FIRST = "ilk-deneme-sifresi";
const SECOND = "ikinci-deneme-sifresi";

/** Panelden geçmeden satışı açar ya da kapatır; site sonra yenilenir. */
async function setShop(page: import("@playwright/test").Page, open: boolean) {
  const { access_token } = await (await fetch(`${MOCK}/auth/v1/token?grant_type=password`, { method: "POST", body: JSON.stringify(TEST_ADMIN) })).json();
  const rows = Object.entries({ shop_open: open ? "1" : "0", company_title: "Deneme Tekstil", iban: "TR330006100519786457841326", shipping_fee: "100", shipping_free_over: "" }).map(([key, value]) => ({ key, value: open ? value : "" }));
  await fetch(`${MOCK}/rest/v1/settings?on_conflict=key`, { method: "POST", headers: { authorization: `Bearer ${access_token}` }, body: JSON.stringify(rows) });
  const { login } = await import("./helpers");
  await login(page);
  await page.goto("/admin/ayarlar");
  await page.getByRole("button", { name: "Siteyi yenile" }).click();
  await expect(page.getByText("Site güncel bilgilerle yenilendi.")).toBeVisible();
  await page.context().clearCookies();
}

async function addTowel(page: import("@playwright/test").Page) {
  await page.goto("/urun/bambu-havlu");
  await page.getByRole("button", { name: "Sepete ekle" }).click();
  await page.getByRole("link", { name: "Sepete git" }).click();
  await page.getByRole("link", { name: "Siparişe geç" }).click();
}

test("müşteri hesap açar, adresi hatırlanır, siparişlerini görür, şifresini yeniler, hesabını siler", async ({ page, browser }) => {
  test.setTimeout(120_000);
  await setShop(page, true);

  // Sepet simgesi varken üst çubuk dar telefona sığar, hesaba menüden gidilir.
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  const name = await page.locator("header").getByText("Koreli Çeyiz").boundingBox();
  const search = await page.getByRole("button", { name: "Ürün ara" }).boundingBox();
  expect(name!.x + name!.width).toBeLessThanOrEqual(search!.x + 8); // Simgenin çevresindeki boşluk kadar pay.
  await page.getByRole("button", { name: "Menüyü aç" }).click();
  await page.getByRole("dialog", { name: "Menü" }).getByRole("link", { name: "Hesabım" }).click();
  await expect(page.getByRole("heading", { name: "Giriş yapın" })).toBeVisible();
  // Yatay tablette menü logoya da simgelere de değmez.
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/");
  const nav = await page.getByRole("navigation", { name: "Ana menü" }).boundingBox();
  const brand = await page.locator("header").getByText("Koreli Çeyiz").boundingBox();
  const icon = await page.getByRole("button", { name: "Ürün ara" }).boundingBox();
  expect(nav!.x - brand!.x - brand!.width).toBeGreaterThanOrEqual(12);
  expect(icon!.x - nav!.x - nav!.width).toBeGreaterThanOrEqual(4);
  await page.setViewportSize({ width: 1280, height: 720 });

  // Üye olmadan sipariş.
  await addTowel(page);
  await expect(page.getByText("Üye olmadan sipariş verebilirsiniz.")).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Bu adresi hesabıma kaydet" })).toHaveCount(0);
  const order = page.getByRole("button", { name: "Siparişi onayla ve ödemeye geç" });
  const fillAddress = async () => {
    await page.getByRole("textbox", { name: "Ad soyad" }).fill("Ayşe Deneme");
    await page.getByRole("textbox", { name: "Cep telefonu" }).fill("0532 123 45 67");
    await page.getByRole("combobox", { name: /^İl/ }).selectOption("İzmir");
    await page.getByRole("textbox", { name: "İlçe" }).fill("Bornova");
    await page.getByRole("textbox", { name: "Açık adres" }).fill("Deneme mahallesi 1. sokak no 2");
  };
  await fillAddress();
  await page.getByRole("textbox", { name: "E-posta" }).fill(EMAIL);
  await page.getByRole("checkbox", { name: /okudum, onaylıyorum/ }).check();
  await order.click();
  await expect(page.getByRole("heading", { name: "Siparişinizi aldık" })).toBeVisible();

  // Girişsiz hesap sayfası girişe götürür.
  await page.getByRole("link", { name: "hesabınızda" }).click();
  await expect(page).toHaveURL("/hesabim/giris");
  await page.getByRole("textbox", { name: "E-posta" }).fill(EMAIL);
  await page.getByLabel("Şifre", { exact: true }).fill("yanlis-sifre");
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await expect(page.getByText("E-posta ya da şifre hatalı.")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "E-posta" })).toHaveValue(EMAIL);

  // Hesap açma: yanlış kod, kısa şifre, sonra doğrusu.
  await page.getByRole("link", { name: "Hesap aç" }).click();
  // Yeni sayfa beklenir: Next eski sayfayı gizli tutar, e-posta yoksa oradaki kutuya yazılmaya çalışılır.
  await expect(page.getByRole("heading", { name: "Hesap açın", level: 1 })).toBeVisible();
  await page.getByRole("textbox", { name: "E-posta" }).fill(EMAIL);
  await page.getByRole("button", { name: "Kod gönder" }).click();
  await expect(page.getByText("adresine bir kod gönderdik")).toBeVisible();
  const code = page.getByRole("textbox", { name: "E-postadaki kod" });
  const password = page.getByLabel(/^(Şifre belirleyin|Yeni şifre)/);
  await code.fill("000000");
  await password.fill(FIRST);
  await page.getByRole("button", { name: "Hesabı aç" }).click();
  await expect(page.getByText("Kod hatalı ya da süresi dolmuş.")).toBeVisible();
  await page.getByRole("button", { name: "Yeni kod gönder" }).click();
  await expect(page.getByText("Yeni kod gönderdik.")).toBeVisible();
  await code.fill(TEST_CODE);
  await password.fill(FIRST);
  await page.getByRole("button", { name: "Hesabı aç" }).click();
  await expect(page.getByRole("heading", { name: "Siparişlerim" })).toBeVisible();

  // Üye olmadan aynı e-postayla verilen sipariş de listede. Müşteri panele giremez.
  await expect(page.getByRole("link", { name: /Sipariş \d+.*Ödeme bekleniyor.*Bambu havlu/ })).toHaveCount(1);
  await page.goto("/admin/siparisler");
  await expect(page).toHaveURL("/admin/giris");

  // İkinci sipariş: e-posta hazır, adres kaydedilir.
  await addTowel(page);
  await expect(page.getByText(`${EMAIL} hesabıyla sipariş veriyorsunuz.`)).toBeVisible();
  await expect(page.getByRole("textbox", { name: "E-posta" })).toHaveValue(EMAIL);
  await fillAddress();
  await page.getByRole("checkbox", { name: /okudum, onaylıyorum/ }).check();
  await order.click();
  await expect(page.getByRole("heading", { name: "Siparişinizi aldık" })).toBeVisible();
  await page.getByRole("link", { name: "Hesabım" }).first().click();
  await expect(page.getByRole("link", { name: /Sipariş \d+.*Bambu havlu/ })).toHaveCount(2);
  await expect(page.getByRole("textbox", { name: "Ad soyad" })).toHaveValue("Ayşe Deneme");

  // Ödemesi beklenen sipariş iptal edilir. Panelde eski hâli açık kalan mağaza iptalin üstüne yazamaz.
  await page.getByRole("link", { name: /Sipariş 1002/ }).click();
  const panel = await browser.newPage();
  const { login } = await import("./helpers");
  await login(panel);
  await panel.goto("/admin/siparis/1002");
  await page.getByRole("button", { name: "Siparişi iptal et" }).click();
  const confirm = page.getByRole("dialog", { name: "Siparişi iptal et" });
  await confirm.getByRole("button", { name: "Vazgeç" }).click();
  await page.getByRole("button", { name: "Siparişi iptal et" }).click();
  await confirm.getByRole("button", { name: "İptal et" }).click();
  await expect(page.getByText("Bu sipariş iptal edildi.")).toBeVisible();
  await expect.poll(() => mailsTo("koreliceyiz@gmail.com"), { timeout: 20_000 }).toHaveLength(3); // İki yeni sipariş, bir iptal.
  await expect(page.getByRole("button", { name: "Siparişi iptal et" })).toHaveCount(0);
  await expect(page.getByText("Havale bilgileri").filter({ visible: true })).toHaveCount(0);
  await panel.getByRole("combobox", { name: "Durum" }).selectOption({ label: "Ödeme alındı" });
  await panel.getByRole("button", { name: "Siparişi kaydet" }).click();
  await expect(panel.getByText(/durumu siz bakarken değişti/)).toBeVisible();
  await panel.reload();
  await expect(panel.getByText(/Müşteri .* tarihinde iptal etti/)).toBeVisible();
  await panel.close();
  await page.getByRole("link", { name: "Hesabım" }).first().click();
  await expect(page.getByRole("link", { name: /Sipariş 1002.*İptal edildi/ })).toBeVisible();

  // Adres hesaptan düzeltilir, sipariş formuna hazır gelir. Sayfalar arası geçiş bağlantıyla, yenilemeden.
  await page.getByRole("textbox", { name: "İlçe" }).fill("K");
  await page.getByRole("button", { name: "Adresi kaydet" }).click();
  await expect(page.getByText("İlçeyi yazın")).toBeVisible();
  await page.getByRole("textbox", { name: "İlçe" }).fill("Karşıyaka");
  await page.getByRole("button", { name: "Adresi kaydet" }).click();
  await expect(page.getByText("Adresiniz kaydedildi.")).toBeVisible();
  await addTowel(page);
  await expect(page.getByRole("textbox", { name: "İlçe" })).toHaveValue("Karşıyaka");
  await expect(page.getByRole("textbox", { name: "Cep telefonu" })).toHaveValue("0532 123 45 67");
  await expect(page.getByRole("combobox", { name: /^İl/ })).toHaveValue("İzmir");

  // Çıkış, siparişten girişe gidip geri dönüş.
  await page.goto("/hesabim");
  await page.getByRole("button", { name: "Çıkış yap" }).click();
  await expect(page).toHaveURL("/hesabim/giris");
  await page.goto("/siparis");
  await page.getByRole("link", { name: "giriş yapın" }).click();
  await page.getByRole("link", { name: "Şifremi unuttum" }).click();
  await expect(page.getByRole("heading", { name: "Şifrenizi yenileyin", level: 1 })).toBeVisible();
  await page.getByRole("textbox", { name: "E-posta" }).fill(EMAIL);
  await page.getByRole("button", { name: "Kod gönder" }).click();
  await code.fill(TEST_CODE);
  await password.fill(SECOND);
  await page.getByRole("button", { name: "Şifreyi değiştir" }).click();
  await expect(page).toHaveURL("/siparis");
  await expect(page.getByRole("textbox", { name: "İlçe" })).toHaveValue("Karşıyaka");

  // Aynı e-postayla ikinci hesap açılmaz.
  await page.goto("/hesabim/uye-ol");
  await page.getByRole("textbox", { name: "E-posta" }).fill(EMAIL);
  await page.getByRole("button", { name: "Kod gönder" }).click();
  await expect(page.getByText("Bu e-postayla bir hesap var.")).toBeVisible();

  // Hesap silinince eski şifre de yenisi de geçmez.
  await page.goto("/hesabim");
  await page.getByRole("button", { name: "Hesabımı sil" }).click();
  await page.getByRole("dialog", { name: "Hesabı sil" }).getByRole("button", { name: "Hesabı sil" }).click();
  await expect(page).toHaveURL("/hesabim/giris");
  await page.getByRole("textbox", { name: "E-posta" }).fill(EMAIL);
  await page.getByLabel("Şifre", { exact: true }).fill(SECOND);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await expect(page.getByText("E-posta ya da şifre hatalı.")).toBeVisible();

  // Sonraki testler siparişsiz ve kapalı mağazayla başlar.
  await fetch(`${MOCK}/reset`);
  await setShop(page, false);
});
