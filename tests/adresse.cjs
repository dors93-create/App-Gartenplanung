// Eine Adresse suchen – gemeinsamer Helfer der Browser-Tests
// (tests/*.test.cjs).
//
// Gesucht wird in Grünriss erst nach Enter (am Handy die Taste „Suchen“ der
// Tastatur) oder einem Tipp auf den Knopf „Suchen“, nie schon beim Tippen –
// so verlangt es der Adressdienst (siehe docs/karte-und-grundstueck.md). Ein
// Text im Suchfeld allein bringt also keine Treffer.
//
//   const { sucheAdresse, sucheFertig, waehleAdresse } = require('./adresse.cjs');
//   await sucheAdresse(page, 'Mozartstraße');   // eintippen, Enter
//   await sucheFertig(page);                    // … bis die Antwort da ist
//   await waehleAdresse(page, 'Mozartstraße');  // alles zusammen, dann den
//                                               // obersten Treffer antippen
//
// Zwischen zwei Anfragen wartet die App den Rest einer Sekunde ab. Eine Suche
// gleich nach einer anderen geht darum etwas später hinaus; auf ihre Antwort
// warten sucheFertig und waehleAdresse.
//
// Den Dienst selbst fragt kein Test: Jeder stellt seine Antworten nach.

/** Eintippen und Enter. Kommt gleich zurück – die Antwort steht noch aus
 *  (außer die App hat sie sich gemerkt). */
async function sucheAdresse(page, text) {
  await page.fill('#search-input', text);
  await page.press('#search-input', 'Enter');
}

/** Warten, bis die Suche zu Ende ist – mit Treffern oder mit einer Meldung. */
const sucheFertig = (page) => page.waitForFunction(() => document.getElementById('search-spinner').hidden, null, { timeout: 20000 });

/** Suchen und den obersten Treffer wählen, mit dem Finger oder der Maus. */
async function waehleAdresse(page, text) {
  await sucheAdresse(page, text);
  await page.waitForSelector('.results__item');
  const finger = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
  await (finger ? page.tap('.results__item') : page.click('.results__item'));
}

module.exports = { sucheAdresse, sucheFertig, waehleAdresse };
