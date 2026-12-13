"use client";

import Image from "next/image";
import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import { deleteProduct, setProductVisibility } from "@/lib/admin/actions";
import { brandsOf, fullName } from "@/lib/brand";
import { imageUrl } from "@/lib/images";
import { formatPrice } from "@/lib/price";
import { searchProducts } from "@/lib/search";
import { DeleteButton } from "./delete-button";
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
};

export function ProductTable({ products, categories }: { products: AdminProductRow[]; categories: string[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [brand, setBrand] = useState("");
  const brands = useMemo(() => brandsOf(products), [products]);
  const deferred = useDeferredValue(query);
  const rows = useMemo(() => {
    const chosen = products.filter((p) => (!category || p.category === category) && (!brand || p.brand === brand));
    return deferred.trim() ? searchProducts(chosen, deferred) : chosen;
  }, [products, category, brand, deferred]);

  return (
    <>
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
          <ProductRow key={product.id} product={product} />
        ))}
      </ul>
      {rows.length === 0 && <p className="py-8">{products.length ? "Aramanıza uyan ürün yok." : "Henüz ürün yok. “Yeni ürün” ile ilkini ekleyin."}</p>}
    </>
  );
}

function ProductRow({ product }: { product: AdminProductRow }) {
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
    </li>
  );
}
