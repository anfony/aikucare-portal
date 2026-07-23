import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const type = requestUrl.searchParams.get("type");
  const next = requestUrl.searchParams.get("next") ?? "/";

  if (tokenHash && type) {
    const supabase = await createClient();

    const { error } = await supabase.auth.verifyOtp({
    token_hash: tokenHash,
    type: type as "email",
    });

    if (!error) {
      return NextResponse.redirect(
        new URL(`${next}?confirmed=true`, requestUrl.origin)
      );
    }
  }

  return NextResponse.redirect(
    new URL("/?confirmed=false", requestUrl.origin)
  );
}