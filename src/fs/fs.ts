import { createStore, entries, set, del, type UseStore } from "idb-keyval";
import { sb } from "@/lib/supabase";
import { useSite } from "@/lib/site";
import { loadRemote, putRemote, removeRemote } from "./remote";
import { withStatic } from "./static";

export type FsNode = {
  id: string; parent: string | null; name: string; kind: "folder" | "file";
  mime?: string; size?: number; blob?: Blob; ro?: boolean; created: number;
  url?: string; path?: string; draft?: boolean; // set for Supabase-backed nodes
  link?: string; // a .url website shortcut
  desc?: string; // a visitor's description of their own file
  changed?: boolean; // admin: rename or move waiting for Publish
  app?: string; // a desktop shortcut shown in File Explorer
  shell?: boolean; // a desktop folder or shortcut
};
// Admin mode writes to Supabase (permanent); public mode writes to this browser only.
const admin = () => useSite.getState().mode === "admin";
export const maxBytes = () => (admin() ? 10 : 25) * 1024 * 1024;

// Permanent, read-only content. Phase 4 replaces this with Supabase `nodes`.
const PERMANENT: FsNode[] = ["Documents", "Pictures", "Videos"].map((n) => ({
  id: `p:${n}`, parent: null, name: n, kind: "folder", ro: true, created: 0,
}));

let s: UseStore | undefined; // lazy: indexedDB doesn't exist during SSR
const store = () => (s ??= createStore("desktop", "fs"));

export async function loadAll(): Promise<FsNode[]> {
  if (admin()) return withStatic(await loadRemote(true));
  const local = (await entries<string, FsNode>(store())).map(([, v]) => v);
  return [...withStatic(sb() ? await loadRemote(false) : PERMANENT), ...local];
}
export const put = (n: FsNode) => (admin() ? putRemote(n) : set(n.id, n, store()));
export const make = (parent: string | null, name: string, kind: FsNode["kind"], f?: File): FsNode => ({
  id: crypto.randomUUID(), parent, name, kind, created: Date.now(),
  ...(f && { mime: f.type, size: f.size, blob: f }),
});
export async function remove(all: FsNode[], id: string): Promise<void> {
  if (admin()) return removeRemote(all.filter((n) => !n.id.startsWith("static:")), id);
  for (const k of all.filter((n) => n.parent === id)) await remove(all, k.id);
  await del(id, store());
}
// true if `folder` is `id` itself or sits inside it (blocks moving a folder into itself)
export function isInside(all: FsNode[], id: string, folder: string | null): boolean {
  let n = all.find((x) => x.id === folder);
  while (n) { if (n.id === id) return true; n = all.find((x) => x.id === n!.parent); }
  return false;
}
// "a.txt" -> "a (2).txt" when the name is taken in that folder
export function uniq(all: FsNode[], parent: string | null, name: string, self?: string) {
  const taken = new Set(all.filter((n) => n.parent === parent && n.id !== self).map((n) => n.name));
  if (!taken.has(name)) return name;
  const dot = name.lastIndexOf(".");
  const [b, e] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ""];
  let i = 2;
  while (taken.has(`${b} (${i})${e}`)) i++;
  return `${b} (${i})${e}`;
}

// Save a visitor-made file (drawing, photo) into the Pictures folder
export async function saveFile(name: string, blob: Blob) {
  const all = await loadAll();
  const parent = all.find((n) => n.parent === null && n.kind === "folder" && n.name === "Pictures")?.id ?? null;
  const f = new File([blob], uniq(all, parent, name), { type: blob.type });
  await put(make(parent, f.name, "file", f));
  dispatchEvent(new Event("files-changed")); // open File Explorer windows reload
}
export function downloadBlob(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
