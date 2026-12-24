// =========================================================================
// Schriftmaße erzeugen – einmalig, nicht Teil der App
// -------------------------------------------------------------------------
// Das Planblatt rechnet ohne Browser (planblatt.js). Um Etiketten so zu
// setzen, dass sie sich nicht überdecken, muss es wissen, wie breit ein Text
// wird. Dieses Werkzeug misst dafür in Chromium jedes Zeichen der beiden
// Schriften aus (Caveat für die Skizze, Geist für „Sauber“) und schreibt die
// Breiten als kleine Tabelle nach schriftmasse.js.
//
// Gemessen wird mit genau den Schriftdateien, die die App ausliefert (aus
// node_modules). Die Seite kommt nicht aus dem Netz: Playwright beantwortet
// die Anfragen selbst (page.route) – es läuft kein Server.
//
// Aufruf (im Ordner zeichnen):  node werkzeuge/schriftmasse-erzeugen.cjs
// =========================================================================
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ORDNER = path.join(__dirname, "..");
const IST3 = path.join(ORDNER, "..", "..");
const DATEIEN = {
  "/caveat-latin.woff2": path.join(ORDNER, "node_modules/@fontsource-variable/caveat/files/caveat-latin-wght-normal.woff2"),
  "/caveat-latin-ext.woff2": path.join(ORDNER, "node_modules/@fontsource-variable/caveat/files/caveat-latin-ext-wght-normal.woff2"),
  "/geist-latin.woff2": path.join(IST3, "node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2"),
  "/geist-latin-ext.woff2": path.join(IST3, "node_modules/@fontsource-variable/geist/files/geist-latin-ext-wght-normal.woff2"),
};

// Welche Zeichen: alles Druckbare aus ASCII und Latin-1 (mit ä, ö, ü, ß),
// dazu Satzzeichen, die in Namen und Etiketten vorkommen („“ – … · ⌀ ² €).
const ZEICHEN = [];
for (let c = 32; c <= 126; c++) ZEICHEN.push(c);
for (let c = 160; c <= 255; c++) ZEICHEN.push(c);
for (let c = 0x2010; c <= 0x2027; c++) ZEICHEN.push(c);
ZEICHEN.push(0x0152, 0x0153, 0x0160, 0x0161, 0x0178, 0x017d, 0x017e, 0x2030, 0x2032, 0x2033, 0x20ac, 0x2122, 0x2190, 0x2191, 0x2192, 0x2193, 0x2212, 0x2300);

// Welche Schnitte das Planblatt benutzt.
const SCHNITTE = [
  { name: "caveat", familie: "Caveat Variable", gewichte: [400, 500, 700] },
  { name: "geist", familie: "Geist Variable", gewichte: [400, 500, 600] },
];

const SEITE = `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: "Caveat Variable"; font-weight: 400 700; src: url(/caveat-latin.woff2) format("woff2-variations"); unicode-range: U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD; }
@font-face { font-family: "Caveat Variable"; font-weight: 400 700; src: url(/caveat-latin-ext.woff2) format("woff2-variations"); unicode-range: U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF; }
@font-face { font-family: "Geist Variable"; font-weight: 100 900; src: url(/geist-latin.woff2) format("woff2-variations"); unicode-range: U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD; }
@font-face { font-family: "Geist Variable"; font-weight: 100 900; src: url(/geist-latin-ext.woff2) format("woff2-variations"); unicode-range: U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF; }
</style><body>Messung</body>`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.route("http://schriften.test/**", (route) => {
    const pfad = new URL(route.request().url()).pathname;
    if (pfad === "/" || pfad === "/index.html") return route.fulfill({ body: SEITE, contentType: "text/html" });
    const datei = DATEIEN[pfad];
    if (!datei) return route.fulfill({ status: 404, body: "" });
    return route.fulfill({ body: fs.readFileSync(datei), contentType: "font/woff2" });
  });
  await page.goto("http://schriften.test/");
  const ergebnis = await page.evaluate(async ({ ZEICHEN, SCHNITTE }) => {
    // Alle Schnitte laden (sonst misst der Browser die Ersatzschrift)
    const laden = [];
    for (const s of SCHNITTE) for (const g of s.gewichte) {
      laden.push(document.fonts.load(`${g} 40px "${s.familie}"`, "AaÄß·…"), document.fonts.load(`${g} 40px "${s.familie}"`, "ĀŒ"));
    }
    await Promise.all(laden);
    const ctx = document.createElement("canvas").getContext("2d");
    // Die Bereiche aus den @font-face-Regeln oben (latin und latin-ext).
    const BEREICHE = [[0x0, 0xff], [0x131, 0x131], [0x152, 0x153], [0x2bb, 0x2bc], [0x2c6, 0x2c6], [0x2da, 0x2da], [0x2dc, 0x2dc],
      [0x304, 0x304], [0x308, 0x308], [0x329, 0x329], [0x2000, 0x206f], [0x20ac, 0x20ac], [0x2122, 0x2122], [0x2191, 0x2191],
      [0x2193, 0x2193], [0x2212, 0x2212], [0x2215, 0x2215], [0xfeff, 0xfeff], [0xfffd, 0xfffd], [0x100, 0x2ba], [0x2bd, 0x2c5],
      [0x2c7, 0x2cc], [0x2ce, 0x2d7], [0x2dd, 0x2ff], [0x1d00, 0x1dbf], [0x1e00, 0x1e9f], [0x1ef2, 0x1eff], [0x20a0, 0x20c0],
      [0x2113, 0x2113], [0x2c60, 0x2c7f], [0xa720, 0xa7ff]];
    const imBereich = (code) => BEREICHE.some(([von, bis]) => code >= von && code <= bis);
    const breite = (text, schrift) => { ctx.font = schrift; return ctx.measureText(text).width; };
    const tabelle = {};
    const fehlend = {};
    for (const s of SCHNITTE) {
      for (const g of s.gewichte) {
        const schluessel = s.name + g;
        tabelle[schluessel] = {};
        fehlend[schluessel] = [];
        for (const code of ZEICHEN) {
          const z = String.fromCodePoint(code);
          // Fehlt das Zeichen in der Schrift, nimmt der Browser eine
          // Ersatzschrift – dann hängt die Breite davon ab, welche. Zwei
          // verschiedene Ersatzschriften verraten es.
          // Zeichen außerhalb der Bereiche der Schriftdateien (unicode-range)
          // nimmt der Browser immer aus einer Ersatzschrift – etwa „⌀“.
          if (!imBereich(code)) { fehlend[schluessel].push(z); continue; }
          const a = breite(z, `${g} 1000px "${s.familie}", monospace`);
          const b = breite(z, `${g} 1000px "${s.familie}", serif`);
          if (Math.abs(a - b) > 0.5) { fehlend[schluessel].push(z); continue; }
          tabelle[schluessel][z] = Math.round(a);
        }
      }
    }
    return { tabelle, fehlend };
  }, { ZEICHEN, SCHNITTE });
  await browser.close();

  // Als ES-Modul schreiben: je Schnitt eine Zeichenkette aller Zeichen und
  // die Breiten in derselben Reihenfolge (Tausendstel der Schriftgröße).
  let js = `// =========================================================================
// Grünriss – Schriftmaße für das Planblatt (ERZEUGT, nicht von Hand ändern)
// -------------------------------------------------------------------------
// Erzeugt mit werkzeuge/schriftmasse-erzeugen.cjs aus den Schriftdateien, die
// die App ausliefert (Caveat Variable 5.3.1, Geist Variable). Je Schnitt:
// die gemessenen Zeichen und ihre Breite in Tausendstel der Schriftgröße
// (ohne Unterschneidung). Zeichen, die einer Schrift fehlen, stehen unter
// FEHLEND – der Browser nimmt für sie eine Ersatzschrift.
// =========================================================================
`;
  js += "export const BREITEN = {\n";
  for (const [schluessel, werte] of Object.entries(ergebnis.tabelle)) {
    const zeichen = Object.keys(werte);
    js += `  ${schluessel}: { zeichen: ${JSON.stringify(zeichen.join(""))}, breiten: [${zeichen.map((z) => werte[z]).join(",")}] },\n`;
  }
  js += "};\n";
  js += "export const FEHLEND = " + JSON.stringify(Object.fromEntries(Object.entries(ergebnis.fehlend).map(([k, v]) => [k, v.join("")]))) + ";\n";
  fs.writeFileSync(path.join(ORDNER, "schriftmasse.js"), js);
  console.log("geschrieben: schriftmasse.js");
  for (const [k, v] of Object.entries(ergebnis.fehlend)) console.log(k, "fehlt:", JSON.stringify(v.join("")));
  for (const [k, v] of Object.entries(ergebnis.tabelle)) console.log(k, "a:", v.a, "M:", v.M, "ä:", v["ä"], "·:", v["·"], "²:", v["²"], "⌀:", v["⌀"]);
})();
