"use client";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";

export type MenuItem = {
  label: string;
  run?: () => void;
  icon?: ReactNode;
  hint?: string; // keyboard shortcut shown on the right
  disabled?: boolean;
  checked?: boolean;
  sep?: boolean; // line above
  sub?: MenuItem[];
};
export type MenuAt = { x: number; y: number; items: MenuItem[]; quick?: MenuItem[] };

// Right-click menu. Rendered on <body> so a window's transform can't offset it.
export default function Menu({ at, close }: { at: MenuAt; close: () => void }) {
  const el = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: at.x, top: at.y });
  const [open, setOpen] = useState("");
  const [flip, setFlip] = useState(false);
  const done = useRef(close);
  done.current = close;

  useLayoutEffect(() => {
    const { offsetWidth: w, offsetHeight: h } = el.current!;
    const left = Math.max(4, Math.min(at.x, innerWidth - w - 4));
    setPos({ left, top: Math.max(4, Math.min(at.y, innerHeight - h - 4)) });
    setFlip(left + w + 180 > innerWidth); // submenus open leftwards near the edge
    setOpen("");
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

  const row = (i: MenuItem) => (
    <button
      key={i.label}
      role="menuitem"
      aria-label={i.label}
      aria-haspopup={i.sub ? "menu" : undefined}
      aria-expanded={i.sub ? open === i.label : undefined}
      className={i.sep ? "sep" : undefined}
      disabled={i.disabled}
      onClick={(e) => {
        e.stopPropagation();
        if (i.sub) return setOpen(i.label);
        close();
        i.run?.();
      }}
    >
      <span className="mi-icon">{i.checked ? "✓" : i.icon}</span>
      <span className="mi-label">{i.label}</span>
      <small>{i.sub ? "›" : i.hint}</small>
    </button>
  );

  return createPortal(
    <div ref={el} className="menu" role="menu" tabIndex={-1} style={pos} onKeyDown={keys} onContextMenu={(e) => e.preventDefault()}>
      {at.quick && (
        <div className="menu-quick">
          {at.quick.map((i) => (
            <button key={i.label} role="menuitem" title={i.label} aria-label={i.label} disabled={i.disabled} onClick={(e) => { e.stopPropagation(); close(); i.run?.(); }}>
              {i.icon}
            </button>
          ))}
        </div>
      )}
      {at.items.map((i) =>
        i.sub ? (
          <div key={i.label} className="menu-parent" onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(i.label)} onPointerLeave={(e) => e.pointerType === "mouse" && setOpen("")}>
            {row(i)}
            {open === i.label && <div className={`menu sub${flip ? " flip" : ""}`} role="menu">{i.sub.map(row)}</div>}
          </div>
        ) : (
          row(i)
        )
      )}
    </div>,
    document.body
  );
}
