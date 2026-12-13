/** Bu kadar gündür dokunulmayan fiyat panelde hatırlatılır. */
export const PRICE_MAX_DAYS = 30;

/** Fiyat kaç gündür aynı? Hiç kontrol edilmediyse null. */
export const priceAge = (checkedAt: string | null, now = Date.now()) => (checkedAt === null ? null : Math.max(0, Math.floor((now - Date.parse(checkedAt)) / 86_400_000)));

export const isPriceOld = (days: number | null) => days === null || days >= PRICE_MAX_DAYS;

export function priceAgeText(days: number | null): string {
  if (days === null) return "Fiyatı eski siteden geldi, hiç güncellenmedi";
  if (days === 0) return "Fiyatı bugün güncellendi";
  return `Fiyatı en son ${days < 60 ? `${days} gün` : `${Math.floor(days / 30)} ay`} önce güncellendi`;
}
