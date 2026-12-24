// q08: Ein Tipp auf ein Etikett – öffnet er den Steckbrief des Objekts, zu
// dem das Etikett gehört? (Etiketten stehen oft neben ihrem Objekt, mit
// Führungslinie; man tippt gern auf die Schrift.)
const H = require('./hilfe.cjs');
(async () => {
  const log = H.protokoll('q08-etikett-antippen.txt');
  const browser = await H.starteBrowser();
  for (const kurz of ['i13', 'i13-quer', 'rechner']) {
    const page = await H.neueSeite(browser, kurz);
    await H.tippePlanAnsehen(page, 'beispiel');
    await H.warte(2700);
    const z = await H.zustand(page);
    const ergebnisse = [];
    for (const e of z.etiketten.gesetzt) {
      const cx = (e.box.x1 + e.box.x2) / 2, cy = (e.box.y1 + e.box.y2) / 2;
      // liegt in der Mitte des Etiketts die Planfläche (keine Karte, kein Knopf)?
      const frei = await page.evaluate(([x, y]) => { const el = document.elementFromPoint(x, y); return !!el && !!el.closest('.plan-flaeche'); }, [cx, cy]);
      if (!frei) continue;
      await H.tippe(page, cx, cy);
      await H.warte(200);
      const n = await H.zustand(page);
      const titel = await page.evaluate(() => (document.querySelector('.plan-steckbrief').hidden ? '(kein Steckbrief)' : document.querySelector('.plan-steckbrief__titel').textContent));
      ergebnisse.push({ etikett: e.text, gehoertZu: e.id, gewaehlt: n.wahl, titel, ok: n.wahl === e.id });
      // zurück in den Ausgangszustand (Steckbrief zu, eingepasst)
      await page.keyboard.press('Escape');
      await H.warte(150);
      if (!(await page.evaluate(() => document.getElementById('plan').open))) { await H.tippePlanAnsehen(page, 'beispiel'); }
      if ((await H.zustand(page)).selbstVerschoben) { await H.tippeAuf(page, '.plan-einpassen'); await H.warte(200); }
    }
    const daneben = ergebnisse.filter((x) => !x.ok);
    log(`== ${page.L.name}: ${ergebnisse.length} Etiketten angetippt, ${daneben.length} öffnen NICHT ihr Objekt:`);
    for (const x of daneben) log(`  „${x.etikett}“ (gehört zu ${x.gehoertZu}) → ${x.gewaehlt ? `Steckbrief „${x.titel}“ (${x.gewaehlt})` : x.titel}`);
    await H.foto(page, `q08-${kurz}-etiketten`);
    await page.context().close();
  }
  await browser.close();
  log.speichere();
})();
