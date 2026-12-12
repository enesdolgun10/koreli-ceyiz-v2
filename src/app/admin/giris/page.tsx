import type { Metadata } from "next";
import { LoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = { title: "Giriş" };

// Sahte Supabase ile açılan yerel kopyada gerçek hesap çalışmaz; hangi hesabın geçerli olduğunu söyle.
const isLocalCopy = process.env.NEXT_PUBLIC_SUPABASE_URL?.startsWith("http://127.0.0.1");

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-5 py-12">
      <h1 className="font-display text-4xl">Yönetim girişi</h1>
      <p className="mt-2 text-gri">Koreli Çeyiz ürünlerini buradan düzenlersiniz.</p>
      <LoginForm />
      {isLocalCopy && (
        <p className="mt-6 text-sm leading-relaxed text-gri">
          Bu, bilgisayardaki deneme kopyası. Gerçek hesapla girilmez; deneme hesabı <code>tests/mock/credentials.mts</code> dosyasında yazar. Yaptığınız değişiklikler kalıcı olmaz.
        </p>
      )}
    </main>
  );
}
