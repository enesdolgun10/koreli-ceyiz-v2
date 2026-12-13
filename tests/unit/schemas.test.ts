import { describe, expect, it } from "vitest";
import { categorySchema, fieldErrors, productSchema, settingsSchema, type ProductInput } from "@/lib/admin/schemas";

const product: ProductInput = {
  name: " Bambu havlu ",
  categoryId: "2",
  price: "2.950",
  oldPrice: "",
  description: " ",
  options: "",
  images: ["urun/abc-1.webp"],
  imageOptions: {},
  brand: "",
  stock: "5",
  isActive: true,
};
const errorsOf = (patch: Partial<ProductInput>) => {
  const result = productSchema.safeParse({ ...product, ...patch });
  return result.success ? {} : fieldErrors(result.error);
};

describe("productSchema", () => {
  it("geçerli formu veritabanı değerlerine çevirir", () => {
    expect(productSchema.parse(product)).toMatchObject({ name: "Bambu havlu", categoryId: 2, price: 2950, oldPrice: null, description: null });
  });
  it.each([
    ["name", { name: "  " }],
    ["categoryId", { categoryId: "0" }],
    ["price", { price: "0" }],
    ["price", { price: "on lira" }],
    ["price", { price: "999999999" }],
    ["oldPrice", { oldPrice: "2950" }],
    ["oldPrice", { oldPrice: "ucuz" }],
    ["images", { images: [] }],
    ["images", { images: ["https://baska-site.com/a.jpg"] }],
    ["images", { images: ["urun/../gizli.webp"] }],
  ] as [string, Partial<ProductInput>][])("%s hatası verir: %o", (field, patch) => expect(errorsOf(patch)).toHaveProperty(field));
  it("gizli ürün fotoğrafsız kaydedilebilir", () => expect(errorsOf({ images: [], isActive: false })).toEqual({}));
});

it("tüm hataları aynı anda gösterir", () => {
  expect(Object.keys(errorsOf({ name: "", categoryId: 0, price: "", images: [] })).sort()).toEqual(["categoryId", "images", "name", "price"]);
});

describe("categorySchema", () => {
  const base = { name: "Havlular", description: "", image: null, sortOrder: "3", isActive: true };
  it("sırayı sayıya çevirir", () => expect(categorySchema.parse(base).sortOrder).toBe(3));
  it.each(["-1", "1.5", "abc"])("%s sırası reddedilir", (sortOrder) => expect(categorySchema.safeParse({ ...base, sortOrder }).success).toBe(false));
});

describe("settingsSchema", () => {
  it.each([
    ["09:30 - 19:30", true],
    ["9:30-19:30", true],
    ["25:00 - 26:00", false],
    ["sabah", false],
  ])("%s", (weekdays, ok) => expect(settingsSchema.safeParse({ weekdays, sunday: "Kapalı" }).success).toBe(ok));
});
