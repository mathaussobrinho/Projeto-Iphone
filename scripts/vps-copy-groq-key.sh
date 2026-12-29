#!/usr/bin/env bash
set -euo pipefail
SRC="/opt/sysmath-wpp/.env"
DEST="/opt/assistente/.env"
python3 - "$SRC" "$DEST" <<'PY'
import re, sys
from pathlib import Path
src, dest = Path(sys.argv[1]), Path(sys.argv[2])
text = src.read_text()
m = re.search(r'^GROQ_API_KEY=(.+)$', text, re.M)
if not m:
    print("KEY_NOT_FOUND")
    sys.exit(1)
key = m.group(1).strip()
lines = dest.read_text().splitlines() if dest.exists() else []
d: dict[str, str] = {}
for line in lines:
    line = line.strip()
    if not line or line.startswith("#") or "=" not in line:
        continue
    k, v = line.split("=", 1)
    d[k] = v
d["GROQ_API_KEY"] = key
mm = re.search(r"^GROQ_MODEL=(.+)$", text, re.M)
if mm and mm.group(1).strip():
    d["GROQ_MODEL"] = mm.group(1).strip()
else:
    d.setdefault("GROQ_MODEL", "llama-3.3-70b-versatile")
dest.write_text("\n".join(f"{k}={v}" for k, v in d.items()) + "\n")
print("GROQ_COPIED=yes")
print("GROQ_MODEL=" + d["GROQ_MODEL"])
PY