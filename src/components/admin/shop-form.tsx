"use client";

import { saveShop } from "@/lib/admin/actions";
import { shopSchema, type ShopInput } from "@/lib/admin/schemas";
import { Field, SaveBar, Toggle } from "./fields";
import { useAdminForm } from "./use-form";

type Text = Exclude<keyof ShopInput, "open">;
type FieldInfo = { key: Text; label: string; hint?: string; numeric?: boolean };

const groups: { title: string; fields: FieldInfo[] }[] = [
  {
    title: "Firma",
    fields: [
      { key: "title", label: "Firma unvanı", hint: "Vergi levhasındaki gibi yazın. Sözleşmede görünür." },
      { key: "taxOffice", label: "Vergi dairesi" },
      { key: "taxNo", label: "Vergi numarası", hint: "10 hane. Sitede görünür, TC kimlik numarası yazmayın.", numeric: true },
      { key: "mersis", label: "MERSİS numarası", hint: "16 hane. Vergi numarasını yazdıysanız boş kalabilir.", numeric: true },
    ],
  },
  {
    title: "Havale hesabı",
    fields: [
      { key: "iban", label: "IBAN", hint: "Müşteri siparişten sonra bunu görür." },
      { key: "ibanOwner", label: "Hesap sahibi", hint: "Boş bırakırsanız firma unvanı yazar." },
      { key: "bank", label: "Banka" },
    ],
  },
  {
    title: "Kargo",
    fields: [
      { key: "shippingFee", label: "Kargo ücreti (TL)", numeric: true, hint: "Her siparişe eklenir. Ücretsizse 0 yazın." },
      { key: "freeOver", label: "Kaç TL üstü ücretsiz?", numeric: true, hint: "Böyle bir sınır yoksa boş bırakın." },
      { key: "deliveryDays", label: "En geç kaç günde teslim?", numeric: true, hint: "Ödeme geldikten sonra. Yasal sınır 30 gün." },
      { key: "carrier", label: "İade için anlaşmalı kargo", hint: "Örnek: Aras Kargo. İade kargosunu yasa gereği siz ödersiniz." },
    ],
  },
];

export function ShopForm({ initial }: { initial: ShopInput }) {
  const { values, set, errors, pending, submit } = useAdminForm<ShopInput>({ initial, schema: shopSchema, save: saveShop, onSaved: () => {} });
  return (
    <form onSubmit={submit} noValidate className="mt-8 grid max-w-3xl gap-10">
      <Toggle label="Online sipariş açık" hint="Kapatırsanız sepet kalkar, ürünlerde yalnızca WhatsApp düğmesi kalır." checked={values.open} onChange={(checked) => set("open", checked)} />
      {groups.map((group) => (
        <fieldset key={group.title}>
          <legend className="mb-4 font-display text-2xl">{group.title}</legend>
          <div className="grid gap-6 sm:grid-cols-2">
            {group.fields.map(({ key, label, hint, numeric }) => (
              <Field key={key} label={label} hint={hint} error={errors[key]}>
                <input className="alan" inputMode={numeric ? "decimal" : undefined} value={values[key]} onChange={(event) => set(key, event.target.value)} aria-invalid={!!errors[key]} />
              </Field>
            ))}
          </div>
        </fieldset>
      ))}
      <SaveBar pending={pending} label="Satış bilgilerini kaydet" />
    </form>
  );
}
