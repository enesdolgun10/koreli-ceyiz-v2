"use server";

import { refresh, updateTag } from "next/cache";
import { queueOrderMails } from "./notify";
import { publicClient } from "./supabase/public";

/** Yalnızca ödeme bekleyen sipariş iptal edilir; şartı veritabanı arar. Hata varsa metnini döndürür. */
export async function cancelOrder(token: string): Promise<string | undefined> {
  const { data: cancelled, error } = await publicClient().rpc("cancel_order", { p_token: token });
  if (error) {
    console.error("Sipariş iptal edilemedi", error.code, error.message);
    return "Sipariş iptal edilemedi. Tekrar deneyin, olmazsa WhatsApp'tan yazın.";
  }
  if (!cancelled) return "Bu siparişin durumu az önce değişmiş. Sayfayı yenileyin, iptal için WhatsApp'tan yazın.";
  updateTag("products"); // Adetler stoğa döndü.
  await queueOrderMails(token, ["iptal"]);
  refresh();
}
