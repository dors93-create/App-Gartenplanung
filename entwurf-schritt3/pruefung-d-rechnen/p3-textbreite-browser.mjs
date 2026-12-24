// =========================================================================
// Prüfung D (Zeichnen) – p3: Schätzt textBreite (planblatt.js) die Breite
// der Etiketten so, wie der Browser sie setzt?
// Für jedes Etikett rechnet der Setzer mit w = textBreite + 4 px. Ist der
// gesetzte Text im Browser breiter als das, ragt er aus seinem Kasten –
// dann können sich Etiketten doch überdecken.
// Gemessen in Chromium (getComputedTextLength) mit den Schriften der App;
// Emojis kommen hier aus „Noto Color Emoji“, andere Schriften aus der
// Ersatzschrift des Systems (am iPhone andere – dort nur Hinweis).
// Nur lesen. Aufruf: node p3-textbreite-browser.mjs
// =========================================================================
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 };
const q = (p) => new URL(p, import.meta.url).href;
const pb = await import(q("../../src/planblatt.js"));
const pd = await import(q("../../src/plandaten.js"));
const bs = await import(q("../../src/beschriftung.js"));
const W = await import(q("./werkzeug-browser.mjs"));

const NAMEN = {
  "Kräuterbeet": "Kräuterbeet · 12 m²",
  "lang (20 Zeichen)": bs.kurzName("Kräuterspirale am Südhang hinten") + " · 12 m²",
  "breite Buchstaben": "WWWWWWWWWWWWWWWWWWWW · 12 m²",
  "Ziffern": "Gemüsebeet 2024 · 1.234 m²",
  "Durchmesser Ø": "Apfelbaum · Ø 6,5 m",
  "Durchmesser ⌀ (falls F3 nein)": "Apfelbaum · ⌀ 6,5 m",
  "3 Emojis (A16)": "🇩🇪 👨‍👩‍👧 👍🏽 Beet · 32 m²",
  "20 Rosen-Emojis": "🌹".repeat(20) + " · 4 m²",
  "20 Flaggen": "🇩🇪".repeat(20) + " · 4 m²",
  "20 Familien": "👨‍👩‍👧".repeat(20) + " · 4 m²",
  "Text-Emoji ☀ ❤": "☀ Sonnenbeet ❤ · 9 m²",
  "Türkisch": "Güzel çiçek bahçesi · 9 m²",
  "Polnisch": "Łąka przy płocie · 9 m²",
  "Kyrillisch": "Клумба у забора · 9 m²",
  "Griechisch": "Ελιά στον κήπο · 9 m²",
  "Vietnamesisch (Akzente)": "Vườn rau của bà · 9 m²",
  "Chinesisch": "日本庭园菜地 · 9 m²",
};
const FAELLE = [];
for (const stil of ["skizze", "sauber"]) {
  const [groesse, gewicht] = pd.STANDARD.schrift[stil].etikett;
  for (const [name, text] of Object.entries(NAMEN)) FAELLE.push({ stil, name, text, groesse, gewicht, familie: pd.STANDARD.schrift[stil].familie, schaetzung: pb.textBreite(text, stil, [groesse, gewicht]) });
}
const browser = await W.oeffneBrowser();
const seite = await browser.newPage({ viewport: { width: 1200, height: 800 } });
await W.zeigeUndMiss(browser, "<svg/>", { breite: 10, hoehe: 10 }); // Schriften einmal laden (Probe)
// Eine Seite mit allen Texten (gleiche Schrift-Angaben wie das Planblatt)
const { readFileSync } = await import("node:fs");
const quelltext = readFileSync(new URL("./werkzeug-browser.mjs", import.meta.url), "utf8");
const css = quelltext.match(/const SCHRIFTEN = `([\s\S]*?)`;/)[1];
const nm = new URL("../../node_modules/", import.meta.url);
const font = (pfad) => "data:font/woff2;base64," + readFileSync(new URL(pfad, nm)).toString("base64");
const cssFertig = css.replace(/\$\{font\("([^"]+)"\)\}/g, (_, p) => font(p));
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="${FAELLE.length * 30 + 20}">` + FAELLE.map((f, i) => `<text x="10" y="${30 + i * 30}" font-family='${f.familie}' font-size="${f.groesse}" font-weight="${f.gewicht}" stroke="#fff" stroke-width="3" paint-order="stroke">${f.text.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</text>`).join("") + "</svg>";
await seite.setContent(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>${cssFertig} body{margin:0}</style></head><body>${svg}</body></html>`);
await seite.evaluate(async () => { await document.fonts.ready; for (const f of ['500 19px "Caveat Variable"', '500 12.5px "Geist Variable"']) await document.fonts.load(f, "AäØ²·…"); });
await seite.waitForTimeout(100);
const breiten = await seite.evaluate(() => [...document.querySelectorAll("text")].map((t) => t.getComputedTextLength()));
await browser.close();
console.log("Stil    | Text                              | geschätzt | Browser | Kasten (+4) reicht?");
let zuSchmal = 0;
FAELLE.forEach((f, i) => {
  const b = breiten[i], kasten = f.schaetzung + 4;
  const ok = b <= kasten + 1e-6;
  if (!ok) zuSchmal++;
  console.log(`${f.stil.padEnd(7)} | ${f.name.padEnd(33)} | ${f.schaetzung.toFixed(1).padStart(8)} | ${b.toFixed(1).padStart(7)} | ${ok ? "ja" : "NEIN, " + (b - kasten).toFixed(1) + " px zu schmal"}`);
});
console.log(`zu schmal: ${zuSchmal} von ${FAELLE.length}`);
