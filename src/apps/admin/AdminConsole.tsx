"use client";
import { useEffect, useState } from "react";
import { sb } from "@/lib/supabase";
import { useSite } from "@/lib/site";
import { loadAll } from "@/fs/fs";
import { cfg, DEFAULT } from "@/lib/config";

export default function AdminConsole() {
  const { config, setConfig } = useSite();
  const [imgs, setImgs] = useState<{ name: string; url: string }[]>([]);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    loadAll().then((a) => setImgs(a.filter((n) => n.url && n.mime?.startsWith("image/")).map((n) => ({ name: n.name, url: n.url! }))));
  }, []);

  const saveDraft = async (wallpaper: string) => {
    const next = cfg({ wallpaper });
    const { error } = await sb()!.from("desktop_config").update({ config: next }).eq("status", "draft");
    if (error) return setMsg(`Save failed: ${error.message}`);
    setConfig(next);
    setMsg("Draft saved. Visitors won’t see it until you publish.");
  };
  const publish = async () => {
    const { error } = await sb()!.rpc("publish");
    setMsg(error ? `Publish failed: ${error.message}` : "Published. The public site updates within a minute.");
  };

  return (
    <div className="pad">
      <h3>Wallpaper</h3>
      <select value={config?.wallpaper ?? DEFAULT.wallpaper} onChange={(e) => saveDraft(e.target.value)}>
        <option value={DEFAULT.wallpaper}>Default sky</option>
        {imgs.map((i) => <option key={i.url} value={i.url}>{i.name}</option>)}
      </select>
      <p>Upload images in File Explorer (Pictures), then pick one here.</p>
      <h3>Publish</h3>
      <p>New files, folders and the draft settings go live together. Renames and deletes in File Explorer apply immediately.</p>
      <button onClick={publish}>Publish to public site</button>
      {msg && <p>{msg}</p>}
    </div>
  );
}
