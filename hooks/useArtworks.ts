import { useCallback, useEffect, useState } from "react";
import { Artwork, getRandomArtworks } from "../api/museum";
import { getLastFeedArtworks, saveLastFeedArtworks } from "../db/feedCache";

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

      const cachedItems: Artwork[] = await getLastFeedArtworks();
      if (cachedItems.length > 0) {
        setArtworks(cachedItems);
      }

      try {
        const result = await getRandomArtworks(limit);
        const nextItems = result.items ?? [];
        setArtworks(nextItems);
        setIsOfflineCache(false);
        setServerError(null);
        await saveLastFeedArtworks(nextItems);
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
