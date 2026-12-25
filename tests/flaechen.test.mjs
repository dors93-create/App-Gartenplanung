// =========================================================================
// Test des Bausteins src/flaechen.js – ohne Browser, ohne Netz
// -------------------------------------------------------------------------
// Geprüft wird an künstlichen Luftbildern mit bekannter Wahrheit
// (tests/luftbild-kuenstlich.mjs), mit den Sollwerten aus dem Bauplan (3.5
// „Flächen“):
//   - Rasen (Treffer, IoU, Flächenfehler) – im Sommer, im Winter, ohne
//     Infrarot (versetzt, fehlend, anderer Flug), an der Kachelgrenze
//     (Schwellen je Luftbild-Kachel), beim Nachbarn ohne Zaun, unter Kronen
//   - Befestigtes (Treffer, IoU je Fläche, Typ, Flächenfehler): Terrasse und
//     Weg aus demselben Pflaster getrennt, Stellplatz an der Grenze, Kies,
//     Holz, Klinker, Pool (auch in der Terrasse), Erde, Beet und Teich nie
//   - Schatten, kaum Grün (kein Befestigtes), Auto und Zelt nur im
//     Höhenmodell (die Höhe sperrt nie), ohne Höhenmodell (nichts), zu groß
//   - jeder Umriss: höchstens 24 Ecken, ohne Selbstüberschneidung, nicht in
//     Gebäuden, nicht außerhalb, zusammen ≥ 97 % der gefundenen Bildpunkte
//   - das Ergebnis lässt sich so verschneiden, wie die App es tut
//     (Flächenbilanz und Rest-Rasen aus bilanz.js, in Länge/Breite)
//   - die Schwelle nach Otsu, die Jahreszeit, das Format, die Rechenzeit
//   - (C12, Probegarten) die Option „bekannt“: Was die Nutzerin schon
//     eingezeichnet hat, wird nicht noch einmal erkannt – im gezeichneten
//     Beet keine „Terrasse“, der Rasen endet daran, der Weg bleibt, die
//     Schwelle verschiebt sich nicht; ungenau gezeichnet, kleine Buchten
//     und Löcher, ohne „bekannt“ genau wie vorher, Fehler, Rechenzeit
//   - (C12, nach der Prüfung) gezeichnete Beete und Befestigtes: im
//     Winterbild die Kante nach der Farbe nachgezogen (ein Beet über dem
//     Pflaster schneidet es nicht ab, ein zu schmal gezeichnetes lässt keine
//     Erde am Weg), im Sommerbild nimmt das Beet dem Pflaster nichts (ein Weg
//     durchs Beet kommt), gleich gefärbt gilt die gezeichnete Kante, Beete in
//     Terrassen bleiben frei; dazu sich überlappende bekannte Flächen und ein
//     gezeichnetes Gebäude über einem Pool
// Die Abwandlungen (gegen Überanpassung): das Grundbild aller Fälle und für
// testgarten, familie und winter drei Kombinationen, die zusammen jede
// Saat (2–4), Helligkeit ± 15 %, Grün ± 20 %, Unschärfe 0,4 und 0,9 und
// Drehung 17° und 45° enthalten. GRUENDLICH=1 prüft zusätzlich jede
// Abwandlung einzeln und die härteste Kombination (rund 1 Minute).
// Gemessen wird im Raster (je Bildpunkt seine Mitte, 0,15 m) – schnell und
// robust. Nur die Anteile in Gebäuden und außerhalb werden genau gemessen
// (polygon-clipping, mit Rückfall aufs feine Gitter, siehe
// luftbild-kuenstlich.mjs).
// Aufruf: npm test (oder node tests/flaechen.test.mjs)
// =========================================================================

const F = await import(new URL("../src/flaechen.js", import.meta.url).href);
const A = await import(new URL("../src/analysebild.js", import.meta.url).href);
const U = await import(new URL("../src/umriss.js", import.meta.url).href);
const BI = await import(new URL("../src/bilanz.js", import.meta.url).href);
const M = await import(new URL("../src/messen.js", import.meta.url).href);
const L = await import(new URL("./luftbild-kuenstlich.mjs", import.meta.url).href);

let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };
const hinweisOffen = (text) => console.log("HINWEIS (offen) " + text);
const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const rund = (z, n = 2) => Number(z.toFixed(n));
const prozent = (z) => `${rund(100 * z, 1)} %`;
const GRUENDLICH = process.env.GRUENDLICH === "1";
const K = L.KLASSE;

// -------------------------------------------------------------------------
// Rechnen und Bewerten
// -------------------------------------------------------------------------
// Jeder Fall wird je Abwandlung einmal gezeichnet (das kostet die meiste
// Zeit), die Flächen je Fall, Abwandlung und Optionen einmal gesucht.
const bilder = new Map(), ablage = new Map();
function bild(name, ab = {}) {
  const schluessel = `${name}|${JSON.stringify(ab)}`;
  if (!bilder.has(schluessel)) {
    const e = L.eingabe(name, ab);
    bilder.set(schluessel, { e, r: A.analyseRaster(e.bild, { gitter: e.gitter, grundstueck: e.grundstueck, gebaeude: e.gebaeude }) });
  }
  return bilder.get(schluessel);
}
// rechne(fall, abwandlung, weiteres) → { e, r, erg }
function rechne(name, ab = {}, weiteres = {}) {
  const schluessel = `${name}|${JSON.stringify(ab)}|${JSON.stringify(weiteres)}`;
  if (!ablage.has(schluessel)) {
    const { e, r } = bild(name, ab);
    const erg = F.erkenneFlaechen(r, { jahreszeit: F.jahreszeitVon(e.flug.datum), flug: e.flug, grundstueck: e.grundstueck, gebaeude: e.gebaeude, mitMasken: true, ...weiteres });
    ablage.set(schluessel, { e, r, erg });
  }
  return ablage.get(schluessel);
}
const alleFunde = (erg) => [...erg.rasen, ...erg.befestigt, ...erg.pools];
const FAMILIE = { rasen: "rasen", terrasse: "befestigt", weg: "befestigt", stellplatz: "befestigt", pool: "pool" };
const MIN_M2 = { rasen: 4, befestigt: 2, pool: 4 };

// Die Wahrheit im Raster: je Familie die wahren Flächen (gleichnamige
// Stücke, die sich berühren, sind eine; bei Befestigtem gehört ein Pool in
// der Fläche zu ihr – im Plan liegt der Pool oben, die Terrasse geht darunter
// durch). Rückgabe je Familie: { objekte: [{ name, typ, stoff, maske, zahl,
// flaeche }], maske, flaeche }.
function wahrheitImRaster(e, r) {
  const N = r.breite * r.hoehe, klasse = e.wahrheit.klasse;
  const aus = {};
  for (const fam of ["rasen", "befestigt", "pool"]) {
    const jeName = new Map();
    for (const f of e.wahrheit.flaechen) {
      if (!f.typ || FAMILIE[f.typ] !== fam) continue;
      const m = L.maskeAusRingen(r, [f.ring]);
      let flaeche = f.flaeche;
      for (const loch of f.loecher) {
        const lm = L.maskeAusRingen(r, [loch]);
        let n = 0, pool = 0;
        for (let k = 0; k < N; k++) if (lm[k]) { n++; if (klasse[k] === K.pool) pool++; }
        if (fam === "befestigt" && n && pool >= 0.5 * n) flaeche += U.ringFlaeche(loch); // Pool: gehört dazu
        else for (let k = 0; k < N; k++) if (lm[k]) m[k] = 0;
      }
      const alt = jeName.get(f.name);
      if (alt) { for (let k = 0; k < N; k++) if (m[k]) alt.maske[k] = 1; alt.flaeche += flaeche; }
      else jeName.set(f.name, { name: f.name, typ: f.typ, stoff: f.stoff, maske: m, flaeche });
    }
    // gleichnamige Stücke, die sich nicht berühren, getrennt zählen
    const objekte = [];
    for (const o of jeName.values()) {
      const g = F.gebiete(o.maske, r.breite, r.hoehe);
      if (g.zahl <= 1) { objekte.push({ ...o, zahl: o.maske.reduce((s, v) => s + v, 0) }); continue; }
      const gesamt = o.maske.reduce((s, v) => s + v, 0);
      for (let nr = 0; nr < g.zahl; nr++) {
        const m = new Uint8Array(N);
        let z = 0;
        for (let k = 0; k < N; k++) if (g.nummer[k] === nr) { m[k] = 1; z++; }
        objekte.push({ ...o, maske: m, zahl: z, flaeche: (o.flaeche * z) / gesamt });
      }
    }
    const maske = new Uint8Array(N);
    for (const o of objekte) for (let k = 0; k < N; k++) if (o.maske[k]) maske[k] = 1;
    aus[fam] = { objekte, maske, flaeche: objekte.reduce((s, o) => s + o.flaeche, 0) };
  }
  return aus;
}

// bewerte({ e, r, erg }) → je Familie { wahre, treffer, trefferquote, iou,
// flaechenfehler, typRichtig, jeObjekt: [{ name, typ, stoff, flaeche, iou,
// treffer, typen, funde }] }, dazu fehlalarme und die Masken der Funde.
function bewerte({ e, r, erg }) {
  const N = r.breite * r.hoehe;
  const W = wahrheitImRaster(e, r);
  const funde = alleFunde(erg).map((f) => ({ ...f, maske: L.maskeAusRingen(r, [f.ring]) }));
  const jeFamilie = {}, fehlalarme = [];
  for (const fam of ["rasen", "befestigt", "pool"]) {
    const meine = funde.filter((f) => FAMILIE[f.typ] === fam);
    const alle = new Uint8Array(N);
    for (const f of meine) for (let k = 0; k < N; k++) if (f.maske[k]) alle[k] = 1;
    const jeObjekt = [];
    let wahre = 0, treffer = 0, typRichtig = 0;
    for (const o of W[fam].objekte) {
      if (o.flaeche < MIN_M2[fam]) continue;
      wahre++;
      // die Funde, die überwiegend auf dieser Fläche liegen, zusammen
      // (geteilte Teile zählen zusammen; ein Weg, der an die Terrasse
      // stößt, gehört nicht zur Terrasse)
      const beruehrt = [];
      for (const f of meine) {
        let n = 0, z = 0;
        for (let k = 0; k < N; k++) if (f.maske[k]) { z++; if (o.maske[k]) n++; }
        if (n && n >= 0.5 * z) beruehrt.push({ f, n });
      }
      const vereint = new Uint8Array(N);
      for (const { f } of beruehrt) for (let k = 0; k < N; k++) if (f.maske[k]) vereint[k] = 1;
      const iou = L.iouMasken(vereint, o.maske);
      const hit = beruehrt.length > 0 && iou >= 0.5;
      const groesster = beruehrt.length ? beruehrt.reduce((a, b) => (b.n > a.n ? b : a)).f : null;
      if (hit) { treffer++; if (groesster.typ === o.typ) typRichtig++; }
      jeObjekt.push({ name: o.name, typ: o.typ, stoff: o.stoff, flaeche: o.flaeche, iou, treffer: hit, typ_: groesster && groesster.typ, funde: beruehrt.map((b) => b.f), maske: o.maske });
    }
    const summe = meine.reduce((s, f) => s + f.flaeche, 0);
    jeFamilie[fam] = {
      wahre, treffer, trefferquote: wahre ? treffer / wahre : null,
      iou: L.iouMasken(alle, W[fam].maske),
      flaechenfehler: W[fam].flaeche > 0 ? Math.abs(summe - W[fam].flaeche) / W[fam].flaeche : null,
      verhaeltnis: W[fam].flaeche > 0 ? summe / W[fam].flaeche : null,
      typRichtig: treffer ? typRichtig / treffer : null,
      jeObjekt, maske: alle, wahrMaske: W[fam].maske,
    };
    for (const f of meine) if (L.anteilMaske(f.maske, W[fam].maske) < 0.5) fehlalarme.push(f);
  }
  return { jeFamilie, fehlalarme, funde };
}

// Anteil eines Funds in Gebäuden oder außerhalb des Grundstücks (genau).
const imVerbotenen = (e, fund) => (1 - L.anteilIn([fund.ring], e.grundstueck.map((g) => [g]))) + (e.gebaeude.length ? L.anteilIn([fund.ring], e.gebaeude.map((g) => [g])) : 0);

// Sammelprüfung über mehrere Abwandlungen: pruefung(b, fall) → { ok, text }
function sollwert(name, faelle, abwandlungen, pruefung) {
  const fehler = [], werte = [];
  for (const fall of faelle) {
    for (const ab of abwandlungen) {
      const x = rechne(fall, ab);
      const erg = pruefung(x, bewertungVon(x), fall);
      werte.push(erg.text);
      if (!erg.ok) fehler.push(`${fall} ${JSON.stringify(ab)}: ${erg.text}`);
    }
  }
  pruefe(name, fehler.length === 0, fehler.length ? "verfehlt: " + fehler.join("; ") : werte.join(" · "));
}
const bewertungen = new Map();
function bewertungVon(x) {
  if (!bewertungen.has(x)) bewertungen.set(x, bewerte(x));
  return bewertungen.get(x);
}

const KOMBI = [
  {},
  { saat: 2, hell: 0.15, unschaerfe: 0.9 },
  { saat: 3, hell: -0.15, gruen: 0.2, drehung: 17 },
  { saat: 4, gruen: -0.2, unschaerfe: 0.4, drehung: 45 },
];
const HAERTESTE = { saat: 5, hell: 0.15, gruen: -0.2, drehung: 17, unschaerfe: 0.9 };
const EINZELN = [{ saat: 2 }, { saat: 3 }, { hell: 0.15 }, { hell: -0.15 }, { gruen: 0.2 }, { gruen: -0.2 }, { unschaerfe: 0.4 }, { unschaerfe: 0.9 }, { drehung: 17 }, { drehung: 45 }];
const ABW = GRUENDLICH ? [...KOMBI, ...EINZELN, HAERTESTE] : KOMBI;

// -------------------------------------------------------------------------
// 1. Kleine Bausteine
// -------------------------------------------------------------------------
{
  pruefe("Jahreszeit: Juni Sommer, März Winter, ohne oder kaputtes Datum unbekannt", F.jahreszeitVon("2025-06-18") === "sommer" && F.jahreszeitVon("2026-03-05") === "winter" && F.jahreszeitVon("2025-09-30") === "sommer" && F.jahreszeitVon("2025-10-01") === "winter" && F.jahreszeitVon(null) === "unbekannt" && F.jahreszeitVon("2026-13-01") === "unbekannt" && F.jahreszeitVon("05.03.2026") === "unbekannt");
  // Otsu: zwei klare Gruppen und eine einzige
  // (gleichmäßig verteilt in ± 0,02 um 0,02 und 0,35; die eine Gruppe
  // glockenförmig – Summe dreier gleichverteilter Zahlen – wie echtes Grün)
  const zwei = new Float32Array(2000), eine = new Float32Array(2000), alle = new Uint8Array(2000).fill(1);
  const zz = (i, a) => ((i * a) % 1000) / 1000 - 0.5;
  for (let i = 0; i < 2000; i++) { zwei[i] = (i % 2 ? 0.35 : 0.02) + 0.04 * zz(i, 7919); eine[i] = 0.3 + 0.1 * (zz(i, 7919) + zz(i, 104729) + zz(i, 1299709)); }
  const o2 = F.schwelleNachOtsu(zwei, alle), o1 = F.schwelleNachOtsu(eine, alle);
  pruefe("Otsu: zwei Gruppen (um 0,02 und um 0,35) – die Schwelle trennt sie, Trennschärfe über 0,9", o2.schwelle >= 0.04 && o2.schwelle <= 0.33 && o2.trennschaerfe > 0.9, `Schwelle ${rund(o2.schwelle, 3)}, η ${rund(o2.trennschaerfe, 3)}`);
  pruefe("Otsu: eine einzige (glockenförmige) Gruppe – Trennschärfe unter trennschaerfeMin, dann gilt die feste Schwelle", o1.trennschaerfe < F.STANDARD.trennschaerfeMin, `η ${rund(o1.trennschaerfe, 3)}`);
  pruefe("Otsu: ohne Werte keine Schwelle", Number.isNaN(F.schwelleNachOtsu(new Float32Array(3), new Uint8Array(3)).schwelle));
  // Abstände (genau) und größter Wert im Umkreis
  const orte = new Uint8Array(25); orte[12] = 1;
  const d2 = F.abstandsQuadrate(orte, 5, 5);
  pruefe("Abstände: quadrierte Abstände zur Mitte eines 5 × 5-Rasters (Ecke 8, Rand 4)", d2[0] === 8 && d2[2] === 4 && d2[12] === 0);
  // 5 in der Mitte der linken Spalte: in 3 × 3 sehen ihn die beiden linken
  // Spalten, die rechte nicht; die unbekannte Höhe zählt nicht
  const werte = Float32Array.from([0, 0, 0, 5, 0, 0, 0, NaN, 0]);
  const mx = F.maxImUmkreis(werte, 3, 3, 1);
  pruefe("Größter Wert im Umkreis (3 × 3, unbekannte Höhen zählen nicht)", [...mx].join() === "5,5,0,5,5,0,5,5,0", [...mx].join());
}

// -------------------------------------------------------------------------
// 2. Rasen
// -------------------------------------------------------------------------
sollwert("Rasen im Sommer: jede wahre Rasenfläche ab 4 m² getroffen, IoU ≥ 0,90, Flächenfehler ≤ 5 %", ["testgarten", "familie"], ABW, (x, b) => {
  const r = b.jeFamilie.rasen;
  return { ok: r.trefferquote === 1 && r.iou >= 0.9 && r.flaechenfehler <= 0.05, text: `${r.treffer}/${r.wahre}, IoU ${rund(r.iou, 3)}, Fehler ${prozent(r.flaechenfehler)}` };
});
sollwert("Rasen im Sommer (reihenhaus, loch, nachbar): ebenso", ["reihenhaus", "loch", "nachbar"], [{}], (x, b) => {
  const r = b.jeFamilie.rasen;
  return { ok: r.trefferquote === 1 && r.iou >= 0.9 && r.flaechenfehler <= 0.05, text: `${r.treffer}/${r.wahre}, IoU ${rund(r.iou, 3)}, Fehler ${prozent(r.flaechenfehler)}` };
});
sollwert("Rasen im Sommer: mindestens ein sicherer Rasen (Sicherheit ≥ 0,6 – Kandidat für Runde 1, die Runde selbst legt flaechenvorschlaege.js fest)", ["testgarten", "familie", "reihenhaus", "loch", "nachbar"], [{}], (x) => {
  const best = Math.max(0, ...x.erg.rasen.map((f) => f.sicherheit));
  return { ok: best >= 0.6, text: `höchste ${best}` };
});
sollwert("Rasen im Winterbild (winter, März): IoU ≥ 0,80, Flächenfehler ≤ 10 %, nicht „kaum Grün“", ["winter"], ABW, (x, b) => {
  const r = b.jeFamilie.rasen;
  return { ok: r.iou >= 0.8 && r.flaechenfehler <= 0.1 && !x.erg.hinweise.includes("kaum-gruen"), text: `IoU ${rund(r.iou, 3)}, Fehler ${prozent(r.flaechenfehler)}` };
});
sollwert("Rasen ohne Infrarot (versatz: deckt nicht · ohneCir: fehlt · andererFlug: anderer Flug): ohne Infrarot gerechnet (Hinweis), IoU ≥ 0,75, zusammen ≤ 1,15 × Wahrheit", ["versatz", "ohneCir", "andererFlug"], [{}], (x, b, fall) => {
  const r = b.jeFamilie.rasen;
  const ohne = !x.r.mitInfrarot && x.erg.hinweise.includes("ohne-infrarot") && (fall === "ohneCir" ? x.e.bild.cir === null : x.e.bild.decken.decken === false);
  return { ok: ohne && r.iou >= 0.75 && r.verhaeltnis <= 1.15, text: `IoU ${rund(r.iou, 3)}, ${rund(r.verhaeltnis, 3)} × Wahrheit` };
});
{
  // Kachelgrenze: Westen Winter, Osten Sommer – eine Schwelle je Kachel
  const x = rechne("kachelgrenze");
  const b = bewertungVon(x);
  const zonen = x.erg.schwelle.zonen || [];
  pruefe("Kachelgrenze: das Luftbild ist nicht einheitlich – je Kachel eine eigene Schwelle (eine Winter-, eine Sommerkachel)", x.e.flug.einheitlich === false && zonen.length === 2 && zonen.some((z) => z.jahreszeit === "winter") && zonen.some((z) => z.jahreszeit === "sommer") && zonen[0].wert !== zonen[1].wert, zonen.map((z) => `${z.kachel} ${z.jahreszeit} ${rund(z.wert, 3)}`).join(", "));
  const eine = rechne("kachelgrenze", {}, { flug: null });
  const bEine = bewertungVon(eine);
  pruefe("Kachelgrenze: Rasen IoU ≥ 0,90 (mit einer Schwelle für alles wäre der Winterrasen zu Pflaster geworden)", b.jeFamilie.rasen.iou >= 0.9 && bEine.jeFamilie.rasen.iou < b.jeFamilie.rasen.iou, `je Kachel ${rund(b.jeFamilie.rasen.iou, 3)}, eine Schwelle ${rund(bEine.jeFamilie.rasen.iou, 3)}`);
}
{
  // Kronen über dem Rasen: darunter geht der Rasen weiter (loch: Krone r 3 m)
  const x = rechne("loch");
  const krone = L.maskeAusRingen(x.r, [kreis(x.e.szene.zuUtm([5, 15]), 2.5)]);
  const unter = L.anteilMaske(krone, bewertungVon(x).jeFamilie.rasen.maske);
  const merkmal = x.erg.rasen.some((f) => f.merkmale.includes("unter-baum"));
  pruefe("Krone über dem Rasen (loch): der Rasen geht darunter weiter (≥ 90 % der Krone), Merkmal „unter-baum“", unter >= 0.9 && merkmal, `${prozent(unter)} der Krone unter Rasen`);
  // Das bepflanzte Beet (3 × 2 m, 0,5 m hoch, mit Lücken aus Erde): Der Rasen
  // wird um es herum geteilt (Bauplan 3.3 „loch: Teilen“). Seine Mitte liegt
  // unter keinem Rasen; der äußere halbe Meter sieht im weichgezeichneten
  // Höhenmodell flach aus (unter 0,3 m) und grün – er gehört zum Rasen
  // (bekannte Grenze, siehe Bericht).
  const mitte = L.maskeAusRingen(x.r, [rechteckUtm(x.e, 9.2, 9.6, 10.8, 10.4)]);
  const unterRasen = L.anteilMaske(mitte, bewertungVon(x).jeFamilie.rasen.maske);
  pruefe("Bepflanztes Beet im Rasen (loch, 6 m²): seine Mitte liegt unter keinem Rasen (≤ 10 %), der Rasen ist darum geteilt, kein Vorschlag auf dem Beet", unterRasen <= 0.1 && x.erg.rasen.length >= 2 && x.erg.befestigt.length === 0, `${prozent(unterRasen)} der Beetmitte unter Rasen, ${x.erg.rasen.length} Rasenteile`);
}
{
  // nachbar: der Rasen geht beim Nachbarn ohne Zaun weiter
  const x = rechne("nachbar");
  const draussen = Math.max(0, ...x.erg.rasen.map((f) => 1 - L.anteilIn([f.ring], x.e.grundstueck.map((g) => [g]))));
  pruefe("nachbar: kein Rasen-Vorschlag reicht über die Grundstücksgrenze (höchstens 0,5 %)", draussen <= 0.005, `${prozent(draussen)}`);
}

// -------------------------------------------------------------------------
// 3. Befestigtes und Pools
// -------------------------------------------------------------------------
// je Treffer: IoU ≥ 0,80 ab 6 m², ≥ 0,65 darunter, Wege ≥ 0,70 (Wege ab 0,8 m Breite)
function befestigtOk(b) {
  const f = b.jeFamilie.befestigt;
  const schlecht = f.jeObjekt.filter((o) => o.treffer && o.iou < (o.typ === "weg" ? 0.7 : o.flaeche >= 6 ? 0.8 : 0.65));
  return { ok: f.trefferquote >= 0.9 && schlecht.length === 0 && f.typRichtig >= 0.8 && f.flaechenfehler <= 0.1, text: `${f.treffer}/${f.wahre}, Typ ${prozent(f.typRichtig || 0)}, Fehler ${prozent(f.flaechenfehler)}${schlecht.length ? ", IoU zu klein: " + schlecht.map((o) => `${o.name} ${rund(o.iou, 2)}`).join(", ") : ""}` };
}
sollwert("Befestigt im Sommer: Treffer ≥ 90 %, IoU je Fläche ≥ 0,80 (ab 6 m²) / ≥ 0,65 / Wege ≥ 0,70, Typ richtig ≥ 80 %, Flächenfehler ≤ 10 %", ["testgarten", "familie"], ABW, (x, b) => befestigtOk(b));
sollwert("Befestigt im Sommer (reihenhaus: schmale Formen, Weg 0,9 m): ebenso", ["reihenhaus"], [{}], (x, b) => befestigtOk(b));
{
  const x = rechne("testgarten");
  const b = bewertungVon(x).jeFamilie.befestigt;
  const terr = b.jeObjekt.find((o) => o.name === "terrasse"), weg = b.jeObjekt.find((o) => o.name === "weg"), kies = b.jeObjekt.find((o) => o.name === "kies");
  const tFund = terr.funde.find((f) => f.typ === "terrasse"), wFund = weg.funde.find((f) => f.typ === "weg");
  const iouT = tFund ? L.iouMasken(tFund.maske, terr.maske) : 0, iouW = wFund ? L.iouMasken(wFund.maske, weg.maske) : 0;
  pruefe("Terrasse mit Weg aus DEMSELBEN Pflaster (testgarten): zwei Vorschläge – Terrasse (am Haus) und Weg, je IoU ≥ 0,75", tFund && wFund && tFund !== wFund && tFund.merkmale.includes("am-haus") && iouT >= 0.75 && iouW >= 0.75, `Terrasse ${rund(iouT, 3)}, Weg ${rund(iouW, 3)}`);
  const kFund = kies.funde[0];
  pruefe("Kies 3 × 4 m (testgarten) ist kein Weg: eine Terrasse mit Merkmal „kies“, IoU ≥ 0,70", kFund && kFund.typ === "terrasse" && kFund.merkmale.includes("kies") && kies.iou >= 0.7, kFund ? `${kFund.typ} [${kFund.merkmale}], IoU ${rund(kies.iou, 3)}` : "nicht gefunden");
  const st = b.jeObjekt.find((o) => o.name === "stellplatz");
  pruefe("Stellplatz aus Asphalt an der Grenze (testgarten): Typ Stellplatz, Merkmal „an-grenze“", st.typ_ === "stellplatz" && st.funde.some((f) => f.merkmale.includes("an-grenze")));
}
{
  const x = rechne("familie");
  const b = bewertungVon(x).jeFamilie.befestigt;
  const nach = (stoff) => b.jeObjekt.filter((o) => o.stoff === stoff);
  const kies = nach("kies")[0], holz = nach("holz")[0], klinker = nach("klinker")[0];
  pruefe("familie: Kies IoU ≥ 0,70 mit Merkmal „kies“, Holzterrasse IoU ≥ 0,75, Klinkerweg (L-Form) IoU ≥ 0,75 und Typ Weg", kies.iou >= 0.7 && kies.funde.some((f) => f.merkmale.includes("kies")) && holz.iou >= 0.75 && klinker.iou >= 0.75 && klinker.typ_ === "weg", `Kies ${rund(kies.iou, 3)}, Holz ${rund(holz.iou, 3)}, Klinker ${rund(klinker.iou, 3)} (${klinker.typ_})`);
  const st = b.jeObjekt.find((o) => o.name === "stellplatz");
  pruefe("familie: Stellplatz an der Straße neben der Garage – Typ Stellplatz, an der Grenze", st && st.typ_ === "stellplatz" && st.funde.some((f) => f.merkmale.includes("an-grenze")), st ? `${st.typ_}, IoU ${rund(st.iou, 3)}` : "");
  // Pool in der Terrasse: Typ Pool, und die Terrasse geht darunter durch
  const pool = bewertungVon(x).jeFamilie.pool.jeObjekt[0];
  const terrFund = b.jeObjekt.find((o) => o.name === "terrasse").funde.find((f) => f.typ === "terrasse");
  const unter = terrFund ? L.anteilMaske(pool.maske, terrFund.maske) : 0;
  pruefe("familie: Pool in der Terrasse – Typ Pool, IoU ≥ 0,85; die Terrasse ohne Loch (≥ 90 % des Pools unter ihr)", pool.typ_ === "pool" && pool.iou >= 0.85 && unter >= 0.9, `Pool IoU ${rund(pool.iou, 3)}, ${prozent(unter)} unter der Terrasse`);
}
{
  const x = rechne("reihenhaus");
  const terr = bewertungVon(x).jeFamilie.befestigt.jeObjekt.find((o) => o.name === "terrasse");
  pruefe("reihenhaus: die Terrasse über die ganze Breite hinter dem Haus ist eine Terrasse (am Haus), kein Stellplatz", terr && terr.typ_ === "terrasse" && terr.funde.some((f) => f.merkmale.includes("am-haus")), terr ? `${terr.typ_}, IoU ${rund(terr.iou, 3)}` : "");
}
sollwert("Pools (familie, testgarten, teich): IoU ≥ 0,85, Typ Pool", ["familie", "testgarten", "teich"], [{}], (x, b) => {
  const p = b.jeFamilie.pool;
  const schlecht = p.jeObjekt.filter((o) => !o.treffer || o.iou < 0.85 || o.typ_ !== "pool");
  return { ok: p.wahre > 0 && schlecht.length === 0, text: p.jeObjekt.map((o) => `IoU ${rund(o.iou, 3)}`).join(", ") };
});
sollwert("Pools in den Abwandlungen (familie, testgarten): IoU ≥ 0,85", ["familie", "testgarten"], ABW.slice(1), (x, b) => {
  const p = b.jeFamilie.pool;
  return { ok: p.jeObjekt.every((o) => o.iou >= 0.85), text: p.jeObjekt.map((o) => rund(o.iou, 3)).join(", ") };
});
sollwert("Erde, Beet und Teich werden nie vorgeschlagen: kein Vorschlag liegt zu mehr als 20 % darauf", ["familie", "testgarten", "teich", "schmalweg", "loch"], [{}], (x, b) => {
  const nicht = new Uint8Array(x.r.breite * x.r.hoehe);
  for (let k = 0; k < nicht.length; k++) if (x.e.wahrheit.klasse[k] === K.nicht) nicht[k] = 1;
  const schlimmster = Math.max(0, ...b.funde.map((f) => L.anteilMaske(f.maske, nicht)));
  return { ok: schlimmster <= 0.2, text: `höchstens ${prozent(schlimmster)}` };
});
{
  const x = rechne("teich");
  const teich = L.maskeAusRingen(x.r, [kreis(x.e.szene.zuUtm([14, 13]), 2.2)]);
  pruefe("teich: der dunkle Teich ist weder Pool noch Pflaster (kein Vorschlag liegt darauf)", bewertungVon(x).funde.every((f) => L.anteilMaske(teich, f.maske) < 0.05) && x.erg.pools.length === 1, `${x.erg.pools.length} Pool(s)`);
}

// -------------------------------------------------------------------------
// 4. Schatten, kaum Grün, Höhenmodell
// -------------------------------------------------------------------------
{
  const schattenRasen = (x, b) => {
    const N = x.r.breite * x.r.hoehe, m = new Uint8Array(N);
    let n = 0;
    for (let k = 0; k < N; k++) if (x.e.schatten[k] && x.r.imGrund[k] && x.e.wahrheit.klasse[k] === K.rasen) { m[k] = 1; n++; }
    return { anteil: n ? L.anteilMaske(m, b.jeFamilie.rasen.maske) : 1, m2: n * 0.0225 };
  };
  sollwert("Schatten im Sommer (familie, reihenhaus): ≥ 80 % des beschatteten Rasens liegt in Rasen-Vorschlägen", ["familie", "reihenhaus"], [{}], (x, b) => {
    const s = schattenRasen(x, b);
    return { ok: s.anteil >= 0.8, text: `${prozent(s.anteil)} von ${rund(s.m2, 1)} m²` };
  });
  // (ohne den Saum von einem Bildpunkt an der wahren Grenze: Dort ist jeder
  // Bildpunkt halb das eine, halb das andere – an der 7 m langen Kante einer
  // 3 m tiefen Terrasse wären das schon 6 %)
  sollwert("Schatten auf Rasen oder Erde ist nie befestigt: höchstens 5 % jedes befestigten Vorschlags (familie, reihenhaus, winter; ohne den Saum an der Grenze)", ["familie", "reihenhaus", "winter"], [{}], (x, b) => {
    const N = x.r.breite * x.r.hoehe, W = x.r.breite, m = new Uint8Array(N), kl = x.e.wahrheit.klasse;
    const gruenErde = (k) => kl[k] === K.rasen || kl[k] === K.nicht;
    for (let k = W; k < N - W; k++) if (x.e.schatten[k] && gruenErde(k) && gruenErde(k - 1) && gruenErde(k + 1) && gruenErde(k - W) && gruenErde(k + W)) m[k] = 1;
    const schlimmster = Math.max(0, ...b.funde.filter((f) => FAMILIE[f.typ] === "befestigt").map((f) => L.anteilMaske(f.maske, m)));
    return { ok: schlimmster <= 0.05, text: `höchstens ${prozent(schlimmster)}` };
  });
}
{
  const x = rechne("kahl");
  pruefe("Kaum Grün (kahl, Februar): Hinweis „kaum-gruen“, keine befestigten Flächen – der Pool bleibt (er hängt nicht am Grün)", x.erg.hinweise.includes("kaum-gruen") && x.erg.befestigt.length === 0 && x.erg.pools.length === 1, `Hinweise ${x.erg.hinweise.join(", ")}; ${x.erg.rasen.length} Rasen, ${x.erg.befestigt.length} befestigt, ${x.erg.pools.length} Pool`);
  const w = rechne("winter");
  pruefe("Winterbild mit Grün (winter, März): nicht „kaum Grün“ – Wege und Plätze werden gesucht", !w.erg.hinweise.includes("kaum-gruen") && w.erg.befestigt.length >= 4, `${w.erg.befestigt.length} befestigt`);
}

// -------------------------------------------------------------------------
// Nach der Prüfung von C11: Grün nach Abzug des Dunkelwerts, zwei Gruppen
// unter der Trennschärfe, der Rückfall im April – und die Falle aus Roxel
// -------------------------------------------------------------------------
{
  // gruenNachAbzug an einzelnen Bildpunkten (Dunkelwerte Rot 10, Infrarot
  // 21 – gemessen in Roxel)
  const roh = (r, nir) => ({ mitInfrarot: true, r: Uint8Array.from([r]), nir: Uint8Array.from([nir]), dunkel: { r: 10, nir: 21 } });
  const D = (x) => F.dunkelFuer(x);
  const pflasterSchatten = roh(24, 30), rasenSchatten = roh(20, 113), dunkelster = roh(11, 24), sonne = roh(80, 175);
  pruefe("gruenNachAbzug: Pflaster im tiefen Winterschatten (Rot 24, Infrarot 30: NDVI 0,11, nach Abzug −0,22) ist kein Grün; Rasen im Schatten (Rot 20, Infrarot 113) und in der Sonne schon; ganz am Dunkelwert (Rot 11, Infrarot 24: NDVI 0,37) zu dunkel, um es zu beurteilen", !F.gruenNachAbzug(pflasterSchatten, 0, D(pflasterSchatten)) && F.gruenNachAbzug(rasenSchatten, 0, D(rasenSchatten)) && F.gruenNachAbzug(sonne, 0, D(sonne)) && !F.gruenNachAbzug(dunkelster, 0, D(dunkelster)));
  // Dunst hebt alle Kanäle um gleich viel – Bildpunkt und Dunkelwert
  const dunst = (x, d) => ({ ...x, r: x.r.map((v) => v + d), nir: x.nir.map((v) => v + d), dunkel: { r: x.dunkel.r + d, nir: x.dunkel.nir + d } });
  pruefe("… dasselbe mit 15 Stufen Dunst (der Abstand zum Dunkelwert bleibt): Pflaster im Schatten kein Grün, Rasen im Schatten Grün", !F.gruenNachAbzug(dunst(pflasterSchatten, 15), 0, D(dunst(pflasterSchatten, 15))) && F.gruenNachAbzug(dunst(rasenSchatten, 15), 0, D(dunst(rasenSchatten, 15))));
  const ohneIR = { mitInfrarot: false, r: Uint8Array.from([24]), nir: null };
  const hell = { mitInfrarot: true, r: Uint8Array.from([80]), nir: Uint8Array.from([175]), dunkel: { r: 150, nir: 190 } };
  pruefe("… ohne Infrarot gilt die Regel nicht (dunkelFuer null, immer Grün); ein Dunkelwert über 60 (ein Ausschnitt ohne Schatten) zählt nur bis 60", F.dunkelFuer(ohneIR) === null && F.gruenNachAbzug(ohneIR, 0, null) && F.dunkelFuer(hell).nir === 60 && F.dunkelFuer(hell).r === 60 && F.gruenNachAbzug(hell, 0, F.dunkelFuer(hell)));
  // Zwei Gruppen unter der Trennschärfe
  const SW = F.STANDARD.schwelle.ndvi;
  const gruppen = (unten, oben, anteilOben) => ({ gruppen: { unten, oben, anteilOben } });
  pruefe("wieGruenUndNichtGruen: Rasen und Pflaster wie in Coesfeld (unten 0,04, oben 0,24, 23 % grün) – ja; eine Gruppe Rasen in zwei Hälften (0,36/0,38) – nein; nichts Grünes wie in Roxel (−0,22/−0,05) – nein; ein winziges Pflasterstück (2 %) – nein", F.wieGruenUndNichtGruen(gruppen(0.04, 0.24, 0.23), SW) && !F.wieGruenUndNichtGruen(gruppen(0.36, 0.38, 0.5), SW) && !F.wieGruenUndNichtGruen(gruppen(-0.22, -0.05, 0.4), SW) && !F.wieGruenUndNichtGruen(gruppen(0.02, 0.37, 0.98), SW) && !F.wieGruenUndNichtGruen({}, SW));
  // Otsu liefert die Gruppen mit: zwei Gruppen um 0,02 und 0,35
  const zwei = new Float32Array(1000), alle = new Uint8Array(1000).fill(1);
  for (let i = 0; i < 1000; i++) zwei[i] = i % 4 ? 0.02 + 0.0001 * (i % 7) : 0.35 + 0.0001 * (i % 5);
  const o = F.schwelleNachOtsu(zwei, alle);
  pruefe("schwelleNachOtsu gibt die Mittel der beiden Gruppen und den Anteil der oberen an (0,02 / 0,35 / 25 %)", Math.abs(o.gruppen.unten - 0.02) < 0.01 && Math.abs(o.gruppen.oben - 0.35) < 0.01 && Math.abs(o.gruppen.anteilOben - 0.25) < 0.01, JSON.stringify(o.gruppen));
  // Der Rückfall im April und Oktober: die Schwelle des Sommers, nicht die
  // des Winters (kahl – eine Gruppe – mit einem Flugdatum im April)
  const april = rechne("kahl", {}, { flug: { datum: "2026-04-10" } });
  const februar = rechne("kahl");
  pruefe("Rückfall (eine Gruppe, fest): im April und Oktober die Schwelle des Sommers (0,15), im Februar die des Winters (0,07)", april.erg.schwelle.fest && april.erg.schwelle.wert === SW.fest && februar.erg.schwelle.fest && februar.erg.schwelle.wert === SW.festWinter && rechne("kahl", {}, { flug: { datum: "2025-10-20" } }).erg.schwelle.wert === SW.fest, `April ${april.erg.schwelle.wert}, Februar ${februar.erg.schwelle.wert}`);
}
{
  // Die Falle aus Roxel (Winterbild vom Februar), nachgestellt am Fall
  // „kahl“: Im tiefen Winterschatten fällt Rot fast auf den Dunkelwert, und
  // der NDVI steigt – hier auf 0,37 (Rot 12, Infrarot 26; Grün 26 und Blau
  // 40 wie das bläuliche Pflaster im Roxeler Schatten). Davor schützen
  // zwei Regeln, jede für sich: „kaum Grün → nur in der Sonne“
  // (kaumGruenNurSonne) und „Grün nach Abzug des Dunkelwerts“
  // (rasenInfrarot). Ohne beide wird der Schatten Rasen.
  const e = L.eingabe("kahl");
  const rgb = { ...e.bild.rgb, rgba: new Uint8ClampedArray(e.bild.rgb.rgba) }, cir = { ...e.bild.cir, rgba: new Uint8ClampedArray(e.bild.cir.rgba) };
  let zahl = 0;
  for (let q = 0; q < rgb.rgba.length; q += 4) {
    if (rgb.rgba[q] + rgb.rgba[q + 1] + rgb.rgba[q + 2] >= 3 * A.HELL_SCHATTEN) continue;
    rgb.rgba[q] = 12; rgb.rgba[q + 1] = 26; rgb.rgba[q + 2] = 40;
    cir.rgba[q] = 26; cir.rgba[q + 1] = 12; cir.rgba[q + 2] = 26; // Infrarot-Grün/-Blau = Farb-Rot/-Grün (die Bilder decken sich)
    zahl++;
  }
  const bild = { ...e.bild, rgb, cir, decken: A.deckenSich(rgb, cir) };
  const r = A.analyseRaster(bild, { gitter: e.gitter, grundstueck: e.grundstueck, gebaeude: e.gebaeude });
  const lauf = (einstellungen) => F.erkenneFlaechen(r, { jahreszeit: "winter", flug: e.flug, grundstueck: e.grundstueck, gebaeude: e.gebaeude, einstellungen });
  const flaecheRasen = (erg) => Math.round(erg.rasen.reduce((s, f) => s + f.flaeche, 0));
  const beide = lauf({}), nurSonne = lauf({ rasenInfrarot: { abzugMin: -2, signalMin: 0 } }), nurAbzug = lauf({ kaumGruenNurSonne: false }), keine = lauf({ kaumGruenNurSonne: false, rasenInfrarot: { abzugMin: -2, signalMin: 0 } });
  pruefe(`Winterschatten mit hohem NDVI (kahl, ${zahl} Bildpunkte im Schatten auf Rot 12, Grün 26, Blau 40, Infrarot 26): kein Rasen – mit beiden Regeln, mit jeder allein; ohne beide wird der Schatten Rasen`, beide.decken !== false && beide.erg !== null && flaecheRasen(beide) === 0 && flaecheRasen(nurSonne) === 0 && flaecheRasen(nurAbzug) === 0 && flaecheRasen(keine) > 10, `Rasen: beide ${flaecheRasen(beide)} m², nur „Sonne“ ${flaecheRasen(nurSonne)} m², nur „Abzug“ ${flaecheRasen(nurAbzug)} m², keine ${flaecheRasen(keine)} m²`);
}
{
  // autoZelt: Auto (Stellplatz) und Zelt (Rasen) nur im Höhenmodell
  const x = rechne("autoZelt");
  const b = bewertungVon(x);
  const st = b.jeFamilie.befestigt.jeObjekt.find((o) => o.name === "stellplatz");
  const stFunde = st.funde.filter((f) => f.typ === "stellplatz");
  pruefe("Auto im Höhenmodell auf dem Stellplatz: der Stellplatz ist EINE Fläche (IoU ≥ 0,80) – das Loch des Autos ist gefüllt", stFunde.length === 1 && L.iouMasken(stFunde[0].maske, st.maske) >= 0.8, `${stFunde.length} Stellplatz-Vorschlag, IoU ${stFunde.length ? rund(L.iouMasken(stFunde[0].maske, st.maske), 3) : 0}`);
  const zelt = L.maskeAusRingen(x.r, [rechteckUtm(x.e, 5.7, 3.7, 8.3, 6.3)]);
  const unter = L.anteilMaske(zelt, b.jeFamilie.rasen.maske);
  pruefe("Zelt im Höhenmodell auf dem Rasen: kein Loch im Rasen (≥ 90 % des Zelts unter Rasen)", unter >= 0.9, prozent(unter));
}
{
  const { e } = bild("familie");
  const ohne = A.analyseRaster(e.bild, { gitter: null, grundstueck: e.grundstueck, gebaeude: e.gebaeude });
  const erg = F.erkenneFlaechen(ohne, { jahreszeit: "sommer", flug: e.flug, grundstueck: e.grundstueck, gebaeude: e.gebaeude });
  pruefe("Ohne Höhenmodell: nichts (Kronen, Hecken, Autos und Dächer ließen sich nicht vom Rasen trennen), Hinweis „keine-hoehen“", erg.hinweise.includes("keine-hoehen") && alleFunde(erg).length === 0);
  const riesig = { ...ohne, breite: 700, hoehe: 700, mitHoehen: true };
  const gross = F.erkenneFlaechen(riesig, { jahreszeit: "sommer" });
  pruefe("Mehr als 400.000 Bildpunkte: nichts, Hinweis „zu-gross“ (die Anfrage stellt analysebild.js dann gar nicht erst)", gross.hinweise.includes("zu-gross") && alleFunde(gross).length === 0);
}

// -------------------------------------------------------------------------
// 5. Umrisse, Gebäude, Grundstück, Format
// -------------------------------------------------------------------------
const PRUEF_FAELLE = ["testgarten", "familie", "reihenhaus", "loch", "nachbar", "winter", "kahl", "versatz", "ohneCir", "andererFlug", "autoZelt", "teich", "schmalweg", "kachelgrenze", "viele"];
{
  const zuViele = [], verboten = [], format = [], deckung = [];
  const TYPEN = ["rasen", "terrasse", "weg", "stellplatz", "pool"];
  const MERKMALE = ["schatten", "unter-baum", "kies", "am-haus", "an-grenze", "geteilt"];
  const HINWEISE = ["ohne-infrarot", "kaum-gruen", "keine-hoehen", "schwelle-fest", "zu-gross"];
  let ringe = 0;
  const liste = [...PRUEF_FAELLE.map((f) => [f, {}]), ["testgarten", KOMBI[3]], ["familie", KOMBI[2]]];
  for (const [fall, ab] of liste) {
    const x = rechne(fall, ab);
    for (const f of alleFunde(x.erg)) {
      ringe++;
      if (U.eckenZahl(f.ring) > 24 || !U.istEinfach(f.ring)) zuViele.push(`${fall} ${f.typ} ${U.eckenZahl(f.ring)} Ecken`);
      const v = imVerbotenen(x.e, f);
      if (v > 0.005) verboten.push(`${fall} ${f.typ} ${prozent(v)}`);
      const r0 = f.ring[0], rn = f.ring[f.ring.length - 1];
      const gut = TYPEN.includes(f.typ) && f.ring.length >= 4 && r0[0] === rn[0] && r0[1] === rn[1] && U.flaecheMitVorzeichen(f.ring) > 0 &&
        Math.abs(f.flaeche - U.ringFlaeche(f.ring)) < 1e-6 && imRing(f.innen, f.ring) && f.sicherheit >= 0 && f.sicherheit <= 1 && f.merkmale.every((m) => MERKMALE.includes(m));
      if (!gut) format.push(`${fall} ${f.typ}`);
    }
    if (!x.erg.hinweise.every((h) => HINWEISE.includes(h))) format.push(`${fall}: Hinweis ${x.erg.hinweise}`);
    // Die Umrisse decken die gefundenen Bildpunkte: Formen ab der
    // Mindestgröße, zusammen ≥ 97 % (die Formen unter der Mindestgröße
    // fallen ja bewusst weg)
    const Q = x.erg.masken.raster;
    for (const [fam, maske, min, liste_] of [["rasen", x.erg.masken.rasen, F.STANDARD.rasenMin, x.erg.rasen], ["pool", x.erg.masken.pool, F.STANDARD.poolMin, x.erg.pools]]) {
      const { formen, nummern } = U.flaechenFormen(maske, Q.breite, Q.hoehe, { minBildpunkte: Math.ceil(min / 0.0225) });
      if (!formen.length) continue;
      const gross = new Uint8Array(maske.length);
      for (let k = 0; k < maske.length; k++) if (nummern[k] >= 0) gross[k] = 1;
      const um = new Uint8Array(maske.length);
      for (const f of liste_) U.fuelleRinge(um, Q.breite, Q.hoehe, [f.ring.map((p) => Q.zuPixel(p))]);
      // Bildpunkte im Gebäude oder außerhalb zählen nicht (der Zuschnitt
      // nimmt dort halbe Bildpunkte weg)
      let n = 0, drin = 0;
      for (let k = 0; k < maske.length; k++) if (gross[k] && Q.imGrund[k] && !Q.gebaeude[k]) { n++; if (um[k]) drin++; }
      if (n && drin / n < 0.97) deckung.push(`${fall} ${fam} ${prozent(drin / n)}`);
    }
  }
  pruefe(`Umrisse: jeder Ring höchstens 24 Ecken, ohne Selbstüberschneidung (${ringe} Ringe in ${liste.length} Läufen)`, zuViele.length === 0, zuViele.join(", "));
  pruefe("Umrisse: höchstens 0,5 % jedes Vorschlags in einem Gebäude oder außerhalb des Grundstücks", verboten.length === 0, verboten.join(", "));
  pruefe("Umrisse: zusammen ≥ 97 % der gefundenen Rasen- und Pool-Bildpunkte (Formen ab der Mindestgröße)", deckung.length === 0, deckung.join(", "));
  pruefe("Format: Typ, Ring (geschlossen, gegen den Uhrzeiger), Fläche, Innenpunkt im Ring, Sicherheit 0 … 1, nur bekannte Merkmale und Hinweise", format.length === 0, format.join(", "));
}
{
  const x = rechne("schmalweg");
  const wege = x.erg.befestigt.filter((f) => f.typ === "weg");
  const b = bewertungVon(x).jeFamilie.befestigt.jeObjekt.find((o) => o.name === "weg");
  pruefe("schmalweg: der 0,8 m schmale Weg mit drei Knicken ist ein Weg (IoU ≥ 0,70), jedes Teil ≤ 24 Ecken; geteilte Teile tragen „geteilt“", wege.length >= 1 && b.iou >= 0.7 && wege.every((f) => U.eckenZahl(f.ring) <= 24) && (wege.length === 1 || wege.every((f) => f.merkmale.includes("geteilt"))), `${wege.length} Teil(e), IoU ${rund(b.iou, 3)}`);
}
{
  // viele: 80 Platten im Rasen – die Grenze von 60 Vorschlägen setzt
  // flaechenvorschlaege.js; hier nur der Schutz gegen Ausreißer (seit der
  // Prüfung je Familie: höchstens maxFunde = 100 Rasen, 100 befestigte, 100
  // Pools – vorher 200 für alle zusammen nach Fläche)
  const x = rechne("viele");
  const platten = x.erg.befestigt.length;
  pruefe("viele: alle 80 Platten werden gefunden (die Grenze von 60 je Garten setzt flaechenvorschlaege.js), je Familie höchstens maxFunde (100)", platten >= 78 && F.STANDARD.maxFunde === 100 && [x.erg.rasen, x.erg.befestigt, x.erg.pools].every((l) => l.length <= F.STANDARD.maxFunde), `${platten} Platten, ${alleFunde(x.erg).length} Funde`);
}

// -------------------------------------------------------------------------
// 6. So verschneiden, wie die App es tut
// -------------------------------------------------------------------------
{
  // Die Flächenbilanz und der Rest-Rasen (bilanz.js) rechnen in Länge/Breite
  // mit polygon-clipping. Die Teile einer geteilten Fläche stoßen an ihren
  // Schnittlinien genau aneinander – an solchen Nahtstellen kann
  // polygon-clipping scheitern (gemessen: einmal in 110 Läufen, nur in UTM).
  // Hier: jedes Ergebnis lässt sich in Länge/Breite verschneiden.
  const gescheitert = [];
  const warn = console.warn;
  console.warn = () => {};
  for (const fall of PRUEF_FAELLE) {
    const x = rechne(fall);
    const grundstueck = x.e.grundstueck.map((g) => [g.map(M.nachLngLat)]);
    const objekte = alleFunde(x.erg).map((f) => ({ art: "flaeche", typ: f.typ, coords: f.ring.map(M.nachLngLat) }));
    const bilanz = BI.berechneBilanz(grundstueck, objekte, 600);
    const frei = BI.freieFlaeche(grundstueck, objekte);
    if (!bilanz.teile.length || frei === null) gescheitert.push(fall);
  }
  console.warn = warn;
  pruefe(`Alle Vorschläge zusammen lassen sich so verschneiden, wie die App es tut (Flächenbilanz und Rest-Rasen in Länge/Breite, ${PRUEF_FAELLE.length} Fälle)`, gescheitert.length === 0, gescheitert.join(", "));
  if (L.MASSE.rueckfaelle) hinweisOffen(`polygon-clipping scheiterte in diesem Test ${L.MASSE.rueckfaelle}-mal an Nahtstellen geteilter Flächen in UTM (gemessen wurde dann im Gitter) – in Länge/Breite (wie in der App) ging alles; bilanz.js fängt ein Scheitern ab. Für C5/C7 im Blick behalten.`);
}

// -------------------------------------------------------------------------
// 7. Bekannte Grenzen
// -------------------------------------------------------------------------
{
  const x = rechne("neubau");
  const garage = L.maskeAusRingen(x.r, [rechteckUtm(x.e, 15.5, 17, 18.5, 20.5)]);
  const darauf = bewertungVon(x).funde.filter((f) => FAMILIE[f.typ] === "befestigt" && L.anteilMaske(garage, f.maske) > 0.5);
  hinweisOffen(`neubau: eine neue Garage, die weder im Kataster noch im Höhenmodell steht, sieht aus wie eine befestigte Fläche – ${darauf.length ? `vorgeschlagen als ${darauf.map((f) => f.typ).join(", ")}` : "nicht vorgeschlagen"} (Bauplan: bekannte Grenze; die Begründung im Vorschlag nennt „auch … möglich“, geprüft wird einzeln)`);
}

// -------------------------------------------------------------------------
// 8. Rechenzeit
// -------------------------------------------------------------------------
{
  const zeit = (fall) => {
    const x = rechne(fall);
    const z = [];
    for (let i = 0; i < 5; i++) {
      const t = performance.now();
      F.erkenneFlaechen(x.r, { jahreszeit: "sommer", flug: x.e.flug, grundstueck: x.e.grundstueck, gebaeude: x.e.gebaeude });
      z.push(performance.now() - t);
    }
    return { ms: median(z), bildpunkte: x.r.breite * x.r.hoehe };
  };
  const tg = zeit("testgarten"), vi = zeit("viele");
  pruefe(`Rechenzeit: erkenneFlaechen für ${tg.bildpunkte.toLocaleString("de-DE")} Bildpunkte (testgarten) höchstens 150 ms (Median aus 5)`, tg.ms <= 150, `${rund(tg.ms, 1)} ms`);
  pruefe(`Rechenzeit: erkenneFlaechen für ${vi.bildpunkte.toLocaleString("de-DE")} Bildpunkte (viele, fast die Grenze) höchstens 400 ms`, vi.ms <= 400, `${rund(vi.ms, 1)} ms`);
}

// -------------------------------------------------------------------------
// 9. Funde der Prüfung (entwurf-schritt4/behebung.md)
// -------------------------------------------------------------------------
// Eine kleine Szene, eigens gebaut: je Bildpunkt ein Stoff (R, G, B,
// Infrarot) mit etwas Rauschen, ein flaches Höhenmodell, ein quadratisches
// Grundstück. Örtliche Meter ab Nordwest (x nach Osten, y nach Süden).
const RASEN_F = [80, 120, 55, 175], PFLASTER_F = [155, 152, 148, 158], ERDE_F = [110, 88, 68, 125];
function kleineSzene(seite, stoffBei, { rand = 15 } = {}) {
  const BP = A.BILDPUNKT_M, west0 = 400000.05, nord0 = 5750000.1;
  const k = { west: Math.round((west0 - rand) / BP), nord: Math.round((nord0 + rand) / BP) };
  k.ost = k.west + Math.round((seite + 2 * rand) / BP);
  k.sued = k.nord - Math.round((seite + 2 * rand) / BP);
  const rahmen = A.rahmenAusSchritten(k), W = rahmen.breite, H = rahmen.hoehe, N = W * H;
  const rgb = new Uint8ClampedArray(4 * N), cir = new Uint8ClampedArray(4 * N);
  let saat = 7;
  const rausch = () => ((saat = (saat * 48271) % 2147483647) / 2147483647 - 0.5) * 8;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = rahmen.west + (i + 0.5) * BP - west0, y = nord0 - (rahmen.nord - (j + 0.5) * BP);
    const st = stoffBei(x, y), q = 4 * (j * W + i);
    rgb[q] = st[0] + rausch(); rgb[q + 1] = st[1] + rausch(); rgb[q + 2] = st[2] + rausch(); rgb[q + 3] = 255;
    cir[q] = st[3] + rausch(); cir[q + 1] = rgb[q]; cir[q + 2] = rgb[q + 1]; cir[q + 3] = 255;
  }
  const bildDaten = { rahmen, rgb: { breite: W, hoehe: H, rgba: rgb }, cir: { breite: W, hoehe: H, rgba: cir } };
  bildDaten.decken = A.deckenSich(bildDaten.rgb, bildDaten.cir);
  const gw = Math.floor(rahmen.west), gn = Math.ceil(rahmen.nord);
  const sp = Math.ceil((rahmen.ost - gw) / 0.5), ze = Math.ceil((gn - rahmen.sued) / 0.5);
  const gitter = { spalten: sp, zeilen: ze, zelle: 0.5, west: gw, nord: gn, werte: new Float32Array(sp * ze) };
  const ring = [[west0, nord0], [west0 + seite, nord0], [west0 + seite, nord0 - seite], [west0, nord0 - seite], [west0, nord0]];
  const r = A.analyseRaster(bildDaten, { gitter, grundstueck: [ring], gebaeude: [] });
  return { r, ring, utm: (x, y) => [west0 + x, nord0 - y] };
}
{
  // (1) Splitter: Ein Teil unter der Mindestgröße seiner Familie wird nie
  // allein vorgeschlagen – es kommt zum Nachbarteil oder fällt weg. (Vorher
  // im Test-Garten ein Rasen-Teil von 1,7 m², im Nachbau 1,5 m² in Runde 1.)
  const klein = [];
  let zahl = 0;
  for (const x of ablage.values()) {
    for (const f of alleFunde(x.erg)) {
      zahl++;
      const min = MIN_M2[FAMILIE[f.typ]];
      if (f.merkmale.includes("geteilt") && f.flaeche < min - 1e-6) klein.push(`${f.typ} ${rund(f.flaeche, 1)} m²`);
    }
  }
  pruefe(`Splitter: kein geteiltes Teil unter der Mindestgröße seiner Familie (Rasen 4, befestigt 2, Pool 4 m²) – in allen ${ablage.size} gerechneten Fällen (${zahl} Funde)`, klein.length === 0 && zahl > 200, klein.slice(0, 6).join(", "));
  // (Dass dabei kein Rasen verloren geht, prüft der Sollwert „Rasen im
  // Sommer“ oben: Flächenfehler höchstens 5 %.)
  const tg = rechne("testgarten");
  pruefe("Splitter: im Test-Garten kein Rasen unter 4 m² (vorher ein Teil von 1,7 m²)", tg.erg.rasen.every((f) => f.flaeche >= 4), `${tg.erg.rasen.length} Teile, kleinstes ${rund(Math.min(...tg.erg.rasen.map((f) => f.flaeche)), 1)} m², zusammen ${rund(tg.erg.rasen.reduce((a, f) => a + f.flaeche, 0), 0)} m²`);
  // kleineTeileAnschliessen einzeln: ein Teil von 1 m² an einem von 20 m²
  // (gemeinsame Kante) → ein Rechteck mit 4 Ecken; ein Teil ohne Nachbarn
  // fällt weg; zwei Teile, die zusammen ein Loch hätten, bleiben getrennt.
  const q = (x0, y0, x1, y1) => [[400000 + x0, 5750000 + y0], [400000 + x1, 5750000 + y0], [400000 + x1, 5750000 + y1], [400000 + x0, 5750000 + y1], [400000 + x0, 5750000 + y0]];
  const a = F.kleineTeileAnschliessen([q(0, 0, 4, 5), q(4, 0, 4.2, 5)], 4, 24);
  pruefe("kleineTeileAnschliessen: 1 m² an 20 m² (gemeinsame Kante) → EIN Rechteck mit 4 Ecken und 21 m²", a.length === 1 && U.eckenZahl(a[0]) === 4 && Math.abs(U.ringFlaeche(a[0]) - 21) < 1e-6, a.map((r) => `${U.eckenZahl(r)} Ecken, ${rund(U.ringFlaeche(r), 2)} m²`).join(" · "));
  const b = F.kleineTeileAnschliessen([q(0, 0, 4, 5), q(10, 10, 11, 11)], 4, 24);
  pruefe("kleineTeileAnschliessen: ein kleines Teil ohne gemeinsame Kante fällt weg", b.length === 1 && Math.abs(U.ringFlaeche(b[0]) - 20) < 1e-6);
}
{
  // (2) Viele Rasen-Teile verdrängen keine Terrassen: 441 Platten (1,6 m ×
  // 1,6 m, je 2,56 m² – zu groß zum Füllen) in einem Rasen von 64 m × 64 m.
  // Vorher: 200 Rasen-Teile, 0 befestigte (maxFunde für alle zusammen nach
  // Fläche). Jetzt: je Familie höchstens maxFunde.
  const sz = kleineSzene(64, (x, y) => (((x % 3) + 3) % 3 < 1.6 && ((y % 3) + 3) % 3 < 1.6 ? PFLASTER_F : RASEN_F));
  const t0 = performance.now();
  const erg = F.erkenneFlaechen(sz.r, { jahreszeit: "sommer", grundstueck: [sz.ring], gebaeude: [] });
  const ms = performance.now() - t0;
  pruefe("maxFunde je Familie: 441 Platten im Rasen – Rasen und Platten kommen beide (je höchstens 100)", erg.befestigt.length >= 50 && erg.rasen.length >= 1 && erg.rasen.length <= F.STANDARD.maxFunde && erg.befestigt.length <= F.STANDARD.maxFunde, `${erg.rasen.length} Rasen, ${erg.befestigt.length} befestigt`);
  // Rechenzeit in diesem Extremfall (441 Löcher in einem Rasen): bekannt
  // langsam – darum rechnet der Einbau (C8) Teil B nicht im Takt der
  // Oberfläche (Bauplan C8).
  hinweisOffen(`Rechenzeit im Extremfall (441 Platten im Rasen, 64 m × 64 m): ${Math.round(ms)} ms – über dem Sollwert 400 ms; der Einbau rechnet Teil B darum abseits der Oberfläche (Bauplan C8)`);
}
{
  // (3) Otsu: Zwischen zwei klar getrennten Gruppen ohne Werte dazwischen
  // liegt die Schwelle in der Mitte der Lücke – nicht am oberen Rand der
  // unteren Gruppe (vorher 0,03: Die Hälfte des Pflasters galt dann nicht
  // mehr als befestigt).
  let z = 5;
  const zf = () => ((z = (z * 48271) % 2147483647) / 2147483647 - 0.5) * 2;
  const n = 20000, w = new Float32Array(n), m = new Uint8Array(n).fill(1);
  for (let i = 0; i < n; i++) w[i] = i < 0.05 * n ? 0.01 + 0.02 * zf() : 0.37 + 0.03 * zf();
  const o = F.schwelleNachOtsu(w, m);
  let nichtBefestigt = 0;
  for (let i = 0; i < 0.05 * n; i++) if (w[i] >= o.schwelle - F.STANDARD.randAbstand) nichtBefestigt++;
  pruefe("Otsu: leere Lücke zwischen Pflaster (NDVI um 0,01) und Rasen (um 0,37) – die Schwelle in der Mitte (0,15 bis 0,22), alles Pflaster darunter", o.schwelle >= 0.15 && o.schwelle <= 0.22 && nichtBefestigt === 0, `Schwelle ${rund(o.schwelle, 3)}, ${nichtBefestigt} Pflaster-Bildpunkte nicht befestigt`);
}
{
  // (4) Der Zuschlag für eine klare Trennung (+0,15) nur, wenn die Schwelle
  // aus zwei klaren Gruppen kam – nicht bei der festen (vorher schon ab einer
  // Trennschärfe von 0,6, auch wenn unter 0,75 die feste galt).
  const klar = rechne("testgarten");
  const fest = rechne("testgarten", {}, { einstellungen: { trennschaerfeMin: 0.95 } });
  pruefe("Sicherheit: Test-Garten mit klarer Trennung (Trennschärfe 0,91) – Rasen mit Zuschlag (1); mit trennschaerfeMin 0,95 gilt die feste Schwelle – ohne Zuschlag (höchstens 0,85)", Math.max(...klar.erg.rasen.map((f) => f.sicherheit)) === 1 && fest.erg.schwelle.fest && Math.max(...fest.erg.rasen.map((f) => f.sicherheit)) <= 0.85, `klar ${Math.max(...klar.erg.rasen.map((f) => f.sicherheit))}, fest ${Math.max(...fest.erg.rasen.map((f) => f.sicherheit))}`);
  // Die Zone eines Rasens ist die, in der die meisten seiner Bildpunkte
  // liegen – nicht die des ersten Bildpunkts im Ausschnitt (vorher: an der
  // Kachelgrenze immer der Westen, hier der Winterflug).
  const kg = rechne("kachelgrenze", {}, { einstellungen: { trennschaerfeMin: 0.6 } });
  const zonen = kg.erg.schwelle.zonen || [];
  const sommer = zonen.find((z) => z.jahreszeit === "sommer"), winter = zonen.find((z) => z.jahreszeit === "winter");
  pruefe("Sicherheit an der Kachelgrenze (trennschaerfeMin 0,6: im Sommerflug klare Trennung, im Winterflug fest): der Rasen liegt zum größeren Teil im Sommerflug – mit Zuschlag (≥ 0,7)", !!sommer && !!winter && !sommer.fest && winter.fest && kg.erg.rasen.length >= 1 && kg.erg.rasen.every((f) => f.sicherheit >= 0.7), kg.erg.rasen.map((f) => f.sicherheit).join(", "));
}
{
  // (5) „kaum Grün“ nur aus Zonen, in denen ein Teil des Grundstücks liegt:
  // Der Test-Garten liegt ganz in Kachel 451_5744 (Sommerflug); im
  // westlichen Rand (450_5744, Winterflug) liegt eine Straße. Vorher: Hinweis
  // „kaum-gruen“ – keine Terrassen, Wege und Stellplätze.
  const e = L.eingabe("testgarten", { flug: { kacheln: { "450_5744": "2026-03-05", "451_5744": "2025-06-18" } } });
  const rgb = new Uint8ClampedArray(e.bild.rgb.rgba), cir = new Uint8ClampedArray(e.bild.cir.rgba);
  const { breite, hoehe } = e.bild.rgb;
  for (let j = 0; j < hoehe; j++) for (let i = 0; i < breite; i++) {
    if (e.bild.rahmen.west + (i + 0.5) * 0.15 >= 451000) continue;
    const k = 4 * (j * breite + i);
    rgb[k] = 80; rgb[k + 1] = 82; rgb[k + 2] = 85;
    cir[k] = 82; cir[k + 1] = 80; cir[k + 2] = 82; // Infrarot, Rot, Grün – wie Asphalt
  }
  const bildMitStrasse = { ...e.bild, rgb: { ...e.bild.rgb, rgba: rgb }, cir: { ...e.bild.cir, rgba: cir } };
  bildMitStrasse.decken = A.deckenSich(bildMitStrasse.rgb, bildMitStrasse.cir);
  const r = A.analyseRaster(bildMitStrasse, { gitter: e.gitter, grundstueck: e.grundstueck, gebaeude: e.gebaeude });
  const flug = { datum: "2025-06-18", kacheln: [{ kachel: "450_5744", datum: "2026-03-05" }, { kachel: "451_5744", datum: "2025-06-18" }], einheitlich: true };
  const erg = F.erkenneFlaechen(r, { jahreszeit: "sommer", flug, grundstueck: e.grundstueck, gebaeude: e.gebaeude });
  const randZone = (erg.schwelle.zonen || []).find((z) => z.kachel === "450_5744");
  pruefe("kaum Grün nur aus Zonen mit Grundstück: eine Straße im Rand (Winterflug) macht den Garten im Sommerflug nicht „kaum grün“ – Terrassen, Weg und Stellplatz bleiben", !!randZone && randZone.kaumGruen && !randZone.imGrundstueck && !erg.hinweise.includes("kaum-gruen") && erg.befestigt.filter((f) => ["terrasse", "weg", "stellplatz"].includes(f.typ)).length >= 3, `Hinweise ${JSON.stringify(erg.hinweise)}, ${erg.befestigt.length} befestigt`);
}
{
  // (6) Ein kleiner Erdfleck im Rasen (1,2 m × 1,2 m – kleiner als 2 m², die
  // sonst gefüllt würden) ist ein Beet und wird NICHT unter den Rasen gelegt
  // (keine Beete vorschlagen).
  const fleck = (x, y) => x >= 10 && x < 11.2 && y >= 10 && y < 11.2;
  const sz = kleineSzene(20, (x, y) => (fleck(x, y) ? ERDE_F : RASEN_F));
  const erg = F.erkenneFlaechen(sz.r, { jahreszeit: "sommer", grundstueck: [sz.ring], gebaeude: [] });
  const m = new Uint8Array(sz.r.breite * sz.r.hoehe);
  for (let j = 0; j < sz.r.hoehe; j++) for (let i = 0; i < sz.r.breite; i++) {
    const [o, n] = sz.r.zuUtm([i + 0.5, j + 0.5]);
    if (fleck(o - 400000.05, 5750000.1 - n)) m[j * sz.r.breite + i] = 1;
  }
  const unter = L.anteilMaske(m, L.maskeAusRingen(sz.r, erg.rasen.map((f) => f.ring)));
  // (Ein Rand von einem Bildpunkt darf der vereinfachte Umriss überdecken –
  // gefüllt wäre es der ganze Fleck.)
  pruefe("Erdfleck von 1,4 m² im Rasen (ein Beet): nicht unter dem Rasen (höchstens ein Viertel davon, der Rand) – ein Loch, das bis 2 m² sonst gefüllt würde", erg.rasen.length >= 1 && unter <= 0.25, `${rund(100 * unter, 1)} % des Flecks unter dem Rasen`);
}
{
  // (7) Ohne genauen Zuschnitt (kein grundstueck/gebaeude übergeben): Auch
  // dann läuft kein Umriss durch ein Gebäude – dafür sorgt „frei“ beim
  // Vereinfachen (die Maske des Verbotenen). (Prüfung: Ohne „frei“ fiel das
  // keiner Prüfung auf, weil der genaue Zuschnitt es auffing – gemessen
  // dann bis 0,85 % im Haus im Fall „familie“.)
  const werte = [{}, KOMBI[3]].map((ab) => {
    const x = rechne("familie", ab, { grundstueck: null, gebaeude: null });
    return Math.max(...alleFunde(x.erg).map((f) => L.anteilIn([f.ring], x.e.gebaeude.map((g) => [g]))));
  });
  pruefe("Ohne genauen Zuschnitt (familie, zwei Abwandlungen): kein Umriss liegt zu mehr als 0,5 % in einem Gebäude – „frei“ beim Vereinfachen", werte.every((v) => v <= 0.005), werte.map((v) => prozent(v)).join(" · "));
}

// -------------------------------------------------------------------------
// 10. Was schon eingezeichnet ist – die Option „bekannt“ (C12, Probegarten)
// -------------------------------------------------------------------------
// Probegarten (Bauplan 8.10, allgemein): Im Winterbild sah ein
// eingezeichneter Pflanzstreifen aus kahler Erde aus wie Pflaster – vier
// „Terrassen“ und „Wege“ lagen fast ganz darin, und der größte Rasen reichte
// 24 m² hinein. Nachgestellt im Fall „gezeichnetesBeet“: Rasen im März, ein
// 1,5 m breiter Streifen aus kahler Erde entlang der Nord- und Ostgrenze,
// darin Bodendecker, die an den Rasen stoßen; ein Pflasterweg im Rasen. Die
// Nutzerin hat den Streifen als Beet eingezeichnet (L.BEET_GEZEICHNET).
// Gemessen im Raster (je Bildpunkt seine Mitte, wie oben).
{
  // Das gezeichnete Beet – d: so viel weiter innen (+) oder in den Rasen
  // hinein (−) hat die Nutzerin die innere Kante gezeichnet (m).
  const beetLokal = (d = 0) => [[0, 23.5 + d], [18.5 + d, 23.5 + d], [18.5 + d, 0], [20, 0], [20, 25], [0, 25], [0, 23.5 + d]];
  const beetUtm = (e, d = 0) => beetLokal(d).map((p) => e.szene.zuUtm(p));
  const fundMaske = (x, funde) => L.maskeAusRingen(x.r, funde.map((f) => f.ring));
  const m2In = (x, funde, maske) => { const m = fundMaske(x, funde); let n = 0; for (let k = 0; k < m.length; k++) if (m[k] && maske[k]) n++; return n * x.r.bildpunkt * x.r.bildpunkt; };
  const wahrerWeg = (x) => L.maskeAusRingen(x.r, x.e.wahrheit.flaechen.filter((f) => f.name === "weg").map((f) => f.ring));
  const besterWeg = (x) => Math.max(0, ...x.erg.befestigt.map((f) => L.iouMasken(L.maskeAusRingen(x.r, [f.ring]), wahrerWeg(x))));
  const mitBeet = (ab, d = 0) => { const e = bild("gezeichnetesBeet", ab).e; const b = beetUtm(e, d); return rechne("gezeichnetesBeet", ab, { bekannt: { rasen: [b], befestigt: [b] } }); };
  const auswertung = (x, d = 0) => {
    const beet = L.maskeAusRingen(x.r, [beetUtm(x.e, d)]);
    const befDarin = x.erg.befestigt.filter((f) => L.anteilMaske(L.maskeAusRingen(x.r, [f.ring]), beet) > 0.2);
    return { rasen: m2In(x, x.erg.rasen, beet), bef: m2In(x, x.erg.befestigt, beet), befDarin, weg: besterWeg(x) };
  };
  const ss = (z) => rund(z, 2).toLocaleString("de-DE");
  pruefe("C12: das gezeichnete Beet des Falls ist der Streifen der Wahrheit (L.BEET_GEZEICHNET)", JSON.stringify(L.BEET_GEZEICHNET) === JSON.stringify(beetLokal(0)));

  const ohneWerte = [], mitWerte = [], wegWerte = [], fehlerOhne = [], fehlerMit = [], fehlerWeg = [], fehlerSchwelle = [];
  for (const ab of KOMBI) {
    const ohne = rechne("gezeichnetesBeet", ab), mit = mitBeet(ab);
    const a = auswertung(ohne), b = auswertung(mit);
    ohneWerte.push(`${a.befDarin.map((f) => `${f.typ} ${rund(f.flaeche, 0)} m²`).join("+") || "–"} / Rasen ${ss(a.rasen)} m²`);
    mitWerte.push(`${b.befDarin.length} / ${ss(b.bef)} / ${ss(b.rasen)} m²`);
    wegWerte.push(`${rund(a.weg, 2)}/${rund(b.weg, 2)}`);
    if (!(a.befDarin.length >= 1 && a.befDarin.some((f) => L.anteilMaske(L.maskeAusRingen(ohne.r, [f.ring]), L.maskeAusRingen(ohne.r, [beetUtm(ohne.e)])) >= 0.5) && a.rasen >= 4)) fehlerOhne.push(JSON.stringify(ab));
    if (!(b.befDarin.length === 0 && b.bef <= 0.5 && b.rasen <= 0.5)) fehlerMit.push(`${JSON.stringify(ab)}: ${b.befDarin.length} Funde, ${ss(b.bef)} m² befestigt, ${ss(b.rasen)} m² Rasen`);
    // Der Weg: in beiden Fällen gefunden, mit „bekannt“ genau derselbe Umriss.
    const wegOhne = ohne.erg.befestigt.find((f) => f.typ === "weg" && L.iouMasken(L.maskeAusRingen(ohne.r, [f.ring]), wahrerWeg(ohne)) >= 0.7);
    const wegMit = mit.erg.befestigt.find((f) => f.typ === "weg" && L.iouMasken(L.maskeAusRingen(mit.r, [f.ring]), wahrerWeg(mit)) >= 0.7);
    if (!(wegOhne && wegMit && JSON.stringify(wegOhne.ring) === JSON.stringify(wegMit.ring))) fehlerWeg.push(JSON.stringify(ab));
    // Die Schwelle verschiebt sich nicht; der Rasen außerhalb des Beets bleibt.
    const beet = L.maskeAusRingen(ohne.r, [beetUtm(ohne.e)]);
    const aussen = (x) => { const m = fundMaske(x, x.erg.rasen); for (let k = 0; k < m.length; k++) if (beet[k]) m[k] = 0; return m; };
    const iouAussen = L.iouMasken(aussen(ohne), aussen(mit));
    if (!(JSON.stringify(ohne.erg.schwelle) === JSON.stringify(mit.erg.schwelle) && JSON.stringify(ohne.erg.hinweise) === JSON.stringify(mit.erg.hinweise) && iouAussen >= 0.98)) fehlerSchwelle.push(`${JSON.stringify(ab)}: IoU außen ${rund(iouAussen, 3)}`);
  }
  pruefe("C12 ohne „bekannt“ (so war es im Probegarten): ein befestigter Fund liegt zum größten Teil im Streifen, und der Rasen reicht mindestens 4 m² hinein – in allen 4 Abwandlungen", fehlerOhne.length === 0, (fehlerOhne.length ? "verfehlt: " + fehlerOhne.join("; ") + " · " : "") + ohneWerte.join(" · "));
  pruefe("C12 mit „bekannt“ (das gezeichnete Beet für Rasen und Befestigtes): kein befestigter Fund liegt zu mehr als 20 % im Beet, zusammen höchstens 0,5 m² darin, der Rasen höchstens 0,5 m² – in allen 4 Abwandlungen (Funde / befestigt / Rasen im Beet)", fehlerMit.length === 0, (fehlerMit.length ? "verfehlt: " + fehlerMit.join("; ") + " · " : "") + mitWerte.join(" · "));
  pruefe("C12: der echte Weg wird in beiden Fällen gefunden (IoU ≥ 0,7) – mit „bekannt“ genau derselbe Umriss (IoU ohne/mit)", fehlerWeg.length === 0, (fehlerWeg.length ? "verfehlt: " + fehlerWeg.join("; ") + " · " : "") + wegWerte.join(" · "));
  pruefe("C12: „bekannt“ verschiebt die Schwelle nicht (Wert, Trennschärfe, Grün-Anteil, Gruppen und Hinweise gleich), und der Rasen außerhalb des Beets bleibt (IoU ≥ 0,98)", fehlerSchwelle.length === 0, fehlerSchwelle.join("; "));

  // Ungenau gezeichnet: 0,3 m zu schmal – der Rest des Streifens (0,3 m) ist
  // schmaler als jeder Weg und fällt weg; 0,3 m in den Rasen hinein – der
  // Rasen endet an der gezeichneten Kante.
  const ungenau = [];
  for (const ab of KOMBI) {
    for (const d of [0.3, -0.3]) {
      const x = mitBeet(ab, d);
      const wahr = auswertung(x, 0), gez = auswertung(x, d);
      if (!(wahr.befDarin.length === 0 && gez.rasen <= 0.5 && gez.bef <= 0.5 && x.erg.befestigt.some((f) => f.typ === "weg"))) ungenau.push(`${JSON.stringify(ab)} d ${d}: ${wahr.befDarin.length} Funde im Streifen, Rasen im gezeichneten ${ss(gez.rasen)} m²`);
    }
  }
  pruefe("C12: ungenau gezeichnet (0,3 m zu schmal oder 0,3 m zu breit): kein Reststreifen als befestigter Fund im Streifen, der Rasen endet an der gezeichneten Kante – in allen 4 Abwandlungen", ungenau.length === 0, ungenau.join("; "));
  {
    const rest = KOMBI.map((ab) => auswertung(mitBeet(ab, 0.6), 0).befDarin.filter((f) => FAMILIE[f.typ] === "befestigt"));
    const n = rest.reduce((s, l) => s + l.length, 0);
    if (n) hinweisOffen(`C12: ein 0,6 m zu schmal gezeichnetes Beet (von 1,5 m) lässt einen Streifen von 0,6 m Breite übrig – so breit wie der schmalste Weg: in ${rest.filter((l) => l.length).length} von 4 Abwandlungen ${n} „Weg“-Funde (${rest.flat().map((f) => `${ss(f.flaeche)} m²`).join(", ")}) im Streifen. Ohne „bekannt“ entfiele der ganze Streifen als „schon im Plan“ (Beet deckt Befestigtes ab) – einzeln zu prüfen (F2), Bauplan 8.10.`);
  }

  // Kleine gezeichnete Beete am Rand des Rasens (Buchten) und mitten darin:
  // Das Vereinfachen kürzte eine Bucht sonst ab – bis 3 % der Fläche sind
  // erlaubt, und eine Bucht von 1 m² ist im Rasen von 300 m² weniger als 1 %
  // (gemessen ohne die Regel: die drei Buchten zu 90 bis 100 % unter dem
  // Rasen). Darum zählen die bekannten Flächen beim Vereinfachen wie Gebäude
  // (verbotenMitBekannt). Mitten im Rasen sind sie Löcher; ein Loch bis 2 m²
  // füllte das Füllen wieder auf, käme „bekannt“ vor dem Füllen.
  {
    const fehler = [], werte = [];
    for (const ab of KOMBI) {
      const e = bild("gezeichnetesBeet", ab).e;
      const q = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map((p) => e.szene.zuUtm(p));
      const buchten = [q(0, 10, 1.2, 11), q(9, 0, 10.2, 1), q(0, 19, 1, 20.5), q(11, 12, 12.5, 13)];
      const x = rechne("gezeichnetesBeet", ab, { bekannt: { rasen: [beetUtm(e), ...buchten], befestigt: [beetUtm(e), ...buchten] } });
      const rasenM = fundMaske(x, x.erg.rasen);
      const anteile = buchten.map((b) => L.anteilMaske(L.maskeAusRingen(x.r, [b]), rasenM));
      werte.push(anteile.map((a) => `${rund(100 * a, 0)} %`).join("/"));
      if (!anteile.every((a) => a <= 0.15)) fehler.push(JSON.stringify(ab));
    }
    pruefe("C12: kleine gezeichnete Beete am Rand des Rasens (drei Buchten, 1 bis 1,5 m²) und eines mitten darin bleiben frei – höchstens 15 % unter dem Rasen (die Randbildpunkte), in allen 4 Abwandlungen", fehler.length === 0, (fehler.length ? "verfehlt: " + fehler.join("; ") + " · " : "") + werte.join(" · "));
  }

  // Ohne „bekannt“ – nicht angegeben, null, {} oder leere Listen –
  // Bildpunkt für Bildpunkt dasselbe (die Rechenzeit ausgenommen).
  const alsText = (erg) => JSON.stringify({ rasen: erg.rasen, befestigt: erg.befestigt, pools: erg.pools, schwelle: erg.schwelle, hinweise: erg.hinweise });
  const leerFaelle = ["testgarten", "familie", "winter", "kachelgrenze", "gezeichnetesBeet"];
  const leerAnders = [];
  for (const fall of leerFaelle) {
    const { e, r } = bild(fall);
    const opt = { jahreszeit: F.jahreszeitVon(e.flug.datum), flug: e.flug, grundstueck: e.grundstueck, gebaeude: e.gebaeude };
    const grund = alsText(F.erkenneFlaechen(r, opt));
    for (const bekannt of [null, undefined, {}, { rasen: [], befestigt: [], pool: [], beete: [] }, { rasen: null, beete: null }]) {
      if (alsText(F.erkenneFlaechen(r, { ...opt, bekannt })) !== grund) leerAnders.push(`${fall} ${JSON.stringify(bekannt)}`);
    }
  }
  pruefe(`C12: ohne bekannte Flächen (nicht angegeben, null, {}, leere Listen) genau dasselbe Ergebnis – in ${leerFaelle.length} Fällen`, leerAnders.length === 0, leerAnders.join("; "));

  // Falsch angegeben: ein Fehler im Programm – sofort, auch ohne Höhen.
  const { e: ge, r: gr } = bild("gezeichnetesBeet");
  const wirft = (bekannt, raster = gr) => { try { F.erkenneFlaechen(raster, { jahreszeit: "winter", grundstueck: ge.grundstueck, bekannt }); return false; } catch { return true; } };
  const ring = beetUtm(ge);
  pruefe("C12: „bekannt“ falsch angegeben ist ein Fehler im Programm – eine Liste statt je Familie, eine unbekannte Familie, keine Liste, ein unbrauchbarer Eintrag; auch ohne Höhenmodell",
    wirft([ring]) && wirft({ beet: [ring] }) && wirft({ rasen: ring[0] }) && wirft({ rasen: [42] }) && wirft("rasen") && wirft([ring], { ...gr, mitHoehen: false }) && !wirft({ rasen: [ring] }) && !wirft({ beete: [ring] }));
  // (Nach der Prüfung von C12) Ein Eintrag, aus dem keine Fläche wird, und
  // ein Ring in Länge und Breite statt UTM fielen vorher still weg – das
  // Ergebnis war dasselbe wie ohne „bekannt“ (die Verwechslung, die der
  // Einbau leicht macht: objekte.map((o) => o.coords)). Eine Fläche des Plans
  // als Objekt { art: "flaeche", coords } geht (sie wird umgerechnet).
  const lngLat = ring.map((p) => M.nachLngLat(p));
  pruefe("C12 (nach der Prüfung): ein leerer Eintrag, ein Ring aus NaN und ein Ring in Länge und Breite sind ein Fehler im Programm (vorher: still kein Unterschied); dieselbe Fläche als Objekt des Plans geht",
    wirft({ rasen: [[]] }) && wirft({ rasen: [[[NaN, NaN], [NaN, 1], [1, NaN]]] }) && wirft({ beete: [[[1, 2]]] }) && wirft({ rasen: [lngLat] }) && wirft({ beete: [lngLat] }) && !wirft({ rasen: [{ art: "flaeche", coords: lngLat }] }));

  // Rechenzeit: 50 bekannte Flächen. Rein der Mehraufwand: 50 Flächen knapp
  // außerhalb des Grundstücks (im Rand des Ausschnitts) laufen durch alle
  // Schritte (Masken, Herausnehmen, verboten/frei je Familie), ändern am
  // Ergebnis aber nichts. Gemessen 9-mal je ein Lauf mit „bekannt“ zwischen
  // zwei Läufen ohne (Differenz zum Mittel der beiden); es zählt der Median
  // der Differenzen – so mittelt sich die Last anderer Abläufe auf der
  // Maschine heraus (ein Lauf dauert rund 80 ms und schwankt um ± 5 ms; die
  // Schritte selbst kosten gemessen etwa 3 ms).
  {
    const x = rechne("testgarten");
    const rand = Array.from({ length: 50 }, (_, i) => { const x0 = 0.4 + i * 0.78, y0 = -1.6; return [[x0, y0], [x0 + 0.5, y0], [x0 + 0.5, y0 + 0.5], [x0, y0 + 0.5], [x0, y0]].map((p) => x.e.szene.zuUtm(p)); });
    const bekannt = { rasen: rand, befestigt: rand, pool: rand };
    const opt = { jahreszeit: "sommer", flug: x.e.flug, grundstueck: x.e.grundstueck, gebaeude: x.e.gebaeude };
    const gleichesErgebnis = alsText(F.erkenneFlaechen(x.r, opt)) === alsText(F.erkenneFlaechen(x.r, { ...opt, bekannt }));
    const lauf = (o) => { const t = performance.now(); F.erkenneFlaechen(x.r, o); return performance.now() - t; };
    const ohne = [], mit = [], differenzen = [];
    for (let i = 0; i < 9; i++) {
      const a = lauf(opt), b = lauf({ ...opt, bekannt }), c = lauf(opt);
      ohne.push(a, c); mit.push(b); differenzen.push(b - (a + c) / 2);
    }
    const mehr = median(differenzen);
    // Dazu, wie es im Plan aussieht: 50 gezeichnete Platten im Fall „viele“
    // (dort ist ohnehin kein Rasen) – und 50 neue Beete im Rasen (je ein
    // neues Loch: Der Rasen kommt dann in mehr Stücken, das kostet so viel
    // wie 50 Beete, die im Luftbild zu sehen sind).
    const v = rechne("viele");
    const platten = v.e.wahrheit.flaechen.filter((f) => f.name.startsWith("platte")).slice(0, 50).map((f) => f.ring);
    const vOpt = { jahreszeit: "sommer", flug: v.e.flug, grundstueck: v.e.grundstueck, gebaeude: v.e.gebaeude };
    const beete = Array.from({ length: 50 }, (_, i) => { const x0 = 15 + (i % 10) * 2.2, y0 = 18 + Math.floor(i / 10) * 1.9; return [[x0, y0], [x0 + 1, y0], [x0 + 1, y0 + 1], [x0, y0 + 1], [x0, y0]].map((p) => x.e.szene.zuUtm(p)); });
    const z = (raster, o) => { const l = []; for (let i = 0; i < 3; i++) { const t = performance.now(); F.erkenneFlaechen(raster, o); l.push(performance.now() - t); } return Math.min(...l); };
    const vOhne = z(v.r, vOpt), vMit = z(v.r, { ...vOpt, bekannt: { rasen: platten } });
    const bOhne = z(x.r, opt), bMit = z(x.r, { ...opt, bekannt: { rasen: beete, befestigt: beete } });
    // Die 50 Beete (je 1 m² – ein Loch, das bis 2 m² sonst gefüllt würde)
    // liegen danach frei: „bekannt“ wirkt erst NACH dem Füllen der Löcher.
    const mitBeeten = F.erkenneFlaechen(x.r, { ...opt, bekannt: { rasen: beete, befestigt: beete } });
    const rasenB = L.maskeAusRingen(x.r, mitBeeten.rasen.map((f) => f.ring));
    const unterRasen = L.anteilMaske(L.maskeAusRingen(x.r, beete), rasenB);
    pruefe("C12: 50 gezeichnete Beete von je 1 m² mitten im Rasen des Test-Gartens bleiben frei (höchstens 15 % unter dem Rasen, die Randbildpunkte) – „bekannt“ wirkt erst nach dem Füllen der Löcher (bis 2 m² würde gefüllt)", unterRasen <= 0.15, `${rund(100 * unterRasen, 1)} % unter dem Rasen, ${mitBeeten.rasen.length} Rasen-Teile`);
    pruefe(`C12 Rechenzeit: 50 bekannte Flächen kosten in erkenneFlaechen höchstens 10 ms mehr (Test-Garten, ${(x.r.breite * x.r.hoehe).toLocaleString("de-DE")} Bildpunkte, 50 Flächen in allen drei Familien, das Ergebnis gleich)`, gleichesErgebnis && mehr <= 10,
      `Mehraufwand ${ss(mehr)} ms (Median der Differenzen; Läufe im Median ${ss(median(ohne))} → ${ss(median(mit))} ms) · zum Vergleich: 50 gezeichnete Platten im Fall „viele“ ${ss(vOhne)} → ${ss(vMit)} ms, 50 neue Beete im Rasen des Test-Gartens ${ss(bOhne)} → ${ss(bMit)} ms (mehr Rasen-Stücke)`);
  }
}

// -------------------------------------------------------------------------
// 11. Nach der Prüfung von C12: gezeichnete Beete und Befestigtes
// -------------------------------------------------------------------------
// Funde der Prüfung (Bauplan 8.10, „Nach der Prüfung“): Ein Beet, das ein
// Stück über einen Weg, eine Terrasse oder einen Stellplatz gezeichnet ist,
// schnitt das echte Pflaster ab – auch im Sommerbild (ein 1 m breiter Weg,
// das Beet 0,45 m darüber: kein Weg mehr); ein Weg durch ein Beet kam nie.
// Jetzt (beeteFuerBefestigt): Beete zählen für Befestigtes nur ohne
// Sommerbild, ihre Kante zum Pflaster wird nach der Farbe nachgezogen, und
// in ihnen werden keine Löcher gefüllt. Die Beete übergibt bekanntAusPlan
// unter „beete“ (für den Rasen weiter unter „rasen“).
{
  const lokalUtm = (e, ring) => ring.map((p) => e.szene.zuUtm(p));
  const STELLEN = ["stellplatz", "terrasse", "weg"];
  const beeteAmPflaster = (e, d) => ["stellplatz", "terrasse", "weg", "wegImBeet"].map((st) => lokalUtm(e, L.beetGezeichnet(st, d)));
  const wahrM = (x, name) => L.maskeAusRingen(x.r, x.e.wahrheit.flaechen.filter((f) => f.name === name).map((f) => f.ring));
  // Die befestigten Funde, die zu mehr als der Hälfte auf dem wahren Pflaster
  // liegen, zusammen (geteilte Teile zählen zusammen) – ihre IoU damit.
  const iouStelle = (x, name) => {
    const w = wahrM(x, name), u = new Uint8Array(w.length);
    for (const f of x.erg.befestigt) {
      const m = L.maskeAusRingen(x.r, [f.ring]);
      if (L.anteilMaske(m, w) > 0.5) for (let k = 0; k < m.length; k++) if (m[k]) u[k] = 1;
    }
    return L.iouMasken(u, w);
  };
  // m² befestigter Funde in den wahren Beeten (Erde, nicht Pflaster)
  const befImBeet = (x) => {
    const b = L.maskeAusRingen(x.r, x.e.wahrheit.flaechen.filter((f) => f.name.startsWith("beet")).map((f) => f.ring));
    const m = L.maskeAusRingen(x.r, x.erg.befestigt.map((f) => f.ring));
    let n = 0;
    for (let k = 0; k < m.length; k++) if (m[k] && b[k]) n++;
    return n * x.r.bildpunkt * x.r.bildpunkt;
  };
  const z2 = (v) => rund(v, 2).toLocaleString("de-DE");

  // (a) Winter: kahle Beet-Erde sieht aus wie Pflaster. Das Beet genau, 0,3,
  // 0,45 und 0,6 m über das Pflaster oder 0,3 und 0,6 m zu schmal gezeichnet
  // – Stellplatz, Terrasse und Weg kommen ganz (IoU ≥ 0,8), und kaum Erde
  // liegt unter befestigten Funden (zusammen höchstens 3 m² – zu schmal
  // gezeichnet wuchs sie vorher mit 8 bis 17 m² an den Weg).
  {
    const fehler = [], werte = [];
    for (const d of [0, 0.3, 0.45, 0.6, -0.3, -0.6]) {
      const zeile = [];
      for (const ab of KOMBI) {
        const e = bild("beetAmPflasterWinter", ab).e;
        const b = beeteAmPflaster(e, d);
        const x = rechne("beetAmPflasterWinter", ab, { bekannt: { rasen: b, beete: b } });
        const ious = STELLEN.map((st) => iouStelle(x, st)), erde = befImBeet(x);
        zeile.push(`${ious.map((v) => rund(v, 2)).join("/")}·${z2(erde)}`);
        if (!(ious.every((v) => v >= 0.8) && erde <= 3)) fehler.push(`d ${d} ${JSON.stringify(ab)}: ${ious.map((v) => rund(v, 2)).join("/")}, Erde ${z2(erde)} m²`);
      }
      werte.push(`d ${d}: ${zeile.join(" ")}`);
    }
    pruefe("C12 nach der Prüfung, Winterbild: ein Beet genau, 0,3 bis 0,6 m über das Pflaster oder 0,3 und 0,6 m zu schmal gezeichnet – Stellplatz, Terrasse und Weg je IoU ≥ 0,8, unter befestigten Funden höchstens 3 m² Beet-Erde (in allen 4 Abwandlungen; IoU Stellplatz/Terrasse/Weg · m² Erde)", fehler.length === 0, (fehler.length ? "verfehlt: " + fehler.join("; ") + " · " : "") + werte.join(" | "));
    // Was die Farbe nicht mehr auffängt: ein Beet 0,8 m über dem 1 m breiten Weg.
    const weit = KOMBI.map((ab) => { const e = bild("beetAmPflasterWinter", ab).e; const b = beeteAmPflaster(e, 0.8); return iouStelle(rechne("beetAmPflasterWinter", ab, { bekannt: { rasen: b, beete: b } }), "weg"); });
    hinweisOffen(`C12 nach der Prüfung: ein Beet 0,8 m über einen 1 m breiten Weg gezeichnet (mehr als die 0,6 m, in denen die Kante nachgezogen wird) – der Weg kommt verkürzt: IoU ${weit.map((v) => rund(v, 2)).join(", ")} (Bauplan 8.10)`);
  }

  // (b) Sommer: Das Beet ist bepflanzt („unklar“) – es nimmt dem Pflaster
  // nichts. Wie weit es auch über das Pflaster oder zu schmal gezeichnet
  // ist: Stellplatz, Terrasse und Weg kommen wie ohne gezeichnetes Beet
  // (IoU höchstens 0,05 schlechter), der Weg mitten durchs Beet kommt (IoU ≥
  // 0,8). Vorher schnitt das Beet sie ab, und der Weg im Beet kam nie.
  {
    const fehler = [], werte = [];
    for (const ab of KOMBI) {
      const ohne = rechne("beetAmPflasterSommer", ab);
      const grund = [...STELLEN, "wegImBeet"].map((st) => iouStelle(ohne, st));
      for (const d of [0, 0.45, 0.8, -0.6]) {
        const e = ohne.e, b = beeteAmPflaster(e, d);
        const x = rechne("beetAmPflasterSommer", ab, { bekannt: { rasen: b, beete: b } });
        const ious = [...STELLEN, "wegImBeet"].map((st) => iouStelle(x, st));
        werte.push(`d ${d}: ${ious.map((v) => rund(v, 2)).join("/")}`);
        if (!(ious.every((v, i) => v >= grund[i] - 0.05) && ious[3] >= 0.8)) fehler.push(`${JSON.stringify(ab)} d ${d}: ${ious.map((v) => rund(v, 2)).join("/")} (ohne Beet ${grund.map((v) => rund(v, 2)).join("/")})`);
      }
    }
    pruefe("C12 nach der Prüfung, Sommerbild: Beete genau, 0,45 und 0,8 m über das Pflaster oder 0,6 m zu schmal gezeichnet – Stellplatz, Terrasse, Weg wie ohne Beet (IoU höchstens 0,05 schlechter), der Weg durchs Beet kommt (IoU ≥ 0,8), in allen 4 Abwandlungen (IoU Stellplatz/Terrasse/Weg/Weg im Beet)", fehler.length === 0, (fehler.length ? "verfehlt: " + fehler.join("; ") + " · " : "") + werte.join(" · "));
  }

  // (c) Sagt die Farbe nichts (ein Holzsteg an brauner Erde – fast gleich
  // gefärbt), gilt die gezeichnete Kante: genau dasselbe wie mit dem Beet
  // unter „befestigt“ (so rechnete C12). Ein Beet über dem Steg schneidet
  // ihn dann weiter ab – eine bekannte Grenze.
  {
    const anders = [];
    for (const ab of KOMBI) {
      const e = bild("beetAmHolzWinter", ab).e;
      for (const d of [0, 0.3, -0.3]) {
        const b = [lokalUtm(e, L.beetGezeichnet("holzsteg", d))];
        const neu = rechne("beetAmHolzWinter", ab, { bekannt: { rasen: b, beete: b } });
        const wieGezeichnet = rechne("beetAmHolzWinter", ab, { bekannt: { rasen: b, befestigt: b } });
        if (JSON.stringify(neu.erg.befestigt) !== JSON.stringify(wieGezeichnet.erg.befestigt)) anders.push(`${JSON.stringify(ab)} d ${d}`);
      }
    }
    pruefe("C12 nach der Prüfung: Holzsteg an brauner Erde (die Farbe sagt nichts) – es gilt die gezeichnete Kante, genau wie mit dem Beet als bekannte Fläche (Steg genau, 0,3 m darüber, 0,3 m zu schmal; 4 Abwandlungen)", anders.length === 0, anders.join("; "));
    const ueber = KOMBI.map((ab) => { const e = bild("beetAmHolzWinter", ab).e; const b = [lokalUtm(e, L.beetGezeichnet("holzsteg", 0.45))]; return iouStelle(rechne("beetAmHolzWinter", ab, { bekannt: { rasen: b, beete: b } }), "holzsteg"); });
    hinweisOffen(`C12 nach der Prüfung: Ein Holzsteg (1 m) an fast gleich gefärbter Erde, das Beet 0,45 m darüber gezeichnet – die Farbe sagt nichts, es gilt die gezeichnete Kante: IoU ${ueber.map((v) => rund(v, 2)).join(", ")} (meist kein Steg). Bauplan 8.10.`);
  }

  // (d) Beete IN Terrassen: ein kleines Beet mitten in einer Terrasse (0,8 ×
  // 0,8 m – ein Loch, das bis 1 m² gefüllt würde) und eines, das als Bucht in
  // eine große Terrasse reicht (das Vereinfachen kürzte sonst quer darüber
  // ab). Winter (kahle Erde) und Sommer (bepflanzt): Beide bleiben frei –
  // höchstens ein Viertel unter befestigten Funden (die Randbildpunkte; ein
  // Rand von einem Bildpunkt ist beim kleinen Beet schon die Hälfte). Ohne
  // gezeichnete Beete lägen sie darunter (Gegenprobe).
  {
    const R4 = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];
    const fehler = [], werte = [];
    for (const fall of ["beetImPflasterWinter", "beetImPflasterSommer"]) {
      for (const ab of KOMBI) {
        const e = bild(fall, ab).e;
        const ringe = [L.BEETE_IN_PFLASTER.klein, L.BEETE_IN_PFLASTER.bucht].map((b) => lokalUtm(e, R4(...b)));
        const anteile = (x) => ringe.map((r) => L.anteilMaske(L.maskeAusRingen(x.r, [r]), L.maskeAusRingen(x.r, x.erg.befestigt.map((f) => f.ring))));
        const mit = anteile(rechne(fall, ab, { bekannt: { rasen: ringe, beete: ringe } })), ohne = anteile(rechne(fall, ab));
        werte.push(`${fall.endsWith("Winter") ? "W" : "S"} ${mit.map((a) => `${rund(100 * a, 0)} %`).join("/")} (ohne ${ohne.map((a) => `${rund(100 * a, 0)} %`).join("/")})`);
        if (!(mit.every((a) => a <= 0.25) && ohne[0] >= 0.8)) fehler.push(`${fall} ${JSON.stringify(ab)}`);
      }
    }
    pruefe("C12 nach der Prüfung: ein kleines Beet mitten in einer Terrasse und ein Beet als Bucht in einer Terrasse bleiben frei (höchstens 25 % unter befestigten Funden, die Randbildpunkte) – im Winter wie im Sommer; ohne gezeichnetes Beet läge das kleine darunter (≥ 80 %); 4 Abwandlungen (klein/Bucht)", fehler.length === 0, (fehler.length ? "verfehlt: " + fehler.join("; ") + " · " : "") + werte.join(" · "));
  }

  // (e) Zwei gezeichnete Flächen, die sich überlappen (ein Beet halb unter
  // einer Terrasse – durch die Stapelfolge üblich): Auch der Überlapp gehört
  // zu keinem Rasen (jede Fläche zählt für sich ganz – gemeinsam
  // gerade-ungerade gefüllt höbe er sich auf).
  {
    const x0 = rechne("testgarten");
    const q = (a, b, c, d) => rechteckUtm(x0.e, a, b, c, d);
    // (Der Überlapp ist 3 × 3 m groß – gemeinsam gefüllt läge dort ein
    // eigenes Rasen-Stück, größer als die Mindestgröße von 4 m².)
    const eins = q(20, 3, 25, 8), zwei = q(22, 5, 27, 10), ueberlapp = q(22, 5, 25, 8);
    const x = rechne("testgarten", {}, { bekannt: { rasen: [eins, zwei] } });
    const unter = L.anteilMaske(L.maskeAusRingen(x.r, [ueberlapp]), L.maskeAusRingen(x.r, x.erg.rasen.map((f) => f.ring)));
    const ganz = L.anteilMaske(L.maskeAusRingen(x.r, [eins, zwei]), L.maskeAusRingen(x.r, x.erg.rasen.map((f) => f.ring)));
    const vorher = L.anteilMaske(L.maskeAusRingen(x0.r, [ueberlapp]), L.maskeAusRingen(x0.r, x0.erg.rasen.map((f) => f.ring)));
    pruefe("C12 nach der Prüfung: zwei gezeichnete Beete, die sich überlappen (je 5 × 5 m, Überlapp 3 × 3 m) – auch der Überlapp liegt unter keinem Rasen (höchstens 10 %; ohne die Beete Rasen), die Beete zusammen ebenso", unter <= 0.1 && ganz <= 0.1 && vorher >= 0.9, `Überlapp ${rund(100 * unter, 1)} % (ohne Beete ${rund(100 * vorher, 1)} %), beide ${rund(100 * ganz, 1)} %`);
  }

  // (e2) Draußen fällt nur Erde heraus, die am Beet hängt: Fleckiges
  // Pflaster (Flecken in der Farbe der Beet-Erde, 0,45 × 0,45 m, 0,3 m vom
  // Beet entfernt – im Band, in dem die Kante nachgezogen wird) behält seine
  // Flecken – sonst rissen sie Löcher in die Terrasse, und sie käme in
  // Stücken. Eine kleine Szene mit genau gesetzten Stoffen (Winter: die
  // Beet-Erde ist „nicht grün und flach“).
  {
    const ERDE_W = [124, 118, 106, 127];
    // Terrasse x 2–14, y 2–8 (örtlich ab Nordwest, y nach Süden); das Beet
    // südlich daran (y 8–11); 6 Flecken in der Terrasse bei y 7,25–7,7
    const fleck = (x, y) => y >= 7.25 && y < 7.7 && [3, 5, 7, 9, 11, 12.5].some((x0) => x >= x0 && x < x0 + 0.45);
    const sz = kleineSzene(16, (x, y) => (x >= 2 && x < 14 && y >= 2 && y < 8 ? (fleck(x, y) ? ERDE_W : PFLASTER_F) : x >= 2 && x < 14 && y >= 8 && y < 11 ? ERDE_W : RASEN_F));
    const beet = [sz.utm(2, 8), sz.utm(14, 8), sz.utm(14, 11), sz.utm(2, 11), sz.utm(2, 8)];
    const erg = F.erkenneFlaechen(sz.r, { jahreszeit: "winter", grundstueck: [sz.ring], gebaeude: [], bekannt: { rasen: [beet], beete: [beet] } });
    const flecken = new Uint8Array(sz.r.breite * sz.r.hoehe);
    for (let j = 0; j < sz.r.hoehe; j++) for (let i = 0; i < sz.r.breite; i++) {
      const [o, n] = sz.r.zuUtm([i + 0.5, j + 0.5]);
      if (fleck(o - 400000.05, 5750000.1 - n)) flecken[j * sz.r.breite + i] = 1;
    }
    const terrassen = erg.befestigt.filter((f) => f.flaeche >= 30);
    const unter = L.anteilMaske(flecken, L.maskeAusRingen(sz.r, terrassen.map((f) => f.ring)));
    pruefe("C12 nach der Prüfung: fleckiges Pflaster am Beet (6 Flecken in der Farbe der Beet-Erde, 0,45 × 0,45 m, 0,3 m vom Beet) – die Terrasse kommt als ein Stück und behält ihre Flecken (mindestens 80 % darunter); draußen fällt nur Erde heraus, die am Beet hängt", terrassen.length === 1 && !terrassen[0].merkmale.includes("geteilt") && unter >= 0.8, `${erg.befestigt.map((f) => `${f.typ} ${rund(f.flaeche, 1)} m² ${f.merkmale.join(",")}`).join(" · ")}; Flecken ${rund(100 * unter, 0)} % darunter`);
  }

  // (f) Rechenzeit: Die Kante nachzuziehen kostet im Fall
  // „beetAmPflasterWinter“ (4 Beete, 0,3 m über das Pflaster gezeichnet)
  // gemessen gut 10 ms je Lauf (Abstände 3 ms, das Band 5 ms, „verboten“
  // 2 ms; ein Lauf dauert 40 bis 100 ms – je nach Last). Gemessen wie oben:
  // 9-mal ein Lauf mit den Beeten zwischen zwei ohne, der Median der
  // Differenzen. Höchstens 50 ms mehr (ohne die Vergleichsfarben je Block
  // wären es gut 80 ms).
  {
    const xb = rechne("beetAmPflasterWinter");
    const b = beeteAmPflaster(xb.e, 0.3);
    const opt = { jahreszeit: "winter", flug: xb.e.flug, grundstueck: xb.e.grundstueck, gebaeude: xb.e.gebaeude };
    const lauf = (o) => { const t = performance.now(); F.erkenneFlaechen(xb.r, o); return performance.now() - t; };
    const differenzen = [];
    for (let i = 0; i < 9; i++) { const a = lauf(opt), m = lauf({ ...opt, bekannt: { beete: b } }), c = lauf(opt); differenzen.push(m - (a + c) / 2); }
    const mehr = median(differenzen);
    pruefe(`C12 nach der Prüfung, Rechenzeit: 4 gezeichnete Beete im Winterbild (die Kante nachziehen) kosten in erkenneFlaechen höchstens 50 ms mehr (${(xb.r.breite * xb.r.hoehe).toLocaleString("de-DE")} Bildpunkte)`, mehr <= 50, `Mehraufwand ${z2(mehr)} ms (Median der Differenzen)`);
  }

  // (g) Ein von Hand gezeichnetes Gebäude über einem Pool (Gebäude sind für
  // den Pool bekannt): Der Pool wird nicht mehr gefunden.
  {
    const x0 = rechne("testgarten");
    const haus = rechteckUtm(x0.e, 29.5, 23.5, 34.5, 28.5);
    const x = rechne("testgarten", {}, { bekannt: { pool: [haus] } });
    pruefe("C12 nach der Prüfung: ein von Hand gezeichnetes Gebäude über dem Pool (Test-Garten) – kein Pool mehr gefunden; ohne es der Pool", x0.erg.pools.length >= 1 && x.erg.pools.length === 0, `${x0.erg.pools.length} → ${x.erg.pools.length} Pools`);
  }
}

// kleine Hilfen für die Geometrie der Prüfungen
function kreis([x, y], r, n = 48) {
  const ring = [];
  for (let i = 0; i < n; i++) ring.push([x + r * Math.cos((2 * Math.PI * i) / n), y + r * Math.sin((2 * Math.PI * i) / n)]);
  ring.push(ring[0].slice());
  return ring;
}
function rechteckUtm(e, x0, y0, x1, y1) {
  return [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map((p) => e.szene.zuUtm(p));
}
function imRing(p, ring) {
  let innen = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) innen = !innen;
  }
  return innen;
}

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
