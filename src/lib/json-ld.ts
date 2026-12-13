import type { StoreHours } from "./catalog";
import { fullName } from "./brand";
import { imageUrl } from "./images";
import { site } from "./site";
import type { Product } from "./supabase/database.types";

const STORE_ID = `${site.url}/#magaza`;

export function storeJsonLd(hours: StoreHours) {
  const match = /^(\d{1,2}[:.]\d{2})\s*[-–]\s*(\d{1,2}[:.]\d{2})$/.exec(hours.weekdays.trim());
  return {
    "@context": "https://schema.org",
    "@type": "HomeGoodsStore",
    "@id": STORE_ID,
    name: site.name,
    description: site.description,
    url: site.url,
    image: `${site.url}/opengraph-image.jpg`,
    logo: `${site.url}/icon.png`,
    telephone: site.phone.tel,
    email: site.email,
    priceRange: "₺₺",
    currenciesAccepted: "TRY",
    address: {
      "@type": "PostalAddress",
      streetAddress: site.address.street,
      postalCode: site.address.postalCode,
      addressLocality: site.address.district,
      addressRegion: site.address.city,
      addressCountry: "TR",
    },
    areaServed: { "@type": "Country", name: "Türkiye" },
    hasMap: site.maps,
    sameAs: [site.instagram, site.facebook],
    ...(match && {
      openingHoursSpecification: {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
        opens: match[1].replace(".", ":").padStart(5, "0"),
        closes: match[2].replace(".", ":").padStart(5, "0"),
      },
    }),
  };
}

/** Google'ın sonuçlarda site adını doğru göstermesi için. */
export function websiteJsonLd() {
  return { "@context": "https://schema.org", "@type": "WebSite", name: site.name, url: site.url, inLanguage: "tr", publisher: { "@id": STORE_ID } };
}

export function productJsonLd(product: Product, categoryName: string) {
  const url = `${site.url}/urun/${product.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: fullName(product),
    ...(product.brand && { brand: { "@type": "Brand", name: product.brand } }),
    description: product.description ?? `${fullName(product)}, ${categoryName}`,
    image: product.images.map(imageUrl),
    sku: String(product.id),
    category: categoryName,
    url,
    offers: {
      "@type": "Offer",
      url,
      price: product.price.toFixed(2),
      priceCurrency: "TRY",
      availability: `https://schema.org/${product.in_stock ? "InStock" : "OutOfStock"}`,
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@id": STORE_ID },
    },
  };
}

export function breadcrumbJsonLd(items: { name: string; href: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${site.url}${item.href === "/" ? "" : item.href}`,
    })),
  };
}
