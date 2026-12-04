"use client";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";

export type MenuItem = { label: string; run: () => void; disabled?: boolean };
export type MenuAt = { x: number; y: number; items: MenuItem[] };

// Right-click menu. Rendered on <body> so a window's transform can't offset it.
export default function Menu({ at, close }: { at: MenuAt; close: () => void }) {
  const el = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: at.x, top: at.y });
  const done = useRef(close);
  done.current = close;

  useLayoutEffect(() => {
    const { offsetWidth: w, offsetHeight: h } = el.current!;
    setPos({ left: Math.max(0, Math.min(at.x, innerWidth - w)), top: Math.max(0, Math.min(at.y, innerHeight - h)) });
    el.current!.focus();
  }, [at]);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const outside = (e: Event) => { if (!el.current?.contains(e.target as Node)) done.current(); };
    const resize = () => done.current();
    addEventListener("pointerdown", outside, true);
    addEventListener("resize", resize);
    return () => {
      removeEventListener("pointerdown", outside, true);
      removeEventListener("resize", resize);
      if (document.activeElement === document.body) before?.focus();
    };
  }, []);

  const keys = (e: KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === "Escape" || e.key === "Tab") return close();
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const all = [...el.current!.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")];
    const i = all.indexOf(document.activeElement as HTMLButtonElement);
    const next = e.key === "ArrowDown" ? i + 1 : i < 0 ? all.length - 1 : i - 1;
    all[(next + all.length) % all.length]?.focus();
  };

  return createPortal(
    <div ref={el} className="menu" role="menu" tabIndex={-1} style={pos} onKeyDown={keys} onContextMenu={(e) => e.preventDefault()}>
      {at.items.map((i) => (
        <button key={i.label} role="menuitem" disabled={i.disabled} onClick={(e) => { e.stopPropagation(); close(); i.run(); }}>{i.label}</button>
      ))}
    </div>,
    document.body
  );
}
