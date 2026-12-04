"use client";
import { usePrefs, WIDGETS, type IconSize } from "@/lib/prefs";
import { useShell } from "@/desktop/shell";

export default function Settings() {
  const { theme, setTheme, iconSize, setIconSize, widgets, setWidgets, shown, toggleShown, brightness, setBrightness } = usePrefs();
  const Choice = <T extends string>({ value, options, set }: { value: T; options: readonly T[]; set: (v: T) => void }) => (
    <div className="row">
      {options.map((o) => <button key={o} className="pill" aria-pressed={value === o} onClick={() => set(o)}>{o[0].toUpperCase() + o.slice(1)}</button>)}
    </div>
  );
  return (
    <div className="pad settings">
      <h3>Theme</h3>
      {Choice({ value: theme, options: ["light", "dark"] as const, set: setTheme })}
      <h3>Desktop icon size</h3>
      {Choice<IconSize>({ value: iconSize, options: ["small", "medium", "large"], set: setIconSize })}
      <h3>Widgets</h3>
      <label><input type="checkbox" checked={widgets} onChange={() => setWidgets(!widgets)} /> Show widgets</label>
      {Object.entries(WIDGETS).map(([id, name]) => (
        <label key={id} className="indent">
          <input type="checkbox" disabled={!widgets} checked={shown[id] !== false} onChange={() => toggleShown(id)} /> {name}
        </label>
      ))}
      <h3>Brightness</h3>
      <input type="range" aria-label="Brightness" min={40} max={100} value={brightness} onChange={(e) => setBrightness(+e.target.value)} />
      <h3>Desktop</h3>
      <button
        className="pill"
        onClick={() => confirm("Reset icon positions, folders and shortcut names on this browser?") && useShell.getState().reset()}
      >
        Reset desktop layout
      </button>
      <p><small>These settings are saved in this browser only.</small></p>
    </div>
  );
}
