"use client";
import { useEffect, useState, type ReactNode } from "react";
import { Settings24Regular, Note24Regular, Folder24Regular, PaintBrush24Regular, Camera24Regular, Globe24Regular, Play24Regular, Shield24Regular } from "@fluentui/react-icons";
import Explorer from "./explorer/Explorer";
import Paint from "./paint/Paint";
import Camera from "./camera/Camera";
import Browser from "./browser/Browser";
import Media from "./media/Media";
import AdminConsole from "./admin/AdminConsole";
import { usePrefs } from "@/lib/prefs";

function Settings() {
  const { theme, setTheme } = usePrefs();
  return (
    <div className="pad">
      <h3>Appearance</h3>
      {(["light", "dark"] as const).map((t) => (
        <label key={t}>
          <input type="radio" checked={theme === t} onChange={() => setTheme(t)} /> {t === "light" ? "Light" : "Dark"}
        </label>
      ))}
    </div>
  );
}

function Notes() {
  const [text, setText] = useState(() => localStorage.getItem("note") ?? "");
  useEffect(() => localStorage.setItem("note", text), [text]);
  return <textarea className="notes" value={text} onChange={(e) => setText(e.target.value)} placeholder="Start typing…" />;
}

export const APPS: Record<string, { title: string; icon: ReactNode; el: ReactNode; size?: [number, number]; adminOnly?: boolean }> = {
  explorer: { title: "File Explorer", icon: <Folder24Regular />, el: <Explorer />, size: [760, 480] },
  browser: { title: "Browser", icon: <Globe24Regular />, el: <Browser />, size: [860, 560] },
  paint: { title: "Paint", icon: <PaintBrush24Regular />, el: <Paint />, size: [840, 600] },
  camera: { title: "Camera", icon: <Camera24Regular />, el: <Camera />, size: [520, 480] },
  media: { title: "Media Player", icon: <Play24Regular />, el: <Media />, size: [560, 420] },
  admin: { title: "Admin Console", icon: <Shield24Regular />, el: <AdminConsole />, size: [520, 400], adminOnly: true },
  notes: { title: "Notes", icon: <Note24Regular />, el: <Notes /> },
  settings: { title: "Settings", icon: <Settings24Regular />, el: <Settings /> },
};
