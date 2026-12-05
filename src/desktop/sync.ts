import { sb } from "@/lib/supabase";
import { useSite } from "@/lib/site";
import { usePrefs } from "@/lib/prefs";
import { cfg } from "@/lib/config";
import { cleanLayout, merge, type Layout } from "@/lib/layout";
import { useShell, NOTES_FOLDER } from "./shell";

// Notes stay private to each browser, so they are left out of the shared layout.
const isNote = (id: string) => id.startsWith("note-") || id === NOTES_FOLDER;
const pick = <T>(o: Record<string, T>, notes: boolean) => Object.fromEntries(Object.entries(o).filter(([id]) => isNote(id) === notes));

function mine(): Layout {
  const s = useShell.getState(), p = usePrefs.getState();
  return {
    folders: pick(s.folders, false), loc: pick(s.loc, false), names: s.names, cells: pick(s.cells, false), hidden: s.hidden,
    pinned: s.pinned, places: p.places, small: p.small, iconSize: p.iconSize,
  };
}
function use(l: Layout) {
  const s = useShell.getState();
  useShell.setState({
    folders: { ...l.folders, ...pick(s.folders, true) },
    loc: { ...l.loc, ...pick(s.loc, true) },
    cells: { ...l.cells, ...pick(s.cells, true) },
    names: l.names, hidden: l.hidden, pinned: l.pinned,
  });
  usePrefs.setState({ places: l.places, small: l.small, ...(l.iconSize && { iconSize: l.iconSize }) });
}
const BASE = "sync-base";
const lastSynced = () => { try { return cleanLayout(JSON.parse(localStorage.getItem(BASE) ?? "null")); } catch { return undefined; } };

// Combine my changes with the other admin's, and save the result to the draft.
export async function sync() {
  const table = () => sb()!.from("desktop_config");
  const { data, error } = await table().select("config,updated_at").eq("status", "draft").single();
  if (error) throw new Error("Couldn't reach the database. Check your connection and sign-in, then press Sync again.");
  const draft = cfg(data.config);
  const layout = draft.layout ? merge(lastSynced(), mine(), draft.layout) : mine();
  const config = { ...draft, layout };
  const saved = await table().update({ config, updated_at: new Date().toISOString() }).eq("status", "draft").eq("updated_at", data.updated_at).select("status");
  if (saved.error) throw new Error("Couldn't save. Press Sync again.");
  if (!saved.data.length) throw new Error("The other person synced at the same moment. Press Sync again.");
  use(layout);
  try { localStorage.setItem(BASE, JSON.stringify(layout)); } catch { /* storage blocked */ }
  useSite.getState().setConfig(config);
  dispatchEvent(new Event("files-changed")); // File Explorer reloads the latest files
}
