// Prüfung D – p2c: Die Seitenlängen aus p2 im Browser nachgemessen
// (getBoundingClientRect der <text>, wie A16) und fotografiert.
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 };
const q = (p) => new URL(p, import.meta.url).href;
const pd = await import(q("../../src/plandaten.js"));
const pb = await import(q("../../src/planblatt.js"));
const B = await import(q("../../tests/daten/plan-beispiele.mjs"));
const { bereinigeGarten } = await import(q("../../src/gaerten.js"));
const W = await import(q("./werkzeug-browser.mjs"));
const G = B.ort(452400, 5744200);
const FORMEN = {
  treppe: ["Treppe (Stufen 5 m)", [[0, 0], [25, 0], [25, 5], [20, 5], [20, 10], [15, 10], [15, 15], [10, 15], [10, 20], [0, 20]]],
  nische: ["Innenecke mit zwei kurzen Seiten", [[0, 0], [30, 0], [30, 30], [18, 30], [18, 24], [12, 24], [12, 30], [0, 30]]],
};
const l = { breite: 390, hoehe: 844, frei: { links: 10, rechts: 10, oben: 62, unten: 116 } };
const r0 = { x1: 10, y1: 62, x2: 380, y2: 728 };
const browser = await W.oeffneBrowser();
for (const [kurz, [name, ecken]] of Object.entries(FORMEN)) {
  const g = bereinigeGarten({ format: "gruenriss-garten", version: 5, id: "g-s", name, geaendert: Date.UTC(2026, 11, 20), flurstuecke: [{ id: "S-1", info: "", lage: "", amtlicheFlaeche: null, ring25832: G.ringUtm(ecken) }], objekte: [] });
  for (const stil of ["skizze", "sauber"]) {
    const plan = pd.planAusGarten(g);
    const r = pb.zeichnePlan(plan, { stil, ansicht: pb.eingepassteAnsicht(plan, l), breite: l.breite, hoehe: l.hoehe, etikettRahmen: r0 });
    const bild = new URL(`bilder/p2c-${kurz}-${stil}-iphone13.png`, import.meta.url).pathname;
    const { texte } = await W.zeigeUndMiss(browser, r.svg, { breite: l.breite, hoehe: l.hoehe, bild });
    const seiten = texte.filter((t) => / m$/.test(t.text));
    const paare = [];
    for (let i = 0; i < seiten.length; i++) for (let j = i + 1; j < seiten.length; j++) {
      const a = seiten[i], b = seiten[j];
      const w = Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1), h = Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1);
      if (w > 0 && h > 0) paare.push(`„${a.text}“↔„${b.text}“ ${w.toFixed(1)} × ${h.toFixed(1)} px`);
    }
    console.log(`${name}, ${stil}, iPhone 13 eingepasst: ${seiten.length} Seitenlängen im Browser, überdeckt: ${paare.length ? paare.join("; ") : "keine"} – Bild ${bild.split("/").pop()}`);
  }
}
await browser.close();
