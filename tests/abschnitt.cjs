// =========================================================================
// Einen langen Browser-Test in Abschnitte teilen
// -------------------------------------------------------------------------
// „zeichnen“ und „planansicht“ brauchen viel länger als die anderen. Laufen
// mehrere Tests nebeneinander, müsste am Ende alles auf sie warten. Darum
// startet browser.cjs sie dann mehrmals, jedes Mal mit einem anderen
// Abschnitt (TEST_ABSCHNITT=1/3, 2/3, 3/3).
//
// Jeder Abschnitt geht alle Teile des Tests der Reihe nach durch und führt
// nur seine aus – bei drei Abschnitten jeden dritten. Ein neuer Teil kommt so
// von selbst dazu; eingetragen wird nirgends etwas. Am Ende sagt jeder
// Abschnitt, welche Teile er ausgeführt hat und welche es gibt. Daraus prüft
// browser.cjs, dass zusammen wirklich jeder Teil gelaufen ist.
//
// Ohne TEST_ABSCHNITT laufen alle Teile, wie immer.
// =========================================================================
const [NUMMER, ANZAHL] = (process.env.TEST_ABSCHNITT || '1/1').split('/').map(Number);
if (!(Number.isInteger(NUMMER) && Number.isInteger(ANZAHL) && NUMMER >= 1 && NUMMER <= ANZAHL)) {
  console.error(`TEST_ABSCHNITT=${process.env.TEST_ABSCHNITT} – erwartet wird etwa „2/3“ (der zweite von drei Abschnitten).`);
  process.exit(1);
}

const gruppen = [];   // in dieser Reihenfolge sind sie im Test an der Reihe
const alle = [];      // jeder Teil, den der Test hat
const gelaufen = [];  // davon die, die dieser Abschnitt ausführt

/** Ist dieser Teil in diesem Abschnitt an der Reihe? Teile derselben Gruppe
 *  bleiben zusammen – ohne Angabe die mit derselben Nummer. */
function dran(teil, gruppe = teil) {
  if (!gruppen.includes(gruppe)) gruppen.push(gruppe);
  // Kommt eine Nummer mehrmals vor, zählt jeder Teil einzeln: 78, 78 (2) …
  let name = String(teil);
  for (let i = 2; alle.includes(name); i++) name = `${teil} (${i})`;
  alle.push(name);
  const meiner = gruppen.indexOf(gruppe) % ANZAHL === NUMMER - 1;
  if (meiner) gelaufen.push(name);
  return meiner;
}

if (ANZAHL > 1) process.on('exit', () => console.log(`ABSCHNITT ${NUMMER} von ${ANZAHL}, gelaufen: ${gelaufen.join(', ')} – alle: ${alle.join(', ')}`));

/** Sind die Abschnitte eines Tests zusammen vollständig? ausgaben: was jeder
 *  Abschnitt geschrieben hat. Rückgabe: '' – oder was fehlt. */
function pruefeAbschnitte(ausgaben) {
  const berichte = ausgaben.map((a) => [...a.matchAll(/^ABSCHNITT (\d+) von (\d+), gelaufen: (.*) – alle: (.*)$/gm)].pop());
  const stumm = berichte.findIndex((b, i) => !b || Number(b[1]) !== i + 1 || Number(b[2]) !== ausgaben.length);
  if (stumm >= 0) return `Abschnitt ${stumm + 1} sagt nicht, welche Teile er ausgeführt hat`;
  if (berichte.some((b) => b[4] !== berichte[0][4])) return 'die Abschnitte kennen nicht dieselben Teile';
  const liefen = berichte.flatMap((b) => b[3].split(', '));
  const fehlen = berichte[0][4].split(', ').filter((t) => !liefen.includes(t));
  return fehlen.length ? `nicht gelaufen: Teil ${fehlen.join(', ')}` : '';
}

module.exports = { dran, pruefeAbschnitte };
