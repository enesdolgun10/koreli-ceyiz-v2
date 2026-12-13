import { describe, expect, it } from "vitest";
import { shippedMail } from "@/lib/order-mail";
import { trackingLink } from "@/lib/shop";

describe("trackingLink", () => {
  it("yapıştırılan mesajın içindeki linki bulur", () => {
    expect(trackingLink("https://kargo.example/takip?no=12&x=1")).toBe("https://kargo.example/takip?no=12&x=1");
    expect(trackingLink("Kargonuz yola çıktı: https://kargo.example/t/9. İyi günler")).toBe("https://kargo.example/t/9");
    expect(trackingLink("(www.kargo.example/t/9)")).toBe("https://www.kargo.example/t/9");
  });
  it("numarayı ve başka tür adresi link saymaz", () => {
    expect(trackingLink("Aras Kargo 123456")).toBeNull();
    expect(trackingLink("javascript:alert(1)")).toBeNull();
    expect(trackingLink("https://")).toBeNull();
    expect(trackingLink(null)).toBeNull();
  });
});

describe("shippedMail", () => {
  const order = { id: 1003, token: "t", customer_name: "Ayşe <b>", tracking: "https://kargo.example/?a=1&b=2", items: [{ id: 1, name: "Havlu", slug: "havlu", image: null, option: "Bej", price: 10, qty: 2 }] };
  it("link ve ürünleri yazar, müşteriden gelen metni kaçırır", () => {
    const mail = shippedMail(order, "https://site.test");
    expect(mail.subject).toBe("Siparişiniz kargoya verildi (1003)");
    expect(mail.text).toContain("Havlu (Bej), 2 adet");
    expect(mail.text).toContain("https://site.test/siparis/t");
    expect(mail.html).toContain('href="https://kargo.example/?a=1&#38;b=2"');
    expect(mail.html).not.toContain("<b>");
  });
  it("takip bilgisi yoksa düğme koymaz", () => {
    const mail = shippedMail({ ...order, tracking: null }, "https://site.test");
    expect(mail.html).not.toContain("Kargom nerede?");
    expect(mail.text).not.toContain("Kargo takibi");
  });
});
