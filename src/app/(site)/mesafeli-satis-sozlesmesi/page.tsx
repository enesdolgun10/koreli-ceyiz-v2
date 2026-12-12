import type { Metadata } from "next";
import { PageHeading } from "@/components/page-heading";
import { Contract, LegalText, PreInfo } from "@/components/shop/contract";
import { getShop } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Mesafeli satış sözleşmesi",
  description: "Koreli Çeyiz'den online alışverişin ön bilgilendirme formu ve mesafeli satış sözleşmesi.",
  alternates: { canonical: "/mesafeli-satis-sozlesmesi" },
};

export default async function ContractPage() {
  const shop = await getShop();
  return (
    <>
      <PageHeading crumbs={[{ name: "Mesafeli satış sözleşmesi", href: "/mesafeli-satis-sozlesmesi" }]} title="Mesafeli satış sözleşmesi" />
      <div className="sayfa pb-24 lg:pb-36">
        <LegalText>
          <h2 className="mt-0!">Ön bilgilendirme formu</h2>
        </LegalText>
        <PreInfo seller={shop} />
        <Contract seller={shop} />
      </div>
    </>
  );
}
