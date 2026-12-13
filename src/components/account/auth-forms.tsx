"use client";

import Link from "next/link";
import { useActionState } from "react";
import { codeFlow, signIn, type AuthState, type CodeMode } from "@/lib/account/actions";

const START: AuthState = { email: "" };
const textLink = "underline underline-offset-4 hover:text-kahve-koyu";
const withFrom = (href: string, from?: string) => (from ? `${href}?sonra=${from}` : href);

function Message({ state }: { state: AuthState }) {
  if (state.error) {
    return (
      <p role="alert" className="hata">
        {state.error}
      </p>
    );
  }
  return state.notice ? <p role="status">{state.notice}</p> : null;
}

function EmailField({ value }: { value: string }) {
  return (
    <label className="grid gap-1.5 font-medium">
      E-posta
      <input name="email" type="email" inputMode="email" autoComplete="username" required maxLength={100} defaultValue={value} className="alan" />
    </label>
  );
}

export function SignInForm({ from }: { from?: string }) {
  const [state, action, pending] = useActionState(signIn, START);
  return (
    <div className="max-w-md">
      <form action={action} className="grid gap-5">
        <input type="hidden" name="sonra" value={from ?? ""} />
        <EmailField value={state.email} />
        <label className="grid gap-1.5 font-medium">
          Şifre
          <input name="password" type="password" autoComplete="current-password" required className="alan" />
        </label>
        <Message state={state} />
        <button type="submit" disabled={pending} className="dugme disabled:opacity-60">
          {pending ? "Giriş yapılıyor…" : "Giriş yap"}
        </button>
      </form>
      <p className="mt-5">
        <Link href={withFrom("/hesabim/sifre", from)} className={textLink}>
          Şifremi unuttum
        </Link>
      </p>
      <div className="mt-10 border-t border-antrasit/15 pt-8">
        <h2 className="font-display text-2xl">Hesabınız yok mu?</h2>
        <p className="mt-2 leading-relaxed text-gri">Hesap açınca siparişleriniz bir arada durur, adresinizi yeniden yazmazsınız. Üye olmadan da sipariş verebilirsiniz.</p>
        <Link href={withFrom("/hesabim/uye-ol", from)} className="dugme dugme-acik mt-5 w-full">
          Hesap aç
        </Link>
      </div>
    </div>
  );
}

export function CodeForm({ mode, from }: { mode: CodeMode; from?: string }) {
  const [state, action, pending] = useActionState(codeFlow.bind(null, mode), START);
  const signup = mode === "uyelik";
  const coded = state.step === "code";
  return (
    <div className="max-w-md">
      <form action={action} key={state.step ?? "email"} className="grid gap-5">
        <input type="hidden" name="sonra" value={from ?? ""} />
        {coded ? (
          <>
            <p className="leading-relaxed">
              <strong className="font-medium [overflow-wrap:anywhere]">{state.email}</strong> {signup ? "adresine bir kod gönderdik." : "adresiyle bir hesap varsa az önce kod gönderdik."} Birkaç dakikada gelmezse gereksiz (spam) klasörüne bakın.
            </p>
            <label className="grid gap-1.5 font-medium">
              E-postadaki kod
              <input name="code" inputMode="numeric" autoComplete="one-time-code" required maxLength={14} className="alan tracking-[0.2em]" />
            </label>
            {/* Parola yöneticisi şifreyi doğru e-postayla kaydetsin. */}
            <input type="email" name="username" autoComplete="username" value={state.email} readOnly hidden />
            <label className="grid gap-1.5 font-medium">
              {signup ? "Şifre belirleyin" : "Yeni şifre"}
              <input name="password" type="password" autoComplete="new-password" required minLength={8} className="alan" />
              <span className="font-normal text-gri">En az 8 karakter</span>
            </label>
          </>
        ) : (
          <EmailField value={state.email} />
        )}
        <Message state={state} />
        <button type="submit" disabled={pending} className="dugme disabled:opacity-60">
          {pending ? "Bekleyin…" : !coded ? "Kod gönder" : signup ? "Hesabı aç" : "Şifreyi değiştir"}
        </button>
        {coded && (
          <div className="flex flex-wrap gap-x-6">
            <button type="submit" name="intent" value="tekrar" formNoValidate disabled={pending} className={`min-h-11 ${textLink}`}>
              Yeni kod gönder
            </button>
            <button type="submit" name="intent" value="degistir" formNoValidate disabled={pending} className={`min-h-11 ${textLink}`}>
              E-postayı değiştir
            </button>
          </div>
        )}
      </form>
      {signup && (
        <p className="mt-5 leading-relaxed text-gri">
          Bilgilerinizi nasıl kullandığımız{" "}
          <Link href="/gizlilik" className={textLink}>
            gizlilik sayfasında
          </Link>{" "}
          yazıyor.
        </p>
      )}
      <p className="mt-5">
        <Link href={withFrom("/hesabim/giris", from)} className={textLink}>
          Girişe dön
        </Link>
      </p>
    </div>
  );
}
