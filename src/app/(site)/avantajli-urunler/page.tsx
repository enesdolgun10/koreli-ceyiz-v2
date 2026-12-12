import type { Metadata } from "next";
import Link from "next/link";
import { PageHeading } from "@/components/page-heading";
import { ProductGrid } from "@/components/product-grid";
import { getDiscounted } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Avantajlı ürünler: indirimli çeyiz ve nevresim",
  description: "Fiyatı düşen çeyiz setleri, nevresim takımları, havlular ve yatak örtüleri. Koreli Çeyiz Balıkesir'de indirimli ürünler.",
  alternates: { canonical: "/avantajli-urunler" },
};

export default async function DiscountedPage() {
  const products = await getDiscounted();
  return (
    <>
      <PageHeading crumbs={[{ name: "Avantajlı ürünler", href: "/avantajli-urunler" }]} title="Avantajlı ürünler">
        <p>Fiyatı düşen ürünler, indirimi en yüksek olandan başlayarak.</p>
      </PageHeading>
      <div className="sayfa pb-24 lg:pb-36">
        {products.length ? (
          <ProductGrid products={products} sortable />
        ) : (
          <p>
            Şu an indirimli ürün yok.{" "}
            <Link href="/koleksiyonlar" className="dikis font-medium">
              Koleksiyonlara göz atın
            </Link>
          </p>
        )}
      </div>
    </>
  );
}
