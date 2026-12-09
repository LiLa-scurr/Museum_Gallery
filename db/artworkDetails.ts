import AsyncStorage from "@react-native-async-storage/async-storage";
import type { ArtworkDetail } from "../api/museum";

const DETAILS_STORAGE_KEY = "@museum_gallery:artwork_details";

type DetailsMap = Record<string, ArtworkDetail>;

async function readDetailsMap(): Promise<DetailsMap> {
  try {
    const raw = await AsyncStorage.getItem(DETAILS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (error) {
    console.warn("Failed to read cached artwork details:", error);
    return {};
  }
}

async function writeDetailsMap(map: DetailsMap): Promise<void> {
  try {
    await AsyncStorage.setItem(DETAILS_STORAGE_KEY, JSON.stringify(map));
  } catch (error) {
    console.warn("Failed to write cached artwork details:", error);
  }
}

export async function getCachedArtworkDetail(
  id: number
): Promise<ArtworkDetail | null> {
  const map = await readDetailsMap();
  return map[String(id)] ?? null;
}

export async function saveArtworkDetailToCache(
  id: number,
  detail: ArtworkDetail
): Promise<void> {
  const map = await readDetailsMap();
  map[String(id)] = detail;
  await writeDetailsMap(map);
}

export async function removeCachedArtworkDetail(id: number): Promise<void> {
  const map = await readDetailsMap();
  const key = String(id);
  if (key in map) {
    delete map[key];
    await writeDetailsMap(map);
  }
}