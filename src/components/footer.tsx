import Link from "next/link";
import { getCollections, getStoreHours } from "@/lib/catalog";
import { legalLinks, navLinks, site } from "@/lib/site";
import { whatsappLink } from "@/lib/whatsapp";

const link = "inline-block py-1.5 text-keten/80 decoration-dashed underline-offset-4 hover:text-keten hover:underline";

export async function Footer() {
  const [collections, hours] = await Promise.all([getCollections(), getStoreHours()]);
  return (
    <footer className="overflow-clip bg-antrasit text-keten">
      <div className="sayfa grid gap-12 pt-16 pb-12 text-[0.9375rem] sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1.2fr_1.5fr] lg:pt-24">
        <div>
          <h2 className="mb-4 font-display text-2xl">Koleksiyonlar</h2>
          <ul className="gap-x-8 sm:columns-2">
            {collections.map((c) => (
              <li key={c.id} className="break-inside-avoid">
                <Link href={`/kategori/${c.slug}`} className={link}>
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="mb-4 font-display text-2xl">Koreli Çeyiz</h2>
          <ul>
            {navLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={link}>
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/ceyiz-listesi" className={link}>
                Çeyiz listesi
              </Link>
            </li>
            <li>
              <a href={site.instagram} target="_blank" rel="noopener noreferrer" className={link}>
                Instagram
              </a>
            </li>
            <li>
              <a href={site.facebook} target="_blank" rel="noopener noreferrer" className={link}>
                Facebook
              </a>
            </li>
          </ul>
        </div>
        <div>
          <h2 className="mb-4 font-display text-2xl">Alışveriş</h2>
          <ul>
            {legalLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={link}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="mb-4 font-display text-2xl">Mağazaya buyurun</h2>
          <address className="text-keten/80 not-italic">
            <a href={site.maps} target="_blank" rel="noopener noreferrer" className={link}>
              {site.address.street}, {site.address.postalCode} {site.address.district} / {site.address.city}
            </a>
            <br />
            <a href={`tel:${site.phone.tel}`} className={link}>
              {site.phone.display}
            </a>
            <br />
            <a href={`mailto:${site.email}`} className={link}>
              {site.email}
            </a>
            <br />
            <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className={link}>
              WhatsApp&apos;tan yazın
            </a>
          </address>
          <p className="mt-3 text-keten/80">
            Hafta içi ve cumartesi {hours.weekdays}
            <br />
            {hours.sunday}
          </p>
          <p className="mt-3 text-keten/80">Türkiye&apos;nin her yerine kargo yapıyoruz.</p>
        </div>
      </div>
      <p
        className="dev-imza pointer-events-none pb-[0.06em] text-center font-display text-[17.2vw] leading-[1.18] tracking-tight whitespace-nowrap text-kahve select-none"
        aria-hidden="true"
      >
        Koreli Çeyiz
      </p>
      <div className="relative bg-antrasit">
        <div className="sayfa flex flex-wrap justify-between gap-x-8 gap-y-2 py-5 text-sm text-keten/70">
          <p>© Koreli Çeyiz. Tüm hakları saklıdır.</p>
          <a href="https://www.linkedin.com/in/enesdolgun10" target="_blank" rel="noopener noreferrer" className="hover:text-keten hover:underline">
            Tasarım ve yazılım: Enes Dolgun
          </a>
        </div>
      </div>
    </footer>
  );
}
