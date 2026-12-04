import { create } from "zustand";
import { persist } from "zustand/middleware";

type Theme = "light" | "dark";
export type IconSize = "small" | "medium" | "large";
export const WIDGETS: Record<string, string> = { clock: "Clock", calendar: "Calendar", note: "Sticky note", music: "Now playing" };

type Prefs = {
  shown: Record<string, boolean>; toggleShown: (id: string) => void;
  theme: Theme; setTheme: (t: Theme) => void;
  iconSize: IconSize; setIconSize: (s: IconSize) => void;
  widgets: boolean; setWidgets: (v: boolean) => void;
  brightness: number; setBrightness: (v: number) => void;
};
export const usePrefs = create<Prefs>()(
  persist(
    (set) => ({
      shown: {}, toggleShown: (id) => set((s) => ({ shown: { ...s.shown, [id]: s.shown[id] === false } })),
      theme: "light", setTheme: (theme) => set({ theme }),
      iconSize: "medium", setIconSize: (iconSize) => set({ iconSize }),
      widgets: true, setWidgets: (widgets) => set({ widgets }),
      brightness: 100, setBrightness: (brightness) => set({ brightness }),
    }),
    { name: "prefs-v3" }
  )
);
