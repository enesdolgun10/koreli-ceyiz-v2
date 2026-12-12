import type { Metadata } from "next";
import { CollectionIndex } from "@/components/collection-index";
import { PageHeading } from "@/components/page-heading";
import { getCollections } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Çeyiz ve ev tekstili koleksiyonları",
  description: "Çeyiz paketleri, nevresim takımları, yatak örtüleri, havlular, battaniyeler ve uyku setleri. Koreli Çeyiz Balıkesir koleksiyonlarının tümü.",
  alternates: { canonical: "/koleksiyonlar" },
};

export default async function CollectionsPage() {
  const collections = await getCollections();
  return (
    <>
      <PageHeading crumbs={[{ name: "Koleksiyonlar", href: "/koleksiyonlar" }]} title="Koleksiyonlar" />
      <div className="sayfa pb-24 lg:pb-36">
        {collections.length ? (
          <CollectionIndex collections={collections} />
        ) : (
          <p>Vitrini yeniliyoruz. Ürünler için bizi arayabilir ya da WhatsApp&apos;tan yazabilirsiniz.</p>
        )}
      </div>
    </>
  );
}
