import { describe, expect, it } from "vitest";
import { tidyName, tidyText } from "@/lib/tidy";

describe("tidyName", () => {
  it.each([
    ["BATTANİYE", "Battaniye"],
    ["ÖZDİLEK LİSANSLI UYKU SETLERİ", "Özdilek lisanslı uyku setleri"],
    ["Ceyiz paketleri", "Çeyiz paketleri"],
    ["Ozdilek tek kişilik nevresim takimi", "Özdilek tek kişilik nevresim takımı"],
    ["  TAÇ   ÇİFT KİŞİLİK NEVRESİM TAKIMI ", "Taç çift kişilik nevresim takımı"],
    ["ÖZDİLEK SHINE ÇEYİZ SETİ", "Özdilek Shine çeyiz seti"],
    ["issimo home", "İssimo Home"],
    ["6LI MUTFAK HAVLUSU", "6lı mutfak havlusu"],
    ["Lucia Çeyiz Seti", "Lucia çeyiz seti"],
    ["Gülşah nevresim", "Gülşah nevresim"],
    ["", ""],
  ])("%s -> %s", (input, output) => {
    expect(tidyName(input)).toBe(output);
    expect(tidyName(output)).toBe(output);
  });
});

describe("tidyText", () => {
  it("büyük harfli açıklamayı cümle düzenine çevirir", () =>
    expect(tidyText("ÖZDİLEK NEVRESİM TAKIMI. YIKANABİLİR\n- YASTIK KILIFI: 50X70 CM")).toBe("Özdilek nevresim takımı. Yıkanabilir\n- Yastık kılıfı: 50x70 cm"));
  it.each([
    ["ÜRÜN ÖZELLİKLERİ\nNevresim: 200X220 cm", "Ürün özellikleri\nNevresim: 200x220 cm"],
    ["Pike +carsaf +2 adet yastik kilifi", "Pike +çarşaf +2 adet yastık kılıfı"],
    ["Tek Kişilik Uyku Seti Yorgan: 155x215 cm Yastık Kılıfı: 50x70 cm", "Tek kişilik uyku seti Yorgan: 155x215 cm Yastık kılıfı: 50x70 cm"],
    ["OEKO-TEX sertifikalı, 83 TC", "OEKO-TEX sertifikalı, 83 TC"],
    ["Kumaşın ilk hali gibi kalır, moda renkler.", "Kumaşın ilk hali gibi kalır, moda renkler."],
    ["Nakışlı nevresim, %100 pamuk.\n\nYumuşak dokulu.", "Nakışlı nevresim, %100 pamuk.\n\nYumuşak dokulu."],
    ["", ""],
  ])("%j -> %j", (input, output) => {
    expect(tidyText(input)).toBe(output);
    expect(tidyText(output)).toBe(output);
  });
});
