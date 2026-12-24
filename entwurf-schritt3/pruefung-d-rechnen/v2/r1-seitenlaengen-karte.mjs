// Prüfung D (Rechnen), zweiter Versuch – r1: Seitenlängen des Grundstücks
// auf dem Blatt gegen die Bemaßung der Karte (grundstueck.js: jede Seite
// jedes Flurstücks, direkt aus ring25832).
// Zwei erfundene Grundstücke:
//   A  ein Flurstück 30 m × 20 m mit einem Zwischenpunkt auf der Südseite
//      (bei x = 12 m – so kommt es im Kataster oft vor, wo eine
//      Nachbargrenze auftrifft)
//   B  zwei Flurstücke je 15 m × 20 m nebeneinander
// Nur lesen. Aufruf: node r1-seitenlaengen-karte.mjs
import polygonClipping from "polygon-clipping";

const q = (p) => new URL(p, import.meta.url).href;
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 };
const pd = await import(q("../../../src/plandaten.js"));
const pb = await import(q("../../../src/planblatt.js"));
const { bereinigeGarten } = await import(q("../../../src/gaerten.js"));

const E0 = 452000, N0 = 5744000;
const utm = ([x, y]) => [E0 + x, N0 + y];
const zu = (ring) => [...ring, ring[0]].map(utm);
const fMeterEd = (w) => w.toLocaleString("de-DE", { maximumFractionDigits: 1 }) + " m";

function garten(name, ringe) {
  return bereinigeGarten({
    format: "gruenriss-garten", version: 5, id: "g-r1-" + name, name, geaendert: Date.UTC(2026, 11, 20),
    flurstuecke: ringe.map((r, i) => ({ id: `R1-${name}-${i}`, info: "", lage: name, amtlicheFlaeche: null, ring25832: zu(r) })),
    objekte: [],
  });
}
const faelle = [
  ["A (Zwischenpunkt auf der Südseite)", [[[0, 0], [12, 0], [30, 0], [30, 20], [0, 20]]]],
  ["B (zwei Flurstücke nebeneinander)", [[[0, 0], [15, 0], [15, 20], [0, 20]], [[15, 0], [30, 0], [30, 20], [15, 20]]]],
];
for (const [name, ringe] of faelle) {
  const g = garten(name, ringe);
  const karte = g.flurstuecke.flatMap((f) => f.ring25832.slice(0, -1).map((p, i) => fMeterEd(Math.hypot(f.ring25832[i + 1][0] - p[0], f.ring25832[i + 1][1] - p[1]))));
  const vereint = polygonClipping.union(...g.flurstuecke.map((f) => [f.ring25832]));
  const plan = pd.planAusGarten(g);
  const r = pb.zeichnePlan(plan, { stil: "sauber", breite: 1000, hoehe: 700 });
  const blatt = r.etiketten.seitenlaengen.map((s) => s.text);
  console.log(`Fall ${name}`);
  console.log(`  Karte (grundstueck.js, je Flurstück jede Seite): ${karte.join(", ")}`);
  console.log(`  polygon-clipping.union: ${vereint[0][0].length - 1} Ecken (Zwischenpunkt bzw. gemeinsame Grenze fällt weg)`);
  console.log(`  Blatt (zeichnePlan, 1000 × 700, eingepasst ${r.ansicht.s.toFixed(1)} px/m): ${blatt.join(", ")}`);
  console.log(`  auf dem Blatt, aber nicht an der Karte: ${blatt.filter((t) => !karte.includes(t)).join(", ") || "–"}`);
  console.log(`  an der Karte, aber nicht auf dem Blatt: ${[...new Set(karte.filter((t) => !blatt.includes(t)))].join(", ") || "–"}`);
}
