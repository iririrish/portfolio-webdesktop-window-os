"use client";
import { useState } from "react";
import { sb } from "@/lib/supabase";
import { useSite } from "@/lib/site";
import { cfg } from "@/lib/config";

// The description under a preview. The admin's are stored with the site settings and go live on Publish.
async function saveShared(id: string, text: string) {
  const table = () => sb()!.from("desktop_config");
  const latest = await table().select("config").eq("status", "draft").single();
  if (latest.error) throw latest.error;
  const draft = cfg(latest.data.config);
  const captions = { ...draft.captions, [id]: text };
  if (!text) delete captions[id];
  const config = { ...draft, captions };
  const { error } = await table().update({ config, updated_at: new Date().toISOString() }).eq("status", "draft");
  if (error) throw error;
  useSite.getState().setConfig(config);
}

// `own` is set for a visitor's own file, whose description stays in their browser.
export default function Caption({ id, own }: { id: string; own?: { text: string; save: (t: string) => Promise<unknown> } }) {
  const admin = useSite((s) => s.mode === "admin");
  const shared = useSite((s) => s.config?.captions?.[id]) ?? "";
  const [draft, setDraft] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [kept, setKept] = useState(own?.text ?? "");
  const stored = own ? kept : shared;
  if (!admin && !own) return stored ? <p className="caption">{stored}</p> : null;

  const text = draft ?? stored;
  const save = async () => {
    try {
      const t = text.trim();
      if (own) { await own.save(t); setKept(t); } else await saveShared(id, t);
      setDraft(null);
      setMsg(own ? "Saved on this device." : "Saved. Publish to show visitors.");
    } catch { setMsg("Couldn't save. Check your connection and press Save again."); }
  };
  return (
    <div className="caption">
      <textarea aria-label="Description" placeholder="Add a description…" maxLength={1000} value={text} onChange={(e) => { setDraft(e.target.value); setMsg(""); }} />
      <div><small role="status">{msg}</small><button className="pill" disabled={text.trim() === stored} onClick={save}>Save description</button></div>
    </div>
  );
}
