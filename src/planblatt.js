// =========================================================================
// Grünriss – Planblatt: der Garten als Bestandsplan im Stil der Skizze
// (nur Rechnen; braucht rough.js)
// -------------------------------------------------------------------------
// Dieser Baustein zeichnet die Plan-Daten eines Gartens (plandaten.js:
// planAusGarten) als Bestandsplan: Grundstück, Gebäude, Beläge, Beete,
// Rasen, Bäume, Hecken und Zäune, den noch offenen Rest – dazu die
// Etiketten und die Seitenlängen des Grundstücks. Kopf, Legende, Maßstab
// und Nordpfeil sind in der Planansicht eigene Bedienelemente
// (planansicht.js); für sie liefert dieser Baustein nur die kleinen Bilder
// (legendenSymbol, randInfo).
//
// Zwei Stile:
//   „skizze“  wie mit Buntstift auf Papier gezeichnet (rough.js für die
//             wackeligen Striche und Schraffuren, Handschrift Caveat). Die
//             Körnung des Papiers legt die Planansicht als kleine
//             Rasterkachel darüber (STANDARD.koernung „kachel“, seit der
//             Rückmeldung D7: schnell am iPhone); die SVG-Filter des
//             Prototyps für Papier und Stiftkörnung gibt es weiter als
//             „filter“ (siehe filterWahl).
//   „sauber“  dieselben Symbole und Farben, glatt und flächig (Schrift Geist)
//
// Nur das Rechnen – ohne Karte und Oberfläche: Aus den Plan-Daten und einer
// „Ansicht“ wird ein SVG als TEXT. Darum lässt sich der Baustein ohne
// Browser prüfen (tests/planblatt.test.mjs). Er rechnet keine Zahlen selbst:
// Flächen, Längen, „noch offen“ und die Texte der Etiketten kommen fertig
// aus plandaten.js (und damit aus messen.js und bilanz.js, wie im Editor).
//
// Die Ansicht – nur der sichtbare Ausschnitt, in Bildschirm-Bildpunkten:
//   s        Bildpunkte je Meter (der Maßstab)
//   ox, oy   wo auf dem Bildschirm der Punkt (0, 0) des Plans liegt
//   Ein Punkt [x, y] des Plans (Blattmeter: x nach Osten, y nach Norden)
//   steht auf dem Bildschirm bei  x_px = ox + x·s,  y_px = oy − y·s.
// Gezeichnet wird nur, was im Bild liegt – und ein Streifen von
// STANDARD.kulissePx (240 px; in großen, dicht belegten Gärten
// STANDARD.kulisseDichtPx, 120 px – siehe kulisseFuer) rundherum, die
// „Kulisse“. Sie wird wirklich gemalt: Das SVG ist in jede Richtung so viel
// größer als die Planfläche und liegt um so viel nach links oben versetzt.
// Zieht die Nutzerin den Plan mit dem Finger, verschiebt die Planansicht das
// fertige Bild – und am Rand kommt gemalter Plan herein statt leerem Papier.
//
// Ruhiges Bild: Jedes Objekt hat seinen eigenen, festen Zufall (aus seiner
// Kennung). Die Objekte stehen in einer Gruppe, die als Ganzes um (ox, oy)
// verschoben ist, und haben darin eigene Koordinaten (x·s, −y·s). Wird der
// Plan im gleichen Maßstab verschoben, ändert sich nur diese eine Angabe –
// jedes Objekt bleibt Strich für Strich gleich, auch die Körnung des
// Papiers. Wird ein Objekt verschoben, bleiben alle anderen gleich.
//
// Was hier steht:
//   zeichnePlan        Plan-Daten + Ansicht → SVG-Text der Planfläche
//   eingepassteAnsicht die Ansicht, in der das ganze Grundstück in den
//                      freien Bereich passt (Einpassen)
//   auswahlUmriss      die grüne, gestrichelte Markierung eines Objekts
//   legendenSymbol     ein kleines Bild je Eintrag der Legende
//   randInfo           Nordpfeil und Maßstab als kleines Bild
//   papierSvg          die feste Papier-Ebene hinter dem Plan
//   massstabsLaenge    runde Länge für die Maßstabsleiste
//   textBreite         Breite eines Textes ohne Browser (Tabelle)
//   PLAN_TYPEN         je Typ Symbol, Datenfarben und Kennung
//
// Herkunft: Entwurf „zeichnen“ (entwurf-schritt3/zeichnen/planblatt.js) –
// Stift, Filter und Symbole des Prototyps, Etiketten-Setzer, Seitenlängen.
// Umgebaut auf die Plan-Daten und die Ansicht (Bauplan, Abschnitt 4.5).
//
// Was über den Entwurf hinaus dazukam (Stufe D4, jeweils dort erklärt):
//   - Die Etiketten stehen wie die Objekte in einer um (ox, oy) verschobenen
//     Gruppe – so wandern sie beim Ziehen Zeichen für Zeichen mit
//     (etikettenBehalten).
//   - Zwischenspeicher je Plan und Maßstab: Beim Verschieben werden nur neu
//     ins Bild rückende Objekte gezeichnet.
//   - Große Flächen stark hineingezoomt: ein gezeichnetes Schraffur-Muster
//     statt zehntausender Einzelstriche; große Kronen etwas weiter schraffiert.
//   - Etiketten: an Linien auch längs gedreht, daneben auch bündig mit den
//     Kanten, zuletzt mittig über den Rand hinaus (nur über Rasen, „noch
//     offen“ oder Papier); ein Etikett innen berührt kein Objekt darüber,
//     auch keine Hecke. Seitenlängen stehen in der Mitte des sichtbaren
//     Stücks einer Seite.
//   - Kennung je Typ mit prüfbaren Merkmalen (Gruppen „pb-m-…“); die Garage
//     bekommt auch in „Sauber“ ihre Kreuzschraffur, der Carport Pfosten an
//     jeder Ecke, die Überdachung ihr eigenes Symbol.
// =========================================================================

import rough from "roughjs";
// Werte der Planansicht und die Texte der Etiketten (wie im Editor).
import { STANDARD, etikettText, offenEintrag, vorleseText } from "./plandaten.js";
// Zahlen auf Deutsch und ganze Zeichen (ein Emoji ist eines).
import { fMeter, ganzeZeichen } from "./beschriftung.js";
// Zeichenbreiten der beiden Schriften (gemessen aus den Schriftdateien).
import { BREITEN } from "./schriftmasse.js";

// Fassung des Planblatts – steht im SVG, hilft beim Vergleichen von Bildern.
export const PLANBLATT_VERSION = "1";
export const STILE = Object.freeze(["skizze", "sauber"]);

// =========================================================================
// 1. Einstellungen: Farben, Symbole, Schriften
// =========================================================================

// Friert ein Objekt samt allem, was darin steckt, ein.
function tiefGefroren(wert) {
  if (wert && typeof wert === "object") {
    Object.values(wert).forEach(tiefGefroren);
    Object.freeze(wert);
  }
  return wert;
}

// Farben für Striche und Schrift (keine Datenfarben: Graphit wie ein
// Bleistift, dazu die Farbe der Schrift).
const FARBE = Object.freeze({
  graphit: "#3e3b37",
  graphitHell: "#7a756d",
  tinte: "#3a3734",
  textSauber: "#1f2937",
  leiseSkizze: "#625c53",
  leiseSauber: "#6b7280",
  dachLinie: "#5a3c36",
  wand: "#d6cfc2",
});

// -------------------------------------------------------------------------
// Je Typ: welches Symbol, welche Datenfarben, woran man ihn erkennt.
//   hell            der Grundton (Hauptfüllung)
//   dunkel          Schatten bzw. zweite Schraffur
//   sauberDeckkraft so deckend liegt die Hauptfüllung im Stil „Sauber“ auf
//                   dem Papier (die Prüfung der Datenfarben rechnet damit)
//   kennung         Form und Muster, woran man den Typ auch ohne Farbe
//                   erkennt – in beiden Stilen und im Legenden-Symbol
//                   gezeichnet. Zwei Typen mit ähnlicher Farbe haben immer
//                   verschiedene Kennungen (geprüft in Z12).
//   merkmale        die Teile der Kennung, wie sie im SVG stehen: Jedes
//                   Merkmal ist eine Gruppe <g class="pb-m-…"> (so lässt
//                   sich prüfen, dass die Kennung wirklich gezeichnet ist)
//   merkmaleAndereForm  (nur Gartenhaus) die Merkmale, wenn die Fläche kein
//                   (fast) Rechteck ist – Satteldach statt Walmdach
// Die Farben sind Farben für Daten (wie die Farben der Flächenbilanz):
// nur gemeinsam und geprüft ändern (tests/planblatt.test.mjs, Z12). Text
// trägt nie eine dieser Farben.
// -------------------------------------------------------------------------
export const PLAN_TYPEN = tiefGefroren({
  haus: { symbol: "gebaeude", hell: "#a9adb3", dunkel: "#6b7280", winkel: 45, sauberDeckkraft: 0.85,
    kennung: "Fläche, kräftiger Rand", merkmale: ["rand-kraeftig"] },
  garage: { symbol: "gebaeude", hell: "#8d98a8", dunkel: "#56637a", winkel: -45, kreuz: true, sauberDeckkraft: 0.85,
    kennung: "Fläche, kräftiger Rand, Kreuzschraffur", merkmale: ["rand-kraeftig", "kreuzschraffur"] },
  carport: { symbol: "dach", hell: "#b4bac2", dunkel: "#6f7884", sauberDeckkraft: 0.55,
    kennung: "Fläche, gestrichelter Rand, Kreuz und Pfosten", merkmale: ["rand-gestrichelt", "kreuz", "pfosten"] },
  ueberdachung: { symbol: "ueberdachung", hell: "#cbc5bb", dunkel: "#857d70", sauberDeckkraft: 0.55,
    kennung: "Fläche, gestrichelter Rand, Schraffur in einer Richtung", merkmale: ["rand-gestrichelt", "schraffur-einfach"] },
  gartenhaus: { symbol: "gartenhaus", hell: "#c2b7b1", dunkel: "#7d6560", mittel: "#a28f8b", sauberDeckkraft: 0.75,
    kennung: "Fläche, Walmdach (andere Formen: Satteldach)", merkmale: ["walmdach"], merkmaleAndereForm: ["satteldach"] },
  gewaechshaus: { symbol: "gewaechshaus", hell: "#a9d6cf", dunkel: "#4f8f86", sauberDeckkraft: 0.7,
    kennung: "Fläche, Sprossen und First", merkmale: ["sprossen"] },
  stellplatz: { symbol: "pflaster", hell: "#bfc2c6", dunkel: "#80858d", sauberDeckkraft: 0.75,
    kennung: "Fläche, Pflaster", merkmale: ["pflaster"] },
  terrasse: { symbol: "platten", hell: "#dcc69a", dunkel: "#9c917e", grau: "#bdb4a2", sauberDeckkraft: 0.8,
    kennung: "Fläche, Platten", merkmale: ["platten"] },
  weg: { symbol: "splitt", hell: "#c9a46c", dunkel: "#8f6536", sauberDeckkraft: 0.7,
    kennung: "Fläche, Splitt", merkmale: ["splitt"] },
  pool: { symbol: "wasser", hell: "#a3c7e6", dunkel: "#5f92c6", sauberDeckkraft: 0.85,
    kennung: "Fläche, Einfassung und Wellen", merkmale: ["einfassung", "wellen"] },
  beet: { symbol: "beet", hell: "#a6cf62", dunkel: "#74aa45", blueten: ["#c7609a", "#9a6fb0", "#e0b83a"], sauberDeckkraft: 0.75,
    kennung: "Fläche, Buckelrand, Tupfen und Blüten", merkmale: ["buckelrand", "tupfen", "blueten"] },
  rasen: { symbol: "rasen", hell: "#b5d36b", dunkel: "#86ad45", sauberDeckkraft: 0.55,
    kennung: "Fläche, Halme", merkmale: ["halme"] },
  baum: { symbol: "baum", hell: "#a6cf62", dunkel: "#3d7431", sauberDeckkraft: 0.82,
    kennung: "Kreis, Krone mit Schatten", merkmale: ["krone", "schatten"] },
  nachbarbaum: { symbol: "baum", hell: "#d5e6b3", dunkel: "#a3bf80", nachbar: true, sauberDeckkraft: 0.6,
    kennung: "Kreis, Krone gestrichelt", merkmale: ["krone-gestrichelt"] },
  hecke: { symbol: "hecke", hell: "#5c9a3f", dunkel: "#2c5a26", sauberDeckkraft: 0.85,
    kennung: "Band mit Buckeln", merkmale: ["band"] },
  zaun: { symbol: "zaun", hell: "#6f4a2c", dunkel: "#4d331f", sauberDeckkraft: 0.9,
    kennung: "Linie mit Pfosten", merkmale: ["linie", "pfosten"] },
});

// Der noch offene Rest (kein Objekt, aber eine Fläche mit eigener Farbe):
// in der Skizze eine leise graue Schraffur, in „Sauber“ die Farbe von
// „Noch offen“ aus der Flächenbilanz (--bilanz-offen) mit feinen Linien.
export const OFFEN = tiefGefroren({
  hell: "#9a958c",
  sauberFuellung: STANDARD.offenSauber,
  sauberStrich: "#aeb4bb",
  sauberDeckkraft: 1,
  kennung: "Fläche ohne Rand, leise graue Schraffur",
  merkmale: ["schraffur-leise"],
});

// Häuser der Nachbarn (nur, wenn mitgegeben – standardmäßig keine):
// blass, nur zur Orientierung.
const NACHBARHAUS = Object.freeze({ hell: "#d9d4ca", dunkel: "#a59f94" });

// Was nicht in der Liste steht (ein unbekannter Typ aus einer fremden
// Datei): ein schlichtes graues Symbol, passend zu seiner Art.
const UNBEKANNT = tiefGefroren({
  flaeche: { symbol: "schlicht", hell: "#c9c6bf", dunkel: "#8a857c", sauberDeckkraft: 0.6 },
  kreis: { symbol: "baum", hell: "#c9d7b5", dunkel: "#8aa07a", sauberDeckkraft: 0.82 },
  linie: { symbol: "zaun", hell: "#8a857c", dunkel: "#5e5a53", sauberDeckkraft: 0.9 },
});
const hatEigenen = (objekt, schluessel) => Object.prototype.hasOwnProperty.call(objekt, schluessel);
const planTyp = (typ, art) =>
  (hatEigenen(PLAN_TYPEN, typ) && PLAN_TYPEN[typ]) || (hatEigenen(UNBEKANNT, art) && UNBEKANNT[art]) || UNBEKANNT.flaeche;

// Schriften: Familie und Größen aus STANDARD.schrift (Bildpunkte des
// Bildschirms – die Planfläche wird in Bildschirm-Bildpunkten gezeichnet).
// „oben“ und „unten“: wie weit der Kasten eines Textes über und unter seine
// Grundlinie reicht, in Schriftgrößen – so, wie der Browser ihn misst
// (getBBox: Ober- und Unterlänge der Schrift, für jedes Zeichen gleich).
// Gemessen in Chromium mit den Schriften aus den npm-Paketen: Caveat 0,96
// und 0,30 (also 1,26 Schriftgrößen hoch), Geist 1,005 und 0,295 (1,30).
// Mit genau diesen Kästen setzt das Planblatt die Etiketten – so überdecken
// sie sich auch nach den Maßen des Browsers nicht und bleiben im Rahmen
// (Prüfung A16 in tests/planansicht.test.cjs).
const SCHRIFT = {
  skizze: { ...STANDARD.schrift.skizze, masse: "caveat", gewichte: [400, 500, 700], farbe: FARBE.tinte, leise: FARBE.leiseSkizze, oben: 0.96, unten: 0.3, halo: 3.2 },
  sauber: { ...STANDARD.schrift.sauber, masse: "geist", gewichte: [400, 500, 600], farbe: FARBE.textSauber, leise: FARBE.leiseSauber, oben: 1.005, unten: 0.295, halo: 2.6 },
};
// Höhe des Kastens eines Textes – und wie weit seine Grundlinie unter der
// Mitte des Kastens liegt (der Text steht mittig in seinem Kasten).
const textHoehe = (sch, groesse) => (sch.oben + sch.unten) * groesse;
const grundlinieUnterMitte = (sch, groesse) => ((sch.oben - sch.unten) / 2) * groesse;
// In der Skizze steht jedes Etikett ein wenig schief, wie von Hand
// geschrieben (fest je Etikett, aus seiner Kennung): bis 1,4° nach links,
// bis 1,2° nach rechts. Der Etiketten-Setzer rechnet das mit – sonst ragte
// ein breites Etikett an seinen Enden über seinen Platz hinaus.
const wackelnVon = (sch, id) => (sch.stil === "skizze" ? zwischen(zufall(streuwert("etikett-" + id)), -1.4, 1.2) : 0);

// Weitere feste Werte des Zeichnens (keine Einstellungen der Planansicht –
// die stehen in STANDARD).
const LAGE = {
  maxPunkte: 1500, // höchstens so viele Tupfen je Beet
  legendeM: 14, // Maßstab der Legenden-Symbole (Bildpunkte je Meter)
  // Ab so vielen Schraffur-Strichen füllt die Skizze eine Fläche mit einem
  // gezeichneten Muster statt mit einzelnen rough.js-Strichen (siehe
  // „Große Flächen“ beim Stift). Erst stark hineingezoomt, bei großen
  // Flächen – eingepasst nie.
  schraffurMusterAb: 1500,
  // Schmale Bildschirme: Etiketten etwas kleiner, höchstens auf 85 %
  etikettFaktor: { abBreite: 760, kleinster: 0.85 },
};

// =========================================================================
// 2. Kleine Helfer: Zahlen, Text, Zufall
// =========================================================================

// Zahlen in Pfaden: eine Nachkommastelle genügt (kürzerer Text, gleiches Bild)
const f1 = (v) => String(Math.round(v * 10) / 10);
const f2 = (v) => String(Math.round(v * 100) / 100);
const klemme = (v, min, max) => Math.min(max, Math.max(min, v));

// Text sicher ins SVG schreiben (Sonderzeichen von XML maskieren)
const esc = (t) =>
  String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Aus einer beliebigen Kennung ein Stück, das in einer SVG-Kennung („id“)
// stehen darf: Buchstaben, Ziffern und „-“ bleiben, alles andere wird als
// „_Zahl_“ geschrieben. Verschiedene Kennungen bleiben so verschieden.
const idTeil = (text) =>
  Array.from(String(text), (z) => (/[A-Za-z0-9-]/.test(z) ? z : "_" + z.codePointAt(0).toString(16) + "_")).join("");
// Die Vorsilbe aller Kennungen eines Bildes (zwei Bilder auf einer Seite
// stören sich nicht): nur erlaubte Zeichen, vorne ein Buchstabe.
function sichereVorsilbe(text, vorgabe) {
  const v = String(text || vorgabe).replace(/[^A-Za-z0-9_-]/g, "");
  return /^[A-Za-z_]/.test(v) ? v : "p" + v;
}

// Zufall mit festem Startwert (wie im Prototyp): Jedes Objekt bekommt seinen
// eigenen, aus seiner Kennung abgeleiteten Zufall.
function zufall(startwert) {
  let a = startwert >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Aus einem Text eine Zahl machen (FNV-1a) – für den Startwert
function streuwert(text) {
  let h = 2166136261;
  for (const z of String(text)) {
    h ^= z.codePointAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
const zwischen = (zz, a, b) => a + (b - a) * zz();

// Ein Merkmal der Kennung als eigene Gruppe (leer bleibt leer).
const merkmal = (name, inhalt) => (inhalt ? `<g class="pb-m-${name}">${inhalt}</g>` : "");

// -------------------------------------------------------------------------
// Textbreite ohne Browser: aus der Tabelle in schriftmasse.js (gemessen mit
// den Schriftdateien der App – Latein mit Umlauten und Akzenten, dazu
// Kyrillisch). Was nicht in der Tabelle steht, kommt im Browser aus einer
// anderen Schrift und wird geschätzt – lieber etwas zu breit als zu schmal:
// Ein zu breit geschätztes Etikett bleibt höchstens weg, ein zu schmal
// geschätztes überdeckte im Browser ein anderes. Gemessen in Chromium
// (Prüfung D: werkstatt3/d-behebung/skripte/emoji-breite.mjs):
//   - ein Emoji – auch eine Flagge, eine Familie, ein Daumen mit Hautfarbe
//     oder eine Ziffer im Kästchen wie „1️⃣“ (je ein ganzes Zeichen) –
//     1,248 Schriftgrößen: geschätzt EMOJI_BREITE = 1,25
//   - ein Zeichen der breiten ostasiatischen Schriften (Chinesisch,
//     Japanisch, Koreanisch) 1,0 bis 1,02: geschätzt BREIT_BREITE = 1,05
//   - ein anderes fehlendes Zeichen (Griechisch, Arabisch, Hebräisch,
//     Thai, „⌀“ …) 0,49 bis 0,73: geschätzt ERSATZ_BREITE = 0,75 (oder ein
//     etwas breites „o“ der Schrift, wenn das breiter ist)
//   - mehrere Zeichen, die zu einem verschmelzen (Hindi „गु“), 1
// Ein kleiner Zuschlag (3 %) deckt Rundungen ab. So setzen Test (Node) und
// App (Browser) die Etiketten gleich.
// -------------------------------------------------------------------------
const BREITEN_TABELLE = {};
for (const [schnitt, { zeichen, breiten }] of Object.entries(BREITEN)) {
  const karte = new Map();
  Array.from(zeichen).forEach((z, i) => karte.set(z, breiten[i]));
  BREITEN_TABELLE[schnitt] = karte;
}
// Ein Emoji: ein Bildzeichen, eine Flagge – oder ein Zeichen, das mit
// U+FE0F (als Bild zeigen) oder U+20E3 (im Kästchen) zum Emoji wird („1️⃣“)
const istEmoji = (z) => /\p{Extended_Pictographic}|\p{Regional_Indicator}|\uFE0F|\u20E3/u.test(z);
const istBreit = (z) => /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\u3000-\u303F\uFF01-\uFF60\uFFE0-\uFFE6]/u.test(z);
export const EMOJI_BREITE = 1.25; // in Schriftgrößen
export const BREIT_BREITE = 1.05;
export const ERSATZ_BREITE = 0.75;
// Breite eines Textes in Bildpunkten: stil „skizze“ (Caveat) oder
// „sauber“ (Geist), [Größe in px, Gewicht].
export function textBreite(text, stil, [groesse, gewicht] = []) {
  const sch = SCHRIFT[stil === "sauber" ? "sauber" : "skizze"];
  const g = Number.isFinite(groesse) ? groesse : sch.etikett[0];
  const w = Number.isFinite(gewicht) ? gewicht : sch.etikett[1];
  const nah = sch.gewichte.reduce((best, x) => (Math.abs(x - w) < Math.abs(best - w) ? x : best));
  const tabelle = BREITEN_TABELLE[sch.masse + nah];
  const ersatz = Math.max((tabelle.get("o") || 500) * 1.15, ERSATZ_BREITE * 1000);
  let summe = 0;
  for (const z of ganzeZeichen(String(text).normalize("NFC"))) {
    const breite = tabelle.get(z);
    if (breite !== undefined) summe += breite;
    else if (istEmoji(z)) summe += EMOJI_BREITE * 1000;
    else if (istBreit(z)) summe += BREIT_BREITE * 1000;
    else summe += z.length > 1 ? 1000 : ersatz;
  }
  return (summe / 1000) * g * 1.03;
}

// =========================================================================
// 3. Geometrie in Bildpunkten (x nach rechts, y nach unten)
// -------------------------------------------------------------------------
// Ein „Ring“ ist hier eine Punktfolge OHNE wiederholten Schlusspunkt; eine
// „Form“ eine Liste von Vielecken (Außenring und Löcher). Gefüllt wird nach
// der Gerade-Ungerade-Regel (Löcher sind einfach weitere Ringe).
// =========================================================================

// Ring ohne Schlusspunkt (Ringe aus dem Speicher und aus polygon-clipping
// wiederholen den ersten Punkt am Ende)
function offenerRing(ring) {
  const n = ring.length;
  if (n > 1 && ring[0][0] === ring[n - 1][0] && ring[0][1] === ring[n - 1][1]) return ring.slice(0, -1);
  return ring.slice();
}
function kastenVon(punkte) {
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  for (const [x, y] of punkte) {
    if (x < x1) x1 = x;
    if (x > x2) x2 = x;
    if (y < y1) y1 = y;
    if (y > y2) y2 = y;
  }
  return { x1, y1, x2, y2 };
}
const ueberlappt = (a, b, luft = 0) =>
  a.x1 - luft < b.x2 && b.x1 - luft < a.x2 && a.y1 - luft < b.y2 && b.y1 - luft < a.y2;
const kastenGueltig = (k) => k && Number.isFinite(k.x1) && Number.isFinite(k.y2) && k.x2 >= k.x1 && k.y2 >= k.y1;
const schnittKasten = (a, b) => ({ x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1), x2: Math.min(a.x2, b.x2), y2: Math.min(a.y2, b.y2) });
const verschobenerKasten = (k, dx, dy) => ({ x1: k.x1 + dx, y1: k.y1 + dy, x2: k.x2 + dx, y2: k.y2 + dy });

// Liegt der Punkt im Ring? (Strahl-Methode)
function imRing([x, y], ring) {
  let drin = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) drin = !drin;
  }
  return drin;
}
// In der Form? (Gerade-Ungerade: im Loch zählt nicht)
function imForm(p, ringe) {
  let drin = false;
  for (const r of ringe) if (imRing(p, r)) drin = !drin;
  return drin;
}
function abstandStrecke([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
  const t = klemme(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1);
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
// Abstand zu einer offenen Punktfolge (Linie)
function abstandLinie(p, pkte) {
  let d = Infinity;
  for (let i = 0; i < pkte.length - 1; i++) d = Math.min(d, abstandStrecke(p, pkte[i], pkte[i + 1]));
  return d;
}
// Abstand zum nächsten Rand der Form
function randAbstand(p, ringe) {
  let d = Infinity;
  for (const r of ringe) for (let i = 0, j = r.length - 1; i < r.length; j = i++) d = Math.min(d, abstandStrecke(p, r[j], r[i]));
  return d;
}
// Schneiden sich die Strecken a–b und c–d? (echte Kreuzung)
function kreuzen(a, b, c, d) {
  const r = (p, q, s) => (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]);
  const d1 = r(c, d, a), d2 = r(c, d, b), d3 = r(a, b, c), d4 = r(a, b, d);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}
// Das Stück der Strecke p–q, das im Kasten liegt (Verfahren nach Liang und
// Barsky): [t0, t1] als Anteile der Strecke – oder null, wenn sie den
// Kasten nicht trifft.
function streckeImKasten(p, q, k) {
  let t0 = 0, t1 = 1;
  const dx = q[0] - p[0], dy = q[1] - p[1];
  for (const [pp, qq] of [[-dx, p[0] - k.x1], [dx, k.x2 - p[0]], [-dy, p[1] - k.y1], [dy, k.y2 - p[1]]]) {
    if (pp === 0) {
      if (qq < 0) return null;
      continue;
    }
    const t = qq / pp;
    if (pp < 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
    if (t0 > t1) return null;
  }
  return [t0, t1];
}
const streckeTrifftKasten = (p, q, k) => streckeImKasten(p, q, k) !== null;
// Fläche eines Rings mit Vorzeichen (im Bild: positiv = im Uhrzeigersinn)
function ringFlaecheMitVorzeichen(ring) {
  let s = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) s += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
  return s / 2;
}
const mitteVon = (ring) => [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length];
function umfangVon(ringe) {
  let u = 0;
  for (const r of ringe) for (let i = 0, j = r.length - 1; i < r.length; j = i++) u += Math.hypot(r[i][0] - r[j][0], r[i][1] - r[j][1]);
  return u;
}
function istKonvex(ring) {
  let vorzeichen = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], c = ring[(i + 2) % ring.length];
    const k = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (Math.abs(k) < 1e-9) continue;
    if (vorzeichen === 0) vorzeichen = Math.sign(k);
    else if (Math.sign(k) !== vorzeichen) return false;
  }
  return true;
}
// Einen konvexen Ring um „abstand“ nach innen versetzen: jede Kante parallel
// nach innen schieben und benachbarte Kanten neu schneiden.
function einruecken(ring, abstand) {
  const n = ring.length, innen = ringFlaecheMitVorzeichen(ring) > 0 ? 1 : -1;
  const kanten = [];
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    // Normale nach innen (bei Umlauf im Uhrzeigersinn im Bild: rechts herum)
    const nx = (-(b[1] - a[1]) / l) * innen, ny = ((b[0] - a[0]) / l) * innen;
    kanten.push([[a[0] + nx * abstand, a[1] + ny * abstand], [b[0] + nx * abstand, b[1] + ny * abstand]]);
  }
  const ergebnis = [];
  for (let i = 0; i < n; i++) {
    const [p1, p2] = kanten[(i + n - 1) % n], [p3, p4] = kanten[i];
    const d = (p1[0] - p2[0]) * (p3[1] - p4[1]) - (p1[1] - p2[1]) * (p3[0] - p4[0]);
    if (Math.abs(d) < 1e-9) {
      ergebnis.push(p3);
      continue;
    }
    const t = ((p1[0] - p3[0]) * (p3[1] - p4[1]) - (p1[1] - p3[1]) * (p3[0] - p4[0])) / d;
    ergebnis.push([p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1])]);
  }
  // Zu klein, um einzurücken? Dann gibt es keinen inneren Ring.
  return ringFlaecheMitVorzeichen(ergebnis) * ringFlaecheMitVorzeichen(ring) > 0 ? ergebnis : null;
}
// Ist der Ring (fast) ein Rechteck? (vier Ecken, alle Winkel 90° ± 8°)
function istFastRechteck(ring) {
  if (ring.length !== 4) return false;
  for (let i = 0; i < 4; i++) {
    const a = ring[i], b = ring[(i + 1) % 4], c = ring[(i + 2) % 4];
    const u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]];
    const cos = (u[0] * v[0] + u[1] * v[1]) / ((Math.hypot(...u) * Math.hypot(...v)) || 1);
    if (Math.abs(cos) > Math.sin((8 * Math.PI) / 180)) return false;
  }
  return true;
}
// Länge einer Punktfolge und der Punkt (samt Querrichtung) bei Anteil t
function laengeVon(pkte) {
  let l = 0;
  for (let i = 0; i < pkte.length - 1; i++) l += Math.hypot(pkte[i + 1][0] - pkte[i][0], pkte[i + 1][1] - pkte[i][1]);
  return l;
}
function punktAufLinie(pkte, t) {
  const ziel = laengeVon(pkte) * t;
  let weg = 0;
  for (let i = 0; i < pkte.length - 1; i++) {
    const a = pkte[i], b = pkte[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l > 0 && weg + l >= ziel) {
      const s = (ziel - weg) / l;
      return { p: [a[0] + s * (b[0] - a[0]), a[1] + s * (b[1] - a[1])], n: [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] };
    }
    weg += l;
  }
  return { p: pkte[0].slice(), n: [0, -1] };
}
// Die Stücke einer Punktfolge, die im Kasten liegen (für Etiketten an einer
// Linie, die nur zum Teil zu sehen ist) – das längste zuerst.
function sichtbareStuecke(pkte, k) {
  const stuecke = [];
  let jetzt = null;
  for (let i = 0; i < pkte.length - 1; i++) {
    const a = pkte[i], b = pkte[i + 1], t = streckeImKasten(a, b, k);
    if (!t) {
      jetzt = null;
      continue;
    }
    const p = [a[0] + t[0] * (b[0] - a[0]), a[1] + t[0] * (b[1] - a[1])];
    const q = [a[0] + t[1] * (b[0] - a[0]), a[1] + t[1] * (b[1] - a[1])];
    if (jetzt && t[0] === 0) jetzt.push(q);
    else {
      jetzt = [p, q];
      stuecke.push(jetzt);
    }
    if (t[1] < 1) jetzt = null;
  }
  return stuecke.sort((x, y) => laengeVon(y) - laengeVon(x));
}

// Punkte gleichmäßig, aber locker verstreut in einer Form (für Tupfen im
// Beet): Ein Raster liegt über der Form, in jedes Kästchen kommt ein Punkt an
// eine zufällige Stelle – nur die, die in der Form liegen, bleiben. Jede
// Reihe ist um ein halbes Kästchen versetzt, das wirkt natürlicher.
function streuePunkte(ringe, abstand, zz, randAbstandMin = 0, max = LAGE.maxPunkte) {
  const k = kastenVon(ringe.flat());
  if (!kastenGueltig(k)) return [];
  let a = abstand;
  while (((k.x2 - k.x1) / a + 1) * ((k.y2 - k.y1) / a + 1) > max * 2.5) a *= 1.2;
  const pkte = [];
  let reihe = 0;
  for (let y = k.y1 + a / 2; y < k.y2; y += a, reihe++) {
    for (let x = k.x1 + (reihe % 2 ? a : a / 2); x < k.x2; x += a) {
      const p = [x + (zz() - 0.5) * a * 0.7, y + (zz() - 0.5) * a * 0.7];
      if (pkte.length >= max || !imForm(p, ringe)) continue;
      if (randAbstandMin && randAbstand(p, ringe) < randAbstandMin) continue;
      pkte.push(p);
    }
  }
  return pkte;
}

// Gute Plätze für ein Etikett IN einer Form: Punkte mit viel Abstand zum
// Rand (eine einfache Suche auf einem Raster), die besten zuerst und
// untereinander nicht zu dicht. „frei(p)“ (freiwillig) sagt, wie weit es von
// dort bis zum nächsten Objekt ist, das darüber liegt (negativ: darunter).
// „bereich“ (freiwillig): gesucht wird nur dort – der Teil der Form, der
// im Rahmen für Etiketten liegt; sein Rand zählt wie der Rand der Form.
function innenPunkte(ringe, anzahl = 4, frei = null, bereich = null) {
  const gesamt = kastenVon(ringe.flat());
  const k = bereich ? schnittKasten(gesamt, bereich) : gesamt;
  const bw = k.x2 - k.x1, bh = k.y2 - k.y1;
  if (!(bw > 0 && bh > 0)) return [];
  // Ein Raster mit etwa 24 Punkten über die lange Seite (mindestens 4
  // über die kurze) – fein genug, um auch eine schmale freie Stelle
  // zwischen zwei Bäumen zu finden.
  const schritt = Math.max(Math.min(Math.max(bw, bh) / 24, Math.min(bw, bh) / 4), 0.5);
  const kandidaten = [];
  for (let y = k.y1 + schritt / 2; y < k.y2; y += schritt) {
    for (let x = k.x1 + schritt / 2; x < k.x2; x += schritt) {
      if (kandidaten.length > 1200) break;
      const p = [x, y];
      if (!imForm(p, ringe)) continue;
      let d = randAbstand(p, ringe);
      if (bereich) d = Math.min(d, x - bereich.x1, bereich.x2 - x, y - bereich.y1, bereich.y2 - y);
      if (frei && d > 0) d = Math.min(d, frei(p, d));
      if (d > 0) kandidaten.push({ p, d });
    }
  }
  kandidaten.sort((a, b) => b.d - a.d);
  const gewaehlt = [];
  for (const c of kandidaten) {
    if (gewaehlt.every((g) => Math.hypot(g.p[0] - c.p[0], g.p[1] - c.p[1]) > schritt * 1.6)) gewaehlt.push(c);
    if (gewaehlt.length >= anzahl) break;
  }
  return gewaehlt.map((g) => g.p);
}

// Die Richtung, in der eine längliche Form liegt (Grad, zwischen −90 und
// 90) – oder null, wenn sie nicht deutlich länglich ist. Genommen wird die
// Richtung der längsten Kante des größten Rings.
function laengsRichtung(ringe) {
  let ring = ringe[0], groesste = -1;
  for (const r of ringe) {
    const f = Math.abs(ringFlaecheMitVorzeichen(r));
    if (f > groesste) [ring, groesste] = [r, f];
  }
  let best = 0, winkel = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l > best) [best, winkel] = [l, Math.atan2(b[1] - a[1], b[0] - a[0])];
  }
  const c = Math.cos(winkel), s = Math.sin(winkel);
  let u1 = Infinity, u2 = -Infinity, v1 = Infinity, v2 = -Infinity;
  for (const [x, y] of ring) {
    const u = x * c + y * s, v = -x * s + y * c;
    u1 = Math.min(u1, u); u2 = Math.max(u2, u); v1 = Math.min(v1, v); v2 = Math.max(v2, v);
  }
  if ((u2 - u1) < 1.8 * (v2 - v1)) return null;
  let grad = (winkel * 180) / Math.PI;
  while (grad > 90) grad -= 180;
  while (grad <= -90) grad += 180;
  return Math.abs(grad) < 4 ? null : grad;
}

// Passt ein Kasten (Breite w, Höhe h, gedreht um „winkel“ Grad) mit der
// Mitte (cx, cy) ganz in die Form? Seine Ecken müssen drin liegen, und keine
// Kante der Form darf ihn kreuzen.
function passtInForm(ringe, cx, cy, w, h, winkel = 0) {
  const ecken = gedrehteEcken(cx, cy, w, h, winkel);
  if (!ecken.every((e) => imForm(e, ringe)) || !imForm([cx, cy], ringe)) return false;
  const kasten = kastenVon(ecken);
  for (const r of ringe) {
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const a = r[j], b = r[i];
      // Kanten weit weg vom Etikett können es nicht kreuzen
      if (Math.max(a[0], b[0]) < kasten.x1 || Math.min(a[0], b[0]) > kasten.x2 || Math.max(a[1], b[1]) < kasten.y1 || Math.min(a[1], b[1]) > kasten.y2) continue;
      for (let k = 0; k < 4; k++) if (kreuzen(a, b, ecken[k], ecken[(k + 1) % 4])) return false;
    }
  }
  return true;
}
function gedrehteEcken(cx, cy, w, h, winkel) {
  const a = (winkel * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]);
}

// =========================================================================
// 4. Der Stift: zeichnet Formen und Linien als SVG-Text
// -------------------------------------------------------------------------
// Alle Symbole zeichnen über diesen Stift. Es gibt ihn zweimal:
//   Skizze  rough.js: wackelige Striche, Schraffur wie Buntstift
//   Sauber  glatte Formen, flächige Farbe
// Die Symbole wissen nicht, welcher Stil gerade gilt (wie im Prototyp).
//
// Große Flächen: Wie viele Schraffur-Striche rough.js für eine Fläche zieht,
// wächst mit ihrem Umfang in Bildpunkten (bei einem Rest-Rasen mit vielen
// Löchern um jedes Loch herum). Stark hineingezoomt hätte ein großer Rasen
// zehntausende Striche – ein Vielfaches dessen, was man sieht. Ab
// LAGE.schraffurMusterAb Strichen füllt der Stift die Fläche darum mit einem
// gezeichneten Muster aus Schraffur-Strichen (gleiche Farbe, Richtung und
// Dichte). Das hängt nur vom Maßstab ab, nicht von der Lage des Ausschnitts
// – beim Verschieben bleibt das Bild gleich.
// =========================================================================
const roughGenerator = rough.generator();

// Die Befehle, die rough.js liefert, als kurzer Pfad-Text
function opsAlsPfad(ops) {
  let d = "";
  for (const { op, data } of ops) {
    if (op === "move") d += "M" + f1(data[0]) + " " + f1(data[1]);
    else if (op === "lineTo") d += "L" + f1(data[0]) + " " + f1(data[1]);
    else d += "C" + f1(data[0]) + " " + f1(data[1]) + " " + f1(data[2]) + " " + f1(data[3]) + " " + f1(data[4]) + " " + f1(data[5]);
  }
  return d;
}
// Ringe als Pfad-Text (gerade Kanten, jeder Ring geschlossen)
const pfadAus = (ringe) =>
  ringe.map((r) => r.map((p, i) => (i ? "L" : "M") + f1(p[0]) + " " + f1(p[1])).join("") + "Z").join("");
const linienPfad = (pkte) => pkte.map((p, i) => (i ? "L" : "M") + f1(p[0]) + " " + f1(p[1])).join("");
const kreisPfad = (cx, cy, r) =>
  `M${f1(cx - r)} ${f1(cy)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0Z`;

// Wie viele Schraffur-Striche zöge rough.js über diese Ringe? Etwa Umfang
// durch (π · Abstand) – für ein Rechteck so viele Linien, wie über die
// Fläche laufen; jedes Loch bringt Stücke dazu. Doppelt, wenn rough.js jede
// Linie zweimal zieht.
const geschaetzteStriche = (ringe, abstand, doppelt) => (umfangVon(ringe) / (Math.PI * Math.max(abstand, 0.5))) * (doppelt ? 2 : 1);

function macheStift(stil, praefix) {
  const skizze = stil === "skizze";
  const papier = STANDARD.papier[skizze ? "skizze" : "sauber"];
  // Die Muster für große Flächen (nur Skizze), je Farbe, Richtung, Dichte
  // eins – sie kommen in die <defs> des Bildes.
  const schraffurMuster = new Map();

  // Die Pfade einer rough.js-Zeichnung als SVG-Text
  function rauhePfade(zeichnung, deckkraft, strichart) {
    const o = zeichnung.options;
    let s = "";
    for (const set of zeichnung.sets) {
      const d = opsAlsPfad(set.ops);
      if (!d) continue;
      if (set.type === "fillSketch") s += `<path d="${d}" fill="none" stroke="${o.fill}" stroke-width="${f2(o.fillWeight)}"/>`;
      else if (set.type === "fillPath") s += `<path d="${d}" fill="${o.fill}"/>`;
      else s += `<path d="${d}" fill="none" stroke="${o.stroke}" stroke-width="${f2(o.strokeWidth)}"${strichart ? ` stroke-dasharray="${strichart}"` : ""}/>`;
    }
    return s ? (deckkraft < 1 ? `<g opacity="${f2(deckkraft)}">${s}</g>` : s) : "";
  }
  const fuellOptionen = (o) => ({
    seed: o.seed || 1, roughness: o.rau ?? 1.1, bowing: o.biegung ?? 1, stroke: "none",
    fill: o.fuellung, fillStyle: o.flaechig ? "solid" : "hachure",
    hachureAngle: o.winkel ?? -41, hachureGap: o.abstand ?? 4, fillWeight: o.gewicht ?? 1.2,
    disableMultiStrokeFill: o.einfachFuellung ?? false,
  });
  const strichOptionen = (o) => ({
    seed: (o.seed || 1) + 7, roughness: o.rau ?? 1, bowing: o.biegung ?? 1,
    stroke: o.strich, strokeWidth: o.staerke ?? 1, disableMultiStroke: o.einfach ?? false,
  });

  // Ein Muster aus Schraffur-Strichen (für große Flächen in der Skizze):
  // waagerechte, leicht wellige Striche im Abstand der Schraffur, die
  // Kachel um die Richtung der rough.js-Schraffur gedreht. Jeder Strich
  // endet auf der Höhe, auf der er beginnt – so laufen die Striche über die
  // Kanten der Kacheln weiter, ohne Naht.
  function musterFuer(o) {
    const abstand = Math.max(1, Math.round(o.abstand ?? 4));
    const winkel = -90 - (o.winkel ?? -41); // so liegen die Striche bei rough.js
    const schluessel = [o.fuellung, abstand, f1(winkel), f2(o.gewicht ?? 1.2), o.einfachFuellung ? 1 : 2].join("|");
    if (schraffurMuster.has(schluessel)) return schraffurMuster.get(schluessel).id;
    // Die Kennung folgt aus Farbe, Abstand, Richtung und Strich – nicht aus
    // der Reihenfolge, in der die Flächen gezeichnet werden. So bleibt jede
    // Gruppe gleich, egal welche anderen Objekte gerade im Bild sind.
    const id = `${praefix}-sm-${streuwert(schluessel).toString(36)}`;
    const zz = zufall(streuwert(schluessel));
    const B = 240, zeilen = Math.max(4, Math.round(48 / abstand)), H = zeilen * abstand;
    let d = "";
    for (let z = 0; z < zeilen; z++) {
      for (let zug = 0; zug < (o.einfachFuellung ? 1 : 2); zug++) {
        const y = (z + 0.5) * abstand + zwischen(zz, -0.25, 0.25) * abstand;
        const welle = zwischen(zz, -0.18, 0.18) * abstand, phase = zz() * B;
        d += `M${f1(-phase)} ${f1(y)}`;
        // Zwei Bögen je Kachelbreite, über die Kante hinaus (abgeschnitten)
        for (let x = -phase; x < B + B / 2; x += B / 2) d += `q${f1(B / 4)} ${f1(welle)} ${f1(B / 2)} 0`;
      }
    }
    const def = `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${B}" height="${H}" patternTransform="rotate(${f1(winkel)})">` +
      `<path d="${d}" fill="none" stroke="${o.fuellung}" stroke-width="${f2(o.gewicht ?? 1.2)}" stroke-linecap="round"/></pattern>`;
    schraffurMuster.set(schluessel, { id, def });
    return id;
  }

  return {
    stil, skizze, papier,
    // Die Muster für große Flächen, die bis jetzt gebraucht wurden
    musterDefs: () => [...schraffurMuster.values()].map((m) => m.def).join(""),

    // Eine Form aus Ringen (oder ein fertiger Pfad-Text „d“ mit Kurven) –
    // gefüllt und/oder umrandet. o: fuellung, deckkraft, winkel, abstand,
    // gewicht, flaechig, sauberDeckkraft (0 = im sauberen Stil weglassen) –
    // strich, staerke, strichDeckkraft, strichart (gestrichelt) – rau,
    // biegung, seed, einfach.
    form(ringeOderPfad, o = {}) {
      const istPfad = typeof ringeOderPfad === "string";
      if (!istPfad && !ringeOderPfad.length) return "";
      const d = istPfad ? ringeOderPfad : pfadAus(ringeOderPfad);
      let s = "";
      if (skizze) {
        const zeichne = (opt) =>
          !istPfad && ringeOderPfad.length === 1 && ringeOderPfad[0].length >= 3
            ? roughGenerator.polygon(ringeOderPfad[0], opt)
            : roughGenerator.path(d, opt);
        if (o.fuellung) {
          const deckkraft = o.deckkraft ?? 0.6;
          const gross = !istPfad && !o.flaechig &&
            geschaetzteStriche(ringeOderPfad, o.abstand ?? 4, !o.einfachFuellung) > LAGE.schraffurMusterAb;
          if (gross) s += `<path d="${d}" fill="url(#${musterFuer(o)})" fill-rule="evenodd"${deckkraft < 1 ? ` opacity="${f2(deckkraft)}"` : ""}/>`;
          else s += rauhePfade(zeichne(fuellOptionen(o)), deckkraft);
        }
        if (o.strich) s += rauhePfade(zeichne(strichOptionen(o)), o.strichDeckkraft ?? 0.85, o.strichart);
        return s;
      }
      if (o.fuellung && o.sauberDeckkraft !== 0) {
        const dk = o.sauberDeckkraft ?? Math.min(1, (o.deckkraft ?? 0.6) + 0.3);
        s += `<path d="${d}" fill="${o.fuellung}" fill-rule="evenodd"${dk < 1 ? ` fill-opacity="${f2(dk)}"` : ""}/>`;
      }
      if (o.strich) {
        s += `<path d="${d}" fill="none" stroke="${o.strich}" stroke-width="${f2((o.staerke ?? 1) * 0.85)}" stroke-opacity="${f2(o.strichDeckkraft ?? 0.85)}"${o.strichart ? ` stroke-dasharray="${o.strichart}"` : ""}/>`;
      }
      return s;
    },

    // Eine Fläche mit einem Muster füllen (Gras, Splitt, Fugen …)
    muster(ringe, musterId, deckkraft = 1) {
      if (!ringe.length) return "";
      return `<path d="${pfadAus(ringe)}" fill="url(#${musterId})" fill-rule="evenodd"${deckkraft < 1 ? ` opacity="${f2(deckkraft)}"` : ""}/>`;
    },

    // Offene Punktfolge
    linie(pkte, o = {}) {
      if (pkte.length < 2) return "";
      if (skizze) {
        const opt = strichOptionen(o);
        const z = pkte.length === 2
          ? roughGenerator.line(pkte[0][0], pkte[0][1], pkte[1][0], pkte[1][1], opt)
          : roughGenerator.linearPath(pkte, opt);
        return rauhePfade(z, o.strichDeckkraft ?? 0.85, o.strichart);
      }
      return `<path d="${linienPfad(pkte)}" fill="none" stroke="${o.strich}" stroke-width="${f2((o.staerke ?? 1) * 0.85)}" stroke-opacity="${f2(o.strichDeckkraft ?? 0.85)}"${o.strichart ? ` stroke-dasharray="${o.strichart}"` : ""}/>`;
    },

    // Kleiner Punkt (Stamm, Pfosten) – in beiden Stilen glatt
    punkt(x, y, r, farbe, deckkraft = 1) {
      return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f2(r)}" fill="${farbe}"${deckkraft < 1 ? ` fill-opacity="${f2(deckkraft)}"` : ""}/>`;
    },

    // Aussparung: deckt ab, was darunter liegt – so wie eine Fläche auf der
    // Karte die darunter verdeckt. Im Skizzenstil weiß: Die Farbebene wird
    // mit dem Papier multipliziert (vorab, siehe aufsPapier, oder im
    // Mischmodus), Weiß wird so zu Papier.
    aussparung(ringeOderPfad) {
      const d = typeof ringeOderPfad === "string" ? ringeOderPfad : pfadAus(ringeOderPfad);
      return d ? `<path d="${d}" fill="${skizze ? "#fff" : papier}" fill-rule="evenodd"/>` : "";
    },
  };
}

// „Wolken“-Kreis: ein Umriss aus kleinen Bögen – Baumkrone (wie im Prototyp)
function wolkenKreis(cx, cy, r, zz, buckel = 10, tiefe = 0.09) {
  const schritt = (2 * Math.PI) / buckel, start = zz() * 2 * Math.PI, pkte = [];
  for (let i = 0; i < buckel; i++) {
    const w = start + (i + (zz() - 0.5) * 0.3) * schritt;
    const rr = r * (1 - tiefe * zwischen(zz, 0.55, 1.05));
    pkte.push([cx + rr * Math.cos(w), cy + rr * Math.sin(w), w]);
  }
  let d = `M${f1(pkte[0][0])} ${f1(pkte[0][1])}`;
  for (let i = 0; i < buckel; i++) {
    const a = pkte[i], b = pkte[(i + 1) % buckel];
    let wb = b[2];
    if (wb < a[2]) wb += 2 * Math.PI;
    const wm = (a[2] + wb) / 2, rk = r * (1 + tiefe * zwischen(zz, 0.5, 1.2));
    d += `Q${f1(cx + rk * Math.cos(wm))} ${f1(cy + rk * Math.sin(wm))} ${f1(b[0])} ${f1(b[1])}`;
  }
  return d + "Z";
}
// Umriss mit Buckeln entlang einer Punktfolge (links der Laufrichtung
// gewölbt). Liefert nur die „Q …“-Stücke ab dem ersten Punkt.
function buckelStuecke(pkte, amp, schritt, zz) {
  let d = "";
  for (let i = 0; i < pkte.length - 1; i++) {
    const [ax, ay] = pkte[i], [bx, by] = pkte[i + 1];
    const l = Math.hypot(bx - ax, by - ay) || 1, m = Math.max(1, Math.round(l / schritt));
    const nx = (by - ay) / l, ny = -(bx - ax) / l;
    for (let k = 0; k < m; k++) {
      const u = [ax + ((bx - ax) * k) / m, ay + ((by - ay) * k) / m];
      const v = [ax + ((bx - ax) * (k + 1)) / m, ay + ((by - ay) * (k + 1)) / m];
      const h = amp * zwischen(zz, 0.6, 1.4);
      d += `Q${f1((u[0] + v[0]) / 2 + nx * h)} ${f1((u[1] + v[1]) / 2 + ny * h)} ${f1(v[0])} ${f1(v[1])}`;
    }
  }
  return d;
}
// Ring mit Buckeln, die nach innen zeigen (der Pflanzenrand im Beet)
function wolkenRingInnen(ring, amp, schritt, zz) {
  const pkte = [...ring, ring[0]];
  const folge = ringFlaecheMitVorzeichen(ring) > 0 ? pkte.slice().reverse() : pkte;
  return `M${f1(folge[0][0])} ${f1(folge[0][1])}` + buckelStuecke(folge, amp, schritt, zz) + "Z";
}
// Hecke: Band um eine Mittellinie, Ränder mit Buckeln, runde Enden
function heckenUmriss(pkte, breite, zz, amp, schritt) {
  const h = breite / 2, n = pkte.length;
  const richtung = (i) => {
    const a = pkte[Math.max(0, i - 1)], b = pkte[Math.min(n - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  const links = pkte.map((p, i) => { const [dx, dy] = richtung(i); return [p[0] + dy * h, p[1] - dx * h]; });
  const rechts = pkte.map((p, i) => { const [dx, dy] = richtung(i); return [p[0] - dy * h, p[1] + dx * h]; });
  const kappe = (p, von, nach) => {
    let d = "";
    const w0 = Math.atan2(von[1] - p[1], von[0] - p[0]);
    let w1 = Math.atan2(nach[1] - p[1], nach[0] - p[0]);
    if (w1 < w0) w1 += 2 * Math.PI;
    for (let k = 1; k <= 3; k++) {
      const wa = w0 + ((w1 - w0) * (k - 0.5)) / 3, wb = w0 + ((w1 - w0) * k) / 3, rk = h * zwischen(zz, 1.12, 1.3);
      d += `Q${f1(p[0] + rk * Math.cos(wa))} ${f1(p[1] + rk * Math.sin(wa))} ${f1(p[0] + h * Math.cos(wb))} ${f1(p[1] + h * Math.sin(wb))}`;
    }
    return d;
  };
  return (
    `M${f1(links[0][0])} ${f1(links[0][1])}` +
    buckelStuecke(links, amp, schritt, zz) +
    kappe(pkte[n - 1], links[n - 1], rechts[n - 1]) +
    buckelStuecke(rechts.slice().reverse(), amp, schritt, zz) +
    kappe(pkte[0], rechts[0], links[0]) +
    "Z"
  );
}
// Die Schatten-Sichel einer Krone (unten links, das Licht kommt von rechts
// oben): Kreis minus ein etwas kleinerer, zum Licht verschobener Kreis – als
// Punktfolge, damit rough.js sie schraffieren kann.
function sichel(cx, cy, r) {
  const r2 = r * 0.9, v = 0.3 * r;
  const c2 = [cx + v, cy - v], d = Math.hypot(v, v);
  // Schnittpunkte der beiden Kreise
  const a = (r * r - r2 * r2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, r * r - a * a));
  const ux = v / d, uy = -v / d;
  const mx = cx + a * ux, my = cy + a * uy;
  const p1 = [mx - hh * uy, my + hh * ux], p2 = [mx + hh * uy, my - hh * ux];
  const w = (p, m) => Math.atan2(p[1] - m[1], p[0] - m[0]);
  const bogen = (m, rad, von, bis, schritte) => {
    const pk = [];
    for (let i = 0; i <= schritte; i++) pk.push([m[0] + rad * Math.cos(von + ((bis - von) * i) / schritte), m[1] + rad * Math.sin(von + ((bis - von) * i) / schritte)]);
    return pk;
  };
  // Außen: großer Kreis von p1 nach p2 über die Schattenseite
  let a1 = w(p1, [cx, cy]), a2 = w(p2, [cx, cy]);
  if (a2 < a1) a2 += 2 * Math.PI;
  const mitteAussen = (a1 + a2) / 2;
  const schatten = Math.atan2(v, -v); // Richtung nach links unten
  if (Math.cos(mitteAussen - schatten) < 0) a2 -= 2 * Math.PI;
  const aussen = bogen([cx, cy], r, a1, a2, 18);
  // Innen: kleiner Kreis von p2 zurück nach p1 (die Seite im großen Kreis)
  let b1 = w(p2, c2), b2 = w(p1, c2);
  if (b2 < b1) b2 += 2 * Math.PI;
  if (Math.cos((b1 + b2) / 2 - schatten) < 0) b2 -= 2 * Math.PI;
  const innen = bogen(c2, r2, b1, b2, 18);
  return [...aussen, ...innen.slice(1, -1)];
}

// =========================================================================
// 5. Symbole – je Typ eine Funktion
// -------------------------------------------------------------------------
// Jede bekommt die Geometrie g eines Objekts in Bildpunkten (Koordinaten
// der verschobenen Gruppe: x·s, −y·s):
//   g.o      das Objekt der Plan-Daten (typ, name, hoehe, rest …)
//   g.form   die Vielecke (Außenring und Löcher), g.ringe alle Ringe
//   g.mitte, g.r            Kreis (Baum)
//   g.pkte, g.halbeBreite   Linie (Zaun, Hecke)
// und den Zusammenhang z:
//   z.stift  der Stift (Skizze oder Sauber)
//   z.zz     der eigene Zufall des Objekts
//   z.n()    der nächste Startwert für rough.js
//   z.s      Bildpunkte je Meter
//   z.einfach  true unter STANDARD.vereinfachtUnterPxJeM: keine Tupfen,
//              Blüten, Halme und Splitt-Körner (dort nicht zu erkennen)
//   z.muster die Kennungen der gemeinsamen Muster (Gras, Splitt …)
//   z.praefix  Vorsilbe für eigene Kennungen (Fugen einer Terrasse)
// und liefert SVG-Text.
// =========================================================================

// Die Außenringe einer Form (ohne Löcher)
const aussenRingeVon = (g) => (g.form ? g.form.map((v) => v[0]) : g.ringe);

function symbolRasen(g, z, t) {
  const { stift: s } = z;
  let svg = s.form(g.ringe, { fuellung: t.hell, deckkraft: 0.45, winkel: -32, abstand: 5, gewicht: 1.2, rau: 1.6, seed: z.n(), sauberDeckkraft: t.sauberDeckkraft, einfachFuellung: g.o.flaeche > 400 });
  if (!z.einfach) svg += merkmal("halme", s.muster(g.ringe, z.muster.rasen));
  // Der Rand. Beim Rest-Rasen nur außen: Seine Löcher sind genau die
  // Flächen, die darüber liegen – sie haben ihren eigenen Rand.
  svg += s.form(g.o.rest ? aussenRingeVon(g) : g.ringe, { strich: FARBE.graphit, staerke: 0.8, strichDeckkraft: 0.35, rau: 0.8, seed: z.n(), einfach: !!g.o.rest });
  return svg;
}

function symbolBeet(g, z, t) {
  const { stift: s, zz, s: m } = z;
  let svg = s.aussparung(g.ringe);
  // Die Pflanzen: ein Rand aus Buckeln etwas innerhalb der Beetkante,
  // darin zwei Schraffuren und Tupfen mit Blütenfarben.
  const amp = klemme(0.06 * m, 1, 2.4), schritt = klemme(0.3 * m, 5, 12);
  const ringeMitPlatz = g.ringe.filter((r) => Math.abs(ringFlaecheMitVorzeichen(r)) > 4);
  const dW = ringeMitPlatz.map((r) => wolkenRingInnen(r, amp, schritt, zz)).join("");
  if (dW) {
    svg += merkmal("buckelrand",
      s.form(dW, { fuellung: t.hell, deckkraft: 0.6, winkel: -38, abstand: 3.4, gewicht: 1.3, rau: 1.4, seed: z.n(), sauberDeckkraft: t.sauberDeckkraft }) +
      s.form(dW, { fuellung: t.dunkel, deckkraft: 0.3, winkel: -62, abstand: 5.5, gewicht: 1.1, rau: 1.4, seed: z.n(), sauberDeckkraft: 0.18, einfachFuellung: true }));
  }
  if (!z.einfach) {
    const abstand = Math.max(7, 0.23 * m);
    let dS = "";
    const blueten = [];
    for (const [x, y] of streuePunkte(g.ringe, abstand, zz, 2.5)) {
      const r = Math.max(1.3, Math.min(abstand * 0.3, 0.07 * m));
      const w = zz() * 2 * Math.PI;
      dS += `M${f1(x + Math.cos(w) * r)} ${f1(y + Math.sin(w) * r)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(x - Math.cos(w) * r)} ${f1(y - Math.sin(w) * r)}`;
      if (zz() < 0.45) blueten.push([x + zwischen(zz, -1.5, 1.5), y + zwischen(zz, -1.5, 1.5), t.blueten[Math.floor(zz() * t.blueten.length)]]);
    }
    if (dS) svg += merkmal("tupfen", `<path d="${dS}" fill="none" stroke="${t.dunkel}" stroke-width="0.9" stroke-opacity="${s.skizze ? 0.6 : 0.35}"/>`);
    svg += merkmal("blueten", blueten.map(([x, y, farbe]) => s.punkt(x, y, s.skizze ? 1.5 : 1.3, farbe, s.skizze ? 0.8 : 0.65)).join(""));
  }
  svg += s.form(g.ringe, { strich: FARBE.graphit, staerke: 0.9, strichDeckkraft: 0.55, rau: 0.8, seed: z.n() });
  return svg;
}

// Fugen einer Terrasse: Platten 80 × 40 cm im Läuferverband, ausgerichtet an
// der längsten Kante. Die Fugen sind das Merkmal der Terrasse (ihre Farbe
// liegt nah an Weg und Rasen) – sie stehen darum bei jedem Maßstab da: Eine
// Plattenreihe ist im Bild mindestens 4,5 Bildpunkte hoch (sonst liefen die
// Fugen zu einer Fläche zusammen). Bei kleinem Maßstab ist das Fugenbild
// darum gröber als die echten Platten – wie in der Legende ein Zeichen für
// „Platten“, kein Verlegeplan.
// Das Muster steht in der Gruppe des Objekts selbst (mit einer Kennung aus
// der Kennung des Objekts) – so bleibt jede Gruppe für sich gleich, egal
// welche anderen Objekte gerade im Bild sind.
function fugenMuster(g, z, t) {
  const h = Math.max(0.4 * z.s, 4.5), b = 2 * h;
  const ring = aussenRingeVon(g)[0];
  let best = -1, winkel = 0, start = ring[0];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (l > best) [best, winkel, start] = [l, (Math.atan2(c[1] - a[1], c[0] - a[0]) * 180) / Math.PI, a];
  }
  const id = `${z.praefix}-fugen-${idTeil(g.o.id)}`;
  const def =
    `<defs><pattern id="${id}" patternUnits="userSpaceOnUse" width="${f2(b)}" height="${f2(2 * h)}" patternTransform="translate(${f1(start[0])} ${f1(start[1])}) rotate(${f1(winkel)})">` +
    `<path d="M0 0H${f2(b)}M0 ${f2(h)}H${f2(b)}M0 0V${f2(h)}M${f2(b / 2)} ${f2(h)}V${f2(2 * h)}" fill="none" stroke="${t.dunkel}" stroke-width="0.7" stroke-opacity="${z.stift.skizze ? 0.45 : 0.35}"/></pattern></defs>`;
  return { id, def };
}
function symbolPlatten(g, z, t) {
  const { stift: s } = z;
  let svg = s.aussparung(g.ringe);
  svg += s.form(g.ringe, { fuellung: t.hell, deckkraft: 0.5, winkel: -50, abstand: 3.6, gewicht: 1.2, rau: 1.3, seed: z.n(), sauberDeckkraft: t.sauberDeckkraft });
  svg += s.form(g.ringe, { fuellung: t.grau, deckkraft: 0.26, winkel: 36, abstand: 6.5, gewicht: 1, rau: 1.3, seed: z.n(), sauberDeckkraft: 0 });
  const fugen = fugenMuster(g, z, t);
  svg += merkmal("platten", fugen.def + s.muster(g.ringe, fugen.id));
  svg += s.form(g.ringe, { strich: FARBE.graphit, staerke: 1, strichDeckkraft: 0.65, rau: 0.8, seed: z.n() });
  return svg;
}

function symbolSplitt(g, z, t) {
  const { stift: s } = z;
  let svg = s.aussparung(g.ringe);
  svg += s.form(g.ringe, { fuellung: t.hell, deckkraft: 0.6, winkel: 82, abstand: 2.8, gewicht: 1.3, rau: 1.2, seed: z.n(), sauberDeckkraft: t.sauberDeckkraft });
  if (!z.einfach) svg += merkmal("splitt", s.muster(g.ringe, z.muster.splitt));
  svg += s.form(g.ringe, { strich: FARBE.graphit, staerke: 0.9, strichDeckkraft: 0.6, rau: 0.8, seed: z.n() });
  return svg;
}

function symbolPflaster(g, z, t) {
  const { stift: s } = z;
  let svg = s.aussparung(g.ringe);
  svg += s.form(g.ringe, { fuellung: t.hell, deckkraft: 0.55, winkel: 60, abstand: 3.4, gewicht: 1.2, rau: 1.1, seed: z.n(), sauberDeckkraft: t.sauberDeckkraft });
  svg += merkmal("pflaster", s.muster(g.ringe, z.muster.pflaster));
  svg += s.form(g.ringe, { strich: FARBE.graphit, staerke: 1, strichDeckkraft: 0.65, rau: 0.8, seed: z.n() });
  return svg;
}

function symbolWasser(g, z, t) {
  const { stift: s, s: m } = z;
  let svg = s.aussparung(g.ringe);
  // Einfassung: ein heller Rand innen (bei einfachen, konvexen Becken)
  const rand = Math.max(2, 0.15 * m);
  const innen = g.ringe.length === 1 && istKonvex(g.ringe[0]) ? einruecken(g.ringe[0], rand) : null;
  const wasser = innen ? [innen] : g.ringe;
  if (innen) svg += merkmal("einfassung", s.form(g.ringe, { fuellung: FARBE.wand, deckkraft: 0.6, winkel: 20, abstand: 2.4, gewicht: 1, rau: 0.8, seed: z.n(), sauberDeckkraft: 0.8 }));
  svg += s.aussparung(wasser);
  svg += s.form(wasser, { fuellung: t.hell, deckkraft: 0.75, winkel: -62, abstand: 2.5, gewicht: 1.2, rau: 1.1, seed: z.n(), sauberDeckkraft: t.sauberDeckkraft });
  svg += s.form(wasser, { fuellung: t.dunkel, deckkraft: 0.3, winkel: 28, abstand: 6, gewicht: 1, rau: 1, seed: z.n(), sauberDeckkraft: 0.12 });
  // Drei kleine Wellenkreise (wie im Prototyp)
  const [p] = innenPunkte(wasser, 1);
  if (p && randAbstand(p, wasser) > 9) {
    let wellen = "";
    for (const r of [2.2, 5, 8]) wellen += s.form(kreisPfad(p[0], p[1], r), { strich: FARBE.graphit, staerke: 0.75, strichDeckkraft: 0.45, rau: 0.6, einfach: true, seed: z.n() });
    svg += merkmal("wellen", wellen);
  }
  svg += s.form(g.ringe, { strich: FARBE.graphit, staerke: 1.3, strichDeckkraft: 0.85, rau: 0.8, seed: z.n() });
  if (innen) svg += s.form([innen], { strich: FARBE.graphit, staerke: 0.75, strichDeckkraft: 0.55, rau: 0.6, seed: z.n() });
  return svg;
}

// Haus und Garage: kräftiger Rand. Die Garage dazu mit einer Kreuzschraffur
// (in der Skizze eine dichte Gegenschraffur, in „Sauber“ ein Muster aus
// Kreuzlinien) – ihre Farbe ist der des Hauses ähnlich.
function symbolGebaeude(g, z, t) {
  const { stift: s } = z;
  let svg = s.aussparung(g.ringe);
  svg += s.form(g.ringe, { fuellung: t.hell, deckkraft: 0.62, winkel: t.winkel, abstand: 3.2, gewicht: 1.2, rau: 1, seed: z.n(), sauberDeckkraft: t.sauberDeckkraft });
  if (t.kreuz) {
    svg += merkmal("kreuzschraffur", s.skizze
      ? s.form(g.ringe, { fuellung: t.dunkel, deckkraft: 0.4, winkel: -t.winkel, abstand: 4.5, gewicht: 1, rau: 1, seed: z.n() })
      : s.muster(g.ringe, z.muster.kreuz));
  } else {
    svg += s.form(g.ringe, { fuellung: t.dunkel, deckkraft: 0.22, winkel: -t.winkel, abstand: 7, gewicht: 1, rau: 1, seed: z.n(), sauberDeckkraft: 0 });
  }
  svg += merkmal("rand-kraeftig", s.form(g.ringe, { strich: FARBE.graphit, staerke: 1.9, strichDeckkraft: 0.9, rau: 0.7, seed: z.n() }));
  return svg;
}

// Carport: ein Dach auf Pfosten – heller, gestrichelt umrandet, Pfosten an
// jeder Ecke, bei vier Ecken dazu ein Kreuz.
function symbolDach(g, z, t) {
  const { stift: s } = z;
  let svg = s.aussparung(g.ringe);
  svg += s.form(g.ringe, { fuellung: t.hell, deckkraft: 0.45, winkel: 30, abstand: 5, gewicht: 1, rau: 1, seed: z.n(), sauberDeckkraft: t.sauberDeckkraft });
  let kreuz = "", pfosten = "";
  for (const ring of aussenRingeVon(g)) {
    if (ring.length === 4) {
      kreuz += s.linie([ring[0], ring[2]], { strich: t.dunkel, staerke: 0.8, strichDeckkraft: 0.6, rau: 0.6, einfach: true, seed: z.n() });
      kreuz += s.linie([ring[1], ring[3]], { strich: t.dunkel, staerke: 0.8, strichDeckkraft: 0.6, rau: 0.6, einfach: true, seed: z.n() });
    }
    for (const p of ring) pfosten += s.punkt(p[0], p[1], 1.6, FARBE.graphit, 0.85);
  }
  svg += merkmal("kreuz", kreuz) + merkmal("pfosten", pfosten);
  svg += merkmal("rand-gestrichelt", s.form(g.ringe, { strich: FARBE.graphit, staerke: 1.4, strichDeckkraft: 0.9, rau: 0.7, einfach: true, strichart: "6 4", seed: z.n() }));
  return svg;
}

// Überdachung: ein Dach, meist am Haus – gestrichelt umrandet wie der
// Carport, aber mit einer Schraffur in EINER Richtung und ohne Kreuz und
// Pfosten. (Die Farben der beiden sind ähnlich; so unterscheidet man sie
// auch ohne Farbe, Bauplan 4.5.)
function symbolUeberdachung(g, z, t) {
  const { stift: s } = z;
  let svg = s.aussparung(g.ringe);
  if (s.skizze) {
    svg += merkmal("schraffur-einfach", s.form(g.ringe, { fuellung: t.hell, deckkraft: 0.7, winkel: 75, abstand: 3.4, gewicht: 1.1, rau: 1, seed: z.n(), einfachFuellung: true }));
  } else {
    svg += s.form(g.ringe, { fuellung: t.hell, sauberDeckkraft: t.sauberDeckkraft });
    svg += merkmal("schraffur-einfach", s.muster(g.ringe, z.muster.dach));
  }
  svg += merkmal("rand-gestrichelt", s.form(g.ringe, { strich: FARBE.graphit, staerke: 1.4, strichDeckkraft: 0.9, rau: 0.7, einfach: true, strichart: "6 4", seed: z.n() }));
  return svg;
}

// Das Rechteck um eine Form, ausgerichtet an ihrer längsten Kante:
// [p0, p1, p2, p3] im Umlauf, p0–p1 ist eine lange Seite. (Für Gartenhaus
// und Gewächshaus, die kein Rechteck sind: Ihr Dach bzw. ihre Sprossen
// werden im Rechteck um sie gezeichnet und auf ihre Form zugeschnitten.)
function rechteckUm(ringe) {
  let best = -1, winkel = 0;
  for (const r of ringe) {
    for (let i = 0; i < r.length; i++) {
      const a = r[i], b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l > best) [best, winkel] = [l, Math.atan2(b[1] - a[1], b[0] - a[0])];
    }
  }
  const c = Math.cos(winkel), s = Math.sin(winkel);
  let u1 = Infinity, u2 = -Infinity, v1 = Infinity, v2 = -Infinity;
  for (const [x, y] of ringe.flat()) {
    const u = x * c + y * s, v = -x * s + y * c;
    u1 = Math.min(u1, u); u2 = Math.max(u2, u); v1 = Math.min(v1, v); v2 = Math.max(v2, v);
  }
  const zurueck = (u, v) => [u * c - v * s, u * s + v * c];
  const ecken = [zurueck(u1, v1), zurueck(u2, v1), zurueck(u2, v2), zurueck(u1, v2)];
  return u2 - u1 >= v2 - v1 ? ecken : [ecken[1], ecken[2], ecken[3], ecken[0]];
}
// Inhalt auf die Form eines Objekts zuschneiden (eine eigene Kennung aus der
// Kennung des Objekts, wie bei den Fugen der Terrasse)
function zugeschnitten(g, z, name, inhalt) {
  const id = `${z.praefix}-${name}-${idTeil(g.o.id)}`;
  return `<defs><clipPath id="${id}"><path d="${pfadAus(g.ringe)}" clip-rule="evenodd"/></clipPath></defs><g clip-path="url(#${id})">${inhalt}</g>`;
}

// Walmdach eines rechteckigen Gartenhauses: First in der langen Richtung,
// vier Dachflächen, verschieden hell (Licht von rechts oben).
function walmdach(ring, t) {
  let [p0, p1, p2, p3] = ring;
  if (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) < Math.hypot(p2[0] - p1[0], p2[1] - p1[1])) [p0, p1, p2, p3] = [p1, p2, p3, p0];
  const a = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), b = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
  const u = [(p1[0] - p0[0]) / a, (p1[1] - p0[1]) / a], c = mitteVon(ring), halb = (a - b) / 2;
  const r0 = [c[0] - u[0] * halb, c[1] - u[1] * halb], r1 = [c[0] + u[0] * halb, c[1] + u[1] * halb];
  const flaechen = [[p0, p1, r1, r0], [p2, p3, r0, r1], [p1, p2, r1], [p3, p0, r0]].map((f) => {
    const m = mitteVon(f), v = [m[0] - c[0], m[1] - c[1]], l = Math.hypot(...v) || 1;
    const licht = (v[0] - v[1]) / (l * Math.SQRT2); // zum Licht rechts oben: +1
    return { ring: f, farbe: licht > 0.3 ? t.hell : licht < -0.3 ? t.dunkel : t.mittel, deckkraft: licht < -0.3 ? 0.62 : 0.52, winkel: licht > 0 ? -40 : 50 };
  });
  return { flaechen, grate: [[r0, r1], [p0, r0], [p3, r0], [p1, r1], [p2, r1]] };
}
// Satteldach eines Gartenhauses, das kein Rechteck ist (L-Form, Trapez …):
// First in der langen Richtung des Rechtecks um die Form, zwei Dachflächen
// (hell und dunkel). Gezeichnet im Rechteck und auf die Form zugeschnitten
// – kein Walmdach (das gehört nur zu Rechtecken), aber auch keine leere
// Fläche: Sonst sähe ein eckiges Gartenhaus aus wie ein Haus oder ein Weg
// (die Farben liegen nah beieinander).
function satteldach([p0, p1, p2, p3], t) {
  const m0 = [(p0[0] + p3[0]) / 2, (p0[1] + p3[1]) / 2], m1 = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
  // Die erste Hälfte ist hell, wenn sie zum Licht (rechts oben) zeigt –
  // die andere ist dann die dunkle (und umgekehrt).
  const erste = mitteVon([p0, p1, m1, m0]), c = mitteVon([p0, p1, p2, p3]);
  const ersteHell = erste[0] - c[0] - (erste[1] - c[1]) >= 0;
  const flaeche = (ring, hell) => ({ ring, farbe: hell ? t.hell : t.dunkel, deckkraft: hell ? 0.52 : 0.62, winkel: hell ? -40 : 50 });
  return { flaechen: [flaeche([p0, p1, m1, m0], ersteHell), flaeche([m0, m1, p2, p3], !ersteHell)], grate: [[m0, m1]] };
}
function symbolGartenhaus(g, z, t) {
  const { stift: s } = z;
  let svg = s.aussparung(g.ringe);
  const ring = g.ringe.length === 1 ? g.ringe[0] : null;
  const rechteckig = !!ring && istFastRechteck(ring);
  const dach = rechteckig ? walmdach(ring, t) : satteldach(rechteckUm(aussenRingeVon(g)), t);
  let teile = "";
  for (const f of dach.flaechen) teile += s.form([f.ring], { fuellung: f.farbe, deckkraft: f.deckkraft, winkel: f.winkel, abstand: 2.5, gewicht: 1.2, rau: 0.9, seed: z.n(), sauberDeckkraft: f.deckkraft + 0.15 });
  for (const grat of dach.grate) teile += s.linie(grat, { strich: FARBE.dachLinie, staerke: 1.1, strichDeckkraft: 0.85, rau: 0.5, seed: z.n() });
  svg += rechteckig ? merkmal("walmdach", teile) : merkmal("satteldach", zugeschnitten(g, z, "dach", teile));
  svg += s.form(g.ringe, { strich: FARBE.dachLinie, staerke: 1.5, strichDeckkraft: 0.9, rau: 0.7, seed: z.n() });
  return svg;
}

// Gewächshaus: Glas (hell) mit Scheiben quer zur langen Seite und First.
// Ist es kein Rechteck, stehen die Sprossen im Rechteck um seine Form und
// sind auf sie zugeschnitten (sonst hätte es kein Merkmal).
function symbolGewaechshaus(g, z, t) {
  const { stift: s, s: m } = z;
  let svg = s.aussparung(g.ringe);
  svg += s.form(g.ringe, { fuellung: t.hell, deckkraft: 0.55, winkel: 20, abstand: 4, gewicht: 1, rau: 0.9, seed: z.n(), sauberDeckkraft: t.sauberDeckkraft });
  const ring = g.ringe.length === 1 ? g.ringe[0] : null;
  const rechteckig = !!ring && istFastRechteck(ring);
  let [p0, p1, p2, p3] = rechteckig ? ring : rechteckUm(aussenRingeVon(g));
  if (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) < Math.hypot(p2[0] - p1[0], p2[1] - p1[1])) [p0, p1, p2, p3] = [p1, p2, p3, p0];
  const lang = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), zahl = Math.max(1, Math.round(lang / Math.max(6, 0.8 * m)));
  let d = "";
  for (let i = 1; i < zahl; i++) {
    const q = i / zahl, a = [p0[0] + (p1[0] - p0[0]) * q, p0[1] + (p1[1] - p0[1]) * q], b = [p3[0] + (p2[0] - p3[0]) * q, p3[1] + (p2[1] - p3[1]) * q];
    d += `M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}`;
  }
  const m1 = [(p0[0] + p3[0]) / 2, (p0[1] + p3[1]) / 2], m2 = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
  const sprossen = (d ? `<path d="${d}" fill="none" stroke="${t.dunkel}" stroke-width="0.7" stroke-opacity="0.6"/>` : "") +
    s.linie([m1, m2], { strich: t.dunkel, staerke: 1, strichDeckkraft: 0.8, rau: 0.5, seed: z.n() });
  svg += merkmal("sprossen", rechteckig ? sprossen : zugeschnitten(g, z, "sprossen", sprossen));
  svg += s.form(g.ringe, { strich: t.dunkel, staerke: 1.4, strichDeckkraft: 0.9, rau: 0.7, seed: z.n() });
  return svg;
}

function symbolSchlicht(g, z, t) {
  const { stift: s } = z;
  let svg = s.aussparung(g.ringe);
  svg += s.form(g.ringe, { fuellung: t.hell, deckkraft: 0.5, winkel: 45, abstand: 4, gewicht: 1, rau: 1, seed: z.n(), sauberDeckkraft: t.sauberDeckkraft });
  svg += s.form(g.ringe, { strich: FARBE.graphit, staerke: 1, strichDeckkraft: 0.7, rau: 0.8, seed: z.n() });
  return svg;
}

// Baumkrone: Grundton, Glanzlicht oben rechts (bleibt im Skizzenstil
// Papier), Schatten-Sichel unten links, Umriss, Stamm. Der Nachbarbaum ist
// heller und gestrichelt umrandet – seine Krone ragt nur herein.
function symbolBaum(g, z, t) {
  const { stift: s, zz } = z, [cx, cy] = g.mitte, r = g.r;
  const buckel = klemme(Math.round(8 + r / 3.5), 9, 24), tiefe = r < 14 ? 0.07 : 0.04;
  const d = wolkenKreis(cx, cy, r, zz, buckel, tiefe);
  // Kleine Kronen: Schraffur und Umriss mit einem Strich statt zweien – der
  // doppelte Buntstiftstrich fällt dort nicht auf, spart aber die Hälfte.
  // „Dicht“ (sehr viele Objekte im Bild) gilt das für jeden Umriss.
  // Große Kronen (stark hineingezoomt) bekommen eine etwas weitere
  // Schraffur – sonst trüge jede Krone hunderte Striche.
  const klein = r < 30;
  // „Dicht“ (sehr viele Objekte im Bild) liegen die Striche der Schraffur
  // etwas weiter auseinander (ein Viertel weniger Striche).
  const weiter = (klein ? 1 : Math.min(2, Math.sqrt(r / 30))) * (z.dicht ? 1.25 : 1);
  let svg = "";
  if (s.skizze) {
    const licht = kreisPfad(cx + 0.34 * r, cy - 0.34 * r, r * 0.34);
    svg += s.form(d + licht, { fuellung: t.hell, deckkraft: t.nachbar ? 0.55 : 0.62, winkel: -48, abstand: 3 * weiter, gewicht: 1.3, rau: 1.2, seed: z.n(), einfachFuellung: klein });
  } else {
    svg += `<path d="${d}" fill="${t.hell}" fill-opacity="${f2(t.sauberDeckkraft)}"/>`;
    svg += `<circle cx="${f1(cx + 0.3 * r)}" cy="${f1(cy - 0.3 * r)}" r="${f1(r * 0.55)}" fill="url(#${z.muster.glanz})"/>`;
  }
  // Die Schatten-Sichel ab 5 Bildpunkten Radius – „dicht“ (sehr viele
  // Objekte im Bild, siehe hoechstensImBild) erst ab 12: Bei vielen kleinen
  // Kronen ist sie kaum zu sehen, kostet aber fast ein Drittel des Baums.
  if (r > (z.dicht ? 12 : 5)) {
    svg += merkmal("schatten", s.form([sichel(cx, cy, r * 0.97)], { fuellung: t.dunkel, deckkraft: t.nachbar ? 0.35 : 0.55, winkel: -60, abstand: 2.4 * weiter, gewicht: 1.2, rau: 1.1, seed: z.n(), sauberDeckkraft: t.nachbar ? 0.25 : 0.5, einfachFuellung: klein }));
  }
  svg += merkmal(t.nachbar ? "krone-gestrichelt" : "krone",
    s.form(d, { strich: t.nachbar ? FARBE.graphitHell : FARBE.graphit, staerke: t.nachbar ? 0.9 : 1, strichDeckkraft: t.nachbar ? 0.75 : 0.82, rau: 0.9, seed: z.n(), einfach: t.nachbar || r < 15 || !!z.dicht, strichart: t.nachbar ? "5 3.5" : undefined }));
  svg += s.punkt(cx, cy, klemme(r * 0.08, 1.2, 2.6), t.nachbar ? FARBE.graphitHell : FARBE.graphit, 0.9);
  return svg;
}

function symbolHecke(g, z, t) {
  const { stift: s, zz } = z;
  if (g.pkte.length < 2) return "";
  const breite = g.halbeBreite * 2, hoch = (g.o.hoehe || 1.5) >= 1;
  const d = heckenUmriss(g.pkte, breite, zz, Math.min(hoch ? 2.3 : 1.7, breite / 4), Math.max(5, breite * 0.55));
  const lang = laengeVon(g.pkte) > 300;
  return merkmal("band",
    s.form(d, { fuellung: t.hell, deckkraft: 0.66, winkel: -35, abstand: 2.4, gewicht: 1.3, rau: 1.3, seed: z.n(), sauberDeckkraft: t.sauberDeckkraft, einfachFuellung: lang }) +
    s.form(d, { fuellung: t.dunkel, deckkraft: hoch ? 0.42 : 0.3, winkel: -72, abstand: 3.4, gewicht: 1.2, rau: 1.3, seed: z.n(), sauberDeckkraft: 0.3, einfachFuellung: true }) +
    s.form(d, { strich: FARBE.graphit, staerke: 1.05, strichDeckkraft: 0.85, rau: 0.9, seed: z.n() }));
}

// Zaun: eine dünne Linie mit Pfosten (etwa alle 2,5 m, wo Platz ist)
function symbolZaun(g, z, t) {
  const { stift: s, s: m } = z;
  let svg = merkmal("linie", s.linie(g.pkte, { strich: t.hell, staerke: 1.4, strichDeckkraft: t.sauberDeckkraft, rau: 0.6, biegung: 0.5, seed: z.n() }));
  const abstand = 2.5 * m;
  if (abstand >= 9) {
    const laenge = laengeVon(g.pkte), zahl = Math.floor(laenge / abstand);
    let pfosten = "";
    for (let i = 0; i <= zahl; i++) {
      const { p } = punktAufLinie(g.pkte, zahl ? i / zahl : 0);
      pfosten += s.punkt(p[0], p[1], 1.7, t.dunkel, 0.9);
    }
    svg += merkmal("pfosten", pfosten);
  }
  return svg;
}

const SYMBOL_FUNKTIONEN = {
  rasen: symbolRasen, beet: symbolBeet, platten: symbolPlatten, splitt: symbolSplitt,
  pflaster: symbolPflaster, wasser: symbolWasser, gebaeude: symbolGebaeude, dach: symbolDach,
  ueberdachung: symbolUeberdachung, gartenhaus: symbolGartenhaus, gewaechshaus: symbolGewaechshaus,
  schlicht: symbolSchlicht, baum: symbolBaum, hecke: symbolHecke, zaun: symbolZaun,
};

// Der noch offene Rest: leichte graue Schraffur (im sauberen Stil die Farbe
// von „Noch offen“ der Flächenbilanz mit feinen Linien) – so sieht man, was
// noch fehlt. Ohne Rand.
function symbolOffen(ringe, z, abstand = 7) {
  const { stift: s } = z;
  if (s.skizze) return merkmal("schraffur-leise", s.form(ringe, { fuellung: OFFEN.hell, deckkraft: 0.5, winkel: 45, abstand, gewicht: 0.9, rau: 1.2, seed: 4242, einfachFuellung: true }));
  return merkmal("schraffur-leise", `<path d="${pfadAus(ringe)}" fill="${OFFEN.sauberFuellung}" fill-rule="evenodd"/>` + s.muster(ringe, z.muster.offen));
}

// Ein Haus der Nachbarn: blass, dünn umrandet (nur zur Orientierung)
function symbolNachbarhaus(ringe, z) {
  const { stift: s } = z;
  return s.form(ringe, { fuellung: NACHBARHAUS.hell, deckkraft: 0.5, winkel: 45, abstand: 4.5, gewicht: 0.9, rau: 0.9, seed: 777, sauberDeckkraft: 0.55, einfachFuellung: true }) +
    s.form(ringe, { strich: NACHBARHAUS.dunkel, staerke: 0.9, strichDeckkraft: 0.7, rau: 0.6, einfach: true, seed: 778 });
}

// Die gemeinsamen Muster (je Bild einmal): kurze Grasstriche, Splitt,
// Pflastersteine, die Linien des offenen Rests, die Kreuzschraffur der
// Garage und die Schraffur der Überdachung („Sauber“) und der Glanz der
// Kronen. Jedes Stück, das über den Rand einer Kachel ragt, steht auch auf
// der Gegenseite – so sieht man keine Nähte.
function gemeinsameMuster(praefix, skizze) {
  const ids = {
    rasen: praefix + "-gras", splitt: praefix + "-splitt", pflaster: praefix + "-pflaster", offen: praefix + "-offen",
    glanz: praefix + "-glanz", kreuz: praefix + "-kreuz", dach: praefix + "-dach",
  };
  const kachel = (id, T, striche) => {
    let inhalt = "";
    for (const st of striche) {
      for (const dx of [-T, 0, T]) for (const dy of [-T, 0, T]) {
        const k = kastenVon(st.pkte.map(([x, y]) => [x + dx, y + dy]));
        if (k.x2 < -2 || k.y2 < -2 || k.x1 > T + 2 || k.y1 > T + 2) continue;
        inhalt += `<path d="${linienPfad(st.pkte.map(([x, y]) => [x + dx, y + dy]))}" stroke="${st.farbe}" stroke-width="${f2(st.staerke)}" stroke-opacity="${f2(st.deckkraft)}"/>`;
      }
    }
    return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${T}" height="${T}"><g fill="none" stroke-linecap="round">${inhalt}</g></pattern>`;
  };
  const zz = zufall(101);
  const gras = [];
  for (let i = 0; i < 12; i++) {
    const x = zz() * 46, y = zz() * 46, l = zwischen(zz, 2, 4.5), w = ((-32 + zwischen(zz, -8, 8)) * Math.PI) / 180;
    gras.push({ pkte: [[x - Math.cos(w) * l, y - Math.sin(w) * l], [x + Math.cos(w) * l, y + Math.sin(w) * l]], farbe: PLAN_TYPEN.rasen.dunkel, staerke: zwischen(zz, 0.9, 1.7), deckkraft: zwischen(zz, 0.35, 0.65) * (skizze ? 1 : 0.7) });
  }
  const zs = zufall(202), splitt = [];
  for (let i = 0; i < 16; i++) {
    const x = zs() * 22, y = zs() * 22, l = zwischen(zs, 0.4, 0.9);
    splitt.push({ pkte: [[x - l, y], [x + l, y]], farbe: PLAN_TYPEN.weg.dunkel, staerke: 1.2, deckkraft: 0.5 });
  }
  const p = PLAN_TYPEN.stellplatz.dunkel, gk = PLAN_TYPEN.garage.dunkel, ue = PLAN_TYPEN.ueberdachung.dunkel;
  return {
    ids,
    defs:
      kachel(ids.rasen, 46, gras) +
      kachel(ids.splitt, 22, splitt) +
      `<pattern id="${ids.pflaster}" patternUnits="userSpaceOnUse" width="10" height="8"><path d="M0 0H10M0 4H10M0 0V4M5 0V4M2.5 4V8M7.5 4V8" fill="none" stroke="${p}" stroke-width="0.6" stroke-opacity="0.55"/></pattern>` +
      `<pattern id="${ids.offen}" patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(45)"><path d="M0 0V7" stroke="${OFFEN.sauberStrich}" stroke-width="1"/></pattern>` +
      `<pattern id="${ids.kreuz}" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)"><path d="M0 0V6M0 0H6" fill="none" stroke="${gk}" stroke-width="0.7" stroke-opacity="0.55"/></pattern>` +
      `<pattern id="${ids.dach}" patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(-15)"><path d="M0 0V5" fill="none" stroke="${ue}" stroke-width="0.8" stroke-opacity="0.6"/></pattern>` +
      `<radialGradient id="${ids.glanz}"><stop offset="0" stop-color="#fff" stop-opacity="0.6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`,
  };
}

// Papier-Körnung und Buntstift-Filter (nur im Skizzenstil, wie im
// Prototyp). „bereich“: wo sie wirken (in den Koordinaten des Elements,
// das sie benutzt). Die Werte sind die des Prototyps.
function papierFilter(id, [x, y, b, h]) {
  return `<filter id="${id}" x="${f1(x)}" y="${f1(y)}" width="${f1(b)}" height="${f1(h)}" filterUnits="userSpaceOnUse">` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="3" seed="11" result="fein"/>` +
    `<feColorMatrix in="fein" type="matrix" result="flecken" values="0 0 0 0 0.42  0 0 0 0 0.36  0 0 0 0 0.26  1.6 0 0 0 -0.78"/>` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.006" numOctaves="2" seed="3" result="grob"/>` +
    `<feColorMatrix in="grob" type="matrix" result="wolken" values="0 0 0 0 0.55  0 0 0 0 0.45  0 0 0 0 0.3  0.5 0 0 0 -0.2"/>` +
    `<feMerge><feMergeNode in="wolken"/><feMergeNode in="flecken"/></feMerge></filter>`;
}
function stiftFilter(id, [x, y, b, h]) {
  return `<filter id="${id}" x="${f1(x)}" y="${f1(y)}" width="${f1(b)}" height="${f1(h)}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="korn"/>` +
    `<feColorMatrix in="korn" type="matrix" result="maske" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3.4 0 0 0 -0.85"/>` +
    `<feComposite in="SourceGraphic" in2="maske" operator="in" result="gekoernt"/>` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="9" result="welle"/>` +
    `<feDisplacementMap in="gekoernt" in2="welle" scale="2.2" xChannelSelector="R" yChannelSelector="G"/></filter>`;
}
// Welche Filter gelten? STANDARD.koernung (nur im Skizzenstil – „Sauber“ hat
// nie Filter):
//   „kachel“ (Vorgabe seit der Rückmeldung D7) – keine SVG-Filter und kein
//            Mischmodus. Am iPhone ruckelte die Planansicht beim Zoomen und
//            Verschieben stark: Safari rechnet SVG-Filter (feTurbulence,
//            feDisplacementMap) Bildpunkt für Bildpunkt auf dem Prozessor –
//            bei jedem Neuzeichnen über das ganze Blatt, mit Pixeldichte 3.
//            Statt des Mischmodus „multiply“ werden die Farben vorab mit dem
//            Papier multipliziert (aufsPapier – auf dem einfarbigen Papier
//            ergibt das genau dasselbe Bild). Die Körnung des Papiers legt
//            die Planansicht als kleine Rasterkachel (CSS-Hintergrund) über
//            den Plan – das SVG selbst hat dann einfarbiges Papier.
//   „filter“ Papier- und Buntstift-Filter wie im Prototyp, Mischmodus
//   „leicht“ nur die Papier-Körnung als Filter, Mischmodus
//   „aus“    keine Filter, aber Mischmodus
// (Die drei letzten bleiben zum Vergleich und für Bilder, die nicht bewegt
// werden.)
export const KOERNUNGEN = Object.freeze(["kachel", "filter", "leicht", "aus"]);
function filterWahl(stil, koernung) {
  const k = KOERNUNGEN.includes(koernung) ? koernung : STANDARD.koernung;
  const skizze = stil === "skizze";
  return {
    papier: skizze && (k === "filter" || k === "leicht"), // Papier-Filter
    stift: skizze && k === "filter", // Buntstift-Filter
    mischen: skizze && k !== "kachel", // Mischmodus „multiply“
    vorab: skizze && k === "kachel", // Farben vorab mit dem Papier multipliziert
    koernung: k,
  };
}

// Farben „aufs Papier“ (nur Skizze mit STANDARD.koernung „kachel“): Jede
// Farbe der Zeichnung wird mit der Papierfarbe multipliziert, Kanal für
// Kanal – Weiß wird so zu Papier, jede andere Farbe etwas wärmer und dunkler.
// Genau das tat vorher der Mischmodus „multiply“ der Farbebene, nur eben bei
// jedem Malen für jeden Bildpunkt. Warum es dasselbe Bild ergibt: Im
// Mischmodus wird die Farbebene erst für sich gemalt (Farben und Deckkraft
// wie immer) und dann mit dem Papier darunter multipliziert. Normales Malen
// mischt die Farben aber nur nach ihrer Deckkraft – ob man vorher oder
// nachher mit derselben Papierfarbe malnimmt, ist darum gleich.
// Ersetzt werden alle Farben in fill="…", stroke="…" und stop-color="…".
const MAL_PAPIER = new Map(); // Farbe -> Farbe mal Papier (einmal gerechnet)
function malPapier(farbe) {
  if (MAL_PAPIER.has(farbe)) return MAL_PAPIER.get(farbe);
  const kanaele = (hex) => {
    const h = hex.slice(1);
    const lang = h.length === 3 ? h.replace(/./g, (z) => z + z) : h;
    return [0, 2, 4].map((i) => parseInt(lang.slice(i, i + 2), 16));
  };
  const p = kanaele(STANDARD.papier.skizze), f = kanaele(farbe);
  const ergebnis = "#" + f.map((wert, i) => Math.round((wert * p[i]) / 255).toString(16).padStart(2, "0")).join("");
  MAL_PAPIER.set(farbe, ergebnis);
  return ergebnis;
}
export function aufsPapier(svgText) {
  return svgText.replace(/\b(fill|stroke|stop-color)="(#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3})"/g, (_, eigenschaft, farbe) => `${eigenschaft}="${malPapier(farbe)}"`);
}

// =========================================================================
// 6. Etiketten
// =========================================================================

// Etiketten setzen, ohne dass sie sich überdecken. Der Reihe nach (die
// wichtigen zuerst) bekommt jedes den ersten freien Platz aus seiner Liste:
//   1. in der Fläche oder Krone (bei länglichen Flächen auch längs gedreht)
//   2. dicht daneben (oben, unten, links, rechts) – bei Linien neben der Linie
//   3. weiter weg mit einer dünnen Führungslinie (nur wichtige Objekte)
//   4. zuletzt mittig auf dem Objekt, aber über seinen Rand hinaus – nur wo
//      der überstehende Teil auf Rasen, „noch offen“ oder Papier liegt (wie
//      bei „daneben“; etwa ein langer Name auf einem kleinen Beet im Rasen)
// Passt nichts, bleibt das Etikett weg – der Steckbrief nennt die Angaben.
// „vorpruefung“: Bei einem Objekt, in das (bzw. neben das, innerhalb des
// Rahmens) nicht einmal das kleinste Etikett passen kann, werden gar keine
// Plätze gesucht. Das ändert nichts daran, welche Etiketten gesetzt werden
// (geprüft in Z13) – es spart nur Zeit (im riesigen Garten gut ein Drittel).
function setzeEtiketten(liste, sch, rahmen, belegt, linien, hindernisse, faktor, vorpruefung) {
  const gesetzt = [], weggelassen = [];
  const groessen = [sch.etikett, sch.klein].map(([g, w]) => [Math.round(g * faktor * 10) / 10, w]);
  for (const e of liste) {
    const masse = groessen.map(([groesse, gewicht]) => ({ groesse, gewicht, w: textBreite(e.text, sch.stil, [groesse, gewicht]) + 4, h: textHoehe(sch, groesse) + 1 }));
    const wackeln = wackelnVon(sch, e.id);
    let wahl = null;
    // Reihenfolge: in der Fläche mit großer, dann mit kleiner Schrift –
    // dann außerhalb, zuletzt über den Rand hinaus (je groß, dann klein)
    for (const stelle of ["innen", "aussen", "ueber"]) {
      if (wahl) break;
      if (vorpruefung && !kannPassen(e, stelle, masse, rahmen)) continue;
      for (const { groesse, gewicht, w, h } of masse) {
        if (wahl) break;
        for (const k of kandidatenFuer(e, w, h, stelle, rahmen)) {
          // der Kasten so, wie das Etikett dasteht – mit seinem Wackeln
          const ecken = gedrehteEcken(k.x, k.y, w, h, (k.winkel || 0) + wackeln);
          const box = kastenVon(ecken);
          if (box.x1 < rahmen.x1 || box.x2 > rahmen.x2 || box.y1 < rahmen.y1 || box.y2 > rahmen.y2) continue;
          if (belegt.some((b) => ueberlappt(b, box, 2))) continue;
          if (linien.some(([p, q]) => streckeTrifftKasten(p, q, box))) continue;
          if (k.innen && !passtInnen(e, k, w, h, box, wackeln)) continue;
          if (!k.innen && stoesstAn(box, hindernisse, e.id)) continue;
          let fuehrung = null;
          if (k.fuehrung) {
            const von = [klemme(e.anker[0], box.x1, box.x2), klemme(e.anker[1], box.y1, box.y2)];
            fuehrung = [von, e.anker];
            if (belegt.some((b) => streckeTrifftKasten(von, e.anker, b))) continue;
          }
          wahl = { ...k, w, h, groesse, gewicht, box, ecken, fuehrung, wackeln };
          break;
        }
      }
    }
    if (!wahl) {
      weggelassen.push(e.id);
      continue;
    }
    belegt.push(wahl.box);
    if (wahl.fuehrung) linien.push(wahl.fuehrung);
    gesetzt.push({ e, ...wahl });
  }
  return { gesetzt, weggelassen };
}
// Die Vorprüfung (siehe oben) – nur über den umgebenden Kasten:
//   innen   Das kleinste Etikett muss in den Teil des Kastens passen, der im
//           Rahmen liegt (bei einem Baum: in die Krone).
//   über    nur, wo „daneben“ erlaubt ist, und nur, wenn der Kasten den
//           Rahmen trifft.
//   außen   Der Kasten, um die weiteste Entfernung eines Platzes vergrößert,
//           muss den Rahmen treffen.
// Das sind nur notwendige Bedingungen – ein Platz, der sie verletzt, würde
// ohnehin verworfen.
function kannPassen(e, stelle, masse, rahmen) {
  const klein = masse[masse.length - 1], gross = masse[0];
  if (stelle === "ueber") return !!e.daneben && ueberlappt(e.kasten, rahmen);
  if (stelle === "innen") {
    if (e.r !== undefined) return (klein.w / 2) ** 2 + (klein.h / 2) ** 2 <= (0.95 * e.r) ** 2;
    if (!e.ringe) return false;
    const k = schnittKasten(e.kasten, rahmen), bw = k.x2 - k.x1, bh = k.y2 - k.y1;
    return bw > 0 && bh > 0 && klein.h <= Math.min(bw, bh) && klein.w <= Math.hypot(bw, bh);
  }
  if (!e.pkte && !e.daneben && !e.fuehrung) return false;
  const k = e.kasten, weit = Math.max(k.x2 - k.x1, k.y2 - k.y1) + 60 + gross.w + gross.h + (e.halbeBreite || 0);
  return ueberlappt({ x1: k.x1 - weit, y1: k.y1 - weit, x2: k.x2 + weit, y2: k.y2 + weit }, rahmen);
}
// Trifft der Kasten die Form? (eine Ecke drin, ein Eckpunkt der Form im
// Kasten oder eine Kante, die ihn kreuzt)
function kastenTrifftForm(box, ringe) {
  const ecken = [[box.x1, box.y1], [box.x2, box.y1], [box.x2, box.y2], [box.x1, box.y2]];
  if (ecken.some((p) => imForm(p, ringe))) return true;
  for (const r of ringe) {
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [x, y] = r[i];
      if (x > box.x1 && x < box.x2 && y > box.y1 && y < box.y2) return true;
      if (streckeTrifftKasten(r[j], r[i], box)) return true;
    }
  }
  return false;
}
// Stößt ein Etikett (außerhalb seines Objekts) an ein anderes Objekt? Rasen
// und der offene Rest sind Hintergrund – darauf darf es stehen.
function stoesstAn(box, hindernisse, selbst) {
  for (const o of hindernisse) {
    if (o.id === selbst || !ueberlappt(o.kasten, box, o.halbeBreite || 0)) continue;
    if (o.mitte) {
      const dx = Math.max(box.x1 - o.mitte[0], 0, o.mitte[0] - box.x2), dy = Math.max(box.y1 - o.mitte[1], 0, o.mitte[1] - box.y2);
      if (Math.hypot(dx, dy) < o.r) return true;
    } else if (o.pkte) {
      const gross = { x1: box.x1 - o.halbeBreite, y1: box.y1 - o.halbeBreite, x2: box.x2 + o.halbeBreite, y2: box.y2 + o.halbeBreite };
      for (let i = 0; i < o.pkte.length - 1; i++) if (streckeTrifftKasten(o.pkte[i], o.pkte[i + 1], gross)) return true;
    } else if (kastenTrifftForm(box, o.ringe)) return true;
  }
  return false;
}
function passtInnen(e, k, w, h, box, wackeln = 0) {
  // Passt es in die Fläche bzw. Krone? Gerechnet mit dem Kasten, wie das
  // Etikett dasteht – samt dem Wackeln der Skizze (sonst ragte ein breites
  // Etikett in einer schmalen Fläche mit einer Ecke über deren Rand).
  if (e.r !== undefined) {
    if ((w / 2) ** 2 + (h / 2) ** 2 > (0.95 * e.r) ** 2) return false;
  } else if (!passtInForm(e.ringe, k.x, k.y, w, h, (k.winkel || 0) + wackeln)) return false;
  // Liegt ein anderes Objekt darüber, das das Etikett berührt (ein Baum
  // auf dem Rasen, ein Beet darin, eine Hecke quer darüber)? Dann ist dort
  // nicht der richtige Platz. Zäune darf es kreuzen (wie außen).
  return !(e.oben && e.oben.length && stoesstAn(box, e.oben, e.id));
}
// Die Plätze eines Etiketts (innen: in der Fläche oder Krone; über: mittig
// auf dem Objekt, über den Rand hinaus; außen: neben der Linie, daneben, mit
// Führungslinie). Die Plätze innen und der Punkt, zu dem eine Führungslinie
// zeigt, werden erst gesucht, wenn sie gebraucht werden – und nur in dem
// Teil des Objekts, der im Rahmen liegt.
function kandidatenFuer(e, w, h, stelle, rahmen) {
  const liste = [];
  if (stelle === "ueber") {
    // Nur, wo „daneben“ erlaubt ist (also nicht bei unbenannten Bäumen,
    // Rasen und „noch offen“): dieselben Stellen wie innen, aber ohne die
    // Bedingung „ganz drin“.
    if (!e.daneben) return liste;
    return kandidatenFuer(e, w, h, "innen", rahmen).map((k) => ({ ...k, innen: false, ueber: true }));
  }
  if (stelle === "innen") {
    if (e.ringe) {
      if (!e.innen) e.innen = innenPunkte(e.ringe, e.innenAnzahl, e.frei, rahmen);
      if (e.achse === undefined) e.achse = laengsRichtung(e.ringe);
      for (const p of e.innen) {
        liste.push({ x: p[0], y: p[1], innen: true });
        if (e.achse !== null) liste.push({ x: p[0], y: p[1], winkel: e.achse, innen: true });
      }
    }
    if (e.r !== undefined) liste.push({ x: e.mitte[0], y: e.mitte[1], innen: true });
    return liste;
  }
  if (e.pkte) {
    if (!e.stueck) e.stueck = sichtbareStuecke(e.pkte, rahmen)[0] || null;
    if (e.stueck) {
      const stellen = [0.5, 0.35, 0.65, 0.2, 0.8].map((t) => punktAufLinie(e.stueck, t));
      // waagerecht neben der Linie …
      for (const { p, n } of stellen) {
        const abst = e.halbeBreite + 3 + (Math.abs(n[0]) * w + Math.abs(n[1]) * h) / 2;
        for (const seite of [1, -1]) liste.push({ x: p[0] + n[0] * abst * seite, y: p[1] + n[1] * abst * seite });
      }
      // … dann längs der Linie gedreht (wie auf einer Karte)
      for (const { p, n } of stellen) {
        let winkel = (Math.atan2(n[0], -n[1]) * 180) / Math.PI;
        if (winkel > 90) winkel -= 180;
        if (winkel <= -90) winkel += 180;
        const abst = e.halbeBreite + 3 + h / 2;
        for (const seite of [1, -1]) liste.push({ x: p[0] + n[0] * abst * seite, y: p[1] + n[1] * abst * seite, winkel });
      }
    }
  }
  if (e.daneben) {
    const b = e.kasten, cx = (b.x1 + b.x2) / 2, cy = (b.y1 + b.y2) / 2;
    // mittig über, unter, rechts und links neben dem Objekt …
    liste.push({ x: cx, y: b.y2 + 2 + h / 2 }, { x: cx, y: b.y1 - 2 - h / 2 }, { x: b.x2 + 3 + w / 2, y: cy }, { x: b.x1 - 3 - w / 2, y: cy });
    // … dann bündig mit seinen Kanten
    for (const x of [b.x1 + w / 2, b.x2 - w / 2]) liste.push({ x, y: b.y2 + 2 + h / 2 }, { x, y: b.y1 - 2 - h / 2 });
    for (const y of [b.y1 + h / 2, b.y2 - h / 2]) liste.push({ x: b.x2 + 3 + w / 2, y }, { x: b.x1 - 3 - w / 2, y });
  }
  if (e.fuehrung) {
    if (e.anker === undefined) e.anker = ankerVon(e, rahmen);
    if (e.anker) {
      const b = e.kasten, rx = (b.x2 - b.x1) / 2, ry = (b.y2 - b.y1) / 2;
      for (const weit of [14, 30, 50]) {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
          liste.push({ x: e.anker[0] + dx * (rx + weit + w / 2), y: e.anker[1] + dy * (ry + weit + h / 2), fuehrung: true });
        }
      }
    }
  }
  return liste;
}
// Wohin zeigt die Führungslinie? In die Fläche (der beste Platz innen), in
// die Mitte der Krone oder auf die Mitte des sichtbaren Stücks einer Linie –
// nur, wenn der Punkt im Rahmen liegt (sonst keine Führungslinie).
function ankerVon(e, rahmen) {
  let p = null;
  if (e.mitte) p = e.mitte;
  else if (e.ringe) p = innenPunkte(e.ringe, 1, null, rahmen)[0] || null;
  else if (e.pkte) {
    if (!e.stueck) e.stueck = sichtbareStuecke(e.pkte, rahmen)[0] || null;
    p = e.stueck ? punktAufLinie(e.stueck, 0.5).p : null;
  }
  return p && p[0] >= rahmen.x1 && p[0] <= rahmen.x2 && p[1] >= rahmen.y1 && p[1] <= rahmen.y2 ? p : null;
}

// -------------------------------------------------------------------------
// Seitenlängen des Grundstücks: an jeder Seite außen, längs gedreht (wie
// auf der Karte nach „OK“). Ist eine Seite nur zum Teil zu sehen
// (hineingezoomt), steht ihre Länge in der Mitte des sichtbaren Stücks.
//
// Welche Seiten? Die Seiten der Flurstücke, soweit sie außen liegen – wie
// auf der Karte, die jedes Flurstück Seite für Seite bemaßt. Beim
// Zusammenfügen der Flurstücke (polygon-clipping) fällt eine Ecke weg, die
// GENAU auf einer Geraden liegt (ein Grenzpunkt mitten auf einer geraden
// Seite, oder die Stelle, an der zwei Flurstücke nebeneinander an die
// Straße stoßen). Ob das geschieht, hinge vom Zufall der Koordinaten ab
// (schon 1 mm Versatz hält die Ecke). Darum kommen solche Ecken für die
// Bemaßung wieder hinein (seitenRingeVon): Das Blatt zeigt dann „12 m“ und
// „18 m“ wie die Karte, nicht einmal „30 m“. Die gemeinsame Grenze zweier
// Flurstücke liegt innen – sie ist fein gestrichelt und trägt keine Zahl.
//
// Wohin? Jede Zahl steht außen neben ihrer Seite. Stoßen zwei Zahlen
// zusammen (an einer Innenecke: Nische, Stufe, Versatz), rückt die Zahl der
// kürzeren Seite an ihrer Seite entlang, bis sie frei ist (die längeren
// Seiten werden zuerst gesetzt). Geht das nicht, bleibt die kürzere Seite
// ohne Zahl – hineingezoomt hat sie Platz. Ebenso bleibt eine Zahl weg, die
// über eine Grenze des Grundstücks ragte (in einer schmalen Nische), die
// nicht ganz in den Rahmen passt oder deren Seite (bzw. sichtbares Stück)
// zu kurz für sie ist. Abstand zwischen zwei Zahlen: wie zwischen allen
// Etiketten mindestens 2 Bildpunkte.
// -------------------------------------------------------------------------

// Die Ringe des Grundstücks für die Bemaßung: jeder Ring (offen, in Metern)
// mit den Ecken der Flurstücke, die auf einer seiner Seiten liegen (höchstens
// 1 cm daneben), dazu die Angabe, ob er ein Loch ist.
function seitenRingeVon(grundM, flurRinge) {
  const ecken = flurRinge.flat();
  const ringe = [];
  grundM.forEach((vieleck) => {
    vieleck.forEach((ring, ri) => {
      const neu = [];
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], b = ring[(i + 1) % ring.length];
        neu.push(a);
        const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
        if (!l2) continue;
        const darauf = [];
        for (const p of ecken) {
          const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2;
          // nur echt dazwischen (mehr als 1 mm von den Enden der Seite)
          if (t * Math.sqrt(l2) <= 0.001 || (1 - t) * Math.sqrt(l2) <= 0.001) continue;
          if (Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy) > 0.01) continue;
          if (!darauf.some((q) => Math.abs(q.t - t) * Math.sqrt(l2) <= 0.001)) darauf.push({ t, p });
        }
        darauf.sort((u, v) => u.t - v.t).forEach(({ p }) => neu.push(p));
      }
      ringe.push({ m: neu, loch: ri > 0 });
    });
  });
  return ringe;
}

// Trifft die Strecke p–q das (gedrehte) Viereck mit den Ecken „ecken“?
// (ein Ende darin oder eine Kante, die sie kreuzt)
function streckeTrifftViereck(p, q, ecken) {
  if (imRing(p, ecken) || imRing(q, ecken)) return true;
  for (let k = 0; k < 4; k++) if (kreuzen(p, q, ecken[k], ecken[(k + 1) % 4])) return true;
  return false;
}

// seitenRinge: [{ px, m, loch }] – die Ringe aus seitenRingeVon, dazu in
// Bildpunkten (Koordinaten der verschobenen Gruppe). rahmen: dort dürfen
// die Zahlen stehen (in denselben Koordinaten).
function seitenLaengen(seitenRinge, sch, rahmen) {
  const [groesse, gewicht] = sch.zahl;
  const hoehe = textHoehe(sch, groesse);
  const abst = groesse * 0.55 + 4; // von der Seite bis zur Mitte der Zahl
  // Alle Grenzen des Grundstücks (eine Zahl darf keine kreuzen)
  const grenzen = [];
  for (const { px } of seitenRinge) px.forEach((a, i) => grenzen.push([a, px[(i + 1) % px.length]]));
  const imRahmen = (k) => k.x1 >= rahmen.x1 && k.x2 <= rahmen.x2 && k.y1 >= rahmen.y1 && k.y2 <= rahmen.y2;

  // 1. Jede Seite, die eine Zahl tragen kann – mit ihren möglichen Plätzen:
  //    zuerst die Mitte des sichtbaren Stücks, dann Schritt für Schritt zu
  //    beiden Enden hin (die Zahl bleibt dabei ganz neben ihrer Seite, mit
  //    5 Bildpunkten Luft zu den Enden).
  const seiten = [];
  for (const { px: ring, m: ringM, loch } of seitenRinge) {
    const umlauf = ringFlaecheMitVorzeichen(ring) > 0 ? 1 : -1;
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length];
      const am = ringM[i], bm = ringM[(i + 1) % ring.length];
      const meter = Math.hypot(bm[0] - am[0], bm[1] - am[1]);
      const text = fMeter(meter);
      const lpx = Math.hypot(b[0] - a[0], b[1] - a[1]), w = textBreite(text, sch.stil, [groesse, gewicht]) + 6;
      if (meter < 1 || lpx < w + 10) return;
      const sicht = streckeImKasten(a, b, rahmen);
      if (!sicht || (sicht[1] - sicht[0]) * lpx < w + 10) return;
      // nach außen (Löcher: nach innen ins Loch, also ebenfalls vom Grundstück weg)
      const seite = umlauf * (loch ? -1 : 1);
      const nx = ((b[1] - a[1]) / lpx) * seite, ny = (-(b[0] - a[0]) / lpx) * seite;
      let winkel = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
      if (winkel > 90) winkel -= 180;
      if (winkel < -90) winkel += 180;
      const mitte = (sicht[0] + sicht[1]) / 2;
      const von = sicht[0] + (w / 2 + 5) / lpx, bis = sicht[1] - (w / 2 + 5) / lpx;
      const stellen = [mitte];
      for (const anteil of [0.25, 0.5, 0.75, 1]) stellen.push(mitte - anteil * (mitte - von), mitte + anteil * (bis - mitte));
      const plaetze = stellen.map((t) => {
        const x = a[0] + t * (b[0] - a[0]) + nx * abst, y = a[1] + t * (b[1] - a[1]) + ny * abst;
        const ecken = gedrehteEcken(x, y, w, hoehe, winkel);
        return { x, y, ecken, box: kastenVon(ecken) };
      });
      seiten.push({ text, meter, winkel, plaetze });
    });
  }

  // 2. Die längeren Seiten zuerst: Jede Zahl nimmt den ersten Platz, der im
  //    Rahmen liegt, keine schon gesetzte Zahl berührt (2 px Abstand) und
  //    über keine Grenze des Grundstücks ragt.
  seiten.sort((p, q) => q.meter - p.meter);
  const ergebnis = [];
  for (const s of seiten) {
    const platz = s.plaetze.find((p) => imRahmen(p.box) &&
      !ergebnis.some((e) => ueberlappt(e.box, p.box, 2)) &&
      !grenzen.some(([g1, g2]) => streckeTrifftViereck(g1, g2, p.ecken)));
    if (platz) ergebnis.push({ text: s.text, x: platz.x, y: platz.y, winkel: s.winkel, box: platz.box, ecken: platz.ecken, groesse, gewicht });
  }
  return ergebnis;
}

function text(x, y, inhalt, [groesse, gewicht], { anker = "start", farbe, drehung = 0, um = null } = {}) {
  const [ux, uy] = um || [x, y];
  const dreh = drehung ? ` transform="rotate(${f2(drehung)} ${f1(ux)} ${f1(uy)})"` : "";
  return `<text x="${f1(x)}" y="${f1(y)}" font-size="${groesse}" font-weight="${gewicht}"${anker !== "start" ? ` text-anchor="${anker}"` : ""}${farbe ? ` fill="${farbe}"` : ""}${dreh}>${esc(inhalt)}</text>`;
}

// =========================================================================
// 7. Die Ansicht: Einpassen
// -------------------------------------------------------------------------
// Die Ansicht, in der der Rahmen des Plans (Grundstück und was hereinragt)
// ganz in den freien Bereich passt – zwischen den Bedienelementen, mit
// STANDARD.etikettRandPx Rand für die Seitenlängen, höchstens
// STANDARD.einpassenHoechstensPxJeM (ein winziges Grundstück nicht riesig).
// breite, hoehe: die Planfläche; frei: { links, rechts, oben, unten } – so
// viele Bildpunkte belegen die Bedienelemente am jeweiligen Rand.
// Rückgabe { s, ox, oy } (wie zeichnePlan sie erwartet).
// =========================================================================
export function eingepassteAnsicht(plan, { breite, hoehe, frei = {} } = {}) {
  const f = { links: 0, rechts: 0, oben: 0, unten: 0, ...frei };
  const u = plan.rahmen;
  const bw = Math.max(u.x2 - u.x1, 1), bh = Math.max(u.y2 - u.y1, 1);
  const rand = STANDARD.etikettRandPx;
  const vb = Math.max(breite - f.links - f.rechts - 2 * rand, 40);
  const vh = Math.max(hoehe - f.oben - f.unten - 2 * rand, 40);
  const s = Math.min(vb / bw, vh / bh, STANDARD.einpassenHoechstensPxJeM);
  return { s, ox: f.links + rand + (vb - bw * s) / 2 - u.x1 * s, oy: f.oben + rand + (vh - bh * s) / 2 + u.y2 * s };
}

// =========================================================================
// 8. Den Plan zeichnen
// -------------------------------------------------------------------------
// zeichnePlan(plan, optionen) – plan aus planAusGarten (plandaten.js),
// optionen:
//   stil        "skizze" (Vorgabe) oder "sauber"
//   ansicht     { s, ox, oy } (siehe oben; ohne: eingepasst in die Fläche)
//   breite, hoehe  Größe der Planfläche in Bildpunkten
//   etikettRahmen  { x1, y1, x2, y2 }: hier dürfen Etiketten und
//               Seitenlängen stehen (frei von Bedienelementen); ohne: die
//               ganze Planfläche
//   idPraefix   Vorsilbe für Kennungen im SVG (zwei Bilder auf einer Seite)
//   etikettenBehalten  das Ergebnis der vorigen Zeichnung: Deren Etiketten
//               und Seitenlängen werden übernommen und nur um den Versatz
//               verschoben, nicht neu gesetzt – für das Nachzeichnen während
//               des Ziehens (gleicher Maßstab, gleicher Stil; sonst werden
//               sie neu gesetzt)
//   koernung    "kachel" | "filter" | "leicht" | "aus" (Vorgabe
//               STANDARD.koernung, siehe filterWahl)
//   vorpruefung false: ohne Vorprüfung der Etiketten-Plätze (nur für die
//               Prüfung Z13, die zeigt, dass sie nichts ändert)
// Rückgabe: {
//   svg          das SVG als Text (in jede Richtung um die Kulisse
//                größer als die Planfläche, um so viel nach links oben
//                versetzt – das steht schon im SVG: position, left, top
//                und transform-origin)
//   kulisse      so viele Bildpunkte über den Rand hinaus ist gemalt
//                (STANDARD.kulissePx oder STANDARD.kulisseDichtPx, siehe
//                kulisseFuer)
//   stil, ansicht, breite, hoehe, vereinfacht, dicht (siehe
//                hoechstensImBild)
//   objekte      die Kennungen der gezeichneten Objekte (unten zuerst)
//   etiketten    { gesetzt: [{ id, text, box, ecken, innen, fuehrung,
//                  groesse, winkel, wackeln }], weggelassen: [id],
//                  seitenlaengen: [{ text, box, ecken }] } – Kästen und Ecken
//                in Bildpunkten der Planfläche („box“ ist das Rechteck um
//                das Etikett, „ecken“ das Etikett selbst, so schräg, wie es
//                dasteht – samt dem Wackeln der Skizze)
//   etikettenEbene  was etikettenBehalten braucht
//   ms           Rechenzeit
// }
// =========================================================================

// Zwischenspeicher: Für den zuletzt gezeichneten Maßstab und Stil merkt
// sich das Planblatt je Plan die fertigen Gruppen der Objekte. Wird der
// Plan verschoben (gleicher Maßstab), kommen sie von hier – nur, was neu ins
// Bild rückt, wird gezeichnet. Das Ergebnis ist dasselbe wie ohne
// Zwischenspeicher (jedes Objekt hat seinen festen Zufall); es geht nur
// schneller. Ein neuer Plan (neu geöffnet) hat einen eigenen, leeren.
const ZWISCHENSPEICHER = new WeakMap();
function speicherFuer(plan, schluessel, neuerStift) {
  let eintrag = ZWISCHENSPEICHER.get(plan);
  if (!eintrag || eintrag.schluessel !== schluessel) {
    // Der Stift gehört dazu: Er merkt sich die Muster der großen Flächen,
    // auf die gespeicherte Gruppen zeigen.
    eintrag = { schluessel, stift: neuerStift(), objekte: new Map(), offen: null, grund: null };
    ZWISCHENSPEICHER.set(plan, eintrag);
  }
  return eintrag;
}

// „Dicht“: Stehen sehr viele Objekte zugleich im Bild (der riesige Garten,
// zwei- bis sechsfach gezoomt – dann ist fast noch alles zu sehen), zeichnet
// der Stift die Kronen der Bäume sparsamer: einen Umriss mit einem Strich
// und die Schatten-Sichel erst ab 12 Bildpunkten Radius. Bäume sind dort der
// größte Teil des Bildes; ohne das wüchse das SVG am iPhone über 1,5 MB
// (gemessen bis 1,75 MB, Prüfung D). Das Vereinfachen unter 3 px/m
// (STANDARD.vereinfachtUnterPxJeM: keine Tupfen, Blüten, Halme, Splitt)
// bleibt davon unberührt.
// Wie viele Objekte höchstens zugleich im Bild stehen können, hängt nur vom
// Plan, vom Maßstab und von der Größe des Bildes ab – nicht davon, wohin
// man gerade schaut: So bleibt die Entscheidung beim Verschieben gleich
// (ruhiges Bild, jedes Objekt Strich für Strich wie vorher). Gezählt wird
// auf einem Raster mit Zellen von einem Viertel der Bildgröße: das
// dichteste Stück aus 5 × 5 Zellen (etwas größer als das Bild – lieber zu
// früh sparsam als zu spät). Ein Objekt zählt in der Zelle seiner Mitte.
const DICHT_AB_OBJEKTEN = 400;
function hoechstensImBild(plan, s, breite, hoehe) {
  const K = STANDARD.kulissePx, r = plan.rahmen;
  const zw = (breite + 2 * K) / s / 4, zh = (hoehe + 2 * K) / s / 4; // Zelle in Metern
  const nx = Math.max(1, Math.ceil((r.x2 - r.x1) / zw)), ny = Math.max(1, Math.ceil((r.y2 - r.y1) / zh));
  if (nx <= 5 && ny <= 5) return plan.objekte.length; // der ganze Plan passt ins Bild
  const zellen = Array.from({ length: ny }, () => new Array(nx).fill(0));
  for (const o of plan.objekte) {
    const u = o.umriss;
    const i = klemme(Math.floor(((u.x1 + u.x2) / 2 - r.x1) / zw), 0, nx - 1), j = klemme(Math.floor(((u.y1 + u.y2) / 2 - r.y1) / zh), 0, ny - 1);
    zellen[j][i]++;
  }
  let hoechstens = 0;
  for (let j = 0; j <= Math.max(0, ny - 5); j++) {
    for (let i = 0; i <= Math.max(0, nx - 5); i++) {
      let summe = 0;
      for (let b = j; b < Math.min(ny, j + 5); b++) for (let a = i; a < Math.min(nx, i + 5); a++) summe += zellen[b][a];
      hoechstens = Math.max(hoechstens, summe);
    }
  }
  return hoechstens;
}

// Wie breit ist die Kulisse (Bildpunkte über den Bildrand hinaus)? Breit
// (STANDARD.kulissePx, 240 px) – beim Ziehen kommt ein üblicher Zug dann
// ohne Neuzeichnen aus. Schmal (STANDARD.kulisseDichtPx, 120 px) nur in
// großen, dicht belegten Gärten:
//   - bei sehr vielen Objekten im Bild („dicht“, der riesige Garten
//     gezoomt), oder
//   - wenn mit der breiten Kulisse mehr als KULISSE_VIELE Objekte im Bild
//     lägen und sie davon mehr als KULISSE_DAZU zusätzlich brächte (ein
//     großer Garten, hineingezoomt: Ringsum liegen überall Objekte).
// Warum: Jedes Objekt in der Kulisse macht das SVG größer und jedes
// Neuzeichnen langsamer. Im großen Garten (300 Objekte) wuchs das SVG
// gezoomt mit der breiten Kulisse auf bis 1,74 MB (Fund der Prüfung nach
// D7); so bleibt es wie vor D7 bei höchstens etwa 1,3 MB. In einem üblichen
// Garten liegt in der Kulisse kaum etwas (außerhalb des Grundstücks ist sie
// nur Papier) – dort bleibt sie immer breit. Gezählt wird wie bei imBild in
// zeichnePlan (umgebendes Rechteck, etwas Luft für Striche).
const KULISSE_VIELE = 100;
const KULISSE_DAZU = 20;
function kulisseFuer(plan, s, ox, oy, breite, hoehe, dicht) {
  const breit = STANDARD.kulissePx, schmal = STANDARD.kulisseDichtPx;
  if (dicht) return schmal;
  if (breit <= schmal || plan.objekte.length <= KULISSE_VIELE) return breit;
  const trifft = (u, K) => u.x2 * s + 6 >= -K - ox && u.x1 * s - 6 <= breite + K - ox && -u.y1 * s + 6 >= -K - oy && -u.y2 * s - 6 <= hoehe + K - oy;
  let alle = 0, dazu = 0;
  for (const o of plan.objekte) {
    if (!trifft(o.umriss, breit)) continue;
    alle++; // im Bild samt breiter Kulisse …
    if (!trifft(o.umriss, schmal)) dazu++; // … und nur dank ihr
  }
  return alle > KULISSE_VIELE && dazu > KULISSE_DAZU ? schmal : breit;
}

// Die Geometrie eines Objekts in Bildpunkten der verschobenen Gruppe
// (x·s, −y·s) – unabhängig davon, wo der Ausschnitt liegt.
function geometrieVon(o, s) {
  const p = ([x, y]) => [x * s, -y * s];
  if (o.mitte) {
    const mitte = p(o.mitte), r = o.radius * s;
    return { o, mitte, r, kasten: { x1: mitte[0] - r, y1: mitte[1] - r, x2: mitte[0] + r, y2: mitte[1] + r } };
  }
  if (o.punkte) {
    const pkte = o.punkte.map(p);
    const halbeBreite = Math.max(o.typ === "hecke" ? 2.5 : 0.8, (o.zeichenBreite * s) / 2);
    const k = kastenVon(pkte);
    return { o, pkte, halbeBreite, kasten: { x1: k.x1 - halbeBreite, y1: k.y1 - halbeBreite, x2: k.x2 + halbeBreite, y2: k.y2 + halbeBreite } };
  }
  const form = o.form.map((v) => v.map((ring) => offenerRing(ring).map(p))).filter((v) => v.length && v[0].length >= 3);
  const ringe = form.flat(1);
  return { o, form, ringe, kasten: kastenVon(ringe.flat()) };
}

export function zeichnePlan(plan, optionen = {}) {
  const start = performance.now();
  // Ein Plan ohne Umriss ({ fehler: "kein-umriss" }) lässt sich nicht
  // zeichnen – die Planansicht zeigt dann ihre eigene Meldung (Bauplan 5.5).
  if (!plan || plan.fehler || !Array.isArray(plan.objekte)) throw new Error("Plan-Daten ohne Grundstück: " + (plan && plan.fehler));
  const stil = optionen.stil === "sauber" ? "sauber" : "skizze";
  const sch = { ...SCHRIFT[stil], stil };
  const breite = Math.max(1, Math.round(Number(optionen.breite) || 390));
  const hoehe = Math.max(1, Math.round(Number(optionen.hoehe) || 600));
  const ansicht = optionen.ansicht && Number.isFinite(optionen.ansicht.s) && optionen.ansicht.s > 0
    ? { s: optionen.ansicht.s, ox: Number(optionen.ansicht.ox) || 0, oy: Number(optionen.ansicht.oy) || 0 }
    : eingepassteAnsicht(plan, { breite, hoehe });
  const { s, ox, oy } = ansicht;
  const praefix = sichereVorsilbe(optionen.idPraefix, "pb") + "-" + stil;
  const filter = filterWahl(stil, optionen.koernung);
  const vereinfacht = s < STANDARD.vereinfachtUnterPxJeM;
  const dicht = plan.objekte.length > DICHT_AB_OBJEKTEN && hoechstensImBild(plan, s, breite, hoehe) > DICHT_AB_OBJEKTEN;
  // Die Kulisse (so weit über den Bildrand hinaus wird gezeichnet): breit
  // (STANDARD.kulissePx) – schmal (STANDARD.kulisseDichtPx) bei sehr vielen
  // Objekten im Bild und wenn sie viele Objekte zusätzlich ins Bild brächte
  // (siehe kulisseFuer), sonst wüchse das SVG über 1,5 MB. Die Planansicht
  // liest sie aus dem Ergebnis („kulisse“).
  const K = kulisseFuer(plan, s, ox, oy, breite, hoehe, dicht);
  const vorpruefung = optionen.vorpruefung !== false;
  const rahmenS = optionen.etikettRahmen
    ? { x1: optionen.etikettRahmen.x1, y1: optionen.etikettRahmen.y1, x2: optionen.etikettRahmen.x2, y2: optionen.etikettRahmen.y2 }
    : { x1: 0, y1: 0, x2: breite, y2: hoehe };
  // Alles Weitere in Koordinaten der verschobenen Gruppe (Bildschirm minus
  // (ox, oy)): das Bild samt Kulisse und der Rahmen für Etiketten.
  const bildL = { x1: -K - ox, y1: -K - oy, x2: breite + K - ox, y2: hoehe + K - oy };
  const rahmenL = verschobenerKasten(rahmenS, -ox, -oy);

  // (Die Körnung gehört zum Schlüssel: Bei „kachel“ stehen in den
  // gespeicherten Gruppen die Farben schon „aufs Papier“ gerechnet.)
  const speicher = speicherFuer(plan, `${praefix}|${s}|${dicht ? "dicht" : "locker"}|${filter.koernung}`, () => macheStift(stil, praefix));
  // Farben aufs Papier (nur Skizze mit „kachel“, siehe aufsPapier) – sonst
  // bleibt der Text, wie er ist
  const aufs = filter.vorab ? aufsPapier : (text) => text;
  const stift = speicher.stift;
  const muster = gemeinsameMuster(praefix, stift.skizze);
  const zKopf = { stift, muster: muster.ids, praefix, s, einfach: vereinfacht, dicht };

  // --- Welche Objekte liegen im Bild (samt Kulisse)? ---------------------
  // Ein Objekt ist dabei, wenn sein umgebendes Rechteck (mit etwas Luft für
  // Striche) das Bild trifft. Es wird dann ganz gezeichnet.
  const imBild = (u, luft = 6) =>
    u.x2 * s + luft >= bildL.x1 && u.x1 * s - luft <= bildL.x2 && -u.y1 * s + luft >= bildL.y1 && -u.y2 * s - luft <= bildL.y2;
  const gezeichnet = [];
  let farbe = "";
  // Häuser der Nachbarn (nur, wenn mitgegeben)
  for (const haus of plan.nachbarhaeuser || []) {
    if (!imBild(haus.umriss)) continue;
    const g = geometrieVon(haus, s);
    farbe += aufs(`<g class="pb-nachbarhaus" data-id="${esc(haus.id)}">${symbolNachbarhaus(g.ringe, zKopf)}</g>`);
    gezeichnet.push({ ...g, id: haus.id, nachbarhaus: true });
  }
  // Der noch offene Rest
  let offenG = null;
  if (plan.offenQm > 0 && plan.offen && plan.offen.length) {
    if (!speicher.offen) {
      const o = offenEintrag(plan);
      const g = geometrieVon({ ...o, id: "offen" }, s);
      speicher.offen = { g, svg: aufs(`<g data-id="offen" data-typ="offen">${symbolOffen(g.ringe, zKopf)}</g>`) };
    }
    if (ueberlappt(speicher.offen.g.kasten, bildL)) {
      offenG = speicher.offen.g;
      farbe += speicher.offen.svg;
    }
  }
  // Die Objekte in Stapelfolge (so liefert sie planAusGarten)
  for (const o of plan.objekte || []) {
    if (!imBild(o.umriss)) continue;
    let fertig = speicher.objekte.get(o.id);
    if (!fertig) {
      const t = planTyp(o.typ, o.art);
      const g = geometrieVon(o, s);
      const seed = streuwert(o.id);
      let k = 0;
      const z = { ...zKopf, zz: zufall(seed), n: () => (seed % 100000) + ++k * 13 + 1 };
      let inhalt = "";
      try {
        inhalt = (g.ringe && !g.ringe.length) ? "" : SYMBOL_FUNKTIONEN[t.symbol](g, z, t);
      } catch (fehler) {
        inhalt = "";
      }
      fertig = { g, svg: aufs(`<g data-id="${esc(o.id)}" data-typ="${esc(o.typ)}">${inhalt}</g>`) };
      speicher.objekte.set(o.id, fertig);
    }
    farbe += fertig.svg;
    gezeichnet.push({ ...fertig.g, id: o.id });
  }
  // Das Grundstück obenauf: kräftige Grenze; innere Flurstücksgrenzen fein
  if (!speicher.grund) {
    const p = ([x, y]) => [x * s, -y * s];
    const grundPx = (plan.grundstueck || []).map((v) => v.map((ring) => offenerRing(ring).map(p)));
    const grundM = (plan.grundstueck || []).map((v) => v.map((ring) => offenerRing(ring)));
    // Für die Seitenlängen: dieselben Ringe mit den Ecken der Flurstücke,
    // die auf einer geraden Seite liegen (siehe seitenLaengen)
    const seitenRinge = seitenRingeVon(grundM, (plan.flurstuecke || []).map((f) => offenerRing(f.ring)))
      .map((r) => ({ ...r, px: r.m.map(p) }));
    let svg = "";
    if ((plan.flurstuecke || []).length > 1) {
      for (const f of plan.flurstuecke) {
        svg += stift.form([offenerRing(f.ring).map(p)], { strich: FARBE.graphitHell, staerke: 0.8, strichDeckkraft: 0.6, rau: 0.5, einfach: true, strichart: "4 3", seed: 6 });
      }
    }
    if (grundPx.length) svg += stift.form(grundPx.flat(1), { strich: FARBE.graphit, staerke: 1.6, strichDeckkraft: 0.85, rau: 0.7, seed: 5 });
    speicher.grund = { grundPx, seitenRinge, svg: aufs(`<g class="pb-grundstueck">${svg}</g>`) };
  }
  farbe += speicher.grund.svg;

  // --- Etiketten und Seitenlängen --------------------------------------
  const behalten = optionen.etikettenBehalten && optionen.etikettenBehalten.etikettenEbene;
  let ebene;
  if (behalten && behalten.stil === stil && behalten.s === s && behalten.praefix === praefix) {
    // Übernehmen: gleiche Etiketten an gleicher Stelle des Plans – sie
    // wandern mit (nur die Verschiebung der Ebene ändert sich).
    ebene = behalten;
  } else {
    ebene = setzeAlleEtiketten({ plan, gezeichnet, offenG, sch, stil, s, praefix, rahmenL, breite, stift, vorpruefung, grund: speicher.grund });
  }
  const zuBildschirm = (k) => verschobenerKasten(k, ox, oy);
  const eckenZuBildschirm = (ecken) => ecken.map(([x, y]) => [x + ox, y + oy]);

  // --- Zusammensetzen ------------------------------------------------------
  const W = breite + 2 * K, H = hoehe + 2 * K;
  // Papier und Filter je 1 px weiter als das Bild – so bleibt trotz
  // gerundeter Zahlen kein Spalt am Rand.
  const bereichL = [bildL.x1 - 1, bildL.y1 - 1, W + 2, H + 2];
  const papier = stift.papier;
  // (Die Muster liegen in der Farbebene – ihre Farben gehören darum auch
  // aufs Papier.)
  const defs =
    (filter.papier ? papierFilter(`${praefix}-papier`, bereichL) : "") +
    (filter.stift ? stiftFilter(`${praefix}-stift`, bereichL) : "") +
    aufs(muster.defs + stift.musterDefs());
  const titel = esc(vorleseText(plan));
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-K} ${-K} ${W} ${H}" width="${W}" height="${H}" ` +
    `class="planblatt planblatt--${stil}" data-version="${PLANBLATT_VERSION}" data-kulisse="${K}" role="img" aria-label="${titel}" ` +
    `style="position:absolute;left:${-K}px;top:${-K}px;transform-origin:${K}px ${K}px">` +
    `<title>${titel}</title>` +
    `<defs>${defs}</defs>` +
    `<g class="pb-plan" transform="translate(${f2(ox)} ${f2(oy)})">` +
    `<rect class="pb-papier" x="${f1(bereichL[0])}" y="${f1(bereichL[1])}" width="${bereichL[2]}" height="${bereichL[3]}" fill="${papier}"/>` +
    (filter.papier ? `<rect class="pb-koernung" x="${f1(bereichL[0])}" y="${f1(bereichL[1])}" width="${bereichL[2]}" height="${bereichL[3]}" filter="url(#${praefix}-papier)"/>` : "") +
    `<g class="pb-farbe" stroke-linecap="round" stroke-linejoin="round"${filter.stift ? ` filter="url(#${praefix}-stift)"` : ""}${filter.mischen ? ` style="mix-blend-mode:multiply"` : ""}>` +
    farbe +
    `</g></g>` +
    `<g class="pb-schrift" transform="translate(${f2(ox)} ${f2(oy)})" font-family='${sch.familie}' fill="${sch.farbe}" stroke="${papier}" stroke-width="${sch.halo}" stroke-linejoin="round" paint-order="stroke" stroke-opacity="0.9">${ebene.svg}</g>` +
    `<g class="pb-auswahl"/>` +
    `</svg>`;

  return {
    svg, stil, ansicht: { s, ox, oy }, breite, hoehe, kulisse: K, vereinfacht, dicht, koernung: filter.koernung,
    objekte: gezeichnet.filter((g) => !g.nachbarhaus).map((g) => g.id),
    etiketten: {
      gesetzt: ebene.gesetzt.map((x) => ({ ...x, box: zuBildschirm(x.box), ecken: eckenZuBildschirm(x.ecken) })),
      weggelassen: ebene.weggelassen.slice(),
      seitenlaengen: ebene.seitenlaengen.map((x) => ({ ...x, box: zuBildschirm(x.box), ecken: eckenZuBildschirm(x.ecken) })),
    },
    etikettenEbene: ebene,
    ms: performance.now() - start,
  };
}

// Alle Etiketten und Seitenlängen eines Ausschnitts setzen – in
// Koordinaten der verschobenen Gruppe. Rückgabe: die Ebene der Schrift
// (SVG-Text) und was gesetzt bzw. weggelassen ist.
function setzeAlleEtiketten({ plan, gezeichnet, offenG, sch, stil, s, praefix, rahmenL, breite, stift, vorpruefung, grund }) {
  // Seitenlängen zuerst – sie sind fest, die Etiketten weichen ihnen aus.
  const laengen = grund.seitenRinge.length ? seitenLaengen(grund.seitenRinge, sch, rahmenL) : [];
  const belegt = laengen.map((l) => l.box), fuehrungen = [];

  // Was liegt über einem Objekt? Für die Etiketten: wie weit ist es von
  // einer Stelle bis zum nächsten Objekt darüber (ein Baum auf dem Rasen,
  // ein Beet darin)? Negativ heißt: die Stelle liegt darunter.
  const objekte = gezeichnet.filter((g) => !g.nachbarhaus);
  const abstandZu = (g, p) =>
    g.mitte ? Math.hypot(p[0] - g.mitte[0], p[1] - g.mitte[1]) - g.r
      : g.pkte ? abstandLinie(p, g.pkte) - g.halbeBreite
        : imForm(p, g.ringe) ? -1 : randAbstand(p, g.ringe);
  // frei(p, bis): der Abstand zum nächsten Objekt darüber – gerechnet nur,
  // soweit er kleiner als „bis“ sein kann (ein Objekt, dessen umgebendes
  // Rechteck weiter weg liegt, kann nicht näher sein; das spart im großen
  // Garten viel Zeit, das Ergebnis bleibt gleich).
  const kastenAbstand = (k, p) => Math.hypot(Math.max(k.x1 - p[0], 0, p[0] - k.x2), Math.max(k.y1 - p[1], 0, p[1] - k.y2));
  const freiVon = (oben) => (oben.length ? (p, bis = Infinity) => {
    let d = bis;
    for (const g of oben) if (kastenAbstand(g.kasten, p) < d) d = Math.min(d, abstandZu(g, p));
    return d;
  } : null);

  const liste = [];
  objekte.forEach((g, i) => {
    const o = g.o;
    const text = etikettText(o);
    if (!text || (g.ringe && !g.ringe.length)) return;
    // Wichtig: Benanntes (außer Bäumen) und bekannte Gebäude
    const wichtig = (!!o.name && o.art !== "kreis") || (o.art === "flaeche" && o.gruppe === "bebaut" && hatEigenen(PLAN_TYPEN, o.typ));
    const eintrag = {
      id: o.id, text, ringe: g.ringe, mitte: g.mitte, r: g.r, pkte: g.pkte,
      halbeBreite: g.halbeBreite, kasten: g.kasten, wichtig: wichtig || !!o.name,
      // Dicht daneben: Flächen ab 4 m² und benannte Bäume (und
      // Nachbarbäume); mit Führungslinie nur wichtige (Gebäude, Benanntes)
      daneben: (!!g.ringe && o.flaeche >= 4 && o.typ !== "rasen") || (g.r !== undefined && (!!o.name || o.typ === "nachbarbaum")),
      fuehrung: wichtig || !!o.name,
      flaeche: o.flaeche, rest: !!o.rest,
      innenAnzahl: o.typ === "rasen" ? 16 : 8,
    };
    if (!g.pkte) {
      // Was liegt darüber? (Zäune zählen nicht – über einen Zaun darf ein
      // Etikett hinweggehen.)
      const oben = objekte.slice(i + 1).filter((x) => x.o.typ !== "zaun" && ueberlappt(x.kasten, g.kasten));
      eintrag.frei = freiVon(oben);
      eintrag.oben = oben;
    }
    liste.push(eintrag);
  });
  if (offenG) {
    // Das Stück, von dem am meisten im Rahmen liegt, bekommt das Etikett
    let groesstes = null, beste = -1;
    for (const v of offenG.form) {
      const k = schnittKasten(kastenVon(v[0]), rahmenL);
      const f = Math.max(0, k.x2 - k.x1) * Math.max(0, k.y2 - k.y1);
      if (f > beste) [groesstes, beste] = [v, f];
    }
    if (groesstes) {
      // Über dem offenen Rest liegen nur Bäume und Linien (jede Fläche ist
      // ein Loch in ihm); Zäune darf das Etikett kreuzen.
      const kasten = kastenVon(groesstes.flat());
      const oben = objekte.filter((g) => (g.mitte || g.pkte) && g.o.typ !== "zaun" && ueberlappt(g.kasten, kasten));
      liste.push({
        id: "offen", text: etikettText(offenEintrag(plan)), ringe: groesstes, kasten,
        offen: true, flaeche: plan.offenQm, innenAnzahl: 16, frei: freiVon(oben), oben,
      });
    }
  }
  // Reihenfolge: Wichtiges zuerst, dann Kleines vor Großem (große Flächen
  // finden auch später noch einen Platz), Rest-Rasen und „noch offen“ zuletzt.
  const stufe = (e) => (e.offen || e.rest ? 3 : e.wichtig ? 0 : e.pkte ? 2 : 1);
  liste.sort((a, b) => stufe(a) - stufe(b) || a.flaeche - b.flaeche);
  // Hindernisse: alles außer Rasen (Hintergrund); Zäune sind so dünn, dass
  // ein Etikett sie kreuzen darf. Die Häuser der Nachbarn sind kein Papier.
  const hindernisse = gezeichnet
    .filter((g) => g.o.typ !== "rasen" && g.o.typ !== "zaun")
    .map((g) => ({ id: g.id, kasten: g.kasten, mitte: g.mitte, r: g.r, pkte: g.pkte, halbeBreite: g.halbeBreite, ringe: g.ringe }));
  // Auf schmalen Bildschirmen (Handy) etwas kleinere Etiketten
  const faktor = klemme(breite / LAGE.etikettFaktor.abBreite, LAGE.etikettFaktor.kleinster, 1);
  const { gesetzt, weggelassen } = setzeEtiketten(liste, sch, rahmenL, belegt, fuehrungen, hindernisse, faktor, vorpruefung);

  let svg = "";
  for (const l of laengen) svg += text(l.x, l.y + grundlinieUnterMitte(sch, l.groesse), l.text, [l.groesse, l.gewicht], { anker: "middle", farbe: sch.leise, drehung: l.winkel, um: [l.x, l.y] });
  for (const g of gesetzt) {
    if (g.fuehrung) {
      const [von, nach] = g.fuehrung;
      svg += stift.linie([von, nach], { strich: FARBE.graphit, staerke: 0.75, strichDeckkraft: 0.7, rau: 0.5, biegung: 0.6, einfach: true, seed: (streuwert(g.e.id) % 1000) + 3 });
      svg += stift.punkt(nach[0], nach[1], 1.6, FARBE.graphit, 0.8);
    }
    // (das Wackeln der Skizze hat der Etiketten-Setzer schon mitgerechnet)
    svg += text(g.x, g.y + grundlinieUnterMitte(sch, g.groesse), g.e.text, [g.groesse, g.gewicht], { anker: "middle", drehung: (g.winkel || 0) + g.wackeln, um: [g.x, g.y] });
  }
  return {
    stil, s, praefix, svg,
    gesetzt: gesetzt.map((g) => ({ id: g.e.id, text: g.e.text, box: g.box, ecken: g.ecken, innen: !!g.innen, fuehrung: !!g.fuehrung, groesse: g.groesse, winkel: g.winkel || 0, wackeln: g.wackeln })),
    weggelassen,
    seitenlaengen: laengen.map((l) => ({ text: l.text, box: l.box, ecken: l.ecken })),
  };
}

// =========================================================================
// 9. Markierung, Legende, Nordpfeil und Maßstab, Papier
// =========================================================================

// Die Markierung eines angetippten Objekts (gestrichelt in der Akzentfarbe
// der App – das ist Bedienung, keine Datenfarbe). „objekt“: ein Objekt der
// Plan-Daten, der noch offene Rest (offenEintrag) oder ein Haus der
// Nachbarn; „ansicht“ { s, ox, oy }. Rückgabe: SVG-Text in Bildpunkten der
// Planfläche (für die Gruppe „pb-auswahl“).
export function auswahlUmriss(objekt, ansicht) {
  if (!objekt || !ansicht) return "";
  const { s, ox, oy } = ansicht, farbe = STANDARD.auswahlFarbe;
  const p = ([x, y]) => [ox + x * s, oy - y * s];
  const a = `fill="none" stroke="${farbe}" stroke-width="2.4" stroke-dasharray="6 4" stroke-linejoin="round"`;
  if (objekt.mitte) {
    const [cx, cy] = p(objekt.mitte);
    return `<path d="${kreisPfad(cx, cy, objekt.radius * s + 2)}" ${a}/>`;
  }
  if (objekt.form) return `<path d="${pfadAus(objekt.form.flat(1).map((r) => offenerRing(r).map(p)))}" ${a} fill-rule="evenodd"/>`;
  if (objekt.punkte) {
    const breite = Math.max(2.4, (objekt.zeichenBreite || 0) * s + 6);
    return `<path d="${linienPfad(objekt.punkte.map(p))}" fill="none" stroke="${farbe}" stroke-opacity="0.45" stroke-width="${f1(breite)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  return "";
}

// Ein kleines Bild je Eintrag der Legende (legendeVon in plandaten.js):
// { typ, art, text } – ein Typ, „offen“, „grundstueck“ oder „nachbarhaus“.
// Gezeichnet mit denselben Symbolen wie der Plan, im Maßstab LAGE.legendeM.
// groesse: [Breite, Höhe] in Bildpunkten (Vorgabe 44 × 30); idPraefix:
// Vorsilbe der Kennungen (zwei gleiche Symbole auf einer Seite – etwa in
// Legende und Steckbrief – brauchen verschiedene).
export function legendenSymbol(eintrag, stil, groesse = [44, 30], idPraefix = "pl") {
  const st = stil === "sauber" ? "sauber" : "skizze";
  const [B, H] = Array.isArray(groesse) ? groesse : [Number(groesse) || 44, Math.round((Number(groesse) || 44) * 0.68)];
  const typ = eintrag && eintrag.typ ? String(eintrag.typ) : "schlicht";
  const art = eintrag && eintrag.art ? eintrag.art : "flaeche";
  const praefix = sichereVorsilbe(idPraefix, "pl") + "-" + st + "-" + idTeil(typ);
  const stift = macheStift(st, praefix);
  const muster = gemeinsameMuster(praefix, stift.skizze);
  const seed = streuwert("legende-" + typ);
  let k = 0;
  const z = { stift, muster: muster.ids, praefix, s: LAGE.legendeM, einfach: false, zz: zufall(seed), n: () => (seed % 100000) + ++k * 13 + 1 };
  const rand = 3, rechteck = [[rand, rand], [B - rand, rand], [B - rand, H - rand], [rand, H - rand]];
  const flaeche = { o: { id: "legende-" + typ, typ, art, flaeche: 10, hoehe: 1.8 }, form: [[rechteck]], ringe: [rechteck], kasten: { x1: rand, y1: rand, x2: B - rand, y2: H - rand } };
  let inhalt = "";
  if (typ === "offen") inhalt = symbolOffen([rechteck], z, 4);
  else if (typ === "grundstueck") inhalt = stift.form([rechteck], { strich: FARBE.graphit, staerke: 1.6, strichDeckkraft: 0.85, rau: 0.7, seed: 5 });
  else if (typ === "nachbarhaus") inhalt = symbolNachbarhaus([rechteck], z);
  else {
    const t = planTyp(typ, art);
    const f = SYMBOL_FUNKTIONEN[t.symbol];
    const o = { ...flaeche.o, breite: typ === "hecke" ? 0.6 : undefined };
    if (art === "kreis") inhalt = f({ o, mitte: [B / 2, H / 2], r: H / 2 - 1 }, z, t);
    else if (art === "linie") inhalt = f({ o, pkte: [[rand + 2, H / 2], [B - rand - 2, H / 2]], halbeBreite: typ === "hecke" ? 4.5 : 1 }, z, t);
    else inhalt = f(flaeche, z, t);
  }
  // Filter und Mischmodus wie im Plan (filterWahl). Die Farben bleiben, wie
  // sie sind: Das Symbol steht auf einer weißen Karte (Legende, Steckbrief),
  // und mal Weiß ändert der Mischmodus nichts.
  const filter = filterWahl(st, STANDARD.koernung);
  const defs = (filter.stift ? stiftFilter(`${praefix}-stift`, [0, 0, B, H]) : "") + muster.defs + stift.musterDefs();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${B} ${H}" width="${B}" height="${H}" class="pb-legende-symbol" data-typ="${esc(typ)}" aria-hidden="true">` +
    `<defs>${defs}</defs>` +
    `<g stroke-linecap="round" stroke-linejoin="round"${filter.stift ? ` filter="url(#${praefix}-stift)"` : ""}${filter.mischen ? ` style="mix-blend-mode:multiply"` : ""}>${inhalt}</g></svg>`;
}

// Runde Länge für die Maßstabsleiste: 1, 2, 5, 10, 20, 50 … m – die größte,
// die in „maxPx“ passt (mindestens 1 m); dazu die Teilung in gleiche Stücke.
export function massstabsLaenge(s, maxPx) {
  const stufen = [[1, 5], [2, 4], [5, 5], [10, 5], [20, 4], [50, 5], [100, 5], [200, 4], [500, 5], [1000, 5]];
  let wahl = stufen[0];
  for (const st of stufen) if (st[0] * s <= maxPx) wahl = st;
  return { meter: wahl[0], teile: wahl[1] };
}

// Nordpfeil und Maßstab als kleines Bild (für die Bedienelemente der
// Planansicht): links der Pfeil mit „N“ – er zeigt genau nach oben, denn der
// Plan steht wie die Karte (geografisch Nord oben) –, daneben die Leiste
// mit „0“ und der Länge. s: Bildpunkte je Meter; maxPx: so lang darf die
// Leiste höchstens sein. Rückgabe { svg, meter, breite, hoehe }.
export function randInfo(stil, s, { maxPx = 110, idPraefix = "pr" } = {}) {
  const st = stil === "sauber" ? "sauber" : "skizze";
  const sch = SCHRIFT[st];
  const praefix = sichereVorsilbe(idPraefix, "pr") + "-" + st;
  const stift = macheStift(st, praefix);
  const { meter, teile } = massstabsLaenge(s, maxPx);
  const laenge = meter * s, x0 = 40, y0 = 26, hb = 6;
  const zahl = [st === "skizze" ? 15 : 10.5, 500];
  const ende = `${meter} m`;
  const breite = Math.ceil(x0 + laenge + textBreite(ende, st, zahl) / 2 + 4), hoehe = 46;
  const nx = 16, ny = 30;
  let farbe = stift.form(kreisPfad(nx, ny, 11), { strich: FARBE.graphit, staerke: 1, strichDeckkraft: 0.7, rau: 0.6, seed: 41 });
  farbe += stift.form([[[nx, ny - 15], [nx + 7, ny + 9], [nx, ny + 4]]], { fuellung: FARBE.graphit, deckkraft: 0.9, flaechig: true, sauberDeckkraft: 0.85, strich: FARBE.graphit, staerke: 1, rau: 0.4, seed: 42 });
  farbe += stift.form([[[nx, ny - 15], [nx - 7, ny + 9], [nx, ny + 4]]], { strich: FARBE.graphit, staerke: 1, strichDeckkraft: 0.85, rau: 0.4, seed: 43 });
  const stueck = laenge / teile;
  for (let i = 0; i < teile; i++) {
    const x1 = x0 + i * stueck;
    farbe += stift.form([[[x1, y0], [x1 + stueck, y0], [x1 + stueck, y0 + hb], [x1, y0 + hb]]], {
      fuellung: i % 2 ? undefined : FARBE.graphit, flaechig: true, deckkraft: 0.8, sauberDeckkraft: 0.8,
      strich: FARBE.graphit, staerke: 0.8, strichDeckkraft: 0.85, rau: 0.4, einfach: true, seed: 50 + i,
    });
  }
  const filter = filterWahl(st, STANDARD.koernung);
  const schrift =
    text(nx, 12, "N", [st === "skizze" ? 16 : 11, 600], { anker: "middle" }) +
    text(x0, y0 + hb + 13, "0", zahl, { anker: "middle" }) +
    text(x0 + laenge, y0 + hb + 13, ende, zahl, { anker: "middle" });
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${breite} ${hoehe}" width="${breite}" height="${hoehe}" class="pb-randinfo" role="img" aria-label="Norden oben, Maßstab ${meter} m">` +
    `<defs>${filter.stift ? stiftFilter(`${praefix}-stift`, [0, 0, breite, hoehe]) : ""}</defs>` +
    // (Nordpfeil und Maßstab stehen auf dem Papier: Mit „kachel“ sind ihre
    // Farben darum aufs Papier gerechnet – wie vorher mit dem Mischmodus.)
    `<g stroke-linecap="round" stroke-linejoin="round"${filter.stift ? ` filter="url(#${praefix}-stift)"` : ""}${filter.mischen ? ` style="mix-blend-mode:multiply"` : ""}>${filter.vorab ? aufsPapier(farbe) : farbe}</g>` +
    `<g font-family='${sch.familie}' fill="${sch.farbe}">${schrift}</g></svg>`;
  return { svg, meter, breite, hoehe };
}

// Die feste Papier-Ebene hinter dem Plan (Bauplan 4.6): Papierfarbe und
// Körnung über die ganze Planfläche. Erscheint beim schnellen Ziehen doch
// einmal ein Streifen ohne Zeichnung, zeigt er Papier statt einer glatten
// Fläche mit harter Kante. Mit STANDARD.koernung „kachel“ nur die
// Papierfarbe – die Körnung legt dann die Planansicht als Rasterkachel
// darüber (CSS-Hintergrund).
export function papierSvg(stil, breite, hoehe, { idPraefix = "pp", koernung } = {}) {
  const st = stil === "sauber" ? "sauber" : "skizze";
  const praefix = sichereVorsilbe(idPraefix, "pp") + "-" + st;
  const filter = filterWahl(st, koernung);
  const b = Math.max(1, Math.round(breite)), h = Math.max(1, Math.round(hoehe));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${b} ${h}" width="${b}" height="${h}" class="pb-papierebene" aria-hidden="true">` +
    `<defs>${filter.papier ? papierFilter(`${praefix}-papier`, [0, 0, b, h]) : ""}</defs>` +
    `<rect width="${b}" height="${h}" fill="${STANDARD.papier[st]}"/>` +
    (filter.papier ? `<rect width="${b}" height="${h}" filter="url(#${praefix}-papier)"/>` : "") +
    `</svg>`;
}
