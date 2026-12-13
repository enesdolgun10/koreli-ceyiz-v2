/** Fotoğrafın yolu -> o fotoğraftaki renk. Burada olmayan fotoğraf bütün renklerde ortaktır. */
export type ImageOptions = Record<string, string>;

const lower = (text: string) => text.toLocaleLowerCase("tr");
export const sameOption = (a: string, b: string) => lower(a) === lower(b);

/** "  GÜL KURUSU " -> "Gül kurusu". Seçenekler virgülle ayrıldığı için adın içinde virgül kalmaz. */
export function colorName(text: string): string {
  const name = text.replace(/[,\s]+/g, " ").trim();
  const shouting = name.length > 1 && name === name.toLocaleUpperCase("tr");
  return name.charAt(0).toLocaleUpperCase("tr") + (shouting ? lower(name.slice(1)) : name.slice(1));
}

export const splitOptions = (text: string) => text.split(/[,\n]/).map((item) => item.trim().replace(/\s+/g, " ")).filter(Boolean);

/** Müşterinin seçeceği liste: önce fotoğraflardaki renkler (fotoğraf sırasıyla), sonra elle yazılanlar. */
export function mergeOptions(images: string[], imageOptions: ImageOptions, others: string[]): string[] {
  const out: string[] = [];
  for (const name of [...images.map((image) => imageOptions[image]), ...others]) {
    if (name && !out.some((known) => sameOption(known, name))) out.push(name);
  }
  return out;
}

/** Bu rengin ilk fotoğrafı. */
export const optionImage = (images: string[], imageOptions: ImageOptions, option: string) => images.find((image) => option && imageOptions[image] === option);
