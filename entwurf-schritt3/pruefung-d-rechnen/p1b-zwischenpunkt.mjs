// Prüfung D – p1b: Bleibt ein Zwischenpunkt auf einer geraden Seite eines
// Flurstücks (Nachbargrenze trifft dort) im Grundstück des Plans erhalten?
// Und welche Seitenlängen stehen dann auf dem Blatt, welche an der Karte?
import polygonClipping from "polygon-clipping";
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 };
const q = (p) => new URL(p, import.meta.url).href;
const pd = await import(q("../../src/plandaten.js"));
const pb = await import(q("../../src/planblatt.js"));
const B = await import(q("../../tests/daten/plan-beispiele.mjs"));
const { bereinigeGarten } = await import(q("../../src/gaerten.js"));
const G = B.ort(452000, 5744000);
const ecken = [[0, 0], [12, 0], [30, 0], [30, 25], [0, 25]]; // Zwischenpunkt bei (12, 0)
console.log("polygonClipping.union eines Rings mit Zwischenpunkt:", JSON.stringify(polygonClipping.union([G.ringUtm(ecken)])[0][0].map(([e, n]) => [+(e - 452000).toFixed(2), +(n - 5744000).toFixed(2)])));
const g = bereinigeGarten({ format: "gruenriss-garten", version: 5, id: "g-zp", name: "Zwischenpunkt 1", geaendert: Date.UTC(2026, 11, 20), flurstuecke: [{ id: "ZP-1", info: "", lage: "", amtlicheFlaeche: null, ring25832: G.ringUtm(ecken) }], objekte: [] });
const plan = pd.planAusGarten(g);
const r = pb.zeichnePlan(plan, { stil: "sauber", breite: 1000, hoehe: 700 });
console.log("Seitenlängen auf dem Blatt:", r.etiketten.seitenlaengen.map((s) => s.text).join(", "));
const f = g.flurstuecke[0].ring25832;
console.log("Seitenlängen an der Karte (grundstueck.js):", f.slice(0, -1).map((p, i) => Math.hypot(f[i + 1][0] - p[0], f[i + 1][1] - p[1]).toLocaleString("de-DE", { maximumFractionDigits: 1 }) + " m").join(", "));
