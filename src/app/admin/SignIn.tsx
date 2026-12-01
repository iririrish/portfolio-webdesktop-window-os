"use client";
import { sb } from "@/lib/supabase";

export default function SignIn({ denied }: { denied?: boolean }) {
  const c = sb();
  return (
    <main style={{ display: "grid", placeItems: "center", alignContent: "center", gap: 12, height: "100%", textAlign: "center", background: "#f3f3f3", color: "#1a1a1a" }}>
      <h2>{denied ? "This GitHub account isn’t authorized." : "Admin sign in"}</h2>
      {denied ? (
        <button onClick={() => c?.auth.signOut().then(() => location.reload())}>Sign out</button>
      ) : (
        <button onClick={() => c?.auth.signInWithOAuth({ provider: "github", options: { redirectTo: `${location.origin}/auth/callback` } })}>
          Sign in with GitHub
        </button>
      )}
    </main>
  );
}
