"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import type { z } from "zod";
import { fullName, sameBrand } from "@/lib/brand";
import { BUCKET } from "@/lib/images";
import { sendMail } from "@/lib/mail";
import { siteOrigin } from "@/lib/notify";
import { shippedMail, storeCancelledMail } from "@/lib/order-mail";
import { formatPrice, hasDiscount } from "@/lib/price";
import { uniqueSlug } from "@/lib/slug";
import { sessionClient } from "@/lib/supabase/server";
import { getAdminDb } from "./auth";
import {
  categorySchema,
  fieldErrors,
  orderSchema,
  priceSchema,
  productSchema,
  settingsSchema,
  shopSchema,
  type CategoryInput,
  type FieldErrors,
  type OrderInput,
  type ProductInput,
  type SettingsInput,
  type ShopInput,
} from "./schemas";

export type ActionResult = { ok: true; message: string; warning?: string } | { ok: false; error: string; fields?: FieldErrors };

type Db = NonNullable<Awaited<ReturnType<typeof getAdminDb>>>;

const SIGNED_OUT: ActionResult = { ok: false, error: "Oturumunuz kapanmış. Sayfayı yenileyip tekrar giriş yapın." };
const invalid = (error: z.ZodError): ActionResult => ({ ok: false, error: "Kaydedilmedi. İşaretli alanları düzeltin.", fields: fieldErrors(error) });

function failed(what: string, error: { message: string; code?: string }): ActionResult {
  console.error(what, error);
  return { ok: false, error: `${what}: ${error.message}` };
}

const isId = (id: unknown): id is number => Number.isInteger(id) && (id as number) > 0;

/** Kayıttan çıkan fotoğrafları depodan siler. Başarısızlık kaydı bozmaz ama mutlaka söylenir. */
async function removeImages(db: Db, refs: (string | null)[]): Promise<string | undefined> {
  const paths = refs.filter((ref): ref is string => !!ref && !ref.startsWith("http"));
  if (paths.length === 0) return;
  const { error } = await db.storage.from(BUCKET).remove(paths);
  if (!error) return;
  console.error("Görsel silinemedi", paths, error);
  return `Eski fotoğraflar depodan silinemedi (${error.message}). Site etkilenmez.`;
}

/** Boş bir adres (slug) bulup ekler. Aynı anda iki kayıt gelirse yeniden dener. */
async function insertWithSlug(db: Db, table: "products" | "categories", name: string, insert: (slug: string) => PromiseLike<{ error: { message: string; code?: string } | null }>) {
  for (let attempt = 0; ; attempt++) {
    const { data, error } = await db.from(table).select("slug");
    if (error) return error;
    const result = await insert(uniqueSlug(name, data.map((row) => row.slug), table === "products" ? "urun" : "koleksiyon"));
    if (result.error?.code !== "23505" || attempt === 2) return result.error;
  }
}

export async function signIn(_previous: string | null, form: FormData): Promise<string | null> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return "E-posta ve şifrenizi yazın.";
  const db = await sessionClient();
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === "invalid_credentials") return "E-posta ya da şifre hatalı.";
    if (error.status === 429) return "Çok fazla deneme yapıldı. Birkaç dakika bekleyip tekrar deneyin.";
    console.error("Giriş hatası", error);
    return `Giriş yapılamadı: ${error.message}`;
  }
  if (data.user.app_metadata.role !== "admin") {
    await db.auth.signOut({ scope: "local" });
    return "Bu hesabın yönetim yetkisi yok.";
  }
  redirect("/admin");
}

export async function signOut() {
  const db = await sessionClient();
  await db.auth.signOut({ scope: "local" });
  redirect("/admin/giris");
}

/** seenStock: form açılırken yazan adet. Değiştirilmediyse yazılmaz, bu arada gelen siparişin düştüğü adet geri gelmesin. */
export async function saveProduct(id: number | null, input: ProductInput, seenStock: string): Promise<ActionResult> {
  const db = await getAdminDb();
  if (!db) return SIGNED_OUT;
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const value = parsed.data;
  const known = await db.from("products").select("brand");
  if (known.error) return failed("Markalar okunamadı", known.error);
  const brand = value.brand && (known.data.find((row) => row.brand && sameBrand(row.brand, value.brand!))?.brand ?? value.brand);
  const name = fullName({ brand, name: value.name });
  const row = {
    brand,
    name: value.name,
    category_id: value.categoryId,
    price: value.price,
    old_price: value.oldPrice,
    description: value.description,
    images: value.images,
    options: value.options,
    image_options: value.imageOptions,
    is_active: value.isActive,
  };

  if (id === null) {
    const error = await insertWithSlug(db, "products", name, (slug) => db.from("products").insert({ ...row, stock: value.stock, slug }));
    if (error) return failed("Ürün eklenemedi", error);
    updateTag("products");
    return { ok: true, message: value.isActive ? `“${name}” eklendi ve sitede yayında.` : `“${name}” eklendi, sitede gizli.` };
  }

  if (!isId(id)) return { ok: false, error: "Geçersiz ürün." };
  const before = await db.from("products").select("images").eq("id", id).maybeSingle();
  if (before.error) return failed("Ürün okunamadı", before.error);
  if (!before.data) return { ok: false, error: "Bu ürün silinmiş. Listeye dönün." };
  // Ad değişse de adres (slug) aynı kalır: paylaşılan linkler ve Google sıralaması bozulmaz.
  const { error } = await db.from("products").update(String(value.stock) === seenStock ? row : { ...row, stock: value.stock }).eq("id", id).select("id").single();
  if (error) return failed("Ürün kaydedilemedi", error);
  updateTag("products");
  const warning = await removeImages(db, before.data.images.filter((ref) => !value.images.includes(ref)));
  return { ok: true, message: `“${name}” kaydedildi.`, warning };
}

export async function setProductVisibility(id: number, isActive: boolean): Promise<ActionResult> {
  const db = await getAdminDb();
  if (!db) return SIGNED_OUT;
  if (!isId(id)) return { ok: false, error: "Geçersiz ürün." };
  const { data, error } = await db.from("products").update({ is_active: Boolean(isActive) }).eq("id", id).select("brand, name").single();
  if (error) return failed("Değiştirilemedi", error);
  updateTag("products");
  return { ok: true, message: isActive ? `“${fullName(data)}” sitede yayında.` : `“${fullName(data)}” siteden gizlendi.` };
}

/** Fiyat kontrolü: aynı fiyat gelirse yalnızca bugün doğrulandığı yazılır. */
export async function updatePrice(id: number, input: string): Promise<ActionResult> {
  const db = await getAdminDb();
  if (!db) return SIGNED_OUT;
  if (!isId(id)) return { ok: false, error: "Geçersiz ürün." };
  const parsed = priceSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const price = parsed.data;
  const before = await db.from("products").select("brand, name, price, old_price").eq("id", id).maybeSingle();
  if (before.error) return failed("Ürün okunamadı", before.error);
  if (!before.data) return { ok: false, error: "Bu ürün silinmiş. Sayfayı yenileyin." };
  const name = fullName(before.data);
  // Üstü çizili fiyat yeni fiyattan yüksek değilse indirim kalmamıştır.
  const dropsDiscount = before.data.old_price !== null && !hasDiscount(price, before.data.old_price);
  const { error } = await db
    .from("products")
    .update({ price, price_checked_at: new Date().toISOString(), ...(dropsDiscount && { old_price: null }) })
    .eq("id", id)
    .select("id")
    .single();
  if (error) return failed("Fiyat kaydedilemedi", error);
  refresh();
  if (price === before.data.price) return { ok: true, message: `“${name}” fiyatı doğrulandı: ${formatPrice(price)}.` };
  updateTag("products");
  return { ok: true, message: `“${name}” artık ${formatPrice(price)}.${dropsDiscount ? " Eski fiyatı geçtiği için indirim yazısı kalktı." : ""}` };
}

export async function deleteProduct(id: number): Promise<ActionResult> {
  const db = await getAdminDb();
  if (!db) return SIGNED_OUT;
  if (!isId(id)) return { ok: false, error: "Geçersiz ürün." };
  const { data, error } = await db.from("products").delete().eq("id", id).select("brand, name, images").single();
  if (error) return failed("Ürün silinemedi", error);
  updateTag("products");
  return { ok: true, message: `“${fullName(data)}” silindi.`, warning: await removeImages(db, data.images) };
}

export async function saveCategory(id: number | null, input: CategoryInput): Promise<ActionResult> {
  const db = await getAdminDb();
  if (!db) return SIGNED_OUT;
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const value = parsed.data;
  const row = { name: value.name, description: value.description, image: value.image, sort_order: value.sortOrder, is_active: value.isActive };

  if (id === null) {
    const error = await insertWithSlug(db, "categories", value.name, (slug) => db.from("categories").insert({ ...row, slug }));
    if (error) return failed("Kategori eklenemedi", error);
    updateTag("categories");
    return { ok: true, message: `“${value.name}” eklendi. İçine ürün ekleyince sitede görünür.` };
  }

  if (!isId(id)) return { ok: false, error: "Geçersiz kategori." };
  const before = await db.from("categories").select("image").eq("id", id).maybeSingle();
  if (before.error) return failed("Kategori okunamadı", before.error);
  if (!before.data) return { ok: false, error: "Bu kategori silinmiş. Listeye dönün." };
  const { error } = await db.from("categories").update(row).eq("id", id).select("id").single();
  if (error) return failed("Kategori kaydedilemedi", error);
  updateTag("categories");
  const warning = before.data.image === value.image ? undefined : await removeImages(db, [before.data.image]);
  return { ok: true, message: `“${value.name}” kaydedildi.`, warning };
}

export async function deleteCategory(id: number): Promise<ActionResult> {
  const db = await getAdminDb();
  if (!db) return SIGNED_OUT;
  if (!isId(id)) return { ok: false, error: "Geçersiz kategori." };
  const { data, error } = await db.from("categories").delete().eq("id", id).select("name, image").single();
  if (error?.code === "23503") return { ok: false, error: "Bu kategoride ürün var. Önce ürünleri silin ya da başka kategoriye taşıyın." };
  if (error) return failed("Kategori silinemedi", error);
  updateTag("categories");
  return { ok: true, message: `“${data.name}” silindi.`, warning: await removeImages(db, [data.image]) };
}

export async function saveSettings(input: SettingsInput): Promise<ActionResult> {
  const db = await getAdminDb();
  if (!db) return SIGNED_OUT;
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { error } = await db.from("settings").upsert(
    [
      { key: "working_hours_weekdays", value: parsed.data.weekdays },
      { key: "working_hours_sunday", value: parsed.data.sunday },
    ],
    { onConflict: "key" },
  );
  if (error) return failed("Ayarlar kaydedilemedi", error);
  updateTag("settings");
  return { ok: true, message: "Çalışma saatleri kaydedildi." };
}

export async function saveShop(input: ShopInput): Promise<ActionResult> {
  const db = await getAdminDb();
  if (!db) return SIGNED_OUT;
  const parsed = shopSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const value = parsed.data;
  const rows = {
    shop_open: value.open ? "1" : "0",
    company_title: value.title,
    tax_office: value.taxOffice,
    tax_no: value.taxNo,
    mersis_no: value.mersis,
    iban: value.iban,
    iban_owner: value.ibanOwner,
    bank_name: value.bank,
    shipping_fee: value.shippingFee,
    shipping_free_over: value.freeOver,
    delivery_days: value.deliveryDays,
    carrier: value.carrier,
  };
  const { error } = await db.from("settings").upsert(
    Object.entries(rows).map(([key, text]) => ({ key, value: text })),
    { onConflict: "key" },
  );
  if (error) return failed("Satış bilgileri kaydedilemedi", error);
  updateTag("settings");
  return { ok: true, message: value.open ? "Kaydedildi. Site online sipariş alıyor." : "Kaydedildi. Online sipariş kapalı." };
}

/** seen: panelde açıkken görünen durum. Müşteri bu arada iptal ettiyse üstüne yazılmaz. */
export async function saveOrder(id: number, input: OrderInput, seen: OrderInput["status"]): Promise<ActionResult> {
  const db = await getAdminDb();
  if (!db) return SIGNED_OUT;
  if (!isId(id)) return { ok: false, error: "Geçersiz sipariş." };
  const parsed = orderSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { status, tracking, note, notify, reason } = parsed.data;
  const { data: order, error } = await db
    .from("orders")
    .update({ status, tracking: tracking || null, admin_note: note || null })
    .eq("id", id)
    .eq("status", seen)
    .select("id, token, email, customer_name, tracking, items, shipping, total")
    .maybeSingle();
  if (error) return failed("Sipariş kaydedilemedi", error);
  if (!order) return { ok: false, error: "Siparişin durumu siz bakarken değişti, müşteri iptal etmiş olabilir. Sayfayı yenileyip yeniden bakın." };
  // İptal edilince veritabanı adetleri stoğa geri ekler, vazgeçilince düşer.
  if ((status === "iptal") !== (seen === "iptal")) updateTag("products");

  const message = `Sipariş ${id} kaydedildi.`;
  const cancelled = status === "iptal" && seen !== "iptal"; // Müşterinin kendi iptalinde e-posta gitmez.
  if (!notify || !(status === "kargoda" || cancelled)) return { ok: true, message };
  const origin = await siteOrigin();
  const problem = await sendMail(order.email, cancelled ? storeCancelledMail(order, { paid: seen !== "yeni", reason }, origin) : shippedMail(order, origin));
  if (problem) return { ok: true, message, warning: `Müşteriye e-posta gönderilemedi: ${problem}. WhatsApp'tan haber verebilirsiniz.` };
  if (cancelled) return { ok: true, message: `${message} Müşteriye e-posta gönderildi.` };
  const marked = await db.from("orders").update({ shipped_mail_at: new Date().toISOString() }).eq("id", id);
  if (marked.error) console.error("E-posta tarihi yazılamadı", marked.error.message);
  return { ok: true, message: `${message} Müşteriye e-posta gönderildi.` };
}

/** Veri panel dışından değiştiyse (taşıma betiği, Supabase paneli) sitedeki kopyayı tazeler. */
export async function refreshSite(): Promise<ActionResult> {
  if (!(await getAdminDb())) return SIGNED_OUT;
  for (const tag of ["products", "categories", "settings"]) updateTag(tag);
  return { ok: true, message: "Site güncel bilgilerle yenilendi." };
}
