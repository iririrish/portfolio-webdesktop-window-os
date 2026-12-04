"use client";
import { useEffect, useState } from "react";
import { IconMoon, IconMaximize, IconMusic, IconSun, IconWifi, IconWifiOff, IconBattery, IconSettings } from "@tabler/icons-react";
import { usePrefs } from "@/lib/prefs";

type Battery = { level: number; charging: boolean };

// Only controls a web page can really perform.
export default function QuickSettings({ openSettings }: { openSettings: () => void }) {
  const { theme, setTheme, widgets, setWidgets, brightness, setBrightness } = usePrefs();
  const [full, setFull] = useState(() => !!document.fullscreenElement);
  const [online, setOnline] = useState(() => navigator.onLine);
  const [battery, setBattery] = useState<Battery>();

  useEffect(() => {
    const sync = () => { setFull(!!document.fullscreenElement); setOnline(navigator.onLine); };
    const events = ["online", "offline"] as const;
    events.forEach((e) => addEventListener(e, sync));
    document.addEventListener("fullscreenchange", sync);
    // not available in every browser
    (navigator as Navigator & { getBattery?: () => Promise<Battery> }).getBattery?.().then((b) => setBattery({ level: b.level, charging: b.charging }), () => {});
    return () => { events.forEach((e) => removeEventListener(e, sync)); document.removeEventListener("fullscreenchange", sync); };
  }, []);

  const toggle = (label: string, on: boolean, icon: React.ReactNode, run: () => void) => (
    <button className="qs-tile" aria-pressed={on} onClick={run}>{icon}<span>{label}</span></button>
  );

  return (
    <div className="qs glass" role="dialog" aria-label="Quick settings">
      <div className="qs-tiles">
        {toggle("Dark mode", theme === "dark", <IconMoon />, () => setTheme(theme === "dark" ? "light" : "dark"))}
        {document.fullscreenEnabled && toggle("Full screen", full, <IconMaximize />, () => void (full ? document.exitFullscreen() : document.documentElement.requestFullscreen()))}
        {toggle("Music card", widgets, <IconMusic />, () => setWidgets(!widgets))}
      </div>
      <label className="qs-slider">
        <IconSun />
        <input type="range" aria-label="Brightness" min={40} max={100} value={brightness} onChange={(e) => setBrightness(+e.target.value)} />
      </label>
      <div className="qs-foot">
        <span>{online ? <IconWifi /> : <IconWifiOff />}{online ? "Online" : "Offline"}</span>
        {battery && <span><IconBattery />{Math.round(battery.level * 100)}%{battery.charging ? " charging" : ""}</span>}
        <button aria-label="All settings" onClick={openSettings}><IconSettings /></button>
      </div>
    </div>
  );
}
