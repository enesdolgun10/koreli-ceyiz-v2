import type { Metadata } from "next";
import Link from "next/link";
import { PageHeading } from "@/components/page-heading";
import { getCollections } from "@/lib/catalog";
import { whatsappLink } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Çeyiz listesi: yatak odası ve banyo için neler alınmalı",
  description: "Çeyizde kaç nevresim takımı, kaç havlu olmalı, hangi ölçü alınmalı? Yatak odası ve banyo tekstili için sade çeyiz listesi ve ölçü tablosu.",
  alternates: { canonical: "/ceyiz-listesi" },
};

const rooms = [
  {
    title: "Yatak odası",
    items: [
      ["Nevresim takımı", "3 ya da 4 takım. Biri özel günler için nakışlı ya da dantelli, diğerleri yıkaması kolay pamuklu."],
      ["Yatak örtüsü", "1 ya da 2 adet. Biri mevsimlik ince, biri gösterişli."],
      ["Pike takımı", "1 ya da 2 takım. Yazın yorganın yerini tutar."],
      ["Battaniye", "1 ya da 2 adet çift kişilik."],
      ["Yorgan ve yastık", "Biri yazlık, biri kışlık yorgan. Yastıkta alışık olduğunuz yüksekliği seçin."],
      ["Alez ve yastık koruyucu", "Yatak başına 2 adet. Biri yıkanırken diğeri serilir."],
    ],
  },
  {
    title: "Banyo",
    items: [
      ["Banyo havlusu", "Kişi başı 2 ya da 3 adet."],
      ["El ve yüz havlusu", "8 ila 12 adet. Misafir için birkaçını ayırın."],
      ["Bornoz takımı", "1 takım."],
      ["Banyo paspası ve klozet takımı", "2 takım. Dönüşümlü kullanılır."],
    ],
  },
  {
    title: "Misafir için",
    items: [
      ["Tek kişilik nevresim takımı", "1 ya da 2 takım."],
      ["Uyku seti ya da battaniye", "Yatıya kalan misafir için 1 adet."],
      ["Misafir havlusu", "4 ila 6 adet."],
    ],
  },
] as const;

const sizes = [
  ["Çift kişilik nevresim", "200 x 220 cm"],
  ["Çift kişilik çarşaf", "240 x 260 cm"],
  ["Çift kişilik battaniye", "220 x 240 cm"],
  ["Tek kişilik nevresim", "160 x 220 cm"],
  ["Yastık kılıfı", "50 x 70 cm"],
] as const;

export default async function DowryListPage() {
  const collections = await getCollections();
  return (
    <>
      <PageHeading crumbs={[{ name: "Çeyiz listesi", href: "/ceyiz-listesi" }]} title="Çeyiz listesi">
        <p>Çeyizin tekstil tarafında neye, kaç adet ihtiyacınız olur? Aşağıdaki sayılar iki kişilik bir ev için başlangıç noktası. Dolabınıza ve bütçenize göre azaltıp çoğaltın.</p>
      </PageHeading>
      <div className="sayfa grid gap-16 pb-24 lg:grid-cols-[1.5fr_1fr] lg:gap-24 lg:pb-36">
        <div className="space-y-14">
          {rooms.map((room) => (
            <section key={room.title}>
              <h2 className="font-display text-3xl leading-tight lg:text-4xl">{room.title}</h2>
              <dl className="mt-6">
                {room.items.map(([name, text]) => (
                  <div key={name} className="grid gap-1 border-t border-antrasit/15 py-4 sm:grid-cols-[14rem_1fr] sm:gap-6">
                    <dt className="font-medium">{name}</dt>
                    <dd className="leading-relaxed text-gri">{text}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
          <section>
            <h2 className="font-display text-3xl leading-tight lg:text-4xl">Hazır set mi, tek tek mi?</h2>
            <div className="mt-6 max-w-[65ch] space-y-5 text-[1.0625rem] leading-relaxed text-gri">
              <p>Hazır çeyiz setlerinde yatak örtüsü, nevresim takımı ve çoğu modelde battaniye birbirine uyumlu gelir. Vakti az olanlar ve tek seferde bitirmek isteyenler için kolay yoldur.</p>
              <p>Tek tek alırsanız her parçada kumaşı ve markayı kendiniz seçersiniz. Özel günler için bir set alıp günlük takımları ayrıca tamamlamak da iyi bir orta yoldur.</p>
            </div>
          </section>
        </div>
        <aside className="space-y-12 lg:sticky lg:top-32 lg:self-start">
          <section>
            <h2 className="font-display text-2xl">Sık kullanılan ölçüler</h2>
            <dl className="mt-4">
              {sizes.map(([name, size]) => (
                <div key={name} className="flex justify-between gap-4 border-t border-antrasit/15 py-3">
                  <dt className="text-gri">{name}</dt>
                  <dd className="font-medium whitespace-nowrap">{size}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-sm leading-relaxed text-gri">Ölçüler markaya göre değişebilir. Almadan önce yatağınızın enini, boyunu ve yüksekliğini ölçün.</p>
          </section>
          {collections.length > 0 && (
            <section>
              <h2 className="font-display text-2xl">Listeye göre bakın</h2>
              <ul className="mt-4 space-y-2">
                {collections.map((c) => (
                  <li key={c.id}>
                    <Link href={`/kategori/${c.slug}`} className="underline decoration-antrasit/30 decoration-dashed underline-offset-4 hover:text-kahve">
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <a href={whatsappLink("Merhaba, çeyiz listem için fiyat almak istiyorum.")} target="_blank" rel="noopener noreferrer" className="dugme dugme-whatsapp">
            Listenizi WhatsApp&apos;tan gönderin
          </a>
        </aside>
      </div>
    </>
  );
}
