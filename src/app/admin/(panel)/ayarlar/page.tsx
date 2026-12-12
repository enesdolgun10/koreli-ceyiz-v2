import type { Metadata } from "next";
import { RefreshButton } from "@/components/admin/refresh-button";
import { ShopForm } from "@/components/admin/shop-form";
import { SettingsForm } from "@/components/admin/settings-form";
import { requireAdminDb } from "@/lib/admin/auth";
import { formatIban } from "@/lib/shop";

export const metadata: Metadata = { title: "Ayarlar" };

export default async function AdminSettingsPage() {
  const db = await requireAdminDb();
  const { data, error } = await db.from("settings").select("key, value");
  if (error) throw new Error(`Ayarlar okunamadı: ${error.message}`);
  const get = (key: string) => data.find((s) => s.key === key)?.value ?? "";
  return (
    <>
      <h1 className="font-display text-4xl">Satış bilgileri</h1>
      <p className="mt-2 max-w-prose text-gri">Online sipariş bu bilgilerle çalışır. Firma bilgileri sözleşmede ve iade sayfasında da yazar.</p>
      <ShopForm
        initial={{
          open: get("shop_open") === "1",
          title: get("company_title"),
          taxOffice: get("tax_office"),
          taxNo: get("tax_no"),
          mersis: get("mersis_no"),
          iban: formatIban(get("iban")),
          ibanOwner: get("iban_owner"),
          bank: get("bank_name"),
          shippingFee: get("shipping_fee").replace(".", ","),
          freeOver: get("shipping_free_over").replace(".", ","),
          deliveryDays: get("delivery_days"),
          carrier: get("carrier"),
        }}
      />
      <h2 className="mt-14 border-t border-antrasit/10 pt-8 font-display text-4xl">Çalışma saatleri</h2>
      <p className="mt-2 text-gri">Mağazamız, İletişim ve sayfa altındaki saatler buradan değişir.</p>
      <SettingsForm initial={{ weekdays: get("working_hours_weekdays"), sunday: get("working_hours_sunday") }} />
      <section className="mt-14 max-w-xl border-t border-antrasit/10 pt-8">
        <h2 className="font-display text-2xl">Siteyi yenile</h2>
        <p className="mt-2 text-gri">Buradan yapılan değişiklikler siteye kendiliğinden yansır. Veriler başka bir yerden değiştirildiyse bu düğmeyi kullanın.</p>
        <RefreshButton />
      </section>
    </>
  );
}
