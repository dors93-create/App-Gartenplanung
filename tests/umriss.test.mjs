// =========================================================================
// Test des Bausteins src/umriss.js – ohne Browser, ohne Netz
// -------------------------------------------------------------------------
// Geprüft: die kleinen Hilfen für Ringe (Fläche, Umfang, Ecken, Drehsinn,
// „einfach“); Masken ins Raster und zurück (fuelleRinge, flaechenFormen –
// auch an 300 zufälligen Masken: jede Form ergibt beim Zurückrechnen genau
// ihre Bildpunkte, jeder Ring ist einfach); Strecken, die nichts Verbotenes
// kreuzen (freiAusMaske); Vereinfachen (Douglas–Peucker, Anpassen an den
// Rand, nie durch Verbotenes, nie unter 3 Ecken, nie selbstüberschneidend);
// die Formänderung (gegengeprüft mit polygon-clipping); Löcher füllen oder
// auftrennen; höchstens 24 Ecken – am schmalen Weg, am Sägezahn-Rasen und an
// Rasen mit Löchern aus den künstlichen Luftbildern
// (tests/luftbild-kuenstlich.mjs); das kleinste Rechteck, der Punkt im
// Innern und die Maße eines Streifens; und die Rechenzeit, auch für lange
// schmale Wege.
// Aufruf: npm test (oder node tests/umriss.test.mjs)
// =========================================================================
import polygonClipping from "polygon-clipping";
import { zufallsfolge } from "./kuenstlich.mjs";
import { bestzeit, cpuMs } from "./rechenzeit.mjs";

const U = await import(new URL("../src/umriss.js", import.meta.url).href);
const L = await import(new URL("./luftbild-kuenstlich.mjs", import.meta.url).href);

let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };
// Rechenzeit des Prozessors, das Schnellste aus mehreren Läufen – wackelt
// nicht, wenn der Rechner nebenher anderes tut (siehe rechenzeit.mjs).
const zeitMs = (f, laeufe = 5) => { const { ms, ergebnis } = bestzeit(f, laeufe); return { ms, erg: ergebnis }; };
const rund = (z, n = 2) => Number(z.toFixed(n));

// -------------------------------------------------------------------------
// Hilfen
// -------------------------------------------------------------------------
// Eine Maske aus Zeichen: „X“ gehört dazu.
function maskeAus(zeilen) {
  const hoehe = zeilen.length, breite = zeilen[0].length;
  const m = new Uint8Array(breite * hoehe);
  zeilen.forEach((z, j) => [...z].forEach((c, i) => { if (c === "X") m[j * breite + i] = 1; }));
  return { m, breite, hoehe };
}
const rechteck = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];
// Liegt der Punkt im Ring (Gerade-Ungerade-Regel)? Unabhängig von umriss.js.
function imRing(x, y, ring) {
  let innen = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) innen = !innen;
  }
  return innen;
}
// Fläche eines MultiPolygons aus polygon-clipping.
const flaechePc = (multi) => multi.reduce((s, poly) => s + poly.reduce((t, r, i) => t + (i ? -1 : 1) * U.ringFlaeche(r), 0), 0);
// Deckung: Welcher Anteil der Bildpunkte einer Form liegt in den Ringen, und
// wie viele kommen dazu (Anteil der Form)? Liegt ein Bildpunkt in zwei
// Ringen, zählt das mit (doppelt).
function deckung(form, ringe, breite, hoehe) {
  const soll = new Uint8Array(breite * hoehe);
  U.fuelleRinge(soll, breite, hoehe, [form.aussen, ...form.loecher]);
  const ist = new Uint8Array(breite * hoehe);
  for (const r of ringe) {
    const m = new Uint8Array(breite * hoehe);
    U.fuelleRing(m, breite, hoehe, r);
    for (let k = 0; k < m.length; k++) ist[k] += m[k];
  }
  let n = 0, drin = 0, dazu = 0, doppelt = 0;
  for (let k = 0; k < soll.length; k++) {
    if (soll[k]) { n++; if (ist[k]) drin++; } else if (ist[k]) dazu++;
    if (ist[k] > 1) doppelt++;
  }
  return { abgedeckt: drin / n, dazu: dazu / n, doppelt };
}
// Alle Seiten eines Rings frei?
const alleFrei = (ring, frei) => { const p = U.offen(ring); return p.every((q, i) => frei(q, p[(i + 1) % p.length])); };

// -------------------------------------------------------------------------
// 1. Kleine Hilfen für Ringe
// -------------------------------------------------------------------------
{
  const q = rechteck(0, 0, 4, 3);
  pruefe("Ring: Fläche 12, Umfang 14, 4 Ecken (ohne Schlusspunkt), Vorzeichen positiv gegen den Uhrzeiger", U.ringFlaeche(q) === 12 && U.umfang(q) === 14 && U.eckenZahl(q) === 4 && U.flaecheMitVorzeichen(q) === 12 && U.flaecheMitVorzeichen([...q].reverse()) === -12);
  pruefe("Ring: offen() lässt doppelte Punkte, ungültige Zahlen und den Schlusspunkt weg; geschlossen() fügt ihn an", JSON.stringify(U.offen([[0, 0], [0, 0], [1, 0], [NaN, 3], [1, 1], [0, 0]])) === "[[0,0],[1,0],[1,1]]" && JSON.stringify(U.geschlossen([[0, 0], [1, 0], [1, 1]])) === "[[0,0],[1,0],[1,1],[0,0]]");
  pruefe("Ring: Drehsinn in Rasterkoordinaten – Außenring negativ, Loch positiv (in UTM also Außenring gegen den Uhrzeiger)", U.flaecheMitVorzeichen(U.alsAussenring(q)) === -12 && U.flaecheMitVorzeichen(U.alsLochring(q)) === 12 && U.flaecheMitVorzeichen(U.alsAussenring([...q].reverse())) === -12);
  const utm = rechteck(451000.13, 5744500.27, 451040.13, 5744530.27);
  pruefe("Ring: Fläche auch mit UTM-Zahlen genau (40 × 30 m = 1.200 m²)", Math.abs(U.ringFlaeche(utm) - 1200) < 1e-6, String(U.ringFlaeche(utm)));
}
{
  const einfach = (r) => U.istEinfach(r);
  const stern = [];
  for (let i = 0; i < 2000; i++) { const w = (2 * Math.PI * i) / 2000, r = 50 + 20 * Math.sin(7 * w) + (i % 2 ? 3 : 0); stern.push([r * Math.cos(w), r * Math.sin(w)]); }
  stern.push(stern[0]);
  pruefe("einfach: Rechteck, Dreieck und ein Stern mit 2.000 Ecken ja", einfach(rechteck(0, 0, 3, 2)) && einfach([[0, 0], [4, 0], [1, 3], [0, 0]]) && einfach(stern));
  pruefe("einfach: Schleife (Fliege) nein", !einfach([[0, 0], [2, 2], [2, 0], [0, 2], [0, 0]]));
  pruefe("einfach: Ring, der zweimal durch dieselbe Ecke läuft, nein", !einfach([[0, 0], [2, 0], [2, 2], [1, 1], [0, 2], [-1, 1], [1, 1], [0, 0]]));
  pruefe("einfach: Ecke, die eine andere Seite berührt, nein", !einfach([[0, 0], [4, 0], [4, 2], [2, 0], [0, 2], [0, 0]]));
  pruefe("einfach: Spitze, die auf sich zurückläuft, nein", !einfach([[0, 0], [3, 0], [3, 2], [3, 1], [0, 1], [0, 0]]));
  pruefe("einfach: drei Punkte auf einer Linie oder weniger als drei Ecken: nein", !einfach([[0, 0], [1, 1], [2, 2], [0, 0]]) && !einfach([[0, 0], [1, 1], [0, 0]]));
  const { ms } = zeitMs(() => U.istEinfach(stern));
  pruefe("einfach: 2.000 Ecken in wenigen Millisekunden (nur sich überlappende Seiten verglichen)", ms < 50, `${rund(ms, 1)} ms`);
}

// -------------------------------------------------------------------------
// 2. Ringe ins Raster
// -------------------------------------------------------------------------
{
  const B = 12, H = 10;
  const a = new Uint8Array(B * H), b = new Uint8Array(B * H);
  U.fuelleRing(a, B, H, rechteck(1, 1, 5, 4));
  U.fuelleRing(b, B, H, rechteck(5, 1, 9, 4)); // teilt sich die Kante x = 5
  let zahlA = 0, zahlB = 0, beide = 0;
  for (let k = 0; k < a.length; k++) { zahlA += a[k]; zahlB += b[k]; beide += a[k] && b[k] ? 1 : 0; }
  pruefe("Raster: Rechteck 4 × 3 ergibt genau 12 Bildpunkte; zwei Rechtecke mit gemeinsamer Kante teilen sich keinen", zahlA === 12 && zahlB === 12 && beide === 0);
  const dreieck = [[0.3, 0.2], [9.7, 1.1], [4.2, 8.9], [0.3, 0.2]];
  const m = new Uint8Array(B * H);
  U.fuelleRing(m, B, H, dreieck);
  let falsch = 0;
  for (let j = 0; j < H; j++) for (let i = 0; i < B; i++) if (!!m[j * B + i] !== imRing(i + 0.5, j + 0.5, dreieck)) falsch++;
  pruefe("Raster: schräges Dreieck – jede Bildpunkt-Mitte wie beim unabhängigen Punkt-im-Ring-Test", falsch === 0 && U.bildpunkteZahl([dreieck]) === m.reduce((s, v) => s + v, 0), `${falsch} falsch`);
  const mitLoch = new Uint8Array(B * H);
  U.fuelleRinge(mitLoch, B, H, [rechteck(0, 0, 10, 8), rechteck(3, 3, 6, 5)]);
  pruefe("Raster: Außenring und Loch zusammen (Gerade-Ungerade): 80 − 6 = 74 Bildpunkte; außerhalb des Rasters bleibt weg", mitLoch.reduce((s, v) => s + v, 0) === 74 && U.bildpunkteZahl([rechteck(-5, -5, 20, 20)]) === 625 && (() => { const z = new Uint8Array(B * H); U.fuelleRing(z, B, H, rechteck(-5, -5, 20, 20)); return z.every((v) => v === 1); })());
}

// -------------------------------------------------------------------------
// 3. Maske → Formen
// -------------------------------------------------------------------------
{
  const f = (zeilen, opt) => { const { m, breite, hoehe } = maskeAus(zeilen); return { ...U.flaechenFormen(m, breite, hoehe, opt), breite, hoehe }; };
  const eins = f(["X"]);
  pruefe("Formen: ein Bildpunkt → eine Form, 4 Ecken, Fläche 1, Außenring negativ (Rasterkoordinaten)", eins.formen.length === 1 && U.eckenZahl(eins.formen[0].aussen) === 4 && U.flaecheMitVorzeichen(eins.formen[0].aussen) === -1 && eins.formen[0].bildpunkte === 1 && eins.formen[0].loecher.length === 0);
  const lang = f(["..........", ".XXXXXXXX.", ".XXXXXXXX.", ".........."]);
  pruefe("Formen: ein Rechteck hat genau 4 Ecken (keine Punkte mitten auf den Kanten)", lang.formen.length === 1 && JSON.stringify(lang.formen[0].aussen) === "[[1,1],[1,3],[9,3],[9,1],[1,1]]", JSON.stringify(lang.formen[0].aussen));
  const schraeg = f([".X", "X."]);
  pruefe("Formen: zwei Bildpunkte, die sich nur an einer Ecke berühren, bleiben zwei Formen", schraeg.formen.length === 2 && schraeg.formen.every((x) => x.bildpunkte === 1));
  const ring = f(["XXX", "X.X", "XXX"]);
  pruefe("Formen: Ring mit Loch – Außenring 9, Loch 1 (gegenläufig), 8 Bildpunkte", ring.formen.length === 1 && ring.formen[0].loecher.length === 1 && U.flaecheMitVorzeichen(ring.formen[0].aussen) === -9 && U.flaecheMitVorzeichen(ring.formen[0].loecher[0]) === 1 && ring.formen[0].bildpunkte === 8);
  const c = f([".XX", "X.X", "XXX"]);
  pruefe("Formen: „C“, dessen Enden sich an einer Ecke berühren – eine Form, das Umschlossene ein Loch, jeder Ring einfach", c.formen.length === 1 && c.formen[0].loecher.length === 1 && U.istEinfach(c.formen[0].aussen) && U.istEinfach(c.formen[0].loecher[0]) && U.ringFlaeche(c.formen[0].aussen) - U.ringFlaeche(c.formen[0].loecher[0]) === 7, JSON.stringify(c.formen[0]));
  const schach = f(["X.X", ".X.", "X.X"]);
  pruefe("Formen: Schachbrett 3 × 3 → 5 Formen", schach.formen.length === 5);
  const klein = f(["XX....X", "XX.....", "......."], { minBildpunkte: 2 });
  pruefe("Formen: minBildpunkte – der einzelne Bildpunkt fällt weg, seine Nummer ist −1", klein.formen.length === 1 && klein.nummern[6] === -1 && klein.nummern[0] === 0 && klein.nummern[8] === 0);
}
{
  // 300 zufällige Masken: Jede Form muss beim Zurückrechnen genau ihre
  // Bildpunkte ergeben, jeder Ring einfach sein, die Flächen aufgehen.
  const zufall = zufallsfolge(20261224);
  let fehler = [];
  let formenZahl = 0, ringeZahl = 0;
  for (let versuch = 0; versuch < 300; versuch++) {
    const B = 8 + Math.floor(zufall() * 20), H = 8 + Math.floor(zufall() * 20);
    const dichte = 0.25 + 0.5 * zufall();
    const m = new Uint8Array(B * H);
    for (let k = 0; k < m.length; k++) m[k] = zufall() < dichte ? 1 : 0;
    const { formen, nummern } = U.flaechenFormen(m, B, H);
    let summe = 0;
    for (const form of formen) {
      formenZahl++;
      ringeZahl += 1 + form.loecher.length;
      summe += form.bildpunkte;
      const netto = U.ringFlaeche(form.aussen) - form.loecher.reduce((s, l) => s + U.ringFlaeche(l), 0);
      if (netto !== form.bildpunkte) fehler.push(`Versuch ${versuch}: Fläche ${netto} ≠ ${form.bildpunkte}`);
      if (![form.aussen, ...form.loecher].every((r) => U.istEinfach(r))) fehler.push(`Versuch ${versuch}: Ring nicht einfach`);
      if (U.flaecheMitVorzeichen(form.aussen) >= 0 || form.loecher.some((l) => U.flaecheMitVorzeichen(l) <= 0)) fehler.push(`Versuch ${versuch}: Drehsinn`);
      const zurueck = new Uint8Array(B * H);
      U.fuelleRinge(zurueck, B, H, [form.aussen, ...form.loecher]);
      for (let k = 0; k < m.length; k++) if (!!zurueck[k] !== (nummern[k] === form.nummer)) { fehler.push(`Versuch ${versuch}: Bildpunkt ${k}`); break; }
    }
    if (summe !== m.reduce((s, v) => s + v, 0)) fehler.push(`Versuch ${versuch}: Summe`);
    if (versuch % 30 === 0 && formen.length) {
      const pc = flaechePc(polygonClipping.union(...formen.map((x) => [x.aussen, ...x.loecher])));
      if (Math.abs(pc - summe) > 1e-6) fehler.push(`Versuch ${versuch}: polygon-clipping ${pc} ≠ ${summe}`);
    }
  }
  pruefe(`Formen: 300 Zufallsmasken (${formenZahl} Formen, ${ringeZahl} Ringe) – Bildpunkte, Flächen, Drehsinn, „einfach“ und polygon-clipping stimmen`, fehler.length === 0, fehler.slice(0, 3).join("; "));
}
{
  // Rechenzeit: 400.000 Bildpunkte mit vielen Flecken
  const B = 640, H = 625;
  const m = new Uint8Array(B * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < B; i++) m[j * B + i] = Math.sin(i / 9) + Math.cos(j / 7) + Math.sin((i + j) / 23) > 0.3 ? 1 : 0;
  const { ms, erg } = zeitMs(() => U.flaechenFormen(m, B, H), 3);
  pruefe("Formen: 400.000 Bildpunkte in unter 200 ms (linear)", ms < 200, `${rund(ms, 1)} ms, ${erg.formen.length} Formen`);
}

// -------------------------------------------------------------------------
// 4. Abkürzungen, die nichts Verbotenes kreuzen oder einschließen
// -------------------------------------------------------------------------
{
  const B = 10, H = 10;
  const verboten = new Uint8Array(B * H);
  for (let j = 4; j < 6; j++) for (let i = 4; i < 6; i++) verboten[j * B + i] = 1; // Block [4, 6] × [4, 6]
  const frei = U.freiAusMaske(verboten, B, H);
  pruefe("frei: quer durch den Block nein (auch genau auf der Kante zwischen zwei verbotenen Bildpunkten), daneben ja", !frei([0, 4.5], [9, 4.5]) && !frei([0, 5], [9, 5]) && !frei([5, 0], [5, 9]) && !frei([5.2, 0.5], [5.5, 9]) && frei([0, 3.5], [9, 3.5]));
  pruefe("frei: am Rand des Blocks entlang ja, eine Ecke nur berühren ja", frei([4, 0], [4, 9]) && frei([0, 6], [9, 6]) && frei([3, 3], [4, 4]) && frei([6, 4], [8, 2]) && frei([3, 9], [9, 3]));
  pruefe("frei: schräg durch eine Ecke des Blocks nein; die Gegendiagonale durch seine Mitte nein; außerhalb des Rasters ja", !frei([3.5, 5], [5, 3.5]) && !frei([2, 8], [8, 2]) && frei([-5, -5], [-1, 20]) && frei([12, 0], [12, 9]));
  pruefe("frei: in einem verbotenen Bildpunkt beginnen heißt hindurchlaufen – nein", !frei([4.5, 4.5], [0, 0]));
  // Eine Bucht, in der der Block steht: Die Abkürzung über ihre Öffnung
  // kreuzt den Block nicht – sie schlösse ihn aber ein.
  const bucht = [[2, 3], [2, 7], [7, 7], [7, 3]]; // Rand von (2, 3) um den Block herum bis (7, 3)
  pruefe("frei: Abkürzung über eine Bucht mit Gebäude darin – die Strecke allein ist frei, mit dem ersetzten Rand nicht", frei([2, 3], [7, 3]) && !frei([2, 3], [7, 3], bucht) && frei([2, 3], [7, 3], [[2, 3], [2, 2], [7, 2], [7, 3]]));
}

// -------------------------------------------------------------------------
// 5. Vereinfachen
// -------------------------------------------------------------------------
{
  const viele = [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [2, 2], [1, 2], [0, 2], [0, 1], [0, 0]];
  pruefe("vereinfache: Punkte auf geraden Kanten fallen weg (Rechteck → 4 Ecken)", U.eckenZahl(U.vereinfache(viele, { toleranz: 0.1 })) === 4);
  const kreis = [];
  for (let i = 0; i < 400; i++) { const w = (2 * Math.PI * i) / 400, r = 30 + Math.sin(i * 1.7) * 0.6; kreis.push([50 + r * Math.cos(w), 50 + r * Math.sin(w)]); }
  kreis.push(kreis[0]);
  let gut = true, eckenGut = true;
  for (const tol of [0.5, 1, 2, 4]) {
    const v = U.vereinfache(kreis, { toleranz: tol });
    const pv = U.offen(v);
    // jede alte Ecke höchstens tol von einer Seite des neuen Rings
    const abst = (q) => Math.min(...pv.map((a, i) => { const b = pv[(i + 1) % pv.length]; const dx = b[0] - a[0], dy = b[1] - a[1]; const t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy); }));
    if (!U.offen(kreis).every((q) => abst(q) <= tol + 1e-9)) gut = false;
    if (!pv.every((q) => kreis.some((k) => k[0] === q[0] && k[1] === q[1]))) eckenGut = false;
  }
  pruefe("vereinfache: Kreis mit 400 Ecken – jede alte Ecke höchstens „toleranz“ neben dem neuen Ring, neue Ecken sind alte", gut && eckenGut);
  pruefe("vereinfache: nie weniger als 3 Ecken (Toleranz 1.000)", U.eckenZahl(U.vereinfache(kreis, { toleranz: 1000 })) >= 3 && U.istEinfach(U.vereinfache(kreis, { toleranz: 1000 })));
  // Ein Rasen mit einer flachen Bucht (3 Bildpunkte tief), in der ein
  // Gebäude steht, und einer Ecke, um die er ein zweites Gebäude herum
  // läuft: Ohne „frei“ kürzt die Vereinfachung (Toleranz 4) über die Bucht
  // und um die Ecke ab und schließt die Gebäude ein, mit „frei“ nicht.
  const B = 50, H = 30;
  const verboten = new Uint8Array(B * H);
  for (let j = 2; j < 5; j++) for (let i = 16; i < 24; i++) verboten[j * B + i] = 1; // in der Bucht
  for (let j = 25; j < 28; j++) for (let i = 42; i < 48; i++) verboten[j * B + i] = 1; // in der Ecke
  const frei = U.freiAusMaske(verboten, B, H);
  const rasen = [[2, 2], [15, 2], [15, 5], [25, 5], [25, 2], [48, 2], [48, 24], [41, 24], [41, 28], [2, 28], [2, 2]];
  const imGebaeude = (r) => { const z = new Uint8Array(B * H); U.fuelleRing(z, B, H, r); let n = 0; for (let k = 0; k < z.length; k++) if (z[k] && verboten[k]) n++; return n; };
  const ohne = U.vereinfache(rasen, { toleranz: 4 });
  const mit = U.vereinfache(rasen, { toleranz: 4, frei });
  const mitAngepasst = U.vereinfache(rasen, { toleranz: 4, frei, anpassen: true });
  pruefe("vereinfache: ohne „frei“ schließt die Abkürzung Gebäude ein, mit „frei“ (auch angepasst) keinen einzigen Gebäude-Bildpunkt", imGebaeude(rasen) === 0 && imGebaeude(ohne) > 0 && imGebaeude(mit) === 0 && imGebaeude(mitAngepasst) === 0 && U.istEinfach(mit) && U.istEinfach(mitAngepasst), `ohne „frei“ ${imGebaeude(ohne)} Bildpunkte im Gebäude, ${U.eckenZahl(ohne)} Ecken; mit ${U.eckenZahl(mit)} Ecken`);
  // Zufällige Formen, viele Toleranzen: das Ergebnis ist immer einfach.
  const zufall = zufallsfolge(7);
  let alleEinfach = true, n = 0;
  for (let versuch = 0; versuch < 60; versuch++) {
    const m = new Uint8Array(40 * 40);
    for (let k = 0; k < m.length; k++) m[k] = zufall() < 0.62 ? 1 : 0;
    for (const form of U.flaechenFormen(m, 40, 40, { minBildpunkte: 30 }).formen) {
      for (const tol of [0.5, 1.5, 3, 6, 12]) {
        n++;
        if (!U.istEinfach(U.vereinfache(form.aussen, { toleranz: tol })) || !U.istEinfach(U.vereinfache(form.aussen, { toleranz: tol, anpassen: true }))) alleEinfach = false;
      }
    }
  }
  pruefe(`vereinfache: ${n} zufällige zerklüftete Ringe und Toleranzen – das Ergebnis überschneidet sich nie selbst (auch angepasst)`, alleEinfach);
}
{
  // Anpassen an den Rand: ein schräger Streifen (30 Grad, 6 Bildpunkte
  // breit) als Treppe im Raster. Angepasst liegen die Seiten näher am
  // wahren Rand als die Ecken der Treppe.
  const B = 120, H = 80, w = (30 * Math.PI) / 180;
  const wahr = [[10, 10], [10 + 90 * Math.cos(w), 10 + 90 * Math.sin(w)], [10 + 90 * Math.cos(w) - 6 * Math.sin(w), 10 + 90 * Math.sin(w) + 6 * Math.cos(w)], [10 - 6 * Math.sin(w), 10 + 6 * Math.cos(w)], [10, 10]];
  const m = new Uint8Array(B * H);
  U.fuelleRing(m, B, H, wahr);
  const form = U.flaechenFormen(m, B, H).formen[0];
  const rein = U.vereinfache(form.aussen, { toleranz: 1.5 });
  const angepasst = U.vereinfache(form.aussen, { toleranz: 1.5, anpassen: true });
  const fehlerRein = U.formAenderung(form.aussen, rein), fehlerAngepasst = U.formAenderung(form.aussen, angepasst);
  const iouWahr = (r) => flaechePc(polygonClipping.intersection([r], [wahr])) / flaechePc(polygonClipping.union([r], [wahr]));
  // Zum Vergleich: Schon die Treppe des Rasters selbst weicht von der wahren
  // Form ab (je Seite im Mittel ein Viertel Bildpunkt).
  pruefe("vereinfache angepasst: schräger Streifen – die Seiten laufen mitten durch die Treppenstufen (weniger Formänderung, näher an der wahren Form, mindestens so nah wie die Treppe selbst)", fehlerAngepasst < fehlerRein && iouWahr(angepasst) > iouWahr(rein) && iouWahr(angepasst) >= iouWahr(form.aussen) - 0.005 && U.istEinfach(angepasst), `Änderung ${fehlerRein} → ${fehlerAngepasst} Bildpunkte, IoU mit der wahren Form ${rund(iouWahr(rein), 3)} → ${rund(iouWahr(angepasst), 3)} (Treppe ${rund(iouWahr(form.aussen), 3)})`);
  const gerade = U.vereinfache(rechteck(3, 4, 40, 20), { toleranz: 2, anpassen: true });
  pruefe("vereinfache angepasst: ein Rechteck auf den Kanten der Bildpunkte bleibt genau, wo es ist", JSON.stringify(gerade.map((p) => p.map((z) => rund(z, 9)))) === JSON.stringify(rechteck(3, 4, 40, 20)) || U.formAenderung(rechteck(3, 4, 40, 20), gerade) === 0, JSON.stringify(gerade));
}

// -------------------------------------------------------------------------
// 6. Formänderung
// -------------------------------------------------------------------------
{
  const a = rechteck(0, 0, 10, 10), b = rechteck(1, 0, 11, 10);
  pruefe("Formänderung: gleich → 0; um einen Bildpunkt verschoben → 20 (10 weg, 10 dazu)", U.formAenderung(a, a) === 0 && U.formAenderung(a, b) === 20);
  // Gegenprobe mit polygon-clipping: Auf den Kanten der Bildpunkte ist die
  // gezählte Änderung genau die Fläche der symmetrischen Differenz; bei
  // schrägen Seiten nahe daran.
  const achsen = [[2, 2], [20, 2], [20, 9], [12, 9], [12, 17], [2, 17], [2, 2]];
  const genau = U.formAenderung(achsen, rechteck(2, 2, 20, 17)) === flaechePc(polygonClipping.xor([achsen], [rechteck(2, 2, 20, 17)]));
  const zufall = zufallsfolge(99);
  let nahe = true, groessterUnterschied = 0, beiUmfang = 0;
  for (let versuch = 0; versuch < 40; versuch++) {
    const m = new Uint8Array(30 * 30);
    for (let k = 0; k < m.length; k++) m[k] = zufall() < 0.7 ? 1 : 0;
    const form = U.flaechenFormen(m, 30, 30, { minBildpunkte: 40 }).formen[0];
    if (!form) continue;
    const einfach = U.vereinfache(form.aussen, { toleranz: 2 });
    const pc = flaechePc(polygonClipping.xor([form.aussen], [einfach]));
    const gezaehlt = U.formAenderung(form.aussen, einfach);
    // Schräge Seiten schneiden Bildpunkte: Ein halb abgeschnittener
    // Bildpunkt zählt ganz oder gar nicht – höchstens etwa ein Bildpunkt je
    // Bildpunkt Seitenlänge Unterschied.
    const grenze = U.umfang(einfach) + 2;
    if (Math.abs(pc - gezaehlt) > grenze) nahe = false;
    if (Math.abs(pc - gezaehlt) > groessterUnterschied) { groessterUnterschied = Math.abs(pc - gezaehlt); beiUmfang = U.umfang(einfach); }
  }
  pruefe("Formänderung: gegengeprüft mit polygon-clipping – auf Bildpunkt-Kanten genau gleich, mit schrägen Seiten nahe daran", genau && nahe, `größter Unterschied ${rund(groessterUnterschied, 1)} Bildpunkte bei ${rund(beiUmfang, 0)} Bildpunkten Umfang`);
}
{
  // vereinfacheBis: Regel G und die 97-%-Grenze
  const B = 200, H = 200;
  const m = new Uint8Array(B * H);
  const band = [[10, 15], [180, 185], [184, 181], [14, 11], [10, 15]]; // 45 Grad, gut 5,5 Bildpunkte breit
  U.fuelleRing(m, B, H, band);
  const form = U.flaechenFormen(m, B, H).formen[0];
  const v = U.vereinfacheBis(form.aussen);
  const aend = U.formAenderung(form.aussen, v);
  const flaeche = U.ringFlaeche(form.aussen);
  const d = deckung(form, [v], B, H);
  pruefe("vereinfacheBis: schräges Band (45 Grad, 5,5 Bildpunkte breit) – wenige Ecken, Änderung innerhalb von Regel G, mindestens 97 % gedeckt", U.eckenZahl(v) <= 8 && aend <= Math.max(0.03 * flaeche, 0.5 * U.umfang(v)) && d.abgedeckt >= 0.97 && U.istEinfach(v), `${U.eckenZahl(form.aussen)} → ${U.eckenZahl(v)} Ecken, Änderung ${aend} von ${flaeche} Bildpunkten, gedeckt ${rund(100 * d.abgedeckt, 1)} %`);
  const fleck = new Uint8Array(B * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < B; i++) fleck[j * B + i] = Math.hypot(i - 100, j - 100) < 60 + 8 * Math.sin(Math.atan2(j - 100, i - 100) * 5) ? 1 : 0;
  const f2 = U.flaechenFormen(fleck, B, H).formen[0];
  const v2 = U.vereinfacheBis(f2.aussen);
  pruefe("vereinfacheBis: große Blume – Änderung höchstens 3 % der Fläche", U.formAenderung(f2.aussen, v2) <= 0.03 * U.ringFlaeche(f2.aussen) && U.istEinfach(v2), `${U.eckenZahl(f2.aussen)} → ${U.eckenZahl(v2)} Ecken, Änderung ${U.formAenderung(f2.aussen, v2)} von ${U.ringFlaeche(f2.aussen)}`);
}

// -------------------------------------------------------------------------
// 7. Löcher
// -------------------------------------------------------------------------
{
  const B = 30, H = 30;
  const m = new Uint8Array(B * H);
  U.fuelleRinge(m, B, H, [rechteck(2, 2, 22, 22), rechteck(8, 8, 12, 12), rechteck(15, 5, 18, 7)]);
  const form = U.flaechenFormen(m, B, H).formen[0];
  const gefuellt = U.ohneLoecher(form, { fuellen: () => true });
  pruefe("Löcher: füllen → nur der Außenring (400 Bildpunkte)", form.loecher.length === 2 && gefuellt.length === 1 && U.ringFlaeche(gefuellt[0]) === 400);
  const getrennt = U.ohneLoecher(form);
  const summe = getrennt.reduce((s, r) => s + U.ringFlaeche(r), 0);
  const d = deckung(form, getrennt, B, H);
  pruefe("Löcher: auftrennen → Teile ohne Loch, zusammen genau die Form (400 − 16 − 6), keine Überlappung, Schnitt auf Bildpunkt-Kanten", getrennt.length >= 2 && summe === 378 && d.abgedeckt === 1 && d.dazu === 0 && d.doppelt === 0 && getrennt.every((r) => U.istEinfach(r) && U.flaecheMitVorzeichen(r) < 0 && U.offen(r).every((p) => Number.isInteger(p[0]) && Number.isInteger(p[1]))), `${getrennt.length} Teile, ${summe} Bildpunkte`);
  const nurKleines = U.ohneLoecher(form, { fuellen: (loch) => U.ringFlaeche(loch) <= 6 });
  pruefe("Löcher: nur das kleine Loch füllen (fuellen bekommt das Loch) – das große wird aufgetrennt", nurKleines.reduce((s, r) => s + U.ringFlaeche(r), 0) === 384);
  // Teile unter minTeilBildpunkte fallen weg: Ein schmaler Rahmen um ein
  // großes Loch, ganz links und rechts nur 1 Bildpunkt breit.
  const r2 = new Uint8Array(B * H);
  U.fuelleRinge(r2, B, H, [rechteck(1, 1, 29, 12), rechteck(5, 2, 25, 11)]);
  const f2 = U.flaechenFormen(r2, B, H).formen[0];
  const teile = U.ohneLoecher(f2, { minTeilBildpunkte: 20 });
  const keine = U.ohneLoecher(f2, { minTeilBildpunkte: 65 });
  pruefe("Löcher: Teile unter minTeilBildpunkte fallen weg (zwei Teile zu 64 Bildpunkten: bei 20 bleiben beide, bei 65 keins)", teile.length === 2 && teile.every((r) => U.ringFlaeche(r) === 64) && keine.length === 0, teile.map((r) => U.ringFlaeche(r)).join(", "));
  const c = U.flaechenFormen(maskeAus(["XXXXXX", "XXXXXX", "XX.XXX", "XXX.XX", "XXXXXX", "XXXXXX"]).m, 6, 6).formen[0];
  const cTeile = U.ohneLoecher(c, { minTeilBildpunkte: 1 });
  pruefe("Löcher: zwei Löcher, die sich an einer Ecke berühren, werden beide aufgetrennt", c.loecher.length >= 1 && cTeile.every((r) => U.istEinfach(r)) && cTeile.reduce((s, r) => s + U.ringFlaeche(r), 0) === 34, `${c.loecher.length} Löcher, ${cTeile.length} Teile`);
}

{
  // Schnittlinien (Prüfung, Mutante „Ecken wandern über Schnittlinien“): Beim
  // Vereinfachen mit Anpassen darf keine Ecke über die Schnittlinie eines
  // Teils wandern – sonst überlappte es sein Nachbarteil. 400 zufällige
  // zerklüftete Teile, die mit einer Seite auf der Linie x = 40 liegen, je
  // sechs Toleranzen. (Ohne die Regel in passeAn: 8 von 2.502 Proben mit
  // einer Ecke jenseits der Linie.)
  const z = zufallsfolge(9001);
  let proben = 0, verstoesse = 0;
  for (let v = 0; v < 400; v++) {
    const B = 60, H = 60, m = new Uint8Array(B * H);
    const a = [z() * 8 + 3, z() * 8 + 3, z() * 6, z() * 6];
    for (let j = 0; j < H; j++) for (let i = 0; i < B; i++) m[j * B + i] = i < 40 && i > 2 && j > 2 && j < 57 && Math.sin(i / a[0] + a[2]) + Math.cos(j / a[1] + a[3]) + (z() - 0.5) * 0.6 > -0.6 ? 1 : 0;
    for (const f of U.flaechenFormen(m, B, H, { minBildpunkte: 30 }).formen) {
      if (!U.offen(f.aussen).some((p) => p[0] === 40)) continue;
      for (const toleranz of [0.75, 1, 1.4, 1.9, 2.5, 3.4]) {
        proben++;
        const r = U.vereinfache(f.aussen, { toleranz, anpassen: true, schnitte: [{ n: [1, 0], c: 40 }] });
        if (U.offen(r).some((p) => p[0] > 40 + 1e-6)) verstoesse++;
      }
    }
  }
  pruefe(`Schnittlinien: Beim angepassten Vereinfachen wandert keine Ecke über die Schnittlinie (${proben} zufällige Teile und Toleranzen)`, proben > 2000 && verstoesse === 0, `${verstoesse} Verstöße`);
}

// -------------------------------------------------------------------------
// 8. Höchstens 24 Ecken – an den künstlichen Luftbildern
// -------------------------------------------------------------------------
// Aus der Wahrheit eines Falls die Maske einer Klasse im Grundstück.
function wahreMaske(e, klasse) {
  const { breite: B, hoehe: H } = e.rahmen;
  const m = new Uint8Array(B * H), grund = new Uint8Array(B * H);
  const zuPixel = ([o, n]) => [(o - e.rahmen.west) / 0.15, (e.rahmen.nord - n) / 0.15];
  for (const r of e.grundstueck) U.fuelleRing(grund, B, H, r.map(zuPixel));
  for (let k = 0; k < m.length; k++) m[k] = e.wahrheit.klasse[k] === klasse && grund[k] ? 1 : 0;
  return { m, B, H };
}
const SCHMAL = L.eingabe("schmalweg");
{
  const { m, B, H } = wahreMaske(SCHMAL, L.KLASSE.weg);
  const formen = U.flaechenFormen(m, B, H, { minBildpunkte: 20 }).formen;
  const weg = formen[0];
  const { ms, erg } = zeitMs(() => U.hoechstensEcken(weg), 5);
  const d = deckung(weg, erg.ringe, B, H);
  pruefe("Ecken: schmaler Weg (0,8 × 40 m, drei Knicke) – eine Form, höchstens 24 Ecken, einfach, kein Notbehelf", formen.length === 1 && erg.ringe.every((r) => U.eckenZahl(r) <= 24 && U.istEinfach(r)) && !erg.notbehelf, `${U.eckenZahl(weg.aussen)} Ecken roh → ${erg.ringe.map(U.eckenZahl).join(", ")}`);
  pruefe("Ecken: schmaler Weg – nicht in Stücke geteilt (Regel G), mindestens 97 % gedeckt, höchstens 5 % dazu", erg.ringe.length === 1 && !erg.geteilt && d.abgedeckt >= 0.97 && d.dazu <= 0.05, `gedeckt ${rund(100 * d.abgedeckt, 2)} %, dazu ${rund(100 * d.dazu, 2)} %`);
  pruefe("Rechenzeit: hoechstensEcken für den langen schmalen Weg höchstens 20 ms (das Schnellste aus 5)", ms <= 20, `${rund(ms, 1)} ms`);
  const streifen = U.streifenMasse(erg.ringe[0]);
  pruefe("Streifen: der vereinfachte Weg ist rund 0,8 m breit und 40 m lang", Math.abs(streifen.breite * 0.15 - 0.8) <= 0.1 && Math.abs(streifen.laenge * 0.15 - 40) <= 2, `${rund(streifen.breite * 0.15)} m × ${rund(streifen.laenge * 0.15)} m`);
  const ip = U.innenpunkt(erg.ringe[0]);
  const imWeg = m[Math.floor(ip[1]) * B + Math.floor(ip[0])] === 1;
  const randAbstand = Math.min(...U.offen(erg.ringe[0]).map((a, i, p) => { const b = p[(i + 1) % p.length]; const dx = b[0] - a[0], dy = b[1] - a[1]; const t = Math.max(0, Math.min(1, ((ip[0] - a[0]) * dx + (ip[1] - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(ip[0] - a[0] - t * dx, ip[1] - a[1] - t * dy); }));
  pruefe("Innenpunkt: auf dem schmalen Weg, auf seiner Mitte (mindestens 0,3 m vom Rand)", imWeg && randAbstand * 0.15 >= 0.3, `${rund(randAbstand * 0.15)} m vom Rand`);
}
{
  const { m, B, H } = wahreMaske(SCHMAL, L.KLASSE.rasen);
  const rasen = U.flaechenFormen(m, B, H, { minBildpunkte: 20 }).formen[0];
  const erg = U.hoechstensEcken(rasen);
  const d = deckung(rasen, erg.ringe, B, H);
  pruefe("Ecken: Rasen mit Sägezahn-Rand und Kreisbeet – jeder Ring ≤ 24 Ecken, einfach, ohne Loch; geteilt", erg.ringe.every((r) => U.eckenZahl(r) <= 24 && U.istEinfach(r)) && erg.geteilt && !erg.notbehelf, `${U.eckenZahl(rasen.aussen)} Ecken roh, ${rasen.loecher.length} Löcher → ${erg.ringe.map(U.eckenZahl).join(", ")}`);
  pruefe("Ecken: Sägezahn-Rasen – zusammen mindestens 97 % gedeckt, nichts doppelt", d.abgedeckt >= 0.97 && d.doppelt === 0, `gedeckt ${rund(100 * d.abgedeckt, 2)} %, dazu ${rund(100 * d.dazu, 2)} %`);
}
{
  const e = L.eingabe("loch");
  const { m, B, H } = wahreMaske(e, L.KLASSE.rasen);
  const rasen = U.flaechenFormen(m, B, H, { minBildpunkte: 20 }).formen[0];
  // Die Krone verdeckt im Bild den Rasen – in der Wahrheit (Klasse je
  // Bildpunkt) ist sie ein Loch. Füllen: Löcher bis 2 m² (Gully) – das Beet
  // (6 m²) und die Krone werden aufgetrennt.
  const fuellen = (loch) => U.ringFlaeche(loch) * 0.0225 <= 2;
  const erg = U.hoechstensEcken(rasen, { fuellen });
  const d = deckung(rasen, erg.ringe, B, H);
  const imGully = erg.ringe.some((r) => { const z = new Uint8Array(B * H); U.fuelleRing(z, B, H, r); const [px, py] = [(e.szene.bezug[0] + 14.27 - e.rahmen.west) / 0.15, (e.rahmen.nord - (e.szene.bezug[1] + 5.27)) / 0.15]; return z[Math.floor(py) * B + Math.floor(px)] === 1; });
  pruefe("Ecken: Rasen mit Beet, Krone und Gully – das Gully-Loch gefüllt, die anderen aufgetrennt, jeder Ring ≤ 24 Ecken und einfach", rasen.loecher.length === 3 && imGully && erg.ringe.length >= 2 && erg.ringe.every((r) => U.eckenZahl(r) <= 24 && U.istEinfach(r)) && d.abgedeckt >= 0.97, `${erg.ringe.length} Ringe, gedeckt ${rund(100 * d.abgedeckt, 2)} %`);
}
{
  // Nichts in Gebäude schieben: der Rasen des Testgartens um Haus und
  // Häuschen herum, verboten sind die Gebäude-Bildpunkte.
  const e = L.eingabe("testgarten");
  const { m, B, H } = wahreMaske(e, L.KLASSE.rasen);
  const verboten = new Uint8Array(B * H);
  for (let k = 0; k < verboten.length; k++) verboten[k] = e.wahrheit.klasse[k] === L.KLASSE.gebaeude ? 1 : 0;
  const frei = U.freiAusMaske(verboten, B, H);
  const rasen = U.flaechenFormen(m, B, H, { minBildpunkte: 20 }).formen.sort((a, b) => b.bildpunkte - a.bildpunkte)[0];
  const { ms, erg } = zeitMs(() => U.hoechstensEcken(rasen, { frei, maxEcken: 12 }), 3);
  let imGebaeude = 0, gesamt = 0;
  for (const r of erg.ringe) {
    const z = new Uint8Array(B * H);
    U.fuelleRing(z, B, H, r);
    for (let k = 0; k < z.length; k++) if (z[k]) { gesamt++; if (verboten[k]) imGebaeude++; }
  }
  pruefe("Ecken: Rasen um Haus und Häuschen (höchstens 12 Ecken) – keine Seite durch ein Gebäude, höchstens 0,5 % im Gebäude", erg.ringe.every((r) => alleFrei(r, frei) && U.eckenZahl(r) <= 12 && U.istEinfach(r)) && imGebaeude <= 0.005 * gesamt, `${erg.ringe.length} Ringe, ${imGebaeude} von ${gesamt} Bildpunkten im Gebäude, ${rund(ms, 1)} ms`);
}

{
  // Belastung: 60 zufällige, stark zerfranste Flecken mit schräg liegenden
  // Gebäuden (verkleinert aus einem Belastungstest der Werkstatt, der diese
  // Fehler gefunden hat: Seiten durch Gebäude, Teile, die sich an einer
  // schrägen Schnittlinie doppelt zählten, ein Fast-Doppelpunkt aus
  // polygon-clipping, der einen Ring „nicht einfach“ machte).
  const zufall = zufallsfolge(424242);
  const fehler = [];
  let formen = 0, geteilt = 0, schlechteste = 1, langsamste = 0;
  for (let v = 0; v < 60; v++) {
    const B = 60 + Math.floor(zufall() * 200), H = 60 + Math.floor(zufall() * 200);
    const a = [zufall() * 20 + 5, zufall() * 20 + 5, zufall() * 6, zufall() * 6, zufall() * 0.8 - 0.4];
    const m = new Uint8Array(B * H), verboten = new Uint8Array(B * H);
    for (let j = 0; j < H; j++) for (let i = 0; i < B; i++) m[j * B + i] = Math.sin(i / a[0] + a[2]) + Math.cos(j / a[1] + a[3]) + (zufall() - 0.5) * 0.3 > a[4] ? 1 : 0;
    for (let g = 0; g < 4; g++) {
      const cx = zufall() * B, cy = zufall() * H, w = 3 + zufall() * 25, h = 3 + zufall() * 25, t = zufall() * Math.PI, c = Math.cos(t), s = Math.sin(t);
      U.fuelleRing(verboten, B, H, [[-w, -h], [w, -h], [w, h], [-w, h], [-w, -h]].map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]));
    }
    for (let k = 0; k < m.length; k++) if (verboten[k]) m[k] = 0;
    const frei = U.freiAusMaske(verboten, B, H);
    for (const f of U.flaechenFormen(m, B, H, { minBildpunkte: 40 }).formen) {
      formen++;
      const t0 = cpuMs();
      const erg = U.hoechstensEcken(f, { frei, fuellen: (l) => U.ringFlaeche(l) <= 30 });
      langsamste = Math.max(langsamste, cpuMs() - t0);
      if (erg.geteilt) geteilt++;
      const zahl = new Uint8Array(B * H);
      for (const r of erg.ringe) {
        if (U.eckenZahl(r) > 24) fehler.push(`Fleck ${v}: ${U.eckenZahl(r)} Ecken`);
        if (!U.istEinfach(r)) fehler.push(`Fleck ${v}: nicht einfach`);
        if (!alleFrei(r, frei)) fehler.push(`Fleck ${v}: Seite durch ein Gebäude`);
        const z = new Uint8Array(B * H);
        U.fuelleRing(z, B, H, r);
        for (let k = 0; k < z.length; k++) zahl[k] += z[k];
      }
      let doppelt = 0, imGebaeude = 0;
      for (let k = 0; k < zahl.length; k++) { if (zahl[k] > 1) doppelt++; if (zahl[k] && verboten[k]) imGebaeude++; }
      if (doppelt) fehler.push(`Fleck ${v}: ${doppelt} Bildpunkte doppelt`);
      // Die Teile überlappen sich nirgends – auch nicht um einen Bruchteil
      // eines Bildpunkts (genau gemessen mit polygon-clipping). (Prüfung:
      // Wanderten Ecken über eine Schnittlinie, blieben die Mitten der
      // Bildpunkte trotzdem einfach gezählt – das sah die Zeile oben nicht.)
      for (let x = 0; x < erg.ringe.length; x++) {
        for (let y = x + 1; y < erg.ringe.length; y++) {
          let ueber = 0;
          try { ueber = flaechePc(polygonClipping.intersection([erg.ringe[x]], [erg.ringe[y]])); } catch { ueber = 0; }
          if (ueber > 1e-6) fehler.push(`Fleck ${v}: zwei Teile überlappen um ${ueber.toFixed(4)} Bildpunkte`);
        }
      }
      if (imGebaeude) fehler.push(`Fleck ${v}: ${imGebaeude} Bildpunkte im Gebäude`);
      const soll = new Uint8Array(B * H);
      U.fuelleRinge(soll, B, H, [f.aussen, ...f.loecher.filter((l) => U.ringFlaeche(l) > 30)]);
      let n = 0, drin = 0;
      for (let k = 0; k < soll.length; k++) if (soll[k]) { n++; if (zahl[k]) drin++; }
      if (!erg.notbehelf) schlechteste = Math.min(schlechteste, drin / n);
    }
  }
  pruefe(`Belastung: ${formen} zerfranste Formen um schräge Gebäude (${geteilt} geteilt) – jeder Ring ≤ 24 Ecken, einfach, keine Seite durch ein Gebäude, kein Bildpunkt im Gebäude, kein Bildpunkt doppelt, keine zwei Teile überlappen (genau)`, fehler.length === 0, fehler.slice(0, 4).join("; "));
  // Die Deckung: mindestens 97 % je Form – bis auf Kleinteile unter 20
  // Bildpunkten, die beim Teilen wegfallen (so im Bauplan vorgesehen). Bei
  // diesen künstlich zerfransten Formen kommt das vor; hier nur als Auskunft.
  console.log(`HINWEIS Belastung: kleinste Deckung ohne Notbehelf ${rund(100 * schlechteste, 2)} % (weggefallene Kleinteile unter 20 Bildpunkten); langsamste Form ${rund(langsamste, 1)} ms`);
}

// -------------------------------------------------------------------------
// 9. Maße
// -------------------------------------------------------------------------
{
  const w = (30 * Math.PI) / 180, c = Math.cos(w), s = Math.sin(w);
  const pkt = [];
  for (let i = 0; i <= 10; i++) for (let j = 0; j <= 4; j++) pkt.push([100 + i * c - j * s, 200 + i * s + j * c]);
  const r = U.kleinstesRechteck(pkt);
  pruefe("Rechteck: um 30 Grad gedrehtes Gitter 10 × 4 → Länge 10, Breite 4, Winkel 30 Grad, Fläche 40", Math.abs(r.laenge - 10) < 1e-9 && Math.abs(r.breite - 4) < 1e-9 && Math.abs(r.winkel - 30) < 1e-6 && Math.abs(r.flaeche - 40) < 1e-6, JSON.stringify({ laenge: r.laenge, breite: r.breite, winkel: r.winkel }));
  const zufall = zufallsfolge(3);
  let alleDrin = true, kleiner = true;
  for (let versuch = 0; versuch < 50; versuch++) {
    const p = [];
    for (let i = 0; i < 30; i++) p.push([451000 + zufall() * 40, 5744500 + zufall() * 15 + zufall() * 10]);
    const rr = U.kleinstesRechteck(p);
    const u = rr.richtung, v = [-u[1], u[0]];
    const proj = (q, d) => (q[0] - rr.mitte[0]) * d[0] + (q[1] - rr.mitte[1]) * d[1];
    if (!p.every((q) => Math.abs(proj(q, u)) <= rr.laenge / 2 + 1e-6 && Math.abs(proj(q, v)) <= rr.breite / 2 + 1e-6)) alleDrin = false;
    const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
    if (rr.flaeche > (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)) + 1e-6) kleiner = false;
  }
  pruefe("Rechteck: 50 zufällige Punktwolken (UTM-Zahlen) – alle Punkte im Rechteck, nie größer als das achsparallele", alleDrin && kleiner);
  const eins = U.kleinstesRechteck([[5, 5]]), zwei = U.kleinstesRechteck([[0, 0], [3, 4]]), linie = U.kleinstesRechteck([[0, 0], [1, 1], [2, 2], [5, 5]]);
  pruefe("Rechteck: ein Punkt (0 × 0), zwei Punkte (Länge 5, Breite 0, 53,13 Grad), Punkte auf einer Linie (Breite 0); ohne Punkte null", eins.laenge === 0 && eins.breite === 0 && Math.abs(zwei.laenge - 5) < 1e-9 && zwei.breite < 1e-9 && Math.abs(zwei.winkel - 53.13) < 0.01 && linie.breite < 1e-9 && Math.abs(linie.laenge - Math.hypot(5, 5)) < 1e-9 && U.kleinstesRechteck([]) === null);
}
{
  const l = [[0, 0], [10, 0], [10, 1], [1, 1], [1, 10], [0, 10], [0, 0]];
  const mitte = [5, 5];
  const ip = U.innenpunkt(l);
  pruefe("Innenpunkt: L-förmiger Weg – die Mitte des Rechtecks liegt daneben, der Innenpunkt im Weg", !imRing(...mitte, l) && imRing(...ip, l), JSON.stringify(ip));
  const mitLoch = U.innenpunkt(rechteck(0, 0, 10, 10), [rechteck(3, 3, 7, 7)]);
  pruefe("Innenpunkt: nicht im Loch, möglichst weit vom Rand", imRing(...mitLoch, rechteck(0, 0, 10, 10)) && !imRing(...mitLoch, rechteck(3, 3, 7, 7)) && Math.min(mitLoch[0], mitLoch[1], 10 - mitLoch[0], 10 - mitLoch[1]) >= 1.3, JSON.stringify(mitLoch));
  const utm = rechteck(451010.2, 5744510.7, 451018.2, 5744512.3);
  const ipu = U.innenpunkt(utm);
  pruefe("Innenpunkt: in UTM-Zahlen (8 × 1,6 m) auf der Mittellinie", Math.abs(ipu[1] - 5744511.5) < 0.05 && ipu[0] > 451010.2 && ipu[0] < 451018.2, JSON.stringify(ipu));
}
{
  const s1 = U.streifenMasse(rechteck(0, 0, 17, 1));
  const sL = U.streifenMasse([[0, 0], [9, 0], [9, 1], [1, 1], [1, 9], [0, 9], [0, 0]]);
  const s34 = U.streifenMasse(rechteck(0, 0, 3, 4));
  const kreis = []; for (let i = 0; i < 64; i++) kreis.push([5 * Math.cos((2 * Math.PI * i) / 64), 5 * Math.sin((2 * Math.PI * i) / 64)]); kreis.push(kreis[0]);
  const sk = U.streifenMasse(kreis), sq = U.streifenMasse(rechteck(0, 0, 5, 5));
  pruefe("Streifen: 1 × 17 m gerade und als L (Schenkel 9 m) → 1 m breit, 17 m lang", Math.abs(s1.breite - 1) < 1e-9 && Math.abs(s1.laenge - 17) < 1e-9 && Math.abs(sL.breite - 1) < 1e-9 && Math.abs(sL.laenge - 17) < 1e-9);
  pruefe("Streifen: 3 × 4 m bleibt 3 m breit (kein „Weg“); Quadrat 5 × 5; Kreis: so breit wie lang (√Fläche)", Math.abs(s34.breite - 3) < 1e-9 && Math.abs(s34.laenge - 4) < 1e-9 && Math.abs(sq.breite - 5) < 1e-9 && Math.abs(sk.breite - Math.sqrt(U.ringFlaeche(kreis))) < 1e-9 && sk.breite === sk.laenge);
}

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
