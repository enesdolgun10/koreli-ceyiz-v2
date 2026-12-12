import Link from "next/link";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { ToastProvider } from "@/components/admin/toast";
import { signOut } from "@/lib/admin/actions";

export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <ToastProvider>
      <header className="sticky top-0 z-30 border-b border-antrasit/10 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 px-4 sm:px-6">
          <Link href="/admin" className="py-3 font-display text-xl">
            Koreli Çeyiz
          </Link>
          <div className="order-3 w-full sm:order-none sm:w-auto sm:flex-1">
            <Suspense fallback={<div className="h-12" />}>
              <AdminNav />
            </Suspense>
          </div>
          <div className="ml-auto flex items-center gap-5 text-[0.9375rem]">
            <a href="/" target="_blank" className="py-3 hover:underline">
              Siteyi aç
            </a>
            <form action={signOut}>
              <button type="submit" className="py-3 hover:underline">
                Çıkış
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pt-8 pb-32 sm:px-6">
        <Suspense fallback={<p className="text-gri">Yükleniyor…</p>}>{children}</Suspense>
      </main>
    </ToastProvider>
  );
}
