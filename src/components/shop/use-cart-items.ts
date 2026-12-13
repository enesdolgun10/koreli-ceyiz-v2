"use client";
import { MAX_QTY, useCart, type CartLine } from "@/lib/cart";
import { useSearchIndex, type SearchItem } from "@/lib/search-index";
import { orderTotals, type Seller } from "@/lib/shop";

export type CartRow = { line: CartLine; item: SearchItem | undefined; available: boolean; /** Bu satırda en çok kaç adet olabilir. */ max: number; short: boolean };
export type Shipping = Pick<Seller, "shippingFee" | "freeOver">;

/** Sepetteki numaraları güncel ad, fotoğraf ve fiyatla birleştirir. */
export function useCartItems(shipping: Shipping) {
  const cart = useCart();
  const { status, items } = useSearchIndex(cart.length > 0);
  const rows: CartRow[] = cart.map((line) => {
    const item = items.find((i) => i.id === line.id);
    // Aynı ürünün diğer renkleri de aynı stoktan düşer.
    const others = cart.reduce((sum, l) => sum + (l.id === line.id && l !== line ? l.qty : 0), 0);
    const left = (item?.stock ?? Infinity) - others;
    return { line, item, available: !!item?.inStock, max: Math.max(1, Math.min(MAX_QTY, left)), short: !!item?.inStock && line.qty > left };
  });
  const buyable = rows.flatMap(({ line, item, available }) => (item && available ? [{ price: item.price, qty: line.qty }] : []));
  return { status: cart.length ? status : ("ready" as const), rows, blocked: rows.some((row) => !row.available || row.short), totals: orderTotals(buyable, shipping) };
}
