// =========================================================================
// Test der Kette für Rasen und Wege (src/rasenwege.js) und ihres Laufs im
// Hintergrund (src/hintergrund.js) – ohne Browser, ohne Netz
// -------------------------------------------------------------------------
// Fahrplan-Schritt 4, Einbau C8: Teil B wird im Web Worker gerechnet, sonst
// in Häppchen. Geprüft:
//   - rechne (die Kette auf einmal) ergibt genau, was die Bausteine einzeln
//     ergeben – für die Szene des Luftbild-Nachbaus genau ERWARTET (Sommer
//     und Winter), mit Hinweisen, Flug, Deckung und Infrarot;
//   - rechneSchritte hält zwischen den Bausteinen und zwischen den
//     Familien der Flächen (Rasen, Befestigtes, Pools) an – mit demselben
//     Ergebnis; erkenneFlaechen und erkenneFlaechenSchritte rechnen
//     dasselbe;
//   - das Ergebnis sind einfache Daten (so kommt es aus dem Worker);
//   - (C12) was schon eingezeichnet ist („bekannt“), kommt bis zu
//     erkenneFlaechen – alle vier Listen, unverändert, im Worker wie in
//     Häppchen: Ein gezeichnetes Beet aus kahler Erde wird im Winterbild
//     kein „Weg“, der Stellplatz daneben wächst nicht hinein, und der Rasen
//     endet an ihm; ohne „bekannt“ geschieht genau das (Gegenprobe);
//   - (C12, nach der Abnahme) bekanntes Gehölz („gehoelz“) kommt ebenso bis
//     zu erkenneFlaechen: Eine kahle Hecke gilt nicht als abgestelltes Auto;
//   - rechneImHintergrund ohne Worker (hier in Node gibt es keinen): in
//     Häppchen – dazwischen kommt anderes an die Reihe (setTimeout), das
//     Ergebnis ist dasselbe; ein Abbruch vorher und mittendrin endet mit
//     „AbortError“ (ohne weiterzurechnen), ein Fehler in der Kette kommt
//     als Fehler an;
//   - mit einem nachgestellten Worker: Die Eingabe wird kopiert (nicht
//     übergeben – die Ablage behält das Luftbild), die Antwort kommt an,
//     ein Abbruch beendet ihn (terminate), startet er nicht (Fehler beim
//     Laden), rechnen die Häppchen weiter; meldet er einen Fehler der
//     Kette, kommt er als Fehler an;
//   - gitterKurz nimmt vom Höhengitter nur, was das Raster braucht.
// Dazu der Zauberstab im Hintergrund (Einbau C8 und C9 zusammen):
//   - zauberTipp und zauberForm (rasenwege.js) rechnen genau, was
//     zauberstab.js auf dem Raster rechnet – als einfache Daten; das Raster
//     wird je Gebäude-Satz gemerkt; eine Form zu einem älteren Tipp gibt es
//     nicht mehr;
//   - neuerZauberRechner (hintergrund.js) ohne Worker: auf der Seite, nach
//     dem nächsten Bild – dasselbe Ergebnis; mit dem echten Worker
//     (rasenwege-worker.js, hier in Node nachgestellt): dasselbe Ergebnis,
//     Luftbild und Höhen gehen EINMAL hinüber (kopiert), ein Fehler im
//     Programm kommt als Fehler an, fällt der Worker aus oder antwortet er
//     nicht, rechnet die Seite (auch „Kleiner“ / „Größer“ danach), beende()
//     beendet ihn, Wartendes scheitert mit „AbortError“.
// Aufruf: npm test (oder node tests/rasenwege.test.mjs)
// =========================================================================
import { createRequire } from "node:module";
import { isDeepStrictEqual as gleich } from "node:util";
import proj4 from "proj4";

const require = createRequire(import.meta.url);
const N = require("./luftbild-nachbau.cjs");
const HN = require("./hoehen-nachbau.cjs");
const A = await import(new URL("../src/analysebild.js", import.meta.url).href);
const H = await import(new URL("../src/hoehen.js", import.meta.url).href);
const F = await import(new URL("../src/flaechen.js", import.meta.url).href);
const FV = await import(new URL("../src/flaechenvorschlaege.js", import.meta.url).href);
const M = await import(new URL("../src/messen.js", import.meta.url).href);
const RW = await import(new URL("../src/rasenwege.js", import.meta.url).href);
const HG = await import(new URL("../src/hintergrund.js", import.meta.url).href);
const L = await import(new URL("./luftbild-kuenstlich.mjs", import.meta.url).href); // (nur die Maße: flaeche, anteilIn)

let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };
async function teil(name, ablauf) {
  try {
    await ablauf();
  } catch (fehler) {
    pruefe(`${name}: läuft ohne Absturz durch`, false, String((fehler && fehler.stack) || fehler).split("\n").slice(0, 3).join(" "));
  }
}

proj4.defs("EPSG:25832", "+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs");
const utm = ([x, y]) => [N.OST0 + x, N.NORD0 + y];
const rechteck = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(utm);
const h = N.SZENE.haus;
const HAUS = rechteck(h.x0, h.y0, h.x0 + h.breite, h.y0 + h.tiefe);
const PARCELS = [{ id: "test-1", ring25832: N.GRUNDSTUECK_RING }];
const PLAN = [{ id: "haus", typ: "haus", art: "flaeche", coords: HAUS.map(M.nachLngLat) }];
const kurz = (offen) => offen.map((v) => `${v.rang} ${FV.titel(v)}`);

// Die Eingabe wie im Editor: Luftbild (über den Nachbau), Höhen (über den
// Höhen-Nachbau), Grundstück, Gebäude, Plan und Antworten – und (C12) was
// schon eingezeichnet ist, aus demselben Plan (bekanntAusPlan). streifen:
// mit dem Pflanzstreifen aus kahler Erde im Luftbild (siehe STREIFEN im
// Luftbild-Nachbau).
const GITTER = await H.ladeHoehen(PARCELS, { dienst: HN.DIENST, holen: HN.hoehenNachbau().holen });
async function eingabe(modus = "sommer", { streifen = false, objekte = PLAN } = {}) {
  const bild = await A.ladeAnalysebild(PARCELS, { dienst: N.DIENST, holen: N.luftbildNachbau({ modus, streifen }).holen });
  return { bild, gitter: RW.gitterKurz(GITTER), grundstueck: [N.GRUNDSTUECK_RING], gebaeude: [HAUS], objekte, erledigt: [], bekannt: FV.bekanntAusPlan(objekte) };
}
// Dieselbe Kette Baustein für Baustein (wie tests/luftbild-nachbau.test.mjs).
function einzeln(e) {
  const raster = A.analyseRaster(e.bild, { gitter: GITTER, grundstueck: e.grundstueck, gebaeude: e.gebaeude });
  const erg = F.erkenneFlaechen(raster, { jahreszeit: F.jahreszeitVon(e.bild.flug.datum), flug: e.bild.flug, grundstueck: e.grundstueck, gebaeude: e.gebaeude, bekannt: e.bekannt });
  const kandidaten = FV.ausFlaechen(erg, { flug: e.bild.flug, mitInfrarot: raster.mitInfrarot });
  return { erg, raster, kandidaten, offen: FV.ordne(kandidaten, { objekte: e.objekte, erledigt: e.erledigt }) };
}
// Vorschläge ohne ihre Kennung (die ist jedes Mal neu).
const ohneId = (offen) => offen.map(({ id, ...rest }) => rest);
// Ist etwas nur aus einfachen Daten (wie es aus einem Worker kommt)?
function einfach(x) {
  if (x === null || ["string", "number", "boolean", "undefined"].includes(typeof x)) return true;
  if (typeof x === "function") return false;
  if (Array.isArray(x)) return x.every(einfach);
  if (typeof x === "object") return Object.getPrototypeOf(x) === Object.prototype && Object.values(x).every(einfach);
  return false;
}

let SOMMER = null;
await teil("Teil 1 (die Kette auf einmal)", async () => {
  const e = await eingabe("sommer");
  const t0 = Date.now();
  const r = RW.rechne(e);
  const ms = Date.now() - t0;
  SOMMER = { e, r };
  const b = einzeln(e);
  pruefe("rechne: dieselben Vorschläge wie die Bausteine einzeln (analyseRaster → erkenneFlaechen → ausFlaechen → ordne) – bis auf die Kennungen", gleich(ohneId(r.offen), ohneId(b.offen)) && gleich(r.kandidaten, b.kandidaten), `${r.offen.length} gegen ${b.offen.length}`);
  pruefe("… genau ERWARTET.sommer des Luftbild-Nachbaus (Nummern und Titel) – 12 Vorschläge, Runde 1 die 7 Rasen-Teile", gleich(kurz(r.offen), N.ERWARTET.sommer.map((x) => `${x.rang} ${x.titel}`)) && FV.ladung(r.offen).runde === 1 && FV.ladung(r.offen).ids.length === 7, kurz(r.offen).join(" | "));
  pruefe("… dazu Hinweise (keine), Flug (18.06.2025, einheitlich), Deckung (ja) und Infrarot (ja) – wie hinweisNachSuche sie braucht: kein Hinweis in der Leiste", gleich(r.hinweise, []) && r.flug.datum === "2025-06-18" && r.flug.einheitlich === true && r.decken.decken === true && r.mitInfrarot === true && FV.hinweisNachSuche({ hinweise: r.hinweise, flug: r.flug, zahl: r.offen.length, decken: r.decken }) === null);
  pruefe("… das Ergebnis besteht nur aus einfachen Daten (keine Funktionen, keine Felder) – so kommt es aus dem Worker; zeitMs ist eine Zahl", einfach(r) && Number.isFinite(r.zeitMs) && r.zeitMs >= 0, `${r.zeitMs} ms gerechnet, ${ms} ms gesamt`);
  const w = await eingabe("winter");
  const rw = RW.rechne(w);
  pruefe("Im Winter genau ERWARTET.winter – erst die 8 Rasen-Stücke (alle vom selben Rasen, das größte zuerst), dann Pool, Stellplatz, Weg und Terrassen; alles Runde 2 (Einbau C8)", gleich(kurz(rw.offen), N.ERWARTET.winter.map((x) => `${x.rang} ${x.titel}`)) && rw.offen.every((v) => FV.runde(v) === 2), kurz(rw.offen).join(" | "));
  // Was schon im Plan liegt oder beantwortet ist, kommt nicht.
  const imPlan = RW.rechne({ ...e, objekte: [...PLAN, FV.alsObjekt(r.offen[0], "r1")], erledigt: [] });
  const erledigt = FV.erledige({ offen: r.offen, erledigt: [] }, r.offen[7].id, "gibt-es-nicht").erledigt;
  const beantwortet = RW.rechne({ ...e, erledigt });
  pruefe("… mit dem Plan und den Antworten: Ein Rasen, der schon im Plan liegt, und ein verworfener Pool kommen nicht wieder", imPlan.offen.length === 11 && !imPlan.offen.some((v) => FV.titel(v) === FV.titel(r.offen[0])) && beantwortet.offen.length === 11 && !beantwortet.offen.some((v) => v.objekt.typ === "pool"));
});

await teil("Teil 2 (in Schritten)", async () => {
  const { e, r } = SOMMER;
  const halte = [];
  const schritte = RW.rechneSchritte(e);
  let s;
  for (;;) {
    s = schritte.next();
    if (s.done) break;
    halte.push(s.value);
  }
  pruefe("rechneSchritte hält nach dem Raster, nach der Schwelle, vor dem Rasen, vor dem Befestigten, vor den Pools und nach den Kandidaten an – sechs Halte", gleich(halte, ["raster", "schwelle", "klassen", "rasen", "befestigt", "kandidaten"]), halte.join(", "));
  pruefe("… und liefert am Ende dasselbe wie rechne", gleich(ohneId(s.value.offen), ohneId(r.offen)) && gleich(s.value.kandidaten, r.kandidaten) && gleich(s.value.hinweise, r.hinweise));
  // erkenneFlaechenSchritte und erkenneFlaechen rechnen dasselbe.
  const raster = A.analyseRaster(e.bild, { gitter: GITTER, grundstueck: e.grundstueck, gebaeude: e.gebaeude });
  const opt = { jahreszeit: "sommer", flug: e.bild.flug, grundstueck: e.grundstueck, gebaeude: e.gebaeude };
  const ganz = F.erkenneFlaechen(raster, opt);
  const g = F.erkenneFlaechenSchritte(raster, opt);
  let x;
  do x = g.next(); while (!x.done);
  const ohneZeit = ({ zeitMs, ...rest }) => rest;
  pruefe("flaechen.js: erkenneFlaechenSchritte gibt dasselbe wie erkenneFlaechen (Rasen, Befestigtes, Pools, Schwelle, Hinweise)", gleich(ohneZeit(x.value), ohneZeit(ganz)));
  // Ohne Höhen: kein Halt zwischen den Familien – gleich das leere Ergebnis.
  const ohne = RW.rechne({ ...e, gitter: null });
  pruefe("Ohne Höhen (Festlegung H): keine Vorschläge, der Hinweis „keine-hoehen“", ohne.offen.length === 0 && ohne.hinweise.includes("keine-hoehen"));
  let wirft = null;
  try { RW.rechne({ ...e, bild: null }); } catch (f) { wirft = f; }
  pruefe("Ohne Luftbild: ein Fehler im Programm (sofort und deutlich)", wirft instanceof Error && /Ohne Luftbild/.test(wirft.message));
});

// Was schon eingezeichnet ist (C12): Die Nutzerin hat außer dem Haus schon
// ein Beet und die Terrasse gezeichnet. Das Beet ist der Pflanzstreifen des
// Luftbild-Nachbaus – kahle Erde an der Südgrenze und am Stellplatz entlang,
// im Winterbild grau-braun wie Pflaster, am Ostende grün überwachsen.
const BEET = N.STREIFEN.ring.map(utm);
const TERRASSE = rechteck(...N.BODEN.terrasse.rechteck);
const flaeche = (typ, ring) => ({ id: typ, typ, art: "flaeche", coords: ring.map(M.nachLngLat) });
const PLAN_BEET = [...PLAN, flaeche("beet", BEET), flaeche("terrasse", TERRASSE)];
// Wie viele m² dieser Vorschläge (oder Kandidaten) liegen in einem Bereich
// (Ring in UTM)? Und zu welchem Anteil liegt einer darin?
const umriss = (v) => v.objekt.coords.map(M.nachUtm);
const anteilIn = (v, bereich) => L.anteilIn([umriss(v)], [bereich]);
const m2In = (liste, bereich) => liste.reduce((s, v) => s + L.flaeche([umriss(v)]) * anteilIn(v, bereich), 0);
const rasen = (liste) => liste.filter((v) => v.objekt.typ === "rasen");
const befestigt = (liste) => liste.filter((v) => ["terrasse", "weg", "stellplatz"].includes(v.objekt.typ));
const zahl = (x) => (Math.round(x * 10) / 10).toLocaleString("de-DE");
let MIT_BEET = null;
await teil("Teil 2b (was schon eingezeichnet ist)", async () => {
  const e = await eingabe("winter", { streifen: true, objekte: PLAN_BEET });
  const vorher = structuredClone(e.bekannt);
  const r = RW.rechne(e);
  MIT_BEET = { e, r };
  // Gegenprobe: So kommt es heraus, wenn die Kette den Plan nicht kennt.
  const ohne = RW.rechne({ ...e, bekannt: null });
  const alsWeg = ohne.kandidaten.filter((k) => k.objekt.typ === "weg" && anteilIn(k, BEET) > 0.8);
  pruefe("Gegenprobe: Kennt die Kette den Plan nicht (ohne „bekannt“), entsteht im Winterbild im gezeichneten Beet ein „Weg“, der Stellplatz daneben reicht über 10 m² hinein und der Rasen über 3 m² – nur den „Weg“ nimmt ordne danach heraus (er liegt fast ganz im Beet)",
    alsWeg.length >= 1 && m2In(ohne.offen.filter((v) => v.objekt.typ === "stellplatz"), BEET) > 10 && m2In(rasen(ohne.offen), BEET) > 3 && !ohne.offen.some((v) => v.objekt.typ === "weg" && anteilIn(v, BEET) > 0.8),
    `im Beet: ${alsWeg.map((k) => FV.titel(k)).join(", ")}; befestigt ${zahl(m2In(befestigt(ohne.offen), BEET))} m², Rasen ${zahl(m2In(rasen(ohne.offen), BEET))} m²`);
  pruefe("Mit „bekannt“ (bekanntAusPlan, wie im Editor): kein „Weg“ und nichts Befestigtes im gezeichneten Beet (höchstens 0,5 m², schon bei den Kandidaten) – der Stellplatz endet an ihm", m2In(befestigt(r.kandidaten), BEET) <= 0.5 && !befestigt(r.kandidaten).some((k) => anteilIn(k, BEET) > 0.2) && kurz(r.offen).some((t) => /Stellplatz, rund 4[89] m²$/.test(t)), `befestigt im Beet ${zahl(m2In(befestigt(r.kandidaten), BEET))} m²; ${kurz(r.offen).join(" | ")}`);
  pruefe("… der Rasen endet am Beet (höchstens 0,5 m² darin)", rasen(r.kandidaten).length >= 1 && m2In(rasen(r.kandidaten), BEET) <= 0.5, `${zahl(m2In(rasen(r.kandidaten), BEET))} m²`);
  // Die gezeichnete Terrasse kommt nicht noch einmal – alles andere der
  // Szene wie ohne Streifen (die Titel aus ERWARTET.winter).
  const uebrig = N.ERWARTET.winter.filter((x) => ["pool", "weg", "kies"].includes(x.teil)).map((x) => x.titel);
  pruefe("… die gezeichnete Terrasse kommt nicht noch einmal; Pool, Weg und die Terrasse aus Kies kommen wie ohne Beet", !r.offen.some((v) => anteilIn(v, TERRASSE) > 0.2) && uebrig.length === 3 && uebrig.every((titel) => r.offen.filter((v) => FV.titel(v) === titel).length === 1) && befestigt(r.offen).length === 3, uebrig.join(", "));
  // Die Kette rechnet damit genau wie die Bausteine einzeln – am Stück und
  // in Schritten – und ändert die Listen nicht.
  const b = einzeln(e);
  const g = F.erkenneFlaechenSchritte(b.raster, { jahreszeit: "winter", flug: e.bild.flug, grundstueck: e.grundstueck, gebaeude: e.gebaeude, bekannt: e.bekannt });
  let x;
  do x = g.next(); while (!x.done);
  const ohneZeit = ({ zeitMs, ...rest }) => rest;
  pruefe("… dasselbe wie die Bausteine einzeln (erkenneFlaechen mit „bekannt“), und erkenneFlaechenSchritte gibt auch damit dasselbe wie erkenneFlaechen; die vier Listen bleiben, wie sie waren", gleich(ohneId(r.offen), ohneId(b.offen)) && gleich(r.kandidaten, b.kandidaten) && gleich(ohneZeit(x.value), ohneZeit(b.erg)) && gleich(e.bekannt, vorher) && gleich(Object.keys(vorher).sort(), ["beete", "befestigt", "pool", "rasen"]));
  // Jede der vier Listen kommt an – jede für sich, die anderen leer.
  const nur = (name, ring) => RW.rechne({ ...e, bekannt: { rasen: [], befestigt: [], pool: [], beete: [], [name]: [ring] } }).kandidaten;
  const pools = (liste) => liste.filter((v) => v.objekt.typ === "pool");
  const grund = ohne.kandidaten;
  const kies = rechteck(...N.BODEN.kies.rechteck), pool = rechteck(...N.BODEN.pool.rechteck);
  const [nurRasen, nurBeete, nurBefestigt, nurPool] = [nur("rasen", BEET), nur("beete", BEET), nur("befestigt", kies), nur("pool", pool)];
  pruefe("… jede der vier Listen wirkt für sich: „rasen“ nur auf den Rasen, „beete“ und „befestigt“ nur auf Befestigtes, „pool“ nur auf den Pool",
    m2In(rasen(nurRasen), BEET) <= 0.5 && gleich(befestigt(nurRasen), befestigt(grund)) &&
    m2In(befestigt(nurBeete), BEET) <= 0.5 && gleich(rasen(nurBeete), rasen(grund)) &&
    m2In(befestigt(nurBefestigt), kies) <= 0.5 && m2In(befestigt(grund), kies) > 10 && gleich(rasen(nurBefestigt), rasen(grund)) &&
    pools(grund).length === 1 && pools(nurPool).length === 0 && gleich(befestigt(nurPool), befestigt(grund)));
  // Die Jahreszeit geht mit: Im Sommerbild nimmt ein gezeichnetes Beet dem
  // Befestigten nichts (dort wäre es bepflanzt – was befestigt aussieht, ist
  // eher ein echter Weg); der Rasen endet auch dann daran.
  const s = await eingabe("sommer", { streifen: true, objekte: PLAN_BEET });
  const sommer = RW.rechne(s), sommerOhne = RW.rechne({ ...s, bekannt: null });
  pruefe("… im Sommerbild bleibt Befestigtes im gezeichneten Beet, wie es ohne „bekannt“ wäre (Beete zählen dort nur für den Rasen, der auch hier daran endet)", m2In(befestigt(sommer.kandidaten), BEET) > 10 && Math.abs(m2In(befestigt(sommer.kandidaten), BEET) - m2In(befestigt(sommerOhne.kandidaten), BEET)) < 1.5 && m2In(rasen(sommer.kandidaten), BEET) <= 0.5 && m2In(rasen(sommerOhne.kandidaten), BEET) > 3, `befestigt im Beet ${zahl(m2In(befestigt(sommer.kandidaten), BEET))} m² (ohne „bekannt“ ${zahl(m2In(befestigt(sommerOhne.kandidaten), BEET))} m²)`);
  let wirft = null;
  try { RW.rechne({ ...e, bekannt: [BEET] }); } catch (f) { wirft = f; }
  pruefe("… falsch angegeben (eine Liste für alles statt je Familie): ein Fehler im Programm – sofort, statt still anders zu rechnen", wirft instanceof Error && /bekannt/.test(wirft.message), wirft && wirft.message);
});

// (C12, nach der Abnahme) Der Hof aus luftbild-kuenstlich.mjs im Winter, die
// Beete aus heller Erde: das kahle Heckenstück an der Westgrenze sieht aus
// wie ein abgestelltes Auto.
let MIT_HECKE = null;
await teil("Teil 2 (bekanntes Gehölz)", async () => {
  const x = L.eingabe("hof", { flug: { datum: "2026-03-05" }, beetstoff: "beeterde", drehung: 17 });
  const nr = (p) => proj4("EPSG:25832", "EPSG:4326", x.szene.zuUtm(p));
  const plan = [{ id: "h", typ: "hecke", art: "linie", coords: [nr([0.8, 22.5]), nr([0.8, 27.5])], breite: 1.6 }];
  const e = { bild: { ...x.bild, flug: { ...x.flug, ersatz: false } }, gitter: x.gitter, grundstueck: x.grundstueck, gebaeude: x.gebaeude, objekte: [], erledigt: [], gehoelz: FV.gehoelzFuerAutos(plan, []) };
  const hecke = L.HOF.hecke.map((p) => x.szene.zuUtm(p));
  const mit = RW.rechne(e), ohne = RW.rechne({ ...e, gehoelz: null });
  const { gehoelz, ...fehlt } = e;
  const m2 = (r) => m2In(befestigt(r.kandidaten), hecke);
  pruefe("„gehoelz“ kommt bis zu erkenneFlaechen: Mit der gezeichneten Hecke bleibt das kahle Heckenstück (8 m²) wie ohne die Auto-Regel (weniger als die Hälfte unter Befestigtem), ohne sie wird es fast ganz Stellplatz (Gegenprobe); fehlt das Feld, ist es dasselbe wie null", m2(mit) < 4 && m2(ohne) > 7 && gleich(RW.rechne(fehlt).kandidaten, ohne.kandidaten), `mit ${zahl(m2(mit))} m², ohne ${zahl(m2(ohne))} m²`);
  let f = null;
  try { RW.rechne({ ...e, gehoelz: { linien: [{ punkte: plan[0].coords, breite: 1 }], kreise: [] } }); } catch (g) { f = g; }
  pruefe("… falsch angegeben (Länge/Breite statt UTM): ein Fehler im Programm – sofort", f instanceof Error && /gehoelz/.test(f.message), f && f.message);
  MIT_HECKE = { e, r: mit };
});

await teil("Teil 3 (im Hintergrund – ohne Worker: Häppchen)", async () => {
  const { e, r } = SOMMER;
  pruefe("In Node gibt es keinen Web Worker (globalThis.Worker) – rechneImHintergrund rechnet hier in Häppchen", typeof globalThis.Worker !== "function");
  // Dazwischen kommt anderes an die Reihe: ein Zähler mit setTimeout.
  let tick = 0;
  let laeuft = true;
  const zaehle = () => { if (!laeuft) return; tick++; setTimeout(zaehle, 0); };
  setTimeout(zaehle, 0);
  const erg = await HG.rechneImHintergrund(e);
  laeuft = false;
  pruefe("Häppchen: dasselbe Ergebnis wie rechne – und zwischen den Häppchen kam anderes an die Reihe (der Zähler lief mehrmals weiter)", gleich(ohneId(erg.offen), ohneId(r.offen)) && tick >= 4, `${tick} Mal dazwischen`);
  // (C12) Ebenso mit dem, was schon eingezeichnet ist.
  const beet = await HG.rechneImHintergrund(MIT_BEET.e);
  pruefe("Häppchen mit gezeichnetem Beet und gezeichneter Terrasse (C12): dasselbe Ergebnis wie rechne – nichts Befestigtes und kein Rasen im Beet", gleich(ohneId(beet.offen), ohneId(MIT_BEET.r.offen)) && gleich(beet.kandidaten, MIT_BEET.r.kandidaten) && m2In(beet.offen, BEET) <= 0.5, `${zahl(m2In(beet.offen, BEET))} m² im Beet`);
  // Abbruch vorher
  const vorher = new AbortController();
  vorher.abort();
  let f1 = null;
  try { await HG.rechneImHintergrund(e, { signal: vorher.signal }); } catch (f) { f1 = f; }
  pruefe("Abbruch vorher: „AbortError“, ohne zu rechnen", f1 && f1.name === "AbortError");
  // Abbruch mittendrin: nach dem ersten Häppchen
  const mitten = new AbortController();
  const p = HG.rechneImHintergrund(e, { signal: mitten.signal });
  setTimeout(() => mitten.abort(), 0);
  let f2 = null;
  const t0 = Date.now();
  try { await p; } catch (f) { f2 = f; }
  pruefe("Abbruch mittendrin: „AbortError“ beim nächsten Halt (die Kette rechnet nicht zu Ende)", f2 && f2.name === "AbortError" && Date.now() - t0 < 2000, `${Date.now() - t0} ms`);
  // Ein Fehler in der Kette
  let f3 = null;
  try { await HG.rechneImHintergrund({ ...e, bild: null }); } catch (f) { f3 = f; }
  pruefe("Ein Fehler in der Kette kommt als Fehler an (kein Hängen)", f3 instanceof Error && f3.name !== "AbortError");
});

await teil("Teil 4 (mit einem nachgestellten Worker)", async () => {
  const { e, r } = SOMMER;
  // Ein nachgestellter Worker: Er rechnet wie der echte (rechne), kopiert
  // die Nachricht wie der Browser (structuredClone) und merkt sich, was
  // geschah. art: "gut", "laedt-nicht" (Fehler beim Laden), "fehler" (die
  // Kette scheitert), "haengt" (antwortet nie).
  const protokoll = [];
  class NachgestellterWorker {
    constructor(url, optionen) {
      this.url = String(url);
      this.optionen = optionen;
      this.horcher = { message: [], error: [], messageerror: [] };
      this.beendet = false;
      protokoll.push(this);
    }
    addEventListener(art, f) { this.horcher[art].push(f); }
    removeEventListener() {}
    terminate() { this.beendet = true; }
    melde(art, ereignis) { setTimeout(() => { if (!this.beendet) this.horcher[art].forEach((f) => f(ereignis)); }, 0); }
    postMessage(daten) {
      const kopie = structuredClone(daten);
      this.kopie = kopie;
      this.original = daten;
      const art = NachgestellterWorker.art;
      if (art === "laedt-nicht") return this.melde("error", { message: "Failed to load module script", preventDefault() {} });
      if (art === "haengt") return;
      if (art === "fehler") return this.melde("message", { data: { nr: kopie.nr, fehler: "Error: kaputt" } });
      setTimeout(() => { if (!this.beendet) this.horcher.message.forEach((f) => f({ data: { nr: kopie.nr, ergebnis: RW.rechne(kopie.eingabe) } })); }, 5);
    }
  }
  const echt = globalThis.Worker;
  globalThis.Worker = NachgestellterWorker;
  try {
    NachgestellterWorker.art = "gut";
    const erg = await HG.rechneImHintergrund(e);
    const w = protokoll[0];
    pruefe("Mit Worker: Er wird als Modul gestartet (rasenwege-worker.js), bekommt die Eingabe und liefert dasselbe Ergebnis; danach ist er beendet", !!w && /rasenwege-worker\.js$/.test(w.url) && w.optionen && w.optionen.type === "module" && gleich(ohneId(erg.offen), ohneId(r.offen)) && w.beendet);
    pruefe("… das Luftbild wird KOPIERT, nicht übergeben: Auf der Seite ist es danach noch da (die Ablage behält es für den Zauberstab)", e.bild.rgb.rgba.length === e.bild.rgb.breite * e.bild.rgb.hoehe * 4 && w.kopie.eingabe.bild.rgb.rgba !== e.bild.rgb.rgba && gleich(w.kopie.eingabe.bild.rgb.rgba.slice(0, 16), e.bild.rgb.rgba.slice(0, 16)));
    // (C12) Was schon eingezeichnet ist, kommt beim Worker an – und er
    // rechnet damit dasselbe wie die Häppchen.
    const { e: eB, r: rB } = MIT_BEET;
    const beetWorker = await HG.rechneImHintergrund(eB);
    const beetHaeppchen = await HG.rechneImHintergrund(eB, { mitWorker: false });
    const wB = protokoll.pop();
    const da = wB.kopie.eingabe.bekannt;
    pruefe("Mit Worker (C12): „bekannt“ kommt unverändert an – alle vier Listen (Rasen: Haus, Beet, Terrasse · Befestigtes: Haus · Pool: Haus · Beete: das Beet)", gleich(da, eB.bekannt) && da !== eB.bekannt && gleich([da.rasen.length, da.befestigt.length, da.pool.length, da.beete.length], [3, 1, 1, 1]), JSON.stringify(Object.fromEntries(Object.entries(da || {}).map(([k, v]) => [k, v.length]))));
    pruefe("… Worker und Häppchen rechnen damit dasselbe wie rechne – nichts Befestigtes und kein Rasen im gezeichneten Beet", gleich(ohneId(beetWorker.offen), ohneId(rB.offen)) && gleich(ohneId(beetHaeppchen.offen), ohneId(rB.offen)) && gleich(beetWorker.kandidaten, beetHaeppchen.kandidaten) && m2In(beetWorker.offen, BEET) <= 0.5 && wB.beendet);
    // (C12, nach der Abnahme) … und das bekannte Gehölz
    const { e: eH, r: rH } = MIT_HECKE;
    const heckeWorker = await HG.rechneImHintergrund(eH);
    const wH = protokoll.pop();
    const heckeHaeppchen = await HG.rechneImHintergrund(eH, { mitWorker: false });
    pruefe("Mit Worker: „gehoelz“ kommt unverändert an; Worker und Häppchen rechnen damit dasselbe wie rechne", gleich(wH.kopie.eingabe.gehoelz, eH.gehoelz) && eH.gehoelz.linien.length === 1 && gleich(ohneId(heckeWorker.offen), ohneId(rH.offen)) && gleich(ohneId(heckeHaeppchen.offen), ohneId(rH.offen)));
    // Abbruch: terminate
    NachgestellterWorker.art = "haengt";
    const ab = new AbortController();
    const p = HG.rechneImHintergrund(e, { signal: ab.signal });
    setTimeout(() => ab.abort(), 10);
    let f1 = null;
    try { await p; } catch (f) { f1 = f; }
    pruefe("Abbruch („Schließen“): „AbortError“, und der Worker ist beendet (terminate)", f1 && f1.name === "AbortError" && protokoll[1].beendet);
    // Startet nicht: Rückfall auf Häppchen
    NachgestellterWorker.art = "laedt-nicht";
    const warn = console.warn;
    const warnungen = [];
    console.warn = (...x) => warnungen.push(x.join(" "));
    let erg2;
    try { erg2 = await HG.rechneImHintergrund(e); } finally { console.warn = warn; }
    pruefe("Startet der Worker nicht (Fehler beim Laden): Die Häppchen rechnen dasselbe – mit einer Warnung, der Worker ist beendet", gleich(ohneId(erg2.offen), ohneId(r.offen)) && protokoll[2].beendet && warnungen.some((t) => /Häppchen/.test(t)));
    // Fehler der Kette im Worker
    NachgestellterWorker.art = "fehler";
    let f3 = null;
    try { await HG.rechneImHintergrund(e); } catch (f) { f3 = f; }
    pruefe("Meldet der Worker einen Fehler der Kette, kommt er als Fehler an (kein Rückfall – die Häppchen scheiterten ebenso)", f3 instanceof Error && /kaputt/.test(f3.message) && protokoll[3].beendet);
    // Ein Konstruktor, der wirft
    globalThis.Worker = function () { throw new Error("verboten"); };
    console.warn = () => {};
    let erg4;
    try { erg4 = await HG.rechneImHintergrund(e); } finally { console.warn = warn; }
    pruefe("Wirft schon das Anlegen des Workers: gleich in Häppchen – dasselbe Ergebnis", gleich(ohneId(erg4.offen), ohneId(r.offen)));
    pruefe("Die Wartezeit auf den Worker: 60 Sekunden – weit über dem Extremfall (iPhone gut 2 s)", HG.WARTEZEIT_MS === 60000);
  } finally {
    globalThis.Worker = echt;
  }
});

await teil("Teil 5 (gitterKurz)", async () => {
  const k = RW.gitterKurz(GITTER);
  pruefe("gitterKurz: nur spalten, zeilen, zelle, west, sued, ost, nord und werte – dieselben Werte (dasselbe Feld, kopiert wird erst beim Versand)", gleich(Object.keys(k).sort(), ["nord", "ost", "spalten", "sued", "werte", "west", "zeilen", "zelle"]) && k.werte === GITTER.werte && k.spalten === GITTER.spalten && RW.gitterKurz(null) === null);
  const voll = A.analyseRaster(SOMMER.e.bild, { gitter: GITTER, grundstueck: [N.GRUNDSTUECK_RING], gebaeude: [HAUS] });
  const knapp = A.analyseRaster(SOMMER.e.bild, { gitter: k, grundstueck: [N.GRUNDSTUECK_RING], gebaeude: [HAUS] });
  let gleicheHoehen = voll.ueberBoden.length === knapp.ueberBoden.length;
  for (let i = 0; gleicheHoehen && i < voll.ueberBoden.length; i++) {
    const a = voll.ueberBoden[i], b = knapp.ueberBoden[i];
    if (!(a === b || (Number.isNaN(a) && Number.isNaN(b)))) gleicheHoehen = false;
  }
  pruefe("… das Raster daraus hat dieselben Höhen wie mit dem ganzen Gitter", knapp.mitHoehen && gleicheHoehen);
});

// -------------------------------------------------------------------------
// Der Zauberstab im Hintergrund
// -------------------------------------------------------------------------
// Wohin getippt wird (örtliche Meter, wie im Browser-Test
// „zauberstab-bedienung“): mitten in den Rasen südlich von Terrasse und Weg,
// auf den Weg, ins Haus.
const TIPP = { rasen: utm([20, 6]), weg: utm([20, 15.1]), haus: utm([8, 20]) };
const ZAUBER_DATEN = () => ({ bild: SOMMER.e.bild, gitter: RW.gitterKurz(GITTER), grundstueck: [N.GRUNDSTUECK_RING] });
// Was zauberstab.js direkt auf dem Raster rechnet (wie die App vor dem
// Einbau in den Worker, Einbau C9).
const Z = await import(new URL("../src/zauberstab.js", import.meta.url).href);
function direkt(tipp, typ, objekte = PLAN, gebaeude = [HAUS]) {
  const raster = A.analyseRaster(SOMMER.e.bild, { gitter: GITTER, grundstueck: [N.GRUNDSTUECK_RING], gebaeude });
  return Z.zauberstab(raster, tipp, { typ, gefuellt: FV.maskeDarueber(raster, objekte, typ), grundstueck: [N.GRUNDSTUECK_RING], gebaeude });
}
const kurzErg = (e) => (e.geht ? { geht: true, stufen: e.stufen, start: e.start, grenzeGefunden: e.grenzeGefunden, hinweis: e.hinweis } : { geht: false, grund: e.grund });

await teil("Teil 6 (Zauberstab: zauberTipp und zauberForm)", async () => {
  const stand = RW.neuerZauberStand();
  let ohneDaten = null;
  try { RW.zauberTipp(stand, { nr: 1, tipp: TIPP.rasen, typ: "rasen", objekte: PLAN, gebaeude: [HAUS] }); } catch (f) { ohneDaten = f; }
  pruefe("zauberTipp ohne zauberDaten: ein Fehler im Programm (sofort und deutlich)", ohneDaten instanceof Error && /kein Luftbild/.test(ohneDaten.message));
  RW.zauberDaten(stand, ZAUBER_DATEN());
  const soll = direkt(TIPP.rasen, "rasen");
  const ist = RW.zauberTipp(stand, { nr: 1, tipp: TIPP.rasen, typ: "rasen", objekte: PLAN, gebaeude: [HAUS] });
  pruefe("zauberTipp (Rasen): dieselben Stufen, derselbe Start, dieselbe Grenze und derselbe Hinweis wie zauberstab.js direkt – und die Form der Start-Stufe", ist.geht && gleich({ geht: ist.geht, stufen: ist.stufen, start: ist.start, grenzeGefunden: ist.grenzeGefunden, hinweis: ist.hinweis }, kurzErg(soll)) && gleich(ist.form, soll.form(soll.start)) && ist.nr === 1, `${ist.stufen && ist.stufen.length} Stufen, Start ${ist.start}, ${ist.form && Math.round(ist.form.flaeche)} m²`);
  pruefe("… nur einfache Daten (so kommt es aus dem Worker)", einfach(ist));
  const raster1 = stand.raster;
  const sollWeg = direkt(TIPP.weg, "weg");
  const weg = RW.zauberTipp(stand, { nr: 2, tipp: TIPP.weg, typ: "weg", objekte: PLAN, gebaeude: [HAUS] });
  pruefe("Ein zweiter Tipp (Weg) mit denselben Gebäuden: dasselbe Raster (gemerkt), das Ergebnis wie direkt – mit mehreren Stufen", stand.raster === raster1 && weg.stufen.length >= 3 && gleich({ geht: weg.geht, stufen: weg.stufen, start: weg.start, grenzeGefunden: weg.grenzeGefunden, hinweis: weg.hinweis }, kurzErg(sollWeg)), `${weg.stufen && weg.stufen.length} Stufen`);
  const formen = sollWeg.stufen.map((_, i) => RW.zauberForm(stand, { nr: 2, stufe: i }));
  pruefe("zauberForm („Kleiner“ / „Größer“): jede Stufe genau wie form(i) von zauberstab.js", formen.every((f, i) => f && gleich(f, sollWeg.form(i))), `${formen.length} Stufen`);
  pruefe("… eine Form zum älteren Tipp (nr 1) gibt es nicht mehr (null) – die zum neuen schon", RW.zauberForm(stand, { nr: 1, stufe: 0 }) === null && !!RW.zauberForm(stand, { nr: 2, stufe: 0 }));
  const gartenhaus = rechteck(21, 2, 23, 5);
  RW.zauberTipp(stand, { nr: 3, tipp: TIPP.rasen, typ: "rasen", objekte: PLAN, gebaeude: [HAUS, gartenhaus] });
  pruefe("Kommt ein Gebäude dazu (ein eben gezeichnetes Gartenhaus), wird das Raster neu gerechnet", stand.raster !== raster1);
  const imHaus = RW.zauberTipp(stand, { nr: 4, tipp: TIPP.haus, typ: "rasen", objekte: PLAN, gebaeude: [HAUS] });
  pruefe("Ein Tipp ins Haus mit Typ Rasen: { geht: false, grund: „gebaeude“ } – wie direkt; danach keine Form mehr", gleich(imHaus, { nr: 4, geht: false, grund: "gebaeude" }) && gleich(kurzErg(direkt(TIPP.haus, "rasen")), { geht: false, grund: "gebaeude" }) && RW.zauberForm(stand, { nr: 4, stufe: 0 }) === null);
  let falscherTyp = null;
  try { RW.zauberTipp(stand, { nr: 5, tipp: TIPP.rasen, typ: "hecke", objekte: PLAN, gebaeude: [HAUS] }); } catch (f) { falscherTyp = f; }
  pruefe("Ein Typ, der keine Fläche ist (Hecke): ein Fehler im Programm", falscherTyp instanceof Error);
});

// Der echte Worker (rasenwege-worker.js) – in Node nachgestellt: Sein
// Programm läuft mit einem eigenen „self“ (je Worker ein eigener Stand),
// Nachrichten werden kopiert wie im Browser (structuredClone). art:
// "gut", "stirbt" (meldet beim ersten Tipp einen Fehler wie ein
// abgestürzter Worker), "schweigt" (antwortet nie).
let workerZaehler = 0;
const workerProtokoll = [];
class WorkerInNode {
  constructor(url, optionen) {
    this.url = String(url);
    this.optionen = optionen;
    this.horcher = { message: [], error: [], messageerror: [] };
    this.beendet = false;
    this.nachrichten = [];
    this.art = WorkerInNode.art;
    workerProtokoll.push(this);
    const ich = this;
    const meinSelf = {
      addEventListener: (art, f) => { if (art === "message") ich.empfang = f; },
      postMessage: (daten) => {
        const kopie = structuredClone(daten);
        setTimeout(() => { if (!ich.beendet) ich.horcher.message.forEach((f) => f({ data: kopie })); }, 0);
      },
    };
    this.meinSelf = meinSelf;
    this.bereit = (async () => {
      globalThis.self = meinSelf;
      try {
        await import(new URL(`../src/rasenwege-worker.js?nr=${++workerZaehler}`, import.meta.url).href);
      } finally {
        delete globalThis.self;
      }
    })();
  }
  addEventListener(art, f) { this.horcher[art].push(f); }
  removeEventListener() {}
  terminate() { this.beendet = true; }
  postMessage(daten) {
    const kopie = structuredClone(daten);
    this.nachrichten.push(kopie);
    if (this.art === "schweigt") return;
    if (this.art === "stirbt" && kopie.art === "zauber-tipp") {
      setTimeout(() => { if (!this.beendet) this.horcher.error.forEach((f) => f({ message: "Der Worker ist abgestürzt", preventDefault() {} })); }, 0);
      return;
    }
    // (Das Programm des Workers ruft „self.postMessage“ – darum gilt beim
    // Zustellen sein eigenes self.)
    this.bereit.then(() => setTimeout(() => {
      if (this.beendet) return;
      globalThis.self = this.meinSelf;
      try {
        this.empfang({ data: kopie });
      } finally {
        delete globalThis.self;
      }
    }, 0));
  }
}

await teil("Teil 7 (Zauberstab im Hintergrund: neuerZauberRechner)", async () => {
  // (Am Weg: Er hat mehrere Stufen – so lassen sich auch „Kleiner“ und
  // „Größer“ prüfen.)
  const soll = direkt(TIPP.weg, "weg");
  const auftrag = { nr: 1, tipp: TIPP.weg, typ: "weg", objekte: PLAN, gebaeude: [HAUS] };
  // Ohne Worker (in Node gibt es keinen): auf der Seite, nach dem nächsten Bild.
  const r0 = HG.neuerZauberRechner();
  let vorher = true;
  const p0 = r0.tipp(ZAUBER_DATEN(), auftrag);
  const sofort = await Promise.race([p0.then(() => "fertig"), Promise.resolve("wartet")]);
  const e0 = await p0;
  vorher = false;
  pruefe("Ohne Worker: auf der Seite – erst nach dem nächsten Bild (nicht mitten im Tipp), dann dasselbe wie zauberstab.js direkt", sofort === "wartet" && e0.geht && gleich({ geht: e0.geht, stufen: e0.stufen, start: e0.start, grenzeGefunden: e0.grenzeGefunden, hinweis: e0.hinweis }, kurzErg(soll)) && gleich(e0.form, soll.form(soll.start)) && !vorher);
  const f0 = await r0.form({ nr: 1, stufe: soll.stufen.length - 1 });
  pruefe("… und „Größer“ bis zur größten Stufe: dieselbe Form wie form(i)", gleich(f0, soll.form(soll.stufen.length - 1)));
  r0.beende();
  let abgebrochen = null;
  try { await r0.tipp(ZAUBER_DATEN(), auftrag); } catch (f) { abgebrochen = f; }
  pruefe("Nach beende(): ein neuer Auftrag scheitert mit „AbortError“", abgebrochen && abgebrochen.name === "AbortError");

  const echt = globalThis.Worker;
  const warn = console.warn;
  globalThis.Worker = WorkerInNode;
  try {
    // Mit dem (nachgestellten) Worker
    WorkerInNode.art = "gut";
    const r1 = HG.neuerZauberRechner();
    const w = workerProtokoll[workerProtokoll.length - 1];
    const daten = ZAUBER_DATEN();
    await r1.vorbereiten(daten, [HAUS]);
    const e1 = await r1.tipp(daten, auftrag);
    const f1 = await r1.form({ nr: 1, stufe: soll.stufen.length - 1 });
    const e2 = await r1.tipp(daten, { ...auftrag, nr: 2, tipp: TIPP.rasen, typ: "rasen" });
    const arten = w.nachrichten.map((n) => n.art);
    pruefe("Mit Worker: als Modul gestartet (rasenwege-worker.js), dasselbe Ergebnis wie direkt – Tipp und „Größer“", /rasenwege-worker\.js/.test(w.url) && w.optionen && w.optionen.type === "module" && gleich({ geht: e1.geht, stufen: e1.stufen, start: e1.start, grenzeGefunden: e1.grenzeGefunden, hinweis: e1.hinweis }, kurzErg(soll)) && gleich(e1.form, soll.form(soll.start)) && gleich(f1, soll.form(soll.stufen.length - 1)) && e2.geht, arten.join(", "));
    pruefe("… Luftbild und Höhen gehen EINMAL hinüber (zauber-daten), dann nur noch die Tipps; vorbereiten rechnet das Raster vorab", gleich(arten, ["zauber-daten", "zauber-raster", "zauber-tipp", "zauber-form", "zauber-tipp"]), arten.join(", "));
    pruefe("… kopiert, nicht übergeben: Auf der Seite ist das Luftbild danach noch da (die Ablage braucht es für Rasen und Wege)", daten.bild.rgb.rgba.length === daten.bild.rgb.breite * daten.bild.rgb.hoehe * 4 && w.nachrichten[0].eingabe.bild.rgb.rgba !== daten.bild.rgb.rgba);
    // Ein Fehler im Programm (Hecke ist keine Fläche) kommt als Fehler an.
    let fehler = null;
    try { await r1.tipp(daten, { ...auftrag, nr: 3, typ: "hecke" }); } catch (f) { fehler = f; }
    pruefe("Ein Fehler beim Rechnen im Worker kommt als Fehler an („Zauberstab: …“) – der Worker bleibt", fehler instanceof Error && /^Zauberstab: /.test(fehler.message) && !w.beendet);
    const ende = r1.tipp(daten, { ...auftrag, nr: 4 });
    r1.beende();
    let ab = null;
    try { await ende; } catch (f) { ab = f; }
    pruefe("beende(): Der Worker ist beendet (terminate), ein wartender Tipp scheitert mit „AbortError“", w.beendet && ab && ab.name === "AbortError");

    // Der Worker stürzt beim Tipp ab: Die Seite rechnet – auch danach.
    WorkerInNode.art = "stirbt";
    const warnungen = [];
    console.warn = (...x) => warnungen.push(x.join(" "));
    const r2 = HG.neuerZauberRechner();
    const w2 = workerProtokoll[workerProtokoll.length - 1];
    const e3 = await r2.tipp(daten, auftrag);
    const f3 = await r2.form({ nr: 1, stufe: soll.stufen.length - 1 });
    pruefe("Stürzt der Worker ab: Die Seite rechnet den wartenden Tipp – dasselbe Ergebnis, mit einer Warnung; der Worker ist beendet", w2.beendet && e3.geht && gleich(e3.form, soll.form(soll.start)) && warnungen.some((t) => /auf der Seite gerechnet/.test(t)));
    pruefe("… „Größer“ danach geht weiter (die Seite rechnet den Tipp nach)", gleich(f3, soll.form(soll.stufen.length - 1)));
    r2.beende();

    // Der Worker antwortet nicht: nach der Wartezeit rechnet die Seite.
    WorkerInNode.art = "schweigt";
    const r3 = HG.neuerZauberRechner({ wartezeitMs: 50 });
    const w3 = workerProtokoll[workerProtokoll.length - 1];
    const t0 = Date.now();
    const e4 = await r3.tipp(daten, auftrag);
    pruefe("Antwortet der Worker nicht (hier nach 50 ms): Die Seite rechnet – dasselbe Ergebnis, der Worker ist beendet", w3.beendet && e4.geht && gleich(e4.form, soll.form(soll.start)) && Date.now() - t0 >= 45, `${Date.now() - t0} ms`);
    r3.beende();
    pruefe("Die Wartezeit auf den Worker des Zauberstabs: 20 Sekunden (ein Tipp braucht Zehntelsekunden)", HG.WARTEZEIT_ZAUBER_MS === 20000);

    // Ein Konstruktor, der wirft: gleich auf der Seite.
    globalThis.Worker = function () { throw new Error("verboten"); };
    const r4 = HG.neuerZauberRechner();
    const e5 = await r4.tipp(daten, auftrag);
    pruefe("Wirft schon das Anlegen des Workers: gleich auf der Seite – dasselbe Ergebnis, mit einer Warnung", e5.geht && gleich(e5.form, soll.form(soll.start)) && warnungen.some((t) => /startet nicht/.test(t)));
    r4.beende();
  } finally {
    globalThis.Worker = echt;
    console.warn = warn;
  }
});

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
