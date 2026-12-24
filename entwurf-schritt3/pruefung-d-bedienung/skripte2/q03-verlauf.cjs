// q03: Zurück und Verlauf.
//  1. Einträge im Verlauf vor dem Öffnen, offen, nach dem Schließen – je
//     Schließweg (Knopf, Esc, Zurück des Browsers) und über zehn Runden
//  2. Neuladen bei offenem Blatt: Was liegt danach im Verlauf, was tut das
//     erste „Zurück“?
//  3. „Vorwärts“ nach dem Schließen
//  4. Doppelklick auf „‹ Zurück“: zweiter Klick 0 / 10 / 30 / 120 ms nach dem
//     ersten – bleibt man auf der Seite? Was liegt nach dem Schließen unter
//     dem Knopf (dorthin geht der zweite Klick eines Doppelklicks)?
const H = require('./hilfe.cjs');

const stand = (page) => page.evaluate(() => ({ adresse: location.pathname, laenge: history.length, eintrag: !!(history.state && history.state.gruenrissPlan), blatt: !!(document.getElementById('plan') && document.getElementById('plan').open) }));

(async () => {
  const log = H.protokoll('q03-verlauf.txt');
  const browser = await H.starteBrowser();

  for (const kurz of ['i13', 'rechner']) {
    // eine Seite davor im Verlauf (wie die App: man kam von irgendwoher)
    const page = await H.neueSeite(browser, kurz, { laden: false });
    await page.goto(H.ADRESSE + 'tests/daten/');
    await H.ladeSeite(page);
    log(`== ${page.L.name}: vor dem ersten Öffnen ${JSON.stringify(await stand(page))}`);
    // 1. Schließwege
    for (const weg of ['Knopf', 'Esc', 'Zurück des Browsers']) {
      await H.tippePlanAnsehen(page, 'beispiel');
      const offen = await stand(page);
      if (weg === 'Knopf') await H.tippeAuf(page, '.plan-zurueck');
      else if (weg === 'Esc') await page.keyboard.press('Escape');
      else await page.goBack();
      await H.warte(500);
      log(`${page.L.name}: ${weg}: offen ${JSON.stringify(offen)} → zu ${JSON.stringify(await stand(page))}`);
    }
    for (let i = 0; i < 10; i++) {
      await H.tippePlanAnsehen(page, 'beispiel');
      await H.tippeAuf(page, '.plan-zurueck');
      await H.warte(300);
    }
    log(`${page.L.name}: nach zehn weiteren Runden: ${JSON.stringify(await stand(page))}`);
    // 3. Vorwärts nach dem Schließen
    await page.goForward().catch(() => {});
    await H.warte(600);
    log(`${page.L.name}: „Vorwärts“ nach dem Schließen: ${JSON.stringify(await stand(page))}`);
    // 2. Neuladen bei offenem Blatt
    await H.tippePlanAnsehen(page, 'beispiel');
    const vorNeu = await stand(page);
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.bereit === '1');
    const nachNeu = await stand(page);
    await page.goBack().catch(() => {});
    await H.warte(600);
    const nachZurueck = await stand(page);
    log(`${page.L.name}: Neuladen bei offenem Blatt: vorher ${JSON.stringify(vorNeu)} → nach dem Neuladen ${JSON.stringify(nachNeu)} → erstes „Zurück“ ${JSON.stringify(nachZurueck)}${nachZurueck.adresse === nachNeu.adresse ? ' (man bleibt auf derselben Seite, nichts ändert sich sichtbar)' : ''}`);
    await page.context().close();
  }

  // 4. Doppelklick / Doppeltipp auf „‹ Zurück“
  for (const kurz of ['rechner', 'i13']) {
    for (const abstand of [0, 10, 30, 120]) {
      const page = await H.neueSeite(browser, kurz, { laden: false });
      await page.goto(H.ADRESSE + 'tests/daten/');
      await H.ladeSeite(page);
      await H.tippePlanAnsehen(page, 'beispiel');
      await H.warte(300);
      const b = await page.locator('.plan-zurueck').boundingBox();
      const x = b.x + b.width / 2, y = b.y + b.height / 2;
      const vorher = await stand(page);
      await page.evaluate(() => { window.__pop = null; const t0 = performance.now(); window.__t0 = t0; addEventListener('popstate', () => { if (window.__pop === null) window.__pop = Math.round(performance.now() - window.__t0); }, { once: true }); });
      const klick = async () => {
        if (page.L.finger) {
          await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
          await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        } else {
          await page.cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
          await page.cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
        }
      };
      await page.evaluate(() => { window.__t0 = performance.now(); });
      await klick();
      if (abstand) await H.warte(abstand);
      const unter = await page.evaluate(([px, py]) => { const e = document.elementFromPoint(px, py); return e ? (e.className && typeof e.className === 'string' ? e.tagName.toLowerCase() + '.' + e.className.split(' ')[0] : e.tagName.toLowerCase()) : null; }, [x, y]).catch(() => 'Seite gewechselt');
      await klick().catch(() => {});
      await H.warte(800);
      const nachher = await stand(page).catch(() => ({ adresse: page.url() }));
      const pop = await page.evaluate(() => window.__pop).catch(() => null);
      log(`${page.L.name}: zwei Klicks auf „‹ Zurück“ im Abstand von ${abstand} ms: popstate nach ${pop} ms; unter dem Knopf vor dem 2. Klick: ${unter}; vorher ${vorher.adresse} → nachher ${nachher.adresse}${/planansicht-seite/.test(nachher.adresse) ? ' (bleibt)' : ' (SEITE VERLASSEN)'}`);
      await page.context().close();
    }
  }
  await browser.close();
  log.speichere();
})();
