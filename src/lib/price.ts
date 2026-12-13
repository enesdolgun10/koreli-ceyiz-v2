const formatter = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });

export function formatPrice(value: number): string {
  return `${formatter.format(value)} TL`;
}

/** Formdaki yazım: 2950.5 -> "2950,5" */
export const priceInput = (value: number | null) => (value === null ? "" : String(value).replace(".", ","));

export function hasDiscount(price: number, oldPrice: number | null | undefined): oldPrice is number {
  return typeof oldPrice === "number" && oldPrice > price && price > 0;
}

/** İndirim yüzdesi. İndirim yoksa null; gerçek bir indirim asla %0 görünmez. */
export function discountPercent(price: number, oldPrice: number | null | undefined): number | null {
  if (!hasDiscount(price, oldPrice)) return null;
  return Math.max(1, Math.round(((oldPrice - price) / oldPrice) * 100));
}

/** "2.950", "2950", "2.950,50" ve "2950.50" yazımlarını sayıya çevirir. Geçersizse null. */
export function parsePrice(input: string): number | null {
  const raw = input.replace(/\s|TL|₺/gi, "");
  if (!raw) return null;
  let normalized: string;
  if (raw.includes(",")) {
    if (!/^(\d{1,3}(\.\d{3})+|\d+),\d{1,2}$/.test(raw)) return null;
    normalized = raw.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(raw)) {
    normalized = raw.replace(/\./g, "");
  } else if (/^\d+(\.\d{1,2})?$/.test(raw)) {
    normalized = raw;
  } else {
    return null;
  }
  return Number(normalized);
}
