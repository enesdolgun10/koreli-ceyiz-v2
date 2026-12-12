import { getSearchIndex } from "@/lib/catalog";

export async function GET() {
  return Response.json(await getSearchIndex(), { headers: { "X-Robots-Tag": "noindex" } });
}
