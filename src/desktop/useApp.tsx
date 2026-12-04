"use client";
import { IconFolderFilled } from "@tabler/icons-react";
import { APPS } from "@/apps/registry";
import Items from "./Items";
import Explorer from "@/apps/explorer/Explorer";
import { useShell } from "./shell";

// Looks up what a window shows: a registered app, or a desktop folder ("folder:<id>").
export function useApp() {
  const folders = useShell((s) => s.folders);
  return (key: string) => {
    if (key.startsWith("explorer:")) {
      const place = key.slice(9);
      return { ...APPS.explorer, title: place, el: <Explorer start={place} /> };
    }
    if (!key.startsWith("folder:")) return APPS[key];
    const id = key.slice(7);
    return {
      title: folders[id]?.name ?? "Folder",
      icon: <IconFolderFilled size={20} color="#f5c542" />,
      el: folders[id] ? <Items folder={id} /> : <p className="pad">This folder was deleted.</p>,
    };
  };
}
