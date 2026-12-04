"use client";
import { useState } from "react";
import { ChevronUp24Regular, ChevronDown24Regular } from "@fluentui/react-icons";

export default function Calendar() {
  const today = new Date();
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const y = month.getFullYear(), m = month.getMonth();
  const days = Array.from({ length: 42 }, (_, i) => new Date(y, m, 1 - month.getDay() + i)); // 6 weeks from Sunday
  const move = (d: number) => setMonth(new Date(y, m + d, 1));

  return (
    <div className="cal" role="dialog" aria-label="Calendar">
      <div className="cal-today">{today.toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" })}</div>
      <div className="cal-head">
        <button onClick={() => setMonth(new Date(today.getFullYear(), today.getMonth(), 1))}>
          {month.toLocaleDateString("en", { month: "long", year: "numeric" })}
        </button>
        <button aria-label="Previous month" onClick={() => move(-1)}><ChevronUp24Regular /></button>
        <button aria-label="Next month" onClick={() => move(1)}><ChevronDown24Regular /></button>
      </div>
      <div className="cal-grid">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => <b key={d}>{d}</b>)}
        {days.map((d) => (
          <span key={d.toDateString()} className={d.toDateString() === today.toDateString() ? "now" : d.getMonth() !== m ? "dim" : ""}>
            {d.getDate()}
          </span>
        ))}
      </div>
    </div>
  );
}
