// q05: Was ein Vorlese-Programm vom Blatt erfährt (Barrierebaum des Browsers,
// Playwright ariaSnapshot): frisch geöffnet, Legende offen, Steckbrief offen
// (iPhone 13 hochkant und Rechner). Dazu: Wird das Öffnen des Steckbriefs
// angesagt (Fokus oder Live-Bereich)? Lässt sich ein Objekt ohne Zeigen
// (nur mit Tastatur / Wischen von Element zu Element) erreichen?
const H = require('./hilfe.cjs');
(async () => {
  const log = H.protokoll('q05-vorlesen.txt');
  const browser = await H.starteBrowser();
  for (const kurz of ['i13', 'rechner']) {
    const page = await H.neueSeite(browser, kurz);
    await H.tippePlanAnsehen(page, 'beispiel');
    await H.warte(2700);
    const dlg = page.locator('#plan');
    log(`== ${page.L.name}: Blatt offen (Karten zu):\n${await dlg.ariaSnapshot()}`);
    if (kurz === 'i13') {
      await H.tippeAuf(page, '.plan-legendeknopf');
      await H.warte(300);
      log(`${page.L.name}: Legende offen:\n${await dlg.ariaSnapshot()}`);
      await H.tippeAuf(page, '.plan-legende .plan-karte__zu');
      await H.warte(300);
    }
    const fokusVor = await page.evaluate(() => document.activeElement && (document.activeElement.id || document.activeElement.className));
    await H.tippeObjekt(page, 'beispiel', 'beispiel-2');
    const info = await page.evaluate(() => {
      const sb = document.querySelector('.plan-steckbrief');
      const live = [...document.querySelectorAll('#plan [aria-live], #plan [role="status"], #plan [role="alert"]')].map((e) => `${e.className} (${e.getAttribute('role') || ''}${e.getAttribute('aria-live') ? ' aria-live=' + e.getAttribute('aria-live') : ''}) enthält Steckbrief: ${e.contains(sb)}`);
      const a = document.activeElement;
      return { fokus: a ? (a.id || a.className || a.tagName) : null, fokusImSteckbrief: sb.contains(document.activeElement), liveBereiche: live, steckbriefRolle: sb.getAttribute('role'), steckbriefName: sb.getAttribute('aria-label') };
    });
    log(`${page.L.name}: Steckbrief (Garage) per Tipp geöffnet – Fokus vorher ${fokusVor}, nachher ${info.fokus}; Fokus im Steckbrief: ${info.fokusImSteckbrief}; Live-Bereiche im Blatt: ${JSON.stringify(info.liveBereiche)}; Steckbrief: <section aria-label="${info.steckbriefName}"> role=${info.steckbriefRolle}`);
    log(`${page.L.name}: Steckbrief offen:\n${await dlg.ariaSnapshot()}`);
    // Objekte ohne Zeigen erreichbar? (fokussierbare Elemente im Plan)
    const fokussierbar = await page.evaluate(() => [...document.querySelectorAll('.plan-flaeche *')].filter((e) => e.tabIndex >= 0 || e.getAttribute('role') === 'button' || e.tagName === 'A').length);
    log(`${page.L.name}: fokussierbare Elemente in der Planfläche: ${fokussierbar}`);
    if (page.fehler.length) log('Fehler', page.fehler);
    await page.context().close();
  }
  await browser.close();
  log.speichere();
})();
