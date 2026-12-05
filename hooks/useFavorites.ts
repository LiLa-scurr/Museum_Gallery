import { useCallback, useEffect, useState } from "react";
import type { Artwork } from "../api/museum";
import { getFavorites, toggleFavorite as toggleFavoriteInDb } from "../db/favorites";

export function useFavorites() {
  const [favorites, setFavorites] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const loadFavorites = useCallback(async () => {
    setLoading(true);
    try {
      const items = await getFavorites();
      setFavorites(items);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFavorites();
  }, [loadFavorites]);

  const toggleFavorite = useCallback(async (artwork: Artwork) => {
    const updated = await toggleFavoriteInDb(artwork);
    setFavorites(updated);
  }, []);

  const isFavorite = useCallback(
    (id: number) => favorites.some((item) => item.id === id),
    [favorites]
  );

  return { favorites, loading, toggleFavorite, isFavorite, reload: loadFavorites };
}