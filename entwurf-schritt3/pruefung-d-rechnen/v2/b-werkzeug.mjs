// Prüfung D (Rechnen), zweiter Versuch – Hilfsmittel für den Browser:
// ein fertiges Plan-SVG in Chromium zeigen (ohne Server, ohne Netz: die
// Schriften Caveat und Geist kommen als data:-Adressen aus node_modules),
// fotografieren (Pixeldichte 2) und die Texte genau nachmessen:
// getBBox() jedes <text> in seinen eigenen Koordinaten, dazu seine Drehung
// – daraus das gedrehte Rechteck in Bildpunkten der Planfläche.
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";

const kandidaten = ["/opt/node-tools/node_modules/", "/usr/local/lib/node_modules_global/"];
const basis = kandidaten.find((p) => existsSync(p + "playwright"));
const require = createRequire(basis);
const { chromium } = require("playwright");
const NM = new URL("../../../node_modules/", import.meta.url);
const font = (pfad) => "data:font/woff2;base64," + readFileSync(new URL(pfad, NM)).toString("base64");
const LATEIN = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";
const LATEIN_EXT = "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF";
const KYRILL = "U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116";
const ff = (fam, gew, datei, bereich) => `@font-face{font-family:"${fam}";font-weight:${gew};src:url(${font(datei)}) format("woff2");unicode-range:${bereich}}`;
export const SCHRIFTEN = [
  ff("Caveat Variable", "400 700", "@fontsource-variable/caveat/files/caveat-latin-wght-normal.woff2", LATEIN),
  ff("Caveat Variable", "400 700", "@fontsource-variable/caveat/files/caveat-latin-ext-wght-normal.woff2", LATEIN_EXT),
  ff("Caveat Variable", "400 700", "@fontsource-variable/caveat/files/caveat-cyrillic-wght-normal.woff2", KYRILL),
  ff("Geist Variable", "100 900", "@fontsource-variable/geist/files/geist-latin-wght-normal.woff2", LATEIN),
  ff("Geist Variable", "100 900", "@fontsource-variable/geist/files/geist-latin-ext-wght-normal.woff2", LATEIN_EXT),
  ff("Geist Variable", "100 900", "@fontsource-variable/geist/files/geist-cyrillic-wght-normal.woff2", KYRILL),
].join("\n");

export async function oeffneBrowser() {
  return chromium.launch({ args: ["--host-resolver-rules=MAP * ~NOTFOUND", "--no-proxy-server"] });
}

// Zeigt das SVG (Planfläche breite × hoehe) und misst jedes <text> der
// Schrift-Ebene: { text, ecken: [[x,y]×4] } in Bildpunkten der Planfläche.
export async function zeigeUndMiss(browser, svg, { breite, hoehe, bild, ausschnitt } = {}) {
  const seite = await browser.newPage({ viewport: { width: breite, height: hoehe }, deviceScaleFactor: 2 });
  await seite.setContent(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>${SCHRIFTEN} html,body{margin:0;background:#fff} #f{position:relative;width:${breite}px;height:${hoehe}px;overflow:hidden}</style></head><body><div id="f">${svg}</div></body></html>`);
  await seite.evaluate(async () => {
    for (const f of ['500 19px "Caveat Variable"', '500 16px "Caveat Variable"', '500 15.5px "Caveat Variable"', '500 12.5px "Geist Variable"', '500 11px "Geist Variable"', '400 11px "Geist Variable"']) await document.fonts.load(f);
    await document.fonts.ready;
  });
  await seite.waitForTimeout(100);
  const texte = await seite.evaluate(() => {
    const f = document.getElementById("f").getBoundingClientRect();
    return [...document.querySelectorAll("g.pb-schrift text")].map((t) => {
      const b = t.getBBox();
      const m = t.getScreenCTM();
      const p = (x, y) => { const q = new DOMPoint(x, y).matrixTransform(m); return [q.x - f.left, q.y - f.top]; };
      return { text: t.textContent, ecken: [p(b.x, b.y), p(b.x + b.width, b.y), p(b.x + b.width, b.y + b.height), p(b.x, b.y + b.height)] };
    });
  });
  if (bild) await seite.screenshot({ path: bild, ...(ausschnitt ? { clip: ausschnitt } : {}) });
  await seite.close();
  return { texte };
}

// Überdecken sich zwei konvexe Vierecke? (Trennachsen-Satz) Rückgabe: die
// Tiefe der Überdeckung in Bildpunkten (kleinste Eindringtiefe) oder 0.
export function ueberdeckung(a, b) {
  let tiefe = Infinity;
  for (const poly of [a, b]) {
    for (let i = 0; i < 4; i++) {
      const p = poly[i], q = poly[(i + 1) % 4];
      const n = [q[1] - p[1], p[0] - q[0]], l = Math.hypot(...n) || 1;
      const proj = (pp) => pp.map(([x, y]) => (x * n[0] + y * n[1]) / l);
      const pa = proj(a), pb = proj(b);
      const o = Math.min(Math.max(...pa), Math.max(...pb)) - Math.max(Math.min(...pa), Math.min(...pb));
      if (o <= 0) return 0;
      tiefe = Math.min(tiefe, o);
    }
  }
  return tiefe;
}
