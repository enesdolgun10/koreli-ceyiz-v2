import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageContent } from "@/components/page-content";
import { PageHeading } from "@/components/page-heading";
import { ProductGrid } from "@/components/product-grid";
import { GridSkeleton } from "@/components/skeletons";
import { getAllSlugs, getBrandPage } from "@/lib/catalog";
import { imageUrl } from "@/lib/images";
import { formatPrice } from "@/lib/price";

// Derlemede bilinmeyen adres de tamamlanıp öyle gönderilir: gerçek 404 kodu, yarım sayfa yok.
export const ensureStatic = "navigation";

type Props = PageProps<"/marka/[slug]">;

export async function generateStaticParams() {
  const { brands } = await getAllSlugs();
  return brands.length ? brands.map(({ slug }) => ({ slug })) : [{ slug: "hazirlaniyor" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await getBrandPage((await params).slug);
  if (!data) return { title: "Marka bulunamadı" };
  const { brand, products } = data;
  const cover = products.find((p) => p.images.length)?.images[0];
  return {
    title: `${brand.name}: modeller ve fiyatlar`,
    description: `${brand.name} ürünleri: ${products.length} model, ${formatPrice(Math.min(...products.map((p) => p.price)))}'den başlayan fiyatlar. Balıkesir'deki mağazamızdan ya da Türkiye'nin her yerine kargoyla.`,
    alternates: { canonical: `/marka/${brand.slug}` },
    ...(cover && { openGraph: { type: "website", locale: "tr_TR", images: [{ url: imageUrl(cover), alt: brand.name }] } }),
  };
}

export default function BrandPage({ params }: Props) {
  return (
    <PageContent skeleton={<GridSkeleton />}>
      <BrandContent params={params} />
    </PageContent>
  );
}

async function BrandContent({ params }: Pick<Props, "params">) {
  const data = await getBrandPage((await params).slug);
  if (!data) notFound();
  const { brand, products } = data;
  return (
    <>
      <PageHeading
        crumbs={[
          { name: "Koleksiyonlar", href: "/koleksiyonlar" },
          { name: brand.name, href: `/marka/${brand.slug}` },
        ]}
        title={brand.name}
      >
        <p>Mağazamızdaki bütün {brand.name} ürünleri.</p>
      </PageHeading>
      <div className="sayfa pb-24 lg:pb-36">
        <ProductGrid products={products} sortable />
      </div>
    </>
  );
}
