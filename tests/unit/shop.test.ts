import { describe, expect, it } from "vitest";
import { fieldErrors, productSchema, shopSchema, type ShopInput } from "@/lib/admin/schemas";
import { parseCart, withLine } from "@/lib/cart";
import { checkoutSchema, normalizePhone, type CheckoutInput } from "@/lib/checkout-schema";
import { CITIES, formatIban, isIban, orderTotals, parseShop } from "@/lib/shop";

const IBAN = "TR330006100519786457841326"; // Herkese açık örnek IBAN.

describe("orderTotals", () => {
  const shop = { shippingFee: 149.9, freeOver: 3000 };
  it("kargoyu ekler, sınırda ücretsiz yapar", () => {
    expect(orderTotals([{ price: 1500, qty: 1 }], shop)).toEqual({ subtotal: 1500, shipping: 149.9, total: 1649.9 });
    expect(orderTotals([{ price: 1500, qty: 2 }], shop)).toEqual({ subtotal: 3000, shipping: 0, total: 3000 });
    expect(orderTotals([{ price: 5000, qty: 1 }], { shippingFee: 100, freeOver: null }).shipping).toBe(100);
  });
  it("kuruşta yuvarlama hatası yapmaz", () => {
    expect(orderTotals([{ price: 0.1, qty: 1 }, { price: 0.2, qty: 1 }], { shippingFee: 0, freeOver: null }).total).toBe(0.3);
  });
});

it("IBAN denetlenir ve okunur yazılır", () => {
  expect(isIban(IBAN)).toBe(true);
  expect(isIban("TR33 0006 1005 1978 6457 8413 26")).toBe(true);
  expect(isIban(IBAN.replace(/6$/, "7"))).toBe(false);
  expect(isIban("DE89370400440532013000")).toBe(false);
  expect(formatIban(IBAN)).toBe("TR33 0006 1005 1978 6457 8413 26");
  expect(formatIban("")).toBe("");
});

it("zorunlu bilgiler eksikse mağaza açık sayılmaz", () => {
  const full = { shop_open: "1", company_title: "Deneme", iban: IBAN, shipping_fee: "0" };
  expect(parseShop(full).open).toBe(true);
  for (const key of Object.keys(full)) expect(parseShop({ ...full, [key]: "" }).open, key).toBe(false);
});

it("telefon tek biçime gelir", () => {
  for (const value of ["0532 123 45 67", "532-123-4567", "+90 (532) 123 45 67", "00905321234567"]) expect(normalizePhone(value)).toBe("905321234567");
  for (const value of ["", "123", "0532 123 45 6", "1532 123 45 67"]) expect(normalizePhone(value)).toBeNull();
});

it("81 il var, tekrar yok", () => {
  expect(new Set(CITIES).size).toBe(81);
});

describe("sepet", () => {
  it("bozuk kaydı ayıklar, adedi sınırlar", () => {
    expect(parseCart("bozuk")).toEqual([]);
    expect(parseCart('{"a":1}')).toEqual([]);
    expect(parseCart('[{"id":1,"option":"","qty":999},{"id":"x"},null]')).toEqual([{ id: 1, option: "", qty: 20 }]);
  });
  it("aynı seçenek birleşir, farklı renk ayrı satır olur", () => {
    const one = withLine([], { id: 1, option: "Sarı", qty: 1 });
    expect(withLine(one, { id: 1, option: "Sarı", qty: 2 })).toEqual([{ id: 1, option: "Sarı", qty: 3 }]);
    expect(withLine(one, { id: 1, option: "Bej", qty: 1 })).toHaveLength(2);
  });
});

describe("checkoutSchema", () => {
  const order: CheckoutInput = {
    name: "Ayşe Deneme", phone: "0532 123 45 67", email: "ayse@ornek.test", city: "İzmir", district: "Bornova",
    address: "Deneme mahallesi 1. sokak no 2", note: "", accepted: true, total: 1500, items: [{ id: 1, option: "", qty: 1 }],
  };
  it("geçerli siparişi kabul eder", () => expect(checkoutSchema.safeParse(order).success).toBe(true));
  it.each([
    ["name", { name: "Ayşe" }], ["phone", { phone: "12" }], ["email", { email: "ayse" }], ["city", { city: "Paris" }],
    ["address", { address: "ev" }], ["accepted", { accepted: false }], ["items", { items: [] }],
  ])("%s hatasını yakalar", (path, patch) => {
    const result = checkoutSchema.safeParse({ ...order, ...patch });
    expect(result.error?.issues[0].path[0]).toBe(path);
  });
});

describe("shopSchema", () => {
  const empty: ShopInput = { open: false, title: "", taxOffice: "", taxNo: "", mersis: "", iban: "", ibanOwner: "", bank: "", shippingFee: "", freeOver: "", deliveryDays: "", carrier: "" };
  it("kapalıyken boş kaydedilir, açarken eksikleri söyler", () => {
    expect(shopSchema.safeParse(empty).success).toBe(true);
    const result = shopSchema.safeParse({ ...empty, open: true });
    expect(Object.keys(fieldErrors(result.error!)).sort()).toEqual(["iban", "shippingFee", "taxNo", "title"]);
  });
  it("tutarı ve IBAN'ı sadeleştirir, TC numarasını almaz", () => {
    expect(shopSchema.parse({ ...empty, shippingFee: "0", freeOver: "3.000", iban: formatIban(IBAN) })).toMatchObject({ shippingFee: "0", freeOver: "3000", iban: IBAN, deliveryDays: "7" });
    expect(shopSchema.safeParse({ ...empty, taxNo: "12345678901" }).success).toBe(false);
    expect(shopSchema.safeParse({ ...empty, deliveryDays: "45" }).success).toBe(false);
  });
});

it("seçenekler virgülle ayrılır, tekrar edenler düşer", () => {
  const input = { name: "x", categoryId: 1, price: "10", oldPrice: "", description: "", images: [], imageOptions: {}, brand: "", stock: "5", isActive: false };
  expect(productSchema.parse({ ...input, options: " Sarı, Bej ,Sarı,\nAçık  yeşil," }).options).toEqual(["Sarı", "Bej", "Açık yeşil"]);
});
