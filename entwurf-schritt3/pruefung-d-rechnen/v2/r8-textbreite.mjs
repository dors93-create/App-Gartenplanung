// Prüfung D (Rechnen), zweiter Versuch – r8: Reicht der Kasten, mit dem das
// Planblatt ein Etikett setzt (textBreite + 4 px), für die Breite, die der
// Browser wirklich zeichnet? Namen in verschiedenen Schriften, mit Emojis,
// sehr lang. Gemessen: getBBox().width des <text> in Chromium mit Caveat
// bzw. Geist (Zeichen, die einer Schrift fehlen, kommen aus einer
// Ersatzschrift des Systems).
// Nur lesen. Aufruf: node r8-textbreite.mjs
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 };
const q = (p) => new URL(p, import.meta.url).href;
const pb = await import(q("../../../src/planblatt.js"));
const pd = await import(q("../../../src/plandaten.js"));
const bs = await import(q("../../../src/beschriftung.js"));
const W = await import(q("./b-werkzeug.mjs"));

const NAMEN = {
  "Deutsch": "Kräuterbeet",
  "breite Buchstaben (20)": "WWWWMMMMWWWWMMMMWWWW",
  "lang (gekürzt)": "Staudenbeet am Südhang hinter der Garage",
  "Emoji 3 (A16)": "🇩🇪 👨‍👩‍👧 👍🏽 Beet",
  "Emoji 19 Rosen": "🌹".repeat(25),
  "Tasten-Emoji 1️⃣2️⃣3️⃣": "Beet 1️⃣2️⃣3️⃣",
  "Text-Emoji ☀ ❤": "Sonnenbeet ☀ ❤",
  "Türkisch": "Gül bahçesi şık",
  "Polnisch": "Łąka przy płocie",
  "Russisch": "Огород у забора",
  "Griechisch": "Ελιά της γιαγιάς",
  "Arabisch": "حديقة الورود",
  "Chinesisch": "玫瑰花坛和菜园",
  "Hindi": "गुलाब का बगीचा",
};
const browser = await W.oeffneBrowser();
const seite = await browser.newPage({ viewport: { width: 900, height: 200 }, deviceScaleFactor: 2 });
await seite.setContent(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>${W.SCHRIFTEN} body{margin:0}</style></head><body><svg id="s" xmlns="http://www.w3.org/2000/svg" width="900" height="200"></svg></body></html>`);
await seite.evaluate(async () => { for (const f of ['500 19px "Caveat Variable"', '500 12.5px "Geist Variable"']) await document.fonts.load(f); await document.fonts.ready; });
const zeilen = [];
let zuSchmal = 0, gesamt = 0;
for (const [stil, familie, [g, gew]] of [["skizze", pd.STANDARD.schrift.skizze.familie, pd.STANDARD.schrift.skizze.etikett], ["sauber", pd.STANDARD.schrift.sauber.familie, pd.STANDARD.schrift.sauber.etikett]]) {
  for (const [art, name] of Object.entries(NAMEN)) {
    const text = `${bs.kurzName(name)} · 12 m²`;
    const kasten = pb.textBreite(text, stil, [g, gew]) + 4;
    const echt = await seite.evaluate(({ text, familie, g, gew }) => {
      const s = document.getElementById("s");
      s.innerHTML = "";
      const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
      t.setAttribute("x", "10"); t.setAttribute("y", "100"); t.setAttribute("font-family", familie); t.setAttribute("font-size", g); t.setAttribute("font-weight", gew);
      t.textContent = text;
      s.appendChild(t);
      return t.getBBox().width;
    }, { text, familie, g, gew });
    gesamt++;
    const fehlt = echt - kasten;
    if (fehlt > 0) zuSchmal++;
    zeilen.push(`${stil.padEnd(6)} ${art.padEnd(24)} Kasten ${kasten.toFixed(1).padStart(6)} px, gezeichnet ${echt.toFixed(1).padStart(6)} px${fehlt > 0 ? `  → ${fehlt.toFixed(1)} px BREITER als der Kasten` : ""}`);
  }
}
await browser.close();
console.log(zeilen.join("\n"));
console.log(`\n${zuSchmal} von ${gesamt} Etiketten zeichnet der Browser breiter als den Kasten, mit dem das Planblatt sie setzt`);
