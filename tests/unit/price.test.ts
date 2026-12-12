import { describe, expect, it } from "vitest";
import { discountPercent, formatPrice, parsePrice } from "@/lib/price";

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
