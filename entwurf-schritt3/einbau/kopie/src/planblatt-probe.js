// =========================================================================
// PROBE (nur Messung): Zeichen-Code des Prototyps „Gartenplan Prototyp“ als
// Modul – erzeugt von messung/erzeuge-probe.mjs. Nicht von Hand ändern.
// =========================================================================
import rough from "roughjs";
import "@fontsource-variable/caveat";
import "./planblatt-probe.css";
import { planAusGarten, objektBei } from "./plandaten.js";

// Alles in einer eigenen Funktion: Nichts gelangt in den globalen Bereich
// der Seite, und Namen der umgebenden Seite stören die Zeichnung nicht.

// =========================================================================
// 1. Der Garten als Daten – in Metern
// -------------------------------------------------------------------------
// Lokale Meter: x nach Osten, y nach Norden, Ursprung = Südwest-Ecke des
// Grundstücks (Norden ist oben). In der App kämen die Punkte aus UTM
// (EPSG:25832) – die Zeichnung rechnet nur mit Metern und einer „Ansicht“.
//
// Jedes Objekt hat wie in der App einen Typ und eine Art:
//   Fläche  { art: "flaeche", coords: Ring }
//   Kreis   { art: "kreis", center, radius }   (Bäume, Gräser)
//   Linie   { art: "linie", coords }           (Hecke, Lichtband, Tür)
//   Punkt   { art: "punkt", coords }           (Leuchten)
// dazu Angaben wie name, pflanze, hoehe – und ein Etikett (wo die
// Beschriftung steht). Die Lage stammt aus der Handskizze (1 px ≈ 2 cm).
// =========================================================================

// Rechteck aus zwei Ecken (links unten, rechts oben)
const R = (x1, y1, x2, y2) => [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];

let GARTEN = {
  name: "Garten nach der Handskizze",
  grundstueck: [[0, 0], [10.15, 0], [8.65, 11], [0, 11]],
  objekte: [
    // --- Belag und Rasen -------------------------------------------------
    { id: "platten", typ: "terrasse", art: "flaeche", name: "Platten", belag: "Platten 80 × 40 cm",
      coords: R(0, 6.36, 5.15, 11), etikett: { lage: "innen", bei: [2.62, 8.6] } },
    { id: "rasen", typ: "rasen", art: "flaeche", name: "Rasen",
      coords: R(2.85, 1.5, 8.05, 6.36), etikett: { lage: "innen", bei: [5.45, 4.05] } },
    { id: "weg", typ: "weg", art: "flaeche", name: "Weg", belag: "Splitt",
      coords: R(1.1, 0, 1.7, 6.36), etikett: { lage: "innen", bei: [1.42, 5.62], klein: true } },

    // --- Beete ----------------------------------------------------------
    { id: "schattenbeet", typ: "beet", art: "flaeche", name: "Schattenstauden", standort: "schatten",
      pflanzen: ["Hosta", "Farn", "Rodgersia", "Hakonechloa"], coords: R(5.3, 6.36, 8.05, 10.45),
      etikett: { lage: "frei", text: "Schattenstauden\n(Hosta, Farn, Rodgersia,\nHakonechloa)",
                 bei: [5.0, 6.0], anker: [5.75, 6.75] } },
    { id: "hochbeet-west", typ: "hochbeet", art: "flaeche", name: "Hochbeet", hoehe: 0.45,
      standort: "sonne", pflanzen: ["Echinacea", "Gaura", "Euphorbia"], coords: R(0, 0, 1.1, 6.36),
      etikett: { lage: "links", text: "Hochbeet\n+0,45 m", anker: [0.62, 2.02] } },
    { id: "hochbeet-ost", typ: "hochbeet", art: "flaeche", name: "Hochbeet", hoehe: 0.45,
      standort: "sonne", pflanzen: ["Echinacea", "Gaura", "Euphorbia"], coords: R(1.7, 0, 2.8, 6.36),
      etikett: { lage: "frei", text: "Sonnen-\nStauden\n(Echinacea,\nGaura,\nEuphorbia)",
                 bei: [3.12, 5.05], anker: [2.42, 4.4] } },
    { id: "stauden-hoch", typ: "beet", art: "flaeche", name: "Stauden hoch", standort: "hoch",
      pflanzen: ["Kerzenknöterich"], hoehe: 1.2, coords: R(2.85, 0.05, 8.55, 0.95),
      etikett: [
        { lage: "unten", text: "Stauden\nhoch", anker: [3.3, 0.5] },
        { lage: "unten", text: "Stauden hoch\nz. B. Kerzenknöterich", anker: [8.0, 0.5] },
      ] },

    // --- Wasser, Bauten, Möbel ---------------------------------------------
    { id: "wasser", typ: "wasserbecken", art: "flaeche", name: "Wasser", tiefe: 0.4,
      coords: R(0.85, 7.2, 4.65, 8.25), etikett: { lage: "innen" } },
    { id: "gartenhaus", typ: "gartenhaus", art: "flaeche", name: "Gartenhaus", dach: "walm",
      coords: R(0, 8.78, 1.7, 11), etikett: { lage: "links", text: "Garten-\nhaus", anker: [0.35, 9.82] } },
    { id: "holzlager", typ: "holzlager", art: "flaeche", name: "Holzlager",
      coords: R(1.75, 10.72, 4.7, 11), etikett: { lage: "oben", anker: [3.6, 10.86] } },
    { id: "bank", typ: "bank", art: "flaeche", name: "Bank", material: "Holz",
      coords: R(4.38, 0.98, 6.48, 1.5), etikett: { lage: "unten", anker: [5.6, 1.2] } },
    { id: "tuer", typ: "tuer", art: "linie", name: "Tür (Haus)", coords: [[0, 7.62], [0, 8.3]] },
    { id: "lichtband", typ: "lichtband", art: "linie", name: "Lichtband", breite: 0.09,
      coords: [[1.15, 0.06], [1.15, 6.3]], etikett: { lage: "unten", anker: [1.15, 0.25] } },

    // --- Hecken (Mittellinie, Breite, Höhe) --------------------------------
    // enden: "gerade" (stößt an etwas an) oder "rund" (frei auslaufend)
    { id: "hecke-nord", typ: "hecke", art: "linie", name: "Hecke", hoehe: 1.6, breite: 0.55,
      coords: [[5.3, 10.73], [8.3, 10.73]], enden: ["gerade", "rund"],
      etikett: { lage: "rechts", text: "Hecke 1,60 m hoch", anker: [8.4, 10.8] } },
    { id: "hecke-sued-west", typ: "hecke", art: "linie", name: "Hecke", hoehe: 0.5, breite: 0.46,
      coords: [[2.88, 1.24], [4.33, 1.24]], enden: ["gerade", "gerade"] },
    { id: "hecke-sued-ost", typ: "hecke", art: "linie", name: "Hecke", hoehe: 0.5, breite: 0.46,
      coords: [[6.53, 1.24], [8.03, 1.24]], enden: ["gerade", "gerade"],
      etikett: { lage: "unten", text: "Hecke 0,50 m", anker: [7.0, 1.24] } },

    // --- Sträucher als Fläche: die Zeichnung verteilt die Büsche selbst -----
    { id: "straeucher", typ: "strauchgruppe", art: "flaeche", name: "Freiwachsende Sträucher",
      immergruen: true, coords: [[7.55, 10.42], [8.62, 10.42], [9.89, 1.55], [8.08, 1.55], [8.08, 6.4], [7.7, 7.4]],
      etikett: { lage: "rechts", text: "Freiwachsende\nSträucher\n(immergrün!)", anker: [9.0, 5.2] } },

    // --- Bäume (Kreis: Mittelpunkt + Kronenradius) ------------------------
    { id: "dachbaum-1", typ: "baum", art: "kreis", form: "dach", name: "Dachbaum", center: [2.58, 10.08],
      radius: 0.56, licht: true, gruppe: "dachbaeume",
      etikett: { lage: "frei", text: "2 × Dachbäume", bei: [3.24, 9.25], ausrichtung: "mitte" } },
    { id: "dachbaum-2", typ: "baum", art: "kreis", form: "dach", name: "Dachbaum", center: [3.86, 10.08],
      radius: 0.56, licht: true, gruppe: "dachbaeume" },
    ...[[0.55, 5.35], [0.55, 3.25], [0.55, 1.15], [2.25, 5.35], [2.25, 3.25], [2.25, 1.15]].map((c, i) => ({
      id: "kugelbaum-" + (i + 1), typ: "baum", art: "kreis", form: "kugel", name: "Kugelbaum",
      pflanze: "Kugel-Amberbaum", alternative: "portugiesischer Kirschlorbeer", center: c, radius: 0.48,
      gruppe: "kugelbaeume",
      etikett: i === 0 ? { lage: "links", text: "6 × Kugel-\nAmberbäume\n(o. portug. Kirschlorbeer)", anker: [0.5, 5.42] } : undefined,
    })),
    { id: "koelreuteria", typ: "baum", art: "kreis", form: "solitaer", name: "Koelreuteria",
      pflanze: "Koelreuteria (Blasenbaum)", center: [7.0, 8.38], radius: 1.3, licht: true,
      etikett: [
        { lage: "rechts", text: "Koelreuteria", anker: [7.9, 9.05] },
        { lage: "frei", text: "Licht", bei: [7.22, 8.47], klein: true },
      ] },
    { id: "trauerulme", typ: "baum", art: "kreis", form: "haenge", name: "Trauerulme", pflanze: "Trauerulme",
      center: [9.2, 0.85], radius: 0.82, etikett: { lage: "rechts", text: "Trauer-\nulme", anker: [9.7, 0.95] } },

    // --- Gräser (je Horst ein Kreis) -----------------------------------------
    ...[4.05, 4.62, 5.2, 5.76, 6.32].map((x, i) => ({
      id: "gras-" + (i + 1), typ: "gras", art: "kreis", name: "Gras", center: [x, 0.5], radius: 0.29,
      gruppe: "graeser", etikett: i === 1 ? { lage: "unten", text: "Gräser", anker: [4.62, 0.42] } : undefined,
    })),

    // --- Licht --------------------------------------------------------------------
    { id: "licht-1", typ: "licht", art: "punkt", variante: "fassade", name: "Leuchte", coords: [0.05, 4.3],
      gruppe: "fassadenlicht", etikett: { lage: "links", text: "Licht\nan Fassade", anker: [0.12, 4.3] } },
    { id: "licht-2", typ: "licht", art: "punkt", variante: "fassade", name: "Leuchte", coords: [0.05, 2.2],
      gruppe: "fassadenlicht" },
  ],
};

// =========================================================================
// 2. Hilfen: Zufall, Geometrie, Umrisse
// =========================================================================

// Zufall mit festem Startwert: Jedes Objekt bekommt seinen eigenen, aus
// seiner id abgeleiteten Zufall. So sieht die Zeichnung bei jedem Laden
// gleich aus – nichts „zittert“ beim Umschalten oder Verschieben anderer
// Objekte (wichtig für die App).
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
function streuwert(text) {
  let h = 2166136261;
  for (const z of String(text)) { h ^= z.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
const zwischen = (zz, a, b) => a + (b - a) * zz();
const f1 = (v) => Math.round(v * 10) / 10; // Zahlen in Pfaden kurz halten

// Fläche (Gaußsche Trapezformel) und Mittelpunkt eines Rings
function flaecheVon(ring) {
  let s = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i], [x2, y2] = ring[(i + 1) % ring.length];
    s += x1 * y2 - x2 * y1;
  }
  return Math.abs(s) / 2;
}
const mitteVon = (ring) => [
  ring.reduce((s, p) => s + p[0], 0) / ring.length,
  ring.reduce((s, p) => s + p[1], 0) / ring.length,
];
function umrissVon(ring) {
  const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]);
  return { x1: Math.min(...xs), y1: Math.min(...ys), x2: Math.max(...xs), y2: Math.max(...ys) };
}
// Liegt der Punkt im Ring? (Strahl-Methode)
function imRing([x, y], ring) {
  let drin = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) drin = !drin;
  }
  return drin;
}
// Abstand eines Punkts zu einer Strecke bzw. Punktfolge
function abstandStrecke([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
function abstandLinie(p, pkte, geschlossen = false) {
  let d = Infinity;
  const n = pkte.length;
  for (let i = 0; i < (geschlossen ? n : n - 1); i++) d = Math.min(d, abstandStrecke(p, pkte[i], pkte[(i + 1) % n]));
  return d;
}
const laengeVon = (pkte) => pkte.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pkte[i][0], p[1] - pkte[i][1]), 0);

// Punkte locker verstreut (mit Mindestabstand) in einem Ring – für
// Stauden-Tupfen, Kies, Rasenstriche. Rechnet in Bildpunkten.
function streuePunkte(ring, abstand, zz, versuche = 3000, randAbstand = 0) {
  const u = umrissVon(ring), pkte = [], a2 = abstand * abstand;
  for (let v = 0; v < versuche; v++) {
    const p = [zwischen(zz, u.x1, u.x2), zwischen(zz, u.y1, u.y2)];
    if (!imRing(p, ring)) continue;
    if (randAbstand && abstandLinie(p, ring, true) < randAbstand) continue;
    if (pkte.some((q) => (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 < a2)) continue;
    pkte.push(p);
  }
  return pkte;
}

// Pfad-Text aus Punkten
const pfadAus = (pkte, zu = true) =>
  pkte.map((p, i) => (i ? "L" : "M") + f1(p[0]) + " " + f1(p[1])).join("") + (zu ? "Z" : "");
const kreisPfad = (cx, cy, r) =>
  `M${f1(cx - r)} ${f1(cy)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0Z`;

// „Wolken“-Kreis: ein Umriss aus kleinen Bögen – Baumkrone, Strauch.
// buckel = Zahl der Bögen, tiefe = wie stark sie sich wölben (Anteil von r).
function wolkenKreis(cx, cy, r, zz, { buckel = 10, tiefe = 0.09, unruhe = 0.6 } = {}) {
  const n = buckel, schritt = (2 * Math.PI) / n, start = zz() * 2 * Math.PI, pkte = [];
  for (let i = 0; i < n; i++) {
    const w = start + (i + (zz() - 0.5) * unruhe * 0.5) * schritt;
    const rr = r * (1 - tiefe * zwischen(zz, 0.55, 1.05));
    pkte.push([cx + rr * Math.cos(w), cy + rr * Math.sin(w), w]);
  }
  let d = `M${f1(pkte[0][0])} ${f1(pkte[0][1])}`;
  for (let i = 0; i < n; i++) {
    const a = pkte[i], b = pkte[(i + 1) % n];
    let wb = b[2];
    if (wb < a[2]) wb += 2 * Math.PI;
    const wm = (a[2] + wb) / 2, rk = r * (1 + tiefe * zwischen(zz, 0.5, 1.2));
    d += `Q${f1(cx + rk * Math.cos(wm))} ${f1(cy + rk * Math.sin(wm))} ${f1(b[0])} ${f1(b[1])}`;
  }
  return d + "Z";
}

// Umriss mit Buckeln entlang einer Punktfolge (immer links der Laufrichtung
// nach außen gewölbt). Liefert nur die „Q …“-Stücke ab dem ersten Punkt.
function buckelStuecke(pkte, amp, schritt, zz) {
  let d = "";
  for (let i = 0; i < pkte.length - 1; i++) {
    const [ax, ay] = pkte[i], [bx, by] = pkte[i + 1];
    const l = Math.hypot(bx - ax, by - ay) || 1, m = Math.max(1, Math.round(l / schritt));
    const nx = (by - ay) / l, ny = -(bx - ax) / l; // links der Laufrichtung (Bild: y nach unten)
    for (let k = 0; k < m; k++) {
      const u = [ax + ((bx - ax) * k) / m, ay + ((by - ay) * k) / m];
      const v = [ax + ((bx - ax) * (k + 1)) / m, ay + ((by - ay) * (k + 1)) / m];
      const h = amp * zwischen(zz, 0.6, 1.4);
      d += `Q${f1((u[0] + v[0]) / 2 + nx * h)} ${f1((u[1] + v[1]) / 2 + ny * h)} ${f1(v[0])} ${f1(v[1])}`;
    }
  }
  return d;
}
// Ring mit Buckeln (z. B. Rand einer Pflanzfläche, Dachbaum-Krone)
function wolkenRing(ring, amp, schritt, zz) {
  const pkte = [...ring, ring[0]];
  // Umlaufsinn so wählen, dass die Buckel nach außen zeigen
  let s = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i], [x2, y2] = ring[(i + 1) % ring.length];
    s += x1 * y2 - x2 * y1;
  }
  // Im Bild (y nach unten) heißt s > 0: im Uhrzeigersinn – dann liegt
  // „außen“ links der Laufrichtung, so wie buckelStuecke es braucht.
  const folge = s > 0 ? pkte : pkte.slice().reverse();
  return `M${f1(folge[0][0])} ${f1(folge[0][1])}` + buckelStuecke(folge, amp, schritt, zz) + "Z";
}
// Ring nach innen versetzen (nur für einfache, konvexe Ringe wie Rechtecke)
function einruecken(ring, abstand) {
  const [mx, my] = mitteVon(ring);
  const u = umrissVon(ring);
  const sx = (u.x2 - u.x1 - 2 * abstand) / (u.x2 - u.x1), sy = (u.y2 - u.y1 - 2 * abstand) / (u.y2 - u.y1);
  return ring.map(([x, y]) => [mx + (x - mx) * sx, my + (y - my) * sy]);
}

// Hecke: Band um eine Mittellinie, Ränder mit Buckeln. Jedes Ende ist
// „rund“ (läuft frei aus) oder „gerade“ (stößt an Bank, Beet, Belag).
function heckenUmriss(pkte, breite, zz, { amp = 2, schritt = 14, enden = ["rund", "rund"] } = {}) {
  const h = breite / 2, n = pkte.length;
  const richtung = (i) => {
    const a = pkte[Math.max(0, i - 1)], b = pkte[Math.min(n - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  const links = pkte.map((p, i) => { const [dx, dy] = richtung(i); return [p[0] + dy * h, p[1] - dx * h]; });
  const rechts = pkte.map((p, i) => { const [dx, dy] = richtung(i); return [p[0] - dy * h, p[1] + dx * h]; });
  // Kappe: Halbkreis um den Endpunkt aus drei Buckeln, im Uhrzeigersinn
  // (im Bild wachsen die Winkel im Uhrzeigersinn, weil y nach unten zeigt).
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
  // Reihenfolge im Uhrzeigersinn: linke Seite vorwärts, Endkappe, rechte
  // Seite rückwärts, Anfangskappe – so zeigen alle Buckel nach außen.
  const ende = (art, p, von, nach) => (art === "gerade" ? buckelStuecke([von, nach], amp * 0.6, schritt, zz) : kappe(p, von, nach));
  return (
    `M${f1(links[0][0])} ${f1(links[0][1])}` +
    buckelStuecke(links, amp, schritt, zz) +
    ende(enden[1], pkte[n - 1], links[n - 1], rechts[n - 1]) +
    buckelStuecke(rechts.slice().reverse(), amp, schritt, zz) +
    ende(enden[0], pkte[0], rechts[0], links[0]) +
    "Z"
  );
}

// =========================================================================
// 3. Ansicht: Meter → Bildpunkte im SVG
// -------------------------------------------------------------------------
// massstab = Bildpunkte je Meter, ursprung = wo die Südwest-Ecke liegt.
// In der App käme hier noch eine Drehung dazu (Norden muss nicht oben sein).
// =========================================================================
function macheAnsicht(ursprung, massstab) {
  return {
    massstab,
    p: ([x, y]) => [ursprung[0] + x * massstab, ursprung[1] - y * massstab],
    m: (meter) => meter * massstab,
    zuMeter: ([sx, sy]) => [(sx - ursprung[0]) / massstab, (ursprung[1] - sy) / massstab],
  };
}
// =========================================================================
// 4. Farben und der „Stift“
// -------------------------------------------------------------------------
// Alle Symbole zeichnen über einen Stift mit wenigen Befehlen (form, linie,
// kurve, aussparung, beschnitt). Es gibt ihn in zwei Ausführungen:
//   Skizze  rough.js: wackelige Striche, Schraffur wie Buntstift
//   Sauber  glatte SVG-Formen, flächige Farbe
// Die Symbole selbst wissen nicht, welcher Stil gerade gilt.
// =========================================================================
const NS = "http://www.w3.org/2000/svg";
const FARBE = {
  papier: "#f5efe0", papierSauber: "#fbfaf7",
  graphit: "#3e3b37", graphitHell: "#7a756d", tinte: "#3a3734",
  rasen: "#b5d36b", rasenStrich: "#86ad45",
  blattHell: "#a6cf62", blatt: "#74aa45", blattDunkel: "#3d7431", blattTief: "#2d5a27",
  immergruen: "#76aa4a", immergruenDunkel: "#3c7130",
  schatten: "#a9cb74", schattenDunkel: "#4c8743",
  hecke: "#5c9a3f", heckeDunkel: "#2c5a26",
  platten: "#dcc69a", plattenGrau: "#bdb4a2", fuge: "#9c917e",
  weg: "#c79a5e", wegDunkel: "#946a3a",
  holz: "#a0704a", holzDunkel: "#6f4a2c", holzHell: "#c49a6c",
  dach: "#a28f8b", dachDunkel: "#7d6560", dachHell: "#c2b7b1", dachLinie: "#5a3c36",
  wasser: "#a3c7e6", wasserDunkel: "#5f92c6",
  wand: "#bdb5a8",
  licht: "#f0bd1e", lichtKern: "#f6d65a",
  bluete: { Echinacea: "#c7609a", Gaura: "#e7a9c9", Euphorbia: "#c4cf47", Kerzenknöterich: "#c23f5e" },
};

const el = (name, attrs = {}) => {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) e.setAttribute(k, v);
  return e;
};

function macheStift(stil, svg, defs) {
  const skizze = stil === "skizze";
  const rc = skizze ? rough.svg(svg) : null;
  let zaehler = 0;

  // rough.js liefert ein <g> mit Pfaden – runde Strichenden wirken wie Stift
  const rund = (g) => {
    for (const p of g.querySelectorAll("path")) {
      p.setAttribute("stroke-linecap", "round");
      p.setAttribute("stroke-linejoin", "round");
    }
    return g;
  };
  // Schraffur-/Flächen-Einstellungen in rough.js-Optionen übersetzen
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
    stil, skizze,

    // Eine Form (SVG-Pfad) mit Füllung und/oder Umriss.
    // o: fuellung, deckkraft, winkel, abstand, gewicht – strich, staerke,
    //    strichDeckkraft – rau, biegung, seed, einfach, flaechig, sauberDeckkraft
    form(d, o = {}) {
      const g = el("g");
      if (skizze) {
        if (o.fuellung) {
          const fuell = rund(rc.path(d, fuellOptionen(o)));
          fuell.setAttribute("opacity", o.deckkraft ?? 0.6);
          g.append(fuell);
        }
        if (o.strich) {
          const linie = rund(rc.path(d, strichOptionen(o)));
          linie.setAttribute("opacity", o.strichDeckkraft ?? 0.85);
          g.append(linie);
        }
      } else {
        if (o.fuellung) {
          g.append(el("path", { d, fill: o.fuellung, stroke: "none",
            "fill-opacity": o.sauberDeckkraft ?? Math.min(1, (o.deckkraft ?? 0.6) + 0.3) }));
        }
        if (o.strich) {
          g.append(el("path", { d, fill: "none", stroke: o.strich, "stroke-width": (o.staerke ?? 1) * 0.85,
            "stroke-opacity": o.strichDeckkraft ?? 0.85, "stroke-linejoin": "round", "stroke-linecap": "round" }));
        }
      }
      return g;
    },

    // Offene Punktfolge (gerade Stücke) bzw. weiche Kurve durch die Punkte
    linie(pkte, o = {}) {
      if (skizze) {
        const g = rund(pkte.length === 2
          ? rc.line(pkte[0][0], pkte[0][1], pkte[1][0], pkte[1][1], strichOptionen(o))
          : rc.linearPath(pkte, strichOptionen(o)));
        g.setAttribute("opacity", o.strichDeckkraft ?? 0.85);
        return g;
      }
      return el("path", { d: pfadAus(pkte, false), fill: "none", stroke: o.strich, "stroke-width": (o.staerke ?? 1) * 0.85,
        "stroke-opacity": o.strichDeckkraft ?? 0.85, "stroke-linecap": "round", "stroke-linejoin": "round" });
    },
    kurve(pkte, o = {}) {
      if (skizze) {
        const g = rund(rc.curve(pkte, strichOptionen(o)));
        g.setAttribute("opacity", o.strichDeckkraft ?? 0.85);
        return g;
      }
      // Glatte Kurve: Catmull-Rom als Bézier
      let d = `M${f1(pkte[0][0])} ${f1(pkte[0][1])}`;
      for (let i = 0; i < pkte.length - 1; i++) {
        const p0 = pkte[Math.max(0, i - 1)], p1 = pkte[i], p2 = pkte[i + 1], p3 = pkte[Math.min(pkte.length - 1, i + 2)];
        d += `C${f1(p1[0] + (p2[0] - p0[0]) / 6)} ${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)} ${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])} ${f1(p2[1])}`;
      }
      return el("path", { d, fill: "none", stroke: o.strich, "stroke-width": (o.staerke ?? 1) * 0.85,
        "stroke-opacity": o.strichDeckkraft ?? 0.85, "stroke-linecap": "round" });
    },

    // Kleiner Punkt (Stamm, Leuchte, Tupfen) – immer glatt, nur Farbe
    punkt(x, y, r, farbe, deckkraft = 1) {
      return el("circle", { cx: f1(x), cy: f1(y), r, fill: farbe, "fill-opacity": deckkraft });
    },

    // Aussparung: deckt Darunterliegendes ab (wie ein Zeichner, der eine
    // Fläche frei lässt). Im Skizzenstil weiß – die ganze Farbebene wird
    // mit dem Papier multipliziert, Weiß wird so zu Papier.
    aussparung(d) {
      return el("path", { d, fill: skizze ? "#fff" : FARBE.papierSauber, stroke: "none" });
    },

    // Beschnitt: Inhalt nur innerhalb eines Pfads zeigen (z. B. Schatten
    // einer Krone). evenodd = Löcher (zweiter Teilpfad) werden ausgespart.
    beschnitt(d, evenodd = false) {
      const id = "b" + stil[0] + ++zaehler;
      const cp = el("clipPath", { id });
      cp.append(el("path", { d, "clip-rule": evenodd ? "evenodd" : "nonzero" }));
      defs.append(cp);
      return el("g", { "clip-path": `url(#${id})` });
    },
  };
}

// Papier-Körnung und Buntstift-Filter (nur im Skizzenstil). Sie wirken auf
// dem ganzen sichtbaren Blatt: rahmen = [x, y, Breite, Höhe] (siehe LAGE).
function legeFilterAn(defs, [rx, ry, rb, rh]) {
  const bereich = `x="${rx}" y="${ry}" width="${rb}" height="${rh}" filterUnits="userSpaceOnUse"`;
  defs.insertAdjacentHTML("beforeend", `
    <filter id="papierFaser" ${bereich}>
      <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="3" seed="11" result="fein"/>
      <feColorMatrix in="fein" type="matrix" result="flecken"
        values="0 0 0 0 0.42  0 0 0 0 0.36  0 0 0 0 0.26  1.6 0 0 0 -0.78"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.006" numOctaves="2" seed="3" result="grob"/>
      <feColorMatrix in="grob" type="matrix" result="wolken"
        values="0 0 0 0 0.55  0 0 0 0 0.45  0 0 0 0 0.3  0.5 0 0 0 -0.2"/>
      <feMerge><feMergeNode in="wolken"/><feMergeNode in="flecken"/></feMerge>
    </filter>
    <filter id="buntstift" ${bereich}
            color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="korn"/>
      <feColorMatrix in="korn" type="matrix" result="maske"
        values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3.4 0 0 0 -0.85"/>
      <feComposite in="SourceGraphic" in2="maske" operator="in" result="gekoernt"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="9" result="welle"/>
      <feDisplacementMap in="gekoernt" in2="welle" scale="2.2" xChannelSelector="R" yChannelSelector="G"/>
    </filter>`);
}
// =========================================================================
// 5. Symbole – je Objekt-Typ eine Funktion
// -------------------------------------------------------------------------
// Jede Symbol-Funktion bekommt das Objekt (in Metern) und den Kontext z:
//   z.stift  der Stift (Skizze oder Sauber)
//   z.a      die Ansicht (Meter → Bildpunkte)
//   z.zz     der eigene Zufall des Objekts
//   z.n()    der nächste Startwert für rough.js
// und gibt ein <g> zurück. Was oben liegt, regelt RANG (ganz unten).
// =========================================================================
const ringPx = (o, a) => o.coords.map(a.p);

// Viele kleine Striche als EIN Pfad (schnell; wirkt im Skizzenstil durch
// den Buntstift-Filter trotzdem gezeichnet)
const strichPfad = (d, farbe, staerke, deckkraft) =>
  el("path", { d, fill: "none", stroke: farbe, "stroke-width": staerke, "stroke-opacity": deckkraft,
    "stroke-linecap": "round", "stroke-linejoin": "round" });

function symbolRasen(o, z) {
  const { stift: s, a, zz } = z, ring = ringPx(o, a), d = pfadAus(ring), g = el("g");
  g.append(s.form(d, { fuellung: FARBE.rasen, deckkraft: 0.28, winkel: -32, abstand: 6, gewicht: 1.1, rau: 1.6, seed: z.n(), sauberDeckkraft: 0.5 }));
  // Lockere, kurze Schrägstriche – so wie im Bild der Rasen „angehaucht“ ist
  const striche = s.beschnitt(d);
  for (const [x, y] of streuePunkte(ring, a.m(0.42), zz, 2000)) {
    const l = a.m(zwischen(zz, 0.25, 0.7)) / 2, w = ((-32 + zwischen(zz, -7, 7)) * Math.PI) / 180;
    striche.append(s.linie([[x - Math.cos(w) * l, y - Math.sin(w) * l], [x + Math.cos(w) * l, y + Math.sin(w) * l]],
      { strich: FARBE.rasenStrich, staerke: zwischen(zz, 0.8, 1.7), strichDeckkraft: zwischen(zz, 0.2, 0.52), rau: 0.7, biegung: 2, seed: z.n() }));
  }
  g.append(striche);
  g.append(s.form(d, { strich: FARBE.graphit, staerke: 0.8, strichDeckkraft: 0.4, rau: 0.8, seed: z.n() }));
  return g;
}

function symbolPlatten(o, z) {
  const { stift: s, a } = z, ring = ringPx(o, a), d = pfadAus(ring), g = el("g");
  g.append(s.form(d, { fuellung: FARBE.platten, deckkraft: 0.46, winkel: -50, abstand: 3.6, gewicht: 1.2, rau: 1.3, seed: z.n(), sauberDeckkraft: 0.75 }));
  g.append(s.form(d, { fuellung: FARBE.plattenGrau, deckkraft: 0.26, winkel: 36, abstand: 6.5, gewicht: 1, rau: 1.3, seed: z.n(), sauberDeckkraft: 0.12 }));
  // Fugen: Platten 80 × 40 cm im Läuferverband
  const u = umrissVon(o.coords), b = 0.8, h = 0.4;
  let dF = "";
  for (let y = u.y1, reihe = 0; y < u.y2 - 0.01; y += h, reihe++) {
    const [lx, ly] = a.p([u.x1, y]), [rx] = a.p([u.x2, y]);
    if (y > u.y1) dF += `M${f1(lx)} ${f1(ly)}H${f1(rx)}`;
    for (let x = u.x1 + (reihe % 2 ? b / 2 : b); x < u.x2 - 0.05; x += b) {
      const [px, py] = a.p([x, y]), [, qy] = a.p([x, Math.min(y + h, u.y2)]);
      dF += `M${f1(px)} ${f1(py)}V${f1(qy)}`;
    }
  }
  const fugen = s.beschnitt(d);
  fugen.append(strichPfad(dF, FARBE.fuge, 0.7, s.skizze ? 0.38 : 0.3));
  g.append(fugen);
  g.append(s.form(d, { strich: FARBE.graphit, staerke: 1, strichDeckkraft: 0.6, rau: 0.8, seed: z.n() }));
  return g;
}

function symbolWeg(o, z) {
  const { stift: s, a, zz } = z, ring = ringPx(o, a), d = pfadAus(ring), g = el("g");
  g.append(s.form(d, { fuellung: FARBE.weg, deckkraft: 0.62, winkel: 82, abstand: 2.8, gewicht: 1.3, rau: 1.2, seed: z.n(), sauberDeckkraft: 0.7 }));
  // Splitt: feine dunkle Körner
  let dK = "";
  for (const [x, y] of streuePunkte(ring, a.m(0.075), zz, 2600)) {
    const r = zwischen(zz, 0.35, 0.8);
    dK += `M${f1(x - r)} ${f1(y)}h${f1(2 * r)}`;
  }
  g.append(strichPfad(dK, FARBE.wegDunkel, 1.3, 0.5));
  g.append(s.form(d, { strich: FARBE.graphit, staerke: 0.9, strichDeckkraft: 0.55, rau: 0.8, seed: z.n() }));
  return g;
}

// Stauden-Tupfen: je nach Standort andere kleine Zeichen, dazu Blüten-
// punkte in den Farben der genannten Pflanzen (wo bekannt).
function staudenTupfen(ring, standort, pflanzen, z) {
  const { a, zz } = z, g = el("g");
  const abstand = a.m(standort === "schatten" ? 0.3 : standort === "hoch" ? 0.2 : 0.23);
  const pkte = streuePunkte(ring, abstand, zz, 2600, a.m(0.06));
  const farben = (pflanzen || []).map((n) => FARBE.bluete[n]).filter(Boolean);
  const dunkel = standort === "schatten" ? FARBE.schattenDunkel : FARBE.blattDunkel;
  let dS = "";
  const blueten = [];
  for (const [x, y] of pkte) {
    const r = a.m(zwischen(zz, 0.05, 0.085));
    if (standort === "schatten") {
      // Blattrosette (Hosta, Farn): kleiner Kreis mit Blattstrichen
      dS += kreisPfad(x, y, r * 0.75);
      for (let k = 0; k < 4; k++) {
        const w = zz() * 2 * Math.PI;
        dS += `M${f1(x + Math.cos(w) * r)} ${f1(y + Math.sin(w) * r)}l${f1(Math.cos(w) * r * 0.9)} ${f1(Math.sin(w) * r * 0.9)}`;
      }
    } else if (standort === "hoch") {
      // Kerzen (Knöterich): kurzer, leicht schräger Strich
      dS += `M${f1(x)} ${f1(y + r)}l${f1(zwischen(zz, -1, 1))} ${f1(-2 * r)}`;
      if (farben.length && zz() < 0.55) blueten.push([x + zwischen(zz, -1, 1), y - r, farben[0]]);
    } else {
      // Sonnenstauden: kleiner Bogen
      const w = zz() * 2 * Math.PI;
      dS += `M${f1(x + Math.cos(w) * r)} ${f1(y + Math.sin(w) * r)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(x - Math.cos(w) * r)} ${f1(y - Math.sin(w) * r)}`;
      if (farben.length && zz() < 0.5) blueten.push([x + zwischen(zz, -2, 2), y + zwischen(zz, -2, 2), farben[Math.floor(zz() * farben.length)]]);
    }
  }
  // Im sauberen Stil leiser – die Zeichen sollen Struktur geben, nicht Muster
  const skz = z.stift.skizze;
  g.append(strichPfad(dS, dunkel, skz ? 0.9 : 0.8, skz ? 0.55 : 0.3));
  for (const [x, y, farbe] of blueten) g.append(el("circle", { cx: f1(x), cy: f1(y), r: f1(zwischen(zz, 1.2, 2) * (skz ? 1 : 0.85)), fill: farbe, "fill-opacity": skz ? 0.75 : 0.6 }));
  return g;
}

// Bepflanzte Fläche: Buckel-Rand etwas innerhalb der Beetkante, Schraffur
// in zwei Schichten, Tupfen. ringM = Ring in Metern.
function pflanzflaeche(ringM, standort, pflanzen, z, rueck = 0.1) {
  const { stift: s, a, zz } = z, g = el("g");
  const innen = einruecken(ringM, rueck).map(a.p);
  const dW = wolkenRing(innen, a.m(0.05), a.m(0.24), zz);
  const farbe = standort === "schatten" ? FARBE.schatten : FARBE.blattHell;
  const tief = standort === "schatten" ? FARBE.schattenDunkel : FARBE.blatt;
  g.append(s.form(dW, { fuellung: farbe, deckkraft: 0.6, winkel: -38, abstand: 3.4, gewicht: 1.3, rau: 1.4, seed: z.n(), sauberDeckkraft: 0.75 }));
  g.append(s.form(dW, { fuellung: tief, deckkraft: 0.3, winkel: -62, abstand: 5.5, gewicht: 1.1, rau: 1.4, seed: z.n(), sauberDeckkraft: 0.18 }));
  g.append(staudenTupfen(innen, standort, pflanzen, z));
  g.append(s.form(dW, { strich: tief, staerke: 0.8, strichDeckkraft: 0.5, rau: 0.6, einfach: true, seed: z.n() }));
  return g;
}

function symbolBeet(o, z) {
  const { stift: s, a } = z, d = pfadAus(ringPx(o, a)), g = el("g");
  g.append(pflanzflaeche(o.coords, o.standort, o.pflanzen, z));
  g.append(s.form(d, { strich: FARBE.graphit, staerke: 0.9, strichDeckkraft: 0.55, rau: 0.8, seed: z.n() }));
  return g;
}

// Hochbeet: Wand (Doppellinie, hell getönt), darin die Bepflanzung
function symbolHochbeet(o, z) {
  const { stift: s, a } = z, g = el("g"), wand = 0.08;
  const aussen = pfadAus(ringPx(o, a)), innenM = einruecken(o.coords, wand), innen = pfadAus(innenM.map(a.p));
  g.append(s.aussparung(aussen));
  const wandG = s.beschnitt(aussen + innen, true);
  wandG.append(s.form(aussen, { fuellung: FARBE.wand, deckkraft: 0.55, winkel: 15, abstand: 2.2, gewicht: 1, rau: 0.8, seed: z.n(), sauberDeckkraft: 0.7 }));
  g.append(wandG);
  g.append(pflanzflaeche(innenM, o.standort, o.pflanzen, z, 0.05));
  g.append(s.form(aussen, { strich: FARBE.graphit, staerke: 1.25, strichDeckkraft: 0.85, rau: 0.8, seed: z.n() }));
  g.append(s.form(innen, { strich: FARBE.graphit, staerke: 0.75, strichDeckkraft: 0.6, rau: 0.6, seed: z.n() }));
  return g;
}

function symbolWasser(o, z) {
  const { stift: s, a } = z, g = el("g");
  const aussen = pfadAus(ringPx(o, a)), innenPx = einruecken(o.coords, 0.09).map(a.p), innen = pfadAus(innenPx);
  g.append(s.aussparung(aussen));
  // Einfassung
  const rand = s.beschnitt(aussen + innen, true);
  rand.append(s.form(aussen, { fuellung: FARBE.wand, deckkraft: 0.5, winkel: 20, abstand: 2.4, gewicht: 1, rau: 0.8, seed: z.n(), sauberDeckkraft: 0.6 }));
  g.append(rand);
  // Wasserfläche, dazu ein dunklerer Streifen innen oben und links (Tiefe)
  g.append(s.form(innen, { fuellung: FARBE.wasser, deckkraft: 0.72, winkel: -62, abstand: 2.5, gewicht: 1.2, rau: 1.1, seed: z.n(), sauberDeckkraft: 0.8 }));
  const u = umrissVon(innenPx), t = a.m(0.2);
  const band = [[u.x1, u.y1], [u.x2, u.y1], [u.x2, u.y1 + t], [u.x1 + t, u.y1 + t], [u.x1 + t, u.y2], [u.x1, u.y2]];
  const tiefe = s.beschnitt(innen);
  tiefe.append(s.form(pfadAus(band), { fuellung: FARBE.wasserDunkel, deckkraft: 0.5, winkel: -62, abstand: 2.2, gewicht: 1.2, rau: 1, seed: z.n(), sauberDeckkraft: 0.35 }));
  g.append(tiefe);
  // Wellenkreise an zwei Stellen (wie in der Skizze links und rechts der Schrift)
  for (const anteil of [0.22, 0.76]) {
    const cx = u.x1 + (u.x2 - u.x1) * anteil, cy = (u.y1 + u.y2) / 2;
    for (const r of [2.2, 5, 8.2]) {
      g.append(s.form(kreisPfad(cx, cy, r), { strich: FARBE.graphit, staerke: 0.8, strichDeckkraft: 0.5, rau: 0.6, einfach: true, seed: z.n() }));
    }
  }
  g.append(s.form(aussen, { strich: FARBE.graphit, staerke: 1.3, strichDeckkraft: 0.85, rau: 0.8, seed: z.n() }));
  g.append(s.form(innen, { strich: FARBE.graphit, staerke: 0.8, strichDeckkraft: 0.6, rau: 0.6, seed: z.n() }));
  return g;
}

function symbolLichtband(o, z) {
  const { stift: s, a } = z, pkte = ringPx(o, a), g = el("g");
  g.append(strichPfad(pfadAus(pkte, false), FARBE.lichtKern, a.m(0.3), 0.35)); // Schein
  g.append(s.linie(pkte, { strich: FARBE.licht, staerke: a.m(o.breite || 0.09), strichDeckkraft: 0.95, rau: 0.5, biegung: 0.4, seed: z.n() }));
  return g;
}
// Krone (Baum, Strauch): Grundton mit Glanzlicht oben rechts, Schatten-
// Sichel unten links, Umriss. d = Umriss-Pfad, (cx, cy, r) in Bildpunkten.
function krone(d, cx, cy, r, z, farben) {
  const { stift: s } = z, g = el("g"), k = r * 1.35;
  const kasten = pfadAus([[cx - k, cy - k], [cx + k, cy - k], [cx + k, cy + k], [cx - k, cy + k]]);
  g.append(s.aussparung(d));
  // Skizze: das Glanzlicht bleibt Papier (ausgespart, wie mit dem Stift).
  // Sauber: voller Grundton, darauf ein weicher heller Schein.
  const basis = s.skizze ? s.beschnitt(d + kreisPfad(cx + 0.34 * r, cy - 0.34 * r, r * 0.36), true) : s.beschnitt(d);
  basis.append(s.form(kasten, { fuellung: farben.hell, deckkraft: 0.62, winkel: -48, abstand: 3, gewicht: 1.3, rau: 1.2, seed: z.n(), sauberDeckkraft: 0.88 }));
  if (!s.skizze) basis.append(el("circle", { cx: f1(cx + 0.3 * r), cy: f1(cy - 0.3 * r), r: f1(r * 0.55), fill: "url(#glanz)" }));
  g.append(basis);
  const innen = s.beschnitt(d), sichel = s.beschnitt(kasten + kreisPfad(cx + 0.3 * r, cy - 0.3 * r, r * 0.9), true);
  sichel.append(s.form(kasten, { fuellung: farben.dunkel, deckkraft: 0.6, winkel: -60, abstand: 2.3, gewicht: 1.3, rau: 1.2, seed: z.n(), sauberDeckkraft: 0.7 }));
  innen.append(sichel);
  g.append(innen);
  g.append(s.form(d, { strich: FARBE.graphit, staerke: 0.95, strichDeckkraft: 0.82, rau: 0.9, seed: z.n() }));
  return g;
}

// Leuchte: Strahlen um einen Punkt (halb = an einer Wand, Strahlen nach Osten)
function stern(cx, cy, r, z, halb = false) {
  const { stift: s } = z, g = el("g");
  g.append(el("circle", { cx: f1(cx), cy: f1(cy), r: f1(r * 1.5), fill: "url(#schein)" }));
  const n = halb ? 5 : 8;
  for (let k = 0; k < n; k++) {
    const w = halb ? -Math.PI / 2 + ((k + 0.5) * Math.PI) / n : (k / n) * 2 * Math.PI + 0.3;
    const l = (k % 2 ? 0.7 : 1) * r;
    g.append(s.linie([[cx + Math.cos(w) * r * 0.2, cy + Math.sin(w) * r * 0.2], [cx + Math.cos(w) * l, cy + Math.sin(w) * l]],
      { strich: FARBE.licht, staerke: 1.7, strichDeckkraft: 0.95, rau: 0.35, biegung: 0.5, seed: z.n() }));
  }
  g.append(s.punkt(cx, cy, 1.8, FARBE.graphit, 0.95));
  return g;
}

function symbolBaum(o, z) {
  const { stift: s, a, zz } = z, [cx, cy] = a.p(o.center), r = a.m(o.radius), g = el("g");
  if (o.form === "dach") {
    // Dachbaum: flach erzogene, quadratische Krone mit Blattrand; Mitte hell
    const q = [[cx - r, cy - r], [cx + r, cy - r], [cx + r, cy + r], [cx - r, cy + r]];
    const d = wolkenRing(q, a.m(0.065), a.m(0.14), zz);
    g.append(s.aussparung(d));
    const basis = s.skizze ? s.beschnitt(d + kreisPfad(cx, cy, r * 0.42), true) : s.beschnitt(d);
    basis.append(s.form(d, { fuellung: FARBE.blatt, deckkraft: 0.6, winkel: -45, abstand: 2.7, gewicht: 1.3, rau: 1.3, seed: z.n(), sauberDeckkraft: 0.8 }));
    g.append(basis);
    const rand = s.beschnitt(d + kreisPfad(cx + r * 0.25, cy - r * 0.25, r * 0.95), true);
    rand.append(s.form(d, { fuellung: FARBE.blattDunkel, deckkraft: 0.55, winkel: -62, abstand: 2.2, gewicht: 1.3, rau: 1.3, seed: z.n(), sauberDeckkraft: 0.6 }));
    g.append(rand);
    g.append(s.form(d, { strich: FARBE.graphit, staerke: 1.1, strichDeckkraft: 0.85, rau: 0.9, seed: z.n() }));
  } else {
    const varianten = {
      kugel: { buckel: 11, tiefe: 0.065, hell: FARBE.blattHell, dunkel: FARBE.blattDunkel },
      solitaer: { buckel: 19, tiefe: 0.03, hell: FARBE.blattHell, dunkel: FARBE.blattDunkel },
      haenge: { buckel: 15, tiefe: 0.05, hell: "#b7d57c", dunkel: FARBE.blatt },
    };
    const v = varianten[o.form] || varianten.kugel;
    g.append(krone(wolkenKreis(cx, cy, r, zz, { buckel: v.buckel, tiefe: v.tiefe }), cx, cy, r, z, v));
    let dI = "";
    if (o.form === "haenge") {
      // Trauerform: Zweige wie ein Springbrunnen – vom Stamm nach außen,
      // am Ende abwechselnd nach links und rechts überhängend
      for (let k = 0; k < 16; k++) {
        const w = (k / 16) * 2 * Math.PI + zwischen(zz, -0.08, 0.08), r1 = r * 0.14, r2 = r * zwischen(zz, 0.74, 0.88);
        const bug = (k % 2 ? 1 : -1) * zwischen(zz, 0.1, 0.18);
        dI += `M${f1(cx + Math.cos(w) * r1)} ${f1(cy + Math.sin(w) * r1)}Q${f1(cx + Math.cos(w) * r2)} ${f1(cy + Math.sin(w) * r2)} ${f1(cx + Math.cos(w + bug) * r2 * 0.9)} ${f1(cy + Math.sin(w + bug) * r2 * 0.9)}`;
      }
    } else if (s.skizze) {
      // Ein paar Laub-Bögen auf der Schattenseite (nur im Skizzenstil)
      for (let k = 0; k < (o.form === "solitaer" ? 5 : 3); k++) {
        const w = (0.55 + zwischen(zz, -0.28, 0.28)) * Math.PI, e = r * zwischen(zz, 0.45, 0.7), rb = r * zwischen(zz, 0.16, 0.24);
        const mx = cx + Math.cos(w) * e, my = cy + Math.sin(w) * e;
        dI += `M${f1(mx - rb)} ${f1(my)}A${f1(rb)} ${f1(rb)} 0 0 0 ${f1(mx + rb)} ${f1(my)}`;
      }
    }
    g.append(strichPfad(dI, FARBE.graphit, 0.75, 0.4));
  }
  if (o.licht) {
    // Bodenstrahler: im Skizzenstil wird die Mitte ausgespart (hell wie in
    // der Handskizze), im sauberen Stil genügt der gelbe Schein des Sterns.
    if (s.skizze) g.append(el("circle", { cx: f1(cx), cy: f1(cy), r: f1(Math.min(r * 0.5, a.m(0.5))), fill: "#fff", "fill-opacity": 0.85 }));
    g.append(stern(cx, cy, a.m(o.form === "solitaer" ? 0.24 : 0.2), z));
  } else {
    g.append(s.punkt(cx, cy, o.form === "solitaer" ? 2.2 : 1.5, FARBE.graphit, 0.9));
  }
  return g;
}

// Strauchgruppe: Die Fläche wird von selbst mit Büschen gefüllt (Kreise, die
// sich nur wenig überdecken). In der App zeichnet man so nur den Umriss.
function symbolStraeucher(o, z) {
  const { stift: s, a, zz } = z, ring = ringPx(o, a), g = el("g"), u = umrissVon(ring);
  const dW = wolkenRing(ring, a.m(0.05), a.m(0.3), zz);
  g.append(s.form(dW, { fuellung: FARBE.blattHell, deckkraft: 0.42, winkel: -40, abstand: 3.6, gewicht: 1.2, rau: 1.4, seed: z.n(), sauberDeckkraft: 0.5 }));
  // Erst die großen Büsche setzen, dann kleinere in die Lücken
  const busche = [], versuche = 6000;
  for (let v = 0; v < versuche && busche.length < 80; v++) {
    const gross = 0.62 - 0.28 * (v / versuche);
    const r = a.m(zwischen(zz, gross - 0.08, gross)), p = [zwischen(zz, u.x1, u.x2), zwischen(zz, u.y1, u.y2)];
    if (!imRing(p, ring) || abstandLinie(p, ring, true) < r * 0.5) continue;
    if (busche.some((b) => Math.hypot(b[0] - p[0], b[1] - p[1]) < (b[2] + r) * 0.74)) continue;
    busche.push([p[0], p[1], r]);
  }
  busche.sort((b1, b2) => b1[1] - b2[1]); // weiter unten im Bild liegt vorn
  // Zwei Grüntöne im Wechsel – eine Gruppe aus verschiedenen Sträuchern
  const paletten = o.immergruen
    ? [{ hell: FARBE.immergruen, dunkel: FARBE.immergruenDunkel }, { hell: "#8fbd5c", dunkel: "#4a7e38" }]
    : [{ hell: FARBE.blattHell, dunkel: FARBE.blattDunkel }, { hell: "#b9d97a", dunkel: FARBE.blatt }];
  for (const [x, y, r] of busche) {
    const farben = paletten[zz() < 0.5 ? 0 : 1];
    g.append(krone(wolkenKreis(x, y, r, zz, { buckel: 8 + Math.floor(zz() * 4), tiefe: zwischen(zz, 0.1, 0.15) }), x, y, r, z, farben));
  }
  return g;
}

function symbolHecke(o, z) {
  const { stift: s, a, zz } = z, hoch = (o.hoehe || 1) >= 1, g = el("g");
  const d = heckenUmriss(ringPx(o, a), a.m(o.breite || 0.5), zz, { amp: hoch ? 2.3 : 1.7, schritt: a.m(hoch ? 0.26 : 0.2), enden: o.enden });
  g.append(s.aussparung(d));
  g.append(s.form(d, { fuellung: hoch ? FARBE.hecke : FARBE.blatt, deckkraft: 0.66, winkel: -35, abstand: 2.4, gewicht: 1.3, rau: 1.3, seed: z.n(), sauberDeckkraft: 0.85 }));
  g.append(s.form(d, { fuellung: hoch ? FARBE.heckeDunkel : FARBE.blattDunkel, deckkraft: hoch ? 0.42 : 0.3, winkel: -72, abstand: 3.4, gewicht: 1.2, rau: 1.3, seed: z.n(), sauberDeckkraft: 0.28 }));
  g.append(s.form(d, { strich: FARBE.graphit, staerke: 1.1, strichDeckkraft: 0.85, rau: 0.9, seed: z.n() }));
  return g;
}

function symbolGras(o, z) {
  const { stift: s, a, zz } = z, [cx, cy] = a.p(o.center), r = a.m(o.radius), g = el("g");
  g.append(s.form(kreisPfad(cx, cy, r * 0.75), { fuellung: FARBE.blattHell, deckkraft: 0.4, winkel: -40, abstand: 3, gewicht: 1.1, rau: 1.2, seed: z.n(), sauberDeckkraft: 0.45 }));
  const n = 13;
  for (let k = 0; k < n; k++) {
    const w = (k / n) * 2 * Math.PI + zwischen(zz, -0.15, 0.15), l = r * zwischen(zz, 0.75, 1.08), knick = zwischen(zz, -0.3, 0.3);
    const p0 = [cx + Math.cos(w) * r * 0.08, cy + Math.sin(w) * r * 0.08];
    const p1 = [cx + Math.cos(w + knick * 0.4) * l * 0.55, cy + Math.sin(w + knick * 0.4) * l * 0.55];
    const p2 = [cx + Math.cos(w + knick) * l, cy + Math.sin(w + knick) * l];
    g.append(s.kurve([p0, p1, p2], { strich: k % 3 ? FARBE.blattTief : FARBE.blatt, staerke: 0.9, strichDeckkraft: 0.85, rau: 0.4, einfach: true, seed: z.n() }));
  }
  return g;
}

// Gartenhaus mit Walmdach: First in der langen Richtung, Grate unter 45°.
// Die vier Dachflächen sind verschieden hell (Licht von Nordosten).
function symbolGartenhaus(o, z) {
  const { stift: s, a } = z, u = umrissVon(o.coords), P = a.p, g = el("g");
  const breit = u.x2 - u.x1, lang = u.y2 - u.y1;
  let first, flaechen, grate;
  if (lang >= breit) {
    const xm = (u.x1 + u.x2) / 2, ya = u.y1 + breit / 2, yb = u.y2 - breit / 2;
    first = [[xm, ya], [xm, yb]];
    flaechen = {
      west: [[u.x1, u.y1], [xm, ya], [xm, yb], [u.x1, u.y2]], ost: [[u.x2, u.y1], [u.x2, u.y2], [xm, yb], [xm, ya]],
      sued: [[u.x1, u.y1], [u.x2, u.y1], [xm, ya]], nord: [[u.x1, u.y2], [xm, yb], [u.x2, u.y2]],
    };
    grate = [[[u.x1, u.y1], first[0]], [[u.x2, u.y1], first[0]], [[u.x1, u.y2], first[1]], [[u.x2, u.y2], first[1]]];
  } else {
    const ym = (u.y1 + u.y2) / 2, xa = u.x1 + lang / 2, xb = u.x2 - lang / 2;
    first = [[xa, ym], [xb, ym]];
    flaechen = {
      sued: [[u.x1, u.y1], [u.x2, u.y1], [xb, ym], [xa, ym]], nord: [[u.x1, u.y2], [xa, ym], [xb, ym], [u.x2, u.y2]],
      west: [[u.x1, u.y1], [xa, ym], [u.x1, u.y2]], ost: [[u.x2, u.y1], [u.x2, u.y2], [xb, ym]],
    };
    grate = [[[u.x1, u.y1], first[0]], [[u.x1, u.y2], first[0]], [[u.x2, u.y1], first[1]], [[u.x2, u.y2], first[1]]];
  }
  const aussen = pfadAus(o.coords.map(P));
  g.append(s.aussparung(aussen));
  const ton = { west: [FARBE.dachDunkel, 0.62, -40], sued: [FARBE.dachDunkel, 0.5, 50], ost: [FARBE.dachHell, 0.55, -40], nord: [FARBE.dach, 0.5, 50] };
  for (const [seite, ring] of Object.entries(flaechen)) {
    const [farbe, dk, w] = ton[seite];
    g.append(s.form(pfadAus(ring.map(P)), { fuellung: farbe, deckkraft: dk, winkel: w, abstand: 2.5, gewicht: 1.2, rau: 0.9, seed: z.n(), sauberDeckkraft: dk + 0.08 }));
  }
  for (const grat of [first, ...grate]) g.append(s.linie(grat.map(P), { strich: FARBE.dachLinie, staerke: 1.1, strichDeckkraft: 0.85, rau: 0.5, seed: z.n() }));
  g.append(s.form(aussen, { strich: FARBE.dachLinie, staerke: 1.45, strichDeckkraft: 0.9, rau: 0.7, seed: z.n() }));
  return g;
}

function symbolHolzlager(o, z) {
  const { stift: s, a, zz } = z, ring = ringPx(o, a), d = pfadAus(ring), u = umrissVon(ring), g = el("g");
  g.append(s.aussparung(d));
  g.append(s.form(d, { fuellung: FARBE.holz, deckkraft: 0.75, winkel: 3, abstand: 2, gewicht: 1.3, rau: 0.7, seed: z.n(), sauberDeckkraft: 0.85 }));
  let dQ = "";
  for (let x = u.x1 + 5; x < u.x2 - 3; x += zwischen(zz, 8, 13)) dQ += `M${f1(x)} ${f1(u.y1 + 1.5)}l${f1(zwischen(zz, -1.2, 1.2))} ${f1(u.y2 - u.y1 - 3)}`;
  g.append(strichPfad(dQ, FARBE.holzDunkel, 0.8, 0.55));
  g.append(s.form(d, { strich: FARBE.graphit, staerke: 1.1, strichDeckkraft: 0.85, rau: 0.7, seed: z.n() }));
  return g;
}

function symbolBank(o, z) {
  const { stift: s, a } = z, ring = ringPx(o, a), d = pfadAus(ring), u = umrissVon(ring), g = el("g");
  g.append(s.aussparung(d));
  g.append(s.form(d, { fuellung: FARBE.holzHell, deckkraft: 0.6, winkel: 2, abstand: 3, gewicht: 1.2, rau: 0.8, seed: z.n(), sauberDeckkraft: 0.75 }));
  // Latten längs der Bank
  const quer = u.x2 - u.x1 >= u.y2 - u.y1;
  for (let k = 1; k < 5; k++) {
    const t = k / 5;
    const pk = quer ? [[u.x1 + 2, u.y1 + (u.y2 - u.y1) * t], [u.x2 - 2, u.y1 + (u.y2 - u.y1) * t]]
                    : [[u.x1 + (u.x2 - u.x1) * t, u.y1 + 2], [u.x1 + (u.x2 - u.x1) * t, u.y2 - 2]];
    g.append(s.linie(pk, { strich: FARBE.holzDunkel, staerke: 0.8, strichDeckkraft: 0.6, rau: 0.4, einfach: true, seed: z.n() }));
  }
  g.append(s.form(d, { strich: FARBE.graphit, staerke: 1.1, strichDeckkraft: 0.85, rau: 0.7, seed: z.n() }));
  return g;
}

const symbolLicht = (o, z) => stern(...z.a.p(o.coords), z.a.m(0.2), z, o.variante === "fassade");

// Tür in einer Wand: offenes Türblatt und Aufschlag-Bogen (in den Garten)
function symbolTuer(o, z) {
  const { stift: s, a } = z, [h, e] = o.coords.map(a.p), g = el("g");
  const r = Math.hypot(e[0] - h[0], e[1] - h[1]), dx = (e[0] - h[0]) / r, dy = (e[1] - h[1]) / r;
  const offen = [h[0] - dy * r, h[1] + dx * r];
  g.append(s.linie([h, offen], { strich: FARBE.graphit, staerke: 1, strichDeckkraft: 0.75, rau: 0.5, seed: z.n() }));
  const bogen = strichPfad(`M${f1(e[0])} ${f1(e[1])}A${f1(r)} ${f1(r)} 0 0 1 ${f1(offen[0])} ${f1(offen[1])}`, FARBE.graphit, 0.8, 0.6);
  bogen.setAttribute("stroke-dasharray", "3 2.5");
  g.append(bogen);
  return g;
}

// Typen der Planansicht: deutscher Name, Stapelfolge (rang) und Symbol.
// In der App wäre das eine Erweiterung von TYPEN in src/typen.js.
const SYMBOLE = {
  rasen: { name: "Rasen", rang: 0, zeichne: symbolRasen },
  terrasse: { name: "Terrasse", rang: 0, zeichne: symbolPlatten },
  weg: { name: "Weg", rang: 1, zeichne: symbolWeg },
  beet: { name: "Beet", rang: 1, zeichne: symbolBeet },
  hochbeet: { name: "Hochbeet", rang: 1, zeichne: symbolHochbeet },
  wasserbecken: { name: "Wasserbecken", rang: 2, zeichne: symbolWasser },
  lichtband: { name: "Lichtband", rang: 2.5, zeichne: symbolLichtband },
  bank: { name: "Bank", rang: 3, zeichne: symbolBank },
  holzlager: { name: "Holzlager", rang: 3, zeichne: symbolHolzlager },
  gartenhaus: { name: "Gartenhaus", rang: 4, zeichne: symbolGartenhaus },
  hecke: { name: "Hecke", rang: 5, zeichne: symbolHecke },
  strauchgruppe: { name: "Strauchgruppe", rang: 6, zeichne: symbolStraeucher },
  gras: { name: "Gras", rang: 6.5, zeichne: symbolGras },
  baum: { name: "Baum", rang: 7, zeichne: symbolBaum },
  licht: { name: "Leuchte", rang: 9, zeichne: symbolLicht },
  tuer: { name: "Tür", rang: 9, zeichne: symbolTuer },
};
// =========================================================================
// 6. Beschriftung: Etiketten mit Führungslinien
// -------------------------------------------------------------------------
// Wie in der Skizze stehen die Etiketten links, rechts oder unter dem
// Grundstück (lage), mit einer dünnen Linie zum Objekt (anker). Dazu
// „innen“ (ohne Linie) und „frei“ (Position bei, Linie optional).
// Stehen zwei zu dicht, rückt das spätere aus (links/rechts nach unten,
// unten in die nächste Zeile).
// =========================================================================
// (familie mit Ausweich-Schriften, falls Google Fonts nicht lädt)
const SCHRIFT = {
  skizze: { familie: '"Caveat Variable", "Bradley Hand", "Segoe Print", cursive', gross: 19.5, klein: 15.5, zeile: 1.0, gewicht: 500, farbe: FARBE.tinte, leise: FARBE.tinte },
  sauber: { familie: '"Geist Variable", system-ui, sans-serif', gross: 12.5, klein: 11, zeile: 1.32, gewicht: 450, farbe: "#374151", leise: "#6b7280" },
};

// Text eines Etiketts: ausdrücklich angegeben oder aus den Angaben gebaut
function etikettText(o, e) {
  if (e.text) return e.text;
  if (o.typ === "hecke" && o.hoehe) return `Hecke ${String(o.hoehe.toFixed(2)).replace(".", ",")} m hoch`;
  return o.name || SYMBOLE[o.typ]?.name || o.typ;
}

// Alle Etiketten einsammeln (ein Objekt kann mehrere haben)
function sammleEtiketten(garten) {
  const liste = [];
  for (const o of garten.objekte) {
    for (const e of [].concat(o.etikett || [])) {
      const text = etikettText(o, e);
      const zeilen = text.split("\n").map((t) => ({ t, klein: !!e.klein || /^\(|^z\. ?B\./.test(t) }));
      const mitte = o.center || (o.art === "punkt" ? o.coords : o.art === "linie" ? mitteVon(o.coords) : mitteVon(o.coords));
      liste.push({ objekt: o, e, zeilen, lage: e.lage || "innen", anker: e.anker || mitte, bei: e.bei });
    }
  }
  return liste;
}

// Schneidet die Strecke p–q den Kasten? (Liang-Barsky)
function streckeTrifftKasten(p, q, k) {
  let t0 = 0, t1 = 1;
  const dx = q[0] - p[0], dy = q[1] - p[1];
  for (const [pp, qq] of [[-dx, p[0] - k.x1], [dx, k.x2 - p[0]], [-dy, p[1] - k.y1], [dy, k.y2 - p[1]]]) {
    if (pp === 0) { if (qq < 0) return false; continue; }
    const t = qq / pp;
    if (pp < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t);
    if (t0 > t1) return false;
  }
  return true;
}

// Rechter Rand des Grundstücks auf einer Höhe y (Meter) – für Etiketten rechts
function rechterRand(ring, y) {
  let x = -Infinity;
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i], [x2, y2] = ring[(i + 1) % ring.length];
    if ((y1 <= y && y <= y2) || (y2 <= y && y <= y1)) {
      x = Math.max(x, y1 === y2 ? Math.max(x1, x2) : x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
    }
  }
  return x;
}

function zeichneEtiketten(ebene, garten, z) {
  const { stift: s, a } = z, sch = SCHRIFT[s.stil], zz = zufall(77);
  const messer = el("text", { "font-family": sch.familie, "font-weight": sch.gewicht, visibility: "hidden" });
  ebene.append(messer);
  const breite = (t, gr) => { messer.setAttribute("font-size", gr); messer.textContent = t; return messer.getComputedTextLength(); };
  const zeilenHoehe = (zl) => (zl.klein ? sch.klein : sch.gross) * sch.zeile;

  const ring = garten.grundstueck, u = umrissVon(ring.map(a.p));
  const etiketten = sammleEtiketten(garten);
  for (const et of etiketten) {
    et.b = Math.max(...et.zeilen.map((zl) => breite(zl.t, zl.klein ? sch.klein : sch.gross)));
    et.h = et.zeilen.reduce((sum, zl) => sum + zeilenHoehe(zl), 0);
    et.ap = a.p(et.anker);
  }
  const abstandRand = s.skizze ? 22 : 18;

  // Seitenspalten: Wunschhöhe = Höhe des Ankers; Überlappung nach unten auflösen
  for (const seite of ["links", "rechts"]) {
    const spalte = etiketten.filter((et) => et.lage === seite).sort((p, q) => p.ap[1] - q.ap[1]);
    let unten = -Infinity;
    for (const et of spalte) {
      et.oben = Math.max(et.ap[1] - et.h / 2, unten + 10);
      unten = et.oben + et.h;
      const mitteY = a.zuMeter([0, et.oben + et.h / 2])[1];
      et.ausrichtung = seite === "links" ? "ende" : "anfang";
      et.x = seite === "links" ? u.x1 - abstandRand : a.p([rechterRand(ring, mitteY), 0])[0] + abstandRand;
    }
  }
  // Unten: Zeile für Zeile tiefer und notfalls etwas zur Seite, bis weder
  // die Etiketten noch ihre Führungslinien einander berühren
  const platziert = [];
  const kastenUm = (x, oben, et) => ({ x1: x - et.b / 2 - 7, x2: x + et.b / 2 + 7, y1: oben - 4, y2: oben + et.h + 2 });
  const ueberlappt = (k1, k2) => k1.x1 < k2.x2 && k2.x1 < k1.x2 && k1.y1 < k2.y2 && k2.y1 < k1.y2;
  for (const et of etiketten.filter((et) => et.lage === "unten").sort((p, q) => p.ap[0] - q.ap[0])) {
    et.ausrichtung = "mitte";
    let wahl = null;
    // Lieber eine Zeile tiefer mit senkrechter Linie (wie in der Skizze)
    // als zur Seite gerückt mit schräger Linie
    suche: for (const seitwaerts of [0, 16, -16, 32, -32, 48, -48]) {
      for (let k = 0; k < 4; k++) {
        const x = et.ap[0] + seitwaerts, oben = u.y2 + (s.skizze ? 16 : 14) + k * (s.skizze ? 15 : 12);
        const kasten = kastenUm(x, oben, et), von = [x, oben - 3];
        const frei = platziert.every((p) => !ueberlappt(kasten, p.kasten) &&
          !streckeTrifftKasten(von, et.ap, p.kasten) && !streckeTrifftKasten(p.von, p.ap, kasten));
        if (frei) { wahl = { x, oben, kasten, von }; break suche; }
      }
    }
    wahl = wahl || { x: et.ap[0], oben: u.y2 + 16, kasten: kastenUm(et.ap[0], u.y2 + 16, et), von: [et.ap[0], u.y2 + 13] };
    Object.assign(et, wahl);
    platziert.push(et);
  }
  for (const et of etiketten) {
    if (et.lage === "oben") { et.ausrichtung = "mitte"; et.x = et.ap[0]; et.oben = u.y1 - et.h - 3; }
    if (et.lage === "innen" || et.lage === "frei") {
      const [bx, by] = a.p(et.bei || et.anker);
      et.ausrichtung = et.lage === "innen" || et.e.ausrichtung === "mitte" ? "mitte" : "anfang";
      et.x = bx;
      et.oben = et.lage === "innen" ? by - et.h / 2 : by - zeilenHoehe(et.zeilen[0]) * 0.8;
    }
  }

  // Zeichnen: Führungslinie, dann Text
  for (const et of etiketten) {
    const links = et.ausrichtung === "ende" ? et.x - et.b : et.ausrichtung === "mitte" ? et.x - et.b / 2 : et.x;
    const kasten = { x1: links, x2: links + et.b, y1: et.oben, y2: et.oben + et.h };
    const mitLinie = et.lage !== "innen" && et.lage !== "oben" && (et.lage !== "frei" || et.e.anker);
    if (mitLinie) {
      let von;
      if (et.lage === "links") von = [kasten.x2 + 5, (kasten.y1 + kasten.y2) / 2];
      else if (et.lage === "rechts") von = [kasten.x1 - 5, (kasten.y1 + kasten.y2) / 2];
      else if (et.lage === "unten") von = et.von;
      else von = [Math.max(kasten.x1 - 4, Math.min(et.ap[0], kasten.x2 + 4)), Math.max(kasten.y1 - 4, Math.min(et.ap[1], kasten.y2 + 2))];
      ebene.append(s.linie([von, et.ap], { strich: FARBE.graphit, staerke: 0.75, strichDeckkraft: 0.7, rau: 0.5, biegung: 0.6, seed: z.n() }));
      if (!s.skizze) ebene.append(s.punkt(et.ap[0], et.ap[1], 1.6, "#4b5563"));
    }
    const text = el("text", {
      "font-family": sch.familie, "font-weight": sch.gewicht, fill: sch.farbe,
      "text-anchor": et.ausrichtung === "ende" ? "end" : et.ausrichtung === "mitte" ? "middle" : "start",
    });
    let y = et.oben;
    for (const zl of et.zeilen) {
      const gr = zl.klein ? sch.klein : sch.gross;
      y += zeilenHoehe(zl);
      const span = el("tspan", { x: f1(et.x), y: f1(y - gr * 0.22), "font-size": gr, fill: zl.klein ? sch.leise : undefined });
      span.textContent = zl.t;
      text.append(span);
    }
    if (s.skizze) text.setAttribute("transform", `rotate(${zwischen(zz, -1.6, 1.2).toFixed(2)} ${f1(et.x)} ${f1(et.oben)})`);
    ebene.append(text);
  }
  messer.remove();
}
// =========================================================================
// 7. Das Blatt: Titel, Legende, Maßstab, Nordpfeil – und alles zusammen
// =========================================================================
let ANSICHT = macheAnsicht([268, 722], 55); // 55 Bildpunkte je Meter
const BOX = R(-0.75, -0.4, 0.75, 0.4);

// Anordnung des Blatts (alle Werte in Bildpunkten des Blatts):
//   rechner  das ganze Blatt 1100 × 1000 wie im Versuch
//   handy    hochkant bis 700 px Breite: nur der Plan mit seinen Etiketten
//            (er reicht von x 112 bis 909 und y 90 bis 805), darunter
//            Nordpfeil und Maßstab, darunter die Legende in zwei Spalten,
//            1,8-fach vergrößert. Den Titel zeigt dann der Kopf der Seite.
//            Der Maßstab bleibt so groß wie der Plan, damit er stimmt.
// rahmen = sichtbarer Ausschnitt [x, y, Breite, Höhe], balken = Maßstab
const LAGE = {
  rechner: { rahmen: [0, 0, 1100, 1000], titel: true, nord: [84, 910], balken: [140, 914],
             legende: { x: 452, y: 826, spalten: 3, breite: 610, zoom: 1 } },
  handy: { rahmen: [98, 80, 824, 1318], titel: false, nord: [134, 885], balken: [190, 889],
           legende: { x: 114, y: 975, spalten: 2, breite: 440, zoom: 1.8 } },
};
const handyAnsicht = window.matchMedia("(max-width: 700px)"); // wie im CSS

// Die Legende zeichnet mit denselben Symbol-Funktionen wie der Plan –
// nur mit einer kleineren Ansicht.
const LEGENDE = [
  { text: "Baum (Solitär)", o: { typ: "baum", form: "solitaer", center: [0, 0], radius: 0.44 } },
  { text: "Kugelbaum", o: { typ: "baum", form: "kugel", center: [0, 0], radius: 0.38 } },
  { text: "Dachbaum", o: { typ: "baum", form: "dach", center: [0, 0], radius: 0.36 } },
  { text: "Sträucher", o: { typ: "strauchgruppe", immergruen: true, coords: BOX } },
  { text: "Hecke", o: { typ: "hecke", hoehe: 1.6, breite: 0.48, coords: [[-0.52, 0], [0.52, 0]] } },
  { text: "Gräser", o: { typ: "gras", center: [0, 0], radius: 0.42 } },
  { text: "Stauden, Sonne", o: { typ: "beet", standort: "sonne", pflanzen: ["Echinacea", "Gaura"], coords: BOX } },
  { text: "Stauden, Schatten", o: { typ: "beet", standort: "schatten", coords: BOX } },
  { text: "Rasen", o: { typ: "rasen", coords: BOX } },
  { text: "Platten", o: { typ: "terrasse", coords: BOX } },
  { text: "Wasser", o: { typ: "wasserbecken", coords: BOX } },
  { text: "Licht", o: { typ: "licht", coords: [0, 0] }, massstab: 46 },
];

function schreibe(ebene, text, x, y, { groesse, gewicht, anker = "start", farbe, familie } = {}) {
  const t = el("text", { x: f1(x), y: f1(y), "font-family": familie, "font-size": groesse, "font-weight": gewicht, fill: farbe, "text-anchor": anker });
  t.textContent = text;
  ebene.append(t);
  return t;
}

function zeichneRand(farbe, schrift, s, lage) {
  const sch = SCHRIFT[s.stil], skz = s.skizze;
  const tx = { familie: sch.familie, farbe: sch.farbe };
  // Titel (am Handy steht er stattdessen im Kopf der Seite)
  const flaeche = Math.round(flaecheVon(GARTEN.grundstueck));
  if (lage.titel && skz) {
    schreibe(schrift, "Gartenplan", 54, 58, { ...tx, groesse: 46, gewicht: 700 });
    schreibe(schrift, `${GARTEN.name} · Grundstück ${flaeche.toLocaleString("de-DE")} m²`, 57, 86, { ...tx, groesse: 20, gewicht: 500 });
  } else if (lage.titel) {
    schreibe(schrift, "Gartenplan", 54, 54, { ...tx, groesse: 26, gewicht: 650 });
    schreibe(schrift, `${GARTEN.name} · Grundstück ${flaeche.toLocaleString("de-DE")} m²`, 55, 78, { ...tx, groesse: 13, gewicht: 400, farbe: sch.leise });
  }

  // Legende: Spalten von oben nach unten gefüllt; vergrößert (zoom) wird sie
  // um ihre linke obere Ecke – Symbole und Schrift gleichermaßen
  const { x: lx, y: ly, spalten, breite, zoom } = lage.legende, zeilen = Math.ceil(LEGENDE.length / spalten);
  const lr = lx + breite, lu = ly + 52 + (zeilen - 1) * 31 + 19; // rechter und unterer Rand
  const groesser = zoom === 1 ? {} : { transform: `translate(${f1(lx * (1 - zoom))} ${f1(ly * (1 - zoom))}) scale(${zoom})` };
  const lFarbe = el("g", groesser), lSchrift = el("g", groesser);
  farbe.append(lFarbe);
  schrift.append(lSchrift);
  lFarbe.append(s.form(pfadAus([[lx, ly], [lr, ly], [lr, lu], [lx, lu]]), { strich: FARBE.graphitHell, staerke: 0.9, strichDeckkraft: 0.6, rau: 0.6, seed: 31 }));
  schreibe(lSchrift, "Legende", lx + 18, ly + (skz ? 27 : 22), { ...tx, groesse: skz ? 21 : 12.5, gewicht: skz ? 700 : 600 });
  LEGENDE.forEach((eintrag, i) => {
    const sp = Math.floor(i / zeilen), zl = i % zeilen, cx = lx + 46 + sp * 200, cy = ly + 52 + zl * 31;
    const seed = streuwert("legende" + i);
    let k = 0;
    const z = { stift: s, a: macheAnsicht([cx, cy], eintrag.massstab || 30), zz: zufall(seed), n: () => (seed % 100000) + ++k * 13 };
    lFarbe.append(SYMBOLE[eintrag.o.typ].zeichne(eintrag.o, z));
    schreibe(lSchrift, eintrag.text, cx + 36, cy + (skz ? 6 : 4), { ...tx, groesse: skz ? 18 : 11.5, gewicht: skz ? 500 : 400 });
  });

  // Nordpfeil
  const [nx, ny] = lage.nord;
  farbe.append(s.form(kreisPfad(nx, ny, 20), { strich: FARBE.graphit, staerke: 1, strichDeckkraft: 0.7, rau: 0.7, seed: 41 }));
  // Pfeil: rechte Hälfte gefüllt, linke nur Umriss
  farbe.append(s.form(pfadAus([[nx, ny - 30], [nx + 12, ny + 16], [nx, ny + 8]]), { fuellung: FARBE.graphit, deckkraft: 0.9, winkel: -70, abstand: 1.4, gewicht: 1.2, sauberDeckkraft: 0.85, strich: FARBE.graphit, staerke: 1.1, rau: 0.5, seed: 42 }));
  farbe.append(s.form(pfadAus([[nx, ny - 30], [nx - 12, ny + 16], [nx, ny + 8]]), { strich: FARBE.graphit, staerke: 1.1, strichDeckkraft: 0.85, rau: 0.5, seed: 43 }));
  schreibe(schrift, "N", nx, ny - 36, { ...tx, groesse: skz ? 22 : 13, gewicht: 700, anker: "middle" });

  // Maßstab: 0–1 m in 20-cm-Schritten, dann bis 5 m in Metern
  const [mx, my] = lage.balken, m = ANSICHT.massstab, h = 6;
  const stuecke = [0, 0.2, 0.4, 0.6, 0.8, 1, 2, 3, 4, 5];
  for (let i = 0; i < stuecke.length - 1; i++) {
    const x1 = mx + stuecke[i] * m, x2 = mx + stuecke[i + 1] * m;
    const d = pfadAus([[x1, my], [x2, my], [x2, my + h], [x1, my + h]]);
    farbe.append(s.form(d, { fuellung: i % 2 ? undefined : FARBE.graphit, flaechig: true, deckkraft: 0.8, sauberDeckkraft: 0.8,
      strich: FARBE.graphit, staerke: 0.8, strichDeckkraft: 0.85, rau: 0.4, einfach: true, seed: 50 + i }));
  }
  for (const [wert, text] of [[0, "0"], [1, "1"], [5, "5 m"]]) {
    schreibe(schrift, text, mx + wert * m, my + h + (skz ? 19 : 15), { ...tx, groesse: skz ? 17 : 11, gewicht: 500, anker: "middle" });
  }
  schreibe(schrift, "Maße aus der Skizze abgelesen (Annahme: Norden oben)", mx - 2, my + h + (skz ? 46 : 38),
    { ...tx, groesse: skz ? 15.5 : 10.5, gewicht: 400, farbe: sch.leise });
}

// ---- alles zeichnen -----------------------------------------------------------
let aktuellerStil = "skizze"; // der gerade gezeichnete Stil

function zeichneBlatt(stil) {
  document.getElementById("plan").classList.toggle("sauber", stil === "sauber");
  for (const b of document.querySelectorAll(".umschalter button")) b.setAttribute("aria-pressed", String(b.dataset.stil === stil));
  const lage = handyAnsicht.matches ? LAGE.handy : LAGE.rechner, [rx, ry, rb, rh] = lage.rahmen;
  const svg = document.getElementById("blatt");
  svg.replaceChildren();
  svg.setAttribute("viewBox", lage.rahmen.join(" "));
  const defs = el("defs");
  svg.append(defs);
  if (stil === "skizze") legeFilterAn(defs, lage.rahmen);
  defs.insertAdjacentHTML("beforeend", `<radialGradient id="schein">
      <stop offset="0" stop-color="${FARBE.lichtKern}" stop-opacity="0.8"/>
      <stop offset="1" stop-color="${FARBE.lichtKern}" stop-opacity="0"/></radialGradient>
    <radialGradient id="glanz">
      <stop offset="0" stop-color="#fff" stop-opacity="0.6"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`);
  const s = macheStift(stil, svg, defs);

  svg.append(el("rect", { x: rx, y: ry, width: rb, height: rh, fill: stil === "skizze" ? FARBE.papier : FARBE.papierSauber }));
  if (stil === "skizze") svg.append(el("rect", { x: rx, y: ry, width: rb, height: rh, filter: "url(#papierFaser)" }));

  // Farbebene: im Skizzenstil mit Körnung und „multiply“ – Farbe legt sich
  // wie Buntstift aufs Papier, Weiß (Aussparung) wird zu Papier.
  const farbe = el("g", stil === "skizze" ? { filter: "url(#buntstift)", style: "mix-blend-mode:multiply" } : {});
  svg.append(farbe);
  const rang = (o) => SYMBOLE[o.typ]?.rang ?? 2;
  const groesse = (o) => (o.art === "kreis" ? Math.PI * o.radius ** 2 : o.art === "flaeche" ? flaecheVon(o.coords) : 0);
  const reihe = GARTEN.objekte.filter((o) => SYMBOLE[o.typ]).sort((p, q) => rang(p) - rang(q) || groesse(q) - groesse(p));
  for (const o of reihe) {
    const seed = streuwert(o.id);
    let k = 0;
    const z = { stift: s, a: ANSICHT, zz: zufall(seed), n: () => (seed % 100000) + ++k * 13 };
    const g = SYMBOLE[o.typ].zeichne(o, z);
    g.dataset.id = o.id;
    farbe.append(g);
  }
  farbe.append(s.form(pfadAus(GARTEN.grundstueck.map(ANSICHT.p)), { strich: FARBE.graphit, staerke: 1.2, strichDeckkraft: 0.75, rau: 0.7, seed: 5 }));

  const schrift = el("g");
  svg.append(schrift);
  zeichneRand(farbe, schrift, s, lage);
  let k = 0;
  zeichneEtiketten(schrift, GARTEN, { stift: s, a: ANSICHT, n: () => 900 + ++k * 7 });
  svg.append(el("g", { id: "auswahl" }));
  aktuellerStil = stil;
  document.getElementById("plan").dataset.fertig = stil;
}

// =========================================================================
// 8. Bedienung: Umschalten und Steckbrief eines angetippten Objekts
// =========================================================================
const zahl = (v, stellen = 1) => v.toLocaleString("de-DE", { minimumFractionDigits: stellen, maximumFractionDigits: stellen });

// Welches Objekt liegt unter dem Punkt (Meter)? Wie in der App: das kleinste.
function trefferBei(p) {
  const treffer = [];
  for (const o of GARTEN.objekte) {
    let groesse = null;
    if (o.art === "kreis") {
      const dx = Math.abs(p[0] - o.center[0]), dy = Math.abs(p[1] - o.center[1]);
      if (o.form === "dach" ? dx <= o.radius && dy <= o.radius : Math.hypot(dx, dy) <= o.radius) groesse = Math.PI * o.radius ** 2;
    } else if (o.art === "flaeche" && imRing(p, o.coords)) groesse = flaecheVon(o.coords);
    else if (o.art === "linie" && abstandLinie(p, o.coords) <= (o.breite || 0.2) / 2 + 0.12) groesse = laengeVon(o.coords) * (o.breite || 0.2);
    else if (o.art === "punkt" && Math.hypot(p[0] - o.coords[0], p[1] - o.coords[1]) <= 0.3) groesse = 0.01;
    if (groesse !== null) treffer.push([groesse, o]);
  }
  treffer.sort((x, y) => x[0] - y[0]);
  return treffer[0]?.[1] || null;
}

function zeigeSteckbrief(o) {
  const karte = document.getElementById("steckbrief"), auswahl = document.getElementById("auswahl");
  auswahl.replaceChildren();
  if (!o) { karte.hidden = true; return; }
  const zeilen = [["Typ", SYMBOLE[o.typ]?.name || o.typ]];
  if (o.pflanze) zeilen.push(["Pflanze", o.pflanze]);
  if (o.alternative) zeilen.push(["oder", o.alternative]);
  if (o.pflanzen) zeilen.push(["Pflanzen", o.pflanzen.join(", ")]);
  if (o.standort) zeilen.push(["Standort", { sonne: "sonnig", schatten: "schattig", hoch: "sonnig, hohe Stauden" }[o.standort]]);
  if (o.hoehe) zeilen.push(["Höhe", (o.typ === "hochbeet" ? "+" : "") + zahl(o.hoehe, 2) + " m"]);
  if (o.breite && o.typ === "hecke") zeilen.push(["Breite", zahl(o.breite, 2) + " m"]);
  if (o.immergruen) zeilen.push(["Laub", "immergrün"]);
  if (o.belag) zeilen.push(["Belag", o.belag]);
  if (o.art === "flaeche") zeilen.push(["Fläche", zahl(flaecheVon(o.coords)) + " m²"]);
  if (o.art === "kreis") zeilen.push([o.typ === "baum" ? "Krone" : "Breite", "Ø " + zahl(2 * o.radius) + " m"]);
  if (o.art === "linie") zeilen.push(["Länge", zahl(laengeVon(o.coords)) + " m"]);
  if (o.licht) zeilen.push(["Licht", "Bodenstrahler"]);
  karte.querySelector("h2").textContent = o.name || SYMBOLE[o.typ]?.name || o.typ;
  const dl = karte.querySelector("dl");
  dl.replaceChildren();
  for (const [k, v] of zeilen) {
    const dt = document.createElement("dt"), dd = document.createElement("dd");
    dt.textContent = k; dd.textContent = v;
    dl.append(dt, dd);
  }
  karte.hidden = false;
  // Auswahl auf dem Plan markieren
  const a = ANSICHT, attr = { fill: "none", stroke: "#16a34a", "stroke-width": 2.2, "stroke-dasharray": "6 4", "stroke-linejoin": "round" };
  if (o.art === "flaeche") auswahl.append(el("path", { d: pfadAus(o.coords.map(a.p)), ...attr }));
  else if (o.art === "kreis") auswahl.append(el("path", { d: o.form === "dach"
    ? pfadAus(R(o.center[0] - o.radius, o.center[1] - o.radius, o.center[0] + o.radius, o.center[1] + o.radius).map(a.p))
    : kreisPfad(...a.p(o.center), a.m(o.radius) + 2), ...attr }));
  else if (o.art === "linie") auswahl.append(el("path", { d: pfadAus(o.coords.map(a.p), false), ...attr, "stroke-width": Math.max(2.2, a.m(o.breite || 0.1) + 6), "stroke-opacity": 0.35, "stroke-dasharray": null }));
  else auswahl.append(el("circle", { cx: a.p(o.coords)[0], cy: a.p(o.coords)[1], r: 11, ...attr }));
}

function umschalten(stil) {
  zeigeSteckbrief(null);
  zeichneBlatt(stil);
  // Stil in der Adresse merken (#skizze / #sauber); in manchen eingebetteten
  // Ansichten ist das verboten – dann eben ohne
  
}

document.querySelector(".umschalter").addEventListener("click", (ev) => {
  const knopf = ev.target.closest("button[data-stil]");
  if (knopf && knopf.dataset.stil !== aktuellerStil) umschalten(knopf.dataset.stil);
});
document.querySelector("#steckbrief .zu").addEventListener("click", () => zeigeSteckbrief(null));
document.getElementById("blatt").addEventListener("click", (ev) => {
  const svg = ev.currentTarget, pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(svg.getScreenCTM().inverse());
  zeigeSteckbrief(trefferBei(ANSICHT.zuMeter([pt.x, pt.y])));
});
// Wird das Fenster schmaler oder breiter als 700 px (etwa beim Drehen des
// Handys), ordnet sich das Blatt neu an
if (handyAnsicht.addEventListener) {
  handyAnsicht.addEventListener("change", () => {
    if (!document.getElementById("plan").dataset.fertig) return; // noch nicht gezeichnet
    zeigeSteckbrief(null);
    zeichneBlatt(aktuellerStil);
  });
}


// =========================================================================
// Brücke (nur Probe): Blatt aus plandaten.js -> Objekte des Prototyps
// =========================================================================
const SYMBOL_FUER = {
  haus: "gartenhaus", garage: "gartenhaus", carport: "gartenhaus", ueberdachung: "gartenhaus",
  gartenhaus: "gartenhaus", gewaechshaus: "gartenhaus",
  stellplatz: "terrasse", terrasse: "terrasse", weg: "weg", pool: "wasserbecken",
  beet: "beet", rasen: "rasen", baum: "baum", nachbarbaum: "baum", hecke: "hecke", zaun: "zaun",
};
function symbolZaun(o, z) {
  const { stift: s, a } = z, g = el("g");
  g.append(s.linie(ringPx(o, a), { strich: FARBE.holzDunkel, staerke: 1.3, strichDeckkraft: 0.9, rau: 0.5, seed: z.n() }));
  return g;
}
SYMBOLE.zaun = { name: "Zaun", rang: 8, zeichne: symbolZaun };

function alsProtoGarten(plan) {
  const objekte = [];
  for (const o of plan.objekte) {
    const typ = SYMBOL_FUER[o.typ];
    if (!typ) continue;
    const name = o.name || o.typName;
    if (o.art === "flaeche") {
      o.form.forEach((vieleck, i) => objekte.push({
        id: o.id + "-" + i, quelle: o.id, typ, art: "flaeche", name, standort: "sonne", coords: vieleck[0],
        etikett: i === 0 && o.flaeche > 8 && !o.rest ? { lage: "innen" } : undefined,
      }));
    } else if (o.art === "kreis") {
      objekte.push({ id: o.id, quelle: o.id, typ, art: "kreis", name, form: o.radius >= 2.5 ? "solitaer" : "kugel", center: o.mitte, radius: o.radius });
    } else {
      objekte.push({ id: o.id, quelle: o.id, typ, art: "linie", name, coords: o.punkte, breite: o.breite || 0.6, hoehe: o.hoehe || 1.5, enden: ["rund", "rund"] });
    }
  }
  const groesstes = plan.grundstueck.slice().sort((a, b) => flaecheVon(b[0]) - flaecheVon(a[0]))[0];
  return { name: plan.name, grundstueck: groesstes[0], objekte };
}
// Das Grundstück in den Platz des Prototyps einpassen (x 268–826, y 117–722)
function passendeAnsicht(g) {
  const u = umrissVon(g.grundstueck), b = u.x2 - u.x1, h = u.y2 - u.y1;
  const m = Math.min(558 / b, 605 / h);
  return macheAnsicht([268 + (558 - b * m) / 2 - u.x1 * m, 722 - (605 - h * m) / 2 + u.y1 * m], m);
}

let aktuellerPlan = null;
const blattDialog = document.getElementById("plan");
blattDialog.addEventListener("close", () => { blattDialog.hidden = true; zeigeSteckbrief(null); });
document.getElementById("plan-zu").addEventListener("click", () => blattDialog.close());

// Öffnet das Blatt für einen Garten (Speicherformat 5). Rückgabe: das Blatt
// aus plandaten.js (oder { fehler }).
export async function oeffnePlan(garten) {
  const t0 = performance.now();
  const plan = planAusGarten(garten);
  const t1 = performance.now();
  if (plan.fehler) return plan;
  aktuellerPlan = plan;
  GARTEN = alsProtoGarten(plan);
  ANSICHT = passendeAnsicht(GARTEN);
  blattDialog.hidden = false;
  if (blattDialog.showModal) blattDialog.showModal(); else blattDialog.setAttribute("open", "");
  await Promise.all([
    document.fonts.load('500 20px "Caveat Variable"'), document.fonts.load('700 20px "Caveat Variable"'),
    document.fonts.load('400 13px "Geist Variable"'), document.fonts.load('650 13px "Geist Variable"'),
  ]).catch(() => {});
  const t2 = performance.now();
  zeichneBlatt(aktuellerStil);
  const t3 = performance.now();
  window.__planMessung = { daten: t1 - t0, schriften: t2 - t1, zeichnen: t3 - t2, elemente: document.getElementById("blatt").querySelectorAll("*").length };
  return plan;
}
// Für die Messung: einen Stil zeichnen und die Zeit zurückgeben
export function zeichneStil(stil) {
  const t = performance.now();
  zeichneBlatt(stil);
  return { ms: performance.now() - t, elemente: document.getElementById("blatt").querySelectorAll("*").length };
}
