"use client";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { IconFolderFilled, IconExternalLink, IconCut, IconCursorText, IconTrash, IconClipboard, IconInfoCircle, IconLayoutGrid, IconArrowsSort, IconRefresh, IconPlus, IconDeviceDesktop, IconBrush, IconMoon, IconNote, IconPin, IconPinnedOff, IconEyeOff } from "@tabler/icons-react";
import { APPS } from "@/apps/registry";
import { useWM } from "@/wm/store";
import { usePrefs } from "@/lib/prefs";
import { useSite } from "@/lib/site";
import { useShell, isHidden, type Cell } from "./shell";
import Menu, { type MenuAt } from "./Menu";
import { hold, held } from "./press";

const GRID = { small: [94, 88], medium: [112, 108], large: [134, 134] } as const; // cell width, height
type Box = { x: number; y: number; w: number; h: number };

// The contents of the desktop (folder = null) or of a desktop folder's window.
export default function Items({ folder }: { folder: string | null }) {
  const { shared, hidden, setHidden, pinned, togglePin, folders, notes, removeNote, loc, names, cells: saved, cut, addFolder, rename, removeFolder, move, setCut, setCells } = useShell();
  const open = useWM((s) => s.open);
  const mode = useSite((s) => s.mode);
  const { theme, setTheme, iconSize: chosen, setIconSize } = usePrefs();
  const published = useSite((s) => s.config?.layout?.iconSize);
  const iconSize = mode === "admin" ? chosen : published ?? "medium"; // visitors get the admin's choice
  const [W, H] = GRID[iconSize];
  const [info, setInfo] = useState("");
  const desktop = folder === null;

  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Cell>([1, 8]); // columns, rows
  const [sel, setSel] = useState<string[]>([]);
  const [menu, setMenu] = useState<MenuAt | null>(null);
  const [editing, setEditing] = useState("");
  const [blink, setBlink] = useState(false);
  const [drag, setDrag] = useState<{ ids: string[]; dx: number; dy: number } | null>(null);
  const [band, setBand] = useState<Box | null>(null);
  const start = useRef<Cell>([0, 0]);
  const moved = useRef(false);

  useEffect(() => {
    const el = box.current!;
    const o = new ResizeObserver(() => setSize([Math.max(1, Math.floor(el.clientWidth / W)), Math.max(1, Math.floor(el.clientHeight / H))]));
    o.observe(el);
    return () => o.disconnect();
  }, [W, H]);

  const isDir = (id: string) => !!folders[id];
  // Visitors can't move apps or the admin's folders; they can still arrange their own folders and notes.
  const locked = (id: string) => mode !== "admin" && (!!APPS[id] || shared.includes(id));
  const home = (id: string) => (loc[id] && folders[loc[id]] ? loc[id] : null);
  const label = (id: string) => folders[id]?.name ?? notes[id]?.name ?? names[id] ?? APPS[id]?.title ?? id;
  const apps = [...Object.keys(APPS), ...Object.keys(notes)].filter((id) => (mode === "admin" || !APPS[id]?.adminOnly) && !isHidden(hidden, id) && home(id) === folder);
  const dirs = Object.keys(folders).filter((id) => folders[id].parent === folder);
  const ids = desktop ? [...apps, ...dirs] : [...dirs, ...apps];

  // Desktop grid: saved cells first, everything else fills the next free cell, top to bottom.
  const [cols, rows] = size;
  const cells: Record<string, Cell> = {};
  if (desktop) {
    const used = new Set<string>();
    // locked items take their saved places first, so nothing of the visitor's can push them around
    for (const id of [...ids.filter(locked), ...ids.filter((x) => !locked(x))]) {
      const c = saved[id];
      if (c && c[0] < cols && c[1] < rows && !used.has(`${c}`)) { cells[id] = c; used.add(`${c}`); }
    }
    let i = 0;
    for (const id of ids) {
      if (cells[id]) continue;
      let c: Cell;
      do { c = [Math.floor(i / rows), i % rows]; i++; } while (used.has(`${c}`));
      cells[id] = c; used.add(`${c}`);
    }
  }

  const focusSelf = () => box.current?.focus({ preventScroll: true });
  const openItem = (id: string) => open(isDir(id) ? `folder:${id}` : id);
  const newFolder = () => { const id = addFolder(folder); setSel([id]); setEditing(id); };
  const doCut = (list: string[]) => { const free = list.filter((id) => !locked(id)); if (free.length) setCut(free); };
  const paste = (to = folder) => {
    const mine = cut.filter((id) => !locked(id) && (folders[id] || notes[id] || APPS[id]));
    if (mine.length) { move(mine, to); setSel([]); focusSelf(); }
  };
  const removable = (id: string) => !locked(id) && (isDir(id) || !!notes[id]);
  const del = (list: string[]) => {
    const targets = list.filter(removable);
    if (!targets.length) return;
    const what = targets.length === 1 ? `"${label(targets[0])}"` : `${targets.length} items`;
    if (!confirm(`Delete ${what}?${targets.some(isDir) ? " Anything inside a folder moves up one level." : ""}`)) return;
    targets.forEach((id) => (isDir(id) ? removeFolder(id) : removeNote(id)));
    setSel([]);
    focusSelf();
  };
  const refresh = () => { setSel([]); setBlink(true); setTimeout(() => setBlink(false), 150); };
  const kind = (id: string) => (isDir(id) ? "File folder" : notes[id] ? "Note" : id.startsWith("video-") ? "Video shortcut" : "App shortcut");
  const sortBy = (by: "name" | "type") => {
    const sorted = [...ids].sort((a, b) => Number(isDir(b)) - Number(isDir(a)) || (by === "type" ? kind(a).localeCompare(kind(b)) : 0) || label(a).localeCompare(label(b)));
    const next = { ...saved };
    sorted.forEach((id, i) => (next[id] = [Math.floor(i / rows), i % rows]));
    setCells(next);
  };

  const keys = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement).tagName === "INPUT") return;
    if (e.altKey) {
      if (e.key === "Enter" && sel.length === 1) { e.preventDefault(); setInfo(sel[0]); }
      return;
    }
    const ctrl = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (ctrl && k === "x" && sel.length) doCut(sel);
    else if (ctrl && k === "v") paste();
    else if (ctrl && k === "a") setSel(ids);
    else if (e.key === "F2" && sel.length === 1 && !locked(sel[0])) setEditing(sel[0]);
    else if (e.key === "Delete") del(sel);
    else if (e.key === "F5") refresh();
    else if (e.key === "Escape") { setSel([]); setCut([]); return; }
    else return;
    e.preventDefault();
  };

  // Drag icons: reposition on the desktop, or drop into a folder, a folder window or the desktop.
  const down = (id: string) => (e: PointerEvent<HTMLElement>) => {
    e.stopPropagation();
    moved.current = false;
    if (editing === id) return;
    hold(e, (x, y) => itemMenu(id, x, y));
    let next = sel;
    if (e.ctrlKey || e.metaKey) next = sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id];
    else if (!sel.includes(id)) next = [id];
    setSel(next);
    e.currentTarget.focus({ preventScroll: true });
    if (e.pointerType === "touch" || e.button !== 0 || !next.includes(id) || locked(id)) return;
    start.current = [e.clientX, e.clientY];
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ ids: next.filter((x) => !locked(x)), dx: 0, dy: 0 });
  };
  const dragMove = (e: PointerEvent) => {
    if (!drag) return;
    const dx = e.clientX - start.current[0], dy = e.clientY - start.current[1];
    if (Math.abs(dx) + Math.abs(dy) > 6) moved.current = true;
    if (moved.current) setDrag({ ...drag, dx, dy });
  };
  const dragEnd = (e: PointerEvent) => {
    if (!drag) return;
    setDrag(null);
    if (!moved.current) return;
    const under = document.elementsFromPoint(e.clientX, e.clientY).find((el) => !drag.ids.includes(el.closest<HTMLElement>("[data-id]")?.dataset.id ?? ""));
    const onFolder = under?.closest<HTMLElement>("[data-folder]")?.dataset.folder;
    if (onFolder) return move(drag.ids, onFolder);
    const area = under?.closest<HTMLElement>("[data-drop]");
    if (!area) return;
    const to = area.dataset.drop || null;
    if (to !== folder) return move(drag.ids, to);
    if (!desktop) return;
    const next = { ...cells };
    const taken = new Set(ids.filter((id) => !drag.ids.includes(id)).map((id) => `${cells[id]}`));
    const clamp = (v: number, max: number) => Math.min(Math.max(v, 0), max - 1);
    for (const id of drag.ids) {
      if (!cells[id]) continue;
      const to2: Cell = [clamp(cells[id][0] + Math.round(drag.dx / W), cols), clamp(cells[id][1] + Math.round(drag.dy / H), rows)];
      if (taken.has(`${to2}`)) return; // keep everything where it was
      taken.add(`${to2}`);
      next[id] = to2;
    }
    setCells({ ...saved, ...next });
  };

  // Drag on empty space to draw a selection box.
  const point = (e: PointerEvent) => {
    const el = box.current!, r = el.getBoundingClientRect();
    return [e.clientX - r.left + el.scrollLeft, e.clientY - r.top + el.scrollTop] as Cell;
  };
  const bandStart = (e: PointerEvent) => {
    if (e.target !== e.currentTarget) return;
    focusSelf();
    setSel([]);
    if (e.pointerType === "touch" || e.button !== 0) return;
    start.current = point(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    setBand({ x: start.current[0], y: start.current[1], w: 0, h: 0 });
  };
  const bandMove = (e: PointerEvent) => {
    if (!band) return;
    const [x, y] = point(e), [sx, sy] = start.current;
    const b = { x: Math.min(x, sx), y: Math.min(y, sy), w: Math.abs(x - sx), h: Math.abs(y - sy) };
    setBand(b);
    setSel([...box.current!.querySelectorAll<HTMLElement>(":scope > [data-id]")]
      .filter((n) => n.offsetLeft < b.x + b.w && n.offsetLeft + n.offsetWidth > b.x && n.offsetTop < b.y + b.h && n.offsetTop + n.offsetHeight > b.y)
      .map((n) => n.dataset.id!));
  };

  const itemMenu = (id: string, x: number, y: number) => {
    const list = sel.includes(id) ? sel : [id];
    setSel(list);
    setDrag(null);
    setMenu({
      x, y,
      quick: [
        { label: "Cut", icon: <IconCut />, disabled: list.every(locked), run: () => doCut(list) },
        { label: "Rename", icon: <IconCursorText />, disabled: list.length > 1 || locked(id), run: () => setEditing(id) },
        { label: "Delete", icon: <IconTrash />, disabled: !list.some(removable), run: () => del(list) },
      ],
      items: [
        { label: "Open", icon: <IconExternalLink />, hint: "Enter", run: () => openItem(id) },
        ...(isDir(id) ? [{ label: "Paste into folder", icon: <IconClipboard />, disabled: !cut.length || cut.includes(id), run: () => paste(id) }] : []),
        ...(APPS[id] ? [
          pinned.includes(id)
            ? { label: "Unpin from taskbar", icon: <IconPinnedOff />, run: () => togglePin(id) }
            : { label: "Pin to taskbar", icon: <IconPin />, run: () => togglePin(id) },
          ...(mode === "admin" ? [{ label: "Remove from desktop", icon: <IconEyeOff />, run: () => list.filter((i) => APPS[i]).forEach((i) => setHidden(i, true)) }] : []),
        ] : []),
        { label: "Properties", icon: <IconInfoCircle />, hint: "Alt+Enter", run: () => setInfo(id) },
      ],
    });
  };
  const backgroundMenu = (x: number, y: number) => {
    setSel([]);
    setMenu({ x, y, items: [
      ...(desktop ? [
        ...(mode === "admin" ? [{ label: "View", icon: <IconLayoutGrid />, sub: (["large", "medium", "small"] as const).map((v) => (
          { label: `${v[0].toUpperCase()}${v.slice(1)} icons`, checked: iconSize === v, run: () => setIconSize(v) })) }] : []),
        ...(mode === "admin" ? [{ label: "Sort by", icon: <IconArrowsSort />, sub: [
          { label: "Name", run: () => sortBy("name") },
          { label: "Item type", run: () => sortBy("type") },
          { label: "Reset positions", run: () => setCells({}) },
        ] }] : []),
      ] : []),
      { label: "Refresh", icon: <IconRefresh />, hint: "F5", run: refresh },
      { label: "Paste", icon: <IconClipboard />, hint: "Ctrl+V", sep: true, disabled: !cut.length, run: () => paste() },
      { label: "New", icon: <IconPlus />, sub: [{ label: "Folder", icon: <IconFolderFilled />, run: newFolder }] },
      ...(desktop ? [
        { label: "Display settings", icon: <IconDeviceDesktop />, sep: true, run: () => open("settings") },
        { label: "Personalize", icon: <IconBrush />, run: () => open("settings") },
        { label: `Switch to ${theme === "dark" ? "light" : "dark"} mode`, icon: <IconMoon />, run: () => setTheme(theme === "dark" ? "light" : "dark") },
      ] : []),
    ] });
  };

  const commit = (id: string, value: string) => {
    setEditing("");
    const name = value.trim().slice(0, 60);
    if (name && name !== label(id)) rename(id, name);
  };

  return (
    <div
      className={desktop ? `items icons size-${iconSize}` : "items folder-view"}
      ref={box}
      tabIndex={-1}
      data-drop={folder ?? ""}
      onKeyDown={keys}
      onPointerDown={bandStart}
      onPointerMove={bandMove}
      onPointerUp={() => setBand(null)}
      onPointerCancel={() => setBand(null)}
      onContextMenu={(e) => {
        if ((e.target as HTMLElement).closest("input,.menu")) return;
        e.preventDefault();
        e.stopPropagation();
        backgroundMenu(e.clientX, e.clientY);
      }}
    >
      {ids.map((id) => {
        const dragging = drag?.ids.includes(id) && moved.current;
        return (
          <div
            key={id}
            role="button"
            tabIndex={0}
            aria-label={label(id)}
            data-id={id}
            data-folder={isDir(id) ? id : undefined}
            className={`ico${sel.includes(id) ? " sel" : ""}${cut.includes(id) ? " cut" : ""}`}
            style={{
              ...(desktop && { left: cells[id][0] * W, top: cells[id][1] * H }),
              ...(dragging && { translate: `${drag!.dx}px ${drag!.dy}px`, zIndex: 1 }),
              visibility: blink ? "hidden" : undefined,
            }}
            onPointerDown={down(id)}
            onPointerMove={dragMove}
            onPointerUp={dragEnd}
            onPointerCancel={() => setDrag(null)}
            onDoubleClick={() => editing !== id && openItem(id)}
            onClick={() => { if (!held && !moved.current && editing !== id && matchMedia("(pointer:coarse)").matches) openItem(id); }}
            onKeyDown={(e) => { if (e.key === "Enter" && editing !== id) openItem(id); }}
            onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); itemMenu(id, e.clientX, e.clientY); }}
          >
            <span className="ico-art" style={{ color: isDir(id) ? "#f5c542" : notes[id] ? "#ffd1e3" : APPS[id].color }}>
              {isDir(id) ? <IconFolderFilled size={40} /> : notes[id] ? <IconNote /> : APPS[id].icon}
            </span>
            {editing === id ? (
              <input
                autoFocus
                aria-label="Name"
                defaultValue={label(id)}
                onFocus={(e) => e.target.select()}
                onPointerDown={(e) => e.stopPropagation()}
                onBlur={(e) => commit(id, e.target.value)}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === "Enter") e.currentTarget.blur();
                  if (e.key === "Escape") { e.currentTarget.value = label(id); e.currentTarget.blur(); }
                }}
              />
            ) : (
              <span>{label(id)}</span>
            )}
          </div>
        );
      })}
      {!desktop && !ids.length && <p className="empty">This folder is empty</p>}
      {band && <div className="band" style={{ left: band.x, top: band.y, width: band.w, height: band.h }} />}
      {menu && <Menu at={menu} close={() => setMenu(null)} />}
      {info && createPortal(
        <div className="props glass" role="dialog" aria-label="Properties" onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Escape") { setInfo(""); focusSelf(); } }}>
          <h3>{label(info)}</h3>
          <p>Type: {kind(info)}</p>
          <p>Location: {folder ? label(folder) : "Desktop"}</p>
          {isDir(info) && <p>Contains: {Object.values(folders).filter((f) => f.parent === info).length + Object.values(loc).filter((v) => v === info).length} items</p>}
          <button autoFocus className="pill" onClick={() => { setInfo(""); focusSelf(); }}>Close</button>
        </div>,
        document.body
      )}
    </div>
  );
}
