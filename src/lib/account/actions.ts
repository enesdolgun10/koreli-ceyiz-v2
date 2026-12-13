"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { publicClient } from "@/lib/supabase/public";
import { sessionClient } from "@/lib/supabase/server";
import { addressSchema, afterLogin, codeSchema, emailSchema, passwordSchema, showPhone, type Address } from "./schema";
import { getMember } from "./session";

export type AuthState = { email: string; step?: "code"; error?: string; notice?: string };
export type CodeMode = "uyelik" | "sifre";

function explain(what: string, error: { message: string; code?: string; status?: number }): string {
  switch (error.code) {
    case "invalid_credentials":
      return "E-posta ya da şifre hatalı.";
    case "email_not_confirmed":
      return "Bu e-posta henüz onaylanmamış. Hesap açma sayfasından yeni kod isteyin.";
    case "otp_expired":
      return "Kod hatalı ya da süresi dolmuş. E-postanızdaki son kodu yazın ya da yeni kod isteyin.";
    case "over_email_send_rate_limit":
      return "Az önce kod gönderdik. Bir dakika bekleyip yeniden deneyin.";
    case "email_address_invalid":
      return "Bu e-posta adresi geçerli görünmüyor.";
    case "weak_password":
      return "Bu şifre kolay tahmin ediliyor. Başka bir şifre seçin.";
  }
  if (error.status === 429) return "Çok fazla deneme yapıldı. Birkaç dakika bekleyip tekrar deneyin.";
  console.error(what, error.code, error.message);
  return `${what}. Biraz sonra tekrar deneyin ya da bize WhatsApp'tan yazın.`;
}

export async function signIn(_previous: AuthState, form: FormData): Promise<AuthState> {
  const typed = String(form.get("email") ?? "");
  const email = emailSchema.safeParse(typed);
  const password = String(form.get("password") ?? "");
  if (!email.success || !password) return { email: typed, error: "E-posta ve şifrenizi yazın." };
  const db = await sessionClient();
  const { error } = await db.auth.signInWithPassword({ email: email.data, password });
  if (error) return { email: typed, error: explain("Giriş yapılamadı", error) };
  redirect(afterLogin(form.get("sonra")));
}

/**
 * Hesap açma ve şifre yenileme aynı iki adımdır: e-postaya kod gider, sonra kodla birlikte şifre belirlenir.
 * Şifre ancak kod doğrulanınca yazılır: başkasının e-postasıyla önceden hesap açan biri kendi şifresini bırakamaz.
 */
export async function codeFlow(mode: CodeMode, previous: AuthState, form: FormData): Promise<AuthState> {
  const intent = form.get("intent");
  if (intent === "degistir") return { email: previous.email };
  if (previous.step !== "code" || intent === "tekrar") return sendCode(mode, previous, form);

  const { email } = previous;
  const fail = (error: string): AuthState => ({ email, step: "code", error });
  const code = codeSchema.safeParse(form.get("code"));
  if (!code.success) return fail("E-postanıza gelen kodu yazın.");
  const password = passwordSchema.safeParse(form.get("password"));
  if (!password.success) return fail(`${password.error.issues[0].message}.`);

  const db = await sessionClient();
  const { error } = await db.auth.verifyOtp({ email, token: code.data, type: mode === "uyelik" ? "signup" : "recovery" });
  if (error) return fail(explain("Kod doğrulanamadı", error));
  const { error: passwordError } = await db.auth.updateUser({ password: password.data });
  if (passwordError && passwordError.code !== "same_password") {
    // Kod bir kez kullanılır; baştan başlanmalı.
    await db.auth.signOut({ scope: "local" });
    return { email, error: `${explain("Şifre kaydedilemedi", passwordError)} Şifrenizi belirlemek için "Şifremi unuttum" sayfasından yeni kod isteyin.` };
  }
  if (mode === "sifre") {
    const { error: othersError } = await db.auth.signOut({ scope: "others" });
    if (othersError) console.error("Diğer oturumlar kapatılamadı", othersError.message);
  }
  redirect(afterLogin(form.get("sonra")));
}

async function sendCode(mode: CodeMode, previous: AuthState, form: FormData): Promise<AuthState> {
  const again = previous.step === "code";
  const typed = again ? previous.email : String(form.get("email") ?? "");
  const email = emailSchema.safeParse(typed);
  if (!email.success) return { email: typed, error: "Geçerli bir e-posta yazın." };
  const keep = { email: typed, step: previous.step };
  const auth = publicClient().auth;
  if (mode === "uyelik") {
    const { data, error } = await auth.signUp({ email: email.data, password: `aA1!${randomBytes(24).toString("base64url")}` });
    if (error) return { ...keep, error: explain("Onay kodu gönderilemedi", error) };
    // Supabase kayıtlı e-postada hata vermez, boş kimlik listesi döner ve kod göndermez.
    if (data.user?.identities?.length === 0) return { email: typed, error: "Bu e-postayla bir hesap var. Giriş yapın ya da şifrenizi yenileyin." };
  } else {
    const { error } = await auth.resetPasswordForEmail(email.data);
    if (error) return { ...keep, error: explain("Kod gönderilemedi", error) };
  }
  return { email: email.data, step: "code", notice: again ? "Yeni kod gönderdik. Önceki kod artık geçmez." : undefined };
}

export async function signOut() {
  const db = await sessionClient();
  await db.auth.signOut({ scope: "local" });
  redirect("/hesabim/giris");
}

export type SaveResult = { ok: boolean; message: string; fields?: Record<string, string> };

export async function saveAddress(input: Address): Promise<SaveResult> {
  const parsed = addressSchema.safeParse(input);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) fields[String(issue.path[0])] ??= issue.message;
    return { ok: false, message: "Kaydedilmedi. İşaretli alanları düzeltin.", fields };
  }
  const member = await getMember();
  if (!member) return { ok: false, message: "Oturumunuz kapanmış. Sayfayı yenileyip tekrar giriş yapın." };
  const { error } = await member.db.from("customers").upsert({ user_id: member.id, ...parsed.data });
  if (error) {
    console.error("Adres kaydedilemedi", error.code, error.message);
    return { ok: false, message: "Adres kaydedilemedi. Biraz sonra tekrar deneyin." };
  }
  return { ok: true, message: "Adresiniz kaydedildi. Sonraki siparişinizde hazır gelir." };
}

export type CheckoutAccount = { email: string; address: Address | null };

/** Sipariş formunu dolduran bilgiler. Sayfa durağan kaldığı için tarayıcıdan ayrıca istenir. */
export async function loadAccount(): Promise<CheckoutAccount | null> {
  const member = await getMember();
  if (!member) return null;
  const { data, error } = await member.db.from("customers").select("name, phone, city, district, address").eq("user_id", member.id).maybeSingle();
  if (error) console.error("Kayıtlı adres okunamadı", error.code, error.message);
  return { email: member.email, address: data && { ...data, phone: showPhone(data.phone) } };
}

/** Başarılıysa giriş sayfasına götürür, değilse nedenini döner. */
export async function deleteAccount(): Promise<string> {
  const member = await getMember();
  if (!member) return "Oturumunuz kapanmış. Sayfayı yenileyip tekrar giriş yapın.";
  const { data, error } = await member.db.rpc("delete_my_account");
  if (error) {
    console.error("Hesap silinemedi", error.code, error.message);
    return "Hesap silinemedi. Biraz sonra tekrar deneyin ya da bize yazın.";
  }
  if (!data) return "Yönetici hesabı buradan silinemez.";
  await member.db.auth.signOut({ scope: "local" });
  redirect("/hesabim/giris");
}
