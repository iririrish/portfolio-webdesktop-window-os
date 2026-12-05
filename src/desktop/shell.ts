import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { EMPTY, type Layout } from "@/lib/layout";

// The visitor's own arrangement of desktop shortcuts and folders, saved in this browser only.
// "Items" are app ids or folder ids. A folder id of null means the desktop itself.
export type Cell = [number, number];
type Folder = { name: string; parent: string | null };
export type Note = { name: string; text: string };
export const NOTES_FOLDER = "dir-notes";
const HIDDEN: Record<string, boolean> = { settings: true }; // lives in Start
export const isHidden = (hidden: Record<string, boolean>, id: string) => !!hidden[id] || !!HIDDEN[id];
// The admin desktop has its own storage, so visiting the public page doesn't overwrite unsynced changes.
const ADMIN = typeof location !== "undefined" && location.pathname.startsWith("/admin");
type Shell = {
  shared: string[]; // folders published by the admin; visitors cannot change them
  applyPublished: (l: Layout | undefined) => void;
  hidden: Record<string, boolean>; // apps removed from the desktop
  setHidden: (id: string, v: boolean) => void;
  pinned: string[]; // apps pinned to the taskbar
  togglePin: (id: string) => void;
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
      folders: {}, loc: {}, names: {}, cells: {}, cut: [], notes: {}, hidden: HIDDEN, pinned: [], shared: [],
      // Visitors: apps and the admin's folders follow the published layout; their own folders and notes stay.
      applyPublished: (layout) =>
        set((s) => {
          const l = layout ?? EMPTY;
          const own = (id: string) => id.startsWith("note-") || (id.startsWith("dir-") && !s.shared.includes(id) && !l.folders[id]);
          const keep = <T>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).filter(([id]) => own(id)));
          const folders = { ...keep(s.folders), ...l.folders };
          for (const [id, f] of Object.entries(folders)) if (f.parent && !folders[f.parent]) folders[id] = { ...f, parent: null };
          return {
            folders, loc: { ...keep(s.loc), ...l.loc }, cells: { ...keep(s.cells), ...l.cells },
            names: l.names, hidden: { ...HIDDEN, ...l.hidden }, shared: Object.keys(l.folders),
          };
        }),
      setHidden: (id, v) => set((s) => ({ hidden: { ...s.hidden, [id]: v } })),
      togglePin: (id) => set((s) => ({ pinned: s.pinned.includes(id) ? s.pinned.filter((p) => p !== id) : [...s.pinned, id] })),
      addNote: (text) => {
        const id = `note-${crypto.randomUUID()}`;
        const base = text.trim().split("\n")[0].slice(0, 30) || "Note";
        const taken = new Set(Object.values(get().notes).map((n) => n.name));
        let name = base;
        for (let i = 2; taken.has(name); i++) name = `${base} (${i})`;
        // Saved notes go into a "My Notes" folder on the desktop.
        set((s) => ({
          notes: { ...s.notes, [id]: { name, text } },
          folders: s.folders[NOTES_FOLDER] ? s.folders : { ...s.folders, [NOTES_FOLDER]: { name: "My Notes", parent: null } },
          loc: { ...s.loc, [id]: NOTES_FOLDER },
        }));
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
      reset: () => set({ folders: {}, loc: {}, names: {}, cells: {}, cut: [], hidden: HIDDEN, pinned: [] }),
    }),
    {
      name: ADMIN ? "shell-admin" : "shell-v1",
      storage: createJSONStorage(() => ({
        // the first admin visit starts from the arrangement already in this browser
        getItem: (k) => localStorage.getItem(k) ?? (ADMIN ? localStorage.getItem("shell-v1") : null),
        setItem: (k, v) => localStorage.setItem(k, v),
        removeItem: (k) => localStorage.removeItem(k),
      })),
      version: 1,
      // Version 0: notes sat loose on the desktop and Settings had an icon.
      migrate: (old) => {
        const s = old as Shell;
        const loose = Object.keys(s.notes ?? {}).filter((id) => !s.loc?.[id]);
        if (loose.length) {
          s.folders = { ...s.folders, [NOTES_FOLDER]: { name: "My Notes", parent: null } };
          s.loc = { ...s.loc, ...Object.fromEntries(loose.map((id) => [id, NOTES_FOLDER])) };
        }
        return { ...s, hidden: HIDDEN, pinned: [] };
      },
      partialize: ({ folders, loc, names, cells, notes, hidden, pinned, shared }) => ({ folders, loc, names, cells, notes, hidden, pinned, shared }),
    }
  )
);
