"use client";

import { useActionState } from "react";
import { signIn } from "@/lib/admin/actions";

export function LoginForm() {
  const [error, action, pending] = useActionState(signIn, null);
  return (
    <form action={action} className="mt-8 grid gap-5">
      <label className="grid gap-1.5 font-medium">
        E-posta
        <input name="email" type="email" autoComplete="username" required className="alan" />
      </label>
      <label className="grid gap-1.5 font-medium">
        Şifre
        <input name="password" type="password" autoComplete="current-password" required className="alan" />
      </label>
      {error && (
        <p role="alert" className="hata">
          {error}
        </p>
      )}
      <button type="submit" disabled={pending} className="dugme disabled:opacity-60">
        {pending ? "Giriş yapılıyor…" : "Giriş yap"}
      </button>
    </form>
  );
}
