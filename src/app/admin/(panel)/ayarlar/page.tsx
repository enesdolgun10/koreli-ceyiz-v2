import type { Metadata } from "next";
import { RefreshButton } from "@/components/admin/refresh-button";
import { SettingsForm } from "@/components/admin/settings-form";
import { requireAdminDb } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Ayarlar" };

export default async function AdminSettingsPage() {
  const db = await requireAdminDb();
  const { data, error } = await db.from("settings").select("key, value");
  if (error) throw new Error(`Ayarlar okunamadı: ${error.message}`);
  const get = (key: string) => data.find((s) => s.key === key)?.value ?? "";
  return (
    <>
      <h1 className="font-display text-4xl">Çalışma saatleri</h1>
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
