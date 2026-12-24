// q13: Garten mit 4 offenen Vorschlägen (Hinweis-Karte mit „Prüfen“ im
// Kopf) – in allen sechs Fenstergrößen mit offenem Steckbrief und mit
// offener Legende: Bleiben „‹ Zurück“, „Prüfen“, Skizze, Sauber und der
// Legende-Knopf antippbar? (A9 prüft das nur am Beispielgarten.)
const H = require('./hilfe.cjs');
const PRUEFE = () => {
  const teile = { 'Zurück': '.plan-zurueck', 'Prüfen': '.plan-hinweis__knopf', 'Skizze': '[data-stil="skizze"]', 'Sauber': '[data-stil="sauber"]', 'Legende-Knopf': '.plan-legendeknopf' };
  const weg = [];
  for (const [n, s] of Object.entries(teile)) {
    const b = document.querySelector(s);
    if (!b || b.closest('[hidden]') || !b.getClientRects().length) { weg.push(n + ' nicht zu sehen'); continue; }
    const r = b.getBoundingClientRect();
    const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (!e || !(e === b || b.contains(e))) weg.push(`${n} verdeckt von ${e ? (e.closest('section') ? e.closest('section').className : e.className || e.tagName) : 'nichts'}`);
  }
  return weg;
};
(async () => {
  const log = H.protokoll('q13-verdeckt-vorschlaege.txt');
  const browser = await H.starteBrowser();
  for (const kurz of Object.keys(H.LAGEN)) {
    const page = await H.neueSeite(browser, kurz);
    await H.tippePlanAnsehen(page, 'vorschlaege');
    await H.warte(2700);
    const ids = await page.evaluate(() => window.planSeite.garten('vorschlaege').objekte.map((o) => o.id));
    const ergebnis = [];
    for (const id of ids) {
      const p = await H.punktVon(page, 'vorschlaege', id);
      if (!p) continue;
      await H.tippe(page, p.x, p.y);
      await H.warte(250);
      const w = await page.evaluate(PRUEFE);
      ergebnis.push(`${id}: ${w.length ? w.join(', ') : 'frei'}`);
      await page.keyboard.press('Escape');
      await H.warte(150);
    }
    if (!(await page.evaluate(() => document.getElementById('plan').open))) await H.tippePlanAnsehen(page, 'vorschlaege');
    await H.tippeAuf(page, '.plan-legendeknopf').catch(() => {});
    await H.warte(300);
    const lg = await page.evaluate(PRUEFE);
    await H.foto(page, `q13-${kurz}-legende`);
    log(`${page.L.name}: Steckbriefe – ${ergebnis.join(' | ')}; Legende umgeschaltet – ${lg.length ? lg.join(', ') : 'frei'}`);
    await page.context().close();
  }
  await browser.close();
  log.speichere();
})();
