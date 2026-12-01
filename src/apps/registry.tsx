"use client";
import { useEffect, useState, type ReactNode } from "react";
import { Settings24Regular, Note24Regular, Folder24Regular } from "@fluentui/react-icons";
import Explorer from "./explorer/Explorer";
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

export const APPS: Record<string, { title: string; icon: ReactNode; el: ReactNode; size?: [number, number] }> = {
  explorer: { title: "File Explorer", icon: <Folder24Regular />, el: <Explorer />, size: [760, 480] },
  notes: { title: "Notes", icon: <Note24Regular />, el: <Notes /> },
  settings: { title: "Settings", icon: <Settings24Regular />, el: <Settings /> },
};
