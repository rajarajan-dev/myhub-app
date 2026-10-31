import AsyncStorage from "@react-native-async-storage/async-storage";
import { useColorScheme } from "react-native";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from "react";
import { PaperProvider } from "react-native-paper";
import { STORAGE_KEYS } from "@/constants/app";
import { DEFAULT_APP_SETTINGS, parseAppSettings, type AppSettings } from "./app-settings";
import { createMyHubPaperTheme } from "@/theme/paper";

type AppSettingsContextValue = {
  settings: AppSettings;
  updateSettings: (updates: Partial<AppSettings>) => Promise<void>;
};

const AppSettingsContext = createContext<AppSettingsContextValue | null>(null);
export function AppSettingsProvider({ children }: PropsWithChildren) {
  const systemColorScheme = useColorScheme();
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);

  useEffect(() => {
    let mounted = true;
    void AsyncStorage.getItem(STORAGE_KEYS.appSettings)
      .then((stored) => {
        if (mounted) setSettings(parseAppSettings(stored));
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, []);

  const updateSettings = useCallback(async (updates: Partial<AppSettings>) => {
    const next = { ...settings, ...updates };
    setSettings(next);
    await AsyncStorage.setItem(STORAGE_KEYS.appSettings, JSON.stringify(next));
  }, [settings]);

  const isDark = settings.theme === "dark" || (settings.theme === "system" && systemColorScheme === "dark");
  const theme = useMemo(() => createMyHubPaperTheme(isDark), [isDark]);
  const contextValue = useMemo(() => ({ settings, updateSettings }), [settings, updateSettings]);

  return (
    <AppSettingsContext.Provider value={contextValue}>
      <PaperProvider theme={theme}>{children}</PaperProvider>
    </AppSettingsContext.Provider>
  );
}

export function useAppSettings() {
  const context = useContext(AppSettingsContext);
  if (!context) throw new Error("useAppSettings must be used inside AppSettingsProvider");
  return context;
}
