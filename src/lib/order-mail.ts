import { trackingLink, type OrderItem } from "./shop";
import { site } from "./site";

export type Mail = { subject: string; text: string; html: string };

const escape = (value: string) => value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

type ShippedOrder = { id: number; token: string; customer_name: string; tracking: string | null; items: OrderItem[] };

/** "Siparişiniz kargoya verildi" e-postası. origin: sitenin o an açık olduğu adres. */
export function shippedMail(order: ShippedOrder, origin: string): Mail {
  const page = `${origin}/siparis/${order.token}`;
  const link = trackingLink(order.tracking);
  const items = order.items.map((item) => `${item.name}${item.option && ` (${item.option})`}, ${item.qty} adet`);
  const button = (href: string, label: string) =>
    `<p style="margin:24px 0"><a href="${escape(href)}" style="display:inline-block;background:#966842;color:#ffffff;text-decoration:none;font-weight:bold;padding:14px 26px">${label}</a></p>`;
  return {
    subject: `Siparişiniz kargoya verildi (${order.id})`,
    text: [
      `Merhaba ${order.customer_name},`,
      `${order.id} numaralı siparişinizi kargoya verdik.`,
      items.join("\n"),
      order.tracking && `Kargo takibi: ${order.tracking}`,
      `Siparişiniz: ${page}`,
      `Sorunuz olursa bu e-postayı yanıtlayın ya da ${site.phone.display} numarasını arayın.`,
      site.name,
    ]
      .filter(Boolean)
      .join("\n\n"),
    html: `<div style="font-family:Arial,sans-serif;max-width:480px;color:#2a2a2a;font-size:16px;line-height:1.6">
<p style="font-size:22px;color:#966842;margin:0 0 16px">${site.name}</p>
<p>Merhaba ${escape(order.customer_name)},</p>
<p>${order.id} numaralı siparişinizi kargoya verdik.</p>
<ul style="padding-left:20px">${items.map((item) => `<li>${escape(item)}</li>`).join("")}</ul>
${link ? button(link, "Kargom nerede?") : order.tracking ? `<p>Kargo takibi: <strong>${escape(order.tracking)}</strong></p>` : ""}
<p><a href="${escape(page)}" style="color:#6f4a2c">Siparişinizi görün</a></p>
<p>Sorunuz olursa bu e-postayı yanıtlayın ya da ${site.phone.display} numarasını arayın.</p>
</div>`,
  };
}
