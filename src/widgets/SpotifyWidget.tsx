"use client";
import { useState } from "react";
import { Rnd } from "react-rnd";
import { SpotifyPlayer } from "./Spotify";

// The "Now playing" card on the desktop. Drag it by its title bar.
export default function SpotifyWidget() {
  const [hidden, setHidden] = useState(false);
  const [x] = useState(() => Math.max(0, innerWidth - 336));
  return (
    <div className="widgets">
      <Rnd className="widget" default={{ x, y: 16, width: 320, height: "auto" }} bounds="parent" enableResizing={false} dragHandleClassName="widget-bar" cancel="button">
        <div className="widget-bar">
          <span>♥ Now playing</span>
          <button aria-label={hidden ? "Show player" : "Hide player"} onClick={() => setHidden(!hidden)}>{hidden ? "+" : "–"}</button>
        </div>
        {/* hidden, not removed, so music keeps playing */}
        <div className="widget-body" hidden={hidden}><SpotifyPlayer /></div>
      </Rnd>
    </div>
  );
}
