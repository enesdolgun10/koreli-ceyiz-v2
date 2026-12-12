import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CategoryForm } from "@/components/admin/category-form";
import { requireAdminDb } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Kategori" };

export default async function AdminCategoryPage({ params }: PageProps<"/admin/kategori/[id]">) {
  const { id: raw } = await params;
  const isNew = raw === "yeni";
  if (!isNew && !/^\d{1,9}$/.test(raw)) notFound();
  const db = await requireAdminDb();
  const { data, error } = isNew ? { data: null, error: null } : await db.from("categories").select("*").eq("id", Number(raw)).maybeSingle();
  if (error) throw new Error(`Kategori okunamadı: ${error.message}`);
  if (!isNew && !data) notFound();
  // Kapağı olmayan kategoride sitede bu fotoğraf görünür (catalog.ts ile aynı sıra).
  const products =
    data && !data.image
      ? await db.from("products").select("images").eq("category_id", data.id).eq("is_active", true).order("sort_order").order("id", { ascending: false })
      : { data: [], error: null };
  if (products.error) throw new Error(`Ürünler okunamadı: ${products.error.message}`);

  return (
    <div className="max-w-3xl">
      <Link href="/admin/kategoriler" className="text-gri hover:underline">
        Kategorilere dön
      </Link>
      <h1 className="mt-3 font-display text-4xl">{data ? data.name : "Yeni kategori"}</h1>
      <CategoryForm
        key={`${raw}-${data?.updated_at}`}
        id={data?.id ?? null}
        fallback={products.data.find((p) => p.images.length)?.images[0] ?? null}
        initial={{
          name: data?.name ?? "",
          description: data?.description ?? "",
          image: data?.image ?? null,
          sortOrder: data?.sort_order ?? 100,
          isActive: data?.is_active ?? true,
        }}
      />
    </div>
  );
}
