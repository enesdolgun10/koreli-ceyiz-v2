import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageContent } from "@/components/page-content";
import { PageHeading } from "@/components/page-heading";
import { ProductGrid } from "@/components/product-grid";
import { GridSkeleton } from "@/components/skeletons";
import { getAllSlugs, getCollectionPage } from "@/lib/catalog";
import { imageUrl } from "@/lib/images";
import { formatPrice } from "@/lib/price";
import { whatsappLink } from "@/lib/whatsapp";

// Derlemede bilinmeyen adres de tamamlanıp öyle gönderilir: gerçek 404 kodu, yarım sayfa yok.
export const ensureStatic = "navigation";

type Props = PageProps<"/kategori/[slug]">;

export async function generateStaticParams() {
  const { categories } = await getAllSlugs();
  return categories.length ? categories.map(({ slug }) => ({ slug })) : [{ slug: "hazirlaniyor" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await getCollectionPage((await params).slug);
  if (!data) return { title: "Koleksiyon bulunamadı" };
  const { category, products } = data;
  const cover = category.image ?? products.find((p) => p.images.length)?.images[0];
  const summary = products.length ? `${products.length} model, ${formatPrice(Math.min(...products.map((p) => p.price)))}'den başlayan fiyatlar. ` : "";
  return {
    title: `${category.name}: modeller ve fiyatlar`,
    description: `${category.name}: ${summary}${category.description ? `${category.description.replace(/\.?$/, ".")} ` : ""}Balıkesir'deki mağazamızdan ya da Türkiye'nin her yerine kargoyla.`,
    alternates: { canonical: `/kategori/${category.slug}` },
    ...(cover && { openGraph: { type: "website", locale: "tr_TR", images: [{ url: imageUrl(cover), alt: category.name }] } }),
    // Boş koleksiyon açılır ama arama sonuçlarını kirletmez.
    ...(products.length === 0 && { robots: { index: false, follow: true } }),
  };
}

export default function CollectionPage({ params }: Props) {
  return (
    <PageContent skeleton={<GridSkeleton />}>
      <CollectionContent params={params} />
    </PageContent>
  );
}

async function CollectionContent({ params }: Pick<Props, "params">) {
  const data = await getCollectionPage((await params).slug);
  if (!data) notFound();
  const { category, products } = data;
  return (
    <>
      <PageHeading
        crumbs={[
          { name: "Koleksiyonlar", href: "/koleksiyonlar" },
          { name: category.name, href: `/kategori/${category.slug}` },
        ]}
        title={category.name}
      >
        {category.description && <p>{category.description}</p>}
      </PageHeading>
      <div className="sayfa pb-24 lg:pb-36">
        {products.length ? (
          <ProductGrid products={products} sortable />
        ) : (
          <div className="max-w-xl">
            <p className="text-[1.0625rem] leading-relaxed">Bu koleksiyonun ürünleri siteye henüz eklenmedi. Güncel modelleri WhatsApp&apos;tan sorabilirsiniz.</p>
            <a
              href={whatsappLink(`Merhaba, ${category.name} modelleriniz hakkında bilgi almak istiyorum.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="dugme dugme-whatsapp mt-7"
            >
              WhatsApp&apos;tan sorun
            </a>
          </div>
        )}
      </div>
    </>
  );
}
