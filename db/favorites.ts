import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Artwork } from "../api/museum";

const FAVORITES_KEY = "@museum_gallery:favorites";

export async function getFavorites(): Promise<Artwork[]> {
  try {
    const raw = await AsyncStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error("Failed to load favorites from db:", err);
    return [];
  }
}

export async function saveFavorites(favorites: Artwork[]): Promise<void> {
  try {
    await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  } catch (err) {
    console.error("Failed to save favorites to db:", err);
    throw err;
  }
}

export async function toggleFavorite(artwork: Artwork): Promise<Artwork[]> {
  const current = await getFavorites();
  const exists = current.some((item) => item.id === artwork.id);
  const updated = exists
    ? current.filter((item) => item.id !== artwork.id)
    : [artwork, ...current];

  await saveFavorites(updated);
  return updated;
}

export async function clearFavorites(): Promise<void> {
  await AsyncStorage.removeItem(FAVORITES_KEY);
}