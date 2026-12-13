"use client";

import Image from "next/image";
import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import { deleteProduct, setProductVisibility } from "@/lib/admin/actions";
import { brandsOf, fullName } from "@/lib/brand";
import { imageUrl } from "@/lib/images";
import { formatPrice } from "@/lib/price";
import { isPriceOld, priceAgeText } from "@/lib/price-age";
import { searchProducts } from "@/lib/search";
import { DeleteButton } from "./delete-button";
import { PriceCheck } from "./price-check";
import { useRunAction } from "./toast";

export type AdminProductRow = {
  id: number;
  brand: string | null;
  name: string;
  category: string;
  price: number;
  oldPrice: number | null;
  image: string | null;
  isActive: boolean;
  stock: number | null;
  /** Fiyat kaç gündür aynı, hiç kontrol edilmediyse null. */
  priceDays: number | null;
};

export function ProductTable({ products, categories }: { products: AdminProductRow[]; categories: string[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [brand, setBrand] = useState("");
  const brands = useMemo(() => brandsOf(products), [products]);
  // Sitede görünmeyen ürünün fiyatı zarar ettirmez, yayına alınınca sayılır.
  const oldPrices = useMemo(
    () => products.filter((p) => p.isActive && isPriceOld(p.priceDays)).sort((a, b) => (b.priceDays ?? Infinity) - (a.priceDays ?? Infinity)),
    [products],
  );
  const [onlyOld, setOnlyOld] = useState(false);
  const checking = onlyOld && oldPrices.length > 0;
  const deferred = useDeferredValue(query);
  const rows = useMemo(() => {
    const chosen = (checking ? oldPrices : products).filter((p) => (!category || p.category === category) && (!brand || p.brand === brand));
    return deferred.trim() ? searchProducts(chosen, deferred) : chosen;
  }, [products, oldPrices, checking, category, brand, deferred]);

  return (
    <>
      {oldPrices.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 bg-[#fff0d6] px-4 py-3.5 text-[#7a4d00]">
          <p className="max-w-prose flex-1 basis-64">
            <span className="block font-medium">{oldPrices.length} ürünün fiyatı bir aydan uzun süredir güncellenmedi</span>
            {checking ? "Zamlananların yeni fiyatını yazın, değişmeyenlere “Fiyat hâlâ doğru” deyin." : "Zamlanan varsa eski fiyattan satmayın."}
          </p>
          <button type="button" className="min-h-11 font-medium underline underline-offset-4" onClick={() => setOnlyOld(!checking)}>
            {checking ? "Bütün ürünleri göster" : "Fiyatları kontrol et"}
          </button>
        </div>
      )}
      <div className={`mt-6 grid gap-3 ${brands.length ? "sm:grid-cols-2 lg:grid-cols-[1fr_16rem_14rem]" : "sm:grid-cols-[1fr_18rem]"}`}>
        <input type="search" className="alan" placeholder="Ürün ara" aria-label="Ürün ara" value={query} onChange={(event) => setQuery(event.target.value)} />
        <select className="alan" aria-label="Kategoriye göre süz" value={category} onChange={(event) => setCategory(event.target.value)}>
          <option value="">Tüm kategoriler</option>
          {categories.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        {brands.length > 0 && (
          <select className="alan" aria-label="Markaya göre süz" value={brand} onChange={(event) => setBrand(event.target.value)}>
            <option value="">Tüm markalar</option>
            {brands.map(({ slug, name }) => (
              <option key={slug}>{name}</option>
            ))}
          </select>
        )}
      </div>
      <p className="mt-4 text-sm text-gri" aria-live="polite">
        {rows.length} ürün
      </p>
      <ul className="mt-2 divide-y divide-antrasit/10 border-y border-antrasit/10">
        {rows.map((product) => (
          <ProductRow key={product.id} product={product} checking={checking} />
        ))}
      </ul>
      {rows.length === 0 && <p className="py-8">{products.length ? "Aramanıza uyan ürün yok." : "Henüz ürün yok. “Yeni ürün” ile ilkini ekleyin."}</p>}
    </>
  );
}

function ProductRow({ product, checking }: { product: AdminProductRow; checking: boolean }) {
  const run = useRunAction();
  const name = fullName(product);
  const [pending, setPending] = useState(false);
  return (
    <li className="flex flex-wrap items-center gap-x-5 gap-y-1 py-3">
      <Link href={`/admin/urun/${product.id}`} className="group flex min-w-0 flex-1 basis-64 items-center gap-4">
        <span className="relative block h-20 w-15 shrink-0 bg-krem">
          {product.image && <Image src={imageUrl(product.image)} alt="" fill sizes="96px" className="object-cover" />}
        </span>
        <span className="min-w-0">
          <span className="block font-medium group-hover:underline">{name}</span>
          <span className="block text-sm text-gri">{product.category}</span>
          <span className="block text-sm">
            <span className="font-semibold">{formatPrice(product.price)}</span>
            {product.oldPrice && <s className="ml-2 text-gri">{formatPrice(product.oldPrice)}</s>}
          </span>
          {!!product.stock && <span className="block text-sm">Stok: {product.stock}</span>}
          {isPriceOld(product.priceDays) && <span className="block text-sm font-medium text-[#8a5a00]">{priceAgeText(product.priceDays)}</span>}
          {(!product.isActive || !product.stock) && (
            <span className="block text-sm font-medium text-[#8a5a00]">
              {[!product.isActive && "Sitede gizli", product.stock === 0 && "Tükendi", product.stock === null && "Stok adedi girilmemiş"].filter(Boolean).join(", ")}
            </span>
          )}
        </span>
      </Link>
      <div className="flex items-center gap-2 text-[0.9375rem]">
        <Link href={`/admin/urun/${product.id}`} className="grid min-h-11 place-items-center px-2 hover:underline" aria-label={`${name} düzenle`}>
          Düzenle
        </Link>
        <button
          type="button"
          disabled={pending}
          className="min-h-11 px-2 hover:underline disabled:opacity-50"
          aria-label={`${name} ${product.isActive ? "gizle" : "yayınla"}`}
          onClick={async () => {
            setPending(true);
            await run(() => setProductVisibility(product.id, !product.isActive));
            setPending(false);
          }}
        >
          {product.isActive ? "Gizle" : "Yayınla"}
        </button>
        <DeleteButton name={name} what="Ürün" onDelete={() => deleteProduct(product.id)} />
      </div>
      {checking && <PriceCheck id={product.id} name={name} price={product.price} />}
    </li>
  );
}
