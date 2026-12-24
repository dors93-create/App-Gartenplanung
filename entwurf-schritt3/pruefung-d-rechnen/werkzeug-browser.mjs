// =========================================================================
// Prüfung D – Hilfsmittel: ein fertiges Plan-SVG in Chromium zeigen,
// fotografieren (Pixeldichte 2) und die Texte nachmessen (getBBox, wie A16).
// Ohne Server und ohne Netz: Die Seite entsteht mit setContent, die
// Schriften Caveat und Geist kommen als data:-Adressen aus node_modules.
// =========================================================================
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire("/usr/local/lib/node_modules_global/");
const { chromium } = require("playwright");
const NM = new URL("../../node_modules/", import.meta.url);
const font = (pfad) => "data:font/woff2;base64," + readFileSync(new URL(pfad, NM)).toString("base64");
const SCHRIFTEN = `
@font-face { font-family: "Caveat Variable"; font-weight: 400 700; src: url(${font("@fontsource-variable/caveat/files/caveat-latin-wght-normal.woff2")}) format("woff2"); unicode-range: U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD; }
@font-face { font-family: "Caveat Variable"; font-weight: 400 700; src: url(${font("@fontsource-variable/caveat/files/caveat-latin-ext-wght-normal.woff2")}) format("woff2"); unicode-range: U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF; }
@font-face { font-family: "Geist Variable"; font-weight: 100 900; src: url(${font("@fontsource-variable/geist/files/geist-latin-wght-normal.woff2")}) format("woff2"); unicode-range: U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD; }
@font-face { font-family: "Geist Variable"; font-weight: 100 900; src: url(${font("@fontsource-variable/geist/files/geist-latin-ext-wght-normal.woff2")}) format("woff2"); unicode-range: U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF; }
@font-face { font-family: "Caveat Variable"; font-weight: 400 700; src: url(${font("@fontsource-variable/caveat/files/caveat-cyrillic-wght-normal.woff2")}) format("woff2"); unicode-range: U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116; }
@font-face { font-family: "Geist Variable"; font-weight: 100 900; src: url(${font("@fontsource-variable/geist/files/geist-cyrillic-wght-normal.woff2")}) format("woff2"); unicode-range: U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116; }`;

export async function oeffneBrowser() {
  return chromium.launch({ args: ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost", "--no-proxy-server"] });
}

// Zeigt ein SVG der Planfläche (breite × hoehe) und misst die Texte.
// Rückgabe: { texte: [{ text, x1, y1, x2, y2 }] } in Bildpunkten der Planfläche
export async function zeigeUndMiss(browser, svg, { breite, hoehe, bild, rahmen } = {}) {
  const seite = await browser.newPage({ viewport: { width: breite, height: hoehe }, deviceScaleFactor: 2 });
  const rahmenHtml = rahmen ? `<div style="position:absolute;left:${rahmen.x1}px;top:${rahmen.y1}px;width:${rahmen.x2 - rahmen.x1}px;height:${rahmen.y2 - rahmen.y1}px;outline:1px dashed rgba(200,0,0,.35);pointer-events:none"></div>` : "";
  await seite.setContent(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>${SCHRIFTEN} html,body{margin:0;background:#fff} #f{position:relative;width:${breite}px;height:${hoehe}px;overflow:hidden}</style></head><body><div id="f">${svg}${rahmenHtml}</div></body></html>`);
  await seite.evaluate(async () => { await document.fonts.ready; for (const f of ['500 19px "Caveat Variable"', '500 16px "Caveat Variable"', '500 12.5px "Geist Variable"', '500 11px "Geist Variable"']) await document.fonts.load(f); });
  await seite.waitForTimeout(80);
  const texte = await seite.evaluate(() => {
    const f = document.getElementById("f").getBoundingClientRect();
    return [...document.querySelectorAll("g.pb-schrift text")].map((t) => {
      const b = t.getBoundingClientRect(); // mit Drehung, ohne Halo
      return { text: t.textContent, x1: b.left - f.left, y1: b.top - f.top, x2: b.right - f.left, y2: b.bottom - f.top, w: t.getComputedTextLength() };
    });
  });
  if (bild) await seite.screenshot({ path: bild });
  await seite.close();
  return { texte };
}
