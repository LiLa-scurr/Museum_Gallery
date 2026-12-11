// db/favorites.ts – saved works in SQLite (Drizzle) + local image files
import { desc, eq } from "drizzle-orm";
import { Directory, File, Paths } from "expo-file-system";
import type { Artwork } from "../api/museum";
import { db } from "./client";
import { favorites as favoritesTable } from "./schema";

export interface SavedArtwork extends Artwork {
  localImageUri?: string | null;
}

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
    const rows = db
      .select()
      .from(favoritesTable)
      .orderBy(desc(favoritesTable.savedAt))
      .all();
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      creator: row.creator,
      imageUrl: row.imageUrl,
      localImageUri: row.localImageUri,
    }));
  } catch (err) {
    console.error("Failed to load favorites from db:", err);
    return [];
  }
}

// Replaces all saved works with the given list (first item = newest).
export async function saveFavorites(favorites: SavedArtwork[]): Promise<void> {
  try {
    const now = Date.now();
    db.transaction((tx) => {
      tx.delete(favoritesTable).run();
      favorites.forEach((item, index) => {
        tx.insert(favoritesTable)
          .values({
            id: item.id,
            title: item.title,
            creator: item.creator,
            imageUrl: item.imageUrl,
            localImageUri: item.localImageUri ?? null,
            savedAt: now - index,
          })
          .run();
      });
    });
  } catch (err) {
    console.error("Failed to save favorites to db:", err);
    throw err;
  }
}

export async function toggleFavorite(artwork: Artwork): Promise<SavedArtwork[]> {
  const existing = db
    .select()
    .from(favoritesTable)
    .where(eq(favoritesTable.id, artwork.id))
    .get();

  if (existing) {
    await deleteLocalImage(existing.localImageUri);
    db.delete(favoritesTable).where(eq(favoritesTable.id, artwork.id)).run();
    return getFavorites();
  }

  const localImageUri = await downloadImageLocally(artwork.id, artwork.imageUrl);
  db.insert(favoritesTable)
    .values({
      id: artwork.id,
      title: artwork.title,
      creator: artwork.creator,
      imageUrl: artwork.imageUrl,
      localImageUri,
      savedAt: Date.now(),
    })
    .onConflictDoNothing()
    .run();
  return getFavorites();
}

export async function clearFavorites(): Promise<void> {
  const current = await getFavorites();
  await Promise.all(current.map((item) => deleteLocalImage(item.localImageUri)));
  db.delete(favoritesTable).run();
}
