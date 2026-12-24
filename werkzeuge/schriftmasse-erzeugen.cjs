// =========================================================================
// Schriftmaße erzeugen: die Tabelle src/schriftmasse.js (Planansicht)
// -------------------------------------------------------------------------
// Die Planansicht setzt ihre Etiketten so, dass sie sich nicht überdecken.
// Dafür muss sie wissen, wie breit ein Text wird – auch in Node, wo es keine
// Schriften gibt (die Tests rechnen ohne Browser). Darum steht die Breite
// jedes Zeichens in einer Tabelle: je Schnitt der Handschrift Caveat (Skizze,
// Gewicht 400/500/700) und der Schrift Geist (Sauber, Gewicht 400/500/600).
//
// Dieses Werkzeug erzeugt die Tabelle neu – aus genau den Schriftdateien der
// npm-Pakete (node_modules/@fontsource-variable/caveat und …/geist):
//   1. Welche Zeichen hat die Schrift? Das steht in der Zeichentabelle
//      („cmap“) jeder woff2-Datei. Gezählt wird ein Zeichen nur, wenn eine
//      Datei es hat UND die CSS des Pakets diese Datei für das Zeichen lädt
//      („unicode-range“) – sonst nimmt der Browser es aus einer Ersatzschrift
//      (so etwa „⌀“: Es fehlt beiden Schriften).
//   2. Wie breit ist es? Gemessen im vorinstallierten Chromium (Playwright)
//      mit denselben Dateien und Regeln wie in der App – bei 1000 px
//      Schriftgröße, also in Tausendsteln der Schriftgröße, ohne
//      Unterschneidung. Die Seite kommt nicht aus dem Netz und von keinem
//      Server: Playwright beantwortet die Anfragen selbst.
//
// Neu ausführen, wenn sich die Fassung einer Schrift ändert (die Tests
// merken das: tests/plandaten.test.mjs vergleicht die Fassung in der
// Tabelle mit der installierten):
//   node werkzeuge/schriftmasse-erzeugen.cjs            schreibt die Tabelle
//   node werkzeuge/schriftmasse-erzeugen.cjs --pruefen  vergleicht nur
// Vorher müssen beide Pakete installiert sein (bis zum Einbau mit
//   npm install --no-save roughjs@4.6.6 @fontsource-variable/caveat@5.3.1).
// =========================================================================
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const { chromium } = require("playwright");

const PROJEKT = path.join(__dirname, "..");
const ZIEL = path.join(PROJEKT, "src", "schriftmasse.js");
const NUR_PRUEFEN = process.argv.includes("--pruefen");

// Die beiden Schriften und ihre Schnitte (Gewichte), wie planblatt.js sie
// benutzt. „kurz“ ist der Anfang der Schlüssel in der Tabelle (caveat400 …).
const SCHRIFTEN = [
  { kurz: "caveat", paket: "@fontsource-variable/caveat", gewichte: [400, 500, 700] },
  { kurz: "geist", paket: "@fontsource-variable/geist", gewichte: [400, 500, 600] },
];

// Welche Zeichen in die Tabelle sollen: alles Druckbare aus ASCII,
// Latin-1 (ä, ö, ü, ß, Ø, ², ·, ×, ° …) und Latin Extended-A (Namen mit
// ł, ş, č, ő …), Striche, Anführungszeichen, „…“, „‹ ›“, dazu €, ™, Pfeile,
// das Minuszeichen und „⌀“ (es fehlt beiden Schriften – die Tabelle hält
// das unter FEHLEND fest). Dazu die kyrillische Schrift (Namen wie
// „Огород у забора“): Beide Schriften haben sie – fehlte sie in der
// Tabelle, würde ein solcher Name zu schmal geschätzt und überdeckte im
// Browser andere Etiketten (Prüfung D, Fund „Zeichen außerhalb der
// Breiten-Tabelle“). Nicht dabei ist der unsichtbare Trennstrich
// (U+00AD): Er hat keine Breite.
const ZEICHEN = [];
const bereich = (von, bis) => { for (let c = von; c <= bis; c++) ZEICHEN.push(c); };
bereich(0x20, 0x7e);
bereich(0xa0, 0xac);
bereich(0xae, 0xff);
bereich(0x100, 0x17f);
bereich(0x400, 0x45f); // Kyrillisch (Russisch, Ukrainisch, Bulgarisch, Serbisch …)
bereich(0x490, 0x491); // Ґ ґ (Ukrainisch)
bereich(0x2010, 0x2027);
bereich(0x2030, 0x203a);
ZEICHEN.push(0x20ac, 0x2116, 0x2122, 0x2190, 0x2191, 0x2192, 0x2193, 0x2212, 0x2300);

// -------------------------------------------------------------------------
// 1. Die CSS eines Pakets: je @font-face (nur aufrechte Schrift) die Datei,
//    die Gewichte und der unicode-range.
// -------------------------------------------------------------------------
function schriftRegeln(paket) {
  const ordner = path.join(PROJEKT, "node_modules", paket);
  const css = fs.readFileSync(path.join(ordner, "index.css"), "utf8");
  const regeln = [];
  for (const [, block] of css.matchAll(/@font-face\s*\{([^}]*)\}/g)) {
    const wert = (name) => ((block.match(new RegExp(name + "\\s*:\\s*([^;]+);")) || [])[1] || "").trim();
    if (wert("font-style") !== "normal") continue;
    const datei = (block.match(/url\(\.\/files\/([^)]+\.woff2)\)/) || [])[1];
    if (!datei) continue;
    const bereiche = wert("unicode-range").split(",").map((t) => {
      const [a, e] = t.trim().replace(/^U\+/i, "").split("-");
      return [parseInt(a, 16), parseInt(e || a, 16)];
    });
    regeln.push({
      familie: wert("font-family").replace(/^['"]|['"]$/g, ""),
      gewicht: wert("font-weight"),
      datei,
      pfad: path.join(ordner, "files", datei),
      bereiche,
    });
  }
  if (!regeln.length) throw new Error("Keine @font-face-Regeln gefunden in " + paket);
  const fassung = JSON.parse(fs.readFileSync(path.join(ordner, "package.json"), "utf8")).version;
  return { familie: regeln[0].familie, fassung, regeln };
}

// -------------------------------------------------------------------------
// 2. Die Zeichentabelle („cmap“) einer woff2-Datei: welche Zeichen sie hat.
//    woff2 = die Tabellen der Schrift, mit Brotli gepackt (in Node
//    eingebaut). Erst das Verzeichnis der Tabellen lesen, dann die cmap
//    entpacken und ihre Abschnitte im Format 4 bzw. 12 auswerten (so steht es
//    in den Spezifikationen von WOFF2 und OpenType).
// -------------------------------------------------------------------------
// Die Kürzel der Tabellen, die woff2 als Nummer 0–62 abkürzt.
const TABELLEN = ["cmap", "head", "hhea", "hmtx", "maxp", "name", "OS/2", "post", "cvt ", "fpgm", "glyf", "loca", "prep", "CFF ", "VORG", "EBDT", "EBLC", "gasp", "hdmx", "kern", "LTSH", "PCLT", "VDMX", "vhea", "vmtx", "BASE", "GDEF", "GPOS", "GSUB", "EBSC", "JSTF", "MATH", "CBDT", "CBLC", "COLR", "CPAL", "SVG ", "sbix", "acnt", "avar", "bdat", "bloc", "bsln", "cvar", "fdsc", "feat", "fmtx", "fvar", "gvar", "hsty", "just", "lcar", "mort", "morx", "opbd", "prop", "trak", "Zapf", "Silf", "Glat", "Gloc", "Feat", "Sill"];

function zeichenDerDatei(pfad) {
  const b = fs.readFileSync(pfad);
  if (b.toString("latin1", 0, 4) !== "wOF2") throw new Error("Keine woff2-Datei: " + pfad);
  const anzahl = b.readUInt16BE(12);
  let pos = 48; // hinter dem Kopf der Datei
  const zahl128 = () => { // „UIntBase128“: 7 Bit je Byte, höchstens 5 Bytes
    let wert = 0;
    for (let i = 0; i < 5; i++) {
      const byte = b[pos++];
      wert = wert * 128 + (byte & 0x7f);
      if (!(byte & 0x80)) return wert;
    }
    throw new Error("Zahl zu lang in " + pfad);
  };
  const verzeichnis = [];
  for (let i = 0; i < anzahl; i++) {
    const merkmale = b[pos++];
    let kuerzel = TABELLEN[merkmale & 0x3f];
    if ((merkmale & 0x3f) === 63) { kuerzel = b.toString("latin1", pos, pos + 4); pos += 4; }
    const umformung = merkmale >> 6;
    const laenge = zahl128();
    const umgeformt = kuerzel === "glyf" || kuerzel === "loca" ? umformung !== 3 : umformung !== 0;
    verzeichnis.push({ kuerzel, laenge: umgeformt ? zahl128() : laenge });
  }
  const entpackt = zlib.brotliDecompressSync(b.subarray(pos));
  let versatz = 0, cmap = null;
  for (const t of verzeichnis) {
    if (t.kuerzel === "cmap") cmap = entpackt.subarray(versatz, versatz + t.laenge);
    versatz += t.laenge;
  }
  if (!cmap) throw new Error("Keine Zeichentabelle in " + pfad);
  const da = new Set();
  const abschnitte = cmap.readUInt16BE(2);
  for (let i = 0; i < abschnitte; i++) {
    const start = cmap.readUInt32BE(4 + i * 8 + 4);
    const format = cmap.readUInt16BE(start);
    if (format === 4) {
      const segmente = cmap.readUInt16BE(start + 6) / 2;
      const enden = start + 14, anfaenge = enden + 2 * segmente + 2, deltas = anfaenge + 2 * segmente, versaetze = deltas + 2 * segmente;
      for (let s = 0; s < segmente; s++) {
        const ende = cmap.readUInt16BE(enden + 2 * s), anfang = cmap.readUInt16BE(anfaenge + 2 * s);
        const delta = cmap.readInt16BE(deltas + 2 * s), weiter = cmap.readUInt16BE(versaetze + 2 * s);
        for (let c = anfang; c <= ende && c !== 0xffff; c++) {
          let glyphe;
          if (weiter === 0) glyphe = (c + delta) & 0xffff;
          else {
            glyphe = cmap.readUInt16BE(versaetze + 2 * s + weiter + 2 * (c - anfang));
            if (glyphe) glyphe = (glyphe + delta) & 0xffff;
          }
          if (glyphe) da.add(c);
        }
      }
    } else if (format === 12) {
      const gruppen = cmap.readUInt32BE(start + 12);
      for (let g = 0; g < gruppen; g++) {
        const anfang = cmap.readUInt32BE(start + 16 + g * 12), ende = cmap.readUInt32BE(start + 20 + g * 12);
        for (let c = anfang; c <= ende; c++) da.add(c);
      }
    }
  }
  return da;
}

// Hat die Schrift das Zeichen – so, wie der Browser es sucht? (eine Datei,
// deren unicode-range es umfasst, hat es in ihrer Zeichentabelle)
function hatZeichen(schrift, code) {
  return schrift.regeln.some((r) => r.bereiche.some(([a, e]) => code >= a && code <= e) && r.zeichen.has(code));
}

// -------------------------------------------------------------------------
// 3. Messen im Browser
// -------------------------------------------------------------------------
async function messeBreiten(schriften) {
  const dateien = new Map(); // Adresse -> Pfad
  let css = "";
  for (const s of schriften) {
    for (const r of s.regeln) {
      const adresse = `/${s.kurz}/${r.datei}`;
      dateien.set(adresse, r.pfad);
      const bereiche = r.bereiche.map(([a, e]) => "U+" + a.toString(16) + (e !== a ? "-" + e.toString(16) : "")).join(",");
      css += `@font-face { font-family: "${s.familie}"; font-style: normal; font-weight: ${r.gewicht}; src: url(${adresse}) format("woff2-variations"); unicode-range: ${bereiche}; }\n`;
    }
  }
  const seite = `<!doctype html><meta charset="utf-8"><style>${css}</style><body>Schriftmaße</body>`;
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.route("http://schriften.test/**", (route) => {
      const pfad = new URL(route.request().url()).pathname;
      if (pfad === "/") return route.fulfill({ body: seite, contentType: "text/html" });
      if (dateien.has(pfad)) return route.fulfill({ body: fs.readFileSync(dateien.get(pfad)), contentType: "font/woff2" });
      return route.fulfill({ status: 404, body: "" });
    });
    await page.goto("http://schriften.test/");
    const aufgaben = schriften.map((s) => ({ kurz: s.kurz, familie: s.familie, gewichte: s.gewichte, zeichen: s.vorhanden }));
    return await page.evaluate(async (aufgaben) => {
      const ctx = document.createElement("canvas").getContext("2d");
      const breite = (z, schrift) => { ctx.font = schrift; return ctx.measureText(z).width; };
      const ergebnis = {};
      for (const a of aufgaben) {
        const text = a.zeichen.map((c) => String.fromCodePoint(c)).join("");
        for (const g of a.gewichte) {
          // Alle nötigen Dateien laden (sonst misst der Browser die Ersatzschrift)
          await document.fonts.load(`${g} 40px "${a.familie}"`, text);
          const werte = [], abweichend = [];
          for (const c of a.zeichen) {
            const z = String.fromCodePoint(c);
            const w1 = breite(z, `${g} 1000px "${a.familie}", monospace`);
            const w2 = breite(z, `${g} 1000px "${a.familie}", serif`);
            // Hat die Schrift das Zeichen, spielt die Ersatzschrift keine Rolle.
            if (Math.abs(w1 - w2) > 0.5) abweichend.push(z);
            werte.push(Math.round(w1));
          }
          ergebnis[a.kurz + g] = { werte, abweichend };
        }
      }
      return ergebnis;
    }, aufgaben);
  } finally {
    await browser.close();
  }
}

// -------------------------------------------------------------------------
// 4. Die Tabelle als ES-Modul
// -------------------------------------------------------------------------
function alsModul(schriften, gemessen) {
  const zeilen = [];
  zeilen.push("// =========================================================================");
  zeilen.push("// Grünriss – Schriftmaße für die Planansicht (ERZEUGT – nicht von Hand ändern)");
  zeilen.push("// -------------------------------------------------------------------------");
  zeilen.push("// Erzeugt mit werkzeuge/schriftmasse-erzeugen.cjs aus den Schriftdateien der");
  zeilen.push(`// npm-Pakete: ${schriften.map((s) => `${s.familie} ${s.fassung}`).join(" (Skizze) und ")} (Sauber).`);
  zeilen.push("// Je Schnitt (Schrift und Gewicht): die Zeichen, die die Schrift hat, und");
  zeilen.push("// ihre Breite in Tausendsteln der Schriftgröße (ohne Unterschneidung) – in");
  zeilen.push("// derselben Reihenfolge. Mit dieser Tabelle setzen der Test (Node, ohne");
  zeilen.push("// Schriften) und die App (Browser) die Etiketten gleich.");
  zeilen.push("// FEHLEND nennt die gewünschten Zeichen, die der Schrift fehlen: Sie kommen");
  zeilen.push("// im Browser aus einer Ersatzschrift (etwa „⌀“) – ihre Breite wird");
  zeilen.push("// geschätzt, ebenso die von Emojis.");
  zeilen.push("// Neu erzeugen, wenn sich die Fassung einer Schrift ändert:");
  zeilen.push("//   node werkzeuge/schriftmasse-erzeugen.cjs");
  zeilen.push("// =========================================================================");
  zeilen.push("");
  zeilen.push("// Die Schriften, aus denen die Tabelle stammt.");
  zeilen.push("export const SCHRIFTEN = {");
  for (const s of schriften) {
    zeilen.push(`  ${s.kurz}: { paket: ${JSON.stringify(s.paket)}, fassung: ${JSON.stringify(s.fassung)}, familie: ${JSON.stringify(s.familie)}, gewichte: [${s.gewichte.join(", ")}] },`);
  }
  zeilen.push("};");
  zeilen.push("");
  zeilen.push("export const BREITEN = {");
  for (const s of schriften) {
    const zeichen = s.vorhanden.map((c) => String.fromCodePoint(c)).join("");
    for (const g of s.gewichte) {
      zeilen.push(`  ${s.kurz}${g}: {`);
      zeilen.push(`    zeichen: ${JSON.stringify(zeichen)},`);
      zeilen.push(`    breiten: [${gemessen[s.kurz + g].werte.join(",")}],`);
      zeilen.push("  },");
    }
  }
  zeilen.push("};");
  zeilen.push("");
  zeilen.push("export const FEHLEND = {");
  for (const s of schriften) {
    const fehlend = s.fehlend.map((c) => String.fromCodePoint(c)).join("");
    for (const g of s.gewichte) zeilen.push(`  ${s.kurz}${g}: ${JSON.stringify(fehlend)},`);
  }
  zeilen.push("};");
  return zeilen.join("\n") + "\n";
}

// -------------------------------------------------------------------------
// Ablauf
// -------------------------------------------------------------------------
(async () => {
  const schriften = SCHRIFTEN.map((s) => {
    const css = schriftRegeln(s.paket);
    for (const r of css.regeln) r.zeichen = zeichenDerDatei(r.pfad);
    const schrift = { ...s, ...css };
    schrift.vorhanden = ZEICHEN.filter((c) => hatZeichen(schrift, c));
    schrift.fehlend = ZEICHEN.filter((c) => !hatZeichen(schrift, c));
    return schrift;
  });
  const gemessen = await messeBreiten(schriften);

  // Gegenprobe: Für ein Zeichen, das die Schrift hat, darf die Ersatzschrift
  // keine Rolle spielen. Sonst stimmt etwas mit der Zeichentabelle nicht.
  const zweifel = Object.entries(gemessen).filter(([, m]) => m.abweichend.length);
  if (zweifel.length) {
    for (const [schnitt, m] of zweifel) console.error(`FEHLER ${schnitt}: Breite hängt von der Ersatzschrift ab bei ${JSON.stringify(m.abweichend.join(""))}`);
    process.exit(1);
  }

  const modul = alsModul(schriften, gemessen);
  for (const s of schriften) {
    console.log(`${s.familie} ${s.fassung}: ${s.vorhanden.length} Zeichen in der Tabelle, fehlend ${JSON.stringify(s.fehlend.map((c) => String.fromCodePoint(c)).join(""))}`);
  }
  // Die Zeichen, die auf dem Plan vorkommen (Etiketten, Seitenlängen,
  // Steckbrief, Kopf): Alle müssen in jedem Schnitt stehen.
  const NOETIG = "0123456789,. m²Ø·…–„“‚‘()%:-/ÄÖÜäöüßabcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
  for (const s of schriften) {
    const fehlt = Array.from(NOETIG).filter((z) => !s.vorhanden.includes(z.codePointAt(0)));
    console.log(`  Zeichen des Plans in ${s.familie}: ${fehlt.length ? "es fehlen " + fehlt.join(" ") : "alle da"}`);
    if (fehlt.length) process.exitCode = 1;
  }

  if (NUR_PRUEFEN) {
    const bisher = fs.existsSync(ZIEL) ? fs.readFileSync(ZIEL, "utf8") : "";
    if (bisher === modul) console.log("src/schriftmasse.js ist aktuell (gleich der neu erzeugten Tabelle).");
    else {
      console.error("src/schriftmasse.js ist VERALTET – bitte neu erzeugen: node werkzeuge/schriftmasse-erzeugen.cjs");
      process.exitCode = 1;
    }
    return;
  }
  fs.writeFileSync(ZIEL, modul);
  console.log(`geschrieben: src/schriftmasse.js (${(Buffer.byteLength(modul) / 1024).toFixed(1)} KB)`);
})().catch((fehler) => {
  console.error("FEHLER " + (fehler && fehler.message ? fehler.message : fehler));
  process.exit(1);
});
