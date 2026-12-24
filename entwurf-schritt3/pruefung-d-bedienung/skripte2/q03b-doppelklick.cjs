// q03b: Doppelklick auf „‹ Zurück“ mit dem Doppelklick der Maus (zwei
// Klicks mit clickCount 1 und 2, wie ein echter Doppelklick) – verlässt er
// die Seite? Dazu: Zeit bis popstate, CPU ungebremst und 4-fach gebremst.
const H = require('./hilfe.cjs');
const stand = (page) => page.evaluate(() => ({ adresse: location.pathname, eintrag: !!(history.state && history.state.gruenrissPlan) }));
(async () => {
  const log = H.protokoll('q03b-doppelklick.txt');
  const browser = await H.starteBrowser();
  for (const bremse of [1, 4]) {
    for (const art of ['mouse.dblclick (Playwright)', 'CDP clickCount 1+2, 0 ms', 'CDP clickCount 1+2, 60 ms', 'CDP clickCount 1+2, 150 ms']) {
      const page = await H.neueSeite(browser, 'rechner', { laden: false });
      await page.goto(H.ADRESSE + 'tests/daten/');
      await H.ladeSeite(page);
      await H.tippePlanAnsehen(page, 'beispiel');
      await H.warte(300);
      if (bremse > 1) await page.cdp.send('Emulation.setCPUThrottlingRate', { rate: bremse });
      const b = await page.locator('.plan-zurueck').boundingBox();
      const x = b.x + b.width / 2, y = b.y + b.height / 2;
      await page.evaluate(() => { window.__pop = null; window.__t0 = performance.now(); addEventListener('popstate', () => { if (window.__pop === null) window.__pop = Math.round(performance.now() - window.__t0); }, { once: true }); });
      if (art.startsWith('mouse.dblclick')) {
        await page.mouse.dblclick(x, y);
      } else {
        const pause = Number(art.match(/(\d+) ms/)[1]);
        const m = (type, clickCount) => page.cdp.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount });
        await m('mousePressed', 1); await m('mouseReleased', 1);
        if (pause) await H.warte(pause);
        await m('mousePressed', 2); await m('mouseReleased', 2);
      }
      await H.warte(1000);
      const s = await stand(page).catch(() => ({ adresse: page.url() }));
      const pop = await page.evaluate(() => window.__pop).catch(() => null);
      log(`Rechner, CPU ×${bremse}, ${art}: popstate nach ${pop} ms → Adresse danach ${s.adresse}${/planansicht-seite/.test(s.adresse) ? ' (bleibt)' : ' (SEITE VERLASSEN)'}`);
      await page.context().close();
    }
  }
  await browser.close();
  log.speichere();
})();
