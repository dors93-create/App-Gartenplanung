// =========================================================================
// Prüfung: die kleine UTM-Umrechnung der Vorschau (quelle/zeichnen.js,
// nachUtm) gegen proj4 – so rechnet die App (src/messen.js).
// Verglichen werden alle Punkte der Beispielgärten und ein Raster über
// NRW (5,8° bis 9,5° Ost, 50,3° bis 52,6° Nord, alle 0,05°).
// Aufruf: node pruefe-utm.mjs
// =========================================================================
import { readFileSync, writeFileSync } from "node:fs";
import proj4 from "proj4";
const HIER = new URL("..", import.meta.url).pathname;
const quelle = readFileSync(HIER + "quelle/zeichnen.js", "utf8");
const block = quelle.match(/const nachUtm = \(\(\) => \{[\s\S]*?\n\}\)\(\);/);
if (!block) throw new Error("nachUtm nicht gefunden");
const nachUtm = new Function(block[0] + "\nreturn nachUtm;")();
proj4.defs("EPSG:25832", "+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs");
const amtlich = proj4("EPSG:4326", "EPSG:25832");

const punkte = [];
const sammle = (x) => {
  if (Array.isArray(x) && x.length === 2 && typeof x[0] === "number" && Math.abs(x[0]) <= 180 && Math.abs(x[1]) <= 90) punkte.push(x);
  else if (Array.isArray(x)) x.forEach(sammle);
  else if (x && typeof x === "object") Object.values(x).forEach(sammle);
};
const daten = JSON.parse(readFileSync(HIER + "messungen/beispielgaerten.json", "utf8"));
for (const d of daten) { sammle(d.garten.objekte); sammle(d.zusatz.offen); sammle(d.zusatz.nachbarhaeuser); }
const anzahlGaerten = punkte.length;
for (let lng = 5.8; lng <= 9.5001; lng += 0.05) for (let lat = 50.3; lat <= 52.6001; lat += 0.05) punkte.push([lng, lat]);

const abweichung = (p) => { const a = nachUtm(p), b = amtlich.forward(p); return Math.hypot(a[0] - b[0], a[1] - b[1]); };
const gaerten = punkte.slice(0, anzahlGaerten).map(abweichung), nrw = punkte.slice(anzahlGaerten).map(abweichung);
// Wirkt sich das auf Maße aus? Seitenlänge 22 m im Beispielgarten
const g = daten.find((d) => d.garten.id === "g-beispiel").garten;
const haus = g.objekte[0].coords;
const lang = (f) => Math.hypot(f(haus[1])[0] - f(haus[0])[0], f(haus[1])[1] - f(haus[0])[1]);
const text = [
  `UTM-Umrechnung der Vorschau gegen proj4 – ${new Date().toISOString()}`,
  `Punkte der Beispielgärten: ${gaerten.length}, größte Abweichung ${(Math.max(...gaerten) * 1000).toFixed(3)} mm`,
  `Raster über NRW: ${nrw.length} Punkte, größte Abweichung ${(Math.max(...nrw) * 1000).toFixed(3)} mm, Mittel ${(nrw.reduce((s, x) => s + x, 0) / nrw.length * 1000).toFixed(3)} mm`,
  `Südseite des Hauses im Beispielgarten: Vorschau ${lang(nachUtm).toFixed(4)} m, proj4 ${lang((p) => amtlich.forward(p)).toFixed(4)} m`,
];
// Gitternord (UTM, so ist der Plan gezeichnet) gegen geografisch Nord (so
// zeigt die Karte im Editor): Winkel eines kleinen Schritts nach Norden
const nordAbweichung = ([lng, lat]) => {
  const a = amtlich.forward([lng, lat]), b = amtlich.forward([lng, lat + 0.001]);
  return (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI;
};
for (const [name, punkt] of [["Aachen (6,08° O)", [6.08, 50.78]], ["Beispielgärten (8,3° O)", [8.3, 51.86]], ["Höxter (9,38° O)", [9.38, 51.77]]]) {
  text.push(`Gitternord gegen geografisch Nord, ${name}: ${nordAbweichung(punkt).toFixed(2).replace(".", ",")}°`);
}
writeFileSync(HIER + "messungen/utm-vergleich.txt", text.join("\n") + "\n");
console.log(text.join("\n"));
