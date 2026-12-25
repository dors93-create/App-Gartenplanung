// =========================================================================
// Lücke 4 – Vorschau der Handy-Bedienung bauen
// -------------------------------------------------------------------------
// Setzt aus der Vorlage (vorlage.html, daneben) EINE Datei zusammen, die
// ohne Server und ohne fremde Dienste läuft:
//   /*APP_CSS*/  → die echte Gestaltung der App (src/style.css des Stands,
//                  in dem dieser Entwurf liegt). So sieht „Heute“ in der
//                  Vorschau genau so aus wie in der App, und die neuen
//                  Varianten bauen darauf auf.
//   /*GEIST*/    → die Schrift Geist (lateinischer Teil, OFL 1.1) als
//                  data:-Adresse – dieselbe Schrift wie in der App, damit
//                  Textbreiten und Zeilenumbrüche stimmen.
//   <!--LIZENZ--> → der Lizenztext der Schrift (OFL 1.1 verlangt, dass er
//                  mitkommt).
// Aufruf (im Ordner des Projekts):
//   node entwurf-luecke4/vorschau/quelle/baue.mjs
// Ergebnis: entwurf-luecke4/vorschau/handy-vorschau.html
// =========================================================================
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const hier = dirname(fileURLToPath(import.meta.url));
const projekt = join(hier, "..", "..", "..");

const vorlage = readFileSync(join(hier, "vorlage.html"), "utf8");
const appCss = readFileSync(join(projekt, "src", "style.css"), "utf8");
const geistOrdner = join(projekt, "node_modules", "@fontsource-variable", "geist");
const schrift = readFileSync(join(geistOrdner, "files", "geist-latin-wght-normal.woff2")).toString("base64");
const lizenz = readFileSync(join(geistOrdner, "LICENSE"), "utf8").replace(/--/g, "–");

// Drei Platzhalter – jeder muss genau einmal vorkommen.
const ersetze = (text, marke, wert) => {
  const teile = text.split(marke);
  if (teile.length !== 2) throw new Error(`Platzhalter ${marke} kommt ${teile.length - 1}-mal vor`);
  return teile[0] + wert + teile[1];
};
let seite = vorlage;
seite = ersetze(seite, "/*APP_CSS*/", "\n/* ===== src/style.css (Live-Stand) ===== */\n" + appCss + "\n/* ===== Ende src/style.css ===== */\n");
seite = ersetze(seite, "/*GEIST*/", schrift);
seite = ersetze(seite, "<!--LIZENZ-->", "<!--\nSchrift Geist (lateinischer Teil), eingebettet:\n" + lizenz + "\n-->");

const ziel = join(hier, "..", "handy-vorschau.html");
writeFileSync(ziel, seite);
console.log(`geschrieben: ${ziel} (${Math.round(seite.length / 1024)} KB)`);
