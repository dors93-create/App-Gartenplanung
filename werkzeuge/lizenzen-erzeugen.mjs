// =========================================================================
// Grünriss – die Lizenzliste public/lizenzen.txt erzeugen und prüfen
// -------------------------------------------------------------------------
// Worum es geht: Grünriss enthält Bausteine anderer Leute – Programm-Pakete
// aus npm (MapLibre, proj4, rough.js …), zwei Schriften (Geist, Caveat) und
// three.js für die 3D-Seite. Ihre Lizenzen (MIT, BSD, ISC, OFL …) erlauben
// das, verlangen aber, dass ihr Text mit jeder Kopie weitergegeben wird. Im
// gebauten Bündel (dist/) steht davon nichts mehr: Beim Verkleinern fallen
// die Kommentare weg. Darum stehen die vollen Texte in einer eigenen Datei,
// public/lizenzen.txt. Vite kopiert sie beim Bauen unverändert nach dist/ –
// auf der Live-Adresse heißt sie …/lizenzen.txt.
//
// Das Werkzeug schreibt die Datei aus dem, was wirklich veröffentlicht wird,
// nicht aus einer Liste von Hand:
//   1. Das Bündel der App. Das Werkzeug baut die App wie „npm run build“
//      (dieselbe vite.config.js, Einstieg index.html), aber nur im
//      Arbeitsspeicher – es schreibt nichts nach dist/. Dann liest es, aus
//      welchen Dateien das Bündel besteht. Jede Datei aus
//      node_modules/<paket>/… gehört zu einem Paket. Mitgebaut werden auch
//      die Bausteine in NACHGELADEN (unten): Die App lädt sie erst bei
//      Bedarf. Kleine Hilfsstücke, die Vite selbst beim Bauen einfügt
//      (etwa zum Vorladen von Modulen), gehören zu keinem Paket.
//   2. Die Dateien in public/ (Vite kopiert sie unverändert). Seiten, die
//      mit esbuild gebündelt sind, tragen vor jedem eingebauten Baustein eine
//      Merkzeile „// node_modules/<paket>/…“ – so findet das Werkzeug ihre
//      Pakete. Fremde Dateien, die nicht aus npm kommen (three.js in
//      public/vendor), stehen in der Liste FREMDE_DATEIEN, ihr Lizenztext in
//      werkzeuge/lizenztexte/.
//   3. Pakete, die andere Pakete fertig in ihre eigene Datei eingebaut
//      mitbringen (das Bündel sieht dann nur diese eine Datei):
//        - Liegt neben der Datei eine Quellkarte (….map), nennt sie jede
//          Datei, aus der sie gebaut ist – so bei MapLibre (earcut, pbf …).
//          Hat eine dieser Dateien selbst eine Quellkarte, gilt auch sie.
//        - Sonst zählen die Abhängigkeiten aus der package.json des Pakets,
//          die nicht selbst im Bündel stecken – so bei rough.js
//          (hachure-fill, path-data-parser, points-on-curve, points-on-path).
//   4. Vermerke im Code: Kommentare, die beim Verkleinern erhalten bleiben
//      sollen – sie beginnen mit /*! oder //! oder enthalten @license oder
//      @preserve (dieselbe Regel wie beim Bündler esbuild). Sie stehen am
//      Ende wörtlich da. Nennt ein Vermerk eine Lizenz nur beim Namen, kommt
//      ihr voller Text dazu (Liste VOLLTEXTE) – so die Apache-Lizenz 2.0 beim
//      Helfer „__generator“ aus tslib, den polygon-clipping in seiner
//      UMD-Datei mitbringt. (Diese Datei nimmt esbuild, etwa für die
//      Hol-Seite public/luftbild-holen.html. Vite nimmt für das Bündel der
//      App die ESM-Datei von polygon-clipping – ohne diesen Helfer.)
//
// Der Lizenztext eines Pakets ist seine Datei LICENSE (oder ähnlich), sonst
// der Abschnitt „License“ in seinem Readme. Ist ein eingebautes Paket gar
// nicht installiert, gilt der Vermerk am Anfang seiner Datei, so wie die
// Quellkarte sie enthält. Fehlt alles, bricht das Werkzeug ab – eine Lizenz
// fehlt nie stillschweigend. Ebenso, wenn ein Text keine Copyright-Zeile hat
// (außer bei der „Unlicense“: Sie gibt das Werk ohne Urheber-Vorbehalt frei).
//
// Aufruf (im Projektordner):
//   node werkzeuge/lizenzen-erzeugen.mjs            schreibt public/lizenzen.txt
//   node werkzeuge/lizenzen-erzeugen.mjs --pruefen  vergleicht nur; Ausgang 1,
//                                                   wenn die Datei veraltet ist
//   node werkzeuge/lizenzen-erzeugen.mjs --pruefen --bau dist
//                                  prüft zusätzlich, ob der Bau in dist/
//                                  (nach „npm run build“) dieselbe Datei trägt
// Neu ausführen nach jedem Wechsel einer Paket-Fassung, nach einem neuen
// Paket und wenn sich in public/ eine gebündelte Seite ändert. Die Datei
// ist immer gleich, solange sich daran nichts ändert (kein Datum darin).
// =========================================================================
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ZIEL = path.join(WURZEL, "public", "lizenzen.txt");
const argumente = process.argv.slice(2);
const NUR_PRUEFEN = argumente.includes("--pruefen");
const bauStelle = argumente.indexOf("--bau");
const BAU = bauStelle >= 0 ? path.resolve(argumente[bauStelle + 1] || "") : null;

// -------------------------------------------------------------------------
// Einstellungen
// -------------------------------------------------------------------------
// Bausteine, die die App erst bei Bedarf nachlädt (mit import()). Sie werden
// als zusätzlicher Einstieg mitgebaut. Die Planansicht lädt die App erst
// beim ersten „Plan ansehen“ – und bis sie eingehängt ist (Stufe E6 des
// Bauplans von Schritt 3), sähe der Bau sie sonst gar nicht. Danach ändert
// der Eintrag nichts mehr; er kann bleiben.
const NACHGELADEN = ["src/planansicht.js"];

// Fremde Dateien in public/, die nicht aus npm kommen. Jede Datei in
// public/vendor/ muss hier stehen – sonst bricht das Werkzeug ab.
const FREMDE_DATEIEN = [
  {
    datei: "public/vendor/three-r170.min.js",
    name: "three.js",
    fassung: "r170",
    lizenz: "MIT",
    wozu: "für die 3D-Seite public/grundriss-3d.html",
    // die Datei LICENSE aus dem npm-Paket three@0.170.0 (= r170)
    text: "werkzeuge/lizenztexte/three.js-r170.txt",
  },
];

// Lizenzen, die ein Vermerk nur beim Namen nennt – ihr voller Text liegt bei.
const VOLLTEXTE = [
  { muster: /Apache License,? Version 2\.0/i, titel: "Apache-Lizenz 2.0", text: "werkzeuge/lizenztexte/apache-2.0.txt" },
];

// Lesbare Namen für einige Pakete (sonst gilt der Name des npm-Pakets).
const NAMEN = {
  "maplibre-gl": "MapLibre GL JS",
  roughjs: "rough.js",
  "@fontsource-variable/caveat": "Schrift Caveat",
  "@fontsource-variable/geist": "Schrift Geist",
};

// Lizenzen, die ohne Copyright-Zeile auskommen (Gemeinfreiheit).
const OHNE_COPYRIGHT = new Set(["Unlicense"]);

// -------------------------------------------------------------------------
// Kleine Helfer
// -------------------------------------------------------------------------
const lies = (datei) => readFileSync(datei, "utf8").replace(/\r\n?/g, "\n");
// Ein Text ohne Leerzeilen am Anfang und Leerraum am Ende – die Einrückung
// seiner ersten Zeile bleibt (die Apache-Lizenz beginnt eingerückt).
const buendig = (text) => text.replace(/^(?:[ \t]*\n)+/, "").trimEnd();
const relativ = (datei) => path.relative(WURZEL, datei).split(path.sep).join("/");
// Wie eine Datei des Bündels in der Liste heißt: eine Datei aus einem Paket
// ab ihrem (letzten) „node_modules/“ – so steht dort dasselbe, auch wenn
// node_modules nur eine Verknüpfung auf einen Ordner anderswo ist (Vite
// nennt die Dateien dann mit ihrem echten Ort; gefunden bei der Prüfung des
// Einbaus von Schritt 3). Alle übrigen relativ zum Projektordner.
function anzeigePfad(datei) {
  const pfad = datei.split(path.sep).join("/");
  const stelle = pfad.lastIndexOf("node_modules/");
  return stelle >= 0 ? pfad.slice(stelle) : relativ(datei);
}
const anzeigeName = (name) => NAMEN[name] || name;
const nachName = (a, b) => anzeigeName(a).localeCompare(anzeigeName(b), "de", { sensitivity: "base" }) || a.localeCompare(b);

// Aus einem Pfad, der „node_modules/<paket>/…“ enthält: der Name des Pakets
// (auch mit Bereich, etwa „@mapbox/tiny-sdf“) und der Pfad der Datei im
// Paket. Gilt das letzte „node_modules/“ im Pfad.
function paketImPfad(pfad) {
  const m = /^(.*\/)?node_modules\/((?:@[^/]+\/)?[^/]+)\/(.+)$/.exec(pfad.split("\\").join("/"));
  return m ? { name: m[2], imPaket: m[3], vorne: m[1] || "" } : null;
}

// Wo liegt ein Paket? Wie bei Node: im Ordner node_modules neben dem
// Ausgangsordner, sonst eine Ebene höher – bis zum Projektordner.
function paketOrdner(name, abOrdner = WURZEL) {
  for (let ordner = abOrdner; ; ordner = path.dirname(ordner)) {
    const kandidat = path.join(ordner, "node_modules", name);
    if (existsSync(path.join(kandidat, "package.json"))) return kandidat;
    if (ordner === WURZEL || ordner === path.dirname(ordner)) return null;
  }
}

const paketJson = (ordner) => JSON.parse(lies(path.join(ordner, "package.json")));

// Vermerke im Code: dieselbe Regel wie beim Bündler esbuild („legal
// comments“) – ein Kommentar, der mit /*! oder //! beginnt oder @license
// bzw. @preserve enthält. Gesucht wird von diesen Kennzeichen aus und dann
// der Kommentar drumherum genommen. (Ein Suchen von vorn nach jedem „/*“
// und „//“ ginge in verkleinertem Code schief: Dort steht „//“ auch in
// Adressen wie „https://…“ und „/*“ in Zeichenketten.) Was länger als
// 4000 Zeichen wäre, ist kein Vermerk und zählt nicht.
function vermerkeIn(text) {
  const funde = new Map(); // Anfang -> Kommentar
  const nimm = (anfang, ende) => {
    if (anfang >= 0 && ende > anfang && ende - anfang <= 4000) funde.set(anfang, einruecken(text, anfang, ende));
  };
  for (const m of text.matchAll(/\/\*!|\/\/!|@license|@preserve/gi)) {
    const stelle = m.index;
    const zeilenAnfang = text.lastIndexOf("\n", stelle) + 1;
    const zeilenEnde = text.indexOf("\n", stelle) < 0 ? text.length : text.indexOf("\n", stelle);
    if (m[0] === "/*!") nimm(stelle, text.indexOf("*/", stelle) + 2);
    else if (m[0] === "//!") nimm(stelle, zeilenEnde);
    else {
      // @license oder @preserve: in einem Kommentar /* … */ (kein „*/“
      // zwischen seinem Anfang und der Stelle) oder in einer Zeile „// …“
      const auf = text.lastIndexOf("/*", stelle);
      const zu = text.indexOf("*/", stelle);
      const zeile = text.lastIndexOf("//", stelle);
      if (auf >= 0 && zu >= 0 && !text.slice(auf, stelle).includes("*/")) nimm(auf, zu + 2);
      else if (zeile >= zeilenAnfang) nimm(zeile, zeilenEnde);
    }
  }
  return [...funde.values()];
}
// Ein Vermerk mitten im Code ist oft eingerückt: Haben alle Folgezeilen
// mindestens die Einrückung seiner ersten Zeile, fällt genau diese weg
// (der Text selbst bleibt, wie er ist).
function einruecken(text, anfang, ende) {
  const spalte = anfang - (text.lastIndexOf("\n", anfang) + 1);
  const zeilen = text.slice(anfang, ende).split("\n");
  const folge = zeilen.slice(1);
  const alle = folge.every((z) => !z.trim() || /^[ \t]*/.exec(z)[0].length >= spalte);
  return [zeilen[0], ...folge.map((z) => (alle ? z.slice(Math.min(spalte, z.length)) : z))].join("\n").trimEnd();
}

// -------------------------------------------------------------------------
// 1. Das Bündel der App: welche Dateien stecken darin?
// -------------------------------------------------------------------------
async function dateienDesBuendels() {
  let build;
  try {
    ({ build } = await import("vite"));
  } catch {
    throw new Error("Vite fehlt. Bitte im Projektordner einmal „npm install“ ausführen.");
  }
  const eingaenge = { index: path.join(WURZEL, "index.html") };
  for (const datei of NACHGELADEN) {
    if (!existsSync(path.join(WURZEL, datei))) throw new Error(`${datei} (Liste NACHGELADEN) gibt es nicht – Liste anpassen`);
    eingaenge[path.basename(datei).replace(/\.[^.]+$/, "")] = path.join(WURZEL, datei);
  }
  const ergebnis = await build({
    root: WURZEL,
    configFile: path.join(WURZEL, "vite.config.js"),
    logLevel: "error",
    build: {
      write: false, // nur im Arbeitsspeicher
      copyPublicDir: false,
      reportCompressedSize: false,
      rollupOptions: { input: eingaenge },
    },
  });
  const ids = new Set();
  for (const ausgabe of Array.isArray(ergebnis) ? ergebnis : [ergebnis]) {
    for (const teil of ausgabe.output) if (teil.type === "chunk") for (const id of teil.moduleIds) ids.add(id);
  }
  // „\0…“ sind Hilfsstücke von Vite selbst (keine Datei); „?…“ hängt Vite
  // an, wenn es eine Datei auf besondere Art einbindet.
  return [...ids].filter((id) => !id.startsWith("\0")).map((id) => id.replace(/\?.*$/, ""));
}

// -------------------------------------------------------------------------
// 2. Die Dateien in public/
// -------------------------------------------------------------------------
function dateienIn(ordner) {
  return readdirSync(ordner).flatMap((name) => {
    const voll = path.join(ordner, name);
    return statSync(voll).isDirectory() ? dateienIn(voll) : [voll];
  });
}

// -------------------------------------------------------------------------
// 3. Lizenztext eines Pakets
// -------------------------------------------------------------------------
function lizenzTextVon(paket) {
  if (paket.ordner) {
    const dateien = readdirSync(paket.ordner).sort();
    const datei = dateien.find((d) => /^(licen[cs]e|copying)(\.(md|markdown|txt))?$/i.test(d));
    if (datei) return { text: buendig(lies(path.join(paket.ordner, datei))), woher: datei };
    const readme = dateien.find((d) => /^readme(\.(md|markdown|txt))?$/i.test(d));
    if (readme) {
      const m = /^#{1,6}[ \t]*Licen[cs]e\b[^\n]*\n([\s\S]*?)(?=^#{1,6}[ \t]|(?![\s\S]))/im.exec(lies(path.join(paket.ordner, readme)));
      if (m && /permission|copyright/i.test(m[1])) return { text: buendig(m[1]), woher: `Abschnitt „License“ in ${readme}` };
    }
  }
  // Nicht installiert, aber in einer Quellkarte mit Inhalt: der Vermerk am
  // Anfang der Datei
  if (paket.ausKarte && paket.ausKarte.inhalt) {
    const m = /^\s*(\/\*[\s\S]*?\*\/)/.exec(paket.ausKarte.inhalt.replace(/\r\n?/g, "\n"));
    if (m && /copyright|permission/i.test(m[1])) {
      return { text: m[1].trim(), woher: `Vermerk am Anfang von ${paket.ausKarte.datei} (aus der Quellkarte von ${anzeigeName(paket.wirt)}; das Paket ist nicht installiert)` };
    }
  }
  throw new Error(`Kein Lizenztext für das Paket ${paket.name} gefunden${paket.ordner ? " (" + relativ(paket.ordner) + ")" : " (nicht installiert)"}`);
}

// -------------------------------------------------------------------------
// Alles zusammentragen
// -------------------------------------------------------------------------
async function sammle() {
  // Pakete: Name -> { name, ordner, dateien (Pfade im Paket), wirt, ausKarte }
  //   wirt     in wessen Datei das Paket fertig eingebaut steckt (sonst null)
  //   ausKarte gefunden über eine Quellkarte (dann gilt nur diese Karte)
  const pakete = new Map();
  const vermerke = new Map(); // Text des Vermerks -> Set der Dateien
  const merke = (text, woher) => vermerkeIn(text).forEach((v) => vermerke.set(v, (vermerke.get(v) || new Set()).add(woher)));
  const nimmPaket = (name, ordner, eigenschaften = {}) => {
    if (!pakete.has(name)) pakete.set(name, { name, ordner, dateien: new Set(), wirt: null, ausKarte: null, ...eigenschaften });
    return pakete.get(name);
  };

  // 1. Bündel der App
  const buendel = await dateienDesBuendels();
  for (const datei of buendel) {
    if (/\.(m?js|cjs|ts|css)$/i.test(datei) && existsSync(datei)) merke(lies(datei), anzeigePfad(datei));
    const p = paketImPfad(datei);
    if (!p) continue;
    nimmPaket(p.name, path.join(p.vorne || "/", "node_modules", p.name)).dateien.add(p.imPaket);
  }
  const imBuendel = pakete.size;

  // 2. public/
  const fremde = [];
  const bekannt = new Set(FREMDE_DATEIEN.map((f) => f.datei));
  for (const voll of dateienIn(path.join(WURZEL, "public")).sort()) {
    const datei = relativ(voll);
    if (voll === ZIEL) continue;
    if (datei.startsWith("public/vendor/") && !bekannt.has(datei)) {
      throw new Error(`${datei}: eine fremde Datei ohne Eintrag in FREMDE_DATEIEN – bitte mit ihrer Lizenz eintragen`);
    }
    if (!/\.(html?|m?js|cjs|css)$/i.test(datei)) continue;
    const text = lies(voll);
    merke(text, datei);
    for (const m of text.matchAll(/^[ \t]*\/\/ (node_modules\/\S+)/gm)) {
      const p = paketImPfad(m[1]);
      const ordner = p && paketOrdner(p.name);
      if (!p) continue;
      if (!ordner) throw new Error(`${datei} enthält das Paket ${p.name}, es ist aber nicht installiert – bitte „npm install“ (oder die Seite neu bündeln)`);
      nimmPaket(p.name, ordner).dateien.add(p.imPaket);
    }
  }
  for (const f of FREMDE_DATEIEN) {
    if (!existsSync(path.join(WURZEL, f.datei))) throw new Error(`${f.datei} (Liste FREMDE_DATEIEN) gibt es nicht – Liste anpassen`);
    fremde.push({ ...f, lizenzText: buendig(lies(path.join(WURZEL, f.text))) });
  }

  // 3. Fertig eingebaute Pakete – so lange, bis nichts Neues mehr dazukommt
  const erledigt = new Set();
  for (let neu = true; neu; ) {
    neu = false;
    for (const name of [...pakete.keys()].sort()) {
      if (erledigt.has(name)) continue;
      erledigt.add(name);
      neu = true;
      const paket = pakete.get(name);
      if (!paket.ordner) continue; // nicht installiert (nur aus einer Quellkarte bekannt)
      const wirt = paket.wirt || name;
      const karten = [...paket.dateien].sort().map((d) => path.join(paket.ordner, d + ".map")).filter((k) => existsSync(k));
      for (const karte of karten) {
        const k = JSON.parse(lies(karte));
        (k.sources || []).forEach((quelle, i) => {
          const p = paketImPfad(quelle);
          if (!p || p.name === name) return;
          const eingebaut = nimmPaket(p.name, paketOrdner(p.name, paket.ordner), { wirt, ausKarte: { datei: p.imPaket, inhalt: k.sourcesContent && k.sourcesContent[i] } });
          eingebaut.dateien.add(p.imPaket);
        });
      }
      if (karten.length || paket.ausKarte) continue; // die Karte nennt alles
      for (const abh of Object.keys(paketJson(paket.ordner).dependencies || {}).sort()) {
        if (pakete.has(abh)) continue;
        const ordner = paketOrdner(abh, paket.ordner);
        if (!ordner) throw new Error(`${name} braucht ${abh}, das ist aber nicht installiert – bitte „npm install“`);
        nimmPaket(abh, ordner, { wirt });
      }
    }
  }

  // 4. Lizenztexte und Angaben je Paket
  const liste = [...pakete.values()].map((paket) => {
    const pj = paket.ordner ? paketJson(paket.ordner) : {};
    const { text, woher } = lizenzTextVon(paket);
    const lizenz = typeof pj.license === "string" ? pj.license : "Lizenz siehe Text";
    if (!OHNE_COPYRIGHT.has(lizenz) && !/copyright|©|\(c\)/i.test(text)) {
      throw new Error(`Der Lizenztext von ${paket.name} (${woher}) hat keine Copyright-Zeile – bitte nachsehen`);
    }
    return { ...paket, fassung: pj.version || null, lizenz, text, woher };
  });
  for (const f of fremde) {
    if (!/copyright|©|\(c\)/i.test(f.lizenzText)) throw new Error(`Der Lizenztext von ${f.name} (${f.text}) hat keine Copyright-Zeile`);
  }

  // Vermerke, die eine Lizenz nur beim Namen nennen
  const volltexte = VOLLTEXTE.map((v) => ({ ...v, zu: [...vermerke].filter(([text]) => v.muster.test(text)).flatMap(([, woher]) => [...woher]) }))
    .filter((v) => v.zu.length)
    .map((v) => ({ ...v, lizenzText: buendig(lies(path.join(WURZEL, v.text))) }));

  return { liste, fremde, vermerke, volltexte, imBuendel, buendelDateien: buendel.length };
}

// -------------------------------------------------------------------------
// Die Datei public/lizenzen.txt
// -------------------------------------------------------------------------
const STRICH = "=".repeat(78);
function alsText({ liste, fremde, vermerke, volltexte }) {
  // Reihenfolge: die Pakete nach Namen, jedes eingebaute direkt unter dem
  // Paket, in dessen Datei es steckt
  const oben = liste.filter((p) => !p.wirt).sort((a, b) => nachName(a.name, b.name));
  const reihe = oben.flatMap((p) => [p, ...liste.filter((e) => e.wirt === p.name).sort((a, b) => nachName(a.name, b.name))]);
  if (reihe.length !== liste.length) throw new Error("Ein eingebautes Paket hat keinen Wirt in der Liste");
  const titel = (p) => `${anzeigeName(p.name)}${p.fassung ? " " + p.fassung : ""} – ${p.lizenz}`;

  const zeilen = [
    "Grünriss – Lizenzen der fremden Bausteine",
    "=========================================",
    "",
    "Grünriss benutzt freie Software und Schriften anderer Leute. Ihre Lizenzen",
    "erlauben das. Sie verlangen aber, dass ihr Text mit jeder Kopie mitgeht –",
    "darum stehen hier alle vollständig, so wie die Bausteine sie mitbringen",
    "(die Lizenztexte selbst sind englisch).",
    "",
    "Erzeugt mit „node werkzeuge/lizenzen-erzeugen.mjs“ aus dem, was wirklich",
    "veröffentlicht wird: dem Bündel der App und den Dateien in public/.",
    "Bitte nicht von Hand ändern.",
    "",
    "Übersicht",
    "---------",
    ...reihe.map((p) => (p.wirt ? `      ${titel(p)} (steckt in ${anzeigeName(p.wirt)})` : `  ${titel(p)}${NAMEN[p.name] ? ` (npm-Paket ${p.name})` : ""}`)),
    ...fremde.map((f) => `  ${f.name} ${f.fassung} – ${f.lizenz} (Datei ${f.datei.replace(/^public\//, "")}, ${f.wozu})`),
    "",
    "Dazu am Ende: die Vermerke im Code der Bausteine (wörtlich)" + (volltexte.length ? ` und der volle Text der ${volltexte.map((v) => v.titel).join(", ")} zu einem dieser Vermerke.` : "."),
  ];
  const abschnitt = (kopf, unterzeile, text) => zeilen.push("", "", STRICH, kopf, unterzeile, STRICH, "", text);
  for (const p of reihe) {
    const herkunft = [p.ordner ? `npm-Paket ${p.name}` : `Paket ${p.name}`, p.wirt ? `steckt in ${anzeigeName(p.wirt)}` : null, `Lizenztext: ${p.woher}`];
    abschnitt(titel(p), herkunft.filter(Boolean).join(" · "), p.text);
  }
  for (const f of fremde) abschnitt(`${f.name} ${f.fassung} – ${f.lizenz}`, `Datei ${f.datei}, ${f.wozu}`, f.lizenzText);
  if (vermerke.size) {
    const teile = [...vermerke]
      .sort(([a, wa], [b, wb]) => [...wa].sort()[0].localeCompare([...wb].sort()[0]) || a.localeCompare(b))
      .map(([text, woher]) => `aus ${[...woher].sort().join(", ")}:\n\n${text}`);
    abschnitt("Vermerke im Code der Bausteine (wörtlich)", "Kommentare, die beim Verkleinern erhalten bleiben sollen (/*! …, @license, @preserve)", teile.join("\n\n" + "-".repeat(78) + "\n\n"));
  }
  for (const v of volltexte) abschnitt(v.titel, `voller Text zum Vermerk aus ${[...new Set(v.zu)].sort().join(", ")}`, v.lizenzText);
  // Zeilenenden einheitlich (eine Quellkarte kann „\r\n“ mitbringen)
  return zeilen.join("\n").replace(/\r\n?/g, "\n") + "\n";
}

// -------------------------------------------------------------------------
// Ablauf
// -------------------------------------------------------------------------
try {
  const daten = await sammle();
  const text = alsText(daten);
  const eingebaut = daten.liste.filter((p) => p.wirt).length;
  console.log(`Bündel der App: ${daten.buendelDateien} Dateien, davon aus ${daten.imBuendel} Paketen (Einstieg index.html und ${NACHGELADEN.join(", ")})`);
  console.log(`Pakete insgesamt: ${daten.liste.length} (davon ${eingebaut} fertig eingebaut in anderen), dazu ${daten.fremde.length} fremde Datei(en) in public/`);
  for (const p of [...daten.liste].sort((a, b) => nachName(a.name, b.name))) {
    console.log(`  ${(p.name + " " + (p.fassung || "?")).padEnd(42)} ${p.lizenz.padEnd(14)} ${p.wirt ? "steckt in " + p.wirt : ""}`);
  }
  for (const f of daten.fremde) console.log(`  ${(f.name + " " + f.fassung).padEnd(42)} ${f.lizenz.padEnd(14)} ${f.datei}`);
  console.log(`Vermerke im Code: ${daten.vermerke.size}${daten.volltexte.length ? "; volle Texte dazu: " + daten.volltexte.map((v) => v.titel).join(", ") : ""}`);

  if (NUR_PRUEFEN) {
    const bisher = existsSync(ZIEL) ? lies(ZIEL) : null;
    if (bisher === text) console.log("public/lizenzen.txt ist aktuell (gleich der neu erzeugten Liste).");
    else {
      process.exitCode = 1;
      if (bisher === null) console.error("public/lizenzen.txt FEHLT – bitte erzeugen: node werkzeuge/lizenzen-erzeugen.mjs");
      else {
        const a = bisher.split("\n"), b = text.split("\n");
        const i = a.findIndex((z, n) => z !== b[n]);
        const stelle = i < 0 ? a.length : i;
        console.error(`public/lizenzen.txt ist VERALTET – bitte neu erzeugen: node werkzeuge/lizenzen-erzeugen.mjs`);
        console.error(`  erste Abweichung in Zeile ${stelle + 1}:\n    bisher: ${JSON.stringify(a[stelle] ?? "(Ende)")}\n    neu:    ${JSON.stringify(b[stelle] ?? "(Ende)")}`);
      }
    }
    if (BAU) {
      const kopie = path.join(BAU, "lizenzen.txt");
      if (existsSync(kopie) && lies(kopie) === text) console.log(`${relativ(kopie)}: der Bau trägt dieselbe Datei.`);
      else {
        process.exitCode = 1;
        console.error(`${relativ(kopie)}: ${existsSync(kopie) ? "anders als die neu erzeugte Liste" : "fehlt"} – erst die Liste erzeugen, dann neu bauen (npm run build).`);
      }
    }
  } else {
    writeFileSync(ZIEL, text);
    console.log(`geschrieben: public/lizenzen.txt (${(Buffer.byteLength(text) / 1024).toFixed(1)} KB)`);
  }
} catch (fehler) {
  console.error("FEHLER " + (fehler && fehler.message ? fehler.message : fehler));
  process.exit(1);
}
