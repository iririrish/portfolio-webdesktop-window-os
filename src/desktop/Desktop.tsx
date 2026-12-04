"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Wifi124Regular, Speaker224Regular, Battery1024Regular, Search24Regular } from "@fluentui/react-icons";
import { useWM } from "@/wm/store";
import { usePrefs } from "@/lib/prefs";
import { useSite } from "@/lib/site";
import type { Config } from "@/lib/config";
import { APPS } from "@/apps/registry";
import Window from "./Window";
import Calendar from "./Calendar";
import { useApp } from "./useApp";

const SpotifyWidget = dynamic(() => import("@/widgets/SpotifyWidget"), { ssr: false });
const Items = dynamic(() => import("./Items"), { ssr: false }); // reads the saved arrangement from the browser

function Clock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!now) return null;
  return (
    <div className="clock">
      <div>{now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" })}</div>
      <div>{now.toLocaleDateString()}</div>
    </div>
  );
}

export default function Desktop({ mode, config }: { mode: "public" | "admin"; config: Config }) {
  const { wins, open, minimize, focus, snap, restore } = useWM();
  const { theme } = usePrefs();
  const appOf = useApp();
  const live = useSite((s) => s.config);
  const ids = Object.keys(APPS).filter((id) => mode === "admin" || !APPS[id].adminOnly);
  const [start, setStart] = useState(false);
  const [cal, setCal] = useState(false);
  const [q, setQ] = useState("");
  const active = wins.filter((w) => !w.min).sort((a, b) => a.z - b.z).at(-1);

  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => useSite.getState().init(mode, config), [mode, config]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setStart(false); setCal(false); }
      if (!e.ctrlKey || !e.altKey || !active) return;
      const keys: Record<string, () => void> = {
        ArrowLeft: () => snap(active.id, "left"),
        ArrowRight: () => snap(active.id, "right"),
        ArrowUp: () => snap(active.id, "max"),
        ArrowDown: () => restore(active.id),
      };
      if (keys[e.key]) { e.preventDefault(); keys[e.key](); }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [active, snap, restore]);

  const closeAll = () => { setStart(false); setCal(false); };
  const launch = (id: string) => { open(id); closeAll(); };
  const shown = ids.filter((id) => APPS[id].title.toLowerCase().includes(q.toLowerCase()));

  return (
    <div
      className="desk"
      style={{ backgroundImage: `url("${encodeURI((live ?? config).wallpaper)}")` }}
      onContextMenu={(e) => { if (!(e.target as HTMLElement).closest("input,textarea,.win")) e.preventDefault(); }}
    >
      <Items folder={null} />
      <SpotifyWidget />

      <div className="wins">
        {wins.map((w) => <Window key={w.id} w={w} active={w.id === active?.id} />)}
      </div>

      {(start || cal) && <div className="shade" onMouseDown={closeAll} onContextMenu={(e) => { e.preventDefault(); closeAll(); }} />}

      {start && (
        <div className="start">
          <input autoFocus placeholder="Search apps" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="grid">
            {shown.map((id) => (
              <button key={id} onClick={() => launch(id)}>{APPS[id].icon}<span>{APPS[id].title}</span></button>
            ))}
          </div>
          {!shown.length && <p>No apps found</p>}
        </div>
      )}

      {cal && <Calendar />}

      <div className="taskbar">
        <button className={`tbtn${start ? " on" : ""}`} aria-label="Start" onClick={() => { setStart(!start); setCal(false); setQ(""); }}>
          <span className="logo"><i /><i /><i /><i /></span>
        </button>
        <button className="tbtn" aria-label="Search" onClick={() => { setStart(true); setCal(false); setQ(""); }}><Search24Regular /></button>
        <div className="tb-c">
          {wins.map((w) => (
            <button
              key={w.id}
              title={appOf(w.app).title}
              className={`task${active?.id === w.id ? " on" : ""}`}
              onClick={() => (active?.id === w.id ? minimize(w.id) : focus(w.id))}
            >
              {appOf(w.app).icon}<span>{appOf(w.app).title}</span>
            </button>
          ))}
        </div>
        <div className="tray"><Wifi124Regular /><Speaker224Regular /><Battery1024Regular />
          <button className="clock-btn" aria-label="Calendar" aria-expanded={cal} onClick={() => { setCal(!cal); setStart(false); }}><Clock /></button>
         </div>
      </div>
    </div>
  );
}
