// =========================================================================
// Test der Bausteine src/sonnenrechner.js (Web Worker) und src/sonnenlauf.js
// (die Seite dazu) – ohne Browser, ohne Netz
// -------------------------------------------------------------------------
// Geprüft wird, was unterwegs zwischen Seite und Worker schiefgehen kann:
//   - Der Worker rechnet dasselbe wie rechneTage und meldet jeden Stichtag.
//   - Die Seite behält ihr Raster: Der Worker bekommt Kopien.
//   - Fällt er aus – er fehlt, lädt nicht, stürzt ab, meldet sich nicht –,
//     rechnet die Seite selbst, in Häppchen, und kommt zum selben Ergebnis.
//   - Ein Abbruch beendet beides, und danach kommt keine Meldung mehr.
// Statt des Web Workers läuft ein echter Thread von Node (worker-nachbau.mjs):
// Auch dort sind übergebene Zahlenreihen beim Absender danach leer. Den
// Worker im Browser prüft der Einbau (S8).
// Aufruf: npm test (oder node tests/sonnenrechner.test.mjs)
// =========================================================================
import { isDeepStrictEqual as gleich } from "node:util";
import { WebWorker, neuerWorkerMit } from "./worker-nachbau.mjs";

const quelle = (pfad) => new URL(pfad, import.meta.url).href;
const R = await import(quelle("../src/sonnenrechner.js"));
const L = await import(quelle("../src/sonnenlauf.js"));
const S = await import(quelle("../src/schatten.js"));
const K = await import(quelle("./sonne-kuenstlich.mjs"));
const { testTage } = await import(quelle("./sonne-bezug.mjs"));

let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };
// Fällt der Worker aus, schreibt sonnenlauf.js eine Zeile auf die Konsole –
// hier wird sie gesammelt und geprüft, statt die Ausgabe zu stören.
let warnungen = [];
console.warn = (...teile) => warnungen.push(teile.join(" "));

// Ein üblicher Garten mit 16 Stichtagen und das Ergebnis, das herauskommen muss
const garten = K.eingabe("siedlung-sued", { drehung: 17 }), raster = K.rasterNachPlan(garten), tage = testTage(garten.ort);
const soll = S.rechneTage(raster, tage);
const REIHEN = ["h", "unten", "krone", "zielZ", "ziele"];
const vorher = structuredClone(raster);
const rasterHeil = () => gleich(raster, vorher) && REIHEN.every((name) => raster[name].byteLength === vorher[name].byteLength && raster[name].byteLength > 0);
const JEDER_TAG = Array.from({ length: 16 }, (_, i) => `${i + 1}/16`);

// =========================================================================
// 1. Der Rechner allein: Auftrag → Antworten
// =========================================================================
{
  const antworten = [];
  R.bearbeite({ art: "rechne", raster, tage }, (antwort, puffer) => antworten.push({ antwort, puffer }));
  const letzte = antworten.at(-1), { art, ...ergebnis } = letzte.antwort;
  pruefe("Antworten des Rechners: nach jedem der 16 Stichtage ein Fortschritt, am Ende das Ergebnis – sonst nichts", gleich(antworten.map((a) => a.antwort.art), [...Array(16).fill("fortschritt"), "ergebnis"]) && gleich(antworten.slice(0, 16).map((a) => `${a.antwort.fertig}/${a.antwort.von}`), JEDER_TAG), antworten.map((a) => a.antwort.art[0]).join(""));
  pruefe("… das Ergebnis ist genau das von rechneTage", art === "ergebnis" && gleich(ergebnis, soll), Object.keys(ergebnis).join(", "));
  const puffer = [soll.minuten, soll.morgens, soll.mittags, soll.letzteSonne, soll.unterKrone].map((r) => r.byteLength);
  pruefe("… seine fünf Zahlenreihen werden übergeben, nicht kopiert – und beim Fortschritt nichts", gleich(letzte.puffer.map((p) => p.byteLength), puffer) && letzte.puffer.every((p) => Object.values(ergebnis).some((r) => r.buffer === p)) && antworten.slice(0, 16).every((a) => a.puffer.length === 0), `${(puffer.reduce((a, b) => a + b, 0) / 1024).toFixed(0)} KB`);
  pruefe("… und das Raster bleibt dabei, wie es war", rasterHeil());

  const fehlerAuf = (nachricht) => { const a = []; R.bearbeite(nachricht, (antwort) => a.push(antwort)); return a; };
  const kaputt = [fehlerAuf({ art: "rechne", raster: null, tage }), fehlerAuf({ art: "etwas anderes" }), fehlerAuf(null)];
  pruefe("Geht etwas schief – kaputtes Raster, unbekannter Auftrag, leere Nachricht –, kommt genau eine Antwort: der Fehler mit einem Text", kaputt.every((a) => a.length === 1 && a[0].art === "fehler" && a[0].text.length > 5), kaputt.map((a) => a[0].text).join(" · "));
}

// =========================================================================
// 2. Seite und Worker zusammen
// =========================================================================
// Eine Rechnung über sonnenlauf.js: was herauskommt und was unterwegs gemeldet
// wurde. „worker“ ist der, der dafür angelegt wurde.
async function lauf(optionen = {}, eingabe = tage) {
  const meldungen = [], angelegt = WebWorker.alle.length;
  warnungen = [];
  let ergebnis = null, fehler = null, notbremse;
  // (Bleibt die Rechnung hängen, soll der Test das sagen – nicht mithängen.)
  const haengt = new Promise((_, scheitert) => { notbremse = setTimeout(() => scheitert(new Error("kein Ende nach 30 s")), 30000); });
  try { ergebnis = await Promise.race([haengt, L.starteRechnung(raster, eingabe, { onFortschritt: (fertig, von) => meldungen.push(`${fertig}/${von}`), ...optionen })]); } catch (f) { fehler = f; }
  clearTimeout(notbremse);
  return { ergebnis, fehler, meldungen, warnungen, worker: WebWorker.alle[angelegt], angelegt: WebWorker.alle.length - angelegt };
}
const kurz = ({ meldungen, warnungen: w }) => `${meldungen.join(" ")}${w.length ? ` · „${w.join("“ „")}“` : ""}`;

globalThis.Worker = WebWorker;
{
  const l = await lauf(), { nachricht, puffer } = l.worker.auftraege[0];
  pruefe("Mit Worker: dasselbe Ergebnis wie rechneTage, Reihe für Reihe", gleich(l.ergebnis, soll) && !l.fehler && !l.warnungen.length, kurz(l));
  pruefe("… 16 Meldungen, nach jedem Stichtag eine", gleich(l.meldungen, JEDER_TAG));
  pruefe("… gestartet als Modul aus sonnenrechner.js, genau einer, und danach beendet", l.angelegt === 1 && /\/src\/sonnenrechner\.js$/.test(l.worker.adresse) && gleich(l.worker.optionen, { type: "module" }) && l.worker.beendet && l.worker.onmessage === null);
  pruefe("Kopien statt Übergabe: Alle fünf Reihen des Rasters haben auf der Seite danach noch ihre Länge und ihre Werte", rasterHeil());
  pruefe("… übergeben (und danach leer) sind nur die Kopien", puffer.length === 5 && puffer.every((p) => p.byteLength === 0) && REIHEN.every((name) => nachricht.raster[name].length === 0));
  // Was das Raster sonst noch trägt (etwa seine Lage), braucht der Worker nicht.
  const mitMehr = { ...raster, west: 1, nord: 2, art: new Uint8Array(raster.h.length) };
  await L.starteRechnung(mitMehr, tage);
  pruefe("… geschickt wird nur, was rechneTage braucht", gleich(Object.keys(WebWorker.alle.at(-1).auftraege[0].nachricht.raster).sort(), ["box", "spalten", "zeilen", "zelle", "zielZmax", ...REIHEN].sort()) && mitMehr.art.length > 0);
  const still = await L.starteRechnung(raster, tage);
  pruefe("Ohne Optionen geht es auch", gleich(still, soll));
}

// Fällt der Worker aus, rechnet die Seite – mit demselben Ergebnis. Meldet er
// sich nicht (mehr), wartet sie die Zeitgrenze ab (hier 0,5 s statt 20 s).
const wartezeit = L.STANDARD.wartezeitMs;
for (const [was, neuerWorker, grund, ms = wartezeit] of [
  ["stürzt ab, sobald er das Raster hat (die Kopien sind dann schon übergeben)", neuerWorkerMit("nach-uebergabe"), /Absturz nach der Übergabe/],
  ["stürzt nach drei Stichtagen ab", neuerWorkerMit("mittendrin"), /Absturz mittendrin/],
  ["meldet einen Fehler", neuerWorkerMit("meldet-fehler"), /kein Speicher frei/],
  ["meldet sich nicht", neuerWorkerMit("stumm"), /meldet sich nicht/, 500],
  ["meldet sich nach drei Stichtagen nicht mehr", neuerWorkerMit("verstummt"), /meldet sich nicht/, 500],
  ["lädt sein Programm nicht", () => new WebWorker(new URL("../src/gibt-es-nicht.js", import.meta.url), { type: "module" }), /gibt-es-nicht/],
]) {
  L.STANDARD.wartezeitMs = ms;
  const l = await lauf({ neuerWorker });
  L.STANDARD.wartezeitMs = wartezeit;
  pruefe(`Der Worker ${was}: Die Seite rechnet weiter, mit demselben Ergebnis`, gleich(l.ergebnis, soll) && l.warnungen.length === 1 && grund.test(l.warnungen[0]), l.warnungen.join(""));
  pruefe("… der Fortschritt geht dabei nie zurück, das Raster ist heil, der Worker beendet", gleich(l.meldungen, JEDER_TAG) && rasterHeil() && l.worker.beendet);
}
{
  // Ein Browser ohne Worker – und einer, der den Auftrag nicht annimmt
  delete globalThis.Worker;
  const ohne = await lauf();
  globalThis.Worker = WebWorker;
  pruefe("Kennt der Browser keine Web Worker, rechnet gleich die Seite", gleich(ohne.ergebnis, soll) && ohne.angelegt === 0 && ohne.warnungen.length === 1 && gleich(ohne.meldungen, JEDER_TAG) && rasterHeil(), kurz(ohne));
  const sperrig = { beendet: false, postMessage() { throw new Error("lässt sich nicht verschicken"); }, terminate() { this.beendet = true; } };
  const l = await lauf({ neuerWorker: () => sperrig });
  pruefe("Nimmt der Worker den Auftrag nicht an, wird er beendet, und die Seite rechnet", gleich(l.ergebnis, soll) && sperrig.beendet && /nicht verschicken/.test(l.warnungen[0]));
  const unlesbar = { postMessage() { queueMicrotask(() => this.onmessageerror({})); }, terminate() { this.beendet = true; } };
  const u = await lauf({ neuerWorker: () => unlesbar });
  pruefe("… ebenso, wenn seine Nachricht nicht zu lesen ist", gleich(u.ergebnis, soll) && unlesbar.beendet && u.warnungen.length === 1);
}
{
  // Scheitert auch die Seite, gibt es einen Fehler mit Grund.
  const kaputt = tage.map((t) => ({ ...t, staende: null })), l = await lauf({}, kaputt);
  pruefe("Scheitern Worker und Seite, kommt ein SonnenFehler mit dem Grund „rechnen“", l.fehler instanceof L.SonnenFehler && l.fehler.grund === "rechnen" && l.ergebnis === null && l.worker.beendet, String(l.fehler));
}

// =========================================================================
// 3. Abbruch (der Plan schließt sich)
// =========================================================================
const istAbbruch = (l) => l.fehler instanceof L.SonnenFehler && l.fehler.grund === "abgebrochen" && l.ergebnis === null && l.warnungen.length === 0;
const gleichDanach = () => new Promise((weiter) => setTimeout(weiter, 60));
{
  const l = await lauf({ signal: AbortSignal.abort() });
  pruefe("Schon vor dem Start abgebrochen: Es wird gar kein Worker angelegt", istAbbruch(l) && l.angelegt === 0 && !l.meldungen.length);

  for (const [wo, neuerWorker] of [["im Worker", undefined], ["auf der Seite", () => { throw new Error("ohne Worker"); }]]) {
    const abbruch = new AbortController(), meldungen = [];
    const m = await lauf({ neuerWorker, signal: abbruch.signal, onFortschritt: (fertig) => { meldungen.push(fertig); if (fertig === 2) abbruch.abort(); } });
    await gleichDanach();
    const abgebrochen = m.fehler instanceof L.SonnenFehler && m.fehler.grund === "abgebrochen" && m.ergebnis === null;
    pruefe(`Abbruch ${wo} nach dem zweiten Stichtag: Grund „abgebrochen“, danach keine Meldung mehr`, abgebrochen && gleich(meldungen, [1, 2]) && (neuerWorker || (m.worker.beendet && !m.warnungen.length)), `gemeldet: ${meldungen}`);
  }
  // Während der Worker noch startet
  const abbruch = new AbortController(), versprechen = lauf({ signal: abbruch.signal });
  abbruch.abort();
  const s = await versprechen;
  pruefe("Abbruch, während der Worker startet: Er wird beendet, die Seite rechnet nicht weiter", istAbbruch(s) && s.worker.beendet && !s.meldungen.length);
  // Fällt der Worker aus und kommt der Abbruch erst danach
  const spaet = new AbortController(), gestoert = [];
  const p = await lauf({ neuerWorker: neuerWorkerMit("mittendrin"), signal: spaet.signal, onFortschritt: (fertig) => { gestoert.push(fertig); if (fertig === 5) spaet.abort(); } });
  pruefe("Abbruch, nachdem der Worker schon ausgefallen ist: Auch die Rechnung auf der Seite hört auf", p.fehler && p.fehler.grund === "abgebrochen" && gleich(gestoert, [1, 2, 3, 4, 5]), `gemeldet: ${gestoert}`);
  // Nach dem Ende stört ein Abbruch nicht mehr
  const danach = new AbortController(), f = await lauf({ signal: danach.signal });
  danach.abort();
  pruefe("Ein Abbruch nach dem Ende ändert nichts – und ein zweiter Lauf geht", gleich(f.ergebnis, soll) && gleich((await lauf()).ergebnis, soll) && rasterHeil());
}

// =========================================================================
// 4. Häppchen
// =========================================================================
{
  // Eine Uhr zum Anfassen: Bei jedem Ablesen sind 20 ms vergangen. Bei 50 ms
  // je Häppchen passen drei Sonnenstände hinein, dann kommt eine Pause.
  let zeit = 0, pausen = 0;
  const [uhr, warte] = [performance.now, globalThis.setTimeout];
  performance.now = () => (zeit += 20);
  globalThis.setTimeout = (tu, ms) => { if (ms === 0) pausen++; return warte(tu, ms); };
  const l = await lauf({ neuerWorker: () => { throw new Error("ohne Worker"); } });
  performance.now = uhr;
  globalThis.setTimeout = warte;
  const staende = tage.reduce((summe, t) => summe + t.staende.length, 0);
  pruefe("Auf der Seite wird in Häppchen gerechnet: spätestens nach 50 ms eine Pause, in der der Bildschirm zu Wort kommt", gleich(l.ergebnis, soll) && L.STANDARD.haeppchenMs === 50 && pausen === Math.ceil((staende + 1) / 3), `${staende} Sonnenstände, ${pausen} Pausen`);
}

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
