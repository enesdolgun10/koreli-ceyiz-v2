"use server";

import { updateTag } from "next/cache";
import { saveAddress } from "./account/actions";
import { checkoutSchema, type CheckoutInput } from "./checkout-schema";
import { queueOrderMails } from "./notify";
import { sessionClient } from "./supabase/server";

export type CheckoutResult = { ok: true; token: string } | { ok: false; error: string; fields?: Record<string, string>; productId?: number };

/** Veritabanındaki place_order işlevinin hata kodları. */
const MESSAGES: Record<string, string> = {
  KC_KAPALI: "Online sipariş şu an kapalı. Bize WhatsApp'tan yazabilirsiniz.",
  KC_FORM: "Bilgilerde eksik var. Alanları kontrol edip tekrar deneyin.",
  KC_YOGUN: "Kısa sürede çok sipariş denemesi oldu. Biraz bekleyip tekrar deneyin ya da WhatsApp'tan yazın.",
  KC_URUN: "Sepetinizdeki bir ürün az önce tükendi. Sepetten çıkarıp devam edebilirsiniz.",
  KC_STOK: "Sepetinizdeki bir ürün stokta istediğiniz kadar kalmadı. Sepetten adedini azaltıp devam edebilirsiniz.",
  KC_SECENEK: "Sepetinizdeki bir ürünün seçtiğiniz rengi ya da modeli artık yok. Sepetten çıkarıp yeniden ekleyin.",
  KC_FIYAT: "Fiyat ya da kargo ücreti az önce değişti. Sayfayı yenileyip yeni tutarı görün.",
};

/** Giriş yapılmışsa sipariş hesaba bağlanır; bunu veritabanı oturumdan anlar. */
export async function placeOrder(input: CheckoutInput, remember = false): Promise<CheckoutResult> {
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) fields[String(issue.path[0])] ??= issue.message;
    return { ok: false, error: "Sipariş verilmedi. İşaretli alanları düzeltin.", fields };
  }
  const { accepted, total, ...rest } = parsed.data;
  const { data, error } = await (await sessionClient()).rpc("place_order", { p: { ...rest, accepted: String(accepted), total: total.toFixed(2) } });
  if (error) {
    const [code, id] = error.message.split(":");
    if (code in MESSAGES) return { ok: false, error: MESSAGES[code], productId: id ? Number(id) : undefined };
    console.error("Sipariş kaydedilemedi", error);
    return { ok: false, error: "Sipariş kaydedilemedi. Tekrar deneyin, olmazsa WhatsApp'tan yazın." };
  }
  updateTag("products"); // Stok azaldı.
  // Adresin kaydedilememesi alınmış siparişi bozmaz; nedenini saveAddress kayda geçirir.
  if (remember) await saveAddress(parsed.data);
  await queueOrderMails(data, ["yeni", "alindi"]);
  return { ok: true, token: data };
}
