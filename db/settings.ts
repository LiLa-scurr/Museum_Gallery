import AsyncStorage from "@react-native-async-storage/async-storage";

const SETTINGS_KEY = "@museum_gallery:settings";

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
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      highContrast:
        typeof parsed.highContrast === "boolean"
          ? parsed.highContrast
          : DEFAULT_SETTINGS.highContrast,
      dataSaver:
        typeof parsed.dataSaver === "boolean"
          ? parsed.dataSaver
          : DEFAULT_SETTINGS.dataSaver,
    };
  } catch (err) {
    console.error("Failed to load settings from db:", err);
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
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