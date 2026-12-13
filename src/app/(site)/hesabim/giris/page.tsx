import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInForm } from "@/components/account/auth-forms";
import { PageHeading } from "@/components/page-heading";

export const metadata: Metadata = { title: "Giriş yapın", robots: { index: false }, alternates: { canonical: "/hesabim/giris" } };

type Props = PageProps<"/hesabim/giris">;

export default function SignInPage({ searchParams }: Props) {
  return (
    <>
      <PageHeading crumbs={[{ name: "Hesabım", href: "/hesabim" }, { name: "Giriş yapın", href: "/hesabim/giris" }]} title="Giriş yapın" />
      <div className="sayfa min-h-[40svh] pb-24 lg:pb-36">
        <Suspense fallback={<p className="text-gri">Yükleniyor…</p>}>
          <Form searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function Form({ searchParams }: Pick<Props, "searchParams">) {
  return <SignInForm from={(await searchParams).sonra === "siparis" ? "siparis" : undefined} />;
}
