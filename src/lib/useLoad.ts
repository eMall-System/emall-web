"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Runs `fn` on mount (and when `deps` change), exposing data/loading/error and a reload().
 * `pollMs` re-runs it quietly in the background while the tab is visible.
 */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[], pollMs?: number) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const reload = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      setData(await fnRef.current());
      setError(null);
    } catch (e) {
      if (!quiet) setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      if (!quiet) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    if (!pollMs) return;
    const t = setInterval(() => document.visibilityState === "visible" && void reload(true), pollMs);
    return () => clearInterval(t);
  }, [reload, pollMs]);

  return { data, setData, loading, error, reload };
}
