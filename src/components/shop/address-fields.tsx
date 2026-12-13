import type { ReactNode } from "react";
import type { Address } from "@/lib/account/schema";
import { CITIES } from "@/lib/shop";

export function Label({ text, error, wide, children }: { text: string; error?: string; wide?: boolean; children: ReactNode }) {
  return (
    <label className={`grid content-start gap-1.5 font-medium ${wide ? "sm:col-span-2" : ""}`}>
      {text}
      {children}
      {error && (
        <span role="alert" className="hata">
          {error}
        </span>
      )}
    </label>
  );
}

/** Sipariş formu ve hesap sayfası aynı alanları kullanır. `children` telefondan sonra gelir. */
export function AddressFields({ errors, initial, children }: { errors: Record<string, string>; initial?: Address | null; children?: ReactNode }) {
  const field = (name: keyof Address) => ({ name, className: "alan", "aria-invalid": !!errors[name], defaultValue: initial?.[name] ?? "" });
  return (
    <>
      <Label text="Ad soyad" error={errors.name}>
        <input {...field("name")} autoComplete="name" maxLength={100} />
      </Label>
      <Label text="Cep telefonu" error={errors.phone}>
        <input {...field("phone")} type="tel" inputMode="tel" autoComplete="tel" maxLength={20} placeholder="0532 123 45 67" />
      </Label>
      {children}
      <Label text="İl" error={errors.city}>
        <select {...field("city")} autoComplete="address-level1">
          <option value="">Seçin</option>
          {CITIES.map((city) => (
            <option key={city}>{city}</option>
          ))}
        </select>
      </Label>
      <Label text="İlçe" error={errors.district}>
        <input {...field("district")} autoComplete="address-level2" maxLength={60} />
      </Label>
      <Label text="Açık adres" error={errors.address} wide>
        <textarea {...field("address")} className="alan min-h-24 py-3" autoComplete="street-address" maxLength={300} placeholder="Mahalle, sokak, bina ve daire no" />
      </Label>
    </>
  );
}
