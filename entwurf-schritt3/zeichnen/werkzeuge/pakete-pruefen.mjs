// =========================================================================
// Bibliothek und Schrift: Lizenz, Fassung und Größe – und was die
// Vorschau-Seite (gebaut mit Vite wie die App) davon nachlädt
// Aufruf (im Ordner zeichnen, nach dem Bauen der Vorschau):
//   node werkzeuge/pakete-pruefen.mjs
// Ergebnis: messungen/pakete.txt
// =========================================================================
import fs from "fs";
import path from "path";
import zlib from "zlib";

const ORDNER = new URL("..", import.meta.url).pathname;
const kb = (n) => (n / 1024).toFixed(1) + " KB";
const gz = (puffer) => zlib.gzipSync(puffer, { level: 9 }).length;
const zeilen = [];
const aus = (t) => { console.log(t); zeilen.push(t); };
const paket = (name) => JSON.parse(fs.readFileSync(path.join(ORDNER, "node_modules", name, "package.json"), "utf8"));
const lizenzKopf = (name) => fs.readFileSync(path.join(ORDNER, "node_modules", name, "LICENSE"), "utf8").split("\n").filter(Boolean).slice(0, 3).join(" / ");

aus(`Pakete für das Planblatt – Stand ${new Date().toISOString()}`);
aus("");
const rough = paket("roughjs");
const esm = fs.readFileSync(path.join(ORDNER, "node_modules/roughjs/bundled/rough.esm.js"));
aus(`rough.js ${rough.version} – Lizenz ${rough.license} (${lizenzKopf("roughjs")})`);
aus(`  bundled/rough.esm.js (das nimmt Vite, Abhängigkeiten schon eingebaut): ${kb(esm.length)}, gzip ${kb(gz(esm))}`);
aus(`  Lizenzhinweis in der Datei selbst: ${/copyright|license/i.test(esm.toString().slice(0, 400)) ? "ja" : "nein – Hinweis muss die App selbst mitliefern (MIT verlangt den Copyright-Vermerk)"}`);
aus("");
const caveat = paket("@fontsource-variable/caveat");
aus(`Caveat (Handschrift) als @fontsource-variable/caveat ${caveat.version} – Lizenz ${caveat.license} (${lizenzKopf("@fontsource-variable/caveat")})`);
const dateien = fs.readdirSync(path.join(ORDNER, "node_modules/@fontsource-variable/caveat/files"));
for (const d of dateien) aus(`  ${d.padEnd(44)} ${kb(fs.statSync(path.join(ORDNER, "node_modules/@fontsource-variable/caveat/files", d)).size).padStart(9)}`);
aus("  Der Browser lädt nur die Teile, deren Zeichen auf dem Blatt vorkommen (unicode-range):");
aus("  für deutsche Texte nur „latin“; „latin-ext“ erst bei Zeichen wie Œ, Š; kyrillisch nie.");
aus("");
aus("Gebaute Vorschau (vorschau/dist, Vite 5 wie die App):");
const assets = path.join(ORDNER, "vorschau/dist/assets");
const liste = fs.readdirSync(assets).map((d) => ({ d, puffer: fs.readFileSync(path.join(assets, d)) }));
for (const { d, puffer } of liste.filter((x) => /\.(js|css)$/.test(x.d))) {
  const rolle = d.startsWith("index") ? "Startseite (sofort)" : "nachgeladen bei „Plan ansehen“";
  aus(`  ${d.padEnd(34)} ${kb(puffer.length).padStart(9)}  gzip ${kb(gz(puffer)).padStart(8)}   ${rolle}`);
}
const nach = liste.filter((x) => /^(planblatt|planansicht)/.test(x.d));
const summe = nach.reduce((s, x) => s + x.puffer.length, 0), summeGz = nach.reduce((s, x) => s + gz(x.puffer), 0);
const caveatLatin = liste.find((x) => /^caveat-latin-wght/.test(x.d));
aus(`  Summe nachgeladen (Code + CSS): ${kb(summe)}, gzip ${kb(summeGz)}; dazu Schrift Caveat latin ${kb(caveatLatin.puffer.length)} (woff2, schon gepackt)`);
const index = liste.find((x) => /^index-.*\.js$/.test(x.d)).puffer.toString();
const planblatt = liste.find((x) => /^planblatt-.*\.js$/.test(x.d)).puffer.toString();
aus(`  rough.js steckt nur im nachgeladenen Teil: ${!index.includes("hachureAngle") && planblatt.includes("hachureAngle") ? "ja" : "NEIN"}`);
aus(`  Schriftmaße (schriftmasse.js) im nachgeladenen Teil: ${planblatt.includes("caveat400") ? "ja" : "nein"}`);
fs.writeFileSync(path.join(ORDNER, "messungen/pakete.txt"), zeilen.join("\n") + "\n");
