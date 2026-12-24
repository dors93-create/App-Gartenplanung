// =========================================================================
// Prüfung Schritt 3 – Bündelgrößen selbst gebaut und gemessen
// -------------------------------------------------------------------------
// Baut mit dem Vite der App (ist3/node_modules, Fassung 5) neu – nichts wird
// aus den alten dist-Ordnern der Entwürfe übernommen:
//   A  heutige App             (Wurzel ist3)
//   B  App + Probe-Einbau      (Wurzel einbau/kopie: einbau.diff + Probe)
//   C  Vorschau „zeichnen“     (Wurzel zeichnen/vorschau: planblatt.js mit
//                               rough.js und Schrift-Tabelle als eigenes Paket)
//   D  Näherung an den Bauplan: ein eigenes kleines Projekt in pruefung/bau/naeherung2 (werkzeuge/naeherung-anlegen.sh),
//      dessen Start die geteilten Bausteine der App lädt (typen, messen,
//      bilanz, gaerten, polygon-clipping, proj4) und das per import() ein
//      Paket aus planansicht.js + planblatt.js (zeichnen) + plandaten.js
//      (einbau) nachlädt. Dazu getrennt: die Bedienung blatt.js (bedienung)
//      und die CSS der Attrappe, mit esbuild verkleinert – als Schätzung für
//      planansicht.js/.css (~600 + ~220 Zeilen laut Bauplan).
// Ausgabe und Vite-Cache liegen in pruefung/bau – keine Datei außerhalb von
// pruefung/ wird geschrieben.
// gzip Stufe 9 wie in den Entwürfen.
// Aufruf: node werkzeuge/bau-groessen.mjs  → messungen/bau-groessen.txt
// =========================================================================
import { readFileSync, readdirSync, writeFileSync, mkdirSync, rmSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HIER = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const E = path.join(HIER, "..");
const IST3 = path.join(E, "..");
const { build } = await import(path.join(IST3, "node_modules/vite/dist/node/index.js"));
const esbuild = await import(path.join(IST3, "node_modules/esbuild/lib/main.js"));

const BAU = path.join(HIER, "bau");
mkdirSync(BAU, { recursive: true });
const kb = (n) => (n / 1024).toFixed(1) + " KB";
const gz = (buf) => gzipSync(buf, { level: 9 }).length;

async function baue(name, root, extra = {}) {
  const outDir = path.join(BAU, "dist-" + name);
  rmSync(outDir, { recursive: true, force: true });
  await build({
    configFile: false,
    root,
    base: "/",
    logLevel: "silent",
    cacheDir: path.join(BAU, "cache-" + name),
    build: { outDir, emptyOutDir: true, reportCompressedSize: false },
    ...extra,
  });
  return outDir;
}

// Start = index.html + was es per src/href aus assets/ lädt (JS, CSS);
// „später“ = alle übrigen JS/CSS; Schriften getrennt.
function messe(ordner) {
  const index = readFileSync(path.join(ordner, "index.html"));
  const start = new Set([...index.toString().matchAll(/(?:src|href)="[^"]*?(assets\/[^"]+)"/g)].map((m) => m[1]));
  const assets = readdirSync(path.join(ordner, "assets")).map((d) => "assets/" + d);
  const datei = (d) => readFileSync(path.join(ordner, d));
  let beimStart = gz(index);
  const startListe = [];
  for (const d of start) {
    if (!/\.(js|css)$/.test(d)) continue;
    beimStart += gz(datei(d));
    startListe.push([d, datei(d).length, gz(datei(d))]);
  }
  const spaeter = assets.filter((d) => !start.has(d) && /\.(js|css)$/.test(d)).map((d) => [d, datei(d).length, gz(datei(d))]);
  const schriften = assets.filter((d) => /\.woff2$/.test(d)).map((d) => [d, statSync(path.join(ordner, d)).size]);
  return { beimStart, startListe, spaeter, schriften };
}

const zeilen = [`Bündelgrößen, selbst gebaut (Vite aus ist3/node_modules), gzip Stufe 9 – ${new Date().toISOString()}`, ""];
const ausgabe = (titel, m) => {
  zeilen.push(titel);
  zeilen.push(`  beim Start (index.html + JS + CSS): ${kb(m.beimStart)} gzip`);
  for (const [d, roh, g] of m.startListe) zeilen.push(`    Start:  ${d.padEnd(46)} ${kb(roh).padStart(10)} roh  ${kb(g).padStart(9)} gzip`);
  for (const [d, roh, g] of m.spaeter) zeilen.push(`    später: ${d.padEnd(46)} ${kb(roh).padStart(10)} roh  ${kb(g).padStart(9)} gzip`);
  const cav = m.schriften.filter(([d]) => /caveat/.test(d));
  for (const [d, roh] of cav) zeilen.push(`    Schrift: ${d.padEnd(45)} ${kb(roh).padStart(10)}`);
  zeilen.push("");
};

const A = messe(await baue("A-heute", IST3));
ausgabe("A  heutige App (ist3)", A);
const B = messe(await baue("B-probe-einbau", path.join(E, "einbau/kopie")));
ausgabe("B  App + Probe-Einbau (einbau/kopie)", B);
const C = messe(await baue("C-vorschau-zeichnen", path.join(E, "zeichnen/vorschau")));
ausgabe("C  Vorschau „zeichnen“ (zeichnen/vorschau)", C);

// D: eigenes kleines Projekt (angelegt von werkzeuge/naeherung-anlegen.sh)
const D = messe(await baue("D-naeherung", path.join(BAU, "naeherung2")));
ausgabe("D  Näherung: Start mit geteilten Bausteinen, nachgeladen planansicht+planblatt (zeichnen) + plandaten (einbau)", D);

// Bedienung und CSS der Attrappe, verkleinert
const blatt = readFileSync(path.join(E, "bedienung/quelle/blatt.js"), "utf8");
const blattMin = (await esbuild.transform(blatt, { minify: true, loader: "js" })).code;
const attrappe = readFileSync(path.join(E, "bedienung/quelle/attrappe.html"), "utf8");
const css = [...attrappe.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join("\n").replace("/*SCHRIFTEN*/", "");
const cssMin = (await esbuild.transform(css, { minify: true, loader: "css" })).code;
zeilen.push("Bedienung der Attrappe (bedienung/quelle), mit esbuild verkleinert – Schätzung für planansicht.js/.css:");
zeilen.push(`  blatt.js (${blatt.split("\n").length} Zeilen, mit Nachbau der App): ${kb(blattMin.length)} roh, ${kb(gz(Buffer.from(blattMin)))} gzip`);
zeilen.push(`  CSS der Attrappe (${css.split("\n").length} Zeilen, mit Nachbau der App): ${kb(cssMin.length)} roh, ${kb(gz(Buffer.from(cssMin)))} gzip`);
const dSpaeter = D.spaeter.reduce((s, [, , g]) => s + g, 0);
const summe = dSpaeter + gz(Buffer.from(blattMin)) + gz(Buffer.from(cssMin));
zeilen.push("");
zeilen.push(`Summe nachgeladen (D später + blatt.js + CSS), ohne Schrift: ${kb(summe)} gzip   (Bauplan: Schätzung 37–40 KB, Sollwert ≤ 45 KB)`);
zeilen.push(`Mehr beim Start B gegen A: ${kb(B.beimStart - A.beimStart)} (Bauplan: 1,6 KB; Sollwert ≤ 2 KB)`);
const text = zeilen.join("\n") + "\n";
writeFileSync(path.join(HIER, "messungen/bau-groessen.txt"), text);
process.stdout.write(text);
