import { create } from "zustand";
import { persist } from "zustand/middleware";

// The visitor's own arrangement of desktop shortcuts and folders, saved in this browser only.
// "Items" are app ids or folder ids. A folder id of null means the desktop itself.
export type Cell = [number, number];
type Folder = { name: string; parent: string | null };
export type Note = { name: string; text: string };
type Shell = {
  notes: Record<string, Note>; // saved notes, shown as desktop icons
  addNote: (text: string) => string;
  editNote: (id: string, text: string) => void;
  removeNote: (id: string) => void;
  folders: Record<string, Folder>;
  loc: Record<string, string>; // app id -> folder id
  names: Record<string, string>; // renamed shortcuts
  cells: Record<string, Cell>; // desktop positions
  cut: string[];
  addFolder: (parent: string | null) => string;
  rename: (id: string, name: string) => void;
  removeFolder: (id: string) => void;
  move: (ids: string[], to: string | null) => void;
  setCut: (ids: string[]) => void;
  setCells: (c: Record<string, Cell>) => void;
  reset: () => void;
};

// true if `folder` is `id` or sits inside it
const inside = (folders: Record<string, Folder>, id: string, folder: string | null) => {
  for (let f = folder; f; f = folders[f]?.parent ?? null) if (f === id) return true;
  return false;
};

export const useShell = create<Shell>()(
  persist(
    (set, get) => ({
      folders: {}, loc: {}, names: {}, cells: {}, cut: [], notes: {},
      addNote: (text) => {
        const id = `note-${crypto.randomUUID()}`;
        const base = text.trim().split("\n")[0].slice(0, 30) || "Note";
        const taken = new Set(Object.values(get().notes).map((n) => n.name));
        let name = base;
        for (let i = 2; taken.has(name); i++) name = `${base} (${i})`;
        set((s) => ({ notes: { ...s.notes, [id]: { name, text } } }));
        return id;
      },
      editNote: (id, text) => set((s) => (s.notes[id] ? { notes: { ...s.notes, [id]: { ...s.notes[id], text } } } : s)),
      removeNote: (id) =>
        set((s) => {
          const notes = { ...s.notes }, loc = { ...s.loc }, cells = { ...s.cells };
          delete notes[id]; delete loc[id]; delete cells[id];
          return { notes, loc, cells, cut: s.cut.filter((c) => c !== id) };
        }),
      addFolder: (parent) => {
        const id = `dir-${crypto.randomUUID()}`;
        const taken = new Set(Object.values(get().folders).filter((f) => f.parent === parent).map((f) => f.name));
        let name = "New folder";
        for (let i = 2; taken.has(name); i++) name = `New folder (${i})`;
        set((s) => ({ folders: { ...s.folders, [id]: { name, parent } } }));
        return id;
      },
      rename: (id, name) =>
        set((s) =>
          s.folders[id] ? { folders: { ...s.folders, [id]: { ...s.folders[id], name } } }
          : s.notes[id] ? { notes: { ...s.notes, [id]: { ...s.notes[id], name } } }
          : { names: { ...s.names, [id]: name } }),
      // Deleting a folder moves what's inside up one level, so nothing is lost.
      removeFolder: (id) =>
        set((s) => {
          const gone = s.folders[id];
          if (!gone) return s;
          const folders = { ...s.folders }, loc = { ...s.loc }, cells = { ...s.cells };
          delete folders[id];
          delete cells[id];
          for (const [k, f] of Object.entries(folders)) if (f.parent === id) folders[k] = { ...f, parent: gone.parent };
          for (const [k, v] of Object.entries(loc)) if (v === id) { if (gone.parent) loc[k] = gone.parent; else delete loc[k]; }
          return { folders, loc, cells, cut: s.cut.filter((c) => c !== id) };
        }),
      move: (ids, to) =>
        set((s) => {
          const folders = { ...s.folders }, loc = { ...s.loc }, cells = { ...s.cells };
          for (const id of ids) {
            if (folders[id]) {
              if (inside(folders, id, to) || folders[id].parent === to) continue;
              folders[id] = { ...folders[id], parent: to };
            } else {
              if ((loc[id] ?? null) === to) continue;
              if (to) loc[id] = to; else delete loc[id];
            }
            delete cells[id];
          }
          return { folders, loc, cells, cut: [] };
        }),
      setCut: (cut) => set({ cut }),
      setCells: (cells) => set({ cells }),
      reset: () => set({ folders: {}, loc: {}, names: {}, cells: {}, cut: [] }),
    }),
    { name: "shell-v1", partialize: ({ folders, loc, names, cells, notes }) => ({ folders, loc, names, cells, notes }) }
  )
);
