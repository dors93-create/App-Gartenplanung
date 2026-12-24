// =========================================================================
// Bauplan Schritt 3 – Nachprüfung Fund 9: Welche Pakete landen im Bündel,
// unter welcher Lizenz, und steht irgendwo ein Lizenzvermerk?
// -------------------------------------------------------------------------
// 1. rough.js: welche Datei nimmt der Bündler (package.json „module“), hat
//    sie eigene import-Zeilen, und trägt sie den Code ihrer vier
//    Abhängigkeiten in sich (Kennwörter aus deren Quelltext)?
// 2. Alle Pakete, die heute in das Bündel der App kommen (Abhängigkeiten
//    aus package.json, rekursiv, ohne Entwicklungs-Werkzeuge), plus die
//    zwei neuen: Name, Fassung, Lizenz, erste Copyright-Zeile.
// 3. Das gebaute Bündel der App (aus dem Entwurf einbau, dist-0-basis):
//    kommt „Copyright“, „@license“ oder „MIT“ darin vor?
// Liest nur. Aufruf: node p9-lizenzen.mjs → ../messungen/p9-lizenzen.txt
// =========================================================================
import { readFileSync, existsSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HIER = path.dirname(fileURLToPath(import.meta.url));
const IST3 = path.resolve(HIER, "../../..");
const ZEICHNEN_NM = path.resolve(HIER, "../../zeichnen/node_modules");
const BEDIENUNG_PAKETE = path.resolve(HIER, "../../bedienung/pakete");
const zeilen = [`Lizenzen im Bündel – ${new Date().toISOString()}`, ""];

// ---- 1. rough.js --------------------------------------------------------
const rj = JSON.parse(readFileSync(path.join(ZEICHNEN_NM, "roughjs/package.json"), "utf8"));
const esm = readFileSync(path.join(ZEICHNEN_NM, "roughjs", rj.module), "utf8");
zeilen.push(`1. roughjs ${rj.version} (${rj.license}): Bündler nimmt „module“ = ${rj.module} (${(esm.length / 1024).toFixed(0)} KB)`);
zeilen.push(`   import-Zeilen darin: ${(esm.match(/^\s*import\s|\bfrom\s*["']/gm) || []).length}; Lizenzkopf am Anfang: ${/^\s*\/\*[\s\S]{0,400}(license|copyright)/i.test(esm.slice(0, 600)) ? "ja" : "nein"}`);
zeilen.push(`   eingetragene Abhängigkeiten: ${Object.entries(rj.dependencies).map(([n, v]) => n + " " + v).join(", ")}`);
for (const dep of Object.keys(rj.dependencies)) {
  const dir = path.join(ZEICHNEN_NM, dep);
  const pj = JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8"));
  // Ein paar Funktionsnamen aus dem Quelltext des Pakets – stehen sie in rough.esm.js?
  const ordner = existsSync(path.join(dir, "bin")) ? "bin" : "lib";
  const quelle = readdirSync(path.join(dir, ordner)).filter((f) => f.endsWith(".js")).map((f) => readFileSync(path.join(dir, ordner, f), "utf8")).join("\n");
  const namen = [...new Set([...quelle.matchAll(/export function (\w+)/g)].map((m) => m[1]))];
  const drin = namen.filter((n) => esm.includes(n));
  const lic = ["LICENSE", "LICENSE.md", "license"].map((f) => path.join(dir, f)).find(existsSync);
  const cr = lic ? (readFileSync(lic, "utf8").match(/Copyright[^\n]*/) || ["–"])[0].trim() : "keine LICENSE-Datei";
  zeilen.push(`   ${dep} ${pj.version} (${pj.license}): exportierte Funktionen ${namen.length}, davon im Bündel von rough.js zu finden ${drin.length} (${drin.slice(0, 4).join(", ")}…); ${cr}`);
}
// Die Namen sind in der verkleinerten Datei umbenannt – darum zwei feste Spuren:
// rotatePoints aus hachure-fill (erste Funktion der Datei) und die Tabelle
// der Pfad-Befehle aus path-data-parser („… Z:0, z:0“).
zeilen.push(`   Spuren im Bündel: hachure-fill (rotatePoints, „Math.PI/180*“ in der ersten Funktion): ${/^function \w\(\w,\w,\w\)\{if\(\w&&\w\.length\)\{const\[\w,\w\]=\w,\w=Math\.PI\/180\*/.test(esm) ? "ja" : "nein"}; path-data-parser (Befehls-Tabelle „V:1,v:1,Z:0,z:0“): ${esm.includes("V:1,v:1,Z:0,z:0") ? "ja" : "nein"} – ohne import-Zeile stecken alle vier Abhängigkeiten in dieser einen Datei`);
zeilen.push("");

// ---- 2. Pakete im Bündel der App ------------------------------------------
function paketInfo(nm, name) {
  const dir = path.join(nm, name);
  const pj = JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8"));
  const lic = readdirSync(dir).find((f) => /^(license|licence|copying)(\.|$)/i.test(f));
  const text = lic ? readFileSync(path.join(dir, lic), "utf8") : "";
  const cr = (text.match(/Copyright[^\n]*/i) || [lic ? "(keine Copyright-Zeile)" : "(keine LICENSE-Datei)"])[0].trim().slice(0, 90);
  return { name, version: pj.version, license: typeof pj.license === "string" ? pj.license : JSON.stringify(pj.license || pj.licenses), deps: Object.keys(pj.dependencies || {}), cr, lic };
}
function sammle(nm, start) {
  const gesehen = new Map();
  const offen = [...start];
  while (offen.length) {
    const n = offen.shift();
    if (gesehen.has(n) || !existsSync(path.join(nm, n, "package.json"))) continue;
    const info = paketInfo(nm, n);
    gesehen.set(n, info);
    offen.push(...info.deps);
  }
  return [...gesehen.values()].sort((a, b) => a.name.localeCompare(b.name));
}
const app = JSON.parse(readFileSync(path.join(IST3, "package.json"), "utf8"));
const heute = sammle(path.join(IST3, "node_modules"), Object.keys(app.dependencies || {}));
zeilen.push(`2. Abhängigkeiten der App heute (package.json „dependencies“: ${Object.keys(app.dependencies || {}).join(", ")}) samt ihren Abhängigkeiten:`);
for (const p of heute) zeilen.push(`   ${p.name.padEnd(30)} ${p.version.padEnd(8)} ${String(p.license).padEnd(14)} ${p.cr}`);
const neu = sammle(ZEICHNEN_NM, ["roughjs", "@fontsource-variable/caveat"]);
zeilen.push("   neu mit Schritt 3:");
for (const p of neu) zeilen.push(`   ${p.name.padEnd(30)} ${p.version.padEnd(8)} ${String(p.license).padEnd(14)} ${p.cr}`);
// Bringt maplibre-gl fremde Bausteine fertig gebündelt mit (dist)? Dann stehen
// deren Hinweise in seiner LICENSE.txt?
const mlDir = path.join(IST3, "node_modules/maplibre-gl");
const mlLic = readdirSync(mlDir).find((f) => /^license/i.test(f));
const mlText = readFileSync(path.join(mlDir, mlLic), "utf8");
zeilen.push(`   maplibre-gl: ${mlLic} hat ${mlText.split("\n").length} Zeilen, nennt ${(mlText.match(/Copyright/gi) || []).length}-mal „Copyright“ (fertig gebündelte Bausteine samt Hinweisen)`);
zeilen.push("");

// ---- 3. Vermerke im gebauten Bündel ----------------------------------------
const dist = path.resolve(HIER, "../../einbau/messung/dist-0-basis/assets");
for (const f of readdirSync(dist).filter((f) => f.endsWith(".js"))) {
  const t = readFileSync(path.join(dist, f), "utf8");
  const z = (re) => (t.match(re) || []).length;
  zeilen.push(`3. gebautes Bündel ${f} (${(t.length / 1024).toFixed(0)} KB): „Copyright“ ${z(/copyright/gi)}-mal, „@license“ ${z(/@license/gi)}-mal, „Permission is hereby granted“ ${z(/Permission is hereby granted/g)}-mal`);
}
const publicDir = path.join(IST3, "public");
zeilen.push(`   public/ enthält eine Lizenz-Datei: ${readdirSync(publicDir).some((f) => /lizenz|license/i.test(f)) ? "ja" : "nein"}`);

// ---- 4. Die Attrappe (Vorschau als eine Datei) ------------------------------
const attrappe = readFileSync(path.resolve(HIER, "../../bedienung/attrappe.html"), "utf8");
zeilen.push(`4. Attrappe (eine Datei mit rough.js und Schriften): „Permission is hereby granted“ ${(attrappe.match(/Permission is hereby granted/g) || []).length}-mal, „SIL Open Font License“ ${(attrappe.match(/SIL Open Font License/g) || []).length}-mal, OFL-Volltext („PERMISSION & CONDITIONS“) ${(attrappe.match(/PERMISSION & CONDITIONS/g) || []).length}-mal`);
zeilen.push(`   Kopfzeile rough.js: ${(attrappe.match(/\/\* rough\.js[^*]*\*\//) || ["–"])[0]}`);
const text = zeilen.join("\n") + "\n";
writeFileSync(path.join(HIER, "../messungen/p9-lizenzen.txt"), text);
process.stdout.write(text);
