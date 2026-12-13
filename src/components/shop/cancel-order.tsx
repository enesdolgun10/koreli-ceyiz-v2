"use client";

import { useRef, useState, useTransition } from "react";
import { cancelOrder } from "@/lib/order-actions";

export function CancelOrder({ token }: { token: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return (
    <>
      <button type="button" className="min-h-13 text-[#a32020] underline underline-offset-4" onClick={() => dialog.current?.showModal()}>
        Siparişi iptal et
      </button>
      <dialog ref={dialog} className="m-auto w-[min(92vw,28rem)] bg-white p-6 backdrop:bg-antrasit/50" aria-label="Siparişi iptal et">
        <p className="font-display text-2xl">Siparişiniz iptal edilsin mi?</p>
        <p className="mt-3 leading-relaxed text-gri">İptal geri alınamaz, isterseniz yeniden sipariş verebilirsiniz. Havaleyi yaptıysanız iptalden sonra WhatsApp&apos;tan yazın, paranızı iade edelim.</p>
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
            onClick={() => start(async () => setError((await cancelOrder(token)) ?? ""))}
          >
            {pending ? "İptal ediliyor…" : "İptal et"}
          </button>
        </div>
      </dialog>
    </>
  );
}
