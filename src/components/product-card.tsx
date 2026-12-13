"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, ViewTransition } from "react";
import type { ProductCardData } from "@/lib/catalog";
import { fullName } from "@/lib/brand";
import { imageUrl } from "@/lib/images";
import { discountPercent, formatPrice } from "@/lib/price";
import { FavoriteButton } from "./favorite-button";

const SIZES = "(min-width: 1024px) 22vw, (min-width: 768px) 30vw, 46vw";

export function ProductCard({ product, eager = false }: { product: ProductCardData; eager?: boolean }) {
  const [hovered, setHovered] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const discount = discountPercent(product.price, product.oldPrice);
  const [cover, second] = product.images;

  return (
    <article className="kart relative" onPointerEnter={(event) => event.pointerType === "mouse" && setHovered(true)}>
      <Link href={`/urun/${product.slug}`} prefetch className="block">
        <ViewTransition name={`urun-${product.id}`} share="auto" default="none">
          <div className="serilme relative aspect-3/4 overflow-clip bg-krem">
            {cover ? (
              <Image src={imageUrl(cover)} alt={fullName(product)} fill sizes={SIZES} loading={eager ? "eager" : "lazy"} className="object-cover" />
            ) : (
              <span className="absolute inset-0 grid place-items-center p-4 text-center text-sm text-gri">Fotoğrafı yakında</span>
            )}
            {hovered && second && (
              <Image
                src={imageUrl(second)}
                alt=""
                fill
                sizes={SIZES}
                onLoad={() => setLoaded(true)}
                data-loaded={loaded || undefined}
                className="kart-ikinci object-cover"
              />
            )}
            {!product.inStock ? (
              <span className="absolute bottom-0 left-0 bg-keten px-3 py-1.5 text-sm font-medium">Tükendi</span>
            ) : (
              discount && <span className="absolute bottom-0 left-0 bg-kahve-koyu px-3 py-1.5 text-sm font-medium text-white">%{discount} indirim</span>
            )}
          </div>
        </ViewTransition>
        <h3 className="mt-3.5 text-[0.9375rem] leading-snug font-medium">
          {product.brand && <span className="marka marka-kart">{product.brand} </span>}
          <span className="line-clamp-2">{product.name}</span>
        </h3>
        <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2.5">
          <span className="font-semibold text-kahve-koyu">{formatPrice(product.price)}</span>
          {discount && (
            <s className="text-sm text-gri">
              <span className="sr-only">Eski fiyat </span>
              {formatPrice(product.oldPrice!)}
            </s>
          )}
        </p>
      </Link>
      <FavoriteButton id={product.id} name={fullName(product)} />
    </article>
  );
}
