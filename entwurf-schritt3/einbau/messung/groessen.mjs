// =========================================================================
// Misst die Dateien eines Builds (dist-Ordner): Bytes, gzip (Stufe 9) und
// Brotli (Stufe 11) – und ordnet sie: Was lädt die App beim Start (laut
// index.html), was kommt erst später (andere JS/CSS-Dateien, Schriften)?
// Aufruf: node messung/groessen.mjs <dist-Ordner> [<dist-Ordner> …]
// Ausgabe: Tabelle auf der Konsole und JSON (eine Zeile je Ordner) am Ende.
// =========================================================================
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const kb = (n) => (n / 1024).toFixed(1).padStart(8) + " KB";

function messeOrdner(ordner) {
  const dateien = [];
  const lauf = (d) => {
    for (const name of fs.readdirSync(d)) {
      const p = path.join(d, name);
      if (fs.statSync(p).isDirectory()) lauf(p);
      else dateien.push(p);
    }
  };
  lauf(path.join(ordner, "assets"));
  const index = fs.readFileSync(path.join(ordner, "index.html"), "utf8");
  // Was index.html beim Start lädt: <script src>, <link href> (CSS, modulepreload)
  const start = new Set([...index.matchAll(/(?:src|href)="[^"]*\/(assets\/[^"]+)"/g)].map((m) => m[1]));
  const zeilen = [{ datei: "index.html", ...groesse(path.join(ordner, "index.html")), start: true }];
  for (const p of dateien) {
    const rel = path.relative(ordner, p);
    if (!/\.(js|css|woff2)$/.test(rel)) continue;
    zeilen.push({ datei: rel, ...groesse(p), start: start.has(rel) });
  }
  return zeilen;
}

function groesse(p) {
  const inhalt = fs.readFileSync(p);
  return {
    bytes: inhalt.length,
    gzip: zlib.gzipSync(inhalt, { level: 9 }).length,
    brotli: zlib.brotliCompressSync(inhalt, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 } }).length,
  };
}

const alle = {};
for (const ordner of process.argv.slice(2)) {
  const zeilen = messeOrdner(ordner);
  alle[path.basename(ordner)] = zeilen;
  console.log(`\n=== ${path.basename(ordner)}`);
  console.log("Datei".padEnd(62) + "     roh       gzip     brotli  beim Start?");
  for (const z of zeilen.sort((a, b) => a.datei.localeCompare(b.datei))) {
    console.log(z.datei.padEnd(62) + kb(z.bytes) + kb(z.gzip) + kb(z.brotli) + (z.start ? "  ja" : "  später"));
  }
  const summe = (filter) => zeilen.filter(filter).reduce((s, z) => ({ bytes: s.bytes + z.bytes, gzip: s.gzip + z.gzip, brotli: s.brotli + z.brotli }), { bytes: 0, gzip: 0, brotli: 0 });
  const s1 = summe((z) => z.start);
  const s2 = summe((z) => !z.start && /\.(js|css)$/.test(z.datei));
  console.log("Summe beim Start (index.html + JS + CSS)".padEnd(62) + kb(s1.bytes) + kb(s1.gzip) + kb(s1.brotli));
  console.log("Summe JS/CSS, die erst später geladen werden".padEnd(62) + kb(s2.bytes) + kb(s2.gzip) + kb(s2.brotli));
}
console.log("\nJSON " + JSON.stringify(alle));
