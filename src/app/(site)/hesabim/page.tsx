import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AddressForm } from "@/components/account/address-form";
import { DeleteAccount } from "@/components/account/delete-account";
import { StatusBadge } from "@/components/admin/status-badge";
import { PageHeading } from "@/components/page-heading";
import { signOut } from "@/lib/account/actions";
import { showPhone } from "@/lib/account/schema";
import { getMember } from "@/lib/account/session";
import { orderDate } from "@/lib/admin/dates";
import { formatPrice } from "@/lib/price";

export const metadata: Metadata = { title: "Hesabım", robots: { index: false }, alternates: { canonical: "/hesabim" } };

export default function AccountPage() {
  return (
    <>
      <PageHeading crumbs={[{ name: "Hesabım", href: "/hesabim" }]} title="Hesabım" />
      <div className="sayfa min-h-[50svh] pb-24 lg:pb-36">
        <Suspense fallback={<p className="text-gri">Hesabınız açılıyor…</p>}>
          <Account />
        </Suspense>
      </div>
    </>
  );
}

async function Account() {
  const member = await getMember();
  if (!member) redirect("/hesabim/giris");
  const [orders, customer] = await Promise.all([
    member.db.rpc("my_orders"),
    member.db.from("customers").select("name, phone, city, district, address, updated_at").eq("user_id", member.id).maybeSingle(),
  ]);
  if (orders.error) throw new Error(`Siparişler okunamadı: ${orders.error.message}`);
  if (customer.error) throw new Error(`Adres okunamadı: ${customer.error.message}`);
  const saved = customer.data;

  return (
    <div className="grid gap-16 lg:grid-cols-[1.2fr_1fr] lg:gap-24">
      <section>
        <h2 className="font-display text-3xl">Siparişlerim</h2>
        {orders.data.length === 0 ? (
          <div className="mt-5 leading-relaxed">
            <p>Henüz siparişiniz yok.</p>
            <Link href="/koleksiyonlar" className="dugme mt-6">
              Koleksiyonları gör
            </Link>
          </div>
        ) : (
          <ul className="mt-5 divide-y divide-antrasit/15 border-y border-antrasit/15">
            {orders.data.map((order) => (
              <li key={order.id}>
                <Link href={`/siparis/${order.token}`} prefetch={false} className="group block py-5">
                  <span className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <span className="font-medium group-hover:underline">Sipariş {order.id}</span>
                    <StatusBadge status={order.status} />
                  </span>
                  <span className="mt-2 block leading-relaxed">{order.items.map((item) => item.name).join(", ")}</span>
                  <span className="mt-1 flex justify-between gap-4 text-gri">
                    <span>{orderDate(order.created_at)}</span>
                    <span className="shrink-0">{formatPrice(order.total)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <div className="grid content-start gap-14">
        <section>
          <h2 className="mb-6 font-display text-3xl">Teslimat adresim</h2>
          {/* Next sayfayı saklar; kayıt değişince form yeni bilgiyle açılsın. */}
          <AddressForm
            key={`${member.id}-${saved?.address}-${saved?.phone}`}
            initial={saved && { name: saved.name, phone: showPhone(saved.phone), city: saved.city, district: saved.district, address: saved.address }}
          />
        </section>
        <section>
          <h2 className="font-display text-3xl">Giriş bilgilerim</h2>
          <p className="mt-4 [overflow-wrap:anywhere]">{member.email}</p>
          <div className="mt-3 flex flex-wrap gap-x-6">
            <Link href="/hesabim/sifre" className="inline-flex min-h-11 items-center underline underline-offset-4">
              Şifremi değiştir
            </Link>
            <form action={signOut}>
              <button type="submit" className="min-h-11 underline underline-offset-4">
                Çıkış yap
              </button>
            </form>
            <DeleteAccount />
          </div>
        </section>
      </div>
    </div>
  );
}
