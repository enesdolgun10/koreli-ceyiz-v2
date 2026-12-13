"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { Collection } from "@/lib/catalog";
import { imageUrl } from "@/lib/images";

/** Masaüstünde raftaki katlı kumaşlar: üzerine gelinen koleksiyon açılır, öbürleri daralır. Telefonda iki sütun fotoğraf. */
export function CollectionShelf({ collections, total }: { collections: Collection[]; total: number }) {
  const [active, setActive] = useState(0);
  return (
    <section id="koleksiyonlar" aria-labelledby="koleksiyon-baslik" className="sayfa py-20 lg:py-32">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 lg:mb-12">
        <h2 id="koleksiyon-baslik" className="baslik">
          Koleksiyonlar
        </h2>
        <Link href="/koleksiyonlar" className="dikis font-medium">
          {total} koleksiyonun tümü
        </Link>
      </div>
      <ul className="raf max-lg:grid max-lg:grid-cols-2 max-lg:gap-x-4 max-lg:gap-y-8 max-lg:sm:grid-cols-3">
        {collections.map((collection, i) => (
          <li key={collection.id} data-acik={active === i || undefined} onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)}>
            <Link href={`/kategori/${collection.slug}`} prefetch className="block lg:relative lg:h-full lg:overflow-clip lg:bg-kahve-koyu lg:text-keten">
              <span className="serilme relative block overflow-clip bg-krem max-lg:aspect-3/4 lg:absolute lg:inset-0 lg:bg-transparent">
                {collection.cover && <Image src={imageUrl(collection.cover)} alt="" fill sizes="(min-width: 1024px) 34rem, (min-width: 640px) 31vw, 46vw" className="object-cover" />}
                <span className="absolute inset-0 bg-linear-to-t from-[#26190e]/85 via-[#26190e]/15 to-transparent max-lg:hidden" />
                {/* Dar şeritte ad fotoğrafın ortasına kadar uzanır, açık renk kumaşta da okunsun. */}
                <span className="raf-ad raf-ad-katli absolute inset-0 bg-[#26190e]/45 max-lg:hidden" />
              </span>
              <span className="raf-ad raf-ad-acik mt-3 block lg:absolute lg:bottom-6 lg:left-6 lg:w-96">
                <span className="block font-display text-xl leading-tight lg:text-[2rem]">{collection.name}</span>
                <span className="mt-1 block text-sm text-gri lg:text-base lg:text-keten/85">{collection.count} ürün</span>
              </span>
              <span aria-hidden="true" className="raf-ad raf-ad-katli absolute bottom-6 left-1/2 -translate-x-1/2 rotate-180 font-display text-[1.375rem] leading-none whitespace-nowrap [writing-mode:vertical-rl] max-lg:hidden">
                {collection.name}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
