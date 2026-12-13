"use client";

import Image from "next/image";
import Link from "next/link";
import { X } from "lucide-react";
import { BrandLinks } from "./brand-links";
import { useDeferredValue, useMemo, useState, type MouseEvent, type RefObject } from "react";
import { brandsOf } from "@/lib/brand";
import { imageUrl } from "@/lib/images";
import { formatPrice } from "@/lib/price";
import { searchProducts } from "@/lib/search";
import { useSearchIndex } from "@/lib/search-index";

const LIMIT = 8;

export function SearchDialog({
  ref,
  onClick,
}: {
  ref: RefObject<HTMLDialogElement | null>;
  onClick: (event: MouseEvent<HTMLDialogElement>) => void;
}) {
  const [opened, setOpened] = useState(false);
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const { status, items } = useSearchIndex(opened);
  const results = useMemo(() => searchProducts(items, deferred), [items, deferred]);
  const brands = useMemo(() => brandsOf(items), [items]);
  const typed = deferred.trim().length > 0;

  return (
    <dialog ref={ref} className="ortu max-h-dvh" aria-label="Ürün ara" onClick={onClick} onFocus={() => setOpened(true)}>
      <div className="sayfa flex max-h-dvh flex-col py-5 sm:py-8">
        <div className="flex items-center gap-4 border-b border-antrasit/30 focus-within:border-kahve">
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Nevresim, havlu, marka…"
            aria-label="Aranacak kelime"
            className="min-w-0 flex-1 bg-transparent py-3 font-display text-[clamp(1.5rem,5vw,2.75rem)] outline-none placeholder:text-gri/60 [&::-webkit-search-cancel-button]:hidden"
          />
          <button type="button" className="grid size-11 place-items-center hover:text-kahve" aria-label="Aramayı kapat" onClick={() => ref.current?.close()}>
            <X size={24} strokeWidth={1.6} />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain" aria-live="polite">
          {status === "error" && <p className="py-6">Ürün listesi yüklenemedi. İnternet bağlantınızı kontrol edip sayfayı yenileyin.</p>}
          {!typed && brands.length > 0 && (
            <div className="py-6">
              <p className="mb-2 text-gri">Markaya göre bakın</p>
              <BrandLinks brands={brands} />
            </div>
          )}
          {status === "loading" && typed && <p className="py-6 text-gri">Ürünler yükleniyor…</p>}
          {status === "ready" && typed && results.length === 0 && (
            <p className="py-6">
              “{deferred.trim()}” için ürün bulunamadı. Daha kısa bir kelime deneyin ya da{" "}
              <Link href="/koleksiyonlar" className="dikis">
                koleksiyonlara göz atın
              </Link>
              .
            </p>
          )}
          {results.length > 0 && (
            <ul className="grid gap-x-8 py-4 md:grid-cols-2">
              {results.slice(0, LIMIT).map((item) => (
                <li key={item.id}>
                  <Link href={`/urun/${item.slug}`} className="group flex items-center gap-4 py-2.5">
                    <span className="relative block h-20 w-15 shrink-0 overflow-clip bg-kum/50">
                      {item.images[0] && <Image src={imageUrl(item.images[0])} alt="" fill sizes="96px" className="object-cover" />}
                    </span>
                    <span className="min-w-0">
                      <span className="line-clamp-2 leading-snug font-medium group-hover:text-kahve-koyu">
                        {item.brand && <span className="font-display text-lg leading-none font-normal text-kahve-koyu">{item.brand} </span>}
                        {item.name}
                      </span>
                      <span className="block truncate text-sm text-gri">{item.category}</span>
                      <span className="block text-sm font-semibold">{formatPrice(item.price)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {results.length > LIMIT && (
            <p className="pb-4 text-sm text-gri">
              {results.length} ürün bulundu, ilk {LIMIT} tanesi gösteriliyor.
            </p>
          )}
        </div>
      </div>
    </dialog>
  );
}
