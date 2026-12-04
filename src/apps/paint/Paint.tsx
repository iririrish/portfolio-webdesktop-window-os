"use client";
import { useEffect, useRef, useState, type PointerEvent as PE } from "react";
import {
  Pen24Regular, PaintBrush24Regular, Eraser24Regular, PaintBucket24Regular, Eyedropper24Regular, TextT24Regular,
  Line24Regular, RectangleLandscape24Regular, Oval24Regular, ArrowUndo24Regular, ArrowRedo24Regular,
} from "@fluentui/react-icons";
import { saveFile, downloadBlob } from "@/fs/fs";
import { floodFill } from "./fill";
import Menu, { type MenuAt, type MenuItem } from "@/desktop/Menu";

const W = 800, H = 500, MAX_UNDO = 30;
const TOOLS = [
  ["pencil", "Pencil", <Pen24Regular key="i" />],
  ["brush", "Brush", <PaintBrush24Regular key="i" />],
  ["eraser", "Eraser", <Eraser24Regular key="i" />],
  ["fill", "Fill", <PaintBucket24Regular key="i" />],
  ["picker", "Pick color", <Eyedropper24Regular key="i" />],
  ["text", "Text", <TextT24Regular key="i" />],
  ["line", "Line", <Line24Regular key="i" />],
  ["rect", "Rectangle", <RectangleLandscape24Regular key="i" />],
  ["ellipse", "Ellipse", <Oval24Regular key="i" />],
] as const;
type Tool = (typeof TOOLS)[number][0];
const COLORS = ["#000000", "#7f7f7f", "#e63973", "#ff8fab", "#ffb26b", "#ffe66d", "#7bd88f", "#6fd6e8", "#6c7ee1", "#b57edc",
  "#ffffff", "#d9d2e0", "#ffc2d9", "#ffdce6", "#ffe0c2", "#fff6c2", "#cdf2c4", "#c9f1f5", "#c9d3ff", "#e6d4f7"];

export default function Paint() {
  const cv = useRef<HTMLCanvasElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const stroke = useRef<{ x: number; y: number; snap: ImageData } | null>(null);
  const past = useRef<ImageData[]>([]);
  const future = useRef<ImageData[]>([]);
  const [, setVersion] = useState(0); // re-render so Undo/Redo enable state stays current
  const [tool, setTool] = useState<Tool>("pencil");
  const [color, setColor] = useState("#000000");
  const [size, setSize] = useState(4);
  const [text, setText] = useState<{ x: number; y: number; value: string } | null>(null);
  const [msg, setMsg] = useState("");
  const [menu, setMenu] = useState<MenuAt | null>(null);
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const picker = useRef<HTMLInputElement>(null);

  const ctx = () => cv.current!.getContext("2d", { willReadFrequently: true })!;
  const grab = () => ctx().getImageData(0, 0, W, H);
  const white = () => { const c = ctx(); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); };
  useEffect(white, []);

  const remember = (snap = grab()) => {
    past.current = [...past.current.slice(1 - MAX_UNDO), snap];
    future.current = [];
    setVersion((v) => v + 1);
  };
  const travel = (from: typeof past, to: typeof past) => {
    const img = from.current.pop();
    if (!img || stroke.current) return;
    to.current.push(grab());
    ctx().putImageData(img, 0, 0);
    root.current?.focus(); // a button that becomes disabled drops focus, which would break Ctrl+Z
    setVersion((v) => v + 1);
  };
  const undo = () => travel(past, future);
  const redo = () => travel(future, past);

  const pos = (e: PE) => {
    const r = cv.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height };
  };
  const draw = (e: PE) => {
    const s = stroke.current;
    if (!s) return;
    const p = pos(e), c = ctx();
    c.lineCap = "round"; c.lineJoin = "round";
    c.strokeStyle = tool === "eraser" ? "#fff" : color;
    c.lineWidth = tool === "pencil" ? Math.max(1, size / 4) : tool === "eraser" ? size * 2 : size;
    c.beginPath();
    if (tool === "pencil" || tool === "brush" || tool === "eraser") {
      c.moveTo(s.x, s.y); c.lineTo(p.x, p.y); c.stroke();
      s.x = p.x; s.y = p.y;
      return;
    }
    c.putImageData(s.snap, 0, 0); // redraw the shape from the pre-drag snapshot
    if (tool === "line") { c.moveTo(s.x, s.y); c.lineTo(p.x, p.y); }
    else if (tool === "rect") c.rect(s.x, s.y, p.x - s.x, p.y - s.y);
    else c.ellipse((s.x + p.x) / 2, (s.y + p.y) / 2, Math.abs(p.x - s.x) / 2, Math.abs(p.y - s.y) / 2, 0, 0, 7);
    c.stroke();
  };
  const down = (e: PE) => {
    if (e.button !== 0) return;
    const p = pos(e), x = Math.floor(p.x), y = Math.floor(p.y);
    if (tool === "picker") {
      const d = ctx().getImageData(x, y, 1, 1).data;
      setColor("#" + [d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, "0")).join(""));
      return;
    }
    if (tool === "text") { e.preventDefault(); if (!text) setText({ ...p, value: "" }); return; }
    if (tool === "fill") {
      remember();
      const img = grab();
      floodFill(img, x, y, color);
      ctx().putImageData(img, 0, 0);
      return;
    }
    cv.current!.setPointerCapture(e.pointerId);
    const snap = grab();
    remember(snap);
    stroke.current = { ...p, snap };
    draw(e); // a single click leaves a dot
  };
  const end = () => { stroke.current = null; };

  const fontPx = 12 + size * 2;
  const commitText = () => {
    if (text?.value.trim()) {
      remember();
      const c = ctx();
      c.fillStyle = color; c.font = `${fontPx}px system-ui, sans-serif`; c.textBaseline = "top";
      c.fillText(text.value, text.x, text.y);
    }
    setText(null);
  };
  const blob = (f: (b: Blob) => void) => cv.current!.toBlob((b) => b && f(b));

  const flip = () => {
    remember();
    const copy = document.createElement("canvas");
    copy.width = W; copy.height = H;
    copy.getContext("2d")!.drawImage(cv.current!, 0, 0);
    const c = ctx();
    c.save(); c.translate(W, 0); c.scale(-1, 1); c.drawImage(copy, 0, 0); c.restore();
  };
  const invert = () => {
    remember();
    const img = grab();
    for (let i = 0; i < img.data.length; i += 4) for (let k = 0; k < 3; k++) img.data[i + k] = 255 - img.data[i + k];
    ctx().putImageData(img, 0, 0);
  };
  const clear = () => { remember(); white(); };
  const save = () => blob((b) => saveFile("drawing.png", b).then(() => setMsg("Saved to Pictures"), () => setMsg("Couldn't save: storage may be full")));
  const MENUS: Record<string, () => MenuItem[]> = {
    File: () => [{ label: "New", run: clear }, { label: "Save to Pictures", run: save }, { label: "Export PNG", run: () => blob((b) => downloadBlob(b, "drawing.png")) }],
    Edit: () => [{ label: "Undo (Ctrl+Z)", disabled: !past.current.length, run: undo }, { label: "Redo (Ctrl+Y)", disabled: !future.current.length, run: redo }],
    Image: () => [{ label: "Flip horizontal", run: flip }, { label: "Invert colors", run: invert }, { label: "Clear image", run: clear }],
    Colors: () => [{ label: "Edit colors…", run: () => picker.current?.click() }],
  };

  return (
    <div
      className="col pt"
      ref={root}
      tabIndex={-1}
      onKeyDown={(e) => {
        if ((e.target as HTMLElement).tagName === "INPUT" || !(e.ctrlKey || e.metaKey) || e.altKey) return;
        const k = e.key.toLowerCase();
        if (k === "z" && !e.shiftKey) { e.preventDefault(); undo(); }
        else if (k === "y" || k === "z") { e.preventDefault(); redo(); }
      }}
    >
      <div className="menubar">
        {Object.keys(MENUS).map((name) => (
          <button
            key={name}
            aria-haspopup="menu"
            onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setMenu({ x: r.left, y: r.bottom, items: MENUS[name]() }); }}
          >
            {name}
          </button>
        ))}
        <button aria-label="Undo" title="Undo (Ctrl+Z)" disabled={!past.current.length} onClick={undo}><ArrowUndo24Regular /></button>
        <button aria-label="Redo" title="Redo (Ctrl+Y)" disabled={!future.current.length} onClick={redo}><ArrowRedo24Regular /></button>
        <label className="pt-size">Size <input type="range" min={1} max={40} value={size} onChange={(e) => setSize(+e.target.value)} /></label>
      </div>
      <div className="pt-main">
        <div className="pt-tools">
          {TOOLS.map(([id, label, icon]) => (
            <button key={id} title={label} aria-label={label} aria-pressed={tool === id} onClick={() => setTool(id)}>{icon}</button>
          ))}
        </div>
        <div className="pt-area">
          <div className="pt-sheet">
            <canvas ref={cv} width={W} height={H} className="paint" onPointerDown={down} onPointerMove={(e) => { const p = pos(e); setAt({ x: Math.round(p.x), y: Math.round(p.y) }); draw(e); }} onPointerLeave={() => setAt(null)} onPointerUp={end} onPointerCancel={end} />
            {text && (
              <input
                autoFocus
                aria-label="Text to add"
                className="pt-text"
                style={{ left: `${(text.x / W) * 100}%`, top: `${(text.y / H) * 100}%`, color, fontSize: (fontPx * (cv.current?.clientWidth ?? W)) / W }}
                value={text.value}
                onChange={(e) => setText({ ...text, value: e.target.value })}
                onBlur={commitText}
                onKeyDown={(e) => { if (e.key === "Enter") commitText(); if (e.key === "Escape") { e.stopPropagation(); setText(null); } }}
              />
            )}
          </div>
        </div>
      </div>
      <div className="pt-colors">
        <input ref={picker} type="color" aria-label="Custom color" value={color} onChange={(e) => setColor(e.target.value)} />
        <div>
          {COLORS.map((c) => <button key={c} aria-label={`Color ${c}`} aria-pressed={color === c} style={{ background: c }} onClick={() => setColor(c)} />)}
        </div>
      </div>
      <div className="status"><span>{msg || TOOLS.find(([id]) => id === tool)![1]}</span><span>{at ? `${at.x}, ${at.y}` : ""}</span><span>{W}×{H}</span></div>
      {menu && <Menu at={menu} close={() => setMenu(null)} />}
    </div>
  );
}
