import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { supabaseEnv } from "./env";

/** Çerezsiz, sadece herkese açık veriyi okuyan istemci. 'use cache' içinde güvenle kullanılır. */
export function publicClient() {
  const { url, key } = supabaseEnv();
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    // Önbellek sadece "use cache" katmanında. Yoksa Next yanıtı ayrıca diske yazar ve yeni derleme eski veriyi okur.
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
}
