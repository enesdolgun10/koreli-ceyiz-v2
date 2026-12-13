"use client";

import Link from "next/link";
import { ProductGrid } from "@/components/product-grid";
import { fullName } from "@/lib/brand";
import { useFavorites } from "@/lib/favorites";
import { useSearchIndex } from "@/lib/search-index";
import { site } from "@/lib/site";
import { whatsappLink } from "@/lib/whatsapp";

export function FavoritesList() {
  const favorites = useFavorites();
  const { status, items } = useSearchIndex(true);

  if (status === "loading") return <p className="text-gri">Favorileriniz yükleniyor…</p>;
  if (status === "error") return <p>Ürünler yüklenemedi. İnternet bağlantınızı kontrol edip sayfayı yenileyin.</p>;

  // En son eklenen başta. Vitrinden kalkan ürünler listede görünmez.
  const products = [...favorites].reverse().flatMap((id) => items.find((item) => item.id === id) ?? []);
  if (products.length === 0) {
    return (
      <div className="max-w-xl text-[1.0625rem] leading-relaxed">
        <p>Henüz favori ürününüz yok. Beğendiğiniz ürünün üzerindeki kalbe dokunun, burada toplansın.</p>
        <Link href="/koleksiyonlar" className="dugme mt-7">
          Koleksiyonları gör
        </Link>
      </div>
    );
  }
  const message = `Merhaba, şu ürünler hakkında bilgi almak istiyorum:\n${products.map((p) => `\n${fullName(p)}\n${site.url}/urun/${p.slug}`).join("\n")}`;
  return (
    <>
      <a href={whatsappLink(message)} target="_blank" rel="noopener noreferrer" className="dugme dugme-whatsapp mb-10">
        {products.length === 1 ? "Bu ürünü WhatsApp'tan sor" : `${products.length} ürünü WhatsApp'tan sor`}
      </a>
      <ProductGrid products={products} />
    </>
  );
}
