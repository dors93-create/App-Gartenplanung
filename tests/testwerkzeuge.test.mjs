// =========================================================================
// Test der Testwerkzeuge – ohne Browser, ohne Netz
// -------------------------------------------------------------------------
// Ein Test, der grün meldet, obwohl etwas nicht stimmt, ist schlimmer als
// keiner. Darum prüft diese Datei die Werkzeuge der anderen Tests:
// - alle.mjs und ausfuehren.cjs („npm test“): Der Lauf ist rot, sobald eine
//   Datei scheitert (auch erst nach ihrer Schlusszeile), abstürzt, still
//   abbricht, nichts prüft oder hängt; er findet jede Testdatei selbst, und
//   die Ausgabe je Datei bleibt am Stück – geprüft an kleinen erfundenen
//   Testdateien in einem eigenen Ordner;
// - browser.cjs kennt jeden Browser-Test und lässt sich von einem
//   TEST_ABSCHNITT, das noch gesetzt ist, nicht verkürzen; jeder davon
//   horcht auf Seitenfehler und unerwartete Browser-Fenster;
// - abschnitt.cjs: Ein langer Test in Abschnitten führt zusammen jeden Teil
//   genau einmal aus, und es fällt auf, wenn einer fehlt;
// - rechenzeit.mjs: Gezählt wird das Rechnen, nicht das Warten;
// - geduld.cjs: wann ein Versuch wiederholt wird – und wann nicht; eine
//   Schranke hält Antworten zurück, bis der Test sie freigibt;
// - tippen.cjs: Zwei schnelle Klicks liegen für die Seite immer gleich weit
//   auseinander, auch wenn sie den zweiten erst viel später verarbeitet.
// Aufruf: npm test (oder node tests/testwerkzeuge.test.mjs)
// =========================================================================
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { bestzeit, bestzeiten, einmalZeit } from "./rechenzeit.mjs";
import { zeit } from "./ausfuehren.cjs";
import { pruefeAbschnitte } from "./abschnitt.cjs";
import { besterVersuch, neueSchranke } from "./geduld.cjs";
import { doppelklick } from "./tippen.cjs";

let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };

const HIER = path.dirname(fileURLToPath(import.meta.url));
const ORDNER = fs.mkdtempSync(path.join(os.tmpdir(), "gruenriss-testwerkzeuge-"));
process.on("exit", () => fs.rmSync(ORDNER, { recursive: true, force: true }));

// Startet ein Programm und wartet auf sein Ende. Rückgabe: { code, text }
const starte = (argumente, umgebung = {}) => {
  const env = { ...process.env };
  for (const name of ["TEST_ORDNER", "TEST_NEBENEINANDER", "TEST_HOECHSTENS_S", "TEST_ABSCHNITT"]) delete env[name];
  const r = spawnSync(process.execPath, argumente, { env: { ...env, ...umgebung }, encoding: "utf-8" });
  return { code: r.status, text: r.stdout + r.stderr };
};
const laeufe = (umgebung, ...namen) => starte([path.join(HIER, "alle.mjs"), ...namen], { TEST_ORDNER: ORDNER, ...umgebung });
// Was die Übersicht am Ende des Laufs über eine Datei sagt
const urteil = (text, name) => { const m = new RegExp(`^(OK    |FEHLER) ${name} +[\\d,]+ s  (.*)$`, "m").exec(text); return m ? `${m[1].trim()}: ${m[2]}` : "nichts"; };

// --- 1. Erfundene Testdateien: Was ist grün, was rot? ---------------------
{
  const SCHLUSS = (a, b) => `console.log("ERGEBNIS: ${a} von ${b} Prüfungen bestanden");`;
  // Zwei gute, die ihre Zeilen langsam schreiben (für „am Stück“)
  const langsam = (name) => `for (const n of [1, 2, 3]) { console.log("OK    ${name} " + n); await new Promise((w) => setTimeout(w, 120)); }\n${SCHLUSS(3, 3)}`;
  const DATEIEN = {
    "gut-a": langsam("gut-a"),
    "gut-b": langsam("gut-b"),
    gescheitert: `console.log("OK    eins");\nconsole.log("FEHLER zwei");\n${SCHLUSS(1, 2)}\nprocess.exit(1);`,
    verschwiegen: `console.log("OK    eins");\nconsole.log("FEHLER zwei");\n${SCHLUSS(1, 2)}`,
    // Eine Prüfung, auf die niemand wartet, scheitert erst nach der Schlusszeile
    nachzuegler: `setTimeout(() => console.log("FEHLER drei"), 50);\nconsole.log("OK    eins");\n${SCHLUSS(1, 1)}`,
    wirft: `console.log("OK    eins");\nthrow new Error("kaputt");`,
    bricht_ab: `console.log("OK    eins");\nprocess.exit(0);`,
    bleibt_stehen: `console.log("OK    eins");\nawait new Promise(() => {});\n${SCHLUSS(1, 1)}`,
    prueft_nichts: SCHLUSS(0, 0),
    rueckgabe: `${SCHLUSS(2, 2)}\nprocess.exit(3);`,
    abgeschossen: `${SCHLUSS(2, 2)}\nprocess.kill(process.pid, "SIGKILL");\nawait new Promise((w) => setTimeout(w, 5000));`,
  };
  for (const [name, inhalt] of Object.entries(DATEIEN)) fs.writeFileSync(path.join(ORDNER, `${name}.test.mjs`), inhalt + "\n");
  fs.writeFileSync(path.join(ORDNER, "helfer.mjs"), `console.log("Ich bin kein Test");\n`);

  const alles = laeufe({ TEST_NEBENEINANDER: "3" });
  const ERWARTET = {
    "gut-a": "OK: 3 Prüfungen",
    "gut-b": "OK: 3 Prüfungen",
    gescheitert: "FEHLER: 1 von 2 Prüfungen gescheitert",
    verschwiegen: "FEHLER: 1 von 2 Prüfungen gescheitert",
    nachzuegler: "FEHLER: eine Zeile „FEHLER“, die in der Schlusszeile fehlt",
    wirft: "FEHLER: abgestürzt – die Schlusszeile fehlt (Rückgabe 1)",
    bricht_ab: "FEHLER: abgestürzt – die Schlusszeile fehlt (Rückgabe 0)",
    bleibt_stehen: "FEHLER: abgestürzt – die Schlusszeile fehlt (Rückgabe 13)",
    prueft_nichts: "FEHLER: prüft nichts",
    rueckgabe: "FEHLER: alle Prüfungen bestanden, aber Rückgabe 3",
    abgeschossen: "FEHLER: abgestürzt (SIGKILL)",
  };
  for (const [name, soll] of Object.entries(ERWARTET)) {
    const ist = urteil(alles.text, name);
    pruefe(`npm test, Datei „${name}“: ${soll}`, ist === soll, ist === soll ? "" : ist);
  }
  const schluss = alles.text.trimEnd().split("\n").pop();
  const rote = Object.keys(ERWARTET).filter((n) => ERWARTET[n].startsWith("FEHLER"));
  pruefe("npm test: Der ganze Lauf ist rot (Rückgabe 1), die Schlusszeile nennt genau die roten Dateien; was nicht auf .test.mjs endet, läuft nicht mit",
    alles.code === 1 && /^FEHLGESCHLAGEN: (.*) \(11 Dateien, [\d,]+ s, 3 nebeneinander\)$/.test(schluss) && RegExp.$1.split(", ").sort().join() === [...rote].sort().join() && !alles.text.includes("Ich bin kein Test"), schluss);
  pruefe("npm test: Bei jeder roten Datei steht der Grund auch gleich unter ihrer Ausgabe", rote.every((n) => alles.text.includes(`>>>>> ${n}: ${ERWARTET[n].replace("FEHLER: ", "")}`)));

  // Einzelne Dateien wählen (mit und ohne Endung, auch mit Pfad)
  const gute = laeufe({ TEST_NEBENEINANDER: "2" }, "gut-a", "tests/gut-b.test.mjs");
  pruefe("npm test -- gut-a tests/gut-b.test.mjs: nur diese beiden laufen, alles grün (Rückgabe 0)",
    gute.code === 0 && /\nAlle Tests bestanden: 2 Dateien, 6 Prüfungen \([\d,]+ s, 2 nebeneinander\)\n$/.test(gute.text) && !gute.text.includes("gescheitert"), gute.text.trimEnd().split("\n").pop());
  const block = (n) => `===== ${n} =====\nOK    ${n} 1\nOK    ${n} 2\nOK    ${n} 3\nERGEBNIS: 3 von 3 Prüfungen bestanden\n`;
  pruefe("… beide schreiben gleichzeitig, und doch steht die Ausgabe jeder Datei am Stück da", ["gut-a", "gut-b"].every((n) => gute.text.includes(block(n))));
  const einzeln = laeufe({ TEST_NEBENEINANDER: "1" }, "gut-a", "gut-b");
  pruefe("TEST_NEBENEINANDER=1: nacheinander, ebenso grün und am Stück", einzeln.code === 0 && einzeln.text.includes("nacheinander") && ["gut-a", "gut-b"].every((n) => einzeln.text.includes(block(n))));

  const falsch = laeufe({}, "gut-a", "gibt-es-nicht");
  pruefe("Ein Name, den es nicht gibt: Es läuft nichts, Rückgabe 1, und die Meldung nennt ihn und alle, die es gibt",
    falsch.code === 1 && falsch.text.startsWith("Diese Tests gibt es nicht: gibt-es-nicht\nEs gibt: ") && !falsch.text.includes("====="), falsch.text.split("\n")[0]);

  // Eine Datei, die nie fertig wird
  fs.writeFileSync(path.join(ORDNER, "haengt.test.mjs"), `console.log("OK    eins");\nsetInterval(() => {}, 1000);\n`);
  const beginn = Date.now();
  const haengt = laeufe({ TEST_HOECHSTENS_S: "1" }, "haengt");
  pruefe("Eine Datei, die hängt, wird nach der Höchstzeit beendet – der Lauf ist rot statt endlos",
    haengt.code === 1 && urteil(haengt.text, "haengt") === "FEHLER: hängt – nach 1 s beendet" && Date.now() - beginn < 60000, urteil(haengt.text, "haengt"));

  pruefe("Eine Dauer zum Lesen: „8,4 s“, „99,4 s“, „1 min 40 s“, „21 min 5 s“", [8.4, 99.4, 99.6, 1265].map(zeit).join(" | ") === "8,4 s | 99,4 s | 1 min 40 s | 21 min 5 s", [8.4, 99.4, 99.6, 1265].map(zeit).join(" | "));
}

// --- 2. Keine Testdatei wird vergessen -----------------------------------
{
  const vorhanden = (endung) => fs.readdirSync(HIER).filter((d) => d.endsWith(endung)).map((d) => d.slice(0, -endung.length)).sort().join(", ");
  const node = starte([path.join(HIER, "alle.mjs"), "gibt-es-nicht"]).text;
  pruefe("„npm test“ kennt jede Datei tests/*.test.mjs", node.includes(`Es gibt: ${vorhanden(".test.mjs")}\n`), node.split("\n")[1]);
  const paket = JSON.parse(fs.readFileSync(path.join(HIER, "..", "package.json"), "utf-8"));
  pruefe("„npm test“ ruft genau alle.mjs auf", paket.scripts.test === "node tests/alle.mjs", paket.scripts.test);
  const browser = starte([path.join(HIER, "browser.cjs"), "gibt-es-nicht"]);
  const moeglich = (/Möglich sind: (.*)/.exec(browser.text) || ["", ""])[1].split(", ").sort().join(", ");
  pruefe("„npm run test:browser“ kennt jede Datei tests/*.test.cjs; ein unbekannter Name bricht ab (Rückgabe 1)", browser.code === 1 && moeglich === vorhanden(".test.cjs"), moeglich);
  const horcht = (datei, worauf) => fs.readFileSync(path.join(HIER, `${datei}.test.cjs`), "utf-8").includes(`.on('${worauf}'`);
  const taub = vorhanden(".test.cjs").split(", ").filter((d) => !horcht(d, "pageerror") || !horcht(d, "dialog"));
  pruefe("Jeder Browser-Test horcht auf Seitenfehler und auf unerwartete Browser-Fenster", taub.length === 0, taub.join(", "));
  // (Wer TEST_ABSCHNITT sieht, sagt am Ende, was er ausgeführt hat – siehe 3.)
  const mitAbschnitt = starte([path.join(HIER, "browser.cjs"), "gibt-es-nicht"], { TEST_ABSCHNITT: "1/9" });
  pruefe("… ein TEST_ABSCHNITT, das noch gesetzt ist, gilt dort nicht: Sonst liefe von „zeichnen“ nur ein Neuntel, und alles wäre grün", mitAbschnitt.code === 1 && mitAbschnitt.text === browser.text, (/^ABSCHNITT.*$/m.exec(mitAbschnitt.text) || [""])[0]);
}

// --- 3. Ein langer Test in Abschnitten -------------------------------------
{
  // Ein erfundener Test mit neun Teilen: 1.1 und 1.2 gehören zusammen (samt
  // „Summe“ am Ende), die Nummer 4 kommt zweimal vor.
  const TEST = path.join(ORDNER, "abschnitte.cjs");
  fs.writeFileSync(TEST, `const { dran } = require(${JSON.stringify(path.join(HIER, "abschnitt.cjs"))});
const teil = (nr, gruppe) => { if (dran(nr, gruppe)) console.log("Teil " + nr); };
teil("1.1", "eins"); teil("1.2", "eins"); teil(2); teil(3); teil(4); teil(4); teil(5); teil("6b"); teil("Summe", "eins");
`);
  const teile = (text) => [...text.matchAll(/^Teil (.*)$/gm)].map((m) => m[1]);
  const ganz = starte([TEST]);
  pruefe("Ohne TEST_ABSCHNITT laufen alle Teile, ohne weitere Ausgabe", teile(ganz.text).join() === "1.1,1.2,2,3,4,4,5,6b,Summe" && !ganz.text.includes("ABSCHNITT"), teile(ganz.text).join());
  const drei = [1, 2, 3].map((n) => starte([TEST], { TEST_ABSCHNITT: `${n}/3` }).text);
  pruefe("In drei Abschnitten läuft jeder Teil genau einmal – jeder dritte, was zusammengehört, bleibt zusammen",
    drei.map((t) => teile(t).join("+")).join(" | ") === "1.1+1.2+4+4+Summe | 2+5 | 3+6b", drei.map((t) => teile(t).join("+")).join(" | "));
  pruefe("Jeder Abschnitt sagt am Ende, was er ausgeführt hat und was es gibt (die zweite Nummer 4 zählt eigens)",
    drei[0].trimEnd().endsWith("ABSCHNITT 1 von 3, gelaufen: 1.1, 1.2, 4, 4 (2), Summe – alle: 1.1, 1.2, 2, 3, 4, 4 (2), 5, 6b, Summe"), drei[0].trimEnd().split("\n").pop());
  pruefe("Zusammen vollständig: nichts zu beanstanden", pruefeAbschnitte(drei) === "", pruefeAbschnitte(drei));
  const ohne5 = drei.map((t) => t.replace("gelaufen: 2, 5 –", "gelaufen: 2 –"));
  pruefe("Fehlt ein Teil, fällt es auf", pruefeAbschnitte(ohne5) === "nicht gelaufen: Teil 5", pruefeAbschnitte(ohne5));
  const stumm = [drei[0], "Teil 2\n", drei[2]];
  pruefe("… ebenso ein Abschnitt, der unterwegs abgebrochen ist", pruefeAbschnitte(stumm) === "Abschnitt 2 sagt nicht, welche Teile er ausgeführt hat", pruefeAbschnitte(stumm));
  pruefe("… ein Abschnitt, der zweimal lief statt eines anderen", pruefeAbschnitte([drei[0], drei[1], drei[1]]) === "Abschnitt 3 sagt nicht, welche Teile er ausgeführt hat");
  const andere = [drei[0], drei[1], drei[2].replace("alle: 1.1, 1.2, 2,", "alle: 1.1, 1.2,")];
  pruefe("… und Abschnitte, die nicht dieselben Teile kennen", pruefeAbschnitte(andere) === "die Abschnitte kennen nicht dieselben Teile", pruefeAbschnitte(andere));
  const falsche = ["4/3", "0/3", "quatsch"].map((a) => starte([TEST], { TEST_ABSCHNITT: a }));
  pruefe("Ein unsinniger Abschnitt („4/3“, „0/3“, „quatsch“) bricht den Test ab, statt still nichts zu prüfen", falsche.every((r) => r.code === 1 && !teile(r.text).length && r.text.includes("erwartet wird etwa „2/3“")));
}

// --- 4. Rechenzeiten ---------------------------------------------------------
{
  // Eine Rechnung von einigen Millisekunden (n = 1: einfach, 2: doppelt so viel)
  const rechne = (n) => { let s = 0; for (let i = 0; i < n * 3e6; i++) s = (s * 31 + i) % 1000003; return s; };
  const schlaf = new Int32Array(new SharedArrayBuffer(4));
  const uhr = performance.now();
  const warten = bestzeit(() => Atomics.wait(schlaf, 0, 0, 60), 3);
  const gewartet = performance.now() - uhr;
  pruefe("Warten zählt nicht mit: dreimal 60 ms gewartet, gerechnet fast nichts", gewartet >= 175 && warten.ms < 10, `auf der Uhr ${gewartet.toFixed(0)} ms, gezählt ${warten.ms.toFixed(1)} ms`);

  const passt = (z) => z.doppelt / z.einfach > 1.7 && z.doppelt / z.einfach < 2.4;
  const z = bestzeiten({ einfach: () => rechne(1), doppelt: () => rechne(2) }, { genug: passt });
  pruefe("Die doppelte Arbeit braucht etwa die doppelte Zeit", passt(z), `${z.einfach.toFixed(1)} ms und ${z.doppelt.toFixed(1)} ms, ${z.laeufe} Runden`);
  pruefe("Das Ergebnis der Rechnung kommt mit zurück", z.ergebnis.einfach === rechne(1) && z.ergebnis.doppelt === rechne(2) && einmalZeit(() => 42).ergebnis === 42);

  let runden = 0;
  const nie = bestzeit(() => { runden++; }, { laeufe: 3, hoechstens: 12, genug: () => false });
  pruefe("Reicht es nie, wird bis zur Höchstzahl gemessen – und nicht endlos", runden === 12 && nie.laeufe === 12, `${runden} Läufe`);
  runden = 0;
  bestzeit(() => { runden++; }, { laeufe: 3, hoechstens: 12, genug: () => true });
  pruefe("Reicht es gleich, bleibt es bei der Mindestzahl", runden === 3, `${runden} Läufe`);
  const zuLangsam = bestzeit(() => rechne(4), { laeufe: 3, hoechstens: 8, genug: (ms) => ms <= z.einfach * 2 });
  pruefe("Eine Rechnung, die viermal so lange braucht, hält die doppelte Zeit auch im besten Lauf nicht ein", zuLangsam.ms > z.einfach * 2 && zuLangsam.laeufe === 8, `${zuLangsam.ms.toFixed(1)} ms, Grenze ${(z.einfach * 2).toFixed(1)} ms`);
}

// --- 5. Wiederholen – aber nur, wo es erlaubt ist --------------------------
{
  const versuche = [];
  const m = await besterVersuch(async (nr) => { versuche.push(nr); return [90, 70, 55, 40][nr - 1]; }, (ms) => ms <= 60);
  pruefe("Zeitgrenze: Gemessen wird, bis ein Versuch sie einhält (90, 70, 55 ms bei höchstens 60)", m === 55 && versuche.join() === "1,2,3", `${m} ms nach ${versuche.length} Versuchen`);
  let anzahl = 0;
  const zuLangsam = await besterVersuch(async () => { anzahl++; return 90; }, (ms) => ms <= 60);
  pruefe("Hält sie kein Versuch ein, bleibt der letzte stehen (rot) – nach fünf Versuchen", zuLangsam === 90 && anzahl === 5, `${zuLangsam} ms nach ${anzahl} Versuchen`);

  // Eine Schranke: Wer an ihr wartet, kommt erst durch, wenn sie aufgeht.
  const schranke = neueSchranke(), durch = [];
  const komme = (name) => schranke.offen().then(() => durch.push(name));
  const kurz = () => new Promise((weiter) => setTimeout(weiter, 20));
  komme("a"); await kurz(); const anfangs = durch.join();
  schranke.zu(); schranke.zu(); komme("b"); komme("c"); await kurz(); const geschlossen = durch.join();
  schranke.auf(); schranke.auf(); await kurz(); const geoeffnet = durch.join();
  schranke.zu(); komme("d"); await kurz(); const wieder = durch.join();
  schranke.auf(); await kurz();
  pruefe("Schranke: anfangs offen; geschlossen wartet jede Antwort, geöffnet kommen alle – auch beim zweiten Mal", anfangs === "a" && geschlossen === "a" && geoeffnet === "a,b,c" && wieder === "a,b,c" && durch.join() === "a,b,c,d", [anfangs, geschlossen, geoeffnet, wieder, durch.join()].join(" | "));
}

// --- 6. Zwei schnelle Klicks, eine langsame Seite ---------------------------
{
  // Eine Seite zum Schein: Jeden Klick verarbeitet sie erst nach `traege`
  // Millisekunden (wie auf einem ausgelasteten Rechner). Ihre kleine App
  // öffnet beim ersten Klick etwas und lässt danach `sperre` Millisekunden
  // lang keinen Klick durch – gemessen mit der Uhr der Seite, wie die echte
  // App es an einigen Stellen tut. Rückgabe: was der Reihe nach geschah – und
  // mit `nach`, ob die Sperre so lange nach dem zweiten Klick schon vorbei war
  // (nachgesehen wird erst nach 0,3 s, wie auf einem langsamen Rechner).
  const klickeZweimal = async (traege, sperre, abstand, nach = null) => {
    const hoerer = new Set(), beginn = Date.now() - performance.now();
    const fenster = vm.createContext({
      setTimeout, clearTimeout, setInterval, clearInterval,
      performance: Object.create({ now: () => performance.now() }),
      addEventListener: (art, tu) => hoerer.add({ art, tu }),
      removeEventListener: (art, tu) => { for (const h of hoerer) if (h.art === art && h.tu === tu) hoerer.delete(h); },
    });
    fenster.window = fenster;
    const inDerSeite = (tu, was) => vm.runInContext(`(${tu})`, fenster)(was);
    inDerSeite((sperre) => {
      const geschehen = (window.geschehen = []);
      let offenSeit = null, letzter = 0;
      window.addEventListener("click", (e) => {
        if (offenSeit === null) {
          offenSeit = performance.now();
          geschehen.push("offen");
          window.setTimeout(() => geschehen.push("Sperre vorbei"), sperre);
          clearTimeout(window.setTimeout(() => geschehen.push("abgestellter Wecker"), sperre));
        } else {
          geschehen.push(performance.now() - offenSeit < sperre ? "gesperrt" : "durchgekommen");
          geschehen.push(`${Math.round(e.timeStamp - letzter)} ms`);
        }
        letzter = e.timeStamp;
      });
    }, sperre);
    const anfangs = hoerer.size;
    const melde = (art, zeit) => { for (const h of [...hoerer]) if (h.art === art) h.tu({ timeStamp: zeit * 1000 - beginn }); };
    const cdp = {
      detach: async () => {},
      send: async (_, { type, timestamp }) => {
        if (type === "mousePressed") { await new Promise((weiter) => setTimeout(weiter, traege)); melde("mousedown", timestamp); }
        if (type === "mouseReleased") melde("click", timestamp);
      },
    };
    const nachsehen = nach === null ? null : async () => { await new Promise((weiter) => setTimeout(weiter, 300)); return fenster.geschehen.includes("Sperre vorbei"); };
    const vorbei = await doppelklick({ evaluate: async (tu, was) => inDerSeite(tu, was), context: () => ({ newCDPSession: async () => cdp }) }, [10, 10], { abstand, nach: nach ?? 0, nachsehen });
    const wieEcht = !Object.hasOwn(fenster.performance, "now") && fenster.setTimeout === setTimeout && hoerer.size === anfangs;
    await new Promise((weiter) => setTimeout(weiter, sperre + 60));
    return { geschehen: fenster.geschehen.join(", "), wieEcht, vorbei };
  };
  const schnell = await klickeZweimal(0, 200, 130), langsam = await klickeZweimal(400, 200, 130);
  pruefe("Zwei schnelle Klicks: Eine Sperre von 0,2 s hält den zweiten auf – auch, wenn die Seite ihn erst 0,4 s später verarbeitet", schnell.geschehen === "offen, gesperrt, 130 ms, Sperre vorbei" && langsam.geschehen === schnell.geschehen, `${schnell.geschehen} | ${langsam.geschehen}`);
  const zuKurz = await klickeZweimal(0, 60, 130);
  pruefe("… ist die Sperre zu kurz (0,06 s), kommt er durch: Der Fehler fällt auf", zuKurz.geschehen === "offen, Sperre vorbei, durchgekommen, 130 ms", zuKurz.geschehen);
  const gleich = await klickeZweimal(400, 200, 130, 20), spaeter = await klickeZweimal(400, 200, 130, 300);
  pruefe("Nachsehen, was kurz nach dem zweiten Klick zu sehen ist: 0,02 s danach gilt die Sperre noch, 0,3 s danach nicht mehr – egal, wie lange das Nachsehen dauert", gleich.vorbei === false && spaeter.vorbei === true && [gleich, spaeter].every((k) => k.geschehen === schnell.geschehen), `${gleich.vorbei}, ${spaeter.vorbei} (${gleich.geschehen} | ${spaeter.geschehen})`);
  pruefe("… und danach geht die Uhr der Seite wieder wie immer", [schnell, langsam, zuKurz, gleich, spaeter].every((k) => k.wieEcht));
}

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
