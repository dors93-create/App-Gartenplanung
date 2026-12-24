// =========================================================================
// Stichprobe für den Bauplan Schritt 3: Wie weit weicht „Gitter-Nord“ des
// Katasters (UTM-Zone 32, EPSG:25832) vom geografischen Norden ab?
// -------------------------------------------------------------------------
// Der Plan wird aus UTM-Metern gezeichnet. Steht dort „oben“ = Gitter-Nord,
// liegt das Grundstück gegenüber der Karte im Editor (geografisch Nord oben)
// um diesen Winkel verdreht, und ein senkrechter Nordpfeil wäre um so viel
// falsch. Gemessen: Ein Punkt 100 m genau nördlich (gleiche geografische
// Länge) wird nach UTM umgerechnet; der Winkel seiner Richtung gegen die
// UTM-Nordachse ist die Abweichung (Meridiankonvergenz).
// Benutzt proj4 aus ist3/node_modules – genau die Umrechnung von messen.js.
// Aufruf (im Ordner bauplan/): node werkzeuge/nordrichtung.mjs
// =========================================================================
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";

const require = createRequire(new URL("../../../package.json", import.meta.url));
const proj4 = require("proj4");
proj4.defs("EPSG:25832", "+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs");
const nachUtm = proj4("EPSG:4326", "EPSG:25832");

// Winkel (Grad) von Gitter-Nord zu geografisch Nord an einem Punkt:
// positiv = geografisch Nord liegt im Plan rechts von „oben“ (im Uhrzeigersinn).
function abweichung([lng, lat]) {
  const [e1, n1] = nachUtm.forward([lng, lat]);
  const [e2, n2] = nachUtm.forward([lng, lat + 0.001]); // ~111 m nach Norden
  return (Math.atan2(e2 - e1, n2 - n1) * 180) / Math.PI;
}

const orte = [
  ["Aachen (Westrand NRW)", [6.0839, 50.7753]],
  ["Selfkant (westlichster Punkt NRW)", [5.8663, 51.0302]],
  ["Köln", [6.9603, 50.9375]],
  ["Coesfeld", [7.1675, 51.9459]],
  ["Münster", [7.6261, 51.9607]],
  ["Paderborn", [8.7575, 51.7189]],
  ["Höxter (Ostrand NRW)", [9.3836, 51.7735]],
];

const zeilen = [
  "Abweichung Gitter-Nord (EPSG:25832) gegen geografisch Nord – " + new Date().toISOString(),
  "positiv: geografisch Nord liegt im UTM-Plan im Uhrzeigersinn neben „oben“",
  "",
];
for (const [name, p] of orte) zeilen.push(`${name.padEnd(36)} ${abweichung(p).toFixed(2).padStart(6)}°`);

// Zum Vergleich die Näherungsformel γ = (λ − 9°) · sin φ
zeilen.push("", "Näherung (λ − 9°) · sin φ zum Vergleich:");
for (const [name, [lng, lat]] of orte) {
  const g = (lng - 9) * Math.sin((lat * Math.PI) / 180);
  zeilen.push(`${name.padEnd(36)} ${g.toFixed(2).padStart(6)}°`);
}
const text = zeilen.join("\n") + "\n";
writeFileSync(new URL("../messungen/nordrichtung.txt", import.meta.url), text);
process.stdout.write(text);
