import { create } from "zustand";
import type { Config } from "./config";

type Mode = "public" | "admin";
export const useSite = create<{ mode: Mode; config: Config | null; init: (m: Mode, c: Config) => void; setConfig: (c: Config) => void }>(
  (set) => ({ mode: "public", config: null, init: (mode, config) => set({ mode, config }), setConfig: (config) => set({ config }) })
);
