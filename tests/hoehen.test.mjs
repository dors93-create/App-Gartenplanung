// =========================================================================
// Test des Bausteins src/hoehen.js – ohne Browser, ohne Netz
// -------------------------------------------------------------------------
// Geprüft: die Höhenstufen und ihre Farben; der Farbstil (SLD) und die
// Anfrage-Adresse (4 Bildpunkte je Meter, die Adresse des Dienstes als
// Option, Zeichen für Zeichen so, wie der Dienst sie am 23.12.2026
// angenommen hat); der Ausschnitt um die Flurstücke und die Obergrenze; das
// Zusammenfassen von je 2 × 2 Bildpunkten zu einer 0,5-m-Zelle; der eigene
// PNG-Leser; die echten Bilder der Live-Probe; ein ganz durchsichtiges Bild
// (Standardbild ohne alles über 1 m); der Stand der Daten; und der ganze
// Ablauf von ladeHoehen mit einem nachgebauten Dienst – auch, wenn etwas
// schiefgeht (Rückfall, ein hängender Stand der Daten), und der Leseweg
// (PNG-Leser vor Canvas).
//
// Die Testdaten liegen in tests/daten/hoehen/:
//   A_coesfeld_block.png               echtes Höhenbild eines Wohnblocks in
//                                      Coesfeld, 102 m × 102 m, 0,25 m je
//                                      Bildpunkt, unser Farbstil
//   B_coesfeld_ausschnitt.png          ein Ausschnitt daraus (62 m × 60 m),
//                                      eigene Anfrage
//   D_coesfeld_ausschnitt_standard.png derselbe Ausschnitt als Standardbild
//                                      (der Rückfall)
//     Zu jedem dieser Bilder eine kleine JSON-Datei: Rahmen, die Anfrage,
//     die Prüfsumme der Bildpunkte und Probe-Punkte – unabhängig von
//     hoehen.js mit Python/Pillow aus derselben Datei gelesen.
//   coesfeld_info.xml, coesfeld_info_text_2026-12-10.txt,
//   hiltrup_info_2026-12-10.xml        echte Antworten zum Stand der Daten
//   hiltrup_standard_2026-12-10.png    Standardbild einer anderen Kachel
//                                      (4 Bit; aus der Recherche)
//   coesfeld_altes_farbschema_….png    ein Bild mit fremdem Farbschema
//                                      (aus der Recherche)
// Aufruf: npm test (oder node tests/hoehen.test.mjs)
// =========================================================================
import fs from "node:fs";
import { createHash } from "node:crypto";
import { isDeepStrictEqual as gleich } from "node:util";
import { schreibePng } from "./png-schreiben.mjs";

const H = await import(new URL("../src/hoehen.js", import.meta.url).href);
const DATEN = new URL("./daten/hoehen/", import.meta.url);
const lies = (name) => fs.readFileSync(new URL(name, DATEN));
const liesJson = (name) => JSON.parse(lies(name).toString("utf-8"));

// Die Adresse des Dienstes. In der App steht sie oben in main.js
// (NDOM_WMS_URL) und kommt als Option „dienst“ zu hoehen.js.
const DIENST = "https://www.wms.nrw.de/geobasis/wms_nw_ndom";

let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };
const wirft = async (f, grund) => { try { await f(); return false; } catch (e) { return e instanceof H.HoehenFehler && (!grund || e.grund === grund); } };
// Fehlt die Adresse des Dienstes, ist das ein Fehler im Programm – ein
// gewöhnlicher Fehler, kein HoehenFehler.
const ohneDienstFehler = (f) => { try { f(); return false; } catch (e) { return !(e instanceof H.HoehenFehler) && /Dienst/.test(e.message); } };
const zahlDe = (z) => z.toLocaleString("de-DE");

// -------------------------------------------------------------------------
// Hilfen für Bilder
// -------------------------------------------------------------------------
// Aus Zell-Farben (4 Werte je Zelle) ein Bild machen, wie der Dienst es mit
// 0,25 m je Bildpunkt schickt: jede Zelle als 2 × 2 gleiche Bildpunkte.
function zweiMalZwei(zellen, spalten, zeilen) {
  const breite = 2 * spalten, hoehe = 2 * zeilen;
  const rgba = new Uint8ClampedArray(breite * hoehe * 4);
  for (let y = 0; y < zeilen; y++) {
    for (let x = 0; x < spalten; x++) {
      const farbe = zellen.subarray(4 * (y * spalten + x), 4 * (y * spalten + x) + 4);
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) rgba.set(farbe, 4 * ((2 * y + dy) * breite + 2 * x + dx));
    }
  }
  return { breite, hoehe, rgba };
}

// Ein Rechteck aus einem Bild ausschneiden (in Bildpunkten).
function ausschneiden(bild, x0, y0, breite, hoehe) {
  if (x0 < 0 || y0 < 0 || x0 + breite > bild.breite || y0 + hoehe > bild.hoehe) {
    throw new Error(`Der Ausschnitt liegt nicht im Bild (${x0}, ${y0}, ${breite} × ${hoehe}).`);
  }
  const rgba = new Uint8ClampedArray(breite * hoehe * 4);
  for (let y = 0; y < hoehe; y++) {
    const von = 4 * ((y0 + y) * bild.breite + x0);
    rgba.set(bild.rgba.subarray(von, von + 4 * breite), 4 * y * breite);
  }
  return { breite, hoehe, rgba };
}

// Wie viele Bildpunkte tragen eine gültige Farbe? fein: eine unserer Farben,
// ganz deckend. grob: eine Farbe des Standardbilds oder ganz durchsichtig.
function gueltigeBildpunkte(bild, fein) {
  const px = bild.rgba;
  let n = 0;
  for (let k = 0; k < px.length; k += 4) {
    const a = px[k + 3];
    if (fein ? a === 255 && H.stufeAusFarbe(px[k], px[k + 1], px[k + 2]) >= 0 : a === 0 || (a === 255 && H.grobeStufeAusFarbe(px[k], px[k + 1], px[k + 2]) > 0)) n++;
  }
  return n;
}

// Wie oft sind zwei benachbarte Zellen gleich hoch – getrennt nach geraden
// und ungeraden Stellen (in %)? Bei einem 1-m-Raster (je 2 × 2 Zellen
// gleich) wären es an geraden Stellen 100 %. Gezählt wird nur, wo eine der
// beiden Zellen mindestens 1 m hoch ist – auf flachem Rasen sind Nachbarn
// ohnehin gleich. Rückgabe: { waagerecht: [gerade, ungerade], senkrecht: … }
function nachbarnGleich(g) {
  const zahl = { waagerecht: [[0, 0], [0, 0]], senkrecht: [[0, 0], [0, 0]] }; // je Stelle [gleich, alle]
  const zaehle = (t, a, b) => { if (a >= 1 || b >= 1) { t[1]++; if (a === b) t[0]++; } };
  const v = (x, y) => g.werte[y * g.spalten + x];
  for (let y = 0; y < g.zeilen; y++) {
    for (let x = 0; x < g.spalten; x++) {
      if (x + 1 < g.spalten) zaehle(zahl.waagerecht[x % 2], v(x, y), v(x + 1, y));
      if (y + 1 < g.zeilen) zaehle(zahl.senkrecht[y % 2], v(x, y), v(x, y + 1));
    }
  }
  const anteil = ([gleich, alle]) => Math.round((1000 * gleich) / Math.max(1, alle)) / 10;
  return { waagerecht: zahl.waagerecht.map(anteil), senkrecht: zahl.senkrecht.map(anteil) };
}

// -------------------------------------------------------------------------
// Höhenstufen und Farben
// -------------------------------------------------------------------------
const S = H.FEINE_STUFEN, G = H.GRENZEN;
pruefe("Stufen: 95 feine Stufen, lückenlos und aufsteigend von −1000 bis 1000 m", S.length === 95 && G[0] === -1000 && G[G.length - 1] === 1000 && S.every((s, i) => s.unten === G[i] && s.oben === G[i + 1] && s.oben > s.unten), `${S.length} Stufen`);
const breite = (von, bis) => [...new Set(S.filter((s) => s.unten >= von && s.oben <= bis).map((s) => +(s.oben - s.unten).toFixed(3)))];
pruefe("Stufen: 0,1 m von −0,5 bis 3 m, 0,25 m bis 10 m, 0,5 m bis 15 m, 1 m bis 30 m, 5 m bis 50 m", JSON.stringify([breite(-0.5, 3), breite(3, 10), breite(10, 15), breite(15, 30), breite(30, 50)]) === JSON.stringify([[0.1], [0.25], [0.5], [1], [5]]));
pruefe("Stufen: keine Rundungsreste (0,3 ist 0,3)", G.every((g) => Number.isInteger(Math.round(g * 100)) && Math.abs(g * 100 - Math.round(g * 100)) < 1e-9) && G.includes(0.3) && G.includes(6.25));
pruefe("Stufen: alle Grenzen der groben Klassen sind auch feine Grenzen", [1, 1.5, 3, 5, 10, 15, 20, 25, 50].every((g) => G.includes(g)));
pruefe("Stufen: Mitte, bei den offenen Rändern die innere Grenze", S[S.findIndex((s) => s.unten === 2.3)].mitte === 2.35 && S[0].mitte === -1 && S[S.length - 1].mitte === 50 && S[S.findIndex((s) => s.unten === 6)].mitte === 6.125);
const farben = S.map((_, i) => H.farbeFuerStufe(i).join(","));
pruefe("Farben: jede Stufe hat ihre eigene Farbe, jede liest sich zurück", new Set(farben).size === S.length && S.every((_, i) => H.stufeAusFarbe(...H.farbeFuerStufe(i)) === i));
pruefe("Farben: Farben des Standardbilds, Schwarz, Weiß und leicht veränderte Farben sind keine feinen Stufen", H.GROBE_STUFEN.slice(1).every((s) => H.stufeAusFarbe(...s.farbe) === -1) && H.stufeAusFarbe(0, 0, 0) === -1 && H.stufeAusFarbe(255, 255, 255) === -1 && H.stufeAusFarbe(33, 222, 91) === -1 && H.stufeAusFarbe(34, 222, 90) === -1 && H.stufeAusFarbe(95, 160, 90) === -1);
let zufallTreffer = 0;
for (let i = 0; i < 100000; i++) { const r = (i * 7919) % 256, g = (i * 104729) % 256, b = (i * 1299709) % 256; if (H.stufeAusFarbe(r, g, b) >= 0) zufallTreffer++; }
pruefe("Farben: von 100.000 beliebigen Farben gelten fast keine als Stufe (Prüfmuster)", zufallTreffer < 100, `${zufallTreffer} Treffer`);
pruefe("Farben: die neun Farben des Standardbilds lesen sich als grobe Klassen", H.GROBE_STUFEN.slice(1).every((s, i) => H.grobeStufeAusFarbe(...s.farbe) === i + 1) && H.grobeStufeAusFarbe(0, 0, 0) === -1);

// -------------------------------------------------------------------------
// Farbstil (SLD) und Adresse
// -------------------------------------------------------------------------
const sld = H.farbstil();
const eintraege = [...sld.matchAll(/<ColorMapEntry color="#([0-9a-f]{6})" quantity="([^"]+)"\/>/g)];
pruefe("Farbstil: 96 Einträge – je Grenze einer, mit der Farbe der Stufe darüber", eintraege.length === 96 && eintraege.every(([, hex, q], i) => Number(q) === H.stilGrenze(G[i]) && hex === H.farbeFuerStufe(Math.min(i, 94)).map((z) => z.toString(16).padStart(2, "0")).join("")));
const innen = eintraege.slice(1, -1).map(([, , q]) => Number(q));
pruefe("Farbstil: Grenzen einen halben Zentimeter unter den runden Werten (0,095 statt 0,1) – kein ganzer Zentimeter liegt auf einer Grenze", innen.every((q, i) => Math.abs(q - (G[i + 1] - 0.005)) < 1e-9 && Math.abs((q * 100) % 1) > 0.49 && Math.abs((q * 100) % 1) < 0.51) && eintraege[0][2] === "-1000" && eintraege[95][2] === "1000", innen.slice(0, 4).join(" "));
pruefe("Farbstil: für die Ebene nw_ndom, SLD 1.0.0", sld.startsWith('<StyledLayerDescriptor version="1.0.0" xmlns="http://www.opengis.net/sld"><NamedLayer><Name>nw_ndom</Name>') && sld.endsWith("</StyledLayerDescriptor>"));
const rahmenTest = H.mitGroesse({ west: 373295, sued: 5757165, ost: 373491, nord: 5757345 }); // 196 m × 180 m
const adresse = H.hoehenAdresse(rahmenTest, { dienst: DIENST });
const p = Object.fromEntries(new URL(adresse).searchParams);
pruefe("Adresse: unter 7.000 Zeichen", adresse.length < 7000, `${adresse.length} Zeichen`);
pruefe("Adresse: kommt beim Dienst als genau dieser Farbstil an („+“ = Leerzeichen, %-Zeichen)", p.SLD_BODY === sld);
pruefe("Adresse: GetMap 1.1.1, EPSG:25832, BBOX West,Süd,Ost,Nord, 4 Bildpunkte je Meter (196 m × 180 m → 784 × 720), PNG mit Transparenz", p.SERVICE === "WMS" && p.VERSION === "1.1.1" && p.REQUEST === "GetMap" && p.LAYERS === "nw_ndom" && p.SRS === "EPSG:25832" && p.BBOX === "373295,5757165,373491,5757345" && p.WIDTH === "784" && p.HEIGHT === "720" && p.FORMAT === "image/png" && p.TRANSPARENT === "TRUE" && !("STYLES" in p), JSON.stringify({ ...p, SLD_BODY: "…" }));
const grobAdresse = Object.fromEntries(new URL(H.hoehenAdresse(rahmenTest, { dienst: DIENST, stil: null })).searchParams);
pruefe("Adresse ohne Farbstil (Rückfall): STYLES leer, kein SLD_BODY, gleiche Größe", grobAdresse.STYLES === "" && !("SLD_BODY" in grobAdresse) && grobAdresse.BBOX === p.BBOX && grobAdresse.WIDTH === "784" && grobAdresse.HEIGHT === "720");
pruefe("knapp kodieren: & + % # < > \" und Leerzeichen; „/“ und „=“ bleiben", H.knappKodieren('a b&c+d%e#f<g>h"i/j=k') === "a+b%26c%2Bd%25e%23f%3Cg%3Eh%22i/j=k" && new URLSearchParams("x=" + H.knappKodieren('a b&c+d%e#f<g>h"i/j=k')).get("x") === 'a b&c+d%e#f<g>h"i/j=k');
pruefe("Adresse: zu lang → Fehler statt Anfrage", await wirft(() => H.hoehenAdresse(rahmenTest, { dienst: DIENST, stil: sld + " ".repeat(1000).replace(/ /g, "<x/>") }), "adresse-zu-lang"));
const info = Object.fromEntries(new URL(H.standAdresse(DIENST, [373383, 5757255])).searchParams);
pruefe("Stand: GetFeatureInfo auf nw_ndom_info genau am Punkt, als GML", info.REQUEST === "GetFeatureInfo" && info.LAYERS === "nw_ndom_info" && info.QUERY_LAYERS === "nw_ndom_info" && info.CRS === "EPSG:25832" && info.BBOX === "373333.0,5757205.0,373433.0,5757305.0" && info.I === "50" && info.J === "50" && info.INFO_FORMAT === "application/vnd.ogc.gml");
const andererDienst = "https://beispiel.invalid/wms_nw_ndom";
pruefe("Adresse: der Dienst kommt als Option – eine andere Adresse wird genau so benutzt", H.hoehenAdresse(rahmenTest, { dienst: andererDienst }) === adresse.replace(DIENST, andererDienst) && H.standAdresse(andererDienst, [1, 2]).startsWith(andererDienst + "?SERVICE=WMS&"));
pruefe("Adresse: ohne Dienst → Fehler im Programm (kein HoehenFehler, keine Ersatz-Adresse)", ohneDienstFehler(() => H.hoehenAdresse(rahmenTest)) && ohneDienstFehler(() => H.hoehenAdresse(rahmenTest, { dienst: " " })) && ohneDienstFehler(() => H.standAdresse(undefined, [1, 2])));
const quelltext = fs.readFileSync(new URL("../src/hoehen.js", import.meta.url), "utf-8");
pruefe("Baustein: keine feste Adresse des Dienstes (sie steht in main.js); standText gibt es nicht mehr", !/wms\.nrw\.de/.test(quelltext) && !("NDOM_DIENST" in H) && !("standText" in H));
// Die Anfragen der Live-Probe (Bauplan, 23.12.2026): Unsere Adressen müssen
// genau die sein, die der Dienst damals angenommen hat.
for (const [buchstabe, name] of [["A", "A_coesfeld_block"], ["B", "B_coesfeld_ausschnitt"], ["D", "D_coesfeld_ausschnitt_standard"]]) {
  const probe = liesJson(name + ".json");
  const adr = H.hoehenAdresse(H.mitGroesse(probe.rahmen), { dienst: DIENST, stil: probe.genau === "grob" ? null : undefined });
  pruefe(`Adresse für ${buchstabe}: Zeichen für Zeichen die Anfrage, die der Dienst am 23.12.2026 angenommen hat (${zahlDe(probe.anfrage.length)} Zeichen)`, adr === probe.anfrage, `${adr.length} Zeichen`);
}

// Der Dienst als Nachbau: Wie MapServer den Farbstil liest (jede Klasse von
// ihrer Grenze bis vor die nächste, die letzte nur genau ihr Wert), färben
// wir erfundene Höhen ein – und lesen sie zurück. Jede Höhe muss in ihrer
// Stufe landen. Die Höhen sind ganze Zentimeter, wie im echten Höhenmodell.
// Mit „eimer“ rechnet der Nachbau wie MapServer bei Gleitkomma-Rastern: Er
// teilt den Bereich zwischen kleinstem und größtem Wert des Ausschnitts in
// 65.536 „Eimer“ und ordnet jeden Wert nach der Mitte seines Eimers ein.
// Werte genau auf einer Grenze landen so je nach Ausschnitt mal darunter,
// mal darüber – das haben die echten Anfragen gezeigt.
// Rückgabe: die Farbe je Wert (4 Zahlen je Zelle).
function nachbauDienst(sldText, hoehen, { eimer = 0 } = {}) {
  const klassen = [...sldText.matchAll(/color="#(..)(..)(..)" quantity="([^"]+)"/g)].map(([, r, g, b, q]) => ({ farbe: [r, g, b].map((h) => parseInt(h, 16)), q: Number(q) }));
  const roh = hoehen.map((h) => Math.fround(h)); // MapServer liest die Werte als float32
  const endlich = roh.filter((h) => Number.isFinite(h) && Math.abs(h) < 1e6);
  const min = Math.min(...endlich), max = Math.max(...endlich), verhaeltnis = eimer / (max - min);
  const rgba = new Uint8ClampedArray(hoehen.length * 4);
  roh.forEach((h, k) => {
    if (Number.isNaN(h)) return;
    let wert = h;
    if (eimer) {
      let e = Math.floor((h - min) * verhaeltnis);
      if (e === eimer) e = eimer - 1;
      wert = Math.fround(min + (e + 0.5) / verhaeltnis);
    }
    let f = null;
    for (let i = 0; i < klassen.length; i++) {
      const letzte = i === klassen.length - 1;
      if ((!letzte && wert >= klassen[i].q && wert < klassen[i + 1].q) || (letzte && wert === klassen[i].q)) { f = klassen[i].farbe; break; }
    }
    if (f) rgba.set([...f, 255], 4 * k);
  });
  return rgba;
}
const testHoehen = [];
for (let i = 0; i < 5000; i++) testHoehen.push(Math.round(((i * 7919) % 6000) - 400) / 100); // −4 bis 56 m, ganze Zentimeter
testHoehen.push(...G.slice(1, -1), 0, -0.05, 2.99, 3, NaN, -2000, 5000); // Grenzen, Sonderfälle
// Eine lange Liste von Zell-Farben als Bild mit höchstens 100 Zellen je
// Zeile (der Rest der letzten Zeile bleibt durchsichtig), jede Zelle als
// 2 × 2 Bildpunkte – Zelle k bleibt Index k im Gitter.
function alsBild(zellen, n) {
  const sp = Math.min(100, n), ze = Math.ceil(n / sp);
  const voll = new Uint8ClampedArray(sp * ze * 4);
  voll.set(zellen.subarray(0, n * 4));
  return [zweiMalZwei(voll, sp, ze), H.mitGroesse({ west: 0, sued: 0, ost: sp / 2, nord: ze / 2 })];
}
const nachbau = nachbauDienst(new URL(adresse).searchParams.get("SLD_BODY"), testHoehen);
const nbGitter = H.gitterAusBild(...alsBild(nachbau, testHoehen.length));
const falschEingeordnet = testHoehen.filter((h, k) => { const s = nbGitter.stufe[k]; if (Number.isNaN(h) || h < -1000 || h > 1000) return s !== H.KEINE_DATEN; const st = S[s]; return !st || !(h >= st.unten && (h < st.oben || (h === 1000 && st.oben === 1000))); });
pruefe("Nachbau des Diensts: jede Höhe landet in ihrer Stufe (auch genau auf Grenzen); NaN, −2000 m und 5000 m bleiben ohne Daten", falschEingeordnet.length === 0 && nbGitter.genau === "fein", `${falschEingeordnet.length} falsch: ${falschEingeordnet.slice(0, 5)}`);
const fehlerMax = Math.max(...testHoehen.map((h, k) => (h >= -1 && h <= 50 ? Math.abs(nbGitter.werte[k] - h) : 0)));
pruefe("Nachbau: zwischen −1 und 50 m liegt der gelesene Wert höchstens eine halbe Stufe (≤ 2,5 m, bis 3 m ≤ 0,05 m) daneben", fehlerMax <= 2.5 && testHoehen.every((h, k) => !(h >= -0.5 && h < 3) || Math.abs(nbGitter.werte[k] - h) <= 0.0501), `größte Abweichung ${fehlerMax.toFixed(3)} m`);
// Zwei Ausschnitte derselben Stelle mit anderem kleinsten/größten Wert (wie
// Flurstück und Block): mit den Grenzen genau auf 0,1 m springen Werte auf
// Grenzen in die Nachbarstufe, mit dem halben Zentimeter Versatz nie.
{
  const werteA = [], werteB = [];
  for (let i = 0; i < 6000; i++) werteA.push(Math.round(((i * 104729) % 3000) - 20) / 100); // −0,2 bis 29,8 m
  for (let i = 0; i < 600; i++) werteA.push(Math.round(i % 100) / 10); // viele Werte genau auf 0,1-m-Grenzen
  werteA.push(-1.37, 34.12); // Ausreißer nur im großen Ausschnitt
  const gemeinsam = werteA.length - 2;
  werteB.push(...werteA.slice(0, gemeinsam));
  let i = 0;
  const sldOhneVersatz = sld.replace(/quantity="[^"]+"/g, () => `quantity="${G[i++]}"`);
  const zaehleSpruenge = (stil) => {
    const a = nachbauDienst(stil, werteA, { eimer: 65536 }), b = nachbauDienst(stil, werteB, { eimer: 65536 });
    let spruenge = 0, falsch = 0;
    const gA = H.gitterAusBild(...alsBild(a, werteA.length));
    for (let k = 0; k < gemeinsam; k++) {
      if (a[4 * k] !== b[4 * k]) spruenge++;
      const st = S[gA.stufe[k]];
      if (!(werteA[k] >= st.unten - 1e-9 && werteA[k] < st.oben - 1e-9)) falsch++;
    }
    return { spruenge, falsch };
  };
  const ohne = zaehleSpruenge(sldOhneVersatz), mit = zaehleSpruenge(sld);
  pruefe("Nachbau mit 65.536 Eimern: Grenzen genau auf 0,1 m → Werte springen zwischen zwei Ausschnitten in die Nachbarstufe", ohne.spruenge > 0, `${ohne.spruenge} Sprünge von ${gemeinsam}, ${ohne.falsch} außerhalb ihrer Stufe`);
  pruefe("… mit dem halben Zentimeter Versatz: kein einziger Sprung, jeder Zentimeter-Wert in seiner Stufe", mit.spruenge === 0 && mit.falsch === 0, `${mit.spruenge} Sprünge, ${mit.falsch} falsch`);
}

// -------------------------------------------------------------------------
// Ausschnitt
// -------------------------------------------------------------------------
const flurstueck = { ring25832: [[373335.7, 5757269.1], [373386.4, 5757274.0], [373383.0, 5757299.4], [373338.0, 5757295.0], [373335.7, 5757269.1]] };
const r = H.rahmenUm([flurstueck]);
pruefe("Ausschnitt: Flurstück plus 15 m Rand, nach außen auf ganze Meter; Größe in 0,5-m-Zellen", r.west === 373320 && r.sued === 5757254 && r.ost === 373402 && r.nord === 5757315 && r.spalten === 164 && r.zeilen === 122, JSON.stringify(r));
const r2 = H.rahmenUm([flurstueck, { ring25832: [[373400, 5757300], [373410, 5757300], [373410, 5757310], [373400, 5757300]] }], 0);
pruefe("Ausschnitt: mehrere Flurstücke, ohne Rand", r2.west === 373335 && r2.ost === 373410 && r2.sued === 5757269 && r2.nord === 5757310 && r2.spalten === 150 && r2.zeilen === 82, JSON.stringify(r2));
pruefe("Ausschnitt: ohne Umriss, zu groß (über 500 m) → Fehler mit Grund", (await wirft(() => H.rahmenUm([]), "kein-grundstueck")) && (await wirft(() => H.rahmenUm([{ ring25832: [] }]), "kein-grundstueck")) && (await wirft(() => H.rahmenUm([{ ring25832: [[0, 0], [480, 10]] }]), "zu-gross")) && !(await wirft(() => H.rahmenUm([{ ring25832: [[0, 0], [469, 10]] }]))));
pruefe("Ausschnitt: Mitte", JSON.stringify(H.mitteVon(r)) === JSON.stringify([373361, 5757284.5]));
{
  const r500 = H.rahmenUm([{ ring25832: [[0, 0], [470, 10]] }]); // 470 m + 2 × 15 m Rand = 500 m
  const p500 = Object.fromEntries(new URL(H.hoehenAdresse(r500, { dienst: DIENST })).searchParams);
  pruefe("Obergrenze: 500 m je Seite samt Rand = 1.000 Zellen = 2.000 Bildpunkte – geht noch; 501 m nicht", r500.spalten === 1000 && p500.WIDTH === "2000" && H.MAX_SEITE_ZELLEN === 1000 && H.BILDPUNKT_M === 0.25 && H.BILDPUNKTE_JE_ZELLE === 2 && (await wirft(() => H.rahmenUm([{ ring25832: [[0, 0], [470.5, 10]] }]), "zu-gross")) && (await wirft(() => H.mitGroesse({ west: 0, sued: 0, ost: 10, nord: 500.5 }), "zu-gross")), `${r500.spalten} Zellen, WIDTH ${p500.WIDTH}`);
}

// -------------------------------------------------------------------------
// Vom Bild zum Gitter: 0,25 m je Bildpunkt, 2 × 2 Bildpunkte je Zelle
// -------------------------------------------------------------------------
{
  // 6 × 4 Zellen (3 m × 2 m) mit lauter verschiedenen Stufen – als Bild
  // 12 × 8 Bildpunkte.
  const sp = 6, ze = 4, stufen = Array.from({ length: sp * ze }, (_, k) => (k * 7) % 95);
  const zellen = new Uint8ClampedArray(sp * ze * 4);
  stufen.forEach((s, k) => zellen.set([...H.farbeFuerStufe(s), 255], 4 * k));
  const rahmen = H.mitGroesse({ west: 1000, sued: 2000, ost: 1003, nord: 2002 });
  const g = H.gitterAusBild(zweiMalZwei(zellen, sp, ze), rahmen);
  pruefe("0,25 m je Bildpunkt: ein Bild von 12 × 8 Bildpunkten wird ein Gitter von 6 × 4 Zellen zu 0,5 m – Zelle für Zelle die richtige Stufe", g.spalten === 6 && g.zeilen === 4 && g.zelle === 0.5 && g.genau === "fein" && stufen.every((s, k) => g.stufe[k] === s && g.werte[k] === Math.fround(S[s].mitte)) && gleich(g.zaehlung, { daten: 24, leer: 0, fremd: 0, ungleich: 0 }), JSON.stringify(g.zaehlung));
  pruefe("… und liegt richtig: die Zelle unter einem Punkt (Nordwest-Ecke, Südost-Ecke)", H.stufeBei(g, 1000.1, 2001.9) === S[stufen[0]] && H.stufeBei(g, 1002.9, 2000.1) === S[stufen[23]]);
  // Ein anderer Bildpunkt als der linke obere weicht ab.
  const bild = zweiMalZwei(zellen, sp, ze);
  bild.rgba.set([...H.farbeFuerStufe(50), 255], 4 * (0 * 12 + 1)); // rechts oben im Block der Zelle (0, 0)
  bild.rgba.set([0, 0, 0, 0], 4 * (3 * 12 + 4)); //                   links unten im Block der Zelle (2, 1)
  const g2 = H.gitterAusBild(bild, rahmen);
  pruefe("2 × 2-Prüfung: weicht ein anderer Bildpunkt des Blocks ab, zählt die Zelle als ungleich – die Höhe kommt vom linken oberen", g2.zaehlung.ungleich === 2 && g2.zaehlung.fremd === 0 && g2.stufe[0] === stufen[0] && g2.stufe[1 * 6 + 2] === stufen[8], JSON.stringify(g2.zaehlung));
  // Durchsichtig mit verschiedener (unsichtbarer) Farbe.
  const ohneDaten = zellen.slice();
  ohneDaten.set([0, 0, 0, 0], 0);
  const bild3 = zweiMalZwei(ohneDaten, sp, ze);
  bild3.rgba.set([200, 100, 50, 0], 4 * 1); // rechts oben im Block der Zelle (0, 0)
  const g3 = H.gitterAusBild(bild3, rahmen);
  pruefe("2 × 2-Prüfung: durchsichtig ist durchsichtig – auch mit anderer, unsichtbarer Farbe (keine Daten, nicht ungleich)", g3.zaehlung.ungleich === 0 && g3.zaehlung.leer === 1 && Number.isNaN(g3.werte[0]), JSON.stringify(g3.zaehlung));
  // Das ganze Raster um einen Bildpunkt nach Osten verschoben.
  const bild4 = zweiMalZwei(zellen, sp, ze);
  const verschoben = new Uint8ClampedArray(bild4.rgba.length);
  for (let y = 0; y < 8; y++) for (let x = 1; x < 12; x++) verschoben.set(bild4.rgba.subarray(4 * (y * 12 + x - 1), 4 * (y * 12 + x)), 4 * (y * 12 + x));
  const g4 = H.gitterAusBild({ breite: 12, hoehe: 8, rgba: verschoben }, rahmen);
  pruefe("2 × 2-Prüfung: liegt das Raster um einen Bildpunkt verschoben, fällt es auf (jeder Block ungleich)", g4.zaehlung.ungleich === 24, JSON.stringify(g4.zaehlung));
  pruefe("Bild mit nur einem Bildpunkt je Zelle (0,5 m je Bildpunkt, der alte Weg) → Fehler „bild-lesen“ (falsche Größe)", await wirft(() => H.gitterAusBild({ breite: 6, hoehe: 4, rgba: zellen }, rahmen), "bild-lesen"));
}

// -------------------------------------------------------------------------
// Eigener PNG-Leser
// -------------------------------------------------------------------------
const zufall = (n, max, saat) => Array.from({ length: n }, (_, i) => Math.floor(((Math.sin(i * 12.9898 + saat) * 43758.5453) % 1 + 1) % 1 * max));
const vergleichePng = async (bild, soll) => { const b = await H.pngZuRgba(schreibePng(bild)); return b.breite === bild.breite && b.hoehe === bild.hoehe && b.rgba.every((v, i) => v === soll[i]); };
{
  const BR = 37, HO = 23; // ungerade Größen: Zeilenenden prüfen
  const pal = Array.from({ length: 200 }, (_, i) => [i, (i * 3) % 256, 255 - i]);
  const idx = zufall(BR * HO, 200, 1), alpha = pal.map((_, i) => (i % 10 === 0 ? 0 : 255));
  const soll = new Uint8ClampedArray(BR * HO * 4); idx.forEach((i, k) => soll.set([...pal[i], alpha[i]], 4 * k));
  let alleFilter = true;
  for (let f = 0; f <= 4; f++) alleFilter = alleFilter && (await vergleichePng({ breite: BR, hoehe: HO, farbtyp: 3, punkte: idx, palette: pal, alpha, filter: () => f }, soll));
  pruefe("PNG-Leser: Palette 8 Bit mit Transparenz, jeder der fünf Filter", alleFilter);
  for (const tiefe of [1, 2, 4]) {
    const n = 1 << tiefe; const i2 = zufall(BR * HO, n, tiefe); const p2 = pal.slice(0, n); const s2 = new Uint8ClampedArray(BR * HO * 4); i2.forEach((i, k) => s2.set([...p2[i], 255], 4 * k));
    pruefe(`PNG-Leser: Palette ${tiefe} Bit (mehrere Punkte je Byte)`, await vergleichePng({ breite: BR, hoehe: HO, farbtyp: 3, tiefe, punkte: i2, palette: p2 }, s2));
  }
  const rgbaPunkte = zufall(BR * HO * 4, 256, 7); const sRgba = Uint8ClampedArray.from(rgbaPunkte);
  pruefe("PNG-Leser: RGBA 8 Bit (alle Filter gemischt)", await vergleichePng({ breite: BR, hoehe: HO, farbtyp: 6, punkte: rgbaPunkte }, sRgba));
  const rgbPunkte = zufall(BR * HO * 3, 256, 9); const sRgb = new Uint8ClampedArray(BR * HO * 4); for (let k = 0; k < BR * HO; k++) sRgb.set([rgbPunkte[3 * k], rgbPunkte[3 * k + 1], rgbPunkte[3 * k + 2], 255], 4 * k);
  pruefe("PNG-Leser: RGB 8 Bit", await vergleichePng({ breite: BR, hoehe: HO, farbtyp: 2, punkte: rgbPunkte }, sRgb));
  const grau = zufall(BR * HO, 256, 3); const sGrau = new Uint8ClampedArray(BR * HO * 4); grau.forEach((v, k) => sGrau.set([v, v, v, 255], 4 * k));
  pruefe("PNG-Leser: Graustufen 8 Bit", await vergleichePng({ breite: BR, hoehe: HO, farbtyp: 0, punkte: grau }, sGrau));
  // Abschnitte, die im Browser eine Farbverwaltung auslösen könnten (gAMA,
  // sRGB), und Text: Der eigene Leser übergeht sie – die Farben bleiben genau.
  const vierBytes = (z) => { const b = Buffer.alloc(4); b.writeUInt32BE(z, 0); return b; };
  const palFein = [...S.map((_, i) => H.farbeFuerStufe(i)), [0, 0, 0]], alphaFein = [...S.map(() => 255), 0];
  const idxFein = zufall(BR * HO, palFein.length, 5);
  const sollFein = new Uint8ClampedArray(BR * HO * 4); idxFein.forEach((i, k) => sollFein.set([...palFein[i], alphaFein[i]], 4 * k));
  const extra = [["gAMA", vierBytes(45455)], ["sRGB", Buffer.from([0])], ["tEXt", Buffer.from("Comment\0Test", "latin1")]];
  pruefe("PNG-Leser: Zusatz-Abschnitte (gAMA, sRGB, tEXt) ändern keine Farbe", await vergleichePng({ breite: BR, hoehe: HO, farbtyp: 3, punkte: idxFein, palette: palFein, alpha: alphaFein, extra }, sollFein));
}
const zeilensprung = schreibePng({ breite: 4, hoehe: 4, farbtyp: 2, punkte: Array(48).fill(9) }); zeilensprung[28] = 1; // IHDR: Interlace = 1
pruefe("PNG-Leser: kein PNG, Zeilensprung → verständlicher Fehler", (await wirft(() => H.pngZuRgba(new TextEncoder().encode("<ServiceExceptionReport/>")), "bild-lesen")) && (await wirft(() => H.pngZuRgba(zeilensprung), "bild-lesen")));
{
  // Der Inhalt des ersten IDAT-Abschnitts beginnt bei Byte 41 (8 Bytes
  // Kennung, 25 Bytes IHDR, 8 Bytes Kopf des Abschnitts).
  const kaputt = schreibePng({ breite: 8, hoehe: 8, farbtyp: 2, punkte: Array(192).fill(40) });
  kaputt.fill(0xff, 41, 47);
  const abgeschnitten = lies("A_coesfeld_block.png").subarray(0, 5000);
  pruefe("PNG-Leser: beschädigte oder abgeschnittene Bilddaten → verständlicher Fehler „bild-lesen“", (await wirft(() => H.pngZuRgba(kaputt), "bild-lesen")) && (await wirft(() => H.pngZuRgba(abgeschnitten), "bild-lesen")));
}

// -------------------------------------------------------------------------
// Echte Bilder der Live-Probe (23.12.2026, 0,25 m je Bildpunkt)
// -------------------------------------------------------------------------
// Einmal lesen; die Prüfungen unten nutzen sie.
const ECHT = {};
for (const [buchstabe, name] of [["A", "A_coesfeld_block"], ["B", "B_coesfeld_ausschnitt"], ["D", "D_coesfeld_ausschnitt_standard"]]) {
  const probe = liesJson(name + ".json");
  const png = lies(name + ".png");
  let t = performance.now();
  const bild = await H.pngZuRgba(png);
  const msLesen = performance.now() - t;
  const rahmen = H.mitGroesse(probe.rahmen);
  t = performance.now();
  const gitter = H.gitterAusBild(bild, rahmen);
  const msGitter = performance.now() - t;
  ECHT[buchstabe] = { name, probe, png, bild, rahmen, gitter, msLesen, msGitter };
}
const { A, B, D } = ECHT;
for (const [buchstabe, e] of Object.entries(ECHT)) {
  const pruefsumme = createHash("sha256").update(e.bild.rgba).digest("hex");
  pruefe(`Echtes Bild ${buchstabe}: der PNG-Leser sieht jeden Bildpunkt genau wie ein unabhängiger Leser (Pillow, gleiche Prüfsumme)`, e.bild.breite === e.probe.bild.breite && e.bild.hoehe === e.probe.bild.hoehe && pruefsumme === e.probe.bild.rgba_sha256, `${e.bild.breite} × ${e.bild.hoehe} Bildpunkte, ${zahlDe(e.png.length)} Bytes, Lesen ${e.msLesen.toFixed(1)} ms, Gitter ${e.msGitter.toFixed(1)} ms`);
}
// Probe-Punkte: die Stufe an Stellen, deren Bedeutung bekannt ist.
const pruefeProben = (buchstabe, e) => {
  for (const pr of e.probe.proben) {
    const soll = pr.stufe || pr.klasse;
    const s = H.stufeBei(e.gitter, pr.ost, pr.nord);
    pruefe(`Echtes Bild ${buchstabe}: ${pr.was} – ${pr.erwartet}`, !!s && s.unten === soll[0] && s.oben === soll[1], s ? `${s.unten} bis ${s.oben} m bei ${pr.ost}/${pr.nord}` : "keine Daten");
  }
};

// a) A – der ganze Block mit unserem Farbstil
pruefe("Echtes Bild A: alle 166.464 Bildpunkte tragen eine unserer Farben, keiner ist durchsichtig", gueltigeBildpunkte(A.bild, true) === 408 * 408, `${zahlDe(gueltigeBildpunkte(A.bild, true))} gültig`);
pruefe("Echtes Bild A: zusammengefasst 204 × 204 Zellen zu 0,5 m, fein, alle 41.616 2 × 2-Blöcke gleich", A.gitter.genau === "fein" && A.gitter.spalten === 204 && A.gitter.zeilen === 204 && A.gitter.zelle === 0.5 && gleich(A.gitter.zaehlung, { daten: 41616, leer: 0, fremd: 0, ungleich: 0 }), JSON.stringify(A.gitter.zaehlung));
{
  // Kein 1-m-Muster: Nachbarn sind an geraden und ungeraden Stellen etwa
  // gleich oft gleich (der Bauplan maß 26,7 und 27,2 % bzw. 33,0 und 33,6 %).
  const m = nachbarnGleich(A.gitter);
  const unterschied = Math.max(Math.abs(m.waagerecht[0] - m.waagerecht[1]), Math.abs(m.senkrecht[0] - m.senkrecht[1]));
  pruefe("Echtes Bild A: kein 1-m-Muster nach dem Zusammenfassen – Nachbarn an geraden und ungeraden Stellen gleich oft gleich (höchstens 5 Prozentpunkte Unterschied)", unterschied <= 5 && m.waagerecht[0] < 60 && m.senkrecht[0] < 60, `waagerecht ${m.waagerecht.join(" / ")} %, senkrecht ${m.senkrecht.join(" / ")} %`);
  // Gegenprobe: dasselbe Gitter künstlich auf 1 m vergröbert (je 2 × 2
  // Zellen der Wert der linken oberen) – so sähe es aus, wenn der Dienst nur
  // 1 m fein liefert. Das Maß muss das deutlich zeigen.
  const sp = A.gitter.spalten;
  const vergroebert = { ...A.gitter, werte: A.gitter.werte.map((_, k) => { const x = k % sp, y = Math.floor(k / sp); return A.gitter.werte[(y - (y % 2)) * sp + (x - (x % 2))]; }) };
  const m1 = nachbarnGleich(vergroebert);
  pruefe("Gegenprobe: ein 1-m-Raster zeigt das Muster deutlich – an geraden Stellen 100 %, an ungeraden weit weniger", m1.waagerecht[0] === 100 && m1.senkrecht[0] === 100 && m1.waagerecht[1] < 50 && m1.senkrecht[1] < 50, `waagerecht ${m1.waagerecht.join(" / ")} %, senkrecht ${m1.senkrecht.join(" / ")} %`);
}
pruefeProben("A", A);

// b) B – ein Ausschnitt aus A, eigene Anfrage mit anderem Wertebereich.
// Der Dienst teilt den Wertebereich jedes Ausschnitts in feste „Eimer“ (siehe
// Nachbau oben). Lägen die Grenzen genau auf runden Werten, sprängen Werte
// auf einer Grenze je nach Ausschnitt in die Nachbarstufe. Decken sich A und
// B trotz verschiedener Wertebereiche überall, wirkt der Versatz.
pruefe("Echtes Bild B: alle 59.520 Bildpunkte gültig; 124 × 120 Zellen, alle 2 × 2-Blöcke gleich", gueltigeBildpunkte(B.bild, true) === 59520 && B.gitter.genau === "fein" && B.gitter.spalten === 124 && B.gitter.zeilen === 120 && gleich(B.gitter.zaehlung, { daten: 14880, leer: 0, fremd: 0, ungleich: 0 }), JSON.stringify(B.gitter.zaehlung));
{
  // Zelle (x, y) von B ist Zelle (x + dx, y + dy) von A; bei den
  // Bildpunkten das Doppelte.
  const dx = (B.gitter.west - A.gitter.west) / H.ZELLE_M, dy = (A.gitter.nord - B.gitter.nord) / H.ZELLE_M;
  let zellenGleich = 0, zellenAnders = 0;
  for (let y = 0; y < B.gitter.zeilen; y++) {
    for (let x = 0; x < B.gitter.spalten; x++) {
      if (B.gitter.stufe[y * B.gitter.spalten + x] === A.gitter.stufe[(y + dy) * A.gitter.spalten + x + dx]) zellenGleich++;
      else zellenAnders++;
    }
  }
  let punkteGleich = 0, punkteAnders = 0;
  for (let y = 0; y < B.bild.hoehe; y++) {
    for (let x = 0; x < B.bild.breite; x++) {
      const kb = 4 * (y * B.bild.breite + x), ka = 4 * ((y + 2 * dy) * A.bild.breite + x + 2 * dx);
      const dasselbe = [0, 1, 2, 3].every((c) => B.bild.rgba[kb + c] === A.bild.rgba[ka + c]);
      if (dasselbe) punkteGleich++;
      else punkteAnders++;
    }
  }
  pruefe("B deckt sich mit A in jeder gemeinsamen Zelle (14.880) und in jedem gemeinsamen Bildpunkt (59.520) – der Versatz im Farbstil wirkt", zellenGleich === 14880 && zellenAnders === 0 && punkteGleich === 59520 && punkteAnders === 0, `${zellenGleich} Zellen gleich, ${zellenAnders} anders; ${punkteGleich} Bildpunkte gleich, ${punkteAnders} anders`);
  const spanne = (g) => { let lo = 255, hi = -1; for (const s of g.stufe) if (s !== H.KEINE_DATEN) { lo = Math.min(lo, s); hi = Math.max(hi, s); } return [g.stufen[lo], g.stufen[hi]]; };
  const [aTief, aHoch] = spanne(A.gitter), [bTief, bHoch] = spanne(B.gitter);
  pruefe("… und das bei verschiedenen Wertebereichen (A: tiefer als −1 m bis 11,5–12 m; B: −0,1 bis 10,5–11 m)", aTief.unten === -1000 && aHoch.unten === 11.5 && bTief.unten === -0.1 && bHoch.unten === 10.5, `A ${aTief.unten} … ${aHoch.oben} m, B ${bTief.unten} … ${bHoch.oben} m`);
}
pruefeProben("B", B);

// c) D – derselbe Ausschnitt als Standardbild (Rückfall)
pruefe("Echtes Bild D (Standardbild): liest sich grob, alle Farben bekannt, alle 14.880 2 × 2-Blöcke gleich", D.gitter.genau === "grob" && D.gitter.stufen === H.GROBE_STUFEN && gueltigeBildpunkte(D.bild, false) === 59520 && gleich(D.gitter.zaehlung, { daten: 14880, leer: 0, fremd: 0, ungleich: 0 }), JSON.stringify(D.gitter.zaehlung));
{
  // B und D haben denselben Rahmen: Zelle k ist dieselbe Stelle.
  let passt = 0;
  const ausnahmen = new Map();
  for (let k = 0; k < D.gitter.stufe.length; k++) {
    const f = S[B.gitter.stufe[k]], g = H.GROBE_STUFEN[D.gitter.stufe[k]];
    if (f.unten >= g.unten && f.oben <= g.oben) passt++;
    else { const art = `fein ${f.unten}–${f.oben} m, grob ${g.unten}–${g.oben} m`; ausnahmen.set(art, (ausnahmen.get(art) || 0) + 1); }
  }
  pruefe("Fein und grob passen zusammen: In jeder Zelle liegt die feine Stufe aus B in der groben Klasse aus D – bis auf 20 Zellen (80 Bildpunkte) der Stufe 1,50–1,59 m, die das Standardbild zu 1–1,5 m zählt (vermutlich genau 1,50 m)", passt === 14860 && ausnahmen.size === 1 && ausnahmen.get("fein 1.5–1.6 m, grob 1–1.5 m") === 20, `${passt} passen; Ausnahmen: ${JSON.stringify([...ausnahmen])}`);
}
pruefeProben("D", D);

// d) Ein Standardbild einer anderen Kachel (Münster-Hiltrup, Recherche
//    10.12.2026, 4 Bit Palette, noch 0,5 m je Bildpunkt): dieselben Farben.
{
  const bild = await H.pngZuRgba(lies("hiltrup_standard_2026-12-10.png"));
  let deckend = 0, bekannt = 0;
  for (let k = 0; k < bild.rgba.length; k += 4) {
    if (bild.rgba[k + 3] === 0) continue;
    deckend++;
    if (bild.rgba[k + 3] === 255 && H.grobeStufeAusFarbe(bild.rgba[k], bild.rgba[k + 1], bild.rgba[k + 2]) > 0) bekannt++;
  }
  pruefe("Standardbild Hiltrup (andere Kachel, 4 Bit): jede deckende Farbe ist eine grobe Klasse", bild.breite === 300 && bild.hoehe === 300 && deckend > 40000 && bekannt === deckend, `${zahlDe(deckend)} deckend, davon ${zahlDe(bekannt)} bekannt`);
}
// e) Ein Bild mit fremdem Farbschema (Recherche: andere Codierung). Es ist
//    205 × 205 Bildpunkte groß; für den Test zählt nur die Farbe, darum
//    nehmen wir 204 × 204 davon (102 × 102 Zellen).
{
  const alt = await H.pngZuRgba(lies("coesfeld_altes_farbschema_2026-12-10.png"));
  const bild = ausschneiden(alt, 0, 0, 204, 204);
  pruefe("Bild mit fremden Farben (anderes Farbschema) → Fehler „farben“, keine falschen Höhen", alt.breite === 205 && (await wirft(() => H.gitterAusBild(bild, H.mitGroesse({ west: 0, sued: 0, ost: 51, nord: 51 })), "farben")));
}
pruefe("Bild in falscher Größe → Fehler", await wirft(() => H.gitterAusBild(A.bild, H.mitGroesse({ west: 0, sued: 0, ost: 10, nord: 10 })), "bild-lesen"));

// -------------------------------------------------------------------------
// Halb durchsichtig, Rauschen
// -------------------------------------------------------------------------
{
  const n = 1000, zellen = new Uint8ClampedArray(n * 4);
  for (let k = 0; k < n; k++) zellen.set([...H.farbeFuerStufe(k % 95), 255], 4 * k);
  const rr = H.mitGroesse({ west: 0, sued: 0, ost: 500, nord: 0.5 }); // 1000 × 1 Zellen = 2000 × 2 Bildpunkte
  const bildMit = (aendern) => { const z = zellen.slice(); aendern(z); return zweiMalZwei(z, n, 1); };
  const leicht = H.gitterAusBild(bildMit((c) => { c[3] = 128; c[7] = 0; c[8] = 77; }), rr);
  pruefe("Halb durchsichtig und eine verrauschte Farbe: keine Daten an diesen Stellen, der Rest gilt", leicht.genau === "fein" && Number.isNaN(leicht.werte[0]) && Number.isNaN(leicht.werte[1]) && Number.isNaN(leicht.werte[2]) && leicht.zaehlung.fremd === 2 && leicht.zaehlung.leer === 1 && leicht.werte[3] === Math.fround(S[3].mitte), JSON.stringify(leicht.zaehlung));
  pruefe("Mehr als 0,5 % verrauschte Farben → Fehler „farben“", await wirft(() => H.gitterAusBild(bildMit((c) => { for (let k = 0; k < 6; k++) c[4 * k * 100 + 1]--; }), rr), "farben"));
}

// -------------------------------------------------------------------------
// Ein ganz durchsichtiges Bild – und die Angabe „nurGrob“
// -------------------------------------------------------------------------
// Im Standardbild heißt durchsichtig „unter 1 m“. Steht im ganzen Ausschnitt
// nichts über 1 m, ist das Standardbild darum ganz durchsichtig. Bei der
// Antwort mit unserem Farbstil hieße dasselbe Bild „keine Daten“. Weiß
// gitterAusBild nicht, welches Bild es ist, nimmt es die vorsichtige Lesart
// („keine Daten“); weiß es, dass es das Standardbild ist (nurGrob – so liest
// ladeHoehen die Antwort ohne Farbstil), ist es Boden (0 m).
{
  const sp = 10, ze = 8;
  const rahmen = H.mitGroesse({ west: 1000, sued: 2000, ost: 1005, nord: 2004 }); // 10 × 8 Zellen
  const durchsichtig = zweiMalZwei(new Uint8ClampedArray(sp * ze * 4), sp, ze); // jeder Bildpunkt [0, 0, 0, 0]
  const ungewiss = H.gitterAusBild(durchsichtig, rahmen);
  pruefe("Ganz durchsichtiges Bild, ohne zu wissen, welches es ist: „fein“ ohne Daten – die vorsichtige Lesart (es kann die Antwort mit Farbstil sein)", ungewiss.genau === "fein" && ungewiss.werte.every(Number.isNaN) && gleich(ungewiss.zaehlung, { daten: 0, leer: 80, fremd: 0, ungleich: 0 }), JSON.stringify(ungewiss.zaehlung));
  const standard = H.gitterAusBild(durchsichtig, rahmen, { nurGrob: true });
  pruefe("… als sicheres Standardbild (nurGrob): „grob“, jede Zelle in der Klasse „unter 1 m“ mit 0 m – keine Zelle ohne Daten", standard.genau === "grob" && standard.stufen === H.GROBE_STUFEN && standard.stufe.every((s) => s === 0) && standard.werte.every((v) => v === 0) && gleich(standard.zaehlung, { daten: 80, leer: 0, fremd: 0, ungleich: 0 }), JSON.stringify(standard.zaehlung));
  // nurGrob nimmt unsere feinen Farben nicht als grobe Klassen.
  const feineZellen = new Uint8ClampedArray(sp * ze * 4);
  for (let k = 0; k < sp * ze; k++) feineZellen.set([...H.farbeFuerStufe(40), 255], 4 * k);
  pruefe("… nurGrob mit einem Bild in unseren feinen Farben: Fehler „farben“ statt falscher Höhen", await wirft(() => H.gitterAusBild(zweiMalZwei(feineZellen, sp, ze), rahmen, { nurGrob: true }), "farben"));
  pruefe("… nurGrob mit dem echten Standardbild D: genau dasselbe Gitter wie ohne die Angabe", gleich(H.gitterAusBild(D.bild, D.rahmen, { nurGrob: true }), D.gitter));
}

// -------------------------------------------------------------------------
// Im Gitter nachschlagen
// -------------------------------------------------------------------------
{
  const g = A.gitter;
  const z = H.zelleBei(g, g.west + 0.01, g.nord - 0.01);
  const z2 = H.zelleBei(g, g.ost - 0.01, g.sued + 0.01);
  pruefe("Nachschlagen: Ecken des Gitters, außerhalb null bzw. NaN", z.x === 0 && z.y === 0 && z2.x === g.spalten - 1 && z2.y === g.zeilen - 1 && H.zelleBei(g, g.west - 0.01, g.nord) === null && H.zelleBei(g, g.ost, g.nord - 1) === null && Number.isNaN(H.hoeheBei(g, g.west - 1, g.nord - 1)) && H.stufeBei(g, g.west - 1, g.nord) === null);
  const [o, nn] = H.mitteDerZelle(g, 10, 20);
  pruefe("Nachschlagen: Mitte einer Zelle und zurück", o === g.west + 5.25 && nn === g.nord - 10.25 && H.zelleBei(g, o, nn).x === 10 && H.zelleBei(g, o, nn).y === 20 && H.hoeheBei(g, o, nn) === g.werte[20 * g.spalten + 10]);
}

// -------------------------------------------------------------------------
// Stand der Daten
// -------------------------------------------------------------------------
const gfiText = lies("coesfeld_info_text_2026-12-10.txt").toString("utf-8");
const gfiGml = lies("coesfeld_info.xml").toString("utf-8");
const gfiHiltrup = lies("hiltrup_info_2026-12-10.xml").toString("utf-8");
const st1 = H.leseStand(gfiGml), st2 = H.leseStand(gfiText), st3 = H.leseStand(gfiHiltrup);
const coesfeldSoll = JSON.stringify({ bdom: { jahr: 2024, monat: 6, tag: 29 }, dgm: { jahr: 2024, monat: 3, tag: 10 }, kachel: "ndom50_32373_5757_1_nw_2024" });
pruefe("Stand (echte GML-Antwort, Feldnamen mit Leerzeichen): Oberfläche 29.06.2024, Gelände 10.03.2024, Kachel", JSON.stringify(st1) === coesfeldSoll, JSON.stringify(st1));
pruefe("Stand (echte Antwort als Text, dieselbe Kachel): dasselbe Ergebnis", JSON.stringify(st2) === coesfeldSoll, JSON.stringify(st2));
pruefe("Stand (Münster-Hiltrup, andere Kachel)", JSON.stringify(st3) === JSON.stringify({ bdom: { jahr: 2024, monat: 6, tag: 29 }, dgm: { jahr: 2024, monat: 1, tag: 20 }, kachel: "ndom50_32406_5751_1_nw_2024" }), JSON.stringify(st3));
pruefe("Stand: leere, fremde Antwort → null; nur der Name der Kachel → ohne Datum", H.leseStand("") === null && H.leseStand("<html>Fehler</html>") === null && H.leseStand(null) === null && gleich(H.leseStand("<Kachelname>ndom50_32373_5757_1_nw_2022</Kachelname>"), { bdom: null, dgm: null, kachel: "ndom50_32373_5757_1_nw_2022" }));
pruefe("Stand als Datum zum Speichern: „2024-06-29“ (Datum der Oberfläche, zweistellig); ohne dieses Datum null", H.standAlsDatum(st1) === "2024-06-29" && H.standAlsDatum(st3) === "2024-06-29" && H.standAlsDatum({ bdom: { jahr: 2025, monat: 3, tag: 5 }, dgm: null, kachel: null }) === "2025-03-05" && H.standAlsDatum({ bdom: null, dgm: { jahr: 2024, monat: 3, tag: 10 }, kachel: "ndom50_32373_5757_1_nw_2024" }) === null && H.standAlsDatum(null) === null && H.standAlsDatum({ bdom: { jahr: 2024, monat: 2, tag: 31 } }) === null);

// -------------------------------------------------------------------------
// Der ganze Ablauf mit einem nachgebauten Dienst (ohne Netz)
// -------------------------------------------------------------------------
// Der Nachbau antwortet je nach Anfrage: GetMap mit Farbstil → Ausschnitt
// aus dem echten Bild A, ohne Farbstil → Ausschnitt aus dem echten
// Standardbild D, GetFeatureInfo → die echte Text-Antwort. Er schneidet
// genau den angefragten Rahmen aus (BBOX, WIDTH, HEIGHT) und schickt ihn
// als PNG. „stoerung“ verändert die Antwort auf eine Art von Anfrage
// („durchsichtig“: ein Standardbild, in dem nichts über 1 m steht – ganz
// durchsichtig, als 4-Bit-Palette wie beim echten Dienst).
function nachbauHolen(stoerung = {}) {
  const protokoll = []; // je Anfrage: { art, adresse, breite, hoehe, bbox }
  const geschickt = []; // die geschickten Bilder { bytes, bild } (für den Canvas-Nachbau)
  const holen = async (adr, init = {}) => {
    const q = new URL(adr).searchParams;
    const art = q.get("REQUEST") === "GetFeatureInfo" ? "info" : q.has("SLD_BODY") ? "fein" : "grob";
    protokoll.push({ art, adresse: adr, breite: Number(q.get("WIDTH")), hoehe: Number(q.get("HEIGHT")), bbox: q.get("BBOX") });
    const s = stoerung[art];
    if (s === "netz") throw new TypeError("Failed to fetch");
    if (s === "haengt") return new Promise((_, nein) => init.signal.addEventListener("abort", () => nein(new DOMException("abgebrochen", "AbortError"))));
    const antwort = (status, typ, inhalt) => ({ ok: status === 200, status, headers: new Map([["content-type", typ]]), arrayBuffer: async () => new Uint8Array(inhalt).buffer });
    const text = (t) => new TextEncoder().encode(t);
    if (s === "status") return antwort(500, "text/html", text("Fehler"));
    if (art === "info") return antwort(200, "text/plain; charset=UTF-8", text(gfiText));
    if (s === "xml") return antwort(200, "application/vnd.ogc.se_xml", text("<ServiceExceptionReport><ServiceException>msSLDApplySLD(): Invalid SLD</ServiceException></ServiceExceptionReport>"));
    if (s === "unlesbar") return antwort(200, "image/png", A.png.subarray(0, 5000)); // abgeschnittenes PNG
    const [w, , , n] = q.get("BBOX").split(",").map(Number);
    const breite = Number(q.get("WIDTH")), hoehe = Number(q.get("HEIGHT"));
    if (s === "durchsichtig") {
      const palette = H.GROBE_STUFEN.map((st) => st.farbe || [0, 0, 0]); // Nummer 0 = „unter 1 m“, durchsichtig
      return antwort(200, "image/png", schreibePng({ breite, hoehe, farbtyp: 3, tiefe: 4, punkte: new Array(breite * hoehe).fill(0), palette, alpha: [0] }));
    }
    const quelle = art === "fein" && s !== "standardbild" ? A : D;
    const x0 = Math.round((w - quelle.rahmen.west) / H.BILDPUNKT_M), y0 = Math.round((quelle.rahmen.nord - n) / H.BILDPUNKT_M);
    const bild = ausschneiden(quelle.bild, x0, y0, breite, hoehe);
    if (s === "rauschen") for (let k = 0; k < bild.rgba.length; k += 4 * 37) bild.rgba[k] = (bild.rgba[k] + 1) % 256; // jeder 37. Bildpunkt (~3 %)
    const bytes = schreibePng({ breite, hoehe, farbtyp: 6, punkte: bild.rgba });
    geschickt.push({ bytes, bild });
    return antwort(200, "image/png", bytes);
  };
  return { holen, protokoll, geschickt };
}
// Stimmt ein Gitter Zelle für Zelle mit dem passenden Teil eines echten
// Gitters überein?
function wieAusschnitt(g, quelle) {
  const x0 = (g.west - quelle.west) / quelle.zelle, y0 = (quelle.nord - g.nord) / quelle.zelle;
  for (let y = 0; y < g.zeilen; y++) {
    for (let x = 0; x < g.spalten; x++) {
      if (g.stufe[y * g.spalten + x] !== quelle.stufe[(y0 + y) * quelle.spalten + x0 + x]) return false;
    }
  }
  return true;
}
// Ein erfundenes Flurstück (25 m × 25 m) mitten im Ausschnitt B. Mit 15 m
// Rand liegt sein Rahmen ganz in A (für das feine Bild) und ganz in D (für
// das Standardbild).
const imBlock = { ring25832: [[373370.3, 5757240.6], [373395.2, 5757241.1], [373394.8, 5757264.7], [373370.9, 5757265.2], [373370.3, 5757240.6]] };
{
  const { holen, protokoll } = nachbauHolen();
  const g = await H.ladeHoehen([imBlock], { dienst: DIENST, holen });
  const bildAnfrage = protokoll.find((a) => a.art === "fein");
  pruefe("Ablauf: fein, zwei Anfragen (Bild + Stand), Gitter Zelle für Zelle wie der Ausschnitt aus A", g.genau === "fein" && g.rueckfall === null && g.anfragen === 2 && protokoll.map((a) => a.art).sort().join() === "fein,info" && g.spalten === 112 && g.zeilen === 112 && wieAusschnitt(g, A.gitter) && gleich(g.zaehlung, { daten: 12544, leer: 0, fremd: 0, ungleich: 0 }), JSON.stringify(g.zaehlung));
  pruefe("Ablauf: angefragt mit 4 Bildpunkten je Meter (56 m → 224 Bildpunkte), Rahmen auf ganze Meter", bildAnfrage.breite === 224 && bildAnfrage.hoehe === 224 && bildAnfrage.bbox === "373355,5757225,373411,5757281", JSON.stringify({ ...bildAnfrage, adresse: "…" }));
  pruefe("Ablauf: Stand der Daten dabei – als Datum „2024-06-29“", H.standAlsDatum(g.stand) === "2024-06-29" && g.stand.kachel === "ndom50_32373_5757_1_nw_2024");
  const felder = ["spalten", "zeilen", "zelle", "west", "sued", "ost", "nord", "werte", "stufe", "stufen", "genau", "zaehlung", "rueckfall", "stand", "anfragen"];
  pruefe("Ablauf: das Ergebnis hat genau die Felder aus dem Bauplan (Höhengitter + stand, rueckfall, anfragen)", gleich(Object.keys(g).sort(), [...felder].sort()) && g.werte instanceof Float32Array && g.stufe instanceof Uint8Array, Object.keys(g).join(", "));
}
{
  const { holen, protokoll } = nachbauHolen();
  await H.ladeHoehen([imBlock], { dienst: andererDienst, holen });
  pruefe("Ablauf: alle Anfragen gehen an den übergebenen Dienst", protokoll.length === 2 && protokoll.every((a) => a.adresse.startsWith(andererDienst + "?")));
}
{
  const { holen, protokoll } = nachbauHolen();
  const g = await H.ladeHoehen([imBlock], { dienst: DIENST, holen, rand: 5 });
  const bildAnfrage = protokoll.find((a) => a.art === "fein");
  pruefe("Ablauf: der Rand ist eine Option (5 m statt 15 m → 36 m × 36 m)", g.spalten === 72 && g.zeilen === 72 && bildAnfrage.bbox === "373365,5757235,373401,5757271" && bildAnfrage.breite === 144 && wieAusschnitt(g, A.gitter), bildAnfrage.bbox);
}
pruefe("Voreinstellungen wie im Bauplan: Rand 15 m, Wartezeit 20 s (auf den Stand der Daten höchstens 5 s), Zelle 0,5 m, Bildpunkt 0,25 m, Adresse höchstens 7.000 Zeichen", H.RAND_M === 15 && H.WARTEZEIT_MS === 20000 && H.WARTEZEIT_STAND_MS === 5000 && H.ZELLE_M === 0.5 && H.BILDPUNKT_M === 0.25 && H.MAX_ADRESSE_ZEICHEN === 7000);
{
  // Ohne die Option „holen“ fragt ladeHoehen über fetch – hier für einen
  // Augenblick durch den Nachbau ersetzt.
  const { holen, protokoll } = nachbauHolen();
  const echtesFetch = globalThis.fetch;
  globalThis.fetch = holen;
  try {
    const g = await H.ladeHoehen([imBlock], { dienst: DIENST });
    pruefe("Ablauf: ohne „holen“ fragt ladeHoehen über fetch (wie im Browser)", g.genau === "fein" && protokoll.length === 2 && wieAusschnitt(g, A.gitter));
  } finally {
    globalThis.fetch = echtesFetch;
  }
}
for (const [stoerung, wasKommt] of [["netz", "Netzfehler"], ["status", "Status 500"], ["xml", "kein Bild"], ["rauschen", "unbekannte Farben"], ["unlesbar", "PNG"]]) {
  const { holen, protokoll } = nachbauHolen({ fein: stoerung });
  const g = await H.ladeHoehen([imBlock], { dienst: DIENST, holen });
  pruefe(`Rückfall bei „${stoerung}“: grobe Klassen aus dem Standardbild, Grund genannt, drei Anfragen`, g.genau === "grob" && g.anfragen === 3 && protokoll.filter((a) => a.art === "grob").length === 1 && String(g.rueckfall).includes(wasKommt) && wieAusschnitt(g, D.gitter), `${g.rueckfall}`);
}
{
  const { holen, protokoll } = nachbauHolen({ fein: "standardbild" });
  const g = await H.ladeHoehen([imBlock], { dienst: DIENST, holen });
  pruefe("Dienst übergeht den Farbstil und schickt das Standardbild: grob ohne zweite Anfrage", g.genau === "grob" && g.anfragen === 2 && !protokoll.some((a) => a.art === "grob") && /nicht angewandt/.test(g.rueckfall) && wieAusschnitt(g, D.gitter));
}
{
  // Rückfall, und im ganzen Ausschnitt steht nichts über 1 m: Das
  // Standardbild ist ganz durchsichtig. ladeHoehen weiß, dass es die
  // Antwort ohne Farbstil ist – also Boden, nicht „keine Daten“.
  const { holen, protokoll } = nachbauHolen({ fein: "xml", grob: "durchsichtig" });
  const g = await H.ladeHoehen([imBlock], { dienst: DIENST, holen });
  pruefe("Rückfall mit ganz durchsichtigem Standardbild (nichts über 1 m): „grob“, überall 0 m (Klasse „unter 1 m“), keine Zelle ohne Daten, drei Anfragen", g.genau === "grob" && g.anfragen === 3 && protokoll.filter((a) => a.art === "grob").length === 1 && /kein Bild/.test(g.rueckfall) && g.werte.every((v) => v === 0) && g.stufe.every((s) => s === 0) && gleich(g.zaehlung, { daten: 112 * 112, leer: 0, fremd: 0, ungleich: 0 }), `${g.genau}, ${JSON.stringify(g.zaehlung)}`);
}
{
  const { holen } = nachbauHolen({ fein: "netz", grob: "netz" });
  pruefe("Beide Wege scheitern → HoehenFehler „nicht-erreichbar“", await wirft(() => H.ladeHoehen([imBlock], { dienst: DIENST, holen }), "nicht-erreichbar"));
  const t = performance.now();
  const { holen: haengt } = nachbauHolen({ fein: "haengt", grob: "haengt", info: "haengt" });
  const ergebnis = await wirft(() => H.ladeHoehen([imBlock], { dienst: DIENST, holen: haengt, wartezeit: 60 }), "nicht-erreichbar");
  pruefe("Dienst antwortet nicht: nach der Zeitgrenze Fehler statt ewig warten", ergebnis && performance.now() - t < 2000, `${Math.round(performance.now() - t)} ms`);
  // Wie lange genau? Je Bild die volle Wartezeit: Erst wartet ladeHoehen auf
  // das feine Bild, dann noch einmal auf das Standardbild (der Rückfall gilt
  // auch nach der Zeitgrenze – ein großer Ausschnitt mit Farbstil kann zu
  // Recht langsam sein). Zusammen also gut das Doppelte; so steht es auch in
  // docs/baeume-und-hecken.md („bis 40 Sekunden“, Fund der Prüfung von
  // Schritt 2: dort stand „höchstens 20 Sekunden“).
  const { holen: haengt2, protokoll: protokoll2 } = nachbauHolen({ fein: "haengt", grob: "haengt", info: "haengt" });
  const t2 = performance.now();
  const ergebnis2 = await wirft(() => H.ladeHoehen([imBlock], { dienst: DIENST, holen: haengt2, wartezeit: 300 }), "nicht-erreichbar");
  const ms2 = performance.now() - t2;
  const bilder2 = protokoll2.filter((a) => a.art === "fein" || a.art === "grob").map((a) => a.art);
  pruefe("… und zwar nach gut der doppelten Wartezeit (je Bild einmal: erst das feine Bild, dann das Standardbild) – hier 300 ms je Anfrage, also gut 600 ms", ergebnis2 && ms2 >= 550 && ms2 < 1500 && gleich(bilder2, ["fein", "grob"]), `${Math.round(ms2)} ms, Bilder: ${bilder2.join(", ")}`);
  const { holen: ohneStand } = nachbauHolen({ info: "netz" });
  const g = await H.ladeHoehen([imBlock], { dienst: DIENST, holen: ohneStand });
  pruefe("Stand nicht abrufbar: Höhen trotzdem, Stand null", g.genau === "fein" && g.stand === null && H.standAlsDatum(g.stand) === null);
}
{
  // Der Aufrufer bricht ab (Option „signal“ – so der Editor, wenn er
  // geschlossen wird, während noch gesucht wird): Die Anfragen, die gerade
  // hängen, brechen gleich ab, und es geht keine weitere hinaus – auch nicht
  // die nach dem Standardbild. Der Fehler heißt „abgebrochen“.
  const { holen, protokoll } = nachbauHolen({ fein: "haengt", grob: "haengt", info: "haengt" });
  const abbruch = new AbortController();
  const t = performance.now();
  setTimeout(() => abbruch.abort(), 50);
  const ergebnis = await wirft(() => H.ladeHoehen([imBlock], { dienst: DIENST, holen, signal: abbruch.signal }), "abgebrochen");
  const ms = performance.now() - t;
  pruefe("Abbruch über „signal“, während die Anfragen hängen (Voreinstellung 20 s): HoehenFehler „abgebrochen“ gleich danach – nur die beiden ersten Anfragen (Bild, Stand), kein Rückfall aufs Standardbild", ergebnis && ms < 2000 && protokoll.length === 2 && !protokoll.some((a) => a.art === "grob"), `${Math.round(ms)} ms, ${protokoll.map((a) => a.art).join(",")}`);
  // Schon abgebrochen, bevor es losgeht: keine einzige Anfrage.
  const { holen: holen2, protokoll: protokoll2 } = nachbauHolen();
  const vorher = new AbortController();
  vorher.abort();
  const ergebnis2 = await wirft(() => H.ladeHoehen([imBlock], { dienst: DIENST, holen: holen2, signal: vorher.signal }), "abgebrochen");
  pruefe("… schon vorher abgebrochen: „abgebrochen“, und keine Anfrage geht hinaus", ergebnis2 && protokoll2.length === 0, `${protokoll2.length} Anfragen`);
  // Ein Signal, das nie auslöst, ändert nichts.
  const { holen: holen3 } = nachbauHolen();
  const g = await H.ladeHoehen([imBlock], { dienst: DIENST, holen: holen3, signal: new AbortController().signal });
  pruefe("… mit einem Signal, das nicht auslöst, kommen die Höhen wie sonst", g.genau === "fein" && g.anfragen === 2 && wieAusschnitt(g, A.gitter));
}
{
  // Das Höhenbild ist sofort da, nur die Auskunft über den Stand hängt –
  // mit der Voreinstellung (20 s je Anfrage). Auf den Stand wartet
  // ladeHoehen höchstens 5 s (WARTEZEIT_STAND_MS), dann kommen die Höhen
  // ohne Stand. (Dieser Test dauert darum gut 5 Sekunden; die Obergrenze
  // von 15 s lässt Spielraum, falls der Rechner gerade viel zu tun hat.)
  const { holen, protokoll } = nachbauHolen({ info: "haengt" });
  const t = performance.now();
  const g = await H.ladeHoehen([imBlock], { dienst: DIENST, holen });
  const ms = performance.now() - t;
  pruefe("Nur der Stand hängt (Voreinstellung 20 s je Anfrage): die Höhen nach gut 5 s ohne Stand – nicht erst nach 20 s", g.genau === "fein" && g.stand === null && g.anfragen === 2 && wieAusschnitt(g, A.gitter) && protokoll.some((a) => a.art === "info") && ms >= 4500 && ms < 15000, `${Math.round(ms)} ms`);
}
{
  const { holen, protokoll } = nachbauHolen();
  const keinGrundstueck = await wirft(() => H.ladeHoehen([], { dienst: DIENST, holen }), "kein-grundstueck");
  const zuGross = await wirft(() => H.ladeHoehen([{ ring25832: [[373000, 5757000], [373480, 5757010]] }], { dienst: DIENST, holen }), "zu-gross");
  let ohne = null;
  try { await H.ladeHoehen([imBlock], { holen }); } catch (e) { ohne = e; }
  pruefe("Ohne Umriss, zu groß oder ohne Dienst: Fehler, bevor eine Anfrage hinausgeht (ohne Dienst ein Fehler im Programm, kein HoehenFehler)", keinGrundstueck && zuGross && !!ohne && !(ohne instanceof H.HoehenFehler) && /Dienst/.test(ohne.message) && protokoll.length === 0, `${protokoll.length} Anfragen`);
}

// -------------------------------------------------------------------------
// Der Leseweg: eigener PNG-Leser zuerst, Canvas nur als Ersatz
// -------------------------------------------------------------------------
// createImageBitmap und OffscreenCanvas gibt es in Node nicht. Der Nachbau
// unten liefert die Bildpunkte, die der Dienst-Nachbau geschickt hat, und
// merkt sich jeden Aufruf samt Einstellungen.
function canvasNachbau(geschickt) {
  const aufrufe = [];
  globalThis.createImageBitmap = async (blob, optionen) => {
    const bytes = Buffer.from(await blob.arrayBuffer());
    const treffer = geschickt.find((g) => g.bytes.equals(bytes));
    aufrufe.push({ typ: blob.type, optionen });
    if (!treffer) throw new Error("Dieses Bild hat der Nachbau nicht geschickt.");
    return { width: treffer.bild.breite, height: treffer.bild.hoehe, rgba: treffer.bild.rgba, close() {} };
  };
  globalThis.OffscreenCanvas = class {
    constructor(breite, hoehe) { this.width = breite; this.height = hoehe; }
    getContext() {
      const leinwand = this;
      return {
        imageSmoothingEnabled: true,
        clearRect() {},
        drawImage(bitmap) { leinwand.bitmap = bitmap; aufrufe[aufrufe.length - 1].glaettung = this.imageSmoothingEnabled; },
        getImageData() { return { data: leinwand.bitmap.rgba }; },
      };
    }
  };
  return { aufrufe, weg() { delete globalThis.createImageBitmap; delete globalThis.OffscreenCanvas; } };
}
{
  const nb = nachbauHolen();
  const canvas = canvasNachbau(nb.geschickt);
  const gemerkt = globalThis.DecompressionStream;
  try {
    const g = await H.ladeHoehen([imBlock], { dienst: DIENST, holen: nb.holen });
    pruefe("Leseweg: zuerst der eigene PNG-Leser – auch wenn der Browser einen Canvas hat, wird er nicht gefragt", g.genau === "fein" && canvas.aufrufe.length === 0 && wieAusschnitt(g, A.gitter));
    globalThis.DecompressionStream = undefined; // wie in Safari vor 16.4
    const g2 = await H.ladeHoehen([imBlock], { dienst: DIENST, holen: nb.holen });
    const a = canvas.aufrufe[0] || { optionen: {} };
    pruefe("Leseweg: ohne DecompressionStream über den Canvas – ohne Farbverwaltung, Transparenz nicht eingerechnet, ohne Glättung; dasselbe Gitter", g2.genau === "fein" && g2.rueckfall === null && canvas.aufrufe.length === 1 && a.typ === "image/png" && a.optionen.premultiplyAlpha === "none" && a.optionen.colorSpaceConversion === "none" && a.glaettung === false && wieAusschnitt(g2, A.gitter), JSON.stringify(a));
    canvas.weg();
    pruefe("Leseweg: ohne DecompressionStream und ohne Canvas → Fehler „bild-lesen“ (dann greift der Rückfall)", await wirft(() => H.leseBild(nb.geschickt[0].bytes), "bild-lesen"));
  } finally {
    globalThis.DecompressionStream = gemerkt;
    canvas.weg();
  }
}

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
