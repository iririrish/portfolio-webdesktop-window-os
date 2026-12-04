"use client";
import { useEffect, useRef, useState, type PointerEvent as PE } from "react";
import {
  Pen24Regular, PaintBrush24Regular, Eraser24Regular, PaintBucket24Regular, Eyedropper24Regular, TextT24Regular,
  Line24Regular, RectangleLandscape24Regular, Oval24Regular, ArrowUndo24Regular, ArrowRedo24Regular,
} from "@fluentui/react-icons";
import { saveFile, downloadBlob } from "@/fs/fs";
import { floodFill } from "./fill";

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
const COLORS = ["#000000", "#7f7f7f", "#880015", "#ed1c24", "#ff7f27", "#fff200", "#22b14c", "#00a2e8", "#3f48cc", "#a349a4",
  "#ffffff", "#c3c3c3", "#b97a57", "#ffaec9", "#ffc90e", "#efe4b0", "#b5e61d", "#99d9ea", "#7092be", "#c8bfe7"];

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
      <div className="app-bar">
        <button title="Undo (Ctrl+Z)" aria-label="Undo" disabled={!past.current.length} onClick={undo}><ArrowUndo24Regular /></button>
        <button title="Redo (Ctrl+Y)" aria-label="Redo" disabled={!future.current.length} onClick={redo}><ArrowRedo24Regular /></button>
        <label className="pt-size">Size <input type="range" min={1} max={40} value={size} onChange={(e) => setSize(+e.target.value)} /></label>
        <button onClick={() => { remember(); white(); }}>Clear</button>
        <button onClick={() => blob((b) => downloadBlob(b, "drawing.png"))}>Export PNG</button>
        <button onClick={() => blob((b) => saveFile("drawing.png", b).then(() => setMsg("Saved to This PC"), () => setMsg("Couldn't save: storage may be full")))}>Save to This PC</button>
      </div>
      <div className="pt-main">
        <div className="pt-tools">
          {TOOLS.map(([id, label, icon]) => (
            <button key={id} title={label} aria-label={label} aria-pressed={tool === id} onClick={() => setTool(id)}>{icon}</button>
          ))}
        </div>
        <div className="pt-area">
          <div className="pt-sheet">
            <canvas ref={cv} width={W} height={H} className="paint" onPointerDown={down} onPointerMove={draw} onPointerUp={end} onPointerCancel={end} />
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
        <input type="color" aria-label="Custom color" value={color} onChange={(e) => setColor(e.target.value)} />
        <div>
          {COLORS.map((c) => <button key={c} aria-label={`Color ${c}`} aria-pressed={color === c} style={{ background: c }} onClick={() => setColor(c)} />)}
        </div>
      </div>
      {msg && <div className="note">{msg}</div>}
    </div>
  );
}
