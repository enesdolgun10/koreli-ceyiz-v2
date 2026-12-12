import type { Metadata } from "next";
import { PageHeading } from "@/components/page-heading";
import { PreInfo } from "@/components/shop/contract";
import { ShopClosed } from "@/components/shop/shop-closed";
import { getShop } from "@/lib/catalog";
import { CheckoutForm } from "./checkout-form";

export const metadata: Metadata = { title: "Siparişi tamamla", robots: { index: false }, alternates: { canonical: "/siparis" } };

export default async function CheckoutPage() {
  const shop = await getShop();
  return (
    <>
      <PageHeading crumbs={[{ name: "Sepet", href: "/sepet" }, { name: "Sipariş", href: "/siparis" }]} title="Siparişi tamamla" />
      <div className="sayfa min-h-[40svh] pb-24 lg:pb-36">
        {shop.open ? (
          <CheckoutForm shipping={{ shippingFee: shop.shippingFee, freeOver: shop.freeOver }} deliveryDays={shop.deliveryDays} preInfo={<PreInfo seller={shop} />} />
        ) : (
          <ShopClosed />
        )}
      </div>
    </>
  );
}
