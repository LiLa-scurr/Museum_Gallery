import { useCallback, useEffect, useState } from "react";
import { Artwork, getRandomArtworks } from "../api/museum";

export function useArtworks(initialLimit = 10) {
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadRandomArtworks = useCallback(
    async (limit = initialLimit) => {
      setLoading(true);
      setError(null);
      try {
        const result = await getRandomArtworks(limit);
        setArtworks(result.items ?? []);
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Could not load artworks";
        setArtworks([]);
        setError(message);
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
    reload: () => loadRandomArtworks(initialLimit),
  };
}