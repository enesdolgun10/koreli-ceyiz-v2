import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/admin/status-badge";
import { requireAdminDb } from "@/lib/admin/auth";
import { orderDate } from "@/lib/admin/dates";
import { formatPrice } from "@/lib/price";
import { ORDER_STATUS, orderStatuses } from "@/lib/shop";

export const metadata: Metadata = { title: "Siparişler" };

const PAGE = 50;

export default async function AdminOrdersPage({ searchParams }: PageProps<"/admin/siparisler">) {
  const query = await searchParams;
  const status = orderStatuses.find((s) => s === query.durum);
  const page = Math.max(1, Math.trunc(Number(query.sayfa)) || 1);
  const db = await requireAdminDb();
  let request = db.from("orders").select("id, status, customer_name, city, items, total, created_at");
  if (status) request = request.eq("status", status);
  // Bir fazla istenir: sonraki sayfa var mı diye.
  const { data, error } = await request.order("id", { ascending: false }).range((page - 1) * PAGE, page * PAGE);
  if (error) throw new Error(`Siparişler okunamadı: ${error.message}`);
  const link = (durum: string | undefined, sayfa = 1) => {
    const params = new URLSearchParams({ ...(durum && { durum }), ...(sayfa > 1 && { sayfa: String(sayfa) }) }).toString();
    return `/admin/siparisler${params && `?${params}`}`;
  };

  return (
    <>
      <h1 className="font-display text-4xl">Siparişler</h1>
      <ul className="mt-6 flex flex-wrap gap-2 text-[0.9375rem]">
        {[undefined, ...orderStatuses].map((s) => (
          <li key={s ?? "hepsi"}>
            <Link href={link(s)} aria-current={s === status ? "page" : undefined} className={`block border px-3.5 py-2 ${s === status ? "border-antrasit bg-antrasit text-white" : "border-antrasit/25 hover:border-kahve"}`}>
              {s ? ORDER_STATUS[s].label : "Hepsi"}
            </Link>
          </li>
        ))}
      </ul>
      <ul className="mt-6 divide-y divide-antrasit/10 border-y border-antrasit/10">
        {data.slice(0, PAGE).map((order) => (
          <li key={order.id}>
            <Link href={`/admin/siparis/${order.id}`} className="group grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[6rem_1fr_auto_11rem] sm:items-center">
              <span className="font-semibold">{order.id}</span>
              <span className="min-w-0">
                <span className="block font-medium [overflow-wrap:anywhere] group-hover:underline">
                  {order.customer_name}, {order.city}
                </span>
                <span className="block text-sm text-gri">
                  {orderDate(order.created_at)}, {order.items.reduce((sum, item) => sum + item.qty, 0)} ürün
                </span>
              </span>
              <span className="font-medium">{formatPrice(order.total)}</span>
              <span>
                <StatusBadge status={order.status} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {data.length === 0 && <p className="py-8">{status ? "Bu durumda sipariş yok." : "Henüz sipariş yok. Yeni siparişler burada görünecek."}</p>}
      <div className="mt-6 flex gap-6">
        {page > 1 && (
          <Link href={link(status, page - 1)} className="dikis">
            Daha yeni
          </Link>
        )}
        {data.length > PAGE && (
          <Link href={link(status, page + 1)} className="dikis">
            Daha eski
          </Link>
        )}
      </div>
    </>
  );
}
