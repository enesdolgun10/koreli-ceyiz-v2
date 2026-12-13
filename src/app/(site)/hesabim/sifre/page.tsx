import type { Metadata } from "next";
import { Suspense } from "react";
import { CodeForm } from "@/components/account/auth-forms";
import { PageHeading } from "@/components/page-heading";

export const metadata: Metadata = { title: "Şifrenizi yenileyin", robots: { index: false }, alternates: { canonical: "/hesabim/sifre" } };

type Props = PageProps<"/hesabim/sifre">;

export default function PasswordPage({ searchParams }: Props) {
  return (
    <>
      <PageHeading crumbs={[{ name: "Hesabım", href: "/hesabim" }, { name: "Şifrenizi yenileyin", href: "/hesabim/sifre" }]} title="Şifrenizi yenileyin" />
      <div className="sayfa min-h-[40svh] pb-24 lg:pb-36">
        <Suspense fallback={<p className="text-gri">Yükleniyor…</p>}>
          <Form searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function Form({ searchParams }: Pick<Props, "searchParams">) {
  return <CodeForm mode="sifre" from={(await searchParams).sonra === "siparis" ? "siparis" : undefined} />;
}
