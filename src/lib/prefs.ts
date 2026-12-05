import { create } from "zustand";
import { persist } from "zustand/middleware";

type Theme = "light" | "dark";
export type IconSize = "small" | "medium" | "large";
export const WIDGETS: Record<string, string> = { clock: "Clock", calendar: "Calendar", note: "Notes", music: "Now playing" };

type Prefs = {
  places: Record<string, { x: number; y: number }>; setPlace: (key: string, x: number, y: number) => void;
  small: Record<string, boolean>; toggleSmall: (id: string, now: boolean) => void;
  shown: Record<string, boolean>; toggleShown: (id: string) => void;
  theme: Theme; setTheme: (t: Theme) => void;
  iconSize: IconSize; setIconSize: (s: IconSize) => void;
  widgets: boolean; setWidgets: (v: boolean) => void;
  brightness: number; setBrightness: (v: number) => void;
};
export const usePrefs = create<Prefs>()(
  persist(
    (set) => ({
      places: {}, setPlace: (key, x, y) => set((s) => ({ places: { ...s.places, [key]: { x, y } } })),
      small: {}, toggleSmall: (id, now) => set((s) => ({ small: { ...s.small, [id]: !now } })),
      shown: {}, toggleShown: (id) => set((s) => ({ shown: { ...s.shown, [id]: s.shown[id] === false } })),
      theme: "light", setTheme: (theme) => set({ theme }),
      iconSize: "medium", setIconSize: (iconSize) => set({ iconSize }),
      widgets: true, setWidgets: (widgets) => set({ widgets }),
      brightness: 100, setBrightness: (brightness) => set({ brightness }),
    }),
    { name: "prefs-v3" }
  )
);
