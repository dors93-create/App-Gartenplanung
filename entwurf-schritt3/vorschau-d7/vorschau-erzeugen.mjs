// =========================================================================
// Grünriss – Vorschau der Planansicht fürs iPhone erzeugen (Schritt 3, D7)
// -------------------------------------------------------------------------
// Baut EINE Datei, vorschau.html (neben diesem Werkzeug), ohne fremde
// Server:
//   vorschau-vorlage.html   Grundgerüst, Prüfliste „So testest du“, Gestaltung
//   vorschau-seite.js       das Skript der Seite (aus der Testseite
//                           tests/planansicht-seite.html abgeleitet)
//   src/…                   die echten Bausteine der Planansicht samt CSS und
//                           was sie aus messen.js, bilanz.js, typen.js usw.
//                           brauchen – gebündelt mit esbuild (kommt mit Vite)
//   rough.js 4.6.6          (MIT) samt seinen vier Bausteinen
//   Caveat 5.3.1, Geist     (OFL 1.1) als woff2 eingebettet (data:)
//   tests/daten/plan-beispiele.mjs   die erfundenen Gärten
//   Bilder der Prüfung A15  Legende mit nachgestellter Farbsehschwäche
//   Lizenztexte             vollständig, für jedes Paket, das im Bündel
//                           steckt (aus der Liste der Eingaben von esbuild)
//
// Aufruf (im Projektordner):
//   node entwurf-schritt3/vorschau-d7/vorschau-erzeugen.mjs [--bilder <Ordner>]
//     --bilder  Ordner mit den Bildschirmfotos der Prüfung A15
//               (planansicht-a15-i13-sauber-*.png aus
//               tests/planansicht.test.cjs, Teil 11b). Vorgabe:
//               tests/ausgabe (dort legen die Tests ihre Bilder ab).
//
// Braucht rough.js und Caveat (bis zum Einbau nur zum Entwickeln
// installiert: npm install --no-save roughjs@4.6.6
// @fontsource-variable/caveat@5.3.1). Fehlen sie, steht da auf Deutsch, was
// zu tun ist. Für kleinere Bilder ImageMagick („convert“) – ohne bleiben
// die Bilder PNG (die Datei wird dann gut 1 MB größer).
//
// Das Werkzeug prüft die fertige Datei selbst (Regeln für den
// abgeschotteten Rahmen, in dem sie später läuft): beginnt mit
// <!DOCTYPE html>, Titel und gleich danach <meta name="claude:search">,
// viewport-fit=cover nur mit env(safe-area-inset-*), nur Anker der Form
// #name, kein alert/confirm/prompt, kein fetch, Speicherzugriffe nur in
// try/catch, keine fremden Adressen in CSS, unter 16 MiB. Scheitert eine
// Prüfung, wird nichts geschrieben.
// =========================================================================
import { readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HIER = path.dirname(fileURLToPath(import.meta.url));
const WURZEL = path.resolve(HIER, "../..");
const ZIEL = path.join(HIER, "vorschau.html");
const lies = (datei) => readFileSync(datei, "utf8");
const fehler = [];
const pruefe = (name, ok, detail = "") => {
  console.log((ok ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : ""));
  if (!ok) fehler.push(name);
};

// -------------------------------------------------------------------------
// 0. Aufruf und Pakete
// -------------------------------------------------------------------------
const argumente = process.argv.slice(2);
const bilderArg = argumente.indexOf("--bilder");
const BILDER = path.resolve(bilderArg >= 0 ? argumente[bilderArg + 1] || "" : path.join(WURZEL, "tests/ausgabe"));

// Sind rough.js und Caveat installiert (in genau der Fassung)? Sonst die
// deutsche Meldung aus dem Bauplan (5.5) – mit dem Befehl.
const { fehlendePlanPakete, planPaketeMeldung } = await import(path.join(WURZEL, "tests/plan-pakete.mjs"));
const fehlend = fehlendePlanPakete();
if (fehlend.length) {
  console.error(planPaketeMeldung(fehlend));
  process.exit(1);
}
let esbuild;
try {
  esbuild = await import("esbuild");
} catch {
  console.error("esbuild fehlt (kommt mit Vite). Bitte im Projektordner einmal „npm install“ ausführen.");
  process.exit(1);
}

// -------------------------------------------------------------------------
// 1. Bündeln: das Skript der Seite mit allem, was es importiert
// -------------------------------------------------------------------------
// - format "iife": ein einziges klassisches Skript (kein Modul, kein
//   Nachladen) – läuft auch in einem abgeschotteten Rahmen
// - Schriften (woff2) als data:-Adressen direkt in die CSS
// - nicht verkleinert, damit man die Datei noch lesen kann
// - Ziel: Safari 15 und neuer (ältere iPhones), Chromium, Firefox
const bau = await esbuild.build({
  entryPoints: [path.join(HIER, "vorschau-seite.js")],
  absWorkingDir: WURZEL,
  bundle: true,
  format: "iife",
  platform: "browser",
  target: ["es2020", "safari15", "chrome100", "firefox100"],
  charset: "utf8",
  loader: { ".woff2": "dataurl", ".woff": "dataurl" },
  write: false,
  outdir: path.join(HIER, "bau"), // nur für die Namen; geschrieben wird nichts
  metafile: true,
  minify: false,
  // Vermerke, die Bausteine in ihrem Code tragen (/*! … */, @license), legt
  // esbuild in eigene Dateien; sie kommen wörtlich in den Abschnitt
  // „Lizenzen“ – neben die vollen Lizenztexte der Pakete.
  legalComments: "external",
  logLevel: "warning",
});
const jsDatei = bau.outputFiles.find((f) => f.path.endsWith(".js"));
const cssDatei = bau.outputFiles.find((f) => f.path.endsWith(".css"));
if (!jsDatei || !cssDatei) throw new Error("esbuild hat kein JS oder keine CSS geliefert");
let js = jsDatei.text;
let css = cssDatei.text;
const vermerke = bau.outputFiles.filter((f) => f.path.endsWith(".LEGAL.txt")).map((f) => f.text.trim()).filter(Boolean).join("\n\n");
const eingaben = Object.keys(bau.metafile.inputs);

// Die CSS in der Reihenfolge der App: style.css, Geist, Caveat,
// planansicht.css (esbuild schreibt vor jeden Teil den Namen seiner Datei)
const lage = (datei) => css.indexOf(`/* ${datei} */`);
const folge = [lage("src/style.css"), lage("node_modules/@fontsource-variable/geist/index.css"), lage("node_modules/@fontsource-variable/caveat/index.css"), lage("src/planansicht.css")];
pruefe("CSS in der Reihenfolge style.css, Geist, Caveat, planansicht.css", folge.every((x) => x >= 0) && folge.every((x, i) => i === 0 || x > folge[i - 1]), folge.join(" < "));

// Steht eine Stelle im Skript in einem Kommentar /* … */? (esbuild lässt
// Typ-Angaben wie /** @type {import('./core')…} */ stehen – das ist kein
// Nachladen.)
const imKommentar = (i) => js.lastIndexOf("/*", i) > js.lastIndexOf("*/", i);
const treffer = (muster) => [...js.matchAll(muster)].filter((m) => !imKommentar(m.index)).map((m) => m[0]);

// -------------------------------------------------------------------------
// 2. Prüfungen am gebündelten Code
// -------------------------------------------------------------------------
// Die echten Bausteine sind dabei
const bausteine = ["src/planansicht.js", "src/planansicht.css", "src/planblatt.js", "src/plandaten.js", "src/beschriftung.js", "src/schriftmasse.js", "src/messen.js", "src/bilanz.js", "src/typen.js", "tests/daten/plan-beispiele.mjs", "node_modules/roughjs/bundled/rough.esm.js"];
const fehlendeBausteine = bausteine.filter((b) => !eingaben.includes(b));
pruefe("die echten Bausteine sind gebündelt (" + bausteine.length + " Dateien)", fehlendeBausteine.length === 0, fehlendeBausteine.join(", "));

// Kein alert, confirm, prompt (der abgeschottete Rahmen verbietet sie) –
// auch nicht in einem Kommentar (dort wäre es harmlos, aber verwirrend)
const fenster = js.match(/\b(alert|confirm|prompt)\s*\(/g) || [];
pruefe("kein alert/confirm/prompt", fenster.length === 0, fenster.join(", "));
// Nichts wird nachgeladen
const nachladen = treffer(/\bfetch\s*\(|XMLHttpRequest|new\s+WebSocket|\bimport\s*\(|importScripts|sendBeacon/g);
pruefe("kein fetch, XMLHttpRequest, WebSocket, import()", nachladen.length === 0, nachladen.join(", "));
// Jeder Zugriff auf den Speicher des Browsers steht in try { … }: vom
// Zugriff aus rückwärts die nächste Klammer „try {“, ohne dass dazwischen
// ihr „} catch“ steht
const speicher = [...js.matchAll(/\b(localStorage|sessionStorage|indexedDB)\b/g)];
const ungeschuetzt = speicher.filter((m) => {
  const davor = js.slice(Math.max(0, m.index - 400), m.index);
  const t = davor.lastIndexOf("try {");
  return t < 0 || davor.indexOf("} catch", t) >= 0;
});
pruefe(`Speicherzugriffe nur in try/catch (${speicher.length} Stellen im Bündel)`, ungeschuetzt.length === 0,
  ungeschuetzt.map((m) => js.slice(m.index - 60, m.index + 30).replace(/\s+/g, " ")).join(" | "));
// Fremde Adressen: in der CSS nur data: und #…; im Skript nur die
// Namensräume von SVG und XLink (keine Anfrage, nur ein Name)
const cssUrls = [...css.matchAll(/url\(\s*(["']?)([^"')]*)\1\s*\)/g)].map((m) => m[2]);
const cssFremd = cssUrls.filter((u) => !u.startsWith("data:") && !u.startsWith("#"));
pruefe(`CSS lädt nichts von außen (${cssUrls.length} url(), alle data: oder #)`, cssFremd.length === 0, cssFremd.join(", "));
const jsHosts = [...new Set(treffer(/https?:\/\/[a-z0-9.-]+/gi).map((u) => u.replace(/^https?:\/\//i, "").toLowerCase()))];
const jsFremd = jsHosts.filter((h) => h !== "www.w3.org");
pruefe("im Skript keine fremden Server (nur Namensräume von www.w3.org)", jsFremd.length === 0, jsFremd.join(", ") || jsHosts.join(", "));
// Das Skript steht in <script> … </script> mitten im HTML: „</script“
// darf darin nicht vorkommen, „<!--“ auch nicht (beides verwirrte den
// HTML-Leser). „</script“ wird unschädlich gemacht, „<!--“ nur gemeldet.
const scriptEnden = (js.match(/<\/script/gi) || []).length;
js = js.replace(/<\/script/gi, "<\\/script");
pruefe(`„</script“ im Skript unschädlich gemacht (${scriptEnden} Stellen)`, !/<\/script/i.test(js));
pruefe("kein „<!--“ im Skript", !js.includes("<!--"));
pruefe("kein „</style“ in der CSS", !/<\/style/i.test(css));

// -------------------------------------------------------------------------
// 3. Lizenzen: jedes Paket, das im Bündel steckt (aus der Liste der
//    Eingaben von esbuild). Manche Pakete bringen ihre Abhängigkeiten
//    schon in ihrer eigenen Datei mit – rough.js (bundled/rough.esm.js: vier
//    Bausteine) und polygon-clipping (dist/polygon-clipping.umd.js:
//    splaytree, robust-predicates). Darum zählt jede Abhängigkeit eines
//    gebündelten Pakets mit, auch wenn esbuild sie nicht als eigene
//    Eingabe nennt („steckt in …“).
// -------------------------------------------------------------------------
const paketJson = (name) => JSON.parse(lies(path.join(WURZEL, "node_modules", name, "package.json")));
const paketeImBuendel = new Set();
for (const e of eingaben) {
  const m = /(?:^|\/)node_modules\/((?:@[^/]+\/)?[^/]+)\//.exec(e);
  if (m) paketeImBuendel.add(m[1]);
}
const stecktIn = new Map(); // Abhängigkeit -> Paket, in dessen Datei sie steckt
const offen = [...paketeImBuendel];
while (offen.length) {
  const name = offen.shift();
  for (const abh of Object.keys(paketJson(name).dependencies || {})) {
    if (paketeImBuendel.has(abh)) continue;
    paketeImBuendel.add(abh);
    stecktIn.set(abh, stecktIn.get(name) || name);
    offen.push(abh);
  }
}
// Der Lizenztext eines Pakets: die Datei LICENSE (oder ähnlich), sonst der
// Abschnitt „License“ im Readme. Fehlt beides, bricht das Werkzeug ab –
// eine Lizenz fehlt nie stillschweigend.
function lizenzText(name) {
  const ordner = path.join(WURZEL, "node_modules", name);
  const dateien = readdirSync(ordner);
  const datei = dateien.find((d) => /^(licen[cs]e|copying)(\.(md|txt))?$/i.test(d));
  if (datei) return lies(path.join(ordner, datei)).trim();
  const readme = dateien.find((d) => /^readme(\.md)?$/i.test(d));
  if (readme) {
    const text = lies(path.join(ordner, readme));
    const m = /^#+\s*Licen[cs]e\s*$([\s\S]*?)(?=^#+\s|$(?![\s\S]))/im.exec(text);
    if (m && /permission|copyright/i.test(m[1])) return m[1].trim();
  }
  throw new Error(`Kein Lizenztext für das Paket ${name} gefunden`);
}
// Reihenfolge: rough.js und seine Bausteine, die Schriften, dann der Rest
const vorne = ["roughjs", "hachure-fill", "path-data-parser", "points-on-curve", "points-on-path", "@fontsource-variable/caveat", "@fontsource-variable/geist"];
const reihe = [...vorne.filter((p) => paketeImBuendel.has(p)), ...[...paketeImBuendel].filter((p) => !vorne.includes(p)).sort()];
const NAMEN = { roughjs: "rough.js", "@fontsource-variable/caveat": "Schrift Caveat", "@fontsource-variable/geist": "Schrift Geist" };
const lizenzen = reihe.map((name) => {
  const p = paketJson(name);
  return { name, fassung: p.version, lizenz: p.license || "?", text: lizenzText(name) };
});
const html = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const block = (titel, text) => `      <h3>${html(titel)}</h3>\n      <pre>${html(text)}</pre>`;
const teileLizenzen = lizenzen.map((l) => {
  const drin = stecktIn.has(l.name) ? ` (steckt in ${NAMEN[stecktIn.get(l.name)] || stecktIn.get(l.name)})` : "";
  return block(`${NAMEN[l.name] || l.name} ${l.fassung} – ${l.lizenz}${drin}` + (NAMEN[l.name] ? ` (npm-Paket ${l.name})` : ""), l.text);
});
// Die Vermerke, die im Code der Bausteine stehen (etwa der Hinweis von
// splaytree und der eines Helfers aus tslib in polygon-clipping). Nennt
// einer die Apache-Lizenz 2.0, kommt auch ihr voller Text dazu
// (lizenz-apache-2.0.txt, der Text von apache.org).
if (vermerke) {
  teileLizenzen.push(block("Vermerke im Code der Bausteine (wörtlich)", vermerke));
  if (/Apache License,? Version 2\.0/i.test(vermerke)) {
    teileLizenzen.push(block("Apache-Lizenz 2.0 (zum Vermerk von tslib oben)", lies(path.join(HIER, "lizenz-apache-2.0.txt")).trim()));
  }
}
const lizenzenHtml = teileLizenzen.join("\n");
for (const muss of ["roughjs", "hachure-fill", "path-data-parser", "points-on-curve", "points-on-path"]) {
  const l = lizenzen.find((x) => x.name === muss);
  pruefe(`Lizenz ${muss}: MIT, voller Text`, !!l && l.lizenz === "MIT" && /Permission is hereby granted/.test(l.text) && /Copyright/i.test(l.text), l ? l.text.split("\n")[0] : "fehlt");
}
for (const [muss, zeile] of [["@fontsource-variable/caveat", "The Caveat Project Authors"], ["@fontsource-variable/geist", "The Geist Project Authors"]]) {
  const l = lizenzen.find((x) => x.name === muss);
  pruefe(`Lizenz ${muss}: OFL 1.1 mit Copyright-Zeile`, !!l && /SIL OPEN FONT LICENSE Version 1\.1/.test(l.text) && new RegExp("Copyright \\d{4} " + zeile).test(l.text) && /PERMISSION & CONDITIONS/.test(l.text), l ? l.text.split("\n")[0] : "fehlt");
}

// -------------------------------------------------------------------------
// 4. Bilder der Prüfung A15 (iPhone 13, „Sauber“, Legende offen)
// -------------------------------------------------------------------------
const SICHTEN = [
  ["normal", "normales Sehen"],
  ["protanopie", "Rot-Schwäche (Protanopie)"],
  ["deuteranopie", "Grün-Schwäche (Deuteranopie)"],
  ["tritanopie", "Blau-Schwäche (Tritanopie)"],
];
const magick = spawnSync("convert", ["-version"], { encoding: "utf8" }).status === 0;
const bilder = SICHTEN.map(([sicht, text]) => {
  const datei = path.join(BILDER, `planansicht-a15-i13-sauber-${sicht}.png`);
  if (!existsSync(datei)) {
    console.error(
      `Bild der Prüfung A15 fehlt: ${datei}\n` +
      "Erzeugen (mit laufendem Vite-Server der Testseite, z. B. npm run dev):\n" +
      "  PLAN_AUSGABE=<Ordner> node tests/planansicht.test.cjs <Adresse> T11b\n" +
      "und den Ordner dann mit --bilder <Ordner> angeben.",
    );
    process.exit(1);
  }
  let typ = "image/png", daten = readFileSync(datei);
  if (magick) {
    const jpeg = spawnSync("convert", [datei, "-strip", "-quality", "82", "-interlace", "Plane", "jpeg:-"], { maxBuffer: 64 * 1024 * 1024 });
    if (jpeg.status === 0 && jpeg.stdout.length > 1000) {
      typ = "image/jpeg";
      daten = jpeg.stdout;
    }
  }
  return { sicht, text, typ, daten, datei };
});
const bilderHtml =
  '      <div class="bilder__reihe">\n' +
  bilder
    .map((b) =>
      `        <figure><img src="data:${b.typ};base64,${b.daten.toString("base64")}" width="780" height="1688" alt="Legende und Plan von Probeweg 5 in „Sauber“ – ${html(b.text)}" decoding="async" /><figcaption>${html(b.text)}</figcaption></figure>`)
    .join("\n") +
  "\n      </div>";

// -------------------------------------------------------------------------
// 5. Zusammensetzen
// -------------------------------------------------------------------------
const git = (...a) => {
  const r = spawnSync("git", a, { cwd: WURZEL, encoding: "utf8" });
  return r.status === 0 ? r.stdout.trim() : "";
};
const commit = git("rev-parse", "--short", "HEAD") || "?";
const geaendert = git("status", "--porcelain", "--", "src", "tests/daten", "tests/plan-pakete.mjs");
const pruefsumme = createHash("sha256").update(js).update(css).digest("hex").slice(0, 10);
const heute = new Date();
const datum = `${String(heute.getDate()).padStart(2, "0")}.${String(heute.getMonth() + 1).padStart(2, "0")}.${heute.getFullYear()}`;
const stand = `Stand ${datum} · Bausteine aus ${commit}${geaendert ? " (mit Änderungen)" : ""} · Prüfsumme ${pruefsumme}`;

const vorlage = lies(path.join(HIER, "vorschau-vorlage.html"));
const PLATZHALTER = ["/*VORSCHAU_CSS*/", "/*VORSCHAU_JS*/", "<!--VORSCHAU_BILDER-->", "<!--VORSCHAU_LIZENZEN-->", "<!--VORSCHAU_STAND-->"];
for (const p of PLATZHALTER) {
  if (vorlage.split(p).length !== 2) throw new Error("Platzhalter fehlt oder steht doppelt in der Vorlage: " + p);
}
// Ersetzen mit Funktionen (sonst deutete replace „$&“ usw. im Code)
const seite = vorlage
  .replace("/*VORSCHAU_CSS*/", () => css)
  .replace("/*VORSCHAU_JS*/", () => js)
  .replace("<!--VORSCHAU_BILDER-->", () => bilderHtml)
  .replace("<!--VORSCHAU_LIZENZEN-->", () => lizenzenHtml)
  .replace("<!--VORSCHAU_STAND-->", () => html(stand));

// -------------------------------------------------------------------------
// 6. Prüfungen an der fertigen Datei (Regeln für den abgeschotteten Rahmen)
// -------------------------------------------------------------------------
const groesse = Buffer.byteLength(seite, "utf8");
pruefe("beginnt mit <!DOCTYPE html>", seite.startsWith("<!DOCTYPE html>"));
const titelM = /<title>([^<]*)<\/title>\s*<meta name="claude:search" content="([^"]*)" \/>/.exec(seite);
pruefe("Titel „Grünriss – Planansicht zum Testen“, gleich danach <meta name=\"claude:search\">", !!titelM && titelM[1] === "Grünriss – Planansicht zum Testen");
const suche = titelM ? titelM[2] : "";
const saetze = suche.split(/(?<=[.!?])\s+/).filter(Boolean).length;
pruefe(`claude:search: 2–4 Sätze, unter 600 Zeichen (${saetze} Sätze, ${suche.length} Zeichen)`, saetze >= 2 && saetze <= 4 && suche.length < 600);
// (Das SVG des Plans trägt eigene <title> für Vorlese-Programme – gezählt
// wird nur das Grundgerüst der Seite.)
pruefe("<title> der Seite nur einmal", (vorlage.match(/<title>/g) || []).length === 1);
const viewport = /<meta name="viewport" content="([^"]*)"/.exec(seite);
const randZahl = (seite.match(/env\(safe-area-inset-(top|bottom|left|right)/g) || []).length;
pruefe(`viewport-fit=cover nur mit env(safe-area-inset-*) (${randZahl} Stellen)`, !!viewport && /viewport-fit=cover/.test(viewport[1]) && /width=device-width/.test(viewport[1]) && randZahl >= 8);
// Anker: im HTML der Seite (ohne Skript und CSS) nur href="#name"
const ohneCode = vorlage.replace("/*VORSCHAU_CSS*/", "").replace("/*VORSCHAU_JS*/", "") + bilderHtml + lizenzenHtml;
const hrefs = [...ohneCode.matchAll(/\bhref\s*=\s*["']([^"']*)["']/g)].map((m) => m[1]);
const schlechteHrefs = hrefs.filter((h) => !/^#[A-Za-z0-9-]+$/.test(h));
pruefe(`nur Anker der Form #name (${hrefs.join(", ")})`, hrefs.length > 0 && schlechteHrefs.length === 0, schlechteHrefs.join(", "));
// Verweise im Skript (SVG <use href="#…">, setAttribute("href", …)): nur
// solche, die mit „#“ beginnen – keine Pfade, keine Adressen
const jsHrefs = [
  ...[...js.matchAll(/\bhref\s*=\s*\\?["'`]([^"'`\\]*)/g)].map((m) => m[1]),
  ...[...js.matchAll(/setAttribute(?:NS)?\([^)]*?["']href["']\s*,\s*["'`]([^"'`]*)/g)].map((m) => m[1]),
];
const schlechteJsHrefs = jsHrefs.filter((h) => !h.startsWith("#"));
pruefe(`im Skript nur Verweise mit „#“ (${jsHrefs.length} Stellen)`, schlechteJsHrefs.length === 0, schlechteJsHrefs.join(", "));
pruefe("im Skript kein location.href/assign/replace und kein window.open", treffer(/location\.(href\s*=|assign|replace)|window\.open\s*\(/g).length === 0);
const ziele = hrefs.map((h) => h.slice(1));
pruefe("jeder Anker hat sein Ziel", ziele.every((z) => seite.includes(`id="${z}"`)), ziele.join(", "));
const dataUris = (seite.match(/data:[a-z]+\/[a-z0-9.+-]+[;,]/gi) || []).length;
pruefe(`höchstens 40 data:-Adressen (${dataUris})`, dataUris <= 40);
pruefe(`unter 16 MiB (${(groesse / 1024 / 1024).toFixed(2)} MiB)`, groesse < 16 * 1024 * 1024);
pruefe("keine Platzhalter übrig", PLATZHALTER.every((p) => !seite.includes(p)));

if (fehler.length) {
  console.error(`\n${fehler.length} Prüfung(en) gescheitert – vorschau.html wurde NICHT geschrieben.`);
  process.exit(1);
}
writeFileSync(ZIEL, seite);

// -------------------------------------------------------------------------
// 7. Was drinsteckt
// -------------------------------------------------------------------------
const kb = (n) => (n / 1024).toFixed(0) + " KB";
const schriften = (css.match(/url\(data:font\/woff2;base64,[A-Za-z0-9+/=]+\)/g) || []);
console.log(`\nvorschau.html geschrieben: ${kb(groesse)} (${path.relative(WURZEL, ZIEL)})`);
console.log(`  Skript ${kb(Buffer.byteLength(js))}, CSS ${kb(Buffer.byteLength(css))} – davon ${schriften.length} Schriftdateien ${kb(schriften.join("").length)}`);
console.log(`  Bilder A15: ${bilder.map((b) => `${b.sicht} ${b.typ.slice(6)} ${kb(b.daten.length)}`).join(", ")}${magick ? "" : " (ohne ImageMagick als PNG)"}`);
console.log(`  Lizenzen: ${lizenzen.map((l) => `${l.name} ${l.fassung} (${l.lizenz})`).join(", ")}`);
console.log(`  ${stand}`);
