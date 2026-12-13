import { z } from "zod";
import { checkoutSchema } from "@/lib/checkout-schema";

export const addressSchema = checkoutSchema.pick({ name: true, phone: true, city: true, district: true, address: true });
export type Address = z.input<typeof addressSchema>;

export const emailSchema = z.string().trim().toLowerCase().max(100).pipe(z.email());
/** Kod boşluklu yapıştırılabilir. Uzunluğu Supabase ayarından gelir. */
export const codeSchema = z.string().transform((value) => value.replace(/\s/g, "")).pipe(z.string().regex(/^\d{6,10}$/));
// Supabase'in kullandığı bcrypt 72 bayttan sonrasını yok sayar.
export const passwordSchema = z.string().min(8, "Şifre en az 8 karakter olmalı").refine((value) => new TextEncoder().encode(value).length <= 72, "Şifre çok uzun");

/** Giriş sonrası dönülecek yer. Adresten gelen değer yalnızca bu iki sayfadan birine götürür. */
export const afterLogin = (from: unknown) => (from === "siparis" ? "/siparis" : "/hesabim");

/** 905321234567 -> 0532 123 45 67 */
export const showPhone = (phone: string) => phone.replace(/^90(\d{3})(\d{3})(\d{2})(\d{2})$/, "0$1 $2 $3 $4");
