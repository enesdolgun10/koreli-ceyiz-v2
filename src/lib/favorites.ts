"use client";
import { useSyncExternalStore } from "react";

// Eski sitenin anahtarı: aynı alan adında müşterilerin favorileri kaybolmaz (ürün numaraları da korunuyor).
const KEY = "koreli_favorites";
const EMPTY: number[] = [];
let cachedRaw: string | null = null;
let cached: number[] = EMPTY;
const listeners = new Set<() => void>();

export function parseFavorites(raw: string | null): number[] {
  if (!raw) return EMPTY;
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? [...new Set(value.filter((v): v is number => Number.isInteger(v)))] : EMPTY;
  } catch {
    return EMPTY;
  }
}

function read(): number[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return cached; // Gizli modda depolama kapalı olabilir: sayfa açıkken bellekte tutulur.
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parseFavorites(raw);
  }
  return cached;
}

function write(next: number[]) {
  const raw = JSON.stringify(next);
  cached = next;
  try {
    localStorage.setItem(KEY, raw);
    cachedRaw = raw;
  } catch {
    // Depolama yoksa favoriler bu sekme kapanana kadar geçerli.
  }
  listeners.forEach((notify) => notify());
}

export function toggleFavorite(id: number) {
  const current = read();
  write(current.includes(id) ? current.filter((x) => x !== id) : [...current, id]);
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  window.addEventListener("storage", notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", notify);
  };
}

export function useFavorites(): number[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}
