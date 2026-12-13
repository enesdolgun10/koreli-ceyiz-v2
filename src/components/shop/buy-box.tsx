"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { addToCart, useCart } from "@/lib/cart";
import { imageUrl } from "@/lib/images";
import { optionImage } from "@/lib/options";
import { useChoice } from "./product-choice";

/** Seçenek varsa seçtirir, satış açıksa sepete ekler. Seçilmeden eklenmez, nedeni yazar. */
export function BuyBox({ id, canBuy, stock }: { id: number; canBuy: boolean; stock: number | null }) {
  const { images, options, imageOptions, option, choose } = useChoice();
  const [missing, setMissing] = useState(false);
  const [added, setAdded] = useState(0);

  // Bütün renkleri aynı stoktan düşer.
  const inCart = useCart().reduce((sum, line) => sum + (line.id === id ? line.qty : 0), 0);
  const [full, setFull] = useState(false);

  const add = () => {
    if (options.length && !option) return setMissing(true);
    if (stock !== null && inCart >= stock) return setFull(true);
    addToCart({ id, option, qty: 1 });
    setAdded((count) => count + 1);
  };

  if (!canBuy && options.length === 0) return null;
  return (
    <div className="grid gap-3">
      {options.length === 1 && <p className="mb-3 font-medium">{options[0]}</p>}
      {options.length > 1 && (
        <fieldset className="mb-3" aria-describedby={missing ? "secenek-hata" : undefined}>
          <legend className="mb-3 font-medium">Hangisini istersiniz?</legend>
          <div className="flex flex-wrap items-start gap-2">
            {options.map((name) => {
              const image = optionImage(images, imageOptions, name);
              return (
                <label
                  key={name}
                  className={`cursor-pointer border border-antrasit/30 bg-white transition-colors hover:border-kahve has-checked:border-antrasit has-checked:bg-antrasit has-checked:text-keten has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-kahve ${image ? "w-22" : "px-4 py-2.5"}`}
                >
                  <input
                    type="radio"
                    name={`secenek-${id}`}
                    className="sr-only"
                    checked={option === name}
                    onChange={() => {
                      choose(name);
                      setMissing(false);
                      setAdded(0);
                    }}
                  />
                  {image && (
                    <span className="relative block aspect-3/4 bg-krem">
                      <Image src={imageUrl(image)} alt="" fill sizes="96px" className="object-cover" />
                    </span>
                  )}
                  <span className={image ? "block px-1.5 py-2 text-center text-[0.9375rem] leading-tight wrap-break-word" : ""}>{name}</span>
                </label>
              );
            })}
          </div>
          {missing && (
            <p id="secenek-hata" role="alert" className="hata mt-3">
              Sepete eklemek için önce birini seçin.
            </p>
          )}
        </fieldset>
      )}
      {canBuy && (
        <>
          <button type="button" className="dugme" onClick={add}>
            Sepete ekle
          </button>
          <div role="status">
            {full && stock !== null && inCart >= stock && <p className="mb-3 font-medium">Stokta {stock} adet var, hepsi sepetinizde.</p>}
            {added > 0 && (
              <p key={added} className="menu-satir flex flex-wrap items-center justify-between gap-x-6 gap-y-2 bg-krem px-4 py-3">
                {added === 1 ? "Sepetinize eklendi." : `Sepetinize ${added} adet eklendi.`}
                <Link href="/sepet" className="dikis font-medium">
                  Sepete git
                </Link>
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
