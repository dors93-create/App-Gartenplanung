// Führt alle Tests ohne Browser aus – das ist „npm test“.
//
//   npm test                          alle
//   npm test -- bilanz umriss         nur einzelne (Name der Datei, mit oder
//                                     ohne „.test.mjs“)
//   TEST_NEBENEINANDER=1 npm test     nacheinander statt nebeneinander
//
// Eine neue Testdatei tests/<name>.test.mjs läuft von selbst mit – sie muss
// nirgends eingetragen werden. Sie braucht nur dieselbe Schlusszeile wie die
// anderen („ERGEBNIS: 23 von 23 Prüfungen bestanden“): Fehlt sie, ist die
// Datei unterwegs abgestürzt, und der Lauf ist rot. Ebenso, wenn eine Datei
// scheitert, gar nichts prüft oder hängen bleibt.
//
// Mehrere Dateien laufen nebeneinander (so viele, wie der Rechner Kerne hat,
// weniger einen, höchstens 3 – oder TEST_NEBENEINANDER). Die Ausgabe einer
// Datei steht trotzdem am Stück da: Sie erscheint, sobald die Datei fertig
// ist. Prüfungen der Rechenzeit stört das nicht (siehe rechenzeit.mjs).
import { spawn } from "node:child_process";
import { readdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HIER = path.dirname(fileURLToPath(import.meta.url));
// Anderer Ordner nur für den Test dieser Datei (testwerkzeuge.test.mjs).
const ORDNER = process.env.TEST_ORDNER ? path.resolve(process.env.TEST_ORDNER) : HIER;
const ENDUNG = ".test.mjs";

// Die längsten zuerst: So bleibt am Ende nicht eine lange Datei allein übrig,
// während die anderen Reihen schon fertig sind. (Nur die Reihenfolge – was
// hier fehlt, läuft danach. Wie lange jede dauert, steht am Ende des Laufs.)
const LAENGSTE = ["flaechen", "erkennung", "planblatt", "luftbild-echt", "analysebild", "flaechenvorschlaege", "luftbild-nachbau", "hoehen-nachbau", "hoehen", "zauberstab"];

// Hängt eine Datei, wird sie nach dieser Zeit beendet (die längste braucht
// allein rund eine Minute).
const HOECHSTENS_MS = (Number(process.env.TEST_HOECHSTENS_S) || 600) * 1000;

const platz = (name) => { const i = LAENGSTE.indexOf(name); return i < 0 ? LAENGSTE.length : i; };
const alle = readdirSync(ORDNER).filter((d) => d.endsWith(ENDUNG)).map((d) => d.slice(0, -ENDUNG.length))
  .sort((a, b) => platz(a) - platz(b) || a.localeCompare(b));

const gewuenscht = process.argv.slice(2).map((a) => path.basename(a).replace(/\.test\.mjs$/, ""));
const unbekannt = gewuenscht.filter((n) => !alle.includes(n));
if (unbekannt.length || !alle.length) {
  console.error(unbekannt.length ? `Diese Tests gibt es nicht: ${unbekannt.join(", ")}\nEs gibt: ${[...alle].sort().join(", ")}` : `Keine Testdatei (*${ENDUNG}) in ${ORDNER} gefunden.`);
  process.exit(1);
}
const auswahl = gewuenscht.length ? alle.filter((n) => gewuenscht.includes(n)) : alle;

const kerne = os.availableParallelism ? os.availableParallelism() : os.cpus().length;
const wunsch = Math.floor(Number(process.env.TEST_NEBENEINANDER));
const reihen = Math.min(auswahl.length, wunsch >= 1 ? wunsch : Math.max(1, Math.min(3, kerne - 1)));

// Wird der Lauf abgebrochen (Strg + C), enden auch die Dateien, die gerade
// laufen.
const laufend = new Set();
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => { for (const kind of laufend) kind.kill(); process.exit(1); });

/** Eine Datei ausführen; das Ergebnis samt ihrer ganzen Ausgabe. */
function fuehreAus(name) {
  return new Promise((fertig) => {
    const beginn = performance.now(), stuecke = [];
    const kind = spawn(process.execPath, [path.join(ORDNER, name + ENDUNG)], { cwd: path.dirname(HIER), stdio: ["ignore", "pipe", "pipe"] });
    laufend.add(kind);
    kind.stdout.on("data", (d) => stuecke.push(d));
    kind.stderr.on("data", (d) => stuecke.push(d));
    let haengt = false;
    const uhr = setTimeout(() => { haengt = true; kind.kill("SIGKILL"); }, HOECHSTENS_MS);
    const ende = (rueckgabe, signal) => {
      clearTimeout(uhr);
      laufend.delete(kind);
      const ausgabe = Buffer.concat(stuecke).toString("utf-8");
      const sekunden = (performance.now() - beginn) / 1000;
      fertig({ name, ausgabe, sekunden, ...beurteile(ausgabe, rueckgabe, signal, haengt) });
    };
    kind.on("error", (f) => { stuecke.push(Buffer.from(String(f))); ende(-1, null); });
    kind.on("close", ende);
  });
}

/** Grün ist eine Datei nur, wenn alles zusammenpasst: Schlusszeile da,
 *  mindestens eine Prüfung, alle bestanden, Rückgabe 0. */
function beurteile(ausgabe, rueckgabe, signal, haengt) {
  const zeilen = [...ausgabe.matchAll(/^ERGEBNIS: (\d+) von (\d+) Prüfungen bestanden/gm)];
  const [, bestanden, gesamt] = zeilen.length ? zeilen[zeilen.length - 1].map(Number) : [0, 0, 0];
  const grund = haengt ? `hängt – nach ${HOECHSTENS_MS / 1000} s beendet`
    : signal ? `abgestürzt (${signal})`
    : !zeilen.length ? `abgestürzt – die Schlusszeile fehlt (Rückgabe ${rueckgabe})`
    : !gesamt ? "prüft nichts"
    : bestanden < gesamt ? `${gesamt - bestanden} von ${gesamt} Prüfungen gescheitert`
    : rueckgabe !== 0 ? `alle Prüfungen bestanden, aber Rückgabe ${rueckgabe}`
    : "";
  return { gut: !grund, grund, gesamt };
}

const zeit = (s) => (s < 99.5 ? `${s.toFixed(1).replace(".", ",")} s` : `${Math.floor(s / 60)} min ${Math.round(s % 60)} s`);
const beginn = performance.now();
const ergebnisse = [], warteschlange = [...auswahl];
await Promise.all(Array.from({ length: reihen }, async () => {
  while (warteschlange.length) {
    const e = await fuehreAus(warteschlange.shift());
    ergebnisse.push(e);
    console.log(`\n===== ${e.name} =====\n${e.ausgabe.trimEnd()}`);
    if (!e.gut) console.log(`>>>>> ${e.name}: ${e.grund}`);
  }
}));

console.log("\n===== Übersicht =====");
for (const e of [...ergebnisse].sort((a, b) => b.sekunden - a.sekunden)) {
  console.log(`${e.gut ? "OK    " : "FEHLER"} ${e.name.padEnd(22)} ${zeit(e.sekunden).padStart(9)}  ${e.gut ? `${e.gesamt} Prüfungen` : e.grund}`);
}
const rot = ergebnisse.filter((e) => !e.gut);
// (Zur Sicherheit: Ist wirklich jede ausgewählte Datei gelaufen?)
const fehlen = auswahl.filter((n) => !ergebnisse.some((e) => e.name === n));
const wie = `${zeit((performance.now() - beginn) / 1000)}, ${reihen === 1 ? "nacheinander" : `${reihen} nebeneinander`}`;
console.log(rot.length || fehlen.length
  ? `\nFEHLGESCHLAGEN: ${[...rot.map((e) => e.name), ...fehlen.map((n) => `${n} (nicht gelaufen)`)].join(", ")} (${ergebnisse.length} von ${auswahl.length} Dateien gelaufen, ${wie})`
  : `\nAlle Tests bestanden: ${ergebnisse.length} Dateien, ${ergebnisse.reduce((n, e) => n + e.gesamt, 0).toLocaleString("de-DE")} Prüfungen (${wie})`);
process.exit(rot.length || fehlen.length ? 1 : 0);
