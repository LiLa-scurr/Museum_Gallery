// db/settings.ts – app settings in SQLite (Drizzle), one row with id = 1
import { eq } from "drizzle-orm";
import { db } from "./client";
import { settings as settingsTable } from "./schema";

const SETTINGS_ROW_ID = 1;

export interface AppSettings {
  highContrast: boolean;
  dataSaver: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  highContrast: false,
  dataSaver: false,
};

export async function getSettings(): Promise<AppSettings> {
  try {
    const row = db
      .select()
      .from(settingsTable)
      .where(eq(settingsTable.id, SETTINGS_ROW_ID))
      .get();
    if (!row) return DEFAULT_SETTINGS;
    return {
      highContrast: row.highContrast,
      dataSaver: row.dataSaver,
    };
  } catch (err) {
    console.error("Failed to load settings from db:", err);
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  try {
    db.insert(settingsTable)
      .values({
        id: SETTINGS_ROW_ID,
        highContrast: settings.highContrast,
        dataSaver: settings.dataSaver,
      })
      .onConflictDoUpdate({
        target: settingsTable.id,
        set: {
          highContrast: settings.highContrast,
          dataSaver: settings.dataSaver,
        },
      })
      .run();
  } catch (err) {
    console.error("Failed to save settings to db:", err);
    throw err;
  }
}

export async function updateSetting<K extends keyof AppSettings>(
  key: K,
  value: AppSettings[K]
): Promise<AppSettings> {
  const current = await getSettings();
  const updated: AppSettings = { ...current, [key]: value };
  await saveSettings(updated);
  return updated;
}
