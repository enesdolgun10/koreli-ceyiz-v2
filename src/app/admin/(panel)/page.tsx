import type { Metadata } from "next";
import Link from "next/link";
import { ProductTable } from "@/components/admin/product-table";
import { requireAdminDb } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Ürünler" };

export default async function AdminProductsPage() {
  const db = await requireAdminDb();
  const [products, categories] = await Promise.all([
    db.from("products").select("*").order("id", { ascending: false }),
    db.from("categories").select("*").order("sort_order").order("id"),
  ]);
  if (products.error) throw new Error(`Ürünler okunamadı: ${products.error.message}`);
  if (categories.error) throw new Error(`Kategoriler okunamadı: ${categories.error.message}`);
  const names = new Map(categories.data.map((c) => [c.id, c.name]));

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-4xl">Ürünler</h1>
        <Link href="/admin/urun/yeni" className="dugme">
          Yeni ürün
        </Link>
      </div>
      <ProductTable
        categories={categories.data.map((c) => c.name)}
        products={products.data.map((p) => ({
          id: p.id,
          name: p.name,
          category: names.get(p.category_id) ?? "",
          price: p.price,
          oldPrice: p.old_price,
          image: p.images[0] ?? null,
          isActive: p.is_active,
          inStock: p.in_stock,
        }))}
      />
    </>
  );
}
