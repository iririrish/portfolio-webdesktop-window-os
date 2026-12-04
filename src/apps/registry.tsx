"use client";
import { useEffect, useState, type ReactNode } from "react";
import { IconFileCv, IconBrandLinkedin, IconBrandGithub, IconBrandYoutube, IconBrandFacebook, IconFolderFilled, IconWorld, IconBrush, IconCamera, IconPlayerPlay, IconShieldLock, IconNotes, IconSettings, IconBrandSpotify } from "@tabler/icons-react";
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
import { ICONS } from "@/lib/icons";
import Notes from "./notes/Notes";
import { GitHub, ProfileCard, YouTube } from "./social/Social";
import { SpotifyPlayer } from "@/widgets/Spotify";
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

type App = { title: string; icon: ReactNode; el: ReactNode; size?: [number, number]; adminOnly?: boolean; color?: string };

const BASE: Record<string, App> = {
  resume: { color: "#ffd166", title: "Resume", icon: <IconFileCv />, el: <Resume />, size: [720, 640] },
  linkedin: { color: "#5aa9f5", title: "LinkedIn", icon: <IconBrandLinkedin />, el: <ProfileCard name="LinkedIn" url={LINKS.linkedin} />, size: [420, 320] },
  github: { color: "#e6e6e6", title: "GitHub", icon: <IconBrandGithub />, el: <GitHub />, size: [620, 520] },
  youtube: { color: "#ff6b6b", title: "YouTube", icon: <IconBrandYoutube />, el: <YouTube />, size: [720, 520] },
  facebook: { color: "#7c9cff", title: "Facebook", icon: <IconBrandFacebook />, el: <ProfileCard name="Facebook" url={LINKS.facebook} />, size: [420, 320] },
  spotify: { color: "#7bd88f", title: "Spotify", icon: <IconBrandSpotify />, el: <SpotifyPlayer />, size: [380, 460] },
  explorer: { color: "#f5c542", title: "File Explorer", icon: <IconFolderFilled />, el: <Explorer />, size: [760, 480] },
  browser: { color: "#4cc9f0", title: "Browser", icon: <IconWorld />, el: <Browser />, size: [860, 560] },
  paint: { color: "#f78c6b", title: "Paint", icon: <IconBrush />, el: <Paint />, size: [840, 600] },
  camera: { color: "#c9d1d9", title: "Webcam", icon: <IconCamera />, el: <Camera />, size: [520, 480] },
  media: { color: "#ff9f1c", title: "Media Player", icon: <IconPlayerPlay />, el: <Media />, size: [560, 420] },
  admin: { color: "#80ed99", title: "Admin Console", icon: <IconShieldLock />, el: <AdminConsole />, size: [520, 400], adminOnly: true },
  notes: { color: "#ffe066", title: "Notes", icon: <IconNotes />, el: <Notes /> },
  settings: { color: "#adb5bd", title: "Settings", icon: <IconSettings />, el: <Settings /> },
  ...Object.fromEntries(VIDEOS.map((v): [string, App] => [`video-${v.id}`, {
    title: v.title,
    // eslint-disable-next-line @next/next/no-img-element
    icon: <img className="thumb" src={`https://img.youtube.com/vi/${v.id}/mqdefault.jpg`} alt="" draggable={false} />,
    el: <Video id={v.id} title={v.title} />,
    size: [720, 470],
  }])),
};

// Your uploaded icons (src/lib/icons.ts) replace the built-in ones.
export const APPS: Record<string, App> = Object.fromEntries(
  Object.entries(BASE).map(([id, app]) => [
    id,
    // eslint-disable-next-line @next/next/no-img-element
    ICONS[id] ? { ...app, icon: <img className="own-icon" src={ICONS[id]} alt="" draggable={false} /> } : app,
  ])
);
