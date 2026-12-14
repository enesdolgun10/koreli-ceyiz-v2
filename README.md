# Koreli Çeyiz

Balıkesir'deki Koreli Çeyiz mağazasının vitrini, online siparişi ve yönetim paneli.

Site yayında: [www.koreliceyiz.com](https://www.koreliceyiz.com). Online sipariş yeni ürünler yüklenince açılacak, şimdilik siparişler WhatsApp'tan alınıyor.

![Ana sayfa: kanaviçe bordürlü havlu ve "Bir ömür serilecek çeyizler" başlığı](docs/ekran/ana-sayfa.webp)

## Site

Açılışta ekranı bir havlu kaplar. Sayfa kaydırıldıkça kalkar, altından fotoğraf çıkar.

![Havlu kalkarken dantel ucu ve altındaki fotoğraf görünür](docs/ekran/havlu-kalkarken.webp)

- Koleksiyonlar, markaya göre süzme ve Türkçe karaktersiz yazılsa da bulan arama
- Renk seçimi: renk seçilince fotoğraf da değişir
- Favoriler, WhatsApp'tan bilgi alma ve mağaza bilgileri
- Sepet, üye olmadan sipariş, havale ile ödeme, kargo takibi ve iptal
- İsteğe bağlı müşteri hesabı: kayıtlı adres ve geçmiş siparişler

| Koleksiyonlar | Kategori |
| --- | --- |
| ![Koleksiyon listesi](docs/ekran/koleksiyonlar.webp) | ![Marka etiketli ürün kartları](docs/ekran/kategori.webp) |

![Ürün sayfası](docs/ekran/urun.webp)

### Telefonda

![Telefonda ana sayfa, kategori, ürün sayfası ve yönetim paneli](docs/ekran/telefon.webp)

## Yönetim paneli

Telefondan kullanılacak şekilde hazırlandı.

- Fotoğraf yüklerken kırpma, boşluk temizleme, ışık ve renk düzeltme
- Ürün adı ve açıklamada yazım düzeltme, marka listesi, fotoğrafa göre renk
- Stok adedi: siparişte düşer, iptalde geri eklenir
- Bir aydır güncellenmeyen fiyatlar için uyarı ve listeden hızlı güncelleme
- Sipariş takibi, yazdırma, müşteriye kargo ve iptal e-postası

| Fiyat kontrolü | Ürün düzenleme |
| --- | --- |
| ![Fiyatı eskiyen ürünler](docs/ekran/panel-fiyat-kontrolu.webp) | ![Ürün formunda fotoğraflar](docs/ekran/panel-urun.webp) |

Kategori ve panel görüntülerindeki marka, stok ve tarihler örnektir.

## Nasıl çalışır

| Parça | Kullanılan |
| --- | --- |
| Uygulama | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| Veri, oturum, görseller | Supabase (Postgres, Auth, Storage) |
| Yayın | Vercel. `main` dalına gönderilen her değişiklik yayına çıkar |
| E-posta | Gmail SMTP, Vercel Workflow ile yeniden deneme |
| Test | Vitest, Playwright |

Sayfalar durağandır, panelden kayıt gelince yenilenir. Fiyat, stok ve kargo ücreti sipariş anında veritabanından okunur. Yetkiler veritabanındaki RLS kurallarıyla korunur.

## Kurulum

1. `npm install`
2. `.env.example` dosyasını `.env.local` adıyla kopyalayıp doldurun. `.env.local` depoya eklenmez.
3. `npm run dev`

`npm run dev` gerçek Supabase projesine bağlanır. Gerçek veriye dokunmadan denemek için `npm run mock` çalışırken ikinci bir terminalde `npm run build:mock`, ardından `npm run start:mock` çalıştırın. Site `http://127.0.0.1:3100` adresinde açılır.

## Testler

| Komut | İş |
| --- | --- |
| `npm test` | Birim testleri |
| `npm run test:e2e` | Tarayıcı testleri. Kurulu Microsoft Edge ile çalışır, gerçek veriye bağlanmaz |
| `npm run typecheck` | Tür denetimi |
| `npm run lint` | Kod denetimi |

Veritabanı değişiklikleri `supabase/migrations/`, yetki ve sipariş kurallarının denemeleri `supabase/tests/` içindedir.

