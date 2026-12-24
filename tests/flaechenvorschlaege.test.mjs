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
//      (auch Pool in gezeichneter Terrasse und Rest-Rasen), „schon
//      beantwortet“ per Innenpunkt und Familie, neueres Flugdatum;
//   4. runde, ladung, gesamtzahl – auch nach dem Lesen mit gaerten.js
//      (bereinigeVorschlaege; Merkmale, die gaerten.js erst ab C7 kennt,
//      stehen als „HINWEIS (offen)“ in der Ausgabe);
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
//      Platten, kaum Grün.
// Jeder Teil läuft für sich: Wirft darin etwas, zählt das als gescheiterte
// Prüfung, und der Test läuft weiter bis zum ERGEBNIS.
// Aufruf: npm test (oder node tests/flaechenvorschlaege.test.mjs)
// =========================================================================
import { isDeepStrictEqual as gleich } from "node:util";
import polygonClipping from "polygon-clipping";
import proj4 from "proj4";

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
// Ein Vorschlag (wie ordne ihn liefert) für die Texte.
const vorschlag = (typ, x0, y0, x1, y1, merkmale = [], mehr = {}) => ({ id: "vb-test", rang: 1, ...kandidat(typ, x0, y0, x1, y1, { merkmale }), ...mehr });

// -------------------------------------------------------------------------
// 1. Was der Baustein anbietet
// -------------------------------------------------------------------------
await teil("Teil 1 (Angebot)", async () => {
  const wieTeilA = ["ordne", "ladung", "runde", "gesamtzahl", "alsObjekt", "erledige", "entfallenDurch", "antwortZahlen", "titel", "titelTeile", "standAngabe", "begruendung", "etikett", "status", "bilanzZeile"];
  const werteWieTeilA = ["KNOEPFE", "LEISTE", "LAENGSTE_TEXTE", "STATUS_VORNE", "ANTWORTEN", "MERKMALE_JE_TYP"];
  pruefe("Gleiche Schnittstelle wie vorschlaege.js (Festlegung D): dieselben Namen für Ordnen, Runden, Antworten und Texte", wieTeilA.every((n) => typeof FV[n] === "function" && typeof V[n] === "function") && werteWieTeilA.every((n) => FV[n] && V[n]), wieTeilA.filter((n) => typeof FV[n] !== "function").join(", "));
  const funktionen = [...wieTeilA, "ausFlaechen", "neuerZustand", "vorpruefeTipp", "maskeDarueber", "zauberstabObjekte", "tippText", "hinweisNachSuche", "standKurz"];
  const werte = [...werteWieTeilA, "STANDARD", "TEIL_NAME", "TYPEN_B", "FAMILIE", "MERKMALE_B"];
  pruefe("… und dazu genau diese (Bauplan 2.5): ausFlaechen, neuerZustand, vorpruefeTipp, maskeDarueber, zauberstabObjekte, tippText, hinweisNachSuche, standKurz", funktionen.every((n) => typeof FV[n] === "function") && gleich(Object.keys(FV).sort(), [...funktionen, ...werte].sort()), Object.keys(FV).sort().join(", "));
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
  pruefe("… Herkunft { quelle: „luftbild“, stand: Flugdatum }; ort = der Innenpunkt des Funds (nicht die Mitte der Ecken)", k.every((x) => gleich(x.objekt.herkunft, { quelle: "luftbild", stand: STAND })) && abstand(vonLngLat(r.ort), [10, 5]) < 0.001);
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

  const zwei = FV.ausFlaechen(ergebnis(funde), { flug: { datum: STAND, kacheln: [{ kachel: "450_5744", datum: WINTER }, { kachel: "451_5744", datum: STAND }], einheitlich: false }, mitInfrarot: true });
  pruefe("Zwei Flüge (einheitlich false): Rasen mit „gemischt“ und höchstens 0,55", gleich(zwei[0].merkmale, ["gemischt", "schatten"]) && zwei[0].sicherheit === 0.55);
  // Das Flugdatum je Fund: das der Kachel unter seinem Innenpunkt.
  const jeKachel = FV.ausFlaechen(ergebnis([fund("rasen", -12, 0, -2, 10), fund("rasen", 2, 0, 12, 10), fund("terrasse", -8, 12, -2, 16)]), { flug: { datum: STAND, kacheln: [{ kachel: "450_5744", datum: WINTER }, { kachel: "451_5744", datum: STAND }], einheitlich: false }, mitInfrarot: true });
  pruefe("… der Stand ist das Flugdatum der Luftbild-Kachel unter dem Innenpunkt: westlich von Ost 451000 Winter (dort auch „winterbild“), östlich Sommer", jeKachel[0].objekt.herkunft.stand === WINTER && gleich(jeKachel[0].merkmale, ["winterbild", "gemischt"]) && jeKachel[1].objekt.herkunft.stand === STAND && gleich(jeKachel[1].merkmale, ["gemischt"]) && jeKachel[2].objekt.herkunft.stand === WINTER, JSON.stringify(jeKachel.map((x) => [x.objekt.herkunft.stand, x.merkmale])));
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
  pruefe("… danach (Runde 2) die übrigen nach Sicherheit: Terrasse 1, Pool 0,99, die zwei übrigen sicheren Rasen 0,75 (ab Nummer 11 nicht mehr Runde 1), unsicherer Rasen 0,59, Winter-Rasen 0,55", gleich(nachher.map((v) => [v.objekt.typ, v.sicherheit]), [["terrasse", 1], ["pool", 0.99], ["rasen", 0.75], ["rasen", 0.75], ["rasen", 0.59], ["rasen", 0.55]]) && nachher.every((v) => FV.runde(v) === 2), JSON.stringify(nachher.map((v) => [v.objekt.typ, v.sicherheit])));
  pruefe("Befestigtes und Pool nie in Runde 1 – auch mit Sicherheit 1 und Nummer 1 (eine feste Regel nach Typ, F2)", ["terrasse", "weg", "stellplatz", "pool"].every((typ) => FV.runde({ ...vorschlag(typ, 0, 0, 2, 2), sicherheit: 1, rang: 1 }) === 2) && FV.ordne([kandidat("terrasse", 0, 0, 2, 2, { sicherheit: 1 })]).every((v) => FV.runde(v) === 2));
  pruefe("… ein Rasen mit „winterbild“, „ohne-infrarot“ oder „gemischt“ nie in Runde 1 – auch mit Sicherheit 0,9; ordne setzt ihn auf höchstens 0,55 (Festlegung F)", ["winterbild", "ohne-infrarot", "gemischt"].every((m) => { const v = FV.ordne([kandidat("rasen", 0, 0, 5, 5, { sicherheit: 0.9, merkmale: [m] })])[0]; return v.sicherheit === 0.55 && FV.runde(v) === 2 && FV.runde({ ...v, sicherheit: 0.9 }) === 2; }));
  const ohneF1 = FV.ordne(kandidaten, { einstellungen: { alleUebernehmenRasen: false } });
  pruefe("alleUebernehmenRasen false (F1 abgeschaltet): kein Vorschlag in Runde 1, die Ladung ist Runde 2", ohneF1.every((v) => FV.runde(v, { alleUebernehmenRasen: false }) === 2) && FV.ladung(ohneF1, { alleUebernehmenRasen: false }).runde === 2);
  const viele = FV.ordne(bis(1, 80).map((i) => kandidat("terrasse", (i % 10) * 4, Math.floor(i / 10) * 4, (i % 10) * 4 + 2, Math.floor(i / 10) * 4 + 2, { sicherheit: 0.5 + i / 200 })));
  pruefe("Höchstens 60 je Garten: aus 80 Kandidaten die 60 sichersten, Nummern 1 bis 60", viele.length === 60 && viele[0].sicherheit === 0.9 && viele[59].sicherheit === 0.605 && gleich(viele.map((v) => v.rang), bis(1, 60)), `${viele.length}: ${viele[0].sicherheit} … ${viele[59].sicherheit}`);
  const gemischt = FV.ordne([kandidat("rasen", 0, 0, 5, 5, { sicherheit: 2, merkmale: ["kies", "geteilt", "kies"] }), { ...kandidat("pool", 0, 0, 3, 3), ort: undefined }, kandidat("beet", 0, 0, 3, 3), { quelle: "luftbild", objekt: { typ: "rasen", art: "kreis", center: P(1, 1), radius: 2 } }, null]);
  pruefe("Unbrauchbare Kandidaten fallen weg (Beet, Kreis, null); Sicherheit außerhalb 0…1 gilt als 0,5; Merkmale je Typ; fehlt der Ort, ist er der Innenpunkt", gemischt.length === 2 && gemischt[0].sicherheit === 0.9 && gemischt[1].sicherheit === 0.5 && gleich(gemischt[1].merkmale, ["geteilt"]) && abstand(vonLngLat(gemischt[0].ort), [1.5, 1.5]) < 0.01, JSON.stringify(gemischt.map((v) => [v.objekt.typ, v.sicherheit, v.merkmale])));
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
  pruefe("… eine Terrasse unter einem gezeichneten Beet oder Rasen bleibt (sie liegt im Plan darüber), unter einem gezeichneten Pool entfällt sie", !imPlan(kandidat("terrasse", 0, 0, 4, 4), [planFlaeche("beet", 0, 0, 4, 4)]) && !imPlan(kandidat("terrasse", 0, 0, 4, 4), [planFlaeche("rasen", 0, 0, 4, 4)]) && imPlan(kandidat("terrasse", 0, 0, 4, 4), [planFlaeche("pool", 0, 0, 4, 4)]));
  const rest = restRasen(-5, -5, 50, 50);
  const mitRest = FV.ordne([rasen, kandidat("rasen", 20, 20, 25, 25), kandidat("terrasse", 30, 30, 34, 34), pool], { objekte: [rest] });
  pruefe("Gibt es einen Rest-Rasen, entfallen alle Rasen-Kandidaten; Befestigtes und Pool bleiben – der Rest-Rasen zählt nicht als „schon im Plan“", gleich(mitRest.map((v) => v.objekt.typ).sort(), ["pool", "terrasse"]), mitRest.map((v) => v.objekt.typ).join(", "));

  // --- Ein voller Plan: Gegenprobe und Rechenzeit ---
  // 60 Flächen mit je 24 Ecken (wie übernommene Vorschläge), dazwischen und
  // darüber 120 Kandidaten. ordne verschneidet je Kandidat nur die Flächen,
  // deren Rechteck ihn berührt – die Gegenprobe verschneidet mit ALLEN
  // Flächen gleichen oder höheren Rangs.
  const kreisig = (cx, cy, r, n = 24) => { const q = bis(0, n - 1).map((i) => P(cx + r * Math.cos((2 * Math.PI * i) / n), cy + r * Math.sin((2 * Math.PI * i) / n))); return [...q, q[0]]; };
  const planTypen = ["rasen", "terrasse", "beet", "weg", "pool", "haus"];
  const vollerPlan = bis(0, 59).map((i) => ({ id: "p" + i, typ: planTypen[i % 6], art: "flaeche", coords: kreisig((i % 10) * 9 + 4, Math.floor(i / 10) * 9 + 4, 3.5 + (i % 3)) }));
  const vieleKandidaten = bis(0, 119).map((i) => ({ ...kandidat(["rasen", "terrasse", "pool", "weg"][i % 4], 0, 0, 1, 1), objekt: { typ: ["rasen", "terrasse", "pool", "weg"][i % 4], art: "flaeche", coords: kreisig((i % 12) * 7.5 + 3, Math.floor(i / 12) * 6 + 3, 2.5), herkunft: { quelle: "luftbild", stand: STAND } }, ort: undefined }));
  FV.ordne(vieleKandidaten.slice(0, 5), { objekte: vollerPlan }); // einmal anwärmen
  const t0 = performance.now();
  const voll = FV.ordne(vieleKandidaten, { objekte: vollerPlan, einstellungen: { offenMax: 1000 } });
  const ms = performance.now() - t0;
  const formFl = (form) => form.reduce((summe, v) => summe + M.polygonFlaeche(v), 0);
  const gegenprobe = vieleKandidaten.filter((k) => {
    const andere = vollerPlan.filter((o) => T.rangVon(o) >= T.rangVon(k.objekt)).map((o) => [o.coords]);
    const eigene = [[k.objekt.coords]];
    return !(formFl(polygonClipping.intersection(eigene, polygonClipping.union(...andere))) / formFl(eigene) > 0.5);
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
    kandidat("rasen", 0, 40, 8, 48, { sicherheit: 0.55, merkmale: ["winterbild"] }),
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
  const verloren = [...new Set(offen.flatMap((v) => v.merkmale).filter((m) => !G.VORSCHLAG_MERKMALE.includes(m)))];
  const winterGelesen = gelesen.offen.find((v) => v.sicherheit === 0.55);
  if (verloren.length) hinweisOffen(`gaerten.js kennt die Merkmale von Teil B noch nicht (${FV.MERKMALE_B.filter((m) => !G.VORSCHLAG_MERKMALE.includes(m)).join(", ")}) – sie fallen beim Lesen weg, bis C7 sie an VORSCHLAG_MERKMALE anhängt. Der Winter-Rasen bleibt trotzdem einzeln (Sicherheit 0,55); seine Begründung lautet bis dahin aber „${FV.begruendung(winterGelesen)}“ statt „${FV.begruendung(offen.find((v) => v.sicherheit === 0.55))}“.`);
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
  pruefe("… gemischt: „Das Luftbild stammt hier aus zwei Flügen – bitte genau prüfen.“", b("rasen", ["gemischt"]) === "Das Luftbild stammt hier aus zwei Flügen – bitte genau prüfen.");
  pruefe("… schatten: „Grün und flach, zum Teil im Schatten – der Rand kann abweichen.“", b("rasen", ["schatten"]) === "Grün und flach, zum Teil im Schatten – der Rand kann abweichen.");
  pruefe("… unter-baum: „Grün und flach, unter den Bäumen angenommen. Auch Beet möglich.“", b("rasen", ["unter-baum"]) === "Grün und flach, unter den Bäumen angenommen. Auch Beet möglich.");
  pruefe("… geteilt: „Teil einer größeren Rasenfläche – geteilt, damit sie gut zu bearbeiten ist.“", b("rasen", ["geteilt"]) === "Teil einer größeren Rasenfläche – geteilt, damit sie gut zu bearbeiten ist.");
  // flaechen.js bestimmt „schatten“ und „unter-baum“ für die ganze Fläche,
  // bevor sie geteilt wird – ein Teil ganz in der Sonne erbt „schatten“.
  pruefe("… ein geteiltes Teil spricht von der größeren Fläche: „Teil einer größeren Rasenfläche, zum Teil im Schatten – …“ / „…, zum Teil unter Bäumen angenommen. Auch Beet möglich.“", b("rasen", ["schatten", "geteilt"]) === "Teil einer größeren Rasenfläche, zum Teil im Schatten – der Rand kann abweichen." && b("rasen", ["unter-baum", "geteilt"]) === "Teil einer größeren Rasenfläche, zum Teil unter Bäumen angenommen. Auch Beet möglich.");
  pruefe("… mehrere Merkmale: es zählt das erste in der Folge ohne-infrarot, winterbild, gemischt, schatten, kies, unter-baum, geteilt", b("rasen", ["geteilt", "unter-baum", "schatten", "gemischt", "winterbild", "ohne-infrarot"]).startsWith("Grün im Farbbild") && b("rasen", ["geteilt", "gemischt", "winterbild"], undefined, { quelle: "luftbild", stand: WINTER }).startsWith("Im Winterbild") && b("rasen", ["geteilt", "unter-baum", "gemischt"]).startsWith("Das Luftbild stammt") && b("rasen", ["unter-baum", "schatten"]).includes("im Schatten"));
  pruefe("Begründung Terrasse: „Nicht grün und flach, am Haus. Auch Kies, kahle Erde oder Schatten möglich.“ (ohne „am-haus“ ohne „, am Haus“)", b("terrasse", ["am-haus"]) === "Nicht grün und flach, am Haus. Auch Kies, kahle Erde oder Schatten möglich." && b("terrasse") === "Nicht grün und flach. Auch Kies, kahle Erde oder Schatten möglich.");
  pruefe("… kies: „Hell wie Kies – auch ein Kiesbeet möglich.“ (am Haus: „Hell wie Kies, am Haus – …“); geteilt: „Teil einer größeren befestigten Fläche – …“", b("terrasse", ["kies"]) === "Hell wie Kies – auch ein Kiesbeet möglich." && b("terrasse", ["am-haus", "kies"]) === "Hell wie Kies, am Haus – auch ein Kiesbeet möglich." && b("terrasse", ["geteilt"]) === "Teil einer größeren befestigten Fläche – geteilt, damit sie gut zu bearbeiten ist." && b("terrasse", ["geteilt", "kies"]).startsWith("Hell wie Kies"));
  pruefe("Begründung Weg: „Rund 1 m breit, nicht grün und flach. Auch Beeteinfassung oder Kies möglich.“ (Breite aus Fläche und Umfang, auf 0,5 m)", b("weg", [], [0, 0, 12, 1]) === "Rund 1 m breit, nicht grün und flach. Auch Beeteinfassung oder Kies möglich." && b("weg", [], [0, 0, 12, 1.4]).startsWith("Rund 1,5 m breit,") && b("weg", [], [0, 0, 12, 1.8]).startsWith("Rund 2 m breit,"));
  pruefe("… nie „0 m breit“ (0,2 m: „Rund 0,5 m breit“); kies: „Rund 1 m breit, hell wie Kies – auch Kiesstreifen oder Beeteinfassung möglich.“; geteilt: „Teil eines längeren Wegs – …“", b("weg", [], [0, 0, 12, 0.2]).startsWith("Rund 0,5 m breit,") && b("weg", ["kies"], [0, 0, 12, 1]) === "Rund 1 m breit, hell wie Kies – auch Kiesstreifen oder Beeteinfassung möglich." && b("weg", ["geteilt"], [0, 0, 12, 1]) === "Teil eines längeren Wegs – geteilt, damit er gut zu bearbeiten ist.");
  pruefe("Begründung Stellplatz: „Nicht grün und flach, an der Grenze. Auch Einfahrt oder Terrasse möglich.“ (ohne „an-grenze“ ohne „, an der Grenze“; kies: „Hell wie Kies, an der Grenze – …“)", b("stellplatz", ["an-grenze"]) === "Nicht grün und flach, an der Grenze. Auch Einfahrt oder Terrasse möglich." && b("stellplatz") === "Nicht grün und flach. Auch Einfahrt oder Terrasse möglich." && b("stellplatz", ["an-grenze", "kies"]) === "Hell wie Kies, an der Grenze – auch Kiesfläche oder Einfahrt möglich.");
  pruefe("Begründung Pool: „Hellblau und ohne Infrarot – vermutlich Wasser. Auch eine blaue Plane möglich.“", b("pool") === "Hellblau und ohne Infrarot – vermutlich Wasser. Auch eine blaue Plane möglich.");
  pruefe("… ohne Infrarotbild gerechnet: ehrlich „Hellblau – vermutlich Wasser (ohne Infrarotbild geprüft). Auch eine blaue Plane möglich.“", b("pool", ["ohne-infrarot"]) === "Hellblau – vermutlich Wasser (ohne Infrarotbild geprüft). Auch eine blaue Plane möglich.");
  pruefe("… unbekannte Merkmale zählen nicht (am Pool „kies“); kein Vorschlag: leer", b("pool", ["kies"]) === b("pool") && FV.begruendung(null) === "" && FV.begruendung({}) === "" && FV.begruendung({ objekt: { typ: "baum", art: "kreis" } }) === "");
  pruefe("Etikett: „Vorschlag 3“ (wie Teil A)", t(FV.etikett({ rang: 3 })) === "Vorschlag 3");

  // Statuszeile
  const s = (art, nummer, gesamt, schmal) => t(FV.status(art, { nummer, gesamt }, { schmal }));
  pruefe("Statuszeile: „Rasen und Wege: 3 Vorschläge – zählen erst nach „Stimmt““ · bei einem: „Rasen und Wege: 1 Vorschlag – zählt erst nach „Stimmt““", s("start", undefined, 3) === "Rasen und Wege: 3 Vorschläge – zählen erst nach „Stimmt“" && s("start", undefined, 1) === "Rasen und Wege: 1 Vorschlag – zählt erst nach „Stimmt“");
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
  pruefe("Hinweise: „Suche Rasen und Wege im Luftbild …“ · „Rasen und Wege: nichts Neues im Luftbild gefunden.“", t(H.sucheRasen) === "Suche Rasen und Wege im Luftbild …" && t(H.nichtsGefunden) === "Rasen und Wege: nichts Neues im Luftbild gefunden.");
  pruefe("… kaum Grün: „Im Winterbild ist kaum Grün zu sehen – darum keine Wege und Plätze, Rasen nur einzeln.“ (ohne bekanntes Flugdatum „Im Luftbild ist …“)", t(H.kaumGruen(true)) === "Im Winterbild ist kaum Grün zu sehen – darum keine Wege und Plätze, Rasen nur einzeln." && t(H.kaumGruen(false)) === "Im Luftbild ist kaum Grün zu sehen – darum keine Wege und Plätze, Rasen nur einzeln.");
  pruefe("… ohne Infrarot: „Das Infrarotbild passt nicht genau zum Farbbild – Rasen nur einzeln prüfen.“ · fehlt es ganz: „Das Infrarotbild ist gerade nicht abrufbar – …“", t(H.ohneInfrarot(false)) === "Das Infrarotbild passt nicht genau zum Farbbild – Rasen nur einzeln prüfen." && t(H.ohneInfrarot(true)) === "Das Infrarotbild ist gerade nicht abrufbar – Rasen nur einzeln prüfen.");
  pruefe("… „Das Luftbild ist gerade nicht abrufbar – Rasen und Wege später über „Automatisch ergänzen“.“ · „Ohne Höhenmodell sucht Grünriss keinen Rasen und keine Wege – später „Automatisch ergänzen“.“", t(H.nichtErreichbar) === "Das Luftbild ist gerade nicht abrufbar – Rasen und Wege später über „Automatisch ergänzen“." && t(H.ohneHoehen) === "Ohne Höhenmodell sucht Grünriss keinen Rasen und keine Wege – später „Automatisch ergänzen“.");
  pruefe("… zu groß: „Für so ein großes Grundstück sucht Grünriss keinen Rasen und keine Wege (Ausschnitt samt 15 m Rand höchstens 9.000 m²).“ – 9.000 = 400.000 Bildpunkte × 0,15 m × 0,15 m, 15 m = RAND_M", t(H.zuGross) === "Für so ein großes Grundstück sucht Grünriss keinen Rasen und keine Wege (Ausschnitt samt 15 m Rand höchstens 9.000 m²)." && Math.round(A.MAX_BILDPUNKTE * A.BILDPUNKT_M ** 2) === 9000 && A.RAND_M === 15);
  // Ehrlich? Ein quadratisches Grundstück, dessen Ausschnitt samt Rand knapp
  // unter 9.000 m² bleibt, bekommt Rasen und Wege; knapp darüber nicht
  // (Beleg im Bauplan: 64 m × 64 m geht, 65 m × 65 m ist zu groß).
  const geht = (seite, dx = 0) => { try { A.rahmenFuerBild([{ ring25832: [[400000 + dx, 5750000], [400000 + dx + seite, 5750000], [400000 + dx + seite, 5750000 + seite], [400000 + dx, 5750000 + seite], [400000 + dx, 5750000]] }]); return true; } catch (e) { if (e.grund === "zu-gross") return false; throw e; } };
  pruefe("… ehrlich: 64 m × 64 m (Ausschnitt samt Rand 94 m × 94 m = 8.836 m²) geht in jeder Lage, 65 m × 65 m (9.025 m²) nicht", [0, 0.01, 0.07, 0.14].every((dx) => geht(64, dx)) && !geht(65) && 94 * 94 <= 9000 && 95 * 95 > 9000);
  pruefe("Zauberstab: „Tippe in die Fläche – der Zauberstab fährt ihren Rand nach.“ · „Luftbild für den Zauberstab wird geladen …“ · „Keinen klaren Rand gefunden – „Kleiner“ oder selbst zeichnen.“", t(H.zStart) === "Tippe in die Fläche – der Zauberstab fährt ihren Rand nach." && t(H.zLaedt) === "Luftbild für den Zauberstab wird geladen …" && t(H.zKeineGrenze) === "Keinen klaren Rand gefunden – „Kleiner“ oder selbst zeichnen.");
  pruefe("… Vorschau: „Rasen, rund 120 m² – „Kleiner“, „Größer“ oder „Übernehmen“.“ (gerundet wie im Titel: „Terrasse, rund 4,5 m² – …“)", t(H.zVorschau("rasen", 120.4)) === "Rasen, rund 120 m² – „Kleiner“, „Größer“ oder „Übernehmen“." && t(H.zVorschau("terrasse", 4.4)) === "Terrasse, rund 4,5 m² – „Kleiner“, „Größer“ oder „Übernehmen“." && t(H.zVorschau("rasen", 1234)) === "Rasen, rund 1.234 m² – „Kleiner“, „Größer“ oder „Übernehmen“.");
  pruefe("… „Hier stand beim Höhenflug etwas über 0,5 m Hohes – ein Strauch? Form bitte prüfen.“ – 0,5 m = hinweisHoehe in zauberstab.js", t(H.zHoch) === "Hier stand beim Höhenflug etwas über 0,5 m Hohes – ein Strauch? Form bitte prüfen." && Z.STANDARD.hinweisHoehe === 0.5);
  pruefe("… „Tippe in dein Grundstück.“ · „Hier steht ein Gebäude – für Gebäude einen Gebäude-Typ wählen.“ · „Hier hat das Luftbild keine Daten – bitte selbst zeichnen.“", t(H.zAusserhalb) === "Tippe in dein Grundstück." && t(H.zGebaeude) === "Hier steht ein Gebäude – für Gebäude einen Gebäude-Typ wählen." && t(H.zKeineDaten) === "Hier hat das Luftbild keine Daten – bitte selbst zeichnen.");
  pruefe("… „Für so ein großes Grundstück gibt es keinen Zauberstab.“ · „Das Luftbild ist gerade nicht abrufbar – bitte später noch einmal.“ · „In 2 Flächen geteilt – je höchstens 24 Ecken.“ (24 = maxEcken in umriss.js)", t(H.zZuGross) === "Für so ein großes Grundstück gibt es keinen Zauberstab." && t(H.zNichtErreichbar) === "Das Luftbild ist gerade nicht abrufbar – bitte später noch einmal." && t(H.zGeteilt(2)) === "In 2 Flächen geteilt – je höchstens 24 Ecken." && U.STANDARD.maxEcken === 24 && Object.isFrozen(H));
  pruefe("tippText: der Hinweis zu jedem Grund, aus dem der Zauberstab einen Tipp ablehnt – unbekannt: null", FV.tippText("ausserhalb") === H.zAusserhalb && FV.tippText("gebaeude") === H.zGebaeude && FV.tippText("keine-daten") === H.zKeineDaten && FV.tippText("zu-gross") === H.zZuGross && FV.tippText("hoch") === null && FV.tippText("constructor") === null);
  const hs = FV.hinweisNachSuche;
  pruefe("hinweisNachSuche: zu groß · ohne Höhen · kaum Grün (Winterbild / Flugdatum unbekannt) · nichts gefunden · ohne Infrarot (passt nicht / fehlt) · sonst nichts (die Statuszeile genügt)",
    hs({ hinweise: ["zu-gross"] }) === H.zuGross && hs({ hinweise: ["keine-hoehen"] }) === H.ohneHoehen &&
    hs({ hinweise: ["kaum-gruen"], flug: flug(WINTER), zahl: 1 }) === H.kaumGruen(true) && hs({ hinweise: ["kaum-gruen"], flug: flug(null), zahl: 0 }) === H.kaumGruen(false) &&
    hs({ hinweise: [], zahl: 0 }) === H.nichtsGefunden && hs({ hinweise: ["ohne-infrarot"], zahl: 0 }) === H.nichtsGefunden &&
    hs({ hinweise: ["ohne-infrarot"], zahl: 3, decken: { decken: false, grund: "abweichung" } }) === H.ohneInfrarot(false) && hs({ hinweise: ["ohne-infrarot"], zahl: 3, decken: { decken: false, grund: "kein-infrarot" } }) === H.ohneInfrarot(true) &&
    hs({ hinweise: ["schwelle-fest"], zahl: 3 }) === null && hs() === H.nichtsGefunden);
  pruefe("Flächenbilanz wie Teil A (gezählt werden die offenen Vorschläge beider Teile): „Nicht mitgezählt: 9 offene Vorschläge“", t(FV.bilanzZeile(9)) === "Nicht mitgezählt: 9 offene Vorschläge" && FV.bilanzZeile(1) === "Nicht mitgezählt: 1 offener Vorschlag");

  // Die längsten Texte
  const LT = FV.LAENGSTE_TEXTE;
  const teile = ["leiste", "status", "statusSchmal", "titel", "stand", "begruendung", "knoepfe", "bilanz"];
  pruefe("LAENGSTE_TEXTE: je Stelle eine Liste (wie in vorschlaege.js, dazu statusSchmal), ohne Doppelte", gleich(Object.keys(LT), teile) && teile.every((x) => LT[x].length > 0 && LT[x].every((y) => typeof y === "string" && y.length > 0) && new Set(LT[x]).size === LT[x].length) && Object.keys(V.LAENGSTE_TEXTE).every((x) => teile.includes(x)), teile.map((x) => `${x} ${LT[x].length}`).join(", "));
  const laengster = (liste) => Math.max(...liste.map((x) => x.length));
  const flaechen = [...bis(5, 100).map((x) => x / 10), ...bis(10, 120), 999.4, 999.6, 1000, 1234, 5555, 8888, 9000];
  const titelAlle = [...["rasen", "terrasse", "stellplatz", "pool"].flatMap((typ) => flaechen.map((a) => FV.titel(vorschlag(typ, 0, 0, a, 1)))), ...[...bis(24, 100).map((x) => x / 10), ...bis(10, 150), 999, 1000, 4321, 9999].map((l) => FV.titel(vorschlag("weg", 0, 0, l, 0.8)))];
  const begr = [];
  for (const typ of FV.TYPEN_B) {
    const merkmalListen = [[], ...FV.MERKMALE_JE_TYP[typ].map((m) => [m]), ...FV.MERKMALE_JE_TYP[typ].flatMap((m, i) => FV.MERKMALE_JE_TYP[typ].slice(i + 1).map((n) => [m, n]))];
    for (const m of merkmalListen) {
      if (typ === "weg") for (const breit of bis(2, 19).map((x) => x / 10)) begr.push(FV.begruendung(vorschlag("weg", 0, 0, 20, breit, m)));
      else begr.push(FV.begruendung(vorschlag(typ, 0, 0, 5, 5, m)), FV.begruendung({ ...vorschlag(typ, 0, 0, 5, 5, m), objekt: { ...vorschlag(typ, 0, 0, 5, 5).objekt, herkunft: { quelle: "luftbild" } } }));
    }
  }
  const leiste = [...Object.values(FV.LEISTE).filter((x) => typeof x === "string"), H.kaumGruen(true), H.kaumGruen(false), H.ohneInfrarot(true), H.ohneInfrarot(false), ...bis(1, 999).map(H.zGeteilt), ...Object.keys(T.TYPEN).filter((x) => T.TYPEN[x].art === "flaeche").flatMap((typ) => flaechen.map((a) => H.zVorschau(typ, a)))];
  const status = bis(1, 60).flatMap((n) => [FV.status("start", { gesamt: n }), ...["nummer", ...Object.keys(FV.STATUS_VORNE)].map((art) => FV.status(art, { nummer: n, gesamt: 60 }))]);
  const statusSchmal = bis(1, 60).flatMap((n) => [FV.status("start", { gesamt: n }, { schmal: true }), ...["nummer", ...Object.keys(FV.STATUS_VORNE)].map((art) => FV.status(art, { nummer: n, gesamt: 60 }, { schmal: true }))]);
  const knoepfe = [...Object.values(FV.KNOEPFE).filter((x) => typeof x === "string" && x !== FV.KNOEPFE.ergaenzenTipp), ...bis(1, 10).map(FV.KNOEPFE.alle), ...bis(1, 260).map(FV.KNOEPFE.pruefen)];
  const bilanz = bis(1, 260).map(FV.bilanzZeile);
  pruefe("… kein Titel (Flächen von 0,5 bis 9.000 m², Wege von 2,4 bis 9.999 m) länger als der längste in „titel“", laengster(titelAlle) <= laengster(LT.titel), `${laengster(titelAlle)} ≤ ${laengster(LT.titel)}`);
  pruefe("… keine Begründung (jeder Typ, jedes Merkmal und jedes Paar, Wege 0,2 bis 1,9 m breit, mit und ohne Flugdatum) länger als die längste in „begruendung“", laengster(begr) <= laengster(LT.begruendung), `${laengster(begr)} ≤ ${laengster(LT.begruendung)}`);
  pruefe("… kein Hinweis (Vorschau jedes Flächen-Typs bis 9.000 m², bis 999 Teile) länger als der längste in „leiste“; keine Statuszeile (1 bis 60) länger als in „status“ bzw. „statusSchmal“", laengster(leiste) <= laengster(LT.leiste) && laengster(status) <= laengster(LT.status) && laengster(statusSchmal) <= laengster(LT.statusSchmal), `${laengster(leiste)} ≤ ${laengster(LT.leiste)}, ${laengster(status)} ≤ ${laengster(LT.status)}, ${laengster(statusSchmal)} ≤ ${laengster(LT.statusSchmal)}`);
  pruefe("… keine Beschriftung eines Knopfs (auch „Vorschläge prüfen (260)“ – beide Teile) und keine Zeile der Flächenbilanz (bis 260) länger als in „knoepfe“ bzw. „bilanz“", laengster(knoepfe) <= laengster(LT.knoepfe) && laengster(bilanz) <= laengster(LT.bilanz) && LT.bilanz.includes("Nicht mitgezählt: 260 offene Vorschläge"));
  // Zwei Zeilen am iPhone SE: so lang wie die längste Begründung von Teil A
  // (die ist für zwei Zeilen gebaut) – gemessen wird erst im Browser (C9).
  pruefe("Jede Begründung höchstens so lang wie die längste von Teil A (für zwei Zeilen am iPhone SE gebaut)", laengster(begr) <= laengster(V.LAENGSTE_TEXTE.begruendung), `${laengster(begr)} ≤ ${laengster(V.LAENGSTE_TEXTE.begruendung)} Zeichen`);
  // Die Ersatzform muss in eine Zeile bei 320 Bildpunkten passen. Annahme
  // bis zur Messung im Browser (C9): höchstens 32 Zeichen.
  pruefe("Die Ersatzform der Statuszeile ist nie länger als die normale und höchstens 32 Zeichen (Annahme für eine Zeile bei 320 Bildpunkten – im Browser messen, C9)", laengster(statusSchmal) <= 32 && bis(1, 60).every((n) => ["start", "nummer", ...Object.keys(FV.STATUS_VORNE)].every((art) => FV.status(art, { nummer: n, gesamt: 60 }, { schmal: true }).length <= FV.status(art, { nummer: n, gesamt: 60 }).length)), `${laengster(statusSchmal)} Zeichen: „${statusSchmal.reduce((a, x) => (x.length > a.length ? x : a))}“`);
  alleTexte.push(...Object.values(LT).flat(), ...titelAlle, ...begr, ...leiste, ...status, ...statusSchmal, ...knoepfe, ...bilanz);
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
  const t0 = performance.now();
  const kandidaten = FV.ausFlaechen(erg, { flug: e.flug, mitInfrarot: r.mitInfrarot });
  const haeuser = e.gebaeude.map((ring, i) => ({ id: "g" + i, typ: "haus", art: "flaeche", coords: ring.map(M.nachLngLat) }));
  const offen = FV.ordne(kandidaten, { objekte: haeuser, erledigt: [] });
  return { e, r, erg, kandidaten, offen, ms: performance.now() - t0 };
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
  pruefe("… mit Stand März 2026 und der Begründung „Im Winterbild schwächer grün – …“; die Statuszeile der ersten Ladung: „Einzeln prüfen · Rasen und Wege 1 von …“", r.every((v) => FV.standAngabe(v) === "Stand März 2026" && FV.begruendung(v) === "Im Winterbild schwächer grün – Rand und Fläche bitte prüfen.") && FV.status("runde2", { nummer: 1, gesamt: FV.gesamtzahl(offen) }) === `Einzeln prüfen · Rasen und Wege 1 von ${offen.length}`);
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
  pruefe("kachelgrenze: einheitlich false; alle Rasen mit „gemischt“, kein Rasen in Runde 1 (Bauplan 3.5)", e.flug.einheitlich === false && rasen.length >= 1 && rasen.every((v) => v.merkmale.includes("gemischt") && FV.runde(v) === 2) && FV.ladung(offen).runde === 2, rasen.map((v) => `${FV.titel(v)} ${v.merkmale} ${FV.standAngabe(v)}`).join(" | "));
  pruefe("… jeder Stand ist das Flugdatum der Kachel unter seinem Innenpunkt (westlich von Ost 451000 März 2026, östlich Juni 2025)", offen.every((v) => { const [o] = proj4("EPSG:4326", "EPSG:25832", v.ort); return v.objekt.herkunft.stand === (o < 451000 ? "2026-03-05" : "2025-06-18"); }));
});

await teil("Teil 9e (viele Platten)", async () => {
  const { kandidaten, offen, ms } = kette("viele");
  const r1 = offen.filter((v) => FV.runde(v) === 1), r2 = offen.filter((v) => FV.runde(v) === 2);
  const absteigend = (l) => l.every((v, i) => i === 0 || l[i - 1].sicherheit >= v.sicherheit);
  const alle = FV.ordne(kandidaten, { einstellungen: { offenMax: 1000 } });
  pruefe("viele (80 Platten im Rasen): höchstens 60 Vorschläge (Bauplan 3.5, über ordne) – Runde 1 vorn, darin und danach die sichersten zuerst; weg fallen die letzten der ganzen Folge", kandidaten.length > 60 && offen.length === 60 && alle.length === kandidaten.length && gleich(offen, [...r1, ...r2]) && absteigend(r1) && absteigend(r2) && gleich(offen.map((v) => v.objekt.coords), alle.slice(0, 60).map((v) => v.objekt.coords)), `${kandidaten.length} Kandidaten → ${offen.length} (Runde 1: ${r1.length})`);
  pruefe(`… ausFlaechen und ordne für ${kandidaten.length} Kandidaten zusammen höchstens 300 ms (gemessen ${Math.round(ms)} ms)`, ms <= 300);
});

await teil("Teil 9f (kaum Grün)", async () => {
  const { offen, erg, e } = kette("kahl");
  pruefe("kahl (familie im Februar): keine Terrassen, Wege und Stellplätze; der Hinweis „Im Winterbild ist kaum Grün zu sehen – …“", erg.hinweise.includes("kaum-gruen") && offen.every((v) => !["terrasse", "weg", "stellplatz"].includes(v.objekt.typ)) && FV.hinweisNachSuche({ hinweise: erg.hinweise, flug: e.flug, zahl: offen.length, decken: e.bild.decken }) === FV.LEISTE.kaumGruen(true), offen.map((v) => FV.titel(v)).join(" | "));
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
