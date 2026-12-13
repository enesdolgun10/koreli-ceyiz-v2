"use client";

import { useState, type FormEvent } from "react";
import { AddressFields } from "@/components/shop/address-fields";
import { saveAddress, type SaveResult } from "@/lib/account/actions";
import type { Address } from "@/lib/account/schema";

export function AddressForm({ initial }: { initial: Address | null }) {
  const [result, setResult] = useState<SaveResult | null>(null);
  const [pending, setPending] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const get = (key: string) => String(data.get(key) ?? "");
    setPending(true);
    try {
      setResult(await saveAddress({ name: get("name"), phone: get("phone"), city: get("city"), district: get("district"), address: get("address") }));
    } catch (error) {
      console.error(error);
      setResult({ ok: false, message: "Bağlantı koptu, adres kaydedilmemiş olabilir. Tekrar deneyin." });
    }
    setPending(false);
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-5 sm:grid-cols-2">
      <AddressFields errors={result?.fields ?? {}} initial={initial} />
      {result && (
        <p role={result.ok ? "status" : "alert"} className={`sm:col-span-2 ${result.ok ? "font-medium" : "hata"}`}>
          {result.message}
        </p>
      )}
      <button type="submit" disabled={pending} className="dugme disabled:opacity-60 sm:col-span-2 sm:justify-self-start">
        {pending ? "Kaydediliyor…" : "Adresi kaydet"}
      </button>
    </form>
  );
}
