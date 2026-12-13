import "server-only";
import { sessionClient } from "@/lib/supabase/server";

/** Giriş yapmış müşteri ve onun yetkisiyle çalışan veritabanı istemcisi. Giriş yoksa null. */
export async function getMember() {
  const db = await sessionClient();
  const { data } = await db.auth.getClaims();
  return data?.claims.email ? { db, id: data.claims.sub, email: data.claims.email } : null;
}
