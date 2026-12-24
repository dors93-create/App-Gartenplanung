// Prüfung D (Rechnen): Ist die Umrechnung UTM -> Grad in plandaten.js
// (über messen.js: umrechner.inverse) bitgleich mit der des Editors
// (grundstueck.js: proj4("EPSG:25832", "EPSG:4326", p))?
// Nur lesen, nichts ändern. Aufruf: node p0-umrechnung.mjs
import proj4 from "proj4";
const messen = await import(new URL("../../src/messen.js", import.meta.url).href);
proj4.defs("EPSG:25832", "+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs");
let gleich = 0, anders = 0, maxAbw = 0;
let a = 12345;
const zz = () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296);
for (let i = 0; i < 200000; i++) {
  const p = [280000 + zz() * 240000, 5580000 + zz() * 240000];
  const x = messen.nachLngLat(p);
  const y = proj4("EPSG:25832", "EPSG:4326", p);
  if (x[0] === y[0] && x[1] === y[1]) gleich++;
  else { anders++; maxAbw = Math.max(maxAbw, Math.abs(x[0] - y[0]), Math.abs(x[1] - y[1])); }
}
console.log(`200000 Punkte in NRW: bitgleich ${gleich}, verschieden ${anders}, größte Abweichung ${maxAbw} Grad`);
