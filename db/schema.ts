// db/schema.ts – the tables of the local SQLite database, described for Drizzle.
// The SQL in db/client.ts must match these definitions.
import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

// Saved works (favourites). localImageUri points to the JPEG stored on the phone.
export const favorites = sqliteTable("favorites", {
  id: integer("id").primaryKey(), // artwork id from the museum API
  title: text("title").notNull(),
  creator: text("creator"),
  imageUrl: text("image_url"),
  localImageUri: text("local_image_uri"),
  savedAt: integer("saved_at").notNull(), // Date.now() when saved, newest first
});

// App settings: always exactly one row with id = 1.
export const settings = sqliteTable("settings", {
  id: integer("id").primaryKey(),
  highContrast: integer("high_contrast", { mode: "boolean" }).notNull(),
  dataSaver: integer("data_saver", { mode: "boolean" }).notNull(),
});

// Details of artworks that were opened, so they can be shown offline.
export const artworkDetails = sqliteTable("artwork_details", {
  id: integer("id").primaryKey(), // artwork id from the museum API
  uri: text("uri"),
  aspectRatio: real("aspect_ratio").notNull(),
  title: text("title").notNull(),
  creator: text("creator"),
  creationDate: text("creation_date"),
  technique: text("technique"),
  measurements: text("measurements"),
  department: text("department"),
  culture: text("culture"),
  collection: text("collection"),
  creditline: text("creditline"),
  description: text("description"),
});

// The last loaded home feed, shown again when the app starts offline.
export const feedArtworks = sqliteTable("feed_artworks", {
  position: integer("position").primaryKey(), // order in the feed
  id: integer("id").notNull(),
  title: text("title").notNull(),
  creator: text("creator"),
  imageUrl: text("image_url"),
});

// Image URLs that were already loaded once (used by the Data Saver).
export const loadedImages = sqliteTable("loaded_images", {
  uri: text("uri").primaryKey(),
  loadedAt: integer("loaded_at").notNull(),
});

// Mikko's "Continue": the last search, so the app can open there after a restart.
// Always at most one row with id = 1.
export const lastSearch = sqliteTable("last_search", {
  id: integer("id").primaryKey(),
  query: text("query").notNull(),
  total: integer("total").notNull(), // total hits, needed for "Load More"
  isOpen: integer("is_open", { mode: "boolean" }).notNull(), // search screen was open
});

// The results of the last search that were already loaded, in order.
export const lastSearchResults = sqliteTable("last_search_results", {
  position: integer("position").primaryKey(),
  id: integer("id").notNull(),
  title: text("title").notNull(),
  creator: text("creator"),
  imageUrl: text("image_url"),
});
