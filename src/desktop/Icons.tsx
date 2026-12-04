"use client";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { APPS } from "@/apps/registry";
import { useWM } from "@/wm/store";
import Menu, { type MenuAt } from "./Menu";

const W = 94, H = 88, KEY = "icon-cells";
type Cell = [number, number];

// Desktop icons on a grid. Drag to rearrange; positions are remembered in this browser.
export default function Icons({ ids }: { ids: string[] }) {
  const open = useWM((s) => s.open);
  const box = useRef<HTMLDivElement>(null);
  const [saved, setSaved] = useState<Record<string, Cell>>(() => {
    try { return JSON.parse(localStorage.getItem(KEY) ?? "{}") || {}; } catch { return {}; }
  });
  const [size, setSize] = useState<Cell>([1, 8]); // columns, rows
  const [sel, setSel] = useState("");
  const [menu, setMenu] = useState<MenuAt | null>(null);
  const [drag, setDrag] = useState<{ id: string; dx: number; dy: number } | null>(null);
  const start = useRef<Cell>([0, 0]);
  const moved = useRef(false);

  useEffect(() => {
    const el = box.current!;
    const o = new ResizeObserver(() => setSize([Math.max(1, Math.floor(el.clientWidth / W)), Math.max(1, Math.floor(el.clientHeight / H))]));
    o.observe(el);
    return () => o.disconnect();
  }, []);

  // Saved cells first; everything else fills the next free cell, top to bottom.
  const [cols, rows] = size;
  const cells: Record<string, Cell> = {};
  const used = new Set<string>();
  for (const id of ids) {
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

  const reset = () => {
    setSaved({});
    try { localStorage.removeItem(KEY); } catch { /* storage blocked */ }
  };

  const down = (id: string) => (e: PointerEvent) => {
    setSel(id);
    moved.current = false;
    if (e.pointerType === "touch" || e.button !== 0) return;
    start.current = [e.clientX, e.clientY];
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ id, dx: 0, dy: 0 });
  };
  const move = (e: PointerEvent) => {
    if (!drag) return;
    const dx = e.clientX - start.current[0], dy = e.clientY - start.current[1];
    if (Math.abs(dx) + Math.abs(dy) > 6) moved.current = true;
    if (moved.current) setDrag({ ...drag, dx, dy });
  };
  const up = () => {
    if (drag && moved.current) {
      const [c, r] = cells[drag.id];
      const clamp = (v: number, max: number) => Math.min(Math.max(v, 0), max - 1);
      const to: Cell = [clamp(c + Math.round(drag.dx / W), cols), clamp(r + Math.round(drag.dy / H), rows)];
      if (!Object.values(cells).some((x) => `${x}` === `${to}`)) {
        const next = { ...cells, [drag.id]: to };
        setSaved(next);
        try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage blocked */ }
      }
    }
    setDrag(null);
  };

  return (
    <div className="icons" ref={box} onPointerDown={(e) => e.target === e.currentTarget && setSel("")}>
      {ids.map((id) => (
        <button
          key={id}
          className={`ico${sel === id ? " sel" : ""}`}
          style={{
            left: cells[id][0] * W, top: cells[id][1] * H,
            ...(drag?.id === id && { translate: `${drag.dx}px ${drag.dy}px`, zIndex: 1 }),
          }}
          onPointerDown={down(id)}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={() => setDrag(null)}
          onDoubleClick={() => open(id)}
          onContextMenu={(e) => {
            e.preventDefault();
            setSel(id);
            setDrag(null);
            setMenu({ x: e.clientX, y: e.clientY, items: [{ label: "Open", run: () => open(id) }, { label: "Reset icon positions", run: reset }] });
          }}
          onClick={(e) => { if (!moved.current && (e.detail === 0 || matchMedia("(pointer:coarse)").matches)) open(id); }}
        >
          <span className="ico-art" style={{ color: APPS[id].color }}>{APPS[id].icon}</span>
          <span>{APPS[id].title}</span>
        </button>
      ))}
      {menu && <Menu at={menu} close={() => setMenu(null)} />}
    </div>
  );
}
