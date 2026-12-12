import type { Metadata } from "next";
import Link from "next/link";
import { Embroidery } from "@/components/embroidery";
import { PageHeading } from "@/components/page-heading";

export const metadata: Metadata = {
  title: "Hakkımızda",
  description: "Koreli Çeyiz, yirmi yılı aşkın süredir Balıkesir'de çeyiz ve ev tekstili satan köklü bir mağaza.",
  alternates: { canonical: "/hakkimizda" },
};

export default function AboutPage() {
  return (
    <>
      <PageHeading crumbs={[{ name: "Hakkımızda", href: "/hakkimizda" }]} title="Hakkımızda" />
      <div className="nakis-acilis sayfa grid gap-14 pb-24 lg:grid-cols-[1.5fr_1fr] lg:gap-24 lg:pb-36">
        <div className="max-w-[65ch] space-y-6 text-[1.0625rem] leading-relaxed text-gri">
          <p className="font-display text-[clamp(1.5rem,2.6vw,2.125rem)] leading-snug text-antrasit">
            Bizim işimiz doğru ürünü seçmek, yan yana koymak ve size dürüstçe anlatmak.
          </p>
          <p>
            Koreli Çeyiz, yıllar önce samimi bir esnaflık anlayışıyla kuruldu. Bugün Balıkesir çarşısındaki üç katlı mağazamızda Özdilek, Taç, Hobby gibi bilinen markaların ev tekstili ürünlerini bir arada bulabilirsiniz. Gelemeyenler için Türkiye&apos;nin her yerine kargo yapıyoruz.
          </p>
          <p>
            Evlilik hazırlığı yapan çiftlerin ve evini yenilemek isteyenlerin en heyecanlı günlerine ortak oluyoruz. Yatak örtülerinden pike takımlarına, nakışlı modellerden hazır çeyiz paketlerine kadar geniş bir çeşidimiz var. Bizim için çeyiz bir alışverişten fazlası, yeni bir yuvanın ilk adımı.
          </p>
          <h2 className="pt-5 font-display text-3xl text-antrasit">Neye önem veriyoruz</h2>
          <p>Rafa koyacağımız ürünü yıllarca kullanılacak mı diye bakarak seçiyoruz. Farklı markaları karşılaştırıp bütçenize uyanı öneriyoruz. Kaliteli ürünü dürüst fiyatla sunmak, esnaflığımızın temeli.</p>
          <p>Güveniniz ve güler yüzünüz, bu işi yarınlara taşımamızın en büyük nedeni.</p>
          <p className="pt-4">
            <Link href="/magazamiz" className="dugme">
              Mağazamızı görün
            </Link>
          </p>
        </div>
        <Embroidery className="mx-auto h-[min(80svh,40rem)] text-kahve lg:sticky lg:top-32" />
      </div>
    </>
  );
}
