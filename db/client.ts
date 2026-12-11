// db/client.ts – opens the SQLite database and creates the tables.
import { drizzle } from "drizzle-orm/expo-sqlite";
import { openDatabaseSync } from "expo-sqlite";

// The database file on the phone.
const expoDb = openDatabaseSync("pocket_gallery.db", {
  enableChangeListener: true,
});

// Create the tables the first time the app starts.
// This SQL must match db/schema.ts!
expoDb.execSync(`
  CREATE TABLE IF NOT EXISTS favorites (
    id INTEGER PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    creator TEXT,
    image_url TEXT,
    local_image_uri TEXT,
    saved_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY NOT NULL,
    high_contrast INTEGER NOT NULL DEFAULT 0,
    data_saver INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS artwork_details (
    id INTEGER PRIMARY KEY NOT NULL,
    uri TEXT,
    aspect_ratio REAL NOT NULL,
    title TEXT NOT NULL,
    creator TEXT,
    creation_date TEXT,
    technique TEXT,
    measurements TEXT,
    department TEXT,
    culture TEXT,
    collection TEXT,
    creditline TEXT,
    description TEXT
  );
  CREATE TABLE IF NOT EXISTS feed_artworks (
    position INTEGER PRIMARY KEY NOT NULL,
    id INTEGER NOT NULL,
    title TEXT NOT NULL,
    creator TEXT,
    image_url TEXT
  );
  CREATE TABLE IF NOT EXISTS loaded_images (
    uri TEXT PRIMARY KEY NOT NULL,
    loaded_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS last_search (
    id INTEGER PRIMARY KEY NOT NULL,
    query TEXT NOT NULL,
    total INTEGER NOT NULL,
    is_open INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS last_search_results (
    position INTEGER PRIMARY KEY NOT NULL,
    id INTEGER NOT NULL,
    title TEXT NOT NULL,
    creator TEXT,
    image_url TEXT
  );
  INSERT OR IGNORE INTO settings (id, high_contrast, data_saver) VALUES (1, 0, 0);
`);

// db is what the rest of the app uses
export const db = drizzle(expoDb);
