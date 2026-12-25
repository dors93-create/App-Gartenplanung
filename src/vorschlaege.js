// =========================================================================
// Grünriss – Vorschläge: Bäume, Hecken, Gartenhäuser und fehlende Gebäude
// (Schritt 2)
// -------------------------------------------------------------------------
// Was das Höhenmodell findet (erkennung.js) und was im Kataster steht, aber
// im Plan noch fehlt (bestand.js), zählt nicht sofort. Es wird zuerst ein
// VORSCHLAG: gestrichelt und nummeriert auf der Karte, dazu eine Prüf-Karte
// mit „Stimmt · Ändern · Gibt es nicht“. Erst nach „Stimmt“ oder „Ändern“
// wird daraus ein Objekt des Plans – vorher fehlt es in der Flächenbilanz,
// beim Rest-Rasen und überall sonst.
//
// Dieser Baustein macht das Rechnen dazu und hält ALLE Texte der Prüfung an
// einer Stelle. Er kennt weder Karte noch Oberfläche und lässt sich darum
// ohne Browser prüfen (tests/vorschlaege.test.mjs):
//
//   ausErkennung    die Funde des Höhenmodells → Kandidaten
//   ausKataster     die eigenen Gebäude des Katasters → Kandidaten
//   ordne           Kandidaten → offene Vorschläge, nummeriert – ohne das,
//                   was schon im Plan liegt oder schon beantwortet ist
//   ladung          welche Vorschläge gerade auf die Karte gehören
//                   (Runde 1: die sicheren, Runde 2: der Rest)
//   alsObjekt       ein Vorschlag wird ein Objekt des Plans
//   erledige        eine Antwort merken („stimmt“, „geaendert“,
//                   „gibt-es-nicht“)
//   entfallenDurch  wo die Nutzerin selbst etwas einzeichnet oder ändert,
//                   braucht es keinen Vorschlag mehr (aufrufen nur mit dem,
//                   was sie selbst gezeichnet oder geändert hat – siehe dort)
//   Texte           titel, begruendung, standKurz, status, KNOEPFE,
//                   LEISTE, bilanzZeile und LAENGSTE_TEXTE (Abschnitt 8)
//
// So liegt ein Vorschlag im Garten (Bauplan 3.2):
//   { id: "v-…", rang: 1, quelle: "hoehenmodell", sicherheit: 0.89,
//     merkmale: ["an-grenze"],
//     objekt: { typ: "baum", art: "kreis", center: [7.1712, 51.9431],
//               radius: 3.8, hoehe: 7,
//               herkunft: { quelle: "hoehenmodell", stand: "2024-06-29" } } }
//   id          Kennung des Vorschlags („v-…“)
//   rang        die Nummer auf der Karte (1 = der sicherste). Sie bleibt
//               während der Prüfung gleich.
//   quelle      "hoehenmodell" – oder "kataster" (ein Gebäude, das im Plan
//               fehlt; nur bei „Automatisch ergänzen“)
//   sicherheit  0 bis 1 (zum Ordnen; keine gemessene Trefferquote)
//   merkmale    Wörter aus einer festen Liste (MERKMALE_JE_TYP)
//   objekt      genau das Objekt, das „Stimmt“ in den Plan legt – nur die
//               Kennung (id) bekommt es erst dabei (ein Baum beim Nachbarn
//               hat den Typ „nachbarbaum“, siehe ausErkennung). Es trägt kein Feld
//               „vorschlag“. Bäume, Hecken und Gartenhäuser haben ihre Höhe
//               in Metern (hoehe), Hecken auch ihre Breite (breite, in
//               Metern – nicht zu verwechseln mit der Strichbreite in
//               typen.js).
// Alle Vorschläge eines Gartens stehen zusammen in
//   vorschlaege: { stand, genau, gesamt, offen: [Vorschlag, …], erledigt: [Eintrag, …] }
//   stand       Datum der Höhen, z. B. "2024-06-29" (hoehen.js, standAlsDatum)
//   genau       "fein" – oder "grob", wenn nur die groben Klassen des
//               Standardbilds kamen (Rückfall; die Höhen sind dann Spannen)
//   gesamt      wie viele Vorschläge die letzte Suche brachte – die Zahl
//               hinter „von“ in „Vorschlag 4 von 9“ (setzt der Editor)
//   erledigt    je Antwort { typ, ort, antwort, stand }: So kommt nicht
//               wieder, was schon beantwortet ist (siehe ordne).
//
// Gemessen wird in Metern wie überall in der App (messen.js: UTM wie das
// Kataster). Die Erkennung liefert UTM-Meter; für die Karte rechnet
// nachLngLat (messen.js) sie in Länge und Breite um.
// =========================================================================

import polygonClipping from "polygon-clipping";
import { fMeter } from "./beschriftung.js";
import { MERKMALE, SEITEN, STANDARD } from "./erkennung.js";
import { GROBE_STUFEN, MAX_SEITE_ZELLEN, RAND_M, ZELLE_M } from "./hoehen.js";
import { leseDatum } from "./luftbild.js";
import {
  abstandMeter,
  linienLaenge,
  linienMitte,
  meterJeGrad,
  nachLngLat as utmNachLngLat,
  polygonFlaeche,
  ringMitte,
  teilstuecke,
} from "./messen.js";
import { TYPEN, gruppeVon, istBekannterTyp, typNameVon } from "./typen.js";

// -------------------------------------------------------------------------
// 1. Einstellungen
// -------------------------------------------------------------------------

// Ab dieser Sicherheit ist ein Fund aus dem Höhenmodell sicher genug für
// Runde 1 – die Runde mit „Alle übernehmen“. (In der Sichtprüfung war jeder
// Vorschlag ab 0,6 plausibel, Bauplan Abschnitt 1.) Was ebenso gut etwas
// anderes sein kann – der abgetrennte Baum einer verwachsenen Krone, ein
// Stück Hecke, das auch ein Auto sein kann –, hält die Erkennung darunter
// (STANDARD.zweifelMax in erkennung.js); tests/vorschlaege.test.mjs prüft,
// dass es dabei bleibt.
export const SICHER_AB = 0.6;

// So viele Vorschläge stehen höchstens auf einmal auf der Karte – eine
// „Ladung“. Die Nummern einer Ladung liegen in einem Zehner: 1 bis 10,
// dann 11 bis 20 und so weiter (siehe ladung).
export const LADUNG_MAX = 10;

// So viele offene und so viele erledigte Vorschläge merkt sich ein Garten
// höchstens (so prüft auch gaerten.js beim Lesen, Bauplan 3.3).
export const OFFEN_MAX = 200;
export const ERLEDIGT_MAX = 1000;

// Wann ein Fund schon im Plan steckt oder schon beantwortet ist (Bauplan
// 5.3). Das sind Annahmen aus dem Entwurf „bedienung“ – an Probegärten
// nachzustellen (Frage F3).
export const GRENZWERTE = {
  heckeDaneben: 1.5, // m – so nah läuft eine vorhandene Linie neben der Hecke
  bedeckt: 0.25, // mehr als dieser Anteil einer Fläche liegt auf Vorhandenem
  erledigtDaneben: 1.5, // m – so nah lag eine schon beantwortete Stelle
};

// Die Antworten, wie sie in „erledigt“ stehen. („Ändern“ und danach
// „Löschen“ zählt als „gibt-es-nicht“.)
export const ANTWORTEN = ["stimmt", "geaendert", "gibt-es-nicht"];

// Die Wörter, die in „merkmale“ eines Vorschlags stehen dürfen – je Typ.
// Baum und Gartenhaus wie in erkennung.js (der Nachbarbaum ist ein Baum der
// Erkennung – er hat dieselben); bei der Hecke steht dort, wo sie steht
// („innen“, „grenze“ oder „aussen“ – in erkennung.js das Feld „seite“).
// Vorschläge aus dem Kataster haben keine Merkmale. Was nicht in diesen
// Listen steht, gibt es nicht (gaerten.js lässt es beim Lesen weg).
export const MERKMALE_JE_TYP = {
  baum: [...MERKMALE.baum],
  nachbarbaum: [...MERKMALE.baum],
  hecke: [...SEITEN],
  gartenhaus: [...MERKMALE.gartenhaus],
};

// Baum und Nachbarbaum sind für einen schon beantworteten Vorschlag derselbe
// Typ (siehe schonErledigt): Ob die Erkennung einen Baum dicht an der Grenze
// als eigenen oder als den des Nachbarn meldet, kann sich mit jeder Suche
// ändern – und die Nutzerin stellt den Typ vielleicht selbst um. Ein
// verworfener Baum soll nicht unter dem anderen Typ wiederkommen.
const gleicherTyp = (a, b) => {
  const alsBaum = (typ) => (typ === "nachbarbaum" ? "baum" : typ);
  return alsBaum(a) === alsBaum(b);
};

// So hoch darf ein Objekt sein, so breit eine Hecke (Meter) – wie gaerten.js
// es beim Lesen prüft (Bauplan 3.1).
const HOEHE_MAX = 100;
const BREITE_MAX = 20;

// Bei der Hecke wird ihre Linie in Stücken von höchstens so viel Metern
// abgeschritten (siehe linieDaneben).
const PROBE_M = 0.25;

// Ein „Nachbarbaum“ mit einem dieser Merkmale ist meist ein Stück des
// Nachbarhauses – Dachkante, Anbau, Schuppen –, kein Baum: Im Probegarten
// (siehe erkennung.js, STANDARD) war genau so einer (am-haus, weiter als
// 1 m jenseits der Grenze) keiner. Er wird nicht vorgeschlagen (siehe
// ausErkennung). Steht der Stamm aber auf der Grenze (höchstens 1 m
// jenseits, „an-grenze“), bleibt es wie bisher: Dann kann es auch ein
// eigener Baum sein, und Bäume stehen oft dicht am Haus – in Coesfeld ein
// echter Baum an der Garage des Nachbarn.
const NACHBAR_EHER_HAUS = ["am-haus", "eckig", "flach"];

// -------------------------------------------------------------------------
// 2. Kleine Hilfen
// -------------------------------------------------------------------------
const liste = (x) => (Array.isArray(x) ? x : []);

// Eine Kopie, die nichts mit dem Original teilt (für einfache Daten: Zahlen,
// Texte, Listen – mehr steckt in einem Vorschlag nicht).
const kopie = (x) => JSON.parse(JSON.stringify(x));

const istPunkt = (p) => Array.isArray(p) && p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]);

// Ein Datum wie „2024-06-29“ – und zwar ein Tag, den es gibt.
const istDatum = (t) => typeof t === "string" && /^\d{4}-\d{2}-\d{2}$/.test(t) && leseDatum(t) !== null;

// Runden auf einen Schritt (0,5 m, 0,1 m …) – ohne Rechenreste wie
// 1,9000000000000001.
const aufSchritt = (v, schritt) => Math.round(Math.round(v / schritt + 1e-9) * schritt * 1e6) / 1e6;

// Ein Text, der nicht leer ist (Kennung, Bezeichnung des Katasters).
const istText = (t) => typeof t === "string" && t.trim() !== "";

// Ein kleines Meter-Netz um einen Bezugspunkt (wie in formen.js): Es rechnet
// Punkte [Länge, Breite] in Meter um – x nach Osten, y nach Norden, vom
// Bezugspunkt aus, gemessen wie in messen.js. Für ein Grundstück ist das
// genau genug: Ein Meter ist darin ein Meter.
function meterNetz(bezug) {
  const [ost, nord] = meterJeGrad(bezug);
  return (p) => [(p[0] - bezug[0]) * ost, (p[1] - bezug[1]) * nord];
}

// Kürzester Abstand eines Punkts p zur Strecke a–b (alles in Metern).
function abstandZurStrecke(p, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

// Liegt ein Punkt in einem Ring? (Strahl-Methode, gerade-ungerade; alles in
// Länge und Breite – für „drinnen oder draußen“ genügt das.)
function imRing(p, ring) {
  let drin = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) drin = !drin;
  }
  return drin;
}

// Liegt ein Punkt in einer Fläche des Plans – einer einfachen (coords) oder
// einer zusammengesetzten mit Löchern (multi, so liegt der Rest-Rasen vor)?
function inFlaeche(p, o) {
  if (Array.isArray(o.multi)) {
    return o.multi.some(
      (vieleck) =>
        Array.isArray(vieleck) &&
        vieleck.length > 0 &&
        imRing(p, vieleck[0]) &&
        !vieleck.slice(1).some((loch) => imRing(p, loch)),
    );
  }
  return Array.isArray(o.coords) && o.coords.length >= 4 && imRing(p, o.coords);
}

// Die Fläche einer Form (Liste von Vielecken, jedes: Außenring und Löcher)
// in m², gemessen wie in messen.js.
const formFlaeche = (form) => form.reduce((summe, vieleck) => summe + polygonFlaeche(vieleck), 0);

// Ein Ring aus Länge und Breite, sicher geschlossen (letzter Punkt = erster)
// – oder null, wenn er keine drei verschiedenen Ecken hat.
function geschlossenerRing(ring) {
  if (!Array.isArray(ring) || !ring.every(istPunkt)) return null;
  const r = ring.map((p) => [p[0], p[1]]);
  if (r.length && (r[0][0] !== r[r.length - 1][0] || r[0][1] !== r[r.length - 1][1])) r.push([r[0][0], r[0][1]]);
  const verschiedene = new Set(r.map((p) => p[0] + "," + p[1]));
  return r.length >= 4 && verschiedene.size >= 3 ? r : null;
}

// Nur die bekannten Wörter einer Liste – in der festen Reihenfolge der
// erlaubten Wörter.
const nurBekannte = (woerter, erlaubt) => erlaubt.filter((w) => liste(woerter).includes(w));

// Die Sicherheit: eine Zahl von 0 bis 1 – sonst 0,5 (wie gaerten.js beim
// Lesen). Gebäude aus dem Kataster sind sicher (1).
const sicherheitVon = (k) =>
  k.quelle === "kataster"
    ? 1
    : Number.isFinite(k.sicherheit) && k.sicherheit >= 0 && k.sicherheit <= 1
      ? k.sicherheit
      : 0.5;

// Eine neue Kennung – so, wie der Editor sie für Objekte bildet (Zeit und
// Zufall). Für einen Vorschlag kommt „v-“ davor, und sie darf in „vergeben“
// noch nicht vorkommen.
const zufall = () => Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
function neueId(vergeben) {
  let id;
  do id = "v-" + zufall();
  while (vergeben.has(id));
  vergeben.add(id);
  return id;
}

// Ist das ein brauchbares Objekt eines Vorschlags: bekannter Typ und eine
// Form, die sich zeichnen und messen lässt?
function istBrauchbaresObjekt(o) {
  if (!o || typeof o !== "object" || !istBekannterTyp(o.typ)) return false;
  if (o.art === "kreis") return istPunkt(o.center) && Number.isFinite(o.radius) && o.radius > 0;
  if (o.art === "linie") return Array.isArray(o.coords) && o.coords.length >= 2 && o.coords.every(istPunkt);
  if (o.art === "flaeche") return Array.isArray(o.coords) && o.coords.length >= 4 && o.coords.every(istPunkt);
  return false;
}

// Ist das ein offener Vorschlag, wie ordne ihn liefert (mit Kennung und
// Nummer)?
const istVorschlag = (v) =>
  !!v && typeof v.id === "string" && Number.isInteger(v.rang) && v.rang >= 1 && istBrauchbaresObjekt(v.objekt);

// Der Stand (Datum der Daten) eines Objekts – aus seiner Herkunft, sonst
// der Stand der ganzen Suche („ersatz“). null, wenn keiner bekannt ist.
function standVon(objekt, ersatz) {
  const eigener = objekt && objekt.herkunft && objekt.herkunft.stand;
  if (istDatum(eigener)) return eigener;
  return istDatum(ersatz) ? ersatz : null;
}

// Wo ein Objekt steht – so merkt es sich „erledigt“: die Kreismitte, die
// Mitte der Linie bzw. die Mitte der Fläche (Schwerpunkt ihrer Ecken).
export function ortVon(objekt) {
  if (!istBrauchbaresObjekt(objekt)) return null;
  if (objekt.art === "kreis") return [objekt.center[0], objekt.center[1]];
  if (objekt.art === "linie") return linienMitte(objekt.coords);
  return ringMitte(objekt.coords);
}

// -------------------------------------------------------------------------
// 3. Kandidaten: was als Vorschlag in Frage kommt
// -------------------------------------------------------------------------
// Ein Kandidat ist ein Vorschlag ohne Kennung und Nummer:
//   { quelle, sicherheit, merkmale, objekt, ort, spitze }
//   objekt  das Objekt in Länge und Breite, mit Herkunft (siehe oben)
//   ort     wo er steht (siehe ortVon)
//   spitze  nur beim Baum: die höchste Stelle der Krone – dort steht meist
//           der Stamm. Liegt sie in einem Gebäude oder Pool des Plans, wird
//           der Baum nicht vorgeschlagen (siehe ueberschneidet). Gespeichert
//           wird sie nicht.
// Die Reihenfolge macht erst ordne.

// Aus den Funden der Erkennung (erkennung.js, erkenne): Bäume, Hecken und
// Gartenhäuser in UTM-Metern → Kandidaten in Länge und Breite.
//   nachLngLat  rechnet [ost, nord] in [Länge, Breite] um (Standard: die
//               Hilfe aus messen.js)
//   stand       Datum der Höhen, z. B. "2024-06-29" (fehlt es: ohne Datum)
//   genau       "fein" oder "grob" (Rückfall). Fehlt die Angabe, zählt der
//               Hinweis „grob“ der Erkennung.
// Nachbarbäume (die höchste Stelle – dort steht meist der Stamm – liegt
// außerhalb des Grundstücks, Merkmal „nachbar“) werden vorgeschlagen, wenn
// ihre Krone hereinragt: mindestens STANDARD.nachbarMinFlaeche m² (1 m²)
// im Grundstück. So ist es entschieden (Frage F1, geändert nach der Probe an
// einem echten Garten): Die Kronen der Nachbarn liegen mit auf dem Garten.
// Sie kommen in Runde 2 (nie über „Alle übernehmen“) und behalten ihr
// Merkmal „nachbar“. Und so ist es für den Plan entschieden: Steht der
// Stamm mehr als 1 m jenseits der Grenze, wird das Objekt ein Nachbarbaum (Typ
// „nachbarbaum“ – heller und gestrichelt, in der Flächenbilanz für sich
// gezählt, Titel „Nachbarbaum, etwa 14 m hoch“). Steht er höchstens 1 m
// jenseits (dazu das Merkmal „an-grenze“), kann es auch ein eigener Baum
// sein: Dann bleibt es ein Baum, und die Begründung sagt „vielleicht ein
// Nachbarbaum“. (Den Typ stellt die Nutzerin bei Bedarf in der Zeile „Typ“
// um.) Keinen Vorschlag gibt es, wenn die Krone nicht hereinragt, und für
// „Nachbarbäume“ weiter als 1 m jenseits mit einem der Merkmale aus
// NACHBAR_EHER_HAUS (meist ein Stück des Nachbarhauses).
// Im Rückfall ist die Höhe die Mitte der groben Klasse (so liefert sie die
// Erkennung); die Herkunft trägt dann genau: "grob".
export function ausErkennung(ergebnis, optionen) {
  const { nachLngLat = utmNachLngLat, stand = null, genau } = optionen || {};
  const e = ergebnis || {};
  const grob = genau ? genau === "grob" : liste(e.hinweise).includes("grob");
  const herkunft = () => {
    const h = { quelle: "hoehenmodell" };
    if (istDatum(stand)) h.stand = stand;
    if (grob) h.genau = "grob";
    return h;
  };
  // Die Höhe: eine Zahl über 0 – gerundet wie in Bauplan 3.1 (Bäume auf
  // 0,5 m, sonst auf 0,1 m). Im Rückfall bleibt sie die Mitte der Klasse.
  const mitHoehe = (h, schritt) => {
    if (!(Number.isFinite(h) && h > 0 && h <= HOEHE_MAX)) return {};
    return { hoehe: grob ? h : aufSchritt(h, schritt) };
  };
  const kandidaten = [];

  for (const b of liste(e.baeume)) {
    if (!b || !istPunkt(b.mitte) || !(Number.isFinite(b.radius) && b.radius > 0)) continue;
    const merkmale = nurBekannte(b.merkmale, MERKMALE_JE_TYP.baum);
    // Nachbarbaum: nur, wenn seine Krone hereinragt – und, steht er weiter
    // als 1 m jenseits der Grenze, nicht, wenn er eher ein Stück des
    // Nachbarhauses ist.
    if (merkmale.includes("nachbar")) {
      if (!(b.imGrundstueck >= STANDARD.nachbarMinFlaeche)) continue;
      if (!merkmale.includes("an-grenze") && NACHBAR_EHER_HAUS.some((m) => merkmale.includes(m))) continue;
    }
    // Der Stamm mehr als 1 m jenseits der Grenze: ein Nachbarbaum. Auf der
    // Grenze (an-grenze) bleibt es ein Baum (siehe oben).
    const typ = merkmale.includes("nachbar") && !merkmale.includes("an-grenze") ? "nachbarbaum" : "baum";
    const center = nachLngLat(b.mitte);
    kandidaten.push({
      quelle: "hoehenmodell",
      sicherheit: sicherheitVon(b),
      merkmale,
      objekt: { typ, art: "kreis", center, radius: b.radius, ...mitHoehe(b.hoehe, 0.5), herkunft: herkunft() },
      ort: [center[0], center[1]],
      spitze: istPunkt(b.spitze) ? nachLngLat(b.spitze) : [center[0], center[1]],
    });
  }

  for (const h of liste(e.hecken)) {
    if (!h || !Array.isArray(h.linie) || !h.linie.every(istPunkt)) continue;
    const coords = h.linie.map((p) => nachLngLat(p));
    if (new Set(coords.map((p) => p[0] + "," + p[1])).size < 2) continue;
    const objekt = { typ: "hecke", art: "linie", coords, ...mitHoehe(h.hoehe, 0.1) };
    if (Number.isFinite(h.breite) && h.breite > 0 && h.breite <= BREITE_MAX) objekt.breite = h.breite;
    objekt.herkunft = herkunft();
    kandidaten.push({
      quelle: "hoehenmodell",
      sicherheit: sicherheitVon(h),
      merkmale: nurBekannte([h.seite], MERKMALE_JE_TYP.hecke),
      objekt,
      ort: linienMitte(coords),
    });
  }

  for (const g of liste(e.gartenhaeuser)) {
    if (!g || !Array.isArray(g.ring) || !g.ring.every(istPunkt)) continue;
    const coords = geschlossenerRing(g.ring.map((p) => nachLngLat(p)));
    if (!coords) continue;
    kandidaten.push({
      quelle: "hoehenmodell",
      sicherheit: sicherheitVon(g),
      merkmale: nurBekannte(g.merkmale, MERKMALE_JE_TYP.gartenhaus),
      objekt: { typ: "gartenhaus", art: "flaeche", coords, ...mitHoehe(g.hoehe, 0.1), herkunft: herkunft() },
      ort: ringMitte(coords),
    });
  }
  return kandidaten;
}

// Aus den Gebäuden des Katasters (bestand.js): die eigenen Gebäude →
// Kandidaten mit quelle "kataster" und Sicherheit 1. Nur für „Automatisch
// ergänzen“: Im leeren Garten werden die Gebäude gleich Objekte (wie in
// Schritt 1). Ob ein Gebäude im Plan schon steckt, entscheidet ordne.
// gebaeude: [{ ring, typ, herkunft, imGrundstueck, unterirdisch }] – ring in
// Länge und Breite. Es zählen nur Gebäude mit einem Gebäude-Typ (Haus,
// Garage, Gartenhaus … – alles, was in der Flächenbilanz „bebaut“ ist;
// Bauteile und was unter der Erde liegt, haben keinen Typ), die im
// Grundstück stehen (imGrundstueck nicht false) und nicht unterirdisch sind.
export function ausKataster(gebaeude) {
  const kandidaten = [];
  for (const g of liste(gebaeude)) {
    if (!g || g.imGrundstueck === false || g.unterirdisch === true) continue;
    if (!istBekannterTyp(g.typ) || TYPEN[g.typ].gruppe !== "bebaut") continue;
    const coords = geschlossenerRing(g.ring);
    if (!coords) continue;
    // Die Herkunft wie in Schritt 1: Stand, Kennung und Bezeichnung des
    // Katasters (alles freiwillig).
    const alt = g.herkunft || {};
    const herkunft = { quelle: "kataster" };
    if (istDatum(alt.stand)) herkunft.stand = alt.stand;
    if (istText(alt.kennung)) herkunft.kennung = alt.kennung;
    if (istText(alt.art)) herkunft.art = alt.art;
    kandidaten.push({
      quelle: "kataster",
      sicherheit: 1,
      merkmale: [],
      objekt: { typ: g.typ, art: "flaeche", coords, herkunft },
      ort: ringMitte(coords),
    });
  }
  return kandidaten;
}

// -------------------------------------------------------------------------
// 4. Steckt ein Kandidat schon im Plan? (Bauplan 5.3)
// -------------------------------------------------------------------------
//   Baum         Seine Kreismitte liegt in einem vorhandenen Baum, oder die
//                Mitte eines vorhandenen Baums liegt in seiner Krone; oder
//                seine höchste Stelle liegt in einem Gebäude oder Pool.
//                (Ein gespeicherter Vorschlag kennt seine höchste Stelle
//                nicht mehr – dann zählt die Kreismitte. Darum bekommt
//                entfallenDurch nur, was die Nutzerin selbst gezeichnet
//                oder geändert hat, nie den ganzen Plan – siehe dort.)
//                Beim Nachbarbaum gilt „oder umgekehrt“ nur beim Suchen,
//                nicht für das, was die Nutzerin selbst zeichnet („vonHand“,
//                siehe entfallenDurch): Seine Krone ragt oft mehrere Meter
//                herein, und ein kleiner eigener Baum darunter – den sie
//                selbst einzeichnet, weil die Erkennung ihn neben der großen
//                Krone nicht findet – ist ein anderer Baum. Von Hand macht
//                ihn darum nur ein Baum überflüssig, in dem seine Mitte (dort
//                steht sein Stamm) liegt.
//   Hecke        Vorhandene Linien (Zaun, Hecke) laufen auf ihrer ganzen
//                Länge höchstens 1,5 m daneben – eine allein oder mehrere
//                zusammen.
//   Gartenhaus   Mehr als ein Viertel der Fläche liegt auf vorhandenen
//   und Gebäude  Flächen (Rasen zählt nicht – Rasen liegt ja überall unten;
//   aus dem      Bäume auch nicht – eine Krone darf über ein Häuschen
//   Kataster     ragen).
// vonHand: true, wenn „objekte“ nur das ist, was die Nutzerin eben selbst
// gezeichnet oder geändert hat (siehe entfallenDurch) – dann gilt beim
// Nachbarbaum die engere Regel (siehe oben).
function ueberschneidet(k, objekte, vonHand = false) {
  const o = k.objekt;
  if (o.art === "kreis") return baumSchonDa(o, istPunkt(k.spitze) ? k.spitze : o.center, objekte, vonHand);
  if (o.art === "linie") return linieDaneben(o.coords, objekte);
  if (o.art === "flaeche") return anteilBedeckt(o, objekte) > GRENZWERTE.bedeckt;
  return false;
}

function baumSchonDa(baum, spitze, objekte, vonHand = false) {
  // Zählt auch „umgekehrt“ – die Mitte eines vorhandenen Baums in dieser
  // Krone? Nicht beim Nachbarbaum gegen das, was von Hand kam (siehe oben).
  const auchUmgekehrt = !(vonHand && baum.typ === "nachbarbaum");
  return objekte.some((o) => {
    if (!o || typeof o !== "object") return false;
    if (o.art === "kreis" && istPunkt(o.center) && Number.isFinite(o.radius)) {
      const abstand = abstandMeter(baum.center, o.center);
      return abstand < o.radius || (auchUmgekehrt && abstand < baum.radius);
    }
    // Gebäude: alles, was in der Flächenbilanz „bebaut“ ist (Haus,
    // Gartenhaus, Garage, Carport …) – und der Pool.
    if (o.art === "flaeche" && (gruppeVon(o) === "bebaut" || o.typ === "pool")) return inFlaeche(spitze, o);
    return false;
  });
}

function linieDaneben(punkte, objekte) {
  const linien = objekte.filter(
    (o) => o && o.art === "linie" && Array.isArray(o.coords) && o.coords.length >= 2 && o.coords.every(istPunkt),
  );
  if (!linien.length) return false;
  const netz = meterNetz(punkte[0]);
  const strecken = linien.flatMap((l) => l.coords.slice(1).map((p, i) => [netz(l.coords[i]), netz(p)]));
  const naechste = (p) => strecken.reduce((best, [a, b]) => Math.min(best, abstandZurStrecke(p, a, b)), Infinity);
  // Die Hecke abschreiten – in Stücken von höchstens PROBE_M Metern, samt
  // Anfang und Ende jedes Stücks. Liegt eine Stelle weiter weg, steckt die
  // Hecke nicht (ganz) im Plan.
  const meter = punkte.map(netz);
  for (let i = 0; i + 1 < meter.length; i++) {
    const [a, b] = [meter[i], meter[i + 1]];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / PROBE_M));
    for (let j = 0; j <= n; j++) {
      const p = [a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n];
      if (naechste(p) > GRENZWERTE.heckeDaneben) return false;
    }
  }
  return true;
}

// Welcher Anteil der Fläche liegt auf vorhandenen Flächen (außer Rasen)?
function anteilBedeckt(flaeche, objekte) {
  const andere = objekte
    .filter(
      (o) =>
        o &&
        o.art === "flaeche" &&
        o.typ !== "rasen" &&
        (Array.isArray(o.multi) || (Array.isArray(o.coords) && o.coords.length >= 4 && o.coords.every(istPunkt))),
    )
    .map((o) => (Array.isArray(o.multi) ? o.multi : [[o.coords]]));
  if (!andere.length) return 0;
  try {
    const eigene = teilstuecke(flaeche.coords);
    const gesamt = formFlaeche(eigene);
    if (!(gesamt > 0)) return 0;
    const schnitt = polygonClipping.intersection(eigene, polygonClipping.union(...andere));
    return formFlaeche(schnitt) / gesamt;
  } catch (fehler) {
    // Ließ sich das nicht rechnen (sehr selten), gilt die Fläche als frei:
    // Lieber einmal zu viel fragen, als einen Fund still zu verlieren.
    console.warn("Überschneidung ließ sich nicht berechnen:", fehler);
    return 0;
  }
}

// Ist ein Kandidat schon beantwortet? Gleicher Typ (Baum und Nachbarbaum
// zählen als derselbe, siehe gleicherTyp), höchstens 1,5 m daneben und kein
// neuerer Stand. Hat das Land neu gemessen (neueres Datum), darf auch
// Verworfenes noch einmal kommen – der Garten kann sich verändert haben.
// Fehlt ein Datum, lässt sich „neuer“ nicht sagen: Dann bleibt es
// beantwortet.
const istNeuer = (a, b) => istDatum(a) && istDatum(b) && a > b;
function schonErledigt(k, erledigt, ersatzStand) {
  const stand = standVon(k.objekt, ersatzStand);
  return erledigt.some(
    (e) =>
      e &&
      gleicherTyp(e.typ, k.objekt.typ) &&
      istPunkt(e.ort) &&
      abstandMeter(e.ort, k.ort) <= GRENZWERTE.erledigtDaneben &&
      !istNeuer(stand, e.stand),
  );
}

// -------------------------------------------------------------------------
// 5. Ordnen und nummerieren
// -------------------------------------------------------------------------
// ordne(kandidaten, { objekte, erledigt, stand, offen }) → offene Vorschläge
//   kandidaten  aus ausKataster und ausErkennung (beliebig gemischt)
//   objekte     die Objekte des Plans
//   erledigt    die schon beantworteten Vorschläge des Gartens
//   stand       Datum der Höhen – gilt für jeden Kandidaten ohne eigenes
//               Datum (Gebäude aus dem Kataster haben ihr eigenes)
//   offen       die Vorschläge, die bis jetzt offen sind (die neuen
//               ersetzen sie – siehe unten)
// Was sich mit dem Plan überschneidet oder schon beantwortet ist, fällt
// weg, ebenso Merkmale, die es für den Typ nicht gibt.
// Ein Kandidat, der einem noch offenen Vorschlag entspricht (gleicher Typ,
// höchstens 1,5 m daneben – wie bei „erledigt“), bleibt so, wie er war: Ihn
// hält nur fern, was ihn auch beim Zeichnen hätte entfallen lassen (siehe
// entfallenDurch). Was aus dem Höhenmodell übernommen wurde („Stimmt“,
// „Alle übernehmen“, „Ändern“), zählt dabei nicht – sonst verschwände bei
// „Automatisch ergänzen“ still, was eben noch offen war: etwa ein
// Nachbarbaum, dessen Krone sich mit der eines übernommenen eigenen Baums
// überlappt (beim Übernehmen bleibt er ja ausdrücklich offen, siehe
// entfallenDurch). Was die Nutzerin selbst gezeichnet hat, hätte einen
// solchen Vorschlag schon beim Zeichnen entfallen lassen – ein noch offener
// Vorschlag steckt also nicht in ihrer Handarbeit.
// Der Rest bekommt Kennung (id) und Nummer (rang), in dieser Folge:
//   1. Runde 1 – die ersten (höchstens 10), die für sie in Frage kommen
//      (siehe kommtInRunde1): Kataster zuerst, dann die sichersten;
//   2. alle anderen: ebenso Kataster zuerst, dann die sichersten.
// Bei gleicher Sicherheit bleibt die gelieferte Reihenfolge. Höchstens
// OFFEN_MAX Vorschläge (die ersten). Die Eingaben bleiben unverändert.
export function ordne(kandidaten, optionen) {
  const { objekte = [], erledigt = [], stand = null, offen = [] } = optionen || {};
  const plan = liste(objekte);
  const schon = liste(erledigt);
  // Für Kandidaten, die noch offen sind: der Plan ohne das, was aus dem
  // Höhenmodell übernommen wurde (siehe oben).
  const ohneUebernommene = plan.filter((o) => !(o && o.herkunft && o.herkunft.quelle === "hoehenmodell"));
  const bisher = liste(offen).filter(istVorschlag);
  const nochOffen = (k) =>
    bisher.some(
      (v) => gleicherTyp(v.objekt.typ, k.objekt.typ) && abstandMeter(ortVon(v.objekt), k.ort) <= GRENZWERTE.erledigtDaneben,
    );
  const uebrig = [];
  liste(kandidaten).forEach((k, nr) => {
    if (!k || !istBrauchbaresObjekt(k.objekt)) return;
    const kandidat = {
      ...k,
      quelle: k.quelle === "kataster" ? "kataster" : "hoehenmodell",
      sicherheit: sicherheitVon(k),
      merkmale: nurBekannte(k.merkmale, MERKMALE_JE_TYP[k.objekt.typ] || []),
      ort: istPunkt(k.ort) ? k.ort : ortVon(k.objekt),
      nr,
    };
    const steckt = nochOffen(kandidat) ? ueberschneidet(kandidat, ohneUebernommene, true) : ueberschneidet(kandidat, plan);
    if (steckt) return;
    if (schonErledigt(kandidat, schon, stand)) return;
    uebrig.push(kandidat);
  });
  const folge = (a, b) =>
    (b.quelle === "kataster") - (a.quelle === "kataster") || b.sicherheit - a.sicherheit || a.nr - b.nr;
  const runde1 = uebrig.filter(kommtInRunde1).sort(folge).slice(0, LADUNG_MAX);
  const rest = uebrig.filter((k) => !runde1.includes(k)).sort(folge);
  const vergeben = new Set();
  return [...runde1, ...rest].slice(0, OFFEN_MAX).map((k, i) => ({
    id: neueId(vergeben),
    rang: i + 1,
    quelle: k.quelle,
    sicherheit: k.sicherheit,
    merkmale: [...k.merkmale],
    objekt: kopie(k.objekt),
  }));
}

// -------------------------------------------------------------------------
// 6. Runden und Ladungen (Bauplan 4.4, 5.3)
// -------------------------------------------------------------------------
// Kommt ein Vorschlag für Runde 1 in Frage? Alles aus dem Kataster – und
// aus dem Höhenmodell, was mindestens SICHER_AB sicher ist, außer
// Gartenhäusern, Nachbarbäumen (Typ „nachbarbaum“ – immer, mit welchen
// Merkmalen auch immer – und Bäumen auf der Grenze, Merkmal „nachbar“) und
// Hecken beim Nachbarn (die sind zu unsicher für „Alle übernehmen“;
// Bauplan E4).
function kommtInRunde1(v) {
  if (v.quelle === "kataster") return true;
  const typ = v.objekt.typ;
  const m = liste(v.merkmale);
  if (typ === "gartenhaus" || typ === "nachbarbaum") return false;
  if (typ === "baum" && m.includes("nachbar")) return false;
  if (typ === "hecke" && m.includes("aussen")) return false;
  return v.sicherheit >= SICHER_AB;
}

// In welcher Runde steht ein offener Vorschlag – 1 oder 2? Runde 1 sind
// genau die Nummern, die ordne ihr gegeben hat: Sie kommen für Runde 1 in
// Frage und tragen eine Nummer bis 10. (Kamen mehr als 10 in Frage, stehen
// die übrigen ab Nummer 11 – also in Runde 2.)
export const runde = (v) => (kommtInRunde1(v) && v.rang <= LADUNG_MAX ? 1 : 2);

// Welche Vorschläge gehören gerade auf die Karte? Rückgabe { runde, ids }
// (die Kennungen nach Nummer geordnet):
//   - Ist noch ein Vorschlag aus Runde 1 offen: Runde 1 – alle ihre offenen
//     (höchstens 10; „Alle n übernehmen“ meint genau diese).
//   - Sonst Runde 2 – in Ladungen zu je höchstens 10: die offenen Vorschläge
//     aus dem niedrigsten Zehner der Nummern (1–10, 11–20, …), in dem noch
//     einer offen ist.
//   - Ist nichts offen: { runde: null, ids: [] }.
// Die Ladung hängt nur an den Nummern, nicht daran, was schon beantwortet
// ist: Wird ein Vorschlag erledigt, rückt kein anderer nach, bis die ganze
// Ladung durch ist. So bleibt sie beisammen, egal wie oft man fragt – auch
// nach dem Neuladen.
export function ladung(offen) {
  const alle = liste(offen)
    .filter(istVorschlag)
    .sort((a, b) => a.rang - b.rang);
  if (!alle.length) return { runde: null, ids: [] };
  const erste = alle.filter((v) => runde(v) === 1);
  if (erste.length) return { runde: 1, ids: erste.slice(0, LADUNG_MAX).map((v) => v.id) };
  const zehner = (v) => Math.floor((v.rang - 1) / LADUNG_MAX);
  const jetzt = zehner(alle[0]);
  return {
    runde: 2,
    ids: alle
      .filter((v) => zehner(v) === jetzt)
      .slice(0, LADUNG_MAX)
      .map((v) => v.id),
  };
}

// Die Zahl hinter „von“ in „Vorschlag 7 von 9“, wenn der Garten „gesamt“
// nicht kennt (siehe statusZeile in pruefung.js): die höchste Nummer der
// offenen Vorschläge – die Zahl aller Vorschläge dieser Suche, solange der
// letzte noch offen ist. (Die Zahl der offenen Vorschläge taugt dafür
// nicht: Nach zwei Antworten stünde sonst „Vorschlag 9 von 7“ da.)
export const gesamtzahl = (offen) => liste(offen).filter(istVorschlag).reduce((max, v) => Math.max(max, v.rang), 0);

// -------------------------------------------------------------------------
// 7. Antworten
// -------------------------------------------------------------------------
// Ein Vorschlag wird ein Objekt des Plans: eine Kopie seines Objekts mit
// der Kennung „id“ (fehlt sie, gibt es eine neue). Höhe, Breite und
// Herkunft bleiben – so weiß das Objekt, dass es aus dem Höhenmodell vom
// Juni 2024 stammt. null, wenn der Vorschlag kein brauchbares Objekt hat.
export function alsObjekt(vorschlag, id) {
  if (!vorschlag || !istBrauchbaresObjekt(vorschlag.objekt)) return null;
  const objekt = kopie(vorschlag.objekt);
  // (Ein Objekt eines Vorschlags hat keine eigene Kennung und kein Feld
  // „vorschlag“ – zur Sicherheit fallen beide weg.)
  delete objekt.id;
  delete objekt.vorschlag;
  return { id: typeof id === "string" && id ? id : zufall(), ...objekt };
}

// Eine Antwort merken: Der Vorschlag „id“ verschwindet aus „offen“ und
// steht mit Typ, Ort, Antwort und Stand unter „erledigt“.
//   zustand  die Vorschläge des Gartens { stand, genau, offen, erledigt }
//   antwort  "stimmt", "geaendert" oder "gibt-es-nicht" (ANTWORTEN)
// Rückgabe: der neue Zustand (der alte bleibt unverändert). Ist „id“ nicht
// offen, kommt der Zustand unverändert zurück. Unter „erledigt“ bleiben
// höchstens ERLEDIGT_MAX Einträge, die neuesten.
export function erledige(zustand, id, antwort) {
  if (!ANTWORTEN.includes(antwort)) {
    // Ein Fehler im Programm, nicht in den Daten – darum sofort und deutlich.
    throw new Error(`vorschlaege.js: unbekannte Antwort „${antwort}“ (erlaubt: ${ANTWORTEN.join(", ")}).`);
  }
  const z = zustand || {};
  const offen = liste(z.offen);
  const v = offen.find((x) => x && x.id === id && istBrauchbaresObjekt(x.objekt));
  if (!v) return zustand;
  const eintrag = { typ: v.objekt.typ, ort: ortVon(v.objekt), antwort };
  const stand = standVon(v.objekt, z.stand);
  if (stand) eintrag.stand = stand;
  return {
    ...z,
    offen: offen.filter((x) => x !== v),
    erledigt: [...liste(z.erledigt), eintrag].slice(-ERLEDIGT_MAX),
  };
}

// Was die Nutzerin selbst einzeichnet oder ändert, braucht keinen Vorschlag
// mehr: Rückgabe die offenen Vorschläge ohne die, die sich mit diesen
// Objekten überschneiden (Regeln wie bei ordne). Die übrigen behalten
// Kennung und Nummer. Ein so entfallener Vorschlag kommt nicht unter
// „erledigt“: Bei „Automatisch ergänzen“ hält ihn das Objekt der Nutzerin
// fern, solange es da ist.
//
//   vonHand  NUR die Objekte, die die Nutzerin eben selbst gezeichnet oder
//            geändert hat – ein neu gesetzter Baum, ein verschobenes Beet,
//            ein von Hand gezeichnetes Haus. Aufrufen nach jeder solchen
//            Änderung, solange Vorschläge offen sind. (Im Bauplan, 4.4,
//            heißt dieser Wert „objekte“.)
//
// Nie mitgeben (dann bleiben die offenen Vorschläge, wie sie sind):
//   - den ganzen Plan. Was schon im Plan lag, hat ordne beim Suchen
//     geprüft, und zwar genauer: Beim Baum zählt dort seine höchste Stelle,
//     der gespeicherte Vorschlag kennt nur noch die Kreismitte. Steht ein
//     Baum dicht an einem (von Hand etwas größer gezeichneten) Haus – die
//     Kreismitte im Haus, die höchste Stelle draußen –, verschwände er sonst
//     nach irgendeiner Änderung still und käme beim nächsten „Automatisch
//     ergänzen“ wieder.
//   - was eben aus einem Vorschlag übernommen wurde („Stimmt“, „Alle
//     übernehmen“) oder mit „Rückgängig“ oder „Wiederholen“ zurückkam. Zwei
//     echte Bäume mit überlappender Krone schlössen sich sonst gegenseitig
//     aus: Nach „Stimmt“ auf den einen verschwände der andere still – mit
//     „Alle übernehmen“ blieben beide.
// Ändert die Nutzerin ein übernommenes Objekt danach selbst (etwa nach
// „Ändern“ den Baum verschieben), ist das eine Änderung von Hand wie jede
// andere.
// Einen Nachbarbaum macht von Hand nur ein Baum überflüssig, in dem seine
// Mitte liegt – nicht ein kleiner eigener Baum unter seiner Krone (siehe
// Abschnitt 4).
export function entfallenDurch(offen, vonHand) {
  const objekte = liste(vonHand);
  return liste(offen).filter((v) => !(istVorschlag(v) && ueberschneidet({ objekt: v.objekt }, objekte, true)));
}

// Wie viele Antworten waren „übernommen“ (Stimmt und Ändern) und wie viele
// „verworfen“ (Gibt es nicht)? Für den Hinweis am Ende der Prüfung.
export function antwortZahlen(eintraege) {
  let uebernommen = 0;
  let verworfen = 0;
  for (const e of liste(eintraege)) {
    if (!e) continue;
    if (e.antwort === "gibt-es-nicht") verworfen++;
    else if (e.antwort === "stimmt" || e.antwort === "geaendert") uebernommen++;
  }
  return { uebernommen, verworfen };
}

// -------------------------------------------------------------------------
// 8. Alle Texte der Prüfung (Bauplan 5.4)
// -------------------------------------------------------------------------
// Angeredet wird mit „du“, wie überall in der App. Zahlen stehen auf
// Deutsch da: mit Komma, ohne Nullen am Ende („7“, „7,5“, „2,1“).
const zahl = (v) => String(aufSchritt(v, 0.1)).replace(".", ",");

// Höhe im Titel: unter 3 m auf 0,1 m gerundet, darüber auf 0,5 m.
const hoeheGerundet = (h) => (h < 3 ? aufSchritt(h, 0.1) : aufSchritt(h, 0.5));

// Maße in der Begründung (Krone, Länge, Seiten): auf 0,5 m – aber nie
// „0 m“. (Die Breite einer Hecke steht dagegen auf Zehntel genau, siehe
// begruendung.)
const mass = (m) => Math.max(0.5, aufSchritt(m, 0.5));

// Der Stand kurz: „Juni 2024“, „Okt. 2024“. datum: „2024-06-29“ (auch
// „29.06.2024“). Kein gültiges Datum: "".
const MONATE = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sept.", "Okt.", "Nov.", "Dez."];
export function standKurz(datum) {
  const d = typeof datum === "string" ? leseDatum(datum) : null;
  return d ? `${MONATE[d.monat - 1]} ${d.jahr}` : "";
}

// Rechts neben dem Titel: „Stand Juni 2024“ (Höhenmodell) bzw. „Stand Okt.
// 2024“ (Kataster) – das Datum aus der Herkunft des Vorschlags. Ohne Datum:
// "".
export function standAngabe(v) {
  const kurz = standKurz(v && v.objekt && v.objekt.herkunft && v.objekt.herkunft.stand);
  return kurz ? `Stand ${kurz}` : "";
}

// Im Rückfall: die grobe Klasse, in der eine Höhe liegt, in Worten – „5 bis
// 10 m“ (die oberste Klasse: „über 50 m“). Die Klassen kommen aus hoehen.js;
// gespeichert ist die Mitte der Klasse (7,5 bei „5 bis 10 m“).
function spanneText(h) {
  let i = GROBE_STUFEN.findIndex((s) => h >= s.unten && h < s.oben);
  if (i < 0) i = h < GROBE_STUFEN[0].unten ? 0 : GROBE_STUFEN.length - 1;
  const s = GROBE_STUFEN[i];
  if (i === GROBE_STUFEN.length - 1) return `über ${zahl(s.unten)} m`;
  if (s.unten <= 0) return `unter ${zahl(s.oben)} m`;
  return `${zahl(s.unten)} bis ${zahl(s.oben)} m`;
}

// Der Titel in zwei Teilen – der Typ (fett gesetzt) und der Rest:
//   { typ: "Baum", rest: ", etwa 7 m hoch" }      genau
//   { typ: "Baum", rest: ", 5 bis 10 m hoch" }    Rückfall
//   { typ: "Garage", rest: " laut Kataster" }     Kataster
// genau: "fein" oder "grob" (der Rückfall gilt auch, wenn die Herkunft des
// Vorschlags genau: "grob" trägt). Ohne Höhe nur der Typ; ohne Objekt leer.
export function titelTeile(v, genau) {
  const o = (v && v.objekt) || {};
  if (typeof o.typ !== "string") return { typ: "", rest: "" };
  const typ = typNameVon(o.typ);
  if (v && v.quelle === "kataster") return { typ, rest: " laut Kataster" };
  const h = o.hoehe;
  if (!(Number.isFinite(h) && h > 0)) return { typ, rest: "" };
  const grob = genau === "grob" || (o.herkunft && o.herkunft.genau === "grob");
  if (grob) return { typ, rest: `, ${spanneText(h)} hoch` };
  return { typ, rest: `, etwa ${zahl(hoeheGerundet(h))} m hoch` };
}

// Der Titel als ein Text: „Baum, etwa 7 m hoch“, „Hecke, 1,5 bis 3 m
// hoch“, „Garage laut Kataster“.
export function titel(v, genau) {
  const t = titelTeile(v, genau);
  return t.typ + t.rest;
}

// Welches Merkmal eines Baums die Begründung nennt, wenn er mehrere trägt:
// das erste in dieser Folge (Bauplan 5.4).
const BAUM_FOLGE = ["nachbar", "am-haus", "laenglich", "flach", "eckig", "an-grenze"];

// Die Begründung – höchstens zwei Zeilen in der Prüf-Karte:
//   „Krone rund 7,5 m breit. Inzwischen gefällt? Dann „Gibt es nicht“.“
//   „Krone rund 7 m breit, ragt vom Nachbarn herein.“ (Nachbarbaum; steht
//   er auf der Grenze: „…, steht auf der Grenze – vielleicht ein
//   Nachbarbaum.“)
//   „Rund 6,5 m lang und 1,5 m breit, an der Grenze. Auch Sichtschutz …“
//   „Etwa 5,5 × 3 m, nicht im Kataster. Auch Carport oder Wintergarten …“
//   „Steht so im Kataster, fehlt aber noch im Plan.“
// Die Maße kommen aus dem Objekt selbst (auf 0,5 m gerundet): der
// Durchmesser der Krone, Länge und Breite der Hecke, die Seiten des
// Gartenhauses (die längere zuerst).
export function begruendung(v) {
  if (!v || !istBrauchbaresObjekt(v.objekt)) return "";
  if (v.quelle === "kataster") return "Steht so im Kataster, fehlt aber noch im Plan.";
  const o = v.objekt;
  const m = liste(v.merkmale);
  if (o.art === "kreis") {
    const krone = `Krone rund ${zahl(mass(2 * o.radius))} m breit`;
    switch (BAUM_FOLGE.find((w) => m.includes(w))) {
      case "nachbar":
        // Stamm höchstens 1 m jenseits der Grenze: vielleicht auch ein
        // eigener Baum. Weiter draußen steht er beim Nachbarn, und seine
        // Krone ragt herein (sonst gäbe es keinen Vorschlag).
        return m.includes("an-grenze")
          ? `${krone}, steht auf der Grenze – vielleicht ein Nachbarbaum.`
          : `${krone}, ragt vom Nachbarn herein.`;
      case "am-haus":
        return `${krone}. Dicht am Haus – die Krone kann mit dem Dach verschmolzen sein.`;
      case "laenglich":
        return `${krone}, länglich – vielleicht mehrere Bäume.`;
      case "flach":
        return `${krone}, oben flach – vielleicht ein Dach.`;
      case "eckig":
        return `${krone}, eckig – vielleicht ein Gebäude.`;
      case "an-grenze":
        return `${krone}, steht genau auf der Grenze.`;
      default:
        return `${krone}. Inzwischen gefällt? Dann „Gibt es nicht“.`;
    }
  }
  if (o.art === "linie") {
    const lang = `Rund ${zahl(mass(linienLaenge(o.coords)))} m lang`;
    // Die Breite genau wie in der Leiste beim Bearbeiten (breiteText in
    // editor.js): Sonst stünde hier „1,5 m breit“ und nach „Ändern“ für
    // dieselbe Hecke „1,3 m breit“ (Fund der Endprüfung von Schritt 4).
    const breit = Number.isFinite(o.breite) && o.breite > 0 ? ` und ${fMeter(o.breite)} breit` : "";
    const wo = m.includes("innen")
      ? "an der Grenze auf deiner Seite"
      : m.includes("aussen")
        ? "an der Grenze beim Nachbarn"
        : "an der Grenze";
    return `${lang}${breit}, ${wo}. Auch Sichtschutz oder Mauer möglich.`;
  }
  // Fläche (das Gartenhaus): ein Rechteck – seine zwei Seiten
  const a = abstandMeter(o.coords[0], o.coords[1]);
  const b = abstandMeter(o.coords[1], o.coords[2]);
  const masse = `Etwa ${zahl(mass(Math.max(a, b)))} × ${zahl(mass(Math.min(a, b)))} m`;
  if (m.includes("anbau")) return `${masse}, am Haus, nicht im Kataster – Anbau oder Überdachung?`;
  return `${masse}, nicht im Kataster. Auch Carport oder Wintergarten möglich.`;
}

// Das Etikett über dem gezeigten Vorschlag auf der Karte: „Vorschlag 3“.
export const etikett = (v) => `Vorschlag ${v.rang}`;

// Die Statuszeile der Prüf-Karte (eine Zeile):
//   status("start", { gesamt: 9 })               „9 Vorschläge – zählen erst nach „Stimmt““
//   status("nummer", { nummer: 5, gesamt: 9 })   „Vorschlag 5 von 9“ (geblättert, angetippt)
//   status(art, { nummer: 2, gesamt: 9 })        „Übernommen · Vorschlag 2 von 9“ …
// mit art aus STATUS_VORNE: nach den Antworten ("stimmt", "geaendert",
// "geloescht" – Ändern, dann Löschen –, "gibt-es-nicht"), nach Rückgängig
// und Wiederholen und zu Beginn einer Ladung in Runde 2 ("runde2").
// „gesamt“ ist bei "start" die Zahl der offenen Vorschläge, sonst die Zahl
// hinter „von“ (siehe gesamtzahl). Eine unbekannte Art: „Vorschlag 5 von 9“.
export const STATUS_VORNE = {
  stimmt: "Übernommen",
  geaendert: "Geändert übernommen",
  geloescht: "Gelöscht",
  "gibt-es-nicht": "Verworfen",
  rueckgaengig: "Zurückgenommen",
  wiederholen: "Wiederhergestellt",
  runde2: "Weitere, etwas unsicherer",
};
export function status(art, zahlen) {
  const { nummer, gesamt } = zahlen || {};
  if (art === "start") {
    return gesamt === 1
      ? "1 Vorschlag – zählt erst nach „Stimmt“"
      : `${gesamt} Vorschläge – zählen erst nach „Stimmt“`;
  }
  const kern = `Vorschlag ${nummer} von ${gesamt}`;
  return Object.prototype.hasOwnProperty.call(STATUS_VORNE, art) ? `${STATUS_VORNE[art]} · ${kern}` : kern;
}

// Die Knöpfe. „Alle n übernehmen“ gibt es nur in Runde 1 und nur, wenn
// noch mindestens zwei offen sind (sonst wäre es dasselbe wie „Stimmt“);
// bei einem heißt er darum ohne Zahl „Alle übernehmen“.
export const KNOEPFE = {
  erfassen: "Automatisch erfassen",
  ergaenzen: "Automatisch ergänzen",
  // der Tooltip am Rechner zu „Automatisch ergänzen“
  ergaenzenTipp: "Sucht Bäume, Hecken und Gartenhäuser im Höhenmodell und Gebäude im Kataster – als Vorschläge zum Prüfen",
  pruefen: (n) => `Vorschläge prüfen (${n})`,
  stimmt: "Stimmt",
  aendern: "Ändern",
  gibtEsNicht: "Gibt es nicht",
  alle: (n) => (n >= 2 ? `Alle ${n} übernehmen` : "Alle übernehmen"),
  ueberspringen: "Überspringen",
  spaeter: "Später",
};

// Wie viele Meter je Seite (von West nach Ost und von Süd nach Nord, alle
// Flurstücke zusammen) ein Grundstück höchstens haben darf, damit Grünriss
// darin sucht: so viel, wie das Höhenbild fasst (hoehen.js: 1.000 Zellen zu
// 0,5 m = 500 m), weniger den Rand von 15 m auf beiden Seiten und weniger
// 1 m fürs Aufrunden – 469 m. Den letzten Meter braucht es, weil rahmenUm
// den Ausschnitt nach außen auf ganze Meter rundet und Grenzen aus dem
// Kataster fast nie auf ganzen Metern liegen: Ein Grundstück von genau
// 470 m bekäme dann einen Ausschnitt von 501 m und wäre zu groß. 469 m
// passen in jeder Lage.
const GROESSTE_SEITE_M = MAX_SEITE_ZELLEN * ZELLE_M - 2 * RAND_M - 1;

// Der erste Satz nach dem Kataster: „3 Gebäude aus dem Kataster
// übernommen.“ (bei keinem: „Keine Gebäude im Kataster gefunden.“)
const gebaeudeSatz = (n) => (n > 0 ? `${n} Gebäude aus dem Kataster übernommen.` : "Keine Gebäude im Kataster gefunden.");

// Die Hinweise der Leiste (Bauplan 5.4). Wo eine Zahl vorkommt, ist es eine
// Funktion: gebaeude = Zahl der übernommenen Gebäude, n = Zahl der
// Vorschläge.
export const LEISTE = {
  // Das Kataster wird gefragt (wie in Schritt 1).
  erfasse: "Erfasse amtliche Gebäude …",
  // Das Höhenmodell wird gefragt – im leeren Garten, nach dem Kataster …
  sucheNachKataster: (gebaeude) => `${gebaeudeSatz(gebaeude)} Suche jetzt Bäume, Hecken und Gartenhäuser …`,
  // … und bei „Automatisch ergänzen“.
  sucheErgaenzen: "Suche Bäume, Hecken und Gartenhäuser – und Gebäude im Kataster …",
  // Nach „Später“ und beim Öffnen eines Gartens mit offenen Vorschlägen.
  offen: (n) =>
    n === 1
      ? "1 Vorschlag ist noch offen – er zählt erst, wenn du ihn bestätigst."
      : `${n} Vorschläge sind noch offen – sie zählen erst, wenn du sie bestätigst.`,
  // Alles geprüft (geänderte zählen als übernommen, siehe antwortZahlen).
  allesGeprueft: (uebernommen, verworfen) =>
    `Alle Vorschläge geprüft: ${uebernommen} übernommen, ${verworfen} verworfen.`,
  // „Alle n übernehmen“, und danach ist nichts mehr offen.
  alleUebernommen: (n) =>
    n === 1
      ? "1 Vorschlag übernommen – „Rückgängig“ nimmt ihn zurück."
      : `${n} Vorschläge übernommen – „Rückgängig“ nimmt sie zurück.`,
  // Das Höhenmodell hat nichts gefunden (im leeren Garten).
  nichtsGefunden: (gebaeude) =>
    gebaeude > 0
      ? `${gebaeudeSatz(gebaeude)} Bäume, Hecken oder Gartenhäuser hat das Höhenmodell nicht gefunden.`
      : "Im Kataster und im Höhenmodell ist nichts zu finden – jetzt selbst einzeichnen.",
  // „Automatisch ergänzen“ findet nichts, was nicht schon im Plan oder
  // geprüft ist.
  nichtsNeues: "Nichts Neues gefunden – alles ist schon im Plan oder geprüft.",
  // Das Höhenmodell ist nicht erreichbar – im leeren Garten nach dem
  // Kataster. (Ohne Gebäude bleibt der Plan leer, dann steht dort wieder
  // „Automatisch erfassen“ statt „Automatisch ergänzen“.)
  hoehenNichtErreichbar: (gebaeude) =>
    gebaeude > 0
      ? `${gebaeudeSatz(gebaeude)} Das Höhenmodell ist gerade nicht erreichbar – später „Automatisch ergänzen“.`
      : `${gebaeudeSatz(0)} Das Höhenmodell ist gerade nicht erreichbar – bitte später noch einmal.`,
  // … und beim Ergänzen.
  hoehenNichtErreichbarErgaenzen: "Das Höhenmodell ist gerade nicht erreichbar – bitte später noch einmal.",
  // Das Kataster ist nicht erreichbar (wie in Schritt 1) …
  katasterNichtErreichbar: "Automatische Erfassung nicht möglich (Dienst nicht erreichbar).",
  // … und beim Ergänzen. (Ohne die Gebäude sucht Grünriss auch keine
  // Bäume: Häuser sähen sonst aus wie Bäume.)
  katasterNichtErreichbarErgaenzen: "Das Kataster ist gerade nicht erreichbar – bitte später noch einmal.",
  // Das Grundstück ist zu groß für die Höhenabfrage (die Gebäude kommen
  // trotzdem).
  zuGross: `Für so ein großes Grundstück sucht Grünriss keine Bäume und Hecken (höchstens ${zahl(GROESSTE_SEITE_M)} m je Seite).`,
};

// Die Zeile in der Flächenbilanz: „Nicht mitgezählt: 9 offene Vorschläge“.
export const bilanzZeile = (n) =>
  n === 1 ? "Nicht mitgezählt: 1 offener Vorschlag" : `Nicht mitgezählt: ${n} offene Vorschläge`;

// In der Liste „Meine Gärten“, für einen Garten ohne Objekte, in dem aber
// Vorschläge warten – statt „noch leer“: „2.146 m² · 7 Vorschläge offen ·
// geändert am …“ (siehe beschreibeGarten in main.js).
export const listenZeile = (n) => (n === 1 ? "1 Vorschlag offen" : `${n} Vorschläge offen`);

// -------------------------------------------------------------------------
// Die längsten Texte – für platzFuerLeiste im Editor
// -------------------------------------------------------------------------
// Der Editor misst die Leiste in jedem Zustand mit ihren längsten Texten
// aus (platzFuerLeiste, editor.js). Hier stehen sie bereit, erzeugt mit
// denselben Funktionen wie oben – also immer passend. Je Stelle eine Liste;
// gemessen wird jeder Text einzeln, der größte Wert gilt:
//   leiste       die Hinweise der Leiste (außerhalb der Prüf-Karte)
//   status       die Statuszeilen der Prüf-Karte
//   titel        die Titel (Bäume, Nachbarbäume, Hecken, Gartenhäuser –
//                genau und im Rückfall – und jedes Gebäude aus dem Kataster)
//   stand        die Angabe rechts neben dem Titel (jeder Monat)
//   begruendung  jede Begründung (höchstens zwei Zeilen)
//   knoepfe      die Beschriftungen der Knöpfe
//   bilanz       die Zeile in der Flächenbilanz
// Die Zahlen darin: Vorschläge und Nummern bis OFFEN_MAX (200 – mehr gibt
// es nicht), „Alle 10 übernehmen“ (mehr auch nicht), Gebäude zweistellig
// (99 – der heutige Hinweis nach dem Kataster rechnet ebenso zweistellig).
// Die Maße: eine Krone bis 19,5 m breit (erkennung.js: Kronenradius
// höchstens 10 m), eine Hecke bis 1.875,5 m lang und 3,5 m breit, ein
// Gartenhaus 10,5 × 3,5 m (höchstens 40 m²).
// Die Hecke: Für ihre Länge kennt die Erkennung keine Obergrenze – sie
// folgt der Grundstücksgrenze auch über Eck, notfalls rundherum. Einmal um
// das größte Grundstück, in dem Grünriss sucht (469 m × 469 m, siehe
// GROESSTE_SEITE_M), sind es 4 × 469 m; als Text am längsten ist knapp
// darunter 4 × 469 m − 0,5 m = 1.875,5 m: vier Stellen vor dem Komma und
// eine danach. Länger wird der Text bei keiner Hecke unter 10 km. (Breiter
// als 3,5 m findet die Erkennung keine Hecke.)
function baueLaengsteTexte() {
  const N = OFFEN_MAX;
  const GEBAEUDE = 99;
  // Beispiel-Vorschläge mit den größten Maßen – irgendwo in NRW.
  const punkt = (x, y) => utmNachLngLat([400000 + x, 5750000 + y]);
  const herkunft = { quelle: "hoehenmodell", stand: "2024-06-29" };
  const baum = (merkmale) => ({ quelle: "hoehenmodell", merkmale, objekt: { typ: "baum", art: "kreis", center: punkt(0, 0), radius: 9.75, hoehe: 37.5, herkunft } });
  const heckeLaenge = 4 * GROESSTE_SEITE_M - 0.5;
  const hecke = (merkmale) => ({ quelle: "hoehenmodell", merkmale, objekt: { typ: "hecke", art: "linie", coords: [punkt(0, 0), punkt(heckeLaenge, 0)], hoehe: 6.5, breite: STANDARD.heckeMaxBreite, herkunft } });
  const ecken = [punkt(0, 0), punkt(10.5, 0), punkt(10.5, 3.5), punkt(0, 3.5)];
  const haeuschen = (merkmale) => ({ quelle: "hoehenmodell", merkmale, objekt: { typ: "gartenhaus", art: "flaeche", coords: [...ecken, ecken[0]], hoehe: 4.5, herkunft } });
  const mitHoehe = (typ, hoehe) => ({ quelle: "hoehenmodell", merkmale: [], objekt: { typ, hoehe } });

  const titelListe = [];
  // Wie hoch ein Fund sein kann – die Grenzen der Erkennung (erkennung.js,
  // STANDARD): Bäume ab 3 m (auch Nachbarbäume – ihr Titel ist länger:
  // „Nachbarbaum, etwa 37,5 m hoch“), Hecken 1 bis 6,5 m, Gartenhäuser 1,8
  // bis 5 m.
  const S = STANDARD;
  const spannen = [
    ["baum", S.baumMinHoehe, Infinity, [37.5, 9.5]],
    ["nachbarbaum", S.baumMinHoehe, Infinity, [37.5, 9.5]],
    ["hecke", S.heckeMinHoehe, S.heckeMaxHoehe, [6.5, 2.9]],
    ["gartenhaus", S.hausMinHoehe, S.hausMaxHoehe, [4.5, 2.9]],
  ];
  for (const [typ, von, bis, genaue] of spannen) {
    // genau: die Höhen mit den meisten Stellen
    for (const h of genaue) titelListe.push(titel(mitHoehe(typ, h), "fein"));
    // Rückfall: jede grobe Klasse, in die ein solcher Fund fallen kann
    for (const s of GROBE_STUFEN.filter((s) => s.oben > von && s.unten <= bis)) {
      titelListe.push(titel(mitHoehe(typ, s.mitte), "grob"));
    }
  }
  // Kataster: jeder Typ, den ein Gebäude bekommen kann (alle „bebaut“)
  for (const typ of Object.keys(TYPEN).filter((t) => TYPEN[t].gruppe === "bebaut")) {
    titelListe.push(titel({ quelle: "kataster", objekt: { typ } }));
  }
  // (Doppelte – etwa die Hecke „an der Grenze“ mit und ohne Merkmal – nur
  // einmal.)
  const einmal = (texte) => [...new Set(texte)];

  return {
    leiste: einmal([
      LEISTE.erfasse,
      LEISTE.sucheNachKataster(GEBAEUDE),
      LEISTE.sucheNachKataster(0),
      LEISTE.sucheErgaenzen,
      LEISTE.offen(N),
      LEISTE.offen(1),
      LEISTE.allesGeprueft(N, N),
      LEISTE.alleUebernommen(LADUNG_MAX),
      LEISTE.nichtsGefunden(GEBAEUDE),
      LEISTE.nichtsGefunden(0),
      LEISTE.nichtsNeues,
      LEISTE.hoehenNichtErreichbar(GEBAEUDE),
      LEISTE.hoehenNichtErreichbar(0),
      LEISTE.hoehenNichtErreichbarErgaenzen,
      LEISTE.katasterNichtErreichbar,
      LEISTE.katasterNichtErreichbarErgaenzen,
      LEISTE.zuGross,
    ]),
    status: einmal([
      status("start", { gesamt: N }),
      status("start", { gesamt: 1 }),
      status("nummer", { nummer: N, gesamt: N }),
      ...Object.keys(STATUS_VORNE).map((art) => status(art, { nummer: N, gesamt: N })),
    ]),
    titel: einmal(titelListe),
    stand: MONATE.map((_, i) => `Stand ${standKurz(`2024-${String(i + 1).padStart(2, "0")}-15`)}`),
    begruendung: einmal([
      // jedes Merkmal für sich – und der Nachbarbaum auf der Grenze (er hat
      // einen eigenen Text)
      ...[[], ...BAUM_FOLGE.map((w) => [w]), ["nachbar", "an-grenze"]].map((m) => begruendung(baum(m))),
      ...[[], ...SEITEN.map((w) => [w])].map((m) => begruendung(hecke(m))),
      begruendung(haeuschen([])),
      begruendung(haeuschen(["anbau"])),
      begruendung({ quelle: "kataster", merkmale: [], objekt: { typ: "garage", art: "flaeche", coords: [...ecken, ecken[0]] } }),
    ]),
    knoepfe: [
      KNOEPFE.erfassen,
      KNOEPFE.ergaenzen,
      KNOEPFE.pruefen(N),
      KNOEPFE.stimmt,
      KNOEPFE.aendern,
      KNOEPFE.gibtEsNicht,
      KNOEPFE.alle(LADUNG_MAX),
      KNOEPFE.ueberspringen,
      KNOEPFE.spaeter,
    ],
    bilanz: [bilanzZeile(N), bilanzZeile(1)],
  };
}
export const LAENGSTE_TEXTE = baueLaengsteTexte();
