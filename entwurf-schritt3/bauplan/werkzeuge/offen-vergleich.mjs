// =========================================================================
// Stichprobe für den Bauplan Schritt 3: Steht bei „noch offen“ auf dem
// Blatt dieselbe Zahl wie in der Flächenbilanz?
// -------------------------------------------------------------------------
// Zwei Wege aus den Entwürfen:
//   A „zeichnen“: erstellePlan(garten).offenQm – Summe der freien Flächen,
//     gemessen mit messen.js (UTM), auf dem Etikett gerundet
//   B „einbau“:   planAusGarten(garten).offenQm – der Teil „offen“ aus
//     berechneBilanz (bilanz.js), so wie ihn die Flächenbilanz zeigt
// Verglichen an erfundenen Gärten (Beispielgarten und erzeugte Gärten aus
// zeichnen/beispielgaerten.mjs, mit und ohne Rest-Rasen). Gezählt wird, wie
// oft A (gerundet) und B nicht übereinstimmen. Dazu die Rechenzeit von B.
// Aufruf (im Ordner bauplan/): node werkzeuge/offen-vergleich.mjs
// =========================================================================
import { writeFileSync } from "node:fs";

const pb = await import(new URL("../../zeichnen/planblatt.js", import.meta.url).href);
const bsp = await import(new URL("../../zeichnen/beispielgaerten.mjs", import.meta.url).href);
const pd = await import(new URL("../../einbau/kopie/src/plandaten.js", import.meta.url).href);

const gaerten = [
  ["Beispielgarten", bsp.beispielGarten()],
  ["klein", bsp.kleinerGarten()],
  ["mittel", bsp.mittlererGarten()],
  ["groß", bsp.grosserGarten(false)],
  ["groß mit Rest-Rasen", bsp.grosserGarten(true)],
];
// Weitere erzeugte Gärten: verschiedene Größen und Startwerte (ohne Rest-Rasen,
// sonst ist „offen“ immer 0)
for (let s = 11; s <= 40; s++) {
  const breite = 10 + (s * 7) % 40, tiefe = 15 + (s * 11) % 45;
  gaerten.push([`erzeugt ${breite}×${tiefe} m (${s})`, bsp.erzeugeGarten({ breite, tiefe, anzahl: 8 + (s % 25), startwert: s })]);
}

const zeilen = ["„noch offen“: Blatt (Entwurf zeichnen) gegen Flächenbilanz (Entwurf einbau) – " + new Date().toISOString(), ""];
let gleich = 0, anders = 0, groessteZeit = 0;
for (const [name, g] of gaerten) {
  const a = pb.erstellePlan(g, { stil: "sauber", breite: 800 }).offenQm;
  const t0 = performance.now();
  const b = pd.planAusGarten(g);
  const zeit = performance.now() - t0;
  groessteZeit = Math.max(groessteZeit, zeit);
  const passt = Math.round(a) === b.offenQm;
  passt ? gleich++ : anders++;
  if (!passt || gaerten.indexOf(gaerten.find((x) => x[0] === name)) < 5) {
    zeilen.push(`${name.padEnd(34)} Blatt ${a.toFixed(2).padStart(9)} m² → ${String(Math.round(a)).padStart(5)} · Bilanz ${String(b.offenQm).padStart(5)} m²  ${passt ? "gleich" : "ANDERS"} · planAusGarten ${zeit.toFixed(0)} ms`);
  }
}
zeilen.push("", `${gaerten.length} Gärten: ${gleich} gleich, ${anders} anders. Längste Rechenzeit planAusGarten: ${groessteZeit.toFixed(0)} ms`);
const text = zeilen.join("\n") + "\n";
writeFileSync(new URL("../messungen/offen-vergleich.txt", import.meta.url), text);
process.stdout.write(text);
