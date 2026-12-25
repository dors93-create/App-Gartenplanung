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

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
