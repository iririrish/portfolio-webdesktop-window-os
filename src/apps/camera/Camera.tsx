"use client";
import { useEffect, useRef, useState } from "react";
import { saveFile, downloadBlob } from "@/fs/fs";

const FILTERS = { Normal: "none", Rosy: "sepia(.3) saturate(1.4) hue-rotate(-20deg)", Dreamy: "brightness(1.1) saturate(.85) contrast(.9)", Mono: "grayscale(1)" };
type Filter = keyof typeof FILTERS;

export default function Camera() {
  const v = useRef<HTMLVideoElement>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [filter, setFilter] = useState<Filter>("Normal");
  const [shot, setShot] = useState<{ blob: Blob; url: string } | null>(null);

  useEffect(() => {
    let dead = false, stream: MediaStream | undefined;
    if (!navigator.mediaDevices) setErr("Camera needs a secure (https) connection.");
    else navigator.mediaDevices.getUserMedia({ video: true }).then((s) => {
      if (dead) return s.getTracks().forEach((t) => t.stop());
      stream = s;
      if (v.current) v.current.srcObject = s;
    }, () => setErr("Camera unavailable or permission denied."));
    return () => { dead = true; stream?.getTracks().forEach((t) => t.stop()); };
  }, []);
  useEffect(() => () => { if (shot) URL.revokeObjectURL(shot.url); }, [shot]);

  const take = () => {
    const el = v.current;
    if (!el || !el.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = el.videoWidth; c.height = el.videoHeight;
    const g = c.getContext("2d")!;
    g.filter = FILTERS[filter]; // ignored by browsers without canvas filters
    g.translate(c.width, 0); g.scale(-1, 1); // match the mirrored preview
    g.drawImage(el, 0, 0);
    c.toBlob((blob) => blob && setShot({ blob, url: URL.createObjectURL(blob) }), "image/jpeg", 0.9);
    setMsg("");
  };

  return (
    <div className="col cam">
      <div className="cam-screen">
        {err ? <p>{err}</p> : null}
        {/* video stays mounted so the stream survives while previewing a photo */}
        <video ref={v} autoPlay playsInline muted style={{ display: shot || err ? "none" : undefined, filter: FILTERS[filter] }} />
        {shot && <img src={shot.url} alt="Captured" />}
      </div>
      <div className="cam-bar">
        {shot ? (
          <>
            <button className="pill" onClick={() => downloadBlob(shot.blob, "photo.jpg")}>Download</button>
            <button className="pill" onClick={() => saveFile("photo.jpg", shot.blob).then(() => setMsg("Saved to Pictures"), () => setMsg("Couldn't save: storage may be full"))}>Save to Pictures</button>
            <button className="pill" onClick={() => setShot(null)}>Retake</button>
          </>
        ) : (
          <>
            <button className="shutter" aria-label="Take photo" disabled={!!err} onClick={take}>♥</button>
            {(Object.keys(FILTERS) as Filter[]).map((f) => (
              <button key={f} className="pill" aria-pressed={filter === f} onClick={() => setFilter(f)}>{f}</button>
            ))}
          </>
        )}
      </div>
      {msg && <div className="note">{msg}</div>}
    </div>
  );
}
