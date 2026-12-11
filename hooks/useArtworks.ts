import { useCallback, useEffect, useRef, useState } from "react";
import { friendlyErrorMessage, isAbortError } from "../api/errors";
import { Artwork, getRandomArtworks } from "../api/museum";
import { getLastFeedArtworks, saveLastFeedArtworks } from "../db/feedCache";

export function useArtworks(initialLimit = 10) {
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isOfflineCache, setIsOfflineCache] = useState<boolean>(false);

  // The running request, so a new load can cancel the old one (C8)
  const abortRef = useRef<AbortController | null>(null);

  const loadRandomArtworks = useCallback(
    async (limit = initialLimit) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setError(null);
      setServerError(null);

      const cachedItems: Artwork[] = await getLastFeedArtworks();
      if (controller.signal.aborted) return;
      if (cachedItems.length > 0) {
        setArtworks(cachedItems);
      }

      try {
        const result = await getRandomArtworks(limit, controller.signal);
        const nextItems = result.items ?? [];
        setArtworks(nextItems);
        setIsOfflineCache(false);
        setServerError(null);
        await saveLastFeedArtworks(nextItems);
      } catch (err: unknown) {
        if (isAbortError(err) || controller.signal.aborted) return;
        if (cachedItems.length > 0) {
          setServerError(
            friendlyErrorMessage(err, "Could not load new artworks.") +
              " Showing the artworks from your last visit."
          );
          setIsOfflineCache(true);
          setError(null);
        } else {
          const message = friendlyErrorMessage(err, "Could not load artworks.");
          setServerError(message);
          setIsOfflineCache(false);
          setArtworks([]);
          setError(message);
        }
      } finally {
        if (abortRef.current === controller) {
          setLoading(false);
        }
      }
    },
    [initialLimit]
  );

  useEffect(() => {
    loadRandomArtworks(initialLimit);
    return () => abortRef.current?.abort();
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
