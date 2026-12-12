"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import type { ActionResult } from "@/lib/admin/actions";

type Toast = { id: number; kind: "ok" | "warning" | "error"; text: string };
type Notify = (kind: Toast["kind"], text: string) => void;

const ToastContext = createContext<Notify>(() => {});

const styles = {
  ok: "bg-[#14764c] text-white",
  warning: "bg-[#8a5a00] text-white",
  error: "bg-[#a32020] text-white",
};

/** Başarı bildirimi kendiliğinden kapanır; uyarı ve hata, okunup kapatılana kadar kalır. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);
  const close = (id: number) => setToasts((list) => list.filter((toast) => toast.id !== id));
  const notify = useCallback<Notify>((kind, text) => {
    const id = nextId.current++;
    // Başarılı işlem, önceki denemenin hata bildirimini ekrandan kaldırır.
    setToasts((list) => (kind === "ok" ? [{ id, kind, text }] : [...list.slice(-2), { id, kind, text }]));
    if (kind === "ok") setTimeout(() => close(id), 5000);
  }, []);

  return (
    <ToastContext value={notify}>
      {children}
      <div className="pointer-events-none fixed inset-x-4 bottom-4 z-50 grid justify-items-center gap-2" aria-live="polite">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role={toast.kind === "error" ? "alert" : "status"}
            className={`pointer-events-auto flex w-full max-w-lg items-start gap-3 px-4 py-3 shadow-lg ${styles[toast.kind]}`}
          >
            <p className="flex-1 py-1">{toast.text}</p>
            <button type="button" aria-label="Bildirimi kapat" className="grid size-9 place-items-center" onClick={() => close(toast.id)}>
              <X size={18} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext>
  );
}

export const useNotify = () => useContext(ToastContext);

/** Sonucu her durumda bildirir; bağlantı kopsa bile hata sessiz kalmaz. */
export function useRunAction() {
  const notify = useNotify();
  return useCallback(
    async (action: () => Promise<ActionResult>): Promise<ActionResult> => {
      let result: ActionResult;
      try {
        result = await action();
      } catch (error) {
        console.error(error);
        result = { ok: false, error: "Sunucuya ulaşılamadı, işlem tamamlanmadı. İnternet bağlantınızı kontrol edip tekrar deneyin." };
      }
      if (result.ok) {
        notify("ok", result.message);
        if (result.warning) notify("warning", result.warning);
      } else {
        notify("error", result.error);
      }
      return result;
    },
    [notify],
  );
}
