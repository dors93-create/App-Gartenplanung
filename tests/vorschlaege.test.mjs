// =========================================================================
// Test des Bausteins src/vorschlaege.js – ohne Browser, ohne Netz
// -------------------------------------------------------------------------
// Aus den Funden der Erkennung (und den Gebäuden des Katasters) werden
// Vorschläge: geordnet, nummeriert, in Runden zu je höchstens 10, ohne
// das, was schon im Plan liegt oder schon beantwortet ist. Geprüft:
//   - die neue Hilfe nachLngLat in messen.js (dieselbe Umrechnung wie in
//     bestand.js);
//   - ausErkennung und ausKataster: Form der Kandidaten, die
//     Nachbarbaum-Regel (vorgeschlagen, wenn die Krone hereinragt – nicht,
//     wenn er eher ein Stück des Nachbarhauses ist; Stamm mehr als 1 m
//     jenseits: ein Nachbarbaum, Typ „nachbarbaum“ – auf der Grenze bleibt
//     es ein Baum), Rückfall;
//   - ordne: jede Überschneidungs-Regel aus Bauplan 5.3 (Baum, Hecke,
//     Gartenhaus, Gebäude aus dem Kataster), Erledigtes kommt nicht wieder
//     (außer bei neuerem Stand; Baum und Nachbarbaum gelten dabei als
//     derselbe Typ), Reihenfolge, Obergrenze;
//   - ladung: Runde 1 (Kataster und ab 0,6 sicher – ohne Gartenhäuser,
//     Nachbarbäume, mögliche Nachbarbäume und Hecken beim Nachbarn) und Runde 2, je
//     höchstens 10, die Ladung bleibt beisammen; was ebenso gut etwas
//     anderes sein kann (der abgetrennte Baum einer verwachsenen Krone, ein
//     Auto oder eine kurze geschnittene Hecke), kommt nie in Runde 1;
//   - alsObjekt besteht pruefeObjekte aus gaerten.js (Format 5: auch die
//     Breite der Hecke und die Angabe „genau“ bleiben), erledige
//     und entfallenDurch – samt seinem Vertrag: nur mit dem, was die
//     Nutzerin selbst gezeichnet oder geändert hat (ein Baum dicht am Haus
//     und zwei Bäume mit überlappender Krone bleiben offen, auch an den
//     echten Höhen);
//   - alle Texte aus Bauplan 5.4 wörtlich, mit Einzahl und Mehrzahl,
//     Rundung und Komma, die ehrliche Obergrenze im Hinweis „zu groß“ und
//     die längsten Texte für den Editor (auch sehr lange Hecken);
//   - die ganze Kette erkenne → ausErkennung → ordne → ladung an künstlichen
//     Gärten (auch Nachbarbäume: Krone ragt herein, ragt nicht herein, am
//     Nachbarhaus) und an den echten Höhen aus Coesfeld (Bild A mit
//     Flurstück 13, Standardbild D im Rückfall).
// Aufruf: npm test (oder node tests/vorschlaege.test.mjs)
// =========================================================================
import fs from "node:fs";
import { fMeter } from "../src/beschriftung.js";
import { isDeepStrictEqual as gleich } from "node:util";
import proj4 from "proj4";

const V = await import(new URL("../src/vorschlaege.js", import.meta.url).href);
const M = await import(new URL("../src/messen.js", import.meta.url).href);
const G = await import(new URL("../src/gaerten.js", import.meta.url).href);
const F = await import(new URL("../src/formen.js", import.meta.url).href);
const E = await import(new URL("../src/erkennung.js", import.meta.url).href);
const H = await import(new URL("../src/hoehen.js", import.meta.url).href);
const B = await import(new URL("../src/bestand.js", import.meta.url).href);
const K = await import(new URL("./kuenstlich.mjs", import.meta.url).href);

let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };
// Was erst ein späterer Bauschritt kann: kein Fehler, aber sichtbar in der Ausgabe.
const hinweisOffen = (text) => console.log("HINWEIS (offen) " + text);
const etwa = (a, soll, spiel) => Number.isFinite(a) && Math.abs(a - soll) <= spiel;
const kopie = (x) => JSON.parse(JSON.stringify(x));

// -------------------------------------------------------------------------
// Bausteine für die Prüfungen
// -------------------------------------------------------------------------
// Örtliche Meter (x nach Osten, y nach Norden) um einen Punkt in
// Rheda-Wiedenbrück – dort liegt auch das erfundene Grundstück des
// Browser-Tests „zeichnen“. Die Erkennung liefert UTM-Meter (utm), der Plan
// liegt in Länge und Breite vor (P, mit proj4 wie in bestand.js gerechnet).
proj4.defs("EPSG:25832", "+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs");
const OST0 = 451000, NORD0 = 5744500;
const utm = (x, y) => [OST0 + x, NORD0 + y];
const P = (x, y) => proj4("EPSG:25832", "EPSG:4326", utm(x, y));
const ring = (...ecken) => { const r = ecken.map(([x, y]) => P(x, y)); return [...r, r[0]]; };
const rechteck = (x, y, b, h) => ring([x, y], [x + b, y], [x + b, y + h], [x, y + h]);
const STAND = "2024-06-29";

// Objekte des Plans, wie der Editor sie anlegt
let zaehler = 0;
const neu = () => "o" + ++zaehler;
const planBaum = (x, y, radius) => ({ id: neu(), typ: "baum", art: "kreis", center: P(x, y), radius });
const planFlaeche = (typ, coords, mehr = {}) => ({ id: neu(), typ, art: "flaeche", coords, ...mehr });
const planLinie = (typ, ...punkte) => ({ id: neu(), typ, art: "linie", coords: punkte.map(([x, y]) => P(x, y)) });

// Funde, wie erkennung.js sie liefert (UTM-Meter)
const fundBaum = (x, y, radius, mehr = {}) => ({ mitte: utm(x, y), spitze: utm(x, y), radius, hoehe: 7, kronenflaeche: Math.PI * radius * radius, imGrundstueck: Math.PI * radius * radius, sicherheit: 0.8, merkmale: [], ...mehr });
const fundHecke = (punkte, mehr = {}) => ({ linie: punkte.map(([x, y]) => utm(x, y)), laenge: 10, hoehe: 1.8, breite: 1.2, seite: "innen", sicherheit: 0.8, ...mehr });
const fundHaeuschen = (x, y, b, h, mehr = {}) => ({ ring: [utm(x, y), utm(x + b, y), utm(x + b, y + h), utm(x, y + h)], flaeche: b * h, hoehe: 2.4, laenge: Math.max(b, h), breite: Math.min(b, h), sicherheit: 0.5, merkmale: [], ...mehr });
const ergebnis = (teile = {}) => ({ baeume: [], hecken: [], gartenhaeuser: [], hinweise: [], ...teile });
const kandidatenAus = (teile, optionen = {}) => V.ausErkennung(ergebnis(teile), { stand: STAND, genau: "fein", ...optionen });

// Bleibt ein Kandidat neben diesen Objekten des Plans – oder fällt er weg?
const bleibt = (k, objekte, mehr = {}) => V.ordne([k], { objekte, ...mehr }).length === 1;
const faelltWeg = (k, objekte, mehr = {}) => V.ordne([k], { objekte, ...mehr }).length === 0;

// Ein schlichter Kandidat für die Prüfungen von Reihenfolge und Runden
// (nebeneinander aufgereiht, damit nichts sich überschneidet).
let platz = 0;
function kandidat(typ, sicherheit, merkmale = [], quelle = "hoehenmodell") {
  const x = 30 * platz++;
  const herkunft = quelle === "kataster" ? { quelle, stand: "2024-10-22" } : { quelle, stand: STAND };
  const objekt =
    typ === "baum" || typ === "nachbarbaum" ? { typ, art: "kreis", center: P(x, 0), radius: 3, hoehe: 7, herkunft }
    : typ === "hecke" ? { typ, art: "linie", coords: [P(x, 0), P(x + 8, 0)], hoehe: 1.8, breite: 1.2, herkunft }
    : { typ, art: "flaeche", coords: rechteck(x, 0, 3, 2.5), ...(quelle === "kataster" ? {} : { hoehe: 2.4 }), herkunft };
  return { quelle, sicherheit, merkmale, objekt, ort: V.ortVon(objekt) };
}
// Die Nummern einer Liste von Kennungen
const nummern = (offen, ids) => ids.map((id) => offen.find((v) => v.id === id).rang);
const bis = (von, n) => Array.from({ length: n - von + 1 }, (_, i) => von + i);

// -------------------------------------------------------------------------
// 1. Die neue Hilfe nachLngLat in messen.js
// -------------------------------------------------------------------------
{
  const punkte = [[373381.625, 5757269.058], [451000, 5744500], [399500, 5757400], [300000, 5600000], [500000.123, 5800000.987], [451012.34, 5744487.66]];
  const wieBestand = (p) => proj4("EPSG:25832", "EPSG:4326", [p[0], p[1]]); // so rechnet bestand.js
  pruefe("nachLngLat (messen.js): genau dieselbe Umrechnung wie in bestand.js – an 6 Punkten in und um NRW bis auf die letzte Stelle gleich", punkte.every((p) => gleich(M.nachLngLat(p), wieBestand(p))), JSON.stringify(punkte.map((p) => M.nachLngLat(p))));
  const a = M.nachLngLat(utm(0, 0)), b = M.nachLngLat(utm(10, 0)), c = M.nachLngLat(utm(0, 8));
  pruefe("… hin und zurück: 10 m nach Osten und 8 m nach Norden sind wieder auf den Millimeter 10 m und 8 m", etwa(M.abstandMeter(a, b), 10, 0.001) && etwa(M.abstandMeter(a, c), 8, 0.001), `${M.abstandMeter(a, b).toFixed(4)} m, ${M.abstandMeter(a, c).toFixed(4)} m`);
  const vorher = ["abstandMeter", "kreisRing", "linienLaenge", "linienMitte", "meterJeGrad", "objektFlaeche", "polygonFlaeche", "radiusPunkt", "ringFlaeche", "ringMitte", "teilstuecke"];
  pruefe("… dazugekommen, sonst nichts: messen.js bietet dieselben Funktionen wie bisher, nachLngLat und nachUtm (für die Planansicht, Schritt 3)", gleich(Object.keys(M).sort(), [...vorher, "nachLngLat", "nachUtm"].sort()), Object.keys(M).sort().join(", "));
}

// -------------------------------------------------------------------------
// 2. ausErkennung: aus den Funden werden Kandidaten
// -------------------------------------------------------------------------
{
  const fund = fundBaum(10, 10, 3.8, { spitze: utm(10.5, 10), sicherheit: 0.89, merkmale: ["an-grenze"] });
  const [k] = kandidatenAus({ baeume: [fund] });
  pruefe("Baum: ein Kandidat mit genau den Feldern quelle, sicherheit, merkmale, objekt, ort und spitze", k && gleich(Object.keys(k).sort(), ["merkmale", "objekt", "ort", "quelle", "sicherheit", "spitze"]), k && Object.keys(k).join(", "));
  pruefe("… das Objekt: ein Kreis aus Mitte und Radius, mit Höhe und Herkunft „hoehenmodell“ samt Stand – sonst nichts (kein Feld „vorschlag“, kein Name)", k && gleich(k.objekt, { typ: "baum", art: "kreis", center: M.nachLngLat(fund.mitte), radius: 3.8, hoehe: 7, herkunft: { quelle: "hoehenmodell", stand: STAND } }), k && JSON.stringify(k.objekt));
  pruefe("… quelle, Sicherheit und Merkmale wie gefunden; der Ort ist die Kreismitte, die Spitze in Länge und Breite umgerechnet", k && k.quelle === "hoehenmodell" && k.sicherheit === 0.89 && gleich(k.merkmale, ["an-grenze"]) && gleich(k.ort, k.objekt.center) && gleich(k.spitze, M.nachLngLat(utm(10.5, 10))));
}
{
  // Die Nachbarbaum-Regel (Frage F1, geändert nach der Probe an einem
  // echten Garten): Ein Baum, dessen höchste Stelle jenseits der Grenze
  // steht („nachbar“), wird vorgeschlagen, wenn seine Krone hereinragt –
  // mindestens STANDARD.nachbarMinFlaeche (1 m²) im Grundstück.
  const nachbar = (imGrundstueck, merkmale = ["nachbar"]) => kandidatenAus({ baeume: [fundBaum(10, 10, 3, { imGrundstueck, merkmale })] });
  pruefe("Nachbarbaum, Stamm mehr als 1 m jenseits der Grenze, die Krone ragt 8 m² herein: ein Vorschlag mit dem Merkmal „nachbar“", nachbar(8).length === 1 && gleich(nachbar(8)[0].merkmale, ["nachbar"]), JSON.stringify(nachbar(8).map((k) => k.merkmale)));
  pruefe("… die Schwelle: ab 1 m² Krone im Grundstück (STANDARD.nachbarMinFlaeche) – bei 0,75 m² (drei Zellen) keiner, ohne Angabe auch nicht", E.STANDARD.nachbarMinFlaeche === 1 && nachbar(1).length === 1 && nachbar(0.75).length === 0 && nachbar(0).length === 0 && nachbar(undefined).length === 0);
  pruefe("… mit dem Merkmal am-haus, eckig oder flach (meist ein Stück des Nachbarhauses): kein Vorschlag", ["am-haus", "eckig", "flach"].every((m) => nachbar(8, ["nachbar", m]).length === 0));
  pruefe("… länglich (vielleicht mehrere Bäume) ist kein Haus: ein Vorschlag", nachbar(8, ["nachbar", "laenglich"]).length === 1);
  const grenzbaum = nachbar(8, ["nachbar", "an-grenze"]);
  pruefe("… Stamm höchstens 1 m jenseits der Grenze („nachbar“ und „an-grenze“): ein Vorschlag mit beiden Merkmalen – wie bisher auch am Haus", grenzbaum.length === 1 && gleich(grenzbaum[0].merkmale, ["nachbar", "an-grenze"]) && nachbar(8, ["nachbar", "an-grenze", "am-haus"]).length === 1 && nachbar(0.75, ["nachbar", "an-grenze"]).length === 0, JSON.stringify(grenzbaum.map((k) => k.merkmale)));
  const eigenerAnGrenze = kandidatenAus({ baeume: [fundBaum(10, 10, 3, { merkmale: ["an-grenze"] })] });
  const eigenerAmHaus = kandidatenAus({ baeume: [fundBaum(10, 10, 3, { imGrundstueck: 0.5, merkmale: ["am-haus"] })] });
  pruefe("… ein eigener Baum an der Grenze (nur „an-grenze“) – oder am Haus, egal wie viel Krone im Grundstück: ein Vorschlag", eigenerAnGrenze.length === 1 && gleich(eigenerAnGrenze[0].merkmale, ["an-grenze"]) && eigenerAmHaus.length === 1);
  // Der Nachbarbaum als eigener Typ (B7, Entscheidung der Nutzerin): Stamm
  // mehr als 1 m jenseits der Grenze → Typ „nachbarbaum“; auf der Grenze
  // (höchstens 1 m jenseits, „an-grenze“) bleibt es ein Baum – mit dem
  // Hinweis „vielleicht ein Nachbarbaum“ in der Begründung.
  const [nb] = nachbar(8);
  pruefe("… Stamm mehr als 1 m jenseits: sein Objekt ist ein Nachbarbaum – ein Kreis wie der Baum (Typ „nachbarbaum“, mit Höhe und Herkunft, sonst nichts); auch länglich", !!nb && gleich(nb.objekt, { typ: "nachbarbaum", art: "kreis", center: M.nachLngLat(utm(10, 10)), radius: 3, hoehe: 7, herkunft: { quelle: "hoehenmodell", stand: STAND } }) && nachbar(8, ["nachbar", "laenglich"])[0].objekt.typ === "nachbarbaum", nb && JSON.stringify(nb.objekt));
  pruefe("… der Grenzbaum (nachbar und an-grenze, auch am Haus) und die eigenen Bäume bleiben ein Baum (Typ „baum“)", grenzbaum[0].objekt.typ === "baum" && nachbar(8, ["nachbar", "an-grenze", "am-haus"])[0].objekt.typ === "baum" && eigenerAnGrenze[0].objekt.typ === "baum" && eigenerAmHaus[0].objekt.typ === "baum" && kandidatenAus({ baeume: [fundBaum(10, 10, 3)] })[0].objekt.typ === "baum", JSON.stringify([grenzbaum[0].objekt.typ, eigenerAnGrenze[0].objekt.typ, eigenerAmHaus[0].objekt.typ]));
  pruefe("… im Rückfall genauso: ein Nachbarbaum mit der Mitte der groben Klasse und „genau: grob“", (() => { const [g] = kandidatenAus({ baeume: [fundBaum(10, 10, 3, { imGrundstueck: 8, merkmale: ["nachbar"], hoehe: 7.5 })] }, { genau: "grob" }); return g && g.objekt.typ === "nachbarbaum" && g.objekt.hoehe === 7.5 && g.objekt.herkunft.genau === "grob"; })());
}
{
  const fund = fundHecke([[0, 0], [6, 0.2], [12, 0]], { hoehe: 1.9, breite: 1.3, seite: "aussen", sicherheit: 0.74 });
  const [k] = kandidatenAus({ hecken: [fund] });
  pruefe("Hecke: eine Linie mit Höhe und Breite (in Metern), Herkunft „hoehenmodell“", k && gleich(k.objekt, { typ: "hecke", art: "linie", coords: fund.linie.map(M.nachLngLat), hoehe: 1.9, breite: 1.3, herkunft: { quelle: "hoehenmodell", stand: STAND } }), k && JSON.stringify(k.objekt));
  pruefe("… ihre Seite steht in den Merkmalen („aussen“), der Ort ist die Mitte der Linie", k && gleich(k.merkmale, ["aussen"]) && gleich(k.ort, M.linienMitte(k.objekt.coords)) && !("spitze" in k));
}
{
  const fund = fundHaeuschen(20, 20, 5.5, 3, { hoehe: 2.4, sicherheit: 0.57, merkmale: ["anbau"] });
  const [k] = kandidatenAus({ gartenhaeuser: [fund] });
  const c = k && k.objekt.coords;
  pruefe("Gartenhaus: ein geschlossenes Rechteck (5 Punkte) mit Höhe und Herkunft, Merkmal „anbau“ bleibt", k && k.objekt.typ === "gartenhaus" && k.objekt.art === "flaeche" && c.length === 5 && gleich(c[0], c[4]) && gleich(c.slice(0, 4), fund.ring.map(M.nachLngLat)) && k.objekt.hoehe === 2.4 && gleich(k.objekt.herkunft, { quelle: "hoehenmodell", stand: STAND }) && gleich(k.merkmale, ["anbau"]), k && JSON.stringify(k.objekt));
  pruefe("… der Editor erkennt es als Rechteck (istRechteck aus formen.js) – es bleibt beim Ziehen eines", k && F.istRechteck(c));
  pruefe("… der Ort ist die Mitte der Fläche", k && gleich(k.ort, M.ringMitte(c)));
}
{
  // Rückfall: Die Erkennung liefert die Mitte der groben Klasse.
  const teile = { baeume: [fundBaum(10, 10, 3, { hoehe: 7.5, hoeheStufe: { von: 5, bis: 10 } })], hecken: [fundHecke([[0, 0], [10, 0]], { hoehe: 2.25, hoeheStufe: { von: 1.5, bis: 3 } })] };
  const grob = kandidatenAus(teile, { genau: "grob" });
  pruefe("Rückfall (genau „grob“): Herkunft mit genau: \"grob\", die Höhe bleibt die Mitte der Klasse (2,25 m – nicht auf 2,3 gerundet)", grob.length === 2 && grob.every((k) => k.objekt.herkunft.genau === "grob") && grob[0].objekt.hoehe === 7.5 && grob[1].objekt.hoehe === 2.25, JSON.stringify(grob.map((k) => [k.objekt.hoehe, k.objekt.herkunft])));
  const ohneAngabe = V.ausErkennung(ergebnis({ ...teile, hinweise: ["grob"] }), { stand: STAND });
  pruefe("… ohne Angabe zählt der Hinweis „grob“ der Erkennung", ohneAngabe.length === 2 && ohneAngabe.every((k) => k.objekt.herkunft.genau === "grob"));
  const fein = kandidatenAus(teile);
  pruefe("… genau „fein“: keine Angabe genau in der Herkunft", fein.every((k) => !("genau" in k.objekt.herkunft)));
}
{
  const ohneStand = V.ausErkennung(ergebnis({ baeume: [fundBaum(10, 10, 3)] }), { genau: "fein" });
  const falscherStand = V.ausErkennung(ergebnis({ baeume: [fundBaum(10, 10, 3)] }), { stand: "2024-02-30", genau: "fein" });
  pruefe("Ohne Stand (oder mit einem Tag, den es nicht gibt): Herkunft nur mit der Quelle", gleich(ohneStand[0].objekt.herkunft, { quelle: "hoehenmodell" }) && gleich(falscherStand[0].objekt.herkunft, { quelle: "hoehenmodell" }));
  const gerundet = kandidatenAus({ baeume: [fundBaum(10, 10, 3, { hoehe: 7.3 })], hecken: [fundHecke([[0, 0], [10, 0]], { hoehe: 1.86 })] });
  pruefe("Höhe gerundet wie in Bauplan 3.1: Bäume auf 0,5 m (7,3 → 7,5), Hecken auf 0,1 m (1,86 → 1,9)", gerundet[0].objekt.hoehe === 7.5 && gerundet[1].objekt.hoehe === 1.9, JSON.stringify(gerundet.map((k) => k.objekt.hoehe)));
  const sortiert = kandidatenAus({ baeume: [fundBaum(10, 10, 3, { merkmale: ["eckig", "quatsch", "an-grenze", "nachbar", "laenglich", "an-grenze"] })] });
  pruefe("Merkmale: nur Wörter aus der festen Liste, in fester Reihenfolge (nachbar, an-grenze, …, eckig)", sortiert.length === 1 && gleich(sortiert[0].merkmale, ["nachbar", "an-grenze", "laenglich", "eckig"]), JSON.stringify(sortiert.map((k) => k.merkmale)));
}
{
  // Kaputtes bringt nichts zum Absturz
  let fehler = "", liste = null;
  try {
    liste = [
      V.ausErkennung(null), V.ausErkennung({}), V.ausErkennung({ baeume: "x", hecken: null }),
      kandidatenAus({
        baeume: [null, fundBaum(1, 1, 0), fundBaum(1, 1, NaN), { ...fundBaum(1, 1, 3), mitte: [NaN, 5] }],
        hecken: [fundHecke([[0, 0]]), fundHecke([[0, 0], [0, 0]]), { ...fundHecke([[0, 0], [5, 0]]), linie: [[1, "x"], [2, 3]] }],
        gartenhaeuser: [{ ...fundHaeuschen(0, 0, 3, 2), ring: [utm(0, 0), utm(1, 1), utm(0, 0)] }, { ...fundHaeuschen(0, 0, 3, 2), ring: null }],
      }),
    ];
  } catch (e) { fehler = e.message; }
  pruefe("Kaputte Funde (fehlende Listen, Radius 0, NaN, Linie mit einem Punkt, Ring ohne drei Ecken): keine Kandidaten, kein Absturz", fehler === "" && liste.every((l) => Array.isArray(l) && l.length === 0), fehler || JSON.stringify(liste.map((l) => l.length)));
  const ohneWerte = kandidatenAus({ baeume: [fundBaum(1, 1, 3, { hoehe: 0 }), fundBaum(20, 1, 3, { hoehe: 250 }), fundBaum(40, 1, 3, { hoehe: NaN })], hecken: [fundHecke([[0, 0], [5, 0]], { breite: 0 }), fundHecke([[0, 9], [5, 9]], { breite: 25 })] });
  pruefe("… eine Höhe, die keine ist (0, über 100 m, NaN), und eine unmögliche Breite (0, über 20 m) fallen weg – der Fund bleibt", ohneWerte.length === 5 && ohneWerte.slice(0, 3).every((k) => !("hoehe" in k.objekt)) && ohneWerte.slice(3).every((k) => !("breite" in k.objekt) && k.objekt.hoehe === 1.8), JSON.stringify(ohneWerte.map((k) => [k.objekt.hoehe, k.objekt.breite])));
}
{
  // Die Umrechnung lässt sich mitgeben (der Editor nimmt die aus messen.js)
  let aufrufe = 0;
  const zaehlend = (p) => { aufrufe++; return M.nachLngLat(p); };
  const liste = V.ausErkennung(ergebnis({ baeume: [fundBaum(10, 10, 3)], hecken: [fundHecke([[0, 0], [5, 0], [10, 0]])], gartenhaeuser: [fundHaeuschen(20, 20, 3, 2)] }), { nachLngLat: zaehlend, stand: STAND });
  pruefe("Die Umrechnung nachLngLat lässt sich mitgeben: 2 Punkte beim Baum (Mitte, Spitze), 3 bei der Hecke, 4 beim Gartenhaus", liste.length === 3 && aufrufe === 9, `${aufrufe} Aufrufe`);
}

// -------------------------------------------------------------------------
// 3. ausKataster: die eigenen Gebäude, die im Plan fehlen könnten
// -------------------------------------------------------------------------
{
  const geb = (typ, x, mehr = {}) => ({ ring: rechteck(x, 0, 6, 3), ring25832: [], typ, herkunft: { quelle: "kataster", stand: "2024-10-22", kennung: "DENW51AL" + x, art: "Gebäude zum Parken" }, imGrundstueck: true, unterirdisch: false, ...mehr });
  const liste = V.ausKataster([
    geb("garage", 0),
    geb("haus", 10, { imGrundstueck: undefined }), // wie aus erfasseGebaeude: ohne das Feld, nur eigene
    geb("garage", 20, { imGrundstueck: false }), // beim Nachbarn
    geb(null, 30), // Bauteil
    geb("garage", 40, { unterirdisch: true }),
    geb("schuppen", 50), // unbekannter Typ
    geb("rasen", 60), // kein Gebäude
    geb("gartenhaus", 70, { ring: rechteck(70, 0, 3, 3).slice(0, 4) }), // Ring ohne Schlusspunkt
    geb("carport", 80, { ring: [P(80, 0), P(80, 0), P(81, 0)] }), // keine drei Ecken
  ]);
  pruefe("ausKataster: nur eigene Gebäude mit Gebäude-Typ – nicht beim Nachbarn, kein Bauteil, nichts Unterirdisches, kein unbekannter Typ, keine Fläche ohne Ecken", gleich(liste.map((k) => k.objekt.typ), ["garage", "haus", "gartenhaus"]), JSON.stringify(liste.map((k) => k.objekt.typ)));
  const k = liste[0];
  pruefe("… Kandidat mit quelle „kataster“, Sicherheit 1, ohne Merkmale; Objekt mit der Herkunft aus Schritt 1 (Stand, Kennung, Bezeichnung)", gleich(k, { quelle: "kataster", sicherheit: 1, merkmale: [], objekt: { typ: "garage", art: "flaeche", coords: rechteck(0, 0, 6, 3), herkunft: { quelle: "kataster", stand: "2024-10-22", kennung: "DENW51AL0", art: "Gebäude zum Parken" } }, ort: M.ringMitte(rechteck(0, 0, 6, 3)) }), JSON.stringify(k));
  pruefe("… ein Ring ohne Schlusspunkt wird geschlossen", liste[2].objekt.coords.length === 5 && gleich(liste[2].objekt.coords[0], liste[2].objekt.coords[4]));
  const quelle = V.ausKataster([geb("garage", 0, { herkunft: { quelle: "luftbild", stand: "2024-13-01", kennung: "", art: 7 } })]);
  pruefe("… die Quelle ist immer „kataster“; ein falsches Datum, eine leere Kennung oder eine Bezeichnung, die kein Text ist, fallen weg", quelle.length === 1 && gleich(quelle[0].objekt.herkunft, { quelle: "kataster" }), JSON.stringify(quelle.map((k) => k.objekt.herkunft)));
  pruefe("… nichts oder Kaputtes: leere Liste", gleich(V.ausKataster(null), []) && gleich(V.ausKataster([null, {}, { typ: "haus" }]), []));
}

// -------------------------------------------------------------------------
// 4. ordne: Form, Reihenfolge, Nummern
// -------------------------------------------------------------------------
{
  platz = 0;
  const liste = [
    kandidat("baum", 0.61), // eigener Baum, gerade sicher genug
    kandidat("baum", 0.9),
    kandidat("gartenhaus", 0.95), // Gartenhaus: immer Runde 2
    kandidat("baum", 0.92, ["nachbar", "an-grenze"]), // möglicher Nachbarbaum: Runde 2
    kandidat("hecke", 0.85, ["aussen"]), // Hecke beim Nachbarn: Runde 2
    kandidat("hecke", 0.7, ["innen"]),
    kandidat("baum", 0.59), // zu unsicher für Runde 1
    kandidat("garage", 1, [], "kataster"),
    kandidat("baum", 0.9), // gleich sicher wie der zweite: dahinter
  ];
  const vorher = kopie(liste);
  const offen = V.ordne(liste, { objekte: [], erledigt: [], stand: STAND });
  pruefe("ordne: jeder Vorschlag hat genau die Felder aus Bauplan 3.2 (id, rang, quelle, sicherheit, merkmale, objekt)", offen.length === 9 && offen.every((v) => gleich(Object.keys(v), ["id", "rang", "quelle", "sicherheit", "merkmale", "objekt"])), JSON.stringify(Object.keys(offen[0] || {})));
  pruefe("… Kennungen „v-…“, alle verschieden; Nummern 1 bis 9 ohne Lücke", offen.every((v) => /^v-[0-9a-z]+-[0-9a-z]+$/.test(v.id)) && new Set(offen.map((v) => v.id)).size === 9 && gleich(offen.map((v) => v.rang), bis(1, 9)), offen.map((v) => v.id).join(" "));
  // erwartet: Runde 1 zuerst (Kataster, dann nach Sicherheit), dann der Rest nach Sicherheit
  const reihe = offen.map((v) => `${v.objekt.typ}:${v.sicherheit}`);
  pruefe("… Reihenfolge: Runde 1 zuerst – Kataster, dann die sichersten (bei Gleichstand wie geliefert) –, danach der Rest nach Sicherheit", gleich(reihe, ["garage:1", "baum:0.9", "baum:0.9", "hecke:0.7", "baum:0.61", "gartenhaus:0.95", "baum:0.92", "hecke:0.85", "baum:0.59"]) && offen[1].objekt.center[0] < offen[2].objekt.center[0], reihe.join(", "));
  // (Die Erkennung liefert höchstens 0,95 – hier ein Fund mit 1, vor dem Gebäude geliefert.)
  const gleichauf = V.ordne([kandidat("baum", 1), kandidat("garage", 1, [], "kataster")], {});
  pruefe("… Kataster zuerst, auch bei gleicher Sicherheit", gleich(gleichauf.map((v) => v.quelle), ["kataster", "hoehenmodell"]), JSON.stringify(gleichauf.map((v) => [v.quelle, v.sicherheit])));
  pruefe("… die Objekte sind Kopien; die Kandidaten bleiben unverändert", gleich(liste, vorher) && offen[0].objekt !== liste[7].objekt);
  pruefe("… im Vorschlag stehen weder Ort noch Spitze (sie werden nicht gespeichert)", offen.every((v) => !("ort" in v) && !("spitze" in v)));
  pruefe("… Merkmale bleiben, wie sie waren", gleich(offen[6].merkmale, ["nachbar", "an-grenze"]) && gleich(offen[7].merkmale, ["aussen"]) && gleich(offen[0].merkmale, []));
  const fremd = V.ordne([{ ...kandidat("baum", 0.8), merkmale: ["eckig", "anbau", "aussen", 7, "nachbar", "an-grenze"] }, { ...kandidat("hecke", 0.8), merkmale: ["nachbar", "innen"] }, { ...kandidat("garage", 1, [], "kataster"), merkmale: ["anbau"] }], {});
  pruefe("… Merkmale, die es für den Typ nicht gibt, fallen weg (feste Reihenfolge)", gleich(Object.fromEntries(fremd.map((v) => [v.objekt.typ, v.merkmale])), { garage: [], hecke: ["innen"], baum: ["nachbar", "an-grenze", "eckig"] }), JSON.stringify(fremd.map((v) => [v.objekt.typ, v.merkmale])));
}
{
  platz = 0;
  const viele = Array.from({ length: 250 }, (_, i) => kandidat("baum", 0.3 + (i % 60) / 100));
  const offen = V.ordne(viele, {});
  pruefe("Obergrenze: aus 250 Kandidaten werden höchstens 200 Vorschläge (die ersten), Nummern 1 bis 200", offen.length === V.OFFEN_MAX && V.OFFEN_MAX === 200 && gleich(offen.map((v) => v.rang), bis(1, 200)), `${offen.length}`);
  let fehler = "", leer = null;
  try { leer = [V.ordne(null), V.ordne(undefined, null), V.ausErkennung(null, null), V.ordne([null, {}, { objekt: { typ: "baum", art: "kreis" } }, { objekt: { typ: "drache", art: "kreis", center: P(0, 0), radius: 2 } }], { objekte: null, erledigt: "x" })]; } catch (e) { fehler = e.message; }
  pruefe("… nichts oder Kaputtes (kein Objekt, keine Form, unbekannter Typ): keine Vorschläge, kein Absturz", fehler === "" && leer.every((l) => gleich(l, [])), fehler || JSON.stringify(leer));
  const ohneSicherheit = V.ordne([{ ...kandidat("baum", undefined) }, { ...kandidat("baum", 7) }], {});
  pruefe("… eine Sicherheit, die keine ist, gilt als 0,5", ohneSicherheit.length === 2 && ohneSicherheit.every((v) => v.sicherheit === 0.5));
}

// -------------------------------------------------------------------------
// 5. ordne: Überschneidungen mit dem Plan (Bauplan 5.3)
// -------------------------------------------------------------------------
{
  // Baum: Kreismitte in einem vorhandenen Baum – oder dessen Mitte in seiner Krone
  const [klein] = kandidatenAus({ baeume: [fundBaum(12, 10, 1)] });
  const [gross] = kandidatenAus({ baeume: [fundBaum(12.5, 10, 3)] });
  const [daneben] = kandidatenAus({ baeume: [fundBaum(15, 10, 2)] });
  pruefe("Baum: seine Kreismitte liegt in einem vorhandenen Baum (2 m neben dessen Mitte, Radius 3 m) – entfällt", faelltWeg(klein, [planBaum(10, 10, 3)]));
  pruefe("… die Mitte eines vorhandenen kleinen Baums liegt in seiner Krone (2,5 m, Radius 3 m) – entfällt", faelltWeg(gross, [planBaum(10, 10, 1)]));
  pruefe("… zwei Bäume, deren Kronen sich nur berühren (5 m, Radien je 2 m) – bleibt", bleibt(daneben, [planBaum(10, 10, 2)]));
  // Für den Nachbarbaum gilt dieselbe Regel – in beide Richtungen: Er ist
  // ein Kreis wie der Baum.
  const [nachbarKlein] = kandidatenAus({ baeume: [fundBaum(12, 10, 1, { merkmale: ["nachbar"] })] });
  const nachbarImPlan = (x, y, radius) => ({ ...planBaum(x, y, radius), typ: "nachbarbaum" });
  pruefe("… ebenso ein Nachbarbaum: Seine Kreismitte liegt in einem vorhandenen Baum oder Nachbarbaum – entfällt; ein Nachbarbaum im Plan hält auch einen Baum fern; Kronen, die sich nur berühren – bleibt", nachbarKlein.objekt.typ === "nachbarbaum" && faelltWeg(nachbarKlein, [planBaum(10, 10, 3)]) && faelltWeg(nachbarKlein, [nachbarImPlan(10, 10, 3)]) && faelltWeg(klein, [nachbarImPlan(10, 10, 3)]) && bleibt(daneben, [nachbarImPlan(10, 10, 2)]));
  // … oder seine höchste Stelle liegt in einem Gebäude oder Pool
  const spitzeIn = (x, y) => kandidatenAus({ baeume: [fundBaum(35, 43, 4, { spitze: utm(x, y) })] })[0];
  const haus = planFlaeche("haus", rechteck(30, 30, 10, 8));
  pruefe("… seine höchste Stelle liegt in einem Haus (die Kreismitte draußen) – entfällt", faelltWeg(spitzeIn(35, 37), [haus]));
  pruefe("… seine höchste Stelle liegt in einem Pool – entfällt", faelltWeg(spitzeIn(35, 37), [planFlaeche("pool", rechteck(32, 35, 6, 4))]));
  pruefe("… in einer Garage, einem Carport, einem Gartenhaus (alles „bebaut“) – entfällt", ["garage", "carport", "gartenhaus", "ueberdachung", "gewaechshaus"].every((typ) => faelltWeg(spitzeIn(35, 37), [planFlaeche(typ, rechteck(30, 30, 10, 8))])));
  pruefe("… in einem Beet, auf der Terrasse oder im Rest-Rasen – bleibt", ["beet", "terrasse", "rasen"].every((typ) => bleibt(spitzeIn(35, 37), [planFlaeche(typ, rechteck(30, 30, 10, 8))])) && bleibt(spitzeIn(35, 37), [{ id: "r", typ: "rasen", art: "flaeche", rest: true, multi: [[rechteck(0, 0, 60, 60), rechteck(20, 20, 2, 2)]] }]));
  const mitteImHaus = kandidatenAus({ baeume: [fundBaum(35, 37, 4, { spitze: utm(35, 39) })] })[0];
  pruefe("… nur die Kreismitte liegt im Haus, die höchste Stelle daneben (die Krone ragt übers Dach) – bleibt", bleibt(mitteImHaus, [haus]));
  pruefe("… eine Spitze im Loch des Rest-Rasens oder außerhalb jeder Fläche zählt nicht als „im Gebäude“", bleibt(spitzeIn(21, 21), [{ id: "g", typ: "garage", art: "flaeche", multi: [[rechteck(0, 0, 60, 60), rechteck(20, 20, 2, 2)]] }]));
}
{
  // Hecke: Vorhandene Linien laufen auf ganzer Länge höchstens 1,5 m daneben
  const [hecke] = kandidatenAus({ hecken: [fundHecke([[0, 0], [10, 0], [10, 6]])] });
  pruefe("Hecke: ein Zaun auf ganzer Länge 1 m daneben – entfällt", faelltWeg(hecke, [planLinie("zaun", [0, 1], [9, 1], [9, 6])]));
  const [gerade] = kandidatenAus({ hecken: [fundHecke([[0, 0], [10, 0]])] });
  pruefe("… eine gerade Hecke: ein Zaun 1,4 m daneben – entfällt; 1,6 m daneben – bleibt", faelltWeg(gerade, [planLinie("zaun", [-0.5, 1.4], [10.5, 1.4])]) && bleibt(gerade, [planLinie("zaun", [-0.5, 1.6], [10.5, 1.6])]));
  pruefe("… über Eck: An der Ecke liegt der Zaun 1 m innen gut 1,41 m weg – entfällt noch; 1,2 m innen sind es 1,7 m – bleibt", faelltWeg(hecke, [planLinie("zaun", [0, 1], [9, 1], [9, 6])]) && bleibt(hecke, [planLinie("zaun", [0, 1.2], [8.8, 1.2], [8.8, 6])]));
  pruefe("… eine vorhandene Hecke 0,5 m daneben – entfällt", faelltWeg(hecke, [planLinie("hecke", [0, -0.5], [10.5, -0.5], [10.5, 6])]));
  pruefe("… ein Zaun nur auf halber Länge – bleibt (der Rest der Hecke steckt nicht im Plan)", bleibt(hecke, [planLinie("zaun", [0, 1], [8, 1])]));
  pruefe("… zwei Zaunstücke, die zusammen die ganze Länge begleiten – entfällt", faelltWeg(hecke, [planLinie("zaun", [0, 1], [6, 1]), planLinie("zaun", [6, 1], [9, 1], [9, 6])]));
  pruefe("… ein Weg (eine Fläche) unter der Hecke zählt nicht – bleibt", bleibt(hecke, [planFlaeche("weg", rechteck(-1, -1, 12, 2))]));
}
{
  // Gartenhaus: mehr als ein Viertel auf vorhandenen Flächen (Rasen zählt nicht)
  const [haeuschen] = kandidatenAus({ gartenhaeuser: [fundHaeuschen(20, 20, 3, 2)] });
  pruefe("Gartenhaus 3 × 2 m: zu 30 % auf einer Terrasse – entfällt", faelltWeg(haeuschen, [planFlaeche("terrasse", rechteck(19, 19, 1.9, 4))]));
  pruefe("… zu 20 % – bleibt", bleibt(haeuschen, [planFlaeche("terrasse", rechteck(19, 19, 1.6, 4))]));
  pruefe("… ganz auf Rasen (auch dem Rest-Rasen) – bleibt", bleibt(haeuschen, [planFlaeche("rasen", rechteck(0, 0, 50, 50))]) && bleibt(haeuschen, [{ id: "r", typ: "rasen", art: "flaeche", rest: true, multi: [[rechteck(0, 0, 50, 50)]] }]));
  pruefe("… ganz unter der Krone eines Baums – bleibt (eine Krone darf über ein Häuschen ragen)", bleibt(haeuschen, [planBaum(21.5, 21, 5)]));
  pruefe("… je 15 % auf einem Beet und einer Terrasse (zusammen 30 %) – entfällt", faelltWeg(haeuschen, [planFlaeche("beet", rechteck(19, 19, 1.45, 4)), planFlaeche("terrasse", rechteck(22.55, 19, 2, 4))]));
  pruefe("… ein Beet auf der Terrasse, beide über denselben 20 % – zählt nur einmal, bleibt", bleibt(haeuschen, [planFlaeche("terrasse", rechteck(19, 19, 1.6, 4)), planFlaeche("beet", rechteck(19, 19, 1.6, 4))]));
  // Über Kreuz: zwei Dreiecke von je 1,04 m² (zusammen 35 %). Zöge man die
  // Schleifen voneinander ab, wäre die Fläche 0 m² – und das Häuschen bliebe.
  pruefe("… eine über Kreuz gezeichnete Fläche zählt mit beiden Schleifen (wie in der Bilanz): zusammen 35 % – entfällt", faelltWeg(haeuschen, [planFlaeche("beet", ring([20.2, 20.2], [22.8, 21.8], [22.8, 20.2], [20.2, 21.8]))]));
  pruefe("… eine Linie (Zaun) quer darüber zählt nicht – bleibt", bleibt(haeuschen, [planLinie("zaun", [19, 21], [24, 21])]));
  // Gebäude aus dem Kataster: dieselbe Regel
  const [garage] = V.ausKataster([{ ring: rechteck(0, 0, 10, 8), typ: "haus", herkunft: { quelle: "kataster" }, imGrundstueck: true }]);
  pruefe("Gebäude aus dem Kataster: ein selbst gezeichnetes Haus, etwas neben dem amtlichen Umriss (1 m, 0,5 m) – entfällt", faelltWeg(garage, [planFlaeche("haus", rechteck(1, 0.5, 10, 8))]));
  pruefe("… ein Haus woanders – bleibt", bleibt(garage, [planFlaeche("haus", rechteck(20, 0, 10, 8))]));
  pruefe("… kaputte Objekte im Plan (ohne Ecken, mit NaN) stören nicht", bleibt(garage, [planFlaeche("haus", [P(0, 0), [NaN, 1], P(2, 2), P(0, 0)]), { typ: "haus", art: "flaeche" }, null, { typ: "zaun", art: "linie", coords: [P(0, 0)] }]));
}

// -------------------------------------------------------------------------
// 6. ordne: Erledigtes kommt nicht wieder – außer bei neuerem Stand
// -------------------------------------------------------------------------
{
  const [baum] = kandidatenAus({ baeume: [fundBaum(50, 50, 3)] });
  const eintrag = (mehr = {}) => ({ typ: "baum", ort: P(50, 51.4), antwort: "gibt-es-nicht", stand: STAND, ...mehr });
  pruefe("Erledigt: gleicher Typ, 1,4 m daneben, gleicher Stand – kommt nicht wieder (gleich welche Antwort)", V.ANTWORTEN.every((antwort) => faelltWeg(baum, [], { erledigt: [eintrag({ antwort })] })));
  pruefe("… 1,6 m daneben – kommt wieder (ein anderer Baum)", bleibt(baum, [], { erledigt: [eintrag({ ort: P(50, 51.6) })] }));
  pruefe("… ein anderer Typ an derselben Stelle – kommt wieder", bleibt(baum, [], { erledigt: [eintrag({ typ: "hecke" })] }));
  pruefe("… das Land hat neu gemessen (der Kandidat hat einen neueren Stand) – kommt wieder", bleibt(baum, [], { erledigt: [eintrag({ stand: "2022-07-01" })] }));
  pruefe("… ein älterer Stand als beim Erledigten – kommt nicht wieder", faelltWeg(baum, [], { erledigt: [eintrag({ stand: "2026-07-01" })] }));
  pruefe("… Erledigtes ohne Stand – kommt nicht wieder (neuer lässt sich nicht sagen)", faelltWeg(baum, [], { erledigt: [eintrag({ stand: undefined })] }));
  const [ohneStand] = V.ausErkennung(ergebnis({ baeume: [fundBaum(50, 50, 3)] }), { genau: "fein" });
  pruefe("… ein Kandidat ohne eigenen Stand nimmt den Stand der Suche (ordne: stand) – mit neuerem kommt er wieder, ohne Stand nicht", bleibt(ohneStand, [], { erledigt: [eintrag()], stand: "2026-06-30" }) && faelltWeg(ohneStand, [], { erledigt: [eintrag()] }));
  pruefe("… kaputte Einträge (ohne Ort, null) stören nicht", bleibt(baum, [], { erledigt: [null, { typ: "baum" }, { typ: "baum", ort: [NaN, 1], stand: STAND }] }));
  // Baum und Nachbarbaum gelten dabei als derselbe Typ: Ob die Erkennung
  // einen Baum dicht an der Grenze als eigenen oder als den des Nachbarn
  // meldet, kann sich ändern – und die Nutzerin stellt den Typ vielleicht
  // selbst um. Verworfenes soll nicht unter dem anderen Typ wiederkommen.
  const [nachbarbaum] = kandidatenAus({ baeume: [fundBaum(50, 50, 3, { merkmale: ["nachbar"] })] });
  pruefe("… Baum und Nachbarbaum gelten dabei als derselbe Typ: Ein verworfener Baum kommt nicht als Nachbarbaum wieder – und ein verworfener Nachbarbaum nicht als Baum (gleich welche Antwort)", nachbarbaum.objekt.typ === "nachbarbaum" && V.ANTWORTEN.every((antwort) => faelltWeg(nachbarbaum, [], { erledigt: [eintrag({ antwort })] }) && faelltWeg(baum, [], { erledigt: [eintrag({ typ: "nachbarbaum", antwort })] })));
  pruefe("… auch dabei gilt: Hat das Land neu gemessen, kommt er wieder; 1,6 m daneben oder ein anderer Typ (Hecke) hält ihn nicht fern", bleibt(nachbarbaum, [], { erledigt: [eintrag({ stand: "2022-07-01" })] }) && bleibt(baum, [], { erledigt: [eintrag({ typ: "nachbarbaum", stand: "2022-07-01" })] }) && bleibt(nachbarbaum, [], { erledigt: [eintrag({ ort: P(50, 51.6) })] }) && bleibt(nachbarbaum, [], { erledigt: [eintrag({ typ: "hecke" })] }));
  const [garage] = V.ausKataster([{ ring: rechteck(0, 0, 6, 3), typ: "garage", herkunft: { quelle: "kataster", stand: "2024-10-22" }, imGrundstueck: true }]);
  const garagenEintrag = (stand) => ({ typ: "garage", ort: M.ringMitte(rechteck(0, 0, 6, 3)), antwort: "gibt-es-nicht", stand });
  pruefe("… beim Kataster zählt sein eigener Stand: gleich – kommt nicht wieder; das Kataster ist neuer – kommt wieder", faelltWeg(garage, [], { erledigt: [garagenEintrag("2024-10-22")], stand: "2030-01-01" }) && bleibt(garage, [], { erledigt: [garagenEintrag("2023-01-15")], stand: STAND }));
}

// -------------------------------------------------------------------------
// 7. ladung: Runde 1 und Runde 2, je höchstens 10
// -------------------------------------------------------------------------
{
  // Das Beispiel des Bauplans: 9 offen, davon 6 in Runde 1
  platz = 0;
  const liste = [
    ...[0.9, 0.85, 0.8, 0.75, 0.7, 0.65].map((s) => kandidat("baum", s)),
    kandidat("gartenhaus", 0.55), kandidat("baum", 0.5, ["nachbar", "an-grenze"]), kandidat("hecke", 0.45, ["aussen"]),
  ];
  let zustand = { stand: STAND, genau: "fein", offen: V.ordne(liste, {}), erledigt: [] };
  const erste = V.ladung(zustand.offen);
  pruefe("ladung: 9 offen, davon 6 in Runde 1 – zuerst Runde 1 mit den Nummern 1 bis 6", erste.runde === 1 && gleich(nummern(zustand.offen, erste.ids), bis(1, 6)), JSON.stringify(erste));
  pruefe("… „Alle 6 übernehmen“ meint genau diese; die Statuszeile zählt alle 9", V.KNOEPFE.alle(erste.ids.length) === "Alle 6 übernehmen" && V.status("start", { gesamt: zustand.offen.length }) === "9 Vorschläge – zählen erst nach „Stimmt“");
  for (const id of erste.ids) zustand = V.erledige(zustand, id, "stimmt");
  const zweite = V.ladung(zustand.offen);
  pruefe("… sind die 6 beantwortet: Runde 2 mit den Nummern 7 bis 9", zweite.runde === 2 && gleich(nummern(zustand.offen, zweite.ids), [7, 8, 9]), JSON.stringify(zweite));
  pruefe("… dort „Weitere, etwas unsicherer · Vorschlag 7 von 9“", V.status("runde2", { nummer: 7, gesamt: V.gesamtzahl(zustand.offen) }) === "Weitere, etwas unsicherer · Vorschlag 7 von 9");
}
{
  platz = 0;
  const v = V.ordne([
    kandidat("gartenhaus", 0.95), kandidat("baum", 0.9, ["nachbar", "an-grenze"]), kandidat("hecke", 0.8, ["aussen"]),
    kandidat("hecke", 0.8, ["innen"]), kandidat("hecke", 0.8, ["grenze"]), kandidat("baum", 0.6), kandidat("baum", 0.59),
    kandidat("gartenhaus", 1, [], "kataster"), kandidat("baum", 0.9, ["an-grenze", "am-haus"]),
    kandidat("nachbarbaum", 0.95, ["nachbar"]), kandidat("nachbarbaum", 0.9),
  ], {});
  const runde = (typ, s, m = []) => V.runde(v.find((x) => x.objekt.typ === typ && x.sicherheit === s && gleich(x.merkmale, m)));
  pruefe("Runde 2: jedes Gartenhaus (auch mit 0,95), jeder mögliche Nachbarbaum (auch mit 0,9), jede Hecke beim Nachbarn", runde("gartenhaus", 0.95) === 2 && runde("baum", 0.9, ["nachbar", "an-grenze"]) === 2 && runde("hecke", 0.8, ["aussen"]) === 2);
  pruefe("… und jeder Nachbarbaum (Typ „nachbarbaum“) – auch mit 0,95 und auch ganz ohne Merkmal; sein Merkmal „nachbar“ bleibt dabei", runde("nachbarbaum", 0.95, ["nachbar"]) === 2 && runde("nachbarbaum", 0.9) === 2 && v.filter((x) => x.objekt.typ === "nachbarbaum").length === 2);
  pruefe("… und was unter 0,6 liegt (0,59)", runde("baum", 0.59) === 2);
  pruefe("Runde 1: ab 0,6 (genau 0,6 zählt), Hecken auf der eigenen Seite oder auf der Grenze, Bäume mit anderen Merkmalen", runde("baum", 0.6) === 1 && runde("hecke", 0.8, ["innen"]) === 1 && runde("hecke", 0.8, ["grenze"]) === 1 && runde("baum", 0.9, ["an-grenze", "am-haus"]) === 1);
  pruefe("… und alles aus dem Kataster – auch ein Gartenhaus laut Kataster", runde("gartenhaus", 1) === 1);
}
{
  // Mehr als 10 kommen für Runde 1 in Frage: die übrigen stehen ab Nummer 11 in Runde 2
  platz = 0;
  const offen = V.ordne([...Array.from({ length: 14 }, (_, i) => kandidat("baum", 0.95 - i / 100)), kandidat("gartenhaus", 0.9), kandidat("baum", 0.4), kandidat("hecke", 0.5, ["aussen"])], {});
  const erste = V.ladung(offen);
  pruefe("14 sichere und 3 andere: Runde 1 hat höchstens 10 (Nummern 1 bis 10)", erste.runde === 1 && gleich(nummern(offen, erste.ids), bis(1, 10)), JSON.stringify(nummern(offen, erste.ids)));
  const rest = offen.filter((x) => !erste.ids.includes(x.id));
  const zweite = V.ladung(rest);
  const uebrigeSichere = rest.filter((x) => x.objekt.typ === "baum" && x.sicherheit >= 0.6);
  pruefe("… danach Runde 2 – ohne „Alle übernehmen“ – mit den Nummern 11 bis 17; die 4 übrigen sicheren Bäume stehen dort, nach Sicherheit eingereiht", zweite.runde === 2 && gleich(nummern(offen, zweite.ids), bis(11, 17)) && uebrigeSichere.length === 4 && uebrigeSichere.every((x) => V.runde(x) === 2 && x.rang > 10) && gleich(rest.map((x) => x.sicherheit), [...rest.map((x) => x.sicherheit)].sort((a, b) => b - a)), JSON.stringify(rest.map((x) => [x.rang, x.objekt.typ, x.sicherheit])));
}
{
  // Runde 2 in Ladungen zu je höchstens 10 – nach Zehnern der Nummern
  platz = 0;
  let offen = V.ordne([...Array.from({ length: 6 }, () => kandidat("baum", 0.9)), ...Array.from({ length: 19 }, (_, i) => kandidat("baum", 0.5 - i / 100))], {});
  const folge = [];
  let sicherung = 0;
  while (offen.length && sicherung++ < 10) {
    const l = V.ladung(offen);
    folge.push([l.runde, nummern(offen, l.ids)]);
    offen = offen.filter((x) => !l.ids.includes(x.id));
  }
  pruefe("25 offen, 6 davon in Runde 1: Ladungen 1–6 (Runde 1), dann 7–10, 11–20 und 21–25 (Runde 2) – nie mehr als 10", gleich(folge, [[1, bis(1, 6)], [2, bis(7, 10)], [2, bis(11, 20)], [2, bis(21, 25)]]), JSON.stringify(folge));
  platz = 0;
  offen = V.ordne(Array.from({ length: 25 }, (_, i) => kandidat("baum", 0.5 - i / 100)), {});
  const vorher = V.ladung(offen);
  const ohneEinen = offen.filter((x) => x.rang !== 3);
  const nachher = V.ladung(ohneEinen);
  pruefe("… die Ladung bleibt beisammen: Ist Nummer 3 beantwortet, rückt Nummer 11 nicht nach", gleich(nummern(offen, vorher.ids), bis(1, 10)) && gleich(nummern(offen, nachher.ids), [1, 2, 4, 5, 6, 7, 8, 9, 10]), JSON.stringify(nummern(offen, nachher.ids)));
  pruefe("… dieselbe Ladung bei jeder Frage (auch nach dem Neuladen – sie hängt nur an den Nummern)", gleich(V.ladung(kopie(ohneEinen)), nachher));
}
{
  platz = 0;
  const offen = V.ordne([kandidat("baum", 0.9), kandidat("baum", 0.8), kandidat("gartenhaus", 0.5)], {});
  const nurRunde2 = offen.filter((x) => x.rang === 3);
  const zurueck = [offen[0], ...nurRunde2]; // „Rückgängig“ holt Nummer 1 zurück
  pruefe("Holt „Rückgängig“ einen Vorschlag aus Runde 1 zurück, gehört wieder Runde 1 auf die Karte", V.ladung(nurRunde2).runde === 2 && gleich(V.ladung(zurueck), { runde: 1, ids: [offen[0].id] }));
  pruefe("Nichts offen: { runde: null, ids: [] } – Kaputtes wird übergangen", gleich(V.ladung([]), { runde: null, ids: [] }) && gleich(V.ladung(null), { runde: null, ids: [] }) && gleich(V.ladung([null, { id: "x", rang: 0, objekt: offen[0].objekt }, { id: "y", rang: 2 }]), { runde: null, ids: [] }));
  pruefe("gesamtzahl: die höchste Nummer der offenen Vorschläge (nicht ihre Zahl) – leer: 0", V.gesamtzahl(offen) === 3 && V.gesamtzahl([offen[0], offen[2]]) === 3 && V.gesamtzahl([offen[0], offen[1]]) === 2 && V.gesamtzahl([]) === 0);
}

// -------------------------------------------------------------------------
// 8. alsObjekt – und was gaerten.js (Format 5) daraus liest
// -------------------------------------------------------------------------
{
  const offen = V.ordne([
    ...kandidatenAus({ baeume: [fundBaum(10, 10, 3.8, { hoehe: 7 })], hecken: [fundHecke([[0, 30], [12, 30.4]], { hoehe: 1.9, breite: 1.3 })], gartenhaeuser: [fundHaeuschen(30, 5, 5.5, 3)] }),
    ...V.ausKataster([{ ring: rechteck(40, 20, 6, 3), typ: "garage", herkunft: { quelle: "kataster", stand: "2024-10-22", kennung: "DENW51AL2000G0KaBL", art: "Gebäude zum Parken" }, imGrundstueck: true }]),
  ], {});
  const objekte = offen.map((v, i) => V.alsObjekt(v, "objekt-" + i));
  const vom = (typ) => offen.find((v) => v.objekt.typ === typ);
  pruefe("alsObjekt: das Objekt des Vorschlags samt Kennung – sonst nichts dazu", offen.length === 4 && objekte.every((o, i) => gleich(o, { id: "objekt-" + i, ...offen[i].objekt })), JSON.stringify(objekte[0]));
  const baumVorschlag = vom("baum");
  const geaendert = V.alsObjekt(baumVorschlag, "x");
  geaendert.center[0] = 0;
  geaendert.herkunft.stand = "1999-01-01";
  pruefe("… eine Kopie: Wer das Objekt ändert, ändert den Vorschlag nicht", baumVorschlag.objekt.center[0] !== 0 && baumVorschlag.objekt.herkunft.stand === STAND);
  pruefe("… kein Feld „vorschlag“, kein Name; ohne Kennung gibt es eine neue", objekte.every((o) => !("vorschlag" in o) && !("name" in o)) && typeof V.alsObjekt(baumVorschlag).id === "string" && V.alsObjekt(baumVorschlag).id !== V.alsObjekt(baumVorschlag).id);
  pruefe("… kein Vorschlag, kein Objekt: null", V.alsObjekt(null, "x") === null && V.alsObjekt({}, "x") === null && V.alsObjekt({ objekt: { typ: "baum" } }, "x") === null);
  const gelesen = G.pruefeObjekte(objekte);
  pruefe("pruefeObjekte (gaerten.js) nimmt alle vier an – Baum, Hecke, Gartenhaus, Gebäude aus dem Kataster", gelesen.verworfen === 0 && gelesen.objekte.length === 4, JSON.stringify(gelesen.verworfen));
  // Was schon Format 4 konnte: Form, Höhe und Herkunft (Quelle „hoehenmodell“ und Stand) bleiben genau so.
  const kern = (o) => ({ id: o.id, typ: o.typ, art: o.art, center: o.center, radius: o.radius, coords: o.coords, hoehe: o.hoehe, herkunft: o.herkunft && { quelle: o.herkunft.quelle, stand: o.herkunft.stand, kennung: o.herkunft.kennung, art: o.herkunft.art } });
  const gelesenVom = (typ) => gelesen.objekte.find((o) => o.typ === typ);
  pruefe("… dabei bleiben Kennung, Typ, Form, Höhe und Herkunft (Quelle „hoehenmodell“ samt Stand; beim Kataster Kennung und Bezeichnung) genau erhalten", gelesen.objekte.every((o, i) => gleich(kern(o), kern(objekte[i]))) && gelesenVom("baum").hoehe === 7 && gleich(gelesenVom("baum").herkunft, { quelle: "hoehenmodell", stand: STAND }) && gleich(gelesenVom("garage").herkunft, { quelle: "kataster", stand: "2024-10-22", kennung: "DENW51AL2000G0KaBL", art: "Gebäude zum Parken" }), JSON.stringify(gelesen.objekte.map((o) => [o.typ, o.hoehe, o.herkunft])));
  pruefe("… das Gartenhaus bleibt ein Rechteck (istRechteck)", F.istRechteck(gelesenVom("gartenhaus").coords));
  // Was erst Format 5 kann: die Breite der Hecke (gaerten.js prüft sie –
  // 1,3 m ist eine gewöhnliche Hecke) und genau: "grob" in der Herkunft.
  // (Solange gaerten.js noch Format 4 war, stand hier je ein „HINWEIS
  // (offen)“; seit Format 5 sind es Prüfungen.)
  const hecke = gelesenVom("hecke");
  pruefe("… die Breite der Hecke bleibt (1,3 m)", hecke.breite === 1.3, String(hecke.breite));
  const [grob] = V.ordne(kandidatenAus({ baeume: [fundBaum(10, 10, 3, { hoehe: 7.5 })] }, { genau: "grob" }), {});
  const grobGelesen = G.pruefeObjekte([V.alsObjekt(grob, "g")]);
  pruefe("… auch ein Vorschlag aus dem Rückfall wird gelesen (Höhe 7,5 m = Mitte von „5 bis 10 m“)", grobGelesen.verworfen === 0 && grobGelesen.objekte[0].hoehe === 7.5);
  pruefe("… und mit ihm die Angabe genau: „grob“ in seiner Herkunft", grobGelesen.objekte[0].herkunft.genau === "grob", JSON.stringify(grobGelesen.objekte[0].herkunft));
}

// -------------------------------------------------------------------------
// 9. erledige, entfallenDurch, antwortZahlen
// -------------------------------------------------------------------------
{
  const offen = V.ordne([
    ...kandidatenAus({ baeume: [fundBaum(10, 10, 3)], hecken: [fundHecke([[0, 30], [12, 30]])], gartenhaeuser: [fundHaeuschen(30, 5, 3, 2)] }),
    ...V.ausKataster([{ ring: rechteck(40, 20, 6, 3), typ: "garage", herkunft: { quelle: "kataster", stand: "2024-10-22" }, imGrundstueck: true }]),
  ], {});
  const zustand = { stand: STAND, genau: "fein", offen, erledigt: [] };
  const vorher = kopie(zustand);
  const [garage, baum, hecke, haeuschen] = offen; // (Kataster zuerst; das Häuschen in Runde 2)
  let z = V.erledige(zustand, baum.id, "stimmt");
  z = V.erledige(z, hecke.id, "geaendert");
  z = V.erledige(z, haeuschen.id, "gibt-es-nicht");
  z = V.erledige(z, garage.id, "gibt-es-nicht");
  pruefe("erledige: der Vorschlag verschwindet aus „offen“ …", z.offen.length === 0 && garage.objekt.typ === "garage" && baum.objekt.typ === "baum" && hecke.objekt.typ === "hecke" && haeuschen.objekt.typ === "gartenhaus", JSON.stringify(offen.map((v) => v.objekt.typ)));
  pruefe("… und steht mit Typ, Ort (Kreismitte, Mitte der Linie, Mitte der Fläche), Antwort und Stand unter „erledigt“", gleich(z.erledigt, [
    { typ: "baum", ort: baum.objekt.center, antwort: "stimmt", stand: STAND },
    { typ: "hecke", ort: M.linienMitte(hecke.objekt.coords), antwort: "geaendert", stand: STAND },
    { typ: "gartenhaus", ort: M.ringMitte(haeuschen.objekt.coords), antwort: "gibt-es-nicht", stand: STAND },
    { typ: "garage", ort: M.ringMitte(garage.objekt.coords), antwort: "gibt-es-nicht", stand: "2024-10-22" },
  ]), JSON.stringify(z.erledigt));
  pruefe("… Stand und Genauigkeit der Suche bleiben, der alte Zustand ist unverändert", z.stand === STAND && z.genau === "fein" && gleich(zustand, vorher));
  pruefe("… eine Kennung, die nicht offen ist: derselbe Zustand zurück", V.erledige(zustand, "v-gibt-es-nicht", "stimmt") === zustand && V.erledige(null, "x", "stimmt") === null);
  let fehler = "";
  try { V.erledige(zustand, baum.id, "vielleicht"); } catch (e) { fehler = e.message; }
  pruefe("… eine unbekannte Antwort ist ein Fehler im Programm – sofort und deutlich", /unbekannte Antwort „vielleicht“/.test(fehler) && gleich(zustand, vorher), fehler);
  const ohneEigenenStand = { ...baum, objekt: { ...baum.objekt, herkunft: { quelle: "hoehenmodell" } } };
  const mitErsatz = V.erledige({ stand: "2025-07-01", offen: [ohneEigenenStand], erledigt: [] }, baum.id, "stimmt");
  pruefe("… hat das Objekt keinen Stand, gilt der Stand der Suche", mitErsatz.erledigt[0].stand === "2025-07-01");
  const voll = { ...zustand, erledigt: Array.from({ length: V.ERLEDIGT_MAX }, (_, i) => ({ typ: "baum", ort: P(i, 0), antwort: "stimmt", stand: STAND })) };
  const danach = V.erledige(voll, baum.id, "gibt-es-nicht");
  pruefe("… höchstens 1.000 Einträge: der älteste fällt weg, der neue steht am Ende", V.ERLEDIGT_MAX === 1000 && danach.erledigt.length === 1000 && gleich(danach.erledigt[0].ort, P(1, 0)) && danach.erledigt[999].antwort === "gibt-es-nicht");
  // Was beantwortet ist, kommt bei „Automatisch ergänzen“ nicht wieder
  const kandidaten = [
    ...kandidatenAus({ baeume: [fundBaum(10, 10, 3)], hecken: [fundHecke([[0, 30], [12, 30]])], gartenhaeuser: [fundHaeuschen(30, 5, 3, 2)] }),
    ...V.ausKataster([{ ring: rechteck(40, 20, 6, 3), typ: "garage", herkunft: { quelle: "kataster", stand: "2024-10-22" }, imGrundstueck: true }]),
  ];
  pruefe("Nach den Antworten kommt nichts davon wieder (ordne mit „erledigt“)", V.ordne(kandidaten, { erledigt: z.erledigt, stand: STAND }).length === 0);
  const neuerStand = [...V.ausErkennung(ergebnis({ baeume: [fundBaum(10, 10, 3)], gartenhaeuser: [fundHaeuschen(30, 5, 3, 2)] }), { stand: "2026-06-20", genau: "fein" })];
  pruefe("… hat das Land neu gemessen (Stand 2026-06-20), kommt alles wieder – was übernommen ist, hält dann der Plan fern (ordne prüft die Überschneidungen)", V.ordne(neuerStand, { erledigt: z.erledigt }).length === 2);
  pruefe("antwortZahlen: „geändert“ zählt als übernommen", gleich(V.antwortZahlen(z.erledigt), { uebernommen: 2, verworfen: 2 }) && gleich(V.antwortZahlen([null, { antwort: "x" }]), { uebernommen: 0, verworfen: 0 }));
}
{
  const offen = V.ordne(kandidatenAus({
    baeume: [fundBaum(10, 10, 3), fundBaum(35, 37, 3, { spitze: utm(35, 41) })],
    hecken: [fundHecke([[0, 30], [12, 30]])],
    gartenhaeuser: [fundHaeuschen(30, 5, 3, 2)],
  }), {});
  const ids = offen.map((v) => v.id);
  const nur = (liste) => liste.map((v) => ids.indexOf(v.id));
  pruefe("entfallenDurch: ohne neue Objekte bleibt alles, mit Kennung und Nummer", gleich(V.entfallenDurch(offen, []), offen));
  pruefe("… ein selbst gesetzter Baum auf dem vorgeschlagenen – dieser fällt still weg", gleich(nur(V.entfallenDurch(offen, [planBaum(10.5, 10, 2)])), [1, 2, 3]));
  pruefe("… ein Zaun an der vorgeschlagenen Hecke – sie fällt weg", gleich(nur(V.entfallenDurch(offen, [planLinie("zaun", [0, 30.5], [12, 30.5])])), [0, 1, 3]));
  pruefe("… eine Terrasse unter dem vorgeschlagenen Gartenhaus – es fällt weg", gleich(nur(V.entfallenDurch(offen, [planFlaeche("terrasse", rechteck(29, 4, 5, 4))])), [0, 1, 2]));
  // Ein gespeicherter Vorschlag kennt seine höchste Stelle nicht: Dann zählt die Kreismitte.
  pruefe("… ein Haus über der Kreismitte eines vorgeschlagenen Baums – er fällt weg (der gespeicherte Vorschlag kennt nur die Kreismitte)", gleich(nur(V.entfallenDurch(offen, [planFlaeche("haus", rechteck(30, 30, 10, 8))])), [0, 2, 3]));
  pruefe("… die Nummern der übrigen bleiben (Lücken sind erlaubt), nichts wird verändert", V.entfallenDurch(offen, [planBaum(10.5, 10, 2)]).every((v) => offen.includes(v)));
}
{
  // Der Vertrag von entfallenDurch: Es bekommt NUR, was die Nutzerin eben
  // selbst gezeichnet oder geändert hat – nie den ganzen Plan, nie eben
  // Übernommenes (Fund 1 der Prüfung von B1–B4).
  // Ein Baum steht dicht an einem von Hand gezeichneten Haus: seine
  // Kreismitte im Haus, seine höchste Stelle draußen. ordne lässt ihn (dort
  // zählt die höchste Stelle); der gespeicherte Vorschlag kennt nur noch die
  // Kreismitte.
  const haus = planFlaeche("haus", rechteck(30, 30, 10, 8));
  const [amHaus] = kandidatenAus({ baeume: [fundBaum(35, 37, 4, { spitze: utm(35, 39), sicherheit: 0.5, merkmale: ["am-haus"] })] });
  const [anderer] = kandidatenAus({ baeume: [fundBaum(10, 10, 3, { sicherheit: 0.9 })] });
  const offen = V.ordne([amHaus, anderer], { objekte: [haus], stand: STAND });
  const amHausV = offen.find((v) => gleich(v.objekt.center, amHaus.objekt.center));
  const andererV = offen.find((v) => gleich(v.objekt.center, anderer.objekt.center));
  pruefe("Vertrag von entfallenDurch: ordne schlägt einen Baum dicht am Haus vor (Kreismitte im Haus, höchste Stelle draußen)", offen.length === 2 && !!amHausV && !!andererV, JSON.stringify(offen.map((v) => v.rang)));
  // „Stimmt“ auf den anderen Baum – übernommen, nicht von Hand gezeichnet:
  // kein entfallenDurch. Danach zeichnet die Nutzerin ein Beet woanders:
  // entfallenDurch bekommt nur dieses Beet.
  let z = V.erledige({ stand: STAND, genau: "fein", offen, erledigt: [] }, andererV.id, "stimmt");
  const beet = planFlaeche("beet", rechteck(0, 20, 4, 3));
  z = { ...z, offen: V.entfallenDurch(z.offen, [beet]) };
  pruefe("… nach „Stimmt“ auf einen anderen Vorschlag und einem Beet, das die Nutzerin woanders zeichnet, bleibt er offen", z.offen.length === 1 && z.offen[0].id === amHausV.id, JSON.stringify(z.offen.map((v) => v.rang)));
  pruefe("… Gegenprobe, warum nie der ganze Plan: Mit Haus, Beet und dem übernommenen Baum verschwände er still – seine Kreismitte liegt im Haus – und stünde nicht unter „erledigt“", V.entfallenDurch(z.offen, [haus, beet, V.alsObjekt(andererV, "b1")]).length === 0 && z.erledigt.length === 1);
}
{
  // Ein Nachbarbaum, dessen große Krone herüberragt (Stamm 4 m jenseits der
  // Grenze bei y = 0, Krone 4,8 m) – und darunter zeichnet die Nutzerin
  // selbst einen kleinen eigenen Baum (Mitte 0,6 m innen, 4,6 m vom Stamm).
  // Das ist ein anderer Baum: Der Nachbarbaum bleibt offen (Fund der Prüfung
  // von Schritt 2 – er verschwand still, ohne Antwort). Macht ihn ein Baum
  // überflüssig, in dem sein Stamm liegt? Ja.
  const [nk] = kandidatenAus({ baeume: [fundBaum(30, -4, 4.8, { merkmale: ["nachbar"], sicherheit: 0.7 })] });
  const [nachbarV] = V.ordne([nk], { stand: STAND });
  pruefe("entfallenDurch beim Nachbarbaum: Vorbereitung – ein Nachbarbaum-Vorschlag (Stamm 4 m jenseits der Grenze, Krone 4,8 m)", !!nachbarV && nachbarV.objekt.typ === "nachbarbaum");
  pruefe("… ein kleiner eigener Baum, von Hand unter seine Krone gesetzt (4,6 m vom Stamm): Der Nachbarbaum bleibt offen", V.entfallenDurch([nachbarV], [planBaum(30, 0.6, 3)]).length === 1);
  pruefe("… ein Baum, in dem sein Stamm liegt (von Hand über ihn gezogen): Er entfällt", V.entfallenDurch([nachbarV], [planBaum(30, -3, 2)]).length === 0);
  // Bei einem eigenen Baum – auch dem auf der Grenze („vielleicht ein
  // Nachbarbaum“) – bleibt es bei „oder umgekehrt“: Wer dort einen Baum
  // zeichnet, meint ihn.
  const [gk] = kandidatenAus({ baeume: [fundBaum(30, 0.5, 4.8, { merkmale: ["nachbar", "an-grenze"], sicherheit: 0.7 })] });
  const [grenzV] = V.ordne([gk], { stand: STAND });
  pruefe("… ein Baum auf der Grenze (Typ Baum) entfällt weiter auch, wenn die Mitte des gezeichneten Baums in seiner Krone liegt", !!grenzV && grenzV.objekt.typ === "baum" && V.entfallenDurch([grenzV], [planBaum(30, 3.5, 3)]).length === 0);
}

// -------------------------------------------------------------------------
// 9b. „Automatisch ergänzen“: Was noch offen ist, bleibt offen
// -------------------------------------------------------------------------
// Neue Vorschläge ersetzen die offenen (editor.js, vorschlaegeEintragen).
// Was davon wiederkommt, darf dabei nicht still verschwinden, nur weil
// inzwischen ein anderer Vorschlag übernommen wurde – etwa ein Nachbarbaum,
// dessen Krone sich mit der eines übernommenen eigenen Baums überlappt
// (Fund der Prüfung von Schritt 2). Darum bekommt ordne die bisher offenen
// Vorschläge mit (Option „offen“).
{
  // Ein eigener Baum (Mitte 2 m innen, Krone 3 m) und ein Nachbarbaum
  // (Stamm 3 m jenseits, Krone 6 m): Die Mitte des eigenen Baums liegt in
  // der Krone des Nachbarbaums.
  const fundeEB = () => kandidatenAus({ baeume: [fundBaum(30, 2, 3, { sicherheit: 0.9 }), fundBaum(30, -3, 6, { merkmale: ["nachbar"], sicherheit: 0.7 })] });
  const erste = V.ordne(fundeEB(), { stand: STAND });
  const eigenerV = erste.find((v) => v.objekt.typ === "baum");
  const nachbarV = erste.find((v) => v.objekt.typ === "nachbarbaum");
  pruefe("Ergänzen: Vorbereitung – die erste Suche schlägt beide vor (der eigene Baum in Runde 1, der Nachbarbaum in Runde 2)", erste.length === 2 && !!eigenerV && !!nachbarV && V.runde(eigenerV) === 1 && V.runde(nachbarV) === 2, JSON.stringify(erste.map((v) => [v.rang, v.objekt.typ])));
  // „Stimmt“ (oder „Alle übernehmen“) auf den eigenen Baum; der Nachbarbaum
  // bleibt offen („Später“). Dann „Automatisch ergänzen“.
  const z = V.erledige({ stand: STAND, genau: "fein", offen: erste, erledigt: [] }, eigenerV.id, "stimmt");
  const plan = [V.alsObjekt(eigenerV, "b1")];
  const zweite = V.ordne(fundeEB(), { objekte: plan, erledigt: z.erledigt, stand: STAND, offen: z.offen });
  pruefe("Ergänzen nach „Stimmt“ auf den eigenen Baum: Der noch offene Nachbarbaum kommt wieder (die Suche findet ihn ja wieder) – der übernommene eigene Baum hält ihn nicht fern", zweite.length === 1 && zweite[0].objekt.typ === "nachbarbaum", JSON.stringify(zweite.map((v) => v.objekt.typ)));
  pruefe("… Gegenprobe: Ohne die bisher offenen Vorschläge fiele er weg – die Prüfung oben ist nicht blind", V.ordne(fundeEB(), { objekte: plan, erledigt: z.erledigt, stand: STAND }).length === 0);
  // Umgekehrt: Der Nachbarbaum ist übernommen, der eigene Baum noch offen.
  const z2 = V.erledige({ stand: STAND, genau: "fein", offen: erste, erledigt: [] }, nachbarV.id, "stimmt");
  const plan2 = [V.alsObjekt(nachbarV, "n1")];
  const dritte = V.ordne(fundeEB(), { objekte: plan2, erledigt: z2.erledigt, stand: STAND, offen: z2.offen });
  pruefe("… ebenso umgekehrt: Der Nachbarbaum ist übernommen – der noch offene eigene Baum unter seiner Krone kommt wieder", dritte.length === 1 && dritte[0].objekt.typ === "baum" && V.ordne(fundeEB(), { objekte: plan2, erledigt: z2.erledigt, stand: STAND }).length === 0, JSON.stringify(dritte.map((v) => v.objekt.typ)));
}
{
  // Zwei eigene Bäume mit überlappender Krone (Mitte des einen in der Krone
  // des anderen) – einer übernommen, der andere noch offen.
  const funde2 = () => kandidatenAus({ baeume: [fundBaum(10, 10, 4, { sicherheit: 0.9 }), fundBaum(13, 10, 3, { sicherheit: 0.5 })] });
  const erste = V.ordne(funde2(), { stand: STAND });
  const z = V.erledige({ stand: STAND, genau: "fein", offen: erste, erledigt: [] }, erste[0].id, "stimmt");
  const plan = [V.alsObjekt(erste[0], "b1")];
  const zweite = V.ordne(funde2(), { objekte: plan, erledigt: z.erledigt, stand: STAND, offen: z.offen });
  pruefe("Ergänzen: Zwei eigene Bäume mit überlappender Krone, einer übernommen – der andere, noch offen, kommt wieder", erste.length === 2 && zweite.length === 1 && gleich(zweite[0].objekt.center, erste[1].objekt.center), JSON.stringify({ erste: erste.length, zweite: zweite.map((v) => v.objekt.center) }));
}
{
  // Was dagegen weiter fernhält, auch wenn der Vorschlag noch offen ist:
  const [nk] = kandidatenAus({ baeume: [fundBaum(30, -4, 4.8, { merkmale: ["nachbar"], sicherheit: 0.7 })] });
  const [nachbarV] = V.ordne([nk], { stand: STAND });
  const nochmal = (objekte, offen = [nachbarV]) => V.ordne(kandidatenAus({ baeume: [fundBaum(30, -4, 4.8, { merkmale: ["nachbar"], sicherheit: 0.7 })] }), { objekte, stand: STAND, offen }).length;
  // Ein kleiner Baum, von Hand unter seine Krone gezeichnet, ließ ihn offen
  // (siehe oben, entfallenDurch) – dann hält er ihn auch beim Ergänzen
  // nicht fern. Liegt der Baum schon vor der ersten Suche dort, bleibt es
  // bei „oder umgekehrt“: So kommt ein früher von Hand gezeichneter
  // Überhang nicht doppelt.
  pruefe("Ergänzen: Ein kleiner Baum, von Hand unter die Krone eines noch offenen Nachbarbaums gezeichnet, hält ihn nicht fern", nochmal([planBaum(30, 0.6, 3)]) === 1);
  pruefe("… liegt derselbe Baum schon vor der Suche im Plan (ohne offenen Vorschlag), kommt der Nachbarbaum nicht (ein von Hand gezeichneter Überhang soll nicht doppelt kommen)", nochmal([planBaum(30, 0.6, 3)], []) === 0);
  pruefe("… ein Baum von Hand, in dem sein Stamm liegt, hält ihn fern – auch wenn er noch offen war", nochmal([planBaum(30, -3, 2)]) === 0);
  // Gebäude zählen weiter – auch aus dem Kataster: Liegt die höchste Stelle
  // eines noch offenen Baums in einem Gebäude des Plans, ist es ein Dach.
  const [baumV] = V.ordne(kandidatenAus({ baeume: [fundBaum(10, 10, 3, { spitze: utm(10, 11), sicherheit: 0.9 })] }), { stand: STAND });
  const haus = planFlaeche("haus", rechteck(8, 10.5, 5, 4), { herkunft: { quelle: "kataster", stand: "2024-10-22" } });
  pruefe("… ein Gebäude aus dem Kataster über der höchsten Stelle eines noch offenen Baums: Er fällt weg (es ist ein Dach)", V.ordne(kandidatenAus({ baeume: [fundBaum(10, 10, 3, { spitze: utm(10, 11), sicherheit: 0.9 })] }), { objekte: [haus], stand: STAND, offen: [baumV] }).length === 0);
}

// -------------------------------------------------------------------------
// 10. Alle Texte aus Bauplan 5.4 – wörtlich
// -------------------------------------------------------------------------
// Ein Vorschlag für die Texte (wie ordne ihn liefert)
const vorschlag = (objekt, merkmale = [], quelle = "hoehenmodell") => ({ id: "v-1", rang: 1, quelle, sicherheit: 0.8, merkmale, objekt });
const vBaum = (radius, merkmale = [], hoehe = 7, mehr = {}) => vorschlag({ typ: "baum", art: "kreis", center: P(0, 0), radius, hoehe, herkunft: { quelle: "hoehenmodell", stand: STAND }, ...mehr }, merkmale);
const vHecke = (laenge, breite, merkmale = [], hoehe = 2.1) => vorschlag({ typ: "hecke", art: "linie", coords: [P(0, 0), P(laenge / 2, 0), P(laenge, 0)], hoehe, breite, herkunft: { quelle: "hoehenmodell", stand: STAND } }, merkmale);
const vHaus = (lang, breit, merkmale = [], hoehe = 2.4) => vorschlag({ typ: "gartenhaus", art: "flaeche", coords: rechteck(0, 0, lang, breit), hoehe, herkunft: { quelle: "hoehenmodell", stand: STAND } }, merkmale);
const vKataster = (typ, stand = "2024-10-22") => vorschlag({ typ, art: "flaeche", coords: rechteck(0, 0, 6, 3), herkunft: { quelle: "kataster", stand } }, [], "kataster");
// Ein Nachbarbaum, wie ausErkennung ihn vorschlägt (Krone 8 m breit)
const vNachbar = (hoehe, radius = 4) => vorschlag({ typ: "nachbarbaum", art: "kreis", center: P(0, 0), radius, hoehe, herkunft: { quelle: "hoehenmodell", stand: STAND } }, ["nachbar"]);
const alleTexte = []; // für die Prüfung auf Komma am Ende
function t(text) {
  alleTexte.push(text);
  return text;
}
{
  const monate = Array.from({ length: 12 }, (_, i) => t(V.standKurz(`2024-${String(i + 1).padStart(2, "0")}-15`)));
  pruefe("standKurz: „Juni 2024“ (Höhenmodell, 29.06.2024) und „Okt. 2024“ (Kataster)", t(V.standKurz("2024-06-29")) === "Juni 2024" && t(V.standKurz("2024-10-15")) === "Okt. 2024" && V.standKurz("29.06.2024") === "Juni 2024");
  pruefe("… alle Monate: Jan. Feb. März Apr. Mai Juni Juli Aug. Sept. Okt. Nov. Dez.", gleich(monate, ["Jan. 2024", "Feb. 2024", "März 2024", "Apr. 2024", "Mai 2024", "Juni 2024", "Juli 2024", "Aug. 2024", "Sept. 2024", "Okt. 2024", "Nov. 2024", "Dez. 2024"]), monate.join(", "));
  pruefe("… kein Datum (falscher Tag, leer, Zahl): leer", ["2024-02-30", "", "Juni", null, undefined, 20240629].every((d) => V.standKurz(d) === ""));
  pruefe("standAngabe rechts neben dem Titel: „Stand Juni 2024“ bzw. „Stand Okt. 2024“ – ohne Datum nichts", t(V.standAngabe(vBaum(3))) === "Stand Juni 2024" && t(V.standAngabe(vKataster("garage"))) === "Stand Okt. 2024" && V.standAngabe(vKataster("garage", null)) === "" && V.standAngabe(null) === "");
}
{
  pruefe("Titel genau: „Baum, etwa 7 m hoch“ · „Hecke, etwa 2,1 m hoch“ · „Gartenhaus, etwa 2,4 m hoch“", t(V.titel(vBaum(3), "fein")) === "Baum, etwa 7 m hoch" && t(V.titel(vHecke(6.5, 1.5), "fein")) === "Hecke, etwa 2,1 m hoch" && t(V.titel(vHaus(5.5, 3), "fein")) === "Gartenhaus, etwa 2,4 m hoch");
  const h = (hoehe) => t(V.titel(vHecke(6, 1, [], hoehe), "fein"));
  pruefe("… unter 3 m auf 0,1 m gerundet (1,86 → „1,9“, 2,96 → „3“), darüber auf 0,5 m (3,3 → „3,5“, 7,2 → „7“, 12,8 → „13“, 3 → „3“)", h(1.86) === "Hecke, etwa 1,9 m hoch" && h(2.96) === "Hecke, etwa 3 m hoch" && h(3.3) === "Hecke, etwa 3,5 m hoch" && h(7.2) === "Hecke, etwa 7 m hoch" && h(12.8) === "Hecke, etwa 13 m hoch" && h(3) === "Hecke, etwa 3 m hoch", [1.86, 2.96, 3.3, 7.2, 12.8, 3].map(h).join(" | "));
  pruefe("Titel im Rückfall: „Baum, 5 bis 10 m hoch“ · „Hecke, 1,5 bis 3 m hoch“ · „Gartenhaus, 1,5 bis 3 m hoch“", t(V.titel(vBaum(3, [], 7.5), "grob")) === "Baum, 5 bis 10 m hoch" && t(V.titel(vHecke(6, 1, [], 2.25), "grob")) === "Hecke, 1,5 bis 3 m hoch" && t(V.titel(vHaus(3, 2, [], 2.25), "grob")) === "Gartenhaus, 1,5 bis 3 m hoch");
  pruefe("… auch ohne die Angabe, wenn die Herkunft genau: \"grob\" trägt", V.titel(vBaum(3, [], 7.5, { herkunft: { quelle: "hoehenmodell", stand: STAND, genau: "grob" } })) === "Baum, 5 bis 10 m hoch");
  pruefe("… die anderen Klassen: „1 bis 1,5 m“, „3 bis 5 m“, „25 bis 50 m“ und oben offen „über 50 m“", t(V.titel(vHecke(6, 1, [], 1.25), "grob")) === "Hecke, 1 bis 1,5 m hoch" && t(V.titel(vBaum(3, [], 4), "grob")) === "Baum, 3 bis 5 m hoch" && t(V.titel(vBaum(3, [], 37.5), "grob")) === "Baum, 25 bis 50 m hoch" && t(V.titel(vBaum(3, [], 50), "grob")) === "Baum, über 50 m hoch");
  pruefe("… jede grobe Klasse von hoehen.js passt zu ihrer Spanne in der Erkennung (von, bis)", H.GROBE_STUFEN.slice(1).every((s, i, a) => V.titel(vBaum(3, [], s.mitte), "grob") === (i === a.length - 1 ? `Baum, über ${s.unten} m hoch` : `Baum, ${String(s.unten).replace(".", ",")} bis ${String(s.oben).replace(".", ",")} m hoch`)));
  pruefe("Titel Kataster: „Garage laut Kataster“ (auch „Gartenhaus laut Kataster“)", t(V.titel(vKataster("garage"))) === "Garage laut Kataster" && t(V.titel(vKataster("gartenhaus"))) === "Gartenhaus laut Kataster");
  pruefe("Titel Nachbarbaum: „Nachbarbaum, etwa 14 m hoch“ (der Typ fett für sich) · im Rückfall „Nachbarbaum, 15 bis 20 m hoch“ · der Grenzbaum bleibt „Baum, etwa 8 m hoch“", t(V.titel(vNachbar(14), "fein")) === "Nachbarbaum, etwa 14 m hoch" && gleich(V.titelTeile(vNachbar(14), "fein"), { typ: "Nachbarbaum", rest: ", etwa 14 m hoch" }) && t(V.titel(vNachbar(17.5), "grob")) === "Nachbarbaum, 15 bis 20 m hoch" && t(V.titel(vBaum(3, ["nachbar", "an-grenze"], 8), "fein")) === "Baum, etwa 8 m hoch", [V.titel(vNachbar(14), "fein"), V.titel(vNachbar(17.5), "grob")].join(" | "));
  pruefe("titelTeile: der Typ für sich (fett gesetzt) und der Rest; ohne Höhe nur der Typ, ohne Objekt nichts", gleich(V.titelTeile(vBaum(3), "fein"), { typ: "Baum", rest: ", etwa 7 m hoch" }) && gleich(V.titelTeile(vKataster("garage")), { typ: "Garage", rest: " laut Kataster" }) && V.titel(vBaum(3, [], null)) === "Baum" && V.titel(null) === "" && V.titel({}) === "");
}
{
  const b = (radius, merkmale) => t(V.begruendung(vBaum(radius, merkmale)));
  pruefe("Begründung Baum: „Krone rund 7,5 m breit. Inzwischen gefällt? Dann „Gibt es nicht“.“", b(3.75, []) === "Krone rund 7,5 m breit. Inzwischen gefällt? Dann „Gibt es nicht“.");
  pruefe("… an-grenze: „Krone rund 3 m breit, steht genau auf der Grenze.“", b(1.5, ["an-grenze"]) === "Krone rund 3 m breit, steht genau auf der Grenze.");
  pruefe("… nachbar (Stamm weiter als 1 m jenseits): „Krone rund 7 m breit, ragt vom Nachbarn herein.“", b(3.5, ["nachbar"]) === "Krone rund 7 m breit, ragt vom Nachbarn herein." && b(3.5, ["nachbar", "laenglich"]) === "Krone rund 7 m breit, ragt vom Nachbarn herein.");
  pruefe("… nachbar und an-grenze (Stamm höchstens 1 m jenseits): „Krone rund 7 m breit, steht auf der Grenze – vielleicht ein Nachbarbaum.“", b(3.5, ["nachbar", "an-grenze"]) === "Krone rund 7 m breit, steht auf der Grenze – vielleicht ein Nachbarbaum.");
  pruefe("… beim Nachbarbaum (Typ „nachbarbaum“, Krone 8 m breit): „Krone rund 8 m breit, ragt vom Nachbarn herein.“", t(V.begruendung(vNachbar(14))) === "Krone rund 8 m breit, ragt vom Nachbarn herein.", V.begruendung(vNachbar(14)));
  pruefe("… am-haus: „Krone rund 6 m breit. Dicht am Haus – die Krone kann mit dem Dach verschmolzen sein.“", b(3, ["am-haus"]) === "Krone rund 6 m breit. Dicht am Haus – die Krone kann mit dem Dach verschmolzen sein.");
  pruefe("… laenglich: „Krone rund 6 m breit, länglich – vielleicht mehrere Bäume.“", b(3, ["laenglich"]) === "Krone rund 6 m breit, länglich – vielleicht mehrere Bäume.");
  pruefe("… flach: „Krone rund 2 m breit, oben flach – vielleicht ein Dach.“", b(1, ["flach"]) === "Krone rund 2 m breit, oben flach – vielleicht ein Dach.");
  pruefe("… eckig: „Krone rund 4 m breit, eckig – vielleicht ein Gebäude.“", b(2, ["eckig"]) === "Krone rund 4 m breit, eckig – vielleicht ein Gebäude.");
  pruefe("… mehrere Merkmale: es zählt das erste in der Folge nachbar, am-haus, laenglich, flach, eckig, an-grenze", b(3, ["an-grenze", "am-haus"]).includes("Dicht am Haus") && b(3, ["an-grenze", "flach", "eckig"]).includes("oben flach") && b(3, ["an-grenze", "eckig"]).includes("eckig –") && b(3, ["laenglich", "flach"]).includes("länglich") && b(3, ["nachbar", "an-grenze", "am-haus", "laenglich"]).includes("Nachbarbaum") && b(3, ["nachbar", "laenglich"]).includes("ragt vom Nachbarn herein"));
  pruefe("… die Krone (der Durchmesser) auf 0,5 m gerundet: 7,2 → „7“, 7,3 → „7,5“", b(3.6, []).startsWith("Krone rund 7 m breit.") && b(3.65, []).startsWith("Krone rund 7,5 m breit."));
  const h = (laenge, breite, merkmale) => t(V.begruendung(vHecke(laenge, breite, merkmale)));
  pruefe("Begründung Hecke, grenze: „Rund 6,5 m lang und 1,5 m breit, an der Grenze. Auch Sichtschutz oder Mauer möglich.“", h(6.5, 1.5, ["grenze"]) === "Rund 6,5 m lang und 1,5 m breit, an der Grenze. Auch Sichtschutz oder Mauer möglich.");
  pruefe("… innen: „… an der Grenze auf deiner Seite. Auch Sichtschutz oder Mauer möglich.“", h(6.5, 1.5, ["innen"]) === "Rund 6,5 m lang und 1,5 m breit, an der Grenze auf deiner Seite. Auch Sichtschutz oder Mauer möglich.");
  pruefe("… aussen (8,1 m lang – gerundet –, 1,3 m breit – auf Zehntel genau): „Rund 8 m lang und 1,3 m breit, an der Grenze beim Nachbarn. …“", h(8.1, 1.3, ["aussen"]) === "Rund 8 m lang und 1,3 m breit, an der Grenze beim Nachbarn. Auch Sichtschutz oder Mauer möglich.");
  pruefe("… die Breite so genau wie beim Bearbeiten in der Leiste (0,8 m, 1,26 m → „1,3 m“, 3 m – fMeter, beschriftung.js); ohne Breite ohne Angabe", [0.8, 1.26, 3].every((m) => h(6, m, ["grenze"]).startsWith(`Rund 6 m lang und ${fMeter(m)} breit,`)) && fMeter(1.26) === "1,3 m" && V.begruendung({ ...vHecke(6, 1), objekt: { ...vHecke(6, 1).objekt, breite: undefined } }).startsWith("Rund 6 m lang, an der Grenze."));
  const g = (lang, breit, merkmale) => t(V.begruendung(vHaus(lang, breit, merkmale)));
  pruefe("Begründung Gartenhaus (5,6 × 2,9 m, gerundet): „Etwa 5,5 × 3 m, nicht im Kataster. Auch Carport oder Wintergarten möglich.“", g(5.6, 2.9, []) === "Etwa 5,5 × 3 m, nicht im Kataster. Auch Carport oder Wintergarten möglich.");
  pruefe("… die längere Seite zuerst (2,9 × 5,6 m gezeichnet: auch „5,5 × 3“)", g(2.9, 5.6, []).startsWith("Etwa 5,5 × 3 m,"));
  pruefe("… anbau: „Etwa 4 × 4 m, am Haus, nicht im Kataster – Anbau oder Überdachung?“", g(4, 4, ["anbau"]) === "Etwa 4 × 4 m, am Haus, nicht im Kataster – Anbau oder Überdachung?");
  pruefe("Begründung Kataster: „Steht so im Kataster, fehlt aber noch im Plan.“", t(V.begruendung(vKataster("garage"))) === "Steht so im Kataster, fehlt aber noch im Plan.");
  pruefe("… kein Vorschlag: leer", V.begruendung(null) === "" && V.begruendung({}) === "");
  pruefe("Etikett über dem gezeigten Vorschlag: „Vorschlag 3“", t(V.etikett({ rang: 3 })) === "Vorschlag 3");
}
{
  const s = (art, nummer, gesamt) => t(V.status(art, { nummer, gesamt }));
  pruefe("Statuszeile erster Vorschlag: „9 Vorschläge – zählen erst nach „Stimmt““ · bei einem: „1 Vorschlag – zählt erst nach „Stimmt““", s("start", undefined, 9) === "9 Vorschläge – zählen erst nach „Stimmt“" && s("start", undefined, 1) === "1 Vorschlag – zählt erst nach „Stimmt“");
  pruefe("… geblättert oder angetippt: „Vorschlag 5 von 9“", s("nummer", 5, 9) === "Vorschlag 5 von 9");
  pruefe("… nach den Antworten: „Übernommen · Vorschlag 2 von 9“ · „Geändert übernommen · …“ · „Gelöscht · …“ · „Verworfen · …“", s("stimmt", 2, 9) === "Übernommen · Vorschlag 2 von 9" && s("geaendert", 3, 9) === "Geändert übernommen · Vorschlag 3 von 9" && s("geloescht", 3, 9) === "Gelöscht · Vorschlag 3 von 9" && s("gibt-es-nicht", 3, 9) === "Verworfen · Vorschlag 3 von 9");
  pruefe("… nach Rückgängig/Wiederholen: „Zurückgenommen · Vorschlag 2 von 9“ · „Wiederhergestellt · Vorschlag 2 von 9“", s("rueckgaengig", 2, 9) === "Zurückgenommen · Vorschlag 2 von 9" && s("wiederholen", 2, 9) === "Wiederhergestellt · Vorschlag 2 von 9");
  pruefe("… Runde 2: „Weitere, etwas unsicherer · Vorschlag 7 von 9“", s("runde2", 7, 9) === "Weitere, etwas unsicherer · Vorschlag 7 von 9");
  pruefe("… eine unbekannte Art: einfach „Vorschlag 5 von 9“", V.status("quatsch", { nummer: 5, gesamt: 9 }) === "Vorschlag 5 von 9" && V.status("constructor", { nummer: 5, gesamt: 9 }) === "Vorschlag 5 von 9");
}
{
  const k = V.KNOEPFE;
  pruefe("Knöpfe: „Automatisch erfassen“, „Automatisch ergänzen“, „Vorschläge prüfen (5)“", t(k.erfassen) === "Automatisch erfassen" && t(k.ergaenzen) === "Automatisch ergänzen" && t(k.pruefen(5)) === "Vorschläge prüfen (5)");
  pruefe("… Tooltip: „Sucht Bäume, Hecken und Gartenhäuser im Höhenmodell und Gebäude im Kataster – als Vorschläge zum Prüfen“", t(k.ergaenzenTipp) === "Sucht Bäume, Hecken und Gartenhäuser im Höhenmodell und Gebäude im Kataster – als Vorschläge zum Prüfen");
  pruefe("… Prüf-Karte: „Stimmt“ · „Ändern“ · „Gibt es nicht“ · „Alle 6 übernehmen“ · „Überspringen“ · „Später“", t(k.stimmt) === "Stimmt" && t(k.aendern) === "Ändern" && t(k.gibtEsNicht) === "Gibt es nicht" && t(k.alle(6)) === "Alle 6 übernehmen" && t(k.ueberspringen) === "Überspringen" && t(k.spaeter) === "Später");
  pruefe("… „Alle übernehmen“ bei nur einem ohne Zahl (nicht „Alle 1 übernehmen“)", k.alle(1) === "Alle übernehmen" && k.alle(10) === "Alle 10 übernehmen");
}
{
  const L = V.LEISTE;
  pruefe("Hinweis: „Erfasse amtliche Gebäude …“ (wie heute)", t(L.erfasse) === "Erfasse amtliche Gebäude …");
  pruefe("… „3 Gebäude aus dem Kataster übernommen. Suche jetzt Bäume, Hecken und Gartenhäuser …“ · bei 0: „Keine Gebäude im Kataster gefunden. Suche jetzt …“", t(L.sucheNachKataster(3)) === "3 Gebäude aus dem Kataster übernommen. Suche jetzt Bäume, Hecken und Gartenhäuser …" && t(L.sucheNachKataster(0)) === "Keine Gebäude im Kataster gefunden. Suche jetzt Bäume, Hecken und Gartenhäuser …" && t(L.sucheNachKataster(1)) === "1 Gebäude aus dem Kataster übernommen. Suche jetzt Bäume, Hecken und Gartenhäuser …");
  pruefe("… Ergänzen: „Suche Bäume, Hecken und Gartenhäuser – und Gebäude im Kataster …“", t(L.sucheErgaenzen) === "Suche Bäume, Hecken und Gartenhäuser – und Gebäude im Kataster …");
  pruefe("… „5 Vorschläge sind noch offen – sie zählen erst, wenn du sie bestätigst.“ · bei einem: „1 Vorschlag ist noch offen – er zählt erst, wenn du ihn bestätigst.“", t(L.offen(5)) === "5 Vorschläge sind noch offen – sie zählen erst, wenn du sie bestätigst." && t(L.offen(1)) === "1 Vorschlag ist noch offen – er zählt erst, wenn du ihn bestätigst.");
  pruefe("… „Alle Vorschläge geprüft: 7 übernommen, 2 verworfen.“", t(L.allesGeprueft(7, 2)) === "Alle Vorschläge geprüft: 7 übernommen, 2 verworfen.");
  pruefe("… „6 Vorschläge übernommen – „Rückgängig“ nimmt sie zurück.“ (bei einem: „… nimmt ihn zurück.“)", t(L.alleUebernommen(6)) === "6 Vorschläge übernommen – „Rückgängig“ nimmt sie zurück." && t(L.alleUebernommen(1)) === "1 Vorschlag übernommen – „Rückgängig“ nimmt ihn zurück.");
  pruefe("… nichts gefunden: „3 Gebäude aus dem Kataster übernommen. Bäume, Hecken oder Gartenhäuser hat das Höhenmodell nicht gefunden.“ · bei 0: „Im Kataster und im Höhenmodell ist nichts zu finden – jetzt selbst einzeichnen.“", t(L.nichtsGefunden(3)) === "3 Gebäude aus dem Kataster übernommen. Bäume, Hecken oder Gartenhäuser hat das Höhenmodell nicht gefunden." && t(L.nichtsGefunden(0)) === "Im Kataster und im Höhenmodell ist nichts zu finden – jetzt selbst einzeichnen.");
  pruefe("… „Nichts Neues gefunden – alles ist schon im Plan oder geprüft.“", t(L.nichtsNeues) === "Nichts Neues gefunden – alles ist schon im Plan oder geprüft.");
  pruefe("… Höhenmodell nicht erreichbar: „3 Gebäude aus dem Kataster übernommen. Das Höhenmodell ist gerade nicht erreichbar – später „Automatisch ergänzen“.“ · beim Ergänzen: „Das Höhenmodell ist gerade nicht erreichbar – bitte später noch einmal.“", t(L.hoehenNichtErreichbar(3)) === "3 Gebäude aus dem Kataster übernommen. Das Höhenmodell ist gerade nicht erreichbar – später „Automatisch ergänzen“." && t(L.hoehenNichtErreichbarErgaenzen) === "Das Höhenmodell ist gerade nicht erreichbar – bitte später noch einmal.");
  pruefe("… bei 0 Gebäuden (der Plan bleibt leer, dort steht dann wieder „Automatisch erfassen“): „Keine Gebäude im Kataster gefunden. Das Höhenmodell ist gerade nicht erreichbar – bitte später noch einmal.“", t(L.hoehenNichtErreichbar(0)) === "Keine Gebäude im Kataster gefunden. Das Höhenmodell ist gerade nicht erreichbar – bitte später noch einmal.");
  pruefe("… Kataster nicht erreichbar: „Automatische Erfassung nicht möglich (Dienst nicht erreichbar).“ · beim Ergänzen: „Das Kataster ist gerade nicht erreichbar – bitte später noch einmal.“", t(L.katasterNichtErreichbar) === "Automatische Erfassung nicht möglich (Dienst nicht erreichbar)." && t(L.katasterNichtErreichbarErgaenzen) === "Das Kataster ist gerade nicht erreichbar – bitte später noch einmal.");
  pruefe("… Grundstück zu groß: „Für so ein großes Grundstück sucht Grünriss keine Bäume und Hecken (höchstens 469 m je Seite).“ – 469 = 1.000 Zellen × 0,5 m − 2 × 15 m Rand − 1 m fürs Aufrunden (hoehen.js)", t(L.zuGross) === "Für so ein großes Grundstück sucht Grünriss keine Bäume und Hecken (höchstens 469 m je Seite)." && H.MAX_SEITE_ZELLEN * H.ZELLE_M - 2 * H.RAND_M - 1 === 469);
  pruefe("Flächenbilanz: „Nicht mitgezählt: 9 offene Vorschläge“ · bei einem: „Nicht mitgezählt: 1 offener Vorschlag“", t(V.bilanzZeile(9)) === "Nicht mitgezählt: 9 offene Vorschläge" && t(V.bilanzZeile(1)) === "Nicht mitgezählt: 1 offener Vorschlag");
  pruefe("„Meine Gärten“, ein Garten ohne Objekte, aber mit offenen Vorschlägen: „7 Vorschläge offen“ · bei einem: „1 Vorschlag offen“ (statt „noch leer“)", t(V.listenZeile(7)) === "7 Vorschläge offen" && t(V.listenZeile(1)) === "1 Vorschlag offen");
}
{
  // Die Zahl im Hinweis „zu groß“ muss stimmen: Ein Grundstück, genau so
  // breit und so tief, wie dort steht, bekommt seine Höhen – in jeder Lage.
  // rahmenUm (hoehen.js) rundet den Ausschnitt nach außen auf ganze Meter;
  // Grenzen aus dem Kataster liegen fast nie auf ganzen Metern.
  const meter = Number((/höchstens (\d+) m je Seite/.exec(V.LEISTE.zuGross) || [])[1]);
  const quadrat = (ost, nord, seite) => [{ ring25832: [[ost, nord], [ost + seite, nord], [ost + seite, nord + seite], [ost, nord + seite], [ost, nord]] }];
  const geht = (ost, nord, seite) => { try { H.rahmenUm(quadrat(ost, nord, seite)); return true; } catch (e) { if (e instanceof H.HoehenFehler && e.grund === "zu-gross") return false; throw e; } };
  const lagen = [0, 0.01, 0.25, 0.5, 0.99];
  const ueberall = lagen.every((dx) => lagen.every((dy) => geht(400000 + dx, 5750000 + dy, meter)));
  pruefe(`Hinweis „zu groß“ ehrlich: Ein Grundstück von genau ${meter} m × ${meter} m bekommt seine Höhen in jeder Lage (Grenzen auf ganzen Metern oder 0,01 / 0,25 / 0,5 / 0,99 m daneben, nach Osten wie nach Norden)`, meter === 469 && ueberall, `${meter} m`);
  pruefe("… Gegenprobe: 1 m mehr (470 m) ist nur auf ganzen Metern noch erlaubt – 0,5 m daneben ist der Ausschnitt 501 m und zu groß", geht(400000, 5750000, meter + 1) && !geht(400000.5, 5750000, meter + 1) && !geht(400000, 5750000.5, meter + 1));
}
{
  // Die längsten Texte für platzFuerLeiste im Editor
  const L = V.LAENGSTE_TEXTE;
  const teile = ["leiste", "status", "titel", "stand", "begruendung", "knoepfe", "bilanz"];
  pruefe("LAENGSTE_TEXTE: je Stelle eine Liste von Texten (leiste, status, titel, stand, begruendung, knoepfe, bilanz), ohne Doppelte", gleich(Object.keys(L), teile) && teile.every((k) => L[k].length > 0 && L[k].every((x) => typeof x === "string" && x.length > 0) && new Set(L[k]).size === L[k].length), teile.map((k) => `${k} ${L[k].length}`).join(", "));
  // Gegenprobe: viele Texte mit allen Zahlen, die vorkommen können – keiner ist länger als der längste der Liste.
  const laengster = (liste) => Math.max(...liste.map((x) => x.length));
  const zahlen = bis(0, 200);
  const leiste = [V.LEISTE.erfasse, V.LEISTE.sucheErgaenzen, V.LEISTE.nichtsNeues, V.LEISTE.hoehenNichtErreichbarErgaenzen, V.LEISTE.katasterNichtErreichbar, V.LEISTE.katasterNichtErreichbarErgaenzen, V.LEISTE.zuGross,
    ...bis(0, 99).flatMap((n) => [V.LEISTE.sucheNachKataster(n), V.LEISTE.nichtsGefunden(n), V.LEISTE.hoehenNichtErreichbar(n)]),
    ...zahlen.slice(1).flatMap((n) => [V.LEISTE.offen(n), V.LEISTE.allesGeprueft(n, 200 - n)]), ...bis(1, 10).map(V.LEISTE.alleUebernommen)];
  const status = zahlen.slice(1).flatMap((n) => [V.status("start", { gesamt: n }), ...["nummer", ...Object.keys(V.STATUS_VORNE)].map((art) => V.status(art, { nummer: n, gesamt: 200 }))]);
  const titelAlle = [...bis(30, 400).map((h) => V.titel(vBaum(3, [], h / 10), "fein")), ...bis(30, 400).map((h) => V.titel(vNachbar(h / 10), "fein")), ...bis(10, 65).map((h) => V.titel(vHecke(6, 1, [], h / 10), "fein")), ...bis(18, 50).map((h) => V.titel(vHaus(3, 2, [], h / 10), "fein")), ...H.GROBE_STUFEN.slice(1).map((s) => V.titel(vBaum(3, [], s.mitte), "grob")), ...H.GROBE_STUFEN.slice(1).map((s) => V.titel(vNachbar(s.mitte), "grob")), ...["haus", "garage", "carport", "ueberdachung", "gewaechshaus", "gartenhaus"].map((typ) => V.titel(vKataster(typ)))];
  // Hecken: kurze (3 bis 98,5 m) und lange mit drei und vier Stellen vor dem
  // Komma – bis einmal um das größte Grundstück, in dem Grünriss sucht
  // (469 m × 469 m: 1.875,5 m).
  const heckenLaengen = [...bis(6, 199).filter((l) => l % 7 === 0).map((l) => l / 2), 99.5, 100.5, 159.5, 469.5, 999.5, 1000.5, 1875.5];
  const begr = [
    ...bis(4, 39).flatMap((r) => [[], ...V.MERKMALE_JE_TYP.baum.map((m) => [m])].map((m) => V.begruendung(vBaum(r / 4, m)))),
    ...heckenLaengen.flatMap((l) => bis(1, 7).flatMap((b) => [[], ...V.MERKMALE_JE_TYP.hecke.map((m) => [m])].map((m) => V.begruendung(vHecke(l, b / 2, m))))),
    ...bis(3, 21).flatMap((a) => bis(3, 9).flatMap((c) => (a * c <= 160 && c <= a ? [V.begruendung(vHaus(a / 2, c / 2)), V.begruendung(vHaus(a / 2, c / 2, ["anbau"]))] : []))),
  ];
  pruefe("… keiner der Hinweise (0 bis 99 Gebäude, 1 bis 200 Vorschläge) ist länger als der längste in „leiste“", laengster(leiste) <= laengster(L.leiste), `${laengster(leiste)} ≤ ${laengster(L.leiste)} Zeichen`);
  pruefe("… keine Statuszeile (Nummern 1 bis 200) länger als die längste in „status“", laengster(status) <= laengster(L.status), `${laengster(status)} ≤ ${laengster(L.status)}`);
  pruefe("… kein Titel (Bäume und Nachbarbäume 3 bis 40 m, Hecken 1 bis 6,5 m, Gartenhäuser 1,8 bis 5 m, Rückfall, Kataster) länger als der längste in „titel“", laengster(titelAlle) <= laengster(L.titel), `${laengster(titelAlle)} ≤ ${laengster(L.titel)}`);
  const titelNachbar = L.titel.filter((x) => x.startsWith("Nachbarbaum, "));
  const laengsteTitel = L.titel.filter((x) => x.length === laengster(L.titel));
  pruefe("… „titel“ umfasst die Titel der Nachbarbäume – genau und im Rückfall (jede Klasse ab 3 m); die längsten Titel sind ihre („Nachbarbaum, etwa 37,5 m hoch“)", L.titel.includes("Nachbarbaum, etwa 37,5 m hoch") && L.titel.includes("Nachbarbaum, etwa 9,5 m hoch") && H.GROBE_STUFEN.filter((s) => s.oben > E.STANDARD.baumMinHoehe).every((s) => L.titel.includes(V.titel(vNachbar(s.mitte), "grob"))) && laengsteTitel.includes("Nachbarbaum, etwa 37,5 m hoch") && laengsteTitel.every((x) => x.startsWith("Nachbarbaum, ")), `${titelNachbar.join(" | ")} – am längsten: ${laengsteTitel.join(" | ")}`);
  pruefe("… keine Begründung (Kronen bis 19,5 m, Hecken bis 1.875,5 m, Gartenhäuser bis 40 m²) länger als die längste in „begruendung“", laengster(begr) <= laengster(L.begruendung), `${laengster(begr)} ≤ ${laengster(L.begruendung)}`);
  pruefe("… dort steht die längste Hecke: „Rund 1875,5 m lang und 3,5 m breit, an der Grenze auf deiner Seite. …“", L.begruendung.includes("Rund 1875,5 m lang und 3,5 m breit, an der Grenze auf deiner Seite. Auch Sichtschutz oder Mauer möglich."));
  // Gegenprobe mit der Erkennung selbst: Für die Länge einer Hecke kennt sie
  // keine Obergrenze. An einem Grundstück von 120 m × 20 m mit einer Hecke
  // an der ganzen Nordseite (0,8 m innen, 1,4 m breit, 2,2 m hoch) findet sie
  // eine Hecke von über 100 m – drei Stellen vor dem Komma.
  const langeHecke = (() => {
    const LANG = 120, TIEF = 20, RAND = 15, z = 0.5, west = 400000, sued = 5750000;
    const sp = (LANG + 2 * RAND) / z, ze = (TIEF + 2 * RAND) / z;
    const hoehe = (x, y) => (x >= 0 && x <= LANG && Math.abs(TIEF - y - 0.8) <= 0.7 ? 2.2 : 0); // örtliche Meter ab der Südwest-Ecke
    const roh = new Float32Array(sp * ze);
    for (let j = 0; j < ze; j++) for (let i = 0; i < sp; i++) {
      let summe = 0; // jede Zelle 3 × 3-mal abtasten (wie in kuenstlich.mjs)
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) summe += hoehe((i + (a + 0.5) / 3) * z - RAND, (ze - j - (b + 0.5) / 3) * z - RAND);
      roh[j * sp + i] = summe / 9;
    }
    const gitter = K.alsGitter(roh, { west, sued, ost: west + LANG + 2 * RAND, nord: sued + TIEF + 2 * RAND });
    const ecke = (x, y) => [west + RAND + x, sued + RAND + y];
    const erg = E.erkenne({ gitter, grundstueck: [[ecke(0, 0), ecke(LANG, 0), ecke(LANG, TIEF), ecke(0, TIEF)]], gebaeude: [] });
    return { erg, offen: V.ordne(V.ausErkennung(erg, { stand: STAND, genau: "fein" }), {}).filter((v) => v.objekt.typ === "hecke") };
  })();
  const langeBegruendung = langeHecke.offen.map((v) => V.begruendung(v));
  pruefe("… auch die Begründung einer Hecke, wie die Erkennung sie an einem Grundstück von 120 m × 20 m findet (über 100 m lang), ist nicht länger", langeHecke.offen.length === 1 && langeHecke.erg.hecken[0].laenge > 100 && laengster(langeBegruendung) <= laengster(L.begruendung), `${langeHecke.erg.hecken.map((h) => h.laenge).join(", ")} m: ${langeBegruendung.map((x) => `${x.length} Zeichen „${x}“`).join(" | ")}`);
  pruefe("… „stand“ hat alle 12 Monate (der längste: „Stand Sept. 2024“), „knoepfe“ „Alle 10 übernehmen“ und „Vorschläge prüfen (200)“", L.stand.length === 12 && L.stand.includes("Stand Sept. 2024") && L.knoepfe.includes("Alle 10 übernehmen") && L.knoepfe.includes("Vorschläge prüfen (200)") && L.bilanz.includes("Nicht mitgezählt: 200 offene Vorschläge"));
  alleTexte.push(...Object.values(L).flat(), ...leiste, ...status, ...titelAlle, ...begr, ...langeBegruendung);
}
{
  // Deutsch: Komma statt Punkt, Anführungszeichen „…“
  const mitPunkt = alleTexte.filter((x) => /\d\.\d/.test(x));
  pruefe(`Alle ${alleTexte.length} Texte dieses Tests: Dezimalzahlen mit Komma (kein „7.5“), keine geraden Anführungszeichen`, alleTexte.length > 1000 && mitPunkt.length === 0 && alleTexte.every((x) => !/["']/.test(x)), mitPunkt.slice(0, 3).join(" | "));
}

// -------------------------------------------------------------------------
// 11. Die ganze Kette an einem künstlichen Garten
// -------------------------------------------------------------------------
// Der „ganze Garten“ aus dem Test der Erkennung (Haus im Kataster, zwei
// eigene Bäume, Hecke an der Nordgrenze, Gartenhaus, ein Nachbarbaum 2,5 m
// jenseits der Westgrenze, dessen Krone hereinragt) – dazu ein Grenzbaum,
// dessen Stamm 0,6 m jenseits der Westgrenze steht.
{
  const { garten, haus, kuppel, kegel, quader, rechteck: rechteckUtm } = K;
  const formen = [
    haus(14, 16, 11, 9, 4.5, 8.5),
    kuppel(34, 30, 9, 3.5, 2.5),
    kegel(42, 20, 11, 2.5, 1),
    quader(30, 39.3, 16, 1.4, 2.2), // Hecke an der Nordgrenze (innen)
    quader(45, 34, 3, 3, 2.5, 10), // Gartenhaus
    kuppel(7.5, 14, 8, 4, 3), // Nachbarbaum, Stamm 2,5 m jenseits
    kuppel(9.4, 33, 8, 3, 2.5), // Grenzbaum, Stamm 0,6 m jenseits
  ];
  const kataster = { gebaeude: [rechteckUtm(14, 16, 11, 9)] };
  const erg = E.erkenne(garten(formen, kataster));
  const hat = (b, m) => b.merkmale.includes(m);
  pruefe("Künstlicher Garten: die Erkennung findet 4 Bäume (2 eigene, 2 Nachbarbäume), 1 Hecke, 1 Gartenhaus", erg.baeume.length === 4 && erg.baeume.filter((b) => hat(b, "nachbar")).length === 2 && erg.hecken.length === 1 && erg.gartenhaeuser.length === 1, JSON.stringify(erg.baeume.map((b) => b.merkmale)));
  const kandidaten = V.ausErkennung(erg, { stand: STAND, genau: erg.hinweise.includes("grob") ? "grob" : "fein" });
  const plan = [{ id: "haus", typ: "haus", art: "flaeche", coords: kataster.gebaeude[0].map(M.nachLngLat).concat([M.nachLngLat(kataster.gebaeude[0][0])]) }];
  const offen = V.ordne(kandidaten, { objekte: plan, erledigt: [], stand: STAND });
  pruefe("… 6 Vorschläge: auch der Nachbarbaum 2,5 m jenseits der Grenze (seine Krone ragt herein; Typ „nachbarbaum“) und der Grenzbaum (0,6 m jenseits; ein Baum)", offen.length === 6 && offen.filter((v) => v.objekt.art === "kreis").length === 4 && offen.filter((v) => v.objekt.typ === "baum").length === 3 && gleich(offen.filter((v) => v.merkmale.includes("nachbar")).map((v) => [v.objekt.typ, v.merkmale]), [["baum", ["nachbar", "an-grenze"]], ["nachbarbaum", ["nachbar"]]]), JSON.stringify(offen.map((v) => [v.objekt.typ, v.merkmale])));
  const l1 = V.ladung(offen);
  const typen = (ids) => ids.map((id) => offen.find((v) => v.id === id)).map((v) => v.objekt.typ + (v.merkmale.includes("nachbar") ? "-nachbar" : ""));
  pruefe("… Runde 1: die 2 eigenen Bäume und die Hecke auf der eigenen Seite (Nummern 1 bis 3)", l1.runde === 1 && gleich(typen(l1.ids).sort(), ["baum", "baum", "hecke"]) && gleich(nummern(offen, l1.ids), [1, 2, 3]), JSON.stringify(typen(l1.ids)));
  let zustand = { stand: STAND, genau: "fein", offen, erledigt: [] };
  let objekte = [...plan];
  for (const id of l1.ids) {
    objekte.push(V.alsObjekt(zustand.offen.find((v) => v.id === id), "neu-" + id));
    zustand = V.erledige(zustand, id, "stimmt");
  }
  // (Kein entfallenDurch: Übernommenes ist nicht von Hand gezeichnet.)
  const l2 = V.ladung(zustand.offen);
  pruefe("… „Alle 3 übernehmen“: danach Runde 2 mit dem Grenzbaum (ein Baum), dem Nachbarbaum und dem Gartenhaus (Nummern 4 bis 6)", l2.runde === 2 && gleich(typen(l2.ids).sort(), ["baum-nachbar", "gartenhaus", "nachbarbaum-nachbar"]) && gleich(nummern(offen, l2.ids), [4, 5, 6]) && zustand.offen.length === 3, JSON.stringify(typen(l2.ids)));
  const nachbarV = offen.find((v) => gleich(v.merkmale, ["nachbar"]));
  pruefe("… der Nachbarbaum mit eigenem Text: „Krone rund 7,5 m breit, ragt vom Nachbarn herein.“", V.begruendung(nachbarV) === "Krone rund 7,5 m breit, ragt vom Nachbarn herein.", V.begruendung(nachbarV));
  pruefe("… alle übernommenen Objekte besteht pruefeObjekte (gaerten.js)", G.pruefeObjekte(objekte).verworfen === 0 && G.pruefeObjekte(objekte).objekte.length === 4);
  for (const id of l2.ids) zustand = V.erledige(zustand, id, "gibt-es-nicht");
  pruefe("… am Ende: „Alle Vorschläge geprüft: 3 übernommen, 3 verworfen.“", zustand.offen.length === 0 && V.LEISTE.allesGeprueft(V.antwortZahlen(zustand.erledigt).uebernommen, V.antwortZahlen(zustand.erledigt).verworfen) === "Alle Vorschläge geprüft: 3 übernommen, 3 verworfen.");
  const nochmal = V.ordne(V.ausErkennung(E.erkenne(garten(formen, kataster)), { stand: STAND, genau: "fein" }), { objekte, erledigt: zustand.erledigt, stand: STAND });
  pruefe("… „Automatisch ergänzen“ danach: nichts Neues (Übernommenes liegt im Plan, Verworfenes ist erledigt)", nochmal.length === 0, JSON.stringify(nochmal.map((v) => v.objekt.typ)));
  const neuGemessen = V.ordne(V.ausErkennung(E.erkenne(garten(formen, kataster)), { stand: "2026-06-20", genau: "fein" }), { objekte, erledigt: zustand.erledigt, stand: "2026-06-20" });
  pruefe("… mit neuem Stand des Landes: nur die drei verworfenen kommen wieder (Grenzbaum, Nachbarbaum, Gartenhaus)", neuGemessen.length === 3 && gleich(neuGemessen.map((v) => v.objekt.typ).sort(), ["baum", "gartenhaus", "nachbarbaum"]), JSON.stringify(neuGemessen.map((v) => v.objekt.typ)));
}
{
  // Nachbarbäume an künstlichen Gärten (Frage F1, geändert): je ein Baum
  // jenseits der Westgrenze (x = 10), die ganze Kette erkenne → ausErkennung
  // → ordne.
  const { garten, kuppel, haus, rechteck: rechteckUtm } = K;
  const kette = (formen, extra) => {
    const erg = E.erkenne(garten(formen, extra));
    return { erg, offen: V.ordne(V.ausErkennung(erg, { stand: STAND, genau: "fein" }), { stand: STAND }) };
  };
  // (1) Stamm 2 m jenseits, Krone 8 m breit: Sie ragt rund 8 m² herein.
  const herein = kette([kuppel(8, 25, 9, 4, 3)]);
  const v = herein.offen[0];
  pruefe("Nachbarbaum, Stamm 2 m jenseits der Grenze, Krone 8 m breit (ragt rund 8 m² herein): ein Vorschlag in Runde 2 mit dem Merkmal „nachbar“ – als Nachbarbaum (Typ „nachbarbaum“)", herein.offen.length === 1 && gleich(v.merkmale, ["nachbar"]) && v.objekt.typ === "nachbarbaum" && V.runde(v) === 2 && herein.erg.baeume[0].imGrundstueck >= 5, JSON.stringify(herein.erg.baeume.map((b) => [b.imGrundstueck, b.merkmale])));
  pruefe("… mit eigenem Text: „Nachbarbaum, etwa 9 m hoch“ – „Krone rund 7,5 m breit, ragt vom Nachbarn herein.“", V.titel(v, "fein") === "Nachbarbaum, etwa 9 m hoch" && V.begruendung(v) === "Krone rund 7,5 m breit, ragt vom Nachbarn herein.", `${V.titel(v)} | ${V.begruendung(v)}`);
  // So ist es entschieden (B7): Ein bestätigter Nachbarbaum bleibt im Plan
  // ein Nachbarbaum – ein Kreis wie der Baum, nur mit dem Typ
  // „nachbarbaum“ (heller und gestrichelt, in der Bilanz für sich gezählt).
  const objekt = V.alsObjekt(v, "nb");
  pruefe("… übernommen ein Nachbarbaum (Typ „nachbarbaum“) mit denselben Angaben wie ein Baum (Kreis, Höhe, Herkunft) – pruefeObjekte nimmt ihn an, der Typ bleibt", objekt.typ === "nachbarbaum" && gleich(Object.keys(objekt).sort(), ["art", "center", "herkunft", "hoehe", "id", "radius", "typ"]) && G.pruefeObjekte([objekt]).verworfen === 0 && G.pruefeObjekte([objekt]).objekte[0].typ === "nachbarbaum", JSON.stringify(objekt));
  // (2) Stamm 5 m jenseits, Krone 6 m breit: Sie ragt nicht herein.
  const draussen = kette([kuppel(5, 25, 9, 3, 3)]);
  pruefe("… Stamm 5 m jenseits, Krone 6 m breit – sie ragt nicht herein: kein Vorschlag", draussen.offen.length === 0, JSON.stringify(draussen.erg.baeume.map((b) => [b.imGrundstueck, b.merkmale])));
  // (3) Dicht am Nachbarhaus (im Kataster, 7 m × 10 m westlich der Grenze):
  //     Stamm 1,5 m vor seiner Wand und 1,5 m jenseits der Grenze, die Krone
  //     ragt herein – aber so ein „Baum“ ist meist ein Stück des Hauses.
  const amHaus = kette([haus(0, 20, 7, 10, 5, 8), kuppel(8.5, 25, 8, 3, 2.5)], { gebaeude: [rechteckUtm(0, 20, 7, 10)] });
  const fund = amHaus.erg.baeume[0];
  pruefe("… ein „Baum“ dicht am Nachbarhaus (Merkmale nachbar und am-haus, die Krone ragt herein): kein Vorschlag", amHaus.erg.baeume.length === 1 && gleich(fund.merkmale, ["nachbar", "am-haus"]) && fund.imGrundstueck >= 1 && amHaus.offen.length === 0, JSON.stringify(amHaus.erg.baeume.map((b) => [b.imGrundstueck, b.merkmale])));
}
{
  // Zwei echte Bäume mit überlappender Krone (Fund 2 der Prüfung von
  // B1–B4): Kuppel 10 m mit 5 m Kronenradius und Kuppel 9 m mit 3 m, die
  // Stämme 4,5 m auseinander. Ob die Nutzerin beide einzeln mit „Stimmt“
  // übernimmt oder mit „Alle 2 übernehmen“, darf keinen Unterschied machen.
  const { garten, kuppel } = K;
  const formen = [kuppel(25, 25, 10, 5, 3), kuppel(29.5, 25, 9, 3, 3)];
  const erg = E.erkenne(garten(formen));
  const offen = V.ordne(V.ausErkennung(erg, { stand: STAND, genau: "fein" }), { stand: STAND });
  const l1 = V.ladung(offen);
  pruefe("Zwei Bäume mit überlappender Krone (Stämme 4,5 m auseinander): zwei Vorschläge, beide in Runde 1 („Alle 2 übernehmen“)", erg.baeume.length === 2 && offen.length === 2 && l1.runde === 1 && l1.ids.length === 2 && V.KNOEPFE.alle(l1.ids.length) === "Alle 2 übernehmen", JSON.stringify(erg.baeume.map((b) => [b.hoehe, b.radius, b.sicherheit])));
  const [erster, zweiter] = offen;
  // Einzeln „Stimmt“ – übernommen ist nicht von Hand gezeichnet: kein
  // entfallenDurch.
  let zustand = { stand: STAND, genau: "fein", offen, erledigt: [] };
  const plan = [V.alsObjekt(erster, "b1")];
  zustand = V.erledige(zustand, erster.id, "stimmt");
  pruefe("… „Stimmt“ auf den einen: der andere bleibt offen", zustand.offen.length === 1 && zustand.offen[0].id === zweiter.id);
  pruefe("… Gegenprobe, warum nie Übernommenes: Bekäme entfallenDurch den eben übernommenen Baum, verschwände der andere still (seine Kreismitte liegt in dessen Krone)", V.entfallenDurch(zustand.offen, plan).length === 0);
  plan.push(V.alsObjekt(zweiter, "b2"));
  zustand = V.erledige(zustand, zweiter.id, "stimmt");
  pruefe("… zweimal „Stimmt“ ergibt dasselbe wie „Alle 2 übernehmen“: beide Bäume im Plan, beide unter „erledigt“", zustand.offen.length === 0 && gleich(zustand.erledigt.map((e) => e.antwort), ["stimmt", "stimmt"]) && gleich(plan.map((o) => o.center), offen.map((v) => v.objekt.center)));
  const nochmal = V.ordne(V.ausErkennung(E.erkenne(garten(formen)), { stand: STAND, genau: "fein" }), { objekte: plan, erledigt: zustand.erledigt, stand: STAND });
  pruefe("… „Automatisch ergänzen“ danach: nichts Neues", nochmal.length === 0, JSON.stringify(nochmal.map((v) => v.objekt.typ)));
}
{
  // Was ebenso gut etwas anderes sein kann, kommt nie in Runde 1: Die
  // Erkennung hält es unter zweifelMax (erkennung.js, STANDARD) – und das
  // muss unter SICHER_AB bleiben. (Ein eigenes Merkmal bekommt so ein Fund
  // nicht: Die Merkmale sind eine feste Liste, die auch gaerten.js beim
  // Lesen prüft. Die Sicherheit dagegen bleibt beim Speichern erhalten.)
  pruefe("zweifelMax der Erkennung (0,55) liegt unter SICHER_AB (0,6): So ein Fund kommt nie in Runde 1", E.STANDARD.zweifelMax < V.SICHER_AB, `${E.STANDARD.zweifelMax} / ${V.SICHER_AB}`);
  const { garten, kuppel, quader, auto } = K;
  const kette = (formen) => V.ordne(V.ausErkennung(E.erkenne(garten(formen)), { stand: STAND, genau: "fein" }), { stand: STAND });
  // (1) Zwei Bäume in einer verwachsenen Krone (13 und 12 m hoch, 3,5 m
  //     auseinander): Der höhere kommt in Runde 1, der abgetrennte in Runde 2.
  const paar = kette([kuppel(23, 25, 13, 2.5, 4), kuppel(26.5, 25, 12, 2.5, 4)]);
  const hoch = paar.find((v) => v.objekt.hoehe === 13), niedrig = paar.find((v) => v.objekt.hoehe === 12);
  pruefe("Zwei Bäume aus einer verwachsenen Krone: der höhere in Runde 1, der abgetrennte in Runde 2 (einzeln prüfen, nie „Alle übernehmen“)", paar.length === 2 && hoch && niedrig && V.runde(hoch) === 1 && V.runde(niedrig) === 2 && gleich(V.ladung(paar).ids, [hoch.id]), JSON.stringify(paar.map((v) => [v.objekt.hoehe, v.sicherheit, V.runde(v)])));
  // (2) Ein Auto an der Südgrenze (1,2 m von ihr) und (3) eine kurze
  //     geschnittene Hecke (5 m lang, 2 m hoch): beide Runde 2.
  const autoV = kette([auto(30, 11.2)]);
  const kurz = kette([quader(25, 10.8, 5, 1.2, 2)]);
  pruefe("… ein Auto an der Grenze: höchstens ein kurzer Vorschlag in Runde 2 – und eine kurze geschnittene Hecke (5 m) wird vorgeschlagen, ebenfalls in Runde 2", autoV.every((v) => V.runde(v) === 2) && kurz.length === 1 && kurz[0].objekt.typ === "hecke" && V.runde(kurz[0]) === 2, JSON.stringify([autoV.map((v) => [v.objekt.typ, v.sicherheit]), kurz.map((v) => [v.objekt.typ, v.sicherheit])]));
}

// -------------------------------------------------------------------------
// 12. Die ganze Kette an echten Höhen: Coesfeld, Flurstück 13
// -------------------------------------------------------------------------
const KATASTER = JSON.parse(fs.readFileSync(new URL("./daten/erkennung/coesfeld_kataster.json", import.meta.url), "utf-8"));
const HOEHEN = new URL("./daten/hoehen/", import.meta.url);
const FLURSTUECK_13 = KATASTER.flurstuecke.find((f) => f.id === "DENW51AL2000CHqLFL").ring25832;
const GEBAEUDE = KATASTER.gebaeude.map((g) => g.ring25832);
// Ein Bild der Live-Probe lesen – ganz oder nur den Ausschnitt, den die App
// holen würde (wie im Test der Erkennung)
async function liesGitter(name, rahmen) {
  const info = JSON.parse(fs.readFileSync(new URL(name + ".json", HOEHEN), "utf-8"));
  const bild = await H.pngZuRgba(new Uint8Array(fs.readFileSync(new URL(name + ".png", HOEHEN))));
  if (!rahmen) return H.gitterAusBild(bild, H.mitGroesse(info.rahmen));
  const je = 4; // Bildpunkte je Meter
  const x0 = (rahmen.west - info.rahmen.west) * je, y0 = (info.rahmen.nord - rahmen.nord) * je;
  const breite = (rahmen.ost - rahmen.west) * je, hoehe = (rahmen.nord - rahmen.sued) * je;
  const rgba = new Uint8ClampedArray(breite * hoehe * 4);
  for (let y = 0; y < hoehe; y++) rgba.set(bild.rgba.subarray(4 * ((y0 + y) * bild.breite + x0), 4 * ((y0 + y) * bild.breite + x0 + breite)), 4 * y * breite);
  return H.gitterAusBild({ breite, hoehe, rgba }, H.mitGroesse(rahmen));
}
function imRing([x, y], r) {
  let drin = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) drin = !drin;
  }
  return drin;
}
{
  const voll = H.rahmenUm([{ ring25832: FLURSTUECK_13 }], H.RAND_M);
  const infoA = JSON.parse(fs.readFileSync(new URL("A_coesfeld_block.json", HOEHEN), "utf-8")).rahmen;
  const rahmen = { west: Math.max(voll.west, infoA.west), sued: Math.max(voll.sued, infoA.sued), ost: Math.min(voll.ost, infoA.ost), nord: Math.min(voll.nord, infoA.nord) };
  const gitter = await liesGitter("A_coesfeld_block", rahmen);
  const erg = E.erkenne({ gitter, grundstueck: [FLURSTUECK_13], gebaeude: GEBAEUDE });
  const hat = (b, m) => b.merkmale.includes(m);
  const kandidaten = V.ausErkennung(erg, { stand: STAND, genau: gitter.genau });
  // Erwartet aus dem Ergebnis der Erkennung selbst: alles – auch die
  // Nachbarbäume (die Erkennung meldet nur solche, deren Krone hereinragt).
  // Fehlen würde nur ein „Nachbarbaum“ weiter als 1 m jenseits, der eher ein
  // Stück des Nachbarhauses ist – hier gibt es keinen.
  const nachbarn = erg.baeume.filter((b) => hat(b, "nachbar") && !hat(b, "an-grenze"));
  const grenzbaeume = erg.baeume.filter((b) => hat(b, "nachbar") && hat(b, "an-grenze"));
  const hausartig = nachbarn.filter((b) => ["am-haus", "eckig", "flach"].some((m) => hat(b, m)));
  pruefe(`Echtes Bild A, Flurstück 13: ${erg.baeume.length} Bäume und ${erg.hecken.length} Hecke gefunden – auch die ${nachbarn.length} Nachbarbäume mit dem Stamm weiter als 1 m jenseits werden Kandidaten (ihre Kronen ragen herein), dazu ${grenzbaeume.length} Grenzbaum`, nachbarn.length === 3 && hausartig.length === 0 && nachbarn.every((b) => b.imGrundstueck >= 1) && grenzbaeume.length === 1 && kandidaten.length === erg.baeume.length + erg.hecken.length + erg.gartenhaeuser.length && kandidaten.length === 10, `${kandidaten.length} Kandidaten`);
  pruefe("… jeder Baum genau an seiner Stelle (Mitte nach Länge und Breite umgerechnet), mitten in Coesfeld", kandidaten.filter((k) => k.objekt.typ === "baum").every((k) => erg.baeume.some((b) => gleich(M.nachLngLat(b.mitte), k.objekt.center))) && kandidaten.every((k) => etwa(k.ort[0], 7.157, 0.01) && etwa(k.ort[1], 51.952, 0.01)), JSON.stringify(kandidaten[0].ort));
  // Im leeren Garten: die drei eigenen Gebäude sind schon Objekte (wie in Schritt 1)
  const typen = B.typenMitNachbarn(KATASTER.gebaeude.map((g) => ({ funktion: g.funktion, art: "", lage: "", flaeche: M.ringFlaeche(g.ring25832.map(M.nachLngLat)), ring25832: g.ring25832 })));
  const mitte = (r) => [r.slice(0, -1).reduce((s, p) => s + p[0], 0) / (r.length - 1), r.slice(0, -1).reduce((s, p) => s + p[1], 0) / (r.length - 1)];
  const gebaeude = KATASTER.gebaeude.map((g, i) => ({ ring: g.ring25832.map(M.nachLngLat), ring25832: g.ring25832, typ: typen[i], herkunft: { quelle: "kataster", stand: "2024-10-22", kennung: g.id, art: g.funktion }, imGrundstueck: imRing(mitte(g.ring25832), FLURSTUECK_13), unterirdisch: false }));
  const eigene = V.ausKataster(gebaeude);
  pruefe("… im Kataster: genau die 3 eigenen Gebäude (Haus, Garage, Gartenhaus – wie in der Attrappe)", gleich(eigene.map((k) => k.objekt.typ).sort(), ["garage", "gartenhaus", "haus"]), JSON.stringify(eigene.map((k) => [k.objekt.typ, Math.round(M.ringFlaeche(k.objekt.coords))])));
  const plan = eigene.map((k, i) => ({ id: "geb" + i, ...k.objekt }));
  const offen = V.ordne(kandidaten, { objekte: plan, erledigt: [], stand: STAND });
  const l1 = V.ladung(offen);
  const sichereEigene = erg.baeume.filter((b) => !hat(b, "nachbar") && b.sicherheit >= 0.6);
  pruefe(`… „Automatisch erfassen“: ${offen.length} Vorschläge; Runde 1 sind genau die ${sichereEigene.length} eigenen Bäume ab 0,6 (Nummern 1 bis ${sichereEigene.length})`, offen.length === 10 && l1.runde === 1 && l1.ids.length === sichereEigene.length && l1.ids.every((id) => { const v = offen.find((x) => x.id === id); return v.objekt.typ === "baum" && !v.merkmale.includes("nachbar"); }) && gleich(nummern(offen, l1.ids), bis(1, sichereEigene.length)), JSON.stringify(offen.map((v) => [v.rang, v.objekt.typ, v.sicherheit, v.merkmale])));
  const runde2 = offen.filter((v) => V.runde(v) === 2);
  pruefe("… Runde 2: die Hecke beim Nachbarn, der Grenzbaum (ein Baum) und die 3 Nachbarbäume (Typ „nachbarbaum“)", gleich(runde2.map((v) => v.objekt.typ).sort(), ["baum", "hecke", "nachbarbaum", "nachbarbaum", "nachbarbaum"]) && runde2.find((v) => v.objekt.typ === "hecke").merkmale[0] === "aussen" && runde2.filter((v) => v.objekt.art === "kreis").every((v) => v.merkmale.includes("nachbar")) && runde2.filter((v) => v.objekt.typ === "baum").every((v) => v.merkmale.includes("an-grenze")), JSON.stringify(runde2.map((v) => [v.objekt.typ, v.merkmale])));
  const hecke = offen.find((v) => v.objekt.typ === "hecke");
  // (Die Hecke ist seit dem Weiterverfolgen ganz dabei: rund 10 m statt 8 m;
  // sie endet an der Krone des Grenzbaums – siehe tests/erkennung.test.mjs.)
  pruefe("… die Hecke: „Hecke, etwa 1,8 m hoch“ und „Rund 10 m lang und 1,3 m breit, an der Grenze beim Nachbarn. …“", V.titel(hecke, "fein") === "Hecke, etwa 1,8 m hoch" && V.begruendung(hecke) === "Rund 10 m lang und 1,3 m breit, an der Grenze beim Nachbarn. Auch Sichtschutz oder Mauer möglich." && V.standAngabe(hecke) === "Stand Juni 2024", `${V.titel(hecke)} | ${V.begruendung(hecke)}`);
  const grenzbaum = offen.find((v) => v.merkmale.includes("nachbar") && v.merkmale.includes("an-grenze"));
  pruefe("… der Grenzbaum: „… steht auf der Grenze – vielleicht ein Nachbarbaum.“ (nachbar geht allen anderen Merkmalen vor – auch am-haus)", grenzbaum && grenzbaum.merkmale.includes("am-haus") && V.begruendung(grenzbaum).endsWith("steht auf der Grenze – vielleicht ein Nachbarbaum."), grenzbaum && V.begruendung(grenzbaum));
  const nachbarV = offen.filter((v) => gleich(v.merkmale, ["nachbar"]));
  pruefe("… die 3 Nachbarbäume: „Nachbarbaum, etwa … m hoch“ – „Krone rund … m breit, ragt vom Nachbarn herein.“", nachbarV.length === 3 && nachbarV.every((v) => v.objekt.typ === "nachbarbaum" && /^Nachbarbaum, etwa [\d,]+ m hoch$/.test(V.titel(v, "fein")) && /^Krone rund [\d,]+ m breit, ragt vom Nachbarn herein\.$/.test(V.begruendung(v))), nachbarV.map((v) => `${V.titel(v, "fein")} – ${V.begruendung(v)}`).join(" | "));
  const objekte = offen.map((v, i) => V.alsObjekt(v, "o" + i));
  pruefe("… alle 10 als Objekte: pruefeObjekte (gaerten.js) nimmt jedes an", G.pruefeObjekte(objekte).verworfen === 0 && G.pruefeObjekte(objekte).objekte.length === 10);
  // „Automatisch ergänzen“ in einem von Hand gezeichneten Garten: ein Haus
  // etwas neben dem amtlichen Umriss und ein Baum über dem sichersten Fund
  const haus = eigene.find((k) => k.objekt.typ === "haus").objekt.coords.map(([lng, lat]) => [lng + 0.000005, lat - 0.000004]);
  const ersterBaum = offen[0].objekt;
  const vonHand = [{ id: "h", typ: "haus", art: "flaeche", coords: haus }, { id: "b", typ: "baum", art: "kreis", center: ersterBaum.center, radius: 2 }];
  const ergaenzt = V.ordne([...eigene, ...kandidaten], { objekte: vonHand, erledigt: [], stand: STAND });
  pruefe("„Automatisch ergänzen“ mit einem selbst gezeichneten Haus und Baum: „Garage laut Kataster“ und „Gartenhaus laut Kataster“ zuerst, das Haus und der Baum darunter fehlen", gleich(ergaenzt.slice(0, 2).map((v) => V.titel(v)).sort(), ["Garage laut Kataster", "Gartenhaus laut Kataster"]) && ergaenzt.length === 2 + 9 && !ergaenzt.some((v) => v.quelle === "kataster" && v.objekt.typ === "haus") && !ergaenzt.some((v) => gleich(v.objekt.center, ersterBaum.center)) && V.standAngabe(ergaenzt[0]) === "Stand Okt. 2024", JSON.stringify(ergaenzt.map((v) => [v.rang, v.quelle, v.objekt.typ])));
  pruefe("… die Gebäude aus dem Kataster stehen in Runde 1", ergaenzt.slice(0, 2).every((v) => V.runde(v) === 1));
  // Fund 1 der Prüfung von B1–B4 an echten Höhen: Die drei eigenen Gebäude
  // sind von Hand gezeichnet, je 0,5 m größer als im Kataster (mit
  // Dachüberstand). Dann liegt die Kreismitte des Grenzbaums im Gartenhaus,
  // seine höchste Stelle aber draußen.
  const groesser = (ring, um) => {
    const n = ring.length - 1, c = [0, 1].map((a) => ring.slice(0, n).reduce((s, p) => s + p[a], 0) / n);
    return ring.map(([x, y]) => { const d = Math.hypot(x - c[0], y - c[1]); return [x + ((x - c[0]) / d) * um, y + ((y - c[1]) / d) * um]; });
  };
  const eigeneGebaeude = gebaeude.filter((g) => g.imGrundstueck);
  const gebaeudeVonHand = eigeneGebaeude.map((g, i) => ({ id: "hand" + i, typ: g.typ, art: "flaeche", coords: groesser(g.ring25832, 0.5).map(M.nachLngLat) }));
  const offenHand = V.ordne(kandidaten, { objekte: gebaeudeVonHand, erledigt: [], stand: STAND });
  const grenzbaumHand = offenHand.find((v) => v.merkmale.includes("nachbar") && v.merkmale.includes("an-grenze"));
  const fundGrenzbaum = grenzbaumHand && erg.baeume.find((b) => gleich(M.nachLngLat(b.mitte), grenzbaumHand.objekt.center));
  const gartenhausVonHand = groesser(eigeneGebaeude.find((g) => g.typ === "gartenhaus").ring25832, 0.5);
  pruefe("Echte Höhen, die eigenen Gebäude von Hand 0,5 m größer gezeichnet: ordne schlägt den Grenzbaum vor – seine Kreismitte liegt im Gartenhaus, seine höchste Stelle draußen", offenHand.length === 10 && !!fundGrenzbaum && imRing(fundGrenzbaum.mitte, gartenhausVonHand) && !imRing(fundGrenzbaum.spitze, gartenhausVonHand), `${offenHand.length} Vorschläge`);
  // „Stimmt“ auf Nummer 1 – übernommen, nicht von Hand: kein entfallenDurch.
  const nachStimmt = V.erledige({ stand: STAND, genau: "fein", offen: offenHand, erledigt: [] }, offenHand[0].id, "stimmt");
  pruefe("… nach „Stimmt“ auf Nummer 1 ist der Grenzbaum noch offen (9 offen, 1 erledigt)", nachStimmt.offen.length === 9 && nachStimmt.offen.includes(grenzbaumHand) && nachStimmt.erledigt.length === 1);
  pruefe("… Gegenprobe, warum nie der ganze Plan: Mit den Gebäuden und dem Übernommenen verschwände genau der Grenzbaum still", gleich(V.entfallenDurch(nachStimmt.offen, [...gebaeudeVonHand, V.alsObjekt(offenHand[0], "neu")]), nachStimmt.offen.filter((v) => v !== grenzbaumHand)));
}
{
  // Rückfall: das Standardbild D derselben Stelle
  const D = await liesGitter("D_coesfeld_ausschnitt_standard");
  const erg = E.erkenne({ gitter: D, grundstueck: [FLURSTUECK_13], gebaeude: GEBAEUDE });
  const offen = V.ordne(V.ausErkennung(erg, { stand: STAND, genau: D.genau }), {});
  const spanne = (b) => (b.hoeheStufe.bis === null ? `über ${b.hoeheStufe.von} m` : `${String(b.hoeheStufe.von).replace(".", ",")} bis ${String(b.hoeheStufe.bis).replace(".", ",")} m`);
  pruefe("Echtes Standardbild D (Rückfall): jeder Vorschlag trägt genau: \"grob\" und als Höhe die Mitte seiner Klasse", D.genau === "grob" && offen.length > 0 && offen.every((v) => v.objekt.herkunft.genau === "grob" && H.GROBE_STUFEN.some((s) => s.mitte === v.objekt.hoehe)), JSON.stringify(offen.map((v) => v.objekt.hoehe)));
  // (Der Typ vorn: „Baum“ – beim Nachbarbaum „Nachbarbaum“.)
  const typVorn = (v) => (v.objekt.typ === "nachbarbaum" ? "Nachbarbaum" : "Baum");
  pruefe("… der Titel nennt die Spanne der Erkennung („Baum, 5 bis 10 m hoch“, ein Nachbarbaum „Nachbarbaum, 5 bis 10 m hoch“)", offen.every((v) => erg.baeume.some((b) => gleich(M.nachLngLat(b.mitte), v.objekt.center) && V.titel(v, "grob") === `${typVorn(v)}, ${spanne(b)} hoch` && (v.objekt.typ === "nachbarbaum") === (b.merkmale.includes("nachbar") && !b.merkmale.includes("an-grenze")))) && offen.some((v) => V.titel(v, "grob") === "Baum, 5 bis 10 m hoch"), offen.map((v) => V.titel(v, "grob")).join(" | "));
}

// -------------------------------------------------------------------------
// Was der Baustein nach außen anbietet
// -------------------------------------------------------------------------
{
  const funktionen = ["alsObjekt", "antwortZahlen", "ausErkennung", "ausKataster", "begruendung", "bilanzZeile", "entfallenDurch", "erledige", "etikett", "gesamtzahl", "ladung", "listenZeile", "ordne", "ortVon", "runde", "standAngabe", "standKurz", "status", "titel", "titelTeile"];
  // (listenZeile: der Text für „Meine Gärten“ – geprüft bei den Texten.)
  const werte = ["ANTWORTEN", "ERLEDIGT_MAX", "GRENZWERTE", "KNOEPFE", "LADUNG_MAX", "LAENGSTE_TEXTE", "LEISTE", "MERKMALE_JE_TYP", "OFFEN_MAX", "SICHER_AB", "STATUS_VORNE"];
  pruefe("Alles, was der Editor braucht, ist da (Funktionen und Konstanten)", funktionen.every((n) => typeof V[n] === "function") && werte.every((n) => n in V) && gleich(Object.keys(V).sort(), [...funktionen, ...werte].sort()), Object.keys(V).sort().join(", "));
  pruefe("… die Schwellen wie im Bauplan: Runde 1 ab 0,6, je Ladung höchstens 10, 1,5 m, ein Viertel, 1,5 m", V.SICHER_AB === 0.6 && V.LADUNG_MAX === 10 && gleich(V.GRENZWERTE, { heckeDaneben: 1.5, bedeckt: 0.25, erledigtDaneben: 1.5 }));
  pruefe("… die erlaubten Merkmale je Typ – aus erkennung.js (bei der Hecke ihre Seite; der Nachbarbaum hat die des Baums)", gleich(V.MERKMALE_JE_TYP, { baum: E.MERKMALE.baum, nachbarbaum: E.MERKMALE.baum, hecke: E.SEITEN, gartenhaus: E.MERKMALE.gartenhaus }) && gleich(V.ANTWORTEN, ["stimmt", "geaendert", "gibt-es-nicht"]));
}

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
