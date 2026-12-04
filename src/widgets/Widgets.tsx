"use client";
import { useEffect, useState, type ReactNode } from "react";
import { Rnd } from "react-rnd";
import Calendar from "@/desktop/Calendar";
import { usePrefs, WIDGETS } from "@/lib/prefs";
import { SpotifyPlayer } from "./Spotify";

function BigClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  return (
    <div className="bigclock">
      <b>{now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</b>
      <span>{now.toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" })}</span>
    </div>
  );
}

function Sticky() {
  const [text, setText] = useState(() => { try { return localStorage.getItem("sticky") ?? ""; } catch { return ""; } });
  useEffect(() => { try { localStorage.setItem("sticky", text); } catch { /* storage blocked */ } }, [text]);
  return <textarea className="sticky" aria-label="Sticky note" placeholder="Write a little note…" value={text} onChange={(e) => setText(e.target.value)} />;
}

// A card that can be dragged by its title bar. Minimising hides the body without removing it, so music keeps playing.
function Card({ id, x, y, w, children }: { id: string; x: number; y: number; w: number; children: ReactNode }) {
  const [min, setMin] = useState(false);
  const show = usePrefs((s) => s.widgets && s.shown[id] !== false);
  return (
    <Rnd className="widget" style={show ? undefined : { display: "none" }} default={{ x: Math.max(0, x), y, width: w, height: "auto" }} bounds="parent" enableResizing={false} dragHandleClassName="widget-bar" cancel="button">
      <div className="widget-bar">
        <span>♥ {WIDGETS[id]}</span>
        <button aria-label={`${min ? "Show" : "Hide"} ${WIDGETS[id]}`} onClick={() => setMin(!min)}>{min ? "+" : "–"}</button>
      </div>
      <div className="widget-body" hidden={min}>{children}</div>
    </Rnd>
  );
}

export default function Widgets() {
  const [W] = useState(() => innerWidth);
  return (
    <div className="widgets">
      <Card id="clock" x={W / 2 - 130} y={16} w={260}><BigClock /></Card>
      <Card id="music" x={W - 316} y={16} w={300}><SpotifyPlayer /></Card>
      <Card id="calendar" x={W - 316} y={220} w={300}><Calendar /></Card>
      <Card id="note" x={W - 560} y={220} w={228}><Sticky /></Card>
    </div>
  );
}
