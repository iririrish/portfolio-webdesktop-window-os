"use client";
import { useEffect, useState } from "react";
import { downloadBlob } from "@/fs/fs";
import { useShell } from "@/desktop/shell";
import { useWM } from "@/wm/store";

// Without an id this is a scratch pad; with one it edits a note saved on the desktop.
export default function Notes({ id }: { id?: string }) {
  const note = useShell((s) => (id ? s.notes[id] : undefined));
  const { addNote, editNote } = useShell();
  const open = useWM((s) => s.open);
  const [draft, setDraft] = useState(() => { try { return localStorage.getItem("note") ?? ""; } catch { return ""; } });
  useEffect(() => { try { localStorage.setItem("note", draft); } catch { /* storage blocked */ } }, [draft]);
  if (id && !note) return <p className="pad">This note was deleted.</p>;

  const text = note ? note.text : draft;
  const write = (t: string) => (id ? editNote(id, t) : setDraft(t));
  const save = () => { open(addNote(text)); setDraft(""); };
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  return (
    <div className="col note-app">
      <div className="menubar">
        {!id && <button disabled={!text.trim()} onClick={save}>Save to Desktop</button>}
        <button disabled={!text} onClick={() => downloadBlob(new Blob([text], { type: "text/plain" }), `${note?.name ?? "note"}.txt`)}>Download</button>
        <button disabled={!text} onClick={() => confirm("Erase the text?") && write("")}>Erase</button>
      </div>
      <textarea className="notes" aria-label="Note" value={text} onChange={(e) => write(e.target.value)} placeholder="Dear diary…" />
      <div className="status"><span>♥ {id ? "Saved on your desktop" : "Draft"}</span><span>{words} {words === 1 ? "word" : "words"}</span></div>
    </div>
  );
}
