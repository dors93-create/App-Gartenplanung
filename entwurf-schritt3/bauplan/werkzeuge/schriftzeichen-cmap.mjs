// =========================================================================
// Stichprobe für den Bauplan Schritt 3: Welche Zeichen stecken wirklich in
// den Schriftdateien? (genauer als die Breiten-Probe im Browser)
// -------------------------------------------------------------------------
// Liest aus jeder woff2-Datei die Zeichentabelle „cmap“: woff2 entpacken
// (Brotli, in Node eingebaut), die Tabellen der Reihe nach abzählen, in
// cmap die Unterabschnitte im Format 4 bzw. 12 durchsuchen. So steht fest,
// ob ein Zeichen in der Datei ist – unabhängig von Ersatzschriften.
// Dazu: Liegt das Zeichen im „unicode-range“ der Datei (CSS des Pakets)?
// Nur dann nimmt der Browser es aus dieser Datei – sonst aus einer
// Ersatzschrift des Systems.
// Aufruf (im Ordner bauplan/): node werkzeuge/schriftzeichen-cmap.mjs
// =========================================================================
import { readFileSync, writeFileSync } from "node:fs";
import { brotliDecompressSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import path from "node:path";

const BAUPLAN = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const IST3 = path.join(BAUPLAN, "..", "..");
const CAVEAT = path.join(BAUPLAN, "..", "zeichnen", "node_modules", "@fontsource-variable", "caveat");
const GEIST = path.join(IST3, "node_modules", "@fontsource-variable", "geist");

// Bekannte Tabellen-Kürzel von woff2 (Index 0–62, siehe Spezifikation)
const TAGS = ["cmap", "head", "hhea", "hmtx", "maxp", "name", "OS/2", "post", "cvt ", "fpgm", "glyf", "loca", "prep", "CFF ", "VORG", "EBDT", "EBLC", "gasp", "hdmx", "kern", "LTSH", "PCLT", "VDMX", "vhea", "vmtx", "BASE", "GDEF", "GPOS", "GSUB", "EBSC", "JSTF", "MATH", "CBDT", "CBLC", "COLR", "CPAL", "SVG ", "sbix", "acnt", "avar", "bdat", "bloc", "bsln", "cvar", "fdsc", "feat", "fmtx", "fvar", "gvar", "hsty", "just", "lcar", "mort", "morx", "opbd", "prop", "trak", "Zapf", "Silf", "Glat", "Gloc", "Feat", "Sill"];

function zeichenAusWoff2(datei) {
  const b = readFileSync(datei);
  if (b.toString("latin1", 0, 4) !== "wOF2") throw new Error("keine woff2-Datei: " + datei);
  const anzahl = b.readUInt16BE(12);
  let pos = 48;
  const base128 = () => {
    let wert = 0;
    for (let i = 0; i < 5; i++) {
      const byte = b[pos++];
      wert = wert * 128 + (byte & 0x7f);
      if (!(byte & 0x80)) return wert;
    }
    throw new Error("UIntBase128 zu lang");
  };
  const tabellen = [];
  for (let i = 0; i < anzahl; i++) {
    const flags = b[pos++];
    let tag = TAGS[flags & 0x3f];
    if ((flags & 0x3f) === 63) { tag = b.toString("latin1", pos, pos + 4); pos += 4; }
    const version = flags >> 6;
    const laenge = base128();
    const umgeformt = tag === "glyf" || tag === "loca" ? version !== 3 : version !== 0;
    const gepackt = umgeformt ? base128() : laenge;
    tabellen.push({ tag, gepackt });
  }
  const entpackt = brotliDecompressSync(b.subarray(pos));
  let versatz = 0;
  let cmap = null;
  for (const t of tabellen) {
    if (t.tag === "cmap") cmap = entpackt.subarray(versatz, versatz + t.gepackt);
    versatz += t.gepackt;
  }
  if (!cmap) throw new Error("keine cmap in " + datei);
  // cmap lesen: alle Unterabschnitte im Format 4 oder 12 zusammennehmen
  const da = new Set();
  const n = cmap.readUInt16BE(2);
  for (let i = 0; i < n; i++) {
    const off = cmap.readUInt32BE(4 + i * 8 + 4);
    const format = cmap.readUInt16BE(off);
    if (format === 4) {
      const seg = cmap.readUInt16BE(off + 6) / 2;
      const ende = off + 14, start = ende + 2 * seg + 2, delta = start + 2 * seg, bereich = delta + 2 * seg;
      for (let s = 0; s < seg; s++) {
        const e = cmap.readUInt16BE(ende + 2 * s), a = cmap.readUInt16BE(start + 2 * s);
        const d = cmap.readInt16BE(delta + 2 * s), r = cmap.readUInt16BE(bereich + 2 * s);
        for (let c = a; c <= e && c !== 0xffff; c++) {
          let glyphe;
          if (r === 0) glyphe = (c + d) & 0xffff;
          else {
            const ort = bereich + 2 * s + r + 2 * (c - a);
            glyphe = cmap.readUInt16BE(ort);
            if (glyphe) glyphe = (glyphe + d) & 0xffff;
          }
          if (glyphe) da.add(c);
        }
      }
    } else if (format === 12) {
      const gruppen = cmap.readUInt32BE(off + 12);
      for (let g = 0; g < gruppen; g++) {
        const a = cmap.readUInt32BE(off + 16 + g * 12), e = cmap.readUInt32BE(off + 20 + g * 12);
        for (let c = a; c <= e; c++) da.add(c);
      }
    }
  }
  return da;
}

// unicode-range einer CSS-Datei je Schriftdatei: { dateiname: [[von, bis], …] }
function bereicheAusCss(cssDatei) {
  const css = readFileSync(cssDatei, "utf8");
  const ergebnis = {};
  for (const block of css.split("@font-face").slice(1)) {
    const url = (block.match(/url\(\.\/files\/([^)]+)\)/) || [])[1];
    const range = (block.match(/unicode-range:\s*([^;]+);/) || [])[1];
    if (!url || !range) continue;
    ergebnis[url] = range.split(",").map((t) => {
      const [a, e] = t.trim().replace(/^U\+/i, "").split("-");
      return [parseInt(a, 16), parseInt(e || a, 16)];
    });
  }
  return ergebnis;
}

const ZEICHEN = ["⌀", "Ø", "ø", "²", "·", "…", "–", "ä", "ö", "ü", "ß", "„", "“", "€", "×", "°", "↑", "≈"];
const SCHRIFTEN = [
  { name: "Caveat (Skizze)", ordner: CAVEAT, dateien: ["caveat-latin-wght-normal.woff2", "caveat-latin-ext-wght-normal.woff2"] },
  { name: "Geist (Sauber, App)", ordner: GEIST, dateien: ["geist-latin-wght-normal.woff2", "geist-latin-ext-wght-normal.woff2"] },
];

const zeilen = ["Zeichen in den Schriftdateien (cmap) und im unicode-range der Pakete – " + new Date().toISOString(), ""];
for (const s of SCHRIFTEN) {
  const bereiche = bereicheAusCss(path.join(s.ordner, "index.css"));
  zeilen.push(s.name + ":");
  for (const z of ZEICHEN) {
    const c = z.codePointAt(0);
    const inDatei = s.dateien.filter((d) => zeichenAusWoff2(path.join(s.ordner, "files", d)).has(c));
    const geladen = s.dateien.filter((d) => (bereiche[d] || []).some(([a, e]) => c >= a && c <= e));
    const genutzt = inDatei.some((d) => geladen.includes(d));
    zeilen.push(`  ${z} U+${c.toString(16).toUpperCase().padStart(4, "0")}  in Datei: ${inDatei.length ? inDatei.map((d) => d.replace(/-wght-normal\.woff2$/, "")).join(", ") : "nein"}  ·  im unicode-range: ${geladen.length ? "ja" : "nein"}  →  ${genutzt ? "kommt aus dieser Schrift" : "Ersatzschrift des Systems"}`);
  }
  zeilen.push("");
}
const text = zeilen.join("\n") + "\n";
writeFileSync(path.join(BAUPLAN, "messungen", "schriftzeichen.txt"), text);
process.stdout.write(text);
