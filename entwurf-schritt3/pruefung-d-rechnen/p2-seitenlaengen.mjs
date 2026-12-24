// =========================================================================
// Prüfung D (Zeichnen) – p2: Seitenlängen des Grundstücks
// -------------------------------------------------------------------------
// Grundstücke mit kurzen Seiten und inneren Ecken (L-Form, Treppe, Nische,
// Pfeifenstiel, spitzer Winkel). Geprüft, in vielen Maßstäben und beiden
// Stilen:
//   1. Überdecken sich zwei Seitenlängen (Abstand unter 2 px – die Regel
//      für Etiketten, Bauplan 5.4 „Etiketten überdecken sich nie“)?
//   2. Steht jede Seitenlänge außen (Bauplan 5.4 „Seitenlängen außen“) –
//      liegt die Mitte ihres Kastens außerhalb des Grundstücks?
//   3. Liegt sie im etikettRahmen?
// Nur lesen. Aufruf: node p2-seitenlaengen.mjs
// =========================================================================
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 };
const q = (p) => new URL(p, import.meta.url).href;
const pd = await import(q("../../src/plandaten.js"));
const pb = await import(q("../../src/planblatt.js"));
const B = await import(q("../../tests/daten/plan-beispiele.mjs"));
const { bereinigeGarten } = await import(q("../../src/gaerten.js"));

const G = B.ort(452400, 5744200);
const FORMEN = {
  "L-Form mit kurzer Nische (4 × 3 m)": [[0, 0], [30, 0], [30, 20], [26, 20], [26, 23], [0, 23]],
  "Treppe (Stufen 5 m)": [[0, 0], [25, 0], [25, 5], [20, 5], [20, 10], [15, 10], [15, 15], [10, 15], [10, 20], [0, 20]],
  "Treppe (Stufen 3 m)": [[0, 0], [15, 0], [15, 3], [12, 3], [12, 6], [9, 6], [9, 9], [6, 9], [6, 12], [0, 12]],
  "Pfeifenstiel (Zufahrt 3 × 20 m)": [[0, 0], [3, 0], [3, 20], [25, 20], [25, 45], [-5, 45], [-5, 20], [0, 20]],
  "spitzer Winkel": [[0, 0], [40, 0], [40, 6], [4, 3]],
  "Innenecke mit zwei kurzen Seiten": [[0, 0], [30, 0], [30, 30], [18, 30], [18, 24], [12, 24], [12, 30], [0, 30]],
  "Zickzack-Grenze": [[0, 0], [30, 0], [30, 25], [24, 23], [18, 25], [12, 23], [6, 25], [0, 23]],
};
const LAGEN = [
  { name: "iPhone SE", breite: 320, hoehe: 568, frei: { links: 10, rechts: 10, oben: 62, unten: 116 } },
  { name: "iPhone 13", breite: 390, hoehe: 844, frei: { links: 10, rechts: 10, oben: 62, unten: 116 } },
  { name: "1000 × 700", breite: 1000, hoehe: 700, frei: { links: 0, rechts: 0, oben: 0, unten: 0 } },
];
const rahmenVon = (l) => ({ x1: l.frei.links, y1: l.frei.oben, x2: l.breite - l.frei.rechts, y2: l.hoehe - l.frei.unten });
const frei = (a, b) => a.x2 + 2 <= b.x1 + 1e-9 || b.x2 + 2 <= a.x1 + 1e-9 || a.y2 + 2 <= b.y1 + 1e-9 || b.y2 + 2 <= a.y1 + 1e-9;
const inRing = ([x, y], r) => { let d = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d; } return d; };

let zeichnungen = 0, seiten = 0;
const ueberdeckt = [], innen = [], draussen = [];
for (const [name, ecken] of Object.entries(FORMEN)) {
  const g = bereinigeGarten({ format: "gruenriss-garten", version: 5, id: "g-s", name, geaendert: Date.UTC(2026, 11, 20), flurstuecke: [{ id: "S-1", info: "", lage: "", amtlicheFlaeche: null, ring25832: G.ringUtm(ecken) }], objekte: [] });
  for (const l of LAGEN) {
    for (const stil of ["skizze", "sauber"]) {
      for (const faktor of [1, 1.5, 2, 3, 4, 6]) {
        const plan = pd.planAusGarten(g);
        const fit = pb.eingepassteAnsicht(plan, l);
        const r0 = rahmenVon(l);
        const s = fit.s * faktor;
        const ansicht = faktor === 1 ? fit : { s, ox: (r0.x1 + r0.x2) / 2, oy: (r0.y1 + r0.y2) / 2 };
        const r = pb.zeichnePlan(plan, { stil, ansicht, breite: l.breite, hoehe: l.hoehe, etikettRahmen: r0 });
        zeichnungen++;
        const k = r.etiketten.seitenlaengen;
        seiten += k.length;
        for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) if (!frei(k[i].box, k[j].box)) ueberdeckt.push(`${name} / ${l.name} / ${stil} / ${faktor}-fach: „${k[i].text}“ ↔ „${k[j].text}“`);
        // außen? Mitte des Kastens in Blattmetern, im Grundstück?
        const ring = plan.grundstueck[0][0];
        for (const e of k) {
          const mx = ((e.box.x1 + e.box.x2) / 2 - ansicht.ox) / ansicht.s, my = (ansicht.oy - (e.box.y1 + e.box.y2) / 2) / ansicht.s;
          if (inRing([mx, my], ring)) innen.push(`${name} / ${l.name} / ${stil} / ${faktor}-fach: „${e.text}“`);
          if (e.box.x1 < r0.x1 - 1e-9 || e.box.x2 > r0.x2 + 1e-9 || e.box.y1 < r0.y1 - 1e-9 || e.box.y2 > r0.y2 + 1e-9) draussen.push(`${name}: ${e.text}`);
        }
      }
    }
  }
}
console.log(`p2 Seitenlängen: ${Object.keys(FORMEN).length} Formen, ${zeichnungen} Zeichnungen, ${seiten} Seitenlängen`);
console.log(`1. überdeckt (unter 2 px): ${ueberdeckt.length}`);
[...new Set(ueberdeckt)].slice(0, 15).forEach((x) => console.log("   " + x));
console.log(`2. nicht außen (Mitte im Grundstück): ${innen.length}`);
[...new Set(innen)].slice(0, 15).forEach((x) => console.log("   " + x));
console.log(`3. außerhalb des Rahmens: ${draussen.length}`);
