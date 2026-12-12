"use client";

import { Heart } from "lucide-react";
import { toggleFavorite, useFavorites } from "@/lib/favorites";

export function FavoriteButton({ id, name, withLabel = false }: { id: number; name: string; withLabel?: boolean }) {
  const active = useFavorites().includes(id);
  const label = active ? "Favorilerden çıkar" : "Favorilere ekle";
  return (
    <button
      type="button"
      aria-label={`${label}: ${name}`}
      onClick={() => toggleFavorite(id)}
      className={
        withLabel
          ? "dugme dugme-acik w-full"
          : "absolute top-2 right-2 z-10 grid size-11 place-items-center rounded-full bg-keten/90 transition-colors hover:text-kahve-koyu"
      }
    >
      <Heart
        key={String(active)}
        size={withLabel ? 19 : 18}
        strokeWidth={1.7}
        className={active ? "kalp-dolu fill-kahve text-kahve" : ""}
      />
      {withLabel && label}
    </button>
  );
}
