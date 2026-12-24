#!/bin/bash
# Startet Vite (eigene Konfiguration) für WURZEL auf PORT, führt
# tests/planansicht.test.cjs nur mit A16 aus und beendet den Server wieder.
# Aufruf: bash a16-lauf.sh <Wurzel> <Port> <Name>
set -u
WURZEL="$1"; PORT="$2"; NAME="$3"
HIER="$(cd "$(dirname "$0")" && pwd)"
IST="/tmp/claude-0/s/097523609901/scratchpad/ist3"
mkdir -p "$HIER/a16-$NAME"
WURZEL="$WURZEL" CACHE="$HIER/vite-cache-$NAME" "$IST/node_modules/.bin/vite" --config "$HIER/vite-pruef.config.mjs" --port "$PORT" --strictPort > "$HIER/a16-$NAME/vite.log" 2>&1 &
VPID=$!
for i in $(seq 1 60); do curl -s -o /dev/null "http://127.0.0.1:$PORT/tests/planansicht-seite.html" && break; sleep 0.5; done
cd "$WURZEL"
START=$(date +%s)
PLAN_AUSGABE="$HIER/a16-$NAME" timeout 1500 node tests/planansicht.test.cjs "http://127.0.0.1:$PORT/" A16 > "$HIER/a16-$NAME/ergebnis.txt" 2>&1
echo "Exit $? nach $(( $(date +%s) - START )) s" >> "$HIER/a16-$NAME/ergebnis.txt"
kill $VPID 2>/dev/null; wait $VPID 2>/dev/null
grep -E "A16|ERGEBNIS|Exit" "$HIER/a16-$NAME/ergebnis.txt" | cut -c1-260
