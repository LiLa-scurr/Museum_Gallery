// db/favorites.ts – saved works in SQLite (Drizzle) + local image files
import { desc, eq } from "drizzle-orm";
import { Directory, File, Paths } from "expo-file-system";
import type { Artwork } from "../api/museum";
import { db } from "./client";
import { markImageUriLoaded } from "./imageCache";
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

export async function toggleFavorite(artwork: Artwork): Promise<SavedArtwork[]> {
  const existing = db
    .select()
    .from(favoritesTable)
    .where(eq(favoritesTable.id, artwork.id))
    .get();

  if (existing) {
    if (__DEV__) console.log(`[BT-4] remove ${artwork.id}: deleting row and local image`);
    await deleteLocalImage(existing.localImageUri);
    db.delete(favoritesTable).where(eq(favoritesTable.id, artwork.id)).run();
    return getFavorites();
  }

  if (__DEV__) console.log(`[BT-4] save ${artwork.id}: download started`);
  const localImageUri = await downloadImageLocally(artwork.id, artwork.imageUrl);
  if (localImageUri) {
    // The picture was downloaded (data is already spent), so the Data Saver
    // counts it as loaded. After unsave it stays visible instead of "Tap to load" (BT-4).
    await markImageUriLoaded(artwork.imageUrl);
  }
  const inserted = db.insert(favoritesTable)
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
  if (__DEV__) {
    console.log(
      inserted.changes > 0
        ? `[BT-4] save ${artwork.id}: stored in SQLite`
        : `[BT-4] save ${artwork.id}: insert ignored, already saved`
    );
  }
  return getFavorites();
}
