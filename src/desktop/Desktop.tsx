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

const Icons = dynamic(() => import("./Icons"), { ssr: false }); // reads saved positions from the browser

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
  const { theme, setTheme } = usePrefs();
  const live = useSite((s) => s.config);
  const ids = Object.keys(APPS).filter((id) => mode === "admin" || !APPS[id].adminOnly);
  const [start, setStart] = useState(false);
  const [cal, setCal] = useState(false);
  const [q, setQ] = useState("");
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const active = wins.filter((w) => !w.min).sort((a, b) => a.z - b.z).at(-1);

  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => useSite.getState().init(mode, config), [mode, config]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setStart(false); setMenu(null); setCal(false); }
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

  const closeAll = () => { setStart(false); setMenu(null); setCal(false); };
  const launch = (id: string) => { open(id); closeAll(); };
  const shown = ids.filter((id) => APPS[id].title.toLowerCase().includes(q.toLowerCase()));

  return (
    <div
      className="desk"
      style={{ backgroundImage: `url("${encodeURI((live ?? config).wallpaper)}")` }}
      onContextMenu={(e) => {
        if ((e.target as HTMLElement).closest(".win,.taskbar,.start,.cal,.ico,.menu")) return;
        e.preventDefault();
        setStart(false);
        setCal(false);
        setMenu({ x: e.clientX, y: e.clientY });
      }}
    >
      <Icons ids={ids} />

      <div className="wins">
        {wins.map((w) => <Window key={w.id} w={w} active={w.id === active?.id} />)}
      </div>

      {(start || menu || cal) && <div className="shade" onMouseDown={closeAll} onContextMenu={(e) => { e.preventDefault(); closeAll(); }} />}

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

      {menu && (
        <div className="ctx" style={{ left: Math.min(menu.x, innerWidth - 208), top: Math.min(menu.y, innerHeight - 120) }}>
          <button onClick={() => launch("settings")}>Personalize</button>
          <button onClick={() => { setTheme(theme === "dark" ? "light" : "dark"); closeAll(); }}>
            Switch to {theme === "dark" ? "light" : "dark"} mode
          </button>
        </div>
      )}

      {cal && <Calendar />}

      <div className="taskbar">
        <button className={`tbtn${start ? " on" : ""}`} aria-label="Start" onClick={() => { setStart(!start); setCal(false); setMenu(null); setQ(""); }}>
          <span className="logo"><i /><i /><i /><i /></span>
        </button>
        <button className="tbtn" aria-label="Search" onClick={() => { setStart(true); setCal(false); setMenu(null); setQ(""); }}><Search24Regular /></button>
        <div className="tb-c">
          {wins.map((w) => (
            <button
              key={w.id}
              title={APPS[w.app].title}
              className={`task${active?.id === w.id ? " on" : ""}`}
              onClick={() => (active?.id === w.id ? minimize(w.id) : focus(w.id))}
            >
              {APPS[w.app].icon}<span>{APPS[w.app].title}</span>
            </button>
          ))}
        </div>
        <div className="tray"><Wifi124Regular /><Speaker224Regular /><Battery1024Regular />
          <button className="clock-btn" aria-label="Calendar" aria-expanded={cal} onClick={() => { setCal(!cal); setStart(false); setMenu(null); }}><Clock /></button>
         </div>
      </div>
    </div>
  );
}
