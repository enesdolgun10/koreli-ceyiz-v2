import type { ReactNode } from "react";
import { Breadcrumbs, type Crumb } from "./breadcrumbs";

export function PageHeading({ crumbs, title, children }: { crumbs: Crumb[]; title: string; children?: ReactNode }) {
  return (
    <div className="sayfa pt-6 pb-12 lg:pt-10 lg:pb-20">
      <Breadcrumbs items={crumbs} />
      <h1 className="baslik mt-8 max-w-[18ch] lg:mt-14">
        <span className="satir">
          <span>{title}</span>
        </span>
      </h1>
      {children && <div className="mt-6 max-w-xl text-[1.0625rem] leading-relaxed text-gri">{children}</div>}
    </div>
  );
}
