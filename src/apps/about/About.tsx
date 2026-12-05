"use client";
import { ABOUT_SAMPLE } from "@/lib/config";
import { useSite } from "@/lib/site";
import { useWM } from "@/wm/store";

// One picture, uploaded in the Admin Console.
export default function About() {
  const open = useWM((s) => s.open);
  const picture = useSite((s) => s.config?.about) ?? ABOUT_SAMPLE;
  return (
    <div className="about">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={picture} src={picture} alt="About me" onError={(e) => { if (!e.currentTarget.src.endsWith(ABOUT_SAMPLE)) e.currentTarget.src = ABOUT_SAMPLE; }} />
      <div className="row">
        <button className="pill" onClick={() => open("resume")}>Resume</button>
        <button className="pill" onClick={() => open("projects")}>Projects</button>
        <button className="pill" onClick={() => open("linkedin")}>LinkedIn</button>
      </div>
    </div>
  );
}
