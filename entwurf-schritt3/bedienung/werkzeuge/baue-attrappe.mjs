// =========================================================================
// Baut attrappe.html – EINE Datei ohne fremde Server
// -------------------------------------------------------------------------
// Setzt zusammen:
//   quelle/attrappe.html   Grundgerüst und Gestaltung
//   quelle/zeichnen.js     der Zeichen-Baustein (aus dem Prototyp abgeleitet)
//   quelle/blatt.js        die Bedienung des Blatts und der Nachbau der App
//   rough.js 4.6.6         (MIT, aus dem npm-Paket roughjs, pakete/)
//   Caveat und Geist       (OFL 1.1, als woff2 eingebettet)
//   die Beispielgärten     (erfunden, werkzeuge/beispielgaerten.mjs)
// Aufruf: node baue-attrappe.mjs
// =========================================================================
import { readFileSync, writeFileSync } from "node:fs";
import { alleBeispielgaerten } from "./beispielgaerten.mjs";

const HIER = new URL("..", import.meta.url).pathname;
const IST3 = "/tmp/claude-0/s/097523609901/scratchpad/ist3";
const lies = (p) => readFileSync(p, "utf8");
const base64 = (p) => readFileSync(p).toString("base64");

const vorlage = lies(HIER + "quelle/attrappe.html");
const zeichnen = lies(HIER + "quelle/zeichnen.js");
const blatt = lies(HIER + "quelle/blatt.js");
const rough = lies(HIER + "pakete/roughjs/package/bundled/rough.js");

// Schriften: nur der Latin-Teil (deckt Umlaute, ß, „“, ², ·, ×, ø ab)
const LATIN = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";
const schrift = (familie, datei, gewichte) =>
  `@font-face{font-family:"${familie}";font-style:normal;font-display:block;font-weight:${gewichte};` +
  `src:url(data:font/woff2;base64,${base64(datei)}) format("woff2");unicode-range:${LATIN}}`;
const schriften = [
  "/* Caveat: Copyright 2014 The Caveat Project Authors – SIL Open Font License 1.1 */",
  schrift("Caveat Variable", HIER + "pakete/caveat/package/files/caveat-latin-wght-normal.woff2", "400 700"),
  "/* Geist: Copyright 2024 The Geist Project Authors – SIL Open Font License 1.1 */",
  schrift("Geist Variable", IST3 + "/node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2", "100 900"),
].join("\n");

// Daten: Zahlen kürzen (Grad: 8 Stellen ≈ 1 mm; Meter: 2 Stellen)
const daten = JSON.stringify(alleBeispielgaerten(), (k, v) =>
  typeof v === "number" && !Number.isInteger(v) ? (Math.abs(v) >= 1000 ? Math.round(v * 100) / 100 : Math.round(v * 1e8) / 1e8) : v);

const sicher = (js) => js.replace(/<\/script/gi, "<\\/script");
let html = vorlage
  .replace("/*SCHRIFTEN*/", () => schriften)
  .replace("/*ROUGH*/", () => "/* rough.js 4.6.6 – Copyright (c) 2019 Preet Shihn – MIT-Lizenz */\n" + sicher(rough))
  .replace("/*DATEN*/null", () => sicher(daten))
  .replace("/*ZEICHNEN*/", () => sicher(zeichnen))
  .replace("/*BLATT*/", () => sicher(blatt));
for (const platzhalter of ["/*SCHRIFTEN*/", "/*ROUGH*/", "/*DATEN*/", "/*ZEICHNEN*/", "/*BLATT*/"]) {
  if (html.includes(platzhalter)) throw new Error("Platzhalter nicht ersetzt: " + platzhalter);
}
writeFileSync(HIER + "attrappe.html", html);
console.log(`attrappe.html: ${(html.length / 1024).toFixed(0)} KB (Schriften ${(schriften.length / 1024).toFixed(0)} KB, rough.js ${(rough.length / 1024).toFixed(0)} KB, Daten ${(daten.length / 1024).toFixed(0)} KB)`);
