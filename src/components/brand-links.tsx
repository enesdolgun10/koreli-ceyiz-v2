import Link from "next/link";
import type { BrandLink } from "@/lib/brand";

export function BrandLinks({ brands }: { brands: BrandLink[] }) {
  return (
    <ul className="flex flex-wrap gap-x-8 gap-y-2">
      {brands.map(({ name, slug }) => (
        <li key={slug}>
          <Link href={`/marka/${slug}`} className="inline-block py-1.5 font-display text-2xl text-kahve-koyu underline-offset-6 hover:underline">
            {name}
          </Link>
        </li>
      ))}
    </ul>
  );
}
