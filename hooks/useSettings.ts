import { useCallback, useEffect, useState } from "react";
import {
    type AppSettings,
    DEFAULT_SETTINGS,
    getSettings,
    updateSetting,
} from "../db/settings";

export function useSettings() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let active = true;
    getSettings()
      .then((loaded) => {
        if (active) setSettings(loaded);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const setHighContrast = useCallback(async (value: boolean) => {
    const updated = await updateSetting("highContrast", value);
    setSettings(updated);
  }, []);

  const setDataSaver = useCallback(async (value: boolean) => {
    const updated = await updateSetting("dataSaver", value);
    setSettings(updated);
  }, []);

  return {
    settings,
    loading,
    highContrast: settings.highContrast,
    dataSaver: settings.dataSaver,
    setHighContrast,
    setDataSaver,
  };
}