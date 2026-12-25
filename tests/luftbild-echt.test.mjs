// =========================================================================
// Test an echten Luftbildern: Schritt 4 („Rasen und Wege“, Zauberstab)
// gegen die von Hand gezeichnete Wahrheit – ohne Browser, ohne Netz (C11)
// -------------------------------------------------------------------------
// Die Daten sind Antworten der Landesdienste für zwei öffentliche Orte
// (tests/daten/luftbild/, Herkunft und Prüfsummen in QUELLE.md), gelesen mit
// dem Lader tests/luftbild-echt.mjs über dieselben Wege wie in der App:
//   - Coesfeld: ein Wohnblock, Flug am 07.04.2026 (Frühjahr, die Bäume
//     kahl). „coesfeld-garten“ ist ein Garten (Flurstück 50) mit dem Rahmen
//     der App; im ganzen Block wird jedes Flurstück gerechnet, auf dem ein
//     Punkt der Wahrheit liegt (19 Flurstücke) – so, als hätte es jemand als
//     Garten gewählt.
//   - Roxel: ein gedachtes Grundstück 63 m × 63 m im Ortskern von
//     Münster-Roxel, Flug am 27.02.2026 (Winter, kein Rasen zu sehen).
// Die Wahrheit (coesfeld-wahrheit.json, roxel-wahrheit.json) ist eine
// zufällige Stichprobe von Punkten mit Klasse (Rasen, Rasen im Schatten,
// befestigt, Dach, Gehölz …), dazu Flächen und Querlinien über Wege.
//
// Geprüft wird (die Zahlen mit etwas Abstand unter dem, was die Bausteine
// am 25.12.2026 erreichten – damit keine kleine Änderung sie kippt):
//   - je Ort und Klasse: wie viele Rasen-Punkte in Rasen-Vorschlägen liegen
//     und wie viele Punkte in Rasen-Vorschlägen wirklich Rasen sind; ebenso
//     für befestigt
//   - keine Rasen-Vorschläge auf Dach oder Gehölz über einer kleinen Grenze
//   - das Winterbild (Roxel): „kaum Grün“, keine Wege und Plätze, KEIN
//     Rasen im tiefen Winterschatten (vorher 41 falsche Vorschläge), der
//     passende Hinweis in der Leiste
//   - das Frühjahrsbild (Coesfeld): jeder Rasen einzeln (Runde 2) mit
//     ehrlicher Begründung; die Grün-Schwelle nach Otsu in jedem Garten
//   - eingezeichnete Flächen gegen Vorschläge und Zauberstab (Überdeckung)
//   - die Breite von Wegen mit dem Zauberstab (mit Randzugabe, Frage 2)
//   - der Zauberstab unter kahlen Kronen (im Höhenmodell vom Sommer)
//   - die Rechenzeit in Node, mit Abstand
// Bekannte Grenzen stehen als „HINWEIS (offen)“ in der Ausgabe.
// Aufruf: npm test (oder node tests/luftbild-echt.test.mjs)
// =========================================================================
import fs from "node:fs";
import polygonClipping from "polygon-clipping";

const L = await import(new URL("./luftbild-echt.mjs", import.meta.url).href);
const F = await import(new URL("../src/flaechen.js", import.meta.url).href);
const FV = await import(new URL("../src/flaechenvorschlaege.js", import.meta.url).href);
const Z = await import(new URL("../src/zauberstab.js", import.meta.url).href);
const U = await import(new URL("../src/umriss.js", import.meta.url).href);
const A = await import(new URL("../src/analysebild.js", import.meta.url).href);

let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };
// Was ein späterer Schritt angehen muss: kein Fehler, aber sichtbar.
const hinweisOffen = (text) => console.log("HINWEIS (offen) " + text);
async function teil(name, ablauf) {
  try {
    await ablauf();
  } catch (fehler) {
    pruefe(`${name}: läuft ohne Absturz durch`, false, String((fehler && fehler.stack) || fehler).split("\n").slice(0, 3).join(" "));
  }
}
const rund = (z, n = 2) => Number(z.toFixed(n));
const anteil = (a, b) => (b ? a / b : 0);
const bruch = (a, b) => `${a}/${b} (${Math.round(100 * anteil(a, b))} %)`;
const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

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
const vereint = (form) => (form.length ? polygonClipping.union(...form.map((p) => [p])) : []);
const schnitt = (a, b) => (a.length && b.length ? polygonClipping.intersection(a, b) : []);
// Überdeckung (IoU) zweier Formen
function iou(a, b) {
  const A_ = vereint(a), B_ = vereint(b);
  if (!A_.length || !B_.length) return 0;
  const u = flaecheVon(polygonClipping.union(A_, B_));
  return u > 0 ? flaecheVon(schnitt(A_, B_)) / u : 0;
}
// Welcher Anteil von a liegt in b?
function anteilIn(a, b) {
  const A_ = vereint(a), B_ = vereint(b);
  const fa = flaecheVon(A_);
  return fa > 0 && B_.length ? flaecheVon(schnitt(A_, B_)) / fa : 0;
}

// Ein Garten wie in der App: Raster → Flächen → Vorschläge (mit den eigenen
// Gebäuden des Katasters im Plan, wie nach „Automatisch erfassen“). Zu
// jedem Vorschlag der Umriss in UTM (der Fund, aus dem er wurde).
function rechne(ort) {
  const t0 = performance.now();
  const R = L.raster(ort);
  const t1 = performance.now();
  const erg = F.erkenneFlaechen(R, { jahreszeit: ort.jahreszeit, flug: ort.flug, grundstueck: ort.grundstueck, gebaeude: ort.gebaeude });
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
  return { R, erg, offen, vorschlaege, zeitRaster: t1 - t0, zeitFlaechen: t2 - t1 };
}
const FAMILIE = { rasen: "rasen", terrasse: "befestigt", weg: "befestigt", stellplatz: "befestigt", pool: "pool" };
// In welchen Familien von Vorschlägen liegt der Punkt?
function familienAm(utm, vorschlaege) {
  const fam = new Set();
  for (const x of vorschlaege) if (x.ring && imRing(utm, x.ring)) fam.add(FAMILIE[x.typ]);
  return fam;
}
// Zählung je Klasse: n, in Rasen, in befestigt
function zaehle(punkte) {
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
  return {
    je, k,
    rasenTreffer: k("rasen").rasen + k("rasen-schatten").rasen, rasenWahr: k("rasen").n + k("rasen-schatten").n,
    rasenRichtig: inRasen.filter((p) => p.klasse === "rasen" || p.klasse === "rasen-schatten").length, rasenAlle: inRasen.length,
    befTreffer: k("befestigt").befestigt + k("befestigt-schatten").befestigt, befWahr: k("befestigt").n + k("befestigt-schatten").n,
    befRichtig: inBef.filter((p) => p.klasse === "befestigt" || p.klasse === "befestigt-schatten").length, befAlle: inBef.length,
  };
}

// Zauberstab: Breite einer Form entlang einer Querlinie durch „mitte“ (der
// Abschnitt der Geraden in der Form, der die Mitte enthält)
function breiteEntlang(ringe, mitte, richtung) {
  const ts = [];
  for (const r of ringe) {
    for (let i = 0; i + 1 < r.length; i++) {
      const [ax, ay] = r[i], [bx, by] = r[i + 1];
      const ex = bx - ax, ey = by - ay, den = richtung[0] * ey - richtung[1] * ex;
      if (Math.abs(den) < 1e-12) continue;
      const wx = ax - mitte[0], wy = ay - mitte[1];
      const t = (wx * ey - wy * ex) / den, s = (wx * richtung[1] - wy * richtung[0]) / den;
      if (s >= 0 && s < 1) ts.push(t);
    }
  }
  ts.sort((a, b) => a - b);
  let best = null;
  for (let i = 0; i + 1 < ts.length; i += 2) {
    const a = ts[i], b = ts[i + 1], d = a <= 0 && b >= 0 ? 0 : Math.min(Math.abs(a), Math.abs(b));
    if (!best || d < best.d) best = { d, laenge: b - a };
  }
  return best ? best.laenge : 0;
}
// Zauberstab an einer Querlinie (Typ Weg): die Breite der ersten Form
function wegBreite(R, ort, [a, b], einstellungen = {}) {
  const mitte = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const z = Z.zauberstab(R, mitte, { typ: "weg", grundstueck: ort.grundstueck, gebaeude: ort.gebaeude, einstellungen });
  if (!z.geht) return NaN;
  return breiteEntlang(z.form(z.start).ringe, mitte, [(b[0] - a[0]) / len, (b[1] - a[1]) / len]);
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
// Coesfeld: jedes Flurstück mit Punkten der Wahrheit als eigener Garten
const flstVon = (utm) => { const f = block.flurstuecke.find((x) => imRing(utm, x.ring25832)); return f ? f.id : null; };
const PK_COES = W_COES.punkte.map((p) => ({ nr: p.nr, klasse: p.klasse, sicher: p.sicher, utm: p.utm, imGarten: p.im_grundstueck_garten, flst: flstVon(p.utm) }));
const gaerten = new Map();
for (const id of new Set(PK_COES.map((p) => p.flst).filter(Boolean))) {
  const g = await L.gartenImBlock(block, id);
  gaerten.set(id, { ort: g, r: rechne(g), nutzung: g.parcels[0].nutzung || "" });
}
for (const p of PK_COES) p.fam = p.flst && gaerten.has(p.flst) ? familienAm(p.utm, gaerten.get(p.flst).r.vorschlaege) : new Set();
const PK_ROX = W_ROX.punkte.filter((p) => p.bereich === "grundstueck").map((p) => ({ nr: p.nr, klasse: p.klasse, sicher: p.sicher, utm: [p.ost, p.nord] }));
for (const p of PK_ROX) p.fam = familienAm(p.utm, RX.vorschlaege);
const strassenFlst = new Set(block.flurstuecke.filter((f) => /Straßenverkehr/.test(f.nutzung || "")).map((f) => f.id));

// -------------------------------------------------------------------------
// 1. Coesfeld-Garten (Flurstück 50, April)
// -------------------------------------------------------------------------
await teil("Coesfeld-Garten", async () => {
  const s = RG.erg.schwelle;
  pruefe("Coesfeld-Garten (April): Otsu gilt (Trennschärfe über trennschaerfeMin), Schwelle 0,17 bis 0,25, keine Hinweise", !s.fest && s.wert >= 0.17 && s.wert <= 0.25 && RG.erg.hinweise.length === 0, `Schwelle ${rund(s.wert, 3)}, Trennschärfe ${rund(s.trennschaerfe, 3)}, Hinweise ${JSON.stringify(RG.erg.hinweise)}`);
  const z = zaehle(PK_COES.filter((p) => p.imGarten));
  // erreicht am 25.12.2026: 36/61 (59 %), Präzision 36/37
  pruefe("… Rasen: mindestens 50 % der Rasen-Punkte im Garten (Sonne und Schatten) liegen in Rasen-Vorschlägen", anteil(z.rasenTreffer, z.rasenWahr) >= 0.5, `${bruch(z.rasenTreffer, z.rasenWahr)} – Sonne ${bruch(z.k("rasen").rasen, z.k("rasen").n)}, Schatten ${bruch(z.k("rasen-schatten").rasen, z.k("rasen-schatten").n)}`);
  pruefe("… mindestens 90 % der Punkte in Rasen-Vorschlägen sind Rasen (ohne „unklar“)", anteil(z.rasenRichtig, z.rasenAlle) >= 0.9, bruch(z.rasenRichtig, z.rasenAlle));
  pruefe("… befestigt (Einfahrt, Hof – meist im Schatten): mindestens 60 % in befestigten Vorschlägen, davon mindestens 60 % wirklich befestigt", anteil(z.befTreffer, z.befWahr) >= 0.6 && anteil(z.befRichtig, z.befAlle) >= 0.6, `Treffer ${bruch(z.befTreffer, z.befWahr)}, Präzision ${bruch(z.befRichtig, z.befAlle)}`);
  pruefe("… kein Rasen-Vorschlag auf einem Punkt mit Dach oder Gehölz", z.k("dach").rasen === 0 && z.k("gehoelz").rasen === 0, `Dach ${z.k("dach").rasen}/${z.k("dach").n}, Gehölz ${z.k("gehoelz").rasen}/${z.k("gehoelz").n}`);
  // Frühjahrsbild: jeder Rasen einzeln, mit ehrlicher Begründung
  const rasen = RG.offen.filter((v) => v.objekt.typ === "rasen");
  pruefe("… Frühjahrsbild: jeder Rasen-Vorschlag einzeln (Runde 2, „winterbild“, Sicherheit höchstens 0,55) – keiner über „Alle übernehmen“", rasen.length > 0 && rasen.every((v) => FV.runde(v) === 2 && v.merkmale.includes("winterbild") && v.sicherheit <= 0.55), `${rasen.length} Rasen, Runde 1: ${RG.offen.filter((v) => FV.runde(v) === 1).length}`);
  pruefe("… die Begründung sagt, was im April schiefgehen kann: „Nicht aus dem Sommer – unter Bäumen kann Rasen fehlen, Rand bitte prüfen.“", rasen.every((v) => FV.begruendung(v) === "Nicht aus dem Sommer – unter Bäumen kann Rasen fehlen, Rand bitte prüfen."), FV.begruendung(rasen[0]));
  // Eingezeichnete Flächen
  const wahr = (id) => { const f = W_COES.flaechen.find((x) => x.id === id); return [[f.ring.map((q) => q.utm), ...(f.loecher || []).map((l) => l.map((q) => q.utm))]]; };
  const vonTyp = (fam) => RG.vorschlaege.filter((x) => x.ring && FAMILIE[x.typ] === fam).map((x) => [x.ring]);
  const iouRasen = iou(formAus(vonTyp("rasen")), formAus([...wahr("F03_rasen_garten"), ...wahr("F10_rasen_garten_sued")]));
  pruefe("… Überdeckung aller Rasen-Vorschläge mit dem eingezeichneten Rasen (F03 + F10, 385 m²) mindestens 0,55", iouRasen >= 0.55, `IoU ${rund(iouRasen)}`);
  const iouEinfahrt = iou(formAus(vonTyp("befestigt").filter((r) => anteilIn(formAus([r]), formAus(wahr("F04_einfahrt_garten"))) > 0.3)), formAus(wahr("F04_einfahrt_garten")));
  pruefe("… die Einfahrt (F04, 49 m², sehr dunkel): Überdeckung der befestigten Vorschläge mindestens 0,65", iouEinfahrt >= 0.65, `IoU ${rund(iouEinfahrt)}`);
  const beet = anteilIn(formAus(wahr("F07_beet_garten")), formAus(RG.vorschlaege.filter((x) => x.ring).map((x) => [x.ring])));
  pruefe("… das Beet (F07, nicht vorschlagen) liegt höchstens zu 10 % unter Vorschlägen", beet <= 0.1, `${Math.round(100 * beet)} %`);
  // Bekannte Grenze: Rasen unter kahlen Kronen (Höhenmodell vom Sommer)
  const unterKrone = PK_COES.filter((p) => p.imGarten && p.klasse === "rasen" && !p.fam.has("rasen")).map((p) => p.nr);
  hinweisOffen(`Rasen unter kahlen Bäumen (Frühjahrsbild, Höhenmodell vom Sommer): ${unterKrone.length} von ${z.k("rasen").n} Rasen-Punkten in der Sonne fehlen im Garten (Nr. ${unterKrone.join(", ")}) – fast alle unter Kronen, die im Höhenmodell 3 bis 7 m hoch sind. Eine Kronen-Regel, die das auffängt, legte gemessen auch Rasen auf Sträucher, ein Beet und einen Teich (Bauplan, C11 – Ergebnis).`);
});

// -------------------------------------------------------------------------
// 2. Coesfeld-Block (19 Flurstücke, 320 Punkte)
// -------------------------------------------------------------------------
await teil("Coesfeld-Block", async () => {
  const z = zaehle(PK_COES.filter((p) => p.flst && gaerten.has(p.flst)));
  const zw = zaehle(PK_COES.filter((p) => p.flst && gaerten.has(p.flst) && !strassenFlst.has(p.flst)));
  pruefe("Coesfeld-Block: alle 320 Punkte liegen auf einem gerechneten Flurstück (19)", PK_COES.every((p) => p.flst && gaerten.has(p.flst)) && gaerten.size === 19, `${gaerten.size} Flurstücke`);
  // erreicht: Rasen 86/135 (64 %), Präzision 86/97 (89 %); befestigt 36/56
  // (64 %), Präzision auf Wohnflurstücken 35/50 (70 %)
  pruefe("… Rasen: mindestens 55 % der Rasen-Punkte in Rasen-Vorschlägen (Sonne mindestens 50 %, Schatten mindestens 65 %)", anteil(z.rasenTreffer, z.rasenWahr) >= 0.55 && anteil(z.k("rasen").rasen, z.k("rasen").n) >= 0.5 && anteil(z.k("rasen-schatten").rasen, z.k("rasen-schatten").n) >= 0.65, `${bruch(z.rasenTreffer, z.rasenWahr)} – Sonne ${bruch(z.k("rasen").rasen, z.k("rasen").n)}, Schatten ${bruch(z.k("rasen-schatten").rasen, z.k("rasen-schatten").n)}`);
  pruefe("… mindestens 82 % der Punkte in Rasen-Vorschlägen sind Rasen", anteil(z.rasenRichtig, z.rasenAlle) >= 0.82, bruch(z.rasenRichtig, z.rasenAlle));
  pruefe("… befestigt: mindestens 55 % der befestigten Punkte in befestigten Vorschlägen; auf Wohnflurstücken mindestens 62 % der Punkte in befestigten Vorschlägen wirklich befestigt", anteil(z.befTreffer, z.befWahr) >= 0.55 && anteil(zw.befRichtig, zw.befAlle) >= 0.62, `Treffer ${bruch(z.befTreffer, z.befWahr)} (Sonne ${bruch(z.k("befestigt").befestigt, z.k("befestigt").n)}, Schatten ${bruch(z.k("befestigt-schatten").befestigt, z.k("befestigt-schatten").n)}), Präzision ${bruch(zw.befRichtig, zw.befAlle)}`);
  pruefe("… Rasen auf Dach höchstens 1 von 36 Punkten, auf Gehölz höchstens 3 von 34 (unter 10 %)", z.k("dach").rasen <= 1 && z.k("gehoelz").rasen <= 3, `Dach ${z.k("dach").rasen}/${z.k("dach").n}, Gehölz ${z.k("gehoelz").rasen}/${z.k("gehoelz").n}`);
  pruefe("… auf einem Straßenflurstück wird die Straße befestigt, nie Rasen", z.k("strasse").rasen === 0 && z.k("strasse").befestigt >= 10, `Straße: Rasen ${z.k("strasse").rasen}, befestigt ${z.k("strasse").befestigt} von ${z.k("strasse").n}`);
  // Die Grün-Schwelle: In jedem Garten mit Rasen und Pflaster gilt Otsu
  // (C11: trennschaerfeMin 0,72 statt 0,75 – vorher galt in 3 Gärten die
  // feste Winterschwelle 0,07, und Pflaster wurde Rasen).
  const fest = [...gaerten].filter(([, g]) => g.r.erg.schwelle.fest).map(([id, g]) => `${id.slice(11, 14)} (Trennschärfe ${rund(g.r.erg.schwelle.trennschaerfe, 3)})`);
  pruefe("… die Grün-Schwelle kommt in jedem Wohngarten aus Otsu (0,15 bis 0,25) – keine feste Winterschwelle 0,07 mehr", fest.length === 0 && [...gaerten].every(([, g]) => g.r.erg.schwelle.wert >= 0.15 && g.r.erg.schwelle.wert <= 0.25), fest.length ? `fest: ${fest.join(", ")}` : `Schwellen ${[...new Set([...gaerten].map(([, g]) => rund(g.r.erg.schwelle.wert, 3)))].sort().join(", ")}`);
  pruefe("… jeder Rasen-Vorschlag im Block einzeln (Runde 2) – April ist kein Sommerbild", [...gaerten].every(([, g]) => g.r.offen.every((v) => FV.runde(v) === 2)));
  // Flächen
  const wahr = (id) => { const f = W_COES.flaechen.find((x) => x.id === id); return [[f.ring.map((q) => q.utm), ...(f.loecher || []).map((l) => l.map((q) => q.utm))]]; };
  const amOrt = (id) => gaerten.get(flstVon(U.innenpunkt(W_COES.flaechen.find((x) => x.id === id).ring.map((q) => q.utm))));
  const iouFam = (id, fam) => { const G = amOrt(id); const w = formAus(wahr(id)); const meine = G.r.vorschlaege.filter((x) => x.ring && FAMILIE[x.typ] === fam && anteilIn(formAus([[x.ring]]), w) > 0.05).map((x) => [x.ring]); return iou(formAus(meine), w); };
  const f05 = iouFam("F05_rasen_sued", "rasen");
  pruefe("… der Rasen im Südwesten (F05, 119 m², zum Teil im Schatten): Überdeckung mindestens 0,65", f05 >= 0.65, `IoU ${rund(f05)}`);
  const f02 = iouFam("F02_weg_pool", "befestigt");
  pruefe("… der Plattenweg zum Pool (F02, 0,9 m breit): Überdeckung der befestigten Vorschläge mindestens 0,4", f02 >= 0.4, `IoU ${rund(f02)}`);
  const teich = anteilIn(formAus(wahr("F08_teich")), formAus(amOrt("F08_teich").r.vorschlaege.filter((x) => x.ring).map((x) => [x.ring])));
  hinweisOffen(`Teich (F08, 20 m², nicht vorschlagen): ${Math.round(100 * teich)} % liegen unter Vorschlägen (Bauplan: höchstens 20 %) – sein dunkles Wasser sieht aus wie Pflaster, der Steinrand wie Rasen.`);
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
  pruefe("… kein Rasen-Fund im tiefen Winterschatten oder am Rand der immergrünen Hecke: kein Rasen-Vorschlag (vorher 41 mit 630 m²)", RX.erg.rasen.length === 0 && RX.offen.filter((v) => v.objekt.typ === "rasen").length === 0, `${RX.erg.rasen.length} Rasen, ${Math.round(RX.erg.rasen.reduce((s, f) => s + f.flaeche, 0))} m²`);
  pruefe("… keine Terrassen, Wege und Stellplätze (kaum Grün – Entscheidung aus der Bauplan-Prüfung)", RX.offen.every((v) => !["terrasse", "weg", "stellplatz"].includes(v.objekt.typ)));
  const z = zaehle(PK_ROX);
  pruefe("… kein Punkt der Wahrheit im Grundstück (187) liegt in einem Vorschlag", PK_ROX.every((p) => p.fam.size === 0), `${PK_ROX.filter((p) => p.fam.size).length} Punkte in Vorschlägen`);
  pruefe("… die Leiste sagt, was zu tun ist: „Im Winterbild ist kaum Grün zu sehen – Rasen und Wege bitte selbst einzeichnen.“", FV.hinweisNachSuche({ hinweise: RX.erg.hinweise, flug: roxel.flug, zahl: RX.offen.length, decken: roxel.bild.decken }) === "Im Winterbild ist kaum Grün zu sehen – Rasen und Wege bitte selbst einzeichnen.");
  hinweisOffen(`Im Winterbild bleiben ${z.k("befestigt").n} befestigte Punkte in der Sonne und ${z.k("befestigt-schatten").n} im Schatten ohne Vorschlag (bei kaum Grün keine Wege und Plätze – so entschieden; der Zauberstab umfährt sie).`);
});

// -------------------------------------------------------------------------
// 4. Zauberstab
// -------------------------------------------------------------------------
await teil("Zauberstab", async () => {
  // Wege-Breite (Frage 2 im Bauplan: mit Randzugabe). Die sicheren
  // Querlinien: W1 (Plattenweg zum Pool, 0,87 bis 0,96 m) und der Fußweg an
  // der Hecke in Roxel (1,05 bis 1,15 m). Erreicht am 25.12.2026: höchstens
  // 0,17 m daneben, im Mittel 0,12 m.
  const W1 = W_COES.wege.find((w) => w.id === "W1");
  const linien = [
    { name: "W1", wahr: W1.breite_m, utm: W1.querlinie.map((q) => q.utm), ort: "coes" },
    { name: "W1b", wahr: W1.weitere_querlinien[0].breite_m, utm: W1.weitere_querlinien[0].utm, ort: "coes" },
    ...W_ROX.wege.filter((w) => w.sicher).map((w) => ({ name: w.id, wahr: w.breite_m, utm: w.linie_utm, ort: "rox" })),
  ];
  const ergebnisse = linien.map((l) => {
    const G = l.ort === "rox" ? { ort: roxel, r: RX } : gaerten.get(flstVon([(l.utm[0][0] + l.utm[1][0]) / 2, (l.utm[0][1] + l.utm[1][1]) / 2]));
    return { ...l, mit: wegBreite(G.r.R, G.ort, l.utm), ohne: wegBreite(G.r.R, G.ort, l.utm, { randzugabe: false }) };
  });
  const fehlerMit = ergebnisse.map((e) => Math.abs(e.mit - e.wahr)), fehlerOhne = ergebnisse.map((e) => Math.abs(e.ohne - e.wahr));
  const mittel = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  pruefe("Wege-Breite mit dem Zauberstab (Typ Weg, mit Randzugabe) an den 5 sicheren Querlinien: jede auf ± 0,25 m, im Mittel höchstens 0,15 m daneben", fehlerMit.every((f) => f <= 0.25) && mittel(fehlerMit) <= 0.15, ergebnisse.map((e) => `${e.name} ${e.wahr} → ${rund(e.mit)}`).join(", ") + ` · mittlerer Fehler ${rund(mittel(fehlerMit), 3)} m (ohne Randzugabe ${rund(mittel(fehlerOhne), 3)} m)`);
  // Unter einer kahlen Krone (Höhenmodell vom Sommer): vorher füllte der
  // Zauberstab fast das ganze Grundstück (709 und 611 m²; wahrer Rasen 356 m²)
  const F03 = W_COES.flaechen.find((f) => f.id === "F03_rasen_garten");
  const rasenWahr = formAus([[F03.ring.map((q) => q.utm), ...F03.loecher.map((l) => l.map((q) => q.utm))]]);
  const unterKrone = [[373398, 5757268, 620], [373386.5, 5757279, 450]].map(([o, n, max]) => {
    const z = Z.zauberstab(RG.R, [o, n], { typ: "rasen", grundstueck: garten.grundstueck, gebaeude: garten.gebaeude });
    const f = z.geht ? z.form(z.start) : { ringe: [], flaeche: 0 };
    return { tipp: `${o},${n}`, max, flaeche: f.flaeche, iou: iou(formAus(f.ringe.map((r) => [r])), rasenWahr), hinweis: z.hinweis, hoehe: z.hoehe };
  });
  pruefe("Zauberstab auf Rasen unter einer kahlen Krone (im Höhenmodell 6 m): Hinweis „hoch“, die Form bleibt unter 620 bzw. 450 m² (vorher 709 und 611 m²), Überdeckung mit dem wahren Rasen mindestens 0,5", unterKrone.every((u) => u.hinweis === "hoch" && u.flaeche > 100 && u.flaeche <= u.max && u.iou >= 0.5), unterKrone.map((u) => `${u.tipp}: ${Math.round(u.flaeche)} m², IoU ${rund(u.iou)}, Höhe ${rund(u.hoehe, 1)} m`).join(" · "));
  // Flächen, die der Zauberstab gut trifft
  const wahrR = (f) => formAus([[f.ring_utm]]);
  const parkhof = W_ROX.flaechen.find((f) => f.id === "parkhof-c");
  const zp = Z.zauberstab(RX.R, U.innenpunkt(parkhof.ring_utm), { typ: "stellplatz", grundstueck: roxel.grundstueck, gebaeude: roxel.gebaeude });
  const iouP = zp.geht ? iou(formAus(zp.form(zp.start).ringe.map((r) => [r])), wahrR(parkhof)) : 0;
  pruefe("Zauberstab im Parkhof (Roxel, 151 m² Asphalt im tiefen Schatten, Typ Stellplatz): Überdeckung mindestens 0,8", iouP >= 0.8, `IoU ${rund(iouP)}`);
  const F01 = W_COES.flaechen.find((f) => f.id === "F01_pool");
  const poolRing = F01.ring.map((q) => q.utm);
  const G = gaerten.get(flstVon(U.innenpunkt(poolRing)));
  const zq = Z.zauberstab(G.r.R, U.innenpunkt(poolRing), { typ: "pool", grundstueck: G.ort.grundstueck, gebaeude: G.ort.gebaeude });
  const iouQ = zq.geht ? iou(formAus(zq.form(zq.start).ringe.map((r) => [r])), formAus([[poolRing]])) : 0;
  pruefe("Zauberstab im Pool (Coesfeld, 8 m², Typ Pool): Überdeckung mindestens 0,7", iouQ >= 0.7, `IoU ${rund(iouQ)}`);
  hinweisOffen("Zauberstab: An manchen Wegen und Rasenstreifen läuft er über (etwa der Weg mit Randsteinen F09 und der helle Weg W5 in Coesfeld, der Gartenweg im Winterschatten in Roxel). Gemessen: Im Schatten behält Rasen in Coesfeld gut 60 % seines Infrarots (angenommen waren 25 %), Pflaster ein Drittel – das Schatten-Modell des Zauberstabs (schatten.farbe) passt dazu nicht; nachstellen in C12.");
});

// -------------------------------------------------------------------------
// 5. Rechenzeit (Node; Sollwerte aus dem Bauplan 3.5, die Grenzen hier mit
// Abstand – die Testmaschine kann ausgelastet sein)
// -------------------------------------------------------------------------
await teil("Rechenzeit", async () => {
  const mal = (f, n = 3) => { const z = []; for (let i = 0; i < n; i++) { const t = performance.now(); f(); z.push(performance.now() - t); } return median(z); };
  const tRaster = mal(() => L.raster(garten));
  const tGarten = mal(() => F.erkenneFlaechen(RG.R, { jahreszeit: garten.jahreszeit, flug: garten.flug, grundstueck: garten.grundstueck, gebaeude: garten.gebaeude }));
  const tRoxel = mal(() => F.erkenneFlaechen(RX.R, { jahreszeit: roxel.jahreszeit, flug: roxel.flug, grundstueck: roxel.grundstueck, gebaeude: roxel.gebaeude }));
  const tipps = [[373395, 5757280], [373404, 5757273], [373418, 5757263.5]];
  const tZ = mal(() => { for (const t of tipps) Z.zauberstab(RG.R, t, { typ: "rasen", grundstueck: garten.grundstueck, gebaeude: garten.gebaeude }); }) / tipps.length;
  const tForm = median(tipps.map((t) => { const z = Z.zauberstab(RG.R, t, { typ: "rasen", grundstueck: garten.grundstueck, gebaeude: garten.gebaeude }); const s = performance.now(); z.form(z.start); return performance.now() - s; }));
  pruefe("Rechenzeit (Median aus 3): analyseRaster Garten (199.000 Bildpunkte) höchstens 200 ms, erkenneFlaechen Garten höchstens 700 ms, Roxel (384.000 Bildpunkte) höchstens 1.200 ms, Zauberstab je Tipp höchstens 150 ms", tRaster <= 200 && tGarten <= 700 && tRoxel <= 1200 && tZ <= 150, `Raster ${Math.round(tRaster)} ms, Garten ${Math.round(tGarten)} ms, Roxel ${Math.round(tRoxel)} ms, Zauberstab ${Math.round(tZ)} ms je Tipp, Form ${Math.round(tForm)} ms`);
  if (tGarten > 150 || tRoxel > 400) hinweisOffen(`Rechenzeit über dem Sollwert des Bauplans (erkenneFlaechen 150 ms bei 190.000, 400 ms bei 400.000 Bildpunkten): Garten ${Math.round(tGarten)} ms, Roxel ${Math.round(tRoxel)} ms – am iPhone gemessen (Hol-Seite, im Hintergrund): 193 und 356 ms je Garten. C8 rechnet Teil B im Web Worker.`);
  if (tForm > 15) hinweisOffen(`form(i) des Zauberstabs braucht ${Math.round(tForm)} ms (Sollwert 15 ms; am iPhone 17 bis 106 ms) – echte Rasenflächen haben viele Löcher und Kanten.`);
});

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
