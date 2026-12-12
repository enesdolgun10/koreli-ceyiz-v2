"use client";

import { useEffect } from "react";
import { site } from "@/lib/site";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="sayfa flex min-h-[70svh] flex-col justify-center py-20">
      <h1 className="baslik max-w-[14ch]">Sayfa açılamadı</h1>
      <p className="mt-6 max-w-md text-[1.0625rem] leading-relaxed text-gri">Bağlantıda bir sorun oldu. Tekrar deneyin, olmazsa {site.phone.display} numarasından bize ulaşın.</p>
      <button type="button" onClick={reset} className="dugme mt-9 self-start">
        Tekrar dene
      </button>
    </div>
  );
}
