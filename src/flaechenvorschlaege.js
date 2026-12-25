// =========================================================================
// Grünriss – Vorschläge „Rasen und Wege“ aus dem Luftbild (Schritt 4, Teil B)
// -------------------------------------------------------------------------
// Was flaechen.js im Farb- und Infrarotbild findet (Rasen, Terrassen, Wege,
// Stellplätze, Pools), kommt nicht sofort in den Plan. Es wird – wie die
// Bäume, Hecken und Gartenhäuser aus dem Höhenmodell (Teil A,
// vorschlaege.js) – zuerst ein VORSCHLAG: nummeriert auf der Karte, mit
// „Stimmt · Ändern · Gibt es nicht“ in der Prüf-Karte. Erst nach „Stimmt“
// oder „Ändern“ ist es ein Objekt des Plans.
//
// Dieser Baustein macht das Rechnen dazu und hält ALLE Texte von Teil B an
// einer Stelle. Er bietet dieselben Namen wie vorschlaege.js (Bauplan,
// Festlegung D) – so zeigt die Prüf-Karte beide Teile mit
//   const T = teil === "B" ? FV : V;
// Er kennt weder Karte noch Oberfläche und lässt sich darum ohne Browser
// prüfen (tests/flaechenvorschlaege.test.mjs):
//
//   ausFlaechen      die Funde von flaechen.js → Kandidaten
//   bekanntAusPlan   (NEU C12) was die Nutzerin schon eingezeichnet hat – je
//                    Familie als Ringe in UTM, dazu (nach der Prüfung) die
//                    Beete für sich, für die Option „bekannt“ von
//                    erkenneFlaechen (flaechen.js): Das wird nicht noch
//                    einmal erkannt
//   gehoelzFuerAutos die Hecken, Zäune und Bäume aus dem Plan und aus der
//                    Höhen-Suche in UTM, für die Option „gehoelz“ von
//                    erkenneFlaechen: Sie sind keine abgestellten Autos
//   ordne            Kandidaten → offene Vorschläge, nummeriert – ohne das,
//                    was schon im Plan liegt oder schon beantwortet ist
//   runde, ladung,   welche Vorschläge gerade auf die Karte gehören (Runde 1:
//   gesamtzahl       die sicheren Rasenflächen, Runde 2: alles einzeln)
//   alsObjekt        ein Vorschlag wird ein Objekt des Plans
//   erledige         eine Antwort merken – mit dem Flugdatum, nie einem
//                    Ersatz
//   entfallenDurch   was die Nutzerin selbst einzeichnet, braucht keinen
//                    Vorschlag mehr
//   vorpruefeTipp,   für den Zauberstab: Darf hier getippt werden? Was liegt
//   maskeDarueber,   im Plan schon darüber? Was kommt nach „Übernehmen“ in
//   zauberstabObjekte  den Plan?
//   gebaeudeAusPlan  die Gebäude des Plans als Ringe in UTM (für den
//                    Zauberstab ohne Kataster)
//   ortVon           wo ein Vorschlag steht (sein Innenpunkt) – wie in
//                    Teil A, mit LADUNG_MAX und OFFEN_MAX
//   Texte            titel, begruendung, standAngabe, status, KNOEPFE,
//                    LEISTE, zauberstabHinweis, bilanzZeile, LAENGSTE_TEXTE
//                    (Abschnitt 8)
//
// Die Entscheidungen der Nutzerin (verbindlich, Bauplan 1.1) stehen als
// Werte in STANDARD:
//   F1  sichere Rasenflächen dürfen über „Alle übernehmen“ in den Plan
//       (alleUebernehmenRasen)
//   F2  Terrasse, Weg, Stellplatz und Pool werden vorgeschlagen – jede
//       einzeln (befestigtVorschlagen; „einzeln“ ist eine feste Regel nach
//       Typ, kein Schalter)
//   F4  Teil B wird auf dem aktuellen Luftbild geprüft, nicht auf dem
//       Sommerbild (teilBSommerbild: false)
//
// So liegt ein Vorschlag im Garten (gleiches Format wie in vorschlaege.js):
//   { id: "vb-…", rang: 1, quelle: "luftbild", sicherheit: 0.82,
//     merkmale: ["schatten"], ort: [7.1712, 51.9431],
//     objekt: { typ: "rasen", art: "flaeche", coords: [[lng, lat], …],
//               herkunft: { quelle: "luftbild", stand: "2026-03-05" } } }
//   ort         ein Punkt IM Innern der Fläche (umriss.innenpunkt) – dort
//               steht die Nummer, und daran erkennt eine spätere Suche, was
//               schon beantwortet ist. (Die Mitte der Ecken taugt dafür
//               nicht: Bei einem L-förmigen Weg liegt sie daneben.)
//   stand       das FLUGDATUM des Luftbilds. Fehlt es, fehlt auch „stand“ –
//               nie wird statt seiner das Datum der Höhen genommen
//               (Ergebnis der Bauplan-Prüfung).
// Alle Vorschläge von Teil B stehen zusammen in einem eigenen Feld des
// Gartens (Bauplan, Festlegung C – das Feld legt erst der Einbau C7 an):
//   flaechenvorschlaege: { stand?, offen: [Vorschlag, …], erledigt: [Eintrag, …] }
//   erledigt  je Antwort { typ, ort, antwort, stand? }
//
// Gemessen wird in Metern wie überall in der App (messen.js: UTM wie das
// Kataster). flaechen.js liefert UTM-Meter; für die Karte rechnet
// nachLngLat (messen.js) sie in Länge und Breite um.
// =========================================================================

import polygonClipping from "polygon-clipping";
import proj4 from "proj4";
import {
  kreisRing,
  nachLngLat as utmNachLngLat,
  objektFlaeche,
  polygonFlaeche,
  teilstuecke,
} from "./messen.js";
import { TYPEN, heckenBreite, istBekannterTyp, rangVon, typNameVon, gruppeVon } from "./typen.js";
import { leseDatum, istSommer } from "./luftbild.js";
import * as V from "./vorschlaege.js";
import { innenpunkt, streifenMasse, fuelleRinge, STANDARD as UMRISS_STANDARD } from "./umriss.js";
import { pruefeTipp, STANDARD as ZAUBERSTAB_STANDARD } from "./zauberstab.js";
import { MAX_BILDPUNKTE, BILDPUNKT_M, RAND_M, kachelVon, kachelnImKasten, jahreszeitVon, utmRingeAus } from "./analysebild.js";
import { STANDARD as FLAECHEN_STANDARD } from "./flaechen.js";

// -------------------------------------------------------------------------
// 1. Einstellungen
// -------------------------------------------------------------------------
export const STANDARD = Object.freeze({
  // F1 (Entscheidung der Nutzerin): Sichere Rasenflächen dürfen über „Alle
  // übernehmen“ in den Plan. Steht hier false, ist jeder Rasen einzeln zu
  // prüfen (Runde 2).
  alleUebernehmenRasen: true,
  // F2: Terrasse, Weg, Stellplatz und Pool werden vorgeschlagen – jede
  // einzeln. Steht hier false, schlägt Teil B nur Rasen vor. („Einzeln“ ist
  // kein Schalter: Diese Typen kommen nach ihrem Typ nie in Runde 1.)
  befestigtVorschlagen: true,
  // F4: Rasen und Wege werden auf dem AKTUELLEN Luftbild geprüft (Bäume,
  // Hecken und Gartenhäuser weiter auf dem Sommerbild). Gerechnet wird
  // ohnehin nur mit dem aktuellen Luftbild (analysebild.js, „wms_nw_dop“);
  // der Wert sagt dem Editor (C8), dass die Karte während Teil B das
  // aktuelle Luftbild zeigt – auch wenn das Sommerbild von Hand an war.
  teilBSommerbild: false,
  // Ab dieser Sicherheit darf ein Rasen in Runde 1 – wie SICHER_AB in Teil A
  // (vorschlaege.js).
  sicherAbRasen: V.SICHER_AB,
  // Höchstens so viele offene Vorschläge je Garten (Entscheidung aus der
  // Bauplan-Prüfung) – die vorderen, also die sichersten.
  offenMax: 60,
  // So viele stehen höchstens auf einmal auf der Karte (eine „Ladung“) –
  // wie in Teil A.
  ladungMax: V.LADUNG_MAX,
  // Ein Kandidat entfällt, wenn mehr als dieser Anteil seiner Fläche schon
  // unter Flächen des Plans liegt, die im Plan mindestens so weit oben liegen
  // wie er (gleicher oder höherer Rang, siehe anteileBedeckt). Höher als in
  // Teil A (0,25): Ein Rasen soll nicht verschwinden, weil die Nutzerin schon
  // ein Beet hineingezeichnet hat.
  bedecktMax: 0.5,
  // (C12, nach der Prüfung geändert) Bei Terrasse, Weg und Stellplatz zählen
  // ohne Sommerbild auch gezeichnete Beete mit, obwohl sie im Plan darunter
  // liegen (kahle Beet-Erde sieht dann aus wie Pflaster – Probegarten,
  // Bauplan 8.10). Dann entfällt der Kandidat erst, wenn mehr als dieser
  // Anteil unter Beeten und Flächen gleichen oder höheren Rangs liegt – er
  // muss also fast ganz im Beet liegen (im Probegarten 89 bis 98 %). Vorher
  // galt auch hier bedecktMax (0,5): Ein Weg, über den die Nutzerin ein Beet
  // ein Stück gezeichnet hatte, verschwand dann (ein 1 m breiter Weg schon
  // mit einem Beet 0,5 m darüber; das Beet liegt im Plan UNTER dem Weg – die
  // Nutzerin hat keinen Grund, seine Kante genau zu treffen).
  bedecktMitBeetMax: 0.8,
  // Festlegung F im Bauplan: Ein Rasen, der nicht in Runde 1 darf
  // (Winterbild oder Flugdatum unbekannt, ohne Infrarot, Luftbild aus zwei
  // Flügen), trägt ein Merkmal UND höchstens diese Sicherheit – so bleibt er
  // einzeln, auch wenn das Merkmal beim Lesen verloren geht (gaerten.js
  // kennt die neuen Merkmale erst ab dem Einbau C7).
  einzelnHoechstens: 0.55,
  // Zwei Rasen-Stücke gehören zu EINEM Rasen, wenn sie höchstens so weit
  // (m) auseinander liegen (Einbau C8, siehe inPruefFolge): Die Stücke
  // eines geteilten Rasens (Entscheidung F6 – jedes ein eigener Vorschlag)
  // stoßen an ihren Schnitten aneinander; beim Vereinfachen rückt ein Rand
  // höchstens um einen halben Bildpunkt (0,075 m). Zwei Rasen, die ein Weg
  // trennt, liegen mindestens 0,6 m auseinander (wegMinBreite in
  // flaechen.js). Dazwischen: zwei Bildpunkte.
  rasenZusammenM: 0.3,
});

// Wie Teil B in der Prüf-Karte heißt (Statuszeile, Hinweise).
export const TEIL_NAME = "Rasen und Wege";

// Dieselben Namen wie in vorschlaege.js (Festlegung D – die Prüfung aus
// Schritt 2 nimmt sie: vorschlagkarte.js LADUNG_MAX und OFFEN_MAX). NEU nach
// der Prüfung: Sie fehlten hier.
export const LADUNG_MAX = STANDARD.ladungMax;
export const OFFEN_MAX = STANDARD.offenMax;

// Die Typen, die Teil B vorschlägt – und ihre „Familie“: Eine Antwort gilt
// für die ganze Familie. (Wurde eine Terrasse verworfen und findet die
// nächste Suche an derselben Stelle einen Weg, ist das keine neue Frage.)
export const TYPEN_B = Object.freeze(["rasen", "terrasse", "weg", "stellplatz", "pool"]);
export const FAMILIE = Object.freeze({ rasen: "rasen", terrasse: "befestigt", weg: "befestigt", stellplatz: "befestigt", pool: "pool" });
const BEFESTIGT = ["terrasse", "weg", "stellplatz"];

// Die Merkmale von Teil B (Bauplan 2.5). Der Einbau C7 hängt sie an
// VORSCHLAG_MERKMALE in gaerten.js an – bis dahin fallen sie beim Lesen weg
// (darum hängt keine Regel nur an einem Merkmal, siehe einzelnHoechstens).
//   winterbild     kein Sommerbild: Flugdatum außerhalb Mai bis September –
//                  oder unbekannt (dann fehlt der Stand, und die Begründung
//                  sagt es so)
//   ohne-infrarot  ohne Infrarotbild gerechnet (es fehlte oder lag nicht
//                  genau über dem Farbbild)
//   gemischt       die Fläche reicht über Luftbild-Kacheln aus Flügen
//                  verschiedener Jahreszeit (Kachelgrenze)
//   schatten       zu einem guten Teil im Schatten
//   kies           hell und körnig wie Kies
//   unter-baum     ein Teil liegt unter Baumkronen (dort angenommen)
//   geteilt        Teil einer größeren Fläche (höchstens 24 Ecken je Fläche)
// Dazu aus Teil A: „am-haus“ (Terrasse am Haus) und „an-grenze“ (Stellplatz
// an der Grundstücksgrenze).
export const MERKMALE_B = Object.freeze(["winterbild", "ohne-infrarot", "gemischt", "schatten", "kies", "unter-baum", "geteilt"]);
// Welche Merkmale es je Typ gibt (was nicht in der Liste steht, fällt weg).
export const MERKMALE_JE_TYP = Object.freeze({
  rasen: Object.freeze(["ohne-infrarot", "winterbild", "gemischt", "schatten", "unter-baum", "geteilt"]),
  terrasse: Object.freeze(["am-haus", "kies", "geteilt"]),
  weg: Object.freeze(["kies", "geteilt"]),
  stellplatz: Object.freeze(["an-grenze", "kies", "geteilt"]),
  pool: Object.freeze(["ohne-infrarot", "geteilt"]),
});
// Diese drei halten einen Rasen aus Runde 1 heraus (er ist einzeln zu
// prüfen): Das Grün ist dann unsicherer.
const EINZELN = ["winterbild", "ohne-infrarot", "gemischt"];
// In dieser Folge entscheidet ein Merkmal über die Begründung (das erste,
// das ein Vorschlag trägt – Bauplan 2.5).
const BEGRUENDUNG_FOLGE = ["ohne-infrarot", "winterbild", "gemischt", "schatten", "kies", "unter-baum", "geteilt"];

// Die Antworten, wie sie in „erledigt“ stehen – wie in Teil A.
export const ANTWORTEN = V.ANTWORTEN;
// So viele erledigte Einträge merkt sich ein Garten höchstens (wie Teil A
// und gaerten.js).
const ERLEDIGT_MAX = V.ERLEDIGT_MAX;

// Die Flächen-Typen (für den Zauberstab: Er umfährt nur Flächen – keine
// Linien und keine Bäume).
const FLAECHEN_TYPEN = Object.keys(TYPEN).filter((t) => TYPEN[t].art === "flaeche");

// -------------------------------------------------------------------------
// 2. Kleine Hilfen
// -------------------------------------------------------------------------
const liste = (x) => (Array.isArray(x) ? x : []);
const kopie = (x) => JSON.parse(JSON.stringify(x));
const istPunkt = (p) => Array.isArray(p) && p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]);
// Ein Datum wie „2026-03-05“ – und zwar ein Tag, den es gibt.
const istDatum = (t) => typeof t === "string" && /^\d{4}-\d{2}-\d{2}$/.test(t) && leseDatum(t) !== null;
// Ein Sommerbild (Mai bis September, mit Laub – wie in luftbild.js)?
const istSommerDatum = (t) => istDatum(t) && istSommer(leseDatum(t));
// Ein Winterbild im Wortsinn (November bis März – ohne Laub, wie die
// Luftbild-Zeile „ohne Laub“ sagt)? April und Oktober sind weder Sommer
// noch Winter: Die Zeile sagt dann nichts zum Laub, und die Texte sagen
// nicht „Winterbild“ (NEU nach der Prüfung). Das Merkmal „winterbild“ (nicht
// in Runde 1) bekommt ein Rasen trotzdem: Es heißt „kein Sommerbild“.
const istWinterDatum = (t) => istDatum(t) && !istSommerDatum(t) && (leseDatum(t).monat >= 11 || leseDatum(t).monat <= 3);
// Der schmalste Weg, den flaechen.js als Weg erkennt (m).
const WEG_MIN_BREITE_M = FLAECHEN_STANDARD.wegMinBreite;
// Der Monat eines Datums „JJJJ-MM-TT“ (1 … 12) – oder 0.
const monatVon = (t) => (istDatum(t) ? leseDatum(t).monat : 0);
// Runden auf einen Schritt (0,5 m, 0,1 m …) – ohne Rechenreste.
const aufSchritt = (v, schritt) => Math.round(Math.round(v / schritt + 1e-9) * schritt * 1e6) / 1e6;
// Nur die bekannten Wörter einer Liste – in der festen Reihenfolge der
// erlaubten Wörter, jedes einmal.
const nurBekannte = (woerter, erlaubt) => erlaubt.filter((w) => liste(woerter).includes(w));
// Die Sicherheit: eine Zahl von 0 bis 1 – sonst 0,5 (wie gaerten.js beim
// Lesen).
const sicherheitVon = (s) => (Number.isFinite(s) && s >= 0 && s <= 1 ? s : 0.5);
const hatEigenes = (objekt, schluessel) => Object.prototype.hasOwnProperty.call(objekt, schluessel);

// Länge/Breite → UTM (die Definition von EPSG:25832 legt messen.js beim
// Import an – wie in bestand.js).
const umrechner = proj4("EPSG:4326", "EPSG:25832");
const nachUtm = (p) => umrechner.forward([p[0], p[1]]);

// Ein Ring aus Länge und Breite, sicher geschlossen – oder null, wenn er
// keine drei verschiedenen Ecken hat.
function geschlossenerRing(ring) {
  if (!Array.isArray(ring) || !ring.every(istPunkt)) return null;
  const r = ring.map((p) => [p[0], p[1]]);
  if (r.length && (r[0][0] !== r[r.length - 1][0] || r[0][1] !== r[r.length - 1][1])) r.push([r[0][0], r[0][1]]);
  const verschiedene = new Set(r.map((p) => p[0] + "," + p[1]));
  return r.length >= 4 && verschiedene.size >= 3 ? r : null;
}

// Liegt ein Punkt in einem Ring? (Gerade-ungerade, in Länge und Breite –
// für „drinnen oder draußen“ genügt das.)
function imRing(p, ring) {
  let drin = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) drin = !drin;
  }
  return drin;
}

// Ist das ein brauchbares Objekt von Teil B: eine Fläche eines der fünf
// Typen mit einem Ring?
const istFlaechenObjektB = (o) =>
  !!o && typeof o === "object" && TYPEN_B.includes(o.typ) && o.art === "flaeche" && !!geschlossenerRing(o.coords);

// Ist das ein offener Vorschlag von Teil B, wie ordne ihn liefert?
const istVorschlag = (v) =>
  !!v && v.quelle === "luftbild" && typeof v.id === "string" && Number.isInteger(v.rang) && v.rang >= 1 && istFlaechenObjektB(v.objekt);

// Der Rest-Rasen („Restfläche als Rasen“): Er passt sich von selbst an und
// zählt darum nie als „schon im Plan“.
const istRestRasen = (o) => !!o && o.typ === "rasen" && o.rest === true;

// Eine neue Kennung – wie in Teil A aus Zeit und Zufall, aber mit „vb-“
// davor (ABWEICHUNG: im Bauplan „v-“): So kann eine Kennung von Teil B nie
// die eines Vorschlags von Teil A sein – die Prüf-Karte zeigt beide.
const zufall = () => Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
function neueId(vergeben) {
  let id;
  do id = "vb-" + zufall();
  while (vergeben.has(id));
  vergeben.add(id);
  return id;
}

// Ein Ring in UTM → Länge und Breite, geschlossen (oder null).
function ringNachLngLat(ring, nachLngLat) {
  if (!Array.isArray(ring) || !ring.every(istPunkt)) return null;
  return geschlossenerRing(ring.map((p) => nachLngLat(p)));
}

// Ein Punkt im Innern einer Fläche (Länge und Breite) – gerechnet in UTM,
// damit „möglichst weit vom Rand“ in Metern gilt, nicht in Grad.
function innenpunktLngLat(coords) {
  const utm = coords.map(nachUtm);
  if (!utm.every(istPunkt)) return [coords[0][0], coords[0][1]];
  const p = innenpunkt(utm);
  return p ? utmNachLngLat(p) : [coords[0][0], coords[0][1]];
}

// ortVon(objekt) → [lng, lat] oder null – wo ein Objekt von Teil B steht:
// sein INNENPUNKT (ein Punkt in der Fläche, möglichst weit vom Rand). Dort
// steht die Nummer auf der Karte, und so merkt sich „erledigt“ die Antwort.
// Dieselbe Form wie ortVon in vorschlaege.js (es nimmt das Objekt, nicht den
// Vorschlag) – so kann die Prüfung aus Schritt 2 (pruefung.js, editor.js)
// beide Teile mit T.ortVon(v.objekt) fragen. NEU nach der Prüfung: Dort
// stand vorher die Mitte der Ecken (ortVon aus Teil A) – bei einem L-Weg
// neben der Fläche, und nach „Rückgängig“ fand pruefung.js die Antwort
// nicht wieder (der Eintrag trug den Innenpunkt). Jetzt rechnen ordne,
// erledige und die Prüfung mit derselben Funktion.
// Für etwas anderes als eine Fläche (kommt in Teil B nicht vor): wie
// ortVon in vorschlaege.js.
// Den Innenpunkt zu suchen kostet Rechenzeit (am Handy mit vielen
// Vorschlägen spürbar), und gefragt wird oft nach derselben Fläche – bei jeder Antwort, für jedes
// Schild auf der Karte. Darum merkt sich ortVon das Ergebnis je Eckenliste
// (ORTE; was niemand mehr braucht, räumt der Browser selbst weg). Es ist
// Zeichen für Zeichen dasselbe wie neu gerechnet – darauf verlässt sich die
// Prüfung (sie vergleicht Orte genau). Zur Sicherheit steht dabei, mit
// welchen Ecken gerechnet wurde: Hat jemand die Liste inzwischen verändert,
// wird neu gerechnet. Herausgegeben wird jedes Mal ein eigener Punkt.
const ORTE = new WeakMap(); // Eckenliste → { ecken (als Text), ort }
export function ortVon(objekt) {
  if (!objekt || typeof objekt !== "object") return null;
  if (objekt.art !== "flaeche") return V.ortVon(objekt);
  const coords = geschlossenerRing(objekt.coords);
  if (!coords) return null;
  const ecken = coords.join(" ");
  let gemerkt = ORTE.get(objekt.coords);
  if (!gemerkt || gemerkt.ecken !== ecken) {
    gemerkt = { ecken, ort: innenpunktLngLat(coords) };
    ORTE.set(objekt.coords, gemerkt);
  }
  return [gemerkt.ort[0], gemerkt.ort[1]];
}

// Das Flugdatum an einem Punkt [ost, nord]: das der Luftbild-Kachel, in
// der er liegt (flug.kacheln) – sonst das Flugdatum unter der Mitte des
// Grundstücks (flug.datum). null, wenn keins bekannt ist.
function flugdatumBei(flug, punkt) {
  const f = flug || {};
  if (istPunkt(punkt)) {
    const k = liste(f.kacheln).find((x) => x && x.kachel === kachelVon(punkt));
    if (k) return istDatum(k.datum) ? k.datum : null;
  }
  return istDatum(f.datum) ? f.datum : null;
}

// ueberZweiFluege(flug, ring) → true/false: Reicht die Fläche (Ring in UTM)
// über Luftbild-Kacheln, deren Flugdaten aus verschiedenen Jahreszeiten
// stammen (Sommer – Mai bis September – und sonst)? Gezählt werden nur
// bekannte Daten (flug.kacheln). Ohne Angaben je Kachel gilt, was der Flug
// im Ganzen sagt (flug.einheitlich false → ja).
function ueberZweiFluege(flug, ring) {
  if (!flug) return false;
  const kacheln = liste(flug.kacheln);
  if (!kacheln.length) return flug.einheitlich === false;
  let w = Infinity, s = Infinity, o = -Infinity, n = -Infinity;
  for (const p of liste(ring)) {
    if (!istPunkt(p)) continue;
    if (p[0] < w) w = p[0];
    if (p[0] > o) o = p[0];
    if (p[1] < s) s = p[1];
    if (p[1] > n) n = p[1];
  }
  if (!Number.isFinite(w)) return false;
  const beruehrt = new Set(kachelnImKasten([w, s, o, n]));
  const zeiten = new Set();
  for (const k of kacheln) {
    if (!k || !beruehrt.has(k.kachel)) continue;
    const z = jahreszeitVon(k.datum);
    if (z !== "unbekannt") zeiten.add(z);
  }
  return zeiten.size > 1;
}

// -------------------------------------------------------------------------
// 3. Kandidaten: was flaechen.js gefunden hat
// -------------------------------------------------------------------------
// Ein Kandidat ist ein Vorschlag ohne Kennung und Nummer:
//   { quelle: "luftbild", sicherheit, merkmale, objekt, ort }
// ausFlaechen(ergebnis, { flug, mitInfrarot, nachLngLat, einstellungen })
//   ergebnis     von erkenneFlaechen (flaechen.js): { rasen, befestigt,
//                pools, hinweise, … } – die Funde in UTM-Metern
//   flug         wie ladeAnalysebild ihn liefert: { datum, kacheln,
//                einheitlich }. Das Flugdatum eines Funds ist das der
//                Luftbild-Kachel unter seinem Innenpunkt (sonst flug.datum)
//                – NEU gegenüber dem Bauplan: Liegt ein Rasen an der
//                Kachelgrenze im Winterflug, sagt sein Stand das, auch wenn
//                unter der Mitte des Grundstücks ein Sommerflug liegt.
//   mitInfrarot  ob mit dem Infrarotbild gerechnet wurde (raster.mitInfrarot).
//                Fehlt die Angabe, gilt der Hinweis „ohne-infrarot“ von
//                erkenneFlaechen.
//   nachLngLat   rechnet [ost, nord] in [Länge, Breite] um (Standard: die
//                Hilfe aus messen.js)
// Regeln (Bauplan 2.5 und die Entscheidungen der Nutzerin):
//   - Rasen: Merkmal „winterbild“, wenn sein Flugdatum kein Sommerbild ist
//     oder unbekannt; „ohne-infrarot“ ohne Infrarot; „gemischt“, wenn SEINE
//     Fläche über Luftbild-Kacheln aus Flügen verschiedener Jahreszeit
//     reicht (siehe ueberZweiFluege – NEU nach der Prüfung: vorher bekam
//     jeder Rasen „gemischt“, sobald irgendwo im Ausschnitt, auch nur im
//     Rand, ein anderer Flug lag). Mit einem davon: Sicherheit höchstens
//     0,55 (Festlegung F) – er ist einzeln zu prüfen.
//   - Pool: „ohne-infrarot“ ohne Infrarot (die Begründung sagt sonst
//     „ohne Infrarot – vermutlich Wasser“, und das wäre nicht geprüft).
//   - Bei „kaum Grün“ (Hinweis „kaum-gruen“) keine Terrassen, Wege und
//     Stellplätze – Pools bleiben (sie hängen nicht am Grün). So passt es
//     zum Hinweis in der Leiste (LEISTE.kaumGruen). (flaechen.js lässt sie
//     schon je Luftbild-Kachel weg; hier gilt es für den ganzen Garten,
//     auch wenn nur eine von zwei Kacheln kaum Grün hat – sicher ist
//     sicher.)
//   - befestigtVorschlagen false: nur Rasen.
//   - Herkunft { quelle: "luftbild", stand: Flugdatum } – „stand“ nur, wenn
//     das Flugdatum ein gültiger Tag ist. Fehlt es, fehlt der Stand (nie
//     das Datum der Höhen!).
// Die Reihenfolge macht erst ordne.
export function ausFlaechen(ergebnis, optionen) {
  const { flug = null, mitInfrarot, nachLngLat = utmNachLngLat, einstellungen } = optionen || {};
  const E = { ...STANDARD, ...(einstellungen || {}) };
  const e = ergebnis || {};
  const hinweise = liste(e.hinweise);
  const mitIR = typeof mitInfrarot === "boolean" ? mitInfrarot : !hinweise.includes("ohne-infrarot");
  const kaumGruen = hinweise.includes("kaum-gruen");
  const kandidaten = [];

  const neu = (f, merkmale, sicherheit) => {
    if (!f || !TYPEN_B.includes(f.typ)) return;
    const coords = ringNachLngLat(f.ring, nachLngLat);
    if (!coords) return;
    const innen = istPunkt(f.innen) ? f.innen : innenpunkt(f.ring);
    const datum = flugdatumBei(flug, innen);
    const herkunft = { quelle: "luftbild" };
    if (datum) herkunft.stand = datum;
    const objekt = { typ: f.typ, art: "flaeche", coords, herkunft };
    kandidaten.push({
      quelle: "luftbild",
      sicherheit,
      merkmale: nurBekannte(merkmale, MERKMALE_JE_TYP[f.typ]),
      objekt,
      ort: ortVon(objekt),
    });
  };

  for (const f of liste(e.rasen)) {
    if (!f || f.typ !== "rasen" || !Array.isArray(f.ring)) continue;
    const innen = istPunkt(f.innen) ? f.innen : innenpunkt(f.ring);
    const merkmale = [...liste(f.merkmale)];
    if (!istSommerDatum(flugdatumBei(flug, innen))) merkmale.push("winterbild");
    if (!mitIR) merkmale.push("ohne-infrarot");
    if (ueberZweiFluege(flug, f.ring)) merkmale.push("gemischt");
    let sicherheit = sicherheitVon(f.sicherheit);
    if (EINZELN.some((m) => merkmale.includes(m))) sicherheit = Math.min(sicherheit, E.einzelnHoechstens);
    neu(f, merkmale, sicherheit);
  }
  if (E.befestigtVorschlagen) {
    if (!kaumGruen) {
      for (const f of liste(e.befestigt)) if (f && BEFESTIGT.includes(f.typ)) neu(f, liste(f.merkmale), sicherheitVon(f.sicherheit));
    }
    for (const f of liste(e.pools)) {
      if (!f || f.typ !== "pool") continue;
      neu(f, mitIR ? liste(f.merkmale) : [...liste(f.merkmale), "ohne-infrarot"], sicherheitVon(f.sicherheit));
    }
  }
  return kandidaten;
}

// -------------------------------------------------------------------------
// 4. Steckt ein Kandidat schon im Plan? Ist er schon beantwortet?
// -------------------------------------------------------------------------
// Die Form eines Plan-Objekts als Liste von Vielecken (Länge und Breite),
// wie polygon-clipping sie braucht – oder [] (Linien haben keine Fläche).
function formVon(o) {
  if (!o || typeof o !== "object") return [];
  if (o.art === "kreis") return istPunkt(o.center) && o.radius > 0 ? [[kreisRing(o.center, o.radius)]] : [];
  if (o.art !== "flaeche") return [];
  if (Array.isArray(o.multi)) return o.multi.filter((v) => Array.isArray(v) && v.length && v.every((r) => !!geschlossenerRing(r)));
  const coords = geschlossenerRing(o.coords);
  return coords ? teilstuecke(coords) : [];
}
const formFlaeche = (form) => form.reduce((summe, vieleck) => summe + polygonFlaeche(vieleck), 0);

// Das umschließende Rechteck einer Form [west, süd, ost, nord] (in Länge und
// Breite) – und ob sich zwei davon berühren.
function kastenVon(form) {
  const k = [Infinity, Infinity, -Infinity, -Infinity];
  for (const vieleck of form) for (const ring of vieleck) for (const [x, y] of ring) {
    if (x < k[0]) k[0] = x;
    if (y < k[1]) k[1] = y;
    if (x > k[2]) k[2] = x;
    if (y > k[3]) k[3] = y;
  }
  return k;
}
const beruehren = (a, b) => a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3];

// Die Flächen des Plans, wie anteileBedeckt sie braucht: je Fläche ihr Typ,
// ihr Rang, ihre Form und ihr umschließendes Rechteck – einmal vorbereitet
// für alle Kandidaten. Nur Flächen zählen – Bäume nicht (unter einer Krone
// geht der Rasen weiter), Linien nicht, der Rest-Rasen nicht (er passt sich
// an); ob es einen gibt, steht in „restRasen“.
function planFlaechen(objekte) {
  const flaechen = [];
  for (const o of liste(objekte)) {
    if (!o || o.art !== "flaeche" || istRestRasen(o)) continue;
    const form = formVon(o);
    if (form.length) flaechen.push({ typ: o.typ, rang: rangVon(o), form, kasten: kastenVon(form) });
  }
  return { flaechen, restRasen: liste(objekte).some(istRestRasen) };
}

// Zählen gezeichnete Beete für diesen Kandidaten mit (B1 – C12, nach der
// Prüfung eingeschränkt)? Nur bei Terrasse, Weg und Stellplatz (Familie
// „befestigt“) und nur, wenn sein Luftbild nicht aus dem Sommer ist (sein
// Flugdatum, herkunft.stand; ohne Datum wie im Winter):
//   - Grund (Probegarten, Bauplan 8.10): Kahle Beet-Erde sieht im Winter und
//     Frühjahr aus wie Pflaster („nicht grün und flach“) – im Probegarten
//     lagen vier „Terrassen“ und „Wege“ zu 89 bis 98 % in einem gezeichneten
//     Beet. Liegt ein solcher Vorschlag fast ganz im Beet, ist er fast
//     sicher das Beet (bedecktMitBeetMax).
//   - Im Sommerbild ist ein Beet bepflanzt (grün oder hoch, „unklar“): Was
//     dort befestigt aussieht, ist eher ein echter Weg – etwa durch ein
//     Gemüsebeet, das als eine Fläche gezeichnet ist (im Plan liegt der Weg
//     über dem Beet, Rang 2 > 1). Vorher kam ein solcher Weg nie als
//     Vorschlag, und ein offener verschwand ohne Antwort, wenn die Nutzerin
//     das Beet danach zeichnete (entfallenDurch).
// Ein Pool in einem Beet bleibt ein Vorschlag (hellblau und ohne Infrarot ist
// keine Erde), und ein Rasen bleibt bei der Regel nach Rang (das Beet liegt
// über ihm und zählt ohnehin; ein Rasen, der nur zum Teil in ein Beet
// reicht, bleibt – seinen Rand am Beet richtet die Option „bekannt“ der
// Suche, siehe bekanntAusPlan).
const beeteZaehlen = (objekt) => FAMILIE[objekt.typ] === "befestigt" && !istSommerDatum(objekt.herkunft && objekt.herkunft.stand);

// anteileBedeckt(objekt, plan) → { hoeher, mitBeeten }
// Welcher Anteil der Fläche „objekt“ liegt schon unter Flächen des Plans?
//   hoeher     unter Flächen, die im Plan mindestens so weit oben liegen wie
//              er (Rang ≥ eigener Rang, siehe typen.js): So bleibt ein Pool
//              in einer gezeichneten Terrasse ein Vorschlag (Pool Rang 3,
//              Terrasse 2 – Bauplan 1.2/11), ein Rasen unter einer
//              gezeichneten Terrasse dagegen nicht.
//   mitBeeten  dasselbe samt den gezeichneten Beeten, wenn sie für ihn
//              zählen (beeteZaehlen) – sonst gleich „hoeher“.
// Verschnitten werden nur die Flächen, deren Rechteck das des Objekts
// berührt (sonst dauerte „Automatisch ergänzen“ in einem vollen Plan am
// Handy Sekunden – gemessen: 60 Kandidaten gegen 60 Flächen fast 1 s in
// Node).
function anteileBedeckt(objekt, plan) {
  const nichts = { hoeher: 0, mitBeeten: 0 };
  try {
    const eigene = teilstuecke(objekt.coords);
    const kasten = kastenVon(eigene);
    const eigenerRang = rangVon(objekt);
    const nah = plan.flaechen.filter((f) => beruehren(f.kasten, kasten));
    const hoeher = nah.filter((f) => f.rang >= eigenerRang).map((f) => f.form);
    const beete = beeteZaehlen(objekt) ? nah.filter((f) => f.typ === "beet" && f.rang < eigenerRang).map((f) => f.form) : [];
    if (!hoeher.length && !beete.length) return nichts;
    const gesamt = formFlaeche(eigene);
    if (!(gesamt > 0)) return nichts;
    const anteil = (formen) => (formen.length ? formFlaeche(polygonClipping.intersection(eigene, polygonClipping.union(...formen))) / gesamt : 0);
    const a = anteil(hoeher);
    return { hoeher: a, mitBeeten: beete.length ? anteil([...hoeher, ...beete]) : a };
  } catch (fehler) {
    // Ließ sich das nicht rechnen (sehr selten), gilt die Fläche als frei:
    // Lieber einmal zu viel fragen, als einen Fund still zu verlieren.
    console.warn("Überschneidung ließ sich nicht berechnen:", fehler);
    return nichts;
  }
}

// Steckt der Kandidat schon im Plan? Mehr als bedecktMax unter Flächen, die
// im Plan mindestens so weit oben liegen wie er – oder (bei Terrasse, Weg
// und Stellplatz ohne Sommerbild, B1) mehr als bedecktMitBeetMax unter ihnen
// und gezeichneten Beeten zusammen – oder, bei einem Rasen, es gibt schon
// einen Rest-Rasen (er füllt alles Freie mit Rasen). plan: von planFlaechen.
function schonImPlan(objekt, plan, E) {
  if (objekt.typ === "rasen" && plan.restRasen) return true;
  const a = anteileBedeckt(objekt, plan);
  return a.hoeher > E.bedecktMax || a.mitBeeten > E.bedecktMitBeetMax;
}

// Ist der Kandidat schon beantwortet? Ein Eintrag derselben Familie
// (Rasen · Terrasse, Weg, Stellplatz · Pool), dessen Ort IN der Fläche des
// Kandidaten liegt – und kein neueres Flugdatum. (Der Abstand von 1,5 m aus
// Teil A taugt für Flächen nicht: Bei einer großen Rasenfläche wandert der
// Innenpunkt.) Hat das Land neu geflogen (neueres Datum), darf auch
// Verworfenes noch einmal kommen – der Garten kann sich verändert haben.
// Fehlt ein Datum, lässt sich „neuer“ nicht sagen: Dann bleibt es
// beantwortet.
const istNeuer = (a, b) => istDatum(a) && istDatum(b) && a > b;
function schonErledigt(objekt, erledigt) {
  const familie = FAMILIE[objekt.typ];
  const stand = objekt.herkunft && objekt.herkunft.stand;
  const ring = objekt.coords;
  return erledigt.some(
    (e) => e && FAMILIE[e.typ] === familie && istPunkt(e.ort) && imRing(e.ort, ring) && !istNeuer(stand, e.stand),
  );
}

// -------------------------------------------------------------------------
// 4b. Was schon eingezeichnet ist – für die Suche (NEU C12, Probegarten)
// -------------------------------------------------------------------------
// bekanntAusPlan(objekte) → { rasen: [Ring], befestigt: [Ring], pool: [Ring],
//                             beete: [Ring] }
// Die Option „bekannt“ für erkenneFlaechen (flaechen.js, Abschnitt 7b): die
// Flächen, die die Nutzerin schon eingezeichnet hat und die darum nicht noch
// einmal erkannt werden – ihre Bildpunkte gehören zu keinem Fund der
// Familie. So endet ein Rasen an einem gezeichneten Beet, und in einem
// gezeichneten Beet entsteht im Winterbild keine „Terrasse“ (Probegarten,
// Bauplan 8.10). Der Einbau ruft nur diese Funktion auf und gibt ihr
// Ergebnis unverändert weiter:
//   erkenneFlaechen(raster, { …, bekannt: FV.bekanntAusPlan(objekte) })
// objekte: die Objekte des Plans (Länge und Breite, wie in vorschlaege.js).
// Ringe in UTM (EPSG:25832), geschlossen; eine „über Kreuz“ gezeichnete
// Fläche mit jeder ihrer Schleifen (teilstuecke – wie die Flächenbilanz).
// Jede Liste hat ihre eigenen Kopien der Ringe.
//
// Welche Flächen – die Regel: was im Plan ÜBER der Familie liegt (höherer
// Rang, typen.js) und unter dem sie nicht durchgeht; für Befestigtes dazu
// das Beet, aber mit eigenen Regeln (beete):
//   rasen      Beet, Terrasse, Weg, Stellplatz, Pool und alle Gebäude (Rang
//              1 bis 4). Ein Rasen um sie herum kommt in Stücken (F6) – er
//              geht unter keinem davon durch.
//   befestigt  alle Gebäude (Rang 4) – immer. NICHT der Pool (Rang 3),
//              obwohl er darüber liegt: Eine Terrasse geht unter dem Pool
//              durch (Bauplan 1.2/11; flaechen.js füllt ein Pool-Loch in der
//              Terrasse) – als „bekannt“ schnitte ein gezeichneter Pool ein
//              Loch hinein, und die Terrasse käme in Stücken. Ein Fund, der
//              zum größten Teil im gezeichneten Pool liegt, entfällt ohnehin
//              („schon im Plan“).
//   pool       alle Gebäude (Rang 4).
//   beete      (NEU nach der Prüfung von C12; vorher stand das Beet unter
//              „befestigt“) die gezeichneten Beete – für Befestigtes: Kahle
//              Beet-Erde sieht im Winter aus wie Pflaster (derselbe Grund wie
//              bei beeteZaehlen). Das Beet liegt im Plan aber UNTER Terrasse,
//              Weg und Stellplatz – darum gilt es dort nur ohne Sommerbild,
//              und seine Kante zum Pflaster wird nach der Farbe nachgezogen
//              (flaechen.js, beeteFuerBefestigt): Ein Beet, das ein Stück
//              über einen Weg gezeichnet ist, schneidet ihn nicht mehr ab.
// Nie:
//   - Flächen derselben Familie (ein gezeichneter Rasen für den Rasen, ein
//     gezeichneter Weg für Befestigtes): An einem grob gezeichneten Weg oder
//     Rasen blieben sonst schmale Reststreifen übrig, die als NEUE Vorschläge
//     kämen – die Regel „schon im Plan“ (anteileBedeckt) deckt das besser ab.
//   - ein gezeichneter Rasen für Befestigtes und Pool (er liegt darunter: Eine
//     Terrasse in einem grob gezeichneten Rasen bleibt ein Vorschlag).
//   - Bäume (Kreise): Unter der Krone geht der Rasen weiter.
//   - der Rest-Rasen (er passt sich an und zählt nie als eingezeichnet).
//   - Linien und unbekannte Typen. Ein Zaun hat keine Fläche; eine Hecke hat
//     zwar ihr Band, aber der Rasen darf darunter durchgehen – sie ist wie er
//     „Grün“, und die Flächenbilanz zählt dort nichts doppelt (bilanz.js).
const GEBAEUDE_IM_PLAN = FLAECHEN_TYPEN.filter((t) => TYPEN[t].gruppe === "bebaut");
const BEKANNT_FUER = Object.freeze({
  rasen: Object.freeze(FLAECHEN_TYPEN.filter((t) => TYPEN[t].rang > TYPEN.rasen.rang)),
  befestigt: Object.freeze([...GEBAEUDE_IM_PLAN]),
  pool: Object.freeze([...GEBAEUDE_IM_PLAN]),
  beete: Object.freeze(["beet"]),
});
export function bekanntAusPlan(objekte) {
  const aus = { rasen: [], befestigt: [], pool: [], beete: [] };
  for (const o of liste(objekte)) {
    if (!o || o.art !== "flaeche" || istRestRasen(o)) continue;
    const familien = Object.keys(aus).filter((f) => BEKANNT_FUER[f].includes(o.typ));
    if (!familien.length) continue;
    // Die Außenringe ihrer Teilstücke in UTM. (Ein Loch kann nur eine sehr
    // verschlungen gezeichnete Fläche haben – es zählt hier mit zur Fläche.)
    const ringe = formVon(o)
      .map((vieleck) => vieleck[0].map(nachUtm))
      .filter((ring) => ring.length >= 4 && ring.every(istPunkt));
    for (const f of familien) for (const ring of ringe) aus[f].push(ring.map((p) => [p[0], p[1]]));
  }
  return aus;
}

// gehoelzFuerAutos(objekte, funde) → { linien: [{ punkte, breite }],
//   kreise: [{ mitte, radius }] } in UTM – die Option „gehoelz“ von
//   erkenneFlaechen (flaechen.js, Abschnitt 5b): Was überwiegend darunter
//   liegt, gilt nie als abgestelltes Auto (im Winterbild sieht eine kahle
//   Hecke auf graubrauner Erde sonst so aus, und das Beet würde Stellplatz).
//   objekte  der Plan: alle Hecken, Zäune, Bäume und Nachbarbäume
//   funde    die Kandidaten der Höhen-Suche (ausErkennung in vorschlaege.js),
//            noch ehe die Nutzerin sie geprüft hat: Bäume und Hecken. Eine
//            kurze Hecke (unter HECKE_KEIN_AUTO_AB_M) zählt hier nicht: Ein
//            Auto auf einer Einfahrt entlang der Grenze sieht im Höhenmodell
//            genauso aus und kommt meist selbst als kurze „Hecke“ in Runde 2
//            (gemessen an künstlichen Autos: 3 bis 3,5 m lang, in gut der
//            Hälfte der Lagen) – sonst schaltete die Suche nach Hecken die
//            Auto-Regel gerade dort ab. Bestätigt die Nutzerin eine kurze
//            Hecke, steht sie im Plan und zählt dann doch.
const HECKE_KEIN_AUTO_AB_M = 5.5; // wie heckeAutoLaenge in erkennung.js
// So breit zählt eine Linie dabei (Meter): eine Hecke so breit, wie sie
// wirklich ist – auf der Karte und in der Flächenbilanz dieselbe Breite
// (heckenBreite in typen.js). Ein Zaun hat keine Breite; an ihm wächst oft
// etwas, darum gilt für ihn ein Streifen dieser Breite.
const ZAUN_STREIFEN_M = 0.8;
const linienBreite = (o) => heckenBreite(o) || ZAUN_STREIFEN_M;
export function gehoelzFuerAutos(objekte, funde = []) {
  const aus = { linien: [], kreise: [] };
  const nimm = (o, istFund) => {
    if (!o || typeof o !== "object") return;
    if (o.art === "kreis" && (o.typ === "baum" || o.typ === "nachbarbaum") && istPunkt(o.center) && o.radius > 0) {
      aus.kreise.push({ mitte: nachUtm(o.center), radius: o.radius });
    } else if (o.art === "linie" && (o.typ === "hecke" || o.typ === "zaun") && Array.isArray(o.coords) && o.coords.length >= 2 && o.coords.every(istPunkt)) {
      const punkte = o.coords.map(nachUtm);
      const laenge = punkte.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - punkte[i - 1][0], p[1] - punkte[i - 1][1]) : 0), 0);
      if (istFund && laenge < HECKE_KEIN_AUTO_AB_M) return;
      aus.linien.push({ punkte, breite: linienBreite(o) });
    }
  };
  for (const o of liste(objekte)) nimm(o, false);
  for (const f of liste(funde)) nimm(f && f.objekt, true);
  return aus;
}

// -------------------------------------------------------------------------
// 5. Ordnen und nummerieren
// -------------------------------------------------------------------------
// ordne(kandidaten, { objekte, erledigt, einstellungen }) → offene Vorschläge
//   kandidaten  aus ausFlaechen
//   objekte     die Objekte des Plans
//   erledigt    die schon beantworteten Vorschläge von Teil B
// (Anders als in Teil A gibt es keinen Ersatz-Stand: Ein Kandidat ohne
// Flugdatum bleibt ohne Stand.)
// Was schon im Plan liegt oder schon beantwortet ist, fällt weg, ebenso
// Merkmale, die es für den Typ nicht gibt. Der Rest bekommt Kennung (id)
// und Nummer (rang), in dieser Folge:
//   1. Runde 1 – die sichersten Rasenflächen (höchstens 10), die für sie in
//      Frage kommen (siehe kommtInRunde1): die sichersten zuerst, bei
//      gleicher Sicherheit die größeren;
//   2. alle anderen (Runde 2, einzeln) – NEU im Einbau C8 (Bauplan 8.6/11):
//      erst die übrigen Rasen-Stücke, die Stücke eines Rasens beieinander,
//      dann Terrassen, Wege, Stellplätze und Pools, die sichersten zuerst
//      (siehe inPruefFolge – dort auch, warum).
// Bei Gleichstand bleibt die gelieferte Reihenfolge. Höchstens offenMax
// (60) Vorschläge. Sind es mehr, werden die Plätze nach Runde 1 GERECHT
// über die Familien verteilt (Rasen · Terrasse, Weg, Stellplatz · Pool –
// abwechselnd je die sicherste, siehe gerechtVerteilt; NEU nach der
// Prüfung: vorher nahmen die Rasen-Teile mit Sicherheit bis 1 alle Plätze,
// und Terrassen, Wege und Pools kamen nie zum Zug). Die Eingaben bleiben
// unverändert.
export function ordne(kandidaten, optionen) {
  const { objekte = [], erledigt = [], einstellungen } = optionen || {};
  const E = { ...STANDARD, ...(einstellungen || {}) };
  const plan = planFlaechen(objekte);
  const schon = liste(erledigt);
  const uebrig = [];
  liste(kandidaten).forEach((k, nr) => {
    if (!k || !istFlaechenObjektB(k.objekt)) return;
    const objekt = { ...k.objekt, coords: geschlossenerRing(k.objekt.coords) };
    const merkmale = nurBekannte(k.merkmale, MERKMALE_JE_TYP[objekt.typ]);
    let sicherheit = sicherheitVon(k.sicherheit);
    if (objekt.typ === "rasen" && EINZELN.some((m) => merkmale.includes(m))) sicherheit = Math.min(sicherheit, E.einzelnHoechstens);
    const kandidat = {
      quelle: "luftbild",
      sicherheit,
      merkmale,
      objekt,
      // Der Ort ist immer ortVon(objekt) – so finden erledige und die
      // Prüfung ihn genau wieder (siehe ortVon).
      ort: ortVon(objekt),
      flaeche: objektFlaeche(objekt),
      nr,
    };
    if (schonImPlan(objekt, plan, E)) return;
    if (schonErledigt(objekt, schon)) return;
    uebrig.push(kandidat);
  });
  const runde1 = uebrig.filter((k) => kommtInRunde1(k, E)).sort(folge).slice(0, E.ladungMax);
  const rest = inPruefFolge(gerechtVerteilt(uebrig.filter((k) => !runde1.includes(k)).sort(folge), E.offenMax - runde1.length), E);
  const vergeben = new Set();
  return [...runde1, ...rest].slice(0, E.offenMax).map((k, i) => ({
    id: neueId(vergeben),
    rang: i + 1,
    quelle: "luftbild",
    sicherheit: k.sicherheit,
    merkmale: [...k.merkmale],
    ort: [k.ort[0], k.ort[1]],
    objekt: kopie(k.objekt),
  }));
}

// Die Folge innerhalb einer Runde: die sichersten zuerst, bei gleicher
// Sicherheit die größeren, sonst wie geliefert.
const folge = (a, b) => b.sicherheit - a.sicherheit || b.flaeche - a.flaeche || a.nr - b.nr;

// inPruefFolge(kandidaten, E) → dieselben Kandidaten in der Folge, in der
// die Prüf-Karte sie nach Runde 1 zeigt (Runde 2, alles einzeln):
//   1. die Rasen-Stücke – die Stücke EINES Rasens beieinander (siehe
//      rasenGruppen); die Rasen in der Folge ihres sichersten Stücks, bei
//      gleicher Sicherheit der größte zuerst; in einem Rasen die Stücke
//      nach Sicherheit und Fläche;
//   2. dann Terrassen, Wege, Stellplätze und Pools – die sichersten zuerst,
//      bei gleicher Sicherheit die größeren.
// Warum (Entscheidung im Einbau C8, Bauplan 8.5 und 8.6/11): Vorher galt
// für alles nur „die sichersten zuerst“. Im Frühjahrs- und im Winterbild
// tragen aber alle Rasen-Stücke die Sicherheit höchstens 0,55 – eine Regel
// (Festlegung F: sie sind einzeln zu prüfen), kein gemessener Wert –, das
// Befestigte bis 0,85. Im April kamen darum im Garten erst 15 befestigte
// Vorschläge (darunter Dächer und Autos, Bauplan 8.6/4), dann 8
// Rasen-Stücke, die Stücke eines Rasens nach ihrer Größe durcheinander.
// Jetzt:
//   - In jeder Jahreszeit dieselbe Folge: erst der Rasen, dann Wege und
//     Plätze – im Sommer steht er mit „Alle n übernehmen“ ohnehin vorn
//     (Runde 1).
//   - Die Stücke eines Rasens (F6: jedes ein eigener Vorschlag und ein
//     eigenes Objekt) haben aufeinanderfolgende Nummern und stehen meist in
//     derselben Ladung auf der Karte – so prüft man einen Rasen am Stück und
//     sieht dabei, wo seine Stücke aneinanderstoßen.
//   - Der Rasen ist meist die größte Fläche: Wer nach ein paar Antworten
//     „Später“ tippt, hat das Meiste schon im Plan.
// F1, F2 und F6 bleiben, wie sie sind: Runde 1 ändert sich nicht (nur
// sichere Rasen, „Alle n übernehmen“ nur für sie), Befestigtes und Pools
// kommen nie in Runde 1 und sind einzeln zu prüfen, jedes Rasen-Stück
// bleibt ein eigener Vorschlag. Welche Kandidaten bei mehr als offenMax
// einen Platz bekommen, entscheidet vorher gerechtVerteilt – hier ändert
// sich nur die Folge.
function inPruefFolge(kandidaten, E) {
  const rasen = kandidaten.filter((k) => k.objekt.typ === "rasen");
  const andere = kandidaten.filter((k) => k.objekt.typ !== "rasen").sort(folge);
  const gruppen = rasenGruppen(rasen, E.rasenZusammenM).map((g) => g.sort(folge));
  const summe = (g) => g.reduce((s, k) => s + k.flaeche, 0);
  gruppen.sort((a, b) => b[0].sicherheit - a[0].sicherheit || summe(b) - summe(a) || a[0].nr - b[0].nr);
  return [...gruppen.flat(), ...andere];
}

// rasenGruppen(rasen, abstand) → [[Kandidat, …], …]
// Welche Rasen-Stücke gehören zu einem Rasen? Die, die höchstens „abstand“
// Meter auseinander liegen (gerechnet in UTM) – auch über ein drittes Stück
// hinweg (zusammenhängend wie bei einer Kette). Jedes Stück steht in genau
// einer Gruppe.
function rasenGruppen(rasen, abstand) {
  const ringe = rasen.map((k) => k.objekt.coords.map(nachUtm));
  const kaesten = ringe.map((r) => {
    const k = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, y] of r) {
      if (x < k[0]) k[0] = x;
      if (y < k[1]) k[1] = y;
      if (x > k[2]) k[2] = x;
      if (y > k[3]) k[3] = y;
    }
    return k;
  });
  // Wer gehört zu wem? (Jedes Stück zeigt auf ein anderes seiner Gruppe –
  // am Ende auf das erste.)
  const chef = rasen.map((_, i) => i);
  const oberster = (i) => (chef[i] === i ? i : (chef[i] = oberster(chef[i])));
  for (let i = 0; i < rasen.length; i++) {
    for (let j = i + 1; j < rasen.length; j++) {
      const a = kaesten[i], b = kaesten[j];
      if (a[0] - abstand > b[2] || b[0] - abstand > a[2] || a[1] - abstand > b[3] || b[1] - abstand > a[3]) continue;
      if (ringAbstand(ringe[i], ringe[j]) <= abstand) chef[oberster(j)] = oberster(i);
    }
  }
  const gruppen = new Map();
  rasen.forEach((k, i) => {
    const g = oberster(i);
    if (!gruppen.has(g)) gruppen.set(g, []);
    gruppen.get(g).push(k);
  });
  return [...gruppen.values()];
}

// Der kleinste Abstand zweier Ringe (Punktfolgen in Metern): 0, wenn sich
// zwei Kanten schneiden, sonst der kleinste Abstand einer Ecke des einen
// zu einer Kante des anderen. (Liegt ein Ring ganz im anderen, zählt das
// hier nicht – Rasen-Stücke überlappen sich nie.)
function ringAbstand(a, b) {
  let min = Infinity;
  for (let i = 0; i + 1 < a.length; i++) {
    for (let j = 0; j + 1 < b.length; j++) {
      if (kantenSchneiden(a[i], a[i + 1], b[j], b[j + 1])) return 0;
      min = Math.min(min, punktKante(a[i], b[j], b[j + 1]), punktKante(b[j], a[i], a[i + 1]));
    }
  }
  return min;
}
// Abstand eines Punkts p zur Strecke a–b.
function punktKante(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}
// Schneiden sich die Strecken p1–p2 und q1–q2 (echt, über Kreuz)?
function kantenSchneiden(p1, p2, q1, q2) {
  const seite = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  return seite(p1, p2, q1) * seite(p1, p2, q2) < 0 && seite(q1, q2, p1) * seite(q1, q2, p2) < 0;
}

// gerechtVerteilt(kandidaten, platz) → höchstens „platz“ Kandidaten
// kandidaten: nach Sicherheit geordnet. Passen alle, bleiben alle. Sonst
// reihum je Familie (in der Folge ihrer sichersten) der nächste – bis die
// Plätze voll sind; hat eine Familie keine mehr, teilen sich die anderen
// den Rest.
function gerechtVerteilt(kandidaten, platz) {
  if (kandidaten.length <= platz) return kandidaten.slice();
  const schlangen = new Map();
  for (const k of kandidaten) {
    const f = FAMILIE[k.objekt.typ];
    if (!schlangen.has(f)) schlangen.set(f, []);
    schlangen.get(f).push(k);
  }
  const reihen = [...schlangen.values()];
  const gewaehlt = [];
  while (gewaehlt.length < platz && reihen.some((r) => r.length)) {
    for (const r of reihen) if (r.length && gewaehlt.length < platz) gewaehlt.push(r.shift());
  }
  return gewaehlt;
}

// -------------------------------------------------------------------------
// 6. Runden und Ladungen
// -------------------------------------------------------------------------
// Kommt ein Vorschlag für Runde 1 („Alle übernehmen“) in Frage? Nur ein
// Rasen (F1) – mindestens sicherAbRasen sicher und ohne die Merkmale, die
// ihn einzeln halten (EINZELN). Terrassen, Wege, Stellplätze und Pools nie:
// Das ist eine feste Regel nach Typ (F2), sie hängt an keinem Merkmal.
// NEU nach der Prüfung: und mindestens rasenMin (4 m²) groß – kleiner lohnt
// die Prüfung nicht; flaechen.js schlägt so kleine Teile ohnehin nicht mehr
// allein vor (doppelte Sicherung).
function kommtInRunde1(v, E = STANDARD) {
  if (!E.alleUebernehmenRasen) return false;
  if (!v || !v.objekt || v.objekt.typ !== "rasen") return false;
  if (EINZELN.some((m) => liste(v.merkmale).includes(m))) return false;
  if (!(objektFlaeche(v.objekt) >= FLAECHEN_STANDARD.rasenMin)) return false;
  return sicherheitVon(v.sicherheit) >= E.sicherAbRasen;
}

// In welcher Runde steht ein offener Vorschlag – 1 oder 2? Runde 1 sind
// genau die Nummern, die ordne ihr gegeben hat: Sie kommen für Runde 1 in
// Frage und tragen eine Nummer bis 10 (wie in Teil A).
export const runde = (v, einstellungen) => {
  const E = { ...STANDARD, ...(einstellungen || {}) };
  return kommtInRunde1(v, E) && v.rang <= E.ladungMax ? 1 : 2;
};

// Welche Vorschläge gehören gerade auf die Karte? Rückgabe { runde, ids }
// (die Kennungen nach Nummer geordnet) – genau wie in Teil A:
//   - Ist noch ein Vorschlag aus Runde 1 offen: Runde 1 – alle ihre offenen
//     („Alle n übernehmen“ meint genau diese).
//   - Sonst Runde 2 – in Ladungen zu je höchstens 10: die offenen aus dem
//     niedrigsten Zehner der Nummern (1–10, 11–20, …), in dem noch einer
//     offen ist.
//   - Ist nichts offen: { runde: null, ids: [] }.
// Gezählt werden nur Vorschläge von Teil B (Quelle „luftbild“).
export function ladung(offen, einstellungen) {
  const E = { ...STANDARD, ...(einstellungen || {}) };
  const alle = liste(offen)
    .filter(istVorschlag)
    .sort((a, b) => a.rang - b.rang);
  if (!alle.length) return { runde: null, ids: [] };
  const erste = alle.filter((v) => runde(v, E) === 1);
  if (erste.length) return { runde: 1, ids: erste.slice(0, E.ladungMax).map((v) => v.id) };
  const zehner = (v) => Math.floor((v.rang - 1) / E.ladungMax);
  const jetzt = zehner(alle[0]);
  return {
    runde: 2,
    ids: alle
      .filter((v) => zehner(v) === jetzt)
      .slice(0, E.ladungMax)
      .map((v) => v.id),
  };
}

// Die Zahl hinter „von“ in „Rasen und Wege · 7 von 9“: die höchste Nummer
// der offenen Vorschläge von Teil B (wie in Teil A).
export const gesamtzahl = (offen) => liste(offen).filter(istVorschlag).reduce((max, v) => Math.max(max, v.rang), 0);

// -------------------------------------------------------------------------
// 7. Antworten
// -------------------------------------------------------------------------
// Ein Vorschlag wird ein Objekt des Plans – genau wie in Teil A: eine Kopie
// seines Objekts mit der Kennung „id“, samt Herkunft (quelle „luftbild“,
// stand = Flugdatum).
export const alsObjekt = V.alsObjekt;

// Ein neuer, leerer Zustand von Teil B: { stand?, offen: [], erledigt: [] }.
// stand ist das Flugdatum – fehlt es, fehlt auch stand.
export function neuerZustand(flugdatum) {
  const z = { offen: [], erledigt: [] };
  if (istDatum(flugdatum)) z.stand = flugdatum;
  return z;
}

// Eine Antwort merken: Der Vorschlag „id“ verschwindet aus „offen“ und
// steht mit Typ, Ort (ortVon(v.objekt), sein Innenpunkt – derselbe Punkt,
// mit dem die Prüfung ihn wiederfindet), Antwort und Stand unter
// „erledigt“.
// Der Stand kommt NUR aus der Herkunft des Vorschlags (dem Flugdatum) – kein
// Ersatz (anders als in Teil A gibt es hier kein Datum der ganzen Suche,
// das an seine Stelle träte). Rückgabe: der neue Zustand (der alte bleibt
// unverändert); ist „id“ nicht offen, der Zustand unverändert. Unter
// „erledigt“ bleiben höchstens 1000 Einträge, die neuesten.
export function erledige(zustand, id, antwort) {
  if (!ANTWORTEN.includes(antwort)) {
    // Ein Fehler im Programm, nicht in den Daten – darum sofort und deutlich.
    throw new Error(`flaechenvorschlaege.js: unbekannte Antwort „${antwort}“ (erlaubt: ${ANTWORTEN.join(", ")}).`);
  }
  const z = zustand || {};
  const offen = liste(z.offen);
  const v = offen.find((x) => x && x.id === id && istFlaechenObjektB(x.objekt));
  if (!v) return zustand;
  const eintrag = { typ: v.objekt.typ, ort: ortVon(v.objekt), antwort };
  const stand = v.objekt.herkunft && v.objekt.herkunft.stand;
  if (istDatum(stand)) eintrag.stand = stand;
  return {
    ...z,
    offen: offen.filter((x) => x !== v),
    erledigt: [...liste(z.erledigt), eintrag].slice(-ERLEDIGT_MAX),
  };
}

// Was die Nutzerin selbst einzeichnet oder ändert, braucht keinen Vorschlag
// mehr: Rückgabe die offenen Vorschläge ohne die, die nun „schon im Plan“
// sind (dieselbe Regel wie bei ordne: mehr als die Hälfte unter Flächen
// gleichen oder höheren Rangs – eine Terrasse, ein Weg oder Stellplatz aus
// einem Winterbild auch, wenn er fast ganz in einem Beet liegt, C12 und ihre
// Prüfung, siehe beeteZaehlen; der Stand des Vorschlags sagt, ob Winter).
// Die übrigen behalten Kennung und Nummer. Ein so entfallener Vorschlag
// kommt nicht unter „erledigt“.
//   vonHand  NUR, was die Nutzerin eben selbst gezeichnet oder geändert hat
//            – dazu zählen Objekte aus dem Zauberstab. Wählt sie
//            „Restfläche als Rasen“, gehört der neue Rest-Rasen hinein:
//            Dann entfallen alle offenen Rasen-Vorschläge (befestigte und
//            Pools bleiben). Nie den ganzen Plan mitgeben und nie, was eben
//            aus einem Vorschlag übernommen wurde oder mit „Rückgängig“
//            zurückkam (Gründe wie in vorschlaege.js, entfallenDurch).
// (Passt sich der Rest-Rasen nur von selbst an, ist das keine Änderung von
// Hand.)
export function entfallenDurch(offen, vonHand, einstellungen) {
  const E = { ...STANDARD, ...(einstellungen || {}) };
  const plan = planFlaechen(vonHand);
  return liste(offen).filter((v) => !(istVorschlag(v) && schonImPlan(v.objekt, plan, E)));
}

// Wie viele Antworten waren „übernommen“ und wie viele „verworfen“? – wie
// in Teil A.
export const antwortZahlen = V.antwortZahlen;

// -------------------------------------------------------------------------
// 7b. Der Zauberstab
// -------------------------------------------------------------------------
// Der Typ muss vor dem Tipp gewählt sein – und eine Fläche sein (der
// Zauberstab umfährt keine Linien und keine Bäume). Alles andere ist ein
// Fehler im Programm.
function pruefeFlaechenTyp(typ, wer) {
  if (!FLAECHEN_TYPEN.includes(typ)) {
    throw new Error(`flaechenvorschlaege.js (${wer}): „${typ}“ ist kein Flächen-Typ (erlaubt: ${FLAECHEN_TYPEN.join(", ")}).`);
  }
}

// vorpruefeTipp(raster, tipp, typ) →
//   { geht: true, hinweis: null | "hoch", hoehe }
//   { geht: false, grund: "ausserhalb" | "gebaeude" | "keine-daten" | "zu-gross" }
// Darf hier getippt werden? Abgelehnt wird nur außerhalb des Grundstücks, in
// einem Gebäude (außer der Typ ist ein Gebäude), wo das Luftbild keine Daten
// hat – und bei einem zu großen Ausschnitt (nur ein Schutz). Die Höhe am
// Tipp lehnt NIE ab (Ergebnis der Bauplan-Prüfung: im Höhenmodell stand dort
// oft ein Auto oder ein Zelt). Bei Rasen und Beet gibt sie nur den weichen
// Hinweis „hoch“: Laut Höhenmodell steht am Tipp etwas über 0,5 m hoch
// (zauberstab.js, hinweisHoehe). hoehe: die Höhe am Tipp – das Größere aus
// dem Median in 1 m Umkreis und der Höhe des getippten Bildpunkts (so zählt
// auch ein kleiner Strauch oder Tisch genau am Tipp; m, NaN = unbekannt).
// raster: aus analyseRaster (null, solange das Luftbild noch fehlt – dann
// „keine-daten“); tipp: [ost, nord] in UTM; typ: der gewählte Flächen-Typ.
export function vorpruefeTipp(raster, tipp, typ) {
  pruefeFlaechenTyp(typ, "vorpruefeTipp");
  if (!raster) return { geht: false, grund: "keine-daten" };
  const p = pruefeTipp(raster, tipp, typ);
  if (!p.geht) return { geht: false, grund: p.grund };
  return { geht: true, hinweis: p.hinweis === "hoch" ? "hoch" : null, hoehe: p.hoehe };
}

// maskeDarueber(raster, objekte, typ) → Uint8Array über dem Raster
// („gefuellt“ für den Zauberstab): 1, wo die Mitte eines Bildpunkts unter
// einem Objekt des Plans liegt, das im Plan ÜBER dem gewählten Typ liegt
// (Rang größer als der des Typs). Löcher dort füllt der Zauberstab – eine
// Terrasse geht unter dem gezeichneten Pool durch, ein Rasen unter dem Beet.
// NEU gegenüber dem Bauplan (der nur Flächen nennt): auch Bäume (Rang 5) –
// unter ihrer Krone geht der Rasen weiter, so wie ihn die Flächenbilanz
// zählt; sonst bliebe unter jedem Baum ein Loch. Der Rest-Rasen zählt nie;
// Linien haben keine Fläche.
export function maskeDarueber(raster, objekte, typ) {
  pruefeFlaechenTyp(typ, "maskeDarueber");
  const W = raster.breite, H = raster.hoehe;
  const maske = new Uint8Array(W * H);
  const eigenerRang = rangVon({ typ });
  for (const o of liste(objekte)) {
    if (!o || istRestRasen(o) || !(rangVon(o) > eigenerRang)) continue;
    for (const vieleck of formVon(o)) {
      const ringe = vieleck.map((ring) => ring.map((p) => raster.zuPixel(nachUtm(p))));
      fuelleRinge(maske, W, H, ringe);
    }
  }
  return maske;
}

// zauberstabObjekte(form, typ, flug) → [Objekt]
// Was „Übernehmen“ in den Plan legt: je Ring der Form (zauberstab.js,
// form(i): { ringe: [Ring in UTM], … }) eine Fläche
//   { typ, art: "flaeche", coords: [[lng, lat], …],
//     herkunft: { quelle: "luftbild", stand: Flugdatum } }
// – ohne Kennung (die gibt der Editor). flug: wie ladeAnalysebild ihn
// liefert ({ datum, kacheln }) – das Flugdatum eines Rings ist das der
// Luftbild-Kachel unter seinem Innenpunkt, genau wie bei den Vorschlägen
// (ausFlaechen). NEU nach der Prüfung: vorher ein Datum für alle Ringe –
// dieselbe Fläche trug dann aus dem Zauberstab einen anderen Stand als als
// Vorschlag. (Die alte Form mit einem einzelnen Datum „JJJJ-MM-TT“ geht
// weiter.) „stand“ nur mit gültigem Flugdatum (nie das Datum der Höhen).
// Ringe ohne drei verschiedene Ecken fallen weg.
export function zauberstabObjekte(form, typ, flug, { nachLngLat = utmNachLngLat } = {}) {
  pruefeFlaechenTyp(typ, "zauberstabObjekte");
  const objekte = [];
  // Den Innenpunkt zu suchen kostet Rechenzeit – nötig ist er nur, wenn es darauf
  // ankommt, in welcher Kachel ein Ring liegt: Tragen alle Kacheln dasselbe
  // gültige Flugdatum wie der Flug im Ganzen, gilt es überall. (Eine Kachel
  // ohne Datum zählt als „verschieden“ – ihre Flächen bekommen keinen Stand.)
  const einDatum = !!flug && istDatum(flug.datum) && liste(flug.kacheln).every((k) => !!k && k.datum === flug.datum);
  const datumFuer = (ring) => {
    if (typeof flug === "string" || flug === null || flug === undefined) return flug;
    return einDatum ? flug.datum : flugdatumBei(flug, innenpunkt(ring));
  };
  for (const ring of liste(form && form.ringe)) {
    const coords = ringNachLngLat(ring, nachLngLat);
    if (!coords) continue;
    const datum = datumFuer(ring);
    const herkunft = { quelle: "luftbild" };
    if (istDatum(datum)) herkunft.stand = datum;
    objekte.push({ typ, art: "flaeche", coords, herkunft });
  }
  return objekte;
}

// schonEingezeichnet(objekt, objekte) → true oder false
// Liegt diese Fläche (aus zauberstabObjekte) schon zu mehr als 90 % unter
// Flächen DESSELBEN Typs? Dann legt „Übernehmen“ sie nicht noch einmal an:
// Zweimal in denselben Stellplatz getippt, lagen sonst zwei genau
// deckungsgleiche Stellplätze übereinander, und auf der Karte sah man es
// nicht (Fund F9 der Abnahme). Nur derselbe Typ zählt – anders als bei den
// Vorschlägen (schonImPlan): Ein Rasen unter einem Beet ist erlaubt, ebenso
// ein Weg über einer Terrasse. Der Rest-Rasen zählt nie (er macht der neuen
// Fläche von selbst Platz).
const SCHON_DA_AB = 0.9;
export function schonEingezeichnet(objekt, objekte) {
  const gleiche = liste(objekte).filter((o) => o && o.typ === objekt.typ);
  return anteileBedeckt(objekt, planFlaechen(gleiche)).hoeher > SCHON_DA_AB;
}

// gebaeudeAusPlan(objekte) → [Ring in UTM]
// Die Gebäude des Plans (alle Flächen der Gruppe „Bebaut“: Haus,
// Gartenhaus, Gewächshaus, Carport, Garage, Überdachung) als Ringe in UTM –
// für analyseRaster und den Zauberstab, wenn die Sitzung keine Gebäude des
// Katasters kennt (Zauberstab ohne „Automatisch erfassen“), und dazu, wenn
// von Hand weitere gezeichnet sind (C9: die Gebäude des Katasters UND die
// des Plans). NEU nach der Prüfung: Ohne diese Hilfe wurden Objekte des
// Plans (Länge und Breite) still übergangen – ein Tipp mit Typ Rasen mitten
// in einem gezeichneten Gartenhaus ging durch.
export function gebaeudeAusPlan(objekte) {
  const gebaeude = liste(objekte).filter((o) => o && o.art === "flaeche" && istBekannterTyp(o.typ) && gruppeVon(o) === "bebaut");
  return utmRingeAus(gebaeude);
}

// -------------------------------------------------------------------------
// 8. Alle Texte von Teil B
// -------------------------------------------------------------------------
// Angeredet wird mit „du“, wie überall in der App. Zahlen auf Deutsch: mit
// Komma, ohne Nullen am Ende („7“, „7,5“). Flächen ab 10 m² als ganze m²
// mit Tausenderpunkt – genau so, wie das Etikett im Plan sie nach „Stimmt“
// zeigt („1.234 m²“, editor.js); darunter auf 0,5 m² („rund 4,5 m²“).
const zahl = (v) => String(aufSchritt(v, 0.1)).replace(".", ",");
const ganzeZahl = (v) => Math.round(v).toLocaleString("de-DE");
const flaecheText = (m2) => (m2 >= 10 ? ganzeZahl(m2) : zahl(Math.max(0.5, aufSchritt(m2, 0.5)))) + " m²";
// Längen ab 10 m auf ganze Meter, darunter auf 0,5 m.
const laengeText = (m) => (m >= 10 ? ganzeZahl(m) : zahl(Math.max(0.5, aufSchritt(m, 0.5)))) + " m";
// Breiten ab 1 m auf 0,5 m, darunter auf 0,1 m – und nie schmaler als der
// schmalste Weg, den flaechen.js kennt (wegMinBreite, 0,6 m; vorher hieß
// ein 0,6 m breiter Weg „rund 0,5 m breit“ – nach der Prüfung von C11).
const breiteText = (m) => zahl(m >= 0.95 ? aufSchritt(m, 0.5) : Math.max(WEG_MIN_BREITE_M, aufSchritt(m, 0.1))) + " m";

// Breite und Länge eines Wegs (in Metern): das Rechteck mit derselben
// Fläche und demselben Umfang (umriss.streifenMasse), gemessen in UTM.
function wegMasse(coords) {
  const utm = coords.map(nachUtm);
  return utm.every(istPunkt) ? streifenMasse(utm) : { breite: 0, laenge: 0 };
}

// Der Titel in zwei Teilen – der Typ (fett gesetzt) und der Rest:
//   { typ: "Rasen", rest: ", rund 120 m²" }
//   { typ: "Weg", rest: ", rund 9 m lang" }    (die Länge, nicht die Fläche)
// Gemessen in UTM wie messen.js – die Fläche passt zum Etikett nach
// „Stimmt“. Ohne brauchbares Objekt leer.
export function titelTeile(v) {
  const o = (v && v.objekt) || {};
  if (typeof o.typ !== "string") return { typ: "", rest: "" };
  const typ = typNameVon(o.typ);
  const coords = geschlossenerRing(o.coords);
  if (o.art !== "flaeche" || !coords) return { typ, rest: "" };
  if (o.typ === "weg") {
    const { laenge } = wegMasse(coords);
    return { typ, rest: laenge > 0 ? `, rund ${laengeText(laenge)} lang` : "" };
  }
  const m2 = objektFlaeche({ ...o, coords });
  return { typ, rest: m2 > 0 ? `, rund ${flaecheText(m2)}` : "" };
}

// Der Titel als ein Text: „Rasen, rund 120 m²“, „Weg, rund 9 m lang“.
export function titel(v) {
  const t = titelTeile(v);
  return t.typ + t.rest;
}

// Rechts neben dem Titel: „Stand März 2026“ – das Flugdatum aus der
// Herkunft (wie in Teil A). Ohne Flugdatum: "".
export const standKurz = V.standKurz;
export function standAngabe(v) {
  const kurz = standKurz(v && v.objekt && v.objekt.herkunft && v.objekt.herkunft.stand);
  return kurz ? `Stand ${kurz}` : "";
}

// Die Begründung – höchstens zwei Zeilen in der Prüf-Karte (am iPhone SE).
// Ehrlich: Jede sagt, woran Grünriss die Fläche erkannt hat und was sie
// auch sein kann. Trägt ein Vorschlag mehrere Merkmale, entscheidet das
// erste in der Folge ohne-infrarot, winterbild, gemischt, schatten, kies,
// unter-baum, geteilt; „am-haus“ und „an-grenze“ stehen im Satz selbst.
//   Rasen:      „Grün im Infrarotbild und flach. Auch Wiese oder flaches
//               Beet möglich.“ (und die Varianten unten)
//   Terrasse:   „Nicht grün und flach, am Haus. Auch Kies, kahle Erde oder
//               Schatten möglich.“
//   Weg:        „Rund 1 m breit, nicht grün und flach. Auch Beeteinfassung
//               oder Kies möglich.“
//   Stellplatz: „Nicht grün und flach, an der Grenze. Auch Einfahrt oder
//               Terrasse möglich.“
//   Pool:       „Hellblau und ohne Infrarot – vermutlich Wasser. Auch eine
//               blaue Plane möglich.“
// ABWEICHUNGEN vom Bauplan (des Sinns wegen, die Länge bleibt):
//   - Rasen „winterbild“ OHNE Flugdatum: „… das Flugdatum ist unbekannt …“
//     („Im Winterbild“ wäre dann nicht ehrlich).
//   - Rasen „schatten“ / „unter-baum“ mit „geteilt“: Der Satz spricht von der
//     größeren Fläche – flaechen.js bestimmt beide Merkmale vor dem Teilen,
//     jedes Teil erbt sie.
//   - Pool „ohne-infrarot“: „Hellblau – vermutlich Wasser (ohne Infrarotbild
//     geprüft).“ – ohne Infrarot ließ sich „kein Infrarot“ nicht sehen.
//   - Terrasse, Weg, Stellplatz mit „kies“ oder „geteilt“ und Pool mit
//     „geteilt“: eigene Sätze (der Bauplan nennt sie nur für die Terrasse
//     bzw. den Rasen).
// Stützt sich nur auf die Angaben, die ein Vorschlag sich merkt (Typ, Form,
// Merkmale, Herkunft) – so sagt sie nach dem Neuladen dasselbe.
export function begruendung(v) {
  if (!v || !istFlaechenObjektB(v.objekt)) return "";
  const o = v.objekt;
  // („winterbild“ bei einem Flugdatum im Sommer widerspräche sich – das
  // liefert ausFlaechen nie; dann zählt das Merkmal nicht.)
  const sommerStand = !!o.herkunft && istSommerDatum(o.herkunft.stand);
  const m = nurBekannte(v.merkmale, MERKMALE_JE_TYP[o.typ]).filter((w) => !(w === "winterbild" && sommerStand));
  const erstes = BEGRUENDUNG_FOLGE.find((w) => m.includes(w));
  const amHaus = m.includes("am-haus") ? ", am Haus" : "";
  const anGrenze = m.includes("an-grenze") ? ", an der Grenze" : "";
  const geteilt = m.includes("geteilt");
  switch (o.typ) {
    case "rasen":
      switch (erstes) {
        // „geteilt“ steht bei diesen drei mit im Satz („Teil einer größeren
        // Rasenfläche, …“ – nach der Prüfung von C11: Im April trug jeder
        // Rasen „winterbild“, und dass er nur ein Teil war, ging unter).
        case "ohne-infrarot":
          return geteilt
            ? "Teil einer größeren Rasenfläche, grün im Farbbild – ohne Infrarot, bitte genau prüfen."
            : "Grün im Farbbild und flach – ohne Infrarot, bitte genau prüfen.";
        case "winterbild": {
          // Kein Sommerbild – oder das Flugdatum ist unbekannt (dann fehlt der
          // Stand, und „Winterbild“ wäre nicht ehrlich). Im April und Oktober
          // ist es auch kein Winterbild (siehe istWinterDatum).
          // C11 (April, an Coesfeld gemessen): Der Rasen ist dort nicht
          // „schwächer grün“ (NDVI um 0,31 wie im Sommer), aber die Bäume
          // sind kahl, und das Höhenmodell ist vom Sommer: Unter den Kronen
          // fehlt der Rasen oft (im Garten 18 von 43 Punkten der Wahrheit,
          // die Rasen in der Sonne sind). Das sagt die Begründung im April.
          // Für den Oktober gibt es keine Messung (dort tragen die Bäume noch
          // Laub): Er behält den Satz von vorher.
          const stand = o.herkunft && o.herkunft.stand;
          if (!istDatum(stand)) {
            return geteilt
              ? "Teil einer größeren Rasenfläche – das Flugdatum ist unbekannt, Rand und Fläche bitte prüfen."
              : "Grün und flach – das Flugdatum ist unbekannt, Rand und Fläche bitte prüfen.";
          }
          if (istWinterDatum(stand)) {
            return geteilt
              ? "Teil einer größeren Rasenfläche, im Winterbild schwächer grün – Rand und Fläche bitte prüfen."
              : "Im Winterbild schwächer grün – Rand und Fläche bitte prüfen.";
          }
          if (monatVon(stand) === 4) {
            return geteilt
              ? "Teil einer größeren Rasenfläche, nicht aus dem Sommer – unter Bäumen kann Rasen fehlen, bitte prüfen."
              : "Nicht aus dem Sommer – unter Bäumen kann Rasen fehlen, Rand und Fläche bitte prüfen.";
          }
          return geteilt
            ? "Teil einer größeren Rasenfläche, nicht aus dem Sommer – Rand und Fläche bitte prüfen."
            : "Nicht aus dem Sommer – schwächer grün, Rand und Fläche bitte prüfen.";
        }
        case "gemischt":
          return geteilt
            ? "Teil einer größeren Rasenfläche – das Luftbild stammt hier aus zwei Flügen, bitte genau prüfen."
            : "Das Luftbild stammt hier aus zwei Flügen – bitte genau prüfen.";
        // „schatten“ und „unter-baum“ bestimmt flaechen.js für die ganze
        // Rasenfläche, bevor sie geteilt wird – jedes Teil erbt sie. Bei
        // einem Teil spricht der Satz darum von der größeren Fläche (ein
        // Teil ganz in der Sonne läge sonst „im Schatten“).
        case "schatten":
          return geteilt
            ? "Teil einer größeren Rasenfläche, zum Teil im Schatten – der Rand kann abweichen."
            : "Grün und flach, zum Teil im Schatten – der Rand kann abweichen.";
        case "unter-baum":
          return geteilt
            ? "Teil einer größeren Rasenfläche, zum Teil unter Bäumen angenommen. Auch Beet möglich."
            : "Grün und flach, unter den Bäumen angenommen. Auch Beet möglich.";
        case "geteilt":
          return "Teil einer größeren Rasenfläche – geteilt, damit sie gut zu bearbeiten ist.";
        default:
          return "Grün im Infrarotbild und flach. Auch Wiese oder flaches Beet möglich.";
      }
    case "terrasse":
      if (erstes === "kies") return `Hell wie Kies${amHaus} – auch ein Kiesbeet möglich.`;
      if (erstes === "geteilt") return "Teil einer größeren befestigten Fläche – geteilt, damit sie gut zu bearbeiten ist.";
      return `Nicht grün und flach${amHaus}. Auch Kies, kahle Erde oder Schatten möglich.`;
    case "weg": {
      if (erstes === "geteilt") return "Teil eines längeren Wegs – geteilt, damit er gut zu bearbeiten ist.";
      const breit = `Rund ${breiteText(wegMasse(o.coords).breite)} breit`;
      if (erstes === "kies") return `${breit}, hell wie Kies – auch Kiesstreifen oder Beeteinfassung möglich.`;
      return `${breit}, nicht grün und flach. Auch Beeteinfassung oder Kies möglich.`;
    }
    case "stellplatz":
      if (erstes === "kies") return `Hell wie Kies${anGrenze} – auch Kiesfläche oder Einfahrt möglich.`;
      if (erstes === "geteilt") return "Teil einer größeren befestigten Fläche – geteilt, damit sie gut zu bearbeiten ist.";
      return `Nicht grün und flach${anGrenze}. Auch Einfahrt oder Terrasse möglich.`;
    case "pool":
      // Ohne Infrarot ließ sich „kein Infrarot – Wasser“ nicht prüfen.
      if (erstes === "ohne-infrarot") return "Hellblau – vermutlich Wasser (ohne Infrarotbild geprüft). Auch eine blaue Plane möglich.";
      if (erstes === "geteilt") return "Teil einer größeren Wasserfläche – geteilt, damit sie gut zu bearbeiten ist.";
      return "Hellblau und ohne Infrarot – vermutlich Wasser. Auch eine blaue Plane möglich.";
    default:
      return "";
  }
}

// Das Etikett über dem gezeigten Vorschlag: „Vorschlag 3“ (wie Teil A – es
// ist immer nur ein Teil zu sehen).
export const etikett = V.etikett;

// Die Statuszeile der Prüf-Karte (eine Zeile, Bauplan 2.5):
//   status("start", { gesamt: 3 })              „Rasen und Wege: 3 Vorschläge – zählen nach „Stimmt““
//   status("nummer", { nummer: 1, gesamt: 3 })  „Rasen und Wege · 1 von 3“
//   status("stimmt", { nummer: 2, gesamt: 3 })  „Übernommen · Rasen und Wege 2 von 3“
// Passt die Zeile nicht (das misst die Prüf-Karte wie platzFuerLeiste), gibt
// es mit { schmal: true } eine kurze Form für 320 Bildpunkte:
//   „Rasen und Wege: 3 Vorschläge“ · „Rasen und Wege · 1 von 3“ ·
//   „Übernommen · 2 von 3“
// Die Vorsätze wie in Teil A; zu Beginn einer Ladung in Runde 2 heißt es
// „Einzeln prüfen“ (Terrassen, Wege, Stellplätze und Pools sind immer
// einzeln zu prüfen). Eine unbekannte Art: „Rasen und Wege · 5 von 9“.
export const STATUS_VORNE = Object.freeze({ ...V.STATUS_VORNE, runde2: "Einzeln prüfen" });
export function status(art, zahlen, optionen) {
  const { nummer, gesamt } = zahlen || {};
  const schmal = !!(optionen && optionen.schmal);
  if (art === "start") {
    const kopf = gesamt === 1 ? `${TEIL_NAME}: 1 Vorschlag` : `${TEIL_NAME}: ${gesamt} Vorschläge`;
    if (schmal) return kopf;
    // (NEU nach der Prüfung: ohne „erst“ – so passt die Zeile am iPhone SE,
    // 375 Bildpunkte, in eine Zeile wie in Teil A; gemessen in Chromium mit
    // der Gestaltung aus Schritt 2. Nur am kleinsten Handy, 320 Bildpunkte,
    // braucht es die kurze Form.)
    return gesamt === 1 ? `${kopf} – zählt nach „Stimmt“` : `${kopf} – zählen nach „Stimmt“`;
  }
  if (!hatEigenes(STATUS_VORNE, art)) return `${TEIL_NAME} · ${nummer} von ${gesamt}`;
  return schmal ? `${STATUS_VORNE[art]} · ${nummer} von ${gesamt}` : `${STATUS_VORNE[art]} · ${TEIL_NAME} ${nummer} von ${gesamt}`;
}

// Die Knöpfe: die aus Teil A (Stimmt, Ändern, Gibt es nicht, „Alle n
// übernehmen“, Später …) – und die des Zauberstabs. Der Tooltip zu
// „Automatisch ergänzen“ nennt jetzt auch Rasen und Wege.
export const KNOEPFE = Object.freeze({
  ...V.KNOEPFE,
  ergaenzenTipp: "Sucht Bäume, Hecken und Gartenhäuser im Höhenmodell, Gebäude im Kataster und dazu Rasen und Wege im Luftbild – als Vorschläge zum Prüfen",
  zauberstab: "Zauberstab",
  kleiner: "Kleiner",
  groesser: "Größer",
  uebernehmen: "Übernehmen",
});

// Die Zahlen in den Hinweisen – aus den Bausteinen, nie von Hand
// abgeschrieben:
//   GROESSTES_GRUNDSTUECK_M  so groß darf ein quadratisches Grundstück
//                            etwa sein: Der Ausschnitt samt 15 m Rand je
//                            Seite hat höchstens 400.000 Bildpunkte (0,15 m)
//                            – √400.000 · 0,15 m − 2 · 15 m ≈ 65 m (auf 5 m
//                            gerundet). (NEU nach der Prüfung: Vorher nannte
//                            der Hinweis den Ausschnitt samt Rand in m² –
//                            die Nutzerin kennt aber ihr Grundstück.)
//   HINWEIS_HOEHE_M          ab dieser Höhe am Tipp der Hinweis „hoch“ (0,5 m)
const GROESSTES_GRUNDSTUECK_M = Math.round((Math.sqrt(MAX_BILDPUNKTE) * BILDPUNKT_M - 2 * RAND_M) / 5) * 5;
const HINWEIS_HOEHE_M = ZAUBERSTAB_STANDARD.hinweisHoehe;

// Die Hinweise der Leiste (Bauplan 2.5). Wo eine Zahl oder ein Typ
// vorkommt, ist es eine Funktion. Wo derselbe Name in vorschlaege.js
// steht, hat er dieselbe Form (Text oder Funktion mit denselben Angaben) –
// so kann die Prüfung aus Schritt 2 beide Teile gleich behandeln (NEU nach
// der Prüfung: offen, alleUebernommen, allesGeprueft fehlten; und
// nichtsGefunden war hier ein Text, dort eine Funktion – darum heißt es
// jetzt nichtsNeuesImLuftbild).
export const LEISTE = Object.freeze({
  // Teil B wird gerechnet (nach Teil A).
  sucheRasen: "Suche Rasen und Wege im Luftbild …",
  // Teil B findet nichts, was nicht schon im Plan oder geprüft ist.
  nichtsNeuesImLuftbild: "Rasen und Wege: nichts Neues im Luftbild gefunden.",
  // Wie in Teil A: nach „Später“ und beim Öffnen eines Gartens mit offenen
  // Vorschlägen von Teil B …
  offen: (n) =>
    n === 1
      ? "Rasen und Wege: 1 Vorschlag ist noch offen – er zählt erst, wenn du ihn bestätigst."
      : `Rasen und Wege: ${n} Vorschläge sind noch offen – sie zählen erst, wenn du sie bestätigst.`,
  // … „Alle n übernehmen“ (in Teil B sind das immer Rasenflächen), und
  // danach ist nichts mehr offen …
  alleUebernommen: (n) =>
    n === 1
      ? "1 Rasenfläche übernommen – „Rückgängig“ nimmt sie zurück."
      : `${n} Rasenflächen übernommen – „Rückgängig“ nimmt sie zurück.`,
  // … und alles geprüft (geänderte zählen als übernommen, wie in Teil A).
  allesGeprueft: (uebernommen, verworfen) => `Rasen und Wege geprüft: ${uebernommen} übernommen, ${verworfen} verworfen.`,
  // „Rückgängig“ hat das Eintreffen von Rasen und Wegen zurückgenommen (ein
  // eigener Schritt, siehe stelleHer in editor.js): Sonst verschwänden die
  // Vorschläge ohne ein Wort. (NEU nach der Abnahme.)
  zurueckgenommen: "Die Vorschläge für Rasen und Wege sind zurückgenommen – „Wiederholen“ bringt sie wieder.",
  // Kaum Grün: keine Wege und Plätze, Rasen nur einzeln. winter: Ist es ein
  // Winterbild (November bis März)? Sonst – April, Oktober oder ohne
  // Flugdatum – „Im Luftbild …“. keine (NEU, C11): Es kam gar kein
  // Vorschlag – dann sagt der Hinweis, was zu tun ist, statt „Rasen nur
  // einzeln“ (in Roxel, Winterbild vom Februar ohne Rasen, kommt seit der
  // Abstimmung kein Vorschlag mehr; „Rasen nur einzeln“ hieße dort nichts).
  // NACH DER PRÜFUNG: keine heißt „kein Rasen-Vorschlag“ (vorher: gar kein
  // Vorschlag – kam nur ein Pool, sagte die Leiste „Rasen nur einzeln“),
  // und der Satz nennt den Zauberstab: Der geht auch im Winterbild (Roxel:
  // der Parkhof im tiefen Schatten mit einer Überdeckung von 0,87).
  kaumGruen: (winter, keine = false) => {
    const vorne = winter ? "Im Winterbild ist kaum Grün zu sehen" : "Im Luftbild ist kaum Grün zu sehen";
    return keine ? `${vorne} – Rasen und Wege bitte mit dem Zauberstab oder selbst einzeichnen.` : `${vorne} – darum keine Wege und Plätze, Rasen nur einzeln.`;
  },
  // Ohne Infrarot gerechnet. fehlt: Das Infrarotbild kam gar nicht (sonst
  // lag es nicht genau über dem Farbbild). ABWEICHUNG: Im Bauplan ein fester
  // Text („passt nicht genau“) – kam das Bild gar nicht, wäre er falsch.
  // Der Satz steht nach „Später“ und auch, wenn schon alles geprüft ist –
  // darum sagt er den Grund und fordert zu nichts auf (Fund F10 der Abnahme;
  // vorher „… – Rasen nur einzeln prüfen.“).
  ohneInfrarot: (fehlt) =>
    fehlt
      ? "Das Infrarotbild ist gerade nicht abrufbar – darum kommen Rasenflächen nur einzeln."
      : "Das Infrarotbild passt nicht genau zum Farbbild – darum kommen Rasenflächen nur einzeln.",
  // Das Farbbild kam nicht (Teil A läuft normal weiter).
  nichtErreichbar: "Das Luftbild ist gerade nicht abrufbar – Rasen und Wege später über „Automatisch ergänzen“.",
  // … und der Plan ist danach leer (kein Gebäude, nichts gefunden): Dann
  // steht wieder „Automatisch erfassen“ da, nicht „Automatisch ergänzen“
  // (NEU im Einbau C8 – wie in Teil A, hoehenNichtErreichbar(0)).
  nichtErreichbarLeer: "Das Luftbild ist gerade nicht abrufbar – Rasen und Wege bitte später noch einmal.",
  // Der Ausschnitt samt Rand hat mehr als 400.000 Bildpunkte.
  zuGross: `Für so ein großes Grundstück sucht Grünriss keinen Rasen und keine Wege (bis etwa ${GROESSTES_GRUNDSTUECK_M} × ${GROESSTES_GRUNDSTUECK_M} m).`,
  // Ohne Höhenmodell (Festlegung H: Kronen, Hecken, Autos und Dächer ließen
  // sich nicht vom Rasen trennen).
  ohneHoehen: "Ohne Höhenmodell sucht Grünriss keinen Rasen und keine Wege – später „Automatisch ergänzen“.",
  // ---- Zauberstab (die Vorschau einer Form: zauberstabHinweis) ----
  zStart: "Tippe in die Fläche – der Zauberstab fährt ihren Rand nach.",
  // Nach „Übernehmen“ (NEU, Fund F9 der Abnahme: vorher stand wieder zStart
  // da – dass übernommen wurde, sagte die Leiste nicht) …
  zWeiter: "Übernommen. Tippe in die nächste Fläche – oder „Fertig“.",
  // … oder die Fläche ist schon im Plan (siehe schonEingezeichnet).
  zSchonDa: "Diese Fläche ist schon eingezeichnet.",
  zLaedt: "Luftbild für den Zauberstab wird geladen …",
  zAusserhalb: "Tippe in dein Grundstück.",
  zGebaeude: "Hier steht ein Gebäude – für Gebäude einen Gebäude-Typ wählen.",
  // Wo das Luftbild keine Daten hat (durchsichtig) – NEU gegenüber dem
  // Bauplan: vorpruefeTipp kennt diesen Grund.
  zKeineDaten: "Hier hat das Luftbild keine Daten – bitte selbst zeichnen.",
  // Die Flutung kam nicht über die kleinste Fläche hinaus (zauberstab.js,
  // Grund „keine-flaeche“) – NEU nach der Prüfung: vorher zeigte die Leiste
  // dann „rund 0,5 m²“ über einer leeren Form.
  zKeineFlaeche: "Hier ließ sich keine Fläche umfahren – ein Stück daneben tippen.",
  zZuGross: "Für so ein großes Grundstück gibt es keinen Zauberstab.",
  zNichtErreichbar: "Das Luftbild ist gerade nicht abrufbar – bitte später noch einmal.",
});

// zauberstabHinweis({ typ, form, stufe, stufen, grenzeGefunden, hinweis })
//   → EIN Satz für die Leiste, während der Zauberstab eine Form zeigt
//   typ             der gewählte Typ („rasen“)
//   form            die gezeigte Form (zauberstab.js, form(i))
//   stufe, stufen   welche Stufe gezeigt wird (0 …) und wie viele es gibt –
//                   daraus folgt, ob „Kleiner“ und „Größer“ gehen. stufen
//                   darf die Zahl sein oder gleich die Liste aus
//                   zauberstab.js (erg.stufen) – beides gilt (sonst fiele
//                   „Größer“ mit der Liste still weg).
//   grenzeGefunden, hinweis   aus zauberstab.js („hoch“ oder null)
// NEU nach der Prüfung: Vorher gab es je Fall einen eigenen Text; galten
// mehrere zugleich (etwa unter einem Baum: Vorschau, „hoch“ und „geteilt“),
// standen bis zu fünf Zeilen untereinander, und es war nicht festgelegt,
// welcher gilt. Jetzt immer ein Satz – mit fester Vorrangregel:
//   1. keine Form (leer oder unter 0,5 m²)  „Hier ließ sich keine Fläche
//      umfahren – ein Stück daneben tippen.“
//   2. etwas Hohes am Tipp (nur Rasen, Beet)  „Rasen, rund 120 m² – hier
//      steht etwas über 0,5 m hoch: Form bitte prüfen.“ (laut Höhenmodell)
//   3. kein klarer Rand  „Rasen, rund 120 m² – Rand unklar: „Größer“ oder
//      selbst zeichnen.“ (nur die Knöpfe, die gerade gehen)
//      (2 und 3 gekürzt nach der Abnahme, Fund P0: So passt jeder Satz am
//      kleinsten Handy, 320 Bildpunkte breit, in zwei Zeilen – mit dreien
//      schob die Leiste die runden Knöpfe ein Stück über das Grundstück.)
//   4. geteilt  „Rasen, rund 926 m², in 7 Flächen geteilt, damit sie gut zu
//      bearbeiten sind.“
//   5. sonst  „Rasen, rund 120 m² – „Kleiner“, „Größer“ oder „Übernehmen“.“
//      (nur die Knöpfe, die gerade gehen)
// Das Maß wie im Titel eines Vorschlags: Flächen in m², ein Weg mit seiner
// Länge („Weg, rund 17 m lang“ – vorher hier in m²).
export function zauberstabHinweis({ typ, form, stufe = 0, stufen = 1, grenzeGefunden = true, hinweis = null } = {}) {
  const ringe = liste(form && form.ringe);
  const flaeche = Number(form && form.flaeche) || 0;
  if (!ringe.length || !(flaeche >= ZAUBERSTAB_STANDARD.minFlaeche)) return LEISTE.zKeineFlaeche;
  let mass;
  if (typ === "weg") {
    const laenge = ringe.reduce((summe, r) => summe + (streifenMasse(r).laenge || 0), 0);
    mass = `rund ${laengeText(laenge)} lang`;
  } else mass = `rund ${flaecheText(flaeche)}`;
  const kopf = `${typNameVon(typ)}, ${mass}`;
  // Wie viele Stufen? Eine Zahl – oder die Liste erg.stufen.
  const zahlStufen = Array.isArray(stufen) ? stufen.length : Number(stufen) || 1;
  const kleiner = stufe > 0, groesser = stufe < zahlStufen - 1;
  // „A“, „B“ oder C – die Knöpfe in Anführungszeichen, „selbst zeichnen“
  // ohne.
  const auswahl = (teile) => (teile.length === 1 ? teile[0] : `${teile.slice(0, -1).join(", ")} oder ${teile[teile.length - 1]}`);
  const knoepfe = (namen) => namen.filter(Boolean).map((n) => `„${n}“`);
  if (hinweis === "hoch") return `${kopf} – hier steht etwas über ${zahl(HINWEIS_HOEHE_M)} m hoch: Form bitte prüfen.`;
  if (!grenzeGefunden) {
    const k = knoepfe([kleiner && KNOEPFE.kleiner, groesser && KNOEPFE.groesser]);
    return k.length ? `${kopf} – Rand unklar: ${auswahl([...k, "selbst zeichnen"])}.` : `${kopf} – Rand unklar, bitte prüfen oder selbst zeichnen.`;
  }
  if (ringe.length > 1) return `${kopf}, in ${ringe.length} Flächen geteilt, damit sie gut zu bearbeiten sind.`;
  return `${kopf} – ${auswahl(knoepfe([kleiner && KNOEPFE.kleiner, groesser && KNOEPFE.groesser, KNOEPFE.uebernehmen]))}.`;
}

// Welcher Hinweis gehört in die Leiste, wenn der Zauberstab einen Tipp
// ablehnt? grund: aus vorpruefeTipp oder zauberstab.js. Unbekannt: null.
const TIPP_TEXTE = Object.freeze({
  ausserhalb: LEISTE.zAusserhalb,
  gebaeude: LEISTE.zGebaeude,
  "keine-daten": LEISTE.zKeineDaten,
  "keine-flaeche": LEISTE.zKeineFlaeche,
  "zu-gross": LEISTE.zZuGross,
});
export const tippText = (grund) => (hatEigenes(TIPP_TEXTE, grund) ? TIPP_TEXTE[grund] : null);

// Welcher Hinweis gehört nach der Suche von Teil B in die Leiste?
//   hinweise  von erkenneFlaechen („zu-gross“, „keine-hoehen“,
//             „kaum-gruen“, „ohne-infrarot“ …)
//   flug      wie ladeAnalysebild ihn liefert (für „Winterbild“ oder nicht)
//   zahl      so viele neue Vorschläge hat ordne gebracht
//   rasen     davon Rasen (NEU nach der Prüfung von C11; fehlt die Angabe,
//             zählt zahl) – bei „kaum Grün“ sagt die Leiste ohne Rasen-
//             Vorschlag, was zu tun ist
//   decken    das Ergebnis von deckenSich (grund „kein-infrarot“: das
//             Infrarotbild fehlte)
// Rückgabe: ein Text aus LEISTE – oder null, wenn die Statuszeile der
// Prüf-Karte genügt. Folge: zu groß, ohne Höhen, kaum Grün (erklärt, warum
// keine Wege kommen – auch wenn gar nichts kam), nichts gefunden, ohne
// Infrarot.
export function hinweisNachSuche({ hinweise = [], flug = null, zahl: anzahl = 0, rasen = undefined, decken = null } = {}) {
  const h = liste(hinweise);
  if (h.includes("zu-gross")) return LEISTE.zuGross;
  if (h.includes("keine-hoehen")) return LEISTE.ohneHoehen;
  if (h.includes("kaum-gruen")) {
    const daten = [flug && flug.datum, ...liste(flug && flug.kacheln).map((k) => k && k.datum)].filter(istDatum);
    const rasenZahl = Number.isFinite(rasen) ? rasen : anzahl;
    return LEISTE.kaumGruen(daten.some(istWinterDatum), !(rasenZahl > 0));
  }
  if (!(anzahl > 0)) return LEISTE.nichtsNeuesImLuftbild;
  if (h.includes("ohne-infrarot")) return LEISTE.ohneInfrarot(!!decken && decken.grund === "kein-infrarot");
  return null;
}

// Die Zeile in der Flächenbilanz – wie in Teil A; gezählt werden die
// offenen Vorschläge BEIDER Teile.
export const bilanzZeile = V.bilanzZeile;

// -------------------------------------------------------------------------
// Die längsten Texte – für platzFuerLeiste im Editor
// -------------------------------------------------------------------------
// Wie in vorschlaege.js: je Stelle eine Liste, erzeugt mit denselben
// Funktionen wie oben (also immer passend); gemessen wird jeder Text
// einzeln, der größte Wert gilt. Dazu „statusSchmal“: die kurzen Formen der
// Statuszeile (für 320 Bildpunkte).
// Die Zahlen darin: 60 Vorschläge (offenMax – mehr gibt es nicht), „Alle 10
// übernehmen“; Flächen bis 9.000 m² (der größte Ausschnitt samt Rand – das
// Grundstück selbst ist kleiner) und mit Komma („9,5 m²“); Wege bis 9.999 m
// lang (mehr Stellen hat kein Weg: Ein Umriss hat höchstens 24 Ecken, also
// höchstens 12 Abschnitte je Seite, jeder kürzer als die Diagonale des
// größten Ausschnitts) und 1,5 m breit (die breiteste Zahl mit Komma); beim
// Zauberstab bis 999 Teile. In der Flächenbilanz zählen beide Teile: bis
// 200 + 60 = 260 offene Vorschläge.
// Die Sätze von zauberstabHinweis mit den längsten Zahlen: Flächen bis
// 9.000 m² (der größte Ausschnitt) und mit Komma (9,5 m²), Wege bis 9.999 m
// lang, bis 999 Teile – je Flächen-Typ in jedem Fall der Vorrangregel und
// mit jeder Lage der Stufe (Kleiner und Größer gehen, nur einer, keiner).
function zauberstabBeispiele() {
  const ring = (b, h) => [[0, 0], [b, 0], [b, h], [0, h], [0, 0]];
  const formen = [
    { ringe: [ring(100, 90)], flaeche: 9000 },
    { ringe: [ring(3.8, 2.5)], flaeche: 9.5 },
    { ringe: Array.from({ length: 999 }, () => ring(3, 3)), flaeche: 8991 },
  ];
  const wegFormen = [
    { ringe: [ring(9999, 0.6)], flaeche: 5999.4 },
    { ringe: [ring(9.5, 1.5)], flaeche: 14.25 },
    { ringe: Array.from({ length: 999 }, () => ring(9, 1)), flaeche: 8991 },
  ];
  const lagen = [[1, 3], [0, 3], [2, 3], [0, 1]]; // [stufe, stufen]
  const saetze = [];
  for (const typ of FLAECHEN_TYPEN) {
    for (const form of typ === "weg" ? wegFormen : formen) {
      for (const [stufe, stufen] of lagen) {
        for (const grenzeGefunden of [true, false]) {
          // („hoch“ gibt es nur bei Rasen und Beet – siehe zauberstab.js)
          for (const hinweis of ["rasen", "beet"].includes(typ) ? [null, "hoch"] : [null]) saetze.push(zauberstabHinweis({ typ, form, stufe, stufen, grenzeGefunden, hinweis }));
        }
      }
    }
  }
  return saetze;
}

function baueLaengsteTexte() {
  const N = STANDARD.offenMax;
  const punkt = (x, y) => utmNachLngLat([400000 + x, 5750000 + y]);
  const rechteck = (b, h) => {
    const r = [punkt(0, 0), punkt(b, 0), punkt(b, h), punkt(0, h)];
    return [...r, r[0]];
  };
  const herkunft = { quelle: "luftbild", stand: "2026-03-05" };
  const v = (typ, coords, merkmale = []) => ({ quelle: "luftbild", merkmale, objekt: { typ, art: "flaeche", coords, herkunft } });
  // Flächen: 9.000 m² (ganze Zahl mit Tausenderpunkt) und 9,5 m² (mit Komma)
  const gross = rechteck(100, 90), klein = rechteck(3.8, 2.5);
  // Wege: 9.999 m lang und 1,5 m breit (gemessen wie im Titel), dazu ein
  // kurzer mit Komma (9,5 m)
  const langerWeg = rechteck(9999, 1.5), kurzerWeg = rechteck(9.5, 1.5);
  const einmal = (texte) => [...new Set(texte)];

  const titelListe = [];
  for (const typ of TYPEN_B) {
    if (typ === "weg") titelListe.push(titel(v(typ, langerWeg)), titel(v(typ, kurzerWeg)));
    else titelListe.push(titel(v(typ, gross)), titel(v(typ, klein)));
  }
  const begruendungen = [];
  for (const typ of TYPEN_B) {
    const coords = typ === "weg" ? kurzerWeg : klein;
    const merkmalListen = [[], ...MERKMALE_JE_TYP[typ].map((m) => [m])];
    // Terrasse am Haus mit Kies, Stellplatz an der Grenze mit Kies; ein
    // geteilter Rasen im Schatten oder unter Bäumen
    if (typ === "terrasse") merkmalListen.push(["am-haus", "kies"]);
    if (typ === "stellplatz") merkmalListen.push(["an-grenze", "kies"]);
    if (typ === "rasen") merkmalListen.push(["schatten", "geteilt"], ["unter-baum", "geteilt"], ["ohne-infrarot", "geteilt"], ["winterbild", "geteilt"], ["gemischt", "geteilt"]);
    for (const m of merkmalListen) begruendungen.push(begruendung(v(typ, coords, m)));
  }
  // Rasen „winterbild“ ohne Flugdatum, im April und im Oktober (eigene
  // Texte) – je ganz und als Teil
  for (const stand of [undefined, "2026-04-07", "2025-10-05"]) {
    for (const m of [["winterbild"], ["winterbild", "geteilt"]]) {
      begruendungen.push(begruendung({ quelle: "luftbild", merkmale: m, objekt: { typ: "rasen", art: "flaeche", coords: klein, herkunft: stand ? { quelle: "luftbild", stand } : { quelle: "luftbild" } } }));
    }
  }

  const vorne = Object.keys(STATUS_VORNE);
  return {
    // Teil B (die Leiste ohne Werkzeug): nur seine Hinweise …
    leiste: einmal([
      LEISTE.sucheRasen,
      LEISTE.nichtsNeuesImLuftbild,
      LEISTE.offen(1),
      LEISTE.offen(N),
      LEISTE.alleUebernommen(1),
      LEISTE.alleUebernommen(STANDARD.ladungMax),
      LEISTE.allesGeprueft(N, N),
      LEISTE.zurueckgenommen,
      LEISTE.kaumGruen(true),
      LEISTE.kaumGruen(false),
      LEISTE.kaumGruen(true, true),
      LEISTE.kaumGruen(false, true),
      LEISTE.ohneInfrarot(true),
      LEISTE.ohneInfrarot(false),
      LEISTE.nichtErreichbar,
      LEISTE.nichtErreichbarLeer,
      LEISTE.zuGross,
      LEISTE.ohneHoehen,
    ]),
    // … der Zauberstab (seine Leiste hat andere Knöpfe): die festen Hinweise
    // und jeder Satz von zauberstabHinweis mit den längsten Zahlen (NEU nach
    // der Prüfung – vorher in „leiste“ gemischt und ohne die Fälle, in denen
    // mehrere Meldungen zusammentreffen).
    zauberstab: einmal([
      LEISTE.zStart,
      LEISTE.zWeiter,
      LEISTE.zSchonDa,
      LEISTE.zLaedt,
      LEISTE.zAusserhalb,
      LEISTE.zGebaeude,
      LEISTE.zKeineDaten,
      LEISTE.zKeineFlaeche,
      LEISTE.zZuGross,
      LEISTE.zNichtErreichbar,
      ...zauberstabBeispiele(),
    ]),
    status: einmal([status("start", { gesamt: N }), status("start", { gesamt: 1 }), status("nummer", { nummer: N, gesamt: N }), ...vorne.map((art) => status(art, { nummer: N, gesamt: N }))]),
    statusSchmal: einmal([
      status("start", { gesamt: N }, { schmal: true }),
      status("start", { gesamt: 1 }, { schmal: true }),
      status("nummer", { nummer: N, gesamt: N }, { schmal: true }),
      ...vorne.map((art) => status(art, { nummer: N, gesamt: N }, { schmal: true })),
    ]),
    titel: einmal(titelListe),
    stand: V.LAENGSTE_TEXTE.stand.slice(),
    begruendung: einmal(begruendungen),
    knoepfe: einmal([
      KNOEPFE.erfassen,
      KNOEPFE.ergaenzen,
      KNOEPFE.pruefen(V.OFFEN_MAX + N),
      KNOEPFE.stimmt,
      KNOEPFE.aendern,
      KNOEPFE.gibtEsNicht,
      KNOEPFE.alle(STANDARD.ladungMax),
      KNOEPFE.ueberspringen,
      KNOEPFE.spaeter,
      KNOEPFE.zauberstab,
      KNOEPFE.kleiner,
      KNOEPFE.groesser,
      KNOEPFE.uebernehmen,
    ]),
    bilanz: [bilanzZeile(V.OFFEN_MAX + N), bilanzZeile(1)],
  };
}
export const LAENGSTE_TEXTE = baueLaengsteTexte();
