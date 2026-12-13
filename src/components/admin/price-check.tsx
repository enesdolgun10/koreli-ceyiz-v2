"use client";

import { useState } from "react";
import { updatePrice } from "@/lib/admin/actions";
import { parsePrice, priceInput } from "@/lib/price";
import { useRunAction } from "./toast";

/** Eskiyen fiyat listede açılmadan güncellenir. Fiyat aynı bırakılırsa "hâlâ doğru" demektir. */
export function PriceCheck({ id, name, price }: { id: number; name: string; price: number }) {
  const run = useRunAction();
  const [value, setValue] = useState(priceInput(price));
  const [pending, setPending] = useState(false);
  const same = parsePrice(value) === price;
  return (
    <form
      noValidate
      className="flex w-full flex-wrap items-center gap-2 pt-1 sm:pl-19"
      onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        await run(() => updatePrice(id, value));
        setPending(false);
      }}
    >
      <label className="flex items-center gap-2">
        <input className="alan w-28!" inputMode="decimal" enterKeyHint="done" aria-label={`${name} fiyatı`} value={value} onChange={(event) => setValue(event.target.value)} />
        TL
      </label>
      <button type="submit" disabled={pending} className={`dugme px-4! disabled:opacity-60 ${same ? "dugme-acik" : ""}`}>
        {pending ? "Kaydediliyor…" : same ? "Fiyat hâlâ doğru" : "Yeni fiyatı kaydet"}
      </button>
    </form>
  );
}
