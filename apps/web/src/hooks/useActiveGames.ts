"use client";

import { useEffect, useState } from "react";
import { OFFICIAL_GAMES, type GameCategory } from "@/data/games";

export type GameInfo = GameCategory;

const CLIENT_CACHE_TTL_MS = 30_000;

let cachedActiveGames: GameInfo[] | null = null;
let cachedAtMs = 0;
let inflightFetch: Promise<GameInfo[] | null> | null = null;

export function invalidateActiveGamesCache(): void {
  cachedActiveGames = null;
  cachedAtMs = 0;
  inflightFetch = null;
}

async function fetchActiveGamesFromApi(): Promise<GameInfo[] | null> {
  if (typeof window === "undefined" || typeof fetch !== "function") {
    return null;
  }

  if (inflightFetch) {
    return inflightFetch;
  }

  inflightFetch = fetch("/api/games", { cache: "no-store" })
    .then(async (res) => {
      if (!res.ok) return null;
      const json = await res.json();
      if (Array.isArray(json?.games) && json.games.length > 0) {
        const list = json.games as GameInfo[];
        cachedActiveGames = list;
        cachedAtMs = Date.now();
        return list;
      }
      return null;
    })
    .catch(() => null)
    .finally(() => {
      inflightFetch = null;
    });

  return inflightFetch;
}

/**
 * Hook klien untuk mengambil daftar cabang game aktif secara live dari public.games (/api/games).
 * Memulai dengan initialGames (SSR) atau fallback OFFICIAL_GAMES tanpa kedip (zero flicker),
 * menggunakan cache ringan 30 detik di memori browser, lalu menyinkronkan pembaruan dari Admin.
 */
export function useActiveGames(initialGames?: GameInfo[]): {
  games: GameInfo[];
  loading: boolean;
} {
  const hasValidInitial = Boolean(initialGames && initialGames.length > 0);

  const [games, setGames] = useState<GameInfo[]>(() => {
    if (hasValidInitial && initialGames) return initialGames;
    if (cachedActiveGames && cachedActiveGames.length > 0) return cachedActiveGames;
    return OFFICIAL_GAMES;
  });

  const [loading, setLoading] = useState<boolean>(() => !hasValidInitial && !cachedActiveGames);

  useEffect(() => {
    if (initialGames && initialGames.length > 0) {
      setGames(initialGames);
      if (!cachedActiveGames) {
        cachedActiveGames = initialGames;
        cachedAtMs = Date.now();
      }
    }
  }, [initialGames]);

  useEffect(() => {
    let active = true;

    const freshNow =
      cachedActiveGames &&
      cachedActiveGames.length > 0 &&
      Date.now() - cachedAtMs < CLIENT_CACHE_TTL_MS;

    if (freshNow && cachedActiveGames) {
      setGames(cachedActiveGames);
      setLoading(false);
      return () => {
        active = false;
      };
    }

    if (!hasValidInitial) {
      setLoading(true);
    }

    fetchActiveGamesFromApi().then((freshGames) => {
      if (!active) return;
      if (freshGames && freshGames.length > 0) {
        setGames(freshGames);
      }
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [hasValidInitial]);

  return { games, loading };
}
