// =========================================================================
// Grünriss – Meine Gärten (Speichern und Wiederfinden)
// -------------------------------------------------------------------------
// Ein „Garten“ ist alles, was zu einem Plan gehört: sein Name, die gewählten
// Flurstücke (mit Umriss), die eingezeichneten Objekte und – sobald einmal
// automatisch gesucht wurde – die Vorschläge, die noch zu prüfen sind. Jeder
// Garten liegt als eigener Eintrag im Speicher des Browsers (localStorage):
//
//   gruenriss:garten:<id>   der Garten selbst (Aufbau siehe unten)
//
// Aufbau eines Gartens (FORMAT_VERSION 6):
//   {
//     format: "gruenriss-garten", version: 6,
//     id, name, geaendert (Zeitstempel in Millisekunden),
//     flurstuecke: [{ id, info, lage, amtlicheFlaeche, ring25832 }],
//     objekte: [ … so, wie der Editor sie anlegt … ],
//     vorschlaege: { … }  (nur, wenn schon einmal gesucht wurde; siehe unten)
//     flaechenvorschlaege: { … }  (Rasen und Wege aus dem Luftbild – nur,
//                         wenn dort schon einmal gesucht wurde; siehe unten)
//   }
//
// Ein Objekt hat einen Typ (siehe typen.js), eine Art und – je nach Art –
// seine Form:
//   Fläche  { art: "flaeche", coords: Ring }  (der Rest-Rasen: multi statt coords)
//   Baum    { art: "kreis", center: Punkt, radius: Meter }  (auch der
//           Nachbarbaum, typ: "nachbarbaum" – ein Baum beim Nachbarn,
//           dessen Krone hereinragt)
//   Linie   { art: "linie", coords: Punktfolge }  (Zaun, Hecke; offen)
// Dazu kann es einen Namen tragen (name, z. B. „Kräuterbeet“), eine Höhe in
// Metern (hoehe: beim Baum die höchste Stelle der Krone, bei der Hecke ihre
// typische Höhe, beim Gartenhaus das Dach), als Linie eine Breite in Metern
// (breite: wie breit die Hecke ist – nicht zu verwechseln mit der
// Strichbreite in typen.js, die in Bildpunkten zählt) und – wenn es nicht
// von Hand gezeichnet, sondern übernommen wurde – seine Herkunft:
//   herkunft: { quelle: "kataster", stand: "2024-10-15",
//               kennung: "DENW…", art: "Gebäude zum Parken" }
//   herkunft: { quelle: "hoehenmodell", stand: "2024-06-29", genau: "grob" }
//   herkunft: { quelle: "luftbild", stand: "2026-03-05" }
// (quelle = woher es stammt, stand = Datum der Daten dort – beim Luftbild
// das Flugdatum –, kennung = die Nummer des Objekts dort, art = wie es dort
// heißt; genau: "grob" heißt, das Höhenmodell lieferte nur grobe
// Höhenklassen wie „5 bis 10 m“ – die Höhe ist dann die Mitte der Klasse.
// Nur quelle ist Pflicht.)
// Quellen sind das Kataster, das Höhenmodell und das Luftbild des Landes.
//
// Vorschläge (seit Version 5): Was die automatische Bestandsaufnahme im
// Höhenmodell findet (Bäume, Hecken, Gartenhäuser) – beim „Automatisch
// ergänzen“ auch Gebäude aus dem Kataster, die im Plan noch fehlen –, kommt
// nicht gleich in den Plan. Es wartet als Vorschlag, bis es geprüft ist
// („Stimmt“, „Ändern“, „Gibt es nicht“). Vorschläge sind keine Objekte:
// Flächenbilanz, Rest-Rasen und Etiketten bekommen sie gar nicht zu sehen.
//   vorschlaege: {
//     stand: "2024-06-29",        Datum der Daten, in denen gesucht wurde
//     genau: "fein" oder "grob",  wie genau die Höhen dabei waren
//     gesamt: 9,                  wie viele Vorschläge die letzte Suche
//                                 brachte (freiwillig, siehe unten)
//     offen: [{ id, rang, quelle, sicherheit, merkmale, objekt, ort }],
//     erledigt: [{ typ, ort, antwort, stand }]
//   }
//   gesamt    die Zahl hinter „von“ in „Vorschlag 4 von 9“ – sie bleibt
//             während der Prüfung gleich, auch wenn der Vorschlag mit der
//             höchsten Nummer schon beantwortet ist (eine ganze Zahl von 1
//             bis 200; fehlt sie, gilt die höchste offene Nummer)
//   offen     noch zu prüfen. rang ist die Nummer auf der Karte (1 = der
//             sicherste), quelle sagt, woher der Vorschlag stammt (fehlt
//             sie, gilt die Herkunft seines Objekts), sicherheit ist eine
//             Zahl von 0 bis 1, merkmale sind Kennwörter aus
//             VORSCHLAG_MERKMALE, objekt ist genau das Objekt, das „Stimmt“
//             in den Plan legt (eine Kennung bekommt es erst dabei, einen
//             Namen hat es nicht), ort ein Punkt [Länge, Breite] – etwa die
//             Kreismitte (freiwillig).
//   erledigt  schon beantwortet: Typ (ein Typ aus typen.js, auch
//             „nachbarbaum“), Ort (ein Punkt [Länge, Breite]), Antwort
//             („stimmt“, „geaendert“ oder „gibt-es-nicht“) und Stand. Daran
//             erkennt eine neue Suche, was nicht wiederkommen soll.
// Mehr als diese Angaben merkt sich ein Vorschlag nicht: Was sonst an ihm
// hängt (etwa „seite“ bei einer Hecke – dafür gibt es die Merkmale „innen“,
// „grenze“ und „aussen“), fehlt nach dem Neuladen und in der Datei. Texte
// und Antworten dürfen sich darum nur auf diese Angaben stützen.
// Fehlt das Feld, hat in dem Garten noch keine Suche etwas vorgeschlagen
// (eine Suche ohne Fund speichert es nicht, siehe vorschlaegeEintragen in
// editor.js) – so auch bei allen Gärten bis Version 4.
//
// Vorschläge für Rasen und Wege (seit Version 6, Fahrplan-Schritt 4): Was
// die Suche im aktuellen Luftbild des Landes findet – Rasen, Terrassen,
// Wege, Stellplätze und Pools („Teil B“, siehe flaechenvorschlaege.js) –,
// wartet ebenso als Vorschlag. Es steht in einem eigenen Feld, aufgebaut
// wie „vorschlaege“:
//   flaechenvorschlaege: {
//     stand: "2026-03-05",        das FLUGDATUM des Luftbilds (nie das
//                                 Datum der Höhen; fehlt es, fehlt stand)
//     offen: [{ id, rang, quelle: "luftbild", sicherheit, merkmale, objekt, ort }],
//     erledigt: [{ typ, ort, antwort, stand }]
//   }
// (gesamt ist wie oben erlaubt.) Ein offener Vorschlag muss hier aus dem
// Luftbild stammen und eine Fläche eines dieser Typen sein: Rasen,
// Terrasse, Weg, Stellplatz oder Pool – nur solche zeigt die Prüfung von
// Teil B (sonst stünde ein Vorschlag da, den sie nicht zeigen könnte).
// Ein eigenes Feld, weil „Automatisch ergänzen“ die offenen Vorschläge der
// Bäume, Hecken und Gartenhäuser ersetzt – die für Rasen und Wege bleiben
// davon unberührt (Bauplan von Schritt 4, Festlegung C).
// Fehlt das Feld, wurde in dem Garten noch nicht im Luftbild gesucht – so
// auch bei allen Gärten bis Version 5.
//
// Dieselbe Form hat auch die Datei, die „Als Datei sichern“ erzeugt.
//
// Ältere Pläne (Version 1) lagen als nackte Objektliste unter
// „gruenriss:plan:<Flurstückskennzeichen>“ – ohne Namen und ohne Umriss. Sie
// werden beim Start einmalig übernommen (uebernehmeAltePlaene); das Original
// wandert dabei ins Archiv („gruenriss:archiv:…“) und wird nicht gelöscht.
//
// Diese Datei kennt weder Karte noch Oberfläche – nur Daten. Alles, was aus
// dem Speicher oder aus einer Datei kommt, wird geprüft, bevor es benutzt
// wird: Ein beschädigter Eintrag darf die App nicht blockieren.
// =========================================================================

// Welche Objekt-Typen es gibt (für die erledigten Vorschläge, siehe oben).
import { istBekannterTyp } from "./typen.js";

export const FORMAT_NAME = "gruenriss-garten";
// Die Versionen des Formats:
//   2  Gärten mit Flächen und Bäumen
//   3  dazu Linien (Zaun, Hecke) und Namen an den Objekten
//   4  dazu die Typen Garage und Überdachung und die Herkunft der Objekte
//      (Gebäude aus dem Kataster)
//   5  dazu die Vorschläge im Garten (vorschlaege), die Breite einer Hecke,
//      in der Herkunft die Angabe „genau“ (Bäume, Hecken und Gartenhäuser
//      aus dem Höhenmodell) und der Typ Nachbarbaum (eine Fassung mit
//      Version 4 kennt ihn nicht: Sie zeigte ihn grau und zählte ihn als
//      eigenen Baum – einen Garten mit Version 5 lehnt sie aber ohnehin ab)
//   6  dazu die Vorschläge für Rasen und Wege aus dem Luftbild
//      (flaechenvorschlaege) und ihre Merkmale (siehe VORSCHLAG_MERKMALE) –
//      Fahrplan-Schritt 4
// Gelesen wird jede Version bis zur aktuellen; gespeichert wird immer die
// aktuelle. Wozu die neue Nummer? Eine ältere Fassung von Grünriss – etwa in
// einem Browserfenster, das seit dem letzten Update offen ist – kennt keine
// Linien: Sie ließe sie beim Lesen weg und hätte sie beim nächsten Speichern
// verloren. (Ebenso kennt eine Fassung vor Version 4 keine Garage: Sie
// zeigte sie unter ihrem Kürzel und zählte sie in der Flächenbilanz falsch.
// Eine Fassung mit Version 4 ließe die Vorschläge und die Angabe „genau“
// still fallen – sie übernimmt nur die Felder, die sie kennt. Und eine
// Fassung mit Version 5 ließe die Vorschläge für Rasen und Wege fallen –
// samt den Antworten darauf: Verworfenes käme bei der nächsten Suche wieder.)
// Einen Garten mit höherer Nummer lehnt sie dagegen beim Lesen ab
// und lässt ihn unverändert. Das schützt aber nur beim Öffnen: Hat ein altes
// Fenster den Garten schon im Editor, speichert es bei seiner nächsten
// Änderung die eigene Kopie und überschreibt den neueren Stand – so wie sich
// zwei offene Fenster auch sonst gegenseitig überschreiben (speichereGarten
// liest vor dem Schreiben nicht nach).
export const FORMAT_VERSION = 6;

const PRAEFIX = "gruenriss:garten:";
const PRAEFIX_ALT = "gruenriss:plan:"; // Pläne der ersten Version
const PRAEFIX_ARCHIV = "gruenriss:archiv:";

// Radius, mit dem sehr alte Bäume (damals nur ein Punkt) übernommen werden.
const BAUM_RADIUS_ALT = 3;

// Obergrenzen für Werte aus dem Speicher oder aus einer Datei. Was darüber
// liegt, ist ein Fehler in den Daten und wird nicht übernommen.
const RADIUS_MAX = 500; // Meter – größer ist kein Baum und kein Garten
const KENNZEICHEN_MAX = 100; // Zeichen – ein Flurstückskennzeichen hat 20
const NAME_MAX = 80; // Zeichen – so lang darf der Name eines Gartens sein
const OBJEKTNAME_MAX = 40; // Zeichen – so lang darf der Name eines Objekts sein
// Zeichen – Kennung und Bezeichnung der Herkunft, Kennung eines Vorschlags
const HERKUNFT_TEXT_MAX = 80;

// Woher ein übernommenes Objekt (oder ein Vorschlag) stammen kann – siehe
// „herkunft“ oben. Aus dem Kataster kommen Gebäude, aus dem Höhenmodell
// Bäume, Hecken und Gartenhäuser, aus dem Luftbild Rasen, Terrassen, Wege,
// Stellplätze und Pools (Fahrplan-Schritt 4: die Vorschläge für Rasen und
// Wege und der Zauberstab).
const QUELLEN = ["kataster", "hoehenmodell", "luftbild"];
// Die Typen, die Rasen und Wege aus dem Luftbild vorschlagen (Teil B, siehe
// TYPEN_B in flaechenvorschlaege.js – dort mit ihren Familien). Nur einen
// solchen offenen Vorschlag kann die Prüfung von Teil B zeigen.
const TYPEN_LUFTBILD = ["rasen", "terrasse", "weg", "stellplatz", "pool"];
// Höhe eines Objekts in Metern: mehr ist kein Baum und kein Haus im Garten.
const HOEHE_MAX = 100;
// Breite einer Hecke in Metern: breiter ist keine Hecke mehr.
const BREITE_MAX = 20;

// Woran die Erkennung einen Vorschlag festmacht – feste Kennwörter (die
// Worte dazu, die die Prüf-Karte zeigt, stehen in vorschlaege.js und – für
// Rasen und Wege – in flaechenvorschlaege.js). Was nicht in dieser Liste
// steht, fällt beim Lesen weg.
export const VORSCHLAG_MERKMALE = [
  // beim Baum
  "nachbar", // die höchste Stelle der Krone liegt jenseits der Grenze
  "an-grenze", // … höchstens 1 m von der Grenze (auch beim Stellplatz, siehe unten)
  "am-haus", // er steht dicht am Haus (auch bei der Terrasse, siehe unten)
  "laenglich", // länglich – vielleicht mehrere Bäume
  "flach", // oben flach – vielleicht ein Dach
  "eckig", // eckig – vielleicht ein Gebäude
  // bei der Hecke: wo sie verläuft
  "innen", // im Garten
  "grenze", // auf der Grundstücksgrenze
  "aussen", // beim Nachbarn
  // beim Gartenhaus
  "anbau", // es steht am Gebäude
  // bei Rasen und Wegen aus dem Luftbild (seit Version 6 – MERKMALE_B in
  // flaechenvorschlaege.js; dazu „am-haus“ bei der Terrasse und
  // „an-grenze“ beim Stellplatz, siehe oben)
  "winterbild", // kein Sommerbild (oder Flugdatum unbekannt) – Rasen einzeln prüfen
  "ohne-infrarot", // ohne Infrarotbild gerechnet – Rasen einzeln prüfen
  "gemischt", // die Fläche reicht über Luftbilder aus zwei Flügen
  "schatten", // zu einem guten Teil im Schatten
  "kies", // hell und körnig wie Kies
  "unter-baum", // ein Teil liegt unter Baumkronen (dort angenommen)
  "geteilt", // Teil einer größeren Fläche (höchstens 24 Ecken je Fläche)
];
// Wie genau die Höhen bei der Suche waren: „fein“ (die echten Höhen) oder
// „grob“ (im Rückfall nur Höhenklassen wie „5 bis 10 m“).
const GENAUIGKEITEN = ["fein", "grob"];
// Die Antworten der Prüfung, die sich ein Garten merkt („Ändern“ zählt als
// „geaendert“, „Gibt es nicht“ als „gibt-es-nicht“).
const ANTWORTEN = ["stimmt", "geaendert", "gibt-es-nicht"];
// So viele Vorschläge hält ein Garten höchstens bereit (offen) bzw. merkt
// er sich als beantwortet (erledigt). Eine Suche bringt etwa 30 – was
// darüber liegt, ist ein Fehler in den Daten.
const OFFEN_MAX = 200;
const ERLEDIGT_MAX = 1000;
// Sicherheit eines Vorschlags, wenn keine brauchbare angegeben ist.
const SICHERHEIT_UNBEKANNT = 0.5;

// -------------------------------------------------------------------------
// Zugriff auf den Speicher des Browsers. Er kann fehlen oder voll sein
// (z. B. im privaten Modus) – darum fängt jede Funktion Fehler ab.
// -------------------------------------------------------------------------
function lies(schluessel) {
  try {
    return localStorage.getItem(schluessel);
  } catch {
    return null;
  }
}

// Rückgabe: true, wenn das Schreiben geklappt hat.
function schreibe(schluessel, wert) {
  try {
    localStorage.setItem(schluessel, wert);
    return true;
  } catch (fehler) {
    console.warn("Speichern fehlgeschlagen:", fehler);
    return false;
  }
}

function entferne(schluessel) {
  try {
    localStorage.removeItem(schluessel);
  } catch {
    // nichts zu tun
  }
}

function alleSchluessel() {
  try {
    return Object.keys(localStorage);
  } catch {
    return [];
  }
}

// Neue, eindeutige Kennung (für Gärten „g-…“, für Objekte ohne Vorsatz).
const zufall = () =>
  Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);

// -------------------------------------------------------------------------
// Prüfen und Bereinigen
// -------------------------------------------------------------------------
const istZahl = (x) => typeof x === "number" && Number.isFinite(x);

// Ein Punkt auf der Karte: [Länge, Breite] in Grad. Werte außerhalb des
// Gradnetzes würden die Karte beim Zeichnen zum Abbruch bringen.
const istPunkt = (p) =>
  Array.isArray(p) &&
  p.length >= 2 &&
  istZahl(p[0]) &&
  istZahl(p[1]) &&
  Math.abs(p[0]) <= 180 &&
  Math.abs(p[1]) <= 90;

// Ein Ring ist eine geschlossene Punktfolge: mindestens 3 Ecken + Schlusspunkt.
// Rückgabe: der Ring als saubere Liste von [Länge, Breite] (ein fehlender
// Schlusspunkt wird ergänzt) – oder null, wenn er nicht zu gebrauchen ist.
function bereinigeRing(r) {
  if (!Array.isArray(r) || r.length < 3 || !r.every(istPunkt)) return null;
  const ring = r.map((p) => [p[0], p[1]]);
  const erster = ring[0];
  const letzter = ring[ring.length - 1];
  if (erster[0] !== letzter[0] || erster[1] !== letzter[1]) {
    ring.push([erster[0], erster[1]]);
  }
  // Eine Fläche braucht mindestens drei VERSCHIEDENE Ecken. (Lauter gleiche
  // Punkte ergäben ein Objekt ohne Fläche, das sich im Editor nicht einmal
  // antippen – also auch nicht löschen – ließe.)
  const verschiedene = new Set(ring.map((p) => p[0] + "," + p[1]));
  return ring.length >= 4 && verschiedene.size >= 3 ? ring : null;
}

// Eine Linie (Zaun, Hecke) ist eine offene Punktfolge: mindestens zwei
// VERSCHIEDENE Punkte. Rückgabe: die Linie als saubere Liste von [Länge,
// Breite] – oder null, wenn sie nicht zu gebrauchen ist.
function bereinigeLinie(l) {
  if (!Array.isArray(l) || l.length < 2 || !l.every(istPunkt)) return null;
  const linie = l.map((p) => [p[0], p[1]]);
  const verschiedene = new Set(linie.map((p) => p[0] + "," + p[1]));
  return verschiedene.size >= 2 ? linie : null;
}

// Der Name eines Objekts ist freiwillig. Ist er kein Text oder leer, fällt er
// weg; ein zu langer wird gekürzt.
function mitSauberemNamen(o) {
  if (!o) return o;
  const { name, ...ohneName } = o;
  if (typeof name !== "string" || !name.trim()) return ohneName;
  return { ...ohneName, name: name.trim().slice(0, OBJEKTNAME_MAX) };
}

// Die Herkunft eines Objekts ist freiwillig. Sie gilt nur mit bekannter
// Quelle; fehlerhafte Einzelangaben (ein Datum, das keins ist, ein viel zu
// langer Text) fallen weg, der Rest bleibt.
const istDatum = (t) => typeof t === "string" && /^\d{4}-\d{2}-\d{2}$/.test(t);
const istKurzerText = (t) =>
  typeof t === "string" && t.trim() !== "" && t.length <= HERKUNFT_TEXT_MAX;
// Die Höhe ist freiwillig; gilt nur als Zahl über 0 bis HOEHE_MAX.
function mitSaubererHoehe(o) {
  if (!o || !("hoehe" in o)) return o;
  const { hoehe, ...ohne } = o;
  return istZahl(hoehe) && hoehe > 0 && hoehe <= HOEHE_MAX ? { ...ohne, hoehe } : ohne;
}

// Die Breite (in Metern) ist freiwillig und gilt nur an einer Linie – wie
// breit die Hecke ist; wird sie zum Zaun umgestellt, bleibt sie. Gültig ist
// eine Zahl über 0 bis BREITE_MAX. An einer Fläche oder einem Baum hat eine
// Breite keine Bedeutung und fällt weg.
function mitSaubererBreite(o) {
  if (!o || !("breite" in o)) return o;
  const { breite, ...ohne } = o;
  const gut =
    o.art === "linie" && istZahl(breite) && breite > 0 && breite <= BREITE_MAX;
  return gut ? { ...ohne, breite } : ohne;
}

function mitSaubererHerkunft(o) {
  if (!o) return o;
  const { herkunft, ...ohne } = o;
  if (!herkunft || typeof herkunft !== "object" || !QUELLEN.includes(herkunft.quelle)) {
    return ohne;
  }
  const sauber = { quelle: herkunft.quelle };
  if (istDatum(herkunft.stand)) sauber.stand = herkunft.stand;
  if (istKurzerText(herkunft.kennung)) sauber.kennung = herkunft.kennung.trim();
  if (istKurzerText(herkunft.art)) sauber.art = herkunft.art.trim();
  // „grob“: Das Höhenmodell lieferte nur grobe Höhenklassen (Rückfall).
  // Fein ist der Normalfall und wird nicht eigens vermerkt.
  if (herkunft.genau === "grob") sauber.genau = "grob";
  return { ...ohne, herkunft: sauber };
}

// Umriss eines Flurstücks in Metern (EPSG:25832). Zur Sicherheit nur Werte
// annehmen, die in und um NRW vorkommen können – alles andere ist ein Fehler
// in der Datei, und der Umriss wird dann beim Öffnen neu vom Kataster geholt.
// Dasselbe gilt für einen offenen Umriss (Schlusspunkt fehlt): Fläche und
// Seitenlängen würden aus ihm falsch gerechnet.
const istPunkt25832 = (p) =>
  Array.isArray(p) &&
  p.length >= 2 &&
  istZahl(p[0]) &&
  istZahl(p[1]) &&
  p[0] > 200000 &&
  p[0] < 700000 &&
  p[1] > 5400000 &&
  p[1] < 5900000;
const istRing25832 = (r) =>
  Array.isArray(r) &&
  r.length >= 4 &&
  r.every(istPunkt25832) &&
  r[0][0] === r[r.length - 1][0] &&
  r[0][1] === r[r.length - 1][1];

// Ein einzelnes Objekt prüfen. Rückgabe: das (ggf. umgewandelte) Objekt
// oder null, wenn es nicht zu gebrauchen ist.
function bereinigeObjekt(o) {
  return mitSaubererBreite(
    mitSaubererHoehe(mitSaubererHerkunft(mitSauberemNamen(bereinigeForm(o)))),
  );
}

// Typ, Kennung und Form eines Objekts prüfen (Name, Herkunft, Höhe und
// Breite prüfen mitSauberemNamen, mitSaubererHerkunft, mitSaubererHoehe und
// mitSaubererBreite).
function bereinigeForm(o) {
  if (!o || typeof o !== "object" || typeof o.typ !== "string") return null;
  const id = typeof o.id === "string" && o.id ? o.id : zufall();

  // Sehr alte Bäume (als Punkt gespeichert) in Kreise umwandeln.
  if (o.art === "punkt" && istPunkt(o.coords)) {
    return {
      id,
      typ: o.typ,
      art: "kreis",
      center: [o.coords[0], o.coords[1]],
      radius: BAUM_RADIUS_ALT,
    };
  }
  if (o.art === "kreis") {
    const gut =
      istPunkt(o.center) &&
      istZahl(o.radius) &&
      o.radius > 0 &&
      o.radius <= RADIUS_MAX;
    return gut ? { ...o, id, center: [o.center[0], o.center[1]] } : null;
  }
  if (o.art === "flaeche") {
    if (o.multi) {
      // Zusammengesetzte Fläche: Liste von Vielecken, jedes eine Liste von Ringen.
      if (!Array.isArray(o.multi) || o.multi.length === 0) return null;
      const multi = [];
      for (const vieleck of o.multi) {
        if (!Array.isArray(vieleck) || vieleck.length === 0) return null;
        const ringe = vieleck.map(bereinigeRing);
        if (ringe.includes(null)) return null;
        multi.push(ringe);
      }
      return { ...o, id, multi };
    }
    const coords = bereinigeRing(o.coords);
    return coords ? { ...o, id, coords } : null;
  }
  if (o.art === "linie") {
    const coords = bereinigeLinie(o.coords);
    return coords ? { ...o, id, coords } : null;
  }
  return null; // unbekannte Art
}

// Eine Objektliste prüfen. Rückgabe: { objekte, verworfen } – „verworfen“
// zählt, was nicht lesbar war (damit die Oberfläche es melden kann).
export function pruefeObjekte(liste) {
  if (!Array.isArray(liste)) {
    return { objekte: [], verworfen: liste == null ? 0 : 1 };
  }
  const objekte = [];
  const kennungen = new Set();
  let verworfen = 0;
  liste.forEach((o) => {
    const gut = bereinigeObjekt(o);
    if (!gut) {
      verworfen++;
      return;
    }
    // Jede Kennung darf nur einmal vorkommen („Löschen“ träfe sonst mehrere).
    if (kennungen.has(gut.id)) gut.id = zufall();
    kennungen.add(gut.id);
    objekte.push(gut);
  });
  return { objekte, verworfen };
}

// -------------------------------------------------------------------------
// Vorschläge prüfen (Aufbau siehe oben, „Vorschläge“). Ein unlesbarer
// Vorschlag fällt still weg: Er ist nicht von Hand gezeichnet, und gesucht
// werden kann jederzeit neu. Darum wird er auch nicht gemeldet – „verworfen“
// zählt weiterhin nur Objekte.
// -------------------------------------------------------------------------

// Ein offener Vorschlag. Rückgabe: der saubere Vorschlag oder null.
// Er behält genau die Angaben, die oben unter „Vorschläge“ stehen (id, rang,
// quelle, sicherheit, merkmale, objekt und ort); alles andere fällt weg.
function bereinigeVorschlag(v) {
  if (!v || typeof v !== "object") return null;
  // Kennung (ein kurzer Text) und Rang (die Nummer auf der Karte: eine ganze
  // Zahl ab 1) braucht er …
  if (!istKurzerText(v.id)) return null;
  if (!Number.isInteger(v.rang) || v.rang < 1) return null;
  // … und ein Objekt, das sich so prüfen lässt wie jedes andere.
  const gut = bereinigeObjekt(v.objekt);
  if (!gut) return null;
  // Strenger als bei Objekten des Plans: Ein Vorschlag muss sich zeigen und
  // prüfen lassen (siehe istBrauchbaresObjekt in vorschlaege.js) – ein
  // bekannter Typ und eine einfache Form (Kreis, Linie oder Fläche mit
  // Ecken), keine zusammengesetzte Fläche wie der Rest-Rasen. Sonst stünde
  // „Vorschläge prüfen (1)“ da, aber die Prüf-Karte fände nichts, was sie
  // zeigen könnte – ein Knopf ohne Wirkung (Fund der Prüfung von Schritt 2;
  // so etwas kommt etwa aus einer von Hand geänderten Datei).
  if (!istBekannterTyp(gut.typ) || gut.multi || (gut.art !== "kreis" && !Array.isArray(gut.coords))) return null;
  // Eine Kennung bekommt das Objekt erst mit „Stimmt“ (bereinigeObjekt hat
  // ihm eine gegeben), und einen Namen hat ein Vorschlag nicht.
  const { id, name, ...objekt } = gut;

  // Woher der Vorschlag stammt: Fehlt die Quelle am Vorschlag oder ist sie
  // unbekannt, gilt die Herkunft seines Objekts (bereinigeObjekt hat sie
  // schon geprüft) – ein Baum aus dem Höhenmodell trägt sie dort ohnehin.
  // Nur wenn beides fehlt, ist der Vorschlag nicht zu gebrauchen.
  const quelle = QUELLEN.includes(v.quelle)
    ? v.quelle
    : objekt.herkunft && objekt.herkunft.quelle;
  if (!quelle) return null;

  const sicher = istZahl(v.sicherheit) && v.sicherheit >= 0 && v.sicherheit <= 1;
  // Merkmale: nur bekannte, jedes einmal, in ihrer Reihenfolge.
  const merkmale = Array.isArray(v.merkmale)
    ? [...new Set(v.merkmale)].filter((m) => VORSCHLAG_MERKMALE.includes(m))
    : [];
  const sauber = {
    id: v.id,
    rang: v.rang,
    quelle,
    sicherheit: sicher ? v.sicherheit : SICHERHEIT_UNBEKANNT,
    merkmale,
    objekt,
  };
  // Der Ort ist freiwillig: ein Punkt [Länge, Breite] (ohne Zusätze). Ist
  // er keiner, fällt er weg – der Vorschlag bleibt.
  if (istPunkt(v.ort)) sauber.ort = [v.ort[0], v.ort[1]];
  return sauber;
}

// Ein beantworteter Vorschlag. Rückgabe: der saubere Eintrag oder null.
// Typ (ein bekannter), Ort (ein Punkt) und Antwort braucht er. Ein Stand,
// der kein Datum ist, fällt weg – der Eintrag bleibt.
function bereinigeErledigt(e) {
  if (!e || typeof e !== "object") return null;
  if (!istBekannterTyp(e.typ) || !istPunkt(e.ort)) return null;
  if (!ANTWORTEN.includes(e.antwort)) return null;
  const sauber = { typ: e.typ, ort: [e.ort[0], e.ort[1]], antwort: e.antwort };
  if (istDatum(e.stand)) sauber.stand = e.stand;
  return sauber;
}

// Die Vorschläge eines Gartens prüfen. Rückgabe: die sauberen Vorschläge,
// immer mit den Listen „offen“ und „erledigt“ (vielleicht leer) – oder null,
// wenn das Feld fehlt oder gar kein Objekt ist. Dann hat noch keine Suche
// etwas vorgeschlagen, und das Feld bleibt am Garten weg.
export function bereinigeVorschlaege(v) {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const sauber = {};
  // Stand und Genauigkeit der Suche: Was kein Datum bzw. weder „fein“ noch
  // „grob“ ist, fällt weg.
  if (istDatum(v.stand)) sauber.stand = v.stand;
  if (GENAUIGKEITEN.includes(v.genau)) sauber.genau = v.genau;
  // Wie viele Vorschläge die letzte Suche brachte (siehe oben, „gesamt“):
  // eine ganze Zahl von 1 bis OFFEN_MAX – sonst fällt sie weg.
  if (Number.isInteger(v.gesamt) && v.gesamt >= 1 && v.gesamt <= OFFEN_MAX) sauber.gesamt = v.gesamt;

  // Offen: Jede Kennung zählt nur einmal (eine Antwort träfe sonst mehrere
  // Vorschläge). Höchstens OFFEN_MAX – die vorderen, denn die Liste beginnt
  // mit den sichersten.
  const offen = [];
  const kennungen = new Set();
  (Array.isArray(v.offen) ? v.offen : []).forEach((roh) => {
    const vorschlag = bereinigeVorschlag(roh);
    if (!vorschlag || kennungen.has(vorschlag.id)) return;
    kennungen.add(vorschlag.id);
    offen.push(vorschlag);
  });
  sauber.offen = offen.slice(0, OFFEN_MAX);

  // Erledigt: höchstens ERLEDIGT_MAX – die hinteren, denn neue Antworten
  // kommen ans Ende der Liste (so bleiben die neuesten).
  sauber.erledigt = (Array.isArray(v.erledigt) ? v.erledigt : [])
    .map(bereinigeErledigt)
    .filter(Boolean)
    .slice(-ERLEDIGT_MAX);
  return sauber;
}

// Die Vorschläge für Rasen und Wege aus dem Luftbild prüfen (Feld
// „flaechenvorschlaege“, seit Version 6 – Aufbau siehe oben). Genau wie
// bereinigeVorschlaege, nur strenger bei den offenen: Ein offener Vorschlag
// muss aus dem Luftbild stammen (quelle „luftbild“) und eine Fläche eines
// der Typen aus TYPEN_LUFTBILD sein. Einen anderen – etwa einen Baum aus
// einer von Hand geänderten Datei – könnte die Prüfung von Teil B nicht
// zeigen (flaechenvorschlaege.js übergeht ihn): Dann stünde „Vorschläge
// prüfen (1)“ da, und nichts geschähe. Er fällt darum still weg.
// Rückgabe: die sauberen Vorschläge oder null (Feld fehlt oder ist kein
// Objekt – dann bleibt es am Garten weg).
export function bereinigeFlaechenvorschlaege(v) {
  const sauber = bereinigeVorschlaege(v);
  if (!sauber) return null;
  sauber.offen = sauber.offen.filter(
    (x) => x.quelle === "luftbild" && x.objekt.art === "flaeche" && TYPEN_LUFTBILD.includes(x.objekt.typ),
  );
  return sauber;
}

// Ein gespeichertes Flurstück prüfen. Der Umriss (ring25832) darf fehlen –
// bei übernommenen alten Plänen wird er beim Öffnen vom Kataster nachgeladen.
function bereinigeFlurstueck(f) {
  if (!f || typeof f !== "object" || typeof f.id !== "string" || !f.id) {
    return null;
  }
  if (f.id.length > KENNZEICHEN_MAX) return null;
  return {
    id: f.id,
    info: typeof f.info === "string" ? f.info : "",
    lage: typeof f.lage === "string" ? f.lage : "",
    amtlicheFlaeche: istZahl(f.amtlicheFlaeche) ? f.amtlicheFlaeche : null,
    ring25832: istRing25832(f.ring25832)
      ? f.ring25832.map((p) => [p[0], p[1]])
      : null,
  };
}

// Macht aus gelesenen Daten einen gültigen Garten – oder null, wenn sie
// keiner sind. Das Zusatzfeld „verworfen“ nennt die Zahl unlesbarer Objekte;
// es wird nicht mitgespeichert. Die Vorschläge kommen mit, wenn es welche
// gibt (siehe bereinigeVorschlaege) – ebenso die für Rasen und Wege (siehe
// bereinigeFlaechenvorschlaege).
export function bereinigeGarten(daten) {
  if (!daten || typeof daten !== "object" || Array.isArray(daten)) return null;
  if (daten.format !== FORMAT_NAME) return null;
  if (!istZahl(daten.version) || daten.version > FORMAT_VERSION) return null;

  // Jedes Flurstück zählt nur einmal – doppelt genannt, stimmte die Fläche nicht.
  const gesehen = new Set();
  const flurstuecke = (Array.isArray(daten.flurstuecke) ? daten.flurstuecke : [])
    .map(bereinigeFlurstueck)
    .filter(Boolean)
    .filter((f) => {
      if (gesehen.has(f.id)) return false;
      gesehen.add(f.id);
      return true;
    });
  if (flurstuecke.length === 0) return null; // ohne Grundstück kein Garten

  const { objekte, verworfen } = pruefeObjekte(daten.objekte);
  const name =
    typeof daten.name === "string" && daten.name.trim()
      ? daten.name.trim().slice(0, NAME_MAX)
      : "Mein Garten";

  const garten = {
    format: FORMAT_NAME,
    version: FORMAT_VERSION,
    id: typeof daten.id === "string" && daten.id ? daten.id : "g-" + zufall(),
    name,
    geaendert: istZahl(daten.geaendert) ? daten.geaendert : Date.now(),
    flurstuecke,
    objekte,
    verworfen,
  };
  const vorschlaege = bereinigeVorschlaege(daten.vorschlaege);
  if (vorschlaege) garten.vorschlaege = vorschlaege;
  const flaechenvorschlaege = bereinigeFlaechenvorschlaege(daten.flaechenvorschlaege);
  if (flaechenvorschlaege) garten.flaechenvorschlaege = flaechenvorschlaege;
  return garten;
}

// Die Form, in der ein Garten gespeichert und als Datei ausgegeben wird:
// ohne das Zusatzfeld „verworfen“ – und ohne „vorschlaege“ bzw.
// „flaechenvorschlaege“, solange es keine gibt (das Feld fehlt dann, wie bei
// einem Garten, in dem noch keine Suche etwas vorgeschlagen hat). So steht
// ein Garten immer gleich im Speicher und in der Datei.
function zumSpeichern(garten) {
  const { verworfen, vorschlaege, flaechenvorschlaege, ...rest } = garten;
  const form = { ...rest };
  if (vorschlaege) form.vorschlaege = vorschlaege;
  if (flaechenvorschlaege) form.flaechenvorschlaege = flaechenvorschlaege;
  return form;
}

// -------------------------------------------------------------------------
// Gärten lesen, speichern, löschen
// -------------------------------------------------------------------------

// Alle gespeicherten Gärten, der zuletzt geänderte zuerst. Unlesbare Einträge
// werden übersprungen (sie bleiben im Speicher liegen, stören aber nicht).
export function alleGaerten() {
  return alleSchluessel()
    .filter((schluessel) => schluessel.startsWith(PRAEFIX))
    .map((schluessel) => ladeGarten(schluessel.slice(PRAEFIX.length)))
    .filter(Boolean)
    .sort((a, b) => b.geaendert - a.geaendert);
}

export function ladeGarten(id) {
  const roh = lies(PRAEFIX + id);
  if (!roh) return null;
  try {
    const garten = bereinigeGarten(JSON.parse(roh));
    // Die Kennung im Eintrag muss zum Schlüssel passen, unter dem er liegt.
    if (garten) garten.id = id;
    return garten;
  } catch {
    return null;
  }
}

// Speichert den Garten und setzt sein Änderungsdatum. Rückgabe: true, wenn
// das Speichern geklappt hat.
export function speichereGarten(garten) {
  // Kommt der Garten zum ersten Mal in den Speicher? Dann noch einmal
  // sicherstellen, dass kein anderer schon so heißt: Sein Name wurde beim
  // Anlegen vergeben, und seither kann ein gleichnamiger dazugekommen sein
  // (zum Beispiel aus einer Datei).
  if (lies(PRAEFIX + garten.id) == null) {
    garten.name = freierName(garten.name, garten.id);
  }
  garten.geaendert = Date.now();
  return schreibe(PRAEFIX + garten.id, JSON.stringify(zumSpeichern(garten)));
}

export function loescheGarten(id) {
  entferne(PRAEFIX + id);
}

// Legt einen neuen, leeren Garten für die gewählten Flurstücke an (noch nicht
// gespeichert – das übernimmt speichereGarten). Vorschläge hat er noch
// keine: Die Felder „vorschlaege“ und „flaechenvorschlaege“ fehlen. Der
// Editor setzt sie mit der ersten Suche, die etwas vorschlägt;
// speichereGarten schreibt sie dann mit (auch in die Datei von „Als Datei
// sichern“).
export function neuerGarten(flurstuecke, name) {
  return {
    format: FORMAT_NAME,
    version: FORMAT_VERSION,
    id: "g-" + zufall(),
    name: (name || "").trim().slice(0, NAME_MAX) || "Mein Garten",
    geaendert: Date.now(),
    flurstuecke: flurstuecke.map(alsGespeichertesFlurstueck),
    objekte: [],
    verworfen: 0,
  };
}

// Ein Flurstück so verkleinern, wie es im Garten gespeichert wird (ohne die
// Lat/Lon-Koordinaten – die lassen sich aus ring25832 jederzeit neu rechnen).
export function alsGespeichertesFlurstueck(f) {
  return bereinigeFlurstueck({
    id: f.id,
    info: f.info,
    lage: f.lage,
    amtlicheFlaeche: f.amtlicheFlaeche,
    ring25832: f.ring25832,
  });
}

// Setzt die Flurstücke eines Gartens neu – so, wie sie gespeichert werden
// (alsGespeichertesFlurstueck). Das geschieht beim Öffnen (Umriss und Lage
// kommen frisch vom Kataster) und beim Umstellen eines Gartens auf eine
// andere Auswahl („Garten auf diese Auswahl umstellen“, siehe main.js).
//
// Sind es dabei andere Flurstücke als bisher (die Reihenfolge zählt nicht),
// gehören die offenen Vorschläge zum alten Grundstück: Sie fallen weg –
// gesucht werden kann jederzeit neu. Das gilt für beide Felder, die
// Vorschläge aus dem Höhenmodell (vorschlaege) und die für Rasen und Wege
// aus dem Luftbild (flaechenvorschlaege). Was schon beantwortet ist
// (erledigt), bleibt: Es soll auch auf dem neuen Grundstück nicht
// wiederkommen.
// Gespeichert wird hier nichts (das übernimmt speichereGarten).
export function setzeFlurstuecke(garten, flurstuecke) {
  const kennungen = (liste) => new Set(liste.filter(Boolean).map((f) => f.id));
  const vorher = kennungen(garten.flurstuecke);
  garten.flurstuecke = flurstuecke.map(alsGespeichertesFlurstueck).filter(Boolean);
  const nachher = kennungen(garten.flurstuecke);
  const andere =
    vorher.size !== nachher.size || [...vorher].some((id) => !nachher.has(id));
  if (!andere) return;
  for (const feld of ["vorschlaege", "flaechenvorschlaege"]) {
    if (!garten[feld]) continue;
    // (Mit den offenen Vorschlägen gilt auch ihre Zahl „gesamt“ nicht mehr.)
    const { gesamt, ...rest } = garten[feld];
    garten[feld] = { ...rest, offen: [] };
  }
}

// Vergleicht die gewählten Flurstücke mit allen gespeicherten Gärten.
// Rückgabe:
//   genau      Gärten mit GENAU dieser Flurstücks-Auswahl (neuester zuerst).
//              Nur ein solcher Garten darf ohne Rückfrage geöffnet werden.
//   teilweise  Gärten, die sich mit der Auswahl nur überschneiden – der
//              ähnlichste zuerst (meiste gemeinsame, dann wenigste fremde
//              Flurstücke, dann der neueste). Hier muss die Oberfläche
//              nachfragen; die Flurstücke eines Gartens werden nie still
//              umgeschrieben.
export function sucheGaertenFuer(flurstueckIds) {
  const gesucht = new Set(flurstueckIds);
  const genau = [];
  const kandidaten = [];
  alleGaerten().forEach((garten) => {
    const eigene = new Set(garten.flurstuecke.map((f) => f.id));
    const gemeinsam = [...eigene].filter((id) => gesucht.has(id)).length;
    if (gemeinsam === 0) return;
    if (gemeinsam === eigene.size && gemeinsam === gesucht.size) {
      genau.push(garten);
    } else {
      const fremd = eigene.size + gesucht.size - 2 * gemeinsam;
      kandidaten.push({ garten, gemeinsam, fremd });
    }
  });
  kandidaten.sort(
    (a, b) =>
      b.gemeinsam - a.gemeinsam ||
      a.fremd - b.fremd ||
      b.garten.geaendert - a.garten.geaendert,
  );
  return { genau, teilweise: kandidaten.map((k) => k.garten) };
}

// Ein Name, den noch kein anderer Garten trägt: Ist der Wunschname vergeben,
// wird „ (2)“, „ (3)“ … angehängt. „ausserId“ nennt den Garten, der den Namen
// selbst tragen darf (beim Umbenennen).
//
// Ein Name ist höchstens NAME_MAX Zeichen lang; was darüber hinausgeht, fiele
// beim Speichern weg – auch ein angehängtes „ (2)“. Darum wird der Wunsch
// zuerst so gekürzt wie beim Speichern und für die Nummer bei Bedarf noch
// etwas mehr.
export function freierName(wunsch, ausserId) {
  const vergeben = new Set(
    alleGaerten()
      .filter((garten) => garten.id !== ausserId)
      .map((garten) => garten.name),
  );
  const name = wunsch.trim().slice(0, NAME_MAX);
  if (!vergeben.has(name)) return name;
  const mitNummer = (nummer) => {
    const zusatz = ` (${nummer})`;
    return name.slice(0, NAME_MAX - zusatz.length).trimEnd() + zusatz;
  };
  let nummer = 2;
  while (vergeben.has(mitNummer(nummer))) nummer++;
  return mitNummer(nummer);
}

// -------------------------------------------------------------------------
// Kennzahlen für die Liste „Meine Gärten“
// -------------------------------------------------------------------------

// Fläche eines Rings in m² (Gauß'sche Trapezformel, Koordinaten in Metern).
function ringFlaeche25832(ring) {
  let doppelt = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    doppelt += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  }
  return Math.abs(doppelt) / 2;
}

// Grundstücksfläche eines Gartens in m² – oder null, wenn (noch) kein Umriss
// gespeichert ist. Gerechnet wie auf der Karte: aus den Koordinaten.
export function flaecheVon(garten) {
  let summe = 0;
  for (const f of garten.flurstuecke) {
    if (!f.ring25832) return null;
    summe += ringFlaeche25832(f.ring25832);
  }
  return summe;
}

// -------------------------------------------------------------------------
// Als Datei sichern / aus Datei laden
// -------------------------------------------------------------------------

// Der Text der Sicherungsdatei.
export function alsDateiText(garten) {
  return JSON.stringify(zumSpeichern(garten), null, 2);
}

// Ein Dateiname, der auf jedem Gerät funktioniert („gruenriss-mozartstrasse-3.json“).
export function dateiName(garten) {
  const kern = garten.name
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return "gruenriss-" + (kern || "garten") + ".json";
}

// Liest eine Sicherungsdatei. Rückgabe: { garten } oder { fehler } mit einer
// Meldung, die man so anzeigen kann.
export function ausDateiText(text) {
  let daten;
  try {
    daten = JSON.parse(text);
  } catch {
    return { fehler: "Die Datei lässt sich nicht lesen (kein gültiges Format)." };
  }
  if (!daten || typeof daten !== "object" || daten.format !== FORMAT_NAME) {
    return { fehler: "Das ist keine Garten-Datei von Grünriss." };
  }
  if (istZahl(daten.version) && daten.version > FORMAT_VERSION) {
    return {
      fehler:
        "Die Datei stammt aus einer neueren Version von Grünriss und kann hier nicht gelesen werden.",
    };
  }
  // Ohne Kennung ließe sich nicht erkennen, ob es den Garten hier schon gibt –
  // jedes Laden legte einen weiteren an.
  const garten =
    typeof daten.id === "string" && daten.id ? bereinigeGarten(daten) : null;
  if (!garten) {
    return { fehler: "Die Datei enthält keinen lesbaren Garten." };
  }
  return { garten };
}

// -------------------------------------------------------------------------
// Alte Pläne (Version 1) übernehmen
// -------------------------------------------------------------------------

// Flurstücksnummer aus dem 20-stelligen Kennzeichen lesen
// (Stellen 10–14 = Zähler, 15–18 = Nenner; „_“ = nicht belegt).
function flurstuecksNummer(kennzeichen) {
  const zaehler = parseInt(kennzeichen.slice(9, 14), 10);
  const nenner = parseInt(kennzeichen.slice(14, 18), 10);
  if (!Number.isFinite(zaehler)) return kennzeichen;
  return Number.isFinite(nenner) ? zaehler + "/" + nenner : String(zaehler);
}

// Übernimmt Pläne aus der ersten Version als Gärten. Rückgabe: Anzahl der
// übernommenen Pläne. Leere Pläne werden nicht übernommen.
//
// Die Reihenfolge macht die Übernahme wiederholungssicher: zuerst die Kopie
// ins Archiv, dann der Garten, zuletzt das Entfernen des Originals. Scheitert
// ein Schritt (Speicher voll), bleibt das Original liegen, und der nächste
// Start versucht es erneut – ohne dass ein Garten doppelt entsteht, denn
// seine Kennung wird aus dem alten Schlüssel gebildet.
export function uebernehmeAltePlaene() {
  let anzahl = 0;
  alleSchluessel()
    .filter((schluessel) => schluessel.startsWith(PRAEFIX_ALT))
    .forEach((alt) => {
      const rohwert = lies(alt);
      if (rohwert == null) return;

      // 1. Sicherungskopie ins Archiv (ohne sie fassen wir das Original nicht an).
      if (!schreibe(PRAEFIX_ARCHIV + alt, rohwert)) return;

      const rest = alt.slice(PRAEFIX_ALT.length);
      const kennzeichen = rest.split("|").filter((k) => k && k !== "default");

      let liste = null;
      try {
        liste = JSON.parse(rohwert);
      } catch {
        // unlesbar: bleibt unverändert im Archiv erhalten
      }
      const { objekte } = pruefeObjekte(liste);

      // 2. Garten anlegen – außer es gibt ihn von einem früheren Versuch schon
      //    (dann wurde er vielleicht inzwischen weiterbearbeitet).
      if (kennzeichen.length > 0 && objekte.length > 0) {
        const id = "g-alt-" + rest;
        if (lies(PRAEFIX + id) == null) {
          const garten = {
            format: FORMAT_NAME,
            version: FORMAT_VERSION,
            id,
            // (freierName: Dieselbe Flurstücksnummer gibt es in jeder Flur.)
            name: freierName(
              "Flurstück " +
                flurstuecksNummer(kennzeichen[0]) +
                (kennzeichen.length > 1 ? " u. a." : ""),
            ),
            geaendert: Date.now(),
            flurstuecke: kennzeichen.map((k) => bereinigeFlurstueck({ id: k })),
            // Bewusst die ungeprüfte Liste: Unlesbare Objekte fallen dann beim
            // ersten Öffnen weg und werden dort gemeldet – wie bei jedem
            // anderen Garten – statt hier stumm zu verschwinden.
            objekte: liste,
          };
          if (!schreibe(PRAEFIX + id, JSON.stringify(garten))) return;
          anzahl++;
        }
      }

      // 3. Original entfernen – die Kopie liegt im Archiv.
      entferne(alt);
    });
  return anzahl;
}

// Liegen noch alte Pläne im Speicher, die sich nicht übernehmen ließen? Das
// kommt nur vor, wenn der Speicher des Browsers voll oder gesperrt ist. Die
// Oberfläche weist dann darauf hin, damit niemand den Plan für verloren hält.
export function altePlaeneUebrig() {
  return alleSchluessel().some((schluessel) =>
    schluessel.startsWith(PRAEFIX_ALT),
  );
}
