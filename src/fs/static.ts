// Files committed to public/files, shown read-only in File Explorer.
import index from "@/lib/files.generated.json";
import type { FsNode } from "./fs";

const MIME: Record<string, string> = {
  pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", svg: "image/svg+xml",
  txt: "text/plain", md: "text/markdown", json: "application/json", mp3: "audio/mpeg", wav: "audio/wav", mp4: "video/mp4", webm: "video/webm",
};

// Adds the repo's folders to `nodes`, merging into a top folder of the same name if one exists.
export function withStatic(nodes: FsNode[]): FsNode[] {
  const all = [...nodes];
  const ids = new Map<string, string>(); // folder path -> node id
  for (const e of index as { path: string; folder?: boolean; size?: number; link?: string }[]) {
    const cut = e.path.lastIndexOf("/");
    const name = e.path.slice(cut + 1);
    const parent = cut < 0 ? null : ids.get(e.path.slice(0, cut))!;
    if (e.folder) {
      const same = all.find((n) => n.kind === "folder" && n.parent === parent && n.name === name);
      ids.set(e.path, same?.id ?? `static:${e.path}`);
      if (same) continue;
    }
    all.push({
      id: `static:${e.path}`, parent, name, ro: true, created: 0,
      kind: e.folder ? "folder" : "file",
      ...(!e.folder && {
        size: e.size,
        mime: MIME[name.split(".").pop()!.toLowerCase()],
        url: `/files/${e.path.split("/").map(encodeURIComponent).join("/")}`,
        link: e.link,
      }),
    });
  }
  return all;
}
