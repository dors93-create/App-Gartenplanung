// =========================================================================
// Prüfung D (Rechenzeit, SVG-Größe) – p4: der riesige Garten (200 × 200 m,
// 1000 Objekte) nicht nur eingepasst (das prüft Z11), sondern so, wie die
// Nutzerin ihn ansieht: hineingezoomt bis zur Grenze max(6 × eingepasst,
// 80 px/m) und beim Ziehen (gleicher Maßstab). Dazu derselbe Garten ohne
// Rest-Rasen (dann ist „noch offen“ eine Fläche mit 1000 Löchern).
// Gemessen wird das erste Zeichnen je Maßstab (frische Plan-Daten, also
// ohne Zwischenspeicher) – so wie nach jedem Zoomen.
// Nur lesen. Aufruf: node p4-riesig-gezoomt.mjs
// =========================================================================
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 };
const q = (p) => new URL(p, import.meta.url).href;
const pd = await import(q("../../src/plandaten.js"));
const pb = await import(q("../../src/planblatt.js"));
const B = await import(q("../../tests/daten/plan-beispiele.mjs"));

const l = { breite: 390, hoehe: 844, frei: { links: 10, rechts: 10, oben: 62, unten: 116 } };
const r0 = { x1: 10, y1: 62, x2: 380, y2: 728 };
const mitRest = B.riesigerGarten();
const ohneRest = { ...mitRest, objekte: mitRest.objekte.filter((o) => !o.rest) };
const median = (w) => w.slice().sort((a, b) => a - b)[Math.floor(w.length / 2)];
for (const [gname, g] of [["riesig mit Rest-Rasen", mitRest], ["riesig ohne Rest-Rasen (noch offen mit Löchern)", ohneRest]]) {
  const plan0 = pd.planAusGarten(g);
  const fit = pb.eingepassteAnsicht(plan0, l);
  const sMax = Math.max(fit.s * pd.STANDARD.zoomFaktor, pd.STANDARD.zoomBisPxJeM);
  console.log(`\n${gname}: eingepasst ${fit.s.toFixed(2)} px/m, Grenze ${sMax.toFixed(1)} px/m, noch offen ${plan0.offenQm} m²`);
  for (const stil of ["skizze", "sauber"]) {
    for (const s of [fit.s, fit.s * 3, 20, 40, sMax]) {
      // Mitte des Ausschnitts: Mitte des Grundstücks
      const ansicht = { s, ox: (r0.x1 + r0.x2) / 2, oy: (r0.y1 + r0.y2) / 2 };
      const zeiten = [];
      let r;
      for (let i = 0; i < 3; i++) {
        const plan = pd.planAusGarten(g); // frisch: ohne Zwischenspeicher
        const t0 = performance.now();
        r = pb.zeichnePlan(plan, { stil, ansicht, breite: l.breite, hoehe: l.hoehe, etikettRahmen: r0 });
        zeiten.push(performance.now() - t0);
      }
      console.log(`  ${stil.padEnd(6)} ${s.toFixed(1).padStart(5)} px/m: ${median(zeiten).toFixed(0).padStart(5)} ms (langsamster ${Math.max(...zeiten).toFixed(0)}), SVG ${(r.svg.length / 1024).toFixed(0).padStart(5)} KB, ${r.objekte.length} Objekte, Etiketten ${r.etiketten.gesetzt.length} gesetzt / ${r.etiketten.weggelassen.length} weg`);
    }
  }
  // Ziehen bei der Grenze: 8 Schritte je 40 px (Nachzeichnen in der Geste)
  const plan = pd.planAusGarten(g);
  const a = { s: sMax, ox: (r0.x1 + r0.x2) / 2, oy: (r0.y1 + r0.y2) / 2 };
  let vorige = pb.zeichnePlan(plan, { stil: "skizze", ansicht: a, breite: l.breite, hoehe: l.hoehe, etikettRahmen: r0 });
  const zz = [];
  for (let i = 1; i <= 8; i++) {
    const t0 = performance.now();
    vorige = pb.zeichnePlan(plan, { stil: "skizze", ansicht: { ...a, ox: a.ox + i * 40, oy: a.oy - i * 15 }, breite: l.breite, hoehe: l.hoehe, etikettRahmen: r0, etikettenBehalten: vorige });
    zz.push(performance.now() - t0);
  }
  console.log(`  Ziehen bei ${sMax.toFixed(1)} px/m (Skizze, Nachzeichnen in der Geste, 8 Schritte): Median ${median(zz).toFixed(0)} ms, langsamster ${Math.max(...zz).toFixed(0)} ms, SVG ${(vorige.svg.length / 1024).toFixed(0)} KB`);
}
