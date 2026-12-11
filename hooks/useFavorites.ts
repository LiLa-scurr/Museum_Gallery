// hooks/useFavorites.ts
import { useCallback, useEffect, useState } from "react";
import type { Artwork } from "../api/museum";
import {
    getFavorites,
    toggleFavorite as toggleFavoriteInDb,
    type SavedArtwork,
} from "../db/favorites";

export function useFavorites() {
  const [favorites, setFavorites] = useState<SavedArtwork[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [saveError, setSaveError] = useState<string | null>(null);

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
    try {
      const updated = await toggleFavoriteInDb(artwork);
      setFavorites(updated);
    } catch {
      // Errors are the system's problem: tell the user, keep the old list (C4)
      setSaveError(
        `"${artwork.title}" could not be saved or removed. Please try again.`
      );
    }
  }, []);

  const clearSaveError = useCallback(() => setSaveError(null), []);

  const isFavorite = useCallback(
    (id: number) => favorites.some((item) => item.id === id),
    [favorites]
  );

  const getSavedImageUri = useCallback(
    (id: number): string | null => {
      const found = favorites.find((item) => item.id === id);
      if (!found) return null;
      return found.localImageUri ?? found.imageUrl ?? null;
    },
    [favorites]
  );

  return {
    favorites,
    loading,
    toggleFavorite,
    saveError,
    clearSaveError,
    isFavorite,
    getSavedImageUri,
    reload: loadFavorites,
  };
}