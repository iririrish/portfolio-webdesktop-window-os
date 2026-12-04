import { create } from "zustand";
import { APPS } from "@/apps/registry";

export const TASKBAR_H = 36;
export type Geo = { x: number; y: number; w: number; h: number };
export type Win = Geo & { id: string; app: string; min: boolean; z: number; prev?: Geo };
type Snap = "left" | "right" | "max";

type WM = {
  wins: Win[];
  top: number;
  open: (app: string) => void;
  focus: (id: string) => void;
  minimizeAll: () => void;
  minimize: (id: string) => void;
  close: (id: string) => void;
  move: (id: string, g: Geo) => void;
  snap: (id: string, s: Snap) => void;
  restore: (id: string) => void;
};

// shortcut: snapped size is computed once, not tracked on browser resize; re-snap if needed
const geo = (s: Snap): Geo => {
  const W = innerWidth, H = innerHeight - TASKBAR_H;
  return s === "max" ? { x: 0, y: 0, w: W, h: H } : { x: s === "left" ? 0 : W / 2, y: 0, w: W / 2, h: H };
};
const upd = (id: string, f: (w: Win) => Win) => (s: WM) => ({ wins: s.wins.map((w) => (w.id === id ? f(w) : w)) });

export const useWM = create<WM>((set) => ({
  wins: [],
  top: 1,
  open: (app) => {
    const href = APPS[app]?.href;
    if (href) return void window.open(href, "_blank", "noopener,noreferrer");
    set((s) => {
      const n = s.wins.length % 8;
      const [w, h] = APPS[app.startsWith("folder:") ? "explorer" : app.split(":")[0]]?.size ?? [560, 380];
      const win: Win = { id: `${app}-${Date.now()}`, app, x: 80 + n * 28, y: 30 + n * 28, w, h, min: false, z: s.top + 1 };
      return { top: s.top + 1, wins: [...s.wins, win] };
    });
  },
  focus: (id) => set((s) => ({ top: s.top + 1, ...upd(id, (w) => ({ ...w, min: false, z: s.top + 1 }))(s) })),
  minimizeAll: () => set((s) => ({ wins: s.wins.map((w) => ({ ...w, min: true })) })),
  minimize: (id) => set(upd(id, (w) => ({ ...w, min: true }))),
  close: (id) => set((s) => ({ wins: s.wins.filter((w) => w.id !== id) })),
  move: (id, g) => set(upd(id, (w) => ({ ...w, ...g }))),
  snap: (id, side) => set(upd(id, (w) => ({ ...w, ...geo(side), prev: w.prev ?? { x: w.x, y: w.y, w: w.w, h: w.h } }))),
  restore: (id) => set(upd(id, (w) => (w.prev ? { ...w, ...w.prev, prev: undefined } : w))),
}));
