// =========================================================================
// Stichprobe für den Bauplan Schritt 3: Rechenzeit und Größe des Blatts aus
// dem Entwurf „zeichnen“ (ohne Browser, Node) – nachgemessen.
// -------------------------------------------------------------------------
// Der Entwurf nennt (Node, Blatt 1000 px): Beispielgarten Skizze 36 ms /
// Sauber 9 ms; groß (300 Objekte) 198 / 65 ms, SVG Skizze 1032 KB, Sauber
// 458 KB. Hier: Median aus 5 Läufen nach 2 Aufwärmläufen, dieselben
// erfundenen Gärten (zeichnen/beispielgaerten.mjs). Dazu wie viele Etiketten
// gesetzt bzw. weggelassen wurden.
// Aufruf (im Ordner bauplan/): node werkzeuge/rechenzeit-blatt.mjs
// =========================================================================
import { writeFileSync } from "node:fs";
import os from "node:os";

const pb = await import(new URL("../../zeichnen/planblatt.js", import.meta.url).href);
const bsp = await import(new URL("../../zeichnen/beispielgaerten.mjs", import.meta.url).href);

const gaerten = [
  ["Beispielgarten", bsp.beispielGarten()],
  ["mittel (60 Objekte)", bsp.mittlererGarten()],
  ["groß (300 Objekte)", bsp.grosserGarten(false)],
  ["groß mit Rest-Rasen", bsp.grosserGarten(true)],
];
const median = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];

const zeilen = [
  "Rechenzeit erstellePlan (Entwurf zeichnen), Node " + process.version + ", " + os.cpus()[0].model + ", Last " + os.loadavg().map((l) => l.toFixed(1)).join("/") + " – " + new Date().toISOString(),
  "",
];
for (const breite of [1000, 390]) {
  zeilen.push(`Blatt ${breite} px breit:`);
  for (const [name, g] of gaerten) {
    const teile = [];
    for (const stil of ["skizze", "sauber"]) {
      let plan;
      for (let i = 0; i < 2; i++) plan = pb.erstellePlan(g, { stil, breite });
      const zeiten = [];
      for (let i = 0; i < 5; i++) {
        const t0 = performance.now();
        plan = pb.erstellePlan(g, { stil, breite });
        zeiten.push(performance.now() - t0);
      }
      teile.push(`${stil} ${median(zeiten).toFixed(0)} ms, ${(plan.svg.length / 1024).toFixed(0)} KB, Etiketten ${plan.etiketten.gesetzt.length} gesetzt / ${plan.etiketten.weggelassen.length} weg`);
    }
    zeilen.push(`  ${name.padEnd(22)} ${teile.join(" | ")}`);
  }
  zeilen.push("");
}
const text = zeilen.join("\n") + "\n";
writeFileSync(new URL("../messungen/rechenzeit-blatt.txt", import.meta.url), text);
process.stdout.write(text);
