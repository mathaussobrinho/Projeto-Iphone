#!/usr/bin/env bash
set -euo pipefail
APIKEY="$(grep '^EXTERNAL_API_KEY=' /opt/assistente/.env | cut -d= -f2-)"
RESP="$(curl -sf -H "Authorization: Bearer ${APIKEY}" -H "Content-Type: application/json" \
  -d '{"text":"Responda com uma unica palavra: sucesso"}' \
  https://api.mathaus.site/api/conversations/messages)"
python3 - <<'PY' "$RESP"
import json, sys
d = json.loads(sys.argv[1])
m = d.get("assistantMessage", {})
print("simulated=", m.get("simulated"))
t = m.get("text", "")
print("text=", t[:180].replace("\n", " "))
PY
STATUS="$(curl -sf -H "Authorization: Bearer ${APIKEY}" https://api.mathaus.site/api/conversations/status)"
python3 - <<'PY' "$STATUS"
import json, sys
d = json.loads(sys.argv[1])
print("status_provider=", d.get("provider"))
print("status_available=", d.get("ollamaAvailable"))
PY