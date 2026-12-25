// =========================================================================
// Test des Bausteins src/schatten.js – ohne Browser, ohne Netz
// -------------------------------------------------------------------------
// schatten.js rechnet schnell und etwas vereinfacht: je Linie eine Fahrt von
// der Sonne weg. Geprüft wird dreifach:
//
// 1. Von Hand: eine einzige Reihe von Zellen mit einer Mauer oder einer Krone
//    darin – wo der Schatten anfängt und aufhört, lässt sich ausrechnen (auch
//    für höhere Ziele und in allen vier Himmelsrichtungen) –, eine Mauer genau
//    über Eck, tausende zufällige Raster gegen dieselben Regeln ohne jede
//    Abkürzung und der Schatten eines Blocks gegen die reine Geometrie.
// 2. An künstlichen Gärten (tests/sonne-kuenstlich.mjs): Wiese, Mauer, Baum,
//    Hecke, eine ganze Siedlung – auch gedreht, an anderen Orten in NRW und
//    mit groben Höhen – und an den echten Höhen eines Wohnblocks in Coesfeld
//    (tests/daten/, öffentlicher Ort): gegen einen eigenen Strahl je Ziel
//    (tests/sonne-bezug.mjs). Dazu Takt und Stichtage gegen viel mehr Tage und
//    Uhrzeiten, die Richtung im Messnetz und bekannte Grenzen (Hang).
// 3. Das Drumherum: Nur die Linien durchs Grundstück zu rechnen ändert nichts,
//    die Summen je Monat stimmen auf die Minute, die Rechnung in Häppchen
//    ergibt dasselbe, die Eingabe bleibt unverändert – und die Rechenzeit.
//
// Sollwerte: Bauplan 4.3 und 4.4; was davon nachgemessen und angepasst wurde,
// steht in 9.2.
// Aufruf: npm test (oder node tests/schatten.test.mjs)
// =========================================================================
import { readFileSync } from "node:fs";
import { isDeepStrictEqual as gleich } from "node:util";

const S = await import(new URL("../src/schatten.js", import.meta.url).href);
const Z = await import(new URL("../src/sonne.js", import.meta.url).href);
const H = await import(new URL("../src/hoehen.js", import.meta.url).href);
const K = await import(new URL("./sonne-kuenstlich.mjs", import.meta.url).href);
const { strahl, linieZurueck, bezug, testTage, stundenIm, unterschied, alsText } = await import(new URL("./sonne-bezug.mjs", import.meta.url).href);
const { zufallsfolge } = await import(new URL("./kuenstlich.mjs", import.meta.url).href);

let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };
// Bekannte Grenzen: kein Fehler, aber sichtbar in der Ausgabe.
const hinweisOffen = (text) => console.log("HINWEIS (offen) " + text);
const etwa = (a, soll, spiel) => Number.isFinite(a) && Math.abs(a - soll) <= spiel;
const de = (v, stellen = 1) => v.toFixed(stellen).replace(".", ",");
const RAD = Math.PI / 180;
const { gartenjahr: GARTENJAHR, herbst: HERBST } = Z.STANDARD.zeitraeume;
// Die 6 Stichtage der Vergleiche mit dem Strahl: der 15. von April bis September
const SECHS = { monate: GARTENJAHR, tageJeMonat: [15] };
// Licht je Ziel (in ihrer Reihenfolge) bei einem Sonnenstand
const jeZiel = (raster, stand, tau, optionen) => { const l = S.lichtFuerStand(raster, stand, tau, optionen); return Array.from(raster.ziele, (q) => l[q]); };
// Sind zwei Zahlenreihen gleich – bis auf höchstens „spiel“?
const reihenGleich = (a, b, spiel = 0) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= spiel);

// =========================================================================
// 1. Von Hand nachgerechnet: eine Reihe von 60 Zellen
// =========================================================================
// Die Sonne steht am Anfang der Reihe, so hoch, dass der Strahl je Zelle (0,5
// m) um 0,25 m steigt. In Zelle 5 steht das Hindernis, dahinter ist Boden.
// Rückgabe: Licht je Zelle – Stelle d ist die Zelle d Schritte hinter ihm.
// himmel: wo die Sonne steht; die Reihe liegt dann in dieser Richtung.
// rechne: womit gerechnet wird – schatten.js oder der Strahl der Tests.
// nur: allein die Zelle so viele Schritte hinter dem Hindernis ist ein Ziel.
const STAND_HALB = Math.atan(0.5) / RAD; // Höhe mit Steigung 1 : 2
const mitStrahl = (raster, stand, tau) => Float32Array.from(raster.ziele, (q) => strahl(raster, q, stand, tau));
function reihe({ h, unten = 0, krone = false, zielZ = 0.1, himmel = "sued", tau = 0.25, davor = [], rechne = S.lichtFuerStand, nur }) {
  const n = 60, quer = himmel === "ost" || himmel === "west";
  // Die Reihe zählt von der Sonne weg; im Raster beginnt sie je nach Himmel
  // unten (Süden), oben (Norden), rechts (Osten) oder links (Westen).
  const zelle = (i) => (himmel === "sued" || himmel === "ost" ? n - 1 - i : i);
  const raster = { spalten: quer ? n : 1, zeilen: quer ? 1 : n, zelle: 0.5, h: new Float32Array(n), unten: new Float32Array(n), krone: new Uint8Array(n), zielZ: new Float32Array(n).fill(zielZ), zielZmax: zielZ, ziele: Int32Array.from({ length: n }, (_, i) => i), box: quer ? { x0: 0, x1: n - 1, y0: 0, y1: 0 } : { x0: 0, x1: 0, y0: 0, y1: n - 1 } };
  for (const [i, hoehe, u, k] of [[5, h, unten, krone], ...davor]) { raster.h[zelle(i)] = hoehe; raster.unten[zelle(i)] = u; raster.krone[zelle(i)] = k ? 1 : 0; }
  if (nur !== undefined) { const z = zelle(5 + nur); raster.ziele = Int32Array.of(z); raster.box = quer ? { x0: z, x1: z, y0: 0, y1: 0 } : { x0: 0, x1: 0, y0: z, y1: z }; }
  const azimutGitter = { nord: 0, ost: 90, sued: 180, west: 270 }[himmel];
  const licht = rechne(raster, { azimutGitter, hoehe: STAND_HALB }, tau);
  return Array.from({ length: n - 5 }, (_, d) => licht[zelle(5 + d)]);
}
// Die Schritte, in denen genau dieser Wert steht, als „von–bis“ (oder „–“)
const strecke = (licht, wert) => { const d = licht.map((l, i) => (l === Math.fround(wert) ? i : -1)).filter((i) => i >= 0); return d.length ? (d.at(-1) - d[0] + 1 === d.length ? `${d[0]}–${d.at(-1)}` : `Lücken ${d}`) : "–"; };
{
  // Mauer 5 m: Der Strahl zu einem Ziel d Zellen dahinter tritt an ihrer nahen
  // Kante in 0,1 + (d − 0,5) · 0,25 m Höhe ein – bis d = 20 unter 5 m.
  const mauer = reihe({ h: 5 });
  pruefe("Von Hand: Eine 5 m hohe Mauer wirft bei Steigung 1 : 2 genau 20 Zellen Schatten (h / tan(Höhe), gemessen ab ihrer Kante – K2), dahinter ist Sonne", strecke(mauer.slice(1), 0) === "0–19" && mauer.slice(21).every((l) => l === 1), `Schatten in den Zellen ${strecke(mauer, 0)}`);
  pruefe("… für ein Ziel auf 1,1 m Höhe 16 Zellen", strecke(reihe({ h: 5, zielZ: 1.1 }).slice(1), 0) === "0–15", strecke(reihe({ h: 5, zielZ: 1.1 }), 0));

  // Krone von 2 bis 5 m: Der Strahl zu einem Ziel d Zellen dahinter durchläuft
  // die Zelle der Krone von 0,1 + (d − 0,5) · 0,25 bis 0,1 + (d + 0,5) · 0,25 m
  // Höhe. Bis d = 7 geht er ganz darunter durch, ab d = 21 ganz darüber.
  const krone = reihe({ h: 5, unten: 2, krone: true });
  pruefe("Von Hand: Eine Krone von 2 bis 5 m Höhe wirft ihren Schatten erst ab der 8. bis zur 20. Zelle – davor scheint die Sonne unter ihr durch, danach über sie", strecke(krone, 0.25) === "8–20" && strecke(krone.slice(0, 8), 1) === "0–7" && krone.slice(21).every((l) => l === 1), `Kronenschatten ${strecke(krone, 0.25)}`);
  pruefe("… für ein Ziel auf 1,1 m Höhe von der 4. bis zur 16. (K1: der Strahl trifft die Krone weiter oben)", strecke(reihe({ h: 5, unten: 2, krone: true, zielZ: 1.1 }), 0.25) === "4–16", strecke(reihe({ h: 5, unten: 2, krone: true, zielZ: 1.1 }), 0.25));
  pruefe("… eine Krone fast bis zum Boden beschattet auch den Boden direkt unter sich", strecke(reihe({ h: 5, unten: 0.2, krone: true }), 0.25) === "0–20", strecke(reihe({ h: 5, unten: 0.2, krone: true }), 0.25));
  pruefe("Licht durch die Krone: genau „tau“ – belaubt 3 %, kahl die Hälfte", strecke(reihe({ h: 5, unten: 2, krone: true, tau: 0.03 }), 0.03) === "8–20" && strecke(reihe({ h: 5, unten: 2, krone: true, tau: 0.5 }), 0.5) === "8–20");

  // Zwei Hindernisse hintereinander (das zweite steht in Zelle 0, also 5 Zellen
  // näher zur Sonne)
  const zweiKronen = reihe({ h: 5, unten: 2, krone: true, davor: [[0, 5, 2, true]] });
  pruefe("Zwei Kronen hintereinander: Das Licht zählt nur einmal „tau“, der Schatten reicht vom Anfang des einen bis zum Ende des anderen", strecke(zweiKronen, 0.25) === "3–20", strecke(zweiKronen, 0.25));
  const kroneVorMauer = reihe({ h: 5, davor: [[0, 9, 2, true]] });
  pruefe("Mauer und Krone zusammen: Wo die Mauer Schatten wirft, ist es ganz dunkel; dahinter gilt noch die Krone", strecke(kroneVorMauer.slice(1), 0) === "0–19" && strecke(kroneVorMauer, 0.25) === "21–31", `Mauer ${strecke(kroneVorMauer.slice(1), 0)}, danach Krone ${strecke(kroneVorMauer, 0.25)}`);
  const himmel = ["nord", "ost", "west"];
  pruefe("Von Norden, Osten und Westen her kommt überall dasselbe heraus wie von Süden", himmel.every((r) => gleich(reihe({ h: 5, himmel: r }), mauer) && gleich(reihe({ h: 5, unten: 2, krone: true, himmel: r }), krone)));
  const beides = [{ h: 5 }, { h: 5, zielZ: 1.1 }, { h: 5, unten: 2, krone: true }, { h: 5, unten: 2, krone: true, zielZ: 1.1 }, { h: 5, davor: [[0, 9, 2, true]] }, { h: 5, unten: 2, krone: true, himmel: "west" }];
  pruefe("Der Strahl der Tests (sonne-bezug.mjs) trifft in denselben Reihen genau dieselben Zellen", beides.every((r) => gleich(reihe({ ...r, rechne: mitStrahl }), reihe(r))));
  pruefe("Jedes Ziel für sich allein gerechnet: dasselbe Licht – auch dort, wo der Schatten gerade noch hinreicht", beides.every((r) => reihe(r).slice(0, 40).every((l, d) => reihe({ ...r, nur: d })[d] === l)));
}
{
  // Ein Ziel mit einer Krone dahinter (von der Sonne aus gesehen): Sie zählt
  // nicht – auch nicht für ein hohes Ziel, das „vorausschaut“.
  const raster = { spalten: 1, zeilen: 20, zelle: 0.5, h: new Float32Array(20), unten: new Float32Array(20), krone: new Uint8Array(20), zielZ: new Float32Array(20).fill(0.1), zielZmax: 2.1, ziele: Int32Array.of(12), box: { x0: 0, x1: 0, y0: 12, y1: 12 } };
  raster.h[12] = 2; raster.zielZ[12] = 2.1; // eine Hecke, 2 m hoch
  raster.h[10] = 6; raster.krone[10] = 1; raster.unten[10] = 0.5; // ein Baum 1 m nördlich davon
  pruefe("Ein Baum hinter dem Ziel (von der Sonne weg) nimmt ihm kein Licht – auch keinem hohen Ziel", jeZiel(raster, { azimutGitter: 180, hoehe: STAND_HALB }, 0.03)[0] === 1);
}
{
  // Eine Mauer genau über Eck: Ihre Zellen berühren sich nur an den Ecken
  // (Spalte + Zeile = 40). Die Sonne steht quer dazu im Südosten; das Licht
  // geht je Schritt eine Zelle nach Westen und eine nach Norden – jede zweite
  // Linie träfe keine Zelle der Mauer. Ein Schritt ist hier 0,707 m lang.
  const n = 40, zahl = n * n, raster = { spalten: n, zeilen: n, zelle: 0.5, h: new Float32Array(zahl), unten: new Float32Array(zahl), krone: new Uint8Array(zahl), zielZ: new Float32Array(zahl).fill(0.1), zielZmax: 0.1, box: { x0: 0, x1: n - 1, y0: 0, y1: n - 1 }, ziele: Int32Array.from({ length: zahl }, (_, k) => k) };
  for (let x = 1; x < n; x++) raster.h[(n - x) * n + x] = 2;
  const licht = S.lichtFuerStand(raster, { azimutGitter: 135, hoehe: 25 }, 0.03);
  // Schatten bis (2 − 0,1) / tan(25°) = 4,07 m hinter der Mauer: In der Mitte
  // jeder Linie durch die Zellen zählen, wie viele halbe Diagonalen das sind.
  const hinter = (a) => { const l = new Set(); for (let x = 8; x < 20; x++) { const y = n - a - x; if (y >= 8 && y < 32) l.add(licht[y * n + x]); } return [...l]; };
  const dunkel = Array.from({ length: 20 }, (_, i) => hinter(i + 1));
  const bis = dunkel.findIndex((l) => !gleich(l, [0]));
  pruefe("Schmale Mauer genau über Eck: Zwischen ihren Zellen schlüpft kein Licht durch (K3) – der Schatten ist lückenlos und gut 4 m breit", bis >= 10 && bis <= 12 && dunkel.slice(bis + 1).every((l) => gleich(l, [1])), `${bis} Reihen zu 0,35 m dunkel`);
}

{
  // Zufällige kleine Raster (feste Saat): Mauern, Kronen, hohe und niedrige
  // Ziele in jeder Mischung, Sonne aus jeder Richtung – gegen dieselben Regeln,
  // für jedes Ziel einzeln und ohne Abkürzung gerechnet.
  const zufall = zufallsfolge(20271225), ganz = (a, b) => a + Math.floor(zufall() * (b - a + 1));
  let verglichen = 0, falsch = 0;
  for (let lauf = 0; lauf < 3000; lauf++) {
    const spalten = ganz(1, 24), zeilen = ganz(1, 24), zahl = spalten * zeilen, voll = zufall() * 0.5;
    const raster = { spalten, zeilen, zelle: 0.5, h: new Float32Array(zahl), unten: new Float32Array(zahl), krone: new Uint8Array(zahl), zielZ: new Float32Array(zahl), zielZmax: 0 };
    for (let k = 0; k < zahl; k++) {
      if (zufall() < voll) raster.h[k] = zufall() < 0.5 ? 3 * zufall() : 3 + 9 * zufall();
      if (raster.h[k] >= 3 && zufall() < 0.6) { raster.krone[k] = 1; raster.unten[k] = 0.6 * zufall() * raster.h[k]; }
      raster.zielZ[k] = (raster.krone[k] ? 0 : raster.h[k]) + 0.1;
    }
    const [x0, y0] = [ganz(0, spalten - 1), ganz(0, zeilen - 1)], [x1, y1] = [ganz(x0, spalten - 1), ganz(y0, zeilen - 1)], hoechstens = 0.1 + 6 * zufall();
    raster.box = { x0, x1, y0, y1 };
    raster.ziele = Int32Array.from(raster.h.keys()).filter((k) => k % spalten >= x0 && k % spalten <= x1 && k >= y0 * spalten && k < (y1 + 1) * spalten && raster.zielZ[k] <= hoechstens);
    for (const k of raster.ziele) raster.zielZmax = Math.max(raster.zielZmax, raster.zielZ[k]);
    const stand = { azimutGitter: zufall() < 0.3 ? 45 * ganz(0, 8) : 360 * zufall(), hoehe: 3 + 80 * zufall() }, tau = zufall();
    jeZiel(raster, stand, tau).forEach((l, i) => { verglichen++; if (l !== Math.fround(linieZurueck(raster, raster.ziele[i], stand, tau))) falsch++; });
  }
  pruefe("3.000 zufällige Raster: an jedem Ziel genau dasselbe wie nach denselben Regeln, für jedes Ziel einzeln und ohne Abkürzung", verglichen > 30000 && falsch === 0, `${verglichen.toLocaleString("de-DE")} Ziele, ${falsch} anders`);
}

// =========================================================================
// 2. Künstliche Gärten
// =========================================================================
// Ein Fall fertig zum Rechnen: Eingabe, Raster (Festlegungen G und H) und Ort
const fall = (name, abwandlung) => { const e = K.eingabe(name, abwandlung); return { ...e, raster: K.rasterNachPlan(e) }; };
const anStelle = (f, x, y) => { // Nummer des Ziels an der Stelle (x, y) Meter von der Mitte des Grundstücks
  const { gitter, ort, raster } = f;
  const q = Math.floor((gitter.nord - ort.mitteUtm[1] - y) / 0.5) * raster.spalten + Math.floor((ort.mitteUtm[0] + x - gitter.west) / 0.5);
  return raster.ziele.indexOf(q);
};

// Die Mitte einer Zelle in Metern nach Osten und Norden, von der Mitte des
// Grundstücks aus
const ostNord = ({ gitter, ort, raster }, q) => [((q % raster.spalten) + 0.5) * 0.5 + gitter.west - ort.mitteUtm[0], gitter.nord - (Math.floor(q / raster.spalten) + 0.5) * 0.5 - ort.mitteUtm[1]];
// Das Vieleck, das ein Gummiband um diese Punkte bildet – als Liste seiner
// Kanten [Anfang, Richtung nach innen (1 m lang)]
function huelle(punkte) {
  const kanten = [];
  for (const a of punkte) for (const b of punkte) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 1e-9) continue;
    const innen = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    // Eine Kante ist es, wenn alle Punkte auf derselben Seite liegen.
    if (punkte.every((p) => (p[0] - a[0]) * innen[0] + (p[1] - a[1]) * innen[1] >= -1e-9)) kanten.push([a, innen]);
  }
  return kanten;
}

// --- Die Bausteine der Tests selbst -------------------------------------------
{
  const f = fall("beet-im-kronenschatten"), art = (x, y) => { const q = f.raster.ziele[anStelle(f, x, y)]; return [f.raster.krone[q], +f.raster.h[q].toFixed(2), +f.raster.zielZ[q].toFixed(2)]; };
  pruefe("Test-Raster nach den Festlegungen G und H: Krone (Zielpunkt am Boden), Beet, Hecke und Rasen (Zielpunkt auf der Oberfläche)", gleich(art(0.25, -5.75), [1, 11.75, 0.1]) && gleich(art(0.25, 2.25), [0, 0.65, 0.75]) && gleich(art(0.25, 7.25), [0, 2.05, 2.15]) && gleich(art(15.25, 10.25), [0, 0.05, 0.15]), [art(0.25, -5.75), art(0.25, 2.25), art(0.25, 7.25), art(15.25, 10.25)].join(" · "));
  const arten = (name, abwandlung) => { const { raster } = fall(name, abwandlung); return { ziele: raster.ziele.length, kronen: raster.krone.reduce((a, b) => a + b, 0), hoch: raster.h.reduce((a, b) => Math.max(a, b), 0) }; };
  const neubau = arten("neubau"), glas = arten("gewaechshaus"), saum = arten("saum"), hecke = arten("hohe-hecke"), heckeImPlan = arten("hohe-hecke-im-plan"), ohne = arten("baum", { ohneKataster: true }), fehlt = arten("kataster-fehlt"), fehltOhne = arten("kataster-fehlt", { ohneKataster: true });
  pruefe("… Haus ohne Höhe mit 7 m, Gewächshaus kein Hindernis (alle Zellen Ziele), Dachüberstand ohne Ziel, 4-m-Hecke massiv (nur im Höhenmodell wie im Plan), ohne Kataster keine Krone; ein Haus, das im Kataster fehlt, wird eine Krone", neubau.hoch === 7 && neubau.ziele === 4800 - 480 && glas.ziele === 1600 && glas.hoch < 0.1 && saum.ziele === 4800 - 28 * 20 && hecke.kronen === 0 && heckeImPlan.kronen === 0 && hecke.hoch > 4 && ohne.kronen === 0 && fehlt.kronen === 480 && fehltOhne.kronen === 0, JSON.stringify({ neubau, glas, saum, hecke, ohne, fehlt }));
  const viele = K.eingabe("kataster-500");
  pruefe("… der Fall „kataster-500“: 500 Einträge ohne das eigene Haus, das erst die zweite Anfrage bringt", viele.gebaeude.length === 500 && viele.gebaeude.every((g) => !g.imGrundstueck) && viele.gebaeudeNah.length === 1 && viele.gebaeudeNah[0].imGrundstueck);
}

// --- Wiese ----------------------------------------------------------------------
{
  const f = fall("frei"), tage = testTage(f.ort), r = S.rechneTage(f.raster, tage);
  // Von Hand: je Monat die Dauer aller Sonnenstände, Mittel der beiden Tage
  const soll = r.monate.map((monat) => { const s = [0, 0, 0]; for (const t of tage.filter((x) => x.monat === monat)) for (const st of t.staende) s[st.abschnitt] += st.dauerH * 60 * t.gewicht; return s; });
  const nz = f.raster.ziele.length, je = (feld, m) => new Set(r[feld].slice(m * nz, (m + 1) * nz));
  const stimmt = r.monate.every((_, m) => gleich([...je("minuten", m)], [Math.round(soll[m][0] + soll[m][1] + soll[m][2])]) && gleich([...je("morgens", m)], [Math.round(soll[m][0])]) && Math.abs([...je("mittags", m)][0] - soll[m][1]) <= 0.5 && je("mittags", m).size === 1);
  pruefe("Freie Wiese: Jede Stelle hat genau so viele Minuten Sonne, wie die Sonne über 5° steht – jeden Monat, auch morgens und mittags", nz === 4800 && gleich(r.monate, [3, 4, 5, 6, 7, 8, 9, 10]) && stimmt, r.monate.map((m, i) => `${m}: ${de([...je("minuten", i)][0] / 60)} h`).join(", "));
  const abende = [[6, 8], [6, 23], [7, 8], [7, 23]].map(([monat, tag]) => { const s = Z.staendeDesTages({ jahr: 2027, monat, tag }, { breite: f.ort.breite, laenge: f.ort.laenge }).at(-1); return s.minuteOrt + 7.5; });
  pruefe("… im Sommer Sonne bis kurz vor 21 Uhr – das Mittel der vier Tage im Juni und Juli, bis zum Ende des letzten Zeitstücks", new Set(r.letzteSonne).size === 1 && r.letzteSonne[0] === Math.round(abende.reduce((a, b) => a + b, 0) / 4) && r.letzteSonne[0] > 1240 && r.letzteSonne[0] < 1280, `${Math.floor(r.letzteSonne[0] / 60)}:${String(r.letzteSonne[0] % 60).padStart(2, "0")} Uhr`);
}

// --- Block: Länge und Richtung des Schattens ----------------------------------------
{
  const f = fall("quader", { stufen: "keine" });
  // Sonne im Süden: Der Schatten reicht (6 − 0,1) / tan(Höhe) nach Norden. So
  // viele Zellen nördlich des Blocks (bis zur Grenze sind es 20) liegen darin:
  const zellen = [20, 25, 30, 35, 40, 45, 50, 60].map((hoehe) => {
    const licht = jeZiel(f.raster, { azimutGitter: 180, hoehe }, 0.03);
    const laenge = 5.9 / Math.tan(hoehe * RAD);
    let im = 0;
    while (im < 20 && licht[anStelle(f, 0.25, 5.25 + im * 0.5)] === 0) im++;
    return { hoehe, im, soll: Math.min(20, Math.ceil((laenge - 0.25) / 0.5)) };
  });
  pruefe("Block (6 m): Der Schatten nach Norden ist auf die Zelle genau h / tan(Höhe) lang – bei 20° bis 60° Sonnenhöhe", zellen.every((z) => z.im === z.soll), zellen.map((z) => `${z.hoehe}°: ${de(z.im / 2)} m`).join(", "));
}
for (const drehung of [0, 30]) {
  // Schräge Sonne, auch auf ein schräg stehendes Haus: Der Schatten eines
  // Blocks ist ein Vieleck – seine Grundfläche, um h / tan(Höhe) von der Sonne
  // weg verschoben, und alles dazwischen. Jede Zelle, deren Mitte darin liegt,
  // muss dunkel sein, jede andere hell; geirrt werden darf nur am Rand.
  const f = fall("quader", { drehung, stufen: "keine" }), c = Math.cos(drehung * RAD), n = Math.sin(drehung * RAD);
  const ecken = [[5, 5], [-5, 5], [-5, -5], [5, -5]].map(([x, y]) => [x * c - y * n, x * n + y * c]);
  let dunkel = 0, soll = 0, weit = 0;
  for (const azimutGitter of [100, 120, 135, 150, 170, 180, 200, 225, 240, 260]) for (const hoehe of [25, 35, 50]) {
    const laenge = 5.9 / Math.tan(hoehe * RAD), weg = [-Math.sin(azimutGitter * RAD) * laenge, -Math.cos(azimutGitter * RAD) * laenge];
    // Abstand eines Punkts zum Rand des Schattens (innen positiv): Er liegt im
    // Schatten, wenn der Weg von ihm zurück zur Sonne die Grundfläche trifft.
    const kanten = huelle([...ecken, ...ecken.map(([x, y]) => [x + weg[0], y + weg[1]])]);
    const licht = jeZiel(f.raster, { azimutGitter, hoehe }, 0.03);
    f.raster.ziele.forEach((q, i) => {
      const abstand = Math.min(...kanten.map(([[ax, ay], [nx, ny]]) => (ostNord(f, q)[0] - ax) * nx + (ostNord(f, q)[1] - ay) * ny));
      if (licht[i] === 0) dunkel++;
      if (abstand > 0) soll++;
      if ((licht[i] === 0) !== abstand > 0) weit = Math.max(weit, Math.abs(abstand));
    });
  }
  const zuViel = 100 * (dunkel / soll - 1);
  pruefe(`${drehung ? "… auch ein um 30° gedrehtes Haus" : "Block bei schräger Sonne (30 Sonnenstände)"}: Der Schatten ist das gerechnete Vieleck, höchstens 1 Zelle daneben – und ${drehung ? "höchstens 5 % zu groß" : "auf 2 % so groß (ohne K2 wäre er 6 % zu klein)"}`, weit <= 0.5 && zuViel >= -2 && zuViel <= (drehung ? 5 : 2), `${dunkel} statt ${soll} Zellen (${zuViel >= 0 ? "+" : "−"}${de(Math.abs(zuViel))} %), größter Irrtum ${de(weit, 2)} m vom Rand`);
}
for (const [ort, breite, laenge, abweichung] of [["Aachen", 50.78, 6.08, 2.26], ["Höxter", 51.77, 9.38, -0.3]]) {
  // Am wahren Mittag steht die Sonne genau im Süden: Der Schatten eines
  // Pfahls liegt auf dem Längengrad des Pfahls – im Messnetz also schräg.
  const f = fall("nordabweichung", { breite, laenge, stufen: "keine" });
  let zeit = Date.UTC(2027, 1, 15, 10);
  while (Z.sonnenstand(zeit, f.ort.breite, f.ort.laenge).azimut < 180) zeit += 10000;
  const s = Z.sonnenstand(zeit, f.ort.breite, f.ort.laenge);
  const licht = jeZiel(f.raster, { azimutGitter: s.azimut + f.ort.nordAbweichung, hoehe: s.hoehe }, 0.03);
  // Gerade durch den Pfahl, die am besten durch die Schattenzellen passt; und
  // wie weit ihre Länge (Ost–West, in Metern) im Mittel von der des Pfahls abweicht
  const pfahl = f.ort.mitteUtm.map((v) => v + 0.25);
  let xy = 0, yy = 0, neben = 0, n = 0;
  f.raster.ziele.forEach((q, i) => {
    if (licht[i] !== 0) return;
    const [x, y] = ostNord(f, q).map((v) => v - 0.25); // von der Mitte des Pfahls aus
    if (y < 0.4) return; // der Pfahl selbst
    xy += x * y; yy += y * y; n++;
    neben += (K.nachLngLat([pfahl[0] + x, pfahl[1] + y])[0] - K.nachLngLat(pfahl)[0]) * 111320 * Math.cos(f.ort.breite * RAD);
  });
  const winkel = Math.atan2(xy, yy) / RAD;
  pruefe(`Nordabweichung ${ort}: Am wahren Mittag zeigt der Schatten eines Pfahls nach geografisch Norden – im Messnetz ${de(abweichung, 2)}° daneben (± 0,5°)`, n > 20 && etwa(f.ort.nordAbweichung, abweichung, 0.02) && etwa(winkel, abweichung, 0.5) && Math.abs(neben / n) < 0.15, `${de(winkel, 2)}°, im Mittel ${de((100 * neben) / n, 0)} cm neben dem Längengrad, ${n} Zellen`);
}

// --- Mauer, Hecke, Baum: gegen den Strahl je Ziel --------------------------------------
{
  // Dicht hinter der Mauer entscheidet sich, ob ihr Schatten stimmt: die
  // Zellen bis 3 m nördlich davon, im mittleren Teil. Steht sie schräg zum
  // Raster, ist sie dort eine Treppe aus einzelnen Zellen.
  const texte = [];
  let stimmt = true;
  for (const drehung of [0, 17, 30, 45]) {
    const f = fall("mauer", { drehung }), c = Math.cos(drehung * RAD), n = Math.sin(drehung * RAD), tage = testTage(f.ort, SECHS);
    const nah = [...f.raster.ziele.keys()].filter((i) => { const [e, nord] = ostNord(f, f.raster.ziele[i]), x = e * c + nord * n, y = nord * c - e * n; return Math.abs(x) < 12 && y > -14.25 && y < -11.5 && f.raster.h[f.raster.ziele[i]] < 0.5; });
    const alle = stundenIm(S.rechneTage(f.raster, tage), GARTENJAHR);
    const u = unterschied(Float64Array.from(nah, (i) => alle[i]), stundenIm(bezug(f.raster, tage, { ziele: Int32Array.from(nah, (i) => f.raster.ziele[i]) }), GARTENJAHR));
    stimmt &&= nah.length > 230 && u.mittel <= 12 && u.groesste <= 45;
    texte.push(`${drehung}° ${alsText(u)}`);
  }
  pruefe("2-m-Mauer, 0,5 m dick, auch schräg zum Raster (0° bis 45°): bis 3 m dahinter im Mittel höchstens 12 min neben dem Strahl je Ziel (ohne K3 bis 48 min)", stimmt, texte.join(" · "));
}
{
  // Eine 4 m hohe Thuja ist dicht (Festlegung G) – ob sie nur im Höhenmodell
  // steht oder auch im Plan. Zum Vergleich dieselbe Zeile als Mauer.
  const [nurModell, imPlan] = [fall("hohe-hecke"), fall("hohe-hecke-im-plan")];
  const wieMauer = { ...nurModell.raster, krone: new Uint8Array(nurModell.raster.krone.length), unten: new Float32Array(nurModell.raster.krone.length) };
  const tage = testTage(nurModell.ort, { tageJeMonat: [15] });
  const [a, b, c] = [nurModell.raster, imPlan.raster, wieMauer].map((r) => S.rechneTage(r, tage));
  pruefe("4-m-Hecke: massiv wie eine Mauer – im Plan und nur im Höhenmodell dasselbe, auch im April kommt kein Licht durch", gleich(a, b) && gleich(a, c));
  const im = anStelle(nurModell, -12.75, 0.25); // gut 0,5 m östlich der Hecke
  const nz = a.minuten.length / a.monate.length, april = a.monate.indexOf(4) * nz + im;
  pruefe("… 0,65 m östlich davon: am Nachmittag keine Sonne, im Gartenjahr rund 7 Stunden (als „Krone“ gerechnet wären es gut 10)", a.minuten[april] - a.morgens[april] - a.mittags[april] === 0 && etwa(stundenIm(a, GARTENJAHR)[im], 7.1, 0.4), `Gartenjahr ${de(stundenIm(a, GARTENJAHR)[im])} h, April ${de(a.minuten[april] / 60)} h`);
}
{
  const f = fall("baum", { stufen: "keine" }), tief = { azimutGitter: 180, hoehe: 15 }, hoch = { azimutGitter: 180, hoehe: 60 };
  const mitte = anStelle(f, 0.25, 0.25);
  pruefe("Laubbaum (12 m, Krone ab 3 m): Unter der Kronenmitte scheint tiefe Sonne (15°) herein, hohe (60°) nicht", jeZiel(f.raster, tief, 0.03)[mitte] === 1 && jeZiel(f.raster, hoch, 0.03)[mitte] === Math.fround(0.03));
}
const unterKronen = {}; // was das Raster nach G und T6 unter einer Krone ausmacht
for (const [name, wort, radius] of [["baum", "Laubbaum", 4], ["obstbaum", "Kleiner Obstbaum (5 m, Krone ab 1,2 m)", 2.5]]) {
  // Der Boden unter der Krone liegt in ihrem eigenen Schatten – an jeder
  // Stelle wie beim Strahl (sonst hätte der Kronenrand bis zu 10 h zu viel).
  // Gerechnet mit der Szene, wie sie wirklich ist (f.wahr) – nicht mit dem
  // Raster aus den Annahmen der Festlegungen G und T6 (siehe Hinweis unten).
  const f = fall(name, { stufen: "keine" }), raster = f.wahr, unter = raster.ziele.filter((q) => raster.krone[q]);
  const tage = testTage(f.ort, SECHS), app = S.rechneTage(raster, tage);
  const jeKrone = (ergebnis, r) => { const s = stundenIm(ergebnis, GARTENJAHR); return Float64Array.from(unter, (q) => s[r.ziele.indexOf(q)]); };
  const soll = stundenIm(bezug(raster, tage, { ziele: unter }), GARTENJAHR), u = unterschied(jeKrone(app, raster), soll);
  unterKronen[name] = unterschied(jeKrone(S.rechneTage(f.raster, tage), f.raster), soll);
  pruefe(`${wort}: unter der ganzen Krone wie beim Strahl je Ziel (im Mittel höchstens 8 min daneben, nirgends mehr als 30) – und genau dort steht „unter einer Krone“`, unter.length >= 80 && u.mittel <= 8 && u.groesste <= 30 && raster.ziele.every((q, i) => app.unterKrone[i] === (Math.hypot(...ostNord({ ...f, raster }, q)) <= radius ? 1 : 0)), `${unter.length} Stellen: ${alsText(u)}`);
}
// Nicht mehr offen: sonnenkarte.js rechnet dort seit S4 anders (kronenRandM,
// hoechstwertFensterZellen). Die Zahlen bleiben hier als Begründung stehen.
console.log(`HINWEIS (Bauplan 9.4) Unter Baumkronen machte das Raster, wie zuerst geplant (Festlegungen G und T6), mehr aus als das Verfahren: Der niedrige Rand kleiner Kronen galt als dichter Strauch (Obstbaum ${alsText(unterKronen.obstbaum)}), und am Rand großer Kronen reichte die Krone zu tief (12-m-Baum ${alsText(unterKronen.baum)}) – in sonnenkarte.js behoben.`);
{
  const texte = [];
  let stimmt = true;
  for (const abwandlung of [{}, { drehung: 17, breite: 50.4 }, { drehung: 45, breite: 52.5 }]) {
    const f = fall("beet-im-kronenschatten", abwandlung), tage = testTage(f.ort, SECHS);
    const hoch = f.raster.ziele.filter((q) => f.raster.zielZ[q] >= 0.6 && !f.raster.krone[q]);
    const alle = stundenIm(S.rechneTage(f.raster, tage), GARTENJAHR), stelle = new Map([...f.raster.ziele].map((q, i) => [q, i]));
    const u = unterschied(Float64Array.from(hoch, (q) => alle[stelle.get(q)]), stundenIm(bezug(f.raster, tage, { ziele: hoch }), GARTENJAHR));
    stimmt &&= hoch.length >= 315 && u.mittel <= 5 && u.andereStufe <= 1;
    texte.push(alsText(u));
  }
  pruefe("Beet und Hecke im Schatten einer Krone (hohe Ziele, K1): im Mittel höchstens 5 min neben dem Strahl – auch gedreht und an anderen Orten", stimmt, texte.join(" · "));
}

// --- Siedlung: das ganze Verfahren, in allen Abwandlungen --------------------------------
// Gegen den Strahl mit 0,1 m Schritt (so gemessen im Bauplan) und gegen den
// genauen Weg von Zelle zu Zelle. Der genaue Strahl zählt jede angeschnittene
// Ecke; gegen ihn zeigt schatten.js darum einige Minuten mehr Sonne. (Gegen
// eine fünfmal feinere Szene gemessen, liegt schatten.js trotzdem näher an der
// Wirklichkeit als er – Bauplan 9.2.)
for (const name of ["siedlung-sued", "siedlung-nord"]) {
  const f = fall(name), tage = testTage(f.ort, SECHS);
  const u = unterschied(stundenIm(S.rechneTage(f.raster, tage), GARTENJAHR), stundenIm(bezug(f.raster, tage, { schritt: 0.1 }), GARTENJAHR));
  pruefe(`${name}, Gartenjahr: im Mittel höchstens 7 min neben dem Strahl je Ziel (0,1 m), einseitig höchstens 2 min, höchstens 3 % andere Stufe`, f.raster.ziele.length === 2088 && u.mittel <= 7 && Math.abs(u.richtung) <= 2 && u.andereStufe <= 3, alsText(u));
}
{
  const texte = [];
  let stimmt = true;
  for (const [name, breite, drehung, stufen] of [["siedlung-sued", 50.4, 17, "fein"], ["siedlung-sued", 52.5, 45, "fein"], ["siedlung-sued", 51.5, 45, "grob"], ["siedlung-nord", 51.5, 17, "fein"], ["siedlung-nord", 50.4, 45, "fein"], ["siedlung-nord", 52.5, 0, "grob"]]) {
    const f = fall(name, { breite, drehung, stufen }), tage = testTage(f.ort, SECHS);
    const u = unterschied(stundenIm(S.rechneTage(f.raster, tage), GARTENJAHR), stundenIm(bezug(f.raster, tage), GARTENJAHR));
    stimmt &&= f.raster.ziele.length > 2000 && u.mittel <= 9 && u.richtung >= -2 && u.richtung <= 8 && u.andereStufe <= 4;
    texte.push(`${name.slice(9)} ${de(breite)}° ${drehung}° ${stufen} ${alsText(u)}`);
  }
  pruefe("Abwandlungen (gedreht 17° und 45°, 50,4° bis 52,5° Nord, grobe Höhen): gegen den genauen Strahl im Mittel höchstens 9 min, −2 bis +8 min einseitig, höchstens 4 % andere Stufe", stimmt, texte.join(" · "));
}

// --- Echte Höhen: der Wohnblock in Coesfeld ------------------------------------------------
const coesfeld = await (async () => {
  const lies = (name) => readFileSync(new URL(`./daten/${name}`, import.meta.url));
  const info = JSON.parse(lies("hoehen/A_coesfeld_block.json")), kataster = JSON.parse(lies("erkennung/coesfeld_kataster.json"));
  const gitter = H.gitterAusBild(await H.pngZuRgba(lies("hoehen/A_coesfeld_block.png")), H.mitGroesse(info.rahmen));
  const e = { gitter, parcels: [kataster.flurstuecke[0]], gebaeude: kataster.gebaeude.map((g) => ({ ring25832: g.ring25832, typ: "haus", unterirdisch: false })), planObjekte: [] };
  return { ...e, raster: K.rasterNachPlan(e), ort: K.ortBei(H.mitteVon(gitter)) };
})();
{
  const { raster, ort } = coesfeld, tage = testTage(ort, SECHS);
  const app = stundenIm(S.rechneTage(raster, tage), GARTENJAHR), soll = stundenIm(bezug(raster, tage, { schritt: 0.1 }), GARTENJAHR);
  const hoch = [...raster.ziele.keys()].filter((i) => raster.zielZ[raster.ziele[i]] >= 0.6);
  const u = unterschied(app, soll), uHoch = unterschied(app, soll, hoch);
  pruefe("Echte Höhen (Coesfeld, Flurstück 13), Gartenjahr: im Mittel höchstens 12 min neben dem Strahl je Ziel, einseitig höchstens 4 min, höchstens 4 % andere Stufe", raster.ziele.length === 2762 && u.mittel <= 12 && Math.abs(u.richtung) <= 4 && u.andereStufe <= 4, alsText(u));
  pruefe("… hohe Ziele (auf Beeten, Sträuchern und Hecken) höchstens 16 min", hoch.length > 600 && uHoch.mittel <= 16, `${hoch.length} Stellen: ${alsText(uHoch)}`);
}

// --- Takt und Stichtage ---------------------------------------------------------------------
// 16 Stichtage mit einem Sonnenstand alle 15 Minuten gegen jeden 5. Tag mit
// einem alle 5 Minuten (gegen jeden 2. Tag kommt dasselbe heraus, Bauplan 9.2).
for (const [name, { raster, ort }] of [["Siedlung", fall("siedlung-sued")], ["Coesfeld", coesfeld]]) {
  const app = S.rechneTage(raster, testTage(ort)), soll = S.rechneTage(raster, testTage(ort, { tageJeMonat: [3, 8, 13, 18, 23, 28], schrittMin: 5 }));
  const u = (monate) => unterschied(stundenIm(app, monate), stundenIm(soll, monate));
  const gj = u(GARTENJAHR), herbst = u(HERBST), monate = app.monate.map((m) => u([m]).mittel), band = monate.reduce((a, b) => a + b, 0) / monate.length;
  pruefe(`Takt und Stichtage (${name}): Gartenjahr im Mittel höchstens 5 min und 2 % andere Stufe, Herbst 9 min und 5 %, einzelne Monate 10 min`, gj.mittel <= 5 && gj.andereStufe <= 2 && herbst.mittel <= 9 && herbst.andereStufe <= 5 && band <= 10, `Gartenjahr ${alsText(gj)} · Herbst ${alsText(herbst)} · Monate Ø ${de(band)} min`);
}

// --- Rand, grobe Höhen, Hang ---------------------------------------------------------------------
{
  // Eine Baumreihe 45 m östlich: Mit 60 m Rand sieht die Rechnung sie, mit 15 m
  // (so viel holt die Suche nach Bäumen) nicht – morgens fehlt ihr Schatten.
  const morgens = (rand) => { const f = fall("rand", { rand }), r = S.rechneTage(f.raster, testTage(f.ort, SECHS)); return stundenIm(r, GARTENJAHR, "morgens").reduce((a, b) => a + b, 0) / f.raster.ziele.length; };
  const [weit, knapp] = [morgens(60), morgens(15)];
  pruefe("Rand: Eine 20 m hohe Baumreihe in 45 m Abstand nimmt morgens im Mittel mindestens 1 Stunde Sonne – mit 15 m Rand fehlte sie", knapp - weit >= 1, `morgens ${de(weit)} h mit 60 m Rand, ${de(knapp)} h mit 15 m`);
}
{
  const texte = [];
  let stimmt = true;
  for (const name of ["siedlung-sued", "siedlung-nord"]) {
    const [fein, grob] = ["fein", "grob"].map((stufen) => fall(name, { stufen }));
    const tage = testTage(fein.ort, SECHS), je = (f) => { const s = stundenIm(S.rechneTage(f.raster, tage), GARTENJAHR); return new Map([...f.raster.ziele].map((q, i) => [q, s[i]])); };
    const [a, b] = [je(grob), je(fein)], beide = [...b.keys()].filter((q) => a.has(q));
    const u = unterschied(Float64Array.from(beide, (q) => a.get(q)), Float64Array.from(beide, (q) => b.get(q)));
    stimmt &&= u.mittel <= 45 && u.richtung < 0;
    texte.push(`${name}: ${alsText(u)}`);
  }
  pruefe("Grobe Höhen (der Rückfall auf 10 Klassen): in kleinen Gärten im Mittel höchstens 45 min daneben – eher zu schattig (eine 1,8-m-Hecke zählt dort als 2,25 m)", stimmt, texte.join(" · "));
}
{
  // Am Hang rechnet Grünriss wie auf ebenem Grund (T7) – bekannt, nur notiert.
  const f = fall("hang"), tage = testTage(f.ort, { monate: [3, 6], tageJeMonat: [21] }), r = S.rechneTage(f.raster, tage);
  const wahrheit = { ...f.raster, gelaende: f.wahr.gelaende }, ziele = f.raster.ziele.filter((_, i) => i % 7 === 0);
  const soll = bezug(wahrheit, tage, { ziele }), eben = bezug(f.raster, tage, { ziele });
  const je = (monat) => { const s = stundenIm(r, [monat]).filter((_, i) => i % 7 === 0); return unterschied(s, stundenIm(soll, [monat])); };
  pruefe("Der Strahl der Tests kennt den Hang: Mit 10 % Gefälle nach Süden kommt etwas anderes heraus als auf ebenem Grund", !reihenGleich(soll.minuten, eben.minuten, 1));
  hinweisOffen(`Hang (10 % nach Süden): Grünriss rechnet wie auf ebenem Grund – am 21.03. ${alsText(je(3))}, am 21.06. ${alsText(je(6))} (Festlegung T7: nur der Hinweis in der Legende).`);
}

// =========================================================================
// 3. Nur die nötigen Linien, Summen, Häppchen, Rechenzeit
// =========================================================================
{
  // Ein Raster als „alles ist Ziel“: jede Zelle, die kein Dach ist
  const alles = (r) => ({ ...r, ziele: Int32Array.from({ length: r.h.length }, (_, k) => k), box: { x0: 0, x1: r.spalten - 1, y0: 0, y1: r.zeilen - 1 }, zielZmax: r.zielZ.reduce((a, b) => Math.max(a, b), 0) });
  const faelle = [fall("kante", { rand: 0 }), fall("siedlung-nord", { drehung: 17 }), coesfeld];
  let verglichen = 0, ungleich = 0, unnoetig = 0;
  for (const { raster } of faelle) {
    const ganz = alles(raster);
    for (let azimutGitter = 45; azimutGitter < 320; azimutGitter += 11.25) for (const hoehe of [5.1, 17, 44]) {
      const stand = { azimutGitter, hoehe }, a = jeZiel(raster, stand, 0.03), l = S.lichtFuerStand(ganz, stand, 0.03), weit = jeZiel(raster, stand, 0.03, { hoechste: 500 });
      raster.ziele.forEach((q, i) => { verglichen++; if (a[i] !== l[q]) ungleich++; if (a[i] !== weit[i]) unnoetig++; });
    }
  }
  pruefe("Nur die Linien durchs Grundstück: in allen Zielen genau dasselbe wie über das ganze Raster – auch am Rand des Bilds", verglichen > 500000 && ungleich === 0, `${verglichen.toLocaleString("de-DE")} Vergleiche, ${ungleich} ungleich`);
  pruefe("… und was zu weit weg ist, um Schatten bis zum Garten zu werfen, wegzulassen, ändert auch nichts", unnoetig === 0, `${unnoetig} ungleich`);
  // Jede Zelle auf genau einer Linie: Keine bleibt leer (−1), aus keiner Richtung
  const ganz = alles(faelle[0].raster), luecken = [];
  for (let azimutGitter = 0; azimutGitter < 360; azimutGitter += 7.5) { const l = S.lichtFuerStand(ganz, { azimutGitter, hoehe: 20 }, 0.03, { licht: new Float32Array(ganz.h.length).fill(-1) }); if (l.includes(-1)) luecken.push(azimutGitter); }
  pruefe("Jede Zelle liegt auf einer Linie: Aus 48 Richtungen bleibt keine Zelle ohne Ergebnis", luecken.length === 0, luecken.join(", "));
}
{
  // Die Summen von rechneTage, noch einmal schlicht gerechnet: Stand für Stand
  // mit lichtFuerStand, am Ende auf Minuten gerundet
  const { raster, ort } = coesfeld, tage = testTage(ort), nz = raster.ziele.length;
  const vorher = structuredClone(raster), meldungen = [];
  const r = S.rechneTage(raster, tage, { melde: (fertig, von) => meldungen.push(`${fertig}/${von}`) });
  const monate = [...new Set(tage.map((t) => t.monat))], s = monate.map(() => [0, 1, 2].map(() => new Float64Array(nz))), abende = Array.from({ length: nz }, () => []);
  for (const t of tage) {
    const abend = new Float64Array(nz);
    for (const st of t.staende) jeZiel(raster, st, t.tau).forEach((l, i) => { s[monate.indexOf(t.monat)][st.abschnitt][i] += l * 15 * t.gewicht; if (l === 1 && st.abschnitt === 2) abend[i] = st.minuteOrt + 7.5; });
    if (t.monat === 6 || t.monat === 7) abend.forEach((a, i) => { if (a) abende[i].push(a); });
  }
  let falsch = 0, negativ = 0;
  for (let m = 0; m < monate.length; m++) for (let i = 0; i < nz; i++) {
    const k = m * nz + i, [frueh, mitte, spaet] = s[m].map((a) => a[i]);
    if (!etwa(r.minuten[k], frueh + mitte + spaet, 0.51) || !etwa(r.morgens[k], frueh, 0.51) || !etwa(r.mittags[k], mitte, 1.01)) falsch++;
    if (r.minuten[k] < r.morgens[k] + r.mittags[k]) negativ++;
  }
  pruefe("Summen: Minuten je Monat, morgens und mittags stimmen an jeder Stelle mit der schlichten Rechnung überein (auf die Minute); für den Nachmittag bleibt nie weniger als nichts", gleich(r.monate, monate) && r.minuten.length === 8 * nz && falsch === 0 && negativ === 0, `${8 * nz} Werte, ${falsch} falsch, ${negativ} negativ`);
  const sollAbend = abende.map((a) => (a.length >= 2 ? a.reduce((x, y) => x + y, 0) / a.length : 0));
  pruefe("… „Im Sommer Sonne bis …“: das Mittel der Tage mit direkter Nachmittagssonne, wenn es mindestens 2 der 4 sind – sonst 0", r.letzteSonne.every((v, i) => etwa(v, sollAbend[i], 0.51)) && r.letzteSonne.includes(0) && abende.some((a) => a.length === 1), `${r.letzteSonne.filter((v) => v === 0).length} von ${nz} Stellen ohne`);
  pruefe("… „unter einer Krone“: genau die Kronen-Zellen", r.unterKrone.every((v, i) => v === raster.krone[raster.ziele[i]]) && r.unterKrone.includes(1) && r.unterKrone.includes(0));
  pruefe("Fortschritt: eine Meldung nach jedem der 16 Stichtage", gleich(meldungen, Array.from({ length: 16 }, (_, i) => `${i + 1}/16`)), meldungen.join(" "));
  pruefe("Die Eingabe bleibt, wie sie war (die Seite braucht das Raster danach weiter)", gleich(raster, vorher));

  // In Häppchen: dieselbe Rechnung, vor jedem Sonnenstand eine Haltestelle
  const rechnung = S.rechneInHaeppchen(raster, tage);
  let halte = 0, schritt = rechnung.next();
  const stufen = [];
  while (!schritt.done) { halte++; stufen.push(schritt.value); schritt = rechnung.next(); }
  pruefe("In Häppchen: dasselbe Ergebnis – mit einer Haltestelle vor jedem Sonnenstand", gleich(schritt.value, r) && halte === tage.reduce((a, t) => a + t.staende.length, 0) && stufen[0] === 0 && stufen.at(-1) === 15 && stufen.every((v, i) => !i || v >= stufen[i - 1]), `${halte} Haltestellen`);
  // Kein Ziel, kein Tag: ein leeres Ergebnis statt eines Absturzes
  const leer = S.rechneTage({ ...raster, ziele: new Int32Array(0), box: { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity }, zielZmax: 0 }, tage);
  pruefe("Ohne Ziele kommt ein leeres Ergebnis", leer.minuten.length === 0 && leer.letzteSonne.length === 0 && S.lichtZurZeit({ ...raster, ziele: new Int32Array(0) }, tage[0].staende[0], 0.5).length === 0 && gleich(S.rechneTage(raster, []).monate, []));
}
{
  // Monate durcheinander und verschieden schwere Tage: Es zählen Monat und Gewicht
  const f = fall("frei"), stand = (abschnitt, minuteOrt) => ({ azimutGitter: 180, hoehe: 30, dauerH: 0.25, abschnitt, minuteOrt });
  const r = S.rechneTage(f.raster, [{ monat: 7, tag: 1, gewicht: 0.75, tau: 0.03, staende: [stand(0, 600), stand(1, 720)] }, { monat: 5, tag: 1, gewicht: 1, tau: 0.03, staende: [stand(2, 1000)] }, { monat: 7, tag: 9, gewicht: 0.25, tau: 0.03, staende: [stand(1, 800), stand(1, 815)] }]);
  const nz = f.raster.ziele.length;
  pruefe("Gewichte und Reihenfolge: Ein Tag zählt mit seinem Anteil am Monat, auch wenn die Monate durcheinander kommen", gleich(r.monate, [7, 5]) && r.minuten[0] === Math.round(0.75 * 30 + 0.25 * 30) && r.morgens[0] === 11 && r.mittags[0] === 19 && r.minuten[nz] === 15 && r.morgens[nz] === 0 && r.mittags[nz] === 0 && r.letzteSonne[0] === 0, `Juli ${r.minuten[0]} min (${r.morgens[0]} + ${r.mittags[0]}), Mai ${r.minuten[nz]} min`);
}
{
  const { raster, ort } = coesfeld, tau = 0.5;
  const s = Z.standZurUhrzeit({ jahr: 2027, monat: 4, tag: 8 }, 16, { breite: ort.breite, laenge: ort.laenge, drehung: ort.nordAbweichung });
  const licht = jeZiel(raster, s, tau), uhr = S.lichtZurZeit(raster, s, tau);
  pruefe("„Schatten um 16 Uhr“: je Ziel ein Wert von 0 (Schatten) bis 255 (Sonne), durch eine kahle Krone 128", uhr instanceof Uint8Array && uhr.length === raster.ziele.length && uhr.every((v, i) => v === Math.round(licht[i] * 255)) && [0, 128, 255].every((v) => uhr.includes(v)), `${uhr.filter((v) => v === 255).length} sonnig, ${uhr.filter((v) => v === 128).length} unter Kronen, ${uhr.filter((v) => v === 0).length} schattig`);
}

// --- Rechenzeit (Bauplan 4.4) -----------------------------------------------------------------------
// Gezählt wird, wie lange der Prozessor an der Rechnung arbeitet, nicht die
// Zeit an der Uhr: Was die Maschine nebenher tut, soll den Test nicht
// scheitern lassen. Bleibt ein Lauf unter der Grenze, reicht er; sonst zählt
// der schnellste von höchstens fünf. In Klammern die Zeit der ersten Fassung
// (Bauplan 8.8).
const sekunden = (grenze, tu) => {
  let best = Infinity;
  for (let i = 0; i < 5 && best > grenze; i++) {
    const vorher = process.cpuUsage();
    tu();
    const { user, system } = process.cpuUsage(vorher);
    best = Math.min(best, (user + system) / 1e6);
  }
  return best;
};
{
  const EIN_TAG = { tageJeMonat: Z.STANDARD.tageJeMonatGross };
  const lauf = (name, f, grenze, frueher, takt) => { const tage = testTage(f.ort, takt), t = sekunden(grenze, () => S.rechneTage(f.raster, tage)); pruefe(`Rechenzeit ${name}: höchstens ${de(grenze)} s`, t <= grenze, `${f.raster.ziele.length.toLocaleString("de-DE")} Ziele, ${tage.length} Stichtage: ${de(t, 2)} s (${frueher} s)`); };
  const garten = fall("siedlung-sued"), gross = fall("gross"), sehrGross = fall("sehr-gross");
  lauf("üblicher Garten (18 × 35 m)", garten, 0.6, "0,32");
  lauf("Coesfeld", coesfeld, 0.8, "0,43");
  lauf("100 × 100 m", gross, 2, "0,91");
  lauf("170 × 170 m", sehrGross, 3, "1,44", EIN_TAG);
  pruefe("… 100 × 100 m liegt noch unter der Grenze von 40.000 Zielen (16 Stichtage), 170 × 170 m darüber (8)", gross.raster.ziele.length <= Z.STANDARD.grossAbZiele && sehrGross.raster.ziele.length > Z.STANDARD.grossAbZiele);
  const mittag = { azimutGitter: 160, hoehe: 55 }, einer = sekunden(0.02, () => S.lichtZurZeit(garten.raster, mittag, 0.03));
  pruefe("Rechenzeit „Schatten um … Uhr“ im üblichen Garten: höchstens 20 ms", einer <= 0.02, `${de(1000 * einer, 2)} ms`);
}
{
  // Das größte Bild (500 m × 500 m): ein Stichtag gerechnet, auf 8 hochgerechnet
  const { raster, ort } = fall("riesig"), tage = testTage(ort, { monate: [4], tageJeMonat: [15] });
  const anteil = tage[0].staende.length / testTage(ort, { tageJeMonat: [15] }).reduce((a, t) => a + t.staende.length, 0);
  const alles = sekunden(13 * anteil, () => S.rechneTage(raster, tage)) / anteil, einer = sekunden(0.06, () => S.lichtZurZeit(raster, tage[0].staende[12], 0.03));
  pruefe("Rechenzeit 380 × 380 m samt Rand (das größte Bild): 8 Stichtage hochgerechnet höchstens 13 s, ein Sonnenstand höchstens 60 ms", raster.spalten * raster.zeilen === 1000000 && raster.ziele.length > 500000 && alles <= 13 && einer <= 0.06, `${raster.ziele.length.toLocaleString("de-DE")} Ziele: ${de(alles)} s (6,75 s), ein Stand ${de(1000 * einer)} ms`);
}

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
