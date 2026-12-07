// db/favorites.ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Directory, File, Paths } from "expo-file-system";
import type { Artwork } from "../api/museum";

export interface SavedArtwork extends Artwork {
  localImageUri?: string | null;
}

const FAVORITES_KEY = "@museum_gallery:favorites";
const FAVORITES_DIR = new Directory(Paths.document, "favorites");

async function downloadImageLocally(
  id: number,
  imageUrl: string | null
): Promise<string | null> {
  if (!imageUrl) return null;
  try {
    if (!FAVORITES_DIR.exists) {
      FAVORITES_DIR.create({ intermediates: true });
    }
    const targetFile = new File(FAVORITES_DIR, `${id}.jpg`);
    const downloaded = await File.downloadFileAsync(imageUrl, targetFile);
    return downloaded.exists ? downloaded.uri : null;
  } catch (err) {
    console.warn("Failed to download image locally:", err);
    return null;
  }
}

async function deleteLocalImage(localUri?: string | null): Promise<void> {
  if (!localUri) return;
  try {
    const file = new File(localUri);
    if (file.exists) {
      file.delete();
    }
  } catch {
    // Ignorieren, falls Datei bereits fehlt
  }
}

export async function getFavorites(): Promise<SavedArtwork[]> {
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

export async function saveFavorites(favorites: SavedArtwork[]): Promise<void> {
  try {
    await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  } catch (err) {
    console.error("Failed to save favorites to db:", err);
    throw err;
  }
}

export async function toggleFavorite(artwork: Artwork): Promise<SavedArtwork[]> {
  const current = await getFavorites();
  const existing = current.find((item) => item.id === artwork.id);

  if (existing) {
    await deleteLocalImage(existing.localImageUri);
    const updated = current.filter((item) => item.id !== artwork.id);
    await saveFavorites(updated);
    return updated;
  }

  const localImageUri = await downloadImageLocally(artwork.id, artwork.imageUrl);
  const newEntry: SavedArtwork = { ...artwork, localImageUri };
  const updated = [newEntry, ...current];
  await saveFavorites(updated);
  return updated;
}

export async function clearFavorites(): Promise<void> {
  const current = await getFavorites();
  await Promise.all(current.map((item) => deleteLocalImage(item.localImageUri)));
  await AsyncStorage.removeItem(FAVORITES_KEY);
}