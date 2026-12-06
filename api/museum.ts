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

type ApiDetail = {
  id: number;
  title: string;
  images: { web?: ApiImage; print?: ApiImage } | null;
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

export async function getArtworkDetail(id: number): Promise<ArtworkDetail> {
  const response = await fetch(buildApiUrl(String(id)));
  if (!response.ok) {
    throw new Error("Server answered " + response.status);
  }
  const json: { data: ApiFullDetail } = await response.json();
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
  limit: number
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

  const response = await fetch(buildApiUrl(pathAndQuery));
  if (!response.ok) {
    throw new Error("Server answered " + response.status);
  }

  const json: { info?: { total?: number }; data?: ApiArtwork[] } =
    await response.json();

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

export async function getRandomArtworks(
  limit = 10
): Promise<{ total: number; items: Artwork[] }> {
  const probeRes = await fetch(
    buildApiUrl("?has_image=1&cc0=1&skip=0&limit=1&fields=id")
  );
  if (!probeRes.ok) {
    throw new Error("Server answered " + probeRes.status);
  }
  const probeJson: { info: { total: number } } = await probeRes.json();
  const total = probeJson.info.total ?? 0;
  const maxSkip = Math.max(0, total - limit);
  const randomSkip = Math.floor(Math.random() * (maxSkip + 1));

  const pathAndQuery =
    "?has_image=1&cc0=1" +
    "&skip=" +
    randomSkip +
    "&limit=" +
    limit +
    "&fields=id,title,creators,images";

  const response = await fetch(buildApiUrl(pathAndQuery));
  if (!response.ok) {
    throw new Error("Server answered " + response.status);
  }

  const json: { info?: { total?: number }; data?: ApiArtwork[] } =
    await response.json();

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

export async function getArtworkImage(id: number) {
  const response = await fetch(buildApiUrl(String(id)));
  if (!response.ok) {
    throw new Error("Server answered " + response.status);
  }
  const json: { data: ApiDetail } = await response.json();
  const web = json.data.images?.web;
  if (!web) return null;

  const height = Number(web.height);
  const aspectRatio = height > 0 ? Number(web.width) / height : 1;

  return {
    uri: web.url,
    aspectRatio,
  };
}