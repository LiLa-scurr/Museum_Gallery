// db/artworkDetails.ts – details of opened artworks in SQLite (Drizzle), for offline use
import { eq } from "drizzle-orm";
import type { ArtworkDetail } from "../api/museum";
import { db } from "./client";
import { artworkDetails } from "./schema";

export async function getCachedArtworkDetail(
  id: number
): Promise<ArtworkDetail | null> {
  try {
    const row = db
      .select()
      .from(artworkDetails)
      .where(eq(artworkDetails.id, id))
      .get();
    if (!row) return null;
    const { id: _id, ...detail } = row;
    return detail;
  } catch (error) {
    console.warn("Failed to read cached artwork details:", error);
    return null;
  }
}

export async function saveArtworkDetailToCache(
  id: number,
  detail: ArtworkDetail
): Promise<void> {
  try {
    const values = {
      uri: detail.uri,
      aspectRatio: detail.aspectRatio,
      title: detail.title,
      creator: detail.creator,
      creationDate: detail.creationDate,
      technique: detail.technique,
      measurements: detail.measurements,
      department: detail.department,
      culture: detail.culture,
      collection: detail.collection,
      creditline: detail.creditline,
      description: detail.description,
    };
    db.insert(artworkDetails)
      .values({ id, ...values })
      .onConflictDoUpdate({ target: artworkDetails.id, set: values })
      .run();
  } catch (error) {
    console.warn("Failed to write cached artwork details:", error);
  }
}

export async function removeCachedArtworkDetail(id: number): Promise<void> {
  try {
    db.delete(artworkDetails).where(eq(artworkDetails.id, id)).run();
  } catch (error) {
    console.warn("Failed to remove cached artwork details:", error);
  }
}
