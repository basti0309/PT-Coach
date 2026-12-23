"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "./actions";

const EMPTY: LoginState = { mode: "login", email: "" };

export function LoginForm({ initial = EMPTY }: { initial?: LoginState }) {
  const [state, action, pending] = useActionState(loginAction, initial);

  if (state.mode === "reset") {
    return (
      <div className="space-y-4">
        <form action={action} className="space-y-3">
          <input type="hidden" name="intent" value="reset" />
          <p className="text-sm">
            Wir schicken dir einen Link, mit dem du ein neues Passwort festlegst. Das gilt auch, wenn du noch gar kein
            Passwort hast.
          </p>
          <label className="label" htmlFor="email">
            E-Mail-Adresse
          </label>
          <input id="email" name="email" type="email" className="input" autoComplete="email" defaultValue={state.email} required />
          {state.error && <p className="text-sm text-red-700">{state.error}</p>}
          <button className="btn-primary w-full" disabled={pending}>
            {pending ? "Sende …" : "Link senden"}
          </button>
        </form>
        <form action={action}>
          <input type="hidden" name="intent" value="show-login" />
          <button className="btn-secondary w-full" disabled={pending}>
            Zurück zur Anmeldung
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {state.message && <p className="rounded-xl bg-brand-50 p-3 text-sm text-brand-700">{state.message}</p>}
      <form action={action} className="space-y-3">
        <input type="hidden" name="intent" value="login" />
        <label className="label" htmlFor="email">
          E-Mail-Adresse
        </label>
        <input
          id="email"
          name="email"
          type="email"
          className="input"
          autoComplete="username"
          autoCapitalize="none"
          defaultValue={state.email}
          required
        />
        <label className="label" htmlFor="password">
          Passwort
        </label>
        <input id="password" name="password" type="password" className="input" autoComplete="current-password" required />
        {state.error && <p className="text-sm text-red-700">{state.error}</p>}
        <button className="btn-primary w-full" disabled={pending}>
          {pending ? "Prüfe …" : "Anmelden"}
        </button>
      </form>
      <form action={action}>
        <input type="hidden" name="intent" value="show-reset" />
        <input type="hidden" name="email" value={state.email} />
        <button className="btn-secondary w-full" disabled={pending}>
          Passwort vergessen oder noch keins?
        </button>
      </form>
    </div>
  );
}
