"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteCategory, saveCategory } from "@/lib/admin/actions";
import { categorySchema, type CategoryInput } from "@/lib/admin/schemas";
import { tidyName, tidyText } from "@/lib/tidy";
import { DeleteButton } from "./delete-button";
import { Field, SaveBar, Toggle } from "./fields";
import { ImagePicker } from "./image-picker";
import { useAdminForm } from "./use-form";

export function CategoryForm({ id, initial, fallback }: { id: number | null; initial: CategoryInput; fallback: string | null }) {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const { values, set, errors, pending, submit } = useAdminForm<CategoryInput>({
    initial,
    schema: categorySchema,
    save: (input) => saveCategory(id, input),
    onSaved: () => router.push("/admin/kategoriler"),
    resetAfterSave: id === null,
  });

  return (
    <form onSubmit={submit} noValidate className="mt-8 grid gap-8">
      <fieldset>
        <legend className="mb-2 font-medium">Kapak fotoğrafı</legend>
        <ImagePicker
          folder="kategori"
          images={values.image ? [values.image] : []}
          max={1}
          onChange={(update) => set("image", (current) => update(current ? [current] : [])[0] ?? null)}
          onBusy={setUploading}
          error={errors.image}
          fallback={fallback}
        />
        <p className="mt-2 text-sm text-gri">{!values.image && fallback ? "Bu kategorinin kendi kapağı yok, sitede ilk ürünün fotoğrafı görünüyor. Kırparsanız kapak olur, ürünün fotoğrafı değişmez." : "Boş bırakırsanız kategorideki ilk ürünün fotoğrafı kullanılır."}</p>
      </fieldset>
      <div className="grid gap-6 sm:grid-cols-[1fr_10rem]">
        <Field label="Kategori adı" error={errors.name}>
          <input className="alan" value={values.name} onChange={(event) => set("name", event.target.value)} onBlur={() => values.name.trim() && set("name", tidyName)} aria-invalid={!!errors.name} />
        </Field>
        <Field label="Sıra" error={errors.sortOrder} hint="Sitede çok ürünlü kategori önde durur. Ürün sayısı eşitse sırası küçük olan öne geçer.">
          <input className="alan" inputMode="numeric" value={String(values.sortOrder)} onChange={(event) => set("sortOrder", event.target.value)} aria-invalid={!!errors.sortOrder} />
        </Field>
      </div>
      <Field label="Kısa açıklama" error={errors.description} hint="Kategori sayfasında başlığın altında ve Google sonuçlarında görünür.">
        <textarea className="alan min-h-28 py-3" value={values.description} onChange={(event) => set("description", event.target.value)} onBlur={() => set("description", tidyText)} aria-invalid={!!errors.description} />
      </Field>
      <Toggle label="Sitede göster" hint="Kapatırsanız kategori ve içindeki ürünler siteden gizlenir." checked={values.isActive} onChange={(checked) => set("isActive", checked)} />
      <SaveBar pending={pending} disabled={uploading} label={id === null ? "Kategoriyi ekle" : "Değişiklikleri kaydet"}>
        {id !== null && <DeleteButton name={initial.name} what="Kategori" onDelete={() => deleteCategory(id)} onDone={() => router.push("/admin/kategoriler")} />}
      </SaveBar>
    </form>
  );
}
