import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";
import { supabaseEnv } from "./env";

export function browserClient() {
  const { url, key } = supabaseEnv();
  return createBrowserClient<Database>(url, key);
}
