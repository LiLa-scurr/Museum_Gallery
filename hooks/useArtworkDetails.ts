import { useCallback, useEffect, useState } from "react";
import { type ArtworkDetail, getArtworkDetail } from "../api/museum";
import {
    getCachedArtworkDetail,
    saveArtworkDetailToCache,
} from "../db/artworkDetails";

interface UseArtworkDetailOptions {
  artworkId: number | null;
  enabled: boolean;
  initialData?: Partial<ArtworkDetail> | null;
}

function hasMeaningfulFields(d: ArtworkDetail | null): boolean {
  if (!d) return false;
  return Boolean(
    d.creationDate ||
      d.culture ||
      d.technique ||
      d.measurements ||
      d.department ||
      d.collection ||
      d.creditline ||
      d.description
  );
}

export function useArtworkDetail({
  artworkId,
  enabled,
  initialData,
}: UseArtworkDetailOptions) {
  const [detail, setDetail] = useState<ArtworkDetail | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isFromCache, setIsFromCache] = useState<boolean>(false);
  const [retryTick, setRetryTick] = useState<number>(0);

  const retry = useCallback(() => {
    setRetryTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!enabled || artworkId == null) {
      return;
    }

    let isCancelled = false;

    async function loadDetail() {
      setLoading(true);
      setError(null);

      const baseDetail: ArtworkDetail = {
        uri: initialData?.uri ?? null,
        aspectRatio: initialData?.aspectRatio ?? 1,
        title: initialData?.title ?? "",
        creator: initialData?.creator ?? null,
        creationDate: initialData?.creationDate ?? null,
        culture: initialData?.culture ?? null,
        technique: initialData?.technique ?? null,
        measurements: initialData?.measurements ?? null,
        department: initialData?.department ?? null,
        collection: initialData?.collection ?? null,
        creditline: initialData?.creditline ?? null,
        description: initialData?.description ?? null,
      };

      const cached = await getCachedArtworkDetail(artworkId!);
      if (isCancelled) return;

      const seedData: ArtworkDetail = cached
        ? {
            ...baseDetail,
            ...cached,
            uri: cached.uri ?? baseDetail.uri,
          }
        : baseDetail;

      const hasCached = hasMeaningfulFields(cached);

      if (hasCached || initialData) {
        setDetail(seedData);
        setIsFromCache(hasCached);
      }

      try {
        const remoteDetail = await getArtworkDetail(artworkId!);
        if (isCancelled) return;

        const mergedDetail: ArtworkDetail = {
          ...seedData,
          ...remoteDetail,
          uri: remoteDetail.uri ?? seedData.uri,
        };

        await saveArtworkDetailToCache(artworkId!, mergedDetail);
        if (isCancelled) return;

        setDetail(mergedDetail);
        setIsFromCache(false);
        setError(null);
      } catch {
        if (isCancelled) return;

        setDetail((prev) => prev ?? seedData);
        setIsFromCache(hasCached);
        setError(
          hasCached
            ? "Offline oder Server nicht erreichbar – gespeicherte Details werden angezeigt."
            : "Details konnten nicht geladen werden. Bitte Verbindung prüfen und erneut versuchen."
        );
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    loadDetail();

    return () => {
      isCancelled = true;
    };
  }, [artworkId, enabled, retryTick]);

  return {
    detail,
    loading,
    error,
    isFromCache,
    retry,
  };
}