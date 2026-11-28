import {themes} from "./appearanceColors";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import {createSerializedMutationQueue} from "./serializedMutations";

export type RiseAppearanceMode = "dark" | "light";

export type RiseTheme = {
  mode: RiseAppearanceMode;
  background: string;
  surface: string;
  surfaceStrong: string;
  border: string;
  controlBorder: string;
  text: string;
  muted: string;
  accent: string;
  accentInk: string;
  blueSurface: string;
  blueBorder: string;
};

const STORAGE_KEY = "RISE_APPEARANCE_MODE";
const writeAppearance = createSerializedMutationQueue();



type AppearanceContextValue = {
  mode: RiseAppearanceMode;
  theme: RiseTheme;
  setMode: (mode: RiseAppearanceMode) => Promise<void>;
  ready: boolean;
};

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

export function RiseAppearanceProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<RiseAppearanceMode>("dark");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(STORAGE_KEY).then((saved) => {
      if (active && (saved === "dark" || saved === "light")) setModeState(saved);
    }).catch(() => undefined).finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  const value = useMemo<AppearanceContextValue>(() => ({
    mode,
    theme: themes[mode],
    ready,
    setMode: async (nextMode) => {
      await writeAppearance(async()=>{
        await AsyncStorage.setItem(STORAGE_KEY, nextMode);
        setModeState(nextMode);
      });
    },
  }), [mode, ready]);

  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}

export function useRiseAppearance() {
  const value = useContext(AppearanceContext);
  if (!value) throw new Error("useRiseAppearance must be used inside RiseAppearanceProvider");
  return value;
}
