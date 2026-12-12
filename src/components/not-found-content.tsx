import Link from "next/link";

export function NotFoundContent() {
  return (
    <div className="sayfa flex min-h-[70svh] flex-col justify-center py-20">
      <h1 className="baslik max-w-[14ch]">Bu sayfa sandıkta yok</h1>
      <p className="mt-6 max-w-md text-[1.0625rem] leading-relaxed text-gri">Ürün satılmış ya da adres değişmiş olabilir. Koleksiyonlardan devam edebilirsiniz.</p>
      <div className="mt-9 flex flex-wrap gap-3">
        <Link href="/koleksiyonlar" className="dugme">
          Koleksiyonları gör
        </Link>
        <Link href="/" className="dugme dugme-acik">
          Ana sayfaya dön
        </Link>
      </div>
    </div>
  );
}
