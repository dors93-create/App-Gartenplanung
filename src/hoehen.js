// =========================================================================
// Grünriss – Höhen über dem Boden aus dem Höhenmodell des Landes (Schritt 2)
// -------------------------------------------------------------------------
// Liefert für ein Grundstück ein Gitter mit der Höhe über dem Boden – je
// halber Meter ein Wert. Daraus erkennt erkennung.js Bäume (Mitte, Krone,
// Höhe), Hecken an der Grenze und Gartenhäuser, die nicht im Kataster
// stehen.
//
// Woher die Höhen kommen
//   Das Land NRW stellt das „normalisierte Digitale Oberflächenmodell“
//   (nDOM) bereit: Höhe über dem Gelände, Raster 0,5 m, aus Luftbildern
//   eines Sommerflugs (also mit Laub). Dienst: WMS „wms_nw_ndom“ von
//   Geobasis NRW, Ebene „nw_ndom“. Lizenz: Datenlizenz Deutschland – Zero
//   (frei, ohne Bedingung). Die Adresse des Dienstes steht nicht hier,
//   sondern oben in main.js (NDOM_WMS_URL); sie kommt als Option „dienst“.
//
// Der Kniff mit den Farben
//   Ein WMS liefert Bilder, keine Zahlen. Wir schicken darum einen eigenen
//   Farbstil mit (SLD_BODY): Jede Höhenstufe bekommt eine eigene Farbe, z. B.
//   „2,3 bis 2,4 m“ = Farbe Nr. 33. Aus der Farbe eines Bildpunkts lesen wir
//   die Stufe zurück – das geht exakt, weil der Dienst verlustfrei als PNG
//   liefert (gemessen am 23.12.2026 an einem Wohnblock in Coesfeld: alle
//   166.464 Bildpunkte mit gültiger Farbe, keiner durchsichtig). Jede Farbe
//   trägt ein Prüfmuster (Blau = 90, Rot + Grün = 255); so fällt auf, wenn
//   unterwegs eine Farbe verändert wurde.
//   Das Höhenmodell selbst rechnet in ganzen Zentimetern (gemessen).
//   Genauigkeit des Ergebnisses: die Stufe – 0,1 m bis 3 m Höhe, darüber
//   gröber; „mitte“ liegt höchstens eine halbe Stufe neben dem Wert.
//   Zugesichert ist dieser Weg nicht (der Dienst sagt nur „SLD unterstützt“).
//   Fällt er weg, nimmt die App das Standardbild des Dienstes: 10 grobe
//   Klassen (unter 1 m, 1–1,5 m, 1,5–3 m, 3–5 m, 5–10 m …) – siehe
//   „Rückfall“ unten.
//
// Warum 0,25 m je Bildpunkt
//   Fragt man das Bild mit 0,5 m je Bildpunkt an (ein Bildpunkt je Zelle),
//   liefert der Dienst in Wahrheit nur ein 1-m-Raster: Je zwei Nachbarn sind
//   gleich (nachgeprüft am 23.12.2026). Mit 0,25 m je Bildpunkt kommen die
//   echten 0,5-m-Werte. Dann gehören je 2 × 2 Bildpunkte genau zu einer
//   Zelle des Höhenmodells und sind gleich (live nachgeprüft: alle 41.616
//   Blöcke des Coesfelder Wohnblocks). Wir nehmen je Zelle ihren linken
//   oberen Bildpunkt und zählen zur Kontrolle die Blöcke, die nicht gleich
//   sind (zaehlung.ungleich – normal 0).
//
// Was „keine Daten“ heißt
//   Bildpunkte ohne Daten liefert der Dienst durchsichtig (TRANSPARENT=TRUE).
//   Jeder nicht ganz deckende Bildpunkt (Alpha < 255) zählt als „keine
//   Daten“ – so können Rundungen beim Vormultiplizieren der Transparenz nie
//   eine falsche Höhe ergeben. Im Gitter steht dort NaN (Stufe 255).
//
// Diese Datei kennt weder Karte noch Oberfläche. Bis auf ladeHoehen()
// (holt die Bilder aus dem Netz) und bildZuRgba() (braucht den Browser) ist
// alles reines Rechnen und läuft auch in Node (Einheitstests ohne Netz).
// =========================================================================

import { infoAdresse, leseDatum } from "./luftbild.js";

// -------------------------------------------------------------------------
// 1. Einstellungen
// -------------------------------------------------------------------------

// Die beiden Ebenen des Dienstes: die Höhen selbst und die Auskunft über den
// Stand der Daten (Aufnahmedatum je Kachel 1 km × 1 km).
export const EBENE_HOEHEN = "nw_ndom";
export const EBENE_INFO = "nw_ndom_info";

// Kantenlänge einer Zelle in Metern – das Raster des Höhenmodells (nDOM50).
// So fein ist das Gitter, das ladeHoehen liefert.
export const ZELLE_M = 0.5;

// So groß ist ein Bildpunkt der Anfrage in Metern: 4 Bildpunkte je Meter,
// je Zelle 2 × 2 Bildpunkte (warum, steht oben unter „Warum 0,25 m je
// Bildpunkt“).
export const BILDPUNKT_M = 0.25;
export const BILDPUNKTE_JE_ZELLE = Math.round(ZELLE_M / BILDPUNKT_M); // 2

// Rand um die Flurstücke in Metern. Er holt die Kronen von Bäumen mit ins
// Bild, die vom Nachbarn herüberragen (oder deren Mitte knapp jenseits der
// Grenze steht). Für eine spätere Schattenkarte braucht es mehr (ca. 40 m).
export const RAND_M = 15;

// Obergrenze je Seite in Zellen: 1.000 Zellen = 2.000 Bildpunkte = 500 m
// samt Rand. Der Dienst nimmt laut seiner Selbstauskunft (GetCapabilities)
// bis 5.000 Bildpunkte; ein Garten braucht nie so viel – eine so große
// Anfrage wäre ein Versehen (etwa ein falsch gewähltes Flurstück).
export const MAX_SEITE_ZELLEN = 1000;

// So lang darf eine Anfrage-Adresse höchstens werden. Gemessen am
// 23.12.2026: 6.397 und 6.643 Zeichen nimmt der Dienst an, 8.331 lehnt er ab
// (Fehler 414 „Request-URI Too Long“ – ohne CORS-Freigabe, im Browser also
// nur ein „Netzwerkfehler“). Die Grenze liegt vermutlich bei 8.190 Bytes für
// die ganze Anfragezeile (Standard des Webservers Apache). Unsere Anfrage
// hat rund 6.650 Zeichen; 7.000 lassen Reserve.
// (Als POST-Formular nimmt der Dienst auch längere Farbstile an – gemessen
// mit 8.287 Zeichen, mit CORS-Freigabe. Ein Weg für noch feinere Stufen.)
export const MAX_ADRESSE_ZEICHEN = 7000;

// So lange (Millisekunden) warten wir höchstens auf eine Antwort.
export const WARTEZEIT_MS = 20000;

// So lange (Millisekunden) warten wir höchstens auf den Stand der Daten
// (GetFeatureInfo). Die Antwort ist winzig – 5 Sekunden reichen. Der Stand
// ist nicht lebenswichtig: Hängt nur diese eine Anfrage, kommen die Höhen
// nach spätestens 5 Sekunden ohne Stand – nicht erst nach den 20 Sekunden
// für das Höhenbild. (Ist die Wartezeit insgesamt kürzer, gilt die.)
export const WARTEZEIT_STAND_MS = 5000;

// So viele der deckenden Zellen dürfen eine unbekannte Farbe haben, bevor
// wir dem Bild nicht mehr trauen (0,5 %). Im Normalfall sind es 0.
export const ANTEIL_FREMD_ERLAUBT = 0.005;

// Kennzahl „keine Daten“ im Stufen-Gitter (Uint8Array).
export const KEINE_DATEN = 255;

// -------------------------------------------------------------------------
// 2. Die Höhenstufen
// -------------------------------------------------------------------------
// Je feiner, desto genauer – aber jede Stufe verlängert die Anfrage um gut
// 60 Zeichen. Darum fein, wo es im Garten darauf ankommt (Rasen, Beet,
// Hecke, Mauer: 0,1 m), gröber, wo es weniger zählt (hohe Bäume, Häuser).
// Jede Zeile: von, bis, Schritt (alles in Metern). Eine Zeile ohne Schritt
// ist eine einzelne große Stufe von „von“ bis „bis“.
// Die Grenzen der groben Standard-Klassen (1, 1,5, 3, 5, 10, 15, 20, 25,
// 50 m) sind alle auch Grenzen hier – so passen feine und grobe Stufen
// genau zueinander.
const ABSCHNITTE = [
  [-1000, -1, null], // tiefer als 1 m unter dem Gelände (Graben, Messfehler)
  [-1, -0.5, null],
  [-0.5, 0, 0.1],
  [0, 3, 0.1], //       Rasen, Beet, Hecke, Mauer, Zaun-Sichtschutz
  [3, 6, 0.25], //      Gartenhaus, Garage, Strauch
  [6, 10, 0.25], //     kleine Bäume, Dachrinne
  [10, 15, 0.5], //     Bäume, Häuser
  [15, 30, 1],
  [30, 50, 5],
  [50, 1000, null], //  50 m und mehr (Kirchturm, Funkmast)
];

// Die Grenzen aller Stufen als eine Liste, aufsteigend. Gerechnet wird in
// Zentimetern (ganze Zahlen), damit keine Rundungsreste wie 0,30000000004
// entstehen.
function baueGrenzen(abschnitte) {
  const zentimeter = [];
  for (const [von, bis, schritt] of abschnitte) {
    const a = Math.round(von * 100), b = Math.round(bis * 100);
    if (!schritt) zentimeter.push(a);
    else for (let z = a, s = Math.round(schritt * 100); z < b; z += s) zentimeter.push(z);
  }
  // Das Ende der letzten Stufe gehört auch dazu.
  zentimeter.push(Math.round(abschnitte[abschnitte.length - 1][1] * 100));
  return zentimeter.map((z) => z / 100);
}
export const GRENZEN = baueGrenzen(ABSCHNITTE);

// Die feinen Stufen: { unten, oben, mitte } in Metern. Eine Stufe reicht von
// „unten“ bis vor „oben“ – in ganzen Zentimetern also von unten bis
// oben − 0,01 m (siehe Farbstil). „mitte“ ist der Wert, mit dem die App
// rechnet (höchstens eine halbe Stufe daneben); bei den beiden offenen
// Stufen ganz unten und ganz oben ist es die innere Grenze (−1 m bzw. 50 m).
export const FEINE_STUFEN = GRENZEN.slice(0, -1).map((unten, i) => {
  const oben = GRENZEN[i + 1];
  let mitte = (unten + oben) / 2;
  if (i === 0) mitte = oben;
  if (i === GRENZEN.length - 2) mitte = unten;
  return { unten, oben, mitte: Math.round(mitte * 1000) / 1000 };
});

// Die groben Klassen des Standardbilds (Farben aus der Legende des Diensts;
// die bis 25 m in echten Bildern vom 10. und 23.12.2026 bestätigt, die
// Farben für 25–50 und über 50 m nur laut Legende). Was unter 1 m
// liegt, zeichnet der Dienst gar nicht – durchsichtig wie „keine Daten“.
// Beides ist dort also nicht zu unterscheiden; wir rechnen es als Boden
// (Höhe 0).
// Gemessen am 23.12.2026: Ein Teil der Werte aus der feinen Stufe „1,5 bis
// 1,6 m“ (vermutlich genau 1,50 m) steht im Standardbild in der Klasse „1 bis
// 1,5 m“. An dieser einen Grenze können fein und grob also um eine Klasse
// auseinanderliegen; an allen anderen passten sie zusammen.
export const GROBE_STUFEN = [
  { unten: -1000, oben: 1, mitte: 0, farbe: null }, // durchsichtig
  { unten: 1, oben: 1.5, mitte: 1.25, farbe: [255, 255, 255] },
  { unten: 1.5, oben: 3, mitte: 2.25, farbe: [31, 120, 180] },
  { unten: 3, oben: 5, mitte: 4, farbe: [54, 214, 209] },
  { unten: 5, oben: 10, mitte: 7.5, farbe: [64, 207, 39] },
  { unten: 10, oben: 15, mitte: 12.5, farbe: [255, 255, 71] },
  { unten: 15, oben: 20, mitte: 17.5, farbe: [255, 206, 71] },
  { unten: 20, oben: 25, mitte: 22.5, farbe: [255, 127, 0] },
  { unten: 25, oben: 50, mitte: 37.5, farbe: [215, 25, 28] },
  { unten: 50, oben: 1000, mitte: 50, farbe: [114, 0, 11] },
];

// -------------------------------------------------------------------------
// 3. Farben ⇄ Stufen
// -------------------------------------------------------------------------
// Stufe i bekommt die Farbe Rot = i, Grün = 255 − i, Blau = 90. Das Blau und
// die Summe Rot + Grün sind das Prüfmuster: Eine Farbe, die unterwegs
// verändert wurde (Farbverwaltung, Glättung, Rauschen), passt fast nie
// mehr dazu – und wird nicht als Höhe gelesen.
export const PRUEF_BLAU = 90;
export const farbeFuerStufe = (i) => [i, 255 - i, PRUEF_BLAU];

// Welche feine Stufe hat diese Farbe? −1, wenn sie keine unserer Farben ist.
export function stufeAusFarbe(rot, gruen, blau) {
  if (blau !== PRUEF_BLAU || rot + gruen !== 255 || rot >= FEINE_STUFEN.length) return -1;
  return rot;
}

// Welche grobe Klasse des Standardbilds hat diese Farbe? −1, wenn keine.
export function grobeStufeAusFarbe(rot, gruen, blau) {
  for (let i = 1; i < GROBE_STUFEN.length; i++) {
    const [r, g, b] = GROBE_STUFEN[i].farbe;
    if (r === rot && g === gruen && b === blau) return i;
  }
  return -1;
}

const hex2 = (z) => z.toString(16).padStart(2, "0");
const farbeAlsText = (i) => "#" + farbeFuerStufe(i).map(hex2).join("");

// -------------------------------------------------------------------------
// 4. Der eigene Farbstil (SLD)
// -------------------------------------------------------------------------
// Im Farbstil steht je Grenze ein Eintrag „ColorMapEntry“ mit Farbe und
// Höhe. Der Dienst (MapServer) macht daraus Klassen: Eintrag i gilt von
// seiner Höhe bis vor die Höhe von Eintrag i + 1. Der letzte Eintrag gilt
// nur für genau seinen Wert (1000 m – kommt nicht vor); er trägt darum die
// Farbe der obersten Stufe. Was in keine Klasse fällt, bleibt durchsichtig.
//
// Die Grenzen stehen im Farbstil einen halben Zentimeter unter den runden
// Werten (0,095 statt 0,1 m). Grund: Das Höhenmodell rechnet in ganzen
// Zentimetern (gemessen: mit 2,5-mm-Stufen waren nur die Stufen direkt an
// vollen Zentimetern belegt). Lägen die Grenzen genau auf 0,1 m, säße jeder
// zehnte Wert genau auf einer Grenze – und der Dienst ordnet solche Werte je
// nach Ausschnitt mal der Stufe darunter, mal der darüber zu (gemessen: 2,9 %
// der Zellen zwischen zwei Anfragen für dieselbe Stelle). Mit dem halben
// Zentimeter Abstand liegt nie ein Wert auf einer Grenze: Die Stufe
// „0,1 bis 0,2 m“ enthält dann genau die Höhen 0,10 bis 0,19 m – bei jeder
// Anfrage gleich. Live nachgeprüft am 23.12.2026: Zwei Ausschnitte derselben
// Stelle mit verschiedenem Wertebereich trugen in allen 59.520 gemeinsamen
// Bildpunkten dieselbe Stufe.
export const GRENZ_VERSATZ_M = 0.005;
export const stilGrenze = (hoehe) =>
  Math.abs(hoehe) >= 1000 ? hoehe : Math.round((hoehe - GRENZ_VERSATZ_M) * 1000) / 1000;

export function farbstil() {
  const letzte = FEINE_STUFEN.length - 1;
  const eintraege = GRENZEN.map(
    (hoehe, i) => `<ColorMapEntry color="${farbeAlsText(Math.min(i, letzte))}" quantity="${stilGrenze(hoehe)}"/>`,
  ).join("");
  return (
    `<StyledLayerDescriptor version="1.0.0" xmlns="http://www.opengis.net/sld">` +
    `<NamedLayer><Name>${EBENE_HOEHEN}</Name><UserStyle><FeatureTypeStyle><Rule>` +
    `<RasterSymbolizer><ColorMap>${eintraege}</ColorMap></RasterSymbolizer>` +
    `</Rule></FeatureTypeStyle></UserStyle></NamedLayer></StyledLayerDescriptor>`
  );
}

// Text für die Adresse kodieren – knapp: nur, was sein muss. Leerzeichen
// werden „+“ (so lesen Webformulare und der Dienst es seit jeher), „<“, „>“,
// „"“ und „#“ werden %-Zeichen. „/“ und „=“ dürfen im Wert stehen bleiben.
// Gegenüber encodeURIComponent spart das rund 1.000 Zeichen – Platz für
// gut 15 Stufen mehr.
export function knappKodieren(text) {
  return String(text)
    .replace(/%/g, "%25")
    .replace(/&/g, "%26")
    .replace(/\+/g, "%2B")
    .replace(/#/g, "%23")
    .replace(/</g, "%3C")
    .replace(/>/g, "%3E")
    .replace(/"/g, "%22")
    .replace(/ /g, "+");
}

// -------------------------------------------------------------------------
// 5. Der Ausschnitt
// -------------------------------------------------------------------------
// Rahmen um alle Flurstücke plus Rand, nach außen auf ganze Meter gerundet.
// Ganze Meter sind auch Vielfache von 0,5 m: So liegt jede Zelle des
// Gitters genau auf einer Zelle des Höhenmodells (dessen Kacheln beginnen
// bei vollen Kilometern) – und jeder 2 × 2-Block des Bilds genau auf einer
// Zelle (gemessen, auch bei ungeraden Metern).
// parcels: Liste der Flurstücke mit „ring25832“ ([[ost, nord], …] in Metern).
// Rückgabe: { west, sued, ost, nord } in Metern (EPSG:25832) und die Größe
// in Zellen { spalten, zeilen } – oder ein HoehenFehler.
export function rahmenUm(parcels, rand = RAND_M) {
  let west = Infinity, sued = Infinity, ost = -Infinity, nord = -Infinity;
  for (const p of parcels || []) {
    for (const [o, n] of p.ring25832 || []) {
      if (!Number.isFinite(o) || !Number.isFinite(n)) continue;
      if (o < west) west = o;
      if (o > ost) ost = o;
      if (n < sued) sued = n;
      if (n > nord) nord = n;
    }
  }
  if (!Number.isFinite(west)) {
    throw new HoehenFehler("kein-grundstueck", "Für die Höhen fehlt der Umriss des Grundstücks.");
  }
  const r = Math.max(0, Number(rand) || 0);
  const rahmen = {
    west: Math.floor(west - r),
    sued: Math.floor(sued - r),
    ost: Math.ceil(ost + r),
    nord: Math.ceil(nord + r),
  };
  return mitGroesse(rahmen);
}

// Ergänzt einen Rahmen um seine Größe in Zellen und prüft die Obergrenze.
// (Das Bild dazu ist doppelt so breit und hoch: 2 Bildpunkte je Zelle.)
export function mitGroesse({ west, sued, ost, nord }) {
  const spalten = Math.round((ost - west) / ZELLE_M);
  const zeilen = Math.round((nord - sued) / ZELLE_M);
  if (!(spalten > 0 && zeilen > 0)) {
    throw new HoehenFehler("kein-grundstueck", "Der Ausschnitt für die Höhen ist leer.");
  }
  if (spalten > MAX_SEITE_ZELLEN || zeilen > MAX_SEITE_ZELLEN) {
    const meter = (MAX_SEITE_ZELLEN * ZELLE_M).toLocaleString("de-DE");
    throw new HoehenFehler("zu-gross", `Das Grundstück ist zu groß für die Höhenabfrage (höchstens ${meter} m je Seite samt Rand).`);
  }
  return { west, sued, ost, nord, spalten, zeilen };
}

// Die Mitte eines Rahmens (für die Auskunft über den Stand der Daten).
export const mitteVon = (r) => [(r.west + r.ost) / 2, (r.sued + r.nord) / 2];

// -------------------------------------------------------------------------
// 6. Die Anfragen
// -------------------------------------------------------------------------
// Die Adresse des Dienstes kommt immer von außen (aus main.js). Fehlt sie,
// ist das ein Fehler im Programm, nicht im Netz – darum ein gewöhnlicher
// Fehler statt eines HoehenFehlers, und zwar sofort, bevor etwas
// hinausgeht.
function pruefeDienst(dienst) {
  if (typeof dienst !== "string" || dienst.trim() === "") {
    throw new Error("hoehen.js: Die Adresse des Höhen-Dienstes fehlt (Option „dienst“, steht oben in main.js).");
  }
  return dienst;
}

// WMS 1.1.1 mit SRS=EPSG:25832: BBOX ist West, Süd, Ost, Nord in Metern
// (Rechtswert vor Hochwert). Für dieses Koordinatensystem gilt das auch in
// WMS 1.3.0 – vertauscht würde dort nur bei Grad-Systemen wie EPSG:4326.
// Bildgröße: 4 Bildpunkte je Meter (2 je Zelle). Bildformat PNG
// (verlustfrei), durchsichtig, wo keine Daten sind.
// dienst: Adresse des Dienstes (ohne „?“).
// stil: der Farbstil (Standard: unser feiner) – oder null für das
// Standardbild des Dienstes (der Rückfall).
export function hoehenAdresse(rahmen, { dienst, stil = farbstil() } = {}) {
  const { west, sued, ost, nord, spalten, zeilen } = rahmen;
  const adresse =
    `${pruefeDienst(dienst)}?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=${EBENE_HOEHEN}` +
    `&SRS=EPSG:25832&BBOX=${west},${sued},${ost},${nord}` +
    `&WIDTH=${spalten * BILDPUNKTE_JE_ZELLE}&HEIGHT=${zeilen * BILDPUNKTE_JE_ZELLE}` +
    `&FORMAT=image/png&TRANSPARENT=TRUE` +
    (stil ? `&SLD_BODY=${knappKodieren(stil)}` : "&STYLES=");
  if (adresse.length > MAX_ADRESSE_ZEICHEN) {
    throw new HoehenFehler("adresse-zu-lang", `Die Anfrage wäre ${adresse.length} Zeichen lang (erlaubt: ${MAX_ADRESSE_ZEICHEN}).`);
  }
  return adresse;
}

// Die Auskunft über den Stand der Daten an einem Punkt (GetFeatureInfo auf
// der Info-Ebene). Die Anfrage baut luftbild.js – wie beim Luftbild.
export const standAdresse = (dienst, punkt) => infoAdresse(pruefeDienst(dienst), EBENE_INFO, punkt, 1);

// -------------------------------------------------------------------------
// 7. Den Stand der Daten lesen
// -------------------------------------------------------------------------
// Die Antwort nennt je Kachel (1 km × 1 km) zwei Daten: wann das Gelände
// vermessen wurde (DGM, Laser, oft im Winter) und wann die Oberfläche
// beflogen wurde (bDOM, immer im Sommer) – Letzteres ist das Datum, das für
// Bäume und Hecken zählt. Zwei Formen kommen vor:
//   GML:  <Aufnahmedatum bDOM>2024-06-29</Aufnahmedatum bDOM>
//         (kein sauberes XML: Feldnamen mit Leerzeichen – darum Suchmuster)
//   Text: Aufnahmedatum bDOM = '2024-06-29'
// Rückgabe: { bdom, dgm, kachel } (Daten als { jahr, monat, tag } oder null)
// – oder null, wenn die Antwort nichts davon enthält.
export function leseStand(antwortText) {
  const text = String(antwortText || "");
  const feld = (name) => {
    const gml = text.match(new RegExp(`<${name}>([^<]*)</${name}>`));
    const klar = text.match(new RegExp(`${name}\\s*=\\s*'([^']*)'`));
    const treffer = gml || klar;
    return treffer ? treffer[1].trim() : null;
  };
  const bdom = leseDatum(feld("Aufnahmedatum bDOM"));
  const dgm = leseDatum(feld("Aufnahmedatum DGM"));
  const kachel = feld("Kachelname");
  if (!bdom && !dgm && !kachel) return null;
  return { bdom, dgm, kachel };
}

// Der Stand als Datum zum Speichern, z. B. „2024-06-29“ – so steht er in
// herkunft.stand der bestätigten Objekte und in vorschlaege.stand. Es zählt
// das Datum der Oberfläche (bDOM): Es sagt, wann Bäume und Hecken so
// aussahen. Fehlt es, kommt null – ein Jahr allein (etwa aus dem Namen der
// Kachel) ist kein Datum. Die Anzeige („Stand Juni 2024“) macht
// vorschlaege.js.
export function standAlsDatum(stand) {
  const d = stand && stand.bdom;
  if (!d) return null;
  const zweistellig = (z) => String(z).padStart(2, "0");
  const text = `${d.jahr}-${zweistellig(d.monat)}-${zweistellig(d.tag)}`;
  // Nur ein Tag, den es gibt (leseDatum prüft das), wird gespeichert.
  return leseDatum(text) ? text : null;
}

// -------------------------------------------------------------------------
// 8. Vom Bild zum Gitter (reines Rechnen)
// -------------------------------------------------------------------------
// bild: { breite, hoehe, rgba } – rgba: 4 Werte je Bildpunkt, Zeile für
// Zeile von Nordwest nach Südost (so liefern Canvas und pngZuRgba es). Das
// Bild ist doppelt so breit und hoch wie das Gitter (0,25 m je Bildpunkt):
// je Zelle 2 × 2 Bildpunkte.
// Rückgabe: das Höhengitter (siehe unten). Erkennt selbst, ob das Bild
// unsere Farben trägt („fein“) oder die des Standardbilds („grob“, wenn der
// Dienst unseren Farbstil nicht angewandt hat). Passt beides nicht, wirft
// sie einen HoehenFehler („farben“).
//
// optionen:
//   nurGrob  true: Das Bild ist sicher das Standardbild – die Antwort auf
//            die Anfrage ohne Farbstil (der Rückfall in ladeHoehen). Dann
//            gilt gleich der zweite Versuch, und durchsichtig heißt „unter
//            1 m“ (Boden, 0 m), wie es das Standardbild meint (siehe
//            GROBE_STUFEN) – auch wenn das ganze Bild durchsichtig ist, weil
//            im Ausschnitt nichts über 1 m steht.
//            Ohne diese Angabe liest gitterAusBild ein ganz durchsichtiges
//            Bild als „fein“ ohne Daten: Es kann ja auch die Antwort mit
//            unserem Farbstil sein, und dort heißt durchsichtig „keine
//            Daten“. Das ist die vorsichtige Lesart, wenn nicht feststeht,
//            welches Bild es ist (etwa, wenn der Dienst den Farbstil still
//            übergangen hat).
//
// Das Höhengitter:
//   spalten, zeilen   Zahl der Zellen von West nach Ost / Nord nach Süd
//   zelle             Kantenlänge einer Zelle in Metern (0,5)
//   west, sued, ost, nord   Rand des Gitters in Metern (EPSG:25832)
//   werte             Float32Array: Höhe über Boden je Zelle in Metern
//                     (Mitte der Stufe), NaN = keine Daten
//   stufe             Uint8Array: Nummer der Stufe je Zelle (255 = keine Daten)
//   stufen            Liste der Stufen { unten, oben, mitte } (fein oder grob)
//   genau             "fein" (Stufen 0,1–5 m) oder "grob" (10 Klassen)
//   zaehlung          { daten, leer, fremd, ungleich }: wie viele Zellen
//                     Höhen haben, leer (keine Daten) sind, eine unbekannte
//                     Farbe hatten – und in wie vielen Zellen die 2 × 2
//                     Bildpunkte nicht gleich waren (normal 0; mehr heißt:
//                     Das Raster des Dienstes liegt anders als erwartet. Die
//                     Höhen gelten trotzdem – je Zelle der linke obere
//                     Bildpunkt.)
// Zelle (x, y) liegt bei Index y · spalten + x; ihre Mitte ist
// ost = west + (x + 0,5) · zelle, nord = nord − (y + 0,5) · zelle.
export function gitterAusBild(bild, rahmen, { nurGrob = false } = {}) {
  const { spalten, zeilen } = rahmen;
  const breite = spalten * BILDPUNKTE_JE_ZELLE;
  const hoehe = zeilen * BILDPUNKTE_JE_ZELLE;
  if (!bild || bild.breite !== breite || bild.hoehe !== hoehe) {
    throw new HoehenFehler("bild-lesen", `Das Höhenbild hat die falsche Größe (${bild && bild.breite} × ${bild && bild.hoehe} statt ${breite} × ${hoehe} Bildpunkte).`);
  }
  const n = spalten * zeilen;

  // Erst je Zelle ein Bildpunkt: der linke obere ihres Blocks.
  const { rgba: px, ungleich } = zellenAusBild(bild, spalten, zeilen);

  // Erster Versuch: unsere feinen Farben (nicht beim sicheren Standardbild).
  let daten = 0, leer = 0, fremd = 0;
  if (!nurGrob) {
    const fein = new Uint8Array(n).fill(KEINE_DATEN);
    for (let k = 0; k < n; k++) {
      const a = px[4 * k + 3];
      if (a === 0) { leer++; continue; }
      if (a !== 255) { fremd++; continue; } // halb durchsichtig: gemischt
      const s = stufeAusFarbe(px[4 * k], px[4 * k + 1], px[4 * k + 2]);
      if (s < 0) { fremd++; continue; }
      fein[k] = s;
      daten++;
    }
    if (fremd <= (daten + fremd) * ANTEIL_FREMD_ERLAUBT) {
      return baueGitter(rahmen, fein, FEINE_STUFEN, "fein", { daten, leer, fremd, ungleich });
    }
  }

  // Zweiter Versuch (beim sicheren Standardbild der einzige): die Farben des
  // Standardbilds.
  const grob = new Uint8Array(n).fill(KEINE_DATEN);
  let gDaten = 0, gLeer = 0, gFremd = 0;
  for (let k = 0; k < n; k++) {
    const a = px[4 * k + 3];
    if (a === 0) { grob[k] = 0; gLeer++; continue; } // unter 1 m – oder keine Daten
    if (a !== 255) { gFremd++; continue; }
    const s = grobeStufeAusFarbe(px[4 * k], px[4 * k + 1], px[4 * k + 2]);
    if (s < 0) { gFremd++; continue; }
    grob[k] = s;
    gDaten++;
  }
  if (gFremd <= (gDaten + gFremd) * ANTEIL_FREMD_ERLAUBT) {
    return baueGitter(rahmen, grob, GROBE_STUFEN, "grob", { daten: gDaten + gLeer, leer: 0, fremd: gFremd, ungleich });
  }
  // Der Anteil fremder Farben in der Meldung: beim Bild, das unsere Farben
  // tragen sollte, aus dem ersten Versuch – beim sicheren Standardbild aus
  // dem zweiten.
  const anteil = nurGrob
    ? Math.round((1000 * gFremd) / Math.max(1, gDaten + gFremd)) / 10
    : Math.round((1000 * fremd) / Math.max(1, daten + fremd)) / 10;
  throw new HoehenFehler("farben", `Das Höhenbild hat unbekannte Farben (${anteil.toLocaleString("de-DE")} % der Zellen).`);
}

// Je 2 × 2 Bildpunkte zu einer Zelle: Die Zelle bekommt die Farbe ihres
// linken oberen Bildpunkts. Dabei zählen wir die Blöcke, in denen nicht alle
// Bildpunkte gleich sind. Rückgabe: { rgba (4 Werte je Zelle), ungleich }.
function zellenAusBild(bild, spalten, zeilen) {
  const px = bild.rgba;
  const je = BILDPUNKTE_JE_ZELLE; // Bildpunkte je Zelle und Richtung (2)
  const rgba = new Uint8ClampedArray(spalten * zeilen * 4);
  let ungleich = 0;
  for (let y = 0; y < zeilen; y++) {
    for (let x = 0; x < spalten; x++) {
      // Nummer des linken oberen Bildpunkts der Zelle im Bild
      const erster = y * je * bild.breite + x * je;
      // Sind die anderen Bildpunkte des Blocks gleich?
      let gleich = true;
      for (let dy = 0; dy < je; dy++) {
        for (let dx = 0; dx < je; dx++) {
          if (!gleicherBildpunkt(px, erster, erster + dy * bild.breite + dx)) gleich = false;
        }
      }
      if (!gleich) ungleich++;
      const k = 4 * (y * spalten + x);
      rgba[k] = px[4 * erster];
      rgba[k + 1] = px[4 * erster + 1];
      rgba[k + 2] = px[4 * erster + 2];
      rgba[k + 3] = px[4 * erster + 3];
    }
  }
  return { rgba, ungleich };
}

// Tragen zwei Bildpunkte (Nummern a und b) dasselbe? Zwei ganz
// durchsichtige gelten als gleich, auch wenn ihre (unsichtbare) Farbe
// verschieden ist – beide heißen „keine Daten“.
function gleicherBildpunkt(px, a, b) {
  const i = 4 * a, j = 4 * b;
  if (px[i + 3] === 0 && px[j + 3] === 0) return true;
  return px[i] === px[j] && px[i + 1] === px[j + 1] && px[i + 2] === px[j + 2] && px[i + 3] === px[j + 3];
}

// Baut das Gitter-Objekt aus den Stufen-Nummern.
function baueGitter(rahmen, stufe, stufen, genau, zaehlung) {
  const werte = new Float32Array(stufe.length);
  for (let k = 0; k < stufe.length; k++) {
    werte[k] = stufe[k] === KEINE_DATEN ? NaN : stufen[stufe[k]].mitte;
  }
  return {
    spalten: rahmen.spalten,
    zeilen: rahmen.zeilen,
    zelle: ZELLE_M,
    west: rahmen.west,
    sued: rahmen.sued,
    ost: rahmen.ost,
    nord: rahmen.nord,
    werte,
    stufe,
    stufen,
    genau,
    zaehlung,
  };
}

// -------------------------------------------------------------------------
// 9. Im Gitter nachschlagen
// -------------------------------------------------------------------------
// Die Zelle unter einem Punkt (Meter, EPSG:25832) – oder null außerhalb.
export function zelleBei(gitter, ost, nord) {
  const x = Math.floor((ost - gitter.west) / gitter.zelle);
  const y = Math.floor((gitter.nord - nord) / gitter.zelle);
  if (x < 0 || y < 0 || x >= gitter.spalten || y >= gitter.zeilen) return null;
  return { x, y };
}

// Die Mitte einer Zelle in Metern (EPSG:25832).
export const mitteDerZelle = (gitter, x, y) => [
  gitter.west + (x + 0.5) * gitter.zelle,
  gitter.nord - (y + 0.5) * gitter.zelle,
];

// Höhe über Boden an einem Punkt in Metern – NaN außerhalb oder ohne Daten.
export function hoeheBei(gitter, ost, nord) {
  const z = zelleBei(gitter, ost, nord);
  return z ? gitter.werte[z.y * gitter.spalten + z.x] : NaN;
}

// Die Stufe an einem Punkt: { unten, oben, mitte } – oder null.
export function stufeBei(gitter, ost, nord) {
  const z = zelleBei(gitter, ost, nord);
  if (!z) return null;
  const s = gitter.stufe[z.y * gitter.spalten + z.x];
  return s === KEINE_DATEN ? null : gitter.stufen[s];
}

// -------------------------------------------------------------------------
// 10. PNG lesen ohne Canvas (der erste Weg)
// -------------------------------------------------------------------------
// Ein kleiner PNG-Leser in reinem JavaScript. Er braucht keinen Canvas und
// läuft darum gleich im Browser und in Node (Einheitstests): derselbe Code
// an beiden Stellen. Und er sieht die Farben genau so, wie sie in der Datei
// stehen: ohne Farbverwaltung und ohne das Rauschen, das manche Browser im
// Privatmodus beim Zurücklesen eines Canvas hinzufügen (Schutz gegen
// „Fingerprinting“).
// Kann: Graustufen, RGB, Palette (1, 2, 4, 8 Bit), Grau+Alpha, RGBA, je
// 8 Bit, ohne Zeilensprung (Interlace) – das, was Kartendienste liefern.
// Braucht DecompressionStream (alle neueren Browser, Safari ab 16.4, Node
// ab 18).
// Rückgabe: { breite, hoehe, rgba } (rgba: Uint8ClampedArray).
const PNG_KENNUNG = [137, 80, 78, 71, 13, 10, 26, 10];

export async function pngZuRgba(daten) {
  const b = daten instanceof Uint8Array ? daten : new Uint8Array(daten);
  if (b.length < 8 || PNG_KENNUNG.some((z, i) => b[i] !== z)) {
    throw new HoehenFehler("bild-lesen", "Die Antwort ist kein PNG-Bild.");
  }
  // Die Datei besteht aus Abschnitten („Chunks“): Länge, Name, Inhalt, Prüfsumme.
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let breite = 0, hoehe = 0, tiefe = 0, farbtyp = -1, zeilensprung = 0;
  let palette = null, transparenz = null;
  const teile = [];
  for (let pos = 8; pos + 8 <= b.length; ) {
    const laenge = dv.getUint32(pos);
    const name = String.fromCharCode(b[pos + 4], b[pos + 5], b[pos + 6], b[pos + 7]);
    const inhalt = b.subarray(pos + 8, pos + 8 + laenge);
    if (name === "IHDR") {
      breite = dv.getUint32(pos + 8);
      hoehe = dv.getUint32(pos + 12);
      tiefe = b[pos + 16];
      farbtyp = b[pos + 17];
      zeilensprung = b[pos + 20];
    } else if (name === "PLTE") palette = inhalt;
    else if (name === "tRNS") transparenz = inhalt;
    else if (name === "IDAT") teile.push(inhalt);
    else if (name === "IEND") break;
    pos += 12 + laenge;
  }
  const kanaele = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[farbtyp];
  const erlaubt = farbtyp === 3 || farbtyp === 0 ? [1, 2, 4, 8].includes(tiefe) : tiefe === 8;
  if (!breite || !hoehe || !kanaele || !erlaubt || zeilensprung !== 0 || (farbtyp === 3 && !palette)) {
    throw new HoehenFehler("bild-lesen", `Diese PNG-Form wird nicht unterstützt (Farbtyp ${farbtyp}, ${tiefe} Bit, Zeilensprung ${zeilensprung}).`);
  }

  // Die Bilddaten sind mit „deflate“ gepackt (zlib-Format).
  let roh;
  try {
    roh = await entpacke(teile);
  } catch {
    throw new HoehenFehler("bild-lesen", "Die Bilddaten lassen sich nicht entpacken (PNG-Bild beschädigt).");
  }
  const bitsJePunkt = kanaele * tiefe;
  const zeilenBytes = Math.ceil((breite * bitsJePunkt) / 8);
  const abstand = Math.max(1, bitsJePunkt >> 3); // Bytes je Bildpunkt (für die Filter)
  if (roh.length < hoehe * (zeilenBytes + 1)) {
    throw new HoehenFehler("bild-lesen", "Das PNG-Bild ist unvollständig.");
  }

  // Jede Zeile beginnt mit der Nummer ihres Filters; den machen wir rückgängig.
  const bildpunkte = new Uint8Array(hoehe * zeilenBytes);
  for (let y = 0; y < hoehe; y++) {
    const filter = roh[y * (zeilenBytes + 1)];
    const von = y * (zeilenBytes + 1) + 1;
    const ziel = y * zeilenBytes;
    for (let i = 0; i < zeilenBytes; i++) {
      const links = i >= abstand ? bildpunkte[ziel + i - abstand] : 0;
      const oben = y > 0 ? bildpunkte[ziel - zeilenBytes + i] : 0;
      const obenLinks = y > 0 && i >= abstand ? bildpunkte[ziel - zeilenBytes + i - abstand] : 0;
      let vorhersage;
      if (filter === 0) vorhersage = 0;
      else if (filter === 1) vorhersage = links;
      else if (filter === 2) vorhersage = oben;
      else if (filter === 3) vorhersage = (links + oben) >> 1;
      else if (filter === 4) vorhersage = paeth(links, oben, obenLinks);
      else throw new HoehenFehler("bild-lesen", `Unbekannter PNG-Filter ${filter}.`);
      bildpunkte[ziel + i] = (roh[von + i] + vorhersage) & 255;
    }
  }

  // In RGBA umsetzen.
  const rgba = new Uint8ClampedArray(breite * hoehe * 4);
  const maske = (1 << tiefe) - 1;
  const probe = (zeile, x) => {
    if (tiefe === 8) return bildpunkte[zeile + x];
    const bit = x * tiefe;
    return (bildpunkte[zeile + (bit >> 3)] >> (8 - tiefe - (bit & 7))) & maske;
  };
  for (let y = 0; y < hoehe; y++) {
    const zeile = y * zeilenBytes;
    for (let x = 0; x < breite; x++) {
      const k = 4 * (y * breite + x);
      let r, g, bl, a = 255;
      if (farbtyp === 3) {
        const i = probe(zeile, x);
        r = palette[3 * i]; g = palette[3 * i + 1]; bl = palette[3 * i + 2];
        if (transparenz && i < transparenz.length) a = transparenz[i];
      } else if (farbtyp === 0) {
        const v = probe(zeile, x);
        r = g = bl = Math.round((v * 255) / maske);
        if (transparenz && transparenz.length >= 2 && v === ((transparenz[0] << 8) | transparenz[1])) a = 0;
      } else if (farbtyp === 2) {
        const p = zeile + 3 * x;
        r = bildpunkte[p]; g = bildpunkte[p + 1]; bl = bildpunkte[p + 2];
        if (transparenz && transparenz.length >= 6 && r === transparenz[1] && g === transparenz[3] && bl === transparenz[5]) a = 0;
      } else if (farbtyp === 4) {
        const p = zeile + 2 * x;
        r = g = bl = bildpunkte[p]; a = bildpunkte[p + 1];
      } else {
        const p = zeile + 4 * x;
        r = bildpunkte[p]; g = bildpunkte[p + 1]; bl = bildpunkte[p + 2]; a = bildpunkte[p + 3];
      }
      rgba[k] = r; rgba[k + 1] = g; rgba[k + 2] = bl; rgba[k + 3] = a;
    }
  }
  return { breite, hoehe, rgba };
}

// Der „Paeth“-Filter aus der PNG-Norm: nimmt den Nachbarn, der am besten passt.
function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  return pb <= pc ? b : c;
}

// Gepackte Daten (zlib/„deflate“) auspacken – mit dem Werkzeug, das Browser
// und Node mitbringen (DecompressionStream).
async function entpacke(teile) {
  const strom = new Blob(teile).stream().pipeThrough(new DecompressionStream("deflate"));
  return new Uint8Array(await new Response(strom).arrayBuffer());
}

// -------------------------------------------------------------------------
// 11. PNG lesen mit Canvas (nur im Browser, nur als Ersatz)
// -------------------------------------------------------------------------
// Der übliche Weg im Browser: Blob → createImageBitmap → Canvas →
// getImageData. Damit die Farben exakt ankommen:
//  - colorSpaceConversion "none": keine Farbverwaltung (Farbprofil, Gamma).
//  - premultiplyAlpha "none": Transparenz nicht vorab einrechnen. (Der
//    Canvas rechnet sie intern trotzdem ein – bei Alpha 0 und 255 geht dabei
//    nichts verloren; halb durchsichtige Punkte zählen ohnehin als „keine
//    Daten“.)
//  - Bild 1:1 zeichnen, Glättung aus: kein Mischen von Nachbarn.
// In Chromium geprüft (beim Entwurf am 23.12.2026, mit Bildern zu 0,5 m je
// Bildpunkt); andere Browser nicht.
export async function bildZuRgba(blob) {
  const bitmap = await createImageBitmap(blob, { premultiplyAlpha: "none", colorSpaceConversion: "none" });
  const breite = bitmap.width, hoehe = bitmap.height;
  const leinwand =
    typeof OffscreenCanvas !== "undefined"
      ? new OffscreenCanvas(breite, hoehe)
      : Object.assign(document.createElement("canvas"), { width: breite, height: hoehe });
  const g = leinwand.getContext("2d", { willReadFrequently: true });
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, breite, hoehe);
  g.drawImage(bitmap, 0, 0);
  if (bitmap.close) bitmap.close();
  return { breite, hoehe, rgba: g.getImageData(0, 0, breite, hoehe).data };
}

// Ein Bild lesen – auf dem richtigen Weg:
//  1. Zuerst der eigene PNG-Leser (pngZuRgba): derselbe Code in Test und
//     Browser, ohne Farbverwaltung und ohne Rauschen.
//  2. Nur wenn der Browser kein DecompressionStream kennt (Safari vor 16.4),
//     über den Canvas (bildZuRgba).
// Scheitert der Weg, kommt ein HoehenFehler („bild-lesen“); ladeHoehen
// greift dann auf das Standardbild zurück.
export async function leseBild(bytes) {
  if (typeof DecompressionStream === "function") return pngZuRgba(bytes);
  try {
    return await bildZuRgba(new Blob([bytes], { type: "image/png" }));
  } catch {
    throw new HoehenFehler("bild-lesen", "Das Höhenbild lässt sich in diesem Browser nicht lesen.");
  }
}

// -------------------------------------------------------------------------
// 12. Laden (Netz)
// -------------------------------------------------------------------------
// Ein Fehler mit Grund (für die Anzeige und die Tests). Gründe, die
// ladeHoehen nach außen gibt:
//   kein-grundstueck  kein Umriss (oder ein leerer Ausschnitt)
//   zu-gross          mehr als 500 m je Seite samt Rand
//   nicht-erreichbar  weder das feine Bild noch das Standardbild kam an
//   abgebrochen       der Aufrufer hat abgebrochen (Option „signal“ – etwa,
//                     weil der Editor geschlossen wurde)
// Nur innen (sie führen zum Rückfall auf das Standardbild): adresse-zu-lang,
// netz, status, kein-bild, bild-lesen, farben.
export class HoehenFehler extends Error {
  constructor(grund, text) {
    super(text);
    this.name = "HoehenFehler";
    this.grund = grund;
  }
}

// Der Fehler, wenn der Aufrufer abgebrochen hat (Option „signal“).
const abgebrochen = () => new HoehenFehler("abgebrochen", "Die Abfrage der Höhen wurde abgebrochen.");

// Eine Adresse holen – mit Zeitgrenze für Antwort und Inhalt zusammen.
// holen: fetch (in Tests ein Nachbau). signal (freiwillig): bricht die
// Anfrage ab, sobald der Aufrufer abbricht (siehe ladeHoehen).
// Rückgabe: { typ, bytes }.
async function holeBytes(holen, adresse, wartezeit, signal) {
  if (signal && signal.aborted) throw abgebrochen();
  const abbruch = new AbortController();
  const uhr = setTimeout(() => abbruch.abort(), wartezeit);
  // Bricht der Aufrufer ab, bricht auch diese Anfrage ab – samt Inhalt.
  const vonAussen = () => abbruch.abort();
  if (signal) signal.addEventListener("abort", vonAussen, { once: true });
  try {
    let antwort;
    try {
      antwort = await holen(adresse, { signal: abbruch.signal });
    } catch (fehler) {
      if (signal && signal.aborted) throw abgebrochen();
      // Netzfehler, Zeitgrenze – oder eine Fehlerantwort des Dienstes ohne
      // CORS-Freigabe: Der Browser zeigt sie alle gleich („Failed to fetch“).
      throw new HoehenFehler("netz", abbruch.signal.aborted ? "Der Dienst antwortet nicht (Zeitgrenze)." : `Netzfehler: ${fehler && fehler.message}`);
    }
    if (!antwort.ok) throw new HoehenFehler("status", `Der Dienst antwortet mit Status ${antwort.status}.`);
    const typ = (antwort.headers && antwort.headers.get("content-type")) || "";
    let bytes;
    try {
      bytes = new Uint8Array(await antwort.arrayBuffer());
    } catch (fehler) {
      // (Bricht der Aufrufer ab, während der Inhalt noch kommt, ist das
      // kein Fehler des Dienstes.)
      if (signal && signal.aborted) throw abgebrochen();
      throw fehler;
    }
    return { typ, bytes };
  } finally {
    clearTimeout(uhr);
    if (signal) signal.removeEventListener("abort", vonAussen);
  }
}

// Ein Höhenbild holen und lesen. Bei Fehlern wirft sie einen HoehenFehler.
// optionen gehen an gitterAusBild (nurGrob beim Standardbild).
async function holeGitter(holen, adresse, rahmen, wartezeit, signal, optionen = {}) {
  const { typ, bytes } = await holeBytes(holen, adresse, wartezeit, signal);
  // Ein Fehler des Kartendienstes kommt als XML mit Status 200.
  if (!/^image\/png/i.test(typ)) {
    throw new HoehenFehler("kein-bild", `Der Dienst schickt kein Bild (${typ || "ohne Angabe"}).`);
  }
  return gitterAusBild(await leseBild(bytes), rahmen, optionen);
}

// Den Stand der Daten holen – oder null (das Datum ist nicht lebenswichtig).
async function holeStand(holen, dienst, punkt, wartezeit, signal) {
  try {
    const { bytes } = await holeBytes(holen, standAdresse(dienst, punkt), wartezeit, signal);
    return leseStand(new TextDecoder("utf-8").decode(bytes));
  } catch {
    return null;
  }
}

// -------------------------------------------------------------------------
// Die Höhen für ein Grundstück holen.
// parcels: die gewählten Flurstücke (mit „ring25832“).
// optionen:
//   dienst     Adresse des Höhen-Dienstes (Pflicht; NDOM_WMS_URL aus main.js)
//   rand       Meter um die Flurstücke (Standard 15)
//   holen      statt fetch (für Tests)
//   wartezeit  Millisekunden je Anfrage (Standard 20.000) – auf den Stand
//              der Daten höchstens WARTEZEIT_STAND_MS (5.000)
//   signal     (freiwillig) ein AbortSignal: Wird es ausgelöst – der Editor
//              schließt etwa, während noch gesucht wird –, brechen alle
//              Anfragen gleich ab, und ladeHoehen wirft einen HoehenFehler
//              „abgebrochen“ (ohne Rückfall auf das Standardbild: Es wird
//              ja nicht mehr gebraucht).
// Rückgabe: das Höhengitter (siehe gitterAusBild) und dazu
//   stand      { bdom, dgm, kachel } oder null (als Datum: standAlsDatum)
//   rueckfall  null – oder der Grund, warum nur die groben Klassen kamen
//   anfragen   wie viele Anfragen es brauchte (2, im Rückfall 3)
//
// Rückfall auf das Standardbild (10 grobe Klassen), wenn der feine Weg
// scheitert:
//  - Netzfehler oder Zeitgrenze, Status ≠ 200, Antwort ist kein PNG (etwa
//    eine Fehlermeldung des Dienstes, weil er den Farbstil nicht mehr
//    annimmt), oder das Bild lässt sich nicht lesen;
//  - mehr als 0,5 % der Zellen tragen keine unserer Farben.
// Die Antwort auf diese zweite Anfrage (ohne Farbstil) ist sicher das
// Standardbild; gitterAusBild liest sie darum gleich so (nurGrob): Ist dort
// alles durchsichtig, steht im Ausschnitt nichts über 1 m – Boden (0 m),
// nicht „keine Daten“.
// Hat der Dienst unseren Farbstil stillschweigend übergangen und gleich das
// Standardbild geschickt, erkennt gitterAusBild das an den Farben – dann
// braucht es keine zweite Anfrage. Scheitert auch das Standardbild, wirft
// ladeHoehen einen HoehenFehler („nicht-erreichbar“).
// -------------------------------------------------------------------------
export async function ladeHoehen(parcels, { dienst, rand = RAND_M, holen, wartezeit = WARTEZEIT_MS, signal } = {}) {
  // Fehlt die Adresse des Dienstes, sofort melden – vor jeder Anfrage.
  pruefeDienst(dienst);
  const hole = holen || ((adresse, init) => fetch(adresse, init));
  const ms = wartezeit > 0 ? wartezeit : WARTEZEIT_MS;
  // Hat der Aufrufer abgebrochen? (Dann ist alles Weitere überflüssig.)
  const abbruchPruefen = () => {
    if (signal && signal.aborted) throw abgebrochen();
  };
  abbruchPruefen();

  const rahmen = rahmenUm(parcels, rand);
  // Die Auskunft über den Stand läuft nebenher – mit eigener, kurzer
  // Zeitgrenze: Am Ende wird auf sie gewartet, und ein hängender Stand soll
  // die fertigen Höhen nicht bis zur vollen Wartezeit aufhalten.
  const standVersprechen = holeStand(hole, dienst, mitteVon(rahmen), Math.min(ms, WARTEZEIT_STAND_MS), signal);

  let gitter = null, grund = null, anfragen = 2;
  try {
    gitter = await holeGitter(hole, hoehenAdresse(rahmen, { dienst }), rahmen, ms, signal);
  } catch (fehler) {
    grund = fehler;
  }
  abbruchPruefen();
  if (!gitter) {
    anfragen++;
    try {
      // Ohne Farbstil kommt das Standardbild – und nur das (nurGrob).
      gitter = await holeGitter(hole, hoehenAdresse(rahmen, { dienst, stil: null }), rahmen, ms, signal, { nurGrob: true });
    } catch {
      abbruchPruefen();
      throw new HoehenFehler("nicht-erreichbar", "Das Höhenmodell des Landes ist gerade nicht zu erreichen. Bitte später noch einmal versuchen.");
    }
  }
  gitter.rueckfall = grund ? grund.message : gitter.genau === "grob" ? "Der Dienst hat den Farbstil nicht angewandt." : null;
  gitter.stand = await standVersprechen;
  abbruchPruefen();
  gitter.anfragen = anfragen;
  return gitter;
}
