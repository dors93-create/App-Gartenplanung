// =========================================================================
// Prüfung Schritt 3 – Rechenzeit ohne Browser (Node), selbst nachgemessen
// -------------------------------------------------------------------------
// Misst die beiden Rechen-Bausteine der Entwürfe:
//   planAusGarten  (Entwurf einbau, kopie/src/plandaten.js)   Garten → Plan-Daten
//   erstellePlan   (Entwurf zeichnen, planblatt.js)            Garten → SVG-Text
// an erfundenen Gärten (Generator aus zeichnen/beispielgaerten.mjs), dazu
// ein „riesiger“ Garten (200 × 200 m, 1000 Objekte, mit Rest-Rasen), den die
// Entwürfe nicht prüfen. Median aus 7 Läufen nach 2 Aufwärmläufen.
// Aufruf: node werkzeuge/rechenzeit-node.mjs   (Ergebnis: messungen/rechenzeit-node.txt)
// Liest nur; schreibt nur in den Ordner pruefung/messungen.
// =========================================================================
import { writeFileSync } from "node:fs";
import os from "node:os";

const E = new URL("../../", import.meta.url); // entwurf-schritt3/
const pd = await import(new URL("einbau/kopie/src/plandaten.js", E).href);
const pb = await import(new URL("zeichnen/planblatt.js", E).href);
const bsp = await import(new URL("zeichnen/beispielgaerten.mjs", E).href);

const median = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
function miss(f, laeufe = 7) {
  let r;
  for (let i = 0; i < 2; i++) r = f();
  const zeiten = [];
  for (let i = 0; i < laeufe; i++) {
    const t0 = performance.now();
    r = f();
    zeiten.push(performance.now() - t0);
  }
  return { ms: median(zeiten), max: Math.max(...zeiten), r };
}

const gaerten = [
  ["Beispielgarten", bsp.beispielGarten()],
  ["groß 95×95 m, 300 Obj.", bsp.grosserGarten(false)],
  ["groß + Rest-Rasen", bsp.grosserGarten(true)],
  ["riesig 200×200 m, 1000 Obj. + Rest", bsp.erzeugeGarten({ breite: 200, tiefe: 200, anzahl: 1000, startwert: 11, restRasen: true })],
];

const zeilen = [
  `Rechenzeit (eigene Messung), Node ${process.version}, ${os.cpus()[0].model}, ${os.cpus().length} Kerne, Last ${os.loadavg().map((l) => l.toFixed(1)).join("/")} – ${new Date().toISOString()}`,
  "Median aus 7 Läufen nach 2 Aufwärmläufen (in Klammern: langsamster Lauf)",
  "",
];
for (const [name, g] of gaerten) {
  const d = miss(() => pd.planAusGarten(g));
  zeilen.push(`${name} – ${g.objekte.length} Objekte`);
  zeilen.push(`  planAusGarten (einbau):        ${d.ms.toFixed(0)} ms (${d.max.toFixed(0)})`);
  for (const breite of [1000, 390]) {
    for (const stil of ["skizze", "sauber"]) {
      const m = miss(() => pb.erstellePlan(g, { stil, breite }));
      const p = m.r;
      zeilen.push(
        `  erstellePlan ${stil.padEnd(6)} ${String(breite).padStart(4)} px: ${m.ms.toFixed(0).padStart(5)} ms (${m.max.toFixed(0)}), SVG ${(p.svg.length / 1024).toFixed(0)} KB, Etiketten ${p.etiketten.gesetzt.length} gesetzt / ${p.etiketten.weggelassen.length} weg`,
      );
    }
  }
  zeilen.push("");
}
const text = zeilen.join("\n") + "\n";
writeFileSync(new URL("../messungen/rechenzeit-node.txt", import.meta.url), text);
process.stdout.write(text);
