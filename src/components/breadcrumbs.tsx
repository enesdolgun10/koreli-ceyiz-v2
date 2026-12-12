import Link from "next/link";
import { breadcrumbJsonLd } from "@/lib/json-ld";
import { JsonLd } from "./json-ld";

export type Crumb = { name: string; href: string };

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const all = [{ name: "Ana sayfa", href: "/" }, ...items];
  return (
    <nav aria-label="Sayfa yolu" className="text-sm text-gri">
      <JsonLd data={breadcrumbJsonLd(all)} />
      <ol className="flex flex-wrap gap-x-2 gap-y-1">
        {all.map((item, i) => (
          <li key={item.href} className="flex gap-2">
            {i > 0 && <span aria-hidden="true">/</span>}
            {i === all.length - 1 ? (
              <span aria-current="page" className="text-antrasit">
                {item.name}
              </span>
            ) : (
              <Link href={item.href} className="hover:text-kahve-koyu hover:underline">
                {item.name}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
