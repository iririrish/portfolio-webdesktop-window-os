import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
let c: SupabaseClient | undefined;
// null when env vars are missing, so the desktop still works without Supabase
export const sb = () => (url && key ? (c ??= createBrowserClient(url, key)) : null);
