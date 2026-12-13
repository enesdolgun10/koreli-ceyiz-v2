import { describe, expect, it } from "vitest";
import { discountPercent, formatPrice, parsePrice } from "@/lib/price";
import { isPriceOld, priceAge, priceAgeText } from "@/lib/price-age";

describe("parsePrice", () => {
  it.each([
    ["2950", 2950],
    ["2.950", 2950],
    ["12.500", 12500],
    ["1.250.000", 1250000],
    ["2.950,50", 2950.5],
    ["2950,5", 2950.5],
    ["2950.50", 2950.5],
    [" 2.950 TL ", 2950],
    ["₺750", 750],
  ])("%s kabul edilir", (input, expected) => expect(parsePrice(input)).toBe(expected));

  it.each(["", "abc", "-5", "1,2,3", "12.50.0", "2.95,0", "1e5", "10,555"])("%s reddedilir", (input) => expect(parsePrice(input)).toBeNull());
});

describe("discountPercent", () => {
  it.each([
    [75, 100, 25],
    [9500, 12500, 24],
    [999, 1000, 1],
    [100, 100, null],
    [100, 80, null],
    [100, null, null],
    [0, 100, null],
  ])("%s / %s -> %s", (price, old, expected) => expect(discountPercent(price, old)).toBe(expected));
});

it("formatPrice Türkçe biçim kullanır", () => {
  expect(formatPrice(12500)).toBe("12.500 TL");
  expect(formatPrice(2950.5)).toBe("2.950,5 TL");
});

describe("fiyatın yaşı", () => {
  const now = Date.parse("2027-01-12T09:00:00Z");
  it.each([
    ["2027-01-12T08:00:00Z", 0, false, "Fiyatı bugün güncellendi"],
    ["2026-12-14T09:00:00Z", 29, false, "Fiyatı en son 29 gün önce güncellendi"],
    ["2026-12-13T09:00:00Z", 30, true, "Fiyatı en son 30 gün önce güncellendi"],
    ["2026-10-01T09:00:00Z", 103, true, "Fiyatı en son 3 ay önce güncellendi"],
    [null, null, true, "Fiyatı eski siteden geldi, hiç güncellenmedi"],
  ])("%s", (date, days, old, text) => {
    expect(priceAge(date, now)).toBe(days);
    expect(isPriceOld(days)).toBe(old);
    expect(priceAgeText(days)).toBe(text);
  });
});
