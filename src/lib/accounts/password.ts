/** Mindestlänge für Passwörter (gleicher Wert in Supabase: Authentication → Providers → Email → Minimum password length). */
export const MIN_PASSWORD_LENGTH = 8;

/** Prüft ein neues Passwort. Gibt die Fehlermeldung zurück oder null, wenn es passt. */
export function passwordProblem(password: string, repeat?: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) return `Das Passwort braucht mindestens ${MIN_PASSWORD_LENGTH} Zeichen.`;
  if (password.length > 72) return "Das Passwort darf höchstens 72 Zeichen haben.";
  if (repeat !== undefined && password !== repeat) return "Die beiden Passwörter stimmen nicht überein.";
  return null;
}
