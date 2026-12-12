import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MessageCircle } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { FavoriteButton } from "@/components/favorite-button";
import { Gallery } from "@/components/gallery";
import { JsonLd } from "@/components/json-ld";
import { ProductGrid } from "@/components/product-grid";
import { BuyBox } from "@/components/shop/buy-box";
import { shippingText } from "@/components/shop/contract";
import { ProductSkeleton } from "@/components/skeletons";
import { getAllSlugs, getProductPage, getShop } from "@/lib/catalog";
import { imageUrl } from "@/lib/images";
import { productJsonLd } from "@/lib/json-ld";
import { discountPercent, formatPrice } from "@/lib/price";
import { productInquiryLink } from "@/lib/whatsapp";

// Derlemede bilinmeyen adres de tamamlanıp öyle gönderilir: gerçek 404 kodu, yarım sayfa yok.
export const ensureStatic = "navigation";

type Props = PageProps<"/urun/[slug]">;

export async function generateStaticParams() {
  const { products } = await getAllSlugs();
  return products.length ? products.map(({ slug }) => ({ slug })) : [{ slug: "hazirlaniyor" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await getProductPage((await params).slug);
  if (!data) return { title: "Ürün bulunamadı" };
  const { product, category } = data;
  const text = (product.description ?? `${category.name} koleksiyonundan ${product.name}.`).replace(/\s+/g, " ");
  return {
    title: product.name,
    description: `${formatPrice(product.price)}. ${text.length > 120 ? `${text.slice(0, 117).trimEnd()}…` : text}`,
    alternates: { canonical: `/urun/${product.slug}` },
    openGraph: {
      type: "website",
      locale: "tr_TR",
      url: `/urun/${product.slug}`,
      title: product.name,
      ...(product.images[0] && { images: [{ url: imageUrl(product.images[0]), alt: product.name }] }),
    },
  };
}

export default function ProductPage({ params }: Props) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

async function ProductContent({ params }: Pick<Props, "params">) {
  const data = await getProductPage((await params).slug);
  if (!data) notFound();
  const { product, category, related } = data;
  const shop = await getShop();
  const canBuy = shop.open && product.in_stock;
  const discount = discountPercent(product.price, product.old_price);

  return (
    <>
      <JsonLd data={productJsonLd(product, category.name)} />
      <div className="sayfa pt-6 pb-20 lg:pt-10 lg:pb-32">
        <Breadcrumbs
          items={[
            { name: category.name, href: `/kategori/${category.slug}` },
            { name: product.name, href: `/urun/${product.slug}` },
          ]}
        />
        <div className="mt-6 grid gap-9 lg:mt-10 lg:grid-cols-[1.1fr_1fr] lg:gap-[clamp(3rem,6vw,7rem)]">
          <div className="min-w-0 max-lg:-mx-[clamp(1.25rem,4vw,3.5rem)]">
            <Gallery key={product.id} id={product.id} name={product.name} images={product.images} />
          </div>
          <div className="lg:sticky lg:top-32 lg:self-start">
            <h1 className="font-display text-[clamp(2rem,3.6vw,3.25rem)] leading-[1.08] tracking-[-0.015em]">{product.name}</h1>
            <p className="mt-6 flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <span className="text-3xl font-semibold text-kahve-koyu">{formatPrice(product.price)}</span>
              {discount && (
                <>
                  <s className="text-lg text-gri">
                    <span className="sr-only">Eski fiyat </span>
                    {formatPrice(product.old_price!)}
                  </s>
                  <span className="bg-kahve-koyu px-2.5 py-1 text-sm font-medium text-white">%{discount} indirim</span>
                </>
              )}
            </p>
            {!product.in_stock && <p className="mt-4 font-medium">Bu ürün şu an tükendi. Yeniden ne zaman geleceğini WhatsApp&apos;tan sorabilirsiniz.</p>}
            <div className="mt-8 grid gap-3">
              {canBuy && <BuyBox key={product.id} id={product.id} options={product.options} />}
              <a href={productInquiryLink(product)} target="_blank" rel="noopener noreferrer" className={`dugme ${canBuy ? "dugme-acik" : "dugme-whatsapp"}`}>
                <MessageCircle size={20} strokeWidth={1.7} />
                WhatsApp&apos;tan bilgi al
              </a>
              <FavoriteButton id={product.id} name={product.name} withLabel />
            </div>
            <p className="mt-5 leading-relaxed">
              <span className="font-medium">Türkiye&apos;nin her yerine kargo.</span>{" "}
              {shop.open ? (
                <>
                  {shippingText(shop)} Teslimden sonra 14 gün içinde{" "}
                  <Link href="/teslimat-ve-iade" className="underline underline-offset-4">
                    iade hakkınız var
                  </Link>
                  .
                </>
              ) : (
                "Ücret ve teslim süresini WhatsApp'tan yazalım."
              )}
            </p>
            <h2 className="mt-11 font-display text-xl">Ürün bilgisi</h2>
            <p className="mt-3 max-w-[60ch] leading-relaxed whitespace-pre-line text-gri">
              {product.description ?? "Kumaş, ölçü ve parça bilgisi için WhatsApp'tan yazabilirsiniz."}
            </p>
            <p className="mt-7 leading-relaxed text-gri">
              Görerek seçmek isterseniz{" "}
              <Link href="/magazamiz" className="dikis text-antrasit">
                Balıkesir&apos;deki mağazamıza
              </Link>{" "}
              bekleriz.
            </p>
          </div>
        </div>
      </div>
      {related.length > 0 && (
        <section className="sayfa pb-24 lg:pb-36" aria-labelledby="benzer-baslik">
          <div className="mb-9 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
            <h2 id="benzer-baslik" className="font-display text-[clamp(1.75rem,3.2vw,2.75rem)] leading-tight">
              Aynı koleksiyondan
            </h2>
            <Link href={`/kategori/${category.slug}`} className="dikis font-medium">
              {category.name}
            </Link>
          </div>
          <ProductGrid products={related} />
        </section>
      )}
    </>
  );
}
