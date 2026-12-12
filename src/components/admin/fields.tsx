import type { ReactNode } from "react";

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <label className="grid content-start gap-1.5 font-medium">
      {label}
      {children}
      {hint && !error && <span className="text-sm font-normal text-gri">{hint}</span>}
      {error && (
        <span role="alert" className="hata">
          {error}
        </span>
      )}
    </label>
  );
}

export function Toggle({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="mt-0.5 size-6 shrink-0 accent-kahve" />
      <span>
        <span className="font-medium">{label}</span>
        <span className="block text-sm text-gri">{hint}</span>
      </span>
    </label>
  );
}

export function SaveBar({ pending, disabled, label, children }: { pending: boolean; disabled?: boolean; label: string; children?: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-20 -mx-4 flex flex-wrap items-center gap-3 border-t border-antrasit/10 bg-white px-4 py-4 sm:mx-0 sm:px-0">
      <button type="submit" disabled={pending || disabled} className="dugme min-w-44 disabled:opacity-60">
        {pending ? "Kaydediliyor…" : label}
      </button>
      {children}
    </div>
  );
}
