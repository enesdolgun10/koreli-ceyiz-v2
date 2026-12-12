import { discountPercent } from "./price";

export type SortOrder = "onerilen" | "ucuz" | "pahali" | "indirim";

export function sortProducts<T extends { price: number; oldPrice: number | null }>(products: T[], order: SortOrder): T[] {
  const rate = (p: T) => discountPercent(p.price, p.oldPrice) ?? 0;
  switch (order) {
    case "ucuz":
      return [...products].sort((a, b) => a.price - b.price);
    case "pahali":
      return [...products].sort((a, b) => b.price - a.price);
    case "indirim":
      return [...products].sort((a, b) => rate(b) - rate(a));
    default:
      return products;
  }
}
