"use client";

import { useActionState } from "react";
import { MIN_PASSWORD_LENGTH } from "@/lib/accounts/password";
import { setPassword, type PasswordState } from "./actions";

export function PasswordForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState<PasswordState, FormData>(setPassword, {});
  return (
    <form action={action} className="space-y-3">
      {/* Für den Passwort-Manager (iCloud-Schlüsselbund), damit er das Passwort der richtigen Adresse zuordnet */}
      <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
      <label className="label" htmlFor="password">
        Neues Passwort (mind. {MIN_PASSWORD_LENGTH} Zeichen)
      </label>
      <input
        id="password"
        name="password"
        type="password"
        className="input"
        autoComplete="new-password"
        minLength={MIN_PASSWORD_LENGTH}
        required
      />
      <label className="label" htmlFor="repeat">
        Passwort wiederholen
      </label>
      <input id="repeat" name="repeat" type="password" className="input" autoComplete="new-password" required />
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? "Speichere …" : "Passwort speichern"}
      </button>
    </form>
  );
}
