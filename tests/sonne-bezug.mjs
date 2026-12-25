// =========================================================================
// Der Bezug für die Tests von src/schatten.js: ein Strahl je Ziel
// -------------------------------------------------------------------------
// schatten.js rechnet schnell und vereinfacht (eine Fahrt je Linie für alle
// Ziele). Hier steht die langsame, geradlinige Rechnung zum Vergleich: Von
// jedem Zielpunkt geht ein eigener Strahl zur Sonne, von Zelle zu Zelle, und
// schaut nach, ob er anstößt.
//
//   strahl(raster, ziel, stand, tau)       Licht an einem Ziel (0, tau, 1)
//   linieZurueck(raster, ziel, …)          dasselbe nach den Regeln von
//                                          schatten.js, ohne jede Abkürzung
//   bezug(raster, tage)                    dasselbe Ergebnis wie rechneTage
//   testTage(ort, …)                       Stichtage mit Sonnenständen
//   stundenIm(ergebnis, monate)            Sonnenstunden je Ziel im Zeitraum
//   unterschied(a, b, …)                   wie weit zwei Ergebnisse
//                                          auseinanderliegen
// =========================================================================
import { STANDARD, staendeDesTages, stichtage, tauAm } from "../src/sonne.js";

const RAD = Math.PI / 180;

// -------------------------------------------------------------------------
// Ein Strahl vom Ziel zur Sonne
// -------------------------------------------------------------------------
// raster, stand, tau wie bei lichtFuerStand; ziel: die Nummer der Zelle.
// Hat das Raster ein „gelaende“ (Höhe des Bodens je Zelle – nur die Wahrheit
// am Hang), zählen alle Höhen von dort aus.
// optionen:
//   schritt    ohne: der genaue Weg von Zellgrenze zu Zellgrenze – jede
//              Zelle, die der Strahl berührt, zählt, vom Eintritt bis zum
//              Austritt. Mit Schritt (m): nur Punkte in diesem Abstand; so
//              rechneten die Messungen im Bauplan (0,1 m). Das übersieht
//              angeschnittene Ecken und zeigt im Mittel 3 bis 6 Minuten mehr
//              Sonne als der genaue Weg.
export const strahl = (raster, ziel, stand, tau, optionen) => strahlen(raster, stand, tau, optionen)(ziel);

// Dasselbe für viele Ziele: legt den Weg einmal fest und gibt die Funktion
// zurück, die ihn von einem Ziel aus geht.
function strahlen(raster, stand, tau, { hoechste = hoechstePunkt(raster), schritt } = {}) {
  const { spalten, zeilen, zelle, h, unten, krone, zielZ, gelaende } = raster;
  const weg = wegZurSonne(stand, zelle, hoechste, Math.hypot(spalten, zeilen) * zelle, schritt);
  return (ziel) => {
    const x = ziel % spalten, y = Math.floor(ziel / spalten);
    const von = (gelaende ? gelaende[ziel] : 0) + zielZ[ziel];
    let licht = 1;
    for (let k = 0; k < weg.zahl; k++) {
      const xx = x + weg.spalte[k], yy = y + weg.zeile[k], ein = von + weg.ein[k];
      if (ein > hoechste || xx < 0 || yy < 0 || xx >= spalten || yy >= zeilen) break;
      const q = yy * spalten + xx, boden = gelaende ? gelaende[q] : 0;
      // Massiv: Hier endet der Strahl, wenn er unter der Oberkante eintritt.
      // Krone: Er geht hindurch, wenn er irgendwo in ihr zwischen Unter- und
      // Oberkante ist – mehrere Kronen zählen wie eine.
      if (!krone[q]) { if (boden + h[q] > ein) return 0; } else if (boden + h[q] >= ein && boden + unten[q] <= von + weg.aus[k]) licht = tau;
    }
    return licht;
  };
}

// Der Weg eines Strahls, vom Ziel aus gesehen: der Reihe nach die Zellen – wie
// viele Spalten und Zeilen neben dem Ziel –, und wie viel höher als das Ziel
// er dort eintritt und austritt (m). Weil jedes Ziel in der Mitte seiner Zelle
// liegt, gilt derselbe Weg für alle.
function wegZurSonne(stand, zelle, hoechste, weitest, schritt) {
  const nachOsten = Math.sin(stand.azimutGitter * RAD), nachSueden = -Math.cos(stand.azimutGitter * RAD);
  const steigung = Math.tan(stand.hoehe * RAD); // m Höhe je m Weg
  const bis = Math.min(weitest, hoechste / steigung);
  const spalte = [], zeile = [], ein = [], aus = [];
  const zellen = (x, y, a, b) => { spalte.push(x); zeile.push(y); ein.push(a * steigung); aus.push(b * steigung); };
  if (schritt) {
    for (let weg = schritt; weg <= bis; weg += schritt) {
      const x = Math.floor(0.5 + (nachOsten * weg) / zelle), y = Math.floor(0.5 + (nachSueden * weg) / zelle);
      if (x || y) zellen(x, y, weg, weg); // (die eigene Zelle zählt nicht)
    }
  } else {
    // So viel Weg liegt zwischen zwei senkrechten bzw. waagerechten Linien des
    // Rasters; die ersten beiden sind eine halbe Zelle entfernt.
    const jeSpalte = Math.abs(zelle / nachOsten), jeZeile = Math.abs(zelle / nachSueden);
    let x = 0, y = 0, bisSpalte = jeSpalte / 2, bisZeile = jeZeile / 2;
    for (let weg = Math.min(bisSpalte, bisZeile); weg <= bis; weg = Math.min(bisSpalte, bisZeile)) {
      if (bisSpalte <= bisZeile) { x += Math.sign(nachOsten); bisSpalte += jeSpalte; } else { y += Math.sign(nachSueden); bisZeile += jeZeile; }
      zellen(x, y, weg, Math.min(bisSpalte, bisZeile));
    }
  }
  return { zahl: spalte.length, spalte: Int32Array.from(spalte), zeile: Int32Array.from(zeile), ein: Float64Array.from(ein), aus: Float64Array.from(aus) };
}
function hoechstePunkt({ h, gelaende }) {
  let max = 0, tief = 0;
  for (let k = 0; k < h.length; k++) { const boden = gelaende ? gelaende[k] : 0; max = Math.max(max, h[k] + boden); tief = Math.min(tief, boden); }
  return max - tief; // (am Hang vom tiefsten Punkt aus)
}

// -------------------------------------------------------------------------
// Die Regeln von schatten.js, schlicht aufgeschrieben
// -------------------------------------------------------------------------
// Dieselbe Linie und dieselben Regeln (K1 bis K3) wie in lichtFuerStand, aber
// für ein einziges Ziel: vom Ziel aus die ganze Linie zurück zur Sonne, jedes
// Hindernis einzeln angeschaut. Damit prüft der Test an zufälligen Rastern,
// dass dort beim Zusammenfassen (eine Schattenkante, gezählte Fenster, nur
// das Rechteck der Ziele) nichts verloren geht.
export function linieZurueck(raster, ziel, stand, tau) {
  const { spalten, zeilen, zelle, h, unten, krone, zielZ } = raster;
  const nachOsten = Math.sin(stand.azimutGitter * RAD), nachSueden = -Math.cos(stand.azimutGitter * RAD);
  // Je Schritt eine ganze Zelle in der Richtung, in die die Sonne stärker zeigt
  const jeSchritt = 1 / Math.max(Math.abs(nachOsten), Math.abs(nachSueden));
  const dx = nachOsten * jeSchritt, dy = nachSueden * jeSchritt; // zur Sonne hin
  const steigt = zelle * jeSchritt * Math.tan(stand.hoehe * RAD); // m Höhe je Schritt
  const ostWest = Math.abs(nachOsten) >= Math.abs(nachSueden);
  const x = ziel % spalten, y = Math.floor(ziel / spalten), z = zielZ[ziel];
  // Die Zelle d Schritte vor dem Ziel. Gerundet wird vom Rand der Sonnenseite
  // aus gezählt – dort beginnen die Linien.
  const rand = ostWest ? (dx > 0 ? spalten - 1 - x : x) : dy > 0 ? zeilen - 1 - y : y;
  const quer = (d) => Math.round(-(rand - d) * (ostWest ? dy : dx)) - Math.round(-rand * (ostWest ? dy : dx));
  const stelle = (d, q) => (ostWest ? [x + d * Math.sign(dx), y + q] : [x + q, y + d * Math.sign(dy)]);
  const drin = ([a, b]) => a >= 0 && b >= 0 && a < spalten && b < zeilen;
  const nummer = ([a, b]) => b * spalten + a;
  const versetzt = Math.round((z - 0.1) / steigt); // K1: so viele Schritte weiter hinten läge das Ziel am Boden
  let unterKrone = false;
  for (let d = 0; d <= rand && drin(stelle(d, quer(d))); d++) {
    const q = nummer(stelle(d, quer(d)));
    if (krone[q]) {
      const von = Math.max(0, Math.ceil((unten[q] - 0.1) / steigt - 0.5)), bis = Math.floor((h[q] - 0.1) / steigt + 0.5);
      if (d + versetzt >= von && d + versetzt <= bis) unterKrone = true;
    } else if (d > 0 && h[q] > z + (d - 0.5) * steigt) return 0; // K2: ab der nahen Kante
    // K3: Rückt die Linie bis zur nächsten Zelle quer, liegt dazwischen eine Ecke
    if (d < rand && quer(d) !== quer(d + 1) && drin(stelle(d + 1, quer(d + 1)))) {
      const [eine, andere] = [nummer(stelle(d, quer(d + 1))), nummer(stelle(d + 1, quer(d)))];
      if (!krone[eine] && !krone[andere] && Math.min(h[eine], h[andere]) > z + (d + 0.5) * steigt) return 0;
    }
  }
  return unterKrone ? tau : 1;
}

// -------------------------------------------------------------------------
// Ganze Tage: dasselbe Ergebnis wie rechneTage – nur geradlinig gerechnet
// -------------------------------------------------------------------------
// Rückgabe wie rechneTage (monate, minuten, morgens, mittags), aber nicht
// gerundet. ziele (freiwillig): nur diese Zellen statt aller Ziele.
export function bezug(raster, tage, { ziele = raster.ziele, schritt } = {}) {
  const monate = [...new Set(tage.map((t) => t.monat))], nz = ziele.length;
  const [minuten, morgens, mittags] = [0, 1, 2].map(() => new Float64Array(monate.length * nz));
  const hoechste = hoechstePunkt(raster);
  for (const { monat, gewicht, tau, staende } of tage) {
    const ab = monate.indexOf(monat) * nz;
    for (const stand of staende) {
      const licht = strahlen(raster, stand, tau, { hoechste, schritt }), dauer = stand.dauerH * 60 * gewicht;
      for (let i = 0; i < nz; i++) {
        const sonne = licht(ziele[i]) * dauer;
        minuten[ab + i] += sonne;
        if (stand.abschnitt === 0) morgens[ab + i] += sonne;
        if (stand.abschnitt === 1) mittags[ab + i] += sonne;
      }
    }
  }
  return { monate, minuten, morgens, mittags };
}

// Die Stichtage mit ihren Sonnenständen für einen Ort { breite, laenge,
// nordAbweichung } – so, wie rechneTage sie braucht. (In der App macht das
// tageFuer in sonnenkarte.js, S4.) optionen: jahr, monate, tageJeMonat (Liste
// oder Funktion je Monat), schrittMin, minHoehe.
export function testTage(ort, { jahr = 2027, monate = STANDARD.monate, tageJeMonat = STANDARD.tageJeMonat, ...takt } = {}) {
  const lage = { breite: ort.breite, laenge: ort.laenge, drehung: ort.nordAbweichung, ...takt };
  return monate.flatMap((monat) =>
    stichtage({ jahr, monate: [monat], tageJeMonat: typeof tageJeMonat === "function" ? tageJeMonat(monat) : tageJeMonat })
      .map((t) => ({ ...t, tau: tauAm(t), staende: staendeDesTages(t, lage) })));
}

// -------------------------------------------------------------------------
// Ergebnisse vergleichen
// -------------------------------------------------------------------------
// Sonnenstunden je Ziel, gemittelt über die Monate eines Zeitraums (jeder
// Monat zählt gleich viel, Festlegung K). feld: "minuten", "mittags" …
export function stundenIm(ergebnis, monate, feld = "minuten") {
  const nz = ergebnis[feld].length / ergebnis.monate.length;
  const aus = new Float64Array(nz);
  for (const monat of monate) {
    const ab = ergebnis.monate.indexOf(monat) * nz;
    for (let i = 0; i < nz; i++) aus[i] += ergebnis[feld][ab + i] / 60 / monate.length;
  }
  return aus;
}
// 2 = sonnig (ab 6 Stunden), 1 = halbschattig (ab 3), 0 = schattig
export const stufe = (stunden) => (stunden >= 6 ? 2 : stunden >= 3 ? 1 : 0);

// Wie weit liegt a neben b (Stunden je Ziel)? Rückgabe in Minuten: „mittel“
// (Betrag), „richtung“ (mit Vorzeichen: + heißt, a hat mehr Sonne),
// „groesste“ – und „andereStufe“ in Prozent der Ziele. auswahl (freiwillig):
// nur diese Stellen der Liste.
export function unterschied(a, b, auswahl = a.map((_, i) => i)) {
  let betrag = 0, richtung = 0, groesste = 0, anders = 0;
  for (const i of auswahl) {
    const d = 60 * (a[i] - b[i]);
    betrag += Math.abs(d); richtung += d; groesste = Math.max(groesste, Math.abs(d));
    if (stufe(a[i]) !== stufe(b[i])) anders++;
  }
  const n = auswahl.length;
  return { mittel: betrag / n, richtung: richtung / n, groesste, andereStufe: (100 * anders) / n };
}
const z1 = (v) => v.toFixed(1).replace(".", ",");
export const alsText = (u) => `Ø ${z1(u.mittel)} min (${u.richtung >= 0 ? "+" : "−"}${z1(Math.abs(u.richtung))}), größte ${Math.round(u.groesste)} min, andere Stufe ${z1(u.andereStufe)} %`;
