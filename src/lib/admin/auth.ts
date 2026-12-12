import "server-only";
import { redirect } from "next/navigation";
import { sessionClient } from "@/lib/supabase/server";

/** Oturum geçerli ve rolü admin ise veritabanı istemcisini döner, değilse null. */
export async function getAdminDb() {
  const db = await sessionClient();
  const { data } = await db.auth.getClaims();
  return data?.claims.app_metadata?.role === "admin" ? db : null;
}

/** Sayfalar için: yetkisizse giriş sayfasına yönlendirir. */
export async function requireAdminDb() {
  return (await getAdminDb()) ?? redirect("/admin/giris");
}
