// =========================================================================
// Testdateien ausführen – der gemeinsame Teil von „npm test“ (alle.mjs) und
// den Browser-Tests (browser.cjs)
// -------------------------------------------------------------------------
// Startet Testdateien als eigene Programme, auf Wunsch mehrere nebeneinander,
// und sagt für jede, ob sie bestanden ist und wie lange sie gebraucht hat.
//
// Grün ist eine Testdatei nur, wenn alles zusammenpasst: Sie endet mit der
// Zeile „ERGEBNIS: 23 von 23 Prüfungen bestanden“, hat mindestens eine
// Prüfung, alle sind bestanden, und das Programm meldet keinen Fehler. Fehlt
// die Zeile, ist der Test unterwegs stehen geblieben – auch dann, wenn das
// Programm so tut, als wäre alles gut. Und keine Zeile beginnt mit „FEHLER“:
// Scheitert eine Prüfung, auf die der Test nicht gewartet hat, erst nach der
// Schlusszeile, zählt diese sie nicht mit.
// =========================================================================
const { spawn } = require('child_process');
const os = require('os');
const path = require('path');

const WURZEL = path.join(__dirname, '..');

// Wird der Lauf abgebrochen (Strg + C), enden auch die Tests, die gerade
// laufen.
const laufend = new Set();
process.on('exit', () => { for (const kind of laufend) kind.kill(); });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => process.exit(1));

/** Eine Testdatei ausführen.
 *  auftrag: { name, argumente: [Datei, …], umgebung }
 *  hoechstensS: hängt die Datei so lange, wird sie beendet (Sekunden)
 *  sofort: ihre Ausgabe gleich zeigen (sonst nur sammeln)
 *  Rückgabe: { name, ausgabe, sekunden, gut, grund, gesamt } */
function fuehreAus(auftrag, { hoechstensS, sofort = false }) {
  return new Promise((fertig) => {
    const beginn = performance.now(), stuecke = [];
    const kind = spawn(process.execPath, auftrag.argumente, { cwd: WURZEL, env: { ...process.env, ...auftrag.umgebung }, stdio: ['ignore', 'pipe', 'pipe'] });
    laufend.add(kind);
    for (const strom of [kind.stdout, kind.stderr]) strom.on('data', (d) => { stuecke.push(d); if (sofort) process.stdout.write(d); });
    let haengt = false;
    const uhr = setTimeout(() => { haengt = true; kind.kill('SIGKILL'); }, hoechstensS * 1000);
    const ende = (rueckgabe, signal) => {
      clearTimeout(uhr);
      laufend.delete(kind);
      const ausgabe = Buffer.concat(stuecke).toString('utf-8');
      const urteil = haengt ? { gut: false, grund: `hängt – nach ${hoechstensS} s beendet`, gesamt: 0 } : beurteile(ausgabe, rueckgabe, signal);
      fertig({ name: auftrag.name, ausgabe, sekunden: (performance.now() - beginn) / 1000, ...urteil });
    };
    kind.on('error', (f) => { stuecke.push(Buffer.from(String(f))); ende(-1, null); });
    kind.on('close', ende);
  });
}

/** Bestanden? (Die Regeln stehen oben.) */
function beurteile(ausgabe, rueckgabe, signal) {
  const zeilen = [...ausgabe.matchAll(/^ERGEBNIS: (\d+) von (\d+) Prüfungen bestanden/gm)];
  const [, bestanden, gesamt] = zeilen.length ? zeilen[zeilen.length - 1].map(Number) : [0, 0, 0];
  const grund = signal ? `abgestürzt (${signal})`
    : !zeilen.length ? `abgestürzt – die Schlusszeile fehlt (Rückgabe ${rueckgabe})`
    : !gesamt ? 'prüft nichts'
    : bestanden < gesamt ? `${gesamt - bestanden} von ${gesamt} Prüfungen gescheitert`
    : /^FEHLER/m.test(ausgabe) ? 'eine Zeile „FEHLER“, die in der Schlusszeile fehlt'
    : rueckgabe !== 0 ? `alle Prüfungen bestanden, aber Rückgabe ${rueckgabe}`
    : '';
  return { gut: !grund, grund, gesamt };
}

/** Mehrere Aufträge ausführen, in so vielen Reihen nebeneinander: Ist eine
 *  Reihe frei, nimmt sie den nächsten. Die Ausgabe jedes Auftrags steht am
 *  Stück da – läuft nur einer nach dem anderen, erscheint sie sofort, sonst,
 *  sobald er fertig ist. Rückgabe: die Ergebnisse in der Reihenfolge der
 *  Aufträge. */
async function fuehreAlleAus(auftraege, { reihen, hoechstensS }) {
  const ergebnisse = [], offen = auftraege.map((auftrag, i) => ({ auftrag, i })), sofort = reihen === 1;
  await Promise.all(Array.from({ length: reihen }, async () => {
    while (offen.length) {
      const { auftrag, i } = offen.shift();
      if (sofort) console.log(`\n===== ${auftrag.name} =====`);
      const e = await fuehreAus(auftrag, { hoechstensS, sofort });
      ergebnisse[i] = e;
      if (!sofort) console.log(`\n===== ${e.name} =====\n${e.ausgabe.trimEnd()}`);
      if (!e.gut) console.log(`>>>>> ${e.name}: ${e.grund}`);
    }
  }));
  return ergebnisse;
}

/** Wie viele Reihen: TEST_NEBENEINANDER – oder, was die Vorgabe sagt. */
function anzahlReihen(vorgabe, auftraege) {
  const wunsch = Math.floor(Number(process.env.TEST_NEBENEINANDER));
  return Math.max(1, Math.min(auftraege, wunsch >= 1 ? wunsch : vorgabe));
}
const kerne = () => (os.availableParallelism ? os.availableParallelism() : os.cpus().length);

/** Eine Dauer zum Lesen: „8,4 s“ oder „21 min 5 s“. */
function zeit(s) {
  if (s < 99.5) return `${s.toFixed(1).replace('.', ',')} s`;
  const ganze = Math.round(s);
  return `${Math.floor(ganze / 60)} min ${ganze % 60} s`;
}

/** Am Ende des Laufs: je Test Ergebnis und Dauer, die längsten oben. */
function zeigeUebersicht(ergebnisse) {
  console.log('\n===== Übersicht =====');
  const breite = Math.max(...ergebnisse.map((e) => e.name.length));
  for (const e of [...ergebnisse].sort((a, b) => b.sekunden - a.sekunden)) {
    console.log(`${e.gut ? 'OK    ' : 'FEHLER'} ${e.name.padEnd(breite)} ${zeit(e.sekunden).padStart(12)}  ${e.gut ? `${e.gesamt} Prüfungen` : e.grund}`);
  }
}

module.exports = { fuehreAus, fuehreAlleAus, anzahlReihen, kerne, zeit, zeigeUebersicht };
