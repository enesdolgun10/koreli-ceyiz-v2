import { describe, expect, it } from "vitest";
import { productSearchText } from "@/lib/search-text";

describe("productSearchText", () => {
  it("kısa açıklamayı mağaza bilgisiyle tamamlar", () => {
    expect(productSearchText(5950, "Çift kişilik nevresim\n+ battaniye", "")).toBe(
      "5.950 TL. Çift kişilik nevresim + battaniye. Balıkesir'deki mağazamızdan ya da Türkiye'nin her yerine kargoyla.",
    );
  });
  it("açıklama yoksa koleksiyonu yazar, noktayı ikilemez", () => {
    for (const empty of [null, " "]) expect(productSearchText(350, empty, "Havlular koleksiyonundan Bambu havlu.")).toContain("350 TL. Havlular koleksiyonundan Bambu havlu. Balıkesir'deki");
  });
  it("uzun açıklamaya eklemez, Google'ın keseceği yeri geçmez", () => {
    const text = productSearchText(2950, "Pamuklu kumaş ".repeat(20), "");
    expect(text).not.toContain("Balıkesir");
    expect(text.endsWith("…")).toBe(true);
    for (let n = 1; n < 200; n++) expect(productSearchText(12950, "a".repeat(n), "").length).toBeLessThanOrEqual(158);
  });
});
