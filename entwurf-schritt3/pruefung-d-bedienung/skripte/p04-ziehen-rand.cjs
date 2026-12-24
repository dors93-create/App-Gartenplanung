// p04: Leerer Rand beim Ziehen? Je gemaltem Bild: breitester Streifen der
// Planfläche, den das Plan-Bild nicht deckt (wie A4b), und längste Pause.
// Fälle: reines Ziehen nach dem Zoomen (wie A4b), länger und schräg; und –
// nicht in A4b – erst kurz mit zwei Fingern nachjustieren, dann mit dem
// liegen gebliebenen Finger weiterziehen (eine ganz natürliche Bewegung).
const G = require('./gemeinsam.cjs');

const MESSUNG_START = () => {
  const flaeche = document.querySelector('.plan-flaeche').getBoundingClientRect();
  const m = { laeuft: true, bilder: [], z0: window.planSeite.zustand().zeichnungen };
  window.__m = m;
  const schritt = (t) => {
    if (!m.laeuft) return;
    const svg = document.querySelector('.plan-plan svg');
    const r = svg ? svg.getBoundingClientRect() : { left: 1e9, right: -1e9, top: 1e9, bottom: -1e9 };
    m.bilder.push({ t, frei: Math.max(0, r.left - flaeche.left, flaeche.right - r.right, r.top - flaeche.top, flaeche.bottom - r.bottom) });
    requestAnimationFrame(schritt);
  };
  requestAnimationFrame(schritt);
};
const MESSUNG_ENDE = () => {
  const m = window.__m;
  m.laeuft = false;
  let pause = 0;
  for (let i = 1; i < m.bilder.length; i++) pause = Math.max(pause, m.bilder[i].t - m.bilder[i - 1].t);
  const z = window.planSeite.zustand();
  return { bilder: m.bilder.length, freiMax: Math.round(Math.max(0, ...m.bilder.map((b) => b.frei))), pause: Math.round(pause), zeichnungenImZug: z.zeichnungen - m.z0, cssK: Math.round(z.css.k * 1000) / 1000 };
};

async function zoomeEin(page) {
  const z = await G.zustand(page);
  const cx = (z.frei.links + z.breite - z.frei.rechts) / 2, cy = (z.frei.oben + z.hoehe - z.frei.unten) / 2;
  await G.zweiFinger(page, cx, cy, 50, 160);
  return { cx, cy };
}

(async () => {
  const log = G.protokoll('p04-ziehen-rand.txt');
  const browser = await G.starteBrowser();
  for (const [kurz, bremse] of [['i13', 1], ['i13', 4], ['se', 1]]) {
    // 1. reines Ziehen nach dem Zoomen: 300 px, 600 px schnell, schräg
    for (const [name, dx, dy, v] of [['300 px nach links, 1000 px/s', -300, 0, 1000], ['600 px nach oben, 1500 px/s', 0, -600, 1500], ['schräg 300/300 px, 1000 px/s', -300, -300, 1000]]) {
      const page = await G.neueSeite(browser, kurz, { dpr: 3 });
      if (bremse > 1) await page.cdp.send('Emulation.setCPUThrottlingRate', { rate: bremse });
      await G.tippePlanAnsehen(page, 'beispiel');
      await G.warte(2600);
      const { cx, cy } = await zoomeEin(page);
      const z = await G.zustand(page);
      await page.evaluate(MESSUNG_START);
      await G.ziehe(page, cx + 40, cy + 40, dx, dy, v, { loslassen: false });
      const m = await page.evaluate(MESSUNG_ENDE);
      await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      log(`${kurz} (CPU ×${bremse}), gezoomt ×${(z.ansicht.s / z.fit.s).toFixed(2)}, nur Ziehen ${name}: Streifen ohne Plan bis ${m.freiMax} px, längste Pause ${m.pause} ms, ${m.zeichnungenImZug} Zeichnungen im Zug`);
      await page.context().close();
    }
    // 2. Zwei Finger kurz nachjustieren (fast ohne zu zoomen), einen Finger
    //    heben, mit dem anderen weiterziehen
    for (const [name, d0, d1, dx, dy] of [['nachjustieren 100→106 px, dann 300 px nach links', 100, 106, -300, 0], ['nachjustieren 100→96 px, dann 300 px nach oben', 100, 96, 0, -300]]) {
      const page = await G.neueSeite(browser, kurz, { dpr: 3 });
      if (bremse > 1) await page.cdp.send('Emulation.setCPUThrottlingRate', { rate: bremse });
      await G.tippePlanAnsehen(page, 'beispiel');
      await G.warte(2600);
      const { cx, cy } = await zoomeEin(page);
      const z = await G.zustand(page);
      // zwei Finger auf, ein wenig auseinander/zusammen
      const p = (d) => [{ x: cx - d / 2, y: cy, id: 0 }, { x: cx + d / 2, y: cy, id: 1 }];
      await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: p(d0) });
      for (let i = 1; i <= 6; i++) { await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: p(d0 + ((d1 - d0) * i) / 6) }); await G.warte(16); }
      // Finger 0 hebt ab (nur Finger 1 bleibt in der Liste), Finger 1 zieht weiter
      const x1 = cx + d1 / 2;
      await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1, y: cy, id: 1 }] });
      await G.warte(30);
      await page.evaluate(MESSUNG_START);
      const strecke = Math.hypot(dx, dy), v = 1000, t0 = Date.now();
      for (;;) {
        const a = Math.min(1, (v * (Date.now() - t0)) / 1000 / strecke);
        await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1 + dx * a, y: cy + dy * a, id: 1 }] });
        if (a >= 1) break;
        await G.warte(16);
      }
      await G.warte(50);
      const m = await page.evaluate(MESSUNG_ENDE);
      await G.foto(page, `p04-${kurz}-x${bremse}-${d1 > d0 ? 'auseinander' : 'zusammen'}-dann-ziehen-im-zug`);
      await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await G.warte(400);
      log(`${kurz} (CPU ×${bremse}), gezoomt ×${(z.ansicht.s / z.fit.s).toFixed(2)}, ${name}: Streifen ohne Plan bis ${m.freiMax} px, längste Pause ${m.pause} ms, ${m.zeichnungenImZug} Zeichnungen im Zug (CSS-Faktor im Zug ${m.cssK})`);
      await page.context().close();
    }
  }
  await browser.close();
  log.speichere();
})();
