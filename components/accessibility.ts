// components/accessibility.ts – shared screen reader texts and font scale limits (D10)

// What the screen reader says for a picture: title, and the artist if known.
// The API has no alt text, so this is our own decision.
export function artworkLabel(title: string, creator?: string | null): string {
  return creator ? `${title}, by ${creator}` : title;
}

// Text inside fixed-size areas (a feed slide, a badge on top of a picture)
// grows with the phone's font size up to this factor, so it never covers the picture.
// All other text grows without limit.
export const MAX_FONT_SCALE_SLIDE = 2;
export const MAX_FONT_SCALE_BADGE = 1.5;
