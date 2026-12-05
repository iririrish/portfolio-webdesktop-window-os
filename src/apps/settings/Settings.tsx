"use client";
import type { ReactNode } from "react";
import { usePrefs, WIDGETS } from "@/lib/prefs";
import { useShell } from "@/desktop/shell";
import { useSite } from "@/lib/site";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return <div className="set-row"><span>{label}</span>{children}</div>;
}
function Switch({ label, checked, disabled, onChange }: { label: string; checked: boolean; disabled?: boolean; onChange: () => void }) {
  return (
    <label className="set-row">
      <span>{label}</span>
      <input type="checkbox" role="switch" className="switch" checked={checked} disabled={disabled} onChange={onChange} />
    </label>
  );
}
function Choice<T extends string>({ value, options, set }: { value: T; options: readonly T[]; set: (v: T) => void }) {
  return (
    <div className="seg">
      {options.map((o) => <button key={o} aria-pressed={value === o} onClick={() => set(o)}>{o[0].toUpperCase() + o.slice(1)}</button>)}
    </div>
  );
}

export default function Settings() {
  const { theme, setTheme, iconSize, setIconSize, widgets, setWidgets, shown, toggleShown, brightness, setBrightness } = usePrefs();
  const admin = useSite((s) => s.mode === "admin");
  return (
    <div className="settings">
      <h3>Appearance</h3>
      <section>
        <Row label="Theme"><Choice value={theme} options={["light", "dark"] as const} set={setTheme} /></Row>
        {admin && <Row label="Icon size"><Choice value={iconSize} options={["small", "medium", "large"] as const} set={setIconSize} /></Row>}
        <Row label="Brightness"><input type="range" aria-label="Brightness" min={40} max={100} value={brightness} onChange={(e) => setBrightness(+e.target.value)} /></Row>
      </section>
      <h3>Widgets</h3>
      <section>
        <Switch label="Show widgets" checked={widgets} onChange={() => setWidgets(!widgets)} />
        {Object.entries(WIDGETS).map(([id, name]) => (
          <Switch key={id} label={name} disabled={!widgets} checked={shown[id] !== false} onChange={() => toggleShown(id)} />
        ))}
      </section>
      {admin && (<>
        <h3>Desktop</h3>
        <section>
          <Row label="Icon positions, folders and names">
            <button className="pill" onClick={() => confirm("Reset icon positions, folders and shortcut names on this browser? Notes are kept.") && useShell.getState().reset()}>Reset</button>
          </Row>
        </section>
      </>)}
      <p>These settings are saved in this browser only.</p>
    </div>
  );
}
