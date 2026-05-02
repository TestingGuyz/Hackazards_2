import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { getTodayKey } from "../services/date";
import { AppData, MoodEntry, Settings, defaultData } from "../types/models";

const STORAGE_KEY = "mindmate_v1_data";

type AppContextType = {
  data: AppData;
  hydrated: boolean;
  todayKey: string;
  saveSettings: (update: Partial<Settings>) => Promise<void>;
  upsertEntryForToday: (entry: Omit<MoodEntry, "dateKey">) => Promise<void>;
  getEntry: (dateKey: string) => MoodEntry | undefined;
};

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(defaultData);
  const [hydrated, setHydrated] = useState(false);
  const todayKey = getTodayKey();

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as AppData;
          setData({ ...defaultData, ...parsed, settings: { ...defaultData.settings, ...parsed.settings } });
        }
      } finally {
        setHydrated(true);
      }
    })();
  }, []);

  const persist = async (next: AppData) => {
    setData(next);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const saveSettings = async (update: Partial<Settings>) => {
    await persist({ ...data, settings: { ...data.settings, ...update } });
  };

  const upsertEntryForToday = async (entry: Omit<MoodEntry, "dateKey">) => {
    const nextEntry: MoodEntry = { dateKey: todayKey, ...entry };
    await persist({
      ...data,
      entries: {
        ...data.entries,
        [todayKey]: nextEntry,
      },
    });
  };

  const value = useMemo(
    () => ({
      data,
      hydrated,
      todayKey,
      saveSettings,
      upsertEntryForToday,
      getEntry: (dateKey: string) => data.entries[dateKey],
    }),
    [data, hydrated, todayKey]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}

