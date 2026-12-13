import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import type { Database } from "./database.types";
import { supabaseEnv } from "./env";

/** Oturum çerezini okuyan istemci. Yönetim paneli, müşteri hesabı ve sipariş kullanır. */
export async function sessionClient() {
  const { url, key } = supabaseEnv();
  const store = await cookies();
  // Oturum süresi saate bakar; sayfa önden yüklenirken değil, gerçek istekte okunsun.
  await io();
  return createServerClient<Database>(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Server Component içinden çerez yazılamaz; oturumu proxy.ts yeniler.
        }
      },
    },
  });
}
