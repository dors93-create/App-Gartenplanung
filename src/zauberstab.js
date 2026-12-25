// =========================================================================
// Grünriss – der Zauberstab: eine Fläche per Tipp umfahren (Schritt 4)
// -------------------------------------------------------------------------
// Typ wählen (etwa „Terrasse“), in die Fläche tippen – Grünriss fährt ihren
// Rand im Luftbild nach. Ist die Fläche zu klein oder zu groß geraten, zeigt
// „Kleiner“ bzw. „Größer“ die nächste Stufe, ohne neu zu rechnen.
//
// So geht es (Bauplan 2.4; wo es davon abweicht, steht der Grund beim
// jeweiligen Schritt unten):
//   1. Fenster     gerechnet wird nur in 60 m × 60 m um den Tipp
//                  (Entscheidung aus der Bauplan-Prüfung) – und davon nur
//                  im Grundstück samt 1,5 m Rand (außerhalb ist ohnehin
//                  alles gesperrt).
//   2. Prüfen      abgelehnt wird ein Tipp nur außerhalb des Grundstücks, in
//                  einem Gebäude (außer der Typ ist ein Gebäude) oder wo das
//                  Luftbild keine Daten hat. Die Höhe am Tipp lehnt NIE ab:
//                  Im Höhenmodell stand dort oft ein Auto oder ein Zelt
//                  (Entscheidung aus der Bauplan-Prüfung). Bei Rasen und Beet
//                  gibt es dann nur einen weichen Hinweis („hoch“).
//   3. Bezug       wie sieht es am Tipp aus? Der Median der Farbe in 5 × 5
//                  Bildpunkten – und davon der Median der ähnlicheren
//                  Hälfte (so verschiebt ihn kein Rand und kein Ausreißer
//                  am Tipp).
//   4. Abstand     wie anders ist jeder Bildpunkt? Farbe (Anteile von Rot,
//                  Grün, Blau), Grünmaß (NDVI mit Infrarot, sonst ExG) und
//                  Helligkeit, gewichtet – jeder Unterschied erst über dem
//                  Rauschen des Bildpunkts. Schatten-Regel: Ist ein Bildpunkt
//                  dunkler und passend bläulicher, wird er auch mit dem
//                  beschatteten Bezug verglichen (siehe abstandKarte).
//   5. Sperren     nie über die Grundstücksgrenze, nie in ein Gebäude (bei
//                  Nicht-Gebäuden), nie auf etwas, das deutlich höher ist als
//                  der Boden am Tipp (eine Hecke, ein Baum, ein Haus). Was
//                  genau am Tipp steht (ein Tisch, ein Auto), sperrt nie.
//   6. Flutung     ab dem Bildpunkt im 5 × 5-Fenster, der dem Bezug am
//                  nächsten ist (meist der Tipp selbst), nach außen, immer
//                  zuerst zu dem Nachbarn mit dem kleinsten Abstand
//                  („Minimax“): Jeder Bildpunkt bekommt die kleinste
//                  Toleranz, bei der er dazugehört.
//   7. Stufen      die Fläche A(t) je Toleranz t; eine Stufe ist eine RUHE:
//                  Die Fläche ist voll und wächst kaum noch, bis die Flutung
//                  über ihren Rand in die nächste Fläche läuft.
//   8. Form        die Bildpunkte einer Stufe, dazu der halb gemischte Rand,
//                  kleine Löcher gefüllt, als Umriss mit höchstens 24 Ecken
//                  (umriss.js), in UTM, auf das Grundstück zugeschnitten.
//
// Nur Rechnen, ohne Karte und Oberfläche (Tests: tests/zauberstab.test.mjs
// mit künstlichen Luftbildern aus tests/luftbild-kuenstlich.mjs; an echten
// Luftbildern: tests/luftbild-echt.test.mjs). Alle Schwellen stehen in
// STANDARD, jede mit Grund – Annahmen aus künstlichen Bildern, in C11 an
// echten Luftbildern geprüft (Änderungen tragen im Kommentar „C11“).
//
// Koordinaten: Tipp und Umrisse in UTM-Metern (EPSG:25832), Punkte
// [ost, nord]; innen Rasterkoordinaten wie in umriss.js.
// =========================================================================

import { MAX_BILDPUNKTE } from "./analysebild.js";
import { flaechenFormen, freiAusMaske, STANDARD as UMRISS_STANDARD } from "./umriss.js";
import { GEBAEUDE_TYPEN, mitStandard, median, gebiete, punkteJeGebiet, umrisseFuer, zuschnittFuer, verbotenMaske, maxImUmkreis, ausschnitt } from "./flaechen.js";

// -------------------------------------------------------------------------
// 1. Einstellungen
// -------------------------------------------------------------------------
export const STANDARD = Object.freeze({
  // Seitenlänge des Fensters um den Tipp (m). Entscheidung aus der
  // Bauplan-Prüfung: 400 × 400 Bildpunkte, gemessen rund 10 bis 20 ms je
  // Tipp.
  fensterM: 60,
  // Das Fenster wird zusätzlich auf das Grundstück und so viel Rand (m)
  // beschnitten – außerhalb ist ohnehin alles gesperrt; der Rand reicht für
  // die Rampe der Höhenkante (0,75 m) und das Werkzeug der Umrisse. Gleiche
  // Ergebnisse, bei kleinen Gärten zwei- bis dreimal schneller.
  fensterRandM: 1.5,
  // Der Bezug am Tipp: Median über 5 × 5 Bildpunkte (0,75 m) – robust gegen
  // Rauschen und einzelne Fugen.
  bezugBildpunkte: 5,
  // NEU (Prüfung „Tipp-Raster“): Gemittelt werden nur die Bildpunkte im
  // Fenster, die dem getippten Stoff ähneln – höchstens bezugRadius
  // auseinander (Abstand in Rot, Grün, Blau und Infrarot, je 0 bis 255;
  // Rauschen zweier Bildpunkte desselben Stoffs: um 7, selten 15; Terrasse
  // gegen 15 % dunkleren Weg: 46, gegen Rasen: 125). Sind das weniger als
  // bezugAnteilMin des Fensters, war der Tipp ein Ausreißer (ein Ball, eine
  // schmale Kante): Dann gilt der Stoff der Mehrheit im Fenster (siehe
  // bezugeAm). Annahmen; an echten Bildern (C11) nicht eigens nachgestellt:
  // Die Flächen der Wahrheit trifft der Zauberstab damit von der Mitte aus
  // (Pool 0,80, Parkhof 0,87) – wo er überläuft, liegt es am Schatten-
  // Modell und an fehlenden Rändern (Bauplan 8.6), nicht am Bezug.
  bezugRadius: 20,
  bezugAnteilMin: 1 / 3,
  // Gewichte des Abstands (Bauplan: Farbe 1, Grün 1, Helligkeit 0,35).
  // ABWEICHUNG: Farbe 2 und Helligkeit 1. Seit der Schatten eigens
  // behandelt wird (siehe schatten), schwankt die Helligkeit innerhalb eines
  // Stoffs nur noch wenig – mit 0,35 unterschied der Zauberstab aber eine
  // Terrasse nicht von einem 15 % dunkleren Weg daneben (Fall
  // „zweiPflaster“, Sollwert im Bauplan: „Start = Terrasse“). Die Farbe zählt
  // doppelt, weil sie Stoffe trennt, die gleich hell sind (roter Klinker
  // neben beschattetem Pflaster).
  gewichte: Object.freeze({ farbe: 2, gruen: 1, hell: 1 }),
  // Rauschen: Ein Unterschied zählt erst, soweit er größer ist als
  // rauschenFaktor-mal das Rauschen, das an diesem Bildpunkt zu erwarten ist
  // (siehe rauschenVon). rauschen: die Streuung eines Farbwerts (0–255) im
  // Luftbild – Annahme (im künstlichen Bild: 5 vor der Unschärfe, gut 2
  // danach; an echten Bildern in C11 nicht eigens gemessen). Bei dunklen Bildpunkten (Schatten, Wasser)
  // ist das viel: Beim Pool im Schatten (Infrarot um 6, Rot um 25) schwankt
  // der NDVI um ± 0,13 – das Wasser war in sich so „uneinig“ wie zur
  // Terrasse hin. Ein echter Unterschied (beschattetes Pflaster gegen
  // beschatteten Pool: 0,43) bleibt dagegen fast ganz.
  rauschen: 2.5,
  rauschenFaktor: 1.5,
  // Schatten (siehe abstandKarte): farbe – die Faktoren, mit denen Schatten
  // R, G, B und Infrarot dämpft (es bleibt das Himmelslicht: blau, wenig
  // Infrarot; Annahme aus dem Bauplan 3.1). C11 an echten Bildern gemessen:
  // Rasen behält im Schatten gut 60 % seines Infrarots (über dem
  // Dunkelwert), Pflaster etwa ein Drittel – das passt nicht zu 0,25.
  // Gemessene Faktoren ließen aber Wege überlaufen (Bauplan 8.4); offen für
  // C12 (Bauplan 8.6).
  // alphaMin: erst ab diesem Schattenanteil (aus der Helligkeit geschätzt;
  // 0,35 heißt gut 20 % dunkler) – eine gleichmäßig etwas dunklere Fläche
  // ohne Farbverschiebung ist von leichtem Schatten nicht zu unterscheiden,
  // sie gilt als anderer Stoff (Fall „zweiPflaster“). Leichter Schatten
  // kommt fast nur als schmaler Saum vor – den fängt die weiche Schwelle
  // (weich). blauAnteil … blauHoechst: so viel der zu erwartenden
  // Blauverschiebung muss es sein (dazu zweimal das Rauschen als Spiel) – die
  // Obergrenze trennt beschattetes graues Pflaster (viel bläulicher) von
  // beschattetem rotem Klinker. hellGewicht: so zählt die Helligkeit dabei
  // (sie folgt ja schon aus dem Schattenanteil).
  schatten: Object.freeze({ farbe: Object.freeze([0.35, 0.37, 0.5, 0.25]), alphaMin: 0.35, blauAnteil: 0.6, blauHoechst: 1.6, hellGewicht: 0.35 }),
  // Höhenkante: Was mehr als so viel (m) über dem Boden am Tipp liegt, sperrt
  // – höher als Bordstein und Rasenkante, niedriger als jede Hecke. Steht am
  // Tipp ein Auto im Höhenmodell (1,5 m), sperren nur Dinge, die noch 0,6 m
  // höher sind: Bäume, Häuser.
  hoeheSprung: 0.6,
  // Der Boden am Tipp: Median der Höhe in diesem Umkreis (m) – von ihm aus
  // misst die Höhenkante. (Was genau am Tipp steht, sperrt nie, siehe
  // zauberstab.)
  hoeheUmkreisM: 1,
  // NEU (C11) – der Boden unter einer Krone (nur für die Typen in
  // bodenWeitTypen, siehe unten): Liegt der Median am Tipp bei
  // bodenWeitAb (2 m) oder höher, steht dort eine Krone im Höhenmodell. Dann
  // gilt als Boden das Quantil bodenQuantil (10 %) der Höhen in bodenWeitM
  // (4 m) um den Tipp (ohne Gebäude, nur im Grundstück) – wenn es niedriger
  // ist. Grund, an Coesfeld gemessen: Das Höhenmodell ist vom Sommer (Juni
  // 2024), das Luftbild vom April 2026 – die Bäume waren kahl, darunter ist
  // der Rasen zu sehen. Ein Tipp dort hatte den Boden bei 5,6 bis 6,1 m, die
  // Höhenkante lag also über 6 m: Hecken und Sträucher sperrten nicht mehr,
  // und der Zauberstab füllte fast das ganze Grundstück (588 bis 709 m²,
  // der wahre Rasen hat 356 m²). Mit dem Boden aus dem Umkreis: 351 bis
  // 574 m², die Überdeckung mit dem wahren Rasen 0,52 bis 0,60 statt 0,50
  // bis 0,58. Die Krone am Tipp selbst sperrt weiter nie (der Gegenstand am
  // Tipp wird freigegeben). Unter 2 m (Auto, Zelt, der weiche Rand einer
  // Hecke über einem schmalen Weg) bleibt es beim Median – sonst wurde der
  // Fußweg an der Hecke in Roxel schmaler als wahr.
  // Nach der Prüfung an allen 19 Rasen-Punkten der Wahrheit unter Kronen
  // im Garten (Höhe am Tipp ab 2 m) und den beiden Tipps oben nachgemessen
  // (Typ Rasen, ohne → mit der Regel): Überdeckung mit dem wahren Rasen im
  // Mittel 0,47 → 0,51, Anteil der Form im wahren Rasen 0,73 → 0,80, Fläche
  // 400 → 361 m², Formen über 600 m² 7 → 3; 10 Tipps besser, 5 schlechter
  // (um mehr als 0,02 – etwa Punkt 37: 386 m², 0,59 → 96 m², 0,24; ohne
  // klaren Rand bleibt die Form dann zu klein).
  bodenWeitAb: 2,
  bodenWeitM: 4,
  bodenQuantil: 0.1,
  // NACH DER PRÜFUNG: nur für diese Typen – Rasen und Beet, für die die
  // Regel gemessen wurde (unter kahlen Kronen ist der Rasen zu sehen). Bei
  // befestigten Flächen unter etwas Hohem gab der tiefe Boden den ganzen
  // damit verbundenen hohen Bereich frei (verwachsene Kronen, Dächer ohne
  // Eintrag im Kataster): An 9 befestigten Punkten der Wahrheit in Coesfeld
  // mit Höhe ab 2 m am Tipp sank der Anteil richtiger Punkte in der Form von
  // 35 auf 23 %, in Roxel (29 Punkte) von 73 auf 70 %; im Hof A (Roxel,
  // Stellplatz, wahr 106 m²) wuchs die Form von 325 auf 520 m².
  bodenWeitTypen: Object.freeze(["rasen", "beet"]),
  // Die Höhenkante sperrt nicht auf der weichen Rampe des Höhenmodells vor
  // einer Kante: Wo es niedriger ist als rampeAnteil · die größte Höhe im
  // Umkreis von rampeM, zählt nur die Farbe – wie in flaechen.js (dort ist es
  // begründet). Ohne das fehlte vor jeder Dachkante ein halber Meter
  // Terrasse.
  rampeAnteil: 0.5,
  rampeM: 0.75,
  // Die Toleranzen für die Stufen: 0,01 bis 1,0 in Schritten von 0,01.
  // (Bauplan: Schritte von 0,02 – zu grob für die kurze Ruhe eines schmalen
  // Wegs.)
  stufe: 0.01,
  maxToleranz: 1.0,
  // Ruhe (siehe stufenAus): über ± ruheSpanne wächst die Fläche um höchstens
  // ruheMax (5 %). (Bauplan: A(t + 0,06) ≤ 1,1 · A(t) – die Ruhe eines 0,9 m
  // schmalen Wegs ist aber oft nur 0,05 breit.)
  ruheSpanne: 0.03,
  ruheMax: 0.05,
  // Zwei Stufen sind verschieden, wenn die größere mindestens um sprungAnteil
  // (10 %) und um sprungMinM2 größer ist. (Bauplan: ein Sprung auf das
  // 1,6-Fache – siehe stufenAus, warum das beim Rasen nicht taugt.)
  sprungAnteil: 0.1,
  sprungMinM2: 2,
  // Ein Rand gilt als gefunden, wenn die Fläche schon unter dieser Toleranz
  // zur Ruhe kam (die Stoffe eines Gartens liegen meist 0,3 bis 1
  // auseinander – wächst die Fläche bis darüber hinaus, war kein Rand da).
  grenzeBis: 0.5,
  // Weiche Schwelle (siehe stufenAus): Eine Ruhe ist kein Rand, wenn danach
  // zu mindestens anteilMin Bildpunkte dazukommen, deren eigener Abstand
  // höchstens faktor · ihre Kosten ist (sie gleichen dem Bezug, lagen nur
  // hinter einer Schwelle), und diese Schwelle im Mittel höchstens
  // schwelleMax beträgt (ein Saum aus halb beschatteten oder gemischten
  // Bildpunkten – ein echter anderer Stoff liegt bei 0,4 und mehr).
  weich: Object.freeze({ faktor: 0.5, anteilMin: 0.5, schwelleMax: 0.3 }),
  // Darunter (m²) zählt keine Ruhe: So klein ist keine Fläche im Plan.
  minFlaeche: 0.5,
  // NEU nach der Prüfung: Wird eine Form geteilt (Löcher, mehr als 24
  // Ecken), kommt ein Teil unter teilMin (m²) zum Nachbarteil oder fällt weg
  // (siehe kleineTeileAnschliessen in flaechen.js) – kein Splitter wird ein
  // eigenes Objekt im Plan.
  teilMin: 1,
  // Randzugabe (siehe formBei): ein Ring halb gemischter Bildpunkte kommt
  // dazu, wenn er näher an der Fläche liegt als am Nachbarn außen.
  // C11 (Frage 2 im Bauplan): Mit diesen Daten NICHT zu entscheiden – der
  // Unterschied ist kleiner als ein Bildpunkt (0,15 m); die Randzugabe
  // bleibt vorerst (offen für den Probegarten, C12). Gemessen mit dem
  // Zauberstab (Typ Weg, Tipp in der Mitte der Querlinie, Breite der ersten
  // Form entlang der Linie; aneinanderstoßende Teile zählen zusammen) an den
  // 11 auswertbaren Querlinien der Wahrheit ohne den Weg mit Randsteinen:
  // mit Randzugabe im Mittel 0,16 m daneben (im Schnitt 0,09 m zu breit),
  // ohne 0,13 m (0,03 m zu schmal); an den 5 sicheren davon (Plattenweg
  // 0,91 bis 0,96 m, Fußweg an der Hecke 1,05 bis 1,15 m) mit 0,12 m, ohne
  // 0,11 m. Unter 1 m (4 Linien) mit +0,16 m, ohne −0,01 m; ab 1 m (7) mit
  // +0,06 m, ohne −0,04 m. Nur am Weg mit Randsteinen (dort fasst der
  // Zauberstab das innere Pflaster) liegt „mit“ vorn – jede Verbreiterung
  // wirkt dort näher. Im künstlichen 0,8-m-Weg: Überdeckung mit 0,84, ohne
  // 0,94.
  randzugabe: true,
  // Löcher füllen: bis lochMax m² immer (Rauschen, Gully, Kübel); bis
  // hoehenLochMax m², wenn sie nur die Höhenkante gesperrt hat und die Farbe
  // dort in der Toleranz liegt (Auto, Zelt, Trampolin im Höhenmodell) – zu
  // mindestens farbAnteilMin des Lochs.
  lochMax: 4,
  hoehenLochMax: 15,
  farbAnteilMin: 0.8,
  // Weicher Hinweis bei Rasen und Beet: am Tipp stand im Höhenmodell etwas
  // über 0,5 m Hohes (ein Strauch? ein Zelt?) – nie eine Sperre.
  hinweisHoehe: 0.5,
  // Aus umriss.js: höchstens 24 Ecken, Formänderung höchstens 3 %.
  maxEcken: UMRISS_STANDARD.maxEcken,
  maxAenderung: UMRISS_STANDARD.maxAenderung,
});

// Feinheit der Flutung: Abstände werden in Tausendsteln gerechnet (ganze
// Zahlen – so geht die Flutung mit einer einfachen Eimer-Warteschlange).
const FEIN = 1000;

// Für diese Typen ist ein Gebäude kein Hindernis (ein Gartenhaus umfahren).
const istGebaeudeTyp = (typ) => GEBAEUDE_TYPEN.includes(typ);
// Für diese Typen gibt es den Hinweis „hoch“ (Strauch, Zelt am Tipp).
const HINWEIS_TYPEN = Object.freeze(["rasen", "beet"]);

// -------------------------------------------------------------------------
// 2. Den Tipp prüfen
// -------------------------------------------------------------------------
// hoeheAmTipp(raster, i, j, E) → Median der Höhe über dem Boden in
// hoeheUmkreisM um den Bildpunkt (i, j) – oder NaN, wenn dort keine Höhe
// bekannt ist. Das ist der BODEN am Tipp: Von ihm aus misst die Höhenkante
// (siehe zauberstab, „Sperren“) – außer unter einer Krone bei Rasen und
// Beet (Median ab bodenWeitAb): Dann gilt das niedrige Quantil der Höhen in
// bodenWeitM (hoeheQuantil, siehe pruefeTipp und STANDARD.bodenWeitAb).
// Ein kleiner Gegenstand genau am Tipp (ein
// Gartentisch, ein Stuhl, ein kleiner Strauch – schmaler als etwa 1 m)
// ändert den Median nicht; dass er trotzdem nie sperrt, regelt zauberstab
// (der Gegenstand am Tipp wird freigegeben).
export function hoeheAmTipp(R, i, j, E = STANDARD) {
  if (!R.mitHoehen) return NaN;
  const r = E.hoeheUmkreisM / R.bildpunkt;
  const rr = Math.ceil(r);
  const werte = [];
  for (let dy = -rr; dy <= rr; dy++) {
    const y = j + dy;
    if (y < 0 || y >= R.hoehe) continue;
    for (let dx = -rr; dx <= rr; dx++) {
      const x = i + dx;
      if (x < 0 || x >= R.breite || dx * dx + dy * dy > r * r) continue;
      const h = R.ueberBoden[y * R.breite + x];
      if (Number.isFinite(h)) werte.push(h);
    }
  }
  return median(werte);
}

// hoeheQuantil(raster, i, j, radiusM, q) → das Quantil q der Höhe über dem
// Boden in einem Kreis von radiusM um den Bildpunkt (i, j) – nur im
// Grundstück und außerhalb von Gebäuden (ein Dach ist kein Boden), jeder
// zweite Bildpunkt in jeder Richtung (das genügt für ein Quantil und ist
// viermal schneller). NaN, wenn dort keine Höhe bekannt ist. Für den Boden
// unter einer Krone (siehe STANDARD.bodenWeitAb).
export function hoeheQuantil(R, i, j, radiusM, q) {
  if (!R.mitHoehen) return NaN;
  const r = radiusM / R.bildpunkt, rr = Math.ceil(r), werte = [];
  for (let dy = -rr; dy <= rr; dy += 2) {
    const y = j + dy;
    if (y < 0 || y >= R.hoehe) continue;
    for (let dx = -rr; dx <= rr; dx += 2) {
      const x = i + dx;
      if (x < 0 || x >= R.breite || dx * dx + dy * dy > r * r) continue;
      const k = y * R.breite + x;
      if (!R.imGrund[k] || R.gebaeude[k]) continue;
      const h = R.ueberBoden[k];
      if (Number.isFinite(h)) werte.push(h);
    }
  }
  if (!werte.length) return NaN;
  werte.sort((a, b) => a - b);
  return werte[Math.min(werte.length - 1, Math.floor(q * werte.length))];
}

// pruefeTipp(raster, tipp, typ, { einstellungen }) →
//   { geht: true, i, j, hoehe, boden, hinweis: null | "hoch" }
//   { geht: false, grund: "ausserhalb" | "gebaeude" | "keine-daten" | "zu-gross" }
// tipp: [ost, nord] (UTM). i, j: der Bildpunkt im Raster.
//   boden  der Median der Höhe in hoeheUmkreisM um den Tipp (m, NaN =
//          unbekannt) – davon aus misst die Höhenkante; steht am Tipp eine
//          Krone (Median ab bodenWeitAb) und ist der Typ Rasen oder Beet
//          (bodenWeitTypen), das niedrigere Quantil der Höhen in
//          bodenWeitM (C11, siehe STANDARD)
//   hoehe  die Höhe AM Tipp: das Größere vom Median in hoeheUmkreisM und
//          der Höhe des getippten Bildpunkts selbst (m, NaN = unbekannt) –
//          unter einer Krone also die Krone, nicht der Boden. So zählt auch
//          ein kleiner Gegenstand genau am Tipp (ein Tisch, ein kleiner
//          Strauch), den der Median übersieht.
// Die Höhe lehnt nie ab – sie gibt bei Rasen und Beet nur den Hinweis
// „hoch“ (ab hinweisHoehe). „zu-gross“ nur als Schutz: Ein größeres
// Luftbild als MAX_BILDPUNKTE holt analysebild.js gar nicht erst. (Auch
// flaechenvorschlaege.js prüft damit vor dem Rechnen.)
export function pruefeTipp(R, tipp, typ, { einstellungen = {} } = {}) {
  const E = mitStandard(STANDARD, einstellungen);
  if (!R || !Array.isArray(tipp) || !Number.isFinite(tipp[0]) || !Number.isFinite(tipp[1])) return { geht: false, grund: "ausserhalb" };
  if (R.breite * R.hoehe > MAX_BILDPUNKTE) return { geht: false, grund: "zu-gross" };
  const [px, py] = R.zuPixel(tipp);
  const i = Math.floor(px), j = Math.floor(py);
  if (!(i >= 0 && j >= 0 && i < R.breite && j < R.hoehe)) return { geht: false, grund: "ausserhalb" };
  const k = j * R.breite + i;
  if (!R.imGrund[k]) return { geht: false, grund: "ausserhalb" };
  if (!R.gueltig[k]) return { geht: false, grund: "keine-daten" };
  if (R.gebaeude[k] && !istGebaeudeTyp(typ)) return { geht: false, grund: "gebaeude" };
  const amTipp = hoeheAmTipp(R, i, j, E);
  // Unter einer Krone (im Höhenmodell vom Sommer, im Luftbild vielleicht
  // kahl) gilt als Boden das niedrigere Quantil aus dem Umkreis – siehe
  // STANDARD.bodenWeitAb. (Die Höhe AM Tipp für den Hinweis „hoch“ bleibt
  // der Median: Dort steht ja die Krone.)
  let boden = amTipp;
  if (Number.isFinite(amTipp) && amTipp >= E.bodenWeitAb && E.bodenWeitM > 0 && E.bodenWeitTypen.includes(typ)) {
    const weit = hoeheQuantil(R, i, j, E.bodenWeitM, E.bodenQuantil);
    if (Number.isFinite(weit) && weit < amTipp) boden = weit;
  }
  const eigene = R.mitHoehen ? R.ueberBoden[k] : NaN;
  const hoehe = Number.isFinite(eigene) ? (Number.isFinite(amTipp) ? Math.max(amTipp, eigene) : eigene) : amTipp;
  const hinweis = HINWEIS_TYPEN.includes(typ) && hoehe >= E.hinweisHoehe ? "hoch" : null;
  return { geht: true, i, j, hoehe, boden, hinweis };
}

// -------------------------------------------------------------------------
// 3. Merkmale, Bezug und Abstand
// -------------------------------------------------------------------------
// Das Grünmaß: NDVI = (NIR − R) / (NIR + R) mit Infrarot, sonst
// ExG = (2 G − R − B) / (R + G + B) – wie in analysebild.js, hier auch für
// gedachte Farben (der Bezug im Schatten).
function gruenmass(r, g, b, n, quelle) {
  if (quelle === "ndvi") return n + r > 0 ? (n - r) / (n + r) : 0;
  return r + g + b > 0 ? (2 * g - r - b) / (r + g + b) : 0;
}

// rauschenVon(r, g, b, n, quelle, sigma) → { farbe, gruen, hell }: wie stark
// die Merkmale eines Bildpunkts schwanken, wenn jeder Farbwert um sigma
// rauscht (Fehlerfortpflanzung, genähert):
//   Farbanteile  σ · √2 / (R + G + B)
//   NDVI         2 σ · √(NIR² + R²) / (NIR + R)²
//   ExG          σ · √6 / (R + G + B)
//   log hell     σ / (√3 · hell)
// Dunkle Bildpunkte rauschen stark, helle kaum.
function rauschenVon(r, g, b, n, quelle, sigma) {
  const s = Math.max(1, r + g + b), nr = Math.max(1, n + r);
  return {
    farbe: (sigma * Math.SQRT2) / s,
    gruen: quelle === "ndvi" ? (2 * sigma * Math.sqrt(n * n + r * r)) / (nr * nr) : (sigma * Math.sqrt(6)) / s,
    hell: sigma / (Math.sqrt(3) * Math.max(1, s / 3)),
  };
}

// Die Merkmale je Bildpunkt (nur wo noetig[k]): Farbanteile (r, g, b je
// durch ihre Summe), Grünmaß, Helligkeit und ihr Logarithmus (ein
// Unterschied „halb so hell“ ist überall gleich groß) – dazu das zu
// erwartende Rauschen jedes Merkmals.
function merkmaleVon(R, E, noetig) {
  const N = R.breite * R.hoehe, quelle = R.gruenQuelle;
  const cr = new Float32Array(N), cg = new Float32Array(N), cb = new Float32Array(N);
  const gruen = new Float32Array(N), lh = new Float32Array(N);
  const sFarbe = new Float32Array(N), sGruen = new Float32Array(N), sHell = new Float32Array(N);
  const RR = R.r, RG = R.g, RB = R.b, RN = R.nir, RH = R.hell, sigma = E.rauschen;
  for (let k = 0; k < N; k++) {
    if (!noetig[k]) continue;
    const r = RR[k], g = RG[k], b = RB[k], n = RN ? RN[k] : 0, s = r + g + b;
    if (s > 0) {
      cr[k] = r / s;
      cg[k] = g / s;
      cb[k] = b / s;
    } else {
      cr[k] = cg[k] = cb[k] = 1 / 3;
    }
    gruen[k] = gruenmass(r, g, b, n, quelle);
    lh[k] = Math.log(Math.max(1, RH[k]));
    const z = rauschenVon(r, g, b, n, quelle, sigma);
    sFarbe[k] = z.farbe;
    sGruen[k] = z.gruen;
    sHell[k] = z.hell;
  }
  return { cr, cg, cb, gruen, lh, hell: R.hell, sFarbe, sGruen, sHell };
}

// Merkmale aus einer Farbe [R, G, B, NIR] – für den Bezug und seine
// Fassungen im Schatten und in der Sonne.
function merkmaleAusFarbe([r, g, b, n], quelle) {
  const s = r + g + b;
  const hell = s / 3;
  return {
    cr: s > 0 ? r / s : 1 / 3, cg: s > 0 ? g / s : 1 / 3, cb: s > 0 ? b / s : 1 / 3,
    gruen: gruenmass(r, g, b, n, quelle), hell, lh: Math.log(Math.max(1, hell)),
  };
}

// Die Bildpunkte im Bezugsfenster (bezugBildpunkte × bezugBildpunkte um den
// Tipp), für die erlaubt(k) gilt – im Grundstück, mit Daten, bei
// Nicht-Gebäuden außerhalb von Gebäuden, nicht gesperrt.
function imBezugsfenster(R, i, j, erlaubt, E) {
  const r = Math.floor(E.bezugBildpunkte / 2);
  const liste = [];
  for (let y = j - r; y <= j + r; y++) {
    if (y < 0 || y >= R.hoehe) continue;
    for (let x = i - r; x <= i + r; x++) {
      if (x < 0 || x >= R.breite) continue;
      const k = y * R.breite + x;
      if (erlaubt(k)) liste.push(k);
    }
  }
  return liste;
}

// Der Bezug: wie sieht es am Tipp aus? bezugeAm(R, fenster, tippK, E) →
// [Bezug, …] – der erste ist der Stoff am Tipp, ein zweiter (falls es ihn
// gibt) der Ersatz, wenn mit dem ersten keine Fläche zustande kommt.
// fenster: die Bildpunkte aus imBezugsfenster (nie leer).
//   Stoff am Tipp  Vom getippten Bildpunkt aus: die Bildpunkte im Fenster,
//                  die ihm höchstens bezugRadius gleichen, und davon der
//                  Median von Rot, Grün, Blau (und Infrarot) – zweimal
//                  wiederholt, vom Median aus. So zählen am Rand einer
//                  Fläche (0,2 m vor der Kante einer Terrasse reichen schon
//                  ein, zwei Reihen Rasen oder Weg ins 0,75-m-Fenster, an
//                  einer Ecke fast zwei Drittel) die fremden Bildpunkte
//                  nicht mit. (Vorher: der Median des ganzen Fensters – er
//                  lag dort zwischen Terrasse und Rasen oder Weg, und
//                  Terrasse und Weg kamen zusammen als erste Form.)
//   Mehrheit       Gleicht dem getippten Bildpunkt weniger als
//                  bezugAnteilMin des Fensters (eine schmale dunkle Kante,
//                  ein heller Ball im Rasen), war er ein Ausreißer: Dann gilt
//                  der Stoff der Mehrheit – der Median des Fensters und davon
//                  der Median der Hälfte, die ihm am nächsten liegt. Er ist
//                  auch der Ersatz, wenn der Stoff am Tipp zu klein für eine
//                  Fläche ist (ein Ball von 0,45 m – das Fenster ist zu
//                  einem guten Drittel Ball).
// Ein Bezug ist { cr, cg, cb, gruen, hell, lh, farbe, quelle, imSchatten,
// inDerSonne } – dazu dieselbe Farbe ganz im Schatten und ganz in der
// Sonne (siehe abstandKarte).
function bezugeAm(R, fenster, tippK, E) {
  const farbeVon = (ks) => [median(ks.map((k) => R.r[k])), median(ks.map((k) => R.g[k])), median(ks.map((k) => R.b[k])), R.nir ? median(ks.map((k) => R.nir[k])) : 0];
  const abstand2 = (k, c) => {
    const dr = R.r[k] - c[0], dg = R.g[k] - c[1], db = R.b[k] - c[2], dn = R.nir ? R.nir[k] - c[3] : 0;
    return dr * dr + dg * dg + db * db + dn * dn;
  };
  const r2 = E.bezugRadius * E.bezugRadius;
  // Stoff am Tipp
  let farbe = [R.r[tippK], R.g[tippK], R.b[tippK], R.nir ? R.nir[tippK] : 0];
  let aehnlich = [tippK];
  for (let n = 0; n < 3; n++) {
    const neu = fenster.filter((k) => abstand2(k, farbe) <= r2);
    if (!neu.length) break;
    aehnlich = neu;
    farbe = farbeVon(aehnlich);
  }
  // Mehrheit
  let mehrheit = farbeVon(fenster);
  if (fenster.length >= 4) {
    const kern = fenster
      .map((k) => [abstand2(k, mehrheit), k])
      .sort((a, b) => a[0] - b[0] || a[1] - b[1])
      .slice(0, Math.ceil(fenster.length / 2))
      .map(([, k]) => k);
    mehrheit = farbeVon(kern);
  }
  const bezuege = [];
  if (aehnlich.length >= E.bezugAnteilMin * fenster.length) bezuege.push(bezugAusFarbe(farbe, R.gruenQuelle, E));
  bezuege.push(bezugAusFarbe(mehrheit, R.gruenQuelle, E));
  return bezuege;
}

// Der Bezug zu einer Farbe [R, G, B, NIR] – samt derselben Farbe ganz im
// Schatten und ganz in der Sonne (siehe abstandKarte).
function bezugAusFarbe(farbe, quelle, E) {
  const f = E.schatten.farbe;
  return {
    ...merkmaleAusFarbe(farbe, quelle),
    farbe,
    quelle,
    imSchatten: merkmaleAusFarbe(farbe.map((v, c) => v * f[c]), quelle),
    inDerSonne: merkmaleAusFarbe(farbe.map((v, c) => v / f[c]), quelle),
  };
}

// abstandKarte(M, bezug, N, E, noetig) → je Bildpunkt der Abstand D zum
// Bezug (gerechnet nur, wo noetig[k] gesetzt ist – sonst Unendlich):
//   D² = w_farbe · Δfarbe² + w_gruen · Δgrün² + w_hell · Δhell²
// Δfarbe: Abstand der Farbanteile, Δgrün: Unterschied des Grünmaßes,
// Δhell: Unterschied des Logarithmus der Helligkeit – jeder erst über
// rauschenFaktor-mal dem Rauschen des Bildpunkts.
// Schatten-Regel: Schatten macht dunkler und bläulicher (es bleibt nur das
// Himmelslicht: blau, wenig Infrarot), der Stoff bleibt derselbe. Ein
// Bildpunkt, der dunkler ist als der Bezug, könnte darum derselbe Stoff im
// Schatten sein – ganz oder zum Teil (am Rand eines Schattens mischen sich
// Sonne und Schatten in einem Bildpunkt). Aus seiner Helligkeit folgt, wie
// viel Schatten (α von 0 bis 1) es wäre; ist er dazu passend bläulicher
// (siehe STANDARD.schatten), wird er auch mit dem zu α beschatteten Bezug
// verglichen (die Farbe des Bezugs mal 1 − α · (1 − Schattenfaktor)) – es
// zählt der kleinere Abstand. Umgekehrt ebenso, wenn der Tipp im Schatten
// liegt und der Bildpunkt heller ist (dann mit dem Bezug zu α in der Sonne).
// ABWEICHUNG vom Bauplan: Dort hieß die Regel „liegt genau einer von beiden
// im Schatten (Helligkeit unter 45), zählt die Helligkeit nicht und die
// Farbe nur halb“. Beschattetes Pflaster ist aber heller als 45 (um 61), das
// Grünmaß verschiebt sich im Schatten (Pflaster: NDVI 0,01 → −0,16), und am
// Rand eines Schattens liegen halb beschattete Bildpunkte wie eine Schwelle
// zwischen Sonne und Schatten. Mit der alten Regel fand der Zauberstab im
// Fall „familie“ nur die sonnige Hälfte der Terrasse und des Pools und blieb
// im Schatten neben der Garage stecken.
function abstandKarte(M, bezug, N, E, noetig) {
  const D = new Float32Array(N).fill(Infinity);
  const wF = E.gewichte.farbe, wG = E.gewichte.gruen, wH = E.gewichte.hell;
  const S = E.schatten, f = S.farbe, fz = E.rauschenFaktor;
  // Helligkeit und Blauanteil des Bezugs ganz im Schatten bzw. in der Sonne
  const dunkelAnteil = bezug.imSchatten.hell / bezug.hell; // < 1
  const blauSchatten = bezug.imSchatten.cb - bezug.cb; // > 0
  const hellAnteilSonne = bezug.hell / bezug.inDerSonne.hell; // < 1
  const blauSonne = bezug.cb - bezug.inDerSonne.cb; // > 0
  // der Bezug zu α beschattet bzw. aufgehellt – in 20 Stufen vorgerechnet
  // (fein genug: eine Stufe ändert seine Farbe um höchstens 2,5 %)
  const STUFEN = 20, dunkler = [], heller = [];
  for (let i = 0; i <= STUFEN; i++) {
    const a = i / STUFEN;
    dunkler.push(merkmaleAusFarbe(bezug.farbe.map((v, c) => v * (1 - a * (1 - f[c]))), bezug.quelle));
    heller.push(merkmaleAusFarbe(bezug.farbe.map((v, c) => v / (1 - a * (1 - f[c]))), bezug.quelle));
  }
  const abstand = (k, b, wh) => {
    const dr = M.cr[k] - b.cr, dg = M.cg[k] - b.cg, db = M.cb[k] - b.cb;
    const farbe = Math.max(0, Math.sqrt(dr * dr + dg * dg + db * db) - fz * M.sFarbe[k]);
    const gruen = Math.max(0, Math.abs(M.gruen[k] - b.gruen) - fz * M.sGruen[k]);
    const hell = Math.max(0, Math.abs(M.lh[k] - b.lh) - fz * M.sHell[k]);
    return Math.sqrt(wF * farbe * farbe + wG * gruen * gruen + wh * hell * hell);
  };
  for (let k = 0; k < N; k++) {
    if (!noetig[k]) continue;
    let d = abstand(k, bezug, wH);
    const hell = M.hell[k], blau = M.cb[k] - bezug.cb, spiel = 2 * M.sFarbe[k];
    if (hell < bezug.hell && dunkelAnteil < 1) {
      // wie viel Schatten wäre es? (aus der Helligkeit)
      const alpha = Math.min(1, (1 - hell / bezug.hell) / (1 - dunkelAnteil));
      const erwartet = alpha * blauSchatten;
      if (alpha >= S.alphaMin && blau >= S.blauAnteil * erwartet - spiel && blau <= S.blauHoechst * erwartet + spiel) {
        d = Math.min(d, abstand(k, dunkler[Math.round(alpha * STUFEN)], S.hellGewicht));
      }
    } else if (hell > bezug.hell && hellAnteilSonne < 1) {
      const alpha = Math.min(1, (1 - bezug.hell / hell) / (1 - hellAnteilSonne));
      const erwartet = alpha * blauSonne;
      if (alpha >= S.alphaMin && -blau >= S.blauAnteil * erwartet - spiel && -blau <= S.blauHoechst * erwartet + spiel) {
        d = Math.min(d, abstand(k, heller[Math.round(alpha * STUFEN)], S.hellGewicht));
      }
    }
    D[k] = d;
  }
  return D;
}

// -------------------------------------------------------------------------
// 4. Die Flutung (Minimax)
// -------------------------------------------------------------------------
// flute(stufeVon, gesperrt, W, H, start, maxStufe) → kosten: Int32Array
// Ab dem Bildpunkt „start“ nach außen über die vier Nachbarn. Jeder
// Bildpunkt bekommt die kleinste Toleranz (in Tausendsteln, stufeVon = sein
// Abstand), bei der er über einen Weg zum Tipp erreichbar ist, auf dem kein
// Bildpunkt einen größeren Abstand hat: kosten(q) = max(kosten(p), D(q)).
// −1 = nicht erreicht (gesperrt oder über maxStufe).
// Gerechnet mit einer Eimer-Warteschlange (je ganzzahlige Stufe ein Eimer):
// Die Stufen werden der Reihe nach abgearbeitet; ein Bildpunkt kommt beim
// ersten Erreichen in den Eimer seiner endgültigen Stufe (später kann es
// nicht billiger werden, weil die Stufen nur steigen). So ist die Flutung
// linear in der Zahl der Bildpunkte.
export function flute(stufeVon, gesperrt, W, H, start, maxStufe) {
  const N = W * H;
  const kosten = new Int32Array(N).fill(-1);
  const kopf = new Int32Array(maxStufe + 1).fill(-1);
  const weiter = new Int32Array(N);
  const lege = (q, s) => { weiter[q] = kopf[s]; kopf[s] = q; };
  const s0 = stufeVon[start];
  if (gesperrt[start] || s0 > maxStufe) return kosten;
  kosten[start] = s0;
  lege(start, s0);
  for (let s = s0; s <= maxStufe; s++) {
    while (kopf[s] >= 0) {
      const p = kopf[s];
      kopf[s] = weiter[p];
      const x = p % W;
      for (let n = 0; n < 4; n++) {
        let q;
        if (n === 0) { if (x === 0) continue; q = p - 1; }
        else if (n === 1) { if (x === W - 1) continue; q = p + 1; }
        else if (n === 2) { q = p - W; if (q < 0) continue; }
        else { q = p + W; if (q >= N) continue; }
        if (kosten[q] >= 0 || gesperrt[q]) continue;
        const sq = stufeVon[q] > s ? stufeVon[q] : s;
        if (sq > maxStufe) continue;
        kosten[q] = sq;
        lege(q, sq);
      }
    }
  }
  return kosten;
}

// -------------------------------------------------------------------------
// 5. Stufen
// -------------------------------------------------------------------------
// stufenAus(flaechen, E, { dahinter }) →
//   { stufen: [{ k, unruhe }], start, grenzeGefunden, unruhe }
// flaechen[k]: die Fläche (m²) bei der Toleranz (k + 1) · stufe.
// Solange sich eine gleichmäßige Fläche erst füllt, wächst sie schnell; ist
// sie voll, wächst sie kaum noch (nur noch um halb gemischte Bildpunkte am
// Rand) – bis die Flutung über den Rand in die nächste Fläche läuft. Eine
// Stufe ist darum eine RUHE nach dem Füllen:
//   - Unruhe bei k: q(k) = (A(k + s) − A(k − s)) / A(k), s = ruheSpanne /
//     stufe – wie stark wächst die Fläche um diese Toleranz herum?
//   - Ruhig heißt q ≤ ruheMax und A ≥ minFlaeche. Jeder ruhige Abschnitt
//     (aufeinander folgende ruhige Toleranzen) ergibt eine Stufe: seine
//     ruhigste Toleranz – dort ändert sich die Form am wenigsten (fachlich:
//     eine „maximal stabile Region“).
//   - Weiche Schwelle: Kommt nach einer Ruhe überwiegend dazu, was selbst dem
//     Bezug gleicht und nur hinter einer niedrigen Schwelle lag
//     (dahinter(von, bis) → { anteil, schwelle }, siehe STANDARD.weich), war
//     die Ruhe kein Rand – etwa der sonnige Teil eines Rasens, hinter einem
//     Saum aus halb beschatteten Bildpunkten liegt der beschattete Teil.
//     Diese Stufe fällt weg.
//   - Zwei Stufen, deren Flächen sich kaum unterscheiden (die größere
//     höchstens um sprungAnteil oder um sprungMinM2 größer), sind dieselbe
//     Fläche: Die ruhigere bleibt.
//   - Die größte Toleranz kommt als letzte Stufe dazu, wenn sie deutlich
//     mehr Fläche hat.
// grenzeGefunden: Die erste Stufe gehört zu einem ruhigen Abschnitt, der
// unter grenzeBis beginnt – die Fläche hat aufgehört zu wachsen, lange bevor
// alles voll war. Dann ist start die erste Stufe. Sonst gibt es keinen
// klaren Rand: start ist die Stufe vor dem steilsten Anstieg der Fläche
// (gesucht erst nach dem ersten Anfüllen; sie kommt dazu, wenn es sie noch
// nicht gibt) – „Größer“ zeigt den Rest.
// ABWEICHUNG vom Bauplan: Dort zählte als Rand nur ein Sprung auf das
// 1,6-Fache nach der Ruhe. Ein großer Rasen hat aber meist kleine Nachbarn
// (Beet, Weg, Terrasse): Läuft die Flutung in sie hinein, wächst die Fläche
// nur um 3 bis 40 % – an den künstlichen Bildern fand die Regel des Bauplans
// beim Rasen keinen Rand (die ganze flache Fläche des Gartens wurde zur
// Form). Die Ruhe selbst ist das verlässlichere Zeichen. Und ohne Rand war
// im Bauplan die letzte Stufe der Start (der ganze Garten) – die Stufe vor
// dem steilsten Anstieg ist näher an dem, was gemeint war.
export function stufenAus(flaechen, E = STANDARD, { dahinter = null } = {}) {
  const K = flaechen.length;
  const s = Math.max(1, Math.round(E.ruheSpanne / E.stufe));
  const A = (k) => flaechen[Math.max(0, Math.min(K - 1, k))];
  const unruhe = flaechen.map((a, k) => (a > 0 ? (A(k + s) - A(k - s)) / a : Infinity));
  const ruhig = (k) => A(k) >= E.minFlaeche && unruhe[k] <= E.ruheMax;
  // Ruhige Abschnitte → je eine Stufe (die ruhigste Toleranz darin).
  const roh = [];
  for (let k = 0; k < K; k++) {
    if (!ruhig(k)) continue;
    let ende = k, beste = k;
    while (ende + 1 < K && ruhig(ende + 1)) {
      ende++;
      if (unruhe[ende] < unruhe[beste]) beste = ende;
    }
    roh.push({ k: beste, unruhe: unruhe[beste], beginn: k });
    k = ende;
  }
  // Weiche Schwellen
  if (dahinter) {
    for (let i = roh.length - 1; i >= 0; i--) {
      const bis = i + 1 < roh.length ? roh[i + 1].k : K - 1;
      const d = dahinter(roh[i].k, bis);
      if (d.anteil >= E.weich.anteilMin && d.schwelle <= E.weich.schwelleMax) roh.splice(i, 1);
    }
  }
  // Fast gleiche Flächen zusammenfassen (die ruhigere bleibt).
  const gleich = (a, b) => A(Math.max(a, b)) <= Math.max((1 + E.sprungAnteil) * A(Math.min(a, b)), A(Math.min(a, b)) + E.sprungMinM2);
  const stufen = [];
  for (const st of roh) {
    const vorige = stufen[stufen.length - 1];
    if (vorige && gleich(vorige.k, st.k)) {
      if (st.unruhe < vorige.unruhe) stufen[stufen.length - 1] = { ...st, beginn: vorige.beginn };
    } else stufen.push(st);
  }
  const grenzeGefunden = stufen.length > 0 && (stufen[0].beginn + 1) * E.stufe <= E.grenzeBis + 1e-9;
  const letzte = stufen[stufen.length - 1];
  if (!letzte || (letzte.k !== K - 1 && !gleich(letzte.k, K - 1))) stufen.push({ k: K - 1, unruhe: unruhe[K - 1], beginn: K - 1 });
  let start = 0;
  if (!grenzeGefunden) {
    // die Stufe vor dem steilsten Anstieg (größtes A(k + s) / A(k)) – erst
    // nach dem ersten Anfüllen gesucht (das wächst immer steil)
    let steil = -1, best = 0;
    const erste = flaechen.findIndex((a) => a >= E.minFlaeche);
    for (let k = Math.max(0, erste + 2 * s); erste >= 0 && k + s < K; k++) {
      const v = A(k + s) / A(k);
      if (v > best) { best = v; steil = k; }
    }
    if (steil >= 0 && !stufen.some((st) => gleich(st.k, steil))) {
      stufen.push({ k: steil, unruhe: unruhe[steil], beginn: steil });
      stufen.sort((a, b) => a.k - b.k);
    }
    const nahe = steil >= 0 ? stufen.findIndex((st) => gleich(st.k, steil)) : -1;
    start = nahe >= 0 ? nahe : stufen.length - 1;
  }
  return { stufen: stufen.map(({ k, unruhe: u }) => ({ k, unruhe: u })), start, grenzeGefunden, unruhe };
}

// -------------------------------------------------------------------------
// 6. Der Zauberstab
// -------------------------------------------------------------------------
// fensterFuer(raster, tipp, E) → das Raster des Fensters (wie fenster in
// analysebild.js: fensterM × fensterM um den Tipp, am Rahmen beschnitten,
// mit versatz) – zusätzlich auf den Kasten des Grundstücks samt
// fensterRandM beschnitten. Oder null, wenn nichts übrig bleibt.
const grundstueckKaesten = new WeakMap();
function fensterFuer(raster, tipp, E) {
  if (!grundstueckKaesten.has(raster)) {
    let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
    for (let j = 0; j < raster.hoehe; j++) {
      const o = j * raster.breite;
      for (let i = 0; i < raster.breite; i++) {
        if (!raster.imGrund[o + i]) continue;
        if (i < x0) x0 = i;
        if (i > x1) x1 = i;
        if (j < y0) y0 = j;
        if (j > y1) y1 = j;
      }
    }
    grundstueckKaesten.set(raster, x1 < 0 ? null : [x0, y0, x1, y1]);
  }
  const kasten = grundstueckKaesten.get(raster);
  if (!kasten) return null;
  const bp = raster.bildpunkt, halb = Math.round(E.fensterM / bp / 2), rand = Math.ceil(E.fensterRandM / bp);
  const [px, py] = raster.zuPixel(tipp);
  const x0 = Math.max(Math.floor(px) - halb, kasten[0] - rand, 0), x1 = Math.min(Math.floor(px) + halb - 1, kasten[2] + rand, raster.breite - 1);
  const y0 = Math.max(Math.floor(py) - halb, kasten[1] - rand, 0), y1 = Math.min(Math.floor(py) + halb - 1, kasten[3] + rand, raster.hoehe - 1);
  if (x1 < x0 || y1 < y0) return null;
  return ausschnitt(raster, x0, y0, x1, y1);
}

// zauberstab(raster, tipp, { typ, gefuellt, einstellungen, grundstueck,
//                             gebaeude }) →
//   { geht: true, stufen: [{ toleranz, flaeche }], start, grenzeGefunden,
//     hoehe, hinweis, zeitMs, flaechen,
//     form(i) → { ringe: [Ring UTM], flaeche, geteilt } }
//   { geht: false, grund: "ausserhalb" | "gebaeude" | "keine-daten" | "zu-gross" }
//   { geht: false, grund: "keine-flaeche", hoehe, hinweis } – die Flutung kam
//     nicht über minFlaeche hinaus (Leiste: „ein Stück daneben tippen“)
// raster      aus analysebild.analyseRaster (das ganze Raster des Gartens)
// tipp        [ost, nord] (UTM)
// typ         der VORHER gewählte Typ (Gebäude-Typen dürfen in Gebäude)
// gefuellt    freiwillig: Uint8Array über dem ganzen Raster – Bildpunkte
//             unter Plan-Objekten höheren Rangs; Löcher dort werden gefüllt
//             (etwa ein gezeichneter Pool in der Terrasse)
// grundstueck, gebaeude  dieselben Ringe wie für analyseRaster (UTM oder
//             Objekte mit „ring25832“): für den genauen Zuschnitt. Ohne sie
//             wird nur im Raster zugeschnitten (auf einen halben Bildpunkt).
// stufen[i].flaeche: die Zahl der Bildpunkte bis zu dieser Toleranz mal
// ihre Fläche; die Fläche des Umrisses gibt form(i). flaechen: A(t) für alle
// Toleranzen (stufe, 2 · stufe, …). hoehe, hinweis: wie bei pruefeTipp.
// Der Editor zeigt zuerst form(start); „Kleiner“ / „Größer“ zeigen
// form(i − 1) / form(i + 1) – ohne neue Flutung (jede Form wird beim ersten
// Aufruf gerechnet und gemerkt).
// intern: Fenster, Kosten und Abstände – nur für Tests und Werkstatt.
export function zauberstab(raster, tipp, { typ = "rasen", gefuellt = null, einstellungen = {}, grundstueck = null, gebaeude = null } = {}) {
  const t0 = performance.now();
  const E = mitStandard(STANDARD, einstellungen);
  const vorab = pruefeTipp(raster, tipp, typ, { einstellungen: E });
  if (!vorab.geht) return vorab;
  const F = fensterFuer(raster, tipp, E);
  if (!F) return { geht: false, grund: "ausserhalb" };
  const W = F.breite, H = F.hoehe, N = W * H, bp = F.bildpunkt, m2 = bp * bp;
  const [fx, fy] = F.zuPixel(tipp);
  const tippK = Math.floor(fy) * W + Math.floor(fx);
  const gebaeudeTyp = istGebaeudeTyp(typ);

  // --- Sperren ------------------------------------------------------------
  // Die Höhenkante misst vom BODEN am Tipp (Median in 1 m Umkreis; unter
  // einer Krone bei Rasen und Beet das 10-%-Quantil in 4 m – siehe
  // pruefeTipp und STANDARD.bodenWeitAb): Steht dort ein Auto im
  // Höhenmodell (1,5 m), sperren nur Dinge, die noch 0,6 m höher sind –
  // Bäume, Häuser.
  const hoehenGrenze = Number.isFinite(vorab.boden) ? vorab.boden + E.hoeheSprung : Infinity;
  const ueber = F.ueberBoden, imGrund = F.imGrund, gueltig = F.gueltig, geb = F.gebaeude;
  let hoch = false;
  for (let k = 0; k < N && !hoch; k++) if (ueber[k] > hoehenGrenze) hoch = true;
  const groesste = hoch ? maxImUmkreis(ueber, W, H, Math.round(E.rampeM / bp)) : null; // nur, wenn etwas über der Kante liegt
  const rampe = E.rampeAnteil;
  const gesperrt = new Uint8Array(N);
  const hoehenSperre = new Uint8Array(N); // nur wegen der Höhenkante gesperrt
  // Gebraucht wird der Abstand nur, wo die Flutung hinkommen kann – und dort,
  // wo nur die Höhenkante sperrt (für die Löcher, siehe formBei).
  const noetig = new Uint8Array(N);
  for (let k = 0; k < N; k++) {
    if (!imGrund[k] || !gueltig[k] || (geb[k] && !gebaeudeTyp)) gesperrt[k] = 1;
    else if (ueber[k] > hoehenGrenze && !(ueber[k] < rampe * groesste[k])) { gesperrt[k] = 1; hoehenSperre[k] = 1; noetig[k] = 1; }
    else noetig[k] = 1;
  }
  // Der Gegenstand AM Tipp sperrt nie (Entscheidung: die Höhe am Tipp lehnt
  // nie ab – im Höhenmodell stand dort oft ein Auto, ein Zelt, ein Tisch):
  // Liegt der getippte Bildpunkt selbst über der Höhenkante, ist alles, was
  // mit ihm zusammenhängt und nur wegen der Höhe gesperrt ist, wieder frei.
  // Nötig für kleine Gegenstände (schmaler als etwa 1 m): Sie ändern den
  // Median nicht, die Höhenkante sperrte sonst genau sie – und die Flutung
  // käme nicht vom Fleck (vorher: eine leere Form). Was daneben hoch ist
  // (eine Hecke, ein Baum), sperrt weiter.
  if (hoehenSperre[tippK]) {
    const stapel = [tippK];
    hoehenSperre[tippK] = 0;
    gesperrt[tippK] = 0;
    while (stapel.length) {
      const p = stapel.pop(), x = p % W;
      for (const q of [x > 0 ? p - 1 : -1, x + 1 < W ? p + 1 : -1, p - W, p + W]) {
        if (q < 0 || q >= N || !hoehenSperre[q]) continue;
        hoehenSperre[q] = 0;
        gesperrt[q] = 0;
        stapel.push(q);
      }
    }
  }
  // (Zur Sicherheit: Der Tipp selbst ist nie gesperrt – pruefeTipp hat ihn
  // schon geprüft.)
  gesperrt[tippK] = 0;
  noetig[tippK] = 1;

  // --- Bezug, Abstand, Start, Flutung, Stufen -------------------------------
  const M = merkmaleVon(F, E, noetig);
  const fi = Math.floor(fx), fj = Math.floor(fy);
  const imFenster = imBezugsfenster(F, fi, fj, (k) => noetig[k] === 1 && !gesperrt[k], E);
  const bezuege = bezugeAm(F, imFenster.length ? imFenster : [tippK], tippK, E);
  // Erst mit dem Stoff am Tipp; kommt damit keine Fläche zustande (keine
  // Stufe ab minFlaeche), mit dem der Mehrheit im Fenster (siehe bezugeAm).
  let lauf = null;
  for (const bezug of bezuege) {
    lauf = flutungMit({ M, bezug, F, E, noetig, gesperrt, imFenster, tippK, fi, fj });
    if (lauf) break;
  }
  // Bleibt keine Stufe (die Flutung kam nicht vom Fleck – etwa ein Tipp in
  // eine winzige Lücke zwischen Gebäuden oder Gesperrtem), sagt der
  // Zauberstab das („keine-flaeche“) – statt einer leeren Form, über der die
  // Leiste „rund 0,5 m²“ zeigte.
  if (!lauf) return { geht: false, grund: "keine-flaeche", hoehe: vorab.hoehe, hinweis: vorab.hinweis };
  const { D, kosten, startK, flaechen, stufen, start, grenzeGefunden, bezug } = lauf;

  // --- Formen (erst bei Bedarf, dann gemerkt) --------------------------------
  let werkzeug = null; // was alle Formen brauchen – einmal gerechnet
  const formen = new Map();
  const form = (i) => {
    const n = Math.max(0, Math.min(stufen.length - 1, Math.round(i)));
    if (!formen.has(n)) {
      if (!werkzeug) werkzeug = formWerkzeug(F, { gebaeudeTyp, grundstueck, gebaeude });
      formen.set(n, formBei({ F, kosten, D, gesperrt, hoehenSperre, werkzeug, gefuellt, raster, gebaeudeTyp, E }, Math.round(stufen[n].toleranz * FEIN)));
    }
    return formen.get(n);
  };
  return {
    geht: true, stufen, start, grenzeGefunden, hoehe: vorab.hoehe, hinweis: vorab.hinweis,
    zeitMs: performance.now() - t0, flaechen, form,
    intern: { F, kosten, D, gesperrt, bezug, startK },
  };
}

// flutungMit(lage) → { D, kosten, startK, flaechen, stufen, start,
//                      grenzeGefunden, bezug } – oder null, wenn keine Stufe
//                      mindestens minFlaeche groß ist
// Der Abstand jedes Bildpunkts zum Bezug, die Flutung ab dem Start und die
// Stufen (siehe zauberstab).
function flutungMit({ M, bezug, F, E, noetig, gesperrt, imFenster, tippK, fi, fj }) {
  const W = F.breite, H = F.hoehe, N = W * H, m2 = F.bildpunkt * F.bildpunkt;
  const D = abstandKarte(M, bezug, N, E, noetig);
  const maxStufe = Math.round(E.maxToleranz * FEIN);
  const stufeVon = new Int32Array(N);
  for (let k = 0; k < N; k++) stufeVon[k] = D[k] === Infinity ? maxStufe + 1 : Math.min(maxStufe + 1, Math.ceil(D[k] * FEIN - 1e-6));
  // Der Start der Flutung: unter den freien Bildpunkten im Bezugsfenster der,
  // der dem Bezug am nächsten ist – bei Gleichstand der nächste am Tipp (in
  // einer gleichmäßigen Fläche also der Tipp selbst). Er gehört immer dazu
  // (Kosten 0). So hängt das Ergebnis nicht an einem einzelnen Bildpunkt:
  // Ein Tipp genau auf einen hellen Fleck (ein Ball im Rasen) oder auf eine
  // schmale Kante zwischen zwei Rasenhälften findet die Fläche daneben
  // (vorher: keine Flutung bzw. gleich beide Hälften ohne „Kleiner“). Der
  // Fleck wird dann ein Loch und gefüllt (siehe formBei).
  let startK = tippK, startD = D[tippK], startR = 0;
  for (const k of imFenster) {
    const x = k % W, y = (k - x) / W, r2 = (x - fi) * (x - fi) + (y - fj) * (y - fj);
    if (D[k] < startD - 1e-9 || (Math.abs(D[k] - startD) <= 1e-9 && r2 < startR)) { startK = k; startD = D[k]; startR = r2; }
  }
  stufeVon[startK] = 0;
  const kosten = flute(stufeVon, gesperrt, W, H, startK, maxStufe);

  // Fläche je Toleranz, weiche Schwellen, Stufen. Je Kostenstufe als
  // laufende Summen: wie viele Bildpunkte dazukamen, wie viele davon selbst
  // dem Bezug gleichen (eigener Abstand höchstens weich.faktor · ihre Kosten)
  // und die Summe von deren Kosten.
  const zahlBis = new Float64Array(maxStufe + 2), hinterBis = new Float64Array(maxStufe + 2), hinterKosten = new Float64Array(maxStufe + 2);
  const weichFaktor = E.weich.faktor / FEIN;
  for (let k = 0; k < N; k++) {
    const c = kosten[k];
    if (c < 0) continue;
    zahlBis[c + 1]++;
    if (D[k] <= weichFaktor * c) { hinterBis[c + 1]++; hinterKosten[c + 1] += c; }
  }
  for (let c = 1; c <= maxStufe + 1; c++) { zahlBis[c] += zahlBis[c - 1]; hinterBis[c] += hinterBis[c - 1]; hinterKosten[c] += hinterKosten[c - 1]; }
  const K = Math.round(E.maxToleranz / E.stufe);
  const kostenBei = (k) => Math.min(maxStufe, Math.round((k + 1) * E.stufe * FEIN)); // Toleranz Nr. k in Tausendsteln
  const flaechen = [];
  for (let k = 0; k < K; k++) flaechen.push(zahlBis[kostenBei(k) + 1] * m2);
  const dahinter = (kVon, kBis) => {
    const a = kostenBei(kVon) + 1, b = kostenBei(kBis) + 1;
    const zahl = zahlBis[b] - zahlBis[a], hinter = hinterBis[b] - hinterBis[a];
    return { anteil: zahl > 0 ? hinter / zahl : 0, schwelle: hinter > 0 ? (hinterKosten[b] - hinterKosten[a]) / hinter / FEIN : Infinity };
  };
  const { stufen: rohAlle, start: rohStart, grenzeGefunden } = stufenAus(flaechen, E, { dahinter });
  // Nur Stufen mit mindestens minFlaeche: Kleiner ist keine Fläche im Plan.
  const roh = rohAlle.filter(({ k }) => flaechen[k] >= E.minFlaeche);
  if (!roh.length) return null;
  const start = Math.max(0, roh.indexOf(rohAlle[rohStart]));
  const stufen = roh.map(({ k }) => ({ toleranz: Math.round((k + 1) * E.stufe * FEIN) / FEIN, flaeche: flaechen[k] }));
  return { D, kosten, startK, flaechen, stufen, start, grenzeGefunden, bezug };
}

// Was alle Formen eines Tipps brauchen: den genauen Zuschnitt (bei
// Gebäude-Typen ohne die Gebäude).
function formWerkzeug(F, { gebaeudeTyp, grundstueck, gebaeude }) {
  return { zuschnitt: zuschnittFuer(F, grundstueck, gebaeudeTyp ? [] : gebaeude || []) };
}

// formBei(lage, grenze) → { ringe, flaeche, geteilt }
// Die Form bei einer Toleranz (grenze in Tausendsteln): die Bildpunkte bis
// dahin, der halb gemischte Rand, Löcher gefüllt (siehe STANDARD), als
// Umriss mit höchstens 24 Ecken in UTM, auf das Grundstück zugeschnitten.
// Gerechnet wird nur im Kasten der Bildpunkte (samt zwei Bildpunkten Rand) –
// eine Terrasse braucht so nur einen kleinen Teil des Fensters.
function formBei({ F, kosten, D, gesperrt, hoehenSperre, werkzeug, gefuellt, raster, gebaeudeTyp, E }, grenze) {
  const t = grenze / FEIN;
  // Kasten der Bildpunkte bis zur Toleranz
  let kx0 = Infinity, ky0 = Infinity, kx1 = -1, ky1 = -1;
  for (let k = 0; k < kosten.length; k++) {
    if (kosten[k] < 0 || kosten[k] > grenze) continue;
    const x = k % F.breite, y = (k - x) / F.breite;
    if (x < kx0) kx0 = x;
    if (x > kx1) kx1 = x;
    if (y < ky0) ky0 = y;
    if (y > ky1) ky1 = y;
  }
  if (kx1 < 0) return { ringe: [], flaeche: 0, geteilt: false };
  const Q = ausschnitt(F, kx0 - 2, ky0 - 2, kx1 + 2, ky1 + 2);
  const W = Q.breite, H = Q.hoehe, N = W * H, m2 = Q.bildpunkt * Q.bildpunkt;
  const [qx, qy] = Q.versatz; // Lage im Fenster
  const imF = (k) => { const x = k % W; return (qy + (k - x) / W) * F.breite + qx + x; };
  const maske = new Uint8Array(N), qD = new Float32Array(N), qGesperrt = new Uint8Array(N), qHoehe = new Uint8Array(N);
  for (let k = 0; k < N; k++) {
    const f = imF(k);
    if (kosten[f] >= 0 && kosten[f] <= grenze) maske[k] = 1;
    qD[k] = D[f];
    qGesperrt[k] = gesperrt[f];
    qHoehe[k] = hoehenSperre[f];
  }
  // Randzugabe: Die Bildpunkte am Rand einer Fläche sind oft halb Fläche,
  // halb Nachbar (weiche Kanten). Ein Bildpunkt direkt außen am Rand kommt
  // dazu, wenn sein Abstand näher an der Toleranz der Fläche liegt als am
  // Abstand des Nachbarn hinter ihm: D ≤ (Toleranz + D_außen) / 2. So liegt
  // der Rand dort, wo Fläche und Nachbar halb und halb sind – auch bei einem
  // schmalen Weg, dessen Kern schon bei kleiner Toleranz zur Ruhe kommt (ohne
  // das fehlte ihm ein Drittel). Nur ein Ring, nie in Gesperrtes.
  if (E.randzugabe) {
    const neu = [];
    for (let k = 0; k < N; k++) {
      if (maske[k] || qGesperrt[k]) continue;
      const x = k % W;
      let innen = false, aussen = -1;
      for (const q of [x > 0 ? k - 1 : -1, x + 1 < W ? k + 1 : -1, k - W, k + W]) {
        if (q < 0 || q >= N) continue;
        if (maske[q]) innen = true;
        else if (!qGesperrt[q] && qD[q] > aussen) aussen = qD[q];
      }
      if (innen && aussen >= 0 && qD[k] <= (t + aussen) / 2) neu.push(k);
    }
    for (const k of neu) maske[k] = 1;
  }
  // Löcher: zusammenhängende Gebiete außerhalb der Maske, die den Rand des
  // Kastens nicht berühren. Gefüllt wird nie über die Grenze oder ein
  // Gebäude (bei Nicht-Gebäuden).
  const nicht = new Uint8Array(N);
  for (let k = 0; k < N; k++) nicht[k] = maske[k] ? 0 : 1;
  const g = gebiete(nicht, W, H);
  if (g.zahl) {
    const { start, punkte } = punkteJeGebiet(g);
    const vx = F.versatz[0] + qx, vy = F.versatz[1] + qy; // Lage im ganzen Raster
    for (let nr = 0; nr < g.zahl; nr++) {
      if (g.amRand[nr]) continue;
      const a = start[nr], e = start[nr + 1], zahl = e - a;
      let verboten = 0, nurHoehe = 0, unterPlan = 0;
      for (let i = a; i < e; i++) {
        const k = punkte[i];
        if (!Q.imGrund[k] || (Q.gebaeude[k] && !gebaeudeTyp)) verboten++;
        if (qHoehe[k] && qD[k] <= t) nurHoehe++;
        if (gefuellt) {
          const x = k % W, y = (k - x) / W;
          if (gefuellt[(vy + y) * raster.breite + vx + x]) unterPlan++;
        }
      }
      if (verboten) continue;
      const flaeche = zahl * m2;
      const fuellen = flaeche <= E.lochMax ||
        (flaeche <= E.hoehenLochMax && nurHoehe >= E.farbAnteilMin * zahl) ||
        (gefuellt && unterPlan >= 0.5 * zahl);
      if (fuellen) for (let i = a; i < e; i++) maske[punkte[i]] = 1;
    }
  }
  // Umrisse: frei = keine Abkürzung durch ein Gebäude (bei Nicht-Gebäuden)
  // oder aus dem Grundstück hinaus (siehe umriss.js)
  const verboten = verbotenMaske(Q, { gebaeude: !gebaeudeTyp });
  const frei = freiAusMaske(verboten, W, H);
  const { formen } = flaechenFormen(maske, W, H);
  const ringe = [];
  let geteilt = false;
  for (const f of formen) {
    const erg = umrisseFuer(f, Q, { frei, zuschnitt: werkzeug.zuschnitt, E, minFlaeche: E.minFlaeche / 4, verboten, teilMin: E.teilMin });
    ringe.push(...erg.ringe);
    if (erg.geteilt) geteilt = true;
  }
  let flaeche = 0;
  for (const r of ringe) flaeche += ringFlaecheUtm(r);
  return { ringe, flaeche, geteilt: geteilt || ringe.length > 1 };
}

// Fläche eines Rings in UTM (m²), um den ersten Punkt gerechnet (genau bei
// großen UTM-Zahlen).
function ringFlaecheUtm(r) {
  let s = 0;
  const [o0, n0] = r[0];
  for (let i = 0; i + 1 < r.length; i++) s += (r[i][0] - o0) * (r[i + 1][1] - n0) - (r[i + 1][0] - o0) * (r[i][1] - n0);
  return Math.abs(s) / 2;
}
