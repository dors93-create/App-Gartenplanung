// Prüfung D – p1c: Seitenlängen des echten (öffentlichen) Flurstücks 13 aus
// tests/daten/erkennung/coesfeld_kataster.json – auf dem Blatt und an der
// Karte (grundstueck.js bemaßt jede Seite des Flurstücks).
import { readFileSync } from "node:fs";
import polygonClipping from "polygon-clipping";
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 };
const q = (p) => new URL(p, import.meta.url).href;
const pd = await import(q("../../src/plandaten.js"));
const pb = await import(q("../../src/planblatt.js"));
const { bereinigeGarten } = await import(q("../../src/gaerten.js"));
const d = JSON.parse(readFileSync(new URL("../../tests/daten/erkennung/coesfeld_kataster.json", import.meta.url), "utf8"));
for (const f of d.flurstuecke) {
  const ring = f.ring25832;
  const g = bereinigeGarten({ format: "gruenriss-garten", version: 5, id: "g-c", name: "Coesfeld-Probe", geaendert: Date.UTC(2026, 11, 20), flurstuecke: [{ id: f.id, info: "", lage: "", amtlicheFlaeche: f.flaeche, ring25832: ring }], objekte: [] });
  const plan = pd.planAusGarten(g);
  const r = pb.zeichnePlan(plan, { stil: "sauber", breite: 1000, hoehe: 700 });
  const karte = ring.slice(0, -1).map((p, i) => Math.hypot(ring[i + 1][0] - p[0], ring[i + 1][1] - p[1]));
  const vereint = polygonClipping.union([ring])[0][0];
  console.log(`${f.id}: ${ring.length - 1} Ecken im Kataster, ${vereint.length - 1} nach polygonClipping.union`);
  console.log("  an der Karte:", karte.map((l) => l.toLocaleString("de-DE", { maximumFractionDigits: 1 }) + " m").join(", "));
  console.log("  auf dem Blatt (1000 × 700, eingepasst):", r.etiketten.seitenlaengen.map((s) => s.text).join(", "));
}
