import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseEnv } from "@/lib/supabase/env";

/**
 * Sadece yönetim paneli ve müşteri hesabında çalışır: oturumu tazeler, girişsiz ziyaretçiyi giriş sayfasına yollar.
 * Asıl yetki kontrolü sayfalarda, Server Action'larda ve veritabanındaki RLS kurallarındadır.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, key } = supabaseEnv();
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });
  const { data } = await supabase.auth.getClaims();

  const { pathname } = request.nextUrl;
  const login = pathname === "/hesabim" ? "/hesabim/giris" : pathname.startsWith("/admin") && pathname !== "/admin/giris" ? "/admin/giris" : null;
  if (!data && login) {
    const redirect = NextResponse.redirect(new URL(login, request.url));
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  }
  return response;
}

export const config = { matcher: ["/admin", "/admin/:path*", "/hesabim", "/hesabim/:path*"] };
