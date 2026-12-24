// q15: Ein Finger zieht nach dem Zoomen (3,2-fach) zügig: 300 und 600 px
// mit 1000, 1500 und 2000 px/s, je dreimal – breitester Streifen ohne Plan
// (Methode wie A4b). Pixeldichte 3 wie in A4b (iPhone 13) bzw. 2 (SE).
const H = require('./hilfe.cjs');
const START = () => { const fl = document.querySelector('.plan-flaeche').getBoundingClientRect(); const m = { an: true, b: [] }; window.__m = m; const f = (t) => { if (!m.an) return; const r = document.querySelector('.plan-plan svg').getBoundingClientRect(); m.b.push({ t, frei: Math.max(0, r.left - fl.left, fl.right - r.right, r.top - fl.top, fl.bottom - r.bottom) }); requestAnimationFrame(f); }; requestAnimationFrame(f); };
const ENDE = () => { const m = window.__m; m.an = false; let p = 0; for (let i = 1; i < m.b.length; i++) p = Math.max(p, m.b[i].t - m.b[i - 1].t); return { frei: Math.round(Math.max(0, ...m.b.map((x) => x.frei))), pause: Math.round(p), bilder: m.b.length }; };
async function zug(page, x0, y0, dx, dy, v) {
  const strecke = Math.hypot(dx, dy);
  await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0, id: 1 }] });
  await page.evaluate(START);
  const t0 = Date.now();
  for (;;) { const a = Math.min(1, (v * (Date.now() - t0)) / 1000 / strecke); await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + dx * a, y: y0 + dy * a, id: 1 }] }); if (a >= 1) break; await H.warte(16); }
  await H.warte(50);
  const m = await page.evaluate(ENDE);
  await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await H.warte(450);
  return m;
}
(async () => {
  const log = H.protokoll('q15-schnell-ziehen.txt');
  const browser = await H.starteBrowser();
  for (const [kurz, dpr] of [['i13', 3], ['se', 2]]) {
    for (const [strecke, v] of [[300, 1000], [300, 1500], [600, 1500], [600, 2000]]) {
      const werte = [];
      for (let i = 0; i < 3; i++) {
        const page = await H.neueSeite(browser, kurz, { dpr });
        await H.tippePlanAnsehen(page, 'beispiel');
        await H.warte(2600);
        const z0 = await H.zustand(page);
        const g = z0.grundstueckPx;
        await H.zweiFinger(page, (g.x1 + g.x2) / 2, (g.y1 + g.y2) / 2, 50, 160);
        const vertikal = strecke === 600;
        const m = vertikal ? await zug(page, page.L.w / 2, page.L.h * 0.85, 0, -Math.min(strecke, page.L.h * 0.7), v) : await zug(page, page.L.w * 0.85, page.L.h / 2, -strecke * (page.L.w < 330 ? 0.8 : 1), 0, v);
        werte.push(m);
        await page.context().close();
      }
      log(`${H.LAGEN[kurz].name} (Pixeldichte ${dpr}), 3,2-fach gezoomt, ein Finger ${strecke === 600 ? 'nach oben' : 'nach links'} ${strecke} px* mit ${v} px/s: Streifen ohne Plan ${werte.map((w) => w.frei + ' px').join(' / ')}; längste Pause ${werte.map((w) => w.pause + ' ms').join(' / ')}`);
    }
  }
  log('* begrenzt auf die Fenstergröße: SE nach links 240 px, nach oben höchstens 70 % der Fensterhöhe');
  await browser.close();
  log.speichere();
})();
