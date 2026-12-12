// db/imageCache.ts – remembers which image URLs were already loaded (SQLite + Drizzle)
import { desc, notInArray } from "drizzle-orm";
import { db } from "./client";
import { loadedImages } from "./schema";

const MAX_REMEMBERED_URIS = 300;
const loadedUriSet = new Set<string>();
let hydrated = false;

type CacheListener = () => void;
const listeners = new Set<CacheListener>();

function notifyListeners(): void {
  listeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // Ignore: the cache is only a helper
    }
  });
}

export function subscribeImageCache(listener: CacheListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

async function hydrateLoadedUris(force = false): Promise<void> {
  if (hydrated && !force) return;
  hydrated = true;
  try {
    const rows = db.select({ uri: loadedImages.uri }).from(loadedImages).all();
    for (const row of rows) {
      loadedUriSet.add(row.uri);
    }
  } catch {
    // Ignore: the cache is only a helper
  }
}

export function isImageUriLoaded(uri: string | null | undefined): boolean {
  if (!uri) return false;
  return loadedUriSet.has(uri);
}

export async function markImageUriLoaded(
  uri: string | null | undefined
): Promise<void> {
  if (!uri) return;
  await hydrateLoadedUris();
  const wasAdded = !loadedUriSet.has(uri);
  loadedUriSet.add(uri);
  try {
    const now = Date.now();
    db.insert(loadedImages)
      .values({ uri, loadedAt: now })
      .onConflictDoUpdate({ target: loadedImages.uri, set: { loadedAt: now } })
      .run();

    // Keep only the newest entries, like before
    const newest = db
      .select({ uri: loadedImages.uri })
      .from(loadedImages)
      .orderBy(desc(loadedImages.loadedAt))
      .limit(MAX_REMEMBERED_URIS);
    db.delete(loadedImages)
      .where(notInArray(loadedImages.uri, newest))
      .run();
  } catch {
    // Ignore: the cache is only a helper
  }
  if (wasAdded) {
    notifyListeners();
  }
}

export { hydrateLoadedUris };
