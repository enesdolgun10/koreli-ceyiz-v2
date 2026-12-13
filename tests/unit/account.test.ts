import { describe, expect, it } from "vitest";
import { afterLogin, codeSchema, emailSchema, passwordSchema, showPhone } from "@/lib/account/schema";

describe("müşteri hesabı", () => {
  it("giriş sonrası yalnızca bilinen sayfalara gider", () => {
    expect(afterLogin("siparis")).toBe("/siparis");
    for (const value of ["https://kotu.test", "//kotu.test", "/admin", null, undefined]) expect(afterLogin(value)).toBe("/hesabim");
  });
  it("kodu boşluklarıyla kabul eder", () => {
    expect(codeSchema.parse(" 123 456 ")).toBe("123456");
    expect(codeSchema.safeParse("12345").success).toBe(false);
    expect(codeSchema.safeParse("12a456").success).toBe(false);
  });
  it("e-postayı küçük harfe çevirir", () => expect(emailSchema.parse(" Ayse@Ornek.TEST ")).toBe("ayse@ornek.test"));
  it("kısa ve 72 bayttan uzun şifreyi almaz", () => {
    expect(passwordSchema.safeParse("1234567").success).toBe(false);
    expect(passwordSchema.safeParse("12345678").success).toBe(true);
    expect(passwordSchema.safeParse("ş".repeat(37)).success).toBe(false);
  });
  it("telefonu okunur yazar", () => expect(showPhone("905321234567")).toBe("0532 123 45 67"));
});
