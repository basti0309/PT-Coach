import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PasswordForm } from "./password-form";

export const metadata: Metadata = { title: "Passwort festlegen" };

export default async function PasswordPage() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login?fehler=1");
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 p-4">
      <div className="text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 text-xl font-extrabold text-white">
          PT
        </div>
        <h1 className="h1">Passwort festlegen</h1>
        <p className="muted">Für {data.user.email}. Danach meldest du dich mit E-Mail-Adresse und Passwort an.</p>
      </div>
      <div className="card">
        <PasswordForm email={data.user.email ?? ""} />
      </div>
    </main>
  );
}
