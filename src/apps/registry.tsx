"use client";
import { useEffect, useState, type ReactNode } from "react";
import { Settings24Regular, Note24Regular, Folder24Regular, PaintBrush24Regular, Camera24Regular, Globe24Regular, Play24Regular, Shield24Regular, PersonBoard24Regular, PeopleCommunity24Regular, Code24Regular, Video24Regular, People24Regular } from "@fluentui/react-icons";
import Explorer from "./explorer/Explorer";
import Paint from "./paint/Paint";
import Camera from "./camera/Camera";
import Browser from "./browser/Browser";
import Media from "./media/Media";
import AdminConsole from "./admin/AdminConsole";
import Resume from "./resume/Resume";
import Video from "./video/Video";
import { VIDEOS } from "@/lib/videos";
import { LINKS } from "@/lib/links";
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

type App = { title: string; icon: ReactNode; el: ReactNode; size?: [number, number]; adminOnly?: boolean; href?: string; color?: string };

// A link opens in a new tab. Until its address is set, it opens a placeholder window.
const social = (title: string, icon: ReactNode, url: string, color: string): App => ({
  title, icon, color, size: [360, 200],
  href: url.startsWith("https://") ? url : undefined,
  el: <div className="pad"><h3>{title}</h3><p>This link hasn’t been added yet.</p></div>,
});

export const APPS: Record<string, App> = {
  resume: { color: "#ffd166", title: "Resume", icon: <PersonBoard24Regular />, el: <Resume />, size: [720, 640] },
  linkedin: social("LinkedIn", <PeopleCommunity24Regular />, LINKS.linkedin, "#5aa9f5"),
  github: social("GitHub", <Code24Regular />, LINKS.github, "#e6e6e6"),
  youtube: social("YouTube", <Video24Regular />, LINKS.youtube, "#ff6b6b"),
  facebook: social("Facebook", <People24Regular />, LINKS.facebook, "#7c9cff"),
  explorer: { color: "#f5c542", title: "File Explorer", icon: <Folder24Regular />, el: <Explorer />, size: [760, 480] },
  browser: { color: "#4cc9f0", title: "Browser", icon: <Globe24Regular />, el: <Browser />, size: [860, 560] },
  paint: { color: "#f78c6b", title: "Paint", icon: <PaintBrush24Regular />, el: <Paint />, size: [840, 600] },
  camera: { color: "#c9d1d9", title: "Camera", icon: <Camera24Regular />, el: <Camera />, size: [520, 480] },
  media: { color: "#ff9f1c", title: "Media Player", icon: <Play24Regular />, el: <Media />, size: [560, 420] },
  admin: { color: "#80ed99", title: "Admin Console", icon: <Shield24Regular />, el: <AdminConsole />, size: [520, 400], adminOnly: true },
  notes: { color: "#ffe066", title: "Notes", icon: <Note24Regular />, el: <Notes /> },
  settings: { color: "#adb5bd", title: "Settings", icon: <Settings24Regular />, el: <Settings /> },
  ...Object.fromEntries(VIDEOS.map((v): [string, App] => [`video-${v.id}`, {
    title: v.title,
    // eslint-disable-next-line @next/next/no-img-element
    icon: <img className="thumb" src={`https://img.youtube.com/vi/${v.id}/mqdefault.jpg`} alt="" draggable={false} />,
    el: <Video id={v.id} title={v.title} />,
    size: [720, 470],
  }])),
};
