"use client";
import { Rnd } from "react-rnd";
import { Subtract16Regular, Maximize16Regular, SquareMultiple16Regular, Dismiss16Regular } from "@fluentui/react-icons";
import { useWM, type Win } from "@/wm/store";
import { APPS } from "@/apps/registry";

const EDGE = 6;

export default function Window({ w, active }: { w: Win; active: boolean }) {
  const { focus, minimize, close, move, snap, restore } = useWM();
  const app = APPS[w.app];
  const arranged = !!w.prev;
  const toggle = () => (arranged ? restore(w.id) : snap(w.id, "max"));

  return (
    <Rnd
      className={`win${active ? " active" : ""}`}
      size={{ width: w.w, height: w.h }}
      position={{ x: w.x, y: w.y }}
      minWidth={280}
      minHeight={160}
      bounds="parent"
      dragHandleClassName="tb"
      cancel=".tb button"
      style={{ zIndex: w.z, display: w.min ? "none" : undefined }}
      onMouseDown={() => focus(w.id)}
      onDragStart={() => focus(w.id)}
      onDragStop={(e, d) => {
        const ev = e as unknown as MouseEvent | TouchEvent; 
        const p = "changedTouches" in ev ? ev.changedTouches[0] : ev;
        if (p.clientY < EDGE) snap(w.id, "max");
        else if (p.clientX < EDGE) snap(w.id, "left");
        else if (p.clientX > innerWidth - EDGE) snap(w.id, "right");
        else move(w.id, { x: d.x, y: d.y, w: w.w, h: w.h });
      }}
      onResizeStop={(_e, _dir, ref, _delta, pos) => move(w.id, { ...pos, w: ref.offsetWidth, h: ref.offsetHeight })}
    >
      <div className="win-in">
        <div className="tb" onDoubleClick={toggle}>
          <span className="tb-t">{app.icon}{app.title}</span>
          <button aria-label="Minimize" onClick={() => minimize(w.id)}><Subtract16Regular /></button>
          <button aria-label={arranged ? "Restore" : "Maximize"} onClick={toggle}>
            {arranged ? <SquareMultiple16Regular /> : <Maximize16Regular />}
          </button>
          <button aria-label="Close" className="x" onClick={() => close(w.id)}><Dismiss16Regular /></button>
        </div>
        <div className="body">{app.el}</div>
      </div>
    </Rnd>
  );
}
