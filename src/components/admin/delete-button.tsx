"use client";

import { useRef, useState } from "react";
import type { ActionResult } from "@/lib/admin/actions";
import { useRunAction } from "./toast";

export function DeleteButton({ name, what, onDelete, onDone }: { name: string; what: string; onDelete: () => Promise<ActionResult>; onDone?: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(false);
  const run = useRunAction();
  return (
    <>
      <button type="button" className="min-h-11 px-2 text-[#a32020] hover:underline" onClick={() => dialog.current?.showModal()} aria-label={`${name} sil`}>
        Sil
      </button>
      <dialog ref={dialog} className="m-auto w-[min(92vw,26rem)] bg-white p-6 text-left backdrop:bg-antrasit/50" aria-label={`${what} sil`}>
        <p className="font-display text-2xl">“{name}” silinsin mi?</p>
        <p className="mt-3 text-gri">{what} ve fotoğrafları kalıcı olarak silinir, geri alınamaz. Sadece siteden kaldırmak için gizleyebilirsiniz.</p>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button type="button" className="dugme dugme-acik" onClick={() => dialog.current?.close()}>
            Vazgeç
          </button>
          <button
            type="button"
            disabled={pending}
            className="min-h-13 bg-[#a32020] font-medium text-white hover:bg-[#861818] disabled:opacity-60"
            onClick={async () => {
              setPending(true);
              const result = await run(onDelete);
              setPending(false);
              dialog.current?.close();
              if (result.ok) onDone?.();
            }}
          >
            {pending ? "Siliniyor…" : "Sil"}
          </button>
        </div>
      </dialog>
    </>
  );
}
