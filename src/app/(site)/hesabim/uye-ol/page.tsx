import type { Metadata } from "next";
import { Suspense } from "react";
import { CodeForm } from "@/components/account/auth-forms";
import { PageHeading } from "@/components/page-heading";

export const metadata: Metadata = { title: "Hesap açın", robots: { index: false }, alternates: { canonical: "/hesabim/uye-ol" } };

type Props = PageProps<"/hesabim/uye-ol">;

export default function SignUpPage({ searchParams }: Props) {
  return (
    <>
      <PageHeading crumbs={[{ name: "Hesabım", href: "/hesabim" }, { name: "Hesap açın", href: "/hesabim/uye-ol" }]} title="Hesap açın" />
      <div className="sayfa min-h-[40svh] pb-24 lg:pb-36">
        <Suspense fallback={<p className="text-gri">Yükleniyor…</p>}>
          <Form searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function Form({ searchParams }: Pick<Props, "searchParams">) {
  return <CodeForm mode="uyelik" from={(await searchParams).sonra === "siparis" ? "siparis" : undefined} />;
}
