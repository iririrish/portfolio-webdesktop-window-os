import { sb } from "@/lib/supabase";
import type { FsNode } from "./fs";

const BUCKET = "assets";
type Row = { id: string; parent_id: string | null; name: string; kind: "folder" | "file"; mime: string | null; size: number | null; storage_path: string | null; is_published: boolean; created_at: string };
type Change = { node_id: string; parent_id: string | null; name: string; deleted: boolean };

const NEEDS_SQL = "Run supabase/migrations/0002_pending_changes.sql in Supabase first. Nothing was changed.";

async function rows() {
  const c = sb()!;
  const { data, error } = await c.from("nodes").select("*");
  return error || !data ? [] : (data as Row[]);
}
async function changes() {
  const { data, error } = await sb()!.from("node_changes").select("*");
  return error || !data ? [] : (data as Change[]);
}

// RLS decides what comes back: published rows for visitors, everything for the admin.
// The admin also sees waiting changes applied, so the desktop looks as it will after publishing.
export async function loadRemote(admin: boolean): Promise<FsNode[]> {
  const c = sb();
  if (!c) return [];
  const pending = new Map((admin ? await changes() : []).map((x) => [x.node_id, x]));
  const all = (await rows()).map((r): FsNode => {
    const p = pending.get(r.id);
    return {
      id: r.id, parent: p ? p.parent_id : r.parent_id, name: p ? p.name : r.name, kind: r.kind, mime: r.mime ?? undefined, size: r.size ?? undefined,
      created: Date.parse(r.created_at), ro: !admin, draft: !r.is_published, changed: !!p, path: r.storage_path ?? undefined,
      url: r.storage_path ? c.storage.from(BUCKET).getPublicUrl(r.storage_path).data.publicUrl : undefined,
    };
  });
  // hide items waiting to be deleted, along with everything inside them
  const gone = deletedIds(all, pending);
  return all.filter((n) => !gone.has(n.id));
}

function deletedIds(all: FsNode[], pending: Map<string, Change>) {
  const gone = new Set([...pending.values()].filter((p) => p.deleted).map((p) => p.node_id));
  for (let grew = true; grew; ) {
    grew = false;
    for (const n of all) if (n.parent && gone.has(n.parent) && !gone.has(n.id)) { gone.add(n.id); grew = true; }
  }
  return gone;
}

async function current(id: string) {
  const { data, error } = await sb()!.from("nodes").select("name,parent_id,is_published").eq("id", id).maybeSingle();
  if (error) throw error;
  return data as Pick<Row, "name" | "parent_id" | "is_published"> | null;
}

export async function putRemote(n: FsNode) {
  const c = sb()!;
  const row = await current(n.id);
  if (row?.is_published) {
    const same = row.name === n.name && row.parent_id === n.parent;
    const { error } = same
      ? await c.from("node_changes").delete().eq("node_id", n.id)
      : await c.from("node_changes").upsert({ node_id: n.id, name: n.name, parent_id: n.parent, deleted: false });
    if (error) throw new Error(NEEDS_SQL);
    return;
  }
  let path = n.path;
  if (n.kind === "file" && n.blob && !path) {
    path = `${n.id}-${n.name.replace(/[^\w.-]/g, "_")}`;
    const { error } = await c.storage.from(BUCKET).upload(path, n.blob, { contentType: n.mime, cacheControl: "31536000" });
    if (error) throw error;
  }
  const { error } = await c.from("nodes").upsert({
    id: n.id, parent_id: n.parent, name: n.name, kind: n.kind, mime: n.mime ?? null, size: n.size ?? null, storage_path: path ?? null,
  });
  if (error) throw error;
}

export async function removeRemote(all: FsNode[], id: string) {
  const c = sb()!;
  const row = await current(id);
  if (!row) return;
  if (row.is_published) {
    // stays live until Publish
    const { error } = await c.from("node_changes").upsert({ node_id: id, name: row.name, parent_id: row.parent_id, deleted: true });
    if (error) throw new Error(NEEDS_SQL);
    return;
  }
  // a draft nobody has seen: delete now
  const ids = [id];
  for (let i = 0; i < ids.length; i++) all.filter((n) => n.parent === ids[i] && n.draft).forEach((n) => ids.push(n.id));
  const paths = all.filter((n) => ids.includes(n.id) && n.draft && n.path).map((n) => n.path!);
  const { error } = await c.from("nodes").delete().eq("id", id); // child rows cascade
  if (error) throw error;
  if (paths.length) await c.storage.from(BUCKET).remove(paths);
}

export const countChanges = async () => (await changes()).length;
export async function discardChanges() {
  const { error } = await sb()!.from("node_changes").delete().not("node_id", "is", null);
  if (error) throw new Error(NEEDS_SQL);
}

// Publishes, then removes the stored files of anything that was deleted.
export async function publishRemote() {
  const c = sb()!;
  // refuse on the old database function, which would ignore waiting changes
  const probe = await c.from("node_changes").select("node_id").limit(1);
  if (probe.error) throw new Error(NEEDS_SQL);
  const pending = new Map((await changes()).map((x) => [x.node_id, x]));
  const all = (await rows()).map((r): FsNode => {
    const p = pending.get(r.id);
    return { id: r.id, parent: p ? p.parent_id : r.parent_id, name: r.name, kind: r.kind, created: 0, path: r.storage_path ?? undefined };
  });
  const gone = deletedIds(all, pending);
  const { error } = await c.rpc("publish");
  if (error) throw error;
  const paths = all.filter((n) => gone.has(n.id) && n.path).map((n) => n.path!);
  if (paths.length) await c.storage.from(BUCKET).remove(paths);
}
