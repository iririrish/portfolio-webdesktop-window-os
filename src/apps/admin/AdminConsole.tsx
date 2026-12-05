"use client";
import { useEffect, useState } from "react";
import { sb } from "@/lib/supabase";
import { useSite } from "@/lib/site";
import { loadAll } from "@/fs/fs";
import { countChanges, discardChanges, publishRemote } from "@/fs/remote";
import { cfg, DEFAULT, type Config } from "@/lib/config";

export default function AdminConsole() {
  const { config, setConfig } = useSite();
  const [imgs, setImgs] = useState<{ name: string; url: string }[]>([]);
  const [msg, setMsg] = useState("");
  const [waiting, setWaiting] = useState(0);
  const recount = () => countChanges().then(setWaiting);
  useEffect(() => { recount(); addEventListener("focus", recount); return () => removeEventListener("focus", recount); }, []);
  useEffect(() => {
    loadAll().then((a) => setImgs(a.filter((n) => n.url?.startsWith("https://") && n.mime?.startsWith("image/")).map((n) => ({ name: n.name, url: n.url! }))));
  }, []);

  const saveDraft = async (change: Partial<Config>) => {
    const next = cfg({ ...(config ?? DEFAULT), ...change });
    const { error } = await sb()!.from("desktop_config").update({ config: next }).eq("status", "draft");
    if (error) return setMsg(`Save failed: ${error.message}`);
    setConfig(next);
    setMsg("Draft saved. Visitors won’t see it until you publish.");
  };
  const attempt = async (f: () => Promise<void>, done: string) => {
    try {
      await f();
      setMsg(done);
    } catch (e) {
      setMsg((e as { message?: string }).message ?? "Something went wrong.");
    }
    await recount();
    dispatchEvent(new Event("files-changed"));
  };
  const publish = () => attempt(publishRemote, "Published. The public site updates within a minute.");
  const discard = () =>
    confirm("Undo all waiting renames, moves and deletes?") && attempt(discardChanges, "Waiting changes discarded.");

  return (
    <div className="pad">
      <h3>Wallpaper</h3>
      <label>Landscape (wide screens){" "}
        <select value={config?.wallpaper ?? DEFAULT.wallpaper} onChange={(e) => saveDraft({ wallpaper: e.target.value })}>
          <option value={DEFAULT.wallpaper}>Default sky</option>
          {imgs.map((i) => <option key={i.url} value={i.url}>{i.name}</option>)}
        </select>
      </label>
      <label>Portrait (upright tablets and phones){" "}
        <select value={config?.wallpaperPortrait ?? ""} onChange={(e) => saveDraft({ wallpaperPortrait: e.target.value })}>
          <option value="">Same as landscape</option>
          {imgs.map((i) => <option key={i.url} value={i.url}>{i.name}</option>)}
        </select>
      </label>
      <p>Upload images in File Explorer (Pictures), reopen this window, then pick them here.</p>
      <h3>Publish</h3>
      <p>New files, renames, moves, deletes and draft settings all go live when you publish.</p>
      <p onMouseEnter={recount}>{waiting} rename, move or delete change(s) waiting. <button className="pill" onClick={recount}>Check again</button></p>
      <button className="pill" onClick={publish}>Publish to public site</button>{" "}
      <button className="pill" disabled={!waiting} onClick={discard}>Discard waiting changes</button>
      {msg && <p>{msg}</p>}
    </div>
  );
}
