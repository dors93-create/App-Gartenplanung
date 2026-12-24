// =========================================================================
// Stichprobe für den Bauplan Schritt 3: Wie groß sind die Pakete wirklich?
// -------------------------------------------------------------------------
// Rechnet die gzip-Größen (Stufe 9, wie im Entwurf „einbau“) aus den schon
// gebauten Ordnern der Entwürfe nach – nichts wird neu gebaut:
//   einbau/messung/dist-0-basis      heutige App (Stand 2d71b6e)
//   einbau/messung/dist-B-dynamisch  App mit Probe-Einbau, Plan per import()
//   zeichnen/vorschau/dist           Vorschau des Entwurfs „zeichnen“ (dort
//                                    steckt das spätere planblatt.js samt
//                                    rough.js und Schrift-Tabelle)
// „Beim Start“ = index.html und was es per src/href lädt; „später“ = die
// übrigen JS/CSS-Dateien (erst beim ersten „Plan ansehen“).
// Aufruf (im Ordner bauplan/): node werkzeuge/groessen.mjs
// =========================================================================
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import path from "node:path";

const BAUPLAN = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const ENTWUERFE = path.join(BAUPLAN, "..");
const kb = (n) => (n / 1024).toFixed(1) + " KB";
const gz = (p) => gzipSync(readFileSync(p), { level: 9 }).length;

function messe(ordner) {
  const index = readFileSync(path.join(ordner, "index.html"), "utf8");
  const start = new Set([...index.matchAll(/(?:src|href)="[^"]*\/(assets\/[^"]+)"/g)].map((m) => m[1]));
  const assets = readdirSync(path.join(ordner, "assets")).map((d) => "assets/" + d);
  const summe = (liste) => liste.reduce((s, d) => s + gz(path.join(ordner, d)), 0);
  const beimStart = summe([...start]) + gz(path.join(ordner, "index.html"));
  const spaeter = assets.filter((d) => !start.has(d) && /\.(js|css)$/.test(d));
  const schriften = assets.filter((d) => /caveat-latin-wght/.test(d));
  return {
    beimStart, spaeter: spaeter.map((d) => [d, gz(path.join(ordner, d)), readFileSync(path.join(ordner, d)).length]),
    caveatLatin: schriften.map((d) => [d, readFileSync(path.join(ordner, d)).length]),
  };
}

const zeilen = ["Paketgrößen (gzip Stufe 9), nachgerechnet – " + new Date().toISOString(), ""];
const ordner = [
  ["heutige App (dist-0-basis)", path.join(ENTWUERFE, "einbau", "messung", "dist-0-basis")],
  ["App + Probe-Einbau, dynamisch (dist-B-dynamisch)", path.join(ENTWUERFE, "einbau", "messung", "dist-B-dynamisch")],
  ["Vorschau Entwurf „zeichnen“ (vorschau/dist)", path.join(ENTWUERFE, "zeichnen", "vorschau", "dist")],
];
const werte = {};
for (const [name, o] of ordner) {
  const m = messe(o);
  werte[name] = m;
  zeilen.push(name + ":");
  zeilen.push(`  beim Start: ${kb(m.beimStart)}`);
  for (const [d, g, roh] of m.spaeter) zeilen.push(`  später: ${d}  ${kb(roh)} roh, ${kb(g)} gzip`);
  for (const [d, roh] of m.caveatLatin) zeilen.push(`  Schrift: ${d}  ${kb(roh)}`);
  zeilen.push("");
}
const a = werte["heutige App (dist-0-basis)"].beimStart, b = werte["App + Probe-Einbau, dynamisch (dist-B-dynamisch)"].beimStart;
zeilen.push(`Mehr beim Start durch den dynamischen Einbau: ${kb(b - a)} (${((100 * (b - a)) / a).toFixed(1)} %)`);
const text = zeilen.join("\n") + "\n";
writeFileSync(path.join(BAUPLAN, "messungen", "groessen.txt"), text);
process.stdout.write(text);
