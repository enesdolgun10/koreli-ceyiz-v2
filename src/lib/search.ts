import { searchKey } from "./slug";

type Searchable = { brand?: string | null; name: string; category: string };

/** Her kelime markada, ürün adında ya da kategoride geçmeli. Adı eşleşenler önce gelir. */
export function searchProducts<T extends Searchable>(items: T[], query: string): T[] {
  const words = searchKey(query).split(" ").filter(Boolean);
  if (words.length === 0) return [];
  const inName: T[] = [];
  const inCategory: T[] = [];
  for (const item of items) {
    const name = searchKey(`${item.brand ?? ""} ${item.name}`);
    const all = `${name} ${searchKey(item.category)}`;
    if (words.every((word) => name.includes(word))) inName.push(item);
    else if (words.every((word) => all.includes(word))) inCategory.push(item);
  }
  return [...inName, ...inCategory];
}
