"use client";
import { useEffect, useState } from "react";
import { LINKS } from "@/lib/links";
import { VIDEOS } from "@/lib/videos";
import Video from "@/apps/video/Video";

const Out = ({ url, children }: { url: string; children: string }) =>
  url.startsWith("https://") ? <a className="pill" href={url} target="_blank" rel="noopener noreferrer">{children}</a> : <p>This link hasn’t been added yet.</p>;

// LinkedIn and Facebook don't allow their profile pages inside other websites.
export function ProfileCard({ name, url }: { name: string; url: string }) {
  return (
    <div className="card">
      <h3>{name}</h3>
      <p>{name} doesn’t allow profiles to be shown inside other websites.</p>
      <Out url={url}>{`Open on ${name}`}</Out>
    </div>
  );
}

export function YouTube() {
  const [playing, setPlaying] = useState<(typeof VIDEOS)[number] | null>(null);
  if (playing)
    return (
      <div className="col">
        <div className="app-bar"><button onClick={() => setPlaying(null)}>← All videos</button></div>
        <div className="fill blk"><Video id={playing.id} title={playing.title} /></div>
      </div>
    );
  return (
    <div className="pad">
      <div className="tiles">
        {VIDEOS.map((v) => (
          <button key={v.id} onClick={() => setPlaying(v)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`https://img.youtube.com/vi/${v.id}/mqdefault.jpg`} alt="" />
            <span>{v.title}</span>
          </button>
        ))}
      </div>
      <Out url={LINKS.youtube}>Open my channel</Out>
    </div>
  );
}

type Profile = { login: string; name: string | null; bio: string | null; avatar_url: string };
type Repo = { id: number; name: string; description: string | null; language: string | null; html_url: string; fork: boolean };

// Built from GitHub's public API, which needs no key.
export function GitHub() {
  const user = LINKS.github.match(/^https:\/\/github\.com\/([A-Za-z0-9-]+)\/?$/)?.[1];
  const [data, setData] = useState<{ me: Profile; repos: Repo[] } | "error">();
  useEffect(() => {
    if (!user) return;
    const get = (path: string) => fetch(`https://api.github.com/users/${user}${path}`).then((r) => (r.ok ? r.json() : Promise.reject()));
    Promise.all([get(""), get("/repos?sort=updated&per_page=30")]).then(([me, repos]) => setData({ me, repos }), () => setData("error"));
  }, [user]);

  if (!user || data === "error")
    return <div className="card"><h3>GitHub</h3>{user && <p>Couldn’t load GitHub right now. Try again later.</p>}<Out url={LINKS.github}>Open on GitHub</Out></div>;
  if (!data) return <p className="pad">Loading…</p>;
  return (
    <div className="pad">
      <div className="gh-me">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={data.me.avatar_url} alt="" />
        <div><h3>{data.me.name || data.me.login}</h3>{data.me.bio && <p>{data.me.bio}</p>}</div>
      </div>
      {data.repos.filter((r) => !r.fork).map((r) => (
        <a key={r.id} className="gh-repo" href={r.html_url} target="_blank" rel="noopener noreferrer">
          <b>{r.name}</b>
          {r.description && <span>{r.description}</span>}
          {r.language && <small>{r.language}</small>}
        </a>
      ))}
      <Out url={LINKS.github}>Open on GitHub</Out>
    </div>
  );
}
