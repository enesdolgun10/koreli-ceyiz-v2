import { z } from "zod";
import { CITIES } from "./shop";

const text = (min: number, max: number, message: string) => z.string().trim().min(min, message).max(max, `En fazla ${max} karakter olabilir`);

/** Başına 0 ya da +90 yazılmış olabilir: hepsi 905xxxxxxxxx olur. */
export function normalizePhone(value: string): string | null {
  const digits = value.replace(/\D/g, "").replace(/^(00)?90(?=\d{10}$)/, "").replace(/^0(?=\d{10}$)/, "");
  return /^[2-5]\d{9}$/.test(digits) ? `90${digits}` : null;
}

export const checkoutSchema = z.object({
  name: text(3, 100, "Adınızı ve soyadınızı yazın").refine((value) => /\S\s+\S/.test(value), "Adınızı ve soyadınızı yazın"),
  phone: z.string().transform((value, ctx) => {
    const phone = normalizePhone(value);
    if (phone) return phone;
    ctx.addIssue({ code: "custom", message: "Telefonu 0532 123 45 67 biçiminde yazın" });
    return z.NEVER;
  }),
  email: z.string().trim().max(100, "En fazla 100 karakter olabilir").pipe(z.email("Geçerli bir e-posta yazın")),
  city: z.string().refine((value) => CITIES.includes(value), "İl seçin"),
  district: text(2, 60, "İlçeyi yazın"),
  address: text(10, 300, "Mahalle, sokak ve kapı numarasını yazın"),
  note: z.string().trim().max(500, "En fazla 500 karakter olabilir"),
  accepted: z.boolean().refine((value) => value, "Devam etmek için onaylamanız gerekir"),
  total: z.number().positive().max(99_999_999),
  items: z
    .array(z.object({ id: z.number().int().positive(), option: z.string().max(60), qty: z.number().int().min(1).max(20) }))
    .min(1, "Sepetiniz boş")
    .max(50),
});

export type CheckoutInput = z.input<typeof checkoutSchema>;
