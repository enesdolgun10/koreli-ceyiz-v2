"use client";
import { useSyncExternalStore } from "react";

export type CartLine = { id: number; option: string; qty: number };

const KEY = "koreli_sepet";
export const MAX_QTY = 20;
const MAX_LINES = 50;
const EMPTY: CartLine[] = [];
let cachedRaw: string | null = null;
let cached: CartLine[] = EMPTY;
const listeners = new Set<() => void>();

const same = (a: CartLine, b: Pick<CartLine, "id" | "option">) => a.id === b.id && a.option === b.option;
const limit = (qty: number) => Math.min(MAX_QTY, Math.max(1, Math.trunc(qty)));

export function parseCart(raw: string | null): CartLine[] {
  if (!raw) return EMPTY;
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return EMPTY;
    return value
      .filter((v): v is CartLine => Number.isInteger(v?.id) && typeof v?.option === "string" && Number.isFinite(v?.qty))
      .map((v) => ({ id: v.id, option: v.option, qty: limit(v.qty) }))
      .slice(0, MAX_LINES);
  } catch {
    return EMPTY;
  }
}

/** Aynı ürün aynı seçenekle gelirse adedi artar. */
export function withLine(lines: CartLine[], line: CartLine): CartLine[] {
  return lines.some((l) => same(l, line)) ? lines.map((l) => (same(l, line) ? { ...l, qty: limit(l.qty + line.qty) } : l)) : [...lines, { ...line, qty: limit(line.qty) }].slice(0, MAX_LINES);
}

function read(): CartLine[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return cached; // Gizli modda depolama kapalı olabilir: sayfa açıkken bellekte tutulur.
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parseCart(raw);
  }
  return cached;
}

function write(next: CartLine[]) {
  cached = next;
  try {
    const raw = JSON.stringify(next);
    localStorage.setItem(KEY, raw);
    cachedRaw = raw;
  } catch {
    // Depolama yoksa sepet bu sekme kapanana kadar geçerli.
  }
  listeners.forEach((notify) => notify());
}

export const addToCart = (line: CartLine) => write(withLine(read(), line));
export const setQty = (line: CartLine, qty: number) => write(read().map((l) => (same(l, line) ? { ...l, qty: limit(qty) } : l)));
export const removeLine = (line: CartLine) => write(read().filter((l) => !same(l, line)));
export const clearCart = () => write(EMPTY);

function subscribe(notify: () => void) {
  listeners.add(notify);
  window.addEventListener("storage", notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", notify);
  };
}

export function useCart(): CartLine[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}
