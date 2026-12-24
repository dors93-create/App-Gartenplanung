// q09: (1) Legende am Handy offen, dann Handy drehen – bleibt sie offen?
//      (2) Steckbrief offen, dann „Einpassen“ – liegt das gewählte Objekt
//          danach unter der Karte?
//      (3) Steckbrief offen, Stil umschalten – bleibt die Wahl, bleibt das
//          Objekt neben der Karte?
const H = require('./hilfe.cjs');
const karten = (page) => page.evaluate(() => { const zu = (s) => { const e = document.querySelector(s); return !e || e.hidden || !e.getClientRects().length; }; return { steckbrief: !zu('.plan-steckbrief'), legende: !zu('.plan-legende'), knopf: document.querySelector('.plan-legendeknopf').getAttribute('aria-expanded') }; });
const unterKarte = (page) => page.evaluate(() => {
  const m = [...document.querySelectorAll('.plan-auswahl *')].map((e) => e.getBoundingClientRect()).filter((b) => b.width || b.height);
  if (!m.length) return '–';
  const k = { l: Math.min(...m.map((b) => b.left)), o: Math.min(...m.map((b) => b.top)), r: Math.max(...m.map((b) => b.right)), u: Math.max(...m.map((b) => b.bottom)) };
  const c = document.querySelector('.plan-steckbrief').getBoundingClientRect();
  const s = Math.max(0, Math.min(k.r, c.right) - Math.max(k.l, c.left)) * Math.max(0, Math.min(k.u, c.bottom) - Math.max(k.o, c.top));
  return Math.round((100 * s) / ((k.r - k.l) * (k.u - k.o))) + ' %';
});
(async () => {
  const log = H.protokoll('q09-legende-drehen-einpassen.txt');
  const browser = await H.starteBrowser();
  // (1)
  for (const [kurz, gedreht] of [['i13', { width: 844, height: 390 }], ['se', { width: 568, height: 320 }], ['i13-quer', { width: 390, height: 844 }]]) {
    const page = await H.neueSeite(browser, kurz);
    await H.tippePlanAnsehen(page, 'beispiel');
    await H.warte(2700);
    await H.tippeAuf(page, '.plan-legendeknopf');
    await H.warte(300);
    const vor = await karten(page);
    await page.setViewportSize(gedreht);
    await H.warte(700);
    const nach = await karten(page);
    const bild = await H.foto(page, `q09-${kurz}-legende-gedreht`);
    log(`(1) ${page.L.name}: Legende geöffnet ${JSON.stringify(vor)} → gedreht auf ${gedreht.width} × ${gedreht.height}: ${JSON.stringify(nach)} | Bild ${require('path').basename(bild)}`);
    await page.context().close();
  }
  // (2) und (3)
  for (const kurz of ['i13', 'se-quer']) {
    const page = await H.neueSeite(browser, kurz);
    await H.tippePlanAnsehen(page, 'beispiel');
    await H.warte(2700);
    const z0 = await H.zustand(page);
    const g = z0.grundstueckPx;
    await H.zweiFinger(page, (g.x1 + g.x2) / 2, (g.y1 + g.y2) / 2, 60, 150);
    await H.tippeObjekt(page, 'beispiel', 'beispiel-2');
    const a = await unterKarte(page);
    await H.tippeAuf(page, '.plan-einpassen').catch(() => {});
    await H.warte(400);
    const b = await unterKarte(page);
    const k = await karten(page);
    const bild = await H.foto(page, `q09-${kurz}-einpassen-mit-steckbrief`);
    log(`(2) ${page.L.name}: gezoomt, Garage angetippt (unter der Karte ${a}) → „Einpassen“ mit offenem Steckbrief: Steckbrief ${k.steckbrief ? 'offen' : 'zu'}, Garage unter der Karte ${b} | Bild ${require('path').basename(bild)}`);
    await H.tippeAuf(page, '.plan-umschalter [data-stil="sauber"]');
    await H.warte(400);
    const c = await unterKarte(page);
    const z = await H.zustand(page);
    log(`(3) ${page.L.name}: danach „Sauber“: Wahl ${z.wahl}, Steckbrief ${z.steckbrief}, Garage unter der Karte ${c}`);
    await page.context().close();
  }
  await browser.close();
  log.speichere();
})();
