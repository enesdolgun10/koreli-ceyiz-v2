import "server-only";
import { headers } from "next/headers";
import { start } from "workflow/api";
import { orderMails } from "@/workflows/order-mails";
import { mailReady } from "./mail";
import { site } from "./site";

/** Sitenin o an açık olduğu adres; müşteriye giden bağlantılar alan adı geçişinden önce de çalışsın. */
export async function siteOrigin() {
  const list = await headers();
  const origin = list.get("origin");
  if (origin?.startsWith("http")) return origin;
  // Sayfa açılırken tarayıcı origin göndermez, adres host'tan okunur.
  const host = list.get("host");
  return host ? `${list.get("x-forwarded-proto") ?? "https"}://${host}` : site.url;
}

/** E-postaları kuyruğa koyar ve beklemez. Kuyruk çalışmasa da sipariş bozulmaz, panelde görünür. */
export async function queueOrderMails(token: string, kinds: Parameters<typeof orderMails>[2]) {
  if (!mailReady()) return;
  try {
    await start(orderMails, [token, await siteOrigin(), kinds]);
  } catch (error) {
    console.error("Sipariş e-postası kuyruğa konamadı", error);
  }
}
