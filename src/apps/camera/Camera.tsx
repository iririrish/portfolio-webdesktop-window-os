"use client";
import { useEffect, useRef, useState } from "react";
import { saveFile, downloadBlob } from "@/fs/fs";

export default function Camera() {
  const v = useRef<HTMLVideoElement>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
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
    c.getContext("2d")!.drawImage(el, 0, 0);
    c.toBlob((blob) => blob && setShot({ blob, url: URL.createObjectURL(blob) }), "image/jpeg", 0.9);
    setMsg("");
  };

  return (
    <div className="col">
      <div className="app-bar">
        <button disabled={!!err} onClick={take}>Take photo</button>
        {shot && <>
          <button onClick={() => downloadBlob(shot.blob, "photo.jpg")}>Download</button>
          <button onClick={() => saveFile("photo.jpg", shot.blob).then(() => setMsg("Saved to This PC"), () => setMsg("Couldn't save: storage may be full"))}>Save to This PC</button>
          <button onClick={() => setShot(null)}>Back to camera</button>
        </>}
      </div>
      <div className="fill">
        {err ? <p className="empty">{err}</p> : null}
        {/* video stays mounted so the stream survives while previewing a photo */}
        <video ref={v} autoPlay playsInline muted style={{ display: shot || err ? "none" : undefined }} />
        {shot && <img src={shot.url} alt="Captured" />}
      </div>
      {msg && <div className="note">{msg}</div>}
    </div>
  );
}
