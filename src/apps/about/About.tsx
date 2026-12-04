"use client";
import { ABOUT } from "@/lib/about";
import { useWM } from "@/wm/store";

export default function About() {
  const open = useWM((s) => s.open);
  return (
    <div className="pad about">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {ABOUT.photo && <img src={ABOUT.photo} alt={ABOUT.name} />}
      <h3>{ABOUT.name}</h3>
      <b>{ABOUT.headline}</b>
      <p>{ABOUT.intro}</p>
      <ul>{ABOUT.skills.map((s) => <li key={s}>{s}</li>)}</ul>
      <div className="row">
        <button className="pill" onClick={() => open("resume")}>Resume</button>
        <button className="pill" onClick={() => open("projects")}>Projects</button>
        <button className="pill" onClick={() => open("linkedin")}>LinkedIn</button>
      </div>
    </div>
  );
}
