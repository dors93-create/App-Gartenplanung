// =========================================================================
// Sind rough.js und die Handschrift Caveat da? (für die Tests der
// Planansicht, Schritt 3)
// -------------------------------------------------------------------------
// Die Planansicht braucht zwei Pakete: rough.js (wackelige Buntstift-
// Striche) und die Handschrift Caveat. Seit dem Einbau (Stufe E1) stehen
// sie in package.json, in genau dieser Fassung – „npm install“ (oder
// „npm ci“) holt sie. Vor dem Einbau wurden sie nur zum Entwickeln
// installiert und waren nach jedem „npm ci“ wieder weg; daher diese
// Prüfung. Sie bleibt: Fehlt ein Paket doch (oder ist eine andere Fassung
// installiert), meldete Node sonst nur englisch „ERR_MODULE_NOT_FOUND …
// 'roughjs'“. Jede Testdatei der Planansicht ruft darum zuerst
// stellePlanPaketeSicher() auf – dann steht da auf Deutsch, was zu tun ist.
//
// Die Datei lässt sich auch im Browser laden (die Testseite der
// Planansicht holt sich hier den Text der Meldung): Sie importiert nichts
// aus Node. Nur die Prüfung selbst liest Dateien – über
// process.getBuiltinModule, das es nur in Node gibt (ab Node 20.16).
// =========================================================================

// Die beiden Pakete in genau der Fassung, für die die Planansicht gebaut
// und geprüft ist (auch die Tabelle der Schriftbreiten, src/schriftmasse.js,
// passt nur zu dieser Fassung von Caveat).
export const PLAN_PAKETE = [
  { paket: "roughjs", fassung: "4.6.6", satzanfang: "rough.js" },
  { paket: "@fontsource-variable/caveat", fassung: "5.3.1", satzanfang: "Die Handschrift Caveat" },
];

// Der Befehl, der beide installiert (in der Fassung aus package.json).
export const PLAN_PAKETE_BEFEHL = "npm install";

// Die Meldung auf Deutsch. „fehlend“ ist die Liste aus fehlendePlanPakete()
// (ohne Angabe: beide fehlen). Fehlt nur eins oder ist eine andere Fassung
// installiert, sagt der erste Satz genau das. (Vor dem Einbau stand hier der
// Text aus dem Bauplan, Abschnitt 5.5, mit „npm install --no-save …“ – seit
// die Pakete in package.json stehen, genügt „npm install“.)
export function planPaketeMeldung(fehlend = PLAN_PAKETE.map((p) => ({ ...p, gefunden: null }))) {
  const fehlen = fehlend.filter((p) => !p.gefunden);
  const anders = fehlend.filter((p) => p.gefunden);
  const befehl = " Bitte im Projektordner ausführen: " + PLAN_PAKETE_BEFEHL;
  if (fehlen.length === PLAN_PAKETE.length) {
    return "rough.js und die Handschrift Caveat fehlen – sie stehen in package.json, sind aber nicht installiert." + befehl;
  }
  const saetze = [
    ...fehlen.map((p) => `${p.satzanfang} fehlt.`),
    ...anders.map((p) => `${p.satzanfang} ist in Fassung ${p.gefunden} installiert, gebraucht wird ${p.fassung}.`),
  ];
  return saetze.join(" ") + befehl;
}

// Welche der beiden fehlen oder haben eine andere Fassung? Gesucht wird im
// Ordner node_modules des Projekts – dort sucht auch Vite beim Bauen.
// Rückgabe: Liste von { paket, fassung, wort, gefunden } (gefunden = die
// installierte Fassung oder null) – leer, wenn alles passt.
export function fehlendePlanPakete() {
  const fs = process.getBuiltinModule("node:fs");
  const fehlend = [];
  for (const p of PLAN_PAKETE) {
    const datei = new URL(`../node_modules/${p.paket}/package.json`, import.meta.url);
    let gefunden = null;
    try {
      gefunden = JSON.parse(fs.readFileSync(datei, "utf8")).version || "?";
    } catch {
      gefunden = null; // nicht installiert
    }
    if (gefunden !== p.fassung) fehlend.push({ ...p, gefunden });
  }
  return fehlend;
}

// Für den Anfang jeder Testdatei: Fehlt etwas, steht die Meldung da, und
// der Test endet sofort mit Fehler (Ausgang 1) – statt später mit einer
// englischen Meldung von Node.
export function stellePlanPaketeSicher() {
  const fehlend = fehlendePlanPakete();
  if (!fehlend.length) return;
  console.error("FEHLER " + planPaketeMeldung(fehlend));
  console.error("\nERGEBNIS: 0 von 1 Prüfungen bestanden");
  process.exit(1);
}
