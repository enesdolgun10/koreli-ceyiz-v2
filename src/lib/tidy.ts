import { slugify } from "./slug.ts";

// Ürün adlarında küçük yazılacak sözcükler. Türkçe karaktersiz ya da büyük harfle yazılsa da tanınır.
const COMMON =
  "adet alez ayak bambu banyo başlık battaniye battaniyeli bebek bej beyaz bordo bornoz bukle büyük çarşaf çarşafı çeşitleri çeyiz çeyizi çeyizlik çiçekli çift çizgili çocuk dantel dantelli desenli el ekru fitted fırfırlı gelin genç gri güpür güpürlü halı halısı havlu havlular havlusu havluları hediyeli işlemeli jakarlı kadife kahverengi kapitone kapitoneli kare keten kilim kırlent kırlentli kırmızı kısa kişilik klozet koruyucu koruyucusu kot krem kullanım küçük lacivert lastikli lila lisanslı mavi misafir mor mutfak müslin nakışlı nevresim nevresimi nevresimli nevresimleri nikah özel paket paketi paketleri pamuk pamuklu parça parçalı parçası paspas paspası paspasları pembe penye pike pikesi pikeli polar prestij pudra ranforce runner saten seccade serisi set seti setleri setli siyah sarı sofra söz sünnet taraftar tek takım takımı takımları takımlı turuncu triko tül uyku uzun ürün ürünü ürünleri vizon yastık yastıklı yastığı yatak yazlık yeşil yorgan yorganı yorganlı yüz yün kışlık kılıfı kılıf masa örtü örtüsü örtüleri öğrenci nişan bohça bohçası ve ile için silikon kaz tüyü modelleri modeli renkli yaldızlı ışıltılı peçete amerikan servis hakkında koruması çarşaflı kumaş takımlarımız özellikleri içeriği doğal dijital ideal uyarı işlemi merserize orijinal fermuarlı yıkama bakım talimatı talimatları açıklaması günlük"
    .split(" ");
// Her zaman bu yazımla görünecek marka ve seri adları.
const PROPER =
  "Özdilek Taç Hobby İssimo Apriçitas Armada Moda Polo Life Home Şaheser Beşiktaş Fenerbahçe Galatasaray Trabzonspor Disney Barbie Frozen Mickey Minnie Mouse Garden Cars Cyber Spidey Unicorn Kuromi Aura Casa TC XL XXL OEKO TEX"
    .split(" ");
const KNOWN = new Map([...COMMON, ...PROPER].map((word) => [slugify(word), word]));

const WORD = /[\p{L}\p{N}]+/gu;
const lower = (text: string) => text.toLocaleLowerCase("tr");
const capital = (text: string) => text.charAt(0).toLocaleUpperCase("tr") + text.slice(1);
const isShouting = (text: string) => text.length > 1 && text === text.toLocaleUpperCase("tr") && text !== lower(text);

/** "ÖZDİLEK SHINE CEYIZ SETI" -> "Özdilek Shine çeyiz seti". Tanınmayan sözcük model adı sayılır, karışık yazılmışsa dokunulmaz. */
export function tidyName(text: string): string {
  const name = text.trim().replace(/\s+/g, " ").replace(WORD, (word) => {
    const known = KNOWN.get(slugify(word));
    if (known) return known;
    if (/\d/.test(word)) return lower(word); // 6LI, 200X220
    // Model adları çoğunlukla yabancı: SHINE -> Shine, "Shıne" değil.
    return isShouting(word) ? word[0] + lower(word.slice(1).replace(/I/g, "i")) : word;
  });
  return capital(name);
}

/** "ÖZDİLEK" -> "Özdilek", "madame coco" -> "Madame Coco". Üç harfe kadar büyük yazılan kısaltma kalır. */
export function tidyBrand(text: string): string {
  return text.trim().replace(/\s+/g, " ").replace(WORD, (word) => {
    const known = KNOWN.get(slugify(word));
    if (known) return capital(known);
    if (word === lower(word)) return capital(word);
    return isShouting(word) && word.length > 3 ? word[0] + lower(word.slice(1).replace(/I/g, "i")) : word;
  });
}

// Düz metinde başka anlama da gelen sözcükler: "ilk hali", "moda renkler". Küçük yazılmışsa dokunulmaz.
const AMBIGUOUS = new Set(["hali", "moda", "home", "life", "garden", "cars", "mouse", "casa", "aura", "tac", "soz", "on"]);
const isProper = (word: string) => word !== lower(word);

function tidyLine(line: string): string {
  const letters = line.match(/\p{L}/gu) ?? [];
  const shouting = letters.length > 3 && (line.match(/\p{Lu}/gu) ?? []).length / letters.length > 0.6;
  return line
    .replace(WORD, (word, at: number) => {
      const key = slugify(word);
      const known = KNOWN.get(key);
      const typedLower = word === lower(word);
      if (/\d/.test(word)) return shouting || isShouting(word) ? lower(word) : word;
      if (known && isProper(known)) return typedLower && AMBIGUOUS.has(key) ? word : known;
      if (typedLower) return known && !AMBIGUOUS.has(key) ? known : word;
      if (isShouting(word)) {
        if (known || shouting) return known ?? lower(word);
        return word.length > 3 ? word[0] + lower(word.slice(1).replace(/I/g, "i")) : word; // TC, RF gibi kısaltmalar kalır
      }
      // "Tek Kişilik Nevresim": yalnızca bir sözcüğün hemen ardından geleni küçült, "cm Yastık Kılıfı:" gibi yeni başlığı koru.
      const before = /(\p{L}+) $/u.exec(line.slice(0, at))?.[1];
      const label = known && LABELS.has(known) && /^\s?:/.test(line.slice(at + word.length));
      return known && !label && before && !UNITS.has(lower(before)) ? known : known ? capital(known) : word;
    })
    .replace(/(^[^\p{L}\p{N}]*|[.!?]\s+)(\p{Ll})/gu, (_, start: string, letter: string) => start + letter.toLocaleUpperCase("tr"));
}
// "Uyku Seti Yorgan: 155x215" gibi tek satıra yığılmış listelerde yeni kalemin başlığı.
const LABELS = new Set(["nevresim", "yorgan", "çarşaf", "yastık", "pike", "battaniye", "kumaş"]);
const UNITS = new Set(["cm", "mm", "gr", "kg", "adet", "ad", "lı", "li"]);

/** Ürün bilgisini satır satır aynı düzene sokar: bağıran satır cümle düzenine iner, eksik Türkçe harfler tamamlanır. */
export function tidyText(text: string): string {
  return text.split("\n").map(tidyLine).join("\n");
}
