// hooks/useUndoRemove.ts – "Undo" for removing a saved work (user error protection)
// Removing is only marked first. The real delete (SQLite row + local image) happens
// when the time is over, so Undo works offline and the saved image is kept.
import { useCallback, useEffect, useRef, useState } from "react";
import { AccessibilityInfo } from "react-native";
import type { Artwork } from "../api/museum";

export const UNDO_SECONDS = 5;
// Screen reader users need more time to find and reach the Undo button
export const UNDO_SECONDS_SCREEN_READER = 15;

export function useUndoRemove(onRemove: (artwork: Artwork) => void) {
  // id -> time (ms) when the artwork is really removed
  const [pending, setPending] = useState<Record<number, number>>({});
  const [now, setNow] = useState<number>(() => Date.now());
  const [screenReaderOn, setScreenReaderOn] = useState<boolean>(false);

  const timers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());
  const onRemoveRef = useRef(onRemove);
  onRemoveRef.current = onRemove;

  useEffect(() => {
    AccessibilityInfo.isScreenReaderEnabled().then(setScreenReaderOn);
    const sub = AccessibilityInfo.addEventListener(
      "screenReaderChanged",
      setScreenReaderOn
    );
    return () => sub.remove();
  }, []);

  // Clock for the countdown, only while something is waiting
  const hasPending = Object.keys(pending).length > 0;
  useEffect(() => {
    if (!hasPending) return;
    setNow(Date.now());
    const interval = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(interval);
  }, [hasPending]);

  // Closing the app before the time is over keeps the artwork saved (safe side)
  useEffect(() => {
    const map = timers.current;
    return () => {
      map.forEach((timer) => clearTimeout(timer));
      map.clear();
    };
  }, []);

  const durationMs =
    (screenReaderOn ? UNDO_SECONDS_SCREEN_READER : UNDO_SECONDS) * 1000;

  const startRemove = useCallback(
    (artwork: Artwork) => {
      if (timers.current.has(artwork.id)) return;
      const deadline = Date.now() + durationMs;
      setPending((prev) => ({ ...prev, [artwork.id]: deadline }));
      setNow(Date.now());

      const timer = setTimeout(() => {
        timers.current.delete(artwork.id);
        setPending((prev) => {
          const next = { ...prev };
          delete next[artwork.id];
          return next;
        });
        onRemoveRef.current(artwork);
      }, durationMs);
      timers.current.set(artwork.id, timer);

      AccessibilityInfo.announceForAccessibility(
        `${artwork.title} removed from Saved Works. Undo is possible for ${Math.round(
          durationMs / 1000
        )} seconds.`
      );
    },
    [durationMs]
  );

  const undo = useCallback((artwork: Artwork) => {
    const timer = timers.current.get(artwork.id);
    if (timer) clearTimeout(timer);
    timers.current.delete(artwork.id);
    setPending((prev) => {
      const next = { ...prev };
      delete next[artwork.id];
      return next;
    });
    AccessibilityInfo.announceForAccessibility(
      `${artwork.title} is saved again.`
    );
  }, []);

  // null = not waiting; otherwise the rest of the time
  const getRemaining = useCallback(
    (id: number): { seconds: number; fraction: number } | null => {
      const deadline = pending[id];
      if (deadline === undefined) return null;
      const leftMs = Math.max(0, deadline - now);
      return {
        seconds: Math.ceil(leftMs / 1000),
        fraction: Math.min(1, leftMs / durationMs),
      };
    },
    [pending, now, durationMs]
  );

  return { pending, startRemove, undo, getRemaining };
}
