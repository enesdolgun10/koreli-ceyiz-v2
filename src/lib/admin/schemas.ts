import { z } from "zod";
import { withoutBrand } from "@/lib/brand";
import { colorName, mergeOptions, sameOption, splitOptions } from "@/lib/options";
import { parsePrice } from "@/lib/price";
import { DEFAULT_DELIVERY_DAYS, isIban, orderStatuses } from "@/lib/shop";
import { slugify } from "@/lib/slug";
import { tidyBrand, tidyName, tidyText } from "@/lib/tidy";

const imageRef = z.string().regex(/^(urun|kategori)\/[A-Za-z0-9_-]+\.(webp|jpg)$/, "Geçersiz görsel");

const MAX_PRICE = 99_999_999;

export const priceSchema = z.string().transform((value, ctx) => {
  const parsed = parsePrice(value);
  if (parsed === null || parsed <= 0 || parsed > MAX_PRICE) {
    ctx.addIssue({ code: "custom", message: "Geçerli bir fiyat yazın. Örnek: 2950" });
    return z.NEVER;
  }
  return parsed;
});

const optionalPrice = z.string().transform((value, ctx) => {
  if (!value.trim()) return null;
  const parsed = parsePrice(value);
  if (parsed === null || parsed <= 0 || parsed > MAX_PRICE) {
    ctx.addIssue({ code: "custom", message: "Geçerli bir fiyat yazın ya da boş bırakın" });
    return z.NEVER;
  }
  return parsed;
});

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `En fazla ${max} karakter olabilir`)
    .transform((value) => tidyText(value) || null);

export const productSchema = z
  .object({
    brand: z
      .string()
      .trim()
      .max(60, "En fazla 60 karakter olabilir")
      .transform((value) => (slugify(value) ? tidyBrand(value) : null)),
    name: z.string().trim().min(1, "Ürün adını yazın").max(200, "En fazla 200 karakter olabilir").transform(tidyName),
    categoryId: z.coerce.number().int().positive("Kategori seçin"),
    price: priceSchema,
    oldPrice: optionalPrice,
    description: optionalText(10_000),
    /** Fotoğrafı olmayan seçenekler, virgülle. Renkler imageOptions içinden gelir, ikisi en sonda birleşir. */
    options: z.string().transform(splitOptions),
    images: z.array(imageRef).max(30, "En fazla 30 fotoğraf eklenebilir"),
    imageOptions: z.record(z.string(), z.string().transform(colorName)),
    stock: z
      .string()
      .trim()
      .regex(/^\d{1,5}$/, "Stok adedini yazın. Ürün kalmadıysa 0")
      .transform(Number),
    isActive: z.boolean(),
  })
  // "when": başka alanlar hatalı olsa da bu uyarılar aynı anda görünsün.
  .refine((value) => value.oldPrice === null || value.oldPrice > value.price, {
    path: ["oldPrice"],
    message: "Eski fiyat, satış fiyatından yüksek olmalı",
    when: ({ value }) => {
      const { price, oldPrice } = value as { price?: unknown; oldPrice?: unknown };
      return typeof price === "number" && typeof oldPrice === "number";
    },
  })
  .refine((value) => !value.isActive || value.images.length > 0, {
    path: ["images"],
    message: "Sitede görünmesi için en az bir fotoğraf ekleyin",
    when: ({ value }) => Array.isArray((value as { images?: unknown }).images),
  })
  .transform((value, ctx) => {
    // Kaldırılan fotoğrafın rengi kayıtta kalmaz.
    const imageOptions = Object.fromEntries(value.images.flatMap((image) => (value.imageOptions[image] ? [[image, value.imageOptions[image]]] : [])));
    // Marka ada da yazıldıysa iki kez görünmesin.
    const name = tidyName(withoutBrand(value.name, value.brand ?? ""));
    if (!name) {
      ctx.addIssue({ code: "custom", path: ["name"], message: "Markadan sonra ürünün ne olduğunu da yazın" });
      return z.NEVER;
    }
    const options = mergeOptions(value.images, imageOptions, value.options);
    if (options.length > 30 || options.some((item) => item.length > 60)) {
      ctx.addIssue({ code: "custom", path: ["options"], message: "En fazla 30 seçenek, her biri en fazla 60 karakter olabilir" });
      return z.NEVER;
    }
    // Aynı renk farklı yazılmışsa listedeki yazım geçerlidir.
    for (const image of Object.keys(imageOptions)) imageOptions[image] = options.find((name) => sameOption(name, imageOptions[image]))!;
    return { ...value, name, options, imageOptions };
  });

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Kategori adını yazın").max(120, "En fazla 120 karakter olabilir").transform(tidyName),
  description: optionalText(1000),
  image: imageRef.nullable(),
  sortOrder: z.coerce.number("Sıra bir sayı olmalı").int("Sıra tam sayı olmalı").min(0, "Sıra eksi olamaz").max(9999, "Sıra en fazla 9999 olabilir"),
  isActive: z.boolean(),
});

export const settingsSchema = z.object({
  weekdays: z
    .string()
    .trim()
    .regex(/^([01]?\d|2[0-3]):[0-5]\d\s*-\s*([01]?\d|2[0-3]):[0-5]\d$/, "Saatleri 09:30 - 19:30 biçiminde yazın"),
  sunday: z.string().trim().min(1, "Pazar bilgisini yazın").max(120, "En fazla 120 karakter olabilir"),
});

const digits = (length: number, message: string) =>
  z
    .string()
    .transform((value) => value.replace(/\s/g, ""))
    .refine((value) => !value || new RegExp(`^\\d{${length}}$`).test(value), message);

const short = z.string().trim().max(150, "En fazla 150 karakter olabilir");

/** Boş kalabilir; kargo ücreti 0 olabilir. Tabloya "150" ya da "149.9" diye yazılır. */
const optionalAmount = z.string().transform((value, ctx) => {
  if (!value.trim()) return "";
  const parsed = parsePrice(value);
  if (parsed === null || parsed > MAX_PRICE) {
    ctx.addIssue({ code: "custom", message: "Geçerli bir tutar yazın. Örnek: 150" });
    return z.NEVER;
  }
  return String(parsed);
});

export const shopSchema = z
  .object({
    open: z.boolean(),
    title: short,
    taxOffice: short,
    taxNo: digits(10, "Vergi numarası 10 haneli olmalı"),
    mersis: digits(16, "MERSİS numarası 16 haneli olmalı"),
    iban: z
      .string()
      .transform((value) => value.replace(/\s/g, "").toUpperCase())
      .refine((value) => !value || isIban(value), "IBAN hatalı. TR ile başlayan 26 karakteri kontrol edin"),
    ibanOwner: short,
    bank: short,
    shippingFee: optionalAmount,
    freeOver: optionalAmount,
    deliveryDays: z
      .string()
      .transform((value) => value.trim() || String(DEFAULT_DELIVERY_DAYS))
      .refine((value) => /^\d{1,2}$/.test(value) && Number(value) >= 1 && Number(value) <= 30, "1 ile 30 arasında bir sayı yazın"),
    carrier: short,
  })
  .superRefine((value, ctx) => {
    if (!value.open) return;
    const need = (path: string, ok: boolean, message: string) => ok || ctx.addIssue({ code: "custom", path: [path], message });
    need("title", !!value.title, "Sipariş almak için firma unvanını yazın");
    need("taxNo", !!value.taxNo || !!value.mersis, "Vergi ya da MERSİS numarasından birini yazın");
    need("taxOffice", !value.taxNo || !!value.taxOffice, "Vergi dairesini yazın");
    need("iban", !!value.iban, "Sipariş almak için IBAN yazın");
    need("shippingFee", value.shippingFee !== "", "Kargo ücretini yazın. Ücretsizse 0");
  });

export const orderSchema = z.object({
  status: z.enum(orderStatuses, "Durum seçin"),
  tracking: z.string().trim().max(500, "En fazla 500 karakter olabilir"),
  notify: z.boolean(),
  reason: z.string().trim().max(300, "En fazla 300 karakter olabilir"),
  note: z.string().trim().max(2000, "En fazla 2000 karakter olabilir"),
});

export type ShopInput = z.input<typeof shopSchema>;
export type OrderInput = z.input<typeof orderSchema>;
export type ProductInput = z.input<typeof productSchema>;
export type CategoryInput = z.input<typeof categorySchema>;
export type SettingsInput = z.input<typeof settingsSchema>;

export type FieldErrors = Record<string, string>;

/** Alan başına ilk hatayı verir. */
export function fieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) out[String(issue.path[0] ?? "form")] ??= issue.message;
  return out;
}
