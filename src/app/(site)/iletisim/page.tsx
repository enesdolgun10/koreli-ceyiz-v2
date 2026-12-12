import type { Metadata } from "next";
import { PageHeading } from "@/components/page-heading";
import { getStoreHours } from "@/lib/catalog";
import { site } from "@/lib/site";
import { whatsappLink } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "İletişim",
  description: `Koreli Çeyiz'e WhatsApp'tan yazın, ${site.phone.display} numarasından arayın ya da Balıkesir'deki mağazamıza gelin.`,
  alternates: { canonical: "/iletisim" },
};

const row =
  "group grid items-baseline gap-x-10 gap-y-3 border-t border-antrasit/15 py-8 transition-[padding] duration-500 ease-kumas hover:pl-4 lg:grid-cols-[1fr_1.3fr_12rem] lg:py-11";
const big = "font-display text-[clamp(1.75rem,4vw,3.25rem)] leading-tight group-hover:text-kahve";

export default async function ContactPage() {
  const hours = await getStoreHours();
  return (
    <>
      <PageHeading crumbs={[{ name: "İletişim", href: "/iletisim" }]} title="Bize ulaşın" />
      <div className="sayfa pb-24 lg:pb-36">
        <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className={row}>
          <span className={big}>WhatsApp</span>
          <span className="max-w-md leading-relaxed text-gri">En hızlı yol. Beğendiğiniz ürünün fotoğrafını gönderin, fiyat ve ölçü bilgisini yazalım. Türkiye&apos;nin her yerine kargo yapıyoruz.</span>
          <span className="dikis justify-self-start font-medium">Mesaj yazın</span>
        </a>
        <a href={`tel:${site.phone.tel}`} className={row}>
          <span className={big}>Telefon</span>
          <span className="max-w-md leading-relaxed text-gri">
            Hafta içi ve cumartesi {hours.weekdays} arasında arayabilirsiniz. {hours.sunday}
          </span>
          <span className="dikis justify-self-start font-medium">{site.phone.display}</span>
        </a>
        <a href={`mailto:${site.email}`} className={row}>
          <span className={big}>E-posta</span>
          <span className="max-w-md leading-relaxed text-gri">Toplu sipariş, fatura ve acele olmayan sorularınız için.</span>
          <span className="dikis justify-self-start font-medium">{site.email}</span>
        </a>
        <a href={site.maps} target="_blank" rel="noopener noreferrer" className={row}>
          <span className={big}>Mağaza</span>
          <span className="max-w-md leading-relaxed text-gri">
            {site.address.street}, {site.address.postalCode} {site.address.district} / {site.address.city}
          </span>
          <span className="dikis justify-self-start font-medium">Haritada açın</span>
        </a>
      </div>
    </>
  );
}
