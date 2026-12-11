// db/lastSearch.ts – Mikko's "Continue": the last search in SQLite (Drizzle)
import { asc, eq } from "drizzle-orm";
import type { Artwork } from "../api/museum";
import { db } from "./client";
import { lastSearch, lastSearchResults } from "./schema";

const ROW_ID = 1;

export interface SavedSearch {
  query: string;
  total: number;
  items: Artwork[];
  isOpen: boolean;
}

export async function getLastSearch(): Promise<SavedSearch | null> {
  try {
    const row = db
      .select()
      .from(lastSearch)
      .where(eq(lastSearch.id, ROW_ID))
      .get();
    if (!row) return null;
    const items = db
      .select()
      .from(lastSearchResults)
      .orderBy(asc(lastSearchResults.position))
      .all()
      .map((r) => ({
        id: r.id,
        title: r.title,
        creator: r.creator,
        imageUrl: r.imageUrl,
      }));
    return { query: row.query, total: row.total, items, isOpen: row.isOpen };
  } catch (err) {
    console.warn("Failed to read last search:", err);
    return null;
  }
}

// Saves the search word, the total and all loaded results (replaces the old ones).
export async function saveLastSearch(
  query: string,
  total: number,
  items: Artwork[]
): Promise<void> {
  try {
    db.transaction((tx) => {
      tx.insert(lastSearch)
        .values({ id: ROW_ID, query, total, isOpen: true })
        .onConflictDoUpdate({ target: lastSearch.id, set: { query, total } })
        .run();
      tx.delete(lastSearchResults).run();
      items.forEach((item, position) => {
        tx.insert(lastSearchResults)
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
    console.warn("Failed to save last search:", err);
  }
}

// Remembers whether the search screen is open, so a restart can open it again.
export async function setLastSearchOpen(isOpen: boolean): Promise<void> {
  try {
    db.update(lastSearch)
      .set({ isOpen })
      .where(eq(lastSearch.id, ROW_ID))
      .run();
  } catch (err) {
    console.warn("Failed to save search state:", err);
  }
}
