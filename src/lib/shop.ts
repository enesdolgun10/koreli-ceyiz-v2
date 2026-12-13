/** Satış bilgileri: panelden girilir, settings tablosunda durur, siparişe de aynen kopyalanır. */
export type Seller = {
  title: string;
  taxOffice: string;
  taxNo: string;
  mersis: string;
  bank: string;
  iban: string;
  ibanOwner: string;
  shippingFee: number | null;
  freeOver: number | null;
  deliveryDays: number;
  carrier: string;
};

export type Shop = Seller & { open: boolean };

export const DEFAULT_DELIVERY_DAYS = 7;

const amount = (value: string | undefined) => (value && Number.isFinite(Number(value)) ? Number(value) : null);

export function parseSeller(values: Record<string, string | undefined>): Seller {
  return {
    title: values.company_title ?? "",
    taxOffice: values.tax_office ?? "",
    taxNo: values.tax_no ?? "",
    mersis: values.mersis_no ?? "",
    bank: values.bank_name ?? "",
    iban: values.iban ?? "",
    ibanOwner: values.iban_owner ?? "",
    shippingFee: amount(values.shipping_fee),
    freeOver: amount(values.shipping_free_over),
    deliveryDays: amount(values.delivery_days) ?? DEFAULT_DELIVERY_DAYS,
    carrier: values.carrier ?? "",
  };
}

/** Sipariş yalnızca panelden açıldıysa ve zorunlu bilgiler doluysa alınır. Veritabanı da aynı şartı arar. */
export function parseShop(values: Record<string, string | undefined>): Shop {
  const seller = parseSeller(values);
  return { ...seller, open: values.shop_open === "1" && !!seller.title && !!seller.iban && seller.shippingFee !== null };
}

const cents = (value: number) => Math.round(value * 100);

export function orderTotals(lines: { price: number; qty: number }[], shop: Pick<Seller, "shippingFee" | "freeOver">) {
  // Kuruşla toplanır: 0,1 + 0,2 sorunu veritabanındaki tutarla fark yaratmasın.
  const subtotal = lines.reduce((sum, line) => sum + cents(line.price) * line.qty, 0);
  const free = shop.freeOver !== null && subtotal >= cents(shop.freeOver);
  const shipping = free ? 0 : cents(shop.shippingFee ?? 0);
  return { subtotal: subtotal / 100, shipping: shipping / 100, total: (subtotal + shipping) / 100 };
}

export function isIban(value: string): boolean {
  const iban = value.replace(/\s/g, "").toUpperCase();
  if (!/^TR\d{24}$/.test(iban)) return false;
  const digits = (iban.slice(4) + iban.slice(0, 4)).replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  return [...digits].reduce((rest, digit) => (rest * 10 + Number(digit)) % 97, 0) === 1;
}

export const formatIban = (iban: string) => iban.replace(/(.{4})(?=.)/g, "$1 ");

export const ORDER_STATUS = {
  yeni: { label: "Ödeme bekleniyor", customer: "Siparişinizi aldık, havalenizi bekliyoruz." },
  odendi: { label: "Ödeme alındı", customer: "Ödemeniz ulaştı, siparişinizi hazırlıyoruz." },
  kargoda: { label: "Kargoda", customer: "Siparişiniz kargoda." },
  teslim: { label: "Teslim edildi", customer: "Siparişiniz teslim edildi. Güle güle kullanın." },
  iptal: { label: "İptal edildi", customer: "Bu sipariş iptal edildi." },
} as const;

export type OrderStatus = keyof typeof ORDER_STATUS;
export const orderStatuses = Object.keys(ORDER_STATUS) as OrderStatus[];

/** Kargo firmasının mesajı olduğu gibi yapıştırılabilir; içindeki ilk web adresi alınır. Numara yazıldıysa null döner. */
export function trackingLink(text: string | null): string | null {
  const found = /(?:https?:\/\/|www\.)[^\s<>"']+/i.exec(text ?? "")?.[0].replace(/[.,;:!?)\]]+$/, "");
  if (!found) return null;
  const url = /^www\./i.test(found) ? `https://${found}` : found;
  return URL.canParse(url) ? url : null;
}

export type OrderItem = { id: number; name: string; slug: string; image: string | null; option: string; price: number; qty: number; counted?: true };

export const CITIES =
  "Adana,Adıyaman,Afyonkarahisar,Ağrı,Aksaray,Amasya,Ankara,Antalya,Ardahan,Artvin,Aydın,Balıkesir,Bartın,Batman,Bayburt,Bilecik,Bingöl,Bitlis,Bolu,Burdur,Bursa,Çanakkale,Çankırı,Çorum,Denizli,Diyarbakır,Düzce,Edirne,Elazığ,Erzincan,Erzurum,Eskişehir,Gaziantep,Giresun,Gümüşhane,Hakkâri,Hatay,Iğdır,Isparta,İstanbul,İzmir,Kahramanmaraş,Karabük,Karaman,Kars,Kastamonu,Kayseri,Kırıkkale,Kırklareli,Kırşehir,Kilis,Kocaeli,Konya,Kütahya,Malatya,Manisa,Mardin,Mersin,Muğla,Muş,Nevşehir,Niğde,Ordu,Osmaniye,Rize,Sakarya,Samsun,Siirt,Sinop,Sivas,Şanlıurfa,Şırnak,Tekirdağ,Tokat,Trabzon,Tunceli,Uşak,Van,Yalova,Yozgat,Zonguldak".split(
    ",",
  );
