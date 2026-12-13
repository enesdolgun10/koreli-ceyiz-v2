import type { MetadataRoute } from "next";
import { getAllSlugs } from "@/lib/catalog";
import { imageUrl } from "@/lib/images";
import { site } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { categories, products, brands } = await getAllSlugs();
  const pages = ["", "/koleksiyonlar", "/avantajli-urunler", "/magazamiz", "/hakkimizda", "/iletisim", "/ceyiz-listesi", "/teslimat-ve-iade", "/mesafeli-satis-sozlesmesi", "/gizlilik"];
  return [
    ...pages.map((path) => ({ url: `${site.url}${path}` })),
    // Boş kategori noindex'tir, haritada da yer almaz.
    ...categories.filter((c) => !c.empty).map((c) => ({ url: `${site.url}/kategori/${c.slug}`, lastModified: c.updatedAt })),
    ...brands.map((b) => ({ url: `${site.url}/marka/${b.slug}` })),
    ...products.map((p) => ({
      url: `${site.url}/urun/${p.slug}`,
      lastModified: p.updatedAt,
      images: p.images.map(imageUrl),
    })),
  ];
}
