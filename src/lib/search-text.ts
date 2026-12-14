import { formatPrice } from "./price";

const STORE = "Balıkesir'deki mağazamızdan ya da Türkiye'nin her yerine kargoyla.";

/** Google sonucunda başlığın altında çıkan yazı. Sayfada görünmez; kısa kalırsa mağaza bilgisiyle tamamlanır. */
export function productSearchText(price: number, description: string | null, fallback: string): string {
  const text = (description?.trim() || fallback).replace(/\s+/g, " ");
  const short = text.length > 120 ? `${text.slice(0, 117).trimEnd()}…` : text;
  const full = `${formatPrice(price)}. ${short}`;
  if (full.length + STORE.length > 156) return full;
  return `${full}${/[.!?…]$/.test(full) ? "" : "."} ${STORE}`;
}
