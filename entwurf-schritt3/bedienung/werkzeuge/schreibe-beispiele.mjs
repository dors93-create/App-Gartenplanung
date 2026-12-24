// Schreibt die erfundenen Beispielgärten (Speicherformat 5) als JSON und
// eine kurze Übersicht ihrer Zahlen – gerechnet mit den Bausteinen der App.
// Aufruf: node schreibe-beispiele.mjs
import { writeFileSync } from "node:fs";
import { alleBeispielgaerten } from "./beispielgaerten.mjs";

const HIER = new URL("..", import.meta.url).pathname;
const alle = alleBeispielgaerten();
writeFileSync(HIER + "messungen/beispielgaerten.json", JSON.stringify(alle, null, 1));

const zeilen = ["Beispielgärten (erfunden) – Zahlen aus src/bilanz.js (berechneBilanz, linienLaengen)", ""];
for (const { garten, zusatz } of alle) {
  const b = zusatz.bilanz;
  const typen = {};
  for (const o of garten.objekte) typen[o.typ] = (typen[o.typ] || 0) + 1;
  zeilen.push(`${garten.name} (${garten.id}): ${garten.flurstuecke.length} Flurstück(e), gerechnet ${zusatz.gesamtQm.toFixed(1)} m², ${garten.objekte.length} Objekte, offene Vorschläge ${garten.vorschlaege ? garten.vorschlaege.offen.length : 0}`);
  zeilen.push("  Typen: " + Object.entries(typen).map(([t, n]) => `${t} ${n}`).join(", "));
  zeilen.push("  Bilanz: " + JSON.stringify(b && b.gruppen ? b.gruppen.map((g) => [g.id, g.qm, g.prozent]) : b));
  zeilen.push("  Linien: " + JSON.stringify(zusatz.laengen));
  zeilen.push("  Noch offen (Vielecke): " + (zusatz.offen ? zusatz.offen.length : "–") + ", Nachbarhäuser: " + zusatz.nachbarhaeuser.length);
}
writeFileSync(HIER + "messungen/beispielgaerten.txt", zeilen.join("\n") + "\n");
console.log(zeilen.join("\n"));
