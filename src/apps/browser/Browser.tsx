"use client";
import { useState } from "react";

// Returns a safe http(s) URL, or null if the text looks like a search.
function toUrl(t: string): string | null {
  if (/\s/.test(t) || !/[.:]/.test(t)) return null;
  try {
    const u = new URL(/^[a-z]+:\/\//i.test(t) ? t : `https://${t}`);
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
  } catch { return null; }
}

export default function Browser() {
  const [hist, setHist] = useState<string[]>([]);
  const [i, setI] = useState(-1);
  const [text, setText] = useState("");
  const [n, setN] = useState(0); // bump to reload the iframe
  const cur = hist[i];

  const go = (t: string) => {
    const q = t.trim();
    if (!q) return;
    const u = toUrl(q);
    if (!u) return void window.open(`https://www.google.com/search?q=${encodeURIComponent(q)}`, "_blank", "noopener"); // Google blocks iframes
    setHist([...hist.slice(0, i + 1), u]); setI(i + 1); setText(u);
  };
  const jump = (d: number) => { setI(i + d); setText(hist[i + d]); };

  return (
    <div className="col">
      <form className="app-bar" onSubmit={(e) => { e.preventDefault(); go(text); }}>
        <button type="button" disabled={i < 1} onClick={() => jump(-1)} aria-label="Back">←</button>
        <button type="button" disabled={i >= hist.length - 1} onClick={() => jump(1)} aria-label="Forward">→</button>
        <button type="button" disabled={!cur} onClick={() => setN(n + 1)} aria-label="Reload">⟳</button>
        <input type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder="Enter a URL, or search Google" />
        <button type="submit">Go</button>
        <button type="button" disabled={!cur} onClick={() => window.open(cur, "_blank", "noopener")}>Open in new tab</button>
      </form>
      <div className="fill blk">
        {cur ? <iframe key={`${cur}${n}`} src={cur} title="Browser" sandbox="allow-scripts allow-same-origin allow-forms allow-popups" /> : <p className="empty">Enter an address above. Searches open in a new tab.</p>}
      </div>
      {cur && <div className="note">Page blank or refused to load? Many sites block embedding. Use “Open in new tab”.</div>}
    </div>
  );
}
