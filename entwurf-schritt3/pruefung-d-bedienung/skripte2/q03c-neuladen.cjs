// q03c: Neuladen bei offenem Blatt (am iPhone auch, wenn Safari einen Tab
// im Hintergrund aus dem Speicher wirft und beim Zurückkehren neu lädt).
// Danach: Blatt wieder öffnen und mit „‹ Zurück“ schließen – liegt dann ein
// „gruenrissPlan“-Eintrag oben? Was tut das nächste „Zurück“ des Browsers?
const H = require('./hilfe.cjs');
const stand = (page) => page.evaluate(() => ({ adresse: location.pathname, laenge: history.length, eintrag: !!(history.state && history.state.gruenrissPlan), blatt: !!(document.getElementById('plan') && document.getElementById('plan').open) }));
(async () => {
  const log = H.protokoll('q03c-neuladen.txt');
  const browser = await H.starteBrowser();
  for (const kurz of ['i13', 'rechner']) {
    const page = await H.neueSeite(browser, kurz, { laden: false });
    await page.goto(H.ADRESSE + 'tests/daten/');
    await H.ladeSeite(page);
    log(`== ${page.L.name}: Start ${JSON.stringify(await stand(page))}`);
    await H.tippePlanAnsehen(page, 'beispiel');
    log(`${page.L.name}: Blatt offen ${JSON.stringify(await stand(page))}`);
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.bereit === '1');
    log(`${page.L.name}: nach dem Neuladen ${JSON.stringify(await stand(page))}`);
    await H.tippePlanAnsehen(page, 'beispiel');
    log(`${page.L.name}: wieder geöffnet ${JSON.stringify(await stand(page))}`);
    await H.tippeAuf(page, '.plan-zurueck');
    await H.warte(500);
    log(`${page.L.name}: mit „‹ Zurück“ geschlossen ${JSON.stringify(await stand(page))}`);
    await page.goBack().catch(() => {});
    await H.warte(600);
    log(`${page.L.name}: einmal „Zurück“ des Browsers ${JSON.stringify(await stand(page))}`);
    await page.goBack().catch(() => {});
    await H.warte(600);
    log(`${page.L.name}: noch einmal „Zurück“ ${JSON.stringify(await stand(page))}`);
    await page.context().close();
  }
  await browser.close();
  log.speichere();
})();
