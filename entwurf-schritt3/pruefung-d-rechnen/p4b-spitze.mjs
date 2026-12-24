// Prüfung D – p4b: Wo liegt beim riesigen Garten (Skizze, iPhone 13) die
// größte SVG-Datei und die längste Rechenzeit? (Maßstab 1,5 … 12 px/m,
// Ausschnitt um die Mitte des Grundstücks, je frische Plan-Daten)
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 };
const q = (p) => new URL(p, import.meta.url).href;
const pd = await import(q("../../src/plandaten.js"));
const pb = await import(q("../../src/planblatt.js"));
const B = await import(q("../../tests/daten/plan-beispiele.mjs"));
const l = { breite: 390, hoehe: 844 }, r0 = { x1: 10, y1: 62, x2: 380, y2: 728 };
const g = B.riesigerGarten();
const fit = pb.eingepassteAnsicht(pd.planAusGarten(g), { ...l, frei: { links: 10, rechts: 10, oben: 62, unten: 116 } });
let gross = { kb: 0 }, lang = { ms: 0 };
for (const s of [fit.s, 2, 2.5, 2.99, 3, 3.5, 4, fit.s * 3, 5, 6, 7, 8, 10, 12]) {
  const zeiten = []; let r;
  for (let i = 0; i < 2; i++) { const plan = pd.planAusGarten(g); const t0 = performance.now(); r = pb.zeichnePlan(plan, { stil: "skizze", ansicht: { s, ox: 195, oy: 395 }, breite: l.breite, hoehe: l.hoehe, etikettRahmen: r0 }); zeiten.push(performance.now() - t0); }
  const ms = Math.min(...zeiten), kb = r.svg.length / 1024;
  console.log(`${s.toFixed(2).padStart(5)} px/m: ${ms.toFixed(0).padStart(4)} ms, SVG ${kb.toFixed(0).padStart(5)} KB, ${r.objekte.length} Objekte, vereinfacht ${r.vereinfacht}`);
  if (kb > gross.kb) gross = { kb, s };
  if (ms > lang.ms) lang = { ms, s };
}
console.log(`größtes SVG ${gross.kb.toFixed(0)} KB bei ${gross.s.toFixed(2)} px/m; längste Rechenzeit ${lang.ms.toFixed(0)} ms bei ${lang.s.toFixed(2)} px/m (Bauplan Z11 nur eingepasst: ≤ 1,5 MB = 1536 KB, Skizze ≤ 800 ms)`);
