import { z } from "zod";
import { parsePrice } from "@/lib/price";
import { tidyName, tidyText } from "@/lib/tidy";

const imageRef = z.string().regex(/^(urun|kategori)\/[A-Za-z0-9_-]+\.(webp|jpg)$/, "Geçersiz görsel");

const MAX_PRICE = 99_999_999;

const price = z.string().transform((value, ctx) => {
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
    name: z.string().trim().min(1, "Ürün adını yazın").max(200, "En fazla 200 karakter olabilir").transform(tidyName),
    categoryId: z.coerce.number().int().positive("Kategori seçin"),
    price,
    oldPrice: optionalPrice,
    description: optionalText(10_000),
    images: z.array(imageRef).max(30, "En fazla 30 fotoğraf eklenebilir"),
    inStock: z.boolean(),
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
