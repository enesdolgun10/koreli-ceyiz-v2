"use client";
import { useEffect, useState } from "react";
import type { ProductCardData } from "./catalog";

export type SearchItem = ProductCardData & { category: string; stock: number | null; optionImages: Record<string, string> };
export type IndexState = { status: "loading" | "ready" | "error"; items: SearchItem[] };

let request: Promise<SearchItem[]> | null = null;

function load() {
  request ??= fetch("/arama-dizini")
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json() as Promise<SearchItem[]>;
    })
    .catch((error) => {
      request = null; // Bir sonraki denemede yeniden istensin.
      throw error;
    });
  return request;
}

/** Sipariş stoğu değiştirir: sonraki sayfa dizini yeniden istesin. */
export function forgetSearchIndex() {
  request = null;
}

/** Ürün dizinini yalnızca gerektiğinde, sayfa başına bir kez indirir. */
export function useSearchIndex(enabled: boolean): IndexState {
  const [state, setState] = useState<IndexState>({ status: "loading", items: [] });
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    load().then(
      (items) => active && setState({ status: "ready", items }),
      () => active && setState({ status: "error", items: [] }),
    );
    return () => {
      active = false;
    };
  }, [enabled]);
  return state;
}
