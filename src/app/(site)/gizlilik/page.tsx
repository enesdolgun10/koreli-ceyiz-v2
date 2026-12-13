import type { Metadata } from "next";
import { PageHeading } from "@/components/page-heading";
import { LegalText, SellerDetails } from "@/components/shop/contract";
import { getShop } from "@/lib/catalog";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Gizlilik ve kişisel veriler",
  description: "Koreli Çeyiz hangi bilgilerinizi neden alır, kimlerle paylaşır, ne kadar saklar. KVKK aydınlatma metni ve çerezler.",
  alternates: { canonical: "/gizlilik" },
};

export default async function PrivacyPage() {
  const shop = await getShop();
  return (
    <>
      <PageHeading crumbs={[{ name: "Gizlilik", href: "/gizlilik" }]} title="Gizlilik ve kişisel veriler" />
      <div className="sayfa pb-24 lg:pb-36">
        <LegalText>
          <p className="mt-0!">Bu sayfa gizlilik politikamız ve 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamındaki aydınlatma metnimizdir.</p>

          <h2>Veri sorumlusu</h2>
          <SellerDetails seller={shop} />

          <h2>Hangi bilgileri, neden alıyoruz</h2>
          <ul>
            <li>Sipariş verirken: ad soyad, telefon, e-posta, teslimat adresi, sipariş içeriği ve notunuz. Siparişi hazırlamak, teslim etmek, fatura kesmek ve size ulaşmak için.</li>
            <li>Hesap açarsanız: e-posta adresiniz, şifrenizin okunamayan (özetlenmiş) hâli ve kaydettiğiniz teslimat adresi. Giriş yapabilmeniz, siparişlerinizi bir arada görmeniz ve adresinizi yeniden yazmamanız için. Hesap açmak zorunlu değildir.</li>
            <li>Bize WhatsApp, telefon ya da e-postayla yazdığınızda: paylaştığınız bilgiler. Sorunuzu yanıtlamak için.</li>
            <li>Siteyi gezerken: IP adresi ve tarayıcı türü gibi teknik kayıtlar. Güvenlik ve sitenin çalışması için.</li>
          </ul>
          <p>Bilgileri sipariş formu ve yazışmalar aracılığıyla elektronik ortamda alırız. Hukuki dayanağımız satış sözleşmesinin kurulması ve yerine getirilmesi, yasal yükümlülüklerimiz ve temel haklarınıza zarar vermeyen meşru menfaatimizdir. Bilgilerinizi reklam için kullanmayız, satmayız.</p>

          <h2>Kimlerle paylaşıyoruz</h2>
          <ul>
            <li>Kargo firmasıyla: ad, adres ve telefon.</li>
            <li>Mali müşavirimiz ve vergi idaresiyle: fatura bilgileri.</li>
            <li>Bankayla: ödeme ve iade için gerekli bilgiler.</li>
            <li>Sitenin altyapısını sağlayan firmalarla: site Vercel&apos;de, sipariş ve hesap kayıtları Supabase&apos;in Almanya&apos;daki sunucularında tutulur, hesap kodları, sipariş ve kargo bildirimleri Google&apos;ın e-posta hizmetiyle gönderilir. Bu nedenle bilgileriniz yurt dışında saklanır.</li>
            <li>Yasal olarak istendiğinde yetkili kurumlarla.</li>
          </ul>
          <p>Kart bilgisi almıyor ve saklamıyoruz.</p>

          <h2>Ne kadar saklıyoruz</h2>
          <p>Sipariş ve sözleşme kayıtlarını tüketici mevzuatı gereği en az 3 yıl, fatura kayıtlarını vergi ve ticaret mevzuatındaki süreler boyunca saklarız. Süre dolunca sileriz ya da kimliğinizle bağını koparırız.</p>
          <p>Hesabınızı ve kayıtlı adresinizi Hesabım sayfasından istediğiniz an silebilirsiniz. Verilmiş siparişlerin kaydı yukarıdaki süreler boyunca kalır.</p>

          <h2>Çerezler ve tarayıcı kaydı</h2>
          <p>Sitede reklam ya da izleme çerezi yok. Yalnızca hesabınıza giriş yaparsanız oturumunuzu açık tutan zorunlu bir çerez kullanırız, çıkış yapınca silinir. Sepetiniz ve favorileriniz yalnızca kendi tarayıcınızda durur, tarayıcı verilerini silince onlar da silinir.</p>

          <h2>Haklarınız</h2>
          <p>KVKK&apos;nın 11. maddesine göre şunları isteyebilirsiniz:</p>
          <ul>
            <li>Bilgilerinizin işlenip işlenmediğini, amacını ve kimlere aktarıldığını öğrenmek</li>
            <li>Eksik ya da yanlış bilgiyi düzelttirmek</li>
            <li>Koşulları oluştuğunda sildirmek ve bunu aktarılan kişilere bildirtmek</li>
            <li>Yalnızca otomatik sistemlerle yapılan inceleme sonucunda aleyhinize çıkan sonuca itiraz etmek</li>
            <li>Kanuna aykırı işleme nedeniyle uğradığınız zararın giderilmesini istemek</li>
          </ul>
          <p>
            İsteğinizi <a href={`mailto:${site.email}`}>{site.email}</a> adresine yazın, en geç 30 gün içinde ücretsiz yanıtlarız. Yanıtımız yeterli gelmezse Kişisel Verileri Koruma Kurulu&apos;na şikâyette bulunabilirsiniz.
          </p>
        </LegalText>
      </div>
    </>
  );
}
