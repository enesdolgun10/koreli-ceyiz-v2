import { getProductSlugById } from "@/lib/catalog";

/** Eski ürün adresleri (/products/35) yeni adrese 301 ile gider. */
export async function GET(request: Request, { params }: RouteContext<"/products/[id]">) {
  const { id } = await params;
  const slug = /^\d{1,9}$/.test(id) ? await getProductSlugById(Number(id)) : null;
  return Response.redirect(new URL(slug ? `/urun/${slug}` : "/koleksiyonlar", request.url), slug ? 301 : 302);
}
