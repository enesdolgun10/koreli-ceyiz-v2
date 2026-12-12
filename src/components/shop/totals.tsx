import { formatPrice } from "@/lib/price";

export function Totals({ subtotal, shipping, total }: { subtotal: number; shipping: number; total: number }) {
  return (
    <dl className="grid grid-cols-[1fr_auto] gap-y-2.5">
      <dt className="text-gri">Ürünler</dt>
      <dd className="text-right">{formatPrice(subtotal)}</dd>
      <dt className="text-gri">Kargo</dt>
      <dd className="text-right">{shipping === 0 ? "Ücretsiz" : formatPrice(shipping)}</dd>
      <dt className="mt-2 border-t border-antrasit/15 pt-4 font-medium">Toplam (KDV dahil)</dt>
      <dd className="mt-2 border-t border-antrasit/15 pt-4 text-right text-xl font-semibold text-kahve-koyu">{formatPrice(total)}</dd>
    </dl>
  );
}
