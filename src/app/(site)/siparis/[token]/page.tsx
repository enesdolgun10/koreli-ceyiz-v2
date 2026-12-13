import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CancelOrder } from "@/components/shop/cancel-order";
import { Contract, PreInfo } from "@/components/shop/contract";
import { CopyButton } from "@/components/shop/copy-button";
import { OrderSheet } from "@/components/shop/order-sheet";
import { PrintButton } from "@/components/shop/print-button";
import { Totals } from "@/components/shop/totals";
import { formatPrice } from "@/lib/price";
import { formatIban, ORDER_STATUS, parseSeller, trackingLink } from "@/lib/shop";
import { publicClient } from "@/lib/supabase/public";
import { whatsappLink } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Siparişiniz", robots: { index: false, follow: false }, referrer: "no-referrer" };

type Props = PageProps<"/siparis/[token]">;

export default function OrderPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="sayfa min-h-[60svh] py-20 text-gri">Siparişiniz açılıyor…</p>}>
      <OrderContent params={params} />
    </Suspense>
  );
}

async function OrderContent({ params }: Pick<Props, "params">) {
  const { token } = await params;
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(token)) notFound();
  const { data: order, error } = await publicClient().rpc("get_order", { p_token: token });
  if (error) throw new Error(`Sipariş okunamadı: ${error.message}`);
  if (!order) notFound();
  const seller = parseSeller(order.seller);
  const waiting = order.status === "yeni" && order.payment_method === "havale";
  const cargo = trackingLink(order.tracking);
  const file = `Koreli Çeyiz sipariş ${order.id}`;

  return (
    <div className="sayfa pt-10 pb-24 lg:pt-16 lg:pb-36 print:p-0">
      <OrderSheet order={order} />
      <div className="print:hidden">
        <h1 className="baslik max-w-[18ch]">{waiting ? "Siparişinizi aldık" : `Sipariş ${order.id}`}</h1>
        <p className="mt-5 max-w-xl text-[1.0625rem] leading-relaxed text-gri" role="status">
          {waiting ? "Havalenizi yapınca ürünlerinizi hazırlamaya başlarız." : ORDER_STATUS[order.status].customer} Bu sayfanın adresini saklayın, siparişinizin durumunu buradan görebilirsiniz. Bütün siparişleriniz{" "}
          <Link href="/hesabim" prefetch={false} className="underline underline-offset-4">
            hesabınızda
          </Link>{" "}
          bir arada durur.
        </p>
        <div className="mt-12 grid gap-14 lg:grid-cols-[1.2fr_1fr] lg:gap-24">
          <div className="grid content-start gap-12">
            {waiting && (
              <section aria-labelledby="havale-baslik" className="bg-krem p-6 sm:p-9">
                <h2 id="havale-baslik" className="font-display text-3xl">
                  Havale bilgileri
                </h2>
                <dl className="mt-6 divide-y divide-antrasit/15">
                  {[
                    { label: "Tutar", text: formatPrice(order.total), copy: order.total.toFixed(2).replace(".", ",") },
                    { label: "IBAN", text: formatIban(seller.iban), copy: seller.iban },
                    { label: "Alıcı", text: seller.ibanOwner || seller.title, copy: seller.ibanOwner || seller.title },
                    { label: "Açıklama", text: `Sipariş ${order.id}`, copy: `Sipariş ${order.id}` },
                  ].map((row) => (
                    <div key={row.label} className="flex items-center justify-between gap-4 py-2.5">
                      <div className="min-w-0">
                        <dt className="text-[0.9375rem] text-gri">{row.label}</dt>
                        <dd className="font-medium [overflow-wrap:anywhere]">{row.text}</dd>
                      </div>
                      <CopyButton value={row.copy} label={row.label} />
                    </div>
                  ))}
                </dl>
                {seller.bank && <p className="mt-4 text-gri">{seller.bank}</p>}
                <p className="mt-4 leading-relaxed">Açıklamaya sipariş numaranızı yazın, ödemenizi hemen bulalım. Havale 3 iş günü içinde ulaşmazsa siparişi iptal edebiliriz.</p>
                <a
                  href={whatsappLink(`Merhaba, ${order.id} numaralı siparişi verdim. Toplam ${formatPrice(order.total)}.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="dugme dugme-whatsapp mt-6 w-full sm:w-auto"
                >
                  WhatsApp&apos;tan haber verin
                </a>
              </section>
            )}
            {order.tracking && order.status !== "iptal" && (
              <section>
                <h2 className="font-display text-3xl">Kargo takibi</h2>
                {cargo ? (
                  <a href={cargo} target="_blank" rel="noopener noreferrer" className="dugme mt-5">
                    Kargom nerede?
                  </a>
                ) : (
                  <p className="mt-3 [overflow-wrap:anywhere]">{order.tracking}</p>
                )}
              </section>
            )}
            <section>
              <h2 className="font-display text-3xl">Teslimat adresi</h2>
              <p className="mt-4 leading-relaxed [overflow-wrap:anywhere] whitespace-pre-line">
                {order.customer_name}
                <br />
                {order.address}
                <br />
                {order.district} / {order.city}
              </p>
              {order.note && <p className="mt-3 text-gri [overflow-wrap:anywhere]">Not: {order.note}</p>}
            </section>
          </div>
          <section>
            <h2 className="font-display text-3xl">Sipariş {order.id}</h2>
            <ul className="my-6 grid gap-3 border-b border-antrasit/15 pb-6">
              {order.items.map((item) => (
                <li key={`${item.id}-${item.option}`} className="flex justify-between gap-5">
                  <span>
                    {item.name}
                    <span className="block text-[0.9375rem] text-gri">{[item.option, `${item.qty} adet`].filter(Boolean).join(", ")}</span>
                  </span>
                  <span className="shrink-0">{formatPrice(item.price * item.qty)}</span>
                </li>
              ))}
            </ul>
            <Totals subtotal={order.subtotal} shipping={order.shipping} total={order.total} />
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
              <PrintButton part="siparis" fileName={file}>
                Yazdır ya da PDF kaydet
              </PrintButton>
              {order.status === "yeni" && <CancelOrder token={token} />}
            </div>
            {order.status === "odendi" && (
              <p className="mt-5 leading-relaxed">
                Vazgeçtiyseniz{" "}
                <a href={whatsappLink(`Merhaba, ${order.id} numaralı siparişimi iptal etmek istiyorum.`)} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                  WhatsApp&apos;tan yazın
                </a>
                , kargoya vermeden iptal edip paranızı iade edelim.
              </p>
            )}
            {order.status === "iptal" && (
              <p className="mt-5 leading-relaxed">
                Havale yaptıysanız{" "}
                <a href={whatsappLink(`Merhaba, iptal edilen ${order.id} numaralı siparişimin parasını iade almak istiyorum.`)} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                  WhatsApp&apos;tan yazın
                </a>
                , paranızı iade edelim.
              </p>
            )}
          </section>
        </div>
      </div>
      <section className="sozlesme-kagidi mt-20 max-w-[68ch]" aria-label="Sözleşme">
        <details className="border-y border-antrasit/15">
          <summary className="py-5 font-medium print:hidden">Ön bilgilendirme ve satış sözleşmeniz</summary>
          <div className="pb-8">
            <PreInfo seller={seller} order={order} />
            <Contract seller={seller} order={order} />
            <PrintButton part="sozlesme" fileName={`${file} sözleşmesi`} className="mt-8 min-h-11 underline underline-offset-4 print:hidden">
              Sözleşmeyi yazdır
            </PrintButton>
          </div>
        </details>
      </section>
    </div>
  );
}
