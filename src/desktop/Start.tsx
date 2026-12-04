"use client";
import { useState } from "react";
import { IconDeviceDesktop, IconDeviceLaptop, IconFileText, IconPhoto, IconMovie, IconFileCv, IconSearch, IconUserCircle } from "@tabler/icons-react";
import { APPS } from "@/apps/registry";
import { useWM } from "@/wm/store";
import { useSite } from "@/lib/site";

export default function Start({ ids, close }: { ids: string[]; close: () => void }) {
  const open = useWM((s) => s.open);
  const minimizeAll = useWM((s) => s.minimizeAll);
  const mode = useSite((s) => s.mode);
  const [q, setQ] = useState("");
  const launch = (key: string) => { open(key); close(); };
  const shown = ids.filter((id) => !id.startsWith("video-") && APPS[id].title.toLowerCase().includes(q.trim().toLowerCase()));
  const places = [
    ["Desktop", <IconDeviceDesktop key="i" />, () => { minimizeAll(); close(); }],
    ["This PC", <IconDeviceLaptop key="i" />, () => launch("explorer")],
    ["Documents", <IconFileText key="i" />, () => launch("explorer:Documents")],
    ["Pictures", <IconPhoto key="i" />, () => launch("explorer:Pictures")],
    ["Videos", <IconMovie key="i" />, () => launch("explorer:Videos")],
    ["Resume", <IconFileCv key="i" />, () => launch("resume")],
  ] as const;

  return (
    <div className="start glass">
      <nav className="start-side">
        <div className="start-user"><IconUserCircle size={32} /><span>{mode === "admin" ? "Admin" : "Welcome"}</span></div>
        {places.map(([label, icon, run]) => <button key={label} onClick={run}>{icon}<span>{label}</span></button>)}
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
            <button key={id} onClick={() => launch(id)}><span style={{ color: APPS[id].color }}>{APPS[id].icon}</span><span>{APPS[id].title}</span></button>
          ))}
        </div>
        {!shown.length && <p>No apps found</p>}
      </div>
    </div>
  );
}
