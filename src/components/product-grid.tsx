"use client";

import { useMemo, useState } from "react";
import { brandsOf } from "@/lib/brand";
import type { ProductCardData } from "@/lib/catalog";
import { sortProducts, type SortOrder } from "@/lib/sort";
import { ProductCard } from "./product-card";

export function ProductGrid({ products, sortable = false }: { products: ProductCardData[]; sortable?: boolean }) {
  const [order, setOrder] = useState<SortOrder>("onerilen");
  const [brand, setBrand] = useState("");
  const brands = useMemo(() => brandsOf(products), [products]);
  // Ürün bu arada kalktıysa eski seçim listeyi boş bırakmasın.
  const chosen = brands.some((b) => b.name === brand) ? brand : "";
  const sorted = useMemo(() => sortProducts(chosen ? products.filter((p) => p.brand === chosen) : products, order), [products, chosen, order]);
  const byBrand = brands.length > 1 || (brands.length === 1 && products.some((p) => !p.brand));
  return (
    <>
      {sortable && (products.length > 4 || byBrand) && (
        <div className="mb-8 flex flex-wrap items-center gap-x-8 text-[0.9375rem]">
          <p className="mr-auto text-gri" aria-live="polite">
            {sorted.length} ürün
          </p>
          {byBrand && (
            <label className="flex items-center gap-2">
              <span className="text-gri">Marka:</span>
              <select value={chosen} onChange={(event) => setBrand(event.target.value)} className="min-h-11 bg-transparent font-medium">
                <option value="">Tümü</option>
                {brands.map(({ slug, name }) => (
                  <option key={slug}>{name}</option>
                ))}
              </select>
            </label>
          )}
          <label className="flex items-center gap-2">
            <span className="text-gri">Sırala:</span>
            <select value={order} onChange={(event) => setOrder(event.target.value as SortOrder)} className="min-h-11 bg-transparent font-medium">
              <option value="onerilen">Önerilen</option>
              <option value="ucuz">Fiyat, düşükten yükseğe</option>
              <option value="pahali">Fiyat, yüksekten düşüğe</option>
              <option value="indirim">İndirim oranı</option>
            </select>
          </label>
        </div>
      )}
      <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-7 md:gap-y-14 lg:grid-cols-4">
        {sorted.map((product, i) => (
          <li key={product.id}>
            <ProductCard product={product} eager={i < 2} />
          </li>
        ))}
      </ul>
    </>
  );
}
