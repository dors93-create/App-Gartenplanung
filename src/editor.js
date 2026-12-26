// =========================================================================
// Grünriss – Objekt-Editor (Schritt 3a)
// -------------------------------------------------------------------------
// Nach der Grundstücksauswahl erfasst die Nutzer:in hier ihren Garten:
//
//   Flächen (Haus, Terrasse, Rasen, Weg, Beet):
//     - "Frei zeichnen": Ecken nacheinander antippen, dann "Fläche fertig".
//     - "Rechteck": zwei gegenüberliegende Ecken antippen.
//     Über Kreuz angetippte Ecken werden dabei der Reihe nach verbunden.
//     - "Zauberstab" (Fahrplan-Schritt 4): in die Fläche tippen – Grünriss
//       fährt ihren Rand im Luftbild nach und zeigt ihn gestrichelt;
//       „Kleiner“ / „Größer“, dann „Übernehmen“ (siehe „Der Zauberstab“).
//   Bäume: als Kreis. Jeder Tipp setzt einen Baum – so lange, bis „Fertig“
//     gedrückt wird. Der nächste Baum bekommt die Größe des letzten.
//     Ein Nachbarbaum (seine Krone ragt vom Nachbarn herein) ist ein Kreis
//     wie der Baum, nur heller und gestrichelt; aus einem Baum wird er beim
//     Bearbeiten in der Zeile „Typ“.
//   Linien (Zaun, Hecke): Punkte nacheinander antippen, dann "Linie fertig".
//     Ein Zaun ist ein dünner Strich, eine Hecke ein Band – so breit, wie sie
//     wirklich ist (siehe „Hecken in echter Breite“).
//
//   Bearbeiten: Objekt antippen -> es erscheinen ziehbare Griffe.
//     - Ecken verschieben (Flächen, Linien), Radius ziehen (Bäume), ganzes
//       Objekt an seinem Etikett verschieben, am runden Pfeil-Griff drehen
//       (Flächen). Ein Rechteck bleibt dabei ein Rechteck.
//     - An den kleinen Punkten zwischen zwei Ecken zieht man eine neue Ecke
//       heraus; eine angetippte Ecke entfernt „Ecke löschen“.
//     - Am runden Griff mit dem Doppelpfeil neben einer Hecke zieht man sie
//       breiter oder schmaler.
//     - Typ und Name stehen in einer eigenen Zeile der Werkzeugleiste.
//     - "Löschen" (rot) entfernt das Objekt.
//
//   Rest-Rasen: „Restfläche als Rasen“ legt einen Rasen an, der den freien
//   Teil des Grundstücks füllt und sich nach jeder Änderung selbst anpasst.
//   Er hat deshalb keine Griffe.
//
//   „Automatisch erfassen“ (im leeren Plan) übernimmt die amtlichen Gebäude
//   aus dem Kataster – mit ihrer Art (Haus, Garage, Carport, Überdachung,
//   Gartenhaus) und ihrer Herkunft (siehe bestand.js). Dann sucht es im
//   Höhenmodell Bäume, Hecken und Gartenhäuser (hoehen.js, erkennung.js) –
//   sie kommen als Vorschläge, nicht gleich in den Plan (siehe „Vorschläge
//   prüfen“). „Automatisch ergänzen“ (im Plan mit Objekten) sucht dasselbe
//   noch einmal und schlägt nur vor, was weder im Plan steckt noch schon
//   beantwortet ist – auch Gebäude des Katasters, die im Plan fehlen. Der
//   Rest des Grundstücks bleibt „noch offen“: Ob dort Rasen, eine Einfahrt
//   oder eine Terrasse liegt, weiß weder das Kataster noch das Höhenmodell.
//
//   Rückgängig / Wiederholen: Jede Änderung am Plan lässt sich zurücknehmen
//   (zwei runde Knöpfe über der Werkzeugleiste, am Rechner auch Strg + Z und
//   Strg + Y). Den Verlauf führt verlauf.js.
//
//   Vorschläge prüfen: Was die automatische Bestandsaufnahme findet (Bäume,
//   Hecken, Gartenhäuser aus dem Höhenmodell, Gebäude aus dem Kataster),
//   wartet als Vorschlag im Garten, bis es geprüft ist (vorschlaege.js). Es
//   zählt vorher nirgends mit. „Vorschläge prüfen“ zeigt die Vorschläge
//   gestrichelt und nummeriert auf der Karte und an Stelle der Leiste die
//   Prüf-Karte (vorschlagkarte.js) mit „Stimmt · Ändern · Gibt es nicht“;
//   den Ablauf rechnet pruefung.js. Jede Antwort ist ein Schritt für
//   „Rückgängig“, „Alle übernehmen“ ebenso.
//
//   Rasen und Wege (Fahrplan-Schritt 4, „Teil B“): Dieselbe Suche findet im
//   aktuellen Luftbild auch Rasen, Terrassen, Wege, Stellplätze und Pools
//   (flaechenvorschlaege.js; gerechnet im Hintergrund, rasenwege.js und
//   hintergrund.js). Auch sie kommen als Vorschläge – geprüft nach den
//   Bäumen und Hecken („Teil A“), auf dem aktuellen Luftbild, nicht auf
//   dem Sommerbild. Beide Teile laufen durch dieselbe Prüf-Karte (siehe
//   TEILE).
//
//   Flächenbilanz: Oben zeigt eine Karte, wie sich das Grundstück aufteilt
//   (bebaut, befestigt, Wasser, Grün, noch offen) – immer auf aktuellem Stand.
//   Gerechnet wird beides in bilanz.js, angezeigt wird die Bilanz von
//   bilanzkarte.js.
//
//   Plan ansehen (Fahrplan-Schritt 3): In Ruhe öffnet „Plan ansehen“ (hinter
//   „Schließen“) das Blatt mit dem Bestandsplan – über main.js, gezeichnet
//   von planansicht.js. Es zeigt den Plan so, wie er gerade im Editor ist.
//   Solange das Blatt offen ist, wirken die Tasten des Editors nicht;
//   danach ist der Editor unverändert.
//
// Die Griffe sind native, ziehbare MapLibre-Marker – das funktioniert
// zuverlässig auf Touch (Handy) und Maus.
//
// Alles wird lokal im Browser gespeichert – als Teil des „Gartens“, zu dem
// der Plan gehört (siehe gaerten.js).
// Die spätere automatische Bestandsaufnahme (3b) befüllt dasselbe Modell.
// =========================================================================

import maplibregl from "maplibre-gl";
import polygonClipping from "polygon-clipping";
// Die automatische Bestandsaufnahme: Gebäude aus dem Kataster, Höhen aus
// dem Höhenmodell und was darin zu erkennen ist (Bäume, Hecken,
// Gartenhäuser).
import { holeGebaeude } from "./bestand.js";
import { HoehenFehler, RAND_M, ladeHoehen, standAlsDatum } from "./hoehen.js";
import { erkenne, warumLeer } from "./erkennung.js";
// Die Ablage einer Sitzung (Fahrplan-Schritt 4): Höhen und Luftbild zum
// Rechnen je Garten nur einmal holen (siehe „Die Ablage der Sitzung“) –
// und für den Zauberstab, ob das Grundstück nicht zu groß für ihn ist
// (rahmenFuerBild).
import { AnalyseFehler, ladeAnalysebild, neueAblage, rahmenFuerBild, schluesselFuer } from "./analysebild.js";
// Der Zauberstab (Fahrplan-Schritt 4): seine kleinste Fläche (zauberstab.js).
// Gerechnet wird er im Hintergrund (neuerZauberRechner in hintergrund.js,
// weiter unten eingebunden); seine Texte und Helfer stehen in
// flaechenvorschlaege.js (dort alle Texte von „Rasen und Wege“, auch die des
// Zauberstabs – weiter unten als FV eingebunden).
import { STANDARD as ZAUBERSTAB_STANDARD } from "./zauberstab.js";
import { speichereGarten } from "./gaerten.js";
// Objekt-Typen (Name, Art, Farben) und ihre Stapelfolge („rang“).
import { TYPEN, gruppeVon, heckenBreite, istBekannterTyp, istHecke, rangVon, typNameVon } from "./typen.js";
// Rest-Rasen: freie Fläche berechnen, nachführen, ältere Gärten umstellen.
import {
  freieFlaeche,
  istRestRasen,
  mitAktuellemRestRasen,
  mitEinemRestRasen,
} from "./bilanz.js";
// Die Karte mit der Flächenbilanz (oben, solange der Editor offen ist).
import { initBilanzKarte } from "./bilanzkarte.js";
// „Rückgängig“ und „Wiederholen“: merkt sich die Stände des Plans.
import { neuerVerlauf } from "./verlauf.js";
// Zahlen und Namen auf den Etiketten: „6,4 m“, „1.234 m²“, ein langer Name
// gekürzt auf 20 ganze Zeichen („Kräuterspirale am S…“; ein Emoji zählt als
// ein Zeichen, auch eine Flagge). Dieselben Regeln gelten auf dem Blatt
// „Plan ansehen“ – darum stehen sie an einer Stelle (beschriftung.js, dort
// auch ETIKETT_NAME_MAX und ganzeZeichen).
import { fMeter, fQm, kurzName } from "./beschriftung.js";
// Längen und Flächen messen – in UTM-Metern, wie das Kataster.
import {
  abstandMeter,
  kreisRing,
  linienLaenge,
  linienMitte,
  meterJeGrad,
  nachLngLat,
  nachUtm,
  objektFlaeche,
  radiusPunkt,
  ringFlaeche,
  ringMitte,
  teilstuecke,
} from "./messen.js";
// Die Vorschläge der automatischen Bestandsaufnahme: Texte und Regeln …
import {
  KNOEPFE,
  LAENGSTE_TEXTE,
  LEISTE,
  OFFEN_MAX,
  ausErkennung,
  ausKataster,
  etikett,
  ordne,
} from "./vorschlaege.js";
// … und als ganzer Baustein (Teil A der Prüfung, siehe TEILE) …
import * as V from "./vorschlaege.js";
// … die Vorschläge für Rasen und Wege aus dem Luftbild (Fahrplan-Schritt 4,
// Teil B – dieselben Namen wie vorschlaege.js) und ihre Kette, die im
// Hintergrund rechnet (Web Worker, sonst in Häppchen) …
import * as FV from "./flaechenvorschlaege.js";
import { gitterKurz } from "./rasenwege.js";
// (Im Hintergrund rechnet auch der Zauberstab – neuerZauberRechner.)
import { neuerZauberRechner, rechneImHintergrund } from "./hintergrund.js";
// … der Ablauf ihrer Prüfung (nur das Rechnen; je Teil mit seinem Baustein,
// siehe pruefungMit) …
import { handAenderungen, pruefungMit } from "./pruefung.js";
// … und die Prüf-Karte, die an Stelle der Leiste steht.
import { initVorschlagKarte, messeFassungen } from "./vorschlagkarte.js";
// Formen verändern: drehen, Rechtecke aufziehen und ziehen, Ecken entwirren;
// ob ein Tipp nah an der ersten Ecke eine Fläche schließt.
import {
  drehe,
  entwirre,
  ERSTE_ECKE_SICHER_PX,
  ersteEckeTipp,
  istRechteck,
  rechteckAus,
  richtung,
  schliesstRundum,
  zieheHeckenBreite,
  zieheRechteckEcke,
} from "./formen.js";

const BAUM_RADIUS = 3; // Standard-Radius eines neuen Baums in Metern

// So weit (Bildpunkte) steht der Dreh-Griff über dem höchsten Punkt einer
// Fläche.
const DREH_ABSTAND_PX = 44;

// Beim ausgewählten Objekt stehen die Seitenlängen NEBEN den Seiten (außen),
// damit die kleinen Punkte zum Einfügen einer Ecke frei bleiben – mit so viel
// Lücke (Bildpunkte) dazwischen. Ebenso weit steht bei einer Linie das
// Etikett, an dem man sie verschiebt, neben ihrer Mitte.
const ETIKETT_ABSTAND_PX = 6;
const PILLE_ABSTAND_PX = 12;

// Beispiele im leeren Namensfeld – je nach Art des Objekts.
const NAMENS_BEISPIEL = { flaeche: "Kräuterbeet", kreis: "Apfelbaum", linie: "Thujahecke" };

// So nah (Bildpunkte) muss ein Tipp an einer Linie liegen, um sie zu treffen.
// Linien sind schmal; mit dem Finger trifft man sie selten genau. Liegt der
// Tipp dabei auf einer anderen Fläche (etwa einem Beet oder Baum neben dem
// Zaun), gewinnt die Linie nur, wenn er sie fast genau trifft
// (LINIE_GENAU_PX). Bei einer Hecke trifft jeder Tipp auf ihr Band; beide
// Abstände zählen ab dem Rand des Bands.
const LINIEN_TREFFER_PX = 10;
const LINIE_GENAU_PX = 4;

// Hecken in echter Breite (Rückmeldung der Nutzerin, 25.12.2026): Eine Hecke
// ist auf der Karte ein Band, so breit, wie sie wirklich ist (heckenBreite in
// typen.js, in Metern) – aber nie schmaler als HECKE_MIN_PX Bildpunkte, damit
// man sie auch von weitem sieht. Ist sie ausgewählt, steht neben ihr ein Griff
// für die Breite: ein runder Knopf mit einem Doppelpfeil, BREITE_GRIFF_PX groß
// (wie in style.css) und BREITE_ABSTAND_PX neben dem Rand des Bands – so liegt
// er auch am Handy weder auf den Ecken noch auf den kleinen Punkten dazwischen
// (die sitzen auf der Mittellinie) und lässt sich gut greifen.
const HECKE_MIN_PX = 5;
const BREITE_GRIFF_PX = 30;
const BREITE_ABSTAND_PX = 34;
// Die Karte kennt nur Bildpunkte. Jede Hecke bringt deshalb mit, wie breit sie
// bei dieser Zoomstufe wäre („band“, siehe alsFeature) – je Stufe mehr ist es
// doppelt so viel (siehe bandBreite).
const BAND_ZOOM = 20;

// Ein Tipp (fast) an derselben Stelle wie der zuletzt gesetzte Punkt oder
// Baum zählt nicht. Sonst lägen nach einem versehentlichen Doppeltipp zwei
// Ecken oder zwei Bäume übereinander:
//   - höchstens GLEICHE_STELLE_PX Bildpunkte daneben: immer (zwei gleiche
//     Ecken ergäben keine Seite, ein Rechteck aus zwei gleichen Ecken keine
//     Fläche, zwei gleiche Bäume sähen aus wie einer). Wer so nah daneben
//     nicht aus Versehen, sondern mit Absicht tippt (für eine sehr schmale
//     Fläche), bekommt einen Hinweis: vorher hineinzoomen.
//   - nur beim Setzen von Bäumen außerdem: höchstens DOPPELTIPP_PX daneben
//     und gleich danach (innerhalb von DOPPELTIPP_MS Millisekunden) – das war
//     ein Doppeltipp, bei dem der Finger etwas verrutscht ist. Beides ist eng
//     gefasst: Wer zügig eine Reihe Bäume oder Sträucher setzt (am Handy
//     liegen 2 m nur gut 16 Bildpunkte auseinander), soll keinen verlieren.
//     Für Ecken gilt diese Regel gar nicht: Wer zügig eine kleine Fläche
//     zeichnet, setzt zwei Ecken auch einmal kurz nacheinander und nah
//     beieinander – beide sollen zählen. (Eine versehentliche zweite Ecke
//     nimmt „Punkt zurück“ wieder weg; ein doppelter Baum dagegen sähe aus
//     wie einer.)
// Gilt ein schneller zweiter Tipp beim Setzen von Bäumen als Doppeltipp,
// obwohl er ein Stück neben dem eben gesetzten Baum lag, sagt die Leiste das
// (HINWEIS_DOPPELTIPP_BAUM) – vielleicht war ja der nächste Baum einer sehr
// dichten Reihe gemeint.
const GLEICHE_STELLE_PX = 6;
const DOPPELTIPP_PX = 12;
const DOPPELTIPP_MS = 300;

// Ein Tipp (fast) auf die ERSTE Ecke einer Fläche (ab drei Ecken) schließt
// sie dagegen – wie „Fläche fertig“. So machen es viele Zeichenprogramme.
// Dafür reicht ein Tipp bis ERSTE_ECKE_PX Bildpunkte daneben: Mit dem Finger
// trifft man den kleinen Punkt selten genau. (Mit der Maus trifft man ihn
// genau – dort zählt ein Klick auf den Punkt selbst: bis
// ERSTE_ECKE_PUNKT_PX daneben, so groß ist er gezeichnet.)
// Aber: Fehlt noch eine Ecke, die selbst ganz nah an der ersten liegt, soll
// ein Tipp auf sie eine Ecke werden, kein Schluss – sonst entstünde still
// eine falsche Form. Bei einem schmalen Weg ist das seine letzte Ecke (eine
// Wegbreite neben der ersten), bei einer L-Terrasse, die an ihrem Absatz
// begonnen wurde, die andere Ecke des Absatzes. Was gemeint war, verraten die
// Lage des Tipps und die Form, die schon gezeichnet ist (siehe ersteEckeTipp
// in formen.js): Ein Tipp auf den Punkt selbst schließt immer (mit dem
// Finger bis 4 Bildpunkte daneben, mit der Maus auf dem ganzen Punkt, siehe
// PUNKT_PX), ebenso einer, der als Ecke keinen Sinn ergäbe. Ein Tipp auf die
// zuletzt gesetzte Ecke (etwa der zweite eines Doppeltipps) zählt nicht.
// Liegt er dort, wo bei einer rechtwinkligen Form die Ecke einer Stufe
// fehlt – oder die andere Ecke einer Nische, eines Abzweigs, eines Schlitzes
// –, wird er eine Ecke; am Ende eines schmalen Stücks (einer spitzen Zacke)
// schließt nur einer bis zur halben Breite dort. Sonst ist die Fläche
// fertig: Dann schließt jeder Tipp bis ERSTE_ECKE_PX daneben – auch bei einem
// kleinen Beet und einem runden Teich, und auch, wenn irgendwo eine kurze
// Seite ist (ein Absatz an der Terrasse, ein Versatz am Haus) oder eine Seite
// etwas schräg läuft.
// Schließt ein Tipp nicht, liegt aber höchstens GLEICHE_STELLE_PX neben der
// ersten Ecke, gilt er weder als Schluss noch als Ecke (wie ein Tipp zu nah
// an der vorigen Ecke): Was gemeint war, lässt sich dort nicht
// unterscheiden. Ebenso, wenn die Form schräge Ecken hat und der Tipp dort
// liegt, wo sonst die Ecke einer Stufe läge (dann könnte die schräge
// Schluss-Seite gewollt sein), und bei einem Dreieck, das ebenso ein fertiges
// Eckbeet sein könnte wie ein Trapez, dem die vierte Ecke fehlt. Die Leiste
// sagt dann, was hilft (HINWEIS_ZU_NAH_ERSTE_ECKE).
const ERSTE_ECKE_PX = 12;
// Halbmesser (Bildpunkte, samt weißem Rand) der ersten Ecke, solange ein
// Tipp auf sie die Fläche schließt: Sie ist dann etwas größer gezeichnet als
// die anderen (PUNKT_PX) – aber nur, wenn ein Tipp auf den ganzen Punkt auch
// wirklich schließt.
const ERSTE_ECKE_PUNKT_PX = 9;
// Halbmesser (Bildpunkte) einer gesetzten Ecke beim Zeichnen: 5 und ein
// weißer Rand von 2. Ein Klick mit der Maus auf diesen Punkt – die erste
// Ecke, wie sie zu sehen ist – schließt die Fläche immer.
const PUNKT_PX = 7;

// Der zweite Klick eines Doppelklicks: So lange (Millisekunden) nach einem
// Klick auf einen Knopf der Werkzeugleiste – oder nach dem Tipp, der eine
// Form fertigstellt – zählt ein weiterer Klick an (fast) derselben Stelle
// (DOPPELTIPP_PX) nicht, wenn er etwas anderes träfe als der erste. Nach
// „Fläche fertig“ etwa rückt „Löschen“ oder „Schließen“ an die Stelle des
// eben gedrückten Knopfs – ein Doppelklick aus Gewohnheit löschte sonst das
// neue Objekt oder schlösse den Editor. Ebenso zoomt nach dem Fertigstellen
// einer Form so lange ein Doppelklick die Karte nicht.
const DOPPELKLICK_MS = 500;

// Der Übergang von Bäumen und Hecken (Teil A) zu Rasen und Wegen (Teil B):
// Auf der ersten Karte von Teil B liegt „Alle 7 übernehmen“ am Handy genau
// dort, wo eben noch „Stimmt“ war. Wer im Takt „Stimmt“ tippt, übernähme mit
// dem nächsten Tipp ungesehen sieben Rasenflächen. Darum zählt ein Tipp auf
// „Alle n übernehmen“ in Teil B erst so lange (Millisekunden) nach dem
// letzten Tipp in Teil A – aber nur an (fast) derselben Stelle
// (DOPPELTIPP_PX); woanders und mit der Tastatur gleich (Fund F8 der
// Abnahme).
const ALLE_SPERRE_MS = 1000;

// Nach einem Tipp auf „Rückgängig“ oder „Wiederholen“ bleiben die beiden
// runden Knöpfe so lange (Millisekunden) an ihrer Stelle, auch wenn die
// Werkzeugleiste darunter ihre Höhe ändert – jeder weitere Tipp in dieser
// Zeit verlängert das. So trifft auch ein schneller zweiter Tipp sie noch
// (siehe verlaufFesthalten). Liegt ein Finger auf einem der beiden Knöpfe,
// wenn die Zeit um ist, bleiben sie, bis er abhebt.
const VERLAUF_HALTEN_MS = 800;
// Bewegt sich ein Finger weiter als so viele Bildpunkte, war es kein Tipp,
// sondern ein Wischen oder Ziehen: Der Browser schickt danach keinen Klick.
// (Bei einem Tipp lässt er dem Finger deutlich weniger Spiel.) Und so lange
// (Millisekunden) nach dem Abheben kommt der Klick eines Tipps spätestens.
// Beides braucht die Sperre der runden Knöpfe (siehe verlaufSperren) – aber
// nur bei einem Finger nah an den Knöpfen (bis KNOPF_NAH_PX neben ihnen): Nur
// dort könnte sein Klick sie treffen. (Der Browser rechnet einem Finger etwas
// Fläche zu und gibt den Klick dem nächsten Knopf in Reichweite.)
const WISCHEN_AB_PX = 20;
const KLICK_SPAETESTENS_MS = 350;
const KNOPF_NAH_PX = 32;

// Die Warnung „nicht gespeichert“ unter den Knöpfen der Leiste kommt (oder
// geht) erst, wenn ein Tipp vorbei ist – sie schöbe die Knöpfe sonst unter
// dem Finger weg (siehe zeigeSpeicherWarnung). Spätestens so lange
// (Millisekunden) nach dem Drücken gilt ein Tipp als vorbei: falls das
// Loslassen den Browser nie erreicht.
const WARNUNG_SPAETESTENS_MS = 2000;

// So viel später (Millisekunden) hören Vorlese-Programme, was die Leiste
// Wichtiges sagt (siehe sageAn) – kaum merklich, aber lang genug, dass sich
// mehrere Änderungen gleich hintereinander zu einer Ansage fügen.
const ANSAGE_NACH_MS = 100;

// Wird ein Griff unter der Maus um so viele Bildpunkte bewegt, ist das ein
// Ziehen – kein Klick. (So rechnet auch die Karte selbst.) Ein Finger
// verrutscht beim Tippen leicht ein paar Bildpunkte mehr: Auf einem Gerät,
// das man mit dem Finger bedient (Handy, Tablet), ist es deshalb erst ab
// ZIEHEN_AB_PX_FINGER ein Ziehen – vorher bleibt der Griff stehen, und der
// Tipp bleibt ein Tipp. (So viel lässt auch ein Android-Handy einem Tipp
// durchgehen.) Wichtig am Handy: Eine ganz kurze Zieh-Bewegung meldet der
// Browser dort trotzdem als Tipp.
const ZIEHEN_AB_PX = 3;
const ZIEHEN_AB_PX_FINGER = 8;

// Griffe und Etiketten neben einem Objekt sollen ganz frei im Bild stehen:
// mindestens so weit (Bildpunkte) vom Rand entfernt und nicht unter der
// Werkzeugleiste, ihren runden Knöpfen oder der Flächenbilanz.
const FREI_RAND_PX = 4;
// So groß ist der Dreh-Griff (wie in style.css).
const DREH_GROESSE_PX = 30;

// Kleiner (m²) ist keine Fläche: Liegen alle angetippten Ecken auf einer
// Linie, hätte die „Fläche“ keinen Inhalt und ließe sich danach nicht einmal
// antippen. (Ein echtes Beet von 10 × 10 cm hätte 0,01 m².)
const MIN_FLAECHE_QM = 0.01;

// Wird das Gerät vor allem mit dem Finger bedient (Handy, Tablet)? Das meldet
// der Browser als „pointer: coarse“ (grober Zeiger); am Rechner mit Maus ist
// er „fine“ (fein). (Das fragt auch die Adresssuche in main.js.)
export const mitFingerBedient = () =>
  !!window.matchMedia && window.matchMedia("(pointer: coarse)").matches;

// Hinweise der Werkzeugleiste, die an mehreren Stellen gebraucht werden
// (auch beim Ausmessen der Leiste, siehe platzFuerLeiste).
// Ohne Werkzeug:
const HINWEIS_NEUTRAL =
  "Wähle oben ein Objekt zum Zeichnen – oder tippe ein vorhandenes an, um es zu bearbeiten.";
// Beim Zeichnen einer Fläche oder Linie, z. B. „„Beet“: Ecken nacheinander
// antippen.“ und „3 Punkt(e) – weiter tippen oder „Fläche fertig“.“:
const hinweisEcken = (typ) => `„${TYPEN[typ].name}“: Ecken nacheinander antippen.`;
const hinweisPunkte = (anzahl, fertigKnopf) =>
  `${anzahl} Punkt(e) – weiter tippen oder „${fertigKnopf}“.`;
const HINWEIS_AUF_EINER_LINIE = "Die Ecken liegen auf einer Linie – tippe noch eine Ecke daneben an.";
// (Was „Automatisch erfassen“ und „Automatisch ergänzen“ in der Leiste
// sagen – „Erfasse amtliche Gebäude …“, „3 Gebäude aus dem Kataster
// übernommen. Suche jetzt Bäume, Hecken und Gartenhäuser …“ und so weiter –,
// steht mit allen Texten der Prüfung in vorschlaege.js: LEISTE.)
// Beim Setzen von Bäumen, sobald einer gesetzt ist:
const HINWEIS_BAEUME_WEITER =
  "Weitere Stellen antippen setzt weitere Bäume (gleich groß). „Fertig“ beendet das Setzen.";
// Beim Bearbeiten einer Fläche, einer Linie und eines Baums:
const HINWEIS_GRIFFE = "Griffe ziehen zum Anpassen. „Fertig“ schließt die Bearbeitung ab.";
const HINWEIS_GRIFFE_FLAECHE =
  HINWEIS_GRIFFE + " Am Pfeil drehen, an den kleinen Punkten neue Ecken herausziehen.";
const HINWEIS_GRIFFE_LINIE = HINWEIS_GRIFFE + " An den kleinen Punkten neue Ecken herausziehen.";
// … und einer Hecke: zuerst, wie breit sie ist („1,2 m breit“). (So kurz, dass
// die Leiste davon auf keinem Bildschirm höher wird als mit dem Hinweis für
// eine Linie – gemessen, auch am kleinsten Handy. Auf dem Etikett stünde die
// Breite nur ohne Namen gut: Mit einem langen wäre es dort breiter als das
// Bild.)
const breiteText = (o) => `${fMeter(heckenBreite(o))} breit`;
const hinweisHecke = (o) =>
  `${breiteText(o)} – zum Ändern am Doppelpfeil ziehen. An den kleinen Punkten neue Ecken herausziehen, dann „Fertig“.`;
const HINWEIS_REST_RASEN =
  "Dieser Rasen füllt die freie Fläche von selbst – er passt sich an, sobald du etwas einzeichnest oder änderst.";
// Gleich nachdem eine Ecke gelöscht wurde:
const HINWEIS_ECKE_GELOESCHT = "Ecke gelöscht – „Rückgängig“ holt sie zurück. ";
const HINWEIS_WEITERE_ECKE = "Weitere Ecke antippen, um auch sie zu löschen.";
// Ein Tipp zu nah an der vorigen Ecke (siehe GLEICHE_STELLE_PX):
const HINWEIS_ZU_NAH_ECKE = "Zu nah an der letzten Ecke – für so kleine Formen vorher hineinzoomen.";
const HINWEIS_ZU_NAH_PUNKT = "Zu nah am letzten Punkt – für so kurze Stücke vorher hineinzoomen.";
// Ein Tipp nah an der ersten Ecke, bei dem sich nicht sagen lässt, ob er
// schließen oder eine Ecke setzen sollte (siehe ERSTE_ECKE_PX): Wer
// schließen wollte, nimmt „Fläche fertig“; wer eine Ecke setzen wollte,
// zoomt hinein. (So kurz, dass die Leiste davon nicht höher
// wird als mit den anderen Hinweisen beim Zeichnen.)
const HINWEIS_ZU_NAH_ERSTE_ECKE =
  "Zu nah an der ersten Ecke – zum Schließen „Fläche fertig“, sonst hineinzoomen.";
// „Rückgängig“ gleich nach dem Fertigstellen: Die Fläche (oder Linie) ist
// wieder offen. Wurde sie zu früh geschlossen – ein Tipp auf eine Ecke nah
// an der ersten hat sie geschlossen –, hilft Hineinzoomen: Dann liegen die
// beiden weiter auseinander. (So kurz, dass die Leiste davon nicht höher
// wird als mit den anderen Hinweisen beim Zeichnen.)
const HINWEIS_WIEDER_OFFEN = "Wieder offen – weiter tippen. Für eine Ecke nah an der ersten hineinzoomen.";
const HINWEIS_LINIE_WIEDER_OFFEN = "Linie wieder offen – weiter tippen oder „Linie fertig“.";
// Ein schneller zweiter Tipp knapp neben dem eben gesetzten Baum (siehe
// DOPPELTIPP_PX):
const HINWEIS_DOPPELTIPP_BAUM =
  "Doppeltipp – es bleibt bei einem Baum. Für eine dichte Reihe etwas langsamer tippen.";
// Beim Rechteck: zweite Ecke auf (fast) gleicher Höhe oder senkrecht über
// der ersten – das war die Nachbar-Ecke, oder das Rechteck wäre bei dieser
// Zoomstufe zu schmal.
const HINWEIS_RECHTECK =
  "Für ein Rechteck die schräg gegenüberliegende Ecke antippen – für sehr schmale Flächen vorher hineinzoomen.";

// So lange nach dem Öffnen des Editors zählen Klicks noch nicht
// (Millisekunden). Wer einen Garten mit einem Doppelklick oder Doppeltipp
// öffnet, träfe mit dem zweiten Klick sonst schon die Karte oder einen Knopf
// der Werkzeugleiste, die inzwischen an derselben Stelle erschienen ist –
// und die Karte würde obendrein hineinzoomen.
const START_SPERRE_MS = 400;

// IDs der Karten-Quellen/-Ebenen.
const SRC_OBJ = "ed-objekte";
const SRC_SEL = "ed-auswahl";
const SRC_PROG = "ed-fortschritt";
const LAYER_FILL = "ed-fill";
const LAYER_GESTRICHELT = "ed-linie-gestrichelt"; // gestrichelter Rand (Nachbarbaum)
const LAYER_LINIEN = "ed-linien"; // Linien-Objekte (Zaun, Hecke)
// Die offenen Vorschläge der Ladung, die gerade geprüft wird (gestrichelt):
const SRC_VOR = "ed-vorschlaege";
const LAYER_VOR_FILL = "ed-vor-fill"; // Flächen und Kronen
const LAYER_VOR_RAND = "ed-vor-rand"; // ihr gestrichelter Rand
const LAYER_VOR_LINIE = "ed-vor-linie"; // Hecken
const LAYER_VOR_LINIE_RAND = "ed-vor-linie-rand"; // ihr gestrichelter Rand
// Die Vorschau des Zauberstabs (gestrichelt, siehe „Der Zauberstab“):
const SRC_ZAUBER = "ed-zauber";
const LAYER_ZAUBER_FILL = "ed-zauber-fill";
const LAYER_ZAUBER_RAND = "ed-zauber-rand";
// Das Schild „Vorschlag 3“ am gezeigten Vorschlag: so hoch ist es und so
// weit steht es von ihm ab (Bildpunkte, siehe .vorschlag-nr in style.css).
const SCHILD_HOEHE_PX = 24;
const SCHILD_ABSTAND_PX = 4;

// Alle Arten von Griffen (Ecken und Verschieben, Zwischenpunkte, Drehen, die
// Breite einer Hecke).
const GRIFFE = ".ed-griff, .ed-zwischen, .ed-dreh, .ed-breite";

// Die Strichstärke der Linien-Objekte für die Karte („line-width“): eine Hecke
// maßstäblich, bei jeder Zoomstufe – mit jeder Stufe wird die Karte doppelt so
// groß, das Band also auch („exponential“ mit 2 rechnet genauso dazwischen) –,
// aber nie unter HECKE_MIN_PX. „sonst“ gilt für Linien ohne Band (der Zaun):
// eine feste Stärke. (Die Zoomstufe darf bei der Karte nur ganz außen stehen,
// darum steht die Rechnung hier je Stufe.)
function bandBreite(sonst) {
  const stufen = [];
  for (let zoom = 10; zoom <= 24; zoom++) {
    const massstab = 2 ** (zoom - BAND_ZOOM);
    stufen.push(zoom, ["case", ["has", "band"], ["max", HECKE_MIN_PX, ["*", ["get", "band"], massstab]], sonst]);
  }
  return ["interpolate", ["exponential", 2], ["zoom"], ...stufen];
}

// Die beiden Teile der Prüfung (Fahrplan-Schritt 4): je der Baustein mit
// den Regeln und Texten (T) und der Ablauf der Prüfung mit ihm (P, siehe
// pruefungMit in pruefung.js).
//   A  Bäume, Hecken und Gartenhäuser aus dem Höhenmodell, Gebäude aus dem
//      Kataster (vorschlaege.js) – im Garten unter „vorschlaege“
//   B  Rasen, Terrassen, Wege, Stellplätze und Pools aus dem Luftbild
//      (flaechenvorschlaege.js) – im Garten unter „flaechenvorschlaege“
// Geprüft wird Teil A vor Teil B.
const TEILE = { A: { T: V, P: pruefungMit(V) }, B: { T: FV, P: pruefungMit(FV) } };

// Zwei Hinweise der Leiste hintereinander – etwa der Satz zu Bäumen und
// Hecken und der zu Rasen und Wegen: „Alle Vorschläge geprüft: 3
// übernommen, 2 verworfen. Das Luftbild ist gerade nicht abrufbar – …“.
// (Die Sätze selbst stehen in vorschlaege.js und flaechenvorschlaege.js.)
// Fehlt einer, bleibt der andere (beide fehlen: null). Sagen beide nur,
// dass nichts Neues kam, genügt der erste: „Nichts Neues gefunden – alles
// ist schon im Plan oder geprüft.“ gilt für alles.
// Wären beide zusammen länger als der längste einzelne Hinweis von Teil A
// (HINWEIS_HOECHSTENS), steht nur der zweite da – der neuere, zu Rasen und
// Wegen: Zwei lange Sätze machten die Leiste am Handy um bis zu drei Zeilen
// höher, und weil das Einpassen für jeden möglichen Hinweis Platz freihält
// (platzFuerLeiste), wäre das Grundstück immer kleiner zu sehen – auch wenn
// der Hinweis nie kommt (Fund P0 der Abnahme von Schritt 4: am iPhone 13 in
// Safari 278 statt 304 Bildpunkte breit). Was offen ist, sagen auch
// „Vorschläge prüfen (n)“ und die Flächenbilanz.
const HINWEIS_HOECHSTENS = Math.max(...V.LAENGSTE_TEXTE.leiste.map((text) => text.length));
function hinweiseZusammen(a, b) {
  if (a === V.LEISTE.nichtsNeues && b === FV.LEISTE.nichtsNeuesImLuftbild) return a;
  if (!a || !b) return a || b || null;
  const beide = `${a} ${b}`;
  return beide.length <= HINWEIS_HOECHSTENS ? beide : b;
}

// Die Hinweise, die die Leiste nach einer Suche (und während Rasen und Wege
// gesucht werden) zeigen kann – für platzFuerLeiste im Editor: die von
// Teil A (LAENGSTE_TEXTE in vorschlaege.js), die von Teil B
// (flaechenvorschlaege.js) und die Paare aus einem Satz zu Teil A und einem
// zu Teil B, so wie hinweiseZusammen sie bildet. Ob ein Paar zusammenpasst,
// hängt auch von den Zahlen darin ab („1 Vorschlag …“ ist kürzer als „260
// Vorschläge …“) – darum jeder Satz mit kurzen und mit langen Zahlen.
const HINWEISE_NACH_SUCHE = (() => {
  const alleOffen = V.OFFEN_MAX + FV.OFFEN_MAX;
  // So kann der Satz zu Teil A (oder das Ende der Prüfung) lauten, hinter
  // dem einer zu Rasen und Wegen steht …
  const vorne = [
    V.LEISTE.nichtsNeues,
    ...[0, 1, 2, 99].map((n) => V.LEISTE.nichtsGefunden(n)),
    ...[1, V.OFFEN_MAX].map((n) => V.LEISTE.allesGeprueft(n, n)),
    ...[1, 2, V.LADUNG_MAX].map((n) => V.LEISTE.alleUebernommen(n)),
    ...[1, 2, 10, alleOffen].map((n) => V.LEISTE.offen(n)),
    ...[1, 2, FV.OFFEN_MAX].map((n) => FV.LEISTE.offen(n)),
    ...[1, FV.OFFEN_MAX].map((n) => FV.LEISTE.allesGeprueft(n, n)),
    ...[1, 2, FV.LADUNG_MAX].map((n) => FV.LEISTE.alleUebernommen(n)),
  ];
  // … und so der zu Rasen und Wegen (der erste: Sie werden noch gesucht).
  const hinten = [
    FV.LEISTE.sucheRasen,
    FV.LEISTE.nichtErreichbar,
    FV.LEISTE.nichtErreichbarLeer,
    FV.LEISTE.zuGross,
    FV.LEISTE.kaumGruen(true),
    FV.LEISTE.kaumGruen(false),
    FV.LEISTE.kaumGruen(true, true),
    FV.LEISTE.kaumGruen(false, true),
    FV.LEISTE.ohneInfrarot(true),
    FV.LEISTE.ohneInfrarot(false),
    FV.LEISTE.nichtsNeuesImLuftbild,
  ];
  const paare = [];
  for (const a of vorne) for (const b of hinten) paare.push(hinweiseZusammen(a, b));
  // … und wenn die Prüfung endet, solange eine Suche noch läuft (siehe
  // pruefungBeenden; die nach Rasen und Wegen steht schon oben).
  const suchen = [V.LEISTE.erfasse, V.LEISTE.sucheErgaenzen, ...[1, 99].map((n) => V.LEISTE.sucheNachKataster(n))];
  for (const T of [V, FV]) {
    const enden = [...[1, T.OFFEN_MAX].map((n) => T.LEISTE.allesGeprueft(n, n)), ...[1, 2, T.LADUNG_MAX].map((n) => T.LEISTE.alleUebernommen(n))];
    for (const a of enden) for (const b of suchen) paare.push(hinweiseZusammen(a, b));
  }
  return [...new Set([...V.LAENGSTE_TEXTE.leiste, ...FV.LAENGSTE_TEXTE.leiste, ...paare])];
})();


// -------------------------------------------------------------------------
// Hauptfunktion: richtet den Editor ein.
// Rückgabe: { starten, leeren, schliessen, aktuellerGarten, platzFuerLeiste,
// pruefeVorschlaege, istOffen, planFuerBlatt, zeigeHinweis, hinweisWeg }
// (siehe ganz unten).
// „optionen.beimSchliessen“ wird aufgerufen, wenn der Editor geschlossen wird.
// „optionen.luftbild“ ist die Luftbild-Zeile der Flächenbilanz (siehe
// luftbildzeile.js): Der Editor zeigt sie beim Öffnen und nimmt sie beim
// Schließen zurück.
// „optionen.hoehenDienst“ und „optionen.luftbildDienst“ sind die Adressen
// des Höhenmodells und des Luftbilds zum Rechnen (NDOM_WMS_URL und
// DOP_ANALYSE_URL in main.js) – für die Ablage der Sitzung (siehe dort).
// „optionen.beimPlanAnsehen(garten, klick)“ öffnet das Blatt mit dem
// Bestandsplan (Fahrplan-Schritt 3, siehe zeigePlanFuer in main.js) und
// gibt eine Meldung zurück, wenn das nicht geht (sonst null); „klick“ ist
// der Klick auf den Knopf (ein zweiter Tipp eines Doppeltipps zählt auf dem
// Blatt dann nicht). Ohne diese Angabe gibt es den Knopf „Plan ansehen“
// nicht.
// „optionen.passeWiederEin()“ passt das Grundstück wieder so ins Bild ein
// wie beim Öffnen – außer man hat die Karte seitdem selbst bewegt (siehe
// eingepasst in main.js).
// -------------------------------------------------------------------------
export function initEditor(map, optionen = {}) {
  // HTML-Elemente
  const toolbar = document.getElementById("ed-toolbar");
  const chipBox = document.getElementById("ed-chips");
  const formBox = document.getElementById("ed-form");
  const btnFormFrei = document.getElementById("ed-form-frei");
  const btnFormRechteck = document.getElementById("ed-form-rechteck");
  // Der Zauberstab (Fahrplan-Schritt 4): sein Segment neben „Rechteck“ und
  // seine Knöpfe, solange er eine Vorschau zeigt („Kleiner“ und „Größer“ als
  // Paar, „Übernehmen“) – siehe „Der Zauberstab“.
  const btnFormZauber = document.getElementById("ed-form-zauber");
  const zauberStufen = document.getElementById("ed-zauber-stufen");
  const btnKleiner = document.getElementById("ed-kleiner");
  const btnGroesser = document.getElementById("ed-groesser");
  const btnUebernehmen = document.getElementById("ed-uebernehmen");
  const hint = document.getElementById("ed-hint");
  const btnUndo = document.getElementById("ed-undo");
  const btnZurueck = document.getElementById("ed-zurueck"); // „Rückgängig“
  const btnVor = document.getElementById("ed-vor"); // „Wiederholen“
  const btnEckeWeg = document.getElementById("ed-ecke-weg"); // „Ecke löschen“
  // Zeile „Typ / Name“ für das ausgewählte Objekt
  const eigenschaften = document.getElementById("ed-eigenschaften");
  const auswahlTyp = document.getElementById("ed-typ");
  const eingabeName = document.getElementById("ed-name");
  const btnFinish = document.getElementById("ed-finish");
  const btnConfirm = document.getElementById("ed-confirm");
  const btnDelete = document.getElementById("ed-delete");
  const btnCancel = document.getElementById("ed-cancel");
  const btnClose = document.getElementById("ed-close");
  const btnRest = document.getElementById("ed-rest");
  const btnAuto = document.getElementById("ed-auto"); // „Automatisch erfassen“
  const btnErgaenzen = document.getElementById("ed-ergaenzen"); // „Automatisch ergänzen“
  const btnPruefen = document.getElementById("ed-pruefen"); // „Vorschläge prüfen (n)“
  const btnPlan = document.getElementById("ed-plan"); // „Plan ansehen“ (Fahrplan-Schritt 3)
  const pruefKarteEl = document.getElementById("ed-pruefkarte");
  // Die Reihe der Knöpfe unten in der Leiste (während der Prüfung leer und
  // ausgeblendet – sonst bliebe ihr Abstand als leerer Streifen stehen)
  const aktionenBox = toolbar.querySelector(".toolbar__actions");
  const warnung = document.getElementById("ed-warnung");
  const ansage = document.getElementById("ed-ansage"); // für Vorlese-Programme (siehe sageAn)
  const suchleiste = document.querySelector(".search");
  const gpPanel = document.getElementById("gp-panel");
  const bilanzElement = document.getElementById("bilanz"); // die Flächenbilanz oben

  // Die Karte mit der Flächenbilanz (oben; nur zu sehen, solange der Editor
  // offen ist).
  const bilanzKarte = initBilanzKarte();

  // Die Prüf-Karte (siehe vorschlagkarte.js): Sie meldet nur, welcher Knopf
  // gedrückt wurde – was dann geschieht, steht weiter unten („Die Prüfung
  // der Vorschläge“).
  const vorschlagKarte = initVorschlagKarte({
    stimmt: antworteStimmt,
    aendern: antworteAendern,
    gibtEsNicht: antworteGibtEsNicht,
    alle: antworteAlle,
    ueberspringen: ueberspringe,
    spaeter: () => pruefungBeenden(),
  });

  // Zustand
  let aktiv = false; // Editor offen?
  let modus = "neutral"; // "neutral"|"frei"|"rechteck"|"zauberstab"|"baum"|"linie"|"bearbeiten"
  let aktiverTyp = null; // gewählter Typ beim Zeichnen
  let formModus = "frei"; // "frei"|"rechteck"|"zauberstab" (für Flächen)
  let punkte = []; // Ecken der gerade gezeichneten Fläche
  let objekte = []; // alle erfassten Objekte
  let selektiertId = null; // gerade ausgewähltes Objekt
  let griffe = []; // ziehbare Marker des ausgewählten Objekts
  let garten = null; // der gerade geöffnete Garten (Aufbau siehe gaerten.js)
  let speicherFehler = false; // konnte dieser Garten zuletzt nicht gespeichert werden?
  let sperreBis = -Infinity; // bis zu diesem Zeitpunkt zählen Klicks noch nicht
  let sperreTimer = null; // schaltet danach den Doppelklick-Zoom wieder ein
  let sperreNr = 0; // laufende Nummer der Start-Sperre (ältere gelten nicht mehr)
  let zoomGesperrt = false; // Start-Sperre: Doppelklick-Zoom noch aus?
  let letzteSetzung = -Infinity; // wann zuletzt ein Punkt oder Baum gesetzt wurde
  // Wann zuletzt ein Vorschlag auf der Karte angetippt wurde (sein Schild
  // oder seine Fläche) – ein Doppeltipp darauf zoomt die Karte nicht (siehe
  // vorschlagTippMerken).
  let letzterVorschlagTipp = -Infinity;
  let zoomTimer = null; // schaltet den Doppelklick-Zoom danach wieder ein
  // Der erste Klick eines möglichen Doppelklicks (siehe DOPPELKLICK_MS):
  // { bis, x, y, knopf } – bis wann er wirkt, wo er war (auf dem Bildschirm)
  // und welchen Knopf er traf (null: die Karte; die Reihe der Typen selbst:
  // einen ihrer Rand-Pfeile). Oder null.
  let ersterKlick = null;
  // Der letzte Klick auf einen Knopf der Leiste, während Teil A geprüft wurde:
  // { bis, x, y } – so lange nimmt „Alle n übernehmen“ in Teil B an dieser
  // Stelle keinen Tipp an (siehe ALLE_SPERRE_MS). Oder null.
  let letzterKlickTeilA = null;
  let ziehtGerade = false; // wird gerade ein Griff gezogen?
  // Der Griff, auf dem gerade ein Finger (oder die gedrückte Maus) liegt –
  // vielleicht noch, ohne zu ziehen – oder null. Er rückt dann nicht zurecht
  // (siehe bleibtStehen); „griffWartet“: Er hätte es sollen und holt es nach,
  // sobald der Finger abgehoben hat (siehe griffLosgelassen).
  let gedrueckterGriff = null;
  let griffWartet = false;
  // Der Griff (sein Element), auf dem der letzte Druck begann – oder null.
  // Anders als „gedrueckterGriff“ bleibt er bis zum nächsten Druck, so dass
  // ihn der Klick danach noch kennt (siehe „Klick auf die Karte“).
  let druckAufGriff = null;
  // Nach Enter im Namensfeld (Tablet mit Tastatur): Entf und Rücktaste
  // löschen nichts, bis wieder etwas angetippt wird (siehe Namensfeld).
  let loeschTastenAus = false;
  // Griffe, die zuletzt ein kleines Stück gezogen statt angetippt wurden
  // (siehe ZIEHEN_AB_PX und ZIEHEN_AB_PX_FINGER).
  const gezogeneGriffe = new WeakSet();
  let chipEls = [];
  let parcelGeom = null; // Grundstücksfläche (für Rest-Rasen und Flächenbilanz)
  let parcelsData = []; // die gewählten Flurstücke (für die Auto-Erfassung)
  let massMarker = []; // Beschriftungen (Seitenlängen, Flächen)
  let heckenEtiketten = []; // davon die der Hecken (siehe heckenEtikettenAusrichten)
  let baumRadius = BAUM_RADIUS; // Größe des nächsten Baums: wie der zuletzt gesetzte
  // Breite der nächsten Hecke (Meter): wie die zuletzt eingestellte – oder
  // „undefined“, solange noch keine eingestellt wurde (dann bekommt sie keine
  // eigene Angabe, siehe heckenBreite in typen.js).
  let heckeBreite;
  let breiteZieht = false; // wird gerade am Griff für die Breite gezogen?
  let griffSatz = null; // die Griffe des ausgewählten Objekts, nach Aufgabe geordnet
  let etikettGriff = null; // Etikett des ausgewählten Objekts, das zugleich Griff ist
  // Angetippte Ecke des ausgewählten Objekts: { id, nr } – oder, gleich
  // nachdem eine Ecke gelöscht wurde, { id, nr: null } (siehe „Ecke löschen“).
  let eckeGewaehlt = null;
  // „Rückgängig“ und „Wiederholen“ (siehe weiter unten und verlauf.js):
  const verlauf = neuerVerlauf(); // die früheren Stände des Plans
  let letzterStand = '{"objekte":[],"vorschlaege":null,"flaechenvorschlaege":null}'; // der Plan nach der letzten Änderung, als Text (siehe planAlsText)
  // Die zuletzt fertig gezeichnete Fläche oder Linie, wie sie vor dem
  // Fertigstellen war: { typ, modus, punkte, nachher } – „nachher“ ist der
  // Plan gleich danach (als Text). Solange der Plan noch genau so ist, öffnet
  // „Rückgängig“ die Zeichnung wieder (siehe rueckgaengig).
  let zuletztFertig = null;
  // Eine Meldung, die einmal statt des üblichen Hinweistexts erscheint (siehe
  // „aktualisiere“) – z. B. wenn der Rest-Rasen weggefallen ist.
  let einmalHinweis = null;
  // Endet eine Suche mit einem Fehler, während die Prüf-Karte offen ist (die
  // Leiste mit dem Hinweis ist dann verborgen), wartet die Meldung hier bis
  // zum Ende der Prüfung (siehe sucheEnde und pruefungBeenden) – sonst sähe
  // man sie nie.
  let hinweisNachPruefung = null;
  // Die Vorschläge des Gartens ({ stand, genau, offen, erledigt }, siehe
  // gaerten.js) – oder null, wenn in ihm noch keine Suche etwas
  // vorgeschlagen hat (siehe vorschlaegeEintragen). Sie gehören zum
  // Stand für „Rückgängig“ (siehe planAlsText): Jede Antwort ist ein Schritt.
  // Das ist Teil A (Bäume, Hecken, Gartenhäuser, Gebäude – siehe TEILE).
  let vorschlaege = null;
  // Die Vorschläge für Rasen und Wege (Teil B, Fahrplan-Schritt 4) – genauso
  // aufgebaut ({ stand, gesamt, offen, erledigt }; stand ist das Flugdatum
  // des Luftbilds) – oder null, wenn in diesem Garten noch keine Suche im
  // Luftbild etwas vorgeschlagen hat. Auch sie gehören zum Stand für
  // „Rückgängig“.
  let flaechenvorschlaege = null;
  // Teil B, fertig gerechnet, aber noch nicht im Plan: Kommt er an, während
  // die Vorschläge von Teil A geprüft werden, wartet er hier – bis Teil A
  // durch ist (dann geht die Prüfung mit ihm weiter), bis „Später“ oder bis
  // „Schließen“ (Bauplan C8). Erst dann wird er EIN eigener Schritt für
  // „Rückgängig“: Sonst läge sein Schritt zwischen den Antworten auf Teil A,
  // und das nächste „Rückgängig“ nähme Teil B statt der letzten Antwort weg.
  // Im gespeicherten Garten steht er aber schon (siehe fuehreNach): Lädt die
  // Seite inzwischen neu, sind seine Vorschläge danach offen – nicht weg.
  // Aufbau siehe teilBAngekommen – oder null.
  let teilBBereit = null;
  // Hat die Prüfung die Karte verschoben, um einen Vorschlag ins freie Bild
  // zu rücken (siehe zeigeImFreien)? Mit dem Öffnen des Editors beginnt das
  // neu.
  let karteGerueckt = false;
  // Der zuletzt eingetragene Teil B: { b, vorher } – b: das Ergebnis, wie es
  // bereitlag (siehe teilBAngekommen), vorher: die Vorschläge für Rasen und
  // Wege davor (als Text). Nimmt „Rückgängig“ erst sein Eintreffen und dann
  // die letzte Antwort auf Teil A zurück, liegt er damit wieder bereit und
  // kommt nach der neuen Antwort von selbst (siehe stelleHer). Gemerkt nur,
  // wenn Teil A beim Eintragen schon durch war: Kam er durch „Später“,
  // bleibt ein zurückgenommener Teil B zurückgenommen. Sonst null.
  let teilBZuletzt = null;
  // Was die Leiste zu Rasen und Wegen noch sagen soll, sobald die Prüfung
  // endet (etwa „Das Luftbild ist gerade nicht abrufbar – …“ oder „Im
  // Winterbild ist kaum Grün zu sehen – …“) – oder null (siehe
  // hinweiseZusammen).
  let hinweisB = null;
  // Die Prüfung der Vorschläge läuft: { teil, gezeigt, status } – der Teil
  // („A“ oder „B“, siehe TEILE), der Vorschlag, den die Prüf-Karte zeigt,
  // und ihre Statuszeile ({ text, schmal } – schmal: die kurze Form für das
  // kleinste Handy, nur in Teil B, sonst null). Sonst null.
  // (Auch während „Ändern“ läuft sie weiter; die Prüf-Karte ist dann
  // ausgeblendet, siehe „aenderung“.)
  let pruefung = null;
  // „Ändern“ läuft (siehe antworteAendern): { teil, objektId, vorschlag,
  // vorschlaegeVorher, standVorher, offenVorher } – sonst null.
  let aenderung = null;
  // Ab diesem Eintrag unter „erledigt“ zählen die Antworten für den Hinweis
  // am Ende der Prüfung („3 übernommen, 2 verworfen“): ab dem Öffnen des
  // Gartens (die Antworten von früher sind ja längst gezählt) – je Teil.
  let pruefStart = { A: 0, B: 0 };
  // Wie viele die letzte Antwort mit „Alle n übernehmen“ übernommen hat – für
  // den Hinweis, wenn danach nichts mehr offen ist; sonst 0.
  let alleZuletzt = 0;
  let vorschlagMarker = []; // Nummern und „Vorschlag 3“ auf der Karte
  // Was warten muss: bis kein Griff mehr gezogen wird, „Ändern“ vorbei und
  // keine Vorschau des Zauberstabs mehr zu sehen ist (siehe wennFrei).
  let wartetAufFrei = [];
  // Die automatische Suche („Automatisch erfassen“, „Automatisch ergänzen“),
  // solange sie läuft – bis auch Teil B da ist; sonst null:
  //   nr        zählt die Suchen („sucheNr“): Eine Antwort, die zu einer
  //             älteren gehört, zählt nicht mehr.
  //   art       "erfassen" oder "ergaenzen"
  //   text      was die Leiste derweil sagt
  //   abbruch   bricht die Anfragen ab (siehe sucheAbbrechen), abbruchB nur
  //             die für Rasen und Wege
  //   mitTeilB  kommt nach Teil A noch Teil B (siehe sucheAusfuehren)?
  //   hinweisA  was die Leiste zu Teil A sagt, wenn danach keine Prüfung kam
  //   gebaeude, teilA, teilB
  //             was sie schon gefunden hat, solange es noch nicht an der
  //             Reihe war (siehe wennFrei): die Gebäude als Objekte des
  //             Plans, Teil A und Teil B so, wie vorschlaegeEintragen und
  //             teilBAngekommen sie bekommen – sonst null. Im gespeicherten
  //             Garten steht es dann schon (siehe sichereWartendes).
  let suche = null;
  let sucheNr = 0;
  // Die Ablage dieser Sitzung (Höhen und Luftbild des Gartens, siehe „Die
  // Ablage der Sitzung“) – null, solange der Editor zu ist.
  let ablage = null;
  // Der Zauberstab (Fahrplan-Schritt 4, siehe „Der Zauberstab“):
  //   zauberGrund      Warum es ihn für diesen Garten nicht gibt: "zu-gross"
  //                    (der Knopf ist ausgegraut), "kein-grundstueck" (ohne
  //                    Umriss – dann fehlt der Knopf) – oder null: Es gibt ihn.
  //   zauberDaten      Luftbild und Höhen dieser Sitzung für ihn: { bild,
  //                    gitter, grundstueck } (gitter null ohne Höhenmodell;
  //                    siehe zauberDaten in rasenwege.js) – oder null.
  //   zauberHoehen     das ganze Höhengitter, aus dem zauberDaten.gitter
  //                    stammt (null ohne Höhenmodell) – daran erkennt
  //                    zauberstabBeginnt, ob die Ablage inzwischen andere
  //                    Höhen hat.
  //   zauberLaden      solange beides geladen wird: das Promise darauf.
  //   zauberRechner    rechnet den Zauberstab im Hintergrund (ein Web
  //                    Worker, siehe neuerZauberRechner in hintergrund.js) –
  //                    angelegt beim ersten Gebrauch, sonst null.
  //   katasterGebaeude die Gebäude des Katasters, die diese Sitzung kennt
  //                    (aus „Automatisch erfassen / ergänzen“).
  //   zauber           solange er gewählt ist: was er gerade zeigt (siehe
  //                    zauberstabBeginnt) – sonst null.
  //   wartemarke       der kleine drehende Ring an der getippten Stelle,
  //                    solange geladen oder gerechnet wird (oder null).
  let zauberGrund = null;
  let zauberDaten = null;
  let zauberHoehen = null;
  let zauberLaden = null;
  let zauberRechner = null;
  let katasterGebaeude = [];
  let zauber = null;
  let wartemarke = null;

  // Die Knöpfe der automatischen Bestandsaufnahme – beschriftet mit den
  // Texten aus vorschlaege.js („Automatisch ergänzen“ am Rechner mit einem
  // Hinweis unter der Maus, was es tut).
  btnAuto.textContent = KNOEPFE.erfassen;
  btnErgaenzen.textContent = KNOEPFE.ergaenzen;
  // (Der Hinweis unter der Maus nennt jetzt auch Rasen und Wege – aus
  // flaechenvorschlaege.js, Fahrplan-Schritt 4.)
  btnErgaenzen.title = FV.KNOEPFE.ergaenzenTipp;
  // … und die des Zauberstabs (aus flaechenvorschlaege.js).
  btnFormZauber.textContent = FV.KNOEPFE.zauberstab;
  btnKleiner.textContent = FV.KNOEPFE.kleiner;
  btnGroesser.textContent = FV.KNOEPFE.groesser;
  btnUebernehmen.textContent = FV.KNOEPFE.uebernehmen;

  // -----------------------------------------------------------------------
  // Werkzeugleiste: Chips je Typ erzeugen.
  // -----------------------------------------------------------------------
  // (Garage und Überdachung stehen nicht in der Reihe – siehe typen.js.)
  Object.entries(TYPEN).forEach(([schluessel, typ]) => {
    if (typ.inReihe === false) return;
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip";
    chip.dataset.typ = schluessel;
    const strich = typ.art === "linie" ? " chip__farbe--linie" : "";
    chip.innerHTML =
      `<span class="chip__farbe${strich}" style="background:${typ.farbe}"></span>` +
      typ.name;
    chip.addEventListener("click", () => waehleTyp(schluessel));
    chipBox.append(chip);
    chipEls.push(chip);
  });
  zeigeGewaehltenTyp(); // (noch keiner)

  // Einen Wahl-Knopf (einen Typ, „Frei zeichnen“, „Rechteck“, „Zauberstab“)
  // als gewählt zeigen oder nicht: grün für die Augen („is-active“) und
  // „gedrückt“ für Vorlese-Programme („aria-pressed“) – immer beides zusammen.
  function zeigeGewaehlt(knopf, gewaehlt) {
    knopf.classList.toggle("is-active", gewaehlt);
    knopf.setAttribute("aria-pressed", String(gewaehlt));
  }
  // … in der Reihe der Typen: den, der gerade gewählt ist (aktiverTyp) – oder
  // keinen.
  function zeigeGewaehltenTyp() {
    chipEls.forEach((c) => zeigeGewaehlt(c, c.dataset.typ === aktiverTyp));
  }

  // Am Handy passen nicht alle Typen nebeneinander; die Reihe ist dann
  // wischbar. Ein kleiner Pfeil am Rand (siehe style.css) zeigt an, auf
  // welcher Seite noch weitere Typen liegen.
  function aktualisiereChipRand() {
    const rechtsUebrig =
      chipBox.scrollWidth - chipBox.clientWidth - chipBox.scrollLeft;
    chipBox.classList.toggle("hat-mehr-links", chipBox.scrollLeft > 4);
    chipBox.classList.toggle("hat-mehr-rechts", rechtsUebrig > 4);
  }

  // Den gewählten Chip in die Mitte der (am Handy wischbaren) Reihe holen –
  // so bleibt er sichtbar, und auch seine Nachbarn kommen ins Bild.
  function zentriereAktivenChip() {
    const chip = chipEls.find((c) => c.dataset.typ === aktiverTyp);
    if (!chip) return;
    const mitte = chip.offsetLeft - chipBox.offsetLeft + chip.offsetWidth / 2;
    chipBox.scrollTo({ left: mitte - chipBox.clientWidth / 2, behavior: "smooth" });
  }

  chipBox.addEventListener("scroll", aktualisiereChipRand, { passive: true });

  // Ein Tipp auf einen der Rand-Pfeile blättert die Reihe weiter. Der Pfeil
  // ist nur gemalt und kann selbst keine Tipps annehmen; deshalb prüfen wir
  // hier, ob der Tipp im Pfeilbereich am linken oder rechten Rand liegt, und
  // fangen ihn ab, bevor er den (verdeckten) Chip darunter wählen würde.
  const PFEIL_BREITE = 40; // Pixel, wie in style.css

  // Liegt dieser Tipp (oder Mausklick) auf einem der Rand-Pfeile? Rückgabe:
  // "links", "rechts" oder null. Nur echte Tipps und Mausklicks haben eine
  // Position – eine Auswahl per Tastatur (Enter/Leertaste auf einem Chip)
  // gilt nie einem Pfeil.
  function pfeilUnter(e) {
    if (e.detail === 0 || !(e.target instanceof Node) || !chipBox.contains(e.target)) return null;
    const rand = chipBox.getBoundingClientRect();
    if (chipBox.classList.contains("hat-mehr-links") && e.clientX < rand.left + PFEIL_BREITE) {
      return "links";
    }
    if (chipBox.classList.contains("hat-mehr-rechts") && e.clientX > rand.right - PFEIL_BREITE) {
      return "rechts";
    }
    return null;
  }

  chipBox.addEventListener(
    "click",
    (e) => {
      const pfeil = pfeilUnter(e);
      if (!pfeil) return;
      e.stopPropagation(); // der Chip unter dem Pfeil bekommt den Tipp nicht
      chipBox.scrollBy({
        left: (pfeil === "rechts" ? 0.7 : -0.7) * chipBox.clientWidth,
        behavior: "smooth",
      });
    },
    true, // „true“: diese Prüfung kommt vor den Chips an die Reihe
  );

  // Fenstergröße geändert oder Handy gedreht: Pfeile und Position nachführen.
  window.addEventListener("resize", () => {
    aktualisiereChipRand();
    zentriereAktivenChip();
  });

  // -----------------------------------------------------------------------
  // Karten-Ebenen einmalig anlegen.
  // -----------------------------------------------------------------------
  function ebenenSicherstellen() {
    if (map.getSource(SRC_OBJ)) return;

    const leer = { type: "FeatureCollection", features: [] };
    map.addSource(SRC_OBJ, { type: "geojson", data: leer });
    map.addSource(SRC_SEL, { type: "geojson", data: leer });
    map.addSource(SRC_PROG, { type: "geojson", data: leer });

    // Farb-Zuordnung je Typ (alle Objekte sind Vielecke).
    const fuellFarbe = ["match", ["get", "typ"]];
    const randFarbe = ["match", ["get", "typ"]];
    Object.entries(TYPEN).forEach(([k, t]) => {
      fuellFarbe.push(k, t.farbe);
      randFarbe.push(k, t.rand);
    });
    fuellFarbe.push("#cccccc");
    randFarbe.push("#999999");

    // Flächen und Bäume (alles außer den Linien-Objekten).
    const keineLinie = ["!=", ["get", "art"], "linie"];
    map.addLayer({
      id: LAYER_FILL,
      type: "fill",
      source: SRC_OBJ,
      filter: keineLinie,
      paint: { "fill-color": fuellFarbe, "fill-opacity": 0.5 },
    });
    // Der Rand: durchgezogen – außer bei den Typen mit „gestrichelt“ in
    // TYPEN (dem Nachbarbaum). Die bekommen eine eigene Ebene mit
    // gestricheltem Rand, gleich darüber: Die Karte kann die Strichelung nicht
    // je Objekt wechseln, nur je Ebene. (Ein Strich ist 3, eine Lücke 2
    // Strichbreiten lang – bei 2 Bildpunkten Breite also 6 und 4 Bildpunkte.)
    const gestrichelt = Object.keys(TYPEN).filter((k) => TYPEN[k].gestrichelt);
    const istGestrichelt = ["in", ["get", "typ"], ["literal", gestrichelt]];
    map.addLayer({
      id: "ed-linie",
      type: "line",
      source: SRC_OBJ,
      filter: ["all", keineLinie, ["!", istGestrichelt]],
      paint: { "line-color": randFarbe, "line-width": 2 },
    });
    map.addLayer({
      id: LAYER_GESTRICHELT,
      type: "line",
      source: SRC_OBJ,
      filter: ["all", keineLinie, istGestrichelt],
      paint: { "line-color": randFarbe, "line-width": 2, "line-dasharray": [3, 2] },
    });

    // Linien-Objekte (Zaun, Hecke): je Typ in eigener Farbe – über den
    // Flächen. Ein Zaun ist ein Strich in fester Stärke, eine Hecke ein Band
    // in ihrer echten Breite, mit runden Enden und Ecken (siehe bandBreite).
    const linienFarbe = ["match", ["get", "typ"]];
    const strichStaerke = ["match", ["get", "typ"]];
    Object.entries(TYPEN)
      .filter(([, t]) => t.art === "linie")
      .forEach(([k, t]) => {
        linienFarbe.push(k, t.farbe);
        if (t.breite) strichStaerke.push(k, t.breite);
      });
    linienFarbe.push("#6b7280");
    strichStaerke.push(3);
    const linienBreite = bandBreite(strichStaerke);
    map.addLayer({
      id: LAYER_LINIEN,
      type: "line",
      source: SRC_OBJ,
      filter: ["==", ["get", "art"], "linie"],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": linienFarbe,
        "line-width": linienBreite,
        // (Die ausgewählte Hecke scheint durch: So sieht man im Luftbild
        // darunter, ob ihre Breite passt.)
        "line-opacity": ["case", ["==", ["get", "gewaehlt"], true], 0.55, 0.9],
      },
    });

    // Die offenen Vorschläge der Ladung, die gerade geprüft wird – in den
    // Farben ihres Typs (ein Nachbarbaum also hell), aber durchscheinender
    // und gestrichelt: Sie gehören noch nicht zum Plan. Der gerade in der
    // Prüf-Karte gezeigte („gezeigt“) ist kräftiger. Ihre Nummern stehen als
    // kleine Schilder darüber (siehe zeichneVorschlaege). Sie liegen über
    // den Objekten des Plans – so sieht man auch einen Vorschlag auf dem
    // Rasen –, aber unter der Hervorhebung des ausgewählten Objekts.
    map.addSource(SRC_VOR, { type: "geojson", data: leer });
    const gezeigt = ["==", ["get", "gezeigt"], true];
    map.addLayer({
      id: LAYER_VOR_FILL,
      type: "fill",
      source: SRC_VOR,
      filter: keineLinie,
      paint: { "fill-color": fuellFarbe, "fill-opacity": ["case", gezeigt, 0.55, 0.3] },
    });
    map.addLayer({
      id: LAYER_VOR_RAND,
      type: "line",
      source: SRC_VOR,
      filter: keineLinie,
      paint: { "line-color": randFarbe, "line-width": ["case", gezeigt, 3, 2], "line-dasharray": [2, 1.5] },
    });
    // Eine Hecke ist auch als Vorschlag so breit zu sehen, wie sie erkannt
    // wurde: ein durchscheinendes Band – und an seinen beiden Längsseiten der
    // gestrichelte Rand, wie bei Bäumen und Häusern („line-gap-width“: Die
    // Karte zeichnet den Strich dann links und rechts neben dem Band).
    map.addLayer({
      id: LAYER_VOR_LINIE_RAND,
      type: "line",
      source: SRC_VOR,
      filter: ["==", ["get", "art"], "linie"],
      layout: { "line-join": "round" },
      paint: {
        "line-color": randFarbe,
        "line-gap-width": linienBreite,
        "line-width": ["case", gezeigt, 3, 2],
        "line-dasharray": [2, 1.5],
      },
    });
    map.addLayer({
      id: LAYER_VOR_LINIE,
      type: "line",
      source: SRC_VOR,
      filter: ["==", ["get", "art"], "linie"],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": linienFarbe,
        "line-width": linienBreite,
        "line-opacity": ["case", gezeigt, 0.7, 0.45],
      },
    });

    // Die Vorschau des Zauberstabs (siehe „Der Zauberstab“): die Fläche, die
    // er gerade umfährt – in den Farben ihres Typs, durchscheinend und
    // gestrichelt wie ein Vorschlag (sie gehört ja noch nicht zum Plan).
    // Sie liegt über allem, was im Plan steht.
    map.addSource(SRC_ZAUBER, { type: "geojson", data: leer });
    map.addLayer({
      id: LAYER_ZAUBER_FILL,
      type: "fill",
      source: SRC_ZAUBER,
      paint: { "fill-color": fuellFarbe, "fill-opacity": 0.45 },
    });
    map.addLayer({
      id: LAYER_ZAUBER_RAND,
      type: "line",
      source: SRC_ZAUBER,
      paint: { "line-color": randFarbe, "line-width": 3, "line-dasharray": [2, 1.5] },
    });

    // Hervorhebung des ausgewählten Objekts.
    map.addLayer({
      id: "ed-sel-linie",
      type: "line",
      source: SRC_SEL,
      filter: ["!", ["has", "band"]],
      paint: { "line-color": "#16a34a", "line-width": 4 },
    });
    // … bei einer Hecke rund um ihr Band (wie um eine Fläche), so breit sie ist.
    map.addLayer({
      id: "ed-sel-hecke",
      type: "line",
      source: SRC_SEL,
      filter: ["has", "band"],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": "#16a34a", "line-gap-width": bandBreite(HECKE_MIN_PX), "line-width": 4 },
    });

    // Gerade gezeichnete Hecke: ihr Band, so breit, wie sie wird – es scheint
    // durch und liegt unter der gestrichelten Linie.
    map.addLayer({
      id: "ed-prog-hecke",
      type: "line",
      source: SRC_PROG,
      filter: ["has", "band"],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": TYPEN.hecke.farbe, "line-width": bandBreite(HECKE_MIN_PX), "line-opacity": 0.6 },
    });
    // Gerade gezeichnete Fläche.
    map.addLayer({
      id: "ed-prog-linie",
      type: "line",
      source: SRC_PROG,
      filter: ["==", ["geometry-type"], "LineString"],
      paint: { "line-color": "#16a34a", "line-width": 2, "line-dasharray": [2, 1] },
    });
    // (Die erste Ecke einer Fläche ist etwas größer, sobald ein Tipp auf sie
    // die Fläche schließt – siehe ERSTE_ECKE_PUNKT_PX; dazu kommt der weiße
    // Rand von 2 Bildpunkten.)
    map.addLayer({
      id: "ed-prog-punkte",
      type: "circle",
      source: SRC_PROG,
      filter: ["==", ["geometry-type"], "Point"],
      paint: {
        "circle-radius": ["case", ["==", ["get", "schliesst"], true], ERSTE_ECKE_PUNKT_PX - 2, PUNKT_PX - 2],
        "circle-color": "#16a34a",
        "circle-stroke-color": "#ffffff",
        "circle-stroke-width": 2,
      },
    });
  }

  // Ein Objekt -> GeoJSON-Feature (ein Vieleck – bei Zaun und Hecke eine Linie).
  function alsFeature(o) {
    let geometry;
    if (o.art === "kreis") {
      geometry = { type: "Polygon", coordinates: [kreisRing(o.center, o.radius)] };
    } else if (o.art === "linie") {
      geometry = { type: "LineString", coordinates: o.coords };
    } else if (o.multi) {
      // Zusammengesetzte Fläche (z. B. die Rasen-Restfläche).
      geometry = { type: "MultiPolygon", coordinates: o.multi };
    } else {
      // Von Hand gezeichnete Fläche – in ihren Teilstücken (fast immer ist
      // das einfach die Fläche selbst, siehe „teilstuecke“ in messen.js). So
      // wird auch bei über Kreuz angetippten Ecken genau das gefüllt, was als
      // Fläche zählt.
      geometry = { type: "MultiPolygon", coordinates: teilstuecke(o.coords) };
    }
    const properties = { id: o.id, typ: o.typ, art: o.art };
    if (istHecke(o)) properties.band = bandMass(o);
    return { type: "Feature", properties, geometry };
  }

  // Wie breit (Bildpunkte) ist das Band dieser Hecke bei der Zoomstufe
  // BAND_ZOOM? Dort ist die ganze Welt – 360 Längengrade – 512 · 2^BAND_ZOOM
  // Bildpunkte breit; wie viele Meter ein Grad an dieser Stelle misst, weiß
  // messen.js.
  function bandMass(o) {
    const pxJeGrad = (512 * 2 ** BAND_ZOOM) / 360;
    return (heckenBreite(o) * pxJeGrad) / meterJeGrad(o.coords[0])[0];
  }

  function zeichneObjekte() {
    ebenenSicherstellen();
    // In Stapelfolge zeichnen (siehe „rang“ in TYPEN): Was später in der
    // Liste steht, liegt auf der Karte oben. Bei gleichem Rang bleibt die
    // Reihenfolge des Anlegens erhalten – nur liegt eine schmalere Linie über
    // einer breiteren: Sonst verschwände ein Zaun unter dem Band der Hecke,
    // die an ihm wächst.
    const gestapelt = [...objekte].sort(
      (a, b) => rangVon(a) - rangVon(b) || heckenBreite(b) - heckenBreite(a),
    );
    map.getSource(SRC_OBJ).setData({
      type: "FeatureCollection",
      features: gestapelt.map((o) => {
        const f = alsFeature(o);
        if (istHecke(o) && o.id === selektiertId) f.properties.gewaehlt = true;
        return f;
      }),
    });
    // Auswahl-Hervorhebung mitführen.
    const sel = objekte.find((o) => o.id === selektiertId);
    map.getSource(SRC_SEL).setData(
      sel
        ? { type: "FeatureCollection", features: [alsFeature(sel)] }
        : { type: "FeatureCollection", features: [] },
    );
  }

  function zeichneFortschritt() {
    ebenenSicherstellen();
    const features = [];
    if (punkte.length >= 2) {
      const linie = { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: punkte } };
      // Eine Hecke ist schon beim Zeichnen so breit zu sehen, wie sie wird.
      const hecke = neueLinie();
      if (modus === "linie" && istHecke(hecke)) linie.properties.band = bandMass(hecke);
      features.push(linie);
    }
    // Ab drei Ecken schließt ein Tipp auf die erste die Fläche (siehe Klick
    // auf die Karte): Sie ist dann etwas größer zu sehen – wenn ein Tipp auf
    // den ganzen größeren Punkt schließt (fehlt vielleicht noch eine Ecke nah
    // an der ersten, schließt dort nicht jeder Tipp, siehe ersteEcke). Das
    // hängt vom Maßstab ab: Nach dem Zoomen wird neu gezeichnet (siehe
    // „moveend“).
    const schliessbar =
      modus === "frei" && punkte.length >= 3 && ersteEcke().rundumSchliessend(ERSTE_ECKE_PUNKT_PX);
    punkte.forEach((p, i) =>
      features.push({
        type: "Feature",
        properties: { schliesst: schliessbar && i === 0 },
        geometry: { type: "Point", coordinates: p },
      }),
    );
    map.getSource(SRC_PROG).setData({ type: "FeatureCollection", features });
  }

  // -----------------------------------------------------------------------
  // Speichern / Laden
  // -----------------------------------------------------------------------
  // Die Objekte gehören zum geöffneten Garten und werden mit ihm gespeichert.
  //
  // fuehreNach() ist DIE zentrale Stelle für alles, was nach einer Änderung
  // am Plan mitziehen muss. Jede Änderung endet hier (über speichere()), und
  // einmal läuft sie beim Öffnen des Editors – dann ohne zu speichern: Das
  // bloße Öffnen eines Gartens schreibt nichts.
  //   1. Der Rest-Rasen bekommt seine neue Form (Grundstück minus alle
  //      anderen Flächen). Ist nichts mehr frei, fällt er weg; scheitert das
  //      Rechnen, bleibt er, wie er war (siehe bilanz.js).
  //   2. Der Plan wird gespeichert – samt den Vorschlägen (offen und
  //      beantwortet), wenn in diesem Garten schon gesucht wurde: die von
  //      Teil A und die für Rasen und Wege (Teil B), je in ihrem Feld.
  //      Wartet noch, was eine Suche gefunden hat, steht es im Garten schon
  //      so, wie es jetzt in den Plan käme (siehe standZumSpeichern): Lädt
  //      die Seite neu – am iPhone tut Safari das oft –, ist es da statt
  //      still weg (Fund der Abnahme von Schritt 4). Im Editor ändert das
  //      nichts: Karte, Prüf-Karte, Zähler und Verlauf kennen es erst, wenn
  //      es wirklich eingetragen wird. (Ausnahme: Teil B, wenn gar keine
  //      Prüfung mehr läuft, auf die er wartet – siehe wartenderTeilB.)
  //   3. Die Flächenbilanz oben wird neu gerechnet und angezeigt. Offene
  //      Vorschläge zählen darin nicht mit (eine Zeile sagt das – sie zählt
  //      die offenen beider Teile).
  function fuehreNach(mitSpeichern) {
    objekte = mitAktuellemRestRasen(objekte, parcelGeom);
    if (garten) {
      const stand = standZumSpeichern();
      garten.objekte = stand.objekte;
      for (const feld of ["vorschlaege", "flaechenvorschlaege"]) {
        if (stand[feld]) garten[feld] = stand[feld];
        else delete garten[feld];
      }
      if (mitSpeichern) {
        // Klappt das Speichern nicht (Speicher des Browsers voll oder
        // gesperrt), muss man das sehen – sonst wäre die Arbeit beim nächsten
        // Öffnen unbemerkt verloren. Die Warnung bleibt, bis es wieder klappt
        // – auch wenn der Editor zwischendurch geschlossen und wieder
        // geöffnet wird.
        speicherFehler = !speichereGarten(garten);
        zeigeSpeicherWarnung();
      }
    }
    // (Erst nach dem Speichern: Beim allerersten Speichern kann der Garten
    // noch einen anderen Namen bekommen, falls seiner inzwischen vergeben ist.)
    bilanzKarte.fuelle({
      name: garten ? garten.name : "",
      flurstuecke: parcelsData,
      grundstueck: parcelGeom,
      objekte,
      offeneVorschlaege: offeneZahl(),
    });
  }

  // Plan und Vorschläge, wie sie gespeichert werden: { objekte, vorschlaege,
  // flaechenvorschlaege } – so, wie „Schließen“ sie jetzt hinterließe. Hat
  // eine Suche etwas gefunden, das noch warten muss (siehe wennFrei), ist es
  // darin schon eingetragen – in derselben Reihenfolge wie später im Editor:
  // erst die Gebäude (ein Rest-Rasen spart sie aus), dann Teil A und Teil B,
  // beide mit dem Plan samt diesen Gebäuden geordnet. (Liegt von der vorigen
  // Suche noch ein Teil B bereit, gilt der neuere.)
  function standZumSpeichern() {
    const { gebaeude, teilA, teilB } = suche || {};
    const plan = gebaeude ? mitAktuellemRestRasen([...objekte, ...gebaeude], parcelGeom) : objekte;
    const b = teilB || teilBBereit;
    return {
      objekte: plan,
      vorschlaege: (teilA && teilAStand(teilA, plan).neu) || vorschlaegeZumSpeichern("A"),
      flaechenvorschlaege: (b && b.erg && teilBStand(b, plan).neu) || vorschlaegeZumSpeichern("B"),
    };
  }

  // Muss warten, was eine Suche gefunden hat, kommt es trotzdem gleich in den
  // gespeicherten Garten – im Editor ändert das nichts, und ein Schritt für
  // „Rückgängig“ ist es nicht. Gespeichert wird dafür nur, wenn es etwas
  // ändert: Sonst käme ein leerer Garten in „Meine Gärten“, oder ein
  // unveränderter bekäme ein neues Datum.
  function sichereWartendes() {
    if (!garten) return;
    const stand = standZumSpeichern();
    const wieImGarten = (feld) => JSON.stringify(stand[feld] || null) === JSON.stringify(garten[feld] || null);
    if (!Object.keys(stand).every(wieImGarten)) fuehreNach(true);
  }

  // Die Warnung „nicht gespeichert“ zeigen oder wegnehmen (je nach
  // speicherFehler). Sie steht unter den Knöpfen der Leiste: Kommt oder geht
  // sie, rücken die Knöpfe ein Stück hoch oder hinunter (am Handy hat sie
  // zwei Zeilen). Mitten in einem Tipp darf das nicht geschehen: Tippt man
  // nach einem Namen gleich auf „Fertig“, verlässt der Name das Feld, sobald
  // der Knopf gedrückt ist, und wird gespeichert. Klappt das nicht (Speicher
  // voll) und erschiene die Warnung sofort, rückte „Fertig“ unter dem Finger
  // weg – das Loslassen träfe die Warnung, und erst ein zweiter Tipp wirkte
  // (gefunden beim Einbau von Fahrplan-Schritt 3). Darum wartet die Warnung,
  // bis der Tipp vorbei ist – nur einen Augenblick.
  //
  // Läuft gerade ein Tipp oder Klick? Vom Drücken („mousedown“ – der Browser
  // meldet es auch für einen Tipp mit dem Finger, gleich nach dem Abheben)
  // bis nach dem Klick, der mit dem Loslassen („mouseup“) im selben
  // Augenblick kommt: „setTimeout“ wartet, bis auch er bei seinem Ziel war.
  // Wir hören vor allen anderen zu („true“) – noch bevor das Drücken den
  // Fokus verschiebt und damit den Namen speichert. Spätestens nach
  // WARNUNG_SPAETESTENS_MS gilt der Tipp als vorbei.
  let tippLaeuft = false;
  let tippTimer = null;
  let warnungWartet = false; // soll sie nach dem laufenden Tipp kommen (oder gehen)?
  function zeigeSpeicherWarnung() {
    if (tippLaeuft) {
      warnungWartet = true;
      return;
    }
    warnungStellen();
  }
  function tippZuEnde() {
    clearTimeout(tippTimer);
    tippLaeuft = false;
    if (!warnungWartet) return;
    warnungWartet = false;
    warnungStellen();
  }
  // (Erscheint sie neu, hören das auch Vorlese-Programme – einmal, nicht bei
  // jeder weiteren Änderung, und nur, solange der Editor offen ist; siehe
  // sageAn.)
  function warnungStellen() {
    if (warnung.hidden === !speicherFehler) return; // (steht schon richtig)
    warnung.hidden = !speicherFehler;
    ansageWarnung = speicherFehler && aktiv;
    ansageStellen();
  }
  document.addEventListener(
    "mousedown",
    () => {
      tippLaeuft = true;
      clearTimeout(tippTimer);
      tippTimer = setTimeout(tippZuEnde, WARNUNG_SPAETESTENS_MS);
    },
    true,
  );
  document.addEventListener("mouseup", () => setTimeout(tippZuEnde, 0), true);

  // Ansagen für Vorlese-Programme (VoiceOver am iPhone). Den Hinweis der
  // Leiste sagen sie nicht von selbst an – zum Glück: Er ändert sich beim
  // Zeichnen mit jeder Ecke, und zum Ausmessen stehen kurz alle möglichen
  // Texte in ihm (siehe platzFuerLeiste). Was man aber hören muss, schreibt
  // der Editor zusätzlich in einen eigenen, unsichtbaren Ansagebereich
  // (#ed-ansage in index.html, role="status"):
  //   - die Sätze des Zauberstabs („Rasen, rund 120 m² – …“),
  //   - was die laufende Suche tut, und was sie am Ende sagt,
  //   - das Ende der Prüfung (solange sie läuft, sagt die Prüf-Karte ihre
  //     Statuszeile selbst an),
  //   - Meldungen, die nur einmal erscheinen: warum ein Tipp nicht zählte,
  //     „Die letzte Änderung ist zurückgenommen.“, „nicht gespeichert“ …
  // Nie die gewöhnlichen Hinweise („Tippe auf die Karte …“).
  //
  // sageAn(text) bekommt, was davon jetzt in der Leiste steht – oder "", wenn
  // dort ein gewöhnlicher Hinweis steht: Dann ist der Bereich leer (das hört
  // man nicht), und dieselbe Meldung wird ein andermal wieder angesagt. Steht
  // der Text schon da, geschieht nichts – außer er gehört zu etwas Neuem
  // („neu“: die einmaligen Hinweise, siehe einmalHinweis). Von fünfmal
  // „Rückgängig“ soll jedes zu hören sein, obwohl die Leiste fünfmal dasselbe
  // sagt. Einen unveränderten Text sagen Vorlese-Programme aber nicht noch
  // einmal an – darum wird der Bereich dafür kurz geleert. Geschrieben wird
  // erst einen Augenblick später (ANSAGE_NACH_MS): So zählt, was am Ende eines
  // Tipps in der Leiste steht, nicht jeder Zwischenstand.
  let ansageText = ""; // was von der Leiste im Bereich steht (oder gleich)
  let ansageWarnung = false; // ist „nicht gespeichert“ neu und noch nicht angesagt?
  let ansageUhr = 0;
  function sageAn(text, neu = false) {
    if (text === ansageText && !neu) return;
    ansageText = text;
    if (neu) ansage.textContent = "";
    ansageStellen();
  }
  function ansageStellen() {
    clearTimeout(ansageUhr);
    ansageUhr = setTimeout(() => {
      const teile = [ansageText];
      if (ansageWarnung) teile.unshift(warnung.textContent.replace(/\s+/g, " ").trim());
      ansageWarnung = false;
      const neu = teile.filter(Boolean).join(" ");
      if (ansage.textContent !== neu) ansage.textContent = neu;
    }, ANSAGE_NACH_MS);
  }
  // Der Editor schließt: Es gibt nichts mehr anzusagen.
  function ansageLeeren() {
    clearTimeout(ansageUhr);
    ansageText = "";
    ansageWarnung = false;
    ansage.textContent = "";
  }

  // Eine Meldung sofort in die Leiste schreiben – etwa, warum ein Tipp nicht
  // zählte. Sie steht bis zur nächsten Aktion da (dann schreibt aktualisiere
  // wieder den üblichen Hinweis) und wird angesagt.
  function zeigeMeldung(text) {
    hint.textContent = text;
    sageAn(text);
  }

  // Die Vorschläge eines Teils („A“ oder „B“, siehe TEILE) – und ihre
  // offenen. setzeVorschlaege legt einen neuen Stand für einen Teil fest.
  const vorschlaegeVon = (teil) => (teil === "B" ? flaechenvorschlaege : vorschlaege);
  const offenVon = (teil) => {
    const z = vorschlaegeVon(teil);
    return z ? z.offen : [];
  };
  function setzeVorschlaege(teil, z) {
    if (teil === "B") flaechenvorschlaege = z;
    else vorschlaege = z;
  }

  // Wie viele Vorschläge sind noch offen – in beiden Teilen zusammen?
  // (So zählen Leiste, „Vorschläge prüfen (n)“ und die Flächenbilanz.)
  // Dazu kommt ein Teil B, der wartet, obwohl gar keine Prüfung mehr läuft
  // (siehe wartenderTeilB).
  const offeneZahl = () => offenVon("A").length + offenVon("B").length + wartendeZahl();

  // Liegt Teil B (Rasen und Wege) bereit und wartet auf eine Prüfung von
  // Teil A, die gar nicht mehr läuft? Das ist so, wenn „Rückgängig“ das
  // Eintreffen von Teil A zurückgenommen hat: Im gespeicherten Garten stehen
  // seine Vorschläge schon (siehe fuehreNach) – dann muss auch der Editor
  // sie nennen, sonst tauchten sie erst nach „Schließen“ und Öffnen auf
  // (Fund der Endprüfung von Schritt 4). Eingetragen wird er trotzdem erst
  // mit „Vorschläge prüfen“ (oder „Schließen“): Ein neuer Schritt nähme
  // „Wiederholen“ sonst die Vorschläge von Teil A. Rückgabe: seine
  // Vorschläge, so wie sie gespeichert sind – oder null.
  function wartenderTeilB() {
    const b = teilBBereit;
    if (!b || !b.erg || b.wartetAuf !== "pruefung" || pruefung || aenderung) return null;
    const { neu } = teilBStand(b);
    return neu && neu.offen.length > 0 ? neu : null;
  }
  // Wie viele das mehr sind, als der Editor schon zählt (sie ersetzen die
  // offenen einer früheren Suche).
  function wartendeZahl() {
    const w = wartenderTeilB();
    return w ? w.offen.length - offenVon("B").length : 0;
  }

  // Was die Leiste sagt, solange Vorschläge offen sind: „9 Vorschläge sind
  // noch offen – …“ – sind es nur welche für Rasen und Wege, mit deren
  // Namen davor („Rasen und Wege: 3 Vorschläge sind noch offen – …“, aus
  // flaechenvorschlaege.js). Ist nichts offen: null.
  function offenText() {
    const a = offenVon("A").length;
    const b = offenVon("B").length + wartendeZahl();
    if (a + b === 0) return null;
    return a > 0 ? V.LEISTE.offen(a + b) : FV.LEISTE.offen(b);
  }

  // Die Vorschläge eines Teils, wie sie gespeichert werden. Läuft gerade
  // „Ändern“ in diesem Teil, so, wie „Fertig“ sie hinterließe: Was das
  // Objekt inzwischen neu abdeckt (ein Vorschlag, auf den es gezogen wurde),
  // ist darin schon entfallen (siehe schliesseAenderung in pruefung.js). Im
  // Editor bleibt das bis zum Ende von „Ändern“ aufgeschoben – aber wird die
  // Seite vorher neu geladen (am iPhone lädt Safari Seiten im Hintergrund
  // oft neu), stünde sonst ein Vorschlag offen, den das Objekt längst
  // abdeckt, und „Stimmt“ darauf legte einen zweiten Baum an dieselbe Stelle
  // (Fund der Prüfung von Schritt 2). (Fehlt das Objekt – „Rückgängig“ hat
  // auch „Ändern“ selbst zurückgenommen –, gilt der Stand, wie er ist.)
  function vorschlaegeZumSpeichern(teil) {
    const z = vorschlaegeVon(teil);
    if (!aenderung || aenderung.teil !== teil || !objekte.some((o) => o.id === aenderung.objektId)) return z;
    return TEILE[teil].P.schliesseAenderung({
      objekte,
      vorschlaegeVorher: aenderung.vorschlaegeVorher,
      vorschlag: aenderung.vorschlag,
      objektId: aenderung.objektId,
    }).vorschlaege;
  }

  // Nach jeder Änderung am Plan aufzurufen. „uebernommen“: Die Änderung kam
  // nicht von Hand, sondern aus einem Vorschlag („Stimmt“, „Alle
  // übernehmen“, der Anfang von „Ändern“) oder aus dem Kataster
  // („Automatisch erfassen“) – siehe vorschlaegeNachHandarbeit.
  function speichere({ uebernommen = false } = {}) {
    // Wurde eben eine Ecke gelöscht (siehe „Ecke löschen“), gilt das nach
    // einer weiteren Änderung nicht mehr: Der Hinweis dazu wäre veraltet, und
    // Entf wirkt dann wieder wie gewohnt.
    if (eckeGewaehlt && eckeGewaehlt.nr === null) eckeGewaehlt = null;
    // Was die Nutzerin selbst gezeichnet oder geändert hat, braucht vielleicht
    // keinen Vorschlag mehr. (Nicht, solange „Ändern“ läuft: Dort zählt erst,
    // wie das Objekt am Ende ist – siehe aenderungAbschliessen.)
    if (!uebernommen && !aenderung) vorschlaegeNachHandarbeit();
    const hatteRestRasen = objekte.some(istRestRasen);
    fuehreNach(true);
    // Ist nichts mehr frei, fällt der Rest-Rasen weg (siehe bilanz.js). Das
    // soll nicht unbemerkt geschehen. (Wer ihn selbst löscht, braucht keinen
    // Hinweis – dann ist er hier schon nicht mehr in der Liste.)
    if (hatteRestRasen && !objekte.some(istRestRasen)) {
      einmalHinweis =
        "Es ist nichts mehr frei – der Rest-Rasen ist deshalb weggefallen. „Rückgängig“ holt ihn zurück.";
    }
    // Für „Rückgängig“: den Stand vor dieser Änderung merken. (Hat sich gar
    // nichts geändert – etwa nach einem Tipp auf einen Griff, ohne zu ziehen
    // –, ist das kein eigener Schritt.)
    const stand = planAlsText();
    if (stand !== letzterStand) {
      verlauf.merke(letzterStand);
      letzterStand = stand;
    }
  }

  // Die offenen Vorschläge nach einer Änderung von Hand: Was die Nutzerin
  // eben selbst gezeichnet oder in seiner Form geändert hat, macht einen
  // Vorschlag an derselben Stelle überflüssig – er entfällt (ohne Antwort;
  // bei der nächsten Suche hält ihn das Objekt fern). Verglichen wird der
  // Plan vor der Änderung (letzterStand) mit dem Plan jetzt; die Regeln
  // stehen in vorschlaege.js bzw. flaechenvorschlaege.js (entfallenDurch –
  // je Teil seine) und pruefung.js (ohneEntfallene: Was dasselbe Objekt
  // schon vorher abdeckte – etwa die überlappende Krone eines Nachbarbaums
  // –, bleibt offen). Das gilt für beide Teile.
  function vorschlaegeNachHandarbeit() {
    if (!offeneZahl()) return;
    let vorher;
    try {
      vorher = JSON.parse(letzterStand).objekte;
    } catch {
      return; // (kommt nicht vor: letzterStand ist immer ein Stand des Plans)
    }
    const aenderungen = handAenderungen(vorher, objekte);
    for (const teil of ["A", "B"]) {
      const z = vorschlaegeVon(teil);
      if (!z || !z.offen.length) continue;
      const offen = TEILE[teil].P.ohneEntfallene(z.offen, aenderungen);
      if (offen.length !== z.offen.length) setzeVorschlaege(teil, { ...z, offen });
    }
  }

  // -----------------------------------------------------------------------
  // Rückgängig / Wiederholen
  // -----------------------------------------------------------------------
  // Nach jeder Änderung merkt sich der Verlauf den Stand davor (siehe
  // „speichere“). Ein Stand ist der ganze Plan als Text – genau so, wie er
  // auch gespeichert wird: die Objekte und die Vorschläge beider Teile (so
  // ist auch jede Antwort der Prüfung ein Schritt, und das Eintreffen von
  // Rasen und Wegen ebenso). Das ist einfach und sicher: Beim Zurücknehmen
  // wird nichts „zurückgerechnet“, sondern der frühere Plan wieder
  // eingesetzt. (Ein wartender Teil B – teilBBereit – gehört nicht dazu, auch
  // wenn er im gespeicherten Garten schon steht, siehe fuehreNach.)
  const planAlsText = () => JSON.stringify({ objekte, vorschlaege, flaechenvorschlaege });

  // Wird gerade gezeichnet und sind schon Punkte gesetzt? Dann nimmt
  // „Rückgängig“ zuerst diese Punkte zurück (wie „Punkt zurück“).
  const zeichnetGerade = () => punkte.length > 0;

  // Setzt einen früheren (oder späteren) Stand des Plans wieder ein. „wie“:
  // "rueckgaengig" oder "wiederholen" (für die Prüfung der Vorschläge, siehe
  // nachVerlaufInDerPruefung).
  function stelleHer(stand, meldung, wie) {
    const vorher = objekte;
    const vorschlaegeVorher = { A: vorschlaege, B: flaechenvorschlaege };
    const s = JSON.parse(stand);
    objekte = s.objekte;
    vorschlaege = s.vorschlaege || null;
    flaechenvorschlaege = s.flaechenvorschlaege || null;
    // Wurde dabei die Größe eines Baums zurückgenommen (oder wiederholt)?
    // Dann wird der nächste Baum wieder so groß wie er – wie nach dem Ziehen
    // an seinem Rand-Griff. Sonst bleibt die Größe für den nächsten Baum, wie
    // sie ist (auch wenn gerade ein anderer Baum ausgewählt ist).
    objekte.forEach((o) => {
      const alt = o.art === "kreis" && vorher.find((v) => v.id === o.id && v.art === "kreis");
      if (alt && alt.radius !== o.radius) baumRadius = o.radius;
    });
    // Ebenso bei einer Hecke, deren Breite zurückgenommen wurde: Die nächste
    // wird wieder so breit wie sie.
    objekte.filter(istHecke).forEach((o) => {
      const alt = vorher.find((v) => v.id === o.id && istHecke(v));
      if (alt && alt.breite !== o.breite) heckeBreite = o.breite;
    });
    // Ist das Eintreffen von Teil B zurückgenommen und Teil A wieder offen,
    // liegt Teil B wieder bereit: Er kommt nach der neuen Antwort wie beim
    // ersten Mal (vorher war er dann still verloren – Fund der Abnahme von
    // Schritt 4). Ist Teil A wieder durch („Wiederholen“) oder selbst
    // zurückgenommen, nicht – dann bringt „Wiederholen“ ihn. (Liegt schon
    // das Ergebnis einer neueren Suche bereit, bleibt es dabei.)
    if (teilBZuletzt && (!teilBBereit || teilBBereit === teilBZuletzt.b)) {
      const zurueck = teilBZuletzt.vorher === JSON.stringify(flaechenvorschlaege);
      teilBBereit = zurueck && offenVon("A").length > 0 ? teilBZuletzt.b : null;
    }
    fuehreNach(true); // speichern und Flächenbilanz nachführen
    letzterStand = planAlsText();
    einmalHinweis = meldung;
    // Hat „Rückgängig“ das Eintreffen von Rasen und Wegen zurückgenommen?
    // Daran zu erkennen: Vorher waren Vorschläge von Teil B offen, jetzt ist
    // keiner mehr da – und an den Objekten hat sich nichts geändert. Das
    // sagt die Leiste mit einem eigenen Satz: Sonst verschwänden zwölf
    // Vorschläge ohne ein Wort (Fund der Abnahme von Schritt 4). Was sie
    // sonst noch zu Rasen und Wegen sagen wollte (hinweisB, etwa „… darum
    // kommen Rasenflächen nur einzeln“), gilt damit nicht mehr.
    const offenVorherB = vorschlaegeVorher.B ? vorschlaegeVorher.B.offen.length : 0;
    if (wie === "rueckgaengig" && offenVorherB > 0 && offenVon("B").length === 0 && JSON.stringify(vorher) === JSON.stringify(s.objekte)) {
      einmalHinweis = FV.LEISTE.zurueckgenommen;
      hinweisB = null;
    }
    // (Was der Zauberstab zuletzt sagte – „Übernommen. …“, „Diese Fläche ist
    // schon eingezeichnet.“ –, gilt für diesen Stand nicht mehr.)
    if (zauber) zauberNeuAnsetzen();
    if (!nachVerlaufInDerPruefung(vorschlaegeVorher, wie)) nachPlanwechsel();
  }

  // Der Plan wurde ausgetauscht: Auswahl, Griffe und Karte auf den neuen
  // Stand bringen. Die Objekte sind jetzt andere als vorher (aus dem Text neu
  // aufgebaut) – die Griffe müssen deshalb in jedem Fall neu angelegt werden.
  function nachPlanwechsel() {
    const nochDa = objekte.some((o) => o.id === selektiertId);
    if (modus === "bearbeiten") {
      // Das ausgewählte Objekt bleibt ausgewählt, wenn es das noch gibt.
      selektiere(nochDa ? selektiertId : null);
      return;
    }
    // Beim Zeichnen bleibt das Werkzeug, wie es ist.
    if (!nochDa) selektiertId = null;
    griffeZeigen(objekte.find((o) => o.id === selektiertId) || null);
    zeichneObjekte();
    aktualisiereMasse();
    aktualisiere();
  }

  function rueckgaengig() {
    if (!aktiv) return;
    nameUebernehmen(); // ein eben getippter Name ist die letzte Änderung
    // Zeigt der Zauberstab gerade eine Vorschau (oder rechnet er an einem
    // Tipp)? Dann nimmt „Rückgängig“ zuerst sie zurück – wie den letzten
    // Punkt beim Zeichnen. Am Plan ändert sich dabei nichts.
    if (zauberVorschauOderTipp()) {
      zauberNeuAnsetzen();
      aktualisiere();
      return;
    }
    // Mitten im Zeichnen: den zuletzt gesetzten Punkt zurücknehmen.
    if (zeichnetGerade()) {
      punkte.pop();
      letzteSetzung = -Infinity; // (der zurückgenommene Punkt zählt nicht mehr)
      zeichneFortschritt();
      aktualisiere();
      return;
    }
    // War die letzte Änderung, dass eine Fläche oder Linie fertig wurde (und
    // ist der Plan seitdem unverändert)? Dann kommt die Zeichnung wieder –
    // mit allen Ecken, zum Weiterzeichnen. So kostet eine zu früh
    // geschlossene Fläche (siehe ERSTE_ECKE_PX) nur einen Tipp. Nicht aber,
    // solange die Vorschläge geprüft werden (auch während „Ändern“): Dort
    // nimmt „Rückgängig“ Antworten zurück – eine Zeichnung unter der
    // Prüf-Karte bliebe sonst halb offen liegen (Fund der Prüfung von
    // Schritt 2). Dann nimmt es die Fläche einfach zurück.
    const oeffnen = !pruefung && zuletztFertig && zuletztFertig.nachher === letzterStand ? zuletztFertig : null;
    const stand = verlauf.zurueck(letzterStand);
    if (stand === null) return;
    stelleHer(stand, oeffnen ? null : "Die letzte Änderung ist zurückgenommen.", "rueckgaengig");
    if (oeffnen) zeichnungWiederOeffnen(oeffnen);
  }

  // Eine eben fertig gewordene Zeichnung wieder öffnen (siehe rueckgaengig):
  // dasselbe Werkzeug, dieselben Ecken.
  function zeichnungWiederOeffnen(z) {
    griffeWeg();
    selektiertId = null;
    eckeGewaehlt = null;
    aktiverTyp = z.typ;
    zeigeGewaehltenTyp();
    zentriereAktivenChip();
    modus = z.modus;
    if (modus === "frei") formModus = "frei";
    punkte = z.punkte.map((p) => [...p]);
    letzteSetzung = -Infinity;
    zeichneFortschritt();
    zeichneObjekte();
    aktualisiereMasse();
    einmalHinweis = modus === "linie" ? HINWEIS_LINIE_WIEDER_OFFEN : HINWEIS_WIEDER_OFFEN;
    aktualisiere();
  }

  function wiederhole() {
    // (Mitten im Zeichnen und solange der Zauberstab eine Vorschau zeigt,
    // gibt es nichts zu wiederholen – wie nach einem neuen Punkt.)
    if (!aktiv || zeichnetGerade() || zauberVorschauOderTipp()) return;
    nameUebernehmen(); // (ein neuer Name ist eine neue Änderung)
    const stand = verlauf.vor(letzterStand);
    if (stand !== null) stelleHer(stand, "Die Änderung ist wiederhergestellt.", "wiederholen");
  }

  // Die beiden runden Knöpfe hängen an der Oberkante der Werkzeugleiste (siehe
  // style.css). Nach einem Tipp auf einen von ihnen ändert die Leiste oft
  // ihre Höhe – ein anderer Hinweis, andere Knöpfe –, und sie rückten ein
  // Stück hoch oder hinunter: Ein schneller zweiter Tipp landete dann neben
  // ihnen auf der Karte. Deshalb bleiben sie nach einem Tipp stehen, wo sie
  // waren (siehe VERLAUF_HALTEN_MS), und gleiten erst danach an ihren Platz.
  // Festgehalten wird die Stelle auf dem Bildschirm, nicht der Abstand zur
  // Leiste: Ändert die Leiste in dieser Zeit noch einmal ihre Höhe, bleiben
  // die Knöpfe trotzdem genau dort (siehe den Beobachter der
  // Werkzeugleiste). Tippt man dagegen woanders hin – auf die Karte, einen
  // anderen Knopf –, ist das Festhalten vorbei: Die Knöpfe gleiten gleich an
  // ihren Platz. Sonst schwebten sie womöglich ein Stück über einer jetzt
  // höheren Leiste, mitten über der Karte – und ein Tipp dort auf ein Objekt
  // träfe „Wiederholen“. Solange aber ein Finger auf einem der beiden Knöpfe
  // liegt, bleiben sie, wo sie sind – auch mitten im Gleiten: Sonst glitten
  // sie unter ihm weg, und sein Tipp träfe die Karte.
  const verlaufBox = toolbar.querySelector(".toolbar__verlauf");
  let verlaufTimer = null;
  let verlaufGehalten = null; // Oberkante (Bildpunkte im Fenster) – oder null
  // Sollten die Knöpfe losgleiten, während ein Finger auf einem von ihnen lag?
  // Dann tun sie es erst, wenn sein Tipp vorbei ist (siehe tippVorbei).
  let loslassenAufgeschoben = false;
  function verlaufFesthalten(aktion) {
    // (Stehen sie gerade fest, zählt die Stelle, an der sie stehen.)
    const vorher = verlaufBox.getBoundingClientRect().top;
    aktion();
    clearTimeout(verlaufTimer);
    loslassenAufgeschoben = false;
    verlaufGehalten = toolbar.hidden ? null : vorher;
    verlaufNachrechnen();
    if (verlaufBox.style.transform) {
      verlaufTimer = setTimeout(verlaufZeitUm, VERLAUF_HALTEN_MS);
    } else {
      verlaufGehalten = null; // (sie stehen schon von selbst dort)
    }
  }
  // Die Zeit zum Festhalten ist um.
  function verlaufZeitUm() {
    if (zeigerAufKnoepfen() > 0) loslassenAufgeschoben = true;
    else verlaufLoslassen();
  }
  // Die Knöpfe an die festgehaltene Stelle schieben: Wo stünden sie jetzt von
  // selbst? So weit zurück.
  function verlaufNachrechnen() {
    if (verlaufGehalten === null) return;
    verlaufBox.style.transition = "none";
    verlaufBox.style.transform = "";
    const versatz = Math.round(verlaufGehalten - verlaufBox.getBoundingClientRect().top);
    if (versatz !== 0) verlaufBox.style.transform = `translateY(${versatz}px)`;
  }
  // Wir merken uns jeden Zeiger, der gerade aufliegt – Finger, Stift oder
  // gedrückte Maus: wo er aufgesetzt hat, ob auf einem der beiden Knöpfe und
  // ob er sich schon ein Stück bewegt hat (siehe WISCHEN_AB_PX). („true“: Wir
  // hören vor allen anderen zu – noch bevor er etwas auslöst.)
  const zeiger = new Map(); // Kennung → { x, y, maus, aufKnoepfen, bewegt }
  // Hat sich in der laufenden Geste ein Finger neben den Knöpfen bewegt, oder
  // lagen dort zwei zugleich auf (Karte zoomen)? Dann kommt danach kein Klick.
  let gesteOhneKlick = false;
  let verlaufGleitetBis = 0;
  function zaehleZeiger(aufKnoepfen) {
    let anzahl = 0;
    zeiger.forEach((z) => {
      if (z.aufKnoepfen === aufKnoepfen) anzahl++;
    });
    return anzahl;
  }
  const zeigerAufKnoepfen = () => zaehleZeiger(true);
  const zeigerDaneben = () => zaehleZeiger(false);
  // Liegt der Punkt (Bildpunkte im Fenster) auf einem der beiden Knöpfe, so
  // wie sie gerade zu sehen sind?
  const aufEinemKnopf = (x, y) =>
    [btnZurueck, btnVor].some((knopf) => {
      const r = knopf.getBoundingClientRect();
      return r.width > 0 && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    });
  document.addEventListener(
    "pointerdown",
    (e) => {
      // Setzt ein Finger auf, während keiner mehr aufliegt, wir aber noch auf
      // den Klick des vorigen Tipps warten (siehe zeigerAbgehoben), ist der
      // vorige Tipp vorbei: Sein Klick kam schon (gleich nach dem Abheben) –
      // oder er kommt gar nicht mehr, weil der Finger dabei ein kleines Stück
      // gerutscht war. Dann gelten die Knöpfe sofort wieder. Waren sie nur
      // deshalb noch gesperrt, hat der Browser diesen Finger der Karte
      // gegeben, obwohl er auf einem sichtbaren Knopf liegt: Dann zählt die
      // Lage – er gilt dem Knopf (der Klick kommt erst beim Abheben, und dann
      // trifft er ihn).
      let nachLage = false;
      if (zeiger.size === 0) {
        gesteOhneKlick = false;
        if (klickErwartet) {
          const warGesperrt = !!verlaufBox.style.pointerEvents;
          klickErwartet = false;
          clearTimeout(klickTimer);
          tippVorbei();
          nachLage = warGesperrt && !verlaufBox.style.pointerEvents && aufEinemKnopf(e.clientX, e.clientY);
        }
      }
      const aufKnoepfen = (e.target instanceof Node && verlaufBox.contains(e.target)) || nachLage;
      zeiger.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
        maus: e.pointerType === "mouse",
        aufKnoepfen,
        bewegt: false,
      });
      if (aufKnoepfen) {
        // Gleiten die Knöpfe gerade, bleiben sie, wo sie jetzt zu sehen sind
        // – bis dieser Tipp vorbei ist.
        if (performance.now() < verlaufGleitetBis) verlaufAnhalten();
        return;
      }
      if (zeigerDaneben() > 1) gesteOhneKlick = true;
      // Ein Tipp (oder Klick) neben die festgehaltenen Knöpfe beendet das
      // Festhalten gleich – noch bevor er etwas auslöst. (Liegt gerade ein
      // anderer Finger auf einem der Knöpfe: wenn er abhebt.) Gleiten sie
      // gerade, nehmen sie bis zum Ende dieses Tipps keinen an (siehe
      // verlaufSperren).
      if (verlaufGehalten !== null) {
        if (zeigerAufKnoepfen() > 0) loslassenAufgeschoben = true;
        else verlaufLoslassen();
      } else if (performance.now() < verlaufGleitetBis) {
        verlaufSperren();
      }
    },
    true,
  );
  document.addEventListener(
    "pointermove",
    (e) => {
      const z = zeiger.get(e.pointerId);
      if (!z || z.bewegt || z.maus) return;
      if (Math.hypot(e.clientX - z.x, e.clientY - z.y) > WISCHEN_AB_PX) {
        z.bewegt = true;
        if (!z.aufKnoepfen) gesteOhneKlick = true;
      }
    },
    true,
  );
  // Wird die Karte größer oder kleiner (Handy gedreht, Fenster verändert),
  // steht die Leiste ohnehin woanders: loslassen, ohne zu gleiten.
  map.on("resize", () => verlaufLoslassen(true));
  // Die Knöpfe wieder an ihren Platz gleiten lassen („sofort“: ohne
  // Gleiten, etwa beim Schließen des Editors).
  function verlaufLoslassen(sofort = false) {
    clearTimeout(verlaufTimer);
    verlaufGehalten = null;
    loslassenAufgeschoben = false;
    if (!verlaufBox.style.transform) return;
    verlaufBox.style.transition = sofort ? "none" : "transform 0.2s ease";
    verlaufBox.style.transform = "";
    if (sofort) return;
    verlaufGleitetBis = performance.now() + 250; // (0,2 s und etwas Luft)
    // Liegt gerade ein Finger neben den Knöpfen, gleiten sie womöglich unter
    // ihn: Dann nehmen sie keinen Tipp an, bis er vorbei ist.
    if (zeigerDaneben() > 0) verlaufSperren();
    // Danach stehen sie woanders: Dreh-Griff und Etiketten weichen ihnen
    // wieder aus (siehe freierBereich).
    verlaufTimer = setTimeout(() => {
      if (!aktiv || !griffSatz || ziehtGerade) return;
      griffSatz.nachziehen(null);
      aktualisiereMasse();
    }, 250);
  }
  // Ein Finger setzt auf einem der Knöpfe auf, während sie gleiten: Sie
  // bleiben, wo sie gerade zu sehen sind, bis sein Tipp vorbei ist.
  function verlaufAnhalten() {
    verlaufGehalten = verlaufBox.getBoundingClientRect().top;
    verlaufNachrechnen();
    verlaufGleitetBis = 0;
    clearTimeout(verlaufTimer);
    loslassenAufgeschoben = true;
  }
  // Gleiten die Knöpfe los, während ein Finger neben ihnen aufliegt (er hat
  // sie eben losgelassen, oder die Zeit lief gerade während eines Tipps ab),
  // rücken sie womöglich unter ihn. Was ein Tipp trifft, entscheidet der
  // Browser aber erst beim Abheben des Fingers – der Tipp auf die Karte oder
  // ein Objekt träfe sonst „Rückgängig“ oder „Wiederholen“ (mit der Maus ginge
  // der Klick ganz verloren). Deshalb nehmen die Knöpfe bis zum Ende dieses
  // Tipps keinen an („pointer-events: none“) – aber auch nicht länger: Gleich
  // danach soll ein Tipp auf sie wieder zählen (siehe tippVorbei).
  // Spätestens nach eineinhalb Sekunden sind sie ohnehin wieder bereit: falls
  // das Abheben den Browser nie erreicht.
  let verlaufSperrTimer = null;
  function verlaufSperren() {
    verlaufBox.style.pointerEvents = "none";
    clearTimeout(verlaufSperrTimer);
    verlaufSperrTimer = setTimeout(verlaufEntsperren, 1500);
  }
  function verlaufEntsperren() {
    clearTimeout(verlaufSperrTimer);
    verlaufBox.style.pointerEvents = "";
  }
  // Hebt ein Zeiger ab, ist sein Tipp vorbei – bis auf den Klick, der erst
  // danach kommt: mit der Maus noch im selben Augenblick, nach einem Tipp mit
  // dem Finger ein wenig später (spätestens nach KLICK_SPAETESTENS_MS), nach
  // einem Zug, einer Geste mit zwei Fingern oder einem abgebrochenen Tipp gar
  // nicht. Erst danach (siehe tippVorbei) nehmen die Knöpfe wieder Tipps an –
  // und gleiten los, wenn das aufgeschoben war. Auf den Klick eines Fingers
  // warten wir aber nur, wenn er nah an den Knöpfen aufgesetzt oder
  // abgehoben hat (siehe KNOPF_NAH_PX): Weiter weg kann sein Klick sie nicht
  // treffen. So zählt ein Tipp auf „Rückgängig“ auch gleich nach einem kurzen
  // Zug über die Karte – auch nach einem, bei dem der Browser schon keinen
  // Klick mehr schickt, der Finger aber noch keine WISCHEN_AB_PX weit kam.
  // Und kam ein solcher Zug nah an den Knöpfen vorbei, endet das Warten mit
  // dem nächsten Tipp (siehe „pointerdown“).
  let klickErwartet = false;
  let klickTimer = null;
  const nahAnKnoepfen = (x, y) => {
    const r = verlaufBox.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return false; // (ausgeblendet)
    const dx = Math.max(r.left - x, 0, x - r.right);
    const dy = Math.max(r.top - y, 0, y - r.bottom);
    return Math.hypot(dx, dy) <= KNOPF_NAH_PX;
  };
  const zeigerAbgehoben = (e) => {
    const z = zeiger.get(e.pointerId);
    if (!z) return;
    zeiger.delete(e.pointerId);
    const keinKlick =
      e.type === "pointercancel" ||
      z.bewegt ||
      (!z.aufKnoepfen && gesteOhneKlick) ||
      (!z.aufKnoepfen && !nahAnKnoepfen(z.x, z.y) && !nahAnKnoepfen(e.clientX, e.clientY));
    if (!z.maus && !keinKlick) {
      klickErwartet = true;
      clearTimeout(klickTimer);
      klickTimer = setTimeout(() => {
        klickErwartet = false;
        tippVorbei();
      }, KLICK_SPAETESTENS_MS);
    }
    setTimeout(tippVorbei, 0);
  };
  document.addEventListener("pointerup", zeigerAbgehoben, true);
  document.addEventListener("pointercancel", zeigerAbgehoben, true);
  // Der Klick: Danach („setTimeout“) hat ihn sein Ziel schon bekommen. Wir
  // hören am Fenster zu, vor allen anderen (wir melden uns ja schon beim
  // Start an): Nach einem Zug mit der Maus fängt die Karte den Klick dort ab,
  // bevor er weiterkommt. Kommt ein Klick, liegt kein Finger mehr auf.
  window.addEventListener(
    "click",
    () => {
      zeiger.clear();
      klickErwartet = false;
      clearTimeout(klickTimer);
      setTimeout(tippVorbei, 0);
    },
    true,
  );
  function tippVorbei() {
    if (klickErwartet) return;
    if (zeigerDaneben() === 0 && verlaufBox.style.pointerEvents) verlaufEntsperren();
    if (zeigerAufKnoepfen() === 0 && loslassenAufgeschoben) verlaufLoslassen();
  }
  btnZurueck.addEventListener("click", () => verlaufFesthalten(rueckgaengig));
  btnVor.addEventListener("click", () => verlaufFesthalten(wiederhole));

  // Am Rechner:
  //   Strg + Z            nimmt zurück, Strg + Y (oder Strg + Umschalt + Z)
  //                       wiederholt – am Mac mit der Befehlstaste
  //   Esc                 beendet das Zeichnen bzw. die Bearbeitung
  //   Entf / Rücktaste    löscht das ausgewählte Objekt – oder, ist eine
  //                       Ecke angetippt, nur diese Ecke
  // Wir übernehmen die Tasten nur, solange der Editor offen ist und nicht
  // gerade in ein Textfeld getippt wird (dort wirken sie wie gewohnt auf den
  // Text – z. B. im Feld für den Namen). Im Auswahlfeld für den Typ gelten
  // sie dagegen: Dort gibt es keinen Text, den sie ändern könnten.
  // Fingen wir Strg + Z nicht ab, nähme der Browser stattdessen die letzte
  // Eingabe im (jetzt ausgeblendeten) Adressfeld zurück. Im Namensfeld tut er
  // das auch, wenn man öfter drückt, als Buchstaben getippt sind. main.js
  // überhört es dann (suchtextGeaendert).
  // Solange ein Fenster über der App liegt – eine Rückfrage oder das Blatt
  // „Plan ansehen“ (beides ein <dialog>) –, wirken die Tasten hier gar nicht:
  // Strg + Z, Entf und Rücktaste ändern dann nichts am Plan, und Esc gehört
  // dem Fenster (das Blatt schließt damit zuerst seine Karten, dann sich
  // selbst). Auch eine Taste, die eben im Fenster gedrückt wurde und es
  // dabei geschlossen hat, zählt hier nicht mehr.
  document.addEventListener("keydown", (e) => {
    if (!aktiv || e.altKey) return;
    const ziel = e.target;
    if (ziel && ziel.closest && ziel.closest("input, textarea, [contenteditable]")) return;
    if (document.querySelector("dialog[open]")) return; // eine Rückfrage oder das Blatt ist offen
    if (ziel && ziel.closest && ziel.closest("dialog")) return; // (… und war es eben noch)
    const taste = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey) {
      if (taste === "z" && !e.shiftKey) {
        e.preventDefault();
        rueckgaengig();
      } else if (taste === "y" || (taste === "z" && e.shiftKey)) {
        e.preventDefault();
        wiederhole();
      }
      return;
    }
    if (e.key === "Escape") {
      if (aenderung) aenderungFertig();
      else if (modus === "pruefen") pruefungBeenden(); // wie „Später“
      else if (modus === "bearbeiten") selektiere(null);
      else if (modus !== "neutral") beendeWerkzeug();
    } else if (e.key === "Delete" || e.key === "Backspace") {
      // Wer die Taste gedrückt hält, löscht damit nur einmal – nicht in
      // schneller Folge ein Objekt nach dem anderen. Und gleich nach Enter im
      // Namensfeld (Tablet mit Tastatur, siehe dort) löscht sie gar nichts.
      if (e.repeat || loeschTastenAus) {
        e.preventDefault();
        return;
      }
      if (eckeGewaehlt) {
        // Gemeint ist die angetippte Ecke (wie „Ecke löschen“). Lässt sie
        // sich nicht löschen – oder wurde gerade eine Ecke gelöscht und noch
        // keine neue angetippt –, bleibt alles, wie es ist: Keinesfalls
        // verschwindet stattdessen die ganze Fläche.
        e.preventDefault();
        if (eckeLoeschbar()) btnEckeWeg.click();
      } else if (!btnDelete.hidden) {
        e.preventDefault();
        btnDelete.click();
      }
    }
  });

  // Wer wieder etwas antippt oder anklickt (die Karte, einen Griff, einen
  // Knopf), ist mit dem Namen fertig: Entf und Rücktaste wirken dann wieder
  // (siehe Namensfeld).
  document.addEventListener("pointerdown", () => (loeschTastenAus = false), true);

  // (Geprüft und bereinigt wurden die Objekte schon beim Lesen des Gartens.)
  function lade() {
    objekte = garten ? garten.objekte : [];
  }

  const neueId = () =>
    Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);

  // Wann wurde getippt oder geklickt? Es zählt der Zeitpunkt des Tipps –
  // nicht der, zu dem der Browser ihn abarbeitet: Solange die Karte zeichnet
  // (etwa den eben geöffneten Garten), kommt ein Tipp leicht eine halbe
  // Sekunde verspätet hier an. (Sehr alte Browser zählen den Zeitstempel
  // anders; dann gilt „jetzt“.)
  function tippZeit(ereignis) {
    const jetzt = performance.now();
    return ereignis && ereignis.timeStamp > 0 ? Math.min(ereignis.timeStamp, jetzt) : jetzt;
  }

  // Fällt dieser Klick oder Tipp noch in die Start-Sperre (START_SPERRE_MS)?
  function inStartSperre(ereignis) {
    return tippZeit(ereignis) < sperreBis;
  }

  // Wird gerade mit einem Werkzeug gezeichnet (Fläche, Rechteck, Linie,
  // Bäume setzen oder der Zauberstab)?
  const imZeichenModus = () =>
    modus === "frei" || modus === "rechteck" || modus === "linie" || modus === "baum" || modus === "zauberstab";

  // Ein Doppeltipp (bzw. Doppelklick) zoomt die Karte hinein – außer
  //   - kurz nach dem Öffnen des Editors (Start-Sperre, siehe START_SPERRE_MS)
  //   - solange gezeichnet wird: Wer zügig Ecken oder Bäume setzt, tippt
  //     leicht zweimal kurz hintereinander. Die Karte soll dabei nicht
  //     springen (der zweite Tipp eines Doppeltipps an derselben Stelle zählt
  //     dann einfach nicht, siehe zuNahAmVorigen)
  //   - und kurz nach dem Tipp, der eine Form fertigstellt (die zweite Ecke
  //     eines Rechtecks, die erste Ecke einer Fläche noch einmal): Ein
  //     Doppeltipp darauf soll die Karte ebenso wenig zoomen (siehe
  //     DOPPELKLICK_MS). Danach schaltet ein Zeitgeber den Zoom wieder ein.
  //   - und kurz nach einem Tipp auf einen Vorschlag während der Prüfung
  //     (siehe vorschlagTippMerken).
  // Wird nach jedem Wechsel des Werkzeugs aufgerufen (siehe aktualisiere).
  function doppeltippZoomAnpassen() {
    clearTimeout(zoomTimer);
    const nochKurz = Math.max(letzteSetzung, letzterVorschlagTipp) + DOPPELKLICK_MS - performance.now();
    if (aktiv && (zoomGesperrt || imZeichenModus() || nochKurz > 0)) {
      map.doubleClickZoom.disable();
      if (nochKurz > 0) zoomTimer = setTimeout(doppeltippZoomAnpassen, nochKurz);
    } else {
      map.doubleClickZoom.enable();
    }
  }

  // Der erste Klick eines möglichen Doppelklicks (siehe DOPPELKLICK_MS): Er
  // hat eben einen Knopf der Werkzeugleiste gedrückt („knopf“) oder auf der
  // Karte eine Form fertiggestellt (ohne „knopf“).
  function merkeErstenKlick(ereignis, knopf = null) {
    ersterKlick = {
      bis: tippZeit(ereignis) + DOPPELKLICK_MS,
      x: ereignis.clientX,
      y: ereignis.clientY,
      knopf,
    };
  }

  // Ist dieser Klick der zweite eines Doppelklicks – gleich nach dem ersten
  // und an (fast) derselben Stelle?
  function istZweiterKlick(ereignis) {
    if (!ersterKlick || !ereignis || tippZeit(ereignis) > ersterKlick.bis) return false;
    const weg = Math.hypot(ereignis.clientX - ersterKlick.x, ereignis.clientY - ersterKlick.y);
    return weg <= DOPPELTIPP_PX;
  }

  // Die erste Ecke der Fläche, die gerade frei gezeichnet wird: Was tut ein
  // Tipp nah an ihr (siehe ERSTE_ECKE_PX)? Mit dem Finger schließt einer bis
  // ERSTE_ECKE_PX daneben, mit der Maus bis ERSTE_ECKE_PUNKT_PX – außer, es
  // fehlt dort wohl noch eine Ecke (das Rechnen steht in ersteEckeTipp in
  // formen.js). Sicher schließt ein Tipp auf den Punkt selbst: mit dem
  // Finger bis ERSTE_ECKE_SICHER_PX daneben, mit der Maus auf dem ganzen
  // Punkt, wie er zu sehen ist (PUNKT_PX). Gemessen wird auf dem Bildschirm,
  // bei der jetzigen Zoomstufe – so sind auch die Winkel auf einer gedrehten
  // Karte richtig. (Für die Breite der Fläche zählen über Kreuz angetippte
  // Ecken der Reihe nach verbunden – so entsteht sie dann auch, siehe
  // entwirre.)
  //   tipp(punkt):                 "schliessen", "ecke", "vorige" oder "unklar"
  //   rundumSchliessend(radius):   Schließt jeder Tipp bis „radius“ daneben?
  function ersteEcke() {
    const aufDemBild = (p) => {
      const b = map.project(p);
      return [b.x, b.y];
    };
    const bild = punkte.map(aufDemBild);
    const ring = entwirre(punkte).map(aufDemBild);
    const finger = mitFingerBedient();
    const hoechstens = finger ? ERSTE_ECKE_PX : ERSTE_ECKE_PUNKT_PX;
    const sicher = finger ? ERSTE_ECKE_SICHER_PX : PUNKT_PX;
    return {
      tipp: (punkt) => ersteEckeTipp(bild, ring, [punkt.x, punkt.y], hoechstens, sicher),
      rundumSchliessend: (radius) => schliesstRundum(bild, ring, radius, hoechstens, sicher),
    };
  }

  // Liegt ein Tipp (fast) auf dem zuletzt gesetzten Punkt oder Baum (siehe
  // GLEICHE_STELLE_PX und DOPPELTIPP_PX)? Dann zählt er nicht. Verglichen
  // wird mit der letzten Ecke der gerade gezeichneten Fläche oder Linie –
  // beim Setzen von Bäumen mit dem eben gesetzten (und noch ausgewählten)
  // Baum, wo auch immer er inzwischen steht.
  // Rückgabe: "gleich" (fast dieselbe Stelle), "doppeltipp" (beim Setzen von
  // Bäumen: gleich danach und knapp daneben) – oder null: Der Tipp zählt.
  function zuNahAmVorigen(punkt, ereignis) {
    let vorig = null;
    if (modus === "baum") {
      const baum = gewaehltesObjekt();
      vorig = baum && baum.art === "kreis" ? baum.center : null;
    } else if (punkte.length > 0) {
      vorig = punkte[punkte.length - 1];
    }
    if (!vorig) return null;
    const a = map.project(vorig);
    const b = map.project(punkt);
    const abstand = Math.hypot(a.x - b.x, a.y - b.y);
    if (abstand <= GLEICHE_STELLE_PX) return "gleich";
    // Der etwas größere Abstand für einen Doppeltipp gilt nur für Bäume
    // (siehe DOPPELTIPP_PX) – Ecken dürfen schnell und nah beieinander liegen.
    if (modus !== "baum") return null;
    const doppeltipp =
      abstand <= DOPPELTIPP_PX && tippZeit(ereignis) - letzteSetzung <= DOPPELTIPP_MS;
    return doppeltipp ? "doppeltipp" : null;
  }

  // Der Teil der Karte, der gerade frei zu sehen ist: das Kartenbild ohne die
  // Werkzeugleiste (samt den runden Knöpfen über ihr) und ohne die Karte mit
  // der Flächenbilanz. Rückgabe: Breite und Höhe des Kartenbilds und die
  // verdeckten Rechtecke { l, o, r, u } – in Bildpunkten der Karte (wie
  // map.project sie liefert).
  function freierBereich() {
    const karte = map.getContainer().getBoundingClientRect();
    const verdeckt = [];
    [toolbar, toolbar.querySelector(".toolbar__verlauf"), bilanzElement].forEach((el) => {
      if (!el || el.hidden || !el.getClientRects().length) return;
      const r = el.getBoundingClientRect();
      verdeckt.push({
        l: r.left - karte.left,
        o: r.top - karte.top,
        r: r.right - karte.left,
        u: r.bottom - karte.top,
      });
    });
    return { breite: karte.width, hoehe: karte.height, verdeckt };
  }

  // Steht ein Rechteck (Mitte x|y, Breite b, Höhe h – in Bildpunkten der
  // Karte) ganz frei im Bild (siehe freierBereich und FREI_RAND_PX)?
  function liegtFrei(bereich, x, y, b, h) {
    const l = x - b / 2;
    const r = x + b / 2;
    const o = y - h / 2;
    const u = y + h / 2;
    const rand = FREI_RAND_PX;
    if (l < rand || o < rand || r > bereich.breite - rand || u > bereich.hoehe - rand) return false;
    return !bereich.verdeckt.some((v) => l < v.r && v.l < r && o < v.u && v.o < u);
  }

  // Der Rahmen { l, o, r, u } um einige Punkte [lng, lat] – in Bildpunkten
  // der Karte.
  function bildRahmen(punkte) {
    const bild = punkte.map((p) => map.project(p));
    return {
      l: Math.min(...bild.map((b) => b.x)),
      r: Math.max(...bild.map((b) => b.x)),
      o: Math.min(...bild.map((b) => b.y)),
      u: Math.max(...bild.map((b) => b.y)),
    };
  }

  // Wo das Etikett zum Verschieben steht, das eine Fläche oder ein Baum auf
  // sich trägt: in der Mitte („mitte“, [lng, lat]). Ragte es dort über den
  // Rand des Bilds (ein langer Name, das Objekt nah am Rand – am kleinsten
  // Handy schon in der Mitte eines schmalen Grundstücks), rückt es so weit
  // ins Bild, dass es ganz zu sehen ist. Läge es zum Teil unter etwas –
  // etwa am Südrand eines schmalen Grundstücks unter den runden Knöpfen
  // über der Werkzeugleiste: Die Zahl wäre halb verdeckt, und ein Tipp dort
  // träfe „Rückgängig“ –, rückt es waagerecht zur Seite: gleich neben das,
  // was es verdeckt, höchstens aber bis an den Rand des Bilds (dann ist
  // wenigstens weniger verdeckt – über den Rand hinaus rückt es nie). Es
  // bleibt auf der Höhe der Mitte – darüber und darunter stehen der
  // Dreh-Griff und die Seitenlängen – und auf dem Objekt („rahmen“: sein
  // Rahmen im Bild, siehe bildRahmen; liegt das Objekt selbst nicht im
  // Bild, bleibt das Etikett bei ihm). „el“: das Etikett (seine Größe
  // zählt). Rückgabe: [lng, lat].
  function etikettAufObjekt(mitte, el, rahmen) {
    if (!el) return mitte;
    const b = el.offsetWidth;
    const h = el.offsetHeight;
    const m = map.project(mitte);
    const bereich = freierBereich();
    const rand = FREI_RAND_PX;
    const ganzLinks = rand + b / 2; // weiter links ragte es aus dem Bild
    const ganzRechts = bereich.breite - rand - b / 2; // weiter rechts ebenso
    // Steht es noch auf dem Objekt, wenn seine Mitte bei x steht?
    const aufObjekt = (x) => x - b / 2 < rahmen.r && x + b / 2 > rahmen.l;
    // Die Stelle x, ins Bild gerückt – falls es dort noch auf dem Objekt
    // steht (sonst null).
    const imBild = (x) => {
      const drin = Math.min(Math.max(x, ganzLinks), ganzRechts);
      return aufObjekt(drin) ? drin : null;
    };
    // Wie viel vom Etikett ist verdeckt (Fläche in Bildpunkten), wenn seine
    // Mitte bei x steht?
    const verdecktBei = (x) =>
      bereich.verdeckt.reduce((summe, v) => {
        const breit = Math.min(x + b / 2, v.r) - Math.max(x - b / 2, v.l);
        const hoch = Math.min(m.y + h / 2, v.u) - Math.max(m.y - h / 2, v.o);
        return breit > 0 && hoch > 0 ? summe + breit * hoch : summe;
      }, 0);
    const start = imBild(m.x) ?? m.x;
    let beste = { x: start, verdeckt: verdecktBei(start) };
    if (beste.verdeckt === 0) return start === m.x ? mitte : map.unproject([start, m.y]).toArray();
    bereich.verdeckt.forEach((v) => {
      [v.l - rand - b / 2, v.r + rand + b / 2].forEach((ziel) => {
        const x = imBild(ziel);
        if (x === null) return; // nicht mehr auf dem Objekt
        const verdeckt = verdecktBei(x);
        // Besser: weniger verdeckt – oder gleich viel, aber näher an der Mitte.
        if (
          verdeckt < beste.verdeckt ||
          (verdeckt === beste.verdeckt && Math.abs(x - m.x) < Math.abs(beste.x - m.x))
        ) {
          beste = { x, verdeckt };
        }
      });
    });
    return beste.x === m.x ? mitte : map.unproject([beste.x, m.y]).toArray();
  }

  // Die Mitte des freien Kartenbilds (zwischen dem oberen Rand und der
  // Werkzeugleiste) – in Bildpunkten der Karte.
  function freieMitte() {
    const karte = map.getContainer().getBoundingClientRect();
    const leisteOben =
      !toolbar.hidden && toolbar.getClientRects().length
        ? toolbar.getBoundingClientRect().top - karte.top
        : karte.height;
    return { x: karte.width / 2, y: leisteOben / 2 };
  }

  // Wie viel Platz (Bildpunkte, vom unteren Rand der Karte gezählt) die
  // Werkzeugleiste samt den runden Knöpfen über ihr höchstens braucht – beim
  // Bearbeiten, beim Zeichnen, beim Setzen von Bäumen. So viel Platz bekommt
  // sie beim Einpassen des Grundstücks gleich (siehe main.js) – sonst lägen
  // die Griffe eines Objekts am unteren Rand des Grundstücks beim Bearbeiten
  // unter der Leiste, oder man träfe beim Zeichnen den Südzaun nicht, weil
  // dort gerade die Leiste steht.
  // Gemessen wird jeder dieser Zustände mit genau den Knöpfen, die dabei zu
  // sehen sind, und seinem höchsten Hinweis (siehe aktualisiere); der
  // größte Wert gilt. Welcher Hinweis der höchste ist, zeigt eine einzige
  // Messung für alle zusammen (messeFassungen in vorschlagkarte.js) – jeden
  // einzeln in die Leiste zu setzen, hieß bei jedem Drehen des Handys
  // mehrere hundert Mal neu ausmessen (Fund F11 der Abnahme von Schritt 4). Die Knöpfe und Hinweise werden dafür kurz eingeblendet
  // und gleich wieder so gestellt, wie sie waren. Der Browser zeichnet
  // dazwischen nicht – zu sehen ist davon nichts.
  // Rückgabe: { leiste, mitKnoepfen, knoepfeLinks } – der Platz für die
  // Leiste allein, der Platz samt den runden Knöpfen und wo diese Knöpfe
  // links beginnen (Bildpunkte der Karte, von ihrem linken Rand gezählt).
  // Die Knöpfe schweben nur über der rechten Ecke der Leiste: Ein schmales
  // Grundstück, das weiter links liegt, braucht ihren Platz nicht (siehe
  // main.js). Ist die Leiste nicht zu sehen: null.
  function platzFuerLeiste() {
    if (toolbar.hidden) return null;
    const karte = map.getContainer().getBoundingClientRect();
    const verlaufKnoepfe = toolbar.querySelector(".toolbar__verlauf");
    // Der längste Name einer Fläche (etwa „Gewächshaus“) gibt den längsten
    // Hinweis vor der ersten Ecke.
    const langeFlaeche = Object.keys(TYPEN)
      .filter((t) => TYPEN[t].art === "flaeche" && TYPEN[t].inReihe !== false)
      .reduce((a, b) => (TYPEN[b].name.length > TYPEN[a].name.length ? b : a));
    // Die Zustände: welche Knöpfe zu sehen sind und welche Hinweise dabei
    // vorkommen (gemessen wird mit dem höchsten).
    const zustaende = [
      // Ein Objekt bearbeiten – ohne und mit „Ecke löschen“:
      {
        knoepfe: [eigenschaften, btnConfirm, btnDelete],
        hinweise: [HINWEIS_GRIFFE_FLAECHE, HINWEIS_REST_RASEN, hinweisHecke({ typ: "hecke", art: "linie", breite: 19.9 })],
      },
      {
        knoepfe: [eigenschaften, btnConfirm, btnDelete, btnEckeWeg],
        hinweise: [HINWEIS_ECKE_GELOESCHT + HINWEIS_WEITERE_ECKE],
      },
      // Eine Fläche zeichnen: vor der ersten Ecke (bei Rasen auch mit
      // „Restfläche als Rasen“), mit Ecken, als Rechteck nach der ersten Ecke.
      { knoepfe: [formBox, btnCancel, btnRest], hinweise: [hinweisEcken("rasen")] },
      { knoepfe: [formBox, btnCancel], hinweise: [hinweisEcken(langeFlaeche), HINWEIS_RECHTECK] },
      {
        knoepfe: [formBox, btnUndo, btnFinish, btnCancel],
        hinweise: [
          hinweisPunkte(10, "Fläche fertig"),
          HINWEIS_ZU_NAH_ECKE,
          HINWEIS_ZU_NAH_ERSTE_ECKE,
          HINWEIS_AUF_EINER_LINIE,
          HINWEIS_WIEDER_OFFEN,
        ],
      },
      // Eine Linie zeichnen:
      {
        knoepfe: [btnUndo, btnFinish, btnCancel],
        hinweise: [hinweisPunkte(10, "Linie fertig"), HINWEIS_ZU_NAH_PUNKT, HINWEIS_LINIE_WIEDER_OFFEN],
        fertig: "Linie fertig",
      },
      // Bäume setzen, sobald einer steht:
      { knoepfe: [btnConfirm, btnDelete], hinweise: [HINWEIS_BAEUME_WEITER, HINWEIS_DOPPELTIPP_BAUM] },
      // Der Zauberstab (Fahrplan-Schritt 4) – mit einer Vorschau: „Kleiner“
      // und „Größer“, „Übernehmen“, „Abbrechen“, dazu jeder seiner Sätze
      // (FV.LAENGSTE_TEXTE.zauberstab: die festen Hinweise wie „Luftbild für
      // den Zauberstab wird geladen …“ und jeder Satz der Vorschau mit den
      // längsten Zahlen). Ohne Vorschau sind es weniger Knöpfe bei denselben
      // Sätzen – die Leiste ist dann nie höher. Gibt es den Zauberstab für
      // diesen Garten nicht (zu groß), zählt er nicht.
      ...(zauberGrund
        ? []
        : [{ knoepfe: [formBox, zauberStufen, btnUebernehmen, btnCancel], hinweise: FV.LAENGSTE_TEXTE.zauberstab }]),
      // Ohne Werkzeug: im leeren Plan „Automatisch erfassen“, sonst
      // „Automatisch ergänzen“ – mit dem gewohnten Hinweis und mit jedem
      // Hinweis der Suche (alle aus vorschlaege.js: „Erfasse amtliche
      // Gebäude …“, „3 Gebäude aus dem Kataster übernommen. Suche jetzt …“,
      // „… nicht erreichbar …“ und so weiter). Gesucht werden kann in jedem
      // Garten.
      // (Seit Fahrplan-Schritt 4 auch mit den Hinweisen zu Rasen und Wegen –
      // allein und hinter dem Satz zu Teil A, siehe HINWEISE_NACH_SUCHE.)
      { knoepfe: [btnAuto], hinweise: [HINWEIS_NEUTRAL, ...HINWEISE_NACH_SUCHE] },
      { knoepfe: [btnErgaenzen], hinweise: [HINWEIS_NEUTRAL, ...HINWEISE_NACH_SUCHE] },
    ];
    // Im Plan mit Objekten steht in Ruhe auch „Plan ansehen“ da (Fahrplan-
    // Schritt 3) – neben „Automatisch ergänzen“, nie neben „Automatisch
    // erfassen“ (siehe aktualisiere). Bricht die Reihe der Knöpfe damit in
    // eine Zeile mehr um, zählt das hier mit.
    if (optionen.beimPlanAnsehen) {
      zustaende.push({ knoepfe: [btnErgaenzen, btnPlan], hinweise: [HINWEIS_NEUTRAL, ...HINWEISE_NACH_SUCHE] });
    }
    // Die Prüfung der Vorschläge – nur, wenn in diesem Garten schon gesucht
    // wurde (sonst bekäme jedes Grundstück weniger Platz, ohne dass dort je
    // etwas zu prüfen ist): die Leiste ohne Werkzeug mit den Hinweisen zu
    // den Vorschlägen (aus vorschlaege.js), „Automatisch erfassen“ bzw.
    // „Automatisch ergänzen“ und „Vorschläge prüfen (200)“ – und, solange
    // welche offen sind, die Prüf-Karte mit ihren längsten Texten (siehe
    // missMitLaengstenTexten in vorschlagkarte.js). Sie steht an Stelle der
    // übrigen Leiste: ohne Typen, Hinweis und „Schließen“.
    // (Im Plan mit Objekten auch hier mit „Plan ansehen“, siehe oben.)
    // (Ebenso, wenn schon im Luftbild gesucht wurde – Teil B.)
    if (vorschlaege || flaechenvorschlaege) {
      zustaende.push({ knoepfe: [btnAuto, btnPruefen], hinweise: HINWEISE_NACH_SUCHE });
      zustaende.push({ knoepfe: [btnErgaenzen, btnPruefen], hinweise: HINWEISE_NACH_SUCHE });
      if (optionen.beimPlanAnsehen) {
        zustaende.push({ knoepfe: [btnErgaenzen, btnPruefen, btnPlan], hinweise: HINWEISE_NACH_SUCHE });
      }
    }
    // Die Prüf-Karte – mit den längsten Texten von Teil B, wenn Vorschläge
    // für Rasen und Wege offen sind (oder gleich kommen, teilBBereit).
    const mitB = offenVon("B").length > 0 || !!teilBBereit || (!!pruefung && pruefung.teil === "B");
    if (offeneZahl() > 0 || pruefung || teilBBereit) zustaende.push({ pruefkarte: true, mitB });
    // Was in allen Zuständen außer der Prüf-Karte zu sehen ist (die Reihe
    // der Knöpfe unten auch dann, wenn gerade keiner ihrer Knöpfe dran ist).
    const immer = [chipBox, btnClose, hint, aktionenBox];
    // Alles, was dabei ein- und ausgeblendet wird – und wie es jetzt ist.
    const alle = [
      eigenschaften,
      btnConfirm,
      btnDelete,
      btnEckeWeg,
      formBox,
      zauberStufen,
      btnUebernehmen,
      btnUndo,
      btnFinish,
      btnCancel,
      btnRest,
      btnAuto,
      btnErgaenzen,
      btnPruefen,
      btnPlan, // (steht nur in Ruhe da – in den übrigen Zuständen ausgeblendet)
      chipBox,
      btnClose,
      hint,
      pruefKarteEl,
      aktionenBox,
    ];
    const warVersteckt = alle.map((el) => el.hidden);
    const hinweisVorher = hint.textContent;
    const fertigVorher = btnFinish.textContent;
    const pruefenVorher = btnPruefen.textContent;
    // (Bleiben die runden Knöpfe gerade nach einem Tipp kurz stehen – siehe
    // verlaufFesthalten –, zählt hier ihr üblicher Platz.)
    const gehaltenVorher = verlaufKnoepfe ? verlaufKnoepfe.style.transform : "";
    let leiste = 0;
    let mitKnoepfen = 0;
    let knoepfeLinks = karte.width;
    // Die Leiste so, wie sie jetzt steht, ausmessen.
    const miss = () => {
      const leisteOben = toolbar.getBoundingClientRect().top;
      let oben = leisteOben;
      if (verlaufKnoepfe && verlaufKnoepfe.getClientRects().length) {
        const runde = verlaufKnoepfe.getBoundingClientRect();
        oben = Math.min(oben, runde.top);
        knoepfeLinks = Math.min(knoepfeLinks, runde.left - karte.left);
      }
      leiste = Math.max(leiste, karte.bottom - leisteOben);
      mitKnoepfen = Math.max(mitKnoepfen, karte.bottom - oben);
    };
    try {
      if (verlaufKnoepfe) verlaufKnoepfe.style.transform = "";
      // Wie hoch wäre der Absatz mit jedem dieser Hinweise? (Er ist in allen
      // Zuständen gleich breit – so breit wie die Leiste.)
      hint.hidden = false;
      const saetze = [...new Set(zustaende.flatMap((z) => z.hinweise || []))];
      const gemessen = messeFassungen(hint, saetze, (text) => (hint.textContent = text));
      const hoehe = new Map(saetze.map((text, i) => [text, gemessen[i]]));
      zustaende.forEach(({ knoepfe = [], hinweise = [], fertig, pruefkarte, mitB }) => {
        alle.forEach((el) => (el.hidden = pruefkarte ? true : !(knoepfe.includes(el) || immer.includes(el))));
        btnFinish.textContent = fertig || "Fläche fertig";
        // (Die größte Zahl: alle offenen beider Teile.)
        btnPruefen.textContent = KNOEPFE.pruefen(OFFEN_MAX + FV.OFFEN_MAX);
        if (pruefkarte) {
          vorschlagKarte.missMitLaengstenTexten(miss, { mitB });
          return;
        }
        hint.textContent = hinweise.reduce((a, b) => (hoehe.get(b) > hoehe.get(a) ? b : a));
        miss();
      });
    } finally {
      alle.forEach((el, i) => (el.hidden = warVersteckt[i]));
      hint.textContent = hinweisVorher;
      btnFinish.textContent = fertigVorher;
      btnPruefen.textContent = pruefenVorher;
      if (verlaufKnoepfe) verlaufKnoepfe.style.transform = gehaltenVorher;
    }
    return {
      leiste: Math.max(0, Math.round(leiste)),
      mitKnoepfen: Math.max(0, Math.round(mitKnoepfen)),
      knoepfeLinks: Math.round(knoepfeLinks),
    };
  }

  // Die Mitte des Grundstücks auf dem Bildschirm (Bildpunkte der Karte): die
  // Mitte des Rahmens um seinen Umriss, über alle Flurstücke hinweg – oder
  // null, wenn kein Grundstück bekannt ist.
  function grundstueckMitte() {
    if (!parcelGeom || !parcelGeom.length) return null;
    const bild = parcelGeom.flatMap((flaeche) => flaeche[0]).map((p) => map.project(p));
    const xs = bild.map((b) => b.x);
    const ys = bild.map((b) => b.y);
    return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
  }

  // Nach dem Ziehen: speichern, neu zeichnen (der Rest-Rasen hat sich dabei
  // angepasst) UND Bemaßung neu setzen.
  function gespeichertMass() {
    speichere();
    zeichneObjekte();
    aktualisiereMasse();
    aktualisiere(); // „Rückgängig“ ist jetzt möglich; ggf. eine Meldung zeigen
  }

  // -----------------------------------------------------------------------
  // Bemaßung: Flächen (m²) je Objekt, Seitenlängen für das gewählte Objekt,
  // bei Bäumen der Durchmesser. Als nicht klickbare HTML-Etiketten.
  // -----------------------------------------------------------------------
  function massWeg() {
    massMarker.forEach((m) => m.remove());
    massMarker = [];
    heckenEtiketten = [];
  }
  // Ein Etikett an einen Punkt der Karte setzen. „versatz“ (freiwillig)
  // rückt es ein Stück zur Seite: eine Funktion, die aus Breite und Höhe des
  // Etiketts den Versatz in Bildpunkten berechnet ([rechts, unten]).
  // Rückgabe: das Etikett (das HTML-Element).
  function massEtikett(lngLat, text, klasse, versatz) {
    const el = document.createElement("div");
    el.className = "masslabel " + (klasse || "");
    el.textContent = text;
    const marker = new maplibregl.Marker({ element: el }).setLngLat(lngLat).addTo(map);
    // (Erst jetzt, auf der Karte, hat das Etikett seine Größe.)
    if (versatz) marker.setOffset(versatz(el.offsetWidth, el.offsetHeight));
    massMarker.push(marker);
    return el;
  }

  // Versatz für ein Etikett, das in Richtung (nx, ny) – auf dem Bildschirm,
  // Länge 1 – ganz neben einem Punkt stehen soll, mit „frei“ Bildpunkten
  // Abstand dazwischen. Wie weit, hängt davon ab, wie breit bzw. hoch das
  // Etikett in dieser Richtung ist.
  const daneben = (nx, ny, frei) => (breite, hoehe) => {
    const weit = (Math.abs(nx) * breite) / 2 + (Math.abs(ny) * hoehe) / 2 + frei;
    return [nx * weit, ny * weit];
  };

  // Ein Punkt auf dem Bildschirm (Bildpunkte) und die Richtung quer zur
  // Strecke a–b dort (Länge 1).
  function querZu(a, b) {
    const pa = map.project(a);
    const pb = map.project(b);
    const laenge = Math.hypot(pb.x - pa.x, pb.y - pa.y) || 1;
    return { nx: (pa.y - pb.y) / laenge, ny: (pb.x - pa.x) / laenge };
  }

  // Trifft die Strecke a–b (Bildpunkte) das Rechteck { l, o, r, u }? Die
  // Strecke wird dafür auf das Rechteck zugeschnitten – bleibt ein Stück
  // übrig, trifft sie es (Verfahren nach Liang und Barsky).
  function streckeTrifftKasten(a, b, k) {
    let von = 0; // der Teil der Strecke im Rechteck: von … bis (0 = a, 1 = b)
    let bis = 1;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    // Je Rand des Rechtecks (links, rechts, oben, unten): p = wie schnell die
    // Strecke auf ihn zuläuft, q = wie weit a von ihm entfernt ist.
    const raender = [
      [-dx, a.x - k.l],
      [dx, k.r - a.x],
      [-dy, a.y - k.o],
      [dy, k.u - a.y],
    ];
    for (const [p, q] of raender) {
      if (p === 0) {
        if (q < 0) return false; // läuft neben dem Rand her – ganz außerhalb
      } else if (p < 0) {
        von = Math.max(von, q / p);
      } else {
        bis = Math.min(bis, q / p);
      }
      if (von > bis) return false;
    }
    return true;
  }

  // Ein Rechteck { l, o, r, u } ringsum um „rand“ Bildpunkte größer.
  const umRand = (k, rand) => ({ l: k.l - rand, o: k.o - rand, r: k.r + rand, u: k.u + rand });

  // Wie weit (Bildpunkte) reicht das Band einer Hecke an dieser Stelle ihrer
  // Mittellinie in die Richtung (nx, ny)? (Ein Zaun hat kein Band: 0.) Das
  // Band entsteht, als führe eine runde Scheibe die Linie entlang – so breit
  // wie die Hecke. Gefragt ist also, wie weit diese Scheibe auf dem Bildschirm
  // reicht: Das stimmt auch auf einer gedrehten oder gekippten Karte.
  function bandRand(o, punkt, nx, ny) {
    if (!istHecke(o)) return 0;
    const m = map.project(punkt);
    return kreisRing(punkt, heckenBreite(o) / 2, 24)
      .map((p) => map.project(p))
      .reduce((weit, q) => Math.max(weit, (q.x - m.x) * nx + (q.y - m.y) * ny), HECKE_MIN_PX / 2);
  }

  // Der beste Platz neben einer Hecke – für ihr Etikett und für den Griff
  // ihrer Breite (siehe heckenEtikettenAusrichten und breitenLage). Von ihrer
  // Mitte aus werden in kleinen Schritten Stellen entlang der Hecke verglichen,
  // auf beiden Seiten, jede mit „Kosten“ in Bildpunkten: So weit ist sie von
  // der Mitte weg; auf der anderen Seite als der Punkt „bezug“ kommen 120
  // dazu, über das Ende der Hecke hinaus 80 – und was „stoert“ meldet. Die
  // billigste Stelle gewinnt.
  //   bild     die Punkte der Hecke auf dem Bildschirm
  //   abstand  (nx, ny) → so weit neben der Mittellinie, wenn es in diese
  //            Richtung (Länge 1) geht
  //   ueber    so weit darf es über die Enden der Hecke hinausgehen
  //   stoert   (Stelle) → zusätzliche Kosten (0: Dort ist frei)
  // Rückgabe: die Stelle { x, y, fuss: { x, y }, nx, ny, nr } – „fuss“ ist der
  // Punkt auf der Mittellinie, neben dem sie liegt (in Richtung nx, ny), „nr“
  // sein Abschnitt.
  function platzNeben(bild, bezug, abstand, ueber, stoert) {
    const laengen = bild.slice(1).map((q, i) => Math.hypot(q.x - bild[i].x, q.y - bild[i].y));
    const halb = laengen.reduce((summe, l) => summe + l, 0) / 2;
    const schritt = Math.max(4, halb / 100);
    let beste = null;
    for (let weg = 0; weg <= halb + ueber && (!beste || weg < beste.kosten); weg += schritt) {
      for (const vorwaerts of weg ? [1, -1] : [1]) {
        // Auf welchem Abschnitt liegt diese Stelle, und wo auf ihm (t)?
        let nr = 0;
        let t = halb + vorwaerts * weg;
        while (nr < laengen.length - 1 && t > laengen[nr]) t -= laengen[nr++];
        const l = laengen[nr];
        const ux = l ? (bild[nr + 1].x - bild[nr].x) / l : 1; // die Richtung des Abschnitts
        const uy = l ? (bild[nr + 1].y - bild[nr].y) / l : 0;
        const fuss = { x: bild[nr].x + ux * t, y: bild[nr].y + uy * t };
        for (const seite of [1, -1]) {
          const nx = -uy * seite;
          const ny = ux * seite;
          const drueben = nx * (bezug.x - fuss.x) + ny * (bezug.y - fuss.y) < 0;
          let kosten = weg + (drueben ? 120 : 0) + (weg > halb ? 80 : 0);
          if (beste && kosten >= beste.kosten) continue;
          const weit = abstand(nx, ny);
          const stelle = { x: fuss.x + nx * weit, y: fuss.y + ny * weit, fuss, nx, ny, nr };
          kosten += stoert(stelle);
          if (!beste || kosten < beste.kosten) beste = { ...stelle, kosten };
        }
      }
    }
    return beste;
  }

  // Der Schwerpunkt einiger Punkte auf dem Bildschirm.
  function bildMitte(punkte) {
    const bild = punkte.map((p) => map.project(p));
    return {
      x: bild.reduce((s, q) => s + q.x, 0) / bild.length,
      y: bild.reduce((s, q) => s + q.y, 0) / bild.length,
    };
  }

  // Bei einer Linie: ihre Mitte und die Richtung quer zur Linie dort, und zwar
  // zu der Seite, auf der ihre übrigen Punkte liegen (bei einem „U“ nach
  // innen). Eine gerade Linie hat kein „innen“ – bei ihr geht es zur Mitte
  // des Grundstücks hin: Ein Zaun an der Ostgrenze bekommt sein Etikett
  // links (innen), einer an der Nordgrenze darunter – auch im Querformat, wo
  // das Grundstück rechts neben der Flächenbilanz steht. (Läuft sie genau
  // durch diese Mitte: zur Mitte des freien Kartenbilds hin; läuft sie auch
  // durch diese: nach oben.) Auf diese Seite kommt das Etikett, an dem man
  // die Linie verschiebt; die Seitenlängen stehen auf der anderen.
  function linienSeite(punkte) {
    const mitte = linienMitte(punkte);
    // Der Abschnitt, auf dem die Mitte liegt.
    const halb = linienLaenge(punkte) / 2;
    let weg = 0;
    let nr = 0;
    while (nr < punkte.length - 2) {
      const stueck = abstandMeter(punkte[nr], punkte[nr + 1]);
      if (weg + stueck >= halb) break;
      weg += stueck;
      nr++;
    }
    let { nx, ny } = querZu(punkte[nr], punkte[nr + 1]);
    const m = map.project(mitte);
    const s = bildMitte(punkte);
    // Wie weit liegt der Schwerpunkt der Linie (bzw. die Mitte des Bilds) in
    // Richtung (nx, ny)? Positiv: Die Richtung stimmt schon.
    let quer = nx * (s.x - m.x) + ny * (s.y - m.y);
    if (Math.abs(quer) < 1) {
      // Eine gerade Linie: zur Mitte des Grundstücks hin …
      const g = grundstueckMitte();
      quer = g ? nx * (g.x - m.x) + ny * (g.y - m.y) : 0;
      // … läuft sie genau durch sie: zur Mitte des freien Kartenbilds …
      if (Math.abs(quer) < 1) {
        const z = freieMitte();
        quer = nx * (z.x - m.x) + ny * (z.y - m.y);
      }
      if (Math.abs(quer) < 1) quer = -ny; // … auch durch diese: nach oben
    }
    if (quer < 0) {
      nx = -nx;
      ny = -ny;
    }
    return { mitte, nx, ny };
  }
  // Der Name eines Typs (ein unbekannter Typ aus einer fremden Datei: sein
  // Kürzel – siehe typName in typen.js).
  const typName = (o) => typNameVon(o.typ);
  // (Der Name eines Objekts, wie er auf dem Etikett steht – höchstens 20
  // ganze Zeichen, ein längerer endet mit „…“ –, kommt aus kurzName in
  // beschriftung.js.)
  // Der Text eines Etiketts: der Wert – mit dem Namen davor, wenn das Objekt
  // einen hat (z. B. „Kräuterbeet · 12 m²“).
  const mitName = (o, wert) => (o.name ? `${kurzName(o.name)} · ${wert}` : wert);

  // Der Text auf dem Etikett eines Objekts: bei einem Baum der Durchmesser,
  // bei einer Fläche die Fläche, bei einer Linie (Zaun, Hecke) die Länge – mit
  // dem Typ (oder dem Namen) davor, damit sie nicht wie eine Seite des
  // Grundstücks aussieht. Auch Gebäude (Haus, Garage, Carport …) nennen ihren
  // Typ, wenn sie keinen Namen haben („Garage · 36 m²“): Auf dem Luftbild
  // sehen ihre Farben einander zum Verwechseln ähnlich. Ebenso der
  // Nachbarbaum („Nachbarbaum · Ø 8 m“) – so sieht man auch am Etikett, dass
  // er nicht zum eigenen Garten gehört. Das aber nur, solange Platz ist (siehe
  // typNurMitPlatz) – „nurZahl“: der Text ohne den Typ. Mit Namen steht immer
  // der Name davor („Walnuss · Ø 6 m“).
  function etikettText(o, nurZahl = false) {
    if (o.art === "kreis") {
      // Der Durchmesser mit „Ø“ – wie auf dem Blatt „Plan ansehen“
      // (STANDARD.durchmesser in plandaten.js): „Ø“ steht in der Schrift der
      // App, das eigentliche Durchmesser-Zeichen (U+2300) nicht.
      const durchmesser = "Ø " + fMeter(o.radius * 2);
      if (!o.name && nenntTyp(o) && !nurZahl) return `${typName(o)} · ${durchmesser}`;
      return mitName(o, durchmesser);
    }
    if (o.art === "linie") {
      return `${o.name ? kurzName(o.name) : typName(o)} · ${fMeter(linienLaenge(o.coords))}`;
    }
    const flaeche = fQm(objektFlaeche(o));
    if (!o.name && nenntTyp(o) && !nurZahl) return `${typName(o)} · ${flaeche}`;
    return mitName(o, flaeche);
  }

  // Welche Objekte ohne Namen ihren Typ auf dem Etikett nennen, wo Platz ist
  // (siehe etikettText): die Gebäude (alles, was in der Flächenbilanz
  // „bebaut“ ist) und der Nachbarbaum.
  function nenntTyp(o) {
    if (o.art === "flaeche") return gruppeVon(o) === "bebaut";
    return o.art === "kreis" && o.typ === "nachbarbaum";
  }

  // Ein Etikett, das seinen Typ nur nennt, solange dafür Platz ist, merkt
  // sich beide Texte: mit Typ und nur die Zahl (siehe typNurMitPlatz). Bei
  // allen anderen sind beide gleich – dann merkt es sich nichts.
  function beideTexteMerken(el, o) {
    const nurZahl = etikettText(o, true);
    if (nurZahl !== el.textContent) {
      el.dataset.mitTyp = el.textContent;
      el.dataset.nurZahl = nurZahl;
    }
  }

  // Die Seitenlängen einer Punktfolge als Etiketten – je neben der Mitte
  // einer Seite, und zwar außen: auf der Seite, die vom Schwerpunkt der
  // Punkte weg zeigt (liegt er genau auf der Seite, darunter). So bleiben die
  // kleinen Punkte frei, aus denen man neue Ecken zieht.
  // „daneben“ = false: mitten auf der Seite, wie beim Grundstück – für
  // Flächen ohne Griffe (den Rest-Rasen). Liegt eine ihrer Seiten auf einer
  // Seite des Grundstücks, decken sich die beiden Etiketten (gleiche Zahl,
  // gleiche Stelle) und stehen nicht doppelt nebeneinander.
  // „pille“ (freiwillig, bei Linien): wo das Etikett zum Verschieben steht
  // (Bildpunkte). Bei einer geraden Linie gibt es kein „außen“ – dann kommen
  // die Seitenlängen auf die andere Seite als dieses Etikett.
  // „hecke“ (freiwillig): Bei einer Hecke stehen sie neben ihrem Band (siehe
  // heckenEtikettenAusrichten).
  function seitenEtiketten(punkte, nebenDerSeite = true, pille = null, hecke = null) {
    // (Bei einem Ring zählt der Schlusspunkt nicht doppelt.)
    const ende = punkte[punkte.length - 1];
    const ring = punkte.length > 3 && ende[0] === punkte[0][0] && ende[1] === punkte[0][1];
    const s = bildMitte(ring ? punkte.slice(0, -1) : punkte);
    for (let i = 0; i < punkte.length - 1; i++) {
      const mitte = [
        (punkte[i][0] + punkte[i + 1][0]) / 2,
        (punkte[i][1] + punkte[i + 1][1]) / 2,
      ];
      let { nx, ny } = querZu(punkte[i], punkte[i + 1]);
      const m = map.project(mitte);
      // Positiv: Die Richtung (nx, ny) zeigt schon nach außen.
      let quer = nx * (m.x - s.x) + ny * (m.y - s.y);
      if (Math.abs(quer) < 1) {
        quer = pille ? nx * (m.x - pille.x) + ny * (m.y - pille.y) : 0;
        if (Math.abs(quer) < 1) quer = ny; // sonst: unter die Seite
      }
      if (quer < 0) {
        nx = -nx;
        ny = -ny;
      }
      const text = fMeter(abstandMeter(punkte[i], punkte[i + 1]));
      massEtikett(mitte, text, "", nebenDerSeite ? daneben(nx, ny, ETIKETT_ABSTAND_PX) : null);
      if (istHecke(hecke)) heckenEtikettMerken(hecke, i, nx, ny);
    }
  }

  function aktualisiereMasse() {
    massWeg();
    objekte.forEach((o) => {
      const gewaehlt = o.id === selektiertId;
      // Das ausgewählte Objekt trägt sein Etikett auf dem Griff zum
      // Verschieben (siehe griffeZeigen) – dort wird nur der Text erneuert.
      // (Der Rest-Rasen hat keine Griffe: Er bekommt ein gewöhnliches
      // Etikett.)
      const aufDemGriff = gewaehlt && etikettGriff;
      if (aufDemGriff) {
        etikettGriff.textContent = etikettText(o);
        // Bei einer Linie steht dieses Etikett NEBEN der Linie – wie weit,
        // hängt von seiner Größe ab; bei einer Fläche oder einem Baum rückt
        // es, wenn nötig, zur Seite (siehe etikettAufObjekt) – auch dafür
        // zählt seine Größe. Ein neuer Name oder Typ ändert die Größe: also
        // die Griffe neu ausrichten. (Sonst läge das breitere Etikett auf der
        // Linie oder unter den runden Knöpfen.) Nicht, solange ein Griff
        // gezogen wird – der folgt dem Finger.
        if (griffSatz && !ziehtGerade) griffSatz.nachziehen(null);
      }

      if (o.art === "kreis") {
        // (Ein Nachbarbaum ohne Namen nennt seinen Typ nur, solange dafür
        // Platz ist – wie ein Gebäude, siehe unten.)
        if (!aufDemGriff) beideTexteMerken(massEtikett(o.center, etikettText(o), "masslabel--wert"), o);
        return;
      }
      if (o.art === "linie") {
        // Eine Linie: ihre Länge in der Mitte – bei einer Hecke neben ihrem
        // Band (siehe heckenEtikettenAusrichten). Ausgewählt und mit mehreren
        // Abschnitten: dazu an jedem Abschnitt seine Länge – auf der anderen
        // Seite als das Etikett zum Verschieben.
        if (!aufDemGriff) {
          massEtikett(linienMitte(o.coords), etikettText(o), "masslabel--wert");
          if (istHecke(o)) heckenEtikettMerken(o);
        }
        if (gewaehlt && o.coords.length > 2) {
          const pille = aufDemGriff && griffSatz ? map.project(griffSatz.verschieben.getLngLat()) : null;
          seitenEtiketten(o.coords, true, pille, o);
        }
        return;
      }
      const polys = o.multi ? o.multi : [[o.coords]];

      // Flächen-Etikett in der Mitte des größten Teilstücks.
      if (!aufDemGriff) {
        let groesster = polys[0][0];
        let bestA = -1;
        polys.forEach((p) => {
          const a = ringFlaeche(p[0]);
          if (a > bestA) {
            bestA = a;
            groesster = p[0];
          }
        });
        const el = massEtikett(ringMitte(groesster), etikettText(o), "masslabel--wert");
        // Ein Gebäude ohne Namen nennt seinen Typ nur, solange dafür Platz
        // ist. Sein Etikett merkt sich deshalb beide Texte: mit Typ und nur
        // die Zahl (siehe typNurMitPlatz).
        beideTexteMerken(el, o);
      }

      // Seitenlängen nur für das ausgewählte Objekt (sonst zu unruhig). Neben
      // der Seite nur, wenn dort Griffe sitzen (nicht beim Rest-Rasen und
      // anderen zusammengesetzten Flächen, siehe griffeZeigen).
      if (gewaehlt) polys.forEach((p) => seitenEtiketten(p[0], !o.multi));
    });
    etikettenAusrichten();
  }

  // Die Etiketten einer Hecke stehen neben ihrem Band, nicht darauf – sonst
  // verdeckten sie ein Stück der Hecke:
  //   - ihr Etikett („Hecke · 12 m“) am liebsten neben ihrer Mitte, auf der
  //     Seite, auf der es auch als Pille stünde (siehe linienSeite: an der
  //     Grundstücksgrenze also innen);
  //   - ist sie ausgewählt, die Länge jedes Abschnitts neben dessen Mitte,
  //     außen.
  // Läge es dort auf einem anderen Etikett (der Zahl einer Terrasse etwa), auf
  // einem anderen Schenkel der Hecke, unter der Leiste, den runden Knöpfen
  // oder der Flächenbilanz oder nicht ganz im Bild, rückt es ein Stück an der
  // Hecke entlang oder auf ihre andere Seite (siehe platzNeben) – ebenso, wenn
  // es dort auf dem Band einer anderen Hecke läge: Es sähe sonst aus, als
  // gehörte es zu ihr.
  // Jedes merkt sich dafür seine Hecke und, bei einer Länge, den Abschnitt
  // („nr“) und die Richtung nach außen.
  function heckenEtikettMerken(hecke, nr = null, nx = 0, ny = 0) {
    heckenEtiketten.push({ marker: massMarker[massMarker.length - 1], hecke, nr, nx, ny });
  }
  function heckenEtikettenAusrichten() {
    if (!heckenEtiketten.length) return;
    const karte = map.getContainer();
    const bereich = freierBereich();
    // Erst alles lesen, dann setzen – so rechnet der Browser die Lage der
    // Etiketten nur einmal neu aus. (Die Seitenlängen eines ausgewählten
    // Hauses oder Beets zählen nicht mit: Sonst rückte das Etikett der Hecke
    // daneben bei jedem Antippen hin und her.)
    const eigene = new Set(heckenEtiketten.map(({ marker }) => marker.getElement()));
    const laengen = new Set(massMarker.map((m) => m.getElement()).filter((el) => !el.classList.contains("masslabel--wert")));
    const { left, top } = karte.getBoundingClientRect();
    const rahmenVon = (auswahl) =>
      [...karte.querySelectorAll(auswahl)]
        .filter((el) => !eigene.has(el) && !laengen.has(el))
        .map((el) => el.getBoundingClientRect())
        .map((r) => ({ l: r.left - left, r: r.right - left, o: r.top - top, u: r.bottom - top }));
    const andere = rahmenVon(".masslabel, .masslabel--wert");
    const griffBreite = rahmenVon(".ed-breite");
    const alle = heckenEtiketten.map((e) => {
      const el = e.marker.getElement();
      return { ...e, b: el.offsetWidth, h: el.offsetHeight, laenge: linienLaenge(e.hecke.coords) };
    });
    // Wo alle Hecken gerade auf dem Bildschirm sind und wie weit ihr Band
    // neben ihre Mittellinie reicht.
    const hecken = objekte.filter(istHecke).map((o) => ({
      o,
      bild: o.coords.map((p) => map.project(p)),
      band: bandRand(o, linienMitte(o.coords), 1, 0),
    }));

    const setze = ({ marker, hecke, nr, nx, ny, b, h }) => {
      const bild = hecke.coords.map((p) => map.project(p));
      // Das Stück der Hecke, zu dem es gehört, und seine Mitte und Seite.
      const stueck = nr === null ? bild : [bild[nr], bild[nr + 1]];
      const seite = nr === null ? linienSeite(hecke.coords) : { mitte: linienMitte([hecke.coords[nr], hecke.coords[nr + 1]]), nx, ny };
      const m = map.project(seite.mitte);
      const band = bandRand(hecke, seite.mitte, seite.nx, seite.ny);
      const kasten = (x, y) => ({ l: x - b / 2, r: x + b / 2, o: y - h / 2, u: y + h / 2 });
      const platz = platzNeben(
        stueck,
        { x: m.x + seite.nx * 1000, y: m.y + seite.ny * 1000 },
        (x, y) => band + ETIKETT_ABSTAND_PX + (Math.abs(x) * b + Math.abs(y) * h) / 2,
        // (Neben einer sehr kurzen Hecke ist kaum Platz: Ihr Etikett darf auch
        // ein Stück über ihr Ende hinausrücken.)
        nr === null ? 30 : 0,
        (p) => {
          const k = kasten(p.x, p.y);
          const verdeckt = andere.filter((a) => k.l < a.r && a.l < k.r && k.o < a.u && a.o < k.u).length;
          const eigenerNr = (nr || 0) + p.nr;
          const aufSchenkel = bild.slice(1).some((q, i) => i !== eigenerNr && streckeTrifftKasten(bild[i], q, umRand(k, band)));
          const aufAnderer = hecken.some(
            (x) => x.o !== hecke && x.bild.slice(1).some((q, i) => streckeTrifftKasten(x.bild[i], q, umRand(k, x.band))),
          );
          const schlecht = verdeckt + (aufSchenkel ? 1 : 0) + (liegtFrei(bereich, p.x, p.y, b, h) ? 0 : 1);
          return 1000 * schlecht + (aufAnderer ? 300 : 0);
        },
      );
      // Es hängt am Rand des Bands – so bleibt es daneben, auch während man
      // zoomt.
      const rand = { x: platz.fuss.x + platz.nx * band, y: platz.fuss.y + platz.ny * band };
      marker.setLngLat(map.unproject([rand.x, rand.y])).setOffset([platz.x - rand.x, platz.y - rand.y]);
      andere.push(kasten(platz.x, platz.y)); // (dem weicht das nächste aus)
    };
    // Die kürzeste Hecke zuerst: Eine lange hat mehr Platz zum Ausweichen.
    // Danach die Längen der Abschnitte – auch neben dem Griff für die Breite.
    alle.filter((e) => e.nr === null).sort((a, z) => a.laenge - z.laenge).forEach(setze);
    andere.push(...griffBreite);
    alle.filter((e) => e.nr !== null).forEach(setze);
  }

  // Die Etiketten an die Karte anpassen: Erst rücken die der Hecken neben ihr
  // Band, dann entscheidet sich, wo Platz für den Typ ist (siehe
  // typNurMitPlatz). Dabei weichen die Hecken den Gebäuden aus, nicht
  // umgekehrt: Gemessen werden deren Etiketten deshalb mit ihrem Typ.
  function etikettenAusrichten() {
    massMarker
      .map((m) => m.getElement())
      .filter((el) => el.dataset.mitTyp)
      .forEach((el) => (el.textContent = el.dataset.mitTyp));
    heckenEtikettenAusrichten();
    typNurMitPlatz();
  }

  // Gebäude und Nachbarbäume ohne Namen nennen auf ihrem Etikett den Typ
  // („Garage · 36 m²“, „Nachbarbaum · Ø 8 m“, siehe etikettText). Das macht
  // das Etikett zwei- bis viermal so breit. Kleine Gebäude stehen aber oft
  // dicht beieinander – die Garage am Haus –, Bäume ebenso, und am Handy
  // lägen ihre langen Etiketten dann übereinander: Das obere verdeckte Typ
  // und Zahl des unteren. Deshalb steht der Typ nur dort, wo
  // das Etikett mit ihm kein anderes Werte-Etikett überdeckt (das eines
  // anderen Objekts oder die Pille des ausgewählten); sonst steht dort nur
  // die Zahl. Die Pille selbst behält immer ihren vollen Text. (Das grüne
  // Etikett mit der Fläche des Grundstücks zählt hier nicht: Die Etiketten
  // der Objekte liegen über ihm. Ebenso wenig zählen die Seitenlängen des
  // ausgewählten Objekts und die des Grundstücks: Sonst wechselte etwa das
  // Etikett einer Garage am Haus bei jedem Antippen des Hauses – und beim
  // Ziehen – zwischen „Garage · 18 m²“ und „18 m²“, und auch die Zahl allein
  // läge dort noch auf der Seitenlänge des Hauses.)
  // Geprüft wird an den fertigen Etiketten, in drei Schritten – so rechnet
  // der Browser die Lage der Etiketten nur einmal neu aus, statt nach jedem
  // einzelnen Etikett wieder:
  //   1. Alle Etiketten, die ihren Typ nennen können (Gebäude,
  //      Nachbarbäume), bekommen ihren Text mit Typ.
  //   2. Die Rahmen aller Werte-Etiketten werden gelesen.
  //   3. Wo eines davon ein anderes überdeckt, steht nur die Zahl.
  // Das geschieht jedes Mal, wenn die Etiketten neu gesetzt werden (siehe
  // aktualisiereMasse), und nach dem Zoomen, Drehen oder Kippen der Karte:
  // Dann rücken die Etiketten näher zusammen oder weiter auseinander. (Beim
  // bloßen Verschieben bleiben ihre Abstände gleich.)
  function typNurMitPlatz() {
    const werte = massMarker
      .map((m) => m.getElement())
      .filter((el) => el.classList.contains("masslabel--wert"));
    // (Gebäude und Nachbarbäume ohne Namen – sie haben beide Texte, siehe
    // beideTexteMerken.)
    const mitTyp = werte.filter((el) => el.dataset.mitTyp);
    if (mitTyp.length === 0) return;
    // 1. Alle mit Typ …
    mitTyp.forEach((el) => {
      if (el.textContent !== el.dataset.mitTyp) el.textContent = el.dataset.mitTyp;
    });
    // 2. … die Rahmen lesen (dazu den der Pille) …
    if (etikettGriff) werte.push(etikettGriff);
    const rahmen = new Map(werte.map((el) => [el, el.getBoundingClientRect()]));
    // 3. … und kürzen, was ein anderes überdeckt.
    mitTyp.forEach((el) => {
      const ueberdeckt = werte.some(
        (anderes) => anderes !== el && ueberdecken(rahmen.get(el), rahmen.get(anderes)),
      );
      if (ueberdeckt) el.textContent = el.dataset.nurZahl;
    });
  }

  // Überdecken sich zwei Rahmen (wie getBoundingClientRect sie liefert)? Ein
  // leerer Rahmen – das Element ist nicht zu sehen – überdeckt nichts.
  function ueberdecken(a, b) {
    const leer = (r) => r.width <= 0 || r.height <= 0;
    if (leer(a) || leer(b)) return false;
    return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  }

  // -----------------------------------------------------------------------
  // Bearbeitungs-Griffe (ziehbare Marker) anlegen/entfernen
  // -----------------------------------------------------------------------
  // Ein ausgewähltes Objekt bekommt Griffe – je nach Art:
  //   Baum           Mittelpunkt (verschieben) und Rand (Größe)
  //   Fläche, Linie  je Ecke ein Griff, dazu ein Griff zum Verschieben und
  //                  zwischen je zwei Ecken ein kleiner Punkt, an dem man eine
  //                  neue Ecke herauszieht; eine Fläche hat außerdem einen
  //                  Dreh-Griff über sich. (Eine Linie dreht man, indem man
  //                  ihre Punkte zieht.) Eine Hecke hat neben sich einen
  //                  Griff für ihre Breite (siehe breitenGriffAnlegen).
  // Der Griff zum Verschieben ist zugleich das Etikett des Objekts (Fläche,
  // Durchmesser oder Länge): eine kleine „Pille“, die man anfasst und zieht.
  // So stehen Zahl und Griff nicht übereinander – und die Zahl läuft beim
  // Ziehen mit.
  // Klassen: „ed-griff“ für Ecken und Verschieben (die Pille zusätzlich
  // „ed-griff--etikett“), „ed-zwischen“ für die kleinen Punkte, „ed-dreh“ für
  // den Dreh-Griff, „ed-breite“ für die Breite einer Hecke (Gestaltung:
  // style.css).
  function griffeWeg() {
    griffe.forEach((g) => g.remove());
    griffe = [];
    griffSatz = null;
    etikettGriff = null;
    eckeGewaehlt = null;
    ziehtGerade = false; // (ohne Griffe zieht auch niemand mehr)
    breiteZieht = false;
    gedrueckterGriff = null;
    griffWartet = false;
    // Wartet noch etwas auf das Ende eines Ziehens, das jetzt abgebrochen ist?
    if (wartetAufFrei.length) setTimeout(wartendeErledigen, 0);
  }

  // Bleibt dieser Griff beim Zurechtrücken (siehe „nachziehen“) stehen? Ja,
  // wenn er gerade gezogen wird („ausser“: er folgt dem Finger) – und ebenso,
  // solange ein Finger auf ihm liegt, auch wenn er (noch) nicht zieht: Er
  // soll nicht unter dem Finger wegrutschen. Vor allem aber misst die Karte
  // schon beim Aufsetzen, wie weit der Finger neben der Mitte des Griffs
  // liegt; rückte der Griff danach noch, spränge das Objekt beim ersten
  // Ziehen um diesen Weg. Was so liegen bleibt, rückt zurecht, sobald der
  // Finger abgehoben hat (siehe griffLosgelassen).
  function bleibtStehen(g, ausser) {
    if (g === ausser) return true;
    if (g !== gedrueckterGriff) return false;
    griffWartet = true;
    return true;
  }
  // Der Finger hebt ab. Wurde der Griff dabei gezogen, steht er, wo er
  // losgelassen wurde – sonst rückt er jetzt zurecht, aber erst, wenn der
  // Tipp ganz vorbei ist: nach seinem Klick (oder, kommt keiner, nach 0,4 s).
  // Rückte er schon vorher, träfe der Klick, was unter ihm liegt – etwa das
  // Objekt darunter oder die leere Karte, und die Auswahl wäre weg.
  let griffNachKlick = false;
  let griffNachholTimer = null;
  function griffLosgelassen() {
    if (!gedrueckterGriff) return;
    gedrueckterGriff = null;
    if (!griffWartet) return;
    griffWartet = false;
    if (ziehtGerade) return;
    griffNachKlick = true;
    clearTimeout(griffNachholTimer);
    griffNachholTimer = setTimeout(griffNachholen, 400);
  }
  function griffNachholen() {
    griffNachKlick = false;
    clearTimeout(griffNachholTimer);
    if (!aktiv || !griffSatz || ziehtGerade) return;
    // (Liegt schon wieder ein Finger auf einem Griff, holt er es nach.)
    if (gedrueckterGriff) {
      griffWartet = true;
      return;
    }
    griffSatz.nachziehen(null);
    aktualisiereMasse();
  }
  document.addEventListener("pointerup", griffLosgelassen, true);
  document.addEventListener("pointercancel", griffLosgelassen, true);
  // Wann endet das Ziehen an einem Griff? Die Griffe sind Marker von MapLibre,
  // und ein Marker wartet darauf, dass die KARTE „touchend“ (Finger abgehoben)
  // oder „mouseup“ (Maustaste losgelassen) meldet. Dreimal kommt keins davon:
  //   1. Das Handy bricht die Berührung ab („touchcancel“) – beim
  //      Kontrollzentrum, einem Anruf, einem Wisch vom Bildschirmrand, dem
  //      Wechsel in eine andere App.
  //   2. Die Maustaste wird neben der Karte losgelassen: über der Leiste, der
  //      Flächenbilanz oder außerhalb des Fensters.
  //   3. Vom Loslassen der Maustaste erfährt die Seite gar nichts – etwa, weil
  //      das Menü der rechten Maustaste oder ein anderes Fenster darüber liegt.
  // Der Griff bliebe dann „am Finger“: Der nächste Zug über die Karte (oder
  // schon eine Bewegung der Maus) verschöbe das Objekt, gespeichert wäre
  // nichts, und was auf das Loslassen wartet (siehe wennFrei), käme nie an
  // die Reihe. Darum gilt alles drei als Loslassen – wir melden es im Namen
  // der Karte; auf diese beiden Meldungen hören nur die Griffe. Das Objekt
  // bleibt, wo es gerade ist: gespeichert, ein Schritt für „Rückgängig“.
  //
  // Zu 1.: Liegen zwei Finger auf, und nur der andere wird abgebrochen (etwa
  // der Handballen am Tablet), zieht der Finger am Griff einfach weiter.
  map.on("touchcancel", (e) => {
    const { touches, changedTouches } = e.originalEvent;
    const amGriff = [...changedTouches].some((t) => t.target.closest && t.target.closest(GRIFFE));
    if (amGriff || touches.length === 0) map.fire("touchend");
  });
  // Zu 2.: Wir hören auf „pointerup“, nicht auf „mouseup“. Über einem
  // ausgegrauten Knopf („Wiederholen“, „Ecke löschen“) schickt der Browser
  // nämlich nur „pointerup“. (Über der Karte meldet sie das Loslassen selbst.)
  document.addEventListener("pointerup", (e) => {
    if (e.pointerType !== "touch" && !map.getCanvasContainer().contains(e.target)) map.fire("mouseup");
  });
  // Zu 3.: Bewegt sich die Maus ohne gedrückte Taste, während ein Griff noch
  // als gedrückt gilt, haben wir das Loslassen verpasst. („true“: noch bevor
  // die Karte von der Bewegung erfährt – sonst spränge der Griff erst mit.)
  document.addEventListener(
    "pointermove",
    (e) => {
      if (!gedrueckterGriff || e.pointerType === "touch" || e.buttons !== 0) return;
      griffLosgelassen();
      map.fire("mouseup");
    },
    true,
  );
  // Begann ein Druck auf einem Griff? (Siehe „druckAufGriff“.)
  document.addEventListener(
    "pointerdown",
    (e) => {
      druckAufGriff = e.target && e.target.closest ? e.target.closest(GRIFFE) : null;
    },
    true,
  );
  document.addEventListener(
    "click",
    () => {
      if (griffNachKlick) setTimeout(griffNachholen, 0);
    },
    true,
  );

  // Den Griff zum Verschieben anlegen – mit dem Etikett des Objekts darauf.
  function etikettGriffFuer(obj, lngLat) {
    const marker = griff(lngLat, "ed-griff ed-griff--move ed-griff--etikett masslabel--wert");
    etikettGriff = marker.getElement();
    etikettGriff.textContent = etikettText(obj);
    return marker;
  }

  // Während des Ziehens: die Zahl auf dem Etikett-Griff erneuern. (Zieht man
  // am Griff für die Breite einer Hecke, steht so lange die Breite darauf:
  // „1,2 m breit“ – gleich neben dem Finger.)
  function etikettNachziehen(obj) {
    if (etikettGriff) etikettGriff.textContent = breiteZieht ? breiteText(obj) : etikettText(obj);
  }

  // Einen ziehbaren Marker erzeugen (und in „griffe“ vermerken).
  function griff(lngLat, klasse = "ed-griff") {
    const el = document.createElement("div");
    el.className = klasse;
    // Auf einem Gerät, das man vor allem mit dem Finger bedient (siehe
    // mitFingerBedient), folgt der Griff dem Finger erst ab
    // ZIEHEN_AB_PX_FINGER – vorher bleibt er stehen, und ein Tipp mit etwas
    // verrutschtem Finger bleibt ein Tipp. Sonst wie die Karte selbst
    // („0“: ab ZIEHEN_AB_PX).
    const mitFinger = mitFingerBedient();
    const marker = new maplibregl.Marker({
      element: el,
      draggable: true,
      clickTolerance: mitFinger ? ZIEHEN_AB_PX_FINGER : 0,
    })
      .setLngLat(lngLat)
      .addTo(map);
    griffe.push(marker);
    // Solange gezogen wird, folgt der Griff dem Finger – nichts anderes soll
    // ihn dann versetzen (siehe den Beobachter der Werkzeugleiste). Was
    // derweil von außen ankam, kommt nach dem Loslassen an die Reihe (siehe
    // wennFrei) – erst, wenn das Ziehen ganz gespeichert ist.
    marker.on("dragstart", () => (ziehtGerade = true));
    marker.on("dragend", () => {
      ziehtGerade = false;
      setTimeout(wartendeErledigen, 0);
    });
    // Hat sich der Finger (oder die Maus) auf dem Griff bewegt, bevor er
    // losgelassen wurde – so weit, wie der Griff es zum Ziehen braucht (mit
    // dem Finger ZIEHEN_AB_PX_FINGER, sonst ZIEHEN_AB_PX)? Dann war das ein
    // Ziehen, kein Tipp – auch wenn der Browser danach einen Tipp meldet: Am
    // Handy kommt eine ganz kurze Zieh-Bewegung beim Griff gar nicht an (er
    // bleibt stehen), der Tipp danach aber schon. Siehe die Stelle, die
    // „gezogeneGriffe“ fragt.
    const ziehenAb = mitFinger ? ZIEHEN_AB_PX_FINGER : ZIEHEN_AB_PX;
    let start = null;
    el.addEventListener("pointerdown", (e) => {
      start = [e.clientX, e.clientY];
      gezogeneGriffe.delete(el);
      gedrueckterGriff = marker; // (siehe bleibtStehen)
    });
    el.addEventListener("pointerup", (e) => {
      if (start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) >= ziehenAb) {
        gezogeneGriffe.add(el);
      }
      start = null;
    });
    // Ein Doppelklick (oder Doppeltipp) auf einen Griff gilt dem Griff – die
    // Karte soll davon nicht hineinzoomen. (Die Griffe liegen auf der Karte;
    // ohne das käme der Doppelklick auch bei ihr an.)
    el.addEventListener("dblclick", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
    return marker;
  }

  // Ein Punkt ein paar Bildpunkte neben einem anderen (auf dem Bildschirm
  // gemessen) – für Griffe, die neben dem Objekt stehen.
  function versetzt(punkt, dx, dy) {
    const bild = map.project(punkt);
    return map.unproject([bild.x + dx, bild.y + dy]).toArray();
  }

  // Wo der Dreh-Griff steht: mittig über dem höchsten Punkt des Objekts (auf
  // dem Bildschirm), ein Stück darüber. Ist dort kein Platz – das Objekt
  // liegt ganz oben im Bild oder unter der Flächenbilanz –, unten aber schon,
  // dann ebenso weit unter dem tiefsten Punkt.
  function drehLage(punkte) {
    const bild = punkte.map((p) => map.project(p));
    const links = Math.min(...bild.map((b) => b.x));
    const rechts = Math.max(...bild.map((b) => b.x));
    const oben = Math.min(...bild.map((b) => b.y));
    const unten = Math.max(...bild.map((b) => b.y));
    const x = (links + rechts) / 2;
    let y = oben - DREH_ABSTAND_PX;
    const bereich = freierBereich();
    const g = DREH_GROESSE_PX;
    if (!liegtFrei(bereich, x, y, g, g) && liegtFrei(bereich, x, unten + DREH_ABSTAND_PX, g, g)) {
      y = unten + DREH_ABSTAND_PX;
    }
    return map.unproject([x, y]).toArray();
  }

  // Wo der Griff für die Breite einer Hecke steht: neben ihrem Band, mit
  // BREITE_ABSTAND_PX Abstand zu seinem Rand. Am liebsten nah an der Mitte der
  // Hecke und auf derselben Seite wie das Etikett zum Verschieben (die Pille) –
  // das steht bei einer Hecke an der Grundstücksgrenze innen, wo Platz ist –,
  // aber neben ihm. Geht das nicht, weiter entlang der Hecke, auf ihrer
  // anderen Seite oder, bei einer sehr kurzen, ein Stück über ihr Ende hinaus
  // (siehe platzNeben).
  // Rückgabe:
  //   lage     wo der Griff steht [lng, lat]
  //   winkel   in welche Richtung sein Doppelpfeil zeigt: quer zur Hecke
  //            (Grad auf dem Bildschirm)
  //   quer     Funktion: wie weit ein Punkt [lng, lat] quer neben der Hecke
  //            liegt (Meter, auf der Seite des Griffs positiv)
  //   pxJeM    wie viele Bildpunkte dort ein Meter groß ist
  function breitenLage(o, pille) {
    const bereich = freierBereich();
    const bild = o.coords.map((p) => map.project(p));
    const { mitte, nx, ny } = linienSeite(o.coords);
    const weit = bandRand(o, mitte, nx, ny) + BREITE_ABSTAND_PX;
    const g = BREITE_GRIFF_PX;
    // Die Pille – samt Platz für den Finger drum herum.
    const p = map.project(pille.getLngLat());
    const pb = pille.getElement().offsetWidth / 2 + g * 0.75;
    const ph = pille.getElement().offsetHeight / 2 + g * 0.75;
    const platz = platzNeben(bild, p, () => weit, 100, ({ x, y, nr }) => {
      let mehr = 0;
      if (Math.abs(x - p.x) < pb && Math.abs(y - p.y) < ph) mehr += 1000; // auf der Pille
      // Auf einem anderen Abschnitt der Hecke, seinen Ecken und Punkten?
      const zuNah = (q, i) => i !== nr && abstandZurStrecke(x, y, bild[i], q) < weit - 8;
      if (bild.slice(1).some(zuNah)) mehr += 1000;
      // Nicht ganz im Bild oder unter Leiste, runden Knöpfen, Bilanz?
      if (!liegtFrei(bereich, x, y, g, g)) mehr += 5000;
      return mehr;
    });
    const { x, y, fuss, nr } = platz;
    const lage = map.unproject([x, y]).toArray();
    // Quer zur Hecke wird auf dem Boden gemessen, in Metern (UTM) – so stimmt
    // es auch auf einer gedrehten oder gekippten Karte.
    const [e1, n1] = nachUtm(o.coords[nr]);
    const [e2, n2] = nachUtm(o.coords[nr + 1]);
    const laenge = Math.hypot(e2 - e1, n2 - n1) || 1;
    const seitlich = (punkt) => {
      const [e, n] = nachUtm(punkt);
      return ((e2 - e1) * (n - n1) - (n2 - n1) * (e - e1)) / laenge;
    };
    const abstand = seitlich(lage);
    return {
      lage,
      winkel: (Math.atan2(platz.ny, platz.nx) * 180) / Math.PI,
      quer: (punkt) => (abstand < 0 ? -seitlich(punkt) : seitlich(punkt)),
      pxJeM: Math.hypot(x - fuss.x, y - fuss.y) / Math.max(Math.abs(abstand), 0.01),
    };
  }

  // Wie weit ist der Punkt x|y von der Strecke a–b entfernt (Bildpunkte)?
  function abstandZurStrecke(x, y, a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const anteil = ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1);
    const t = Math.min(Math.max(anteil, 0), 1);
    return Math.hypot(x - a.x - t * dx, y - a.y - t * dy);
  }

  // Der Griff für die Breite einer Hecke (siehe breitenLage): von ihr weg
  // gezogen wird sie breiter, zu ihr hin schmaler – nach beiden Seiten
  // (zieheHeckenBreite in formen.js). Er folgt dabei dem Finger und steht nach
  // dem Loslassen wieder an seinem Platz. Wie breit sie gerade ist, steht so
  // lange auf ihrem Etikett und in der Leiste.
  function breitenGriffAnlegen(obj, satz) {
    let platz = breitenLage(obj, satz.verschieben);
    const g = griff(platz.lage, "ed-breite");
    g.getElement().title = "Ziehen: Hecke breiter oder schmaler";
    satz.breite = g;
    satz.setzeBreite = () => {
      platz = breitenLage(obj, satz.verschieben);
      g.setLngLat(platz.lage).setRotation(platz.winkel);
    };
    satz.setzeBreite();
    let start = null; // { angabe, breite, quer } beim Anfassen
    g.on("dragstart", () => {
      nameUebernehmen();
      breiteZieht = true;
      // (Gemessen wird ab hier – der Finger ist dann schon ein paar Bildpunkte
      // gewandert, siehe ZIEHEN_AB_PX_FINGER. So springt die Breite nicht.)
      start = { angabe: obj.breite, breite: heckenBreite(obj), quer: platz.quer(g.getLngLat().toArray()) };
    });
    g.on("drag", () => {
      const weg = platz.quer(g.getLngLat().toArray()) - start.quer;
      const neu = zieheHeckenBreite(start.breite, weg, platz.pxJeM);
      // Wieder so breit wie vorher? Dann ist auch die Angabe wieder dieselbe
      // (oder fehlt wieder) – es gibt nichts zurückzunehmen.
      if (neu !== start.breite) obj.breite = neu;
      else if (start.angabe === undefined) delete obj.breite;
      else obj.breite = start.angabe;
      satz.nachziehen(g);
      zeichneObjekte();
      hint.textContent = hinweisHecke(obj);
    });
    g.on("dragend", () => {
      breiteZieht = false;
      heckeBreite = obj.breite; // die nächste Hecke wird genauso breit
      gespeichertMass();
    });
  }

  // Einen Winkel (Bogenmaß) als Text in Grad, z. B. „12°“ (immer die kürzere
  // Richtung, ohne Vorzeichen).
  function gradText(winkel) {
    let grad = ((winkel * 180) / Math.PI) % 360;
    if (grad > 180) grad -= 360;
    if (grad < -180) grad += 360;
    return Math.round(Math.abs(grad)) + "°";
  }

  function griffeZeigen(obj) {
    griffeWeg();
    if (!obj) return;

    if (obj.art === "kreis") {
      // Mittelpunkt-Griff (verschiebt den ganzen Baum) – mit dem Durchmesser.
      // Er sitzt in der Mitte – liegt er dort zum Teil unter der
      // Werkzeugleiste, ihren runden Knöpfen oder der Flächenbilanz, ein
      // Stück daneben (siehe etikettAufObjekt). Beim Ziehen wandert der Baum
      // deshalb um so viel, wie der Griff gezogen wird – er springt nicht
      // unter den Griff.
      const mitte = etikettGriffFuer(obj, obj.center);
      // Radius-Griff (verändert die Größe).
      const rand = griff(radiusPunkt(obj.center, obj.radius), "ed-griff ed-griff--radius");
      // Wo der Mittelpunkt-Griff zuletzt hingesetzt wurde (bzw. nach dem
      // Ziehen stehen blieb) – daran misst das Ziehen, wie weit gezogen
      // wurde (wie verschiebenBei bei Flächen, siehe unten).
      let mitteBei = obj.center;
      // Der Rahmen des Baums im Bild (für etikettAufObjekt).
      const kreisRahmen = () => {
        const c = map.project(obj.center);
        const p = map.project(radiusPunkt(obj.center, obj.radius));
        const r = Math.hypot(p.x - c.x, p.y - c.y);
        return { l: c.x - r, r: c.x + r, o: c.y - r, u: c.y + r };
      };
      // Wie bei Flächen und Linien (siehe unten): die Griffe an den Baum
      // anlegen – außer dem, der gerade gezogen wird.
      const satz = {
        verschieben: mitte,
        nachziehen: (ausser) => {
          etikettNachziehen(obj);
          if (rand !== ausser) rand.setLngLat(radiusPunkt(obj.center, obj.radius));
          if (!bleibtStehen(mitte, ausser)) {
            mitteBei = etikettAufObjekt(obj.center, mitte.getElement(), kreisRahmen());
            mitte.setLngLat(mitteBei);
          }
        },
      };
      griffSatz = satz;
      satz.nachziehen(null); // (erst jetzt kennt das Etikett seine Größe)

      // (Zu nameUebernehmen beim Anfassen eines Griffs: siehe unten bei den
      // Ecken.)
      let startRef, startMitte;
      mitte.on("dragstart", () => {
        nameUebernehmen();
        startRef = mitteBei; // (siehe mitteBei)
        startMitte = [...obj.center];
      });
      rand.on("dragstart", nameUebernehmen);
      mitte.on("drag", () => {
        const jetzt = mitte.getLngLat().toArray();
        obj.center = [startMitte[0] + jetzt[0] - startRef[0], startMitte[1] + jetzt[1] - startRef[1]];
        rand.setLngLat(radiusPunkt(obj.center, obj.radius));
        zeichneObjekte();
      });
      mitte.on("dragend", () => {
        mitteBei = mitte.getLngLat().toArray(); // hier ist er stehen geblieben
        gespeichertMass();
      });

      rand.on("drag", () => {
        obj.radius = Math.max(0.5, abstandMeter(obj.center, rand.getLngLat().toArray()));
        // (Die neue Zahl – und das Etikett rückt, wenn nötig, zurecht.)
        satz.nachziehen(rand);
        zeichneObjekte();
      });
      rand.on("dragend", () => {
        baumRadius = obj.radius; // der nächste Baum wird genauso groß
        gespeichertMass();
      });
      return;
    }

    // Der Rest-Rasen formt sich selbst (siehe fuehreNach) – von Hand lässt er
    // sich nicht verändern, nur auswählen und löschen. Dasselbe gilt für jede
    // andere zusammengesetzte Fläche.
    if (istRestRasen(obj) || obj.multi) return;

    // Fläche oder Linie. Eine Fläche ist ein geschlossener Ring (letzter Punkt
    // = erster), eine Linie eine offene Punktfolge.
    const offen = obj.art === "linie";
    const ring = obj.coords;
    const ecken = offen ? ring.length : ring.length - 1; // so viele Ecken
    // Ein Rechteck bleibt beim Ziehen einer Ecke ein Rechteck (siehe formen.js).
    const rechteck = !offen && istRechteck(ring);

    const lageZwischen = (i) => [
      (ring[i][0] + ring[i + 1][0]) / 2,
      (ring[i][1] + ring[i + 1][1]) / 2,
    ];
    // Der Griff zum Verschieben (mit dem Etikett) sitzt bei einer Fläche in
    // der Mitte – liegt er dort zum Teil unter der Werkzeugleiste, ihren
    // runden Knöpfen oder der Flächenbilanz, ein Stück daneben (siehe
    // etikettAufObjekt). Bei einer Linie steht er neben ihrer Mitte – auf
    // der Linie selbst sitzen die Punkte zum Einfügen einer Ecke. Auf welcher
    // Seite: siehe linienSeite. Stünde er dort nicht frei im Bild (am Rand,
    // unter der Werkzeugleiste, ihren runden Knöpfen oder der Flächenbilanz)
    // oder auf der Linie selbst, auf der anderen Seite aber besser, kommt er
    // auf die andere Seite.
    const lageVerschieben = () => {
      const el = satz.verschieben ? satz.verschieben.getElement() : null;
      if (!offen) return etikettAufObjekt(ringMitte(ring), el, bildRahmen(ring));
      const { mitte, nx, ny } = linienSeite(ring);
      const band = bandRand(obj, mitte, nx, ny); // (bei einer Hecke: ab dem Rand ihres Bands)
      const frei = band + PILLE_ABSTAND_PX;
      if (!el) return versetzt(mitte, nx * (frei + 12), ny * (frei + 12));
      const b = el.offsetWidth;
      const h = el.offsetHeight;
      const weit = frei + (Math.abs(nx) * b) / 2 + (Math.abs(ny) * h) / 2;
      const m = map.project(mitte);
      const bereich = freierBereich();
      const bild = ring.map((p) => map.project(p));
      // Wie gut steht das Etikett auf einer Seite (1 = die vorgesehene,
      // -1 = die andere)? 2: ganz frei. 1: frei von Leiste, Knöpfen und
      // Bilanz, aber es läge auf der Linie selbst und verdeckte sie samt
      // ihren kleinen Punkten (bei einem „L“, dessen Mitte genau an der Ecke
      // liegt: auf dem anderen Schenkel). 0: verdeckt oder nicht ganz im Bild.
      const guete = (seite) => {
        const x = m.x + seite * nx * weit;
        const y = m.y + seite * ny * weit;
        if (!liegtFrei(bereich, x, y, b, h)) return 0;
        const kasten = umRand({ l: x - b / 2, r: x + b / 2, o: y - h / 2, u: y + h / 2 }, band + 2);
        return bild.slice(1).some((q, i) => streckeTrifftKasten(bild[i], q, kasten)) ? 1 : 2;
      };
      const seite = guete(-1) > guete(1) ? -1 : 1;
      return map.unproject([m.x + seite * nx * weit, m.y + seite * ny * weit]).toArray();
    };

    // Die Form ändert sich während des Ziehens: Ecken an Ort und Stelle
    // ersetzen (der Ring gehört zum Objekt im Plan).
    const uebernimm = (neu) => {
      for (let i = 0; i < neu.length; i++) ring[i] = neu[i];
      ring.length = neu.length;
    };

    const satz = { ecken: [], zwischen: [], verschieben: null, dreh: null, breite: null };
    // Wo der Griff zum Verschieben und der Dreh-Griff zuletzt hingesetzt
    // wurden (bzw. nach dem Ziehen stehen blieben). Daran misst das Ziehen,
    // wie weit gezogen wurde – nicht an einer neu berechneten Stelle: Die kann
    // inzwischen eine andere sein (etwa auf der anderen Seite des Objekts,
    // weil die Werkzeugleiste höher geworden ist), und das Objekt spränge
    // beim ersten Ziehen um diesen Unterschied.
    let verschiebenBei = null;
    let drehBei = null;
    const setzeVerschieben = (lage) => {
      verschiebenBei = lage;
      satz.verschieben.setLngLat(lage);
    };
    const setzeDreh = (lage) => {
      drehBei = lage;
      satz.dreh.setLngLat(lage);
    };
    // Alle Griffe an die aktuelle Form anlegen – außer dem, der gerade
    // gezogen wird (er folgt dem Finger).
    satz.nachziehen = (ausser) => {
      etikettNachziehen(obj); // (zuerst: die Lage bei Linien hängt von der Größe ab)
      satz.ecken.forEach((g, i) => g !== ausser && g.setLngLat(ring[i]));
      satz.zwischen.forEach((g, i) => g !== ausser && g.setLngLat(lageZwischen(i)));
      if (!bleibtStehen(satz.verschieben, ausser)) setzeVerschieben(lageVerschieben());
      if (satz.dreh && !bleibtStehen(satz.dreh, ausser)) setzeDreh(drehLage(ring));
      // (Zuletzt: Er weicht dem Griff zum Verschieben aus.)
      if (satz.breite && !bleibtStehen(satz.breite, ausser)) satz.setzeBreite();
    };
    griffSatz = satz;

    // ---- je Ecke ein Griff ----
    // Wer einen Griff anfasst (zieht oder antippt), ist mit dem Namensfeld
    // fertig: Ein eben getippter Name wird deshalb zuerst übernommen – als
    // eigener Schritt für „Rückgängig“ (siehe nameUebernehmen). Von selbst
    // verließe der Fokus das Feld nicht: Die Griffe nehmen ihn nicht an.
    for (let i = 0; i < ecken; i++) {
      const g = griff(ring[i]);
      let start = null; // die Form beim Anfassen (für das Rechteck)
      let losgelassen = -Infinity; // Zeitpunkt, zu dem das Ziehen endete
      g.on("dragstart", () => {
        nameUebernehmen();
        start = ring.map((p) => [...p]);
      });
      g.on("drag", () => {
        const p = g.getLngLat().toArray();
        if (rechteck) {
          uebernimm(zieheRechteckEcke(start, i, p));
        } else {
          ring[i] = p;
          if (!offen && i === 0) ring[ecken] = p; // Ring geschlossen halten
        }
        satz.nachziehen(g);
        zeichneObjekte();
      });
      g.on("dragend", () => {
        losgelassen = performance.now();
        gespeichertMass();
      });
      // Antippen (ohne zu ziehen) wählt die Ecke aus – für „Ecke löschen“.
      // Ein zweiter Tipp hebt die Wahl wieder auf. Ein „click“ direkt nach
      // dem Ziehen ist kein Tipp. Ebenso wenig der zweite Klick eines
      // Doppelklicks: Er hebt die Wahl des ersten nicht gleich wieder auf –
      // und hat der erste eben das Rechteck fertiggestellt, wählt er auch
      // keine Ecke aus. Ist der Finger beim Tippen nur ein wenig verrutscht
      // (die Ecke ging nicht mit), zählt der Tipp dagegen: Die Ecke bleibt,
      // wo sie war, und ist ausgewählt.
      g.getElement().addEventListener("click", (e) => {
        e.stopPropagation();
        if (performance.now() - losgelassen < 400) return;
        if (e.detail > 1 || istZweiterKlick(e)) return;
        // (Danach wirken Entf und Rücktaste auf die Ecke – nicht mehr auf
        // den Namen im Feld.)
        nameUebernehmen();
        eckeGewaehlt = eckeGewaehlt && eckeGewaehlt.nr === i ? null : { id: obj.id, nr: i };
        satz.ecken.forEach((andere, k) =>
          andere.getElement().classList.toggle("ist-gewaehlt", !!eckeGewaehlt && eckeGewaehlt.nr === k),
        );
        aktualisiere();
      });
      satz.ecken.push(g);
    }

    // ---- zwischen je zwei Ecken: eine neue Ecke herausziehen ----
    const zwischenAnzahl = offen ? ecken - 1 : ecken;
    for (let i = 0; i < zwischenAnzahl; i++) {
      const g = griff(lageZwischen(i), "ed-zwischen");
      g.on("dragstart", () => {
        nameUebernehmen();
        ring.splice(i + 1, 0, g.getLngLat().toArray());
      });
      g.on("drag", () => {
        ring[i + 1] = g.getLngLat().toArray();
        etikettNachziehen(obj);
        zeichneObjekte();
      });
      // Danach hat das Objekt eine Ecke mehr: Griffe neu anlegen.
      g.on("dragend", () => {
        speichere();
        griffeZeigen(obj);
        zeichneObjekte();
        aktualisiereMasse();
        aktualisiere();
      });
      satz.zwischen.push(g);
    }

    // ---- verschieben: bewegt alle Ecken gemeinsam ----
    const verschieben = etikettGriffFuer(obj, ring[0]);
    satz.verschieben = verschieben;
    setzeVerschieben(lageVerschieben()); // (erst jetzt kennt sie ihre Größe)
    let startRef, startRing;
    verschieben.on("dragstart", () => {
      nameUebernehmen();
      // Bezug: wo der Griff vor dem Ziehen stand (siehe verschiebenBei).
      // (Beim ersten „drag“ ist er schon ein paar Bildpunkte gewandert – um
      // die bliebe das Objekt sonst zurück.)
      startRef = verschiebenBei;
      startRing = ring.map((p) => [...p]); // Kopie der Ausgangslage
    });
    verschieben.on("drag", () => {
      const jetzt = verschieben.getLngLat().toArray();
      const dLng = jetzt[0] - startRef[0];
      const dLat = jetzt[1] - startRef[1];
      uebernimm(startRing.map((p) => [p[0] + dLng, p[1] + dLat]));
      satz.nachziehen(verschieben);
      zeichneObjekte();
    });
    verschieben.on("dragend", () => {
      verschiebenBei = verschieben.getLngLat().toArray(); // hier ist er stehen geblieben
      gespeichertMass();
    });

    // ---- die Breite (nur Hecken) ----
    if (istHecke(obj)) breitenGriffAnlegen(obj, satz);

    // ---- drehen (nur Flächen): um die Mitte, so weit wie der Griff um sie
    // herumgeführt wird ----
    if (offen) return;
    const dreh = griff(drehLage(ring), "ed-dreh");
    satz.dreh = dreh;
    drehBei = dreh.getLngLat().toArray();
    dreh.getElement().title = "Ziehen zum Drehen";
    let drehStart = null; // { ring, mitte, winkel } beim Anfassen
    dreh.on("dragstart", () => {
      nameUebernehmen();
      const mitte = ringMitte(ring);
      drehStart = {
        ring: ring.map((p) => [...p]),
        mitte,
        // Bezug: wo der Griff vor dem Ziehen stand (siehe drehBei) – so dreht
        // eine Vierteldrehung des Fingers genau 90°.
        winkel: richtung(mitte, drehBei),
      };
    });
    dreh.on("drag", () => {
      const winkel = richtung(drehStart.mitte, dreh.getLngLat().toArray()) - drehStart.winkel;
      uebernimm(drehe(drehStart.ring, drehStart.mitte, winkel));
      satz.nachziehen(dreh);
      zeichneObjekte();
      hint.textContent = "Gedreht um " + gradText(winkel);
    });
    dreh.on("dragend", () => {
      gespeichertMass();
      setzeDreh(drehLage(ring)); // wieder über das Objekt
    });
  }

  // Wird die Karte bewegt, gezoomt oder gedreht, bleiben die Griffe an ihren
  // Punkten. Was ein paar Bildpunkte NEBEN dem Objekt steht – der Dreh-Griff,
  // bei Linien der Verschiebe-Griff, die Etiketten des ausgewählten Objekts –,
  // wird danach neu ausgerichtet.
  // Beim freien Zeichnen einer Fläche hängt am Maßstab, ob ein Tipp auf den
  // ganzen größeren ersten Punkt die Fläche schließt (siehe
  // zeichneFortschritt): Deshalb wird dann auch die Zeichnung neu gezeichnet.
  map.on("moveend", () => {
    if (aktiv && modus === "frei" && punkte.length >= 3) zeichneFortschritt();
    // „Vorschlag 3“ steht über dem gezeigten Vorschlag – wie weit darüber,
    // hängt vom Maßstab ab (siehe obenUeber).
    if (aktiv && pruefung) zeichneVorschlaege();
    if (!aktiv || !griffSatz) return;
    griffSatz.nachziehen(null);
    aktualisiereMasse();
  });

  // Nach dem Zoomen, Drehen oder Kippen der Karte stehen die Etiketten näher
  // beieinander oder weiter auseinander: Ob ein Gebäude Platz für seinen Typ
  // hat, wird dann neu entschieden (siehe typNurMitPlatz). Das gilt auch,
  // wenn der Editor geschlossen ist – die Etiketten bleiben ja stehen. Und
  // es gilt beim Öffnen eines Gartens aus der Liste: Dort entstehen die
  // Etiketten, bevor die Karte auf das Grundstück springt.
  // Ebenso rücken dann die Etiketten der Hecken wieder neben ihr Band.
  map.on("zoomend", etikettenAusrichten);
  map.on("rotateend", etikettenAusrichten);
  map.on("pitchend", etikettenAusrichten);

  // Dasselbe, wenn die Werkzeugleiste ihre Größe ändert (ein anderer
  // Hinweis, ein Knopf mehr oder weniger – etwa nach dem Antippen einer Ecke)
  // oder die Flächenbilanz (am Handy auf- oder zugeklappt): Dreh-Griff und
  // Etiketten weichen beiden aus (siehe freierBereich) und rücken deshalb
  // zurecht. Nicht, solange ein Griff gezogen wird – der folgt dem Finger.
  // (Ein „ResizeObserver“ meldet sich, sobald sich die Größe eines Elements
  // ändert – noch bevor der Browser das neue Bild zeigt.)
  // Stehen die runden Knöpfe nach einem Tipp gerade fest (siehe
  // verlaufFesthalten), bleiben sie auch jetzt an ihrer Stelle.
  if (window.ResizeObserver) {
    const beobachter = new ResizeObserver(() => {
      verlaufNachrechnen();
      if (!aktiv || !griffSatz || ziehtGerade) return;
      griffSatz.nachziehen(null);
      aktualisiereMasse();
    });
    beobachter.observe(toolbar);
    if (bilanzElement) beobachter.observe(bilanzElement);
  }

  // -----------------------------------------------------------------------
  // Auswahl eines Objekts (zum Bearbeiten/Löschen)
  // -----------------------------------------------------------------------
  function selektiere(id) {
    // Läuft „Ändern“, und es wird etwas anderes gewählt (oder nichts mehr –
    // Esc, auch im Namensfeld): Das ist das Ende von „Ändern“, wie mit
    // „Fertig“. Danach zeigt die Prüf-Karte den nächsten Vorschlag.
    if (aenderung && id !== aenderung.objektId) {
      aenderungFertig();
      return;
    }
    nameUebernehmen();
    selektiertId = id || null;
    const obj = gewaehltesObjekt();
    if (obj) {
      modus = "bearbeiten";
      aktiverTyp = null;
      zeigeGewaehltenTyp();
      griffeZeigen(obj);
      fuelleEigenschaften(obj);
    } else {
      modus = "neutral";
      griffeWeg();
    }
    zeichneObjekte();
    // Erst die Leiste: Beim Bearbeiten kommt die Zeile „Typ / Name“ dazu, sie
    // wird höher. Danach rücken Dreh-Griff und (bei Linien) Etikett neben dem
    // Objekt zurecht und die Maße kommen dazu – beide weichen der Leiste aus
    // (siehe lageVerschieben, drehLage) und brauchen dafür ihre neue Höhe.
    aktualisiere();
    if (griffSatz) griffSatz.nachziehen(null);
    aktualisiereMasse();
  }

  // Das ausgewählte Objekt (oder null).
  function gewaehltesObjekt() {
    return objekte.find((o) => o.id === selektiertId) || null;
  }

  // -----------------------------------------------------------------------
  // Typ und Name des ausgewählten Objekts
  // -----------------------------------------------------------------------
  // Die Zeile „Typ / Name“ füllen. Zur Wahl stehen die Typen derselben Art:
  // Eine Fläche wird zu einer anderen Fläche (z. B. Haus -> Gartenhaus), eine
  // Linie zu einer anderen Linie, ein Baum zum Nachbarbaum (und umgekehrt –
  // etwa, wenn sich ein Baum als der des Nachbarn herausstellt). Den
  // Rest-Rasen gibt es nur als einen Typ – dort steht nur der Name zur Wahl.
  function fuelleEigenschaften(obj) {
    const passende = Object.entries(TYPEN).filter(([, t]) => t.art === obj.art);
    auswahlTyp.textContent = "";
    passende.forEach(([schluessel, t]) => auswahlTyp.append(new Option(t.name, schluessel)));
    // Ein unbekannter Typ (aus einer fremden Datei) bleibt wählbar, wie er ist.
    if (!istBekannterTyp(obj.typ)) auswahlTyp.append(new Option(obj.typ, obj.typ));
    auswahlTyp.value = obj.typ;
    auswahlTyp.hidden = passende.length < 2 || istRestRasen(obj);
    eingabeName.value = obj.name || "";
    // (Kurz, damit das Beispiel am Handy neben dem Typ ganz zu lesen ist.
    // Dass hier der Name hingehört, sagt das Feld Vorlese-Programmen über
    // sein „aria-label“.)
    eingabeName.placeholder = "z. B. " + (NAMENS_BEISPIEL[obj.art] || "Kräuterbeet");
  }

  // Einen anderen Typ gewählt: gilt sofort (und lässt sich zurücknehmen).
  auswahlTyp.addEventListener("change", () => {
    const obj = gewaehltesObjekt();
    if (!obj || obj.typ === auswahlTyp.value) return;
    obj.typ = auswahlTyp.value;
    // Eine Hecke hat einen Griff für ihre Breite, ein Zaun nicht.
    if (obj.art === "linie") griffeZeigen(obj);
    speichere(); // auch die Flächenbilanz zieht mit
    zeichneObjekte();
    aktualisiereMasse();
    aktualisiere();
  });

  // Der Name erscheint schon beim Tippen auf dem Etikett. Gespeichert (und für
  // „Rückgängig“ gemerkt) wird er, wenn die Eingabe fertig ist.
  eingabeName.addEventListener("input", () => {
    const obj = gewaehltesObjekt();
    if (!obj) return;
    const name = eingabeName.value.trim();
    if (name) obj.name = name;
    else delete obj.name;
    aktualisiereMasse();
  });
  eingabeName.addEventListener("change", () => {
    if (gewaehltesObjekt()) speichere();
    aktualisiere();
  });
  // Enter bestätigt den Namen: Er wird gespeichert (und für „Rückgängig“
  // gemerkt). Am Handy („Fertig“ auf der Bildschirmtastatur) verlässt Enter
  // außerdem das Feld – so geht die Tastatur zu. Am Rechner bleibt das Feld
  // aktiv: Wer danach noch einmal die Rücktaste drückt, will den Namen
  // verbessern – nicht das ganze Objekt löschen (die Rücktaste außerhalb des
  // Felds löscht das ausgewählte Objekt). Dasselbe gilt für ein Tablet mit
  // Tastatur: Dort verlässt Enter zwar das Feld (wie am Handy), Entf und
  // Rücktaste löschen danach aber nichts, bis wieder etwas angetippt wird.
  // Esc übernimmt den Namen und beendet die Bearbeitung – wie außerhalb des
  // Felds.
  eingabeName.addEventListener("keydown", (e) => {
    if (e.isComposing) return; // (Eingabehilfe für Schriftzeichen ist noch offen)
    if (e.key === "Escape") {
      e.preventDefault();
      if (modus === "bearbeiten") selektiere(null); // (übernimmt dabei den Namen)
      else eingabeName.blur();
      return;
    }
    if (e.key !== "Enter") return;
    e.preventDefault();
    if (mitFingerBedient()) {
      loeschTastenAus = true;
      eingabeName.blur(); // speichert über „change“
    } else {
      if (gewaehltesObjekt()) speichere();
      aktualisiere();
    }
  });

  // Wer die Seite verlässt (neu lädt, den Tab schließt, am Handy zu einer
  // anderen App wechselt), ohne das Namensfeld zu verlassen: Der Name steht
  // schon auf dem Etikett – also wird er jetzt auch gespeichert.
  window.addEventListener("pagehide", () => nameUebernehmen());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") nameUebernehmen();
  });

  // Steht im Namensfeld noch eine Eingabe, die nicht gespeichert ist? (Der
  // Name steht schon auf dem Etikett, gespeichert wird er erst, wenn das Feld
  // verlassen wird.) Dann jetzt übernehmen – bevor die Auswahl wechselt,
  // etwas zurückgenommen oder der Editor geschlossen wird. Am Handy verlässt
  // ein Tipp auf die Karte das Feld nicht immer von selbst.
  function nameUebernehmen() {
    if (document.activeElement === eingabeName) eingabeName.blur();
    if (aktiv && planAlsText() !== letzterStand) speichere();
  }

  // -----------------------------------------------------------------------
  // Einen Objekt-Typ wählen (oder durch erneutes Tippen abwählen)
  // -----------------------------------------------------------------------
  function waehleTyp(schluessel) {
    nameUebernehmen();
    griffeWeg();
    selektiertId = null;
    punkte = [];
    zeichneFortschritt();
    zeichneObjekte();
    // Zeigt der Zauberstab eine Vorschau, verfällt sie: Sie gehört zum
    // bisherigen Typ (der Typ wird vor dem Tipp gewählt).
    if (zauber) zauberNeuAnsetzen();

    aktiverTyp = aktiverTyp === schluessel ? null : schluessel;
    zeigeGewaehltenTyp();
    zentriereAktivenChip();

    if (!aktiverTyp) {
      modus = "neutral";
    } else if (TYPEN[aktiverTyp].art === "kreis") {
      modus = "baum";
    } else if (TYPEN[aktiverTyp].art === "linie") {
      modus = "linie";
    } else {
      // Gibt es den Zauberstab für diesen Garten nicht (zu groß), wird frei
      // gezeichnet.
      if (formModus === "zauberstab" && zauberGrund) formModus = "frei";
      modus = formModus; // "frei", "rechteck" oder "zauberstab"
    }
    aktualisiere();
  }

  // Hat ein Objekt mehr Ecken, als es mindestens braucht? Eine Fläche braucht
  // drei Ecken, eine Linie zwei Punkte.
  const eckenUebrig = (obj) =>
    obj.art === "linie" ? obj.coords.length > 2 : obj.coords.length - 1 > 3;

  // Ist eine Ecke angetippt, und lässt sie sich löschen?
  function eckeLoeschbar() {
    const obj = gewaehltesObjekt();
    if (!obj || !obj.coords || !eckeGewaehlt || eckeGewaehlt.id !== obj.id) return false;
    return eckeGewaehlt.nr !== null && eckenUebrig(obj);
  }

  // Wurde gerade eine Ecke gelöscht (und noch keine neue angetippt)?
  const eckeEbenGeloescht = () =>
    modus === "bearbeiten" && !!eckeGewaehlt && eckeGewaehlt.nr === null;

  // Ist der Editor in Ruhe für „Plan ansehen“ (Fahrplan-Schritt 3)? Ohne
  // Werkzeug, nicht während der Prüfung der Vorschläge (auch nicht während
  // „Ändern“) und nicht, solange eine Suche läuft – sie brächte sonst
  // hinter dem Blatt die Prüf-Karte. Und nur, wenn der Plan nicht leer ist:
  // So steht der Knopf nie zugleich mit „Automatisch erfassen“ da. (Ohne
  // optionen.beimPlanAnsehen gibt es ihn gar nicht.) Dieselbe Bedingung gilt
  // für den Knopf (siehe aktualisiere) und, wenn das Blatt nach dem Laden
  // aufgehen soll, für planFuerBlatt (ganz unten).
  const planInRuhe = () =>
    modus === "neutral" &&
    objekte.length > 0 &&
    !pruefung &&
    !aenderung &&
    !suche &&
    !!optionen.beimPlanAnsehen;

  // -----------------------------------------------------------------------
  // Knöpfe und Hinweistext an den Modus anpassen
  // -----------------------------------------------------------------------
  function aktualisiere() {
    // Der Zauberstab beginnt oder endet mit dem Modus (siehe „Der
    // Zauberstab“) – hier, weil jeder Wechsel des Werkzeugs hier endet.
    zauberstabNachModus();
    const istFlaeche = aktiverTyp && TYPEN[aktiverTyp].art === "flaeche";

    // Punkte setzen: freie Fläche (ab 3 Ecken fertig) oder Linie (ab 2 Punkten).
    const setztPunkte = modus === "frei" || modus === "linie";
    const genugPunkte = punkte.length >= (modus === "linie" ? 2 : 3);
    // Beim Setzen von Bäumen: Ist schon einer gesetzt, ist er ausgewählt.
    const baumGesetzt = modus === "baum" && !!selektiertId;

    btnUndo.hidden = !(setztPunkte && punkte.length > 0);
    btnFinish.hidden = !(setztPunkte && genugPunkte);
    btnFinish.textContent = modus === "linie" ? "Linie fertig" : "Fläche fertig";
    // Der Zauberstab: Solange er nichts übernommen hat oder eine Vorschau
    // zeigt, beendet ihn das rote „Abbrechen“ – danach „Fertig“ (wie beim
    // Setzen von Bäumen). Mit Vorschau dazu „Kleiner“, „Größer“ und
    // „Übernehmen“.
    const zauberVorschau = modus === "zauberstab" && zauberVorschauOffen();
    const zauberFertig = modus === "zauberstab" && !zauberVorschau && zauber.uebernommen > 0;
    btnCancel.hidden = !(modus === "frei" || modus === "rechteck" || modus === "linie" || (modus === "baum" && !baumGesetzt) || (modus === "zauberstab" && !zauberFertig));
    btnConfirm.hidden = !(modus === "bearbeiten" || baumGesetzt || zauberFertig);
    zauberStufen.hidden = !zauberVorschau;
    btnUebernehmen.hidden = !zauberVorschau;
    if (zauberVorschau) {
      btnKleiner.disabled = !(zauber.stufe > 0);
      btnGroesser.disabled = !(zauber.stufe < zauber.erg.stufen.length - 1);
      btnUebernehmen.disabled = !zauberFormBrauchbar(zauber.form);
    }
    btnDelete.hidden = !(modus === "bearbeiten" || baumGesetzt);
    // „Ecke löschen“: zu sehen, solange eine Ecke angetippt ist, die sich
    // löschen lässt – und gleich nachdem eine gelöscht wurde, dann aber
    // ausgegraut (bis die nächste Ecke angetippt ist). So rückt nach dem
    // Löschen nicht „Löschen“ an seine Stelle, und ein zweiter Klick löscht
    // nicht versehentlich die ganze Fläche.
    btnEckeWeg.hidden = !(modus === "bearbeiten" && (eckeLoeschbar() || eckeEbenGeloescht()));
    btnEckeWeg.disabled = !eckeLoeschbar();
    eigenschaften.hidden = modus !== "bearbeiten";
    // „Restfläche als Rasen“ nur bei Rasen – nur, solange der Garten noch
    // keinen Rest-Rasen hat (es gibt höchstens einen), und nur, bevor die
    // erste Ecke gesetzt ist: Ein Tipp darauf verwürfe die gesetzten Ecken.
    // (So ist die Leiste beim Zeichnen auch nicht höher, als platzFuerLeiste
    // misst.)
    // (Beim Zauberstab nicht: Er umfährt eine Fläche im Luftbild – die
    // Restfläche ist ein Werkzeug für sich.)
    btnRest.hidden = !(aktiverTyp === "rasen" && modus !== "zauberstab" && punkte.length === 0 && !objekte.some(istRestRasen));
    // Die automatische Bestandsaufnahme, ohne Werkzeug: im leeren Plan
    // „Automatisch erfassen“, sonst an derselben Stelle „Automatisch
    // ergänzen“. Solange eine Suche läuft, sind beide gesperrt.
    btnAuto.hidden = !(modus === "neutral" && objekte.length === 0);
    btnErgaenzen.hidden = !(modus === "neutral" && objekte.length > 0);
    btnAuto.disabled = !!suche;
    btnErgaenzen.disabled = !!suche;
    formBox.hidden = !istFlaeche;

    // Während der Prüfung der Vorschläge steht die Prüf-Karte an Stelle der
    // übrigen Leiste (Typen, Hinweis, „Schließen“ – siehe pruefungZeigen).
    // Während „Ändern“ fehlen die Typen und „Schließen“ ebenso: Jetzt wird
    // nur das eine Objekt angepasst (siehe antworteAendern).
    const imPruefen = modus === "pruefen";
    const nurPruefung = imPruefen || !!aenderung;
    const typenWarenWeg = chipBox.hidden;
    chipBox.hidden = nurPruefung;
    btnClose.hidden = nurPruefung;
    hint.hidden = imPruefen;
    aktionenBox.hidden = imPruefen;
    if (!imPruefen) vorschlagKarte.verberge();
    // „Vorschläge prüfen (n)“, solange welche offen sind – ohne Werkzeug.
    // (n: die offenen beider Teile – Bäume und Hecken wie Rasen und Wege.)
    btnPruefen.hidden = !(modus === "neutral" && offeneZahl() > 0);
    btnPruefen.textContent = KNOEPFE.pruefen(offeneZahl());
    // „Plan ansehen“ (Fahrplan-Schritt 3) nur in Ruhe (siehe planInRuhe).
    btnPlan.hidden = !planInRuhe();

    zeigeGewaehlt(btnFormFrei, formModus === "frei");
    zeigeGewaehlt(btnFormRechteck, formModus === "rechteck");
    zeigeGewaehlt(btnFormZauber, formModus === "zauberstab");
    // Den Zauberstab gibt es nur, wenn das Grundstück nicht zu groß ist (sonst
    // ausgegraut – ein Tipp sagt, warum) und einen Umriss hat (sonst fehlt er).
    btnFormZauber.hidden = zauberGrund === "kein-grundstueck";
    btnFormZauber.setAttribute("aria-disabled", zauberGrund === "zu-gross" ? "true" : "false");
    btnFormZauber.title = zauberGrund === "zu-gross" ? FV.LEISTE.zZuGross : "";

    // „Rückgängig“ und „Wiederholen“ sind immer zu sehen, aber nur bedienbar,
    // wenn es etwas zurückzunehmen bzw. zu wiederholen gibt. Mitten im
    // Zeichnen nimmt „Rückgängig“ den letzten Punkt zurück.
    // Ebenso nimmt es die Vorschau des Zauberstabs zurück.
    btnZurueck.disabled = !(zeichnetGerade() || zauberVorschauOderTipp() || verlauf.kannZurueck());
    btnVor.disabled = zeichnetGerade() || zauberVorschauOderTipp() || !verlauf.kannVor();

    // Wichtig: Welche Knöpfe und Hinweise hier zusammen zu sehen sind, misst
    // auch platzFuerLeiste – wer hier etwas ändert, gleicht es dort an.
    let ansagen = ""; // was davon Vorlese-Programme hören sollen (siehe sageAn)
    if (modus === "neutral") {
      // Läuft eine Suche, sagt die Leiste, wie weit sie ist („Erfasse
      // amtliche Gebäude …“, „Suche Rasen und Wege im Luftbild …“). Sonst:
      // Sind Vorschläge offen, sagt die Leiste das – sie zählen ja erst,
      // wenn sie bestätigt sind (auch nach „Später“ und beim nächsten
      // Öffnen; siehe offenText).
      if (suche) {
        hint.textContent = suche.text;
        ansagen = suche.text;
      } else hint.textContent = offenText() || HINWEIS_NEUTRAL;
    } else if (modus === "frei") {
      hint.textContent =
        punkte.length === 0
          ? hinweisEcken(aktiverTyp)
          : hinweisPunkte(punkte.length, "Fläche fertig");
    } else if (modus === "rechteck") {
      hint.textContent =
        punkte.length === 0
          ? `„${TYPEN[aktiverTyp].name}“: erste Ecke antippen.`
          : "Gegenüberliegende Ecke antippen.";
    } else if (modus === "zauberstab") {
      hint.textContent = zauberHinweis();
      // (Rechnet er gerade an einem Tipp, steht so lange „Tippe in die Fläche
      // …“ da – angesagt wird erst, was dabei herauskommt.)
      const rechnet = zauberVorschauOderTipp() && !zauberVorschau && !!zauberDaten;
      ansagen = rechnet ? ansageText : hint.textContent;
    } else if (modus === "linie") {
      hint.textContent =
        punkte.length === 0
          ? `„${TYPEN[aktiverTyp].name}“: Punkte der Linie nacheinander antippen.`
          : hinweisPunkte(punkte.length, "Linie fertig");
    } else if (modus === "baum") {
      hint.textContent = baumGesetzt
        ? HINWEIS_BAEUME_WEITER
        : "Tippe auf die Karte, um einen Baum zu setzen.";
    } else if (modus === "bearbeiten") {
      const gewaehlt = gewaehltesObjekt();
      if (gewaehlt && istRestRasen(gewaehlt)) {
        hint.textContent = HINWEIS_REST_RASEN;
      } else if (eckeEbenGeloescht() && gewaehlt && gewaehlt.coords) {
        hint.textContent =
          HINWEIS_ECKE_GELOESCHT +
          (eckenUebrig(gewaehlt)
            ? HINWEIS_WEITERE_ECKE
            : gewaehlt.art === "linie"
              ? "Eine Linie braucht mindestens zwei Punkte."
              : "Eine Fläche braucht mindestens drei Ecken.");
      } else if (eckeGewaehlt) {
        hint.textContent = eckeLoeschbar()
          ? "Ecke ausgewählt – „Ecke löschen“ entfernt sie."
          : gewaehlt && gewaehlt.art === "linie"
            ? "Eine Linie braucht mindestens zwei Punkte."
            : "Eine Fläche braucht mindestens drei Ecken.";
      } else if (gewaehlt && gewaehlt.coords) {
        // Fläche oder Linie: auch neue Ecken (und bei Flächen das Drehen)
        // erwähnen – bei einer Hecke zuerst, wie breit sie ist.
        if (istHecke(gewaehlt)) hint.textContent = hinweisHecke(gewaehlt);
        else hint.textContent = gewaehlt.art === "linie" ? HINWEIS_GRIFFE_LINIE : HINWEIS_GRIFFE_FLAECHE;
      } else {
        hint.textContent = HINWEIS_GRIFFE;
      }
    }

    // Eine einmalige Meldung (siehe „einmalHinweis“) geht vor – bis zur
    // nächsten Aktion. Angesagt wird sie jedes Mal, auch wenn derselbe Satz
    // schon dasteht (siehe sageAn).
    const einmalig = !!einmalHinweis;
    if (einmalig) {
      hint.textContent = einmalHinweis;
      ansagen = einmalHinweis;
      einmalHinweis = null;
    }
    // (Während der Prüfung ist der Hinweis nicht zu sehen – die Prüf-Karte
    // sagt ihre Statuszeile selbst an.)
    if (imPruefen) sageAn("");
    else sageAn(ansagen, einmalig);

    // Beim Zeichnen zoomt ein Doppeltipp die Karte nicht (siehe dort).
    doppeltippZoomAnpassen();

    // Sind die Typen eben wieder erschienen, stimmen ihre Rand-Pfeile erst
    // jetzt (vorher ließ sich die Reihe nicht ausmessen).
    if (typenWarenWeg && !chipBox.hidden) aktualisiereChipRand();
  }

  // -----------------------------------------------------------------------
  // Ein neues Objekt anlegen und gleich zum Bearbeiten auswählen.
  // -----------------------------------------------------------------------
  function neuesObjekt(obj) {
    objekte.push(obj);
    speichere();
    punkte = [];
    zeichneFortschritt();
    selektiere(obj.id); // direkt anpassbar
  }

  // Eine neue Linie (Zaun, Hecke) aus den gesetzten Punkten. Eine Hecke wird
  // so breit wie die, deren Breite zuletzt eingestellt wurde (siehe
  // heckeBreite).
  function neueLinie() {
    const linie = { id: neueId(), typ: aktiverTyp, art: "linie", coords: [...punkte] };
    if (istHecke(linie) && heckeBreite) linie.breite = heckeBreite;
    return linie;
  }

  // Ein neuer Rest-Rasen mit dieser Form (zusammengesetzte Fläche). Die
  // Kennzeichnung „rest“ sorgt dafür, dass er sich nach jeder Änderung selbst
  // anpasst (siehe fuehreNach).
  function neuerRestRasen(form) {
    return { id: neueId(), typ: "rasen", art: "flaeche", rest: true, multi: form };
  }

  // -----------------------------------------------------------------------
  // Die Prüfung der Vorschläge
  // -----------------------------------------------------------------------
  // „Vorschläge prüfen (n)“ öffnet die Prüf-Karte an Stelle der Leiste. Auf
  // der Karte stehen die offenen Vorschläge der Ladung gestrichelt und
  // nummeriert – erst Runde 1 (die sicheren), dann Runde 2 –, der gezeigte
  // kräftiger und mit „Vorschlag 3“ darüber. Ein Tipp auf einen von ihnen
  // zeigt ihn in der Prüf-Karte. Die Antworten:
  //   Stimmt         Der Vorschlag wird ein Objekt des Plans (mit seiner
  //                  Herkunft) – weiter zum nächsten.
  //   Ändern         Das Objekt kommt in den Plan und ist mit seinen Griffen
  //                  zum Anpassen ausgewählt. „Fertig“ (auch Esc oder ein
  //                  Tipp daneben) übernimmt es so – „Löschen“ verwirft es.
  //   Gibt es nicht  Die Antwort wird gemerkt; er kommt nicht wieder.
  //   Alle n übernehmen (Runde 1): alle offenen der Runde 1 auf einmal.
  //   Überspringen   der nächste derselben Ladung, ohne Antwort.
  //   Später         Die Prüf-Karte geht zu, die Vorschläge bleiben offen –
  //                  die Leiste sagt es, auch beim nächsten Öffnen.
  // Jede Antwort ist EIN Schritt für „Rückgängig“ – auch „Ändern“ (mit allem
  // Ziehen dabei) und „Alle n übernehmen“. Während der Prüfung zeigt die
  // Karte das Sommerbild, wenn das aktuelle Luftbild ohne Laub ist (siehe
  // luftbildzeile.js).
  // Es gibt zwei Teile (siehe TEILE): Teil A – Bäume, Hecken, Gartenhäuser,
  // Gebäude – und Teil B – Rasen, Terrassen, Wege, Stellplätze und Pools
  // aus dem Luftbild (Fahrplan-Schritt 4). Geprüft wird erst Teil A, dann
  // Teil B (auch wenn Teil A leer ist; nach „Später“ beim nächsten Mal
  // wieder A vor B). In Teil B gibt es „Alle n übernehmen“ nur für sichere
  // Rasenflächen (F1); Terrassen, Wege, Stellplätze und Pools sind immer
  // einzeln zu prüfen (F2), jedes Rasen-Stück ist ein eigener Vorschlag
  // (F6); die Karte zeigt dabei das aktuelle Luftbild (F4).

  // Was von außen kommt, während ein Griff gezogen wird – die Antwort des
  // Katasters auf „Automatisch erfassen“, die Ergebnisse einer Suche –,
  // wartet, bis das Ziehen vorbei ist. Sonst nähme es die halb gezogene Form
  // als Stand mit, und „Rückgängig“ setzte das Objekt danach auf diese
  // Zwischenlage statt dorthin zurück, wo es vor dem Ziehen stand. (Gleich
  // nach dem Loslassen kommt es an die Reihe – siehe griff.) Ebenso wartet
  // es, solange „Ändern“ läuft: Am Ende von „Ändern“ wird alles seither EIN
  // Schritt für „Rückgängig“ (siehe aenderungAbschliessen) – was von außen
  // kam, steckte sonst mit darin, und „Rückgängig“ nähme es zusammen mit der
  // Änderung zurück. (Wenn „Ändern“ endet, gehen mit den Griffen auch die
  // wartenden Aufgaben weiter – siehe griffeWeg.) Und ebenso, solange der
  // Zauberstab eine Vorschau zeigt: Sie ist mit dem Plan von jetzt gerechnet
  // (seine Gebäude, was darüber liegt), und „Übernehmen“ legt genau sie in
  // den Plan – ein eigener Schritt für „Rückgängig“. Verfällt sie oder ist
  // sie übernommen, geht es weiter (siehe zauberVorschauWeg).
  // „Ändern“ und eine Vorschau können lange stehen bleiben. Was wartet, steht
  // darum derweil schon im gespeicherten Garten (siehe sichereWartendes) –
  // lädt die Seite neu, ist es nicht verloren. Mitten in einem Zug an einem
  // Griff nicht: Damit stünde auch die halb gezogene Form im Garten – und mit
  // dem Loslassen wird ohnehin gespeichert.
  const mussWarten = () => ziehtGerade || !!aenderung || zauberVorschauOffen();
  function wennFrei(aufgabe) {
    if (!mussWarten()) {
      aufgabe();
      return;
    }
    wartetAufFrei.push(aufgabe);
    if (!ziehtGerade) sichereWartendes();
  }
  function wartendeErledigen() {
    if (mussWarten() || !wartetAufFrei.length) return;
    const aufgaben = wartetAufFrei;
    wartetAufFrei = [];
    aufgaben.forEach((aufgabe) => aufgabe());
  }

  // Die Statuszeile der Prüf-Karte für einen Teil (siehe statusZeile in
  // pruefung.js) – mit der Zahl aller Vorschläge der letzten Suche: So
  // bleibt „von 9“ während der Prüfung gleich, auch wenn der letzte schon
  // beantwortet ist. Rückgabe { text, schmal }: in Teil B dazu die kurze
  // Form für das kleinste Handy („Übernommen · 2 von 3“ – die Prüf-Karte
  // nimmt sie, wenn die normale dort nicht in eine Zeile passt, siehe
  // vorschlagkarte.js); in Teil A null.
  function statusMitGesamt(teil, art, angaben) {
    const z = vorschlaegeVon(teil);
    const mit = { ...angaben, gesamt: z && z.gesamt };
    const P = TEILE[teil].P;
    return { text: P.statusZeile(art, mit), schmal: teil === "B" ? P.statusZeile(art, mit, { schmal: true }) : null };
  }

  // Der Vorschlag, den die Prüf-Karte gerade zeigt (oder null).
  function gezeigterVorschlag() {
    if (!pruefung) return null;
    return offenVon(pruefung.teil).find((v) => v.id === pruefung.gezeigt) || null;
  }

  // Die offenen Vorschläge der Ladung auf die Karte zeichnen (nur während
  // der Prüfung; sonst ist die Ebene leer). Jeder trägt seine Nummer in
  // einem kleinen Schild an seiner Stelle; der gezeigte statt dessen
  // „Vorschlag 3“ über sich – oder unter sich, wenn darüber kein Platz ist
  // (siehe schildLage). Ein Tipp auf ein Schild zeigt den Vorschlag in der
  // Prüf-Karte.
  function vorschlagMarkerWeg() {
    vorschlagMarker.forEach((m) => m.remove());
    vorschlagMarker = [];
  }
  function zeichneVorschlaege() {
    ebenenSicherstellen();
    vorschlagMarkerWeg();
    // (Nur die Vorschläge des Teils, der gerade geprüft wird.)
    const teil = pruefung ? pruefung.teil : null;
    const dran = teil ? TEILE[teil].P.aufDerKarte(offenVon(teil)) : [];
    const istGezeigt = (v) => !aenderung && !!pruefung && v.id === pruefung.gezeigt;
    map.getSource(SRC_VOR).setData({
      type: "FeatureCollection",
      features: dran.map((v) => {
        const f = alsFeature({ ...v.objekt, id: v.id });
        f.properties.gezeigt = istGezeigt(v);
        return f;
      }),
    });
    dran.forEach((v) => {
      const gezeigt = istGezeigt(v);
      const el = document.createElement("div");
      el.className = "vorschlag-nr" + (gezeigt ? " ist-gezeigt" : "");
      el.textContent = gezeigt ? etikett(v) : String(v.rang);
      el.dataset.vorschlag = v.id;
      // (Dasselbe steht in der Prüf-Karte – für Vorlese-Programme genügt sie.)
      el.setAttribute("aria-hidden", "true");
      // Ein Tipp auf das Schild zeigt den Vorschlag (die Karte selbst
      // bekommt den Tipp nicht); ein Doppeltipp zoomt nicht (siehe
      // vorschlagTippMerken).
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        vorschlagTippMerken(e);
        vorschlagAngetippt(v.id);
      });
      el.addEventListener("dblclick", (e) => {
        e.preventDefault();
        e.stopPropagation();
      });
      // Das Schild sitzt mit seiner Mitte an seiner Stelle (in Teil B im
      // Innern der Fläche – auch bei einem L-förmigen Weg, siehe ortVon in
      // flaechenvorschlaege.js).
      const marker = new maplibregl.Marker({ element: el }).setLngLat(TEILE[teil].T.ortVon(v.objekt)).addTo(map);
      // „Vorschlag 3“ rückt über (oder unter) den gezeigten Vorschlag. Wohin
      // genau, hängt von seiner Breite ab – jetzt, da es auf der Karte liegt,
      // lässt sie sich messen.
      if (gezeigt) marker.setLngLat(schildLage(v.objekt, el.getBoundingClientRect().width));
      vorschlagMarker.push(marker);
    });
  }

  // Der Rahmen { l, o, r, u } um einen Vorschlag, so wie er gerade auf dem
  // Bildschirm steht (Bildpunkte der Karte): beim Baum um seine Krone, bei
  // einer Hecke um ihr Band, sonst um seine Ecken bzw. Punkte.
  function vorschlagRahmen(o) {
    if (o.art === "kreis") {
      const c = map.project(o.center);
      const p = map.project(radiusPunkt(o.center, o.radius));
      const r = Math.hypot(p.x - c.x, p.y - c.y);
      return { l: c.x - r, r: c.x + r, o: c.y - r, u: c.y + r };
    }
    const r = bildRahmen(o.coords);
    const band = bandRand(o, linienMitte(o.coords), 0, 1);
    return { l: r.l - band, r: r.r + band, o: r.o - band, u: r.u + band };
  }

  // Ein Tipp auf einen Vorschlag während der Prüfung (sein Schild oder seine
  // Fläche): Ein Doppeltipp darauf zoomt die Karte nicht. Der erste Tipp
  // zeigt ihn schon – und sein Schild rückt dabei als „Vorschlag 3“ über ihn,
  // der zweite Tipp träfe also die Karte (Fund der Prüfung von Schritt 2).
  // Wie nach dem Setzen einer Ecke ist der Doppeltipp-Zoom darum kurz aus
  // (siehe doppeltippZoomAnpassen).
  function vorschlagTippMerken(ereignis) {
    letzterVorschlagTipp = tippZeit(ereignis);
    doppeltippZoomAnpassen();
  }

  // Wo „Vorschlag 3“ steht: mittig über dem gezeigten Vorschlag. Ist dort
  // kein Platz (oben aus dem Bild, unter der Flächenbilanz), darunter aber
  // schon, steht es mittig darunter – wie der Dreh-Griff (siehe drehLage).
  // Ragte es dabei seitlich aus dem Bild (ein schmaler Vorschlag am Rand,
  // etwa eine Hecke an der Ostgrenze oder ein Nachbarbaum in der Ecke), rückt
  // es waagerecht so weit herein, dass es ganz zu sehen ist – wie die Pille.
  // „breite“: wie breit das Schild ist (Bildpunkte). Rückgabe: die Mitte des
  // Schilds als [lng, lat].
  function schildLage(o, breite) {
    const r = vorschlagRahmen(o);
    const bild = map.getContainer().getBoundingClientRect();
    const mitte = (r.l + r.r) / 2;
    const links = FREI_RAND_PX + breite / 2;
    const rechts = bild.width - FREI_RAND_PX - breite / 2;
    const x = links <= rechts ? Math.min(Math.max(mitte, links), rechts) : bild.width / 2;
    const h = SCHILD_HOEHE_PX;
    const oben = r.o - SCHILD_ABSTAND_PX - h / 2;
    const unten = r.u + SCHILD_ABSTAND_PX + h / 2;
    const bereich = freierBereich();
    const darunter = !liegtFrei(bereich, x, oben, breite, h) && liegtFrei(bereich, x, unten, breite, h);
    return map.unproject([x, darunter ? unten : oben]).toArray();
  }

  // Welcher Vorschlag liegt unter einem Tipp auf die Karte? Ein Schild mit
  // seiner Nummer, seine Fläche oder Krone, eine Hecke auch knapp daneben
  // (wie bei Linien des Plans, siehe LINIEN_TREFFER_PX). Liegen mehrere
  // übereinander, gilt der kleinste. Rückgabe: seine Kennung oder null.
  function vorschlagUnter(e) {
    if (!pruefung || !map.getLayer(LAYER_VOR_FILL)) return null;
    const offen = offenVon(pruefung.teil);
    const r = LINIEN_TREFFER_PX;
    const treffer = [
      ...map.queryRenderedFeatures(
        [
          [e.point.x - r, e.point.y - r],
          [e.point.x + r, e.point.y + r],
        ],
        { layers: [LAYER_VOR_LINIE] },
      ),
      ...map.queryRenderedFeatures(e.point, { layers: [LAYER_VOR_FILL] }),
    ];
    let beste = null;
    let besteFlaeche = Infinity;
    treffer.forEach((t) => {
      const v = offen.find((x) => x.id === t.properties.id);
      if (!v) return;
      const flaeche = objektFlaeche(v.objekt);
      if (flaeche < besteFlaeche) {
        besteFlaeche = flaeche;
        beste = v.id;
      }
    });
    return beste;
  }

  // Die freien Rechtecke des Kartenbilds { l, o, r, u } (Bildpunkte der
  // Karte): über der Werkzeugleiste und ihren runden Knöpfen – und unter der
  // Flächenbilanz oder rechts neben ihr (sie steht oben links; am Handy
  // hochkant ist sie so breit wie das Bild, dann bleibt nur darunter).
  // Ringsum bleibt ein schmaler Rand (FREI_RAND_PX).
  function freieRechtecke() {
    const karte = map.getContainer().getBoundingClientRect();
    const rand = FREI_RAND_PX;
    const sichtbar = (el) => !!el && !el.hidden && el.getClientRects().length > 0;
    let unten = karte.height - rand;
    [toolbar, verlaufBox].forEach((el) => {
      if (sichtbar(el)) unten = Math.min(unten, el.getBoundingClientRect().top - karte.top - rand);
    });
    const ganz = { l: rand, o: rand, r: karte.width - rand, u: unten };
    let rechtecke = [ganz];
    if (sichtbar(bilanzElement)) {
      const b = bilanzElement.getBoundingClientRect();
      rechtecke = [
        { ...ganz, o: b.bottom - karte.top + rand }, // darunter
        { ...ganz, l: b.right - karte.left + rand }, // rechts daneben
      ];
    }
    return rechtecke.filter((f) => f.r > f.l && f.u > f.o);
  }

  // Steht der gezeigte Vorschlag nicht ganz frei im Bild – zum Teil
  // außerhalb, unter der Leiste, den runden Knöpfen oder der Flächenbilanz
  // (etwa ein Nachbarbaum jenseits der Grenze) –, rückt die Karte ihn sanft
  // ins freie Bild, samt Platz für sein Schild darüber oder darunter. Sie
  // rückt nur so weit wie nötig: So bleibt vom Grundstück möglichst viel, wo
  // es war – auch die Schilder der übrigen Vorschläge, die man antippen
  // möchte. (Rückte sie ihn in die Mitte, verschwände ein Stück des
  // Grundstücks oft unter der Leiste.) Passt er gar nicht ins freie Bild –
  // eine riesige Krone am kleinsten Handy –, zoomt sie hinaus, bis er ganz zu
  // sehen ist.
  function zeigeImFreien(v) {
    if (!v) return;
    const r = vorschlagRahmen(v.objekt);
    const schild = SCHILD_HOEHE_PX + SCHILD_ABSTAND_PX;
    // Auch die Breite des Schilds zählt: Bei einer schmalen Krone oder einer
    // Hecke, die von Nord nach Süd läuft, ist es breiter als der Vorschlag
    // selbst – am Bildrand ragte es sonst hinaus (Fund der Prüfung von
    // Schritt 2).
    const gezeigtesSchild = vorschlagMarker.map((m) => m.getElement()).find((e) => e.classList.contains("ist-gezeigt"));
    const halb = gezeigtesSchild ? gezeigtesSchild.getBoundingClientRect().width / 2 : 0;
    const mitte = (r.l + r.r) / 2;
    const breit = { l: Math.min(r.l, mitte - halb), r: Math.max(r.r, mitte + halb) };
    const mitSchild = [
      { ...r, ...breit, o: r.o - schild }, // das Schild darüber
      { ...r, ...breit, u: r.u + schild }, // … oder darunter
    ];
    const flaechen = freieRechtecke();
    // Der kürzeste Weg [dx, dy], der ihn in eines der freien Rechtecke
    // bringt (0, 0: er steht schon frei) – oder null, wenn er in keines
    // passt. (map.panBy rückt die Mitte der Karte um dx, dy – der Vorschlag
    // wandert also um -dx, -dy.)
    let weg = null;
    flaechen.forEach((f) => {
      mitSchild.forEach((s) => {
        if (s.r - s.l > f.r - f.l || s.u - s.o > f.u - f.o) return; // zu groß
        const dx = s.l < f.l ? s.l - f.l : s.r > f.r ? s.r - f.r : 0;
        const dy = s.o < f.o ? s.o - f.o : s.u > f.u ? s.u - f.u : 0;
        if (!weg || Math.hypot(dx, dy) < Math.hypot(weg[0], weg[1])) weg = [dx, dy];
      });
    });
    if (weg) {
      if (weg[0] || weg[1]) {
        karteGerueckt = true;
        map.panBy(weg, { duration: 300 });
        map.once("moveend", schildNachfuehren);
      }
      return;
    }
    // Zu groß fürs freie Bild: Er kommt ganz hinein – in das größte freie
    // Rechteck, die Karte zoomt dafür hinaus.
    if (!flaechen.length) return;
    const f = flaechen.reduce((a, b) => ((b.r - b.l) * (b.u - b.o) > (a.r - a.l) * (a.u - a.o) ? b : a));
    const karte = map.getContainer().getBoundingClientRect();
    const rahmen = new maplibregl.LngLatBounds();
    [[r.l, r.o], [r.r, r.o], [r.r, r.u], [r.l, r.u]].forEach((p) => rahmen.extend(map.unproject(p)));
    karteGerueckt = true;
    map.fitBounds(rahmen, {
      padding: { left: f.l, top: f.o + schild, right: karte.width - f.r, bottom: karte.height - f.u },
      bearing: map.getBearing(),
      duration: 300,
    });
    map.once("moveend", schildNachfuehren);
  }

  // Ist die Karte gerückt (siehe zeigeImFreien), steht das Schild des
  // gezeigten Vorschlags vielleicht nicht mehr richtig: Es war für die Lage
  // davor gesetzt – über oder unter dem Vorschlag, waagerecht ins Bild
  // gerückt. Jetzt wird es für die neue Lage neu gesetzt (siehe schildLage).
  function schildNachfuehren() {
    const v = gezeigterVorschlag();
    if (!aktiv || !v || aenderung) return;
    const m = vorschlagMarker.find((mk) => mk.getElement().classList.contains("ist-gezeigt"));
    if (m) m.setLngLat(schildLage(v.objekt, m.getElement().getBoundingClientRect().width));
  }

  // Wird das Handy gedreht (oder das Fenster größer oder kleiner), passt
  // main.js das Grundstück neu ein – und höbe damit auf, dass die Karte den
  // gezeigten Vorschlag hereingerückt hat (ein Nachbarbaum jenseits der
  // Grenze stünde wieder aus dem Bild). Darum rückt sie ihn danach noch
  // einmal herein (Fund der Prüfung von Schritt 2). „requestAnimationFrame“:
  // erst, wenn main.js eingepasst hat.
  map.on("resize", () => {
    if (aktiv && pruefung && !aenderung) requestAnimationFrame(() => zeigeImFreien(gezeigterVorschlag()));
  });

  // Die Prüf-Karte mit dem Vorschlag „id“ aus Teil „teil“ („A“ oder „B“,
  // siehe TEILE) zeigen – und die Statuszeile „status“ ({ text, schmal },
  // siehe statusMitGesamt). Läuft die Prüfung noch nicht, beginnt sie:
  // Werkzeug und Auswahl enden. Beginnt ein Teil – am Anfang oder beim
  // Übergang von Teil A zu Teil B –, stellt die Luftbild-Zeile das Luftbild
  // ein (siehe luftbildzeile.js): In Teil A kommt das Sommerbild, wenn das
  // aktuelle Luftbild ohne Laub ist. Rasen und Wege werden dagegen auf dem
  // AKTUELLEN Luftbild geprüft (Entscheidung F4 der Nutzerin,
  // teilBSommerbild in flaechenvorschlaege.js): Ein Sommerbild, das gerade
  // zu sehen ist, geht weg – auch eines, das die Nutzerin selbst
  // eingeschaltet hat –, und es kommt während Teil B nicht von selbst (auch
  // nicht, wenn das Flugdatum erst später ankommt). Beim Übergang endet
  // erst die Prüfung von Teil A (pruefungEndet: ein Sommerbild, das sie
  // gebracht hat, geht), dann beginnt die von Teil B.
  function pruefungZeigen(teil, id, status) {
    const neuerTeil = !pruefung || pruefung.teil !== teil;
    const ersteKarte = !pruefung; // (die Prüfung beginnt – oder „Rückgängig“ öffnet sie wieder)
    if (!pruefung) {
      punkte = [];
      zeichneFortschritt();
      aktiverTyp = null;
      zeigeGewaehltenTyp();
      // Mit der Prüfung ist es nicht mehr „gleich nach dem Fertigstellen“
      // einer Zeichnung (siehe rueckgaengig).
      zuletztFertig = null;
      // Lag Teil B bereit (etwa, weil eben noch der Zauberstab gewählt war –
      // „Rückgängig“ zeigt eine Antwort wieder), wartet er jetzt auf das
      // Ende dieser Prüfung (siehe teilBWeiter).
      if (teilBBereit) teilBBereit.wartetAuf = "pruefung";
    }
    if (neuerTeil) {
      if (pruefung) {
        alleZuletzt = 0;
        if (optionen.luftbild) optionen.luftbild.pruefungEndet();
      }
      if (optionen.luftbild) {
        if (teil === "B") {
          optionen.luftbild.pruefungBeginnt({ sommerbild: FV.STANDARD.teilBSommerbild });
          if (!FV.STANDARD.teilBSommerbild) optionen.luftbild.zeigeAktuelles();
        } else {
          optionen.luftbild.pruefungBeginnt();
        }
      }
    }
    griffeWeg();
    selektiertId = null;
    pruefung = { teil, gezeigt: id, status };
    modus = "pruefen";
    // Wartet Teil B jetzt (wieder) auf diese Prüfung, zählt ihn die
    // Flächenbilanz nicht mehr mit (siehe wartenderTeilB).
    if (ersteKarte && teilBBereit) fuehreNach(false);
    const { T, P } = TEILE[teil];
    const z = vorschlaegeVon(teil);
    const offen = z.offen;
    const v = offen.find((x) => x.id === id);
    vorschlagKarte.zeige(v, {
      T,
      genau: z.genau,
      status: status.text,
      statusSchmal: status.schmal,
      alle: P.alleAnzahl(offen),
      ueberspringen: !!P.naechsterInLadung(offen, id),
    });
    zeichneObjekte();
    aktualisiereMasse();
    aktualisiere();
    // Beginnt Teil B und hat die Prüfung von Teil A die Karte verschoben
    // (ein Nachbarbaum jenseits der Grenze, siehe zeigeImFreien), steht das
    // Grundstück jetzt wieder so da wie nach dem Öffnen: Rasen und Wege
    // liegen überall auf ihm – sonst läge am kleinsten Handy sein Norden
    // samt den Schildern dort unter der Flächenbilanz (Fund der Endprüfung
    // von Schritt 4). Hat die Nutzerin die Karte selbst verschoben, bleibt
    // sie stehen (das weiß main.js, siehe passeWiederEin).
    if (neuerTeil && teil === "B" && karteGerueckt) {
      karteGerueckt = false;
      if (optionen.passeWiederEin) optionen.passeWiederEin();
    }
    zeichneVorschlaege();
    zeigeImFreien(v);
    // Der Fokus (Tastatur, Vorlese-Programme) gehört in die Prüf-Karte – es
    // sei denn, er ist schon darin (nach „Stimmt“ bleibt er auf „Stimmt“).
    // Sonst läge er nach „Vorschläge prüfen“ oder „Fertig“ auf der Seite
    // selbst, und Tab ginge zuerst in die Karte (Fund der Prüfung von
    // Schritt 2). Siehe fokus in vorschlagkarte.js.
    if (!pruefKarteEl.contains(document.activeElement)) vorschlagKarte.fokus();
  }

  // „Vorschläge prüfen (n)“: mit dem ersten Vorschlag der Ladung beginnen –
  // erst Teil A (Bäume, Hecken, Gartenhäuser, Gebäude); ist dort nichts
  // offen, Teil B (Rasen und Wege). (Nach „Später“ sind oft beide offen –
  // dann wieder A vor B, Bauplan C8.) Wartet Teil B nur noch darauf (siehe
  // wartenderTeilB), kommt er jetzt in den Plan.
  function pruefungBeginnen() {
    if (wartenderTeilB()) {
      nameUebernehmen();
      teilBEintragen();
    }
    const teil = offenVon("A").length ? "A" : offenVon("B").length ? "B" : null;
    if (!teil) return;
    const offen = offenVon(teil);
    const id = TEILE[teil].P.ersterDerLadung(offen);
    if (!id) return;
    nameUebernehmen();
    pruefungZeigen(teil, id, statusMitGesamt(teil, "start", { offen }));
  }
  btnPruefen.addEventListener("click", pruefungBeginnen);

  // Die Prüfung endet: „Später“ (die Vorschläge bleiben offen – die Leiste
  // sagt es), oder es ist nichts mehr offen („hinweis“: was die Leiste dann
  // sagt). Das Sommerbild geht, wenn die Prüfung es gebracht hat. Ist
  // während der Prüfung eine Suche gescheitert, sagt die Leiste das – das
  // geht vor (siehe hinweisNachPruefung): Die Suche, die man gestartet hat,
  // hat nichts gebracht.
  // Lag Teil B bereit (er kam, während Teil A geprüft wurde – siehe
  // teilBBereit), kommt er jetzt in den Plan: als eigener Schritt für
  // „Rückgängig“ (Bauplan C8). Was die Leiste zu Rasen und Wegen noch sagen
  // soll (hinweisB), steht dann hinter dem übrigen Hinweis – nach „Später“
  // hinter „… Vorschläge sind noch offen – …“.
  // Nicht aber, wenn die Prüfung endet, weil „Rückgängig“ oder
  // „Wiederholen“ ihre Vorschläge weggenommen hat (ausDemVerlauf): Ein neuer
  // Schritt nähme dann „Wiederholen“ (siehe verlauf.js) – Teil B wartet
  // weiter, bis die Prüfung das nächste Mal endet oder der Editor schließt.
  function pruefungBeenden(hinweis = null, { ausDemVerlauf = false } = {}) {
    if (aenderung) aenderungAbschliessen();
    pruefung = null;
    alleZuletzt = 0;
    vorschlagKarte.verberge();
    if (optionen.luftbild) optionen.luftbild.pruefungEndet();
    if (teilBBereit && !ausDemVerlauf) teilBEintragen();
    griffeWeg();
    selektiertId = null;
    modus = "neutral";
    zeichneVorschlaege();
    zeichneObjekte();
    aktualisiereMasse();
    let basis = hinweisNachPruefung || hinweis;
    // Läuft noch eine Suche (meist: Rasen und Wege im Luftbild), gehört das
    // dazu – sonst klänge „Alle Vorschläge geprüft: …“, als wäre alles
    // fertig, während „Automatisch ergänzen“ gesperrt ist und gleich die
    // nächsten Vorschläge kommen (Fund F5 der Abnahme).
    if (basis && suche) basis = hinweiseZusammen(basis, suche.text);
    // (Auch „9 Vorschläge sind noch offen – …“ nach „Später“ ist eine
    // Meldung: So hören das Ende der Prüfung auch Vorlese-Programme – siehe
    // sageAn.)
    einmalHinweis = hinweiseZusammen(basis || (suche ? suche.text : offenText()), hinweisB);
    hinweisNachPruefung = null;
    hinweisB = null;
    // Wartet Teil B jetzt auf nichts mehr (siehe wartenderTeilB), zählt ihn
    // auch die Flächenbilanz.
    if (wartenderTeilB()) fuehreNach(false);
    aktualisiere();
    // Lag der Fokus in der Prüf-Karte (jetzt verborgen), kommt er auf den
    // Knopf, mit dem es weitergeht: „Vorschläge prüfen (n)“ – oder, ist
    // nichts mehr offen, „Automatisch ergänzen“ bzw. „… erfassen“.
    const fokus = document.activeElement;
    if (!fokus || fokus === document.body || pruefKarteEl.contains(fokus)) {
      const weiter = [btnPruefen, btnErgaenzen, btnAuto].find((k) => !k.hidden);
      if (weiter) weiter.focus({ preventScroll: true });
    }
  }

  // Nach einer Antwort auf den Vorschlag mit der Nummer „rang“ aus Teil
  // „teil“ („art“: wie die Statuszeile es sagt – "stimmt", "geaendert",
  // "geloescht", "gibt-es-nicht"): weiter zum nächsten (siehe weiterNach).
  // Beginnt dabei eine neue Ladung in Runde 2, sagt die Statuszeile das.
  // Ist in Teil A nichts mehr offen, geht es mit Teil B weiter (Rasen und
  // Wege – lag er bereit, kommt er jetzt in den Plan, als eigener Schritt).
  // Ist nichts mehr offen, endet die Prüfung mit den Zahlen aller Antworten
  // des Teils seit dem Öffnen des Gartens (nach „Alle n übernehmen“: mit
  // deren Zahl).
  function weiterNachAntwort(teil, offenVorher, rang, art) {
    const { P } = TEILE[teil];
    const w = P.weiterNach(offenVorher, offenVon(teil), rang);
    if (!w.id) {
      if (teil === "A") {
        if (teilBBereit) teilBEintragen();
        const offenB = offenVon("B");
        if (offenB.length) {
          pruefungZeigen("B", TEILE.B.P.ersterDerLadung(offenB), statusMitGesamt("B", "start", { offen: offenB }));
          return;
        }
      }
      const erledigt = vorschlaegeVon(teil).erledigt;
      pruefungBeenden(P.endeHinweis({ eintraege: erledigt.slice(Math.min(pruefStart[teil], erledigt.length)), alle: alleZuletzt }));
      return;
    }
    const offen = offenVon(teil);
    const naechster = offen.find((v) => v.id === w.id);
    const text =
      w.neueLadung && w.runde === 2
        ? statusMitGesamt(teil, "runde2", { rang: naechster.rang, offen })
        : statusMitGesamt(teil, art, { rang, offen: offenVorher });
    pruefungZeigen(teil, w.id, text);
  }

  // „Stimmt“ – im Teil, der gerade geprüft wird.
  function antworteStimmt() {
    const v = gezeigterVorschlag();
    if (!v) return;
    const teil = pruefung.teil;
    const offenVorher = offenVon(teil);
    const r = TEILE[teil].P.uebernimm({ objekte, vorschlaege: vorschlaegeVon(teil) }, v.id, "stimmt", neueId);
    if (!r) return;
    objekte = r.objekte;
    setzeVorschlaege(teil, r.vorschlaege);
    alleZuletzt = 0;
    speichere({ uebernommen: true });
    weiterNachAntwort(teil, offenVorher, v.rang, "stimmt");
  }

  // „Gibt es nicht“
  function antworteGibtEsNicht() {
    const v = gezeigterVorschlag();
    if (!v) return;
    const teil = pruefung.teil;
    const offenVorher = offenVon(teil);
    const r = TEILE[teil].P.verwirf({ objekte, vorschlaege: vorschlaegeVon(teil) }, v.id);
    objekte = r.objekte;
    setzeVorschlaege(teil, r.vorschlaege);
    alleZuletzt = 0;
    speichere({ uebernommen: true });
    weiterNachAntwort(teil, offenVorher, v.rang, "gibt-es-nicht");
  }

  // „Alle n übernehmen“ (Runde 1): ein einziger Schritt für „Rückgängig“.
  // In Teil B sind das nur sichere Rasenflächen (Entscheidung F1) –
  // Terrassen, Wege, Stellplätze und Pools nie (F2, siehe ladung in
  // flaechenvorschlaege.js).
  function antworteAlle() {
    if (!pruefung) return;
    const v = gezeigterVorschlag();
    const teil = pruefung.teil;
    const offenVorher = offenVon(teil);
    const r = TEILE[teil].P.alleUebernehmen({ objekte, vorschlaege: vorschlaegeVon(teil) }, neueId);
    if (!r || !r.anzahl) return;
    objekte = r.objekte;
    setzeVorschlaege(teil, r.vorschlaege);
    alleZuletzt = r.anzahl;
    speichere({ uebernommen: true });
    weiterNachAntwort(teil, offenVorher, v ? v.rang : 0, "stimmt");
  }

  // „Überspringen“: der nächste derselben Ladung – ohne Antwort.
  function ueberspringe() {
    const v = gezeigterVorschlag();
    if (!v) return;
    const teil = pruefung.teil;
    const offen = offenVon(teil);
    const id = TEILE[teil].P.naechsterInLadung(offen, v.id);
    if (!id) return;
    const n = offen.find((x) => x.id === id);
    pruefungZeigen(teil, id, statusMitGesamt(teil, "nummer", { rang: n.rang, offen }));
  }

  // Ein Tipp auf einen Vorschlag auf der Karte (sein Schild, seine Fläche):
  // Er erscheint in der Prüf-Karte. Läuft gerade „Ändern“, ist das damit
  // fertig (wie mit „Fertig“). (Auf der Karte stehen nur die Vorschläge des
  // Teils, der gerade geprüft wird.)
  function vorschlagAngetippt(id) {
    if (!aktiv || !pruefung) return;
    const teil = pruefung.teil;
    const offen = offenVon(teil);
    if (!TEILE[teil].P.inDerLadung(offen, id)) return;
    if (aenderung) {
      aenderungFertig({ zeigen: id });
      return;
    }
    if (id === pruefung.gezeigt) return;
    const v = offen.find((x) => x.id === id);
    pruefungZeigen(teil, id, statusMitGesamt(teil, "nummer", { rang: v.rang, offen }));
  }

  // „Ändern“: Das Objekt kommt gleich in den Plan (so steht es nach einem
  // Neuladen nicht doppelt da – im Plan und noch als Vorschlag) und ist mit
  // seinen Griffen ausgewählt. Die Prüf-Karte geht so lange zu, die
  // Typen-Reihe und „Schließen“ ebenso: Jetzt wird nur dieses Objekt
  // angepasst. Was dabei gezogen wird, lässt sich einzeln zurücknehmen; am
  // Ende ist alles zusammen EIN Schritt (siehe aenderungAbschliessen).
  // Nimmt „Rückgängig“ auch das „Ändern“ selbst zurück, ist der Vorschlag
  // wieder offen (siehe nachVerlaufInDerPruefung).
  function antworteAendern() {
    const v = gezeigterVorschlag();
    if (!v) return;
    const teil = pruefung.teil;
    const standVorher = letzterStand;
    const vorschlaegeVorher = vorschlaegeVon(teil);
    const offenVorher = vorschlaegeVorher.offen;
    const r = TEILE[teil].P.uebernimm({ objekte, vorschlaege: vorschlaegeVorher }, v.id, "geaendert", neueId);
    if (!r) return;
    objekte = r.objekte;
    setzeVorschlaege(teil, r.vorschlaege);
    alleZuletzt = 0;
    speichere({ uebernommen: true });
    aenderung = { teil, objektId: r.objekt.id, vorschlag: v, vorschlaegeVorher, standVorher, offenVorher };
    vorschlagKarte.verberge();
    selektiere(r.objekt.id); // Griffe, Zeile „Typ / Name“, „Fertig“ und „Löschen“
    zeichneVorschlaege(); // die übrigen der Ladung bleiben zu sehen
    // Die Prüf-Karte ist jetzt verborgen – der Fokus kommt auf „Fertig“
    // (sonst läge er auf der Seite selbst).
    btnConfirm.focus({ preventScroll: true });
  }

  // Das Ende von „Ändern“ („loeschen“: mit „Löschen“). Die Antwort steht
  // dann fest – „geaendert“, „stimmt“ (nichts geändert) oder „gibt-es-nicht“
  // (gelöscht) –, und alles seit „Ändern“ wird EIN Schritt für „Rückgängig“.
  // Was die Änderung neu abdeckt, entfällt; ein Nachbarbaum, dessen Krone
  // sich schon mit dem Vorschlag überlappte, bleibt offen (siehe
  // schliesseAenderung in pruefung.js). Rückgabe: { art, a } – „a“ sind die
  // Angaben zu „Ändern“ – oder null, wenn „Ändern“ gar nicht lief.
  function aenderungAbschliessen({ loeschen = false } = {}) {
    if (!aenderung) return null;
    nameUebernehmen(); // ein eben getippter Name gehört noch dazu
    const a = aenderung;
    aenderung = null;
    const r = TEILE[a.teil].P.schliesseAenderung({
      objekte,
      vorschlaegeVorher: a.vorschlaegeVorher,
      vorschlag: a.vorschlag,
      objektId: a.objektId,
      loeschen,
    });
    objekte = r.objekte;
    setzeVorschlaege(a.teil, r.vorschlaege);
    griffeWeg();
    selektiertId = null;
    fuehreNach(true);
    verlauf.fasseZusammenSeit(a.standVorher);
    letzterStand = planAlsText();
    return { art: r.art, a };
  }

  // „Ändern“ ist fertig: weiter zum nächsten Vorschlag – oder, nach einem
  // Tipp auf einen anderen Vorschlag („zeigen“), zu diesem.
  function aenderungFertig({ loeschen = false, zeigen = null } = {}) {
    const e = aenderungAbschliessen({ loeschen });
    if (!e) return;
    const teil = e.a.teil;
    if (zeigen && TEILE[teil].P.inDerLadung(offenVon(teil), zeigen)) {
      pruefungZeigen(teil, zeigen, statusMitGesamt(teil, e.art, { rang: e.a.vorschlag.rang, offen: e.a.offenVorher }));
      return;
    }
    weiterNachAntwort(teil, e.a.offenVorher, e.a.vorschlag.rang, e.art);
  }

  // Nach „Rückgängig“ oder „Wiederholen“ („wie“): Was heißt das für die
  // Prüfung? „vorher“: die Vorschläge beider Teile vor dem Wechsel ({ A, B
  // }). Rückgabe: true, wenn die Oberfläche hier schon auf den neuen Stand
  // gebracht ist. Es gilt für jeden Teil (eine Antwort gehört immer zu
  // einem); nimmt „Rückgängig“ das Eintreffen von Rasen und Wegen zurück
  // (ein eigener Schritt), ist in Teil B nichts mehr offen – dann endet die
  // Prüfung, und das nächste „Rückgängig“ zeigt die letzte Antwort auf
  // Teil A wieder.
  //   - Mitten in „Ändern“: Ist das Objekt noch da, geht es weiter wie beim
  //     Bearbeiten. Ist es weg („Rückgängig“ hat auch „Ändern“ selbst
  //     zurückgenommen), ist „Ändern“ vorbei – der Vorschlag ist wieder offen.
  //   - Eine Antwort zurückgenommen (auch nach „Später“ oder am Ende der
  //     Prüfung): Die Prüf-Karte zeigt diesen Vorschlag wieder –
  //     „Zurückgenommen · Vorschlag 2 von 9“.
  //   - Während der Prüfung eine Antwort wiederhergestellt:
  //     „Wiederhergestellt · Vorschlag 2 von 9“, weiter zum nächsten.
  //   - Sonst bleibt die Prüf-Karte (falls sie zu sehen ist) beim gezeigten
  //     Vorschlag. Kommt ein Vorschlag zurück, der durch etwas von Hand
  //     Gezeichnetes entfallen war, öffnet sich die Prüf-Karte nicht von
  //     selbst – „Vorschläge prüfen (n)“ zählt ihn wieder mit.
  function nachVerlaufInDerPruefung(vorher, wie) {
    if (aenderung && objekte.some((o) => o.id === aenderung.objektId)) return false;
    aenderung = null;
    const folgen = {
      A: TEILE.A.P.verlaufFolgen(vorher.A, vorschlaege),
      B: TEILE.B.P.verlaufFolgen(vorher.B, flaechenvorschlaege),
    };
    if (wie === "rueckgaengig") {
      for (const teil of ["A", "B"]) {
        const f = folgen[teil];
        if (!f.beantwortetZurueck.length) continue;
        const v = f.beantwortetZurueck[0];
        const offen = offenVon(teil);
        if (TEILE[teil].P.inDerLadung(offen, v.id)) {
          pruefungZeigen(teil, v.id, statusMitGesamt(teil, "rueckgaengig", { rang: v.rang, offen }));
          return true;
        }
      }
    }
    if (!pruefung) return false;
    if (wie === "wiederholen") {
      for (const teil of ["A", "B"]) {
        const f = folgen[teil];
        if (!f.beantwortetWieder.length) continue;
        weiterNachAntwort(teil, (vorher[teil] && vorher[teil].offen) || [], f.beantwortetWieder[0].rang, "wiederholen");
        // War das die letzte Antwort auf Teil A und kam danach Teil B, bringt
        // ihn erst das nächste „Wiederholen“. Das sagt die Leiste – statt
        // „Alle Vorschläge geprüft: …“, als wäre alles fertig.
        const teilBKommtNoch = !!teilBZuletzt && teilBZuletzt.vorher === JSON.stringify(flaechenvorschlaege);
        if (teil === "A" && !pruefung && teilBKommtNoch && verlauf.kannVor()) {
          einmalHinweis = FV.LEISTE.zurueckgenommen;
          aktualisiere();
        }
        return true;
      }
    }
    const teil = pruefung.teil;
    const offen = offenVon(teil);
    const P = TEILE[teil].P;
    const id = P.inDerLadung(offen, pruefung.gezeigt) ? pruefung.gezeigt : P.ersterDerLadung(offen);
    if (!id) {
      // (Nur der Satz „Die Vorschläge für Rasen und Wege sind
      // zurückgenommen …“ bleibt stehen, siehe stelleHer. Läuft noch eine
      // Suche, geht deren Text vor.)
      const satz = !suche && einmalHinweis === FV.LEISTE.zurueckgenommen ? einmalHinweis : null;
      pruefungBeenden(satz, { ausDemVerlauf: true });
      return true;
    }
    const v = offen.find((x) => x.id === id);
    pruefungZeigen(teil, id, statusMitGesamt(teil, "nummer", { rang: v.rang, offen }));
    return true;
  }

  // -----------------------------------------------------------------------
  // Klick auf die Karte
  // -----------------------------------------------------------------------
  map.on("click", (e) => {
    if (!aktiv) return;
    // Gerade erst geöffnet? Dann ist das der zweite Klick eines Doppelklicks.
    if (inStartSperre(e.originalEvent)) return;
    // Ebenso gleich nach einem Klick, der etwas fertiggestellt hat – auf einen
    // Knopf der Werkzeugleiste (die sich danach verändert) oder auf der Karte
    // (siehe DOPPELKLICK_MS).
    if (istZweiterKlick(e.originalEvent)) return;

    // Ein Tipp auf einen Griff (ohne zu ziehen) gilt dem Griff, nicht der
    // Karte – sonst würde er die Auswahl aufheben oder ein anderes Objekt wählen.
    // Ausnahme: beim Setzen von Bäumen. Dort trägt nur der eben gesetzte Baum
    // Griffe, und wer in einer engen Reihe den nächsten setzt, tippt leicht
    // auf einen davon – auch dieser Tipp setzt den nächsten Baum. Wurde der
    // Griff aber ein kleines Stück gezogen (am Handy meldet der Browser auch
    // das als Tipp), sollte der Baum größer oder kleiner werden – dann kommt
    // kein neuer Baum dazu (siehe gezogeneGriffe).
    // Als Tipp auf einen Griff zählt auch ein Klick, dessen Druck auf einem
    // Griff begann (siehe druckAufGriff): Mit der Maus wandert der Griff
    // schon beim ersten Bildpunkt mit, und der Browser meldet den Klick
    // danach der Karte unter ihm – nach einem Zug unter ZIEHEN_AB_PX gilt er
    // trotzdem als Klick. Sonst höbe ein winziger Zug am Rand-Griff eines
    // Baums die Auswahl auf, wenn der Klick gerade neben der Krone landet
    // (und beendete während „Ändern“ das Anpassen).
    const ziel = e.originalEvent && e.originalEvent.target;
    const griffZiel = (ziel && ziel.closest ? ziel.closest(GRIFFE) : null) || druckAufGriff;
    if (griffZiel && (modus !== "baum" || gezogeneGriffe.has(griffZiel))) return;

    // Während der Prüfung der Vorschläge: Ein Tipp auf einen Vorschlag zeigt
    // ihn in der Prüf-Karte; sonst tut ein Tipp nichts (die Objekte des
    // Plans lassen sich nach „Später“ bearbeiten). Läuft „Ändern“, beendet
    // ein Tipp neben das Objekt das Anpassen – wie „Fertig“ (auf einen
    // anderen Vorschlag: und zeigt ihn).
    if (modus === "pruefen" || aenderung) {
      const id = vorschlagUnter(e);
      if (aenderung) {
        if (!id && objektUnter(e) === aenderung.objektId) return;
        aenderungFertig({ zeigen: id });
        return;
      }
      if (id) {
        // (Ein Doppeltipp darauf zoomt nicht – siehe vorschlagTippMerken.)
        vorschlagTippMerken(e.originalEvent);
        vorschlagAngetippt(id);
      }
      return;
    }

    // Der Zauberstab: Jeder Tipp setzt (neu) an – siehe „Der Zauberstab“.
    // (Der zweite Tipp eines Doppeltipps zählt nicht, siehe oben.)
    if (modus === "zauberstab") {
      zauberTipp(e);
      return;
    }

    const p = [e.lngLat.lng, e.lngLat.lat];

    // Fläche frei zeichnen: Ein Tipp (fast) auf die erste Ecke schließt die
    // Fläche – wie „Fläche fertig“ (ab drei Ecken; wie nah, steht bei
    // ERSTE_ECKE_PX). Ein Tipp weiter daneben setzt eine weitere Ecke – außer
    // er liegt noch höchstens GLEICHE_STELLE_PX neben der ersten Ecke, oder es
    // lässt sich nicht sagen, ob er schließen oder eine Ecke setzen sollte:
    // Dann zählt er nicht, und die Leiste sagt, was hilft. Ein Tipp auf die
    // eben gesetzte Ecke zählt auch hier nicht – ein Doppeltipp schließt die
    // Fläche also nicht, wenn diese Ecke nah an der ersten liegt. (Kommt er
    // nicht gleich danach, sagt die Leiste, was hilft.)
    if (modus === "frei" && punkte.length >= 3) {
      const a = map.project(punkte[0]);
      const abstand = Math.hypot(a.x - e.point.x, a.y - e.point.y);
      const was = ersteEcke().tipp(e.point);
      if (was === "schliessen") {
        // Ein Doppeltipp darauf soll danach weder etwas auswählen noch die
        // Karte zoomen (siehe DOPPELKLICK_MS).
        letzteSetzung = tippZeit(e.originalEvent);
        merkeErstenKlick(e.originalEvent);
        zeichnungFertig();
        return;
      }
      if (was === "vorige") {
        if (tippZeit(e.originalEvent) - letzteSetzung > DOPPELKLICK_MS) {
          zeigeMeldung(HINWEIS_ZU_NAH_ERSTE_ECKE);
        }
        return;
      }
      if (was === "unklar" || abstand <= GLEICHE_STELLE_PX) {
        zeigeMeldung(HINWEIS_ZU_NAH_ERSTE_ECKE);
        return;
      }
    }

    // Beim Zeichnen: Ein Tipp (fast) genau auf den zuletzt gesetzten Punkt
    // oder Baum zählt nicht (siehe zuNahAmVorigen). Für diese Prüfung merken
    // wir uns, wann zuletzt etwas gesetzt wurde. War es kein Doppeltipp,
    // sondern ein Tipp mit Absicht (etwas später), sagt ein Hinweis, warum er
    // nicht zählt – und was hilft. Bei Bäumen sagt er es, wenn ein schneller
    // zweiter Tipp ein Stück daneben lag: Vielleicht war der nächste Baum
    // einer dichten Reihe gemeint. (Ein Doppeltipp auf dieselbe Stelle
    // braucht keinen Hinweis – da steht ja der Baum.)
    const zuNah = imZeichenModus() ? zuNahAmVorigen(p, e.originalEvent) : null;
    if (zuNah) {
      if (modus === "baum") {
        if (zuNah === "doppeltipp") zeigeMeldung(HINWEIS_DOPPELTIPP_BAUM);
      } else if (tippZeit(e.originalEvent) - letzteSetzung > DOPPELKLICK_MS) {
        zeigeMeldung(
          modus === "rechteck"
            ? HINWEIS_RECHTECK
            : modus === "linie"
              ? HINWEIS_ZU_NAH_PUNKT
              : HINWEIS_ZU_NAH_ECKE,
        );
      }
      return;
    }
    const gesetzt = () => {
      letzteSetzung = tippZeit(e.originalEvent);
    };

    if (modus === "frei" || modus === "linie") {
      punkte.push(p);
      gesetzt();
      zeichneFortschritt();
      aktualisiere();
    } else if (modus === "rechteck") {
      // Liegt die zweite Ecke (auf dem Bildschirm) genau neben oder über der
      // ersten, ergäbe das ein Rechteck ohne Fläche. Dann gilt der Tipp nicht.
      if (punkte.length === 1) {
        const a = map.project(punkte[0]);
        const b = map.project(p);
        if (Math.min(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) <= GLEICHE_STELLE_PX) {
          zeigeMeldung(HINWEIS_RECHTECK);
          return;
        }
      }
      punkte.push(p);
      gesetzt();
      if (punkte.length === 2) {
        // Ein Doppeltipp auf die zweite Ecke soll danach weder etwas
        // auswählen noch die Karte zoomen (siehe DOPPELKLICK_MS).
        merkeErstenKlick(e.originalEvent);
        // Das Rechteck steht gerade auf dem Bildschirm – auch auf einer
        // gedrehten Karte (siehe rechteckAus in formen.js).
        const ring = rechteckAus(punkte[0], punkte[1], map.getBearing());
        neuesObjekt({ id: neueId(), typ: aktiverTyp, art: "flaeche", coords: ring });
      } else {
        zeichneFortschritt();
        aktualisiere();
      }
    } else if (modus === "baum") {
      // Mehrere Bäume nacheinander: Das Werkzeug bleibt gewählt. Der neue
      // Baum ist ausgewählt (seine Größe lässt sich gleich anpassen); der
      // nächste Tipp setzt den nächsten Baum – so groß wie der letzte.
      const baum = { id: neueId(), typ: aktiverTyp, art: "kreis", center: p, radius: baumRadius };
      objekte.push(baum);
      gesetzt();
      speichere();
      selektiertId = baum.id;
      griffeZeigen(baum);
      zeichneObjekte();
      aktualisiereMasse();
      aktualisiere();
    } else {
      // neutral oder bearbeiten: vorhandenes Objekt antippen/auswählen.
      selektiere(objektUnter(e));
    }
  });

  // Welches Objekt des Plans liegt unter einem Tipp auf die Karte? Linien
  // sind schmal: Für sie zählt auch ein Tipp knapp daneben (bei einer Hecke:
  // neben ihrem Band – die Karte kennt seine Breite). Liegt dort aber
  // eine andere Fläche als Rasen unter dem Finger (ein Beet oder Baum neben
  // dem Zaun), ist eher die gemeint – die Linie gewinnt dann nur, wenn der
  // Tipp sie fast genau trifft. Rückgabe: seine Kennung oder null.
  function objektUnter(e) {
    const linienBei = (r) =>
      map.queryRenderedFeatures(
        [
          [e.point.x - r, e.point.y - r],
          [e.point.x + r, e.point.y + r],
        ],
        { layers: [LAYER_LINIEN] },
      );
    const flaechen = map.queryRenderedFeatures(e.point, { layers: [LAYER_FILL] });
    const genau = linienBei(LINIE_GENAU_PX);
    const keinRasen = flaechen.filter((f) => f.properties.typ !== "rasen");
    // Ein Baum oder Beet, das (fast) ganz im Band einer Hecke liegt, wäre sonst
    // nicht zu erreichen: Dort geht es vor (siehe kaumNebenBand). Ein Zaun hat
    // kein Band: Trifft der Tipp ihn genau, gilt immer er.
    const ausDemPlan = (f) => objekte.find((o) => o.id === f.properties.id);
    const hecken = genau.map(ausDemPlan);
    const imBand = keinRasen.filter((f) => {
      const o = ausDemPlan(f);
      return o && hecken.every((h) => istHecke(h) && kaumNebenBand(o, h));
    });
    let treffer;
    if (genau.length) treffer = imBand.length ? imBand : genau;
    else if (keinRasen.length) treffer = keinRasen;
    else treffer = [...linienBei(LINIEN_TREFFER_PX), ...flaechen];
    return kleinsterTreffer(treffer);
  }

  // Ragt ein Baum oder eine Fläche nirgends weit genug neben das Band einer
  // Hecke, um dort bequem getroffen zu werden? Gleich neben dem Band
  // (LINIE_GENAU_PX) gilt ein Tipp noch der Hecke; erst ein Rand, der
  // LINIEN_TREFFER_PX weiter reicht, ist mit dem Finger gut zu treffen.
  // Gemessen wird auf dem Bildschirm: Wer hineinzoomt, erreicht den Rand –
  // dann gehört die Mitte wieder der Hecke. (Ist eine kurze Hecke selbst
  // kleiner als der Baum über ihr, gilt sie: das Kleinere, wie sonst auch.)
  function kaumNebenBand(o, hecke) {
    const breite = heckenBreite(hecke);
    const band = linienLaenge(hecke.coords) * breite + (Math.PI * breite ** 2) / 4;
    if (objektFlaeche(o) > band) return false;
    const mitte = hecke.coords.map((p) => map.project(p));
    const rand = o.art === "kreis" ? kreisRing(o.center, o.radius) : o.coords;
    // Der Punkt des Rands, der am weitesten von der Mittellinie entfernt ist.
    const weit = Math.max(
      ...rand.map((p) => {
        const { x, y } = map.project(p);
        return Math.min(...mitte.slice(1).map((q, i) => abstandZurStrecke(x, y, mitte[i], q)));
      }),
    );
    const halb = bandRand(hecke, linienMitte(hecke.coords), 1, 0);
    return weit < halb + LINIE_GENAU_PX + LINIEN_TREFFER_PX;
  }

  // Liegen unter dem Tipp mehrere Objekte übereinander, gilt das kleinste:
  // Ein Baum oder Beet auf dem Rasen bleibt so immer auswählbar – den großen
  // Rasen erreicht man an jeder freien Stelle. (Eine Linie hat keine Fläche:
  // Wer sie trifft, wählt sie.) Rückgabe: id oder null.
  function kleinsterTreffer(treffer) {
    let besteId = null;
    let besteFlaeche = Infinity;
    treffer.forEach((t) => {
      const o = objekte.find((x) => x.id === t.properties.id);
      if (!o) return;
      const flaeche = objektFlaeche(o);
      if (flaeche < besteFlaeche) {
        besteFlaeche = flaeche;
        besteId = o.id;
      }
    });
    return besteId;
  }

  // -----------------------------------------------------------------------
  // Knöpfe
  // -----------------------------------------------------------------------
  btnFormFrei.addEventListener("click", () => {
    formModus = "frei";
    if (aktiverTyp && TYPEN[aktiverTyp].art === "flaeche") {
      punkte = [];
      zeichneFortschritt();
      modus = "frei";
    }
    aktualisiere();
  });
  btnFormRechteck.addEventListener("click", () => {
    formModus = "rechteck";
    if (aktiverTyp && TYPEN[aktiverTyp].art === "flaeche") {
      punkte = [];
      zeichneFortschritt();
      modus = "rechteck";
    }
    aktualisiere();
  });
  // „Zauberstab“ – der dritte Weg, eine Fläche anzulegen (siehe „Der
  // Zauberstab“ gleich unten). Ist das Grundstück zu groß dafür, ist er
  // ausgegraut: Ein Tipp darauf sagt das, das Werkzeug bleibt, wie es ist.
  btnFormZauber.addEventListener("click", () => {
    if (zauberGrund) {
      einmalHinweis = FV.LEISTE.zZuGross;
      aktualisiere();
      return;
    }
    formModus = "zauberstab";
    if (aktiverTyp && TYPEN[aktiverTyp].art === "flaeche") {
      punkte = [];
      zeichneFortschritt();
      modus = "zauberstab";
    }
    aktualisiere();
  });

  // -----------------------------------------------------------------------
  // Der Zauberstab (Fahrplan-Schritt 4)
  // -----------------------------------------------------------------------
  // Typ wählen (eine Fläche, etwa „Terrasse“), „Zauberstab“ – und in die
  // Fläche tippen: Grünriss fährt ihren Rand im aktuellen Luftbild nach
  // (zauberstab.js) und zeigt ihn gestrichelt als Vorschau. Die Leiste sagt
  // dazu EINEN Satz (zauberstabHinweis in flaechenvorschlaege.js – etwa
  // „Terrasse, rund 18 m² – „Größer“ oder „Übernehmen“.“) und bietet:
  //   Kleiner / Größer  die nächste Stufe: kleiner oder größer umfahren, ohne
  //                     neu zu rechnen (an den Enden ausgegraut)
  //   Übernehmen        die Fläche kommt in den Plan – EIN Schritt für
  //                     „Rückgängig“, auch wenn sie in mehreren Stücken
  //                     kommt (höchstens 24 Ecken je Stück). Herkunft
  //                     { quelle: "luftbild", stand: Flugdatum } – je Stück
  //                     das Datum der Luftbild-Kachel, auf der es liegt
  //                     (zauberstabObjekte).
  //   Abbrechen (rot)   beendet den Zauberstab, die Vorschau verfällt
  //                     (ebenso Esc). Nach einem „Übernehmen“ heißt der Knopf
  //                     „Fertig“ – wie beim Setzen von Bäumen.
  // Ein weiterer Tipp setzt neu an (die Vorschau verfällt); das Werkzeug
  // bleibt gewählt, bis man es beendet. „Rückgängig“ nimmt eine Vorschau
  // zurück wie den letzten Punkt beim Zeichnen. Die Tasten + und − zoomen
  // weiter die Karte – sie sind nicht „Kleiner“ und „Größer“ (Ergebnis der
  // Bauplan-Prüfung). Ein Doppeltipp zoomt die Karte nicht, und sein zweiter
  // Tipp setzt nicht noch einmal an (wie beim Zeichnen, siehe
  // DOPPELKLICK_MS).
  //
  // Woraus er rechnet: aus dem aktuellen Luftbild (Farb- und Infrarotbild)
  // und den Höhen – beides aus der Ablage der Sitzung, geholt beim ersten
  // Gebrauch (die Leiste sagt derweil „Luftbild für den Zauberstab wird
  // geladen …“). Ohne Höhenmodell geht es auch, dann ohne Höhenkante
  // (Bauplan, Festlegung H). Gesperrt sind die Gebäude: die des Katasters,
  // die die Sitzung kennt (aus „Automatisch erfassen / ergänzen“, auch die
  // der Nachbarn), und die des Plans – auch von Hand gezeichnete
  // (gebaeudeAusPlan). Was im Plan ÜBER dem Typ liegt (ein Beet im Rasen,
  // ein Pool in der Terrasse), wird nicht ausgespart (maskeDarueber).
  // Ist das Grundstück zu groß (der Ausschnitt samt 15 m Rand hätte mehr
  // als 400.000 Bildpunkte, gut 65 m × 65 m), ist „Zauberstab“ ausgegraut.
  // Die Karte zeigt dabei das aktuelle Luftbild (Entscheidung F4 der
  // Nutzerin): Ein Sommerbild, das gerade zu sehen ist, geht weg
  // (zeigeAktuelles in luftbildzeile.js), und solange der Zauberstab
  // gewählt ist, kommt es nicht von selbst (pruefungBeginnt({ sommerbild:
  // false }); danach wie vorher: pruefungEndet). Wer es selbst wieder
  // einschaltet, bekommt es.
  //
  // Die Rückmeldung auf einen Tipp kommt sofort: ein kleiner drehender Ring
  // an der getippten Stelle (die Wartemarke), solange gerechnet wird. Ebenso
  // bei „Kleiner“ und „Größer“, wenn diese Stufe noch nicht gerechnet ist.
  // Gerechnet wird im Hintergrund – in einem Web Worker, der sich Luftbild
  // und Raster für die Sitzung merkt (neuerZauberRechner in hintergrund.js;
  // das Rechnen selbst in rasenwege.js): So hängt die Seite dabei nicht
  // (gemessen mit 4-fach gedrosseltem Prozessor rechnete ein Tipp auf der
  // Seite bis 0,4 s, und so lange nahm sie nichts an). Startet kein Worker,
  // rechnet die Seite selbst, nachdem sie die Wartemarke gezeigt hat.
  // Was von außen kommt (die Antwort des Katasters, Ergebnisse einer
  // Suche), wartet, solange eine Vorschau zu sehen ist (siehe wennFrei).
  // Rasen und Wege aus der Suche (Teil B) warten sogar, solange der
  // Zauberstab gewählt ist, und kommen erst danach als eigener Schritt für
  // „Rückgängig“ (siehe teilBWeiter): Sonst nähme das nächste „Rückgängig“
  // sie statt der letzten übernommenen Fläche weg.
  //
  // Solange der Zauberstab gewählt ist (modus "zauberstab"), hält „zauber“
  // fest, was er zeigt:
  //   nr          zählt die Tipps: Eine Rechnung zu einem älteren Tipp (oder
  //               einer verworfenen Vorschau) zählt nicht mehr
  //   tipp        wohin zuletzt getippt wurde ([lng, lat]) – null, solange
  //               keine Vorschau da ist oder gerechnet wird
  //   erg         das Ergebnis des Zauberstabs zu diesem Tipp ({ stufen,
  //               start, grenzeGefunden, hinweis } – siehe zauberTipp in
  //               rasenwege.js) – oder null
  //   typ, flug   für welchen Typ gerechnet wurde, die Flugdaten des
  //               Luftbilds (für die Herkunft)
  //   stufe       die gewählte Stufe (0 = die kleinste)
  //   form        die gezeigte Form (die der Stufe formStufe)
  //   formen      die Formen, die schon gerechnet sind: Stufe → Form
  //   meldung     ein Satz an Stelle der Vorschau (ein abgelehnter Tipp:
  //               „Tippe in dein Grundstück.“ …) – oder null
  //   uebernommen wie oft in diesem Gebrauch übernommen wurde
  //   ebenUebernommen  wurde zuletzt übernommen (und seitdem weder der Typ
  //               gewechselt noch etwas zurückgenommen)? Dann sagt die Leiste
  //               „Übernommen. Tippe in die nächste Fläche – …“

  // Gibt es den Zauberstab für diesen Garten? Rückgabe: null (ja) – oder
  // der Grund (siehe zauberGrund). Geprüft wird vor jeder Anfrage, nur aus
  // dem Umriss (rahmenFuerBild in analysebild.js).
  function zauberGrundFuer(parcels) {
    try {
      rahmenFuerBild(parcels);
      return null;
    } catch (fehler) {
      if (fehler instanceof AnalyseFehler && (fehler.grund === "zu-gross" || fehler.grund === "kein-grundstueck")) {
        return fehler.grund;
      }
      throw fehler;
    }
  }

  // Zeigt der Zauberstab gerade eine Vorschau?
  function zauberVorschauOffen() {
    return !!zauber && !!zauber.erg && !!zauber.form;
  }
  // … oder rechnet er an einem Tipp (auch: wartet er dafür aufs Luftbild)?
  function zauberVorschauOderTipp() {
    return !!zauber && !!zauber.tipp;
  }
  // Lässt sich diese Form übernehmen? Mindestens ein Stück und nicht kleiner
  // als die kleinste Fläche des Zauberstabs (0,5 m²) – sonst sagt die Leiste
  // „Hier ließ sich keine Fläche umfahren …“ (zauberstabHinweis).
  function zauberFormBrauchbar(form) {
    return !!form && form.ringe.length > 0 && form.flaeche >= ZAUBERSTAB_STANDARD.minFlaeche;
  }

  // Was die Leiste sagt, solange der Zauberstab gewählt ist: eine Meldung
  // (ein abgelehnter Tipp, das Luftbild kam nicht), sonst „wird geladen …“,
  // die Vorschau in einem Satz oder „Tippe in die Fläche …“.
  function zauberHinweis() {
    const z = zauber;
    if (!z) return FV.LEISTE.zStart;
    if (z.meldung) return z.meldung;
    if (zauberVorschauOffen()) {
      return FV.zauberstabHinweis({
        typ: z.typ,
        form: z.form,
        stufe: z.formStufe,
        stufen: z.erg.stufen,
        grenzeGefunden: z.erg.grenzeGefunden,
        hinweis: z.erg.hinweis,
      });
    }
    if (!zauberDaten && (zauberLaden || z.tipp)) return FV.LEISTE.zLaedt;
    return z.ebenUebernommen ? FV.LEISTE.zWeiter : FV.LEISTE.zStart;
  }

  // Beginnt oder endet der Zauberstab? Das folgt aus dem Modus – gerufen
  // von aktualisiere, wo jeder Wechsel des Werkzeugs endet (auch „Fertig“,
  // „Abbrechen“, Esc, ein anderer Typ oder „Frei zeichnen“).
  function zauberstabNachModus() {
    if (modus === "zauberstab" && !zauber) zauberstabBeginnt();
    else if (modus !== "zauberstab" && zauber) zauberstabEndet();
  }

  function zauberstabBeginnt() {
    zauber = {
      nr: 0,
      tipp: null,
      erg: null,
      typ: null,
      flug: null,
      stufe: 0,
      form: null,
      formStufe: 0,
      formen: new Map(),
      meldung: null,
      uebernommen: 0,
      ebenUebernommen: false,
    };
    // Die Karte zeigt das aktuelle Luftbild (siehe oben).
    if (optionen.luftbild) {
      optionen.luftbild.zeigeAktuelles();
      optionen.luftbild.pruefungBeginnt({ sommerbild: false });
    }
    // Luftbild und Höhen gleich holen – bis zum ersten Tipp sind sie oft
    // schon da. Kommen sie, ohne dass schon getippt wurde, rechnet der
    // Hintergrund gleich das Raster (dann ist der erste Tipp schneller), und
    // die Leiste sagt „Tippe in die Fläche …“; kommen sie nicht, sagt sie
    // das. (Wurde inzwischen getippt, kümmert sich die Rechnung zu diesem
    // Tipp darum.)
    //
    // Hat eine Suche inzwischen etwas geholt, das beim letzten Gebrauch noch
    // fehlte (die Höhen, das Infrarotbild), nimmt der Zauberstab es: Sonst
    // bliebe er bis „Schließen“ ohne Höhenkante (Fund der Abnahme von
    // Schritt 4). In der Ablage liegt nur Vollständiges (siehe neueAblage in
    // analysebild.js) – und ist es dasselbe wie beim letzten Mal, bleibt es
    // dabei.
    const da = ablageVorhanden();
    const andersBild = !!da && !!da.bild && !!zauberDaten && da.bild !== zauberDaten.bild;
    const andereHoehen = !!da && !!da.hoehen && da.hoehen !== zauberHoehen;
    if (andersBild || andereHoehen) zauberDaten = null;
    if (zauberDaten) return;
    const z = zauber;
    zauberDatenLaden().then(
      (daten) => {
        if (!aktiv || zauber !== z || z.tipp) return;
        zauberRechnerDerSitzung()
          .vorbereiten(daten, zauberGebaeude())
          .catch((fehler) => {
            // (Ein Abbruch – der Editor ist zu – ist still; sonst ein Fehler
            // im Programm: Er zeigt sich am ersten Tipp wieder.)
            if (aktiv && fehler && fehler.name !== "AbortError") console.error(fehler);
          });
        aktualisiere();
      },
      (fehler) => {
        if (!aktiv || zauber !== z || z.tipp) return;
        zauberLadeFehler(z, fehler);
      },
    );
  }

  function zauberstabEndet() {
    zauberVorschauWeg();
    zauber = null;
    // Danach wie vorher. (Beginnt gerade die Prüfung der Vorschläge – sie
    // hat die Luftbild-Zeile schon übernommen –, bleibt die Zeile, wie sie
    // ist.)
    if (optionen.luftbild && !pruefung) optionen.luftbild.pruefungEndet();
    // Kamen Rasen und Wege aus der Suche, während der Zauberstab gewählt war
    // (siehe teilBWeiter)? Dann kommen sie jetzt in den Plan – gleich nach
    // diesem Wechsel des Werkzeugs (nicht mitten in aktualisiere).
    if (teilBBereit && teilBBereit.wartetAuf === "zauberstab") {
      setTimeout(() => {
        if (aktiv && teilBBereit && teilBBereit.wartetAuf === "zauberstab" && modus !== "zauberstab" && !pruefung) {
          teilBWeiter({ nachDemZauberstab: true });
        }
      }, 0);
    }
  }

  // Alles vom Zauberstab vergessen – beim Öffnen eines Gartens, beim
  // Schließen und Leeren des Editors (Luftbild und Raster brauchen einige
  // MB Speicher; die Ablage leert sich dabei selbst, siehe ablageLeeren).
  function zauberSitzungLeeren() {
    zauberVorschauWeg();
    zauber = null;
    zauberDaten = null;
    zauberHoehen = null;
    zauberLaden = null;
    // (Der Worker des Zauberstabs endet – mit ihm Luftbild und Raster.)
    if (zauberRechner) zauberRechner.beende();
    zauberRechner = null;
    katasterGebaeude = [];
  }

  // Der Rechner des Zauberstabs für diese Sitzung (siehe zauberRechner) –
  // beim ersten Gebrauch angelegt.
  function zauberRechnerDerSitzung() {
    if (!zauberRechner) zauberRechner = neuerZauberRechner();
    return zauberRechner;
  }

  // Die Vorschau verwerfen – auch einen Tipp, an dem noch gerechnet wird –
  // und Karte und Wartemarke räumen. Was von außen kam und auf das Ende der
  // Vorschau wartete, kommt gleich danach an die Reihe (siehe wennFrei).
  function zauberVorschauWeg() {
    const warOffen = zauberVorschauOffen();
    if (zauber) {
      zauber.nr++; // (eine Rechnung, die noch aussteht, zählt nicht mehr)
      zauber.tipp = null;
      zauber.erg = null;
      zauber.form = null;
      zauber.formen = new Map();
    }
    wartemarkeWeg();
    zeichneZauber();
    if (warOffen && wartetAufFrei.length) setTimeout(wartendeErledigen, 0);
  }
  // Neu ansetzen: die Vorschau verwerfen und eine Meldung dazu (nach einem
  // Wechsel des Typs, nach „Rückgängig“).
  function zauberNeuAnsetzen() {
    zauberVorschauWeg();
    if (zauber) {
      zauber.meldung = null;
      zauber.ebenUebernommen = false;
    }
  }

  // Ein Tipp auf die Karte, solange der Zauberstab gewählt ist: neu
  // ansetzen. Erst kommt die Wartemarke, dann wird gerechnet (siehe
  // zauberRechnen). Der zweite Tipp eines Doppeltipps – gleich danach und
  // fast an derselben Stelle – zählt nicht (merkeErstenKlick; so trifft er
  // auch keinen Knopf, der unter ihn gerückt ist).
  function zauberTipp(e) {
    const ereignis = e.originalEvent;
    merkeErstenKlick(ereignis);
    letzteSetzung = tippZeit(ereignis);
    zauberVorschauWeg();
    const z = zauber;
    z.meldung = null;
    z.tipp = [e.lngLat.lng, e.lngLat.lat];
    zeigeWartemarke(z.tipp);
    aktualisiere();
    zauberRechnen(z, z.nr);
  }

  // Die Vorschau zu einem Tipp rechnen – sobald Luftbild und Höhen da sind.
  // Gilt der Tipp bis dahin nicht mehr (neu angesetzt, Zauberstab beendet,
  // Editor geschlossen), geschieht nichts.
  function zauberRechnen(z, nr) {
    const gilt = () => aktiv && zauber === z && z.nr === nr;
    zauberDatenLaden().then(
      (daten) => {
        if (gilt()) zauberVorschauRechnen(z, daten);
      },
      (fehler) => {
        if (gilt()) zauberLadeFehler(z, fehler);
      },
    );
  }

  // Der Zauberstab selbst (zauberstab.js, gerechnet im Hintergrund – siehe
  // zauberRechner) – für den Tipp in „z“, mit dem gewählten Typ, den
  // Gebäuden von jetzt und dem, was im Plan darüber liegt. Lehnt er den Tipp
  // ab (außerhalb des Grundstücks, in einem Gebäude, ohne Daten, keine
  // Fläche zu umfahren), sagt die Leiste warum (tippText); sonst zeigt die
  // Karte die erste Stufe. Kam, während gerechnet wurde, ein Gebäude dazu
  // (die Antwort des Katasters auf eine Suche), wird mit ihm neu gerechnet.
  function zauberVorschauRechnen(z, daten) {
    const typ = aktiverTyp;
    const nr = z.nr;
    const gebaeude = zauberGebaeude();
    const gilt = () => aktiv && zauber === z && z.nr === nr;
    zauberRechnerDerSitzung()
      .tipp(daten, { nr, tipp: nachUtm(z.tipp), typ, objekte, gebaeude })
      .then(
        (erg) => {
          if (!gilt()) return;
          if (JSON.stringify(zauberGebaeude()) !== JSON.stringify(gebaeude)) {
            zauberVorschauRechnen(z, daten);
            return;
          }
          zauberVorschauZeigen(z, erg, typ, daten);
        },
        (fehler) => {
          if (!gilt()) return;
          // Ein Fehler im Programm: Er soll auffallen – und die Wartemarke
          // darf sich nicht ewig drehen.
          console.error(fehler);
          zauberVorschauZeigen(z, { geht: false, grund: "keine-flaeche" }, typ, daten);
        },
      );
  }

  // Das Ergebnis eines Tipps zeigen: die erste Stufe als Vorschau – oder,
  // ging es nicht, an ihrer Stelle den Grund in der Leiste.
  function zauberVorschauZeigen(z, erg, typ, daten) {
    if (erg.geht) {
      z.erg = { stufen: erg.stufen, start: erg.start, grenzeGefunden: erg.grenzeGefunden, hinweis: erg.hinweis };
      z.typ = typ;
      z.flug = daten.bild.flug;
      z.stufe = erg.start;
      z.form = erg.form;
      z.formStufe = erg.start;
      z.formen = new Map([[erg.start, erg.form]]);
    }
    wartemarkeWeg();
    if (!erg.geht) {
      z.tipp = null;
      z.erg = null;
      z.form = null;
      z.meldung = FV.tippText(erg.grund) || FV.LEISTE.zKeineFlaeche;
    }
    zeichneZauber();
    aktualisiere();
  }

  // Luftbild (oder Höhen) kamen nicht: Die Leiste sagt es. Der nächste Tipp
  // versucht es neu (die Ablage merkt sich keinen Fehler). Ein Abbruch – der
  // Editor wurde geschlossen oder zeigt einen anderen Garten – bleibt still.
  function zauberLadeFehler(z, fehler) {
    wartemarkeWeg();
    z.tipp = null;
    const grund = fehler && fehler.grund;
    if (grund === "abgebrochen") {
      aktualisiere();
      return;
    }
    if (fehler instanceof AnalyseFehler) console.warn("Luftbild (Zauberstab):", fehler.message);
    else console.error(fehler);
    z.meldung = grund === "zu-gross" ? FV.LEISTE.zZuGross : FV.LEISTE.zNichtErreichbar;
    aktualisiere();
  }

  // Luftbild und Höhen für den Zauberstab – aus der Ablage der Sitzung (je
  // Garten nur einmal geholt, siehe dort; die Suche nach Rasen und Wegen
  // nimmt dieselben). Rückgabe: Promise auf { bild, gitter, grundstueck }
  // (gitter: das Nötige aus dem Höhengitter, gitterKurz – null, wenn das
  // Höhenmodell nicht erreichbar ist: Dann rechnet der Zauberstab ohne
  // Höhenkante; grundstueck: die Flurstücke als Ringe in UTM) – so, wie der
  // Rechner im Hintergrund sie braucht (zauberDaten in rasenwege.js). Kommt
  // das Luftbild nicht, wird das Promise mit dem Fehler abgewiesen
  // (AnalyseFehler „nicht-erreichbar“ …) – gemerkt wird nur, was ankam: Der
  // nächste Versuch fragt neu. (Fehlten die Höhen oder das Infrarotbild,
  // nimmt der Zauberstab sie, sobald eine Suche sie geholt hat – siehe
  // zauberstabBeginnt.)
  function zauberDatenLaden() {
    if (zauberDaten) return Promise.resolve(zauberDaten);
    if (zauberLaden) return zauberLaden;
    const fuer = ablage; // die Sitzung, für die geladen wird
    const lauf = Promise.all([
      luftbildDerSitzung(),
      hoehenDerSitzung().catch((fehler) => {
        // (Wird der Editor geschlossen, ist das kein Grund, ohne Höhen zu
        // rechnen.)
        if (fehler instanceof HoehenFehler && fehler.grund === "abgebrochen") throw fehler;
        if (fehler instanceof HoehenFehler) console.warn("Höhenmodell (Zauberstab):", fehler.message);
        else console.error(fehler);
        return null;
      }),
    ]).then(([bild, gitter]) => {
      if (ablage !== fuer) throw new AnalyseFehler("abgebrochen", "Der Editor zeigt inzwischen einen anderen Garten.");
      zauberHoehen = gitter;
      zauberDaten = { bild, gitter: gitterKurz(gitter), grundstueck: flurstueckRinge() };
      return zauberDaten;
    });
    zauberLaden = lauf;
    const fertig = () => {
      if (zauberLaden === lauf) zauberLaden = null;
    };
    lauf.then(fertig, fertig);
    return lauf;
  }

  // Die Ringe der Flurstücke in UTM (für das Raster und den Zuschnitt).
  const flurstueckRinge = () => parcelsData.map((p) => p && p.ring25832).filter(Array.isArray);

  // Die Gebäude für den Zauberstab: die des Katasters, die diese Sitzung
  // kennt (auch die der Nachbarn, ohne die unterirdischen – wie bei der
  // Suche), UND die des Plans (gebaeudeAusPlan: alle Flächen der Gruppe
  // „Bebaut“, auch von Hand gezeichnete). Ringe in UTM.
  function zauberGebaeude() {
    const ausKataster = katasterGebaeude
      .filter((g) => g && !g.unterirdisch && Array.isArray(g.ring25832))
      .map((g) => g.ring25832);
    return [...ausKataster, ...FV.gebaeudeAusPlan(objekte)];
  }

  // Die Wartemarke an einer Stelle zeigen ([lng, lat]) – bzw. wegnehmen.
  function zeigeWartemarke(lngLat) {
    if (!wartemarke) {
      const el = document.createElement("div");
      el.className = "zauber-warte";
      el.setAttribute("aria-hidden", "true");
      const ring = document.createElement("span");
      ring.className = "zauber-warte__ring";
      el.append(ring);
      wartemarke = new maplibregl.Marker({ element: el });
    }
    wartemarke.setLngLat(lngLat).addTo(map);
  }
  function wartemarkeWeg() {
    if (wartemarke) wartemarke.remove();
  }

  // Die Vorschau auf die Karte zeichnen (oder wegnehmen): die Stücke der
  // gezeigten Form, umgerechnet in Länge und Breite.
  function zeichneZauber() {
    if (!map.getSource(SRC_OBJ)) return; // (die Karte hat ihre Ebenen noch nicht)
    const z = zauber;
    const features = [];
    if (z && z.form && z.typ) {
      const coordinates = z.form.ringe.map((ring) => [ring.map(nachLngLat)]);
      if (coordinates.length) {
        features.push({ type: "Feature", properties: { typ: z.typ }, geometry: { type: "MultiPolygon", coordinates } });
      }
    }
    map.getSource(SRC_ZAUBER).setData({ type: "FeatureCollection", features });
  }

  // „Kleiner“ und „Größer“: die nächste Stufe zeigen. Ist ihre Form noch
  // nicht gerechnet, kommt erst die Wartemarke, und der Hintergrund rechnet
  // sie (siehe zauberRechner). Kommt sie nicht (ein Fehler im Programm),
  // bleibt die bisherige Stufe.
  function zauberStufeWechseln(schritt) {
    if (!zauberVorschauOffen()) return;
    const z = zauber;
    const neu = z.stufe + schritt;
    if (neu < 0 || neu >= z.erg.stufen.length) return;
    z.stufe = neu;
    const nr = z.nr;
    // (Gilt das noch – oder wurde inzwischen neu angesetzt, weitergetippt,
    // eine andere Stufe gewählt?)
    const gilt = () => aktiv && zauber === z && z.nr === nr && !!z.erg && z.stufe === neu;
    const zeigen = (form) => {
      z.form = form;
      z.formStufe = neu;
      wartemarkeWeg();
      zeichneZauber();
      aktualisiere();
    };
    if (z.formen.has(neu)) {
      zeigen(z.formen.get(neu));
      return;
    }
    zeigeWartemarke(z.tipp);
    aktualisiere();
    const zurueck = () => {
      z.stufe = z.formStufe;
      wartemarkeWeg();
      aktualisiere();
    };
    zauberRechnerDerSitzung()
      .form({ nr, stufe: neu })
      .then(
        (form) => {
          // (Für denselben Tipp gemerkt, auch wenn inzwischen eine andere
          // Stufe gewählt ist.)
          if (form && aktiv && zauber === z && z.nr === nr) z.formen.set(neu, form);
          if (!gilt()) return;
          if (form) zeigen(form);
          else {
            console.error("Zauberstab: Die Form dieser Stufe kam nicht.");
            zurueck();
          }
        },
        (fehler) => {
          if (!gilt()) return;
          console.error(fehler); // (ein Fehler im Programm – er soll auffallen)
          zurueck();
        },
      );
  }
  btnKleiner.addEventListener("click", () => zauberStufeWechseln(-1));
  btnGroesser.addEventListener("click", () => zauberStufeWechseln(1));

  // „Übernehmen“: Die gezeigte Form wird ein Objekt des Plans – je Stück
  // eins, alle zusammen EIN Schritt für „Rückgängig“. Sie zählt wie von Hand
  // gezeichnet: Ein offener Vorschlag an derselben Stelle wird überflüssig
  // (siehe speichere). Der Zauberstab bleibt gewählt. Ein Stück, das schon
  // (fast) ganz unter Flächen desselben Typs liegt, wird nicht noch einmal
  // angelegt (schonEingezeichnet, je Stück für sich); bleibt keins übrig,
  // ändert sich nichts, und die Leiste sagt „Diese Fläche ist schon
  // eingezeichnet.“ (Fund F9 der Abnahme).
  btnUebernehmen.addEventListener("click", () => {
    if (!zauberVorschauOffen()) return;
    const z = zauber;
    if (!zauberFormBrauchbar(z.form)) return;
    const stuecke = FV.zauberstabObjekte(z.form, z.typ, z.flug);
    if (!stuecke.length) return;
    const neue = stuecke.filter((o) => !FV.schonEingezeichnet(o, objekte)).map((o) => ({ id: neueId(), ...o }));
    zauberVorschauWeg();
    if (!neue.length) {
      z.meldung = FV.LEISTE.zSchonDa;
      aktualisiere();
      return;
    }
    z.meldung = null;
    z.uebernommen++;
    z.ebenUebernommen = true;
    objekte.push(...neue);
    speichere();
    zeichneObjekte();
    aktualisiereMasse();
    aktualisiere();
  });

  btnUndo.addEventListener("click", () => {
    punkte.pop();
    letzteSetzung = -Infinity; // (der zurückgenommene Punkt zählt nicht mehr)
    zeichneFortschritt();
    aktualisiere();
  });

  // „Fläche fertig“ bzw. „Linie fertig“ – oder ein Tipp auf die erste Ecke
  // einer Fläche (siehe Klick auf die Karte): aus den gesetzten Punkten wird
  // ein Objekt.
  btnFinish.addEventListener("click", zeichnungFertig);
  function zeichnungFertig() {
    // Für „Rückgängig“: die Zeichnung, wie sie jetzt ist (siehe rueckgaengig).
    const zeichnung = { typ: aktiverTyp, modus, punkte: punkte.map((p) => [...p]) };
    const merken = () => (zuletztFertig = { ...zeichnung, nachher: letzterStand });
    if (modus === "linie") {
      if (punkte.length >= 2) {
        neuesObjekt(neueLinie());
        merken();
      }
      return;
    }
    if (punkte.length >= 3) {
      // Wurden die Ecken „über Kreuz“ angetippt, werden sie der Reihe nach
      // verbunden (siehe entwirre in formen.js) – sonst kreuzten sich die
      // Kanten, und aus einem Rechteck würden zwei Dreiecke.
      const ecken = entwirre(punkte);
      const entwirrt = ecken !== punkte;
      const ring = [...ecken, ecken[0]];
      // Liegen alle Ecken auf einer Linie, ist das noch keine Fläche.
      if (objektFlaeche({ art: "flaeche", coords: ring }) < MIN_FLAECHE_QM) {
        zeigeMeldung(HINWEIS_AUF_EINER_LINIE);
        return;
      }
      neuesObjekt({ id: neueId(), typ: aktiverTyp, art: "flaeche", coords: ring });
      merken();
      if (entwirrt) {
        zeigeMeldung("Die Ecken waren über Kreuz angetippt – sie sind jetzt der Reihe nach verbunden.");
      }
    }
  }

  // „Fertig“: beendet die Bearbeitung – oder das Setzen von Bäumen (ebenso
  // den Zauberstab, nachdem er etwas übernommen hat). Während „Ändern“
  // übernimmt es das angepasste Objekt (siehe aenderungFertig).
  btnConfirm.addEventListener("click", () => {
    if (aenderung) aenderungFertig();
    else if (modus === "baum" || modus === "zauberstab") beendeWerkzeug();
    else selektiere(null);
  });

  btnDelete.addEventListener("click", () => {
    if (!selektiertId) return;
    // Während „Ändern“: Dieses Objekt gibt es nicht – das zählt als „Gibt es
    // nicht“ (Statuszeile „Gelöscht · …“).
    if (aenderung && selektiertId === aenderung.objektId) {
      aenderungFertig({ loeschen: true });
      return;
    }
    objekte = objekte.filter((o) => o.id !== selektiertId);
    speichere();
    if (modus === "baum") {
      // Beim Setzen von Bäumen: nur den eben gesetzten Baum entfernen – das
      // Werkzeug bleibt gewählt.
      selektiertId = null;
      griffeWeg();
      zeichneObjekte();
      aktualisiereMasse();
      aktualisiere();
      return;
    }
    selektiere(null);
  });

  // „Ecke löschen“: die angetippte Ecke entfernen.
  btnEckeWeg.addEventListener("click", () => {
    const obj = gewaehltesObjekt();
    if (!eckeLoeschbar()) return;
    const ring = obj.coords;
    const nr = eckeGewaehlt.nr;
    ring.splice(nr, 1);
    // Bei einer Fläche: War es die erste Ecke, ist der Schlusspunkt jetzt die
    // neue erste.
    if (obj.art !== "linie" && nr === 0) ring[ring.length - 1] = [ring[0][0], ring[0][1]];
    speichere();
    griffeZeigen(obj); // neue Griffe
    // Jetzt ist keine Ecke mehr gewählt. „Ecke löschen“ bleibt aber
    // (ausgegraut) stehen, bis die nächste Ecke angetippt ist – siehe
    // aktualisiere. Ein zweiter Klick oder ein zweites Entf löscht so nicht
    // versehentlich die ganze Fläche.
    eckeGewaehlt = { id: obj.id, nr: null };
    zeichneObjekte();
    aktualisiereMasse();
    aktualisiere();
  });

  // Das gewählte Werkzeug beenden: eine laufende Zeichnung verwerfen (was
  // schon gesetzt ist – etwa Bäume –, bleibt), zurück in den neutralen Modus.
  function beendeWerkzeug() {
    punkte = [];
    zeichneFortschritt();
    aktiverTyp = null;
    zeigeGewaehltenTyp();
    selektiertId = null;
    griffeWeg();
    modus = "neutral";
    zeichneObjekte();
    aktualisiereMasse();
    aktualisiere();
  }
  btnCancel.addEventListener("click", beendeWerkzeug);

  // „Restfläche als Rasen“: legt den Rest-Rasen an – Grundstücksfläche minus
  // alle anderen Flächen (Bäume bleiben außen vor: Rasen darf unter ihnen
  // liegen). Von da an passt er sich selbst an.
  btnRest.addEventListener("click", () => {
    const frei = freieFlaeche(parcelGeom, objekte);
    if (frei === null) {
      zeigeMeldung("Die freie Fläche lässt sich gerade nicht berechnen.");
      return;
    }
    if (frei.length === 0) {
      zeigeMeldung("Es ist keine freie Fläche mehr übrig.");
      return;
    }
    const rest = neuerRestRasen(frei);
    // Der Rest-Rasen füllt alles Freie mit Rasen: Offene Vorschläge für
    // Rasen (Teil B) braucht es dann nicht mehr – Terrassen, Wege,
    // Stellplätze und Pools bleiben. (handAenderungen lässt den Rest-Rasen
    // aus – er passt sich ja von selbst an –, darum eigens hier; Bauplan
    // C8.)
    if (offenVon("B").length) {
      const offen = FV.entfallenDurch(flaechenvorschlaege.offen, [rest]);
      if (offen.length !== flaechenvorschlaege.offen.length) flaechenvorschlaege = { ...flaechenvorschlaege, offen };
    }
    neuesObjekt(rest);
  });

  // -----------------------------------------------------------------------
  // Die Ablage der Sitzung: Höhen und Luftbild (Fahrplan-Schritt 4)
  // -----------------------------------------------------------------------
  // Was der Editor für den offenen Garten beim Land holt – das Höhenmodell
  // (Bäume, Hecken und Gartenhäuser, Schritt 2) und das Luftbild zum Rechnen
  // (Farb- und Infrarotbild für Rasen und Wege und den Zauberstab,
  // Fahrplan-Schritt 4) –, liegt in einer Ablage (neueAblage in
  // analysebild.js): Jedes kommt je Garten nur EINMAL. Eine laufende Anfrage
  // wird geteilt, was ankam, gemerkt – ein Fehler nicht (der nächste Versuch
  // fragt neu). So brauchen die Suche der Bäume und Hecken, die Suche nach
  // Rasen und Wegen und der Zauberstab je eine Anfrage, und ein zweites
  // „Automatisch ergänzen“ im selben Editor fragt das Höhenmodell nicht noch
  // einmal.
  // Die Ablage lebt genau eine Sitzung: Das Öffnen eines Gartens (starten)
  // legt sie an, „Schließen“ und leeren() räumen sie weg – samt allem, was
  // noch unterwegs ist (die Bilder brauchen einige MB Speicher).
  //   hoehenDerSitzung(signal)    → Promise auf das Höhengitter (wie
  //                                 ladeHoehen in hoehen.js, mit 15 m Rand).
  //                                 Fehler wie dort (HoehenFehler mit Grund
  //                                 „zu-gross“, „nicht-erreichbar“ …); bricht
  //                                 „signal“ ab oder wird die Ablage geleert:
  //                                 HoehenFehler „abgebrochen“ (still zu
  //                                 behandeln – es ist kein Fehler).
  //   luftbildDerSitzung(signal)  → Promise auf das Analysebild (wie
  //                                 ladeAnalysebild in analysebild.js). Die
  //                                 Flugdaten, die die Luftbild-Zeile schon
  //                                 kennt, gehen als „bekannteDaten“ mit –
  //                                 diese Kacheln fragt die Analyse nicht
  //                                 noch einmal. Fehler: AnalyseFehler
  //                                 („zu-gross“, „nicht-erreichbar“,
  //                                 „abgebrochen“ …).
  //   ablageVorhanden()           → { bild, hoehen } (was schon da ist, je
  //                                 null) – oder null, wenn noch nichts da
  //                                 ist.
  // „signal“: ein AbortSignal des Aufrufers. Brechen alle ab, die auf eine
  // Anfrage warten, bricht die Ablage die Anfrage selbst ab.
  // (Die Höhen holt schon die Suche der Bäume und Hecken über die Ablage;
  // luftbildDerSitzung und ablageVorhanden sind für Rasen und Wege und den
  // Zauberstab da – Einbau C8 und C9.)
  function ablageAnlegen() {
    ablageLeeren();
    ablage = neueAblage({
      laden: (parcels, angaben) =>
        ladeAnalysebild(parcels, {
          ...angaben,
          bekannteDaten: optionen.luftbild ? optionen.luftbild.flugdaten() : null,
        }),
      ladeHoehen,
      dienste: { luftbild: optionen.luftbildDienst, hoehen: optionen.hoehenDienst },
    });
  }
  function ablageLeeren() {
    if (ablage) ablage.leere();
    ablage = null;
  }
  // Der Schlüssel des Gartens in der Ablage: die Kennungen seiner Flurstücke.
  const ablageSchluessel = () => schluesselFuer(parcelsData);
  function hoehenDerSitzung(signal) {
    if (!ablage) return Promise.reject(new HoehenFehler("abgebrochen", "Der Editor ist geschlossen."));
    return ablage.hoehen(ablageSchluessel(), parcelsData, { signal });
  }
  function luftbildDerSitzung(signal) {
    if (!ablage) return Promise.reject(new AnalyseFehler("abgebrochen", "Der Editor ist geschlossen."));
    return ablage.bild(ablageSchluessel(), parcelsData, { signal });
  }
  const ablageVorhanden = () => (ablage ? ablage.vorhanden(ablageSchluessel()) : null);

  // -----------------------------------------------------------------------
  // Die automatische Bestandsaufnahme: „Automatisch erfassen“ (im leeren
  // Plan) und „Automatisch ergänzen“ (im Plan mit Objekten)
  // -----------------------------------------------------------------------
  // Beide fragen zuerst das Kataster nach ALLEN Gebäuden im Rahmen um das
  // Grundstück – mit 15 m Rand, also auch nach denen der Nachbarn (bestand.js,
  // holeGebaeude) –, dann das Höhenmodell mit demselben Rand (hoehen.js,
  // ladeHoehen – über die Ablage der Sitzung, siehe oben: Was diese Sitzung
  // schon geholt hat, kommt aus ihr). Darin erkennt erkennung.js Bäume,
  // Hecken und Gartenhäuser;
  // die Gebäude braucht sie dafür (ein Dach sähe sonst aus wie eine
  // Baumkrone). Aus den Funden macht vorschlaege.js Vorschläge (ausErkennung)
  // und ordnet sie (ordne): Was schon im Plan steckt oder schon beantwortet
  // ist, fällt weg. Dann beginnt die Prüfung (siehe „Die Prüfung der
  // Vorschläge“). Der Unterschied der beiden:
  //   erfassen   Die eigenen Gebäude des Katasters kommen gleich in den Plan
  //              (wie in Schritt 1) – ein eigener Schritt für „Rückgängig“.
  //   ergänzen   Nichts kommt gleich in den Plan: Ein Gebäude des Katasters,
  //              das im Plan fehlt, wird ein Vorschlag wie die Funde
  //              („Garage laut Kataster“, siehe ausKataster).
  // Die neuen Vorschläge ersetzen die offenen von früher (was davon noch da
  // ist, hat die Suche wiedergefunden); die Antworten bleiben. Auch das ist
  // ein eigener Schritt für „Rückgängig“.
  // Was die Leiste dabei sagt, steht in vorschlaege.js (LEISTE). Ist das
  // Kataster nicht erreichbar, endet die Suche dort: Ohne die Gebäude sucht
  // Grünriss keine Bäume. Ist das Höhenmodell nicht erreichbar, bleibt es
  // beim Erfassen bei den Gebäuden; beim Ergänzen ändert sich gar nichts.
  // Die Zeitgrenzen stehen in bestand.js und hoehen.js (je Anfrage 20 s).
  //
  // Rasen und Wege (Fahrplan-Schritt 4, Teil B): Mit den Höhen holt die
  // Suche gleichzeitig das Luftbild zum Rechnen (Farb- und Infrarotbild,
  // über die Ablage der Sitzung). Teil A (Bäume, Hecken …) beginnt, sobald
  // die Höhen da sind – er wartet nie auf das Luftbild. Teil B wird
  // gerechnet, sobald Luftbild, Höhen und Gebäude da sind – im Hintergrund
  // (hintergrund.js: ein Web Worker, sonst in Häppchen), so bleibt die
  // Seite dabei bedienbar. Ohne Höhen gibt es keinen Teil B (Kronen,
  // Hecken, Autos und Dächer ließen sich nicht vom Rasen trennen). Geprüft
  // wird Teil B nach Teil A (siehe teilBAngekommen); seine Vorschläge
  // ersetzen die offenen von früher (die Antworten bleiben). Kommt das
  // Luftbild nicht oder ist das Grundstück zu groß dafür, sagt die Leiste
  // das (Texte in flaechenvorschlaege.js) – Teil A läuft normal weiter. Die
  // Suche läuft, bis auch Teil B da ist.
  // Was von außen kommt, wartet, solange ein Griff gezogen wird oder „Ändern“
  // läuft (siehe wennFrei). Wird gerade gezeichnet oder ein Objekt
  // bearbeitet, bleibt das, wie es ist: Die Vorschläge warten dann, bis man
  // „Vorschläge prüfen“ wählt – die Leiste sagt, dass welche offen sind.
  // „Schließen“ (und das Öffnen eines anderen Gartens) bricht die Suche ab,
  // samt den Anfragen, die noch unterwegs sind (siehe sucheAbbrechen).
  btnAuto.addEventListener("click", () => sucheBeginnen("erfassen"));
  btnErgaenzen.addEventListener("click", () => sucheBeginnen("ergaenzen"));

  // Eine Suche beginnen („art“: "erfassen" oder "ergaenzen").
  function sucheBeginnen(art) {
    if (!aktiv || suche) return;
    nameUebernehmen(); // (ein eben getippter Name ist ein eigener Schritt)
    hinweisNachPruefung = null; // (eine ältere Meldung gilt nicht mehr)
    hinweisB = null; // (ebenso eine ältere zu Rasen und Wegen)
    teilBZuletzt = null; // (… und deren Ergebnis: Jetzt kommt ein neues)
    const s = {
      nr: ++sucheNr,
      art,
      text: art === "erfassen" ? LEISTE.erfasse : LEISTE.sucheErgaenzen,
      abbruch: new AbortController(),
      // Nur die Anfragen und die Rechnung für Rasen und Wege (siehe
      // sucheAusfuehren) – sie bricht auch ab, wenn die ganze Suche abbricht.
      abbruchB: new AbortController(),
      mitTeilB: false,
      hinweisA: null,
      // Was sie findet, solange es noch warten muss (siehe wennFrei)
      gebaeude: null,
      teilA: null,
      teilB: null,
    };
    suche = s;
    aktualisiere();
    sucheAusfuehren(s).catch((fehler) => {
      // Ein Fehler im Programm (nicht im Netz – das fängt sucheAusfuehren
      // selbst ab): Er soll auffallen, und die Suche darf nicht ewig als
      // „laufend“ stehen bleiben.
      console.error(fehler);
      if (suche === s) sucheEnde(null);
    });
  }

  // Die laufende Suche abbrechen (beim Schließen, Leeren und Öffnen eines
  // Gartens): Ihre Anfragen brechen ab, und was noch kommt, zählt nicht mehr.
  function sucheAbbrechen() {
    if (!suche) return;
    suche.abbruch.abort();
    suche.abbruchB.abort(); // (auch den Worker für Rasen und Wege)
    suche = null;
  }

  // Die Suche ist zu Ende – „hinweis“: was die Leiste jetzt einmal sagt
  // (oder null). Läuft gerade die Prüfung (man kann sie während der Suche
  // öffnen), ist die Leiste verborgen: Dann kommt die Meldung, sobald die
  // Prüfung endet (Fund der Prüfung von Schritt 2 – „Das Höhenmodell ist
  // gerade nicht erreichbar …“ war sonst nie zu sehen).
  function sucheEnde(hinweis) {
    suche = null;
    if (pruefung) hinweisNachPruefung = hinweis;
    else einmalHinweis = hinweis;
    aktualisiere();
  }

  // Der Ablauf einer Suche „s“ (siehe sucheBeginnen).
  async function sucheAusfuehren(s) {
    const { nr, art } = s;
    const signal = s.abbruch.signal;
    // Gilt diese Suche noch? Nach „Schließen“ oder nach dem Öffnen eines
    // anderen Gartens nicht mehr – dann gehört nichts mehr hierher (sonst
    // lägen ihre Gebäude plötzlich auf einer aufgeräumten Karte).
    const gilt = () => aktiv && suche !== null && suche.nr === nr;
    // Was in den Plan oder die Leiste kommt, wartet, solange ein Griff
    // gezogen wird, „Ändern“ läuft oder der Zauberstab eine Vorschau zeigt –
    // der Reihe nach (siehe wennFrei). Was dabei in den Plan soll, steht
    // vorher an der Suche (s.gebaeude, s.teilA, s.teilB): So ist es schon
    // gespeichert, während es wartet.
    // Kommt es an, während der Zauberstab gewählt ist, beginnt danach keine
    // Prüfung von selbst (nachDemZauberstab) – auch nicht, wenn man ihn mit
    // einer Vorschau auf der Karte beendet und es erst dann an die Reihe
    // kommt: Man hat gerade gezeichnet. Die Leiste sagt, was offen ist.
    const danach = (aufgabe) => {
      const nachDemZauberstab = modus === "zauberstab";
      wennFrei(() => {
        if (gilt()) aufgabe({ nachDemZauberstab });
      });
    };

    // 1. Das Kataster: alle Gebäude im Rahmen um das Grundstück, mit Rand.
    let gebaeude;
    try {
      gebaeude = await holeGebaeude(parcelsData, { rand: RAND_M, signal });
    } catch (fehler) {
      if (!gilt()) return;
      console.error(fehler);
      danach(() =>
        sucheEnde(art === "erfassen" ? LEISTE.katasterNichtErreichbar : LEISTE.katasterNichtErreichbarErgaenzen),
      );
      return;
    }
    if (!gilt()) return;
    // Die Gebäude des Katasters merkt sich die Sitzung auch für den
    // Zauberstab: Er sperrt sie – auch die der Nachbarn (siehe „Der
    // Zauberstab“).
    katasterGebaeude = gebaeude;
    // Die eigenen Gebäude: auf dem Grundstück und mit einem Typ (so filtert
    // auch erfasseGebaeude in bestand.js – ohne Bauteile, Unterirdisches und
    // Winziges).
    const eigene = gebaeude.filter((g) => g.imGrundstueck && g.typ);
    if (art === "erfassen") {
      s.gebaeude = gebaeudeAlsObjekte(eigene);
      danach(() => {
        suche.text = LEISTE.sucheNachKataster(eigene.length);
        // Wird gerade gezeichnet, steht das einmal an Stelle des Hinweises
        // zum Zeichnen (ohne Werkzeug steht es ohnehin da, siehe aktualisiere).
        if (modus !== "neutral") einmalHinweis = suche.text;
        const neue = s.gebaeude;
        s.gebaeude = null;
        gebaeudeEintragen(neue);
      });
    }

    // 2. Das Höhenmodell – mit demselben Rand, über die Ablage der Sitzung
    //    (hat diese Sitzung die Höhen schon geholt, kommen sie von dort –
    //    siehe „Die Ablage der Sitzung“). Ist das Grundstück zu groß dafür,
    //    kommen beim Ergänzen trotzdem die Gebäude des Katasters.
    //    Gleichzeitig das Luftbild für Rasen und Wege (Teil B) – es wird erst
    //    in Schritt 4 gebraucht; Teil A wartet nicht darauf. (Kommt Teil B
    //    nicht zum Zug, bricht seine Anfrage ab: beendeTeilB.)
    const luftbild = luftbildDerSitzung(s.abbruchB.signal);
    luftbild.catch(() => {}); // (Fehler behandelt Schritt 4)
    const beendeTeilB = () => s.abbruchB.abort();
    let gitter = null;
    let zuGross = false;
    try {
      gitter = await hoehenDerSitzung(signal);
    } catch (fehler) {
      if (!gilt()) return;
      beendeTeilB();
      // Abgebrochen, obwohl die Suche noch gilt (die Ablage wurde geleert):
      // kein Fehler – still, ohne Meldung. (Beim Schließen kommt das nicht
      // vor: Dort endet die Suche vorher, siehe beenden.)
      if (fehler instanceof HoehenFehler && fehler.grund === "abgebrochen") {
        danach(() => sucheEnde(null));
        return;
      }
      if (fehler instanceof HoehenFehler && fehler.grund === "zu-gross") {
        zuGross = true;
      } else {
        // Nicht erreichbar (das kommt vor – darum nur eine Warnung); ein
        // anderer Fehler ist einer im Programm.
        if (fehler instanceof HoehenFehler) console.warn("Höhenmodell:", fehler.message);
        else console.error(fehler);
        danach(() =>
          sucheEnde(
            art === "erfassen" ? LEISTE.hoehenNichtErreichbar(eigene.length) : LEISTE.hoehenNichtErreichbarErgaenzen,
          ),
        );
        return;
      }
    }
    if (!gilt()) return;

    // 3. Erkennen – mit allen Gebäuden des Katasters, auch denen der
    //    Nachbarn, aber ohne die unterirdischen (die sieht das Höhenmodell
    //    nicht) – und Kandidaten daraus machen.
    const kandidaten = art === "ergaenzen" ? ausKataster(gebaeude) : [];
    let funde = 0;
    let stand = null;
    let genau = null;
    // Was das Höhenmodell an Bäumen und Hecken zeigt – für Teil B (unten)
    let ausHoehen = [];
    if (gitter) {
      const eingabe = {
        gitter,
        grundstueck: parcelsData.map((p) => p.ring25832).filter(Array.isArray),
        gebaeude: gebaeude.filter((g) => !g.unterirdisch).map((g) => g.ring25832),
      };
      // Kamen Höhen, aber keine einzige für das Grundstück (ein ganz
      // durchsichtiges Bild, etwa eine Lücke im Datenbestand – siehe
      // hoehen.js, „die vorsichtige Lesart“) – oder ließ sich gar nicht
      // rechnen? Dann hat die Suche nichts gesehen, und „nichts gefunden“
      // wäre falsch: Die offenen Vorschläge würden durch eine leere Liste
      // ersetzt, und die Leiste sagte „Nichts Neues gefunden – alles ist schon
      // im Plan oder geprüft.“ (Fund der Prüfung von Schritt 2). Es gilt
      // darum dasselbe wie bei einem Höhenmodell, das nicht erreichbar ist:
      // Beim Erfassen bleiben die Gebäude, beim Ergänzen ändert sich nichts.
      // (Die Ablage der Sitzung merkt sich eine solche Antwort nicht – nach
      // derselben Regel, warumLeer: Der nächste Versuch fragt neu.)
      const grund = warumLeer(eingabe);
      if (grund) {
        console.warn("Höhenmodell: keine Höhen für das Grundstück –", grund);
        beendeTeilB();
        danach(() =>
          sucheEnde(
            art === "erfassen" ? LEISTE.hoehenNichtErreichbar(eigene.length) : LEISTE.hoehenNichtErreichbarErgaenzen,
          ),
        );
        return;
      }
      stand = standAlsDatum(gitter.stand);
      genau = gitter.genau;
      ausHoehen = ausErkennung(erkenne(eingabe), { stand, genau });
      funde = ausHoehen.length;
      kandidaten.push(...ausHoehen);
    }
    // Nach Teil A kommt noch Teil B – aber nur mit Höhen (siehe oben).
    s.mitTeilB = !!gitter;
    if (!gitter) beendeTeilB();
    s.teilA = { art, kandidaten, funde, mitHoehen: !!gitter, stand, genau, zuGross, gebaeude: eigene.length };
    danach((wann) => {
      const angaben = s.teilA;
      s.teilA = null;
      vorschlaegeEintragen(angaben, wann);
    });
    if (!gitter) return;

    // 4. Rasen und Wege (Teil B): sobald auch das Luftbild da ist, im
    //    Hintergrund rechnen (siehe hintergrund.js) – mit dem Plan, wie er
    //    jetzt ist (was sich bis zum Eintragen noch ändert, ordnet
    //    teilBEintragen neu), und allen Gebäuden des Katasters im Rahmen.
    let bild;
    try {
      bild = await luftbild;
    } catch (fehler) {
      if (!gilt()) return;
      const grund = fehler instanceof AnalyseFehler ? fehler.grund : null;
      // Nicht abrufbar kommt vor (nur eine Warnung), zu groß ist eine
      // Grenze; ein anderer Fehler ist einer im Programm. Ein Abbruch ist
      // still (die Ablage wurde geleert).
      if (grund === "nicht-erreichbar") console.warn("Luftbild:", fehler.message);
      else if (grund !== "zu-gross" && grund !== "abgebrochen") console.error(fehler);
      const fehlerHinweis = grund === "zu-gross" ? FV.LEISTE.zuGross : grund === "nicht-erreichbar" ? FV.LEISTE.nichtErreichbar : null;
      danach((wann) => teilBAngekommen({ erg: null, fehlerHinweis }, wann));
      return;
    }
    if (!gilt()) return;
    const erledigtB = flaechenvorschlaege ? flaechenvorschlaege.erledigt : [];
    const planText = JSON.stringify(objekte);
    const erledigtText = JSON.stringify(erledigtB);
    let erg;
    try {
      erg = await rechneImHintergrund(
        {
          bild,
          gitter: gitterKurz(gitter),
          grundstueck: parcelsData.map((p) => p.ring25832).filter(Array.isArray),
          gebaeude: gebaeude.filter((g) => !g.unterirdisch).map((g) => g.ring25832),
          objekte,
          erledigt: erledigtB,
          // (C12) Was schon eingezeichnet ist, wird nicht noch einmal
          // erkannt: der Plan dieses Augenblicks – beim Erfassen samt den
          // eben übernommenen Gebäuden (siehe rasenwege.js, „bekannt“).
          bekannt: FV.bekanntAusPlan(objekte),
          // Hecken und Bäume aus dem Plan und aus der Suche im Höhenmodell
          // (auch die noch ungeprüften) sind keine abgestellten Autos.
          gehoelz: FV.gehoelzFuerAutos(objekte, ausHoehen),
        },
        { signal: s.abbruchB.signal },
      );
    } catch (fehler) {
      if (!gilt()) return;
      // (Ein Abbruch ist still; sonst ein Fehler im Programm – er soll
      // auffallen, die Suche aber nicht als „laufend“ stehen bleiben.)
      if (!fehler || fehler.name !== "AbortError") console.error(fehler);
      danach((wann) => teilBAngekommen({ erg: null, fehlerHinweis: null }, wann));
      return;
    }
    if (!gilt()) return;
    s.teilB = { erg, planText, erledigtText };
    danach((wann) => teilBAngekommen(s.teilB, wann));
  }

  // Die Gebäude aus dem Kataster als Objekte des Plans – mit ihrem Typ und
  // ihrer Herkunft, der Umriss geschlossen.
  function gebaeudeAlsObjekte(gebaeude) {
    return gebaeude.map(({ ring, typ, herkunft }) => {
      const r = [...ring];
      const a = r[0];
      const z = r[r.length - 1];
      if (a[0] !== z[0] || a[1] !== z[1]) r.push(a); // Ring schließen
      return { id: neueId(), typ, art: "flaeche", coords: r, herkunft };
    });
  }

  // Die Gebäude aus dem Kataster (siehe gebaeudeAlsObjekte) in den Plan
  // eintragen („Automatisch erfassen“). Sie kommen nicht von Hand – darum
  // machen sie auch keinen Vorschlag überflüssig („uebernommen“, siehe
  // speichere). Hat jemand schon einen Rest-Rasen angelegt, während die
  // Antwort des Katasters noch unterwegs war, passt er sich beim Speichern
  // gleich an die Gebäude an (siehe fuehreNach).
  function gebaeudeEintragen(gebaeude) {
    objekte.push(...gebaeude);
    // Gespeichert wird nur, wenn wirklich Gebäude dazukamen: Ein Garten
    // ohne jedes Objekt soll nicht in „Meine Gärten“ landen (und ein
    // gespeicherter nicht ohne Änderung neu geschrieben werden).
    if (gebaeude.length > 0) speichere({ uebernommen: true });
    // Neu zeichnen und bemaßen. Hat inzwischen jemand angefangen zu
    // zeichnen (die Antwort des Katasters kann dauern), bleibt das Werkzeug
    // samt der gesetzten Punkte, wie es ist.
    if (modus === "neutral") {
      selektiere(null);
    } else {
      zeichneObjekte();
      aktualisiereMasse();
      aktualisiere();
    }
  }

  // Die Vorschläge einer Suche eintragen (Schritt 3 in sucheAusfuehren).
  // Geordnet wird erst jetzt, mit dem Plan, wie er JETZT ist: Die Gebäude
  // des Katasters sind dann schon darin, und was die Nutzerin während der
  // Suche gezeichnet hat, zählt mit (ein Baum, den sie selbst gesetzt hat,
  // kommt nicht noch einmal als Vorschlag) – ebenso jede Antwort bis jetzt.
  //   kandidaten  aus ausKataster (beim Ergänzen) und ausErkennung
  //   funde       wie viele davon aus dem Höhenmodell kamen
  //   mitHoehen   kamen Höhen? (nicht, wenn das Grundstück zu groß war)
  //   stand       Datum der Höhen ("2024-06-29") oder null
  //   genau       "fein" oder "grob" (oder null ohne Höhen)
  //   zuGross     das Grundstück war zu groß für die Höhenabfrage
  //   gebaeude    wie viele Gebäude beim Erfassen in den Plan kamen
  // nachDemZauberstab: siehe danach in sucheAusfuehren
  function vorschlaegeEintragen(angaben, { nachDemZauberstab }) {
    const { art, funde, zuGross, gebaeude } = angaben;
    const { offen, neu } = teilAStand(angaben);
    if (neu) {
      vorschlaege = neu;
      // Der Hinweis am Ende der Prüfung („3 übernommen, 2 verworfen“) zählt
      // die Antworten ab jetzt.
      pruefStart.A = neu.erledigt.length;
      speichere({ uebernommen: true });
    }
    // Kommt nach Teil A noch Teil B (Rasen und Wege, siehe sucheAusfuehren)?
    // Dann läuft die Suche weiter, bis er da ist.
    const bKommt = !!suche && suche.mitTeilB;
    if (offen.length === 0) {
      // Nichts zu prüfen. Was die Leiste sagt: Beim Erfassen, wenn das
      // Höhenmodell gar nichts fand, „… hat das Höhenmodell nicht
      // gefunden“; fand es etwas, das schon im Plan steckt oder beantwortet
      // ist, „Nichts Neues gefunden …“ (so auch beim Ergänzen).
      let hinweis = LEISTE.nichtsNeues;
      if (zuGross) hinweis = LEISTE.zuGross;
      else if (art === "erfassen" && funde === 0) hinweis = LEISTE.nichtsGefunden(gebaeude);
      // (Lief noch die Prüfung früherer Vorschläge von Teil A, ist sie damit
      // vorbei – ihre offenen sind ersetzt. Eine von Teil B läuft weiter.)
      const pruefungA = !!pruefung && pruefung.teil === "A";
      if (bKommt) {
        // Teil B rechnet noch: Die Leiste sagt den Satz zu Teil A – und
        // dass jetzt Rasen und Wege gesucht werden (nur das, wenn beide
        // zusammen zu lang wären, siehe hinweiseZusammen). Kommt danach
        // keine Prüfung, gehört er auch an das Ende (siehe teilBWeiter).
        // „Nichts Neues gefunden …“ und „… ist nichts zu finden – jetzt
        // selbst einzeichnen.“ stimmen aber erst, wenn auch Teil B fertig ist
        // (gleich kommen vielleicht zwölf Vorschläge): Solange sagt die
        // Leiste nur, dass gesucht wird (Fund F7 der Abnahme).
        suche.hinweisA = hinweis;
        const erstAmEnde = hinweis === LEISTE.nichtsNeues || hinweis === LEISTE.nichtsGefunden(0);
        suche.text = erstAmEnde ? FV.LEISTE.sucheRasen : hinweiseZusammen(hinweis, FV.LEISTE.sucheRasen);
        if (modus !== "neutral") einmalHinweis = suche.text;
        if (pruefungA) pruefungBeenden();
        else aktualisiere();
        return;
      }
      if (pruefungA) {
        suche = null;
        pruefungBeenden(hinweis);
      } else if (pruefung) {
        suche = null;
        hinweisNachPruefung = hinweis;
        aktualisiere();
      } else {
        sucheEnde(hinweis);
      }
      return;
    }
    // Teil B rechnet vielleicht noch – dann sagt die Leiste das, sobald die
    // Prüfung ruht („Später“), und die Knöpfe der Suche bleiben gesperrt.
    if (bKommt) suche.text = FV.LEISTE.sucheRasen;
    else suche = null;
    if (pruefung) {
      // Läuft gerade die Prüfung früherer Vorschläge, geht sie mit den neuen
      // weiter – von vorn (Teil A vor Teil B).
      pruefungZeigen("A", TEILE.A.P.ersterDerLadung(offen), statusMitGesamt("A", "start", { offen }));
    } else if (modus === "neutral" && !zuGross && !nachDemZauberstab) {
      // Ohne Werkzeug beginnt gleich die Prüfung.
      pruefungBeginnen();
    } else {
      // Sonst (beim Zeichnen, beim Bearbeiten, nach dem Zauberstab – und wenn
      // die Bäume fehlen, weil das Grundstück zu groß war) sagt die Leiste,
      // was los ist; „Vorschläge prüfen (n)“ beginnt die Prüfung, wann man
      // will.
      einmalHinweis = zuGross ? LEISTE.zuGross : offenText();
      aktualisiere();
    }
  }

  // Was aus den Funden der Suche für Teil A („angaben“, siehe
  // vorschlaegeEintragen) würde, kämen sie jetzt in den Plan – ohne etwas zu
  // ändern: { offen, neu }. offen: die Vorschläge, mit den Objekten „plan“ und
  // den Antworten von jetzt geordnet; neu: der ganze neue Stand der
  // Vorschläge – oder null, wenn sich nichts änderte. (Gebraucht beim
  // Eintragen und beim Speichern, solange sie warten – siehe
  // standZumSpeichern. Läuft derweil „Ändern“ in Teil A, zählt diese Antwort
  // schon mit, siehe vorschlaegeZumSpeichern.)
  function teilAStand({ kandidaten, mitHoehen, stand, genau }, plan = objekte) {
    const alt = vorschlaegeZumSpeichern("A");
    const erledigt = alt ? alt.erledigt : [];
    // (Die bisher offenen Vorschläge gehen mit: Was davon wiederkommt, hält
    // nur fern, was ihn auch beim Zeichnen hätte entfallen lassen – nicht,
    // was inzwischen aus einem anderen Vorschlag übernommen wurde. Siehe
    // ordne in vorschlaege.js.)
    const offen = ordne(kandidaten, { objekte: plan, erledigt, stand, offen: alt ? alt.offen : [] });
    // Hat sich etwas geändert? Gab es vorher keine offenen Vorschläge und
    // jetzt auch keine, bleibt alles, wie es war – es wird nichts
    // gespeichert (ein leerer Garten landet so auch nicht in „Meine
    // Gärten“), und „Rückgängig“ bekommt keinen leeren Schritt, der nichts
    // Sichtbares zurücknähme. (Hat in diesem Garten noch keine Suche etwas
    // vorgeschlagen, fehlt das Feld „vorschlaege“ darum auch nach einer
    // Suche ohne Fund – für den Plan ändert sich ja nichts.)
    if (offen.length === 0 && !(alt && alt.offen.length > 0)) return { offen, neu: null };
    // Stand und Genauigkeit sind die der Höhen dieser Suche – ohne Höhen
    // (Grundstück zu groß) bleiben die der früheren Suche.
    const neu = {};
    const neuerStand = mitHoehen ? stand : alt && alt.stand;
    const neueGenauigkeit = mitHoehen ? genau : alt && alt.genau;
    if (neuerStand) neu.stand = neuerStand;
    if (neueGenauigkeit) neu.genau = neueGenauigkeit;
    // Wie viele es sind – die Zahl hinter „von“ in „Vorschlag 4 von 9“
    // (ordne nummeriert sie von 1 an).
    if (offen.length) neu.gesamt = offen.length;
    neu.offen = offen;
    neu.erledigt = [...erledigt];
    return { offen, neu };
  }

  // Teil B ist gerechnet – oder es ging nicht (Schritt 4 in sucheAusfuehren).
  // „bereit“: { erg, planText, erledigtText } – erg: das Ergebnis der Kette
  // (rasenwege.js), planText und erledigtText: Plan und Antworten von Teil B
  // beim Rechnen (als Text) – oder { erg: null, fehlerHinweis } (das
  // Luftbild kam nicht, das Grundstück ist zu groß …; der Hinweis aus
  // flaechenvorschlaege.js, null bei einem Abbruch oder Fehler im
  // Programm). Damit ist die Suche zu Ende; wie es weitergeht, steht in
  // teilBWeiter („wann“: seine Angabe nachDemZauberstab).
  function teilBAngekommen(bereit, wann) {
    const s = suche;
    suche = null;
    // (Der Satz zu Teil A geht mit: Kommt danach keine Prüfung, steht er am
    // Ende vorn – siehe teilBWeiter. „wartetAuf“: worauf Teil B gerade
    // wartet – siehe dort.)
    teilBBereit = { ...bereit, hinweisA: (s && s.hinweisA) || null, wartetAuf: null };
    teilBWeiter(wann);
  }

  // Was mit dem bereitliegenden Teil B (teilBBereit) jetzt geschieht – gleich,
  // wenn er ankommt (teilBAngekommen), und noch einmal, wenn der Zauberstab
  // endet, auf den er gewartet hat (zauberstabEndet):
  //   - Läuft gerade die Prüfung von Teil A (mit offenen Vorschlägen),
  //     wartet Teil B (wartetAuf "pruefung") – bis Teil A durch ist,
  //     „Später“ oder „Schließen“; erst dann wird er ein eigener Schritt für
  //     „Rückgängig“.
  //   - Ist der Zauberstab gewählt, wartet er ebenso (wartetAuf
  //     "zauberstab"), bis man ihn beendet (oder „Schließen“): Wer mit dem
  //     Zauberstab eine Fläche nach der anderen übernimmt, dem nähme das
  //     nächste „Rückgängig“ sonst die Vorschläge statt der letzten Fläche
  //     weg (Einbau C8 und C9 zusammen). Danach kommt er als eigener Schritt
  //     – ohne dass gleich seine Prüfung beginnt (nachDemZauberstab): Die
  //     Leiste sagt, was offen ist, „Vorschläge prüfen (n)“ beginnt sie. (So
  //     auch, wenn er hinter einer Vorschau wartete – siehe wennFrei – und
  //     man den Zauberstab mit ihr beendet.)
  //   - Sonst kommt er gleich in den Plan (teilBEintragen). Ohne Werkzeug
  //     und ohne offene Vorschläge von Teil A beginnt dann gleich seine
  //     Prüfung; sonst sagt die Leiste einmal, was los ist – der Satz zu
  //     Teil A (kam zu ihm keine Prüfung) oder dass Vorschläge offen sind,
  //     und dahinter der zu Rasen und Wegen (hinweiseZusammen).
  //   - Lief die Prüfung früherer Vorschläge von Teil B, geht sie mit den
  //     neuen weiter – von vorn.
  // Solange er wartet, steht er schon im gespeicherten Garten (siehe
  // sichereWartendes).
  function teilBWeiter({ nachDemZauberstab = false } = {}) {
    const b = teilBBereit;
    if (!b) return;
    if (pruefung && pruefung.teil === "A" && offenVon("A").length > 0) {
      b.wartetAuf = "pruefung";
      sichereWartendes();
      aktualisiere();
      return;
    }
    if (modus === "zauberstab") {
      b.wartetAuf = "zauberstab";
      sichereWartendes();
      aktualisiere();
      return;
    }
    const neu = teilBEintragen();
    const offenB = offenVon("B");
    if (pruefung) {
      // (Teil A ist eben durch, und „Ändern“ endet gerade: Gleich zeigt
      // weiterNachAntwort Teil B – siehe aenderungFertig.)
      if (pruefung.teil === "A") return;
      if (!neu) return; // (Teil B hat sich nicht geändert – die Prüfung bleibt, der Hinweis kommt an ihrem Ende)
      if (offenB.length) pruefungZeigen("B", TEILE.B.P.ersterDerLadung(offenB), statusMitGesamt("B", "start", { offen: offenB }));
      else pruefungBeenden();
      return;
    }
    if (!nachDemZauberstab && modus === "neutral" && offenB.length > 0 && offenVon("A").length === 0) {
      // (hinweisB kommt am Ende dieser Prüfung, siehe pruefungBeenden.)
      pruefungBeginnen();
      return;
    }
    einmalHinweis = hinweiseZusammen(offenText() || b.hinweisA || null, hinweisB);
    hinweisB = null;
    aktualisiere();
  }

  // Teil B (teilBBereit) kommt in den Plan: Seine neuen Vorschläge ersetzen
  // die offenen von früher (die Antworten bleiben, wie in Teil A) – ein
  // eigener Schritt für „Rückgängig“. Geordnet wurde im Hintergrund mit dem
  // Plan, wie er beim Rechnen war; hat er sich seitdem geändert (etwas
  // gezeichnet, Vorschläge von Teil A übernommen) oder kamen Antworten
  // dazu, wird hier mit dem Plan von jetzt neu geordnet – so kommt nichts,
  // was inzwischen im Plan liegt. War vorher nichts offen und ist jetzt
  // nichts zu prüfen, ändert sich nichts (und nichts wird gespeichert). Was
  // die Leiste zu Rasen und Wegen sagen soll, steht danach in hinweisB
  // (siehe hinweisNachSuche in flaechenvorschlaege.js). War Teil A schon
  // durch, merkt sich teilBZuletzt das Ergebnis für „Rückgängig“ (siehe
  // stelleHer). Rückgabe: true, wenn sich die Vorschläge von Teil B geändert
  // haben.
  function teilBEintragen() {
    const b = teilBBereit;
    teilBBereit = null;
    if (!b) return false;
    if (!b.erg) {
      // Ohne Ergebnis bleibt alles, wie es war. (Im leeren Plan steht danach
      // wieder „Automatisch erfassen“ – dann nicht „… später über
      // „Automatisch ergänzen““.)
      hinweisB = b.fehlerHinweis === FV.LEISTE.nichtErreichbar && objekte.length === 0 ? FV.LEISTE.nichtErreichbarLeer : b.fehlerHinweis || null;
      return false;
    }
    const { offen, neu } = teilBStand(b);
    hinweisB = FV.hinweisNachSuche({
      hinweise: b.erg.hinweise,
      flug: b.erg.flug,
      zahl: offen.length,
      rasen: offen.filter((v) => v.objekt.typ === "rasen").length,
      decken: b.erg.decken,
    });
    if (!neu) return false;
    const vorher = JSON.stringify(flaechenvorschlaege);
    flaechenvorschlaege = neu;
    pruefStart.B = neu.erledigt.length;
    speichere({ uebernommen: true });
    teilBZuletzt = offenVon("A").length === 0 ? { b, vorher } : null;
    return true;
  }

  // Was aus dem bereitliegenden Teil B „b“ (mit Ergebnis) würde, käme er
  // jetzt in den Plan – ohne etwas zu ändern: { offen, neu }, wie teilAStand:
  // offen: seine Vorschläge, mit den Objekten „plan“ und den Antworten von
  // jetzt geordnet; neu: der ganze neue Stand der Vorschläge für Rasen und
  // Wege – oder null, wenn sich nichts änderte. (Läuft derweil „Ändern“ in
  // Teil B, zählt diese Antwort schon mit – siehe vorschlaegeZumSpeichern.)
  function teilBStand(b, plan = objekte) {
    const alt = vorschlaegeZumSpeichern("B");
    const erledigt = alt ? alt.erledigt : [];
    const gleich = b.planText === JSON.stringify(plan) && b.erledigtText === JSON.stringify(erledigt);
    const offen = gleich ? b.erg.offen : FV.ordne(b.erg.kandidaten, { objekte: plan, erledigt });
    if (offen.length === 0 && !(alt && alt.offen.length > 0)) return { offen, neu: null };
    // Der Stand ist das Flugdatum des Luftbilds (fehlt es, fehlt er – nie
    // das Datum der Höhen); dazu, wie viele die Suche brachte („gesamt“,
    // die Zahl hinter „von“).
    const neu = { ...FV.neuerZustand(b.erg.flug && b.erg.flug.datum), offen, erledigt: [...erledigt] };
    if (offen.length) neu.gesamt = offen.length;
    return { offen, neu };
  }

  btnClose.addEventListener("click", () => beenden());

  // „Plan ansehen“ (Fahrplan-Schritt 3): das Blatt mit dem Bestandsplan.
  // Erst einen eben getippten Namen übernehmen (wie beim Schließen), dann
  // den Plan so weitergeben, wie er gerade im Editor ist – auch wenn das
  // Speichern zuletzt nicht geklappt hat (siehe speicherFehler): Dann ist der
  // Plan im Editor neuer als der im Speicher. (Ebenso die Vorschläge für
  // Rasen und Wege: Im gespeicherten Garten stehen auch solche, die noch
  // warten – das Blatt zählt wie der Editor.) main.js lädt die Planansicht
  // und öffnet das Blatt (siehe zeigePlanFuer); dauert das Laden, sagt es das
  // hier in der Leiste („Plan wird geladen …“, siehe zeigeHinweis). Geht es
  // nicht, kommt eine Meldung zurück – sie steht dann einmal in der Leiste,
  // wenn der Editor noch offen ist (und noch denselben Garten zeigt).
  // (Der Klick geht mit: Ein zweiter Tipp eines Doppeltipps an derselben
  // Stelle zählt auf dem Blatt dann nicht – siehe DOPPELTIPP_MS in
  // planansicht.js.)
  btnPlan.addEventListener("click", async (ereignis) => {
    nameUebernehmen();
    if (!aktiv || !garten || !optionen.beimPlanAnsehen) return;
    const fuerGarten = garten;
    const meldung = await optionen.beimPlanAnsehen({ ...garten, objekte, flaechenvorschlaege: wartenderTeilB() || flaechenvorschlaege }, ereignis);
    // (Nur schreiben, nicht ansagen: Das hat main.js schon getan – siehe
    // sagePlanAn dort.)
    if (meldung && aktiv && garten === fuerGarten) hint.textContent = meldung;
  });

  // Kurz nach dem Öffnen zählen auch Klicks auf die Werkzeugleiste noch nicht
  // (siehe START_SPERRE_MS). Ebenso der zweite Klick eines Doppelklicks, wenn
  // er etwas anderes träfe als der erste (siehe DOPPELKLICK_MS): Nach
  // „Fläche fertig“ etwa steht dort jetzt „Löschen“. (Zweimal derselbe Knopf
  // zählt dagegen zweimal – etwa „Punkt zurück“ oder „Rückgängig“. Nur ein
  // Typ-Knopf nicht: Der zweite Klick schaltete das Werkzeug gleich wieder
  // aus.) Wir fangen solche Klicks ab, bevor sie einen Knopf erreichen. Die
  // Bedienung per Tastatur bleibt davon unberührt: Dort hat das
  // Klick-Ereignis die Zählung 0.
  // Die Rand-Pfeile der Typen-Reihe blättern nur (siehe pfeilUnter): Jeder
  // Tipp auf sie zählt, auch zwei kurz hintereinander. Gemerkt wird ein
  // solcher Tipp trotzdem – ist der Pfeil beim zweiten Tipp verschwunden
  // (die Reihe ist am Ende angekommen), wählt der zweite Tipp nicht den Typ,
  // der darunter zum Vorschein kam.
  toolbar.addEventListener(
    "click",
    (e) => {
      if (e.detail === 0) return;
      const abfangen = () => {
        e.stopPropagation();
        e.preventDefault();
      };
      if (inStartSperre(e)) {
        abfangen();
        return;
      }
      const knopf = e.target && e.target.closest ? e.target.closest("button") : null;
      const aufPfeil = !!pfeilUnter(e);
      if (istZweiterKlick(e)) {
        const wiederPfeil = aufPfeil && ersterKlick.knopf === chipBox;
        const andererKnopf = knopf !== ersterKlick.knopf;
        const typKnopf = !!knopf && knopf.classList.contains("chip");
        // Die Antworten der Prüf-Karte („data-einmal“) zählen auch als
        // derselbe Knopf nur einmal: Nach „Stimmt“ zeigt die Karte schon den
        // nächsten Vorschlag – der zweite Klick eines Doppelklicks beantwortete
        // ihn, ohne dass ihn jemand gesehen hat.
        const antwortKnopf = !!knopf && knopf.hasAttribute("data-einmal");
        if (!wiederPfeil && (andererKnopf || typKnopf || antwortKnopf)) {
          abfangen();
          return;
        }
      }
      // „Alle n übernehmen“ in Teil B gleich nach einer Antwort auf Teil A,
      // an derselben Stelle: Der Tipp galt noch der Karte davor (siehe
      // ALLE_SPERRE_MS).
      const teilJetzt = pruefung && pruefung.teil;
      if (knopf && knopf.id === "pk-alle" && teilJetzt === "B" && letzterKlickTeilA && tippZeit(e) <= letzterKlickTeilA.bis) {
        const weg = Math.hypot(e.clientX - letzterKlickTeilA.x, e.clientY - letzterKlickTeilA.y);
        if (weg <= DOPPELTIPP_PX) {
          abfangen();
          return;
        }
      }
      if (knopf && teilJetzt === "A") letzterKlickTeilA = { bis: tippZeit(e) + ALLE_SPERRE_MS, x: e.clientX, y: e.clientY };
      // Nur ein Klick auf einen Knopf (oder einen Rand-Pfeil) kann etwas
      // verändern – nur er zählt als erster Klick eines Doppelklicks.
      if (aufPfeil) merkeErstenKlick(e, chipBox);
      else if (knopf) merkeErstenKlick(e, knopf);
    },
    true,
  );

  // -----------------------------------------------------------------------
  // Editor schließen (alles bleibt gespeichert und sichtbar).
  // -----------------------------------------------------------------------
  function beenden() {
    nameUebernehmen();
    // Eine Vorschau des Zauberstabs verfällt. Was schon da ist und nur noch
    // auf ihr Ende wartete (Rasen und Wege, die Antwort des Katasters …),
    // kommt jetzt an die Reihe (siehe wennFrei) – bevor die Suche abbricht:
    // Danach gälte es nicht mehr und wäre verloren (Fund der Abnahme von
    // Schritt 4).
    zauberVorschauWeg();
    wartendeErledigen();
    // Läuft noch eine Suche („Automatisch erfassen“ / „… ergänzen“), bricht
    // sie ab – nichts von ihr kommt danach noch in den Plan.
    sucheAbbrechen();
    // Die Ablage der Sitzung (Höhen, Luftbild) wird geleert – was noch
    // unterwegs ist, bricht ab (siehe „Die Ablage der Sitzung“). Ebenso
    // vergisst der Zauberstab Vorschau, Luftbild und Raster.
    ablageLeeren();
    zauberSitzungLeeren();
    // Läuft gerade „Ändern“, gilt das Objekt als übernommen (wie mit
    // „Fertig“); die Prüfung ist vorbei, die Vorschläge bleiben offen.
    if (aenderung) aenderungAbschliessen();
    // Lag Teil B bereit (Rasen und Wege kamen, während Teil A geprüft
    // wurde), kommt er jetzt in den Plan und wird gespeichert – so ist er
    // beim nächsten Öffnen da (Bauplan C8).
    if (teilBBereit) teilBEintragen();
    hinweisB = null;
    pruefung = null;
    alleZuletzt = 0;
    hinweisNachPruefung = null;
    vorschlagKarte.verberge();
    aktiv = false;
    // Die Start-Sperre ist damit erledigt; der Doppelklick-Zoom gilt wieder.
    sperreNr++;
    clearTimeout(sperreTimer);
    sperreBis = -Infinity;
    zoomGesperrt = false;
    doppeltippZoomAnpassen();
    modus = "neutral";
    aktiverTyp = null;
    punkte = [];
    selektiertId = null;
    griffeWeg();
    zeichneFortschritt();
    zeichneObjekte();
    zeichneVorschlaege(); // (die Vorschläge stehen nur während der Prüfung da)
    aktualisiereMasse(); // Flächen-Etiketten bleiben sichtbar
    zeigeGewaehltenTyp();
    verlaufLoslassen(true); // (falls die runden Knöpfe gerade stehen bleiben)
    toolbar.hidden = true;
    ansageLeeren();
    bilanzKarte.verberge(); // die Flächenbilanz gehört zum offenen Editor
    if (optionen.luftbild) optionen.luftbild.verberge(); // wieder das aktuelle Luftbild
    if (suchleiste) suchleiste.hidden = false;
    if (gpPanel) gpPanel.hidden = false;
    if (optionen.beimSchliessen) optionen.beimSchliessen();
  }

  // -----------------------------------------------------------------------
  // Nach außen
  // -----------------------------------------------------------------------
  return {
    // Öffnet den Editor für einen Garten. „parcels“ sind seine Flurstücke
    // (mit Umriss), „geoeffneterGarten“ der Garten aus gaerten.js – seine
    // Objekte werden angezeigt, jede Änderung wird in ihm gespeichert.
    // „gleichSpeichern“: Das bloße Öffnen schreibt sonst nichts. Wurde der
    // Garten aber gerade auf andere Flurstücke umgestellt, ist das schon eine
    // Änderung – dann wird auch der angepasste Rest-Rasen gleich gespeichert.
    starten(parcels, geoeffneterGarten, gleichSpeichern = false) {
      // (Eine Suche, die noch für den vorigen Garten läuft, gilt nicht mehr.)
      sucheAbbrechen();
      // Ein anderer Garten als bisher? Dann gilt eine frühere Speicher-Warnung
      // nicht mehr. (Derselbe Garten – nach „Schließen“ erneut geöffnet –
      // behält sie: Er ist ja immer noch nicht gespeichert.)
      if (geoeffneterGarten !== garten) speicherFehler = false;
      garten = geoeffneterGarten;
      parcelsData = parcels || []; // für die automatische Gebäude-Erfassung
      // Eine neue Ablage für diese Sitzung (siehe „Die Ablage der Sitzung“):
      // Höhen und Luftbild dieses Gartens werden höchstens einmal geholt.
      ablageAnlegen();
      // Der Zauberstab beginnt für diesen Garten neu – gibt es ihn hier (das
      // Grundstück nicht zu groß)? Luftbild und Höhen holt er erst beim
      // ersten Gebrauch (siehe „Der Zauberstab“).
      zauberSitzungLeeren();
      zauberGrund = zauberGrundFuer(parcelsData);

      // Grundstücksfläche (Vereinigung aller gewählten Flurstücke) merken –
      // Grundlage für den Rest-Rasen und die Flächenbilanz.
      try {
        const polys = (parcels || [])
          .filter((p) => p.ringLngLat)
          .map((p) => [p.ringLngLat]);
        parcelGeom = polys.length ? polygonClipping.union(...polys) : null;
      } catch (e) {
        parcelGeom = null;
      }

      lade();
      // Die Vorschläge des Gartens (falls in ihm schon gesucht wurde) – als
      // eigene Kopie: Jede Antwort erzeugt einen neuen Stand (siehe
      // pruefung.js), gespeichert wird er mit dem Garten (siehe fuehreNach).
      // Die Prüfung beginnt erst mit „Vorschläge prüfen (n)“; bis dahin sagt
      // die Leiste, dass Vorschläge offen sind.
      vorschlaege = garten && garten.vorschlaege ? JSON.parse(JSON.stringify(garten.vorschlaege)) : null;
      // Ebenso die für Rasen und Wege (Teil B, Fahrplan-Schritt 4).
      flaechenvorschlaege = garten && garten.flaechenvorschlaege ? JSON.parse(JSON.stringify(garten.flaechenvorschlaege)) : null;
      teilBBereit = null;
      teilBZuletzt = null;
      hinweisB = null;
      pruefung = null;
      aenderung = null;
      alleZuletzt = 0;
      wartetAufFrei = [];
      pruefStart = {
        A: vorschlaege ? vorschlaege.erledigt.length : 0,
        B: flaechenvorschlaege ? flaechenvorschlaege.erledigt.length : 0,
      };
      vorschlagKarte.verberge();
      // Der Garten hat höchstens EINEN Rest-Rasen. Ältere Gärten kennen ihn
      // noch nicht: Dort wird der Rasen aus „Restfläche als Rasen“ bzw.
      // „Automatisch erfassen“ jetzt dazu (siehe bilanz.js). Danach bekommt
      // er gleich seine aktuelle Form, und die Flächenbilanz wird gerechnet.
      // Das geschieht nur hier im Editor – gespeichert wird es erst mit der
      // nächsten Änderung (oder gleich, siehe „gleichSpeichern“).
      objekte = mitEinemRestRasen(objekte);
      fuehreNach(gleichSpeichern);
      ebenenSicherstellen();
      // „Rückgängig“ beginnt mit jedem Öffnen neu – mit dem Plan, wie er
      // jetzt ist.
      verlauf.leere();
      letzterStand = planAlsText();
      zuletztFertig = null;
      einmalHinweis = null;
      hinweisNachPruefung = null;
      baumRadius = BAUM_RADIUS;
      heckeBreite = undefined;

      aktiv = true;
      modus = "neutral";
      aktiverTyp = null;
      punkte = [];
      selektiertId = null;
      griffeWeg();
      zeichneObjekte();
      zeichneVorschlaege();
      aktualisiereMasse();
      zeichneFortschritt();
      karteGerueckt = false; // (main.js passt das Grundstück gleich ein)

      if (suchleiste) suchleiste.hidden = true;
      if (gpPanel) gpPanel.hidden = true;
      toolbar.hidden = false;
      warnung.hidden = true;
      warnungStellen(); // (steht sie noch vom letzten Mal, wird sie auch wieder angesagt)
      aktualisiere();
      aktualisiereChipRand(); // erst jetzt ist die Typ-Reihe sichtbar und messbar

      // War ein Teil des gespeicherten Plans nicht lesbar, sagen wir es einmal.
      if (garten && garten.verworfen > 0) {
        zeigeMeldung(
          (garten.verworfen === 1
            ? "1 Objekt dieses Plans war"
            : garten.verworfen + " Objekte dieses Plans waren") +
            " nicht lesbar und wurde" +
            (garten.verworfen === 1 ? "" : "n") +
            " ausgelassen.",
        );
        garten.verworfen = 0;
      }

      // Die Flächenbilanz erscheint an der Stelle der Suchleiste. Erst jetzt:
      // Sie misst dabei die Höhe der Werkzeugleiste, und die steht erst jetzt
      // fest (siehe bilanzkarte.js). In ihr: die Zeile mit dem Flugdatum des
      // Luftbilds (siehe luftbildzeile.js) – gleich mit, damit die Karte ihre
      // Höhe schon hat, wenn main.js das Grundstück einpasst.
      if (optionen.luftbild) optionen.luftbild.zeige(parcels);
      bilanzKarte.zeige();

      // Kurze Sperre gegen den zweiten Klick eines Doppelklicks (siehe
      // START_SPERRE_MS): Klicks zählen noch nicht, die Karte zoomt nicht.
      sperreBis = performance.now() + START_SPERRE_MS;
      zoomGesperrt = true;
      doppeltippZoomAnpassen();
      clearTimeout(sperreTimer);
      // Den Zoom erst wieder einschalten, wenn die Karte den Garten gezeichnet
      // hat (zwei Bilder später) und danach die Sperrzeit vergangen ist.
      // Solange sie zeichnet, kommt ein Doppeltipp verspätet an – er soll die
      // Karte dann trotzdem nicht mehr zoomen.
      const nr = ++sperreNr;
      const wiederEin = () => {
        if (aktiv && nr === sperreNr) {
          zoomGesperrt = false;
          doppeltippZoomAnpassen(); // (beim Zeichnen bleibt er aus)
        }
      };
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (nr === sperreNr) sperreTimer = setTimeout(wiederEin, START_SPERRE_MS);
        }),
      );
    },

    // Den Editor schließen – dasselbe wie der Knopf „Schließen“.
    schliessen() {
      beenden();
    },

    // Wie viel Platz die Werkzeugleiste unten braucht, während ein Objekt
    // bearbeitet wird – mit und ohne die runden Knöpfe über ihr (Bildpunkte,
    // siehe platzFuerLeiste). main.js lässt ihn beim Einpassen des
    // Grundstücks frei.
    platzFuerLeiste() {
      return platzFuerLeiste();
    },

    // Der Garten, der gerade im Editor liegt. Das gilt auch nach „Schließen“
    // noch (seine Objekte bleiben ja auf der Karte) – erst leeren() setzt ihn
    // auf null.
    aktuellerGarten() {
      return garten;
    },

    // „Prüfen“ auf dem Blatt „Plan ansehen“ (Fahrplan-Schritt 3, siehe
    // zeigePlanFuer in main.js): die Prüfung der offenen Vorschläge beginnen
    // – genau wie „Vorschläge prüfen (n)“. Nur, wenn dieser Knopf jetzt da
    // wäre (der Editor ist offen, ohne Werkzeug, und es sind Vorschläge
    // offen); sonst geschieht nichts.
    pruefeVorschlaege() {
      if (!aktiv || modus !== "neutral" || offeneZahl() === 0) return;
      pruefungBeginnen();
    },

    // Ist der Editor gerade offen?
    istOffen() {
      return aktiv;
    },

    // „Plan ansehen“ aus dem Editor, nachdem main.js die Planansicht geladen
    // hat (siehe zeigePlanFuer): der Plan so, wie er jetzt im Editor ist –
    // aber nur, wenn der Editor noch denselben Garten (Kennung „id“) in Ruhe
    // zeigt, so dass „Plan ansehen“ dastünde (siehe planInRuhe). Sonst null:
    // Während des Ladens hat man inzwischen etwas anderes angefangen (die
    // Prüf-Karte geöffnet, zu zeichnen begonnen, den Editor geschlossen oder
    // einen anderen Garten geöffnet) – dann geht das Blatt nicht mehr auf.
    planFuerBlatt(id) {
      if (!aktiv || !garten || garten.id !== id || !planInRuhe()) return null;
      return { ...garten, objekte, flaechenvorschlaege: wartenderTeilB() || flaechenvorschlaege };
    },

    // Eine kurze Meldung von außen in der Leiste: „Plan wird geladen …“,
    // solange main.js die Planansicht lädt (siehe zeigePlanFuer). Sie steht
    // bis zur nächsten Aktion da. hinweisWeg(text): Steht sie noch da, kommt
    // der gewohnte Hinweis zurück. Beides nur, solange der Editor offen ist.
    zeigeHinweis(text) {
      if (aktiv) hint.textContent = text;
    },
    hinweisWeg(text) {
      if (aktiv && hint.textContent === text) aktualisiere();
    },

    leeren() {
      sucheAbbrechen();
      ablageLeeren();
      zauberSitzungLeeren();
      garten = null;
      speicherFehler = false;
      warnung.hidden = true;
      verlauf.leere();
      zuletztFertig = null;
      einmalHinweis = null;
      hinweisNachPruefung = null;
      objekte = [];
      vorschlaege = null;
      flaechenvorschlaege = null;
      teilBBereit = null;
      teilBZuletzt = null;
      hinweisB = null;
      pruefung = null;
      aenderung = null;
      alleZuletzt = 0;
      wartetAufFrei = [];
      letzterStand = planAlsText();
      vorschlagKarte.verberge();
      vorschlagMarkerWeg();
      punkte = [];
      selektiertId = null;
      griffeWeg();
      massWeg();
      if (map.getSource(SRC_OBJ)) {
        const leer = { type: "FeatureCollection", features: [] };
        map.getSource(SRC_OBJ).setData(leer);
        map.getSource(SRC_SEL).setData(leer);
        map.getSource(SRC_PROG).setData(leer);
        map.getSource(SRC_VOR).setData(leer);
        map.getSource(SRC_ZAUBER).setData(leer);
      }
    },
  };
}
