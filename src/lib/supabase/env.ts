export function supabaseEnv() {
  // NEXT_PUBLIC_ değişkenleri derlemede yerine yazıldığı için adlarıyla tek tek okunmalı.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL ve NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY tanımlı değil. .env.example dosyasını .env.local olarak kopyalayın.",
    );
  }
  return { url, key };
}
