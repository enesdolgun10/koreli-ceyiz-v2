import { RetryableError } from "workflow";
import { sendMail } from "@/lib/mail";
import { cancelledMail, newOrderMail, receivedMail } from "@/lib/order-mail";
import { site } from "@/lib/site";
import { publicClient } from "@/lib/supabase/public";

const MAILS = {
  yeni: { build: newOrderMail, toStore: true },
  alindi: { build: receivedMail, toStore: false },
  iptal: { build: cancelledMail, toStore: true },
};

/** Sipariş e-postaları. Biri gitmese de öbürü gider; gitmeyen kendi başına yeniden denenir. */
export async function orderMails(token: string, origin: string, kinds: (keyof typeof MAILS)[]) {
  "use workflow";
  await Promise.allSettled(kinds.map((kind) => sendOrderMail(token, origin, kind)));
}

async function sendOrderMail(token: string, origin: string, kind: keyof typeof MAILS) {
  "use step";
  const { data: order, error } = await publicClient().rpc("get_order", { p_token: token });
  const { build, toStore } = MAILS[kind];
  const problem = error?.message ?? (order ? await sendMail(toStore ? site.email : order.email, build(order, origin)) : "sipariş bulunamadı");
  if (problem) throw new RetryableError(`Sipariş e-postası (${kind}) gitmedi: ${problem}`, { retryAfter: "10m" });
}
sendOrderMail.maxRetries = 12; // Yaklaşık iki saat.
