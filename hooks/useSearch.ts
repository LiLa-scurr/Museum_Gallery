// hooks/useSearch.ts – state and logic of the search (ViewModel for SearchOverlay)
import { useCallback, useEffect, useRef, useState } from "react";
import { friendlyErrorMessage, isAbortError } from "../api/errors";
import { type Artwork, searchArtworks } from "../api/museum";
import {
  getLastSearch,
  saveLastSearch,
  setLastSearchOpen,
} from "../db/lastSearch";

export const SEARCH_PAGE_SIZE = 10;

export function useSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Artwork[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [activeQuery, setActiveQuery] = useState<string>("");

  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchOpen, setSearchOpen] = useState(false);

  // The running request, so a new one can cancel the old one (C8)
  const abortRef = useRef<AbortController | null>(null);

  const startRequest = () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    return controller;
  };

  // Continue (Mikko): after a restart, bring back the last search
  useEffect(() => {
    let active = true;
    getLastSearch().then((saved) => {
      if (!active || !saved || !saved.query) return;
      setQuery(saved.query);
      setActiveQuery(saved.query);
      setResults(saved.items);
      setTotal(saved.total);
      setHasSearched(true);
      if (saved.isOpen) setSearchOpen(true);
    });
    return () => {
      active = false;
      abortRef.current?.abort();
    };
  }, []);

  const openSearch = useCallback(() => {
    setSearchOpen(true);
    setLastSearchOpen(true);
  }, []);

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    setLastSearchOpen(false);
  }, []);

  const changeQuery = (text: string) => {
    setQuery(text);
    if (error) setError(null);
  };

  const runSearch = async () => {
    const trimmed = query.trim();
    if (!trimmed) {
      setError("Please enter a search word.");
      return;
    }

    const controller = startRequest();
    setError(null);
    setHasSearched(true);
    setLoading(true);
    setLoadingMore(false);
    setActiveQuery(trimmed);

    try {
      const response = await searchArtworks(
        trimmed,
        0,
        SEARCH_PAGE_SIZE,
        controller.signal
      );
      setResults(response.items);
      setTotal(response.total);
      await saveLastSearch(trimmed, response.total, response.items);
    } catch (err) {
      if (isAbortError(err) || controller.signal.aborted) return;
      setResults([]);
      setTotal(0);
      setError(friendlyErrorMessage(err, "Search failed."));
    } finally {
      if (abortRef.current === controller) setLoading(false);
    }
  };

  const loadMore = async () => {
    if (loading || loadingMore || !activeQuery) return;
    if (results.length >= total) return;

    const controller = startRequest();
    setLoadingMore(true);
    setError(null);

    try {
      const response = await searchArtworks(
        activeQuery,
        results.length,
        SEARCH_PAGE_SIZE,
        controller.signal
      );
      const seen = new Set(results.map((item) => item.id));
      const merged = [
        ...results,
        ...response.items.filter((item) => !seen.has(item.id)),
      ];
      setResults(merged);
      setTotal(response.total);
      await saveLastSearch(activeQuery, response.total, merged);
    } catch (err) {
      if (isAbortError(err) || controller.signal.aborted) return;
      setError(friendlyErrorMessage(err, "Could not load more results."));
    } finally {
      if (abortRef.current === controller) setLoadingMore(false);
    }
  };

  const canLoadMore = results.length > 0 && results.length < total;

  return {
    query,
    changeQuery,
    results,
    total,
    activeQuery,
    loading,
    loadingMore,
    hasSearched,
    error,
    canLoadMore,
    runSearch,
    loadMore,
    searchOpen,
    openSearch,
    closeSearch,
  };
}

export type SearchState = ReturnType<typeof useSearch>;
