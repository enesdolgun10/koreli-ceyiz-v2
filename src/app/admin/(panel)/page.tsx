import type { Metadata } from "next";
import Link from "next/link";
import { ProductTable } from "@/components/admin/product-table";
import { requireAdminDb } from "@/lib/admin/auth";
import { priceAge } from "@/lib/price-age";

export const metadata: Metadata = { title: "Ürünler" };

export default async function AdminProductsPage() {
  const db = await requireAdminDb();
  const [products, categories, orders] = await Promise.all([
    db.from("products").select("*").order("id", { ascending: false }),
    db.from("categories").select("*").order("sort_order").order("id"),
    db.from("orders").select("id").eq("status", "yeni"),
  ]);
  if (products.error) throw new Error(`Ürünler okunamadı: ${products.error.message}`);
  if (categories.error) throw new Error(`Kategoriler okunamadı: ${categories.error.message}`);
  if (orders.error) throw new Error(`Siparişler okunamadı: ${orders.error.message}`);
  const names = new Map(categories.data.map((c) => [c.id, c.name]));

  return (
    <>
      {orders.data.length > 0 && (
        <Link href="/admin/siparisler?durum=yeni" className="mb-8 flex flex-wrap justify-between gap-x-6 gap-y-1 bg-[#fff0d6] px-4 py-3.5 font-medium text-[#7a4d00] hover:underline">
          {orders.data.length} sipariş ödeme bekliyor
          <span>Siparişleri aç</span>
        </Link>
      )}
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
          brand: p.brand,
          name: p.name,
          category: names.get(p.category_id) ?? "",
          price: p.price,
          oldPrice: p.old_price,
          image: p.images[0] ?? null,
          isActive: p.is_active,
          stock: p.stock,
          priceDays: priceAge(p.price_checked_at),
        }))}
      />
    </>
  );
}
