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
//   Licht zu einer Uhrzeit      → uhrzeitStufen → Sonne oder Schatten je
//                                                 Stelle
//
// Das Raster hat Zellen von 0,5 m × 0,5 m, genau die des Höhenmodells. Je
// Zelle kennt Grünriss nur eine Zahl: wie hoch dort etwas über dem Boden
// steht. Was es ist, sagen erst das Kataster (Gebäude), der Plan (Gebäude,
// Gewächshäuser, Hecken) und die Form:
//
//   Gebäude       dicht bis zum Boden, ohne Stufe – samt den Rändern des
//                 Dachs, die über seinen Umriss hinausragen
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
// wächst etwas, und niemand fragt nach dem Schatten in der Hecke. Die Stellen,
// für die gerechnet wird, heißen „Ziele“.
//
// Gerechnet wird in Metern im Messnetz des Katasters (UTM, EPSG:25832),
// Punkte sind [Ost, Nord]. Diese Datei kennt weder Karte noch Oberfläche und
// macht keine Texte (die stehen in standorttexte.js); sie läuft auch in Node
// (tests/sonnenkarte.test.mjs). Die Buchstaben (A–Y) und Fragen (F1–F6)
// meinen den Bauplan von Schritt 5.
// =========================================================================

import { MAX_SEITE_ZELLEN, ZELLE_M, rahmenUm, zelleBei } from "./hoehen.js";
import { nachLngLat, nachUtm, teilstuecke } from "./messen.js";
import { STANDARD as SONNE, bezugsjahr, istBelaubt, staendeDesTages, stichtage, tauAm } from "./sonne.js";
// Ein Fehler mit Grund („zu-gross“, „keine-hoehen“ …) – alle Gründe stehen dort.
import { SonnenFehler } from "./sonnenlauf.js";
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
  // Lücken im Höhenmodell, etwa hinter der Landesgrenze: Eine einzelne Zelle
  // ohne Höhe gilt als Boden. Fehlen sie auf 3 × 3 Zellen oder mehr, könnte
  // dort etwas stehen: Dann sagt ein Hinweis, dass ein Stück fehlt, und im
  // Grundstück bekommt die Stelle keine Stufe. Fehlt mindestens die Hälfte des
  // Grundstücks, wird gar nicht gerechnet.
  lueckeAbZellen: 3,
  ohneHoehenAnteil: 0.5,

  // --- Was steht wo? (Festlegung G) ---
  // Ab 3 m Höhe ist es ein Baum (wie in erkennung.js), ab 1 m ist es dicht.
  kroneAbM: 3,
  dichtAbM: 1,
  // Der Rand des Dachs: Es ragt über den Umriss im Kataster hinaus, und im
  // Höhenmodell ist die Kante oft noch um eine Zelle verwischt. Was höchstens
  // 1 m neben einem Gebäude steht und mindestens 3 m hoch ist – oder 60 % so
  // hoch wie das Dach daneben, bei einer Garage also etwa 1,5 m –, gehört dazu
  // und bekommt keine Stufe (H). Sonst entstünde ein heller Rand um jedes Haus.
  gebaeudeSaumM: 1,
  saumOhneStufeAbM: 3,
  saumOhneStufeAnteil: 0.6,
  // Ein Gebäude, das im Höhenmodell nicht einmal zur Hälfte so hoch ist, fehlt
  // dort – es wurde erst nach dem Flug gebaut oder ist nur geplant. Dann gilt
  // eine angenommene Höhe: das Mittel zwischen Dachrinne und First eines
  // Einfamilienhauses, sonst (Garage, Carport, Gartenhaus …) 2,5 m.
  // (Die Hälfte, nicht eine einzelne Zelle: In einen neuen Carport ragt die
  // Dachkante des Hauses hinein – bis zu gut einem Viertel –, und wo er steht,
  // stand beim Flug vielleicht ein Auto oder ein Strauch. Gebäude, die es
  // damals schon gab, sind fast ganz so hoch: im Wohnblock in Coesfeld alle zu
  // 98 bis 100 %.)
  fehltImHoehenmodellUnterM: 1.5,
  fehltImHoehenmodellAnteil: 0.5,
  angenommeneHoeheM: { haus: 7, sonst: 2.5 },
  // Ein Gewächshaus im Garten ist selten höher. Ragt im Höhenmodell über seinem
  // Umriss mehr auf, ist es ein Baum darüber. Und so weit neben dem Umriss
  // gehört noch zum Glas, was dort aufragt: die eine Zelle, in der das
  // Höhenmodell die Dachkante verwischt. (Mehr nicht – sonst verschwände die
  // Hecke, die dicht daneben steht.)
  glasHoechstensM: 4,
  glasRandM: 0.5,
  // Hecken aus dem Plan: so breit, wenn im Plan keine Breite steht – so breit
  // zeichnet sie auch die App (HECKE_BREITE_M in typen.js).
  planHeckeBreiteM: 0.8,
  // Wo über der Linie einer Hecke mehr als anderthalbmal so viel aufragt, wie
  // die Hecke hoch ist, oder mehr als 6,5 m, steht ein Baum über ihr (dieselben
  // Zahlen wie in erkennung.js).
  heckeHoeherFaktor: 1.5,
  heckeMaxHoeheM: 6.5,
  // Hecken, die nicht im Plan stehen, verrät ihre Form: nirgends breiter als
  // 3,5 m und mindestens dreimal so lang wie breit. (0: jeder schmale Bereich
  // gilt als Hecke – so stand es zuerst im Plan. Dann aber wurde jeder kleine
  // Baum ein dichter Block mit einer sonnigen Stelle obendrauf.) Berührt eine
  // Hecke einen großen Baum, wird sie von seiner Krone getrennt – aber nur, wenn
  // sie mindestens 5 m lang und höchstens 6,5 m hoch ist: Kurze schmale Zipfel
  // hat jede Krone, und höher sind es meist Bäume dicht nebeneinander.
  heckeMaxBreiteM: 3.5,
  heckeLaengeJeBreite: 3,
  heckeAmBaumAbM: 5,

  // --- Bäume ---
  // Die Krone beginnt bei einem Viertel der Baumhöhe (T6; so rechnet auch das
  // Forschungsprogramm UMEP). Wie hoch der Baum ist, sagt die höchste Stelle
  // seiner Krone im Umkreis von 3 m (ein Quadrat von 13 × 13 Zellen).
  stammAnteil: 0.25,
  hoechstwertFensterZellen: 13,
  // Der niedrige Rand einer Krone: Was 1 bis 3 m hoch ist und höchstens so weit
  // neben einer Krone liegt – die eine Zelle, in der das Höhenmodell die Kante
  // verwischt –, gehört zu ihr. (0: Es gilt als dichter Strauch – dann stünde
  // um jeden Obstbaum eine Mauer. Mehr als eine Zelle: Dann verschwindet auch
  // mancher echte Strauch neben einem Baum.) Was unter 1 m hoch ist und ebenso
  // dicht an der fertigen Krone liegt, ist ihr letzter Ausläufer und gilt als
  // Boden – sonst läge um den Schatten des Baums eine niedrige Mauer.
  kronenRandM: 0.5,

  // --- Neue Bäume und Hecken ---
  // Gerechnet wird mit den Bäumen und Hecken, die das Höhenmodell kennt. Steht
  // einer im Plan, der dort fehlt, sagt Grünriss das. „Fehlt“ heißt: Auf
  // weniger als einem Drittel seiner Zellen steht etwas ab 1 m Höhe. (Ein
  // Drittel, nicht nichts: In den Kreis eines neuen Baums ragt oft der Rand
  // eines alten. Und ein Baum, den es gibt, ist nie genau getroffen: Im
  // Wohnblock in Coesfeld blieben selbst 2 m daneben oder doppelt so groß
  // eingezeichnet 98 % über einem Drittel.) Eine Hecke ist schmal; bei ihr
  // zählt mit, was bis 1 m neben ihrer Linie aufragt.
  neuUnterAnteil: 1 / 3,
  neuHeckeUmM: 1,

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
  // „An fast allen Stellen“ einer Fläche: zwischen dem 10- und dem 90-%-Wert.
  spanneQuantile: [0.1, 0.9],
  // Eine Fläche hat eine Stufe, wenn mindestens 70 % von ihr darin liegen.
  stufeMehrheit: 0.7,
  // Unter 4 Stunden wird Rasen lückig (Recherche „Nutzen“).
  rasenKnappH: 4,
  // Diese drei braucht nur standorttexte.js: Eine Spanne („7 bis 9 Stunden“)
  // steht erst da, wenn sie 2 Stunden umfasst; eine Tageszeit „hat Sonne“ ab
  // einer Stunde (W); ab 6 Stunden gelingen Tomaten.
  spanneAbH: 2,
  abschnittAbH: 1,
  fruchtgemueseAbH: 6,

  // --- Schatten zu einer Uhrzeit (Frage F5) ---
  // Sonne hat eine Stelle, wenn so viel vom vollen Licht ankommt. Durch einen
  // kahlen Baum ist es die Hälfte: Auch er wirft einen Schatten – ohne sähe es
  // aus, als hätte Grünriss ihn vergessen. (0,25: Nur belaubte Bäume werfen
  // einen.)
  uhrzeitSonneAb: 0.75,
};

// -------------------------------------------------------------------------
// 2. Vor der Rechnung: Ausschnitt, Ort, Stichtage
// -------------------------------------------------------------------------
// parcels sind überall die Flurstücke des Gartens mit „ring25832“
// ([[ost, nord], …] in Metern, geschlossen).

// Das Rechteck um alle Flurstücke. In einem alten Plan kann der Umriss noch
// fehlen. Fehlt er auch nur bei einem Flurstück, wird nicht gerechnet: Sonst
// fehlte still ein Teil des Gartens (so hält es auch plandaten.js).
function umrissVon(parcels) {
  const ringe = (parcels || []).map(({ ring25832 }) => ring25832 || []);
  if (!ringe.length || ringe.some((ring) => !ring.length)) throw new SonnenFehler("kein-grundstueck", "Für die Sonne fehlt der Umriss des Grundstücks.");
  const r = { west: Infinity, sued: Infinity, ost: -Infinity, nord: -Infinity };
  for (const [ost, nord] of ringe.flat()) {
    r.west = Math.min(r.west, ost);
    r.ost = Math.max(r.ost, ost);
    r.sued = Math.min(r.sued, nord);
    r.nord = Math.max(r.nord, nord);
  }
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

// Die Tage, an denen gerechnet wird – so, wie rechneTage in schatten.js sie
// braucht: jeder mit seinen Sonnenständen und dem Licht, das an ihm durch eine
// Baumkrone kommt.
//   ort     aus ortVon
//   ziele   wie viele Ziele das Raster hat. Ab 40.000 (1 ha) reicht ein Tag je
//           Monat statt zwei: Sonst dauerte es am Handy zu lange (T5).
//   jahr    ohne Angabe das laufende
export function tageFuer(ort, { ziele, jahr = bezugsjahr() }) {
  const tageJeMonat = ziele > SONNE.grossAbZiele ? SONNE.tageJeMonatGross : SONNE.tageJeMonat;
  return stichtage({ jahr, tageJeMonat }).map((tag) => ({ ...tag, tau: tauAm(tag), staende: staendeDesTages(tag, ort) }));
}

// Ist die Antwort des Katasters vielleicht abgeschnitten? Dann fragt die App
// noch einmal mit 15 m Rand – und gibt beide Antworten an bereiteRaster.
export const brauchtNaheGebaeude = (gebaeude, s = STANDARD) => Array.isArray(gebaeude) && gebaeude.length >= s.katasterGrenze;

// -------------------------------------------------------------------------
// 3. Rechnen mit Zellen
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

// Die Zellen einer Fläche oder eines Baums aus dem Plan (Punkte in Länge und
// Breite). Ein Beet kann so schmal sein, dass keine Zellmitte in ihm liegt:
// Dann zählen die Zellen, durch die es läuft.
function zellenVon(o, gitter) {
  const halb = gitter.zelle * Math.SQRT1_2; // von jedem Punkt aus liegt eine Zellmitte so nah
  if (o.art === "kreis") return zellenNahe([nachUtm(o.center)], Math.max(o.radius, halb), gitter);
  const vielecke = (o.multi || teilstuecke(o.coords)).map((vieleck) => vieleck.map((ring) => ring.map(nachUtm)));
  const zellen = vielecke.flatMap((ringe) => zellenIn(ringe, gitter));
  return zellen.length ? zellen : vielecke.flat().flatMap((ring) => zellenNahe(ring, halb, gitter));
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
// 4. Das Raster: Was steht wo, und wo wird die Sonne gebraucht?
// -------------------------------------------------------------------------
// Was aus dem Plan zählt: Gebäude (auch das Gewächshaus) und Hecken. Zäune
// zählen nicht – ob ein Zaun Schatten wirft, weiß der Plan nicht: Maschendraht
// kaum, ein Sichtschutz viel. Dazu gibt es nur einen Hinweis.
const istGebaeude = (o) => o.art === "flaeche" && gruppeVon(o) === "bebaut";
const istHecke = (o) => o.art === "linie" && o.typ === "hecke";
const istZaun = (o) => o.typ === "zaun";

// Aus Höhen, Gebäuden und Plan wird das Raster, mit dem gerechnet wird:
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
//     { art: "hoehen-luecke", imGarten }   Einem Stück des Ausschnitts fehlen
//                                die Höhen (imGarten: auch im Grundstück)
//     "ohne-gebaeude"            Das Kataster fehlt: Bäume und Häuser sind
//                                nicht zu unterscheiden, alles Hohe gilt als
//                                dicht.
//     "gebaeude-unvollstaendig"  dasselbe, aber nur weiter als 15 m weg
//     { art: "rand-gekuerzt", rand }   Schatten von weiter als so viel Metern
//                                fehlen
//     "ohne-laub"                Die Bäume wurden wohl ohne Laub vermessen.
//     { art: "ohne-hoehe", typ, name, hoehe }   je Gebäude, das im Höhenmodell
//                                fehlt: gerechnet mit dieser Höhe
//     "zaeune"                   Zäune im Plan zählen nicht mit.
// (Dazu kommt bei jeder Anzeige "neue-pflanzen", siehe neuePflanzen.)
// Fehlen die Höhen für die Hälfte des Grundstücks oder mehr, wirft sie einen
// SonnenFehler ("keine-hoehen") – sonst sähe eine Lücke im Höhenmodell aus wie
// ein Rasen ohne jeden Schatten.
export function bereiteRaster(gitter, parcels, gebaeude, { gebaeudeNah = null, planObjekte = [], stand = null } = {}, s = STANDARD) {
  const { spalten, zeilen, zelle, west, nord } = gitter;
  const zahl = spalten * zeilen;

  const imGrundstueck = new Uint8Array(zahl);
  for (const { ring25832 } of parcels) for (const k of zellenIn([ring25832], gitter)) imGrundstueck[k] = 1;
  const garten = imGrundstueck.reduce((summe, drin) => summe + drin, 0);
  const ohne = imGrundstueck.filter((drin, k) => drin && Number.isNaN(gitter.werte[k])).length;
  if (ohne >= s.ohneHoehenAnteil * garten) throw new SonnenFehler("keine-hoehen", "Für das Grundstück gibt es zu wenige Höhen.");
  const luecke = luecken(gitter, s);

  // Die Höhen. Ohne Angabe (NaN) oder tiefer als das Gelände: Boden.
  const h = new Float32Array(zahl);
  for (let k = 0; k < zahl; k++) if (gitter.werte[k] > 0) h[k] = gitter.werte[k];

  // Der Reihe nach: Häuser, Glas, Hecken aus dem Plan – was übrig bleibt und
  // hoch genug ist, sind Bäume (oder Hecken, die nicht im Plan stehen).
  const { haus, glas, dach, ohneHoehe } = haeuser(h, gitter, [...(gebaeude || []), ...(gebaeudeNah || [])], planObjekte, s);
  const { hecke, unterBaum } = heckenImPlan(h, gitter, planObjekte, s);
  glasWeg(h, gitter, glas, (k) => dach[k] || hecke[k], s);
  const baum = baeume(h, gitter, dach, hecke, s);
  const { bekannt, hinweis } = woGebaeudeBekannt(gitter, parcels, gebaeude, gebaeudeNah, s);

  // Kronen: Ihre Unterkante liegt bei einem Viertel der Baumhöhe (die Höhe des
  // Hauses daneben zählt dafür nicht). Wo die Hecke im Plan unter dem Baum
  // durchläuft, füllt sie den Platz darunter: Die Krone reicht dort bis zum
  // Boden. Kennt Grünriss die Gebäude nicht, könnte jeder Baum ein Haus sein:
  // Dann gibt es keine Kronen, und alles Hohe ist dicht.
  const krone = new Uint8Array(zahl), unten = new Float32Array(zahl);
  const baumHoehe = groessterUm(h.map((v, k) => (baum[k] ? v : 0)), (s.hoechstwertFensterZellen - 1) / 2, gitter);
  for (let k = 0; k < zahl; k++) {
    if (!baum[k] || !bekannt(k)) continue;
    krone[k] = 1;
    if (!unterBaum[k]) unten[k] = Math.min(h[k], s.stammAnteil * baumHoehe[k]);
  }

  // Wo wird die Sonne gebraucht? Unter Bäumen am Boden (auch dort, wo der Baum
  // ein Haus sein könnte), sonst auf dem, was dort steht. Ein Ziel ist jede
  // Zelle des Grundstücks – außer Häusern, den Rändern ihrer Dächer und Lücken
  // im Höhenmodell.
  const dachrand = (k) => dach[k] > 0 && h[k] >= Math.min(s.saumOhneStufeAbM, s.saumOhneStufeAnteil * dach[k]);
  const zielZ = new Float32Array(zahl);
  const ziele = [], box = { x0: spalten, x1: -1, y0: zeilen, y1: -1 };
  let zielZmax = 0;
  for (let k = 0; k < zahl; k++) {
    zielZ[k] = (baum[k] ? 0 : h[k]) + s.zielUeberM;
    if (!imGrundstueck[k] || luecke[k] || haus[k] || dachrand(k)) continue;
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
      ...(luecke.includes(1) ? [{ art: "hoehen-luecke", imGarten: luecke.some((fehlt, k) => fehlt && imGrundstueck[k]) }] : []),
      ...hinweis,
      ...randHinweis(gitter, parcels, s),
      ...(ohneLaub(stand) ? ["ohne-laub"] : []),
      ...ohneHoehe,
      ...(planObjekte.some(istZaun) ? ["zaeune"] : []),
    ],
  };
}

// Wo fehlt dem Höhenmodell ein Stück? Rückgabe: 1 in jedem Quadrat aus 3 × 3
// Zellen, in dem keine einzige Zelle eine Höhe hat.
function luecken(gitter, s) {
  const weit = (s.lueckeAbZellen - 1) / 2;
  const mitHoehe = Uint8Array.from(gitter.werte, (v) => (Number.isNaN(v) ? 0 : 1));
  const nichtsUm = groessterUm(mitHoehe, weit, gitter).map((etwas) => 1 - etwas); // die Mitten dieser Quadrate
  return groessterUm(nichtsUm, weit, gitter);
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

// Wurde die Oberfläche gemessen, als die Bäume kein Laub trugen (Festlegung I)?
// Ist das Datum nicht bekannt, sagt Grünriss nichts.
const ohneLaub = (stand) => Boolean(stand && stand.bdom) && !istBelaubt(stand.bdom);

// --- Häuser und Glas ---------------------------------------------------------
// Trägt in h ein, was das Höhenmodell nicht weiß: die angenommene Höhe eines
// Gebäudes, das dort fehlt.
// Rückgabe:
//   haus        1 im Umriss eines Gebäudes
//   glas        1 im Umriss eines Gewächshauses
//   dach        im Umriss und bis 1 m daneben: wie hoch das Gebäude dort ist,
//               sonst 0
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
  const imPlan = planObjekte.filter(istGebaeude).map((o) => ({ typ: o.typ, name: o.name, zellen: zellenVon(o, gitter) }));
  imPlan.forEach(eintragen);
  const nurGlas = ({ zellen }) => 2 * zellen.filter((k) => glas[k]).length > zellen.length;
  const imKataster = kataster
    .filter((g) => !g.unterirdisch)
    .map((g) => ({ typ: g.typ, zellen: zellenIn([g.ring25832], gitter) }))
    .filter((g) => !nurGlas(g));
  imKataster.forEach(eintragen);

  // Fehlt ein Gebäude im Höhenmodell? Beurteilen lässt sich das nur, wenn es
  // ganz im Bild liegt. Wo etwas Höheres hineinragt, etwa das Dach des Hauses
  // daneben, bleibt es so hoch. (Dasselbe Gebäude steht oft im Plan und im
  // Kataster – gemeldet wird es einmal. Ein Gewächshaus bekommt keine Höhe: Es
  // ist Glas, kein „haus“. Und ein Bauteil gehört zu einem Gebäude, das selbst
  // zählt.)
  const { spalten } = gitter;
  const amBildrand = (k) => k < spalten || k >= zahl - spalten || k % spalten === 0 || k % spalten === spalten - 1;
  const angenommen = new Uint8Array(zahl), ohneHoehe = [];
  for (const { typ, name, zellen } of [...imPlan, ...imKataster]) {
    if (!typ || zellen.some(amBildrand)) continue;
    const hoch = zellen.filter((k) => gitter.werte[k] >= s.fehltImHoehenmodellUnterM).length;
    if (hoch >= s.fehltImHoehenmodellAnteil * zellen.length) continue;
    const hoehe = typ === "haus" ? s.angenommeneHoeheM.haus : s.angenommeneHoeheM.sonst;
    const neu = zellen.filter((k) => haus[k] && !angenommen[k]);
    for (const k of neu) {
      h[k] = Math.max(h[k], hoehe);
      angenommen[k] = 1;
    }
    if (2 * neu.length > zellen.length) ohneHoehe.push({ art: "ohne-hoehe", typ, ...(name ? { name } : {}), hoehe });
  }

  const dach = groessterUm(h.map((v, k) => (haus[k] ? v : 0)), Math.round(s.gebaeudeSaumM / gitter.zelle), gitter);
  return { haus, glas, dach, ohneHoehe };
}

// Glas ist kein Hindernis: Dort wird h zu 0. Auch der Rand, den das
// Höhenmodell noch danebenzeichnet, zählt nicht – sonst stünde das Gewächshaus
// im eigenen Schatten. Was dort aber zu einem Haus oder zu einer Hecke des
// Plans gehört (bekannt), bleibt.
function glasWeg(h, gitter, glas, bekannt, s) {
  if (!glas.includes(1)) return;
  const umGlas = groessterUm(glas, Math.round(s.glasRandM / gitter.zelle), gitter);
  for (let k = 0; k < h.length; k++) {
    if ((glas[k] || (umGlas[k] && !bekannt(k))) && h[k] <= s.glasHoechstensM) h[k] = 0;
  }
}

// --- Hecken aus dem Plan -------------------------------------------------------
// Wie breit ist eine Hecke? So, wie es im Plan steht – sonst so, wie die App sie
// zeichnet.
// BEIM EINBAU: Auf dem Live-Zweig steht dieselbe Regel seit Dezember 2026 in
// typen.js (heckenBreite, dazu istHecke und HECKE_BREITE_M). Dann fallen diese
// Zeile und STANDARD.planHeckeBreiteM weg, und heckenBreite kommt von dort.
const heckenBreite = (o, s) => (o.breite > 0 ? o.breite : s.planHeckeBreiteM);

// Wo steht sie? Schmaler als eine Zelle wird sie nicht – sonst bekäme sie
// Lücken.
const heckenZellen = (o, gitter, s) => zellenNahe(o.coords.map(nachUtm), Math.max(heckenBreite(o, s), gitter.zelle) / 2, gitter);

// Wie hoch ist es in diesen Zellen? Der mittlere Wert, wenn man sie der Größe
// nach ordnet (der Median): Ein paar Ausreißer ändern ihn nicht.
const mittlereHoehe = (h, zellen) => zellen.map((k) => h[k]).sort((a, b) => a - b)[zellen.length >> 1];

// Rückgabe:
//   hecke       1, wo eine Hecke steht
//   unterBaum   1, wo über ihrer Linie ein Baum steht: Dort sieht das
//               Höhenmodell nur die Krone, nicht die Hecke darunter.
function heckenImPlan(h, gitter, planObjekte, s) {
  const hecke = new Uint8Array(h.length), unterBaum = new Uint8Array(h.length);
  for (const o of planObjekte.filter(istHecke)) {
    const zellen = heckenZellen(o, gitter, s);
    if (!zellen.length) continue;
    // Wie hoch ist sie? So, wie es im Plan steht – sonst der mittlere Wert
    // entlang ihrer Linie.
    const hoehe = o.hoehe || mittlereHoehe(h, zellen);
    const hoechstens = Math.min(s.heckeMaxHoeheM, hoehe * s.heckeHoeherFaktor);
    for (const k of zellen) (h[k] <= hoechstens ? hecke : unterBaum)[k] = 1;
  }
  return { hecke, unterBaum };
}

// --- Bäume ------------------------------------------------------------------------
// Was ab 3 m hoch ist und weder Haus noch Hecke, ist ein Baum – samt seinem
// niedrigen Rand. Hecken, die nicht im Plan stehen, trägt die Funktion in
// „hecke“ ein; den letzten Ausläufer der Kronen (unter 1 m) nimmt sie aus h.
// Rückgabe: 1, wo ein Baum steht.
function baeume(h, gitter, dach, hecke, s) {
  const baum = new Uint8Array(h.length);
  const frei = (k) => !dach[k] && !hecke[k];
  for (let k = 0; k < h.length; k++) if (h[k] >= s.kroneAbM && frei(k)) baum[k] = 1;
  heckenAnDerForm(h, baum, hecke, gitter, s);
  const weit = Math.round(s.kronenRandM / gitter.zelle);
  const nah = groessterUm(baum, weit, gitter);
  for (let k = 0; k < h.length; k++) if (nah[k] && h[k] >= s.dichtAbM && frei(k)) baum[k] = 1;
  const amBaum = groessterUm(baum, weit, gitter);
  for (let k = 0; k < h.length; k++) if (amBaum[k] && !baum[k] && h[k] < s.dichtAbM && frei(k)) h[k] = 0;
  return baum;
}

// Was von den hohen Bereichen ist eine Hecke? Zuerst fällt weg, was breit ist:
// jede Stelle, über die ein Kreis passt, der breiter ist als eine Hecke. Was
// übrig bleibt, ist schmal – eine Hecke ist es, wenn es auch lang ist:
// mindestens dreimal so lang wie breit. (Hängt es an einer breiten Krone, muss
// es dazu 5 m lang sein und nicht höher als eine Hecke.) Die Länge ist die
// größte Ausdehnung in irgendeiner Richtung, die Breite die Fläche geteilt
// durch sie – so zählt auch eine Hecke über Eck. Hecken ziehen von „baum“ nach
// „hecke“ um.
function heckenAnDerForm(h, baum, hecke, { spalten, zeilen, zelle }, s) {
  const drin = (x, y) => x >= 0 && y >= 0 && x < spalten && y < zeilen;
  // Der Kreis, von außen nach innen (außen ist er am ehesten zu Ende): Von der
  // Mitte einer 3,5 m breiten Hecke sind es 1,75 m bis zum Rand und noch eine
  // halbe Zelle bis zur Mitte der ersten Zelle daneben.
  const weit = Math.round(s.heckeMaxBreiteM / 2 / zelle + 0.5);
  const kreis = [];
  for (let dy = -weit; dy <= weit; dy++) for (let dx = -weit; dx <= weit; dx++) if (dx * dx + dy * dy <= weit * weit) kreis.push([dx, dy]);
  kreis.sort((a, b) => Math.hypot(...b) - Math.hypot(...a));
  const alleZellen = (tu) => { for (let k = 0; k < baum.length; k++) if (baum[k]) tu(k, k % spalten, Math.floor(k / spalten)); };
  // Wo passt er hinein (jede seiner Zellen ist hoch oder liegt außerhalb des
  // Bilds), und was liegt in einem, der hineinpasst?
  const mitten = new Uint8Array(baum.length), breit = new Uint8Array(baum.length);
  alleZellen((k, x, y) => { mitten[k] = kreis.every(([dx, dy]) => !drin(x + dx, y + dy) || baum[(y + dy) * spalten + x + dx]) ? 1 : 0; });
  alleZellen((k, x, y) => { breit[k] = mitten[k] || kreis.some(([dx, dy]) => drin(x + dx, y + dy) && mitten[(y + dy) * spalten + x + dx]) ? 1 : 0; });
  // In 12 Richtungen, alle 15°, wird die Ausdehnung gemessen (in Zellen).
  const richtungen = Array.from({ length: 12 }, (_, i) => [Math.cos((i * Math.PI) / 12), Math.sin((i * Math.PI) / 12)]);
  const ausdehnung = (bereich) => Math.max(...richtungen.map(([rx, ry]) => {
    let von = Infinity, bis = -Infinity;
    for (const k of bereich) {
      const wo = (k % spalten) * rx + Math.floor(k / spalten) * ry;
      von = Math.min(von, wo);
      bis = Math.max(bis, wo);
    }
    return bis - von + 1;
  }));

  const gesehen = new Uint8Array(baum.length), umzug = [];
  for (let anfang = 0; anfang < baum.length; anfang++) {
    if (!baum[anfang] || breit[anfang] || gesehen[anfang]) continue;
    // Der ganze schmale Bereich, von einer Zelle aus: Nachbarn auch über Eck
    const bereich = [anfang];
    gesehen[anfang] = 1;
    let amBaum = false;
    for (const k of bereich) {
      const x = k % spalten, y = Math.floor(k / spalten);
      for (let yy = y - 1; yy <= y + 1; yy++) {
        for (let xx = x - 1; xx <= x + 1; xx++) {
          const q = yy * spalten + xx;
          if (!drin(xx, yy) || !baum[q] || gesehen[q]) continue;
          if (breit[q]) {
            amBaum = true;
            continue;
          }
          gesehen[q] = 1;
          bereich.push(q);
        }
      }
    }
    const laenge = ausdehnung(bereich), breite = bereich.length / laenge;
    if (laenge < s.heckeLaengeJeBreite * breite) continue;
    if (amBaum && (laenge * zelle < s.heckeAmBaumAbM || mittlereHoehe(h, bereich) > s.heckeMaxHoeheM)) continue;
    umzug.push(bereich);
  }
  for (const bereich of umzug) {
    for (const k of bereich) {
      baum[k] = 0;
      hecke[k] = 1;
    }
  }
}

// --- Neue Bäume und Hecken --------------------------------------------------------
// Steht ein Baum oder eine Hecke im Plan, die im Höhenmodell fehlt (neu
// gepflanzt oder geplant)? Dann fehlt auch ihr Schatten. Rückgabe:
// ["neue-pflanzen"] oder [] – zum Anhängen an die Hinweise aus bereiteRaster.
// (Eine eigene Funktion, weil ein neuer Baum an der Rechnung nichts ändert:
// Raster und Ergebnis gelten weiter, siehe ergebnisSchluessel. Der Hinweis wird
// darum bei jeder Anzeige neu bestimmt.)
export const neuePflanzen = (raster, planObjekte, s = STANDARD) =>
  planObjekte.some((o) => (o.art === "kreis" || istHecke(o)) && istNeu(o, raster, s)) ? ["neue-pflanzen"] : [];

function istNeu(o, raster, s) {
  const { h, spalten, zeilen, zelle } = raster;
  const zellen = istHecke(o) ? heckenZellen(o, raster, s) : zellenVon(o, raster);
  const weit = istHecke(o) ? Math.round(s.neuHeckeUmM / zelle) : 0;
  const etwasUm = (k) => {
    const x = k % spalten, y = Math.floor(k / spalten);
    for (let yy = Math.max(0, y - weit); yy <= Math.min(zeilen - 1, y + weit); yy++) {
      for (let xx = Math.max(0, x - weit); xx <= Math.min(spalten - 1, x + weit); xx++) if (h[yy * spalten + xx] >= s.dichtAbM) return true;
    }
    return false;
  };
  return zellen.length > 0 && zellen.filter(etwasUm).length < s.neuUnterAnteil * zellen.length;
}

// -------------------------------------------------------------------------
// 5. Nach der Rechnung: sonnig, halbschattig oder schattig?
// -------------------------------------------------------------------------
// In diesem Abschnitt sind überall:
//   ergebnis   die Minuten direkter Sonne am Tag, je Ziel und Monat – aus
//              starteRechnung (sonnenlauf.js), beschrieben bei rechneTage in
//              schatten.js
//   raster     das Raster, mit dem gerechnet wurde
//   zeitraum   sein Name in sonne.js (zeitraeume): "gartenjahr", "fruehling",
//              "sommer" oder "herbst". Jeder Monat darin zählt gleich viel (K).

// Zellen ohne Stufe: Häuser, Lücken im Höhenmodell und alles außerhalb des
// Grundstücks
export const KEINE_STUFE = 255;

// In welche Stufe gehören so viele Stunden? Ihre Nummer in STANDARD.stufen –
// die letzte beginnt bei 0 Stunden, darum passt immer eine.
const stufenNummer = (stunden, s) => s.stufen.findIndex(({ abH }) => stunden >= abH);
const stufenName = (stunden, s) => s.stufen[stufenNummer(stunden, s)].name;

// Was der Plan im Thema „Sonne“ zeigt. Rückgabe:
//   stunden    je Ziel: Stunden direkte Sonne am Tag
//   klassen    je Zelle die Nummer ihrer Stufe (0 = die sonnigste) oder
//              KEINE_STUFE; sehr kleine Flecken sind geglättet
//   flaechen   je Stufe ihre Fläche in m²: { sonnig, halbschattig, schattig }
export function auswerten(ergebnis, raster, zeitraum, s = STANDARD) {
  const stunden = stundenJeZiel(ergebnis, "minuten", SONNE.zeitraeume[zeitraum], raster.ziele.keys());
  const klassen = klassenAus(raster, (i) => stufenNummer(stunden[i], s), s);
  const zellen = s.stufen.map(() => 0);
  for (const k of raster.ziele) zellen[klassen[k]]++;
  const flaechen = Object.fromEntries(s.stufen.map(({ name }, i) => [name, zellen[i] * raster.zelle ** 2]));
  return { stunden, klassen, flaechen };
}

// Schatten zu einer Uhrzeit (Frage F5). licht: aus lichtZurZeit (schatten.js).
// Rückgabe: je Zelle 0 = Sonne, 1 = Schatten oder KEINE_STUFE – so geglättet
// und in derselben Form wie „klassen“ oben.
export const uhrzeitStufen = (licht, raster, s = STANDARD) =>
  klassenAus(raster, (i) => (licht[i] >= 255 * s.uhrzeitSonneAb ? 0 : 1), s);

// Je Zelle ihre Klasse: klasseVon(i) nennt die des Ziels Nummer i.
function klassenAus(raster, klasseVon, s) {
  const klassen = new Uint8Array(raster.h.length).fill(KEINE_STUFE);
  raster.ziele.forEach((k, i) => {
    klassen[k] = klasseVon(i);
  });
  glaetten(klassen, raster, s.glaettenMinZellen);
  return klassen;
}

// Kleine Flecken gehen in ihrer Umgebung auf (Festlegung L): Ein
// zusammenhängender Fleck mit weniger als „mindestens“ Zellen bekommt die
// Klasse, die die meisten Zellen rund um ihn haben. Liegt rundherum gar kein
// Ziel, bleibt er. Das geht so lange, bis kein kleiner Fleck mehr übrig ist:
// Zwei kleine nebeneinander können zusammen immer noch zu klein sein.
// (Zusammenhängend heißt: Seite an Seite, nicht nur über Eck.)
function glaetten(klassen, { spalten, ziele }, mindestens) {
  const nachbarn = (k) => [k - spalten, k + spalten, ...(k % spalten ? [k - 1] : []), ...((k + 1) % spalten ? [k + 1] : [])];
  const gehoertDazu = (k) => klassen[k] !== undefined && klassen[k] !== KEINE_STUFE;
  let geaendert = true;
  while (geaendert) {
    geaendert = false;
    const gesehen = new Uint8Array(klassen.length), flecken = [];
    for (const anfang of ziele) {
      if (gesehen[anfang]) continue;
      gesehen[anfang] = 1;
      const fleck = [anfang];
      for (const k of fleck) {
        for (const q of nachbarn(k)) {
          if (gesehen[q] || klassen[q] !== klassen[anfang]) continue;
          gesehen[q] = 1;
          fleck.push(q);
        }
      }
      if (fleck.length < mindestens) flecken.push(fleck);
    }
    for (const fleck of flecken) {
      const eigene = klassen[fleck[0]], zahl = new Map();
      for (const k of fleck) {
        for (const q of nachbarn(k)) if (gehoertDazu(q) && klassen[q] !== eigene) zahl.set(klassen[q], (zahl.get(klassen[q]) || 0) + 1);
      }
      if (!zahl.size) continue;
      const [haeufigste] = [...zahl].reduce((a, b) => (b[1] > a[1] ? b : a));
      for (const k of fleck) klassen[k] = haeufigste;
      geaendert = true;
    }
  }
}

// -------------------------------------------------------------------------
// 6. Eine angetippte Stelle, ein ganzes Beet
// -------------------------------------------------------------------------
// Beide Funktionen nennen dieselben Dinge (die Sätze dazu macht
// standorttexte.js):
//   andere        { zeitraum, stufe }, wenn die andere Lesart – im Gartenjahr
//                 der Hochsommer, im Hochsommer das Gartenjahr (F2) – eine
//                 andere Stufe ergibt; sonst null
//   tageszeit     { morgens, mittags, nachmittags } in Stunden (W)
//   letzteSonne   Minute des Tages, bis zu der im Juni und Juli die Sonne
//                 scheint; 0, wenn sie nach 15 Uhr nicht mehr kommt
//   band          je Monat { monat, stunden, stufe }

// Eine angetippte Stelle. punkt: [Ost, Nord] in Metern (UTM).
// Rückgabe: null – dort ist ein Haus (auch der Rand seines Dachs), eine Lücke im
// Höhenmodell oder gar kein Grundstück – oder
//   { stunden, stufe, andere, tageszeit, letzteSonne, band, unterKrone }
// Es zählt das Mittel der 3 × 3 Zellen um den Tipp, aus dem Ergebnis selbst,
// nicht aus den geglätteten Stufen (L). Neben einer Hecke oder einem hohen
// Beet gehören nur die Zellen dazu, die etwa gleich hoch liegen.
export function stelle(ergebnis, raster, punkt, zeitraum, s = STANDARD) {
  const { spalten, ziele, zielZ } = raster;
  const hier = zelleBei(raster, ...punkt);
  if (!hier) return null;
  const mitte = hier.y * spalten + hier.x, nummer = ziele.indexOf(mitte);
  if (nummer < 0) return null;

  const weit = (s.tippFensterZellen - 1) / 2, nummern = [];
  ziele.forEach((k, i) => {
    const nah = Math.abs((k % spalten) - hier.x) <= weit && Math.abs(Math.floor(k / spalten) - hier.y) <= weit;
    if (nah && Math.abs(zielZ[k] - zielZ[mitte]) <= s.tippHoeheM) nummern.push(i);
  });
  const stundenIm = (name) => mittel(stundenJeZiel(ergebnis, "minuten", SONNE.zeitraeume[name], nummern));
  const stunden = stundenIm(zeitraum), stufe = stufenName(stunden, s);
  return {
    stunden,
    stufe,
    andere: andereLesart(zeitraum, stufe, (name) => stufenName(stundenIm(name), s)),
    ...uebersJahr(ergebnis, nummern, zeitraum, s),
    unterKrone: ergebnis.unterKrone[nummer] === 1,
  };
}

// Ein Objekt des Gartens (garten.objekte): ein Beet, der Rasen, der Boden unter
// einem Baum. Rückgabe: null – eine Linie, ein Gebäude, ganz außerhalb – oder
//   { mittel, unten, oben, stufe, anteile, andere, tageszeit, letzteSonne,
//     band, anteilUnterKrone, anteilUnterH, neu }
//   mittel             Stunden am Tag, im Mittel der ganzen Fläche
//   unten, oben        zwischen diesen Stunden liegen fast alle Stellen
//   anteile            welcher Teil der Fläche in welcher Stufe liegt:
//                      { sonnig: 0.2, halbschattig: 0.5, schattig: 0.3 }
//   stufe              die Stufe, in der mindestens 70 % liegen, oder null
//   andere             wie oben – die Stufe, in der auch dort mindestens 70 %
//                      liegen und das Mittel dazu
//   anteilUnterKrone   welcher Teil unter einer Baumkrone liegt
//   anteilUnterH       welcher Teil unter 4 Stunden hat (rasenKnappH)
//   neu                ein Baum, der im Höhenmodell fehlt: Sein Schatten ist
//                      nicht mitgerechnet
export function objektSonne(ergebnis, raster, objekt, zeitraum, s = STANDARD) {
  if (objekt.art === "linie") return null;
  const zellen = new Set(zellenVon(objekt, raster)), nummern = [];
  raster.ziele.forEach((k, i) => {
    if (zellen.has(k)) nummern.push(i);
  });
  if (!nummern.length) return null;

  const stundenIm = (name) => stundenJeZiel(ergebnis, "minuten", SONNE.zeitraeume[name], nummern);
  const anteileVon = (werte) => s.stufen.map(({ name }) => [name, anteil(werte, (stunden) => stufenName(stunden, s) === name)]);
  const mehrheit = (anteile) => (anteile.find(([, teil]) => teil >= s.stufeMehrheit) || [null])[0];
  // Die andere Lesart steht nur als ein Wort dabei („im Hochsommer sonnig“),
  // und das Band darunter geht nach dem Mittel: Beide müssen dieselbe Stufe
  // meinen.
  const eindeutig = (werte) => {
    const stufe = mehrheit(anteileVon(werte));
    return stufe === stufenName(mittel(werte), s) ? stufe : null;
  };
  const stunden = stundenIm(zeitraum).sort();
  const anteile = anteileVon(stunden), stufe = mehrheit(anteile);
  const [unten, oben] = s.spanneQuantile.map((q) => stunden[Math.round(q * (stunden.length - 1))]);
  return {
    mittel: mittel(stunden),
    unten,
    oben,
    stufe,
    anteile: Object.fromEntries(anteile),
    andere: andereLesart(zeitraum, stufe, (name) => eindeutig(stundenIm(name))),
    ...uebersJahr(ergebnis, nummern, zeitraum, s),
    anteilUnterKrone: anteil(nummern, (i) => ergebnis.unterKrone[i] === 1),
    anteilUnterH: anteil(stunden, (wert) => wert < s.rasenKnappH),
    neu: objekt.art === "kreis" && istNeu(objekt, raster, s),
  };
}

const mittel = (werte) => werte.reduce((summe, wert) => summe + wert, 0) / werte.length;
const anteil = (werte, passt) => werte.filter(passt).length / werte.length;

// Für jede dieser Nummern von Zielen: Stunden am Tag, im Mittel der Monate.
// reihe: "minuten" (der ganze Tag), "morgens" oder "mittags" – im Ergebnis
// stehen darin je Monat hintereinander die Minuten aller Ziele.
function stundenJeZiel(ergebnis, reihe, monate, nummern) {
  const minuten = ergebnis[reihe], zahl = ergebnis.unterKrone.length;
  const anfaenge = monate.map((monat) => ergebnis.monate.indexOf(monat) * zahl);
  return Float32Array.from(nummern, (i) => anfaenge.reduce((summe, anfang) => summe + minuten[anfang + i], 0) / (60 * monate.length));
}

// Welche Stufe hätte es in der anderen Lesart? stufeIm(zeitraum) nennt sie.
function andereLesart(zeitraum, stufe, stufeIm) {
  const anderer = SONNE.andereLesart[zeitraum];
  const andere = anderer ? stufeIm(anderer) : null;
  return andere && andere !== stufe ? { zeitraum: anderer, stufe: andere } : null;
}

// Tageszeit, letzte Sonne und Band – im Mittel über diese Ziele
function uebersJahr(ergebnis, nummern, zeitraum, s) {
  const stundenAm = (reihe, monate) => mittel(stundenJeZiel(ergebnis, reihe, monate, nummern));
  const [ganzerTag, morgens, mittags] = ["minuten", "morgens", "mittags"].map((reihe) => stundenAm(reihe, SONNE.zeitraeume[zeitraum]));
  // Hat die Mehrheit der Stellen im Sommer nach 15 Uhr noch Sonne?
  const abends = nummern.map((i) => ergebnis.letzteSonne[i]).filter((minute) => minute > 0);
  return {
    tageszeit: { morgens, mittags, nachmittags: Math.max(0, ganzerTag - morgens - mittags) },
    letzteSonne: 2 * abends.length >= nummern.length ? Math.round(mittel(abends)) : 0,
    band: ergebnis.monate.map((monat) => {
      const stunden = stundenAm("minuten", [monat]);
      return { monat, stunden, stufe: stufenName(stunden, s) };
    }),
  };
}

// -------------------------------------------------------------------------
// 7. Was schon gerechnet ist
// -------------------------------------------------------------------------
// Gespeichert wird von der Sonne nichts (T1). Solange die Seite offen ist,
// merkt sie sich aber, was sie schon hat, damit „Sonne“ beim zweiten Mal
// gleich da ist – zusammen mit einem dieser Schlüssel. Kommt derselbe Schlüssel
// wieder heraus, gilt das Gemerkte noch.

// Für das Heruntergeladene – Höhen, ihr Stand, Gebäude: Gleicher Ausschnitt,
// gleiche Antwort. (rand: aus randFuer. Gemerkt wird nur, was wirklich ankam:
// War das Kataster nicht erreichbar, soll es beim nächsten Mal wieder gefragt
// werden.)
export const datenSchluessel = (parcels, rand) => Object.values(rahmenUm(parcels, rand)).join(" ");

// Für Raster und Ergebnis: alles, was in bereiteRaster hineingeht (dieselben
// Angaben), und das Jahr. Ein neues Beet ändert daran nichts, ein neues
// Gartenhaus oder eine breitere Hecke schon.
export function ergebnisSchluessel(gitter, parcels, gebaeude, { gebaeudeNah = null, planObjekte = [], stand = null, jahr = bezugsjahr() } = {}) {
  const { west, nord, spalten, zeilen, genau } = gitter;
  return JSON.stringify([
    [west, nord, spalten, zeilen, genau],
    parcels.map((flurstueck) => flurstueck.ring25832),
    [gebaeude, gebaeudeNah].map((liste) => liste && liste.length), // null: nicht erreichbar
    stand,
    jahr,
    planObjekte.filter((o) => istGebaeude(o) || istHecke(o)),
    planObjekte.some(istZaun),
  ]);
}
