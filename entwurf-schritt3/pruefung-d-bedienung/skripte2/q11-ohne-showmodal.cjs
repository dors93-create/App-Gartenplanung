// q11: Ein Browser ohne <dialog>.showModal() (Safari vor 15.4): Was
// geschieht beim Tipp auf „Plan ansehen“? (Nachgestellt: showModal wird vor
// allen Skripten der Seite entfernt.) Zum Vergleich: src/rueckfrage.js der
// App zeigt sein Fenster dann einfach mit dem Attribut „open“.
const H = require('./hilfe.cjs');
(async () => {
  const log = H.protokoll('q11-ohne-showmodal.txt');
  const browser = await H.starteBrowser();
  const page = await H.neueSeite(browser, 'i13', { init: () => { delete HTMLDialogElement.prototype.showModal; } });
  await page.locator('.garten__aktion--plan[data-garten="beispiel"]').scrollIntoViewIfNeeded();
  await H.tippeAuf(page, '.garten__aktion--plan[data-garten="beispiel"]');
  await H.warte(3000);
  const s = await page.evaluate(() => {
    const d = document.getElementById('plan');
    const m = document.getElementById('seite-meldung');
    return { blattOffen: d.open, blattVersteckt: d.hidden, kinder: d.children.length, eintragImVerlauf: !!(history.state && history.state.gruenrissPlan), meldung: m.hidden ? '(keine)' : m.textContent };
  });
  const bild = await H.foto(page, 'q11-ohne-showmodal');
  log(`iPhone 13 ohne showModal: nach dem Tipp auf „Plan ansehen“ ${JSON.stringify(s)}; Seitenfehler: ${JSON.stringify(page.fehler)} | Bild ${require('path').basename(bild)}`);
  await browser.close();
  log.speichere();
})();
