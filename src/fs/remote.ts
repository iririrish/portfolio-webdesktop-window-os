import { sb } from "@/lib/supabase";
import type { FsNode } from "./fs";

const BUCKET = "assets";
type Row = { id: string; parent_id: string | null; name: string; kind: "folder" | "file"; mime: string | null; size: number | null; storage_path: string | null; is_published: boolean; created_at: string };

// RLS decides what comes back: published rows for visitors, everything for the admin.
export async function loadRemote(admin: boolean): Promise<FsNode[]> {
  const c = sb();
  if (!c) return [];
  const { data, error } = await c.from("nodes").select("*");
  if (error || !data) return [];
  return (data as Row[]).map((r) => ({
    id: r.id, parent: r.parent_id, name: r.name, kind: r.kind, mime: r.mime ?? undefined, size: r.size ?? undefined,
    created: Date.parse(r.created_at), ro: !admin, draft: !r.is_published, path: r.storage_path ?? undefined,
    url: r.storage_path ? c.storage.from(BUCKET).getPublicUrl(r.storage_path).data.publicUrl : undefined,
  }));
}

export async function putRemote(n: FsNode) {
  const c = sb()!;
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
  const ids = [id];
  for (let i = 0; i < ids.length; i++) all.filter((n) => n.parent === ids[i]).forEach((n) => ids.push(n.id));
  const paths = all.filter((n) => ids.includes(n.id) && n.path).map((n) => n.path!);
  if (paths.length) await c.storage.from(BUCKET).remove(paths);
  const { error } = await c.from("nodes").delete().eq("id", id); // child rows cascade
  if (error) throw error;
}
