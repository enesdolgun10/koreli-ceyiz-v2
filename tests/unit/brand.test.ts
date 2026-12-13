import { describe, expect, it } from "vitest";
import { fieldErrors, productSchema } from "@/lib/admin/schemas";
import { brandsOf, fullName, withoutBrand } from "@/lib/brand";
import { searchProducts } from "@/lib/search";
import { tidyBrand } from "@/lib/tidy";

it.each([
  ["ÖZDİLEK", "Özdilek"],
  ["  issimo ", "İssimo"],
  ["tac", "Taç"],
  ["madame coco", "Madame Coco"],
  ["LC home", "LC Home"],
  ["KARACA", "Karaca"],
])("marka yazımı düzelir: %s", (typed, name) => expect(tidyBrand(typed)).toBe(name));

it.each([
  ["ozdilek çift kişilik nevresim", "Özdilek", "çift kişilik nevresim"],
  ["Polo Life battaniye", "Polo Life", "battaniye"],
  ["Taçlı havlu", "Taç", "Taçlı havlu"],
  ["Nevresim", "", "Nevresim"],
  ["Özdilek", "Özdilek", ""],
])("%s adından %s çıkar", (name, brand, rest) => expect(withoutBrand(name, brand)).toBe(rest));

it("markalar alfabetik ve tekrarsız listelenir", () => {
  expect(brandsOf([{ brand: "Taç" }, { brand: null }, { brand: "İssimo" }, { brand: "Taç" }])).toEqual([
    { name: "İssimo", slug: "issimo" },
    { name: "Taç", slug: "tac" },
  ]);
  expect(fullName({ brand: null, name: "Havlu" })).toBe("Havlu");
});

it("arama markayı da bulur", () => {
  const items = [{ brand: "Özdilek", name: "Banyo havlusu", category: "Havlular" }, { brand: null, name: "Bambu havlu", category: "Havlular" }];
  expect(searchProducts(items, "ozdilek havlu")).toEqual([items[0]]);
});

describe("ürün formu", () => {
  const form = { brand: "ozdilek", name: "ÖZDİLEK ÇİFT KİŞİLİK NEVRESİM", categoryId: 1, price: "10", oldPrice: "", description: "", options: "", images: [], imageOptions: {}, stock: " 12 ", isActive: false };
  const errors = (patch: object) => {
    const result = productSchema.safeParse({ ...form, ...patch });
    return result.success ? {} : fieldErrors(result.error);
  };
  it("marka addan ayrılır, adet sayıya döner", () => expect(productSchema.parse(form)).toMatchObject({ brand: "Özdilek", name: "Çift kişilik nevresim", stock: 12 }));
  it("marka isteğe bağlı", () => expect(productSchema.parse({ ...form, brand: " ", name: "Havlu" }).brand).toBeNull());
  it("yalnızca marka yazılan ad kabul edilmez", () => expect(errors({ name: "Özdilek" })).toHaveProperty("name"));
  it.each(["", "-1", "2,5", "çok", "1000000"])("stok adedi %s olamaz", (stock) => expect(errors({ stock })).toHaveProperty("stock"));
  it("sıfır olabilir", () => expect(errors({ stock: "0" })).toEqual({}));
});
