// p02b: Zwei Klicks auf „‹ Zurück“ kurz hintereinander, während der
// Rechner gebremst ist (CPU ×4 und ×6, wie ein älteres Handy). Wie lange
// dauert das popstate, und verlässt der zweite Klick die Seite?
const G = require('./gemeinsam.cjs');

(async () => {
  const log = G.protokoll('p02b-doppel-gebremst.txt');
  const browser = await G.starteBrowser();
  for (const bremse of [1, 4, 6]) {
    for (const abstand of [0, 10, 20, 40]) {
      const page = await G.neueSeite(browser, 'i13', { laden: false });
      await page.goto(G.ADRESSE + 'tests/daten/');
      await G.ladeSeite(page);
      await G.tippePlanAnsehen(page, 'beispiel');
      await G.warte(2600);
      if (bremse > 1) await page.cdp.send('Emulation.setCPUThrottlingRate', { rate: bremse });
      // in der Seite: Klick, Abstand, Klick – und die Zeit bis zum popstate
      const r = await page.evaluate(async (ms) => {
        const knopf = document.querySelector('.plan-zurueck');
        const t0 = performance.now();
        let pop = null;
        addEventListener('popstate', () => { if (pop === null) pop = Math.round(performance.now() - t0); }, { once: true });
        knopf.click();
        if (ms) await new Promise((w) => setTimeout(w, ms));
        // zweiter Klick an derselben Stelle – trifft er noch den Knopf?
        const b = knopf.getBoundingClientRect();
        const e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
        const trifft = !!e && (e === knopf || knopf.contains(e));
        if (trifft) knopf.click();
        return { popNachMs: pop, zweiterKlickTrifftKnopf: trifft };
      }, abstand).catch((e) => ({ fehler: String(e).slice(0, 80) }));
      await G.warte(1000);
      const url = page.url().replace(G.ADRESSE, '/');
      log(`CPU ×${bremse}, zweiter Klick nach ${abstand} ms: ${JSON.stringify(r)} → Adresse danach ${url}${/planansicht-seite/.test(url) ? '' : '  (Seite verlassen)'}`);
      await page.context().close();
    }
  }
  await browser.close();
  log.speichere();
})();
