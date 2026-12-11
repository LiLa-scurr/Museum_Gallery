// api/museum.ts – Cleveland Open Access API
import { Platform } from "react-native";

const RAW_BASE = "https://openaccess-api.clevelandart.org/api/artworks/";

function buildApiUrl(pathAndQuery: string): string {
  const fullUrl = RAW_BASE + pathAndQuery;
  if (Platform.OS === "web") {
  return "https://api.allorigins.win/raw?url=" + encodeURIComponent(fullUrl);
    }
  return fullUrl;
}

// Thrown when the museum server answers with an error status (e.g. 500).
// A network problem (offline, timeout) throws a normal TypeError instead.
export class MuseumServerError extends Error {
  status: number;
  constructor(status: number) {
    super("Server answered " + status);
    this.name = "MuseumServerError";
    this.status = status;
  }
}

async function fetchJson<T>(pathAndQuery: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(buildApiUrl(pathAndQuery), { signal });
  if (!response.ok) {
    throw new MuseumServerError(response.status);
  }
  return (await response.json()) as T;
}

type ApiArtwork = {
  id: number;
  title: string;
  creators: { description: string }[];
  images: { web?: { url: string } } | null;
};

type ApiImage = {
  url: string;
  width: string;
  height: string;
};

export type Artwork = {
  id: number;
  title: string;
  creator: string | null;
  imageUrl: string | null;
};

export type ArtworkDetail = {
  uri: string | null;
  aspectRatio: number;
  title: string;
  creator: string | null;
  creationDate: string | null;
  technique: string | null;
  measurements: string | null;
  department: string | null;
  culture: string | null;
  collection: string | null;
  creditline: string | null;
  description: string | null;
};

type ApiFullDetail = {
  id: number;
  title: string;
  creators?: { description: string }[];
  creation_date?: string | null;
  technique?: string | null;
  measurements?: string | null;
  department?: string | null;
  culture?: string[] | string | null;
  collection?: string | null;
  creditline?: string | null;
  wall_description?: string | null;
  didactic_text?: string | null;
  images?: { web?: ApiImage; print?: ApiImage } | null;
};

function cleanFact(value?: string | string[] | null): string | null {
  if (!value) return null;
  const text = Array.isArray(value) ? value.filter(Boolean).join(", ") : value;
  const trimmed = text.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function getArtworkDetail(
  id: number,
  signal?: AbortSignal
): Promise<ArtworkDetail> {
  const json = await fetchJson<{ data: ApiFullDetail }>(String(id), signal);
  const d = json.data;
  const web = d.images?.web;
  const height = web ? Number(web.height) : 0;
  const aspectRatio = web && height > 0 ? Number(web.width) / height : 1;

  return {
    uri: web?.url ?? null,
    aspectRatio,
    title: d.title,
    creator: cleanFact(d.creators?.[0]?.description),
    creationDate: cleanFact(d.creation_date),
    technique: cleanFact(d.technique),
    measurements: cleanFact(d.measurements),
    department: cleanFact(d.department),
    culture: cleanFact(d.culture),
    collection: cleanFact(d.collection),
    creditline: cleanFact(d.creditline),
    description: cleanFact(d.wall_description ?? d.didactic_text),
  };
}

export async function searchArtworks(
  query: string,
  skip: number,
  limit: number,
  signal?: AbortSignal
): Promise<{ total: number; items: Artwork[] }> {
  const trimmed = query.trim();
  if (!trimmed) {
    return { total: 0, items: [] };
  }

  const pathAndQuery =
    "?q=" +
    encodeURIComponent(trimmed) +
    "&has_image=1&cc0=1" +
    "&skip=" +
    skip +
    "&limit=" +
    limit +
    "&fields=id,title,creators,images";

  const json = await fetchJson<{ info?: { total?: number }; data?: ApiArtwork[] }>(
    pathAndQuery,
    signal
  );

  const rawItems = json.data ?? [];
  const items: Artwork[] = rawItems.map((a) => ({
    id: a.id,
    title: a.title,
    creator: a.creators?.[0]?.description ?? null,
    imageUrl: a.images?.web?.url ?? null,
  }));

  return {
    total: json.info?.total ?? items.length,
    items,
  };
}

// Total number of CC0 artworks with an image. Asked once, then kept for the session.
let cachedRandomTotal: number | null = null;

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Random artworks for the home feed. Instead of one block of 10 neighbours
// (which often look the same), it takes small groups of 2 from different parts
// of the whole collection, mixes them and leaves out artworks that are already shown.
export async function getRandomArtworks(
  limit = 10,
  signal?: AbortSignal,
  excludeIds: ReadonlySet<number> = new Set()
): Promise<{ total: number; items: Artwork[] }> {
  if (cachedRandomTotal === null) {
    const probeJson = await fetchJson<{ info: { total: number } }>(
      "?has_image=1&cc0=1&skip=0&limit=1&fields=id",
      signal
    );
    cachedRandomTotal = probeJson.info.total ?? 0;
  }
  const total = cachedRandomTotal;

  const groupSize = 2;
  // A few extra items, so there are still enough after removing duplicates
  const groups = Math.ceil(limit / groupSize) + 1;
  const maxSkip = Math.max(0, total - groupSize);
  const part = (maxSkip + 1) / groups;

  // One random place in each part of the collection
  const skips = Array.from({ length: groups }, (_, i) =>
    Math.min(maxSkip, Math.floor(part * i + Math.random() * part))
  );

  const results = await Promise.allSettled(
    skips.map((skip) =>
      fetchJson<{ data?: ApiArtwork[] }>(
        "?has_image=1&cc0=1" +
          "&skip=" +
          skip +
          "&limit=" +
          groupSize +
          "&fields=id,title,creators,images",
        signal
      )
    )
  );

  if (signal?.aborted) {
    throw signal.reason ?? new Error("Aborted");
  }
  const loaded = results.filter(
    (r): r is PromiseFulfilledResult<{ data?: ApiArtwork[] }> =>
      r.status === "fulfilled"
  );
  if (loaded.length === 0) {
    // All requests failed (e.g. offline): pass the first error on
    throw (results[0] as PromiseRejectedResult).reason;
  }

  const seen = new Set<number>(excludeIds);
  const items: Artwork[] = [];
  for (const a of shuffle(loaded.flatMap((r) => r.value.data ?? []))) {
    if (seen.has(a.id)) continue;
    seen.add(a.id);
    items.push({
      id: a.id,
      title: a.title,
      creator: a.creators?.[0]?.description ?? null,
      imageUrl: a.images?.web?.url ?? null,
    });
  }

  return {
    total,
    items: items.slice(0, limit),
  };
}

// Shown in the app (C8): where the data comes from and its licence.
export const DATA_SOURCE_TEXT =
  "Data and images: Cleveland Museum of Art Open Access (CC0)";
