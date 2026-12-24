// =========================================================================
// Selbsttest des nachgebauten Katasters (tests/kataster-nachbau.cjs) –
// ohne Browser, ohne Netz
// -------------------------------------------------------------------------
// Der Nachbau beantwortet in den Browser-Tests ablauf, feinheiten, gaerten
// und rasen-bilanz die Anfragen an das Kataster, wenn das echte nicht
// erreichbar ist. Hier wird – ohne Browser – geprüft:
//   1. Die erfundene Welt: geschlossene Umrisse, keine Überlappung,
//      gemeinsame Grenzen genau gleich; A mit 9 Seiten, B mit 7 Seiten; die
//      amtlichen Flächen; jedes Gebäude auf seinem Flurstück; nichts vom
//      echten Ort.
//   2. Die Typen der Gebäude, so wie src/bestand.js sie bestimmt: auf A
//      genau sieben (Haus, Anbau → Haus, Überdachung, Garage, Carport,
//      Gartenhaus, Gewächshaus); Bauteil, Schacht und Tiefgarage fallen weg.
//   3. Die Klick-Stellen der Browser-Tests (Bildpunkte nach der Adresssuche,
//      Zoomstufe 18): Sie treffen das Flurstück, das sie treffen sollen; die
//      freien Stellen liegen frei, das Gebäude dort, wo „ablauf“ eines
//      antippt; Stellplatz, Pool und Weg aus „rasen-bilanz“ passen.
//   4. Die Antworten: Rahmen (BBOX) wie beim echten Dienst ausgewertet,
//      COUNT, Kennzeichen-Abfrage, Hülle und Felder wie in der App gelesen,
//      Wort für Wort gleiche Antworten, Fehlermeldung für alles Fremde.
//   5. Echt oder Nachbau: KATASTER=echt/nachbau, einmal prüfen, die Zeile
//      „HINWEIS: Kataster nicht erreichbar …“ – mit einer nachgestellten
//      Prüfung, ohne Netz.
//   6. Einhängen in eine Seite (nachgestellt statt Playwright), weiter()
//      und kennzeichne().
// Jeder Teil läuft für sich: Wirft darin etwas, zählt das als gescheiterte
// Prüfung, und der Test läuft weiter bis zum ERGEBNIS.
// Aufruf: npm test (oder node tests/kataster-nachbau.test.mjs)
// =========================================================================
import { createRequire } from "node:module";
import { isDeepStrictEqual as gleich } from "node:util";
import proj4 from "proj4";
import polygonClipping from "polygon-clipping";

const require = createRequire(import.meta.url);
const K = require("./kataster-nachbau.cjs");
const B = await import(new URL("../src/bestand.js", import.meta.url).href);

let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };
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
const { WELT, WERTE } = K;
const F = (name) => K.flurstueck(name);
const ohneSchluss = (ring) => ring.slice(0, -1);
const z2 = (v) => (Number.isFinite(v) ? v.toFixed(2) : String(v));
// Fläche eines Mehrfach-Vielecks von polygon-clipping (Außenring minus Löcher)
const flaecheMulti = (multi) => multi.reduce((s, vieleck) => s + K.flaecheVon(vieleck[0]) - vieleck.slice(1).reduce((t, loch) => t + K.flaecheVon(loch), 0), 0);
const alsMulti = (ring) => [[ring]];
// Kürzester Abstand eines Punkts zu einem Ring (Meter)
function abstandZumRing([px, py], ring) {
  let best = Infinity;
  for (let i = 0; i + 1 < ring.length; i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[i + 1];
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
    best = Math.min(best, Math.hypot(px - (ax + t * dx), py - (ay + t * dy)));
  }
  return best;
}
const mitte = (ring) => { const p = ohneSchluss(ring); return [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length]; };
const inFlurstueck = (punkt) => WELT.FLURSTUECKE.filter((f) => K.punktImRing(punkt, f.ring)).map((f) => f.name);

// Die Antwort des Nachbaus lesen – so, wie die App sie liest (ohne
// DOMParser): je Eintrag die Felder und die Ringe (Koordinaten des
// Katasters).
function leseAntwort(text) {
  const eintraege = [...text.matchAll(/<wfs:member>([\s\S]*?)<\/wfs:member>/g)].map((m) => m[1]);
  return eintraege.map((e) => {
    const feld = (name) => { const t = new RegExp(`<${name}>([^<]*)</${name}>`).exec(e); return t ? t[1] : ""; };
    const ringe = [...e.matchAll(/<gml:posList[^>]*>([^<]*)<\/gml:posList>/g)].map((m) => {
      const z = m[1].trim().split(/\s+/).map(Number); const r = [];
      for (let i = 0; i + 1 < z.length; i += 2) r.push([z[i], z[i + 1]]);
      return r;
    });
    return { art: /<Flurstueck /.test(e) ? "flurstueck" : /<GebaeudeBauwerk /.test(e) ? "gebaeude" : "?", feld, ringe, roh: e };
  });
}
const anzahlLaut = (text) => Number((/numberReturned="(\d+)"/.exec(text) || [])[1]);
// Örtliche Meter → Koordinaten des Katasters
const utm = ([x, y]) => [K.OST0 + x, K.NORD0 + y];
// Ein Rahmen (örtlich: west, süd, ost, nord) als BBOX der App
const bbox = (w, s, o, n) => `${K.OST0 + w},${K.NORD0 + s},${K.OST0 + o},${K.NORD0 + n},urn:ogc:def:crs:EPSG::25832`;
const flurstueckAdresse = (w, s, o, n, count = 5) => `${K.DIENST}?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=ave:Flurstueck&COUNT=${count}&SRSNAME=urn:ogc:def:crs:EPSG::25832&BBOX=${bbox(w, s, o, n)}`;
const gebaeudeAdresse = (w, s, o, n) => `${K.DIENST}?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=ave:GebaeudeBauwerk&COUNT=500&SRSNAME=urn:ogc:def:crs:EPSG::25832&BBOX=${bbox(w, s, o, n)}`;
const kennzeichenAdresse = (kz) => `${K.DIENST}?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&STOREDQUERY_ID=${K.ABFRAGE_NACH_KENNZEICHEN}&CRS=urn:ogc:def:crs:EPSG::25832&kennzeichen=${encodeURIComponent(kz)}`;
// Das Rechteck um einen Ring (örtlich)
const rahmenUm = (ring) => [Math.min(...ring.map((p) => p[0])), Math.min(...ring.map((p) => p[1])), Math.max(...ring.map((p) => p[0])), Math.max(...ring.map((p) => p[1]))];

// -------------------------------------------------------------------------
// Bildpunkte der Browser-Tests → örtliche Meter
// -------------------------------------------------------------------------
// Nach der Adresssuche steht die Testadresse (lat 51,8487816, lon 8,2891470)
// in der Bildmitte, Zoomstufe 18, nicht gedreht (wie in src/main.js:
// ADDRESS_ZOOM). Die Karte rechnet in Web-Mercator mit 512 Bildpunkten je
// Kachel bei Zoomstufe 0.
proj4.defs("EPSG:25832", "+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs");
const ADRESSE = { lat: 51.8487816, lon: 8.289147 };
const ZOOM = 18;
const WELTBREITE = 512 * 2 ** ZOOM;
const merX = (lon) => ((lon + 180) / 360) * WELTBREITE;
const merY = (lat) => ((1 - Math.log(Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180)) / Math.PI) / 2) * WELTBREITE;
const lonVon = (x) => (x / WELTBREITE) * 360 - 180;
const latVon = (y) => { const n = Math.PI - (2 * Math.PI * y) / WELTBREITE; return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))); };
function ortVon(px, py, [breite, hoehe] = [1280, 800], mitte = ADRESSE) {
  const x = merX(mitte.lon) + (px - breite / 2), y = merY(mitte.lat) + (py - hoehe / 2);
  const [e, n] = proj4("EPSG:4326", "EPSG:25832", [lonVon(x), latVon(y)]);
  return [e - K.OST0, n - K.NORD0];
}
// Ein Rechteck auf dem Bildschirm (zwei Ecken) als Ring in örtlichen Metern
const bildRechteck = ([x1, y1], [x2, y2], fenster) => { const r = [ortVon(x1, y1, fenster), ortVon(x2, y1, fenster), ortVon(x2, y2, fenster), ortVon(x1, y2, fenster)]; return [...r, r[0]]; };

// =========================================================================
// 1. Die erfundene Welt
// =========================================================================
await teil("1 Welt", () => {
  const namen = WELT.FLURSTUECKE.map((f) => f.name).join(",");
  pruefe("1 Vierzehn Flurstücke: am Beispielweg W, D, B, A, C, E, F, G, H und die Straße S, an der Sehr-lange-Beispielstraße L1, L2, L3 und die Straße SL", namen === "W,D,B,A,C,E,F,G,H,S,L1,L2,L3,SL", namen);
  const kaputt = WELT.FLURSTUECKE.filter((f) => f.ring.length < 4 || !gleich(f.ring[0], f.ring.at(-1)) || new Set(ohneSchluss(f.ring).map(String)).size !== f.ring.length - 1);
  pruefe("1 Jeder Umriss ist geschlossen und hat lauter verschiedene Ecken", kaputt.length === 0, kaputt.map((f) => f.name).join(", "));
  pruefe("1 A hat 9 Seiten, B 7 (wie am echten Ort – die Tests zählen die Seitenlängen: 9, zusammen 16)", F("A").ring.length - 1 === 9 && F("B").ring.length - 1 === 7);
  // Keine drei Ecken in einer Reihe (bei A und B): sonst fasste die
  // Flächen-Verschneidung zwei Seiten zu einer zusammen, und der Rest-Rasen
  // hätte andere Seiten als das Grundstück.
  const geknickt = (ring) => { const p = ohneSchluss(ring); return p.every((q, i) => { const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length]; const kreuz = (q[0] - a[0]) * (c[1] - q[1]) - (q[1] - a[1]) * (c[0] - q[0]); return Math.abs(kreuz) / (Math.hypot(q[0] - a[0], q[1] - a[1]) * Math.hypot(c[0] - q[0], c[1] - q[1])) > 0.02; }); };
  pruefe("1 A und B: jede Ecke ist ein echter Knick (keine drei Ecken in einer Reihe)", geknickt(F("A").ring) && geknickt(F("B").ring));
  // Keine Überlappung: Zwei Flurstücke haben höchstens eine gemeinsame Grenze.
  const paare = [];
  for (let i = 0; i < WELT.FLURSTUECKE.length; i++) {
    for (let j = i + 1; j < WELT.FLURSTUECKE.length; j++) {
      const a = WELT.FLURSTUECKE[i], b = WELT.FLURSTUECKE[j];
      const schnitt = flaecheMulti(polygonClipping.intersection(alsMulti(a.ring), alsMulti(b.ring)));
      if (schnitt > 1e-6) paare.push(`${a.name}/${b.name} ${schnitt.toFixed(6)} m²`);
    }
  }
  pruefe("1 Kein Flurstück überlappt ein anderes", paare.length === 0, paare.join(", "));
  const summe = WELT.FLURSTUECKE.reduce((s, f) => s + f.qm, 0);
  const vereinigt = flaecheMulti(polygonClipping.union(...WELT.FLURSTUECKE.map((f) => alsMulti(f.ring))));
  pruefe("1 Zusammen sind sie genau so groß wie die Summe ihrer Flächen (die gemeinsamen Grenzen passen auf den Millimeter)", Math.abs(vereinigt - summe) < 1e-4, `${z2(vereinigt)} / ${z2(summe)} m²`);
  const ab = flaecheMulti(polygonClipping.union(alsMulti(F("A").ring), alsMulti(F("B").ring)));
  pruefe("1 A und B grenzen aneinander: zusammen ein Stück, so groß wie beide", polygonClipping.union(alsMulti(F("A").ring), alsMulti(F("B").ring)).length === 1 && Math.abs(ab - F("A").qm - F("B").qm) < 1e-4, z2(ab));

  // Die Flächen: ganzzahlig gerundet ohne Zweifel (nicht nahe ,5), die
  // amtliche von A weicht ab, die von B nicht.
  const eindeutig = (qm) => Math.abs((qm % 1) - 0.5) > 0.1;
  pruefe("1 Die Flächen von A, B und A + B runden eindeutig (keine liegt nahe bei ,5 m²)", eindeutig(F("A").qm) && eindeutig(F("B").qm) && eindeutig(F("A").qm + F("B").qm), `A ${z2(F("A").qm)}, B ${z2(F("B").qm)}, A + B ${z2(F("A").qm + F("B").qm)}`);
  pruefe("1 A: amtliche Fläche 3 m² kleiner als die gerechnete (für „Fläche … (amtlich …)“)", WERTE.A.amtlich === WERTE.A.qm - 3 && WERTE.A.qm === Math.round(F("A").qm), `${WERTE.A.qm} / amtlich ${WERTE.A.amtlich}`);
  pruefe("1 B: amtliche Fläche gleich der gerechneten – zusammen mit A weichen sie also ab", WERTE.B.amtlich === WERTE.B.qm && Math.round(WERTE.A.amtlich + WERTE.B.amtlich) !== Math.round(F("A").qm + F("B").qm));
  pruefe("1 Die Werte für die Tests (WERTE.A)", WERTE.A.lage === "Beispielweg 5" && WERTE.A.id === "05999900100544______" && WERTE.A.qmText === "2.534 m²" && WERTE.A.amtlichText === "2.531 m²" && WERTE.A.feld === "1 Flurstück übernommen – Fläche 2.534 m² (amtlich 2.531 m²)." && WERTE.A.flaechenText === "2.534 m² · amtlich 2.531 m²" && WERTE.A.datei === "gruenriss-beispielweg-5", JSON.stringify(WERTE.A));
  pruefe("1 Das Kennzeichen hat 20 Zeichen, Zähler 544 (so heißt ein alter Plan „Flurstück 544“)", WERTE.A.id.length === 20 && parseInt(WERTE.A.id.slice(9, 14), 10) === 544);
  const kennzeichen = WELT.FLURSTUECKE.map((f) => f.kennzeichen);
  pruefe("1 Jedes Flurstück hat ein eigenes Kennzeichen und eine eigene Kennung (oid)", new Set(kennzeichen).size === kennzeichen.length && new Set(WELT.FLURSTUECKE.map((f) => f.oid)).size === kennzeichen.length);
  // Nichts vom echten Ort: andere Namen, andere Kennzeichen
  const echt = WELT.FLURSTUECKE.filter((f) => /Mozart/i.test(f.lage) || f.kennzeichen.startsWith("052540"));
  pruefe("1 Die Welt ist erfunden: Gemarkung 9999, keine Lagebezeichnung und kein Kennzeichen des echten Orts", echt.length === 0 && kennzeichen.every((k) => k.startsWith("059999")));
  pruefe("1 C nennt keine Lagebezeichnung (kommt bei echten Flurstücken vor)", F("C").lage === "");

  // Jedes Gebäude steht ganz auf seinem Flurstück.
  const daneben = WELT.GEBAEUDE.filter((g) => g.teile.some((t) => Math.abs(flaecheMulti(polygonClipping.intersection(alsMulti(t), alsMulti(F(g.auf).ring))) - K.flaecheVon(t)) > 1e-6));
  pruefe("1 Jedes Gebäude steht ganz auf dem Flurstück, das es nennt", daneben.length === 0, daneben.map((g) => g.name).join(", "));
  const kennungen = WELT.GEBAEUDE.map((g) => g.oid);
  pruefe("1 Jedes Gebäude hat eine eigene Kennung", new Set(kennungen).size === kennungen.length);
  // Gebäude auf A überlappen sich nicht (Bauteil im Haus ausgenommen – es
  // liegt darin, die App lässt es weg); Wand an Wand ist erlaubt.
  const aufA = WELT.GEBAEUDE.filter((g) => g.auf === "A" && g.art !== "Bauteil");
  const ueber = [];
  for (let i = 0; i < aufA.length; i++) for (let j = i + 1; j < aufA.length; j++) if (flaecheMulti(polygonClipping.intersection(alsMulti(aufA[i].teile[0]), alsMulti(aufA[j].teile[0]))) > 1e-6) ueber.push(`${aufA[i].name}/${aufA[j].name}`);
  pruefe("1 Die Gebäude auf A überlappen sich nicht (Wand an Wand ist erlaubt) – so wächst der Rest-Rasen um genau die Fläche eines gelöschten Gebäudes", ueber.length === 0, ueber.join(", "));
  const bauteil = WELT.GEBAEUDE.find((g) => g.name === "Bauteil"), haus = WELT.GEBAEUDE.find((g) => g.name === "Haus");
  pruefe("1 Das Bauteil liegt im Umriss des Hauses", Math.abs(flaecheMulti(polygonClipping.intersection(alsMulti(bauteil.teile[0]), alsMulti(haus.teile[0]))) - K.flaecheVon(bauteil.teile[0])) < 1e-6);
  let eingefroren = false;
  try { WELT.FLURSTUECKE[0].lage = "x"; } catch (e) { eingefroren = true; }
  pruefe("1 Welt und Werte sind eingefroren (kein Test verändert sie für die anderen)", eingefroren && Object.isFrozen(WERTE.A) && WELT.FLURSTUECKE[0].lage === "Beispielweg 1");
});

// =========================================================================
// 2. Die Typen der Gebäude (wie src/bestand.js sie bestimmt)
// =========================================================================
await teil("2 Typen", () => {
  // So fragt „Automatisch erfassen“ (erfasseGebaeude): das Rechteck um das
  // Flurstück, ohne Rand. Die App nimmt jedes gelieferte Gebäude, dessen
  // Mitte auf dem Flurstück liegt, bestimmt die Typen mit Blick auf alle
  // gelieferten (typenMitNachbarn) und lässt die ohne Typ weg.
  const fuer = (name, rand = 0) => {
    const [w, s, o, n] = rahmenUm(F(name).ring);
    const antwort = K.baueAntwort(gebaeudeAdresse(w - rand, s - rand, o + rand, n + rand));
    const gelesen = leseAntwort(antwort.body).flatMap((e) => e.ringe.map((r) => ({ name: WELT.GEBAEUDE.find((g) => g.oid === e.feld("oid")).name, funktion: e.feld("funktion"), art: e.feld("gebnutzbez"), lage: e.feld("rellage"), ring25832: r, flaeche: K.flaecheVon(r) })));
    for (const g of gelesen) g.imGrundstueck = K.punktImRing(mitte(g.ring25832).map((v, i) => v - (i ? K.NORD0 : K.OST0)), F(name).ring);
    const typen = B.typenMitNachbarn(gelesen);
    return gelesen.map((g, i) => ({ ...g, typ: typen[i] }));
  };
  const a = fuer("A");
  const garten = a.filter((g) => g.imGrundstueck && g.typ);
  pruefe("2 A: „Automatisch erfassen“ übernimmt genau 7 Gebäude", garten.length === 7, garten.map((g) => g.name).join(", "));
  pruefe("2 A: mit ihren Typen – der Anbau (Funktion unbestimmt, an das Haus gebaut) wird ein Haus", gleich(garten.map((g) => g.typ).sort(), ["carport", "garage", "gartenhaus", "gewaechshaus", "haus", "haus", "ueberdachung"]), garten.map((g) => `${g.name}: ${g.typ}`).join(", "));
  pruefe("2 A: weg bleiben das Bauteil im Haus und der Schacht unter 3 m²", a.filter((g) => g.imGrundstueck && !g.typ).map((g) => g.name).sort().join(",") === "Bauteil,Schacht");
  pruefe("2 A: Das Kataster liefert auch den Schuppen von C mit (er reicht in das Rechteck um A) – er steht aber nicht auf A", a.some((g) => g.name === "Schuppen C" && !g.imGrundstueck));
  pruefe("2 A: 7 Gebäude mit 243,75 m² (so viel ist „Bebaut“)", Math.abs(garten.reduce((s, g) => s + g.flaeche, 0) - 243.75) < 1e-6);
  // Jedes Gebäude der Welt hat den Typ, den WELT.GEBAEUDE nennt – gefragt
  // für sein eigenes Flurstück.
  const falsch = [];
  for (const g of WELT.GEBAEUDE) {
    const gelesen = fuer(g.auf).filter((h) => h.name === g.name);
    if (!gelesen.length || gelesen.some((h) => h.typ !== g.typ || !h.imGrundstueck)) falsch.push(`${g.name}: ${gelesen.map((h) => h.typ).join("/")} statt ${g.typ}`);
  }
  pruefe("2 Jedes Gebäude der Welt bekommt in der App den Typ, den die Welt nennt (auch die Tiefgarage – unter der Erde, also keiner)", falsch.length === 0, falsch.join(", "));
  // Mit 15 m Rand (so fragen künftig die Vorschläge aus dem Höhenmodell)
  const mitRand = fuer("A", 15);
  pruefe("2 Mit 15 m Rand kommen die Nachbarhäuser von B, C und E mit (das von D steht 2 m weiter weg) – keines davon steht auf A", ["Haus B", "Haus C", "Haus E"].every((n) => mitRand.some((g) => g.name === n && !g.imGrundstueck)) && !mitRand.some((g) => g.name === "Haus D") && mitRand.filter((g) => g.imGrundstueck && g.typ).length === 7, mitRand.filter((g) => !g.imGrundstueck).map((g) => g.name).join(", "));
});

// =========================================================================
// 3. Die Klick-Stellen der Browser-Tests
// =========================================================================
await teil("3 Klick-Stellen", () => {
  const D = [1280, 800];
  const stellen = [
    ["A (640,310 – das Flurstück an der Adresse)", 640, 310, D, "A"],
    ["B (450,250 – der Nachbar)", 450, 250, D, "B"],
    ["FERN (1150,420 – knapp 100 m östlich)", 1150, 420, D, "E"],
    ["FERN nach dem Verschieben der Karte um 600 Bildpunkte (rund 200 m östlich, „gaerten“ Teil 4)", 1750, 420, D, "H"],
    ["feinheiten: weiterer Tipp (700,420)", 700, 420, D, "A"],
    ["feinheiten: Fenster 1280 × 560 (640,200) und der zweite Versuch (640,240)", 640, 200, [1280, 560], "A"],
    ["… zweiter Versuch", 640, 240, [1280, 560], "A"],
    ["feinheiten: Fenster 560 × 700 (280,260) und der zweite Versuch (280,300)", 280, 260, [560, 700], "A"],
    ["… zweiter Versuch", 280, 300, [560, 700], "A"],
    ["feinheiten: iPhone 13 (195,242)", 195, 242, [390, 664], "A"],
    ["feinheiten: iPhone 13, Doppeltipp (197,243)", 197, 243, [390, 664], "A"],
    // Bei der „Sehr-lange-Beispielstraße 1“ (lat 51,85, lon 8,29), einem
    // Treffer der Suche „Viele Treffer“ in „feinheiten“: Dorthin flog der
    // Handy-Teil, solange er den ersten Treffer antippte, während noch die
    // Liste der vorigen Suche stand (jetzt wartet er auf den neuen Treffer).
    // Die Stelle trifft weiter ein Flurstück (siehe L1 … SL in der Welt).
    ["feinheiten: iPhone 13 bei der Sehr-lange-Beispielstraße (195,242)", 195, 242, [390, 664], "L2", { lat: 51.85, lon: 8.29 }],
    ["… Doppeltipp (197,243)", 197, 243, [390, 664], "L2", { lat: 51.85, lon: 8.29 }],
  ];
  for (const [name, x, y, fenster, soll, mitte] of stellen) {
    const ort = ortVon(x, y, fenster, mitte);
    const treffer = inFlurstueck(ort);
    const rand = treffer.length === 1 ? abstandZumRing(ort, F(treffer[0]).ring) : 0;
    pruefe(`3 ${name}: trifft ${soll} (mindestens 3 m von der Grenze)`, treffer.length === 1 && treffer[0] === soll && rand >= 3, `${treffer.join("+") || "nichts"}, ${z2(rand)} m von der Grenze, bei ${ort.map(z2).join(", ")}`);
  }
  // Freie Stellen auf A: dort setzen die Tests Bäume, Terrassen, Rasen
  const gebaeudeA = WELT.GEBAEUDE.filter((g) => g.auf === "A");
  const frei = (ort) => K.punktImRing(ort, F("A").ring) && abstandZumRing(ort, F("A").ring) >= 2 && gebaeudeA.every((g) => !K.punktImRing(ort, g.teile[0]) && abstandZumRing(ort, g.teile[0]) >= 2);
  const freiePunkte = [["BAUM / BAUM_1", 880, 380], ["BAUM_2", 930, 400], ["RASEN", 920, 320], ["Baum in „gaerten“ Teil 4", 900, 330], ["Dreieck der Terrasse", 905, 340], ["… zweite Ecke", 925, 340], ["… dritte Ecke", 915, 360]];
  for (const [name, x, y] of freiePunkte) pruefe(`3 ${name} (${x},${y}): auf A, frei – kein Gebäude näher als 2 m`, frei(ortVon(x, y)), ortVon(x, y).map(z2).join(", "));
  // Rechtecke, die frei sein müssen: die Terrasse (FREI_1 bis FREI_2), nach
  // dem Ziehen der Ecke (+30, +30) und nach dem Verschieben (+12, −14)
  const rechteckFrei = (a, b) => { const r = bildRechteck(a, b); const teile = ohneSchluss(r); return teile.every(frei) && gebaeudeA.every((g) => flaecheMulti(polygonClipping.intersection(alsMulti(r), alsMulti(g.teile[0]))) === 0); };
  pruefe("3 Die Terrasse FREI_1–FREI_2 (850,290 bis 900,330) liegt frei auf A", rechteckFrei([850, 290], [900, 330]));
  pruefe("3 … auch nach dem Ziehen ihrer Ecke auf (930,360)", rechteckFrei([850, 290], [930, 360]));
  pruefe("3 … und nach dem Verschieben um (+12, −14)", rechteckFrei([862, 276], [942, 346]));
  // Das Gebäude, das „ablauf“ antippt
  const geb = ortVon(745, 392);
  pruefe("3 ablauf (745,392): trifft das Haus auf A (mindestens 2 m vom Rand des Hauses)", K.punktImRing(geb, gebaeudeA.find((g) => g.name === "Haus").teile[0]) && abstandZumRing(geb, gebaeudeA.find((g) => g.name === "Haus").teile[0]) >= 2, geb.map(z2).join(", "));
  pruefe("3 ablauf (300,300) „ins Leere“: nicht auf A", !K.punktImRing(ortVon(300, 300), F("A").ring));
  // rasen-bilanz, Teil 2: der Stellplatz über das ganze Grundstück
  const stellplatz = bildRechteck([550, 190], [1020, 575]);
  pruefe("3 rasen-bilanz: Der Stellplatz (550,190 bis 1020,575) deckt A ganz – mit mindestens 3 m Abstand", ohneSchluss(F("A").ring).every((p) => K.punktImRing(p, stellplatz) && abstandZumRing(p, stellplatz) >= 3));
  // … der Pool über die Ostgrenze: der Teil auf A über 5 m², unter der Hälfte
  const pool = bildRechteck([930, 380], [1200, 420]);
  const poolAufA = flaecheMulti(polygonClipping.intersection(alsMulti(pool), alsMulti(F("A").ring)));
  pruefe("3 rasen-bilanz: Vom Pool (930,380 bis 1200,420) liegt mehr als 5 m² auf A, aber weniger als die Hälfte", poolAufA > 5 && poolAufA < K.flaecheVon(pool) / 2 && gebaeudeA.every((g) => flaecheMulti(polygonClipping.intersection(alsMulti(pool), alsMulti(g.teile[0]))) === 0), `${z2(poolAufA)} von ${z2(K.flaecheVon(pool))} m²`);
  // … der Weg ganz außerhalb
  const weg = bildRechteck([1060, 300], [1160, 340]);
  pruefe("3 rasen-bilanz: Der Weg (1060,300 bis 1160,340) liegt ganz außerhalb von A", flaecheMulti(polygonClipping.intersection(alsMulti(weg), alsMulti(F("A").ring))) === 0);
});

// =========================================================================
// 4. Die Antworten
// =========================================================================
await teil("4 Antworten", () => {
  // Der Tipp auf A, wie die App fragt: ±1 m um den Punkt, COUNT=5
  const [x, y] = ortVon(640, 310);
  const adresse = flurstueckAdresse(x - 1, y - 1, x + 1, y + 1);
  const a = K.baueAntwort(adresse);
  const e = leseAntwort(a.body);
  pruefe("4 Tipp auf A: Status 200, XML, genau ein Flurstück – A", a.status === 200 && /xml/.test(a.contentType) && a.art === "flurstuecke" && e.length === 1 && e[0].art === "flurstueck" && e[0].feld("flstkennz") === WERTE.A.id && anzahlLaut(a.body) === 1, `${a.status} ${a.contentType} ${e.length}`);
  pruefe("4 … mit den Feldern, die die App liest: Kennzeichen, Gemarkung, Flur, Nummer, Lage, amtliche Fläche, Kennung", e[0].feld("gemarkung") === "Beispielfeld" && e[0].feld("flur") === "1" && e[0].feld("flstnrzae") === "544" && e[0].feld("lagebeztxt") === "Beispielweg 5" && e[0].feld("flaeche") === String(WERTE.A.amtlich) && e[0].feld("oid") === F("A").oid);
  pruefe("4 … und dem Umriss in Koordinaten des Katasters (mm genau, geschlossen, 9 Seiten)", e[0].ringe.length === 1 && gleich(e[0].ringe[0], F("A").ring.map(utm).map((p) => p.map((v) => Math.round(v * 1000) / 1000))), `${e[0].ringe[0].length} Punkte`);
  pruefe("4 Die Hülle wie beim echten Dienst: wfs:FeatureCollection mit numberMatched „unknown“, Felder ohne Vorsilbe im Namensraum von ALKIS vereinfacht", /^<\?xml version="1.0" encoding="utf-8"\?><wfs:FeatureCollection xmlns:wfs="http:\/\/www.opengis.net\/wfs\/2.0" xmlns:gml="http:\/\/www.opengis.net\/gml\/3.2" timeStamp="[^"]+" numberMatched="unknown" numberReturned="1">/.test(a.body) && a.body.includes(`<Flurstueck xmlns="${K.NAMENSRAUM}"`) && a.body.includes("<lagebeztxt>Beispielweg 5</lagebeztxt>"));
  pruefe("4 Die Regel des Tests „gaerten“ (Teil 4) streicht die Lagebezeichnung wirklich", !/lagebeztxt/.test(a.body.replace(/<lagebeztxt>[^<]*<\/lagebeztxt>/g, "")));
  pruefe("4 Dieselbe Anfrage bekommt Wort für Wort dieselbe Antwort", K.baueAntwort(adresse).body === a.body);
  pruefe("4 Die Antwort erlaubt den Zugriff aus dem Browser (CORS)", a.headers["access-control-allow-origin"] === "*");
  // Auf der Grenze zwischen A und B: beide – COUNT begrenzt
  const [gx, gy] = [(-9.1 + -7.2) / 2, (6.5 + 22.0) / 2];
  const beide = leseAntwort(K.baueAntwort(flurstueckAdresse(gx - 1, gy - 1, gx + 1, gy + 1)).body).map((m) => m.feld("flstkennz"));
  pruefe("4 Ein Tipp auf die Grenze zwischen A und B liefert beide (die App nimmt das, in dem der Punkt liegt)", beide.length === 2 && beide.includes(WERTE.A.id) && beide.includes(WERTE.B.id), beide.join(", "));
  pruefe("4 COUNT=1 liefert höchstens eines", leseAntwort(K.baueAntwort(flurstueckAdresse(gx - 1, gy - 1, gx + 1, gy + 1, 1)).body).length === 1);
  // Nur was den Rahmen wirklich berührt: in der Nordost-Ecke des Rechtecks
  // um A – aber neben A, auf C
  const c = leseAntwort(K.baueAntwort(flurstueckAdresse(61.0 - 0.5, 29.0 - 0.5, 61.0 + 0.5, 29.0 + 0.5)).body).map((m) => m.feld("flstkennz"));
  pruefe("4 Ausgewertet wird der Umriss, nicht nur das Rechteck um ihn: Nordöstlich von A, noch im Rechteck um A, kommt nur C", c.length === 1 && c[0] === F("C").kennzeichen && rahmenUm(F("A").ring)[2] > 61.5 && rahmenUm(F("A").ring)[3] > 29.5, c.join(", "));
  pruefe("4 Außerhalb der Welt: eine leere Antwort (numberReturned 0)", anzahlLaut(K.baueAntwort(flurstueckAdresse(500, 500, 502, 502)).body) === 0);
  // Gebäude: das Rechteck um A, COUNT=500
  const [w, s, o, n] = rahmenUm(F("A").ring);
  const g = leseAntwort(K.baueAntwort(gebaeudeAdresse(w, s, o, n)).body);
  pruefe("4 Gebäude im Rechteck um A: die 9 von A und der Schuppen von C – mit Funktion, Art, Stand und Kennung", g.length === 10 && g.every((m) => m.art === "gebaeude" && m.feld("funktion") && m.feld("gebnutzbez") && /^\d{4}-\d{2}-\d{2}Z$/.test(m.feld("aktualit")) && m.feld("oid")), g.map((m) => m.feld("funktion")).join(" | "));
  const tief = leseAntwort(K.baueAntwort(gebaeudeAdresse(140, -12, 181, 44)).body).find((m) => m.feld("funktion") === "Tiefgarage");
  pruefe("4 Die Tiefgarage nennt ihre Lage unter der Erde (rellage)", !!tief && tief.feld("rellage") === "Unter der Erdoberfläche");
  const h = leseAntwort(K.baueAntwort(gebaeudeAdresse(181, -13, 226, 43)).body).find((m) => m.ringe.length === 2);
  pruefe("4 Ein Gebäude aus zwei Teilflächen kommt als gml:MultiSurface (die App liest jeden Außenring)", !!h && /<gml:MultiSurface /.test(h.roh));
  // Über das Kennzeichen
  const kz = leseAntwort(K.baueAntwort(kennzeichenAdresse(WERTE.A.id)).body);
  pruefe("4 Gespeicherte Abfrage „flst-by-kennzeichen“: A", kz.length === 1 && kz[0].feld("flstkennz") === WERTE.A.id && K.baueAntwort(kennzeichenAdresse(WERTE.A.id)).art === "kennzeichen");
  pruefe("4 … ein unbekanntes Kennzeichen: eine leere Antwort (die App meldet „nicht mehr zu finden“)", anzahlLaut(K.baueAntwort(kennzeichenAdresse("05254002600544______")).body) === 0);
  // Fremdes: eine Fehlermeldung des Dienstes (Status 400)
  const fremd = [
    `${K.DIENST}?SERVICE=WFS&REQUEST=GetCapabilities`,
    `${K.DIENST}?SERVICE=WFS&VERSION=2.0.0&REQUEST=DescribeFeatureType&TYPENAMES=ave:Flurstueck`,
    `${K.DIENST}?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=ave:Nutzung&SRSNAME=urn:ogc:def:crs:EPSG::25832&BBOX=${bbox(0, 0, 1, 1)}`,
    `${K.DIENST}?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=ave:Flurstueck&SRSNAME=EPSG:4326&BBOX=${bbox(0, 0, 1, 1)}`,
    `${K.DIENST}?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=ave:Flurstueck&SRSNAME=urn:ogc:def:crs:EPSG::25832&BBOX=51.8,8.2,51.9,8.3,urn:ogc:def:crs:EPSG::4326`,
    `${K.DIENST}?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&STOREDQUERY_ID=urn:unbekannt&kennzeichen=1`,
    "https://www.wfs.nrw.de/geobasis/wfs_nw_inspire-flurstuecke?SERVICE=WFS&REQUEST=GetFeature",
  ];
  const falsch = fremd.map((u) => K.baueAntwort(u)).filter((r) => !(r.art === "fremd" && r.status === 400 && /ExceptionReport/.test(r.body) && r.grund));
  pruefe("4 Alles Fremde (andere Anfrage, Objektart, Bezugssystem, Abfrage, anderer Dienst): Fehlermeldung mit Status 400, Art „fremd“", falsch.length === 0, falsch.map((r) => r.art + " " + r.status).join(", "));
});

// =========================================================================
// 5. Echt oder Nachbau
// =========================================================================
await teil("5 Modus", async () => {
  pruefe("5 Die Zeile im Nachbau heißt genau so", K.HINWEIS_NICHT_ERREICHBAR === "HINWEIS: Kataster nicht erreichbar – die Tests antworten aus dem Nachbau (erfundene Grundstücke)");
  pruefe("5 Ohne KATASTER muss erst geprüft werden", gleich(K.modusAusUmgebung({}), { modus: null, grund: null }));
  pruefe("5 KATASTER=nachbau / KATASTER=echt (auch groß geschrieben) erzwingen den Modus", gleich(K.modusAusUmgebung({ KATASTER: "nachbau" }), { modus: "nachbau", grund: "erzwungen" }) && gleich(K.modusAusUmgebung({ KATASTER: "Echt" }), { modus: "echt", grund: "erzwungen" }));
  pruefe("5 Von tests/browser.cjs geprüft: der Grund kommt mit (KATASTER_GRUND)", gleich(K.modusAusUmgebung({ KATASTER: "nachbau", KATASTER_GRUND: "nicht-erreichbar" }), { modus: "nachbau", grund: "nicht-erreichbar" }));
  let geworfen = "";
  try { K.modusAusUmgebung({ KATASTER: "vielleicht" }); } catch (e) { geworfen = e.message; }
  pruefe("5 Ein unbekannter Wert bricht mit einer Meldung ab", /Möglich sind KATASTER=echt und KATASTER=nachbau/.test(geworfen), geworfen);

  // Prüfen (nachgestellt): nicht erreichbar → Nachbau, mit der Zeile
  let gefragt = 0; const zeilen = [];
  let umgebung = {};
  let m = await K.modus({ umgebung, pruefe: async () => { gefragt++; return false; }, melde: (z) => zeilen.push(z) });
  pruefe("5 Kataster antwortet nicht: Nachbau – einmal geprüft, die HINWEIS-Zeile steht in der Ausgabe, das Ergebnis in der Umgebung", m === "nachbau" && gefragt === 1 && gleich(zeilen, [K.HINWEIS_NICHT_ERREICHBAR]) && umgebung.KATASTER === "nachbau" && umgebung.KATASTER_GRUND === "nicht-erreichbar", JSON.stringify({ m, gefragt, zeilen, umgebung }));
  // Ein Test, der danach startet (mit dieser Umgebung), prüft nicht noch einmal
  zeilen.length = 0;
  m = await K.modus({ umgebung, pruefe: async () => { gefragt++; return true; }, melde: (z) => zeilen.push(z) });
  pruefe("5 … ein Test, der danach mit dieser Umgebung startet, prüft nicht noch einmal und sagt dasselbe", m === "nachbau" && gefragt === 1 && gleich(zeilen, [K.HINWEIS_NICHT_ERREICHBAR]));
  // Erreichbar → echt
  umgebung = {}; zeilen.length = 0;
  m = await K.modus({ umgebung, pruefe: async () => true, melde: (z) => zeilen.push(z) });
  pruefe("5 Kataster antwortet: echt – und die Ausgabe sagt es", m === "echt" && umgebung.KATASTER === "echt" && gleich(zeilen, [K.HINWEIS_ECHT]));
  // Erzwungen → nicht geprüft
  umgebung = { KATASTER: "nachbau" }; zeilen.length = 0; gefragt = 0;
  m = await K.modus({ umgebung, pruefe: async () => { gefragt++; return true; }, melde: (z) => zeilen.push(z) });
  pruefe("5 KATASTER=nachbau: kein Prüfen, eigene HINWEIS-Zeile", m === "nachbau" && gefragt === 0 && gleich(zeilen, [K.HINWEIS_ERZWUNGEN]));
  umgebung = { KATASTER: "echt" }; zeilen.length = 0;
  m = await K.modus({ umgebung, pruefe: async () => { gefragt++; return false; }, melde: (z) => zeilen.push(z) });
  pruefe("5 KATASTER=echt: kein Prüfen, keine Zeile (alles wie bisher)", m === "echt" && gefragt === 0 && zeilen.length === 0);
  pruefe("5 Die Prüfung fragt GetCapabilities beim echten Dienst, Zeitgrenze 8 s", K.PRUEF_ADRESSE === "https://www.wfs.nrw.de/geobasis/wfs_nw_alkis_vereinfacht?SERVICE=WFS&REQUEST=GetCapabilities" && K.PRUEF_ZEITGRENZE_MS === 8000);
});

// =========================================================================
// 6. Einhängen in eine Seite, weiter(), kennzeichne()
// =========================================================================
await teil("6 Einhängen", async () => {
  pruefe("6 Das Muster trifft alles auf www.wfs.nrw.de – nicht das Luftbild (www.wms.nrw.de) und nicht die Adresssuche", K.MUSTER.test(K.DIENST + "?x=1") && K.MUSTER.test("https://www.wfs.nrw.de/anderes") && !K.MUSTER.test("https://www.wms.nrw.de/geobasis/wms_nw_dop?x") && !K.MUSTER.test("https://nominatim.openstreetmap.org/search?q=www.wfs.nrw.de/"));
  pruefe("6 Das Muster ist ein regulärer Ausdruck – ein page.unroute('**/www.wfs.nrw.de/**') eines Tests entfernt ihn nicht", K.MUSTER instanceof RegExp);
  // Eine nachgestellte Seite: merkt sich die Regel und spielt Anfragen durch
  const seite = { regeln: [], route: async (muster, handler) => seite.regeln.push({ muster, handler }) };
  const dienst = K.katasterNachbau();
  await dienst.anbinden(seite);
  const durch = async (url) => {
    const ergebnis = {};
    const route = { request: () => ({ url: () => url }), fulfill: async (a) => { ergebnis.fulfill = a; }, abort: async () => { ergebnis.abort = true; } };
    await seite.regeln[0].handler(route);
    return ergebnis;
  };
  const [x, y] = ortVon(640, 310);
  const r1 = await durch(flurstueckAdresse(x - 1, y - 1, x + 1, y + 1));
  const r2 = await durch(`${K.DIENST}?SERVICE=WFS&REQUEST=GetCapabilities`);
  pruefe("6 Eingehängt: eine Regel mit dem Muster; sie beantwortet den Tipp auf A (Status 200, XML)", seite.regeln.length === 1 && seite.regeln[0].muster === K.MUSTER && r1.fulfill && r1.fulfill.status === 200 && /Beispielweg 5/.test(r1.fulfill.body));
  pruefe("6 Gezählt wird jede Anfrage, nach Art; Fremdes landet in „fehler“", dienst.anfragen === 2 && dienst.zahl("flurstuecke") === 1 && dienst.zahl("fremd") === 1 && dienst.fehler.length === 1 && r2.fulfill.status === 400, JSON.stringify(dienst.fehler));
  // weiter(): echt → continue, Nachbau → fallback
  const aufrufe = [];
  const route = { continue: () => aufrufe.push("continue"), fallback: () => aufrufe.push("fallback") };
  const vorher = process.env.KATASTER;
  delete process.env.KATASTER;
  K.weiter(route);
  process.env.KATASTER = "nachbau";
  K.weiter(route);
  const name = K.kennzeichne("B4 Name und „2.146 m²“ für Mozartstraße 3", [["Mozartstraße 3", WERTE.A.lage], ["2.146", "2.534"]]);
  process.env.KATASTER = "echt";
  const nameEcht = K.kennzeichne("B4 Name und „2.146 m²“ für Mozartstraße 3", [["Mozartstraße 3", WERTE.A.lage]]);
  if (vorher === undefined) delete process.env.KATASTER; else process.env.KATASTER = vorher;
  pruefe("6 weiter(): im echten Modus ins Netz (continue), im Nachbau an den Nachbau (fallback)", aufrufe.join(",") === "continue,fallback", aufrufe.join(","));
  pruefe("6 kennzeichne(): im Nachbau die Werte der erfundenen Welt und „[Nachbau]“, im echten Modus unverändert", name === "B4 Name und „2.534 m²“ für Beispielweg 5 [Nachbau]" && nameEcht === "B4 Name und „2.146 m²“ für Mozartstraße 3", `${name} | ${nameEcht}`);
});

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
