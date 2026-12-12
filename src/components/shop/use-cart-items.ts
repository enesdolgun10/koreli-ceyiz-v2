"use client";
import { useCart, type CartLine } from "@/lib/cart";
import { useSearchIndex, type SearchItem } from "@/lib/search-index";
import { orderTotals, type Seller } from "@/lib/shop";

export type CartRow = { line: CartLine; item: SearchItem | undefined; available: boolean };
export type Shipping = Pick<Seller, "shippingFee" | "freeOver">;

/** Sepetteki numaraları güncel ad, fotoğraf ve fiyatla birleştirir. */
export function useCartItems(shipping: Shipping) {
  const cart = useCart();
  const { status, items } = useSearchIndex(cart.length > 0);
  const rows: CartRow[] = cart.map((line) => {
    const item = items.find((i) => i.id === line.id);
    return { line, item, available: !!item?.inStock };
  });
  const buyable = rows.flatMap(({ line, item, available }) => (item && available ? [{ price: item.price, qty: line.qty }] : []));
  return { status: cart.length ? status : ("ready" as const), rows, blocked: rows.some((row) => !row.available), totals: orderTotals(buyable, shipping) };
}
