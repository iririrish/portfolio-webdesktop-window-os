"use client";
import { SPOTIFY_URL } from "@/lib/spotify";

export function SpotifyPlayer() {
  const m = SPOTIFY_URL.match(/^https:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(playlist|album|track|artist|show|episode)\/([A-Za-z0-9]+)/);
  if (!m) return <p className="sp-empty">♪ No music added yet</p>;
  return (
    <iframe
      className="sp-frame"
      title="Spotify player"
      src={`https://open.spotify.com/embed/${m[1]}/${m[2]}`}
      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
      loading="lazy"
    />
  );
}
