import { describe, expect, it } from "vitest";
import { productSchema } from "@/lib/admin/schemas";
import { colorName, mergeOptions, optionImage } from "@/lib/options";

it.each([
  ["  sarı ", "Sarı"],
  ["GÜL KURUSU", "Gül kurusu"],
  ["FISTIK YEŞİLİ", "Fıstık yeşili"],
  ["ıhlamur", "Ihlamur"],
  ["Sarı, bej", "Sarı bej"],
  [" , ", ""],
])("renk adı düzelir: %s", (typed, name) => expect(colorName(typed)).toBe(name));

describe("fotoğraf renkleri", () => {
  const images = ["urun/a.webp", "urun/b.webp", "urun/c.webp", "urun/d.webp"];
  const imageOptions = { "urun/a.webp": "Sarı", "urun/b.webp": "Bej", "urun/c.webp": "Sarı" };

  it("liste fotoğraf sırasıyla kurulur, elle yazılanlar sona gelir", () => {
    expect(mergeOptions(images, imageOptions, ["bej", "Yeşil"])).toEqual(["Sarı", "Bej", "Yeşil"]);
    expect(optionImage(images, imageOptions, "Bej")).toBe("urun/b.webp");
    expect(optionImage(images, imageOptions, "")).toBeUndefined();
  });

  const form = { name: "x", categoryId: 1, price: "10", oldPrice: "", description: "", options: "Yeşil", brand: "", stock: "5", isActive: true };
  it("kaydederken birleşir; kaldırılan fotoğrafın rengi ve boş renk kalmaz", () => {
    const saved = productSchema.parse({ ...form, images: images.slice(1), imageOptions: { ...imageOptions, "urun/a.webp": "Mor", "urun/c.webp": "BEJ", "urun/d.webp": "" } });
    expect(saved.options).toEqual(["Bej", "Yeşil"]);
    expect(saved.imageOptions).toEqual({ "urun/b.webp": "Bej", "urun/c.webp": "Bej" });
  });
  it("uzun renk adı alanında söylenir", () => {
    const result = productSchema.safeParse({ ...form, images, imageOptions: { "urun/a.webp": "x".repeat(61) } });
    expect(result.error?.issues[0].path).toEqual(["options"]);
  });
});
