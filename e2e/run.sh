#!/usr/bin/env bash
# End-to-End-Test gegen ein lokales Supabase (Docker) mit Mocks für Strava und die Claude API.
# Nur für Entwicklungsumgebungen mit Docker (z. B. Claude Code). Die Betreiberin braucht das nicht.
# Ablauf: Supabase starten (Migrationen + Seed), App bauen und starten, Szenarien A–E ausführen.
set -euo pipefail
E2E="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$E2E/.." && pwd)"
WORK="$E2E/.state/supabase-projekt"
mkdir -p "$E2E/.state/shots" "$WORK"
rm -f "$E2E/.state/mock-requests.log" "$E2E/.state/passwort-gesetzt.json"
# Reste eines früheren Laufs beenden (App-Port 3000, Mock-Port 4010)
fuser -k 3000/tcp 4010/tcp >/dev/null 2>&1 || true

# 1) Supabase-Projekt mit unseren Migrationen, Seed und den Mail-Vorlagen aus README_SETUP.md
cd "$WORK"
# Supabase-CLI 2.x: ab 3.x heißt die Konfiguration config.jsonc statt config.toml
[ -f supabase/config.toml ] || { rm -rf supabase; npx --yes supabase@2 init --force >/dev/null; }
rm -rf supabase/migrations supabase/seed.sql && cp -r "$ROOT/supabase/migrations" "$ROOT/supabase/seed.sql" supabase/
mkdir -p supabase/templates
python3 - "$ROOT/README_SETUP.md" <<'PY'
import re, sys
readme = open(sys.argv[1]).read()
for name in ("recovery", "confirmation"):
    html = re.search(r"<!-- vorlage:" + name + r" -->\s*```html\n(.*?)```", readme, re.S).group(1)
    open(f"supabase/templates/{name}.html", "w").write(html)
c = open("supabase/config.toml").read()
# nur die globale Registrierung abschalten (nicht den E-Mail-Login unter [auth.email])
c = re.sub(r"(# Allow/disallow new user signups to your project\.\n)enable_signup = (true|false)", r"\1enable_signup = false", c)
c = re.sub(r"(\[auth\.email\][^\[]*?)enable_signup = false", r"\1enable_signup = true", c, flags=re.S)
# wie in Produktion: Adresse muss bestätigt sein, Passwort mind. 8 Zeichen
c = re.sub(r"(\[auth\.email\][^\[]*?)enable_confirmations = (true|false)", r"\1enable_confirmations = true", c, flags=re.S)
c = re.sub(r"(?m)^minimum_password_length = \d+", "minimum_password_length = 8", c)
c = re.sub(r"(?m)^email_sent = \d+", "email_sent = 200", c)
for name, subject in (("recovery", "Passwort für PT-Coach festlegen"), ("confirmation", "Bestätige deine Adresse für PT-Coach")):
    if f"[auth.email.template.{name}]" not in c:
        c += f'\n[auth.email.template.{name}]\nsubject = "{subject}"\ncontent_path = "./supabase/templates/{name}.html"\n'
open("supabase/config.toml", "w").write(c)
PY
npx --yes supabase@2 stop --no-backup >/dev/null 2>&1 || true
npx --yes supabase@2 start -x studio,imgproxy,edge-runtime,logflare,vector,supavisor,storage-api,postgres-meta >/dev/null
eval "$(npx --yes supabase@2 status -o env | grep -E '^(ANON_KEY|SERVICE_ROLE_KEY)=')"

# 2) Mock-Server (Strava + Claude) und App
node "$E2E/mock.mjs" > "$E2E/.state/mock.out" 2>&1 &
MOCK=$!
export NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_ANON_KEY="$ANON_KEY" SUPABASE_SERVICE_ROLE_KEY="$SERVICE_ROLE_KEY"
export NEXT_PUBLIC_SITE_URL=http://127.0.0.1:3000 COACH_EMAIL=coach@example.com
export ANTHROPIC_API_KEY=mock-key ANTHROPIC_BASE_URL=http://127.0.0.1:4010
export STRAVA_CLIENT_ID=123 STRAVA_CLIENT_SECRET=mock-secret STRAVA_WEBHOOK_VERIFY_TOKEN=verify-me STRAVA_API_BASE=http://127.0.0.1:4010
export NO_PROXY=127.0.0.1,localhost no_proxy=127.0.0.1,localhost
cd "$ROOT" && npm run build >/dev/null
npx next start -H 127.0.0.1 -p 3000 > "$E2E/.state/next.log" 2>&1 &
APP=$!
trap 'kill $APP $MOCK 2>/dev/null || true; fuser -k 3000/tcp 4010/tcp >/dev/null 2>&1 || true' EXIT
sleep 5

# 3) Szenarien
cd "$E2E"
for s in szenario-a-coach szenario-b-kunde szenario-c-strava-chat szenario-d-plan-versionen szenario-e-neuer-plan-ki szenario-f-profil-equipment; do
  echo "== $s"
  node "$s.mjs"
done
echo "Screenshots: $E2E/.state/shots"
