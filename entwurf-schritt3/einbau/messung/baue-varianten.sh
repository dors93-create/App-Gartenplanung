#!/usr/bin/env bash
# =========================================================================
# Baut die Kopie (../kopie) in mehreren Varianten und misst die Größen.
#   dist-0-basis      unveränderter Stand (ist3 = 2d71b6e) – vor dem Einbau
#                     gebaut (siehe Protokoll), hier nur gemessen
#   dist-A-statisch   Planansicht fest im Haupt-Bündel (import oben)
#   dist-B-dynamisch  Planansicht erst beim ersten „Plan ansehen“ geladen
#                     (import() – so wie src/main.js der Kopie es macht)
# Dazu die Bausteine einzeln (esbuild, minifiziert): rough.js allein, der
# Zeichen-Code des Prototyps ohne rough.js, plandaten.js.
# Aufruf: bash messung/baue-varianten.sh   (aus dem Ordner „einbau“)
# =========================================================================
set -euo pipefail
E="$(cd "$(dirname "$0")/.." && pwd)"
K="$E/kopie"
M="$E/messung"
VITE="node $K/node_modules/vite/bin/vite.js"
cd "$K"

# Variante B: so, wie die Kopie ist
$VITE build --outDir "$M/dist-B-dynamisch" --emptyOutDir --logLevel warn

# Variante A: dieselbe Kopie, aber der Baustein fest importiert
cp src/main.js "$M/main.dynamisch.js.bak"
python3 - "$K/src/main.js" <<'EOF'
import sys
p = sys.argv[1]
s = open(p, encoding="utf8").read()
alt = 'const PLAN_LADEN = () => import("./planblatt-probe.js");'
neu = 'import * as planProbe from "./planblatt-probe.js";\nconst PLAN_LADEN = async () => planProbe;'
assert alt in s
open(p, "w", encoding="utf8").write(s.replace(alt, neu))
EOF
$VITE build --outDir "$M/dist-A-statisch" --emptyOutDir --logLevel warn || true
cp "$M/main.dynamisch.js.bak" src/main.js
rm "$M/main.dynamisch.js.bak"

# Bausteine einzeln
ES="$K/node_modules/.bin/esbuild"
mkdir -p "$M/bausteine"
$ES "$K/node_modules/roughjs/bundled/rough.esm.js" --bundle --minify --format=esm --outfile="$M/bausteine/rough.min.js" --log-level=warning
$ES "$K/src/planblatt-probe.js" --bundle --minify --format=esm --external:roughjs --external:./plandaten.js --external:*.css --external:@fontsource-variable/caveat --outfile="$M/bausteine/zeichnen-prototyp.min.js" --log-level=warning
$ES "$K/src/plandaten.js" --bundle --minify --format=esm --external:polygon-clipping --external:proj4 --external:./messen.js --external:./bilanz.js --external:./typen.js --external:./gaerten.js --outfile="$M/bausteine/plandaten.min.js" --log-level=warning
for f in "$M"/bausteine/*.js "$K"/node_modules/@fontsource-variable/caveat/files/*.woff2; do
  node -e 'const fs=require("fs"),z=require("zlib");const b=fs.readFileSync(process.argv[1]);console.log(process.argv[1].split("/").pop().padEnd(44),String(b.length).padStart(7),"B roh",String(z.gzipSync(b,{level:9}).length).padStart(7),"B gzip",String(z.brotliCompressSync(b).length).padStart(7),"B brotli")' "$f"
done

node "$M/groessen.mjs" "$M/dist-0-basis" "$M/dist-A-statisch" "$M/dist-B-dynamisch"
