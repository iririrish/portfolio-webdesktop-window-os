"use client";
import { useState } from "react";
import { IconPin, IconPinnedOff, IconX } from "@tabler/icons-react";
import { APPS } from "@/apps/registry";
import { useWM } from "@/wm/store";
import { useShell } from "./shell";
import { useApp } from "./useApp";
import Menu, { type MenuAt } from "./Menu";
import { hold, held } from "./press";

// Pinned apps, then open windows.
export default function Tasks({ active }: { active?: string }) {
  const { wins, open, minimize, focus, close } = useWM();
  const { pinned, togglePin } = useShell();
  const appOf = useApp();
  const [menu, setMenu] = useState<MenuAt | null>(null);
  const showMenu = (app: string, win: string | null, x: number, y: number) => {
    if (!APPS[app] && !win) return;
    setMenu({ x, y, items: [
      ...(APPS[app] ? [pinned.includes(app)
        ? { label: "Unpin from taskbar", icon: <IconPinnedOff />, run: () => togglePin(app) }
        : { label: "Pin to taskbar", icon: <IconPin />, run: () => togglePin(app) }] : []),
      ...(win ? [{ label: "Close window", icon: <IconX />, run: () => close(win) }] : []),
    ] });
  };
  const handlers = (app: string, win: string | null) => ({
    onPointerDown: (e: React.PointerEvent) => hold(e, (x, y) => showMenu(app, win, x, y)),
    onContextMenu: (e: React.MouseEvent) => { e.preventDefault(); showMenu(app, win, e.clientX, e.clientY); },
  });
  return (
    <div className="tb-c">
      {pinned.filter((id) => APPS[id] && !wins.some((w) => w.app === id)).map((id) => (
        <button key={id} className="tbtn" title={APPS[id].title} aria-label={`Open ${APPS[id].title}`} style={{ color: APPS[id].color }} onClick={() => !held && open(id)} {...handlers(id, null)}>
          {APPS[id].icon}
        </button>
      ))}
      {wins.map((w) => (
        <button
          key={w.id}
          title={appOf(w.app).title}
          className={`task${active === w.id ? " on" : ""}`}
          onClick={() => !held && (active === w.id ? minimize(w.id) : focus(w.id))}
          {...handlers(w.app, w.id)}
        >
          {appOf(w.app).icon}<span>{appOf(w.app).title}</span>
        </button>
      ))}
      {menu && <Menu at={menu} close={() => setMenu(null)} />}
    </div>
  );
}
