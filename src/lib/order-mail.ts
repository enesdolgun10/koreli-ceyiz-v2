import { formatPrice } from "./price";
import { formatIban, parseSeller, trackingLink, type OrderItem } from "./shop";
import { site } from "./site";

export type Mail = { subject: string; text: string; html: string; replyTo?: string };

type MailItem = Pick<OrderItem, "name" | "option" | "qty">;
type MailOrder = {
  id: number;
  token: string;
  customer_name: string;
  phone: string;
  email: string;
  city: string;
  district: string;
  address: string;
  note: string | null;
  items: MailItem[];
  shipping: number;
  total: number;
  seller: Record<string, string>;
};

/** E-postanın parçaları: satır, madde listesi, düğme ya da düz bağlantı. Boş olanlar atlanır. */
type Part = string | null | false | { list: string[] } | { button: string; href: string } | { link: string; href: string };

const escape = (value: string) => value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Aynı içeriği hem düz metin hem HTML olarak kurar. Bütün metinler burada kaçırılır. */
function compose(subject: string, parts: Part[]): Mail {
  const used = parts.filter((part): part is Exclude<Part, null | false> => !!part);
  const text = used.map((part) => {
    if (typeof part === "string") return part;
    if ("list" in part) return part.list.map((line) => `- ${line}`).join("\n");
    return `${"button" in part ? part.button : part.link}: ${part.href}`;
  });
  const html = used.map((part) => {
    if (typeof part === "string") return `<p>${escape(part).replaceAll("\n", "<br>")}</p>`;
    if ("list" in part) return `<ul style="padding-left:20px">${part.list.map((line) => `<li>${escape(line)}</li>`).join("")}</ul>`;
    if ("link" in part) return `<p><a href="${escape(part.href)}" style="color:#6f4a2c">${escape(part.link)}</a></p>`;
    return `<p style="margin:24px 0"><a href="${escape(part.href)}" style="display:inline-block;background:#966842;color:#ffffff;text-decoration:none;font-weight:bold;padding:14px 26px">${escape(part.button)}</a></p>`;
  });
  return {
    subject,
    text: [...text, site.name].join("\n\n"),
    html: `<div style="font-family:Arial,sans-serif;max-width:480px;color:#2a2a2a;font-size:16px;line-height:1.6">\n<p style="font-size:22px;color:#966842;margin:0 0 16px">${site.name}</p>\n${html.join("\n")}\n</div>`,
  };
}

const itemLines = (items: MailItem[]) => items.map((item) => `${item.name}${item.option && ` (${item.option})`}, ${item.qty} adet`);
const totalLine = (order: Pick<MailOrder, "shipping" | "total">) => `Toplam ${formatPrice(order.total)} (${order.shipping === 0 ? "kargo ücretsiz" : `${formatPrice(order.shipping)} kargo dahil`})`;
const contact = `Sorunuz olursa bu e-postayı yanıtlayın ya da ${site.phone.display} numarasını arayın.`;
const orderPage = (order: { token: string }, origin: string) => `${origin}/siparis/${order.token}`;

/** "Siparişiniz kargoya verildi" e-postası. origin: sitenin o an açık olduğu adres. */
export function shippedMail(order: Pick<MailOrder, "id" | "token" | "customer_name" | "items"> & { tracking: string | null }, origin: string): Mail {
  const link = trackingLink(order.tracking);
  return compose(`Siparişiniz kargoya verildi (${order.id})`, [
    `Merhaba ${order.customer_name},`,
    `${order.id} numaralı siparişinizi kargoya verdik.`,
    { list: itemLines(order.items) },
    link ? { button: "Kargom nerede?", href: link } : order.tracking && `Kargo takibi: ${order.tracking}`,
    { link: "Siparişinizi görün", href: orderPage(order, origin) },
    contact,
  ]);
}

/** Mağaza siparişi iptal edince müşteriye gider. paid: iptalden önce ödeme alınmış mıydı. */
export function storeCancelledMail(order: Pick<MailOrder, "id" | "token" | "customer_name" | "items" | "shipping" | "total">, { paid, reason }: { paid: boolean; reason: string }, origin: string): Mail {
  return compose(`Siparişiniz iptal edildi (${order.id})`, [
    `Merhaba ${order.customer_name},`,
    `${order.id} numaralı siparişinizi iptal ettik.`,
    reason && `Nedeni: ${reason}`,
    { list: itemLines(order.items) },
    totalLine(order),
    paid
      ? "Ödediğiniz tutarı en geç 14 gün içinde, ödeme yaptığınız yolla iade edeceğiz."
      : "Bu sipariş için havale yapmayın. Yaptıysanız bize haber verin, ödemenizi iade edelim.",
    { link: "Siparişinizi görün", href: orderPage(order, origin) },
    contact,
  ]);
}

/**
 * Müşteriye sipariş özeti ve havale bilgileri. Formu herkes doldurabildiği için ad, adres ve not yazılmaz:
 * yoksa başkasının adresine istenen metin bizim adımızla gönderilebilirdi.
 */
export function receivedMail(order: MailOrder, origin: string): Mail {
  const seller = parseSeller(order.seller);
  return compose(`Siparişinizi aldık (${order.id})`, [
    "Merhaba,",
    `${order.id} numaralı siparişinizi aldık. Havalenizi yapınca hazırlamaya başlarız.`,
    { list: itemLines(order.items) },
    totalLine(order),
    `Havale bilgileri\nIBAN: ${formatIban(seller.iban)}\nAlıcı: ${seller.ibanOwner || seller.title}${seller.bank && `\nBanka: ${seller.bank}`}\nTutar: ${formatPrice(order.total)}\nAçıklama: Sipariş ${order.id}`,
    { button: "Siparişinizi görün", href: orderPage(order, origin) },
    "Sözleşmeniz de sipariş sayfanızdadır. Ödemeniz bize ulaşana kadar siparişinizi oradan iptal edebilirsiniz.",
    `${contact} Bu siparişi siz vermediyseniz bize haber verin.`,
  ]);
}

const customerLines = (order: MailOrder) =>
  `${order.customer_name}\n+${order.phone}\n${order.email}\n${order.address}\n${order.district} / ${order.city}`;

/** Mağazaya giden bildirimler. Yanıtlanınca doğrudan müşteriye gider. */
export function newOrderMail(order: MailOrder, origin: string): Mail {
  return {
    ...compose(`Yeni sipariş ${order.id}: ${formatPrice(order.total)}`, [
      "Siteden yeni sipariş geldi. Havalesi bekleniyor.",
      { list: itemLines(order.items) },
      totalLine(order),
      customerLines(order),
      order.note && `Müşterinin notu: ${order.note}`,
      { button: "Siparişi panelde aç", href: `${origin}/admin/siparis/${order.id}` },
    ]),
    replyTo: order.email,
  };
}

export function cancelledMail(order: MailOrder, origin: string): Mail {
  return {
    ...compose(`Sipariş ${order.id} iptal edildi`, [
      `Müşteri ${order.id} numaralı siparişini iptal etti. Bu siparişi hazırlamayın. Havalesi geldiyse iade edin.`,
      { list: itemLines(order.items) },
      totalLine(order),
      customerLines(order),
      { button: "Siparişi panelde aç", href: `${origin}/admin/siparis/${order.id}` },
    ]),
    replyTo: order.email,
  };
}
