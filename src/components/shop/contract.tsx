import type { ReactNode } from "react";
import { formatPrice } from "@/lib/price";
import { formatIban, type Seller } from "@/lib/shop";
import { site } from "@/lib/site";
import type { CustomerOrder } from "@/lib/supabase/database.types";

type Props = { seller: Seller; order?: CustomerOrder };

const { street, postalCode, district, city } = site.address;
export const storeAddress = `${street}, ${postalCode} ${district} / ${city}`;
export const sellerName = (seller: Seller) => seller.title || `${site.name} (${site.owner})`;

const date = (value: string) => new Date(value).toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "long", year: "numeric" });

/** Yasal metinlerin ortak biçimi. Yönetmelik en az 12 punto (16 piksel) ister, yazı küçültülmez. */
export function LegalText({ children }: { children: ReactNode }) {
  return (
    <div className="max-w-[68ch] text-base leading-relaxed [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-12 [&_h2]:font-display [&_h2]:text-3xl [&_h3]:mt-7 [&_h3]:font-semibold [&_li]:mt-1.5 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
      {children}
    </div>
  );
}

export function SellerDetails({ seller }: { seller: Seller }) {
  return (
    <ul>
      <li>Unvan: {sellerName(seller)}</li>
      <li>Adres: {storeAddress}</li>
      <li>Telefon: {site.phone.display}</li>
      <li>E-posta: {site.email}</li>
      {seller.taxNo && (
        <li>
          Vergi dairesi ve numarası: {seller.taxOffice} {seller.taxNo}
        </li>
      )}
      {seller.mersis && <li>MERSİS numarası: {seller.mersis}</li>}
    </ul>
  );
}

export function shippingText({ shippingFee, freeOver }: Pick<Seller, "shippingFee" | "freeOver">) {
  if (shippingFee === null) return "Kargo ücreti sipariş onaylanmadan önce ayrıca yazılı olarak bildirilir.";
  if (shippingFee === 0) return "Kargo ücretsizdir.";
  return `Kargo ücreti sipariş başına ${formatPrice(shippingFee)}.${freeOver === null ? "" : ` ${formatPrice(freeOver)} ve üzeri siparişlerde kargo ücretsizdir.`}`;
}

function OrderLines({ order }: { order: CustomerOrder }) {
  return (
    <ul>
      {order.items.map((item) => (
        <li key={`${item.id}-${item.option}`}>
          {item.name}
          {item.option && `, ${item.option}`}: {item.qty} adet x {formatPrice(item.price)}
        </li>
      ))}
      <li>Kargo: {order.shipping === 0 ? "ücretsiz" : formatPrice(order.shipping)}</li>
      <li>Ödenecek toplam, KDV dahil: {formatPrice(order.total)}</li>
    </ul>
  );
}

export function Withdrawal({ seller }: { seller: Seller }) {
  return (
    <>
      <p>Ürünü teslim aldığınız günden başlayarak 14 gün içinde, neden göstermeden ve ceza ödemeden sözleşmeden cayabilirsiniz. Teslimattan önce de cayabilirsiniz.</p>
      <ul>
        <li>
          Cayma isteğinizi bu süre içinde {site.email} adresine ya da {storeAddress} adresine yazılı olarak bildirin. WhatsApp&apos;tan yazmanız da yeterlidir.
        </li>
        <li>Bildirimden sonra 14 gün içinde ürünü geri gönderin.</li>
        <li>
          {seller.carrier
            ? `İadeyi ${seller.carrier} ile, karşı ödemeli gönderin. İade kargosu için sizden ücret alınmaz. Bulunduğunuz yerde ${seller.carrier} şubesi yoksa ürünü ek ücret almadan biz aldırırız.`
            : "İade kargosu için sizden ücret alınmaz. Hangi kargoyla göndereceğinizi bildiriminize yanıt verirken yazarız."}
        </li>
        <li>Ödediğiniz tutarın tamamını, ilk teslimat kargosu dahil, ürünü kargoya verdiğiniz günden başlayarak en geç 14 gün içinde, ödeme yaptığınız yolla ve tek seferde iade ederiz. Teslimattan önce cayarsanız süre bildiriminizin bize ulaştığı gün başlar.</li>
      </ul>
    </>
  );
}

export function WithdrawalExceptions() {
  return (
    <ul>
      <li>Ambalajı, bandı ya da koruyucu paketi teslimden sonra açılmış olan ve sağlık ya da hijyen açısından iadesi uygun olmayan ürünler.</li>
      <li>İsteğinize göre özel ölçüde hazırlatılan ürünler.</li>
    </ul>
  );
}

const complaints = (
  <p>
    Şikâyet ve itirazlarınız için önce bize yazın. Çözemezsek, Ticaret Bakanlığı&apos;nın her yıl duyurduğu parasal sınırlara göre oturduğunuz ya da alışveriş yaptığınız yerdeki Tüketici Hakem Heyeti&apos;ne, sınırın üstünde zorunlu arabuluculuktan sonra Tüketici Mahkemesi&apos;ne başvurabilirsiniz.
  </p>
);

export function PreInfo({ seller, order }: Props) {
  return (
    <LegalText>
      <h3>1. Satıcı</h3>
      <SellerDetails seller={seller} />
      <h3>2. Ürünler ve toplam tutar</h3>
      {order ? <OrderLines order={order} /> : <p>Ürünlerin adı, seçeneği, adedi ve fiyatı ile vergiler ve kargo dahil ödenecek toplam, siparişi onaylamadan önce sipariş özetinde yazar. Ürünlerin temel özellikleri kendi sayfalarındadır. {shippingText(seller)}</p>}
      <h3>3. Ödeme</h3>
      <p>Ödeme havale ya da EFT ile yapılır. Hesap bilgileri siparişten hemen sonra gösterilir. Siparişi onaylamanız ödeme yükümlülüğü doğurur.</p>
      <h3>4. Teslimat</h3>
      <p>
        Türkiye&apos;nin her yerine kargoyla göndeririz. Ürünler, ödemeniz bize ulaştıktan sonra en geç {seller.deliveryDays} gün içinde verdiğiniz adrese teslim edilir. Bu süre, siparişin bize ulaşmasından başlayarak hiçbir durumda 30 günü geçmez.
      </p>
      <h3>5. Cayma hakkı</h3>
      <Withdrawal seller={seller} />
      <h3>6. Cayma hakkının olmadığı durumlar</h3>
      <WithdrawalExceptions />
      <p>Ayıplı ürünlerdeki yasal haklarınız bu durumlarda da geçerlidir.</p>
      <h3>7. Şikâyet ve başvuru</h3>
      {complaints}
    </LegalText>
  );
}

export function Contract({ seller, order }: Props) {
  return (
    <LegalText>
      <h2>Mesafeli satış sözleşmesi</h2>
      <h3>1. Taraflar</h3>
      <p>Satıcı:</p>
      <SellerDetails seller={seller} />
      <p>Alıcı:</p>
      {order ? (
        <ul className="[overflow-wrap:anywhere]">
          <li>Ad soyad: {order.customer_name}</li>
          <li>
            Teslimat adresi: {order.address}, {order.district} / {order.city}
          </li>
          <li>Telefon: +{order.phone}</li>
          <li>E-posta: {order.email}</li>
        </ul>
      ) : (
        <p>Sipariş formunda adı, adresi, telefonu ve e-postası yazan kişidir.</p>
      )}
      <h3>2. Konu</h3>
      <p>
        Bu sözleşme, alıcının {site.url.replace(/^https?:\/\/(www\.)?/, "")} üzerinden verdiği siparişteki ürünlerin satışı ve teslimi için tarafların hak ve yükümlülüklerini belirler. 6502 sayılı Tüketicinin Korunması Hakkında Kanun ve Mesafeli Sözleşmeler Yönetmeliği uygulanır.
      </p>
      <h3>3. Ürünler ve tutar</h3>
      {order ? (
        <>
          <p>
            Sipariş numarası {order.id}, tarih {date(order.created_at)}.
          </p>
          <OrderLines order={order} />
        </>
      ) : (
        <p>Ürünlerin adı, seçeneği, adedi, birim fiyatı, kargo ücreti ve KDV dahil toplam tutarı sipariş özetinde yazar ve bu sözleşmenin parçasıdır. {shippingText(seller)}</p>
      )}
      <h3>4. Ödeme</h3>
      <p>
        Alıcı toplam tutarı havale ya da EFT ile satıcının hesabına öder{order && seller.iban ? ` (IBAN: ${formatIban(seller.iban)})` : ""}. Ödeme, sipariş gününden sonraki 3 iş günü içinde satıcıya ulaşmazsa satıcı siparişi iptal edebilir. Alıcı da ödemesi satıcıya ulaşana kadar siparişini sipariş sayfasından ücretsiz iptal edebilir.
      </p>
      <h3>5. Teslimat</h3>
      <ul>
        <li>Ürünler, ödeme satıcıya ulaştıktan sonra en geç {seller.deliveryDays} gün içinde teslim edilir. Süre, siparişin satıcıya ulaşmasından başlayarak 30 günü geçemez.</li>
        <li>Satıcı bu sürede teslim edemezse alıcı sözleşmeyi feshedebilir. Ödenen tutarın tamamı 14 gün içinde yasal faiziyle iade edilir.</li>
        <li>Ürün tükenir ve gönderilemezse satıcı bunu öğrendiği günden başlayarak 3 gün içinde bildirir, ödemeyi en geç 14 gün içinde iade eder.</li>
        <li>Ürün alıcıya ya da alıcının gösterdiği kişiye teslim edilene kadar oluşan kayıp ve hasardan satıcı sorumludur.</li>
      </ul>
      <h3>6. Cayma hakkı</h3>
      <Withdrawal seller={seller} />
      <p>Aşağıdaki ürünlerde cayma hakkı kullanılamaz:</p>
      <WithdrawalExceptions />
      <p>Alıcı, ürünü cayma süresi içinde özelliklerine uygun kullandıysa oluşan olağan değişikliklerden sorumlu değildir.</p>
      <h3>7. Ayıplı ürün</h3>
      <p>Ürün ayıplı çıkarsa alıcı; sözleşmeden dönme, ayıp oranında indirim, ücretsiz onarım ya da ayıpsız benzeriyle değiştirme haklarından birini kullanabilir.</p>
      <h3>8. Uyuşmazlık</h3>
      {complaints}
      <h3>9. Yürürlük</h3>
      <p>Alıcı, ön bilgilendirme formunu ve bu sözleşmeyi okuyup elektronik ortamda onayladığında ve sipariş satıcıya ulaştığında sözleşme kurulur. Sipariş sayfasında alıcının erişimine açık kalır.</p>
    </LegalText>
  );
}
