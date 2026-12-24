// Prüfung D – r1b: Gegenprobe zu r1. Fallen auch Zwischenpunkte weg, die
// nicht genau auf der Geraden liegen (wie bei gemessenen Grenzpunkten im
// Kataster üblich)? Zwischenpunkt bei x = 12 m, um d neben der Südseite;
// zwei Flurstücke, deren gemeinsame Ecke um d versetzt liegt. Nur lesen.
import polygonClipping from "polygon-clipping";
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 };
const q = (p) => new URL(p, import.meta.url).href;
const pd = await import(q("../../../src/plandaten.js"));
const pb = await import(q("../../../src/planblatt.js"));
const { bereinigeGarten } = await import(q("../../../src/gaerten.js"));
const E0 = 452000.37, N0 = 5744000.81;
const zu = (ring) => [...ring, ring[0]].map(([x, y]) => [Math.round((E0 + x) * 1000) / 1000, Math.round((N0 + y) * 1000) / 1000]);
for (const d of [0, 0.001, 0.01, 0.05]) {
  for (const [name, ringe] of [
    ["Zwischenpunkt", [[[0, 0], [12, d], [30, 0], [30, 20], [0, 20]]]],
    ["zwei Flurstücke", [[[0, 0], [15, d], [15, 20], [0, 20]], [[15, d], [30, 0], [30, 20], [15, 20]]]],
  ]) {
    const g = bereinigeGarten({ format: "gruenriss-garten", version: 5, id: "g-r1b", name, geaendert: Date.UTC(2026, 11, 20), flurstuecke: ringe.map((r, i) => ({ id: "R1B-" + i, info: "", lage: "", amtlicheFlaeche: null, ring25832: zu(r) })), objekte: [] });
    const u = polygonClipping.union(...g.flurstuecke.map((f) => [f.ring25832]));
    const r = pb.zeichnePlan(pd.planAusGarten(g), { stil: "sauber", breite: 1000, hoehe: 700 });
    console.log(`Versatz ${String(d * 100).padStart(4)} cm, ${name.padEnd(15)}: Vereinigung ${u[0][0].length - 1} Ecken; Seitenlängen auf dem Blatt: ${r.etiketten.seitenlaengen.map((s) => s.text).join(", ")}`);
  }
}
