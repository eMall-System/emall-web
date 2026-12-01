"use client";

import { useCallback, useEffect, useState } from "react";
import { shopAPI } from "./api";
import type { ShopDetails } from "./types";

// One fetch of GetShopByID per shop per page load, shared by the sidebar and pages.
const cache = new Map<number, Promise<ShopDetails>>();

function fetchShop(shopId: number, fresh = false) {
  if (fresh || !cache.has(shopId)) {
    const p = shopAPI.getShop(shopId);
    p.catch(() => cache.delete(shopId));
    cache.set(shopId, p);
  }
  return cache.get(shopId)!;
}

export function useShop(shopId: number) {
  const [shop, setShop] = useState<ShopDetails | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    (fresh = false) =>
      fetchShop(shopId, fresh).then(
        (s) => {
          setShop(s);
          setError(null);
        },
        (e: Error) => setError(e.message),
      ),
    [shopId],
  );

  useEffect(() => {
    void load();
  }, [load]);

  return { shop, error, reload: () => load(true) };
}

export function useShopName(shopId: number) {
  return useShop(shopId).shop?.dto?.shopName ?? null;
}
