// =========================================================================
// Grünriss – Planblatt: der Garten als Bestandsplan im Stil der Skizze
// (ENTWURF für Schritt 3 – liegt noch nicht in src/)
// -------------------------------------------------------------------------
// Dieser Baustein zeichnet einen gespeicherten Garten (Speicherformat 5,
// siehe gaerten.js) als Planblatt: Grundstück, Gebäude, Beläge, Beete,
// Rasen, Bäume, Hecken und Zäune, der noch offene Rest – dazu Etiketten,
// Legende, Maßstab, Nordpfeil und ein Kopf mit Name, Fläche und Datum.
//
// Zwei Stile:
//   „skizze“  wie mit Buntstift auf Papier gezeichnet (rough.js für die
//             wackeligen Striche und Schraffuren, SVG-Filter für Papier und
//             Stiftkörnung, Handschrift Caveat)
//   „sauber“  dieselben Symbole und Farben, glatt und flächig (Schrift Geist)
//
// Nur das Rechnen – ohne Karte und Oberfläche: Aus Garten und Optionen wird
// ein SVG als TEXT. Darum lässt sich der Baustein ohne Browser prüfen
// (planblatt.test.mjs). Das Einhängen in die Seite, das Umschalten und der
// Steckbrief beim Antippen stehen getrennt in planansicht.js.
//
// Er liest genau die Objekte, die der Editor speichert – keine zweite Kopie:
// dieselben Typen (typen.js), dieselbe Messung in UTM-Metern (messen.js),
// derselbe Rest-Rasen und derselbe noch offene Rest (bilanz.js).
//
// Ruhiges Bild: Jedes Objekt hat seinen eigenen, festen Zufall (aus seiner
// Kennung). Wer den Plan neu zeichnet, bekommt genau dasselbe Bild; wird ein
// anderes Objekt verschoben, bleibt jedes übrige Objekt Strich für Strich
// gleich (solange sich der Maßstab des Blatts nicht ändert).
//
// Beim Einbau (src/planblatt.js):
//   - Die Importe "../../src/…" werden zu "./…".
//   - messen.js bekommt ein „export“ vor „function nachUtm“; der Block
//     „nachUtm (vorläufig)“ unten entfällt dann.
//   - typen.js kennt (mit Schritt 2) den Typ „nachbarbaum“; die Ergänzung
//     NEUE_TYPEN unten bleibt als Rückfall harmlos stehen oder entfällt.
// =========================================================================

import rough from "roughjs";
import polygonClipping from "polygon-clipping";
import proj4 from "proj4";
import { istBekannterTyp, rangVon, gruppeVon, typNameVon } from "../../src/typen.js";
import { linienLaenge, nachLngLat, objektFlaeche, polygonFlaeche, teilstuecke } from "../../src/messen.js";
import {
  abweichendeAmtlicheFlaeche,
  freieFlaeche,
  istRestRasen,
  mitAktuellemRestRasen,
  mitEinemRestRasen,
} from "../../src/bilanz.js";
import { flaecheVon } from "../../src/gaerten.js";
import { BREITEN } from "./schriftmasse.js";

// Fassung des Planblatts – steht im SVG, hilft beim Vergleichen von Bildern.
export const PLANBLATT_VERSION = "entwurf-1";
export const STILE = ["skizze", "sauber"];

// -------------------------------------------------------------------------
// nachUtm (vorläufig): Punkt [Länge, Breite] -> [Ost, Nord] in Metern
// (UTM32, EPSG:25832) – genau wie messen.js rechnet (dort ist die Funktion
// noch nicht nach außen sichtbar). Beim Einbau aus messen.js importieren.
// -------------------------------------------------------------------------
proj4.defs("EPSG:25832", "+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs");
const umrechner = proj4("EPSG:4326", "EPSG:25832");
function nachUtm(p) {
  const [e, n] = umrechner.forward([p[0], p[1]]);
  if (Number.isFinite(e) && Number.isFinite(n)) return [e, n];
  // Weit weg von NRW: einfache Umrechnung, Hauptsache eine Zahl (wie messen.js).
  return [p[0] * 111320 * Math.cos((p[1] * Math.PI) / 180), p[1] * 111320];
}

// Typen, die typen.js im Stand von Schritt 1 noch nicht kennt. Der
// Nachbarbaum kommt mit Schritt 2: ein Baum, dessen Stamm beim Nachbarn
// steht und dessen Krone hereinragt – heller und gestrichelt gezeichnet.
const NEUE_TYPEN = { nachbarbaum: { name: "Nachbarbaum", rang: 5 } };
const typName = (typ) =>
  istBekannterTyp(typ) ? typNameVon(typ) : NEUE_TYPEN[typ] ? NEUE_TYPEN[typ].name : typNameVon(typ);
const rangVonObjekt = (o) =>
  istBekannterTyp(o.typ) ? rangVon(o) : NEUE_TYPEN[o.typ] ? NEUE_TYPEN[o.typ].rang : rangVon(o);

// =========================================================================
// 1. Einstellungen: Farben, Schriften, Maße
// =========================================================================

// Farben des Blatts. Das sind Farben für Daten (je Typ eine), nicht die
// Akzentfarbe der App – angelehnt an die Farben der Objekte auf der Karte
// und an den Prototyp „Gartenplan“.
const FARBE = {
  papier: "#f5efe0",
  papierSauber: "#fbfaf7",
  graphit: "#3e3b37",
  graphitHell: "#7a756d",
  tinte: "#3a3734",
  textSauber: "#1f2937",
  leiseSkizze: "#625c53",
  leiseSauber: "#6b7280",
  dachLinie: "#5a3c36",
  wand: "#d6cfc2",
};

// Je Typ: welches Symbol und welche Farben. „hell“ ist der Grundton,
// „dunkel“ der Schatten bzw. die zweite Schraffur.
const PLAN_TYPEN = {
  haus: { symbol: "gebaeude", hell: "#a9adb3", dunkel: "#6b7280", winkel: 45 },
  garage: { symbol: "gebaeude", hell: "#8d98a8", dunkel: "#56637a", winkel: -45, kreuz: true },
  carport: { symbol: "dach", hell: "#b4bac2", dunkel: "#6f7884" },
  ueberdachung: { symbol: "dach", hell: "#cbc5bb", dunkel: "#857d70" },
  gartenhaus: { symbol: "gartenhaus", hell: "#c2b7b1", dunkel: "#7d6560", mittel: "#a28f8b" },
  gewaechshaus: { symbol: "gewaechshaus", hell: "#a9d6cf", dunkel: "#4f8f86" },
  stellplatz: { symbol: "pflaster", hell: "#bfc2c6", dunkel: "#80858d" },
  terrasse: { symbol: "platten", hell: "#dcc69a", dunkel: "#9c917e", grau: "#bdb4a2" },
  weg: { symbol: "splitt", hell: "#c9a46c", dunkel: "#8f6536" },
  pool: { symbol: "wasser", hell: "#a3c7e6", dunkel: "#5f92c6" },
  beet: { symbol: "beet", hell: "#a6cf62", dunkel: "#74aa45", blueten: ["#c7609a", "#9a6fb0", "#e0b83a"] },
  rasen: { symbol: "rasen", hell: "#b5d36b", dunkel: "#86ad45" },
  baum: { symbol: "baum", hell: "#a6cf62", dunkel: "#3d7431" },
  nachbarbaum: { symbol: "baum", hell: "#d5e6b3", dunkel: "#a3bf80", nachbar: true },
  hecke: { symbol: "hecke", hell: "#5c9a3f", dunkel: "#2c5a26" },
  zaun: { symbol: "zaun", hell: "#6f4a2c", dunkel: "#4d331f" },
};
// Was nicht in der Liste steht (ein unbekannter Typ aus einer fremden Datei):
// ein schlichtes graues Symbol, passend zu seiner Art.
const UNBEKANNT = {
  flaeche: { symbol: "schlicht", hell: "#c9c6bf", dunkel: "#8a857c" },
  kreis: { symbol: "baum", hell: "#c9d7b5", dunkel: "#8aa07a" },
  linie: { symbol: "zaun", hell: "#8a857c", dunkel: "#5e5a53" },
};
const planTyp = (typ, art) => PLAN_TYPEN[typ] || UNBEKANNT[art] || UNBEKANNT.flaeche;
// Der noch offene Rest und die Häuser der Nachbarn (keine Objekte)
const OFFEN = { hell: "#9a958c", sauberFuellung: "#eceef0", sauberStrich: "#aeb4bb" };
const UMGEBUNG = { hell: "#d9d4ca", dunkel: "#a59f94" };

// Reihenfolge der Legende: erst Gebäude, dann Beläge, Wasser, Grün, Bäume,
// Linien – zuletzt, was kein Objekt ist.
const LEGENDE_FOLGE = [
  "haus", "garage", "carport", "ueberdachung", "gartenhaus", "gewaechshaus",
  "stellplatz", "terrasse", "weg", "pool", "beet", "rasen",
  "baum", "nachbarbaum", "hecke", "zaun",
];

// Schriften: Größen in Bildpunkten des Blatts. Das Blatt wird so breit
// gezeichnet, wie es auf dem Bildschirm steht (siehe „breite“) – ein
// Bildpunkt des Blatts ist dann ein Bildpunkt der Seite.
const SCHRIFTEN = {
  skizze: {
    familie: '"Caveat Variable", Caveat, "Bradley Hand", "Segoe Print", cursive',
    masse: "caveat",
    farbe: FARBE.tinte,
    leise: FARBE.leiseSkizze,
    etikett: [19, 500],
    klein: [15.5, 500],
    titel: [34, 700],
    untertitel: [18, 500],
    legende: [18, 500],
    ueberschrift: [21, 700],
    zahl: [16, 500],
    // Caveat ist eine Handschrift mit kleinen Buchstaben: Zeilen etwas enger
    zeile: 1.05,
  },
  sauber: {
    familie: '"Geist Variable", Geist, system-ui, -apple-system, "Segoe UI", sans-serif',
    masse: "geist",
    farbe: FARBE.textSauber,
    leise: FARBE.leiseSauber,
    etikett: [12.5, 500],
    klein: [11, 400],
    titel: [21, 600],
    untertitel: [12.5, 400],
    legende: [12, 400],
    ueberschrift: [12.5, 600],
    zahl: [11, 500],
    zeile: 1.25,
  },
};

// Anordnung des Blatts (Bildpunkte des Blatts)
const LAGE = {
  rand: 18, // Abstand zum Blattrand
  planRand: 30, // Platz zwischen Planrahmen und Grundstück (für Maße, Etiketten)
  nebeneinanderAb: 760, // ab dieser Breite steht die Legende rechts neben dem Plan
  spalte: [230, 300], // Breite der Spalte rechts (kleinste, größte)
  hochMax: 1.45, // untereinander: Plan höchstens so viel höher als breit
  querMax: 1.1, // nebeneinander ohne vorgegebene Höhe
  umfeldMeter: 25, // Objekte bis so weit außerhalb des Grundstücks zählen für den Ausschnitt
  maxPunkte: 1500, // höchstens so viele Tupfen je Beet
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

// Zahlen auf Deutsch – genau wie die Etiketten im Editor (editor.js)
// (Die Formate werden einmal angelegt – bei Hunderten Etiketten spart das Zeit.)
const meterFormat = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 1 });
const qmFormat = new Intl.NumberFormat("de-DE");
export const fMeter = (w) => meterFormat.format(w) + " m";
export const fQm = (w) => qmFormat.format(Math.round(w)) + " m²";
const datumsFormat = new Intl.DateTimeFormat("de-DE", {
  timeZone: "Europe/Berlin", day: "2-digit", month: "2-digit", year: "numeric",
});
const datumVon = (zeitstempel) => datumsFormat.format(new Date(zeitstempel));
const datumAusText = (t) => (/^\d{4}-\d{2}-\d{2}$/.test(t || "") ? t.slice(8, 10) + "." + t.slice(5, 7) + "." + t.slice(0, 4) : null);

// Ganze Zeichen, so wie man sie sieht (ein Emoji aus mehreren Teilen ist
// EIN Zeichen) – dieselbe Regel wie im Editor.
const zeichenZerleger =
  typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter("de", { granularity: "grapheme" }) : null;
const einfacherText = /^[\u0020-\u02ff\u2010-\u20cf]*$/;
const ganzeZeichen = (text) =>
  zeichenZerleger && !einfacherText.test(text) ? Array.from(zeichenZerleger.segment(text), (t) => t.segment) : Array.from(text);

// Ein Name auf einem Etikett: höchstens 20 Zeichen, sonst gekürzt („…“) –
// dieselbe Grenze wie im Editor (ETIKETT_NAME_MAX).
const ETIKETT_NAME_MAX = 20;
export function kurzName(name) {
  const zeichen = ganzeZeichen(name);
  if (zeichen.length <= ETIKETT_NAME_MAX) return name;
  return zeichen.slice(0, ETIKETT_NAME_MAX - 1).join("").trimEnd() + "…";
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

// -------------------------------------------------------------------------
// Textbreite ohne Browser: aus der Tabelle in schriftmasse.js (gemessen mit
// den Schriftdateien der App). Zeichen, die dort fehlen (Emojis, ⌀ …),
// werden geschätzt. Ein kleiner Zuschlag deckt Rundungen ab.
// -------------------------------------------------------------------------
const BREITEN_TABELLE = {};
for (const [schnitt, { zeichen, breiten }] of Object.entries(BREITEN)) {
  const karte = new Map();
  Array.from(zeichen).forEach((z, i) => karte.set(z, breiten[i]));
  BREITEN_TABELLE[schnitt] = karte;
}
function schnittFuer(masse, gewicht) {
  const gewichte = masse === "caveat" ? [400, 500, 700] : [400, 500, 600];
  const nah = gewichte.reduce((best, g) => (Math.abs(g - gewicht) < Math.abs(best - gewicht) ? g : best));
  return BREITEN_TABELLE[masse + nah];
}
export function textBreite(text, masse, groesse, gewicht) {
  const tabelle = schnittFuer(masse, gewicht);
  const ersatz = tabelle.get("o") || 500;
  let summe = 0;
  for (const z of ganzeZeichen(String(text))) {
    const w = tabelle.get(z);
    if (w !== undefined) summe += w;
    else if (/\p{Extended_Pictographic}/u.test(z)) summe += 1200; // Emoji: etwa so breit wie hoch
    else summe += z.length > 1 ? 1000 : ersatz * 1.15;
  }
  return (summe / 1000) * groesse * 1.03;
}

// =========================================================================
// 3. Geometrie in Bildpunkten des Blatts (x nach rechts, y nach unten)
// -------------------------------------------------------------------------
// Ein „Ring“ ist hier eine Punktfolge OHNE wiederholten Schlusspunkt; eine
// „Form“ eine Liste von Ringen, die nach der Gerade-Ungerade-Regel gefüllt
// wird (Löcher sind einfach weitere Ringe).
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
const vereinige = (a, b) =>
  !a ? b : !b ? a : { x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1), x2: Math.max(a.x2, b.x2), y2: Math.max(a.y2, b.y2) };
const ueberlappt = (a, b, luft = 0) =>
  a.x1 - luft < b.x2 && b.x1 - luft < a.x2 && a.y1 - luft < b.y2 && b.y1 - luft < a.y2;
const kastenGueltig = (k) => k && Number.isFinite(k.x1) && Number.isFinite(k.y2) && k.x2 >= k.x1 && k.y2 >= k.y1;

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
// Abstand zum nächsten Rand der Form
function randAbstand(p, ringe) {
  let d = Infinity;
  for (const r of ringe) for (let i = 0, j = r.length - 1; i < r.length; j = i++) d = Math.min(d, abstandStrecke(p, r[j], r[i]));
  return d;
}
function abstandLinie(p, pkte) {
  let d = Infinity;
  for (let i = 0; i < pkte.length - 1; i++) d = Math.min(d, abstandStrecke(p, pkte[i], pkte[i + 1]));
  return d;
}
// Schneiden sich die Strecken a–b und c–d? (echte Kreuzung)
function kreuzen(a, b, c, d) {
  const r = (p, q, s) => (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]);
  const d1 = r(c, d, a), d2 = r(c, d, b), d3 = r(a, b, c), d4 = r(a, b, d);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}
// Schneidet die Strecke p–q den Kasten? (Verfahren nach Liang und Barsky)
function streckeTrifftKasten(p, q, k) {
  let t0 = 0, t1 = 1;
  const dx = q[0] - p[0], dy = q[1] - p[1];
  for (const [pp, qq] of [[-dx, p[0] - k.x1], [dx, k.x2 - p[0]], [-dy, p[1] - k.y1], [dy, k.y2 - p[1]]]) {
    if (pp === 0) {
      if (qq < 0) return false;
      continue;
    }
    const t = qq / pp;
    if (pp < 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
    if (t0 > t1) return false;
  }
  return true;
}
// Fläche eines Rings mit Vorzeichen (im Bild: positiv = im Uhrzeigersinn)
function ringFlaecheMitVorzeichen(ring) {
  let s = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) s += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
  return s / 2;
}
const mitteVon = (ring) => [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length];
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
// Kreuzen sich Kanten des Rings? (von Hand „über Kreuz“ gezeichnet)
function kreuztSich(ring) {
  const n = ring.length;
  if (n < 4) return false;
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue; // Nachbarn über den Schluss
      if (kreuzen(ring[i], ring[(i + 1) % n], ring[j], ring[(j + 1) % n])) return true;
    }
  }
  return false;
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
function innenPunkte(ringe, anzahl = 4, frei = null) {
  const k = kastenVon(ringe.flat());
  const bw = k.x2 - k.x1, bh = k.y2 - k.y1;
  if (!(bw > 0 && bh > 0)) return [];
  const schritt = Math.max(Math.min(Math.max(bw, bh) / 16, Math.min(bw, bh) / 3), 0.5);
  const kandidaten = [];
  for (let y = k.y1 + schritt / 2; y < k.y2; y += schritt) {
    for (let x = k.x1 + schritt / 2; x < k.x2; x += schritt) {
      if (kandidaten.length > 900) break;
      const p = [x, y];
      if (!imForm(p, ringe)) continue;
      const d = Math.min(randAbstand(p, ringe), frei ? frei(p) : Infinity);
      if (d > 0) kandidaten.push({ p, d });
    }
  }
  kandidaten.sort((a, b) => b.d - a.d);
  const gewaehlt = [];
  for (const c of kandidaten) {
    if (gewaehlt.every((g) => Math.hypot(g.p[0] - c.p[0], g.p[1] - c.p[1]) > schritt * 2.5)) gewaehlt.push(c);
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
  for (const r of ringe) {
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      for (let k = 0; k < 4; k++) if (kreuzen(r[j], r[i], ecken[k], ecken[(k + 1) % 4])) return false;
    }
  }
  return true;
}
function gedrehteEcken(cx, cy, w, h, winkel) {
  const a = (winkel * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]);
}

// =========================================================================
// 4. Den Garten vorbereiten: Objekte in Metern auf dem Blatt
// -------------------------------------------------------------------------
// „Blattmeter“: Meter wie in UTM, aber um die Mitte des Grundstücks gedreht
// (falls „drehung“ gesetzt ist) und mit y nach unten – so wie das Blatt.
// Ohne Drehung ist Norden oben (Gitter-Nord der amtlichen Karte; der
// geografische Norden weicht in NRW um höchstens etwa 2,5° davon ab).
// =========================================================================

function bereiteVor(garten, optionen) {
  const drehung = Number.isFinite(optionen.drehung) ? optionen.drehung : 0;
  const w = (drehung * Math.PI) / 180, cw = Math.cos(w), sw = Math.sin(w);

  // Das Grundstück: alle Flurstücke zusammen – in UTM zum Zeichnen, in Grad
  // für den Rest-Rasen und den offenen Rest (so rechnet auch der Editor).
  const ringe25832 = (garten.flurstuecke || [])
    .filter((f) => f && Array.isArray(f.ring25832) && f.ring25832.length >= 4)
    .map((f) => f.ring25832);
  let grundUtm = [], grundLngLat = null;
  try {
    if (ringe25832.length) grundUtm = polygonClipping.union(...ringe25832.map((r) => [r]));
  } catch {
    grundUtm = ringe25832.map((r) => [r]);
  }
  try {
    if (ringe25832.length) grundLngLat = polygonClipping.union(...ringe25832.map((r) => [r.map((p) => nachLngLat(p))]));
  } catch {
    grundLngLat = null;
  }

  // Die Objekte – so, wie der Editor sie beim Öffnen hat: höchstens ein
  // Rest-Rasen, und der auf aktuellem Stand (bilanz.js). Was nicht mehr frei
  // ist, ist der „noch offene“ Rest. Hat der Garten einen Rest-Rasen, füllt
  // der genau diesen Rest – offen ist dann nichts.
  let objekte = mitEinemRestRasen(Array.isArray(garten.objekte) ? garten.objekte : []);
  let offenLngLat = null;
  if (grundLngLat) {
    objekte = mitAktuellemRestRasen(objekte, grundLngLat);
    offenLngLat = objekte.some(istRestRasen) ? [] : freieFlaeche(grundLngLat, objekte);
  }

  // Bezugspunkt: die Mitte des Grundstücks (oder der Objekte)
  const utmPunkte = grundUtm.flat(2);
  const alleObjektPunkte = () =>
    objekte.flatMap((o) => (o.art === "kreis" ? [o.center] : o.multi ? o.multi.flat(2) : o.coords || [])).map(nachUtm);
  const bezugsKasten = kastenVon(utmPunkte.length ? utmPunkte : alleObjektPunkte());
  const bezug = kastenGueltig(bezugsKasten)
    ? [(bezugsKasten.x1 + bezugsKasten.x2) / 2, (bezugsKasten.y1 + bezugsKasten.y2) / 2]
    : [0, 0];
  const zuBm = ([e, n]) => {
    const x = e - bezug[0], y = n - bezug[1];
    return [x * cw + y * sw, x * sw - y * cw];
  };
  const formZuBm = (form, ausUtm) => form.map((vieleck) => vieleck.map((ring) => offenerRing(ring).map((p) => zuBm(ausUtm ? p : nachUtm(p)))));

  const grund = formZuBm(grundUtm, true);
  const flurstuecke = ringe25832.map((r) => offenerRing(r).map(zuBm));

  // Je Objekt ein Eintrag: Geometrie in Blattmetern, Maße wie im Editor.
  const eintraege = [];
  let fehlerhaft = 0;
  objekte.forEach((o, nr) => {
    try {
      const e = { id: String(o.id || "objekt-" + nr), typ: o.typ, art: o.art, objekt: o, nr, rang: rangVonObjekt(o) };
      if (o.art === "kreis") {
        e.mitte = zuBm(nachUtm(o.center));
        e.radius = o.radius;
        e.flaecheQm = Math.PI * o.radius * o.radius;
      } else if (o.art === "linie") {
        e.pkte = o.coords.map((p) => zuBm(nachUtm(p)));
        e.laenge = linienLaenge(o.coords);
        e.flaecheQm = 0;
      } else if (o.art === "flaeche") {
        // Von Hand „über Kreuz“ gezeichnet? Dann zählt jede Schleife für sich
        // (teilstuecke, wie Etikett und Bilanz im Editor).
        const form = o.multi ? o.multi : kreuztSich(offenerRing(o.coords)) ? teilstuecke(o.coords) : [[o.coords]];
        e.form = formZuBm(form, false);
        e.flaecheQm = objektFlaeche(o);
      } else return;
      if (![e.mitte, ...(e.pkte || []), ...(e.form ? e.form.flat(2) : [])].every((p) => !p || (Number.isFinite(p[0]) && Number.isFinite(p[1])))) {
        fehlerhaft++;
        return;
      }
      eintraege.push(e);
    } catch {
      fehlerhaft++;
    }
  });

  let offen = null, offenQm = 0;
  if (offenLngLat && offenLngLat.length) {
    offen = formZuBm(offenLngLat, false);
    offenQm = offenLngLat.reduce((s, vieleck) => s + polygonFlaeche(vieleck), 0);
  }

  // Häuser der Nachbarn (freiwillig, nur zur Orientierung): Ringe in UTM
  const umgebung = (optionen.umgebung || [])
    .map((u) => (Array.isArray(u) ? u : u && u.ring25832))
    .filter((r) => Array.isArray(r) && r.length >= 4)
    .map((r) => offenerRing(r).map(zuBm));

  // Der Ausschnitt: das Grundstück – dazu, was bis LAGE.umfeldMeter darüber
  // hinaus ragt (etwa die Krone eines Nachbarbaums). Weiter weg liegt sicher
  // ein Fehler in den Daten; es wird abgeschnitten.
  const kastenEintrag = (e) =>
    e.mitte ? { x1: e.mitte[0] - e.radius, y1: e.mitte[1] - e.radius, x2: e.mitte[0] + e.radius, y2: e.mitte[1] + e.radius } : kastenVon(e.pkte || e.form.flat(2));
  let ausschnitt = grund.length ? kastenVon(grund.flat(2)) : null;
  const umfeld = ausschnitt && {
    x1: ausschnitt.x1 - LAGE.umfeldMeter, y1: ausschnitt.y1 - LAGE.umfeldMeter,
    x2: ausschnitt.x2 + LAGE.umfeldMeter, y2: ausschnitt.y2 + LAGE.umfeldMeter,
  };
  for (const e of eintraege) {
    const k = kastenEintrag(e);
    if (!umfeld || (k.x1 >= umfeld.x1 && k.x2 <= umfeld.x2 && k.y1 >= umfeld.y1 && k.y2 <= umfeld.y2)) ausschnitt = vereinige(ausschnitt, k);
  }
  if (!kastenGueltig(ausschnitt)) ausschnitt = { x1: -10, y1: -10, x2: 10, y2: 10 };
  // Nachbarhäuser: etwas Umfeld dazu (höchstens 4 m bzw. ein Achtel der
  // Größe), damit man sie neben dem Grundstück sieht – den Ausschnitt
  // bestimmen sie aber nicht.
  if (umgebung.length) {
    const u = kastenVon(umgebung.flat());
    const mehr = Math.min(4, Math.max(ausschnitt.x2 - ausschnitt.x1, ausschnitt.y2 - ausschnitt.y1) / 8);
    ausschnitt = {
      x1: Math.max(ausschnitt.x1 - mehr, Math.min(ausschnitt.x1, u.x1)), y1: Math.max(ausschnitt.y1 - mehr, Math.min(ausschnitt.y1, u.y1)),
      x2: Math.min(ausschnitt.x2 + mehr, Math.max(ausschnitt.x2, u.x2)), y2: Math.min(ausschnitt.y2 + mehr, Math.max(ausschnitt.y2, u.y2)),
    };
  }
  // Mindestens 6 m × 6 m, damit auch ein winziger Garten ein Blatt füllt
  for (const [a, b] of [["x1", "x2"], ["y1", "y2"]]) {
    const fehlt = 6 - (ausschnitt[b] - ausschnitt[a]);
    if (fehlt > 0) [ausschnitt[a], ausschnitt[b]] = [ausschnitt[a] - fehlt / 2, ausschnitt[b] + fehlt / 2];
  }

  const gerechnet = grund.length ? flaecheVon(garten) : null;
  const amtlich = gerechnet !== null ? abweichendeAmtlicheFlaeche(garten.flurstuecke, gerechnet) : null;
  return { drehung, grund, flurstuecke, eintraege, offen, offenQm, umgebung, ausschnitt, gerechnet, amtlich, fehlerhaft };
}

// =========================================================================
// 5. Der Stift: zeichnet Formen und Linien als SVG-Text
// -------------------------------------------------------------------------
// Alle Symbole zeichnen über diesen Stift. Es gibt ihn zweimal:
//   Skizze  rough.js: wackelige Striche, Schraffur wie Buntstift
//   Sauber  glatte Formen, flächige Farbe
// Die Symbole wissen nicht, welcher Stil gerade gilt (wie im Prototyp).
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

function macheStift(stil) {
  const skizze = stil === "skizze";
  const papier = skizze ? FARBE.papier : FARBE.papierSauber;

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

  return {
    stil, skizze, papier,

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
        if (o.fuellung) s += rauhePfade(zeichne(fuellOptionen(o)), o.deckkraft ?? 0.6);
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
    // mit dem Papier multipliziert, Weiß wird so zu Papier.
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
// 6. Symbole – je Typ eine Funktion
// -------------------------------------------------------------------------
// Jede bekommt den Eintrag e (Geometrie in Bildpunkten: e.ringe, e.mitte und
// e.r, e.pkte und e.halbeBreite) und den Zusammenhang z:
//   z.stift  der Stift (Skizze oder Sauber)
//   z.zz     der eigene Zufall des Objekts
//   z.n()    der nächste Startwert für rough.js
//   z.m      Bildpunkte je Meter
//   z.muster die Kennungen der Muster (Gras, Splitt …)
//   z.defs   hier kommen eigene Muster hin (Fugen einer Terrasse)
// und liefert SVG-Text.
// =========================================================================

function symbolRasen(e, z, t) {
  const { stift: s } = z;
  let svg = s.form(e.ringe, { fuellung: t.hell, deckkraft: 0.45, winkel: -32, abstand: 5, gewicht: 1.2, rau: 1.6, seed: z.n(), sauberDeckkraft: 0.55, einfachFuellung: e.flaecheQm > 400 });
  svg += s.muster(e.ringe, z.muster.rasen);
  svg += s.form(e.ringe, { strich: FARBE.graphit, staerke: 0.8, strichDeckkraft: 0.35, rau: 0.8, seed: z.n(), einfach: e.objekt.rest });
  return svg;
}

function symbolBeet(e, z, t) {
  const { stift: s, zz, m } = z;
  let svg = s.aussparung(e.ringe);
  // Die Pflanzen: ein Rand aus Buckeln etwas innerhalb der Beetkante,
  // darin zwei Schraffuren und Tupfen mit Blütenfarben.
  const amp = klemme(0.06 * m, 1, 2.4), schritt = klemme(0.3 * m, 5, 12);
  const aussenRinge = e.ringe.filter((r) => Math.abs(ringFlaecheMitVorzeichen(r)) > 4);
  const dW = aussenRinge.map((r) => wolkenRingInnen(r, amp, schritt, zz)).join("");
  if (dW) {
    svg += s.form(dW, { fuellung: t.hell, deckkraft: 0.6, winkel: -38, abstand: 3.4, gewicht: 1.3, rau: 1.4, seed: z.n(), sauberDeckkraft: 0.75 });
    svg += s.form(dW, { fuellung: t.dunkel, deckkraft: 0.3, winkel: -62, abstand: 5.5, gewicht: 1.1, rau: 1.4, seed: z.n(), sauberDeckkraft: 0.18, einfachFuellung: true });
  }
  const abstand = Math.max(7, 0.23 * m);
  let dS = "";
  const blueten = [];
  for (const [x, y] of streuePunkte(e.ringe, abstand, zz, 2.5)) {
    const r = Math.max(1.3, Math.min(abstand * 0.3, 0.07 * m));
    const w = zz() * 2 * Math.PI;
    dS += `M${f1(x + Math.cos(w) * r)} ${f1(y + Math.sin(w) * r)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(x - Math.cos(w) * r)} ${f1(y - Math.sin(w) * r)}`;
    if (zz() < 0.45) blueten.push([x + zwischen(zz, -1.5, 1.5), y + zwischen(zz, -1.5, 1.5), t.blueten[Math.floor(zz() * t.blueten.length)]]);
  }
  if (dS) svg += `<path d="${dS}" fill="none" stroke="${t.dunkel}" stroke-width="0.9" stroke-opacity="${s.skizze ? 0.6 : 0.35}"/>`;
  for (const [x, y, farbe] of blueten) svg += s.punkt(x, y, s.skizze ? 1.5 : 1.3, farbe, s.skizze ? 0.8 : 0.65);
  svg += s.form(e.ringe, { strich: FARBE.graphit, staerke: 0.9, strichDeckkraft: 0.55, rau: 0.8, seed: z.n() });
  return svg;
}

// Fugen einer Terrasse: Platten 80 × 40 cm im Läuferverband, ausgerichtet an
// der längsten Kante. Erst ab einer Größe, in der man sie auseinanderhält.
function fugenMuster(e, z, t) {
  const b = 0.8 * z.m, h = 0.4 * z.m;
  if (h < 4.5) return null;
  const ring = e.ringe[0];
  let best = -1, winkel = 0, start = ring[0];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (l > best) [best, winkel, start] = [l, (Math.atan2(c[1] - a[1], c[0] - a[0]) * 180) / Math.PI, a];
  }
  const id = `${z.praefix}-fugen-${z.defs.length}`;
  z.defs.push(
    `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${f2(b)}" height="${f2(2 * h)}" patternTransform="translate(${f1(start[0])} ${f1(start[1])}) rotate(${f1(winkel)})">` +
      `<path d="M0 0H${f2(b)}M0 ${f2(h)}H${f2(b)}M0 0V${f2(h)}M${f2(b / 2)} ${f2(h)}V${f2(2 * h)}" fill="none" stroke="${t.dunkel}" stroke-width="0.7" stroke-opacity="${z.stift.skizze ? 0.45 : 0.35}"/></pattern>`,
  );
  return id;
}
function symbolPlatten(e, z, t) {
  const { stift: s } = z;
  let svg = s.aussparung(e.ringe);
  svg += s.form(e.ringe, { fuellung: t.hell, deckkraft: 0.5, winkel: -50, abstand: 3.6, gewicht: 1.2, rau: 1.3, seed: z.n(), sauberDeckkraft: 0.8 });
  svg += s.form(e.ringe, { fuellung: t.grau, deckkraft: 0.26, winkel: 36, abstand: 6.5, gewicht: 1, rau: 1.3, seed: z.n(), sauberDeckkraft: 0 });
  const fugen = fugenMuster(e, z, t);
  if (fugen) svg += s.muster(e.ringe, fugen);
  svg += s.form(e.ringe, { strich: FARBE.graphit, staerke: 1, strichDeckkraft: 0.65, rau: 0.8, seed: z.n() });
  return svg;
}

function symbolSplitt(e, z, t) {
  const { stift: s } = z;
  let svg = s.aussparung(e.ringe);
  svg += s.form(e.ringe, { fuellung: t.hell, deckkraft: 0.6, winkel: 82, abstand: 2.8, gewicht: 1.3, rau: 1.2, seed: z.n(), sauberDeckkraft: 0.7 });
  svg += s.muster(e.ringe, z.muster.splitt);
  svg += s.form(e.ringe, { strich: FARBE.graphit, staerke: 0.9, strichDeckkraft: 0.6, rau: 0.8, seed: z.n() });
  return svg;
}

function symbolPflaster(e, z, t) {
  const { stift: s } = z;
  let svg = s.aussparung(e.ringe);
  svg += s.form(e.ringe, { fuellung: t.hell, deckkraft: 0.55, winkel: 60, abstand: 3.4, gewicht: 1.2, rau: 1.1, seed: z.n(), sauberDeckkraft: 0.75 });
  svg += s.muster(e.ringe, z.muster.pflaster);
  svg += s.form(e.ringe, { strich: FARBE.graphit, staerke: 1, strichDeckkraft: 0.65, rau: 0.8, seed: z.n() });
  return svg;
}

function symbolWasser(e, z, t) {
  const { stift: s, m } = z;
  let svg = s.aussparung(e.ringe);
  // Einfassung: ein heller Rand innen (bei einfachen, konvexen Becken)
  const rand = Math.max(2, 0.15 * m);
  const innen = e.ringe.length === 1 && istKonvex(e.ringe[0]) ? einruecken(e.ringe[0], rand) : null;
  const wasser = innen ? [innen] : e.ringe;
  if (innen) svg += s.form(e.ringe, { fuellung: FARBE.wand, deckkraft: 0.6, winkel: 20, abstand: 2.4, gewicht: 1, rau: 0.8, seed: z.n(), sauberDeckkraft: 0.8 });
  svg += s.aussparung(wasser);
  svg += s.form(wasser, { fuellung: t.hell, deckkraft: 0.75, winkel: -62, abstand: 2.5, gewicht: 1.2, rau: 1.1, seed: z.n(), sauberDeckkraft: 0.85 });
  svg += s.form(wasser, { fuellung: t.dunkel, deckkraft: 0.3, winkel: 28, abstand: 6, gewicht: 1, rau: 1, seed: z.n(), sauberDeckkraft: 0.12 });
  // Zwei kleine Wellenkreise (wie im Prototyp)
  const [p] = innenPunkte(wasser, 1);
  if (p && randAbstand(p, wasser) > 9) {
    for (const r of [2.2, 5, 8]) svg += s.form(kreisPfad(p[0], p[1], r), { strich: FARBE.graphit, staerke: 0.75, strichDeckkraft: 0.45, rau: 0.6, einfach: true, seed: z.n() });
  }
  svg += s.form(e.ringe, { strich: FARBE.graphit, staerke: 1.3, strichDeckkraft: 0.85, rau: 0.8, seed: z.n() });
  if (innen) svg += s.form([innen], { strich: FARBE.graphit, staerke: 0.75, strichDeckkraft: 0.55, rau: 0.6, seed: z.n() });
  return svg;
}

function symbolGebaeude(e, z, t) {
  const { stift: s } = z;
  let svg = s.aussparung(e.ringe);
  svg += s.form(e.ringe, { fuellung: t.hell, deckkraft: 0.62, winkel: t.winkel, abstand: 3.2, gewicht: 1.2, rau: 1, seed: z.n(), sauberDeckkraft: 0.85 });
  svg += s.form(e.ringe, { fuellung: t.dunkel, deckkraft: t.kreuz ? 0.4 : 0.22, winkel: -t.winkel, abstand: t.kreuz ? 4.5 : 7, gewicht: 1, rau: 1, seed: z.n(), sauberDeckkraft: t.kreuz ? 0.25 : 0 });
  svg += s.form(e.ringe, { strich: FARBE.graphit, staerke: 1.9, strichDeckkraft: 0.9, rau: 0.7, seed: z.n() });
  return svg;
}

// Carport und Überdachung: nur ein Dach auf Pfosten – heller, gestrichelt
// umrandet, bei vier Ecken mit einem Kreuz.
function symbolDach(e, z, t) {
  const { stift: s } = z;
  let svg = s.aussparung(e.ringe);
  svg += s.form(e.ringe, { fuellung: t.hell, deckkraft: 0.45, winkel: 30, abstand: 5, gewicht: 1, rau: 1, seed: z.n(), sauberDeckkraft: 0.55 });
  const ring = e.ringe[0];
  if (e.ringe.length === 1 && ring.length === 4) {
    svg += s.linie([ring[0], ring[2]], { strich: t.dunkel, staerke: 0.8, strichDeckkraft: 0.6, rau: 0.6, einfach: true, seed: z.n() });
    svg += s.linie([ring[1], ring[3]], { strich: t.dunkel, staerke: 0.8, strichDeckkraft: 0.6, rau: 0.6, einfach: true, seed: z.n() });
    for (const p of ring) svg += s.punkt(p[0], p[1], 1.6, FARBE.graphit, 0.85);
  }
  svg += s.form(e.ringe, { strich: FARBE.graphit, staerke: 1.4, strichDeckkraft: 0.9, rau: 0.7, einfach: true, strichart: "6 4", seed: z.n() });
  return svg;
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
function symbolGartenhaus(e, z, t) {
  const { stift: s } = z;
  let svg = s.aussparung(e.ringe);
  const ring = e.ringe.length === 1 ? e.ringe[0] : null;
  const dach = ring && istFastRechteck(ring) ? walmdach(ring, t) : null;
  if (dach) {
    for (const f of dach.flaechen) svg += s.form([f.ring], { fuellung: f.farbe, deckkraft: f.deckkraft, winkel: f.winkel, abstand: 2.5, gewicht: 1.2, rau: 0.9, seed: z.n(), sauberDeckkraft: f.deckkraft + 0.15 });
    for (const g of dach.grate) svg += s.linie(g, { strich: FARBE.dachLinie, staerke: 1.1, strichDeckkraft: 0.85, rau: 0.5, seed: z.n() });
  } else {
    svg += s.form(e.ringe, { fuellung: t.mittel, deckkraft: 0.6, winkel: -40, abstand: 2.6, gewicht: 1.2, rau: 0.9, seed: z.n(), sauberDeckkraft: 0.75 });
  }
  svg += s.form(e.ringe, { strich: FARBE.dachLinie, staerke: 1.5, strichDeckkraft: 0.9, rau: 0.7, seed: z.n() });
  return svg;
}

// Gewächshaus: Glas (hell) mit Scheiben quer zur langen Seite und First
function symbolGewaechshaus(e, z, t) {
  const { stift: s, m } = z;
  let svg = s.aussparung(e.ringe);
  svg += s.form(e.ringe, { fuellung: t.hell, deckkraft: 0.55, winkel: 20, abstand: 4, gewicht: 1, rau: 0.9, seed: z.n(), sauberDeckkraft: 0.7 });
  const ring = e.ringe.length === 1 ? e.ringe[0] : null;
  if (ring && istFastRechteck(ring)) {
    let [p0, p1, p2, p3] = ring;
    if (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) < Math.hypot(p2[0] - p1[0], p2[1] - p1[1])) [p0, p1, p2, p3] = [p1, p2, p3, p0];
    const lang = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), zahl = Math.max(1, Math.round(lang / Math.max(6, 0.8 * m)));
    let d = "";
    for (let i = 1; i < zahl; i++) {
      const q = i / zahl, a = [p0[0] + (p1[0] - p0[0]) * q, p0[1] + (p1[1] - p0[1]) * q], b = [p3[0] + (p2[0] - p3[0]) * q, p3[1] + (p2[1] - p3[1]) * q];
      d += `M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}`;
    }
    if (d) svg += `<path d="${d}" fill="none" stroke="${t.dunkel}" stroke-width="0.7" stroke-opacity="0.6"/>`;
    const m1 = [(p0[0] + p3[0]) / 2, (p0[1] + p3[1]) / 2], m2 = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
    svg += s.linie([m1, m2], { strich: t.dunkel, staerke: 1, strichDeckkraft: 0.8, rau: 0.5, seed: z.n() });
  }
  svg += s.form(e.ringe, { strich: t.dunkel, staerke: 1.4, strichDeckkraft: 0.9, rau: 0.7, seed: z.n() });
  return svg;
}

function symbolSchlicht(e, z, t) {
  const { stift: s } = z;
  let svg = s.aussparung(e.ringe);
  svg += s.form(e.ringe, { fuellung: t.hell, deckkraft: 0.5, winkel: 45, abstand: 4, gewicht: 1, rau: 1, seed: z.n(), sauberDeckkraft: 0.6 });
  svg += s.form(e.ringe, { strich: FARBE.graphit, staerke: 1, strichDeckkraft: 0.7, rau: 0.8, seed: z.n() });
  return svg;
}

// Baumkrone: Grundton, Glanzlicht oben rechts (bleibt im Skizzenstil
// Papier), Schatten-Sichel unten links, Umriss, Stamm. Der Nachbarbaum ist
// heller und gestrichelt umrandet – seine Krone ragt nur herein.
function symbolBaum(e, z, t) {
  const { stift: s, zz } = z, [cx, cy] = e.mitte, r = e.r;
  const buckel = klemme(Math.round(8 + r / 3.5), 9, 24), tiefe = r < 14 ? 0.07 : 0.04;
  const d = wolkenKreis(cx, cy, r, zz, buckel, tiefe);
  // Kleine Kronen: Schraffur und Umriss mit einem Strich statt zweien – der
  // doppelte Buntstiftstrich fällt dort nicht auf, spart aber die Hälfte.
  const klein = r < 30;
  let svg = "";
  if (s.skizze) {
    const licht = kreisPfad(cx + 0.34 * r, cy - 0.34 * r, r * 0.34);
    svg += s.form(d + licht, { fuellung: t.hell, deckkraft: t.nachbar ? 0.55 : 0.62, winkel: -48, abstand: 3, gewicht: 1.3, rau: 1.2, seed: z.n(), einfachFuellung: klein });
  } else {
    svg += `<path d="${d}" fill="${t.hell}" fill-opacity="${t.nachbar ? 0.6 : 0.82}"/>`;
    svg += `<circle cx="${f1(cx + 0.3 * r)}" cy="${f1(cy - 0.3 * r)}" r="${f1(r * 0.55)}" fill="url(#${z.muster.glanz})"/>`;
  }
  if (r > 5) svg += s.form([sichel(cx, cy, r * 0.97)], { fuellung: t.dunkel, deckkraft: t.nachbar ? 0.35 : 0.55, winkel: -60, abstand: 2.4, gewicht: 1.2, rau: 1.1, seed: z.n(), sauberDeckkraft: t.nachbar ? 0.25 : 0.5, einfachFuellung: klein });
  svg += s.form(d, { strich: t.nachbar ? FARBE.graphitHell : FARBE.graphit, staerke: t.nachbar ? 0.9 : 1, strichDeckkraft: t.nachbar ? 0.75 : 0.82, rau: 0.9, seed: z.n(), einfach: t.nachbar || r < 15, strichart: t.nachbar ? "5 3.5" : undefined });
  svg += s.punkt(cx, cy, klemme(r * 0.08, 1.2, 2.6), t.nachbar ? FARBE.graphitHell : FARBE.graphit, 0.9);
  return svg;
}

function symbolHecke(e, z, t) {
  const { stift: s, zz } = z;
  if (e.pkte.length < 2) return "";
  const breite = e.halbeBreite * 2, hoch = (e.objekt.hoehe || 1.5) >= 1;
  const d = heckenUmriss(e.pkte, breite, zz, Math.min(hoch ? 2.3 : 1.7, breite / 4), Math.max(5, breite * 0.55));
  const lang = laengeVon(e.pkte) > 300;
  let svg = s.form(d, { fuellung: t.hell, deckkraft: 0.66, winkel: -35, abstand: 2.4, gewicht: 1.3, rau: 1.3, seed: z.n(), sauberDeckkraft: 0.85, einfachFuellung: lang });
  svg += s.form(d, { fuellung: t.dunkel, deckkraft: hoch ? 0.42 : 0.3, winkel: -72, abstand: 3.4, gewicht: 1.2, rau: 1.3, seed: z.n(), sauberDeckkraft: 0.3, einfachFuellung: true });
  svg += s.form(d, { strich: FARBE.graphit, staerke: 1.05, strichDeckkraft: 0.85, rau: 0.9, seed: z.n() });
  return svg;
}

// Zaun: eine dünne Linie mit Pfosten (etwa alle 2,5 m, wo Platz ist)
function symbolZaun(e, z, t) {
  const { stift: s, m } = z;
  let svg = s.linie(e.pkte, { strich: t.hell, staerke: 1.4, strichDeckkraft: 0.9, rau: 0.6, biegung: 0.5, seed: z.n() });
  const abstand = 2.5 * m;
  if (abstand >= 9) {
    const laenge = laengeVon(e.pkte), zahl = Math.floor(laenge / abstand);
    for (let i = 0; i <= zahl; i++) {
      const { p } = punktAufLinie(e.pkte, zahl ? i / zahl : 0);
      svg += s.punkt(p[0], p[1], 1.7, t.dunkel, 0.9);
    }
  }
  return svg;
}

const SYMBOL_FUNKTIONEN = {
  rasen: symbolRasen, beet: symbolBeet, platten: symbolPlatten, splitt: symbolSplitt,
  pflaster: symbolPflaster, wasser: symbolWasser, gebaeude: symbolGebaeude, dach: symbolDach,
  gartenhaus: symbolGartenhaus, gewaechshaus: symbolGewaechshaus, schlicht: symbolSchlicht,
  baum: symbolBaum, hecke: symbolHecke, zaun: symbolZaun,
};

// Der noch offene Rest: leichte graue Schraffur (im sauberen Stil ein
// helles Grau mit feinen Linien) – so sieht man, was noch fehlt.
function symbolOffen(ringe, z, abstand = 7) {
  const { stift: s } = z;
  if (s.skizze) return s.form(ringe, { fuellung: OFFEN.hell, deckkraft: 0.5, winkel: 45, abstand, gewicht: 0.9, rau: 1.2, seed: 4242, einfachFuellung: true });
  return `<path d="${pfadAus(ringe)}" fill="${OFFEN.sauberFuellung}" fill-rule="evenodd"/>` + s.muster(ringe, z.muster.offen);
}

function symbolUmgebung(ringe, z) {
  const { stift: s } = z;
  return s.form(ringe, { fuellung: UMGEBUNG.hell, deckkraft: 0.5, winkel: 45, abstand: 4.5, gewicht: 0.9, rau: 0.9, seed: 777, sauberDeckkraft: 0.55, einfachFuellung: true }) +
    s.form(ringe, { strich: UMGEBUNG.dunkel, staerke: 0.9, strichDeckkraft: 0.7, rau: 0.6, einfach: true, seed: 778 });
}

// Die gemeinsamen Muster (je Blatt einmal): kurze Grasstriche, Splitt,
// Pflastersteine, die Linien des offenen Rests und der Glanz der Kronen.
// Jedes Stück, das über den Rand einer Kachel ragt, steht auch auf der
// Gegenseite – so sieht man keine Nähte.
function gemeinsameMuster(praefix, skizze) {
  const ids = { rasen: praefix + "-gras", splitt: praefix + "-splitt", pflaster: praefix + "-pflaster", offen: praefix + "-offen", glanz: praefix + "-glanz" };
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
  const p = PLAN_TYPEN.stellplatz.dunkel;
  return {
    ids,
    defs:
      kachel(ids.rasen, 46, gras) +
      kachel(ids.splitt, 22, splitt) +
      `<pattern id="${ids.pflaster}" patternUnits="userSpaceOnUse" width="10" height="8"><path d="M0 0H10M0 4H10M0 0V4M5 0V4M2.5 4V8M7.5 4V8" fill="none" stroke="${p}" stroke-width="0.6" stroke-opacity="0.55"/></pattern>` +
      `<pattern id="${ids.offen}" patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(45)"><path d="M0 0V7" stroke="${OFFEN.sauberStrich}" stroke-width="1"/></pattern>` +
      `<radialGradient id="${ids.glanz}"><stop offset="0" stop-color="#fff" stop-opacity="0.6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`,
  };
}

// Papier-Körnung und Buntstift-Filter (nur im Skizzenstil, wie im Prototyp).
// Sie wirken auf dem ganzen Blatt.
function filterDefs(praefix, breite, hoehe) {
  const bereich = `x="0" y="0" width="${breite}" height="${hoehe}" filterUnits="userSpaceOnUse"`;
  return (
    `<filter id="${praefix}-papier" ${bereich}>` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="3" seed="11" result="fein"/>` +
    `<feColorMatrix in="fein" type="matrix" result="flecken" values="0 0 0 0 0.42  0 0 0 0 0.36  0 0 0 0 0.26  1.6 0 0 0 -0.78"/>` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.006" numOctaves="2" seed="3" result="grob"/>` +
    `<feColorMatrix in="grob" type="matrix" result="wolken" values="0 0 0 0 0.55  0 0 0 0 0.45  0 0 0 0 0.3  0.5 0 0 0 -0.2"/>` +
    `<feMerge><feMergeNode in="wolken"/><feMergeNode in="flecken"/></feMerge></filter>` +
    `<filter id="${praefix}-stift" ${bereich} color-interpolation-filters="sRGB">` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="korn"/>` +
    `<feColorMatrix in="korn" type="matrix" result="maske" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3.4 0 0 0 -0.85"/>` +
    `<feComposite in="SourceGraphic" in2="maske" operator="in" result="gekoernt"/>` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="9" result="welle"/>` +
    `<feDisplacementMap in="gekoernt" in2="welle" scale="2.2" xChannelSelector="R" yChannelSelector="G"/></filter>`
  );
}

// =========================================================================
// 7. Etiketten
// =========================================================================

// Der Text auf dem Etikett eines Objekts – wie im Editor (etikettText dort):
// bei Bäumen der Durchmesser, bei Linien die Länge, bei Flächen die Fläche.
// Auf dem Blatt steht bei Flächen und Linien IMMER, was es ist (der Name,
// sonst der Typ): „Terrasse · 24 m²“ – das Blatt hat kein Luftbild daneben.
// Ein Baum ohne Namen trägt nur „⌀ 6 m“; der Nachbarbaum sagt, dass er einer
// ist (so wie mit Schritt 2 abgestimmt). In der Handschrift steht „Ø“ statt
// „⌀“: Caveat hat nur dieses Zeichen.
export function etikettText(o, stil = "sauber") {
  const zeichen = stil === "skizze" ? "Ø " : "⌀ ";
  if (o.art === "kreis") {
    const wert = zeichen + fMeter(o.radius * 2);
    if (o.typ === "nachbarbaum") return `${o.name ? kurzName(o.name) : typName(o.typ)} · ${wert}`;
    return o.name ? `${kurzName(o.name)} · ${wert}` : wert;
  }
  const wer = o.name ? kurzName(o.name) : typName(o.typ);
  if (o.art === "linie") return `${wer} · ${fMeter(linienLaenge(o.coords))}`;
  return `${wer} · ${fQm(objektFlaeche(o))}`;
}

// Etiketten setzen, ohne dass sie sich überdecken. Der Reihe nach (die
// wichtigen zuerst) bekommt jedes den ersten freien Platz aus seiner Liste:
//   1. in der Fläche oder Krone (bei länglichen Flächen auch längs gedreht)
//   2. dicht daneben (oben, unten, links, rechts) – bei Linien neben der Linie
//   3. weiter weg mit einer dünnen Führungslinie (nur wichtige Objekte)
// Passt nichts, bleibt das Etikett weg – der Steckbrief nennt die Angaben.
function setzeEtiketten(liste, sch, rahmen, belegt, linien, hindernisse, faktor = 1) {
  const gesetzt = [], weggelassen = [];
  const groessen = [sch.etikett, sch.klein].map(([g, w]) => [Math.round(g * faktor * 10) / 10, w]);
  for (const e of liste) {
    let wahl = null;
    // Reihenfolge: in der Fläche mit großer, dann mit kleiner Schrift –
    // erst danach außerhalb (wieder groß, dann klein)
    const versuche = [];
    for (const innen of [true, false]) {
      for (const [groesse, gewicht] of groessen) {
        const w = textBreite(e.text, sch.masse, groesse, gewicht) + 4, h = groesse * sch.zeile + 1;
        for (const k of kandidatenFuer(e, w, h)) if (!!k.innen === innen) versuche.push({ k, w, h, groesse, gewicht });
      }
    }
    for (const { k, w, h, groesse, gewicht } of versuche) {
      const ecken = gedrehteEcken(k.x, k.y, w, h, k.winkel || 0);
      const box = kastenVon(ecken);
      if (box.x1 < rahmen.x1 || box.x2 > rahmen.x2 || box.y1 < rahmen.y1 || box.y2 > rahmen.y2) continue;
      if (belegt.some((b) => ueberlappt(b, box, 2))) continue;
      if (linien.some(([p, q]) => streckeTrifftKasten(p, q, box))) continue;
      if (k.innen && !passtInnen(e, k, w, h)) continue;
      if (!k.innen && stoesstAn(box, hindernisse, e.id)) continue;
      let fuehrung = null;
      if (k.fuehrung) {
        const von = [klemme(e.anker[0], box.x1, box.x2), klemme(e.anker[1], box.y1, box.y2)];
        fuehrung = [von, e.anker];
        if (belegt.some((b) => streckeTrifftKasten(von, e.anker, b))) continue;
      }
      wahl = { ...k, w, h, groesse, gewicht, box, fuehrung };
      break;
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
    if (o.mittePx) {
      const dx = Math.max(box.x1 - o.mittePx[0], 0, o.mittePx[0] - box.x2), dy = Math.max(box.y1 - o.mittePx[1], 0, o.mittePx[1] - box.y2);
      if (Math.hypot(dx, dy) < o.r) return true;
    } else if (o.pktePx) {
      const gross = { x1: box.x1 - o.halbeBreite, y1: box.y1 - o.halbeBreite, x2: box.x2 + o.halbeBreite, y2: box.y2 + o.halbeBreite };
      for (let i = 0; i < o.pktePx.length - 1; i++) if (streckeTrifftKasten(o.pktePx[i], o.pktePx[i + 1], gross)) return true;
    } else if (kastenTrifftForm(box, o.ringe)) return true;
  }
  return false;
}
function passtInnen(e, k, w, h) {
  // Liegt die Stelle unter einem anderen Objekt (ein Baum auf dem Rasen, ein
  // Beet darin)? Dann ist dort nicht der richtige Platz.
  if (e.frei && [[k.x, k.y], ...gedrehteEcken(k.x, k.y, w, h, k.winkel || 0)].some((p) => e.frei(p) <= 0)) return false;
  if (e.r !== undefined) return (w / 2) ** 2 + (h / 2) ** 2 <= (0.95 * e.r) ** 2;
  return passtInForm(e.ringe, k.x, k.y, w, h, k.winkel || 0);
}
function kandidatenFuer(e, w, h) {
  const liste = [];
  if (e.ringe && e.innen) {
    for (const p of e.innen) {
      liste.push({ x: p[0], y: p[1], innen: true });
      if (e.achse !== null && e.achse !== undefined) liste.push({ x: p[0], y: p[1], winkel: e.achse, innen: true });
    }
  }
  if (e.r !== undefined) liste.push({ x: e.mitte[0], y: e.mitte[1], innen: true });
  if (e.pkte) {
    for (const t of [0.5, 0.35, 0.65, 0.2, 0.8]) {
      const { p, n } = punktAufLinie(e.pkte, t);
      const abst = e.halbeBreite + 3 + (Math.abs(n[0]) * w + Math.abs(n[1]) * h) / 2;
      for (const seite of [1, -1]) liste.push({ x: p[0] + n[0] * abst * seite, y: p[1] + n[1] * abst * seite });
    }
  }
  if (e.daneben) {
    const b = e.kasten, cx = (b.x1 + b.x2) / 2, cy = (b.y1 + b.y2) / 2;
    liste.push({ x: cx, y: b.y2 + 2 + h / 2 }, { x: cx, y: b.y1 - 2 - h / 2 }, { x: b.x2 + 3 + w / 2, y: cy }, { x: b.x1 - 3 - w / 2, y: cy });
  }
  if (e.fuehrung) {
    const b = e.kasten, rx = (b.x2 - b.x1) / 2, ry = (b.y2 - b.y1) / 2;
    for (const weit of [14, 30, 50]) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        liste.push({ x: e.anker[0] + dx * (rx + weit + w / 2), y: e.anker[1] + dy * (ry + weit + h / 2), fuehrung: true });
      }
    }
  }
  return liste;
}

// Seitenlängen des Grundstücks: an jeder Seite außen, längs gedreht (wie
// auf der Karte nach „OK“). Zu kurze Seiten bleiben ohne Zahl.
function seitenLaengen(grundPx, grundM, sch) {
  const ergebnis = [];
  const [groesse, gewicht] = sch.zahl;
  grundPx.forEach((vieleck, vi) => {
    vieleck.forEach((ring, ri) => {
      const umlauf = ringFlaecheMitVorzeichen(ring) > 0 ? 1 : -1;
      ring.forEach((a, i) => {
        const b = ring[(i + 1) % ring.length];
        const am = grundM[vi][ri][i], bm = grundM[vi][ri][(i + 1) % ring.length];
        const meter = Math.hypot(bm[0] - am[0], bm[1] - am[1]);
        const text = fMeter(meter);
        const lpx = Math.hypot(b[0] - a[0], b[1] - a[1]), w = textBreite(text, sch.masse, groesse, gewicht) + 6;
        if (meter < 1 || lpx < w + 10) return;
        // nach außen (Löcher: nach innen ins Loch, also ebenfalls vom Grundstück weg)
        const seite = umlauf * (ri === 0 ? 1 : -1);
        const nx = ((b[1] - a[1]) / lpx) * seite, ny = (-(b[0] - a[0]) / lpx) * seite;
        const abst = groesse * 0.55 + 4;
        const x = (a[0] + b[0]) / 2 + nx * abst, y = (a[1] + b[1]) / 2 + ny * abst;
        let winkel = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
        if (winkel > 90) winkel -= 180;
        if (winkel < -90) winkel += 180;
        const box = kastenVon(gedrehteEcken(x, y, w, groesse * sch.zeile, winkel));
        ergebnis.push({ text, x, y, winkel, box, groesse, gewicht });
      });
    });
  });
  return ergebnis;
}

// =========================================================================
// 8. Das Blatt: Anordnung, Kopf, Legende, Maßstab, Nordpfeil
// =========================================================================

// Wie das Blatt aufgeteilt wird – und der Maßstab (Bildpunkte je Meter).
function ordneAn(daten, sch, breite, optionen, legendeZahl) {
  const { rand } = LAGE;
  // Rand um das Grundstück (für Seitenlängen und Etiketten): am Handy schmaler
  const planRand = Math.round(klemme(breite * 0.03, 16, LAGE.planRand));
  const nebeneinander =
    optionen.anordnung === "nebeneinander" || (optionen.anordnung !== "untereinander" && breite >= LAGE.nebeneinanderAb);
  const kopfHoehe = Math.round(sch.titel[0] * 1.15 + sch.untertitel[0] * (breite < 600 ? 2.8 : 1.5) + 10);
  const aw = daten.ausschnitt.x2 - daten.ausschnitt.x1, ah = daten.ausschnitt.y2 - daten.ausschnitt.y1;
  const legendeZeile = Math.round(sch.legende[0] * 1.65);
  let plan, spalte = null, fuss = null, hoehe;
  if (nebeneinander) {
    const spaltenBreite = klemme(Math.round(breite * 0.24), LAGE.spalte[0], LAGE.spalte[1]);
    const pw = breite - spaltenBreite - 3 * rand;
    const legendeHoehe = 140 + legendeZahl * legendeZeile;
    let ph = optionen.hoehe ? Math.max(260, optionen.hoehe - kopfHoehe - 2 * rand) : Math.min((pw - 2 * planRand) * (ah / aw) + 2 * planRand, pw * LAGE.querMax);
    ph = Math.max(ph, optionen.hoehe ? 0 : Math.min(legendeHoehe, pw * LAGE.querMax));
    plan = { x1: rand, y1: rand + kopfHoehe, x2: rand + pw, y2: rand + kopfHoehe + ph };
    spalte = { x1: plan.x2 + rand, y1: plan.y1, x2: breite - rand };
    hoehe = Math.round(Math.max(plan.y2, spalte.y1 + legendeHoehe) + rand);
  } else {
    const pw = breite - 2 * rand;
    let ph = Math.min((pw - 2 * planRand) * (ah / aw) + 2 * planRand, pw * LAGE.hochMax);
    if (optionen.hoehe) ph = Math.min(ph, Math.max(240, optionen.hoehe - kopfHoehe - 2 * rand));
    plan = { x1: rand, y1: rand + kopfHoehe, x2: rand + pw, y2: rand + kopfHoehe + ph };
    const spalten = klemme(Math.floor(pw / 175), 1, 4);
    const zeilen = Math.ceil(legendeZahl / spalten);
    fuss = { x1: rand, y1: plan.y2 + 12, x2: breite - rand, spalten };
    hoehe = Math.round(fuss.y1 + 78 + sch.ueberschrift[0] * 1.4 + zeilen * legendeZeile + rand);
  }
  // Maßstab: das Grundstück (samt Umfeld) passt in den Plan, mit Rand
  const innenB = plan.x2 - plan.x1 - 2 * planRand, innenH = plan.y2 - plan.y1 - 2 * planRand;
  const m = Math.max(0.01, Math.min(innenB / aw, innenH / ah));
  const ox = (plan.x1 + plan.x2) / 2 - ((daten.ausschnitt.x1 + daten.ausschnitt.x2) / 2) * m;
  const oy = (plan.y1 + plan.y2) / 2 - ((daten.ausschnitt.y1 + daten.ausschnitt.y2) / 2) * m;
  return { breite, hoehe, kopfHoehe, plan, spalte, fuss, m, ox, oy, nebeneinander, legendeZeile };
}

// Runde Länge für die Maßstabsleiste: 1, 2, 5, 10, 20, 50 … m – die größte,
// die in „maxPx“ passt; dazu die Teilung in gleiche Stücke.
export function massstabsLaenge(m, maxPx) {
  const stufen = [[1, 5], [2, 4], [5, 5], [10, 5], [20, 4], [50, 5], [100, 5], [200, 4], [500, 5], [1000, 5]];
  let wahl = stufen[0];
  for (const s of stufen) if (s[0] * m <= maxPx) wahl = s;
  return { meter: wahl[0], teile: wahl[1] };
}

function text(x, y, inhalt, [groesse, gewicht], { anker = "start", farbe, drehung = 0, um = null } = {}) {
  const [ux, uy] = um || [x, y];
  const dreh = drehung ? ` transform="rotate(${f2(drehung)} ${f1(ux)} ${f1(uy)})"` : "";
  return `<text x="${f1(x)}" y="${f1(y)}" font-size="${groesse}" font-weight="${gewicht}"${anker !== "start" ? ` text-anchor="${anker}"` : ""}${farbe ? ` fill="${farbe}"` : ""}${dreh}>${esc(inhalt)}</text>`;
}
// Text auf eine Breite kürzen („…“)
function passendKuerzen(inhalt, sch, [groesse, gewicht], maxBreite) {
  if (textBreite(inhalt, sch.masse, groesse, gewicht) <= maxBreite) return inhalt;
  const zeichen = ganzeZeichen(inhalt);
  while (zeichen.length > 1 && textBreite(zeichen.join("") + "…", sch.masse, groesse, gewicht) > maxBreite) zeichen.pop();
  return zeichen.join("").trimEnd() + "…";
}

// Einen Text an „ · “ auf höchstens „maxZeilen“ Zeilen umbrechen; was dann
// noch zu lang ist, wird gekürzt.
function umbrechen(inhalt, sch, schrift, maxBreite, maxZeilen) {
  const teile = inhalt.split(" · ");
  const zeilen = [];
  let zeile = "";
  for (const teil of teile) {
    const probe = zeile ? zeile + " · " + teil : teil;
    if (!zeile || textBreite(probe, sch.masse, schrift[0], schrift[1]) <= maxBreite) zeile = probe;
    else {
      zeilen.push(zeile);
      zeile = teil;
    }
  }
  zeilen.push(zeile);
  const ergebnis = zeilen.slice(0, maxZeilen);
  if (zeilen.length > maxZeilen) ergebnis[maxZeilen - 1] += " · " + zeilen.slice(maxZeilen).join(" · ");
  return ergebnis.map((z) => passendKuerzen(z, sch, schrift, maxBreite));
}

function nordpfeil(s, x, y, drehung) {
  const dreh = drehung ? ` transform="rotate(${f2(drehung)} ${f1(x)} ${f1(y)})"` : "";
  let svg = s.form(kreisPfad(x, y, 18), { strich: FARBE.graphit, staerke: 1, strichDeckkraft: 0.7, rau: 0.7, seed: 41 });
  svg += s.form([[[x, y - 27], [x + 11, y + 14], [x, y + 7]]], { fuellung: FARBE.graphit, deckkraft: 0.9, winkel: -70, abstand: 1.4, gewicht: 1.2, sauberDeckkraft: 0.85, strich: FARBE.graphit, staerke: 1.1, rau: 0.5, seed: 42 });
  svg += s.form([[[x, y - 27], [x - 11, y + 14], [x, y + 7]]], { strich: FARBE.graphit, staerke: 1.1, strichDeckkraft: 0.85, rau: 0.5, seed: 43 });
  return `<g${dreh}>${svg}</g>`;
}

function massstabsLeiste(s, x, y, m, maxPx) {
  const { meter, teile } = massstabsLaenge(m, maxPx);
  const h = 6, stueck = (meter / teile) * m;
  let svg = "";
  for (let i = 0; i < teile; i++) {
    const x1 = x + i * stueck;
    svg += s.form([[[x1, y], [x1 + stueck, y], [x1 + stueck, y + h], [x1, y + h]]], {
      fuellung: i % 2 ? undefined : FARBE.graphit, flaechig: true, deckkraft: 0.8, sauberDeckkraft: 0.8,
      strich: FARBE.graphit, staerke: 0.8, strichDeckkraft: 0.85, rau: 0.4, einfach: true, seed: 50 + i,
    });
  }
  return { svg, meter, laengePx: meter * m };
}

// Ein kleines Beispiel jedes Typs für die Legende – gezeichnet mit denselben
// Symbol-Funktionen wie der Plan.
function legendenSymbol(eintrag, x, y, z, legendeM) {
  const B = 34, H = 20;
  const rechteck = [[x, y], [x + B, y], [x + B, y + H], [x, y + H]];
  const seed = streuwert("legende-" + eintrag.typ);
  let k = 0;
  const zl = { ...z, zz: zufall(seed), n: () => (seed % 100000) + ++k * 13 + 1, m: legendeM };
  if (eintrag.typ === "offen") return symbolOffen([rechteck], zl, 4);
  if (eintrag.typ === "umgebung") return symbolUmgebung([rechteck], zl);
  const t = planTyp(eintrag.typ, eintrag.art);
  const f = SYMBOL_FUNKTIONEN[t.symbol];
  const objekt = { typ: eintrag.typ, art: eintrag.art, hoehe: 1.8 };
  if (eintrag.art === "kreis") return f({ objekt, mitte: [x + B / 2, y + H / 2], r: H / 2 + 1 }, zl, t);
  if (eintrag.art === "linie") return f({ objekt, pkte: [[x + 2, y + H / 2], [x + B - 2, y + H / 2]], halbeBreite: eintrag.typ === "hecke" ? 4.5 : 1 }, zl, t);
  return f({ objekt, ringe: [rechteck], flaecheQm: 10 }, zl, t);
}

// =========================================================================
// 9. Das Planblatt zusammensetzen
// -------------------------------------------------------------------------
// erstellePlan(garten, optionen) – garten wie aus gaerten.js (Format 5),
// optionen (alle freiwillig):
//   stil        "skizze" (Vorgabe) oder "sauber"
//   breite      Breite des Blatts in Bildpunkten (Vorgabe 1000). Am besten
//               so breit, wie es auf dem Bildschirm steht – dann haben die
//               Schriften dort genau ihre Größe.
//   hoehe       höchstens so hoch (der Plan wird dann kleiner)
//   anordnung   "auto" (Vorgabe: ab 760 Bildpunkten nebeneinander),
//               "nebeneinander" (Legende rechts) oder "untereinander"
//   drehung     Grad im Uhrzeigersinn (Vorgabe 0 = Norden oben)
//   umgebung    Häuser der Nachbarn zur Orientierung: [{ ring25832 }]
//   idPraefix   Vorsilbe für Kennungen im SVG (zwei Blätter auf einer Seite)
// Rückgabe: { svg, breite, hoehe, stil, massstab, drehung, eintraege,
//   legende, etiketten: { gesetzt, weggelassen }, fehlerhaft, ansicht }
//   – „eintraege“ und „ansicht“ braucht trefferBei (Antippen).
// =========================================================================
export function erstellePlan(garten, optionen = {}) {
  const stil = optionen.stil === "sauber" ? "sauber" : "skizze";
  const breite = Math.round(klemme(Number(optionen.breite) || 1000, 320, 2400));
  const sch = SCHRIFTEN[stil];
  // Kennungen im SVG: Vorsilbe + Stil (zwei Blätter auf einer Seite stören sich nicht)
  const praefix = String(optionen.idPraefix || "pb").replace(/[^A-Za-z0-9_-]/g, "") + "-" + stil;
  const daten = bereiteVor(garten || {}, optionen);

  // Was in der Legende steht: nur Typen, die vorkommen (+ offen, Nachbarhäuser)
  const vorkommend = new Map();
  for (const e of daten.eintraege) if (!vorkommend.has(e.typ)) vorkommend.set(e.typ, e.art);
  const legende = LEGENDE_FOLGE.filter((t) => vorkommend.has(t)).map((typ) => ({ typ, art: vorkommend.get(typ), text: typName(typ) }));
  for (const [typ, art] of vorkommend) if (!LEGENDE_FOLGE.includes(typ)) legende.push({ typ, art, text: typName(typ) });
  if (daten.offen) legende.push({ typ: "offen", art: "flaeche", text: "noch offen" });
  if (daten.umgebung.length) legende.push({ typ: "umgebung", art: "flaeche", text: "Nachbarhaus" });

  const lage = ordneAn(daten, sch, breite, optionen, legende.length);
  const { m, ox, oy } = lage;
  const zuPx = ([x, y]) => [ox + x * m, oy + y * m];
  const formZuPx = (form) => form.map((vieleck) => vieleck.map((ring) => ring.map(zuPx)));

  const stift = macheStift(stil);
  const muster = gemeinsameMuster(praefix, stift.skizze);
  const eigeneDefs = [];

  // Geometrie in Bildpunkten; Stapelfolge wie im Editor (Rang), bei
  // gleichem Rang liegt das Kleinere oben – so bleibt es sichtbar.
  for (const e of daten.eintraege) {
    if (e.form) {
      e.formPx = formZuPx(e.form);
      e.ringe = e.formPx.flat(1);
      e.kasten = kastenVon(e.ringe.flat());
    } else if (e.mitte) {
      e.mittePx = zuPx(e.mitte);
      e.r = e.radius * m;
      e.kasten = { x1: e.mittePx[0] - e.r, y1: e.mittePx[1] - e.r, x2: e.mittePx[0] + e.r, y2: e.mittePx[1] + e.r };
    } else {
      e.pktePx = e.pkte.map(zuPx);
      const breiteM = e.typ === "hecke" ? (e.objekt.breite || 0.8) : 0.15;
      e.halbeBreite = Math.max(e.typ === "hecke" ? 2.5 : 0.8, (breiteM * m) / 2);
      e.kasten = kastenVon(e.pktePx);
    }
  }
  const reihe = daten.eintraege.slice().sort((a, b) => a.rang - b.rang || b.flaecheQm - a.flaecheQm || a.nr - b.nr);
  // Was liegt über einem Objekt? Für die Etiketten: wie weit ist es von
  // einer Stelle bis zum nächsten Objekt darüber (ein Baum auf dem Rasen,
  // ein Beet darin)? Negativ heißt: die Stelle liegt darunter.
  const abstandZu = (o, p) =>
    o.mittePx ? Math.hypot(p[0] - o.mittePx[0], p[1] - o.mittePx[1]) - o.r : imForm(p, o.ringe) ? -1 : randAbstand(p, o.ringe);
  const freiVon = (oben) => (oben.length ? (p) => oben.reduce((d, o) => Math.min(d, abstandZu(o, p)), Infinity) : null);
  reihe.forEach((e, i) => {
    e.frei = freiVon(reihe.slice(i + 1).filter((o) => !o.pktePx && ueberlappt(o.kasten, e.kasten)));
  });
  const offenFrei = freiVon(reihe.filter((o) => o.mittePx));

  // --- Farbebene: Umgebung, offener Rest, Objekte, Grundstück --------------
  let farbe = "";   // der Plan selbst (wird auf den Planrahmen beschnitten)
  let randFarbe = ""; // Nordpfeil, Maßstab, Legende
  const zKopf = { stift, muster: muster.ids, praefix, defs: eigeneDefs, m };
  if (daten.umgebung.length) farbe += `<g class="pb-umgebung">${symbolUmgebung(daten.umgebung.map((r) => r.map(zuPx)), zKopf)}</g>`;
  let offenPx = null;
  if (daten.offen) {
    offenPx = formZuPx(daten.offen);
    farbe += `<g data-id="offen">${symbolOffen(offenPx.flat(1), zKopf)}</g>`;
  }
  for (const e of reihe) {
    const t = planTyp(e.typ, e.art);
    const seed = streuwert(e.id);
    let k = 0;
    const z = { ...zKopf, zz: zufall(seed), n: () => (seed % 100000) + ++k * 13 + 1 };
    const geo = e.pktePx ? { ...e, pkte: e.pktePx } : e.mittePx ? { ...e, mitte: e.mittePx } : e;
    let inhalt = "";
    try {
      inhalt = SYMBOL_FUNKTIONEN[t.symbol](geo, z, t);
    } catch {
      inhalt = "";
    }
    farbe += `<g data-id="${esc(e.id)}" data-typ="${esc(e.typ)}">${inhalt}</g>`;
  }
  // Das Grundstück obenauf: kräftige Grenze; innere Flurstücksgrenzen fein
  const grundPx = formZuPx(daten.grund);
  if (grundPx.length) {
    if (daten.flurstuecke.length > 1) {
      for (const r of daten.flurstuecke) farbe += stift.form([r.map(zuPx)], { strich: FARBE.graphitHell, staerke: 0.8, strichDeckkraft: 0.6, rau: 0.5, einfach: true, strichart: "4 3", seed: 6 });
    }
    farbe += `<g class="pb-grundstueck">${stift.form(grundPx.flat(1), { strich: FARBE.graphit, staerke: 1.6, strichDeckkraft: 0.85, rau: 0.7, seed: 5 })}</g>`;
  }

  // --- Etiketten ---------------------------------------------------------
  const rahmen = { x1: lage.plan.x1 + 2, y1: lage.plan.y1 + 2, x2: lage.plan.x2 - 2, y2: lage.plan.y2 - 2 };
  const belegt = [], fuehrungen = [];
  const laengen = grundPx.length ? seitenLaengen(grundPx, daten.grund, sch) : [];
  for (const l of laengen) belegt.push(l.box);
  const etikettListe = [];
  for (const e of daten.eintraege) {
    const o = e.objekt;
    const wichtig = (!!o.name && o.art !== "kreis") || (o.art === "flaeche" && gruppeVon(o) === "bebaut" && istBekannterTyp(o.typ));
    const anker = e.mittePx || (e.ringe ? (innenPunkte(e.ringe, 1)[0] || mitteVon(e.ringe[0])) : punktAufLinie(e.pktePx, 0.5).p);
    const eintrag = {
      id: e.id, text: etikettText(o, stil), ringe: e.ringe, mitte: e.mittePx, r: e.r, pkte: e.pktePx,
      halbeBreite: e.halbeBreite, kasten: e.kasten, anker, wichtig: wichtig || !!o.name, frei: e.frei,
      // Dicht daneben: Flächen ab 4 m² und benannte Bäume; mit Führungslinie
      // nur wichtige (Gebäude, Benanntes)
      daneben: (e.ringe && e.flaecheQm >= 4 && o.typ !== "rasen") || (e.r !== undefined && (!!o.name || o.typ === "nachbarbaum")),
      fuehrung: wichtig || !!o.name,
      flaecheQm: e.flaecheQm, rest: !!o.rest,
    };
    if (e.ringe) {
      eintrag.innen = innenPunkte(e.ringe, o.typ === "rasen" ? 8 : 4, e.frei);
      eintrag.achse = laengsRichtung(e.ringe);
    }
    etikettListe.push(eintrag);
  }
  if (offenPx) {
    const ringe = offenPx.flat(1);
    // Das größte Stück bekommt das Etikett „noch offen“
    let groesstes = offenPx[0], beste = -1;
    for (const v of offenPx) {
      const f = Math.abs(ringFlaecheMitVorzeichen(v[0]));
      if (f > beste) [groesstes, beste] = [v, f];
    }
    etikettListe.push({
      id: "offen", text: "noch offen · " + fQm(daten.offenQm), ringe: groesstes, kasten: kastenVon(groesstes.flat()),
      innen: innenPunkte(groesstes, 8, offenFrei), achse: laengsRichtung(groesstes), anker: innenPunkte(ringe, 1)[0], offen: true, flaecheQm: daten.offenQm, frei: offenFrei,
    });
  }
  // Reihenfolge: Wichtiges zuerst, dann Kleines vor Großem (Große Flächen
  // finden auch später noch einen Platz), Rest-Rasen und „noch offen“ zuletzt.
  const stufe = (e) => (e.offen || e.rest ? 3 : e.wichtig ? 0 : e.pkte ? 2 : 1);
  etikettListe.sort((a, b) => stufe(a) - stufe(b) || a.flaecheQm - b.flaecheQm);
  // Hindernisse: alles außer Rasen (Hintergrund); Zäune sind so dünn, dass
  // ein Etikett sie kreuzen darf
  const hindernisse = daten.eintraege.filter((e) => e.typ !== "rasen" && e.typ !== "zaun");
  // Auf schmalen Blättern (Handy) etwas kleinere Etiketten
  const faktor = klemme(breite / 760, 0.85, 1);
  const { gesetzt, weggelassen } = setzeEtiketten(etikettListe, sch, rahmen, belegt, fuehrungen, hindernisse, faktor);

  let schrift = "";
  for (const l of laengen) schrift += text(l.x, l.y + l.groesse * 0.35, l.text, [l.groesse, l.gewicht], { anker: "middle", farbe: sch.leise, drehung: l.winkel, um: [l.x, l.y] });
  for (const g of gesetzt) {
    if (g.fuehrung) {
      const [von, nach] = g.fuehrung;
      schrift += stift.linie([von, nach], { strich: FARBE.graphit, staerke: 0.75, strichDeckkraft: 0.7, rau: 0.5, biegung: 0.6, einfach: true, seed: streuwert(g.e.id) % 1000 + 3 });
      schrift += stift.punkt(nach[0], nach[1], 1.6, FARBE.graphit, 0.8);
    }
    const zz = zufall(streuwert("etikett-" + g.e.id));
    const wackeln = stift.skizze ? zwischen(zz, -1.4, 1.2) : 0;
    schrift += text(g.x, g.y + g.groesse * 0.35, g.e.text, [g.groesse, g.gewicht], { anker: "middle", drehung: (g.winkel || 0) + wackeln, um: [g.x, g.y] });
  }

  // --- Kopf ---------------------------------------------------------------
  const { rand } = LAGE;
  const titelBreite = breite - 2 * rand;
  const titel = passendKuerzen(garten && garten.name ? String(garten.name) : "Mein Garten", sch, sch.titel, titelBreite);
  let unter = "Bestandsplan";
  if (daten.gerechnet !== null) {
    unter += " · Grundstück " + fQm(daten.gerechnet);
    if (daten.amtlich !== null) unter += " (amtlich " + fQm(daten.amtlich) + ")";
  } else unter += " · Grundstück ohne Umriss";
  if (garten && Number.isFinite(garten.geaendert)) unter += " · Stand " + datumVon(garten.geaendert);
  const unterZeilen = umbrechen(unter, sch, sch.untertitel, titelBreite, 2);
  schrift += text(rand, rand + sch.titel[0] * 0.92, titel, sch.titel);
  unterZeilen.forEach((zeile, i) => {
    schrift += text(rand + 1, rand + sch.titel[0] * 1.1 + sch.untertitel[0] * (1.15 + i * 1.3), zeile, sch.untertitel, { farbe: sch.leise });
  });

  // --- Nordpfeil, Maßstab, Legende -------------------------------------------
  const legendeM = 14;
  let nx, ny, bx, by, lx, ly, spalten, spaltenBreite;
  if (lage.nebeneinander) {
    nx = lage.spalte.x1 + 24; ny = lage.spalte.y1 + 40;
    bx = lage.spalte.x1 + 62; by = lage.spalte.y1 + 40;
    lx = lage.spalte.x1; ly = lage.spalte.y1 + 100;
    spalten = 1; spaltenBreite = lage.spalte.x2 - lage.spalte.x1;
  } else {
    nx = lage.fuss.x1 + 24; ny = lage.fuss.y1 + 38;
    bx = lage.fuss.x1 + 62; by = lage.fuss.y1 + 38;
    lx = lage.fuss.x1; ly = lage.fuss.y1 + 78;
    spalten = lage.fuss.spalten; spaltenBreite = (lage.fuss.x2 - lage.fuss.x1) / spalten;
  }
  randFarbe += nordpfeil(stift, nx, ny, daten.drehung);
  const nachRechts = (Math.sin((daten.drehung * Math.PI) / 180) * 36);
  schrift += text(nx + nachRechts, ny - Math.cos((daten.drehung * Math.PI) / 180) * 36 + 6, "N", [sch.ueberschrift[0], 700], { anker: "middle" });
  const maxBalken = Math.min(lage.nebeneinander ? (lage.spalte.x2 - bx) : (lage.fuss.x2 - bx) * 0.5, 230);
  const balken = massstabsLeiste(stift, bx, by - 3, m, maxBalken);
  randFarbe += balken.svg;
  schrift += text(bx, by + 18, "0", sch.zahl, { anker: "middle" });
  schrift += text(bx + balken.laengePx, by + 18, balken.meter + " m", sch.zahl, { anker: "middle" });

  schrift += text(lx, ly + sch.ueberschrift[0], "Legende", sch.ueberschrift);
  const zeilen = Math.ceil(legende.length / spalten);
  legende.forEach((eintrag, i) => {
    const sp = Math.floor(i / zeilen), zl = i % zeilen;
    const x = lx + sp * spaltenBreite, y = ly + sch.ueberschrift[0] * 1.5 + zl * lage.legendeZeile;
    randFarbe += `<g class="pb-legende" data-typ="${esc(eintrag.typ)}">${legendenSymbol(eintrag, x, y, zKopf, legendeM)}</g>`;
    schrift += text(x + 44, y + 10 + sch.legende[0] * 0.35, passendKuerzen(eintrag.text, sch, sch.legende, spaltenBreite - 50), sch.legende);
  });

  // --- Zusammensetzen ---------------------------------------------------------
  const { hoehe } = lage;
  const skizze = stift.skizze;
  const papier = stift.papier;
  const planClip = `<clipPath id="${praefix}-plan"><rect x="${f1(lage.plan.x1)}" y="${f1(lage.plan.y1)}" width="${f1(lage.plan.x2 - lage.plan.x1)}" height="${f1(lage.plan.y2 - lage.plan.y1)}"/></clipPath>`;
  // Der Plan (Objekte) wird auf den Planrahmen beschnitten – was weit
  // außerhalb liegt (ein Fehler in den Daten), ragt so nicht ins Blatt.
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${breite} ${hoehe}" width="${breite}" height="${hoehe}" ` +
    `class="planblatt planblatt--${stil}" data-version="${PLANBLATT_VERSION}" role="img" aria-label="${esc("Bestandsplan " + titel)}">` +
    `<title>${esc("Bestandsplan " + titel)}</title>` +
    `<defs>${skizze ? filterDefs(praefix, breite, hoehe) : ""}${muster.defs}${eigeneDefs.join("")}${planClip}</defs>` +
    `<rect width="${breite}" height="${hoehe}" fill="${papier}"/>` +
    (skizze ? `<rect width="${breite}" height="${hoehe}" filter="url(#${praefix}-papier)"/>` : "") +
    `<g class="pb-farbe" stroke-linecap="round" stroke-linejoin="round"${skizze ? ` filter="url(#${praefix}-stift)" style="mix-blend-mode:multiply"` : ""}>` +
    `<g clip-path="url(#${praefix}-plan)">${farbe}</g>${randFarbe}` +
    `</g>` +
    `<g class="pb-schrift" font-family='${sch.familie}' fill="${sch.farbe}" stroke="${papier}" stroke-width="${skizze ? 3.2 : 2.6}" stroke-linejoin="round" paint-order="stroke" stroke-opacity="0.9">${schrift}</g>` +
    `<g class="pb-auswahl"/>` +
    `</svg>`;

  return {
    svg, breite, hoehe, stil, massstab: m, drehung: daten.drehung,
    eintraege: daten.eintraege, offenPx, offenQm: daten.offenQm,
    legende: legende.map((l) => l.typ),
    etiketten: {
      gesetzt: gesetzt.map((g) => g.e.id),
      weggelassen,
      // Kasten und Text je gesetztem Etikett (für Prüfungen und die Oberfläche)
      kaesten: gesetzt.map((g) => ({ id: g.e.id, text: g.e.text, box: g.box, innen: !!g.innen, fuehrung: !!g.fuehrung })),
      seitenlaengen: laengen.map((l) => ({ text: l.text, box: l.box })),
    },
    fehlerhaft: daten.fehlerhaft,
    rahmen: lage.plan,
  };
}

// =========================================================================
// 10. Antippen: welches Objekt liegt unter dem Finger – und sein Steckbrief
// -------------------------------------------------------------------------
// Gerechnet wird in Bildpunkten des Blatts (planansicht.js rechnet den Tipp
// dorthin um). Wie im Editor gilt: Liegen mehrere Objekte unter dem Tipp,
// zählt das kleinste; eine Linie gewinnt nur, wenn der Tipp sie fast genau
// trifft. Liegt nichts darunter, aber der noch offene Rest, kommt er.
// =========================================================================
export function trefferBei(plan, [x, y], toleranz = 6) {
  const treffer = [];
  for (const e of plan.eintraege) {
    if (e.mittePx) {
      if (Math.hypot(x - e.mittePx[0], y - e.mittePx[1]) <= e.r) treffer.push([e.flaecheQm, e]);
    } else if (e.ringe) {
      if (imForm([x, y], e.ringe)) treffer.push([e.flaecheQm, e]);
    } else if (e.pktePx) {
      const d = abstandLinie([x, y], e.pktePx);
      if (d <= e.halbeBreite + toleranz) treffer.push([d <= Math.max(e.halbeBreite, 4) ? -1 : Infinity, e]);
    }
  }
  treffer.sort((a, b) => a[0] - b[0]);
  if (treffer.length) return treffer[0][1];
  if (plan.offenPx && imForm([x, y], plan.offenPx.flat(1))) return { id: "offen", typ: "offen", art: "flaeche", offen: true, flaecheQm: plan.offenQm };
  return null;
}

// Woher ein Objekt stammt – in Worten
function herkunftText(h) {
  if (!h) return "selbst eingezeichnet";
  const quelle = { kataster: "Kataster", hoehenmodell: "Höhenmodell", luftbild: "Luftbild" }[h.quelle] || "unbekannt";
  const stand = datumAusText(h.stand);
  return quelle + (stand ? " (Stand " + stand + ")" : "") + (h.genau === "grob" ? " · grobe Höhen" : "");
}

// Der Steckbrief eines Objekts: Überschrift und Zeilen [Name, Wert] – nur
// Angaben, die das Objekt wirklich hat. (Die Oberfläche zeigt ihn an.)
export function steckbriefVon(eintrag) {
  if (!eintrag) return null;
  if (eintrag.offen) {
    return { titel: "Noch offen", zeilen: [["Fläche", fQm(eintrag.flaecheQm)], ["", "Hier ist noch nichts eingezeichnet."]] };
  }
  const o = eintrag.objekt || eintrag;
  const typ = typName(o.typ);
  const zeilen = [];
  if (o.name) zeilen.push(["Typ", typ]);
  if (o.art === "flaeche") zeilen.push(["Fläche", fQm(objektFlaeche(o))]);
  if (o.art === "kreis") zeilen.push(["Krone", "⌀ " + fMeter(o.radius * 2)]);
  if (o.art === "linie") zeilen.push(["Länge", fMeter(linienLaenge(o.coords))]);
  if (typeof o.hoehe === "number") zeilen.push([o.typ === "gartenhaus" ? "Höhe (Dach)" : "Höhe", fMeter(o.hoehe)]);
  if (o.art === "linie" && typeof o.breite === "number") zeilen.push(["Breite", fMeter(o.breite)]);
  if (istRestRasen(o)) zeilen.push(["", "Füllt den freien Rest des Grundstücks und passt sich selbst an."]);
  if (o.typ === "nachbarbaum") zeilen.push(["", "Der Stamm steht beim Nachbarn, die Krone ragt herein."]);
  zeilen.push(["Herkunft", herkunftText(o.herkunft)]);
  if (o.herkunft && o.herkunft.quelle === "kataster" && o.herkunft.art) zeilen.push(["Im Kataster", o.herkunft.art]);
  return { titel: o.name || typ, zeilen };
}

// Die Markierung eines angetippten Objekts (gestrichelt in der Akzentfarbe
// der App – das ist Bedienung, keine Datenfarbe).
export function auswahlUmriss(eintrag) {
  const a = 'fill="none" stroke="#16a34a" stroke-width="2.4" stroke-dasharray="6 4" stroke-linejoin="round"';
  if (!eintrag) return "";
  if (eintrag.mittePx) return `<path d="${kreisPfad(eintrag.mittePx[0], eintrag.mittePx[1], eintrag.r + 2)}" ${a}/>`;
  if (eintrag.ringe) return `<path d="${pfadAus(eintrag.ringe)}" ${a}/>`;
  if (eintrag.pktePx) return `<path d="${linienPfad(eintrag.pktePx)}" fill="none" stroke="#16a34a" stroke-opacity="0.45" stroke-width="${f1(Math.max(2.4, eintrag.halbeBreite * 2 + 6))}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return "";
}
