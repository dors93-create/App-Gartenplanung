// =========================================================================
// Grünriss – Sonnenkarte: vom Garten zu den Stufen (Schritt 5)
// -------------------------------------------------------------------------
// Diese Datei verbindet den Garten mit der Rechnung der Sonne:
//
//   Höhenmodell, Kataster, Plan → bereiteRaster → das Raster: Was steht wo,
//                                                 und wo wird die Sonne
//                                                 gebraucht?
//   Ort des Gartens             → tageFuer      → die Stichtage mit ihren
//                                                 Sonnenständen
//   (dazwischen rechnet schatten.js, gestartet von sonnenlauf.js)
//   Ergebnis                    → auswerten     → sonnig, halbschattig oder
//                                                 schattig je Stelle
//                               → stelle        → eine angetippte Stelle
//                               → objektSonne   → ein ganzes Beet, ein Rasen
//
// Das Raster hat Zellen von 0,5 m × 0,5 m, genau die des Höhenmodells. Je
// Zelle kennt Grünriss nur eine Zahl: wie hoch dort etwas über dem Boden
// steht. Was es ist, sagen erst das Kataster (Gebäude), der Plan (Gebäude,
// Gewächshäuser, Hecken) und die Form:
//
//   Gebäude       dicht bis zum Boden, ohne Stufe – samt 1 m Rand für den
//                 Dachüberstand
//   Gewächshaus   Glas: wirft keinen Schatten und bekommt eine Stufe
//   Hecke         dicht, gleich wie hoch – aus dem Plan oder an der Form
//                 erkannt: schmal und lang
//   Baum          ab 3 m Höhe: eine Krone, darunter ein Stammraum, durch den
//                 tiefe Sonne scheint
//   dicht         1 bis 3 m: Strauch, Mauer, Auto, Schuppen
//   Boden         darunter: Rasen, Beet, Terrasse
//
// Die Sonne wird am Boden gebraucht – unter einem Baum also unter der Krone –,
// auf einem hohen Beet, einem Strauch oder einer Hecke aber oben drauf: Dort
// wächst etwas, und niemand fragt nach dem Schatten in der Hecke.
//
// Gerechnet wird in Metern im Messnetz des Katasters (UTM, EPSG:25832),
// Punkte sind [Ost, Nord]. Diese Datei kennt weder Karte noch Oberfläche und
// macht keine Texte (die stehen in standorttexte.js); sie läuft auch in Node
// (tests/sonnenkarte.test.mjs). Die Buchstaben (A–Y) und Fragen (F1–F6)
// meinen den Bauplan von Schritt 5.
// =========================================================================

import { MAX_SEITE_ZELLEN, ZELLE_M, rahmenUm } from "./hoehen.js";
import { nachLngLat, nachUtm, teilstuecke } from "./messen.js";
import { STANDARD as SONNE, bezugsjahr, staendeDesTages, stichtage, tauAm } from "./sonne.js";
import { gruppeVon } from "./typen.js";

// -------------------------------------------------------------------------
// 1. Einstellungen
// -------------------------------------------------------------------------
// Alle Werte, an denen sich drehen lässt, jeder mit seinem Grund. (Was den
// Lauf der Sonne betrifft – Stichtage, Zeiträume, Laub –, steht in sonne.js.)
export const STANDARD = {
  // --- Der Ausschnitt ---
  // So weit um das Grundstück holt Grünriss Höhen und Gebäude (B): Eine Sonne,
  // die 5° hoch steht, wirft 60 m lange Schatten von allem, was gut 5 m hoch
  // ist. Bei einem großen Grundstück wird der Rand kürzer, damit der ganze
  // Ausschnitt in ein Bild passt – aber nie kürzer als 15 m (T5).
  randM: 60,
  randMinM: 15,
  maxRahmenSeiteM: MAX_SEITE_ZELLEN * ZELLE_M, // 500 m, die Grenze in hoehen.js
  // Mehr Gebäude schickt das Kataster nicht auf einmal (COUNT=500 in
  // bestand.js). Kommen so viele, fehlen vielleicht welche (G).
  katasterGrenze: 500,

  // --- Was steht wo? (Festlegung G) ---
  // Ab 3 m Höhe ist es ein Baum (wie in erkennung.js), ab 1 m ist es dicht.
  kroneAbM: 3,
  dichtAbM: 1,
  // Dachüberstand: So weit um ein Gebäude gehört alles noch zu ihm. Was dort 3
  // m und höher ist, ist Dach und bekommt keine Stufe (H) – sonst entstünde
  // ein heller Rand um jedes Haus.
  gebaeudeSaumM: 1,
  saumOhneStufeAbM: 3,
  // Ein Gebäude, das im Höhenmodell nirgends höher ist, fehlt dort – meist
  // wurde es erst nach dem Flug gebaut. Dann gilt eine angenommene Höhe: das
  // Mittel zwischen Dachrinne und First eines Einfamilienhauses, sonst (Garage,
  // Carport, Gartenhaus …) 2,5 m.
  fehltImHoehenmodellUnterM: 1.5,
  angenommeneHoeheM: { haus: 7, sonst: 2.5 },
  // Ein Gewächshaus im Garten ist selten höher. Ragt im Höhenmodell über seinem
  // Umriss mehr auf, ist es ein Baum darüber.
  glasHoechstensM: 4,
  // Hecken aus dem Plan: so breit, wenn im Plan keine Breite steht.
  planHeckeBreiteM: 1,
  // Wo über der Linie einer Hecke viel mehr aufragt, als die Hecke hoch ist
  // (mehr als 1 m und mehr als anderthalbmal so viel) oder mehr als 6,5 m,
  // steht ein Baum über ihr – dieselben Werte wie in erkennung.js.
  heckeMaxHoeheM: 6.5,
  heckeHoeherPlusM: 1,
  heckeHoeherFaktor: 1.5,
  // Hecken, die nicht im Plan stehen, verrät ihre Form: nirgends breiter als
  // 3,5 m und mindestens dreimal so lang wie breit. (0: jeder schmale Bereich
  // gilt als Hecke – so stand es zuerst im Plan. Dann aber wurde jeder kleine
  // Baum ein dichter Block mit einer sonnigen Stelle obendrauf.)
  heckeMaxBreiteM: 3.5,
  heckeLaengeJeBreite: 3,

  // --- Bäume ---
  // Die Krone beginnt bei einem Viertel der Baumhöhe (T6; so rechnet auch das
  // Forschungsprogramm UMEP). Wie hoch der Baum ist, sagt die höchste Stelle
  // seiner Krone im Umkreis von 3 m (ein Quadrat von 13 × 13 Zellen).
  stammAnteil: 0.25,
  hoechstwertFensterZellen: 13,
  // Der niedrige Rand einer Krone: Was 1 bis 3 m hoch ist und höchstens so weit
  // neben einer Krone liegt, gehört zu ihr. (0: Es gilt als dichter Strauch –
  // dann stünde um jeden Obstbaum eine Mauer.)
  kronenRandM: 1,

  // So hoch über dem Boden (oder der Oberfläche) wird die Sonne gemessen (H).
  zielUeberM: 0.1,

  // --- Stufen (Frage F3), von der sonnigsten an ---
  // Nur ganze Stunden – sonst könnten gerundete Stunden der Stufe
  // widersprechen (standorttexte.js).
  stufen: [
    { name: "sonnig", abH: 6 },
    { name: "halbschattig", abH: 3 },
    { name: "schattig", abH: 0 },
  ],
  // Kleinere Flecken einer Stufe (in Zellen; 4 sind 1 m²) gehen in ihrer
  // Umgebung auf – sonst würde der Plan unruhig (L).
  glaettenMinZellen: 4,

  // --- Antippen und Steckbrief ---
  // Ein Tipp ist nicht genauer als ein paar Zellen: Es zählt das Mittel aus 3
  // × 3 Zellen (L) – aber nur, was ungefähr gleich hoch liegt. Neben einer
  // Hecke zählt sonst die Sonne auf ihr mit.
  tippFensterZellen: 3,
  tippHoeheM: 0.5,
  // „An fast allen Stellen“: zwischen dem 10- und dem 90-%-Wert; eine Spanne
  // („7 bis 9 Stunden“) erst, wenn sie 2 Stunden umfasst.
  spanneQuantile: [0.1, 0.9],
  spanneAbH: 2,
  // Eine Fläche hat eine Stufe, wenn mindestens 70 % von ihr darin liegen.
  stufeMehrheit: 0.7,
  // Eine Tageszeit „hat Sonne“ ab einer Stunde (W).
  abschnittAbH: 1,
  // Unter 4 Stunden wird Rasen lückig, ab 6 gelingen Tomaten (Recherche
  // „Nutzen“).
  rasenKnappH: 4,
  fruchtgemueseAbH: 6,
};

// -------------------------------------------------------------------------
// 2. Fehler
// -------------------------------------------------------------------------
// Ein Fehler mit Grund, wie HoehenFehler in hoehen.js:
//   kein-grundstueck   kein Umriss des Grundstücks
//   zu-gross           über 500 m je Seite samt dem kleinsten Rand
//   keine-hoehen       Für das Grundstück gibt es keine einzige Höhe (eine
//                      Lücke im Höhenmodell).
//   abgebrochen        Die Rechnung wird nicht mehr gebraucht (sonnenlauf.js).
//   rechnen            Die Rechnung scheiterte (sonnenlauf.js).
// Was die Nutzerin dazu liest, steht in standorttexte.js (fehlerText).
export class SonnenFehler extends Error {
  constructor(grund, text) {
    super(text);
    this.name = "SonnenFehler";
    this.grund = grund;
  }
}

// -------------------------------------------------------------------------
// 3. Vor der Rechnung: Ausschnitt, Ort, Gebäude
// -------------------------------------------------------------------------
// parcels sind überall die Flurstücke des Gartens mit „ring25832“
// ([[ost, nord], …] in Metern, geschlossen).

// Das Rechteck um alle Flurstücke
function umrissVon(parcels) {
  const r = { west: Infinity, sued: Infinity, ost: -Infinity, nord: -Infinity };
  for (const { ring25832 } of parcels || []) {
    for (const [ost, nord] of ring25832 || []) {
      r.west = Math.min(r.west, ost);
      r.ost = Math.max(r.ost, ost);
      r.sued = Math.min(r.sued, nord);
      r.nord = Math.max(r.nord, nord);
    }
  }
  if (!(r.west < r.ost && r.sued < r.nord)) throw new SonnenFehler("kein-grundstueck", "Für die Sonne fehlt der Umriss des Grundstücks.");
  return r;
}

// Mit wie viel Rand (m) werden Höhen und Gebäude geholt? 60 m – oder so viel,
// dass der Ausschnitt (auf ganze Meter gerundet wie in hoehen.js) noch in ein
// Bild passt. Rückgabe: { rand, gekuerzt }.
export function randFuer(parcels, s = STANDARD) {
  const { west, sued, ost, nord } = umrissVon(parcels);
  for (let rand = s.randM; rand >= s.randMinM; rand--) {
    const breite = Math.ceil(ost + rand) - Math.floor(west - rand);
    const hoehe = Math.ceil(nord + rand) - Math.floor(sued - rand);
    if (Math.max(breite, hoehe) <= s.maxRahmenSeiteM) return { rand, gekuerzt: rand < s.randM };
  }
  throw new SonnenFehler("zu-gross", `Das Grundstück ist zu groß für die Sonnenkarte (höchstens ${s.maxRahmenSeiteM} m je Seite samt ${s.randMinM} m Rand).`);
}

// Der Ort des Gartens, so wie sonne.js ihn braucht:
//   mitteUtm         die Mitte des Grundstücks [Ost, Nord]
//   breite, laenge   dieselbe in Grad
//   nordAbweichung   Um so viel Grad liegt eine Himmelsrichtung im Messnetz
//                    weiter im Uhrzeigersinn als auf der Erde (Festlegung E;
//                    Aachen 2,26°, Höxter −0,30°) – gemessen an einem Schritt
//                    genau nach Norden, wie in plandaten.js
//   drehung          dieselbe Zahl unter dem Namen, den sonne.js dafür hat: So
//                    lässt sich der Ort unverändert weitergeben.
export function ortVon(parcels) {
  const { west, sued, ost, nord } = umrissVon(parcels);
  const mitteUtm = [(west + ost) / 2, (sued + nord) / 2];
  const [laenge, breite] = nachLngLat(mitteUtm);
  const hier = nachUtm([laenge, breite]);
  const norden = nachUtm([laenge, breite + 0.0001]); // gut 11 m weiter nördlich
  const nordAbweichung = (Math.atan2(norden[0] - hier[0], norden[1] - hier[1]) * 180) / Math.PI;
  return { mitteUtm, breite, laenge, nordAbweichung, drehung: nordAbweichung };
}

// Ist die Antwort des Katasters vielleicht abgeschnitten? Dann fragt die App
// noch einmal mit 15 m Rand – und gibt beide Antworten an bereiteRaster.
export const brauchtNaheGebaeude = (gebaeude, s = STANDARD) => Array.isArray(gebaeude) && gebaeude.length >= s.katasterGrenze;

// -------------------------------------------------------------------------
// 4. Rechnen mit Zellen
// -------------------------------------------------------------------------
// Ein „Gitter“ ist hier alles mit west, nord, zelle, spalten und zeilen: das
// Höhengitter aus hoehen.js oder das fertige Raster. Die Zelle (x, y) hat die
// Nummer y · spalten + x; Zeile 0 liegt im Norden, Spalte 0 im Westen.

// Die Zellen, deren Mitte in einem Vieleck liegt. ringe: der Außenring und
// seine Löcher. Zeile für Zeile: wo ein Rand die Mitte der Zeile kreuzt, geht
// es hinein, am nächsten wieder hinaus.
function zellenIn(ringe, { west, nord, zelle, spalten, zeilen }) {
  const zellen = [];
  const hoch = ringe.flat().map((p) => p[1]);
  const von = Math.max(0, Math.floor((nord - hoch.reduce((a, b) => Math.max(a, b), -Infinity)) / zelle));
  const bis = Math.min(zeilen - 1, Math.floor((nord - hoch.reduce((a, b) => Math.min(a, b), Infinity)) / zelle));
  for (let y = von; y <= bis; y++) {
    const n = nord - (y + 0.5) * zelle;
    const kreuzt = [];
    for (const ring of ringe) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i], [xj, yj] = ring[j];
        if (yi > n !== yj > n) kreuzt.push(xi + ((n - yi) * (xj - xi)) / (yj - yi));
      }
    }
    kreuzt.sort((a, b) => a - b);
    for (let i = 0; i + 1 < kreuzt.length; i += 2) {
      const [erste, nach] = [kreuzt[i], kreuzt[i + 1]].map((ost) => Math.ceil((ost - west) / zelle - 0.5));
      for (let x = Math.max(0, erste); x < Math.min(spalten, nach); x++) zellen.push(y * spalten + x);
    }
  }
  return zellen;
}

// Die Zellen, deren Mitte höchstens so viele Meter neben einer Linie (oder
// einem Punkt: eine Linie der Länge 0) liegt
function zellenNahe(linie, abstandM, { west, nord, zelle, spalten, zeilen }) {
  const zellen = new Set();
  linie.forEach(([bx, by], i) => {
    const [ax, ay] = linie[Math.max(0, i - 1)];
    const [x0, x1] = [Math.min(ax, bx) - abstandM, Math.max(ax, bx) + abstandM].map((ost) => Math.floor((ost - west) / zelle));
    const [y0, y1] = [Math.max(ay, by) + abstandM, Math.min(ay, by) - abstandM].map((n) => Math.floor((nord - n) / zelle));
    const dx = bx - ax, dy = by - ay, laenge2 = dx * dx + dy * dy;
    for (let y = Math.max(0, y0); y <= Math.min(zeilen - 1, y1); y++) {
      for (let x = Math.max(0, x0); x <= Math.min(spalten - 1, x1); x++) {
        const ost = west + (x + 0.5) * zelle - ax, n = nord - (y + 0.5) * zelle - ay;
        const t = laenge2 ? Math.max(0, Math.min(1, (ost * dx + n * dy) / laenge2)) : 0;
        if (Math.hypot(ost - t * dx, n - t * dy) <= abstandM) zellen.add(y * spalten + x);
      }
    }
  });
  return [...zellen];
}

// Die Zellen eines Objekts aus dem Plan (Punkte in Länge und Breite)
function zellenVon(o, gitter, s) {
  if (o.art === "kreis") return zellenNahe([nachUtm(o.center)], o.radius, gitter);
  // Schmaler als eine Zelle wird keine Hecke – sonst bekäme sie Lücken.
  if (o.art === "linie") return zellenNahe(o.coords.map(nachUtm), Math.max(o.breite || s.planHeckeBreiteM, gitter.zelle) / 2, gitter);
  return (o.multi || teilstuecke(o.coords)).flatMap((vieleck) => zellenIn(vieleck.map((ring) => ring.map(nachUtm)), gitter));
}

// Je Zelle der größte Wert im Quadrat, das „weit“ Zellen nach jeder Seite
// reicht. (Erst längs der Zeilen, dann längs der Spalten – das geht viel
// schneller, als für jede Zelle das ganze Quadrat anzusehen.) Mit einer Maske
// aus 0 und 1 heißt das: alles bis so viele Zellen neben ihr.
function groessterUm(werte, weit, { spalten, zeilen }) {
  const zeilenweise = new werte.constructor(werte.length), aus = new werte.constructor(werte.length);
  for (let y = 0; y < zeilen; y++) {
    for (let x = 0, k = y * spalten; x < spalten; x++, k++) {
      let max = 0;
      for (let q = k - Math.min(weit, x), bis = k + Math.min(weit, spalten - 1 - x); q <= bis; q++) if (werte[q] > max) max = werte[q];
      zeilenweise[k] = max;
    }
  }
  for (let y = 0; y < zeilen; y++) {
    const von = Math.max(0, y - weit), bis = Math.min(zeilen - 1, y + weit);
    for (let x = 0; x < spalten; x++) {
      let max = 0;
      for (let q = von * spalten + x; q <= bis * spalten + x; q += spalten) if (zeilenweise[q] > max) max = zeilenweise[q];
      aus[y * spalten + x] = max;
    }
  }
  return aus;
}

// -------------------------------------------------------------------------
// 5. Das Raster: Was steht wo, und wo wird die Sonne gebraucht?
// -------------------------------------------------------------------------
//   gitter     das Höhengitter aus ladeHoehen (hoehen.js)
//   parcels    die Flurstücke des Gartens
//   gebaeude   alle Gebäude im selben Ausschnitt, aus holeGebaeude (bestand.js)
//              – oder null, wenn das Kataster nicht geantwortet hat
// Angaben, alle freiwillig:
//   gebaeudeNah   die zweite Antwort des Katasters, mit 15 m Rand (siehe
//                 brauchtNaheGebaeude)
//   planObjekte   die Objekte des Gartens (garten.objekte)
//   stand         der Stand der Höhen (leseStand in hoehen.js)
// Rückgabe: { raster, hinweise }
//   raster     so, wie schatten.js es beschreibt – dazu west und nord, damit
//              sich ein Punkt darin finden lässt
//   hinweise   was die Nutzerin zur Rechnung wissen sollte. Die Sätze dazu
//              stehen in standorttexte.js:
//     "grob"                     nur die 10 groben Höhenklassen
//     "ohne-gebaeude"            Das Kataster fehlt: Bäume und Häuser sind
//                                nicht zu unterscheiden, alles Hohe gilt als
//                                dicht.
//     "gebaeude-unvollstaendig"  dasselbe, aber nur weiter als 15 m weg
//     { art: "rand-gekuerzt", rand }   Schatten von weiter als so viel Metern
//                                fehlen
//     "fruehjahrsflug"           Die Bäume sind wohl ohne Laub erfasst.
//     { art: "ohne-hoehe", typ, name, hoehe }   je Gebäude, das im Höhenmodell
//                                fehlt: gerechnet mit dieser Höhe
//     "zaeune"                   Zäune im Plan zählen nicht mit.
// Gibt es für das Grundstück keine einzige Höhe, wirft sie einen SonnenFehler
// ("keine-hoehen") – sonst sähe eine Lücke im Höhenmodell aus wie ein
// Rasen ohne jeden Schatten.
export function bereiteRaster(gitter, parcels, gebaeude, { gebaeudeNah = null, planObjekte = [], stand = null } = {}, s = STANDARD) {
  const { spalten, zeilen, zelle, west, nord } = gitter;
  const zahl = spalten * zeilen;

  const imGrundstueck = new Uint8Array(zahl);
  for (const { ring25832 } of parcels) for (const k of zellenIn([ring25832], gitter)) imGrundstueck[k] = 1;
  if (!gitter.werte.some((v, k) => imGrundstueck[k] && v === v)) throw new SonnenFehler("keine-hoehen", "Für das Grundstück gibt es keine Höhen.");

  // Die Höhen. Ohne Angabe (NaN) oder tiefer als das Gelände: Boden.
  const h = new Float32Array(zahl);
  for (let k = 0; k < zahl; k++) if (gitter.werte[k] > 0) h[k] = gitter.werte[k];

  // Der Reihe nach: Häuser, Glas, Hecken aus dem Plan – was übrig bleibt und
  // hoch genug ist, sind Bäume (oder Hecken, die nicht im Plan stehen).
  const { haus, saum, ohneHoehe } = haeuser(h, gitter, [...(gebaeude || []), ...(gebaeudeNah || [])], planObjekte, s);
  const { hecke, unterBaum } = heckenImPlan(h, gitter, planObjekte, s);
  const baum = baeume(h, gitter, saum, hecke, s);
  const { bekannt, hinweis } = woGebaeudeBekannt(gitter, parcels, gebaeude, gebaeudeNah, s);

  // Kronen: Ihre Unterkante liegt bei einem Viertel der Baumhöhe. Wo die Hecke
  // im Plan unter dem Baum durchläuft, füllt sie den Platz darunter: Die Krone
  // reicht dort bis zum Boden.
  const krone = new Uint8Array(zahl), unten = new Float32Array(zahl);
  const baumHoehe = groessterUm(h.map((v, k) => (baum[k] ? v : 0)), (s.hoechstwertFensterZellen - 1) / 2, gitter);
  for (let k = 0; k < zahl; k++) {
    if (!baum[k] || !bekannt(k)) continue;
    krone[k] = 1;
    if (!unterBaum[k]) unten[k] = Math.min(h[k], s.stammAnteil * baumHoehe[k]);
  }

  // Wo wird die Sonne gebraucht? Unter Bäumen am Boden, sonst auf dem, was dort
  // steht. Ein Ziel ist jede Zelle des Grundstücks – außer Häusern und ihren
  // Dachrändern.
  const zielZ = new Float32Array(zahl);
  const ziele = [], box = { x0: spalten, x1: -1, y0: zeilen, y1: -1 };
  let zielZmax = 0;
  for (let k = 0; k < zahl; k++) {
    zielZ[k] = (baum[k] ? 0 : h[k]) + s.zielUeberM;
    if (!imGrundstueck[k] || haus[k] || (saum[k] && h[k] >= s.saumOhneStufeAbM)) continue;
    ziele.push(k);
    zielZmax = Math.max(zielZmax, zielZ[k]);
    const x = k % spalten, y = Math.floor(k / spalten);
    box.x0 = Math.min(box.x0, x);
    box.x1 = Math.max(box.x1, x);
    box.y0 = Math.min(box.y0, y);
    box.y1 = Math.max(box.y1, y);
  }

  return {
    raster: { spalten, zeilen, zelle, west, nord, h, unten, krone, zielZ, zielZmax, ziele: Int32Array.from(ziele), box },
    hinweise: [
      ...(gitter.genau === "grob" ? ["grob"] : []),
      ...hinweis,
      ...randHinweis(gitter, parcels, s),
      ...(ohneLaub(stand) ? ["fruehjahrsflug"] : []),
      ...ohneHoehe,
      ...(planObjekte.some((o) => o.typ === "zaun") ? ["zaeune"] : []),
    ],
  };
}

// Kennt Grünriss alle Gebäude? Rückgabe: bekannt(k) – ob das für die Zelle k
// gilt –, und der Hinweis dazu.
function woGebaeudeBekannt({ west, nord, zelle, spalten }, parcels, gebaeude, gebaeudeNah, s) {
  if (gebaeude && !brauchtNaheGebaeude(gebaeude, s)) return { bekannt: () => true, hinweis: [] };
  // Keine Antwort – oder beide abgeschnitten
  if (!gebaeude || !gebaeudeNah || brauchtNaheGebaeude(gebaeudeNah, s)) return { bekannt: () => false, hinweis: ["ohne-gebaeude"] };
  // Die zweite Antwort war vollständig: Sie reicht so weit wie ihr Rahmen (auf
  // ganze Meter gerundet, wie in bestand.js und hoehen.js).
  const nah = rahmenUm(parcels, s.randMinM);
  const bekannt = (k) => {
    const ost = west + ((k % spalten) + 0.5) * zelle, n = nord - (Math.floor(k / spalten) + 0.5) * zelle;
    return ost > nah.west && ost < nah.ost && n > nah.sued && n < nah.nord;
  };
  return { bekannt, hinweis: ["gebaeude-unvollstaendig"] };
}

// Reicht das Höhengitter weit genug um das Grundstück?
function randHinweis(gitter, parcels, s) {
  const r = umrissVon(parcels);
  const rand = Math.min(r.west - gitter.west, gitter.ost - r.ost, r.sued - gitter.sued, gitter.nord - r.nord);
  return rand < s.randM - 0.001 ? [{ art: "rand-gekuerzt", rand: Math.floor(rand) }] : [];
}

// Wurde außerhalb der Laubzeit geflogen (Festlegung I)? Es zählt das Datum der
// Oberfläche. Ist es nicht bekannt, sagt Grünriss nichts.
function ohneLaub(stand) {
  const [ab, bis] = SONNE.flugMonateBelaubt;
  const monat = stand && stand.bdom && stand.bdom.monat;
  return Boolean(monat) && (monat < ab || monat > bis);
}

// --- Häuser und Glas ---------------------------------------------------------
// Trägt in h ein, was das Höhenmodell nicht weiß: die angenommene Höhe eines
// Gebäudes, das dort fehlt, und 0 für Glas.
// Rückgabe:
//   haus        1 im Umriss eines Gebäudes
//   saum        dasselbe, um den Dachüberstand erweitert
//   ohneHoehe   die Hinweise zu den fehlenden Gebäuden
function haeuser(h, gitter, kataster, planObjekte, s) {
  const zahl = h.length;
  const haus = new Uint8Array(zahl), glas = new Uint8Array(zahl);
  const eintragen = ({ typ, zellen }) => {
    const maske = typ === "gewaechshaus" ? glas : haus;
    for (const k of zellen) if (!haus[k] && !glas[k]) maske[k] = 1;
  };

  // Erst der Plan: Dort hat die Nutzerin den Typ vielleicht berichtigt. Dann,
  // was das Kataster dazu kennt (Bauteile haben keinen Typ, sind aber auch
  // Gebäude; was unter der Erde liegt, wirft keinen Schatten). Liegt eins zum
  // größten Teil in einem Gewächshaus des Plans, ist es dieses Gewächshaus.
  const imPlan = planObjekte
    .filter((o) => o.art === "flaeche" && gruppeVon(o) === "bebaut")
    .map((o) => ({ typ: o.typ, name: o.name, zellen: zellenVon(o, gitter, s) }));
  imPlan.forEach(eintragen);
  const nurGlas = ({ zellen }) => 2 * zellen.filter((k) => glas[k]).length > zellen.length;
  const imKataster = kataster
    .filter((g) => !g.unterirdisch)
    .map((g) => ({ typ: g.typ, zellen: zellenIn([g.ring25832], gitter) }))
    .filter((g) => !nurGlas(g));
  imKataster.forEach(eintragen);

  // Fehlt ein Gebäude im Höhenmodell? Beurteilen lässt sich das nur, wenn es
  // ganz im Bild liegt. (Dasselbe Gebäude steht oft im Plan und im Kataster –
  // gemeldet wird es einmal.)
  const { spalten } = gitter;
  const amBildrand = (k) => k < spalten || k >= zahl - spalten || k % spalten === 0 || k % spalten === spalten - 1;
  const angenommen = new Uint8Array(zahl), ohneHoehe = [];
  for (const { typ, name, zellen } of [...imPlan, ...imKataster]) {
    if (!typ || typ === "gewaechshaus" || !zellen.length) continue;
    if (zellen.some((k) => gitter.werte[k] >= s.fehltImHoehenmodellUnterM || amBildrand(k))) continue;
    const hoehe = typ === "haus" ? s.angenommeneHoeheM.haus : s.angenommeneHoeheM.sonst;
    const neu = zellen.filter((k) => haus[k] && !angenommen[k]);
    for (const k of neu) {
      h[k] = hoehe;
      angenommen[k] = 1;
    }
    if (2 * neu.length > zellen.length) ohneHoehe.push({ art: "ohne-hoehe", typ, ...(name ? { name } : {}), hoehe });
  }

  const saumZellen = Math.round(s.gebaeudeSaumM / gitter.zelle);
  const saum = groessterUm(haus, saumZellen, gitter);
  // Glas ist kein Hindernis – auch nicht sein Rand, der im Höhenmodell oft ein
  // Stück übersteht: Sonst stünde das Gewächshaus im eigenen Schatten.
  if (glas.includes(1)) {
    const umGlas = groessterUm(glas, saumZellen, gitter);
    for (let k = 0; k < zahl; k++) {
      const rand = umGlas[k] && !saum[k] && h[k] >= s.dichtAbM;
      if ((glas[k] || rand) && h[k] <= s.glasHoechstensM) h[k] = 0;
    }
  }
  return { haus, saum, ohneHoehe };
}

// --- Hecken aus dem Plan -------------------------------------------------------
// Rückgabe:
//   hecke       1, wo eine Hecke steht
//   unterBaum   1, wo über ihrer Linie ein Baum steht: Dort sieht das
//               Höhenmodell nur die Krone, nicht die Hecke darunter.
function heckenImPlan(h, gitter, planObjekte, s) {
  const hecke = new Uint8Array(h.length), unterBaum = new Uint8Array(h.length);
  for (const o of planObjekte) {
    if (o.typ !== "hecke" || o.art !== "linie") continue;
    const zellen = zellenVon(o, gitter, s);
    if (!zellen.length) continue;
    // Wie hoch ist sie? So, wie es im Plan steht – sonst der mittlere Wert
    // entlang ihrer Linie.
    const hoehe = o.hoehe || zellen.map((k) => h[k]).sort((a, b) => a - b)[zellen.length >> 1];
    const hoechstens = Math.min(s.heckeMaxHoeheM, Math.max(hoehe + s.heckeHoeherPlusM, hoehe * s.heckeHoeherFaktor));
    for (const k of zellen) (h[k] <= hoechstens ? hecke : unterBaum)[k] = 1;
  }
  return { hecke, unterBaum };
}

// --- Bäume ------------------------------------------------------------------------
// Was ab 3 m hoch ist und weder Haus noch Hecke, ist ein Baum – samt seinem
// niedrigen Rand. Hecken, die nicht im Plan stehen, trägt die Funktion in
// „hecke“ ein. Rückgabe: 1, wo ein Baum steht.
function baeume(h, gitter, saum, hecke, s) {
  const baum = new Uint8Array(h.length);
  for (let k = 0; k < h.length; k++) if (h[k] >= s.kroneAbM && !saum[k] && !hecke[k]) baum[k] = 1;
  heckenAnDerForm(baum, hecke, gitter, s);
  const nah = groessterUm(baum, Math.round(s.kronenRandM / gitter.zelle), gitter);
  for (let k = 0; k < h.length; k++) if (nah[k] && h[k] >= s.dichtAbM && !saum[k] && !hecke[k]) baum[k] = 1;
  return baum;
}

// Welche zusammenhängenden hohen Bereiche sind Hecken? Schmal: Nirgends passt
// ein Kreis hinein, der breiter ist als eine Hecke. Und lang: mindestens
// dreimal so lang wie breit (die Länge von Ecke zu Ecke gemessen, die Breite
// als Fläche durch Länge – so zählt auch eine Hecke über Eck). Sie ziehen von
// „baum“ nach „hecke“ um.
function heckenAnDerForm(baum, hecke, { spalten, zeilen, zelle }, s) {
  const drin = (x, y) => x >= 0 && y >= 0 && x < spalten && y < zeilen;
  // Der Kreis, von außen nach innen (außen ist er am ehesten zu Ende): Von der
  // Mitte einer 3,5 m breiten Hecke sind es 1,75 m bis zum Rand und noch eine
  // halbe Zelle bis zur Mitte der ersten Zelle daneben.
  const weit = Math.round(s.heckeMaxBreiteM / 2 / zelle + 0.5);
  const kreis = [];
  for (let dy = -weit; dy <= weit; dy++) for (let dx = -weit; dx <= weit; dx++) if (dx * dx + dy * dy <= weit * weit) kreis.push([dx, dy]);
  kreis.sort((a, b) => Math.hypot(...b) - Math.hypot(...a));
  const passtKreis = (x, y) => kreis.every(([dx, dy]) => !drin(x + dx, y + dy) || baum[(y + dy) * spalten + x + dx]);

  const gesehen = new Uint8Array(baum.length), umzug = [];
  for (let anfang = 0; anfang < baum.length; anfang++) {
    if (!baum[anfang] || gesehen[anfang]) continue;
    // Der ganze Bereich, von einer Zelle aus: Nachbarn auch über Eck
    const bereich = [anfang];
    gesehen[anfang] = 1;
    let breit = false, x0 = spalten, x1 = 0, y0 = zeilen, y1 = 0;
    for (const k of bereich) {
      const x = k % spalten, y = Math.floor(k / spalten);
      [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
      breit = breit || passtKreis(x, y);
      for (let yy = y - 1; yy <= y + 1; yy++) {
        for (let xx = x - 1; xx <= x + 1; xx++) {
          const q = yy * spalten + xx;
          if (!drin(xx, yy) || !baum[q] || gesehen[q]) continue;
          gesehen[q] = 1;
          bereich.push(q);
        }
      }
    }
    const laenge = zelle * Math.hypot(x1 - x0 + 1, y1 - y0 + 1), breite = (bereich.length * zelle * zelle) / laenge;
    if (!breit && laenge >= s.heckeLaengeJeBreite * breite) umzug.push(bereich);
  }
  for (const bereich of umzug) {
    for (const k of bereich) {
      baum[k] = 0;
      hecke[k] = 1;
    }
  }
}
