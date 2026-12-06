"use client";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import {
  Folder24Regular, Document24Regular, Image24Regular, DocumentPdf24Regular, FolderAdd24Regular,
  ArrowUpload24Regular, ArrowDownload24Regular, Delete24Regular, Rename24Regular, ArrowUp24Regular, ArrowLeft24Regular, ArrowRight24Regular,
  Grid24Regular, TextBulletListLtr24Regular,
} from "@fluentui/react-icons";
import { IconDeviceDesktop, IconNote, IconCut, IconClipboard, IconFileText, IconPhoto, IconMovie, IconWorld, IconFolderFilled, IconExternalLink, IconCursorText, IconDownload, IconTrash, IconLayoutGrid, IconArrowsSort, IconRefresh, IconFolderPlus, IconUpload } from "@tabler/icons-react";
import Caption from "./Caption";
import Menu, { type MenuAt } from "@/desktop/Menu";
import { useShell, isHidden } from "@/desktop/shell";
import { APPS } from "@/apps/registry";
import { useWM } from "@/wm/store";
import { useSite } from "@/lib/site";
import { loadAll, put, remove, make, uniq, isInside, maxBytes, downloadBlob, type FsNode } from "@/fs/fs";

// Special folders carry a small emblem, like Windows.
const EMBLEM: Record<string, typeof IconWorld> = { Documents: IconFileText, Pictures: IconPhoto, Videos: IconMovie, Desktop: IconDeviceDesktop };
const folderIcon = (n: FsNode) => {
  const Mark = n.parent === null ? EMBLEM[n.name] : undefined;
  return (
    <span className="fold">
      <IconFolderFilled className="folder" />
      {Mark && <Mark className="mark" />}
    </span>
  );
};
const visit = (url: string) => window.open(url, "_blank", "noopener,noreferrer");
const iconOf = (n: FsNode) =>
  n.app?.startsWith("note-") ? <IconNote size={24} /> :
  n.app ? <span className="fold" style={{ color: APPS[n.app].color }}>{APPS[n.app].icon}</span> :
  n.kind === "folder" ? folderIcon(n) : n.link ? <IconWorld size={24} /> : n.mime?.startsWith("image/") ? <Image24Regular /> :
  n.mime === "application/pdf" ? <DocumentPdf24Regular /> : <Document24Regular />;
const fmt = (b = 0) => (b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(1)} MB`);

const typeOf = (n: FsNode) =>
  n.app?.startsWith("note-") ? "Note" : n.app ? "Shortcut" : n.kind === "folder" ? "File folder" : n.link ? "Website shortcut" : n.name.includes(".") ? `${n.name.split(".").pop()!.toUpperCase()} file` : "File";

function Preview({ n }: { n: FsNode }) {
  const media = n.mime?.split("/")[0];
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const isText = n.mime?.startsWith("text/") || /\.(txt|md|json)$/i.test(n.name);
  useEffect(() => {
    if (!n.blob && !n.url) return;
    if (isText) { (n.blob ? n.blob.text() : fetch(n.url!).then((r) => r.text())).then((t) => setText(t.slice(0, 20000))); return; }
    if (n.url) { setUrl(n.url); return; }
    if (!n.blob) return;
    const u = URL.createObjectURL(n.blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [n, isText]);
  if (n.link) return <p className="empty"><a className="pill" href={n.link} target="_blank" rel="noopener noreferrer">Open website</a></p>;
  if (media === "audio") return <audio controls src={url} />;
  if (media === "video") return <video controls src={url} />;
  if (isText) return <pre>{text}</pre>;
  if (n.mime?.startsWith("image/")) return <img src={url} alt={n.name} />;
  if (n.mime === "application/pdf") return <iframe src={url} title={n.name} />;
  return <p className="empty">No preview available</p>;
}

export default function Explorer({ start }: { start?: string } = {}) {
  const [files, setAll] = useState<FsNode[]>([]);
  const shell = useShell();
  const openApp = useWM((s) => s.open);
  const mode = useSite((s) => s.mode);
  // Files plus the desktop's folders and shortcuts, as one tree.
  const all = useMemo(() => {
    const dir = (id: string | null) => (id && shell.folders[id] ? id : "desktop");
    const real = new Set(files.map((n) => n.id));
    // a file whose desktop folder was deleted goes back to This PC
    const kept = files.map((n) => (n.parent?.startsWith("dir-") && !shell.folders[n.parent] && !real.has(n.parent) ? { ...n, parent: null } : n));
    const desk: FsNode[] = [{ id: "desktop", parent: null, name: "Desktop", kind: "folder", ro: true, created: 0 }];
    for (const [id, f] of Object.entries(shell.folders)) desk.push({ id, parent: dir(f.parent), name: f.name, kind: "folder", shell: true, ro: mode !== "admin" && shell.shared.includes(id), created: 0 });
    for (const [id, app] of Object.entries(APPS)) {
      if ((app.adminOnly && mode !== "admin") || isHidden(shell.hidden, id)) continue;
      desk.push({ id, app: id, shell: true, parent: dir(shell.loc[id] ?? null), ro: mode !== "admin", name: shell.names[id] ?? app.title, kind: "file", created: 0 });
    }
    for (const [id, note] of Object.entries(shell.notes))
      desk.push({ id, app: id, shell: true, parent: dir(shell.loc[id] ?? null), name: note.name, kind: "file", created: 0 });
    return [...desk, ...kept];
  }, [files, shell.shared, shell.hidden, shell.notes, shell.folders, shell.loc, shell.names, mode]);
  const [hist, setHist] = useState<{ stack: (string | null)[]; at: number }>({ stack: [null], at: 0 });
  const cwd = hist.stack[hist.at];
  const [sel, setSel] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [view, setView] = useState<"grid" | "list">("list");
  const [sort, setSort] = useState<"name" | "date" | "size">("name");
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState("");
  const [menu, setMenu] = useState<MenuAt | null>(null);
  const fileIn = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => setAll(await loadAll()), []);
  // Opened from Start on a particular folder: jump there once the files have loaded.
  useEffect(() => {
    loadAll().then((nodes) => {
      setAll(nodes);
      if (!start) return;
      const target = start.startsWith("dir-") ? start : nodes.find((n) => n.kind === "folder" && n.parent === null && n.name === start)?.id;
      if (target) setHist({ stack: [null, target], at: 1 });
    });
  }, [start]);

  useEffect(() => {
    addEventListener("files-changed", refresh);
    return () => removeEventListener("files-changed", refresh);
  }, [refresh]);

  const byId = (id: string | null) => all.find((n) => n.id === id);
  const here = byId(cwd);
  const onDesktop = (id: string | null) => id === "desktop" || !!id?.startsWith("dir-");
  // Visitors can add their own files anywhere except loose on the desktop.
  // The owner's files are stored online, so they can't go in this browser's desktop folders.
  const canAdd = (id: string | null) => (mode === "admin" ? !onDesktop(id) && !id?.startsWith("static:") : id !== "desktop");
  const canNewFolder = (id: string | null) => onDesktop(id) || canAdd(id);
  const ro = !canAdd(cwd);
  const s = byId(sel);
  const path: FsNode[] = [];
  for (let n = here; n; n = byId(n.parent)) path.unshift(n);

  const items = useMemo(
    () =>
      all
        .filter((n) => n.parent === cwd && n.name.toLowerCase().includes(q.toLowerCase()))
        .sort((a, b) =>
          (a.kind === b.kind ? 0 : a.kind === "folder" ? -1 : 1) ||
          (sort === "name" ? a.name.localeCompare(b.name) : sort === "date" ? b.created - a.created : (b.size ?? 0) - (a.size ?? 0))),
    [all, cwd, q, sort]
  );

  const run = async (f: () => Promise<void>) => {
    try { setMsg(""); await f(); }
    catch (e) { setMsg(e instanceof Error && e.message ? e.message : "Couldn't save: browser storage may be full."); }
    await refresh();
  };
  const reset = () => { setSel(null); setQ(""); };
  const go = (id: string | null) => {
    if (id !== cwd) setHist({ stack: [...hist.stack.slice(0, hist.at + 1), id], at: hist.at + 1 });
    reset();
  };
  const step = (d: number) => { setHist({ ...hist, at: hist.at + d }); reset(); };

  const newFolder = () => run(async () => {
    if (onDesktop(cwd)) {
      const id = shell.addFolder(cwd === "desktop" ? null : cwd);
      setSel(id); setEditing(id);
      return;
    }
    const n = make(cwd, uniq(all, cwd, "New folder"), "folder");
    await put(n); setSel(n.id); setEditing(n.id);
  });
  const upload = (files: FileList | null) => run(async () => {
    const list = [...(files ?? [])];
    const ok = list.filter((f) => f.size <= maxBytes());
    let cur = all;
    for (const f of ok) { const n = make(cwd, uniq(cur, cwd, f.name), "file", f); await put(n); cur = [...cur, n]; }
    if (ok.length < list.length) setMsg(`Skipped ${list.length - ok.length} file(s) over ${maxBytes() / 1048576} MB`);
  });
  const commitName = (n: FsNode, name: string) => {
    setEditing(null);
    const t = name.trim();
    if (!t || t === n.name) return;
    if (n.shell) return shell.rename(n.id, t);
    run(() => put({ ...n, name: uniq(all, n.parent, t, n.id) }));
  };
  const del = (n = s) => {
    if (!n || n.ro || (n.app && !shell.notes[n.id]) || !confirm(`Delete "${n.name}"?`)) return;
    if (n.shell) { (n.app ? shell.removeNote : shell.removeFolder)(n.id); setSel(null); return; }
    run(async () => { await remove(all, n.id); setSel(null); });
  };
  const download = async (n: FsNode) => {
    const b = n.blob ?? (n.url ? await (await fetch(n.url)).blob() : null);
    if (b) downloadBlob(b, n.name);
  };
  // Move one item (by drag or cut and paste) into a folder; null is This PC.
  const moveTo = (id: string, to: string | null) => {
    const n = byId(id), target = byId(to);
    if (!n || n.parent === to || (to && (!target || target.app || isInside(all, n.id, to)))) return;
    if (lockedApp(n)) return;
    if (n.shell) {
      if (!onDesktop(to)) return setMsg("Desktop shortcuts and folders can only move within Desktop.");
      shell.move([n.id], to === "desktop" ? null : to);
      return;
    }
    if (n.ro) return setMsg("This item can’t be moved.");
    if (!canAdd(to)) return setMsg(mode === "admin" ? "Your online files can’t go into desktop folders." : "Put files inside a folder on the desktop, not loose on it.");
    shell.setCut([]);
    run(() => put({ ...n, parent: to, name: uniq(all, to, n.name, n.id) }));
  };
  const paste = (to = cwd) => { setMsg(""); shell.cut.forEach((id) => moveTo(id, to)); };
  const lockedApp = (n: FsNode) => mode !== "admin" && ((!!n.app && !!APPS[n.app]) || shell.shared.includes(n.id));
  const canCut = (n: FsNode) => n.id !== "desktop" && !lockedApp(n) && (n.shell || !n.ro);
  const cutItem = (n: FsNode) => canCut(n) && shell.setCut([n.id]);
  const activate = (n: FsNode) => (n.kind === "folder" ? go(n.id) : n.app ? openApp(n.app) : n.link ? visit(n.link) : setSel(n.id));
  const itemMenu = (n: FsNode, x: number, y: number) => {
    setSel(n.id);
    setMenu({ x, y, items: [
      { label: "Open", icon: <IconExternalLink />, hint: "Enter", run: () => activate(n) },
      ...(n.kind === "folder" ? [{ label: "Paste into folder", icon: <IconClipboard />, disabled: !shell.cut.length, run: () => paste(n.id) }] : []),
    ], quick: [
      { label: "Cut", icon: <IconCut />, disabled: !canCut(n), run: () => cutItem(n) },
      { label: "Rename", icon: <IconCursorText />, disabled: n.ro, run: () => setEditing(n.id) },
      { label: "Download", icon: <IconDownload />, disabled: !n.blob && !n.url, run: () => download(n) },
      { label: "Delete", icon: <IconTrash />, disabled: n.ro || (!!n.app && !shell.notes[n.id]), run: () => del(n) },
    ] });
  };
  const folderMenu = (x: number, y: number) => {
    setSel(null);
    setMenu({ x, y, items: [
      { label: "View", icon: <IconLayoutGrid />, sub: [
        { label: "Icons", checked: view === "grid", run: () => setView("grid") },
        { label: "Details", checked: view === "list", run: () => setView("list") },
      ] },
      { label: "Sort by", icon: <IconArrowsSort />, sub: (["name", "date", "size"] as const).map((k) => (
        { label: k === "name" ? "Name" : k === "date" ? "Date" : "Size", checked: sort === k, run: () => setSort(k) })) },
      { label: "Refresh", icon: <IconRefresh />, run: refresh },
      { label: "Paste", icon: <IconClipboard />, hint: "Ctrl+V", sep: true, disabled: !shell.cut.length, run: () => paste() },
      { label: "New folder", icon: <IconFolderPlus />, disabled: !canNewFolder(cwd), run: newFolder },
      { label: "Upload files", icon: <IconUpload />, disabled: ro, run: () => fileIn.current?.click() },
    ] });
  };
  const dropProps = (target: FsNode | null) => ({
    onDragOver: (e: DragEvent) => e.preventDefault(),
    onDrop: (e: DragEvent) => {
      const id = e.dataTransfer.getData("text/plain");
      if (!byId(id)) return; // external files are handled by the list's own drop
      e.preventDefault(); e.stopPropagation();
      moveTo(id, target?.id ?? null);
    },
  });

  return (
    <div
      className="ex"
      tabIndex={0}
      onKeyDown={(e) => {
        if ((e.target as HTMLElement).tagName === "INPUT") return;
        const key = e.key.toLowerCase();
        if ((e.ctrlKey || e.metaKey) && key === "x" && s) { e.preventDefault(); cutItem(s); }
        if ((e.ctrlKey || e.metaKey) && key === "v") { e.preventDefault(); paste(); }
        if (e.key === "Delete") del();
        if (e.key === "F2" && s && !s.ro) setEditing(s.id);
        if (e.key === "Enter" && s) activate(s);
      }}
    >
      <div className="ex-bar">
        <button title="Back" disabled={hist.at === 0} onClick={() => step(-1)}><ArrowLeft24Regular /></button>
        <button title="Forward" disabled={hist.at === hist.stack.length - 1} onClick={() => step(1)}><ArrowRight24Regular /></button>
        <button title="Up" disabled={!here} onClick={() => go(here?.parent ?? null)}><ArrowUp24Regular /></button>
        <div className="ex-path">
          <span {...dropProps(null)} onClick={() => go(null)}>This PC</span>
          {path.map((n) => (
            <Fragment key={n.id}>›<span {...dropProps(n)} onClick={() => go(n.id)}>{n.name}</span></Fragment>
          ))}
        </div>
        <button title="New folder" disabled={!canNewFolder(cwd)} onClick={newFolder}><FolderAdd24Regular /></button>
        <button title="Upload" disabled={ro} onClick={() => fileIn.current?.click()}><ArrowUpload24Regular /></button>
        <button title="Rename (F2)" disabled={!s || s.ro} onClick={() => s && setEditing(s.id)}><Rename24Regular /></button>
        <button title="Download" disabled={!s?.blob && !s?.url} onClick={() => s && download(s)}><ArrowDownload24Regular /></button>
        <button title="Delete" disabled={!s || s.ro} onClick={() => del()}><Delete24Regular /></button>
        <button title="Toggle view" onClick={() => setView(view === "grid" ? "list" : "grid")}>
          {view === "grid" ? <TextBulletListLtr24Regular /> : <Grid24Regular />}
        </button>
        <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
          <option value="name">Name</option><option value="date">Date</option><option value="size">Size</option>
        </select>
        <input placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
        <input ref={fileIn} type="file" multiple hidden onChange={(e) => { upload(e.target.files); e.target.value = ""; }} />
      </div>

      <div className="ex-main">
        <nav className="ex-side">
          <button className={cwd === null ? "sel" : ""} {...dropProps(null)} onClick={() => go(null)}><Folder24Regular />This PC</button>
          {all.filter((n) => n.parent === null && n.kind === "folder").map((n) => (
            <button key={n.id} className={cwd === n.id ? "sel" : ""} {...dropProps(n)} onClick={() => go(n.id)}>
              {folderIcon(n)}{n.name}
            </button>
          ))}
        </nav>

        <div
          className={`ex-list ${view}`}
          data-drop={cwd === "desktop" ? "" : cwd?.startsWith("dir-") ? cwd : undefined}
          onClick={(e) => e.target === e.currentTarget && setSel(null)}
          onContextMenu={(e) => {
            if ((e.target as HTMLElement).closest("input,.menu")) return;
            e.preventDefault();
            folderMenu(e.clientX, e.clientY);
          }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { if (e.dataTransfer.files.length && !ro) { e.preventDefault(); upload(e.dataTransfer.files); } }}
        >
          {view === "list" && (
            <div className="ex-head">
              <button onClick={() => setSort("name")}>Name{sort === "name" && " ▴"}</button>
              <button onClick={() => setSort("date")}>Date added{sort === "date" && " ▾"}</button>
              <span>Type</span>
              <button onClick={() => setSort("size")}>Size{sort === "size" && " ▾"}</button>
            </div>
          )}
          {items.map((n) => (
            <div
              key={n.id}
              className={`ex-it${sel === n.id ? " sel" : ""}${shell.cut.includes(n.id) ? " cut" : ""}`}
              data-folder={n.shell && n.kind === "folder" ? n.id : undefined}
              draggable={canCut(n) && editing !== n.id}
              onDragStart={(e) => e.dataTransfer.setData("text/plain", n.id)}
              onClick={() => { setSel(n.id); if (n.kind === "folder" && matchMedia("(pointer:coarse)").matches) go(n.id); }}
              onDoubleClick={() => activate(n)}
              onContextMenu={(e) => {
                if (editing === n.id) return;
                e.preventDefault();
                e.stopPropagation();
                itemMenu(n, e.clientX, e.clientY);
              }}
              {...(n.kind === "folder" ? dropProps(n) : {})}
            >
              {iconOf(n)}
              {editing === n.id ? (
                <input
                  autoFocus
                  defaultValue={n.name}
                  onFocus={(e) => e.target.select()}
                  onBlur={(e) => commitName(n, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.currentTarget.blur();
                    if (e.key === "Escape") { e.currentTarget.value = n.name; e.currentTarget.blur(); }
                  }}
                />
              ) : (
                <span>{n.name}{n.draft ? " (draft)" : n.changed ? " (unpublished change)" : ""}</span>
              )}
              {view === "list" && (<>
                <em>{n.created ? new Date(n.created).toLocaleString([], { dateStyle: "short", timeStyle: "short" }) : ""}</em>
                <em>{typeOf(n)}</em>
                <em>{n.kind === "file" && !n.app ? fmt(n.size) : ""}</em>
              </>)}
            </div>
          ))}
          {!items.length && <p className="empty">{q ? "No matches" : "This folder is empty"}</p>}
        </div>

        {s?.kind === "file" && !s.app && <div className="ex-prev">
          <div className="ex-prev-file"><Preview key={s.id} n={s} /></div>
          {(s.mime?.startsWith("image/") || s.mime === "application/pdf") && (
            <Caption key={s.id} id={s.id} own={mode !== "admin" && !s.ro ? { text: s.desc ?? "", save: (desc) => put({ ...s, desc }).then(() => dispatchEvent(new Event("files-changed"))) } : undefined} />
          )}
        </div>}
      </div>
      {menu && <Menu at={menu} close={() => setMenu(null)} />}
      <div className="ex-st">{items.length} items{msg && ` · ${msg}`}</div>
    </div>
  );
}
