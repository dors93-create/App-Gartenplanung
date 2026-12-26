// =========================================================================
// Test des Bausteins src/analysebild.js – ohne Browser, ohne Netz
// -------------------------------------------------------------------------
// Geprüft: die Einstellungen; der Ausschnitt auf dem 0,15-m-Gitter (samt der
// BBOX des Test-Grundstücks aus dem Bauplan) und die Grenze von 400.000
// Bildpunkten; die Anfragen (Bilder, Kacheln, Flugdatum); ob Farb- und
// Infrarotbild übereinanderliegen (bitgleich, 0,1 m versetzt, anderer Flug);
// das Laden mit einem nachgestellten Dienst – auch, wenn etwas schiefgeht
// (Fehlermeldungen, Zeitgrenze, Abbruch vorher: keine Anfrage, Abbruch
// mittendrin); die Ablage je Editor-Sitzung (je Garten einmal, Fehler nicht
// gemerkt, Abbrechen, leere()); das Raster für die Analyse (NDVI und ExG
// der Stoffe, Helligkeit, Schatten, Höhen, Grundstück und Gebäude genau an
// den Bildpunkt-Mitten); das Fenster für den Zauberstab; und der Generator
// der künstlichen Luftbilder selbst (tests/luftbild-kuenstlich.mjs:
// Infrarot bitgleich, dieselbe Szene in verschiedenen Rahmen, dieselben
// Höhen wie im Höhen-Nachbau, Wahrheit, Abwandlungen, Rechenzeit).
// Echte Luftbilder gibt es hier nicht (die Geodienste sperren die
// Arbeitsumgebung) – die Abstimmung an echten Bildern ist ein späterer
// Schritt (C11 im Bauplan).
// Aufruf: npm test (oder node tests/analysebild.test.mjs)
// =========================================================================
import { isDeepStrictEqual as gleich } from "node:util";
import { createRequire } from "node:module";
import { schreibePng } from "./png-schreiben.mjs";
import { bestzeit, einmalZeit } from "./rechenzeit.mjs";

const A = await import(new URL("../src/analysebild.js", import.meta.url).href);
const H = await import(new URL("../src/hoehen.js", import.meta.url).href);
const M = await import(new URL("../src/messen.js", import.meta.url).href);
const L = await import(new URL("./luftbild-kuenstlich.mjs", import.meta.url).href);
const require = createRequire(import.meta.url);
const NB = require("./hoehen-nachbau.cjs");

// Die Adresse des Dienstes – in der App oben in main.js.
const DIENST = "https://www.wms.nrw.de/geobasis/wms_nw_dop";

let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };
const fehlerVon = async (f) => { try { await f(); return null; } catch (e) { return e; } };
const istFehler = (e, grund) => e instanceof A.AnalyseFehler && e.grund === grund;
const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
// Rechenzeit des Prozessors, das Schnellste aus mehreren Läufen – wackelt
// nicht, wenn der Rechner nebenher anderes tut (siehe rechenzeit.mjs).
const zeitMs = (f, laeufe = 5) => { const { ms, ergebnis } = bestzeit(f, laeufe); return { ms, erg: ergebnis }; };
const rund = (z, n = 2) => Number(z.toFixed(n));
const warte = (ms, signal) => new Promise((ja, nein) => {
  if (signal && signal.aborted) return nein(new DOMException("abgebrochen", "AbortError"));
  const uhr = setTimeout(ja, ms);
  if (signal) signal.addEventListener("abort", () => { clearTimeout(uhr); nein(new DOMException("abgebrochen", "AbortError")); }, { once: true });
});

// Das Test-Grundstück (40 m × 30 m, wie im Browser-Test „zeichnen“ und im
// Höhen-Nachbau).
const TEST = [{ id: "DENW-TEST-1", ring25832: NB.GRUNDSTUECK_RING.map((p) => p.slice()) }];
const quadrat = (o, n, b, h = b) => [{ id: `q-${o}-${n}-${b}-${h}`, ring25832: [[o, n], [o + b, n], [o + b, n + h], [o, n + h], [o, n]] }];

// -------------------------------------------------------------------------
// 1. Einstellungen
// -------------------------------------------------------------------------
// (Das Flugdatum wartet seit der Prüfung 15 s wie die Luftbild-Zeile – vorher
// 5 s; siehe entwurf-schritt4/behebung.md, „Flugdatum zweimal geholt“.)
pruefe("Einstellungen wie im Bauplan: Ebenen, 15 cm je Bildpunkt, 15 m Rand, 400.000 Bildpunkte, 20 s / 15 s (Flugdatum wie die Luftbild-Zeile), decken (2, 98 %, ±2), Schatten unter 45",
  A.EBENE_FARBE === "nw_dop_rgb" && A.EBENE_INFRAROT === "nw_dop_cir" && A.EBENE_INFO === "nw_dop_utm_info" && A.BILDPUNKT_CM === 15 && A.BILDPUNKT_M === 0.15 &&
  A.RAND_M === 15 && A.MAX_BILDPUNKTE === 400000 && A.WARTEZEIT_MS === 20000 && A.WARTEZEIT_INFO_MS === 15000 &&
  gleich({ ...A.DECKEN }, { toleranz: 2, anteilMin: 0.98, suche: 2 }) && A.HELL_SCHATTEN === 45);

// -------------------------------------------------------------------------
// 2. Der Ausschnitt
// -------------------------------------------------------------------------
{
  const r = A.rahmenFuerBild(TEST);
  pruefe("Rahmen: Test-Grundstück → BBOX 450984.90,5744484.90,451055.10,5744545.05, 468 × 401 = 187.668 Bildpunkte (Beleg im Bauplan)", A.bboxText(r) === "450984.90,5744484.90,451055.10,5744545.05" && r.breite === 468 && r.hoehe === 401 && r.bildpunkte === 187668, `${A.bboxText(r)}, ${r.breite} × ${r.hoehe}`);
  pruefe("Rahmen: auf dem festen 0,15-m-Gitter (ganze 15-cm-Schritte), Meter = Schritte · 0,15", Object.values(r.k).every(Number.isInteger) && r.west === (r.k.west * 15) / 100 && r.nord === (r.k.nord * 15) / 100 && r.k.west === 3006566 && r.k.nord === 38296967);
  const f = (parcels) => { try { return A.rahmenFuerBild(parcels).bildpunkte; } catch (e) { return e.grund; } };
  pruefe("Grenze: 64 × 64 m geht (393.756 Bildpunkte), 65 × 65 m und 20 × 150 m sind zu groß", f(quadrat(400000, 5750000, 64)) === 393756 && f(quadrat(400000, 5750000, 65)) === "zu-gross" && f(quadrat(400000, 5750000, 20, 150)) === "zu-gross", `${f(quadrat(400000, 5750000, 64))}, ${f(quadrat(400000, 5750000, 65))}, ${f(quadrat(400000, 5750000, 20, 150))}`);
  pruefe("Rahmen: ohne Umriss → „kein-grundstueck“", f([]) === "kein-grundstueck" && f(null) === "kein-grundstueck" && f([{ ring25832: [] }]) === "kein-grundstueck" && f([{ ring25832: [[NaN, 1], [2, NaN]] }]) === "kein-grundstueck" && f([{ ring: [[7.5, 51.5]] }]) === "kein-grundstueck");
  // Nach außen gerundet, nie mehr als einen Schritt zu viel – auch bei
  // Millimetern.
  const genau = A.rahmenFuerBild([{ ring25832: [[450999.9, 5744500], [451000.001, 5744530.0004]] }]);
  pruefe("Rahmen: nach außen, nie mehr als ein Schritt zu viel (450999,90 − 15 m liegt genau auf dem Gitter; 451000,001 nicht)", genau.west === 450984.9 && genau.ost === 451015.05 && genau.nord === 5744545.05, A.bboxText(genau));
  const mitRand = A.rahmenFuerBild(TEST, 5);
  // 5 m Rand: West 450995 → 450994,95, Ost 451045 → 451045,05, Süd 5744495 →
  // 5744494,95, Nord 5744535 liegt genau auf dem Gitter.
  pruefe("Rahmen: der Rand ist eine Option (5 m → 334 × 267 Bildpunkte)", mitRand.breite === 334 && mitRand.hoehe === 267 && mitRand.west === 450994.95 && mitRand.nord === 5744535, `${mitRand.breite} × ${mitRand.hoehe}`);
  pruefe("Rahmen aus Schritten: dieselbe Prüfung der Größe", A.rahmenAusSchritten(r.k).bildpunkte === 187668 && (() => { try { A.rahmenAusSchritten({ west: 0, sued: 0, ost: 700, nord: 700 }); return false; } catch (e) { return istFehler(e, "zu-gross"); } })());
}

// -------------------------------------------------------------------------
// 3. Anfragen
// -------------------------------------------------------------------------
{
  const r = A.rahmenFuerBild(TEST);
  pruefe("Adresse Farbbild: WMS 1.1.1, EPSG:25832, BBOX auf dem Gitter, 468 × 401, PNG mit Durchsichtigkeit",
    A.bildAdresse(r, A.EBENE_FARBE, { dienst: DIENST }) === `${DIENST}?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=nw_dop_rgb&STYLES=&SRS=EPSG:25832&BBOX=450984.90,5744484.90,451055.10,5744545.05&WIDTH=468&HEIGHT=401&FORMAT=image/png&TRANSPARENT=TRUE`);
  pruefe("Adresse Infrarot: gleicher Rahmen, Ebene nw_dop_cir", A.bildAdresse(r, A.EBENE_INFRAROT, { dienst: DIENST }) === A.bildAdresse(r, A.EBENE_FARBE, { dienst: DIENST }).replace("nw_dop_rgb", "nw_dop_cir"));
  let ohne = null;
  try { A.bildAdresse(r, A.EBENE_FARBE, {}); } catch (e) { ohne = e; }
  pruefe("Adresse ohne Dienst: ein Fehler im Programm (kein AnalyseFehler)", !!ohne && !(ohne instanceof A.AnalyseFehler) && /Dienst/.test(ohne.message));
  const k = A.kachelnImRahmen(r);
  pruefe("Kacheln: Das Test-Grundstück berührt 450_5744 und 451_5744; je Kachel die Mitte ihres Teils im Rahmen", gleich(k.map((x) => x.kachel), ["450_5744", "451_5744"]) && Math.abs(k[0].punkt[0] - 450992.45) < 1e-6 && Math.abs(k[1].punkt[0] - 451027.55) < 1e-6 && Math.abs(k[0].punkt[1] - 5744514.975) < 1e-6, JSON.stringify(k));
  const vier = A.kachelnImRahmen(A.rahmenFuerBild(quadrat(401990, 5751990, 20)));
  pruefe("Kacheln: an einer Kachel-Ecke 4, mitten in einer Kachel 1", vier.length === 4 && new Set(vier.map((x) => x.kachel)).size === 4 && A.kachelnImRahmen(A.rahmenFuerBild(quadrat(400100, 5750200, 20))).length === 1);
  const info = A.infoAdresseFuer(DIENST, [451027.55, 5744514.975]);
  pruefe("Flugdatum: GetFeatureInfo auf nw_dop_utm_info an der Mitte der Kachel (wie die Luftbild-Zeile)", info.startsWith(DIENST + "?") && /REQUEST=GetFeatureInfo/.test(info) && /QUERY_LAYERS=nw_dop_utm_info/.test(info) && /I=50&J=50/.test(info) && /BBOX=450977\.5,5744465\.0,451077\.5,5744565\.0/.test(info), info);
}
{
  // Die Auskunft, wie sie der Test „zeichnen“ nachstellt (LUFTBILD_INFO).
  const LUFTBILD_INFO = (datum) =>
    '<?xml version="1.0" encoding="UTF-8"?><msGMLOutput xmlns:gml="http://www.opengis.net/gml"><nw_dop_utm_info_layer><gml:name>DOP Metadaten</gml:name>' +
    `<nw_dop_utm_info_feature><Kachelname>32451_5744</Kachelname><Bildflugdatum>${datum}</Bildflugdatum><Bodenauflösung>0.10</Bodenauflösung></nw_dop_utm_info_feature>` +
    "</nw_dop_utm_info_layer></msGMLOutput>";
  pruefe("Flugdatum lesen: „05.03.2026“ → „2026-03-05“, auch aus der Antwort des Generators", A.leseFlugdatum(LUFTBILD_INFO("05.03.2026")) === "2026-03-05" && A.leseFlugdatum(L.infoAntwort("2025-06-18")) === "2025-06-18" && A.leseFlugdatum(LUFTBILD_INFO("2024-06-25")) === "2024-06-25");
  const zwei = LUFTBILD_INFO("05.03.2026").replace("</nw_dop_utm_info_layer>", "<nw_dop_utm_info_feature><Bildflugdatum>12.06.2026</Bildflugdatum></nw_dop_utm_info_feature></nw_dop_utm_info_layer>");
  pruefe("Flugdatum lesen: zwei Einträge → das jüngere", A.leseFlugdatum(zwei) === "2026-06-12");
  pruefe("Flugdatum lesen: Fehlermeldung, abgeschnittene Antwort, leere, ungültiger Tag (31.02.) und Antwort ohne Datum → null",
    A.leseFlugdatum("<ServiceExceptionReport><ServiceException>Fehler</ServiceException></ServiceExceptionReport>") === null &&
    A.leseFlugdatum(LUFTBILD_INFO("05.03.2026").slice(0, 200)) === null && A.leseFlugdatum("") === null && A.leseFlugdatum(null) === null &&
    A.leseFlugdatum(LUFTBILD_INFO("31.02.2026")) === null && A.leseFlugdatum(L.infoAntwort(null)) === null &&
    A.leseFlugdatum("<html><body><Bildflugdatum>05.03.2026</Bildflugdatum></body></html>") === null);
}

// -------------------------------------------------------------------------
// 4. Liegen Farb- und Infrarotbild genau übereinander?
// -------------------------------------------------------------------------
const TG = L.eingabe("testgarten");
const VERSATZ = L.eingabe("versatz");
{
  const d = A.deckenSich(TG.bild.rgb, TG.bild.cir);
  pruefe("decken: künstliches Bild – Infrarot bitgleich, decken, Anteil 1, Versatz [0, 0]", d.decken === true && d.anteil === 1 && gleich(d.versatz, [0, 0]) && d.grund === null);
  const v = A.deckenSich(VERSATZ.bild.rgb, VERSATZ.bild.cir);
  pruefe("decken: Infrarot 0,1 m nach Osten verschoben – deckt nicht, der Anteil fällt weit unter 98 %; Auskunft: am besten 1 Bildpunkt nach Osten", v.decken === false && v.anteil < 0.6 && v.grund === "abweichung" && gleich(v.versatz, [1, 0]) && v.anteilVersatz > v.anteil, `Anteil ${rund(100 * v.anteil, 1)} %, mit Versatz ${JSON.stringify(v.versatz)} ${rund(100 * v.anteilVersatz, 1)} %`);
  const anders = L.eingabe("andererFlug");
  const w = A.deckenSich(anders.bild.rgb, anders.bild.cir);
  pruefe("decken: Infrarot aus einem anderen Flug (Winter) – deckt nicht", w.decken === false && w.anteil < 0.5, `Anteil ${rund(100 * w.anteil, 1)} %`);
  // Spiel von 2 Werten: erlaubt; 3: nicht mehr.
  const verrauscht = (um) => { const rgba = new Uint8ClampedArray(TG.bild.cir.rgba); for (let k = 0; k < rgba.length; k += 4) { rgba[k + 1] += (k / 4) % 2 ? um : -um; rgba[k + 2] -= (k / 4) % 2 ? um : -um; } return { ...TG.bild.cir, rgba }; };
  pruefe("decken: 2 Werte Spiel (Rundung beim Dienst) decken noch, 3 Werte nicht mehr", A.deckenSich(TG.bild.rgb, verrauscht(2)).decken === true && A.deckenSich(TG.bild.rgb, verrauscht(3)).decken === false);
  const klein = { breite: 10, hoehe: 10, rgba: new Uint8ClampedArray(400).fill(255) };
  const leer = { breite: 10, hoehe: 10, rgba: new Uint8ClampedArray(400) };
  pruefe("decken: ohne Infrarot „kein-infrarot“, andere Größe „groesse“, nichts deckend „keine-daten“", A.deckenSich(TG.bild.rgb, null).grund === "kein-infrarot" && A.deckenSich(TG.bild.rgb, klein).grund === "groesse" && A.deckenSich(leer, leer).grund === "keine-daten" && A.deckenSich(leer, leer).decken === false);
  // Rechenzeit bei der größten erlaubten Bildgröße (632 × 632 = 399.424).
  const N = 632 * 632, f = new Uint8ClampedArray(4 * N), c = new Uint8ClampedArray(4 * N);
  for (let k = 0; k < N; k++) { f[4 * k] = (k * 7) % 251; f[4 * k + 1] = (k * 13) % 241; f[4 * k + 2] = 90; f[4 * k + 3] = 255; c[4 * k] = (k * 3) % 255; c[4 * k + 1] = f[4 * k]; c[4 * k + 2] = f[4 * k + 1]; c[4 * k + 3] = 255; }
  const { ms } = zeitMs(() => A.deckenSich({ breite: 632, hoehe: 632, rgba: f }, { breite: 632, hoehe: 632, rgba: c }));
  pruefe("Rechenzeit: deckenSich für 399.424 Bildpunkte höchstens 30 ms (das Schnellste aus 5)", ms <= 30, `${rund(ms, 1)} ms`);
}

// -------------------------------------------------------------------------
// 5. Laden mit einem nachgestellten Dienst
// -------------------------------------------------------------------------
// Er beantwortet die Anfragen aus den künstlichen Bildern einer Szene:
// GetMap nw_dop_rgb / nw_dop_cir für genau die gefragte BBOX (auf dem
// 0,15-m-Gitter) als PNG, GetFeatureInfo mit dem Flugdatum der Kachel.
// „stoerung“ verändert die Antwort für eine Art (rgb, cir, info):
//   netz (bricht ab), haengt (bis zum Abbruch), status (500), xml
//   (Fehlermeldung mit Status 200), html, klein (Bild falscher Größe),
//   kaputt (abgeschnittenes PNG) oder eine Zahl (so viele ms warten).
// Ohne Infrarot in der Szene: Fehlermeldung mit Status 200.
const bildSpeicher = new Map();
function nachbau(sz, stoerung = {}) {
  const protokoll = [];
  const holen = async (adresse, init = {}) => {
    const q = new URL(adresse).searchParams;
    const art = q.get("REQUEST") === "GetFeatureInfo" ? "info" : q.get("LAYERS") === "nw_dop_cir" ? "cir" : "rgb";
    const eintrag = { art, adresse, signal: init.signal, abgebrochen: false, bytes: 0 };
    protokoll.push(eintrag);
    if (init.signal) init.signal.addEventListener("abort", () => { eintrag.abgebrochen = true; }, { once: true });
    const s = stoerung[art];
    if (s === "netz") throw new TypeError("Failed to fetch");
    if (s === "haengt") return new Promise((_, nein) => init.signal.addEventListener("abort", () => nein(new DOMException("abgebrochen", "AbortError"))));
    if (typeof s === "number") await warte(s, init.signal);
    const antwort = (status, typ, inhalt) => { eintrag.bytes = typeof inhalt === "string" ? new TextEncoder().encode(inhalt).length : inhalt.length; return new Response(inhalt, { status, headers: { "content-type": typ } }); };
    const fehlerXml = "<?xml version='1.0' encoding=\"UTF-8\"?><ServiceExceptionReport version=\"1.1.1\"><ServiceException>msWMSLoadGetMapParams(): Fehler</ServiceException></ServiceExceptionReport>";
    if (s === "status") return antwort(500, "text/html", "Interner Fehler");
    if (s === "xml") return antwort(200, "application/vnd.ogc.se_xml", fehlerXml);
    if (s === "html") return antwort(200, "text/html", "<html><body>Wartung</body></html>");
    if (art === "info") {
      const [w, so, o, n] = q.get("BBOX").split(",").map(Number);
      const punkt = [(w + o) / 2, (so + n) / 2];
      return antwort(200, "application/vnd.ogc.gml", L.infoAntwort(L.flugdatumBei(sz, punkt), A.kachelVon(punkt)));
    }
    const [w, so, o, n] = q.get("BBOX").split(",").map((t) => Math.round((Number(t) * 100) / 15));
    const schluessel = `${sz.name}|${JSON.stringify(sz.abwandlung)}|${w},${so},${o},${n}`;
    if (!bildSpeicher.has(schluessel)) bildSpeicher.set(schluessel, L.bilder(sz, A.rahmenAusSchritten({ west: w, sued: so, ost: o, nord: n })));
    const b = bildSpeicher.get(schluessel);
    if (s === "klein") return antwort(200, "image/png", schreibePng({ breite: 2, hoehe: 2, farbtyp: 6, punkte: new Uint8Array(16).fill(255) }));
    const png = art === "cir" ? b.pngInfrarot : b.pngFarbe;
    if (!png) return antwort(200, "application/vnd.ogc.se_xml", fehlerXml);
    if (s === "kaputt") return antwort(200, "image/png", png.subarray(0, 2000));
    return antwort(200, "image/png", png);
  };
  return { holen, protokoll };
}
const parcelsVon = (e) => e.parcels;
{
  const nb = nachbau(TG.szene);
  const t = performance.now();
  const bild = await A.ladeAnalysebild(TEST, { dienst: DIENST, holen: nb.holen });
  const ms = performance.now() - t;
  pruefe("Laden: genau die Felder des Bauplans (rahmen, rgb, cir, decken, flug, anfragen, bytes)", gleich(Object.keys(bild).sort(), ["anfragen", "bytes", "cir", "decken", "flug", "rahmen", "rgb"]));
  pruefe("Laden: 4 Anfragen (Farbbild, Infrarot, 2 × Flugdatum), alle an den übergebenen Dienst, mit genau den Adressen von bildAdresse", bild.anfragen === 4 && nb.protokoll.map((x) => x.art).join() === "rgb,cir,info,info" && nb.protokoll.every((x) => x.adresse.startsWith(DIENST + "?")) && nb.protokoll[0].adresse === A.bildAdresse(bild.rahmen, A.EBENE_FARBE, { dienst: DIENST }) && nb.protokoll[1].adresse === A.bildAdresse(bild.rahmen, A.EBENE_INFRAROT, { dienst: DIENST }), nb.protokoll.map((x) => x.art).join());
  pruefe("Laden: jede Anfrage mit eigenem Abbruch-Signal; nach dem Laden ist keins abgebrochen", new Set(nb.protokoll.map((x) => x.signal)).size === 4 && nb.protokoll.every((x) => x.signal && !x.abgebrochen));
  pruefe("Laden: Farb- und Infrarotbild Bildpunkt für Bildpunkt wie gezeichnet (PNG verlustfrei gelesen), 468 × 401, deckend", gleich(bild.rgb.rgba, TG.bild.rgb.rgba) && gleich(bild.cir.rgba, TG.bild.cir.rgba) && bild.rgb.breite === 468 && bild.rgb.hoehe === 401);
  pruefe("Laden: decken; Flugdatum der Kachel unter der Mitte, beide Kacheln gleich", bild.decken.decken === true && gleich(bild.flug, { datum: "2025-06-18", kacheln: [{ kachel: "450_5744", datum: "2025-06-18" }, { kachel: "451_5744", datum: "2025-06-18" }], einheitlich: true }), JSON.stringify(bild.flug));
  pruefe("Laden: gezählte Bytes = alles, was kam", bild.bytes === nb.protokoll.reduce((s, x) => s + x.bytes, 0) && bild.bytes > 100000, `${bild.bytes} Bytes (${rund(bild.bytes / 1e6, 2)} MB), ${Math.round(ms)} ms`);
}
for (const [stoerung, ursache] of [["status", "status"], ["xml", "kein-bild"], ["netz", "netz"], ["kaputt", "bild-lesen"], ["klein", "groesse"]]) {
  const nb = nachbau(TG.szene, { cir: stoerung });
  const bild = await A.ladeAnalysebild(TEST, { dienst: DIENST, holen: nb.holen });
  pruefe(`Laden: Infrarot „${stoerung}“ → ohne Infrarot (cir null, decken false „kein-infrarot“, Ursache „${ursache}“), Farbbild und Datum da`, bild.cir === null && bild.decken.decken === false && bild.decken.grund === "kein-infrarot" && bild.decken.ursache === ursache && gleich(bild.rgb.rgba, TG.bild.rgb.rgba) && bild.flug.datum === "2025-06-18", JSON.stringify(bild.decken));
}
for (const [stoerung, ursache] of [["status", "status"], ["xml", "kein-bild"], ["netz", "netz"], ["kaputt", "bild-lesen"], ["klein", "groesse"]]) {
  const nb = nachbau(TG.szene, { rgb: stoerung, cir: "haengt" });
  const t = performance.now();
  const e = await fehlerVon(() => A.ladeAnalysebild(TEST, { dienst: DIENST, holen: nb.holen }));
  const ms = performance.now() - t;
  pruefe(`Laden: Farbbild „${stoerung}“ → „nicht-erreichbar“ (Ursache „${ursache}“); das hängende Infrarotbild wird gleich abgebrochen`, istFehler(e, "nicht-erreichbar") && e.ursache && e.ursache.grund === ursache && nb.protokoll.find((x) => x.art === "cir").abgebrochen && ms < 2000, `${e && e.grund}/${e && e.ursache && e.ursache.grund}, ${Math.round(ms)} ms`);
}
{
  for (const stoerung of ["netz", "html", "status"]) {
    const nb = nachbau(TG.szene, { info: stoerung });
    const bild = await A.ladeAnalysebild(TEST, { dienst: DIENST, holen: nb.holen });
    pruefe(`Laden: Flugdatum „${stoerung}“ → Datum null, Bilder trotzdem`, bild.flug.datum === null && bild.flug.kacheln.every((k) => k.datum === null) && bild.flug.einheitlich === true && bild.decken.decken === true);
  }
  const nb = nachbau(TG.szene, { info: "haengt" });
  const t = performance.now();
  const bild = await A.ladeAnalysebild(TEST, { dienst: DIENST, holen: nb.holen, wartezeitInfo: 150 });
  const ms = performance.now() - t;
  pruefe("Laden: nur das Flugdatum hängt → nach seiner kurzen Zeitgrenze kommen die Bilder ohne Datum (nicht erst nach 20 s)", bild.flug.datum === null && bild.decken.decken === true && ms < 3000 && nb.protokoll.filter((x) => x.art === "info").every((x) => x.abgebrochen), `${Math.round(ms)} ms`);
  const nb2 = nachbau(TG.szene, { rgb: "haengt" });
  const t2 = performance.now();
  const e = await fehlerVon(() => A.ladeAnalysebild(TEST, { dienst: DIENST, holen: nb2.holen, wartezeit: 120 }));
  const ms2 = performance.now() - t2;
  pruefe("Laden: das Farbbild hängt → nach der Zeitgrenze „nicht-erreichbar“ (Zeitgrenze), statt ewig zu warten", istFehler(e, "nicht-erreichbar") && e.ursache.grund === "netz" && /Zeitgrenze/.test(e.ursache.message) && ms2 < 2000, `${Math.round(ms2)} ms`);
}
{
  const nb = nachbau(TG.szene);
  const abbruch = new AbortController();
  abbruch.abort();
  const e = await fehlerVon(() => A.ladeAnalysebild(TEST, { dienst: DIENST, holen: nb.holen, signal: abbruch.signal }));
  pruefe("Abbruch vorher: „abgebrochen“ – und keine einzige Anfrage", istFehler(e, "abgebrochen") && nb.protokoll.length === 0);
  const nb2 = nachbau(TG.szene, { rgb: 3000, cir: 3000, info: 3000 });
  const ab2 = new AbortController();
  const t = performance.now();
  setTimeout(() => ab2.abort(), 40);
  const e2 = await fehlerVon(() => A.ladeAnalysebild(TEST, { dienst: DIENST, holen: nb2.holen, signal: ab2.signal }));
  const ms = performance.now() - t;
  pruefe("Abbruch mittendrin: gleich „abgebrochen“, alle 4 Anfragen abgebrochen", istFehler(e2, "abgebrochen") && nb2.protokoll.length === 4 && nb2.protokoll.every((x) => x.abgebrochen) && ms < 1500, `${Math.round(ms)} ms`);
  const nb3 = nachbau(TG.szene);
  const kein = await fehlerVon(() => A.ladeAnalysebild([], { dienst: DIENST, holen: nb3.holen }));
  const gross = await fehlerVon(() => A.ladeAnalysebild(L.szene("gross").grundstueck.map((r) => ({ ring25832: r })), { dienst: DIENST, holen: nb3.holen }));
  const ohne = await fehlerVon(() => A.ladeAnalysebild(TEST, { holen: nb3.holen }));
  pruefe("Ohne Umriss, zu groß (70 × 70 m) oder ohne Dienst: Fehler, bevor eine Anfrage hinausgeht (ohne Dienst ein Fehler im Programm)", istFehler(kein, "kein-grundstueck") && istFehler(gross, "zu-gross") && !!ohne && !(ohne instanceof A.AnalyseFehler) && nb3.protokoll.length === 0, `${nb3.protokoll.length} Anfragen`);
}
{
  const v = await A.ladeAnalysebild(parcelsVon(VERSATZ), { dienst: DIENST, holen: nachbau(VERSATZ.szene).holen });
  const o = L.eingabe("ohneCir");
  const ohneCir = await A.ladeAnalysebild(parcelsVon(o), { dienst: DIENST, holen: nachbau(o.szene).holen });
  pruefe("Laden: versetztes Infrarot → decken false („abweichung“); Szene ohne Infrarot (Fehlermeldung des Dienstes) → cir null", v.decken.decken === false && v.decken.grund === "abweichung" && !!v.cir && ohneCir.cir === null && ohneCir.decken.grund === "kein-infrarot");
  const kg = L.eingabe("kachelgrenze");
  const k = await A.ladeAnalysebild(parcelsVon(kg), { dienst: DIENST, holen: nachbau(kg.szene).holen });
  pruefe("Laden an der Kachelgrenze: zwei Flüge → einheitlich false; das Datum ist das der Kachel unter der Mitte (Osten)", k.flug.einheitlich === false && k.flug.datum === "2025-06-18" && gleich(k.flug.kacheln, [{ kachel: "450_5745", datum: "2026-03-05" }, { kachel: "451_5745", datum: "2025-06-18" }]), JSON.stringify(k.flug));
}
{
  const nb = nachbau(TG.szene);
  const echt = globalThis.fetch;
  globalThis.fetch = nb.holen;
  try {
    const bild = await A.ladeAnalysebild(TEST, { dienst: DIENST });
    pruefe("Laden: ohne „holen“ über fetch (wie im Browser)", bild.decken.decken === true && nb.protokoll.length === 4);
  } finally {
    globalThis.fetch = echt;
  }
}

// -------------------------------------------------------------------------
// 6. Die Ablage je Editor-Sitzung
// -------------------------------------------------------------------------
// Ein Lader zum Steuern: Jeder Aufruf wartet, bis der Test ihn erfüllt
// oder scheitern lässt; bricht sein Signal ab, scheitert er mit
// „abgebrochen“.
function steuerbarerLader() {
  const aufrufe = [];
  const laden = (parcels, optionen) => new Promise((ja, nein) => {
    const a = { parcels, optionen, ja, nein, signal: optionen.signal };
    aufrufe.push(a);
    if (optionen.signal) optionen.signal.addEventListener("abort", () => nein(new A.AnalyseFehler("abgebrochen", "abgebrochen")), { once: true });
  });
  return { laden, aufrufe };
}
const tick = () => new Promise((ja) => setTimeout(ja, 0));
{
  const s = steuerbarerLader();
  const ablage = A.neueAblage({ laden: s.laden, dienste: { luftbild: DIENST, hoehen: NB.DIENST } });
  const schl = A.schluesselFuer(TEST);
  pruefe("Ablage: Schlüssel aus den Kennungen der Flurstücke, sortiert", schl === "DENW-TEST-1" && A.schluesselFuer([{ id: "b" }, { id: "a" }]) === "a|b" && ablage.vorhanden(schl) === null);
  const p1 = ablage.bild(schl, TEST), p2 = ablage.bild(schl, TEST);
  await tick();
  pruefe("Ablage: zweimal dasselbe gefragt, während es lädt → nur eine Anfrage, mit dem Dienst aus „dienste“", s.aufrufe.length === 1 && s.aufrufe[0].optionen.dienst === DIENST && s.aufrufe[0].parcels === TEST);
  const wert = { erkennbar: 1 };
  s.aufrufe[0].ja(wert);
  const [w1, w2] = await Promise.all([p1, p2]);
  const w3 = await ablage.bild(schl, TEST);
  pruefe("Ablage: beide bekommen dasselbe; danach kommt es sofort aus der Ablage (keine neue Anfrage); vorhanden() sagt es", w1 === wert && w2 === wert && w3 === wert && s.aufrufe.length === 1 && gleich(ablage.vorhanden(schl), { bild: wert, hoehen: null }));
  const p4 = ablage.bild("anderer", quadrat(400100, 5750200, 20));
  await tick();
  s.aufrufe[1].nein(new A.AnalyseFehler("nicht-erreichbar", "weg"));
  const e4 = await fehlerVon(() => p4);
  const p5 = ablage.bild("anderer", quadrat(400100, 5750200, 20));
  await tick();
  pruefe("Ablage: ein anderer Garten fragt neu; ein Fehler wird nicht gemerkt – der nächste Versuch fragt wieder", istFehler(e4, "nicht-erreichbar") && s.aufrufe.length === 3 && ablage.vorhanden("anderer") === null);
  s.aufrufe[2].ja({ zwei: 2 });
  await p5;
  pruefe("Ablage: nach dem zweiten Versuch ist er da", gleich(ablage.vorhanden("anderer"), { bild: { zwei: 2 }, hoehen: null }));
}
{
  const s = steuerbarerLader();
  const ablage = A.neueAblage({ laden: s.laden, dienste: { luftbild: DIENST } });
  const a1 = new AbortController(), a2 = new AbortController();
  const p1 = ablage.bild("g", TEST, { signal: a1.signal }), p2 = ablage.bild("g", TEST, { signal: a2.signal });
  await tick();
  a1.abort();
  const e1 = await fehlerVon(() => p1);
  pruefe("Ablage: bricht einer von zwei Wartenden ab, endet nur sein Warten – die Anfrage läuft weiter", istFehler(e1, "abgebrochen") && !s.aufrufe[0].signal.aborted);
  s.aufrufe[0].ja("bild");
  pruefe("Ablage: … und der andere bekommt das Bild", (await p2) === "bild" && ablage.vorhanden("g").bild === "bild");
  const b1 = new AbortController(), b2 = new AbortController();
  const q1 = ablage.bild("h", TEST, { signal: b1.signal }), q2 = ablage.bild("h", TEST, { signal: b2.signal });
  await tick();
  b1.abort();
  b2.abort();
  const [f1, f2] = [await fehlerVon(() => q1), await fehlerVon(() => q2)];
  const q3 = ablage.bild("h", TEST);
  await tick();
  pruefe("Ablage: brechen alle ab, wird die Anfrage selbst abgebrochen; nichts gemerkt; wer danach fragt, fragt neu (hängt nicht an der abgebrochenen)", istFehler(f1, "abgebrochen") && istFehler(f2, "abgebrochen") && s.aufrufe[1].signal.aborted && ablage.vorhanden("h") === null && s.aufrufe.length === 3 && !s.aufrufe[2].signal.aborted);
  s.aufrufe[2].ja("neu");
  pruefe("Ablage: … und bekommt seine Antwort", (await q3) === "neu");
  const schon = new AbortController();
  schon.abort();
  const e = await fehlerVon(() => ablage.bild("i", TEST, { signal: schon.signal }));
  await tick();
  pruefe("Ablage: mit schon abgebrochenem Signal: „abgebrochen“, keine Anfrage", istFehler(e, "abgebrochen") && s.aufrufe.length === 3);
}
{
  // Kam die Antwort nur halb, gilt sie für alle, die gerade warten – gemerkt
  // wird sie nicht: Der nächste Versuch fragt neu. (Vorher blieb es bis
  // „Schließen“ dabei, obwohl die Leiste zu einem zweiten „Automatisch
  // ergänzen“ rät – Fund der Abnahme von Schritt 4.)
  const FLUG = { datum: "2025-06-18" };
  // Ein Höhengitter um das Test-Grundstück (15 m Rand), überall Boden (0 m)
  // – und dasselbe mit einer Lücke: genau auf dem Grundstück ohne Höhen.
  const rahmen = H.rahmenUm(TEST);
  const HOEHEN = { ...rahmen, zelle: 0.5, genau: "fein", stand: { jahr: 2024 }, werte: new Float32Array(rahmen.spalten * rahmen.zeilen) };
  const imGrund = (k) => { const i = k % rahmen.spalten, j = Math.floor(k / rahmen.spalten); return i >= 30 && i < rahmen.spalten - 30 && j >= 30 && j < rahmen.zeilen - 30; };
  const LUECKE = { ...HOEHEN, werte: HOEHEN.werte.map((v, k) => (imGrund(k) ? NaN : v)) };
  const faelle = [
    ["bild", "ohne Infrarot", { cir: null, flug: FLUG }, { cir: [1], flug: FLUG }],
    ["bild", "ohne Flugdatum", { cir: [1], flug: { datum: null } }, { cir: [1], flug: FLUG }],
    ["hoehen", "nur grobe Klassen", { ...HOEHEN, genau: "grob" }, HOEHEN],
    ["hoehen", "ohne Stand", { ...HOEHEN, stand: null }, HOEHEN],
    ["hoehen", "ohne eine einzige Höhe", { ...HOEHEN, werte: HOEHEN.werte.map(() => NaN) }, HOEHEN],
    // (Fund: Diese Lücke galt als vollständige Antwort – die Suche sagte
    // „nicht erreichbar“, und jeder weitere Versuch bekam dasselbe Bild.)
    ["hoehen", "ohne eine einzige Höhe für das Grundstück (ringsum sind welche da)", LUECKE, HOEHEN],
  ];
  for (const [art, was, halb, ganz] of faelle) {
    const s = steuerbarerLader();
    const ablage = A.neueAblage({ laden: s.laden, ladeHoehen: s.laden, dienste: { luftbild: DIENST, hoehen: NB.DIENST } });
    const p1 = ablage[art]("g", TEST), p2 = ablage[art]("g", TEST);
    await tick();
    const geteilt = s.aufrufe.length === 1;
    s.aufrufe[0].ja(halb);
    const [w1, w2] = [await p1, await p2];
    const nichtGemerkt = ablage.vorhanden("g") === null;
    const p3 = ablage[art]("g", TEST);
    await tick();
    const neuGefragt = s.aufrufe.length === 2;
    if (neuGefragt) s.aufrufe[1].ja(ganz);
    const w3 = await p3;
    const w4 = await ablage[art]("g", TEST);
    pruefe(`Ablage: ${art === "bild" ? "das Luftbild" : "die Höhen"} ${was} – zwei gleichzeitige Aufrufer teilen die eine Anfrage und bekommen, was kam; gemerkt wird es nicht, der nächste Versuch fragt neu; das Vollständige ist dann gemerkt`, geteilt && w1 === halb && w2 === halb && nichtGemerkt && neuGefragt && w3 === ganz && w4 === ganz && s.aufrufe.length === 2 && ablage.vorhanden("g")[art] === ganz, `${s.aufrufe.length} Anfragen`);
  }
  // Strenger als die Suche ist die Ablage nicht: Hat auch nur eine Stelle des
  // Grundstücks eine Höhe, rechnet die Suche damit – dann wird es gemerkt.
  const fastLeer = { ...LUECKE, werte: LUECKE.werte.slice() };
  fastLeer.werte[60 * rahmen.spalten + 70] = 1.5;
  const ablage = A.neueAblage({ ladeHoehen: async () => fastLeer, dienste: { hoehen: NB.DIENST } });
  await ablage.hoehen("g", TEST);
  pruefe("Ablage: die Höhen mit einer großen Lücke, aber einer Höhe auf dem Grundstück – damit rechnet die Suche, also merkt die Ablage sie sich", (ablage.vorhanden("g") || {}).hoehen === fastLeer);
}
{
  const s = steuerbarerLader();
  const ablage = A.neueAblage({ laden: s.laden, dienste: { luftbild: DIENST } });
  const p0 = ablage.bild("fertig", TEST);
  await tick();
  s.aufrufe[0].ja("alt");
  await p0;
  const p = ablage.bild("laeuft", TEST);
  await tick();
  const lauf = s.aufrufe[s.aufrufe.length - 1];
  ablage.leere();
  const e = await fehlerVon(() => p);
  lauf.ja("zu spät");
  await tick();
  pruefe("Ablage: leere() bricht Laufendes ab (Wartende: „abgebrochen“), vergisst alles – auch eine Antwort, die danach noch kommt", istFehler(e, "abgebrochen") && lauf.signal.aborted && ablage.vorhanden("fertig") === null && ablage.vorhanden("laeuft") === null);
}
{
  // Die Höhen: ladeHoehen kennt kein Abbruch-Signal – die Ablage reicht ihm
  // ein „holen“, dessen Anfragen beim Abbruch mit abbrechen.
  const signale = [];
  const basisHolen = (adresse, init) => { signale.push(init.signal); return new Promise((_, nein) => init.signal.addEventListener("abort", () => nein(new DOMException("abgebrochen", "AbortError")))); };
  let optionenVonLadeHoehen = null;
  const ladeHoehen = (parcels, optionen) => { optionenVonLadeHoehen = optionen; const eigeneZeit = new AbortController(); return optionen.holen("https://example.invalid/hoehen", { signal: eigeneZeit.signal }); };
  const ablage = A.neueAblage({ ladeHoehen, dienste: { hoehen: NB.DIENST }, holen: basisHolen });
  const ab = new AbortController();
  const p = ablage.hoehen("g", TEST, { signal: ab.signal });
  await tick();
  ab.abort();
  const e = await fehlerVon(() => p);
  await tick();
  // (Seit der Prüfung meldet die Ablage den Abbruch der Höhen als
  // HoehenFehler „abgebrochen“ – so wie ladeHoehen selbst, siehe unten.)
  pruefe("Ablage Höhen: mit dem Dienst aus „dienste“; beim Abbruch bricht auch die Anfrage ab, die ladeHoehen gestellt hat – Fehler: HoehenFehler „abgebrochen“", optionenVonLadeHoehen.dienst === NB.DIENST && e instanceof H.HoehenFehler && e.grund === "abgebrochen" && signale.length === 1 && signale[0].aborted);
}
{
  // Alles echt zusammen: ladeAnalysebild und ladeHoehen über die Ablage,
  // mit dem Luftbild-Nachbau dieses Tests und dem Höhen-Nachbau.
  const lb = nachbau(TG.szene), hd = NB.hoehenNachbau();
  const holen = (adresse, init) => (adresse.includes("wms_nw_ndom") ? hd.holen(adresse, init) : lb.holen(adresse, init));
  const ablage = A.neueAblage({ dienste: { luftbild: DIENST, hoehen: NB.DIENST }, holen });
  const schl = A.schluesselFuer(TEST);
  const [b1, b2, h1, h2] = await Promise.all([ablage.bild(schl, TEST), ablage.bild(schl, TEST), ablage.hoehen(schl, TEST), ablage.hoehen(schl, TEST)]);
  const da = ablage.vorhanden(schl);
  pruefe("Ablage mit den echten Ladern: Luftbild und Höhen je einmal geholt (4 + 2 Anfragen), beide gemerkt", b1 === b2 && h1 === h2 && b1.decken.decken && h1.genau === "fein" && lb.protokoll.length === 4 && hd.anfragen === 2 && da.bild === b1 && da.hoehen === h1, `${lb.protokoll.length} Luftbild-, ${hd.anfragen} Höhen-Anfragen`);
}

// -------------------------------------------------------------------------
// 7. Das Raster für die Analyse
// -------------------------------------------------------------------------
const rasterVon = (e, extra = {}) => A.analyseRaster(e.bild, { gitter: e.gitter, grundstueck: e.grundstueck, gebaeude: e.gebaeude, ...extra });
// Median eines Rasterwerts in 5 × 5 Bildpunkten um eine Stelle (örtliche
// Meter des Falls) – und ob dort Schatten liegt.
function probe(e, raster, [x, y], feld) {
  const [px, py] = raster.zuPixel([e.szene.bezug[0] + x, e.szene.bezug[1] + y]);
  const werte = [];
  let schatten = 0;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    const k = (Math.floor(py) + dy) * raster.breite + Math.floor(px) + dx;
    werte.push(raster[feld][k]);
    schatten += e.schatten[k];
  }
  return { wert: median(werte), schatten };
}
const TGR = rasterVon(TG);
{
  const r = TGR, N = 468 * 401;
  const typen = { r: Uint8Array, g: Uint8Array, b: Uint8Array, nir: Uint8Array, gruen: Float32Array, hell: Float32Array, schatten: Uint8Array, ueberBoden: Float32Array, imGrund: Uint8Array, gebaeude: Uint8Array, gueltig: Uint8Array };
  pruefe("Raster: Größe und Lage wie der Rahmen, je Bildpunkt die Felder des Bauplans (Typen, Länge)", r.breite === 468 && r.hoehe === 401 && r.bildpunkt === 0.15 && r.west === 450984.9 && r.nord === 5744545.05 && Object.entries(typen).every(([f, T]) => r[f] instanceof T && r[f].length === N) && r.mitInfrarot && r.mitHoehen && r.gruenQuelle === "ndvi" && r.gueltig.every((v) => v === 1));
  const utm = r.zuUtm([10, 20]), zurueck = r.zuPixel(utm);
  pruefe("Raster: zuUtm/zuPixel – Bildpunkt (i, j) ist das Quadrat [i, i+1] × [j, j+1]", Math.abs(utm[0] - (450984.9 + 1.5)) < 1e-9 && Math.abs(utm[1] - (5744545.05 - 3)) < 1e-9 && Math.abs(zurueck[0] - 10) < 1e-9 && Math.abs(zurueck[1] - 20) < 1e-9);
  const soll = (stoff) => L.kennwerte(stoff).ndvi;
  const stellen = [["rasen", [20, 5]], ["pflaster", [9.5, 15.2]], ["asphalt", [2.5, 7]], ["pool", [32, 26]], ["kies", [35.5, 4]]];
  const abw = stellen.map(([stoff, p]) => { const pr = probe(TG, r, p, "gruen"); return { stoff, ist: pr.wert, soll: soll(stoff), schatten: pr.schatten }; });
  pruefe("NDVI der Stoffe (in der Sonne, Median 5 × 5): Rasen, Pflaster, Asphalt, Pool, Kies je höchstens 0,02 neben dem Stoff", abw.every((a) => Math.abs(a.ist - a.soll) <= 0.02 && a.schatten === 0), abw.map((a) => `${a.stoff} ${rund(a.ist, 3)}/${rund(a.soll, 3)}`).join(", "));
  const krone = probe(TG, r, [26, 20], "gruen");
  pruefe("NDVI einer Krone (Sommer) um 0,54", Math.abs(krone.wert - L.kennwerte("krone").ndvi) <= 0.03, rund(krone.wert, 3));
  const schattenRasen = probe(TG, r, [10, 28], "gruen"), schattenHell = probe(TG, r, [10, 28], "hell");
  const k = (x, y) => { const [px, py] = r.zuPixel([TG.szene.bezug[0] + x, TG.szene.bezug[1] + y]); return Math.floor(py) * r.breite + Math.floor(px); };
  pruefe("Schatten: Rasen nördlich des Hauses – dunkel (unter 45), Schatten-Maske 1, NDVI noch positiv (um 0,22); Rasen in der Sonne: 0", schattenHell.wert < 45 && r.schatten[k(10, 28)] === 1 && schattenRasen.wert > 0.15 && schattenRasen.wert < 0.3 && r.schatten[k(20, 5)] === 0, `hell ${rund(schattenHell.wert, 1)}, NDVI ${rund(schattenRasen.wert, 3)}`);
}
{
  const ohne = L.eingabe("testgarten", { infrarot: { fehlt: true } });
  const r = rasterVon(ohne);
  const stellen = [["rasen", [20, 5]], ["pflaster", [9.5, 15.2]], ["asphalt", [2.5, 7]], ["pool", [32, 26]], ["kies", [35.5, 4]]];
  const abw = stellen.map(([stoff, p]) => ({ stoff, ist: probe(ohne, r, p, "gruen").wert, soll: L.kennwerte(stoff).exg }));
  pruefe("ExG ohne Infrarot: nir null, Quelle „exg“; Rasen 0,41 und Pool 0,14 getrennt; jeder Stoff höchstens 0,02 neben dem Stoff", r.nir === null && r.gruenQuelle === "exg" && !r.mitInfrarot && abw.every((a) => Math.abs(a.ist - a.soll) <= 0.02), abw.map((a) => `${a.stoff} ${rund(a.ist, 3)}/${rund(a.soll, 3)}`).join(", "));
  const fam = L.eingabe("ohneCir"), rf = rasterVon(fam);
  const klinker = probe(fam, rf, [1.5, 5], "gruen").wert, holz = probe(fam, rf, [17, 23.5], "gruen").wert;
  pruefe("ExG ohne Infrarot: Klinker (warm, aber nicht grün) um −0,12, Holz um 0", Math.abs(klinker - L.kennwerte("klinker").exg) <= 0.03 && Math.abs(holz - L.kennwerte("holz").exg) <= 0.02, `Klinker ${rund(klinker, 3)}, Holz ${rund(holz, 3)}`);
  const v = rasterVon(VERSATZ);
  pruefe("Versetztes Infrarot: Das Raster rechnet ohne Infrarot (ExG, nir null)", v.mitInfrarot === false && v.nir === null && v.gruenQuelle === "exg");
  const fr = rasterVon(L.eingabe("familie"));
  const pflasterImSchatten = probe(L.eingabe("familie"), fr, [5, 23], "hell");
  pruefe("Schatten: beschattetes Pflaster (Terrasse nördlich des Hauses) bleibt über der Schattengrenze – beschattetes Pflaster ist Pflaster", pflasterImSchatten.schatten > 20 && pflasterImSchatten.wert > A.HELL_SCHATTEN, `hell ${rund(pflasterImSchatten.wert, 1)}`);
}
{
  const r = TGR;
  const hoehe = (x, y) => probe(TG, r, [x, y], "ueberBoden").wert;
  pruefe("Höhen: Dach über 5 m, Rasen unter 0,2 m, Hecke 1 bis 2 m – aus der 0,5-m-Zelle unter der Bildpunkt-Mitte", hoehe(9, 21) > 5 && hoehe(20, 5) < 0.2 && hoehe(39, 13) > 1 && hoehe(39, 13) < 2, `Dach ${rund(hoehe(9, 21))}, Rasen ${rund(hoehe(20, 5))}, Hecke ${rund(hoehe(39, 13))}`);
  // Der Rahmen der Höhen ist auf ganze Meter gerundet (450985 … 451055,
  // 5744485 … 5744545), der des Luftbilds auf 0,15 m: Die äußersten
  // Bildpunkte im Westen, Osten und Süden liegen 2,5 cm außerhalb.
  const spalte = (i) => { let alle = true; for (let j = 0; j < r.hoehe; j++) if (!Number.isNaN(r.ueberBoden[j * r.breite + i])) alle = false; return alle; };
  const zeile = (j) => { let alle = true; for (let i = 0; i < r.breite; i++) if (!Number.isNaN(r.ueberBoden[j * r.breite + i])) alle = false; return alle; };
  let nanSonst = 0;
  for (let j = 0; j < r.hoehe - 1; j++) for (let i = 1; i < r.breite - 1; i++) if (Number.isNaN(r.ueberBoden[j * r.breite + i])) nanSonst++;
  pruefe("Höhen: außerhalb des Höhen-Rahmens NaN (westlichste und östlichste Spalte, südlichste Zeile) – sonst überall ein Wert", spalte(0) && spalte(r.breite - 1) && zeile(r.hoehe - 1) && !zeile(0) && nanSonst === 0, `${nanSonst} NaN innen`);
  const ohneHoehen = A.analyseRaster(TG.bild, { grundstueck: TG.grundstueck });
  pruefe("Höhen: ohne Gitter → mitHoehen false, überall NaN", ohneHoehen.mitHoehen === false && ohneHoehen.ueberBoden.every(Number.isNaN));
}
{
  // Grundstück und Gebäude genau an den Bildpunkt-Mitten – unabhängig
  // nachgerechnet (Punkt im Ring).
  const imRing = (x, y, ring) => { let innen = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) innen = !innen; } return innen; };
  const kontrolle = (e, r) => {
    let falschG = 0, falschH = 0, nG = 0, nH = 0;
    for (let j = 0; j < r.hoehe; j++) for (let i = 0; i < r.breite; i++) {
      const [o, n] = r.zuUtm([i + 0.5, j + 0.5]);
      const g = e.grundstueck.some((ring) => imRing(o, n, ring)), h = e.gebaeude.some((ring) => imRing(o, n, ring));
      if (!!r.imGrund[j * r.breite + i] !== g) falschG++;
      if (!!r.gebaeude[j * r.breite + i] !== h) falschH++;
      nG += g; nH += h;
    }
    return { falschG, falschH, nG, nH };
  };
  const a = kontrolle(TG, TGR);
  pruefe("Masken: Grundstück und Gebäude (Kataster) Bildpunkt für Bildpunkt wie der unabhängige Punkt-im-Ring-Test", a.falschG === 0 && a.falschH === 0 && a.nG > 50000 && a.nH > 4000, JSON.stringify(a));
  const gedreht = L.eingabe("familie", { drehung: 17 });
  const b = kontrolle(gedreht, rasterVon(gedreht));
  pruefe("Masken: auch bei gedrehter Szene (17 Grad, schräge Kanten) genau", b.falschG === 0 && b.falschH === 0 && b.nH > 2000, JSON.stringify(b));
  const alsObjekte = A.analyseRaster(TG.bild, { gitter: TG.gitter, grundstueck: TEST, gebaeude: TG.gebaeude.map((ring) => ({ ring25832: ring, ring: [[8, 51]] })) });
  // Ein Objekt nur mit „ring“ (Länge/Breite oder Meter? – nicht zu
  // erkennen): seit der Prüfung ein deutlicher Fehler statt still nichts.
  let nurRing = null;
  try { A.analyseRaster(TG.bild, { gitter: TG.gitter, grundstueck: [{ ring: TEST[0].ring25832 }] }); } catch (f) { nurRing = f; }
  pruefe("Masken: Flurstücke und Gebäude dürfen auch Objekte mit „ring25832“ sein; ein Objekt nur mit „ring“ ist ein Fehler im Programm (deutlich, nicht still übergangen)", gleich(alsObjekte.imGrund, TGR.imGrund) && gleich(alsObjekte.gebaeude, TGR.gebaeude) && nurRing instanceof Error && !(nurRing instanceof A.AnalyseFehler));
  const { ms } = zeitMs(() => rasterVon(TG));
  pruefe("Rechenzeit: analyseRaster für 187.668 Bildpunkte höchstens 60 ms (das Schnellste aus 5)", ms <= 60, `${rund(ms, 1)} ms`);
}
{
  const r = TGR;
  const mitte = [451020, 5744515];
  const f = A.fenster(r, mitte);
  const [x0, y0] = f.versatz;
  let gleichWerte = true;
  for (const feld of ["r", "nir", "gruen", "hell", "schatten", "ueberBoden", "imGrund", "gebaeude", "gueltig"]) {
    for (let j = 0; j < f.hoehe; j += 7) for (let i = 0; i < f.breite; i += 5) {
      const a = f[feld][j * f.breite + i], b = r[feld][(y0 + j) * r.breite + x0 + i];
      if (!(a === b || (Number.isNaN(a) && Number.isNaN(b)))) gleichWerte = false;
    }
  }
  const ecke = f.zuUtm([0, 0]), sollEcke = r.zuUtm([x0, y0]);
  pruefe("Fenster: 60 × 60 m = 400 × 400 Bildpunkte um die Mitte, dieselben Werte wie im Raster, zuUtm passend verschoben", f.breite === 400 && f.hoehe === 400 && gleichWerte && Math.abs(ecke[0] - sollEcke[0]) < 1e-9 && Math.abs(ecke[1] - sollEcke[1]) < 1e-9 && f.gruenQuelle === "ndvi" && f.mitHoehen, `${f.breite} × ${f.hoehe}, Versatz ${f.versatz}`);
  const amRand = A.fenster(r, [450990, 5744540]);
  pruefe("Fenster: am Rand des Rahmens beschnitten (nicht verschoben); ganz außerhalb null", amRand.versatz[0] === 0 && amRand.versatz[1] === 0 && amRand.breite < 400 && amRand.hoehe < 400 && A.fenster(r, [452000, 5744515]) === null, `${amRand.breite} × ${amRand.hoehe}`);
}

// -------------------------------------------------------------------------
// 8. Der Generator der künstlichen Luftbilder (Selbstprüfung)
// -------------------------------------------------------------------------
{
  const bitgleich = (e) => { const f = e.bild.rgb.rgba, c = e.bild.cir.rgba; for (let k = 0; k < f.length; k += 4) if (c[k + 1] !== f[k] || c[k + 2] !== f[k + 1]) return false; return true; };
  pruefe("Generator: Infrarot = (NIR, R, G) derselben Zeichnung – bitgleich zu Rot und Grün des Farbbilds (testgarten, familie)", bitgleich(TG) && bitgleich(L.eingabe("familie")));
  // Dieselbe Szene in einem verschobenen Rahmen: im gemeinsamen Teil gleich.
  const r1 = TG.rahmen;
  const r2 = A.rahmenAusSchritten({ west: r1.k.west + 37, sued: r1.k.sued - 23, ost: r1.k.ost + 37, nord: r1.k.nord - 23 });
  const b2 = L.bilder(TG.szene, r2);
  let verschieden = 0, verglichen = 0;
  for (let j = 23; j < r1.hoehe; j++) for (let i = 37; i < r1.breite; i++) {
    const k1 = 4 * (j * r1.breite + i), k2 = 4 * ((j - 23) * r2.breite + (i - 37));
    verglichen++;
    for (let c = 0; c < 3; c++) if (TG.bild.rgb.rgba[k1 + c] !== b2.rgb.rgba[k2 + c] || TG.bild.cir.rgba[k1 + c] !== b2.cir.rgba[k2 + c]) { verschieden++; break; }
  }
  pruefe("Generator: dieselbe Szene in zwei verschobenen Rahmen – im gemeinsamen Teil Bildpunkt für Bildpunkt gleich (Farbe und Infrarot)", verschieden === 0 && verglichen > 150000, `${verschieden} von ${verglichen} verschieden`);
  const sz = TG.szene;
  const hr = H.rahmenUm(TEST);
  const eigene = L.rohHoehen(sz, hr), nachbauHoehen = await NB.szeneHoehen(hr);
  let anders = 0;
  for (let k = 0; k < eigene.werte.length; k++) if (eigene.werte[k] !== nachbauHoehen.werte[k]) anders++;
  pruefe("Generator: die Höhen des Testgartens sind Zelle für Zelle die des Höhen-Nachbaus (szeneHoehen)", anders === 0 && eigene.werte.length === nachbauHoehen.werte.length && eigene.werte.length === 140 * 120, `${anders} von ${eigene.werte.length} verschieden`);
  pruefe("Generator: das Höhengitter hat die Form von hoehen.js (feine Stufen, 0,5-m-Zellen, Rahmen in ganzen Metern)", TG.gitter.genau === "fein" && TG.gitter.zelle === 0.5 && TG.gitter.spalten === 140 && TG.gitter.west === 450985 && TG.gitter.werte instanceof Float32Array);
}
{
  const w = TG.wahrheit;
  const f = (name) => w.flaechen.filter((x) => x.name === name).reduce((s, x) => s + x.flaeche, 0);
  const summe = w.flaechen.reduce((s, x) => s + x.flaeche, 0) + w.bebaut;
  pruefe("Wahrheit: Pool 16 m², Weg 17 m², Terrasse 17,5 m² (der Dachüberstand deckt 0,5 m), Kies 12 m², Stellplatz 50 m², Beet 15 m² (typ null)", Math.abs(f("pool") - 16) < 1e-6 && Math.abs(f("weg") - 17) < 1e-6 && Math.abs(f("terrasse") - 17.5) < 1e-6 && Math.abs(f("kies") - 12) < 1e-6 && Math.abs(f("stellplatz") - 50) < 1e-6 && Math.abs(f("beet") - 15) < 1e-6 && w.flaechen.find((x) => x.name === "beet").typ === null);
  pruefe("Wahrheit: alle Flächen und das Bebaute ergeben zusammen genau das Grundstück (1.200 m²)", Math.abs(summe - 1200) < 1e-6, `${rund(summe, 4)} m²`);
  const k = (x, y) => { const [px, py] = TGR.zuPixel([TG.szene.bezug[0] + x, TG.szene.bezug[1] + y]); return w.klasse[Math.floor(py) * TGR.breite + Math.floor(px)]; };
  pruefe("Wahrheit je Bildpunkt: Pool, Weg, Dach, Krone (baum), Hecke, Erde (nicht), Rasen", k(32, 26) === L.KLASSE.pool && k(20, 15.1) === L.KLASSE.weg && k(9, 21) === L.KLASSE.gebaeude && k(26, 20) === L.KLASSE.baum && k(39, 13) === L.KLASSE.hecke && k(5, 28) === L.KLASSE.nicht && k(20, 5) === L.KLASSE.rasen);
  const gedreht = L.eingabe("testgarten", { drehung: 17 });
  const fg = (name) => gedreht.wahrheit.flaechen.filter((x) => x.name === name).reduce((s, x) => s + x.flaeche, 0);
  const summeG = gedreht.wahrheit.flaechen.reduce((s, x) => s + x.flaeche, 0) + gedreht.wahrheit.bebaut;
  pruefe("Wahrheit, Szene um 17 Grad gedreht: gleiche Flächen, zusammen wieder das Grundstück", Math.abs(fg("pool") - 16) < 1e-6 && Math.abs(fg("weg") - 17) < 1e-6 && Math.abs(summeG - 1200) < 1e-6);
  pruefe("Maße: IoU einer Fläche mit sich selbst 1, mit einer fremden 0; bewerte mit der Wahrheit als Fund: alles getroffen, kein Fehlalarm", (() => {
    const pool = w.flaechen.find((x) => x.name === "pool"), weg = w.flaechen.find((x) => x.name === "weg");
    const funde = w.flaechen.filter((x) => x.typ).map((x) => ({ typ: x.typ, ring: x.ring, loecher: x.loecher }));
    const b = L.bewerte(funde, w);
    return Math.abs(L.iou([pool], [pool]) - 1) < 1e-9 && L.iou([pool], [weg]) === 0 && Object.values(b.jeFamilie).every((x) => x.trefferquote === 1 && Math.abs(x.iou - 1) < 1e-9 && x.flaechenfehler < 1e-9 && x.typRichtig === 1) && b.fehlalarme.length === 0 && L.bewerte([], w).jeFamilie.rasen.treffer === 0;
  })());
}
{
  const hell = L.eingabe("testgarten", { hell: 0.15 }), saat = L.eingabe("testgarten", { saat: 2 }), gruen = L.eingabe("testgarten", { gruen: 0.2 });
  const rh = rasterVon(hell), rs = rasterVon(saat), rg = rasterVon(gruen);
  const p = (e, r, f) => probe(e, r, [20, 5], f).wert;
  pruefe("Abwandlung Helligkeit +15 %: Rasen um 15 % heller, sein NDVI fast gleich", Math.abs(p(hell, rh, "hell") / p(TG, TGR, "hell") - 1.15) < 0.02 && Math.abs(p(hell, rh, "gruen") - p(TG, TGR, "gruen")) < 0.01, `${rund(p(TG, TGR, "hell"), 1)} → ${rund(p(hell, rh, "hell"), 1)}`);
  pruefe("Abwandlung Grün +20 %: Rasen grüner (NDVI höher)", p(gruen, rg, "gruen") > p(TG, TGR, "gruen") + 0.03, `${rund(p(TG, TGR, "gruen"), 3)} → ${rund(p(gruen, rg, "gruen"), 3)}`);
  let verschieden = 0;
  for (let k = 0; k < saat.bild.rgb.rgba.length; k += 4) if (saat.bild.rgb.rgba[k] !== TG.bild.rgb.rgba[k]) verschieden++;
  pruefe("Abwandlung Saat: anderes Rauschen (viele Bildpunkte anders), gleiche Stoffe (NDVI des Rasens bis 0,01 gleich)", verschieden > 50000 && Math.abs(p(saat, rs, "gruen") - p(TG, TGR, "gruen")) < 0.01, `${verschieden} Bildpunkte anders`);
}
{
  const zeiten = [];
  for (const name of Object.keys(L.FAELLE)) {
    if (name === "gross") continue;
    zeiten.push([name, einmalZeit(() => L.eingabe(name)).ms]);
  }
  pruefe("Generator: jeder Fall in höchstens 1 s (Bilder, Höhen, Wahrheit)", zeiten.every(([, ms]) => ms <= 1000), zeiten.map(([n, ms]) => `${n} ${Math.round(ms)} ms`).join(", "));
  let grossFehler = null;
  try { L.eingabe("gross"); } catch (e) { grossFehler = e; }
  pruefe("Generator: der Fall „gross“ ist zu groß – schon beim Rahmen, bevor etwas gezeichnet wird", istFehler(grossFehler, "zu-gross"));
}

// -------------------------------------------------------------------------
// 9. Funde der Prüfung (entwurf-schritt4/behebung.md)
// -------------------------------------------------------------------------
{
  // Eine Auskunft, die NACH dem Datum abgeschnitten ist (das Datum ist ganz
  // da, der Schluss </msGMLOutput> fehlt): zählt nicht. (Die Prüfung oben
  // schnitt bei Zeichen 200 ab – noch vor dem Datum; dass der Schluss fehlen
  // muss, prüfte sie nicht.)
  const info = L.infoAntwort("2025-06-18", "451_5744");
  const nachDemDatum = info.slice(0, info.indexOf("</Bildflugdatum>") + "</Bildflugdatum>".length + 5);
  pruefe("Flugdatum lesen: nach dem Datum abgeschnitten (das Datum ganz da, der Schluss fehlt) → null; ganz → das Datum", nachDemDatum.includes("<Bildflugdatum>") && !nachDemDatum.includes("</msGMLOutput>") && A.leseFlugdatum(nachDemDatum) === null && A.leseFlugdatum(info) === "2025-06-18");
}
{
  // „einheitlich“ nach Jahreszeit und nur über die Kacheln, die das
  // GRUNDSTÜCK berühren (Prüfung: eine Nachbarkachel im 15-m-Rand machte
  // jeden Rasen „gemischt“). Das Test-Grundstück liegt ganz in 451_5744,
  // nur sein Rand reicht nach 450_5744.
  const kasten = [451000, 5744500, 451040, 5744530];
  pruefe("einheitlich: Grundstück ganz in einer Kachel, nur der Rand in einer Winterkachel → ja; zwei Sommerflüge an verschiedenen Tagen → ja; Winter und Sommer über dem Grundstück → nein; unbekannte Daten zählen nicht",
    A.einheitlichFuer([{ kachel: "450_5744", datum: "2026-03-05" }, { kachel: "451_5744", datum: "2025-06-18" }], kasten) === true &&
    A.einheitlichFuer([{ kachel: "450_5744", datum: "2025-06-19" }, { kachel: "451_5744", datum: "2025-06-18" }], [450990, 5744500, 451040, 5744530]) === true &&
    A.einheitlichFuer([{ kachel: "450_5744", datum: "2026-03-05" }, { kachel: "451_5744", datum: "2025-06-18" }], [450990, 5744500, 451040, 5744530]) === false &&
    A.einheitlichFuer([{ kachel: "450_5744", datum: null }, { kachel: "451_5744", datum: "2025-06-18" }], [450990, 5744500, 451040, 5744530]) === true);
  const rand = L.eingabe("testgarten", { flug: { kacheln: { "450_5744": "2026-03-05", "451_5744": "2025-06-18" } } });
  const b = await A.ladeAnalysebild(TEST, { dienst: DIENST, holen: nachbau(rand.szene).holen });
  pruefe("Laden: nur der Rand in einer Winterkachel – einheitlich bleibt true (das Grundstück liegt ganz im Sommerflug); die Kacheln behalten beide Daten", b.flug.einheitlich === true && gleich(b.flug.kacheln, [{ kachel: "450_5744", datum: "2026-03-05" }, { kachel: "451_5744", datum: "2025-06-18" }]) && b.flug.datum === "2025-06-18", JSON.stringify(b.flug));
  pruefe("Jahreszeit: Mai bis September Sommer, sonst Winter, ein ungültiger Tag unbekannt", A.jahreszeitVon("2025-05-01") === "sommer" && A.jahreszeitVon("2025-09-30") === "sommer" && A.jahreszeitVon("2025-04-30") === "winter" && A.jahreszeitVon("2025-02-30") === "unbekannt" && A.jahreszeitVon(null) === "unbekannt");
}
{
  // Schon bekannte Flugdaten (aus der Luftbild-Zeile) werden nicht noch
  // einmal gefragt; das Flugdatum wartet so lange wie die Zeile (15 s).
  const nb = nachbau(TG.szene);
  const b = await A.ladeAnalysebild(TEST, { dienst: DIENST, holen: nb.holen, bekannteDaten: { "451_5744": "2025-06-18" } });
  pruefe("bekannteDaten: für die bekannte Kachel geht keine Anfrage hinaus (3 statt 4), ihr Datum gilt; die andere wird gefragt", b.anfragen === 3 && nb.protokoll.filter((x) => x.art === "info").length === 1 && gleich(b.flug.kacheln, [{ kachel: "450_5744", datum: "2025-06-18" }, { kachel: "451_5744", datum: "2025-06-18" }]) && b.flug.datum === "2025-06-18", nb.protokoll.map((x) => x.art).join());
  const nb2 = nachbau(TG.szene);
  const b2 = await A.ladeAnalysebild(TEST, { dienst: DIENST, holen: nb2.holen, bekannteDaten: { "451_5744": "2025-02-30", "450_5744": null } });
  pruefe("bekannteDaten: ein ungültiger Tag oder null zählt nicht – dann wird gefragt", b2.anfragen === 4 && b2.flug.datum === "2025-06-18");
  // Ein Flugdatum, das erst nach 6 s kommt (die Luftbild-Zeile wartet 15 s):
  // Standard ist jetzt dieselbe Geduld. (Nachgestellt mit kurzen Zeiten:
  // das Datum braucht 120 ms, die Wartezeit fürs Datum ist 100 ms bzw. – wie
  // beim Standard – länger als das Datum braucht.)
  const nb3 = nachbau(TG.szene, { info: 120 });
  const kurz = await A.ladeAnalysebild(TEST, { dienst: DIENST, holen: nb3.holen, wartezeitInfo: 100 });
  const nb4 = nachbau(TG.szene, { info: 120 });
  const lang = await A.ladeAnalysebild(TEST, { dienst: DIENST, holen: nb4.holen, wartezeitInfo: 300 });
  pruefe("Flugdatum: ist die Wartezeit fürs Datum kürzer als die Antwort, fehlt es; ist sie länger, kommt es (Standard 15 s = Luftbild-Zeile)", kurz.flug.datum === null && lang.flug.datum === "2025-06-18" && A.WARTEZEIT_INFO_MS >= 15000);
}
{
  // Gebäude des Plans (Länge und Breite, etwa ein von Hand gezeichnetes
  // Gartenhaus) zählen genauso wie Ringe in UTM – vorher wurden sie still
  // übergangen (Prüfung: Tipp mit Typ Rasen mitten im Haus ging durch).
  const alsPlan = TG.gebaeude.map((ring) => ({ typ: "gartenhaus", art: "flaeche", coords: ring.map((p) => M.nachLngLat(p)) }));
  const r = A.analyseRaster(TG.bild, { gitter: TG.gitter, grundstueck: TEST, gebaeude: alsPlan });
  let gleicheBp = 0, alle = 0;
  for (let k = 0; k < r.gebaeude.length; k++) { if (TGR.gebaeude[k] || r.gebaeude[k]) alle++; if (TGR.gebaeude[k] && r.gebaeude[k]) gleicheBp++; }
  pruefe("Gebäude des Plans (Länge/Breite) im Raster: dieselben Gebäude-Bildpunkte wie mit den UTM-Ringen (höchstens ein Bildpunkt Unterschied durch die Umrechnung)", alle > 4000 && alle - gleicheBp <= 1, `${gleicheBp} von ${alle}`);
  let fehler = null;
  try { A.utmRingeAus([{ typ: "baum", art: "kreis", center: [7, 51], radius: 3 }]); } catch (f) { fehler = f; }
  pruefe("… ein Baum (kein Umriss) ist ein Fehler im Programm – nicht still übergangen; leere Einträge (null) fallen weg", fehler instanceof Error && A.utmRingeAus([null, undefined]).length === 0);
}
{
  // Die Ablage mit dem ladeHoehen aus Schritt 2 (es kennt die Option
  // „signal“ und meldet einen Abbruch als HoehenFehler „abgebrochen“, ohne
  // Rückfall aufs Standardbild): Die Ablage gibt ihm ihr Signal mit; der
  // Wartende bekommt einen HoehenFehler „abgebrochen“ – den behandelt der
  // Editor still (vorher: AnalyseFehler, ein „Programmfehler“ für ihn).
  let optionen = null, anfragen = 0;
  const ladeHoehenS2 = (parcels, o) => {
    optionen = o;
    return new Promise((ja, nein) => {
      anfragen++;
      if (!o.signal) return; // (ein ladeHoehen ohne Signal hängt hier)
      o.signal.addEventListener("abort", () => nein(new H.HoehenFehler("abgebrochen", "Die Abfrage der Höhen wurde abgebrochen.")), { once: true });
    });
  };
  const ablage = A.neueAblage({ ladeHoehen: ladeHoehenS2, dienste: { hoehen: NB.DIENST } });
  const ab = new AbortController();
  const p = ablage.hoehen("g", TEST, { signal: ab.signal });
  await tick();
  ab.abort();
  const e = await fehlerVon(() => p);
  pruefe("Ablage Höhen mit dem ladeHoehen aus Schritt 2: es bekommt das Abbruch-Signal (Option „signal“); der Abbruch kommt als HoehenFehler „abgebrochen“ an", !!optionen && optionen.signal instanceof AbortSignal && optionen.signal.aborted && e instanceof H.HoehenFehler && e.grund === "abgebrochen" && anfragen === 1, e ? `${e.name} ${e.grund}` : "kein Fehler");
}

// -------------------------------------------------------------------------
// Der Dunkelwert (C11, nach der Prüfung)
// -------------------------------------------------------------------------
{
  // 1.000 Bildpunkte: 6 sehr dunkle (Rot 3, Infrarot 9), sonst Rot 100,
  // Infrarot 150 – dazu 50 nicht deckende Bildpunkte mit Rot 0 (sie zählen
  // nicht). Das 0,5-%-Quantil ist das Dunkelste, das mehr als 0,5 % der
  // deckenden Bildpunkte erreichen: hier die 6 dunklen.
  const n = 1050, r = new Uint8Array(n).fill(100), g = new Uint8Array(n).fill(90), b = new Uint8Array(n).fill(80), nir = new Uint8Array(n).fill(150), gueltig = new Uint8Array(n).fill(1);
  for (let k = 0; k < 6; k++) { r[k] = 3; g[k] = 5; b[k] = 7; nir[k] = 9; }
  for (let k = 1000; k < n; k++) { r[k] = 0; nir[k] = 0; gueltig[k] = 0; }
  const d = A.dunkelwerte(r, g, b, nir, gueltig);
  const fuenf = A.dunkelwerte(r.map((v, k) => (k === 5 ? 100 : v)), g, b, nir.map((v, k) => (k === 5 ? 150 : v)), gueltig);
  pruefe("dunkelwerte: das 0,5-%-Quantil je Kanal der deckenden Bildpunkte (6 von 1.000 dunkel: Rot 3, Infrarot 9; mit nur 5 – genau 0,5 % – die übrigen: Rot 100); nicht deckende zählen nicht; ohne Infrarot null", d.r === 3 && d.g === 5 && d.b === 7 && d.nir === 9 && d.zahl === 1000 && fuenf.r === 100 && fuenf.nir === 150 && A.dunkelwerte(r, g, b, null, gueltig).nir === null && A.dunkelwerte(r, g, b, nir, new Uint8Array(n)).r === null, JSON.stringify(d));
  // Im Raster (für den ganzen Rahmen) – und im Fenster dieselben Werte
  const e = L.eingabe("testgarten");
  const rr = A.analyseRaster(e.bild, { gitter: e.gitter, grundstueck: e.grundstueck, gebaeude: e.gebaeude });
  const f = A.fenster(rr, e.szene.zuUtm([20, 15]), 20);
  pruefe("analyseRaster: das Raster trägt die Dunkelwerte des ganzen Rahmens (dunkel), ein Fenster dieselben", rr.dunkel && Number.isFinite(rr.dunkel.r) && Number.isFinite(rr.dunkel.nir) && rr.dunkel.zahl === rr.breite * rr.hoehe && f.dunkel === rr.dunkel, JSON.stringify(rr.dunkel));
}

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
