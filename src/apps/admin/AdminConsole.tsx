"use client";
import { useEffect, useState } from "react";
import { sb } from "@/lib/supabase";
import { useSite } from "@/lib/site";
import { loadAll, put, make, uniq, maxBytes } from "@/fs/fs";
import { countChanges, discardChanges, publishRemote } from "@/fs/remote";
import { cfg, DEFAULT, ABOUT_SAMPLE, type Config } from "@/lib/config";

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
    // start from the latest draft, so the other person's changes aren't overwritten
    const latest = await sb()!.from("desktop_config").select("config").eq("status", "draft").single();
    if (latest.error) return setMsg(`Save failed: ${latest.error.message}`);
    const next = cfg({ ...cfg(latest.data.config), ...change });
    const { error } = await sb()!.from("desktop_config").update({ config: next, updated_at: new Date().toISOString() }).eq("status", "draft");
    if (error) return setMsg(`Save failed: ${error.message}`);
    setConfig(next);
    setMsg("Draft saved. Visitors won’t see it until you publish.");
  };
  // Stores the picture in Pictures, then points the draft About Me at it.
  const uploadAbout = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return setMsg("Choose a picture file.");
    if (file.size > maxBytes()) return setMsg("That picture is over 10 MB. Choose a smaller one.");
    setMsg("Uploading…");
    try {
      const all = await loadAll();
      const parent = all.find((n) => n.parent === null && n.kind === "folder" && n.name === "Pictures")?.id ?? null;
      const node = make(parent, uniq(all, parent, file.name), "file", file);
      await put(node);
      const url = (await loadAll()).find((n) => n.id === node.id)?.url;
      if (!url) throw new Error("Upload failed. Try again.");
      await saveDraft({ about: url });
      dispatchEvent(new Event("files-changed"));
    } catch (e) {
      setMsg((e as { message?: string }).message ?? "Upload failed. Try again.");
    }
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
      <h3>About Me picture</h3>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="about-prev" src={config?.about ?? ABOUT_SAMPLE} alt="Current About Me" />
      <input type="file" accept="image/*" aria-label="Upload About Me picture" onChange={(e) => { uploadAbout(e.target.files?.[0]); e.target.value = ""; }} />
      <h3>Publish</h3>
      <p>New files, renames, moves, deletes and draft settings all go live when you publish. For the desktop layout, press Sync on the taskbar first.</p>
      <p onMouseEnter={recount}>{waiting} rename, move or delete change(s) waiting. <button className="pill" onClick={recount}>Check again</button></p>
      <button className="pill" onClick={publish}>Publish to public site</button>{" "}
      <button className="pill" disabled={!waiting} onClick={discard}>Discard waiting changes</button>
      {msg && <p>{msg}</p>}
    </div>
  );
}
