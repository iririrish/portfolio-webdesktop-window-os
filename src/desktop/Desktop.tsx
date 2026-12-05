"use client";
import { useEffect, useState, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import { Wifi124Regular, Speaker224Regular, Battery1024Regular, Search24Regular } from "@fluentui/react-icons";
import { useWM } from "@/wm/store";
import { usePrefs } from "@/lib/prefs";
import { useSite } from "@/lib/site";
import type { Config } from "@/lib/config";
import { APPS } from "@/apps/registry";
import Window from "./Window";
import Calendar from "./Calendar";
import Start from "./Start";
import QuickSettings from "./QuickSettings";
import { useApp } from "./useApp";

const Widgets = dynamic(() => import("@/widgets/Widgets"), { ssr: false });
const Items = dynamic(() => import("./Items"), { ssr: false }); // reads the saved arrangement from the browser

// Both pictures are handed to CSS, which picks one by screen orientation.
const wall = (c: Config) => ({
  "--wall": `url("${encodeURI(c.wallpaper)}")`,
  "--wall-portrait": `url("${encodeURI(c.wallpaperPortrait ?? c.wallpaper)}")`,
}) as CSSProperties;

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
  const { theme, brightness } = usePrefs();
  const appOf = useApp();
  const live = useSite((s) => s.config);
  const ids = Object.keys(APPS).filter((id) => mode === "admin" || !APPS[id].adminOnly);
  const [start, setStart] = useState(false);
  const [cal, setCal] = useState(false);
  const [quick, setQuick] = useState(false);
  const active = wins.filter((w) => !w.min).sort((a, b) => a.z - b.z).at(-1);

  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => useSite.getState().init(mode, config), [mode, config]);
  // Greet first-time visitors with the About Me window.
  useEffect(() => {
    if (mode !== "public") return;
    const t = setTimeout(() => {
      try {
        if (localStorage.getItem("seen-about")) return;
        localStorage.setItem("seen-about", "1");
      } catch { return; }
      open("about");
    }, 400);
    return () => clearTimeout(t);
  }, [mode, open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setStart(false); setCal(false); setQuick(false); }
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

  const closeAll = () => { setStart(false); setCal(false); setQuick(false); };
  return (
    <div
      className="desk"
      style={wall(live ?? config)}
      onContextMenu={(e) => { if (!(e.target as HTMLElement).closest("input,textarea,.win")) e.preventDefault(); }}
    >
      <Items folder={null} />
      <Widgets />

      <div className="wins">
        {wins.map((w) => <Window key={w.id} w={w} active={w.id === active?.id} />)}
      </div>

      {(start || cal || quick) && <div className="shade" onMouseDown={closeAll} onContextMenu={(e) => { e.preventDefault(); closeAll(); }} />}

      {start && <Start ids={ids} close={closeAll} />}

      {quick && <QuickSettings openSettings={() => { open("settings"); closeAll(); }} />}
      {cal && <Calendar />}

      {brightness < 100 && <div className="dim-layer" style={{ opacity: (100 - brightness) / 100 }} />}

      <div className="taskbar">
        <button className={`tbtn${start ? " on" : ""}`} aria-label="Start" onClick={() => { setStart(!start); setCal(false); setQuick(false); }}>
          <span className="logo"><i /><i /><i /><i /></span>
        </button>
        <button className="tbtn" aria-label="Search" onClick={() => { setStart(true); setCal(false); setQuick(false); }}><Search24Regular /></button>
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
        <div className="tray">
          <button className="tray-btn" aria-label="Quick settings" aria-expanded={quick} onClick={() => { setQuick(!quick); setStart(false); setCal(false); }}>
            <Wifi124Regular /><Speaker224Regular /><Battery1024Regular />
          </button>
          <button className="clock-btn" aria-label="Calendar" aria-expanded={cal} onClick={() => { setCal(!cal); setStart(false); setQuick(false); }}><Clock /></button>
         </div>
      </div>
    </div>
  );
}
