// =========================================================================
// Selbsttest des nachgebauten Luftbild-Dienstes (tests/luftbild-nachbau.cjs)
// – ohne Browser, ohne Netz
// -------------------------------------------------------------------------
// Der Nachbau beantwortet in den Browser-Tests von Schritt 4 die Anfragen an
// den Luftbild-Dienst des Landes (Farbbild, Infrarotbild, Flugdatum). Hier
// wird – ohne Browser – geprüft, dass er richtig antwortet und dass seine
// Szene genau die Vorschläge ergibt, die in ERWARTET stehen:
//   1. Was der Nachbau anbietet; Grundstück, Szene und Boden sind die des
//      Höhen-Nachbaus und des Falls „testgarten“ im Generator.
//   2. Farb- und Infrarotbild so, wie analysebild.js sie anfragt: PNG in der
//      gefragten Größe, Bildpunkt für Bildpunkt das Bild des Generators,
//      das Infrarotbild bitgleich (Grün = Rot, Blau = Grün).
//   3. Beliebige BBOX, WIDTH und HEIGHT (WMS 1.1.1 und 1.3.0, auf dem
//      0,15-m-Gitter und daneben); überlappende Ausschnitte zeigen dieselbe
//      Szene.
//   4. Das Flugdatum (GetFeatureInfo) – wie LUFTBILD_INFO im Test „zeichnen“,
//      mit dem Kachelnamen der gefragten Kachel.
//   5. Die Betriebsarten sommer, winter, ohne-datum, gemischt, ohne-cir,
//      versatz, fehler, aus, langsam – die Garage und (C12) der
//      Pflanzstreifen aus kahler Erde.
//   6. Was der Nachbau nicht kennt (Kartenkacheln, Archiv …), reicht er
//      weiter; fehlerhafte Anfragen bekommen eine Fehlermeldung.
//   7. Zählen und Einhängen in eine Seite (nachgestellt) samt Adressmuster.
//   8. Die ganze Kette wie in der App: ladeAnalysebild (über den Nachbau) und
//      ladeHoehen (über den Höhen-Nachbau) → analyseRaster → erkenneFlaechen
//      → ausFlaechen → ordne → ladung ergibt genau ERWARTET – im Sommer und
//      im Winter; dazu ohne Flugdatum, zwei Flüge, ohne Infrarot, versetzt,
//      Dienst gestört, langsam, mit Garage. Wie in der App bekommt
//      erkenneFlaechen mit, was schon im Plan steht (bekanntAusPlan, C12).
// Jeder Teil läuft für sich: Wirft darin etwas, zählt das als gescheiterte
// Prüfung, und der Test läuft weiter bis zum ERGEBNIS.
// Aufruf: npm test (oder node tests/luftbild-nachbau.test.mjs)
// =========================================================================
import fs from "node:fs";
import { createRequire } from "node:module";
import { isDeepStrictEqual as gleich } from "node:util";
import proj4 from "proj4";

const require = createRequire(import.meta.url);
const N = require("./luftbild-nachbau.cjs");
const HN = require("./hoehen-nachbau.cjs");
const A = await import(new URL("../src/analysebild.js", import.meta.url).href);
const H = await import(new URL("../src/hoehen.js", import.meta.url).href);
const LB = await import(new URL("../src/luftbild.js", import.meta.url).href);
const F = await import(new URL("../src/flaechen.js", import.meta.url).href);
const FV = await import(new URL("../src/flaechenvorschlaege.js", import.meta.url).href);
const M = await import(new URL("../src/messen.js", import.meta.url).href);
const U = await import(new URL("../src/umriss.js", import.meta.url).href);
const G = await import(new URL("../src/gaerten.js", import.meta.url).href);
const L = await import(new URL("./luftbild-kuenstlich.mjs", import.meta.url).href);

let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };
const etwa = (a, soll, spiel) => Number.isFinite(a) && Math.abs(a - soll) <= spiel;
async function teil(name, ablauf) {
  try {
    await ablauf();
  } catch (fehler) {
    pruefe(`${name}: läuft ohne Absturz durch`, false, String((fehler && fehler.stack) || fehler).split("\n").slice(0, 3).join(" "));
  }
}

// -------------------------------------------------------------------------
// Kleine Helfer
// -------------------------------------------------------------------------
proj4.defs("EPSG:25832", "+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs");
const oertlich = (p) => { const [o, n] = proj4("EPSG:4326", "EPSG:25832", p); return [o - N.OST0, n - N.NORD0]; };
const utm = ([x, y]) => [N.OST0 + x, N.NORD0 + y];
const rechteck = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(utm);
const abstand = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// Das Grundstück so, wie die App es hat (ein Flurstück mit Umriss), und der
// Ausschnitt, den analysebild.js dafür holt (Flurstück + 15 m, auf dem
// 0,15-m-Gitter).
const PARCELS = [{ id: "test-1", ring25832: N.GRUNDSTUECK_RING }];
const RAHMEN = A.rahmenFuerBild(PARCELS);
const FARBE = A.bildAdresse(RAHMEN, A.EBENE_FARBE, { dienst: N.DIENST });
const INFRAROT = A.bildAdresse(RAHMEN, A.EBENE_INFRAROT, { dienst: N.DIENST });
const KACHELN = A.kachelnImRahmen(RAHMEN);
// Das Haus der Szene (im Kataster, katasterGml des Höhen-Nachbaus) und die
// Garage (nur mit { garage: true })
const h = N.SZENE.haus;
const HAUS = rechteck(h.x0, h.y0, h.x0 + h.breite, h.y0 + h.tiefe);
const GARAGE = rechteck(N.GARAGE.x0, N.GARAGE.y0, N.GARAGE.x1, N.GARAGE.y1);
const alsPlan = (ring, typ, id) => ({ id, typ, art: "flaeche", coords: ring.map(M.nachLngLat) });

// Ein Bild der Antwort lesen – wie im Browser (der PNG-Leser von hoehen.js).
const liesBild = async (antwort) => H.leseBild(new Uint8Array(antwort.body));
// Eine GetMap-Adresse für einen beliebigen Ausschnitt.
const getMap = (ebene, bbox, breite, hoehe, { version = "1.1.1", format = "image/png", srs = "EPSG:25832" } = {}) =>
  `${N.DIENST}?SERVICE=WMS&VERSION=${version}&REQUEST=GetMap&LAYERS=${ebene}&STYLES=&${version === "1.3.0" ? "CRS" : "SRS"}=${srs}&BBOX=${bbox.join(",")}&WIDTH=${breite}&HEIGHT=${hoehe}&FORMAT=${format}&TRANSPARENT=TRUE`;
// Ein Rahmen auf dem Gitter aus örtlichen Metern (Vielfache von 0,15 m sind
// hier alle Ränder: 451000 und 5744500 sind es)
const rahmenOertlich = (x0, y0, x1, y1) => A.rahmenAusSchritten({ west: Math.round((N.OST0 + x0) / 0.15), sued: Math.round((N.NORD0 + y0) / 0.15), ost: Math.round((N.OST0 + x1) / 0.15), nord: Math.round((N.NORD0 + y1) / 0.15) });

// Was mehrere Teile brauchen
let GITTER = null; // die Höhen aus dem Höhen-Nachbau
let SOMMER = null; // Farb- und Infrarotbild der App im Sommer (gelesen)

// -------------------------------------------------------------------------
// 1. Was der Nachbau anbietet – und wo die Szene liegt
// -------------------------------------------------------------------------
await teil("Teil 1 (Angebot und Lage)", async () => {
  const funktionen = ["baueAntwort", "imTeil", "luftbildNachbau"];
  const werte = ["ARTEN", "BETRIEBSARTEN", "BODEN", "BREITE", "DIENST", "EBENE_FARBE", "EBENE_INFO", "EBENE_INFRAROT", "ERWARTET", "FLUG", "GARAGE", "GRUNDSTUECK_RING", "KACHEL_OST", "KACHEL_WEST", "MAX_BILDPUNKTE", "MAX_GITTER", "MUSTER", "NORD0", "OST0", "STREIFEN", "SZENE", "TIEFE", "VERZOEGERUNG_MS"];
  pruefe("Der Nachbau bietet genau diese Funktionen und Werte an", funktionen.every((n) => typeof N[n] === "function") && gleich(Object.keys(N).sort(), [...funktionen, ...werte].sort()), Object.keys(N).sort().join(", "));
  const main = fs.readFileSync(new URL("../src/main.js", import.meta.url), "utf-8");
  pruefe("Adresse wie DOP_INFO_URL in main.js (wms_nw_dop), Muster wie im Bauplan (2.6), die Ebenen wie in analysebild.js", N.DIENST === "https://www.wms.nrw.de/geobasis/wms_nw_dop" && main.includes(`const DOP_INFO_URL = "${N.DIENST}";`) && N.MUSTER === "**/www.wms.nrw.de/geobasis/wms_nw_dop**" && N.EBENE_FARBE === A.EBENE_FARBE && N.EBENE_INFRAROT === A.EBENE_INFRAROT && N.EBENE_INFO === A.EBENE_INFO);
  pruefe("Betriebsarten wie im Bauplan: sommer, winter, ohne-datum, gemischt, ohne-cir, versatz, fehler, aus, langsam; Arten farbe, infrarot, flugdatum, weiter", gleich(N.BETRIEBSARTEN, ["sommer", "winter", "ohne-datum", "gemischt", "ohne-cir", "versatz", "fehler", "aus", "langsam"]) && gleich(N.ARTEN, ["farbe", "infrarot", "flugdatum", "weiter"]));
  pruefe("… Flugdaten: Sommer 18.06.2025, Winter 05.03.2026 (wie im Test „zeichnen“); „langsam“ wartet 3 s – unter der Zeitgrenze fürs Flugdatum (5 s) und für Bilder (20 s)", gleich(N.FLUG, { sommer: "2025-06-18", winter: "2026-03-05" }) && N.VERZOEGERUNG_MS === 3000 && N.VERZOEGERUNG_MS < A.WARTEZEIT_INFO_MS && N.VERZOEGERUNG_MS < A.WARTEZEIT_MS && fs.readFileSync(new URL("./zeichnen.test.cjs", import.meta.url), "utf-8").includes("LUFTBILD_INFO('05.03.2026')"));
  pruefe("Grundstück und Szene sind die des Höhen-Nachbaus (dieselben Objekte: 40 m × 30 m bei Ost 451000 / Nord 5744500)", N.OST0 === HN.OST0 && N.NORD0 === HN.NORD0 && N.BREITE === HN.BREITE && N.TIEFE === HN.TIEFE && N.GRUNDSTUECK_RING === HN.GRUNDSTUECK_RING && N.SZENE === HN.SZENE && N.GARAGE === HN.GARAGE);
  // Der Boden: genau der des Falls „testgarten“ im Generator
  const sz = L.szene("testgarten");
  const stuecke = sz.boden.slice(1); // Nr. 0 ist der Rasen überall
  const passt = stuecke.length === Object.keys(N.BODEN).length && stuecke.every((st) => {
    const b = N.BODEN[st.name];
    return b && b.stoff === st.stoff && b.typ === st.typ && st.ringe.length === 1 && gleich(st.ringe[0], rechteck(...b.rechteck));
  });
  pruefe("Der Boden (BODEN) ist Stück für Stück der des Falls „testgarten“ im Generator – Name, Stoff, Typ und Rechteck", passt && sz.boden[0].stoff === "rasen", stuecke.map((st) => `${st.name}/${st.stoff}`).join(", "));
  // (C12) Der Pflanzstreifen: nur mit { streifen: true }
  const mitStreifen = L.szene("testgarten", { streifen: true }).boden.slice(1);
  const dazu = mitStreifen.slice(stuecke.length);
  pruefe("Der Pflanzstreifen (STREIFEN) ist der des Generators – nur mit { streifen: true }: kahle Erde (beeterde) in seinem Umriss, am Ostende Bodendecker wie Rasen; beides nicht vorzuschlagen, der übrige Boden bleibt", gleich(N.STREIFEN, L.STREIFEN) && gleich(mitStreifen.slice(0, stuecke.length), stuecke) && gleich(dazu.map((st) => [st.stoff, st.typ]), [["beeterde", null], ["rasen", null]]) && gleich(dazu[0].ringe[0], N.STREIFEN.ring.map(utm)) && gleich(dazu[1].ringe[0], rechteck(...N.STREIFEN.gruen)), dazu.map((st) => `${st.name}/${st.stoff}`).join(", "));
  pruefe("… eingefroren: Boden, Pflanzstreifen, Flugdaten und ERWARTET lassen sich nicht verändern", Object.isFrozen(N.BODEN) && Object.isFrozen(N.BODEN.weg.rechteck) && Object.isFrozen(N.STREIFEN) && Object.isFrozen(N.STREIFEN.ring[0]) && Object.isFrozen(N.FLUG) && Object.isFrozen(N.ERWARTET) && Object.isFrozen(N.ERWARTET.sommer[0]));
  pruefe("imTeil: der Weg, der Kies, der Rasen (nicht im Haus, in keinem Stück, im Grundstück); ein unbekannter Teil ist ein Fehler", N.imTeil([20, 15], "weg") && N.imTeil([35, 4], "kies") && N.imTeil([20, 5], "rasen") && !N.imTeil([10, 20], "rasen") && !N.imTeil([20, 15], "rasen") && !N.imTeil([-1, 5], "rasen") && N.imTeil([10, 9], "rasen") && !N.imTeil([10, 9], "rasen", { garage: true }) && (() => { try { N.imTeil([0, 0], "teich"); return false; } catch { return true; } })());
  pruefe("Der Ausschnitt der App: 468 × 401 Bildpunkte (Beleg im Bauplan, Festlegung A), zwei Luftbild-Kacheln (450_5744 im Westen, 451_5744)", RAHMEN.breite === 468 && RAHMEN.hoehe === 401 && gleich(KACHELN.map((k) => k.kachel), [N.KACHEL_WEST, N.KACHEL_OST]) && A.bboxText(RAHMEN) === "450984.90,5744484.90,451055.10,5744545.05");
});

// -------------------------------------------------------------------------
// 2. Farb- und Infrarotbild, wie analysebild.js sie anfragt
// -------------------------------------------------------------------------
await teil("Teil 2 (Farb- und Infrarotbild)", async () => {
  const f = await N.baueAntwort(FARBE);
  const i = await N.baueAntwort(INFRAROT);
  pruefe("GetMap Farbbild und Infrarotbild: Status 200, PNG, für den Browser freigegeben (CORS), sofort", [f, i].every((a) => a.status === 200 && a.contentType === "image/png" && a.headers["access-control-allow-origin"] === "*" && a.warten === 0 && Buffer.isBuffer(a.body)) && f.art === "farbe" && i.art === "infrarot");
  const rgb = await liesBild(f), cir = await liesBild(i);
  SOMMER = { rgb, cir };
  pruefe("… mit dem PNG-Leser der App gelesen: genau so groß wie angefragt (468 × 401), überall deckend", rgb.breite === 468 && rgb.hoehe === 401 && cir.breite === 468 && cir.hoehe === 401 && rgb.rgba.every((v, k) => k % 4 !== 3 || v === 255));
  const erwartet = L.bilder(L.szene("testgarten"), RAHMEN);
  pruefe("… Bildpunkt für Bildpunkt das Bild des Generators (Fall „testgarten“) – Farbe und Infrarot", gleich(Array.from(rgb.rgba), Array.from(erwartet.rgb.rgba)) && gleich(Array.from(cir.rgba), Array.from(erwartet.cir.rgba)));
  let gleichRot = true;
  for (let k = 0; k < rgb.rgba.length; k += 4) if (cir.rgba[k + 1] !== rgb.rgba[k] || cir.rgba[k + 2] !== rgb.rgba[k + 1]) { gleichRot = false; break; }
  const d = A.deckenSich(rgb, cir);
  pruefe("Das Infrarotbild ist bitgleich: Grün = Rot und Blau = Grün des Farbbilds – deckenSich: ja (Anteil 1)", gleichRot && d.decken && d.anteil === 1, JSON.stringify(d));
  // Der Rasen ist im Infrarotbild hell (Nahes Infrarot), der Pool dunkel
  const bei = (bild, [x, y], kanal) => { const [px, py] = [(N.OST0 + x - RAHMEN.west) / 0.15, (RAHMEN.nord - N.NORD0 - y) / 0.15].map(Math.floor); return bild.rgba[4 * (py * bild.breite + px) + kanal]; };
  const ndvi = (p) => { const nir = bei(cir, p, 0), rot = bei(rgb, p, 0); return (nir - rot) / (nir + rot); };
  pruefe("… Rasen mit viel Nahem Infrarot (NDVI über 0,3), Pool ohne (unter −0,3), Pflaster dazwischen", ndvi([20, 5]) > 0.3 && ndvi([32, 26]) < -0.3 && Math.abs(ndvi([9, 15])) < 0.1, [ndvi([20, 5]), ndvi([32, 26]), ndvi([9, 15])].map((z) => z.toFixed(2)).join(" / "));
});

// -------------------------------------------------------------------------
// 3. Beliebige BBOX, WIDTH und HEIGHT; überlappende Ausschnitte
// -------------------------------------------------------------------------
await teil("Teil 3 (beliebige Ausschnitte)", async () => {
  // Bezug: ein Ausschnitt auf dem Gitter, 0,15 m je Bildpunkt
  const r = rahmenOertlich(0, 0, 18, 12);
  const genau = await liesBild(await N.baueAntwort(getMap(N.EBENE_FARBE, [r.west, r.sued, r.ost, r.nord].map((z) => z.toFixed(2)), r.breite, r.hoehe)));
  pruefe("Ein Ausschnitt auf dem Gitter (18 m × 12 m, 120 × 80 Bildpunkte): das Bild des Generators für genau diesen Rahmen", genau.breite === 120 && genau.hoehe === 80 && gleich(Array.from(genau.rgba), Array.from(L.bilder(L.szene("testgarten"), r).rgb.rgba)));
  // Ein Drittel der Auflösung (0,45 m je Bildpunkt), WMS 1.3.0 mit CRS. (Bei
  // 0,3 m läge jede Mitte genau auf einer Linie des Gitters – welcher
  // Bildpunkt dann gilt, ist Zufall der Rundung.)
  const r3 = rahmenOertlich(0, 0, 18, 13.5);
  const drittel = await liesBild(await N.baueAntwort(getMap(N.EBENE_INFRAROT, [r3.west, r3.sued, r3.ost, r3.nord], 40, 30, { version: "1.3.0" })));
  const genauCir = L.bilder(L.szene("testgarten"), r3).cir;
  let passt = drittel.breite === 40 && drittel.hoehe === 30 && r3.breite === 120 && r3.hoehe === 90;
  for (let y = 0; y < 30 && passt; y++) for (let x = 0; x < 40; x++) {
    const a = 4 * (y * 40 + x), b = 4 * ((3 * y + 1) * 120 + 3 * x + 1);
    if (drittel.rgba[a] !== genauCir.rgba[b] || drittel.rgba[a + 1] !== genauCir.rgba[b + 1] || drittel.rgba[a + 2] !== genauCir.rgba[b + 2]) { passt = false; break; }
  }
  pruefe("… WMS 1.3.0 (CRS), ein Drittel der Auflösung (40 × 30 Bildpunkte zu 0,45 m): jeder Bildpunkt ist der Bildpunkt des Gitters unter seiner Mitte", passt);
  // Neben dem Gitter: 0,07 m verschoben, 0,1 m je Bildpunkt
  const bbox = [N.OST0 + 2.07, N.NORD0 + 3.07, N.OST0 + 12.07, N.NORD0 + 13.07];
  const fein = await liesBild(await N.baueAntwort(getMap(N.EBENE_FARBE, bbox, 100, 100)));
  const um = rahmenOertlich(2, 3, 12.15, 13.2); // das Gitter um den Ausschnitt
  const quelle = L.bilder(L.szene("testgarten"), um).rgb;
  let passtFein = fein.breite === 100 && fein.hoehe === 100;
  for (let y = 0; y < 100 && passtFein; y++) for (let x = 0; x < 100; x++) {
    const o = bbox[0] + (x + 0.5) * 0.1, n = bbox[3] - (y + 0.5) * 0.1;
    const i = Math.floor(o / 0.15) - um.k.west, j = um.k.nord - 1 - Math.floor(n / 0.15);
    const a = 4 * (y * 100 + x), b = 4 * (j * um.breite + i);
    if (fein.rgba[a] !== quelle.rgba[b] || fein.rgba[a + 1] !== quelle.rgba[b + 1] || fein.rgba[a + 2] !== quelle.rgba[b + 2]) { passtFein = false; break; }
  }
  pruefe("… neben dem Gitter (0,07 m verschoben, 100 × 100 Bildpunkte zu 0,1 m): ebenso – so rechnet ein WMS um", passtFein);
  // Überlappende Ausschnitte: im gemeinsamen Teil Bildpunkt für Bildpunkt gleich
  const ra = rahmenOertlich(0, 0, 20, 15), rb = rahmenOertlich(10, 5, 30, 20);
  const ba = await liesBild(await N.baueAntwort(getMap(N.EBENE_INFRAROT, [ra.west, ra.sued, ra.ost, ra.nord].map((z) => z.toFixed(2)), ra.breite, ra.hoehe)));
  const bb = await liesBild(await N.baueAntwort(getMap(N.EBENE_INFRAROT, [rb.west, rb.sued, rb.ost, rb.nord].map((z) => z.toFixed(2)), rb.breite, rb.hoehe)));
  let gleichImUeberlapp = true, verglichen = 0;
  for (let J = rb.k.sued; J < ra.k.nord; J++) for (let I = rb.k.west; I < ra.k.ost; I++) {
    const pa = 4 * ((ra.k.nord - 1 - J) * ra.breite + (I - ra.k.west)), pb = 4 * ((rb.k.nord - 1 - J) * rb.breite + (I - rb.k.west));
    verglichen++;
    for (let c = 0; c < 4; c++) if (ba.rgba[pa + c] !== bb.rgba[pb + c]) gleichImUeberlapp = false;
  }
  pruefe(`Zwei überlappende Ausschnitte (20 m × 15 m, um 10 m × 5 m versetzt): im gemeinsamen Teil (${verglichen} Bildpunkte) Bildpunkt für Bildpunkt gleich – jede Anfrage sieht dieselbe Szene`, gleichImUeberlapp && verglichen === (ra.k.ost - rb.k.west) * (ra.k.nord - rb.k.sued) && verglichen > 4000);
});

// -------------------------------------------------------------------------
// 4. Das Flugdatum
// -------------------------------------------------------------------------
await teil("Teil 4 (Flugdatum)", async () => {
  const zeichnen = fs.readFileSync(new URL("./zeichnen.test.cjs", import.meta.url), "utf-8");
  const m = zeichnen.match(/const LUFTBILD_INFO = \(datum\) =>\n  '([^']*)' \+\n  `([^`]*)` \+\n  '([^']*)';/);
  const wie = (datum, kachel) => m && m[1] + m[2].replace("${datum}", datum).replace("32451_5744", `32${kachel}`) + m[3];
  const antworten = [];
  for (const k of KACHELN) antworten.push(await N.baueAntwort(A.infoAdresseFuer(N.DIENST, k.punkt)));
  pruefe("GetFeatureInfo auf nw_dop_utm_info (so fragt analysebild.js je Kachel): GML mit Status 200, für den Browser freigegeben", antworten.every((a) => a.art === "flugdatum" && a.status === 200 && /gml/.test(a.contentType) && a.headers["access-control-allow-origin"] === "*"));
  pruefe("… Zeichen für Zeichen wie LUFTBILD_INFO im Test „zeichnen“ (dort nachgelesen) – mit dem Kachelnamen der gefragten Kachel (32450_5744 bzw. 32451_5744)", !!m && antworten[0].body === wie("18.06.2025", "450_5744") && antworten[1].body === wie("18.06.2025", "451_5744"));
  pruefe("… analysebild.js liest daraus das Flugdatum 2025-06-18 – und die Luftbild-Zeile (luftbild.js) dasselbe", antworten.every((a) => A.leseFlugdatum(a.body) === "2025-06-18") && gleich(LB.aktuellesFlugdatum(LB.leseFluege(antworten[1].body)), { jahr: 2025, monat: 6, tag: 18 }));
  const zeile = await N.baueAntwort(LB.infoAdresse(N.DIENST, LB.EBENE_INFO_AKTUELL, [N.OST0 + 20, N.NORD0 + 15]));
  pruefe("… auch die Frage der Luftbild-Zeile (luftbild.js, infoAdresse) beantwortet er – so zeigt die Flächenbilanz dasselbe Flugdatum", zeile.art === "flugdatum" && zeile.body === wie("18.06.2025", "451_5744"));
  const ohneBbox = await N.baueAntwort(`${N.DIENST}?SERVICE=WMS&REQUEST=GetFeatureInfo&QUERY_LAYERS=nw_dop_utm_info&LAYERS=nw_dop_utm_info`);
  pruefe("… ohne Ausschnitt: das Flugdatum unter der Mitte des Grundstücks", ohneBbox.body === wie("18.06.2025", "451_5744"));
});

// -------------------------------------------------------------------------
// 5. Die Betriebsarten
// -------------------------------------------------------------------------
await teil("Teil 5 (Betriebsarten)", async () => {
  const datum = async (modus, k) => A.leseFlugdatum((await N.baueAntwort(A.infoAdresseFuer(N.DIENST, k.punkt), { modus })).body);
  const bild = async (adresse, modus, mehr = {}) => liesBild(await N.baueAntwort(adresse, { modus, ...mehr }));
  // Winter
  const winter = { rgb: await bild(FARBE, "winter"), cir: await bild(INFRAROT, "winter") };
  const gruenAnteil = (b) => { let n = 0; for (let k = 0; k < b.rgb.rgba.length; k += 4) { const nir = b.cir.rgba[k], rot = b.rgb.rgba[k]; if ((nir - rot) / (nir + rot) > 0.25) n++; } return n / (b.rgb.rgba.length / 4); };
  pruefe("winter: Flugdatum 05.03.2026 in beiden Kacheln; das Bild ein Winterbild (weit weniger Bildpunkte mit NDVI über 0,25 als im Sommer), Infrarot bitgleich", (await datum("winter", KACHELN[0])) === "2026-03-05" && (await datum("winter", KACHELN[1])) === "2026-03-05" && gruenAnteil(winter) < 0.2 && gruenAnteil(SOMMER) > 0.5 && A.deckenSich(winter.rgb, winter.cir).decken, `Grün: Winter ${gruenAnteil(winter).toFixed(2)}, Sommer ${gruenAnteil(SOMMER).toFixed(2)}`);
  // ohne Datum
  const ohne = await N.baueAntwort(A.infoAdresseFuer(N.DIENST, KACHELN[1].punkt), { modus: "ohne-datum" });
  pruefe("ohne-datum: die Auskunft ohne Bildflugdatum (sonst gleich) – analysebild.js liest null; die Bilder wie im Sommer", ohne.status === 200 && /<msGMLOutput/.test(ohne.body) && !/Bildflugdatum/.test(ohne.body) && A.leseFlugdatum(ohne.body) === null && gleich(Array.from((await bild(FARBE, "ohne-datum")).rgba), Array.from(SOMMER.rgb.rgba)));
  // gemischt
  const gemischt = await bild(FARBE, "gemischt");
  const spalteOst = Math.ceil((N.OST0 + 0.75 - RAHMEN.west) / 0.15), spalteWest = Math.floor((N.OST0 - 0.75 - RAHMEN.west) / 0.15);
  let ostGleich = true, westAnders = 0, westWinter = true;
  for (let y = 0; y < gemischt.hoehe; y++) for (let x = 0; x < gemischt.breite; x++) {
    const k = 4 * (y * gemischt.breite + x);
    const gleichSommer = gemischt.rgba[k] === SOMMER.rgb.rgba[k] && gemischt.rgba[k + 1] === SOMMER.rgb.rgba[k + 1] && gemischt.rgba[k + 2] === SOMMER.rgb.rgba[k + 2];
    if (x >= spalteOst && !gleichSommer) ostGleich = false;
    if (x <= spalteWest) { if (!gleichSommer) westAnders++; if (gemischt.rgba[k] !== winter.rgb.rgba[k] || gemischt.rgba[k + 1] !== winter.rgb.rgba[k + 1]) westWinter = false; }
  }
  pruefe("gemischt: Kachel 450_5744 im Winter (05.03.2026), 451_5744 im Sommer – das Bild östlich von Ost 451000 wie im Sommer, westlich wie im Winter (je 0,75 m Abstand zur Grenze)", (await datum("gemischt", KACHELN[0])) === "2026-03-05" && (await datum("gemischt", KACHELN[1])) === "2025-06-18" && ostGleich && westWinter && westAnders > 0, `${westAnders} Bildpunkte im Westen anders als im Sommer`);
  // ohne Infrarot
  const oc = await N.baueAntwort(INFRAROT, { modus: "ohne-cir" });
  pruefe("ohne-cir: das Infrarotbild kommt als Fehlermeldung mit Status 200 (kein Bild) – das Farbbild und das Flugdatum wie im Sommer", oc.status === 200 && /se_xml/.test(oc.contentType) && /ServiceException/.test(oc.body) && oc.body.includes("nw_dop_cir") && gleich(Array.from((await bild(FARBE, "ohne-cir")).rgba), Array.from(SOMMER.rgb.rgba)) && (await datum("ohne-cir", KACHELN[1])) === "2025-06-18");
  // versetzt
  const vs = await bild(INFRAROT, "versatz");
  const dv = A.deckenSich(SOMMER.rgb, vs);
  pruefe("versatz: das Infrarotbild 0,1 m weiter östlich – deckenSich: nein (Anteil weit unter 98 %), beste Verschiebung 1 Bildpunkt nach Osten; das Farbbild wie im Sommer", !dv.decken && dv.anteil < 0.6 && gleich(dv.versatz, [1, 0]) && dv.anteilVersatz > 0.9 && gleich(Array.from((await bild(FARBE, "versatz")).rgba), Array.from(SOMMER.rgb.rgba)), JSON.stringify(dv));
  // fehler, aus, langsam
  const fe = await N.baueAntwort(FARBE, { modus: "fehler" });
  pruefe("fehler: das Farbbild mit Status 500 – das Infrarotbild und das Flugdatum kommen", fe.status === 500 && fe.art === "farbe" && (await N.baueAntwort(INFRAROT, { modus: "fehler" })).status === 200 && (await datum("fehler", KACHELN[1])) === "2025-06-18");
  const aus = await Promise.all([FARBE, INFRAROT, A.infoAdresseFuer(N.DIENST, KACHELN[1].punkt)].map((a) => N.baueAntwort(a, { modus: "aus" })));
  pruefe("aus: jede Anfrage bricht ab (Farbbild, Infrarotbild, Flugdatum)", aus.every((a) => a.abbrechen === true && !a.body) && gleich(aus.map((a) => a.art), ["farbe", "infrarot", "flugdatum"]));
  const la = await N.baueAntwort(FARBE, { modus: "langsam" });
  pruefe("langsam: dieselbe Antwort, aber erst nach 3 Sekunden (warten)", la.warten === 3000 && la.status === 200 && Buffer.compare(la.body, (await N.baueAntwort(FARBE)).body) === 0 && (await N.baueAntwort(FARBE, { modus: "langsam", verzoegerung: 50 })).warten === 50);
  let wirft = false;
  try { await N.baueAntwort(FARBE, { modus: "kaputt" }); } catch (e) { wirft = /unbekannte Betriebsart/.test(e.message); }
  pruefe("… eine unbekannte Betriebsart ist ein Fehler (beim Antworten und beim Anlegen)", wirft && (() => { try { N.luftbildNachbau({ modus: "kaputt" }); return false; } catch { return true; } })());
  // Die Garage: nur mit { garage: true } im Bild (wie katasterGml({ garage: true }))
  const mitGarage = { rgb: await bild(FARBE, "sommer", { garage: true }), cir: await bild(INFRAROT, "sommer", { garage: true }) };
  const mittelNdvi = (b, [x0, y0, x1, y1]) => { let s = 0, n = 0; for (let y = y0 + 0.5; y < y1; y += 0.5) for (let x = x0 + 0.5; x < x1; x += 0.5) { const px = Math.floor((N.OST0 + x - RAHMEN.west) / 0.15), py = Math.floor((RAHMEN.nord - N.NORD0 - y) / 0.15), k = 4 * (py * b.rgb.breite + px); s += (b.cir.rgba[k] - b.rgb.rgba[k]) / (b.cir.rgba[k] + b.rgb.rgba[k]); n++; } return s / n; };
  const g = [N.GARAGE.x0, N.GARAGE.y0, N.GARAGE.x1, N.GARAGE.y1];
  pruefe("garage: Mit { garage: true } steht auf dem Platz der Garage (x 5–15, y 5–13) ein Flachdach (NDVI unter 0), ohne sie Rasen (über 0,3)", mittelNdvi(mitGarage, g) < 0 && mittelNdvi(SOMMER, g) > 0.3 && A.deckenSich(mitGarage.rgb, mitGarage.cir).decken, `${mittelNdvi(mitGarage, g).toFixed(2)} / ${mittelNdvi(SOMMER, g).toFixed(2)}`);
  // (C12) Der Pflanzstreifen: nur mit { streifen: true } – im Winterbild ist
  // er kahle, graubraune Erde (kein Grün, kaum gefärbt: Sättigung unter
  // 0,25, der Schwelle der Erde-Regel in flaechen.js), wo sonst Rasen ist.
  // Gemessen in der Mitte seiner beiden Arme; überall mehr als 0,75 m neben
  // ihm ist das Bild Bildpunkt für Bildpunkt dasselbe.
  const mitStreifen = { rgb: await bild(FARBE, "winter", { streifen: true }), cir: await bild(INFRAROT, "winter", { streifen: true }) };
  const mittel = (b, [x0, y0, x1, y1]) => { const s = [0, 0, 0]; let n = 0; for (let y = y0 + 0.5; y < y1; y += 0.5) for (let x = x0 + 0.5; x < x1; x += 0.5) { const px = Math.floor((N.OST0 + x - RAHMEN.west) / 0.15), py = Math.floor((RAHMEN.nord - N.NORD0 - y) / 0.15), k = 4 * (py * b.breite + px); for (let c = 0; c < 3; c++) s[c] += b.rgba[k + c]; n++; } return s.map((v) => v / n); };
  const arme = [[5, 2.5, 6.5, 11.5], [7, 0, 16.5, 1.5]];
  const farbe = arme.map((a) => mittel(mitStreifen.rgb, a));
  const saettigung = farbe.map((f) => (Math.max(...f) - Math.min(...f)) / Math.max(...f));
  const imStreifen = (x, y) => (x > 4.25 && x < 7.25 && y < 12.75) || (x > 4.25 && x < 20.75 && y < 2.25);
  let sonstGleich = true, anders = 0;
  for (let y = 0; y < winter.rgb.hoehe; y++) for (let x = 0; x < winter.rgb.breite; x++) {
    const k = 4 * (y * winter.rgb.breite + x);
    if ([0, 1, 2].every((c) => winter.rgb.rgba[k + c] === mitStreifen.rgb.rgba[k + c] && winter.cir.rgba[k + c] === mitStreifen.cir.rgba[k + c])) continue;
    anders++;
    const ox = RAHMEN.west + (x + 0.5) * 0.15 - N.OST0, oy = RAHMEN.nord - (y + 0.5) * 0.15 - N.NORD0;
    if (!(imStreifen(ox, oy) && oy > -0.75)) sonstGleich = false;
  }
  pruefe("streifen: Mit { streifen: true } liegt im Winterbild kahle, graubraune Erde im Pflanzstreifen (NDVI unter 0,05, Sättigung unter 0,25), wo sonst Rasen ist (NDVI über 0,1); daneben ist das Bild dasselbe, das Infrarotbild bitgleich", arme.every((a) => mittelNdvi(mitStreifen, a) < 0.05 && mittelNdvi(winter, a) > 0.1) && saettigung.every((s) => s > 0.05 && s < 0.25) && sonstGleich && anders > 1000 && A.deckenSich(mitStreifen.rgb, mitStreifen.cir).decken, `NDVI ${arme.map((a) => `${mittelNdvi(mitStreifen, a).toFixed(2)} statt ${mittelNdvi(winter, a).toFixed(2)}`).join(", ")}; Sättigung ${saettigung.map((s) => s.toFixed(2)).join(", ")}; ${anders} Bildpunkte anders`);
});

// -------------------------------------------------------------------------
// 6. Was der Nachbau nicht kennt – und fehlerhafte Anfragen
// -------------------------------------------------------------------------
await teil("Teil 6 (weiter und Fehler)", async () => {
  // Die Kartenkachel genau so, wie main.js sie anfragt (DOP_WMS_URL)
  const main = fs.readFileSync(new URL("../src/main.js", import.meta.url), "utf-8");
  const muster = (main.match(/const DOP_WMS_URL =([\s\S]*?);/) || [null, ""])[1];
  const kachel = [...muster.matchAll(/"([^"]*)"/g)].map((x) => x[1]).join("").replace("{bbox-epsg-3857}", "835000,6780000,835200,6780200");
  const weiter = await Promise.all([
    kachel,
    `${N.DIENST}?SERVICE=WMS&REQUEST=GetCapabilities`,
    getMap(N.EBENE_FARBE, [451000, 5744500, 451010, 5744510], 50, 50, { format: "image/jpeg" }),
    getMap(N.EBENE_FARBE, [835000, 6780000, 835200, 6780200], 256, 256, { srs: "EPSG:3857" }),
    getMap("nw_dop_nir", [451000, 5744500, 451010, 5744510], 50, 50),
    `${N.DIENST}?SERVICE=WMS&REQUEST=GetFeatureInfo&QUERY_LAYERS=nw_dop_rgb&BBOX=451000,5744500,451010,5744510&WIDTH=10&HEIGHT=10&I=5&J=5&CRS=EPSG:25832`,
  ].map((a) => N.baueAntwort(a)));
  pruefe("Weiter (nicht beantwortet): die Kartenkachel aus main.js (EPSG:3857, JPEG), GetCapabilities, Farbbild als JPEG oder in EPSG:3857, eine fremde Ebene, Auskunft einer anderen Ebene", kachel.includes("FORMAT=image/jpeg") && kachel.includes("CRS=EPSG:3857") && weiter.every((a) => a.art === "weiter" && a.weiter === true && !a.body));
  pruefe("… auch in der Betriebsart „aus“ geht die Kartenkachel weiter (an die Regel des Tests)", (await N.baueAntwort(kachel, { modus: "aus" })).weiter === true);
  const fehler = await Promise.all([
    getMap(N.EBENE_FARBE, [451010, 5744500, 451000, 5744510], 50, 50),
    getMap(N.EBENE_FARBE, ["a", 5744500, 451010, 5744510], 50, 50),
    getMap(N.EBENE_FARBE, [451000, 5744500, 451010, 5744510], 6000, 50),
    getMap(N.EBENE_FARBE, [451000, 5744500, 451010, 5744510], 0, 50),
    getMap(N.EBENE_FARBE, [450000, 5744000, 450200, 5744200], 400, 400),
  ].map((a) => N.baueAntwort(a)));
  pruefe("Fehlerhafte Anfragen bekommen eine Fehlermeldung (Status 200, XML) statt eines Bilds: BBOX verdreht oder keine Zahl, Bild zu groß (6000) oder leer, Ausschnitt zu groß zum Zeichnen (200 m × 200 m)", fehler.every((a) => a.status === 200 && /se_xml/.test(a.contentType) && /ServiceException/.test(a.body)) && /BBOX/.test(fehler[0].body) && /Image size/.test(fehler[2].body) && /zu groß zum Zeichnen/.test(fehler[4].body), fehler.map((a) => (a.body.match(/\n(.*)\n<\/ServiceException>/) || [])[1]).join(" | "));
});

// -------------------------------------------------------------------------
// 7. Zählen und Einhängen
// -------------------------------------------------------------------------
await teil("Teil 7 (Zählen und Einhängen)", async () => {
  const dienst = N.luftbildNachbau();
  await dienst.antwort(FARBE);
  await dienst.antwort(INFRAROT);
  await dienst.antwort(A.infoAdresseFuer(N.DIENST, KACHELN[0].punkt));
  dienst.modus = "aus";
  await dienst.antwort(FARBE);
  await dienst.antwort(`${N.DIENST}?SERVICE=WMS&REQUEST=GetCapabilities`);
  pruefe("Zählen: 5 Anfragen – je Art, mit Betriebsart, Ebene, Ausschnitt, Bildgröße, abgebrochen und weitergereicht", dienst.anfragen === 5 && dienst.zahl("farbe") === 2 && dienst.zahl("infrarot") === 1 && dienst.zahl("flugdatum") === 1 && dienst.zahl("weiter") === 1 && gleich(dienst.liste.map((a) => a.modus), ["sommer", "sommer", "sommer", "aus", "aus"]) && dienst.liste[0].ebene === "nw_dop_rgb" && dienst.liste[0].bbox === "450984.90,5744484.90,451055.10,5744545.05" && dienst.liste[0].breite === 468 && dienst.liste[0].hoehe === 401 && dienst.liste[2].ebene === "nw_dop_utm_info" && dienst.liste[3].abgebrochen === true && dienst.liste[4].weiter === true, JSON.stringify(dienst.liste.map((a) => [a.art, a.modus, a.abgebrochen, a.weiter])));
  // Einhängen in eine Seite – nachgestellt: page.route(muster, handler); die
  // „route“ hat request().url(), fulfill(), abort() und fallback().
  const regeln = [];
  const seite = { route: async (muster, handler) => { regeln.push({ muster, handler }); } };
  const d = N.luftbildNachbau();
  d.verzoegerung = 40;
  await d.anbinden(seite);
  const anfrage = async (adresse, { scheitert = false } = {}) => {
    const erlebt = { url: adresse };
    const route = {
      request: () => ({ url: () => adresse }),
      fulfill: async (antwort) => { if (scheitert) throw new Error("Target page, context or browser has been closed"); erlebt.fulfill = antwort; },
      abort: async () => { erlebt.abort = true; },
      fallback: async () => { erlebt.fallback = true; },
    };
    const t0 = Date.now();
    await regeln[0].handler(route);
    erlebt.ms = Date.now() - t0;
    return erlebt;
  };
  const e1 = await anfrage(FARBE);
  pruefe("Einhängen: genau eine Regel mit dem Muster; ein GetMap wird mit dem Bild beantwortet (Status, Inhaltstyp, CORS, Inhalt)", regeln.length === 1 && regeln[0].muster === N.MUSTER && e1.fulfill && e1.fulfill.status === 200 && e1.fulfill.contentType === "image/png" && e1.fulfill.headers["access-control-allow-origin"] === "*" && Buffer.compare(e1.fulfill.body, (await N.baueAntwort(FARBE)).body) === 0 && !e1.abort && !e1.fallback);
  const e2 = await anfrage(`${N.DIENST}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=nw_dop_rgb&STYLES=&CRS=EPSG:3857&BBOX=835000,6780000,835200,6780200&WIDTH=256&HEIGHT=256&FORMAT=image/jpeg`);
  pruefe("… eine Kartenkachel geht mit route.fallback() an die vorher angelegte Regel des Tests (weder beantwortet noch abgebrochen)", e2.fallback === true && !e2.fulfill && !e2.abort);
  d.modus = "aus";
  const e3 = await anfrage(INFRAROT);
  d.modus = "langsam";
  const e4 = await anfrage(A.infoAdresseFuer(N.DIENST, KACHELN[1].punkt));
  pruefe("… „aus“: die Anfrage bricht ab; „langsam“: die Antwort kommt erst nach der Wartezeit", e3.abort === true && !e3.fulfill && e4.fulfill && e4.ms >= d.verzoegerung - 5 && /Bildflugdatum>18\.06\.2025</.test(e4.fulfill.body), `${e4.ms} ms`);
  let wirft = false;
  d.modus = "sommer";
  try { await anfrage(FARBE, { scheitert: true }); } catch { wirft = true; }
  pruefe("… ist die Seite inzwischen zu, geht das still vorbei (kein Fehler im Test)", !wirft && d.fehler.length === 0);
  d.modus = "kaputt";
  const e5 = await anfrage(FARBE);
  pruefe("… ein Fehler im Nachbau selbst (unbekannte Betriebsart): Die Anfrage bricht ab statt zu hängen, der Fehler steht in dienst.fehler", e5.abort === true && !e5.fulfill && d.fehler.length === 1 && /unbekannte Betriebsart/.test(d.fehler[0]));
  // holen (Node, wie fetch)
  const n = N.luftbildNachbau();
  const antwort = await n.holen(FARBE);
  let fallbackFehler = null;
  try { await n.holen(e2.url); } catch (e) { fallbackFehler = e; }
  const abbruch = new AbortController();
  n.modus = "langsam";
  n.verzoegerung = 5000;
  const t0 = Date.now();
  setTimeout(() => abbruch.abort(), 30);
  let abgebrochen = false;
  try { await n.holen(FARBE, { signal: abbruch.signal }); } catch (e) { abgebrochen = e.name === "AbortError"; }
  pruefe("holen (für Node): eine Response wie von fetch (Status, Inhaltstyp); Weitergereichtes scheitert wie eine gesperrte Anfrage („Failed to fetch“); ein Abbruch beendet auch das Warten", antwort.status === 200 && antwort.headers.get("content-type") === "image/png" && (await antwort.arrayBuffer()).byteLength > 100000 && fallbackFehler instanceof TypeError && /Failed to fetch/.test(fallbackFehler.message) && abgebrochen && Date.now() - t0 < 2000, `${Date.now() - t0} ms`);
  // Das Muster – so liest Playwright es („**“ beliebige Zeichen, „*“ beliebige außer „/“)
  const alsRegel = (m) => new RegExp("^" + m.split("**").map((stueck) => stueck.split("*").map((s) => s.replace(/[.+?^${}()|[\]\\/]/g, "\\$&")).join("[^/]*")).join(".*") + "$");
  const regel = alsRegel(N.MUSTER);
  const andere = ["https://www.wms.nrw.de/geobasis/wms_nw_hist_dop?SERVICE=WMS&REQUEST=GetMap&LAYERS=nw_hist_dop_2024", "https://www.wms.nrw.de/geobasis/wms_nw_ndom?SERVICE=WMS&REQUEST=GetMap&LAYERS=nw_ndom", "https://www.wfs.nrw.de/geobasis/wfs_nw_alkis_vereinfacht?SERVICE=WFS", HN.DIENST + "?REQUEST=GetFeatureInfo"];
  pruefe("… das Muster trifft die Anfragen von analysebild.js (Farbbild, Infrarotbild, Flugdatum) und die Kartenkacheln, aber nicht Archiv, Höhenmodell und Kataster", [FARBE, INFRAROT, A.infoAdresseFuer(N.DIENST, KACHELN[0].punkt), e2.url].every((u) => regel.test(u)) && andere.every((u) => !regel.test(u)) && !alsRegel(HN.MUSTER).test(FARBE));
});

// -------------------------------------------------------------------------
// 8. Die ganze Kette wie in der App
// -------------------------------------------------------------------------
// ladeAnalysebild über den Nachbau, ladeHoehen über den Höhen-Nachbau, das
// Haus aus dem Kataster – dann rechnen wie die App (Teil B nach „Automatisch
// erfassen“ im Garten mit dem Haus; was im Plan schon eingezeichnet ist,
// geht mit: bekanntAusPlan, wie in editor.js).
async function kette(dienst, { gebaeude = [HAUS], plan = [alsPlan(HAUS, "haus", "haus")], erledigt = [], wartezeit } = {}) {
  if (!GITTER) GITTER = await H.ladeHoehen(PARCELS, { dienst: HN.DIENST, holen: HN.hoehenNachbau().holen });
  const bild = await A.ladeAnalysebild(PARCELS, { dienst: N.DIENST, holen: dienst.holen, ...(wartezeit ? { wartezeit } : {}) });
  const raster = A.analyseRaster(bild, { gitter: GITTER, grundstueck: [N.GRUNDSTUECK_RING], gebaeude });
  const erg = F.erkenneFlaechen(raster, { jahreszeit: F.jahreszeitVon(bild.flug.datum), flug: bild.flug, grundstueck: [N.GRUNDSTUECK_RING], gebaeude, bekannt: FV.bekanntAusPlan(plan) });
  const offen = FV.ordne(FV.ausFlaechen(erg, { flug: bild.flug, mitInfrarot: raster.mitInfrarot }), { objekte: plan, erledigt });
  return { bild, raster, erg, offen };
}
// Vergleicht offene Vorschläge mit einer Liste aus ERWARTET. Rückgabe: die
// Abweichungen (leer = alles gleich).
function abweichungen(offen, erwartet) {
  const funde = [];
  if (offen.length !== erwartet.length) funde.push(`${offen.length} statt ${erwartet.length} Vorschläge`);
  erwartet.forEach((e, i) => {
    const v = offen[i];
    if (!v) return;
    const ist = { rang: v.rang, runde: FV.runde(v), typ: v.objekt.typ, merkmale: v.merkmale, titel: FV.titel(v), begruendung: FV.begruendung(v), stand: FV.standAngabe(v) };
    for (const feld of Object.keys(ist)) if (!gleich(ist[feld], e[feld])) funde.push(`Nr. ${i + 1} ${feld}: ${JSON.stringify(ist[feld])} statt ${JSON.stringify(e[feld])}`);
    const ort = oertlich(v.ort);
    if (abstand(ort, e.ort) > 0.3) funde.push(`Nr. ${i + 1} liegt bei ${ort.map((z) => z.toFixed(2))} statt bei ${e.ort}`);
    if (!N.imTeil(ort, e.teil)) funde.push(`Nr. ${i + 1} liegt nicht im Teil „${e.teil}“`);
  });
  return funde;
}
const liste = (offen) => offen.map((v) => `${v.rang} ${FV.titel(v)} R${FV.runde(v)}`).join(" | ");

let SOMMER_KETTE = null;
await teil("Teil 8a (Sommer)", async () => {
  const dienst = N.luftbildNachbau();
  const k = await kette(dienst);
  SOMMER_KETTE = k;
  pruefe("Kette im Sommer: ladeAnalysebild über den Nachbau – 4 Anfragen (Farbbild, Infrarotbild, Flugdatum je Kachel), die Bilder decken sich, ein Flug am 18.06.2025", k.bild.anfragen === 4 && dienst.anfragen === 4 && dienst.zahl("farbe") === 1 && dienst.zahl("infrarot") === 1 && dienst.zahl("flugdatum") === 2 && k.bild.decken.decken && gleich(k.bild.flug, { datum: "2025-06-18", kacheln: [{ kachel: "450_5744", datum: "2025-06-18" }, { kachel: "451_5744", datum: "2025-06-18" }], einheitlich: true }) && k.raster.mitInfrarot && k.raster.mitHoehen);
  pruefe("… erkenneFlaechen ohne Hinweise; dazu die Höhen aus dem Höhen-Nachbau (dieselbe Szene: Haus, Bäume, Hecke, Häuschen)", k.erg.hinweise.length === 0 && GITTER.genau === "fein");
  const funde = abweichungen(k.offen, N.ERWARTET.sommer);
  pruefe("… genau die Liste ERWARTET.sommer: Nummern, Runden, Typen, Merkmale, Titel, Begründungen, Stand und Lage", funde.length === 0, funde.join(" | ") || liste(k.offen));
  pruefe("… jedes Objekt mit Herkunft { quelle: „luftbild“, stand: „2025-06-18“ }; jedes besteht pruefeObjekte; keines im Haus", k.offen.every((v) => gleich(v.objekt.herkunft, { quelle: "luftbild", stand: "2025-06-18" })) && G_pruefe(k.offen.map((v) => FV.alsObjekt(v, v.id))) && k.offen.every((v) => { const [x, y] = oertlich(v.ort); return !(x > h.x0 && x < h.x0 + h.breite && y > h.y0 && y < h.y0 + h.tiefe); }));
  const l1 = FV.ladung(k.offen);
  const rang = (ids, l = k.offen) => ids.map((id) => l.find((v) => v.id === id).rang);
  // (Seit der Prüfung: 7 Rasen-Teile – der Splitter von 1,5 m² kam zum
  // Nachbarteil –, und die Statuszeile ohne „erst“.)
  pruefe("Runde 1: die 7 Rasen-Teile (Nummern 1 bis 7), jedes mindestens 4 m² – „Alle 7 übernehmen“; die Statuszeile „Rasen und Wege: 12 Vorschläge – zählen nach „Stimmt““", l1.runde === 1 && gleich(rang(l1.ids), [1, 2, 3, 4, 5, 6, 7]) && l1.ids.every((id) => M.objektFlaeche(k.offen.find((v) => v.id === id).objekt) >= 4) && FV.KNOEPFE.alle(l1.ids.length) === "Alle 7 übernehmen" && FV.status("start", { gesamt: k.offen.length }) === "Rasen und Wege: 12 Vorschläge – zählen nach „Stimmt“");
  let zustand = { ...FV.neuerZustand(k.bild.flug.datum), offen: k.offen };
  const plan = [alsPlan(HAUS, "haus", "haus")];
  for (const id of l1.ids) { plan.push(FV.alsObjekt(zustand.offen.find((v) => v.id === id), "neu-" + id)); zustand = FV.erledige(zustand, id, "stimmt"); }
  const l2 = FV.ladung(zustand.offen);
  pruefe("… nach „Alle 7 übernehmen“: Runde 2 in Zehnern der Nummern wie in Teil A – zuerst Pool, Stellplatz und Weg (8 bis 10), „Einzeln prüfen · Rasen und Wege 8 von 12“", l2.runde === 2 && gleich(rang(l2.ids), [8, 9, 10]) && gleich(l2.ids.map((id) => k.offen.find((v) => v.id === id).objekt.typ), ["pool", "stellplatz", "weg"]) && FV.status("runde2", { nummer: 8, gesamt: FV.gesamtzahl(zustand.offen) }) === "Einzeln prüfen · Rasen und Wege 8 von 12" && zustand.erledigt.length === 7 && zustand.erledigt.every((e) => e.typ === "rasen" && e.stand === "2025-06-18"));
  for (const id of l2.ids.slice(0, 2)) zustand = FV.erledige(zustand, id, "gibt-es-nicht");
  const weg = l2.ids[2];
  zustand = FV.erledige(zustand, weg, "gibt-es-nicht");
  const l3 = FV.ladung(zustand.offen);
  pruefe("… dann die zwei Terrassen (11 und 12) – die Zahl hinter „von“ bleibt 12", l3.runde === 2 && gleich(rang(l3.ids), [11, 12]) && FV.gesamtzahl(zustand.offen) === 12);
  pruefe("… alle 7 übernommenen Rasen bestehen pruefeObjekte (gaerten.js)", G_pruefe(plan.slice(1)));
  // „Automatisch ergänzen“ danach: der Rasen liegt im Plan – nichts davon kommt doppelt
  const nochmal = await kette(N.luftbildNachbau(), { plan, erledigt: zustand.erledigt });
  pruefe("… „Automatisch ergänzen“ danach: nur noch die zwei Terrassen – der übernommene Rasen liegt im Plan, Pool, Stellplatz und Weg sind verworfen", gleich(nochmal.offen.map((v) => v.objekt.typ), ["terrasse", "terrasse"]), liste(nochmal.offen));
});
function G_pruefe(objekte) {
  const g = G.pruefeObjekte(objekte);
  return g.verworfen === 0 && g.objekte.length === objekte.length;
}

await teil("Teil 8b (Winter)", async () => {
  const k = await kette(N.luftbildNachbau({ modus: "winter" }));
  const funde = abweichungen(k.offen, N.ERWARTET.winter);
  pruefe("Kette im Winter (05.03.2026): genau die Liste ERWARTET.winter – jeder Rasen einzeln („winterbild“), kein Vorschlag in Runde 1", funde.length === 0 && k.offen.every((v) => FV.runde(v) === 2) && FV.ladung(k.offen).runde === 2, funde.join(" | ") || liste(k.offen));
  pruefe("… Herkunft mit dem Flugdatum 2026-03-05; die Rasen mit Sicherheit höchstens 0,55", k.offen.every((v) => v.objekt.herkunft.stand === "2026-03-05") && k.offen.filter((v) => v.objekt.typ === "rasen").every((v) => v.sicherheit <= 0.55));
});

await teil("Teil 8c (ohne Flugdatum)", async () => {
  const k = await kette(N.luftbildNachbau({ modus: "ohne-datum" }));
  const sommer = SOMMER_KETTE.offen;
  const titel = (l) => l.map((v) => FV.titel(v)).sort();
  pruefe("ohne-datum: flug.datum null in beiden Kacheln – dieselben Flächen wie im Sommer (dasselbe Bild), keine mit Stand (nie das Datum der Höhen, Juni 2024)", k.bild.flug.datum === null && k.bild.flug.kacheln.every((x) => x.datum === null) && gleich(titel(k.offen), titel(sommer)) && k.offen.every((v) => gleich(v.objekt.herkunft, { quelle: "luftbild" }) && FV.standAngabe(v) === ""));
  const rasen = k.offen.filter((v) => v.objekt.typ === "rasen");
  // (Seit der Prüfung von C11 sagt ein geteiltes Teil es mit: „Teil einer
  // größeren Rasenfläche – das Flugdatum ist unbekannt, …“.)
  const unbekannt = (v) => (v.merkmale.includes("geteilt") ? "Teil einer größeren Rasenfläche – das Flugdatum ist unbekannt, Rand und Fläche bitte prüfen." : "Grün und flach – das Flugdatum ist unbekannt, Rand und Fläche bitte prüfen.");
  pruefe("… jeder Rasen einzeln (wie im Winterbild: „winterbild“, höchstens 0,55, Runde 2) mit der ehrlichen Begründung „Grün und flach – das Flugdatum ist unbekannt, …“ (ein Teil: „Teil einer größeren Rasenfläche – das Flugdatum ist unbekannt, …“)", rasen.length === 7 && rasen.every((v) => v.merkmale.includes("winterbild") && v.sicherheit <= 0.55 && FV.runde(v) === 2 && FV.begruendung(v) === unbekannt(v)) && FV.ladung(k.offen).runde === 2);
  let z = { ...FV.neuerZustand(k.bild.flug.datum), offen: k.offen };
  for (const v of k.offen) z = FV.erledige(z, v.id, "stimmt");
  pruefe("… ein neuer Zustand ohne Stand; jede Antwort ohne Stand im Eintrag", !("stand" in z) && z.erledigt.length === 12 && z.erledigt.every((e) => !("stand" in e)));
});

await teil("Teil 8d (zwei Flüge)", async () => {
  const k = await kette(N.luftbildNachbau({ modus: "gemischt" }));
  const rasen = k.offen.filter((v) => v.objekt.typ === "rasen");
  // (Prüfung: Vorher machte der Winterflug im westlichen RAND jeden Rasen
  // „gemischt“ – kein „Alle übernehmen“, obwohl das Grundstück ganz im
  // Sommerflug liegt. Jetzt zählt für „einheitlich“ nur, was das Grundstück
  // berührt, und „gemischt“ trägt nur ein Rasen über zwei Flüge.)
  pruefe("gemischt (nur der Rand im Winterflug, das Grundstück ganz im Sommerflug): einheitlich true; kein Rasen „gemischt“, Runde 1 wie im Sommer; Stand Juni 2025", k.bild.flug.einheitlich === true && rasen.length >= 1 && rasen.every((v) => !v.merkmale.includes("gemischt")) && FV.ladung(k.offen).runde === 1 && abweichungen(k.offen, N.ERWARTET.sommer).length === 0 && k.offen.every((v) => v.objekt.herkunft.stand === "2025-06-18"), liste(k.offen));
});

await teil("Teil 8e (ohne Infrarot, versetzt)", async () => {
  for (const [modus, fehlt] of [["ohne-cir", true], ["versatz", false]]) {
    const k = await kette(N.luftbildNachbau({ modus }));
    const rasen = k.offen.filter((v) => v.objekt.typ === "rasen");
    const hinweis = FV.hinweisNachSuche({ hinweise: k.erg.hinweise, flug: k.bild.flug, zahl: k.offen.length, decken: k.bild.decken });
    pruefe(`${modus}: ohne Infrarot gerechnet (${k.bild.decken.grund}) – jeder Rasen „ohne-infrarot“ und einzeln, der Pool ehrlich „ohne Infrarotbild geprüft“; Hinweis „${hinweis}“`, !k.raster.mitInfrarot && k.erg.hinweise.includes("ohne-infrarot") && rasen.length >= 1 && rasen.every((v) => v.merkmale.includes("ohne-infrarot") && FV.runde(v) === 2) && k.offen.filter((v) => v.objekt.typ === "pool").every((v) => FV.begruendung(v).includes("ohne Infrarotbild geprüft")) && hinweis === FV.LEISTE.ohneInfrarot(fehlt), liste(k.offen));
  }
});

await teil("Teil 8f (Dienst gestört, langsam)", async () => {
  for (const modus of ["fehler", "aus"]) {
    const dienst = N.luftbildNachbau({ modus });
    let grund = null;
    try { await kette(dienst); } catch (e) { grund = e.grund; }
    pruefe(`${modus}: ladeAnalysebild meldet „nicht-erreichbar“ – in der Leiste „${FV.LEISTE.nichtErreichbar}“`, grund === "nicht-erreichbar" && (modus !== "aus" || dienst.liste.every((a) => a.abgebrochen)), `${grund}, ${dienst.anfragen} Anfragen`);
  }
  const langsam = N.luftbildNachbau({ modus: "langsam" });
  langsam.verzoegerung = 60;
  const t0 = Date.now();
  const k = await kette(langsam);
  pruefe("langsam: dieselbe Liste ERWARTET.sommer – nur später (Wartezeit hier 60 ms)", abweichungen(k.offen, N.ERWARTET.sommer).length === 0 && Date.now() - t0 >= 55, `${Date.now() - t0} ms`);
  const zuLangsam = N.luftbildNachbau({ modus: "langsam" });
  zuLangsam.verzoegerung = 5000;
  let grund = null;
  const t1 = Date.now();
  try { await kette(zuLangsam, { wartezeit: 50 }); } catch (e) { grund = e.grund; }
  pruefe("… länger als die Zeitgrenze von analysebild.js: „nicht-erreichbar“ – der Nachbau bricht das Warten mit ab (kein Hängen)", grund === "nicht-erreichbar" && Date.now() - t1 < 3000, `${grund}, ${Date.now() - t1} ms`);
});

await teil("Teil 8g (Garage)", async () => {
  // Die neue Garage: im Luftbild und im Kataster, nicht im Höhenmodell (wie
  // katasterGml({ garage: true }) im Höhen-Nachbau)
  const k = await kette(N.luftbildNachbau({ garage: true }), { gebaeude: [HAUS, GARAGE], plan: [alsPlan(HAUS, "haus", "haus"), alsPlan(GARAGE, "garage", "garage")] });
  const inGarage = k.offen.map((v) => {
    const m = U.fuelleRinge(new Uint8Array(k.raster.breite * k.raster.hoehe), k.raster.breite, k.raster.hoehe, [v.objekt.coords.map((p) => k.raster.zuPixel(proj4("EPSG:4326", "EPSG:25832", p)))]);
    let n = 0, drin = 0;
    for (let i = 0; i < m.length; i++) if (m[i]) { n++; if (k.raster.gebaeude[i]) drin++; }
    return drin / n;
  });
  pruefe("garage: Mit der Garage im Luftbild und im Kataster liegt kein Vorschlag in ihr (höchstens 0,5 % in Gebäuden); Pool, Weg, Terrassen und Stellplatz kommen wie im Sommer", inGarage.every((a) => a <= 0.005) && ["pool", "weg", "stellplatz"].every((t) => k.offen.some((v) => v.objekt.typ === t)) && k.offen.filter((v) => v.objekt.typ === "terrasse").length === 2, `${liste(k.offen)}; in Gebäuden: ${inGarage.map((a) => (100 * a).toFixed(1)).join(" ")} %`);
});

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
