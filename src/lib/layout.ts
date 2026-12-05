// The desktop arrangement the admins share. No imports from the app, so config.ts can use it.
export type Layout = {
  folders: Record<string, { name: string; parent: string | null }>;
  loc: Record<string, string>;
  names: Record<string, string>;
  cells: Record<string, [number, number]>;
  hidden: Record<string, boolean>;
  places: Record<string, { x: number; y: number }>; // widget positions
  small: Record<string, boolean>; // shrunk widgets
  pinned: string[];
  iconSize?: "small" | "medium" | "large";
};
export const MAPS = ["folders", "loc", "names", "cells", "hidden", "places", "small"] as const;
export const EMPTY: Layout = { folders: {}, loc: {}, names: {}, cells: {}, hidden: {}, places: {}, small: {}, pinned: [] };

const isMap = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const num = Number.isFinite;
const OK: Record<(typeof MAPS)[number], (v: unknown) => boolean> = {
  folders: (v) => isMap(v) && typeof v.name === "string" && (v.parent === null || typeof v.parent === "string"),
  loc: (v) => typeof v === "string",
  names: (v) => typeof v === "string",
  cells: (v) => Array.isArray(v) && v.length === 2 && v.every(num),
  hidden: (v) => typeof v === "boolean",
  places: (v) => isMap(v) && num(v.x) && num(v.y),
  small: (v) => typeof v === "boolean",
};
// Never trust stored JSON: drop anything with the wrong shape.
export function cleanLayout(x: unknown): Layout | undefined {
  if (!isMap(x)) return;
  const maps = Object.fromEntries(MAPS.map((k) => [k, Object.fromEntries(Object.entries(isMap(x[k]) ? (x[k] as object) : {}).filter(([, v]) => OK[k](v)))]));
  const pinned = Array.isArray(x.pinned) ? x.pinned.filter((p): p is string => typeof p === "string") : [];
  const size = ["small", "medium", "large"].find((s) => s === x.iconSize) as Layout["iconSize"];
  return { ...(maps as unknown as Layout), pinned, ...(size && { iconSize: size }) };
}

// jsonb reorders object keys, so compare with sorted keys.
const same = (a: unknown, b: unknown): boolean => {
  const text = (v: unknown) => JSON.stringify(v, (_, o) => (isMap(o) ? Object.fromEntries(Object.entries(o).sort(([p], [q]) => p.localeCompare(q))) : o));
  return text(a) === text(b);
};

// Three-way merge: what I changed since my last sync wins, everything else comes from the shared copy.
// On a first sync (no base) the shared copy wins and only my extra entries are added.
export function merge(base: Layout | undefined, mine: Layout, theirs: Layout): Layout {
  const pick = <T>(b: T, m: T, t: T) => (!base ? (t ?? m) : same(m, b) ? t : m);
  const out = { ...EMPTY } as Record<string, unknown>;
  for (const k of MAPS) {
    const b = (base?.[k] ?? {}) as Record<string, unknown>, m = mine[k] as Record<string, unknown>, t = theirs[k] as Record<string, unknown>;
    const keys = new Set([...Object.keys(b), ...Object.keys(m), ...Object.keys(t)]);
    out[k] = Object.fromEntries([...keys].map((id) => [id, pick(b[id], m[id], t[id])] as const).filter(([, v]) => v !== undefined));
  }
  out.pinned = !base ? (theirs.pinned.length ? theirs.pinned : mine.pinned) : pick(base.pinned, mine.pinned, theirs.pinned);
  const size = pick(base?.iconSize, mine.iconSize, theirs.iconSize);
  return { ...(out as unknown as Layout), ...(size && { iconSize: size }) };
}
