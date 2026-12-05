"use client";
import { useState } from "react";
import { IconRefresh } from "@tabler/icons-react";
import { sync } from "./sync";

export default function SyncButton() {
  const [state, setState] = useState<"" | "busy" | "done">("");
  const run = async () => {
    setState("busy");
    try {
      await sync();
      setState("done");
      setTimeout(() => setState(""), 3000);
    } catch (e) {
      setState("");
      alert((e as Error).message);
    }
  };
  return (
    <button className="sync-btn" disabled={state === "busy"} onClick={run} title="Share your changes and get the other person's">
      <IconRefresh size={16} />{state === "busy" ? "Syncing…" : state === "done" ? "Synced ✓" : "Sync"}
    </button>
  );
}
