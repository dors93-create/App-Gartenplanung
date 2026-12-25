// =========================================================================
// Selbsttest des nachgebauten Höhen-Dienstes (tests/hoehen-nachbau.cjs) –
// ohne Browser, ohne Netz
// -------------------------------------------------------------------------
// Der Nachbau beantwortet im Browser-Test die Anfragen an den Höhen-Dienst
// des Landes. Hier wird – ohne Browser – geprüft, dass er richtig antwortet
// und dass seine Szene genau die Vorschläge ergibt, die in ERWARTET stehen:
//   1. Was der Nachbau anbietet; die Szene liegt am Grundstück des Tests
//      „zeichnen“ und hat die Maße aus dem Bauplan (6.2).
//   2. Die Szene selbst: die Höhen an markanten Stellen; jede Anfrage sieht
//      dieselbe Szene, egal wie groß der Ausschnitt ist.
//   3. Das Bild mit Farbstil (GetMap mit SLD_BODY): 8-Bit-Palette, Farbe =
//      farbeFuerStufe(i); mit src/hoehen.js gelesen ergibt es die Höhen der
//      Szene auf die Stufe genau – Zelle für Zelle, je 2 × 2 Bildpunkte.
//   4. Das Standardbild (ohne Farbstil): die groben Klassen, unter 1 m
//      durchsichtig.
//   5. Der Stand der Daten (GetFeatureInfo): wie der echte Beleg.
//   6. Die Betriebsarten fein, nur-standard, aus, langsam, flach – und
//      fehlerhafte Anfragen.
//   7. Zählen und Einhängen in eine Seite (mit einer nachgestellten Seite
//      statt Playwright) samt Adressmuster.
//   8. Die ganze Kette wie in der App: ladeHoehen → erkenne →
//      ausErkennung → ordne → ladung ergibt genau ERWARTET – im Normalfall,
//      im Rückfall, bei „Automatisch ergänzen“ (mit der Garage aus dem
//      Kataster), mit der flachen Szene, bei „aus“ und „langsam“ – und mit
//      dem Auto auf dem Stellplatz ({ auto: true }, nur im Höhenmodell):
//      dieselben Vorschläge, und der Zauberstab umfährt den Stellplatz des
//      Luftbild-Nachbaus trotzdem ganz (Teil 8g).
// Jeder Teil läuft für sich: Wirft darin etwas (etwa weil der Nachbau eine
// kaputte Antwort liefert), zählt das als gescheiterte Prüfung, und der Test
// läuft weiter bis zum ERGEBNIS.
// Aufruf: npm test (oder node tests/hoehen-nachbau.test.mjs)
// =========================================================================
import fs from "node:fs";
import { createRequire } from "node:module";
import { isDeepStrictEqual as gleich } from "node:util";
import proj4 from "proj4";

const require = createRequire(import.meta.url);
const N = require("./hoehen-nachbau.cjs");
const H = await import(new URL("../src/hoehen.js", import.meta.url).href);
const E = await import(new URL("../src/erkennung.js", import.meta.url).href);
const V = await import(new URL("../src/vorschlaege.js", import.meta.url).href);
const M = await import(new URL("../src/messen.js", import.meta.url).href);
const B = await import(new URL("../src/bestand.js", import.meta.url).href);
const K = await import(new URL("./kuenstlich.mjs", import.meta.url).href);

let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };
const etwa = (a, soll, spiel) => Number.isFinite(a) && Math.abs(a - soll) <= spiel;
const zwischen = (a, von, bis) => Number.isFinite(a) && a >= von && a <= bis;
const z2 = (v) => (Number.isFinite(v) ? v.toFixed(2) : String(v));
// Ein Teil des Tests: Wirft er, ist das eine gescheiterte Prüfung.
async function teil(name, ablauf) {
  try {
    await ablauf();
  } catch (fehler) {
    pruefe(`${name}: läuft ohne Absturz durch`, false, String((fehler && fehler.stack) || fehler).split("\n").slice(0, 2).join(" "));
  }
}

// -------------------------------------------------------------------------
// Kleine Helfer
// -------------------------------------------------------------------------
// Örtliche Meter (x nach Osten, y nach Norden ab der Südwest-Ecke des
// Grundstücks) ⇄ UTM-Meter ⇄ Länge und Breite (proj4 wie in bestand.js).
proj4.defs("EPSG:25832", "+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs");
const utm = ([x, y]) => [N.OST0 + x, N.NORD0 + y];
const oertlich = ([o, n]) => [o - N.OST0, n - N.NORD0];
const vonLngLat = (p) => oertlich(proj4("EPSG:4326", "EPSG:25832", p));
const rechteck = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(utm);
const abstand = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// Die Stufe einer Höhe – unabhängig vom Nachbau gerechnet: Das Höhenmodell
// rechnet in ganzen Zentimetern, und Stufe i enthält die Höhen von „unten“
// bis 1 cm unter „oben“ (so legt der Farbstil von hoehen.js die Grenzen).
// Für die feinen Stufen wie für die groben Klassen (dort ist Klasse 0 alles
// unter 1 m).
const cm = (m) => Math.round(m * 100);
function stufeVon(hoehe, stufen) {
  const z = cm(hoehe);
  for (let i = 0; i < stufen.length; i++) if (z >= cm(stufen[i].unten) && z < cm(stufen[i].oben)) return i;
  return z < cm(stufen[0].unten) ? 0 : stufen.length - 1;
}

// Die Abschnitte eines PNG lesen (nur Kopf, Palette, Transparenz).
function pngKopf(bytes) {
  const b = Buffer.from(bytes);
  const kopf = { kennung: b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), palette: null, transparenz: null, abschnitte: [] };
  for (let pos = 8; pos + 8 <= b.length; ) {
    const laenge = b.readUInt32BE(pos), name = b.toString("latin1", pos + 4, pos + 8), inhalt = b.subarray(pos + 8, pos + 8 + laenge);
    kopf.abschnitte.push(name);
    if (name === "IHDR") Object.assign(kopf, { breite: inhalt.readUInt32BE(0), hoehe: inhalt.readUInt32BE(4), tiefe: inhalt[8], farbtyp: inhalt[9] });
    if (name === "PLTE") kopf.palette = [...Array(laenge / 3)].map((_, i) => [inhalt[3 * i], inhalt[3 * i + 1], inhalt[3 * i + 2]]);
    if (name === "tRNS") kopf.transparenz = [...inhalt];
    pos += 12 + laenge;
  }
  return kopf;
}

// Der Ausschnitt, den die App für das Grundstück holt: Flurstück plus 15 m,
// auf ganze Meter (70 m × 60 m → 140 × 120 Zellen, 280 × 240 Bildpunkte).
const PARCELS = [{ ring25832: N.GRUNDSTUECK_RING }];
const RAHMEN = H.rahmenUm(PARCELS, H.RAND_M);
const FEIN = H.hoehenAdresse(RAHMEN, { dienst: N.DIENST });
const STANDARD = H.hoehenAdresse(RAHMEN, { dienst: N.DIENST, stil: null });
const STAND_ADRESSE = H.standAdresse(N.DIENST, H.mitteVon(RAHMEN));
// Ein Bild der Antwort durch hoehen.js lesen – wie im Browser.
const liesGitter = async (antwort, rahmen = RAHMEN) => H.gitterAusBild(await H.pngZuRgba(new Uint8Array(antwort.body)), rahmen);
// Die Höhen holen, wie die App es tut – über den Nachbau statt fetch.
const ladeMit = (dienst, optionen = {}) => H.ladeHoehen(PARCELS, { dienst: N.DIENST, holen: dienst.holen, ...optionen });

// Was mehrere Teile brauchen (gefüllt in den Teilen 2, 3 und 8)
let SZENE = null; // die Höhen der Szene im Ausschnitt der App
let ANTWORT_FEIN = null, GITTER_FEIN = null; // das Bild mit Farbstil, gelesen
let KATASTER = null, KATASTER_MIT_GARAGE = null, HAUS = null; // die Gebäude
let GITTER = null, STANDDATUM = null, ERGEBNIS = null; // Kette im Normalfall

// Die Höhe der Szene in der Zelle unter einem Punkt (örtliche Meter)
const bei = (x, y, szene = SZENE) => {
  const c = Math.floor((N.OST0 + x) / N.ZELLE) - szene.i0, r = szene.j1 - Math.floor((N.NORD0 + y) / N.ZELLE);
  return c >= 0 && r >= 0 && c < szene.spalten && r < szene.zeilen ? szene.werte[r * szene.spalten + c] : NaN;
};
// Die größte Höhe im Umkreis (Quadrat ± d m) und wo sie liegt
const hoechste = (x, y, d) => {
  let best = -Infinity, wo = null;
  for (let a = -d; a <= d + 1e-9; a += N.ZELLE) for (let b = -d; b <= d + 1e-9; b += N.ZELLE) {
    const v = bei(x + a, y + b);
    if (v > best) { best = v; wo = [x + a, y + b]; }
  }
  return { hoehe: best, wo };
};

// -------------------------------------------------------------------------
// 1. Was der Nachbau anbietet – und wo die Szene liegt
// -------------------------------------------------------------------------
await teil("Teil 1 (Angebot und Lage)", async () => {
  const funktionen = ["baueAntwort", "gebaeudeGml", "hoehenNachbau", "katasterGml", "szeneHoehen", "wo"];
  const werte = ["ARTEN", "AUTO", "BETRIEBSARTEN", "BREITE", "DIENST", "EBENE_HOEHEN", "EBENE_INFO", "ERWARTET", "GARAGE", "GRUNDSTUECK_RING", "MAX_BILDPUNKTE", "MUSTER", "NORD0", "OST0", "STAND", "SZENE", "TIEFE", "VERZOEGERUNG_MS", "WEICH_M", "ZELLE"];
  pruefe("Der Nachbau bietet genau diese Funktionen und Werte an", funktionen.every((n) => typeof N[n] === "function") && gleich(Object.keys(N).sort(), [...funktionen, ...werte].sort()), Object.keys(N).sort().join(", "));
  pruefe("… Adresse und Muster wie im Bauplan (6.2): wms_nw_ndom, Ebenen und Zelle wie in hoehen.js, Weichzeichnen wie in kuenstlich.mjs (0,5 m)", N.DIENST === "https://www.wms.nrw.de/geobasis/wms_nw_ndom" && N.MUSTER === "**/www.wms.nrw.de/geobasis/wms_nw_ndom**" && N.EBENE_HOEHEN === H.EBENE_HOEHEN && N.EBENE_INFO === H.EBENE_INFO && N.ZELLE === H.ZELLE_M && N.WEICH_M === 0.5);
  pruefe("… die Betriebsarten fein, nur-standard, aus, langsam, flach, leer, luecke; „langsam“ wartet 3 s", gleich(N.BETRIEBSARTEN, ["fein", "nur-standard", "aus", "langsam", "flach", "leer", "luecke"]) && N.VERZOEGERUNG_MS === 3000 && gleich(N.ARTEN, ["karte-fein", "karte-standard", "stand", "fremd"]));
  // Auf den Stand der Daten wartet hoehen.js höchstens 5 s
  // (WARTEZEIT_STAND_MS). Bliebe „langsam“ nicht darunter, käme der Stand im
  // Browser-Test nie an.
  pruefe("… „langsam“ bleibt unter der Zeitgrenze für den Stand der Daten (3 s < 5 s)", N.VERZOEGERUNG_MS < H.WARTEZEIT_STAND_MS, `${N.VERZOEGERUNG_MS} ms < ${H.WARTEZEIT_STAND_MS} ms`);
  // Das Grundstück: dasselbe wie im Browser-Test „zeichnen“ (dort gelesen)
  const zeichnen = fs.readFileSync(new URL("./zeichnen.test.cjs", import.meta.url), "utf-8");
  const lage = zeichnen.match(/const OST0 = (\d+), NORD0 = (\d+);/), groesse = zeichnen.match(/const BREITE = (\d+), TIEFE = (\d+);/);
  pruefe("Das Grundstück ist das des Tests „zeichnen“ (40 m × 30 m bei Ost 451000 / Nord 5744500, dort nachgelesen)", lage && groesse && Number(lage[1]) === N.OST0 && Number(lage[2]) === N.NORD0 && Number(groesse[1]) === N.BREITE && Number(groesse[2]) === N.TIEFE && gleich(N.GRUNDSTUECK_RING, rechteck(0, 0, 40, 30)), JSON.stringify({ lage: lage && lage.slice(1), groesse: groesse && groesse.slice(1) }));
  const s = N.SZENE;
  pruefe("Die Szene hat die Maße aus dem Bauplan: Kuppel 8 m mit 3,5 m Kronenradius, Kegel 6 m mit 2,5 m, Hecke 1,8 m hoch und 1,2 m breit, Häuschen 3 × 2,5 m und 2,4 m hoch, Haus 8 m (First)",
    s.kuppelBaum.hoehe === 8 && s.kuppelBaum.radius === 3.5 && s.kegelBaum.hoehe === 6 && s.kegelBaum.radius === 2.5 && s.hecke.hoehe === 1.8 && s.hecke.breite === 1.2 && s.haeuschen.laenge === 3 && s.haeuschen.breite === 2.5 && s.haeuschen.hoehe === 2.4 && s.haus.first === 8);
  pruefe("… die Hecke an der Ostgrenze (Mitte 1 m davor), der Grenzbaum 0,6 m jenseits der Nordgrenze, der Nachbarbaum 4 m jenseits der Südgrenze",
    etwa(N.BREITE - s.hecke.x, 1, 1e-9) && etwa(s.grenzbaum.y - N.TIEFE, 0.6, 1e-9) && s.grenzbaum.x > 0 && s.grenzbaum.x < N.BREITE && etwa(-s.nachbarbaum.y, 4, 1e-9) && s.nachbarbaum.x > 0 && s.nachbarbaum.x < N.BREITE);
  // Die Abstände, die die Szene eindeutig machen (siehe Kommentar dort)
  const rand = (x0, y0, x1, y1) => Math.min(x0, y0, N.BREITE - x1, N.TIEFE - y1);
  const krone = (b) => [b.x - b.radius, b.y - b.radius, b.x + b.radius, b.y + b.radius];
  const h = s.haus, hc = s.haeuschen;
  // Abstand vom Rand der Krone zum Haus: vom Stamm zum nächsten Punkt des
  // Hauses, weniger den Kronenradius.
  const bisHaus = (b) => Math.hypot(Math.max(h.x0 - b.x, 0, b.x - (h.x0 + h.breite)), Math.max(h.y0 - b.y, 0, b.y - (h.y0 + h.tiefe))) - b.radius;
  pruefe("… eigene Bäume und Häuschen mehr als 5 m von jeder Grenze, jede Krone mehr als 2 m vom Haus, die Garage weit weg von allem",
    rand(...krone(s.kuppelBaum)) > 5 && rand(...krone(s.kegelBaum)) > 5 && rand(hc.x - hc.laenge / 2, hc.y - hc.breite / 2, hc.x + hc.laenge / 2, hc.y + hc.breite / 2) > 5 &&
    [s.kuppelBaum, s.kegelBaum, s.grenzbaum].every((b) => bisHaus(b) > 2) && abstand(N.wo("garage"), N.wo("kegelBaum")) > 10 && abstand(N.wo("garage"), N.wo("haeuschen")) > 15,
    JSON.stringify({ kuppel: rand(...krone(s.kuppelBaum)), kegel: rand(...krone(s.kegelBaum)), haus: [s.kuppelBaum, s.kegelBaum, s.grenzbaum].map(bisHaus) }));
  pruefe("… „wo“ nennt die Mitte jedes Teils (bei der Hecke die Mitte ihrer Linie)", gleich(N.wo("hecke"), [39, 13]) && gleich(N.wo("haus"), [9.5, 21.5]) && gleich(N.wo("garage"), [10, 9]) && gleich(N.wo("kegelBaum"), [24, 9]) && gleich(N.wo("grenzbaum"), [20, 30.6]));
  let unbekannt = false;
  try { N.wo("brunnen"); } catch { unbekannt = true; }
  let veraendert = false;
  try { N.SZENE.kegelBaum.hoehe = 12; } catch { veraendert = true; }
  let erwartungVeraendert = false;
  try { N.ERWARTET.fein[0].merkmale.push("flach"); } catch { erwartungVeraendert = true; }
  pruefe("… ein unbekannter Teil ist ein Fehler; Szene und Erwartung lassen sich nicht aus Versehen verändern", unbekannt && veraendert && erwartungVeraendert && N.SZENE.kegelBaum.hoehe === 6 && gleich(N.ERWARTET.fein[0].merkmale, []));
});

// -------------------------------------------------------------------------
// 2. Die Szene selbst
// -------------------------------------------------------------------------
await teil("Teil 2 (Szene)", async () => {
  SZENE = await N.szeneHoehen(RAHMEN);
  pruefe("Szene: 140 × 120 Zellen für den Ausschnitt der App, jede Höhe endlich und nicht unter 0", SZENE.spalten === 140 && SZENE.zeilen === 120 && SZENE.i0 === RAHMEN.west / N.ZELLE && SZENE.j1 === RAHMEN.nord / N.ZELLE - 1 && SZENE.werte.every((v) => Number.isFinite(v) && v >= 0), `${SZENE.spalten} × ${SZENE.zeilen}`);
  const h = N.SZENE.haus;
  let hausMin = Infinity, hausMax = -Infinity;
  for (let x = h.x0 + 0.25; x < h.x0 + h.breite; x += 0.5) for (let y = h.y0 + 0.25; y < h.y0 + h.tiefe; y += 0.5) { hausMin = Math.min(hausMin, bei(x, y)); hausMax = Math.max(hausMax, bei(x, y)); }
  pruefe("… das Haus: im Umriss des Katasters zwischen gut 4,5 m (Traufe) und gut 7,5 m (First, weich)", zwischen(hausMin, 4.5, 5.5) && zwischen(hausMax, 7.5, 8), `${z2(hausMin)} bis ${z2(hausMax)} m`);
  const kuppel = hoechste(26, 20, 1), kegel = hoechste(24, 9, 1), grenz = hoechste(20, 30.6, 1), nachbar = hoechste(30, -4, 1);
  pruefe("… der Laubbaum (Kuppel 8 m) ist im Höhenmodell knapp 8 m hoch, der Nadelbaum (Kegel 6 m) nur gut 4,5 m – die Spitze wird weich", zwischen(kuppel.hoehe, 7.75, 8) && zwischen(kegel.hoehe, 4.5, 5), `${z2(kuppel.hoehe)} m, ${z2(kegel.hoehe)} m`);
  pruefe("… der Grenzbaum knapp 8 m, seine höchste Stelle jenseits der Nordgrenze; der Nachbarbaum knapp 9 m, und seine Krone ragt herein", zwischen(grenz.hoehe, 7.75, 8) && grenz.wo[1] > N.TIEFE && zwischen(nachbar.hoehe, 8.75, 9) && bei(30, 0.25) > 3, `${z2(grenz.hoehe)} m bei y = ${grenz.wo[1]}, ${z2(nachbar.hoehe)} m, ${z2(bei(30, 0.25))} m am Südrand`);
  const hecke = hoechste(39, 13, 1);
  pruefe("… die Hecke (1,8 m, 1,2 m breit) ist im Höhenmodell gut 1,3 m hoch; vor und hinter ihr ist Boden", zwischen(hecke.hoehe, 1.3, 1.4) && bei(39, 2) === 0 && bei(39, 24) === 0 && bei(36, 13) === 0, `${z2(hecke.hoehe)} m`);
  pruefe("… das Häuschen: Mitte gut 2,3 m hoch (Flachdach), 1,5 m daneben Boden", zwischen(bei(32, 9), 2.3, 2.4) && bei(32, 12) === 0 && bei(35.5, 9) === 0, `${z2(bei(32, 9))} m`);
  pruefe("… Boden, wo nichts steht – auch auf dem Platz der neuen Garage (sie steht nur im Kataster)", [[2, 2], [35, 28], [10, 9], [5.5, 5.5], [14.5, 12.5]].every(([x, y]) => bei(x, y) === 0));
  // Jede Anfrage sieht dieselbe Szene: ein anderer, kleinerer Ausschnitt
  // (etwa der eines anderen Grundstücks) hat in jeder gemeinsamen Zelle
  // genau dieselbe Höhe.
  const klein = { west: 451017, sued: 5744494, ost: 451042, nord: 5744533 };
  const teilstueck = await N.szeneHoehen(klein);
  let gleicheZellen = 0, alle = 0;
  for (let r = 0; r < teilstueck.zeilen; r++) for (let c = 0; c < teilstueck.spalten; c++) {
    alle++;
    const R = SZENE.j1 - (teilstueck.j1 - r), C = teilstueck.i0 + c - SZENE.i0;
    if (teilstueck.werte[r * teilstueck.spalten + c] === SZENE.werte[R * SZENE.spalten + C]) gleicheZellen++;
  }
  pruefe("… ein anderer Ausschnitt (25 m × 39 m, über Kegel, Häuschen, Hecke und Grenzbaum) hat in jeder Zelle genau dieselbe Höhe", alle === 50 * 78 && gleicheZellen === alle, `${gleicheZellen} von ${alle}`);
  const flach = await N.szeneHoehen(RAHMEN, { flach: true });
  pruefe("… die flache Szene ist überall 0 m", flach.werte.length === SZENE.werte.length && flach.werte.every((v) => v === 0));
});

// -------------------------------------------------------------------------
// 3. Das Bild mit Farbstil – auf die Stufe genau
// -------------------------------------------------------------------------
await teil("Teil 3 (Bild mit Farbstil)", async () => {
  ANTWORT_FEIN = await N.baueAntwort(FEIN);
  const a = ANTWORT_FEIN;
  pruefe("Bild mit Farbstil: Status 200, image/png, CORS-Freigabe, unser Farbstil erkannt, ohne Wartezeit", a.art === "karte-fein" && a.status === 200 && a.contentType === "image/png" && a.headers["access-control-allow-origin"] === "*" && a.stilGleich === true && a.warten === 0 && Buffer.isBuffer(a.body), JSON.stringify({ ...a, body: a.body && a.body.length }));
  const k = pngKopf(a.body);
  pruefe("… ein PNG mit 8-Bit-Palette, 280 × 240 Bildpunkte (4 je Meter), ohne Transparenz", k.kennung && k.breite === 280 && k.hoehe === 240 && k.tiefe === 8 && k.farbtyp === 3 && k.transparenz === null && k.abschnitte[0] === "IHDR" && k.abschnitte.at(-1) === "IEND", JSON.stringify({ ...k, palette: k.palette && k.palette.length }));
  pruefe("… die Palette: Farbe der Stufe i = farbeFuerStufe(i), alle 95 Stufen", k.palette && k.palette.length === H.FEINE_STUFEN.length && k.palette.every((f, i) => gleich(f, H.farbeFuerStufe(i))), k.palette && `${k.palette.length} Farben`);
  GITTER_FEIN = await liesGitter(a);
  const g = GITTER_FEIN;
  pruefe("… mit hoehen.js gelesen: fein, 140 × 120 Zellen, jede mit Höhe, keine fremde Farbe, jeder 2 × 2-Block gleich", g.genau === "fein" && g.spalten === 140 && g.zeilen === 120 && gleich(g.zaehlung, { daten: 16800, leer: 0, fremd: 0, ungleich: 0 }), JSON.stringify(g.zaehlung));
  // Zelle für Zelle: die Stufe der Szene (unabhängig gerechnet) – und die
  // Höhe, mit der die App rechnet, höchstens eine halbe Stufe daneben.
  let stufeFalsch = 0, hoeheFalsch = 0, groessterFehler = 0;
  for (let i = 0; i < g.stufe.length; i++) {
    if (g.stufe[i] !== stufeVon(SZENE.werte[i], H.FEINE_STUFEN)) stufeFalsch++;
    const s = H.FEINE_STUFEN[g.stufe[i]];
    const fehler = Math.abs(g.werte[i] - SZENE.werte[i]);
    groessterFehler = Math.max(groessterFehler, fehler);
    if (!s || fehler > (s.oben - s.unten) / 2 + 0.005) hoeheFalsch++;
  }
  pruefe("… ergibt die Höhen der Szene auf die Stufe genau: in allen 16.800 Zellen die richtige Stufe, die Höhe höchstens eine halbe Stufe daneben", stufeFalsch === 0 && hoeheFalsch === 0, `${stufeFalsch} Stufen falsch, ${hoeheFalsch} Höhen zu weit weg (größter Abstand ${groessterFehler.toFixed(3)} m)`);
  // Dieselbe Form wie das Gitter der künstlichen Gärten (kuenstlich.mjs)
  const kuenstlich = K.alsGitter(SZENE.werte, RAHMEN);
  pruefe("… genau das Gitter, das kuenstlich.mjs aus denselben Höhen macht (Stufen, Werte, Rand, Zählung)", gleich(g.stufe, kuenstlich.stufe) && gleich(g.werte, kuenstlich.werte) && g.west === kuenstlich.west && g.nord === kuenstlich.nord && g.stufen === kuenstlich.stufen && gleich(g.zaehlung, kuenstlich.zaehlung));
  const stufenDa = new Set(g.stufe);
  pruefe("… viele verschiedene Stufen kommen vor (Boden, Hecke, Häuschen, Haus, Kronen)", stufenDa.size >= 30, `${stufenDa.size} Stufen`);
  // Ein anderer Ausschnitt mit ungeraden Metern: Die gemeinsamen Zellen
  // tragen dieselbe Stufe wie im großen Bild (wie die Bilder A und B der
  // Live-Probe).
  const rahmen2 = H.mitGroesse({ west: 451003, sued: 5744487, ost: 451038, nord: 5744540 });
  const g2 = await liesGitter(await N.baueAntwort(H.hoehenAdresse(rahmen2, { dienst: N.DIENST })), rahmen2);
  let gleich2 = 0;
  for (let y = 0; y < g2.zeilen; y++) for (let x = 0; x < g2.spalten; x++) {
    const xx = x + (rahmen2.west - RAHMEN.west) / N.ZELLE, yy = y + (RAHMEN.nord - rahmen2.nord) / N.ZELLE;
    if (g2.stufe[y * g2.spalten + x] === g.stufe[yy * g.spalten + xx]) gleich2++;
  }
  pruefe("… ein anderer Ausschnitt (35 m × 53 m, ungerade Meter) trägt in jeder gemeinsamen Zelle dieselbe Stufe", g2.genau === "fein" && g2.zaehlung.ungleich === 0 && gleich2 === g2.spalten * g2.zeilen, `${gleich2} von ${g2.spalten * g2.zeilen}`);
  // Mit 2 Bildpunkten je Meter (ein Bildpunkt je Zelle) – so fragte der
  // erste Entwurf: jeder Bildpunkt die Farbe seiner Zelle.
  const halb = FEIN.replace("WIDTH=280&HEIGHT=240", "WIDTH=140&HEIGHT=120");
  const bild = await H.pngZuRgba(new Uint8Array((await N.baueAntwort(halb)).body));
  let passt = 0;
  for (let i = 0; i < 140 * 120; i++) {
    const f = H.farbeFuerStufe(stufeVon(SZENE.werte[i], H.FEINE_STUFEN));
    if (bild.rgba[4 * i] === f[0] && bild.rgba[4 * i + 1] === f[1] && bild.rgba[4 * i + 2] === f[2] && bild.rgba[4 * i + 3] === 255) passt++;
  }
  pruefe("… mit 2 Bildpunkten je Meter: 140 × 120 Bildpunkte, jeder in der Farbe seiner Zelle", halb !== FEIN && bild.breite === 140 && bild.hoehe === 120 && passt === 140 * 120, `${passt} von ${140 * 120}`);
  const nochmal = await N.baueAntwort(FEIN);
  pruefe("… dieselbe Anfrage ergibt Byte für Byte dasselbe Bild", Buffer.compare(nochmal.body, a.body) === 0);
});

// -------------------------------------------------------------------------
// 4. Das Standardbild (ohne Farbstil) – die groben Klassen
// -------------------------------------------------------------------------
await teil("Teil 4 (Standardbild)", async () => {
  const a = await N.baueAntwort(STANDARD);
  const k = pngKopf(a.body);
  pruefe("Standardbild: Status 200, image/png, CORS-Freigabe, 4-Bit-Palette mit den Farben aus GROBE_STUFEN, Nummer 0 durchsichtig (wie beim echten Dienst)", a.art === "karte-standard" && a.status === 200 && a.contentType === "image/png" && a.headers["access-control-allow-origin"] === "*" && k.breite === 280 && k.hoehe === 240 && k.tiefe === 4 && k.farbtyp === 3 && gleich(k.transparenz, [0]) && k.palette.length === H.GROBE_STUFEN.length && k.palette.slice(1).every((f, i) => gleich(f, H.GROBE_STUFEN[i + 1].farbe)), JSON.stringify({ tiefe: k.tiefe, farbtyp: k.farbtyp, tRNS: k.transparenz }));
  const g = await liesGitter(a);
  let falsch = 0, unter1 = 0, unter1Durchsichtig = 0, feinInGrob = 0;
  for (let i = 0; i < g.stufe.length; i++) {
    if (g.stufe[i] !== stufeVon(SZENE.werte[i], H.GROBE_STUFEN)) falsch++;
    if (cm(SZENE.werte[i]) < 100) { unter1++; if (g.stufe[i] === 0 && g.werte[i] === 0) unter1Durchsichtig++; }
    const f = H.FEINE_STUFEN[GITTER_FEIN.stufe[i]], s = H.GROBE_STUFEN[g.stufe[i]];
    if (f && s && f.unten >= s.unten && f.oben <= s.oben) feinInGrob++;
  }
  pruefe("… mit hoehen.js gelesen: grob, jede Zelle in ihrer groben Klasse, jeder 2 × 2-Block gleich", g.genau === "grob" && g.stufen === H.GROBE_STUFEN && falsch === 0 && g.zaehlung.ungleich === 0 && g.zaehlung.fremd === 0, `${falsch} falsch, ${JSON.stringify(g.zaehlung)}`);
  pruefe("… alles unter 1 m ist durchsichtig (gelesen als Boden, 0 m)", unter1 > 10000 && unter1Durchsichtig === unter1, `${unter1Durchsichtig} von ${unter1}`);
  pruefe("… feines Bild und Standardbild passen in jeder Zelle zusammen (die feine Stufe liegt in der groben Klasse)", feinInGrob === g.stufe.length, `${feinInGrob} von ${g.stufe.length}`);
});

// -------------------------------------------------------------------------
// 5. Der Stand der Daten (GetFeatureInfo)
// -------------------------------------------------------------------------
await teil("Teil 5 (Stand der Daten)", async () => {
  const a = await N.baueAntwort(STAND_ADRESSE);
  const stand = H.leseStand(a.body);
  pruefe("Stand der Daten: GML mit CORS-Freigabe – Flug (bDOM) am 29.06.2024, Gelände am 10.03.2024, Kachel 32451_5744", a.art === "stand" && a.status === 200 && /^application\/vnd\.ogc\.gml/.test(a.contentType) && a.headers["access-control-allow-origin"] === "*" && gleich(stand, { bdom: { jahr: 2024, monat: 6, tag: 29 }, dgm: { jahr: 2024, monat: 3, tag: 10 }, kachel: "ndom50_32451_5744_1_nw_2024" }), JSON.stringify(stand));
  pruefe("… als Datum zum Speichern „2024-06-29“", H.standAlsDatum(stand) === "2024-06-29" && N.STAND.bdom === "2024-06-29");
  // An einem Punkt in Coesfeld gefragt, gleicht die Antwort Zeichen für
  // Zeichen dem echten Beleg (tests/daten/hoehen/coesfeld_info.xml).
  const echt = fs.readFileSync(new URL("./daten/hoehen/coesfeld_info.xml", import.meta.url), "utf-8");
  const coesfeld = await N.baueAntwort(H.standAdresse(N.DIENST, [373500, 5757500]));
  pruefe("… für einen Punkt in Coesfeld gleicht sie Zeichen für Zeichen der echten Antwort des Dienstes", coesfeld.body === echt, `${String(coesfeld.body).length} / ${echt.length} Zeichen`);
});

// -------------------------------------------------------------------------
// 6. Die Betriebsarten – und fehlerhafte Anfragen
// -------------------------------------------------------------------------
await teil("Teil 6 (Betriebsarten)", async () => {
  const xml = (a) => a.status === 200 && /^application\/vnd\.ogc\.se_xml/.test(a.contentType) && /<ServiceException/.test(a.body) && a.headers["access-control-allow-origin"] === "*";
  const fein = await N.baueAntwort(FEIN, { modus: "nur-standard" });
  const standard = await N.baueAntwort(STANDARD, { modus: "nur-standard" });
  const stand = await N.baueAntwort(STAND_ADRESSE, { modus: "nur-standard" });
  pruefe("nur-standard: mit Farbstil Status 200 und eine XML-Fehlermeldung (kein Bild), ohne Farbstil das Standardbild, der Stand wie immer", xml(fein) && fein.art === "karte-fein" && standard.contentType === "image/png" && Buffer.compare(standard.body, (await N.baueAntwort(STANDARD)).body) === 0 && H.standAlsDatum(H.leseStand(stand.body)) === "2024-06-29", String(fein.body).slice(0, 120));
  const aus = await Promise.all([FEIN, STANDARD, STAND_ADRESSE].map((adr) => N.baueAntwort(adr, { modus: "aus" })));
  pruefe("aus: jede Anfrage bricht ab (Bild, Standardbild, Stand)", aus.every((a) => a.abbrechen === true && !("body" in a)) && gleich(aus.map((a) => a.art), ["karte-fein", "karte-standard", "stand"]));
  const langsam = await Promise.all([FEIN, STAND_ADRESSE].map((adr) => N.baueAntwort(adr, { modus: "langsam" })));
  pruefe("langsam: jede Antwort erst nach 3 s – dann dieselbe wie sonst", langsam.every((a) => a.warten === 3000) && Buffer.compare(langsam[0].body, ANTWORT_FEIN.body) === 0 && H.standAlsDatum(H.leseStand(langsam[1].body)) === "2024-06-29");
  const flach = await liesGitter(await N.baueAntwort(FEIN, { modus: "flach" }));
  const flachStandard = await N.baueAntwort(STANDARD, { modus: "flach" });
  const flachBild = await H.pngZuRgba(new Uint8Array(flachStandard.body));
  let durchsichtig = 0;
  for (let i = 3; i < flachBild.rgba.length; i += 4) if (flachBild.rgba[i] === 0) durchsichtig++;
  const nullStufe = stufeVon(0, H.FEINE_STUFEN);
  pruefe("flach: im Bild mit Farbstil jede Zelle in der Stufe „0 bis 0,1 m“, das Standardbild ganz durchsichtig", flach.genau === "fein" && flach.stufe.every((s) => s === nullStufe) && H.FEINE_STUFEN[nullStufe].unten === 0 && durchsichtig === 280 * 240, `${durchsichtig} von ${280 * 240} Bildpunkten durchsichtig`);
  // Ein ganz durchsichtiges Standardbild heißt: Im Ausschnitt steht nichts
  // über 1 m. So liest ladeHoehen die Antwort auf die Anfrage ohne Farbstil
  // (nurGrob): grob, überall Boden. (Steht nicht fest, welches Bild es ist,
  // bleibt es bei der vorsichtigen Lesart „keine Daten“ – das prüft
  // hoehen.test.mjs.) Im Nachbau selbst kommt das nicht vor: Die
  // Betriebsart „flach“ schickt ein Bild mit Farbstil.
  const flachGrob = H.gitterAusBild(flachBild, RAHMEN, { nurGrob: true });
  const flachErkannt = E.erkenne({ gitter: flachGrob, grundstueck: [N.GRUNDSTUECK_RING], gebaeude: [] });
  pruefe("… das ganz durchsichtige Standardbild, so gelesen wie von ladeHoehen im Rückfall (nurGrob): grob, überall 0 m – die Erkennung findet nichts und meldet nur „grob“ (nicht „keine-hoehen“)", flachGrob.genau === "grob" && flachGrob.werte.every((v) => v === 0) && flachGrob.zaehlung.daten === 140 * 120 && flachErkannt.baeume.length + flachErkannt.hecken.length + flachErkannt.gartenhaeuser.length === 0 && gleich(flachErkannt.hinweise, ["grob"]), JSON.stringify({ genau: flachGrob.genau, zaehlung: flachGrob.zaehlung, hinweise: flachErkannt.hinweise }));
  // leer: Das Bild mit Farbstil ist ganz durchsichtig – so liest ladeHoehen
  // es: „fein“, aber ohne eine einzige Höhe; die Erkennung meldet dann
  // „keine-hoehen“ (der Editor behandelt das wie ein Höhenmodell, das nicht
  // erreichbar ist).
  const leerAntwort = await N.baueAntwort(FEIN, { modus: "leer" });
  const leerBild = await H.pngZuRgba(new Uint8Array(leerAntwort.body));
  let leerDurchsichtig = 0;
  for (let i = 3; i < leerBild.rgba.length; i += 4) if (leerBild.rgba[i] === 0) leerDurchsichtig++;
  const leerGeladen = await ladeMit(N.hoehenNachbau({ modus: "leer" }));
  const leerErkannt = E.erkenne({ gitter: leerGeladen, grundstueck: [N.GRUNDSTUECK_RING], gebaeude: [] });
  pruefe("leer: das Bild mit Farbstil in voller Größe, ganz durchsichtig – ladeHoehen liest es als „fein“ ohne Daten, die Erkennung meldet „keine-hoehen“", leerAntwort.contentType === "image/png" && leerDurchsichtig === 280 * 240 && leerGeladen.genau === "fein" && leerGeladen.zaehlung.daten === 0 && gleich(leerErkannt.hinweise, ["keine-hoehen"]), JSON.stringify({ durchsichtig: leerDurchsichtig, genau: leerGeladen.genau, zaehlung: leerGeladen.zaehlung, hinweise: leerErkannt.hinweise }));
  // luecke: durchsichtig genau auf dem Grundstück (40 m × 30 m = 80 × 60
  // Zellen), ringsum Zelle für Zelle dieselben Höhen wie im Normalfall. Für
  // die Erkennung ist das dasselbe wie „leer“.
  const mitLuecke = await ladeMit(N.hoehenNachbau({ modus: "luecke" }));
  let lueckeDrin = 0, ringsumGleich = 0;
  for (let j = 0; j < 120; j++) for (let i = 0; i < 140; i++) {
    const k = j * 140 + i, drin = i >= 30 && i < 110 && j >= 30 && j < 90; // (15 m Rand = 30 Zellen)
    if (drin) { if (Number.isNaN(mitLuecke.werte[k])) lueckeDrin++; } else if (mitLuecke.werte[k] === GITTER_FEIN.werte[k]) ringsumGleich++;
  }
  const lueckeErkannt = E.erkenne({ gitter: mitLuecke, grundstueck: [N.GRUNDSTUECK_RING], gebaeude: [] });
  pruefe("luecke: genau auf dem Grundstück keine einzige Höhe (4.800 Zellen), ringsum alle wie sonst (12.000) – die Erkennung meldet „keine-hoehen“", mitLuecke.genau === "fein" && lueckeDrin === 4800 && ringsumGleich === 12000 && mitLuecke.zaehlung.fremd === 0 && gleich(lueckeErkannt.hinweise, ["keine-hoehen"]), JSON.stringify({ lueckeDrin, ringsumGleich, zaehlung: mitLuecke.zaehlung, hinweise: lueckeErkannt.hinweise }));
  let unbekannt = null;
  try { await N.baueAntwort(FEIN, { modus: "kaputt" }); } catch (e) { unbekannt = e.message; }
  pruefe("Eine unbekannte Betriebsart ist ein Fehler im Test", /unbekannte Betriebsart/.test(unbekannt || ""), unbekannt);
  // Fehlerhafte Anfragen: wie beim echten Dienst eine XML-Fehlermeldung
  const anders = (von, nach) => { const neu = FEIN.replace(von, nach); if (neu === FEIN) throw new Error("Ersetzen ging nicht: " + von); return neu; };
  const fehler = {
    ebene: await N.baueAntwort(anders("LAYERS=nw_ndom&", "LAYERS=nw_dop_rgb&")),
    bezug: await N.baueAntwort(anders("SRS=EPSG:25832", "SRS=EPSG:4326")),
    rahmen: await N.baueAntwort(anders(`BBOX=${RAHMEN.west},`, `BBOX=${RAHMEN.ost + 1},`)),
    groesse: await N.baueAntwort(anders("WIDTH=280", "WIDTH=6000")),
    format: await N.baueAntwort(anders("FORMAT=image/png", "FORMAT=image/jpeg")),
    stil: await N.baueAntwort(anders("ColorMapEntry", "ColorMapEntryX")),
    info: await N.baueAntwort(STAND_ADRESSE.replace(/QUERY_LAYERS=nw_ndom_info/, "QUERY_LAYERS=nw_dop_utm_info")),
    sonst: await N.baueAntwort(`${N.DIENST}?SERVICE=WMS&REQUEST=GetCapabilities`),
  };
  pruefe("Fehlerhafte Anfragen (andere Ebene, anderes Bezugssystem, verdrehter Rahmen, Bild über 5.000 Bildpunkte, JPEG, fremder Farbstil, andere Info-Ebene, GetCapabilities): je eine XML-Fehlermeldung", Object.values(fehler).every(xml), Object.entries(fehler).filter(([, a]) => !xml(a)).map(([n]) => n).join(", "));
  pruefe("… ein fremder Farbstil wird nicht still beantwortet (stilGleich: false); GetCapabilities zählt als „fremd“", fehler.stil.stilGleich === false && fehler.stil.art === "karte-fein" && fehler.sonst.art === "fremd" && fehler.info.art === "stand");
  pruefe("… Groß- und Kleinschreibung der Parameter zählt nicht (wie bei jedem WMS)", (await N.baueAntwort(FEIN.replace("REQUEST=GetMap", "request=GetMap").replace("BBOX=", "bbox="))).contentType === "image/png");
});

// -------------------------------------------------------------------------
// 7. Zählen und Einhängen
// -------------------------------------------------------------------------
await teil("Teil 7 (Zählen und Einhängen)", async () => {
  const dienst = N.hoehenNachbau();
  await dienst.antwort(FEIN);
  await dienst.antwort(STAND_ADRESSE);
  dienst.modus = "nur-standard";
  await dienst.antwort(FEIN);
  await dienst.antwort(STANDARD);
  dienst.modus = "aus";
  await dienst.antwort(STANDARD);
  pruefe("Zählen: 5 Anfragen – je Art gezählt, mit Betriebsart, Ausschnitt und Bildgröße", dienst.anfragen === 5 && dienst.zahl("karte-fein") === 2 && dienst.zahl("karte-standard") === 2 && dienst.zahl("stand") === 1 && dienst.zahl("fremd") === 0 && gleich(dienst.liste.map((a) => a.modus), ["fein", "fein", "nur-standard", "nur-standard", "aus"]) && dienst.liste[0].bbox === "450985,5744485,451055,5744545" && dienst.liste[0].breite === 280 && dienst.liste[0].hoehe === 240 && dienst.liste[0].stilGleich === true && dienst.liste[3].stilGleich === null && dienst.liste[4].abgebrochen === true, JSON.stringify(dienst.liste));

  // Einhängen in eine Seite – hier eine nachgestellte Seite mit dem, was
  // Playwright anbietet: page.route(muster, handler); der handler bekommt
  // eine „route“ mit request().url(), fulfill() und abort().
  const regeln = [];
  const seite = { route: async (muster, handler) => { regeln.push({ muster, handler }); } };
  const d = N.hoehenNachbau();
  d.verzoegerung = 40;
  await d.anbinden(seite);
  const anfrage = async (adresse, { scheitert = false } = {}) => {
    const erlebt = { url: adresse };
    const route = {
      request: () => ({ url: () => adresse }),
      fulfill: async (antwort) => { if (scheitert) throw new Error("Target page, context or browser has been closed"); erlebt.fulfill = antwort; },
      abort: async () => { erlebt.abort = true; },
    };
    const t0 = Date.now();
    await regeln[0].handler(route);
    erlebt.ms = Date.now() - t0;
    return erlebt;
  };
  const e1 = await anfrage(FEIN);
  pruefe("Einhängen: genau eine Regel mit dem Muster aus dem Bauplan; ein GetMap wird mit dem Bild beantwortet (Status, Inhaltstyp, CORS, Inhalt)", regeln.length === 1 && regeln[0].muster === N.MUSTER && e1.fulfill && e1.fulfill.status === 200 && e1.fulfill.contentType === "image/png" && e1.fulfill.headers["access-control-allow-origin"] === "*" && Buffer.compare(e1.fulfill.body, ANTWORT_FEIN.body) === 0 && !e1.abort && d.anfragen === 1);
  d.modus = "aus";
  const e2 = await anfrage(STAND_ADRESSE);
  d.modus = "langsam";
  const e3 = await anfrage(STAND_ADRESSE);
  // (Gemessen mit Date.now() auf ganze Millisekunden – darum 5 ms Spielraum.)
  pruefe("… „aus“: die Anfrage bricht ab; „langsam“: die Antwort kommt erst nach der Wartezeit", e2.abort === true && !e2.fulfill && e3.fulfill && e3.ms >= d.verzoegerung - 5 && /Aufnahmedatum bDOM>2024-06-29</.test(e3.fulfill.body), `${e3.ms} ms`);
  let wirft = false;
  d.modus = "fein";
  try { await anfrage(FEIN, { scheitert: true }); } catch { wirft = true; }
  pruefe("… ist die Seite inzwischen zu, geht das still vorbei (kein Fehler im Test)", !wirft && d.anfragen === 4 && d.fehler.length === 0);
  d.modus = "kaputt";
  const e4 = await anfrage(FEIN);
  let schonBeimAnlegen = false;
  try { N.hoehenNachbau({ modus: "kaputt" }); } catch { schonBeimAnlegen = true; }
  pruefe("… ein Fehler im Nachbau selbst (unbekannte Betriebsart): Die Anfrage bricht ab statt zu hängen, der Fehler steht in dienst.fehler; beim Anlegen fällt er sofort auf", e4.abort === true && !e4.fulfill && d.fehler.length === 1 && /unbekannte Betriebsart/.test(d.fehler[0]) && schonBeimAnlegen, JSON.stringify(d.fehler));

  // Das Muster: So liest Playwright es – „**“ steht für beliebige Zeichen,
  // „*“ für beliebige außer „/“.
  const alsRegel = (muster) => new RegExp("^" + muster.split("**").map((stueck) => stueck.split("*").map((s) => s.replace(/[.+?^${}()|[\]\\/]/g, "\\$&")).join("[^/]*")).join(".*") + "$");
  const regel = alsRegel(N.MUSTER);
  const andere = ["https://www.wms.nrw.de/geobasis/wms_nw_dop?SERVICE=WMS&REQUEST=GetMap&LAYERS=nw_dop_rgb", "https://www.wms.nrw.de/geobasis/wms_nw_hist_dop?SERVICE=WMS&REQUEST=GetFeatureInfo", "https://www.wfs.nrw.de/geobasis/wfs_nw_alkis_vereinfacht?SERVICE=WFS"];
  pruefe("… das Muster trifft die Anfragen von hoehen.js (Bild, Standardbild, Stand), aber nicht Luftbild, Archiv und Kataster", [FEIN, STANDARD, STAND_ADRESSE].every((u) => regel.test(u)) && andere.every((u) => !regel.test(u)));
  // Der Browser liest Adressen nach demselben Standard (WHATWG-URL) wie
  // Node: Bleiben sie dabei unverändert, kommt beim Nachbau genau der
  // Farbstil an, den hoehen.js geschickt hat.
  pruefe("… die Adressen von hoehen.js bleiben beim Lesen als URL unverändert (6.643 Zeichen mit Farbstil), der Farbstil kommt Zeichen für Zeichen an", [FEIN, STANDARD, STAND_ADRESSE].every((u) => new URL(u).href === u) && FEIN.length === 6643 && new URL(FEIN).searchParams.get("SLD_BODY") === H.farbstil(), `${FEIN.length} Zeichen`);
});

// -------------------------------------------------------------------------
// 8. Die ganze Kette wie in der App
// -------------------------------------------------------------------------
// Das Kataster zur Szene lesen – so knapp wie möglich (die App liest die
// Antwort im Browser mit dem DOMParser, bestand.js): je Gebäude Felder und
// Umriss.
function leseKataster(xml) {
  return [...xml.matchAll(/<wfs:member>([\s\S]*?)<\/wfs:member>/g)].map(([, m]) => {
    const feld = (name) => (m.match(new RegExp(`<ave:${name}>([^<]*)</ave:${name}>`)) || [null, ""])[1];
    const z = (m.match(/<gml:posList>([^<]*)<\/gml:posList>/) || [null, ""])[1].trim().split(/\s+/).map(Number);
    const ring25832 = [];
    for (let i = 0; i + 1 < z.length; i += 2) ring25832.push([z[i], z[i + 1]]);
    return { funktion: feld("funktion"), art: feld("gebnutzbez"), lage: feld("rellage"), stand: feld("aktualit").slice(0, 10), kennung: feld("oid"), ring25832, flaeche: M.ringFlaeche(ring25832.map(M.nachLngLat)) };
  });
}
// Ein Punkt in einem Ring (UTM)?
function imRing([x, y], r) {
  let drin = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) drin = !drin;
  }
  return drin;
}
// Die Gebäude, wie die App sie weitergibt: als Objekt des Plans (Schritt 1)
// und als Kandidat für „Automatisch ergänzen“ (ausKataster). Die Typen
// bestimmt bestand.js (typenMitNachbarn) – wie in der App.
function gebaeudeAus(xml) {
  const roh = leseKataster(xml);
  const typen = B.typenMitNachbarn(roh);
  return roh.map((g, i) => {
    const mitte = [0, 1].map((a) => g.ring25832.slice(0, -1).reduce((s, p) => s + p[a], 0) / (g.ring25832.length - 1));
    return { ...g, typ: typen[i], ring: g.ring25832.map(M.nachLngLat), herkunft: { quelle: "kataster", stand: g.stand, kennung: g.kennung, art: g.funktion }, imGrundstueck: imRing(mitte, N.GRUNDSTUECK_RING), unterirdisch: false };
  });
}
const alsPlanObjekt = (g, id) => ({ id, typ: g.typ, art: "flaeche", coords: g.ring, herkunft: g.herkunft });

// Vergleicht offene Vorschläge mit einer Liste aus ERWARTET. Rückgabe: die
// Abweichungen (leer = alles gleich).
function abweichungen(offen, erwartet, genau) {
  const funde = [];
  if (offen.length !== erwartet.length) funde.push(`${offen.length} statt ${erwartet.length} Vorschläge`);
  erwartet.forEach((e, i) => {
    const v = offen[i];
    if (!v) return;
    const ist = {
      rang: v.rang, runde: V.runde(v), quelle: v.quelle, typ: v.objekt.typ, merkmale: v.merkmale,
      hoehe: v.objekt.hoehe === undefined ? null : v.objekt.hoehe, titel: V.titel(v, genau), begruendung: V.begruendung(v), stand: V.standAngabe(v),
    };
    for (const feld of Object.keys(ist)) if (!gleich(ist[feld], e[feld])) funde.push(`Nr. ${i + 1} ${feld}: ${JSON.stringify(ist[feld])} statt ${JSON.stringify(e[feld])}`);
    const ort = vonLngLat(V.ortVon(v.objekt));
    if (abstand(ort, N.wo(e.teil)) > 0.5) funde.push(`Nr. ${i + 1} (${e.teil}) liegt bei ${ort.map(z2)} statt bei ${N.wo(e.teil)}`);
  });
  return funde;
}

await teil("Teil 8a (Kataster)", async () => {
  KATASTER = gebaeudeAus(N.katasterGml());
  KATASTER_MIT_GARAGE = gebaeudeAus(N.katasterGml({ garage: true }));
  HAUS = KATASTER[0];
  const h = N.SZENE.haus;
  pruefe("Kataster: das Wohnhaus der Szene (Haus, im Grundstück, Stand 2024-10-15) – genau mit dem Umriss, den das Höhenbild zeigt", KATASTER.length === 1 && HAUS.typ === "haus" && HAUS.imGrundstueck && HAUS.kennung === "DENWTEST0000HAUS" && HAUS.stand === "2024-10-15" && HAUS.funktion === "Wohngebäude" && gleich(HAUS.ring25832, rechteck(h.x0, h.y0, h.x0 + h.breite, h.y0 + h.tiefe)), JSON.stringify(KATASTER.map((g) => [g.typ, g.kennung, g.ring25832.length])));
  const garage = KATASTER_MIT_GARAGE[1];
  pruefe("… mit { garage: true } dazu die neue Garage (Garage, 10 m × 8 m, auf dem Platz der Garage aus „zeichnen“)", KATASTER_MIT_GARAGE.length === 2 && garage.typ === "garage" && garage.imGrundstueck && garage.funktion === "Gebäude zum Parken" && gleich(garage.ring25832, rechteck(5, 5, 15, 13)) && etwa(garage.flaeche, 80, 0.5), JSON.stringify(KATASTER_MIT_GARAGE.map((g) => [g.typ, Math.round(g.flaeche)])));
  // Im Stil von „zeichnen“: dieselben Bausteine des GML – und die Garage
  // ist genau die Garage, die „zeichnen“ nachstellt (dort nachgelesen).
  const zeichnen = fs.readFileSync(new URL("./zeichnen.test.cjs", import.meta.url), "utf-8");
  const xml = N.katasterGml({ garage: true });
  const garageFelder = "<ave:oid>DENWTEST0000GARAGE</ave:oid><ave:aktualit>2024-10-15Z</ave:aktualit><ave:gebnutzbez>Gebäude</ave:gebnutzbez><ave:funktion>Gebäude zum Parken</ave:funktion>";
  pruefe("… im Stil von gebaeudeGml aus „zeichnen“: dieselben Bausteine, und die Garage ist Zeichen für Zeichen die aus „zeichnen“",
    zeichnen.includes("'<wfs:member><ave:GebaeudeBauwerk>' + felder + '<ave:geometrie><gml:Polygon><gml:exterior><gml:LinearRing><gml:posList>'") &&
    zeichnen.includes(`gebaeudeGml('${garageFelder}', 5, 5, 15, 13)`) && xml.includes(N.gebaeudeGml(garageFelder, 5, 5, 15, 13)) &&
    xml.startsWith('<?xml version="1.0"?><wfs:FeatureCollection') && xml.endsWith("</wfs:FeatureCollection>") && !N.katasterGml().includes("GARAGE"));
});

// --- Normalfall: „Automatisch erfassen“ im leeren Garten ---
await teil("Teil 8b (Kette im Normalfall)", async () => {
  const dienst = N.hoehenNachbau();
  GITTER = await ladeMit(dienst);
  STANDDATUM = H.standAlsDatum(GITTER.stand);
  ERGEBNIS = E.erkenne({ gitter: GITTER, grundstueck: [N.GRUNDSTUECK_RING], gebaeude: [HAUS.ring25832] });
  pruefe("Kette: ladeHoehen über den Nachbau – fein, 2 Anfragen (Bild und Stand), Stand 2024-06-29, kein Rückfall", GITTER.genau === "fein" && GITTER.anfragen === 2 && GITTER.rueckfall === null && STANDDATUM === "2024-06-29" && dienst.anfragen === 2 && dienst.zahl("karte-fein") === 1 && dienst.zahl("stand") === 1 && dienst.liste.every((a) => a.stilGleich !== false), JSON.stringify(dienst.liste));
  pruefe("… dasselbe Gitter wie aus dem Bild oben (der ganze Weg der App)", gleich(GITTER.stufe, GITTER_FEIN.stufe) && gleich(GITTER.zaehlung, GITTER_FEIN.zaehlung));
  const e = ERGEBNIS;
  const baum = (teilName) => e.baeume.find((b) => abstand(oertlich(b.mitte), N.wo(teilName)) <= 0.5);
  const [kuppel, kegel, grenz, nachbar] = ["kuppelBaum", "kegelBaum", "grenzbaum", "nachbarbaum"].map(baum);
  pruefe("Erkennung: 4 Bäume, 1 Hecke, 1 Gartenhaus, keine Hinweise", e.baeume.length === 4 && e.hecken.length === 1 && e.gartenhaeuser.length === 1 && gleich(e.hinweise, []), JSON.stringify({ b: e.baeume.length, h: e.hecken.length, g: e.gartenhaeuser.length, hinweise: e.hinweise }));
  pruefe("… jeder Baum der Szene genau einmal, die Mitte höchstens 0,5 m neben seinem Stamm", kuppel && kegel && grenz && nachbar && new Set([kuppel, kegel, grenz, nachbar]).size === 4, JSON.stringify(e.baeume.map((b) => oertlich(b.mitte).map(z2))));
  pruefe("… die eigenen Bäume ohne Merkmal; der Grenzbaum „nachbar“ und „an-grenze“; der Nachbarbaum nur „nachbar“ – seine Krone ragt herein", kuppel && gleich(kuppel.merkmale, []) && kegel && gleich(kegel.merkmale, []) && grenz && gleich(grenz.merkmale, ["nachbar", "an-grenze"]) && nachbar && gleich(nachbar.merkmale, ["nachbar"]) && nachbar.imGrundstueck >= 1, JSON.stringify([kuppel, kegel, grenz, nachbar].map((b) => b && [b.merkmale, b.imGrundstueck])));
  pruefe("… sicher genug für Runde 1: die eigenen Bäume ab 0,6 (der Laubbaum 0,9)", kuppel && kuppel.sicherheit === 0.9 && kegel && kegel.sicherheit >= 0.6, JSON.stringify([kuppel && kuppel.sicherheit, kegel && kegel.sicherheit]));
  const hk = e.hecken[0];
  const linie = hk && hk.linie.map(oertlich);
  pruefe("… die Hecke an der Ostgrenze auf der eigenen Seite („innen“): ihre Linie auf 0,3 m genau bei x = 39, gut 16 m lang, sicher ab 0,6", hk && hk.seite === "innen" && linie.every(([x, y]) => etwa(x, 39, 0.3) && y >= 4 && y <= 22) && hk.laenge >= 15 && hk.sicherheit >= 0.6, hk && JSON.stringify({ linie: linie.map((p) => p.map(z2)), laenge: hk.laenge, hoehe: hk.hoehe, breite: hk.breite, s: hk.sicherheit }));
  const gh = e.gartenhaeuser[0];
  const mitte = gh && [0, 1].map((a) => gh.ring.reduce((s, p) => s + p[a], 0) / 4);
  pruefe("… das Häuschen: Mitte auf 0,3 m genau, etwa 3 × 2,5 m, ohne Merkmal", gh && abstand(oertlich(mitte), N.wo("haeuschen")) <= 0.3 && etwa(gh.laenge, 3, 0.3) && etwa(gh.breite, 2.5, 0.3) && gleich(gh.merkmale, []), gh && JSON.stringify({ mitte: oertlich(mitte).map(z2), laenge: gh.laenge, breite: gh.breite, s: gh.sicherheit }));
  pruefe("… nichts im Haus des Katasters (weder Mitte noch Spitze eines Baums)", e.baeume.every((b) => !imRing(b.mitte, HAUS.ring25832) && !imRing(b.spitze, HAUS.ring25832)));

  const kandidaten = V.ausErkennung(e, { stand: STANDDATUM, genau: GITTER.genau });
  pruefe("Vorschläge: 6 Kandidaten – auch der Nachbarbaum (Stamm 4 m jenseits): Seine Krone ragt herein", kandidaten.length === 6 && kandidaten.filter((k) => abstand(vonLngLat(k.ort), N.wo("nachbarbaum")) < 0.5).length === 1, `${kandidaten.length} Kandidaten`);
  const offen = V.ordne(kandidaten, { objekte: [alsPlanObjekt(HAUS, "haus")], erledigt: [], stand: STANDDATUM });
  const funde = abweichungen(offen, N.ERWARTET.fein, GITTER.genau);
  pruefe("… genau die Liste ERWARTET.fein: Nummern, Runden, Typen, Merkmale, Höhen, Titel, Begründungen, Stand und Lage", funde.length === 0, funde.join(" | ") || offen.map((v) => `${v.rang} ${V.titel(v)}`).join(" | "));
  const beiTeil = (name) => offen.find((v) => abstand(vonLngLat(v.objekt.center || [0, 0]), N.wo(name)) < 0.5);
  const [nbV, gbV] = [beiTeil("nachbarbaum"), beiTeil("grenzbaum")];
  pruefe("… der Nachbarbaum der Szene (Stamm 4 m jenseits) ist ein Nachbarbaum (Typ „nachbarbaum“, „Nachbarbaum, etwa 9 m hoch“); der Grenzbaum (0,6 m jenseits) bleibt ein Baum („… vielleicht ein Nachbarbaum.“)", !!nbV && nbV.objekt.typ === "nachbarbaum" && V.titel(nbV, "fein") === "Nachbarbaum, etwa 9 m hoch" && !!gbV && gbV.objekt.typ === "baum" && V.begruendung(gbV).endsWith("vielleicht ein Nachbarbaum."), JSON.stringify([nbV && [nbV.objekt.typ, V.titel(nbV, "fein")], gbV && [gbV.objekt.typ, V.begruendung(gbV)]]));
  pruefe("… jedes Objekt mit Herkunft „hoehenmodell“ und Stand 2024-06-29 (ohne „genau“)", offen.every((v) => gleich(v.objekt.herkunft, { quelle: "hoehenmodell", stand: "2024-06-29" })));
  const l1 = V.ladung(offen);
  const rang = (ids, liste = offen) => ids.map((id) => liste.find((v) => v.id === id).rang);
  pruefe("… Runde 1: die beiden eigenen Bäume und die Hecke (Nummern 1 bis 3, „Alle 3 übernehmen“)", l1.runde === 1 && gleich(rang(l1.ids), [1, 2, 3]) && V.KNOEPFE.alle(l1.ids.length) === "Alle 3 übernehmen" && V.status("start", { gesamt: offen.length }) === "6 Vorschläge – zählen erst nach „Stimmt“");
  // „Alle 3 übernehmen“: danach Runde 2 mit dem Grenzbaum, dem Nachbarbaum und
  // dem Häuschen
  let zustand = { stand: STANDDATUM, genau: GITTER.genau, offen, erledigt: [] };
  const plan = [alsPlanObjekt(HAUS, "haus")];
  for (const id of l1.ids) {
    plan.push(V.alsObjekt(zustand.offen.find((v) => v.id === id), "neu-" + id));
    zustand = V.erledige(zustand, id, "stimmt");
  }
  // (Kein entfallenDurch: Übernommenes ist nicht von Hand gezeichnet – siehe
  // dort in vorschlaege.js.)
  const l2 = V.ladung(zustand.offen);
  pruefe("… nach „Alle 3 übernehmen“: Runde 2 mit dem Grenzbaum (ein Baum), dem Nachbarbaum (Typ „nachbarbaum“) und dem Häuschen (Nummern 4 bis 6)", l2.runde === 2 && gleich(rang(l2.ids), [4, 5, 6]) && gleich(l2.ids.map((id) => offen.find((v) => v.id === id).objekt.typ), ["baum", "nachbarbaum", "gartenhaus"]) && V.status("runde2", { nummer: 4, gesamt: V.gesamtzahl(zustand.offen) }) === "Weitere, etwas unsicherer · Vorschlag 4 von 6");
  // „Automatisch ergänzen“ danach: Übernommenes liegt im Plan – nichts
  // davon kommt doppelt.
  const nochmal = V.ordne(V.ausErkennung(E.erkenne({ gitter: GITTER, grundstueck: [N.GRUNDSTUECK_RING], gebaeude: [HAUS.ring25832] }), { stand: STANDDATUM, genau: "fein" }), { objekte: plan, erledigt: zustand.erledigt, stand: STANDDATUM });
  pruefe("… „Automatisch ergänzen“ danach: nur noch Grenzbaum, Nachbarbaum und Häuschen (das Übernommene liegt im Plan)", gleich(nochmal.map((v) => [v.objekt.typ, v.merkmale]), [["baum", ["nachbar", "an-grenze"]], ["nachbarbaum", ["nachbar"]], ["gartenhaus", []]]), JSON.stringify(nochmal.map((v) => [v.objekt.typ, v.merkmale])));
});

// --- Rückfall: der Dienst nimmt den Farbstil nicht an ---
await teil("Teil 8c (Rückfall)", async () => {
  const dienst = N.hoehenNachbau({ modus: "nur-standard" });
  const gitter = await ladeMit(dienst);
  pruefe("Rückfall (nur-standard): 3 Anfragen (Bild mit Farbstil, Standardbild, Stand), grob, mit Grund", gitter.genau === "grob" && gitter.anfragen === 3 && dienst.anfragen === 3 && dienst.zahl("karte-fein") === 1 && dienst.zahl("karte-standard") === 1 && dienst.zahl("stand") === 1 && /kein Bild/.test(gitter.rueckfall) && H.standAlsDatum(gitter.stand) === "2024-06-29", gitter.rueckfall);
  const erg = E.erkenne({ gitter, grundstueck: [N.GRUNDSTUECK_RING], gebaeude: [HAUS.ring25832] });
  const offen = V.ordne(V.ausErkennung(erg, { stand: H.standAlsDatum(gitter.stand), genau: gitter.genau }), { objekte: [alsPlanObjekt(HAUS, "haus")], erledigt: [], stand: "2024-06-29" });
  const funde = abweichungen(offen, N.ERWARTET.grob, gitter.genau);
  pruefe("… genau die Liste ERWARTET.grob (Höhen als Spannen, „Baum, 5 bis 10 m hoch“)", funde.length === 0 && offen.some((v) => V.titel(v, "grob") === "Baum, 5 bis 10 m hoch"), funde.join(" | ") || offen.map((v) => `${v.rang} ${V.titel(v, "grob")}`).join(" | "));
  pruefe("… Hinweis „grob“, jede Herkunft mit genau: \"grob\"", gleich(erg.hinweise, ["grob"]) && offen.every((v) => gleich(v.objekt.herkunft, { quelle: "hoehenmodell", stand: "2024-06-29", genau: "grob" })));
});

// --- „Automatisch ergänzen“ mit der Garage aus dem Kataster ---
await teil("Teil 8d (Ergänzen mit Garage)", async () => {
  const gebaeude = KATASTER_MIT_GARAGE;
  const erg = E.erkenne({ gitter: GITTER, grundstueck: [N.GRUNDSTUECK_RING], gebaeude: gebaeude.map((g) => g.ring25832) });
  pruefe("Mit der Garage im Kataster findet die Erkennung genau dasselbe (die Garage steht nicht im Höhenmodell, weit weg von allen Funden)", gleich(erg, ERGEBNIS));
  const offen = V.ordne([...V.ausKataster(gebaeude), ...V.ausErkennung(erg, { stand: STANDDATUM, genau: "fein" })], { objekte: [alsPlanObjekt(HAUS, "haus")], erledigt: [], stand: STANDDATUM });
  const funde = abweichungen(offen, N.ERWARTET.ergaenzen, "fein");
  pruefe("„Automatisch ergänzen“ (Haus schon im Plan): genau die Liste ERWARTET.ergaenzen – „Garage laut Kataster“ zuerst, das Haus nicht noch einmal", funde.length === 0, funde.join(" | ") || offen.map((v) => `${v.rang} ${V.titel(v)}`).join(" | "));
  pruefe("… die Garage mit der Herkunft aus dem Kataster", gleich(offen[0].objekt.herkunft, { quelle: "kataster", stand: "2024-10-15", kennung: "DENWTEST0000GARAGE", art: "Gebäude zum Parken" }));
  // „Automatisch erfassen“ mit diesem Kataster: Haus und Garage werden gleich
  // Objekte – danach kommen dieselben Vorschläge wie ohne Garage.
  const erfasst = V.ordne(V.ausErkennung(erg, { stand: STANDDATUM, genau: "fein" }), { objekte: gebaeude.map((g, i) => alsPlanObjekt(g, "geb" + i)), erledigt: [], stand: STANDDATUM });
  const funde2 = abweichungen(erfasst, N.ERWARTET.fein, "fein");
  pruefe("„Automatisch erfassen“ mit Garage im Kataster: dieselbe Liste ERWARTET.fein", funde2.length === 0, funde2.join(" | "));
});

// --- Die flache Szene: nichts zu finden ---
await teil("Teil 8e (flach)", async () => {
  const dienst = N.hoehenNachbau({ modus: "flach" });
  const gitter = await ladeMit(dienst);
  const erg = E.erkenne({ gitter, grundstueck: [N.GRUNDSTUECK_RING], gebaeude: [HAUS.ring25832] });
  const offen = V.ordne(V.ausErkennung(erg, { stand: H.standAlsDatum(gitter.stand), genau: gitter.genau }), { objekte: [alsPlanObjekt(HAUS, "haus")], erledigt: [], stand: "2024-06-29" });
  pruefe("flach: fein und vollständig – die Erkennung findet nichts, es gibt keinen Vorschlag", gitter.genau === "fein" && gitter.zaehlung.daten === 16800 && erg.baeume.length + erg.hecken.length + erg.gartenhaeuser.length === 0 && gleich(erg.hinweise, []) && offen.length === 0, JSON.stringify({ b: erg.baeume.length, h: erg.hecken.length, g: erg.gartenhaeuser.length }));
});

// --- Dienst aus und Dienst langsam ---
await teil("Teil 8f (aus und langsam)", async () => {
  const dienst = N.hoehenNachbau({ modus: "aus" });
  let grund = null;
  try { await ladeMit(dienst); } catch (e) { grund = e.grund; }
  pruefe("aus: ladeHoehen meldet „nicht-erreichbar“ – nach 3 abgebrochenen Anfragen (Bild, Standardbild, Stand)", grund === "nicht-erreichbar" && dienst.anfragen === 3 && dienst.liste.every((a) => a.abgebrochen) && gleich(dienst.liste.map((a) => a.art).sort(), ["karte-fein", "karte-standard", "stand"]), `${grund}, ${dienst.anfragen} Anfragen`);
  const langsam = N.hoehenNachbau({ modus: "langsam" });
  langsam.verzoegerung = 60;
  const t0 = Date.now();
  const gitter = await ladeMit(langsam);
  const dauer = Date.now() - t0;
  pruefe("langsam: dasselbe Gitter wie sonst – nur später (Wartezeit hier auf 60 ms verkürzt)", gitter.genau === "fein" && gleich(gitter.stufe, GITTER.stufe) && dauer >= 55, `${dauer} ms`);
  const zuLangsam = N.hoehenNachbau({ modus: "langsam" });
  zuLangsam.verzoegerung = 5000;
  let grund2 = null;
  const t1 = Date.now();
  try { await ladeMit(zuLangsam, { wartezeit: 50 }); } catch (e) { grund2 = e.grund; }
  const dauer2 = Date.now() - t1;
  // Ohne Abbruch dauerte es 5 s je Bild; mit Abbruch nur so lange, wie das
  // Rechnen braucht (gut 0,1 s – auch unter Last weit unter 3 s).
  pruefe("… länger als die Zeitgrenze von hoehen.js: „nicht-erreichbar“ – der Nachbau bricht das Warten mit ab (kein Hängen)", grund2 === "nicht-erreichbar" && dauer2 < 3000, `${grund2}, ${dauer2} ms`);
});

// --- Das Auto auf dem Stellplatz ({ auto: true }, nur im Höhenmodell) ---
// Für den Browser-Test „zauberstab-bedienung“ (Bauplan Schritt 4, C10): Beim
// Flug fürs Höhenmodell stand ein Auto auf dem Stellplatz, im Luftbild ist er
// leer. Es darf weder ein Vorschlag werden noch den Zauberstab stören.
await teil("Teil 8g (Auto im Höhenmodell)", async () => {
  const a = N.AUTO;
  const L = require("./luftbild-nachbau.cjs");
  const [x0, y0, x1, y1] = L.BODEN.stellplatz.rechteck;
  // Das Auto: 4,5 m lang (Nord–Süd, winkel 90), 1,8 m breit, 1,5 m hoch –
  // ganz auf dem Stellplatz und nicht in der Szene (die zeichnet auch der
  // Luftbild-Nachbau – das Auto gehört nicht ins Luftbild).
  pruefe("Das Auto: 1,5 m hoch, längs (winkel 90) mitten auf dem Stellplatz des Luftbild-Nachbaus – mit allen vier Ecken darauf; nicht in SZENE; „wo“ nennt seine Mitte; unveränderlich",
    a.hoehe === 1.5 && a.winkel === 90 && a.x - 0.9 > x0 && a.x + 0.9 < x1 && a.y - 2.25 > y0 && a.y + 2.25 < y1 && !("auto" in N.SZENE) && gleich(N.wo("auto"), [a.x, a.y]) && Object.isFrozen(a), JSON.stringify({ auto: a, stellplatz: L.BODEN.stellplatz.rechteck }));
  const mit = await N.szeneHoehen(RAHMEN, { auto: true });
  const ohne = SZENE || (await N.szeneHoehen(RAHMEN));
  // Wo unterscheiden sich die Szenen? Nur am Auto (samt dem weichen Rand,
  // 1,5 m – drei sigma).
  let anders = 0, ausserhalb = 0;
  for (let r = 0; r < mit.zeilen; r++) for (let c = 0; c < mit.spalten; c++) {
    const k = r * mit.spalten + c;
    if (mit.werte[k] === ohne.werte[k]) continue;
    anders++;
    const x = (mit.i0 + c + 0.5) * N.ZELLE - N.OST0, y = (mit.j1 - r + 0.5) * N.ZELLE - N.NORD0;
    if (Math.abs(x - a.x) > 0.9 + 1.6 || Math.abs(y - a.y) > 2.25 + 1.6) ausserhalb++;
  }
  pruefe("… im Höhenmodell (weichgezeichnet) gut 1,2 m hoch; die übrige Szene Zelle für Zelle unverändert", zwischen(bei(a.x, a.y, mit), 1.2, 1.5) && bei(a.x, a.y, ohne) === 0 && anders > 0 && ausserhalb === 0 && bei(2.5, 10.5, mit) === 0, `${z2(bei(a.x, a.y, mit))} m, ${anders} Zellen anders, ${ausserhalb} davon weit weg`);
  // Als Option und als Eigenschaft des Dienstes (jederzeit umstellbar)
  const dienst = N.hoehenNachbau({ auto: true });
  const umgestellt = N.hoehenNachbau();
  umgestellt.auto = true;
  const gitter = await ladeMit(dienst);
  const gitter2 = await ladeMit(umgestellt);
  const zelle = (g, x, y) => g.werte[Math.floor((g.nord - (N.NORD0 + y)) / g.zelle) * g.spalten + Math.floor((N.OST0 + x - g.west) / g.zelle)];
  pruefe("… über ladeHoehen gelesen (Bild mit Farbstil): am Auto eine Stufe von gut 1,2 m, daneben auf dem Stellplatz Boden – mit hoehenNachbau({ auto: true }) wie mit dienst.auto = true", gitter.genau === "fein" && zwischen(zelle(gitter, a.x, a.y), 1.2, 1.5) && zelle(gitter, 2.5, 10.5) < 0.1 && gleich(gitter.stufe, gitter2.stufe) && !gleich(gitter.stufe, GITTER.stufe), `${z2(zelle(gitter, a.x, a.y))} m am Auto`);
  // Die ganze Kette: dieselben Vorschläge wie ohne Auto (ERWARTET.auto)
  const erg = E.erkenne({ gitter, grundstueck: [N.GRUNDSTUECK_RING], gebaeude: [HAUS.ring25832] });
  const offen = V.ordne(V.ausErkennung(erg, { stand: H.standAlsDatum(gitter.stand), genau: gitter.genau }), { objekte: [alsPlanObjekt(HAUS, "haus")], erledigt: [], stand: "2024-06-29" });
  const funde = abweichungen(offen, N.ERWARTET.auto, gitter.genau);
  pruefe("… „Automatisch erfassen“ mit dem Auto: genau die Liste ERWARTET.auto – dieselbe wie ERWARTET.fein (das Auto wird kein Vorschlag)", funde.length === 0 && gleich(N.ERWARTET.auto, N.ERWARTET.fein), funde.join(" | ") || offen.map((v) => `${v.rang} ${V.titel(v)}`).join(" | "));
  // Der Zauberstab am Stellplatz des Luftbild-Nachbaus – mit und ohne Auto
  // im Höhenmodell (die Höhe am Tipp lehnt nie ab; was nur im Höhenmodell
  // steht, wird als Loch gefüllt – Bauplan 1.2/1 und 2.4).
  const A = await import(new URL("../src/analysebild.js", import.meta.url).href);
  const Z = await import(new URL("../src/zauberstab.js", import.meta.url).href);
  const bild = await A.ladeAnalysebild(PARCELS, { dienst: L.DIENST, holen: L.luftbildNachbau().holen });
  const flurstueck = [{ ring25832: N.GRUNDSTUECK_RING }], gebaeude = [HAUS.ring25832];
  const form = (g, tipp, typ = "stellplatz") => {
    const raster = A.analyseRaster(bild, { gitter: g, grundstueck: flurstueck, gebaeude });
    const z = Z.zauberstab(raster, utm(tipp), { typ, grundstueck: flurstueck, gebaeude });
    if (!z.geht) return { geht: false, grund: z.grund };
    const f = z.form(z.start);
    return { geht: true, start: z.start, stufen: z.stufen.length, hinweis: z.hinweis, ringe: f.ringe.length, flaeche: f.flaeche };
  };
  const ohneAuto = form(GITTER, [a.x, a.y]), aufAuto = form(gitter, [a.x, a.y]), nebenAuto = form(gitter, [2.5, 10.5]), rasenAufAuto = form(gitter, [a.x, a.y], "rasen");
  const ganz = (f) => f.geht && f.start === 0 && f.ringe === 1 && zwischen(f.flaeche, 47, 53);
  pruefe("… Zauberstab „Stellplatz“: ohne Auto ein Ring von rund 50 m² (der Stellplatz, 5 m × 10 m) – Start auf der kleinsten Stufe; mit dem Auto im Höhenmodell derselbe, ob auf das Auto getippt oder daneben (sein Loch wird gefüllt), ohne Hinweis", ganz(ohneAuto) && ganz(aufAuto) && ganz(nebenAuto) && aufAuto.hinweis === null && nebenAuto.hinweis === null && Math.abs(aufAuto.flaeche - ohneAuto.flaeche) < 1 && Math.abs(nebenAuto.flaeche - ohneAuto.flaeche) < 1, JSON.stringify({ ohneAuto, aufAuto, nebenAuto }));
  pruefe("… mit Typ „Rasen“ auf das Auto getippt: dieselbe Form, aber der Hinweis „hoch“ (laut Höhenmodell steht dort etwas – nie eine Sperre)", ganz(rasenAufAuto) && rasenAufAuto.hinweis === "hoch", JSON.stringify(rasenAufAuto));
});

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
