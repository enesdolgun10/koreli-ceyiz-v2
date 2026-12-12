"use client";

import { useMemo, useState } from "react";
import type { ProductCardData } from "@/lib/catalog";
import { sortProducts, type SortOrder } from "@/lib/sort";
import { ProductCard } from "./product-card";

export function ProductGrid({ products, sortable = false }: { products: ProductCardData[]; sortable?: boolean }) {
  const [order, setOrder] = useState<SortOrder>("onerilen");
  const sorted = useMemo(() => sortProducts(products, order), [products, order]);
  return (
    <>
      {sortable && products.length > 4 && (
        <div className="mb-8 flex items-center justify-between gap-4 text-[0.9375rem]">
          <p className="text-gri">{products.length} ürün</p>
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
