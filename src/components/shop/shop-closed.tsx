import Link from "next/link";
import { whatsappLink } from "@/lib/whatsapp";

export function ShopClosed() {
  return (
    <div className="max-w-xl text-[1.0625rem] leading-relaxed">
      <p>Online sipariş şu an kapalı. Beğendiğiniz ürünü WhatsApp&apos;tan yazın, siparişinizi oradan alalım.</p>
      <div className="mt-7 flex flex-wrap gap-3">
        <a href={whatsappLink("Merhaba, sipariş vermek istiyorum.")} target="_blank" rel="noopener noreferrer" className="dugme dugme-whatsapp">
          WhatsApp&apos;tan yazın
        </a>
        <Link href="/koleksiyonlar" className="dugme dugme-acik">
          Koleksiyonları gör
        </Link>
      </div>
    </div>
  );
}
