// =========================================================================
// Grünriss – Rasen, Terrassen, Wege, Stellplätze und Pools im Luftbild
// (Schritt 4, Teil B „Rasen und Wege“)
// -------------------------------------------------------------------------
// Aus dem Raster von analysebild.js (Farbbild, Infrarot, Höhen über dem
// Boden, Grundstück und Gebäude je Bildpunkt) sucht diese Datei:
//   - Rasen      grün im Infrarotbild (NDVI über einer Schwelle, die für
//                jeden Garten neu bestimmt wird) und flach
//   - Befestigtes nicht grün, flach, kein Gebäude, kein Schatten, keine kahle
//                Erde – zerlegt in Terrassen, Wege und Stellplätze
//   - Pools      hellblau und ohne Infrarot (Wasser wirft kein Infrarot
//                zurück)
// Beete und Teiche schlägt sie nie vor (Entscheidung aus der
// Bauplan-Prüfung). Jede Fläche bekommt einen Umriss mit höchstens 24 Ecken
// (umriss.js), in UTM-Metern, auf das Grundstück zugeschnitten.
//
// Ablauf (Bauplan 2.3, die Abweichungen stehen beim jeweiligen Schritt):
//   1. Ohne Höhenmodell: nichts (Kronen, Hecken, Autos und Dächer ließen sich
//      nicht vom Rasen trennen).
//   2. Boden: deckend, kein Gebäude, niedriger als hochAb.
//   3. Schwelle je Garten (Verfahren von Otsu über den Boden im ganzen
//      Ausschnitt: Garten + 15 m Rand) – oder fest, wenn es keine zwei
//      Gruppen „grün und nicht grün“ gibt (Trennschärfe, zweiGruppen).
//   4. Klasse je Bildpunkt im Grundstück: Pool, Rasen, Befestigt, unklar.
//      Grün zählt nur, wenn es auch nach Abzug des Dunkelwerts des Bilds
//      bleibt (rasenInfrarot); bei „kaum Grün“ nur in der Sonne
//      (kaumGruenNurSonne).
//   5. Kronen über dem Rasen: Darunter geht der Rasen weiter.
//   5b. Autos im Höhenmodell (C12): Eine Erhebung, die wie ein abgestelltes
//      Auto aussieht, zählt für das Befestigte als Boden (autosAlsBoden).
//   6. Glätten (Mehrheit in 3 × 3 Bildpunkten).
//   7. Formen und Löcher (füllen oder teilen).
//  7b. Was die Nutzerin schon eingezeichnet hat (Option „bekannt“, C12):
//      Diese Bildpunkte gehören zu keinem Fund der Familie. Gezeichnete
//      Beete (nach der Prüfung von C12) für Befestigtes nur ohne Sommerbild,
//      ihre Kante zum Pflaster nach der Farbe nachgezogen.
//   8. Befestigtes zerlegen (Terrasse mit angesetztem Weg) und Typ.
//   9. Umriss: höchstens 24 Ecken, nichts in Gebäude, in UTM, zugeschnitten.
//  10. Sicherheit (nur zum Ordnen der Vorschläge).
//
// Ob und wie die Funde Vorschläge werden (Runde 1, Winterbild, höchstens 60
// je Garten), entscheidet flaechenvorschlaege.js – hier wird nur gerechnet,
// ohne Karte und Oberfläche (Tests: tests/flaechen.test.mjs mit
// künstlichen Luftbildern aus tests/luftbild-kuenstlich.mjs).
//
// Alle Schwellen stehen in STANDARD (unten), jede mit ihrem Grund. Sie
// waren Annahmen aus künstlichen Bildern; in C11 (25.12.2026) wurden sie an
// echten Luftbildern zweier öffentlicher Orte geprüft (Coesfeld im April,
// Münster-Roxel im Februar, mit von Hand gezeichneter Wahrheit – Daten und
// Prüfungen: tests/daten/luftbild/, tests/luftbild-echt.test.mjs). Was dabei
// geändert wurde, trägt im Kommentar „C11“ und die Messung; was der
// Probegarten zeigte (C12), „C12“.
//
// Koordinaten: Rasterkoordinaten wie in umriss.js (Bildpunkt (i, j) ist das
// Quadrat [i, i + 1] × [j, j + 1]); die Funde in UTM-Metern (EPSG:25832),
// Punkte [ost, nord], Ringe geschlossen.
// =========================================================================

import polygonClipping from "polygon-clipping";
import {
  STANDARD as UMRISS_STANDARD,
  flaechenFormen,
  freiAusMaske,
  fuelleRing,
  fuelleRinge,
  hoechstensEcken,
  innenpunkt,
  kleinstesRechteck,
  streifenMasse,
  ringFlaeche,
  offen,
  geschlossen,
  flaecheMitVorzeichen,
  istEinfach,
  vereinfache,
} from "./umriss.js";
import { MAX_BILDPUNKTE, utmRingeAus, jahreszeitVon } from "./analysebild.js";

// -------------------------------------------------------------------------
// 1. Einstellungen
// -------------------------------------------------------------------------
// Grün wird mit Infrarot als NDVI gemessen, ohne Infrarot als ExG (siehe
// analysebild.js) – darum gibt es manche Werte doppelt.
export const STANDARD = Object.freeze({
  // Rasen und Pflaster liegen im Höhenmodell bei 0 bis 0,1 m; Staudenbeet,
  // Strauch, Auto und Hecke darüber. Nur was niedriger ist, bekommt eine
  // Klasse (sonst „unklar“).
  bodenMaxHoehe: 0.3,
  // Die Schwelle wird nur aus dem Boden bestimmt: Kronen, Hecken, Autos (über
  // 1 m) bleiben draußen. Zugleich: was mindestens so hoch ist, steht „auf“
  // dem Boden (siehe saumM).
  hochAb: 1.0,
  // NEU gegenüber dem Bauplan – der Saum des Höhenmodells: Das Höhenmodell
  // ist weichgezeichnet (etwa 0,5 m). Neben einem Haus steigt es darum schon
  // bis gut 0,75 m vor der Dachkante über 0,3 m an, neben einer Hecke oder
  // Krone ähnlich. Ohne Ausnahme fehlte dort jeder Rasen und jedes Pflaster
  // (im Fall „familie“ gut 11 % des Rasens). Darum zählt bis saumM neben
  // etwas Hohem (ab hochAb) nur die Farbe: Was dort grün ist, ist Rasen –
  // bis hochAb. (Ein Beet direkt an Haus oder Hecke sieht dort darum wie
  // Rasen aus – eine bekannte Grenze.)
  saumM: 1.0,
  // NEU – die Rampe: Auch über hochAb steigt das weichgezeichnete
  // Höhenmodell schon vor der Kante an (vor einer Dachkante von 5,6 m Höhe
  // bis knapp 0,5 m davor über 1 m). Die wahre Kante einer Stufe liegt dort,
  // wo das Höhenmodell die halbe Höhe erreicht. Darum zählt auch dort nur
  // die Farbe, wo es niedriger ist als rampeAnteil · der größten Höhe im
  // Umkreis von rampeM (ein Quadrat – über Eck reicht es 1,4-mal so weit;
  // weiter als die Rampe soll es nicht schauen, sonst sähe eine Hecke 1,5 m
  // neben dem Haus aus wie dessen Rampe). Eine niedrige Hecke direkt am Haus
  // sieht darum aus wie Rasen – eine bekannte Grenze.
  rampeAnteil: 0.5,
  rampeM: 0.75,
  // Ab dieser Höhe ist ein grünes Loch im Rasen eine Krone (darunter geht der
  // Rasen weiter, siehe krone).
  kroneAb: 2.0,
  // Die Grün-Schwelle je Garten (Otsu) wird auf min … max begrenzt (gegen
  // unsinnige Werte). fest: die Schwelle im Sommer, wenn das Grün keine zwei
  // klaren Gruppen bildet (ein ganz gepflasterter Hof hat eben kein Grün).
  // gruenMin (NEU): so grün muss ein Bildpunkt mindestens sein, um für den
  // Grün-Anteil zu zählen – Wintergras hat einen NDVI um 0,14, das fast
  // grünlose Gras im Februar um 0,04. Daran (und nicht an der Trennschärfe,
  // die bei beiden um 0,45 schwanken kann) erkennt Grünriss „kaum Grün“.
  // festWinter (NEU): dasselbe für Winterbilder (Wintergras NDVI 0,14,
  // Pflaster 0,01; ohne Infrarot ExG 0,20 und 0,0) – von November bis März
  // und ohne Flugdatum. Im April und Oktober gilt fest wie im Sommer (C11,
  // nach der Prüfung): Echter Rasen ist im April so grün wie im Sommer
  // (Coesfeld: NDVI 0,31), Pflaster liegt mit 0,04 bis 0,10 (das mittlere
  // Viertel) schon über festWinter – mit 0,07 wurde dort Pflaster Rasen.
  // obenMin, abstandMin (NEU, C11 nach der Prüfung): zwei Gruppen auch unter
  // trennschaerfeMin (siehe zweiGruppen) – die obere Gruppe ist im Mittel
  // mindestens so grün und mindestens abstandMin grüner als die untere.
  schwelle: Object.freeze({
    ndvi: Object.freeze({ min: 0.05, max: 0.4, fest: 0.15, festWinter: 0.07, gruenMin: 0.08, obenMin: 0.2, abstandMin: 0.15 }),
    exg: Object.freeze({ min: 0.05, max: 0.3, fest: 0.12, festWinter: 0.1, gruenMin: 0.08, obenMin: 0.2, abstandMin: 0.15 }),
  }),
  // Trennschärfe (Varianz zwischen den Gruppen / Gesamtvarianz): ab hier
  // gibt es zwei klare Gruppen (grün und nicht grün), und die Schwelle nach
  // Otsu gilt. Bauplan: 0,45. Aber schon eine einzige Gruppe (ein Garten fast
  // nur aus Rasen, Fall „loch“) ergibt bei Otsu rund 0,64 (bei einer
  // Normalverteilung 2/π) – Otsu teilte dann den Rasen in der Mitte.
  // C11: an Coesfeld/Roxel gemessen (vorher 0,75): Zwei Gruppen (Rasen und
  // Pflaster, Coesfeld im April) ergeben 0,736 bis 0,842, eine Gruppe (Roxel
  // im Februar, kein Rasen) 0,689. Mit 0,75 galt in drei Coesfelder Gärten
  // (0,736 bis 0,749) die feste Winterschwelle 0,07, obwohl Otsu 0,165 bis
  // 0,21 fand: Pflaster mit einem NDVI um 0,1 wurde Rasen.
  // NACH DER PRÜFUNG: Die Trennschärfe allein trennt „eine Gruppe“ nicht
  // sicher von „zwei Gruppen“ – sie hängt auch an der Größe der Gruppen und
  // schwankt schon mit der Helligkeit des Bilds um 0,01 bis 0,04. Gemessen:
  // eine Gruppe in den künstlichen Bildern 0,38 bis 0,74 (Fall „kahl“ mit 15 %
  // mehr Licht 0,736; die glockenförmige Gruppe im Einheitstest 0,661),
  // zwei Gruppen 0,54 bis 0,98 (unter 0,74 nur, wenn eine Gruppe ganz klein
  // ist: 1 bis 3 % Pflaster in einem Rasen; die Sommerzone im Fall
  // „kachelgrenze“ 0,741); echt zwei Gruppen ab 0,661 (Coesfeld, Flurstück
  // 835, fast nur Pflaster), eine 0,689 (Roxel). Ein Coesfelder Garten mit
  // 10 % mehr Licht fiel so von 0,730 auf 0,717 – und Pflaster wurde Rasen.
  // Darum gilt Otsu auch darunter, wenn die beiden Gruppen wie „grün und
  // nicht grün“ aussehen (zweiGruppen) – nur sonst die feste Schwelle.
  trennschaerfeMin: 0.72,
  // Zwei Gruppen unter trennschaerfeMin (NEU, C11 nach der Prüfung): Otsu
  // gilt, wenn die obere Gruppe im Mittel grün ist (schwelle.*.obenMin), sie
  // mindestens schwelle.*.abstandMin grüner ist als die untere und jede
  // Gruppe mindestens anteilMin des Bodens hat. Gemessen (Mittel der beiden
  // Gruppen): Coesfeld (April, alle 22 Flurstücke) unten 0,04 bis 0,10,
  // oben 0,24 bis 0,36, die kleinere Gruppe 15 bis 59 %; eine Gruppe – Roxel
  // (oben −0,05), „kahl“ (oben höchstens 0,05), „loch“ (Rasen in zwei
  // Hälften: Abstand höchstens 0,04), die Winterkachel von „kachelgrenze“
  // (oben höchstens 0,16) – bleibt fest; ebenso ein winziges Pflasterstück
  // in einem Rasen (1 bis 3 %; Otsu läge dort richtig, fest aber auch).
  zweiGruppen: Object.freeze({ anteilMin: 0.1 }),
  // Im Winter oder ohne Flugdatum: weniger Grün → „kaum Grün“ (dann keine
  // Wege und Plätze – Entscheidung aus der Bauplan-Prüfung).
  gruenAnteilMin: 0.1,
  // NEU (C11) – bei „kaum Grün“ zählt als Rasen nur, was IN DER SONNE auf
  // flachem Boden grün ist: nicht im Schatten, nicht unter einer Krone und
  // nicht am Rand von etwas Hohem (Saum, Rampe – siehe oben). Grund, an
  // Roxel gemessen (Winterbild vom 27.02.2026, kein Rasen zu sehen, nur
  // 1,2 % des besonnten Bodens grün): Im tiefen Winterschatten misst das
  // Farbbild in Rot fast nichts mehr (Rot 10 bis 20, Infrarot 20 bis 30) –
  // der NDVI von beschattetem Pflaster steigt so auf 0,2 bis 0,4 und lag
  // weit über der Schattenschwelle (0,6 · 0,07). Daraus wurden 41 Rasen-
  // Vorschläge mit 630 m², alle falsch (52 Punkte der Wahrheit darin, keiner
  // sicher Rasen). Ebenso machten Kronen- und Saum-Regel aus den Rändern
  // immergrüner Hecken „Rasen“ (im Winter sind nur Immergrüne grün). Wenn
  // schon in der Sonne fast nichts grün ist, ist Grünes im Schatten oder an
  // einer Hecke fast nie Rasen. Mit dieser Regel: 0 Rasen-Vorschläge in
  // Roxel. Coesfeld (April, kein „kaum Grün“) und die künstlichen Bilder
  // ändert sie nicht.
  kaumGruenNurSonne: true,
  // NEU (C11, nach der Prüfung) – Grün nach Abzug des Dunkelwerts: Ein
  // Bildpunkt zählt nur dann als „grün im Infrarot“ (Rasen, auch im
  // Schatten, und der Grün-Anteil für „kaum Grün“), wenn er auch nach Abzug
  // des Dunkelwerts des Bilds (analysebild.js, dunkelwerte: Streulicht,
  // Dunst) mehr Infrarot als Rot zurückwirft – der NDVI aus
  // (NIR − Dunkel-NIR) und (Rot − Dunkel-Rot) mindestens abzugMin – und
  // beide zusammen mindestens signalMin über dem Dunkelwert liegen (sonst
  // ist der Bildpunkt zu dunkel, um es zu beurteilen). Der Dunkelwert zählt
  // höchstens bis dunkelHoechstens: Ein Ausschnitt ohne jeden Schatten
  // hätte sonst als „Dunkelstes“ den Rasen selbst (echt: Infrarot Coesfeld
  // 54, Roxel 21; künstlich ohne Schatten bis 144 im Fall „zweiPflaster“).
  // Grund, an echten Bildern gemessen (Punkte der Wahrheit, Median und
  // 10–90 %): Nahe am Dunkelwert zeigt der NDVI nur noch das Verhältnis der
  // Dunkelwerte – in Roxel (Rot 10, Infrarot 21) hat ein Bildpunkt dort
  // einen NDVI von 0,35, „grüner“ als Rasen. Beschattetes Pflaster in Roxel:
  // NDVI 0,12 (−0,10 bis 0,34), nach Abzug −0,28 (−0,47 bis 0,07); in
  // Coesfeld 0,07 und −0,22. Rasen im Schatten in Coesfeld: NDVI 0,43, nach
  // Abzug 0,72 (0,40 bis 0,98); Rasen in der Sonne 0,31 und 0,38. Der Abzug
  // ändert sich nicht, wenn Dunst alle Kanäle um gleich viel anhebt – die
  // feste Schatten-Grenze (hell < 45) dagegen schon: Roxel mit 12 Stufen
  // Dunst ergab vorher 31 falsche Rasen-Vorschläge (506 m²), weil der
  // Schatten heller als 45 war und als Sonne zählte (der Grün-Anteil stieg
  // über 10 %, „kaum Grün“ fiel weg); mit der Regel 0. Ebenso ein Winterbild
  // mit etwas Rasen (nachgestellt: Roxel ohne „kaum Grün“): vorher 30
  // falsche Rasen-Vorschläge (461 m²), mit der Regel 3 (20 m², kein Punkt
  // der Wahrheit darin). Coesfeld und die künstlichen Bilder ändert sie (bis
  // auf Rundung) nicht. Ohne Infrarot (ExG) gilt sie nicht; den Rasen im
  // Schatten nach dem Farbbild (schattenExgMin) prüft sie nicht.
  rasenInfrarot: Object.freeze({ abzugMin: 0.05, signalMin: 10, dunkelHoechstens: 60 }),
  // Weiche Kanten zwischen Rasen und Pflaster zählen nicht zum Pflaster.
  randAbstand: 0.04,
  // Schatten über Rasen: Der NDVI bleibt positiv, wird aber kleiner (das
  // Himmelslicht hat wenig Infrarot) – Rasen, wenn das Grün mindestens so
  // viel der Schwelle erreicht. NEU: oder wenn das Farbbild dort noch grün
  // ist (ExG ab schattenExgMin, gemittelt über 3 × 3 Bildpunkte – im
  // Schatten rauscht es dreimal so stark): Im Winterschatten fällt der NDVI
  // des Rasens unter 0 (−0,03), der ExG bleibt bei 0,13 (mit 20 % weniger
  // Grün 0,085, einzelne Stellen tiefer). Pflaster, Erde, Kies, Holz und
  // Klinker liegen im Schatten alle unter 0 – darum genügt 0,02 (mit 0,04
  // fehlte im gedrehten Winterbild mit 20 % weniger Grün ein Teil des
  // beschatteten Rasens: IoU 0,79 statt mindestens 0,80).
  schattenFaktor: 0.6,
  schattenExgMin: 0.02,
  // Pool: hellblau, ohne Infrarot. hellMin (Bauplan 60) ist 45: Im Schatten
  // des Hauses (Fall „familie“) hat der Pool nur eine Helligkeit um 62, mit
  // 15 % weniger Licht um 52. Den dunklen Teich trennt schon „Blau mindestens
  // 40 über Rot“ (beim Teich nur 10).
  // NEU – dunkel (Helligkeit unter dunkelUnter, etwa im Schatten des Hauses):
  // Dort ist auch Pflaster bläulich (Blau gut 20 über Rot, NDVI um −0,15),
  // und schon ein Randbildpunkt mit 40 % Wasser erfüllte „Blau 40 über Rot,
  // NDVI bis −0,2“ – der Pool war im Fall „familie“ bei starker Unschärfe
  // einen ganzen Ring zu groß. Dunkel gilt darum Blau 60 über Rot und NDVI
  // bis −0,3 (das ist dort etwa „halb Wasser“; der beschattete Pool selbst
  // hat Blau 75–90 über Rot und NDVI um −0,6).
  pool: Object.freeze({ ndviMax: -0.2, blauUeberRot: 40, blauUeberGruen: 10, hellMin: 45, dunkelUnter: 100, blauUeberRotDunkel: 60, ndviMaxDunkel: -0.3 }),
  // NEU – dunkles Wasser (Teich): dunkel, grünlich (Grün ≥ Blau – Schatten
  // ist dagegen bläulich), ohne Infrarot. Bleibt „unklar“; ohne diese Regel
  // sähe ein Teich (NDVI −0,14) aus wie Pflaster.
  teich: Object.freeze({ hellMax: 70, ndviMax: -0.08, gruenUeberRot: 8 }),
  // Kahle Erde: kräftig gefärbt (Sättigung = (größter − kleinster Farbwert)
  // / größter), Rot ≥ Grün ≥ Blau, etwas Infrarot (ohne Infrarot: ExG ab
  // −0,05 – roter Klinker liegt darunter) → „unklar“.
  erde: Object.freeze({ saettigungMin: 0.25, ndviMin: 0.03, exgMin: -0.05 }),
  // Kies: hell, kaum gefärbt, körnig (Streuung der Helligkeit in 3 × 3
  // Bildpunkten, nur wo alle neun befestigt sind – an Kanten streut alles).
  // hellMin (Bauplan 170) ist 140: Mit 15 % weniger Licht ist Kies nur noch
  // um 155 hell; glattes Pflaster streut auch dann kaum (unter 5).
  // anteilMin: so viel der Fläche muss so aussehen.
  kies: Object.freeze({ hellMin: 140, saettigungMax: 0.12, streuungMin: 12, anteilMin: 0.5 }),
  // Kleiner lohnt die Prüfung nicht (Planschbecken sind vorübergehend).
  rasenMin: 4,
  befestigtMin: 2,
  poolMin: 4,
  // Weg: schmaler als wegMinBreite ist eine Fuge oder Kante, breiter als
  // wegMaxBreite ein Platz; und mindestens wegMinVerhaeltnis-mal so lang wie
  // breit.
  wegMinBreite: 0.6,
  wegMaxBreite: 1.8,
  wegMinVerhaeltnis: 4,
  // Löcher füllen: im Rasen bis 2 m², im Befestigten bis 1 m² (Rauschen,
  // Gully, Kübel); ein Loch, das nur wegen der Höhe „unklar“ ist und im
  // Luftbild aussieht wie die Fläche drumherum (zu farbAnteilMin), bis
  // hoehenLochMax (Auto, Zelt, Trampolin im Höhenmodell, siehe
  // hoehenLochHoehe).
  lochFuellenRasen: 2,
  // NEU – ein Loch im Rasen, das zu mindestens so viel wie kahle Erde
  // aussieht, ist ein Beet und wird nie gefüllt (ein bepflanztes Beet hat
  // Lücken mit Erde: im Fall „loch“ gut ein Drittel; Rauschen, Gully und
  // Kübel haben keine).
  beetErdeAnteil: 0.2,
  lochFuellenBefestigt: 1,
  lochFuellenPool: 2,
  hoehenLochMax: 15,
  farbAnteilMin: 0.8,
  // NEU – … und nur, wenn das Loch im Median mindestens so hoch ist (m): Ein
  // Auto (1,5 m), ein Zelt (1,4 m), ein Trampolin stehen deutlich höher als
  // ein Staudenbeet (0,3 bis 0,8 m, Bauplan 3.2). Ohne diese Grenze wurde das
  // bepflanzte Beet im Fall „loch“ (grün, 0,5 m) als „Zelt“ gefüllt und lag
  // ganz unter dem Rasen.
  hoehenLochHoehe: 0.8,
  // Krone über Rasen: ein hoher, grüner Fleck (kein Gebäude), der zu
  // hochAnteil höher als kroneAb ist, dessen Rand zu randRasen an Rasen
  // grenzt und der mindestens minBreite breit ist (eine hohe Hecke ist
  // schmaler). Bauplan: nur Löcher – hier auch Kronen am Rand des Rasens
  // (an der Grundstücksgrenze: Grenz- und Nachbarbäume), denn die Wahrheit
  // „Rasen unter der Krone“ gilt dort genauso.
  krone: Object.freeze({ hochAnteil: 0.6, randRasen: 0.7, minBreite: 1.5 }),
  // Stellplatz: mindestens so groß und breit, und mindestens grenzLaengeM
  // seines Rands liegen höchstens grenzAbstandM vor der Grundstücksgrenze.
  // grenzAbstandM (Bauplan 1 m) ist 0,5 m: Eine Einfahrt reicht bis an die
  // Grenze; ein Kiesbeet oder eine Holzterrasse 1 m davor (Fall „familie“)
  // ist kein Stellplatz. NEU: Reicht die Fläche an zwei gegenüberliegenden
  // Seiten bis an die Grenze (je mindestens querLaengeM) – quer über das
  // ganze Grundstück –, ist sie eine Terrasse: So liegt die Terrasse hinter
  // einem Reihenhaus; ein Stellplatz grenzt an die Straße (und höchstens
  // noch an eine Seite).
  // Die Breite eines Platzes ist der Durchmesser seines größten Innenkreises
  // (die Breite aus Fläche und Umfang wird bei einem zerfransten Rand zu
  // klein). „Quer“ schaut bis querAbstandM vor die Grenze (eine Terrasse
  // kann unter dem Dachüberstand des Nachbarn enden) und zählt zwei Seiten
  // als gegenüberliegend, wenn ihre Richtungen mindestens querWinkel Grad
  // auseinander liegen.
  stellplatz: Object.freeze({ minFlaeche: 10, minBreite: 2.3, grenzLaengeM: 2, grenzAbstandM: 0.5, querLaengeM: 0.5, querAbstandM: 1, querWinkel: 140 }),
  // Terrasse „am Haus“: höchstens so weit (m) von einem Gebäude.
  amHausM: 1.5,
  // NEU (C12, nach der Prüfung) – gezeichnete Beete und Befestigtes (Option
  // „bekannt“, Abschnitt 7b, beeteFuerBefestigt): Ohne Sommerbild gehören
  // die Bildpunkte eines gezeichneten Beets zu keinem befestigten Fund
  // (kahle Beet-Erde sieht dann aus wie Pflaster). Seine Kante zum Pflaster
  // wird dabei nach der Farbe nachgezogen. Grund: Im Plan liegt das Beet
  // UNTER Terrasse, Weg und Stellplatz – ein Beet, das ein Stück über das
  // Pflaster gezeichnet ist, schadet dort nicht (die Stapelfolge zeigt das
  // Pflaster), eine Lücke dagegen bliebe „noch offen“. Die Nutzerin hat also
  // keinen Grund, die Kante genau zu treffen, und am Handy liegt sie leicht
  // 0,3 bis 0,5 m daneben. Genommen wie gezeichnet, schnitt das Beet so viel
  // vom echten Pflaster ab (Prüfung von C12: ein 1 m breiter Weg, das Beet
  // 0,45 m darüber gezeichnet – kein Weg mehr); ein zu schmal gezeichnetes
  // Beet ließ Erde übrig, die an den Weg wuchs.
  // breiteM: so weit beidseits der gezeichneten Kante wird sie nachgezogen –
  // 0,6 m wie der schmalste Weg (wegMinBreite; gemessen mit 0,45 m: ein Beet
  // 0,6 m über einem 1 m breiten Weg ließ ihn 0,85 m breit, mit 0,6 m ganz –
  // Bauplan 8.10). fensterM: so weit um einen Bildpunkt herum werden Erde
  // und Pflaster zum Vergleich gesucht (ein Quadrat); mindestens: so viele
  // Bildpunkte je Vergleich; kontrastMin: so weit müssen die Farben
  // auseinanderliegen (Abstand in R, G, B, Stufen 0 bis 255), damit sie
  // etwas sagen – künstlich liegen Erde und Pflaster 62, Erde und Asphalt
  // 61, Erde und Holz 2 auseinander, echt (Coesfeld, April – Median der
  // Stichproben, Bauplan 3.2) Beet-Erde und Pflaster in der Sonne 76. Sagt
  // die Farbe nichts, gilt die gezeichnete Kante.
  beetKante: Object.freeze({ breiteM: 0.6, fensterM: 1.5, mindestens: 20, kontrastMin: 20 }),
  // Aus umriss.js: höchstens 24 Ecken, Formänderung höchstens 3 %
  // (Entscheidungen aus der Bauplan-Prüfung).
  maxEcken: UMRISS_STANDARD.maxEcken,
  maxAenderung: UMRISS_STANDARD.maxAenderung,
  // Höchstens so viele Funde JE FAMILIE (Rasen · Terrasse, Weg, Stellplatz
  // · Pool) – die größten; gerechnet wird nur so lange, bis sie da sind
  // (die Formen der Größe nach). Ein Schutz gegen Ausreißer und lange
  // Rechenzeit; die Grenze von 60 Vorschlägen je Garten setzt
  // flaechenvorschlaege.js (dort gerecht über die Familien verteilt).
  // NEU nach der Prüfung: vorher 200 für alle zusammen, nach Fläche – ein
  // in viele Teile zerfallener Rasen verdrängte dann alle Terrassen und Wege.
  maxFunde: 100,
  // Sicherheit (siehe Abschnitt 10): Bezugsweite des Grün-Abstands zur
  // Schwelle, Schatten-Anteil, ab dem sie sinkt. (Den Zuschlag für eine
  // klare Trennung gibt es, wenn die Schwelle aus zwei klaren Gruppen kam –
  // Otsu, also nicht die feste: Trennschärfe ab trennschaerfeMin oder,
  // seit der Prüfung von C11, „zwei Gruppen“ (zweiGruppen). Vorher hieß das
  // „ab 0,6“ – auch dann, wenn unter 0,75 schon die feste Schwelle galt.)
  // An echten Bildern nicht geprüft: Beide (April, Februar) sind kein
  // Sommerbild, Rasen ist dort ohnehin höchstens 0,55 sicher (offen, C12).
  sicherheit: Object.freeze({ bezug: 0.15, schattenAnteil: 0.3 }),
  // NEU (C12) – Autos im Höhenmodell (Abschnitt 5b, autosAlsBoden): Das
  // Höhenmodell stammt aus einem Sommerflug, oft zwei Jahre älter als das
  // Luftbild. Was damals auf der Einfahrt parkte, steht darin als Erhebung
  // von gut 1 m – die Einfahrt hatte dort ein Loch oder fehlte (im
  // Probegarten rund 30 m² direkt vor dem Haus, zur Hälfte im Schatten).
  // Aufgefüllt wurde bisher nur ein Loch, das ganz von Pflaster umgeben ist
  // und im Luftbild wie Pflaster aussieht (hoehenLochMax). Eine Erhebung,
  // die wie ein abgestelltes Auto aussieht, zählt darum für das Befestigte
  // als Boden – die Einfahrt geht durch sie hindurch, auch durch ein Auto,
  // das noch im Luftbild steht (so zählt es die Wahrheit von C11: Fläche F04,
  // „Auto auf dem Stellplatz“). Für Rasen gilt das nicht. Was „wie ein Auto“
  // heißt, ist gemessen an den Erhebungen in allen 23 echten Gärten
  // (Coesfeld: Garten und 22 Flurstücke des Blocks; Roxel ohne „kaum Grün“
  // nachgestellt) – die mit befestigtem Rand je von Hand angesehen (Bauplan
  // 8.11): In Coesfeld gelten 9 als Auto, 7 davon sind sichtbar Autos (4
  // stehen noch da, 3 sind weg), 2 unklar. Ein Kern ist der Teil einer Erhebung, der nur wegen der Höhe
  // unklar ist (hochAb bis unter hoeheMax); dazu sein Saum (saumM):
  //   hoeheMax       darüber gehört nichts zu einem Kern (Dach, Krone,
  //                  Schuppen) – ein Auto direkt am Haus wächst so nicht mit
  //                  dem Dachrand zusammen
  //   hoeheMedianMax so hoch höchstens im Median des Kerns: Autos 1,05 bis
  //                  1,65 m; ein Container mit grauem Dach 1,95 m, Schuppen,
  //                  Pavillons und Carport-Dächer 1,85 bis 2,45 m
  //   hochAnteilMax  höchstens so viel des Rands der Erhebung ist hoeheMax
  //                  hoch oder höher (ohne Dachüberstände, dachM): Autos 0
  //                  bis 0,08; ein Kasten zwischen Sträuchern 0,14, Flanken
  //                  von Kronen und Hecken bis 0,43, der Ring um einen
  //                  Container (künstlich, 2,4 m) 0,3. (Für die Loch-Füllung
  //                  im Befestigten galt diese Grenze kurz auch – nach der
  //                  Prüfung nicht mehr, siehe dort.)
  //   dachM          so weit vor einem Gebäude des Katasters ist Hohes sein
  //                  Dachüberstand: Es zählt am Rand wie das Gebäude
  //   oeffnenM       die zweite Prüfung: Streifen bis gut 2 · oeffnenM
  //                  fallen weg (Rand einer Garage, Zaun, schmale Hecke) –
  //                  so wurde ein Pickup mit angewachsenem Streifen (7,03 m
  //                  lang) zu einem Auto von 6,04 m × 3,18 m
  //   oeffnenAnteilMin  … und was dann als Auto gilt, ist mindestens so viel
  //                  seines Kerns: Öffnen trennt Anhängsel ab, es zerlegt
  //                  keine langen Streifen in Stücke von Autogröße (der
  //                  Pickup behielt 92 %; aus einem 16 m langen Streifen an
  //                  einer Grenze wurde sonst ein „Auto“ aus 27 % davon)
  //   flaecheMin/-Max  der Kern in m²: Autos 2,0 bis 5,1, zwei nebeneinander
  //                  oder ein Pickup 12,4 und 13,7 (der Probegarten: bis 30)
  //   breiteMin, laengeMax, fuellMin  das kleinste Rechteck um den Kern:
  //                  Autos 1,27 bis 3,75 m breit, 1,95 bis 6,04 m lang, zu
  //                  0,59 bis 0,90 gefüllt; Streifen an der Grenze 0,84 bis
  //                  1,97 m breit und bis 16,3 m lang oder zu 0,29 bis 0,50
  //                  gefüllt
  //   gruenMax       höchstens so viel des Kerns grün im Luftbild (dieselbe
  //                  Regel wie beim Rasen, mit Abzug des Dunkelwerts): Autos
  //                  0 bis 0,05; Hecken und Sträucher 0,15 bis 1
  //   erdeMax        (nach der Prüfung) höchstens so viel des besonnten
  //                  Kerns sieht aus wie kahle Erde (Klasse ERDE – im
  //                  Schatten ist nichts „Erde“): Im Winterbild sind
  //                  sommergrüne Sträucher und Hecken kahl, nicht grün –
  //                  zwischen den Zweigen scheint das Beet durch. Gemessen:
  //                  alle 13 echten Erhebungen, die als Auto gelten
  //                  (Coesfeld und Roxel), und die künstlichen Autos 0;
  //                  kahle Sträucher und Heckenstücke im Beet an der
  //                  Einfahrt (künstlich, März) 0,35 bis 0,61. Ein kahler
  //                  Strauch über Kies sieht aus wie Pflaster – bekannte
  //                  Grenze (dort war schon vor C12 alles befestigt)
  //   randBefestigtMin, randWissenMin  so viel des Rands der Erhebung (im
  //                  Grundstück, ohne Gebäude, nur Nachbarn mit einer
  //                  Klasse – Unklares wie Schatten sagt nichts) ist
  //                  befestigt: Autos 0,57 bis 1; ein Schuppen am Rasen
  //                  0,35, ein Pavillon 0,30. Und so viel des Rands braucht
  //                  eine Klasse.
  //   umfeldVonM, umfeldBisM, umfeldBefestigtMin, umfeldWissenMin  (Fund der
  //                  Abnahme-Prüfung, A0) dasselbe noch einmal im Abstand:
  //                  Von den Bildpunkten umfeldVonM bis umfeldBisM um die
  //                  Erhebung (im Grundstück, ohne Gebäude, nur mit Klasse)
  //                  sind mindestens umfeldBefestigtMin befestigt. Der Rand
  //                  allein genügt nicht: Das Höhenmodell ist
  //                  weichgezeichnet – am Fuß liegt ein Gegenstand schon
  //                  unter 0,3 m, und sein eigener Lack, sein Holz oder sein
  //                  graues Dach sieht dort aus wie Pflaster. So wurden Auto,
  //                  Anhänger, Spielhaus und kleines Gartenhaus mitten auf
  //                  dem Rasen eine „Terrasse“. Gemessen: 121 Erhebungen
  //                  frei auf dem Rasen (künstlich, Sommer und Winter) 0 bis
  //                  0,09; alle 9 echten in Coesfeld, die als Auto gelten,
  //                  0,41 bis 1, die 4 in Roxel (tiefer Schatten) 0,37 bis
  //                  0,90; 1.904 künstliche Autos, nur im Höhenmodell, in
  //                  2,5 bis 6 m breiten Einfahrten zwischen Haus oder
  //                  Garage und Beet oder Rasen (auch zwei nebeneinander,
  //                  auch im Hausschatten) 0,40 bis 1. Näher am Gegenstand
  //                  (0,3 bis 0,9 m) trennt es schlechter: auf dem Rasen bis
  //                  0,33. Ein Fünftel allein genügt aber nicht (Funde der
  //                  Endprüfung): Gartenhaus und Spielhaus an einem 1 m
  //                  breiten Weg haben 0,2 bis 0,35 und wurden „Terrasse“;
  //                  ein dunkles Auto auf einem Stellplatz von 2,5 × 5 m
  //                  zwischen Rasen hat 0 bis 0,2 und blieb ein Loch.
  //   eigenPflasterMin, umfeldPflasterMin, randEindeutigMin, randEindeutigAbM
  //                  Darum kommt es darauf an, wie der Gegenstand selbst
  //                  aussieht („eigen“: so viel des Kerns ist nach der Farbe
  //                  befestigt):
  //                  - Ab eigenPflasterMin sieht er aus wie Pflaster (Holz,
  //                    graues Dach, heller oder roter Lack – oder es ist
  //                    Pflaster, weil das Auto weg ist). Dann täuscht sein
  //                    Rand, und im Ring müssen mindestens umfeldPflasterMin
  //                    befestigt sein. Echte Autos dieser Art: 0,41 bis 1.
  //                  - Darunter (blauer oder schwarzer Lack) stammt das
  //                    Pflaster am Rand nicht von ihm selbst. Ist der Rand
  //                    zu mindestens randEindeutigMin befestigt und der Kern
  //                    mindestens randEindeutigAbM lang, steht ein Auto auf
  //                    Pflaster, und der Ring wird nicht gefragt. Gemessen
  //                    auf kleinen Stellplätzen: Rand 0,70 bis 1, Kern 3,4
  //                    bis 4,3 m lang; frei auf dem Rasen Rand höchstens
  //                    0,58. Die Länge braucht es, weil ein niedriges
  //                    Häuschen mit dunklem Dach auf einer Platte im Rasen
  //                    denselben Rand hat – es ist aber höchstens 2,8 m lang
  //                    (ohne die Länge wurde es in bis zu 6 von 6 Lagen eine
  //                    „Terrasse“). Sonst gilt umfeldBefestigtMin.
  //                  Grenze: Ein dunkles Auto auf dem Rasen, mit der langen
  //                  Seite höchstens rund 0,6 m neben einem Weg oder Platz,
  //                  kann weiter als Pflaster gelten; ein helles nur noch
  //                  selten.
  //                  Unklares (Schatten, weitere Erhebungen) zählt nicht mit.
  //                  Ist fast alles unklar (weniger als umfeldWissenMin mit
  //                  Klasse), gilt die Erhebung vorsichtig nicht als Auto –
  //                  bei den Autos oben sind es mindestens 0,08
  //   gehoelzMax     (Abnahme-Prüfung, A1) höchstens so viel des Kerns liegt
  //                  unter einer Hecke oder Krone, die schon bekannt ist
  //                  (Option „gehoelz“: Funde der Höhen-Suche und der Plan).
  //                  Gemessen (künstlich): Heckenstücke 1,4 bis 2 m breit
  //                  unter ihrer eigenen Linie 0,46 bis 1 – auch, wenn die
  //                  Linie 0,3 m neben der Mitte liegt und nur 0,8 m breit
  //                  zählt –, Autos 0,1 bis 0,6 m neben einer Hecke oder
  //                  einem Zaun 0 bis 0,06; an den echten Orten höchstens
  //                  0,11 (ein Auto am Rand einer Krone)
  //   saumM          so weit über erhöhte Bildpunkte (ab bodenMaxHoehe), die
  //                  weder grün noch schon befestigt sind, reicht der Saum –
  //                  der weichgezeichnete Rand des Höhenmodells, bei einem
  //                  Auto, das noch dasteht, auch sein Lack. Nach der
  //                  Prüfung auch nicht über kahle Erde: Ein Beet neben dem
  //                  Auto (im Sommer bepflanzt, im Höhenmodell 0,3 bis
  //                  0,8 m) wurde sonst bis 1 m weit Stellplatz
  // Ohne passende Erhebung ändert die Regel nichts. Gemessen (Bauplan 8.11):
  // die Einfahrt F04 in Coesfeld 0,75 → 0,83 (5 → 4 Stücke), im Block 36 →
  // 37 von 56 befestigten Punkten, kein neuer Punkt auf Dach, Gehölz,
  // Sonstigem oder Beet. Im Rückfall auf grobe Höhenklassen (genau „grob“:
  // unter 1 m, 1 bis 1,5 m, 1,5 bis 3 m …) sieht sie nur die Klasse 1 bis
  // 1,5 m (Mitte 1,25 m) – die nächste (Mitte 2,25 m) liegt über hoeheMax:
  // Ein Auto ab 1,5 m bleibt dort ein Loch wie vorher, ein Schuppen derselben
  // Klasse ebenso; was ab 1,5 m daneben steht, gilt als Höheres (vorsichtig –
  // nachgestellt an Coesfeld: 5 Autos, F04 0,77 → 0,83, kein Fehlgriff).
  // Bei „kaum Grün“ gilt sie nicht (dort ist nichts befestigt).
  auto: Object.freeze({ hoeheMax: 2.2, hoeheMedianMax: 1.8, hochAnteilMax: 0.1, dachM: 1.5, oeffnenM: 0.3, oeffnenAnteilMin: 0.5, flaecheMin: 2, flaecheMax: 30, breiteMin: 1.2, laengeMax: 7, fuellMin: 0.55, gruenMax: 0.15, erdeMax: 0.1, randBefestigtMin: 0.5, randWissenMin: 0.2, umfeldVonM: 0.6, umfeldBisM: 1.2, umfeldBefestigtMin: 0.2, umfeldWissenMin: 0.05, eigenPflasterMin: 0.2, umfeldPflasterMin: 0.35, randEindeutigMin: 0.8, randEindeutigAbM: 3.2, gehoelzMax: 0.3, saumM: 1.0 }),
});

// Klassen je Bildpunkt (nur innen). RANDBAND: knapp unter der Schwelle
// (zwischen Schwelle − randAbstand und Schwelle) – unklar, aber direkt neben
// Befestigtem eine Kante, die halb und halb ist (siehe kantenNachziehen).
// ERDE: sieht aus wie kahle Erde – unklar (auch ein Mischpixel aus rotem
// Klinker und Rasen sieht so aus). BLAU: bläulich wie Wasser, aber kein Pool
// – meist der Rand eines Pools (halb Wasser, halb Rasen oder Pflaster); nie
// Pflaster (siehe poolKantenNachziehen).
const AUSSEN = 0, RASEN = 1, BEFESTIGT = 2, POOL = 3, UNKLAR = 4, RANDBAND = 5, ERDE = 6, BLAU = 7;

// Die Gebäude-Typen (für den Zauberstab: dort sperren Gebäude nicht).
export const GEBAEUDE_TYPEN = Object.freeze(["haus", "gartenhaus", "gewaechshaus", "carport", "garage", "ueberdachung"]);

// Die Jahreszeit eines Flugdatums („JJJJ-MM-TT“): "sommer" (Mai bis
// September – mit Laub, wie istSommer in luftbild.js), "winter" (sonst) oder
// "unbekannt" (kein gültiges Datum). Sie steht in analysebild.js (dort
// braucht sie auch flug.einheitlich) und wird hier weitergegeben.
export { jahreszeitVon };

// Einstellungen zusammenführen: einstellungen überschreibt einzelne Werte,
// auch in den Gruppen (schwelle.ndvi, pool, …).
export function mitStandard(standard, einstellungen = {}) {
  const E = { ...standard };
  for (const [k, v] of Object.entries(einstellungen || {})) {
    if (v && typeof v === "object" && !Array.isArray(v) && standard[k] && typeof standard[k] === "object") E[k] = mitStandard(standard[k], v);
    else E[k] = v;
  }
  return E;
}

// -------------------------------------------------------------------------
// 2. Kleine Hilfen
// -------------------------------------------------------------------------
// Median einer Liste von Zahlen (NaN ohne Werte).
export function median(werte) {
  if (!werte.length) return NaN;
  const s = Float64Array.from(werte).sort();
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
const begrenze = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);

// Quadrierter Abstand (in Bildpunkten) jeder Bildpunkt-Mitte zur nächsten
// Mitte eines „Orts“ (orte[k] ungleich 0) – genau, in zwei Durchgängen
// (Verfahren von Felzenszwalb und Huttenlocher). Ohne Ort: sehr groß.
const FERN = 1e10;
export function abstandsQuadrate(orte, W, H) {
  const N = W * H, aus = new Float32Array(N);
  const L = Math.max(W, H);
  const f = new Float64Array(L), d = new Float64Array(L), z = new Float64Array(L + 1);
  const v = new Int32Array(L);
  // Spalten
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < H; y++) f[y] = orte[y * W + x] ? 0 : FERN;
    abstand1d(f, H, d, v, z);
    for (let y = 0; y < H; y++) aus[y * W + x] = d[y];
  }
  // Zeilen
  for (let y = 0; y < H; y++) {
    const o = y * W;
    for (let x = 0; x < W; x++) f[x] = aus[o + x];
    abstand1d(f, W, d, v, z);
    for (let x = 0; x < W; x++) aus[o + x] = d[x];
  }
  return aus;
}
// Untere Hülle der Parabeln (eindimensional).
function abstand1d(f, n, d, v, z) {
  let k = 0;
  v[0] = 0;
  z[0] = -Infinity;
  z[1] = Infinity;
  for (let q = 1; q < n; q++) {
    let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) {
      k--;
      s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    d[q] = (q - v[k]) * (q - v[k]) + f[v[k]];
  }
}

// Zusammenhängende Gebiete einer Maske (4 Nachbarn).
// Rückgabe: { nummer: Int32Array (−1 = keins), zahl, groesse: Int32Array,
//             kasten: Int32Array (x0, y0, x1, y1 je Gebiet, x1/y1 einschl.),
//             amRand: Uint8Array (1, wenn es den Rand des Rasters berührt) }
export function gebiete(maske, W, H) {
  const N = W * H;
  const nummer = new Int32Array(N).fill(-1);
  const stapel = new Int32Array(Math.max(1, N));
  const groesse = [], kasten = [], amRand = [];
  let zahl = 0;
  for (let k = 0; k < N; k++) {
    if (!maske[k] || nummer[k] >= 0) continue;
    const nr = zahl++;
    let oben = 0, n = 0, x0 = W, y0 = H, x1 = -1, y1 = -1, rand = 0;
    stapel[oben++] = k;
    nummer[k] = nr;
    while (oben > 0) {
      const p = stapel[--oben];
      n++;
      const x = p % W, y = (p - x) / W;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) rand = 1;
      if (x > 0 && maske[p - 1] && nummer[p - 1] < 0) { nummer[p - 1] = nr; stapel[oben++] = p - 1; }
      if (x + 1 < W && maske[p + 1] && nummer[p + 1] < 0) { nummer[p + 1] = nr; stapel[oben++] = p + 1; }
      if (y > 0 && maske[p - W] && nummer[p - W] < 0) { nummer[p - W] = nr; stapel[oben++] = p - W; }
      if (y + 1 < H && maske[p + W] && nummer[p + W] < 0) { nummer[p + W] = nr; stapel[oben++] = p + W; }
    }
    groesse.push(n);
    kasten.push(x0, y0, x1, y1);
    amRand.push(rand);
  }
  return { nummer, zahl, groesse: Int32Array.from(groesse), kasten: Int32Array.from(kasten), amRand: Uint8Array.from(amRand) };
}

// Die Bildpunkte jedes Gebiets als Liste (eine flache Liste, je Gebiet ein
// Abschnitt) – für Statistiken über die Bildpunkte eines Gebiets.
// Rückgabe: { start: Int32Array (zahl + 1), punkte: Int32Array }
export function punkteJeGebiet(g) {
  const start = new Int32Array(g.zahl + 1);
  for (let k = 0; k < g.nummer.length; k++) if (g.nummer[k] >= 0) start[g.nummer[k] + 1]++;
  for (let i = 0; i < g.zahl; i++) start[i + 1] += start[i];
  const pos = start.slice(0, g.zahl);
  const punkte = new Int32Array(start[g.zahl]);
  for (let k = 0; k < g.nummer.length; k++) if (g.nummer[k] >= 0) punkte[pos[g.nummer[k]]++] = k;
  return { start, punkte };
}

// Ein rechteckiger Ausschnitt eines Rasters (Spalten x0 … x1, Zeilen y0 … y1,
// einschließlich, am Rand beschnitten) – derselbe Aufbau wie das Raster,
// die Werte kopiert (wie fenster in analysebild.js, nur rechteckig). Nach der
// Schwelle (die den Rand von 15 m braucht) rechnet erkenneFlaechen nur noch
// im Grundstück und knapp darum: Das spart etwa zwei Drittel der Zeit.
export function ausschnitt(R, x0, y0, x1, y1) {
  x0 = Math.max(0, x0); y0 = Math.max(0, y0);
  x1 = Math.min(R.breite - 1, x1); y1 = Math.min(R.hoehe - 1, y1);
  const w = x1 - x0 + 1, h = y1 - y0 + 1, bp = R.bildpunkt;
  const kopie = (quelle) => {
    if (!quelle) return null;
    const ziel = new quelle.constructor(w * h);
    for (let y = 0; y < h; y++) ziel.set(quelle.subarray((y0 + y) * R.breite + x0, (y0 + y) * R.breite + x1 + 1), y * w);
    return ziel;
  };
  const west = R.west + x0 * bp, nord = R.nord - y0 * bp;
  return {
    breite: w, hoehe: h, bildpunkt: bp, west, nord,
    r: kopie(R.r), g: kopie(R.g), b: kopie(R.b), nir: kopie(R.nir), gruen: kopie(R.gruen), gruenQuelle: R.gruenQuelle,
    hell: kopie(R.hell), schatten: kopie(R.schatten), ueberBoden: kopie(R.ueberBoden), imGrund: kopie(R.imGrund),
    gebaeude: kopie(R.gebaeude), gueltig: kopie(R.gueltig), mitInfrarot: R.mitInfrarot, mitHoehen: R.mitHoehen,
    dunkel: R.dunkel, // die Dunkelwerte des ganzen Bilds (analysebild.js)
    zuUtm: ([x, y]) => [west + x * bp, nord - y * bp],
    zuPixel: ([o, n]) => [(o - west) / bp, (nord - n) / bp],
    versatz: [x0, y0],
  };
}

// Das umschließende Rechteck der Bildpunkte im Grundstück (oder null).
function kastenDesGrundstuecks(R) {
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  for (let j = 0; j < R.hoehe; j++) {
    const o = j * R.breite;
    for (let i = 0; i < R.breite; i++) {
      if (!R.imGrund[o + i]) continue;
      if (i < x0) x0 = i;
      if (i > x1) x1 = i;
      if (j < y0) y0 = j;
      if (j > y1) y1 = j;
    }
  }
  return x1 < 0 ? null : [x0, y0, x1, y1];
}

// Ringe aus einer Liste: Ringe in UTM, Objekte mit „ring25832“ oder
// Flächen des Plans (Länge und Breite) – dieselbe Hilfe wie in
// analysebild.js (utmRingeAus).
const ringeAus = utmRingeAus;

// -------------------------------------------------------------------------
// 3. Die Schwelle je Garten
// -------------------------------------------------------------------------
// schwelleNachOtsu(werte, maske, { von, bis, faecher }) →
//   { schwelle, trennschaerfe, n, gruppen: { unten, oben, anteilOben } }
//   (gruppen NEU nach der Prüfung von C11: das Mittel der Werte unter und
//   über der Schwelle und der Anteil der oberen Gruppe – für zweiGruppen)
// Verfahren von Otsu: die Schwelle, die die Werte (nur wo maske gesetzt ist)
// so in zwei Gruppen teilt, dass die Varianz ZWISCHEN den Gruppen am
// größten ist. trennschaerfe = diese Varianz / Gesamtvarianz (0 … 1): nahe 1
// heißt zwei klar getrennte Gruppen. Gerechnet über ein Histogramm von
// „von“ bis „bis“ (Werte außerhalb zählen zum ersten bzw. letzten Fach).
// Liegt zwischen zwei Gruppen eine leere Lücke im Histogramm, ist die
// Varianz zwischen den Gruppen über die ganze Lücke gleich: Dann gilt die
// MITTE der Lücke (NEU nach der Prüfung – vorher das erste Fach, also der
// obere Rand der unteren Gruppe: Die Hälfte des Pflasters galt dann nicht
// mehr als befestigt).
export function schwelleNachOtsu(werte, maske, { von = -0.3, bis = 0.8, faecher = 220 } = {}) {
  const hist = new Float64Array(faecher);
  const breite = (bis - von) / faecher;
  let n = 0;
  for (let k = 0; k < werte.length; k++) {
    if (!maske[k]) continue;
    const v = werte[k];
    if (!Number.isFinite(v)) continue;
    hist[begrenze(Math.floor((v - von) / breite), 0, faecher - 1)]++;
    n++;
  }
  if (n < 2) return { schwelle: NaN, trennschaerfe: 0, n };
  let summe = 0, summe2 = 0;
  for (let i = 0; i < faecher; i++) { summe += i * hist[i]; summe2 += i * i * hist[i]; }
  const mittel = summe / n, gesamt = summe2 / n - mittel * mittel;
  // Je Fach i: die Varianz zwischen den Gruppen „bis Fach i“ und „danach“.
  const zwischenJe = new Float64Array(faecher).fill(-1);
  let wB = 0, sB = 0, best = -1;
  for (let i = 0; i < faecher; i++) {
    wB += hist[i];
    if (!wB) continue;
    const wF = n - wB;
    if (!wF) break;
    sB += i * hist[i];
    const mB = sB / wB, mF = (summe - sB) / wF;
    const zwischen = wB * wF * (mB - mF) * (mB - mF);
    zwischenJe[i] = zwischen;
    if (zwischen > best) best = zwischen;
  }
  // Die Fächer mit (bis auf Rundungsreste) der größten Varianz: das erste
  // und das letzte – die Schwelle liegt in der Mitte dazwischen.
  let erstes = -1, letztes = -1;
  for (let i = 0; i < faecher; i++) {
    if (zwischenJe[i] >= best * (1 - 1e-9) && best > 0) {
      if (erstes < 0) erstes = i;
      letztes = i;
    }
  }
  if (erstes < 0) erstes = letztes = 0;
  const trennschaerfe = gesamt > 0 ? best / (n * n) / gesamt : 0;
  // Die beiden Gruppen (unter und über der Schwelle): ihr Mittel (in den
  // Einheiten der Werte) und der Anteil der oberen Gruppe.
  let wU = 0, sU = 0;
  for (let i = 0; i <= erstes; i++) { wU += hist[i]; sU += i * hist[i]; }
  const mitte = (fach) => von + (fach + 0.5) * breite;
  const gruppen = { unten: wU ? mitte(sU / wU) : NaN, oben: n - wU ? mitte((summe - sU) / (n - wU)) : NaN, anteilOben: (n - wU) / n };
  return { schwelle: von + ((erstes + letztes) / 2 + 1) * breite, trennschaerfe, n, gruppen };
}

// wieGruenUndNichtGruen(otsu, SW, E) → true, wenn die beiden Gruppen, die
// Otsu gefunden hat, wie „grün und nicht grün“ aussehen: die obere im
// Mittel mindestens SW.obenMin, mindestens SW.abstandMin grüner als die
// untere, und jede mit mindestens zweiGruppen.anteilMin des Bodens (siehe
// STANDARD.zweiGruppen).
export function wieGruenUndNichtGruen(otsu, SW, E = STANDARD) {
  const g = otsu && otsu.gruppen;
  if (!g || !Number.isFinite(g.unten) || !Number.isFinite(g.oben)) return false;
  const kleiner = Math.min(g.anteilOben, 1 - g.anteilOben);
  return g.oben >= SW.obenMin && g.oben - g.unten >= SW.abstandMin && kleiner >= E.zweiGruppen.anteilMin;
}

// Der Monat (1 … 12) eines Flugdatums „JJJJ-MM-TT“ – oder NaN.
function monatVon(datum) {
  const m = typeof datum === "string" && /^\d{4}-(\d{2})-\d{2}$/.exec(datum);
  return m ? Number(m[1]) : NaN;
}

// Zonen: Stammt das Luftbild aus zwei Flügen (an einer Kachelgrenze: im
// Westen ein Winterflug, im Osten ein Sommerflug), mischte EINE Schwelle die
// Jahreszeiten – der Winterrasen (NDVI 0,14) läge dann unter der Schwelle des
// Sommerrasens (0,37) und sähe aus wie Pflaster. NEU gegenüber dem Bauplan
// (dort nur: Rasen einzeln prüfen): Dann gilt je Luftbild-Kachel eine eigene
// Schwelle, mit der Jahreszeit ihres Flugdatums.
// flug: wie ladeAnalysebild es liefert ({ kacheln: [{ kachel, datum }] }).
// Verschiedene Flüge sind es, sobald zwei bekannte Daten im AUSSCHNITT
// verschieden sind – auch wenn nur der Rand in der anderen Kachel liegt:
// Die Schwelle kommt aus dem ganzen Ausschnitt. (Das hängt nicht an
// flug.einheitlich – das sagt seit der Prüfung nur noch, ob das GRUNDSTÜCK
// über Flüge verschiedener Jahreszeit reicht.) Rückgabe: { zone: Uint8Array
// (je Bildpunkt die Nummer der Zone), liste: [{ kachel, jahreszeit, datum }] }
// – ohne verschiedene Flüge genau eine Zone. (datum: das Flugdatum der Zone,
// „JJJJ-MM-TT“ oder null – für den Rückfall im April und Oktober.)
function zonenFuer(R, flug, jahreszeit) {
  const W = R.breite, H = R.hoehe;
  const zone = new Uint8Array(W * H);
  const kacheln = flug && Array.isArray(flug.kacheln) ? flug.kacheln.filter((k) => k && typeof k.kachel === "string") : [];
  const daten = new Set(kacheln.map((k) => k.datum).filter(Boolean));
  if (!flug || daten.size <= 1 || kacheln.length <= 1 || kacheln.length > 250) {
    const datum = flug && typeof flug.datum === "string" ? flug.datum : daten.size === 1 ? [...daten][0] : null;
    return { zone, liste: [{ kachel: null, jahreszeit, datum }] };
  }
  const liste = kacheln.map((k) => ({ kachel: k.kachel, jahreszeit: k.datum ? jahreszeitVon(k.datum) : jahreszeit, datum: k.datum || (flug && flug.datum) || null }));
  const nummer = new Map(liste.map((z, i) => [z.kachel, i]));
  const kx = new Int32Array(W), ky = new Int32Array(H);
  for (let i = 0; i < W; i++) kx[i] = Math.floor(R.zuUtm([i + 0.5, 0])[0] / 1000);
  for (let j = 0; j < H; j++) ky[j] = Math.floor(R.zuUtm([0, j + 0.5])[1] / 1000);
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const n = nummer.get(`${kx[i]}_${ky[j]}`);
      zone[j * W + i] = n === undefined ? 0 : n;
    }
  }
  return { zone, liste };
}

// -------------------------------------------------------------------------
// 4. Klasse je Bildpunkt
// -------------------------------------------------------------------------
// farbKlasse: was die Farbe allein sagt (Pool, Rasen, Befestigt, unklar) –
// ohne die Höhe. Die Reihenfolge der Regeln ist wichtig:
//   Pool → (mit Infrarot: Teich) → Schatten → Rasen → (ohne Infrarot: Teich)
//   → kahle Erde → Befestigt → sonst unklar.
// (Ohne Infrarot sähe beschatteter Rasen – dunkel und grünlich – aus wie
// ein Teich; darum steht der Teich dort hinter dem Rasen.)
// kaum: ob hier „kaum Grün“ gilt (dann ist Schatten nie Rasen, siehe
// STANDARD.kaumGruenNurSonne).
function farbKlasseVon(R, k, T, E, exgGlatt, kaum = false, dunkelwert = null) {
  const r = R.r[k], g = R.g[k], b = R.b[k], gr = R.gruen[k], hell = R.hell[k];
  const mitIR = R.mitInfrarot;
  // Grün im Infrarot zählt nur, wenn es auch nach Abzug des Dunkelwerts
  // bleibt (STANDARD.rasenInfrarot; ohne Infrarot ist dunkelwert null) –
  // gefragt wird das unten nur dort, wo es etwas entscheidet.
  const P = E.pool, Te = E.teich, Er = E.erde;
  const blau = b >= r + P.blauUeberRot && hell >= P.hellMin;
  // Im Schatten ist auch Pflaster bläulich (Blau gut 20 über Rot, NDVI um
  // −0,15) – dort verlangt der Pool mehr (siehe STANDARD.pool).
  const dunkel = hell < P.dunkelUnter;
  const poolBlau = b >= r + (dunkel ? P.blauUeberRotDunkel : P.blauUeberRot) && hell >= P.hellMin;
  if (poolBlau && (mitIR ? gr <= (dunkel ? P.ndviMaxDunkel : P.ndviMax) : b >= g + P.blauUeberGruen)) return POOL;
  const teich = hell < Te.hellMax && g >= b && (mitIR ? gr <= Te.ndviMax : g >= r + Te.gruenUeberRot);
  if (mitIR && teich) return UNKLAR;
  if (R.schatten[k]) {
    // Bei „kaum Grün“ ist Schatten nie Rasen (C11, Roxel: der NDVI täuscht
    // im tiefen Winterschatten – siehe STANDARD.kaumGruenNurSonne).
    if (kaum && E.kaumGruenNurSonne) return UNKLAR;
    // Wasser (ohne Infrarot) ist nie Rasen – auch nicht im Schatten.
    const wasser = mitIR && gr <= Te.ndviMax;
    return (gr >= E.schattenFaktor * T && gruenNachAbzug(R, k, dunkelwert, E)) || (!wasser && exgGlatt[k] >= E.schattenExgMin) ? RASEN : UNKLAR;
  }
  // Grün im NDVI, aber nach Abzug des Dunkelwerts nicht: zu dunkel, um es
  // zu beurteilen – weder Rasen noch Pflaster.
  if (gr >= T) return gruenNachAbzug(R, k, dunkelwert, E) ? RASEN : UNKLAR;
  if (!mitIR && teich) return UNKLAR;
  const max = r > g ? (r > b ? r : b) : g > b ? g : b;
  const min = r < g ? (r < b ? r : b) : g < b ? g : b;
  const satt = max > 0 ? (max - min) / max : 0;
  if (satt >= Er.saettigungMin && r >= g && g >= b && gr >= (mitIR ? Er.ndviMin : Er.exgMin)) return ERDE;
  // Bläulich wie Wasser (Blau mindestens 40 über Rot) ist nie Pflaster:
  // Pflaster, Asphalt und Kies liegen selbst im Schatten höchstens um 25
  // darüber. So wird der Rand eines Pools (halb Wasser, halb Rasen) bei
  // starker Unschärfe kein Ring aus „Pflaster“ um den Pool.
  if (blau) return BLAU;
  if (gr < T - E.randAbstand) return BEFESTIGT;
  return RANDBAND;
}

// dunkelFuer(raster, E) → { r, nir } die Dunkelwerte von Rot und Infrarot
// für die Regel „Grün nach Abzug des Dunkelwerts“ (STANDARD.rasenInfrarot),
// jeder höchstens dunkelHoechstens – oder null ohne Infrarot (dann gilt die
// Regel nicht). Fehlt der Dunkelwert (ein Raster von Hand gebaut), zählt er
// als 0.
export function dunkelFuer(R, E = STANDARD) {
  if (!R.mitInfrarot || !R.nir) return null;
  const max = E.rasenInfrarot.dunkelHoechstens;
  const wert = (v) => (Number.isFinite(v) ? Math.min(v, max) : 0);
  return { r: wert(R.dunkel && R.dunkel.r), nir: wert(R.dunkel && R.dunkel.nir) };
}

// gruenNachAbzug(raster, k, dunkel, E) → true, wenn der Bildpunkt k auch nach
// Abzug der Dunkelwerte mehr Infrarot als Rot zurückwirft (NDVI daraus
// mindestens abzugMin) und hell genug ist, um es zu beurteilen (Infrarot
// und Rot zusammen mindestens signalMin über dem Dunkelwert). Ohne
// Infrarot (dunkel null): immer true.
export function gruenNachAbzug(R, k, dunkel, E = STANDARD) {
  if (!dunkel) return true;
  const rot = Math.max(0, R.r[k] - dunkel.r), nir = Math.max(0, R.nir[k] - dunkel.nir);
  const summe = rot + nir;
  // (Genau am Dunkelwert ist das Verhältnis 0 – dann entscheidet signalMin.)
  return summe >= E.rasenInfrarot.signalMin && (summe > 0 ? (nir - rot) / summe : 0) >= E.rasenInfrarot.abzugMin;
}

// klassen(R, schwelleBei, E, kaumBei) → { klasse, farbe, saum }
//   schwelleBei, kaumBei: je Bildpunkt die Grün-Schwelle und ob dort „kaum
//   Grün“ gilt (sie hängen an der Luftbild-Kachel, siehe zonenFuer)
//   farbe   je Bildpunkt im Grundstück die Klasse nach der Farbe allein
//   klasse  dieselbe – aber nur, wo der Boden flach ist (niedriger als
//           bodenMaxHoehe oder im Saum neben etwas Hohem, siehe STANDARD);
//           sonst unklar. Bei „kaum Grün“ wird Befestigtes unklar, und
//           Rasen gibt es dort nur auf dem flachen Boden selbst – nicht im
//           Saum oder auf der Rampe (STANDARD.kaumGruenNurSonne).
//   saum    1, wo der Saum die Höhe aufgehoben hat
// Außerhalb des Grundstücks: AUSSEN.
function klassen(R, schwelleBei, E, kaumBei) {
  const W = R.breite, H = R.hoehe, N = W * H;
  const hoch = new Uint8Array(N);
  for (let k = 0; k < N; k++) if (R.ueberBoden[k] >= E.hochAb) hoch[k] = 1;
  const nah = abstandsQuadrate(hoch, W, H);
  const saumBp = E.saumM / R.bildpunkt;
  const saum2 = saumBp * saumBp;
  const groesste = maxImUmkreis(R.ueberBoden, W, H, Math.round(E.rampeM / R.bildpunkt));
  const exgGlatt = exgGemittelt(R);
  const dunkel = dunkelFuer(R, E);
  const farbe = new Uint8Array(N), klasse = new Uint8Array(N), saum = new Uint8Array(N);
  for (let k = 0; k < N; k++) {
    if (!R.imGrund[k]) { farbe[k] = klasse[k] = AUSSEN; continue; }
    const fk = farbKlasseVon(R, k, schwelleBei[k], E, exgGlatt, kaumBei[k] === 1, dunkel);
    farbe[k] = fk;
    const h = R.ueberBoden[k];
    let flach = false;
    // (NaN < x und NaN >= x sind falsch: eine unbekannte Höhe bleibt unklar.)
    if (R.gueltig[k] && !R.gebaeude[k]) {
      if (h < E.bodenMaxHoehe) flach = true;
      // Bei „kaum Grün“ ist Grünes am Rand von etwas Hohem kein Rasen: Im
      // Winter sind nur Immergrüne grün – dort steht eine Hecke (C11, Roxel).
      else if (E.kaumGruenNurSonne && kaumBei[k] && fk === RASEN) flach = false;
      else if (h < E.hochAb && nah[k] <= saum2) flach = true; // Saum
      else if (h >= E.hochAb && h < E.rampeAnteil * groesste[k]) flach = true; // Rampe
      if (flach && !(h < E.bodenMaxHoehe)) saum[k] = 1;
    }
    klasse[k] = flach ? (fk === BEFESTIGT && kaumBei[k] ? UNKLAR : fk) : UNKLAR;
  }
  return { klasse, farbe, saum };
}

// ExG = (2 G − R − B) / (R + G + B) aus dem Farbbild, gemittelt über 3 × 3
// Bildpunkte (am Rand über die vorhandenen) – für den Rasen im Schatten.
function exgGemittelt(R) {
  const W = R.breite, H = R.hoehe, N = W * H;
  const exg = new Float32Array(N);
  for (let k = 0; k < N; k++) {
    const s = R.r[k] + R.g[k] + R.b[k];
    exg[k] = s > 0 ? (2 * R.g[k] - R.r[k] - R.b[k]) / s : 0;
  }
  const aus = new Float32Array(N);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let summe = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= H) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= W) continue;
          summe += exg[yy * W + xx];
          n++;
        }
      }
      aus[y * W + x] = summe / n;
    }
  }
  return aus;
}

// Die größte Höhe in einem Quadrat von (2 r + 1) × (2 r + 1) Bildpunkten um
// jeden Bildpunkt (unbekannte Höhen zählen nicht). Schnell, in zwei
// Durchgängen (erst Zeilen, dann Spalten), je Durchgang mit Blöcken der
// Länge 2 r + 1 (Verfahren von van Herk, Gil und Werman) – ohne Hilfsfunktion
// je Bildpunkt (die kostete zwei Drittel der Zeit).
export function maxImUmkreis(werte, W, H, r) {
  const N = W * H, zw = new Float32Array(N), aus = new Float32Array(N);
  const L = 2 * r + 1;
  const platz = Math.ceil((Math.max(W, H) + 2 * r) / L) * L;
  const a = new Float32Array(platz), g = new Float32Array(platz), h = new Float32Array(platz);
  // Ein Durchgang über eine Folge der Länge „laenge“ (Werte ab „start“ im
  // Abstand „schritt“), Ergebnis an dieselben Stellen von „ziel“.
  const lauf = (quelle, ziel, start, schritt, laenge) => {
    const ende = Math.ceil((laenge + 2 * r) / L) * L;
    for (let i = 0; i < ende; i++) {
      const j = i - r;
      let v = -Infinity;
      if (j >= 0 && j < laenge) {
        v = quelle[start + j * schritt];
        if (v !== v) v = -Infinity; // NaN → −∞
      }
      a[i] = v;
    }
    // g: laufendes Maximum von links je Block, h: von rechts je Block
    for (let i = 0, im = 0; i < ende; i++, im = im + 1 === L ? 0 : im + 1) g[i] = im === 0 ? a[i] : g[i - 1] > a[i] ? g[i - 1] : a[i];
    for (let i = ende - 1, im = (ende - 1) % L; i >= 0; i--, im = im === 0 ? L - 1 : im - 1) h[i] = im === L - 1 || i === ende - 1 ? a[i] : h[i + 1] > a[i] ? h[i + 1] : a[i];
    for (let j = 0; j < laenge; j++) {
      const u = h[j], w = g[j + 2 * r];
      ziel[start + j * schritt] = u > w ? u : w;
    }
  };
  for (let y = 0; y < H; y++) lauf(werte, zw, y * W, 1, W);
  for (let x = 0; x < W; x++) lauf(zw, aus, x, W, H);
  return aus;
}

// -------------------------------------------------------------------------
// 5. Kronen über dem Rasen
// -------------------------------------------------------------------------
// Eine Krone verdeckt den Rasen – darunter geht er weiter (so zählt es auch
// die Wahrheit der Tests und der Plan: Bäume liegen oben). Ein Fleck aus
// hohen (ab hochAb), grünen Bildpunkten, die kein Gebäude sind, wird Rasen,
// wenn er zu krone.hochAnteil höher als kroneAb ist, sein Rand (im
// Grundstück) zu krone.randRasen an Rasen grenzt und er mindestens
// krone.minBreite breit ist. Das Dach eines Gartenhauses (nicht grün) und
// eine Hecke (niedriger als 2 m, schmal) bleiben, was sie sind.
// Bei „kaum Grün“ gibt es keine Kronen über Rasen (STANDARD.kaumGruenNurSonne:
// im Winter ist dort kein Rasen zu sehen, und „grün“ sind nur Immergrüne).
// Rückgabe: Uint8Array – 1, wo jetzt Rasen unter einer Krone ist.
function kronenUeberRasen(R, klasse, schwelleBei, E, kaumBei = null) {
  const W = R.breite, H = R.hoehe, N = W * H, bp = R.bildpunkt;
  const kandidat = new Uint8Array(N);
  for (let k = 0; k < N; k++) {
    if (E.kaumGruenNurSonne && kaumBei && kaumBei[k]) continue;
    if (R.imGrund[k] && R.gueltig[k] && !R.gebaeude[k] && klasse[k] !== RASEN && R.ueberBoden[k] >= E.hochAb && R.gruen[k] >= schwelleBei[k] - E.randAbstand) kandidat[k] = 1;
  }
  const g = gebiete(kandidat, W, H);
  const unterBaum = new Uint8Array(N);
  if (!g.zahl) return unterBaum;
  const { start, punkte } = punkteJeGebiet(g);
  for (let nr = 0; nr < g.zahl; nr++) {
    const a = start[nr], e = start[nr + 1];
    if (e - a < 4) continue;
    let hochZahl = 0, randAlle = 0, randRasen = 0;
    for (let t = a; t < e; t++) {
      const p = punkte[t];
      if (R.ueberBoden[p] >= E.kroneAb) hochZahl++;
      const x = p % W;
      const nachbarn = [x > 0 ? p - 1 : -1, x + 1 < W ? p + 1 : -1, p - W, p + W];
      for (const q of nachbarn) {
        if (q < 0 || q >= N || g.nummer[q] === nr || !R.imGrund[q]) continue;
        randAlle++;
        if (klasse[q] === RASEN) randRasen++;
      }
    }
    if (hochZahl < E.krone.hochAnteil * (e - a)) continue;
    if (!randAlle || randRasen < E.krone.randRasen * randAlle) continue;
    // Breite: das kleinste Rechteck um die Bildpunkt-Mitten (Meter).
    const mitten = [];
    for (let t = a; t < e; t++) { const p = punkte[t], x = p % W; mitten.push([x + 0.5, (p - x) / W + 0.5]); }
    const rechteck = kleinstesRechteck(mitten);
    if ((rechteck.breite + 1) * bp < E.krone.minBreite) continue;
    for (let t = a; t < e; t++) unterBaum[punkte[t]] = 1;
  }
  return unterBaum;
}

// -------------------------------------------------------------------------
// 5b. Autos im Höhenmodell (C12)
// -------------------------------------------------------------------------
// Das Höhenmodell ist älter als das Luftbild: Ein Auto, das beim Höhenflug
// auf der Einfahrt stand, ist darin eine Erhebung von gut 1 m – und die
// Einfahrt dort „unklar“ (zu hoch). Sieht eine Erhebung aus wie ein
// abgestelltes Auto, zählt sie für das Befestigte als Boden: Ihre
// Bildpunkte werden befestigt (außer Grünem und Pool-artigem), samt ihrem
// weichgezeichneten Rand – auch im Schatten. Für Rasen gilt das nicht. Die
// Werte und ihr Grund stehen in STANDARD.auto. Der Reihe nach:
//   1. Kandidaten: im Grundstück, kein Gebäude, nicht „kaum Grün“, nur
//      wegen der Höhe unklar (nicht Saum oder Rampe), hochAb bis unter
//      auto.hoeheMax hoch. Jedes zusammenhängende Gebiet ist ein Kern.
//   2. Je Kern sein Saum: erhöhte Bildpunkte (ab bodenMaxHoehe, unter
//      hoeheMax), die weder grün noch schon befestigt sind, bis auto.saumM
//      weit (Schritt für Schritt über Nachbarn; jeder Bildpunkt gehört zum
//      Kern, der ihn zuerst erreicht). Kern und Saum sind die Erhebung – bei
//      einem Auto, das noch dasteht, auch sein Lack am weichen Rand des
//      Höhenmodells. Befestigtes hält den Saum auf: Dort ist der Boden
//      schon zu sehen (so liegt der Rand, an dem geprüft wird, auf dem
//      Pflaster um das Auto – nicht einen Meter weiter im Rasen).
//   3. Prüfen (pruefeKerne): Höhe, Größe und Form am Kern; Grün am Kern;
//      bekanntes Gehölz darüber; der Rand um die ganze Erhebung (dort liegt
//      der Boden, auf dem sie steht) und, etwas weiter weg, ihr Umfeld.
//      Ein Kern, der nicht wie ein Auto aussieht, bekommt eine zweite
//      Prüfung „geöffnet“ (auto.oeffnenM): Schmale Streifen fallen weg –
//      etwa der Rand einer Garage, an der das Auto stand, ein Zaun oder eine
//      schmale Hecke daneben –, und jeder Teil, der dann übrig bleibt, wird
//      für sich geprüft (mit eigenem Saum) – als Auto gilt er nur, wenn er
//      mindestens auto.oeffnenAnteilMin seines Kerns ist. Gleich alles zu öffnen, ginge
//      nicht: Echte Autos sind im Höhenmodell oft unregelmäßig und kaum
//      breiter als 1,2 m – geöffnet blieb von ihnen zu wenig.
//   4. Die Erhebung eines Autos wird befestigt (Pool-artiges nicht) – auch
//      Schatten darin: Er wird sonst nie befestigt, aber hier steht fest,
//      dass ein Auto dort stand, und Grünes bleibt ohnehin draußen.
// Rückgabe: { umgestellt: Uint8Array (1, wo jetzt befestigt), liste: je
// geprüftem Kern (ab flaecheMin) { kern (m²), flaeche (m², mit Saum), median, breite,
// laenge, fuell, gruen, randBefestigt, randHoch, mitte: [ost, nord],
// geoeffnet, auto, grund } } – grund: der erste Test, an dem er scheiterte
// ("hoehe", "flaeche", "form", "gruen", "erde", "gehoelz", "rand", "umfeld")
// oder null. (roh wird verändert.)
// gehoelz: die Option „gehoelz“, gelesen von pruefeGehoelz (oder null).
function autosAlsBoden(R, roh, farbe, saum, kaumBei, E, gehoelz = null) {
  const A = E.auto;
  const W = R.breite, H = R.hoehe, N = W * H, bp = R.bildpunkt;
  const h = R.ueberBoden;
  const umgestellt = new Uint8Array(N), liste = [];
  if (!A) return { umgestellt, liste };
  // Darf ein Bildpunkt zu einer Erhebung gehören? (NaN-Höhen fallen bei den
  // Vergleichen heraus.)
  const erlaubt = (k) => R.imGrund[k] && R.gueltig[k] && !R.gebaeude[k] && !kaumBei[k] && h[k] < A.hoeheMax;
  // 1. Kandidaten
  const kandidat = new Uint8Array(N);
  let zahl = 0;
  for (let k = 0; k < N; k++) {
    if (erlaubt(k) && h[k] >= E.hochAb && !saum[k] && roh[k] === UNKLAR) { kandidat[k] = 1; zahl++; }
  }
  if (!zahl) return { umgestellt, liste };
  const gehoelzM = gehoelzMaske(R, gehoelz);
  const schritte = Math.round(A.saumM / bp), minZahl = Math.ceil(A.flaecheMin / (bp * bp));
  const autoBildpunkt = new Uint8Array(N); // 1 = Erhebung eines Autos
  // Dach: Hohes (ab hoeheMax) bis dachM vor einem Gebäude des Katasters ist
  // dessen Dachüberstand – es zählt am Rand einer Erhebung wie das Gebäude
  // (sonst sähe ein Auto direkt vor dem Haus aus wie die Flanke von etwas
  // Höherem). Die Abstände zum Haus erst, wenn sie gebraucht werden.
  let zumHaus = null;
  const dachBp = A.dachM / bp + 0.5;
  const wieGebaeude = (q) => R.gebaeude[q] || (h[q] >= A.hoeheMax && (zumHaus || (zumHaus = abstandsQuadrate(R.gebaeude, W, H)))[q] <= dachBp * dachBp);
  // 2.–3. Die Kerne einer Maske prüfen; gibt die Bildpunkte der Kerne
  // zurück, die kein Auto sind. Kerne unter flaecheMin bleiben ungeprüft:
  // Sie sind kein Auto, und Öffnen macht sie nicht größer.
  // eltern (bei der zweiten Prüfung): die Gebiete der ersten – ein
  // geöffneter Teil gilt nur, wenn er mindestens oeffnenAnteilMin seines
  // Kerns ist.
  let ersteGebiete = null;
  const pruefeAlle = (maske, geoeffnet, eltern = null) => {
    const g = gebiete(maske, W, H);
    const nein = new Uint8Array(N);
    if (!eltern) ersteGebiete = g;
    if (!g.zahl) return nein;
    // Saum: Breitensuche von allen großen Kernen zugleich
    const region = g.nummer.slice();
    let rand = [];
    for (let k = 0; k < N; k++) {
      if (region[k] < 0) continue;
      if (g.groesse[region[k]] < minZahl) region[k] = -1;
      else rand.push(k);
    }
    if (!rand.length) return nein;
    for (let s = 0; s < schritte && rand.length; s++) {
      const neu = [];
      for (const p of rand) {
        const x = p % W;
        for (const q of [x > 0 ? p - 1 : -1, x + 1 < W ? p + 1 : -1, p - W, p + W]) {
          // (C12, nach der Prüfung: auch nicht über kahle Erde – ein Beet
          // neben dem Auto bleibt Beet, siehe oben)
          if (q < 0 || q >= N || region[q] >= 0 || !erlaubt(q) || !(h[q] >= E.bodenMaxHoehe) || farbe[q] === RASEN || farbe[q] === ERDE || roh[q] === RASEN || roh[q] === BEFESTIGT) continue;
          region[q] = region[p];
          neu.push(q);
        }
      }
      rand = neu;
    }
    const { start, punkte } = punkteJeGebiet(g);
    const ergebnisse = pruefeKerne(g, start, punkte, region, R, roh, farbe, A, wieGebaeude, minZahl, gehoelzM);
    for (let n = 0; n < g.zahl; n++) {
      if (!ergebnisse[n]) continue; // zu klein
      if (eltern && ergebnisse[n].auto && start[n + 1] - start[n] < A.oeffnenAnteilMin * eltern.groesse[eltern.nummer[punkte[start[n]]]]) {
        ergebnisse[n].auto = false;
        ergebnisse[n].grund = "form";
      }
      liste.push({ ...ergebnisse[n], geoeffnet });
      for (let t = start[n]; t < start[n + 1]; t++) if (!ergebnisse[n].auto) nein[punkte[t]] = 1;
    }
    for (let k = 0; k < N; k++) if (region[k] >= 0 && ergebnisse[region[k]].auto) autoBildpunkt[k] = 1;
    return nein;
  };
  const abgelehnt = pruefeAlle(kandidat, false);
  if (A.oeffnenM > 0 && abgelehnt.includes(1)) {
    // Öffnen wie in zerlegeBefestigt (Abstand zur nächsten Mitte außerhalb
    // ≈ Abstand zum Rand + ½ Bildpunkt): innen ist, was weiter als oeffnenM
    // vom Rand entfernt ist; um denselben Betrag wieder erweitert.
    const r = A.oeffnenM / bp, grenze = (r + 0.5) * (r + 0.5);
    const nicht = new Uint8Array(N);
    for (let k = 0; k < N; k++) nicht[k] = abgelehnt[k] ? 0 : 1;
    const d2 = abstandsQuadrate(nicht, W, H);
    const innen = new Uint8Array(N);
    let innenZahl = 0;
    for (let k = 0; k < N; k++) if (abgelehnt[k] && d2[k] > grenze) { innen[k] = 1; innenZahl++; }
    if (innenZahl) {
      const di2 = abstandsQuadrate(innen, W, H);
      const geoeffnet = new Uint8Array(N);
      for (let k = 0; k < N; k++) if (abgelehnt[k] && di2[k] <= grenze) geoeffnet[k] = 1;
      pruefeAlle(geoeffnet, true, ersteGebiete);
    }
  }
  // 4. Umstellen (nie Grünes, nichts Pool-artiges und – nach der Prüfung –
  // nichts, was wie kahle Erde aussieht: Das ist ein Beet)
  for (let k = 0; k < N; k++) {
    if (!autoBildpunkt[k] || farbe[k] === RASEN || farbe[k] === POOL || farbe[k] === ERDE) continue;
    if (roh[k] !== BEFESTIGT) umgestellt[k] = 1;
    roh[k] = BEFESTIGT;
  }
  return { umgestellt, liste };
}

// pruefeGehoelz(gehoelz) → { linien, kreise } oder null (nichts angegeben)
// Liest die Option „gehoelz“: Hecken und Zäune als Linien { punkte: [[ost,
// nord], …], breite (m) }, Kronen als Kreise { mitte: [ost, nord], radius
// (m) } – in UTM, wie gehoelzFuerAutos (flaechenvorschlaege.js) sie liefert.
// Unbrauchbares ist ein Fehler im Programm und fällt gleich auf (wie bei
// „bekannt“): Länge und Breite statt UTM bliebe sonst still ohne Wirkung.
function pruefeGehoelz(gehoelz) {
  if (gehoelz === null || gehoelz === undefined) return null;
  const { linien = [], kreise = [] } = gehoelz;
  const istUtm = (p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]) && Math.abs(p[0]) > 1000 && Math.abs(p[1]) > 1000;
  const gut = Array.isArray(linien) && Array.isArray(kreise)
    && linien.every((l) => l && Array.isArray(l.punkte) && l.punkte.length >= 2 && l.punkte.every(istUtm) && l.breite > 0)
    && kreise.every((k) => k && istUtm(k.mitte) && k.radius > 0);
  if (!gut) throw new Error("flaechen.js: „gehoelz“ ist { linien: [{ punkte, breite }], kreise: [{ mitte, radius }] } in UTM (EPSG:25832) – gehoelzFuerAutos in flaechenvorschlaege.js rechnet es aus dem Plan und den Funden der Höhen-Suche.");
  return linien.length || kreise.length ? { linien, kreise } : null;
}

// Die Bildpunkte unter dem bekannten Gehölz (je Linie ein Band, je Krone ein
// Kreis) – oder null ohne Gehölz.
function gehoelzMaske(R, gehoelz) {
  if (!gehoelz) return null;
  const W = R.breite, H = R.hoehe, bp = R.bildpunkt;
  const maske = new Uint8Array(W * H);
  // Alles, was höchstens r Bildpunkte neben der Strecke a – b liegt (bei
  // einem Kreis ist die Strecke ein Punkt)
  const male = (a, b, r) => {
    const [ax, ay] = R.zuPixel(a), [bx, by] = R.zuPixel(b);
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    const x1 = Math.min(W - 1, Math.floor(Math.max(ax, bx) + r)), y1 = Math.min(H - 1, Math.floor(Math.max(ay, by) + r));
    for (let y = Math.max(0, Math.floor(Math.min(ay, by) - r)); y <= y1; y++) {
      for (let x = Math.max(0, Math.floor(Math.min(ax, bx) - r)); x <= x1; x++) {
        const px = x + 0.5 - ax, py = y + 0.5 - ay;
        const t = l2 > 0 ? Math.max(0, Math.min(1, (px * dx + py * dy) / l2)) : 0;
        const ex = px - t * dx, ey = py - t * dy;
        if (ex * ex + ey * ey <= r * r) maske[y * W + x] = 1;
      }
    }
  };
  for (const l of gehoelz.linien) for (let i = 1; i < l.punkte.length; i++) male(l.punkte[i - 1], l.punkte[i], l.breite / 2 / bp);
  for (const k of gehoelz.kreise) male(k.mitte, k.mitte, k.radius / bp);
  return maske;
}

// pruefeKerne(g, start, punkte, region, R, roh, farbe, A, wieGebaeude,
// minZahl, gehoelzM) → je Kern { kern, flaeche, median, breite, laenge,
//   fuell, eigen, gruen, erde, unterGehoelz, randBefestigt, randHoch,
//   umfeldBefestigt, umfeldWissen, mitte, auto, grund } – oder null für einen
//   Kern mit weniger als minZahl Bildpunkten (ungeprüft)
// Sieht Kern n (seine Bildpunkte: punkte[start[n] … start[n + 1]]; region:
// je Bildpunkt die Nummer des Kerns, zu dessen Erhebung er gehört) aus wie
// ein abgestelltes Auto? Die Tests der Reihe nach (STANDARD.auto):
//   hoehe    der Median des Kerns höchstens hoeheMedianMax – und die
//            Erhebung grenzt höchstens zu hochAnteilMax an Höheres (ab
//            hoeheMax): Sonst ist sie die Flanke von etwas Höherem
//            (Schuppen, Container, Hecke, Krone), bei hoeheMax abgeschnitten
//            – sie sähe sonst aus wie ein Ring in Autohöhe.
//   flaeche  der Kern flaecheMin bis flaecheMax groß
//   form     das kleinste Rechteck um den Kern mindestens breiteMin breit,
//            höchstens laengeMax lang und zu mindestens fuellMin gefüllt
//   gruen    höchstens gruenMax des Kerns grün nach der Farbe – dieselbe
//            Regel wie beim Rasen (mit Abzug des Dunkelwerts)
//   rand     mindestens randBefestigtMin des Rands der Erhebung befestigt.
//            Es zählen nur Nachbarn im Grundstück, die kein Gebäude sind
//            (wieGebaeude: auch nicht sein Dachüberstand, siehe
//            autosAlsBoden) – und nur die mit einer Klasse (befestigt oder
//            nicht: Rasen, Erde, Pool …). Was unklar ist – Schatten (er wird
//            nie befestigt), weitere Erhebungen, zu Dunkles –, sagt nichts
//            darüber, worauf das Auto steht. Wissen muss der Rand aber genug:
//            Mindestens randWissenMin seiner Nachbarn brauchen eine Klasse.
//   umfeld   dasselbe in einem Ring umfeldVonM bis umfeldBisM um die
//            Erhebung (nach dem Stand vor dem Umstellen; gezählt wie am
//            Rand): mindestens umfeldPflasterMin befestigt, wenn der Kern
//            selbst wie Pflaster aussieht (eigen ab eigenPflasterMin), sonst
//            umfeldBefestigtMin – und ist dann schon der Rand eindeutig und
//            der Kern so lang wie ein Auto (randEindeutigMin, -AbM),
//            entfällt der Test. Gerechnet wird der Ring
//            nur für Kerne, die alles andere bestehen (sonst sind
//            umfeldBefestigt und umfeldWissen null).
// Nach „erde“ steht noch
//   gehoelz  höchstens gehoelzMax des Kerns unter bekanntem Gehölz (gehoelzM,
//            siehe gehoelzMaske; null: der Test entfällt).
function pruefeKerne(g, start, punkte, region, R, roh, farbe, A, wieGebaeude, minZahl = 0, gehoelzM = null) {
  const W = R.breite, N = W * R.hoehe, bp = R.bildpunkt, m2 = bp * bp, h = R.ueberBoden;
  // Der Rand jeder Erhebung (Kern und Saum)
  const rAlle = new Int32Array(g.zahl), rWissen = new Int32Array(g.zahl), rBef = new Int32Array(g.zahl), rHoch = new Int32Array(g.zahl), groesse = new Int32Array(g.zahl);
  for (let k = 0; k < N; k++) {
    const n = region[k];
    if (n < 0) continue;
    groesse[n]++;
    const x = k % W;
    for (const q of [x > 0 ? k - 1 : -1, x + 1 < W ? k + 1 : -1, k - W, k + W]) {
      if (q < 0 || q >= N || region[q] === n || !R.imGrund[q] || wieGebaeude(q)) continue;
      rAlle[n]++;
      if (h[q] >= A.hoeheMax) rHoch[n]++;
      if (roh[q] === UNKLAR) continue; // unklar (Schatten, zu hoch, zu dunkel): weiß man nicht
      rWissen[n]++;
      if (roh[q] === BEFESTIGT) rBef[n]++;
    }
  }
  // Das Umfeld der Erhebung n (siehe oben) → { befestigt, wissen }. Der Saum
  // reicht höchstens saumM über den Kern hinaus: Ein Ausschnitt um den Kern
  // genügt für die Abstände.
  const umfeld = (n) => {
    const bis = A.umfeldBisM / bp, von = A.umfeldVonM / bp, rand = Math.ceil((A.saumM + A.umfeldBisM) / bp) + 1;
    const x0 = Math.max(0, g.kasten[4 * n] - rand), y0 = Math.max(0, g.kasten[4 * n + 1] - rand);
    const w = Math.min(W - 1, g.kasten[4 * n + 2] + rand) - x0 + 1, hh = Math.min(R.hoehe - 1, g.kasten[4 * n + 3] + rand) - y0 + 1;
    const selbst = new Uint8Array(w * hh);
    for (let i = 0; i < selbst.length; i++) selbst[i] = region[(y0 + Math.floor(i / w)) * W + x0 + (i % w)] === n ? 1 : 0;
    const d2 = abstandsQuadrate(selbst, w, hh);
    let alle = 0, wissen = 0, bef = 0;
    for (let i = 0; i < selbst.length; i++) {
      if (!(d2[i] > von * von && d2[i] <= bis * bis)) continue;
      const q = (y0 + Math.floor(i / w)) * W + x0 + (i % w);
      if (!R.imGrund[q] || wieGebaeude(q)) continue;
      alle++;
      if (roh[q] === UNKLAR) continue;
      wissen++;
      if (roh[q] === BEFESTIGT) bef++;
    }
    return { befestigt: wissen ? bef / wissen : 0, wissen: alle ? wissen / alle : 0 };
  };
  const aus = [];
  for (let n = 0; n < g.zahl; n++) {
    if (start[n + 1] - start[n] < minZahl) { aus.push(null); continue; } // zu klein: ungeprüft
    const hoehen = [], mitten = [];
    let eigen = 0, gruen = 0, sx = 0, sy = 0, sonne = 0, erde = 0, gehoelz = 0;
    for (let t = start[n]; t < start[n + 1]; t++) {
      const k = punkte[t], x = k % W, y = (k - x) / W;
      hoehen.push(h[k]);
      mitten.push([x + 0.5, y + 0.5]);
      sx += x + 0.5; sy += y + 0.5;
      if (farbe[k] === RASEN) gruen++;
      if (farbe[k] === BEFESTIGT) eigen++;
      if (gehoelzM && gehoelzM[k]) gehoelz++;
      // Erde nur am besonnten Teil (im Schatten ist nie etwas „Erde“)
      if (!R.schatten[k]) { sonne++; if (farbe[k] === ERDE) erde++; }
    }
    const zahl = start[n + 1] - start[n], kern = zahl * m2, med = median(hoehen);
    const re = kleinstesRechteck(mitten);
    const breite = (re.breite + 1) * bp, laenge = (re.laenge + 1) * bp;
    const fuell = zahl / ((re.breite + 1) * (re.laenge + 1));
    const anteilGruen = gruen / zahl, anteilErde = sonne ? erde / sonne : 0, randBefestigt = rWissen[n] ? rBef[n] / rWissen[n] : 0, randHoch = rAlle[n] ? rHoch[n] / rAlle[n] : 0;
    const unterGehoelz = gehoelz / zahl, anteilEigen = eigen / zahl;
    let grund = null, U = null;
    if (!(med <= A.hoeheMedianMax) || randHoch > A.hochAnteilMax) grund = "hoehe";
    else if (kern < A.flaecheMin || kern > A.flaecheMax) grund = "flaeche";
    else if (breite < A.breiteMin || laenge > A.laengeMax || fuell < A.fuellMin) grund = "form";
    else if (anteilGruen > A.gruenMax) grund = "gruen";
    else if (anteilErde > A.erdeMax) grund = "erde";
    else if (unterGehoelz > A.gehoelzMax) grund = "gehoelz";
    else if (randBefestigt < A.randBefestigtMin || rWissen[n] < A.randWissenMin * rAlle[n]) grund = "rand";
    else {
      U = umfeld(n);
      const wiePflaster = anteilEigen >= A.eigenPflasterMin; // sieht der Gegenstand selbst aus wie Pflaster?
      const randGenuegt = !wiePflaster && randBefestigt >= A.randEindeutigMin && laenge >= A.randEindeutigAbM;
      if (!randGenuegt && (U.befestigt < (wiePflaster ? A.umfeldPflasterMin : A.umfeldBefestigtMin) || U.wissen < A.umfeldWissenMin)) grund = "umfeld";
    }
    aus.push({ kern, flaeche: groesse[n] * m2, median: med, breite, laenge, fuell, eigen: anteilEigen, gruen: anteilGruen, erde: anteilErde, unterGehoelz, randBefestigt, randHoch, umfeldBefestigt: U ? U.befestigt : null, umfeldWissen: U ? U.wissen : null, mitte: R.zuUtm([sx / zahl, sy / zahl]), auto: !grund, grund });
  }
  return aus;
}

// -------------------------------------------------------------------------
// 6. Glätten: Mehrheit in 3 × 3 Bildpunkten
// -------------------------------------------------------------------------
// Ein Bildpunkt übernimmt die Klasse, die mehr als die Hälfte seiner
// Nachbarschaft (3 × 3, nur Bildpunkte im Grundstück) hat – gegen „Salz und
// Pfeffer“ (einzelne Ausreißer). Ein 0,8 m schmaler Weg (5 Bildpunkte)
// übersteht das.
function glaette(klasse, imGrund, W, H) {
  const aus = klasse.slice();
  const zahl = new Int32Array(8);
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const k = y * W + x;
      if (!imGrund[k]) continue;
      zahl.fill(0);
      let alle = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const q = k + dy * W + dx;
          if (!imGrund[q]) continue;
          zahl[klasse[q]]++;
          alle++;
        }
      }
      let beste = klasse[k];
      for (let c = 1; c <= 7; c++) if (2 * zahl[c] > alle) beste = c;
      aus[k] = beste;
    }
  }
  return aus;
}

// Kanten nachziehen: Ein Bildpunkt im Randband (knapp unter der Schwelle)
// oder einer, der wie Erde aussieht, wird befestigt, wenn er direkt neben
// Befestigtem liegt – genau ein Bildpunkt weit. Solche Kanten-Bildpunkte
// sind halb Pflaster, halb Rasen (zwischen rotem Klinker und Rasen sehen sie
// aus wie kahle Erde). So liegt der Rand eines Wegs dort, wo Rasen und
// Pflaster halb und halb sind; ohne das war ein 1 m breiter Weg an jeder
// Seite einen halben Bildpunkt zu schmal (15 % seiner Fläche).
// Alleinstehende Ausreißer im Rasen bleiben unklar (das Band soll ja weiche
// Kanten nicht zu Pflaster machen); ein Erdbeet neben einer Terrasse verliert
// höchstens einen Bildpunkt an sie. Beschattete Bildpunkte (Rasen oder Erde
// im Schatten) werden nie nachgezogen – Schatten wird nie befestigt; sonst
// lagen bis 8 % eines Vorschlags auf beschattetem Rasen (reihenhaus,
// winter).
function kantenNachziehen(klasse, kaumBei, schatten, W, H) {
  const neu = [];
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const k = y * W + x;
      // Schatten wird nie befestigt (Bauplan) – auch nicht als Kante.
      if ((klasse[k] !== RANDBAND && klasse[k] !== ERDE) || kaumBei[k] || schatten[k]) continue;
      if (klasse[k - 1] === BEFESTIGT || klasse[k + 1] === BEFESTIGT || klasse[k - W] === BEFESTIGT || klasse[k + W] === BEFESTIGT) neu.push(k);
    }
  }
  for (const k of neu) klasse[k] = BEFESTIGT;
  return neu.length;
}

// Den Pool um einen Bildpunkt in seinen bläulichen Rand nachziehen (wie
// kantenNachziehen): Der Rand liegt dann dort, wo Wasser und Nachbar halb
// und halb sind. Darum nur, wo der Bildpunkt mindestens halbwegs so viel
// „mehr Blau als Rot“ hat wie zwischen seinem bläulichsten Pool-Nachbarn und
// seinem am wenigsten bläulichen Nachbarn außen – sonst ist er mehr Rasen
// oder Pflaster als Wasser. (Der Vergleich mit den Nachbarn gilt auch im
// Schatten, wo Wasser weniger und Pflaster mehr blau ist.)
function poolKantenNachziehen(klasse, R, W, H) {
  const neu = [];
  const blau = (k) => R.b[k] - R.r[k];
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const k = y * W + x;
      if (klasse[k] !== BLAU) continue;
      let pool = -Infinity, aussen = Infinity;
      for (const q of [k - 1, k + 1, k - W, k + W]) {
        if (klasse[q] === POOL) { if (blau(q) > pool) pool = blau(q); }
        else if (klasse[q] !== BLAU && blau(q) < aussen) aussen = blau(q);
      }
      if (pool === -Infinity) continue;
      if (aussen === Infinity || blau(k) >= (pool + aussen) / 2) neu.push(k);
    }
  }
  for (const k of neu) klasse[k] = POOL;
  return neu.length;
}

// -------------------------------------------------------------------------
// 7. Löcher füllen
// -------------------------------------------------------------------------
// In einer Maske die Löcher füllen, die „fuellen(stat)“ annimmt. Ein Loch
// ist ein zusammenhängendes Gebiet außerhalb der Maske (4 Nachbarn), das den
// Rand des Rasters nicht berührt – also ganz von der Maske umschlossen
// (genau die Löcher, die flaechenFormen findet). stat: { flaeche (m²),
// zahl, anteil(fn) → Anteil der Bildpunkte, für die fn(k) wahr ist,
// median(fn) → Median von fn(k) }.
// Rückgabe: die Zahl der gefüllten Löcher (die Maske wird verändert).
function fuelleLoecher(maske, W, H, bp, fuellen) {
  const N = W * H;
  const nicht = new Uint8Array(N);
  for (let k = 0; k < N; k++) nicht[k] = maske[k] ? 0 : 1;
  const g = gebiete(nicht, W, H);
  if (!g.zahl) return 0;
  const { start, punkte } = punkteJeGebiet(g);
  let gefuellt = 0;
  for (let nr = 0; nr < g.zahl; nr++) {
    if (g.amRand[nr]) continue;
    const a = start[nr], e = start[nr + 1];
    const stat = {
      zahl: e - a,
      flaeche: (e - a) * bp * bp,
      anteil(fn) {
        let n = 0;
        for (let t = a; t < e; t++) if (fn(punkte[t])) n++;
        return n / (e - a);
      },
      // Median eines Werts über die Bildpunkte (unbekannte zählen nicht)
      median(fn) {
        const w = [];
        for (let t = a; t < e; t++) { const v = fn(punkte[t]); if (Number.isFinite(v)) w.push(v); }
        return median(w);
      },
    };
    if (!fuellen(stat)) continue;
    for (let t = a; t < e; t++) maske[punkte[t]] = 1;
    gefuellt++;
  }
  return gefuellt;
}

// -------------------------------------------------------------------------
// 7b. Was die Nutzerin schon eingezeichnet hat (Option „bekannt“, NEU C12)
// -------------------------------------------------------------------------
// Grund (Probegarten, allgemein beschrieben – Bauplan 8.10): ein Winterbild
// (März) eines Gartens, in dem die Nutzerin schon Haus, Garage, Terrasse und
// Beete eingezeichnet hatte – eines davon ein Pflanzstreifen entlang zweier
// Grenzen, im Winter kahle Erde. Kahle Beet-Erde sieht im Winter aus wie
// Pflaster („nicht grün und flach“): Vier „Terrassen“ und „Wege“ lagen zu 89
// bis 98 % im gezeichneten Beet, und der größte Rasen-Vorschlag (82 m²)
// reichte mit 24 m² hinein – mit falscher Form und zu großer Zahl auf dem
// Etikett. Ohne Plan lässt sich das im Bild nicht vermeiden, mit Plan schon:
// Was die Nutzerin schon eingezeichnet hat, wird nicht noch einmal erkannt.
//
// bekannt = { rasen: [Fläche], befestigt: [Fläche], pool: [Fläche],
//             beete: [Fläche] }
//   rasen, befestigt, pool  je Familie die Flächen, deren Bildpunkte zu
//            KEINEM Fund dieser Familie gehören – immer.
//   beete    (NEU nach der Prüfung von C12) die gezeichneten Beete – nur
//            für Befestigtes und nur ohne Sommerbild, die Kante zum
//            Pflaster nach der Farbe nachgezogen (beeteFuerBefestigt,
//            STANDARD.beetKante); dazu werden in ihnen keine Löcher des
//            Befestigten gefüllt. Für den Rasen gehören die Beete in
//            „rasen“ (dort immer, wie gezeichnet).
// Jede Liste darf fehlen; eine Fläche ist ein Ring in UTM oder alles, was
// utmRingeAus nimmt – auch eine Fläche des Plans in Länge und Breite (als
// Objekt { art: "flaeche", coords }). Welche Flächen das sind, rechnet der
// Einbau mit bekanntAusPlan (flaechenvorschlaege.js – dort steht auch der
// Grund je Familie). Standard: leer – dann kommt Bildpunkt für Bildpunkt
// dasselbe heraus wie vorher.
//
// Was „bekannt“ ändert – und was nicht:
//   - Die Schwelle (Otsu, Trennschärfe, Dunkelwerte, „kaum Grün“) rechnet
//     wie vorher über den ganzen Ausschnitt: Eine gezeichnete Fläche
//     verschiebt sie nicht. Ebenso die Klassen, die Kronen, das Glätten und
//     das Füllen der Löcher.
//   - ERST DANACH fallen die bekannten Bildpunkte aus der Maske ihrer
//     Familie (sonst füllte das Füllen ein kleines gezeichnetes Beet im
//     Rasen gleich wieder auf). Befestigtes wird erst danach in Terrassen
//     und Wege zerlegt – so bekommt das, was übrig bleibt, seinen Typ nach
//     seiner eigenen Form.
//   - Die Mindestgrößen gelten weiter: Was übrig bleibt und kleiner ist,
//     fällt weg oder kommt zum Nachbarteil (wie jeder Splitter).
//   - Beim Vereinfachen zählen die bekannten Flächen wie Gebäude (nur ihre
//     inneren Bildpunkte, siehe verbotenMitBekannt): Eine Abkürzung quer
//     über eine Bucht schließt so kein gezeichnetes Beet ein. Der genaue
//     Zuschnitt (Grundstück ohne Gebäude) bleibt, wie er ist – ein Umriss
//     endet darum auf einen halben Bildpunkt genau an der gezeichneten
//     Kante (wie an einer gefundenen).
const BEKANNT_FAMILIEN = Object.freeze(["rasen", "befestigt", "pool"]);
// Die Schlüssel der Option: die drei Familien und die Beete.
const BEKANNT_SCHLUESSEL = Object.freeze([...BEKANNT_FAMILIEN, "beete"]);

// pruefeBekannt(bekannt) → { rasen: [Ring UTM], befestigt: […], pool: […],
// beete: […] }
// Liest die Option „bekannt“: null oder undefined heißt leer. Ein Fehler im
// Programm – sofort und deutlich, statt still falsch zu rechnen – ist:
//   - etwas anderes als je Schlüssel eine Liste (etwa eine einzelne Liste von
//     Ringen für alle – dann gälte ein gezeichneter Weg auch für die Wege
//     selbst) oder ein unbekannter Schlüssel;
//   - (NEU nach der Prüfung von C12) ein Eintrag, aus dem keine Fläche wird:
//     weniger als drei gültige Ecken (eine leere Liste, NaN) – vorher fiel
//     er still weg;
//   - (ebenso) ein Ring, der in Länge und Breite statt in UTM vorliegt: Eine
//     bloße Liste von Punkten gilt als UTM – Länge und Breite (in NRW etwa
//     6 bis 10 und 50 bis 53) lägen dann weit neben dem Raster und änderten
//     still nichts. Eine Fläche des Plans gehört als Objekt
//     { art: "flaeche", coords } hinein (oder über bekanntAusPlan). Kein
//     Punkt in EPSG:25832 liegt so nah am Nullpunkt (Ost unter 1.000 m und
//     Nord unter 1.000 m).
function pruefeBekannt(bekannt) {
  const aus = { rasen: [], befestigt: [], pool: [], beete: [] };
  if (bekannt === null || bekannt === undefined) return aus;
  if (typeof bekannt !== "object" || Array.isArray(bekannt)) {
    throw new Error("flaechen.js: „bekannt“ ist je Familie eine Liste von Flächen – { rasen: […], befestigt: […], pool: […], beete: […] } (bekanntAusPlan in flaechenvorschlaege.js rechnet sie aus dem Plan).");
  }
  for (const [schluessel, flaechen] of Object.entries(bekannt)) {
    if (!BEKANNT_SCHLUESSEL.includes(schluessel)) throw new Error(`flaechen.js: „bekannt“ kennt die Familie „${schluessel}“ nicht (erlaubt: ${BEKANNT_SCHLUESSEL.join(", ")}).`);
    if (flaechen === null || flaechen === undefined) continue;
    if (!Array.isArray(flaechen)) throw new Error(`flaechen.js: „bekannt.${schluessel}“ ist keine Liste von Flächen.`);
    for (const [nr, eintrag] of flaechen.entries()) {
      const ringe = ringeAus([eintrag]);
      if (!ringe.length) throw new Error(`flaechen.js: „bekannt.${schluessel}[${nr}]“ ergibt keine Fläche (weniger als drei gültige Ecken).`);
      if (ringe.some((ring) => ring.every(([o, n]) => Math.abs(o) < 1000 && Math.abs(n) < 1000))) {
        throw new Error(`flaechen.js: „bekannt.${schluessel}[${nr}]“ sieht aus wie Länge und Breite, nicht wie UTM (EPSG:25832) – eine Fläche des Plans als { art: "flaeche", coords } übergeben (oder bekanntAusPlan nehmen).`);
      }
      aus[schluessel].push(...ringe);
    }
  }
  return aus;
}

// bekanntMasken(raster, ringe) → { rasen, befestigt, pool, beete }: je
// Schlüssel eine Maske über dem Raster – 1, wo die Mitte eines Bildpunkts in
// einer der Flächen liegt (wie Grundstück und Gebäude in analyseRaster) –
// oder null, wenn dort nichts Bekanntes liegt (dann ändert sich für die
// Familie nichts). Jede Fläche wird für sich gefüllt: Zwei gezeichnete
// Flächen, die sich überlappen, zählen beide ganz (der Überlapp auch).
function bekanntMasken(R, ringe) {
  const W = R.breite, H = R.hoehe;
  const aus = { rasen: null, befestigt: null, pool: null, beete: null };
  for (const schluessel of BEKANNT_SCHLUESSEL) {
    if (!ringe[schluessel].length) continue;
    const maske = new Uint8Array(W * H);
    for (const ring of ringe[schluessel]) fuelleRing(maske, W, H, ring.map(R.zuPixel));
    if (maske.indexOf(1) >= 0) aus[schluessel] = maske;
  }
  return aus;
}

// beeteFuerBefestigt(raster, befM, befRoh, beete, ohneSommer, E) → die
// Bildpunkte, die wegen der gezeichneten Beete für Befestigtes als bekannt
// gelten (oder null): Sie fallen aus der Maske des Befestigten und sind beim
// Vereinfachen verboten wie Gebäude (NEU nach der Prüfung von C12)
//   befM        die Maske des Befestigten (nach dem Füllen der Löcher, ohne
//               die immer bekannten Flächen)
//   befRoh      dieselbe VOR dem Füllen der Löcher – und ohne die
//               Bildpunkte, die erst die Auto-Regel befestigt hat (Abschnitt
//               5b): Sie zählen hier wie gefüllte
//   beete       die Maske der gezeichneten Beete (bekanntMasken)
//   ohneSommer  je Bildpunkt 1, wo das Luftbild nicht aus dem Sommer ist
//               (Winter, Frühjahr, Herbst – oder ohne Flugdatum)
// Die Regeln:
//   0. Immer – auch im Sommer – gehört zum Beet, was dort nicht befestigt
//      aussieht (bepflanzt): Der Umriss einer Terrasse darf beim Vereinfachen
//      nicht quer über ein Beet abkürzen, das als Bucht in sie reicht. Und
//      ein gezeichnetes Beet ist kein Loch im Pflaster, das gefüllt werden
//      darf (wie ein Gully oder ein Kübel): Was erst durch das Füllen der
//      Löcher befestigt wurde, fällt im Beet heraus. Sonst deckte eine
//      Terrasse ein kleines Beet in ihr zu (bis 1 m²).
//   1. Was im Beet befestigt aussieht, fällt nur ohne Sommerbild heraus.
//      Im Sommer ist ein Beet bepflanzt: grün oder hoch, also „unklar“ – was
//      dort befestigt aussieht, ist eher ein echter Weg (etwa durchs
//      Gemüsebeet, das als eine Fläche gezeichnet ist; im Plan liegt der Weg
//      über dem Beet). Vorher galt das Beet auch im Sommer, und ein Weg
//      durchs Beet kam nie als Vorschlag.
//   2. Die Kante nachziehen (STANDARD.beetKante): Die gezeichnete Kante
//      liegt selten genau (Grund dort). Bis breiteM beidseits von ihr wird
//      die Farbe eines befestigten Bildpunkts (über 3 × 3 Bildpunkte
//      gemittelt) verglichen mit der Erde tiefer im Beet und dem Pflaster
//      jenseits davon, je in seiner Nähe (fensterM):
//        - Sind beide da und deutlich verschieden gefärbt (kontrastMin),
//          gehört er zu dem, dessen Farbe näher ist – drinnen wie draußen.
//        - Drinnen sonst: Liegt seine Farbe deutlich neben der der Erde, ist
//          er Pflaster; deutlich neben der des Pflasters, ist er Erde.
//        - Sonst sagt die Farbe nichts (etwa eine Holzterrasse an brauner
//          Erde – fast gleich gefärbt): Es gilt die gezeichnete Kante.
//      So wird ein Weg, über den das Beet ein Stück gezeichnet ist, wieder
//      ganz, und Erde, die ein zu schmal gezeichnetes Beet am Pflaster übrig
//      lässt, wird kein Teil davon. Draußen fällt nur Erde heraus, die am
//      Beet hängt – so reißt ein fleckiges Pflaster kein Loch.
// Wo das Beet an Rasen grenzt, gibt es kein Pflaster zum Vergleich: Das Beet
// fällt dort an der gezeichneten Kante heraus. (Ein Streifen Erde, den ein
// zu schmal gezeichnetes Beet dort übrig lässt, fällt als Fuge weg, solange
// er schmaler ist als der schmalste Weg.)
function beeteFuerBefestigt(R, befM, befRoh, beete, ohneSommer, E) {
  if (!beete) return null;
  const W = R.breite, H = R.hoehe, N = W * H, bp = R.bildpunkt;
  const S = E.beetKante;
  // K: die Beete ohne Sommerbild; gefuellt: erst durch das Füllen befestigt.
  const K = new Uint8Array(N), heraus = new Uint8Array(N);
  const gefuellt = (k) => befM[k] && !befRoh[k];
  let zahl = 0, imWinter = 0;
  for (let k = 0; k < N; k++) {
    if (!beete[k]) continue;
    if (ohneSommer[k]) { K[k] = 1; heraus[k] = 1; imWinter++; } // 1.
    else if (!befM[k] || gefuellt(k)) heraus[k] = 1; // 0.
    zahl++;
  }
  if (!zahl) return null;
  // (zu 0.) Am Rand der Bepflanzung mischen sich im Luftbild die Farben:
  // Ein Bildpunkt halb Pflaster, halb Pflanze sieht oft befestigt aus. Im
  // Beet gehört er zum Beet, wenn er an einen bepflanzten Bildpunkt des
  // Beets stößt (4 Nachbarn; bepflanzt: vor dem Füllen nicht befestigt) und
  // dazu am Rand eines gefüllten Lochs liegt (das kleine Beet in der
  // Terrasse) oder an der gezeichneten Kante (8 Nachbarn außerhalb – eine
  // Bucht). Sonst läge ein kleines Beet in einer Terrasse mit seinem ganzen
  // Rand unter ihr (0,8 × 0,8 m: gut die Hälfte). (Nicht überall im Beet:
  // Dort gälte die Regel auch für den Rand eines echten Wegs durchs Beet –
  // ein 1 m breiter Weg verlöre so 0,3 m.)
  const randDesBeets = (k) => {
    const x = k % W, y = (k - x) / W;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= W || yy >= H || !beete[yy * W + xx]) return true;
      }
    }
    return false;
  };
  const bepflanzt = (q) => beete[q] && !befRoh[q];
  const amLoch = (q) => beete[q] && gefuellt(q);
  const stoesstAn = (k, wahr) => {
    const x = k % W;
    return (x > 0 && wahr(k - 1)) || (x + 1 < W && wahr(k + 1)) || (k >= W && wahr(k - W)) || (k + W < N && wahr(k + W));
  };
  for (let k = 0; k < N; k++) {
    if (!beete[k] || K[k] || heraus[k] || !befM[k]) continue;
    if (stoesstAn(k, amLoch) || (randDesBeets(k) && stoesstAn(k, bepflanzt))) heraus[k] = 1;
  }
  if (!imWinter) return heraus; // nur Sommer: keine Kante nachzuziehen
  // Abstände zur gezeichneten Kante (quadriert, in Bildpunkten): drinnen die
  // Tiefe ins Beet, draußen der Abstand zum Beet.
  const nichtK = new Uint8Array(N);
  for (let k = 0; k < N; k++) if (!K[k]) nichtK[k] = 1;
  const tiefe = abstandsQuadrate(nichtK, W, H);
  const weit = abstandsQuadrate(K, W, H);
  const band = S.breiteM / bp, band2 = band * band + 1e-9;
  // Im Band: befestigt (drinnen nicht erst durch das Füllen, siehe 0.) und
  // höchstens breiteM von der gezeichneten Kante.
  const imBand = (k) => befM[k] && (K[k] ? !gefuellt(k) && tiefe[k] <= band2 : weit[k] <= band2);
  // Die Vergleiche: Erde tiefer im Beet, Pflaster jenseits des Bands – je
  // nur Bildpunkte, deren 8 Nachbarn auch befestigt sind (am Rand mischt
  // sich im Luftbild die Farbe des Rasens daneben hinein: Der äußere Rand
  // eines Holzstegs sah so „anders als Erde“ aus, und der Steg fiel ganz
  // heraus).
  const innen = new Uint8Array(N);
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const k = y * W + x;
      if (befM[k] && befM[k - 1] && befM[k + 1] && befM[k - W] && befM[k + W] && befM[k - W - 1] && befM[k - W + 1] && befM[k + W - 1] && befM[k + W + 1]) innen[k] = 1;
    }
  }
  const istErde = (k) => K[k] && innen[k] && !gefuellt(k) && tiefe[k] > band2;
  const istPflaster = (k) => !K[k] && innen[k] && weit[k] > band2;
  const r = Math.max(1, Math.round(S.fensterM / bp));
  const kontrast2 = S.kontrastMin * S.kontrastMin;
  // Mittlere Farbe der Bildpunkte in einem Quadrat um (x, y), für die
  // wahr(k) gilt – [R, G, B] – oder null, wenn es weniger als „min“ sind.
  const mittel = (x, y, halb, wahr, min) => {
    let sr = 0, sg = 0, sb = 0, n = 0;
    for (let yy = Math.max(0, y - halb); yy <= Math.min(H - 1, y + halb); yy++) {
      for (let xx = Math.max(0, x - halb); xx <= Math.min(W - 1, x + halb); xx++) {
        const q = yy * W + xx;
        if (!wahr(q)) continue;
        sr += R.r[q]; sg += R.g[q]; sb += R.b[q]; n++;
      }
    }
    return n >= min ? [sr / n, sg / n, sb / n] : null;
  };
  const abstand2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  // Die Vergleichsfarben je Block von etwa 0,6 m × 0,6 m (um seine Mitte)
  // einmal gerechnet, nicht je Bildpunkt – sonst kostete das Band im Fall
  // „beetAmPflasterWinter“ gut 55 ms statt gut 5 ms (gemessen, Bauplan
  // 8.10). Die Mitte des Blocks liegt höchstens 0,3 m neben dem Bildpunkt –
  // bei einem Umkreis von fensterM (1,5 m) ohne Belang.
  const BLOCK_M = 0.6;
  const block = Math.max(1, Math.round(BLOCK_M / bp)), bW = Math.ceil(W / block);
  const bezuege = new Map();
  const bezugBei = (x, y) => {
    const bx = Math.floor(x / block), by = Math.floor(y / block), schluessel = by * bW + bx;
    if (!bezuege.has(schluessel)) {
      const mx = Math.min(W - 1, bx * block + (block >> 1)), my = Math.min(H - 1, by * block + (block >> 1));
      bezuege.set(schluessel, [mittel(mx, my, r, istErde, S.mindestens), mittel(mx, my, r, istPflaster, S.mindestens)]);
    }
    return bezuege.get(schluessel);
  };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const k = y * W + x;
      if (!imBand(k)) continue;
      const [erde, pflaster] = bezugBei(x, y);
      const c = mittel(x, y, 1, (q) => befM[q], 1);
      if (erde && pflaster && abstand2(erde, pflaster) >= kontrast2) {
        heraus[k] = abstand2(c, erde) < abstand2(c, pflaster) ? 1 : 0;
      } else if (K[k]) {
        if (erde && abstand2(c, erde) > kontrast2) heraus[k] = 0; // sicher keine Erde
        // (sicher kein Pflaster – oder die Farbe sagt nichts: bleibt draußen)
      }
    }
  }
  // Draußen fällt nur Erde heraus, die am Beet hängt (über Bildpunkte, die
  // ebenfalls herausfallen – 8 Nachbarn).
  const haengt = new Uint8Array(N), stapel = [];
  for (let k = 0; k < N; k++) if (K[k]) { haengt[k] = 1; stapel.push(k); }
  while (stapel.length) {
    const p = stapel.pop(), x = p % W, y = (p - x) / W;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        const q = yy * W + xx;
        if (haengt[q] || !heraus[q]) continue;
        haengt[q] = 1;
        stapel.push(q);
      }
    }
  }
  for (let k = 0; k < N; k++) if (heraus[k] && !beete[k] && !haengt[k]) heraus[k] = 0;
  return heraus;
}

// nimmHeraus(maske, bekannt): die bekannten Bildpunkte aus der Maske einer
// Familie nehmen (bekannt null: nichts zu tun).
function nimmHeraus(maske, bekannt) {
  if (!bekannt) return;
  for (let k = 0; k < maske.length; k++) if (bekannt[k]) maske[k] = 0;
}

// verbotenMitBekannt(raster, verboten, bekannt) → die Maske des Verbotenen
// für eine Familie: wie verbotenMaske, nur zählen die bekannten Flächen mit
// wie Gebäude – verboten ist ein Bildpunkt, dessen 3 × 3 Nachbarn alle
// außerhalb, in einem Gebäude oder bekannt sind (die Randbildpunkte nicht:
// Durch sie geht die gezeichnete Kante schräg hindurch, sonst müsste jeder
// Umriss ihrer Treppe folgen). Gerechnet wird nur um die bekannten Flächen
// herum – anderswo bleibt es bei „verboten“.
function verbotenMitBekannt(R, verboten, bekannt) {
  const W = R.breite, H = R.hoehe;
  const v = verboten.slice();
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let k = 0; k < bekannt.length; k++) {
    if (!bekannt[k]) continue;
    const x = k % W, y = (k - x) / W;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  if (x1 < 0) return v;
  const draussen = (k) => !R.imGrund[k] || R.gebaeude[k] || bekannt[k];
  for (let y = Math.max(0, y0 - 1); y <= Math.min(H - 1, y1 + 1); y++) {
    for (let x = Math.max(0, x0 - 1); x <= Math.min(W - 1, x1 + 1); x++) {
      const k = y * W + x;
      if (v[k] || !draussen(k)) continue;
      let ganz = true;
      for (let dy = -1; dy <= 1 && ganz; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          if (!draussen(yy * W + xx)) { ganz = false; break; }
        }
      }
      if (ganz) v[k] = 1;
    }
  }
  return v;
}

// -------------------------------------------------------------------------
// 8. Befestigtes zerlegen
// -------------------------------------------------------------------------
// Eine Terrasse mit angesetztem Weg aus demselben Pflaster ist zunächst EINE
// Fläche. Darum wird sie „geöffnet“: Kern ist alles, was mehr als
// wegMaxBreite / 2 vom Rand entfernt ist; der Kern, um denselben Betrag
// wieder erweitert, sind die Plätze. Was dabei wegfällt, sind Wege – je
// zusammenhängendes Stück einer, wenn es lang und schmal genug ist (siehe
// STANDARD). Andere Stücke (eine abgerundete Ecke, ein kurzer Ansatz) fallen
// an den Platz zurück, an den sie grenzen.
// Rückgabe: { stueck: Int32Array (−1 = keins, sonst die Nummer),
//             arten: ["weg" | "platz"], kaesten: [[x0, y0, x1, y1]],
//             abstand: quadrierte Abstände zum nächsten Nicht-Befestigten }
function zerlegeBefestigt(maske, W, H, bp, E) {
  const N = W * H;
  const nicht = new Uint8Array(N);
  for (let k = 0; k < N; k++) nicht[k] = maske[k] ? 0 : 1;
  const r = E.wegMaxBreite / 2 / bp;
  // Abstand zur nächsten Mitte außerhalb ≈ Abstand zum Rand + ½ Bildpunkt.
  const d2 = abstandsQuadrate(nicht, W, H);
  const kern = new Uint8Array(N);
  const grenzeKern = (r + 0.5) * (r + 0.5);
  let kernZahl = 0;
  for (let k = 0; k < N; k++) if (maske[k] && d2[k] > grenzeKern) { kern[k] = 1; kernZahl++; }
  const offenM = new Uint8Array(N);
  if (kernZahl) {
    const dk2 = abstandsQuadrate(kern, W, H);
    const grenzeAuf = (r + 0.5) * (r + 0.5);
    for (let k = 0; k < N; k++) if (maske[k] && dk2[k] <= grenzeAuf) offenM[k] = 1;
  }
  const restM = new Uint8Array(N);
  for (let k = 0; k < N; k++) if (maske[k] && !offenM[k]) restM[k] = 1;

  const stueck = new Int32Array(N).fill(-1);
  const arten = [], kaesten = [];
  const plaetze = gebiete(offenM, W, H);
  for (let nr = 0; nr < plaetze.zahl; nr++) {
    arten.push("platz");
    kaesten.push([plaetze.kasten[4 * nr], plaetze.kasten[4 * nr + 1], plaetze.kasten[4 * nr + 2], plaetze.kasten[4 * nr + 3]]);
  }
  for (let k = 0; k < N; k++) if (plaetze.nummer[k] >= 0) stueck[k] = plaetze.nummer[k];

  const reste = gebiete(restM, W, H);
  const { start, punkte } = punkteJeGebiet(reste);
  const minZahl = E.befestigtMin / (bp * bp);
  for (let nr = 0; nr < reste.zahl; nr++) {
    const a = start[nr], e = start[nr + 1];
    // An welchen Platz grenzt das Stück am meisten?
    const grenzt = new Map();
    for (let t = a; t < e; t++) {
      const p = punkte[t], x = p % W;
      for (const q of [x > 0 ? p - 1 : -1, x + 1 < W ? p + 1 : -1, p - W, p + W]) {
        if (q < 0 || q >= N) continue;
        const s = plaetze.nummer[q];
        if (s >= 0) grenzt.set(s, (grenzt.get(s) || 0) + 1);
      }
    }
    let platz = -1, meist = 0;
    for (const [s, n] of grenzt) if (n > meist) { meist = n; platz = s; }
    let istWeg = false;
    if (e - a >= minZahl) {
      const kasten = [reste.kasten[4 * nr], reste.kasten[4 * nr + 1], reste.kasten[4 * nr + 2], reste.kasten[4 * nr + 3]];
      const form = groessteForm((k) => reste.nummer[k] === nr, kasten, W, H);
      if (form) {
        const m = streifenMasse(vereinfache(form.aussen, { toleranz: 1 }));
        const breite = m.breite * bp, laenge = m.laenge * bp;
        istWeg = breite >= E.wegMinBreite && breite <= E.wegMaxBreite && laenge >= E.wegMinVerhaeltnis * breite;
      }
    }
    if (istWeg) {
      const id = arten.length;
      arten.push("weg");
      kaesten.push([reste.kasten[4 * nr], reste.kasten[4 * nr + 1], reste.kasten[4 * nr + 2], reste.kasten[4 * nr + 3]]);
      for (let t = a; t < e; t++) stueck[punkte[t]] = id;
    } else if (platz >= 0) {
      // zurück an den Platz (sein Kasten wächst mit)
      const kb = kaesten[platz];
      kb[0] = Math.min(kb[0], reste.kasten[4 * nr]);
      kb[1] = Math.min(kb[1], reste.kasten[4 * nr + 1]);
      kb[2] = Math.max(kb[2], reste.kasten[4 * nr + 2]);
      kb[3] = Math.max(kb[3], reste.kasten[4 * nr + 3]);
      for (let t = a; t < e; t++) stueck[punkte[t]] = platz;
    } else if (e - a >= minZahl) {
      // ein eigener kleiner Platz (etwa eine Platte von 1,5 m × 1,5 m)
      const id = arten.length;
      arten.push("platz");
      kaesten.push([reste.kasten[4 * nr], reste.kasten[4 * nr + 1], reste.kasten[4 * nr + 2], reste.kasten[4 * nr + 3]]);
      for (let t = a; t < e; t++) stueck[punkte[t]] = id;
    }
  }
  return { stueck, arten, kaesten, abstand: d2 };
}

// -------------------------------------------------------------------------
// 9. Formen und Umrisse
// -------------------------------------------------------------------------
// Die Formen der Bildpunkte, für die wahr(k) gilt, in einem Kasten
// [x0, x1] × [y0, y1] (einschließlich) – mit einem Bildpunkt Rand, damit
// die Umrisse vollständig sind. Die Ringe kommen in Rasterkoordinaten des
// ganzen Rasters zurück. Rückgabe: [{ aussen, loecher, bildpunkte, punkte }]
// (punkte: die Plätze k der Bildpunkte im ganzen Raster).
export function formenImKasten(wahr, [x0, y0, x1, y1], W, H, { minBildpunkte = 1 } = {}) {
  const ax = Math.max(0, x0 - 1), ay = Math.max(0, y0 - 1);
  const bx = Math.min(W - 1, x1 + 1), by = Math.min(H - 1, y1 + 1);
  const w = bx - ax + 1, h = by - ay + 1;
  const sub = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const o = (ay + y) * W + ax;
    for (let x = 0; x < w; x++) if (wahr(o + x)) sub[y * w + x] = 1;
  }
  const { formen, nummern } = flaechenFormen(sub, w, h, { minBildpunkte });
  const punkte = formen.map(() => []);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = nummern[y * w + x]; if (n >= 0) punkte[n].push((ay + y) * W + ax + x); }
  const schiebe = (ring) => ring.map(([px, py]) => [px + ax, py + ay]);
  return formen.map((f, i) => ({ aussen: schiebe(f.aussen), loecher: f.loecher.map(schiebe), bildpunkte: f.bildpunkte, punkte: punkte[i] }));
}
// Die größte Form im Kasten (oder null).
function groessteForm(wahr, kasten, W, H) {
  const formen = formenImKasten(wahr, kasten, W, H);
  return formen.length ? formen.reduce((a, b) => (b.bildpunkte > a.bildpunkte ? b : a)) : null;
}

// zuschnittFuer(raster, grundstueck, gebaeude) → Zuschnitt oder null
// Das Grundstück (Ringe in UTM oder Objekte mit „ring25832“) ohne die
// Gebäude – als Fläche für polygon-clipping, in örtlichen Metern um die
// Nordwest-Ecke des Rasters (Genauigkeit bei UTM-Zahlen). Ohne Grundstück:
// null (dann wird nur im Raster zugeschnitten – auf einen halben Bildpunkt
// genau). gebaeude darf leer sein.
export function zuschnittFuer(raster, grundstueck, gebaeude = []) {
  const ringe = ringeAus(grundstueck);
  if (!ringe.length) return null;
  const bezug = [raster.west, raster.nord];
  const lokal = (r) => geschlossen(offen(r).map(([o, n]) => [o - bezug[0], n - bezug[1]]));
  let flaeche = polygonClipping.union(...ringe.map((r) => [lokal(r)]));
  const geb = ringeAus(gebaeude);
  if (geb.length && flaeche.length) flaeche = polygonClipping.difference(flaeche, ...geb.map((r) => [lokal(r)]));
  return { bezug, flaeche };
}

// Einen Ring (UTM) auf den Zuschnitt bringen: die Außenringe der
// Schnittfläche (Löcher, die beim Schneiden entstehen könnten, fallen weg –
// sie sind höchstens Bruchteile eines Bildpunkts, weil die Umrisse vorher
// nichts Verbotenes einschließen).
function schneide(ringUtm, zuschnitt) {
  if (!zuschnitt) return [ringUtm];
  const [o0, n0] = zuschnitt.bezug;
  const lokal = geschlossen(offen(ringUtm).map(([o, n]) => [o - o0, n - n0]));
  if (lokal.length < 4) return [];
  const teile = polygonClipping.intersection([lokal], zuschnitt.flaeche);
  return teile.map((poly) => geschlossen(offen(poly[0]).map(([x, y]) => [x + o0, y + n0])));
}

// kappeEcken(ring, max) → Ring mit höchstens max Ecken
// Nur ein Notbehelf nach dem Zuschneiden (das kann ein, zwei Ecken
// hinzufügen): Schneidet der Reihe nach die konvexe Ecke mit dem kleinsten
// Dreieck ab – der Ring wird dabei nur kleiner, bleibt also im Grundstück
// und aus den Gebäuden heraus –, solange er einfach bleibt.
export function kappeEcken(ring, max) {
  let p = offen(ring);
  if (p.length <= max) return geschlossen(p);
  const sinn = Math.sign(flaecheMitVorzeichen(p)) || 1;
  while (p.length > max) {
    const n = p.length;
    const kandidaten = [];
    for (let i = 0; i < n; i++) {
      const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n];
      const kreuz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (kreuz * sinn < 0) continue;
      kandidaten.push([Math.abs(kreuz) / 2, i]);
    }
    kandidaten.sort((u, v) => u[0] - v[0]);
    let weg = -1;
    for (const [, i] of kandidaten) {
      const q = p.filter((_, j) => j !== i);
      if (q.length >= 3 && istEinfach(q)) { weg = i; break; }
    }
    if (weg < 0) break;
    p = p.filter((_, j) => j !== weg);
  }
  return geschlossen(p);
}

// umrisseFuer(form, raster, { frei, zuschnitt, E, minFlaeche, verboten }) →
//   { ringe: [Ring UTM], geteilt, notbehelf }
// Eine Form (Rasterkoordinaten, mit Löchern) → Ringe für den Plan:
// höchstens E.maxEcken Ecken, ohne Loch, ohne durch Verbotenes zu kürzen
// (frei, siehe umriss.js), in UTM, auf den Zuschnitt gebracht.
// verboten: die Maske hinter „frei“ (verbotenMaske). Ist sie da und hat die
// Form Löcher, sind beim Vereinfachen auch die Löcher selbst verboten (bis
// auf ihren Randbildpunkt, siehe freiOhneLoecher).
// teilMin (NEU nach der Prüfung): Wird die Form geteilt (Löcher, mehr als
// 24 Ecken), kann am Rand ein Splitter entstehen (im Test-Garten des
// Luftbild-Nachbaus ein Rasen-Teil von 1,5 m² – kleiner als rasenMin, kam
// trotzdem in Runde 1). Ein Teil unter teilMin wird darum mit einem
// Nachbarteil derselben Form vereint (siehe kleineTeileAnschliessen) – oder
// fällt weg, wenn das nicht geht. Allein vorgeschlagen wird es nie.
export function umrisseFuer(form, raster, { frei = null, zuschnitt = null, E = STANDARD, minFlaeche = 0, verboten = null, teilMin = 0 } = {}) {
  const erg = hoechstensEcken(form, { frei: verboten && form.loecher.length ? freiOhneLoecher(form, verboten, raster) : frei, maxEcken: E.maxEcken, maxAenderung: E.maxAenderung });
  let ringe = [];
  for (const r of erg.ringe) {
    const utm = r.map((q) => raster.zuUtm(q));
    for (const teil of schneide(utm, zuschnitt)) {
      const gekappt = kappeEcken(teil, E.maxEcken);
      if (offen(gekappt).length >= 3 && ringFlaeche(gekappt) > Math.max(minFlaeche, 1e-6)) ringe.push(alsGegenUhrzeiger(gekappt));
    }
  }
  if (ringe.length > 1 && teilMin > 0) ringe = kleineTeileAnschliessen(ringe, teilMin, E.maxEcken);
  return { ringe, geteilt: ringe.length > 1, notbehelf: erg.notbehelf };
}

// kleineTeileAnschliessen(ringe, teilMin, maxEcken) → [Ring]
// Die Teile einer Form (UTM, gegen den Uhrzeiger): Jedes Teil unter teilMin
// (m²) – das kleinste zuerst – wird mit dem größten Nachbarteil vereint, mit
// dem es eine Kante teilt, wenn das Ergebnis EIN einfacher Ring ohne Loch
// ist (Ecken, die dabei auf einer Geraden liegen, fallen weg; hat er dann
// mehr als maxEcken Ecken, werden die kleinsten abgeschnitten wie in
// kappeEcken). Sonst fällt das Teil weg. (Die Teile stoßen an ihren
// Schnittlinien genau aneinander – darum geht das Vereinen ohne Lücke.)
export function kleineTeileAnschliessen(ringe, teilMin, maxEcken) {
  if (ringe.length < 2) return ringe;
  const [o0, n0] = ringe[0][0];
  const lokal = (r) => geschlossen(offen(r).map(([o, n]) => [o - o0, n - n0]));
  const zurueck = (r) => geschlossen(ohneGerade(offen(r)).map(([x, y]) => [x + o0, y + n0]));
  let liste = ringe.map((ring) => ({ ring, flaeche: ringFlaeche(ring) }));
  for (;;) {
    const klein = liste.filter((t) => t.flaeche < teilMin).sort((a, b) => a.flaeche - b.flaeche)[0];
    if (!klein) break;
    let vereint = null;
    for (const nachbar of liste.filter((t) => t !== klein).sort((a, b) => b.flaeche - a.flaeche)) {
      let u;
      try {
        u = polygonClipping.union([lokal(klein.ring)], [lokal(nachbar.ring)]);
      } catch {
        continue;
      }
      if (u.length !== 1 || u[0].length !== 1) continue; // nicht benachbart – oder es entstünde ein Loch
      let ring = alsGegenUhrzeiger(zurueck(u[0][0]));
      // Zu viele Ecken? Dann die kleinsten Ecken abschneiden (kappeEcken – das
      // Teil wird dabei nur kleiner, bleibt also im Grundstück und
      // überlappt kein anderes).
      if (offen(ring).length > maxEcken) ring = alsGegenUhrzeiger(kappeEcken(ring, maxEcken));
      if (offen(ring).length < 3 || offen(ring).length > maxEcken || !istEinfach(ring)) continue;
      vereint = { nachbar, ring };
      break;
    }
    liste = liste.filter((t) => t !== klein);
    if (vereint) liste = liste.map((t) => (t === vereint.nachbar ? { ring: vereint.ring, flaeche: ringFlaeche(vereint.ring) } : t));
  }
  return liste.map((t) => t.ring);
}

// Ecken, die (fast) genau auf der Geraden ihrer Nachbarn liegen, fallen weg –
// sie entstehen, wenn zwei Teile an einer Schnittlinie vereint werden.
function ohneGerade(p) {
  let q = p.slice();
  let weiter = true;
  while (weiter && q.length > 3) {
    weiter = false;
    for (let i = 0; i < q.length && q.length > 3; i++) {
      const a = q[(i + q.length - 1) % q.length], b = q[i], c = q[(i + 1) % q.length];
      const kreuz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      const laenge = Math.hypot(c[0] - a[0], c[1] - a[1]);
      const vor = (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]);
      if (Math.abs(kreuz) <= 1e-7 * Math.max(1, laenge) && vor >= 0) {
        q.splice(i, 1);
        weiter = true;
        i--;
      }
    }
  }
  return q;
}
// freiOhneLoecher(form, verboten, raster) → frei
// Ein Loch, das nicht gefüllt wird (ein Teich, ein Pool, ein Beet im Rasen),
// trennt umriss.js auf: Ein Schnitt durch das Loch macht aus ihm in jedem
// Teil eine Bucht. Beim Vereinfachen darf die Abkürzung dann nicht quer über
// die Bucht laufen – sonst lägen Teile des Teichs unter dem Rasen (gemessen:
// je Teil 21 % des Teichs im Fall „teich“, im Rahmen der erlaubten 3 %
// Formänderung des großen Rasens). Darum sind die Löcher hier verboten wie
// Gebäude – bis auf ihre Randbildpunkte (dort darf der Umriss entlang
// laufen; durch sie gehen die Kanten schräg).
function freiOhneLoecher(form, verboten, R) {
  const W = R.breite, H = R.hoehe;
  const loch = new Uint8Array(W * H);
  fuelleRinge(loch, W, H, form.loecher);
  const v = verboten.slice();
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const k = y * W + x;
      if (!loch[k] || v[k]) continue;
      if (loch[k - 1] && loch[k + 1] && loch[k - W] && loch[k + W] && loch[k - W - 1] && loch[k - W + 1] && loch[k + W - 1] && loch[k + W + 1]) v[k] = 1;
    }
  }
  return freiAusMaske(v, W, H);
}

// UTM-Ringe gegen den Uhrzeiger (wie GeoJSON).
function alsGegenUhrzeiger(ring) {
  const p = offen(ring);
  if (flaecheMitVorzeichen(p) < 0) p.reverse();
  return geschlossen(p);
}

// Die Maske des Verbotenen für „frei“: Gebäude und alles außerhalb des
// Grundstücks (eine Abkürzung soll weder durch ein Gebäude noch hinaus
// führen) – aber nur, was GANZ dort liegt: ohne die Bildpunkte am Rand (die
// Grenze und die Hauswand gehen schräg durch sie hindurch). Sonst müsste
// ein Umriss entlang einer schrägen Grenze jede Treppenstufe des Rasters
// nachfahren und hätte zu viele Ecken (ein schmaler Weg an der Grenze zerfiel
// so in Stücke). Den Rest schneidet der genaue Zuschnitt ab (zuschnittFuer).
export function verbotenMaske(raster, { gebaeude = true } = {}) {
  const W = raster.breite, H = raster.hoehe, N = W * H;
  const draussen = (k) => !raster.imGrund[k] || (gebaeude && raster.gebaeude[k]);
  const v = new Uint8Array(N);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const k = y * W + x;
      if (!draussen(k)) continue;
      let ganz = true;
      for (let dy = -1; dy <= 1 && ganz; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          if (!draussen(yy * W + xx)) { ganz = false; break; }
        }
      }
      if (ganz) v[k] = 1;
    }
  }
  return v;
}

// -------------------------------------------------------------------------
// 10. Sicherheit (zum Ordnen – keine Trefferquote)
// -------------------------------------------------------------------------
// Rasen:     0,45 + 0,4 · (Median-Grün − Schwelle) / 0,15 (höchstens 1)
//            + 0,15, wenn die Schwelle seiner Zone aus zwei klaren Gruppen
//            kam (nicht fest) − 0,15 bei mehr als 30 % Schatten
// Befestigt: 0,4 + 0,3 · (Schwelle − Median-Grün) / 0,15 (höchstens 1)
//            + 0,15, wenn zu 90 % niedriger als 0,2 m − 0,15 bei Kies;
//            höchstens 0,85
// Pool:      0,5 + 0,3, wenn er sein kleinstes Rechteck zu 85 % füllt,
//            + 0,15 bei einem NDVI bis −0,3
// (Die Grenze 0,55 für Winterbild, ohne Infrarot und gemischte Flüge setzt
// flaechenvorschlaege.js – sie ist eine Regel der Prüfung, kein Bildbefund.)
const rund2 = (x) => Math.round(x * 100) / 100;
function sicherheitRasen(medGruen, T, klar, schattenAnteil, E) {
  const S = E.sicherheit;
  let s = 0.45 + 0.4 * begrenze((medGruen - T) / S.bezug, 0, 1);
  if (klar) s += 0.15;
  if (schattenAnteil > S.schattenAnteil) s -= 0.15;
  return rund2(begrenze(s, 0, 1));
}
function sicherheitBefestigt(medGruen, T, flachAnteil, kies, E) {
  let s = 0.4 + 0.3 * begrenze((T - medGruen) / E.sicherheit.bezug, 0, 1);
  if (flachAnteil >= 0.9) s += 0.15;
  if (kies) s -= 0.15;
  return rund2(begrenze(s, 0, 0.85));
}
function sicherheitPool(fuellt, medGruen, mitIR) {
  let s = 0.5;
  if (fuellt >= 0.85) s += 0.3;
  if (mitIR && medGruen <= -0.3) s += 0.15;
  return rund2(begrenze(s, 0, 1));
}

// -------------------------------------------------------------------------
// 11. erkenneFlaechen
// -------------------------------------------------------------------------
// erkenneFlaechen(raster, { jahreszeit, einstellungen, flug, grundstueck,
//                           gebaeude, bekannt, gehoelz, mitMasken })
//   raster       aus analysebild.analyseRaster
//   jahreszeit   "sommer" (Flugdatum Mai bis September), "winter" (sonst)
//                oder "unbekannt" (kein Flugdatum – zählt wie Winter)
//   einstellungen  einzelne Werte statt STANDARD (für Tests und C11)
//   flug         wie ladeAnalysebild es liefert (für die Schwellen je
//                Luftbild-Kachel, siehe zonenFuer)
//   mitMasken    für Tests: dazu die Masken (Rasen, Befestigt, Pool), aus
//                denen die Umrisse entstanden, und (C12) die geprüften
//                Erhebungen der Auto-Regel (erg.autos, siehe autosAlsBoden)
//                samt der Bildpunkte, die sie befestigt hat (masken.autos)
//   grundstueck, gebaeude  dieselben Ringe wie für analyseRaster (UTM oder
//                Objekte mit „ring25832“): für den genauen Zuschnitt. Ohne
//                sie wird nur im Raster zugeschnitten (auf einen halben
//                Bildpunkt genau).
//   bekannt      (NEU C12) { rasen, befestigt, pool, beete }: je Familie die
//                Flächen, die die Nutzerin schon eingezeichnet hat und deren
//                Bildpunkte darum zu keinem Fund dieser Familie gehören –
//                „beete“: die gezeichneten Beete für Befestigtes, mit
//                eigenen Regeln (Abschnitt 7b; aus dem Plan: bekanntAusPlan
//                in flaechenvorschlaege.js). Standard leer – dann genau wie
//                vorher. Die Schwelle verschiebt sich dadurch nie.
//   gehoelz      { linien: [{ punkte, breite }], kreise: [{ mitte, radius }] }
//                in UTM: Hecken, Zäune und Bäume, die schon bekannt sind (die
//                Funde der Höhen-Suche und der Plan; aus gehoelzFuerAutos in
//                flaechenvorschlaege.js). Eine Erhebung, die zu mehr als
//                auto.gehoelzMax darunter liegt, gilt nie als abgestelltes
//                Auto (Abschnitt 5b). Standard: keine – sonst ändert die
//                Option nichts.
// →
//   { rasen: [Fund], befestigt: [Fund], pools: [Fund],
//     schwelle: { wert, trennschaerfe, gruenAnteil, quelle, fest, otsu,
//                 gruppen: { unten, oben, anteilOben } },
//     hinweise: [...], zeitMs }
//   (otsu: die Schwelle nach Otsu, auch wenn die feste gilt; gruppen: das
//   Mittel der beiden Gruppen und der Anteil der oberen – siehe
//   STANDARD.zweiGruppen.)
//   Fund = { typ, ring (UTM, geschlossen, gegen den Uhrzeiger), flaeche (m²),
//            innen: [ost, nord] (ein Punkt im Innern), sicherheit (0 … 1),
//            merkmale: [...] }
//   typ: "rasen", "terrasse", "weg", "stellplatz" oder "pool"
//   merkmale: "schatten", "unter-baum", "kies", "am-haus", "an-grenze",
//             "geteilt"
//   hinweise: "keine-hoehen" (dann nichts), "ohne-infrarot", "kaum-gruen"
//             (dann keine Wege und Plätze), "schwelle-fest", "zu-gross"
// -------------------------------------------------------------------------
// erkenneFlaechenSchritte(raster, { … }) – dasselbe in Schritten
// (Einbau C8): ein Generator, der nach den Vorbereitungen und nach jeder
// Familie (Rasen, Befestigtes) kurz anhält („yield“) und am Ende das
// Ergebnis von erkenneFlaechen zurückgibt. Wer ihn mit Pausen weiterlaufen
// lässt (setTimeout zwischen den Schritten), lässt die Oberfläche
// dazwischen arbeiten – der Rückfall, wenn der Web Worker für Rasen und
// Wege nicht startet (siehe rasenwege.js). Gerechnet wird genau dasselbe;
// erkenneFlaechen lässt ihn ohne Pausen durchlaufen.
export function erkenneFlaechen(raster, optionen) {
  const schritte = erkenneFlaechenSchritte(raster, optionen);
  for (;;) {
    const s = schritte.next();
    if (s.done) return s.value;
  }
}

export function* erkenneFlaechenSchritte(raster, { jahreszeit = "unbekannt", flug = null, einstellungen = {}, grundstueck = null, gebaeude = null, mitMasken = false, bekannt = null, gehoelz = null } = {}) {
  const t0 = performance.now();
  const E = mitStandard(STANDARD, einstellungen);
  // (C12) gleich am Anfang gelesen: Ein Fehler im Programm fällt so auch
  // dann auf, wenn gar nicht gerechnet wird (zu groß, ohne Höhen).
  const bekannteRinge = pruefeBekannt(bekannt);
  const gehoelzUtm = pruefeGehoelz(gehoelz);
  const R = raster;
  const N = R.breite * R.hoehe, bp = R.bildpunkt;
  const quelle = R.gruenQuelle === "ndvi" ? "ndvi" : "exg";
  const SW = E.schwelle[quelle];
  const hinweise = [];
  if (!R.mitInfrarot) hinweise.push("ohne-infrarot");
  const leer = (schwelle) => ({ rasen: [], befestigt: [], pools: [], schwelle, hinweise, zeitMs: performance.now() - t0 });
  if (N > MAX_BILDPUNKTE) {
    hinweise.push("zu-gross");
    return leer({ wert: NaN, trennschaerfe: 0, gruenAnteil: 0, quelle, fest: false });
  }
  if (!R.mitHoehen) {
    hinweise.push("keine-hoehen");
    return leer({ wert: NaN, trennschaerfe: 0, gruenAnteil: 0, quelle, fest: false });
  }
  // --- 3. Schwelle je Zone: Otsu über den Boden in der Sonne, ohne Wasser
  const { zone, liste: zonen } = zonenFuer(R, flug, jahreszeit);
  const probe = new Uint8Array(N);
  for (let k = 0; k < N; k++) {
    if (!R.gueltig[k] || R.gebaeude[k] || !(R.ueberBoden[k] < E.hochAb) || R.schatten[k]) continue;
    if (R.b[k] >= R.r[k] + E.pool.blauUeberRot) continue; // Pool-artig
    if (R.hell[k] < E.teich.hellMax && R.g[k] >= R.b[k] && (R.mitInfrarot ? R.gruen[k] <= E.teich.ndviMax : R.g[k] >= R.r[k] + E.teich.gruenUeberRot && R.gruen[k] < SW.min)) continue; // Teich-artig
    probe[k] = 1 + zone[k];
  }
  const dunkel = dunkelFuer(R, E);
  const jeZone = zonen.map((z, nr) => {
    const sommer = z.jahreszeit === "sommer";
    const otsu = schwelleNachOtsu(R.gruen, zonen.length > 1 ? probe.map((v) => (v === nr + 1 ? 1 : 0)) : probe);
    // Zwei Gruppen: klar getrennt (Trennschärfe) – oder darunter, aber wie
    // „grün und nicht grün“ (siehe STANDARD.zweiGruppen). Sonst die feste
    // Schwelle (Bauplan: im Winter gleich „kaum Grün“ – aber auch ein
    // Wintergarten ganz aus Rasen hat nur eine Gruppe; ob es kaum Grün gibt,
    // sagt der Grün-Anteil). Im April und Oktober die des Sommers (siehe
    // STANDARD.schwelle).
    const zwei = Number.isFinite(otsu.schwelle) && (otsu.trennschaerfe >= E.trennschaerfeMin || wieGruenUndNichtGruen(otsu, SW, E));
    const uebergang = [4, 10].includes(monatVon(z.datum));
    const fest = !zwei;
    const T = zwei ? begrenze(otsu.schwelle, SW.min, SW.max) : sommer || uebergang ? SW.fest : SW.festWinter;
    let gruenZahl = 0, n = 0, imGrund = 0;
    const gruenAb = Math.max(T, SW.gruenMin);
    for (let k = 0; k < N; k++) {
      if (zone[k] === nr && R.imGrund[k]) imGrund++;
      if (probe[k] !== nr + 1) continue;
      n++;
      // Grün zählt nur, wenn es nach Abzug des Dunkelwerts bleibt
      // (STANDARD.rasenInfrarot): Sonst machten dunstige Schatten, die
      // heller als die Schatten-Grenze sind, aus einem Winterbild ohne Rasen
      // eines „mit Grün“.
      if (R.gruen[k] >= gruenAb && gruenNachAbzug(R, k, dunkel, E)) gruenZahl++;
    }
    const gruenAnteil = n ? gruenZahl / n : 0;
    const kaumGruen = !sommer && gruenAnteil < E.gruenAnteilMin;
    return { kachel: z.kachel, jahreszeit: z.jahreszeit, wert: T, trennschaerfe: otsu.trennschaerfe, gruenAnteil, fest, kaumGruen, imGrund, otsu: otsu.schwelle, gruppen: otsu.gruppen };
  });
  // Die Zone unter der Mitte des Grundstücks ist „die“ Schwelle (wie das
  // Flugdatum der Luftbild-Zeile).
  const kasten = kastenDesGrundstuecks(R);
  if (!kasten) return leer({ wert: NaN, trennschaerfe: 0, gruenAnteil: 0, quelle, fest: false });
  const haupt = jeZone[zone[Math.floor((kasten[1] + kasten[3]) / 2) * R.breite + Math.floor((kasten[0] + kasten[2]) / 2)]];
  // Die Hinweise kommen nur aus Zonen, in denen ein Teil des Grundstücks
  // liegt: Der Rand dient nur der Schwelle. (Vorher machte eine Straße im
  // Winterflug am Rand den ganzen Garten „kaum grün“ – ohne Wege und Plätze,
  // obwohl das Grundstück ganz im Sommerbild lag.)
  const imGrundstueck = jeZone.filter((z) => z.imGrund > 0);
  if (imGrundstueck.some((z) => z.fest)) hinweise.push("schwelle-fest");
  if (imGrundstueck.some((z) => z.kaumGruen)) hinweise.push("kaum-gruen");
  const schwelle = { wert: haupt.wert, trennschaerfe: haupt.trennschaerfe, gruenAnteil: haupt.gruenAnteil, quelle, fest: haupt.fest, otsu: haupt.otsu, gruppen: haupt.gruppen };
  if (jeZone.length > 1) schwelle.zonen = jeZone.map(({ kachel, jahreszeit: jz, wert, trennschaerfe, gruenAnteil, fest, kaumGruen: kaum, imGrund, otsu, gruppen }) => ({ kachel, jahreszeit: jz, wert, trennschaerfe, gruenAnteil, fest, kaumGruen: kaum, imGrundstueck: imGrund > 0, otsu, gruppen }));

  // Ab hier nur noch im Grundstück und RAND_AUSSCHNITT_M darum (genug für
  // den Saum und die Rampe des Höhenmodells).
  const randBp = Math.ceil(RAND_AUSSCHNITT_M / bp);
  yield "schwelle";
  return yield* weiterImAusschnitt(ausschnitt(R, kasten[0] - randBp, kasten[1] - randBp, kasten[2] + randBp, kasten[3] + randBp), {
    E, jeZone, zone, R, schwelle, hinweise, t0, grundstueck, gebaeude, mitMasken, bekannteRinge, gehoelz: gehoelzUtm,
  });
}

// Wie weit um das Grundstück herum noch gerechnet wird (m): Saum und Rampe
// schauen 1 m weit, dazu Spiel.
const RAND_AUSSCHNITT_M = 2;

// Schritte 4 bis 11 im Ausschnitt Q (siehe erkenneFlaechen) – mit einem
// Halt („yield“) vor jeder Familie (siehe erkenneFlaechenSchritte).
function* weiterImAusschnitt(Q, { E, jeZone, zone: zoneGanz, R: Rganz, schwelle, hinweise, t0, grundstueck, gebaeude, mitMasken, bekannteRinge, gehoelz }) {
  const R = Q;
  const W = R.breite, H = R.hoehe, N = W * H, bp = R.bildpunkt, m2 = bp * bp;
  const [vx, vy] = R.versatz;
  const schwelleBei = new Float32Array(N), kaumBei = new Uint8Array(N), zone = new Uint8Array(N);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const k = y * W + x, z = zoneGanz[(vy + y) * Rganz.breite + vx + x];
      zone[k] = z;
      schwelleBei[k] = jeZone[z].wert;
      kaumBei[k] = jeZone[z].kaumGruen ? 1 : 0;
    }
  }

  // --- 4.–6. Klassen, Kronen, Glätten ----------------------------------
  const { klasse: roh, farbe, saum } = klassen(R, schwelleBei, E, kaumBei);
  const unterBaum = kronenUeberRasen(R, roh, schwelleBei, E, kaumBei);
  for (let k = 0; k < N; k++) if (unterBaum[k]) roh[k] = RASEN;
  // NEU (C12): Autos im Höhenmodell zählen für das Befestigte als Boden
  const autos = autosAlsBoden(R, roh, farbe, saum, kaumBei, E, gehoelz);
  const klasse = glaette(roh, R.imGrund, W, H);
  kantenNachziehen(klasse, kaumBei, R.schatten, W, H);
  poolKantenNachziehen(klasse, R, W, H);

  const verboten = verbotenMaske(R);
  const frei = freiAusMaske(verboten, W, H);
  const zuschnitt = zuschnittFuer(R, grundstueck, gebaeude);
  // (C12) Was die Nutzerin schon eingezeichnet hat – je Schlüssel eine
  // Maske (oder null). Für die Umrisse einer Familie mit bekannten Flächen
  // gilt ein eigenes „verboten“ und „frei“ (Abschnitt 7b); ohne bekannte
  // Flächen dieselben wie vorher. bekanntFuer: was je Familie herausfällt
  // (bei Befestigtem kommen unten die Beete ohne Sommerbild dazu).
  const bekanntM = bekanntMasken(R, bekannteRinge);
  const bekanntFuer = { rasen: bekanntM.rasen, befestigt: bekanntM.befestigt, pool: bekanntM.pool };
  const fuerUmrisse = (familie) => {
    if (!bekanntFuer[familie]) return { verboten, frei };
    const v = verbotenMitBekannt(R, verboten, bekanntFuer[familie]);
    return { verboten: v, frei: freiAusMaske(v, W, H) };
  };

  // --- 7. Rasen: Löcher füllen ------------------------------------------
  const rasenM = new Uint8Array(N);
  for (let k = 0; k < N; k++) if (klasse[k] === RASEN) rasenM[k] = 1;
  fuelleLoecher(rasenM, W, H, bp, (s) => {
    if (s.anteil((k) => R.gebaeude[k]) > 0) return false; // nie über ein Gebäude
    // Sieht das Loch zu einem guten Teil wie kahle Erde aus, ist es ein Beet
    // (bepflanzt, mit Lücken) – das wird nie gefüllt (keine Beete
    // vorschlagen). Rauschen, ein Gully oder ein Kübel haben keine Erde.
    if (s.anteil((k) => farbe[k] === ERDE) >= E.beetErdeAnteil) return false;
    if (s.flaeche <= E.lochFuellenRasen) return true;
    // nur wegen der Höhe unklar, im Luftbild aber Rasen (Zelt, Trampolin) –
    // und so hoch wie ein Zelt, nicht wie ein Staudenbeet (siehe STANDARD)
    return s.flaeche <= E.hoehenLochMax && s.anteil((k) => farbe[k] === RASEN) >= E.farbAnteilMin && s.median((k) => R.ueberBoden[k]) >= E.hoehenLochHoehe;
  });
  // --- 7. Befestigt: Löcher füllen --------------------------------------
  const befM = new Uint8Array(N);
  for (let k = 0; k < N; k++) if (klasse[k] === BEFESTIGT) befM[k] = 1;
  // (C12, nach der Prüfung) Wie es vor dem Füllen war – für die gezeichneten
  // Beete (beeteFuerBefestigt, Regel 0); nur mit Beeten gebraucht.
  const befRoh = bekannteRinge.beete.length ? befM.slice() : null;
  // Was erst die Auto-Regel befestigt hat (Abschnitt 5b), zählt hier wie ein
  // gefülltes Loch: Dort stand beim Höhenflug etwas – ohne die Regel wäre es
  // „unklar“ und gehörte zum gezeichneten Beet. So bleibt es: Ein Auto, das
  // im Höhenmodell in ein Beet ragt (oder sein Saum), macht aus dem Beet
  // kein Pflaster; für die Beete ändert die Auto-Regel nichts.
  if (befRoh) for (let k = 0; k < N; k++) if (autos.umgestellt[k]) befRoh[k] = 0;
  fuelleLoecher(befM, W, H, bp, (s) => {
    if (s.anteil((k) => R.gebaeude[k]) > 0) return false;
    if (s.flaeche <= E.lochFuellenBefestigt) return true;
    // ein Pool in der Terrasse: Er liegt im Plan oben (Rang 3 > 2) – die
    // Terrasse geht darunter durch (Entscheidung aus der Bauplan-Prüfung)
    if (s.anteil((k) => klasse[k] === POOL) >= 0.5) return true;
    // nur wegen der Höhe unklar, im Luftbild aber Pflaster (Auto, Zelt)
    // C12, nach der Prüfung: ohne Grenze nach oben (die Höhe sperrt nie,
    // Bauplan 1.2/1). Das Höhenmodell ist ein Sommerflug – darin stehen auch
    // Sonnenschirme, Pavillons und Transporter, die im Luftbild längst weg
    // sind; mit einer Grenze (Median höchstens 1,8 m) bekam die Terrasse
    // dort Löcher und zerfiel in Stücke. Bekannte Grenze: Ein Schuppen oder
    // Container mit grauem Dach, ganz von Pflaster umgeben, wird mitgefüllt
    // (im Plan liegt ein Gartenhaus darüber – Rang 4 > 2; Bauplan 8.11).
    return s.flaeche <= E.hoehenLochMax && s.anteil((k) => farbe[k] === BEFESTIGT) >= E.farbAnteilMin && s.median((k) => R.ueberBoden[k]) >= E.hoehenLochHoehe;
  });
  // --- Pools: kleine Löcher füllen --------------------------------------
  const poolM = new Uint8Array(N);
  for (let k = 0; k < N; k++) if (klasse[k] === POOL) poolM[k] = 1;
  fuelleLoecher(poolM, W, H, bp, (s) => s.flaeche <= E.lochFuellenPool && s.anteil((k) => R.gebaeude[k]) === 0);

  // --- 7b. Was schon eingezeichnet ist (C12) ----------------------------
  // Erst NACH dem Füllen der Löcher (siehe Abschnitt 7b): Die Bildpunkte
  // unter den bekannten Flächen gehören zu keinem Fund ihrer Familie. (Ohne
  // bekannte Flächen ändert sich hier nichts.)
  nimmHeraus(rasenM, bekanntM.rasen);
  nimmHeraus(befM, bekanntM.befestigt);
  nimmHeraus(poolM, bekanntM.pool);
  // Die gezeichneten Beete für Befestigtes (NEU nach der Prüfung von C12):
  // keine gefüllten Löcher darin, sonst nur ohne Sommerbild und mit
  // nachgezogener Kante am Pflaster (beeteFuerBefestigt).
  if (bekanntM.beete) {
    const ohneSommer = new Uint8Array(N);
    for (let k = 0; k < N; k++) if (jeZone[zone[k]].jahreszeit !== "sommer") ohneSommer[k] = 1;
    const ausBeeten = beeteFuerBefestigt(R, befM, befRoh, bekanntM.beete, ohneSommer, E);
    if (ausBeeten) {
      nimmHeraus(befM, ausBeeten);
      if (bekanntM.befestigt) for (let k = 0; k < N; k++) if (bekanntM.befestigt[k]) ausBeeten[k] = 1;
      bekanntFuer.befestigt = ausBeeten;
    }
  }

  const funde = { rasen: [], befestigt: [], pools: [] };
  yield "klassen";

  // --- Rasen: Formen → Umrisse ------------------------------------------
  {
    const { verboten: verbotenR, frei: freiR } = fuerUmrisse("rasen");
    const { formen, nummern } = flaechenFormen(rasenM, W, H, { minBildpunkte: Math.ceil(E.rasenMin / m2) });
    const jeForm = formen.map(() => ({ gruen: [], schatten: 0, unterBaum: 0, schwelle: 0, zonen: new Map() }));
    for (let k = 0; k < N; k++) {
      const n = nummern[k];
      if (n < 0) continue;
      const s = jeForm[n];
      s.schwelle += schwelleBei[k];
      s.zonen.set(zone[k], (s.zonen.get(zone[k]) || 0) + 1);
      if (klasse[k] === RASEN && !unterBaum[k]) s.gruen.push(R.gruen[k]);
      if (R.schatten[k]) s.schatten++;
      if (unterBaum[k]) s.unterBaum++;
    }
    // Die Formen der Größe nach – sind maxFunde Teile da, ist Schluss.
    const folge = formen.map((_, i) => i).sort((a, b) => formen[b].bildpunkte - formen[a].bildpunkte || a - b);
    for (const i of folge) {
      if (funde.rasen.length >= E.maxFunde) break;
      const form = formen[i];
      const st = jeForm[i];
      const med = median(st.gruen);
      const schattenAnteil = st.schatten / form.bildpunkte;
      const Tf = st.schwelle / form.bildpunkte;
      // Die Zone (Luftbild-Kachel) der Form: die, in der die meisten ihrer
      // Bildpunkte liegen. (Vorher stand hier die Zone des ersten
      // Bildpunkts des Ausschnitts – bei zwei Flügen oft die falsche.)
      let zoneDerForm = 0, meist = -1;
      for (const [z, n] of st.zonen) if (n > meist) { meist = n; zoneDerForm = z; }
      const klar = !jeZone[zoneDerForm].fest;
      const sicherheit = sicherheitRasen(Number.isFinite(med) ? med : Tf, Tf, klar, schattenAnteil, E);
      const merkmale = [];
      if (schattenAnteil > E.sicherheit.schattenAnteil) merkmale.push("schatten");
      if (st.unterBaum * m2 >= 1) merkmale.push("unter-baum");
      const { ringe, geteilt } = umrisseFuer(form, R, { frei: freiR, zuschnitt, E, minFlaeche: E.rasenMin / 4, verboten: verbotenR, teilMin: E.rasenMin });
      for (const ring of ringe) funde.rasen.push(fund("rasen", ring, sicherheit, geteilt ? [...merkmale, "geteilt"] : merkmale));
    }
  }

  yield "rasen";

  // --- 8. Befestigt: zerlegen, Typ, Umrisse -----------------------------
  // (Bei „kaum Grün“ ist dort nichts befestigt – siehe klassen.)
  {
    const { verboten: verbotenB, frei: freiB } = fuerUmrisse("befestigt");
    const { stueck, arten, kaesten, abstand: innen } = zerlegeBefestigt(befM, W, H, bp, E);
    // Abstände zur Grundstücksgrenze und zu Gebäuden (für Stellplatz und
    // „am Haus“) – nur, wenn es etwas Befestigtes gibt.
    const aussen = new Uint8Array(N);
    for (let k = 0; k < N; k++) aussen[k] = R.imGrund[k] ? 0 : 1;
    const zurGrenze = arten.length ? abstandsQuadrate(aussen, W, H) : null;
    const zumHaus = arten.length ? abstandsQuadrate(R.gebaeude, W, H) : null;
    const streuung = arten.length ? streuungImBefestigten(R, klasse, W, H) : null;
    const grenzBp = E.stellplatz.grenzAbstandM / bp + 0.5;
    const querBp = E.stellplatz.querAbstandM / bp + 0.5;
    const hausBp = E.amHausM / bp + 0.5;
    // Die Stücke der Größe nach – sind maxFunde da, ist Schluss.
    const groesseJe = new Int32Array(arten.length);
    for (let k = 0; k < N; k++) if (stueck[k] >= 0) groesseJe[stueck[k]]++;
    const folge = arten.map((_, id) => id).sort((a, b) => groesseJe[b] - groesseJe[a] || a - b);
    for (const id of folge) {
      if (funde.befestigt.length >= E.maxFunde) break;
      const formen = formenImKasten((k) => stueck[k] === id, kaesten[id], W, H, { minBildpunkte: Math.ceil(E.befestigtMin / m2) });
      for (const form of formen) {
        let nGrenze = 0, nahHaus = false, flach = 0, kiesZahl = 0, kiesAlle = 0, innenMax = 0;
        const gruen = [];
        let schwelleSumme = 0;
        const richtungen = []; // Richtung zur Grenze (Grad) der Bildpunkte bis querAbstandM davor
        for (const k of form.punkte) {
          schwelleSumme += schwelleBei[k];
          if (innen[k] > innenMax) innenMax = innen[k];
          if (zurGrenze[k] <= grenzBp * grenzBp) nGrenze++;
          if (zurGrenze[k] <= querBp * querBp) {
            const w = richtungZurGrenze(zurGrenze, k, W, H);
            if (w === w) richtungen.push(w);
          }
          if (zumHaus[k] <= hausBp * hausBp) nahHaus = true;
          if (R.ueberBoden[k] < 0.2) flach++;
          if (klasse[k] === BEFESTIGT) gruen.push(R.gruen[k]);
          if (streuung[k] >= 0) {
            kiesAlle++;
            const r = R.r[k], g = R.g[k], b = R.b[k];
            const max = Math.max(r, g, b), min = Math.min(r, g, b);
            if (R.hell[k] >= E.kies.hellMin && (max > 0 ? (max - min) / max : 0) <= E.kies.saettigungMax && streuung[k] >= E.kies.streuungMin) kiesZahl++;
          }
        }
        const n = form.bildpunkte;
        const kies = kiesAlle > 0 && kiesZahl >= E.kies.anteilMin * kiesAlle;
        const flaecheM2 = n * m2;
        const masse = streifenMasse(vereinfache(form.aussen, { toleranz: 1 }));
        // Schmaler als wegMinBreite ist eine Fuge oder Kante (etwa der Rand
        // eines Dachs, wo das Höhenmodell schon halb hoch ist) – kein Vorschlag.
        if (masse.breite * bp < E.wegMinBreite) continue;
        let typ = "terrasse";
        const merkmale = [];
        if (arten[id] === "weg") typ = "weg";
        else {
          const grenzLaenge = (nGrenze * m2) / E.stellplatz.grenzAbstandM;
          const breite = 2 * Math.max(0, Math.sqrt(innenMax) - 0.5) * bp;
          const quer = istQuer(richtungen, (E.stellplatz.querLaengeM * E.stellplatz.querAbstandM) / m2, E.stellplatz.querWinkel);
          if (flaecheM2 >= E.stellplatz.minFlaeche && breite >= E.stellplatz.minBreite && grenzLaenge >= E.stellplatz.grenzLaengeM && !quer) {
            typ = "stellplatz";
            merkmale.push("an-grenze");
          } else if (nahHaus) merkmale.push("am-haus");
        }
        if (kies) merkmale.push("kies");
        const med = median(gruen);
        const Tf = schwelleSumme / n;
        const sicherheit = sicherheitBefestigt(Number.isFinite(med) ? med : Tf - E.randAbstand, Tf, flach / n, kies, E);
        const { ringe, geteilt } = umrisseFuer(form, R, { frei: freiB, zuschnitt, E, minFlaeche: E.befestigtMin / 4, verboten: verbotenB, teilMin: E.befestigtMin });
        for (const ring of ringe) funde.befestigt.push(fund(typ, ring, sicherheit, geteilt ? [...merkmale, "geteilt"] : merkmale));
      }
    }
  }

  yield "befestigt";

  // --- Pools -------------------------------------------------------------
  {
    const { verboten: verbotenP, frei: freiP } = fuerUmrisse("pool");
    const { formen, nummern } = flaechenFormen(poolM, W, H, { minBildpunkte: Math.ceil(E.poolMin / m2) });
    const gruen = formen.map(() => []);
    for (let k = 0; k < N; k++) if (nummern[k] >= 0 && klasse[k] === POOL) gruen[nummern[k]].push(R.gruen[k]);
    const folge = formen.map((_, i) => i).sort((a, b) => formen[b].bildpunkte - formen[a].bildpunkte || a - b);
    for (const i of folge) {
      if (funde.pools.length >= E.maxFunde) break;
      const form = formen[i];
      const { ringe, geteilt } = umrisseFuer(form, R, { frei: freiP, zuschnitt, E, minFlaeche: E.poolMin / 4, verboten: verbotenP, teilMin: E.poolMin });
      for (const ring of ringe) {
        const rechteck = kleinstesRechteck(offen(ring));
        const fuellt = rechteck && rechteck.flaeche > 0 ? ringFlaeche(ring) / rechteck.flaeche : 0;
        const sicherheit = sicherheitPool(fuellt, median(gruen[i]), R.mitInfrarot);
        funde.pools.push(fund("pool", ring, sicherheit, geteilt ? ["geteilt"] : []));
      }
    }
  }

  // Ordnen (größte zuerst) und begrenzen – je Familie (siehe maxFunde).
  for (const art of Object.keys(funde)) funde[art] = funde[art].sort((a, b) => b.flaeche - a.flaeche).slice(0, E.maxFunde);
  const erg = { ...funde, schwelle, hinweise, zeitMs: performance.now() - t0 };
  // Für Tests: die Masken, aus denen die Umrisse entstanden (nach dem Füllen
  // der Löcher), im Ausschnitt Q (mit zuPixel/zuUtm).
  // (C12: dazu die Masken der bekannten Flächen je Familie, null ohne – bei
  // Befestigtem samt den Beeten, die herausfielen –, die Erhebungen, die auf
  // „Auto“ geprüft wurden, und wo die Auto-Regel befestigt hat, siehe
  // autosAlsBoden.)
  if (mitMasken) {
    erg.masken = { raster: Q, rasen: rasenM, befestigt: befM, pool: poolM, bekannt: bekanntFuer, autos: autos.umgestellt };
    erg.autos = autos.liste;
  }
  return erg;
}

// Ein Fund aus einem Ring (UTM).
function fund(typ, ring, sicherheit, merkmale) {
  return { typ, ring, flaeche: ringFlaeche(ring), innen: innenpunkt(ring), sicherheit, merkmale: [...new Set(merkmale)] };
}

// In welcher Richtung liegt die nächste Grundstücksgrenze? Winkel in Grad
// (0 = Osten, 90 = Norden), aus dem Gefälle der Abstände zur Grenze
// (abstand: quadrierte Abstände zum Äußeren) – oder NaN.
function richtungZurGrenze(abstand, k, W, H) {
  const x = k % W, y = (k - x) / W;
  if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) return NaN;
  const d = (q) => Math.sqrt(abstand[q]);
  const gx = d(k + 1) - d(k - 1), gy = d(k + W) - d(k - W);
  if (!gx && !gy) return NaN;
  // Zur Grenze hin heißt: gegen das Gefälle. Raster-y zeigt nach Süden.
  return (Math.atan2(gy, -gx) * 180) / Math.PI;
}

// Reicht eine Fläche an zwei gegenüberliegenden Seiten bis an die Grenze?
// richtungen: je Bildpunkt nahe der Grenze die Richtung zu ihr (Grad).
// Gegenüber heißt: mindestens winkel Grad auseinander; je Seite mindestens
// minZahl Bildpunkte (eine Seite sind die Bildpunkte, deren Richtung
// höchstens 30° voneinander abweicht).
function istQuer(richtungen, minZahl, winkel) {
  const n = richtungen.length;
  if (n < 2 * minZahl) return false;
  const abstandGrad = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
  for (let i = 0; i < n; i += Math.max(1, Math.floor(n / 64))) {
    let hier = 0, gegen = 0;
    for (let j = 0; j < n; j++) {
      const d = abstandGrad(richtungen[i], richtungen[j]);
      if (d <= 30) hier++;
      else if (d >= winkel) gegen++;
    }
    if (hier >= minZahl && gegen >= minZahl) return true;
  }
  return false;
}

// Streuung der Helligkeit in 3 × 3 Bildpunkten – nur wo alle neun
// befestigt sind (an Kanten streut alles); sonst −1.
function streuungImBefestigten(R, klasse, W, H) {
  const N = W * H, aus = new Float32Array(N).fill(-1);
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const k = y * W + x;
      if (klasse[k] !== BEFESTIGT) continue;
      let s = 0, s2 = 0, alle = true;
      for (let dy = -1; dy <= 1 && alle; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const q = k + dy * W + dx;
          if (klasse[q] !== BEFESTIGT) { alle = false; break; }
          const v = R.hell[q];
          s += v;
          s2 += v * v;
        }
      }
      if (!alle) continue;
      const m = s / 9;
      aus[k] = Math.sqrt(Math.max(0, s2 / 9 - m * m));
    }
  }
  return aus;
}
