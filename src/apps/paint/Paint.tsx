"use client";
import { useEffect, useRef, useState, type PointerEvent as PE } from "react";
import { saveFile, downloadBlob } from "@/fs/fs";

const W = 800, H = 500;
const TOOLS = ["pen", "eraser", "line", "rect", "ellipse"] as const;

export default function Paint() {
  const cv = useRef<HTMLCanvasElement>(null);
  const st = useRef<{ x: number; y: number; snap: ImageData } | null>(null);
  const [tool, setTool] = useState<(typeof TOOLS)[number]>("pen");
  const [color, setColor] = useState("#2F6FD0");
  const [size, setSize] = useState(4);
  const [msg, setMsg] = useState("");
  const ctx = () => cv.current!.getContext("2d")!;
  const clear = () => { const c = ctx(); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); };
  useEffect(clear, []);

  const pos = (e: PE) => {
    const r = cv.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height };
  };
  const down = (e: PE) => {
    cv.current!.setPointerCapture(e.pointerId);
    const p = pos(e), c = ctx();
    st.current = { ...p, snap: c.getImageData(0, 0, W, H) };
    c.beginPath(); c.moveTo(p.x, p.y);
  };
  const move = (e: PE) => {
    const s = st.current;
    if (!s) return;
    const p = pos(e), c = ctx();
    c.lineWidth = size; c.lineCap = "round"; c.strokeStyle = tool === "eraser" ? "#fff" : color;
    if (tool === "pen" || tool === "eraser") { c.lineTo(p.x, p.y); c.stroke(); c.beginPath(); c.moveTo(p.x, p.y); return; }
    c.putImageData(s.snap, 0, 0); // redraw the shape from the pre-drag snapshot
    c.beginPath();
    if (tool === "line") { c.moveTo(s.x, s.y); c.lineTo(p.x, p.y); }
    else if (tool === "rect") c.rect(s.x, s.y, p.x - s.x, p.y - s.y);
    else c.ellipse((s.x + p.x) / 2, (s.y + p.y) / 2, Math.abs(p.x - s.x) / 2, Math.abs(p.y - s.y) / 2, 0, 0, 7);
    c.stroke();
  };
  const blob = (f: (b: Blob) => void) => cv.current!.toBlob((b) => b && f(b));

  return (
    <div className="col">
      <div className="app-bar">
        {TOOLS.map((t) => <button key={t} className={tool === t ? "on" : ""} onClick={() => setTool(t)}>{t}</button>)}
        <input type="color" aria-label="Color" value={color} onChange={(e) => setColor(e.target.value)} />
        <input type="range" aria-label="Size" min={1} max={40} value={size} onChange={(e) => setSize(+e.target.value)} />
        <button onClick={clear}>Clear</button>
        <button onClick={() => blob((b) => downloadBlob(b, "drawing.png"))}>Export PNG</button>
        <button onClick={() => blob((b) => saveFile("drawing.png", b).then(() => setMsg("Saved to This PC"), () => setMsg("Couldn't save: storage may be full")))}>Save to This PC</button>
      </div>
      <div className="fill">
        <canvas ref={cv} width={W} height={H} className="paint" onPointerDown={down} onPointerMove={move} onPointerUp={() => (st.current = null)} onPointerCancel={() => (st.current = null)} />
      </div>
      {msg && <div className="note">{msg}</div>}
    </div>
  );
}
