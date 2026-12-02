// api/museum.ts – Cleveland Open Access API
const BASE = "https://openaccess-api.clevelandart.org/api/artworks/";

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

export async function searchArtworks(
  query: string,
  skip: number,
  limit: number
): Promise<{ total: number; items: Artwork[] }> {
  const url =
    BASE +
    "?q=" +
    encodeURIComponent(query) +
    "&has_image=1&cc0=1" +
    "&skip=" +
    skip +
    "&limit=" +
    limit +
    "&fields=id,title,creators,images";

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Server answered " + response.status);
  }

  const json: { info: { total: number }; data: ApiArtwork[] } =
    await response.json();

  const items: Artwork[] = json.data.map((a) => ({
    id: a.id,
    title: a.title,
    creator: a.creators[0]?.description ?? null,
    imageUrl: a.images?.web?.url ?? null,
  }));

  return { total: json.info.total, items };
}

export async function getRandomArtworks(
  limit = 10
): Promise<{ total: number; items: Artwork[] }> {
  const probeUrl =
    BASE + "?has_image=1&cc0=1&skip=0&limit=1&fields=id";
  const probeRes = await fetch(probeUrl);
  if (!probeRes.ok) {
    throw new Error("Server answered " + probeRes.status);
  }
  const probeJson: { info: { total: number } } = await probeRes.json();
  const total = probeJson.info.total ?? 0;
  const maxSkip = Math.max(0, total - limit);
  const randomSkip = Math.floor(Math.random() * (maxSkip + 1));

  return searchArtworks("", randomSkip, limit);
}

export async function getArtworkImage(id: number) {
  const response = await fetch(BASE + id);
  if (!response.ok) {
    throw new Error("Server answered " + response.status);
  }
  const json: { data: ApiDetail } = await response.json();
  const web = json.data.images?.web;
  if (!web) return null;

  return {
    uri: web.url,
    aspectRatio: Number(web.width) / Number(web.height),
  };
}