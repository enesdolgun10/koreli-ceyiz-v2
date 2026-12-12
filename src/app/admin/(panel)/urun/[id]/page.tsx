import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/product-form";
import { requireAdminDb } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Ürün" };

/** Formdaki yazım: 2950.5 -> "2950,5" */
const asInput = (value: number | null) => (value === null ? "" : String(value).replace(".", ","));

export default async function AdminProductPage({ params }: PageProps<"/admin/urun/[id]">) {
  const { id: raw } = await params;
  const isNew = raw === "yeni";
  if (!isNew && !/^\d{1,9}$/.test(raw)) notFound();
  const db = await requireAdminDb();
  const [categories, product] = await Promise.all([
    db.from("categories").select("id, name").order("sort_order").order("id"),
    isNew ? null : db.from("products").select("*").eq("id", Number(raw)).maybeSingle(),
  ]);
  if (categories.error) throw new Error(`Kategoriler okunamadı: ${categories.error.message}`);
  if (product?.error) throw new Error(`Ürün okunamadı: ${product.error.message}`);
  if (!isNew && !product?.data) notFound();
  const data = product?.data;

  return (
    <div className="max-w-3xl">
      <Link href="/admin" className="text-gri hover:underline">
        Ürünlere dön
      </Link>
      <h1 className="mt-3 font-display text-4xl">{data ? data.name : "Yeni ürün"}</h1>
      {data?.is_active && (
        <a href={`/urun/${data.slug}`} target="_blank" className="dikis mt-3 inline-block text-[0.9375rem]">
          Sitede gör
        </a>
      )}
      <ProductForm
        // Next gezilen sayfaların durumunu saklar; kayıt başka yerden değiştiyse form taze başlasın.
        key={`${raw}-${data?.updated_at}`}
        id={data?.id ?? null}
        categories={categories.data}
        initial={{
          name: data?.name ?? "",
          categoryId: data?.category_id ?? 0,
          price: asInput(data?.price ?? null),
          oldPrice: asInput(data?.old_price ?? null),
          description: data?.description ?? "",
          options: data?.options.join(", ") ?? "",
          images: data?.images ?? [],
          inStock: data?.in_stock ?? true,
          isActive: data?.is_active ?? true,
        }}
      />
    </div>
  );
}
