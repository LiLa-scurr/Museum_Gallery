// api/errors.ts – turns technical errors into short messages for the user.
// The raw error text (e.g. "Network request failed") is never shown (C4).
import { MuseumServerError } from "./museum";

// True when a request was cancelled on purpose (a newer request replaced it).
export function isAbortError(err: unknown): boolean {
  return err instanceof Error && err.name === "AbortError";
}

// Second failure in a row (after Retry): say it plainly, without repeating the first message.
export function stillFailingMessage(err: unknown): string {
  if (err instanceof MuseumServerError) {
    return "The museum server is still not answering.";
  }
  return "Still no connection.";
}

export function friendlyErrorMessage(err: unknown, action: string): string {
  if (err instanceof MuseumServerError) {
    return `${action} The museum server is not answering right now. Please try again later.`;
  }
  return `${action} Please check your internet connection and try again.`;
}
