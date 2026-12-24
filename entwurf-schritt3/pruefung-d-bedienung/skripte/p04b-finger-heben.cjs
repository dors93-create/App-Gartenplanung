// p04b: Diagnose – wie kommen „zwei Finger, einer hebt ab, der andere zieht
// weiter“ als Zeiger-Ereignisse an? (CDP Input.dispatchTouchEvent)
const G = require('./gemeinsam.cjs');

(async () => {
  const log = G.protokoll('p04b-finger-heben.txt');
  const browser = await G.starteBrowser();
  const page = await G.neueSeite(browser, 'i13', { dpr: 2 });
  await G.tippePlanAnsehen(page, 'beispiel');
  await G.warte(2600);
  await page.evaluate(() => {
    window.__ev = [];
    const fl = document.querySelector('.plan-flaeche');
    for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) {
      fl.addEventListener(t, (e) => window.__ev.push(`${t} id=${e.pointerId} x=${Math.round(e.clientX)} y=${Math.round(e.clientY)} k=${window.planSeite.zustand().css.k.toFixed(3)}`), true);
    }
  });
  const cx = 195, cy = 420;
  const p = (d) => [{ x: cx - d / 2, y: cy, id: 0 }, { x: cx + d / 2, y: cy, id: 1 }];
  await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: p(100) });
  for (let i = 1; i <= 3; i++) { await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: p(100 + 2 * i) }); await G.warte(16); }
  log('nach dem Nachjustieren: k =', (await G.zustand(page)).css.k);
  // Variante A: nur Finger mit id 1 bleibt in der Liste
  await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx + 53, y: cy, id: 1 }] });
  await G.warte(50);
  log('nach „Finger 0 hebt ab“ (Liste nur id 1): k =', (await G.zustand(page)).css.k);
  for (let i = 1; i <= 3; i++) { await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx + 53 - 20 * i, y: cy, id: 1 }] }); await G.warte(16); }
  log('nach 60 px Zug: k =', (await G.zustand(page)).css.k, 'css', (await G.zustand(page)).css);
  await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await G.warte(300);
  log((await page.evaluate(() => window.__ev)).join('\n'));
  await browser.close();
  log.speichere();
})();
