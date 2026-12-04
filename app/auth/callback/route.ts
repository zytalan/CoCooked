import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { NEXT_COOKIE, safeNext } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase";

/** Magic-link and Google sign-in land here with ?code=… (PKCE). */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  if (code) {
    const supabase = await supabaseServer();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const store = await cookies();
      const next = safeNext(store.get(NEXT_COOKIE)?.value);
      store.delete(NEXT_COOKIE);
      return NextResponse.redirect(new URL(next, url.origin));
    }
  }
  return NextResponse.redirect(new URL("/?error=signin", url.origin));
}
