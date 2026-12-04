import { create } from "zustand";
import { persist } from "zustand/middleware";

type Theme = "light" | "dark";
export const usePrefs = create<{ theme: Theme; setTheme: (t: Theme) => void }>()(
  persist((set) => ({ theme: "light", setTheme: (theme) => set({ theme }) }), { name: "prefs-v3" })
);
