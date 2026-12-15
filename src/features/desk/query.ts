import { useCallback, useEffect, useRef, useState } from "react";

import { ApiError } from "@/api/client";

export function deskError(err: unknown, fallback = "Erreur inconnue"): string {
  if (err instanceof ApiError && err.message.trim()) return err.message;
  if (err instanceof Error && err.message.trim()) return err.message;
  return fallback;
}

type DeskQuery<T> = {
  data: T | null;
  loading: boolean;
  error: string | null;
  refreshing: boolean;
  reload: () => void;
  refresh: () => void;
  setData: (updater: (prev: T | null) => T | null) => void;
};

/** Chargement d'un écran admin/gestionnaire, indépendant du cache chauffeur. */
export function useDeskQuery<T>(fetcher: () => Promise<T>, deps: unknown[] = []): DeskQuery<T> {
  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });
  const [data, setDataState] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const key = JSON.stringify(deps);

  const run = useCallback((mode: "loading" | "refreshing") => {
    if (mode === "refreshing") setRefreshing(true);
    else setLoading(true);
    setError(null);
    void fetcherRef
      .current()
      .then((result) => setDataState(result))
      .catch((err: unknown) => setError(deskError(err)))
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }, []);

  useEffect(() => {
    let alive = true;
    void (async () => {
      await Promise.resolve();
      if (!alive) return;
      setLoading(true);
      setError(null);
      try {
        const result = await fetcherRef.current();
        if (alive) setDataState(result);
      } catch (err: unknown) {
        if (alive) setError(deskError(err));
      } finally {
        if (alive) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [key]);

  const setData = useCallback((updater: (prev: T | null) => T | null) => {
    setDataState((prev) => updater(prev));
  }, []);

  return { data, loading, error, refreshing, reload: () => run("loading"), refresh: () => run("refreshing"), setData };
}
