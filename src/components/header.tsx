"use client";

import Link from "next/link";
import { Heart, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { useRef, type CSSProperties, type MouseEvent } from "react";
import { useCart } from "@/lib/cart";
import { useFavorites } from "@/lib/favorites";
import { navLinks, site } from "@/lib/site";
import { whatsappLink } from "@/lib/whatsapp";
import { Brand } from "./brand";
import { SearchDialog } from "./search-dialog";

const badge =
  "kalp-dolu absolute top-0.5 right-0 grid h-[1.125rem] min-w-[1.125rem] place-items-center rounded-full bg-kahve px-1 text-[0.6875rem] font-semibold text-white";
const iconButton = "grid size-11 place-items-center transition-colors hover:text-kahve";

export function Header({ shopOpen }: { shopOpen: boolean }) {
  const favorites = useFavorites();
  const inCart = useCart().reduce((sum, line) => sum + line.qty, 0);
  const menu = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLDialogElement>(null);

  const closeOnLink = (event: MouseEvent<HTMLDialogElement>) => {
    const target = event.target as HTMLElement;
    if (target === event.currentTarget || target.closest("a")) event.currentTarget.close();
  };

  return (
    <>
      <header className="ust-cubuk sticky top-0 z-40 h-(--header)" style={{ viewTransitionName: "ust-cubuk" }}>
        <div className="sayfa flex h-full items-center justify-between gap-4">
          <Brand />
          <nav aria-label="Ana menü" className="hidden lg:block">
            <ul className="flex items-center gap-5 text-sm whitespace-nowrap xl:gap-8 xl:text-[0.9375rem]">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="py-3 decoration-kahve decoration-dashed underline-offset-8 hover:underline">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="-mr-2.5 flex items-center">
            <button type="button" className={iconButton} aria-label="Ürün ara" onClick={() => search.current?.showModal()}>
              <Search size={21} strokeWidth={1.6} />
            </button>
            <Link
              href="/favoriler"
              className={`${iconButton} relative`}
              aria-label={favorites.length ? `Favoriler, ${favorites.length} ürün` : "Favoriler"}
            >
              <Heart size={21} strokeWidth={1.6} />
              {favorites.length > 0 && (
                <span key={favorites.length} className={badge}>
                  {favorites.length}
                </span>
              )}
            </Link>
            {shopOpen && (
              <Link href="/hesabim" prefetch={false} className="hidden size-11 place-items-center transition-colors hover:text-kahve min-[440px]:grid" aria-label="Hesabım">
                <User size={21} strokeWidth={1.6} />
              </Link>
            )}
            {shopOpen && (
              <Link href="/sepet" className={`${iconButton} relative`} aria-label={inCart ? `Sepet, ${inCart} ürün` : "Sepet"}>
                <ShoppingBag size={21} strokeWidth={1.6} />
                {inCart > 0 && (
                  <span key={inCart} className={badge}>
                    {inCart}
                  </span>
                )}
              </Link>
            )}
            <button type="button" className={`${iconButton} lg:hidden`} aria-label="Menüyü aç" onClick={() => menu.current?.showModal()}>
              <Menu size={23} strokeWidth={1.6} />
            </button>
          </div>
        </div>
      </header>

      <dialog ref={menu} className="ortu h-dvh" aria-label="Menü" onClick={closeOnLink}>
        <div className="sayfa flex h-full flex-col overflow-y-auto pb-8">
          <div className="flex h-(--header) shrink-0 items-center justify-between">
            <Brand />
            <button type="button" className={`${iconButton} -mr-2.5`} aria-label="Menüyü kapat" onClick={() => menu.current?.close()}>
              <X size={24} strokeWidth={1.6} />
            </button>
          </div>
          <ul className="my-auto py-8">
            {/* Dar telefonda hesap simgesi üst çubuğa sığmaz, buradan açılır. */}
            {[...navLinks, ...(shopOpen ? [{ href: "/hesabim", label: "Hesabım" }] : [])].map((link, i) => (
              <li key={link.href} className="overflow-clip">
                <Link
                  href={link.href}
                  prefetch={link.href === "/hesabim" ? false : undefined}
                  className="menu-satir block py-2.5 font-display text-[clamp(2.25rem,10vw,3.5rem)] leading-tight"
                  style={{ "--i": i } as CSSProperties}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="grid gap-3 sm:grid-cols-2">
            <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="dugme dugme-whatsapp">
              WhatsApp&apos;tan yazın
            </a>
            <a href={`tel:${site.phone.tel}`} className="dugme dugme-acik">
              {site.phone.display}
            </a>
          </div>
        </div>
      </dialog>

      <SearchDialog ref={search} onClick={closeOnLink} />
    </>
  );
}
