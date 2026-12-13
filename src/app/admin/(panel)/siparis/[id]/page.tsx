import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderForm } from "@/components/admin/order-form";
import { StatusBadge } from "@/components/admin/status-badge";
import { Totals } from "@/components/shop/totals";
import { requireAdminDb } from "@/lib/admin/auth";
import { orderDate } from "@/lib/admin/dates";
import { imageUrl } from "@/lib/images";
import { mailReady } from "@/lib/mail";
import { siteOrigin } from "@/lib/notify";
import { formatPrice } from "@/lib/price";

export const metadata: Metadata = { title: "Sipariş" };

export default async function AdminOrderPage({ params }: PageProps<"/admin/siparis/[id]">) {
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();
  const db = await requireAdminDb();
  const { data: order, error } = await db.from("orders").select("*").eq("id", Number(id)).maybeSingle();
  if (error) throw new Error(`Sipariş okunamadı: ${error.message}`);
  if (!order) notFound();
  const ready = mailReady();
  const message = `Merhaba ${order.customer_name}, Koreli Çeyiz'den ${order.id} numaralı siparişiniz için yazıyoruz.\n${await siteOrigin()}/siparis/${order.token}`;

  return (
    <div className="max-w-5xl">
      <Link href="/admin/siparisler" className="text-gri hover:underline">
        Siparişlere dön
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <h1 className="font-display text-4xl">Sipariş {order.id}</h1>
        <StatusBadge status={order.status} />
      </div>
      <p className="mt-2 text-gri">{orderDate(order.created_at)}, {order.payment_method === "havale" ? "havale ile ödenecek" : "kartla ödeme"}</p>
      {order.status === "iptal" && order.customer_cancelled_at && (
        <p className="mt-3 font-medium">Müşteri {orderDate(order.customer_cancelled_at)} tarihinde iptal etti. Havale geldiyse iade edin.</p>
      )}
      <div className="mt-9 grid gap-12 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
        <div className="grid content-start gap-10">
          <section>
            <h2 className="mb-2 font-display text-2xl">Ürünler</h2>
            <ul className="mb-5 divide-y divide-antrasit/10 border-b border-antrasit/10">
              {order.items.map((item) => (
                <li key={`${item.id}-${item.option}`} className="flex gap-4 py-4">
                  <span className="relative block h-20 w-15 shrink-0 bg-krem">{item.image && <Image src={imageUrl(item.image)} alt="" fill sizes="96px" className="object-cover" />}</span>
                  <span className="min-w-0 flex-1">
                    <Link href={`/admin/urun/${item.id}`} className="font-medium hover:underline">
                      {item.name}
                    </Link>
                    {item.option && <span className="block font-medium text-kahve-koyu">{item.option}</span>}
                    <span className="block text-sm text-gri">
                      {item.qty} adet x {formatPrice(item.price)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
            <Totals subtotal={order.subtotal} shipping={order.shipping} total={order.total} />
          </section>
          <section className="[overflow-wrap:anywhere]">
            <h2 className="mb-3 font-display text-2xl">Müşteri</h2>
            <p className="leading-relaxed whitespace-pre-line">
              <span className="font-medium">{order.customer_name}</span>
              {`\n${order.address}\n${order.district} / ${order.city}\n`}
              <a href={`tel:+${order.phone}`} className="underline underline-offset-4">
                +{order.phone}
              </a>
              {"\n"}
              <a href={`mailto:${order.email}`} className="underline underline-offset-4">
                {order.email}
              </a>
            </p>
            {order.note && <p className="mt-4 bg-krem px-4 py-3 leading-relaxed whitespace-pre-line">{order.note}</p>}
            <a href={`https://wa.me/${order.phone}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className="dugme dugme-whatsapp mt-5">
              Müşteriye WhatsApp&apos;tan yazın
            </a>
          </section>
        </div>
        <OrderForm
          key={order.updated_at}
          id={order.id}
          initial={{ status: order.status, tracking: order.tracking ?? "", note: order.admin_note ?? "", reason: "", notify: ready && !order.shipped_mail_at }}
          email={order.email}
          mailReady={ready}
          mailedAt={order.shipped_mail_at && orderDate(order.shipped_mail_at)}
        />
      </div>
    </div>
  );
}
