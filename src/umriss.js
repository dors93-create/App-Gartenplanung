// =========================================================================
// Grünriss – Umrisse aus dem Raster: das gemeinsame Handwerk (Schritt 4)
// -------------------------------------------------------------------------
// Rasen, Wege und der Zauberstab finden ihre Flächen Bildpunkt für
// Bildpunkt im Luftbild – als „Maske“: je Bildpunkt 1 (gehört dazu) oder 0
// (gehört nicht dazu). Für den Plan braucht es daraus Umrisse: Vielecke mit
// wenigen Ecken, die man am Handy noch mit dem Finger anfassen kann. Diese
// Datei macht genau das – und nur das:
//
//   1. flaechenFormen    Maske → zusammenhängende Formen: je ein Außenring
//                        und seine Löcher, genau auf den Kanten der
//                        Bildpunkte
//   2. vereinfache,      weniger Ecken (Verfahren von Douglas und Peucker),
//      vereinfacheBis    die Seiten danach an den ursprünglichen Rand
//                        angepasst (mitten durch die Treppenstufen des
//                        Rasters) – ohne durch Verbotenes (Gebäude)
//                        abzukürzen oder es einzuschließen und ohne dass sich
//                        der Umriss selbst kreuzt; so grob wie möglich,
//                        solange sich die Form kaum ändert (höchstens 3 % oder
//                        ein halber Bildpunkt entlang des Rands) und höchstens
//                        3 % von ihr wegfallen
//   3. ohneLoecher       Löcher füllen oder die Form durch das Loch teilen
//                        (eine Fläche im Plan hat keine Löcher)
//   4. hoechstensEcken   alles zusammen: am Ende höchstens 24 Ecken je
//                        Fläche – hat sie mehr, wird sie geteilt
//   5. Maße              kleinstes umschließendes Rechteck, ein Punkt im
//                        Innern (für die Nummer eines Vorschlags), Breite und
//                        Länge eines Streifens (eines Wegs)
//
// Sie kennt weder Rasen noch Wege, weder Karte noch Luftbild – nur Masken
// und Ringe. Darum läuft sie auch ohne Browser (tests/umriss.test.mjs).
//
// Rasterkoordinaten
//   Bildpunkt (i, j) – Spalte i nach Osten, Zeile j nach Süden – ist das
//   Quadrat [i, i + 1] × [j, j + 1]; seine Mitte liegt bei (i + 0,5, j + 0,5),
//   sein Platz im Raster ist j · breite + i. Ein Ring ist eine geschlossene
//   Punktfolge [[x, y], …] (der letzte Punkt ist wieder der erste).
//   Die Maße (kleinstesRechteck, innenpunkt, streifenMasse, ringFlaeche,
//   umfang) rechnen in jeder Einheit – auch in UTM-Metern.
//
// Drehsinn
//   Außenringe laufen so, dass sie nach der Umrechnung in UTM (Norden oben)
//   gegen den Uhrzeiger laufen – wie es GeoJSON vorsieht; Löcher andersherum.
//   In Rasterkoordinaten (y nach Süden!) hat ein Außenring darum eine
//   NEGATIVE Fläche nach der Trapezformel (flaecheMitVorzeichen), ein Loch
//   eine positive. polygon-clipping ist der Drehsinn gleich – Außenring und
//   Löcher müssen nur gegenläufig sein.
//
// Für Schnitte (Löcher auftrennen, lange Flächen teilen) nimmt die Datei
// polygon-clipping – wie bilanz.js.
// =========================================================================

import polygonClipping from "polygon-clipping";

// -------------------------------------------------------------------------
// 1. Einstellungen
// -------------------------------------------------------------------------
export const STANDARD = Object.freeze({
  // So viele Ecken darf eine Fläche höchstens haben. Entscheidung aus der
  // Bauplan-Prüfung: Mehr Griffe lassen sich am Handy kaum noch auseinander
  // halten.
  maxEcken: 24,
  // Um so viel (Anteil der Fläche) darf sich eine Form beim Vereinfachen
  // höchstens ändern. Entscheidung aus der Bauplan-Prüfung.
  maxAenderung: 0.03,
  // … oder um einen halben Bildpunkt entlang des Rands, wenn das mehr ist
  // (Festlegung G im Bauplan): Bei einem 0,8 m schmalen Weg sind schon die
  // Treppenstufen des Rasters mehr als 3 % der Fläche – ohne diese Ausnahme
  // würde jeder schmale Weg in viele Stücke geteilt.
  randBildpunkte: 0.5,
  // Teile, die beim Auftrennen oder Teilen kleiner als so viele Bildpunkte
  // werden, fallen weg (20 Bildpunkte zu 0,15 m sind gut 0,45 m²).
  minTeilBildpunkte: 20,
});

// Die Toleranzen (in Bildpunkten), die vereinfacheBis der Reihe nach
// probiert – von grob nach fein. Die erste, bei der sich die Form wenig
// genug ändert, gilt. (Die Stufen wachsen um gut ein Drittel: fein genug,
// dass keine viel bessere Toleranz dazwischen liegt, und schnell genug.)
const TOLERANZEN = [8, 6, 4.5, 3.4, 2.5, 1.9, 1.4, 1, 0.75, 0.5, 0.35, 0.25];

// So viele Teilungen hintereinander höchstens (2^10 Teile – kommt nie vor;
// nur ein Schutz gegen eine Endlosschleife).
const MAX_TEILUNGEN = 10;

// Rechengenauigkeit für „liegt auf der Geraden“ (in den Einheiten der Ringe).
const EPS = 1e-9;

// -------------------------------------------------------------------------
// 2. Kleine Hilfen für Ringe
// -------------------------------------------------------------------------
// Ein Ring ohne den doppelten Schlusspunkt und ohne doppelte Nachbarpunkte
// (auch fast gleiche – bis auf Rundungsreste, wie sie polygon-clipping an
// Schnittpunkten liefert); Punkte ohne gültige Zahlen fallen weg. Immer
// eine Kopie.
const gleichePunkte = (a, b) => Math.abs(a[0] - b[0]) <= EPS && Math.abs(a[1] - b[1]) <= EPS;
export function offen(ring) {
  const p = [];
  for (const q of ring || []) {
    if (!Array.isArray(q) || !Number.isFinite(q[0]) || !Number.isFinite(q[1])) continue;
    const letzter = p[p.length - 1];
    if (letzter && gleichePunkte(letzter, q)) continue;
    p.push([q[0], q[1]]);
  }
  while (p.length > 1 && gleichePunkte(p[0], p[p.length - 1])) p.pop();
  return p;
}

// Der offene Ring wieder geschlossen (letzter Punkt = erster).
export const geschlossen = (p) => (p.length ? [...p.map((q) => [q[0], q[1]]), [p[0][0], p[0][1]]] : []);

// Fläche mit Vorzeichen (Gaußsche Trapezformel): positiv, wenn der Ring im
// üblichen mathematischen Sinn (x nach rechts, y nach oben) gegen den
// Uhrzeiger läuft. Gerechnet relativ zum ersten Punkt – so bleiben auch
// UTM-Koordinaten (Millionen Meter) genau.
export function flaecheMitVorzeichen(ring) {
  const p = offen(ring);
  if (p.length < 3) return 0;
  const [x0, y0] = p[0];
  let s = 0;
  for (let i = 1; i + 1 < p.length; i++) {
    s += (p[i][0] - x0) * (p[i + 1][1] - y0) - (p[i + 1][0] - x0) * (p[i][1] - y0);
  }
  return s / 2;
}

// Fläche eines Rings (immer ≥ 0). Bei Rasterkoordinaten in Bildpunkten:
// Ein Umriss aus flaechenFormen hat genau so viel Fläche, wie er Bildpunkte
// umschließt.
export const ringFlaeche = (ring) => Math.abs(flaecheMitVorzeichen(ring));

// Umfang eines Rings (geschlossen gerechnet).
export function umfang(ring) {
  const p = offen(ring);
  let s = 0;
  for (let i = 0; i < p.length && p.length > 1; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    s += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return s;
}

// Zahl der Ecken (verschiedene Punkte, ohne den Schlusspunkt).
export const eckenZahl = (ring) => offen(ring).length;

// Den Drehsinn eines Rings in Rasterkoordinaten setzen (siehe oben):
// Außenring mit negativer, Loch mit positiver Fläche.
export function alsAussenring(ring) {
  const p = offen(ring);
  if (flaecheMitVorzeichen(p) > 0) p.reverse();
  return geschlossen(p);
}
export function alsLochring(ring) {
  const p = offen(ring);
  if (flaecheMitVorzeichen(p) < 0) p.reverse();
  return geschlossen(p);
}

// Lage von c zur Geraden a → b: 1 links, −1 rechts, 0 auf ihr (bis EPS).
function lage(a, b, c) {
  const v = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  return Math.abs(v) <= EPS ? 0 : v > 0 ? 1 : -1;
}
// Liegt c (auf der Geraden durch a und b) zwischen a und b?
const zwischen = (a, b, c) =>
  Math.min(a[0], b[0]) - EPS <= c[0] && c[0] <= Math.max(a[0], b[0]) + EPS &&
  Math.min(a[1], b[1]) - EPS <= c[1] && c[1] <= Math.max(a[1], b[1]) + EPS;

// Haben die Strecken a–b und c–d einen Punkt gemeinsam (Kreuzen oder
// Berühren)?
function beruehren(a, b, c, d) {
  const o1 = lage(a, b, c), o2 = lage(a, b, d), o3 = lage(c, d, a), o4 = lage(c, d, b);
  if (o1 * o2 < 0 && o3 * o4 < 0) return true;
  if (o1 === 0 && zwischen(a, b, c)) return true;
  if (o2 === 0 && zwischen(a, b, d)) return true;
  if (o3 === 0 && zwischen(c, d, a)) return true;
  if (o4 === 0 && zwischen(c, d, b)) return true;
  return false;
}

// Ist der Ring einfach – berührt oder kreuzt er sich nirgends selbst? Zwei
// benachbarte Kanten dürfen sich nur in ihrer gemeinsamen Ecke treffen
// (keine „Spitze“, die auf sich zurückläuft); alle anderen Kanten dürfen
// sich gar nicht berühren. Ein Ring, der durch eine Ecke zweimal läuft, ist
// also nicht einfach. Weniger als drei Ecken oder keine Fläche: nicht
// einfach.
// Damit es auch bei Ringen mit Tausenden Ecken schnell geht, werden nur
// Kanten verglichen, deren Ausdehnung von West nach Ost sich überlappt
// (nach ihrem westlichsten Punkt sortiert).
export function istEinfach(ring) {
  const p = offen(ring);
  const n = p.length;
  if (n < 3 || Math.abs(flaecheMitVorzeichen(p)) <= EPS) return false;
  // Spitzen: Die Kante läuft auf der vorigen zurück.
  for (let i = 0; i < n; i++) {
    const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n];
    if (lage(a, b, c) === 0 && (a[0] - b[0]) * (c[0] - b[0]) + (a[1] - b[1]) * (c[1] - b[1]) > 0) return false;
  }
  if (n === 3) return true;
  const minX = (i) => Math.min(p[i][0], p[(i + 1) % n][0]);
  const maxX = (i) => Math.max(p[i][0], p[(i + 1) % n][0]);
  const minY = (i) => Math.min(p[i][1], p[(i + 1) % n][1]);
  const maxY = (i) => Math.max(p[i][1], p[(i + 1) % n][1]);
  const folge = Array.from({ length: n }, (_, i) => i).sort((i, j) => minX(i) - minX(j));
  let aktiv = [];
  for (const i of folge) {
    const x0 = minX(i);
    aktiv = aktiv.filter((j) => maxX(j) >= x0 - EPS);
    for (const j of aktiv) {
      const nachbar = j === (i + 1) % n || i === (j + 1) % n;
      if (nachbar) continue;
      if (maxY(j) < minY(i) - EPS || minY(j) > maxY(i) + EPS) continue;
      if (beruehren(p[i], p[(i + 1) % n], p[j], p[(j + 1) % n])) return false;
    }
    aktiv.push(i);
  }
  return true;
}

// Abstand (zum Quadrat) des Punkts p von der Strecke a–b.
function abstand2ZurStrecke(px, py, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  let t = l2 > 0 ? ((px - a[0]) * dx + (py - a[1]) * dy) / l2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const ex = a[0] + t * dx - px, ey = a[1] + t * dy - py;
  return ex * ex + ey * ey;
}

// -------------------------------------------------------------------------
// 3. Ringe ins Raster: Bildpunkte, deren Mitte im Ring liegt
// -------------------------------------------------------------------------
// Für jede Zeile j (ihre Mitte liegt bei y = j + 0,5) die Spannen der
// Bildpunkte, deren Mitte innen liegt – nach der Gerade-Ungerade-Regel über
// alle übergebenen Ringe (Außenring und Löcher zusammen). Eine Mitte genau
// auf einer Kante zählt nach der üblichen halboffenen Regel (links bzw.
// oben gehört dazu, rechts bzw. unten nicht) – so gehört jede Mitte zu
// genau einer von zwei Flächen, die sich eine Kante teilen.
// Rückgabe: { j0, zeilen } – zeilen[z] gehört zu Zeile j0 + z und ist eine
// flache Liste [von, bis, von, bis, …] (Spalten, beide einschließlich),
// aufsteigend.
// Rechenzeit: so viel wie Zeilen und Kanten-Zeilen-Schnitte – nicht wie die
// Fläche.
function spannen(ringe) {
  let minY = Infinity, maxY = -Infinity;
  const kanten = [];
  for (const ring of ringe) {
    const p = offen(ring);
    if (p.length < 3) continue;
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      if (a[1] === b[1]) continue; // waagerechte Kanten schneiden keine Zeilenmitte
      kanten.push(a, b);
      if (a[1] < minY) minY = a[1];
      if (a[1] > maxY) maxY = a[1];
      if (b[1] < minY) minY = b[1];
      if (b[1] > maxY) maxY = b[1];
    }
  }
  if (!kanten.length) return { j0: 0, zeilen: [] };
  const j0 = Math.ceil(minY - 0.5), j1 = Math.ceil(maxY - 0.5) - 1;
  const schnitte = [];
  for (let j = j0; j <= j1; j++) schnitte.push([]);
  for (let e = 0; e < kanten.length; e += 2) {
    const a = kanten[e], b = kanten[e + 1];
    const lo = Math.min(a[1], b[1]), hi = Math.max(a[1], b[1]);
    const ja = Math.ceil(lo - 0.5), jb = Math.ceil(hi - 0.5) - 1;
    const steigung = (b[0] - a[0]) / (b[1] - a[1]);
    for (let j = ja; j <= jb; j++) schnitte[j - j0].push(a[0] + (j + 0.5 - a[1]) * steigung);
  }
  const zeilen = schnitte.map((xs) => {
    xs.sort((u, v) => u - v);
    const z = [];
    for (let t = 0; t + 1 < xs.length; t += 2) {
      const von = Math.ceil(xs[t] - 0.5), bis = Math.ceil(xs[t + 1] - 0.5) - 1;
      if (bis >= von) z.push(von, bis);
    }
    return z;
  });
  return { j0, zeilen };
}

// Wie viele Bildpunkte liegen in den Spannen?
function spannenZahl(s) {
  let n = 0;
  for (const z of s.zeilen) for (let t = 0; t < z.length; t += 2) n += z[t + 1] - z[t] + 1;
  return n;
}

// Wie viele Bildpunkte liegen in genau einer von zwei Spannen-Listen?
function xorZahl(a, b) {
  if (!a.zeilen.length) return spannenZahl(b);
  if (!b.zeilen.length) return spannenZahl(a);
  const jMin = Math.min(a.j0, b.j0);
  const jMax = Math.max(a.j0 + a.zeilen.length, b.j0 + b.zeilen.length) - 1;
  const leer = [];
  let n = 0;
  for (let j = jMin; j <= jMax; j++) {
    const za = a.zeilen[j - a.j0] || leer, zb = b.zeilen[j - b.j0] || leer;
    let la = 0, lb = 0, gemeinsam = 0;
    for (let t = 0; t < za.length; t += 2) la += za[t + 1] - za[t] + 1;
    for (let t = 0; t < zb.length; t += 2) lb += zb[t + 1] - zb[t] + 1;
    // gemeinsame Bildpunkte: zwei aufsteigende Listen nebeneinander durchgehen
    let s = 0, u = 0;
    while (s < za.length && u < zb.length) {
      const von = Math.max(za[s], zb[u]), bis = Math.min(za[s + 1], zb[u + 1]);
      if (bis >= von) gemeinsam += bis - von + 1;
      if (za[s + 1] < zb[u + 1]) s += 2;
      else u += 2;
    }
    n += la + lb - 2 * gemeinsam;
  }
  return n;
}

// Die Bildpunkte, deren Mitte in den Ringen liegt (Gerade-Ungerade-Regel:
// Außenring und Löcher zusammen übergeben), in einer Maske auf „wert“
// setzen. Was außerhalb des Rasters liegt, bleibt weg.
export function fuelleRinge(maske, breite, hoehe, ringe, wert = 1) {
  const { j0, zeilen } = spannen(ringe);
  for (let z = 0; z < zeilen.length; z++) {
    const j = j0 + z;
    if (j < 0 || j >= hoehe) continue;
    const s = zeilen[z];
    for (let t = 0; t < s.length; t += 2) {
      const von = Math.max(0, s[t]), bis = Math.min(breite - 1, s[t + 1]);
      if (bis >= von) maske.fill(wert, j * breite + von, j * breite + bis + 1);
    }
  }
  return maske;
}
// Dasselbe für einen einzelnen Ring.
export const fuelleRing = (maske, breite, hoehe, ring, wert = 1) => fuelleRinge(maske, breite, hoehe, [ring], wert);

// Wie viele Bildpunkt-Mitten liegen in den Ringen (ohne Raster-Grenzen)?
export const bildpunkteZahl = (ringe) => spannenZahl(spannen(ringe));

// -------------------------------------------------------------------------
// 4. Maske → Formen
// -------------------------------------------------------------------------
// flaechenFormen(maske, breite, hoehe, { minBildpunkte }) → { formen, nummern }
//   maske      je Bildpunkt eine Zahl: ungleich 0 = gehört dazu
//   formen     [{ aussen, loecher, bildpunkte, nummer }] – je
//              zusammenhängende Form ein Außenring und ihre Löcher (Ringe in
//              Rasterkoordinaten, Drehsinn siehe oben), die Zahl ihrer
//              Bildpunkte und ihre Nummer (= Platz in der Liste). Formen mit
//              weniger als minBildpunkte Bildpunkten fallen weg.
//   nummern    Int32Array: je Bildpunkt die Nummer seiner Form, −1 für
//              keine (auch für die weggefallenen)
//
// Zusammenhängend heißt: über eine gemeinsame Kante (4 Nachbarn). Zwei
// Flächen, die sich nur an einer Ecke berühren, bleiben zwei. Der Umriss
// läuft auf den Kanten der Bildpunkte; er hat nur dort Ecken, wo er abbiegt
// (keine doppelten und keine Punkte mitten auf einer geraden Kante).
//
// Berührt sich eine Form selbst an einer Ecke (etwa ein „C“, dessen Enden
// sich schräg berühren), läuft ihr Rand dort nicht zweimal durch denselben
// Punkt: Was die Form dort umschließt, wird ein Loch, das den Außenring an
// dieser Ecke berührt. So ist jeder einzelne Ring einfach (istEinfach) – das
// braucht vereinfache. (Fachwort: Für den Rand gilt die Form an solchen
// Ecken als 8-zusammenhängend, der Rest als 4-zusammenhängend.)
//
// Rechenzeit: linear in der Zahl der Bildpunkte.
// -------------------------------------------------------------------------
// Die vier Richtungen: 0 = Osten, 1 = Süden, 2 = Westen, 3 = Norden
// (Rasterkoordinaten: y wächst nach Süden).
const DX = [1, 0, -1, 0];
const DY = [0, 1, 0, -1];

export function flaechenFormen(maske, breite, hoehe, { minBildpunkte = 1 } = {}) {
  const N = breite * hoehe;
  const marke = new Int32Array(N).fill(-1);
  const stapel = new Int32Array(Math.max(1, N));
  const groesse = [];

  // 1) Zusammenhängende Gebiete markieren (Flutfüllung über 4 Nachbarn).
  //    Die Gebiete bekommen ihre Nummern in der Reihenfolge ihres ersten
  //    Bildpunkts (von Nordwest zeilenweise).
  let zahl = 0;
  for (let k = 0; k < N; k++) {
    if (!maske[k] || marke[k] >= 0) continue;
    const nr = zahl++;
    let oben = 0, n = 0;
    stapel[oben++] = k;
    marke[k] = nr;
    while (oben > 0) {
      const p = stapel[--oben];
      n++;
      const x = p % breite;
      if (x > 0 && maske[p - 1] && marke[p - 1] < 0) { marke[p - 1] = nr; stapel[oben++] = p - 1; }
      if (x + 1 < breite && maske[p + 1] && marke[p + 1] < 0) { marke[p + 1] = nr; stapel[oben++] = p + 1; }
      if (p >= breite && maske[p - breite] && marke[p - breite] < 0) { marke[p - breite] = nr; stapel[oben++] = p - breite; }
      if (p + breite < N && maske[p + breite] && marke[p + breite] < 0) { marke[p + breite] = nr; stapel[oben++] = p + breite; }
    }
    groesse.push(n);
  }

  // 2) Die Formen, die bleiben, und ihre Nummern.
  const nummerVon = new Int32Array(zahl).fill(-1);
  const formen = [];
  for (let nr = 0; nr < zahl; nr++) {
    if (groesse[nr] < minBildpunkte) continue;
    nummerVon[nr] = formen.length;
    formen.push({ aussen: null, loecher: [], bildpunkte: groesse[nr], nummer: formen.length });
  }
  const nummern = new Int32Array(N).fill(-1);
  for (let k = 0; k < N; k++) if (marke[k] >= 0) nummern[k] = nummerVon[marke[k]];

  // 3) Die Ränder verfolgen. Jede Randkante wird mit der Form zur RECHTEN
  //    abgelaufen (Rasterkoordinaten). Sie gehört zu genau einer Seite eines
  //    Bildpunkts der Form: Seite 0 oben, 1 rechts, 2 unten, 3 links – und
  //    die Seite ist zugleich die Richtung, in der sie abgelaufen wird.
  //    „besucht“ merkt sich je Bildpunkt die schon abgelaufenen Seiten.
  const besucht = new Uint8Array(N);
  const drin = (x, y, nr) => x >= 0 && y >= 0 && x < breite && y < hoehe && marke[y * breite + x] === nr;
  const SX = [0, 1, 0, -1], SY = [-1, 0, 1, 0]; // Nachbar hinter Seite 0 … 3
  for (let k = 0; k < N; k++) {
    const nr = marke[k];
    if (nr < 0 || nummerVon[nr] < 0) continue;
    const x = k % breite, y = (k - x) / breite;
    for (let seite = 0; seite < 4; seite++) {
      if (besucht[k] & (1 << seite)) continue;
      if (drin(x + SX[seite], y + SY[seite], nr)) continue;
      // Startpunkt der Kante: oben links → Osten, oben rechts → Süden,
      // unten rechts → Westen, unten links → Norden.
      const sx = seite === 1 || seite === 2 ? x + 1 : x;
      const sy = seite === 2 || seite === 3 ? y + 1 : y;
      const ring = verfolgeRand(sx, sy, seite, nr, drin, besucht, breite, N);
      const form = formen[nummerVon[nr]];
      // So abgelaufen hat der Außenring eine positive Fläche, jedes Loch eine
      // negative; danach wird gewendet (Drehsinn siehe oben).
      const p = offen(ring).reverse();
      if (flaecheMitVorzeichen(ring) > 0 && !form.aussen) form.aussen = geschlossen(p);
      else form.loecher.push(geschlossen(p));
    }
  }
  return { formen, nummern };
}

// Einen Rand ablaufen, bis er sich schließt. Start: Ecke (x0, y0), Richtung
// d0. An jeder Ecke wird nach den beiden Bildpunkten voraus entschieden:
// Gehört der linke zur Form, biegt der Rand links ab; sonst, wenn der rechte
// dazugehört, geht er geradeaus; sonst biegt er rechts ab. (Gehört schräg
// voraus links ein Bildpunkt dazu, der rechts nicht, biegt er also links ab
// – das ist die Regel für Formen, die sich an einer Ecke selbst berühren,
// siehe oben.) Gemerkt werden nur die Ecken, an denen er abbiegt.
function verfolgeRand(x0, y0, d0, nr, drin, besucht, breite, N) {
  let x = x0, y = y0, d = d0;
  const punkte = [];
  let schritte = 0;
  do {
    // Die Kante von (x, y) in Richtung d hat ihren Bildpunkt rechts:
    // Osten → (x, y), Süden → (x − 1, y), Westen → (x − 1, y − 1),
    // Norden → (x, y − 1).
    const px = d === 1 || d === 2 ? x - 1 : x;
    const py = d === 2 || d === 3 ? y - 1 : y;
    besucht[py * breite + px] |= 1 << d;
    x += DX[d];
    y += DY[d];
    // Die beiden Bildpunkte voraus (links und rechts der Blickrichtung).
    let lx, ly, rx, ry;
    if (d === 0) { lx = x; ly = y - 1; rx = x; ry = y; }
    else if (d === 1) { lx = x; ly = y; rx = x - 1; ry = y; }
    else if (d === 2) { lx = x - 1; ly = y; rx = x - 1; ry = y - 1; }
    else { lx = x - 1; ly = y - 1; rx = x; ry = y - 1; }
    let neu;
    if (drin(lx, ly, nr)) neu = (d + 3) % 4; // links abbiegen
    else if (drin(rx, ry, nr)) neu = d; // geradeaus
    else neu = (d + 1) % 4; // rechts abbiegen
    if (neu !== d) punkte.push([x, y]);
    d = neu;
    if (++schritte > 4 * N + 8) throw new Error("umriss.js: Der Rand schließt sich nicht (Fehler im Programm).");
  } while (x !== x0 || y !== y0 || d !== d0);
  return geschlossen(punkte);
}

// -------------------------------------------------------------------------
// 5. Abkürzungen, die nichts Verbotenes kreuzen oder einschließen
// -------------------------------------------------------------------------
// freiAusMaske(verboten, breite, hoehe) → (a, b, kette) => true/false
// Darf die Strecke a–b (Rasterkoordinaten) einen Teil des Rands ersetzen?
// verboten[k] ungleich 0 heißt: Bildpunkt k ist verboten (etwa ein Gebäude).
//   1. Die Strecke läuft durch keinen verbotenen Bildpunkt. Gezählt wird
//      jeder Bildpunkt, durch dessen INNERES sie ein Stück läuft – genau, nicht
//      abgetastet: Die Strecke wird an allen Gitterlinien zerlegt, und je
//      Stück entscheidet seine Mitte. Läuft ein Stück genau auf einer Kante
//      zwischen zwei Bildpunkten, ist es nur verboten, wenn beide Bildpunkte
//      verboten sind (dann läuft es mitten durchs Gebäude); am Rand eines
//      Gebäudes entlang ist erlaubt, eine Ecke nur zu berühren auch.
//   2. Wird „kette“ übergeben – der Teil des Rands, den die Strecke ersetzt
//      (von a bis b) –, darf auch die Fläche zwischen Strecke und Kette keine
//      verbotene Bildpunkt-Mitte enthalten. Sonst schlösse eine Abkürzung quer
//      über eine Bucht ein Gebäude in der Bucht ein, ohne es zu kreuzen.
// Außerhalb des Rasters ist alles erlaubt.
// Schnell: Einmal am Anfang wird gezählt, wie viele verbotene Bildpunkte in
// jedem Rechteck ab der linken oberen Ecke liegen (Summentabelle). Liegt im
// Rechteck um Strecke und Kette gar nichts Verbotenes – der Normalfall,
// Gebäude sind selten –, ist die Antwort sofort „frei“.
export function freiAusMaske(verboten, breite, hoehe) {
  const W1 = breite + 1;
  const summe = new Int32Array(W1 * (hoehe + 1));
  for (let j = 0; j < hoehe; j++) {
    let zeile = 0;
    for (let i = 0; i < breite; i++) {
      if (verboten[j * breite + i]) zeile++;
      summe[(j + 1) * W1 + i + 1] = summe[j * W1 + i + 1] + zeile;
    }
  }
  // Zahl der verbotenen Bildpunkte in den Spalten x0 … x1, Zeilen y0 … y1.
  const zahlIm = (x0, y0, x1, y1) => {
    x0 = Math.max(0, x0); y0 = Math.max(0, y0);
    x1 = Math.min(breite - 1, x1); y1 = Math.min(hoehe - 1, y1);
    if (x1 < x0 || y1 < y0) return 0;
    return summe[(y1 + 1) * W1 + x1 + 1] - summe[y0 * W1 + x1 + 1] - summe[(y1 + 1) * W1 + x0] + summe[y0 * W1 + x0];
  };
  const verbotenBei = (i, j) => i >= 0 && j >= 0 && i < breite && j < hoehe && !!verboten[j * breite + i];
  const streckeFrei = (a, b) => {
    const ax = a[0], ay = a[1], dx = b[0] - ax, dy = b[1] - ay;
    const t = [0, 1];
    if (dx !== 0) {
      const x0 = Math.min(ax, b[0]), x1 = Math.max(ax, b[0]);
      for (let X = Math.floor(x0) + 1; X < x1; X++) t.push((X - ax) / dx);
    }
    if (dy !== 0) {
      const y0 = Math.min(ay, b[1]), y1 = Math.max(ay, b[1]);
      for (let Y = Math.floor(y0) + 1; Y < y1; Y++) t.push((Y - ay) / dy);
    }
    t.sort((u, v) => u - v);
    for (let i = 0; i + 1 < t.length; i++) {
      if (t[i + 1] - t[i] < 1e-12) continue;
      const m = (t[i] + t[i + 1]) / 2;
      const x = ax + m * dx, y = ay + m * dy;
      if (dx === 0 && Number.isInteger(x)) {
        // genau auf einer senkrechten Kante: verboten nur zwischen zwei Verbotenen
        if (verbotenBei(x - 1, Math.floor(y)) && verbotenBei(x, Math.floor(y))) return false;
        continue;
      }
      if (dy === 0 && Number.isInteger(y)) {
        if (verbotenBei(Math.floor(x), y - 1) && verbotenBei(Math.floor(x), y)) return false;
        continue;
      }
      if (verbotenBei(Math.floor(x), Math.floor(y))) return false;
    }
    return true;
  };
  return (a, b, kette) => {
    // Erst der schnelle Blick: Liegt im Rechteck um alles überhaupt etwas
    // Verbotenes (ein Bildpunkt Rand – für Strecken auf einer Kante)?
    let minX = Math.min(a[0], b[0]), maxX = Math.max(a[0], b[0]), minY = Math.min(a[1], b[1]), maxY = Math.max(a[1], b[1]);
    for (const q of kette || []) {
      if (q[0] < minX) minX = q[0];
      if (q[0] > maxX) maxX = q[0];
      if (q[1] < minY) minY = q[1];
      if (q[1] > maxY) maxY = q[1];
    }
    if (zahlIm(Math.floor(minX) - 1, Math.floor(minY) - 1, Math.ceil(maxX), Math.ceil(maxY)) === 0) return true;
    if (!streckeFrei(a, b)) return false;
    if (!kette || kette.length < 3) return true;
    // Die Fläche zwischen Strecke und Kette: die Kette, mit der Strecke
    // geschlossen (Gerade-Ungerade-Regel – liegt die Kette auf beiden Seiten
    // der Strecke, zählen beide Seiten).
    const { j0, zeilen } = spannen([[...kette, kette[0]]]);
    for (let z = 0; z < zeilen.length; z++) {
      const j = j0 + z;
      if (j < 0 || j >= hoehe) continue;
      const sp = zeilen[z];
      for (let q = 0; q < sp.length; q += 2) {
        if (zahlIm(sp[q], j, sp[q + 1], j) > 0) return false;
      }
    }
    return true;
  };
}

// -------------------------------------------------------------------------
// 6. Vereinfachen
// -------------------------------------------------------------------------
// Schnittlinien: Wird eine Fläche geteilt (ohneLoecher, hoechstensEcken),
// bekommt jedes Teil die Schnittlinie als Grenze mit – eine Halbebene
// { n, c }: Punkte p mit n · p ≤ c gehören zur Seite des Teils. Beim
// Vereinfachen bleiben dann die Enden jedes Schnitts feste Ecken, und keine
// angepasste Ecke wandert über die Linie. So stoßen die Nachbarteile genau
// aneinander: keine Lücke, keine Überlappung.
const AUF_LINIE = 1e-6;
const aufLinie = (q, s) => Math.abs(s.n[0] * q[0] + s.n[1] * q[1] - s.c) <= AUF_LINIE;
const innerhalb = (q, schnitte) => schnitte.every((s) => s.n[0] * q[0] + s.n[1] * q[1] <= s.c + AUF_LINIE);
// Die festen Ecken eines Rings: wo ein Stück Rand auf einer Schnittlinie
// beginnt oder endet (Punkte mitten auf einem geraden Stück der Linie sind
// nicht fest – sie dürfen wegfallen, das ändert nichts). Rückgabe:
// Uint8Array je Ecke – oder null ohne Schnitte.
function festeEcken(p, schnitte) {
  if (!schnitte || !schnitte.length) return null;
  const n = p.length;
  // Auf welcher Schnittlinie liegt die Seite i (von Ecke i zu Ecke i + 1)?
  const linie = new Int32Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    const a = p[i], b = p[(i + 1) % n];
    for (let k = 0; k < schnitte.length; k++) if (aufLinie(a, schnitte[k]) && aufLinie(b, schnitte[k])) { linie[i] = k; break; }
  }
  const fest = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const davor = linie[(i + n - 1) % n], danach = linie[i];
    if (davor !== danach && (davor >= 0 || danach >= 0)) fest[i] = 1;
  }
  return fest;
}

// vereinfache(ring, { toleranz, frei, anpassen, schnitte }) → Ring
// Douglas–Peucker für geschlossene Ringe: Eine Ecke fällt weg, wenn sie
// höchstens „toleranz“ neben der Abkürzung liegt, die sie ersetzt – aber nur,
// wenn frei(a, b, kette) die Abkürzung erlaubt (etwa: nicht durch ein
// Gebäude und um keins herum – kette ist der Teil des Rands von a bis b, den
// sie ersetzt; siehe freiAusMaske). Ohne „frei“ ist jede Abkürzung erlaubt.
// Begonnen wird an zwei weit auseinander liegenden Punkten des Rings (der
// am weitesten vom ersten entfernte und der am weitesten von diesem) und an
// den festen Ecken (Schnittlinien, siehe oben); die Wege zwischen ihnen
// werden einzeln vereinfacht.
// Nie weniger als 3 Ecken. Kreuzt oder berührt sich das Ergebnis selbst,
// gilt die feinere Fassung (halbe Toleranz, notfalls der Ring selbst).
// anpassen: true – die Seiten danach an den ursprünglichen Rand anpassen
// (passeAn, siehe unten); so rechnet vereinfacheBis.
export function vereinfache(ring, { toleranz = 1, frei = null, anpassen = false, schnitte = [] } = {}) {
  const p = offen(ring);
  if (p.length <= 3) return geschlossen(p);
  const fest = festeEcken(p, schnitte);
  const idx = dpIndizes(p, toleranz, frei, fest);
  return geschlossen(anpassen ? passeAn(p, idx, frei, fest, schnitte) : idx.map((i) => p[i]));
}

// Douglas–Peucker mit Rückfall auf feinere Toleranzen, bis das Ergebnis
// einfach ist. Rückgabe: die Nummern der Ecken, die bleiben (aufsteigend).
function dpIndizes(p, toleranz, frei, fest) {
  let tol = Math.max(0, Number(toleranz) || 0);
  for (;;) {
    const idx = douglasPeucker(p, tol, frei, fest);
    if (idx.length >= 3 && istEinfach(idx.map((i) => p[i]))) return idx;
    if (tol === 0) return p.map((_, i) => i);
    tol = tol > 0.02 ? tol / 2 : 0;
  }
}

function douglasPeucker(p, tol, frei, fest) {
  const n = p.length;
  // Zwei Anker, weit auseinander.
  let a = 0, best = -1;
  for (let i = 0; i < n; i++) {
    const d = (p[i][0] - p[0][0]) ** 2 + (p[i][1] - p[0][1]) ** 2;
    if (d > best) { best = d; a = i; }
  }
  let b = a;
  best = -1;
  for (let i = 0; i < n; i++) {
    const d = (p[i][0] - p[a][0]) ** 2 + (p[i][1] - p[a][1]) ** 2;
    if (d > best) { best = d; b = i; }
  }
  if (a === b) return [0];
  const behalten = new Uint8Array(n);
  behalten[a] = behalten[b] = 1;
  if (fest) for (let i = 0; i < n; i++) if (fest[i]) behalten[i] = 1;
  const start = [];
  for (let i = 0; i < n; i++) if (behalten[i]) start.push(i);
  for (let t = 0; t < start.length; t++) kette(p, start[t], start[(t + 1) % start.length], tol, frei, behalten);
  const zahl = () => behalten.reduce((s, v) => s + v, 0);
  let erzwungen = false;
  if (zahl() < 3) {
    // Nie weniger als drei Ecken: in beiden Wegen den weitesten Punkt dazu.
    for (const [s, e] of [[a, b], [b, a]]) {
      const k = weitester(p, s, e);
      if (k >= 0) behalten[k] = 1;
    }
    erzwungen = true;
  }
  const idx = [];
  for (let i = 0; i < n; i++) if (behalten[i]) idx.push(i);
  // Die erzwungenen Seiten hat „frei“ noch nicht gesehen: Ist eine davon
  // nicht frei, bleibt der ganze Ring (er ist es immer).
  if (erzwungen && frei) {
    for (let t = 0; t < idx.length; t++) {
      const i = idx[t], j = idx[(t + 1) % idx.length];
      if (!frei(p[i], p[j], kettenPunkte(p, i, j))) return p.map((_, q) => q);
    }
  }
  return idx;
}

// Der Punkt zwischen s und e (vorwärts im Ring) mit dem größten Abstand zur
// Strecke s–e – oder −1, wenn keiner dazwischen liegt.
function weitester(p, s, e) {
  const n = p.length, m = (e - s + n) % n;
  let k = -1, dmax = -1;
  for (let t = 1; t < m; t++) {
    const q = (s + t) % n;
    const d = abstand2ZurStrecke(p[q][0], p[q][1], p[s], p[e]);
    if (d > dmax) { dmax = d; k = q; }
  }
  return k;
}

// Einen Weg im Ring (von s vorwärts bis e) vereinfachen: Merkt sich in
// „behalten“, welche Ecken bleiben. Ohne Rekursion (eigener Stapel) – auch
// Ringe mit vielen tausend Ecken gehen.
function kette(p, s, e, tol, frei, behalten) {
  const n = p.length;
  const stapel = [[s, e]];
  const tol2 = tol * tol;
  while (stapel.length) {
    const [i, j] = stapel.pop();
    const m = (j - i + n) % n;
    if (m < 2) continue;
    let k = -1, dmax = -1;
    for (let t = 1; t < m; t++) {
      const q = (i + t) % n;
      const d = abstand2ZurStrecke(p[q][0], p[q][1], p[i], p[j]);
      if (d > dmax) { dmax = d; k = q; }
    }
    if (dmax <= tol2 && (!frei || frei(p[i], p[j], kettenPunkte(p, i, j)))) continue; // Abkürzung gilt
    behalten[k] = 1;
    stapel.push([i, k], [k, j]);
  }
}

// Die Ecken eines vereinfachten Rings an den ursprünglichen Rand anpassen.
// Douglas–Peucker behält Punkte des ursprünglichen Rands – im Raster sind das
// die Ecken der Treppenstufen, und die liegen bis zu einem halben Bildpunkt
// neben dem wahren Rand (bei einem 0,8 m schmalen Weg sind das schon gut 10 %
// seiner Breite). Darum wird jede Seite die Ausgleichsgerade durch den Teil
// des ursprünglichen Rands, den sie ersetzt (gleichmäßig abgetastet: alle
// halben Bildpunkte ein Punkt); die neuen Ecken sind die Schnittpunkte
// benachbarter Geraden. So laufen die Seiten mitten durch die Stufen – dort,
// wo der wahre Rand verläuft –, und eine gerade Kante entlang der
// Bildpunkte bleibt genau, wo sie ist.
// Laufen zwei Seiten fast parallel (unter 8 Grad), kommt die Ecke auf beide
// Geraden (in die Mitte zwischen den Lotfußpunkten). Die alte Ecke bleibt,
// wo die neue mehr als MAX_VERSCHIEBUNG Bildpunkte wandern würde, wo sie
// über eine Schnittlinie wanderte, an festen Ecken (fest) und an beiden
// Enden einer Seite, die durch Verbotenes liefe oder Verbotenes einschlösse
// (frei). Überschnitte sich der Ring dann selbst, bleibt es bei
// Douglas–Peucker.
// p: der ursprüngliche Ring (offen), idx: die Nummern der behaltenen Ecken.
// Rückgabe: die Ecken (offen).
const MAX_VERSCHIEBUNG = 2;
const SIN_FAST_PARALLEL = Math.sin((8 * Math.PI) / 180);
function passeAn(p, idx, frei, fest = null, schnitte = []) {
  const n = p.length, m = idx.length;
  const alt = idx.map((i) => p[i]);
  if (m < 3) return alt;
  // 1) Je Seite die Ausgleichsgerade (Schwerpunkt und Hauptrichtung).
  const geraden = [];
  for (let s = 0; s < m; s++) {
    const a = idx[s], b = idx[(s + 1) % m];
    const schritte = (b - a + n) % n || n;
    let sw = 0, sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0;
    for (let t = 0; t < schritte; t++) {
      const q0 = p[(a + t) % n], q1 = p[(a + t + 1) % n];
      const l = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]);
      if (l === 0) continue;
      const teile = Math.max(1, Math.ceil(l / 0.5)), w = l / teile;
      for (let u = 0; u < teile; u++) {
        const f = (u + 0.5) / teile;
        const x = q0[0] + f * (q1[0] - q0[0]) - alt[s][0], y = q0[1] + f * (q1[1] - q0[1]) - alt[s][1];
        sw += w; sx += w * x; sy += w * y; sxx += w * x * x; sxy += w * x * y; syy += w * y * y;
      }
    }
    if (!(sw > 0)) return alt;
    const cx = sx / sw, cy = sy / sw;
    const vxx = sxx / sw - cx * cx, vxy = sxy / sw - cx * cy, vyy = syy / sw - cy * cy;
    const winkel = 0.5 * Math.atan2(2 * vxy, vxx - vyy);
    geraden.push({ c: [cx + alt[s][0], cy + alt[s][1]], d: [Math.cos(winkel), Math.sin(winkel)] });
  }
  // 2) Die neuen Ecken: Schnitt der Geraden davor und danach. Laufen beide
  //    fast parallel, ist ihr Schnittpunkt unsicher (er kann weit weg
  //    liegen): Dann kommt die Ecke auf beide Geraden – in die Mitte
  //    zwischen ihren Lotfußpunkten.
  const lot = (g, q) => {
    const t = (q[0] - g.c[0]) * g.d[0] + (q[1] - g.c[1]) * g.d[1];
    return [g.c[0] + t * g.d[0], g.c[1] + t * g.d[1]];
  };
  const neu = alt.slice();
  for (let s = 0; s < m; s++) {
    if (fest && fest[idx[s]]) continue;
    const g1 = geraden[(s + m - 1) % m], g2 = geraden[s];
    const kreuz = g1.d[0] * g2.d[1] - g1.d[1] * g2.d[0];
    let x, y;
    if (Math.abs(kreuz) < SIN_FAST_PARALLEL) {
      const a = lot(g1, alt[s]), b = lot(g2, alt[s]);
      x = (a[0] + b[0]) / 2;
      y = (a[1] + b[1]) / 2;
    } else {
      const t = ((g2.c[0] - g1.c[0]) * g2.d[1] - (g2.c[1] - g1.c[1]) * g2.d[0]) / kreuz;
      x = g1.c[0] + t * g1.d[0];
      y = g1.c[1] + t * g1.d[1];
    }
    if (Math.hypot(x - alt[s][0], y - alt[s][1]) > MAX_VERSCHIEBUNG) continue;
    if (schnitte.length && !innerhalb([x, y], schnitte)) continue;
    neu[s] = [x, y];
  }
  // 3) Keine Seite durch Verbotenes: dort die alten Ecken (die Seiten von
  //    Douglas–Peucker sind frei). Wiederholen, bis nichts mehr kreuzt.
  if (frei) {
    for (let runde = 0, geaendert = true; geaendert && runde <= m; runde++) {
      geaendert = false;
      for (let s = 0; s < m; s++) {
        const s2 = (s + 1) % m;
        if (neu[s] === alt[s] && neu[s2] === alt[s2]) continue;
        if (frei(neu[s], neu[s2], [neu[s], ...kettenPunkte(p, idx[s], idx[s2]), neu[s2]])) continue;
        neu[s] = alt[s];
        neu[s2] = alt[s2];
        geaendert = true;
      }
    }
  }
  return istEinfach(neu) ? neu : alt;
}

// Die Punkte des Rings von i vorwärts bis j (beide eingeschlossen).
function kettenPunkte(p, i, j) {
  const n = p.length, kette = [];
  for (let t = i; ; t = (t + 1) % n) {
    kette.push(p[t]);
    if (t === j) break;
  }
  return kette;
}

// formAenderung(roh, einfach) → Zahl der Bildpunkte, deren Mitte nur in
// einem der beiden Ringe liegt (Rasterkoordinaten). Das ist die Fläche, um
// die sich die Form beim Vereinfachen ändert – im Raster gezählt, nicht
// verschnitten: schneller, und genau das, was man auf dem Luftbild sieht.
// (Der Test prüft es einmal mit polygon-clipping nach.)
export const formAenderung = (roh, einfach) => xorZahl(spannen([roh]), spannen([einfach]));

// vereinfacheBis(ring, { maxAenderung, randBildpunkte, frei, schnitte }) → Ring
// Die gröbste Vereinfachung (Toleranz von 8 bis 0,25 Bildpunkten, siehe
// TOLERANZEN), bei der sich die Form um höchstens
//   max(maxAenderung · Fläche, randBildpunkte · Umfang)
// Bildpunkte ändert (Fläche des Rings, Umfang der vereinfachten Fassung –
// ohne die Treppenstufen des Rasters, die den Umfang verlängern würden) –
// und bei der höchstens maxAenderung · Fläche Bildpunkte der Form wegfallen.
// Diese zweite Grenze sorgt dafür, dass die Teile zusammen immer mindestens
// 97 % der Ausgangsform decken (Bauplan 2.2); die erste (Regel G) lässt bei
// schmalen Wegen etwas mehr Spiel, damit sie nicht in Stücke zerfallen.
// Je Toleranz wird zuerst die an den Rand angepasste Fassung probiert
// (passeAn), dann die reine. Reicht keine, kommt der Ring nur ohne Punkte
// auf geraden Kanten. Der Ring hat keine Löcher (vorher ohneLoecher).
// schnitte: die Schnittlinien des Teils (siehe oben), sonst keine.
export function vereinfacheBis(ring, einstellungen = {}) {
  const E = { ...STANDARD, schnitte: [], ...einstellungen };
  const p = offen(ring);
  if (p.length <= 3) return geschlossen(p);
  const fest = festeEcken(p, E.schnitte);
  const roh = spannen([p]);
  const flaeche = ringFlaeche(p);
  const zahlRoh = spannenZahl(roh);
  for (const toleranz of TOLERANZEN) {
    const idx = dpIndizes(p, toleranz, E.frei, fest);
    for (const kandidat of [geschlossen(passeAn(p, idx, E.frei, fest, E.schnitte)), geschlossen(idx.map((i) => p[i]))]) {
      const s = spannen([kandidat]);
      const aenderung = xorZahl(roh, s);
      // Wie viele Bildpunkte der Form fallen weg? Aus der Zahl beider Formen
      // und ihrer Änderung: |A ohne B| = (|A| − |B| + |A △ B|) / 2.
      const weg = (zahlRoh - spannenZahl(s) + aenderung) / 2;
      if (aenderung <= Math.max(E.maxAenderung * flaeche, E.randBildpunkte * umfang(kandidat)) && weg <= E.maxAenderung * flaeche) return kandidat;
    }
  }
  return vereinfache(p, { toleranz: 0, frei: E.frei, schnitte: E.schnitte });
}

// -------------------------------------------------------------------------
// 7. Löcher
// -------------------------------------------------------------------------
// ohneLoecher(form, { fuellen, minTeilBildpunkte }) → [Ring]
// Eine Fläche im Plan hat keine Löcher. Darum:
//   - Ein Loch, das fuellen(loch, form) annimmt (true), verschwindet: Die
//     Fläche geht darüber hinweg (etwa Rauschen, ein Gully, eine Krone über
//     dem Rasen – das entscheidet, wer fuellen übergibt).
//   - Jedes andere Loch wird aufgetrennt: Ein senkrechter Schnitt (Norden–
//     Süden) durch einen Punkt im Innern des Lochs teilt die Form in eine
//     westliche und eine östliche Hälfte; in beiden ist das Loch dann eine
//     Bucht am Rand. Das wiederholt sich, bis kein Loch mehr übrig ist.
//     Der Schnitt läuft auf einer Kante zwischen zwei Bildpunkten (ganze
//     Zahl) – so bestehen die Teile weiter aus ganzen Bildpunkten.
//   - Teile mit weniger als minTeilBildpunkte Bildpunkten fallen weg.
// Rückgabe: die Außenringe der Teile (Drehsinn siehe oben).
export function ohneLoecher(form, einstellungen = {}) {
  return ohneLoecherMitSchnitten(form, einstellungen).map((t) => t.ring);
}

// Dasselbe, je Teil mit seinen Schnittlinien: [{ ring, schnitte }].
function ohneLoecherMitSchnitten(form, { fuellen = null, minTeilBildpunkte = STANDARD.minTeilBildpunkte } = {}) {
  const aussen = offen(form && form.aussen);
  if (aussen.length < 3) return [];
  const bleiben = (form.loecher || []).filter((l) => offen(l).length >= 3 && !(fuellen && fuellen(l, form)));
  if (!bleiben.length) return [{ ring: alsAussenring(aussen), schnitte: [] }];
  const arbeit = [{ flaeche: [geschlossen(aussen), ...bleiben.map((l) => geschlossen(offen(l)))], schnitte: [] }];
  const fertig = [];
  // Jeder Schnitt öffnet mindestens ein Loch – mehr Schnitte als Löcher
  // braucht es nie. Nur als Schutz (etwa bei einem Rechenfehler in
  // polygon-clipping): Danach werden die übrigen Löcher gefüllt.
  const maxSchnitte = bleiben.length + 5;
  let zahlSchnitte = 0;
  while (arbeit.length) {
    const { flaeche, schnitte } = arbeit.pop();
    if (flaeche.length === 1 || zahlSchnitte >= maxSchnitte) {
      fertig.push({ ring: alsAussenring(flaeche[0]), schnitte });
      continue;
    }
    zahlSchnitte++;
    const loch = flaeche[1];
    const x = Math.floor(innenpunkt(loch)[0]);
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const [px, py] of flaeche[0]) {
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }
    // Westen: x ≤ Schnitt (n = [1, 0]); Osten: x ≥ Schnitt (n = [−1, 0]).
    const haelften = [
      { ring: rechteckRing(minX - 1, minY - 1, x, maxY + 1), schnitt: { n: [1, 0], c: x } },
      { ring: rechteckRing(x, minY - 1, maxX + 1, maxY + 1), schnitt: { n: [-1, 0], c: -x } },
    ];
    for (const { ring, schnitt } of haelften) {
      for (const roh of polygonClipping.intersection([flaeche], [ring])) {
        const teil = roh.map(saeubere).filter((r) => r.length >= 4);
        if (!teil.length) continue;
        const netto = ringFlaeche(teil[0]) - teil.slice(1).reduce((s, l) => s + ringFlaeche(l), 0);
        if (netto < minTeilBildpunkte) continue;
        arbeit.push({ flaeche: teil, schnitte: [...schnitte, schnitt] });
      }
    }
  }
  return fertig;
}

const rechteckRing = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];

// Ein Ring aus polygon-clipping, gesäubert: Zahlen, die bis auf einen
// Rundungsrest ganz sind, werden ganz (die Teile bleiben auf den Kanten der
// Bildpunkte), fast gleiche Nachbarpunkte fallen zusammen (offen).
const saeubere = (ring) => geschlossen(offen(ring.map(([x, y]) => [Math.abs(x - Math.round(x)) <= 1e-9 ? Math.round(x) : x, Math.abs(y - Math.round(y)) <= 1e-9 ? Math.round(y) : y])));

// -------------------------------------------------------------------------
// 8. Höchstens 24 Ecken
// -------------------------------------------------------------------------
// hoechstensEcken(form, { maxEcken, maxAenderung, randBildpunkte, frei,
//                         fuellen, minTeilBildpunkte })
//   → { ringe: [Ring], geteilt, notbehelf }
// Erst ohneLoecher, dann vereinfacheBis. Hat ein Ring danach noch mehr als
// maxEcken Ecken, wird er geteilt – an der Mittellinie quer zur längeren
// Seite seines kleinsten Rechtecks (ein langer Weg also in der Mitte quer
// durch) – und jedes Teil wird neu vereinfacht (und, wenn nötig, wieder
// geteilt). Geteilt wird immer der ursprüngliche Umriss, nicht der
// vereinfachte: So addieren sich die kleinen Änderungen nicht. Die Teile
// stoßen an ihren Schnittlinien genau aneinander (siehe „Schnittlinien“).
// Jeder Ring hat am Ende höchstens maxEcken Ecken, kein Loch und
// überschneidet sich nicht selbst; zusammen decken sie mindestens 97 % der
// Form (ohne die gefüllten Löcher – die kommen dazu), siehe vereinfacheBis –
// bis auf Teile, die beim Auftrennen oder Teilen kleiner als
// minTeilBildpunkte werden: Die fallen weg (bei stark zerfransten kleinen
// Formen gemessen: höchstens gut 0,3 m²).
// Ausnahme (notbehelf: true): Ein Teil, das kleiner als MIN_TEILBAR ·
// minTeilBildpunkte ist (oder nach MAX_TEILUNGEN Teilungen), wird möglichst
// nicht mehr geteilt – seine Teile fielen sonst unter minTeilBildpunkte und
// weg. Es wird so fein wie möglich mit höchstens maxEcken Ecken vereinfacht
// (nie durch Verbotenes); dabei kann mehr als erlaubt wegfallen. Geht auch
// das nicht, wird es doch geteilt, und nach MAX_TEILUNGEN fällt es weg. (Das
// trifft nur sehr kleine, zerfranste Formen, etwa Rauschen von wenigen m².)
// geteilt: true, wenn mehr als ein Ring herauskam (durch ein Loch oder
// durch zu viele Ecken).
const MIN_TEILBAR = 8; // · minTeilBildpunkte (20) = 160 Bildpunkte, gut 3,5 m²
export function hoechstensEcken(form, einstellungen = {}) {
  const E = { ...STANDARD, ...einstellungen };
  const ringe = [];
  let notbehelf = false;
  const bearbeite = ({ ring, schnitte }, tiefe) => {
    const einfach = vereinfacheBis(ring, { ...E, schnitte });
    if (eckenZahl(einfach) <= E.maxEcken) {
      ringe.push(alsAussenring(einfach));
      return;
    }
    if (tiefe >= MAX_TEILUNGEN || ringFlaeche(ring) < MIN_TEILBAR * E.minTeilBildpunkte) {
      notbehelf = true;
      const grob = erzwinge(ring, { ...E, schnitte });
      if (grob) {
        ringe.push(alsAussenring(grob));
        return;
      }
      // Auch grob geht es nicht, ohne durch Verbotenes zu schneiden: dann
      // doch teilen – nach MAX_TEILUNGEN Teilungen fällt das Teil weg.
      if (tiefe >= MAX_TEILUNGEN) return;
    }
    for (const teil of teileQuer(ring, schnitte)) {
      if (ringFlaeche(teil.ring) >= E.minTeilBildpunkte) bearbeite(teil, tiefe + 1);
    }
  };
  for (const teil of ohneLoecherMitSchnitten(form, E)) bearbeite(teil, 0);
  return { ringe, geteilt: ringe.length > 1, notbehelf };
}

// Einen Ring quer teilen: an der Mittellinie seines kleinsten Rechtecks,
// quer zur längeren Seite. Rückgabe: die Teile mit ihren Schnittlinien
// [{ ring, schnitte }] (bei einer U-Form können auf einer Seite auch zwei
// Teile liegen).
// Die Schnittlinie liegt VERSATZ_QUER Bildpunkte neben der Mitte: Läuft sie
// schräg (etwa mit Steigung ½), träfe sie sonst Bildpunkt-Mitten genau –
// und je nach Rundung zählten dann beide Teile diese Mitte (oder keins).
const VERSATZ_QUER = 0.0137;
function teileQuer(ring, schnitte = []) {
  const r = kleinstesRechteck(offen(ring));
  const u = r.richtung, v = [-u[1], u[0]];
  const m = [r.mitte[0] + VERSATZ_QUER * u[0], r.mitte[1] + VERSATZ_QUER * u[1]];
  const weit = 4 * (r.laenge + r.breite + 10);
  const P = (s, t) => [m[0] + s * u[0] + t * v[0], m[1] + s * u[1] + t * v[1]];
  const mu = m[0] * u[0] + m[1] * u[1];
  const haelften = [
    // hinten: (p − m) · u ≤ 0; vorne: (p − m) · u ≥ 0
    { ring: [P(0, -weit), P(0, weit), P(-weit, weit), P(-weit, -weit), P(0, -weit)], schnitt: { n: [u[0], u[1]], c: mu } },
    { ring: [P(0, -weit), P(weit, -weit), P(weit, weit), P(0, weit), P(0, -weit)], schnitt: { n: [-u[0], -u[1]], c: -mu } },
  ];
  const teile = [];
  for (const { ring: halb, schnitt } of haelften) {
    for (const teil of polygonClipping.intersection([geschlossen(offen(ring))], [halb])) {
      const r0 = saeubere(teil[0]);
      if (r0.length >= 4) teile.push({ ring: r0, schnitte: [...schnitte, schnitt] });
    }
  }
  return teile;
}

// Notbehelf: die feinste Vereinfachung (angepasst), die höchstens maxEcken
// Ecken hat – ohne Rücksicht auf die erlaubte Änderung, aber weiter ohne
// Verbotenes (frei) und ohne über Schnittlinien zu wandern. Klappt das
// nicht (etwa, weil die Form eng um Gebäude läuft): null.
function erzwinge(ring, E) {
  const stufen = [...TOLERANZEN].reverse().concat([12, 16, 24, 32, 48, 64, 128, 256, 512, 1024, 4096]);
  for (const toleranz of stufen) {
    const r = vereinfache(ring, { toleranz, frei: E.frei, anpassen: true, schnitte: E.schnitte });
    if (eckenZahl(r) <= E.maxEcken) return r;
  }
  return null;
}

// -------------------------------------------------------------------------
// 9. Maße
// -------------------------------------------------------------------------
// Konvexe Hülle (Verfahren von Andrew): die Ecken gegen den Uhrzeiger
// (mathematischer Sinn), ohne doppelte Punkte.
function konvexeHuelle(punkte) {
  const p = punkte.map((q) => [q[0], q[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const eindeutig = p.filter((q, i) => i === 0 || q[0] !== p[i - 1][0] || q[1] !== p[i - 1][1]);
  if (eindeutig.length <= 2) return eindeutig;
  const kreuz = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const unten = [], oben = [];
  for (const q of eindeutig) {
    while (unten.length >= 2 && kreuz(unten[unten.length - 2], unten[unten.length - 1], q) <= 0) unten.pop();
    unten.push(q);
  }
  for (let i = eindeutig.length - 1; i >= 0; i--) {
    const q = eindeutig[i];
    while (oben.length >= 2 && kreuz(oben[oben.length - 2], oben[oben.length - 1], q) <= 0) oben.pop();
    oben.push(q);
  }
  unten.pop();
  oben.pop();
  const h = unten.concat(oben);
  return h.length ? h : [eindeutig[0]];
}

// kleinstesRechteck(punkte) → { ecken, laenge, breite, winkel, flaeche,
//                               mitte, richtung }
// Das Rechteck kleinster Fläche um alle Punkte (beliebig gedreht). Es liegt
// immer mit einer Seite auf einer Kante der konvexen Hülle („drehende
// Messschieber“); darum genügt es, jede Kante der Hülle einmal als Richtung
// zu probieren.
//   ecken     die 4 Ecken (nicht geschlossen), der Reihe nach
//   laenge    die längere Seite, breite die kürzere
//   winkel    Richtung der längeren Seite in Grad (0 = entlang x, 0 bis
//             unter 180, gegen den Uhrzeiger im mathematischen Sinn)
//   richtung  dieselbe Richtung als Einheitsvektor; mitte: die Mitte
// Für einen Punkt sind Länge und Breite 0, für Punkte auf einer Geraden ist
// die Breite 0. Ohne Punkte: null.
export function kleinstesRechteck(punkte) {
  const p = (punkte || []).filter((q) => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1]));
  if (!p.length) return null;
  // Relativ zum ersten Punkt rechnen (Genauigkeit bei UTM-Zahlen).
  const [x0, y0] = p[0];
  const huelle = konvexeHuelle(p.map((q) => [q[0] - x0, q[1] - y0]));
  const zurueck = (q) => [q[0] + x0, q[1] + y0];
  if (huelle.length === 1) {
    const q = zurueck(huelle[0]);
    return { ecken: [q, q.slice(), q.slice(), q.slice()], laenge: 0, breite: 0, winkel: 0, flaeche: 0, mitte: q.slice(), richtung: [1, 0] };
  }
  let bestes = null;
  for (let i = 0; i < huelle.length; i++) {
    const a = huelle[i], b = huelle[(i + 1) % huelle.length];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l === 0) continue;
    const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], v = [-u[1], u[0]];
    let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
    for (const q of huelle) {
      const su = q[0] * u[0] + q[1] * u[1], sv = q[0] * v[0] + q[1] * v[1];
      if (su < minU) minU = su;
      if (su > maxU) maxU = su;
      if (sv < minV) minV = sv;
      if (sv > maxV) maxV = sv;
    }
    const flaeche = (maxU - minU) * (maxV - minV);
    if (!bestes || flaeche < bestes.flaeche - 1e-12) bestes = { u, v, minU, maxU, minV, maxV, flaeche };
  }
  const { u, v, minU, maxU, minV, maxV, flaeche } = bestes;
  const P = (s, t) => zurueck([s * u[0] + t * v[0], s * u[1] + t * v[1]]);
  const lu = maxU - minU, lv = maxV - minV;
  const richtung = lu >= lv ? u : v;
  let winkel = (Math.atan2(richtung[1], richtung[0]) * 180) / Math.PI;
  if (winkel < 0) winkel += 180;
  if (winkel >= 180) winkel -= 180;
  // Die Richtung passend zum Winkel (0 bis unter 180 Grad).
  const r = [Math.cos((winkel * Math.PI) / 180), Math.sin((winkel * Math.PI) / 180)];
  return {
    ecken: [P(minU, minV), P(maxU, minV), P(maxU, maxV), P(minU, maxV)],
    laenge: Math.max(lu, lv),
    breite: Math.min(lu, lv),
    winkel,
    flaeche,
    mitte: P((minU + maxU) / 2, (minV + maxV) / 2),
    richtung: r,
  };
}

// innenpunkt(ring, loecher = []) → [x, y]
// Ein Punkt im Innern der Fläche (nicht in einem Loch), möglichst weit vom
// Rand – bei einem schmalen Weg also auf seiner Mitte, bei einem L-förmigen
// Weg im Weg (die Mitte des umschließenden Rechtecks läge daneben). Dort
// steht später die Nummer eines Vorschlags.
// Verfahren („Pol der Unzugänglichkeit“): Das umschließende Rechteck wird in
// Quadrate geteilt; jedes Quadrat, in dem noch ein besserer Punkt liegen
// könnte (Abstand seiner Mitte zum Rand plus seine halbe Diagonale), wird
// geviertelt – bis keines mehr um mehr als ein Vierhundertstel der kürzeren
// Seite besser sein kann. Ohne Fläche: der erste Punkt.
export function innenpunkt(ring, loecher = []) {
  const aussen = offen(ring);
  if (!aussen.length) return null;
  const [x0, y0] = aussen[0];
  if (aussen.length < 3) return [x0, y0];
  // relativ zum ersten Punkt (Genauigkeit bei UTM-Zahlen)
  const ringe = [aussen, ...(loecher || []).map(offen).filter((r) => r.length >= 3)].map((r) => r.map((q) => [q[0] - x0, q[1] - y0]));
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of ringe[0]) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const seite = Math.min(maxX - minX, maxY - minY);
  if (!(seite > 0)) return [x0, y0];
  const genau = seite / 400;
  const abstand = (x, y) => {
    let innen = false, d2 = Infinity;
    for (const r of ringe) {
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const a = r[i], b = r[j];
        if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) innen = !innen;
        const d = abstand2ZurStrecke(x, y, a, b);
        if (d < d2) d2 = d;
      }
    }
    return (innen ? 1 : -1) * Math.sqrt(d2);
  };
  const zelle = (x, y, h) => {
    const d = abstand(x, y);
    return { x, y, h, d, max: d + h * Math.SQRT2 };
  };
  const haufen = new Haufen((a, b) => a.max - b.max);
  const h0 = seite / 2;
  for (let x = minX; x < maxX; x += seite) for (let y = minY; y < maxY; y += seite) haufen.rein(zelle(x + h0, y + h0, h0));
  // Erster Kandidat: der Schwerpunkt (oft schon gut), sonst die Mitte.
  let beste = zelle((minX + maxX) / 2, (minY + maxY) / 2, 0);
  const s = schwerpunkt(ringe[0]);
  if (s) {
    const z = zelle(s[0], s[1], 0);
    if (z.d > beste.d) beste = z;
  }
  let runden = 0;
  while (haufen.laenge && runden++ < 50000) {
    const z = haufen.raus();
    if (z.d > beste.d) beste = z;
    if (z.max - beste.d <= genau) continue;
    const h = z.h / 2;
    haufen.rein(zelle(z.x - h, z.y - h, h));
    haufen.rein(zelle(z.x + h, z.y - h, h));
    haufen.rein(zelle(z.x - h, z.y + h, h));
    haufen.rein(zelle(z.x + h, z.y + h, h));
  }
  return [beste.x + x0, beste.y + y0];
}

// Schwerpunkt eines Rings (relativ) – oder null ohne Fläche.
function schwerpunkt(p) {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const f = p[j][0] * p[i][1] - p[i][0] * p[j][1];
    a += f;
    cx += (p[j][0] + p[i][0]) * f;
    cy += (p[j][1] + p[i][1]) * f;
  }
  return a === 0 ? null : [cx / (3 * a), cy / (3 * a)];
}

// Ein kleiner Haufen (Vorrangwarteschlange): raus() gibt immer das Element
// mit dem größten Wert nach „vergleich“.
class Haufen {
  constructor(vergleich) {
    this.daten = [];
    this.vergleich = vergleich;
  }
  get laenge() {
    return this.daten.length;
  }
  rein(x) {
    const d = this.daten;
    d.push(x);
    let i = d.length - 1;
    while (i > 0) {
      const eltern = (i - 1) >> 1;
      if (this.vergleich(d[i], d[eltern]) <= 0) break;
      [d[i], d[eltern]] = [d[eltern], d[i]];
      i = eltern;
    }
  }
  raus() {
    const d = this.daten;
    const oben = d[0], letztes = d.pop();
    if (d.length) {
      d[0] = letztes;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let g = i;
        if (l < d.length && this.vergleich(d[l], d[g]) > 0) g = l;
        if (r < d.length && this.vergleich(d[r], d[g]) > 0) g = r;
        if (g === i) break;
        [d[i], d[g]] = [d[g], d[i]];
        i = g;
      }
    }
    return oben;
  }
}

// streifenMasse(ring) → { breite, laenge }
// Breite und Länge eines Streifens (eines Wegs): das Rechteck mit derselben
// Fläche A und demselben Umfang U. Seine Seiten sind die Lösungen von
//   t² − (U / 2) · t + A = 0
// (die kleinere ist die Breite). Das stimmt für gerade und für geknickte
// Wege: Ein 1 m breiter, 17 m langer Weg – gerade oder als L mit 9 m langen
// Schenkeln – hat 17 m² und 36 m Umfang, also 1 m × 17 m. Eine 3 × 4 m große
// Kiesfläche bleibt 3 m breit (die einfache „mittlere Breite“ 2 · A / U gäbe
// 1,7 m – sie sähe aus wie ein Weg). Gibt es kein solches Rechteck (eine
// kompakte Form wie ein Kreis hat zu wenig Umfang dafür), ist die Form so
// breit wie lang: √A. Am besten mit dem vereinfachten Ring messen – die
// Treppenstufen des Rasters verlängern den Umfang.
export function streifenMasse(ring) {
  const A = ringFlaeche(ring), U = umfang(ring);
  const h = U / 2;
  const D = h * h - 4 * A;
  if (!(A > 0) || D <= 0) {
    const s = Math.sqrt(Math.max(0, A));
    return { breite: s, laenge: s };
  }
  const w = Math.sqrt(D);
  return { breite: (h - w) / 2, laenge: (h + w) / 2 };
}
