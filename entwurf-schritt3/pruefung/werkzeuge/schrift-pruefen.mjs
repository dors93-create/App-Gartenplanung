// =========================================================================
// Prüfung Schritt 3 – Schriftzeichen und Textbreiten im Browser
// -------------------------------------------------------------------------
// 1. Zeichenabdeckung, unabhängig von der cmap-Auswertung des Bauplans:
//    Jedes Zeichen wird zweimal gemessen – mit „Caveat Variable, DejaVu Sans Mono“
//    und „Caveat Variable, Unifont“ (ebenso Geist; beide Ersatzschriften
//    enthalten ⌀ und ↑, laut fc-list). Gleiche Breite = das
//    Zeichen kommt aus der Schrift selbst, verschiedene = Ersatzschrift.
//    Die Schriften (woff2 aus den npm-Paketen, latin und latin-ext) sind als
//    data:-Adressen eingebettet – kein Server, kein Netz.
// 2. Textbreite: Breite im Browser (SVG getComputedTextLength) gegen die
//    Schätzung textBreite() aus zeichnen/planblatt.js (Tabelle
//    schriftmasse.js), Schriftgrößen wie im Bauplan (STANDARD.schrift):
//    Skizze 19 px/500, Sauber 12,5 px/500. Emojis kommen hier aus
//    Noto Color Emoji (Linux) – am iPhone aus Apple Color Emoji.
// Aufruf: node werkzeuge/schrift-pruefen.mjs → messungen/schrift-pruefen.txt
// =========================================================================
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("/opt/node-tools/node_modules/playwright");
const HIER = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const E = path.join(HIER, "..");
const IST3 = path.join(E, "..");
const pb = await import(path.join(E, "zeichnen/planblatt.js"));

const b64 = (p) => readFileSync(p).toString("base64");
const cav = path.join(E, "zeichnen/node_modules/@fontsource-variable/caveat/files");
const gei = path.join(IST3, "node_modules/@fontsource-variable/geist/files");
const LATIN = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";
const LATIN_EXT = "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF";
const face = (fam, datei, gew, range) => `@font-face{font-family:"${fam}";font-weight:${gew};src:url(data:font/woff2;base64,${b64(datei)}) format("woff2");unicode-range:${range}}`;
const css = [
  face("Caveat Variable", path.join(cav, "caveat-latin-wght-normal.woff2"), "400 700", LATIN),
  face("Caveat Variable", path.join(cav, "caveat-latin-ext-wght-normal.woff2"), "400 700", LATIN_EXT),
  face("Geist Variable", path.join(gei, "geist-latin-wght-normal.woff2"), "100 900", LATIN),
  face("Geist Variable", path.join(gei, "geist-latin-ext-wght-normal.woff2"), "100 900", LATIN_EXT),
].join("\n");

const ZEICHEN = ["⌀", "Ø", "ø", "²", "·", "…", "–", "×", "°", "„", "“", "ß", "ş", "ğ", "ı", "ł", "ć", "ž", "↑", "≈"];
const TEXTE = [
  "Kräuterbeet · 12 m²", "Nachbarbaum · Ø 7 m", "Überdachung · 18 m²", "noch offen · 141 m²",
  "🍓 Erdbeeren · 6 m²", "👨‍🌾 Opas Beet · 9 m²", "🇩🇪🇹🇷 Fahnenmast · 2 m²", "👍🏽 Gülşen · Ø 4 m",
  "Łukasz’ Ecke · 3 m²", "Ağaç · Ø 5 m", "WWWWWWWWWWWWWWWWWWW… · 9 m²", "iiiiiiiiiiiiiiiiiii… · 9 m²",
];
const STILE = { skizze: { fam: "Caveat Variable", masse: "caveat", gr: 19, gew: 500 }, sauber: { fam: "Geist Variable", masse: "geist", gr: 12.5, gew: 500 } };

const browser = await chromium.launch();
const seite = await browser.newPage();
await seite.setContent(`<!doctype html><meta charset="utf-8"><style>${css}</style><svg id="s" width="2000" height="200"><text id="t" x="0" y="50"></text></svg>`);
await seite.evaluate(async () => {
  for (const f of ['500 19px "Caveat Variable"', '500 12.5px "Geist Variable"']) {
    await document.fonts.load(f, "abcÄş"); // latin und latin-ext
  }
});
const miss = (text, familie, gr, gew) =>
  seite.evaluate(({ text, familie, gr, gew }) => {
    const t = document.getElementById("t");
    t.setAttribute("font-family", familie); t.setAttribute("font-size", gr); t.setAttribute("font-weight", gew);
    t.textContent = text;
    return t.getComputedTextLength();
  }, { text, familie, gr, gew });

const zeilen = [`Schriftzeichen und Textbreiten, Chromium ${browser.version()} – ${new Date().toISOString()}`, "", "1. Zeichenabdeckung (gleich = aus der Schrift, verschieden = Ersatzschrift)"];
for (const [name, fam] of [["Caveat", "Caveat Variable"], ["Geist", "Geist Variable"]]) {
  const teile = [];
  for (const z of ZEICHEN) {
    // Beide Ersatzschriften enthalten ⌀, ↑ usw. (fc-list), sind aber verschieden breit:
    const a = await miss(z, `"${fam}", "DejaVu Sans Mono"`, 40, 500);
    const b = await miss(z, `"${fam}", "Unifont"`, 40, 500);
    teile.push(`${z} ${Math.abs(a - b) < 0.01 ? "Schrift" : "ERSATZ"}`);
  }
  zeilen.push(`  ${name}: ${teile.join(" · ")}`);
}
zeilen.push("", "2. Textbreite: Browser gegen Tabelle (textBreite aus planblatt.js), Abweichung = Tabelle/Browser − 1");
for (const [stil, s] of Object.entries(STILE)) {
  zeilen.push(`  ${stil} (${s.fam} ${s.gr} px, ${s.gew}):`);
  for (const text of TEXTE) {
    const browserBreite = await miss(text, `"${s.fam}", sans-serif`, s.gr, s.gew);
    const tabelle = pb.textBreite(text, s.masse, s.gr, s.gew);
    const abw = tabelle / browserBreite - 1;
    zeilen.push(`    ${text.padEnd(30)} Browser ${browserBreite.toFixed(1).padStart(6)} px  Tabelle ${tabelle.toFixed(1).padStart(6)} px  ${(abw * 100 >= 0 ? "+" : "") + (abw * 100).toFixed(1)} %${abw < -0.02 ? "   ← zu schmal geschätzt" : ""}`);
  }
}
await browser.close();
const text = zeilen.join("\n") + "\n";
writeFileSync(path.join(HIER, "messungen/schrift-pruefen.txt"), text);
process.stdout.write(text);
