// Prüfung D (Rechnen), zweiter Versuch – r2: Überdecken sich die
// Seitenlängen des Grundstücks gegenseitig? (seitenLaengen in planblatt.js
// setzt sie ohne Prüfung untereinander; Bauplan 5.4: „Etiketten überdecken
// sich nie“, Z4: 2 px Abstand.)
// Erfundene Grundstücke:
//   Nische   30 m × 30 m, im Norden eine Nische 6 m × 6 m
//   Treppe   Stufen von 5 m
//   Versatz  30 m × 30 m mit einem Versatz 3 m × 3 m an einer Ecke
// Gemessen (1) mit den Kästen, die das Planblatt selbst meldet, und (2) im
// Browser: getBBox jedes <text> samt Drehung (gedrehtes Rechteck,
// Trennachsen-Satz). Dazu Bildschirmfotos des Ausschnitts (Pixeldichte 2).
// Nur lesen. Aufruf: node r2-seitenlaengen-ueberdeckung.mjs
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 };
const q = (p) => new URL(p, import.meta.url).href;
const pd = await import(q("../../../src/plandaten.js"));
const pb = await import(q("../../../src/planblatt.js"));
const { bereinigeGarten } = await import(q("../../../src/gaerten.js"));
const W = await import(q("./b-werkzeug.mjs"));
import { mkdirSync } from "node:fs";
mkdirSync(new URL("bilder/", import.meta.url), { recursive: true });

const E0 = 452400, N0 = 5744200;
const ring = (ecken) => [...ecken, ecken[0]].map(([x, y]) => [E0 + x, N0 + y]);
const FORMEN = {
  nische: ["Nische 6 m × 6 m", [[0, 0], [30, 0], [30, 30], [18, 30], [18, 24], [12, 24], [12, 30], [0, 30]], [15, 27]],
  treppe: ["Treppe (Stufen 5 m)", [[0, 0], [25, 0], [25, 5], [20, 5], [20, 10], [15, 10], [15, 15], [10, 15], [10, 20], [0, 20]], [17.5, 12.5]],
  versatz: ["Versatz 3 m × 3 m", [[0, 0], [30, 0], [30, 27], [27, 27], [27, 30], [0, 30]], [28.5, 28.5]],
};
const LAGEN = {
  "iPhone SE": { breite: 320, hoehe: 568, frei: { links: 10, rechts: 10, oben: 62, unten: 116 } },
  "iPhone 13": { breite: 390, hoehe: 844, frei: { links: 10, rechts: 10, oben: 62, unten: 116 } },
  "1000 × 700": { breite: 1000, hoehe: 700, frei: { links: 0, rechts: 0, oben: 0, unten: 0 } },
};
const rahmenVon = (l) => ({ x1: l.frei.links, y1: l.frei.oben, x2: l.breite - l.frei.rechts, y2: l.hoehe - l.frei.unten });
const frei2 = (a, b) => a.x2 + 2 <= b.x1 || b.x2 + 2 <= a.x1 || a.y2 + 2 <= b.y1 || b.y2 + 2 <= a.y1;

const browser = await W.oeffneBrowser();
let faelleMit = 0, faelle = 0;
for (const [kurz, [name, ecken, fokus]] of Object.entries(FORMEN)) {
  const g = bereinigeGarten({ format: "gruenriss-garten", version: 5, id: "g-r2-" + kurz, name, geaendert: Date.UTC(2026, 11, 20), flurstuecke: [{ id: "R2-" + kurz, info: "", lage: "", amtlicheFlaeche: null, ring25832: ring(ecken) }], objekte: [] });
  for (const [lname, l] of Object.entries(LAGEN)) {
    for (const zoom of [1, 1.5]) {
      for (const stil of ["skizze", "sauber"]) {
        faelle++;
        const plan = pd.planAusGarten(g);
        const fit = pb.eingepassteAnsicht(plan, l);
        const r0 = rahmenVon(l);
        // gezoomt um die Bildmitte des Rahmens
        const cx = (r0.x1 + r0.x2) / 2, cy = (r0.y1 + r0.y2) / 2;
        const ansicht = zoom === 1 ? fit : { s: fit.s * zoom, ox: cx - ((cx - fit.ox) / fit.s) * fit.s * zoom, oy: cy + ((fit.oy - cy) / fit.s) * fit.s * zoom };
        const r = pb.zeichnePlan(plan, { stil, ansicht, breite: l.breite, hoehe: l.hoehe, etikettRahmen: r0 });
        const sl = r.etiketten.seitenlaengen;
        const knapp = [];
        for (let i = 0; i < sl.length; i++) for (let j = i + 1; j < sl.length; j++) if (!frei2(sl[i].box, sl[j].box)) knapp.push(`„${sl[i].text}“↔„${sl[j].text}“`);
        // im Browser
        const px = (p) => [ansicht.ox + p[0] * ansicht.s, ansicht.oy - p[1] * ansicht.s];
        const [fx, fy] = px(pd.blattPunkt(plan, [0, 0]).map(() => 0)); // nur für die Form
        const fokusPx = (() => { const ursprung = plan.ursprung; const [ex, ny] = [E0 + fokus[0] - ursprung[0], N0 + fokus[1] - ursprung[1]]; const w = (plan.nordWinkel * Math.PI) / 180; return px([ex * Math.cos(w) - ny * Math.sin(w), ex * Math.sin(w) + ny * Math.cos(w)]); })();
        const bildName = `r2-${kurz}-${lname.replace(/[^A-Za-z0-9]+/g, "")}-${zoom}x-${stil}.png`;
        const aus = { x: Math.max(0, Math.round(fokusPx[0] - 90)), y: Math.max(0, Math.round(fokusPx[1] - 90)), width: 180, height: 180 };
        aus.width = Math.min(aus.width, l.breite - aus.x); aus.height = Math.min(aus.height, l.hoehe - aus.y);
        const { texte } = await W.zeigeUndMiss(browser, r.svg, { breite: l.breite, hoehe: l.hoehe, bild: new URL("bilder/" + bildName, import.meta.url).pathname, ausschnitt: aus });
        const seiten = texte.filter((t) => sl.some((s) => s.text === t.text) && / m$/.test(t.text));
        const echt = [];
        for (let i = 0; i < seiten.length; i++) for (let j = i + 1; j < seiten.length; j++) {
          const d = W.ueberdeckung(seiten[i].ecken, seiten[j].ecken);
          if (d > 0) echt.push(`„${seiten[i].text}“↔„${seiten[j].text}“ ${d.toFixed(1)} px tief`);
        }
        if (knapp.length || echt.length) faelleMit++;
        console.log(`${name} | ${lname} | ${zoom}× (${ansicht.s.toFixed(1)} px/m) | ${stil}: ${sl.length} Seitenlängen; Kästen des Planblatts unter 2 px: ${knapp.length ? knapp.join(", ") : "keine"}; im Browser überdeckt: ${echt.length ? echt.join(", ") : "keine"}${knapp.length || echt.length ? " – Bild bilder/" + bildName : ""}`);
      }
    }
  }
}
await browser.close();
console.log(`\n${faelleMit} von ${faelle} Zeichnungen mit überdeckten Seitenlängen`);
