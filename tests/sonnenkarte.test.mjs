// =========================================================================
// Test des Bausteins src/sonnenkarte.js – ohne Browser, ohne Netz
// -------------------------------------------------------------------------
// sonnenkarte.js macht aus einem Garten das Raster für die Rechnung (Was
// steht wo? Wo wird die Sonne gebraucht?) und aus dem Ergebnis die Stufen
// sonnig, halbschattig und schattig. Geprüft wird:
//
// 1. Vor der Rechnung: Ausschnitt, Ort (gegen die Formel der Kartografie) und
//    Stichtage.
// 2. Das Raster an künstlichen Gärten (tests/sonne-kuenstlich.mjs), bei denen
//    wir wissen, was wo steht: Häuser, Dachränder, Glas, Bäume, Hecken, ein
//    unvollständiges Kataster – und an einer eigenen, einfachen Fassung
//    derselben Regeln (rasterNachPlan).
// 3. Der ganze Weg gegen die Wahrheit: Wie weit liegen die Stunden daneben,
//    weil das Höhenmodell nur Oberkanten kennt?
// 4. Nach der Rechnung: Stufen, Glätten, eine angetippte Stelle, ein ganzes
//    Beet – an erfundenen Ergebnissen mit runden Zahlen und an Häusern und
//    Wänden, deren Schatten sich mit reiner Geometrie ausrechnen lässt.
// 5. Echte Höhen und Gebäude eines Wohnblocks in Coesfeld (tests/daten/,
//    öffentlicher Ort) und die Rechenzeit.
//
// Sollwerte: Bauplan 4.3 und 4.4; was davon nachgemessen und angepasst wurde,
// steht in 9.4.
// Aufruf: npm test (oder node tests/sonnenkarte.test.mjs)
// =========================================================================
import { readFileSync } from "node:fs";
import { isDeepStrictEqual as gleich } from "node:util";

const N = await import(new URL("../src/sonnenkarte.js", import.meta.url).href);
const S = await import(new URL("../src/schatten.js", import.meta.url).href);
const Z = await import(new URL("../src/sonne.js", import.meta.url).href);
const H = await import(new URL("../src/hoehen.js", import.meta.url).href);
const { SonnenFehler, starteRechnung } = await import(new URL("../src/sonnenlauf.js", import.meta.url).href);
const { objektFlaeche } = await import(new URL("../src/messen.js", import.meta.url).href);
const K = await import(new URL("./sonne-kuenstlich.mjs", import.meta.url).href);
const { bezug, testTage, stundenIm, unterschied, alsText } = await import(new URL("./sonne-bezug.mjs", import.meta.url).href);
const { zufallsfolge } = await import(new URL("./kuenstlich.mjs", import.meta.url).href);

let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };
// Bekannte Grenzen: kein Fehler, aber sichtbar in der Ausgabe.
const hinweisOffen = (text) => console.log("HINWEIS (offen) " + text);
const etwa = (a, soll, spiel) => Number.isFinite(a) && Math.abs(a - soll) <= spiel;
const de = (v, stellen = 1) => v.toFixed(stellen).replace(".", ",");
const RAD = Math.PI / 180;
const { STANDARD } = N;
const GARTENJAHR = Z.STANDARD.zeitraeume.gartenjahr;
// Die 6 Stichtage der Vergleiche: der 15. von April bis September
const SECHS = { monate: GARTENJAHR, tageJeMonat: [15] };
// Der Grund, mit dem etwas scheitert (oder „kein Fehler“)
const grundVon = (tu) => { try { tu(); return "kein Fehler"; } catch (f) { return f instanceof SonnenFehler ? f.grund : `${f.name}: ${f.message}`; } };

// Ein Garten von der Eingabe bis zum Raster. angaben: was bereiteRaster statt
// der Eingabe des Falls bekommt; s: andere Einstellungen.
function garten(name, abwandlung = {}, { s = STANDARD, ...angaben } = {}) {
  const e = typeof name === "string" ? K.eingabe(name, abwandlung) : name;
  const { gebaeude = e.gebaeude, gebaeudeNah = e.gebaeudeNah, planObjekte = e.planObjekte, stand = e.stand } = angaben;
  return { e, ort: N.ortVon(e.parcels), ...N.bereiteRaster(e.gitter, e.parcels, gebaeude, { gebaeudeNah, planObjekte, stand }, s) };
}
// Ein Punkt der Szene (Meter von der Mitte des Grundstücks) in UTM – und die
// Zelle, in der er liegt
const punkt = ({ e }, x, y) => { const w = (e.abwandlung.drehung || 0) * RAD, [o, n] = e.ort.mitteUtm; return [o + x * Math.cos(w) - y * Math.sin(w), n + x * Math.sin(w) + y * Math.cos(w)]; };
const zelle = (g, x, y) => { const z = H.zelleBei(g.raster, ...punkt(g, x, y)); return z.y * g.raster.spalten + z.x; };
const istZiel = ({ raster }, k) => raster.ziele.includes(k);
// Alle Zellen, deren Mitte in einem Rechteck der Szene liegt (ungedreht)
const imRechteck = (g, [x0, x1], [y0, y1]) => { const { west, nord, spalten, zeilen } = g.raster, [mo, mn] = g.e.ort.mitteUtm, zellen = []; for (let k = 0; k < spalten * zeilen; k++) { const x = west + ((k % spalten) + 0.5) * 0.5 - mo, y = nord - (Math.floor(k / spalten) + 0.5) * 0.5 - mn; if (x > x0 && x < x1 && y > y0 && y < y1) zellen.push(k); } return zellen; };
// Ein Objekt des Plans aus Punkten der Szene
const inPlan = (g, punkte) => punkte.map(([x, y]) => K.nachLngLat(punkt(g, x, y)));
const flaeche = (g, typ, [x0, x1], [y0, y1], mehr = {}) => ({ id: `f-${typ}`, typ, art: "flaeche", coords: inPlan(g, [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]), ...mehr });
const linie = (g, typ, punkte, mehr = {}) => ({ id: `l-${typ}`, typ, art: "linie", coords: inPlan(g, punkte), ...mehr });

// =========================================================================
// 1. Vor der Rechnung
// =========================================================================
const rechteck = (west, sued, b, t) => ({ id: `erfunden-${west}`, ring25832: [[west, sued], [west + b, sued], [west + b, sued + t], [west, sued + t], [west, sued]] });
{
  const rand = (...masse) => N.randFuer([rechteck(...masse)]);
  pruefe("Rand: 60 m, auch wenn der Ausschnitt damit genau 500 m misst", gleich([rand(400000, 5700000, 18, 35), rand(400000, 5700000, 380, 20)], [{ rand: 60, gekuerzt: false }, { rand: 60, gekuerzt: false }]));
  pruefe("Rand: bei einem größeren Grundstück kürzer (ganze Meter), aber nie unter 15 m", gleich([rand(400000, 5700000, 381, 20), rand(400000, 5700000, 18, 400), rand(400000, 5700000, 470, 470)], [{ rand: 59, gekuerzt: true }, { rand: 50, gekuerzt: true }, { rand: 15, gekuerzt: true }]));
  // Der Ausschnitt wird auf ganze Meter nach außen gerundet: Auch 380 m, die
  // nicht auf einem ganzen Meter beginnen, wären mit 60 m Rand 501 m breit –
  // zu viel für hoehen.js.
  const krumm = [rechteck(400000.4, 5700000.7, 380, 100)], passt = (r) => grundVon(() => H.rahmenUm(krumm, r)) === "kein Fehler";
  pruefe("Rand: so gemessen, wie hoehen.js den Ausschnitt wirklich macht (auf ganze Meter gerundet)", N.randFuer(krumm).rand === 59 && passt(59) && !passt(60));
  pruefe("Rand: Über 470 m je Seite ist das Grundstück zu groß", grundVon(() => rand(400000, 5700000, 471, 20)) === "zu-gross" && grundVon(() => rand(400000, 5700000, 20, 600)) === "zu-gross");
  // … auch wenn er nur bei einem von zwei Flurstücken fehlt (ring25832 ist
  // dann null, siehe gaerten.js): Sonst fehlte still ein Teil des Gartens.
  pruefe("Fehlt der Umriss des Grundstücks oder eines Teils davon, sagt der Fehler das", [[], null, [{ id: "alt" }], [{ id: "leer", ring25832: [] }], [rechteck(400000, 5700000, 18, 35), { id: "alt", ring25832: null }]].every((parcels) => grundVon(() => N.randFuer(parcels)) === "kein-grundstueck" && grundVon(() => N.ortVon(parcels)) === "kein-grundstueck"));
}
{
  // Die Nordabweichung kennt die Kartografie als „Meridiankonvergenz“: Sie
  // wächst mit dem Abstand vom 9. Längengrad, der Mitte der Zone 32.
  const orte = { Aachen: [6.08, 50.78], "Kleve": [6.13, 51.79], Köln: [6.96, 50.94], Coesfeld: [7.17, 51.94], Siegen: [8.02, 50.87], Minden: [8.92, 52.29], Höxter: [9.38, 51.77] };
  const daneben = Object.values(orte).map(([laenge, breite]) => { const [o, n] = K.nachUtm([laenge, breite]); return N.ortVon([rechteck(o - 10, n - 10, 20, 20)]).nordAbweichung - Math.atan(Math.tan((9 - laenge) * RAD) * Math.sin(breite * RAD)) / RAD; });
  pruefe("Ort: die Nordabweichung an sieben Orten in NRW auf 0,05° genau (Formel der Meridiankonvergenz)", daneben.every((d) => Math.abs(d) <= 0.05), `höchstens ${de(Math.max(...daneben.map(Math.abs)), 6)}° daneben`);
  const zwei = [rechteck(400000, 5700000, 20, 30), rechteck(400020, 5700010, 40, 50)], ort = N.ortVon(zwei);
  pruefe("Ort: die Mitte aller Flurstücke zusammen – und die Drehung unter dem Namen, den sonne.js braucht", gleich(ort.mitteUtm, [400030, 5700030]) && K.nachUtm([ort.laenge, ort.breite]).every((v, i) => etwa(v, ort.mitteUtm[i], 0.01)) && ort.drehung === ort.nordAbweichung);
}
{
  const ort = N.ortVon(K.eingabe("frei").parcels), tage = N.tageFuer(ort, { ziele: 40000, jahr: 2027 }), wenige = N.tageFuer(ort, { ziele: 40001, jahr: 2027 });
  const wann = (liste) => liste.map((t) => `${t.tag}.${t.monat}.`).join(" ");
  pruefe("Stichtage: der 8. und der 23. von März bis Oktober; ab 40.000 Zielen nur der 15.", wann(tage) === [3, 4, 5, 6, 7, 8, 9, 10].map((m) => `8.${m}. 23.${m}.`).join(" ") && wann(wenige) === [3, 4, 5, 6, 7, 8, 9, 10].map((m) => `15.${m}.`).join(" ") && tage.every((t) => t.gewicht === 0.5) && wenige.every((t) => t.gewicht === 1));
  const licht = Object.fromEntries(tage.map((t) => [`${t.tag}.${t.monat}.`, t.tau]));
  pruefe("Stichtage: Durch eine Krone kommt bis Ende April die Hälfte, von Mai bis Oktober fast nichts", licht["8.3."] === 0.5 && licht["23.4."] === 0.5 && licht["8.5."] === 0.03 && licht["23.10."] === 0.03);
  const { laenge, breite, nordAbweichung } = ort, selbst = Z.staendeDesTages(tage[6], { breite, laenge, drehung: nordAbweichung });
  pruefe("Stichtage: mit den Sonnenständen dieses Orts, ins Messnetz gedreht", gleich(tage[6].staende, selbst) && selbst.length > 50 && selbst.every((st) => etwa(st.azimutGitter - st.azimut, nordAbweichung, 1e-9)) && nordAbweichung > 1, `${selbst.length} Stände am 8. Juni`);
  pruefe("Stichtage: ohne Angabe für das laufende Jahr", N.tageFuer(ort, { ziele: 1 })[0].jahr === Z.bezugsjahr());
}

// =========================================================================
// 2. Das Raster: Was steht wo?
// =========================================================================
// Ein Garten mit allem, was vorkommt. Höhen ohne Rundung.
K.FAELLE["zellarten"] = () => ({ groesse: [60, 40], objekte: [
  K.quader([-25, -15], [5, 15], 7.2), K.quader([-10, 0], [5, 15], 9, { kataster: false }), K.quader([5, 8], [5, 11], 2.8, { typ: "garage", imModell: false }), K.quader([15, 25], [5, 15], 7, { imModell: false }),
  K.hecke([-28, -10], [-2, -1], 1.8), K.hecke([-5, 15], [-2, -1], 4), K.mauer([-25, -20.5], [-8, -6], 1.5), K.gewaechshaus([-12, -8], [-9, -6]), K.baum([0, -11], 10, 4, 2.5), K.beet([10, 15], [-10, -6], 0.6), K.mauer([20, 22], [-10, -8], 2),
] });
{
  const g = garten("zellarten", { stufen: "keine" }), { raster: r } = g;
  const art = (x, y) => { const k = zelle(g, x, y); return { hoehe: r.h[k], krone: r.krone[k], unten: r.unten[k], ziel: istZiel(g, k), ueber: r.zielZ[k] }; };
  const dicht = (a, hoehe) => etwa(a.hoehe, hoehe, 0.001) && a.krone === 0 && a.unten === 0;
  const oben = (a) => a.ziel && etwa(a.ueber, a.hoehe + 0.1, 0.001);
  pruefe("Zellarten: Ein Haus aus dem Kataster ist dicht bis zum Boden und bekommt keine Stufe", dicht(art(-20, 10), 7.2) && !art(-20, 10).ziel);
  const ohneUmriss = art(-5, 10);
  pruefe("Zellarten: Ein Haus, das im Kataster fehlt, sieht aus wie eine Krone (bekannte Grenze)", ohneUmriss.krone === 1 && etwa(ohneUmriss.unten, 9 / 4, 0.001));
  pruefe("Zellarten: Fehlt ein Gebäude im Höhenmodell, gilt eine angenommene Höhe – Haus 7 m, Garage 2,5 m", dicht(art(20, 10), 7) && dicht(art(6.5, 8), 2.5) && !art(20, 10).ziel && !art(6.5, 8).ziel);
  pruefe("Zellarten: Hecken sind dicht, gleich wie hoch (1,8 m und 4 m) – gebraucht wird die Sonne oben auf ihnen", dicht(art(-20, -1.5), 1.8) && dicht(art(5, -1.5), 4) && oben(art(-20, -1.5)) && oben(art(5, -1.5)));
  pruefe("Zellarten: Auto (1,5 m) und Strauch (2 m) sind dicht", dicht(art(-23, -7), 1.5) && dicht(art(21, -9), 2) && oben(art(21, -9)));
  pruefe("Zellarten: Ein Gewächshaus ist kein Hindernis – gebraucht wird die Sonne an seinem Boden", dicht(art(-10, -7.5), 0) && art(-10, -7.5).ziel && etwa(art(-10, -7.5).ueber, 0.1, 1e-6));
  const unterBaum = art(0, -11);
  pruefe("Zellarten: Ein Baum ist eine Krone ab einem Viertel seiner Höhe – gebraucht wird die Sonne am Boden darunter", unterBaum.krone === 1 && etwa(unterBaum.unten, 2.5, 0.02) && unterBaum.ziel && etwa(unterBaum.ueber, 0.1, 1e-6));
  pruefe("Zellarten: Rasen und Beet – gebraucht wird die Sonne auf ihnen", dicht(art(5, -16), 0) && etwa(art(5, -16).ueber, 0.1, 1e-6) && dicht(art(12, -8), 0.6) && oben(art(12, -8)));
}
{
  // Kataster und Plan zusammen, Unterirdisches, Bauteile, Carport
  const e = K.eingabe("quader", { stufen: "keine" }), frei = K.eingabe("frei", { stufen: "keine" }), im = (g, x, y) => zelle(g, x, y);
  const nurPlan = (typ, mehr) => garten(e, {}, { gebaeude: [], planObjekte: [flaeche({ e }, typ, [-5, 5], [-5, 5], mehr)] });
  const haus = nurPlan("haus"), carport = nurPlan("carport"), terrasse = nurPlan("terrasse");
  pruefe("Gebäude des Plans zählen wie die des Katasters: dicht und ohne Stufe – auch der Carport, eine Terrasse nicht", [haus, carport].every((g) => g.raster.krone[im(g, 0, 0)] === 0 && !istZiel(g, im(g, 0, 0))) && terrasse.raster.krone[im(terrasse, 0, 0)] === 1);
  const unten = garten(frei, {}, { gebaeude: e.gebaeude.map((g) => ({ ...g, unterirdisch: true })) }), teil = garten(e, {}, { gebaeude: e.gebaeude.map((g) => ({ ...g, typ: null })) });
  pruefe("Eine Tiefgarage zählt nicht: Darüber ist Garten – ohne angenommene Höhe", istZiel(unten, im(unten, 0, 0)) && unten.raster.h[im(unten, 0, 0)] === 0 && unten.hinweise.length === 0);
  pruefe("Ein Bauteil (ohne Typ) gehört zum Gebäude: dicht und ohne Stufe", teil.raster.krone[im(teil, 0, 0)] === 0 && !istZiel(teil, im(teil, 0, 0)));
  // Der Plan ist genauer: Was dort ein Gewächshaus ist (4 m × 3 m), bleibt Glas
  // – auch wenn das Kataster es ein Gebäude nennt und etwas größer zeichnet.
  // Ein Haus mit einem gläsernen Anbau bleibt dagegen ein Haus, bis ans Glas.
  K.FAELLE["wintergarten"] = () => ({ groesse: [30, 20], objekte: [K.gewaechshaus([-2, 2], [-1.5, 1.5]), K.quader([2, 8], [-1.5, 1.5], 3.2, { kataster: false })] });
  const mitUmriss = (name, west, sued, ...masse) => { const f = K.eingabe(name, { stufen: "keine" }), [o, n] = f.ort.mitteUtm; return garten(f, {}, { gebaeude: [{ ...rechteck(o + west, n + sued, ...masse), typ: "gartenhaus", unterirdisch: false }] }); };
  const glas = mitUmriss("gewaechshaus", -2.5, -2, 5, 4), anbau = mitUmriss("wintergarten", -2, -1.5, 10, 3), istGlas = (g, x, y) => istZiel(g, im(g, x, y)) && g.raster.h[im(g, x, y)] === 0;
  pruefe("Nennt das Kataster ein Gewächshaus des Plans ein Gebäude, bleibt es Glas – samt dem Rand, um den es dort größer ist", istGlas(glas, 0, 0) && istGlas(glas, 2.25, 0) && gleich(glas.hinweise, []));
  pruefe("Ein Haus mit gläsernem Anbau bleibt ein Haus – nur der Anbau ist Glas", istGlas(anbau, 0, 0) && !istZiel(anbau, im(anbau, 5, 0)) && anbau.raster.krone[im(anbau, 5, 0)] === 0 && imRechteck(anbau, [2, 8], [-1.5, 1.5]).every((k) => etwa(anbau.raster.h[k], 3.2, 0.001)));
}
{
  // Ein Gewächshaus, dessen Dach im Höhenmodell 0,5 m über den Umriss ragt,
  // daneben eine Hecke, 1 m vom Glas entfernt; ein zweites unter einem Baum
  K.FAELLE["glas"] = () => ({ groesse: [30, 20], objekte: [K.mauer([-10.5, -5.5], [-2, 2], 2.4), K.gewaechshaus([-10, -6], [-1.5, 1.5]), K.hecke([-12, -4], [-3.5, -2.5], 2), K.gewaechshaus([5, 9], [-1.5, 1.5]), K.baum([7, 0], 9, 4)] });
  const g = garten("glas", { stufen: "keine" }), h = (x, y) => g.raster.h[zelle(g, x, y)];
  pruefe("Gewächshaus: Auch der Rand seines Dachs wirft keinen Schatten, die Hecke daneben schon", h(-5.75, 0) === 0 && h(-8, 1.75) === 0 && etwa(h(-8, -2.75), 2, 0.001), `Rand ${h(-5.75, 0)} m, Hecke ${de(h(-8, -2.75))} m`);
  pruefe("Gewächshaus unter einem Baum: Der Baum bleibt", h(7, 0) > 8 && g.raster.krone[zelle(g, 7, 0)] === 1);
  // Der Rand läuft im echten Höhenmodell aus, auch auf wenige Dezimeter: Bliebe
  // er stehen, wäre es am Boden des Gewächshauses dunkler als draußen.
  K.FAELLE["glas-rand"] = () => ({ groesse: [20, 20], objekte: [K.mauer([-2.5, 2.5], [-2, 2], 0.6), K.gewaechshaus([-2, 2], [-1.5, 1.5])] });
  const auslauf = garten("glas-rand", { stufen: "keine" });
  pruefe("Gewächshaus: Auch ein niedriger Rand (0,6 m) verschwindet", auslauf.raster.h.every((v) => v === 0));
  // Eine Hecke dicht daneben: 0,5 m vom Glas bleibt sie immer; steht sie
  // direkt daran, bleibt sie, wenn sie im Plan steht.
  const neben = (abstand, mehr) => { K.FAELLE["glas-hecke"] = () => ({ groesse: [30, 20], objekte: [K.gewaechshaus([-4, 4], [-1.5, 1.5]), K.hecke([-6, 6], [-2.5 - abstand, -1.5 - abstand], 2, mehr)] }); const g = garten("glas-hecke", { stufen: "keine" }); return imRechteck(g, [-6, 6], [-2.5 - abstand, -1.5 - abstand]).map((k) => g.raster.h[k]); };
  pruefe("Gewächshaus: Eine Hecke 0,5 m daneben bleibt ganz stehen", neben(0.5).length === 48 && neben(0.5).every((v) => v === 2), `${neben(0.5).filter((v) => v === 0).length} von 48 Zellen weg`);
  pruefe("Gewächshaus: … und eine aus dem Plan auch direkt am Glas", neben(0, { imPlan: true, breite: 1 }).every((v) => v === 2), `${neben(0, { imPlan: true, breite: 1 }).filter((v) => v === 0).length} von 48 Zellen weg`);
  K.FAELLE["neues-glas"] = () => ({ groesse: [20, 20], objekte: [{ ...K.gewaechshaus([-2, 2], [-1.5, 1.5]), imModell: false }] });
  const neu = garten("neues-glas");
  pruefe("Gewächshaus, das im Höhenmodell fehlt: keine angenommene Höhe, kein Hinweis – es ist ja Glas", gleich(neu.hinweise, []) && neu.raster.h.every((v) => v < 0.1) && istZiel(neu, zelle(neu, 0, 0)));
}

// --- Bäume und Hecken ------------------------------------------------------------
{
  // T6: Unterkante aus der höchsten Stelle der Krone im Umkreis von 3 m
  const g = garten("baum", { stufen: "keine" }), { raster: r } = g, kronen = [...r.krone.keys()].filter((k) => r.krone[k]), unten = kronen.map((k) => r.unten[k]);
  pruefe("Kronen: Die Unterkante ist auch am Rand ein Viertel der Baumhöhe, nicht der Zellhöhe", kronen.length > 150 && Math.min(...unten) >= 2.6 && Math.max(...unten) <= 3, `12-m-Baum: ${de(Math.min(...unten))} bis ${de(Math.max(...unten))} m`);
  K.FAELLE["baum-am-haus"] = () => ({ groesse: [30, 30], objekte: [K.quader([-10, -2], [-5, 5], 10), K.baum([1.5, 0], 5, 2.4)] });
  const neben = garten("baum-am-haus", { stufen: "keine" }), k = zelle(neben, 0, 0);
  pruefe("Kronen: Die Höhe des Hauses daneben zählt dafür nicht", neben.raster.krone[k] === 1 && etwa(neben.raster.unten[k], 1.25, 0.02), `${de(neben.raster.unten[k], 2)} m`);
  // Ohne Rundung nie höher als die Zelle selbst: Sonst wäre die Krone dort leer
  pruefe("Kronen: Die Unterkante liegt nie über der Oberkante", ["siedlung-sued", "obstbaum"].every((name) => { const { raster: s } = garten(name); return s.krone.every((ist, i) => !ist || s.unten[i] <= s.h[i]); }));
}
{
  // Der niedrige Rand der Krone: eine Zelle breit gehört er zum Baum, der
  // Strauch dahinter nicht. (Ein Baum als Quader, damit der Rand genau liegt.)
  K.FAELLE["kronenrand"] = () => ({ groesse: [30, 30], objekte: [{ art: "baum", x: [-4, 4], y: [-4, 4], unten: 2, hoehe: () => 8 }, K.beet([4, 6], [-2, 2], 2), K.beet([-6, -5], [-2, 2], 2), K.beet([-2, 2], [4, 6], 0.8)] });
  const g = garten("kronenrand", { stufen: "keine" }), kr = (x, y) => g.raster.krone[zelle(g, x, y)];
  pruefe("Kronenrand: Was 1 bis 3 m hoch ist und direkt an der Krone liegt, gehört zu ihr", kr(4.25, 0) === 1 && etwa(g.raster.zielZ[zelle(g, 4.25, 0)], 0.1, 1e-6));
  pruefe("Kronenrand: … aber nur eine Zelle weit – der Strauch dahinter bleibt dicht", kr(4.75, 0) === 0 && kr(5.75, 0) === 0 && kr(-5.25, 0) === 0 && g.raster.h[zelle(g, 5, 0)] === 2);
  // Im echten Höhenmodell läuft die Krone zum Boden hin aus. Bliebe die letzte
  // Zelle (0,8 m) stehen, läge rings um den Schatten eine niedrige Mauer.
  const bei = (y) => { const k = zelle(g, 0, y); return [g.raster.krone[k], g.raster.h[k] ? +g.raster.h[k].toFixed(3) : 0, +g.raster.zielZ[k].toFixed(3)]; };
  pruefe("Kronenrand: Was unter 1 m hoch ist und direkt an der Krone liegt, ist ihr Ausläufer und gilt als Boden – das Beet dahinter bleibt", gleich([4.25, 4.75].map(bei), [[0, 0, 0.1], [0, 0.8, 0.9]]), JSON.stringify([4.25, 4.75].map(bei)));
}
{
  // Hecken an der Form – nur im Höhenmodell zu sehen: gerade, gedreht, über
  // Eck, 3,5 m breit. Eine 5 m breite Baumreihe und ein kleiner Baum sind es nicht.
  const block = (x, y, h) => ({ art: "hecke", x, y, hoehe: () => h });
  const alles = (name, objekte, drehung, soll) => { K.FAELLE[name] = () => ({ groesse: [40, 40], objekte }); const g = garten(name, { drehung }), hoch = [...g.raster.h.keys()].filter((k) => g.raster.h[k] >= 3); return hoch.length > 20 && hoch.every((k) => g.raster.krone[k] === soll); };
  const hecke = [block([-15, 15], [0, 1.2], 4)];
  pruefe("Hecken an der Form: schmal und lang ist eine Hecke (dicht) – auch schräg zum Raster und über Eck", [0, 17, 45].every((d) => alles("form", hecke, d, 0)) && alles("form", [...hecke, block([13.8, 15], [-15, 1.2], 4)], 0, 0) && alles("form", [block([-15, 15], [0, 3.5], 4)], 0, 0));
  pruefe("Hecken an der Form: Eine breite Baumreihe ist keine", [0, 17].every((d) => alles("form", [block([-15, 15], [0, 5], 6)], d, 1)));
  pruefe("Hecken an der Form: Ein kleiner Baum ist keine – er ist schmal, aber nicht lang", alles("form", [K.baum([0, 0], 5, 1.6)], 0, 1) && alles("form", [block([0, 3], [0, 2.5], 4)], 0, 1));
  pruefe("Hecken an der Form: Die Grenze ist dreimal so lang wie breit – 2 m × 7 m ist eine Hecke, 2 m × 5 m ein Baum", alles("form", [block([0, 7], [0, 2], 4)], 0, 0) && alles("form", [block([0, 5], [0, 2], 4)], 0, 1));
  // Wie echte kleine Kronen: aus drei Ballen, in 18 Lagen
  const ballen = [K.baum([-1, 0.3], 6, 1.3), K.baum([0.9, 0.9], 5.6, 1.1), K.baum([0.5, -0.9], 5, 1)], lagen = Array.from({ length: 18 }, (_, i) => 5 * i);
  pruefe("Hecken an der Form: … auch nicht, wenn seine Krone unregelmäßig ist", lagen.every((d) => alles("form", ballen, d, 1)), `${lagen.filter((d) => alles("form", ballen, d, 1)).length} von ${lagen.length} Lagen`);
  // Eine Hecke läuft von Westen bis unter einen 10 m hohen Baum. Beide hängen
  // im Höhenmodell zusammen; getrennt gehört jede Zelle, wohin sie soll.
  const amBaum = (bisX, hoehe, drehung = 0) => {
    K.FAELLE["hecke-am-baum"] = () => ({ groesse: [40, 40], objekte: [block([bisX, 0], [-0.6, 0.6], hoehe), K.baum([4, 0], 10, 4)] });
    const g = garten("hecke-am-baum", { drehung }), entlang = Array.from({ length: Math.floor(-bisX - 1.25) * 4 }, (_, i) => zelle(g, bisX + 0.25 + i / 4, 0)), krone = [0, 1, 2, 3].flatMap((r) => [0, 1, 2, 3].map((i) => zelle(g, 4 + r * Math.cos(i * Math.PI / 2), r * Math.sin(i * Math.PI / 2))));
    return { hecke: entlang.filter((k) => !g.raster.krone[k]).length / entlang.length, baum: krone.every((k) => g.raster.krone[k] === 1) };
  };
  const getrennt = [0, 17, 45].map((d) => amBaum(-14, 4, d));
  pruefe("Hecken an der Form: Eine Hecke, die einen großen Baum berührt, wird von seiner Krone getrennt", getrennt.every(({ hecke, baum }) => hecke === 1 && baum), JSON.stringify(getrennt));
  pruefe("Hecken an der Form: … ein 4 m langer Zipfel nicht, und auch nicht, was höher als 6,5 m ist (Bäume nebeneinander)", gleich([amBaum(-4, 4), amBaum(-14, 7.5)], [{ hecke: 0, baum: true }, { hecke: 0, baum: true }]) && amBaum(-6, 4).hecke === 1, JSON.stringify([amBaum(-4, 4), amBaum(-6, 4), amBaum(-14, 7.5)]));
}
{
  // Hecken aus dem Plan. Im Höhenmodell steht ein breiter hoher Block: Dicht
  // wird darin nur das Band, das die Hecke des Plans einnimmt.
  K.FAELLE["block"] = () => ({ groesse: [30, 30], objekte: [{ art: "baum", x: [-10, 10], y: [-10, 10], unten: 0, hoehe: () => 4 }] });
  const band = (mehr, punkte = [[-9, 0.25], [9, 0.25]]) => { const e = K.eingabe("block", { stufen: "keine" }), g = garten(e, {}, { planObjekte: [linie({ e }, "hecke", punkte, { hoehe: 4, ...mehr })] }); return { g, breit: imRechteck(g, [-0.01, 0.26 + 0.24], [-9.9, 9.9]).filter((k) => !g.raster.krone[k]).length / 2 }; };
  pruefe("Hecken aus dem Plan: so breit wie im Plan, ohne Angabe 0,8 m", band({ breite: 2.4 }).breit === 2.5 && band({ breite: 1.2 }).breit === 1.5 && band({}).breit === 0.5 && band({ breite: 1 }).breit === 1.5 && STANDARD.planHeckeBreiteM === 0.8, [2.4, 1.2, undefined].map((breite) => `${breite || "ohne"}: ${band({ breite }).breit} m`).join(" · "));
  // Eine ganz schmale Hecke, schräg: Jede Zelle hängt mit der nächsten zusammen
  const { g } = band({ breite: 0.3 }, [[-8, -5], [8, 4]]), schmal = new Set(imRechteck(g, [-9, 9], [-9, 9]).filter((k) => !g.raster.krone[k])), offen = [[...schmal][0]], { spalten } = g.raster;
  for (const k of offen) { schmal.delete(k); for (const d of [-1, 1, -spalten, spalten, -spalten - 1, -spalten + 1, spalten - 1, spalten + 1]) if (schmal.has(k + d)) { schmal.delete(k + d); offen.push(k + d); } }
  pruefe("Hecken aus dem Plan: Auch eine 0,3 m schmale, schräge Hecke hat keine Lücken", schmal.size === 0 && offen.length >= 32, `${offen.length} Zellen am Stück`);
  pruefe("Hecken aus dem Plan: Ist sie seit dem Eintrag gewachsen (von 3 auf 4 m), bleibt sie eine Hecke", band({ breite: 2.4, hoehe: 3 }).breit === 2.5);
  pruefe("Hecken aus dem Plan: Eine 4 m hohe Thuja ist dicht, mit und ohne Eintrag im Plan", ["hohe-hecke-im-plan", "hohe-hecke"].every((name) => garten(name).raster.krone.every((v) => v === 0)));
}
{
  // Eine 1,8-m-Hecke läuft unter zwei Bäumen durch (10 m und 5,5 m hoch): Die
  // Kronen reichen dort bis zum Boden.
  K.FAELLE["hecke-unter-baeumen"] = () => ({ groesse: [50, 30], objekte: [K.hecke([-20, 20], [-1, 0], 1.8, { imPlan: true, breite: 1 }), K.baum([0, 0], 10, 4), K.baum([12, 0], 5.5, 2.5)] });
  const e = K.eingabe("hecke-unter-baeumen", { stufen: "keine" }), mit = (...hecken) => garten(e, {}, { planObjekte: hecken });
  const da = (g, x, y = -0.5) => { const k = zelle(g, x, y); return { h: g.raster.h[k], krone: g.raster.krone[k], unten: g.raster.unten[k] }; };
  const bisZumBoden = ({ h, krone, unten }) => h > 4.5 && krone === 1 && unten === 0, dicht = ({ krone }) => krone === 0;
  const lang = [undefined, 1.8].map((hoehe) => mit(...e.planObjekte.map((o) => ({ ...o, hoehe }))));
  pruefe("Hecke unter Bäumen: Die Kronen reichen dort bis zum Boden, daneben nicht – und die Hecke bleibt eine Hecke", lang.every((g) => bisZumBoden(da(g, 0)) && bisZumBoden(da(g, 12)) && etwa(da(g, 0, 1.5).unten, 2.5, 0.05) && dicht(da(g, -10)) && etwa(da(g, -10).h, 1.8, 0.001)));
  // Eine kurze Hecke ganz unter dem kleinen Baum: Im Höhenmodell ist nur er zu
  // sehen – was die Hecke ist, sagt ihre Höhe im Plan.
  const kurz = (x, hoehe) => da(mit(linie({ e }, "hecke", [[x - 1.5, -0.5], [x + 1.5, -0.5]], { breite: 1, hoehe })), x);
  pruefe("Hecke ganz unter einem Baum: Ihre Höhe im Plan entscheidet, was sie ist und was Baum – ohne die Angabe gilt alles als Hecke", bisZumBoden(kurz(12, 1.8)) && dicht(kurz(12, 5)) && dicht(kurz(12, undefined)));
  pruefe("Hecke: Was über 6,5 m aufragt, ist immer ein Baum", bisZumBoden(kurz(0, 9)));
}

// --- Ziele: Wo wird die Sonne gebraucht? ------------------------------------------------
{
  const g = garten("frei"), schraeg = garten("frei", { drehung: 17 }), selbst = K.zellenIm(schraeg.e.parcels[0].ring25832, schraeg.e.gitter);
  pruefe("Ziele: alle Zellen, deren Mitte im Grundstück liegt, der Reihe nach", g.raster.ziele.length === 80 * 60 && gleich([...schraeg.raster.ziele], selbst.sort((a, b) => a - b)), `${g.raster.ziele.length} bzw. ${schraeg.raster.ziele.length} Ziele`);
  const { spalten, ziele, box } = schraeg.raster, xs = [...ziele].map((k) => k % spalten), ys = [...ziele].map((k) => Math.floor(k / spalten));
  pruefe("Ziele: dazu ihr Rechteck, der höchste Zielpunkt (die Hecke, nicht der Baum) und die Lage im Messnetz", gleich(box, { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }) && schraeg.raster.west === schraeg.e.gitter.west && schraeg.raster.nord === schraeg.e.gitter.nord && etwa(garten("beet-im-kronenschatten", { stufen: "keine" }).raster.zielZmax, 2.1, 0.001));
  // Zwei Flurstücke nebeneinander und eins getrennt davon
  const [o, n] = g.e.ort.mitteUtm, teile = [rechteck(o - 20, n - 15, 15, 30), rechteck(o - 5, n - 15, 5, 30), rechteck(o + 10, n - 15, 10, 30)], mehrere = N.bereiteRaster(g.e.gitter, teile, [], {}).raster.ziele;
  pruefe("Ziele: Mehrere Flurstücke – keine Zelle doppelt, dazwischen keine", mehrere.length === 4 * 30 * 30 && new Set(mehrere).size === mehrere.length && !mehrere.includes(zelle(g, 5, 0)));
}
{
  // Der Rand des Dachs: Das Haus ragt 0,8 m über seinen Umriss, die Garage
  // ist im Höhenmodell eine Zelle breiter und an der Kante verwischt.
  const g = garten("saum"), rand = [...g.raster.ziele].filter((k) => g.raster.h[k] >= 3);
  pruefe("Dachrand: Wo das Dach übersteht, gibt es keine Stufe", rand.length === 0 && !istZiel(g, zelle(g, 0, 4.3)) && istZiel(g, zelle(g, 0, 5.2)));
  K.FAELLE["garage"] = () => ({ groesse: [30, 30], objekte: [
    K.quader([-3, 3], [-2, 2], 2.5, { typ: "garage" }), K.mauer([-3.5, 3.5], [2, 2.5], 1.6), K.mauer([-3.5, 3.5], [-2.5, -2], 1.6),
    K.beet([-3, 3], [2.5, 3], 1.2), K.hecke([-3.5, 3.5], [3.5, 4.5], 1.8), K.baum([8, 0], 6, 3)] });
  const garage = garten("garage", { stufen: "keine" }), ziel = (x, y) => istZiel(garage, zelle(garage, x, y));
  pruefe("Dachrand einer Garage: Was dort mindestens 60 % so hoch ist, ist noch Dach – ein Beet und eine Hecke daneben nicht", !ziel(0, 2.25) && !ziel(0, -2.25) && ziel(0, 2.75) && ziel(0, 4) && ziel(0, 5));
  // Wozu das gut ist: Ein Dach, das nördlich der Garage etwas übersteht, gäbe
  // dort sonst einen hellen Streifen – am Boden davor ist Schatten.
  K.FAELLE["dachkante"] = () => ({ groesse: [30, 30], objekte: [K.quader([-3, 3], [-2, 2], 2.5, { typ: "garage" }), K.mauer([-3, 3], [2, 2.5], 2.3)] });
  const kante = (s) => { const g = garten("dachkante", { stufen: "keine" }, { s }), std = stundenIm(S.rechneTage(g.raster, testTage(g.ort, SECHS)), GARTENJAHR); return ([von, bis]) => { const zellen = new Set(imRechteck(g, [-3, 3], [von, bis])), werte = [...std].filter((_, i) => zellen.has(g.raster.ziele[i])); return werte.length ? werte.reduce((a, b) => a + b) / werte.length : null; }; };
  const [mit, ohne] = [kante(STANDARD), kante({ ...STANDARD, saumOhneStufeAnteil: 9 })];
  pruefe("Dachrand: ohne die 60 % läge nördlich der Garage ein heller Streifen neben dem Schatten", mit([2, 2.5]) === null && ohne([2, 2.5]) - mit([2.5, 3]) > 4, `${de(ohne([2, 2.5]))} h auf der Dachkante, ${de(mit([2.5, 3]))} h am Boden davor`);
}

// --- Was fehlt? Hinweise und Fehler ----------------------------------------------------------
{
  pruefe("Hinweise: Ist alles da, gibt es keine", gleich(garten("siedlung-sued").hinweise, []));
  const arten = (g) => g.hinweise.map((h) => h.art || h);
  pruefe("Hinweis „grob“: nur mit den groben Höhenklassen", gleich(arten(garten("frei", { stufen: "grob" })), ["grob"]));
  pruefe("Hinweis „rand-gekuerzt“: mit den Metern, die es sind", gleich(garten("frei", { rand: 23 }).hinweise, [{ art: "rand-gekuerzt", rand: 23 }]));
  const flug = ([tag, monat]) => arten(garten("frei", {}, { stand: { bdom: { jahr: 2024, monat, tag }, dgm: null, kachel: "erfunden" } }));
  pruefe("Hinweis „ohne-laub“: gemessen, als auch die Rechnung die Bäume für kahl hält (November bis April) – ohne bekanntes Datum keiner", [[1, 1], [8, 3], [30, 4], [1, 11], [24, 12]].every((tag) => gleich(flug(tag), ["ohne-laub"])) && [[1, 5], [21, 6], [30, 9], [4, 10], [31, 10]].every((tag) => gleich(flug(tag), [])) && gleich(arten(garten("frei", {}, { stand: null })), []) && gleich(arten(garten("frei", {}, { stand: { bdom: null, dgm: { jahr: 2019, monat: 3, tag: 1 } } })), []));
  const e = K.eingabe("frei"), zaun = linie({ e }, "zaun", [[-20, -15], [20, -15]]);
  pruefe("Hinweis „zaeune“: Ein Zaun im Plan zählt nicht mit – am Raster ändert er nichts", gleich(arten(garten(e, {}, { planObjekte: [zaun] })), ["zaeune"]) && gleich(garten(e, {}, { planObjekte: [zaun] }).raster, garten(e).raster));

  // Gebäude, die im Höhenmodell fehlen
  const neu = K.eingabe("neubau"), ohneHoehe = { art: "ohne-hoehe", typ: "haus", hoehe: 7 };
  pruefe("Hinweis „ohne-hoehe“: mit Typ und angenommener Höhe", gleich(garten(neu).hinweise, [ohneHoehe]) && gleich(garten("zellarten").hinweise, [{ art: "ohne-hoehe", typ: "garage", hoehe: 2.5 }, ohneHoehe]));
  const imPlan = garten(neu, {}, { planObjekte: [flaeche({ e: neu }, "haus", [-6, 6], [-5, 5], { name: "Anbau" })] });
  pruefe("Hinweis „ohne-hoehe“: Steht das Gebäude auch im Plan, wird es einmal gemeldet – mit seinem Namen", gleich(imPlan.hinweise, [{ art: "ohne-hoehe", typ: "haus", name: "Anbau", hoehe: 7 }]));
  const bauteil = garten(neu, {}, { gebaeude: neu.gebaeude.map((h) => ({ ...h, typ: null })) });
  pruefe("Hinweis „ohne-hoehe“: Ein Bauteil allein bekommt keine – das Gebäude, zu dem es gehört, zählt", gleich(bauteil.hinweise, []) && bauteil.raster.h[zelle(bauteil, 0, 0)] < 0.1);
  // Wann fehlt eins? Beim Flug stand auf dem Grund eines 10 m × 10 m großen
  // Hauses schon etwas: auf 45 % 3 m hoch (oder überall 1,4 m) – oder auf 50 %.
  K.FAELLE["niedrig"] = () => ({ groesse: [40, 30], objekte: [K.quader([-5, 5], [-5, 5], 1.4)] });
  const baugrund = (bis) => { K.FAELLE["baugrund"] = () => ({ groesse: [40, 30], objekte: [K.quader([-5, 5], [-5, 5], 7, { imModell: false }), K.mauer([-5, bis], [-5, 5], 3)] }); const g = garten("baugrund", { stufen: "keine" }); return [g.hinweise, g.raster.h[zelle(g, -4, 0)], g.raster.h[zelle(g, 4, 0)]]; };
  pruefe("Ein Gebäude fehlt im Höhenmodell, wenn sein Grund dort nicht einmal zur Hälfte 1,5 m hoch ist", gleich(garten("niedrig", { stufen: "keine" }).hinweise, [ohneHoehe]) && gleich(baugrund(-0.5), [[ohneHoehe], 7, 7]), JSON.stringify(baugrund(-0.5)));
  pruefe("… sonst gilt, was da ist", gleich(baugrund(0), [[], 3, 0]), JSON.stringify(baugrund(0)));
  // Der häufigste Fall: ein neuer Carport an der Hauswand. Die Dachkante des
  // Hauses ragt in ihn hinein – dort bleibt es so hoch.
  K.FAELLE["carport-neu"] = () => ({ groesse: [40, 30], objekte: [K.quader([-6, 6], [0, 8], 8), K.mauer([-6.5, 6.5], [-0.5, 0], 6), K.quader([-2, 2], [-3, 0], 2.5, { typ: "carport", imModell: false })] });
  const carport = garten("carport-neu", { stufen: "keine" }), hoehen = (y) => imRechteck(carport, [-2, 2], y).map((k) => carport.raster.h[k]);
  pruefe("Ein neuer Carport direkt an der Hauswand fehlt, auch wenn die Dachkante des Hauses hineinragt – sie bleibt, wie sie ist", gleich(carport.hinweise, [{ art: "ohne-hoehe", typ: "carport", hoehe: 2.5 }]) && hoehen([-3, -0.5]).every((v) => v === 2.5) && hoehen([-0.5, 0]).every((v) => v === 6), JSON.stringify(carport.hinweise));
  // Wo heute gebaut ist, stand beim Flug ein Strauch, ein Auto, ein Schuppen,
  // ein Haufen Aushub – alles höher als 1,5 m.
  const vorher = { "Strauch": [[-1, 0], [-1, 0], 1.6], "Auto": [[-4, 0.5], [-1, 1], 1.6], "Schuppen": [[1, 4], [1, 3.5], 2.3], "Aushub": [[-3, 2], [-2, 3], 1.7] };
  const uebersehen = Object.entries(vorher).filter(([, stand]) => { K.FAELLE["bauplatz"] = () => ({ groesse: [40, 30], objekte: [K.quader([-6, 6], [-5, 5], 7, { imModell: false }), K.mauer(...stand)] }); return !gleich(garten("bauplatz").hinweise, [ohneHoehe]); }).map(([was]) => was);
  pruefe("Ein neues Haus fehlt auch dann, wenn beim Flug auf seinem Grund ein Strauch, ein Auto, ein Schuppen oder Aushub stand", !uebersehen.length, uebersehen.join(", "));
  // Am Bildrand lässt es sich nicht beurteilen
  K.FAELLE["am-bildrand"] = () => ({ groesse: [40, 30], objekte: [K.quader([28, 36], [-5, 5], 7, { imModell: false })] });
  pruefe("Liegt es nur zum Teil im Bild, wird nichts angenommen", garten("am-bildrand", { rand: 60 }).hinweise.length === 1 && gleich(garten("am-bildrand", { rand: 15 }).hinweise, [{ art: "rand-gekuerzt", rand: 15 }]));
}
{
  // Lücken im Höhenmodell, etwa an der Landesgrenze. ohneHoehe(k, x, y): Fehlt
  // die Höhe in dieser Zelle (Spalte x, Zeile y des Grundstücks, 80 × 60)?
  const e = K.eingabe("frei"), { spalten, west, nord } = e.gitter, [mo, mn] = e.ort.mitteUtm, x0 = (mo - 20 - west) * 2, y0 = (nord - mn - 15) * 2;
  const mitLuecke = (ohneHoehe) => () => N.bereiteRaster({ ...e.gitter, werte: e.gitter.werte.map((v, k) => (ohneHoehe((k % spalten) - x0, Math.floor(k / spalten) - y0) ? NaN : v)) }, e.parcels, []);
  const imGarten = (x, y) => x >= 0 && x < 80 && y >= 0 && y < 60;
  pruefe("Gibt es für das Grundstück keine einzige Höhe, ist das ein Fehler („keine-hoehen“) – kein sonniger Rasen", grundVon(mitLuecke(imGarten)) === "keine-hoehen");
  pruefe("… ebenso, wenn sie für die Hälfte des Grundstücks fehlen", grundVon(mitLuecke((x, y) => imGarten(x, y) && y >= 30)) === "keine-hoehen" && grundVon(mitLuecke((x, y) => imGarten(x, y) && (y > 30 || (y === 30 && x > 0)))) === "kein Fehler");
  const einzeln = mitLuecke((x, y) => imGarten(x, y) && x % 3 < 2 && y % 3 < 2 && x < 40)(), { h, zielZ, ziele } = einzeln.raster;
  pruefe("Einzelne Zellen ohne Höhe (auch 2 × 2) gelten als Boden, ohne Hinweis", ziele.length === 4800 && gleich(einzeln.hinweise, []) && [...ziele].every((k) => h[k] < 0.06 && zielZ[k] < 0.16));
  // Ab 3 × 3 Zellen ist es eine Lücke: Dort könnte etwas stehen.
  const innen = mitLuecke((x, y) => x >= 10 && x < 13 && y >= 20 && y < 23)(), fehlen = [...Array(9)].map((_, i) => (y0 + 20 + Math.floor(i / 3)) * spalten + x0 + 10 + (i % 3));
  pruefe("Fehlt ein Stück ab 3 × 3 Zellen, sagt ein Hinweis das, und im Garten bekommt es keine Stufe", gleich(innen.hinweise, [{ art: "hoehen-luecke", imGarten: true }]) && innen.raster.ziele.length === 4791 && !fehlen.some((k) => innen.raster.ziele.includes(k)), JSON.stringify(innen.hinweise));
  const draussen = mitLuecke((x, y) => y >= 80)();
  pruefe("… liegt es außerhalb (hinter der Landesgrenze), bekommt der Garten überall seine Stufe – mit Hinweis", gleich(draussen.hinweise, [{ art: "hoehen-luecke", imGarten: false }]) && draussen.raster.ziele.length === 4800);
}

// --- Das Kataster fehlt oder ist unvollständig --------------------------------------------------
{
  const aus = garten("zellarten", { stufen: "keine", ohneKataster: true }), { raster: r } = aus;
  pruefe("Kataster nicht erreichbar: Alles Hohe ist dicht, es gibt keine Kronen – mit Hinweis", r.krone.every((v) => v === 0) && r.unten.every((v) => v === 0) && r.h[zelle(aus, 0, -11)] > 9 && gleich(aus.hinweise, ["ohne-gebaeude"]));
  pruefe("… und auf einem Dach oder Baum wird keine Sonne gezählt: Gefragt wird am Boden", etwa(r.zielZ[zelle(aus, -20, 10)], 0.1, 1e-6) && etwa(r.zielZ[zelle(aus, 0, -11)], 0.1, 1e-6) && etwa(r.zielZ[zelle(aus, 21, -9)], 2.1, 1e-6));
}
{
  // 500 Einträge: Die Antwort ist abgeschnitten, das Haus im Grundstück fehlt.
  // Dazu ein Baum im Garten und einer 30 m weiter
  const e = K.eingabe("kataster-500"), hinzu = (x, y) => { for (let dy = -2; dy <= 2; dy += 0.5) for (let dx = -2; dx <= 2; dx += 0.5) e.gitter.werte[zelle({ e, raster: e.gitter }, x + dx, y + dy)] = 8; };
  hinzu(-12, 8);
  hinzu(0, -45);
  const mit = garten(e), kr = (g, x, y) => g.raster.krone[zelle(g, x, y)];
  pruefe("Kataster mit 500 Einträgen: Ab da fragt die App noch einmal mit 15 m Rand", N.brauchtNaheGebaeude(e.gebaeude) && e.gebaeude.length === 500 && !N.brauchtNaheGebaeude(e.gebaeude.slice(1)) && !N.brauchtNaheGebaeude(null));
  pruefe("… die zweite Antwort kennt das Haus im Grundstück: dicht, ohne Stufe", !istZiel(mit, zelle(mit, 0, 0)) && kr(mit, 0, 0) === 0 && etwa(mit.raster.h[zelle(mit, 0, 0)], 6, 0.3) && gleich(mit.hinweise, ["gebaeude-unvollstaendig"]));
  pruefe("… ein Baum im Garten ist eine Krone, einer weiter als 15 m draußen könnte ein Haus sein: dicht", kr(mit, -12, 8) === 1 && kr(mit, 0, -45) === 0 && mit.raster.h[zelle(mit, 0, -45)] === 8);
  const ohne = garten(e, {}, { gebaeudeNah: null }), beide = garten(e, {}, { gebaeudeNah: e.gebaeude });
  pruefe("… fehlt auch die zweite Antwort (oder ist sie abgeschnitten), gilt es wie „nicht erreichbar“", [ohne, beide].every((g) => gleich(g.hinweise, ["ohne-gebaeude"]) && kr(g, -12, 8) === 0));
}

// --- Gegen eine eigene, einfache Fassung derselben Regeln -----------------------------------------
{
  // rasterNachPlan (tests/sonne-kuenstlich.mjs) setzt die Regeln so um, wie sie
  // zuerst im Bauplan standen. Mit denselben Werten muss bereiteRaster in jeder
  // Zelle dasselbe ergeben – bis auf die Unterkante einer Krone, neben der ein
  // höheres Dach steht: Dessen Höhe zählt hier nicht mehr mit.
  const ERSTE_WERTE = { ...STANDARD, hoechstwertFensterZellen: 5, kronenRandM: 0, heckeLaengeJeBreite: 0, heckeAmBaumAbM: Infinity, glasRandM: 0, saumOhneStufeAnteil: Infinity, planHeckeBreiteM: 1 };
  const faelle = ["quader", "mauer", "baum", "beet-im-kronenschatten", "obstbaum", "hohe-hecke", "hohe-hecke-im-plan", "neubau", "gewaechshaus", "saum", "kataster-fehlt", "siedlung-sued", "siedlung-nord"];
  const anders = [];
  let zellen = 0, neben = 0;
  for (const name of faelle) for (const abwandlung of [{}, { drehung: 17, stufen: "keine", breite: 50.4 }, { drehung: 45, stufen: "grob", breite: 52.5 }]) {
    const { e, raster: r } = garten(name, abwandlung, { s: ERSTE_WERTE }), soll = K.rasterNachPlan(e);
    const ungleich = ["h", "krone", "zielZ", "ziele"].filter((feld) => !gleich(r[feld], soll[feld]));
    if (!gleich(r.box, soll.box) || !etwa(r.zielZmax, soll.zielZmax, 1e-6)) ungleich.push("box/zielZmax");
    const unten = [...r.unten.keys()].filter((k) => r.unten[k] !== soll.unten[k]);
    const neuDach = (k) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const q = k + dy * r.spalten + dx; if (!r.krone[q] && r.h[q] / 4 === soll.unten[k]) return true; } return false; };
    if (unten.some((k) => r.unten[k] > soll.unten[k] || !neuDach(k))) ungleich.push("unten");
    if (ungleich.length) anders.push(`${name} ${JSON.stringify(abwandlung)}: ${ungleich}`);
    zellen += r.h.length;
    neben += unten.length;
  }
  pruefe("Mit den ersten Werten des Bauplans: Zelle für Zelle dasselbe wie eine zweite, einfache Fassung (39 Gärten)", !anders.length, anders.length ? anders.join(" · ") : `${zellen.toLocaleString("de-DE")} Zellen, ${neben} mit anderer Unterkante neben einem Dach`);
}
{
  // Die Eingaben bleiben, wie sie sind
  const e = K.eingabe("zellarten"), kopie = structuredClone({ werte: e.gitter.werte, parcels: e.parcels, gebaeude: e.gebaeude, planObjekte: e.planObjekte });
  garten(e);
  pruefe("bereiteRaster ändert weder Höhen noch Gebäude noch Plan", gleich({ werte: e.gitter.werte, parcels: e.parcels, gebaeude: e.gebaeude, planObjekte: e.planObjekte }, kopie));
}

// =========================================================================
// 3. Der ganze Weg gegen die Wahrheit
// =========================================================================
// Die Szene kennt jede Höhe genau, die wahre Unterkante jeder Krone und was wo
// steht; dazu rechnet sonne-bezug.mjs jeden Strahl einzeln, ohne
// Vereinfachung. Grünriss sieht nur gerundete Oberkanten, die Umrisse der
// Gebäude und den Plan. Wie weit liegt es daneben?
const gegenWahrheit = (name, abwandlung, angaben) => {
  const g = garten(name, abwandlung, angaben), tage = testTage(g.ort, SECHS);
  return unterschied(stundenIm(S.rechneTage(g.raster, tage), GARTENJAHR), stundenIm(bezug(g.e.wahr, tage, { ziele: g.raster.ziele }), GARTENJAHR));
};
{
  // Fall, Abwandlung, höchstens so viele Minuten daneben (im Mittel aller
  // Stellen) und so viel Prozent der Stellen mit einer anderen Stufe
  const faelle = [
    ["siedlung-sued", {}, 12, 4], ["siedlung-sued", { drehung: 30 }, 12, 4], ["siedlung-nord", {}, 15, 8], ["siedlung-nord", { drehung: 30 }, 15, 8],
    ["baum", {}, 4, 1], ["obstbaum", { drehung: 30 }, 4, 1], ["hohe-hecke", { drehung: 30 }, 4, 1], ["beet-im-kronenschatten", { drehung: 17 }, 5, 1],
    ["garage", { drehung: 30 }, 4, 1], ["saum", {}, 4, 1], ["neubau", { drehung: 17 }, 4, 1], ["gewaechshaus", { drehung: 30 }, 1, 0.1],
  ];
  const alle = faelle.map(([name, abwandlung, minuten, prozent]) => {
    const u = gegenWahrheit(name, abwandlung);
    pruefe(`Gegen die Wahrheit – ${name}${abwandlung.drehung ? `, ${abwandlung.drehung}° gedreht` : ""}: im Mittel höchstens ${minuten} min, andere Stufe höchstens ${de(prozent, prozent < 1 ? 1 : 0)} %`, u.mittel <= minuten && u.andereStufe <= prozent, alsText(u));
    return u;
  });
  const ueberAlle = (feld) => alle.reduce((a, u) => a + u[feld], 0) / alle.length;
  pruefe("… im Mittel aller 12 Gärten höchstens 7 min und 2,5 %", ueberAlle("mittel") <= 7 && ueberAlle("andereStufe") <= 2.5, `Ø ${de(ueberAlle("mittel"))} min, ${de(ueberAlle("andereStufe"))} %`);
  // So scharf ist kein echtes Höhenmodell: Dort ist jede Zelle ein Mittel, und
  // an jeder Kante steht ein Wert dazwischen. Dieselben Gärten mit dem Mittel
  // aus 3 × 3 Punkten je Zelle, einmal auch noch leicht weichgezeichnet. Hinter
  // einer schmalen Hecke wird es dann zu sonnig (im Höhenmodell ist sie zu
  // niedrig). Die Zahlen: höchstens so viele Minuten und Prozent.
  const unscharf = {
    "Zellmittel": [{ proben: 3 }, [[36, 5], [26, 9], [44, 15], [32, 14], [4, 1], [4, 1], [11, 2], [14, 2], [9, 2], [10, 1], [4, 1], [1, 0.1]], [15, 4]],
    "0,25 m weich": [{ proben: 3, weich: 0.25 }, [[52, 6], [41, 11], [62, 20], [46, 18], [4, 1], [5, 1], [20, 2], [17, 2], [13, 2], [16, 2], [4, 1], [1, 0.1]], [23, 5]],
  };
  for (const [wie, [mehr, jeGarten, imMittel]] of Object.entries(unscharf)) {
    const u = faelle.map(([name, abwandlung]) => gegenWahrheit(name, { ...abwandlung, ...mehr })), drueber = u.flatMap((v, i) => (v.mittel <= jeGarten[i][0] && v.andereStufe <= jeGarten[i][1] ? [] : [`${faelle[i][0]}: ${alsText(v)}`]));
    const [minuten, prozent] = ["mittel", "andereStufe"].map((feld) => u.reduce((a, v) => a + v[feld], 0) / u.length);
    pruefe(`Gegen die Wahrheit, so unscharf wie ein echtes Höhenmodell (${wie}): jeder der 12 Gärten in seinen Grenzen, im Mittel höchstens ${imMittel[0]} min und ${imMittel[1]} %`, !drueber.length && minuten <= imMittel[0] && prozent <= imMittel[1], `Ø ${de(minuten)} min, ${de(prozent)} %${drueber.length ? " · " + drueber.join(" · ") : ""}`);
  }
  const grob = gegenWahrheit("siedlung-sued", { stufen: "grob" });
  pruefe("… mit den groben Höhenklassen höchstens 45 min (Sollwert aus 9.2)", grob.mittel <= 45, alsText(grob));
  hinweisOffen(`Steht ein Haus nicht im Kataster, hält Grünriss es für einen Baum: ${alsText(gegenWahrheit("kataster-fehlt"))}`);
  hinweisOffen(`Ist das Kataster nicht erreichbar, wird es viel zu schattig: ${alsText(gegenWahrheit("siedlung-sued", { ohneKataster: true }))}`);
}

// =========================================================================
// 4. Nach der Rechnung
// =========================================================================
// Ein Ergebnis wie von rechneTage, aber ausgedacht: minutenVon(x, y, monat)
// nennt die Minuten direkter Sonne am Tag für die Zelle in Spalte x, Zeile y.
// Ein Viertel davon liegt morgens, die Hälfte mittags.
const MONATE = Z.STANDARD.monate;
function ausgedacht({ spalten, ziele }, minutenVon, { letzte = () => 1200, krone = () => false } = {}) {
  const nz = ziele.length, wo = (i) => [ziele[i] % spalten, Math.floor(ziele[i] / spalten)];
  const reihe = (mal) => Uint16Array.from({ length: MONATE.length * nz }, (_, j) => mal * minutenVon(...wo(j % nz), MONATE[Math.floor(j / nz)]));
  return { monate: [...MONATE], minuten: reihe(1), morgens: reihe(0.25), mittags: reihe(0.5), letzteSonne: Uint16Array.from({ length: nz }, (_, i) => letzte(...wo(i))), unterKrone: Uint8Array.from({ length: nz }, (_, i) => (krone(...wo(i)) ? 1 : 0)) };
}
// Ein kleines Raster als Text: je Zeichen eine Zelle – S sonnig, H
// halbschattig, D schattig (dunkel), „.“ gar kein Ziel (Haus, Nachbar)
const MINUTEN = { S: 480, H: 240, D: 60 };
function ausText(zeilen) {
  const spalten = zeilen[0].length, zahl = spalten * zeilen.length, zeichen = zeilen.join("");
  const raster = { spalten, zeilen: zeilen.length, zelle: 0.5, west: 0, nord: zeilen.length / 2, h: new Float32Array(zahl), zielZ: new Float32Array(zahl).fill(0.1), ziele: Int32Array.from([...zeichen].flatMap((c, k) => (c === "." ? [] : [k]))) };
  return { raster, ergebnis: ausgedacht(raster, (x, y) => MINUTEN[zeilen[y][x]]) };
}
const alsZeilen = (klassen, spalten) => Array.from({ length: klassen.length / spalten }, (_, y) => Array.from(klassen.subarray(y * spalten, (y + 1) * spalten), (c) => (c === N.KEINE_STUFE ? "." : "SHD"[c])).join(""));
const geglaettet = (...zeilen) => { const { raster, ergebnis } = ausText(zeilen); return alsZeilen(N.auswerten(ergebnis, raster, "gartenjahr").klassen, raster.spalten).join("/"); };

// --- Stufen und Zeiträume ----------------------------------------------------------------
{
  // Je 20 Zellen mit derselben Sonne: genau auf den Grenzen und eine Minute darunter
  const raster = ausText(Array(4).fill("S".repeat(25))).raster, grenzen = ausgedacht(raster, (x) => [360, 359, 180, 179, 0][Math.floor(x / 5)]);
  const { stunden, klassen, flaechen } = N.auswerten(grenzen, raster, "gartenjahr");
  pruefe("Stufen: sonnig ab 6 Stunden, halbschattig ab 3, darunter schattig – genau auf der Grenze", alsZeilen(klassen, 25)[0] === "SSSSSHHHHHHHHHHDDDDDDDDDD" && stunden instanceof Float32Array && stunden[0] === 6 && etwa(stunden[5], 359 / 60, 1e-6));
  pruefe("Stufen: dazu ihre Flächen in m²", gleich(flaechen, { sonnig: 5, halbschattig: 10, schattig: 10 }));
  // Jeden Monat etwas anderes: Jeder Monat eines Zeitraums zählt gleich viel
  const jahr = { 3: 60, 4: 120, 5: 240, 6: 480, 7: 600, 8: 300, 9: 180, 10: 30 }, uebersJahr = ausgedacht(raster, (x, y, monat) => jahr[monat]);
  const im = (zeitraum) => N.auswerten(uebersJahr, raster, zeitraum).stunden[7];
  pruefe("Zeiträume: das Mittel ihrer Monate – Gartenjahr April bis September, Frühling März und April, Sommer Juni und Juli, Herbst September und Oktober", etwa(im("gartenjahr"), 320 / 60, 1e-6) && im("fruehling") === 1.5 && im("sommer") === 9 && im("herbst") === 1.75);
  // Dieselben Zahlen beim Antippen
  const hier = N.stelle(uebersJahr, raster, [5, 1], "gartenjahr"), sommer = N.stelle(uebersJahr, raster, [5, 1], "sommer"), fruehling = N.stelle(uebersJahr, raster, [5, 1], "fruehling");
  pruefe("Antippen: Stunden und Stufe des Zeitraums – und die andere Lesart (Hochsommer bzw. Gartenjahr), wenn sie eine andere Stufe ergibt", etwa(hier.stunden, 320 / 60, 1e-6) && hier.stufe === "halbschattig" && gleich(hier.andere, { zeitraum: "sommer", stufe: "sonnig" }) && sommer.stufe === "sonnig" && gleich(sommer.andere, { zeitraum: "gartenjahr", stufe: "halbschattig" }) && fruehling.stufe === "schattig" && fruehling.andere === null);
  pruefe("Antippen: … sonst nichts", N.stelle(ausgedacht(raster, () => 400), raster, [5, 1], "gartenjahr").andere === null);
  pruefe("Antippen: die Tageszeit – morgens, mittags und der Rest nachmittags, im selben Zeitraum", etwa(hier.tageszeit.morgens, 80 / 60, 1e-6) && etwa(hier.tageszeit.mittags, 160 / 60, 1e-6) && etwa(hier.tageszeit.nachmittags, 80 / 60, 1e-6) && sommer.tageszeit.mittags === 4.5);
  pruefe("Antippen: das Jahresband – je Monat Stunden und Stufe", gleich(hier.band.map((b) => [b.monat, b.stunden, b.stufe]), [[3, 1, "schattig"], [4, 2, "schattig"], [5, 4, "halbschattig"], [6, 8, "sonnig"], [7, 10, "sonnig"], [8, 5, "halbschattig"], [9, 3, "halbschattig"], [10, 0.5, "schattig"]]));
}

// --- Glätten (Festlegung L) ------------------------------------------------------------------
{
  pruefe("Glätten: Flecken aus 1 bis 3 Zellen gehen in ihrer Umgebung auf", geglaettet("SSSSSSSS", "SHSSHHSS", "SSSSHSSS", "SSSSSSSS") === Array(4).fill("SSSSSSSS").join("/"));
  const bleibt = ["SSSSSSSS", "SHHSSSSS", "SHHSDDDD", "SSSSSSSS"];
  pruefe("Glätten: Ab 4 Zellen (1 m²) bleibt ein Fleck", geglaettet(...bleibt) === bleibt.join("/"));
  pruefe("Glätten: Nur über Eck hängt nichts zusammen – zwei mal zwei Zellen sind zwei kleine Flecken", geglaettet("SSSSSS", "SHHSSS", "SSSHHS", "SSSSSS") === Array(4).fill("SSSSSS").join("/"));
  pruefe("Glätten: Es gewinnt die Stufe, die rundherum am häufigsten ist", geglaettet("DDDSSS", "DDHSSS", "DDDSSS") === "DDDSSS/DDDSSS/DDDSSS" && geglaettet("SSSDDD", "SSSHDD", "SSSDDD") === "SSSDDD/SSSDDD/SSSDDD" && geglaettet("SSSSS", "DDHDD", "DDDDD") === "SSSSS/DDDDD/DDDDD");
  pruefe("Glätten: Ein kleiner Fleck ohne Nachbarn (zwischen Häusern) bleibt", geglaettet("SSSS..HH", "SSSS....", "SSSS.D..") === "SSSS..HH/SSSS..../SSSS.D..");
  pruefe("Glätten: so lange, bis nichts Kleines mehr übrig ist", geglaettet("DDDHSSSS") === "SSSSSSSS", geglaettet("DDDHSSSS"));
  // 300 zufällige Karten mit Lücken: gegen die Regel selbst
  const zufall = zufallsfolge(3), fehler = [];
  let glatt = 0;
  // Alle Flecken einer Karte: ihre Zellen, ihre Stufe und wie viele Zellen
  // einer anderen Stufe daneben liegen
  const fleckenIn = (karte) => {
    const b = karte[0].length, t = karte.length, zeichen = karte.join(""), frei = new Set([...zeichen].flatMap((c, k) => (c === "." ? [] : [k]))), liste = [];
    for (const k of [...frei]) {
      if (!frei.delete(k)) continue;
      const zellen = [k];
      let neben = 0;
      for (const q of zellen) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = (q % b) + dx, y = Math.floor(q / b) + dy, r = y * b + x;
        if (x < 0 || y < 0 || x >= b || y >= t || zeichen[r] === ".") continue;
        if (zeichen[r] !== zeichen[q]) neben++;
        else if (frei.delete(r)) zellen.push(r);
      }
      liste.push({ zellen, neben, stufe: zeichen[k] });
    }
    return liste;
  };
  for (let i = 0; i < 300; i++) {
    const [b, t] = [6 + Math.floor(zufall() * 8), 6 + Math.floor(zufall() * 8)], farben = Array.from({ length: 9 }, () => "SSHHD"[Math.floor(zufall() * 5)]);
    const vorher = Array.from({ length: t }, (_, y) => Array.from({ length: b }, (_, x) => (zufall() < 0.12 ? "." : zufall() < 0.25 ? "SHD"[Math.floor(zufall() * 3)] : farben[3 * Math.floor((3 * y) / t) + Math.floor((3 * x) / b)])).join(""));
    const nachher = geglaettet(...vorher).split("/"), text = nachher.join("");
    const zuKlein = fleckenIn(nachher).some((f) => f.zellen.length < 4 && f.neben > 0);
    const grosseWeg = fleckenIn(vorher).some((f) => f.zellen.length >= 4 && f.zellen.some((k) => text[k] !== f.stufe));
    const ziele = [...vorher.join("")].some((c, k) => (c === ".") !== (text[k] === "."));
    if (zuKlein || grosseWeg || ziele || geglaettet(...nachher) !== nachher.join("/")) fehler.push(i);
    if (text !== vorher.join("")) glatt++;
  }
  pruefe("Glätten: 300 zufällige Karten – kein Fleck unter 4 Zellen bleibt, kein größerer ändert sich, ein zweites Mal ändert nichts mehr", !fehler.length && glatt > 250, fehler.length ? `Karten ${fehler.slice(0, 5)}` : `${glatt} davon geglättet`);
  // Die Stunden selbst bleiben, wie sie sind, und die Flächen gehen auf
  const { raster, ergebnis } = ausText(["SSSSSS", "SSHSSS", "SSSSSS", "HHHHDD", "HHHHDD"]), a = N.auswerten(ergebnis, raster, "gartenjahr");
  pruefe("Glätten: Die Stunden bleiben, die Flächen passen zu den geglätteten Stufen", a.stunden[8] === 4 && a.klassen[8] === 0 && gleich(a.flaechen, { sonnig: 4.5, halbschattig: 2, schattig: 1 }));
}
{
  // Schatten zu einer Uhrzeit: 255 volle Sonne, 128 durch einen kahlen Baum, 8 durch einen belaubten
  const { raster } = ausText(Array(3).fill("SSSSSSSS".repeat(2) + "....")), licht = Uint8Array.from(raster.ziele, (k) => [255, 128, 8, 0][Math.floor((k % 20) / 4)]);
  licht[raster.ziele.indexOf(21)] = 0;
  const stufen = (s) => alsZeilen(N.uhrzeitStufen(licht, raster, s), 20);
  pruefe("Schatten um … Uhr: Sonne oder Schatten je Zelle, geglättet wie die Stufen – auch ein kahler Baum wirft Schatten", gleich(stufen(STANDARD), Array(3).fill("SSSSHHHHHHHHHHHH....")));
  pruefe("Schatten um … Uhr: … oder nur ein belaubter, wenn das so eingestellt ist", gleich(stufen({ ...STANDARD, uhrzeitSonneAb: 0.25 }), Array(3).fill("SSSSSSSSHHHHHHHH....")));
}

// --- Eine angetippte Stelle ----------------------------------------------------------------------
{
  const g = garten("frei"), { raster: r } = g, { x0, y0, x1, y1 } = r.box, wo = (x, y) => [r.west + (x + 0.5) * 0.5, r.nord - (y + 0.5) * 0.5];
  const tippe = (ergebnis, x, y, zeitraum = "gartenjahr") => N.stelle(ergebnis, r, wo(x, y), zeitraum);
  const steigend = ausgedacht(r, (x) => 6 * (x - x0)), spitze = ausgedacht(r, (x, y) => (x === x0 + 20 && y === y0 + 10 ? 540 : 0));
  pruefe("Antippen: Es zählt das Mittel aus 3 × 3 Zellen", tippe(steigend, x0 + 30, y0 + 9).stunden === 3 && tippe(spitze, x0 + 21, y0 + 11).stunden === 1 && tippe(spitze, x0 + 22, y0 + 11).stunden === 0);
  pruefe("Antippen: am Rand nur aus den Zellen im Grundstück", etwa(tippe(steigend, x0, y0).stunden, 0.05, 1e-6) && etwa(tippe(steigend, x1, y1).stunden, (6 * 78.5) / 60, 1e-6));
  pruefe("Antippen: Die Stufe kommt aus den Stunden, nicht aus den geglätteten Flecken", tippe(ausgedacht(r, (x) => (x === x0 + 20 ? 1 : 540)), x0 + 20, y0 + 9).stufe === "sonnig" && tippe(ausgedacht(r, (x) => (x === x0 + 20 ? 0 : 480)), x0 + 20, y0 + 9).stunden < 6);
  // Überall in der Zelle dieselbe Antwort; außerhalb keine
  const [o, n] = wo(x0 + 30, y0 + 9);
  pruefe("Antippen: überall in einer Zelle dasselbe", [[-0.24, -0.24], [0.24, 0.24], [-0.24, 0.24]].every(([a, b]) => gleich(N.stelle(steigend, r, [o + a, n + b], "gartenjahr"), tippe(steigend, x0 + 30, y0 + 9))));
  const q = garten("quader"), haus = ausgedacht(q.raster, () => 300);
  pruefe("Antippen: Auf einem Haus, außerhalb des Grundstücks und außerhalb des Bilds gibt es keine Antwort", [punkt(q, 0, 0), punkt(q, 21, 0), punkt(q, 0, 500)].every((p) => N.stelle(haus, q.raster, p, "gartenjahr") === null) && N.stelle(haus, q.raster, punkt(q, 6, 6), "gartenjahr").stunden === 5);
  // Letzte Sonne: das Mittel der Zellen, die eine haben – wenn es mindestens die Hälfte ist
  const abends = ausgedacht(r, () => 300, { letzte: (x, y) => (x <= x0 + 20 ? 1100 + 10 * (y - y0) : 0) });
  pruefe("Antippen: „letzte Sonne“ ist das Mittel der Zellen, die abends Sonne haben – 0, wenn die meisten keine haben", tippe(abends, x0 + 20, y0 + 9).letzteSonne === 1190 && tippe(abends, x0 + 21, y0 + 9).letzteSonne === 0);
  const krone = ausgedacht(r, () => 300, { krone: (x) => x >= x0 + 20 });
  pruefe("Antippen: Unter einer Krone ist man, wenn die getroffene Zelle darunter liegt", tippe(krone, x0 + 20, y0 + 9).unterKrone === true && tippe(krone, x0 + 19, y0 + 9).unterKrone === false);
  // Neben einer Hecke und einem flachen Beet
  K.FAELLE["hoch-und-flach"] = () => ({ groesse: [20, 20], objekte: [K.hecke([-5, -3], [-5, 5], 2), K.beet([3, 5], [-5, 5], 0.4)] });
  const h = garten("hoch-und-flach", { stufen: "keine" }), oben = ausgedacht(h.raster, (x, y) => (h.raster.h[y * h.raster.spalten + x] > 0.2 ? 600 : 60)), da = (x) => N.stelle(oben, h.raster, punkt(h, x, 0.25), "gartenjahr").stunden;
  pruefe("Antippen: Am Fuß einer Hecke zählt die Sonne auf ihr nicht mit, oben auf ihr nicht die am Boden", da(-2.75) === 1 && da(-3.25) === 10, `${da(-2.75)} h am Fuß, ${da(-3.25)} h oben`);
  pruefe("Antippen: Ein flaches Beet (0,4 m) zählt mit", da(2.75) === 4, `${da(2.75)} h daneben`);
}

// --- Ein ganzes Beet, ein Rasen, ein Baum --------------------------------------------------------
{
  const g = garten("frei"), { raster: r } = g, { x0, y0 } = r.box;
  // Ein Beet von 10 × 4 Zellen; von West nach Ost 1, 2, … 10 Stunden Sonne
  const beet = flaeche(g, "beet", [-20, -15], [13, 15]), stunden = ausgedacht(r, (x) => 60 * (x - x0 + 1), { krone: (x) => x < x0 + 2, letzte: (x) => (x < x0 + 5 ? 1150 : 0) });
  const b = N.objektSonne(stunden, r, beet, "gartenjahr");
  pruefe("Beet: Mittel und Spanne – „an fast allen Stellen“ heißt zwischen dem 10- und dem 90-%-Wert", b.mittel === 5.5 && b.unten === 2 && b.oben === 9, `${b.mittel} h, ${b.unten} bis ${b.oben} h`);
  pruefe("Beet: Anteile der Stufen, unter 4 Stunden und unter Kronen", gleich(b.anteile, { sonnig: 0.5, halbschattig: 0.3, schattig: 0.2 }) && b.anteilUnterH === 0.3 && b.anteilUnterKrone === 0.2);
  pruefe("Beet: keine Stufe für das Ganze, wenn keine mindestens 70 % hat", b.stufe === null && b.andere === null);
  const siebzig = (bis) => N.objektSonne(ausgedacht(r, (x) => (x < x0 + bis ? 480 : 60)), r, beet, "gartenjahr").stufe;
  pruefe("Beet: … ab 70 % hat es eine", siebzig(7) === "sonnig" && siebzig(6) === null && siebzig(3) === "schattig");
  pruefe("Beet: Tageszeit, letzte Sonne (mindestens die Hälfte der Stellen) und Jahresband im Mittel der Fläche", etwa(b.tageszeit.mittags, 2.75, 1e-6) && etwa(b.tageszeit.morgens + b.tageszeit.nachmittags, 2.75, 1e-6) && b.letzteSonne === 1150 && b.band.length === 8 && b.band.every((m) => m.stunden === 5.5 && m.stufe === "halbschattig") && N.objektSonne(ausgedacht(r, () => 60, { letzte: (x) => (x < x0 + 4 ? 1150 : 0) }), r, beet, "gartenjahr").letzteSonne === 0);
  // Im Gartenjahr zu 80 % halbschattig, im Hochsommer zu 80 % (oder 60 %) sonnig
  const imSommer = (minuten, bis = 8) => ausgedacht(r, (x, y, monat) => (x < x0 + bis ? ([6, 7].includes(monat) ? minuten : 240) : 60));
  const sommer = imSommer(480), s1 = N.objektSonne(sommer, r, beet, "gartenjahr"), s2 = N.objektSonne(sommer, r, beet, "sommer");
  pruefe("Beet: die andere Lesart – mit derselben 70-%-Regel", s1.stufe === "halbschattig" && gleich(s1.andere, { zeitraum: "sommer", stufe: "sonnig" }) && gleich(s2.andere, { zeitraum: "gartenjahr", stufe: "halbschattig" }) && N.objektSonne(imSommer(900, 6), r, beet, "gartenjahr").andere === null);
  // … 80 % mit 7 Stunden, der Rest mit einer: Im Mittel sind das 5,8 – das Band
  // sagt im Juni und Juli „halbschattig“
  const s3 = N.objektSonne(imSommer(420), r, beet, "gartenjahr");
  pruefe("Beet: … und nur, wenn auch das Mittel in dieser Stufe liegt – sonst sagte das Band der Monate etwas anderes", s3.andere === null && s3.band.find((m) => m.monat === 6).stufe === "halbschattig" && s1.band.find((m) => m.monat === 6).stufe === "sonnig");

  // Welche Zellen gehören dazu?
  const eins = ausgedacht(r, (x, y) => (y === y0 ? 600 : 60)), stundenVon = (o, ergebnis = eins) => { const a = N.objektSonne(ergebnis, r, o, "gartenjahr"); return a && a.mittel; };
  pruefe("Fläche: Nur, was im Grundstück liegt, zählt", stundenVon(flaeche(g, "beet", [-25, -10], [14, 20])) === 5.5 && stundenVon(flaeche(g, "beet", [-25, -21], [0, 5])) === null);
  const mitLoch = { id: "rest", typ: "rasen", art: "flaeche", rest: true, multi: [[inPlan(g, [[-20, 13], [-10, 13], [-10, 15], [-20, 15], [-20, 13]]), inPlan(g, [[-19, 14.5], [-11, 14.5], [-11, 15.1], [-19, 15.1], [-19, 14.5]])], [inPlan(g, [[0, 14], [1, 14], [1, 15], [0, 15], [0, 14]])]] };
  pruefe("Fläche: der Rest-Rasen aus mehreren Stücken mit Löchern", stundenVon(mitLoch) === (6 * 10 + 62 * 1) / 68, `${de(stundenVon(mitLoch), 3)} h aus 68 Zellen`);
  const kreis = (x, y, radius) => ({ id: "b", typ: "baum", art: "kreis", center: inPlan(g, [[x, y]])[0], radius });
  const imKreis = [...r.ziele].filter((k) => { const [mo, mn] = g.e.ort.mitteUtm, x = r.west + ((k % r.spalten) + 0.5) / 2 - mo, y = r.nord - (Math.floor(k / r.spalten) + 0.5) / 2 - mn; return Math.hypot(x - 3.1, y - 12.2) <= 3; }), oben = imKreis.filter((k) => Math.floor(k / r.spalten) === y0).length;
  pruefe("Baum: die Stellen unter seinem Kreis", oben > 0 && etwa(stundenVon(kreis(3.1, 12.2, 3)), (oben * 10 + (imKreis.length - oben)) / imKreis.length, 1e-5), `${imKreis.length} Zellen`);
  // Schmaler als eine Zelle: Zwischen zwei Zellmitten passt ein Beet von 0,3 m
  const schmal = flaeche(g, "beet", [-10, -5], [14.35, 14.65]), zufall = zufallsfolge(5);
  pruefe("Beet: Auch ein ganz schmales bekommt eine Antwort – aus den Zellen, durch die es läuft", stundenVon(schmal) === 5.5);
  pruefe("Beet: … ebenso ein winziger Kreis oder ein winziges Dreieck, egal wo", Array.from({ length: 300 }, () => [40 * zufall() - 20, 30 * zufall() - 15]).every(([x, y]) => stundenVon(kreis(x, y, 0.1)) !== null && stundenVon({ typ: "beet", art: "flaeche", coords: inPlan(g, [[x, y], [x + 0.1, y], [x, y + 0.1], [x, y]]) }) !== null));
  const q = garten("quader"), haus = ausgedacht(q.raster, () => 300);
  pruefe("Kein Ergebnis für Zaun und Hecke, ein Haus und was ganz außerhalb liegt", [linie(q, "hecke", [[-10, -10], [10, -10]]), linie(q, "zaun", [[-10, -10], [10, -10]]), flaeche(q, "haus", [-5, 5], [-5, 5]), kreis(30, 0, 2)].every((o) => N.objektSonne(haus, q.raster, o, "gartenjahr") === null));
  // Über Kreuz gezeichnet: Jede Schleife zählt (wie in der Flächenbilanz) – bei
  // einem Stern in einem Zug auch die Mitte, um die er zweimal herumläuft
  const schleife = { typ: "beet", art: "flaeche", coords: inPlan(g, [[-10, 11], [-6, 15], [-6, 11], [-10, 15], [-10, 11]]) }, stern = { typ: "beet", art: "flaeche", coords: inPlan(g, [0, 1, 2, 3, 4, 0].map((i) => [8 * Math.sin(144 * i * RAD), 8 * Math.cos(144 * i * RAD)])) };
  const mitte = ausgedacht(r, (x, y) => (Math.hypot(x - x0 - 39.5, y - y0 - 29.5) < 5 ? 600 : 0)), zahl = (Math.PI * 25 * 10) / stundenVon(stern, mitte);
  pruefe("Fläche: Über Kreuz gezeichnet zählt jede Schleife", stundenVon(schleife, ausgedacht(r, (x) => (x < x0 + 24 ? 60 : 180))) === 2 && etwa(zahl / 4, objektFlaeche(stern), 3), `Stern ${de(objektFlaeche(stern))} m², hier rund ${de(zahl / 4)} m²`);
}

// --- Neue Bäume und Hecken: im Plan, aber (noch) nicht im Höhenmodell -----------------------------------------
{
  // Im Höhenmodell stehen ein Baum (Krone 8 m breit) und eine 1,8 m hohe Hecke.
  K.FAELLE["pflanzen"] = () => ({ groesse: [40, 30], objekte: [K.baum([-10, 0], 12, 4, 3), K.hecke([-5, 15], [-8, -7.2], 1.8)] });
  const g = garten("pflanzen"), kreis = (x, y, radius) => ({ id: "b", typ: "baum", art: "kreis", center: K.nachLngLat(punkt(g, x, y)), radius }), hecke = (y, typ = "hecke") => linie(g, typ, [[-5, y], [15, y]]);
  const hinweis = (...objekte) => N.neuePflanzen(g.raster, objekte);
  pruefe("Neue Pflanzen: kein Hinweis zu Bäumen und Hecken, die das Höhenmodell kennt – auch 2 m bzw. 1 m daneben eingezeichnet", [kreis(-10, 0, 4), kreis(-8.6, 1.4, 4), kreis(-10, 0, 6), kreis(-9, 0, 1.5), hecke(-7.6), hecke(-6.6), hecke(-8.6)].every((o) => gleich(hinweis(o), [])));
  pruefe("Neue Pflanzen: ein Hinweis, sobald ein Baum oder eine Hecke dort fehlt – einer, nicht je Pflanze", [[kreis(10, 5, 2)], [kreis(-5, 0, 2)], [hecke(5)], [kreis(-10, 0, 4), kreis(10, 5, 2), kreis(0, 8, 1), hecke(5)]].every((objekte) => gleich(hinweis(...objekte), ["neue-pflanzen"])));
  pruefe("Neue Pflanzen: Zaun, Beet und Rasen sind keine", gleich(hinweis(hecke(5, "zaun"), flaeche(g, "beet", [5, 10], [3, 6]), flaeche(g, "rasen", [-20, 20], [-15, 15])), []) && gleich(hinweis(), []));
  const ergebnis = ausgedacht(g.raster, () => 300), neu = (o) => N.objektSonne(ergebnis, g.raster, o, "gartenjahr").neu;
  pruefe("… beim Antippen: Ein neuer Baum trägt „neu“ – einer, den das Höhenmodell kennt, und ein Beet nicht", neu(kreis(10, 5, 2)) === true && neu(kreis(-10, 0, 4)) === false && neu(flaeche(g, "beet", [5, 10], [3, 6])) === false);
}

// --- Von Hand nachgerechnet: offene Wiese, Wand, Block --------------------------------------------------
// Vom Garten bis zur Antwort, mit den 16 Stichtagen der App
function gerechnet(name, abwandlung) {
  const g = garten(name, abwandlung), tage = N.tageFuer(g.ort, { ziele: g.raster.ziele.length, jahr: 2027 });
  const ergebnis = S.rechneTage(g.raster, tage);
  return { ...g, tage, ergebnis, tippe: (x, y, zeitraum = "gartenjahr") => N.stelle(ergebnis, g.raster, punkt(g, x, y), zeitraum) };
}
// Das Mittel über einen Zeitraum aus dem, was wert(tag, stand) je Sonnenstand
// an Stunden beiträgt
const vonHand = (tage, monate, wert) => monate.reduce((summe, m) => summe + tage.filter((t) => t.monat === m).reduce((a, t) => a + t.gewicht * t.staende.reduce((b, st) => b + st.dauerH * wert(t, st), 0), 0), 0) / monate.length;
{
  const g = gerechnet("frei"), hier = g.tippe(0.25, 0.25), hell = (abschnitt) => vonHand(g.tage, GARTENJAHR, (t, st) => (abschnitt === undefined || st.abschnitt === abschnitt ? 1 : 0));
  pruefe("Offene Wiese: Sonne von früh bis spät – so lange, wie sie über 5° steht", etwa(hier.stunden, hell(), 0.01) && hier.stufe === "sonnig" && hier.unterKrone === false, `${de(hier.stunden, 2)} h am Tag`);
  // Wie lange steht die Sonne über 5°? Die Tageslänge aus dem Lehrbuch: Neigung
  // der Sonne und Zeitgleichung nach Spencer (1971), dazu der halbe Tagbogen.
  // Mittags steht sie an 7,5° Ost um 13:30 Uhr MESZ im Süden – bis auf die
  // Zeitgleichung.
  const lehrbuch = ({ tagDesJahres }) => {
    const b = (2 * Math.PI * (tagDesJahres - 1)) / 365, [c, s] = [Math.cos, Math.sin];
    const neigung = 0.006918 - 0.399912 * c(b) + 0.070257 * s(b) - 0.006758 * c(2 * b) + 0.000907 * s(2 * b) - 0.002697 * c(3 * b) + 0.00148 * s(3 * b);
    const zeitgleichung = 229.18 * (0.000075 + 0.001868 * c(b) - 0.032077 * s(b) - 0.014615 * c(2 * b) - 0.04089 * s(2 * b)); // Minuten
    const phi = g.ort.breite * RAD, halb = Math.acos((s(5 * RAD) - s(phi) * s(neigung)) / (c(phi) * c(neigung))) / RAD / 15;
    return { stunden: 2 * halb, ende: 60 * (13.5 + halb) - zeitgleichung };
  };
  const amTag = (monat, tag) => lehrbuch({ tagDesJahres: (Date.UTC(2027, monat - 1, tag) - Date.UTC(2027, 0, 0)) / 86400000 }), mittel = (liste) => liste.reduce((x, y) => x + y) / liste.length;
  // (Gerechnet wird alle 15 Minuten: Ein einzelner Monat kann darum ein paar
  // Minuten danebenliegen, alle zusammen kaum.)
  const daneben = hier.band.map(({ monat, stunden }) => 60 * (stunden - mittel([8, 23].map((tag) => amTag(monat, tag).stunden))));
  pruefe("Offene Wiese: so viele Stunden wie nach der Lehrbuch-Formel für die Tageslänge (jeder Monat ± 10 min, im Mittel ± 4 min)", daneben.every((d) => Math.abs(d) <= 10) && Math.abs(mittel(daneben)) <= 4, hier.band.map((m, i) => `${m.monat}. ${de(m.stunden)} h (${de(daneben[i])} min)`).join(" · "));
  pruefe("Offene Wiese: mittags (11 bis 15 Uhr) genau 4 Stunden", hier.tageszeit.mittags === 4 && etwa(hier.tageszeit.morgens, hell(0), 0.01) && etwa(hier.tageszeit.nachmittags, hell(2), 0.01), `${de(hier.tageszeit.morgens, 2)} + ${de(hier.tageszeit.mittags, 2)} + ${de(hier.tageszeit.nachmittags, 2)} h`);
  const ende = mittel([[6, 8], [6, 23], [7, 8], [7, 23]].map((wann) => amTag(...wann).ende)), uhr = (minute) => `${Math.floor(minute / 60)}:${String(Math.round(minute % 60)).padStart(2, "0")} Uhr`;
  pruefe("Offene Wiese: letzte Sonne im Hochsommer, wenn sie unter 5° sinkt (± 8 min)", etwa(hier.letzteSonne, ende, 8), `${uhr(hier.letzteSonne)}, Lehrbuch ${uhr(ende)}`);
  // Ein Rasen über das ganze Grundstück: dasselbe wie die Karte
  const rasen = N.objektSonne(g.ergebnis, g.raster, flaeche(g, "rasen", [-20, 20], [-15, 15]), "gartenjahr");
  pruefe("Offene Wiese: Der ganze Rasen hat überall dieselbe Sonne", etwa(rasen.mittel, hier.stunden, 1e-5) && rasen.unten === rasen.oben && gleich(rasen.anteile, { sonnig: 1, halbschattig: 0, schattig: 0 }) && gleich(N.auswerten(g.ergebnis, g.raster, "gartenjahr").flaechen, { sonnig: 1200, halbschattig: 0, schattig: 0 }));
}
{
  // Eine hohe Wand von Süden nach Norden: Östlich davon ist nachmittags, westlich davon morgens Schatten
  K.FAELLE["wand"] = () => ({ groesse: [40, 30], objekte: [K.mauer([-0.5, 0.5], [-200, 200], 40)] });
  const g = gerechnet("wand"), wiese = gerechnet("frei").tippe(10, 0), [west, ost] = [g.tippe(-1.75, 0), g.tippe(1.75, 0)];
  pruefe("Wand im Westen: Die Morgensonne bleibt, nachmittags kommt keine – und keine letzte Sonne", etwa(ost.tageszeit.morgens, wiese.tageszeit.morgens, 0.02) && ost.tageszeit.nachmittags < 0.05 && ost.letzteSonne === 0, `${de(ost.tageszeit.morgens)} + ${de(ost.tageszeit.mittags)} + ${de(ost.tageszeit.nachmittags)} h`);
  pruefe("Wand im Osten: morgens keine Sonne, nachmittags alle – bis zum Schluss", west.tageszeit.morgens < 0.05 && etwa(west.tageszeit.nachmittags, wiese.tageszeit.nachmittags, 0.02) && west.letzteSonne === wiese.letzteSonne, `${de(west.tageszeit.morgens)} + ${de(west.tageszeit.mittags)} + ${de(west.tageszeit.nachmittags)} h`);
  pruefe("Wand: Mittags wechselt die Sonne um 13:30 Uhr die Seite – beide Seiten zusammen haben 4 Stunden", etwa(west.tageszeit.mittags + ost.tageszeit.mittags, 4, 0.35) && etwa(ost.tageszeit.mittags, 2.5, 0.3), `Ostseite ${de(ost.tageszeit.mittags, 2)} h, Westseite ${de(west.tageszeit.mittags, 2)} h`);
}
{
  // Rund um einen Block: Trifft der Strahl von einem Punkt zur Sonne den
  // Kasten? Reine Geometrie, ohne Raster. Verglichen wird das Mittel derselben
  // 3 × 3 Zellmitten.
  const geometrie = ([x0, x1], [y0, y1], hoehe) => ([x, y], st) => {
    const [dx, dy, dz] = [Math.sin(st.azimutGitter * RAD), Math.cos(st.azimutGitter * RAD), Math.tan(st.hoehe * RAD)];
    let von = 0, bis = Infinity;
    for (const [p, d, a, b] of [[x, dx, x0, x1], [y, dy, y0, y1]]) { const [nah, fern] = [(a - p) / d, (b - p) / d].sort((u, v) => u - v); von = Math.max(von, nah); bis = Math.min(bis, fern); }
    return von < bis && 0.1 + von * dz < hoehe ? 0 : 1;
  };
  const licht = geometrie([-5, 5], [-5, 5], 6);
  const g = gerechnet("quader"), zeilen = [];
  for (const [wo, x, y] of [["2 m nördlich", 0.25, 7.25], ["6 m nördlich", 0.25, 11.25], ["östlich", 6.75, 0.25], ["westlich", -6.75, 0.25], ["südlich", 0.25, -6.75], ["an der Nordost-Ecke", 6.75, 6.75], ["an der Nordwest-Ecke", -6.75, 6.75], ["weit weg", -15.25, 10.25]]) {
    const neun = [-0.5, 0, 0.5].flatMap((a) => [-0.5, 0, 0.5].map((b) => [x + a, y + b])), hier = g.tippe(x, y);
    const soll = (abschnitt, monate = GARTENJAHR) => neun.reduce((a, p) => a + vonHand(g.tage, monate, (t, st) => (abschnitt === undefined || st.abschnitt === abschnitt ? licht(p, st) : 0)), 0) / 9;
    zeilen.push({ wo, ist: hier.stunden, daneben: 60 * Math.max(Math.abs(hier.stunden - soll()), ...["morgens", "mittags", "nachmittags"].map((n, i) => Math.abs(hier.tageszeit[n] - soll(i)))), band: 60 * Math.max(...hier.band.map((b) => Math.abs(b.stunden - soll(undefined, [b.monat])))), stufeGleich: hier.stufe === (soll() >= 6 ? "sonnig" : soll() >= 3 ? "halbschattig" : "schattig") });
  }
  pruefe("Rund um einen Block: Stunden, Tageszeit und Jahresband an acht Stellen wie aus reiner Geometrie (Gartenjahr ± 8 min, einzelne Monate ± 20 min)", zeilen.every((z) => z.daneben <= 8 && z.band <= 20 && z.stufeGleich), zeilen.map((z) => `${z.wo} ${de(z.ist)} h (${de(z.daneben)}/${de(z.band)} min)`).join(" · "));
  // Ein Beet, 14 m × 8 m, im Winkel zweier hoher Häuser: alles dabei von
  // schattig bis sonnig
  const haeuser = [[[-16, 14], [-14, -4], 14], [[-16, -6], [-4, 16], 14]];
  K.FAELLE["winkel"] = () => ({ groesse: [40, 40], objekte: haeuser.map((h) => K.quader(...h)) });
  const h = gerechnet("winkel"), strahlen = haeuser.map((masse) => geometrie(...masse)), beet = N.objektSonne(h.ergebnis, h.raster, flaeche(h, "beet", [-5, 9], [-3, 5]), "gartenjahr");
  const werte = Array.from({ length: 28 * 16 }, (_, i) => [-4.75 + (i % 28) / 2, -2.75 + Math.floor(i / 28) / 2]).map((p) => vonHand(h.tage, GARTENJAHR, (t, st) => Math.min(...strahlen.map((frei) => frei(p, st))))).sort((a, b) => a - b);
  const soll = { mittel: werte.reduce((a, b) => a + b) / werte.length, unten: werte[45], oben: werte[402], ...Object.fromEntries([["schattig", 0, 3], ["halbschattig", 3, 6], ["sonnig", 6, 24]].map(([stufe, ab, bis]) => [stufe, werte.filter((v) => v >= ab && v < bis).length / werte.length])) };
  const alsSatz = (b, teile) => `${de(b.mittel)} h, ${de(b.unten)} bis ${de(b.oben)} h, ${["sonnig", "halbschattig", "schattig"].map((s) => `${Math.round(100 * teile[s])} % ${s}`).join(", ")}`;
  pruefe("Ein Beet im Winkel zweier hoher Häuser: Mittel, Spanne und Anteile wie aus reiner Geometrie (± 0,2 h, ± 5 %)", ["mittel", "unten", "oben"].every((was) => etwa(beet[was], soll[was], 0.2)) && ["sonnig", "halbschattig", "schattig"].every((s) => etwa(beet.anteile[s], soll[s], 0.05) && soll[s] > 0.05), `${alsSatz(beet, beet.anteile)} – Geometrie ${alsSatz(soll, soll)}`);
}

// --- Was schon gerechnet ist: die Schlüssel ----------------------------------------------------------------
{
  const e = K.eingabe("hohe-hecke-im-plan"), h = { e }, plan = [...e.planObjekte, flaeche(h, "beet", [0, 3], [0, 3]), flaeche(h, "gartenhaus", [5, 8], [5, 8])];
  const lage = { planObjekte: plan, stand: e.stand, jahr: 2027 }, schluessel = (mehr = {}, [gitter, parcels, gebaeude] = [e.gitter, e.parcels, e.gebaeude]) => N.ergebnisSchluessel(gitter, parcels, gebaeude, { ...lage, ...mehr });
  const mitPlan = (...objekte) => schluessel({ planObjekte: objekte }), [hecke, beet, haus] = plan, jetzt = schluessel();
  pruefe("Schlüssel: gleich, solange sich für die Sonne nichts ändert – ein Beet, eine Terrasse, ein Baum, ein Name am Beet", jetzt === schluessel() && jetzt === mitPlan(hecke, haus) && jetzt === mitPlan(hecke, { ...beet, name: "Kräuter" }, haus, flaeche(h, "terrasse", [-3, 0], [0, 3]), { id: "b", typ: "baum", art: "kreis", center: beet.coords[0], radius: 3 }));
  const anders = {
    "neues Gartenhaus": mitPlan(hecke, haus, flaeche(h, "gartenhaus", [0, 2], [-8, -6])), "Gartenhaus weg": mitPlan(hecke), "Gartenhaus verschoben": mitPlan(hecke, { ...flaeche(h, "gartenhaus", [5, 8], [6, 9]) }), "ein Gewächshaus daraus": mitPlan(hecke, { ...haus, typ: "gewaechshaus" }), "ein Name am Gartenhaus": mitPlan(hecke, { ...haus, name: "Laube" }),
    "breitere Hecke": mitPlan({ ...hecke, breite: 2 }, haus), "höhere Hecke": mitPlan({ ...hecke, hoehe: 5 }, haus), "ein Zaun": mitPlan(hecke, haus, linie(h, "zaun", [[0, 0], [5, 0]])),
    "Kataster nicht erreichbar": schluessel({}, [e.gitter, e.parcels, null]), "ein Gebäude mehr im Kataster": schluessel({}, [e.gitter, e.parcels, [...e.gebaeude, {}]]), "zweite Antwort des Katasters": schluessel({ gebaeudeNah: [] }),
    "neuer Stand der Höhen": schluessel({ stand: { ...e.stand, bdom: { jahr: 2026, monat: 6, tag: 1 } } }), "nächstes Jahr": schluessel({ jahr: 2028 }), "anderes Grundstück": schluessel({}, [e.gitter, [{ ring25832: e.parcels[0].ring25832.map(([a, b]) => [a + 1, b]) }], e.gebaeude]), "grobe Höhen": schluessel({}, [{ ...e.gitter, genau: "grob" }, e.parcels, e.gebaeude]),
  };
  const gleiche = Object.keys(anders).filter((was) => anders[was] === jetzt);
  pruefe(`Schlüssel: anders, sobald sich für die Sonne etwas ändert (${Object.keys(anders).length} Beispiele)`, !gleiche.length && new Set(Object.values(anders)).size === Object.keys(anders).length, gleiche.join(", "));
  const daten = N.datenSchluessel(e.parcels, 60);
  pruefe("Schlüssel für das Heruntergeladene: gleicher Ausschnitt, gleicher Schlüssel – der Plan spielt keine Rolle", daten === N.datenSchluessel([...e.parcels, { ring25832: e.parcels[0].ring25832.slice(0, 3) }], 60) && daten !== N.datenSchluessel(e.parcels, 59) && daten !== N.datenSchluessel([{ ring25832: e.parcels[0].ring25832.map(([a, b]) => [a + 5, b]) }], 60));
}

// =========================================================================
// 5. Echte Höhen: ein Wohnblock in Coesfeld – und die Rechenzeit
// =========================================================================
const info = JSON.parse(readFileSync(new URL("./daten/hoehen/A_coesfeld_block.json", import.meta.url), "utf8"));
const kataster = JSON.parse(readFileSync(new URL("./daten/erkennung/coesfeld_kataster.json", import.meta.url), "utf8"));
const coesfeld = { gitter: H.gitterAusBild(await H.pngZuRgba(readFileSync(new URL("./daten/hoehen/A_coesfeld_block.png", import.meta.url))), H.mitGroesse(info.rahmen)), gebaeude: kataster.gebaeude.map((g) => ({ ring25832: g.ring25832, typ: g.funktion === "Carport" ? "carport" : "haus", unterirdisch: false })) };
{
  const { gitter, gebaeude } = coesfeld, parcels = [kataster.flurstuecke[0]];
  const { raster: r, hinweise } = N.bereiteRaster(gitter, parcels, gebaeude, {}), ort = N.ortVon(parcels);
  pruefe("Coesfeld: ein echter Garten – der einzige Hinweis ist der kurze Rand des Probebilds (7 m)", gleich(hinweise, [{ art: "rand-gekuerzt", rand: 7 }]) && r.ziele.length > 2600 && r.ziele.length < 2762, `${r.ziele.length} Ziele`);
  // Nirgends eine Stufe auf einem Haus oder auf seiner Dachkante
  const umrisse = gebaeude.map((g) => new Set(K.zellenIm(g.ring25832, gitter))), dachUm = (k) => { let hoechste = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const q = k + dy * r.spalten + dx; if (umrisse.some((u) => u.has(q))) hoechste = Math.max(hoechste, r.h[q]); } return hoechste; };
  const aufDach = [...r.ziele].filter((k) => { const dach = dachUm(k); return umrisse.some((u) => u.has(k)) || (dach > 0 && (r.h[k] >= 3 || r.h[k] >= 0.6 * dach)); });
  pruefe("Coesfeld: keine Stufe auf einem Dach oder seiner Kante", aufDach.length === 0);
  // Die ganze Rechnung über sonnenlauf.js – hier ohne Worker, wie im Rückfall
  const tage = N.tageFuer(ort, { ziele: r.ziele.length, jahr: 2027 }), warnen = console.warn;
  console.warn = () => {};
  const ergebnis = await starteRechnung(r, tage, { neuerWorker: () => { throw new Error("kein Worker in Node"); } });
  console.warn = warnen;
  const a = N.auswerten(ergebnis, r, "gartenjahr"), summe = a.flaechen.sonnig + a.flaechen.halbschattig + a.flaechen.schattig;
  pruefe("Coesfeld: vom Höhenbild bis zu den Flächen – sonnig, halbschattig und schattig ergeben zusammen alle Ziele", etwa(summe, r.ziele.length / 4, 1e-9) && Object.values(a.flaechen).every((m2) => m2 > 50), Object.entries(a.flaechen).map(([name, m2]) => `${name} ${Math.round(m2)} m²`).join(", "));
  const rasen = N.objektSonne(ergebnis, r, { typ: "rasen", art: "flaeche", coords: parcels[0].ring25832.map(K.nachLngLat) }, "gartenjahr"), geglaettet = [...r.ziele].filter((k, i) => a.klassen[k] !== (a.stunden[i] >= 6 ? 0 : a.stunden[i] >= 3 ? 1 : 2)).length;
  pruefe("Coesfeld: Ein Rasen über alles nennt dieselben Zahlen wie die Karte", etwa(rasen.mittel, a.stunden.reduce((x, y) => x + y) / a.stunden.length, 1e-4) && etwa(rasen.anteile.sonnig, a.flaechen.sonnig / summe, 0.02) && rasen.stufe === null && geglaettet / r.ziele.length < 0.03, `Ø ${de(rasen.mittel)} h, ${de(rasen.unten)} bis ${de(rasen.oben)} h; ${geglaettet} Zellen geglättet`);
}
{
  // Bäume findet auch die Erkennung aus Fahrplan-Schritt 2 (erkennung.js) – auf
  // ganz anderem Weg. Der ganze Block als ein Garten: Was sie für einen Baum
  // hält, muss auch hier eine Krone sein. (Ausnahme: lange, schmale Reihen.)
  const { erkenne } = await import(new URL("../src/erkennung.js", import.meta.url).href);
  const { gitter, gebaeude } = coesfeld, { west, sued, ost, nord } = gitter, ring = [[west + 10, sued + 10], [ost - 10, sued + 10], [ost - 10, nord - 10], [west + 10, nord - 10], [west + 10, sued + 10]];
  const { baeume } = erkenne({ gitter, grundstueck: [ring], gebaeude: gebaeude.map((g) => g.ring25832) }), { raster: r } = N.bereiteRaster(gitter, [{ ring25832: ring }], gebaeude, {});
  const ohneKrone = baeume.filter(({ spitze }) => { const z = H.zelleBei(r, ...spitze); return !r.krone[z.y * r.spalten + z.x]; });
  pruefe("Coesfeld: Bäume, die erkennung.js findet, sind auch hier Bäume (mindestens 9 von 10)", baeume.length > 50 && ohneKrone.length <= 0.1 * baeume.length && ohneKrone.every((b) => b.merkmale.length > 0), `${baeume.length - ohneKrone.length} von ${baeume.length}; die übrigen: ${ohneKrone.map((b) => `${de(b.hoehe)} m hoch, ${b.merkmale.join("/")}`).join(" · ")}`);
  // Dieselben Bäume eingezeichnet, 1 m daneben: Keiner gilt als neu. Und auf
  // freiem Boden (2 m ringsum nichts ab 1 m) gilt jeder als neu.
  const kreis = ([x, y], radius) => [{ typ: "baum", art: "kreis", center: K.nachLngLat([x, y]), radius }], neu = (o) => N.neuePflanzen(r, o).length === 1;
  const falsch = baeume.filter(({ mitte, radius }) => neu(kreis(mitte, radius)) || neu(kreis([mitte[0] + 0.7, mitte[1] - 0.7], radius))), zufall = zufallsfolge(9), frei = [];
  while (frei.length < 100) { const [x, y] = [west + 12 + zufall() * (ost - west - 24), sued + 12 + zufall() * (nord - sued - 24)], z = H.zelleBei(r, x, y); let leer = true; for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) if (!(r.h[(z.y + dy) * r.spalten + z.x + dx] < 1)) leer = false; if (leer) frei.push([x, y]); }
  pruefe("Coesfeld: Kein vorhandener Baum gilt als neu gepflanzt, auch 1 m daneben eingezeichnet nicht – auf freiem Boden jeder", !falsch.length && frei.every((p) => neu(kreis(p, 2))), `${falsch.length} von ${baeume.length} falsch`);
}

// --- Rechenzeit (Bauplan 4.4) -----------------------------------------------------------------------
// Gezählt wird wie in schatten.test.mjs die Zeit, die der Prozessor daran
// arbeitet; bleibt ein Lauf unter der Grenze, reicht er.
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
  const ms = (s) => `${de(1000 * s, s < 0.01 ? 1 : 0)} ms`;
  const lauf = (name, grenzen, minuten = (x, y) => (7 * x + 13 * y) % 700) => {
    const e = K.eingabe(name), g = garten(e), { raster: r } = g, ergebnis = ausgedacht(r, minuten), rasen = { typ: "rasen", art: "flaeche", coords: e.parcels[0].ring25832.map(K.nachLngLat) };
    const zeiten = [() => garten(e), () => N.auswerten(ergebnis, r, "gartenjahr"), () => N.stelle(ergebnis, r, punkt(g, 0.1, 0.1), "gartenjahr"), () => N.objektSonne(ergebnis, r, rasen, "gartenjahr")].map((tu, i) => sekunden(grenzen[i], tu));
    pruefe(`Rechenzeit ${name}: Raster höchstens ${ms(grenzen[0])}, Stufen ${ms(grenzen[1])}, ein Tipp ${ms(grenzen[2])}, ein Rasen über alles ${ms(grenzen[3])}`, zeiten.every((z, i) => z <= grenzen[i]), `${r.ziele.length.toLocaleString("de-DE")} Ziele: ${zeiten.map(ms).join(" · ")}`);
  };
  lauf("siedlung-sued", [0.15, 0.1, 0.02, 0.1]);
  lauf("sehr-gross", [0.6, 0.6, 0.05, 1]);
  lauf("riesig", [1.5, 3, 0.1, 5]);
}

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
