const TR_MAP: Record<string, string> = {
  ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u",
  Ç: "c", Ğ: "g", İ: "i", Ö: "o", Ş: "s", Ü: "u", Â: "a", Î: "i", Û: "u",
};

/** Türkçe metni URL parçasına çevirir. Eski sitenin kuralıyla aynıdır, yönlendirmeler buna güvenir. */
export function slugify(text: string): string {
  return text
    .replace(/[çğıöşüâîûÇĞİÖŞÜÂÎÛ]/g, (ch) => TR_MAP[ch])
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Slug kullanılıyorsa sonuna sıradaki boş numarayı ekler: havlu, havlu-2, havlu-3 */
export function uniqueSlug(name: string, taken: Iterable<string>, fallback = "urun"): string {
  const used = new Set(taken);
  const base = slugify(name) || fallback;
  if (!used.has(base)) return base;
  let n = 2;
  while (used.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

/** Arama için: büyük/küçük harf ve Türkçe karakter farkını yok sayar. */
export function searchKey(text: string): string {
  return slugify(text).replace(/-/g, " ");
}
