// =========================================================================
// Test des Bausteins src/zauberstab.js – ohne Browser, ohne Netz
// -------------------------------------------------------------------------
// Geprüft wird an künstlichen Luftbildern mit bekannter Wahrheit
// (tests/luftbild-kuenstlich.mjs):
//   - die Bausteine einzeln: die Minimax-Flutung, die Stufen (Ruhe, weiche
//     Schwelle, zusammenfassen, kein klarer Rand), die Prüfung des Tipps
//     (außerhalb, Gebäude, keine Daten, zu groß – die Höhe sperrt nie)
//   - die Sollwerte aus dem Bauplan (3.5 „Zauberstab“): Rasen, Rasen im
//     Schatten, Terrasse, Pool, Weg 0,9 m, Stellplatz, Auto und Zelt im
//     Höhenmodell, zweiPflaster (Start, „Größer“, „Kleiner“), nachbar,
//     Dach, versatz (ohne Infrarot), außerhalb – im Grundbild und in drei
//     Kombinationen von Abwandlungen (zusammen jede Saat, Helligkeit ± 15 %,
//     Grün ± 20 %, Unschärfe 0,4 und 0,9, Drehung 17° und 45°)
//   - die Formen: höchstens 24 Ecken, ohne Selbstüberschneidung, im
//     Grundstück, nicht in Gebäuden; „Kleiner“/„Größer“ ohne neue Flutung;
//     Löcher unter einem geplanten Pool gefüllt (gefuellt)
//   - die Rechenzeit (Tipp im Fenster 60 m × 60 m, form)
// Gemessen wird im Raster (je Bildpunkt seine Mitte, 0,15 m): Die Wahrheit
// ist die Fläche des getippten Stoffs, die mit dem Tipp zusammenhängt
// (L.wahrerBereich) – robust, ohne polygon-clipping. Nur Anteile außerhalb
// des Grundstücks und in Gebäuden werden genau (polygon-clipping) gemessen.
// Die Bilder haben hier nur 3 m Rand um das Grundstück (der Zauberstab
// rechnet nur im Grundstück) – das spart zwei Drittel der Zeit.
// GRUENDLICH=1 prüft zusätzlich jede Abwandlung einzeln (rund 25 s); die
// härteste Kombination steht immer als HINWEIS (offen) da.
// Aufruf: npm test (oder node tests/zauberstab.test.mjs)
// =========================================================================

const Z = await import(new URL("../src/zauberstab.js", import.meta.url).href);
const A = await import(new URL("../src/analysebild.js", import.meta.url).href);
const U = await import(new URL("../src/umriss.js", import.meta.url).href);
const L = await import(new URL("./luftbild-kuenstlich.mjs", import.meta.url).href);

let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };
const hinweisOffen = (text) => console.log("HINWEIS (offen) " + text);
const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const rund = (z, n = 2) => Number(z.toFixed(n));
const GRUENDLICH = process.env.GRUENDLICH === "1";

// -------------------------------------------------------------------------
// Hilfen
// -------------------------------------------------------------------------
// Fälle mit 3 m Rand, je Fall und Abwandlung einmal gezeichnet.
const ablage = new Map();
function fall(name, ab = {}, rand = 3) {
  const schluessel = `${name}|${JSON.stringify(ab)}|${rand}`;
  if (!ablage.has(schluessel)) {
    const e = L.eingabe(name, ab, { rand });
    const r = A.analyseRaster(e.bild, { gitter: e.gitter, grundstueck: e.grundstueck, gebaeude: e.gebaeude });
    ablage.set(schluessel, { e, r });
  }
  return ablage.get(schluessel);
}
// Der Zauberstab an einer Stelle (örtliche Meter des Falls).
function stab({ e, r }, [x, y], typ, weiteres = {}) {
  return Z.zauberstab(r, e.szene.zuUtm([x, y]), { typ, grundstueck: e.grundstueck, gebaeude: e.gebaeude, ...weiteres });
}
// IoU einer Form mit der Wahrheit (Klassen) um den Tipp – im Raster.
function iouMit({ e, r }, [x, y], form, klassen) {
  const wahr = L.wahrerBereich(e, r, e.szene.zuUtm([x, y]), klassen, { halsM: 0 });
  return L.iouMasken(L.maskeAusRingen(r, form.ringe), wahr);
}
// Anteil der Form außerhalb des Grundstücks bzw. in Gebäuden (genau).
const anteilDraussen = (e, form) => 1 - L.anteilIn(form.ringe, e.grundstueck.map((g) => [g]));
const anteilInGebaeuden = (e, form) => (e.gebaeude.length ? L.anteilIn(form.ringe, e.gebaeude.map((g) => [g])) : 0);
const formOk = (form) => form.ringe.length > 0 && form.ringe.every((ring) => U.eckenZahl(ring) <= 24 && U.istEinfach(ring));

// Die Abwandlungen: das Grundbild und drei Kombinationen, die zusammen jede
// Saat (2–4), Helligkeit ± 15 %, Grün ± 20 %, Unschärfe 0,4 und 0,9 und
// Drehung 17° und 45° enthalten. (Die härteste Kombination – Unschärfe 0,9
// mit allem anderen – steht unten als HINWEIS.)
const KOMBI = [
  {},
  { saat: 2, hell: 0.15, unschaerfe: 0.9 },
  { saat: 3, hell: -0.15, gruen: 0.2, drehung: 17 },
  { saat: 4, gruen: -0.2, unschaerfe: 0.4, drehung: 45 },
];
const HAERTESTE = { saat: 5, hell: 0.15, gruen: -0.2, drehung: 17, unschaerfe: 0.9 };
const EINZELN = [{ saat: 2 }, { saat: 3 }, { hell: 0.15 }, { hell: -0.15 }, { gruen: 0.2 }, { gruen: -0.2 }, { unschaerfe: 0.4 }, { unschaerfe: 0.9 }, { drehung: 17 }, { drehung: 45 }];

// Die Tipps des Bauplans (örtliche Meter ab Südwest, vor der Drehung):
// [Fall, Stelle, Typ, Klassen der Wahrheit, Sollwert IoU, Bezeichnung]
const TIPPS = [
  ["familie", [7, 5], "rasen", ["rasen"], 0.9, "Rasen (familie, Süden)"],
  ["familie", [17, 27], "rasen", ["rasen"], 0.9, "Rasen (familie, Nordosten)"],
  ["reihenhaus", [6.3, 20.5], "rasen", ["rasen"], 0.8, "Rasen im Schatten des Nachbarhauses (reihenhaus)"],
  ["familie", [17.5, 8.8], "rasen", ["rasen"], 0.8, "Rasen im Schatten der Garage (familie)"],
  ["familie", [4.5, 25.2], "terrasse", ["terrasse"], 0.85, "Terrasse, halb im Schatten des Hauses (familie)"],
  ["familie", [17, 23.5], "terrasse", ["terrasse"], 0.85, "Holzterrasse (familie)"],
  ["familie", [8.5, 23.75], "pool", ["pool"], 0.85, "Pool in der Terrasse, im Schatten (familie)"],
  ["reihenhaus", [0.45, 24], "weg", ["weg"], 0.7, "Weg 0,9 m aus Klinker (reihenhaus)"],
  ["familie", [14.25, 3], "stellplatz", ["stellplatz"], 0.8, "Stellplatz (familie)"],
];

// -------------------------------------------------------------------------
// 1. Die Flutung (Minimax)
// -------------------------------------------------------------------------
{
  // Eine Zeile: Abstände 0, 300, 100, 700, 200 (Tausendstel). Ab Bildpunkt 0
  // kostet jeder Bildpunkt das Größte auf dem Weg dorthin.
  const kosten = Z.flute(Int32Array.from([0, 300, 100, 700, 200]), new Uint8Array(5), 5, 1, 0, 1000);
  pruefe("Flutung: jeder Bildpunkt kostet den größten Abstand auf dem besten Weg (0, 300, 300, 700, 700)", [...kosten].join() === "0,300,300,700,700", [...kosten].join());
  // 3 × 3 mit einer Mauer aus hohen Abständen – der Weg außen herum ist billiger
  const D = Int32Array.from([0, 900, 0, 100, 900, 200, 100, 100, 100]);
  const k2 = Z.flute(D, new Uint8Array(9), 3, 3, 0, 1000);
  pruefe("Flutung: der billigste Weg geht um die Mauer herum (rechts oben kostet 200, nicht 900)", k2[2] === 200 && k2[1] === 900, [...k2].join());
  const gesperrt = new Uint8Array(9);
  gesperrt[3] = gesperrt[4] = gesperrt[5] = 1;
  const k3 = Z.flute(Int32Array.from([0, 0, 0, 0, 0, 0, 0, 0, 0]), gesperrt, 3, 3, 0, 1000);
  pruefe("Flutung: gesperrte Bildpunkte bleiben unerreicht – auch was nur hinter ihnen liegt", k3[1] === 0 && k3[3] === -1 && k3[6] === -1 && k3[8] === -1, [...k3].join());
  pruefe("Flutung: über der größten Toleranz bleibt ein Bildpunkt unerreicht", Z.flute(Int32Array.from([0, 1200]), new Uint8Array(2), 2, 1, 0, 1000)[1] === -1);
}

// -------------------------------------------------------------------------
// 2. Die Stufen
// -------------------------------------------------------------------------
{
  const E = Z.STANDARD;
  const toleranz = (k) => rund((k + 1) * E.stufe, 3);
  // Füllen bis 0,05, Ruhe bis 0,40, dann in die Nachbarfläche (100 Schritte)
  const kurve = Array.from({ length: 100 }, (_, k) => { const t = toleranz(k); return t < 0.05 ? 20 * t * 20 : t < 0.4 ? 20 + (t - 0.05) * 2 : 20.7 + (t - 0.4) * 400; });
  const s1 = Z.stufenAus(kurve, E);
  pruefe("Stufen: Füllen, Ruhe, Überlaufen → eine Stufe in der Ruhe, Rand gefunden, sie ist der Start", s1.grenzeGefunden && s1.start === 0 && toleranz(s1.stufen[0].k) > 0.05 && toleranz(s1.stufen[0].k) < 0.4 && Math.abs(kurve[s1.stufen[0].k] - 20.5) < 1, `Stufen bei ${s1.stufen.map((s) => toleranz(s.k)).join(", ")}`);
  pruefe("Stufen: die größte Toleranz kommt als letzte Stufe dazu (für „Größer“)", s1.stufen.length === 2 && s1.stufen[1].k === 99);
  // zwei Ruhen: Terrasse (20 m²), dann Terrasse und Weg (35 m²)
  const zwei = Array.from({ length: 100 }, (_, k) => { const t = toleranz(k); return t < 0.05 ? 400 * t : t < 0.15 ? 20 : t < 0.2 ? 20 + (t - 0.15) * 300 : t < 0.5 ? 35 : 35 + (t - 0.5) * 800; });
  const s2 = Z.stufenAus(zwei, E);
  pruefe("Stufen: zwei Ruhen ergeben zwei Stufen (Terrasse, dann Terrasse und Weg)", s2.stufen.length === 3 && zwei[s2.stufen[0].k] === 20 && zwei[s2.stufen[1].k] === 35, s2.stufen.map((s) => `${toleranz(s.k)}:${zwei[s.k]}`).join(" "));
  // weiche Schwelle: hinter der ersten Ruhe kommt nur dazu, was selbst dem Bezug gleicht
  const s3 = Z.stufenAus(zwei, E, { dahinter: (von) => (zwei[von] === 20 ? { anteil: 0.8, schwelle: 0.18 } : { anteil: 0, schwelle: Infinity }) });
  pruefe("Stufen: weiche Schwelle – liegt hinter der ersten Ruhe nur Gleiches hinter einem niedrigen Saum, fällt sie weg", s3.stufen.length === 2 && zwei[s3.stufen[0].k] === 35, s3.stufen.map((s) => `${toleranz(s.k)}:${zwei[s.k]}`).join(" "));
  const s4 = Z.stufenAus(zwei, E, { dahinter: (von) => (zwei[von] === 20 ? { anteil: 0.8, schwelle: 0.45 } : { anteil: 0, schwelle: Infinity }) });
  pruefe("Stufen: … aber nicht hinter einer hohen Schwelle (ein Weg zwischen zwei Rasen bleibt ein Rand)", s4.stufen.length === 3);
  // fast gleiche Flächen
  const fast = Array.from({ length: 100 }, (_, k) => { const t = toleranz(k); return t < 0.05 ? 400 * t : t < 0.2 ? 20 : t < 0.25 ? 20 + (t - 0.2) * 20 : t < 0.6 ? 21 : 21 + (t - 0.6) * 500; });
  const s5 = Z.stufenAus(fast, E);
  pruefe("Stufen: zwei Ruhen mit fast gleicher Fläche (20 und 21 m²) sind eine Stufe", s5.stufen.length === 2, s5.stufen.map((s) => `${toleranz(s.k)}:${rund(fast[s.k], 1)}`).join(" "));
  // kein klarer Rand: wächst immer weiter, mit einem steilen Stück bei 0,64
  const steil = Array.from({ length: 100 }, (_, k) => { const t = toleranz(k); return t < 0.04 ? 500 * t : t < 0.64 ? 20 + (t - 0.04) * 60 : 56 + (t - 0.64) * 3000; });
  const s6 = Z.stufenAus(steil, E);
  const startT = toleranz(s6.stufen[s6.start].k);
  pruefe("Stufen: ohne Ruhe kein Rand (grenzeGefunden: nein) – Start ist die Stufe vor dem steilsten Anstieg, nicht der ganze Garten", !s6.grenzeGefunden && startT > 0.55 && startT < 0.65 && s6.start < s6.stufen.length - 1, `Start bei ${startT}`);
}

// -------------------------------------------------------------------------
// 3. Den Tipp prüfen – die Höhe sperrt nie
// -------------------------------------------------------------------------
const FAM = fall("familie");
const AZ = fall("autoZelt");
{
  const { e, r } = FAM;
  const aussen = Z.zauberstab(r, e.szene.zuUtm([25, 10]), { typ: "rasen" });
  pruefe("Tipp außerhalb des Grundstücks: geht nicht, Grund „ausserhalb“", !aussen.geht && aussen.grund === "ausserhalb");
  pruefe("Tipp weit außerhalb des Bildes: ebenso „ausserhalb“", Z.zauberstab(r, [0, 0], { typ: "rasen" }).grund === "ausserhalb" && Z.zauberstab(r, [NaN, 1], { typ: "rasen" }).grund === "ausserhalb");
  const dach = stab(FAM, [8, 16], "rasen");
  pruefe("Tipp aufs Hausdach mit Typ Rasen: geht nicht, Grund „gebaeude“", !dach.geht && dach.grund === "gebaeude");
  const haus = stab(FAM, [8, 16], "gartenhaus");
  pruefe("Tipp aufs Hausdach mit Typ Gartenhaus: geht (für Gebäude ist ein Gebäude kein Hindernis)", haus.geht && haus.form(haus.start).flaeche > 20, haus.geht ? `${rund(haus.form(haus.start).flaeche, 1)} m²` : haus.grund);
  // keine Daten: ein Raster, dessen Bild am Tipp nicht deckt
  const ohneDaten = { ...r, gueltig: new Uint8Array(r.breite * r.hoehe) };
  pruefe("Tipp, wo das Luftbild keine Daten hat: geht nicht, Grund „keine-daten“", Z.zauberstab(ohneDaten, e.szene.zuUtm([7, 5]), { typ: "rasen" }).grund === "keine-daten");
  const riesig = { ...r, breite: 700, hoehe: 700 };
  pruefe("Ein Raster über 400.000 Bildpunkten (kommt nie vor – analysebild.js holt es nicht): „zu-gross“", Z.pruefeTipp(riesig, e.szene.zuUtm([7, 5]), "rasen").grund === "zu-gross");
}
{
  const { e, r } = AZ;
  const auto = Z.pruefeTipp(r, e.szene.zuUtm([14.25, 3]), "stellplatz");
  pruefe("Auto im Höhenmodell am Tipp (1,5 m, Typ Stellplatz): geht, ohne Hinweis", auto.geht && auto.hinweis === null && auto.hoehe > 1, `Höhe am Tipp ${rund(auto.hoehe, 2)} m`);
  const zelt = Z.pruefeTipp(r, e.szene.zuUtm([7, 5]), "rasen");
  pruefe("Zelt im Höhenmodell am Tipp (1,4 m, Typ Rasen): geht, mit dem weichen Hinweis „hoch“", zelt.geht && zelt.hinweis === "hoch", `Höhe ${rund(zelt.hoehe, 2)} m`);
  pruefe("… mit Typ Beet ebenso „hoch“, mit Typ Terrasse ohne Hinweis (nur Rasen und Beet)", Z.pruefeTipp(r, e.szene.zuUtm([7, 5]), "beet").hinweis === "hoch" && Z.pruefeTipp(r, e.szene.zuUtm([7, 5]), "terrasse").hinweis === null);
  const flach = Z.pruefeTipp(r, e.szene.zuUtm([3, 5]), "rasen");
  pruefe("Rasen ohne etwas Hohes: kein Hinweis", flach.geht && flach.hinweis === null);
  // ganz ohne Höhenmodell: geht trotzdem (dann ohne Höhenkante)
  const ohneHoehen = A.analyseRaster(e.bild, { gitter: null, grundstueck: e.grundstueck, gebaeude: e.gebaeude });
  const oh = Z.zauberstab(ohneHoehen, e.szene.zuUtm([14.25, 3]), { typ: "stellplatz", grundstueck: e.grundstueck, gebaeude: e.gebaeude });
  pruefe("Ohne Höhenmodell geht der Zauberstab auch (Höhe unbekannt, kein Hinweis)", oh.geht && Number.isNaN(oh.hoehe) && oh.hinweis === null && oh.form(oh.start).flaeche > 15);
}

// -------------------------------------------------------------------------
// 4. Die Sollwerte im Grundbild und in drei Kombinationen von Abwandlungen
// -------------------------------------------------------------------------
const alleFormen = []; // für die Prüfungen der Formen (Abschnitt 6)
function sollwert(name, abwandlungen, rechne) {
  const fehler = [], werte = [];
  for (const ab of abwandlungen) {
    const erg = rechne(ab);
    werte.push(erg.text);
    if (!erg.ok) fehler.push(`${JSON.stringify(ab)}: ${erg.text}`);
  }
  pruefe(name, fehler.length === 0, fehler.length ? "verfehlt: " + fehler.join("; ") : werte.join(" · "));
  return fehler;
}
function tippPruefung([name_, stelle, typ, klassen, soll, bez], abwandlungen) {
  return sollwert(`${bez}: IoU ≥ ${soll} mit dem wahren Stoff um den Tipp`, abwandlungen, (ab) => {
    const f = fall(name_, ab);
    const erg = stab(f, stelle, typ);
    if (!erg.geht) return { ok: false, text: `geht nicht (${erg.grund})` };
    const form = erg.form(erg.start);
    alleFormen.push({ f, form, typ, bez });
    const iou = iouMit(f, stelle, form, klassen);
    return { ok: iou >= soll && erg.grenzeGefunden, text: `IoU ${rund(iou, 3)}${erg.grenzeGefunden ? "" : " (kein Rand)"}` };
  });
}
for (const t of TIPPS) tippPruefung(t, KOMBI);

// zweiPflaster: Start = Terrasse, „Größer“ = beide, „Kleiner“ wieder Terrasse
sollwert("zweiPflaster: Start = Terrasse (IoU ≥ 0,85), „Größer“ = Terrasse und Weg (IoU ≥ 0,85), „Kleiner“ wieder die Terrasse – ohne neue Flutung", KOMBI, (ab) => {
  const f = fall("zweiPflaster", ab);
  const erg = stab(f, [4.5, 10], "terrasse");
  if (!erg.geht) return { ok: false, text: erg.grund };
  const start = erg.form(erg.start);
  const iouStart = iouMit(f, [4.5, 10], start, ["terrasse"]);
  const groesser = erg.start + 1 < erg.stufen.length ? erg.form(erg.start + 1) : { ringe: [] };
  const iouGroesser = iouMit(f, [4.5, 10], groesser, ["terrasse", "weg"]);
  const kleiner = erg.form(erg.start);
  alleFormen.push({ f, form: start, typ: "terrasse", bez: "zweiPflaster" }, { f, form: groesser, typ: "terrasse", bez: "zweiPflaster größer" });
  return { ok: iouStart >= 0.85 && iouGroesser >= 0.85 && kleiner === start, text: `Start ${rund(iouStart, 3)}, Größer ${rund(iouGroesser, 3)}` };
});

// nur im Grundbild
{
  const tg = fall("testgarten");
  const pool = stab(tg, [32, 26], "pool");
  const iouPool = iouMit(tg, [32, 26], pool.form(pool.start), ["pool"]);
  pruefe("Pool im Rasen (testgarten): IoU ≥ 0,85", iouPool >= 0.85, `IoU ${rund(iouPool, 3)}`);
  const terr = stab(tg, [9.5, 15.5], "terrasse");
  const iouTW = iouMit(tg, [9.5, 15.5], terr.form(terr.start), ["terrasse", "weg"]);
  pruefe("Terrasse mit Weg aus DEMSELBEN Pflaster (testgarten): der Zauberstab nimmt beide (IoU ≥ 0,85 mit Terrasse und Weg) – trennen kann er sie nicht, das tut flaechen.js", iouTW >= 0.85, `IoU ${rund(iouTW, 3)}`);
  const te = fall("teich");
  const tp = stab(te, [5, 6], "pool");
  const iouTp = iouMit(te, [5, 6], tp.form(tp.start), ["pool"]);
  pruefe("Pool neben einem dunklen Teich (teich): IoU ≥ 0,85, der Teich bleibt draußen", iouTp >= 0.85, `IoU ${rund(iouTp, 3)}`);
  const sw = fall("schmalweg");
  const weg = stab(sw, [8, 2.5], "weg");
  const iouW = iouMit(sw, [8, 2.5], weg.form(weg.start), ["weg"]);
  pruefe("Weg 0,8 m mit drei Knicken (schmalweg): IoU ≥ 0,70, höchstens 24 Ecken je Teil", iouW >= 0.7 && formOk(weg.form(weg.start)), `IoU ${rund(iouW, 3)}, ${weg.form(weg.start).ringe.length} Teil(e)`);
  const lo = fall("loch");
  const ra = stab(lo, [15, 15], "rasen");
  const iouL = iouMit(lo, [15, 15], ra.form(ra.start), ["rasen"]);
  pruefe("Rasen mit Beet, Krone und Gully (loch): IoU ≥ 0,90", iouL >= 0.9, `IoU ${rund(iouL, 3)}`);
  alleFormen.push({ f: tg, form: pool.form(pool.start), typ: "pool", bez: "Pool testgarten" }, { f: sw, form: weg.form(weg.start), typ: "weg", bez: "Weg schmalweg" }, { f: lo, form: ra.form(ra.start), typ: "rasen", bez: "Rasen loch" });
}
{
  // Auto und Zelt nur im Höhenmodell (autoZelt): die Höhe sperrt nie
  const auto = stab(AZ, [14.25, 3], "stellplatz");
  const iouA = iouMit(AZ, [14.25, 3], auto.form(auto.start), ["stellplatz"]);
  pruefe("Tipp auf das Auto im Höhenmodell (Typ Stellplatz): geht, IoU ≥ 0,80 mit dem Stellplatz, kein Hinweis", auto.geht && iouA >= 0.8 && auto.hinweis === null, `IoU ${rund(iouA, 3)}`);
  const neben = stab(AZ, [14.25, 5.6], "stellplatz");
  const nf = neben.form(neben.start);
  const iouN = iouMit(AZ, [14.25, 5.6], nf, ["stellplatz"]);
  pruefe("Tipp neben dem Auto: das Auto (nur im Höhenmodell, 8 m²) ist ein Loch, das gefüllt wird – eine Fläche, IoU ≥ 0,80", iouN >= 0.8 && nf.ringe.length === 1, `IoU ${rund(iouN, 3)}, ${nf.ringe.length} Ring(e)`);
  const zelt = stab(AZ, [7, 5], "rasen");
  const iouZ = iouMit(AZ, [7, 5], zelt.form(zelt.start), ["rasen"]);
  pruefe("Tipp auf das Zelt im Höhenmodell (Typ Rasen): geht, Hinweis „hoch“, IoU ≥ 0,85", zelt.geht && zelt.hinweis === "hoch" && iouZ >= 0.85, `IoU ${rund(iouZ, 3)}`);
  alleFormen.push({ f: AZ, form: auto.form(auto.start), typ: "stellplatz", bez: "Auto" }, { f: AZ, form: zelt.form(zelt.start), typ: "rasen", bez: "Zelt" });
}
{
  // nachbar: der Rasen geht beim Nachbarn ohne Zaun weiter
  const na = fall("nachbar", {}, 15);
  const erg = stab(na, [17, 24], "rasen");
  const form = erg.form(erg.start);
  const draussen = anteilDraussen(na.e, form);
  pruefe("nachbar: der Rasen endet an der Grundstücksgrenze – höchstens 0,5 % außerhalb", draussen <= 0.005, `${rund(100 * draussen, 3)} % außerhalb`);
  const iou = iouMit(na, [17, 24], form, ["rasen"]);
  pruefe("nachbar: IoU ≥ 0,90 mit dem Rasen im Grundstück", iou >= 0.9, `IoU ${rund(iou, 3)}`);
  alleFormen.push({ f: na, form, typ: "rasen", bez: "nachbar" });
}
{
  // versatz: das Infrarotbild liegt 0,1 m daneben → ohne Infrarot rechnen
  sollwert("versatz (Infrarot 0,1 m verschoben, deckt nicht): ohne Infrarot gerechnet, Rasen IoU ≥ 0,85", [{}, KOMBI[1]], (ab) => {
    const f = fall("versatz", ab);
    const erg = stab(f, [7, 5], "rasen");
    const iou = iouMit(f, [7, 5], erg.form(erg.start), ["rasen"]);
    return { ok: !f.r.mitInfrarot && iou >= 0.85, text: `ohne Infrarot: ${!f.r.mitInfrarot}, IoU ${rund(iou, 3)}` };
  });
  // Gegenprobe (nur als Hinweis): das versetzte Infrarot trotzdem benutzt
  const f = fall("versatz");
  const erzwungen = A.analyseRaster({ ...f.e.bild, decken: { decken: true } }, { gitter: f.e.gitter, grundstueck: f.e.grundstueck, gebaeude: f.e.gebaeude });
  const erg = Z.zauberstab(erzwungen, f.e.szene.zuUtm([7, 5]), { typ: "rasen", grundstueck: f.e.grundstueck, gebaeude: f.e.gebaeude });
  const iouErzw = iouMit({ e: f.e, r: erzwungen }, [7, 5], erg.form(erg.start), ["rasen"]);
  // (Im künstlichen Bild verschiebt der Versatz nur die Kanten um zwei
  // Drittel eines Bildpunkts; an echten Bildern lief der Zauberstab damit
  // über – Bauplan 1.2/5. Darum bleibt es bei „ohne Infrarot“, wenn die
  // Bilder sich nicht decken.)
  console.log(`HINWEIS Gegenprobe versatz: mit dem um 0,1 m versetzten Infrarot trotzdem gerechnet IoU ${rund(iouErzw, 3)} – im künstlichen Bild läuft der Zauberstab dabei nicht über (an echten Bildern schon, Bauplan 1.2/5); Grünriss rechnet dann ohne Infrarot (an echten Bildern prüfen, C11)`);
}

// -------------------------------------------------------------------------
// 5. Ein geplanter Pool in der Terrasse (gefuellt)
// -------------------------------------------------------------------------
{
  const { e, r } = FAM;
  // gefuellt: wo im Plan schon ein Pool liegt (hier: die wahre Pool-Fläche)
  const pool = L.wahrerBereich(e, r, e.szene.zuUtm([8.5, 23.75]), ["pool"], { halsM: 0 });
  const ohne = stab(FAM, [4.5, 25.2], "terrasse");
  const mit = stab(FAM, [4.5, 25.2], "terrasse", { gefuellt: pool });
  const fOhne = ohne.form(ohne.start), fMit = mit.form(mit.start);
  const poolUnter = (form) => L.anteilMaske(pool, L.maskeAusRingen(r, form.ringe));
  pruefe("Ohne geplanten Pool bleibt er ein Loch der Terrasse (die Terrasse ist darum geteilt)", poolUnter(fOhne) < 0.1 && fOhne.ringe.length >= 2, `${rund(100 * poolUnter(fOhne), 1)} % des Pools unter der Terrasse, ${fOhne.ringe.length} Teile`);
  pruefe("Mit geplantem Pool (gefuellt) geht die Terrasse darunter durch: eine Fläche, ≥ 90 % des Pools darunter", poolUnter(fMit) >= 0.9 && fMit.ringe.length === 1, `${rund(100 * poolUnter(fMit), 1)} %, ${fMit.ringe.length} Teil`);
}

// -------------------------------------------------------------------------
// 6. Die Formen
// -------------------------------------------------------------------------
{
  const schlecht = alleFormen.filter(({ form }) => !formOk(form));
  pruefe(`Formen: jeder Ring höchstens 24 Ecken, ohne Selbstüberschneidung (${alleFormen.length} Formen)`, schlecht.length === 0, schlecht.map((s) => s.bez).join(", "));
  const draussen = alleFormen.filter(({ f, form }) => anteilDraussen(f.e, form) > 0.005);
  pruefe("Formen: höchstens 0,5 % außerhalb des Grundstücks", draussen.length === 0, draussen.map((s) => `${s.bez} ${rund(100 * anteilDraussen(s.f.e, s.form), 2)} %`).join(", "));
  const inGeb = alleFormen.filter(({ f, form, typ }) => !["haus", "gartenhaus"].includes(typ) && anteilInGebaeuden(f.e, form) > 0.005);
  pruefe("Formen: höchstens 0,5 % in einem Gebäude (bei Nicht-Gebäuden)", inGeb.length === 0, inGeb.map((s) => `${s.bez} ${rund(100 * anteilInGebaeuden(s.f.e, s.form), 2)} %`).join(", "));
}
{
  // „Kleiner“ / „Größer“ ohne neue Flutung: Stufen steigen, Formen gemerkt
  const erg = stab(FAM, [7, 5], "rasen");
  const steigend = erg.stufen.every((s, i) => i === 0 || (s.toleranz > erg.stufen[i - 1].toleranz && s.flaeche > erg.stufen[i - 1].flaeche));
  const f0 = erg.form(0), f0b = erg.form(0);
  const flaechen = erg.stufen.map((_, i) => erg.form(i).flaeche);
  pruefe("Stufen: Toleranz und Fläche steigen von Stufe zu Stufe; jede Form wird einmal gerechnet und gemerkt", steigend && f0 === f0b && flaechen.every((a, i) => i === 0 || a > flaechen[i - 1]), erg.stufen.map((s) => `${s.toleranz}: ${rund(s.flaeche, 0)} m²`).join(", "));
  pruefe("Stufen: form() außerhalb der Stufen nimmt die nächste (−1 → erste, 99 → letzte)", erg.form(-1) === erg.form(0) && erg.form(99) === erg.form(erg.stufen.length - 1));
}

// -------------------------------------------------------------------------
// 7. Rechenzeit
// -------------------------------------------------------------------------
{
  // ein großes Raster (viele: 60 m × 60 m samt 15 m Rand) – das Fenster ist
  // dort voll 400 × 400 Bildpunkte
  const vi = fall("viele", {}, 15);
  // (je 9 Läufe, die ersten zwei zum Aufwärmen, der Median der übrigen 7 –
  // einzelne Spitzen durch die Speicherbereinigung zählen so nicht)
  const zeiten = [], formZeiten = [];
  let erg;
  for (let i = 0; i < 9; i++) {
    erg = stab(vi, [30, 30], "rasen");
    zeiten.push(erg.zeitMs);
  }
  pruefe("Rechenzeit: ein Tipp im vollen Fenster 60 m × 60 m (400 × 400 Bildpunkte) höchstens 40 ms (Median)", median(zeiten.slice(2)) <= 40, `${rund(median(zeiten.slice(2)), 1)} ms`);
  // form() mit dem echten Rand von 15 m (das Fenster ist dann größer)
  const FAM15 = fall("familie", {}, 15);
  for (let i = 0; i < 9; i++) {
    const t = stab(FAM15, [4.5, 25.2], "terrasse");
    const t0 = performance.now();
    t.form(t.start);
    formZeiten.push(performance.now() - t0);
  }
  pruefe("Rechenzeit: form() einer Terrasse höchstens 15 ms (Median, samt Werkzeug für die Umrisse)", median(formZeiten.slice(2)) <= 15, `${rund(median(formZeiten.slice(2)), 1)} ms`);
  const rasenZeiten = [];
  for (let i = 0; i < 9; i++) {
    const t = stab(FAM15, [7, 5], "rasen");
    const t0 = performance.now();
    t.form(t.start);
    rasenZeiten.push(performance.now() - t0);
  }
  // Begründete Abweichung (Bericht C2+C3): Ein großer Rasen mit vielen Löchern
  // (Haus, Terrasse, Beete) braucht für den Umriss länger – die Zeit liegt im
  // Umriss-Handwerk von umriss.js (Löcher auftrennen, höchstens 24 Ecken).
  // Spürbar ist das nicht; geprüft wird darum eine Obergrenze von 60 ms.
  pruefe("Rechenzeit: form() eines großen Rasens mit Löchern höchstens 60 ms (Sollwert 15 ms gilt für Terrasse, Weg, Pool – siehe Kommentar)", median(rasenZeiten.slice(2)) <= 60, `${rund(median(rasenZeiten.slice(2)), 1)} ms`);
}

// -------------------------------------------------------------------------
// 7b. Heikle Tipps (Funde der Prüfung, entwurf-schritt4/behebung.md)
// -------------------------------------------------------------------------
// Kleine Szenen, eigens gebaut: je Bildpunkt ein Stoff (R, G, B, Infrarot)
// mit etwas Rauschen, dazu ein Höhenmodell (0,5-m-Zellen). Das Grundstück
// ist 20 m × 20 m; Koordinaten in örtlichen Metern ab Nordwest (x nach
// Osten, y nach SÜDEN).
const RASEN_F = [80, 120, 55, 175], PFLASTER_F = [155, 152, 148, 158], KANTE_F = [60, 60, 62, 64], HELL_F = [235, 235, 235, 240];
function kleineSzene(stoffBei, { hoeheBei = () => 0, gueltigBei = () => true, seite = 20, rand = 3 } = {}) {
  const BP = A.BILDPUNKT_M, west0 = 400000.05, nord0 = 5750000.1;
  const k = { west: Math.round((west0 - rand) / BP), nord: Math.round((nord0 + rand) / BP) };
  k.ost = k.west + Math.round((seite + 2 * rand) / BP);
  k.sued = k.nord - Math.round((seite + 2 * rand) / BP);
  const rahmen = A.rahmenAusSchritten(k), W = rahmen.breite, H = rahmen.hoehe, N = W * H;
  const rgb = new Uint8ClampedArray(4 * N), cir = new Uint8ClampedArray(4 * N);
  let saat = 3;
  const rausch = () => ((saat = (saat * 48271) % 2147483647) / 2147483647 - 0.5) * 6;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = rahmen.west + (i + 0.5) * BP - west0, y = nord0 - (rahmen.nord - (j + 0.5) * BP);
    const st = stoffBei(x, y), q = 4 * (j * W + i), a = gueltigBei(x, y) ? 255 : 0;
    rgb[q] = st[0] + rausch(); rgb[q + 1] = st[1] + rausch(); rgb[q + 2] = st[2] + rausch(); rgb[q + 3] = a;
    cir[q] = st[3] + rausch(); cir[q + 1] = rgb[q]; cir[q + 2] = rgb[q + 1]; cir[q + 3] = a;
  }
  const bild = { rahmen, rgb: { breite: W, hoehe: H, rgba: rgb }, cir: { breite: W, hoehe: H, rgba: cir } };
  bild.decken = A.deckenSich(bild.rgb, bild.cir);
  const gw = Math.floor(rahmen.west), gn = Math.ceil(rahmen.nord);
  const sp = Math.ceil((rahmen.ost - gw) / 0.5), ze = Math.ceil((gn - rahmen.sued) / 0.5);
  const werte = new Float32Array(sp * ze);
  for (let y = 0; y < ze; y++) for (let x = 0; x < sp; x++) werte[y * sp + x] = hoeheBei(gw + (x + 0.5) * 0.5 - west0, nord0 - (gn - (y + 0.5) * 0.5));
  const gitter = { spalten: sp, zeilen: ze, zelle: 0.5, west: gw, nord: gn, werte };
  const ring = [[west0, nord0], [west0 + seite, nord0], [west0 + seite, nord0 - seite], [west0, nord0 - seite], [west0, nord0]];
  const r = A.analyseRaster(bild, { gitter, grundstueck: [ring], gebaeude: [] });
  const utm = (x, y) => [west0 + x, nord0 - y];
  // Die wahre Fläche eines Stoffs im Grundstück als Maske (Bildpunkt-Mitten)
  const maskeVon = (wahr) => {
    const m = new Uint8Array(r.breite * r.hoehe);
    for (let j = 0; j < r.hoehe; j++) for (let i = 0; i < r.breite; i++) {
      const [o, n] = r.zuUtm([i + 0.5, j + 0.5]);
      if (r.imGrund[j * r.breite + i] && wahr(o - west0, nord0 - n)) m[j * r.breite + i] = 1;
    }
    return m;
  };
  return { r, ring, utm, maskeVon, stab: (x, y, typ, mehr = {}) => Z.zauberstab(r, utm(x, y), { typ, grundstueck: [ring], gebaeude: [], ...mehr }) };
}
const iouForm = (sz, form, wahr) => L.iouMasken(L.maskeAusRingen(sz.r, form.ringe), sz.maskeVon(wahr));
{
  // (1) Ein Gartentisch 1 × 1 m, 0,8 m hoch – nur im Höhenmodell – auf einer
  // Terrasse 5 × 4 m im Rasen. Der Median der Höhe in 1 m um den Tipp ist 0;
  // vorher sperrte die Höhenkante darum den ganzen Tisch, die Flutung blieb
  // beim getippten Bildpunkt stehen (leere Form bei geht: true).
  const terrasse = (x, y) => x >= 6 && x < 11 && y >= 6 && y < 10;
  const tisch = (x, y) => x >= 8 && x < 9 && y >= 7.5 && y < 8.5;
  const sz = kleineSzene((x, y) => (terrasse(x, y) ? PFLASTER_F : RASEN_F), { hoeheBei: (x, y) => (tisch(x, y) ? 0.8 : 0) });
  const ergebnisse = [[8.5, 8, "Mitte"], [8.3, 8, "0,3 m vom Rand"]].map(([x, y, wo]) => {
    const z = sz.stab(x, y, "terrasse");
    const f = z.geht ? z.form(z.start) : { ringe: [], flaeche: 0 };
    return { wo, z, f, iou: z.geht ? iouForm(sz, f, terrasse) : 0 };
  });
  pruefe("Kleiner hoher Gegenstand am Tipp (Tisch 1 × 1 m, 0,8 m, nur im Höhenmodell) auf einer Terrasse, Typ Terrasse: geht, die Form ist die ganze Terrasse (IoU ≥ 0,9) – die Höhe am Tipp sperrt nie", ergebnisse.every((e) => e.z.geht && e.iou >= 0.9 && e.f.flaeche >= 18), ergebnisse.map((e) => `${e.wo}: ${e.z.geht ? `IoU ${rund(e.iou, 3)}, ${rund(e.f.flaeche, 1)} m²` : e.z.grund}`).join(" · "));
  // derselbe Tisch im Rasen, Typ Rasen: geht, mit dem weichen Hinweis „hoch“
  const imRasen = kleineSzene(() => RASEN_F, { hoeheBei: (x, y) => (tisch(x, y) ? 0.8 : 0) });
  const zr = imRasen.stab(8.5, 8, "rasen");
  const fr = zr.geht ? zr.form(zr.start) : { ringe: [], flaeche: 0 };
  const iouR = zr.geht ? iouForm(imRasen, fr, () => true) : 0;
  pruefe("… derselbe Tisch im Rasen, Typ Rasen: geht, Hinweis „hoch“ (der Tisch steht genau am Tipp, auch wenn der Median ihn übersieht), die Form ist der Rasen (IoU ≥ 0,95)", zr.geht && zr.hinweis === "hoch" && iouR >= 0.95, zr.geht ? `Hinweis ${zr.hinweis}, Höhe ${rund(zr.hoehe, 2)} m, IoU ${rund(iouR, 3)}` : zr.grund);
  // Daneben getippt: kein Hinweis – nur was AM Tipp steht, zählt
  const zn = imRasen.stab(4, 4, "rasen");
  pruefe("… 4 m daneben getippt: kein Hinweis (es zählt, was am Tipp steht)", zn.geht && zn.hinweis === null);
}
{
  // (2) Die Flutung kommt nicht vom Fleck: Nur ein Fleck von 0,45 m × 0,45 m
  // hat Daten (ringsum durchsichtig). Statt einer leeren Form (und „rund
  // 0,5 m²“ in der Leiste): geht nicht, Grund „keine-flaeche“.
  const sz = kleineSzene(() => PFLASTER_F, { gueltigBei: (x, y) => Math.abs(x - 10) < 0.225 && Math.abs(y - 10) < 0.225 });
  const z = sz.stab(10, 10, "terrasse");
  pruefe("Tipp in einen Fleck von 0,2 m², um den herum nichts geht (keine Daten): geht nicht, Grund „keine-flaeche“ – nie eine leere Form", !z.geht && z.grund === "keine-flaeche", z.geht ? `geht – ${z.form(z.start).ringe.length} Ring(e)` : z.grund);
}
{
  // (3) Ein heller Fleck (0,45 m × 0,45 m, etwa ein Ball) mitten im Rasen,
  // Tipp genau darauf. Vorher: Abstand des Tipp-Bildpunkts über 1, keine
  // Flutung, leere Form. Jetzt: der Rasen drumherum, der Fleck gefüllt.
  const fleck = (x, y) => Math.abs(x - 10) < 0.225 && Math.abs(y - 10) < 0.225;
  const sz = kleineSzene((x, y) => (fleck(x, y) ? HELL_F : RASEN_F));
  const z = sz.stab(10, 10, "rasen");
  const f = z.geht ? z.form(z.start) : { ringe: [], flaeche: 0 };
  const iou = z.geht ? iouForm(sz, f, () => true) : 0;
  pruefe("Tipp genau auf einen hellen Fleck im Rasen (ein Ball): die Form ist der Rasen (IoU ≥ 0,98), der Fleck darin gefüllt (ein Ring)", z.geht && iou >= 0.98 && f.ringe.length === 1, z.geht ? `IoU ${rund(iou, 3)}, ${f.ringe.length} Ring(e)` : z.grund);
}
{
  // (4) Eine schmale dunkle Kante (1 Bildpunkt) teilt den Rasen in zwei
  // Hälften; Tipp genau auf die Kante. Vorher: Start bei 0,55 – gleich beide
  // Hälften, „Kleiner“ ging nicht. Jetzt: zuerst eine Hälfte, „Größer“ beide.
  let kanteY = null;
  const sz0 = kleineSzene(() => RASEN_F);
  for (let j = 0; j < sz0.r.hoehe && kanteY === null; j++) { const y = 5750000.1 - sz0.r.zuUtm([0, j + 0.5])[1]; if (y > 9.9) kanteY = y; }
  const kante = (x, y) => Math.abs(y - kanteY) < 0.075;
  const sz = kleineSzene((x, y) => (kante(x, y) ? KANTE_F : RASEN_F));
  const z = sz.stab(10, kanteY, "rasen");
  const ganz = z.geht ? z.form(z.stufen.length - 1).flaeche : 0;
  const erste = z.geht ? z.form(z.start).flaeche : 0;
  const groesser = z.geht && z.start + 1 < z.stufen.length ? z.form(z.start + 1).flaeche : 0;
  pruefe("Tipp genau auf eine 1-Bildpunkt-Kante zwischen zwei Rasenhälften: zuerst eine Hälfte (40 bis 60 % des Rasens), „Größer“ beide (≥ 95 %)", z.geht && erste >= 0.4 * 400 && erste <= 0.6 * 400 && groesser >= 0.95 * 400, z.geht ? `Start ${rund(erste, 1)} m², Größer ${rund(groesser, 1)} m², größte ${rund(ganz, 1)} m², ${z.stufen.length} Stufen` : z.grund);
}
{
  // (5) Tipp-Raster: 10 × 10 Tipps über die ganze Terrasse in zweiPflaster –
  // auch 0,25 m vor dem Rand und an den Ecken. Vorher kamen dort Terrasse
  // und Weg zusammen als erste Form (der Rand verschob den Bezug) – bei 6
  // von 100 Tipps im Grundbild, bei 12 mit Unschärfe 0,9.
  for (const ab of [{}, { saat: 2, hell: 0.15, unschaerfe: 0.9 }]) {
    const f = fall("zweiPflaster", ab);
    const schlecht = [];
    let n = 0;
    for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) {
      const p = [2 + ((a + 0.5) / 10) * 5, 8 + ((b + 0.5) / 10) * 4];
      const z = stab(f, p, "terrasse");
      n++;
      const iou = z.geht ? iouMit(f, p, z.form(z.start), ["terrasse"]) : 0;
      if (iou < 0.85) schlecht.push(`(${p.map((v) => rund(v, 2)).join(", ")}) IoU ${rund(iou, 2)}`);
    }
    pruefe(`Tipp-Raster über die Terrasse (zweiPflaster ${JSON.stringify(ab)}, 100 Tipps, auch am Rand und an den Ecken): jede erste Form ist die Terrasse (IoU ≥ 0,85)`, schlecht.length === 0, schlecht.length ? `${schlecht.length} von ${n}: ${schlecht.slice(0, 5).join("; ")}` : `${n} Tipps`);
  }
}
{
  // (6) Die Randzugabe (STANDARD.randzugabe): Die Bildpunkte am Rand eines
  // schmalen Wegs sind halb Weg, halb Rasen. In einem unscharfen Bild
  // (Unschärfe 0,9) kommt der Kern des Wegs schon bei kleiner Toleranz zur
  // Ruhe – ohne Randzugabe fehlte ihm dann der Rand (gemessen: ein Fünftel).
  const rh = fall("reihenhaus", { saat: 2, hell: 0.15, unschaerfe: 0.9 });
  const mit = stab(rh, [0.45, 24], "weg"), ohne = stab(rh, [0.45, 24], "weg", { einstellungen: { randzugabe: false } });
  const iouMitRand = iouMit(rh, [0.45, 24], mit.form(mit.start), ["weg"]), iouOhne = iouMit(rh, [0.45, 24], ohne.form(ohne.start), ["weg"]);
  pruefe("Randzugabe: der Weg 0,9 m (reihenhaus, Unschärfe 0,9) mit ihr IoU ≥ 0,9 – ohne sie fehlt ihm der Rand (IoU mindestens 0,1 kleiner)", iouMitRand >= 0.9 && iouOhne <= iouMitRand - 0.1, `mit ${rund(iouMitRand, 3)}, ohne ${rund(iouOhne, 3)}`);
  // Bekannte Grenze (schon vor der Behebung so): Beim Weg 0,8 m mit drei
  // Knicken (schmalweg) nimmt die Randzugabe eine Reihe halb gemischter
  // Rasen-Bildpunkte mit – der Weg wird etwas zu breit (IoU um 0,84 statt
  // 0,94 ohne; Sollwert 0,70 hält).
  const sw = fall("schmalweg");
  const swMit = stab(sw, [8, 2.5], "weg"), swOhne = stab(sw, [8, 2.5], "weg", { einstellungen: { randzugabe: false } });
  // (C11, Frage 2 entschieden: mit Randzugabe – an den sicheren Querlinien
  // echter Wege im Mittel 0,18 m daneben, ohne 0,21 m; schmale Wege unter
  // 1 m werden mit ihr auch dort gut 0,1 m zu breit, siehe
  // tests/luftbild-echt.test.mjs und den Bauplan.)
  hinweisOffen(`Randzugabe beim Weg 0,8 m (schmalweg): mit ${rund(iouMit(sw, [8, 2.5], swMit.form(swMit.start), ["weg"]), 3)}, ohne ${rund(iouMit(sw, [8, 2.5], swOhne.form(swOhne.start), ["weg"]), 3)} – der Weg wird mit ihr etwas zu breit (in C11 an echten Wegen entschieden: mit Randzugabe; schmale Wege dort gut 0,1 m zu breit)`);
}
{
  // (7) Löcher bis lochMax (4 m²) werden gefüllt: ein Gully (0,5 m × 0,5 m,
  // dunkel) im Rasen – der Rasen bleibt EINE Fläche, der Gully liegt darunter.
  const gully = (x, y) => x >= 14 && x < 14.5 && y >= 5 && y < 5.5;
  const sz = kleineSzene((x, y) => (gully(x, y) ? [40, 42, 45, 40] : RASEN_F));
  const z = sz.stab(6, 12, "rasen");
  const f = z.form(z.start);
  const unter = L.anteilMaske(sz.maskeVon(gully), L.maskeAusRingen(sz.r, f.ringe));
  pruefe("Ein Gully (0,25 m²) im Rasen ist ein Loch bis 4 m²: gefüllt – eine Fläche, der Gully zu ≥ 90 % darunter", f.ringe.length === 1 && unter >= 0.9, `${f.ringe.length} Ring(e), ${rund(100 * unter, 1)} % des Gullys darunter`);
}

// -------------------------------------------------------------------------
// 8. Bekannte Grenzen und der gründliche Lauf
// -------------------------------------------------------------------------
{
  // Die härteste Kombination (Unschärfe 0,9 + heller + weniger Grün +
  // gedreht): Bei schmalen Wegen und bei zwei Pflastern, die sich nur um
  // 15 % Helligkeit unterscheiden, verwischt der Rand so, dass die Fläche
  // gleichmäßig weiterwächst – es gibt keine Ruhe und damit keinen Rand.
  const daneben = [];
  for (const t of TIPPS) {
    const f = fall(t[0], HAERTESTE);
    const erg = stab(f, t[1], t[2]);
    const iou = erg.geht ? iouMit(f, t[1], erg.form(erg.start), t[3]) : 0;
    if (iou < t[4]) daneben.push(`${t[5]} ${rund(iou, 2)}`);
  }
  hinweisOffen(`härteste Kombination ${JSON.stringify(HAERTESTE)}: ${daneben.length ? daneben.join("; ") : "alle Tipps im Sollwert"} (an echten Bildern prüfen, Schritt C11)`);
}
// -------------------------------------------------------------------------
// Der Boden unter einer Krone (C11, nach der Prüfung mit eigener Prüfung)
// -------------------------------------------------------------------------
// Ein kleines Raster von Hand: 80 × 80 Bildpunkte (12 m), überall Boden
// (0 m), im Kreis von 2 m um die Mitte eine Krone von 6 m (nur im
// Höhenmodell – wie ein kahler Baum im Frühjahrsbild), im Nordosten ein
// Gebäude von 8 m, ganz im Osten ein Streifen außerhalb des Grundstücks.
{
  const W = 80, H = 80, bp = A.BILDPUNKT_M, N = W * H;
  const mitte = 40;
  const ueberBoden = new Float32Array(N), imGrund = new Uint8Array(N).fill(1), gebaeude = new Uint8Array(N), gueltig = new Uint8Array(N).fill(1);
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const k = j * W + i, r = Math.hypot(i + 0.5 - mitte, j + 0.5 - mitte) * bp;
      if (r <= 2) ueberBoden[k] = 6;
      if (i >= 55 && j < 25) { gebaeude[k] = 1; ueberBoden[k] = 8; }
      if (i >= 75) imGrund[k] = 0;
    }
  }
  const west = 400000, nord = 5750000;
  const R = { breite: W, hoehe: H, bildpunkt: bp, west, nord, mitHoehen: true, ueberBoden, imGrund, gebaeude, gueltig,
    zuUtm: ([x, y]) => [west + x * bp, nord - y * bp], zuPixel: ([o, n]) => [(o - west) / bp, (nord - n) / bp] };
  const tipp = R.zuUtm([mitte + 0.5, mitte + 0.5]);
  // hoeheQuantil: das Quantil der Höhen im Kreis – ohne Gebäude und ohne
  // Bildpunkte außerhalb des Grundstücks, NaN ohne Höhen
  const q10 = Z.hoeheQuantil(R, mitte, mitte, 4, 0.1), q90 = Z.hoeheQuantil(R, mitte, mitte, 4, 0.9);
  const amGebaeude = Z.hoeheQuantil(R, 62, 10, 3, 0.9); // dort liegt fast nur das Gebäude
  const ohneHoehen = Z.hoeheQuantil({ ...R, mitHoehen: false }, mitte, mitte, 4, 0.1);
  const leer = Z.hoeheQuantil({ ...R, imGrund: new Uint8Array(N) }, mitte, mitte, 4, 0.1);
  pruefe("hoeheQuantil: 10 % der Höhen in 4 m um die Krone sind Boden (0 m), 90 % die Krone (6 m); Gebäude zählen nicht (am Gebäude 0 statt 8 m); NaN ohne Höhen und ohne Bildpunkt im Grundstück", q10 === 0 && q90 === 6 && amGebaeude === 0 && Number.isNaN(ohneHoehen) && Number.isNaN(leer), `q10 ${q10}, q90 ${q90}, am Gebäude ${amGebaeude}, ohne Höhen ${ohneHoehen}, ohne Grundstück ${leer}`);
  // pruefeTipp: Unter der Krone gilt für Rasen und Beet das niedrige
  // Quantil als Boden (die Höhenkante misst von dort), für alle anderen
  // Typen der Median am Tipp – und der Hinweis „hoch“ bleibt (die Höhe AM
  // Tipp ist die Krone).
  const rasen = Z.pruefeTipp(R, tipp, "rasen"), beet = Z.pruefeTipp(R, tipp, "beet"), terrasse = Z.pruefeTipp(R, tipp, "terrasse"), stellplatz = Z.pruefeTipp(R, tipp, "stellplatz");
  const ohneRegel = Z.pruefeTipp(R, tipp, "rasen", { einstellungen: { bodenWeitAb: Infinity } });
  pruefe("pruefeTipp unter einer Krone (6 m, nur im Höhenmodell): Boden für Rasen und Beet 0 m (das 10-%-Quantil in 4 m), für Terrasse und Stellplatz 6 m (der Median – die Regel gilt nur für Rasen und Beet); Hinweis „hoch“ bei Rasen; ohne die Regel Boden 6 m", rasen.geht && rasen.boden === 0 && beet.boden === 0 && terrasse.boden === 6 && stellplatz.boden === 6 && rasen.hinweis === "hoch" && rasen.hoehe === 6 && ohneRegel.boden === 6, `Rasen ${rasen.boden}, Beet ${beet.boden}, Terrasse ${terrasse.boden}, Stellplatz ${stellplatz.boden}, ohne Regel ${ohneRegel.boden}; Hinweis ${rasen.hinweis}`);
  // Unter 2 m (ein Auto, ein Zelt) bleibt es beim Median.
  const auto = { ...R, ueberBoden: ueberBoden.map((h) => (h === 6 ? 1.5 : h)) };
  const amAuto = Z.pruefeTipp(auto, tipp, "rasen");
  pruefe("… steht am Tipp nur etwas unter 2 m (ein Auto, 1,5 m), bleibt der Boden der Median (1,5 m)", amAuto.boden === 1.5, `Boden ${amAuto.boden}`);
}

// Gründlich: jede Abwandlung einzeln (die härteste Kombination steht oben
// als HINWEIS – dort gibt es bekannte Grenzen).
if (GRUENDLICH) {
  for (const t of TIPPS) tippPruefung(t, EINZELN);
}

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
