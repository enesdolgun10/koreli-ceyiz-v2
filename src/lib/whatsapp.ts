import { site } from "./site";

export function whatsappLink(message = "Merhaba, sitenizden ulaşıyorum. Bilgi alabilir miyim?"): string {
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}`;
}

export function productInquiryLink(product: { name: string; slug: string }, option = ""): string {
  return whatsappLink(
    `Merhaba, sitenizdeki "${product.name}" modeli hakkında bilgi almak istiyorum.\n\n${option && `Seçenek: ${option}\n`}Ürün: ${site.url}/urun/${product.slug}`,
  );
}
