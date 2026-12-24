// q07: Texte auf dem Blatt (alle Steckbriefe des Beispielgartens, Kopf,
// Hinweise, Legende-Fuß) und der leere Garten in allen Fenstergrößen
// (verdeckt die Karte „Noch nichts eingezeichnet.“ Kopf oder Knöpfe?).
const H = require('./hilfe.cjs');
(async () => {
  const log = H.protokoll('q07-texte-leer.txt');
  const browser = await H.starteBrowser();
  // --- Texte (Rechner) -----------------------------------------------------
  const page = await H.neueSeite(browser, 'rechner');
  await H.tippePlanAnsehen(page, 'beispiel');
  const ids = await page.evaluate(() => window.planSeite.garten('beispiel').objekte.map((o) => o.id));
  for (const id of [...ids, 'offen']) {
    const p = await H.punktVon(page, 'beispiel', id);
    if (!p) { log(`${id}: kein freier Punkt`); continue; }
    await H.tippe(page, p.x, p.y);
    await H.warte(200);
    const sb = await page.evaluate(() => {
      const t = (s) => { const e = document.querySelector(s); return e && !e.hidden ? e.textContent.trim() : ''; };
      const zeilen = [...document.querySelectorAll('.plan-steckbrief__angaben > *')].map((e) => (e.tagName === 'DT' ? e.textContent + ':' : e.textContent));
      return `${t('.plan-steckbrief__titel')}${t('.plan-steckbrief__typ') ? ' (' + t('.plan-steckbrief__typ') + ')' : ''} – ${zeilen.join(' ').replace(/: /g, ': ')}`;
    });
    log(`Steckbrief ${id}: ${sb}`);
    await page.keyboard.press('Escape');
    await H.warte(150);
  }
  for (const key of ['beispiel', 'leer', 'vorschlaege', 'fern', 'kaputt', 'hof']) {
    await page.keyboard.press('Escape').catch(() => {});
    await H.warte(300);
    if (await page.evaluate(() => document.getElementById('plan').open)) { await page.keyboard.press('Escape'); await H.warte(400); }
    await H.tippePlanAnsehen(page, key);
    const t = await page.evaluate(() => ({
      titel: document.querySelector('.plan-titel__name').textContent,
      unterzeile: document.querySelector('.plan-titel__unterzeile').textContent,
      hinweis: document.querySelector('.plan-hinweis').hidden ? null : document.querySelector('.plan-hinweis').textContent,
      fuss: [...document.querySelectorAll('.plan-legende__fuss p')].map((p) => p.textContent),
      leer: document.querySelector('.plan-leer').hidden ? null : document.querySelector('.plan-leer').textContent,
      planName: document.querySelector('.plan-plan svg') && document.querySelector('.plan-plan svg').getAttribute('aria-label'),
    }));
    log(`Garten ${key}: ${JSON.stringify(t)}`);
  }
  await page.context().close();

  // --- leerer Garten in allen Fenstergrößen -------------------------------
  for (const kurz of Object.keys(H.LAGEN)) {
    const p2 = await H.neueSeite(browser, kurz);
    await H.tippePlanAnsehen(p2, 'leer');
    await H.warte(300);
    const r = await p2.evaluate(() => {
      const box = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, o: b.top, r: b.right, u: b.bottom }; };
      const karte = box(document.querySelector('.plan-leer'));
      const schneidet = (a, b) => a.l < b.r && a.r > b.l && a.o < b.u && a.u > b.o;
      const teile = { 'Zurück': '.plan-zurueck', 'Name': '.plan-titel__name', 'Unterzeile': '.plan-titel__unterzeile', 'Umschalter': '.plan-umschalter', 'Legende-Knopf': '.plan-legendeknopf', 'Maßstab': '.plan-randinfo' };
      const ueber = Object.entries(teile).filter(([, s]) => { const e = document.querySelector(s); return e && !e.closest('[hidden]') && schneidet(karte, box(e)); }).map(([n]) => n);
      return { karte: { l: Math.round(karte.l), o: Math.round(karte.o), r: Math.round(karte.r), u: Math.round(karte.u) }, ueber };
    });
    await H.foto(p2, `q07-leer-${kurz}`);
    log(`${p2.L.name}, leerer Garten: Karte ${JSON.stringify(r.karte)} – überdeckt ${r.ueber.length ? r.ueber.join(', ') : 'nichts'}`);
    await p2.context().close();
  }
  await browser.close();
  log.speichere();
})();
