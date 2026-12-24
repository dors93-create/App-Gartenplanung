#!/usr/bin/env bash
# =========================================================================
# Bauplan Schritt 3 – Nachprüfung Fund 8: Was wird aus Paketen, die mit
# „npm install --no-save“ geholt wurden, nach einem „npm ci“?
# -------------------------------------------------------------------------
# Kleines Probe-Projekt in einem Wegwerf-Ordner (wird am Ende gelöscht),
# ohne Netz (--offline, aus dem npm-Zwischenspeicher bzw. aus den
# Paket-Dateien, die der Entwurf bedienung schon geholt hat). Schritte:
#   1. leeres Projekt mit package.json und Lock (keine Abhängigkeiten)
#   2. npm install --no-save roughjs + caveat  → sind sie da? Lock gleich?
#   3. npm ci                                   → sind sie noch da?
#   4. Was meldet Node, wenn ein Baustein roughjs importiert, es aber fehlt?
# Aufruf: bash p8-npm-ci.sh → ../messungen/p8-npm-ci.txt
# =========================================================================
set -u
HIER="$(cd "$(dirname "$0")" && pwd)"
PAKETE="$HIER/../../bedienung/pakete"
AUS="$HIER/../messungen/p8-npm-ci.txt"
TMP="$HIER/tmp-npm-probe"
rm -rf "$TMP"; mkdir -p "$TMP"; cd "$TMP" || exit 1
{
  echo "npm $(npm --version), node $(node --version) – $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  printf '{ "name": "probe", "version": "1.0.0", "private": true, "type": "module" }\n' > package.json
  npm install --offline --package-lock-only --no-audit --no-fund >/dev/null 2>&1
  vorher="$(md5sum package.json package-lock.json | cut -c1-12 | tr '\n' ' ')"
  echo "1. leeres Projekt: md5 package.json/Lock = $vorher"
  npm install --offline --no-save --no-audit --no-fund "$PAKETE/roughjs-4.6.6.tgz" "$PAKETE/fontsource-variable-caveat-5.3.1.tgz" >/dev/null 2>&1
  echo "   npm install --no-save: Ende $?"
  nachher="$(md5sum package.json package-lock.json | cut -c1-12 | tr '\n' ' ')"
  da() { [ -d "node_modules/$1" ] && echo "da" || echo "FEHLT"; }
  echo "2. danach: roughjs $(da roughjs), caveat $(da @fontsource-variable/caveat); md5 = $nachher ($( [ "$vorher" = "$nachher" ] && echo unverändert || echo GEÄNDERT))"
  npm ci --offline --no-audit --no-fund >/dev/null 2>&1
  echo "3. nach npm ci (Ende $?): roughjs $(da roughjs), caveat $(da @fontsource-variable/caveat)"
  printf 'import rough from "roughjs";\nconsole.log(typeof rough);\n' > baustein.mjs
  echo "4. Node ohne roughjs:"
  node baustein.mjs 2>&1 | grep -m1 -E "Error|Cannot" | sed 's#'"$TMP"'#…#g; s/^/   /'
} > "$AUS" 2>&1
cd "$HIER" && rm -rf "$TMP"
cat "$AUS"
