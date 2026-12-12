import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { requireAdminDb } from "@/lib/admin/auth";
import { imageUrl } from "@/lib/images";

export const metadata: Metadata = { title: "Kategoriler" };

export default async function AdminCategoriesPage() {
  const db = await requireAdminDb();
  const [categories, products] = await Promise.all([
    db.from("categories").select("*").order("sort_order").order("id"),
    db.from("products").select("category_id"),
  ]);
  if (categories.error) throw new Error(`Kategoriler okunamadı: ${categories.error.message}`);
  if (products.error) throw new Error(`Ürünler okunamadı: ${products.error.message}`);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-4xl">Kategoriler</h1>
        <Link href="/admin/kategori/yeni" className="dugme">
          Yeni kategori
        </Link>
      </div>
      <ul className="mt-6 divide-y divide-antrasit/10 border-y border-antrasit/10">
        {categories.data.map((category) => {
          const count = products.data.filter((p) => p.category_id === category.id).length;
          return (
            <li key={category.id}>
              <Link href={`/admin/kategori/${category.id}`} className="group flex items-center gap-4 py-3">
                <span className="relative block h-20 w-15 shrink-0 bg-krem">
                  {category.image && <Image src={imageUrl(category.image)} alt="" fill sizes="96px" className="object-cover" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium group-hover:underline">{category.name}</span>
                  <span className="block text-sm text-gri">{count ? `${count} ürün` : "Ürün yok, sitede listelenmez"}</span>
                  {!category.is_active && <span className="block text-sm font-medium text-[#8a5a00]">Sitede gizli</span>}
                </span>
                <span className="text-[0.9375rem]">Düzenle</span>
              </Link>
            </li>
          );
        })}
      </ul>
      {categories.data.length === 0 && <p className="py-8">Henüz kategori yok. Ürün eklemeden önce bir kategori ekleyin.</p>}
    </>
  );
}
