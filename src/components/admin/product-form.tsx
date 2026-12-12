"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteProduct, saveProduct } from "@/lib/admin/actions";
import { productSchema, type ProductInput } from "@/lib/admin/schemas";
import { discountPercent, parsePrice } from "@/lib/price";
import { tidyName, tidyText } from "@/lib/tidy";
import { DeleteButton } from "./delete-button";
import { Field, SaveBar, Toggle } from "./fields";
import { ImagePicker } from "./image-picker";
import { useAdminForm } from "./use-form";

type Props = { id: number | null; initial: ProductInput; categories: { id: number; name: string }[] };

export function ProductForm({ id, initial, categories }: Props) {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const { values, set, errors, pending, submit } = useAdminForm<ProductInput>({
    initial,
    schema: productSchema,
    save: (input) => saveProduct(id, input),
    onSaved: () => router.push("/admin"),
    resetAfterSave: id === null,
  });
  const discount = discountPercent(parsePrice(values.price) ?? 0, parsePrice(values.oldPrice));

  return (
    <form onSubmit={submit} noValidate className="mt-8 grid gap-8">
      <fieldset>
        <legend className="mb-2 font-medium">Fotoğraflar</legend>
        <ImagePicker folder="urun" images={values.images} max={30} onChange={(update) => set("images", update)} onBusy={setUploading} error={errors.images} />
        <p className="mt-2 text-sm text-gri">İlk fotoğraf kapaktır. Oklarla sırayı değiştirebilirsiniz.</p>
        <details className="mt-3 max-w-prose text-sm">
          <summary className="cursor-pointer py-2 font-medium">Güzel fotoğraf nasıl çekilir?</summary>
          <ul className="list-disc space-y-1 pl-5 leading-relaxed text-gri">
            <li>Gündüz, pencere önünde çekin. Flaşı kapatın.</li>
            <li>Ürünü kutudan çıkarıp düz bir zemine serin. Arkada başka eşya kalmasın.</li>
            <li>Telefonu dik tutun, ürün ekranı doldursun.</li>
            <li>İkinci fotoğrafta kumaşı ve nakışı yakından çekin.</li>
            <li>Ekran görüntüsü almayın. Galerideki asıl fotoğrafı seçin.</li>
          </ul>
        </details>
      </fieldset>
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Ürün adı" error={errors.name} hint="Marka ve modeli yazın. Büyük küçük harfi biz düzeltiriz.">
          <input className="alan" value={values.name} onChange={(event) => set("name", event.target.value)} onBlur={() => values.name.trim() && set("name", tidyName)} aria-invalid={!!errors.name} />
        </Field>
        <Field label="Kategori" error={errors.categoryId}>
          <select className="alan" value={String(values.categoryId)} onChange={(event) => set("categoryId", event.target.value)} aria-invalid={!!errors.categoryId}>
            <option value="0">Seçin</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Satış fiyatı (TL)" error={errors.price}>
          <input className="alan" inputMode="decimal" value={values.price} onChange={(event) => set("price", event.target.value)} aria-invalid={!!errors.price} />
        </Field>
        <Field label="Eski fiyat (TL)" error={errors.oldPrice} hint={discount ? `Sitede %${discount} indirim görünecek.` : "İndirim yoksa boş bırakın."}>
          <input className="alan" inputMode="decimal" value={values.oldPrice} onChange={(event) => set("oldPrice", event.target.value)} aria-invalid={!!errors.oldPrice} />
        </Field>
      </div>
      <Field label="Renk ya da model seçenekleri" error={errors.options} hint="Virgülle ayırın: Sarı, Bej, Yeşil. Müşteri birini seçip sepete ekler. Tek çeşitse boş bırakın.">
        <input className="alan" value={values.options} onChange={(event) => set("options", event.target.value)} aria-invalid={!!errors.options} />
      </Field>
      <Field label="Açıklama" error={errors.description} hint="Ölçü, kumaş ve parça sayısını yazın. Büyük küçük harfi biz düzeltiriz.">
        <textarea className="alan min-h-40 py-3" value={values.description} onChange={(event) => set("description", event.target.value)} onBlur={() => set("description", tidyText)} aria-invalid={!!errors.description} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Toggle label="Sitede göster" hint="Kapatırsanız ürün silinmez, sadece gizlenir." checked={values.isActive} onChange={(checked) => set("isActive", checked)} />
        <Toggle label="Stokta var" hint="Kapatırsanız üründe “Tükendi” yazar." checked={values.inStock} onChange={(checked) => set("inStock", checked)} />
      </div>
      <SaveBar pending={pending} disabled={uploading} label={id === null ? "Ürünü ekle" : "Değişiklikleri kaydet"}>
        {id !== null && <DeleteButton name={initial.name} what="Ürün" onDelete={() => deleteProduct(id)} onDone={() => router.push("/admin")} />}
      </SaveBar>
    </form>
  );
}
