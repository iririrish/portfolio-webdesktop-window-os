"use client";
import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import {
  ChevronLeft24Regular, ChevronRight24Regular, ZoomIn24Regular, ZoomOut24Regular,
  FullScreenMaximize24Regular, ArrowDownload24Regular,
} from "@fluentui/react-icons";
import { loadRemote } from "@/fs/remote";
import { downloadBlob } from "@/fs/fs";
import { useSite } from "@/lib/site";

type File_ = { name: string; url: string };

// The resume is the newest PDF with "resume" or "cv" in its name among the owner's files.
// Visitors' own browser files are never considered.
async function findResume(admin: boolean): Promise<File_ | null> {
  const hit = (await loadRemote(admin))
    .filter((n) => n.url && n.mime === "application/pdf" && /(^|[^a-z])(resume|résumé|cv)([^a-z]|$)/i.test(n.name))
    .sort((a, b) => b.created - a.created)[0];
  return hit ? { name: hit.name, url: hit.url! } : null;
}

export default function Resume() {
  const mode = useSite((s) => s.mode);
  const [file, setFile] = useState<File_ | null>();
  const [doc, setDoc] = useState<PDFDocumentProxy>();
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [width, setWidth] = useState(0);
  const [error, setError] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => { findResume(mode === "admin").then(setFile, () => setFile(null)); }, [mode]);

  useEffect(() => {
    if (!file) return;
    let gone = false;
    let destroy: (() => void) | undefined;
    (async () => {
      const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs"); // browser only
      pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
      if (gone) return;
      const task = pdfjs.getDocument({ url: file.url });
      destroy = () => void task.destroy();
      const d = await task.promise;
      if (!gone) setDoc(d);
    })().catch(() => !gone && setError("Couldn’t open this PDF. Try downloading it instead."));
    return () => { gone = true; destroy?.(); };
  }, [file]);

  // Track the window's width so the page refits on resize.
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    const o = new ResizeObserver(() => el.clientWidth && setWidth(el.clientWidth));
    o.observe(el);
    return () => o.disconnect();
  }, [file]);

  useEffect(() => {
    if (!doc || !width) return;
    let gone = false;
    let cancel: (() => void) | undefined;
    (async () => {
      const p = await doc.getPage(page);
      const el = canvas.current;
      if (gone || !el) return;
      const fit = Math.max(width - 24, 100) / p.getViewport({ scale: 1 }).width;
      const view = p.getViewport({ scale: fit * zoom });
      const dpr = Math.min(devicePixelRatio || 1, 2);
      // Draw off screen, then copy, so overlapping renders never share a canvas.
      const buf = document.createElement("canvas");
      buf.width = Math.floor(view.width * dpr);
      buf.height = Math.floor(view.height * dpr);
      const task = p.render({ canvas: buf, viewport: view, transform: [dpr, 0, 0, dpr, 0, 0] });
      cancel = () => task.cancel();
      await task.promise;
      if (gone) return;
      el.width = buf.width;
      el.height = buf.height;
      el.style.width = `${view.width}px`;
      el.style.height = `${view.height}px`;
      el.getContext("2d")!.drawImage(buf, 0, 0);
    })().catch((e) => { if (!gone && e?.name !== "RenderingCancelledException") setError("Couldn’t draw this page."); });
    return () => { gone = true; cancel?.(); };
  }, [doc, page, zoom, width]);

  const download = async () => {
    try {
      const r = await fetch(file!.url);
      if (!r.ok) throw new Error();
      downloadBlob(await r.blob(), file!.name);
    } catch { setError("Download failed. Check your connection and try again."); }
  };
  const fullScreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void root.current?.requestFullscreen?.();
  };

  if (file === undefined) return <p className="pad">Loading…</p>;
  if (!file)
    return (
      <div className="pad">
        <h3>Resume coming soon</h3>
        <p>No resume has been published yet.</p>
        {mode === "admin" && <p>Upload a PDF with “resume” or “CV” in its name to Documents, then publish it from Admin Console.</p>}
      </div>
    );

  const total = doc?.numPages ?? 0;
  return (
    <div className="col pdf" ref={root}>
      <div className="app-bar">
        <button aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft24Regular /></button>
        <span>{total ? `${page} / ${total}` : "…"}</span>
        <button aria-label="Next page" disabled={page >= total} onClick={() => setPage(page + 1)}><ChevronRight24Regular /></button>
        <button aria-label="Zoom out" disabled={zoom <= 0.5} onClick={() => setZoom(zoom - 0.25)}><ZoomOut24Regular /></button>
        <span>{Math.round(zoom * 100)}%</span>
        <button aria-label="Zoom in" disabled={zoom >= 3} onClick={() => setZoom(zoom + 0.25)}><ZoomIn24Regular /></button>
        <button aria-label="Full screen" onClick={fullScreen}><FullScreenMaximize24Regular /></button>
        <button aria-label="Download" onClick={download}><ArrowDownload24Regular /></button>
      </div>
      {error && <p className="note" role="alert">{error}</p>}
      <div className="pdf-area" ref={area}><canvas ref={canvas} aria-label={`${file.name}, page ${page}`} /></div>
    </div>
  );
}
