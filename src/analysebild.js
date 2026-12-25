// =========================================================================
// Grünriss – Luftbild für die Analyse holen und lesen (Schritt 4)
// -------------------------------------------------------------------------
// Rasen, Terrassen und Wege (flaechen.js) und der Zauberstab (zauberstab.js)
// rechnen mit dem aktuellen Luftbild des Landes – nicht mit den Kacheln der
// Karte (die sind JPEG, verlustbehaftet und in Web-Mercator), sondern mit
// einem eigenen Ausschnitt um das Grundstück:
//
//   - Farbbild    Ebene „nw_dop_rgb“ des Dienstes „wms_nw_dop“
//   - Infrarotbild Ebene „nw_dop_cir“ desselben Dienstes. Seine Kanäle:
//                 Rot = Nahes Infrarot, Grün = Rot, Blau = Grün. Pflanzen
//                 werfen viel Nahes Infrarot zurück – daran erkennt man
//                 Rasen auch dort, wo er im Farbbild graubraun aussieht.
//                 Beim selben Flug sind Grün und Blau des Infrarotbilds
//                 bitgleich zu Rot und Grün des Farbbilds (gemessen, siehe
//                 Bauplan) – daran prüft deckenSich, ob beide Bilder genau
//                 übereinanderliegen.
//   - Flugdatum   Ebene „nw_dop_utm_info“ (wie die Luftbild-Zeile), je
//                 Luftbild-Kachel des Landes (1 km × 1 km) im Ausschnitt
//
// Beide Bilder kommen mit genau demselben Rahmen und als PNG (verlustfrei –
// nur so lässt sich „bitgleich“ prüfen), 0,15 m je Bildpunkt auf einem
// festen Gitter (Vielfache von 0,15 m in UTM). So hat jede Anfrage dasselbe
// Bildpunkt-Raster, und ein Ausschnitt mit 400.000 Bildpunkten ist genau
// 9.000 m² groß (etwa 95 m × 95 m samt Rand) – größere Grundstücke rechnet
// Grünriss nicht (Entscheidung aus der Bauplan-Prüfung).
//
// Was diese Datei macht:
//   rahmenFuerBild   der Ausschnitt um die Flurstücke (+ 15 m Rand)
//   bildAdresse      die Anfrage für ein Bild
//   kachelnImRahmen  die Luftbild-Kacheln im Ausschnitt (für das Flugdatum)
//   leseFlugdatum    das Flugdatum aus der Antwort des Dienstes
//   deckenSich       liegen Farb- und Infrarotbild genau übereinander?
//   ladeAnalysebild  alles holen (mit Zeitgrenze und Abbruch)
//   analyseRaster    aus Bildern, Höhen und Kataster das Raster, mit dem
//                    flaechen.js und zauberstab.js rechnen
//   fenster          ein Ausschnitt davon (60 m × 60 m für den Zauberstab)
//   neueAblage       je Editor-Sitzung: jedes Bild (und die Höhen) nur
//                    einmal holen
//
// Bis auf ladeAnalysebild (Netz) ist alles reines Rechnen ohne Karte und
// Oberfläche; die Tests laufen in Node mit nachgestellten Antworten
// (tests/analysebild.test.mjs, künstliche Bilder aus
// tests/luftbild-kuenstlich.mjs).
//
// Koordinaten: UTM-Meter (EPSG:25832), Punkte [ost, nord]. Bildpunkt (i, j)
// eines Rahmens: Spalte i nach Osten, Zeile j nach Süden; seine Mitte liegt
// bei [west + (i + 0,5) · 0,15, nord − (j + 0,5) · 0,15].
// =========================================================================

import proj4 from "proj4";
import { EBENE_INFO_AKTUELL, infoAdresse, leseFluege, aktuellesFlugdatum, leseDatum, istSommer } from "./luftbild.js";
import { RAND_M as RAND_HOEHEN_M, HoehenFehler, leseBild, ladeHoehen as ladeHoehenVomDienst } from "./hoehen.js";
import { warumLeer } from "./erkennung.js";
import { fuelleRing } from "./umriss.js";
// (messen.js legt beim Import die Definition von EPSG:25832 für proj4 an –
// gebraucht für Objekte des Plans, siehe utmRingeAus.)
import "./messen.js";

// -------------------------------------------------------------------------
// 1. Einstellungen
// -------------------------------------------------------------------------
// Die drei Ebenen des Dienstes „wms_nw_dop“ (Adresse in main.js).
export const EBENE_FARBE = "nw_dop_rgb";
export const EBENE_INFRAROT = "nw_dop_cir";
export const EBENE_INFO = EBENE_INFO_AKTUELL; // „nw_dop_utm_info“

// Ein Bildpunkt ist 15 cm groß (Festlegung A im Bauplan): Ein 0,8 m
// schmaler Weg ist dann gut 5 Bildpunkte breit; feiner (0,1 m wie das
// Luftbild selbst) kostete das 2,25-Fache an Daten und Rechenzeit.
// Gerechnet wird in ganzen 15-cm-Schritten („k“) – ohne Rundungsreste.
export const BILDPUNKT_CM = 15;
export const BILDPUNKT_M = BILDPUNKT_CM / 100;

// Rand um die Flurstücke in Metern: derselbe wie bei den Höhen. Über
// Garten + 15 m Rand wird auch die Grün-Schwelle bestimmt (flaechen.js).
export const RAND_M = RAND_HOEHEN_M;

// Höchstens so viele Bildpunkte im Ausschnitt (Entscheidung aus der
// Bauplan-Prüfung): 400.000 · 0,15² = 9.000 m², etwa 95 m × 95 m samt Rand.
export const MAX_BILDPUNKTE = 400000;

// So lange (Millisekunden) warten wir höchstens auf ein Bild – wie bei den
// Höhen (hoehen.js).
export const WARTEZEIT_MS = 20000;
// … und höchstens so lange auf das Flugdatum – so lange wie die
// Luftbild-Zeile (luftbildzeile.js). Für Teil B entscheidet es viel: Fehlt
// es, ist jeder Rasen einzeln zu prüfen (kein „Alle übernehmen“). (Vorher
// 5 s wie der Stand der Höhen – bei langsamem Netz fehlte das Datum dann,
// während die Zeile es zeigte.) Ist die Wartezeit insgesamt kürzer, gilt
// die. Wer das Datum schon kennt (die Zeile), gibt es mit (bekannteDaten).
export const WARTEZEIT_INFO_MS = 15000;

// Wann liegen Farb- und Infrarotbild genau übereinander (deckenSich)?
//   toleranz   so weit dürfen Infrarot-Grün und Farb-Rot (und Infrarot-Blau
//              und Farb-Grün) auseinanderliegen: Erwartet ist bitgleich; 2
//              Werte (von 255) Spiel für eine Rundung beim Dienst.
//   anteilMin  so viele der Bildpunkte müssen passen. Ein Versatz von nur
//              0,1 m drückt den Anteil weit darunter (im künstlichen Bild
//              gemessen, siehe Tests) – und schon 0,1 m ließen den Zauberstab
//              überlaufen.
//   suche      passen sie nicht: in ±2 Bildpunkten die beste ganzzahlige
//              Verschiebung suchen – nur als Auskunft für die Abstimmung an
//              echten Bildern; verschoben wird nichts.
export const DECKEN = Object.freeze({ toleranz: 2, anteilMin: 0.98, suche: 2 });

// Ein Bildpunkt, dessen Mittel aus Rot, Grün und Blau darunter liegt, gilt
// als Schatten. Beschattetes Pflaster (Mittel um 60) liegt darüber,
// beschattete Erde (um 35) darunter (Annahme aus den künstlichen Bildern).
// C11 an echten Bildern gemessen (Helligkeit der Punkte der Wahrheit,
// Median und 10–90 %): Coesfeld (April) Pflaster im Schatten 62 (50–73),
// Rasen im Schatten 54 (42–84) – über 45, wie angenommen; Roxel (Februar,
// tiefer Winterschatten) Pflaster im Schatten 39 (27–60) – darunter, nicht
// „um 60“. Die Grenze bleibt fest: Eine Grenze relativ zum Dunkelwert des
// Bilds (Coesfeld 40, Roxel 25) machte das beschattete Pflaster in Coesfeld
// zu „Schatten“ – und Schatten wird nie befestigt. Dass ein beschatteter
// oder dunstiger Bildpunkt nicht als Rasen durchgeht, regelt stattdessen
// das Infrarot über dem Dunkelwert (siehe dunkelwerte und STANDARD
// .rasenInfrarot in flaechen.js).
export const HELL_SCHATTEN = 45;

// Der Dunkelwert eines Bilds je Kanal: das Quantil DUNKEL_QUANTIL (0,5 %)
// aller deckenden Bildpunkte – so dunkel ist das Dunkelste im Bild (tiefer
// Schatten). Er ist nicht 0: Streulicht der Luft (Dunst) und die
// Bearbeitung beim Land heben jeden Kanal etwas an, und zwar nicht in jedem
// Kanal gleich. Gemessen (C11): Coesfeld (April) Rot 42, Grün 38, Blau 27,
// Infrarot 54; Roxel (Februar) Rot 10, Grün 24, Blau 39, Infrarot 21. Wo ein
// Bildpunkt kaum heller ist als der Dunkelwert, sagt das Verhältnis der
// Kanäle (der NDVI) nichts mehr – in Roxel hat ein Bildpunkt am Dunkelwert
// einen NDVI von (21 − 10) / (21 + 10) = 0,35, „grüner“ als Rasen.
export const DUNKEL_QUANTIL = 0.005;

// dunkelwerte(r, g, b, nir, gueltig) → { r, g, b, nir, zahl }
// Die Dunkelwerte (siehe DUNKEL_QUANTIL) der deckenden Bildpunkte; nir null
// ohne Infrarot, alle null ohne einen deckenden Bildpunkt. Über ein
// Histogramm je Kanal (256 Fächer) – schnell, ohne Sortieren.
export function dunkelwerte(r, g, b, nir, gueltig, quantil = DUNKEL_QUANTIL) {
  const hR = new Uint32Array(256), hG = new Uint32Array(256), hB = new Uint32Array(256), hN = nir ? new Uint32Array(256) : null;
  let zahl = 0;
  // (Je Kanal ein eigenes Histogramm, ohne Schleife über die Kanäle – so
  // kostet es auch beim größten Rahmen nur wenige Millisekunden.)
  for (let k = 0; k < r.length; k++) {
    if (!gueltig[k]) continue;
    zahl++;
    hR[r[k]]++; hG[g[k]]++; hB[b[k]]++;
  }
  if (hN) for (let k = 0; k < nir.length; k++) if (gueltig[k]) hN[nir[k]]++;
  const hist = [hR, hG, hB, hN];
  const quantilVon = (h) => {
    if (!h || !zahl) return null;
    const ziel = quantil * zahl;
    let summe = 0;
    for (let v = 0; v < 256; v++) {
      summe += h[v];
      if (summe > ziel) return v;
    }
    return 255;
  };
  return { r: quantilVon(hist[0]), g: quantilVon(hist[1]), b: quantilVon(hist[2]), nir: quantilVon(hist[3]), zahl };
}

// -------------------------------------------------------------------------
// 2. Fehler
// -------------------------------------------------------------------------
// Ein Fehler mit Grund (wie HoehenFehler). Nach außen gibt ladeAnalysebild:
//   kein-grundstueck  kein Umriss (oder ein leerer Ausschnitt)
//   zu-gross          mehr als MAX_BILDPUNKTE Bildpunkte im Ausschnitt
//   abgebrochen       das Abbruch-Signal kam (vorher: keine einzige Anfrage)
//   nicht-erreichbar  das Farbbild kam nicht (der Grund steht in „ursache“)
// Nur innen (in „ursache“): netz, status, kein-bild, bild-lesen, groesse.
export class AnalyseFehler extends Error {
  constructor(grund, text, ursache = null) {
    super(text);
    this.name = "AnalyseFehler";
    this.grund = grund;
    this.ursache = ursache;
  }
}
const abgebrochen = () => new AnalyseFehler("abgebrochen", "Das Laden des Luftbilds wurde abgebrochen.");

// Die Adresse des Dienstes kommt von außen (main.js). Fehlt sie, ist das ein
// Fehler im Programm – ein gewöhnlicher Fehler, sofort, vor jeder Anfrage
// (wie in hoehen.js).
function pruefeDienst(dienst) {
  if (typeof dienst !== "string" || dienst.trim() === "") {
    throw new Error("analysebild.js: Die Adresse des Luftbild-Dienstes fehlt (Option „dienst“, steht oben in main.js).");
  }
  return dienst;
}

// -------------------------------------------------------------------------
// 3. Der Ausschnitt
// -------------------------------------------------------------------------
// Rahmen um alle Flurstücke plus Rand, nach außen auf das 0,15-m-Gitter.
// parcels: die Flurstücke mit „ring25832“ ([[ost, nord], …] in Metern).
// Rückgabe:
//   { west, sued, ost, nord,       Meter (EPSG:25832), Vielfache von 0,15
//     k: { west, sued, ost, nord }, dieselben Ränder in ganzen 15-cm-Schritten
//     breite, hoehe, bildpunkte }  Größe in Bildpunkten
// Wirft AnalyseFehler „kein-grundstueck“ (kein Umriss) und „zu-gross“ –
// immer vor jeder Anfrage.
export function rahmenFuerBild(parcels, rand = RAND_M) {
  let west = Infinity, sued = Infinity, ost = -Infinity, nord = -Infinity;
  for (const p of parcels || []) {
    for (const q of (p && p.ring25832) || []) {
      if (!Array.isArray(q) || !Number.isFinite(q[0]) || !Number.isFinite(q[1])) continue;
      if (q[0] < west) west = q[0];
      if (q[0] > ost) ost = q[0];
      if (q[1] < sued) sued = q[1];
      if (q[1] > nord) nord = q[1];
    }
  }
  if (!Number.isFinite(west)) {
    throw new AnalyseFehler("kein-grundstueck", "Für das Luftbild fehlt der Umriss des Grundstücks.");
  }
  const r = Math.max(0, Number(rand) || 0);
  // Erst auf ganze Millimeter (so genau misst das Kataster), dann auf ganze
  // 15-cm-Schritte nach außen: West und Süd abrunden, Ost und Nord aufrunden.
  const mm = (m) => Math.round(m * 1000);
  const schritt = BILDPUNKT_CM * 10; // 150 mm
  return rahmenAusSchritten({
    west: Math.floor(mm(west - r) / schritt),
    sued: Math.floor(mm(sued - r) / schritt),
    ost: Math.ceil(mm(ost + r) / schritt),
    nord: Math.ceil(mm(nord + r) / schritt),
  });
}

// Ein Rahmen aus seinen Rändern in ganzen 15-cm-Schritten (k). Prüft die
// Größe wie rahmenFuerBild.
export function rahmenAusSchritten(k) {
  const breite = k.ost - k.west, hoehe = k.nord - k.sued;
  if (!(Number.isInteger(breite) && Number.isInteger(hoehe) && breite > 0 && hoehe > 0)) {
    throw new AnalyseFehler("kein-grundstueck", "Der Ausschnitt für das Luftbild ist leer.");
  }
  const bildpunkte = breite * hoehe;
  if (bildpunkte > MAX_BILDPUNKTE) {
    const m2 = Math.round(MAX_BILDPUNKTE * BILDPUNKT_M * BILDPUNKT_M).toLocaleString("de-DE");
    throw new AnalyseFehler("zu-gross", `Das Grundstück ist zu groß für die Luftbild-Analyse (Ausschnitt samt Rand höchstens ${m2} m²).`);
  }
  const m = (z) => (z * BILDPUNKT_CM) / 100;
  return { west: m(k.west), sued: m(k.sued), ost: m(k.ost), nord: m(k.nord), k: { west: k.west, sued: k.sued, ost: k.ost, nord: k.nord }, breite, hoehe, bildpunkte };
}

// Ein Rand in Metern als Text mit zwei Nachkommastellen – aus den ganzen
// Schritten gerechnet, also ohne jeden Rundungsrest („450984.90“).
function alsText(schritte) {
  const cm = schritte * BILDPUNKT_CM;
  const ganz = Math.floor(cm / 100);
  return `${ganz}.${String(cm - ganz * 100).padStart(2, "0")}`;
}
export const bboxText = (rahmen) => [rahmen.k.west, rahmen.k.sued, rahmen.k.ost, rahmen.k.nord].map(alsText).join(",");

// -------------------------------------------------------------------------
// 4. Die Anfragen
// -------------------------------------------------------------------------
// Ein Bild des Ausschnitts (GetMap). WMS 1.1.1 mit SRS=EPSG:25832: BBOX ist
// West, Süd, Ost, Nord in Metern (wie in hoehen.js). PNG, durchsichtig, wo
// keine Daten sind – ein Bildpunkt mit Alpha unter 255 heißt „keine Daten“.
// ebene: EBENE_FARBE oder EBENE_INFRAROT; dienst: die Adresse (ohne „?“).
export function bildAdresse(rahmen, ebene, { dienst } = {}) {
  return (
    `${pruefeDienst(dienst)}?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=${ebene}&STYLES=` +
    `&SRS=EPSG:25832&BBOX=${bboxText(rahmen)}&WIDTH=${rahmen.breite}&HEIGHT=${rahmen.hoehe}` +
    `&FORMAT=image/png&TRANSPARENT=TRUE`
  );
}

// Die Luftbild-Kachel des Landes (1 km × 1 km), in der ein Punkt liegt –
// derselbe Schlüssel wie in luftbildzeile.js („451_5744“).
export const kachelVon = ([o, n]) => `${Math.floor(o / 1000)}_${Math.floor(n / 1000)}`;

// Die Jahreszeit eines Flugdatums („JJJJ-MM-TT“): "sommer" (Mai bis
// September – mit Laub, wie istSommer in luftbild.js), "winter" (sonst)
// oder "unbekannt" (kein gültiges Datum). (flaechen.js gibt sie unter
// demselben Namen weiter.)
export function jahreszeitVon(datum) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(datum || ""));
  if (!m) return "unbekannt";
  const d = leseDatum(`${m[3]}.${m[2]}.${m[1]}`);
  if (!d) return "unbekannt";
  return istSommer(d) ? "sommer" : "winter";
}

// Die Luftbild-Kacheln (Schlüssel wie kachelVon), die ein Kasten
// [west, süd, ost, nord] (UTM) berührt – höchstens ein paar.
export function kachelnImKasten([w, s, o, n]) {
  const liste = [];
  for (let y = Math.floor(s / 1000); y <= Math.floor(n / 1000); y++) {
    for (let x = Math.floor(w / 1000); x <= Math.floor(o / 1000); x++) liste.push(`${x}_${y}`);
  }
  return liste;
}

// Die Kacheln, die der Ausschnitt berührt (höchstens 4: keine Seite ist
// länger als 1 km), je mit einem Punkt für die Frage nach dem Flugdatum:
// die Mitte des Teils der Kachel, der im Ausschnitt liegt.
// Rückgabe: [{ kachel: "451_5744", punkt: [ost, nord] }], von Südwest
// zeilenweise.
export function kachelnImRahmen(rahmen) {
  const liste = [];
  const kw = Math.floor(rahmen.west / 1000), ko = Math.ceil(rahmen.ost / 1000) - 1;
  const ks = Math.floor(rahmen.sued / 1000), kn = Math.ceil(rahmen.nord / 1000) - 1;
  for (let n = ks; n <= kn; n++) {
    for (let o = kw; o <= ko; o++) {
      const w = Math.max(rahmen.west, o * 1000), e = Math.min(rahmen.ost, (o + 1) * 1000);
      const s = Math.max(rahmen.sued, n * 1000), nn = Math.min(rahmen.nord, (n + 1) * 1000);
      liste.push({ kachel: `${o}_${n}`, punkt: [(w + e) / 2, (s + nn) / 2] });
    }
  }
  return liste;
}

// Die Frage nach dem Flugdatum an einem Punkt (GetFeatureInfo) – gebaut von
// luftbild.js, wie für die Luftbild-Zeile.
export const infoAdresseFuer = (dienst, punkt) => infoAdresse(pruefeDienst(dienst), EBENE_INFO, punkt, 5);

// Das Flugdatum aus der Antwort: „JJJJ-MM-TT“ – oder null. Nur eine echte
// Auskunft des Dienstes zählt (ein GML „msGMLOutput“, vollständig); eine
// Fehlermeldung (oft mit Status 200) oder eine abgeschnittene Antwort nicht.
export function leseFlugdatum(text) {
  const t = String(text || "");
  if (!/<msGMLOutput[\s>]/.test(t) || !/<\/msGMLOutput>/.test(t)) return null;
  const d = aktuellesFlugdatum(leseFluege(t));
  if (!d) return null;
  const zwei = (z) => String(z).padStart(2, "0");
  return `${d.jahr}-${zwei(d.monat)}-${zwei(d.tag)}`;
}

// Der Kasten um alle Flurstücke (ohne Rand) [west, süd, ost, nord] – oder
// null.
function kastenDerFlurstuecke(parcels) {
  let w = Infinity, s = Infinity, o = -Infinity, n = -Infinity;
  for (const p of parcels || []) {
    for (const q of (p && p.ring25832) || []) {
      if (!Array.isArray(q) || !Number.isFinite(q[0]) || !Number.isFinite(q[1])) continue;
      w = Math.min(w, q[0]); o = Math.max(o, q[0]);
      s = Math.min(s, q[1]); n = Math.max(n, q[1]);
    }
  }
  return Number.isFinite(w) ? [w, s, o, n] : null;
}
// Die Mitte des Grundstücks (Mitte des Rahmens um alle Flurstücke, ohne
// Rand) – wie die Luftbild-Zeile. Ihr Flugdatum ist „das“ Flugdatum.
function mitteDerFlurstuecke(parcels) {
  const k = kastenDerFlurstuecke(parcels);
  return k ? [(k[0] + k[2]) / 2, (k[1] + k[3]) / 2] : null;
}

// -------------------------------------------------------------------------
// 5. Liegen beide Bilder genau übereinander?
// -------------------------------------------------------------------------
// deckenSich(rgb, cir, einstellungen = DECKEN) →
//   { decken, anteil, versatz, anteilVersatz, grund }
// rgb, cir: { breite, hoehe, rgba } (rgba: 4 Werte je Bildpunkt, Zeile für
// Zeile von Nordwest). Verglichen wird an allen Bildpunkten, die in beiden
// Bildern deckend sind (Alpha 255): Infrarot-Grün mit Farb-Rot und
// Infrarot-Blau mit Farb-Grün, je höchstens „toleranz“ auseinander.
//   anteil         so viele der Bildpunkte passen (0 … 1)
//   decken         anteil ≥ anteilMin
//   versatz        [dx, dy] in Bildpunkten: Passen sie nicht, die beste
//                  ganzzahlige Verschiebung in ±suche Bildpunkten – das
//                  Infrarotbild zeigt an (x, y), was das Farbbild an
//                  (x + dx, y + dy) zeigt (dx nach Osten, dy nach Süden).
//                  Passen sie: [0, 0]. Nur zur Auskunft – verschoben wird
//                  nichts; ohne Infrarot rechnet Grünriss dann mit dem
//                  Farbbild allein.
//   anteilVersatz  der Anteil bei dieser Verschiebung
//   grund          null – oder warum nicht: "kein-infrarot", "groesse"
//                  (verschieden groß), "keine-daten" (nichts deckend),
//                  "abweichung"
export function deckenSich(rgb, cir, einstellungen = DECKEN) {
  const E = { ...DECKEN, ...einstellungen };
  const nein = (grund) => ({ decken: false, anteil: 0, versatz: null, anteilVersatz: 0, grund });
  if (!rgb || !cir) return nein("kein-infrarot");
  if (rgb.breite !== cir.breite || rgb.hoehe !== cir.hoehe) return nein("groesse");
  const anteil = anteilGleich(rgb, cir, 0, 0, E.toleranz);
  if (anteil === null) return nein("keine-daten");
  if (anteil >= E.anteilMin) return { decken: true, anteil, versatz: [0, 0], anteilVersatz: anteil, grund: null };
  let best = { dx: 0, dy: 0, anteil };
  for (let dy = -E.suche; dy <= E.suche; dy++) {
    for (let dx = -E.suche; dx <= E.suche; dx++) {
      if (!dx && !dy) continue;
      const a = anteilGleich(rgb, cir, dx, dy, E.toleranz);
      if (a !== null && a > best.anteil) best = { dx, dy, anteil: a };
    }
  }
  return { decken: false, anteil, versatz: [best.dx, best.dy], anteilVersatz: best.anteil, grund: "abweichung" };
}

// Anteil der passenden Bildpunkte, wenn Infrarot (x, y) mit Farbe
// (x + dx, y + dy) verglichen wird – oder null, wenn kein Paar deckend ist.
function anteilGleich(rgb, cir, dx, dy, toleranz) {
  const B = rgb.breite, H = rgb.hoehe, f = rgb.rgba, c = cir.rgba;
  let passt = 0, alle = 0;
  const y0 = Math.max(0, -dy), y1 = Math.min(H, H - dy);
  const x0 = Math.max(0, -dx), x1 = Math.min(B, B - dx);
  for (let y = y0; y < y1; y++) {
    let ic = 4 * (y * B + x0), ir = 4 * ((y + dy) * B + x0 + dx);
    for (let x = x0; x < x1; x++, ic += 4, ir += 4) {
      if (c[ic + 3] !== 255 || f[ir + 3] !== 255) continue;
      alle++;
      const a = c[ic + 1] - f[ir], b = c[ic + 2] - f[ir + 1];
      if (a <= toleranz && a >= -toleranz && b <= toleranz && b >= -toleranz) passt++;
    }
  }
  return alle ? passt / alle : null;
}

// -------------------------------------------------------------------------
// 6. Laden (Netz)
// -------------------------------------------------------------------------
// Eine Adresse holen – mit eigener Zeitgrenze für Antwort und Inhalt
// zusammen. Jede Anfrage hat ihren eigenen AbortController; er bricht ab,
// wenn die Zeit um ist ODER eines der übergebenen Signale abbricht. (Ohne
// AbortSignal.any – das fehlt in Safari vor 17.4.)
// Rückgabe: { typ, bytes } – oder ein AnalyseFehler („netz“, „status“,
// „abgebrochen“).
async function holeBytes(hole, adresse, wartezeit, signale) {
  const abbruch = new AbortController();
  let zeitUm = false;
  const uhr = setTimeout(() => { zeitUm = true; abbruch.abort(); }, wartezeit);
  const weg = [];
  for (const s of signale) {
    if (!s) continue;
    if (s.aborted) { abbruch.abort(); continue; }
    const f = () => abbruch.abort();
    s.addEventListener("abort", f, { once: true });
    weg.push(() => s.removeEventListener("abort", f));
  }
  const fehlerNachAbbruch = (fehler) =>
    zeitUm
      ? new AnalyseFehler("netz", "Der Luftbild-Dienst antwortet nicht (Zeitgrenze).")
      : abbruch.signal.aborted
        ? abgebrochen()
        : new AnalyseFehler("netz", `Netzfehler: ${fehler && fehler.message}`);
  try {
    if (abbruch.signal.aborted) throw abgebrochen();
    let antwort;
    try {
      antwort = await hole(adresse, { signal: abbruch.signal });
    } catch (fehler) {
      throw fehlerNachAbbruch(fehler);
    }
    if (!antwort.ok) throw new AnalyseFehler("status", `Der Luftbild-Dienst antwortet mit Status ${antwort.status}.`);
    const typ = (antwort.headers && antwort.headers.get("content-type")) || "";
    let bytes;
    try {
      bytes = new Uint8Array(await antwort.arrayBuffer());
    } catch (fehler) {
      throw fehlerNachAbbruch(fehler);
    }
    return { typ, bytes };
  } finally {
    clearTimeout(uhr);
    weg.forEach((f) => f());
  }
}

// Ein Bild holen und lesen. Fehler: AnalyseFehler („kein-bild“: keine PNG-
// Antwort, etwa eine Fehlermeldung des Dienstes mit Status 200;
// „bild-lesen“; „groesse“: nicht so groß wie angefragt).
async function holeBild(hole, adresse, rahmen, wartezeit, signale, zaehler) {
  zaehler.anfragen++;
  const { typ, bytes } = await holeBytes(hole, adresse, wartezeit, signale);
  zaehler.bytes += bytes.length;
  if (!/^image\/png/i.test(typ)) throw new AnalyseFehler("kein-bild", `Der Luftbild-Dienst schickt kein PNG-Bild (${typ || "ohne Angabe"}).`);
  let bild;
  try {
    bild = await leseBild(bytes); // der PNG-Leser aus hoehen.js (ohne Farbverwaltung)
  } catch (fehler) {
    throw new AnalyseFehler("bild-lesen", "Das Luftbild lässt sich nicht lesen.", fehler);
  }
  if (bild.breite !== rahmen.breite || bild.hoehe !== rahmen.hoehe) {
    throw new AnalyseFehler("groesse", `Das Luftbild hat die falsche Größe (${bild.breite} × ${bild.hoehe} statt ${rahmen.breite} × ${rahmen.hoehe} Bildpunkte).`);
  }
  return bild;
}

// Das Flugdatum einer Kachel holen – { kachel, datum } (datum null, wenn
// nichts Brauchbares kam; das Datum ist nicht lebenswichtig).
async function holeDatum(hole, dienst, kachel, wartezeit, signale, zaehler) {
  zaehler.anfragen++;
  try {
    const { bytes } = await holeBytes(hole, infoAdresseFuer(dienst, kachel.punkt), wartezeit, signale);
    zaehler.bytes += bytes.length;
    return { kachel: kachel.kachel, datum: leseFlugdatum(new TextDecoder("utf-8").decode(bytes)) };
  } catch {
    return { kachel: kachel.kachel, datum: null };
  }
}

// Ein gültiger Tag „JJJJ-MM-TT“?
const istTag = (t) => typeof t === "string" && jahreszeitVon(t) !== "unbekannt";

// einheitlichFuer(kacheln, kasten) → true/false (siehe flug.einheitlich
// unten): Stammen die bekannten Flugdaten der Kacheln, die den Kasten des
// Grundstücks berühren, aus derselben Jahreszeit? Ohne Kasten: alle Kacheln.
export function einheitlichFuer(kacheln, kasten) {
  const imGrund = kasten ? new Set(kachelnImKasten(kasten)) : null;
  const zeiten = new Set();
  for (const k of kacheln || []) {
    if (!k || (imGrund && !imGrund.has(k.kachel))) continue;
    const z = jahreszeitVon(k.datum);
    if (z !== "unbekannt") zeiten.add(z);
  }
  return zeiten.size <= 1;
}

// -------------------------------------------------------------------------
// ladeAnalysebild(parcels, { dienst, holen, signal, wartezeit, wartezeitInfo })
//   → Promise auf das Analysebild
// parcels    die gewählten Flurstücke (mit „ring25832“)
// dienst     Adresse des Dienstes „wms_nw_dop“ (Pflicht; aus main.js)
// holen      statt fetch (für Tests)
// signal     ein AbortSignal: Bricht es ab, endet das Laden mit „abgebrochen“
//            – ist es schon vorher abgebrochen, geht keine Anfrage hinaus
// wartezeit  Millisekunden je Bild (Standard 20.000); aufs Flugdatum höchstens
//            wartezeitInfo (Standard 15.000, wie die Luftbild-Zeile)
// bekannteDaten  freiwillig: schon bekannte Flugdaten je Kachel, etwa
//            { "451_5744": "2025-06-18" } aus der Luftbild-Zeile – für diese
//            Kacheln geht keine Anfrage hinaus (die Zeile hat schon gefragt;
//            Einbau C7). Nur gültige Tage zählen.
//
// Ablauf: Rahmen bestimmen (Fehler sofort, ohne Anfrage); dann gleichzeitig
// Farbbild, Infrarotbild und je Kachel das Flugdatum. Kommt das Farbbild
// nicht, endet alles mit „nicht-erreichbar“ (die übrigen Anfragen werden
// abgebrochen). Fehlt nur das Infrarotbild, ist cir null; fehlt das Datum,
// ist es null. Zum Schluss: deckenSich.
//
// Das Analysebild:
//   rahmen    wie rahmenFuerBild
//   rgb       { breite, hoehe, rgba } – rgba: Uint8ClampedArray, Zeile für
//             Zeile von Nordwest
//   cir       dasselbe fürs Infrarotbild – oder null
//   decken    das Ergebnis von deckenSich (ohne Infrarot: decken false,
//             grund "kein-infrarot")
//   flug      { datum, kacheln: [{ kachel, datum }], einheitlich }
//             datum: „JJJJ-MM-TT“ der Kachel unter der Mitte des
//             Grundstücks (wie die Luftbild-Zeile) oder null;
//             einheitlich: false, wenn die Kacheln, die das GRUNDSTÜCK
//             berühren, aus Flügen verschiedener Jahreszeit stammen (Sommer
//             – Mai bis September – und sonst). Der Rand zählt dafür nicht
//             (er dient nur der Grün-Schwelle), und zwei Sommerflüge an
//             verschiedenen Tagen sind kein Problem. (Vorher: schon zwei
//             verschiedene Tage irgendwo im Ausschnitt – dann war jeder
//             Rasen „gemischt“, auch wenn nur der Rand in der anderen Kachel
//             lag.) Ob ein einzelner Fund über zwei Flüge reicht, prüft
//             flaechenvorschlaege.js (gemischt).
//   anfragen  wie viele Anfragen hinausgingen; bytes: wie viele Bytes kamen
// -------------------------------------------------------------------------
export async function ladeAnalysebild(parcels, { dienst, holen, signal, wartezeit = WARTEZEIT_MS, wartezeitInfo = WARTEZEIT_INFO_MS, bekannteDaten = null } = {}) {
  pruefeDienst(dienst);
  const rahmen = rahmenFuerBild(parcels);
  if (signal && signal.aborted) throw abgebrochen();
  const hole = holen || ((adresse, init) => fetch(adresse, init));
  const ms = wartezeit > 0 ? wartezeit : WARTEZEIT_MS;
  const msInfo = Math.min(ms, wartezeitInfo > 0 ? wartezeitInfo : WARTEZEIT_INFO_MS);
  // Kommt das Farbbild nicht, braucht es den Rest nicht mehr.
  const rest = new AbortController();
  const signale = [signal, rest.signal];
  const zaehler = { anfragen: 0, bytes: 0 };
  const kacheln = kachelnImRahmen(rahmen);

  const farbe = holeBild(hole, bildAdresse(rahmen, EBENE_FARBE, { dienst }), rahmen, ms, signale, zaehler);
  farbe.catch(() => rest.abort());
  const infrarot = holeBild(hole, bildAdresse(rahmen, EBENE_INFRAROT, { dienst }), rahmen, ms, signale, zaehler);
  const bekannt = bekannteDaten && typeof bekannteDaten === "object" ? bekannteDaten : {};
  const daten = kacheln.map((k) =>
    istTag(bekannt[k.kachel]) ? Promise.resolve({ kachel: k.kachel, datum: bekannt[k.kachel] }) : holeDatum(hole, dienst, k, msInfo, signale, zaehler),
  );
  const [f, i, ...d] = await Promise.allSettled([farbe, infrarot, ...daten]);

  if (signal && signal.aborted) throw abgebrochen();
  if (f.status === "rejected") {
    throw new AnalyseFehler("nicht-erreichbar", "Das Luftbild ist gerade nicht abrufbar. Bitte später noch einmal versuchen.", f.reason);
  }
  const rgb = f.value;
  const cir = i.status === "fulfilled" ? i.value : null;
  const decken = cir ? deckenSich(rgb, cir) : { ...deckenSich(rgb, null), ursache: i.reason ? i.reason.grund || String(i.reason) : null };

  const jeKachel = d.map((x, n) => (x.status === "fulfilled" ? x.value : { kachel: kacheln[n].kachel, datum: null }));
  const mitte = mitteDerFlurstuecke(parcels);
  const unterDerMitte = mitte ? jeKachel.find((k) => k.kachel === kachelVon(mitte)) : null;
  const flug = { datum: unterDerMitte ? unterDerMitte.datum : null, kacheln: jeKachel, einheitlich: einheitlichFuer(jeKachel, kastenDerFlurstuecke(parcels)) };

  return { rahmen, rgb, cir, decken, flug, anfragen: zaehler.anfragen, bytes: zaehler.bytes };
}

// -------------------------------------------------------------------------
// 7. Das Raster für die Analyse
// -------------------------------------------------------------------------
// analyseRaster(bild, { gitter, grundstueck, gebaeude }) → Raster
//   bild         das Analysebild (ladeAnalysebild – oder der Generator der
//                Tests)
//   gitter       das Höhengitter aus hoehen.js (0,5-m-Zellen) – oder null
//   grundstueck  [Ring, …] die Flurstücke in UTM (ring25832)
//   gebaeude     [Ring, …] alle Gebäude des Katasters im Ausschnitt, auch
//                die der Nachbarn, ohne die unterirdischen (wie bei
//                erkenne in erkennung.js)
//   (Statt eines Rings geht auch ein Objekt mit „ring25832“ – etwa ein
//   Flurstück oder ein Gebäude aus bestand.js – oder eine Fläche des Plans
//   in Länge und Breite; siehe utmRingeAus. Kennt die Sitzung keine
//   Gebäude des Katasters, gehören die Gebäude des Plans hinein:
//   gebaeudeAusPlan in flaechenvorschlaege.js.)
//
// Das Raster (je Bildpunkt ein Wert, Zeile für Zeile von Nordwest):
//   breite, hoehe, bildpunkt (0,15), west, nord   Größe und Lage
//   r, g, b          Uint8Array: die Farben des Farbbilds
//   nir              Uint8Array: Nahes Infrarot – nur, wenn die Bilder sich
//                    decken (sonst null)
//   gruen            Float32Array: das Grünmaß – mit Infrarot der NDVI
//                    (NIR − R) / (NIR + R), sonst ExG = 2g − r − b aus den
//                    Farbanteilen (r = R / (R + G + B) usw.). ExG statt eines
//                    Grün-Rot-Verhältnisses, weil ein blauer Pool darin
//                    „grün“ aussähe.
//   gruenQuelle      "ndvi" oder "exg"
//   hell             Float32Array: (R + G + B) / 3
//   schatten         Uint8Array: 1, wo hell < HELL_SCHATTEN
//   ueberBoden       Float32Array: Höhe über dem Boden in m aus dem
//                    Höhengitter (die Zelle unter der Bildpunkt-Mitte),
//                    NaN = unbekannt; Werte unter 0 zählen als 0 (wie in
//                    erkennung.js). (Im Bauplan hieß das Feld „hoehe“ – das
//                    ist aber schon die Zahl der Zeilen.)
//   imGrund          Uint8Array: 1, wo die Mitte im Grundstück liegt
//   gebaeude         Uint8Array: 1, wo die Mitte in einem Gebäude liegt
//   gueltig          Uint8Array: 1, wo das Bild deckend ist (mit Infrarot:
//                    beide Bilder)
//   mitInfrarot, mitHoehen   ob nir bzw. ueberBoden Werte haben
//   dunkel           die Dunkelwerte des ganzen Bilds { r, g, b, nir, zahl }
//                    (siehe dunkelwerte; nir null ohne Infrarot) – auch in
//                    jedem Fenster und Ausschnitt die des ganzen Bilds
//   zuUtm([x, y]) → [ost, nord]    Rasterkoordinaten → UTM
//   zuPixel([ost, nord]) → [x, y]  UTM → Rasterkoordinaten (nicht gerundet)
// Rasterkoordinaten wie in umriss.js: Bildpunkt (i, j) ist das Quadrat
// [i, i + 1] × [j, j + 1].
// -------------------------------------------------------------------------
export function analyseRaster(bild, { gitter = null, grundstueck = [], gebaeude = [] } = {}) {
  const { rahmen, rgb, cir } = bild;
  const breite = rgb.breite, hoehe = rgb.hoehe, N = breite * hoehe;
  const bp = BILDPUNKT_M;
  const west = rahmen.west, nord = rahmen.nord;
  const mitInfrarot = !!(cir && bild.decken && bild.decken.decken && cir.breite === breite && cir.hoehe === hoehe);
  const r = new Uint8Array(N), g = new Uint8Array(N), b = new Uint8Array(N);
  const nir = mitInfrarot ? new Uint8Array(N) : null;
  const gruen = new Float32Array(N), hell = new Float32Array(N);
  const schatten = new Uint8Array(N), gueltig = new Uint8Array(N);
  const f = rgb.rgba, c = mitInfrarot ? cir.rgba : null;
  for (let k = 0, q = 0; k < N; k++, q += 4) {
    const R = f[q], G = f[q + 1], B = f[q + 2];
    r[k] = R; g[k] = G; b[k] = B;
    const summe = R + G + B;
    hell[k] = summe / 3;
    schatten[k] = summe < 3 * HELL_SCHATTEN ? 1 : 0;
    if (c) {
      const I = c[q];
      nir[k] = I;
      gruen[k] = I + R > 0 ? (I - R) / (I + R) : 0;
      gueltig[k] = f[q + 3] === 255 && c[q + 3] === 255 ? 1 : 0;
    } else {
      gruen[k] = summe > 0 ? (2 * G - R - B) / summe : 0;
      gueltig[k] = f[q + 3] === 255 ? 1 : 0;
    }
  }

  // Höhen: je Bildpunkt die 0,5-m-Zelle unter seiner Mitte. Erst je Spalte
  // und je Zeile nachschlagen, dann zusammensetzen (schnell).
  const ueberBoden = new Float32Array(N).fill(NaN);
  const mitHoehen = istGitter(gitter);
  if (mitHoehen) {
    const spalte = new Int32Array(breite), zeile = new Int32Array(hoehe);
    for (let i = 0; i < breite; i++) {
      const x = Math.floor((west + (i + 0.5) * bp - gitter.west) / gitter.zelle);
      spalte[i] = x >= 0 && x < gitter.spalten ? x : -1;
    }
    for (let j = 0; j < hoehe; j++) {
      const y = Math.floor((gitter.nord - (nord - (j + 0.5) * bp)) / gitter.zelle);
      zeile[j] = y >= 0 && y < gitter.zeilen ? y : -1;
    }
    for (let j = 0; j < hoehe; j++) {
      if (zeile[j] < 0) continue;
      const basis = zeile[j] * gitter.spalten;
      for (let i = 0; i < breite; i++) {
        if (spalte[i] < 0) continue;
        const v = gitter.werte[basis + spalte[i]];
        ueberBoden[j * breite + i] = Number.isFinite(v) ? (v > 0 ? v : 0) : NaN;
      }
    }
  }

  const zuUtm = ([x, y]) => [west + x * bp, nord - y * bp];
  const zuPixel = ([o, n]) => [(o - west) / bp, (nord - n) / bp];
  const imGrund = new Uint8Array(N), gebMaske = new Uint8Array(N);
  for (const ring of ringeAus(grundstueck)) fuelleRing(imGrund, breite, hoehe, ring.map(zuPixel));
  for (const ring of ringeAus(gebaeude)) fuelleRing(gebMaske, breite, hoehe, ring.map(zuPixel));

  return {
    breite, hoehe, bildpunkt: bp, west, nord,
    r, g, b, nir, gruen, gruenQuelle: mitInfrarot ? "ndvi" : "exg", hell, schatten, ueberBoden,
    imGrund, gebaeude: gebMaske, gueltig, mitInfrarot, mitHoehen, zuUtm, zuPixel,
    dunkel: dunkelwerte(r, g, b, nir, gueltig),
  };
}

// Ist das ein brauchbares Höhengitter (aus hoehen.js)?
function istGitter(g) {
  return !!(g && Number.isInteger(g.spalten) && g.spalten > 0 && Number.isInteger(g.zeilen) && g.zeilen > 0 && g.zelle > 0 &&
    Number.isFinite(g.west) && Number.isFinite(g.nord) && g.werte && g.werte.length === g.spalten * g.zeilen);
}

// utmRingeAus(liste) → [Ring in UTM]
// Ringe aus einer Liste, in der jeder Eintrag sein darf:
//   - ein Ring in UTM ([[ost, nord], …])
//   - ein Objekt mit „ring25832“ (ein Flurstück aus grundstueck.js, ein
//     Gebäude aus bestand.js)
//   - eine Fläche des Plans ({ art: "flaeche", coords: [[lng, lat], …] } –
//     etwa ein von Hand gezeichnetes Gartenhaus): Sie wird in UTM
//     umgerechnet. NEU (Prüfung): Vorher wurde sie still übergangen – ein
//     Tipp mit Typ Rasen mitten in einem gezeichneten Haus ging dann durch.
// Nur Punkte mit gültigen Zahlen, mindestens 3; leere Einträge (null)
// fallen weg. Alles andere (etwa ein Objekt mit nur „ring“ – ob dort Länge
// und Breite oder Meter stehen, ist nicht zu erkennen – oder ein Baum) ist
// ein Fehler im Programm: sofort und deutlich, statt still zu fehlen.
// (Auch flaechen.js und zauberstab.js nehmen diese Hilfe.)
const umrechnerUtm = proj4("EPSG:4326", "EPSG:25832");
export function utmRingeAus(liste) {
  const ringe = [];
  const gut = (ring) => ring.filter((q) => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1]));
  for (const x of Array.isArray(liste) ? liste : []) {
    if (x === null || x === undefined) continue;
    let roh = [];
    if (Array.isArray(x)) roh = [x];
    else if (Array.isArray(x.ring25832)) roh = [x.ring25832];
    else if (x.art === "flaeche" && (Array.isArray(x.coords) || Array.isArray(x.multi))) {
      const lngLat = Array.isArray(x.multi) ? x.multi.map((vieleck) => (Array.isArray(vieleck) ? vieleck[0] : null)).filter(Array.isArray) : [x.coords];
      roh = lngLat.map((ring) => gut(ring).map((q) => umrechnerUtm.forward([q[0], q[1]])));
    } else {
      throw new Error("analysebild.js: Ein Umriss ist weder ein Ring in UTM noch ein Objekt mit „ring25832“ noch eine Fläche des Plans (art „flaeche“ mit „coords“).");
    }
    for (const ring of roh) {
      const p = gut(ring);
      if (p.length >= 3) ringe.push(p);
    }
  }
  return ringe;
}
const ringeAus = utmRingeAus;

// fenster(raster, mitte, seiteM = 60) → Raster
// Derselbe Aufbau für einen Ausschnitt von seiteM × seiteM Metern um „mitte“
// ([ost, nord]) – am Rand des Rahmens beschnitten (nicht verschoben). Für den
// Zauberstab: Er rechnet nur in diesem Fenster (Entscheidung aus der
// Bauplan-Prüfung: 60 m × 60 m, gemessen gut 20 ms je Tipp). Die Werte sind
// Kopien. Dazu: versatz [x0, y0] – wo das Fenster im großen Raster beginnt.
// Liegt das Fenster ganz außerhalb: null.
export function fenster(raster, mitte, seiteM = 60) {
  const bp = raster.bildpunkt;
  const halb = Math.round(seiteM / bp / 2);
  const [px, py] = raster.zuPixel(mitte);
  const begrenze = (z, max) => Math.max(0, Math.min(max, z));
  const x0 = begrenze(Math.floor(px) - halb, raster.breite), x1 = begrenze(Math.floor(px) + halb, raster.breite);
  const y0 = begrenze(Math.floor(py) - halb, raster.hoehe), y1 = begrenze(Math.floor(py) + halb, raster.hoehe);
  if (x1 <= x0 || y1 <= y0) return null;
  const w = x1 - x0, h = y1 - y0;
  const kopie = (quelle) => {
    if (!quelle) return null;
    const ziel = new quelle.constructor(w * h);
    for (let y = 0; y < h; y++) ziel.set(quelle.subarray((y0 + y) * raster.breite + x0, (y0 + y) * raster.breite + x1), y * w);
    return ziel;
  };
  const west = raster.west + x0 * bp, nord = raster.nord - y0 * bp;
  return {
    breite: w, hoehe: h, bildpunkt: bp, west, nord,
    r: kopie(raster.r), g: kopie(raster.g), b: kopie(raster.b), nir: kopie(raster.nir),
    gruen: kopie(raster.gruen), gruenQuelle: raster.gruenQuelle, hell: kopie(raster.hell), schatten: kopie(raster.schatten),
    ueberBoden: kopie(raster.ueberBoden), imGrund: kopie(raster.imGrund), gebaeude: kopie(raster.gebaeude), gueltig: kopie(raster.gueltig),
    mitInfrarot: raster.mitInfrarot, mitHoehen: raster.mitHoehen, dunkel: raster.dunkel,
    zuUtm: ([x, y]) => [west + x * bp, nord - y * bp],
    zuPixel: ([o, n]) => [(o - west) / bp, (nord - n) / bp],
    versatz: [x0, y0],
  };
}

// -------------------------------------------------------------------------
// 8. Die Ablage je Editor-Sitzung
// -------------------------------------------------------------------------
// neueAblage({ laden, ladeHoehen, dienste, holen }) →
//   { bild(schluessel, parcels, { signal }),
//     hoehen(schluessel, parcels, { signal }),
//     vorhanden(schluessel), leere() }
// Teil A (Bäume …), Teil B (Rasen und Wege) und der Zauberstab brauchen
// dasselbe Luftbild und dieselben Höhen – geholt wird je Garten nur einmal
// (Festlegung J im Bauplan):
//   - Eine laufende Anfrage wird geteilt: Wer dasselbe noch einmal will,
//     wartet auf dieselbe Antwort.
//   - Was vollständig ankommt, wird gemerkt – ein Fehler nicht: Der
//     nächste Versuch fragt neu. Kam die Antwort nur halb (das Luftbild ohne
//     Infrarot oder ohne Flugdatum, die Höhen nur in groben Klassen …, siehe
//     LUECKENHAFT), gilt sie für alle, die gerade darauf warten; gemerkt
//     wird sie nicht.
//   - Bricht ein Wartender ab (sein signal), endet nur sein Warten (mit
//     „abgebrochen“). Erst wenn niemand mehr wartet, wird die Anfrage selbst
//     abgebrochen.
//   - vorhanden(schluessel) sagt sofort, was schon da ist: { bild, hoehen }
//     (null für das, was fehlt) – oder null, wenn noch nichts da ist.
//   - leere() bricht alles Laufende ab (alle Wartenden bekommen
//     „abgebrochen“) und vergisst alles; eine Antwort, die danach noch
//     ankommt, wird nicht mehr gemerkt.
// Die Ablage lebt genau eine Editor-Sitzung (öffnen: neueAblage, schließen:
// leere). Ein Luftbild braucht im Speicher gut 4 MB (Raster: mehr).
//   schluessel  der Garten – am besten schluesselFuer(parcels)
//   laden       statt ladeAnalysebild (für Tests)
//   ladeHoehen  statt ladeHoehen aus hoehen.js (für Tests)
//   dienste     { luftbild, hoehen } – die Adressen aus main.js
//   holen       statt fetch (für Tests) – geht an beide Lader
// Abbruch-Fehler tragen den Grund „abgebrochen“ – beim Luftbild als
// AnalyseFehler, bei den Höhen als HoehenFehler (so, wie ladeHoehen selbst
// einen Abbruch meldet: Der Editor aus Schritt 2 hält alles, was kein
// HoehenFehler ist, für einen Fehler im Programm). Andere Fehler kommen so,
// wie der Lader sie wirft.
// An ladeHoehen geht das Abbruch-Signal als Option „signal“ (der Neubau von
// Schritt 2 kennt sie: Abbruch ohne Rückfall aufs Standardbild) – und dazu
// ein „holen“, das jede seiner Anfragen beim Abbruch mit abbricht (für ein
// ladeHoehen, das „signal“ noch nicht kennt).
// -------------------------------------------------------------------------
export const schluesselFuer = (parcels) =>
  (parcels || []).map((p) => String(p && p.id)).sort().join("|");

// Fehlt etwas in dem, was ankam? Beim Luftbild: das Infrarotbild oder das
// Flugdatum. Bei den Höhen: Es sind nur die groben Klassen des
// Standardbilds, ihr Stand fehlt, oder für das Grundstück ist keine einzige
// Höhe dabei – ein ganz durchsichtiges Bild oder eine Lücke im Datenbestand,
// die gerade den Garten trifft. (Dafür gilt dieselbe Regel, nach der die
// Suche „nicht erreichbar“ sagt: warumLeer in erkennung.js. Vorher merkte
// sich die Ablage ein Bild, in dem nur ringsum Höhen stehen, und jeder
// weitere Versuch meldete wieder „nicht erreichbar“.) Damit wird in diesem
// Versuch gerechnet, so gut es geht – die Ablage merkt es sich aber nicht:
// Die Leiste rät ja zu einem zweiten „Automatisch ergänzen“, und das muss
// dann neu fragen (vorher blieb es bis „Schließen“ bei der halben Antwort –
// Fund der Abnahme von Schritt 4). Fehlt etwas dauerhaft (etwa das
// Flugdatum), fragt also jeder Knopfdruck neu.
//   parcels  die Flurstücke, für die gefragt wurde (mit ring25832)
const LUECKENHAFT = {
  bild: (b) => b.cir === null || (!!b.flug && !b.flug.datum),
  hoehen: (g, parcels) =>
    g.genau === "grob" || g.stand === null || warumLeer({ gitter: g, grundstueck: parcels.map((p) => p.ring25832) }) !== null,
};

export function neueAblage({ laden = ladeAnalysebild, ladeHoehen = ladeHoehenVomDienst, dienste = {}, holen = null } = {}) {
  let generation = 0;
  const gaerten = new Map(); // schluessel → { bild: Platz, hoehen: Platz }; Platz = { wert, lauf }
  const platz = (schluessel, art) => {
    if (!gaerten.has(schluessel)) gaerten.set(schluessel, { bild: { wert: null, lauf: null }, hoehen: { wert: null, lauf: null } });
    return gaerten.get(schluessel)[art];
  };

  // Der Abbruch-Fehler je Art: beim Luftbild ein AnalyseFehler, bei den
  // Höhen ein HoehenFehler (siehe oben).
  const abbruchFehler = (art) =>
    art === "hoehen" ? new HoehenFehler("abgebrochen", "Die Abfrage der Höhen wurde abgebrochen.") : abgebrochen();

  function hole(schluessel, art, parcels, starte, signal) {
    const abgebrochen = () => abbruchFehler(art);
    if (signal && signal.aborted) return Promise.reject(abgebrochen());
    const p = platz(schluessel, art);
    if (p.wert) return Promise.resolve(p.wert);
    if (!p.lauf) {
      const abbruch = new AbortController();
      const meineGeneration = generation;
      const lauf = { abbruch, wartende: 0, versprechen: null };
      lauf.versprechen = Promise.resolve()
        .then(() => starte(abbruch.signal))
        .then(
          (wert) => {
            if (p.lauf === lauf) p.lauf = null;
            if (meineGeneration === generation && !abbruch.signal.aborted && !LUECKENHAFT[art](wert, parcels)) p.wert = wert;
            if (abbruch.signal.aborted) throw abgebrochen();
            return wert;
          },
          (fehler) => {
            if (p.lauf === lauf) p.lauf = null;
            throw abbruch.signal.aborted ? abgebrochen() : fehler;
          },
        );
      p.lauf = lauf;
    }
    const lauf = p.lauf;
    lauf.wartende++;
    return new Promise((ja, nein) => {
      let fertig = false;
      const beiAbbruch = () => {
        if (fertig) return;
        fertig = true;
        lauf.wartende--;
        if (lauf.wartende === 0) {
          // Niemand wartet mehr: die Anfrage abbrechen – und sie gleich vom
          // Platz nehmen, damit ein neuer Aufrufer neu fragt, statt sich an
          // die abgebrochene zu hängen.
          lauf.abbruch.abort();
          if (p.lauf === lauf) p.lauf = null;
        }
        nein(abgebrochen());
      };
      if (signal) signal.addEventListener("abort", beiAbbruch, { once: true });
      lauf.versprechen.then(
        (wert) => {
          if (fertig) return;
          fertig = true;
          lauf.wartende--;
          if (signal) signal.removeEventListener("abort", beiAbbruch);
          ja(wert);
        },
        (fehler) => {
          if (fertig) return;
          fertig = true;
          lauf.wartende--;
          if (signal) signal.removeEventListener("abort", beiAbbruch);
          nein(fehler);
        },
      );
    });
  }

  return {
    bild(schluessel, parcels, { signal } = {}) {
      return hole(schluessel, "bild", parcels, (abbruchSignal) => laden(parcels, { dienst: dienste.luftbild, holen: holen || undefined, signal: abbruchSignal }), signal);
    },
    hoehen(schluessel, parcels, { signal } = {}) {
      return hole(schluessel, "hoehen", parcels, (abbruchSignal) => ladeHoehen(parcels, { dienst: dienste.hoehen, holen: mitAbbruch(holen, abbruchSignal), signal: abbruchSignal }), signal);
    },
    vorhanden(schluessel) {
      const g = gaerten.get(schluessel);
      if (!g || (!g.bild.wert && !g.hoehen.wert)) return null;
      return { bild: g.bild.wert || null, hoehen: g.hoehen.wert || null };
    },
    leere() {
      generation++;
      for (const g of gaerten.values()) for (const p of [g.bild, g.hoehen]) if (p.lauf) p.lauf.abbruch.abort();
      gaerten.clear();
    },
  };
}

// Ein „holen“ (wie fetch), dessen Anfragen auch abbrechen, wenn „signal“
// abbricht – zusätzlich zum Signal, das der Aufrufer selbst mitgibt (etwa
// die Zeitgrenze in hoehen.js). Die Anmeldungen bleiben bis zum Abbruch
// stehen: Auch das Lesen des Inhalts soll noch abbrechen können.
function mitAbbruch(holen, signal) {
  const hole = holen || ((adresse, init) => fetch(adresse, init));
  return (adresse, init = {}) => {
    if (signal.aborted) return Promise.reject(new DOMException("Abgebrochen", "AbortError"));
    const innen = new AbortController();
    const weiter = () => innen.abort();
    signal.addEventListener("abort", weiter, { once: true });
    if (init.signal) {
      if (init.signal.aborted) innen.abort();
      else init.signal.addEventListener("abort", weiter, { once: true });
    }
    return hole(adresse, { ...init, signal: innen.signal });
  };
}
