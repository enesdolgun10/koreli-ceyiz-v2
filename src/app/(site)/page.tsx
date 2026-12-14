import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import heroPhoto from "@/assets/hero-ceyiz.webp";
import storePhoto from "@/assets/magaza-cephe.webp";
import { CollectionShelf } from "@/components/collection-shelf";
import { Embroidery } from "@/components/embroidery";
import { JsonLd } from "@/components/json-ld";
import { ProductGrid } from "@/components/product-grid";
import { SilkHero } from "@/components/silk-hero";
import { getCollections, getDiscounted, getShop, getStoreHours } from "@/lib/catalog";
import { storeJsonLd, websiteJsonLd } from "@/lib/json-ld";
import { site } from "@/lib/site";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const SHELF_SIZE = 8;
const HEADLINE = ["Bir ömür", "serilecek", "çeyizler"];

export default async function HomePage() {
  const [collections, discounted, hours, shop] = await Promise.all([getCollections(), getDiscounted(), getStoreHours(), getShop()]);
  const featured = [...collections].sort((a, b) => b.count - a.count).slice(0, SHELF_SIZE);

  return (
    <>
      <JsonLd data={storeJsonLd(hours)} />
      <JsonLd data={websiteJsonLd()} />

      <SilkHero
        photo={<Image src={heroPhoto} alt="Dantel işlemeli yastık ve nevresim" fill sizes="100vw" className="silk-photo" placeholder="blur" loading="eager" />}
        onSilk={
          <div className="sayfa">
            <h1 className="baslik-dev" aria-label={HEADLINE.join(" ")}>
              {HEADLINE.map((line, i) => (
                <span key={line} className="satir" aria-hidden="true">
                  <span style={{ "--i": i } as CSSProperties}>{line}</span>
                </span>
              ))}
            </h1>
            <div className="mt-7 flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
              <p className="max-w-md text-[1.0625rem] leading-relaxed lg:max-w-xl">
                Nevresim takımları, yatak örtüleri ve hazır çeyiz setleri.{" "}
                {shop.open
                  ? "Beğendiğinizi siteden sipariş verin, Türkiye'nin her yerine kargolayalım. İsterseniz Balıkesir'deki mağazamıza gelip görerek seçin."
                  : "Beğendiğinizi WhatsApp'tan sorun; ister Balıkesir'deki mağazamızdan alın, ister Türkiye'nin her yerine kargolayalım."}
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href="/koleksiyonlar" className="dugme">
                  Koleksiyonları gör
                </Link>
                <Link href="/avantajli-urunler" className="dugme dugme-acik">
                  Avantajlı ürünler
                </Link>
              </div>
            </div>
          </div>
        }
        onPhoto={
          <div className="sayfa">
            <p className="baslik max-w-[19ch]">Nevresimden havluya, çeyizin tamamı tek mağazada</p>
          </div>
        }
      />

      {featured.length > 0 && <CollectionShelf collections={featured} total={collections.length} />}

      <section className="bg-antrasit text-keten">
        <div className="sayfa grid items-center gap-10 py-20 md:grid-cols-[1.35fr_1fr] lg:py-32">
          <div>
            <h2 className="baslik max-w-[15ch]">Yirmi yılı aşkın süredir Balıkesir&apos;de</h2>
            <p className="mt-8 max-w-xl text-[1.0625rem] leading-relaxed text-keten/80">
              Evlilik hazırlığı yapanların da, evini yenilemek isteyenlerin de yanındayız. Özdilek, Taç, Hobby gibi bildiğiniz markaların ürünleri raflarımızda. Yatağınızın ölçüsünü söyleyin, uyan takımları birlikte bulalım.
            </p>
            <div className="mt-9 flex flex-wrap gap-x-8 gap-y-4 font-medium text-kum">
              <Link href="/ceyiz-listesi" className="dikis">
                Çeyiz listesine bakın
              </Link>
              <Link href="/hakkimizda" className="dikis">
                Bizi tanıyın
              </Link>
            </div>
          </div>
          <Embroidery className="mx-auto h-[min(72svh,38rem)] text-kum" />
        </div>
      </section>

      {discounted.length > 0 && (
        <section className="sayfa py-20 lg:py-32" aria-labelledby="avantajli-baslik">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 lg:mb-14">
            <h2 id="avantajli-baslik" className="baslik">
              Fiyatı düşen ürünler
            </h2>
            <Link href="/avantajli-urunler" className="dikis font-medium">
              {discounted.length} ürünün tümü
            </Link>
          </div>
          <ProductGrid products={discounted.slice(0, 8)} />
        </section>
      )}

      <section className="relative grid lg:min-h-svh lg:grid-cols-2">
        <div className="acilan-kumas relative aspect-4/3 overflow-clip bg-krem lg:aspect-auto">
          <Image src={storePhoto} alt="Koreli Çeyiz mağazasının köşe cephesi, tabelası ve vitrinleri" fill sizes="(min-width: 1024px) 50vw, 100vw" className="kayan-foto object-cover object-[50%_82%]" placeholder="blur" />
        </div>
        <div className="flex flex-col justify-center px-[clamp(1.25rem,6vw,6rem)] py-16 lg:py-24">
          <h2 className="baslik max-w-[12ch]">Dokunmadan karar vermeyin</h2>
          <p className="mt-7 max-w-md text-[1.0625rem] leading-relaxed text-gri">
            Kumaşın yumuşaklığı fotoğrafta görünmez. Üç katlı mağazamıza gelin, setleri açalım, yan yana koyup birlikte seçelim.
          </p>
          <dl className="mt-9 grid max-w-md gap-5 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-gri">Adres</dt>
              <dd className="mt-1 font-medium">
                {site.address.street}, {site.address.district} / {site.address.city}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-gri">Çalışma saatleri</dt>
              <dd className="mt-1 font-medium">
                {hours.weekdays}
                <br />
                {hours.sunday}
              </dd>
            </div>
          </dl>
          <div className="mt-10 flex flex-wrap gap-3">
            <a href={site.maps} target="_blank" rel="noopener noreferrer" className="dugme">
              Yol tarifi al
            </a>
            <a href={`tel:${site.phone.tel}`} className="dugme dugme-acik">
              {site.phone.display}
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
