import type { Metadata } from "next";
import { PageHeading } from "@/components/page-heading";
import { ShopClosed } from "@/components/shop/shop-closed";
import { getShop } from "@/lib/catalog";
import { CartView } from "./cart-view";

export const metadata: Metadata = { title: "Sepetiniz", robots: { index: false }, alternates: { canonical: "/sepet" } };

export default async function CartPage() {
  const { open, shippingFee, freeOver } = await getShop();
  return (
    <>
      <PageHeading crumbs={[{ name: "Sepet", href: "/sepet" }]} title="Sepetiniz" />
      <div className="sayfa min-h-[40svh] pb-24 lg:pb-36">{open ? <CartView shipping={{ shippingFee, freeOver }} /> : <ShopClosed />}</div>
    </>
  );
}
