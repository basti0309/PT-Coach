"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { passwordProblem } from "@/lib/accounts/password";

export interface PasswordState {
  error?: string;
}

/** Neues Passwort für das angemeldete Konto (nach dem Link aus der E-Mail). */
export async function setPassword(_prev: PasswordState, formData: FormData): Promise<PasswordState> {
  const password = String(formData.get("password") ?? "");
  const problem = passwordProblem(password, String(formData.get("repeat") ?? ""));
  if (problem) return { error: problem };
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { error: "Der Link ist abgelaufen. Bitte auf der Anmeldeseite einen neuen anfordern." };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (error.code === "same_password") return { error: "Bitte ein anderes als das bisherige Passwort wählen." };
    if (error.code === "weak_password") return { error: "Das Passwort ist zu schwach. Bitte ein längeres wählen." };
    return { error: `Das Passwort konnte nicht gespeichert werden: ${error.message}` };
  }
  redirect("/");
}
