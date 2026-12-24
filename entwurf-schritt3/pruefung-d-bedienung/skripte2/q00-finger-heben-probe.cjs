// q00: Kann CDP einen von zwei Fingern heben, während der andere liegen
// bleibt? (Für die Prüfung „zwei Finger, dann mit einem weiterziehen“.)
const H = require('./hilfe.cjs');
(async () => {
  const log = H.protokoll('q00-finger-heben-probe.txt');
  const browser = await H.starteBrowser();
  const page = await H.neueSeite(browser, 'i13');
  await H.tippePlanAnsehen(page, 'beispiel');
  await page.evaluate(() => {
    window.__ev = [];
    const fl = document.querySelector('.plan-flaeche');
    for (const t of ['pointerdown', 'pointerup', 'pointercancel']) fl.addEventListener(t, (e) => window.__ev.push(`${t}#${e.pointerId}`));
  });
  const P = (pts) => pts.map(([x, y, id]) => ({ x, y, id }));
  const send = (type, pts) => page.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: P(pts) });
  // Variante 1: touchMove mit nur einem Punkt
  await send('touchStart', [[150, 400, 0], [250, 400, 1]]);
  await H.warte(50);
  await send('touchMove', [[250, 420, 1]]);
  await H.warte(50);
  log('Variante touchMove mit nur id 1:', await page.evaluate(() => window.__ev.splice(0)));
  await send('touchEnd', []);
  await H.warte(100);
  log('… nach touchEnd:', await page.evaluate(() => window.__ev.splice(0)));
  // Variante 2: touchStart mit nur einem Punkt (nach zweien)
  await send('touchStart', [[150, 400, 0], [250, 400, 1]]);
  await H.warte(50);
  await send('touchStart', [[250, 420, 1]]);
  await H.warte(50);
  log('Variante touchStart mit nur id 1:', await page.evaluate(() => window.__ev.splice(0)));
  await send('touchEnd', []);
  await H.warte(100);
  log('… nach touchEnd:', await page.evaluate(() => window.__ev.splice(0)));
  await browser.close();
  log.speichere();
})();
