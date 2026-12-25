// =========================================================================
// Test der Luftbild-Zeile src/luftbildzeile.js – ohne Browser
// -------------------------------------------------------------------------
// Die Zeile braucht eine Karte (MapLibre), ein paar Elemente der Seite und
// fetch. Alle drei sind hier klein nachgebaut: Die Karte merkt sich nur ihre
// Ebenen (ist die Ebene „nrw-dop-sommer“ da, zeigt sie das Sommerbild), die
// Elemente nur Text, Attribute und Klassen, und fetch antwortet wie der
// Luftbild-Dienst des Landes (Flugdatum) und sein Archiv (Sommerbilder) –
// auf Wunsch erst, wenn der Test es freigibt („Tor“). Es geht nichts ins Netz.
//
// Geprüft wird, was Fahrplan-Schritt 4 (Einbau C7, Bauplan 2.7) von der
// Zeile braucht:
//   1. flugdatum() und flugdaten(): die Flugdaten je Luftbild-Kachel, wie
//      ladeAnalysebild (analysebild.js) sie als „bekannteDaten“ nimmt – mit
//      dem Luftbild-Nachbau: Für die Kachel, die die Zeile schon kennt, geht
//      keine Frage mehr hinaus;
//   2. pruefungBeginnt({ sommerbild: false }) (Rasen und Wege, Zauberstab –
//      Entscheidung F4: auf dem aktuellen Luftbild): Das Sommerbild kommt
//      nicht von selbst – auch nicht, wenn das Flugdatum erst später kommt,
//      und nicht aus einer Suche, die die Prüfung der Bäume und Hecken
//      begonnen hat;
//   3. zeigeAktuelles(): nimmt ein Sommerbild weg – auch ein von Hand
//      eingeschaltetes und eines, nach dem gerade gesucht wird;
//   4. und was bleibt: Die Prüfung der Bäume und Hecken schaltet bei einem
//      Winterbild das Sommerbild von selbst ein und danach wieder aus; von
//      Hand eingeschaltet bleibt es.
// Wie die Zeile im Browser aussieht, prüfen die Browser-Tests (zeichnen,
// vorschlaege).
// Aufruf: npm test (oder node tests/luftbildzeile.test.mjs)
// =========================================================================
import { isDeepStrictEqual as gleich } from "node:util";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { initLuftbildZeile } = await import(new URL("../src/luftbildzeile.js", import.meta.url).href);
const A = await import(new URL("../src/analysebild.js", import.meta.url).href);
const N = require("./luftbild-nachbau.cjs");

let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };

// -------------------------------------------------------------------------
// Die nachgebaute Seite: die Elemente, die die Zeile braucht (index.html)
// -------------------------------------------------------------------------
class Element {
  constructor(id) {
    this.id = id;
    this.hidden = false;
    this.textContent = "";
    this.attribute = {};
    this.klassen = new Set();
    this.hoerer = [];
  }
  setAttribute(name, wert) { this.attribute[name] = String(wert); }
  getAttribute(name) { return name in this.attribute ? this.attribute[name] : null; }
  addEventListener(art, f) { if (art === "click") this.hoerer.push(f); }
  get classList() {
    const k = this.klassen;
    return { toggle: (name, an) => (an ? k.add(name) : k.delete(name)), contains: (name) => k.has(name) };
  }
  klick() { this.hoerer.forEach((f) => f({})); }
}
// Jede Zeile bekommt ihre eigene Seite (sonst hingen mehrere Zeilen an
// demselben Knopf).
let seite = null;
const neueSeite = () => {
  seite = Object.fromEntries(["luftbild", "luftbild-text", "luftbild-sommer", "bilanz", "bilanz-vermerk"].map((id) => [id, new Element(id)]));
  return seite;
};
globalThis.document = { getElementById: (id) => seite[id] || null };

// -------------------------------------------------------------------------
// Die nachgebaute Karte: nur die Ebenen und Quellen
// -------------------------------------------------------------------------
const SOMMERBILD = "nrw-dop-sommer";
function neueKarte() {
  return {
    ebenen: ["hintergrund", "nrw-dop", "maske"],
    quellen: new Set(["nrw-dop"]),
    on() {},
    getLayer(id) { return this.ebenen.includes(id) ? { id } : undefined; },
    removeLayer(id) { this.ebenen = this.ebenen.filter((e) => e !== id); },
    getSource(id) { return this.quellen.has(id) ? {} : undefined; },
    removeSource(id) { this.quellen.delete(id); },
    addSource(id) { this.quellen.add(id); },
    getLayersOrder() { return [...this.ebenen]; },
    addLayer(def, vor) {
      const i = vor ? this.ebenen.indexOf(vor) : this.ebenen.length;
      this.ebenen.splice(i < 0 ? this.ebenen.length : i, 0, def.id);
    },
  };
}

// -------------------------------------------------------------------------
// Der nachgebaute Dienst (fetch): Flugdatum („aktuell“) und Archiv
// -------------------------------------------------------------------------
// Antworten wie beim echten Dienst (Beleg: LUFTBILD_INFO und ARCHIV_INFO in
// tests/zeichnen.test.cjs).
const LUFTBILD_INFO = (datum) =>
  '<?xml version="1.0" encoding="UTF-8"?><msGMLOutput xmlns:gml="http://www.opengis.net/gml"><nw_dop_utm_info_layer><gml:name>DOP Metadaten</gml:name>' +
  (datum ? `<nw_dop_utm_info_feature><Kachelname>32451_5744</Kachelname><Bildflugdatum>${datum}</Bildflugdatum><Bodenauflösung>0.10</Bodenauflösung></nw_dop_utm_info_feature>` : "") +
  "</nw_dop_utm_info_layer></msGMLOutput>";
const ARCHIV_INFO = (daten) =>
  '<?xml version="1.0" encoding="UTF-8"?><msGMLOutput xmlns:gml="http://www.opengis.net/gml"><nw_hist_dop_info_layer><gml:name>Metadaten Historische DOP</gml:name>' +
  daten.map((d) => `<nw_hist_dop_info_feature><Bildflugdatum>${d}</Bildflugdatum><Download der Originalkachel>hist_dop_${d.slice(0, 4)}/epsg_25832/dop10rgbi.jp2</Download der Originalkachel></nw_hist_dop_info_feature>`).join("") +
  "</nw_hist_dop_info_layer></msGMLOutput>";
// Erfundene Adressen (.invalid gibt es nicht – es geht ja nichts ins Netz).
const DIENSTE = {
  ebene: "nrw-dop",
  quellenangabe: "© Geobasis NRW (DOP)",
  kachelnArchiv: (jahrgang) => `https://archiv.invalid/kachel/${jahrgang}/{bbox-epsg-3857}`,
  infoAktuell: "https://dienst.invalid/dop",
  infoArchiv: "https://archiv.invalid/info",
};
// Was der Dienst antwortet (Text – oder null: Status 500), wie oft gefragt
// wurde und ob ein Tor die Antwort zurückhält.
const antwort = { aktuell: LUFTBILD_INFO("05.03.2026"), archiv: ARCHIV_INFO(["2022-06-12", "2024-06-25"]) };
const gefragt = { aktuell: 0, archiv: 0 };
const tore = { aktuell: null, archiv: null };
// Ein Tor: hält jede Antwort dieser Art zurück, bis auf() es öffnet.
function tor(art) {
  let auf;
  tore[art] = new Promise((weiter) => (auf = weiter));
  return () => { tore[art] = null; auf(); };
}
async function dienstFetch(adresse) {
  const art = /LAYERS=nw_dop_utm_info/.test(adresse) ? "aktuell" : /LAYERS=nw_hist_dop_info/.test(adresse) ? "archiv" : null;
  if (!art) throw new TypeError("Failed to fetch (unbekannte Adresse " + adresse + ")");
  gefragt[art]++;
  const text = antwort[art]; // (so, wie es beim Fragen war)
  if (tore[art]) await tore[art];
  if (text === null) return { ok: false, status: 500, text: async () => "Interner Fehler" };
  return { ok: true, status: 200, text: async () => text };
}
globalThis.fetch = dienstFetch;

// Warten, bis alle Antworten verarbeitet sind (ein paar Runden).
const ruhe = async (runden = 4) => { for (let i = 0; i < runden; i++) await new Promise((weiter) => setTimeout(weiter, 0)); };

// Gärten in vier Luftbild-Kacheln (je 40 m × 30 m)
const garten = (ost, nord) => [{ id: `F-${ost}-${nord}`, ring25832: [[ost, nord], [ost + 40, nord], [ost + 40, nord + 30], [ost, nord + 30], [ost, nord]] }];
const GARTEN_A = garten(451100, 5744500); // Kachel 451_5744
const GARTEN_B = garten(452100, 5745500); // Kachel 452_5745
const GARTEN_C = garten(453100, 5745500); // Kachel 453_5745
const GARTEN_D = garten(454100, 5745500); // Kachel 454_5745

// Was die Zeile zeigt (ohne geschützte Leerzeichen) – und die Karte
const text = () => seite["luftbild-text"].textContent.replace(/\u00a0/g, " ");
const knopf = () => seite["luftbild-sommer"];
const knopfAus = () => knopf().getAttribute("aria-disabled") === "true";
const gedrueckt = () => knopf().getAttribute("aria-pressed") === "true";
const AKTUELL_WINTER = "Luftbild vom 05.03.2026 · ohne Laub";
const SOMMERBILD_TEXT = "Sommerbild vom 25.06.2024 · mit Laub";

// Eine frische Zeile auf frischer Karte und Seite
function neueZeile() {
  neueSeite();
  const karte = neueKarte();
  const zeile = initLuftbildZeile(karte, DIENSTE);
  return { zeile, karte, sommer: () => karte.ebenen.includes(SOMMERBILD) };
}

// -------------------------------------------------------------------------
// 1. flugdatum() und flugdaten()
// -------------------------------------------------------------------------
{
  const { zeile } = neueZeile();
  pruefe("vor dem ersten Garten: flugdatum() null, flugdaten() leer", zeile.flugdatum() === null && gleich(zeile.flugdaten(), {}));
  const auf = tor("aktuell");
  zeile.zeige(GARTEN_A);
  await ruhe();
  pruefe("… solange das Flugdatum unterwegs ist: noch null und leer", zeile.flugdatum() === null && gleich(zeile.flugdaten(), {}) && gefragt.aktuell === 1, text());
  auf();
  await ruhe();
  pruefe("das Flugdatum ist da: flugdatum() „2026-03-05“ (JJJJ-MM-TT, wie in analysebild.js), flugdaten() { \"451_5744\": \"2026-03-05\" } – die Kachel unter der Mitte des Grundstücks", zeile.flugdatum() === "2026-03-05" && gleich(zeile.flugdaten(), { "451_5744": "2026-03-05" }) && text() === AKTUELL_WINTER, `${zeile.flugdatum()} ${JSON.stringify(zeile.flugdaten())}`);
  zeile.verberge();
  pruefe("Editor zu: flugdatum() null (kein Garten offen) – flugdaten() kennt die Kachel weiter", zeile.flugdatum() === null && gleich(zeile.flugdaten(), { "451_5744": "2026-03-05" }));
  antwort.aktuell = LUFTBILD_INFO("18.06.2025");
  zeile.zeige(GARTEN_B);
  await ruhe();
  pruefe("ein zweiter Garten in einer anderen Kachel: flugdaten() kennt beide, flugdatum() ist das des offenen Gartens", zeile.flugdatum() === "2025-06-18" && gleich(zeile.flugdaten(), { "451_5744": "2026-03-05", "452_5745": "2025-06-18" }), JSON.stringify(zeile.flugdaten()));
  antwort.aktuell = LUFTBILD_INFO(null);
  zeile.zeige(GARTEN_C);
  await ruhe();
  pruefe("eine echte Auskunft ohne Flugdatum: flugdatum() null, die Kachel fehlt in flugdaten() (dann fragt die Analyse selbst)", zeile.flugdatum() === null && !("453_5745" in zeile.flugdaten()) && Object.keys(zeile.flugdaten()).length === 2);
  antwort.aktuell = null; // Status 500
  zeile.zeige(GARTEN_D);
  await ruhe();
  pruefe("… ebenso ein Dienst, der einen Fehler meldet (nichts gemerkt)", zeile.flugdatum() === null && !("454_5745" in zeile.flugdaten()) && text() === "Luftbild: Flugdatum nicht abrufbar");
  const vorher = gefragt.aktuell;
  antwort.aktuell = LUFTBILD_INFO("05.03.2026");
  zeile.zeige(GARTEN_A);
  await ruhe();
  pruefe("derselbe Garten noch einmal: aus dem Gedächtnis (keine neue Frage), flugdatum() wieder „2026-03-05“", gefragt.aktuell === vorher && zeile.flugdatum() === "2026-03-05");
  const daten = zeile.flugdaten();
  daten["451_5744"] = "1999-01-01";
  pruefe("flugdaten() gibt eine Kopie: Wer sie ändert, ändert nicht, was die Zeile weiß", zeile.flugdaten()["451_5744"] === "2026-03-05");
}

// -------------------------------------------------------------------------
// 1b. … mit ladeAnalysebild und dem Luftbild-Nachbau: bekannteDaten
// -------------------------------------------------------------------------
{
  const nachbau = N.luftbildNachbau({ modus: "sommer" });
  globalThis.fetch = nachbau.holen;
  neueSeite();
  const zeile = initLuftbildZeile(neueKarte(), { ...DIENSTE, infoAktuell: N.DIENST });
  const parcels = [{ id: "TEST-0001", ring25832: N.GRUNDSTUECK_RING }];
  zeile.zeige(parcels);
  for (let i = 0; i < 200 && zeile.flugdatum() === null; i++) await ruhe(1);
  const fragenDerZeile = nachbau.zahl("flugdatum");
  const kacheln = A.kachelnImRahmen(A.rahmenFuerBild(parcels)).map((k) => k.kachel);
  pruefe("Luftbild-Nachbau: Die Zeile fragt einmal (die Kachel unter der Mitte des Grundstücks) und kennt das Flugdatum des Sommerflugs", fragenDerZeile === 1 && zeile.flugdatum() === N.FLUG.sommer && gleich(zeile.flugdaten(), { [N.KACHEL_OST]: N.FLUG.sommer }), JSON.stringify(zeile.flugdaten()));
  const bild = await A.ladeAnalysebild(parcels, { dienst: N.DIENST, holen: nachbau.holen, bekannteDaten: zeile.flugdaten() });
  const fragenDerAnalyse = nachbau.zahl("flugdatum") - fragenDerZeile;
  pruefe("… ladeAnalysebild mit bekannteDaten: flugdaten() fragt nur noch die zweite Kachel (1 statt 2 Fragen nach dem Flugdatum) – und hat für beide Kacheln das Datum", gleich(kacheln.sort(), [N.KACHEL_WEST, N.KACHEL_OST].sort()) && fragenDerAnalyse === 1 && bild.flug.datum === N.FLUG.sommer && bild.flug.kacheln.length === 2 && bild.flug.kacheln.every((k) => k.datum === N.FLUG.sommer), `${fragenDerAnalyse} Fragen · ${JSON.stringify(bild.flug)}`);
  globalThis.fetch = dienstFetch;
}

// -------------------------------------------------------------------------
// 2. pruefungBeginnt({ sommerbild: false }) – Rasen und Wege, Zauberstab
// -------------------------------------------------------------------------
antwort.aktuell = LUFTBILD_INFO("05.03.2026");
{
  // Das Flugdatum (ein Winterbild) kommt erst, nachdem die Prüfung begonnen hat.
  const { zeile, sommer } = neueZeile();
  const auf = tor("aktuell");
  const archivVorher = gefragt.archiv;
  zeile.zeige(GARTEN_A);
  await ruhe();
  zeile.pruefungBeginnt({ sommerbild: false });
  auf();
  await ruhe(8);
  pruefe("Prüfung von Rasen und Wegen (sommerbild: false), das Flugdatum eines Winterbilds kommt erst danach: kein Sommerbild von selbst – das Archiv wird gar nicht gefragt", !sommer() && gefragt.archiv === archivVorher && !gedrueckt() && text() === AKTUELL_WINTER, text());
  pruefe("… der Knopf bleibt bedienbar (wer will, schaltet es selbst ein)", !knopf().hidden && !knopfAus());
  zeile.pruefungEndet();
  pruefe("… und nach dem Ende dieser Prüfung kommt es auch nicht", !sommer());
}
{
  // Gegenprobe: dieselbe Lage in der Prüfung der Bäume und Hecken
  const { zeile, sommer } = neueZeile();
  const auf = tor("aktuell");
  zeile.zeige(GARTEN_A);
  await ruhe();
  zeile.pruefungBeginnt();
  auf();
  await ruhe(8);
  pruefe("Gegenprobe – Prüfung der Bäume und Hecken (wie bisher): Kommt das Flugdatum eines Winterbilds erst danach, kommt dann das Sommerbild von selbst", sommer() && gedrueckt() && text() === SOMMERBILD_TEXT, text());
  zeile.pruefungEndet();
  pruefe("… und geht nach der Prüfung wieder", !sommer() && !gedrueckt() && text() === AKTUELL_WINTER);
}
{
  // Übergang von den Bäumen und Hecken (Teil A) zu Rasen und Wegen (Teil B),
  // während das Archiv für Teil A noch sucht
  const { zeile, sommer } = neueZeile();
  zeile.zeige(GARTEN_A);
  await ruhe();
  const auf = tor("archiv");
  const archivVorher = gefragt.archiv;
  zeile.pruefungBeginnt();
  await ruhe();
  pruefe("Teil A beginnt (Winterbild): das Archiv wird gefragt, die Zeile sagt „Sommerbild wird gesucht …“", gefragt.archiv === archivVorher + 1 && text() === "Sommerbild wird gesucht …" && knopfAus(), text());
  zeile.pruefungEndet();
  zeile.pruefungBeginnt({ sommerbild: false });
  auf();
  await ruhe(8);
  pruefe("… Übergang zu Teil B (pruefungEndet, dann pruefungBeginnt({ sommerbild: false })), dann kommt die Antwort des Archivs: kein Sommerbild – die Zeile zeigt wieder das aktuelle Luftbild, der Knopf ist bedienbar", !sommer() && !gedrueckt() && text() === AKTUELL_WINTER && !knopfAus(), text());
}

// -------------------------------------------------------------------------
// 3. zeigeAktuelles()
// -------------------------------------------------------------------------
{
  const { zeile, sommer } = neueZeile();
  zeile.zeige(GARTEN_A);
  await ruhe();
  knopf().klick();
  await ruhe(8);
  pruefe("von Hand eingeschaltet: das Sommerbild ist zu sehen, der Kopf der Flächenbilanz sagt „Sommerbild 2024 · “", sommer() && gedrueckt() && seite.bilanz.classList.contains("zeigt-sommerbild") && seite["bilanz-vermerk"].textContent === "Sommerbild 2024 · ");
  zeile.zeigeAktuelles();
  pruefe("zeigeAktuelles(): weg wie nach einem zweiten Tipp – die Karte zeigt das aktuelle Luftbild, die Zeile sagt es, der Vermerk im Kopf ist weg", !sommer() && !gedrueckt() && text() === AKTUELL_WINTER && !seite.bilanz.classList.contains("zeigt-sommerbild") && seite["bilanz-vermerk"].textContent === "" && !knopfAus(), text());
  zeile.pruefungBeginnt({ sommerbild: false });
  await ruhe(8);
  zeile.pruefungEndet();
  await ruhe(8);
  pruefe("… während und nach der Prüfung von Rasen und Wegen bleibt es aus", !sommer());
  knopf().klick();
  await ruhe(8);
  pruefe("… wer es danach selbst wieder einschaltet, bekommt es", sommer() && gedrueckt());
  zeile.zeigeAktuelles();
  zeile.zeigeAktuelles();
  pruefe("… zweimal zeigeAktuelles() schadet nicht (aus bleibt aus)", !sommer() && text() === AKTUELL_WINTER);
}
{
  // Während das Archiv noch sucht (von Hand eingeschaltet)
  const { zeile, sommer } = neueZeile();
  zeile.zeige(GARTEN_A);
  await ruhe();
  const auf = tor("archiv");
  knopf().klick();
  await ruhe();
  pruefe("von Hand eingeschaltet, das Archiv sucht noch: „Sommerbild wird gesucht …“, der Knopf ist ausgegraut", text() === "Sommerbild wird gesucht …" && knopfAus());
  zeile.zeigeAktuelles();
  pruefe("zeigeAktuelles() währenddessen: gleich wieder das aktuelle Luftbild in der Zeile, der Knopf bedienbar", text() === AKTUELL_WINTER && !knopfAus() && !gedrueckt(), text());
  auf();
  await ruhe(8);
  pruefe("… kommt die Antwort des Archivs danach, bringt sie kein Sommerbild mehr", !sommer() && text() === AKTUELL_WINTER && !gedrueckt(), text());
}
{
  // Ohne Garten und ohne Sommerbild: nichts geschieht
  const { zeile, sommer } = neueZeile();
  let fehler = null;
  try {
    zeile.zeigeAktuelles();
    zeile.zeige(GARTEN_A);
    await ruhe();
    zeile.zeigeAktuelles();
  } catch (e) {
    fehler = e;
  }
  pruefe("zeigeAktuelles() ohne Sommerbild (auch vor dem ersten Garten): nichts geschieht, die Zeile bleibt", !fehler && !sommer() && text() === AKTUELL_WINTER, String(fehler || text()));
}

// -------------------------------------------------------------------------
// 4. Was bleibt: von Hand eingeschaltet bleibt es nach der Prüfung an
// -------------------------------------------------------------------------
{
  const { zeile, sommer } = neueZeile();
  zeile.zeige(GARTEN_A);
  await ruhe();
  knopf().klick();
  await ruhe(8);
  zeile.pruefungBeginnt();
  await ruhe(8);
  zeile.pruefungEndet();
  pruefe("von Hand eingeschaltet, dann die Prüfung der Bäume und Hecken: das Sommerbild bleibt nach der Prüfung an (wie bisher)", sommer() && gedrueckt());
  const { zeile: zeile2, sommer: sommer2 } = neueZeile();
  antwort.aktuell = LUFTBILD_INFO("18.06.2025");
  zeile2.zeige(GARTEN_B);
  await ruhe();
  zeile2.pruefungBeginnt();
  await ruhe(8);
  pruefe("ein Sommerflug: kein Knopf, kein Sommerbild – auch in der Prüfung der Bäume und Hecken", !sommer2() && knopf().hidden && text() === "Luftbild vom 18.06.2025 · mit Laub", text());
}

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
