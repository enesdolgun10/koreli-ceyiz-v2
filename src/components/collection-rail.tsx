"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, type CSSProperties, type FocusEvent } from "react";
import type { Collection } from "@/lib/catalog";
import { imageUrl } from "@/lib/images";

/** Masaüstünde dikey kaydırma rayı yana taşır (CSS). Mobilde parmakla kaydırılan şerittir. */
export function CollectionRail({ collections, total }: { collections: Collection[]; total: number }) {
  const section = useRef<HTMLElement>(null);

  // Klavyeyle gezen biri ekran dışındaki karta gelince sayfayı o karta kaydır.
  const revealFocused = (event: FocusEvent<HTMLElement>) => {
    const root = section.current;
    const card = (event.target as HTMLElement).closest("li");
    if (!root || !card || !event.target.matches(":focus-visible")) return;
    const travel = root.offsetHeight - window.innerHeight;
    if (travel < 50) return;
    const rail = card.parentElement!;
    const ratio = (card.offsetLeft - window.innerWidth * 0.3) / (rail.scrollWidth - window.innerWidth);
    window.scrollTo({ top: root.offsetTop + Math.min(1, Math.max(0, ratio)) * travel, behavior: "instant" });
  };

  return (
    <section
      ref={section}
      id="koleksiyonlar"
      aria-labelledby="koleksiyon-baslik"
      className="ray-bolum py-20 lg:py-0"
      style={{ "--kart": collections.length } as CSSProperties}
      onFocus={revealFocused}
    >
      <div className="ray-sahne">
        <div className="sayfa mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 lg:mb-10 lg:pt-20">
          <h2 id="koleksiyon-baslik" className="baslik">
            Sandıkta neler var
          </h2>
          <Link href="/koleksiyonlar" className="dikis font-medium">
            {total} koleksiyonun tümü
          </Link>
        </div>
        <div className="ray-pencere">
          <ul className="ray">
            {collections.map((collection) => (
              <li key={collection.id}>
                <Link href={`/kategori/${collection.slug}`} prefetch className="group block">
                  <span className="relative block aspect-3/4 w-full overflow-clip bg-krem">
                    {collection.cover && (
                      <Image
                        src={imageUrl(collection.cover)}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 27vw, 74vw"
                        className="object-cover transition-transform duration-[1.2s] ease-kumas group-hover:scale-[1.06]"
                      />
                    )}
                  </span>
                  <span className="mt-4 flex items-baseline justify-between gap-4">
                    <span className="font-display text-[1.375rem] leading-tight lg:text-2xl">{collection.name}</span>
                    <span className="shrink-0 text-sm text-gri">{collection.count} ürün</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
