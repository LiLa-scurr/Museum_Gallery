// hooks/useFavorites.ts
import { useCallback, useEffect, useRef, useState } from "react";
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
  // Artworks that are being saved or removed right now. More taps on them are ignored (BT-4).
  const [busyIds, setBusyIds] = useState<Record<number, boolean>>({});
  const busyRef = useRef<Set<number>>(new Set());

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
    if (busyRef.current.has(artwork.id)) {
      if (__DEV__) console.log(`[BT-4] tap on ${artwork.id} ignored: still saving`);
      return;
    }
    if (__DEV__) console.log(`[BT-4] SAVE/SAVED tapped for ${artwork.id}`);
    busyRef.current.add(artwork.id);
    setBusyIds((prev) => ({ ...prev, [artwork.id]: true }));
    try {
      const updated = await toggleFavoriteInDb(artwork);
      setFavorites(updated);
    } catch {
      // Errors are the system's problem: tell the user, keep the old list (C4)
      setSaveError(
        `"${artwork.title}" could not be saved or removed. Please try again.`
      );
    } finally {
      busyRef.current.delete(artwork.id);
      setBusyIds((prev) => {
        const next = { ...prev };
        delete next[artwork.id];
        return next;
      });
    }
  }, []);

  const isSaving = useCallback((id: number) => Boolean(busyIds[id]), [busyIds]);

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
    isSaving,
    getSavedImageUri,
    reload: loadFavorites,
  };
}