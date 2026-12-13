"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteProduct, saveProduct } from "@/lib/admin/actions";
import { productSchema, type ProductInput } from "@/lib/admin/schemas";
import { fullName, withoutBrand } from "@/lib/brand";
import { mergeOptions, splitOptions } from "@/lib/options";
import { discountPercent, parsePrice } from "@/lib/price";
import { priceAgeText } from "@/lib/price-age";
import { tidyBrand, tidyName, tidyText } from "@/lib/tidy";
import { ChoiceSelect } from "./choice-select";
import { DeleteButton } from "./delete-button";
import { Field, SaveBar, Toggle } from "./fields";
import { ImagePicker } from "./image-picker";
import { useAdminForm } from "./use-form";

type Props = { id: number | null; initial: ProductInput; categories: { id: number; name: string }[]; brands: string[]; /** Fiyat kaç gündür aynı; yeni üründe yok. */ priceDays?: number | null };

export function ProductForm({ id, initial, categories, brands, priceDays }: Props) {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const { values, set, errors, pending, submit } = useAdminForm<ProductInput>({
    initial,
    schema: productSchema,
    save: (input) => saveProduct(id, input, initial.stock),
    onSaved: () => router.push("/admin"),
    resetAfterSave: id === null,
  });
  const discount = discountPercent(parsePrice(values.price) ?? 0, parsePrice(values.oldPrice));
  const choices = mergeOptions(values.images, values.imageOptions, splitOptions(values.options));

  /** Alışkanlıkla ada yazılan marka ayrılır: "Özdilek nevresim" -> marka Özdilek, ad "Nevresim". */
  const tidyTyped = () => {
    const brand = values.brand || brands.find((known) => withoutBrand(values.name, known) !== values.name) || "";
    const rest = withoutBrand(values.name, brand);
    if (!rest.trim()) return;
    if (brand !== values.brand) set("brand", brand);
    set("name", tidyName(rest));
  };

  return (
    <form onSubmit={submit} noValidate className="mt-8 grid gap-8">
      <fieldset>
        <legend className="mb-2 font-medium">Fotoğraflar</legend>
        <ImagePicker
          folder="urun"
          images={values.images}
          max={30}
          onChange={(update) => set("images", update)}
          onBusy={setUploading}
          error={errors.images}
          colors={{ values: values.imageOptions, choices, onChange: (image, color) => set("imageOptions", (all) => ({ ...all, [image]: color })) }}
        />
        <p className="mt-2 text-sm text-gri">İlk fotoğraf kapaktır. Oklarla sırayı değiştirebilirsiniz.</p>
        <p className="mt-2 max-w-prose text-sm text-gri">Ürünün birden çok rengi varsa her fotoğrafın altından rengini seçin. Müşteri sitede bu renklerden birini seçer. Yakın çekim gibi ortak fotoğraflarda “Renk yok” kalsın.</p>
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
        <Field label="Marka" error={errors.brand} hint="Daha önce yazdıklarınız listede çıkar. Markası yoksa böyle bırakın.">
          <ChoiceSelect
            label="Marka"
            value={values.brand}
            choices={values.brand && !brands.includes(values.brand) ? [...brands, values.brand] : brands}
            onChange={(brand) => set("brand", brand)}
            tidy={tidyBrand}
            none="Markasız"
            add="Yeni marka yaz…"
            placeholder="Markayı yazın"
            className="alan"
            invalid={!!errors.brand}
          />
        </Field>
        <Field label="Ürün adı" error={errors.name} hint="Markayı yazmadan: Çift kişilik nevresim takımı. Büyük küçük harfi biz düzeltiriz.">
          <input className="alan" value={values.name} onChange={(event) => set("name", event.target.value)} onBlur={tidyTyped} aria-invalid={!!errors.name} />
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
        <Field label="Stok adedi" error={errors.stock} hint="Siteden sipariş gelince azalır, iptalde geri eklenir. Mağazada ya da WhatsApp'tan satınca siz düşürün. 0 ise “Tükendi” yazar.">
          <input className="alan" inputMode="numeric" value={values.stock} onChange={(event) => set("stock", event.target.value)} aria-invalid={!!errors.stock} />
        </Field>
        <Field label="Satış fiyatı (TL)" error={errors.price} hint={priceDays === undefined ? undefined : `${priceAgeText(priceDays)}.`}>
          <input className="alan" inputMode="decimal" value={values.price} onChange={(event) => set("price", event.target.value)} aria-invalid={!!errors.price} />
        </Field>
        <Field label="Eski fiyat (TL)" error={errors.oldPrice} hint={discount ? `Sitede %${discount} indirim görünecek.` : "İndirim yoksa boş bırakın."}>
          <input className="alan" inputMode="decimal" value={values.oldPrice} onChange={(event) => set("oldPrice", event.target.value)} aria-invalid={!!errors.oldPrice} />
        </Field>
      </div>
      <Field label="Fotoğrafı olmayan seçenekler" error={errors.options} hint="Fotoğrafını koymadığınız renk ya da model varsa virgülle yazın: Bej, Yeşil. Yoksa boş bırakın.">
        <input className="alan" value={values.options} onChange={(event) => set("options", event.target.value)} aria-invalid={!!errors.options} />
      </Field>
      <Field label="Açıklama" error={errors.description} hint="Ölçü, kumaş ve parça sayısını yazın. Büyük küçük harfi biz düzeltiriz.">
        <textarea className="alan min-h-40 py-3" value={values.description} onChange={(event) => set("description", event.target.value)} onBlur={() => set("description", tidyText)} aria-invalid={!!errors.description} />
      </Field>
      <Toggle label="Sitede göster" hint="Kapatırsanız ürün silinmez, sadece gizlenir." checked={values.isActive} onChange={(checked) => set("isActive", checked)} />
      <SaveBar pending={pending} disabled={uploading} label={id === null ? "Ürünü ekle" : "Değişiklikleri kaydet"}>
        {id !== null && <DeleteButton name={fullName({ ...initial, brand: initial.brand || null })} what="Ürün" onDelete={() => deleteProduct(id)} onDone={() => router.push("/admin")} />}
      </SaveBar>
    </form>
  );
}
