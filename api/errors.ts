// api/errors.ts – turns technical errors into short messages for the user.
// The raw error text (e.g. "Network request failed") is never shown (C4).
import { MuseumServerError } from "./museum";

// True when a request was cancelled on purpose (a newer request replaced it).
export function isAbortError(err: unknown): boolean {
  return err instanceof Error && err.name === "AbortError";
}

export function friendlyErrorMessage(err: unknown, action: string): string {
  if (err instanceof MuseumServerError) {
    return `${action} The museum server is not answering right now. Please try again later.`;
  }
  return `${action} Please check your internet connection and try again.`;
}
