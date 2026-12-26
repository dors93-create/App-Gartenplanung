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
// scheitert, gar nichts prüft oder hängen bleibt (siehe ausfuehren.cjs).
//
// Mehrere Dateien laufen nebeneinander (so viele, wie der Rechner Kerne hat,
// weniger einen, höchstens 3 – oder TEST_NEBENEINANDER). Die Ausgabe einer
// Datei steht trotzdem am Stück da: Sie erscheint, sobald die Datei fertig
// ist. Prüfungen der Rechenzeit stört das nicht (siehe rechenzeit.mjs).
import { readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fuehreAlleAus, anzahlReihen, kerne, zeit, zeigeUebersicht } from "./ausfuehren.cjs";

const HIER = path.dirname(fileURLToPath(import.meta.url));
// Anderer Ordner nur für den Test dieser Datei (testwerkzeuge.test.mjs).
const ORDNER = process.env.TEST_ORDNER ? path.resolve(process.env.TEST_ORDNER) : HIER;
const ENDUNG = ".test.mjs";

// Die längsten zuerst: So bleibt am Ende nicht eine lange Datei allein übrig,
// während die anderen Reihen schon fertig sind. (Nur die Reihenfolge – was
// hier fehlt, läuft danach. Wie lange jede dauert, steht am Ende des Laufs.)
const LAENGSTE = ["flaechen", "planblatt", "erkennung", "luftbild-echt", "analysebild", "flaechenvorschlaege", "rasenwege", "luftbild-nachbau", "bilanz", "zauberstab", "hoehen", "umriss"];

// Hängt eine Datei, wird sie nach dieser Zeit beendet (die längste braucht
// allein anderthalb Minuten).
const HOECHSTENS_S = Number(process.env.TEST_HOECHSTENS_S) || 600;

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
const reihen = anzahlReihen(Math.min(3, kerne() - 1), auswahl.length);

const beginn = performance.now();
const ergebnisse = await fuehreAlleAus(auswahl.map((name) => ({ name, argumente: [path.join(ORDNER, name + ENDUNG)] })), { reihen, hoechstensS: HOECHSTENS_S });
zeigeUebersicht(ergebnisse);

const rot = ergebnisse.filter((e) => !e.gut);
const wie = `${zeit((performance.now() - beginn) / 1000)}, ${reihen === 1 ? "nacheinander" : `${reihen} nebeneinander`}`;
console.log(rot.length
  ? `\nFEHLGESCHLAGEN: ${rot.map((e) => e.name).join(", ")} (${ergebnisse.length} Dateien, ${wie})`
  : `\nAlle Tests bestanden: ${ergebnisse.length} Dateien, ${ergebnisse.reduce((n, e) => n + e.gesamt, 0).toLocaleString("de-DE")} Prüfungen (${wie})`);
process.exit(rot.length ? 1 : 0);
