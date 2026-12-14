import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { brandsOf } from "./brand";
import { discountPercent } from "./price";
import { optionImage } from "./options";
import { parseShop, type Shop } from "./shop";
import { slugify } from "./slug";
import { publicClient } from "./supabase/public";
import type { Category, Product } from "./supabase/database.types";

export type ProductCardData = {
  id: number;
  slug: string;
  brand: string | null;
  name: string;
  price: number;
  oldPrice: number | null;
  images: string[];
  inStock: boolean;
  categoryId: number;
};

export type Collection = Pick<Category, "id" | "name" | "slug" | "description"> & {
  cover: string | null;
  count: number;
};

export type StoreHours = { weekdays: string; sunday: string };

const toCard = (p: Product): ProductCardData => ({
  id: p.id,
  slug: p.slug,
  brand: p.brand,
  name: p.name,
  price: p.price,
  oldPrice: p.old_price,
  images: p.images.slice(0, 2),
  inStock: p.in_stock,
  categoryId: p.category_id,
});

/** Tek kaynak: aktif kategoriler ve o kategorilerdeki aktif ürünler. Panelden kayıt gelince yenilenir. */
async function getCatalog() {
  "use cache";
  cacheLife("max");
  cacheTag("categories", "products");

  const db = publicClient();
  const [categories, products] = await Promise.all([
    db.from("categories").select("*").eq("is_active", true).order("sort_order").order("id"),
    db.from("products").select("*").eq("is_active", true).order("sort_order").order("id", { ascending: false }),
  ]);
  if (categories.error) throw new Error(`Kategoriler okunamadı: ${categories.error.message}`);
  if (products.error) throw new Error(`Ürünler okunamadı: ${products.error.message}`);

  const visible = new Set(categories.data.map((c) => c.id));
  return { categories: categories.data, products: products.data.filter((p) => visible.has(p.category_id)) };
}

/** İçinde ürün olan koleksiyonlar, çok ürünlüden aza. Sayı eşitse paneldeki sıra geçerlidir. Kapak yoksa ilk ürünün fotoğrafı kullanılır. */
export async function getCollections(): Promise<Collection[]> {
  const { categories, products } = await getCatalog();
  const collections = categories.flatMap((c) => {
    const own = products.filter((p) => p.category_id === c.id);
    if (own.length === 0) return [];
    return {
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      cover: c.image ?? own.find((p) => p.images.length)?.images[0] ?? null,
      count: own.length,
    };
  });
  return collections.sort((a, b) => b.count - a.count);
}

/** Ürünü olmayan kategori de açılır: eski bağlantılar 404 vermesin. */
export async function getCollectionPage(slug: string) {
  const { categories, products } = await getCatalog();
  const category = categories.find((c) => c.slug === slug);
  if (!category) return null;
  return { category, products: products.filter((p) => p.category_id === category.id).map(toCard) };
}

export async function getBrandPage(slug: string) {
  const { products } = await getCatalog();
  const brand = brandsOf(products).find((b) => b.slug === slug);
  if (!brand) return null;
  return { brand, products: products.filter((p) => p.brand && slugify(p.brand) === slug).map(toCard) };
}

export async function getBrands() {
  return brandsOf((await getCatalog()).products);
}

export async function getProductPage(slug: string) {
  const { categories, products } = await getCatalog();
  const product = products.find((p) => p.slug === slug);
  if (!product) return null;
  return {
    product,
    category: categories.find((c) => c.id === product.category_id)!,
    related: products.filter((p) => p.category_id === product.category_id && p.id !== product.id).slice(0, 4).map(toCard),
  };
}

export async function getProductSlugById(id: number): Promise<string | null> {
  const { products } = await getCatalog();
  return products.find((p) => p.id === id)?.slug ?? null;
}

export async function getDiscounted(): Promise<ProductCardData[]> {
  const { products } = await getCatalog();
  return products
    .map(toCard)
    .filter((p) => discountPercent(p.price, p.oldPrice) !== null)
    .sort((a, b) => discountPercent(b.price, b.oldPrice)! - discountPercent(a.price, a.oldPrice)!);
}

export async function getAllSlugs() {
  const { categories, products } = await getCatalog();
  return {
    categories: categories.map((c) => ({ slug: c.slug, updatedAt: c.updated_at, empty: !products.some((p) => p.category_id === c.id) })),
    products: products.map((p) => ({ slug: p.slug, updatedAt: p.updated_at, images: p.images })),
    brands: brandsOf(products),
  };
}

/** Arama ve favoriler sayfasının tarayıcıda kullandığı küçük dizin. */
export async function getSearchIndex() {
  const { categories, products } = await getCatalog();
  const names = new Map(categories.map((c) => [c.id, c.name]));
  return products.map((p) => ({
    ...toCard(p),
    category: names.get(p.category_id) ?? "",
    stock: p.stock,
    // Sepette seçilen rengin fotoğrafı görünsün.
    optionImages: Object.fromEntries(p.options.flatMap((option) => optionImage(p.images, p.image_options, option) ?? []).map((image) => [p.image_options[image], image])),
  }));
}

async function getSettings(): Promise<Record<string, string | undefined>> {
  "use cache";
  cacheLife("max");
  cacheTag("settings");

  const { data, error } = await publicClient().from("settings").select("key, value");
  if (error) throw new Error(`Ayarlar okunamadı: ${error.message}`);
  return Object.fromEntries(data.map((s) => [s.key, s.value]));
}

export async function getStoreHours(): Promise<StoreHours> {
  const settings = await getSettings();
  return {
    weekdays: settings.working_hours_weekdays || "09:30 - 19:30",
    sunday: settings.working_hours_sunday || "Pazar günleri kapalıyız.",
  };
}

export async function getShop(): Promise<Shop> {
  return parseShop(await getSettings());
}
