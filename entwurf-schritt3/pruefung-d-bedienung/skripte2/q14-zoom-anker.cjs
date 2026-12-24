// q14: Bleibt beim Zoomen mit zwei Fingern der Punkt zwischen den Fingern
// stehen – während der Geste und nach dem Loslassen (Neuzeichnen,
// Begrenzen)? Und wenn man über die Grenze hinaus zoomt (es federt zurück):
// Um welchen Punkt federt es – um die Finger oder um die Bildmitte?
const H = require('./hilfe.cjs');
// Blattmeter unter einem Bildschirmpunkt (Planfläche) in der gezeichneten
// Ansicht samt CSS-Vorschau
const METER = ([x, y]) => { const z = window.planSeite.zustand(); const { k, tx, ty } = z.css; const { s, ox, oy } = z.ansicht; const px = (x - tx) / k, py = (y - ty) / k; return [(px - ox) / s, (oy - py) / s]; };
const BILDSCHIRM = ([mx, my]) => { const z = window.planSeite.zustand(); const { k, tx, ty } = z.css; const { s, ox, oy } = z.ansicht; return [(ox + mx * s) * k + tx, (oy - my * s) * k + ty]; };
(async () => {
  const log = H.protokoll('q14-zoom-anker.txt');
  const browser = await H.starteBrowser();
  for (const kurz of ['i13', 'se']) {
    const page = await H.neueSeite(browser, kurz);
    await H.tippePlanAnsehen(page, 'beispiel');
    await H.warte(2700);
    const z0 = await H.zustand(page);
    const g = z0.grundstueckPx;
    // Punkt: rechts oben im Grundstück (nicht in der Bildmitte)
    const cx = g.x1 + (g.x2 - g.x1) * 0.75, cy = g.y1 + (g.y2 - g.y1) * 0.3;
    const m0 = await page.evaluate(METER, [cx, cy]);
    await H.zweiFinger(page, cx, cy, 60, 150, { loslassen: false });
    const mitten = await page.evaluate(BILDSCHIRM, m0);
    await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await H.warte(400);
    const nach = await page.evaluate(BILDSCHIRM, m0);
    const z1 = await H.zustand(page);
    log(`${page.L.name}: zwei Finger 60 → 150 px um (${Math.round(cx)}, ${Math.round(cy)}), × ${(z1.ansicht.s / z0.ansicht.s).toFixed(2)}: derselbe Plan-Punkt steht in der Geste bei (${mitten.map(Math.round).join(', ')}), nach dem Loslassen bei (${nach.map(Math.round).join(', ')}) – Versatz ${Math.round(Math.hypot(nach[0] - cx, nach[1] - cy))} px`);
    // über die Grenze: noch einmal kräftig auseinander, an derselben Stelle
    const p = [cx, cy];
    const mp = await page.evaluate(METER, p);
    for (let i = 0; i < 3; i++) {
      await H.zweiFinger(page, p[0], p[1], 50, 200, { loslassen: false });
      const inGeste = await page.evaluate(BILDSCHIRM, mp);
      const zg = await H.zustand(page);
      await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await H.warte(450);
      const danach = await page.evaluate(BILDSCHIRM, mp);
      const zn = await H.zustand(page);
      log(`${page.L.name}: weiter auseinander (Versuch ${i + 1}): Maßstab in der Geste ${(zg.ansicht.s * zg.css.k).toFixed(1)}, danach ${zn.ansicht.s.toFixed(1)} px/m (Grenze ${zn.sMax.toFixed(1)}); der Punkt unter den Fingern stand in der Geste bei (${inGeste.map(Math.round).join(', ')}), nach dem Zurückfedern bei (${danach.map(Math.round).join(', ')}) – Sprung ${Math.round(Math.hypot(danach[0] - inGeste[0], danach[1] - inGeste[1]))} px`);
    }
    await page.context().close();
  }
  await browser.close();
  log.speichere();
})();
