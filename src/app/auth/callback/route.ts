import { NextResponse, type NextRequest } from "next/server";
import { sbServer } from "@/lib/supabase-server";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const s = await sbServer();
  if (code && s) await s.auth.exchangeCodeForSession(code);
  return NextResponse.redirect(new URL("/admin", req.url));
}
