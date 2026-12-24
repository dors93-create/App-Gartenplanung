// p02: Verlauf und Schließen – Einträge vorher/nachher zählen, jeder
// Schließweg, dazu Doppeltipp/Doppelklick auf „‹ Zurück“ (eine Gewohnheit
// der Nutzerin, siehe CLAUDE.md „Doppelklicks aus Gewohnheit“) und zweimal
// Esc kurz hintereinander. Geprüft wird: Bleibt die Seite (die App) da?
const G = require('./gemeinsam.cjs');

const stand = (page) => page.evaluate(() => ({
  url: location.href.replace(location.origin, ''),
  laenge: history.length,
  eintrag: !!(history.state && history.state.gruenrissPlan),
  offen: !!(document.getElementById('plan') && document.getElementById('plan').open),
}));

(async () => {
  const log = G.protokoll('p02-verlauf.txt');
  const browser = await G.starteBrowser();

  // Eine Seite davor im Verlauf (wie die App vor dem Blatt): Startseite des
  // Prüfservers, dann die Testseite.
  async function frisch(kurz) {
    const page = await G.neueSeite(browser, kurz, { laden: false });
    await page.goto(G.ADRESSE + 'tests/daten/');
    await G.ladeSeite(page);
    return page;
  }

  // 1. Einträge zählen über alle Schließwege (Rechner und iPhone 13)
  for (const kurz of ['rechner', 'i13']) {
    const page = await frisch(kurz);
    log(`== ${kurz}: vor dem Öffnen`, await stand(page));
    const wege = [
      ['Knopf „‹ Zurück“', async () => G.tippeAuf(page, '.plan-zurueck')],
      ['Esc', async () => page.keyboard.press('Escape')],
      ['Zurück des Browsers (goBack)', async () => page.goBack()],
      ['close() von außen', async () => page.evaluate(() => document.getElementById('plan').close())],
      ['schliessePlan()', async () => page.evaluate(() => window.planSeite.baustein().schliessePlan())],
    ];
    for (const [name, tu] of wege) {
      await G.tippePlanAnsehen(page, 'beispiel');
      const offen = await stand(page);
      await tu();
      await G.warte(500);
      log(`${kurz}: ${name}: offen ${JSON.stringify(offen)} -> zu ${JSON.stringify(await stand(page))}`);
    }
    log(`${kurz}: Fehler ${JSON.stringify(page.fehler)}`);
    await page.context().close();
  }

  // 2. Doppelklick / Doppeltipp auf „‹ Zurück“ mit verschiedenen Abständen
  const faelle = [
    ['rechner', 'Maus-Doppelklick (dblclick)', 'dbl'],
    ['rechner', 'zwei Klicks, 40 ms Abstand', 40],
    ['rechner', 'zwei Klicks, 120 ms Abstand', 120],
    ['rechner', 'zwei Klicks, 250 ms Abstand', 250],
    ['i13', 'Doppeltipp, 40 ms Abstand', 40],
    ['i13', 'Doppeltipp, 120 ms Abstand', 120],
    ['i13', 'Doppeltipp, 250 ms Abstand', 250],
  ];
  for (const [kurz, name, abstand] of faelle) {
    const page = await frisch(kurz);
    await G.tippePlanAnsehen(page, 'beispiel');
    const vorher = await stand(page);
    const b = await page.locator('.plan-zurueck').boundingBox();
    const x = b.x + b.width / 2, y = b.y + b.height / 2;
    // Wo landet der zweite Tipp, wenn das Blatt schon zu ist? (Element unter dem Knopf)
    let unten = null;
    if (abstand === 'dbl') await page.mouse.dblclick(x, y);
    else {
      await G.tippe(page, x, y);
      await G.warte(abstand);
      unten = await page.evaluate(([px, py]) => { const e = document.elementFromPoint(px, py); return e ? (e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : '')) : null; }, [x, y]);
      await G.tippe(page, x, y);
    }
    await G.warte(800);
    let nachher;
    try { nachher = await stand(page); } catch (e) { nachher = { fehler: String(e).slice(0, 120) }; }
    const url = page.url().replace(G.ADRESSE, '/');
    log(`${kurz}: ${name}: vorher ${JSON.stringify(vorher)} | unter dem Knopf vor dem 2. Tipp: ${unten} | nachher ${JSON.stringify(nachher)} | Adresse ${url}`);
    if (!/planansicht-seite/.test(url)) await G.foto(page, `p02-${kurz}-doppel-${abstand}-seite-verlassen`);
    await page.context().close();
  }

  // 3. Zweimal Esc kurz hintereinander (Rechner)
  for (const abstand of [0, 20, 60, 150]) {
    const page = await frisch('rechner');
    await G.tippePlanAnsehen(page, 'beispiel');
    const vorher = await stand(page);
    await page.keyboard.press('Escape');
    if (abstand) await G.warte(abstand);
    await page.keyboard.press('Escape');
    await G.warte(800);
    log(`rechner: zweimal Esc, ${abstand} ms Abstand: vorher ${JSON.stringify(vorher)} -> nachher ${JSON.stringify(await stand(page))} | Adresse ${page.url().replace(G.ADRESSE, '/')}`);
    await page.context().close();
  }

  // 4. Wie lange braucht das popstate nach history.back()? (Chromium)
  {
    const page = await frisch('rechner');
    const zeiten = [];
    for (let i = 0; i < 5; i++) {
      await G.tippePlanAnsehen(page, 'beispiel');
      const ms = await page.evaluate(() => new Promise((fertig) => {
        const t0 = performance.now();
        addEventListener('popstate', () => fertig(Math.round((performance.now() - t0) * 10) / 10), { once: true });
        document.querySelector('.plan-zurueck').click();
      }));
      zeiten.push(ms);
      await G.warte(300);
    }
    log('rechner: Zeit vom Klick auf „‹ Zurück“ bis popstate (ms):', zeiten);
    await page.context().close();
  }

  await browser.close();
  log.speichere();
})();
