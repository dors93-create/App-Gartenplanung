// Prüfung D (Rechnen), zweiter Versuch – r9: Entstehen auf dem Blatt
// wirklich Überdeckungen, wenn Namen breiter gezeichnet werden als ihr
// Kasten (r8)? Erfundener Garten 24 m × 18 m: eine Reihe schmaler Beete
// (1,6 m × 6 m, je 0,6 m Abstand) mit Namen in kyrillischer bzw.
// chinesischer Schrift, dazu zum Vergleich dieselbe Reihe mit deutschen
// Namen gleicher Länge. Gezeichnet für iPhone 13 (eingepasst und 2-fach)
// und 1000 × 700, beide Stile; im Browser alle Texte (getBBox mit Drehung)
// auf Überdeckung (Trennachsen) und auf den Rahmen für Etiketten geprüft.
// Nur lesen. Aufruf: node r9-namen-ueberdeckung.mjs
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 };
const q = (p) => new URL(p, import.meta.url).href;
const pd = await import(q("../../../src/plandaten.js"));
const pb = await import(q("../../../src/planblatt.js"));
const B = await import(q("../../../tests/daten/plan-beispiele.mjs"));
const { bereinigeGarten } = await import(q("../../../src/gaerten.js"));
const W = await import(q("./b-werkzeug.mjs"));

const G = B.ort(452800, 5744300);
const NAMEN = {
  russisch: ["Огород у забора", "Клубника и мята", "Малина у сарая", "Укроп и петрушка", "Цветы для мамы", "Огурцы и томаты"],
  chinesisch: ["玫瑰花坛和菜园", "黄瓜和西红柿园", "草莓和薄荷花坛", "奶奶的小菜园子", "葱和香菜花坛区", "妈妈的花园一角"],
  deutsch: ["Gemüse am Zaunrand", "Erdbeeren und Minze", "Himbeeren am Schupp", "Dill und Petersilie", "Blumen für Mama hier", "Gurken und Tomaten"],
};
const LAGEN = {
  "iPhone 13": { breite: 390, hoehe: 844, frei: { links: 10, rechts: 10, oben: 62, unten: 116 } },
  "1000 × 700": { breite: 1000, hoehe: 700, frei: { links: 0, rechts: 0, oben: 0, unten: 0 } },
};
const rahmenVon = (l) => ({ x1: l.frei.links, y1: l.frei.oben, x2: l.breite - l.frei.rechts, y2: l.hoehe - l.frei.unten });
const browser = await W.oeffneBrowser();
for (const [sprache, namen] of Object.entries(NAMEN)) {
  const objekte = namen.map((name, i) => ({ id: "beet-" + i, typ: "beet", art: "flaeche", name, coords: G.ring(B.R(2 + i * 2.2, 6, 3.6 + i * 2.2, 12)) }));
  objekte.push({ id: "rasen", typ: "rasen", art: "flaeche", coords: G.ring(B.R(0, 0, 24, 18)) });
  const g = bereinigeGarten({ format: "gruenriss-garten", version: 5, id: "g-r9-" + sprache, name: "Namensweg " + sprache, geaendert: Date.UTC(2026, 11, 20), flurstuecke: [{ id: "R9-" + sprache, info: "", lage: "", amtlicheFlaeche: null, ring25832: G.ringUtm(B.R(0, 0, 24, 18)) }], objekte });
  for (const [lname, l] of Object.entries(LAGEN)) {
    for (const zoom of [1, 2]) {
      for (const stil of ["skizze", "sauber"]) {
        const plan = pd.planAusGarten(g);
        const r0 = rahmenVon(l), fit = pb.eingepassteAnsicht(plan, l);
        const cx = (r0.x1 + r0.x2) / 2, cy = (r0.y1 + r0.y2) / 2;
        const ansicht = zoom === 1 ? fit : { s: fit.s * zoom, ox: cx - (cx - fit.ox) * zoom, oy: cy - (cy - fit.oy) * zoom };
        const r = pb.zeichnePlan(plan, { stil, ansicht, breite: l.breite, hoehe: l.hoehe, etikettRahmen: r0 });
        const bildName = `r9-${sprache}-${lname.replace(/[^A-Za-z0-9]+/g, "")}-${zoom}x-${stil}.png`;
        const { texte } = await W.zeigeUndMiss(browser, r.svg, { breite: l.breite, hoehe: l.hoehe, bild: new URL("bilder/" + bildName, import.meta.url).pathname });
        const paare = [], raus = [];
        for (let i = 0; i < texte.length; i++) {
          for (let j = i + 1; j < texte.length; j++) {
            const d = W.ueberdeckung(texte[i].ecken, texte[j].ecken);
            if (d > 0.01) paare.push(`„${texte[i].text}“/„${texte[j].text}“ ${d.toFixed(1)} px`);
          }
          if (texte[i].ecken.some(([x, y]) => x < r0.x1 - 0.01 || x > r0.x2 + 0.01 || y < r0.y1 - 0.01 || y > r0.y2 + 0.01)) raus.push(texte[i].text);
        }
        console.log(`${sprache.padEnd(10)} | ${lname} ${zoom}× | ${stil}: ${r.etiketten.gesetzt.length} Etiketten gesetzt; im Browser überdeckt: ${paare.length ? paare.join("; ") : "keine"}; aus dem Rahmen: ${raus.length ? raus.join("; ") : "keine"}${paare.length || raus.length ? " – Bild bilder/" + bildName : ""}`);
      }
    }
  }
}
await browser.close();
