export const site = {
  name: "Koreli Çeyiz",
  owner: "Mustafa Dolgun",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://www.koreliceyiz.com").replace(/\/$/, ""),
  description:
    "Balıkesir'de çeyiz mağazası, Türkiye'nin her yerine kargo. Hazır çeyiz setleri, nevresim takımı, yatak örtüsü ve havlu. Fiyatları inceleyin.",
  phone: { display: "(0266) 241 45 85", tel: "+902662414585" },
  whatsapp: "905426650749",
  email: "koreliceyiz@gmail.com",
  address: {
    street: "Hisariçi, Orhan Pınar Sk. 11 B",
    postalCode: "10010",
    district: "Merkez",
    city: "Balıkesir",
  },
  maps: "https://www.google.com/maps/search/?api=1&query=Koreli+%C3%87eyiz+Bal%C4%B1kesir",
  instagram: "https://www.instagram.com/koreliceyiz/",
  facebook: "https://www.facebook.com/people/Koreli-C%CC%A7eyiz-Balikesir/100063934604745/",
} as const;

export const navLinks = [
  { href: "/koleksiyonlar", label: "Koleksiyonlar" },
  { href: "/avantajli-urunler", label: "Avantajlı ürünler" },
  { href: "/magazamiz", label: "Mağazamız" },
  { href: "/hakkimizda", label: "Hakkımızda" },
  { href: "/iletisim", label: "İletişim" },
] as const;

export const legalLinks = [
  { href: "/teslimat-ve-iade", label: "Teslimat ve iade" },
  { href: "/mesafeli-satis-sozlesmesi", label: "Mesafeli satış sözleşmesi" },
  { href: "/gizlilik", label: "Gizlilik ve kişisel veriler" },
] as const;
