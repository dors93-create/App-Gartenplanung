// =========================================================================
// Künstliche Gärten für die Tests von src/erkennung.js
// -------------------------------------------------------------------------
// Ein Gelände aus einfachen Formen (Kegel, Kuppel, Quader, Haus mit
// Satteldach), weichgezeichnet wie das echte Höhenmodell (das nDOM ist aus
// Luftbildern errechnet, seine Kanten sind auf rund 0,5–1 m weich) und auf
// die Stufen von hoehen.js gerundet – so, wie die Höhen im Browser
// ankommen. Heraus kommt ein Höhengitter in genau der Form, die hoehen.js
// liefert (spalten, zeilen, zelle, west, sued, ost, nord, werte, stufe,
// stufen, genau, zaehlung). Der Test prüft das nach: Dasselbe Gitter als
// Bild durch hoehen.js gelesen ergibt genau dieses Gitter.
// Dazu Messrauschen für die Rauschtests (verrausche, mit einer Zufallsfolge
// fester Saat): So sähe dieselbe Stelle bei einer anderen Messung aus.
// =========================================================================
import { FEINE_STUFEN, GROBE_STUFEN, GRENZEN, stilGrenze, ZELLE_M } from "../src/hoehen.js";

// Gitter 60 m × 50 m (Zellen 0,5 m) in Münster; das Grundstück ist 40 m × 30 m
// groß und liegt mit 10 m Rand in der Mitte. Örtliche Meter (x nach Osten,
// y nach Norden) zählen ab der Südwest-Ecke des Gitters. OST0 und NORD0 sind
// die linke obere Ecke (West- und Nordrand des Gitters).
export const OST0 = 399500, NORD0 = 5757400, BREITE_M = 60, HOEHE_M = 50, ZELLE = ZELLE_M;
export const P = (x, y) => [OST0 + x, NORD0 - HOEHE_M + y];
export const zurueck = ([e, n]) => [e - OST0, n - (NORD0 - HOEHE_M)];
export const rechteck = (x, y, b, h) => [P(x, y), P(x + b, y), P(x + b, y + h), P(x, y + h)];
export const GRUNDSTUECK = [rechteck(10, 10, 40, 30)];

// -------------------------------------------------------------------------
// Auf die Stufen von hoehen.js runden
// -------------------------------------------------------------------------
// Wie beim Dienst: Das Höhenmodell rechnet in ganzen Zentimetern, und die
// Grenzen des Farbstils liegen einen halben Zentimeter unter den runden
// Werten (stilGrenze). Rückgabe: die Nummer der feinen Stufe.
export function feineStufe(v) {
  const hoehe = Math.round(v * 100) / 100;
  for (let i = 0; i + 1 < GRENZEN.length; i++) {
    if (hoehe >= stilGrenze(GRENZEN[i]) && hoehe < stilGrenze(GRENZEN[i + 1])) return i;
  }
  return hoehe < GRENZEN[0] ? 0 : FEINE_STUFEN.length - 1;
}

// Rückfall: die 10 groben Klassen des Standardbilds. Unter 1 m zeichnet der
// Dienst nichts – das ist Klasse 0 mit der Höhe 0 (wie in hoehen.js).
export function grobeStufe(v) {
  const hoehe = Math.round(v * 100) / 100;
  const i = GROBE_STUFEN.findIndex((s) => hoehe >= s.unten && hoehe < s.oben);
  return i < 0 ? GROBE_STUFEN.length - 1 : i;
}

// Rohe Höhen (Float32Array, Zeile für Zeile von Nord nach Süd) → Höhengitter
// in der Form von hoehen.js. rahmen: { west, sued, ost, nord } in Metern.
export function alsGitter(roh, rahmen, { grob = false } = {}) {
  const spalten = Math.round((rahmen.ost - rahmen.west) / ZELLE);
  const zeilen = Math.round((rahmen.nord - rahmen.sued) / ZELLE);
  const stufen = grob ? GROBE_STUFEN : FEINE_STUFEN;
  const stufe = new Uint8Array(spalten * zeilen);
  const werte = new Float32Array(spalten * zeilen);
  for (let k = 0; k < stufe.length; k++) {
    stufe[k] = grob ? grobeStufe(roh[k]) : feineStufe(roh[k]);
    werte[k] = stufen[stufe[k]].mitte;
  }
  return {
    spalten, zeilen, zelle: ZELLE,
    west: rahmen.west, sued: rahmen.sued, ost: rahmen.ost, nord: rahmen.nord,
    werte, stufe, stufen, genau: grob ? "grob" : "fein",
    zaehlung: { daten: stufe.length, leer: 0, fremd: 0, ungleich: 0 },
  };
}

// -------------------------------------------------------------------------
// Formen (Höhe über dem Boden an der Stelle x, y – örtliche Meter)
// -------------------------------------------------------------------------
export const kegel = (cx, cy, H, R, unten = 1) => (x, y) => { const r = Math.hypot(x - cx, y - cy); return r <= R ? unten + (H - unten) * (1 - r / R) : 0; };
export const kuppel = (cx, cy, H, R, unten) => (x, y) => { const r = Math.hypot(x - cx, y - cy); return r <= R ? unten + (H - unten) * Math.sqrt(1 - (r / R) ** 2) : 0; };
// Kuppel mit länglicher Krone: Halbachsen Rx (Ost–West) und Ry (Nord–Süd) –
// etwa zwei Bäume, deren Kronen zu einer verschmolzen sind
export const ellipse = (cx, cy, H, Rx, Ry, unten) => (x, y) => { const r = Math.hypot((x - cx) / Rx, (y - cy) / Ry); return r <= 1 ? unten + (H - unten) * Math.sqrt(1 - r * r) : 0; };
// Quader, um winkel (Grad) gedreht, mit flachem Dach
export const quader = (cx, cy, lang, breit, H, winkel = 0) => (x, y) => {
  const a = (winkel * Math.PI) / 180, dx = x - cx, dy = y - cy;
  const u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a);
  return Math.abs(u) <= lang / 2 && Math.abs(v) <= breit / 2 ? H : 0;
};
// Ein Auto (Pkw): ein flacher Block, 4,5 m lang, 1,8 m breit, 1,5 m hoch
// (oder hoehe), um winkel (Grad) gedreht – bei 0 steht es lang in
// Ost-West-Richtung. (Damit prüfen die Tests, dass ein Auto nie eine lange
// Hecke oder eine in Runde 1 wird und keine Hecke verlängert.)
export const auto = (cx, cy, winkel = 0, hoehe = 1.5) => quader(cx, cy, 4.5, 1.8, hoehe, winkel);
// Haus mit Satteldach (First in Ost-West-Richtung), Dachüberstand 0,5 m
export const haus = (x0, y0, b, t, traufe, first, ueberstand = 0.5) => (x, y) => {
  if (x < x0 - ueberstand || x > x0 + b + ueberstand || y < y0 - ueberstand || y > y0 + t + ueberstand) return 0;
  const vonFirst = Math.abs(y - (y0 + t / 2));
  return first - ((first - traufe) * vonFirst) / (t / 2);
};

// -------------------------------------------------------------------------
// Das Gelände: berechnen, weichzeichnen, auf Stufen runden
// -------------------------------------------------------------------------
// weich: Weichzeichnen (Gauß, sigma in Metern); grob: auf die groben Klassen
// runden (Rückfall) statt auf die feinen Stufen.
export function gelaende(formen, { weich = 0.5, grob = false } = {}) {
  const w = BREITE_M / ZELLE, h = HOEHE_M / ZELLE;
  const roh = new Float32Array(w * h);
  // Jede Zelle 3 × 3-mal abtasten und mitteln: Das echte Höhenmodell ist
  // eine stetige Fläche, keine Treppe aus Zellmitten.
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let summe = 0;
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
      const x = (i + (a + 0.5) / 3) * ZELLE, y = HOEHE_M - (j + (b + 0.5) / 3) * ZELLE;
      let v = 0;
      for (const f of formen) v = Math.max(v, f(x, y));
      summe += v;
    }
    roh[j * w + i] = summe / 9;
  }
  // Weichzeichnen (Gauß, sigma in Metern)
  const s = weich / ZELLE, R = Math.ceil(3 * s), kern = [];
  for (let d = -R; d <= R; d++) kern.push(Math.exp(-(d * d) / (2 * s * s)));
  const summe = kern.reduce((a, b) => a + b, 0);
  const zw = new Float32Array(w * h), aus = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let a = 0; for (let d = -R; d <= R; d++) a += kern[d + R] * roh[j * w + Math.min(w - 1, Math.max(0, i + d))]; zw[j * w + i] = a / summe; }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let a = 0; for (let d = -R; d <= R; d++) a += kern[d + R] * zw[Math.min(h - 1, Math.max(0, j + d)) * w + i]; aus[j * w + i] = a / summe; }
  return alsGitter(aus, { west: OST0, sued: NORD0 - HOEHE_M, ost: OST0 + BREITE_M, nord: NORD0 }, { grob });
}

// Ein ganzer Garten als Eingabe für erkenne(): das Gitter, das Grundstück
// und die Gebäude des Katasters (Standard: keine). extra ersetzt einzelne
// Teile (etwa gebaeude), optionen gehen an gelaende (weich, grob).
export const garten = (formen, extra = {}, optionen = {}) => ({ gitter: gelaende(formen, optionen), grundstueck: GRUNDSTUECK, gebaeude: [], ...extra });
export const abstand = (p, x, y) => { const [a, b] = zurueck(p); return Math.hypot(a - x, b - y); };

// -------------------------------------------------------------------------
// Messrauschen – für die Rauschtests
// -------------------------------------------------------------------------
// Eine Zufallsfolge mit fester Saat (Verfahren „mulberry32“): Zahlen von 0
// bis unter 1, bei gleicher Saat immer dieselben – so prüft ein Rauschtest
// jedes Mal genau dasselbe.
export function zufallsfolge(saat) {
  let a = saat >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Ein Höhengitter, wie es bei einer anderen Messung derselben Stelle hätte
// kommen können: Das Höhenbild verrät je Zelle nur die Stufe, nicht die Höhe
// darin. Jede Zelle bekommt darum eine zufällige Höhe innerhalb ihrer Stufe
// und dazu ein normalverteiltes Rauschen (Streuung sigma in Metern); das
// Ergebnis wird wieder auf die Stufen gerundet. Zellen ohne Höhe und die
// beiden offenen Stufen ganz unten und ganz oben bleiben, wie sie sind.
// zufall: eine Zufallsfolge (siehe zufallsfolge).
export function verrausche(gitter, sigma, zufall) {
  const st = gitter.stufen;
  const stufeVon = (v) => {
    const i = st.findIndex((s) => v >= s.unten && v < s.oben);
    return i >= 0 ? i : v < st[0].unten ? 0 : st.length - 1;
  };
  // normalverteilt (Box-Muller)
  const gauss = () => {
    let u = 0;
    while (u === 0) u = zufall();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * zufall());
  };
  const werte = new Float32Array(gitter.werte.length);
  for (let k = 0; k < werte.length; k++) {
    const v = gitter.werte[k];
    const s = Number.isFinite(v) ? st[stufeVon(v)] : null;
    if (!s || s.oben - s.unten > 100) {
      werte[k] = v;
      continue;
    }
    werte[k] = st[stufeVon(s.unten + zufall() * (s.oben - s.unten) + sigma * gauss())].mitte;
  }
  return { ...gitter, werte };
}
