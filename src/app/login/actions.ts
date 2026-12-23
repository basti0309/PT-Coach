"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ensureCoachAccount, isKnownEmail } from "@/lib/accounts/coach";
import { env } from "@/lib/env";
import { allowFromThisIp, TOO_MANY } from "@/lib/accounts/rate-limit";

export interface LoginState {
  mode: "login" | "reset";
  email: string;
  message?: string;
  error?: string;
}

const emailSchema = z.email();

function readEmail(formData: FormData): string {
  return String(formData.get("email") ?? "").trim().toLowerCase();
}

export async function loginAction(prev: LoginState, formData: FormData): Promise<LoginState> {
  const intent = String(formData.get("intent") ?? "login");
  if (intent === "show-reset") return { mode: "reset", email: readEmail(formData) || prev.email };
  if (intent === "show-login") return { mode: "login", email: prev.email };
  return intent === "reset" ? requestPasswordMail(formData) : signIn(formData);
}

async function signIn(formData: FormData): Promise<LoginState> {
  const email = readEmail(formData);
  const password = String(formData.get("password") ?? "");
  if (!emailSchema.safeParse(email).success || !password) {
    return { mode: "login", email, error: "Bitte E-Mail-Adresse und Passwort eingeben." };
  }
  if (!(await allowFromThisIp("login-passwort", 20, 15 * 60))) return { mode: "login", email, error: TOO_MANY };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === "email_not_confirmed") {
      return {
        mode: "login",
        email,
        error: "Bitte bestätige zuerst deine E-Mail-Adresse über den Link aus der Registrierungs-Mail.",
      };
    }
    // Gleiche Antwort für unbekannte Adresse und falsches Passwort (keine Auskunft, wer Kunde ist).
    return { mode: "login", email, error: "E-Mail-Adresse oder Passwort stimmt nicht." };
  }
  redirect("/");
}

/** Schickt den Link zum Festlegen bzw. Zurücksetzen des Passworts. */
async function requestPasswordMail(formData: FormData): Promise<LoginState> {
  const email = readEmail(formData);
  if (!emailSchema.safeParse(email).success) {
    return { mode: "reset", email, error: "Bitte eine gültige E-Mail-Adresse eingeben." };
  }
  if (!(await allowFromThisIp("passwort-mail", 10, 15 * 60))) return { mode: "reset", email, error: TOO_MANY };
  try {
    await ensureCoachAccount(email);
    if (await isKnownEmail(email)) {
      const supabase = await createSupabaseServerClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${env.siteUrl()}/passwort` });
      if (error) return { mode: "reset", email, error: `Versand fehlgeschlagen: ${error.message}` };
    }
  } catch (e) {
    return { mode: "reset", email, error: e instanceof Error ? e.message : "Unbekannter Fehler" };
  }
  // Gleiche Antwort für unbekannte Adressen (keine Auskunft, wer Kunde ist).
  return {
    mode: "login",
    email,
    message:
      "Wenn diese Adresse freigeschaltet ist, haben wir dir eine E-Mail geschickt. Tippe auf den Link darin und lege dein Passwort fest.",
  };
}
