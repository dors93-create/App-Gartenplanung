// Prüfung D (Rechnen), zweiter Versuch – r4b: Gegenprobe zu r4.
// (1) Wirken die Filter überhaupt? Bild „filter“ gegen Bild „aus“ (gleiche
//     Ansicht) – sie müssen sich deutlich unterscheiden.
// (2) Wo weicht „Sauber“ nach dem Verschieben ab? Differenzbild (rot =
//     abweichend) und die Kästen der abweichenden Stellen.
// Nur lesen. Aufruf: node r4b-wo-anders.mjs
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 };
const q = (p) => new URL(p, import.meta.url).href;
const pd = await import(q("../../../src/plandaten.js"));
const pb = await import(q("../../../src/planblatt.js"));
const B = await import(q("../../../tests/daten/plan-beispiele.mjs"));
const W = await import(q("./b-werkzeug.mjs"));
import { writeFileSync } from "node:fs";

const l = { breite: 390, hoehe: 844, frei: { links: 10, rechts: 10, oben: 62, unten: 116 } };
const rahmen = { x1: 10, y1: 62, x2: 380, y2: 728 };
const browser = await W.oeffneBrowser();
const seite = await browser.newPage({ viewport: { width: l.breite, height: l.hoehe }, deviceScaleFactor: 2 });
const ohneSchrift = (svg) => svg.replace(/<g class="pb-schrift"[\s\S]*?<\/g><g class="pb-auswahl"\/>/, '<g class="pb-auswahl"/>');
async function bild(svg) {
  await seite.setContent(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#fff}#f{position:relative;width:${l.breite}px;height:${l.hoehe}px;overflow:hidden}</style></head><body><div id="f">${ohneSchrift(svg)}</div></body></html>`);
  await seite.waitForTimeout(150);
  return (await seite.screenshot({ type: "png" })).toString("base64");
}
async function diff(a, b, dx, dy, datei) {
  const r = await seite.evaluate(async ({ a, b, dx, dy }) => {
    const lade = (s) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = "data:image/png;base64," + s; });
    const [ia, ib] = await Promise.all([lade(a), lade(b)]);
    const w = ia.width, h = ia.height;
    const daten = (img) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.drawImage(img, 0, 0); return x.getImageData(0, 0, w, h).data; };
    const A = daten(ia), Bd = daten(ib);
    const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.drawImage(ia, 0, 0);
    const out = x.getImageData(0, 0, w, h);
    let anders = 0, gesamt = 0; const punkte = [];
    for (let y = 4; y < h - 4; y++) for (let xx = 4; xx < w - 4; xx++) {
      const yb = y + 2 * dy, xb = xx + 2 * dx;
      if (yb < 4 || yb >= h - 4 || xb < 4 || xb >= w - 4) continue;
      const i = (y * w + xx) * 4, j = (yb * w + xb) * 4;
      const d = Math.max(Math.abs(A[i] - Bd[j]), Math.abs(A[i + 1] - Bd[j + 1]), Math.abs(A[i + 2] - Bd[j + 2]));
      gesamt++;
      if (d > 8) { anders++; out.data[i] = 255; out.data[i + 1] = 0; out.data[i + 2] = 0; if (punkte.length < 4000) punkte.push([xx / 2, y / 2]); }
    }
    x.putImageData(out, 0, 0);
    // grobe Kästen (Raster 20 px) der abweichenden Stellen
    const zellen = new Map();
    for (const [px, py] of punkte) { const k = `${Math.floor(px / 20) * 20},${Math.floor(py / 20) * 20}`; zellen.set(k, (zellen.get(k) || 0) + 1); }
    return { anteil: anders / gesamt, zellen: [...zellen].sort((p, q) => q[1] - p[1]).slice(0, 8), png: c.toDataURL("image/png").split(",")[1] };
  }, { a, b, dx, dy });
  writeFileSync(new URL("bilder/" + datei, import.meta.url), Buffer.from(r.png, "base64"));
  return r;
}

const plan = pd.planAusGarten(B.beispielGarten());
const fit = pb.eingepassteAnsicht(plan, l);
const a1 = { s: fit.s * 3, ox: Math.round(fit.ox * 3 - l.breite), oy: Math.round(fit.oy * 3 - l.hoehe) };
// (1) filter gegen aus
const mitFilter = await bild(pb.zeichnePlan(plan, { stil: "skizze", ansicht: a1, breite: l.breite, hoehe: l.hoehe, etikettRahmen: rahmen, koernung: "filter" }).svg);
const ohneFilter = await bild(pb.zeichnePlan(pd.planAusGarten(B.beispielGarten()), { stil: "skizze", ansicht: a1, breite: l.breite, hoehe: l.hoehe, etikettRahmen: rahmen, koernung: "aus" }).svg);
const v1 = await diff(mitFilter, ohneFilter, 0, 0, "r4b-filter-gegen-aus.png");
console.log(`(1) Skizze „filter“ gegen „aus“, gleiche Ansicht: ${(v1.anteil * 100).toFixed(1)} % der Pixel verschieden – die Filter wirken${v1.anteil > 0.2 ? "" : " NICHT?"}`);
// (2) Sauber verschoben
const dx = -60, dy = 41;
const a2 = { ...a1, ox: a1.ox + dx, oy: a1.oy + dy };
const s1 = pb.zeichnePlan(plan, { stil: "sauber", ansicht: a1, breite: l.breite, hoehe: l.hoehe, etikettRahmen: rahmen });
const s2 = pb.zeichnePlan(plan, { stil: "sauber", ansicht: a2, breite: l.breite, hoehe: l.hoehe, etikettRahmen: rahmen });
const v2 = await diff(await bild(s1.svg), await bild(s2.svg), dx, dy, "r4b-sauber-verschoben-diff.png");
console.log(`(2) Sauber, um (${dx}, ${dy}) verschoben: ${(v2.anteil * 100).toFixed(2)} % abweichend; die meisten an (Bildpunkte, 20er-Raster): ${v2.zellen.map(([k, n]) => `${k} (${n})`).join(", ")}`);
// Welche Objekte liegen dort? (Mitte der häufigsten Zelle → Blattmeter → objektBei)
for (const [k] of v2.zellen.slice(0, 4)) {
  const [x, y] = k.split(",").map(Number);
  const p = [(x + 10 - a1.ox) / a1.s, (a1.oy - (y + 10)) / a1.s];
  const t = pd.objektBei(plan, p, a1.s);
  console.log(`    Zelle ${k}: ${t ? (t.offen ? "noch offen" : `${t.typ} ${t.id}`) : "Papier"}`);
}
await browser.close();
