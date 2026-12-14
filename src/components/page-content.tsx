"use client";

import { Suspense, useState, useSyncExternalStore, type ReactNode } from "react";

const subscribe = () => () => {};

/**
 * Site içinde gezerken içerik gelene kadar taslak gösterir. Sayfa doğrudan açıldığında (Google da böyle açar)
 * taslak yoktur: React 12 KB'ı geçen Suspense içeriğini HTML'in sonuna gizli koyar, `main` boş görünür.
 */
export function PageContent({ skeleton, children }: { skeleton: ReactNode; children: ReactNode }) {
  const navigated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  // İlk değer saklanır: sonradan değişirse sayfa baştan kurulur.
  const [withSkeleton] = useState(navigated);
  return withSkeleton ? <Suspense fallback={skeleton}>{children}</Suspense> : children;
}
