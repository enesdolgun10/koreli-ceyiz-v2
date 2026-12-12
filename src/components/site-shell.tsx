import type { ReactNode } from "react";
import { getShop } from "@/lib/catalog";
import { Footer } from "./footer";
import { Header } from "./header";

export async function SiteShell({ children }: { children: ReactNode }) {
  const { open } = await getShop();
  return (
    <>
      <a
        href="#icerik"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-antrasit focus:px-5 focus:py-3 focus:text-keten"
      >
        İçeriğe geç
      </a>
      <Header shopOpen={open} />
      <main id="icerik">{children}</main>
      <Footer />
    </>
  );
}
