// =========================================================================
// Künstliche Luftbilder für die Tests von Schritt 4 (Rasen und Wege)
// -------------------------------------------------------------------------
// Rasen, Terrassen und Wege werden später aus dem Farb- und dem
// Infrarotbild des Landes erkannt (src/analysebild.js, flaechen.js,
// zauberstab.js). Echte Bilder gibt es in der Arbeitsumgebung gerade nicht
// (die Geodienste sperren sie) – und selbst an echten Bildern weiß niemand
// genau, wo der Rasen aufhört. Dieser Generator zeichnet darum Gärten, deren
// Wahrheit bekannt ist: aus Stücken bekannter Stoffe (Rasen, Pflaster, Kies,
// Erde, Pool, Dächer, Kronen …) mit weichen Kanten, Struktur, Schatten,
// Sensorrauschen und Unschärfe. Die Farben der Stoffe sind Annahmen (Tabelle
// STOFFE, Bauplan 3.2) – an echten Bildern nachzustellen (Schritt C11).
//
// Was er liefert (nur Node, ES-Modul):
//   szene(name, abwandlung)   eine Szene: Grundstück, Kataster, Stücke,
//                             Höhenformen, Sonne, Flugdatum, Infrarot
//   bilder(szene, rahmen)     Farb- und Infrarotbild für einen Rahmen (aus
//                             analysebild.rahmenFuerBild) – als RGBA und
//                             als PNG (pngFarbe, pngInfrarot)
//   hoehen(szene, rahmen)     das Höhengitter (nDOM) wie aus hoehen.js für
//                             einen Rahmen in ganzen Metern (rahmenUm)
//   wahrheit(szene, rahmen)   was wirklich wo ist: je Bildpunkt die Klasse,
//                             je Fläche der Umriss in UTM
//   eingabe(name, abwandlung) alles zusammen für einen Test
//   iou, bewerte              Maße für den Vergleich mit der Wahrheit
//   infoAntwort(datum, kachel) die Auskunft „Flugdatum“ (GML) wie vom Dienst
//
// Ohne Zufall von außen: Alles hängt an einer Saat und an Weltkoordinaten.
// Darum sieht jeder Rahmen dieselbe Szene – zwei überlappende Ausschnitte
// sind in ihrem gemeinsamen Teil Bildpunkt für Bildpunkt gleich (der Test
// prüft das). Das Infrarotbild ist (NIR, R, G) derselben Zeichnung wie das
// Farbbild – also bitgleich in R und G, wie beim echten Dienst.
//
// Die Fälle (Grundstücke in örtlichen Metern ab der Südwest-Ecke) – und
// wofür sie vor allem da sind:
//   testgarten   40 × 30 m, die Szene des Höhen-Nachbaus
//                (tests/hoehen-nachbau.cjs: Haus, 2 Bäume, Hecke im Osten,
//                Häuschen, Grenz- und Nachbarbaum) mit Boden: Terrasse aus
//                Pflaster (x 6–13, y 14–17, der Dachüberstand deckt
//                y 16,5–17), 1 m breiter Weg aus demselben Pflaster
//                (x 13–30, y 14,6–15,6), Stellplatz aus Asphalt (x 0–5,
//                y 2–12), Pool (x 30–34, y 24–28), Kies 3 × 4 m (x 34–37,
//                y 2–6), Erde-Beet (x 2–8, y 27–29,5), sonst Rasen.
//                Sommer (18.06.2025). Die Höhen sind dieselben wie im
//                Höhen-Nachbau (Selbstprüfung). Abwandlung { garage: true }:
//                die neue Garage des Nachbaus – im Luftbild und im Kataster,
//                nicht im Höhenmodell. Abwandlung { streifen: true } (C12,
//                Einbau): dazu ein L-förmiger Pflanzstreifen aus kahler
//                Erde, östlich am Stellplatz und an der Südgrenze entlang
//                (STREIFEN) – er sieht im Winterbild aus wie Pflaster.
//                → die ganze Kette bis zu den Vorschlägen; Terrasse und Weg
//                aus demselben Pflaster auseinanderhalten; Kies ist kein Weg
//   familie      20 × 30 m: Haus mit Schatten, Pflaster-Terrasse mit Pool
//                darin, L-Weg 1 m aus Klinker, Stellplatz aus Asphalt an der
//                Straße neben einer Garage (Kataster), Kiesfläche, Erde-Beet,
//                Holzterrasse, Baum über Rasen, Hecke an der Westgrenze,
//                Nachbarhaus im Osten. Sommer.
//                → alle Arten, Typ, Schatten, Erde, Kies, Pool in Terrasse
//   versatz      familie, aber das Infrarotbild liegt 0,1 m weiter östlich
//                → deckenSich: nein; ohne Infrarot rechnen, nicht überlaufen
//   ohneCir      familie ohne Infrarotbild → der Weg über ExG
//   andererFlug  familie, das Infrarotbild aus einem Winterflug → deckenSich
//   gross        70 × 70 m – mehr als 400.000 Bildpunkte im Rahmen → Grenze
//                vor jeder Anfrage (gezeichnet wird hier nie)
//   schmalweg    25 × 25 m: Weg 0,8 m breit, gut 40 m lang, mit drei Knicken
//                (0°, 45°, gut 139°, 135°); Rasen mit Sägezahn-Rand zu einem
//                Erdstreifen im Norden; Kreisbeet (r 1,5 m)
//                → höchstens 24 Ecken, Teilen, Regel G, Rechenzeit
//   loch         20 × 20 m Rasen mit Beet (3 × 2 m) in der Mitte, einer Krone
//                (r 3 m) über dem Rasen und einem Gully (0,55 × 0,55 m)
//                → Löcher füllen oder auftrennen, Krone über dem Rasen
//   kachelgrenze 24 × 20 m über x = 451.000 (Grenze zweier Luftbild-Kacheln):
//                im Westen ein Winterflug (05.03.2026), im Osten ein
//                Sommerflug (18.06.2025) → einheitlich false, Rasen einzeln
// Dazu (C2, C3 – für flaechen.js und zauberstab.js):
//   reihenhaus   7 × 30 m: Haus Wand an Wand mit den Nachbarn (Kataster),
//                vorne Stellplatz (Asphalt) und Rasen, hinten Terrasse am
//                Haus, Weg 0,9 m aus Klinker an der Westseite, Rasenstreifen;
//                das Nachbarhaus im Osten reicht 3 m tiefer in den Garten
//                → schmale Formen, Schatten von Haus und Nachbarhaus
//   winter       familie im März (05.03.2026): schwaches Grün, kahle Bäume,
//                lange Schatten → Rasen im Winterbild
//   kahl         familie im Februar (10.02.2026), fast ohne Grün
//                → „kaum Grün“: keine Wege und Plätze
//   nachbar      20 × 30 m: der Rasen geht beim Nachbarn ohne Zaun weiter
//                → alles bleibt im Grundstück
//   autoZelt     familie, beim Höhenflug stand ein Auto auf dem Stellplatz
//                und ein Zelt auf dem Rasen (nur im Höhenmodell)
//                → die Höhe sperrt nie, die Löcher werden gefüllt
//   neubau       familie mit einer neuen Garage auf dem Rasen – nur im
//                Luftbild (weder im Kataster noch im Höhenmodell)
//                → bekannte Grenze: sieht aus wie eine befestigte Fläche
//   viele        60 × 60 m Rasen mit 80 Platten (2 × 2 m) → Obergrenze
//   teich        20 × 20 m Rasen mit Pool und dunklem Teich → Teich nie
//   zweiPflaster 20 × 20 m: helle Terrasse, daran ein 1,2 m breiter Weg aus
//                15 % dunklerem Pflaster → Stufen des Zauberstabs
// Dazu (C12 – Probegarten):
//   gezeichnetesBeet  20 × 25 m Rasen im März, entlang zweier Grenzen ein
//                1,5 m breiter Pflanzstreifen aus kahler Erde (sieht im
//                Winter aus wie Pflaster), darin flache Bodendecker; ein
//                Pflasterweg im Rasen → die Option „bekannt“ (das Beet, wie
//                die Nutzerin es gezeichnet hat: BEET_GEZEICHNET)
// Dazu (C12, nach der Prüfung – Beete am Pflaster, BEETE_AM_PFLASTER und
// beetGezeichnet):
//   beetAmPflasterWinter  20 × 30 m im März: Beete aus kahler Erde an einem
//                Stellplatz, einer Terrasse und einem 1 m breiten Weg, dazu
//                ein Weg mitten durch ein Beet → die Kante eines Beets, das
//                ein Stück über das Pflaster (oder zu schmal) gezeichnet ist
//   beetAmPflasterSommer  dieselbe Szene im Juni, die Beete bepflanzt (0,5 m
//                hoch im Höhenmodell) → im Sommer zählen Beete für
//                Befestigtes nicht
//   beetImPflasterWinter / beetImPflasterSommer  20 × 10 m: zwei
//                Terrassen, in der einen ein kleines Beet (0,8 × 0,8 m), in
//                die andere reicht eines als Bucht (BEETE_IN_PFLASTER) → das
//                Füllen der Löcher und das Vereinfachen decken kein
//                gezeichnetes Beet zu
//   beetAmHolzWinter  20 × 12 m im März: ein 1 m breiter Holzsteg an einem
//                Beet aus kahler Erde – fast gleich gefärbt (die Farbe sagt
//                nichts: es gilt die gezeichnete Kante)
// Dazu (C12 – Autos im Höhenmodell, flaechen.js STANDARD.auto):
//   einfahrt     20 × 30 m, Straße im Norden: Einfahrt zur Garage und
//                Vorplatz vor dem Haus (im Schatten des Hauses), darauf Autos
//                nur im Höhenmodell (eines vor dem Garagentor, zwei vor dem
//                Haus) und ein dunkelblaues Auto, das noch dasteht; ein Schuppen
//                (2,4 m) auf dem Rasen, ein Container (2,4 m, graues Dach)
//                auf der Terrasse, eine Hecke (1,8 m) an der Einfahrt
//                → die Einfahrt geht durch die Autos; Schuppen und Hecke
//                bleiben (der Container wird mit der Terrasse gefüllt –
//                bekannte Grenze)
//   hof          (nach der Prüfung) 36 × 40 m: ein großer gepflasterter Hof
//                mit je einem Gegenstand, der an genau einer Grenze der
//                Auto-Regel scheitert (Gartenhaus 2,15 m, Lager über 30 m²,
//                Holzstapel 1,35 m dick und 10 m lang, Pfeiler an einer
//                langen Wand, lichter Strauch),
//                Strauch und Heckenstück im Beet (im Winterbild kahl),
//                Autos nur im Höhenmodell am Beet und am Pool, Sonnenschirm
//                und Transporter nur im Höhenmodell → jede Grenze hält,
//                Beet und Pool bleiben, kein Loch unter Schirm und Transporter
//                Abwandlung { beetstoff }: Strauch und Heckenstück stehen auf
//                einem anderen Boden als „erde“ (z. B. „beeterde“,
//                „mulchGrau“)
//   aufRasen     (nach der Abnahme) 36 × 24 m Rasen: rotes, weißes und graues
//                Auto, Anhänger, Spielhaus (1,8 m) und Gartenhaus (2,2 m) frei
//                auf dem Rasen (AUF_RASEN) → nichts Befestigtes
//   einfahrtEng  (nach der Abnahme) 38 × 28 m: Autos nur im Höhenmodell auf
//                engen Einfahrten – 2,5 m breit neben einer Garage, zwei
//                nebeneinander auf 4,6 m, eines im Schatten eines hohen Hauses
//                (AUTOS_ENG) → die Einfahrten gehen durch
//   stellplatzKlein (Endprüfung) 34 × 28 m: dunkelblaue Autos auf 2,5 × 5 m
//                und zu zweit auf 5 × 5 m, ringsum Rasen (KLEINE_PLAETZE) →
//                je ein Stellplatz; ein niedriges Häuschen mit dunklem Dach
//                auf einer Platte (DUNKLES_HAEUSCHEN) → keine Terrasse
//   amWeg        (Endprüfung) 32 × 28 m: kleines Gartenhaus und Spielhaus an
//                einem 1 m breiten Weg und 0,3 m daneben (AM_WEG) → nur Wege
// Die Beete in schmalweg und loch sind bepflanzt und stehen darum auch im
// Höhenmodell (0,3 bis 0,6 m, Bauplan 3.2).
//
// Weitere Ausgaben: STOFFE und kennwerte(stoff, jahreszeit) (NDVI, ExG,
// Helligkeit eines Stoffs), KLASSE (Klassen der Wahrheit), FAMILIE,
// flugFuer und flugdatumBei (Flugdatum wie vom Dienst), rohHoehen (die
// Höhen vor dem Runden auf Stufen), flaeche und anteilIn (Maße; scheitert
// polygon-clipping, wird auf einem feinen Gitter gemessen – MASSE zählt
// das). Für den Zauberstab (C3): szene(…).zuUtm (örtliche Meter → UTM),
// wahrerBereich (die Wahrheit um einen Tipp), maskeAusRingen, iouMasken
// und anteilMaske (Maße im Raster), eingabe(…, { rand }) (weniger Rand).
//
// Abwandlungen (zweites Argument von szene/eingabe – gegen Überanpassung):
//   saat        Saat für Struktur und Rauschen (Standard 1)
//   hell        Helligkeit, z. B. ±0,15 (alle Farben × (1 + hell))
//   gruen       Grün der Pflanzen, z. B. ±0,2
//   unschaerfe  Gauß in Bildpunkten (Standard 0,6; sinnvoll 0,4 bis 0,9)
//   drehung     die ganze Szene um die Mitte des Grundstücks gedreht (Grad,
//               gegen den Uhrzeiger) – die Sonne bleibt, wo sie ist
//   flug        ein anderes Flugdatum { datum } oder { kacheln }
//   jahreszeit  "sommer", "winter" oder "kahl" (fast kein Grün), statt sie
//               aus dem Flugdatum zu nehmen
//   infrarot    { versatz: [dx, dy] (m), fehlt, andererFlug }
//   garage      (nur testgarten) siehe oben
//   streifen    (nur testgarten) siehe oben – für das Winterbild gedacht
// =========================================================================
import { createRequire } from "node:module";
import polygonClipping from "polygon-clipping";
import * as K from "./kuenstlich.mjs";
import { schreibePng } from "./png-schreiben.mjs";
import * as A from "../src/analysebild.js";
import { rahmenUm } from "../src/hoehen.js";
import { fuelleRinge } from "../src/umriss.js";

const require = createRequire(import.meta.url);
const NACHBAU = require("./hoehen-nachbau.cjs");

// -------------------------------------------------------------------------
// 1. Feste Werte
// -------------------------------------------------------------------------
export const BILDPUNKT_M = A.BILDPUNKT_M;
// Je Bildpunkt 3 × 3 Abtastpunkte: weiche Kanten wie im echten Bild.
const ABTAST = 3;
// Die Sonne beim Bildflug (Grad): von Süd-Südost, im Sommer hoch, im März
// flach – lange Schatten.
export const SONNE = Object.freeze({
  sommer: Object.freeze({ azimut: 170, hoehe: 55 }),
  winter: Object.freeze({ azimut: 170, hoehe: 30 }),
  kahl: Object.freeze({ azimut: 170, hoehe: 28 }),
});
// Im Schatten bleibt vom Licht nur das diffuse Himmelslicht: blau, wenig
// Infrarot. Faktoren für R, G, B, NIR.
export const SCHATTEN_FAKTOR = Object.freeze([0.35, 0.37, 0.5, 0.25]);
// Sensorrauschen (Standardabweichung, Werte 0–255) – vor der Unschärfe.
export const RAUSCHEN = 5;
// Unschärfe (Gauß, Bildpunkte)
export const UNSCHAERFE = 0.6;
// Wie das Höhenmodell weichzeichnet – wie im Höhen-Nachbau
const ZELLE_HOEHEN = 0.5, WEICH_HOEHEN_M = 0.5;

// -------------------------------------------------------------------------
// 2. Die Stoffe (Annahmen, Bauplan 3.2)
// -------------------------------------------------------------------------
// farbe: [R, G, B, NIR] je Jahreszeit (fehlt eine, gilt die vorige:
// kahl → winter → sommer). struktur: wie stark die Helligkeit im Stoff
// schwankt (Werte 0–255, Wertrauschen in Weltkoordinaten mit Zellen von
// „zelle“ Metern); gruen: eine Pflanze (die Abwandlung „gruen“ wirkt auf
// sie); flecken: Stellen aus einem anderen Stoff (Beet: 40 % Erde); fugen:
// Fugenmuster (Abstand in m, etwas dunkler); kahlImWinter: Krone ohne Laub –
// der Boden scheint zur Hälfte durch.
export const STOFFE = Object.freeze({
  rasen: { farbe: { sommer: [80, 120, 55, 175], winter: [95, 110, 70, 125], kahl: [104, 101, 82, 112] }, struktur: 6, zelle: 0.3, gruen: true },
  krone: { farbe: { sommer: [55, 85, 45, 185], winter: [100, 92, 85, 105] }, struktur: 14, zelle: 0.4, gruen: true, kahlImWinter: true },
  hecke: { farbe: { sommer: [45, 75, 40, 150], winter: [45, 75, 40, 130] }, struktur: 10, zelle: 0.3, gruen: true },
  beet: { farbe: { sommer: [70, 100, 50, 160], winter: [98, 90, 70, 124] }, struktur: 8, zelle: 0.3, gruen: true, flecken: { stoff: "erde", anteil: 0.4, zelle: 0.5 } },
  erde: { farbe: { sommer: [110, 88, 68, 125] }, struktur: 6, zelle: 0.3 },
  pflaster: { farbe: { sommer: [155, 152, 148, 158] }, struktur: 4, zelle: 0.3, fugen: 0.3 },
  klinker: { farbe: { sommer: [150, 95, 80, 140] }, struktur: 5, zelle: 0.3, fugen: 0.25 },
  holz: { farbe: { sommer: [125, 118, 108, 128] }, struktur: 5, zelle: 0.3 },
  // Kies: grob gekörnt – im fertigen Bild (nach Mitteln und Unschärfe) eine
  // Streuung in 3 × 3 Bildpunkten um 18, wie im Bauplan (gemessen; glatte
  // Stoffe wie Pflaster, Asphalt, Rasen bleiben unter 2).
  kies: { farbe: { sommer: [190, 185, 175, 192] }, struktur: 100, zelle: 0.2 },
  asphalt: { farbe: { sommer: [80, 82, 85, 82] }, struktur: 3, zelle: 0.3 },
  pool: { farbe: { sommer: [70, 165, 200, 25] }, struktur: 3, zelle: 0.5 },
  teich: { farbe: { sommer: [40, 55, 50, 30] }, struktur: 3, zelle: 0.5 },
  ziegeldach: { farbe: { sommer: [145, 75, 60, 115] }, struktur: 5, zelle: 0.3 },
  flachdach: { farbe: { sommer: [110, 112, 118, 105] }, struktur: 3, zelle: 0.3 },
  // (C2/C3) Dasselbe Pflaster, 15 % dunkler – der Weg im Fall „zweiPflaster“.
  // Steht hinten, damit die Saaten der übrigen Stoffe gleich bleiben (sie
  // hängen an der Stelle in dieser Liste).
  pflasterDunkel: { farbe: { sommer: [131.75, 129.2, 125.8, 134.3] }, struktur: 3.4, zelle: 0.3, fugen: 0.3 },
  // (C12) Kahle Beet-Erde, wie sie im Winter aussieht: grau-braun, kaum
  // gefärbt (Sättigung 0,15 – die Erde-Regel von flaechen.js greift erst ab
  // 0,25) und ohne Grün (NDVI 0,01): „nicht grün und flach“ wie Pflaster. So
  // sah der Pflanzstreifen im Probegarten aus (Bauplan 8.10); echt gemessen
  // in C11 (Coesfeld, April): Beet, Erde, Mulch mit Sättigung 0,13. Steht
  // hinten, damit die Saaten der übrigen Stoffe gleich bleiben.
  beeterde: { farbe: { sommer: [124, 118, 106, 127] }, struktur: 7, zelle: 0.3 },
  // (C12) Ein dunkelblaues Auto: Blau gut 50 über Rot – nach der Farbe
  // „bläulich wie Wasser“, also nie befestigt (so lagen auch Teile echter
  // Autos in Coesfeld: bis 48 % ihrer Erhebung „bläulich“, Bauplan 8.11),
  // weniger Infrarot als Rot (NDVI um −0,07 – Lack ist kein Grün),
  // Helligkeit um 54. Steht hinten (Saaten, siehe oben).
  auto: { farbe: { sommer: [32, 46, 84, 28] }, struktur: 3, zelle: 0.3 },
  // (C12, nach der Prüfung) Ein lichter Strauch: Laub wie eine Krone, aber
  // zwischen den Blättern zu 70 % der gepflasterte Boden darunter (ein
  // junger Strauch, ein Rankgerüst) – im Sommer nur zu knapp einem Drittel
  // grün. Im Winter kahl wie eine Krone. Steht hinten (Saaten, siehe oben).
  strauchLicht: { farbe: { sommer: [55, 85, 45, 185], winter: [100, 92, 85, 105] }, struktur: 14, zelle: 0.4, gruen: true, kahlImWinter: true, flecken: { stoff: "pflaster", anteil: 0.7, zelle: 0.3 } },
  // (C12, nach der Abnahme) Grauer Rindenmulch – kaum brauner als Pflaster –
  // und der Lack weiterer Gegenstände (weißes und rotes Auto, helle Plane
  // eines Anhängers); ein graues Auto ist „asphalt“. Stehen hinten.
  mulchGrau: { farbe: { sommer: [96, 88, 80, 99] }, struktur: 8, zelle: 0.3 },
  autoWeiss: { farbe: { sommer: [225, 226, 228, 215] }, struktur: 2, zelle: 0.3 },
  autoRot: { farbe: { sommer: [165, 30, 35, 160] }, struktur: 2, zelle: 0.3 },
  plane: { farbe: { sommer: [120, 122, 118, 125] }, struktur: 3, zelle: 0.3 },
});
const STOFF_NAMEN = Object.keys(STOFFE);
const JAHRESZEITEN = ["sommer", "winter", "kahl"];

// NDVI und ExG eines Stoffs (ohne Schatten und Rauschen) – für Tests.
export function kennwerte(stoff, jahreszeit = "sommer") {
  const f = farbeVon(STOFFE[stoff], jahreszeit);
  const [r, g, b, n] = f, s = r + g + b;
  return { ndvi: (n - r) / (n + r), exg: (2 * g - r - b) / s, hell: s / 3, farbe: f };
}
function farbeVon(st, zeit) {
  return st.farbe[zeit] || (zeit === "kahl" && st.farbe.winter) || st.farbe.sommer;
}

// Die Klassen der Wahrheit je Bildpunkt (wahrheit().klasse)
export const KLASSE = Object.freeze({ keine: 0, rasen: 1, terrasse: 2, weg: 3, stellplatz: 4, pool: 5, nicht: 6, baum: 7, gebaeude: 8, hecke: 9 });

// -------------------------------------------------------------------------
// 3. Bausteine der Fälle (örtliche Meter: x nach Osten, y nach Norden)
// -------------------------------------------------------------------------
const rechteck = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];
const boden = (name, stoff, typ, geo) => ({ name, stoff, typ, ...geo });

// Ein Haus mit Satteldach (First Ost–West) – im Luftbild das Dach samt
// Überstand, im Kataster die Wände, im Höhenmodell die Form aus
// kuenstlich.mjs.
function haus({ name = "haus", x0, y0, breite, tiefe, traufe, first, ueberstand = 0.5, stoff = "ziegeldach", kataster = true, imBild = true, imHoehen = true }) {
  const profil = K.haus(x0, y0, breite, tiefe, traufe, first, ueberstand);
  return {
    oben: imBild ? [{ name, stoff, art: "dach", ring: rechteck(x0 - ueberstand, y0 - ueberstand, x0 + breite + ueberstand, y0 + tiefe + ueberstand), deckt: true, profil, unten: 0, hoehe: first }] : [],
    formen: imHoehen ? [profil] : [],
    kataster: kataster ? [rechteck(x0, y0, x0 + breite, y0 + tiefe)] : [],
  };
}
// Ein Baum: Krone als Kreis (Kuppel oder Kegel), Krone ab „unten“. (C12:
// „stoff“ – auch ein lichter Strauch, Stoff „strauchLicht“.)
function baum({ name = "baum", x, y, hoehe, radius, unten, kegel = false, imBild = true, imHoehen = true, stoff = "krone" }) {
  const profil = kegel ? K.kegel(x, y, hoehe, radius, unten) : K.kuppel(x, y, hoehe, radius, unten);
  return {
    oben: imBild ? [{ name, stoff, art: "krone", kreis: { mitte: [x, y], radius }, deckt: false, profil, unten, hoehe }] : [],
    formen: imHoehen ? [profil] : [],
    kataster: [],
  };
}
// Ein Quader mit flachem Dach (Hecke, Häuschen, Garage, Auto, Zelt):
// Mitte (cx, cy), Ausdehnung nach Osten „laenge“, nach Norden „breite“.
function quader({ name, stoff = "flachdach", art = "dach", cx, cy, laenge, breite, hoehe, deckt = true, kataster = false, imBild = true, imHoehen = true }) {
  const profil = K.quader(cx, cy, laenge, breite, hoehe);
  const ring = rechteck(cx - laenge / 2, cy - breite / 2, cx + laenge / 2, cy + breite / 2);
  return {
    oben: imBild ? [{ name, stoff, art, ring, deckt, profil, unten: 0, hoehe }] : [],
    formen: imHoehen ? [profil] : [],
    kataster: kataster ? [ring] : [],
  };
}
// (C12) Ein Auto (4,5 m × 1,8 m, um „winkel“ Grad gedreht – 0 = lang nach
// Osten) mit Mitte (cx, cy): im Höhenmodell die Form aus kuenstlich.mjs
// (K.auto), im Luftbild – wenn imBild – ein dunkles Rechteck aus dem Stoff
// „auto“ (dunkelblau). Es verdeckt nichts: In der Wahrheit gehört der Boden darunter dazu
// (ein Auto auf dem Stellplatz ist Stellplatz – wie in der Wahrheit von C11).
// Ohne imBild steht es nur im Höhenmodell (beim Höhenflug geparkt, jetzt weg).
function auto({ name = "auto", cx, cy, winkel = 0, hoehe = 1.5, imBild = true, imHoehen = true }) {
  const profil = K.auto(cx, cy, winkel, hoehe);
  const a = (winkel * Math.PI) / 180, u = [Math.cos(a), Math.sin(a)], v = [-Math.sin(a), Math.cos(a)];
  const ecke = (s, t) => [cx + s * u[0] + t * v[0], cy + s * u[1] + t * v[1]];
  const ring = [ecke(-2.25, -0.9), ecke(2.25, -0.9), ecke(2.25, 0.9), ecke(-2.25, 0.9), ecke(-2.25, -0.9)];
  return {
    oben: imBild ? [{ name, stoff: "auto", art: "auto", ring, deckt: false, profil, unten: 0, hoehe }] : [],
    formen: imHoehen ? [profil] : [],
    kataster: [],
    // die Grundfläche (örtliche Meter) – für die Prüfungen
    ring,
  };
}
export { auto as autoBaustein };

// Ein Weg entlang einer Linie (Breite b): Rechtecke je Abschnitt und runde
// Knicke, zu einer Fläche vereinigt (örtliche Meter).
function wegFlaeche(linie, b) {
  const teile = [];
  for (let i = 0; i + 1 < linie.length; i++) {
    const [ax, ay] = linie[i], [bx, by] = linie[i + 1];
    const l = Math.hypot(bx - ax, by - ay), nx = (-(by - ay) / l) * (b / 2), ny = ((bx - ax) / l) * (b / 2);
    teile.push([[[ax + nx, ay + ny], [ax - nx, ay - ny], [bx - nx, by - ny], [bx + nx, by + ny], [ax + nx, ay + ny]]]);
  }
  for (let i = 1; i + 1 < linie.length; i++) teile.push([kreisRing(linie[i], b / 2, 24)]);
  const vereint = polygonClipping.union(...teile);
  return { ringe: vereint[0] };
}
const kreisRing = ([x, y], r, n = 64) => {
  const ring = [];
  for (let i = 0; i < n; i++) ring.push([x + r * Math.cos((2 * Math.PI * i) / n), y + r * Math.sin((2 * Math.PI * i) / n)]);
  ring.push(ring[0].slice());
  return ring;
};
// Sägezahn: ein Streifen von y = unten bis oben, dessen Südkante ein
// Sägezahn ist (Zähne „periode“ m breit, „tiefe“ m tief), von x0 bis x1.
function saegezahn(x0, x1, unten, tiefe, oben, periode) {
  const ring = [[x0, oben]];
  for (let x = x0, z = 0; x <= x1 + 1e-9; x += periode / 2, z++) ring.push([Math.min(x, x1), z % 2 ? unten : unten + tiefe]);
  ring.push([x1, oben], [x0, oben]);
  return ring;
}

// (C12) Die Autos im Fall „einfahrt“ (örtliche Meter; Grundfläche 4,5 m ×
// 1,8 m, winkel 90 = lang nach Norden): (a) und (a2) nur im Höhenmodell,
// (b) auch im Luftbild.
export const AUTOS_EINFAHRT = Object.freeze({
  a: Object.freeze({ cx: 15.5, cy: 17.5, winkel: 90, hoehe: 1.5 }),
  a2: Object.freeze([Object.freeze({ cx: 8, cy: 19.55, winkel: 90, hoehe: 1.5 }), Object.freeze({ cx: 10.1, cy: 19.55, winkel: 90, hoehe: 1.5 })]),
  b: Object.freeze({ cx: 15.75, cy: 24.5, winkel: 90, hoehe: 1.5 }),
});

// (C12, nach der Prüfung) Die Gegenstände im Fall „hof“ – je ein
// geschlossener Ring in örtlichen Metern (Kreise als Vieleck), für die
// Prüfungen in tests/flaechen.test.mjs (Abschnitt 12b). Die für Fund 4 der
// Prüfung scheitern je an genau EINER Grenze der Auto-Regel (STANDARD.auto
// in flaechen.js) – so nageln die Prüfungen jede Grenze fest.
export const HOF = Object.freeze({
  // Fund 1 – Gehölz, im Winterbild kahl: ein Strauch im Beet am Rand des
  // Hofs (ragt 1 m über das Pflaster) und ein sommergrünes Heckenstück
  // (5 m × 1,6 m, 1,5 m hoch) im Beet an der Westgrenze
  strauch: kreisRing([7, 35.5], 1.5, 48), strauchbeet: rechteck(5, 33, 7.5, 38),
  hecke: rechteck(0, 22.5, 1.6, 27.5),
  // Fund 3 – Autos nur im Höhenmodell: neben einem Beet (im Sommer bepflanzt,
  // im Höhenmodell 0,5 m hoch) und direkt am Pool auf der Terrasse
  beet: rechteck(28, 30, 30, 36), autoAmBeet: rechteck(30.1, 30.75, 31.9, 35.25),
  pool: rechteck(28, 3, 32, 6.5), autoAmPool: rechteck(26.2, 2.5, 28, 7),
  // Fund 2 – nur im Höhenmodell (Sommerflug), im Luftbild Pflaster: ein
  // aufgespannter Sonnenschirm (Ø 3 m, 2,0 bis 2,6 m) auf der Terrasse und
  // ein Transporter (5,5 m × 2 m, 2,6 m) auf dem Hof
  schirm: kreisRing([19, 5], 1.5, 48), transporter: rechteck(16, 22.5, 21.5, 24.5),
  // Fund 4 – je Grenze ein Gegenstand (in Klammern die Grenze):
  gartenhaus: rechteck(9, 20, 14, 24), // Flachdach 2,15 m, 5 m × 4 m (hoeheMedianMax)
  lager: rechteck(13, 28, 20, 34.5), // unter einer Plane, 1,4 m, 7 m × 6,5 m (flaecheMax)
  stapelKurz: rechteck(34.65, 22, 36, 27), // Holzstapel 1,35 m dick, 5 m lang (breiteMin)
  stapelLang: rechteck(0, 29.5, 1.8, 39.5), // Holzstapel 1,8 m dick, 10 m lang (laengeMax)
  pfeiler: rechteck(25, 38.2, 27.5, 40), // Pfeiler (1,4 m) an einer langen, schmalen Wand an der Straße (oeffnenAnteilMin)
  licht: kreisRing([24, 25], 1.5, 48), // lichter Strauch, im Sommer zu gut 20 % grün (gruenMax)
});
// (C12, nach der Abnahme) Was im Fall „aufRasen“ frei auf dem Rasen steht, im
// Luftbild wie im Höhenmodell: [Name, Stoff, Mitte x, y, Länge, Breite, Höhe]
export const AUF_RASEN = Object.freeze([
  ["autoRot", "autoRot", 7, 6, 4.5, 1.8, 1.5],
  ["autoWeiss", "autoWeiss", 18, 6, 4.5, 1.8, 1.5],
  ["autoGrau", "asphalt", 29, 6, 4.5, 1.8, 1.5],
  ["anhaenger", "plane", 7, 16, 3.5, 1.8, 1.7],
  ["spielhaus", "holz", 18, 16, 2, 1.8, 1.8],
  ["gartenhaus", "flachdach", 29, 16, 2.8, 2.3, 2.2],
]);
// … und die Autos im Fall „einfahrtEng“ (Grundflächen, lang nach Norden)
export const AUTOS_ENG = Object.freeze({
  schmal: rechteck(6.5, 14.75, 8.3, 19.25), // Einfahrt 2,5 m breit
  zweiWest: rechteck(17.4, 14.75, 19.2, 19.25), zweiOst: rechteck(19.5, 14.75, 21.3, 19.25), // 4,6 m breit, 0,3 m Luft
  schatten: rechteck(32.7, 14.75, 34.5, 19.25), // 4 m breit, neben einem 6 m hohen Haus
});
// (C12, Endprüfung) Die kleinen Stellplätze des Falls „stellplatzKlein“ und
// das Häuschen mit dunklem Dach auf seiner Platte (Grundflächen) …
export const KLEINE_PLAETZE = Object.freeze({
  einAuto: rechteck(6, 23, 8.5, 28), // 2,5 × 5 m, darauf ein dunkelblaues Auto
  zweiAutos: rechteck(18, 23, 23, 28), // 5 × 5 m, zwei dunkelblaue Autos
});
export const DUNKLES_HAEUSCHEN = rechteck(28, 9, 30, 11);
// … und was im Fall „amWeg“ neben einem 1 m breiten Gartenweg steht: [Name,
// Stoff, Kante (x) des Wegs + Abstand, Mitte y, Breite (x), Länge (y), Höhe]
export const AM_WEG = Object.freeze([
  ["gartenhaus am Weg", "flachdach", 7, 8, 2.3, 2.8, 2.1],
  ["spielhaus am Weg", "holz", 7, 18, 1.9, 2, 1.8],
  ["gartenhaus 0,3 m daneben", "flachdach", 21.3, 8, 2.3, 2.8, 2.1],
  ["spielhaus 0,3 m daneben", "holz", 21.3, 18, 1.9, 2, 1.8],
]);
// Ein aufgespannter Sonnenschirm im Höhenmodell: ein flacher Kegel von
// 2,6 m (Mitte) auf 2,0 m (Rand).
const schirmProfil = (cx, cy, r) => (x, y) => { const d = Math.hypot(x - cx, y - cy); return d <= r ? 2.6 - 0.6 * (d / r) : 0; };

// Die Fälle (siehe Kopf). Jede Funktion bekommt die Abwandlung und gibt eine
// Beschreibung in örtlichen Metern zurück.
const S = NACHBAU.SZENE, G = NACHBAU.GARAGE;
const DEFS = {
  testgarten: (ab) => ({
    bezug: [NACHBAU.OST0, NACHBAU.NORD0],
    grundstueck: [rechteck(0, 0, NACHBAU.BREITE, NACHBAU.TIEFE)],
    flug: { datum: "2025-06-18" },
    boden: [
      boden("terrasse", "pflaster", "terrasse", { ring: rechteck(6, 14, 13, 17) }),
      boden("weg", "pflaster", "weg", { ring: rechteck(13, 14.6, 30, 15.6) }),
      boden("stellplatz", "asphalt", "stellplatz", { ring: rechteck(0, 2, 5, 12) }),
      boden("pool", "pool", "pool", { ring: rechteck(30, 24, 34, 28) }),
      boden("kies", "kies", "terrasse", { ring: rechteck(34, 2, 37, 6) }),
      boden("beet", "erde", null, { ring: rechteck(2, 27, 8, 29.5) }),
      // (C12, Einbau) Der Pflanzstreifen – nur mit { streifen: true }.
      ...(ab.streifen ? [boden("streifen", "beeterde", null, { ring: STREIFEN.ring }), boden("bodendecker", "rasen", null, { ring: rechteck(...STREIFEN.gruen) })] : []),
    ],
    // Genau die Formen von formenDerSzene im Höhen-Nachbau (gleiche Zahlen,
    // gleiche Reihenfolge der Argumente) – so sind die Höhen gleich.
    objekte: [
      haus({ x0: S.haus.x0, y0: S.haus.y0, breite: S.haus.breite, tiefe: S.haus.tiefe, traufe: S.haus.traufe, first: S.haus.first }),
      baum({ name: "kuppelBaum", x: S.kuppelBaum.x, y: S.kuppelBaum.y, hoehe: S.kuppelBaum.hoehe, radius: S.kuppelBaum.radius, unten: S.kuppelBaum.unten }),
      baum({ name: "kegelBaum", x: S.kegelBaum.x, y: S.kegelBaum.y, hoehe: S.kegelBaum.hoehe, radius: S.kegelBaum.radius, unten: S.kegelBaum.unten, kegel: true }),
      quader({ name: "hecke", stoff: "hecke", art: "hecke", cx: S.hecke.x, cy: (S.hecke.y0 + S.hecke.y1) / 2, laenge: S.hecke.breite, breite: S.hecke.y1 - S.hecke.y0, hoehe: S.hecke.hoehe }),
      quader({ name: "haeuschen", cx: S.haeuschen.x, cy: S.haeuschen.y, laenge: S.haeuschen.laenge, breite: S.haeuschen.breite, hoehe: S.haeuschen.hoehe }),
      baum({ name: "grenzbaum", x: S.grenzbaum.x, y: S.grenzbaum.y, hoehe: S.grenzbaum.hoehe, radius: S.grenzbaum.radius, unten: S.grenzbaum.unten }),
      baum({ name: "nachbarbaum", x: S.nachbarbaum.x, y: S.nachbarbaum.y, hoehe: S.nachbarbaum.hoehe, radius: S.nachbarbaum.radius, unten: S.nachbarbaum.unten }),
      // Die neue Garage: gebaut nach dem Höhenflug – im Luftbild und im
      // Kataster, nicht im Höhenmodell.
      ...(ab.garage ? [quader({ name: "garage", cx: (G.x0 + G.x1) / 2, cy: (G.y0 + G.y1) / 2, laenge: G.x1 - G.x0, breite: G.y1 - G.y0, hoehe: 2.8, kataster: true, imHoehen: false })] : []),
    ],
  }),
  familie: () => ({
    bezug: [400100, 5750200],
    grundstueck: [rechteck(0, 0, 20, 30)],
    flug: { datum: "2025-06-18" },
    boden: [
      boden("strasse", "asphalt", null, { ring: rechteck(-20, -12, 40, -1) }),
      boden("stellplatz", "asphalt", "stellplatz", { ring: rechteck(12.5, 0, 16, 6) }),
      boden("stellplatz", "asphalt", "stellplatz", { ring: rechteck(16, 0, 19, 2) }),
      boden("weg", "klinker", "weg", { ring: rechteck(1, 0, 2, 11) }),
      boden("weg", "klinker", "weg", { ring: rechteck(2, 10, 8, 11) }),
      boden("terrasse", "pflaster", "terrasse", { ring: rechteck(3, 21, 12, 26) }),
      boden("pool", "pool", "pool", { ring: rechteck(6.5, 22.5, 10.5, 25) }),
      boden("kies", "kies", "terrasse", { ring: rechteck(15.5, 9.5, 19, 12.5) }),
      boden("beet", "erde", null, { ring: rechteck(15, 14, 19, 16) }),
      boden("holzterrasse", "holz", "terrasse", { ring: rechteck(15, 21.5, 19, 25.5) }),
    ],
    objekte: [
      haus({ x0: 3, y0: 12, breite: 11, tiefe: 9, traufe: 5, first: 8.5 }),
      quader({ name: "garage", cx: 17.5, cy: 5, laenge: 3, breite: 6, hoehe: 2.6, kataster: true }),
      baum({ name: "baum", x: 7.5, y: 28.4, hoehe: 7, radius: 2.2, unten: 2 }),
      quader({ name: "hecke", stoff: "hecke", art: "hecke", cx: 0.5, cy: 21.5, laenge: 1, breite: 17, hoehe: 1.8 }),
      haus({ name: "nachbarhaus", x0: 23, y0: 6, breite: 8, tiefe: 10, traufe: 6, first: 9 }),
    ],
  }),
  versatz: (ab) => ({ ...DEFS.familie(ab), infrarot: { versatz: [0.1, 0] } }),
  ohneCir: (ab) => ({ ...DEFS.familie(ab), infrarot: { fehlt: true } }),
  andererFlug: (ab) => ({ ...DEFS.familie(ab), infrarot: { andererFlug: true } }),
  gross: () => ({
    bezug: [402100, 5752100],
    grundstueck: [rechteck(0, 0, 70, 70)],
    flug: { datum: "2025-06-18" },
    boden: [],
    objekte: [],
  }),
  schmalweg: () => ({
    bezug: [403100, 5753100],
    grundstueck: [rechteck(0, 0, 25, 25)],
    flug: { datum: "2025-06-18" },
    boden: [
      boden("weg", "pflaster", "weg", wegFlaeche([[2, 2.5], [14, 2.5], [20, 8.5], [12.5, 15], [5.5, 22]], 0.8)),
      boden("erdstreifen", "erde", null, { ring: saegezahn(-1, 26, 23.2, 0.6, 26, 1) }),
      boden("kreisbeet", "beet", null, { kreis: { mitte: [19, 18], radius: 1.5 } }),
    ],
    objekte: [],
    // (C2) Das Kreisbeet ist bepflanzt: im Höhenmodell 0,3 bis 0,6 m hoch
    // (Stoff-Tabelle im Bauplan 3.2: Beet 0,3–0,8 m).
    nurHoehen: [K.kuppel(19, 18, 0.6, 1.5, 0.3)],
  }),
  loch: () => ({
    bezug: [404100, 5754100],
    grundstueck: [rechteck(0, 0, 20, 20)],
    flug: { datum: "2025-06-18" },
    boden: [
      boden("beet", "beet", null, { ring: rechteck(8.5, 9, 11.5, 11) }),
      boden("gully", "asphalt", null, { ring: rechteck(14, 5, 14.55, 5.55) }),
    ],
    objekte: [baum({ name: "baum", x: 5, y: 15, hoehe: 8, radius: 3, unten: 2.5 })],
    // (C2) Das Beet ist bepflanzt: im Höhenmodell 0,5 m hoch (Bauplan 3.2).
    nurHoehen: [K.quader(10, 10, 3, 2, 0.5)],
  }),
  kachelgrenze: () => ({
    bezug: [450988, 5745600],
    grundstueck: [rechteck(0, 0, 24, 20)],
    flug: { kacheln: { "450_5745": "2026-03-05", "451_5745": "2025-06-18" } },
    boden: [
      boden("terrasse", "pflaster", "terrasse", { ring: rechteck(3, 3, 9, 7) }),
      boden("weg", "pflaster", "weg", { ring: rechteck(9, 4.5, 20, 5.5) }),
    ],
    objekte: [baum({ name: "baum", x: 17, y: 14, hoehe: 7, radius: 2.5, unten: 2 })],
  }),

  // ---- Fälle für flaechen.js und zauberstab.js (C2, C3) ----------------
  // Reihenhaus: 7 m schmal, das Haus über die ganze Breite (Wand an Wand mit
  // den Nachbarn, alle im Kataster). Vorne Stellplatz und Rasen, hinten
  // Terrasse am Haus, ein 0,9 m schmaler Weg aus Klinker an der Westseite,
  // Rasenstreifen. Das Haus des östlichen Nachbarn reicht 3 m weiter in den
  // Garten – sein Schatten fällt auf unseren Rasen, unser eigenes Haus
  // beschattet Terrasse und Rasenanfang.
  reihenhaus: () => ({
    bezug: [405100, 5755100],
    grundstueck: [rechteck(0, 0, 7, 30)],
    flug: { datum: "2025-06-18" },
    boden: [
      boden("strasse", "asphalt", null, { ring: rechteck(-30, -12, 40, -1.5) }),
      boden("stellplatz", "asphalt", "stellplatz", { ring: rechteck(0, 0, 3, 5) }),
      boden("terrasse", "pflaster", "terrasse", { ring: rechteck(0, 15, 7, 18) }),
      boden("weg", "klinker", "weg", { ring: rechteck(0, 18, 0.9, 29) }),
      // die Terrassen der Nachbarn (außerhalb des Grundstücks)
      boden("terrasseWest", "pflaster", null, { ring: rechteck(-7, 15, 0, 18) }),
      boden("terrasseOst", "holz", null, { ring: rechteck(7, 18, 14, 21) }),
    ],
    objekte: [
      haus({ x0: 0, y0: 5, breite: 7, tiefe: 10, traufe: 6, first: 9.5 }),
      haus({ name: "nachbarWest", x0: -7, y0: 5, breite: 7, tiefe: 10, traufe: 6, first: 9.5 }),
      haus({ name: "nachbarOst", x0: 7, y0: 5, breite: 7, tiefe: 13, traufe: 6, first: 10 }),
    ],
  }),
  // Dieselbe Familie im März (Winterflug): schwaches Grün, kahle Bäume
  // (der Boden scheint durch), lange Schatten (Sonne 30°).
  winter: (ab) => ({ ...DEFS.familie(ab), flug: { datum: "2026-03-05" } }),
  // … und im Februar fast ohne Grün (Rasen NDVI um 0,04).
  kahl: (ab) => ({ ...DEFS.familie(ab), flug: { datum: "2026-02-10" }, jahreszeit: "kahl" }),
  // Der Rasen geht beim Nachbarn ohne Zaun weiter – nur das Kataster kennt
  // die Grenze. Haus mit Terrasse, die Nachbarhäuser weiter weg.
  nachbar: () => ({
    bezug: [406100, 5756100],
    grundstueck: [rechteck(0, 0, 20, 30)],
    flug: { datum: "2025-06-18" },
    boden: [
      boden("strasse", "asphalt", null, { ring: rechteck(-30, -12, 50, -1.5) }),
      boden("terrasse", "pflaster", "terrasse", { ring: rechteck(4, 13, 11, 16.5) }),
    ],
    objekte: [
      haus({ x0: 3, y0: 4, breite: 12, tiefe: 9, traufe: 5, first: 8.5 }),
      haus({ name: "nachbarOst", x0: 28, y0: 5, breite: 10, tiefe: 9, traufe: 5, first: 8.5 }),
      haus({ name: "nachbarWest", x0: -14, y0: 5, breite: 10, tiefe: 9, traufe: 5, first: 8.5 }),
    ],
  }),
  // familie – aber beim Höhenflug stand ein Auto auf dem Stellplatz und ein
  // Zelt auf dem Rasen: beides nur im Höhenmodell, nicht im Luftbild (die
  // Höhe darf nie sperren).
  autoZelt: (ab) => ({ ...DEFS.familie(ab), nurHoehen: [K.auto(14.25, 3, 90, 1.5), K.quader(7, 5, 2.6, 2.6, 1.4)] }),
  // familie mit einer neuen Garage auf dem Rasen: im Luftbild, aber weder im
  // Kataster noch im Höhenmodell (eine bekannte Grenze – sie sieht aus wie
  // eine befestigte Fläche).
  neubau: (ab) => {
    const d = DEFS.familie(ab);
    return { ...d, objekte: [...d.objekte, quader({ name: "neubau", cx: 17, cy: 18.75, laenge: 3, breite: 3.5, hoehe: 2.6, imHoehen: false })] };
  },
  // 60 m × 60 m Rasen mit 80 kleinen Platten (2 m × 2 m) – mehr als die
  // 60 Vorschläge, die ein Garten höchstens bekommt.
  viele: () => {
    const platten = [];
    for (let j = 0; j < 8; j++) {
      for (let i = 0; i < 10; i++) {
        const x = 2.5 + i * 6, y = 3 + j * 7.2;
        platten.push(boden(`platte${j * 10 + i + 1}`, "pflaster", "terrasse", { ring: rechteck(x, y, x + 2, y + 2) }));
      }
    }
    return { bezug: [407100, 5757100], grundstueck: [rechteck(0, 0, 60, 60)], flug: { datum: "2025-06-18" }, boden: platten, objekte: [] };
  },
  // Pool und dunkler Teich im Rasen – der Teich wird nie vorgeschlagen.
  teich: () => ({
    bezug: [408100, 5758100],
    grundstueck: [rechteck(0, 0, 20, 20)],
    flug: { datum: "2025-06-18" },
    boden: [
      boden("pool", "pool", "pool", { ring: rechteck(3, 3, 7, 9) }),
      boden("teich", "teich", null, { kreis: { mitte: [14, 13], radius: 2.2 } }),
    ],
    objekte: [],
  }),
  // Eine helle Terrasse (5 m × 4 m), daran ein 1,2 m breiter Weg aus
  // demselben, aber 15 % dunkleren Pflaster – für die Stufen des
  // Zauberstabs („Kleiner“ / „Größer“).
  // (C12) Eine Einfahrt mit Autos im Höhenmodell. Die Straße liegt im
  // Norden; Haus und Garage stehen in der Mitte des Grundstücks (20 × 30 m).
  // Davor: die gepflasterte Einfahrt zur Garage (x 12,5–19, y 15–30) und ein
  // dunkler Vorplatz aus Asphalt vor dem Haus (x 2–12,5, y 17–23) – der
  // Schatten des Hauses fällt nach Norden auf ihn (dort so dunkel, dass er
  // nach der Farbe nie befestigt ist). Hinter dem Haus eine Terrasse aus
  // Pflaster (x 2–12, y 2–7). Beim Höhenflug (Sommer, ein Jahr vor dem
  // Luftbild) parkten Autos, die heute weg sind – nur im Höhenmodell:
  //   (a) eines direkt vor dem Garagentor (es berührt die Garage – so ist
  //       sein Loch nicht ganz von Pflaster umgeben),
  //   (a2) zwei nebeneinander direkt vor dem Haus, zum großen Teil im
  //       Schatten des Hauses (zusammen gut 20 m² – wie im Probegarten).
  // Dazu (b) ein dunkelblaues Auto, das noch dasteht (im Luftbild und im
  // Höhenmodell), mitten auf der Einfahrt; (c) ein Schuppen in Autogröße
  // (2,4 m hoch, Flachdach, nicht im Kataster) auf dem Rasen neben der
  // Einfahrt; (c2) ein ebenso hoher Container mit grauem Dach mitten auf der
  // Terrasse; (d) eine Hecke (1,8 m) an der Ostgrenze entlang der Einfahrt.
  // Die Autos stehen in AUTOS_EINFAHRT (örtliche Meter).
  einfahrt: () => ({
    bezug: [410100, 5760100],
    grundstueck: [rechteck(0, 0, 20, 30)],
    flug: { datum: "2025-06-18" },
    boden: [
      boden("strasse", "asphalt", null, { ring: rechteck(-20, 31, 40, 42) }),
      boden("einfahrt", "pflaster", "stellplatz", { ring: rechteck(12.5, 15, 19, 30) }),
      boden("vorplatz", "asphalt", "stellplatz", { ring: rechteck(2, 17, 12.5, 23) }),
      boden("terrasse", "pflaster", "terrasse", { ring: rechteck(2, 2, 12, 7) }),
    ],
    objekte: [
      haus({ x0: 2, y0: 8, breite: 10, tiefe: 9, traufe: 5, first: 8.5 }),
      quader({ name: "garage", cx: 15.5, cy: 12, laenge: 4, breite: 6, hoehe: 2.6, kataster: true }),
      auto({ name: "autoB", ...AUTOS_EINFAHRT.b }),
      quader({ name: "schuppen", cx: 11, cy: 26.25, laenge: 3, breite: 2.5, hoehe: 2.4 }),
      quader({ name: "container", cx: 6, cy: 4, laenge: 3, breite: 2.5, hoehe: 2.4 }),
      quader({ name: "hecke", stoff: "hecke", art: "hecke", cx: 19.5, cy: 22, laenge: 1, breite: 12, hoehe: 1.8 }),
    ],
    nurHoehen: [AUTOS_EINFAHRT.a, ...AUTOS_EINFAHRT.a2].map((x) => K.auto(x.cx, x.cy, x.winkel, x.hoehe)),
  }),
  // (C12, nach der Prüfung) Ein großer gepflasterter Hof (36 × 40 m, Hof
  // y 20–40 an der Straße im Norden, davor Rasen, im Südwesten das Haus, im
  // Südosten eine Terrasse mit Pool) mit den Gegenständen aus HOF (oben).
  // Sommer; das Winterbild ist die Abwandlung { flug: { datum:
  // "2026-03-05" } } (dann sind Strauch, Heckenstück und lichter Strauch
  // kahl). Abstände zwischen den Gegenständen mindestens 2 m – ihre
  // Erhebungen berühren sich nicht.
  hof: (ab) => ({
    bezug: [412100, 5760100],
    grundstueck: [rechteck(0, 0, 36, 40)],
    flug: { datum: "2025-06-18" },
    boden: [
      boden("strasse", "asphalt", null, { ring: rechteck(-20, 41, 56, 52) }),
      boden("hof", "pflaster", "stellplatz", { ring: rechteck(0, 20, 36, 40) }),
      boden("terrasse", "pflaster", "terrasse", { ring: rechteck(16, 1.5, 33, 9) }),
      boden("pool", "pool", "pool", { ring: HOF.pool }),
      boden("strauchbeet", ab.beetstoff || "erde", null, { ring: HOF.strauchbeet }),
      boden("heckenbeet", ab.beetstoff || "erde", null, { ring: rechteck(0, 22, 1.8, 28) }),
      boden("beet", "erde", null, { ring: HOF.beet }),
    ],
    objekte: [
      haus({ x0: 1, y0: 1, breite: 8, tiefe: 7, traufe: 4, first: 7 }),
      // Fund 1
      baum({ name: "strauch", x: 7, y: 35.5, hoehe: 2.1, radius: 1.5, unten: 0.2 }),
      quader({ name: "hecke", stoff: "krone", art: "hecke", cx: 0.8, cy: 25, laenge: 1.6, breite: 5, hoehe: 1.5 }),
      // Fund 4
      quader({ name: "gartenhaus", cx: 11.5, cy: 22, laenge: 5, breite: 4, hoehe: 2.15 }),
      quader({ name: "lager", cx: 16.5, cy: 31.25, laenge: 7, breite: 6.5, hoehe: 1.4 }),
      quader({ name: "stapelKurz", stoff: "holz", cx: 35.325, cy: 24.5, laenge: 1.35, breite: 5, hoehe: 1.5 }),
      quader({ name: "stapelLang", stoff: "holz", cx: 0.9, cy: 34.5, laenge: 1.8, breite: 10, hoehe: 1.5 }),
      quader({ name: "wand", stoff: "holz", cx: 16, cy: 39.75, laenge: 24, breite: 0.5, hoehe: 2.5 }),
      quader({ name: "pfeiler", stoff: "holz", cx: 26.25, cy: 39.1, laenge: 2.5, breite: 1.8, hoehe: 1.4 }),
      baum({ name: "licht", stoff: "strauchLicht", x: 24, y: 25, hoehe: 2.0, radius: 1.5, unten: 0.2 }),
    ],
    // nur im Höhenmodell: Fund 3 (Autos am Beet und am Pool, das Beet im
    // Sommer 0,5 m hoch bepflanzt) und Fund 2 (Transporter, Sonnenschirm)
    nurHoehen: [K.quader(29, 33, 2, 6, 0.5), K.auto(31, 33, 90), K.auto(27.1, 4.75, 90), K.quader(18.75, 23.5, 5.5, 2, 2.6), schirmProfil(19, 5, 1.5)],
  }),
  // (C12, nach der Abnahme) Sechs Gegenstände frei auf dem Rasen, je
  // mindestens 6 m auseinander und von jedem Pflaster weg.
  aufRasen: () => ({
    bezug: [413100, 5761100],
    grundstueck: [rechteck(0, 0, 36, 24)],
    flug: { datum: "2025-06-18" },
    boden: [],
    objekte: AUF_RASEN.map(([name, stoff, cx, cy, laenge, breite, hoehe]) => quader({ name, stoff, cx, cy, laenge, breite, hoehe })),
  }),
  // (C12, nach der Abnahme) Drei enge Einfahrten zwischen Gebäude und Beet
  // bzw. Rasen, darauf Autos, die nur im Höhenmodell stehen.
  einfahrtEng: () => ({
    bezug: [414100, 5762100],
    grundstueck: [rechteck(0, 0, 38, 28)],
    flug: { datum: "2025-06-18" },
    boden: [
      boden("strasse", "asphalt", null, { ring: rechteck(-20, 29, 58, 38) }),
      boden("schmal", "pflaster", "stellplatz", { ring: rechteck(6, 9, 8.5, 28) }),
      boden("beet", "erde", null, { ring: rechteck(8.5, 9, 10, 28) }),
      boden("zwei", "pflaster", "stellplatz", { ring: rechteck(17, 9, 21.6, 28) }),
      boden("schatten", "pflaster", "stellplatz", { ring: rechteck(31, 9, 35, 28) }),
    ],
    objekte: [
      haus({ x0: 1, y0: 8, breite: 5, tiefe: 16, traufe: 2.5, first: 2.9 }),
      haus({ x0: 12, y0: 8, breite: 5, tiefe: 16, traufe: 2.5, first: 2.9 }),
      haus({ x0: 25, y0: 8, breite: 6, tiefe: 16, traufe: 6, first: 9 }),
    ],
    nurHoehen: [K.auto(7.4, 17, 90), K.auto(18.3, 17, 90), K.auto(20.4, 17, 90), K.auto(33.6, 17, 90)],
  }),
  // (C12, Endprüfung) Zwei Stellplätze, kaum größer als die dunkelblauen
  // Autos darauf (im Luftbild wie im Höhenmodell), ringsum Rasen; dazu ein
  // niedriges Häuschen mit dunklem Dach auf einer Platte mitten im Rasen.
  stellplatzKlein: () => ({
    bezug: [415100, 5763100],
    grundstueck: [rechteck(0, 0, 34, 28)],
    flug: { datum: "2025-06-18" },
    boden: [
      boden("strasse", "asphalt", null, { ring: rechteck(-20, 28, 54, 38) }),
      boden("einAuto", "pflaster", "stellplatz", { ring: KLEINE_PLAETZE.einAuto }),
      boden("zweiAutos", "pflaster", "stellplatz", { ring: KLEINE_PLAETZE.zweiAutos }),
      boden("platte", "pflaster", null, { ring: rechteck(27.7, 8.7, 30.3, 11.3) }),
    ],
    objekte: [
      ...[7.25, 19.25, 21.75].map((cx) => quader({ name: "auto", stoff: "auto", cx, cy: 25.5, laenge: 1.8, breite: 4.5, hoehe: 1.5 })),
      quader({ name: "haeuschen", stoff: "auto", cx: 29, cy: 10, laenge: 2, breite: 2, hoehe: 1.8 }),
    ],
  }),
  // (C12, Endprüfung) Zwei 1 m breite Gartenwege im Rasen, daneben je ein
  // kleines Gartenhaus und ein Spielhaus: direkt am Weg und 0,3 m daneben.
  amWeg: () => ({
    bezug: [416100, 5764100],
    grundstueck: [rechteck(0, 0, 32, 28)],
    flug: { datum: "2025-06-18" },
    boden: [
      boden("strasse", "asphalt", null, { ring: rechteck(-20, 29, 52, 38) }),
      boden("weg1", "pflaster", "weg", { ring: rechteck(6, 3, 7, 28) }),
      boden("weg2", "pflaster", "weg", { ring: rechteck(20, 3, 21, 28) }),
    ],
    objekte: AM_WEG.map(([name, stoff, x, cy, laenge, breite, hoehe]) => quader({ name, stoff, cx: x + laenge / 2, cy, laenge, breite, hoehe })),
  }),
  zweiPflaster: () => ({
    bezug: [409100, 5759100],
    grundstueck: [rechteck(0, 0, 20, 20)],
    flug: { datum: "2025-06-18" },
    boden: [
      boden("terrasse", "pflaster", "terrasse", { ring: rechteck(2, 8, 7, 12) }),
      boden("weg", "pflasterDunkel", "weg", { ring: rechteck(7, 9.4, 19, 10.6) }),
    ],
    objekte: [],
  }),

  // ---- Fall für die Option „bekannt“ (C12, Probegarten) ----------------
  // 20 × 25 m Rasen im Winterbild (März), entlang zweier Grenzen (Nord und
  // Ost) ein 1,5 m breiter Pflanzstreifen aus kahler Erde (beeterde – sieht
  // aus wie Pflaster). An drei Stellen wachsen darin flache Bodendecker
  // (wie Rasen), die an den Rasen stoßen. Mitten im Rasen ein 1 m breiter
  // Pflasterweg (x 5–6, y 3–18), vor dem Grundstück eine Straße. Der Streifen
  // ist ein Beet (nicht vorzuschlagen) – das Kataster kennt ihn nicht, die
  // Nutzerin hat ihn eingezeichnet (BEET_GEZEICHNET).
  gezeichnetesBeet: () => ({
    bezug: [410100, 5760100],
    grundstueck: [rechteck(0, 0, 20, 25)],
    flug: { datum: "2026-03-05" },
    boden: [
      boden("strasse", "asphalt", null, { ring: rechteck(-20, -12, 40, -1) }),
      boden("weg", "pflaster", "weg", { ring: rechteck(5, 3, 6, 18) }),
      boden("beet", "beeterde", null, { ring: rechteck(0, 23.5, 20, 25) }),
      boden("beet", "beeterde", null, { ring: rechteck(18.5, 0, 20, 23.5) }),
      boden("beet", "rasen", null, { ring: rechteck(4, 23.5, 6.5, 24.5) }),
      boden("beet", "rasen", null, { ring: rechteck(12, 23.5, 14.5, 24.5) }),
      boden("beet", "rasen", null, { ring: rechteck(18.5, 8, 19.5, 11) }),
    ],
    objekte: [],
  }),

  // ---- Beete am Pflaster (C12, nach der Prüfung) -----------------------
  // Dieselbe Szene im Winterbild (März: kahle Beet-Erde, flach – sieht aus
  // wie Pflaster) und im Sommerbild (bepflanzt, im Höhenmodell 0,5 m hoch –
  // „unklar“). Wie die Nutzerin die Beete zeichnet – genau, ein Stück über
  // das Pflaster, zu schmal –, steht in BEETE_AM_PFLASTER.
  beetAmPflasterWinter: () => beetAmPflaster(false),
  beetAmPflasterSommer: () => beetAmPflaster(true),
  // Dazu ein Holzsteg an einem Beet aus kahler Erde (März): Holz und Erde
  // sind fast gleich gefärbt (Abstand in R, G, B gut 2 Stufen) – die Farbe
  // sagt dort nichts (der Rückfall in beeteFuerBefestigt). 20 × 12 m Rasen,
  // der Steg 1 m breit (x 2–18, y 4–5), das Beet dahinter (y 5–8,
  // BEETE_AM_PFLASTER.holzsteg).
  // Beete IN Terrassen (C12, nach der Prüfung): ein kleines Beet mitten in
  // einer Terrasse (0,8 × 0,8 m – ein Loch, das bis 1 m² sonst gefüllt
  // würde) und eines, das als Bucht von außen in eine große Terrasse reicht
  // (1,2 × 1 m). Im Winter kahle Erde, im Sommer bepflanzt (0,5 m hoch).
  // BEETE_IN_PFLASTER sagt, wo.
  beetImPflasterWinter: () => beetImPflaster(false),
  beetImPflasterSommer: () => beetImPflaster(true),
  beetAmHolzWinter: () => ({
    bezug: [419100, 5769100],
    grundstueck: [rechteck(0, 0, 20, 12)],
    flug: { datum: "2026-03-05" },
    boden: [
      boden("strasse", "asphalt", null, { ring: rechteck(-20, -12, 40, -1) }),
      boden("holzsteg", "holz", "weg", { ring: rechteck(2, 4, 18, 5) }),
      boden("beetHolzsteg", "beeterde", null, { ring: rechteck(...BEETE_AM_PFLASTER.holzsteg.beet) }),
    ],
    objekte: [],
  }),
};

// (C12, nach der Prüfung) 20 × 30 m Rasen mit vier Stellen, an denen ein
// Beet an Pflaster grenzt (örtliche Meter ab Südwest):
//   - ein Stellplatz aus Asphalt an der Straße (x 1–4, y 0–6), östlich
//     daneben ein 2 m breites Beet (x 4–6),
//   - eine Terrasse 6 × 3 m (x 10–16, y 3–6), dahinter ein 3 m tiefes Beet,
//   - ein 1 m breiter Pflasterweg (x 2–18, y 13–14), dahinter ein 3 m tiefes
//     Beet,
//   - ein 1 m breiter Pflasterweg mitten durch ein Beet von 16 × 8 m
//     (x 2–18, y 20–28; der Weg bei y 23,5–24,5).
// Davor eine Straße. Im Sommer sind die Beete bepflanzt (Stoff „beet“, 0,5 m
// hoch im Höhenmodell), im Winter kahle Erde (Stoff „beeterde“, flach).
function beetAmPflaster(sommer) {
  const erde = sommer ? "beet" : "beeterde";
  const hoch = ([x0, y0, x1, y1]) => K.quader((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, 0.5);
  const B = BEETE_AM_PFLASTER;
  return {
    bezug: sommer ? [418100, 5768100] : [417100, 5767100],
    grundstueck: [rechteck(0, 0, 20, 30)],
    flug: { datum: sommer ? "2025-06-18" : "2026-03-05" },
    boden: [
      boden("strasse", "asphalt", null, { ring: rechteck(-20, -12, 40, -1) }),
      boden("stellplatz", "asphalt", "stellplatz", { ring: rechteck(1, 0, 4, 6) }),
      boden("beetStellplatz", erde, null, { ring: rechteck(...B.stellplatz.beet) }),
      boden("terrasse", "pflaster", "terrasse", { ring: rechteck(10, 3, 16, 6) }),
      boden("beetTerrasse", erde, null, { ring: rechteck(...B.terrasse.beet) }),
      boden("weg", "pflaster", "weg", { ring: rechteck(2, 13, 18, 14) }),
      boden("beetWeg", erde, null, { ring: rechteck(...B.weg.beet) }),
      boden("beetUmWeg", erde, null, { ring: rechteck(...B.wegImBeet.beet) }),
      boden("wegImBeet", "pflaster", "weg", { ring: rechteck(2, 23.5, 18, 24.5) }),
    ],
    objekte: [],
    nurHoehen: sommer ? [B.stellplatz.beet, B.terrasse.beet, B.weg.beet, [2, 20, 18, 23.5], [2, 24.5, 18, 28]].map(hoch) : [],
  };
}

// (C12, nach der Prüfung) 20 × 10 m Rasen mit zwei Terrassen aus Pflaster:
// A (x 1,5–7,5, y 2–6) mit einem kleinen Beet in der Mitte, B (x 9,5–18,5,
// y 1,5–7,5, 54 m²) mit einem Beet, das als Bucht von Norden hineinreicht.
// Davor eine Straße.
export const BEETE_IN_PFLASTER = Object.freeze({
  klein: Object.freeze([4.1, 3.6, 4.9, 4.4]),
  bucht: Object.freeze([13.4, 6.5, 14.6, 7.5]),
});
function beetImPflaster(sommer) {
  const erde = sommer ? "beet" : "beeterde";
  const B = BEETE_IN_PFLASTER;
  const hoch = ([x0, y0, x1, y1]) => K.quader((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, 0.5);
  return {
    bezug: sommer ? [421100, 5771100] : [420100, 5770100],
    grundstueck: [rechteck(0, 0, 20, 10)],
    flug: { datum: sommer ? "2025-06-18" : "2026-03-05" },
    boden: [
      boden("strasse", "asphalt", null, { ring: rechteck(-20, -12, 40, -1) }),
      boden("terrasseA", "pflaster", "terrasse", { ring: rechteck(1.5, 2, 7.5, 6) }),
      boden("terrasseB", "pflaster", "terrasse", { ring: rechteck(9.5, 1.5, 18.5, 7.5) }),
      boden("beetKlein", erde, null, { ring: rechteck(...B.klein) }),
      boden("beetBucht", erde, null, { ring: rechteck(...B.bucht) }),
    ],
    objekte: [],
    nurHoehen: sommer ? [B.klein, B.bucht].map(hoch) : [],
  };
}

// (C12, nach der Prüfung) Die Beete im Fall „beetAmPflaster…“ – je Stelle
// das wahre Beet [x0, y0, x1, y1] (örtliche Meter ab Südwest), die
// Richtung, in der seine Kante zum Pflaster liegt (kante: "west" – sie liegt
// bei x0 – oder "sued" – bei y0), und das Pflaster daneben (der Name in der
// Wahrheit). gezeichnet(stelle, d) → das Beet, wie die Nutzerin es zeichnet:
// die Kante zum Pflaster d Meter ÜBER das Pflaster (d > 0) oder ins Beet
// hinein (d < 0, zu schmal). Beim Weg im Beet ist das Beet eine Fläche um den
// Weg herum (ohne Kante zum Pflaster; d verschiebt nichts).
export const BEETE_AM_PFLASTER = Object.freeze({
  stellplatz: Object.freeze({ beet: Object.freeze([4, 0, 6, 6]), kante: "west", pflaster: "stellplatz" }),
  terrasse: Object.freeze({ beet: Object.freeze([10, 6, 16, 9]), kante: "sued", pflaster: "terrasse" }),
  weg: Object.freeze({ beet: Object.freeze([2, 14, 18, 17]), kante: "sued", pflaster: "weg" }),
  wegImBeet: Object.freeze({ beet: Object.freeze([2, 20, 18, 28]), kante: null, pflaster: "wegImBeet" }),
  // (im Fall „beetAmHolzWinter“)
  holzsteg: Object.freeze({ beet: Object.freeze([2, 5, 18, 8]), kante: "sued", pflaster: "holzsteg" }),
});
export function beetGezeichnet(stelle, d = 0) {
  const s = BEETE_AM_PFLASTER[stelle];
  const [x0, y0, x1, y1] = s.beet;
  if (s.kante === "west") return rechteck(x0 - d, y0, x1, y1);
  if (s.kante === "sued") return rechteck(x0, y0 - d, x1, y1);
  return rechteck(x0, y0, x1, y1);
}

// (C12) Das Beet, wie die Nutzerin es im Fall „gezeichnetesBeet“
// eingezeichnet hat: der L-förmige Pflanzstreifen (örtliche Meter ab
// Südwest). In UTM – auch in einer gedrehten Szene – mit szene(…).zuUtm.
export const BEET_GEZEICHNET = Object.freeze([[0, 23.5], [18.5, 23.5], [18.5, 0], [20, 0], [20, 25], [0, 25], [0, 23.5]].map((p) => Object.freeze(p)));

// (C12, Einbau) Der Pflanzstreifen des Test-Gartens mit { streifen: true }
// (örtliche Meter ab Südwest; dieselben Zahlen wie STREIFEN im
// Luftbild-Nachbau – der Selbsttest vergleicht beide):
//   ring   der Streifen, so wie die Nutzerin ihn als Beet zeichnet: ein L,
//          1,5 m breit – östlich am Stellplatz (x 5–6,5, y 0–12; er stößt an
//          dessen Asphalt) und an der Südgrenze (y 0–1,5) bis x 20. Kahle
//          Erde (beeterde).
//   gruen  Bodendecker am Ostende (3 × 1,5 m), grün wie Rasen: Sie stoßen an
//          den Rasen, wie im Probegarten (Bauplan 8.10).
export const STREIFEN = Object.freeze({
  ring: Object.freeze([[5, 0], [20, 0], [20, 1.5], [6.5, 1.5], [6.5, 12], [5, 12], [5, 0]].map((p) => Object.freeze(p))),
  gruen: Object.freeze([17, 0, 20, 1.5]),
});

// Kurzbeschreibung der Fälle (für Testausgaben).
export const FAELLE = Object.freeze({
  testgarten: "40 × 30 m, Szene des Höhen-Nachbaus mit Terrasse, Weg aus demselben Pflaster, Stellplatz, Pool, Kies, Erde-Beet",
  familie: "20 × 30 m, alle Arten: Haus mit Schatten, Terrasse mit Pool, L-Weg Klinker, Stellplatz an Garage, Kies, Erde, Holz, Baum, Hecke, Nachbarhaus",
  versatz: "familie, Infrarotbild 0,1 m nach Osten verschoben",
  ohneCir: "familie ohne Infrarotbild",
  andererFlug: "familie, Infrarotbild aus einem Winterflug",
  gross: "70 × 70 m – über der Grenze von 400.000 Bildpunkten",
  schmalweg: "25 × 25 m, Weg 0,8 × 40 m mit drei Knicken, Rasen mit Sägezahn-Rand, Kreisbeet",
  loch: "20 × 20 m Rasen mit Beet in der Mitte, Krone über dem Rasen, Gully",
  kachelgrenze: "24 × 20 m über der Kachelgrenze x = 451.000, Westen Winterflug, Osten Sommerflug",
  reihenhaus: "7 × 30 m Reihenhaus: Stellplatz, Terrasse am Haus, Weg 0,9 m (Klinker) an der Seite, Schatten von Haus und Nachbarhaus",
  winter: "familie im März: schwaches Grün, kahle Bäume, lange Schatten",
  kahl: "familie im Februar, fast ohne Grün",
  nachbar: "20 × 30 m, der Rasen geht beim Nachbarn ohne Zaun weiter",
  autoZelt: "familie mit Auto (Stellplatz) und Zelt (Rasen) nur im Höhenmodell",
  neubau: "familie mit einer neuen Garage nur im Luftbild (nicht im Kataster, nicht im Höhenmodell)",
  viele: "60 × 60 m Rasen mit 80 Platten 2 × 2 m",
  teich: "20 × 20 m Rasen mit Pool und dunklem Teich",
  zweiPflaster: "20 × 20 m: helle Terrasse, daran ein Weg aus 15 % dunklerem Pflaster",
  gezeichnetesBeet: "20 × 25 m Rasen im März mit Pflanzstreifen aus kahler Erde entlang zweier Grenzen (Bodendecker darin), Pflasterweg",
  beetAmPflasterWinter: "20 × 30 m im März: Beete aus kahler Erde an Stellplatz, Terrasse und Weg, ein Weg mitten durch ein Beet",
  beetAmPflasterSommer: "20 × 30 m im Juni: bepflanzte Beete an Stellplatz, Terrasse und Weg, ein Weg mitten durch ein Beet",
  beetImPflasterWinter: "20 × 10 m im März: zwei Terrassen, in einer ein kleines Beet aus kahler Erde, in die andere reicht eines als Bucht",
  beetImPflasterSommer: "20 × 10 m im Juni: zwei Terrassen, in einer ein kleines bepflanztes Beet, in die andere reicht eines als Bucht",
  beetAmHolzWinter: "20 × 12 m im März: ein Holzsteg an einem Beet aus kahler Erde (fast gleich gefärbt)",
  einfahrt: "20 × 30 m (C12): Einfahrt und Vorplatz mit Autos nur im Höhenmodell (vor der Garage, zwei vor dem Haus im Schatten), ein dunkelblaues Auto, Schuppen (Rasen) und Container (Terrasse) 2,4 m, Hecke",
  hof: "36 × 40 m (C12, nach der Prüfung): Hof mit je einem Gegenstand für jede Grenze der Auto-Regel, Gehölz (im Winter kahl), Autos am Beet und am Pool, Sonnenschirm und Transporter nur im Höhenmodell",
  aufRasen: "36 × 24 m Rasen (C12, nach der Abnahme): rotes, weißes und graues Auto, Anhänger, Spielhaus und Gartenhaus frei auf dem Rasen",
  einfahrtEng: "38 × 28 m (C12, nach der Abnahme): Autos nur im Höhenmodell auf engen Einfahrten (2,5 m breit; zwei nebeneinander; im Schatten eines hohen Hauses)",
  stellplatzKlein: "34 × 28 m Rasen (C12, Endprüfung): dunkelblaue Autos auf Stellplätzen von 2,5 × 5 m und 5 × 5 m, dazu ein niedriges Häuschen mit dunklem Dach auf einer Platte",
  amWeg: "32 × 28 m Rasen (C12, Endprüfung): kleines Gartenhaus und Spielhaus direkt an einem 1 m breiten Weg und 0,3 m daneben",
});

// -------------------------------------------------------------------------
// 4. Szene: die Beschreibung in UTM umrechnen (samt Drehung)
// -------------------------------------------------------------------------
// Rückgabe (alles in UTM-Metern, Punkte [ost, nord]):
//   { name, bezug, grundstueck: [Ring], gebaeude: [Ring] (Kataster),
//     boden: [Stück] – Nr. 0 ist der Hintergrund (Rasen überall),
//     oben: [Stück] – Dächer, Kronen, Hecken (mit profil(ost, nord) → Höhe),
//     formen: [(ost, nord) → Höhe] – das Höhenmodell,
//     sonne, flug: { datum, kacheln }, jahreszeit, infrarot, abwandlung }
// Stück: { name, stoff, typ, ringe | kreis, … }. Spätere Stücke liegen oben.
export function szene(name, abwandlung = {}) {
  const def = DEFS[name];
  if (!def) throw new Error(`luftbild-kuenstlich: unbekannter Fall „${name}“ (bekannt: ${Object.keys(DEFS).join(", ")}).`);
  const ab = { saat: 1, hell: 0, gruen: 0, unschaerfe: UNSCHAERFE, drehung: 0, ...abwandlung };
  const d = def(ab);
  const [o0, n0] = d.bezug;
  // Drehung um die Mitte des Grundstücks (örtlich).
  let mx = 0, my = 0, z = 0;
  for (const r of d.grundstueck) for (const [x, y] of r.slice(0, -1)) { mx += x; my += y; z++; }
  mx /= z; my /= z;
  const w = (ab.drehung * Math.PI) / 180, cw = Math.cos(w), sw = Math.sin(w);
  const dreh = (p) => (ab.drehung ? [mx + (p[0] - mx) * cw - (p[1] - my) * sw, my + (p[0] - mx) * sw + (p[1] - my) * cw] : p);
  const utm = (p) => { const q = dreh(p); return [o0 + q[0], n0 + q[1]]; };
  const ring = (r) => r.map(utm);
  // Formen der Höhen und Profile nehmen örtliche Meter: zurückdrehen.
  const alsUtmFunktion = (f) =>
    ab.drehung
      ? (o, n) => { const x = o - o0 - mx, y = n - n0 - my; return f(mx + x * cw + y * sw, my - x * sw + y * cw); }
      : (o, n) => f(o - o0, n - n0);
  const geo = (s) => (s.kreis ? { kreis: { mitte: utm(s.kreis.mitte), radius: s.kreis.radius } } : { ringe: (s.ringe || [s.ring]).map(ring) });

  const objekte = d.objekte || [];
  return {
    name,
    bezug: [o0, n0],
    grundstueck: d.grundstueck.map(ring),
    gebaeude: objekte.flatMap((o) => o.kataster).map(ring),
    boden: [{ name: "rasen", stoff: d.hintergrund || "rasen", typ: "rasen", alles: true }, ...(d.boden || []).map((s) => ({ name: s.name, stoff: s.stoff, typ: s.typ, ...geo(s) }))],
    oben: objekte.flatMap((o) => o.oben).map((s) => ({ ...s, ...geo(s), profil: alsUtmFunktion(s.profil), ring: undefined })),
    formen: [...objekte.flatMap((o) => o.formen), ...(d.nurHoehen || [])].map(alsUtmFunktion),
    flug: { datum: null, kacheln: {}, ...(ab.flug || d.flug || {}) },
    jahreszeit: ab.jahreszeit || d.jahreszeit || null,
    infrarot: { versatz: null, fehlt: false, andererFlug: false, ...(d.infrarot || {}), ...(ab.infrarot || {}) },
    abwandlung: ab,
    // (C3) örtliche Meter des Falls ([x, y] ab Südwest, vor der Drehung) →
    // UTM – für Tipps des Zauberstabs an einer bekannten Stelle, auch in
    // einer gedrehten Szene.
    zuUtm: utm,
  };
}

// Das Flugdatum an einer Stelle („JJJJ-MM-TT“ oder null) und die Jahreszeit.
const datumBei = (sz, o, n) => {
  const k = A.kachelVon([o, n]);
  return k in sz.flug.kacheln ? sz.flug.kacheln[k] : sz.flug.datum;
};
// Das Flugdatum an einem Punkt [ost, nord] (für nachgestellte Dienste).
export const flugdatumBei = (sz, [o, n]) => datumBei(sz, o, n) || null;
const jahreszeitVonDatum = (datum) => {
  if (!datum) return null;
  const m = Number(datum.slice(5, 7));
  return m >= 5 && m <= 9 ? "sommer" : "winter";
};
const jahreszeitBei = (sz, o, n) => sz.jahreszeit || jahreszeitVonDatum(datumBei(sz, o, n)) || "sommer";
// Dasselbe als schnelle Funktion (o, n) → Jahreszeit für die Zeichnung:
// ohne Text-Schlüssel je Abtastpunkt, die Kacheln vorher nachgeschlagen.
// fest: eine Jahreszeit für alles (anderer Flug).
function jahreszeitFunktion(sz, fest) {
  if (fest) return () => fest;
  if (sz.jahreszeit) return () => sz.jahreszeit;
  const standard = jahreszeitVonDatum(sz.flug.datum) || "sommer";
  const eintraege = Object.entries(sz.flug.kacheln);
  if (!eintraege.length) return () => standard;
  const tabelle = new Map(eintraege.map(([kachel, datum]) => {
    const [a, b] = kachel.split("_").map(Number);
    return [a * 100000 + b, jahreszeitVonDatum(datum) || standard];
  }));
  return (o, n) => tabelle.get(Math.floor(o / 1000) * 100000 + Math.floor(n / 1000)) || standard;
}

// Was ladeAnalysebild als „flug“ melden würde.
export function flugFuer(sz, rahmen) {
  const kacheln = A.kachelnImRahmen(rahmen).map((k) => ({ kachel: k.kachel, datum: datumBei(sz, ...k.punkt) || null }));
  let w = Infinity, s = Infinity, o = -Infinity, n = -Infinity;
  for (const r of sz.grundstueck) for (const [x, y] of r) { w = Math.min(w, x); o = Math.max(o, x); s = Math.min(s, y); n = Math.max(n, y); }
  const mitte = A.kachelVon([(w + o) / 2, (s + n) / 2]);
  const unter = kacheln.find((k) => k.kachel === mitte);
  return { datum: unter ? unter.datum : null, kacheln, einheitlich: new Set(kacheln.map((k) => k.datum).filter(Boolean)).size <= 1 };
}

// -------------------------------------------------------------------------
// 5. Rauschen ohne Zufall: alles aus einem Hash von ganzen Zahlen
// -------------------------------------------------------------------------
function mische(a, b, c) {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}
// Wertrauschen in Weltkoordinaten (Gitter mit Zellen von „zelle“ Metern,
// weich dazwischen): −1 … 1.
function wertRauschen(x, y, zelle, saat) {
  const gx = x / zelle, gy = y / zelle;
  const ix = Math.floor(gx), iy = Math.floor(gy);
  const fx = gx - ix, fy = gy - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const v00 = mische(ix, iy, saat) / 2147483648 - 1, v10 = mische(ix + 1, iy, saat) / 2147483648 - 1;
  const v01 = mische(ix, iy + 1, saat) / 2147483648 - 1, v11 = mische(ix + 1, iy + 1, saat) / 2147483648 - 1;
  return v00 + (v10 - v00) * sx + (v01 - v00) * sy + (v00 - v10 - v01 + v11) * sx * sy;
}
// Dasselbe mit einem Zwischenspeicher c für die vier Gitterwerte der
// zuletzt benutzten Zelle (je Stoff einer): Die Abtastpunkte liegen 5 cm
// auseinander, eine Zelle ist 20 bis 50 cm groß – meist ist es dieselbe
// Zelle wie eben. Gleiche Rechnung, gleiche Zahlen, nur schneller.
function wertRauschenMit(c, x, y, zelle, saat) {
  const gx = x / zelle, gy = y / zelle;
  const ix = Math.floor(gx), iy = Math.floor(gy);
  if (ix !== c.ix || iy !== c.iy) {
    c.ix = ix; c.iy = iy;
    c.v00 = mische(ix, iy, saat) / 2147483648 - 1; c.v10 = mische(ix + 1, iy, saat) / 2147483648 - 1;
    c.v01 = mische(ix, iy + 1, saat) / 2147483648 - 1; c.v11 = mische(ix + 1, iy + 1, saat) / 2147483648 - 1;
  }
  const fx = gx - ix, fy = gy - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return c.v00 + (c.v10 - c.v00) * sx + (c.v01 - c.v00) * sy + (c.v00 - c.v10 - c.v01 + c.v11) * sx * sy;
}
const neuerSpeicher = () => ({ ix: NaN, iy: NaN, v00: 0, v10: 0, v01: 0, v11: 0 });
// Normalverteiltes Rauschen je Bildpunkt (i, j des 0,15-m-Gitters) und
// Kanal – gleich in jedem Rahmen.
function gaussBei(i, j, kanal, saat) {
  const u1 = (mische(i, j, saat * 16 + kanal * 2 + 1) + 1) / 4294967297;
  const u2 = mische(i, j, saat * 16 + kanal * 2 + 2) / 4294967296;
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

// -------------------------------------------------------------------------
// 6. Zeichnen
// -------------------------------------------------------------------------
// Die Stoffe mit der Abwandlung (hell, gruen) – je Jahreszeit.
function stoffTabelle(ab) {
  const t = {};
  STOFF_NAMEN.forEach((name, nr) => {
    const s = STOFFE[name];
    const farben = {};
    for (const zeit of JAHRESZEITEN) {
      let [r, g, b, n] = farbeVon(s, zeit);
      if (s.gruen && ab.gruen) {
        n = r + (n - r) * (1 + ab.gruen);
        const m = (r + b) / 2;
        g = m + (g - m) * (1 + ab.gruen);
      }
      farben[zeit] = [r, g, b, n].map((v) => v * (1 + ab.hell));
    }
    const [r, g, b] = s.farbe.sommer;
    const saat = (ab.saat | 0) * 131 + nr * 7;
    const flecken = s.flecken ? { ...s.flecken, saat: saat + 3, schwelle: fleckSchwelle(s.flecken.anteil, s.flecken.zelle, saat + 3), speicher: neuerSpeicher() } : null;
    t[name] = { nr, farben, relStruktur: s.struktur / ((r + g + b) / 3), zelle: s.zelle, saat: saat + 1, fugen: s.fugen || 0, flecken, kahlImWinter: !!s.kahlImWinter, speicher: neuerSpeicher() };
  });
  return t;
}
// Schwelle des Wertrauschens, über der ein Fleck liegt (ein Anteil
// „anteil“ der Fläche) – einmal ausgezählt an 20.000 Punkten.
const fleckSchwellen = new Map();
function fleckSchwelle(anteil, zelle, saat) {
  const schluessel = `${anteil}|${zelle}|${saat}`;
  if (!fleckSchwellen.has(schluessel)) {
    const werte = [];
    for (let i = 0; i < 20000; i++) werte.push(wertRauschen((i % 141) * 0.173, Math.floor(i / 141) * 0.191, zelle, saat));
    werte.sort((a, b) => a - b);
    fleckSchwellen.set(schluessel, werte[Math.floor((1 - anteil) * werte.length)]);
  }
  return fleckSchwellen.get(schluessel);
}

// Ein Stück in eine Karte von Abtastpunkten malen: Jeder Punkt, dessen
// Mitte im Stück liegt, bekommt „wert“. Das Raster der Abtastpunkte ist
// global: Punkt (S, T) hat die Mitte ((S + 0,5) · q + dx, (T + 0,5) · q + dy)
// – S nach Osten, T nach Norden gezählt. Die Karte deckt S = s0 … s0 + W − 1
// und T = t0 … t0 − H + 1 (Zeile 0 ist die nördlichste). So hängt jede
// Entscheidung nur von der Lage ab, nicht vom Rahmen.
function male(karte, W, H, s0, t0, q, dx, dy, stueck, wert) {
  const mitteY = (T) => (T + 0.5) * q + dy;
  const ersterS = (x) => Math.ceil((x - dx) / q - 0.5); // kleinstes S mit Mitte ≥ x
  if (stueck.alles) { karte.fill(wert); return; }
  if (stueck.kreis) {
    const [cx, cy] = stueck.kreis.mitte, r = stueck.kreis.radius;
    for (let zeile = 0; zeile < H; zeile++) {
      const y = mitteY(t0 - zeile), d = y - cy;
      if (d <= -r || d >= r) continue;
      const h = Math.sqrt(r * r - d * d);
      const a = Math.max(0, ersterS(cx - h) - s0), b = Math.min(W, ersterS(cx + h) - s0);
      if (b > a) karte.fill(wert, zeile * W + a, zeile * W + b);
    }
    return;
  }
  const kanten = [];
  let minY = Infinity, maxY = -Infinity;
  for (const r of stueck.ringe) {
    for (let i = 0; i + 1 < r.length; i++) {
      const a = r[i], b = r[i + 1];
      if (a[1] === b[1]) continue;
      kanten.push(a, b);
      minY = Math.min(minY, a[1], b[1]);
      maxY = Math.max(maxY, a[1], b[1]);
    }
  }
  if (!kanten.length) return;
  const xs = [];
  for (let zeile = 0; zeile < H; zeile++) {
    const y = mitteY(t0 - zeile);
    if (y < minY || y >= maxY) continue;
    xs.length = 0;
    for (let e = 0; e < kanten.length; e += 2) {
      const a = kanten[e], b = kanten[e + 1];
      if (a[1] > y !== b[1] > y) xs.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
    }
    xs.sort((u, v) => u - v);
    for (let t = 0; t + 1 < xs.length; t += 2) {
      const a = Math.max(0, ersterS(xs[t]) - s0), b = Math.min(W, ersterS(xs[t + 1]) - s0);
      if (b > a) karte.fill(wert, zeile * W + a, zeile * W + b);
    }
  }
}

// Die Zeichnung eines Rahmens (k: Ränder in 15-cm-Schritten) – vor dem
// Runden: Float32Array je Kanal (R, G, B, NIR) für den Rahmen samt Saum
// (für die Unschärfe), dazu die Schatten-Stärke je Bildpunkt.
// verschiebung: [dx, dy] in Metern (der Rahmen des versetzten
// Infrarotbilds); jahreszeit: statt der aus dem Flugdatum (anderer Flug).
function zeichne(sz, k, { verschiebung = [0, 0], jahreszeit = null } = {}) {
  const ab = sz.abwandlung;
  const bp = BILDPUNKT_M, q = bp / ABTAST;
  const [dx, dy] = verschiebung;
  const saum = Math.ceil(3 * ab.unschaerfe) + 1;
  const W = k.ost - k.west, H = k.nord - k.sued;
  const Wd = W + 2 * saum, Hd = H + 2 * saum;
  const I0 = k.west - saum; // globale Spalte (0,15-m-Gitter) der ersten Spalte
  const J0 = k.nord + saum - 1; // globale Zeile (von Süden gezählt) der nördlichsten Zeile
  const tab = stoffTabelle(ab);
  const zeitBei = jahreszeitFunktion(sz, jahreszeit);

  // 1) Welche Stücke an welchem Abtastpunkt (später gemalte liegen oben).
  const Ws = Wd * ABTAST, Hs = Hd * ABTAST, s0 = I0 * ABTAST, t0 = (J0 + 1) * ABTAST - 1;
  const bodenNr = new Int16Array(Ws * Hs);
  const obenNr = new Int16Array(Ws * Hs).fill(-1);
  for (let p = 0; p < sz.boden.length; p++) male(bodenNr, Ws, Hs, s0, t0, q, dx, dy, sz.boden[p], p);
  for (let p = 0; p < sz.oben.length; p++) male(obenNr, Ws, Hs, s0, t0, q, dx, dy, sz.oben[p], p);

  // 2) Farbe je Abtastpunkt, gemittelt je Bildpunkt.
  const N = Wd * Hd;
  const kanal = [new Float32Array(N), new Float32Array(N), new Float32Array(N), new Float32Array(N)];
  const fb = new Float64Array(4), fo = new Float64Array(4);
  const saat = ab.saat | 0;
  const farbe = (stoff, zeit, o, n, aus) => {
    const st = tab[stoff];
    let basis = st.farben[zeit];
    if (st.flecken && wertRauschenMit(st.flecken.speicher, o, n, st.flecken.zelle, st.flecken.saat) > st.flecken.schwelle) basis = tab[st.flecken.stoff].farben[zeit];
    let f = 1 + wertRauschenMit(st.speicher, o, n, st.zelle, st.saat) * st.relStruktur;
    if (st.fugen) {
      const fx = o / st.fugen, fy = n / st.fugen;
      if (fx - Math.floor(fx) < 0.08 || fy - Math.floor(fy) < 0.08) f *= 0.85;
    }
    aus[0] = basis[0] * f; aus[1] = basis[1] * f; aus[2] = basis[2] * f; aus[3] = basis[3] * f;
  };
  for (let zeile = 0; zeile < Hs; zeile++) {
    const n = (t0 - zeile + 0.5) * q + dy, j = (zeile / ABTAST) | 0;
    for (let spalte = 0; spalte < Ws; spalte++) {
      const o = (s0 + spalte + 0.5) * q + dx, i = (spalte / ABTAST) | 0;
      const zeit = zeitBei(o, n);
      const a = zeile * Ws + spalte;
      farbe(sz.boden[bodenNr[a]].stoff, zeit, o, n, fb);
      const ob = obenNr[a];
      if (ob >= 0) {
        const st = sz.oben[ob];
        farbe(st.stoff, zeit, o, n, fo);
        const kahl = tab[st.stoff].kahlImWinter && zeit !== "sommer";
        for (let c = 0; c < 4; c++) fb[c] = kahl ? 0.5 * fo[c] + 0.5 * fb[c] : fo[c];
      }
      const z = j * Wd + i;
      kanal[0][z] += fb[0]; kanal[1][z] += fb[1]; kanal[2][z] += fb[2]; kanal[3][z] += fb[3];
    }
  }
  const neun = ABTAST * ABTAST;
  for (let c = 0; c < 4; c++) for (let z = 0; z < N; z++) kanal[c][z] /= neun;

  // 3) Schatten
  const schatten = schattenStaerke(sz, I0, J0, Wd, Hd, dx, dy, zeitBei);
  for (let z = 0; z < N; z++) {
    const s = schatten[z];
    if (s > 0) for (let c = 0; c < 4; c++) kanal[c][z] *= 1 - s * (1 - SCHATTEN_FAKTOR[c]);
  }

  // 4) Sensorrauschen (je Bildpunkt des globalen 0,15-m-Gitters)
  const di = Math.round(dx / bp), dj = Math.round(dy / bp);
  for (let j = 0; j < Hd; j++) {
    for (let i = 0; i < Wd; i++) {
      const z = j * Wd + i;
      for (let c = 0; c < 4; c++) kanal[c][z] += RAUSCHEN * gaussBei(I0 + i + di, J0 - j + dj, c, saat);
    }
  }

  // 5) Unschärfe
  for (let c = 0; c < 4; c++) kanal[c] = weichzeichnen(kanal[c], Wd, Hd, ab.unschaerfe);
  return { kanal, schatten, Wd, Hd, saum, W, H };
}

// Schatten-Stärke je Bildpunkt (0 = Sonne, 1 = voller Schatten; Kronen im
// Winter halb). Für jeden Bildpunkt wird ein Strahl zur Sonne verfolgt:
// Schatten, wenn er ein Dach, eine Krone oder eine Hecke trifft. Der Strahl
// beginnt auf der Oberfläche (auf einem Dach also in Dachhöhe).
function schattenStaerke(sz, I0, J0, Wd, Hd, dx, dy, zeitBei) {
  const bp = BILDPUNKT_M;
  const N = Wd * Hd;
  const staerke = new Float32Array(N);
  if (!sz.oben.length) return staerke;
  const hoechste = Math.max(...sz.oben.map((s) => s.hoehe || 0));
  const flachste = Math.min(...Object.values(SONNE).map((s) => s.hoehe));
  const E = Math.ceil(hoechste / Math.tan((flachste * Math.PI) / 180) / bp) + 2;
  const We = Wd + 2 * E, He = Hd + 2 * E;
  // Die Verdecker je Bildpunkt (erweitert um E): Ober- und Unterkante,
  // Dichte je Jahreszeit (Kronen im Winter 0,5).
  const oben = new Float32Array(We * He), unten = new Float32Array(We * He).fill(Infinity);
  const dichteSommer = new Float32Array(We * He), dichteWinter = new Float32Array(We * He);
  for (const st of sz.oben) {
    let w = Infinity, s = Infinity, o = -Infinity, n = -Infinity;
    if (st.kreis) {
      const [cx, cy] = st.kreis.mitte, r = st.kreis.radius;
      w = cx - r; o = cx + r; s = cy - r; n = cy + r;
    } else {
      for (const r of st.ringe) for (const [x, y] of r) { w = Math.min(w, x); o = Math.max(o, x); s = Math.min(s, y); n = Math.max(n, y); }
    }
    const i0 = Math.max(0, Math.floor((w - dx) / bp) - (I0 - E)), i1 = Math.min(We - 1, Math.ceil((o - dx) / bp) - (I0 - E));
    const j0 = Math.max(0, J0 + E - Math.ceil((n - dy) / bp)), j1 = Math.min(He - 1, J0 + E - Math.floor((s - dy) / bp));
    const winter = st.art === "krone" ? 0.5 : 1;
    for (let j = j0; j <= j1; j++) {
      const ny = (J0 + E - j + 0.5) * bp + dy;
      for (let i = i0; i <= i1; i++) {
        const ox = (I0 - E + i + 0.5) * bp + dx;
        const h = st.profil(ox, ny);
        if (!(h > 0)) continue;
        const z = j * We + i;
        if (h > oben[z]) oben[z] = h;
        if (st.unten < unten[z]) unten[z] = st.unten;
        dichteSommer[z] = Math.max(dichteSommer[z], 1);
        dichteWinter[z] = Math.max(dichteWinter[z], winter);
      }
    }
  }
  // Je Jahreszeit die Schritte des Strahls: Versatz in Bildpunkten und Höhe.
  const strahl = {};
  for (const zeit of JAHRESZEITEN) {
    const sonne = SONNE[zeit];
    const az = (sonne.azimut * Math.PI) / 180, tan = Math.tan((sonne.hoehe * Math.PI) / 180);
    const ue = Math.sin(az), un = Math.cos(az);
    const schritte = Math.ceil(hoechste / (tan * bp)) + 1;
    const di = new Int32Array(schritte + 1), dj = new Int32Array(schritte + 1), dz = new Float32Array(schritte + 1);
    for (let m = 1; m <= schritte; m++) {
      di[m] = Math.floor(0.5 + m * ue);
      dj[m] = Math.floor(0.5 - m * un);
      dz[m] = m * bp * tan;
    }
    strahl[zeit] = { di, dj, dz, schritte };
  }
  for (let j = 0; j < Hd; j++) {
    for (let i = 0; i < Wd; i++) {
      const ze = (j + E) * We + (i + E);
      const zeit = zeitBei((I0 + i + 0.5) * bp + dx, (J0 - j + 0.5) * bp + dy);
      const { di, dj, dz, schritte } = strahl[zeit];
      const dichte = zeit === "sommer" ? dichteSommer : dichteWinter;
      const z0 = oben[ze];
      let d = 0;
      for (let m = 1; m <= schritte; m++) {
        const zh = z0 + dz[m];
        if (zh > hoechste) break;
        const x = i + E + di[m], y = j + E + dj[m];
        if (x < 0 || y < 0 || x >= We || y >= He) break;
        const zz = y * We + x;
        if (oben[zz] > 0 && unten[zz] <= zh && zh <= oben[zz] && dichte[zz] > d) {
          d = dichte[zz];
          if (d >= 1) break;
        }
      }
      staerke[j * Wd + i] = d;
    }
  }
  return staerke;
}

// Gauß-Unschärfe (sigma in Bildpunkten), erst waagerecht, dann senkrecht;
// am Rand wird der letzte Wert fortgesetzt (der Saum ist breiter als der
// Kern, der Rahmen selbst bleibt davon unberührt).
function weichzeichnen(werte, w, h, sigma) {
  if (!(sigma > 0)) return werte;
  const R = Math.ceil(3 * sigma), kern = [];
  for (let d = -R; d <= R; d++) kern.push(Math.exp(-(d * d) / (2 * sigma * sigma)));
  const summe = kern.reduce((a, b) => a + b, 0);
  const zw = new Float32Array(w * h), aus = new Float32Array(w * h);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      let a = 0;
      for (let d = -R; d <= R; d++) a += kern[d + R] * werte[j * w + Math.min(w - 1, Math.max(0, i + d))];
      zw[j * w + i] = a / summe;
    }
  }
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      let a = 0;
      for (let d = -R; d <= R; d++) a += kern[d + R] * zw[Math.min(h - 1, Math.max(0, j + d)) * w + i];
      aus[j * w + i] = a / summe;
    }
  }
  return aus;
}

// Den Rahmen aus der Zeichnung schneiden und auf 0–255 runden: RGBA mit
// den Kanälen „welche“ (Farbbild: R, G, B; Infrarot: NIR, R, G).
function alsRgba(zeichnung, welche) {
  const { kanal, Wd, saum, W, H } = zeichnung;
  const rgba = new Uint8ClampedArray(W * H * 4);
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const z = (j + saum) * Wd + (i + saum), p = 4 * (j * W + i);
      for (let c = 0; c < 3; c++) rgba[p + c] = Math.round(kanal[welche[c]][z]);
      rgba[p + 3] = 255;
    }
  }
  return { breite: W, hoehe: H, rgba };
}

// bilder(szene, rahmen, { saat }) → { rgb, cir, pngFarbe, pngInfrarot, schatten }
// rahmen: aus analysebild.rahmenFuerBild (mit k). rgb, cir: { breite,
// hoehe, rgba } wie aus dem PNG-Leser; cir null ohne Infrarot. pngFarbe,
// pngInfrarot: die PNG-Dateien (Buffer, erst beim ersten Zugriff gebaut).
// schatten: Uint8Array je Bildpunkt 1, wo mindestens halber Schatten liegt.
export function bilder(sz, rahmen, { saat } = {}) {
  const s = saat === undefined ? sz : { ...sz, abwandlung: { ...sz.abwandlung, saat } };
  const haupt = zeichne(s, rahmen.k);
  const rgb = alsRgba(haupt, [0, 1, 2]);
  let cir = null;
  if (!s.infrarot.fehlt) {
    let quelle = haupt;
    if (s.infrarot.versatz) quelle = zeichne(s, rahmen.k, { verschiebung: s.infrarot.versatz });
    else if (s.infrarot.andererFlug) quelle = zeichne(s, rahmen.k, { jahreszeit: "winter" });
    cir = alsRgba(quelle, [3, 0, 1]);
  }
  const schatten = new Uint8Array(rgb.breite * rgb.hoehe);
  for (let j = 0; j < rgb.hoehe; j++) for (let i = 0; i < rgb.breite; i++) schatten[j * rgb.breite + i] = haupt.schatten[(j + haupt.saum) * haupt.Wd + i + haupt.saum] >= 0.5 ? 1 : 0;
  let pngF = null, pngI;
  return {
    rgb,
    cir,
    schatten,
    get pngFarbe() { return pngF || (pngF = schreibePng({ breite: rgb.breite, hoehe: rgb.hoehe, farbtyp: 6, punkte: rgb.rgba })); },
    get pngInfrarot() { if (pngI === undefined) pngI = cir ? schreibePng({ breite: cir.breite, hoehe: cir.hoehe, farbtyp: 6, punkte: cir.rgba }) : null; return pngI; },
  };
}

// -------------------------------------------------------------------------
// 7. Höhen (nDOM)
// -------------------------------------------------------------------------
// rohHoehen(szene, rahmen) → { i0, j1, spalten, zeilen, werte }
// Genau wie szeneHoehen im Höhen-Nachbau: jede 0,5-m-Zelle 3 × 3-mal
// abtasten und mitteln, dann weichzeichnen (Gauß, sigma 0,5 m) – mit einem
// Saum, damit die Höhe einer Zelle nicht vom Ausschnitt abhängt.
// rahmen: { west, sued, ost, nord } in Metern (Vielfache von 0,5).
export function rohHoehen(sz, rahmen) {
  const Z = ZELLE_HOEHEN;
  const i0 = Math.floor(rahmen.west / Z), i1 = Math.ceil(rahmen.ost / Z) - 1;
  const j0 = Math.floor(rahmen.sued / Z), j1 = Math.ceil(rahmen.nord / Z) - 1;
  const spalten = i1 - i0 + 1, zeilen = j1 - j0 + 1;
  const sigma = WEICH_HOEHEN_M / Z, R = Math.ceil(3 * sigma), kern = [];
  for (let d = -R; d <= R; d++) kern.push(Math.exp(-(d * d) / (2 * sigma * sigma)));
  const summe = kern.reduce((a, b) => a + b, 0);
  const sb = spalten + 2 * R, zb = zeilen + 2 * R;
  const roh = new Float64Array(sb * zb);
  if (sz.formen.length) {
    for (let r = 0; r < zb; r++) {
      const j = j1 + R - r;
      for (let c = 0; c < sb; c++) {
        const i = i0 - R + c;
        let s = 0;
        for (let a = 0; a < 3; a++) {
          for (let b = 0; b < 3; b++) {
            const o = (i + (a + 0.5) / 3) * Z, n = (j + 1 - (b + 0.5) / 3) * Z;
            let v = 0;
            for (const f of sz.formen) v = Math.max(v, f(o, n));
            s += v;
          }
        }
        roh[r * sb + c] = s / 9;
      }
    }
  }
  const zw = new Float64Array(spalten * zb);
  for (let r = 0; r < zb; r++) {
    for (let c = 0; c < spalten; c++) {
      let a = 0;
      for (let d = -R; d <= R; d++) a += kern[d + R] * roh[r * sb + c + R + d];
      zw[r * spalten + c] = a / summe;
    }
  }
  const werte = new Float32Array(spalten * zeilen);
  for (let r = 0; r < zeilen; r++) {
    for (let c = 0; c < spalten; c++) {
      let a = 0;
      for (let d = -R; d <= R; d++) a += kern[d + R] * zw[(r + R + d) * spalten + c];
      werte[r * spalten + c] = a / summe;
    }
  }
  return { i0, j1, spalten, zeilen, werte };
}

// hoehen(szene, rahmen) → das Höhengitter in der Form von hoehen.js (auf
// die feinen Stufen gerundet, alsGitter aus kuenstlich.mjs).
export const hoehen = (sz, rahmen) => K.alsGitter(rohHoehen(sz, rahmen).werte, rahmen);

// -------------------------------------------------------------------------
// 8. Die Wahrheit
// -------------------------------------------------------------------------
// wahrheit(szene, rahmen) → { klasse, flaechen, bebaut }
//   klasse    Uint8Array je Bildpunkt: die Klasse des obersten Stücks an
//             der Bildpunkt-Mitte (KLASSE; eine Krone heißt „baum“)
//   flaechen  [{ name, typ, stoff, ring, loecher, flaeche }] – je Stück
//             (gleicher Name = eine Fläche) der sichtbare Teil, auf das
//             Grundstück geschnitten: ohne die Teile, die spätere
//             Bodenstücke oder Dächer und Hecken verdecken. Kronen verdecken
//             nichts – Rasen unter einer Krone bleibt Rasen. typ null = nicht
//             vorzuschlagen (Erde, Beet, Teich). Ringe in UTM.
//   bebaut    m² im Grundstück unter Dächern und Hecken
// Alle Flächen und „bebaut“ ergeben zusammen das Grundstück.
export function wahrheit(sz, rahmen) {
  const k = rahmen.k, W = k.ost - k.west, H = k.nord - k.sued, bp = BILDPUNKT_M;
  const bodenNr = new Int16Array(W * H), obenNr = new Int16Array(W * H).fill(-1);
  for (let p = 0; p < sz.boden.length; p++) male(bodenNr, W, H, k.west, k.nord - 1, bp, 0, 0, sz.boden[p], p);
  for (let p = 0; p < sz.oben.length; p++) male(obenNr, W, H, k.west, k.nord - 1, bp, 0, 0, sz.oben[p], p);
  const klasse = new Uint8Array(W * H);
  for (let z = 0; z < W * H; z++) {
    const o = obenNr[z];
    // (C12) Ein Auto verdeckt nichts: Es zählt der Boden darunter.
    if (o >= 0 && sz.oben[o].art !== "auto") klasse[z] = { krone: KLASSE.baum, hecke: KLASSE.hecke, dach: KLASSE.gebaeude }[sz.oben[o].art];
    else {
      const typ = sz.boden[bodenNr[z]].typ;
      klasse[z] = typ ? KLASSE[typ] : KLASSE.nicht;
    }
  }
  // Flächen: in örtlichen Metern verschneiden (kleine Zahlen), dann zurück.
  const [o0, n0] = sz.bezug;
  const lokal = (r) => r.map(([x, y]) => [x - o0, y - n0]);
  const utm = (r) => r.map(([x, y]) => [x + o0, y + n0]);
  const alsPoly = (st) => (st.kreis ? [[kreisRing([st.kreis.mitte[0] - o0, st.kreis.mitte[1] - n0], st.kreis.radius)]] : [st.ringe.map(lokal)]);
  const grund = sz.grundstueck.map((r) => [lokal(r)]);
  const rahmenPoly = [[rechteck(rahmen.west - o0 - 1, rahmen.sued - n0 - 1, rahmen.ost - o0 + 1, rahmen.nord - n0 + 1)]];
  const dachPolys = sz.oben.filter((st) => st.deckt).map(alsPoly);
  const bebautPoly = dachPolys.length ? polygonClipping.intersection(polygonClipping.union(...dachPolys), grund) : [];
  const jeName = new Map();
  for (let p = 0; p < sz.boden.length; p++) {
    const st = sz.boden[p];
    let sichtbar = st.alles ? rahmenPoly : alsPoly(st);
    const darueber = [...sz.boden.slice(p + 1).map(alsPoly), ...dachPolys];
    if (darueber.length) sichtbar = polygonClipping.difference(sichtbar, ...darueber);
    sichtbar = polygonClipping.intersection(sichtbar, grund);
    if (!sichtbar.length) continue;
    const bisher = jeName.get(st.name);
    jeName.set(st.name, { st, poly: bisher ? polygonClipping.union(bisher.poly, sichtbar) : sichtbar });
  }
  const flaechen = [];
  for (const [name, { st, poly }] of jeName) {
    for (const p of poly) {
      const flaeche = flaecheVon([p]);
      if (flaeche < 1e-6) continue;
      flaechen.push({ name, typ: st.typ, stoff: st.stoff, ring: utm(p[0]), loecher: p.slice(1).map(utm), flaeche });
    }
  }
  return { klasse, flaechen, bebaut: flaecheVon(bebautPoly) };
}

// Fläche eines MultiPolygons (polygon-clipping-Form) in m².
function flaecheVon(multi) {
  let s = 0;
  for (const poly of multi) poly.forEach((r, i) => { s += (i === 0 ? 1 : -1) * Math.abs(ringFlaeche(r)); });
  return s;
}
function ringFlaeche(r) {
  let s = 0;
  for (let i = 0; i + 1 < r.length; i++) s += (r[i][0] - r[0][0]) * (r[i + 1][1] - r[0][1]) - (r[i + 1][0] - r[0][0]) * (r[i][1] - r[0][1]);
  return s / 2;
}

// -------------------------------------------------------------------------
// 9. Alles für einen Test
// -------------------------------------------------------------------------
// eingabe(name, abwandlung) → { szene, parcels, rahmen, bild, gitter,
//                               grundstueck, gebaeude, wahrheit, flug,
//                               schatten }
// bild: so, wie ladeAnalysebild es liefern würde (rgb, cir, decken, flug).
// gitter: die Höhen für den Rahmen von hoehen.js (rahmenUm, ganze Meter).
// Wirft wie rahmenFuerBild („zu-gross“ beim Fall gross).
// (C3) optionen.rand: ein anderer Rand um das Grundstück (m) statt der 15 m
// von analysebild.js – der Zauberstab braucht keinen Rand (er rechnet nur im
// Grundstück); mit 3 m ist das Bild dreimal kleiner und schneller gezeichnet.
export function eingabe(name, abwandlung = {}, { rand = A.RAND_M } = {}) {
  const sz = szene(name, abwandlung);
  const parcels = sz.grundstueck.map((ring, i) => ({ id: `${name}-${i + 1}`, ring25832: ring }));
  const rahmen = A.rahmenFuerBild(parcels, rand);
  const b = bilder(sz, rahmen);
  const decken = b.cir ? A.deckenSich(b.rgb, b.cir) : A.deckenSich(b.rgb, null);
  const flug = flugFuer(sz, rahmen);
  return {
    szene: sz,
    parcels,
    rahmen,
    bild: { rahmen, rgb: b.rgb, cir: b.cir, decken, flug, anfragen: 0, bytes: 0 },
    gitter: hoehen(sz, rahmenUm(parcels)),
    grundstueck: sz.grundstueck,
    gebaeude: sz.gebaeude,
    wahrheit: wahrheit(sz, rahmen),
    flug,
    schatten: b.schatten,
  };
}

// Die Auskunft „Flugdatum“ (GetFeatureInfo auf nw_dop_utm_info) – wie
// LUFTBILD_INFO in tests/zeichnen.test.cjs. datum: „JJJJ-MM-TT“ (der Dienst
// schreibt „TT.MM.JJJJ“) oder null (dann ohne Datum).
export function infoAntwort(datum, kachel = "451_5744") {
  const d = datum ? `${datum.slice(8, 10)}.${datum.slice(5, 7)}.${datum.slice(0, 4)}` : "";
  return (
    '<?xml version="1.0" encoding="UTF-8"?><msGMLOutput xmlns:gml="http://www.opengis.net/gml"><nw_dop_utm_info_layer><gml:name>DOP Metadaten</gml:name>' +
    `<nw_dop_utm_info_feature><Kachelname>32${kachel}</Kachelname>${datum ? `<Bildflugdatum>${d}</Bildflugdatum>` : ""}<Bodenauflösung>0.10</Bodenauflösung></nw_dop_utm_info_feature>` +
    "</nw_dop_utm_info_layer></msGMLOutput>"
  );
}

// -------------------------------------------------------------------------
// 10. Maße für den Vergleich mit der Wahrheit
// -------------------------------------------------------------------------
// Flächen kommen als Ringe ([[ost, nord], …]), als Polygone ([Ring, Loch, …])
// oder als Einträge { ring, loecher } bzw. { ringe } – alles in UTM.
function alsMulti(liste) {
  const multi = [];
  for (const x of liste || []) {
    if (!x) continue;
    if (Array.isArray(x)) {
      if (Array.isArray(x[0]) && Array.isArray(x[0][0])) multi.push(x);
      else if (Array.isArray(x[0])) multi.push([x]);
    } else if (x.ring) multi.push([x.ring, ...(x.loecher || [])]);
    else if (x.ringe) for (const r of x.ringe) multi.push([r]);
  }
  return multi;
}
// In örtliche Zahlen verschieben (Genauigkeit bei UTM-Zahlen).
function verschoben(multi, [o, n]) {
  return multi.map((p) => p.map((r) => r.map(([x, y]) => [x - o, y - n])));
}
function bezugVon(...multis) {
  for (const m of multis) if (m.length) return m[0][0][0];
  return [0, 0];
}

// Fläche (m²) einer Liste von Flächen (vereinigt).
export function flaeche(liste) {
  const m = alsMulti(liste);
  if (!m.length) return 0;
  return mitRueckfall(() => flaecheVon(polygonClipping.union(...verschoben(m, bezugVon(m)).map((p) => [p]))), () => imGitter(m, []).a);
}

// iou(a, b) = |A ∩ B| / |A ∪ B| – A und B je vereinigt (geteilte Teile
// zählen zusammen). Beide leer: 1; eine leer: 0.
export function iou(a, b) {
  const A_ = alsMulti(a), B_ = alsMulti(b);
  if (!A_.length && !B_.length) return 1;
  if (!A_.length || !B_.length) return 0;
  return mitRueckfall(() => {
    const bez = bezugVon(A_, B_);
    const pa = verschoben(A_, bez), pb = verschoben(B_, bez);
    const schnitt = flaecheVon(polygonClipping.intersection(polygonClipping.union(...pa.map((p) => [p])), polygonClipping.union(...pb.map((p) => [p]))));
    const vereint = flaecheVon(polygonClipping.union(...pa.map((p) => [p]), ...pb.map((p) => [p])));
    return vereint > 0 ? schnitt / vereint : 0;
  }, () => { const g = imGitter(A_, B_); return g.vereint > 0 ? g.schnitt / g.vereint : 0; });
}
// Welcher Anteil von a liegt in b?
export function anteilIn(a, b) {
  const A_ = alsMulti(a), B_ = alsMulti(b);
  if (!A_.length) return 0;
  if (!B_.length) return 0;
  return mitRueckfall(() => {
    const bez = bezugVon(A_, B_);
    const ua = polygonClipping.union(...verschoben(A_, bez).map((p) => [p]));
    const ub = polygonClipping.union(...verschoben(B_, bez).map((p) => [p]));
    const fa = flaecheVon(ua);
    return fa > 0 ? flaecheVon(polygonClipping.intersection(ua, ub)) / fa : 0;
  }, () => { const g = imGitter(A_, B_); return g.a > 0 ? g.schnitt / g.a : 0; });
}

// (C2) Rückfall: polygon-clipping scheitert manchmal an fast geraden
// Nahtstellen zweier Teile (eine Ecke 3 · 10⁻¹⁰ m neben der Kante des
// Nachbarteils – „Maximum call stack size exceeded“). Dann wird auf einem
// feinen Gitter gezählt (siehe imGitter); rueckfaelle zählt, wie oft.
export const MASSE = { rueckfaelle: 0 };
function mitRueckfall(genau, gitter) {
  try {
    return genau();
  } catch (fehler) {
    MASSE.rueckfaelle++;
    return gitter();
  }
}
// imGitter(A, B) → { a, b, schnitt, vereint } in m²: A und B (MultiPolygone
// in UTM) auf einem Gitter über beide gezählt – je Zelle ihre Mitte
// (Gerade-Ungerade-Regel je Polygon, Polygone vereinigt). Die Zelle ist 2 cm
// groß, bei großen Flächen gröber (höchstens 4 Millionen Zellen).
function imGitter(A_, B_) {
  let w = Infinity, s = Infinity, o = -Infinity, n = -Infinity;
  for (const m of [A_, B_]) for (const p of m) for (const [x, y] of p[0]) { w = Math.min(w, x); o = Math.max(o, x); s = Math.min(s, y); n = Math.max(n, y); }
  const zelle = Math.max(0.02, Math.sqrt(((o - w) * (n - s)) / 4e6));
  const W = Math.max(1, Math.ceil((o - w) / zelle)), H = Math.max(1, Math.ceil((n - s) / zelle));
  const maske = (m) => {
    const ma = new Uint8Array(W * H);
    for (const p of m) {
      const teil = new Uint8Array(W * H);
      fuelleRinge(teil, W, H, p.map((r) => r.map(([x, y]) => [(x - w) / zelle, (n - y) / zelle])));
      for (let k = 0; k < teil.length; k++) if (teil[k]) ma[k] = 1;
    }
    return ma;
  };
  const ma = maske(A_), mb = maske(B_);
  let a = 0, b = 0, schnitt = 0, vereint = 0;
  for (let k = 0; k < ma.length; k++) {
    if (ma[k]) a++;
    if (mb[k]) b++;
    if (ma[k] && mb[k]) schnitt++;
    if (ma[k] || mb[k]) vereint++;
  }
  const z2 = zelle * zelle;
  return { a: a * z2, b: b * z2, schnitt: schnitt * z2, vereint: vereint * z2 };
}

// -------------------------------------------------------------------------
// (C3) Maße im Raster – für den Zauberstab
// -------------------------------------------------------------------------
// Im Raster gemessen (je Bildpunkt seine Mitte, 0,15 m) statt mit
// polygon-clipping: Das ist robust (polygon-clipping kann an fast geraden
// Nahtstellen zweier Teile scheitern, siehe tests/flaechen.test.mjs) und
// passt zum Zauberstab, der selbst Bildpunkte flutet.
//
// wahrerBereich(eingabe, raster, tipp, klassen, { halsM }) → Uint8Array
// Die wahren Bildpunkte der Klassen (Namen aus KLASSE, etwa ["rasen"]) im
// Grundstück, die mit dem Tipp ([ost, nord]) zusammenhängen – über
// Verbindungen, die mindestens halsM (1 m) breit sind: Ein halber Meter Rasen
// zwischen einem Weg und einer Dachkante ist im Luftbild nur ein Saum
// gemischter Bildpunkte, keine Verbindung. Gerechnet als „Öffnung“: Die
// Bildpunkte, die mehr als halsM / 2 vom Rand entfernt sind, bilden die
// Kerne; der Kern unter dem Tipp, um halsM / 2 erweitert, ist der Bereich
// (nur wahre Bildpunkte). raster: das Analyse-Raster desselben Rahmens (für
// das Grundstück). Liegt der Tipp nicht in einem Kern: der nächste Kern
// binnen halsM / 2.
export function wahrerBereich(e, raster, tipp, klassen, { halsM = 1 } = {}) {
  const W = raster.breite, H = raster.hoehe, N = W * H;
  const nummern = new Set(klassen.map((name) => KLASSE[name]));
  const wahr = new Uint8Array(N);
  for (let k = 0; k < N; k++) if (raster.imGrund[k] && nummern.has(e.wahrheit.klasse[k])) wahr[k] = 1;
  const r = halsM / 2 / raster.bildpunkt;
  // Abstand (Bildpunkte) jeder Mitte zur nächsten Mitte außerhalb.
  const nicht = new Uint8Array(N);
  for (let k = 0; k < N; k++) nicht[k] = wahr[k] ? 0 : 1;
  const d2 = abstandsQuadrateRaster(nicht, W, H);
  const kern = new Uint8Array(N);
  for (let k = 0; k < N; k++) if (wahr[k] && d2[k] > r * r) kern[k] = 1;
  // der Kern unter dem Tipp (oder der nächste binnen r)
  const [px, py] = raster.zuPixel(tipp);
  const ti = Math.floor(px), tj = Math.floor(py);
  let start = -1, best = Infinity;
  const rr = Math.ceil(r);
  for (let dy = -rr; dy <= rr; dy++) for (let dx = -rr; dx <= rr; dx++) {
    const x = ti + dx, y = tj + dy;
    if (x < 0 || y < 0 || x >= W || y >= H || !kern[y * W + x]) continue;
    if (dx * dx + dy * dy < best) { best = dx * dx + dy * dy; start = y * W + x; }
  }
  const bereich = new Uint8Array(N);
  if (start < 0) return bereich;
  const teil = new Uint8Array(N), stapel = [start];
  teil[start] = 1;
  while (stapel.length) {
    const p = stapel.pop(), x = p % W;
    for (const q of [x > 0 ? p - 1 : -1, x + 1 < W ? p + 1 : -1, p - W, p + W]) {
      if (q < 0 || q >= N || teil[q] || !kern[q]) continue;
      teil[q] = 1;
      stapel.push(q);
    }
  }
  const dt2 = abstandsQuadrateRaster(teil, W, H);
  for (let k = 0; k < N; k++) if (wahr[k] && dt2[k] <= (r + 1) * (r + 1)) bereich[k] = 1;
  return bereich;
}

// maskeAusRingen(raster, ringe) → Uint8Array: die Bildpunkte, deren Mitte in
// einem der Ringe (UTM) liegt (die Ringe überlappen sich nicht).
export function maskeAusRingen(raster, ringe) {
  const maske = new Uint8Array(raster.breite * raster.hoehe);
  for (const ring of ringe || []) fuelleRinge(maske, raster.breite, raster.hoehe, [ring.map((p) => raster.zuPixel(p))]);
  return maske;
}

// iouMasken(a, b) = |a ∩ b| / |a ∪ b| (beide leer: 1). anteilMaske(a, b):
// welcher Anteil von a liegt in b?
export function iouMasken(a, b) {
  let schnitt = 0, vereint = 0;
  for (let k = 0; k < a.length; k++) {
    if (a[k] && b[k]) schnitt++;
    if (a[k] || b[k]) vereint++;
  }
  return vereint ? schnitt / vereint : 1;
}
export function anteilMaske(a, b) {
  let n = 0, drin = 0;
  for (let k = 0; k < a.length; k++) if (a[k]) { n++; if (b[k]) drin++; }
  return n ? drin / n : 0;
}

// Quadrierter Abstand jeder Bildpunkt-Mitte zur nächsten Mitte eines
// „Orts“ (orte[k] ungleich 0), genau (Felzenszwalb–Huttenlocher) – eine
// Kopie der Rechnung aus flaechen.js, damit der Generator nicht vom zu
// prüfenden Baustein abhängt.
function abstandsQuadrateRaster(orte, W, H) {
  const N = W * H, aus = new Float64Array(N), L = Math.max(W, H);
  const f = new Float64Array(L), d = new Float64Array(L), z = new Float64Array(L + 1), v = new Int32Array(L);
  const eins = (n) => {
    let k = 0;
    v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
    for (let q = 1; q < n; q++) {
      let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) { k--; s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      k++; v[k] = q; z[k] = s; z[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; }
  };
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < H; y++) f[y] = orte[y * W + x] ? 0 : 1e10;
    eins(H);
    for (let y = 0; y < H; y++) aus[y * W + x] = d[y];
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) f[x] = aus[y * W + x];
    eins(W);
    for (let x = 0; x < W; x++) aus[y * W + x] = d[x];
  }
  return aus;
}

// Die Familien der Prüfung (Bauplan 3.4): Rasen · befestigt (Terrasse, Weg,
// Stellplatz) · Pool – und die Mindestgröße wahrer Flächen (m²).
export const FAMILIE = Object.freeze({ rasen: "rasen", terrasse: "befestigt", weg: "befestigt", stellplatz: "befestigt", pool: "pool" });
const MIN_FLAECHE = { rasen: 4, befestigt: 2, pool: 4 };

// bewerte(funde, wahrheit) → { jeFamilie: { rasen, befestigt, pool },
//                              fehlalarme }
// funde: [{ typ, ring | ringe }] (UTM). Je Familie:
//   wahre          Zahl der wahren Flächen ab Mindestgröße
//   treffer        wie viele davon einen Fund derselben Familie mit IoU ≥ 0,5
//                  haben (alle Funde, die die Fläche berühren, zusammen)
//   trefferquote   treffer / wahre (ohne wahre Flächen: null)
//   iou            IoU aller Funde gegen alle Wahrheit der Familie
//   flaechenfehler |Σ Funde − Σ Wahrheit| / Σ Wahrheit (ohne Wahrheit: null)
//   typRichtig     Anteil der Treffer, deren größter Fund den Typ der
//                  wahren Fläche hat (ohne Treffer: null)
// fehlalarme: die Funde, die zu weniger als 50 % auf Wahrheit ihrer Familie
// liegen.
export function bewerte(funde, w) {
  const jeFamilie = {};
  const fehlalarme = [];
  for (const fam of ["rasen", "befestigt", "pool"]) {
    const wahr = w.flaechen.filter((f) => f.typ && FAMILIE[f.typ] === fam);
    const meine = (funde || []).filter((f) => FAMILIE[f.typ] === fam);
    const gross = wahr.filter((f) => f.flaeche >= MIN_FLAECHE[fam]);
    let treffer = 0, typRichtig = 0;
    for (const t of gross) {
      const beruehrt = meine.filter((f) => anteilIn([f], [t]) > 0);
      if (!beruehrt.length) continue;
      if (iou(beruehrt, [t]) >= 0.5) {
        treffer++;
        const groesster = beruehrt.reduce((a, b) => (flaeche([b]) > flaeche([a]) ? b : a));
        if (groesster.typ === t.typ) typRichtig++;
      }
    }
    const summeWahr = wahr.reduce((s, f) => s + f.flaeche, 0);
    const summeMeine = meine.reduce((s, f) => s + flaeche([f]), 0);
    jeFamilie[fam] = {
      wahre: gross.length,
      treffer,
      trefferquote: gross.length ? treffer / gross.length : null,
      iou: iou(meine, wahr),
      flaechenfehler: summeWahr > 0 ? Math.abs(summeMeine - summeWahr) / summeWahr : null,
      typRichtig: treffer ? typRichtig / treffer : null,
    };
    for (const f of meine) if (anteilIn([f], wahr) < 0.5) fehlalarme.push(f);
  }
  return { jeFamilie, fehlalarme };
}
