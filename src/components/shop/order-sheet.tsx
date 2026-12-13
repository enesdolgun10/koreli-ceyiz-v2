import { formatPrice } from "@/lib/price";
import { formatIban, ORDER_STATUS, parseSeller } from "@/lib/shop";
import { site } from "@/lib/site";
import type { CustomerOrder } from "@/lib/supabase/database.types";

/** Yalnızca kâğıtta ve PDF'te görünen sipariş dökümü. Ekranda gizlidir. */
export function OrderSheet({ order }: { order: CustomerOrder }) {
  const seller = parseSeller(order.seller);
  const date = new Date(order.created_at).toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul", dateStyle: "long" });
  return (
    <div className="siparis-kagidi text-[11pt] leading-normal text-black">
      <div className="flex items-end justify-between gap-8 border-b border-black pb-4">
        <div>
          <p className="font-display text-[22pt] leading-none">Koreli Çeyiz</p>
          <p className="mt-2">{seller.title}</p>
          <p>{site.phone.display}</p>
        </div>
        <div className="text-right">
          <p className="text-[14pt] font-semibold">Sipariş {order.id}</p>
          <p>{date}</p>
          <p>{ORDER_STATUS[order.status].label}</p>
        </div>
      </div>
      <p className="mt-6 font-semibold">Teslimat adresi</p>
      <p className="mt-1 [overflow-wrap:anywhere]">
        {order.customer_name}, +{order.phone}
        <br />
        {order.address}, {order.district} / {order.city}
      </p>
      {order.note && <p className="mt-1 [overflow-wrap:anywhere]">Not: {order.note}</p>}
      <table className="mt-8 w-full border-collapse [&_td]:border-b [&_td]:border-black/20 [&_td]:py-2 [&_td]:align-top [&_th]:border-b [&_th]:border-black [&_th]:pb-2 [&_th]:font-semibold [&_tr]:break-inside-avoid">
        <thead>
          <tr>
            <th className="text-left">Ürün</th>
            <th className="w-16 text-right">Adet</th>
            <th className="w-32 text-right">Birim fiyat</th>
            <th className="w-32 text-right">Tutar</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item) => (
            <tr key={`${item.id}-${item.option}`}>
              <td>
                {item.name}
                {item.option && ` (${item.option})`}
              </td>
              <td className="text-right">{item.qty}</td>
              <td className="text-right">{formatPrice(item.price)}</td>
              <td className="text-right">{formatPrice(item.price * item.qty)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="mt-4 ml-auto grid w-72 break-inside-avoid grid-cols-[1fr_auto] gap-y-1 [&_dd]:text-right">
        <dt>Ürünler</dt>
        <dd>{formatPrice(order.subtotal)}</dd>
        <dt>Kargo</dt>
        <dd>{order.shipping === 0 ? "Ücretsiz" : formatPrice(order.shipping)}</dd>
        <dt className="mt-1 text-[13pt] font-semibold">Toplam (KDV dahil)</dt>
        <dd className="mt-1 text-[13pt] font-semibold">{formatPrice(order.total)}</dd>
      </dl>
      {order.status === "yeni" && order.payment_method === "havale" && (
        <div className="mt-8 break-inside-avoid">
          <p className="font-semibold">Havale bilgileri</p>
          <p className="mt-1">
            {formatIban(seller.iban)}
            <br />
            Alıcı: {seller.ibanOwner || seller.title}
            {seller.bank && `, ${seller.bank}`}
            <br />
            Açıklama: Sipariş {order.id}
          </p>
        </div>
      )}
      {order.tracking && order.status !== "iptal" && <p className="mt-8 [overflow-wrap:anywhere]">Kargo takibi: {order.tracking}</p>}
      <p className="mt-10 text-[9pt]">Bu döküm bilgi içindir, fatura yerine geçmez.</p>
    </div>
  );
}
