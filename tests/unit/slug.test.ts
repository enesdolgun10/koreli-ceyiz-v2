import { describe, expect, it } from "vitest";
import { searchKey, slugify, uniqueSlug } from "@/lib/slug";

describe("slugify", () => {
  it.each([
    ["Çeyiz Paketleri", "ceyiz-paketleri"],
    ["ÖZDİLEK LİSANSLI UYKU SETLERİ", "ozdilek-lisansli-uyku-setleri"],
    ["Işıltı & Şıklık (6'lı)", "isilti-siklik-6-li"],
    ["  --Havlu--  ", "havlu"],
    ["???", ""],
  ])("%s", (input, expected) => expect(slugify(input)).toBe(expected));
});

describe("uniqueSlug", () => {
  it("boşsa aynen kullanır", () => expect(uniqueSlug("Havlu", [])).toBe("havlu"));
  it("doluysa ilk boş numarayı verir", () => expect(uniqueSlug("Havlu", ["havlu", "havlu-2", "havlu-4"])).toBe("havlu-3"));
  it("harf yoksa yedek adı kullanır", () => expect(uniqueSlug("!!!", ["urun"])).toBe("urun-2"));
});

it("searchKey Türkçe karakter ve harf büyüklüğünü yok sayar", () => {
  expect(searchKey("ÇİFT Kişilik")).toBe(searchKey("cift kisilik"));
});
