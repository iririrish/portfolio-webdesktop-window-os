"use client";
import { useEffect, useState } from "react";
import { downloadBlob } from "@/fs/fs";

export default function Notes() {
  const [text, setText] = useState(() => { try { return localStorage.getItem("note") ?? ""; } catch { return ""; } });
  useEffect(() => { try { localStorage.setItem("note", text); } catch { /* storage blocked */ } }, [text]);
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  return (
    <div className="col note-app">
      <div className="menubar">
        <button disabled={!text} onClick={() => downloadBlob(new Blob([text], { type: "text/plain" }), "note.txt")}>Download</button>
        <button disabled={!text} onClick={() => confirm("Erase this note?") && setText("")}>Erase</button>
      </div>
      <textarea className="notes" aria-label="Note" value={text} onChange={(e) => setText(e.target.value)} placeholder="Dear diary…" />
      <div className="status"><span>♥ Saves as you type</span><span>{words} {words === 1 ? "word" : "words"}</span></div>
    </div>
  );
}
