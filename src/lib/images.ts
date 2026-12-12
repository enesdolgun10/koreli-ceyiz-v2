export const BUCKET = "catalog";

/** Depodaki yolu herkese açık URL'ye çevirir. Tam URL verilirse olduğu gibi döner. */
export function imageUrl(ref: string): string {
  if (/^https?:\/\//.test(ref)) return ref;
  const path = ref.split("/").map(encodeURIComponent).join("/");
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path}`;
}
