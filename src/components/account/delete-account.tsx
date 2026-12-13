"use client";

import { useRef, useState, useTransition } from "react";
import { deleteAccount } from "@/lib/account/actions";

export function DeleteAccount() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return (
    <>
      <button type="button" className="min-h-11 text-[#a32020] underline underline-offset-4" onClick={() => dialog.current?.showModal()}>
        Hesabımı sil
      </button>
      <dialog ref={dialog} className="m-auto w-[min(92vw,28rem)] bg-white p-6 backdrop:bg-antrasit/50" aria-label="Hesabı sil">
        <p className="font-display text-2xl">Hesabınız silinsin mi?</p>
        <p className="mt-3 leading-relaxed text-gri">
          Girişiniz ve kayıtlı adresiniz kalıcı olarak silinir, geri alınamaz. Verdiğiniz siparişlerin kaydını yasal süre boyunca saklamak zorundayız, devam eden siparişiniz etkilenmez.
        </p>
        {error && (
          <p role="alert" className="hata mt-4">
            {error}
          </p>
        )}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button type="button" className="dugme dugme-acik" onClick={() => dialog.current?.close()}>
            Vazgeç
          </button>
          <button
            type="button"
            disabled={pending}
            className="min-h-13 bg-[#a32020] font-medium text-white hover:bg-[#861818] disabled:opacity-60"
            onClick={() => start(async () => setError((await deleteAccount()) ?? ""))}
          >
            {pending ? "Siliniyor…" : "Hesabı sil"}
          </button>
        </div>
      </dialog>
    </>
  );
}
