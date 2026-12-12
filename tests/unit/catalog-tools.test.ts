import { describe, expect, it } from "vitest";
import { parseFavorites } from "@/lib/favorites";
import { targetSize } from "@/lib/admin/process-image";
import { searchProducts } from "@/lib/search";
import { sortProducts } from "@/lib/sort";
import { productInquiryLink } from "@/lib/whatsapp";

const items = [
  { name: "Bambu set", category: "Havlular" },
  { name: "Dantelli havlu", category: "Havlular" },
  { name: "Çift kişilik nevresim", category: "Nevresim" },
];

describe("searchProducts", () => {
  it("adı eşleşeni öne alır, kategoriyi de arar", () => expect(searchProducts(items, "havlu").map((i) => i.name)).toEqual(["Dantelli havlu", "Bambu set"]));
  it("Türkçe karaktersiz yazımı bulur", () => expect(searchProducts(items, "CIFT kisilik")).toHaveLength(1));
  it("boş aramada sonuç vermez", () => expect(searchProducts(items, "  ")).toEqual([]));
});

describe("sortProducts", () => {
  const list = [
    { id: 1, price: 300, oldPrice: null },
    { id: 2, price: 100, oldPrice: 110 },
    { id: 3, price: 200, oldPrice: 400 },
  ];
  it.each([
    ["onerilen", [1, 2, 3]],
    ["ucuz", [2, 3, 1]],
    ["pahali", [1, 3, 2]],
    ["indirim", [3, 2, 1]],
  ] as const)("%s", (order, ids) => expect(sortProducts(list, order).map((p) => p.id)).toEqual(ids));
  it("gelen listeyi değiştirmez", () => {
    sortProducts(list, "ucuz");
    expect(list[0].id).toBe(1);
  });
});

describe("parseFavorites", () => {
  it.each([
    [null, []],
    ["bozuk", []],
    ['{"a":1}', []],
    ['[1,2,2,"x",1.5]', [1, 2]],
  ])("%s", (raw, expected) => expect(parseFavorites(raw)).toEqual(expected));
});

describe("targetSize", () => {
  it("uzun kenarı 1600 yapar", () => expect(targetSize(3000, 4000)).toEqual({ width: 1200, height: 1600 }));
  it("küçük fotoğrafı büyütmez", () => expect(targetSize(300, 400)).toEqual({ width: 300, height: 400 }));
});

it("WhatsApp mesajında ürün linki bulunur", () => {
  const text = new URL(productInquiryLink({ name: "Bambu & Set", slug: "bambu-set" })).searchParams.get("text");
  expect(text).toContain("Bambu & Set");
  expect(text).toContain("/urun/bambu-set");
});
