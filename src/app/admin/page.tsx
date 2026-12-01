import Desktop from "@/desktop/Desktop";
import { cfg } from "@/lib/config";
import { sbServer } from "@/lib/supabase-server";
import SignIn from "./SignIn";

export const dynamic = "force-dynamic";

export default async function Admin() {
  const s = await sbServer();
  if (!s) return <p>Supabase isn’t configured.</p>;
  const { data: { user } } = await s.auth.getUser(); // verified with Supabase, not just read from the cookie
  if (!user) return <SignIn />;
  const { data: ok } = await s.rpc("is_admin");
  if (!ok) return <SignIn denied />;
  const { data } = await s.from("desktop_config").select("config").eq("status", "draft").single();
  return <Desktop mode="admin" config={cfg(data?.config)} />;
}
