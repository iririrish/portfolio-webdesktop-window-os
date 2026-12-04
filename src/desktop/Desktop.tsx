"use client";
import { useEffect, useState } from "react";
import { Wifi124Regular, Speaker224Regular, Battery1024Regular } from "@fluentui/react-icons";
import { useWM } from "@/wm/store";
import { usePrefs } from "@/lib/prefs";
import { useSite } from "@/lib/site";
import type { Config } from "@/lib/config";
import { APPS } from "@/apps/registry";
import Window from "./Window";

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
      <div>{now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</div>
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
  const [q, setQ] = useState("");
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const active = wins.filter((w) => !w.min).sort((a, b) => a.z - b.z).at(-1);

  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => useSite.getState().init(mode, config), [mode, config]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setStart(false); setMenu(null); }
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

  const closeAll = () => { setStart(false); setMenu(null); };
  const launch = (id: string) => { open(id); closeAll(); };
  const fromTaskbar = (id: string) => {
    const mine = wins.filter((w) => w.app === id).sort((a, b) => b.z - a.z);
    if (!mine.length) return open(id);
    if (active?.id === mine[0].id) minimize(mine[0].id);
    else focus(mine[0].id);
  };
  const shown = ids.filter((id) => APPS[id].title.toLowerCase().includes(q.toLowerCase()));

  return (
    <div
      className="desk"
      style={{ backgroundImage: `url("${encodeURI((live ?? config).wallpaper)}")` }}
      onContextMenu={(e) => {
        if ((e.target as HTMLElement).closest(".win,.taskbar,.start")) return;
        e.preventDefault();
        setStart(false);
        setMenu({ x: e.clientX, y: e.clientY });
      }}
    >
      <div className="icons">
        {ids.map((id) => (
          <button
            key={id}
            className="ico"
            onClick={(e) => { if (e.detail !== 1 || matchMedia("(pointer:coarse)").matches) open(id); }}
          >
            {APPS[id].icon}<span>{APPS[id].title}</span>
          </button>
        ))}
      </div>

      <div className="wins">
        {wins.map((w) => <Window key={w.id} w={w} active={w.id === active?.id} />)}
      </div>

      {(start || menu) && <div className="shade" onMouseDown={closeAll} onContextMenu={(e) => { e.preventDefault(); closeAll(); }} />}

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

      <div className="taskbar">
        <div className="tb-c">
          <button className={`tbtn${start ? " on" : ""}`} aria-label="Start" onClick={() => { setStart(!start); setMenu(null); setQ(""); }}>
            <span className="logo"><i /><i /><i /><i /></span>
          </button>
          {ids.filter((id) => !APPS[id].noTaskbar || wins.some((w) => w.app === id)).map((id) => (
            <button
              key={id}
              title={APPS[id].title}
              className={`tbtn${wins.some((w) => w.app === id) ? " run" : ""}${active?.app === id ? " on" : ""}`}
              onClick={() => fromTaskbar(id)}
            >
              {APPS[id].icon}
            </button>
          ))}
        </div>
        <div className="tray"><Wifi124Regular /><Speaker224Regular /><Battery1024Regular /><Clock /></div>
      </div>
    </div>
  );
}
