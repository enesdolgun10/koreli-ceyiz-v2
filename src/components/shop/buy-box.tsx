"use client";

import Link from "next/link";
import { useState } from "react";
import { addToCart } from "@/lib/cart";

/** Seçenek varsa seçtirir, sepete ekler. Seçilmeden eklenmez, nedeni yazar. */
export function BuyBox({ id, options }: { id: number; options: string[] }) {
  const [option, setOption] = useState("");
  const [missing, setMissing] = useState(false);
  const [added, setAdded] = useState(0);

  const add = () => {
    if (options.length && !option) return setMissing(true);
    addToCart({ id, option, qty: 1 });
    setAdded((count) => count + 1);
  };

  return (
    <div className="grid gap-3">
      {options.length > 0 && (
        <fieldset className="mb-3" aria-describedby={missing ? "secenek-hata" : undefined}>
          <legend className="mb-3 font-medium">Hangisini istersiniz?</legend>
          <div className="flex flex-wrap gap-2">
            {options.map((name) => (
              <label
                key={name}
                className="cursor-pointer border border-antrasit/30 bg-white px-4 py-2.5 transition-colors hover:border-kahve has-checked:border-antrasit has-checked:bg-antrasit has-checked:text-keten has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-kahve"
              >
                <input
                  type="radio"
                  name={`secenek-${id}`}
                  className="sr-only"
                  checked={option === name}
                  onChange={() => {
                    setOption(name);
                    setMissing(false);
                    setAdded(0);
                  }}
                />
                {name}
              </label>
            ))}
          </div>
          {missing && (
            <p id="secenek-hata" role="alert" className="hata mt-3">
              Sepete eklemek için önce birini seçin.
            </p>
          )}
        </fieldset>
      )}
      <button type="button" className="dugme" onClick={add}>
        Sepete ekle
      </button>
      <div role="status">
        {added > 0 && (
          <p key={added} className="menu-satir flex flex-wrap items-center justify-between gap-x-6 gap-y-2 bg-krem px-4 py-3">
            {added === 1 ? "Sepetinize eklendi." : `Sepetinize ${added} adet eklendi.`}
            <Link href="/sepet" className="dikis font-medium">
              Sepete git
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
