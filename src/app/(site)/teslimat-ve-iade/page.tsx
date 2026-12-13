import type { Metadata } from "next";
import { PageHeading } from "@/components/page-heading";
import { LegalText, shippingText, Withdrawal, WithdrawalExceptions } from "@/components/shop/contract";
import { getShop } from "@/lib/catalog";
import { site } from "@/lib/site";
import { whatsappLink } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Teslimat ve iade",
  description: "Türkiye'nin her yerine kargo, teslim süresi, 14 gün içinde iade ve değişim koşulları.",
  alternates: { canonical: "/teslimat-ve-iade" },
};

export default async function DeliveryPage() {
  const shop = await getShop();
  return (
    <>
      <PageHeading crumbs={[{ name: "Teslimat ve iade", href: "/teslimat-ve-iade" }]} title="Teslimat ve iade" />
      <div className="sayfa pb-24 lg:pb-36">
        <LegalText>
          <h2 className="mt-0!">Teslimat</h2>
          <ul>
            <li>Türkiye&apos;nin her yerine kargoyla gönderiyoruz{shop.carrier ? `. Anlaşmalı kargomuz ${shop.carrier}` : ""}.</li>
            <li>{shippingText(shop)}</li>
            <li>Ürünler, ödemeniz ulaştıktan sonra en geç {shop.deliveryDays} gün içinde elinizde olur.</li>
            <li>Kargoya verince takip linkini sipariş sayfanıza ekleriz.</li>
            <li>İsterseniz siparişinizi Balıkesir&apos;deki mağazamızdan da alabilirsiniz. Sipariş notuna yazmanız yeterli.</li>
          </ul>
          <p>Paketi teslim alırken kontrol edin. Hasarlıysa kargo görevlisine tutanak tutturun ve bize hemen yazın. Tutanak olmaması yasal haklarınızı ortadan kaldırmaz.</p>

          <h2>Sipariş iptali</h2>
          <p>Ödemeniz bize ulaşana kadar siparişinizi kendi sipariş sayfanızdan iptal edebilirsiniz. Ödeme yaptıysanız bize yazın, kargoya vermeden iptal edip paranızı iade edelim. Kargoya verdikten sonra aşağıdaki iade hakkını kullanabilirsiniz.</p>

          <h2>İade ve cayma hakkı</h2>
          <Withdrawal seller={shop} />
          <h3>İade edilemeyen ürünler</h3>
          <WithdrawalExceptions />

          <h2>Hatalı ya da kusurlu ürün</h2>
          <p>Yanlış, eksik ya da kusurlu ürün geldiyse fotoğrafını gönderin. Değişim, onarım, indirim ya da para iadesinden hangisini isterseniz onu yaparız, kargosu bize aittir.</p>

          <h2>Değişim</h2>
          <p>Başka bir renk ya da model isterseniz bize yazın. Ürünü iade alıp yenisini gönderelim.</p>
          <p>
            <a href={whatsappLink("Merhaba, siparişimle ilgili yazıyorum.")} target="_blank" rel="noopener noreferrer">
              WhatsApp&apos;tan yazın
            </a>
            , <a href={`tel:${site.phone.tel}`}>{site.phone.display}</a> numarasını arayın ya da <a href={`mailto:${site.email}`}>{site.email}</a> adresine e-posta gönderin.
          </p>
        </LegalText>
      </div>
    </>
  );
}
