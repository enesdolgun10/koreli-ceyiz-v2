import { describe, expect, it } from "vitest";
import { cancelledMail, newOrderMail, receivedMail, shippedMail, storeCancelledMail } from "@/lib/order-mail";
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

describe("sipariş e-postaları", () => {
  const order = {
    id: 1005, token: "t", customer_name: "Kötü https://kotu.example", phone: "905321234567", email: "a@ornek.test", city: "İzmir", district: "Bornova", address: "Sokak 1", note: "Hediye paketi",
    items: [{ name: "Havlu", option: "", qty: 1 }], shipping: 0, total: 1500, seller: { iban: "TR330006100519786457841326", company_title: "Deneme Tekstil" },
  };
  it("mağazaya müşteri ve tutar gider, yanıt müşteriye döner", () => {
    const mail = newOrderMail(order, "https://site.test");
    expect(mail.subject).toBe("Yeni sipariş 1005: 1.500 TL");
    expect(mail.replyTo).toBe("a@ornek.test");
    for (const part of ["+905321234567", "Hediye paketi", "Bornova / İzmir", "kargo ücretsiz", "https://site.test/admin/siparis/1005"]) expect(mail.text).toContain(part);
    expect(cancelledMail(order, "https://site.test").subject).toBe("Sipariş 1005 iptal edildi");
  });
  it("mağaza iptal edince ödemeye göre yazar, neden boşsa hiç görünmez", () => {
    const unpaid = storeCancelledMail(order, { paid: false, reason: "" }, "https://site.test");
    expect(unpaid.subject).toBe("Siparişiniz iptal edildi (1005)");
    expect(unpaid.text).toContain("havale yapmayın");
    expect(unpaid.text).not.toContain("Nedeni");
    const paid = storeCancelledMail(order, { paid: true, reason: "Ürün <tükendi>" }, "https://site.test");
    expect(paid.text).toContain("14 gün içinde");
    expect(paid.text).toContain("Nedeni: Ürün <tükendi>");
    expect(paid.text).not.toContain("havale yapmayın");
    expect(paid.html).not.toContain("<tükendi>");
  });
  it("müşteriye havale bilgisi gider, forma yazılan serbest metin gitmez", () => {
    const mail = receivedMail(order, "https://site.test");
    for (const part of ["TR33 0006 1005 1978 6457 8413 26", "Deneme Tekstil", "Açıklama: Sipariş 1005", "https://site.test/siparis/t"]) expect(mail.text).toContain(part);
    for (const body of [mail.text, mail.html]) for (const part of ["kotu.example", "Hediye", "Sokak 1"]) expect(body).not.toContain(part);
  });
});
