import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/product-form";
import { brandsOf, fullName } from "@/lib/brand";
import { requireAdminDb } from "@/lib/admin/auth";
import { priceInput } from "@/lib/price";
import { priceAge } from "@/lib/price-age";

export const metadata: Metadata = { title: "Ürün" };

export default async function AdminProductPage({ params }: PageProps<"/admin/urun/[id]">) {
  const { id: raw } = await params;
  const isNew = raw === "yeni";
  if (!isNew && !/^\d{1,9}$/.test(raw)) notFound();
  const db = await requireAdminDb();
  const [categories, brands, product] = await Promise.all([
    db.from("categories").select("id, name").order("sort_order").order("id"),
    db.from("products").select("brand"),
    isNew ? null : db.from("products").select("*").eq("id", Number(raw)).maybeSingle(),
  ]);
  if (categories.error) throw new Error(`Kategoriler okunamadı: ${categories.error.message}`);
  if (brands.error) throw new Error(`Markalar okunamadı: ${brands.error.message}`);
  if (product?.error) throw new Error(`Ürün okunamadı: ${product.error.message}`);
  if (!isNew && !product?.data) notFound();
  const data = product?.data;

  return (
    <div className="max-w-3xl">
      <Link href="/admin" className="text-gri hover:underline">
        Ürünlere dön
      </Link>
      <h1 className="mt-3 font-display text-4xl">{data ? fullName(data) : "Yeni ürün"}</h1>
      {data?.is_active && (
        <a href={`/urun/${data.slug}`} target="_blank" className="dikis mt-3 inline-block text-[0.9375rem]">
          Sitede gör
        </a>
      )}
      <ProductForm
        // Next gezilen sayfaların durumunu saklar; kayıt başka yerden değiştiyse form taze başlasın.
        key={`${raw}-${data?.updated_at}`}
        id={data?.id ?? null}
        priceDays={data && priceAge(data.price_checked_at)}
        categories={categories.data}
        brands={brandsOf(brands.data).map((brand) => brand.name)}
        initial={{
          brand: data?.brand ?? "",
          name: data?.name ?? "",
          categoryId: data?.category_id ?? 0,
          price: priceInput(data?.price ?? null),
          oldPrice: priceInput(data?.old_price ?? null),
          description: data?.description ?? "",
          // Fotoğraftan gelen renkler fotoğrafların altında durur, bu alana yalnızca diğerleri yazılır.
          options: data?.options.filter((name) => !Object.values(data.image_options).includes(name)).join(", ") ?? "",
          imageOptions: data?.image_options ?? {},
          images: data?.images ?? [],
          stock: String(data?.stock ?? ""),
          isActive: data?.is_active ?? true,
        }}
      />
    </div>
  );
}
