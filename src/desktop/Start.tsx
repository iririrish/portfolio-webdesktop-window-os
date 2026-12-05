"use client";
import { useState } from "react";
import { IconDeviceDesktop, IconDeviceLaptop, IconFileText, IconPhoto, IconMovie, IconFileCv, IconSearch, IconUserCircle, IconSettings, IconPin, IconPinnedOff, IconEye, IconEyeOff, IconExternalLink } from "@tabler/icons-react";
import { APPS } from "@/apps/registry";
import { useWM } from "@/wm/store";
import { useSite } from "@/lib/site";
import { useShell, isHidden } from "./shell";
import Menu, { type MenuAt } from "./Menu";
import { hold, held } from "./press";

export default function Start({ ids, close }: { ids: string[]; close: () => void }) {
  const open = useWM((s) => s.open);
  const minimizeAll = useWM((s) => s.minimizeAll);
  const mode = useSite((s) => s.mode);
  const { hidden, setHidden, pinned, togglePin } = useShell();
  const [q, setQ] = useState("");
  const [menu, setMenu] = useState<MenuAt | null>(null);
  const launch = (key: string) => { open(key); close(); };
  const search = q.trim().toLowerCase();
  // Videos stay on the desktop; they are listed here only once removed from it. Settings is in the side bar.
  const shown = ids.filter((id) => id !== "settings" && (!id.startsWith("video-") || isHidden(hidden, id, mode === "admin")) && APPS[id].title.toLowerCase().includes(search));
  const places = [
    ["Desktop", <IconDeviceDesktop key="i" />, () => { minimizeAll(); close(); }],
    ["This PC", <IconDeviceLaptop key="i" />, () => launch("explorer")],
    ["Documents", <IconFileText key="i" />, () => launch("explorer:Documents")],
    ["Pictures", <IconPhoto key="i" />, () => launch("explorer:Pictures")],
    ["Videos", <IconMovie key="i" />, () => launch("explorer:Videos")],
    ["Resume", <IconFileCv key="i" />, () => launch("resume")],
    ["Settings", <IconSettings key="i" />, () => launch("settings")],
  ] as const;
  const appMenu = (id: string, x: number, y: number) =>
    setMenu({ x, y, items: [
      { label: "Open", icon: <IconExternalLink />, run: () => launch(id) },
      pinned.includes(id)
        ? { label: "Unpin from taskbar", icon: <IconPinnedOff />, run: () => togglePin(id) }
        : { label: "Pin to taskbar", icon: <IconPin />, run: () => togglePin(id) },
      ...(mode !== "admin" ? [] : [hidden[id]
        ? { label: "Add to desktop", icon: <IconEye />, run: () => setHidden(id, false) }
        : { label: "Remove from desktop", icon: <IconEyeOff />, run: () => setHidden(id, true) }]),
    ] });

  return (
    <div className="start glass">
      <nav className="start-side">
        <div className="start-user"><IconUserCircle size={32} /><span>{mode === "admin" ? "Admin" : "Welcome"}</span></div>
        {places.map(([label, icon, run]) => <button key={label} aria-label={label} onClick={run}>{icon}<span>{label}</span></button>)}
      </nav>
      <div className="start-main">
        <label className="start-search">
          <IconSearch size={16} />
          <input
            autoFocus
            aria-label="Search apps"
            placeholder="Search apps"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && shown[0] && launch(shown[0])}
          />
        </label>
        <div className="grid">
          {shown.map((id) => (
            <button
              key={id}
              onPointerDown={(e) => hold(e, (x, y) => appMenu(id, x, y))}
              onClick={() => !held && launch(id)}
              onContextMenu={(e) => { e.preventDefault(); appMenu(id, e.clientX, e.clientY); }}
            >
              <span style={{ color: APPS[id].color }}>{APPS[id].icon}</span><span>{APPS[id].title}</span>
            </button>
          ))}
        </div>
        {!shown.length && <p>No apps found</p>}
        <small className="start-tip">Right-click or press and hold an app for more options.</small>
      </div>
      {menu && <Menu at={menu} close={() => setMenu(null)} />}
    </div>
  );
}
