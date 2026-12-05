import type { PointerEvent } from "react";

// Press and hold for touch screens (iPad has no right-click).
let timer: ReturnType<typeof setTimeout> | undefined;
export let held = false; // true after a hold, so the following tap is ignored

export function hold(e: PointerEvent, run: (x: number, y: number) => void) {
  held = false;
  if (e.pointerType !== "touch") return;
  const { clientX: x, clientY: y } = e;
  const stop = () => {
    clearTimeout(timer);
    removeEventListener("pointermove", move);
    removeEventListener("pointerup", stop);
    removeEventListener("pointercancel", stop);
  };
  const move = (m: globalThis.PointerEvent) => { if (Math.hypot(m.clientX - x, m.clientY - y) > 10) stop(); };
  addEventListener("pointermove", move);
  addEventListener("pointerup", stop);
  addEventListener("pointercancel", stop);
  timer = setTimeout(() => { stop(); held = true; run(x, y); }, 500);
}
