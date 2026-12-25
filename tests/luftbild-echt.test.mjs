// =========================================================================
// Test an echten Luftbildern: Schritt 4 („Rasen und Wege“, Zauberstab)
// gegen die von Hand gezeichnete Wahrheit – ohne Browser, ohne Netz (C11)
// -------------------------------------------------------------------------
// Die Daten sind Antworten der Landesdienste für zwei öffentliche Orte
// (tests/daten/luftbild/, Herkunft und Prüfsummen in QUELLE.md), gelesen mit
// dem Lader tests/luftbild-echt.mjs über dieselben Wege wie in der App:
//   - Coesfeld: ein Wohnblock, Flug am 07.04.2026 (Frühjahr, die Bäume
//     kahl). „coesfeld-garten“ ist ein Garten (Flurstück 50) mit dem Rahmen
//     der App; im ganzen Block wird JEDES der 22 Flurstücke gerechnet (auch
//     die ohne Punkte der Wahrheit) – so, als hätte es jemand als Garten
//     gewählt.
//   - Roxel: ein gedachtes Grundstück 63 m × 63 m im Ortskern von
//     Münster-Roxel, Flug am 27.02.2026 (Winter, kein Rasen zu sehen).
// Die Wahrheit (coesfeld-wahrheit.json, roxel-wahrheit.json) ist eine
// zufällige Stichprobe von Punkten mit Klasse (Rasen, Rasen im Schatten,
// befestigt, Dach, Gehölz …), dazu Flächen und Querlinien über Wege. Jeder
// Punkt zählt mit der MITTE seines Bildpunkts (nach der Prüfung: vorher mit
// der auf 0,1 m gerundeten UTM-Angabe – Punkt 163 lag so auf dem falschen
// Flurstück). Bekannte Abweichungen der Wahrheit stehen in QUELLE.md; die
// Grenzen unten lassen dafür Platz.
//
// Geprüft wird (die Zahlen mit etwas Abstand unter dem, was die Bausteine
// erreichten – damit keine kleine Änderung sie kippt):
//   - je Ort und Klasse: wie viele Rasen-Punkte in Rasen-Vorschlägen liegen
//     und wie viele Punkte in Rasen-Vorschlägen wirklich Rasen sind; ebenso
//     für befestigt (dazu, nur berichtet: dieselben Zahlen auf den sicheren
//     Punkten und nach der Fläche gewichtet)
//   - keine Rasen-Vorschläge auf Dach oder Gehölz über einer kleinen Grenze
//   - das Winterbild (Roxel): „kaum Grün“, keine Wege und Plätze, KEIN
//     Rasen im tiefen Winterschatten, der passende Hinweis in der Leiste
//   - das Frühjahrsbild (Coesfeld): jeder Rasen einzeln (Runde 2) mit
//     ehrlicher Begründung; die Grün-Schwelle nach Otsu in jedem Wohngarten
//   - Abwandlungen der echten Bilder (Helligkeit ± 15 %, Infrarot ± 10 %,
//     Dunst – alle Kanäle um gleich viel heller): dieselben Grenzen, und das
//     Winterbild bleibt ohne falschen Rasen – auch nachgestellt als
//     Winterbild mit etwas Rasen (ohne „kaum Grün“). Abgestimmt wurde an
//     den Bildern selbst, nicht an den Abwandlungen – sie zeigen, ob eine
//     Regel nur an diesem einen Bild hängt (es gibt kein zweites Bild zum
//     Gegenprüfen, siehe Bauplan 8).
//   - eingezeichnete Flächen gegen Vorschläge und Zauberstab (Überdeckung)
//   - die Breite von Wegen mit dem Zauberstab
//   - der Zauberstab unter kahlen Kronen (im Höhenmodell vom Sommer) – an
//     allen Rasen-Punkten unter Kronen im Garten
//   - (C12) Autos im Höhenmodell: die Einfahrt F04 gegen den Stand ohne die
//     Regel, im Block kein neuer Fehlgriff – auch im nachgestellten
//     Rückfall auf grobe Höhenklassen
//   - die Rechenzeit in Node, mit Abstand
// Bekannte Grenzen stehen als „HINWEIS (offen)“ in der Ausgabe.
// Aufruf: npm test (oder node tests/luftbild-echt.test.mjs)
// =========================================================================
import fs from "node:fs";
import polygonClipping from "polygon-clipping";
import { bestzeit } from "./rechenzeit.mjs";

const L = await import(new URL("./luftbild-echt.mjs", import.meta.url).href);
const F = await import(new URL("../src/flaechen.js", import.meta.url).href);
const FV = await import(new URL("../src/flaechenvorschlaege.js", import.meta.url).href);
const Z = await import(new URL("../src/zauberstab.js", import.meta.url).href);
const U = await import(new URL("../src/umriss.js", import.meta.url).href);
const A = await import(new URL("../src/analysebild.js", import.meta.url).href);
const HO = await import(new URL("../src/hoehen.js", import.meta.url).href);

let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };
// Was ein späterer Schritt angehen muss: kein Fehler, aber sichtbar.
const hinweisOffen = (text) => console.log("HINWEIS (offen) " + text);
const kurzerFehler = (fehler) => String((fehler && fehler.stack) || fehler).split("\n").slice(0, 3).join(" ");
async function teil(name, ablauf) {
  try {
    await ablauf();
  } catch (fehler) {
    pruefe(`${name}: läuft ohne Absturz durch`, false, kurzerFehler(fehler));
  }
}
// Eine Prüfung, deren Rechnung abstürzen könnte: Der Absturz trifft dann nur
// sie (NEU nach der Prüfung – vorher brach der ganze Teil ab, und die
// Prüfungen danach liefen still nicht). rechnung() → { ok, text }.
function pruefeSicher(name, rechnung) {
  let erg;
  try {
    erg = rechnung();
  } catch (fehler) {
    pruefe(`${name} (Rechnung abgestürzt)`, false, kurzerFehler(fehler));
    return null;
  }
  pruefe(name, erg.ok, erg.text);
  return erg;
}
const rund = (z, n = 2) => Number(z.toFixed(n));
const anteil = (a, b) => (b ? a / b : 0);
const bruch = (a, b) => `${a}/${b} (${Math.round(100 * anteil(a, b))} %)`;
const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const mittel = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);

// -------------------------------------------------------------------------
// Hilfen
// -------------------------------------------------------------------------
const WAHRHEIT = (name) => JSON.parse(fs.readFileSync(new URL(`./daten/luftbild/${name}-wahrheit.json`, import.meta.url), "utf-8"));

// Liegt ein Punkt in einem Ring? (Gerade-ungerade, UTM)
function imRing([x, y], r) {
  let innen = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) innen = !innen;
  }
  return innen;
}
// Flächen mit polygon-clipping, in örtlichen Metern (Genauigkeit bei
// UTM-Zahlen). Eine Form ist eine Liste von Vielecken [[Ring, Loch …], …].
const BEZUG = [373000, 5757000];
const geschlossen = (r) => (r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1] ? r : [...r, r[0]]);
const lokal = (ring) => geschlossen(ring).map(([o, n]) => [o - BEZUG[0], n - BEZUG[1]]);
const formAus = (vielecke) => vielecke.map((p) => p.map(lokal));
function flaecheVon(form) {
  let s = 0;
  for (const p of form) p.forEach((r, i) => {
    let a = 0;
    for (let k = 0; k + 1 < r.length; k++) a += r[k][0] * r[k + 1][1] - r[k + 1][0] * r[k][1];
    s += (i === 0 ? 1 : -1) * Math.abs(a) / 2;
  });
  return s;
}
// Die Masse zweier Formen: { a, b, schnitt, vereint } in m². Zuerst genau
// mit polygon-clipping; stürzt das ab (NEU nach der Prüfung: bei Formen aus
// vielen aneinanderstoßenden Teilen kam „Unable to complete output ring“
// oder ein zu tiefer Aufruf), über Masken mit 0,05 m Kantenlänge – auf etwa
// einen Prozent genau, aber nie ein Absturz.
function masse(a, b) {
  try {
    const vereint = (form) => (form.length ? polygonClipping.union(...form.map((p) => [p])) : []);
    const A_ = vereint(a), B_ = vereint(b);
    const schnitt = A_.length && B_.length ? flaecheVon(polygonClipping.intersection(A_, B_)) : 0;
    const beide = A_.length && B_.length ? flaecheVon(polygonClipping.union(A_, B_)) : flaecheVon(A_) + flaecheVon(B_);
    return { a: flaecheVon(A_), b: flaecheVon(B_), schnitt, vereint: beide, weg: "genau" };
  } catch {
    return masseUeberMasken(a, b);
  }
}
function masseUeberMasken(a, b, schritt = 0.05) {
  const punkte = [...a, ...b].flat(2);
  if (!punkte.length) return { a: 0, b: 0, schnitt: 0, vereint: 0, weg: "masken" };
  const x0 = Math.min(...punkte.map((p) => p[0])), x1 = Math.max(...punkte.map((p) => p[0]));
  const y0 = Math.min(...punkte.map((p) => p[1])), y1 = Math.max(...punkte.map((p) => p[1]));
  const W = Math.max(1, Math.ceil((x1 - x0) / schritt)), H = Math.max(1, Math.ceil((y1 - y0) / schritt));
  const maske = (form) => {
    const m = new Uint8Array(W * H), t = new Uint8Array(W * H);
    for (const vieleck of form) {
      t.fill(0);
      U.fuelleRinge(t, W, H, vieleck.map((r) => r.map(([x, y]) => [(x - x0) / schritt, (y1 - y) / schritt])));
      for (let k = 0; k < t.length; k++) if (t[k]) m[k] = 1;
    }
    return m;
  };
  const mA = maske(a), mB = maske(b);
  let na = 0, nb = 0, ns = 0, nv = 0;
  for (let k = 0; k < mA.length; k++) {
    if (mA[k]) na++;
    if (mB[k]) nb++;
    if (mA[k] && mB[k]) ns++;
    if (mA[k] || mB[k]) nv++;
  }
  const f = schritt * schritt;
  return { a: na * f, b: nb * f, schnitt: ns * f, vereint: nv * f, weg: "masken" };
}
// Überdeckung (IoU) zweier Formen
const iou = (a, b) => { const m = masse(a, b); return m.vereint > 0 && m.a > 0 && m.b > 0 ? m.schnitt / m.vereint : 0; };
// Welcher Anteil von a liegt in b?
const anteilIn = (a, b) => { const m = masse(a, b); return m.a > 0 ? m.schnitt / m.a : 0; };
// Die Form eines Zauberstab-Ergebnisses (Ringe in UTM) als Form
const formDerRinge = (ringe) => formAus(ringe.map((r) => [r]));

// Ein Bild abwandeln (für die Abwandlungen): hell – Faktor auf Rot, Grün,
// Blau und Infrarot (Belichtung); nir – Faktor nur auf das Infrarot; dunst –
// so viele Stufen mehr auf allen vier Kanälen (Streulicht). Grün und Blau
// des Infrarotbilds bleiben Rot und Grün des Farbbilds – sonst deckten sich
// die Bilder nicht mehr.
const k8 = (x) => (x < 0 ? 0 : x > 255 ? 255 : Math.round(x));
function abgewandelt(bild, { hell = 1, nir = 1, dunst = 0 } = {}) {
  if (hell === 1 && nir === 1 && dunst === 0) return bild;
  const rgb = { ...bild.rgb, rgba: new Uint8ClampedArray(bild.rgb.rgba) };
  const cir = { ...bild.cir, rgba: new Uint8ClampedArray(bild.cir.rgba) };
  for (let q = 0; q < rgb.rgba.length; q += 4) {
    const r = k8(rgb.rgba[q] * hell + dunst), g = k8(rgb.rgba[q + 1] * hell + dunst), b = k8(rgb.rgba[q + 2] * hell + dunst);
    rgb.rgba[q] = r; rgb.rgba[q + 1] = g; rgb.rgba[q + 2] = b;
    cir.rgba[q] = k8(cir.rgba[q] * hell * nir + dunst); cir.rgba[q + 1] = r; cir.rgba[q + 2] = g;
  }
  return { ...bild, rgb, cir, decken: A.deckenSich(rgb, cir) };
}

// Ein Garten wie in der App: Raster → Flächen → Vorschläge (mit den eigenen
// Gebäuden des Katasters im Plan, wie nach „Automatisch erfassen“). Zu
// jedem Vorschlag der Umriss in UTM (der Fund, aus dem er wurde).
// ab: eine Abwandlung des Bilds; einstellungen: für flaechen.js.
function rechne(ort, { ab = null, einstellungen = {} } = {}) {
  const t0 = performance.now();
  const bild = ab ? abgewandelt(ort.bild, ab) : ort.bild;
  const R = A.analyseRaster(bild, { gitter: ort.gitter, grundstueck: ort.grundstueck, gebaeude: ort.gebaeude });
  const t1 = performance.now();
  const erg = F.erkenneFlaechen(R, { jahreszeit: ort.jahreszeit, flug: ort.flug, grundstueck: ort.grundstueck, gebaeude: ort.gebaeude, einstellungen, mitMasken: true });
  const t2 = performance.now();
  const kandidaten = FV.ausFlaechen(erg, { flug: ort.flug, mitInfrarot: R.mitInfrarot });
  const eigene = ort.gebaeudeListe.filter((g) => g.imGrundstueck && g.typ).map((g, i) => ({ id: `geb-${i + 1}`, typ: g.typ, art: "flaeche", coords: g.ring, herkunft: g.herkunft }));
  const offen = FV.ordne(kandidaten, { objekte: eigene, erledigt: [] });
  const funde = [...erg.rasen, ...erg.befestigt, ...erg.pools];
  // Vorschlag → Fund: gleicher Typ, gleiche Eckenzahl, erste Ecke auf 1 cm
  const ringVon = (v) => {
    const c = v.objekt.coords;
    const q = A.utmRingeAus([{ art: "flaeche", coords: [c[0], c[1], c[2], c[0]] }])[0][0];
    const f = funde.find((x) => x.typ === v.objekt.typ && x.ring.length === c.length && Math.abs(x.ring[0][0] - q[0]) < 0.01 && Math.abs(x.ring[0][1] - q[1]) < 0.01);
    return f ? f.ring : null;
  };
  const vorschlaege = offen.map((v) => ({ v, typ: v.objekt.typ, ring: ringVon(v) }));
  const leiste = FV.hinweisNachSuche({ hinweise: erg.hinweise, flug: ort.flug, zahl: offen.length, rasen: offen.filter((v) => v.objekt.typ === "rasen").length, decken: bild.decken });
  return { R, erg, offen, vorschlaege, leiste, zeitRaster: t1 - t0, zeitFlaechen: t2 - t1 };
}
const FAMILIE = { rasen: "rasen", terrasse: "befestigt", weg: "befestigt", stellplatz: "befestigt", pool: "pool" };
// In welchen Familien von Vorschlägen liegt der Punkt?
function familienAm(utm, vorschlaege) {
  const fam = new Set();
  for (const x of vorschlaege) if (x.ring && imRing(utm, x.ring)) fam.add(FAMILIE[x.typ]);
  return fam;
}
const istRasen = (k) => k === "rasen" || k === "rasen-schatten";
const istBefestigt = (k) => k === "befestigt" || k === "befestigt-schatten";
// Zählung je Klasse: n, in Rasen, in befestigt – dazu Präzision (ohne die
// Punkte „unklar“). gewicht(p): für die nach der Fläche gewichteten Zahlen.
function zaehle(punkte, gewicht = () => 1) {
  const je = {};
  for (const p of punkte) {
    const z = (je[p.klasse] ||= { n: 0, rasen: 0, befestigt: 0, punkte: [] });
    z.n++;
    if (p.fam.has("rasen")) z.rasen++;
    if (p.fam.has("befestigt")) z.befestigt++;
    if (p.fam.size) z.punkte.push(`${p.nr}${p.sicher ? "" : "?"}`);
  }
  const k = (name) => je[name] || { n: 0, rasen: 0, befestigt: 0, punkte: [] };
  const inRasen = punkte.filter((p) => p.fam.has("rasen") && p.klasse !== "unklar");
  const inBef = punkte.filter((p) => p.fam.has("befestigt") && p.klasse !== "unklar");
  const summe = (liste) => liste.reduce((s, p) => s + gewicht(p), 0);
  return {
    je, k,
    rasenTreffer: k("rasen").rasen + k("rasen-schatten").rasen, rasenWahr: k("rasen").n + k("rasen-schatten").n,
    rasenRichtig: inRasen.filter((p) => istRasen(p.klasse)).length, rasenAlle: inRasen.length,
    befTreffer: k("befestigt").befestigt + k("befestigt-schatten").befestigt, befWahr: k("befestigt").n + k("befestigt-schatten").n,
    befRichtig: inBef.filter((p) => istBefestigt(p.klasse)).length, befAlle: inBef.length,
    // nach der Fläche gewichtet (Anteil 0 … 1)
    gewichtet: {
      rasenTreffer: anteil(summe(punkte.filter((p) => istRasen(p.klasse) && p.fam.has("rasen"))), summe(punkte.filter((p) => istRasen(p.klasse)))),
      rasenPraezision: anteil(summe(inRasen.filter((p) => istRasen(p.klasse))), summe(inRasen)),
      befTreffer: anteil(summe(punkte.filter((p) => istBefestigt(p.klasse) && p.fam.has("befestigt"))), summe(punkte.filter((p) => istBefestigt(p.klasse)))),
      befPraezision: anteil(summe(inBef.filter((p) => istBefestigt(p.klasse))), summe(inBef)),
    },
  };
}
// Kurz: Treffer und Präzision (für die Ausgabe)
const kurzZahlen = (z) => `Rasen ${z.rasenTreffer}/${z.rasenWahr}, Präzision ${z.rasenRichtig}/${z.rasenAlle}; befestigt ${z.befTreffer}/${z.befWahr}, Präzision ${z.befRichtig}/${z.befAlle}`;
// (Die Präzision von befestigt steht nur für Wohnflurstücke da – auf einem
// Straßenflurstück ist die Straße befestigt, zählt aber nicht als Klasse
// „befestigt“.)
const prozentGewichtet = (g) => `Rasen ${Math.round(100 * g.rasenTreffer)} %, Präzision ${Math.round(100 * g.rasenPraezision)} %; befestigt ${Math.round(100 * g.befTreffer)} %`;

// Zauberstab: Breite einer Form entlang einer Querlinie durch „mitte“ – die
// Strecke um die Mitte, die in der VEREINIGUNG der Ringe liegt (NEU nach der
// Prüfung: vorher wurden die Schnittpunkte aller Ringe der Reihe nach
// gepaart; besteht die Form aus Teilen, die aneinanderstoßen, maß das nur
// eins davon – an W1b 0,70 statt 0,88 m).
function breiteEntlang(ringe, mitte, richtung) {
  const ts = [];
  for (const r of ringe) {
    for (let i = 0; i + 1 < r.length; i++) {
      const [ax, ay] = r[i], [bx, by] = r[i + 1];
      const ex = bx - ax, ey = by - ay, den = richtung[0] * ey - richtung[1] * ex;
      if (Math.abs(den) < 1e-12) continue;
      const wx = ax - mitte[0], wy = ay - mitte[1];
      const t = (wx * ey - wy * ex) / den, s = (wx * richtung[1] - wy * richtung[0]) / den;
      if (s >= 0 && s <= 1) ts.push(t);
    }
  }
  ts.sort((a, b) => a - b);
  const drin = (t) => ringe.some((r) => imRing([mitte[0] + t * richtung[0], mitte[1] + t * richtung[1]], r));
  // die Abschnitte zwischen den Schnittpunkten, die in der Form liegen –
  // aneinanderstoßende zusammengefasst
  const stuecke = [];
  for (let i = 0; i + 1 < ts.length; i++) {
    if (ts[i + 1] - ts[i] < 1e-9 || !drin((ts[i] + ts[i + 1]) / 2)) continue;
    const letztes = stuecke[stuecke.length - 1];
    if (letztes && ts[i] - letztes[1] < 1e-6) letztes[1] = ts[i + 1];
    else stuecke.push([ts[i], ts[i + 1]]);
  }
  let best = null;
  for (const [a, b] of stuecke) {
    const d = a <= 0 && b >= 0 ? 0 : Math.min(Math.abs(a), Math.abs(b));
    if (!best || d < best.d) best = { d, laenge: b - a };
  }
  return best ? best.laenge : 0;
}
// Zauberstab an einer Querlinie (Typ Weg): Breite und Fläche der ersten Form
function wegBreite(R, ort, [a, b], einstellungen = {}) {
  const mitte = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const z = Z.zauberstab(R, mitte, { typ: "weg", grundstueck: ort.grundstueck, gebaeude: ort.gebaeude, einstellungen });
  if (!z.geht) return { breite: NaN, flaeche: 0 };
  const f = z.form(z.start);
  return { breite: breiteEntlang(f.ringe, mitte, [(b[0] - a[0]) / len, (b[1] - a[1]) / len]), flaeche: f.flaeche };
}

// -------------------------------------------------------------------------
// Laden und Rechnen (einmal für alle Teile)
// -------------------------------------------------------------------------
const W_COES = WAHRHEIT("coesfeld"), W_ROX = WAHRHEIT("roxel");
const garten = await L.ladeOrt("coesfeld-garten");
const block = await L.ladeOrt("coesfeld-block");
const roxel = await L.ladeOrt("roxel");
const RG = rechne(garten);
const RX = rechne(roxel);
// Die Punkte: die Mitte ihres Bildpunkts (im Block bzw. in Roxel)
const BP = A.BILDPUNKT_M;
const mitteImBlock = (p) => [block.bild.rahmen.west + (p.bildpunkt_block[0] + 0.5) * BP, block.bild.rahmen.nord - (p.bildpunkt_block[1] + 0.5) * BP];
const flstVon = (utm) => { const f = block.flurstuecke.find((x) => imRing(utm, x.ring25832)); return f ? f.id : null; };
const PK_COES = W_COES.punkte.map((p) => { const utm = mitteImBlock(p); return { nr: p.nr, klasse: p.klasse, sicher: p.sicher, utm, imGarten: p.im_grundstueck_garten, dichte: p.dichte_je_m2, flst: flstVon(utm) }; });
// Coesfeld: jedes Flurstück des Blocks als eigener Garten
const gaerten = new Map();
for (const f of block.flurstuecke) {
  const g = await L.gartenImBlock(block, f.id);
  gaerten.set(f.id, { ort: g, r: rechne(g), nutzung: f.nutzung || "" });
}
for (const p of PK_COES) p.fam = p.flst && gaerten.has(p.flst) ? familienAm(p.utm, gaerten.get(p.flst).r.vorschlaege) : new Set();
const PK_ROX = W_ROX.punkte.filter((p) => p.bereich === "grundstueck").map((p) => ({ nr: p.nr, klasse: p.klasse, sicher: p.sicher, utm: [roxel.bild.rahmen.west + p.bild.x * BP, roxel.bild.rahmen.nord - p.bild.y * BP] }));
for (const p of PK_ROX) p.fam = familienAm(p.utm, RX.vorschlaege);
const strassenFlst = new Set(block.flurstuecke.filter((f) => /Straßenverkehr/.test(f.nutzung || "")).map((f) => f.id));
const gewichtCoes = (p) => 1 / p.dichte; // m² je Punkt (Schichten verschieden dicht, siehe QUELLE.md)

// -------------------------------------------------------------------------
// 1. Coesfeld-Garten (Flurstück 50, April)
// -------------------------------------------------------------------------
await teil("Coesfeld-Garten", async () => {
  const s = RG.erg.schwelle;
  pruefe("Coesfeld-Garten (April): Otsu gilt (zwei Gruppen), Schwelle 0,17 bis 0,25, keine Hinweise", !s.fest && s.wert >= 0.17 && s.wert <= 0.25 && RG.erg.hinweise.length === 0, `Schwelle ${rund(s.wert, 3)}, Trennschärfe ${rund(s.trennschaerfe, 3)}, Gruppen ${s.gruppen ? `${rund(s.gruppen.unten, 3)} / ${rund(s.gruppen.oben, 3)}` : "–"}, Hinweise ${JSON.stringify(RG.erg.hinweise)}`);
  for (const p of PK_COES) if (p.imGarten) p.famGarten = familienAm(p.utm, RG.vorschlaege);
  const imGarten = PK_COES.filter((p) => p.imGarten).map((p) => ({ ...p, fam: p.famGarten }));
  const z = zaehle(imGarten);
  const zs = zaehle(imGarten.filter((p) => p.sicher));
  // erreicht: 36/61 (59 %), Präzision 36/37
  pruefe("… Rasen: mindestens 50 % der Rasen-Punkte im Garten (Sonne und Schatten) liegen in Rasen-Vorschlägen", anteil(z.rasenTreffer, z.rasenWahr) >= 0.5, `${bruch(z.rasenTreffer, z.rasenWahr)} – Sonne ${bruch(z.k("rasen").rasen, z.k("rasen").n)}, Schatten ${bruch(z.k("rasen-schatten").rasen, z.k("rasen-schatten").n)}`);
  pruefe("… mindestens 90 % der Punkte in Rasen-Vorschlägen sind Rasen (ohne „unklar“)", anteil(z.rasenRichtig, z.rasenAlle) >= 0.9, `${bruch(z.rasenRichtig, z.rasenAlle)} · nur sichere Punkte: ${kurzZahlen(zs)}`);
  // (Die Punkte 56 und 58 – „Rasen im Schatten“, unsicher – liegen in
  // befestigten Vorschlägen; nach ihren Werten sind sie eher beschattetes
  // Pflaster, siehe QUELLE.md. Mit ihnen 9/13, ohne 9/11.)
  pruefe("… befestigt (Einfahrt, Hof – meist im Schatten): mindestens 60 % in befestigten Vorschlägen, davon mindestens 60 % wirklich befestigt", anteil(z.befTreffer, z.befWahr) >= 0.6 && anteil(z.befRichtig, z.befAlle) >= 0.6, `Treffer ${bruch(z.befTreffer, z.befWahr)}, Präzision ${bruch(z.befRichtig, z.befAlle)}`);
  pruefe("… kein Rasen-Vorschlag auf einem Punkt mit Dach oder Gehölz", z.k("dach").rasen === 0 && z.k("gehoelz").rasen === 0, `Dach ${z.k("dach").rasen}/${z.k("dach").n}, Gehölz ${z.k("gehoelz").rasen}/${z.k("gehoelz").n}`);
  // Frühjahrsbild: jeder Rasen einzeln, mit ehrlicher Begründung
  const rasen = RG.offen.filter((v) => v.objekt.typ === "rasen");
  pruefe("… Frühjahrsbild: jeder Rasen-Vorschlag einzeln (Runde 2, „winterbild“, Sicherheit höchstens 0,55) – keiner über „Alle übernehmen“", rasen.length > 0 && rasen.every((v) => FV.runde(v) === 2 && v.merkmale.includes("winterbild") && v.sicherheit <= 0.55), `${rasen.length} Rasen, Runde 1: ${RG.offen.filter((v) => FV.runde(v) === 1).length}`);
  const aprilGanz = "Nicht aus dem Sommer – unter Bäumen kann Rasen fehlen, Rand und Fläche bitte prüfen.";
  const aprilTeil = "Teil einer größeren Rasenfläche, nicht aus dem Sommer – unter Bäumen kann Rasen fehlen, bitte prüfen.";
  pruefe("… die Begründung sagt, was im April schiefgehen kann: „Nicht aus dem Sommer – unter Bäumen kann Rasen fehlen, Rand und Fläche bitte prüfen.“ (ein Teil einer größeren Fläche sagt das mit)", rasen.every((v) => FV.begruendung(v) === (v.merkmale.includes("geteilt") ? aprilTeil : aprilGanz)), `${rasen.filter((v) => v.merkmale.includes("geteilt")).length} von ${rasen.length} als Teil: ${FV.begruendung(rasen[0])}`);
  // Eingezeichnete Flächen
  const wahr = (id) => { const f = W_COES.flaechen.find((x) => x.id === id); return [[f.ring.map((q) => q.utm), ...(f.loecher || []).map((l) => l.map((q) => q.utm))]]; };
  const vonTyp = (fam) => RG.vorschlaege.filter((x) => x.ring && FAMILIE[x.typ] === fam).map((x) => [x.ring]);
  pruefeSicher("… Überdeckung aller Rasen-Vorschläge mit dem eingezeichneten Rasen (F03 + F10, 385 m²) mindestens 0,55", () => {
    const w = iou(formAus(vonTyp("rasen")), formAus([...wahr("F03_rasen_garten"), ...wahr("F10_rasen_garten_sued")]));
    return { ok: w >= 0.55, text: `IoU ${rund(w)}` };
  });
  // (C12: 0,75 → 0,83 – das Auto, das im Höhenmodell auf der Einfahrt
  // steht, zählt jetzt zum Stellplatz; vorher war die Grenze 0,65)
  pruefeSicher("… die Einfahrt (F04, 49 m², sehr dunkel, darauf ein Auto): Überdeckung der befestigten Vorschläge mindestens 0,78", () => {
    const w = iou(formAus(vonTyp("befestigt").filter((r) => anteilIn(formAus([r]), formAus(wahr("F04_einfahrt_garten"))) > 0.3)), formAus(wahr("F04_einfahrt_garten")));
    return { ok: w >= 0.78, text: `IoU ${rund(w)}` };
  });
  pruefeSicher("… das Beet (F07, nicht vorschlagen) liegt höchstens zu 10 % unter Vorschlägen", () => {
    const w = anteilIn(formAus(wahr("F07_beet_garten")), formAus(RG.vorschlaege.filter((x) => x.ring).map((x) => [x.ring])));
    return { ok: w <= 0.1, text: `${Math.round(100 * w)} %` };
  });
  // Bekannte Grenze: Rasen unter kahlen Kronen (Höhenmodell vom Sommer)
  const unterKrone = imGarten.filter((p) => p.klasse === "rasen" && !p.fam.has("rasen")).map((p) => p.nr);
  hinweisOffen(`Rasen unter kahlen Bäumen (Frühjahrsbild, Höhenmodell vom Sommer): ${unterKrone.length} von ${z.k("rasen").n} Rasen-Punkten in der Sonne fehlen im Garten (Nr. ${unterKrone.join(", ")}) – fast alle unter Kronen, die im Höhenmodell 3 bis 7 m hoch sind. Eine Kronen-Regel, die das auffängt, legte gemessen auch Rasen auf Sträucher, ein Beet und einen Teich (Bauplan, C11 – Ergebnis).`);
});

// -------------------------------------------------------------------------
// 2. Coesfeld-Block (22 Flurstücke, 320 Punkte)
// -------------------------------------------------------------------------
await teil("Coesfeld-Block", async () => {
  const z = zaehle(PK_COES.filter((p) => p.flst && gaerten.has(p.flst)), gewichtCoes);
  const zw = zaehle(PK_COES.filter((p) => p.flst && gaerten.has(p.flst) && !strassenFlst.has(p.flst)), gewichtCoes);
  const zs = zaehle(PK_COES.filter((p) => p.flst && gaerten.has(p.flst) && p.sicher));
  pruefe(`Coesfeld-Block: alle 320 Punkte liegen auf einem der ${block.flurstuecke.length} gerechneten Flurstücke`, PK_COES.every((p) => p.flst && gaerten.has(p.flst)) && gaerten.size === 22, `${gaerten.size} Flurstücke, ${new Set(PK_COES.map((p) => p.flst)).size} davon mit Punkten`);
  // erreicht: Rasen 86/135 (64 %), Präzision 86/97 (89 %); befestigt 36/56
  // (64 %), Präzision auf Wohnflurstücken 36/51 (71 %)
  pruefe("… Rasen: mindestens 55 % der Rasen-Punkte in Rasen-Vorschlägen (Sonne mindestens 50 %, Schatten mindestens 65 %)", anteil(z.rasenTreffer, z.rasenWahr) >= 0.55 && anteil(z.k("rasen").rasen, z.k("rasen").n) >= 0.5 && anteil(z.k("rasen-schatten").rasen, z.k("rasen-schatten").n) >= 0.65, `${bruch(z.rasenTreffer, z.rasenWahr)} – Sonne ${bruch(z.k("rasen").rasen, z.k("rasen").n)}, Schatten ${bruch(z.k("rasen-schatten").rasen, z.k("rasen-schatten").n)}`);
  // Die Stichprobe ist verschieden dicht (im Garten 1 Punkt je 6,7 m²,
  // sonst je 34,8 m²) – darum dazu die nach der Fläche gewichteten Zahlen
  // und die auf den sicheren Punkten (nur berichtet).
  pruefe("… mindestens 82 % der Punkte in Rasen-Vorschlägen sind Rasen", anteil(z.rasenRichtig, z.rasenAlle) >= 0.82, `${bruch(z.rasenRichtig, z.rasenAlle)} · nach der Fläche gewichtet: ${prozentGewichtet(z.gewichtet)} · nur sichere Punkte: ${kurzZahlen(zs)}`);
  pruefe("… befestigt: mindestens 55 % der befestigten Punkte in befestigten Vorschlägen; auf Wohnflurstücken mindestens 62 % der Punkte in befestigten Vorschlägen wirklich befestigt", anteil(z.befTreffer, z.befWahr) >= 0.55 && anteil(zw.befRichtig, zw.befAlle) >= 0.62, `Treffer ${bruch(z.befTreffer, z.befWahr)} (Sonne ${bruch(z.k("befestigt").befestigt, z.k("befestigt").n)}, Schatten ${bruch(z.k("befestigt-schatten").befestigt, z.k("befestigt-schatten").n)}), Präzision ${bruch(zw.befRichtig, zw.befAlle)} (gewichtet ${Math.round(100 * zw.gewichtet.befPraezision)} %)`);
  pruefe("… Rasen auf Dach höchstens 1 von 36 Punkten, auf Gehölz höchstens 3 von 34 (unter 10 %)", z.k("dach").rasen <= 1 && z.k("gehoelz").rasen <= 3, `Dach ${z.k("dach").rasen}/${z.k("dach").n}, Gehölz ${z.k("gehoelz").rasen}/${z.k("gehoelz").n}`);
  pruefe("… auf einem Straßenflurstück wird die Straße befestigt, nie Rasen", z.k("strasse").rasen === 0 && z.k("strasse").befestigt >= 10, `Straße: Rasen ${z.k("strasse").rasen}, befestigt ${z.k("strasse").befestigt} von ${z.k("strasse").n}`);
  // Die Grün-Schwelle: In jedem Wohngarten gilt Otsu – auch in den beiden,
  // die fast nur Pflaster haben (Flurstücke 63 und 835, Trennschärfe 0,719
  // und 0,661; nach der Prüfung über „zwei Gruppen“, siehe flaechen.js
  // zweiGruppen – vorher galt dort die feste Winterschwelle 0,07).
  const wohn = [...gaerten].filter(([id]) => !strassenFlst.has(id));
  const fest = wohn.filter(([, g]) => g.r.erg.schwelle.fest).map(([id, g]) => `${id.slice(11, 14)} (Trennschärfe ${rund(g.r.erg.schwelle.trennschaerfe, 3)})`);
  pruefe(`… die Grün-Schwelle kommt in jedem der ${wohn.length} Wohngärten aus Otsu (0,13 bis 0,25) – keine feste Schwelle, auch nicht in den Gärten fast nur aus Pflaster`, fest.length === 0 && wohn.every(([, g]) => g.r.erg.schwelle.wert >= 0.13 && g.r.erg.schwelle.wert <= 0.25), fest.length ? `fest: ${fest.join(", ")}` : `Schwellen ${[...new Set(wohn.map(([, g]) => rund(g.r.erg.schwelle.wert, 3)))].sort().join(", ")}; Trennschärfe ${rund(Math.min(...wohn.map(([, g]) => g.r.erg.schwelle.trennschaerfe)), 3)} bis ${rund(Math.max(...wohn.map(([, g]) => g.r.erg.schwelle.trennschaerfe)), 3)}`);
  pruefe("… jeder Rasen-Vorschlag im Block einzeln (Runde 2) – April ist kein Sommerbild", [...gaerten].every(([, g]) => g.r.offen.every((v) => FV.runde(v) === 2)));
  // Flächen
  const wahr = (id) => { const f = W_COES.flaechen.find((x) => x.id === id); return [[f.ring.map((q) => q.utm), ...(f.loecher || []).map((l) => l.map((q) => q.utm))]]; };
  const amOrt = (id) => gaerten.get(flstVon(U.innenpunkt(W_COES.flaechen.find((x) => x.id === id).ring.map((q) => q.utm))));
  const iouFam = (id, fam) => { const G = amOrt(id); const w = formAus(wahr(id)); const meine = G.r.vorschlaege.filter((x) => x.ring && FAMILIE[x.typ] === fam && anteilIn(formAus([[x.ring]]), w) > 0.05).map((x) => [x.ring]); return iou(formAus(meine), w); };
  pruefeSicher("… der Rasen im Südwesten (F05, 119 m², zum Teil im Schatten): Überdeckung mindestens 0,65", () => { const w = iouFam("F05_rasen_sued", "rasen"); return { ok: w >= 0.65, text: `IoU ${rund(w)}` }; });
  pruefeSicher("… der Plattenweg zum Pool (F02, 0,9 m breit): Überdeckung der befestigten Vorschläge mindestens 0,4", () => { const w = iouFam("F02_weg_pool", "befestigt"); return { ok: w >= 0.4, text: `IoU ${rund(w)}` }; });
  try {
    const teich = anteilIn(formAus(wahr("F08_teich")), formAus(amOrt("F08_teich").r.vorschlaege.filter((x) => x.ring).map((x) => [x.ring])));
    hinweisOffen(`Teich (F08, 20 m², nicht vorschlagen): ${Math.round(100 * teich)} % liegen unter Vorschlägen (Bauplan: höchstens 20 %) – sein dunkles Wasser sieht aus wie Pflaster, der Steinrand wie Rasen.`);
  } catch (fehler) {
    hinweisOffen(`Teich (F08): nicht zu messen (${kurzerFehler(fehler)})`);
  }
  const pool = amOrt("F01_pool").r.erg.pools.length;
  hinweisOffen(`Pool (F01, 8 m²): ${pool ? "gefunden" : "nicht gefunden"} – sein Wasser hat Infrarot (NDVI um 0, Regel: höchstens −0,2); mit nur einem Pool in den Daten bleibt die Regel (der Zauberstab findet ihn).`);
  const dachBef = z.k("dach").befestigt, autoBef = z.k("fahrzeug").befestigt;
  hinweisOffen(`Befestigt auf ${dachBef} von ${z.k("dach").n} Dach-Punkten (Vordach, Gewächshaus und Schuppen, die weder im Kataster noch im Höhenmodell stehen, Dachüberstände) und auf ${autoBef} von ${z.k("fahrzeug").n} Autos – befestigte Vorschläge sind immer einzeln zu prüfen (F2).`);
});

// -------------------------------------------------------------------------
// 3. Roxel (Winterbild vom Februar, kein Rasen zu sehen)
// -------------------------------------------------------------------------
await teil("Roxel", async () => {
  pruefe("Roxel (Februar): Hinweise „kaum-gruen“ und „schwelle-fest“ (weniger als 10 % des besonnten Bodens grün)", RX.erg.hinweise.includes("kaum-gruen") && RX.erg.hinweise.includes("schwelle-fest") && RX.erg.schwelle.gruenAnteil < 0.1, `${JSON.stringify(RX.erg.hinweise)}, Grün-Anteil ${rund(100 * RX.erg.schwelle.gruenAnteil, 1)} %`);
  // C11: vorher 41 Rasen-Vorschläge (630 m²) im tiefen Winterschatten, 52
  // Punkte der Wahrheit darin, keiner sicher Rasen
  pruefe("… kein Rasen-Fund im tiefen Winterschatten oder am Rand der immergrünen Hecke: kein Rasen-Vorschlag (vor C11: 41 mit 630 m²)", RX.erg.rasen.length === 0 && RX.offen.filter((v) => v.objekt.typ === "rasen").length === 0, `${RX.erg.rasen.length} Rasen, ${Math.round(RX.erg.rasen.reduce((s, f) => s + f.flaeche, 0))} m²`);
  pruefe("… keine Terrassen, Wege und Stellplätze (kaum Grün – Entscheidung aus der Bauplan-Prüfung)", RX.offen.every((v) => !["terrasse", "weg", "stellplatz"].includes(v.objekt.typ)));
  const z = zaehle(PK_ROX);
  pruefe("… kein Punkt der Wahrheit im Grundstück (187) liegt in einem Vorschlag", PK_ROX.every((p) => p.fam.size === 0), `${PK_ROX.filter((p) => p.fam.size).length} Punkte in Vorschlägen`);
  pruefe("… die Leiste sagt, was zu tun ist: „Im Winterbild ist kaum Grün zu sehen – Rasen und Wege bitte mit dem Zauberstab oder selbst einzeichnen.“", RX.leiste === "Im Winterbild ist kaum Grün zu sehen – Rasen und Wege bitte mit dem Zauberstab oder selbst einzeichnen.", RX.leiste);
  hinweisOffen(`Im Winterbild bleiben ${z.k("befestigt").n} befestigte Punkte in der Sonne und ${z.k("befestigt-schatten").n} im Schatten ohne Vorschlag (bei kaum Grün keine Wege und Plätze – so entschieden; der Zauberstab umfährt sie).`);
});

// -------------------------------------------------------------------------
// 4. Abwandlungen der echten Bilder (NEU nach der Prüfung)
// -------------------------------------------------------------------------
// Abgestimmt wurde an den beiden Bildern selbst; ein zweites Bild zum
// Gegenprüfen gibt es nicht (Bauplan 8: zwei Orte, kein Halteset). Die
// Abwandlungen zeigen, ob eine Regel an genau diesem Bild hängt: Vorher
// kamen mit 12 Stufen Dunst in Roxel 31 falsche Rasen-Vorschläge zurück
// (der Schatten war dann heller als die feste Grenze 45), und mit 10 %
// mehr Licht fiel ein Coesfelder Garten unter die Trennschärfe – Pflaster
// wurde Rasen. (Helligkeit: Rot, Grün, Blau und Infrarot mal dem Faktor;
// Infrarot: nur das Infrarot; Dunst: alle vier Kanäle um gleich viele
// Stufen heller.)
await teil("Abwandlungen Roxel", async () => {
  for (const dunst of [10, 15]) {
    const r = rechne(roxel, { ab: { dunst } });
    const imVorschlag = PK_ROX.filter((p) => familienAm(p.utm, r.vorschlaege).size).length;
    pruefe(`Roxel mit ${dunst} Stufen Dunst: weiter „kaum Grün“, kein Rasen-Vorschlag, kein Punkt der Wahrheit in einem Vorschlag (vorher mit 10: 8 Rasen, mit 15: 30 Rasen mit 491 m²)`, r.erg.hinweise.includes("kaum-gruen") && r.erg.rasen.length === 0 && imVorschlag === 0, `Grün-Anteil ${rund(100 * r.erg.schwelle.gruenAnteil, 1)} %, ${r.erg.rasen.length} Rasen, ${imVorschlag} Punkte in Vorschlägen`);
  }
  // Ein Winterbild MIT etwas Rasen (nicht „kaum Grün“) – nachgestellt an
  // Roxel, indem „kaum Grün“ abgeschaltet wird (gruenAnteilMin 0): Dann
  // gelten die Schutzregeln für „kaum Grün“ nicht, und der Winterschatten
  // wird ganz normal beurteilt. Vorher: 30 Rasen-Vorschläge mit 461 m², alle
  // auf Pflaster, Straße und Gehölz.
  const r = rechne(roxel, { einstellungen: { gruenAnteilMin: 0 } });
  const rasen = r.vorschlaege.filter((x) => x.typ === "rasen");
  const m2 = rasen.reduce((s, x) => s + U.ringFlaeche(x.ring || []), 0);
  const punkteImRasen = PK_ROX.filter((p) => p.klasse !== "unklar" && familienAm(p.utm, rasen).size);
  pruefe("Roxel als Winterbild mit etwas Rasen nachgestellt (ohne „kaum Grün“): höchstens 5 Rasen-Vorschläge mit zusammen höchstens 40 m², kein Punkt der Wahrheit darin (vorher 30 mit 461 m²)", rasen.length <= 5 && m2 <= 40 && punkteImRasen.length === 0, `${rasen.length} Rasen, ${Math.round(m2)} m², Punkte darin: ${punkteImRasen.map((p) => `${p.nr} ${p.klasse}`).join(", ") || "keine"}`);
  const PK = PK_ROX.map((p) => ({ ...p, fam: familienAm(p.utm, r.vorschlaege) }));
  const z = zaehle(PK);
  hinweisOffen(`Roxel ohne „kaum Grün“: ${r.vorschlaege.filter((x) => FAMILIE[x.typ] === "befestigt").length} befestigte Vorschläge, darin ${z.befAlle} Punkte der Wahrheit (ohne „unklar“), davon ${z.befRichtig} befestigt – der Rest Straße, Dach oder Gehölz (bei „kaum Grün“ gibt es sie gar nicht).`);
});

await teil("Abwandlungen Coesfeld", async () => {
  const wohnIds = [...gaerten.keys()].filter((id) => !strassenFlst.has(id));
  for (const [name, ab] of [["15 % dunkler", { hell: 0.85 }], ["15 % heller", { hell: 1.15 }], ["Infrarot 10 % schwächer", { nir: 0.9 }], ["Infrarot 10 % stärker", { nir: 1.1 }], ["10 Stufen Dunst", { dunst: 10 }]]) {
    const neu = new Map();
    for (const [id, G] of gaerten) neu.set(id, rechne(G.ort, { ab }));
    const PK = PK_COES.filter((p) => p.flst && neu.has(p.flst)).map((p) => ({ ...p, fam: familienAm(p.utm, neu.get(p.flst).vorschlaege) }));
    const z = zaehle(PK), zw = zaehle(PK.filter((p) => !strassenFlst.has(p.flst)));
    // „fest“ ist erlaubt, aber nur mit der Schwelle des Frühjahrs (0,15) –
    // nie mehr die Winterschwelle 0,07, mit der Pflaster Rasen wurde
    const winterFest = wohnIds.filter((id) => neu.get(id).erg.schwelle.fest && neu.get(id).erg.schwelle.wert < 0.1).map((id) => id.slice(11, 14));
    const festZahl = wohnIds.filter((id) => neu.get(id).erg.schwelle.fest).length;
    const okZahlen = anteil(z.rasenTreffer, z.rasenWahr) >= 0.55 && anteil(z.rasenRichtig, z.rasenAlle) >= 0.82 && z.k("gehoelz").rasen <= 3 && z.k("dach").rasen <= 1 && anteil(z.befTreffer, z.befWahr) >= 0.5 && anteil(zw.befRichtig, zw.befAlle) >= 0.62;
    pruefe(`Coesfeld-Block, ${name}: kein Wohngarten mit der festen Winterschwelle 0,07; Rasen mindestens 55 % mit mindestens 82 % Präzision, Gehölz höchstens 3, Dach höchstens 1; befestigt mindestens 50 % mit mindestens 62 % Präzision (Wohnflurstücke)`, winterFest.length === 0 && okZahlen, `${kurzZahlen(z)} (Wohn: Präzision befestigt ${zw.befRichtig}/${zw.befAlle}); Gehölz ${z.k("gehoelz").rasen}, Dach ${z.k("dach").rasen}; fest ${festZahl} Gärten${winterFest.length ? `, davon mit 0,07: ${winterFest.join(", ")}` : ""}`);
  }
  hinweisOffen("Coesfeld mit 15 % weniger Licht: Weniger befestigte Punkte im Schatten liegen in Vorschlägen (die Grenze für Schatten ist fest, hell unter 45 – und Schatten wird nie befestigt). Eine Grenze relativ zum Dunkelwert des Bilds machte das beschattete Pflaster am Original zu Schatten (im Block 20 → 8 von 26) – darum bleibt sie fest.");
});

// -------------------------------------------------------------------------
// 4b. Autos im Höhenmodell (C12)
// -------------------------------------------------------------------------
// Das Höhenmodell (Juni 2024) ist fast zwei Jahre älter als das Luftbild
// (April 2026): Was damals auf einer Einfahrt parkte, ist darin eine
// Erhebung von gut 1 m. Die Regel (flaechen.js STANDARD.auto) zählt eine
// Erhebung, die wie ein abgestelltes Auto aussieht, für das Befestigte als
// Boden. Gegen „vorher“ (einstellungen { auto: null } – genau der Stand vor
// C12) muss gelten: Die Einfahrt F04 (darauf ein Auto – laut Wahrheit Teil
// des Stellplatzes) wird besser; im Block liegt kein befestigter Punkt
// weniger in befestigten Vorschlägen, und neu darin ist kein Punkt, der
// nicht befestigt ist – außer Autos (sie gehören laut Wahrheit zum
// Stellplatz). Dasselbe im Rückfall auf grobe Höhenklassen, nachgestellt:
// jede Zelle des Höhenmodells auf die Mitte ihrer groben Klasse (unter 1 m,
// 1 bis 1,5 m, 1,5 bis 3 m …), wie hoehen.js sie im Rückfall liefert.
// Gegenprobe: Am Stand vor C12 scheitern die beiden Prüfungen zu F04 (dort
// gab es die Regel nicht, F04 blieb 0,75 bzw. 0,77).
await teil("Autos im Höhenmodell (C12)", async () => {
  const VORHER = { auto: null };
  const wahrF04 = (() => { const f = W_COES.flaechen.find((x) => x.id === "F04_einfahrt_garten"); return formAus([[f.ring.map((q) => q.utm)]]); })();
  const iouF04 = (r) => { const bef = r.vorschlaege.filter((x) => x.ring && FAMILIE[x.typ] === "befestigt").map((x) => [x.ring]); const meine = bef.filter((p) => anteilIn(formAus([p]), wahrF04) > 0.3); return { w: iou(formAus(meine), wahrF04), stuecke: meine.length }; };
  const grobGitter = (g) => {
    const werte = new Float32Array(g.werte.length);
    for (let k = 0; k < werte.length; k++) {
      const v = Math.round(g.werte[k] * 100) / 100;
      const s = Number.isFinite(v) ? HO.GROBE_STUFEN.find((st) => v >= st.unten && v < st.oben) || HO.GROBE_STUFEN[HO.GROBE_STUFEN.length - 1] : null;
      werte[k] = s ? s.mitte : NaN;
    }
    return { ...g, werte, genau: "grob" };
  };
  const BG = grobGitter(block.gitter);
  // Je Weg (fein, grob): F04 mit und ohne die Regel; im Block die Punkte
  for (const [name, mitGitter] of [["fein", (o) => o], ["grob nachgestellt", (o) => ({ ...o, gitter: o.name === "coesfeld-garten" ? grobGitter(o.gitter) : BG })]]) {
    const G1 = rechne(mitGitter(garten)), G0 = rechne(mitGitter(garten), { einstellungen: VORHER });
    const f1 = iouF04(G1), f0 = iouF04(G0);
    pruefeSicher(`Autos im Höhenmodell (${name}): Die Einfahrt F04 wird besser – Überdeckung mindestens 0,05 höher als ohne die Regel und nicht in mehr Stücke`, () => ({ ok: f1.w >= f0.w + 0.05 && f1.stuecke <= f0.stuecke, text: `IoU ${rund(f0.w)} → ${rund(f1.w)}, Stücke ${f0.stuecke} → ${f1.stuecke}, Autos: ${(G1.erg.autos || []).filter((a) => a.auto).map((a) => `${rund(a.kern, 1)} m² (Median ${rund(a.median, 2)} m)`).join(", ") || "keine"}` }));
    let befMit = 0, befOhne = 0, autos = 0, m2 = 0;
    const neu = [], weg = [];
    for (const [id, G] of gaerten) {
      const r1 = name === "fein" ? G.r : rechne(mitGitter(G.ort)), r0 = rechne(mitGitter(G.ort), { einstellungen: VORHER });
      autos += (r1.erg.autos || []).filter((a) => a.auto).length;
      m2 += r1.erg.masken && r1.erg.masken.autos ? r1.erg.masken.autos.reduce((s, v) => s + v, 0) * BP * BP : 0;
      for (const p of PK_COES.filter((q) => q.flst === id)) {
        const mit = familienAm(p.utm, r1.vorschlaege).has("befestigt"), ohne = familienAm(p.utm, r0.vorschlaege).has("befestigt");
        if (istBefestigt(p.klasse)) { if (mit) befMit++; if (ohne) befOhne++; if (ohne && !mit) weg.push(p.nr); }
        else if (mit && !ohne && p.klasse !== "unklar") neu.push(`${p.nr}${p.sicher ? "" : "?"} ${p.klasse}`);
      }
    }
    pruefe(`… im Block (${name}): kein befestigter Punkt weniger in befestigten Vorschlägen; neu darin nur Autos (laut Wahrheit Teil des Stellplatzes) – kein Dach, Gehölz, Sonstiges, Beet oder Rasen`, weg.length === 0 && befMit >= befOhne && neu.every((x) => / fahrzeug$/.test(x)),
      `befestigt ${befOhne} → ${befMit} von ${PK_COES.filter((p) => istBefestigt(p.klasse)).length}; neu: ${neu.join(", ") || "keine"}${weg.length ? `; verloren: ${weg.join(", ")}` : ""}; ${autos} Autos, ${Math.round(m2)} m² befestigt durch die Regel`);
  }
  hinweisOffen("Autos im Höhenmodell (C12): An echten Orten nur wenige Fälle – in Coesfeld gelten 9 Erhebungen als Auto, von Hand angesehen 7 davon Autos (4 stehen noch da, 3 sind weg) und 2 unklar (ein dunkler Durchgang zwischen zwei Häusern, ein runder dunkler Gegenstand auf einer Einfahrt); auf einem Punkt der Wahrheit liegt nur das Auto auf F04. Das echte Halteset ist der Probegarten. Bekannte Grenzen: Ein Auto, das an Höheres grenzt (eine Krone, ein Carport, der nicht im Kataster steht), bleibt ein Loch; im Rückfall auf grobe Höhenklassen bleibt ein Auto, das noch dasteht und nicht wie Pflaster aussieht, wie vorher.");
});

// -------------------------------------------------------------------------
// 5. Zauberstab
// -------------------------------------------------------------------------
await teil("Zauberstab", async () => {
  // Wege-Breite. Die sicheren Querlinien der Wahrheit, die der Zauberstab
  // auswerten kann: W1.0 und W1.1 (Plattenweg zum Pool, 0,91 und 0,96 m)
  // und der Fußweg an der Hecke in Roxel (1,05 bis 1,15 m). Die übrigen
  // sicheren (nach der Prüfung genannt): W1.2 (0,87 m) – dort läuft der
  // Zauberstab in den Rasen über –, und die vier Linien von W3 (Weg mit
  // Randsteinen, 1,21 bis 1,25 m): Dort fasst er nur das Pflaster innen
  // (0,68 m) oder läuft über. Die Prüfung sichert die Genauigkeit an Wegen
  // mit dem STANDARD (mit Randzugabe) – NICHT die Entscheidung zu Frage 2
  // im Bauplan: Auch ohne Randzugabe bestünde sie; Frage 2 ist offen.
  const W1 = W_COES.wege.find((w) => w.id === "W1"), W3 = W_COES.wege.find((w) => w.id === "W3");
  const amOrtCoes = (utm) => { const G = gaerten.get(flstVon([(utm[0][0] + utm[1][0]) / 2, (utm[0][1] + utm[1][1]) / 2])); return { ort: G.ort, R: G.r.R }; };
  const linien = [
    { name: "W1.0", wahr: W1.breite_m, utm: W1.querlinie.map((q) => q.utm), ort: "coes" },
    { name: "W1.1", wahr: W1.weitere_querlinien[0].breite_m, utm: W1.weitere_querlinien[0].utm, ort: "coes" },
    ...W_ROX.wege.filter((w) => w.sicher).map((w) => ({ name: w.id, wahr: w.breite_m, utm: w.linie_utm, ort: "rox" })),
  ];
  const messe = (l) => {
    const O = l.ort === "rox" ? { ort: roxel, R: RX.R } : amOrtCoes(l.utm);
    return { ...l, mit: wegBreite(O.R, O.ort, l.utm), ohne: wegBreite(O.R, O.ort, l.utm, { randzugabe: false }) };
  };
  const ergebnisse = linien.map(messe);
  const fehlerMit = ergebnisse.map((e) => Math.abs(e.mit.breite - e.wahr)), fehlerOhne = ergebnisse.map((e) => Math.abs(e.ohne.breite - e.wahr));
  pruefe("Wege-Breite mit dem Zauberstab (Typ Weg, STANDARD) an den 5 auswertbaren sicheren Querlinien: jede auf ± 0,25 m, im Mittel höchstens 0,15 m daneben", fehlerMit.every((f) => f <= 0.25) && mittel(fehlerMit) <= 0.15, ergebnisse.map((e) => `${e.name} ${e.wahr} → ${rund(e.mit.breite)} (ohne Randzugabe ${rund(e.ohne.breite)})`).join(", ") + ` · mittlerer Fehler ${rund(mittel(fehlerMit), 3)} m (ohne Randzugabe ${rund(mittel(fehlerOhne), 3)} m)`);
  const weitere = [
    { name: "W1.2", wahr: W1.weitere_querlinien[1].breite_m, utm: W1.weitere_querlinien[1].utm, ort: "coes" },
    { name: "W3.0", wahr: W3.breite_m, utm: W3.querlinie.map((q) => q.utm), ort: "coes" },
    ...W3.weitere_querlinien.map((q, i) => ({ name: `W3.${i + 1}`, wahr: q.breite_m, utm: q.utm, ort: "coes" })),
  ].map(messe);
  hinweisOffen(`Die übrigen sicheren Querlinien: ${weitere.map((e) => `${e.name} ${e.wahr} m → ${rund(e.mit.breite)} m (Form ${Math.round(e.mit.flaeche)} m²)`).join(", ")} – an W1.2 läuft der Zauberstab in den Rasen über; am Weg mit Randsteinen (W3) fasst er das Pflaster innen (0,68 m) oder läuft über.`);
  hinweisOffen(`Frage 2 (Randzugabe) ist mit diesen Daten nicht zu entscheiden: an den 5 Linien oben mit ${rund(mittel(fehlerMit), 3)} m, ohne ${rund(mittel(fehlerOhne), 3)} m daneben (im Schnitt ${rund(mittel(ergebnisse.map((e) => e.mit.breite - e.wahr)), 3)} gegen ${rund(mittel(ergebnisse.map((e) => e.ohne.breite - e.wahr)), 3)} m) – der Unterschied ist kleiner als ein Bildpunkt (0,15 m). Die Randzugabe bleibt vorerst; offen für den Probegarten (C12, Bauplan 7).`);

  // Unter einer kahlen Krone (Höhenmodell vom Sommer). Nach der Prüfung an
  // ALLEN Rasen-Punkten der Wahrheit im Garten, an denen die Höhe am Tipp
  // mindestens bodenWeitAb ist (dort greift die Regel), dazu die beiden
  // Tipps, an denen abgestimmt wurde – jeweils mit und ohne die Regel.
  const rasenWahr = formAus([...[W_COES.flaechen.find((f) => f.id === "F03_rasen_garten"), W_COES.flaechen.find((f) => f.id === "F10_rasen_garten_sued")].map((f) => [f.ring.map((q) => q.utm), ...(f.loecher || []).map((l) => l.map((q) => q.utm))])]);
  const kronenTipps = [
    ...PK_COES.filter((p) => p.imGarten && istRasen(p.klasse)).map((p) => ({ name: String(p.nr), utm: p.utm })),
    { name: "T1", utm: [373398, 5757268] }, { name: "T2", utm: [373386.5, 5757279] },
  ].filter((t) => { const [x, y] = RG.R.zuPixel(t.utm); return Z.hoeheAmTipp(RG.R, Math.floor(x), Math.floor(y)) >= Z.STANDARD.bodenWeitAb; });
  const stab = (utm, einstellungen) => {
    const z = Z.zauberstab(RG.R, utm, { typ: "rasen", grundstueck: garten.grundstueck, gebaeude: garten.gebaeude, einstellungen });
    if (!z.geht) return { flaeche: 0, iou: 0, praezision: 0, hinweis: null };
    const f = z.form(z.start);
    const m = masse(formDerRinge(f.ringe), rasenWahr);
    return { flaeche: f.flaeche, iou: m.vereint ? m.schnitt / m.vereint : 0, praezision: m.a ? m.schnitt / m.a : 0, hinweis: z.hinweis, hoehe: z.hoehe };
  };
  const kronen = kronenTipps.map((t) => ({ ...t, mit: stab(t.utm, {}), ohne: stab(t.utm, { bodenWeitAb: Infinity }) }));
  const mIoU = (k) => mittel(kronen.map((x) => x[k].iou)), mPraez = (k) => mittel(kronen.map((x) => x[k].praezision));
  const gross = (k) => kronen.filter((x) => x[k].flaeche > 600).length;
  const besser = kronen.filter((x) => x.mit.iou > x.ohne.iou + 0.02).length, schlechter = kronen.filter((x) => x.mit.iou < x.ohne.iou - 0.02).length;
  // erreicht: 21 Tipps, Überdeckung im Mittel 0,47 → 0,51, Anteil der Form
  // im wahren Rasen 0,73 → 0,80, über 600 m² 7 → 3, besser 10, schlechter 5
  pruefe(`Zauberstab auf Rasen unter kahlen Kronen (Garten, ${kronen.length} Tipps mit Höhe ab ${Z.STANDARD.bodenWeitAb} m am Tipp, mit gegen ohne die Boden-Regel): Überdeckung mit dem wahren Rasen im Mittel mindestens 0,02 besser, die Form liegt im Mittel mindestens 0,03 mehr im wahren Rasen, weniger Formen über 600 m², mehr Tipps besser als schlechter`, kronen.length >= 15 && mIoU("mit") >= mIoU("ohne") + 0.02 && mPraez("mit") >= mPraez("ohne") + 0.03 && gross("mit") < gross("ohne") && besser > schlechter, `Überdeckung ${rund(mIoU("ohne"), 3)} → ${rund(mIoU("mit"), 3)}, im wahren Rasen ${rund(mPraez("ohne"), 3)} → ${rund(mPraez("mit"), 3)}, über 600 m² ${gross("ohne")} → ${gross("mit")}, besser ${besser}, schlechter ${schlechter} (schlechter: ${kronen.filter((x) => x.mit.iou < x.ohne.iou - 0.02).map((x) => `${x.name} ${Math.round(x.ohne.flaeche)} → ${Math.round(x.mit.flaeche)} m²`).join(", ")})`);
  // Die beiden Tipps, an denen abgestimmt wurde (vorher füllte der
  // Zauberstab dort fast das ganze Grundstück: 709 und 611 m², der wahre
  // Rasen hat 385 m²) – als Sicherung: die Form mindestens 10 % kleiner als
  // ohne die Regel, die Überdeckung mindestens 0,45.
  const t12 = kronen.filter((x) => x.name === "T1" || x.name === "T2");
  pruefe("… an den beiden Abstimm-Tipps (im Höhenmodell 6 m): Hinweis „hoch“, die Form mindestens 10 % kleiner als ohne die Regel, Überdeckung mindestens 0,45", t12.length === 2 && t12.every((x) => x.mit.hinweis === "hoch" && x.mit.flaeche > 100 && x.mit.flaeche <= 0.9 * x.ohne.flaeche && x.mit.iou >= 0.45), t12.map((x) => `${x.name}: ${Math.round(x.ohne.flaeche)} → ${Math.round(x.mit.flaeche)} m², IoU ${rund(x.mit.iou)}, Höhe ${rund(x.mit.hoehe, 1)} m`).join(" · "));
  // Die Regel gilt nur für Rasen und Beet (nach der Prüfung): Im Hof A in
  // Roxel (Stellplatz im tiefen Schatten, wahr 106 m², am Tipp 2,8 m im
  // Höhenmodell) gab der tiefe Boden für Typ Stellplatz den ganzen damit
  // verbundenen hohen Bereich frei – 520 statt 325 m².
  const hofA = Z.zauberstab(RX.R, [399187.5, 5757016.5], { typ: "stellplatz", grundstueck: roxel.grundstueck, gebaeude: roxel.gebaeude });
  const hofAf = hofA.geht ? hofA.form(hofA.start).flaeche : 0;
  pruefe("Zauberstab im Hof A (Roxel, Typ Stellplatz, unter etwas Hohem am Tipp): die Boden-Regel für Kronen gilt dort nicht – die Form bleibt unter 400 m² (mit ihr 520 m²)", hofA.geht && hofAf <= 400, `${Math.round(hofAf)} m²`);
  hinweisOffen(`Zauberstab im Hof A: die Form hat ${Math.round(hofAf)} m², wahr sind 106 m² (Überdeckung um 0,2) – im tiefen Winterschatten findet er keinen klaren Rand.`);
  // Flächen, die der Zauberstab gut trifft
  const wahrR = (f) => formAus([[f.ring_utm]]);
  pruefeSicher("Zauberstab im Parkhof (Roxel, 151 m² Asphalt im tiefen Schatten, Typ Stellplatz): Überdeckung mindestens 0,8", () => {
    const parkhof = W_ROX.flaechen.find((f) => f.id === "parkhof-c");
    const zp = Z.zauberstab(RX.R, U.innenpunkt(parkhof.ring_utm), { typ: "stellplatz", grundstueck: roxel.grundstueck, gebaeude: roxel.gebaeude });
    const w = zp.geht ? iou(formDerRinge(zp.form(zp.start).ringe), wahrR(parkhof)) : 0;
    return { ok: w >= 0.8, text: `IoU ${rund(w)}` };
  });
  pruefeSicher("Zauberstab im Pool (Coesfeld, 8 m², Typ Pool): Überdeckung mindestens 0,7", () => {
    const F01 = W_COES.flaechen.find((f) => f.id === "F01_pool");
    const poolRing = F01.ring.map((q) => q.utm);
    const G = gaerten.get(flstVon(U.innenpunkt(poolRing)));
    const zq = Z.zauberstab(G.r.R, U.innenpunkt(poolRing), { typ: "pool", grundstueck: G.ort.grundstueck, gebaeude: G.ort.gebaeude });
    const w = zq.geht ? iou(formDerRinge(zq.form(zq.start).ringe), formAus([[poolRing]])) : 0;
    return { ok: w >= 0.7, text: `IoU ${rund(w)}` };
  });
  hinweisOffen("Zauberstab: An manchen Wegen und Rasenstreifen läuft er über (etwa W1.2 und der Weg mit Randsteinen F09 und der helle Weg W5 in Coesfeld, der Gartenweg im Winterschatten in Roxel). Gemessen: Im Schatten behält Rasen in Coesfeld gut 60 % seines Infrarots (angenommen waren 25 %), Pflaster ein Drittel – das Schatten-Modell des Zauberstabs (schatten.farbe) passt dazu nicht; nachstellen in C12.");
});

// -------------------------------------------------------------------------
// 6. Rechenzeit (Node; Sollwerte aus dem Bauplan 3.5, die Grenzen hier 2- bis
// 3-mal so hoch; vorher lagen sie 5- bis 30-mal über dem Gemessenen).
// Gezählt wird die Rechenzeit des Prozessors, der schnellste von fünf Läufen
// (rechenzeit.mjs) – was auf dem Rechner sonst noch läuft, stört nicht.
// -------------------------------------------------------------------------
await teil("Rechenzeit", async () => {
  const mal = (f, n = 5) => bestzeit(f, n).ms;
  const tRaster = mal(() => L.raster(garten));
  const tGarten = mal(() => F.erkenneFlaechen(RG.R, { jahreszeit: garten.jahreszeit, flug: garten.flug, grundstueck: garten.grundstueck, gebaeude: garten.gebaeude }));
  const tRoxel = mal(() => F.erkenneFlaechen(RX.R, { jahreszeit: roxel.jahreszeit, flug: roxel.flug, grundstueck: roxel.grundstueck, gebaeude: roxel.gebaeude }));
  const tipps = [[373395, 5757280], [373404, 5757273], [373418, 5757263.5]];
  const tZ = mal(() => { for (const t of tipps) Z.zauberstab(RG.R, t, { typ: "rasen", grundstueck: garten.grundstueck, gebaeude: garten.gebaeude }); }) / tipps.length;
  const tForm = median(tipps.map((t) => { const z = Array.from({ length: 3 }, () => Z.zauberstab(RG.R, t, { typ: "rasen", grundstueck: garten.grundstueck, gebaeude: garten.gebaeude })); return mal(() => { const v = z.pop(); v.form(v.start); }, 3); }));
  pruefe("Rechenzeit (das Schnellste aus 5): analyseRaster Garten (199.000 Bildpunkte) höchstens 150 ms (Sollwert 60), erkenneFlaechen Garten höchstens 400 ms (Sollwert 150), Roxel (384.000 Bildpunkte) höchstens 800 ms (Sollwert 400), Zauberstab je Tipp höchstens 100 ms (Sollwert 40)", tRaster <= 150 && tGarten <= 400 && tRoxel <= 800 && tZ <= 100, `Raster ${Math.round(tRaster)} ms, Garten ${Math.round(tGarten)} ms, Roxel ${Math.round(tRoxel)} ms, Zauberstab ${Math.round(tZ)} ms je Tipp, Form ${Math.round(tForm)} ms`);
  if (tGarten > 150 || tRoxel > 400) hinweisOffen(`Rechenzeit in Node über dem Sollwert (erkenneFlaechen 150 ms bei 190.000, 400 ms bei 400.000 Bildpunkten): Garten ${Math.round(tGarten)} ms, Roxel ${Math.round(tRoxel)} ms.`);
  // Fest, aus der Messung am iPhone (Hol-Seite, 24.12.2026, im Web Worker,
  // Stand vor C11) – Node misst das nicht mit.
  hinweisOffen("Rechenzeit am iPhone (Hol-Seite, Stand vor C11): erkenneFlaechen im Garten (199.000 Bildpunkte) 181 ms (149 bis 217) – über dem Sollwert 150 ms; etwa 1,3-mal so lang wie in Node. Roxel 343 ms (Sollwert 400). form(i) des Zauberstabs 17 bis 106 ms (Sollwert 15 ms). C8 rechnet Teil B im Web Worker.");
  if (tForm > 15) hinweisOffen(`form(i) des Zauberstabs braucht in Node ${Math.round(tForm)} ms (Sollwert 15 ms) – echte Rasenflächen haben viele Löcher und Kanten.`);
});

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
