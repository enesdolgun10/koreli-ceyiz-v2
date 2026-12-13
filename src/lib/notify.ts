import "server-only";
import { headers } from "next/headers";
import { start } from "workflow/api";
import { orderMails } from "@/workflows/order-mails";
import { mailReady } from "./mail";
import { site } from "./site";

/** Sitenin o an açık olduğu adres; e-postadaki bağlantılar alan adı geçişinden önce de çalışsın. */
export async function siteOrigin() {
  const origin = (await headers()).get("origin");
  return origin?.startsWith("http") ? origin : site.url;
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
