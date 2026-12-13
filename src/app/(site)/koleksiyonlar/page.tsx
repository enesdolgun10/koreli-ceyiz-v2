import type { Metadata } from "next";
import { BrandLinks } from "@/components/brand-links";
import { CollectionIndex } from "@/components/collection-index";
import { PageHeading } from "@/components/page-heading";
import { getBrands, getCollections } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Çeyiz ve ev tekstili koleksiyonları",
  description: "Çeyiz paketleri, nevresim takımları, yatak örtüleri, havlular, battaniyeler ve uyku setleri. Koreli Çeyiz Balıkesir koleksiyonlarının tümü.",
  alternates: { canonical: "/koleksiyonlar" },
};

export default async function CollectionsPage() {
  const [collections, brands] = await Promise.all([getCollections(), getBrands()]);
  return (
    <>
      <PageHeading crumbs={[{ name: "Koleksiyonlar", href: "/koleksiyonlar" }]} title="Koleksiyonlar" />
      <div className="sayfa pb-24 lg:pb-36">
        {collections.length ? (
          <CollectionIndex collections={collections} />
        ) : (
          <p>Vitrini yeniliyoruz. Ürünler için bizi arayabilir ya da WhatsApp&apos;tan yazabilirsiniz.</p>
        )}
        {brands.length > 0 && (
          <section className="mt-20 lg:mt-28" aria-labelledby="markalar-baslik">
            <h2 id="markalar-baslik" className="mb-5 font-display text-[clamp(1.75rem,3.2vw,2.75rem)] leading-tight">
              Markalar
            </h2>
            <BrandLinks brands={brands} />
          </section>
        )}
      </div>
    </>
  );
}
