// =========================================================================
// Alle Browser-Tests nacheinander ausführen
// -------------------------------------------------------------------------
// Startet die App lokal (Vite-Entwicklungsserver), lässt die Tests dagegen
// laufen und beendet den Server wieder. Aufruf: npm run test:browser
//
// Voraussetzungen:
//  - Playwright mit Chromium (in den Claude-Sitzungen vorinstalliert; es steht
//    bewusst nicht in package.json).
//  - Netzzugriff auf www.wfs.nrw.de: Die Tests ablauf, feinheiten, gaerten
//    und rasen-bilanz fragen das echte Kataster ab (wenige Anfragen).
//    Luftbild und Adresssuche werden nicht belastet.
//    Antwortet das Kataster nicht, antwortet der Nachbau mit erfundenen
//    Grundstücken (tests/kataster-nachbau.cjs): Geprüft wird das einmal am
//    Anfang, für alle Tests zusammen; die Ausgabe sagt es mit einer Zeile
//    „HINWEIS: Kataster nicht erreichbar – …“. Erzwingen lässt sich das eine
//    oder andere mit KATASTER=echt bzw. KATASTER=nachbau.
//
// Einzelne Tests wählen: npm run test:browser -- gaerten rasen-bilanz
// Anderer Port für den Entwicklungsserver (etwa wenn 5199 belegt ist):
// TEST_PORT=5301 npm run test:browser
// =========================================================================
const { spawn } = require('child_process');
const http = require('http');
const path = require('path');
const kataster = require('./kataster-nachbau.cjs');

const WURZEL = path.join(__dirname, '..');
const PORT = Number(process.env.TEST_PORT) || 5199;
const ADRESSE = `http://127.0.0.1:${PORT}/`;
// Die ersten neun prüfen den Gartenplaner (rasen-bilanz: der Rasen, der
// mitrechnet, und die Flächenbilanz; zeichnen: die Werkzeuge des Editors;
// zauberstab-bedienung: der Zauberstab (Fahrplan-Schritt 4) mit den
// Nachbauten von Luftbild, Höhenmodell und Kataster; planansicht: das Blatt
// „Plan ansehen“ – Teil A an der Testseite, Teil B in der App; vorschlaege:
// die Prüfung der Vorschläge; rasenwege: Rasen und Wege aus dem Luftbild,
// Teil B der Prüfung (Fahrplan-Schritt 4) – diese fünf brauchen kein Netz,
// planansicht nimmt für das Kataster immer den Nachbau, zauberstab-bedienung
// und rasenwege die Nachbauten von Luftbild, Höhen und Kataster), die
// nächsten drei das Inselspiel (public/inselspiel.html). Die Spiel-Tests
// brauchen kein Netz: Die Firebase-Datenbank wird nachgebaut
// (tests/firebase-nachbau.cjs). grundriss3d prüft das Obergeschoss in 3D
// (public/grundriss-3d.html).
const TESTS = ['ablauf', 'feinheiten', 'gaerten', 'rasen-bilanz', 'zeichnen', 'zauberstab-bedienung', 'planansicht', 'vorschlaege', 'rasenwege', 'inselspiel', 'zuzweit', 'zuzweit-verbindung', 'grundriss3d'];
// Diese Tests fragen das Kataster (echt oder Nachbau, siehe oben).
const MIT_KATASTER = ['ablauf', 'feinheiten', 'gaerten', 'rasen-bilanz'];

// Antwortet der Server schon?
const erreichbar = () =>
  new Promise((weiter) => {
    http
      .get(ADRESSE, (antwort) => { antwort.resume(); weiter(antwort.statusCode === 200); })
      .on('error', () => weiter(false));
  });

// Ein Kommando ausführen und seine Ausgabe durchreichen; Rückgabe: Exit-Code.
const fuehreAus = (kommando, argumente) =>
  new Promise((weiter) => {
    const prozess = spawn(kommando, argumente, { cwd: WURZEL, stdio: 'inherit' });
    prozess.on('exit', (code) => weiter(code === null ? 1 : code));
  });

(async () => {
  const gewuenscht = process.argv.slice(2);
  const auswahl = gewuenscht.length ? TESTS.filter((t) => gewuenscht.includes(t)) : TESTS;
  if (auswahl.length === 0) {
    console.error('Unbekannter Test. Möglich sind: ' + TESTS.join(', '));
    process.exit(1);
  }

  // Läuft auf dem Port schon etwas (z. B. der Server eines abgebrochenen
  // Laufs)? Dann wäre nicht sicher, welcher Stand der App geprüft wird.
  if (await erreichbar()) {
    console.error(`Auf Port ${PORT} läuft schon ein Server. Bitte erst beenden – die Tests starten ihren eigenen.`);
    process.exit(1);
  }

  // Das Kataster: echt oder Nachbau? Einmal für alle Tests, die es fragen –
  // das Ergebnis erben sie über die Umgebung (KATASTER, KATASTER_GRUND) und
  // prüfen nicht noch einmal. (Ein falscher Wert für KATASTER bricht hier ab.)
  let nachbau = false;
  if (auswahl.some((t) => MIT_KATASTER.includes(t))) {
    try {
      nachbau = (await kataster.modus()) === 'nachbau';
    } catch (fehler) {
      console.error(fehler.message);
      process.exit(1);
    }
  }

  // Vite direkt mit Node starten (nicht über „npx“): Nur so trifft
  // server.kill() wirklich den Server und nicht bloß ein Hilfsprogramm davor –
  // sonst liefe er nach den Tests unbemerkt weiter.
  const vite = path.join(WURZEL, 'node_modules', 'vite', 'bin', 'vite.js');
  const server = spawn(process.execPath, [vite, '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], { cwd: WURZEL, stdio: 'ignore' });
  // Den Server in jedem Fall wieder beenden – auch bei einem Abbruch mit Strg + C.
  process.on('exit', () => server.kill());
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => process.exit(1));

  let bereit = false;
  for (let versuch = 0; versuch < 40 && !bereit; versuch++) {
    await new Promise((weiter) => setTimeout(weiter, 500));
    bereit = await erreichbar();
  }
  if (!bereit) {
    console.error('Der Entwicklungsserver ist nicht gestartet.');
    process.exit(1);
  }

  const fehlgeschlagen = [];
  for (const test of auswahl) {
    console.log(`\n===== ${test} =====`);
    const code = await fuehreAus('node', [path.join('tests', `${test}.test.cjs`), ADRESSE]);
    if (code !== 0) fehlgeschlagen.push(test);
  }

  console.log(
    fehlgeschlagen.length
      ? `\nFEHLGESCHLAGEN: ${fehlgeschlagen.join(', ')}`
      : `\nAlle Browser-Tests bestanden (${auswahl.join(', ')}).`,
  );
  // Kam das Kataster aus dem Nachbau, steht das auch unter dem Ergebnis.
  if (nachbau) console.log(kataster.hinweisZeile('nachbau', process.env.KATASTER_GRUND));
  process.exit(fehlgeschlagen.length ? 1 : 0);
})();
