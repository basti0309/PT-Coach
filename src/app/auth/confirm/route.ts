import { redirectSameHost } from "@/lib/redirect";
import type { EmailOtpType } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// Links aus den E-Mail-Vorlagen mit token_hash (funktionieren auch in einem anderen Browser):
// type=recovery → Passwort festlegen, type=signup → Adresse bestätigt, weiter in die App.
export async function GET(request: NextRequest) {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = (request.nextUrl.searchParams.get("type") ?? "email") as EmailOtpType;
  if (tokenHash) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error) return redirectSameHost(request, type === "recovery" ? "/passwort" : "/");
  }
  return redirectSameHost(request, "/login?fehler=1");
}
