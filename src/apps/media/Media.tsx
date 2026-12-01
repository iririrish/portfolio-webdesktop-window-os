"use client";
import { useEffect, useRef, useState } from "react";

export default function Media() {
  const pick = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  return (
    <div className="col">
      <div className="app-bar">
        <button onClick={() => pick.current?.click()}>Open audio or video</button>
        <span>{name}</span>
        <input ref={pick} type="file" accept="audio/*,video/*" hidden onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) { setUrl(URL.createObjectURL(f)); setName(f.name); }
          e.target.value = "";
        }} />
      </div>
      <div className="fill">
        {url ? <video key={url} src={url} controls autoPlay style={{ width: "100%", height: "100%" }} /> : <p className="empty">Choose a file from your device to play it.</p>}
      </div>
    </div>
  );
}
