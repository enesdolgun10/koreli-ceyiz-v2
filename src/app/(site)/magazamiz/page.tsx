import type { Metadata } from "next";
import Image from "next/image";
import facadePhoto from "@/assets/magaza-cephe.webp";
import rugPhoto from "@/assets/magaza-hali.webp";
import shelfPhoto from "@/assets/magaza-raf.webp";
import signPhoto from "@/assets/magaza-tabela.webp";
import { JsonLd } from "@/components/json-ld";
import { PageHeading } from "@/components/page-heading";
import { getStoreHours } from "@/lib/catalog";
import { storeJsonLd } from "@/lib/json-ld";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Mağazamız: adres, yol tarifi ve çalışma saatleri",
  description: `Koreli Çeyiz mağazası ${site.address.street}, ${site.address.district} / ${site.address.city} adresinde. Çalışma saatleri, telefon ve yol tarifi.`,
  alternates: { canonical: "/magazamiz" },
};

export default async function StorePage() {
  const hours = await getStoreHours();
  return (
    <>
      <JsonLd data={storeJsonLd(hours)} />
      <PageHeading crumbs={[{ name: "Mağazamız", href: "/magazamiz" }]} title="Balıkesir mağazamız" />
      <div className="relative aspect-15/8 overflow-clip lg:aspect-auto lg:h-[min(70svh,44rem)] bg-krem">
        <Image src={signPhoto} alt="Koreli Çeyiz mağazasının tabelası" fill sizes="100vw" className="kayan-foto object-cover" placeholder="blur" loading="eager" />
      </div>
      <div className="sayfa grid gap-14 py-16 lg:grid-cols-2 lg:gap-24 lg:py-28">
        <div>
          <h2 className="font-display text-3xl leading-tight lg:text-4xl">Dokunarak seçin</h2>
          <div className="mt-6 max-w-[60ch] space-y-5 text-[1.0625rem] leading-relaxed text-gri">
            <p>Kumaşın yumuşaklığını en iyi eliniz anlar. Balıkesir merkezdeki çarşı mağazamız üç katlı; yatak örtüleri, bornoz setleri ve uyku setleri ikinci katta.</p>
            <p>Gelin seti, yatak örtüsü ya da nevresim seçerken yatağınızın ölçüsüne uyan modelleri birlikte buluruz. Bir kahve eşliğinde çeyiz listenizi de planlarız.</p>
          </div>
        </div>
        <dl className="grid content-start gap-8 text-[1.0625rem]">
          <div>
            <dt className="text-gri">Adres</dt>
            <dd className="mt-1 font-medium">
              {site.address.street}
              <br />
              {site.address.postalCode} {site.address.district} / {site.address.city}
            </dd>
          </div>
          <div>
            <dt className="text-gri">Hafta içi ve cumartesi</dt>
            <dd className="mt-1 font-medium">{hours.weekdays}</dd>
            <dd className="mt-1 text-gri">{hours.sunday}</dd>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={site.maps} target="_blank" rel="noopener noreferrer" className="dugme">
              Yol tarifi al
            </a>
            <a href={`tel:${site.phone.tel}`} className="dugme dugme-acik">
              {site.phone.display}
            </a>
          </div>
        </dl>
      </div>
      <div className="sayfa grid gap-4 pb-20 md:grid-cols-2 lg:gap-6 lg:pb-32">
        <div className="relative aspect-3/4 overflow-clip bg-krem md:row-span-2 md:aspect-auto">
          <Image src={facadePhoto} alt="Mağazanın köşe cephesi ve vitrinleri" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" placeholder="blur" />
        </div>
        <Image src={shelfPhoto} alt="Vitrinde nevresim takımları, havlu seti ve bornoz" sizes="(min-width: 768px) 50vw, 100vw" className="aspect-4/3 w-full object-cover" placeholder="blur" />
        <Image src={rugPhoto} alt="Vitrinde rulo halinde dizilmiş halılar" sizes="(min-width: 768px) 50vw, 100vw" className="aspect-2/1 w-full object-cover" placeholder="blur" />
      </div>
    </>
  );
}
