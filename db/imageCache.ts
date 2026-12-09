import AsyncStorage from "@react-native-async-storage/async-storage";

const LOADED_IMAGES_KEY = "@museum_gallery:loaded_image_uris";
const loadedUriSet = new Set<string>();
let hydrated = false;

type CacheListener = () => void;
const listeners = new Set<CacheListener>();

function notifyListeners(): void {
  listeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // Ignorieren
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
    const raw = await AsyncStorage.getItem(LOADED_IMAGES_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      for (const uri of parsed) {
        if (typeof uri === "string") {
          loadedUriSet.add(uri);
        }
      }
    }
  } catch {
    // Ignorieren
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
    await AsyncStorage.setItem(
      LOADED_IMAGES_KEY,
      JSON.stringify(Array.from(loadedUriSet).slice(-300))
    );
  } catch {
    // Ignorieren
  }
  if (wasAdded) {
    notifyListeners();
  }
}

export { hydrateLoadedUris };
