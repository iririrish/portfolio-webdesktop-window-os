import { createClient } from "@supabase/supabase-js";
import Desktop from "@/desktop/Desktop";
import { cfg, DEFAULT } from "@/lib/config";

export const revalidate = 60; // public site picks up a publish within a minute

async function published() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return DEFAULT;
  try {
    const { data } = await createClient(url, key).from("desktop_config").select("config").eq("status", "published").single();
    return cfg(data?.config);
  } catch { return DEFAULT; }
}

export default async function Page() {
  return <Desktop mode="public" config={await published()} />;
}
