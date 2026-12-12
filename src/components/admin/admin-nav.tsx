"use client";

import Link from "next/link";
import { useSelectedLayoutSegments } from "next/navigation";

const links = [
  { href: "/admin", label: "Ürünler", segments: ["", "urun"] },
  { href: "/admin/kategoriler", label: "Kategoriler", segments: ["kategoriler", "kategori"] },
  { href: "/admin/ayarlar", label: "Ayarlar", segments: ["ayarlar"] },
];

export function AdminNav() {
  const current = useSelectedLayoutSegments()[0] ?? "";
  return (
    <nav aria-label="Yönetim menüsü">
      <ul className="flex gap-6 text-[0.9375rem]">
        {links.map((link) => {
          const active = link.segments.includes(current);
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`block border-b-2 py-3 ${active ? "border-kahve font-semibold" : "border-transparent text-gri hover:text-antrasit"}`}
              >
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
