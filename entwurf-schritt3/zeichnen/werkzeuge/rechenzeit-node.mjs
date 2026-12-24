// =========================================================================
// Rechenzeit des Planblatts ohne Browser (Node) – klein, mittel, groß
// -------------------------------------------------------------------------
// Je Garten und Stil: 2 Durchgänge zum Aufwärmen, dann 7 gemessene; es
// zählen Mittelwert (Median) und längster. Dazu die Größe des SVG-Texts und
// wie viele Etiketten Platz fanden.
// Aufruf (im Ordner zeichnen): node werkzeuge/rechenzeit-node.mjs
// Ergebnis: messungen/rechenzeit-node.txt
// =========================================================================
import fs from "fs";
import os from "os";
import { erstellePlan } from "../planblatt.js";
import { beispielGarten, beispielUmgebung, kleinerGarten, mittlererGarten, grosserGarten } from "../beispielgaerten.mjs";

const GAERTEN = [
  ["Beispielgarten (11 Objekte, 790 m²)", () => beispielGarten(), beispielUmgebung()],
  ["klein (12 m × 25 m, 12 Objekte)", kleinerGarten],
  ["mittel (30 m × 40 m, 60 Objekte)", mittlererGarten],
  ["groß (95 m × 95 m, 300 Objekte)", () => grosserGarten(false)],
  ["groß mit Rest-Rasen (300 Objekte)", () => grosserGarten(true)],
];
const median = (w) => { const s = [...w].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const zeilen = [];
const aus = (t) => { console.log(t); zeilen.push(t); };
aus(`Rechenzeit Planblatt (Entwurf) ohne Browser – Node ${process.version}, ${os.cpus()[0].model}, ${os.cpus().length} Kerne`);
aus(`Stand: ${new Date().toISOString()}  ·  Blattbreite 1000 px  ·  2 Aufwärm-, 7 Messdurchgänge`);
aus("");
aus("Garten                                   Stil     Median   längster   SVG      Etiketten");
for (const [name, erzeuge, umgebung] of GAERTEN) {
  const garten = erzeuge();
  for (const stil of ["skizze", "sauber"]) {
    const zeiten = [];
    let plan;
    for (let i = 0; i < 9; i++) {
      const t0 = performance.now();
      plan = erstellePlan(garten, { stil, breite: 1000, umgebung });
      if (i >= 2) zeiten.push(performance.now() - t0);
    }
    const et = plan.etiketten;
    aus(`${name.padEnd(40)} ${stil.padEnd(8)} ${median(zeiten).toFixed(0).padStart(5)} ms ${Math.max(...zeiten).toFixed(0).padStart(6)} ms ${(plan.svg.length / 1024).toFixed(0).padStart(6)} KB   ${et.gesetzt.length} von ${et.gesetzt.length + et.weggelassen.length}`);
  }
}
fs.writeFileSync(new URL("../messungen/rechenzeit-node.txt", import.meta.url), zeilen.join("\n") + "\n");
