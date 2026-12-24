// q12: Esc nach einem Klick auf „Einpassen“ (Maus) – der Knopf verschwindet
// dabei, der Fokus fällt aus dem Blatt. Schließt Esc danach erst die Karte
// (Steckbrief bzw. Legende) oder gleich das ganze Blatt? Fenster 800 × 500
// (Lage quer) und Rechner (breit).
const H = require('./hilfe.cjs');
const fokus = (page) => page.evaluate(() => { const e = document.activeElement; return !e || e === document.body ? 'body' : e.id === 'plan' ? 'Blatt' : (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 20); });
const karten = (page) => page.evaluate(() => { const d = document.getElementById('plan'); const zu = (s) => { const e = document.querySelector(s); return !e || e.hidden || !e.getClientRects().length; }; return `${d.open ? 'Blatt offen' : 'Blatt ZU'}, Steckbrief ${zu('.plan-steckbrief') ? 'zu' : 'offen'}, Legende ${zu('.plan-legende') ? 'zu' : 'offen'}`; });
(async () => {
  const log = H.protokoll('q12-esc-nach-einpassen.txt');
  const browser = await H.starteBrowser();
  for (const [kurz, karte] of [['800x500', 'steckbrief'], ['800x500', 'legende'], ['rechner', 'steckbrief']]) {
    const page = await H.neueSeite(browser, kurz);
    await H.tippePlanAnsehen(page, 'beispiel');
    const z0 = await H.zustand(page);
    const g = z0.grundstueckPx;
    await page.mouse.move((g.x1 + g.x2) / 2, (g.y1 + g.y2) / 2);
    await page.mouse.wheel(0, -300);
    await H.warte(500);
    if (karte === 'steckbrief') await H.tippeObjekt(page, 'beispiel', 'beispiel-16');
    else { await H.tippeAuf(page, '.plan-legendeknopf'); await H.warte(300); }
    await H.tippeAuf(page, '.plan-einpassen');
    await H.warte(400);
    const vor = await karten(page);
    const f = await fokus(page);
    await page.keyboard.press('Escape');
    await H.warte(500);
    const nach1 = await karten(page);
    await page.keyboard.press('+');
    await H.warte(300);
    log(`${page.L.name}, ${karte} offen, Klick auf „Einpassen“ → Fokus ${f}; ${vor} → erstes Esc: ${nach1}`);
    await page.context().close();
  }
  await browser.close();
  log.speichere();
})();
