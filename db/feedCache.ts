// db/feedCache.ts – the last loaded home feed in SQLite (Drizzle), for offline start
import { asc } from "drizzle-orm";
import type { Artwork } from "../api/museum";
import { db } from "./client";
import { feedArtworks } from "./schema";

export async function getLastFeedArtworks(): Promise<Artwork[]> {
  try {
    const rows = db
      .select()
      .from(feedArtworks)
      .orderBy(asc(feedArtworks.position))
      .all();
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      creator: row.creator,
      imageUrl: row.imageUrl,
    }));
  } catch {
    // Ignore read errors: start without a cached feed
    return [];
  }
}

export async function saveLastFeedArtworks(items: Artwork[]): Promise<void> {
  try {
    db.transaction((tx) => {
      tx.delete(feedArtworks).run();
      items.forEach((item, position) => {
        tx.insert(feedArtworks)
          .values({
            position,
            id: item.id,
            title: item.title,
            creator: item.creator,
            imageUrl: item.imageUrl,
          })
          .run();
      });
    });
  } catch (err) {
    console.warn("Failed to save last feed artworks:", err);
  }
}
