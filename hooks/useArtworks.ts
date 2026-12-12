import { useCallback, useEffect, useRef, useState } from "react";
import {
  friendlyErrorMessage,
  isAbortError,
  stillFailingMessage,
} from "../api/errors";
import { Artwork, getRandomArtworks } from "../api/museum";
import { getLastFeedArtworks, saveLastFeedArtworks } from "../db/feedCache";

export function useArtworks(initialLimit = 10) {
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isOfflineCache, setIsOfflineCache] = useState<boolean>(false);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);

  // Always the current list, for "Load More" (which ids are already shown)
  const artworksRef = useRef<Artwork[]>([]);
  artworksRef.current = artworks;

  // True after a failed load, so a failed Retry gets the "still" message
  const failedBeforeRef = useRef<boolean>(false);

  // The running request, so a new load can cancel the old one (C8)
  const abortRef = useRef<AbortController | null>(null);

  const loadRandomArtworks = useCallback(
    async (limit = initialLimit) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setLoadingMore(false);
      setLoadMoreError(null);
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
        failedBeforeRef.current = false;
        await saveLastFeedArtworks(nextItems);
      } catch (err: unknown) {
        if (isAbortError(err) || controller.signal.aborted) return;
        const retried = failedBeforeRef.current;
        failedBeforeRef.current = true;
        if (cachedItems.length > 0) {
          setServerError(
            (retried
              ? stillFailingMessage(err)
              : friendlyErrorMessage(err, "Could not load new artworks.")) +
              " Showing the artworks from your last visit. Your saved works are in the Menu."
          );
          setIsOfflineCache(true);
          setError(null);
        } else {
          const message = retried
            ? stillFailingMessage(err) + " Your saved works are in the Menu."
            : friendlyErrorMessage(err, "Could not load artworks.");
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

  // "Load More": adds new random artworks under the ones already shown (like in Search)
  const loadMore = useCallback(async () => {
    if (loading || loadingMore) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoadingMore(true);
    setLoadMoreError(null);

    try {
      const shown = artworksRef.current;
      const result = await getRandomArtworks(
        initialLimit,
        controller.signal,
        new Set(shown.map((item) => item.id))
      );
      const merged = [...shown, ...(result.items ?? [])];
      setArtworks(merged);
      setIsOfflineCache(false);
      setServerError(null);
      await saveLastFeedArtworks(merged);
    } catch (err: unknown) {
      if (isAbortError(err) || controller.signal.aborted) return;
      setLoadMoreError(friendlyErrorMessage(err, "Could not load more artworks."));
    } finally {
      if (abortRef.current === controller) {
        setLoadingMore(false);
      }
    }
  }, [loading, loadingMore, initialLimit]);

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
    loadingMore,
    loadMoreError,
    loadMore,
    reload: () => loadRandomArtworks(initialLimit),
  };
}
