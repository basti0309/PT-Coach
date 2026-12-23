"use client";

import { keepFormOnSubmit } from "@/components/use-keep-form";
import Link from "next/link";
import { useActionState } from "react";
import { MIN_PASSWORD_LENGTH } from "@/lib/accounts/password";
import { registerWithInvite, type RegisterState } from "./actions";

export function RegisterForm() {
  const [state, action, pending] = useActionState<RegisterState, FormData>(registerWithInvite, {});
  if (state.done && state.email) {
    return (
      <div className="space-y-4">
        <p className="rounded-xl bg-brand-50 p-3 text-sm text-brand-700">
          Dein Konto ist angelegt. Wir haben dir eine E-Mail an {state.email} geschickt. Tippe auf den Link darin, um
          deine Adresse zu bestätigen. Danach meldest du dich mit E-Mail-Adresse und Passwort an.
        </p>
        <Link href="/login" className="btn-secondary block w-full text-center">
          Zur Anmeldung
        </Link>
      </div>
    );
  }
  return (
    <form action={action} onSubmit={keepFormOnSubmit(action)} className="space-y-3">
      <label className="block">
        <span className="label">Name</span>
        <input name="fullName" className="input" autoComplete="name" required />
      </label>
      <label className="block">
        <span className="label">E-Mail-Adresse</span>
        <input name="email" type="email" className="input" autoComplete="username" autoCapitalize="none" required />
      </label>
      <label className="block">
        <span className="label">Passwort (mind. {MIN_PASSWORD_LENGTH} Zeichen)</span>
        <input
          name="password"
          type="password"
          className="input"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          required
        />
      </label>
      <label className="block">
        <span className="label">Passwort wiederholen</span>
        <input name="repeat" type="password" className="input" autoComplete="new-password" required />
      </label>
      <label className="block">
        <span className="label">Einladungscode (von deinem Coach)</span>
        <input name="code" className="input" autoCapitalize="characters" autoComplete="off" required />
      </label>
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? "Registriere …" : "Registrieren"}
      </button>
    </form>
  );
}
