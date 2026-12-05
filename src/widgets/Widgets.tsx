"use client";
import { useEffect, useState, type ReactNode } from "react";
import { Rnd } from "react-rnd";
import Calendar from "@/desktop/Calendar";
import { useShell } from "@/desktop/shell";
import { useWM } from "@/wm/store";
import { usePrefs } from "@/lib/prefs";
import { SpotifyPlayer } from "./Spotify";

const two = (n: number) => String(n).padStart(2, "0");

function FlipClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  return (
    <div className="flip">
      <div>{[now.getHours(), now.getMinutes(), now.getSeconds()].map((n, i) => <b key={i}>{two(n)}</b>)}</div>
      <span>{now.toLocaleDateString("en", { weekday: "short" })}, {two(now.getDate())}/{two(now.getMonth() + 1)}</span>
    </div>
  );
}

// A little list of notes. Each saved note also appears as an icon on the desktop.
function NoteList() {
  const notes = useShell((s) => s.notes);
  const addNote = useShell((s) => s.addNote);
  const open = useWM((s) => s.open);
  const [text, setText] = useState(() => { try { return localStorage.getItem("sticky") ?? ""; } catch { return ""; } });
  useEffect(() => { try { localStorage.setItem("sticky", text); } catch { /* storage blocked */ } }, [text]);
  const list = Object.entries(notes).reverse();
  return (
    <div className="notelist">
      <div className="notelist-side"><i>🍰</i><b>{list.length}</b><span>☆*:.｡.</span></div>
      <div className="notelist-main">
        <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) { addNote(text.trim()); setText(""); } }}>
          <input aria-label="New note" placeholder="write a note ♡" maxLength={200} value={text} onChange={(e) => setText(e.target.value)} />
          <button disabled={!text.trim()}>Save</button>
        </form>
        <ul>
          {list.map(([id, n]) => <li key={id}><button onClick={() => open(id)}>{n.text || n.name}</button></li>)}
          {!list.length && <li className="hint">Saved notes show here and on the desktop.</li>}
        </ul>
      </div>
    </div>
  );
}

// A draggable card. Hidden cards stay mounted, so music keeps playing.
function Card({ id, x, y, w, children }: { id: string; x: number; y: number; w: number; children: ReactNode }) {
  const show = usePrefs((s) => s.widgets && s.shown[id] !== false);
  return (
    <Rnd className={`widget w-${id}`} style={show ? undefined : { display: "none" }} default={{ x: Math.max(0, x), y, width: w, height: "auto" }} bounds="parent" enableResizing={false} cancel="button,input,iframe">
      {children}
    </Rnd>
  );
}

export default function Widgets() {
  const [W, setW] = useState(() => innerWidth);
  // Rotating a tablet lays the cards out again.
  useEffect(() => {
    const m = matchMedia("(orientation: portrait)");
    const turn = () => requestAnimationFrame(() => setW(innerWidth));
    m.addEventListener("change", turn);
    return () => m.removeEventListener("change", turn);
  }, []);
  const right = W - 300, left = W - 592;
  return (
    <div className="widgets" key={W}>
      <Card id="clock" x={left} y={16} w={280}><FlipClock /></Card>
      <Card id="note" x={left} y={190} w={280}><NoteList /></Card>
      <Card id="music" x={right} y={16} w={284}><SpotifyPlayer /></Card>
      <Card id="calendar" x={right} y={204} w={284}><Calendar /></Card>
    </div>
  );
}
