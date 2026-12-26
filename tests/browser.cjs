// =========================================================================
// Alle Browser-Tests ausführen
// -------------------------------------------------------------------------
// Startet die App lokal (Vite-Entwicklungsserver), lässt die Tests dagegen
// laufen und beendet den Server wieder. Aufruf: npm run test:browser
//
// Schneller: TEST_NEBENEINANDER=3 npm run test:browser
// Dann laufen drei Tests gleichzeitig gegen den einen Server, die längsten
// zuerst; „zeichnen“ und „planansicht“ dabei in Abschnitten, die auf die
// Reihen verteilt werden (siehe abschnitt.cjs – geprüft wird, dass zusammen
// wirklich jeder Teil gelaufen ist). Die Ausgabe eines Tests steht am Stück
// da und erscheint, sobald er fertig ist. Drei reichen bei 4 Prozessorkernen:
// Jeder Test hat seinen eigenen Browser, und der zeichnet ohne Grafikkarte.
// Ohne die Angabe läuft ein Test nach dem anderen, und die Ausgabe erscheint
// laufend.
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
// Die langen Tests teilt dieser Lauf selbst in Abschnitte. Ist TEST_ABSCHNITT
// noch gesetzt (etwa von einem einzelnen Test davor), gilt es hier nicht:
// Sonst liefe von ihnen nur dieser Bruchteil, und am Ende stünde trotzdem
// „Alle Browser-Tests bestanden“. (Vor allem anderen – abschnitt.cjs liest
// die Angabe schon beim Laden.)
delete process.env.TEST_ABSCHNITT;
const { spawn } = require('child_process');
const http = require('http');
const path = require('path');
const kataster = require('./kataster-nachbau.cjs');
const { fuehreAlleAus, anzahlReihen, zeit, zeigeUebersicht } = require('./ausfuehren.cjs');
const { pruefeAbschnitte } = require('./abschnitt.cjs');

const WURZEL = path.join(__dirname, '..');
const PORT = Number(process.env.TEST_PORT) || 5199;
const ADRESSE = `http://127.0.0.1:${PORT}/`;
// Die ersten zehn prüfen den Gartenplaner (rasen-bilanz: der Rasen, der
// mitrechnet, und die Flächenbilanz; adresssuche: das Suchfeld und die Regeln
// des Adressdienstes; zeichnen: die Werkzeuge des Editors;
// zauberstab-bedienung: der Zauberstab (Fahrplan-Schritt 4) mit den
// Nachbauten von Luftbild, Höhenmodell und Kataster; planansicht: das Blatt
// „Plan ansehen“ – Teil A an der Testseite, Teil B in der App; vorschlaege:
// die Prüfung der Vorschläge; rasenwege: Rasen und Wege aus dem Luftbild,
// Teil B der Prüfung (Fahrplan-Schritt 4) – diese sechs brauchen kein Netz,
// planansicht nimmt für das Kataster immer den Nachbau, zauberstab-bedienung
// und rasenwege die Nachbauten von Luftbild, Höhen und Kataster), die
// nächsten drei das Inselspiel (public/inselspiel.html). Die Spiel-Tests
// brauchen kein Netz: Die Firebase-Datenbank wird nachgebaut
// (tests/firebase-nachbau.cjs). grundriss3d prüft das Obergeschoss in 3D
// (public/grundriss-3d.html).
const TESTS = ['ablauf', 'adresssuche', 'feinheiten', 'gaerten', 'rasen-bilanz', 'zeichnen', 'zauberstab-bedienung', 'planansicht', 'vorschlaege', 'rasenwege', 'inselspiel', 'zuzweit', 'zuzweit-verbindung', 'grundriss3d'];
// Diese Tests fragen das Kataster (echt oder Nachbau, siehe oben).
const MIT_KATASTER = ['ablauf', 'feinheiten', 'gaerten', 'rasen-bilanz'];
// Laufen mehrere nebeneinander, beginnen die längsten: So bleibt am Ende
// nicht ein langer allein übrig. (Etwa so viele Minuten braucht jeder – nur
// für die Reihenfolge; genau steht es am Ende jedes Laufs.)
const MINUTEN = { zeichnen: 22, planansicht: 13, rasenwege: 7, vorschlaege: 6, 'zauberstab-bedienung': 5, grundriss3d: 4, gaerten: 4, feinheiten: 3, 'rasen-bilanz': 3, adresssuche: 2, zuzweit: 2, ablauf: 1, inselspiel: 1, 'zuzweit-verbindung': 1 };
// In so viele Abschnitte werden die beiden längsten dann geteilt.
const ABSCHNITTE = { zeichnen: 3, planansicht: 2 };
// Hängt ein Test (oder Abschnitt), wird er nach dieser Zeit beendet.
const HOECHSTENS_S = Number(process.env.TEST_HOECHSTENS_S) || 3600;

// Antwortet der Server schon?
const erreichbar = () =>
  new Promise((weiter) => {
    http
      .get(ADRESSE, (antwort) => { antwort.resume(); weiter(antwort.statusCode === 200); })
      .on('error', () => weiter(false));
  });

// Was zu tun ist: je Test ein Auftrag – oder, wenn mehrere nebeneinander
// laufen, je Abschnitt einer, die längsten zuerst.
function auftraegeFuer(auswahl, nebeneinander) {
  const auftraege = auswahl.flatMap((test) => {
    const argumente = [path.join('tests', `${test}.test.cjs`), ADRESSE];
    const anzahl = (nebeneinander && ABSCHNITTE[test]) || 1;
    if (anzahl === 1) return [{ test, name: test, argumente, minuten: MINUTEN[test] || 1 }];
    return Array.from({ length: anzahl }, (_, i) => ({ test, name: `${test} ${i + 1}/${anzahl}`, argumente, umgebung: { TEST_ABSCHNITT: `${i + 1}/${anzahl}` }, minuten: MINUTEN[test] / anzahl }));
  });
  return nebeneinander ? auftraege.sort((a, b) => b.minuten - a.minuten) : auftraege;
}

(async () => {
  const gewuenscht = process.argv.slice(2);
  const auswahl = gewuenscht.length ? TESTS.filter((t) => gewuenscht.includes(t)) : TESTS;
  const unbekannt = gewuenscht.filter((t) => !TESTS.includes(t));
  if (unbekannt.length) {
    console.error(`Unbekannter Test: ${unbekannt.join(', ')}. Möglich sind: ${TESTS.join(', ')}`);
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
  // Den Server in jedem Fall wieder beenden – auch bei einem Abbruch mit
  // Strg + C (dafür sorgt ausfuehren.cjs).
  process.on('exit', () => server.kill());

  let bereit = false;
  for (let versuch = 0; versuch < 40 && !bereit; versuch++) {
    await new Promise((weiter) => setTimeout(weiter, 500));
    bereit = await erreichbar();
  }
  if (!bereit) {
    console.error('Der Entwicklungsserver ist nicht gestartet.');
    process.exit(1);
  }

  const beginn = performance.now();
  const reihen = anzahlReihen(1, Infinity);
  const auftraege = auftraegeFuer(auswahl, reihen > 1);
  const ergebnisse = await fuehreAlleAus(auftraege, { reihen: Math.min(reihen, auftraege.length), hoechstensS: HOECHSTENS_S });
  zeigeUebersicht(ergebnisse);

  // Rot ist ein Test, wenn er (oder einer seiner Abschnitte) nicht bestanden
  // ist – oder wenn seine Abschnitte zusammen nicht alle Teile ausgeführt
  // haben.
  const fehlgeschlagen = [];
  for (const test of auswahl) {
    const seine = ergebnisse.filter((e, i) => auftraege[i].test === test);
    const luecke = seine.length > 1 ? pruefeAbschnitte(seine.map((e) => e.ausgabe)) : '';
    if (luecke) console.log(`>>>>> ${test}: ${luecke}`);
    if (luecke || seine.some((e) => !e.gut)) fehlgeschlagen.push(test);
  }
  console.log(`Zusammen ${zeit((performance.now() - beginn) / 1000)}, ${reihen === 1 ? 'nacheinander' : `${reihen} nebeneinander`}`);

  console.log(
    fehlgeschlagen.length
      ? `\nFEHLGESCHLAGEN: ${fehlgeschlagen.join(', ')}`
      : `\nAlle Browser-Tests bestanden (${auswahl.join(', ')}).`,
  );
  // Kam das Kataster aus dem Nachbau, steht das auch unter dem Ergebnis.
  if (nachbau) console.log(kataster.hinweisZeile('nachbau', process.env.KATASTER_GRUND));
  process.exit(fehlgeschlagen.length ? 1 : 0);
})();
