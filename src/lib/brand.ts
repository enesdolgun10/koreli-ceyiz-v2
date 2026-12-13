import { slugify } from "./slug";

type Named = { brand: string | null; name: string };

/** Siparişte, başlıkta ve mesajlarda geçen ad: "Özdilek Çift kişilik nevresim takımı". */
export const fullName = ({ brand, name }: Named) => (brand ? `${brand} ${name}` : name);

/** Büyük küçük harf ve Türkçe karakter farkı ikinci bir marka açmaz. */
export const sameBrand = (a: string, b: string) => slugify(a) === slugify(b);

/** Marka ürün adının başına da yazıldıysa addan çıkarır: "ozdilek nevresim" -> "nevresim". Ad yalnızca markaysa boş döner. */
export function withoutBrand(name: string, brand: string): string {
  if (!slugify(brand)) return name;
  const words = name.trim().split(/\s+/);
  const end = words.findIndex((_, i) => sameBrand(words.slice(0, i + 1).join(" "), brand));
  return end < 0 ? name : words.slice(end + 1).join(" ");
}

export type BrandLink = { name: string; slug: string };

/** Ürünlerde geçen markalar, alfabetik ve tekrarsız. */
export function brandsOf(products: { brand: string | null }[]): BrandLink[] {
  const found = new Map(products.flatMap(({ brand }) => (brand ? [[slugify(brand), brand]] : [])));
  return [...found].map(([slug, name]) => ({ slug, name })).sort((a, b) => a.name.localeCompare(b.name, "tr"));
}
