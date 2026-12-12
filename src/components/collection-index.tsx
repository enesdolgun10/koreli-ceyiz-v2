"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { Collection } from "@/lib/catalog";
import { imageUrl } from "@/lib/images";

/** Masaüstünde büyük bir dizin: üzerine gelinen koleksiyonun fotoğrafı yanda serilir. Mobilde fotoğraflı liste. */
export function CollectionIndex({ collections }: { collections: Collection[] }) {
  const [active, setActive] = useState(0);
  return (
    <div className="lg:grid lg:grid-cols-[1fr_minmax(0,26rem)] lg:gap-20">
      <ul className="max-lg:grid max-lg:grid-cols-2 max-lg:gap-x-4 max-lg:gap-y-9">
        {collections.map((collection, i) => (
          <li key={collection.id} onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)}>
            <Link
              href={`/kategori/${collection.slug}`}
              prefetch
              className={`block transition-[padding,color] duration-500 ease-kumas lg:flex lg:items-baseline lg:justify-between lg:gap-8 lg:py-2.5 ${active === i ? "lg:pl-6 lg:text-kahve" : "lg:text-antrasit"}`}
            >
              <span className="relative mb-3 block aspect-3/4 overflow-clip bg-krem lg:hidden">
                {collection.cover && <Image src={imageUrl(collection.cover)} alt="" fill sizes="(min-width: 1024px) 1px, 46vw" className="object-cover" />}
              </span>
              <span className="font-display text-xl leading-tight lg:text-[clamp(2rem,3.1vw,3.25rem)] lg:leading-[1.12]">{collection.name}</span>
              <span className="mt-1 block shrink-0 text-sm text-gri lg:mt-0">{collection.count} ürün</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="max-lg:hidden" aria-hidden="true">
        <div className="sticky top-28 aspect-3/4 overflow-clip bg-krem">
          {collections.map(
            (collection, i) =>
              collection.cover && (
                <Image
                  key={collection.id}
                  src={imageUrl(collection.cover)}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 26rem, 1px"
                  className="object-cover transition-[clip-path] duration-700 ease-kumas"
                  style={{ clipPath: active === i ? "inset(0)" : "inset(0 0 100% 0)", zIndex: active === i ? 2 : 1 }}
                />
              ),
          )}
        </div>
      </div>
    </div>
  );
}
