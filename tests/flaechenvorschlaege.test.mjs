// =========================================================================
// Test des Bausteins src/flaechenvorschlaege.js – ohne Browser, ohne Netz
// -------------------------------------------------------------------------
// Aus den Funden von flaechen.js (Rasen, Terrassen, Wege, Stellplätze,
// Pools) werden Vorschläge für Teil B „Rasen und Wege“ – im Format von
// vorschlaege.js, mit den Entscheidungen der Nutzerin als STANDARD (F1:
// sichere Rasen über „Alle übernehmen“, F2: Befestigtes und Pool einzeln,
// F4: auf dem aktuellen Luftbild). Geprüft:
//   1. was der Baustein anbietet – dieselben Namen wie vorschlaege.js
//      (Festlegung D) und die Werte in STANDARD;
//   2. ausFlaechen: Format der Kandidaten, Herkunft mit dem Flugdatum (je
//      Luftbild-Kachel) – ohne Flugdatum OHNE Stand (nie das Datum der
//      Höhen), Winterbild, ohne Infrarot, zwei Flüge (Sicherheit höchstens
//      0,55), kaum Grün (keine Wege und Plätze), Merkmale je Typ;
//   3. ordne: Runde 1 nur sichere Sommer-Rasen, Befestigtes und Pool nie
//      (auch mit Sicherheit 1), höchstens 60, „schon im Plan“ nach Rang
//      (auch Pool in gezeichneter Terrasse und Rest-Rasen; seit C12 deckt
//      ein gezeichnetes Beet Terrasse, Weg und Stellplatz ab), „schon
//      beantwortet“ per Innenpunkt und Familie, neueres Flugdatum;
//   4. runde, ladung, gesamtzahl – auch nach dem Lesen mit gaerten.js
//      (bereinigeVorschlaege; die Merkmale von Teil B kennt gaerten.js seit
//      dem Einbau C7 – vorher fielen sie beim Lesen weg, das stand hier als
//      „HINWEIS (offen)“);
//   5. alsObjekt und zauberstabObjekte bestehen pruefeObjekte (gaerten.js);
//   6. erledige (ohne Ersatz-Stand), neuerZustand, entfallenDurch;
//   7. alle Texte wörtlich (Titel, Begründung, Stand, Statuszeile samt
//      Ersatzform für 320 Bildpunkte, Knöpfe, Hinweise), Rundung wie das
//      Etikett, ehrliche Zahlen in den Hinweisen, LAENGSTE_TEXTE;
//   8. der Zauberstab: vorpruefeTipp (die Höhe sperrt nie, „hoch“ nur bei
//      Rasen und Beet) und maskeDarueber (Pool in der Terrasse) an
//      künstlichen Luftbildern;
//   9. die Kette erkenneFlaechen → ausFlaechen → ordne an künstlichen
//      Luftbildern (tests/luftbild-kuenstlich.mjs) mit den Sollwerten aus
//      dem Bauplan (3.5): Sommer, Winter, ohne Infrarot, Kachelgrenze, viele
//      Platten, kaum Grün;
//  10. die Schnittstelle wie Teil A, Gebäude des Plans, Runde 1;
//  11. (C12, Probegarten) bekanntAusPlan – je Familie, ohne Bäume, ohne
//      Rest-Rasen, ohne Linien, ohne dieselbe Familie, der Pool nicht für
//      Befestigtes – und die Kette mit der Option „bekannt“: im
//      gezeichneten Beet kein Vorschlag, der Rasen endet daran; die
//      Terrasse geht unter dem gezeichneten Pool durch; (nach der Prüfung
//      von C12) die Beete unter „beete“, ein gezeichnetes Beet deckt
//      Befestigtes nur ohne Sommerbild und erst fast ganz ab, und die Kette
//      mit Beeten, die ein Stück über das Pflaster gezeichnet sind.
// Jeder Teil läuft für sich: Wirft darin etwas, zählt das als gescheiterte
// Prüfung, und der Test läuft weiter bis zum ERGEBNIS.
// Aufruf: npm test (oder node tests/flaechenvorschlaege.test.mjs)
// =========================================================================
import { isDeepStrictEqual as gleich } from "node:util";
import polygonClipping from "polygon-clipping";
import proj4 from "proj4";
import { bestzeit } from "./rechenzeit.mjs";

const FV = await import(new URL("../src/flaechenvorschlaege.js", import.meta.url).href);
const V = await import(new URL("../src/vorschlaege.js", import.meta.url).href);
const M = await import(new URL("../src/messen.js", import.meta.url).href);
const G = await import(new URL("../src/gaerten.js", import.meta.url).href);
const A = await import(new URL("../src/analysebild.js", import.meta.url).href);
const F = await import(new URL("../src/flaechen.js", import.meta.url).href);
const Z = await import(new URL("../src/zauberstab.js", import.meta.url).href);
const U = await import(new URL("../src/umriss.js", import.meta.url).href);
const T = await import(new URL("../src/typen.js", import.meta.url).href);
const L = await import(new URL("./luftbild-kuenstlich.mjs", import.meta.url).href);

let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };
// Was erst ein späterer Bauschritt kann: kein Fehler, aber sichtbar in der Ausgabe.
const hinweisOffen = (text) => console.log("HINWEIS (offen) " + text);
const kopie = (x) => JSON.parse(JSON.stringify(x));
const etwa = (a, soll, spiel) => Number.isFinite(a) && Math.abs(a - soll) <= spiel;
const bis = (von, nach) => Array.from({ length: nach - von + 1 }, (_, i) => von + i);
async function teil(name, ablauf) {
  try {
    await ablauf();
  } catch (fehler) {
    pruefe(`${name}: läuft ohne Absturz durch`, false, String((fehler && fehler.stack) || fehler).split("\n").slice(0, 3).join(" "));
  }
}
const wirft = (f) => { try { f(); return false; } catch { return true; } };
// Alle Texte, die dieser Test prüft – zum Schluss: Deutsch geschrieben?
const alleTexte = [];

// -------------------------------------------------------------------------
// Bausteine für die Prüfungen
// -------------------------------------------------------------------------
// Örtliche Meter (x nach Osten, y nach Norden) am erfundenen Grundstück des
// Browser-Tests „zeichnen“ (Kachel 451_5744). Die Funde liefert flaechen.js
// in UTM-Metern (utm), der Plan liegt in Länge und Breite vor (P – mit
// proj4 wie in bestand.js).
proj4.defs("EPSG:25832", "+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs");
const OST0 = 451000, NORD0 = 5744500;
const utm = (x, y) => [OST0 + x, NORD0 + y];
const P = (x, y) => proj4("EPSG:25832", "EPSG:4326", utm(x, y));
const vonLngLat = (p) => { const [o, n] = proj4("EPSG:4326", "EPSG:25832", p); return [o - OST0, n - NORD0]; };
const abstand = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const ecken = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];
const ringUtm = (...r) => ecken(...r).map(([x, y]) => utm(x, y));
const ringLL = (...r) => ecken(...r).map(([x, y]) => P(x, y));
const STAND = "2025-06-18", WINTER = "2026-03-05";
const flug = (datum, mehr = {}) => ({ datum, kacheln: [{ kachel: "451_5744", datum }], einheitlich: true, ...mehr });

// Ein Fund, wie flaechen.js ihn liefert (UTM-Meter): ein Rechteck.
const fund = (typ, x0, y0, x1, y1, mehr = {}) => ({ typ, ring: ringUtm(x0, y0, x1, y1), flaeche: (x1 - x0) * (y1 - y0), innen: utm((x0 + x1) / 2, (y0 + y1) / 2), sicherheit: 0.9, merkmale: [], ...mehr });
// Das Ergebnis von erkenneFlaechen aus einzelnen Funden.
const ergebnis = (funde, hinweise = []) => ({
  rasen: funde.filter((f) => f.typ === "rasen"),
  befestigt: funde.filter((f) => ["terrasse", "weg", "stellplatz"].includes(f.typ)),
  pools: funde.filter((f) => f.typ === "pool"),
  schwelle: { wert: 0.2, trennschaerfe: 0.9, gruenAnteil: 0.8, quelle: "ndvi", fest: false },
  hinweise,
  zeitMs: 1,
});
// Objekte des Plans, wie der Editor sie anlegt
let zaehler = 0;
const neu = () => "o" + ++zaehler;
const planFlaeche = (typ, x0, y0, x1, y1, mehr = {}) => ({ id: neu(), typ, art: "flaeche", coords: ringLL(x0, y0, x1, y1), ...mehr });
const planBaum = (x, y, radius) => ({ id: neu(), typ: "baum", art: "kreis", center: P(x, y), radius });
const planLinie = (typ, ...punkte) => ({ id: neu(), typ, art: "linie", coords: punkte.map(([x, y]) => P(x, y)) });
const restRasen = (...r) => ({ id: neu(), typ: "rasen", art: "flaeche", rest: true, multi: [[ringLL(...r)]] });
// Ein Kandidat (wie ausFlaechen ihn liefert) – direkt in Länge und Breite.
const kandidat = (typ, x0, y0, x1, y1, mehr = {}) => ({ quelle: "luftbild", sicherheit: 0.9, merkmale: [], objekt: { typ, art: "flaeche", coords: ringLL(x0, y0, x1, y1), herkunft: { quelle: "luftbild", stand: STAND } }, ort: P((x0 + x1) / 2, (y0 + y1) / 2), ...mehr });
// Derselbe Kandidat aus einem Winterbild (Flugdatum März) oder ohne
// Flugdatum – für die Regel „ein gezeichnetes Beet deckt Befestigtes ab“
// (B1, seit der Prüfung von C12 nur ohne Sommerbild).
const imWinter = (k) => ({ ...k, objekt: { ...k.objekt, herkunft: { quelle: "luftbild", stand: WINTER } } });
const ohneFlugdatum = (k) => ({ ...k, objekt: { ...k.objekt, herkunft: { quelle: "luftbild" } } });
// Ein Vorschlag (wie ordne ihn liefert) für die Texte.
const vorschlag = (typ, x0, y0, x1, y1, merkmale = [], mehr = {}) => ({ id: "vb-test", rang: 1, ...kandidat(typ, x0, y0, x1, y1, { merkmale }), ...mehr });

// -------------------------------------------------------------------------
// 1. Was der Baustein anbietet
// -------------------------------------------------------------------------
await teil("Teil 1 (Angebot)", async () => {
  const wieTeilA = ["ordne", "ladung", "runde", "gesamtzahl", "alsObjekt", "erledige", "entfallenDurch", "antwortZahlen", "titel", "titelTeile", "standAngabe", "begruendung", "etikett", "status", "bilanzZeile"];
  const werteWieTeilA = ["KNOEPFE", "LEISTE", "LAENGSTE_TEXTE", "STATUS_VORNE", "ANTWORTEN", "MERKMALE_JE_TYP"];
  pruefe("Gleiche Schnittstelle wie vorschlaege.js (Festlegung D): dieselben Namen für Ordnen, Runden, Antworten und Texte", wieTeilA.every((n) => typeof FV[n] === "function" && typeof V[n] === "function") && werteWieTeilA.every((n) => FV[n] && V[n]), wieTeilA.filter((n) => typeof FV[n] !== "function").join(", "));
  // (Seit der Prüfung dazu: ortVon, LADUNG_MAX und OFFEN_MAX wie in Teil A –
  // die Prüfung aus Schritt 2 braucht sie –, gebaeudeAusPlan und
  // zauberstabHinweis; seit C12 bekanntAusPlan, seit der Abnahme
  // schonEingezeichnet und gehoelzFuerAutos.)
  const funktionen = [...wieTeilA, "ausFlaechen", "neuerZustand", "vorpruefeTipp", "maskeDarueber", "zauberstabObjekte", "tippText", "hinweisNachSuche", "standKurz", "ortVon", "gebaeudeAusPlan", "zauberstabHinweis", "bekanntAusPlan", "schonEingezeichnet", "gehoelzFuerAutos"];
  const werte = [...werteWieTeilA, "STANDARD", "TEIL_NAME", "TYPEN_B", "FAMILIE", "MERKMALE_B", "LADUNG_MAX", "OFFEN_MAX"];
  pruefe("… und dazu genau diese (Bauplan 2.5): ausFlaechen, neuerZustand, vorpruefeTipp, maskeDarueber, zauberstabObjekte, tippText, hinweisNachSuche, standKurz, gebaeudeAusPlan, zauberstabHinweis, bekanntAusPlan (C12), schonEingezeichnet und gehoelzFuerAutos (Abnahme) – und wie in Teil A ortVon, LADUNG_MAX, OFFEN_MAX", funktionen.every((n) => typeof FV[n] === "function") && gleich(Object.keys(FV).sort(), [...funktionen, ...werte].sort()), Object.keys(FV).sort().join(", "));
  const S = FV.STANDARD;
  pruefe("STANDARD – die Entscheidungen der Nutzerin: F1 alleUebernehmenRasen true, F2 befestigtVorschlagen true, F4 teilBSommerbild false", S.alleUebernehmenRasen === true && S.befestigtVorschlagen === true && S.teilBSommerbild === false);
  pruefe("… sicherAbRasen 0,6 (wie SICHER_AB in Teil A), höchstens 60 je Garten, Ladung 10 (wie Teil A), bedeckt ab 0,5, einzeln höchstens 0,55 (Festlegung F); eingefroren", S.sicherAbRasen === 0.6 && S.sicherAbRasen === V.SICHER_AB && S.offenMax === 60 && S.ladungMax === 10 && S.ladungMax === V.LADUNG_MAX && S.bedecktMax === 0.5 && S.einzelnHoechstens === 0.55 && Object.isFrozen(S));
  pruefe("Typen von Teil B: Rasen, Terrasse, Weg, Stellplatz, Pool – je in einer Familie (Rasen · Befestigt · Pool)", gleich(FV.TYPEN_B, ["rasen", "terrasse", "weg", "stellplatz", "pool"]) && gleich(FV.FAMILIE, { rasen: "rasen", terrasse: "befestigt", weg: "befestigt", stellplatz: "befestigt", pool: "pool" }) && FV.TYPEN_B.every((t) => T.istBekannterTyp(t) && T.TYPEN[t].art === "flaeche"));
  pruefe("Merkmale von Teil B (Bauplan 2.5): winterbild, ohne-infrarot, gemischt, schatten, kies, unter-baum, geteilt – dazu am-haus und an-grenze aus Teil A", gleich(FV.MERKMALE_B, ["winterbild", "ohne-infrarot", "gemischt", "schatten", "kies", "unter-baum", "geteilt"]) && FV.MERKMALE_JE_TYP.terrasse.includes("am-haus") && FV.MERKMALE_JE_TYP.stellplatz.includes("an-grenze") && Object.values(FV.MERKMALE_JE_TYP).flat().every((m) => FV.MERKMALE_B.includes(m) || G.VORSCHLAG_MERKMALE.includes(m)));
  pruefe("… die Merkmale von flaechen.js kennt Teil B alle (schatten, unter-baum, kies, am-haus, an-grenze, geteilt)", ["schatten", "unter-baum", "kies", "am-haus", "an-grenze", "geteilt"].every((m) => Object.values(FV.MERKMALE_JE_TYP).flat().includes(m)));
  pruefe("Antworten wie in Teil A: stimmt, geaendert, gibt-es-nicht", gleich(FV.ANTWORTEN, ["stimmt", "geaendert", "gibt-es-nicht"]));
});

// -------------------------------------------------------------------------
// 2. ausFlaechen: Funde → Kandidaten
// -------------------------------------------------------------------------
await teil("Teil 2 (ausFlaechen)", async () => {
  const funde = [
    fund("rasen", 0, 0, 20, 10, { sicherheit: 0.92, merkmale: ["schatten"] }),
    fund("terrasse", 6, 14, 13, 17, { sicherheit: 0.7, merkmale: ["am-haus"] }),
    fund("weg", 13, 14.6, 30, 15.6, { sicherheit: 0.85 }),
    fund("stellplatz", 0, 12, 5, 20, { sicherheit: 0.85, merkmale: ["an-grenze"] }),
    fund("pool", 30, 24, 34, 28, { sicherheit: 0.95 }),
  ];
  const vorher = kopie(funde);
  const k = FV.ausFlaechen(ergebnis(funde), { flug: flug(STAND), mitInfrarot: true });
  pruefe("Sommer mit Infrarot: 5 Kandidaten (Rasen, Terrasse, Weg, Stellplatz, Pool) – Quelle „luftbild“, die Funde unverändert", k.length === 5 && gleich(k.map((x) => x.objekt.typ), ["rasen", "terrasse", "weg", "stellplatz", "pool"]) && k.every((x) => x.quelle === "luftbild") && gleich(funde, vorher), k.map((x) => x.objekt.typ).join(", "));
  const r = k[0];
  pruefe("… ein Kandidat: { quelle, sicherheit, merkmale, objekt: { typ, art: „flaeche“, coords, herkunft }, ort } – coords in Länge und Breite, geschlossen", gleich(Object.keys(r).sort(), ["merkmale", "objekt", "ort", "quelle", "sicherheit"]) && gleich(Object.keys(r.objekt).sort(), ["art", "coords", "herkunft", "typ"]) && r.objekt.art === "flaeche" && gleich(r.objekt.coords[0], r.objekt.coords[r.objekt.coords.length - 1]) && r.objekt.coords.every(([lng, lat]) => lng > 5 && lng < 10 && lat > 50 && lat < 53));
  pruefe("… die Ecken genau die des Funds (UTM → Länge/Breite mit nachLngLat aus messen.js, auf 1 mm zurück)", r.objekt.coords.every((p, i) => abstand(vonLngLat(p), ecken(0, 0, 20, 10)[i]) < 0.001));
  // (Seit der Prüfung ist der Ort ortVon(objekt) – derselbe Punkt, mit dem
  // die Prüfung aus Schritt 2 einen Vorschlag wiederfindet. Beim Rechteck
  // 20 × 10 m liegt er irgendwo auf seiner Mittellinie, 5 m vom Rand.)
  pruefe("… Herkunft { quelle: „luftbild“, stand: Flugdatum }; ort = ortVon(objekt): ein Punkt im Innern, möglichst weit vom Rand (nicht die Mitte der Ecken)", k.every((x) => gleich(x.objekt.herkunft, { quelle: "luftbild", stand: STAND }) && gleich(x.ort, FV.ortVon(x.objekt))) && Math.abs(vonLngLat(r.ort)[1] - 5) < 0.01 && vonLngLat(r.ort)[0] >= 5 - 0.01 && vonLngLat(r.ort)[0] <= 15 + 0.01, JSON.stringify(vonLngLat(r.ort)));
  pruefe("… Sicherheit und Merkmale wie gefunden (Sommer, mit Infrarot, ein Flug: kein Zusatz)", r.sicherheit === 0.92 && gleich(r.merkmale, ["schatten"]) && gleich(k[1].merkmale, ["am-haus"]) && gleich(k[3].merkmale, ["an-grenze"]) && gleich(k[4].merkmale, []) && k[4].sicherheit === 0.95);

  const w = FV.ausFlaechen(ergebnis(funde), { flug: flug(WINTER), mitInfrarot: true });
  const wr = w.find((x) => x.objekt.typ === "rasen");
  pruefe("Winterbild (Flugdatum 05.03.2026): Rasen mit „winterbild“ und Sicherheit höchstens 0,55 – Stand 2026-03-05", gleich(wr.merkmale, ["winterbild", "schatten"]) && wr.sicherheit === 0.55 && wr.objekt.herkunft.stand === WINTER, JSON.stringify([wr.merkmale, wr.sicherheit]));
  pruefe("… Befestigtes und Pool bleiben, wie sie sind (sie sind ohnehin einzeln zu prüfen)", w.filter((x) => x.objekt.typ !== "rasen").every((x, i) => x.sicherheit === k[i + 1].sicherheit && gleich(x.merkmale, k[i + 1].merkmale)));
  const rasenAm = (datum) => FV.ausFlaechen(ergebnis([fund("rasen", 0, 0, 10, 10)]), { flug: flug(datum), mitInfrarot: true })[0];
  pruefe("… Sommer ist Mai bis September: Mai und September ohne „winterbild“, April und Oktober mit", ["2025-05-01", "2025-09-30"].every((d) => !rasenAm(d).merkmale.includes("winterbild")) && ["2025-04-30", "2025-10-01"].every((d) => rasenAm(d).merkmale.includes("winterbild")));

  const ohne = FV.ausFlaechen(ergebnis(funde), { flug: flug(null), mitInfrarot: true });
  pruefe("Ohne Flugdatum: Herkunft OHNE Stand – genau { quelle: „luftbild“ } (nie das Datum der Höhen)", ohne.every((x) => gleich(x.objekt.herkunft, { quelle: "luftbild" })));
  pruefe("… der Rasen zählt wie ein Winterbild: „winterbild“, Sicherheit höchstens 0,55", gleich(ohne[0].merkmale, ["winterbild", "schatten"]) && ohne[0].sicherheit === 0.55);
  const mitStand = FV.ausFlaechen(ergebnis(funde), { flug: null, mitInfrarot: true, stand: "2024-06-29" });
  pruefe("… auch ohne „flug“ und mit einem Stand der Höhen als Option (stand: 2024-06-29): kein Stand – ausFlaechen kennt keinen Ersatz", mitStand.every((x) => gleich(x.objekt.herkunft, { quelle: "luftbild" })) && mitStand[0].merkmale.includes("winterbild"));
  const kaputt = FV.ausFlaechen(ergebnis([fund("rasen", 0, 0, 10, 10)]), { flug: flug("2025-02-30"), mitInfrarot: true })[0];
  pruefe("… ein Datum, das es nicht gibt (30.02.2025), gilt als unbekannt", gleich(kaputt.objekt.herkunft, { quelle: "luftbild" }) && kaputt.merkmale.includes("winterbild"));

  const ir = FV.ausFlaechen(ergebnis(funde, ["ohne-infrarot"]), { flug: flug(STAND), mitInfrarot: false });
  pruefe("Ohne Infrarot: Rasen mit „ohne-infrarot“ und höchstens 0,55; der Pool mit „ohne-infrarot“ (seine Begründung sagt sonst „ohne Infrarot – Wasser“)", gleich(ir[0].merkmale, ["ohne-infrarot", "schatten"]) && ir[0].sicherheit === 0.55 && gleich(ir[4].merkmale, ["ohne-infrarot"]) && ir[4].sicherheit === 0.95 && gleich(ir[1].merkmale, ["am-haus"]));
  const irHinweis = FV.ausFlaechen(ergebnis(funde, ["ohne-infrarot"]), { flug: flug(STAND) });
  const irOhneHinweis = FV.ausFlaechen(ergebnis(funde), { flug: flug(STAND) });
  pruefe("… ohne die Angabe mitInfrarot gilt der Hinweis „ohne-infrarot“ von erkenneFlaechen", gleich(irHinweis, ir) && gleich(irOhneHinweis, k));

  // Zwei Flüge: „gemischt“ bekommt seit der Prüfung nur ein Rasen, dessen
  // Fläche über Kacheln verschiedener Jahreszeit reicht (vorher jeder Rasen,
  // sobald irgendwo im Ausschnitt ein anderer Flug lag).
  const zweiFluege = { datum: STAND, kacheln: [{ kachel: "450_5744", datum: WINTER }, { kachel: "451_5744", datum: STAND }], einheitlich: false };
  const ueber = FV.ausFlaechen(ergebnis([fund("rasen", -5, 0, 15, 10, { merkmale: ["schatten"], sicherheit: 0.92 })]), { flug: zweiFluege, mitInfrarot: true })[0];
  pruefe("Zwei Flüge: ein Rasen ÜBER die Kachelgrenze (Winter- und Sommerflug) mit „gemischt“ und höchstens 0,55", gleich(ueber.merkmale, ["gemischt", "schatten"]) && ueber.sicherheit === 0.55, JSON.stringify([ueber.merkmale, ueber.sicherheit]));
  const zwei = FV.ausFlaechen(ergebnis(funde), { flug: zweiFluege, mitInfrarot: true });
  pruefe("… ein Rasen ganz in der Sommerkachel bleibt ohne „gemischt“ (er darf in Runde 1) – auch wenn der Rand des Ausschnitts in einem Winterflug liegt", gleich(zwei[0].merkmale, ["schatten"]) && zwei[0].sicherheit === 0.92, JSON.stringify([zwei[0].merkmale, zwei[0].sicherheit]));
  const zweiSommer = FV.ausFlaechen(ergebnis([fund("rasen", -5, 0, 15, 10)]), { flug: { datum: STAND, kacheln: [{ kachel: "450_5744", datum: "2025-06-19" }, { kachel: "451_5744", datum: STAND }], einheitlich: true }, mitInfrarot: true })[0];
  pruefe("… zwei Sommerflüge an verschiedenen Tagen (18. und 19.06.): kein „gemischt“", !zweiSommer.merkmale.includes("gemischt"));
  // Das Flugdatum je Fund: das der Kachel unter seinem Innenpunkt.
  const jeKachel = FV.ausFlaechen(ergebnis([fund("rasen", -12, 0, -2, 10), fund("rasen", 2, 0, 12, 10), fund("terrasse", -8, 12, -2, 16)]), { flug: zweiFluege, mitInfrarot: true });
  pruefe("… der Stand ist das Flugdatum der Luftbild-Kachel unter dem Innenpunkt: westlich von Ost 451000 Winter (dort „winterbild“), östlich Sommer – beide ganz in ihrer Kachel, also nicht „gemischt“", jeKachel[0].objekt.herkunft.stand === WINTER && gleich(jeKachel[0].merkmale, ["winterbild"]) && jeKachel[1].objekt.herkunft.stand === STAND && gleich(jeKachel[1].merkmale, []) && jeKachel[2].objekt.herkunft.stand === WINTER, JSON.stringify(jeKachel.map((x) => [x.objekt.herkunft.stand, x.merkmale])));
  const kachelOhneDatum = FV.ausFlaechen(ergebnis([fund("rasen", -12, 0, -2, 10)]), { flug: { datum: STAND, kacheln: [{ kachel: "450_5744", datum: null }, { kachel: "451_5744", datum: STAND }], einheitlich: true }, mitInfrarot: true })[0];
  pruefe("… fehlt das Flugdatum seiner Kachel, fehlt auch sein Stand (nicht das Datum der Nachbar-Kachel)", gleich(kachelOhneDatum.objekt.herkunft, { quelle: "luftbild" }) && kachelOhneDatum.merkmale.includes("winterbild"));

  const kaum = FV.ausFlaechen(ergebnis(funde, ["kaum-gruen"]), { flug: flug(WINTER), mitInfrarot: true });
  pruefe("Kaum Grün (Hinweis „kaum-gruen“): keine Terrassen, Wege und Stellplätze – Rasen und Pool bleiben", gleich(kaum.map((x) => x.objekt.typ), ["rasen", "pool"]));
  const nurRasen = FV.ausFlaechen(ergebnis(funde), { flug: flug(STAND), mitInfrarot: true, einstellungen: { befestigtVorschlagen: false } });
  pruefe("befestigtVorschlagen false (F2 abgeschaltet): nur Rasen – auch kein Pool", gleich(nurRasen.map((x) => x.objekt.typ), ["rasen"]));

  const fremd = FV.ausFlaechen(ergebnis([fund("rasen", 0, 0, 10, 10, { merkmale: ["am-haus", "kies", "unter-baum", "quatsch", "unter-baum"] }), fund("pool", 0, 0, 4, 4, { merkmale: ["kies", "geteilt"] }), fund("terrasse", 0, 0, 4, 4, { merkmale: ["schatten", "am-haus", "kies"] })]), { flug: flug(STAND), mitInfrarot: true });
  pruefe("Merkmale je Typ, jedes einmal, in fester Folge: am Rasen kein „am-haus“/„kies“, am Pool kein „kies“, an der Terrasse kein „schatten“", gleich(fremd[0].merkmale, ["unter-baum"]) && gleich(fremd[1].merkmale, ["am-haus", "kies"]) && gleich(fremd[2].merkmale, ["geteilt"]), JSON.stringify(fremd.map((x) => x.merkmale)));
  const muell = FV.ausFlaechen({ rasen: [null, { typ: "rasen" }, { typ: "rasen", ring: [[1, 2]] }, fund("beet", 0, 0, 5, 5)], befestigt: [fund("rasen", 0, 0, 5, 5), fund("haus", 0, 0, 5, 5)], pools: [fund("terrasse", 0, 0, 5, 5)] }, { flug: flug(STAND), mitInfrarot: true });
  pruefe("Unbrauchbares fällt still weg: ohne Ring, kaputter Ring, Beet, Haus, ein Typ in der falschen Liste", muell.length === 0, JSON.stringify(muell.map((x) => x.objekt.typ)));
  pruefe("… ein leeres oder fehlendes Ergebnis gibt keine Kandidaten", FV.ausFlaechen(null).length === 0 && FV.ausFlaechen({}, {}).length === 0 && FV.ausFlaechen(ergebnis([]), { flug: flug(STAND) }).length === 0);
  const ohneInnen = FV.ausFlaechen(ergebnis([{ ...fund("weg", 0, 0, 1, 10), innen: undefined }]), { flug: flug(STAND), mitInfrarot: true })[0];
  pruefe("… fehlt der Innenpunkt des Funds, wird er aus dem Ring bestimmt (mitten im Weg)", ohneInnen && etwa(vonLngLat(ohneInnen.ort)[0], 0.5, 0.05));
});

// -------------------------------------------------------------------------
// 3. ordne
// -------------------------------------------------------------------------
await teil("Teil 3 (ordne)", async () => {
  // 12 sichere Sommer-Rasen (verschieden sicher und groß), ein Winter-Rasen,
  // eine sehr sichere Terrasse und ein Pool, ein unsicherer Rasen.
  const kandidaten = [
    ...bis(1, 12).map((i) => kandidat("rasen", i * 3, 0, i * 3 + 2, 2 + (i % 4), { sicherheit: i % 2 ? 0.9 : 0.75 })),
    kandidat("rasen", 0, 50, 10, 60, { sicherheit: 0.55, merkmale: ["winterbild"] }),
    kandidat("terrasse", 0, 20, 6, 24, { sicherheit: 1, merkmale: ["am-haus"] }),
    kandidat("pool", 10, 20, 14, 24, { sicherheit: 0.99 }),
    kandidat("rasen", 20, 20, 30, 30, { sicherheit: 0.59 }),
  ];
  const vorher = kopie(kandidaten);
  const offen = FV.ordne(kandidaten, { objekte: [], erledigt: [] });
  pruefe("ordne: alle 16 Kandidaten, Nummern 1 bis 16, die Eingaben unverändert", offen.length === 16 && gleich(offen.map((v) => v.rang), bis(1, 16)) && gleich(kandidaten, vorher));
  pruefe("… je Vorschlag { id, rang, quelle „luftbild“, sicherheit, merkmale, ort, objekt } – Kennungen eindeutig, mit „vb-“ (nie eine aus Teil A)", offen.every((v) => gleich(Object.keys(v).sort(), ["id", "merkmale", "objekt", "ort", "quelle", "rang", "sicherheit"]) && v.quelle === "luftbild" && v.id.startsWith("vb-")) && new Set(offen.map((v) => v.id)).size === 16);
  const r1 = offen.filter((v) => FV.runde(v) === 1);
  pruefe("Runde 1: genau 10 sichere Sommer-Rasen (Nummern 1 bis 10) – die sichersten, bei gleicher Sicherheit die größeren", r1.length === 10 && gleich(r1.map((v) => v.rang), bis(1, 10)) && r1.every((v) => v.objekt.typ === "rasen" && v.sicherheit >= 0.6 && !v.merkmale.length) && r1.slice(0, 6).every((v) => v.sicherheit === 0.9) && r1.slice(6).every((v) => v.sicherheit === 0.75) && r1.slice(0, 6).every((v, i, a) => i === 0 || M.objektFlaeche(a[i - 1].objekt) >= M.objektFlaeche(v.objekt)), r1.map((v) => `${v.sicherheit}/${Math.round(M.objektFlaeche(v.objekt))}`).join(" "));
  const nachher = offen.slice(10);
  // (Einbau C8, Bauplan 8.6/11: In Runde 2 erst die Rasen-Stücke, dann
  // Terrassen, Wege, Stellplätze und Pools – vorher nur nach Sicherheit:
  // Terrasse 1, Pool 0,99, dann die Rasen.)
  pruefe("… danach (Runde 2) erst die übrigen Rasen nach Sicherheit – die zwei übrigen sicheren 0,75 (ab Nummer 11 nicht mehr Runde 1), der unsichere 0,59, der Winter-Rasen 0,55 –, dann Terrasse 1 und Pool 0,99", gleich(nachher.map((v) => [v.objekt.typ, v.sicherheit]), [["rasen", 0.75], ["rasen", 0.75], ["rasen", 0.59], ["rasen", 0.55], ["terrasse", 1], ["pool", 0.99]]) && nachher.every((v) => FV.runde(v) === 2), JSON.stringify(nachher.map((v) => [v.objekt.typ, v.sicherheit])));
  pruefe("Befestigtes und Pool nie in Runde 1 – auch mit Sicherheit 1 und Nummer 1 (eine feste Regel nach Typ, F2)", ["terrasse", "weg", "stellplatz", "pool"].every((typ) => FV.runde({ ...vorschlag(typ, 0, 0, 2, 2), sicherheit: 1, rang: 1 }) === 2) && FV.ordne([kandidat("terrasse", 0, 0, 2, 2, { sicherheit: 1 })]).every((v) => FV.runde(v) === 2));
  pruefe("… ein Rasen mit „winterbild“, „ohne-infrarot“ oder „gemischt“ nie in Runde 1 – auch mit Sicherheit 0,9; ordne setzt ihn auf höchstens 0,55 (Festlegung F)", ["winterbild", "ohne-infrarot", "gemischt"].every((m) => { const v = FV.ordne([kandidat("rasen", 0, 0, 5, 5, { sicherheit: 0.9, merkmale: [m] })])[0]; return v.sicherheit === 0.55 && FV.runde(v) === 2 && FV.runde({ ...v, sicherheit: 0.9 }) === 2; }));
  const ohneF1 = FV.ordne(kandidaten, { einstellungen: { alleUebernehmenRasen: false } });
  pruefe("alleUebernehmenRasen false (F1 abgeschaltet): kein Vorschlag in Runde 1, die Ladung ist Runde 2", ohneF1.every((v) => FV.runde(v, { alleUebernehmenRasen: false }) === 2) && FV.ladung(ohneF1, { alleUebernehmenRasen: false }).runde === 2);
  const viele = FV.ordne(bis(1, 80).map((i) => kandidat("terrasse", (i % 10) * 4, Math.floor(i / 10) * 4, (i % 10) * 4 + 2, Math.floor(i / 10) * 4 + 2, { sicherheit: 0.5 + i / 200 })));
  pruefe("Höchstens 60 je Garten: aus 80 Kandidaten die 60 sichersten, Nummern 1 bis 60", viele.length === 60 && viele[0].sicherheit === 0.9 && viele[59].sicherheit === 0.605 && gleich(viele.map((v) => v.rang), bis(1, 60)), `${viele.length}: ${viele[0].sicherheit} … ${viele[59].sicherheit}`);
  const gemischt = FV.ordne([kandidat("rasen", 0, 0, 5, 5, { sicherheit: 2, merkmale: ["kies", "geteilt", "kies"] }), { ...kandidat("pool", 0, 0, 3, 3), ort: undefined }, kandidat("beet", 0, 0, 3, 3), { quelle: "luftbild", objekt: { typ: "rasen", art: "kreis", center: P(1, 1), radius: 2 } }, null]);
  // (Seit dem Einbau C8 steht der Rasen in Runde 2 vor dem Pool.)
  pruefe("Unbrauchbare Kandidaten fallen weg (Beet, Kreis, null); Sicherheit außerhalb 0…1 gilt als 0,5; Merkmale je Typ; fehlt der Ort, ist er der Innenpunkt", gemischt.length === 2 && gemischt[0].objekt.typ === "rasen" && gemischt[0].sicherheit === 0.5 && gleich(gemischt[0].merkmale, ["geteilt"]) && gemischt[1].objekt.typ === "pool" && gemischt[1].sicherheit === 0.9 && abstand(vonLngLat(gemischt[1].ort), [1.5, 1.5]) < 0.01, JSON.stringify(gemischt.map((v) => [v.objekt.typ, v.sicherheit, v.merkmale])));
  // Die Folge in Runde 2 (Einbau C8, Bauplan 8.5 und 8.6/11): Im Frühjahr
  // tragen alle Rasen-Stücke die Sicherheit 0,55 (Festlegung F), das
  // Befestigte mehr. Zwei Rasen, je in Stücken (aneinanderstoßend), die
  // Größen durcheinander: Die Stücke eines Rasens kommen nacheinander, der
  // größere Rasen zuerst, darin das größere Stück zuerst – danach Weg,
  // Stellplatz, Terrasse und Pool nach Sicherheit.
  const k8 = (typ, x0, y0, x1, y1, sicherheit, merkmale = []) => kandidat(typ, x0, y0, x1, y1, { sicherheit, merkmale });
  const fruehjahr = FV.ordne([
    k8("terrasse", 0, 40, 6, 44, 0.85, ["am-haus"]),
    k8("rasen", 0, 0, 12, 10, 0.55, ["winterbild", "geteilt"]), // Rasen West, Stück 1 (120 m²)
    k8("weg", 30, 40, 31, 52, 0.7),
    k8("rasen", 40, 0, 47, 6, 0.55, ["winterbild", "geteilt"]), // Rasen Ost, Stück 1 (42 m²)
    k8("rasen", 12, 0, 20, 10, 0.55, ["winterbild", "geteilt"]), // Rasen West, Stück 2 (80 m²) – stößt an Stück 1
    k8("stellplatz", 60, 0, 65, 10, 0.8, ["an-grenze"]),
    k8("rasen", 47, 0, 51, 6, 0.55, ["winterbild", "geteilt"]), // Rasen Ost, Stück 2 (24 m²)
    k8("pool", 30, 20, 34, 24, 0.65),
    k8("rasen", 20.1, 0, 22, 10, 0.55, ["winterbild", "geteilt"]), // Rasen West, Stück 3 (19 m², 0,1 m daneben – ein Schnitt nach dem Vereinfachen)
  ], { objekte: [], erledigt: [] });
  const fl = (v) => Math.round(M.objektFlaeche(v.objekt));
  pruefe("Folge in Runde 2 (Frühjahrsbild): erst die Rasen-Stücke, die eines Rasens beieinander (West 120, 80, 19 m², dann Ost 42, 24 m²), danach Stellplatz 0,8 vor Weg 0,7 vor Pool 0,65 – und die Terrasse 0,85 zuerst unter dem Befestigten; alles einzeln (Runde 2), die Nummern 1 bis 9", gleich(fruehjahr.map((v) => `${v.objekt.typ}:${fl(v)}`), ["rasen:120", "rasen:80", "rasen:19", "rasen:42", "rasen:24", "terrasse:24", "stellplatz:50", "weg:12", "pool:16"]) && fruehjahr.every((v) => FV.runde(v) === 2) && gleich(fruehjahr.map((v) => v.rang), bis(1, 9)), fruehjahr.map((v) => `${v.rang} ${v.objekt.typ}:${fl(v)} (${v.sicherheit})`).join(" | "));
  // Ein Rasen, den ein Weg (0,6 m breit) von einem anderen trennt, ist ein
  // eigener: dort bleibt die Folge nach Sicherheit und Fläche der Rasen.
  const getrennt = FV.ordne([
    k8("rasen", 0, 0, 10, 10, 0.55, ["winterbild"]),
    k8("rasen", 10.6, 0, 13, 10, 0.55, ["winterbild"]),
    k8("rasen", 30, 0, 38, 10, 0.55, ["winterbild"]),
  ], { objekte: [], erledigt: [] });
  pruefe("… zwei Rasen, die ein 0,6 m breiter Weg trennt, sind zwei: die Rasen nach ihrer Fläche (100, 80, 24 m²)", gleich(getrennt.map(fl), [100, 80, 24]), getrennt.map(fl).join(" "));
  // Runde 1 bleibt, wie sie war (F1): nur die sicheren Rasen, vorn.
  const sommer = FV.ordne([
    kandidat("pool", 30, 20, 34, 24, { sicherheit: 0.95 }),
    kandidat("rasen", 0, 0, 12, 10, { sicherheit: 0.9, merkmale: ["geteilt"] }),
    kandidat("rasen", 12, 0, 20, 10, { sicherheit: 0.9, merkmale: ["geteilt"] }),
    kandidat("rasen", 40, 0, 41, 3, { sicherheit: 0.9 }),
    kandidat("rasen", 50, 0, 60, 10, { sicherheit: 0.5 }),
  ], { objekte: [], erledigt: [] });
  pruefe("… im Sommer bleibt Runde 1, wie sie war: die sicheren Rasen ab 4 m² vorn (120, 80 m²) – danach der zu kleine (3 m²) und der unsichere Rasen, dann der Pool", gleich(sommer.map((v) => `${v.objekt.typ}:${fl(v)}:R${FV.runde(v)}`), ["rasen:120:R1", "rasen:80:R1", "rasen:3:R2", "rasen:100:R2", "pool:16:R2"]), sommer.map((v) => `${v.objekt.typ}:${fl(v)}:R${FV.runde(v)}`).join(" "));
  const geteilt = FV.ordne(kandidaten);
  pruefe("… das Objekt eines Vorschlags ist eine Kopie (ändert man es, bleibt der Kandidat unverändert)", (() => { geteilt[0].objekt.coords[0][0] = 0; return gleich(kandidaten, vorher); })());

  // --- Schon im Plan: nach Rang ---
  const rasen = kandidat("rasen", 0, 0, 10, 10);
  const imPlan = (k, objekte) => FV.ordne([k], { objekte }).length === 0;
  pruefe("Schon im Plan: ein Rasen-Kandidat zu mehr als der Hälfte unter einer gezeichneten Terrasse entfällt – zu weniger als der Hälfte nicht", imPlan(rasen, [planFlaeche("terrasse", 0, 0, 10, 6)]) && !imPlan(rasen, [planFlaeche("terrasse", 0, 0, 10, 4)]));
  pruefe("… unter einem gezeichneten Rasen (gleicher Rang) oder einem Haus ebenso; unter Bäumen (Kreisen) und Linien nicht – unter einer Krone geht der Rasen weiter", imPlan(rasen, [planFlaeche("rasen", 0, 0, 10, 8)]) && imPlan(rasen, [planFlaeche("haus", -1, -1, 11, 11)]) && !imPlan(rasen, [planBaum(5, 5, 7)]) && !imPlan(rasen, [planLinie("hecke", [0, 5], [10, 5])]));
  pruefe("… zwei Flächen zusammen zählen (je 40 % unter Terrasse und Beet: entfällt)", imPlan(rasen, [planFlaeche("terrasse", 0, 0, 10, 4), planFlaeche("beet", 0, 4, 10, 8)]));
  const pool = kandidat("pool", 3, 3, 7, 7);
  pruefe("Pool in einer gezeichneten Terrasse bleibt ein Vorschlag (Pool Rang 3 über der Terrasse, Rang 2 – Bauplan 1.2/11); unter einem gezeichneten Pool entfällt er", !imPlan(pool, [planFlaeche("terrasse", 0, 0, 10, 10)]) && imPlan(pool, [planFlaeche("pool", 3, 3, 7, 7)]));
  // (C12: Vorher blieb eine Terrasse auch unter einem gezeichneten Beet –
  // seit dem Probegarten deckt ein Beet Befestigtes ab, nach der Prüfung nur
  // ohne Sommerbild; siehe die Prüfungen „C12“ gleich darunter.)
  pruefe("… eine Terrasse unter einem gezeichneten Rasen bleibt (sie liegt im Plan darüber), unter einem gezeichneten Pool entfällt sie – und (C12) unter einem gezeichneten Beet im Winterbild auch, im Sommerbild nicht", !imPlan(kandidat("terrasse", 0, 0, 4, 4), [planFlaeche("rasen", 0, 0, 4, 4)]) && imPlan(kandidat("terrasse", 0, 0, 4, 4), [planFlaeche("pool", 0, 0, 4, 4)]) && imPlan(imWinter(kandidat("terrasse", 0, 0, 4, 4)), [planFlaeche("beet", 0, 0, 4, 4)]) && !imPlan(kandidat("terrasse", 0, 0, 4, 4), [planFlaeche("beet", 0, 0, 4, 4)]));
  // --- C12 (Probegarten, Bauplan 8.10): Ein gezeichnetes Beet deckt
  // Terrasse, Weg und Stellplatz ab – kahle Beet-Erde sieht im Winter aus wie
  // Pflaster (dort lagen vier „Terrassen“ und „Wege“ zu 89–98 % im Beet).
  // Nach der Prüfung von C12 eingeschränkt: nur ohne Sommerbild (ein
  // bepflanztes Beet sieht nicht aus wie Pflaster – was dort befestigt
  // aussieht, ist eher ein echter Weg durchs Beet) und erst, wenn sie fast
  // ganz darin liegen (mehr als 80 %, bedecktMitBeetMax – das Beet liegt im
  // Plan unter dem Pflaster; ein Stück darüber gezeichnet nahm es vorher
  // einen schmalen Weg weg). Ein Pool im Beet bleibt, ein Rasen bleibt bei der
  // Regel nach Rang.
  const beet = planFlaeche("beet", 0, 0, 10, 2);
  pruefe("C12: ein Weg, eine Terrasse und ein Stellplatz, die zu 90 % in einem gezeichneten Beet liegen, entfallen im Winterbild (ordne) – ebenso ohne Flugdatum", imPlan(imWinter(kandidat("weg", 0, 0.2, 10, 2.2)), [beet]) && imPlan(imWinter(kandidat("terrasse", 0, 0.2, 4, 2.2)), [beet]) && imPlan(imWinter(kandidat("stellplatz", 0, 0.2, 10, 2.2)), [beet]) && imPlan(ohneFlugdatum(kandidat("weg", 0, 0.2, 10, 2.2)), [beet]));
  pruefe("C12 nach der Prüfung: … im Sommerbild bleiben sie – auch ganz im Beet (ein Weg durchs Beet)", !imPlan(kandidat("weg", 0, 0.2, 10, 2.2), [beet]) && !imPlan(kandidat("terrasse", 2, 0.2, 6, 1.8), [beet]) && !imPlan(kandidat("stellplatz", 0, 0.2, 10, 2.2), [beet]));
  pruefe("C12 nach der Prüfung: zu 70 % im Beet bleiben sie (erst fast ganz, über 80 %, entfallen sie – vorher schon über 50 %); Beet und gezeichneter Weg zusammen zu 90 % decken einen Weg ab, je 30 % (zusammen 60 %) nicht mehr; der Weg allein zu 30 % nicht, zu 60 % wie bisher schon", !imPlan(imWinter(kandidat("weg", 0, 0.6, 10, 2.6)), [beet]) && !imPlan(imWinter(kandidat("terrasse", 0, 0.6, 4, 2.6)), [beet]) && imPlan(imWinter(kandidat("weg", 0, 0.6, 10, 2.6)), [beet, planFlaeche("weg", 0, 2, 10, 2.4)]) && !imPlan(imWinter(kandidat("weg", 0, 1.4, 10, 3.4)), [beet, planFlaeche("weg", 0, 2.8, 10, 3.6)]) && !imPlan(imWinter(kandidat("weg", 0, 1.4, 10, 3.4)), [planFlaeche("weg", 0, 2.8, 10, 3.6)]) && imPlan(imWinter(kandidat("weg", 0, 1.4, 10, 3.4)), [planFlaeche("weg", 0, 2.2, 10, 3.6)]));
  pruefe("C12: ein Pool ganz in einem gezeichneten Beet bleibt ein Vorschlag (hellblau ohne Infrarot ist keine Erde) – im Winter wie im Sommer", !imPlan(imWinter(kandidat("pool", 2, 0.2, 6, 1.8)), [beet]) && !imPlan(imWinter(kandidat("pool", 0, 0, 10, 2)), [beet]) && !imPlan(kandidat("pool", 0, 0, 10, 2), [beet]));
  pruefe("C12: ein Rasen zu 30 % im Beet bleibt (bisherige Regel: erst über der Hälfte) – zu 60 % entfällt er wie bisher, im Winter wie im Sommer", !imPlan(kandidat("rasen", 0, 1.4, 10, 3.4), [beet]) && !imPlan(imWinter(kandidat("rasen", 0, 1.4, 10, 3.4)), [beet]) && imPlan(kandidat("rasen", 0, -0.8, 10, 1.2), [beet]) && imPlan(imWinter(kandidat("rasen", 0, -0.8, 10, 1.2)), [beet]));
  const rest = restRasen(-5, -5, 50, 50);
  const mitRest = FV.ordne([rasen, kandidat("rasen", 20, 20, 25, 25), kandidat("terrasse", 30, 30, 34, 34), pool], { objekte: [rest] });
  pruefe("Gibt es einen Rest-Rasen, entfallen alle Rasen-Kandidaten; Befestigtes und Pool bleiben – der Rest-Rasen zählt nicht als „schon im Plan“", gleich(mitRest.map((v) => v.objekt.typ).sort(), ["pool", "terrasse"]), mitRest.map((v) => v.objekt.typ).join(", "));

  // --- Ein voller Plan: Gegenprobe und Rechenzeit ---
  // 60 Flächen mit je 24 Ecken (wie übernommene Vorschläge), dazwischen und
  // darüber 120 Kandidaten. ordne verschneidet je Kandidat nur die Flächen,
  // deren Rechteck ihn berührt – die Gegenprobe verschneidet mit ALLEN
  // Flächen gleichen oder höheren Rangs (mehr als die Hälfte: entfällt) und
  // – bei Terrasse und Weg aus einem Winterbild, seit C12 und ihrer Prüfung –
  // mit ihnen und allen Beeten (mehr als 80 %: entfällt).
  const kreisig = (cx, cy, r, n = 24) => { const q = bis(0, n - 1).map((i) => P(cx + r * Math.cos((2 * Math.PI * i) / n), cy + r * Math.sin((2 * Math.PI * i) / n))); return [...q, q[0]]; };
  const planTypen = ["rasen", "terrasse", "beet", "weg", "pool", "haus"];
  const vollerPlan = bis(0, 59).map((i) => ({ id: "p" + i, typ: planTypen[i % 6], art: "flaeche", coords: kreisig((i % 10) * 9 + 4, Math.floor(i / 10) * 9 + 4, 3.5 + (i % 3)) }));
  // (Seit der Prüfung von C12 jeder zweite aus einem Winterbild – dort
  // zählen Beete für Terrasse und Weg mit.)
  const vieleKandidaten = bis(0, 119).map((i) => ({ ...kandidat(["rasen", "terrasse", "pool", "weg"][i % 4], 0, 0, 1, 1), objekt: { typ: ["rasen", "terrasse", "pool", "weg"][i % 4], art: "flaeche", coords: kreisig((i % 12) * 7.5 + 3, Math.floor(i / 12) * 6 + 3, 2.5), herkunft: { quelle: "luftbild", stand: Math.floor(i / 4) % 2 ? WINTER : STAND } }, ort: undefined }));
  // (Rechenzeit: das Schnellste aus 5 Läufen, siehe rechenzeit.mjs.)
  const { ms, ergebnis: voll } = bestzeit(() => FV.ordne(vieleKandidaten, { objekte: vollerPlan, einstellungen: { offenMax: 1000 } }), 5);
  const formFl = (form) => form.reduce((summe, v) => summe + M.polygonFlaeche(v), 0);
  const befestigt = (typ) => ["terrasse", "weg", "stellplatz"].includes(typ);
  const gegenprobe = vieleKandidaten.filter((k) => {
    const eigene = [[k.objekt.coords]];
    const anteil = (flaechen) => (flaechen.length ? formFl(polygonClipping.intersection(eigene, polygonClipping.union(...flaechen.map((o) => [o.coords])))) / formFl(eigene) : 0);
    const hoeher = vollerPlan.filter((o) => T.rangVon(o) >= T.rangVon(k.objekt));
    const beeteZaehlen = befestigt(k.objekt.typ) && k.objekt.herkunft.stand === WINTER;
    const mitBeeten = beeteZaehlen ? [...hoeher, ...vollerPlan.filter((o) => o.typ === "beet")] : hoeher;
    return !(anteil(hoeher) > 0.5 || anteil(mitBeeten) > 0.8);
  });
  const schluessel = (l) => l.map((x) => JSON.stringify(x.objekt.coords)).sort();
  pruefe(`Ein voller Plan (60 Flächen zu 24 Ecken, 120 Kandidaten): genau dieselben Kandidaten entfallen wie bei der Verschneidung mit allen Flächen (${vieleKandidaten.length - gegenprobe.length} entfallen)`, gleich(schluessel(voll), schluessel(gegenprobe)) && gegenprobe.length < vieleKandidaten.length && gegenprobe.length > 0, `${voll.length} / ${gegenprobe.length} bleiben`);
  pruefe(`… und das schnell genug fürs Handy: höchstens 300 ms in Node (gemessen ${Math.round(ms)} ms; am iPhone 2- bis 4-mal so lang)`, ms <= 300);

  // --- Schon beantwortet: per Innenpunkt und Familie ---
  const weg = kandidat("weg", 0, 0, 20, 1);
  const erledigt = (typ, x, y, antwort = "gibt-es-nicht", stand = STAND) => ({ typ, ort: P(x, y), antwort, ...(stand ? { stand } : {}) });
  const beantwortet = (k, eintraege) => FV.ordne([k], { erledigt: eintraege }).length === 0;
  pruefe("Schon beantwortet: Ein Eintrag derselben Familie, dessen Ort IN der Fläche liegt, hält den Kandidaten fern (verworfene Terrasse → kein Weg an derselben Stelle)", beantwortet(weg, [erledigt("terrasse", 15, 0.5)]) && beantwortet(weg, [erledigt("weg", 2, 0.5, "stimmt")]));
  pruefe("… ein Eintrag einer anderen Familie nicht (verworfener Rasen → der Weg kommt), ebenso einer außerhalb der Fläche (0,2 m daneben)", !beantwortet(weg, [erledigt("rasen", 15, 0.5)]) && !beantwortet(weg, [erledigt("pool", 15, 0.5)]) && !beantwortet(weg, [erledigt("weg", 15, 1.2)]));
  pruefe("… bei einer großen Fläche zählt der Ort irgendwo darin (nicht nur 1,5 m um die Mitte wie in Teil A)", beantwortet(kandidat("rasen", 0, 0, 30, 20), [erledigt("rasen", 28, 18)]));
  pruefe("Neueres Flugdatum: Verworfenes darf wieder kommen (Eintrag Juni 2025, Kandidat März 2026)", !beantwortet({ ...weg, objekt: { ...weg.objekt, herkunft: { quelle: "luftbild", stand: WINTER } } }, [erledigt("weg", 2, 0.5)]));
  pruefe("… fehlt eines der Daten, bleibt es beantwortet (Eintrag ohne Stand; Kandidat ohne Flugdatum)", beantwortet(weg, [erledigt("weg", 2, 0.5, "gibt-es-nicht", null)]) && beantwortet({ ...weg, objekt: { ...weg.objekt, herkunft: { quelle: "luftbild" } } }, [erledigt("weg", 2, 0.5)]));
  pruefe("… ordne kennt keinen Ersatz-Stand (die Option „stand“ wie in Teil A ändert nichts): ein Kandidat ohne Flugdatum bleibt ohne Stand", FV.ordne([{ ...weg, objekt: { ...weg.objekt, herkunft: { quelle: "luftbild" } } }], { stand: WINTER }).every((v) => gleich(v.objekt.herkunft, { quelle: "luftbild" })) && beantwortet({ ...weg, objekt: { ...weg.objekt, herkunft: { quelle: "luftbild" } } }, [erledigt("weg", 2, 0.5)]));
});

// -------------------------------------------------------------------------
// 4. Runden, Ladungen – auch nach dem Lesen mit gaerten.js
// -------------------------------------------------------------------------
await teil("Teil 4 (Runden und Ladungen)", async () => {
  const kandidaten = [
    ...bis(1, 3).map((i) => kandidat("rasen", i * 10, 0, i * 10 + 8, 8, { sicherheit: 0.9 })),
    // (ein Winter-Rasen: Merkmal „winterbild“ und das Flugdatum im März)
    { ...kandidat("rasen", 0, 40, 8, 48, { sicherheit: 0.55, merkmale: ["winterbild"] }), objekt: { ...kandidat("rasen", 0, 40, 8, 48).objekt, herkunft: { quelle: "luftbild", stand: WINTER } } },
    ...bis(1, 12).map((i) => kandidat("terrasse", i * 4, 20, i * 4 + 2, 22, { sicherheit: 0.8 })),
  ];
  const offen = FV.ordne(kandidaten);
  const l1 = FV.ladung(offen);
  const rang = (ids, liste = offen) => ids.map((id) => liste.find((v) => v.id === id).rang);
  pruefe("ladung: zuerst Runde 1 – die 3 sicheren Rasen (Nummern 1 bis 3)", l1.runde === 1 && gleich(rang(l1.ids), [1, 2, 3]) && FV.KNOEPFE.alle(l1.ids.length) === "Alle 3 übernehmen");
  let z = { ...FV.neuerZustand(STAND), offen };
  for (const id of l1.ids) z = FV.erledige(z, id, "stimmt");
  const l2 = FV.ladung(z.offen);
  pruefe("… danach Runde 2 in Zehnern der Nummern: 4 bis 10, dann 11 bis 16", l2.runde === 2 && gleich(rang(l2.ids), bis(4, 10)));
  for (const id of l2.ids) z = FV.erledige(z, id, "gibt-es-nicht");
  const l3 = FV.ladung(z.offen);
  pruefe("… und 11 bis 16; gesamtzahl bleibt die höchste Nummer (16), solange der letzte offen ist", l3.runde === 2 && gleich(rang(l3.ids), bis(11, 16)) && FV.gesamtzahl(z.offen) === 16 && FV.gesamtzahl(offen) === 16);
  pruefe("… nichts offen: { runde: null, ids: [] }, gesamtzahl 0", gleich(FV.ladung([]), { runde: null, ids: [] }) && FV.gesamtzahl([]) === 0 && gleich(FV.ladung(null), { runde: null, ids: [] }));
  const teilA = V.ordne(V.ausErkennung({ baeume: [{ mitte: utm(5, 5), spitze: utm(5, 5), radius: 3, hoehe: 7, imGrundstueck: 28, sicherheit: 0.9, merkmale: [] }], hecken: [], gartenhaeuser: [] }, { stand: STAND }), {});
  pruefe("ladung und gesamtzahl zählen nur Vorschläge von Teil B (Quelle „luftbild“) – ein Baum aus Teil A daneben ändert nichts", gleich(FV.ladung([...teilA, ...offen]), FV.ladung(offen)) && FV.gesamtzahl([...teilA, ...offen]) === 16 && FV.ladung(teilA).runde === null);

  // Lesen mit gaerten.js (so kommen die Vorschläge nach dem Neuladen zurück)
  const gelesen = G.bereinigeVorschlaege({ stand: STAND, offen, erledigt: [] });
  pruefe("Nach dem Lesen mit gaerten.js (bereinigeVorschlaege): alle 16 da – Kennung, Nummer, Quelle „luftbild“, Sicherheit, Ort und Objekt samt Herkunft (Flugdatum)", gelesen.offen.length === 16 && gelesen.offen.every((v, i) => v.id === offen[i].id && v.rang === offen[i].rang && v.quelle === "luftbild" && v.sicherheit === offen[i].sicherheit && gleich(v.ort, offen[i].ort) && gleich(v.objekt, offen[i].objekt)));
  pruefe("… Runden wie vorher: Runde 1 nur die 3 sicheren Sommer-Rasen; der Winter-Rasen bleibt einzeln (Sicherheit 0,55), Befestigtes ohnehin", gleich(gelesen.offen.map((v) => FV.runde(v)), offen.map((v) => FV.runde(v))) && gleich(FV.ladung(gelesen.offen), l1));
  // Seit dem Einbau C7 (Speicherformat 6) kennt gaerten.js die Merkmale von
  // Teil B: Sie bleiben beim Lesen – und mit ihnen die Begründung. (Vorher
  // fielen sie weg: Der Winter-Rasen blieb zwar einzeln – Sicherheit 0,55,
  // Festlegung F –, bekam aber die Begründung eines Sommer-Rasens; das stand
  // hier als „HINWEIS (offen)“.)
  const verloren = [...new Set(offen.flatMap((v) => v.merkmale).filter((m) => !G.VORSCHLAG_MERKMALE.includes(m)))];
  const winterVorher = offen.find((v) => v.sicherheit === 0.55);
  const winterGelesen = gelesen.offen.find((v) => v.sicherheit === 0.55);
  pruefe("… gaerten.js kennt alle Merkmale von Teil B (seit C7): keines fällt beim Lesen weg – jeder Vorschlag behält seine Merkmale und seine Begründung, auch der Winter-Rasen („winterbild“)", verloren.length === 0 && FV.MERKMALE_B.every((m) => G.VORSCHLAG_MERKMALE.includes(m)) && gelesen.offen.every((v, i) => gleich(v.merkmale, offen[i].merkmale) && FV.begruendung(v) === FV.begruendung(offen[i])) && !!winterGelesen && winterGelesen.merkmale.includes("winterbild") && FV.begruendung(winterGelesen) === FV.begruendung(winterVorher), verloren.join(", ") || (winterGelesen && FV.begruendung(winterGelesen)));
  pruefe("… „am-haus“ und „an-grenze“ (aus Teil A) kennt gaerten.js schon – sie bleiben", (() => { const g = G.bereinigeVorschlaege({ offen: FV.ordne([kandidat("terrasse", 0, 0, 4, 4, { merkmale: ["am-haus"] }), kandidat("stellplatz", 0, 10, 4, 16, { merkmale: ["an-grenze"] })]), erledigt: [] }); return gleich(g.offen.map((v) => [v.objekt.typ, v.merkmale]).sort(), [["stellplatz", ["an-grenze"]], ["terrasse", ["am-haus"]]]); })());
  const ohneStand = FV.ordne([{ ...kandidat("pool", 0, 0, 4, 4), objekt: { ...kandidat("pool", 0, 0, 4, 4).objekt, herkunft: { quelle: "luftbild" } } }]);
  const zz = FV.erledige({ ...FV.neuerZustand(null), offen: ohneStand }, ohneStand[0].id, "stimmt");
  const gz = G.bereinigeVorschlaege(zz);
  pruefe("… auch ein Zustand ohne Flugdatum (neuerZustand(null)) mit einem erledigten Eintrag ohne Stand übersteht das Lesen – ohne dass ein Stand dazukommt", !("stand" in gz) && gz.offen.length === 0 && gz.erledigt.length === 1 && gleich(gz.erledigt, zz.erledigt) && !("stand" in gz.erledigt[0]), JSON.stringify(gz));
});

// -------------------------------------------------------------------------
// 5. Objekte für den Plan
// -------------------------------------------------------------------------
await teil("Teil 5 (alsObjekt, zauberstabObjekte)", async () => {
  const offen = FV.ordne(["rasen", "terrasse", "weg", "stellplatz", "pool"].map((typ, i) => kandidat(typ, i * 6, 0, i * 6 + 4, 4)));
  const objekte = offen.map((v, i) => FV.alsObjekt(v, "neu" + i));
  pruefe("alsObjekt: das Objekt des Vorschlags mit Kennung – Typ, Fläche, Herkunft „luftbild“ mit Flugdatum, sonst nichts", objekte.every((o, i) => o.id === "neu" + i && gleich(Object.keys(o).sort(), ["art", "coords", "herkunft", "id", "typ"]) && gleich(o.herkunft, { quelle: "luftbild", stand: STAND }) && gleich(o.coords, offen[i].objekt.coords)));
  const gelesen = G.pruefeObjekte(objekte);
  pruefe("… pruefeObjekte (gaerten.js) nimmt alle fünf an – mit der Herkunft „luftbild“ samt Stand", gelesen.verworfen === 0 && gelesen.objekte.length === 5 && gelesen.objekte.every((o) => gleich(o.herkunft, { quelle: "luftbild", stand: STAND })));
  pruefe("… ohne Kennung bekommt es eine neue; ohne brauchbares Objekt: null", typeof FV.alsObjekt(offen[0]).id === "string" && FV.alsObjekt(offen[0]).id.length > 3 && FV.alsObjekt(null) === null);

  const form = { ringe: [ringUtm(0, 0, 4, 3), ringUtm(5, 0, 9, 3), [utm(0, 0), utm(1, 1), utm(0, 0)]], flaeche: 24, geteilt: true };
  const zo = FV.zauberstabObjekte(form, "terrasse", WINTER);
  pruefe("zauberstabObjekte: je brauchbarem Ring eine Fläche { typ, art, coords, herkunft: { quelle: „luftbild“, stand: Flugdatum } } – ohne Kennung (die gibt der Editor); ein Ring ohne drei Ecken fällt weg", zo.length === 2 && zo.every((o) => gleich(Object.keys(o).sort(), ["art", "coords", "herkunft", "typ"]) && o.typ === "terrasse" && gleich(o.herkunft, { quelle: "luftbild", stand: WINTER })) && etwa(M.objektFlaeche(zo[0]), 12, 0.001));
  const zg = G.pruefeObjekte(zo);
  pruefe("… pruefeObjekte nimmt beide an", zg.verworfen === 0 && zg.objekte.length === 2);
  pruefe("… ohne gültiges Flugdatum ohne Stand (null, „2025-13-01“, „gestern“) – nie das Datum der Höhen", [null, undefined, "2025-13-01", "gestern"].every((d) => FV.zauberstabObjekte(form, "rasen", d).every((o) => gleich(o.herkunft, { quelle: "luftbild" }))));
  pruefe("… für jeden Flächen-Typ (auch Beet, Haus, Gartenhaus); für Baum, Hecke oder Zaun ein Fehler im Programm (der Zauberstab umfährt nur Flächen)", ["beet", "haus", "gartenhaus", "rasen", "pool"].every((t) => FV.zauberstabObjekte(form, t, STAND).length === 2) && ["baum", "hecke", "zaun", "quatsch"].every((t) => wirft(() => FV.zauberstabObjekte(form, t, STAND))));
  // Schon eingezeichnet? (Fund F9 der Abnahme: Derselbe Tipp mit dem
  // Zauberstab legte denselben Stellplatz ein zweites Mal an.)
  const neuStueck = kandidat("stellplatz", 0, 0, 10, 10).objekt;
  const da = (...plan) => FV.schonEingezeichnet(neuStueck, plan);
  pruefe("schonEingezeichnet: dieselbe Fläche desselben Typs, eine größere oder mehrere zusammen (über 90 %) – ja", da(planFlaeche("stellplatz", 0, 0, 10, 10)) && da(planFlaeche("stellplatz", -5, -5, 30, 30)) && da(planFlaeche("stellplatz", 0, 0, 10, 9.2)) && da(planFlaeche("stellplatz", 0, 0, 5, 10), planFlaeche("stellplatz", 5, 0, 10, 10)));
  pruefe("… nur zu 88 % bedeckt, daneben oder im leeren Plan – nein", !da(planFlaeche("stellplatz", 0, 0, 10, 8.8)) && !da(planFlaeche("stellplatz", 10, 0, 20, 10)) && !da() && !FV.schonEingezeichnet(neuStueck, null));
  const neuRasen = kandidat("rasen", 0, 0, 10, 10).objekt;
  pruefe("… nur derselbe Typ zählt: ein Stellplatz unter einem Haus, ein Rasen unter einem Beet oder im Rest-Rasen gehen weiter", !da(planFlaeche("haus", 0, 0, 10, 10)) && !da(planFlaeche("weg", 0, 0, 10, 10)) && !FV.schonEingezeichnet(neuRasen, [planFlaeche("beet", 0, 0, 10, 10)]) && !FV.schonEingezeichnet(neuRasen, [restRasen(-5, -5, 20, 20)]) && FV.schonEingezeichnet(neuRasen, [planFlaeche("rasen", 0, 0, 10, 10)]));
  pruefe("… ohne Form keine Objekte", FV.zauberstabObjekte(null, "rasen", STAND).length === 0 && FV.zauberstabObjekte({ ringe: [] }, "rasen", STAND).length === 0);
});

// -------------------------------------------------------------------------
// 6. Antworten: erledige, neuerZustand, entfallenDurch
// -------------------------------------------------------------------------
await teil("Teil 6 (Antworten)", async () => {
  const offen = FV.ordne([kandidat("rasen", 0, 0, 10, 10), kandidat("terrasse", 12, 0, 16, 4), kandidat("pool", 20, 0, 24, 4), kandidat("weg", 0, 20, 20, 21)]);
  const von = (typ) => offen.find((v) => v.objekt.typ === typ);
  const z0 = { ...FV.neuerZustand(STAND), offen };
  pruefe("neuerZustand: { stand: Flugdatum, offen: [], erledigt: [] } – ohne Flugdatum ohne stand", gleich(FV.neuerZustand(STAND), { offen: [], erledigt: [], stand: STAND }) && gleich(FV.neuerZustand(null), { offen: [], erledigt: [] }) && gleich(FV.neuerZustand("2025-02-30"), { offen: [], erledigt: [] }));
  const z1 = FV.erledige(z0, von("terrasse").id, "gibt-es-nicht");
  pruefe("erledige: der Vorschlag verschwindet aus „offen“ und steht unter „erledigt“ mit { typ, ort (sein Innenpunkt), antwort, stand (Flugdatum) } – der alte Zustand bleibt", z1.offen.length === 3 && !z1.offen.includes(von("terrasse")) && gleich(z1.erledigt, [{ typ: "terrasse", ort: von("terrasse").ort, antwort: "gibt-es-nicht", stand: STAND }]) && z0.offen.length === 4 && gleich(z0.erledigt, []), JSON.stringify(z1.erledigt));
  const ohneDatum = FV.ordne([{ ...kandidat("weg", 0, 0, 10, 1), objekt: { ...kandidat("weg", 0, 0, 10, 1).objekt, herkunft: { quelle: "luftbild" } } }]);
  const z2 = FV.erledige({ stand: "2024-06-29", offen: ohneDatum, erledigt: [] }, ohneDatum[0].id, "stimmt");
  pruefe("… ohne Flugdatum am Vorschlag kein Stand im Eintrag – auch wenn der Zustand einen Stand hat (kein Ersatz, nie das Datum der Höhen)", gleich(z2.erledigt, [{ typ: "weg", ort: ohneDatum[0].ort, antwort: "stimmt" }]));
  const ohneOrt = FV.erledige({ offen: [{ ...von("weg"), ort: undefined }], erledigt: [] }, von("weg").id, "geaendert");
  pruefe("… fehlt der Ort, ist er der Innenpunkt der Fläche (mitten im Weg, nicht daneben)", ohneOrt.erledigt.length === 1 && etwa(vonLngLat(ohneOrt.erledigt[0].ort)[1], 20.5, 0.05));
  pruefe("… eine unbekannte Antwort ist ein Fehler im Programm; eine unbekannte Kennung lässt den Zustand, wie er ist", wirft(() => FV.erledige(z0, offen[0].id, "vielleicht")) && FV.erledige(z0, "gibt-es-nicht", "stimmt") === z0);
  const viele = bis(1, 1005).reduce((z, i) => FV.erledige({ ...z, offen: [{ ...offen[0], id: "x" + i }] }, "x" + i, "stimmt"), { offen: [], erledigt: [] });
  pruefe("… unter „erledigt“ höchstens 1.000 Einträge, die neuesten", viele.erledigt.length === 1000);
  pruefe("antwortZahlen wie in Teil A: übernommen (Stimmt, Ändern) und verworfen", gleich(FV.antwortZahlen([{ antwort: "stimmt" }, { antwort: "geaendert" }, { antwort: "gibt-es-nicht" }]), { uebernommen: 2, verworfen: 1 }));

  // entfallenDurch
  const e1 = FV.entfallenDurch(offen, [planFlaeche("terrasse", 0, 0, 10, 8)]);
  pruefe("entfallenDurch: eine von Hand gezeichnete Terrasse über dem Rasen-Vorschlag lässt ihn entfallen – die anderen behalten Kennung und Nummer", gleich(e1, offen.filter((v) => v !== von("rasen"))) && e1.every((v) => offen.includes(v)));
  pruefe("… ein von Hand gezeichneter Pool-Rand (Terrasse rund um den Pool-Vorschlag) lässt den Pool stehen", FV.entfallenDurch(offen, [planFlaeche("terrasse", 18, -2, 26, 6)]).some((v) => v.objekt.typ === "pool"));
  const e2 = FV.entfallenDurch(offen, [restRasen(-5, -5, 50, 50)]);
  pruefe("… „Restfläche als Rasen“ (der neue Rest-Rasen): alle Rasen-Vorschläge entfallen, Befestigtes und Pool bleiben", gleich(e2, offen.filter((v) => v.objekt.typ !== "rasen")) && e2.length === 3);
  pruefe("… ohne Objekte oder mit Bäumen und Linien: nichts entfällt", gleich(FV.entfallenDurch(offen, []), offen) && gleich(FV.entfallenDurch(offen, null), offen) && gleich(FV.entfallenDurch(offen, [planBaum(5, 5, 8), planLinie("zaun", [0, 5], [10, 5])]), offen));
  // C12 (Probegarten): Ein von Hand gezeichnetes Beet deckt Terrasse, Weg und
  // Stellplatz ab – dieselbe Regel wie bei ordne (seit der Prüfung: nur aus
  // einem Winterbild und erst fast ganz darin).
  const imBeet = FV.ordne([imWinter(kandidat("weg", 0, 30.2, 10, 32.2)), imWinter(kandidat("terrasse", 12, 30.2, 16, 32.2)), imWinter(kandidat("stellplatz", 20, 30.2, 30, 32.2)), imWinter(kandidat("pool", 32, 30.2, 36, 31.8)), imWinter(kandidat("rasen", 0, 31.4, 10, 33.4))]);
  const e3 = FV.entfallenDurch(imBeet, [planFlaeche("beet", 0, 30, 40, 32)]);
  pruefe("C12: entfallenDurch – ein von Hand gezeichnetes Beet über einem Weg-, einem Terrassen- und einem Stellplatz-Vorschlag aus dem Winterbild (je 90 % darin) lässt sie entfallen; der Pool darin und der Rasen (30 % darin) bleiben, mit Kennung und Nummer", imBeet.length === 5 && gleich(e3.map((v) => v.objekt.typ).sort(), ["pool", "rasen"]) && e3.every((v) => imBeet.includes(v)), e3.map((v) => v.objekt.typ).join(", "));
  // Nach der Prüfung von C12: Ein Weg-Vorschlag aus dem Sommerbild bleibt, auch
  // wenn die Nutzerin danach ein Beet um ihn herum zeichnet (ein Weg durchs
  // Beet – vorher verschwand er ohne Antwort); ebenso ein 1 m breiter Weg aus
  // dem Winterbild, über den sie ein Beet 0,6 m weit zeichnet (60 % darin –
  // vorher ab 50 %).
  const spaeter = FV.ordne([kandidat("weg", 0, 40.2, 10, 41.2), imWinter(kandidat("weg", 12, 40.2, 22, 41.2))]);
  const e4 = FV.entfallenDurch(spaeter, [planFlaeche("beet", 0, 38, 10, 43), planFlaeche("beet", 12, 40.6, 22, 43)]);
  pruefe("C12 nach der Prüfung: entfallenDurch – ein Weg-Vorschlag aus dem Sommerbild in einem danach gezeichneten Beet bleibt, ein Weg aus dem Winterbild mit einem Beet 0,6 m darüber (60 %) ebenso", spaeter.length === 2 && gleich(e4, spaeter), `${e4.length} von ${spaeter.length} bleiben`);
});

// -------------------------------------------------------------------------
// 7. Texte
// -------------------------------------------------------------------------
await teil("Teil 7 (Texte)", async () => {
  const t = (x) => { alleTexte.push(x); return x; };
  // Titel und Rundung
  const titelVon = (typ, b, h) => t(FV.titel(vorschlag(typ, 0, 0, b, h)));
  pruefe("Titel: „Rasen, rund 120 m²“ · „Terrasse, rund 18 m²“ · „Stellplatz, rund 30 m²“ · „Pool, rund 24 m²“ · „Weg, rund 9 m lang“", titelVon("rasen", 12, 10) === "Rasen, rund 120 m²" && titelVon("terrasse", 6, 3) === "Terrasse, rund 18 m²" && titelVon("stellplatz", 5, 6) === "Stellplatz, rund 30 m²" && titelVon("pool", 6, 4) === "Pool, rund 24 m²" && titelVon("weg", 9, 1) === "Weg, rund 9 m lang");
  pruefe("… ab 10 m² ganze m² mit Tausenderpunkt wie das Etikett („rund 1.234 m²“), darunter auf 0,5 m² („rund 4,5 m²“, „rund 9,5 m²“), nie „0 m²“", titelVon("rasen", 1234, 1) === "Rasen, rund 1.234 m²" && titelVon("rasen", 3, 1.5) === "Rasen, rund 4,5 m²" && titelVon("rasen", 3.8, 2.5) === "Rasen, rund 9,5 m²" && titelVon("rasen", 2, 2.2) === "Rasen, rund 4,5 m²" && titelVon("pool", 0.3, 0.3) === "Pool, rund 0,5 m²");
  pruefe("… Weg: die Länge aus Fläche und Umfang (ab 10 m ganze Meter, darunter auf 0,5 m; auch ein L-Weg)", titelVon("weg", 9.3, 1) === "Weg, rund 9,5 m lang" && titelVon("weg", 23.4, 1.2) === "Weg, rund 23 m lang" && t(FV.titel({ ...vorschlag("weg", 0, 0, 1, 1), objekt: { ...vorschlag("weg", 0, 0, 1, 1).objekt, coords: [P(0, 0), P(9, 0), P(9, 8), P(8, 8), P(8, 1), P(0, 1), P(0, 0)] } })) === "Weg, rund 16 m lang");
  pruefe("titelTeile: der Typ für sich (fett gesetzt) und der Rest; ohne Objekt leer", gleich(FV.titelTeile(vorschlag("rasen", 0, 0, 12, 10)), { typ: "Rasen", rest: ", rund 120 m²" }) && gleich(FV.titelTeile(vorschlag("weg", 0, 0, 9, 1)), { typ: "Weg", rest: ", rund 9 m lang" }) && gleich(FV.titelTeile(null), { typ: "", rest: "" }) && FV.titel({}) === "");
  // Die Zahl passt zum Etikett nach „Stimmt“ (editor.js: Math.round(Fläche).toLocaleString("de-DE") + " m²", Fläche aus messen.js)
  const etikettZahl = (o) => Math.round(M.objektFlaeche(o)).toLocaleString("de-DE") + " m²";
  const proben = bis(1, 60).map((i) => vorschlag("rasen", i * 0.37, i * 0.11, i * 0.37 + 3 + i * 0.913, i * 0.11 + 4 + i * 1.71));
  pruefe("… die Fläche im Titel ist die des Etiketts nach „Stimmt“ (60 schiefe Rechtecke von 15 bis 7.400 m², gemessen wie messen.js)", proben.every((v) => FV.titel(v) === `Rasen, rund ${etikettZahl(FV.alsObjekt(v, "x"))}`), proben.filter((v) => FV.titel(v) !== `Rasen, rund ${etikettZahl(FV.alsObjekt(v, "x"))}`).map(FV.titel).slice(0, 3).join(" | "));
  pruefe("standAngabe: „Stand März 2026“ (Flugdatum); ohne Flugdatum leer", t(FV.standAngabe(vorschlag("rasen", 0, 0, 5, 5, [], { objekt: { ...vorschlag("rasen", 0, 0, 5, 5).objekt, herkunft: { quelle: "luftbild", stand: WINTER } } }))) === "Stand März 2026" && FV.standAngabe(vorschlag("rasen", 0, 0, 5, 5)) === "Stand Juni 2025" && FV.standAngabe({ objekt: { herkunft: { quelle: "luftbild" } } }) === "" && FV.standAngabe(null) === "");

  // Begründungen
  const b = (typ, merkmale = [], geo = [0, 0, 6, 3], herkunft) => t(FV.begruendung({ ...vorschlag(typ, ...geo, merkmale), ...(herkunft ? { objekt: { ...vorschlag(typ, ...geo).objekt, herkunft } } : {}) }));
  pruefe("Begründung Rasen: „Grün im Infrarotbild und flach. Auch Wiese oder flaches Beet möglich.“", b("rasen") === "Grün im Infrarotbild und flach. Auch Wiese oder flaches Beet möglich.");
  pruefe("… ohne-infrarot: „Grün im Farbbild und flach – ohne Infrarot, bitte genau prüfen.“", b("rasen", ["ohne-infrarot"]) === "Grün im Farbbild und flach – ohne Infrarot, bitte genau prüfen.");
  pruefe("… winterbild: „Im Winterbild schwächer grün – Rand und Fläche bitte prüfen.“", b("rasen", ["winterbild"], undefined, { quelle: "luftbild", stand: WINTER }) === "Im Winterbild schwächer grün – Rand und Fläche bitte prüfen.");
  pruefe("… winterbild OHNE Flugdatum (es fehlt): ehrlich „Grün und flach – das Flugdatum ist unbekannt, Rand und Fläche bitte prüfen.“", b("rasen", ["winterbild"], undefined, { quelle: "luftbild" }) === "Grün und flach – das Flugdatum ist unbekannt, Rand und Fläche bitte prüfen.");
  // (Prüfung: Im April und Oktober sagt die Luftbild-Zeile nichts zum Laub –
  // dann heißt es auch hier nicht „Winterbild“.)
  // (C11: Im April ist der Rasen nicht schwächer grün – aber unter den
  // kahlen Bäumen fehlt er oft, weil das Höhenmodell vom Sommer ist.)
  // (Nach der Prüfung von C11: „Rand und Fläche“ bleibt – im Block lagen 11
  // von 97 Punkten in Rasen-Vorschlägen nicht auf Rasen; der Oktober ist
  // nicht gemessen und behält den Satz von vorher.)
  pruefe("… winterbild im April: „Nicht aus dem Sommer – unter Bäumen kann Rasen fehlen, Rand und Fläche bitte prüfen.“; im Oktober „Nicht aus dem Sommer – schwächer grün, Rand und Fläche bitte prüfen.“ (November bis März: „Im Winterbild …“)", ["2026-04-01", "2026-04-20"].every((d) => b("rasen", ["winterbild"], undefined, { quelle: "luftbild", stand: d }) === "Nicht aus dem Sommer – unter Bäumen kann Rasen fehlen, Rand und Fläche bitte prüfen.") && ["2026-10-05", "2025-10-31"].every((d) => b("rasen", ["winterbild"], undefined, { quelle: "luftbild", stand: d }) === "Nicht aus dem Sommer – schwächer grün, Rand und Fläche bitte prüfen.") && ["2026-03-31", "2025-11-01", "2026-01-15"].every((d) => b("rasen", ["winterbild"], undefined, { quelle: "luftbild", stand: d }).startsWith("Im Winterbild")));
  // Nach der Prüfung von C11: Im April trug jeder Rasen „winterbild“ – dass
  // er nur ein Teil einer größeren Fläche war, ging unter. Jetzt steht es im
  // Satz (auch bei „ohne-infrarot“ und „gemischt“).
  const teil_ = (m, stand) => b("rasen", [...m, "geteilt"], undefined, stand === undefined ? undefined : { quelle: "luftbild", ...(stand ? { stand } : {}) });
  pruefe("… winterbild und geteilt: „Teil einer größeren Rasenfläche, nicht aus dem Sommer – unter Bäumen kann Rasen fehlen, bitte prüfen.“ (April), „…, im Winterbild schwächer grün – Rand und Fläche bitte prüfen.“ (März), „…, nicht aus dem Sommer – Rand und Fläche bitte prüfen.“ (Oktober), „… – das Flugdatum ist unbekannt, Rand und Fläche bitte prüfen.“",
    teil_(["winterbild"], "2026-04-07") === "Teil einer größeren Rasenfläche, nicht aus dem Sommer – unter Bäumen kann Rasen fehlen, bitte prüfen." &&
    teil_(["winterbild"], WINTER) === "Teil einer größeren Rasenfläche, im Winterbild schwächer grün – Rand und Fläche bitte prüfen." &&
    teil_(["winterbild"], "2025-10-05") === "Teil einer größeren Rasenfläche, nicht aus dem Sommer – Rand und Fläche bitte prüfen." &&
    teil_(["winterbild"], null) === "Teil einer größeren Rasenfläche – das Flugdatum ist unbekannt, Rand und Fläche bitte prüfen.");
  pruefe("… ohne-infrarot und geteilt: „Teil einer größeren Rasenfläche, grün im Farbbild – ohne Infrarot, bitte genau prüfen.“; gemischt und geteilt: „Teil einer größeren Rasenfläche – das Luftbild stammt hier aus zwei Flügen, bitte genau prüfen.“",
    teil_(["ohne-infrarot"]) === "Teil einer größeren Rasenfläche, grün im Farbbild – ohne Infrarot, bitte genau prüfen." && teil_(["gemischt"]) === "Teil einer größeren Rasenfläche – das Luftbild stammt hier aus zwei Flügen, bitte genau prüfen.");
  pruefe("… gemischt: „Das Luftbild stammt hier aus zwei Flügen – bitte genau prüfen.“", b("rasen", ["gemischt"]) === "Das Luftbild stammt hier aus zwei Flügen – bitte genau prüfen.");
  pruefe("… schatten: „Grün und flach, zum Teil im Schatten – der Rand kann abweichen.“", b("rasen", ["schatten"]) === "Grün und flach, zum Teil im Schatten – der Rand kann abweichen.");
  pruefe("… unter-baum: „Grün und flach, unter den Bäumen angenommen. Auch Beet möglich.“", b("rasen", ["unter-baum"]) === "Grün und flach, unter den Bäumen angenommen. Auch Beet möglich.");
  pruefe("… geteilt: „Teil einer größeren Rasenfläche – geteilt, damit sie gut zu bearbeiten ist.“", b("rasen", ["geteilt"]) === "Teil einer größeren Rasenfläche – geteilt, damit sie gut zu bearbeiten ist.");
  // flaechen.js bestimmt „schatten“ und „unter-baum“ für die ganze Fläche,
  // bevor sie geteilt wird – ein Teil ganz in der Sonne erbt „schatten“.
  pruefe("… ein geteiltes Teil spricht von der größeren Fläche: „Teil einer größeren Rasenfläche, zum Teil im Schatten – …“ / „…, zum Teil unter Bäumen angenommen. Auch Beet möglich.“", b("rasen", ["schatten", "geteilt"]) === "Teil einer größeren Rasenfläche, zum Teil im Schatten – der Rand kann abweichen." && b("rasen", ["unter-baum", "geteilt"]) === "Teil einer größeren Rasenfläche, zum Teil unter Bäumen angenommen. Auch Beet möglich.");
  pruefe("… mehrere Merkmale: es zählt das erste in der Folge ohne-infrarot, winterbild, gemischt, schatten, kies, unter-baum, geteilt („geteilt“ steht bei den ersten drei mit im Satz)", b("rasen", ["unter-baum", "schatten", "gemischt", "winterbild", "ohne-infrarot"]).startsWith("Grün im Farbbild") && b("rasen", ["geteilt", "unter-baum", "schatten", "gemischt", "winterbild", "ohne-infrarot"]).startsWith("Teil einer größeren Rasenfläche, grün im Farbbild") && b("rasen", ["gemischt", "winterbild"], undefined, { quelle: "luftbild", stand: WINTER }).startsWith("Im Winterbild") && b("rasen", ["geteilt", "gemischt", "winterbild"], undefined, { quelle: "luftbild", stand: WINTER }).startsWith("Teil einer größeren Rasenfläche, im Winterbild") && b("rasen", ["unter-baum", "gemischt"]).startsWith("Das Luftbild stammt") && b("rasen", ["geteilt", "unter-baum", "gemischt"]).startsWith("Teil einer größeren Rasenfläche – das Luftbild stammt") && b("rasen", ["unter-baum", "schatten"]).includes("im Schatten"));
  pruefe("Begründung Terrasse: „Nicht grün und flach, am Haus. Auch Kies, kahle Erde oder Schatten möglich.“ (ohne „am-haus“ ohne „, am Haus“)", b("terrasse", ["am-haus"]) === "Nicht grün und flach, am Haus. Auch Kies, kahle Erde oder Schatten möglich." && b("terrasse") === "Nicht grün und flach. Auch Kies, kahle Erde oder Schatten möglich.");
  pruefe("… kies: „Hell wie Kies – auch ein Kiesbeet möglich.“ (am Haus: „Hell wie Kies, am Haus – …“); geteilt: „Teil einer größeren befestigten Fläche – …“", b("terrasse", ["kies"]) === "Hell wie Kies – auch ein Kiesbeet möglich." && b("terrasse", ["am-haus", "kies"]) === "Hell wie Kies, am Haus – auch ein Kiesbeet möglich." && b("terrasse", ["geteilt"]) === "Teil einer größeren befestigten Fläche – geteilt, damit sie gut zu bearbeiten ist." && b("terrasse", ["geteilt", "kies"]).startsWith("Hell wie Kies"));
  pruefe("Begründung Weg: „Rund 1 m breit, nicht grün und flach. Auch Beeteinfassung oder Kies möglich.“ (Breite aus Fläche und Umfang, auf 0,5 m)", b("weg", [], [0, 0, 12, 1]) === "Rund 1 m breit, nicht grün und flach. Auch Beeteinfassung oder Kies möglich." && b("weg", [], [0, 0, 12, 1.4]).startsWith("Rund 1,5 m breit,") && b("weg", [], [0, 0, 12, 1.8]).startsWith("Rund 2 m breit,"));
  // (Nach der Prüfung von C11: unter 1 m auf 0,1 m und nie schmaler als der
  // schmalste Weg, den flaechen.js kennt – vorher hieß ein 0,6 m breiter Weg
  // „Rund 0,5 m breit“.)
  pruefe("… unter 1 m auf 0,1 m, nie schmaler als 0,6 m (der schmalste Weg in flaechen.js; 0,2 m: „Rund 0,6 m breit“, 0,7 m: „Rund 0,7 m breit“); kies: „Rund 1 m breit, hell wie Kies – auch Kiesstreifen oder Beeteinfassung möglich.“; geteilt: „Teil eines längeren Wegs – …“", b("weg", [], [0, 0, 12, 0.2]).startsWith("Rund 0,6 m breit,") && b("weg", [], [0, 0, 12, 0.6]).startsWith("Rund 0,6 m breit,") && b("weg", [], [0, 0, 12, 0.7]).startsWith("Rund 0,7 m breit,") && b("weg", [], [0, 0, 12, 0.97]).startsWith("Rund 1 m breit,") && b("weg", ["kies"], [0, 0, 12, 1]) === "Rund 1 m breit, hell wie Kies – auch Kiesstreifen oder Beeteinfassung möglich." && b("weg", ["geteilt"], [0, 0, 12, 1]) === "Teil eines längeren Wegs – geteilt, damit er gut zu bearbeiten ist.", ["0.2", "0.6", "0.7", "0.97"].map((x) => b("weg", [], [0, 0, 12, Number(x)]).slice(0, 18)).join(" | "));
  pruefe("Begründung Stellplatz: „Nicht grün und flach, an der Grenze. Auch Einfahrt oder Terrasse möglich.“ (ohne „an-grenze“ ohne „, an der Grenze“; kies: „Hell wie Kies, an der Grenze – …“)", b("stellplatz", ["an-grenze"]) === "Nicht grün und flach, an der Grenze. Auch Einfahrt oder Terrasse möglich." && b("stellplatz") === "Nicht grün und flach. Auch Einfahrt oder Terrasse möglich." && b("stellplatz", ["an-grenze", "kies"]) === "Hell wie Kies, an der Grenze – auch Kiesfläche oder Einfahrt möglich.");
  pruefe("Begründung Pool: „Hellblau und ohne Infrarot – vermutlich Wasser. Auch eine blaue Plane möglich.“", b("pool") === "Hellblau und ohne Infrarot – vermutlich Wasser. Auch eine blaue Plane möglich.");
  pruefe("… ohne Infrarotbild gerechnet: ehrlich „Hellblau – vermutlich Wasser (ohne Infrarotbild geprüft). Auch eine blaue Plane möglich.“", b("pool", ["ohne-infrarot"]) === "Hellblau – vermutlich Wasser (ohne Infrarotbild geprüft). Auch eine blaue Plane möglich.");
  pruefe("… unbekannte Merkmale zählen nicht (am Pool „kies“); kein Vorschlag: leer", b("pool", ["kies"]) === b("pool") && FV.begruendung(null) === "" && FV.begruendung({}) === "" && FV.begruendung({ objekt: { typ: "baum", art: "kreis" } }) === "");
  pruefe("Etikett: „Vorschlag 3“ (wie Teil A)", t(FV.etikett({ rang: 3 })) === "Vorschlag 3");

  // Statuszeile
  const s = (art, nummer, gesamt, schmal) => t(FV.status(art, { nummer, gesamt }, { schmal }));
  // (Prüfung: Mit „erst“ brauchte die Zeile am iPhone SE – 375 Bildpunkte –
  // zwei Zeilen, Teil A nur eine; ohne passt sie in eine, gemessen in
  // Chromium mit der Gestaltung aus Schritt 2, siehe behebung.md.)
  pruefe("Statuszeile: „Rasen und Wege: 3 Vorschläge – zählen nach „Stimmt““ · bei einem: „Rasen und Wege: 1 Vorschlag – zählt nach „Stimmt““ (kurz genug für eine Zeile am iPhone SE)", s("start", undefined, 3) === "Rasen und Wege: 3 Vorschläge – zählen nach „Stimmt“" && s("start", undefined, 1) === "Rasen und Wege: 1 Vorschlag – zählt nach „Stimmt“" && s("start", undefined, 60).length <= 52);
  pruefe("… geblättert oder angetippt: kurz „Rasen und Wege · 1 von 3“ (Bauplan 1.2/7)", s("nummer", 1, 3) === "Rasen und Wege · 1 von 3");
  pruefe("… nach den Antworten: „Übernommen · Rasen und Wege 2 von 3“ · „Geändert übernommen · …“ · „Gelöscht · …“ · „Verworfen · …“ · „Zurückgenommen · …“ · „Wiederhergestellt · …“", s("stimmt", 2, 3) === "Übernommen · Rasen und Wege 2 von 3" && s("geaendert", 2, 3) === "Geändert übernommen · Rasen und Wege 2 von 3" && s("geloescht", 2, 3) === "Gelöscht · Rasen und Wege 2 von 3" && s("gibt-es-nicht", 2, 3) === "Verworfen · Rasen und Wege 2 von 3" && s("rueckgaengig", 2, 3) === "Zurückgenommen · Rasen und Wege 2 von 3" && s("wiederholen", 2, 3) === "Wiederhergestellt · Rasen und Wege 2 von 3");
  pruefe("… zu Beginn einer Ladung in Runde 2: „Einzeln prüfen · Rasen und Wege 4 von 9“", s("runde2", 4, 9) === "Einzeln prüfen · Rasen und Wege 4 von 9" && FV.STATUS_VORNE.runde2 === "Einzeln prüfen" && Object.isFrozen(FV.STATUS_VORNE));
  pruefe("… Ersatzform für 320 Bildpunkte (schmal): „Rasen und Wege: 3 Vorschläge“ (einer: „Rasen und Wege: 1 Vorschlag“), „Rasen und Wege · 1 von 3“, „Übernommen · 2 von 3“", s("start", undefined, 3, true) === "Rasen und Wege: 3 Vorschläge" && s("start", undefined, 1, true) === "Rasen und Wege: 1 Vorschlag" && s("nummer", 1, 3, true) === "Rasen und Wege · 1 von 3" && s("stimmt", 2, 3, true) === "Übernommen · 2 von 3" && s("runde2", 4, 9, true) === "Einzeln prüfen · 4 von 9");
  pruefe("… eine unbekannte Art: „Rasen und Wege · 5 von 9“", FV.status("quatsch", { nummer: 5, gesamt: 9 }) === "Rasen und Wege · 5 von 9" && FV.status("constructor", { nummer: 5, gesamt: 9 }, { schmal: true }) === "Rasen und Wege · 5 von 9");

  // Knöpfe
  const k = FV.KNOEPFE;
  pruefe("Knöpfe aus Teil A: „Stimmt“, „Ändern“, „Gibt es nicht“, „Alle 6 übernehmen“ (bei einem ohne Zahl), „Überspringen“, „Später“", t(k.stimmt) === "Stimmt" && t(k.aendern) === "Ändern" && t(k.gibtEsNicht) === "Gibt es nicht" && t(k.alle(6)) === "Alle 6 übernehmen" && k.alle(1) === "Alle übernehmen" && t(k.ueberspringen) === "Überspringen" && t(k.spaeter) === "Später" && k.erfassen === V.KNOEPFE.erfassen && k.ergaenzen === V.KNOEPFE.ergaenzen);
  pruefe("… Zauberstab: „Zauberstab“, „Kleiner“, „Größer“, „Übernehmen“", t(k.zauberstab) === "Zauberstab" && t(k.kleiner) === "Kleiner" && t(k.groesser) === "Größer" && t(k.uebernehmen) === "Übernehmen");
  pruefe("… der Tooltip zu „Automatisch ergänzen“ nennt jetzt auch Rasen und Wege im Luftbild", t(k.ergaenzenTipp) === "Sucht Bäume, Hecken und Gartenhäuser im Höhenmodell, Gebäude im Kataster und dazu Rasen und Wege im Luftbild – als Vorschläge zum Prüfen" && Object.isFrozen(k));

  // Hinweise der Leiste
  const H = FV.LEISTE;
  pruefe("Hinweise: „Suche Rasen und Wege im Luftbild …“ · „Rasen und Wege: nichts Neues im Luftbild gefunden.“ (heißt nichtsNeuesImLuftbild – „nichtsGefunden“ ist in Teil A eine Funktion mit anderer Bedeutung)", t(H.sucheRasen) === "Suche Rasen und Wege im Luftbild …" && t(H.nichtsNeuesImLuftbild) === "Rasen und Wege: nichts Neues im Luftbild gefunden." && !("nichtsGefunden" in H));
  pruefe("… wie in Teil A (gleiche Namen, gleiche Form): offen(n), alleUebernommen(n), allesGeprueft(u, v) – in Teil B mit „Rasen und Wege“ bzw. „Rasenflächen“", t(H.offen(1)) === "Rasen und Wege: 1 Vorschlag ist noch offen – er zählt erst, wenn du ihn bestätigst." && t(H.offen(7)) === "Rasen und Wege: 7 Vorschläge sind noch offen – sie zählen erst, wenn du sie bestätigst." && t(H.alleUebernommen(1)) === "1 Rasenfläche übernommen – „Rückgängig“ nimmt sie zurück." && t(H.alleUebernommen(8)) === "8 Rasenflächen übernommen – „Rückgängig“ nimmt sie zurück." && t(H.allesGeprueft(3, 2)) === "Rasen und Wege geprüft: 3 übernommen, 2 verworfen.");
  pruefe("… „Rückgängig“ nimmt ihr Eintreffen zurück: „Die Vorschläge für Rasen und Wege sind zurückgenommen – „Wiederholen“ bringt sie wieder.“ – auch unter den längsten Texten der Leiste (mitgemessen)", t(H.zurueckgenommen) === "Die Vorschläge für Rasen und Wege sind zurückgenommen – „Wiederholen“ bringt sie wieder." && FV.LAENGSTE_TEXTE.leiste.includes(H.zurueckgenommen));
  pruefe("… kaum Grün: „Im Winterbild ist kaum Grün zu sehen – darum keine Wege und Plätze, Rasen nur einzeln.“ (ohne bekanntes Flugdatum „Im Luftbild ist …“)", t(H.kaumGruen(true)) === "Im Winterbild ist kaum Grün zu sehen – darum keine Wege und Plätze, Rasen nur einzeln." && t(H.kaumGruen(false)) === "Im Luftbild ist kaum Grün zu sehen – darum keine Wege und Plätze, Rasen nur einzeln.");
  // (C11: In Roxel – Winterbild ohne Rasen – kommt kein Vorschlag mehr;
  // „Rasen nur einzeln“ hieße dort nichts.)
  pruefe("… kaum Grün und kein Rasen-Vorschlag: „Im Winterbild ist kaum Grün zu sehen – Rasen und Wege bitte mit dem Zauberstab oder selbst einzeichnen.“ (ohne bekanntes Flugdatum „Im Luftbild ist …“)", t(H.kaumGruen(true, true)) === "Im Winterbild ist kaum Grün zu sehen – Rasen und Wege bitte mit dem Zauberstab oder selbst einzeichnen." && t(H.kaumGruen(false, true)) === "Im Luftbild ist kaum Grün zu sehen – Rasen und Wege bitte mit dem Zauberstab oder selbst einzeichnen.");
  // (Nach der Prüfung von C11: Es zählt, ob ein RASEN-Vorschlag kam – kam
  // nur ein Pool, hieß es vorher „Rasen nur einzeln“.)
  pruefe("… mit der Zahl der Rasen-Vorschläge: nur ein Pool → „… mit dem Zauberstab oder selbst einzeichnen.“, ein Rasen → „… Rasen nur einzeln.“; ohne die Angabe zählt die Zahl aller Vorschläge", FV.hinweisNachSuche({ hinweise: ["kaum-gruen"], flug: flug(WINTER), zahl: 1, rasen: 0 }) === H.kaumGruen(true, true) && FV.hinweisNachSuche({ hinweise: ["kaum-gruen"], flug: flug(WINTER), zahl: 3, rasen: 1 }) === H.kaumGruen(true, false) && FV.hinweisNachSuche({ hinweise: ["kaum-gruen"], flug: flug(WINTER), zahl: 1 }) === H.kaumGruen(true, false));
  pruefe("… kaum Grün im April oder Oktober: „Im Luftbild …“ (kein Winterbild); im März „Im Winterbild …“", FV.hinweisNachSuche({ hinweise: ["kaum-gruen"], flug: flug("2026-04-20"), zahl: 2 }) === H.kaumGruen(false) && FV.hinweisNachSuche({ hinweise: ["kaum-gruen"], flug: flug("2026-10-05"), zahl: 2 }) === H.kaumGruen(false) && FV.hinweisNachSuche({ hinweise: ["kaum-gruen"], flug: flug(WINTER), zahl: 2 }) === H.kaumGruen(true) && FV.hinweisNachSuche({ hinweise: ["kaum-gruen"], flug: flug(WINTER) }) === H.kaumGruen(true, true));
  pruefe("… ohne Infrarot: „Das Infrarotbild passt nicht genau zum Farbbild – darum kommen Rasenflächen nur einzeln.“ · fehlt es ganz: „Das Infrarotbild ist gerade nicht abrufbar – …“", t(H.ohneInfrarot(false)) === "Das Infrarotbild passt nicht genau zum Farbbild – darum kommen Rasenflächen nur einzeln." && t(H.ohneInfrarot(true)) === "Das Infrarotbild ist gerade nicht abrufbar – darum kommen Rasenflächen nur einzeln.");
  pruefe("… „Das Luftbild ist gerade nicht abrufbar – Rasen und Wege später über „Automatisch ergänzen“.“ · „Ohne Höhenmodell sucht Grünriss keinen Rasen und keine Wege – später „Automatisch ergänzen“.“", t(H.nichtErreichbar) === "Das Luftbild ist gerade nicht abrufbar – Rasen und Wege später über „Automatisch ergänzen“." && t(H.ohneHoehen) === "Ohne Höhenmodell sucht Grünriss keinen Rasen und keine Wege – später „Automatisch ergänzen“.");
  // (Prüfung: Vorher nannte der Hinweis den Ausschnitt samt Rand in m² –
  // die Nutzerin kennt aber nur ihr Grundstück.)
  pruefe("… zu groß: „Für so ein großes Grundstück sucht Grünriss keinen Rasen und keine Wege (bis etwa 65 × 65 m).“ – 65 = √400.000 · 0,15 m − 2 · 15 m Rand, auf 5 m gerundet", t(H.zuGross) === "Für so ein großes Grundstück sucht Grünriss keinen Rasen und keine Wege (bis etwa 65 × 65 m)." && Math.round((Math.sqrt(A.MAX_BILDPUNKTE) * A.BILDPUNKT_M - 2 * A.RAND_M) / 5) * 5 === 65 && A.RAND_M === 15);
  // Ehrlich? Ein quadratisches Grundstück, dessen Ausschnitt samt Rand knapp
  // unter 9.000 m² bleibt, bekommt Rasen und Wege; knapp darüber nicht
  // (Beleg im Bauplan: 64 m × 64 m geht, 65 m × 65 m ist zu groß).
  const geht = (seite, dx = 0) => { try { A.rahmenFuerBild([{ ring25832: [[400000 + dx, 5750000], [400000 + dx + seite, 5750000], [400000 + dx + seite, 5750000 + seite], [400000 + dx, 5750000 + seite], [400000 + dx, 5750000]] }]); return true; } catch (e) { if (e.grund === "zu-gross") return false; throw e; } };
  pruefe("… ehrlich: 64 m × 64 m (Ausschnitt samt Rand 94 m × 94 m = 8.836 m²) geht in jeder Lage, 65 m × 65 m (9.025 m²) nicht", [0, 0.01, 0.07, 0.14].every((dx) => geht(64, dx)) && !geht(65) && 94 * 94 <= 9000 && 95 * 95 > 9000);
  pruefe("Zauberstab: „Tippe in die Fläche – der Zauberstab fährt ihren Rand nach.“ · „Luftbild für den Zauberstab wird geladen …“", t(H.zStart) === "Tippe in die Fläche – der Zauberstab fährt ihren Rand nach." && t(H.zLaedt) === "Luftbild für den Zauberstab wird geladen …");
  pruefe("… nach „Übernehmen“: „Übernommen. Tippe in die nächste Fläche – oder „Fertig“.“ · schon im Plan: „Diese Fläche ist schon eingezeichnet.“ (Abnahme, F9)", t(H.zWeiter) === "Übernommen. Tippe in die nächste Fläche – oder „Fertig“." && t(H.zSchonDa) === "Diese Fläche ist schon eingezeichnet." && [H.zWeiter, H.zSchonDa].every((x) => FV.LAENGSTE_TEXTE.zauberstab.includes(x)));
  // zauberstabHinweis: EIN Satz mit fester Vorrangregel (Prüfung: vorher je
  // Fall ein Text, zusammen bis zu fünf Zeilen).
  const ring = (b2, h2) => [[0, 0], [b2, 0], [b2, h2], [0, h2], [0, 0]];
  const form = (flaeche, n = 1) => ({ ringe: Array.from({ length: n }, () => ring(10, flaeche / 10 / n)), flaeche });
  const zh = (mehr) => t(FV.zauberstabHinweis({ typ: "rasen", form: form(120.4), stufe: 1, stufen: 3, grenzeGefunden: true, hinweis: null, ...mehr }));
  pruefe("zauberstabHinweis: Vorschau „Rasen, rund 120 m² – „Kleiner“, „Größer“ oder „Übernehmen“.“ – nur die Knöpfe, die gehen (kleinste Stufe: „Größer“ oder „Übernehmen“; nur eine: „Übernehmen“)", zh() === "Rasen, rund 120 m² – „Kleiner“, „Größer“ oder „Übernehmen“." && zh({ stufe: 0 }) === "Rasen, rund 120 m² – „Größer“ oder „Übernehmen“." && zh({ stufe: 2 }) === "Rasen, rund 120 m² – „Kleiner“ oder „Übernehmen“." && zh({ stufe: 0, stufen: 1 }) === "Rasen, rund 120 m² – „Übernehmen“." && zh({ typ: "terrasse", form: form(4.4) }) === "Terrasse, rund 4,5 m² – „Kleiner“, „Größer“ oder „Übernehmen“.");
  // (Behebung: Gefunden beim Nachprüfen – wer gleich die Liste erg.stufen
  // aus zauberstab.js übergibt statt ihrer Zahl, verlor „Größer“ still.)
  const dreiStufen = [{ toleranz: 0.05, flaeche: 50 }, { toleranz: 0.3, flaeche: 120.4 }, { toleranz: 0.6, flaeche: 300 }];
  pruefe("… stufen darf auch die Liste aus zauberstab.js sein (erg.stufen): dieselben Knöpfe wie mit der Zahl", zh({ stufen: dreiStufen }) === zh() && zh({ stufe: 0, stufen: dreiStufen }) === zh({ stufe: 0 }) && zh({ stufe: 0, stufen: dreiStufen }).includes("„Größer“") && zh({ stufe: 2, stufen: dreiStufen }) === zh({ stufe: 2 }) && zh({ stufe: 0, stufen: dreiStufen.slice(0, 1) }) === "Rasen, rund 120 m² – „Übernehmen“.");
  pruefe("… ein Weg mit seiner Länge wie im Titel: „Weg, rund 17 m lang – …“ (vorher in m²)", t(FV.zauberstabHinweis({ typ: "weg", form: { ringe: [ring(17, 1)], flaeche: 17 }, stufe: 0, stufen: 2 })) === "Weg, rund 17 m lang – „Größer“ oder „Übernehmen“.");
  pruefe("… Vorrang 1: keine Form (leer oder unter 0,5 m²) – „Hier ließ sich keine Fläche umfahren – ein Stück daneben tippen.“ (nie „rund 0,5 m²“)", zh({ form: { ringe: [], flaeche: 0 } }) === "Hier ließ sich keine Fläche umfahren – ein Stück daneben tippen." && zh({ form: { ringe: [ring(0.5, 0.5)], flaeche: 0.25 } }) === H.zKeineFlaeche && FV.tippText("keine-flaeche") === H.zKeineFlaeche);
  pruefe("… Vorrang 2: etwas Hohes am Tipp – „Rasen, rund 120 m² – hier steht etwas über 0,5 m hoch: Form bitte prüfen.“ (auch wenn es geteilt ist und keinen Rand hat)", zh({ hinweis: "hoch" }) === "Rasen, rund 120 m² – hier steht etwas über 0,5 m hoch: Form bitte prüfen." && zh({ hinweis: "hoch", grenzeGefunden: false, form: form(120.4, 3) }) === zh({ hinweis: "hoch" }) && Z.STANDARD.hinweisHoehe === 0.5);
  pruefe("… Vorrang 3: kein klarer Rand – nur die Knöpfe, die gehen: „… – Rand unklar: „Kleiner“, „Größer“ oder selbst zeichnen.“ / „… „Größer“ oder selbst zeichnen.“ (Prüfung: vorher „Kleiner“, auch wenn der Start die kleinste Stufe war)", zh({ grenzeGefunden: false }) === "Rasen, rund 120 m² – Rand unklar: „Kleiner“, „Größer“ oder selbst zeichnen." && zh({ grenzeGefunden: false, stufe: 0 }) === "Rasen, rund 120 m² – Rand unklar: „Größer“ oder selbst zeichnen." && zh({ grenzeGefunden: false, stufe: 0, stufen: 1 }) === "Rasen, rund 120 m² – Rand unklar, bitte prüfen oder selbst zeichnen.");
  pruefe("… Vorrang 4: geteilt – „Rasen, rund 120 m², in 3 Flächen geteilt, damit sie gut zu bearbeiten sind.“ (vorher „je höchstens 24 Ecken“)", zh({ form: form(120.4, 3) }) === "Rasen, rund 120 m², in 3 Flächen geteilt, damit sie gut zu bearbeiten sind.");
  pruefe("… „Tippe in dein Grundstück.“ · „Hier steht ein Gebäude – für Gebäude einen Gebäude-Typ wählen.“ · „Hier hat das Luftbild keine Daten – bitte selbst zeichnen.“", t(H.zAusserhalb) === "Tippe in dein Grundstück." && t(H.zGebaeude) === "Hier steht ein Gebäude – für Gebäude einen Gebäude-Typ wählen." && t(H.zKeineDaten) === "Hier hat das Luftbild keine Daten – bitte selbst zeichnen.");
  pruefe("… „Für so ein großes Grundstück gibt es keinen Zauberstab.“ · „Das Luftbild ist gerade nicht abrufbar – bitte später noch einmal.“", t(H.zZuGross) === "Für so ein großes Grundstück gibt es keinen Zauberstab." && t(H.zNichtErreichbar) === "Das Luftbild ist gerade nicht abrufbar – bitte später noch einmal." && Object.isFrozen(H));
  pruefe("tippText: der Hinweis zu jedem Grund, aus dem der Zauberstab einen Tipp ablehnt (auch „keine-flaeche“) – unbekannt: null", FV.tippText("ausserhalb") === H.zAusserhalb && FV.tippText("gebaeude") === H.zGebaeude && FV.tippText("keine-daten") === H.zKeineDaten && FV.tippText("keine-flaeche") === H.zKeineFlaeche && FV.tippText("zu-gross") === H.zZuGross && FV.tippText("hoch") === null && FV.tippText("constructor") === null);
  const hs = FV.hinweisNachSuche;
  pruefe("hinweisNachSuche: zu groß · ohne Höhen · kaum Grün (Winterbild / Flugdatum unbekannt) · nichts gefunden · ohne Infrarot (passt nicht / fehlt) · sonst nichts (die Statuszeile genügt)",
    hs({ hinweise: ["zu-gross"] }) === H.zuGross && hs({ hinweise: ["keine-hoehen"] }) === H.ohneHoehen &&
    hs({ hinweise: ["kaum-gruen"], flug: flug(WINTER), zahl: 1 }) === H.kaumGruen(true) && hs({ hinweise: ["kaum-gruen"], flug: flug(null), zahl: 0 }) === H.kaumGruen(false, true) &&
    hs({ hinweise: [], zahl: 0 }) === H.nichtsNeuesImLuftbild && hs({ hinweise: ["ohne-infrarot"], zahl: 0 }) === H.nichtsNeuesImLuftbild &&
    hs({ hinweise: ["ohne-infrarot"], zahl: 3, decken: { decken: false, grund: "abweichung" } }) === H.ohneInfrarot(false) && hs({ hinweise: ["ohne-infrarot"], zahl: 3, decken: { decken: false, grund: "kein-infrarot" } }) === H.ohneInfrarot(true) &&
    hs({ hinweise: ["schwelle-fest"], zahl: 3 }) === null && hs() === H.nichtsNeuesImLuftbild);
  pruefe("Flächenbilanz wie Teil A (gezählt werden die offenen Vorschläge beider Teile): „Nicht mitgezählt: 9 offene Vorschläge“", t(FV.bilanzZeile(9)) === "Nicht mitgezählt: 9 offene Vorschläge" && FV.bilanzZeile(1) === "Nicht mitgezählt: 1 offener Vorschlag");

  // Die längsten Texte
  const LT = FV.LAENGSTE_TEXTE;
  const teile = ["leiste", "zauberstab", "status", "statusSchmal", "titel", "stand", "begruendung", "knoepfe", "bilanz"];
  pruefe("LAENGSTE_TEXTE: je Stelle eine Liste (wie in vorschlaege.js, dazu statusSchmal und – eigens – zauberstab), ohne Doppelte", gleich(Object.keys(LT), teile) && teile.every((x) => LT[x].length > 0 && LT[x].every((y) => typeof y === "string" && y.length > 0) && new Set(LT[x]).size === LT[x].length) && Object.keys(V.LAENGSTE_TEXTE).every((x) => teile.includes(x)), teile.map((x) => `${x} ${LT[x].length}`).join(", "));
  pruefe("… „leiste“ hat nur die Hinweise von Teil B, „zauberstab“ nur die des Zauberstabs (seine Leiste hat andere Knöpfe)", LT.leiste.every((x) => !LT.zauberstab.includes(x)) && LT.zauberstab.includes(H.zKeineFlaeche) && LT.leiste.includes(H.zuGross) && !LT.leiste.includes(H.zStart));
  const laengster = (liste) => Math.max(...liste.map((x) => x.length));
  const flaechen = [...bis(5, 100).map((x) => x / 10), ...bis(10, 120), 999.4, 999.6, 1000, 1234, 5555, 8888, 9000];
  const titelAlle = [...["rasen", "terrasse", "stellplatz", "pool"].flatMap((typ) => flaechen.map((a) => FV.titel(vorschlag(typ, 0, 0, a, 1)))), ...[...bis(24, 100).map((x) => x / 10), ...bis(10, 150), 999, 1000, 4321, 9999].map((l) => FV.titel(vorschlag("weg", 0, 0, l, 0.8)))];
  const begr = [];
  for (const typ of FV.TYPEN_B) {
    const merkmalListen = [[], ...FV.MERKMALE_JE_TYP[typ].map((m) => [m]), ...FV.MERKMALE_JE_TYP[typ].flatMap((m, i) => FV.MERKMALE_JE_TYP[typ].slice(i + 1).map((n) => [m, n]))];
    for (const m of merkmalListen) {
      if (typ === "weg") for (const breit of bis(2, 19).map((x) => x / 10)) begr.push(FV.begruendung(vorschlag("weg", 0, 0, 20, breit, m)));
      else begr.push(FV.begruendung(vorschlag(typ, 0, 0, 5, 5, m)), FV.begruendung({ ...vorschlag(typ, 0, 0, 5, 5, m), objekt: { ...vorschlag(typ, 0, 0, 5, 5).objekt, herkunft: { quelle: "luftbild" } } }), ...["2026-04-07", WINTER].map((stand) => FV.begruendung({ ...vorschlag(typ, 0, 0, 5, 5, m), objekt: { ...vorschlag(typ, 0, 0, 5, 5).objekt, herkunft: { quelle: "luftbild", stand } } })));
    }
  }
  const leiste = [...[H.sucheRasen, H.nichtsNeuesImLuftbild, H.zurueckgenommen, H.nichtErreichbar, H.zuGross, H.ohneHoehen], H.kaumGruen(true), H.kaumGruen(false), H.kaumGruen(true, true), H.kaumGruen(false, true), H.ohneInfrarot(true), H.ohneInfrarot(false), ...bis(1, 60).flatMap((n) => [H.offen(n), H.allesGeprueft(n, 60 - n)]), ...bis(1, 10).map(H.alleUebernommen)];
  // Jeder Satz des Zauberstabs: jeder Flächen-Typ, Flächen bis 9.000 m²,
  // bis 999 Teile, jede Lage der Stufe, mit und ohne Rand, „hoch“ bei Rasen
  // und Beet.
  const zauberSaetze = [...[H.zStart, H.zWeiter, H.zSchonDa, H.zLaedt, H.zAusserhalb, H.zGebaeude, H.zKeineDaten, H.zKeineFlaeche, H.zZuGross, H.zNichtErreichbar]];
  for (const typ of Object.keys(T.TYPEN).filter((x) => T.TYPEN[x].art === "flaeche")) {
    for (const a of [...flaechen, 8991]) for (const n of [1, 2, 999]) for (const [st, sts] of [[1, 3], [0, 3], [2, 3], [0, 1]]) for (const g of [true, false]) for (const hi of ["rasen", "beet"].includes(typ) ? [null, "hoch"] : [null]) zauberSaetze.push(FV.zauberstabHinweis({ typ, form: { ringe: Array.from({ length: n }, () => [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]), flaeche: a }, stufe: st, stufen: sts, grenzeGefunden: g, hinweis: hi }));
  }
  const status = bis(1, 60).flatMap((n) => [FV.status("start", { gesamt: n }), ...["nummer", ...Object.keys(FV.STATUS_VORNE)].map((art) => FV.status(art, { nummer: n, gesamt: 60 }))]);
  const statusSchmal = bis(1, 60).flatMap((n) => [FV.status("start", { gesamt: n }, { schmal: true }), ...["nummer", ...Object.keys(FV.STATUS_VORNE)].map((art) => FV.status(art, { nummer: n, gesamt: 60 }, { schmal: true }))]);
  const knoepfe = [...Object.values(FV.KNOEPFE).filter((x) => typeof x === "string" && x !== FV.KNOEPFE.ergaenzenTipp), ...bis(1, 10).map(FV.KNOEPFE.alle), ...bis(1, 260).map(FV.KNOEPFE.pruefen)];
  const bilanz = bis(1, 260).map(FV.bilanzZeile);
  pruefe("… kein Titel (Flächen von 0,5 bis 9.000 m², Wege von 2,4 bis 9.999 m) länger als der längste in „titel“", laengster(titelAlle) <= laengster(LT.titel), `${laengster(titelAlle)} ≤ ${laengster(LT.titel)}`);
  pruefe("… keine Begründung (jeder Typ, jedes Merkmal und jedes Paar, Wege 0,2 bis 1,9 m breit, mit und ohne Flugdatum) länger als die längste in „begruendung“", laengster(begr) <= laengster(LT.begruendung), `${laengster(begr)} ≤ ${laengster(LT.begruendung)}`);
  pruefe("… kein Hinweis von Teil B (auch offen/alleUebernommen/allesGeprueft bis 60) länger als der längste in „leiste“; kein Satz des Zauberstabs (jeder Flächen-Typ bis 9.000 m², bis 999 Teile, jede Lage) länger als in „zauberstab“; keine Statuszeile (1 bis 60) länger als in „status“ bzw. „statusSchmal“", laengster(leiste) <= laengster(LT.leiste) && laengster(zauberSaetze) <= laengster(LT.zauberstab) && laengster(status) <= laengster(LT.status) && laengster(statusSchmal) <= laengster(LT.statusSchmal), `${laengster(leiste)} ≤ ${laengster(LT.leiste)}, ${laengster(zauberSaetze)} ≤ ${laengster(LT.zauberstab)}, ${laengster(status)} ≤ ${laengster(LT.status)}, ${laengster(statusSchmal)} ≤ ${laengster(LT.statusSchmal)}`);
  pruefe("… keine Beschriftung eines Knopfs (auch „Vorschläge prüfen (260)“ – beide Teile) und keine Zeile der Flächenbilanz (bis 260) länger als in „knoepfe“ bzw. „bilanz“", laengster(knoepfe) <= laengster(LT.knoepfe) && laengster(bilanz) <= laengster(LT.bilanz) && LT.bilanz.includes("Nicht mitgezählt: 260 offene Vorschläge"));
  // Zwei Zeilen am iPhone SE: so lang wie die längste Begründung von Teil A
  // (die ist für zwei Zeilen gebaut) – gemessen wird erst im Browser (C9).
  pruefe("Jede Begründung höchstens so lang wie die längste von Teil A (für zwei Zeilen am iPhone SE gebaut)", laengster(begr) <= laengster(V.LAENGSTE_TEXTE.begruendung), `${laengster(begr)} ≤ ${laengster(V.LAENGSTE_TEXTE.begruendung)} Zeichen`);
  // Die Ersatzform muss in eine Zeile bei 320 Bildpunkten passen. Annahme
  // bis zur Messung im Browser (C9): höchstens 32 Zeichen.
  pruefe("Die Ersatzform der Statuszeile ist nie länger als die normale und höchstens 32 Zeichen (Annahme für eine Zeile bei 320 Bildpunkten – im Browser messen, C9)", laengster(statusSchmal) <= 32 && bis(1, 60).every((n) => ["start", "nummer", ...Object.keys(FV.STATUS_VORNE)].every((art) => FV.status(art, { nummer: n, gesamt: 60 }, { schmal: true }).length <= FV.status(art, { nummer: n, gesamt: 60 }).length)), `${laengster(statusSchmal)} Zeichen: „${statusSchmal.reduce((a, x) => (x.length > a.length ? x : a))}“`);
  alleTexte.push(...Object.values(LT).flat(), ...titelAlle, ...begr, ...leiste, ...zauberSaetze.slice(0, 400), ...status, ...statusSchmal, ...knoepfe, ...bilanz);
});

// -------------------------------------------------------------------------
// 8. Der Zauberstab an künstlichen Luftbildern: vorpruefeTipp, maskeDarueber
// -------------------------------------------------------------------------
// Fall „autoZelt“ (familie, beim Höhenflug ein Auto auf dem Stellplatz und
// ein Zelt auf dem Rasen – nur im Höhenmodell) mit 3 m Rand: Der
// Zauberstab rechnet nur im Grundstück.
await teil("Teil 8 (Zauberstab: vorpruefeTipp, maskeDarueber)", async () => {
  const e = L.eingabe("autoZelt", {}, { rand: 3 });
  const r = A.analyseRaster(e.bild, { gitter: e.gitter, grundstueck: e.grundstueck, gebaeude: e.gebaeude });
  const u = e.szene.zuUtm;
  const FLAECHEN = Object.keys(T.TYPEN).filter((t) => T.TYPEN[t].art === "flaeche");
  const tipp = (x, y, typ) => FV.vorpruefeTipp(r, u([x, y]), typ);
  const zelt = tipp(7, 5, "rasen");
  pruefe("Zelt im Höhenmodell, Typ Rasen: geht – mit dem weichen Hinweis „hoch“ (Höhe am Tipp über 0,5 m)", zelt.geht === true && zelt.hinweis === "hoch" && zelt.hoehe >= 0.5, JSON.stringify(zelt));
  pruefe("… Typ Beet ebenso „hoch“; jeder andere Flächen-Typ (Terrasse, Stellplatz, Pool, Haus …) geht ohne Hinweis", tipp(7, 5, "beet").hinweis === "hoch" && FLAECHEN.filter((t) => t !== "rasen" && t !== "beet").every((t) => { const v = tipp(7, 5, t); return v.geht && v.hinweis === null; }));
  const auto = tipp(14.25, 3, "stellplatz");
  pruefe("Auto im Höhenmodell auf dem Stellplatz, Typ Stellplatz: geht, kein Hinweis (die Höhe am Tipp sperrt nie)", auto.geht === true && auto.hinweis === null && auto.hoehe >= 0.5, JSON.stringify(auto));
  // Die Höhe sperrt nie: an JEDER Stelle im Grundstück außerhalb von
  // Gebäuden, an der das Höhenmodell 0,5 m oder mehr zeigt (Zelt, Auto,
  // Hecke, Baum, Rampen an Hauswänden), geht der Tipp – für jeden Typ.
  let hohe = 0, gesperrt = [];
  for (let j = 0; j < r.hoehe; j += 2) {
    for (let i = 0; i < r.breite; i += 2) {
      const k = j * r.breite + i;
      if (!r.imGrund[k] || !r.gueltig[k] || r.gebaeude[k] || !(r.ueberBoden[k] >= 0.5)) continue;
      hohe++;
      const p = r.zuUtm([i + 0.5, j + 0.5]);
      for (const typ of FLAECHEN) { const v = FV.vorpruefeTipp(r, p, typ); if (!v.geht) gesperrt.push(`${typ} bei ${i},${j}: ${v.grund}`); }
    }
  }
  pruefe(`Die Höhe sperrt nie: an allen ${hohe} Stellen mit 0,5 m oder mehr Höhe im Grundstück (außerhalb von Gebäuden) geht der Tipp für jeden der ${FLAECHEN.length} Flächen-Typen`, hohe > 300 && gesperrt.length === 0, gesperrt.slice(0, 3).join(" | "));
  pruefe("… „hoch“ gibt es nur bei Rasen und Beet – an jeder dieser Stellen", (() => { for (let j = 0; j < r.hoehe; j += 4) for (let i = 0; i < r.breite; i += 4) { const k = j * r.breite + i; if (!r.imGrund[k] || r.gebaeude[k]) continue; for (const typ of FLAECHEN) { const v = FV.vorpruefeTipp(r, r.zuUtm([i + 0.5, j + 0.5]), typ); if (v.hinweis === "hoch" && typ !== "rasen" && typ !== "beet") return false; } } return true; })());
  const dach = tipp(8, 16, "rasen");
  pruefe("Abgelehnt nur aus diesen Gründen: Dach mit Typ Rasen „gebaeude“ (mit Typ Haus oder Gartenhaus geht er), außerhalb „ausserhalb“, ohne Luftbild „keine-daten“", dach.geht === false && dach.grund === "gebaeude" && tipp(8, 16, "haus").geht && tipp(8, 16, "gartenhaus").geht && tipp(-3, 5, "rasen").grund === "ausserhalb" && FV.vorpruefeTipp(null, u([7, 5]), "rasen").grund === "keine-daten" && gleich(Object.keys(dach).sort(), ["geht", "grund"]));
  pruefe("… für Baum, Hecke und Zaun ist vorpruefeTipp ein Fehler im Programm (der Zauberstab umfährt nur Flächen)", ["baum", "hecke", "zaun"].every((t) => wirft(() => FV.vorpruefeTipp(r, u([7, 5]), t))));
  const z = Z.zauberstab(r, u([7, 5]), { typ: "rasen", grundstueck: e.grundstueck, gebaeude: e.gebaeude });
  pruefe("… vorpruefeTipp sagt dasselbe wie der Zauberstab selbst (geht, Hinweis)", z.geht === zelt.geht && z.hinweis === zelt.hinweis && Z.zauberstab(r, u([8, 16]), { typ: "rasen" }).grund === dach.grund);

  // maskeDarueber: Pool in der Terrasse (familie: Terrasse 3–12 × 21–26,
  // Pool 6,5–10,5 × 22,5–25)
  const ll = (x0, y0, x1, y1) => ecken(x0, y0, x1, y1).map((p) => M.nachLngLat(u(p)));
  const poolPlan = { id: "p", typ: "pool", art: "flaeche", coords: ll(6.5, 22.5, 10.5, 25) };
  const mitten = (x0, y0, x1, y1) => { // Bildpunkt-Mitten im Rechteck – unabhängig gezählt
    let n = 0;
    for (let j = 0; j < r.hoehe; j++) for (let i = 0; i < r.breite; i++) { const p = r.zuUtm([i + 0.5, j + 0.5]); const [x, y] = [p[0] - e.szene.bezug[0], p[1] - e.szene.bezug[1]]; if (x >= x0 && x < x1 && y >= y0 && y < y1) n++; }
    return n;
  };
  const summe = (m) => m.reduce((s, v) => s + v, 0);
  const mT = FV.maskeDarueber(r, [poolPlan], "terrasse");
  pruefe("maskeDarueber für Typ Terrasse: der gezeichnete Pool (Rang 3 über 2) – genau seine Bildpunkte (Mitte im Pool)", mT.length === r.breite * r.hoehe && Math.abs(summe(mT) - mitten(6.5, 22.5, 10.5, 25)) <= 2, `${summe(mT)} / ${mitten(6.5, 22.5, 10.5, 25)}`);
  pruefe("… für Typ Pool nichts (gleicher Rang), für Typ Rasen der Pool (Rang 3 über 0)", summe(FV.maskeDarueber(r, [poolPlan], "pool")) === 0 && summe(FV.maskeDarueber(r, [poolPlan], "rasen")) === summe(mT));
  const baum = { id: "b", typ: "baum", art: "kreis", center: M.nachLngLat(u([7.5, 28.4])), radius: 1.5 };
  const mB = FV.maskeDarueber(r, [baum, { id: "z", typ: "zaun", art: "linie", coords: [M.nachLngLat(u([0, 1])), M.nachLngLat(u([20, 1]))] }, { id: "r", typ: "rasen", art: "flaeche", rest: true, multi: [[ll(0, 0, 20, 30)]] }], "rasen");
  pruefe("… ein Baum liegt über dem Rasen (unter der Krone geht er weiter: etwa π · 1,5² m²); Linien und der Rest-Rasen zählen nie", etwa(summe(mB) * 0.0225, Math.PI * 1.5 * 1.5, 0.35), `${(summe(mB) * 0.0225).toFixed(2)} m²`);
  // Mit der Maske füllt der Zauberstab das Loch des Pools in der Terrasse.
  const ohne = Z.zauberstab(r, u([4.5, 24]), { typ: "terrasse", grundstueck: e.grundstueck, gebaeude: e.gebaeude });
  const mit = Z.zauberstab(r, u([4.5, 24]), { typ: "terrasse", gefuellt: mT, grundstueck: e.grundstueck, gebaeude: e.gebaeude });
  const fo = ohne.form(ohne.start), fm = mit.form(mit.start);
  pruefe("… mit ihr füllt der Zauberstab den gezeichneten Pool in der Terrasse: eine Fläche statt zweier, um die Fläche des Pools größer", fm.ringe.length === 1 && !fm.geteilt && fo.ringe.length >= 2 && etwa(fm.flaeche - fo.flaeche, 10, 1.5), `ohne ${fo.ringe.length} Teile ${fo.flaeche.toFixed(1)} m², mit ${fm.ringe.length} Teil ${fm.flaeche.toFixed(1)} m²`);
  const objekte = FV.zauberstabObjekte(fm, "terrasse", e.flug.datum);
  pruefe("… und „Übernehmen“ legt sie als Terrasse mit Herkunft „luftbild“ (Flugdatum 18.06.2025) in den Plan – pruefeObjekte nimmt sie an", objekte.length === 1 && gleich(objekte[0].herkunft, { quelle: "luftbild", stand: "2025-06-18" }) && G.pruefeObjekte(objekte).verworfen === 0 && etwa(M.objektFlaeche(objekte[0]), fm.flaeche, 0.01));
});

// -------------------------------------------------------------------------
// 9. Die Kette an künstlichen Luftbildern (Sollwerte aus dem Bauplan 3.5)
// -------------------------------------------------------------------------
const kette = (name, ab = {}) => {
  const e = L.eingabe(name, ab);
  const r = A.analyseRaster(e.bild, { gitter: e.gitter, grundstueck: e.grundstueck, gebaeude: e.gebaeude });
  const erg = F.erkenneFlaechen(r, { jahreszeit: F.jahreszeitVon(e.flug.datum), flug: e.flug, grundstueck: e.grundstueck, gebaeude: e.gebaeude });
  const haeuser = e.gebaeude.map((ring, i) => ({ id: "g" + i, typ: "haus", art: "flaeche", coords: ring.map(M.nachLngLat) }));
  const vorschlagen = () => {
    const kandidaten = FV.ausFlaechen(erg, { flug: e.flug, mitInfrarot: r.mitInfrarot });
    return { kandidaten, offen: FV.ordne(kandidaten, { objekte: haeuser, erledigt: [] }) };
  };
  return { e, r, erg, ...vorschlagen(), vorschlagen };
};
const rasenVon = (offen) => offen.filter((v) => v.objekt.typ === "rasen");

await teil("Teil 9a (Sommer: familie)", async () => {
  const { offen, erg, e, r: raster } = kette("familie");
  const r = rasenVon(offen), befestigt = offen.filter((v) => v.objekt.typ !== "rasen");
  pruefe("familie im Sommer: mindestens ein Rasen in Runde 1 (Bauplan 3.5) – Terrassen, Wege, Stellplätze und Pool alle in Runde 2", r.some((v) => FV.runde(v) === 1) && befestigt.length >= 4 && befestigt.every((v) => FV.runde(v) === 2) && FV.ladung(offen).runde === 1, offen.map((v) => `${v.rang} ${FV.titel(v)} R${FV.runde(v)}`).join(" | "));
  pruefe("… jeder Vorschlag mit Herkunft „luftbild“ und Flugdatum 2025-06-18, Ort im Innern seiner Fläche, jedes Objekt besteht pruefeObjekte", offen.every((v) => gleich(v.objekt.herkunft, { quelle: "luftbild", stand: "2025-06-18" }) && M.objektFlaeche(v.objekt) > 0) && offen.every((v) => { const o = vonLngLat(v.ort).map((z, i) => z + [OST0, NORD0][i]); return pointIn(o, v.objekt.coords.map((p) => proj4("EPSG:4326", "EPSG:25832", p))); }) && G.pruefeObjekte(offen.map((v) => FV.alsObjekt(v, v.id))).verworfen === 0);
  const imHaus = offen.map((v) => {
    const m = U.fuelleRinge(new Uint8Array(raster.breite * raster.hoehe), raster.breite, raster.hoehe, [v.objekt.coords.map((p) => raster.zuPixel(proj4("EPSG:4326", "EPSG:25832", p)))]);
    let n = 0, drin = 0;
    for (let k = 0; k < m.length; k++) if (m[k]) { n++; if (raster.gebaeude[k]) drin++; }
    return n ? drin / n : 1;
  });
  pruefe("… kein Vorschlag liegt in einem Gebäude (höchstens 0,5 % seiner Bildpunkte, Bauplan 3.5) – und keiner hat mehr als 24 Ecken", imHaus.every((a) => a <= 0.005) && offen.every((v) => v.objekt.coords.length - 1 <= 24) && erg.hinweise.length === 0 && e.flug.einheitlich, imHaus.map((a) => (100 * a).toFixed(2) + " %").join(" "));
  pruefe("… nach dem Lesen mit gaerten.js dieselben Runden", gleich(G.bereinigeVorschlaege({ offen, erledigt: [] }).offen.map((v) => FV.runde(v)), offen.map((v) => FV.runde(v))));
});
function pointIn(p, ring) {
  let drin = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) drin = !drin;
  }
  return drin;
}

await teil("Teil 9b (Winter)", async () => {
  const { offen } = kette("winter");
  const r = rasenVon(offen);
  pruefe("winter (familie im März): alle Rasen mit „winterbild“, Sicherheit höchstens 0,55, Runde 2 – kein Vorschlag in Runde 1 (Bauplan 3.5)", r.length >= 2 && r.every((v) => v.merkmale.includes("winterbild") && v.sicherheit <= 0.55 && FV.runde(v) === 2) && offen.every((v) => FV.runde(v) === 2) && FV.ladung(offen).runde === 2, r.map((v) => `${FV.titel(v)} ${v.sicherheit} ${v.merkmale}`).join(" | "));
  // (Ein geteiltes Teil sagt es seit der Prüfung von C11 mit: „Teil einer
  // größeren Rasenfläche, im Winterbild …“.)
  const winterText = (v) => (v.merkmale.includes("geteilt") ? "Teil einer größeren Rasenfläche, im Winterbild schwächer grün – Rand und Fläche bitte prüfen." : "Im Winterbild schwächer grün – Rand und Fläche bitte prüfen.");
  pruefe("… mit Stand März 2026 und der Begründung „Im Winterbild schwächer grün – …“ (ein geteiltes Teil: „Teil einer größeren Rasenfläche, im Winterbild …“); die Statuszeile der ersten Ladung: „Einzeln prüfen · Rasen und Wege 1 von …“", r.every((v) => FV.standAngabe(v) === "Stand März 2026" && FV.begruendung(v) === winterText(v)) && FV.status("runde2", { nummer: 1, gesamt: FV.gesamtzahl(offen) }) === `Einzeln prüfen · Rasen und Wege 1 von ${offen.length}`, `${r.filter((v) => v.merkmale.includes("geteilt")).length} von ${r.length} geteilt`);
});

await teil("Teil 9c (ohne Infrarot)", async () => {
  for (const fall of ["versatz", "ohneCir", "andererFlug"]) {
    const { offen, r, e, erg } = kette(fall);
    const rasen = rasenVon(offen);
    pruefe(`${fall}: ohne Infrarot gerechnet (${e.bild.decken.grund}) – alle Rasen mit „ohne-infrarot“, Runde 2; der Pool mit „ohne-infrarot“; der Hinweis passt`, !r.mitInfrarot && rasen.length >= 2 && rasen.every((v) => v.merkmale.includes("ohne-infrarot") && v.sicherheit <= 0.55 && FV.runde(v) === 2) && offen.filter((v) => v.objekt.typ === "pool").every((v) => v.merkmale.includes("ohne-infrarot")) && FV.hinweisNachSuche({ hinweise: erg.hinweise, flug: e.flug, zahl: offen.length, decken: e.bild.decken }) === FV.LEISTE.ohneInfrarot(fall === "ohneCir"), rasen.map((v) => `${FV.titel(v)} ${v.merkmale}`).join(" | "));
  }
});

await teil("Teil 9d (Kachelgrenze)", async () => {
  const { offen, e } = kette("kachelgrenze");
  const rasen = rasenVon(offen);
  // (Seit der Prüfung trägt „gemischt“ nur ein Rasen, der über beide Flüge
  // reicht; ein Teil ganz im Westen ist ein Winterbild – einzeln sind beide.)
  const reichtUeber = (v) => { const xs = v.objekt.coords.map((p) => proj4("EPSG:4326", "EPSG:25832", p)[0]); return Math.min(...xs) < 451000 && Math.max(...xs) > 451000; };
  pruefe("kachelgrenze: einheitlich false; jeder Rasen über die Grenze mit „gemischt“, jeder ganz im Winterflug mit „winterbild“ – kein Rasen in Runde 1 (Bauplan 3.5)", e.flug.einheitlich === false && rasen.length >= 1 && rasen.some(reichtUeber) && rasen.every((v) => (reichtUeber(v) ? v.merkmale.includes("gemischt") : !v.merkmale.includes("gemischt")) && FV.runde(v) === 2) && FV.ladung(offen).runde === 2, rasen.map((v) => `${FV.titel(v)} ${v.merkmale} ${FV.standAngabe(v)}`).join(" | "));
  pruefe("… jeder Stand ist das Flugdatum der Kachel unter seinem Innenpunkt (westlich von Ost 451000 März 2026, östlich Juni 2025)", offen.every((v) => { const [o] = proj4("EPSG:4326", "EPSG:25832", v.ort); return v.objekt.herkunft.stand === (o < 451000 ? "2026-03-05" : "2025-06-18"); }));
});

await teil("Teil 9e (viele Platten)", async () => {
  const { kandidaten, offen, vorschlagen } = kette("viele");
  const { ms } = bestzeit(vorschlagen, 5); // siehe rechenzeit.mjs
  const r1 = offen.filter((v) => FV.runde(v) === 1), r2 = offen.filter((v) => FV.runde(v) === 2);
  const absteigend = (l) => l.every((v, i) => i === 0 || l[i - 1].sicherheit >= v.sicherheit);
  const alle = FV.ordne(kandidaten, { einstellungen: { offenMax: 1000 } });
  // (Seit der Prüfung werden die Plätze nach Runde 1 gerecht über die
  // Familien verteilt – vorher fielen einfach die letzten der Folge weg, und
  // die Rasen-Teile verdrängten alle Platten.)
  const jeFamilie = (l) => l.reduce((z, v) => ((z[FV.FAMILIE[v.objekt.typ]] = (z[FV.FAMILIE[v.objekt.typ]] || 0) + 1), z), {});
  const zahlen = jeFamilie(r2), verfuegbar = jeFamilie(alle.filter((v) => !r1.some((w) => gleich(w.objekt.coords, v.objekt.coords))));
  const gerecht = Object.keys(verfuegbar).every((f) => (zahlen[f] || 0) >= Math.min(verfuegbar[f], Math.floor((60 - r1.length) / Object.keys(verfuegbar).length)));
  pruefe("viele (80 Platten im Rasen): höchstens 60 Vorschläge (Bauplan 3.5, über ordne) – Runde 1 vorn, darin und danach die sichersten zuerst; die übrigen Plätze gerecht über die Familien", kandidaten.length > 60 && offen.length === 60 && alle.length === kandidaten.length && gleich(offen, [...r1, ...r2]) && absteigend(r1) && absteigend(r2) && gerecht, `${kandidaten.length} Kandidaten → ${offen.length} (Runde 1: ${r1.length}; danach ${JSON.stringify(zahlen)} von ${JSON.stringify(verfuegbar)})`);
  pruefe(`… ausFlaechen und ordne für ${kandidaten.length} Kandidaten zusammen höchstens 300 ms (gemessen ${Math.round(ms)} ms)`, ms <= 300);
});

await teil("Teil 9f (kaum Grün)", async () => {
  const { offen, erg, e } = kette("kahl");
  // (Nach der Prüfung von C11 mit festem Text: Hier kommt nur der Pool – die
  // Leiste sagt dann, was zu tun ist, nicht „Rasen nur einzeln“.)
  pruefe("kahl (familie im Februar): keine Terrassen, Wege und Stellplätze, nur der Pool; der Hinweis „Im Winterbild ist kaum Grün zu sehen – Rasen und Wege bitte mit dem Zauberstab oder selbst einzeichnen.“", erg.hinweise.includes("kaum-gruen") && offen.length === 1 && offen[0].objekt.typ === "pool" && FV.hinweisNachSuche({ hinweise: erg.hinweise, flug: e.flug, zahl: offen.length, rasen: offen.filter((v) => v.objekt.typ === "rasen").length, decken: e.bild.decken }) === "Im Winterbild ist kaum Grün zu sehen – Rasen und Wege bitte mit dem Zauberstab oder selbst einzeichnen.", offen.map((v) => FV.titel(v)).join(" | "));
});

// -------------------------------------------------------------------------
// 10. Funde der Prüfung (entwurf-schritt4/behebung.md)
// -------------------------------------------------------------------------
await teil("Teil 10a (Schnittstelle wie Teil A)", async () => {
  // Jeder Name, den beide Bausteine anbieten, hat in beiden dieselbe Form
  // (Funktion, Zahl, Text, Liste) – ebenso jeder gemeinsame Hinweis der
  // Leiste. (Prüfung: LEISTE.nichtsGefunden war hier ein Text, in Teil A eine
  // Funktion – ein Aufruf aus der Prüf-Karte hätte einen TypeError gegeben.)
  const art = (x) => (Array.isArray(x) ? "liste" : typeof x);
  const gemeinsam = Object.keys(V).filter((n) => n in FV);
  const anders = gemeinsam.filter((n) => art(V[n]) !== art(FV[n]));
  const leisteGemeinsam = Object.keys(V.LEISTE).filter((n) => n in FV.LEISTE);
  const leisteAnders = leisteGemeinsam.filter((n) => art(V.LEISTE[n]) !== art(FV.LEISTE[n]));
  pruefe(`Schnittstelle: alle ${gemeinsam.length} gemeinsamen Namen und alle ${leisteGemeinsam.length} gemeinsamen Hinweise der Leiste haben dieselbe Form wie in vorschlaege.js`, anders.length === 0 && leisteAnders.length === 0 && gemeinsam.length >= 25, [...anders, ...leisteAnders.map((n) => "LEISTE." + n)].join(", "));
  // Was die Prüfung aus Schritt 2 von vorschlaege.js nimmt (pruefung.js,
  // vorschlagkarte.js, editor.js im Neubau von Schritt 2 – dort fest
  // importiert, im Einbau C8 als Baustein T): Das gibt es alles auch hier.
  const braucht = ["ladung", "erledige", "ortVon", "entfallenDurch", "status", "alsObjekt", "antwortZahlen", "gesamtzahl", "KNOEPFE", "LADUNG_MAX", "OFFEN_MAX", "LAENGSTE_TEXTE", "begruendung", "etikett", "standAngabe", "titelTeile", "ordne"];
  const leisteBraucht = ["offen", "alleUebernommen", "allesGeprueft"];
  pruefe("… alles, was die Prüfung aus Schritt 2 aufruft, gibt es auch hier: ladung, erledige, ortVon, entfallenDurch, status, …, LADUNG_MAX, OFFEN_MAX, LEISTE.offen, LEISTE.alleUebernommen, LEISTE.allesGeprueft", braucht.every((n) => n in FV && art(FV[n]) === art(V[n])) && leisteBraucht.every((n) => typeof FV.LEISTE[n] === "function" && typeof V.LEISTE[n] === "function") && FV.LADUNG_MAX === V.LADUNG_MAX && FV.OFFEN_MAX === 60, braucht.filter((n) => !(n in FV)).join(", "));
});

await teil("Teil 10b (die Prüfung mit T = Teil B)", async () => {
  // Eine kleine Prüfung nach dem Vorbild von pruefung.js (Neubau von
  // Schritt 2), aber mit dem Baustein als Angabe T – so, wie der Einbau (C8)
  // sie umbaut: „Alle n übernehmen“, eine Antwort, „Rückgängig“ (welche
  // Antwort fehlt jetzt?), und die Nummer auf der Karte bei T.ortVon.
  const pruefung = (T) => ({
    alleUebernehmen(zustand) {
      const l = T.ladung(zustand.vorschlaege.offen);
      if (l.runde !== 1) return null;
      let { objekte, vorschlaege } = zustand;
      for (const id of l.ids) {
        const v = vorschlaege.offen.find((x) => x.id === id);
        objekte = [...objekte, T.alsObjekt(v, "o-" + id)];
        vorschlaege = T.erledige(vorschlaege, id, "stimmt");
      }
      return { objekte, vorschlaege, anzahl: l.ids.length };
    },
    // wie verlaufFolgen in pruefung.js: Gehört ein Eintrag zu diesem Vorschlag?
    gehoertZu: (v, e) => { const ort = T.ortVon(v.objekt); return !!e && !!ort && e.typ === v.objekt.typ && e.ort[0] === ort[0] && e.ort[1] === ort[1]; },
  });
  const { offen } = kette("testgarten");
  const zustand = { objekte: [], vorschlaege: { ...FV.neuerZustand(STAND), offen } };
  const B = pruefung(FV).alleUebernehmen(zustand);
  pruefe(`„Alle n übernehmen“ mit T = Teil B nimmt nur Rasen (F1) – Pool, Stellplatz, Weg und Terrassen bleiben einzeln (F2)`, !!B && B.anzahl >= 2 && B.objekte.every((o) => o.typ === "rasen") && B.vorschlaege.offen.some((v) => v.objekt.typ === "pool") && B.vorschlaege.offen.every((v) => v.objekt.typ !== "rasen" || FV.runde(v) === 2), `${B && B.anzahl} übernommen: ${B && B.objekte.map((o) => o.typ).join(", ")}`);
  // Zum Vergleich: mit den Funktionen von Teil A nähme dieselbe Liste Pool
  // und Stellplatz mit (darum bekommt die Prüfung den Baustein als T – C8).
  const A_ = pruefung(V).alleUebernehmen(zustand);
  pruefe("… mit den Funktionen von Teil A (vorschlaege.js) nähme dieselbe Liste auch Befestigtes oder den Pool mit – darum T statt fest importiert (Einbau C8)", !!A_ && A_.objekte.some((o) => o.typ !== "rasen"), A_ ? A_.objekte.map((o) => o.typ).join(", ") : "null");
  // „Rückgängig“: Die Antwort jedes Vorschlags findet sich über T.ortVon
  // wieder (vorher: bei 0 von 13 Vorschlägen – erledige merkte den
  // Innenpunkt, die Prüfung suchte die Mitte der Ecken).
  const PB = pruefung(FV);
  let z = zustand.vorschlaege;
  for (const v of offen) z = FV.erledige(z, v.id, "gibt-es-nicht");
  pruefe(`… nach „Rückgängig“ findet die Prüfung zu jedem der ${offen.length} Vorschläge seine Antwort wieder (Typ und Ort, T.ortVon(v.objekt))`, offen.every((v) => z.erledigt.filter((e) => PB.gehoertZu(v, e)).length === 1));
  // Die Nummer auf der Karte steht bei T.ortVon(v.objekt) – in der Fläche,
  // auch beim Weg (vorher lag die Mitte der Ecken beim L-Weg daneben).
  const imRing = (p, ring) => { let drin = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) drin = !drin; } return drin; };
  const lWeg = { typ: "weg", art: "flaeche", coords: [P(0, 0), P(9, 0), P(9, 8), P(8, 8), P(8, 1), P(0, 1), P(0, 0)], herkunft: { quelle: "luftbild" } };
  pruefe("… jede Nummer steht in ihrer Fläche (T.ortVon(v.objekt)) – auch beim L-förmigen Weg, dessen Mitte der Ecken daneben liegt", offen.every((v) => imRing(FV.ortVon(v.objekt), v.objekt.coords) && gleich(FV.ortVon(v.objekt), v.ort)) && imRing(FV.ortVon(lWeg), lWeg.coords) && !imRing(V.ortVon(lWeg), lWeg.coords));
  // Fund F12 der Abnahme: ortVon merkt sich den Ort je Eckenliste – Zeichen
  // für Zeichen derselbe wie neu gerechnet. Gezählt wird, wie oft die Suche
  // nach dem Innenpunkt rechnet (Math.hypot und Math.sqrt braucht sie, das
  // Vergleichen der Ecken nicht).
  {
    const rechnungen = (f) => {
      const echt = { hypot: Math.hypot, sqrt: Math.sqrt, min: Math.min, max: Math.max };
      let zahl = 0;
      for (const name of Object.keys(echt)) Math[name] = (...w) => { zahl++; return echt[name](...w); };
      try { return { wert: f(), zahl }; } finally { Object.assign(Math, echt); }
    };
    const frisch = kopie(lWeg);
    const erst = rechnungen(() => FV.ortVon(frisch)), wieder = rechnungen(() => FV.ortVon(frisch)), kopiert = rechnungen(() => FV.ortVon(kopie(frisch)));
    pruefe("F12 ortVon: derselbe Ort (Zeichen für Zeichen) beim zweiten Aufruf und bei kopierten Ecken; beim zweiten Aufruf wird der Innenpunkt nicht noch einmal gesucht", JSON.stringify(erst.wert) === JSON.stringify(wieder.wert) && JSON.stringify(erst.wert) === JSON.stringify(kopiert.wert) && erst.zahl > 0 && kopiert.zahl === erst.zahl && wieder.zahl === 0, `${erst.zahl}, ${wieder.zahl}, ${kopiert.zahl} Rechnungen`);
    // Wer den Ort bekommt und verändert, verändert den gemerkten nicht; und
    // eine Ecke, in derselben Liste versetzt, zählt.
    FV.ortVon(frisch)[0] = 0;
    const danach = FV.ortVon(frisch);
    const versetzt = kopie(frisch).coords.map((p) => [p[0] + 0.001, p[1]]);
    versetzt.forEach((p, i) => (frisch.coords[i] = p));
    pruefe("F12 … jeder bekommt seinen eigenen Punkt; werden die Ecken in derselben Liste versetzt, wandert der Ort mit", JSON.stringify(danach) === JSON.stringify(erst.wert) && JSON.stringify(FV.ortVon(frisch)) === JSON.stringify(FV.ortVon(kopie(frisch))) && Math.abs(FV.ortVon(frisch)[0] - erst.wert[0] - 0.001) < 1e-6);
  }
  // „Restfläche als Rasen“: Der Rest-Rasen ist keine Änderung von Hand im
  // Sinne von handAenderungen (pruefung.js lässt ihn aus) – der Einbau (C8)
  // ruft darum entfallenDurch eigens mit ihm auf.
  const rest = { id: "rest", typ: "rasen", art: "flaeche", rest: true, multi: [[ringLL(-5, -5, 50, 40)]] };
  const nachRest = FV.entfallenDurch(offen, [rest]);
  pruefe("… „Restfläche als Rasen“ (entfallenDurch mit dem neuen Rest-Rasen): alle Rasen-Vorschläge entfallen, Befestigtes und Pool bleiben", nachRest.every((v) => v.objekt.typ !== "rasen") && nachRest.length === offen.filter((v) => v.objekt.typ !== "rasen").length);
});

await teil("Teil 10c (Gebäude des Plans, Stand je Ring)", async () => {
  // Gebäude des Plans (Länge und Breite) zählen beim Zauberstab – vorher
  // still übergangen (Prüfung: Tipp mit Typ Rasen mitten im gezeichneten
  // Gartenhaus ging durch, nur mit dem Hinweis „hoch“).
  const e = L.eingabe("familie", {}, { rand: 3 });
  const gh = e.szene.zuUtm;
  const ringGh = [[3, 3], [6, 3], [6, 6], [3, 6], [3, 3]].map((p) => gh(p));
  const plan = [
    { id: "gh", typ: "gartenhaus", art: "flaeche", coords: ringGh.map(M.nachLngLat) },
    { id: "r", typ: "rasen", art: "flaeche", coords: ringLL(0, 0, 5, 5) },
    { id: "b", typ: "baum", art: "kreis", center: P(1, 1), radius: 2 },
  ];
  const ringe = FV.gebaeudeAusPlan(plan);
  pruefe("gebaeudeAusPlan: nur die Gebäude des Plans (Gruppe „Bebaut“), in UTM – auf 1 mm wie gezeichnet", ringe.length === 1 && ringe[0].every((p, i) => Math.hypot(p[0] - ringGh[i][0], p[1] - ringGh[i][1]) < 0.001), `${ringe.length} Ring(e)`);
  const r = A.analyseRaster(e.bild, { gitter: e.gitter, grundstueck: e.grundstueck, gebaeude: [...e.gebaeude, ...ringe] });
  const v = FV.vorpruefeTipp(r, gh([4.5, 4.5]), "rasen");
  const z = Z.zauberstab(r, gh([4.5, 4.5]), { typ: "rasen", grundstueck: e.grundstueck, gebaeude: [...e.gebaeude, ...ringe] });
  pruefe("… Tipp mit Typ Rasen mitten im von Hand gezeichneten Gartenhaus: „Hier steht ein Gebäude …“ (vorpruefeTipp und Zauberstab)", !v.geht && v.grund === "gebaeude" && !z.geht && z.grund === "gebaeude" && FV.tippText(v.grund) === FV.LEISTE.zGebaeude, JSON.stringify(v));
  // Das Flugdatum je Ring (wie bei den Vorschlägen): Ein Zauberstab-Objekt
  // in der Nachbarkachel trägt deren Flugdatum (vorher das eine Datum, das
  // der Editor mitgab).
  const flug2 = { datum: STAND, kacheln: [{ kachel: "450_5744", datum: WINTER }, { kachel: "451_5744", datum: STAND }] };
  const form = { ringe: [ringUtm(-10, 0, -2, 6), ringUtm(2, 0, 10, 6)], flaeche: 96, geteilt: true };
  const obj = FV.zauberstabObjekte(form, "terrasse", flug2);
  pruefe("zauberstabObjekte mit dem Flug: je Ring das Flugdatum der Kachel unter seinem Innenpunkt (westlich von Ost 451000 Winter, östlich Sommer) – die alte Form mit einem Datum geht weiter", obj.length === 2 && obj[0].herkunft.stand === WINTER && obj[1].herkunft.stand === STAND && FV.zauberstabObjekte(form, "terrasse", STAND).every((o) => o.herkunft.stand === STAND) && FV.zauberstabObjekte(form, "terrasse", null).every((o) => gleich(o.herkunft, { quelle: "luftbild" })), JSON.stringify(obj.map((o) => o.herkunft)));
  // Fund F12 der Abnahme: „Übernehmen“ sucht den Innenpunkt eines Rings nur
  // noch, wenn es auf die Kachel ankommt – am Flugdatum ändert das nichts.
  // Gezählt wird, wie oft der Ring gelesen wird: Die Suche nach dem
  // Innenpunkt liest jede Ecke viele Male, das Umrechnen nur ein paar Mal.
  const [K0, K1] = ["450_5744", "451_5744"];
  const lesen = (flug) => {
    let zahl = 0;
    const zaehlend = (ring) => ring.map((p) => new Proxy(p, { get: (z, name) => { zahl++; return Reflect.get(z, name); } }));
    const staende = FV.zauberstabObjekte({ ...form, ringe: form.ringe.map(zaehlend) }, "terrasse", flug).map((o) => o.herkunft.stand || null);
    return { zahl, staende };
  };
  const nurDatum = lesen(STAND); // (ein festes Datum: noch nie mit Innenpunkt)
  const faelle = [
    ["eine Kachel", { datum: STAND, kacheln: [{ kachel: K1, datum: STAND }] }, [STAND, STAND], true],
    ["zwei gleiche", { datum: STAND, kacheln: [{ kachel: K0, datum: STAND }, { kachel: K1, datum: STAND }] }, [STAND, STAND], true],
    ["ohne Angaben je Kachel", { datum: STAND }, [STAND, STAND], true],
    ["zwei verschiedene", flug2, [WINTER, STAND], false],
    ["eine ohne Datum", { datum: STAND, kacheln: [{ kachel: K0, datum: null }, { kachel: K1, datum: STAND }] }, [null, STAND], false],
    ["eine mit unbrauchbarem Datum", { datum: STAND, kacheln: [{ kachel: K0, datum: "gestern" }, { kachel: K1, datum: STAND }] }, [null, STAND], false],
    ["beide gleich, der Flug im Ganzen ohne Datum", { datum: null, kacheln: [{ kachel: K0, datum: WINTER }, { kachel: K1, datum: WINTER }] }, [WINTER, WINTER], false],
  ].map(([name, flug, soll, ohneSuche]) => ({ name, soll, ohneSuche, ...lesen(flug) }));
  pruefe("F12 zauberstabObjekte: der Stand je Fläche ist richtig bei einer Kachel, zwei gleichen, zwei verschiedenen, einer ohne (oder mit unbrauchbarem) Datum und ohne Angaben je Kachel", faelle.every((f) => gleich(f.staende, f.soll)), faelle.map((f) => `${f.name}: ${f.staende.join("/")}`).join(" · "));
  pruefe("F12 … den Innenpunkt sucht es nur, wenn die Kacheln nicht alle dasselbe Flugdatum tragen", faelle.every((f) => (f.zahl === nurDatum.zahl) === f.ohneSuche), faelle.map((f) => `${f.name}: ${f.zahl - nurDatum.zahl} Lesungen mehr`).join(" · "));
});

await teil("Teil 10d (Runde 1 und gerechte Verteilung)", async () => {
  // Ein Rasen unter rasenMin (4 m²) kommt nie in Runde 1 (Prüfung: im
  // Nachbau ein Teil von 1,5 m² mit Sicherheit 1).
  const winzig = FV.ordne([kandidat("rasen", 0, 0, 1.5, 1, { sicherheit: 1 }), kandidat("rasen", 10, 0, 14, 2, { sicherheit: 1 })]);
  pruefe("Runde 1 nur für Rasen ab 4 m²: 1,5 m² mit Sicherheit 1 bleibt einzeln, 8 m² kommt in Runde 1", FV.runde(winzig.find((v) => M.objektFlaeche(v.objekt) < 4)) === 2 && FV.runde(winzig.find((v) => M.objektFlaeche(v.objekt) >= 4)) === 1);
  // 59 sichere Rasen-Teile und 100 Terrassen: Nach Runde 1 (10 Rasen) teilen
  // sich die Familien die übrigen 50 Plätze (vorher: 59 Rasen und 1 Terrasse).
  const viele = [
    ...bis(1, 59).map((i) => kandidat("rasen", i * 10, 0, i * 10 + 8, 8, { sicherheit: 1 })),
    ...bis(1, 100).map((i) => kandidat("terrasse", i * 10, 50, i * 10 + 3, 53, { sicherheit: 0.63 })),
  ];
  const o = FV.ordne(viele);
  const zahl = (typ) => o.filter((v) => v.objekt.typ === typ).length;
  pruefe("Gerecht verteilt: 59 Rasen-Teile (Sicherheit 1) und 100 Terrassen (0,63) → 60 Vorschläge: Runde 1 zehn Rasen, die übrigen 50 Plätze halb und halb", o.length === 60 && o.filter((v) => FV.runde(v) === 1).length === 10 && zahl("terrasse") >= 25 && zahl("rasen") >= 25, `${zahl("rasen")} Rasen, ${zahl("terrasse")} Terrassen`);
  const wenige = FV.ordne([...viele.slice(0, 20), ...viele.slice(59, 70)]);
  pruefe("… passen alle, bleiben alle (31 Kandidaten → 31 Vorschläge)", wenige.length === 31);
});

// -------------------------------------------------------------------------
// 11. Was schon eingezeichnet ist (C12, Probegarten – Bauplan 8.10):
//     bekanntAusPlan und die Kette mit der Option „bekannt“
// -------------------------------------------------------------------------
// Ein kleiner künstlicher Garten für die Prüfung der Schnittstelle (einmal).
let kleinerGartenAblage = null;
function kleinerGarten() {
  if (!kleinerGartenAblage) {
    const e = L.eingabe("gezeichnetesBeet");
    kleinerGartenAblage = { e, r: A.analyseRaster(e.bild, { gitter: e.gitter, grundstueck: e.grundstueck, gebaeude: e.gebaeude }) };
  }
  return kleinerGartenAblage;
}
const rundUtm = (z) => Math.round(z * 100) / 100;
const rund = (z, n = 2) => Number(z.toFixed(n));
const nachLL = (ring) => ring.map((p) => proj4("EPSG:25832", "EPSG:4326", p));
const nachUtmRing = (coords) => coords.map((p) => proj4("EPSG:4326", "EPSG:25832", p));

await teil("Teil 11a (C12: bekanntAusPlan)", async () => {
  // Je Typ eine Fläche an einer eigenen Stelle (Westkante 3 · Nummer), dazu
  // ein Rest-Rasen, ein Baum, Hecke, Zaun und Unbrauchbares.
  const typen = ["beet", "terrasse", "weg", "stellplatz", "pool", "haus", "gartenhaus", "gewaechshaus", "carport", "garage", "ueberdachung", "rasen", "drache"];
  const plan = [
    ...typen.map((typ, i) => planFlaeche(typ, 3 * i, 0, 3 * i + 2, 2)),
    restRasen(-5, -5, 50, 50), planBaum(5, 10, 3), planLinie("hecke", [0, 20], [10, 20]), planLinie("zaun", [0, 22], [10, 22]),
    null, { typ: "beet", art: "flaeche", coords: [P(1, 2)] }, { typ: "beet", art: "kreis", center: P(1, 1), radius: 1 },
  ];
  const b = FV.bekanntAusPlan(plan);
  const typenIn = (ringe) => ringe.map((ring) => typen[Math.round((Math.min(...ring.map((p) => p[0])) - OST0) / 3)]).sort();
  pruefe("bekanntAusPlan: je Familie (rasen, befestigt, pool) und für die Beete (beete, seit der Prüfung von C12) eine Liste von Ringen in UTM", gleich(Object.keys(b).sort(), ["beete", "befestigt", "pool", "rasen"]) && Object.values(b).every((l) => Array.isArray(l) && l.every((r) => r.length >= 4 && r.every((p) => p.length === 2 && p[0] > 450000 && p[1] > 5700000))));
  pruefe("… für den Rasen alles, was im Plan darüber liegt: Beet, Terrasse, Weg, Stellplatz, Pool und alle Gebäude – nicht der gezeichnete Rasen (dieselbe Familie), nicht der Rest-Rasen, kein Baum, keine Linie, nichts Unbekanntes", gleich(typenIn(b.rasen), ["beet", "carport", "garage", "gartenhaus", "gewaechshaus", "haus", "pool", "stellplatz", "terrasse", "ueberdachung", "weg"]), typenIn(b.rasen).join(", "));
  pruefe("… für Befestigtes immer die Gebäude – nicht Terrasse, Weg und Stellplatz (dieselbe Familie), nicht der Pool (die Terrasse geht unter ihm durch), nicht der Rasen (er liegt darunter); das Beet steht seit der Prüfung von C12 für sich unter „beete“ (nur ohne Sommerbild, die Kante nachgezogen – flaechen.js)", gleich(typenIn(b.befestigt), ["carport", "garage", "gartenhaus", "gewaechshaus", "haus", "ueberdachung"]) && gleich(typenIn(b.beete), ["beet"]), `${typenIn(b.befestigt).join(", ")} · beete: ${typenIn(b.beete).join(", ")}`);
  pruefe("… für den Pool nur die Gebäude", gleich(typenIn(b.pool), ["carport", "garage", "gartenhaus", "gewaechshaus", "haus", "ueberdachung"]), typenIn(b.pool).join(", "));
  const beetRing = b.beete.find((r) => Math.min(...r.map((p) => p[0])) < OST0 + 1);
  const soll = ringUtm(0, 0, 2, 2);
  pruefe("… die Ringe geschlossen und genau die gezeichnete Fläche (Ecken auf 1 cm)", !!beetRing && gleich(beetRing[0], beetRing[beetRing.length - 1]) && soll.slice(0, 4).every((q) => beetRing.some((p) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.01)) && Math.abs(Math.abs(U.ringFlaeche(beetRing)) - 4) < 0.01, JSON.stringify(beetRing && beetRing.map((p) => [rundUtm(p[0]), rundUtm(p[1])])));
  const fliege = FV.bekanntAusPlan([{ id: "f", typ: "beet", art: "flaeche", coords: [P(0, 0), P(4, 4), P(4, 0), P(0, 4), P(0, 0)] }]);
  const flaecheVon = (ringe) => ringe.reduce((s, r) => s + Math.abs(U.ringFlaeche(r)), 0);
  pruefe("… ein „über Kreuz“ gezeichnetes Beet (eine Fliege) mit beiden Schleifen – zusammen 8 m², wie in der Flächenbilanz", fliege.rasen.length === 2 && fliege.beete.length === 2 && fliege.befestigt.length === 0 && fliege.pool.length === 0 && Math.abs(flaecheVon(fliege.beete) - 8) < 0.05, `${fliege.beete.length} Ringe, ${rund(flaecheVon(fliege.beete), 2)} m²`);
  const leer = { rasen: [], befestigt: [], pool: [], beete: [] };
  pruefe("… ohne Plan oder nur mit Unbrauchbarem: vier leere Listen", gleich(FV.bekanntAusPlan(null), leer) && gleich(FV.bekanntAusPlan(undefined), leer) && gleich(FV.bekanntAusPlan([null, {}, { art: "flaeche", typ: "beet" }, { art: "flaeche", typ: "haus", coords: "x" }]), leer));
  pruefe("… jede Familie hat eigene Ringe (ändert man einen, bleiben die anderen Familien unberührt)", (() => { const c = FV.bekanntAusPlan([planFlaeche("haus", 0, 0, 4, 4)]); c.rasen[0][0][0] = 0; return c.befestigt[0][0][0] > 0 && c.pool[0][0][0] > 0; })());
  pruefe("… erkenneFlaechen nimmt das Ergebnis so, wie es ist (Option „bekannt“)", (() => { const { e, r } = kleinerGarten(); try { F.erkenneFlaechen(r, { jahreszeit: "sommer", grundstueck: e.grundstueck, gebaeude: e.gebaeude, bekannt: FV.bekanntAusPlan(plan) }); return true; } catch (fehler) { return String(fehler); } })() === true);
});

// (Noch Teil 11a, nach der Abnahme von C12) Was als Hecke, Zaun oder Baum
// bekannt ist, ist kein abgestelltes Auto: die Option „gehoelz“.
await teil("Teil 11a (C12, nach der Abnahme: gehoelzFuerAutos)", async () => {
  const nah = (q, x, y) => Math.hypot(q[0] - utm(x, y)[0], q[1] - utm(x, y)[1]) < 0.01;
  const hecke = (a, b, mehr = {}) => ({ ...planLinie("hecke", a, b), ...mehr });
  const plan = [
    hecke([0, 20], [10, 20], { breite: 1.6 }), hecke([0, 25], [3, 25]), planLinie("zaun", [0, 30], [10, 30]), planBaum(5, 10, 3),
    { ...planBaum(20, 10, 4), typ: "nachbarbaum" }, planFlaeche("beet", 0, 0, 4, 4), planFlaeche("haus", 10, 0, 14, 4),
    null, {}, { typ: "hecke", art: "linie", coords: [P(1, 1)] }, { typ: "hecke", art: "linie", coords: "x" }, { typ: "baum", art: "kreis", center: null, radius: 2 }, { typ: "baum", art: "kreis", center: P(1, 1), radius: 0 },
  ];
  const g = FV.gehoelzFuerAutos(plan, []);
  pruefe("gehoelzFuerAutos: aus dem Plan jede Hecke, jeder Zaun und jeder Baum (auch der Nachbarbaum) in UTM – keine Flächen, nichts Unbrauchbares", gleich(Object.keys(g).sort(), ["kreise", "linien"]) && g.linien.length === 3 && g.kreise.length === 2 && nah(g.linien[0].punkte[0], 0, 20) && nah(g.linien[0].punkte[1], 10, 20) && nah(g.kreise[0].mitte, 5, 10) && g.kreise[0].radius === 3 && g.kreise[1].radius === 4, JSON.stringify(g));
  pruefe("… eine Hecke mit ihrer Breite (1,6 m), ohne Angabe 0,8 m – auch eine kurze; ein Zaun 0,8 m", gleich(g.linien.map((l) => l.breite), [1.6, 0.8, 0.8]));
  pruefe("… eine unbrauchbare Breite (0, negativ, keine Zahl) zählt wie keine", [0, -1, "2", NaN, null].every((breite) => FV.gehoelzFuerAutos([hecke([0, 0], [10, 0], { breite })]).linien[0].breite === 0.8));
  // (Beim Einmischen der Hecken in echter Breite:) dieselbe Breite wie auf der
  // Karte und in der Flächenbilanz.
  const breiten = [0.3, 0.8, 1.6, 3.5];
  pruefe("… genau die Breite, mit der die Hecke auf der Karte und in der Flächenbilanz steht (heckenBreite in typen.js)", breiten.every((breite) => { const h = hecke([0, 0], [10, 0], { breite }); return FV.gehoelzFuerAutos([h]).linien[0].breite === T.heckenBreite(h); }), JSON.stringify(breiten.map((breite) => FV.gehoelzFuerAutos([hecke([0, 0], [10, 0], { breite })]).linien[0].breite)));
  pruefe("… ein Zaun bleibt bei 0,8 m, auch wenn aus einer breiten Hecke ein Zaun wurde", FV.gehoelzFuerAutos([{ ...planLinie("zaun", [0, 0], [10, 0]), breite: 2 }]).linien[0].breite === 0.8);
  // Die Funde der Höhen-Suche, so wie der Editor sie hat (ausErkennung)
  const funde = V.ausErkennung({
    hecken: [
      { linie: [utm(0, 40), utm(8, 40)], laenge: 8, hoehe: 1.8, breite: 1.4, seite: "innen", sicherheit: 0.7, merkmale: [] },
      { linie: [utm(0, 45), utm(3.2, 45)], laenge: 3.2, hoehe: 1.5, breite: 1.8, seite: "innen", sicherheit: 0.45, merkmale: [] },
    ],
    baeume: [{ mitte: utm(30, 30), radius: 2.5, hoehe: 7, sicherheit: 0.8, merkmale: [] }], gebaeude: [], nachbarbaeume: [],
  }, { stand: "2024-06-01", genau: "fein" });
  const f = FV.gehoelzFuerAutos([], funde);
  pruefe("… aus der Suche im Höhenmodell (Kandidaten von ausErkennung, noch ungeprüft): der Baum und die lange Hecke mit ihrer Breite", funde.length === 3 && f.kreise.length === 1 && nah(f.kreise[0].mitte, 30, 30) && f.linien.length === 1 && nah(f.linien[0].punkte[1], 8, 40) && f.linien[0].breite === 1.4, JSON.stringify(f));
  const kurz = funde.find((k) => k.objekt.art === "linie" && nah(FV.gehoelzFuerAutos([k.objekt]).linien[0].punkte[0], 0, 45));
  pruefe("… eine kurze „Hecke“ der Suche (3,2 m) zählt nicht – an der Grenze kann das selbst ein Auto sein; steht sie im Plan (bestätigt), zählt sie", f.linien.every((l) => !nah(l.punkte[0], 0, 45)) && !!kurz && FV.gehoelzFuerAutos([kurz.objekt], [kurz]).linien.length === 1);
  const leer = { linien: [], kreise: [] };
  pruefe("… ohne Plan und ohne Funde: leere Listen", [FV.gehoelzFuerAutos(null, null), FV.gehoelzFuerAutos(undefined), FV.gehoelzFuerAutos([], [null, {}])].every((x) => gleich(x, leer)));
  const { e, r } = kleinerGarten();
  pruefe("… erkenneFlaechen nimmt das Ergebnis so, wie es ist (Option „gehoelz“)", (() => { try { F.erkenneFlaechen(r, { jahreszeit: "sommer", grundstueck: e.grundstueck, gebaeude: e.gebaeude, gehoelz: FV.gehoelzFuerAutos(plan, funde) }); return true; } catch { return false; } })());
});
await teil("Teil 11b (C12: die Kette mit dem gezeichneten Beet)", async () => {
  // Der Fall „gezeichnetesBeet“ (luftbild-kuenstlich.mjs): Rasen im März, ein
  // Pflanzstreifen aus kahler Erde entlang zweier Grenzen (sieht aus wie
  // Pflaster), darin Bodendecker; die Nutzerin hat ihn als Beet gezeichnet.
  // Die Kette wie im Einbau: bekanntAusPlan → erkenneFlaechen → ausFlaechen
  // → ordne mit dem Plan.
  const { e, r } = kleinerGarten();
  const beetUtm = L.BEET_GEZEICHNET.map((p) => e.szene.zuUtm(p));
  const plan = [{ id: "beet-1", typ: "beet", art: "flaeche", coords: nachLL(beetUtm) }];
  const opt = { jahreszeit: F.jahreszeitVon(e.flug.datum), flug: e.flug, grundstueck: e.grundstueck, gebaeude: e.gebaeude };
  const kette = (bekannt) => FV.ordne(FV.ausFlaechen(F.erkenneFlaechen(r, { ...opt, bekannt }), { flug: e.flug, mitInfrarot: r.mitInfrarot }), { objekte: plan, erledigt: [] });
  const beetM = L.maskeAusRingen(r, [beetUtm]);
  const wegM = L.maskeAusRingen(r, e.wahrheit.flaechen.filter((f) => f.name === "weg").map((f) => f.ring));
  const maskeVon = (v) => L.maskeAusRingen(r, [nachUtmRing(v.objekt.coords)]);
  const imBeet = (liste) => liste.reduce((s, v) => { const m = maskeVon(v); let n = 0; for (let k = 0; k < m.length; k++) if (m[k] && beetM[k]) n++; return s + n * 0.15 * 0.15; }, 0);
  const befestigt = (liste) => liste.filter((v) => FV.FAMILIE[v.objekt.typ] === "befestigt");
  const rasen = (liste) => liste.filter((v) => v.objekt.typ === "rasen");
  const mit = kette(FV.bekanntAusPlan(plan)), ohne = kette(null);
  const wegDa = (liste) => liste.some((v) => v.objekt.typ === "weg" && L.iouMasken(maskeVon(v), wegM) >= 0.7);
  const text = (liste) => liste.map((v) => `${v.objekt.typ} ${rund(M.objektFlaeche(v.objekt), 1)}`).join(" · ");
  pruefe("C12, die Kette mit dem gezeichneten Beet: kein Vorschlag für Terrasse, Weg oder Stellplatz im Beet, kein Rasen-Vorschlag reicht hinein (höchstens 0,5 m²), der Weg im Rasen wird vorgeschlagen", befestigt(mit).every((v) => L.anteilMaske(maskeVon(v), beetM) <= 0.2) && imBeet(befestigt(mit)) <= 0.5 && imBeet(rasen(mit)) <= 0.5 && rasen(mit).length >= 1 && wegDa(mit), `${text(mit)} – Rasen im Beet ${rund(imBeet(rasen(mit)), 2)} m²`);
  pruefe("… ohne „bekannt“ (nur „schon im Plan“): Der Streifen entfällt schon, weil das Beet Befestigtes abdeckt – aber der Rasen reicht hinein (mindestens 4 m²): der zweite Fehler aus dem Probegarten, den nur „bekannt“ behebt", befestigt(ohne).every((v) => L.anteilMaske(maskeVon(v), beetM) <= 0.2) && imBeet(rasen(ohne)) >= 4 && wegDa(ohne), `${text(ohne)} – Rasen im Beet ${rund(imBeet(rasen(ohne)), 2)} m²`);
  pruefe("… im Winterbild bleibt alles einzeln: jeder Rasen in Runde 2 mit „winterbild“, der Weg ohnehin", mit.length >= 2 && mit.every((v) => FV.runde(v) === 2) && rasen(mit).every((v) => v.merkmale.includes("winterbild") && v.sicherheit <= 0.55));
});

await teil("Teil 11c (C12: die Terrasse geht unter dem gezeichneten Pool durch)", async () => {
  // Der Fall „familie“ – die Nutzerin hat alles eingezeichnet, was dort
  // steht: Terrasse mit dem Pool darin, Weg, Stellplatz, Kies- und
  // Holzterrasse, das Erde-Beet, die Gebäude des Katasters, den Baum.
  const e = L.eingabe("familie");
  const r = A.analyseRaster(e.bild, { gitter: e.gitter, grundstueck: e.grundstueck, gebaeude: e.gebaeude });
  const lokal = (punkte) => nachLL(punkte.map((p) => e.szene.zuUtm(p)));
  const rechteck = (x0, y0, x1, y1) => lokal([[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]);
  const pool = { id: "p", typ: "pool", art: "flaeche", coords: rechteck(6.5, 22.5, 10.5, 25) };
  const plan = [
    { id: "t", typ: "terrasse", art: "flaeche", coords: rechteck(3, 21, 12, 26) }, pool,
    { id: "w", typ: "weg", art: "flaeche", coords: lokal([[1, 0], [2, 0], [2, 10], [8, 10], [8, 11], [1, 11], [1, 0]]) },
    { id: "s", typ: "stellplatz", art: "flaeche", coords: lokal([[12.5, 0], [19, 0], [19, 2], [16, 2], [16, 6], [12.5, 6], [12.5, 0]]) },
    { id: "k", typ: "terrasse", art: "flaeche", coords: rechteck(15.5, 9.5, 19, 12.5) },
    { id: "h", typ: "terrasse", art: "flaeche", coords: rechteck(15, 21.5, 19, 25.5) },
    { id: "b", typ: "beet", art: "flaeche", coords: rechteck(15, 14, 19, 16) },
    ...e.gebaeude.map((g, i) => ({ id: "g" + i, typ: i ? "garage" : "haus", art: "flaeche", coords: nachLL(g) })),
    { id: "baum", typ: "baum", art: "kreis", center: proj4("EPSG:25832", "EPSG:4326", e.szene.zuUtm([7.5, 28.4])), radius: 2.2 },
  ];
  const opt = { jahreszeit: F.jahreszeitVon(e.flug.datum), flug: e.flug, grundstueck: e.grundstueck, gebaeude: e.gebaeude };
  const bekannt = FV.bekanntAusPlan(plan);
  const erg = F.erkenneFlaechen(r, { ...opt, bekannt });
  const terrasseM = L.maskeAusRingen(r, [nachUtmRing(plan[0].coords)]);
  const groessteTerrasse = (x) => x.befestigt.filter((f) => L.anteilMaske(L.maskeAusRingen(r, [f.ring]), terrasseM) > 0.5).reduce((a, f) => (!a || f.flaeche > a.flaeche ? f : a), null);
  const t = groessteTerrasse(erg);
  pruefe("C12 (familie, der ganze Plan gezeichnet): die Terrasse um den Pool bleibt EIN Fund samt der Fläche unter dem Pool (rund 41 m², ohne „geteilt“) – der gezeichnete Pool ist für Befestigtes nicht bekannt", !!t && t.typ === "terrasse" && t.flaeche >= 38 && !t.merkmale.includes("geteilt"), t ? `${t.typ} ${rund(t.flaeche, 1)} m² ${t.merkmale.join(",")}` : "keine");
  const falsch = F.erkenneFlaechen(r, { ...opt, bekannt: { ...bekannt, befestigt: [...bekannt.befestigt, nachUtmRing(pool.coords)] } });
  const tf = groessteTerrasse(falsch);
  pruefe("… Gegenprobe (absichtlich falsch): wäre der Pool für Befestigtes bekannt, zerfiele die Terrasse um ihn in Stücke (das größte unter 30 m²)", !tf || tf.flaeche < 30, tf ? `${tf.typ} ${rund(tf.flaeche, 1)} m²` : "keine");
  const gezeichnet = L.maskeAusRingen(r, plan.filter((o) => o.art === "flaeche").map((o) => nachUtmRing(o.coords)));
  const aufGezeichnetem = erg.rasen.map((f) => L.anteilMaske(L.maskeAusRingen(r, [f.ring]), gezeichnet));
  const offen = FV.ordne(FV.ausFlaechen(erg, { flug: e.flug, mitInfrarot: r.mitInfrarot }), { objekte: plan, erledigt: [] });
  pruefe("… kein Rasen liegt auf einer gezeichneten Fläche (höchstens 0,5 %, der Randbildpunkt), und mit dem Plan bleiben nur Rasen-Vorschläge übrig (alles andere ist eingezeichnet)", erg.rasen.length >= 1 && aufGezeichnetem.every((a) => a <= 0.005) && offen.length >= 1 && offen.every((v) => v.objekt.typ === "rasen"), `${aufGezeichnetem.map((a) => `${rund(100 * a, 2)} %`).join(", ")} · ${offen.map((v) => v.objekt.typ).join(", ")}`);
});

await teil("Teil 11d (C12 nach der Prüfung: Beete am Pflaster – die Kette)", async () => {
  // Die Fälle „beetAmPflasterWinter“ und „…Sommer“ (luftbild-kuenstlich.mjs):
  // Beete an einem Stellplatz, einer Terrasse und einem 1 m breiten Weg, dazu
  // ein Weg mitten durch ein Beet. Die Nutzerin hat die Beete 0,45 m über
  // das Pflaster gezeichnet (am Handy leicht so – das Beet liegt im Plan
  // unter dem Pflaster). Die Kette wie im Einbau: bekanntAusPlan →
  // erkenneFlaechen → ausFlaechen → ordne mit dem Plan. Vorher (C12)
  // schnitt das Beet den Weg ganz ab, im Sommer auch, und der Weg durchs Beet
  // kam nie.
  const ergebnis = {};
  for (const jz of ["Winter", "Sommer"]) {
    const e = L.eingabe("beetAmPflaster" + jz);
    const r = A.analyseRaster(e.bild, { gitter: e.gitter, grundstueck: e.grundstueck, gebaeude: e.gebaeude });
    const plan = ["stellplatz", "terrasse", "weg", "wegImBeet"].map((st, i) => ({ id: "beet-" + i, typ: "beet", art: "flaeche", coords: nachLL(L.beetGezeichnet(st, 0.45).map((p) => e.szene.zuUtm(p))) }));
    const opt = { jahreszeit: F.jahreszeitVon(e.flug.datum), flug: e.flug, grundstueck: e.grundstueck, gebaeude: e.gebaeude, bekannt: FV.bekanntAusPlan(plan) };
    const offen = FV.ordne(FV.ausFlaechen(F.erkenneFlaechen(r, opt), { flug: e.flug, mitInfrarot: r.mitInfrarot }), { objekte: plan, erledigt: [] });
    // je Stelle: die befestigten Vorschläge zu mehr als der Hälfte auf dem
    // wahren Pflaster, zusammen – ihre IoU damit
    const iou = (name) => {
      const w = L.maskeAusRingen(r, e.wahrheit.flaechen.filter((f) => f.name === name).map((f) => f.ring)), u = new Uint8Array(w.length);
      for (const v of offen) {
        if (FV.FAMILIE[v.objekt.typ] !== "befestigt") continue;
        const m = L.maskeAusRingen(r, [nachUtmRing(v.objekt.coords)]);
        if (L.anteilMaske(m, w) > 0.5) for (let k = 0; k < m.length; k++) if (m[k]) u[k] = 1;
      }
      return L.iouMasken(u, w);
    };
    ergebnis[jz] = Object.fromEntries(["stellplatz", "terrasse", "weg", "wegImBeet"].map((st) => [st, iou(st)]));
  }
  const text = (jz) => Object.entries(ergebnis[jz]).map(([st, v]) => `${st} ${rund(v, 2)}`).join(", ");
  pruefe("C12 nach der Prüfung, die Kette im Winterbild: die Beete 0,45 m über das Pflaster gezeichnet – Stellplatz, Terrasse und Weg werden ganz vorgeschlagen (IoU ≥ 0,8); der Weg mitten durchs Beet nicht (im Winter sieht er aus wie die Erde um ihn – eine bekannte Grenze)", ["stellplatz", "terrasse", "weg"].every((st) => ergebnis.Winter[st] >= 0.8), text("Winter"));
  pruefe("C12 nach der Prüfung, die Kette im Sommerbild: ebenso – und der Weg mitten durchs bepflanzte Beet wird vorgeschlagen (IoU ≥ 0,8)", ["stellplatz", "terrasse", "weg", "wegImBeet"].every((st) => ergebnis.Sommer[st] >= 0.8), text("Sommer"));
});

// -------------------------------------------------------------------------
// Deutsch: Komma statt Punkt (ein Tausenderpunkt wie „9.000“ ist richtig),
// Anführungszeichen „…“
// -------------------------------------------------------------------------
{
  const ohneTausender = (x) => x.replace(/\d{1,3}(?:\.\d{3})+(?!\d)/g, "1");
  const mitPunkt = alleTexte.filter((x) => /\d\.\d/.test(ohneTausender(x)));
  pruefe(`Alle ${alleTexte.length} Texte dieses Tests: Dezimalzahlen mit Komma (kein „7.5“, ein Tausenderpunkt „9.000“ ist richtig), keine geraden Anführungszeichen`, alleTexte.length > 1000 && mitPunkt.length === 0 && alleTexte.every((x) => !/["']/.test(x)), mitPunkt.slice(0, 3).join(" | "));
}

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
