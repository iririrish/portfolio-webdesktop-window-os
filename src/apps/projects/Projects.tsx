import { PROJECTS } from "@/lib/projects";

export default function Projects() {
  return (
    <div className="pad projects">
      {PROJECTS.map((p) => (
        <article key={p.title}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {p.image ? <img src={p.image} alt="" /> : <div className="noimg">No picture yet</div>}
          <h3>{p.title}</h3>
          <p>{p.description}</p>
          {p.link.startsWith("https://") && <a className="pill" href={p.link} target="_blank" rel="noopener noreferrer">View project</a>}
        </article>
      ))}
    </div>
  );
}
