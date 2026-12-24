#!/usr/bin/env bash
# =========================================================================
# Stichprobe für den Bauplan Schritt 3: Laufen die Einheitstests der
# Entwürfe wirklich so durch, wie die Entwürfe sagen?
#   - Entwurf „zeichnen“: planblatt.test.mjs (behauptet: 56 von 56)
#   - Entwurf „einbau“:   tests/plandaten.test.mjs in der Kopie (25 von 25)
#   - Dazu der vorhandene Test vorschlaege.test.mjs in ist3 (Prüfung, welche
#     Funktionen messen.js anbietet – wichtig für die Frage „nachUtm
#     exportieren?“)
# Die Tests lesen nur; geschrieben wird nur das Ergebnis hier im Ordner
# messungen/.
# Aufruf: bash werkzeuge/tests-der-entwuerfe.sh   (im Ordner bauplan/)
# =========================================================================
set -u
hier="$(cd "$(dirname "$0")/.." && pwd)"
entwuerfe="$(cd "$hier/.." && pwd)"
ist3="$(cd "$entwuerfe/.." && pwd)"
aus="$hier/messungen/tests-der-entwuerfe.txt"

{
  echo "Stichprobe Einheitstests der Entwürfe – $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "Node $(node --version)"
  echo
  echo "== Entwurf zeichnen: planblatt.test.mjs =="
  node "$entwuerfe/zeichnen/planblatt.test.mjs" | grep -E "^(FEHLER|ERGEBNIS)|von .* bestanden" | tail -5
  echo
  echo "== Entwurf einbau: plandaten.test.mjs (Kopie) =="
  node "$entwuerfe/einbau/kopie/tests/plandaten.test.mjs" | grep -E "^(FEHLER|ERGEBNIS)|von .* bestanden|ms" | tail -8
  echo
  echo "== ist3: vorschlaege.test.mjs (unverändert) =="
  node "$ist3/tests/vorschlaege.test.mjs" | grep -E "^(FEHLER|ERGEBNIS)|von .* bestanden|messen.js bietet" | tail -4
} > "$aus" 2>&1
cat "$aus"
