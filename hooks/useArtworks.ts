import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";
import { Artwork, getRandomArtworks } from "../api/museum";

const LAST_ARTWORKS_KEY = "@museum_gallery:last_artworks";

function formatServerError(err: unknown): string {
  if (err instanceof Error && err.message.trim().length > 0) {
    return `Museum server unreachable (${err.message}). Please try again later.`;
  }
  return "Museum server is currently unreachable. Please try again later.";
}

export function useArtworks(initialLimit = 10) {
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isOfflineCache, setIsOfflineCache] = useState<boolean>(false);

  const loadRandomArtworks = useCallback(
    async (limit = initialLimit) => {
      setLoading(true);
      setError(null);
      setServerError(null);

      let cachedItems: Artwork[] = [];
      try {
        const raw = await AsyncStorage.getItem(LAST_ARTWORKS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            cachedItems = parsed;
            setArtworks(parsed);
          }
        }
      } catch {
        // Cache-Lesefehler ignorieren
      }

      try {
        const result = await getRandomArtworks(limit);
        const nextItems = result.items ?? [];
        setArtworks(nextItems);
        setIsOfflineCache(false);
        setServerError(null);
        await AsyncStorage.setItem(LAST_ARTWORKS_KEY, JSON.stringify(nextItems));
      } catch (err: unknown) {
        const friendlyMessage = formatServerError(err);
        setServerError(friendlyMessage);
        if (cachedItems.length > 0) {
          setIsOfflineCache(true);
          setError(null);
        } else {
          setIsOfflineCache(false);
          setArtworks([]);
          setError(friendlyMessage);
        }
      } finally {
        setLoading(false);
      }
    },
    [initialLimit]
  );

  useEffect(() => {
    loadRandomArtworks(initialLimit);
  }, [loadRandomArtworks, initialLimit]);

  return {
    artworks,
    loading,
    error,
    serverError,
    isOfflineCache,
    reload: () => loadRandomArtworks(initialLimit),
  };
}