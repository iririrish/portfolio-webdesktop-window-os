"use client";
import { useEffect, useRef, useState } from "react";
import { IconCamera } from "@tabler/icons-react";
import { saveFile, downloadBlob } from "@/fs/fs";
import { paint, FILTERS, EFFECTS, type Filter, type Effect } from "./effects";

type Shot = { id: number; blob: Blob; url: string };

export default function Camera() {
  const video = useRef<HTMLVideoElement>(null);
  const live = useRef<HTMLCanvasElement>(null);
  const tiles = useRef<(HTMLCanvasElement | null)[]>([]);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [filter, setFilter] = useState<Filter>("Normal");
  const [effect, setEffect] = useState<Effect>("None");
  const [picker, setPicker] = useState<"" | "filter" | "effect">("");
  const [shots, setShots] = useState<Shot[]>([]);
  const [viewing, setViewing] = useState<number | null>(null);
  const shot = shots.find((s) => s.id === viewing);

  useEffect(() => {
    let dead = false, stream: MediaStream | undefined;
    if (!navigator.mediaDevices) setErr("Camera needs a secure (https) connection.");
    else navigator.mediaDevices.getUserMedia({ video: true }).then((s) => {
      if (dead) return s.getTracks().forEach((t) => t.stop());
      stream = s;
      if (video.current) video.current.srcObject = s;
    }, () => setErr("Camera unavailable or permission denied."));
    return () => { dead = true; stream?.getTracks().forEach((t) => t.stop()); };
  }, []);

  // Redraw the big preview, or the four tiles while choosing.
  useEffect(() => {
    let frame = 0;
    const draw = () => {
      const v = video.current;
      if (v && picker) {
        (picker === "filter" ? FILTERS : EFFECTS).forEach((name, i) => {
          const c = tiles.current[i];
          if (c) paint(c, v, picker === "filter" ? (name as Filter) : filter, picker === "effect" ? (name as Effect) : effect, 320);
        });
      } else if (v && live.current) paint(live.current, v, filter, effect, 640);
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [filter, effect, picker]);

  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach(URL.revokeObjectURL), []);

  const take = () => {
    const c = document.createElement("canvas");
    if (!video.current || !paint(c, video.current, filter, effect, video.current.videoWidth)) return;
    c.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      urls.current.push(url);
      setShots((all) => [...all, { id: Date.now(), blob, url }]);
      setMsg("");
    }, "image/jpeg", 0.9);
  };
  const toggle = (p: "filter" | "effect") => { setViewing(null); setPicker(picker === p ? "" : p); };

  return (
    <div className="booth">
      <div className="booth-screen">
        <video ref={video} autoPlay playsInline muted />
        {err ? <p>{err}</p> : shot ? <img src={shot.url} alt="Your photo" /> : picker ? (
          <div className="booth-tiles">
            {(picker === "filter" ? FILTERS : EFFECTS).map((name, i) => (
              <button
                key={`${picker}-${name}`}
                aria-pressed={name === (picker === "filter" ? filter : effect)}
                onClick={() => { if (picker === "filter") setFilter(name as Filter); else setEffect(name as Effect); setPicker(""); }}
              >
                <canvas ref={(el) => { tiles.current[i] = el; }} />
                <span>{name}</span>
              </button>
            ))}
          </div>
        ) : <canvas ref={live} />}
      </div>

      <div className="booth-strip">
        {shots.map((s, i) => (
          <button key={s.id} aria-label={`Photo ${i + 1}`} aria-pressed={s.id === viewing} onClick={() => { setViewing(s.id); setPicker(""); setMsg(""); }}>
            <img src={s.url} alt="" />
          </button>
        ))}
        {!shots.length && <span>Your photos will line up here ♡</span>}
      </div>

      <div className="booth-bar">
        {shot ? (
          <>
            <button className="pill" onClick={() => setViewing(null)}>Back to camera</button>
            <button className="pill" onClick={() => saveFile("photo.jpg", shot.blob).then(() => setMsg("Saved to Pictures"), () => setMsg("Couldn't save: storage may be full"))}>Save to Pictures</button>
            <button className="pill" onClick={() => downloadBlob(shot.blob, "photo.jpg")}>Download</button>
          </>
        ) : (
          <>
            <button className="pill" aria-pressed={picker === "filter"} disabled={!!err} onClick={() => toggle("filter")}>Filters</button>
            <button className="shutter" aria-label="Take photo" disabled={!!err || !!picker} onClick={take}><IconCamera size={22} /></button>
            <button className="pill" aria-pressed={picker === "effect"} disabled={!!err} onClick={() => toggle("effect")}>Effects</button>
          </>
        )}
      </div>
      {msg && <div className="note">{msg}</div>}
    </div>
  );
}
