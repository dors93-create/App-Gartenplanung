#!/bin/bash
# Legt pruefung/bau/naeherung2 an: ein kleines Vite-Projekt, in dem die
# Bausteine des Bauplans so beieinander liegen wie später in src/ – damit
# geteilte Module (typen, messen, bilanz, gaerten, proj4, polygon-clipping)
# nur einmal im Bündel stehen. Kopien: ist3/src (typen, messen, bilanz,
# gaerten), einbau/kopie/src/plandaten.js, zeichnen/planblatt.js,
# planansicht.js, schriftmasse.js (Importpfade ../../src/ → ./).
# node_modules = Verweise auf ist3/node_modules und zeichnen/node_modules.
P=/tmp/claude-0/s/097523609901/scratchpad/ist3/entwurf-schritt3/pruefung; E=$P/..; I=$E/..
N=$P/bau/naeherung2; rm -rf $N; mkdir -p $N/src $N/node_modules/@fontsource-variable
for f in typen.js messen.js bilanz.js gaerten.js; do cp $I/src/$f $N/src/; done
cp $E/einbau/kopie/src/plandaten.js $N/src/
cp $E/zeichnen/planblatt.js $E/zeichnen/planansicht.js $E/zeichnen/schriftmasse.js $N/src/
sed -i 's#"\.\./\.\./src/#"./#g' $N/src/planblatt.js $N/src/planansicht.js
for d in $I/node_modules/*; do b=$(basename $d); [ "$b" = "@fontsource-variable" ] && continue; ln -s $d $N/node_modules/$b; done
ln -s $I/node_modules/@fontsource-variable/geist $N/node_modules/@fontsource-variable/geist
for d in roughjs hachure-fill path-data-parser points-on-curve points-on-path; do ln -s $E/zeichnen/node_modules/$d $N/node_modules/$d; done
ln -s $E/zeichnen/node_modules/@fontsource-variable/caveat $N/node_modules/@fontsource-variable/caveat
printf '%s\n' '<!doctype html><html><head><meta charset="utf-8"></head><body><script type="module" src="./src/start.js"></script></body></html>' > $N/index.html
printf '%s\n' 'import * as t from "./typen.js";' 'import * as m from "./messen.js";' 'import * as b from "./bilanz.js";' 'import * as g from "./gaerten.js";' 'window.__app = { t, m, b, g };' 'window.__plan = () => import("./plan.js");' > $N/src/start.js
printf '%s\n' 'export * from "./planansicht.js";' 'export { erstellePlan } from "./planblatt.js";' 'export { planAusGarten, objektBei } from "./plandaten.js";' > $N/src/plan.js
