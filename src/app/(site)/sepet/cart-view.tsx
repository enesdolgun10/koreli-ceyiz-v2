"use client";

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus } from "lucide-react";
import { Totals } from "@/components/shop/totals";
import { useCartItems, type Shipping } from "@/components/shop/use-cart-items";
import { removeLine, setQty } from "@/lib/cart";
import { fullName } from "@/lib/brand";
import { imageUrl } from "@/lib/images";
import { formatPrice } from "@/lib/price";

const step = "grid size-11 place-items-center hover:text-kahve disabled:opacity-30";

export function CartView({ shipping }: { shipping: Shipping }) {
  const { status, rows, blocked, totals } = useCartItems(shipping);

  if (status === "loading") return <p className="text-gri">Sepetiniz yükleniyor…</p>;
  if (status === "error") return <p>Ürünler yüklenemedi. İnternet bağlantınızı kontrol edip sayfayı yenileyin.</p>;
  if (rows.length === 0) {
    return (
      <div className="max-w-xl text-[1.0625rem] leading-relaxed">
        <p>Sepetiniz boş. Beğendiğiniz ürünün sayfasından sepete ekleyebilirsiniz.</p>
        <Link href="/koleksiyonlar" className="dugme mt-7">
          Koleksiyonları gör
        </Link>
      </div>
    );
  }
  const left = shipping.freeOver !== null && totals.shipping > 0 ? shipping.freeOver - totals.subtotal : 0;

  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_22rem] lg:gap-20">
      <ul className="divide-y divide-antrasit/15 border-y border-antrasit/15">
        {rows.map(({ line, item, available, max, short }) => (
          <li key={`${line.id}-${line.option}`} className="flex gap-4 py-5 sm:gap-6">
            <div className="relative aspect-3/4 w-24 shrink-0 self-start overflow-clip bg-krem sm:w-28">
              {item?.images[0] && <Image src={imageUrl(item.optionImages[line.option] ?? item.images[0])} alt="" fill sizes="256px" className={`object-cover ${available ? "" : "opacity-50"}`} />}
            </div>
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex flex-wrap justify-between gap-x-6 gap-y-1">
                {item ? (
                  <Link href={`/urun/${item.slug}`} className="font-medium hover:underline">
                    {fullName(item)}
                  </Link>
                ) : (
                  <span className="font-medium">Bu ürün artık satışta değil</span>
                )}
                {item && available && <span className="font-semibold text-kahve-koyu">{formatPrice(item.price * line.qty)}</span>}
              </div>
              {line.option && <p className="mt-1 text-[0.9375rem] text-gri">{line.option}</p>}
              {!available && <p className="hata mt-2">{item ? "Tükendi. " : ""}Devam etmek için sepetten çıkarın.</p>}
              {short && <p className="hata mt-2">Stokta {item!.stock} adet kaldı. Devam etmek için adedi azaltın.</p>}
              <div className="mt-auto flex items-center justify-between pt-3">
                {available ? (
                  <div className="flex items-center border border-antrasit/25 bg-white" role="group" aria-label={`${item && fullName(item)} adedi`}>
                    <button type="button" className={step} aria-label="Azalt" disabled={line.qty <= 1} onClick={() => setQty(line, line.qty - 1)}>
                      <Minus size={16} />
                    </button>
                    <span className="min-w-7 text-center" aria-live="polite">
                      {line.qty}
                    </span>
                    <button type="button" className={step} aria-label="Artır" disabled={line.qty >= max} onClick={() => setQty(line, line.qty + 1)}>
                      <Plus size={16} />
                    </button>
                  </div>
                ) : (
                  <span />
                )}
                <button type="button" className="min-h-11 text-[0.9375rem] text-gri underline-offset-4 hover:text-antrasit hover:underline" aria-label={`${item ? fullName(item) : "Ürün"} sepetten çıkar`} onClick={() => removeLine(line)}>
                  Çıkar
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <div className="lg:sticky lg:top-32 lg:self-start">
        <Totals {...totals} />
        {left > 0 && <p className="mt-4 text-[0.9375rem] leading-relaxed text-gri">{formatPrice(left)} daha ekleyin, kargo ücretsiz olsun.</p>}
        {blocked ? (
          <button type="button" disabled className="dugme mt-6 w-full opacity-60">
            Siparişe geç
          </button>
        ) : (
          <Link href="/siparis" className="dugme mt-6 w-full">
            Siparişe geç
          </Link>
        )}
      </div>
    </div>
  );
}
