import Image from "next/image";
import Link from "next/link";
import logo from "@/assets/logo.webp";
import { site } from "@/lib/site";

export function Brand({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`flex items-center gap-2 min-[390px]:gap-2.5 ${className}`} aria-label={`${site.name}, ana sayfa`}>
      <Image src={logo} alt="" className="size-10 min-[390px]:size-12 sm:size-14" sizes="96px" loading="eager" />
      <span className="font-display text-[1.1875rem] min-[390px]:text-[1.375rem] leading-none whitespace-nowrap sm:text-[1.625rem]">
        {site.name}
        <span className="mt-1.5 block font-sans text-[0.6875rem] text-gri">{site.owner}</span>
      </span>
    </Link>
  );
}
