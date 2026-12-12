"use client";

import { useState } from "react";

export function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState<boolean | null>(null);
  return (
    <button
      type="button"
      className="min-h-11 shrink-0 font-medium underline decoration-dashed underline-offset-4"
      aria-label={`${label} kopyala`}
      onClick={() => navigator.clipboard.writeText(value).then(() => setCopied(true), () => setCopied(false))}
    >
      <span role="status">{copied === null ? "Kopyala" : copied ? "Kopyalandı" : "Elle kopyalayın"}</span>
    </button>
  );
}
