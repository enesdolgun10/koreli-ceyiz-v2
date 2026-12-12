import { connection } from "next/server";
import { publicClient } from "@/lib/supabase/public";

/**
 * Vercel her gün çağırır (vercel.json). Vitrin önbellekten açıldığı için veritabanı boş görünür
 * ve Supabase ücretsiz planda az kullanılan projeyi duraklatır; bu birkaç küçük okuma bunu önlemeye çalışır.
 */
export async function GET() {
  await connection();
  const db = publicClient();
  const results = await Promise.all([
    db.from("products").select("id").limit(1),
    db.from("categories").select("id").limit(1),
    db.from("settings").select("key").limit(1),
  ]);
  const failed = results.find((result) => result.error);
  if (failed?.error) console.error("Günlük veritabanı isteği başarısız:", failed.error.message);
  return Response.json({ ok: !failed }, { status: failed ? 503 : 200, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}
