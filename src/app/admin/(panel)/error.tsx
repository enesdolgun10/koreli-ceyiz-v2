"use client";

export default function AdminError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert">
      <h1 className="font-display text-3xl">Sayfa yüklenemedi</h1>
      <p className="mt-3 text-gri">Veritabanına ulaşılamadı. Biraz bekleyip tekrar deneyin. {error.message}</p>
      <button type="button" onClick={reset} className="dugme mt-6">
        Tekrar dene
      </button>
    </div>
  );
}
