// Prüfung D (Rechnen), zweiter Versuch – r5: der riesige Garten (200 m ×
// 200 m, 1000 Objekte, Rest-Rasen, tests/daten/plan-beispiele.mjs) am
// iPhone 13 (390 × 844, Rahmen wie im Test), gezoomt um die Mitte von
// eingepasst bis 12 px/m. Je Maßstab: Rechenzeit von zeichnePlan (frische
// Plan-Daten, ohne Zwischenspeicher; Median aus 3 nach einem Aufwärmlauf),
// Größe des SVG, gezeichnete Objekte. Bauplan Z11 (nur eingepasst):
// Skizze ≤ 800 ms, Sauber ≤ 600 ms, SVG ≤ 1,5 MB.
// Dazu im Browser (Chromium, ungebremst): Zeit vom Einsetzen des größten
// SVG bis zum ersten gemalten Bild (A12: riesig bis zum Bild ≤ 2.000 ms –
// dort ist Rechnen + Malen gemeint).
// Nur lesen. Aufruf: node r5-riesig-zoom.mjs
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 };
const q = (p) => new URL(p, import.meta.url).href;
const pd = await import(q("../../../src/plandaten.js"));
const pb = await import(q("../../../src/planblatt.js"));
const B = await import(q("../../../tests/daten/plan-beispiele.mjs"));
const W = await import(q("./b-werkzeug.mjs"));

const l = { breite: 390, hoehe: 844, frei: { links: 10, rechts: 10, oben: 62, unten: 116 } };
const rahmen = { x1: 10, y1: 62, x2: 380, y2: 728 };
const garten = B.riesigerGarten();
const basis = pd.planAusGarten(garten);
const fit = pb.eingepassteAnsicht(basis, l);
const cx = (rahmen.x1 + rahmen.x2) / 2, cy = (rahmen.y1 + rahmen.y2) / 2;
const um = (s) => ({ s, ox: cx - ((cx - fit.ox) / fit.s) * s, oy: cy + ((fit.oy - cy) / fit.s) * s });
const median = (w) => w.slice().sort((a, b) => a - b)[Math.floor(w.length / 2)];
const ergebnisse = [];
console.log(`eingepasst ${fit.s.toFixed(2)} px/m; Zoom-Grenze ${Math.max(fit.s * 6, 80).toFixed(1)} px/m`);
for (const stil of ["skizze", "sauber"]) {
  for (const s of [fit.s, 2, 2.9, 3.0, 3.5, 4, 4.5, 5, 6, 8, 12]) {
    const zeiten = [];
    let r = null;
    for (let i = 0; i < 4; i++) {
      const plan = structuredClone(basis);
      const t0 = performance.now();
      r = pb.zeichnePlan(plan, { stil, ansicht: um(s), breite: l.breite, hoehe: l.hoehe, etikettRahmen: rahmen });
      if (i) zeiten.push(performance.now() - t0);
    }
    const kb = r.svg.length / 1024;
    ergebnisse.push({ stil, s, ms: median(zeiten), kb, svg: r.svg });
    console.log(`${stil.padEnd(6)} ${s.toFixed(2).padStart(5)} px/m (${(s / fit.s).toFixed(1)}-fach): ${median(zeiten).toFixed(0).padStart(4)} ms, SVG ${kb.toFixed(0).padStart(5)} KB, ${String(r.objekte.length).padStart(4)} Objekte, vereinfacht ${r.vereinfacht}${(stil === "skizze" && median(zeiten) > 800) || (stil === "sauber" && median(zeiten) > 600) ? "  ÜBER der Zeitgrenze von Z11" : ""}${kb > 1536 ? "  ÜBER 1,5 MB" : ""}`);
  }
}
// Malen im Browser: das größte SVG der Skizze und das eingepasste
const browser = await W.oeffneBrowser();
const seite = await browser.newPage({ viewport: { width: l.breite, height: l.hoehe }, deviceScaleFactor: 3 });
await seite.setContent(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0}#f{position:relative;width:${l.breite}px;height:${l.hoehe}px;overflow:hidden}</style></head><body><div id="f"></div></body></html>`);
const skizzen = ergebnisse.filter((e) => e.stil === "skizze");
const groesste = skizzen.reduce((a, b) => (b.kb > a.kb ? b : a));
for (const e of [skizzen[0], groesste]) {
  const zeiten = [];
  for (let i = 0; i < 4; i++) {
    const ms = await seite.evaluate(async (svg) => {
      const f = document.getElementById("f");
      f.innerHTML = "";
      await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
      const t0 = performance.now();
      f.innerHTML = svg;
      await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
      return performance.now() - t0;
    }, e.svg);
    if (i) zeiten.push(ms);
  }
  console.log(`Chromium, Pixeldichte 3: SVG ${e.kb.toFixed(0)} KB (${e.s.toFixed(2)} px/m) bis zum gemalten Bild ${median(zeiten).toFixed(0)} ms (Median aus 3)`);
}
await browser.close();
