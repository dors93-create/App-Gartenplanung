// Prüfung D (Rechnen), zweiter Versuch – r4: Bleibt das Bild beim
// Verschieben im gleichen Maßstab Pixel für Pixel gleich – auch die
// Papier-Körnung und der Buntstift-Filter? (Bauplan 4.5: „Auch die
// Papier-Körnung hängt am Plan, nicht am Bildschirm – sie springt nach dem
// Verschieben nicht.“ Z3 prüft nur den SVG-Text, nicht das gemalte Bild.)
// Verfahren: Beispielgarten Probeweg 5, iPhone 13 (390 × 844), 3-fach
// gezoomt; Ansicht a1 und a2 = a1 um (dx, dy) ganze Bildpunkte verschoben.
// Beide SVG in Chromium malen (Pixeldichte 2), ohne Etiketten (die werden
// je Ausschnitt neu gesetzt). Im Bild von a2 muss der Plan genau um
// (2·dx, 2·dy) Gerätepixel gegen das Bild von a1 versetzt stehen.
// Verglichen wird der gemeinsame Teil: Anteil der Pixel, die sich um mehr
// als 8 (von 255) in einem Kanal unterscheiden.
// Gegenprobe: Körnung „aus“ (keine Filter) – dort muss es passen.
// Nur lesen. Aufruf: node r4-filter-verschieben.mjs
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 };
const q = (p) => new URL(p, import.meta.url).href;
const pd = await import(q("../../../src/plandaten.js"));
const pb = await import(q("../../../src/planblatt.js"));
const B = await import(q("../../../tests/daten/plan-beispiele.mjs"));
const W = await import(q("./b-werkzeug.mjs"));
import { mkdirSync, writeFileSync } from "node:fs";
mkdirSync(new URL("bilder/", import.meta.url), { recursive: true });

const l = { breite: 390, hoehe: 844, frei: { links: 10, rechts: 10, oben: 62, unten: 116 } };
const rahmen = { x1: 10, y1: 62, x2: 380, y2: 728 };
const browser = await W.oeffneBrowser();
const seite = await browser.newPage({ viewport: { width: l.breite, height: l.hoehe }, deviceScaleFactor: 2 });

// Rohpixel eines Bildes holen (PNG im Browser dekodieren – ohne Zusatzpakete)
async function pixel(svg) {
  const ohneSchrift = svg.replace(/<g class="pb-schrift"[\s\S]*?<\/g><g class="pb-auswahl"\/>/, '<g class="pb-auswahl"/>');
  await seite.setContent(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#fff}#f{position:relative;width:${l.breite}px;height:${l.hoehe}px;overflow:hidden}</style></head><body><div id="f">${ohneSchrift}</div></body></html>`);
  await seite.waitForTimeout(150);
  const png = await seite.screenshot({ type: "png" });
  return png;
}
async function vergleiche(pngA, pngB, dx, dy) {
  // Beide PNG in einer Leinwand dekodieren und den gemeinsamen Teil vergleichen
  return seite.evaluate(async ({ a, b, dx, dy }) => {
    const lade = (b64) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = "data:image/png;base64," + b64; });
    const [ia, ib] = await Promise.all([lade(a), lade(b)]);
    const w = ia.width, h = ia.height;
    const daten = (img) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.drawImage(img, 0, 0); return x.getImageData(0, 0, w, h).data; };
    const A = daten(ia), Bd = daten(ib);
    const DX = 2 * dx, DY = 2 * dy;
    let anders = 0, gesamt = 0, summe = 0;
    // Rand von 4 Gerätepixeln weglassen
    for (let y = 4; y < h - 4; y++) {
      const yb = y + DY;
      if (yb < 4 || yb >= h - 4) continue;
      for (let x = 4; x < w - 4; x++) {
        const xb = x + DX;
        if (xb < 4 || xb >= w - 4) continue;
        const ia4 = (y * w + x) * 4, ib4 = (yb * w + xb) * 4;
        const d = Math.max(Math.abs(A[ia4] - Bd[ib4]), Math.abs(A[ia4 + 1] - Bd[ib4 + 1]), Math.abs(A[ia4 + 2] - Bd[ib4 + 2]));
        gesamt++;
        summe += d;
        if (d > 8) anders++;
      }
    }
    return { anteil: anders / gesamt, mittel: summe / gesamt, gesamt };
  }, { a: pngA.toString("base64"), b: pngB.toString("base64"), dx, dy });
}

const zeilen = [];
for (const [koernung, stil] of [["aus", "skizze"], ["leicht", "skizze"], ["filter", "skizze"], ["filter", "sauber"]]) {
  for (const [dx, dy] of [[37, -23], [-60, 41], [1, 0]]) {
    const plan = pd.planAusGarten(B.beispielGarten());
    const fit = pb.eingepassteAnsicht(plan, l);
    const a1 = { s: fit.s * 3, ox: Math.round(fit.ox * 3 - l.breite), oy: Math.round(fit.oy * 3 - l.hoehe) };
    const a2 = { s: a1.s, ox: a1.ox + dx, oy: a1.oy + dy };
    const r1 = pb.zeichnePlan(plan, { stil, ansicht: a1, breite: l.breite, hoehe: l.hoehe, etikettRahmen: rahmen, koernung });
    const r2 = pb.zeichnePlan(plan, { stil, ansicht: a2, breite: l.breite, hoehe: l.hoehe, etikettRahmen: rahmen, koernung });
    const p1 = await pixel(r1.svg), p2 = await pixel(r2.svg);
    if (dx === 37) {
      writeFileSync(new URL(`bilder/r4-${stil}-${koernung}-a1.png`, import.meta.url), p1);
      writeFileSync(new URL(`bilder/r4-${stil}-${koernung}-a2.png`, import.meta.url), p2);
    }
    const v = await vergleiche(p1, p2, dx, dy);
    const zeile = `${stil.padEnd(6)} Körnung ${koernung.padEnd(6)} verschoben um (${dx}, ${dy}) px: ${(v.anteil * 100).toFixed(2)} % der Pixel weichen um mehr als 8 ab (mittlere Abweichung ${v.mittel.toFixed(2)})`;
    console.log(zeile);
    zeilen.push(zeile);
  }
}
await browser.close();
