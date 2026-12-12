"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { Totals } from "@/components/shop/totals";
import { useCartItems, type Shipping } from "@/components/shop/use-cart-items";
import { clearCart } from "@/lib/cart";
import { placeOrder, type CheckoutResult } from "@/lib/checkout-actions";
import { formatPrice } from "@/lib/price";
import { CITIES } from "@/lib/shop";

type Failure = Extract<CheckoutResult, { ok: false }>;

export function CheckoutForm({ shipping, deliveryDays, preInfo }: { shipping: Shipping; deliveryDays: number; preInfo: ReactNode }) {
  const router = useRouter();
  const { status, rows, blocked, totals } = useCartItems(shipping);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [state, setState] = useState<"form" | "sending" | "done">("form");

  if (state === "done") return <p role="status">Siparişiniz alındı, sayfanız açılıyor…</p>;
  if (status === "loading") return <p className="text-gri">Sepetiniz yükleniyor…</p>;
  if (status === "error") return <p>Ürünler yüklenemedi. İnternet bağlantınızı kontrol edip sayfayı yenileyin.</p>;
  if (rows.length === 0 || blocked) {
    return (
      <div className="max-w-xl text-[1.0625rem] leading-relaxed">
        <p>{rows.length ? "Sepetinizdeki bir ürün artık satışta değil. Çıkarıp devam edebilirsiniz." : "Sepetiniz boş. Sipariş için önce ürün ekleyin."}</p>
        <Link href={rows.length ? "/sepet" : "/koleksiyonlar"} className="dugme mt-7">
          {rows.length ? "Sepete dön" : "Koleksiyonları gör"}
        </Link>
      </div>
    );
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const get = (key: string) => String(data.get(key) ?? "");
    setState("sending");
    let result: CheckoutResult;
    try {
      result = await placeOrder({
        name: get("name"),
        phone: get("phone"),
        email: get("email"),
        city: get("city"),
        district: get("district"),
        address: get("address"),
        note: get("note"),
        accepted: data.get("accepted") === "on",
        total: totals.total,
        items: rows.map(({ line }) => line),
      });
    } catch (error) {
      console.error(error);
      // Yanıt kaybolmuş olabilir; ikinci siparişe yol açmamak için bunu açıkça söyle.
      result = { ok: false, error: "Bağlantı koptu, siparişin alınıp alınmadığını bilemiyoruz. Yeniden göndermeden önce WhatsApp'tan sorabilirsiniz." };
    }
    if (result.ok) {
      setState("done");
      clearCart();
      router.replace(`/siparis/${result.token}`);
      return;
    }
    setFailure(result);
    setState("form");
    const first = Object.keys(result.fields ?? {}).find((key) => form.elements.namedItem(key));
    if (first) (form.elements.namedItem(first) as HTMLElement).focus();
  };

  /** Düzeltilen alanın uyarısı hemen kalkar. */
  const forget = (event: FormEvent<HTMLFormElement>) => {
    const { name } = event.target as HTMLInputElement;
    if (failure?.fields?.[name]) setFailure({ ...failure, fields: Object.fromEntries(Object.entries(failure.fields).filter(([key]) => key !== name)) });
  };
  const field = (name: string) => ({ name, className: "alan", "aria-invalid": !!failure?.fields?.[name] });
  const errors = failure?.fields ?? {};

  return (
    <form onSubmit={submit} onChange={forget} noValidate className="grid gap-14 lg:grid-cols-[1fr_24rem] lg:gap-20">
      <div className="grid gap-12">
        <section aria-labelledby="teslimat-baslik">
          <h2 id="teslimat-baslik" className="mb-6 font-display text-3xl">
            Teslimat
          </h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Label text="Ad soyad" error={errors.name}>
              <input {...field("name")} autoComplete="name" maxLength={100} />
            </Label>
            <Label text="Cep telefonu" error={errors.phone}>
              <input {...field("phone")} type="tel" inputMode="tel" autoComplete="tel" maxLength={20} placeholder="0532 123 45 67" />
            </Label>
            <Label text="E-posta" error={errors.email} wide>
              <input {...field("email")} type="email" inputMode="email" autoComplete="email" maxLength={100} />
            </Label>
            <Label text="İl" error={errors.city}>
              <select {...field("city")} autoComplete="address-level1" defaultValue="">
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
            <Label text="Sipariş notu (isteğe bağlı)" error={errors.note} wide>
              <textarea {...field("note")} className="alan min-h-20 py-3" maxLength={500} />
            </Label>
          </div>
        </section>

        <fieldset>
          <legend className="mb-6 font-display text-3xl">Ödeme</legend>
          <div className="grid gap-3">
            <label className="flex cursor-pointer gap-4 border-2 border-antrasit bg-white p-5">
              <input type="radio" name="payment" value="havale" defaultChecked className="mt-1 size-5 shrink-0 accent-kahve" />
              <span>
                <span className="font-medium">Havale / EFT</span>
                <span className="mt-1 block leading-relaxed text-gri">Siparişten sonra hesap bilgilerimiz ve sipariş numaranız ekrana gelir. Havaleniz ulaşınca ürünleri hazırlarız.</span>
              </span>
            </label>
            <label className="flex gap-4 border border-antrasit/20 p-5 text-gri">
              <input type="radio" name="payment" value="kart" disabled className="mt-1 size-5 shrink-0" />
              <span>
                <span className="font-medium">Banka ya da kredi kartı</span>
                <span className="mt-1 block leading-relaxed">Çok yakında.</span>
              </span>
            </label>
          </div>
        </fieldset>
      </div>

      <div className="lg:sticky lg:top-32 lg:self-start">
        <h2 className="mb-5 font-display text-3xl">Sipariş özeti</h2>
        <ul className="mb-6 grid gap-3 border-b border-antrasit/15 pb-6">
          {rows.map(({ line, item }) => (
            <li key={`${line.id}-${line.option}`} className="flex justify-between gap-5">
              <span>
                {item!.name}
                <span className="block text-[0.9375rem] text-gri">{[line.option, `${line.qty} adet`].filter(Boolean).join(", ")}</span>
              </span>
              <span className="shrink-0">{formatPrice(item!.price * line.qty)}</span>
            </li>
          ))}
        </ul>
        <Totals {...totals} />
        <ul className="mt-6 grid gap-2 leading-relaxed">
          <li>Ödemeniz ulaştıktan sonra en geç {deliveryDays} gün içinde teslim edilir.</li>
          <li>Teslimden sonra 14 gün içinde neden göstermeden iade edebilirsiniz. İade kargosu bizden.</li>
          <li>Ambalajı açılmış, sağlık ve hijyen açısından iadeye uygun olmayan ürünlerde cayma hakkı yoktur.</li>
        </ul>
        <details className="mt-5 border-y border-antrasit/15">
          <summary className="py-4 font-medium">Ön bilgilendirme formunu okuyun</summary>
          <div className="max-h-96 overflow-y-auto pb-5">{preInfo}</div>
        </details>
        <label className="mt-5 flex cursor-pointer items-start gap-3 leading-relaxed">
          <input type="checkbox" name="accepted" className="mt-0.5 size-6 shrink-0 accent-kahve" aria-invalid={!!errors.accepted} />
          <span>
            Ön bilgilendirme formunu ve{" "}
            <a href="/mesafeli-satis-sozlesmesi" target="_blank" className="underline underline-offset-4">
              mesafeli satış sözleşmesini
            </a>{" "}
            okudum, onaylıyorum.
          </span>
        </label>
        {errors.accepted && (
          <p role="alert" className="hata mt-2">
            {errors.accepted}
          </p>
        )}
        {failure && (
          <p role="alert" className="mt-5 bg-[#a32020] px-4 py-3 text-white">
            {failure.error}
          </p>
        )}
        <button type="submit" disabled={state === "sending"} className="dugme mt-5 w-full disabled:opacity-60">
          {state === "sending" ? "Gönderiliyor…" : "Siparişi onayla ve ödemeye geç"}
        </button>
        <p className="mt-3 leading-relaxed text-gri">
          Siparişi onayladığınızda {formatPrice(totals.total)} ödeme yükümlülüğü altına girersiniz. Bilgilerinizi nasıl kullandığımız{" "}
          <a href="/gizlilik" target="_blank" className="underline underline-offset-4">
            gizlilik sayfasında
          </a>{" "}
          yazıyor.
        </p>
      </div>
    </form>
  );
}

function Label({ text, error, wide, children }: { text: string; error?: string; wide?: boolean; children: ReactNode }) {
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
