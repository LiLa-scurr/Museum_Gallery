# Pocket Gallery (Museum Gallery)

A React Native / Expo app for exploring the open collection of the
**Cleveland Museum of Art**. Search artworks, look at them full screen,
read the facts about each work and save your favourites, also offline.

Built for the graded UI assignment *Pocket Gallery* (UI Programming, Savonia, autumn 2026).

- **Expo SDK:** 58 (`expo ~58.0.26`, React Native 0.88)
- **Runs in:** Expo Go (no development build needed)
- **Data source:** [Cleveland Museum of Art Open Access API](https://openaccess-api.clevelandart.org/), CC0. No API key or account needed.

## Requirements

- [Node.js](https://nodejs.org/) LTS and npm
- [Git](https://git-scm.com/)
- A phone with **Expo Go** installed ([iOS](https://apps.apple.com/app/expo-go/id982107779) / [Android](https://play.google.com/store/apps/details?id=host.exp.exponent)).
  Expo Go must support **SDK 58**. If Expo Go says the project is incompatible, update Expo Go.
- Computer and phone in the **same Wi-Fi network**

## Run the app

```bash
# 1. Get the code
git clone https://github.com/LiLa-scurr/Museum_Gallery.git
cd Museum_Gallery

# 2. Install dependencies
npm install

# 3. Start the Expo dev server
npx expo start
```

4. Open the app on the phone:
   - **iPhone:** open the normal **Camera** app, scan the QR code in the terminal and tap the Expo Go banner.
   - **Android:** open **Expo Go** and tap *Scan QR code*.
5. The first start takes a moment while the JavaScript bundle loads. After that, the home feed shows random artworks.

### If the phone can't connect

- Check that phone and computer are in the same Wi-Fi (guest or school networks often block this).
- On iPhone, allow Expo Go to use the **local network** (Settings → Privacy & Security → Local Network → Expo Go).
- Start with a tunnel instead: `npx expo start --tunnel`
- Clear the cache after installing packages: `npx expo start --clear`

### Restart test in Expo Go

Expo Go loads the app from the dev server, so keep `npx expo start` running.
To restart the app, swipe Expo Go away in the app switcher and open the project again
(or press `r` in the terminal to reload). Saved works and settings must still be there.

## Features

| Feature | Where |
|---|---|
| Home feed with random artworks from different parts of the collection, snap scrolling, *Load More* adds new ones below | `screens/HomeScreen.tsx`, `components/ArtworkSlide.tsx`, `hooks/useArtworks.ts`, `api/museum.ts` |
| Search with button / keyboard submit, 10 results per page, *Load More* | `components/SearchOverlay.tsx`, `hooks/useSearch.ts`, `api/museum.ts` |
| Full screen view with zoom (back to the middle after zooming out) and all available facts (missing facts are hidden) | `components/FullscreenModal.tsx` |
| Save / remove favourites, images stored on the phone, open offline; SAVE is locked while saving | `db/favorites.ts`, `hooks/useFavorites.ts` |
| Undo when removing a saved work (5 s countdown, 15 s with a screen reader) | `hooks/useUndoRemove.ts`, `components/UndoRemoveOverlay.tsx`, `components/MenuOverlay.tsx` |
| Settings: High contrast and Data saver, saved on the phone | `components/MenuOverlay.tsx`, `hooks/useSettings.ts`, `db/settings.ts`, `theme/colors.ts` |
| Data saver: new pictures only after *Tap to load image*; pictures loaded once (also in full screen or by saving) stay visible | `db/imageCache.ts`, `components/ArtworkSlide.tsx`, `components/SearchOverlay.tsx` |
| Offline banner on every screen; on a failed retry the cached feed and the last search results stay | `components/OfflineBanner.tsx` (uses `expo-network`), `hooks/useArtworks.ts`, `hooks/useSearch.ts` |
| Continue: after a restart the app opens at the last search, or shows the last feed while a new one loads | `hooks/useSearch.ts`, `db/lastSearch.ts`, `db/feedCache.ts` |
| Old requests are cancelled when a new one starts | `api/museum.ts`, `hooks/useSearch.ts`, `hooks/useArtworks.ts` |
| Same Close button and scrollbar in Menu and Search | `components/OverlayHeader.tsx`, `components/ScrollBar.tsx` |
| Screen reader labels, works at the largest font size | `components/accessibility.ts`, all components |
| Loading, empty, error and retry states | all screens and components |

## Project structure

```
src/app/      Expo Router routes (_layout.tsx, index.tsx)
screens/      Screens: layout only, no fetch and no SQL
components/   Reusable UI parts (slides, overlays, full screen view)
hooks/        State and logic (ViewModel): useArtworks, useFavorites, useSettings, ...
api/          Museum API client (Model): museum.ts
db/           Local storage on the phone (Model): SQLite + Drizzle
theme/        Colours and text sizes (standard and high contrast)
design/       Sketches of the three main screens (made before the screen code)
```

## Useful commands

```bash
npx expo start          # start the dev server
npx expo start --clear  # start with a clean cache
npx tsc --noEmit        # type check
npx expo lint           # lint
```

## License

Code: see [LICENSE](LICENSE). Artwork data and images: Cleveland Museum of Art, CC0.
