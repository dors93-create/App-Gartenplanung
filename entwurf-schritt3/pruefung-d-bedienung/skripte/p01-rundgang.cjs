// p01: Rundgang – je Fenstergröße das Blatt öffnen (echter Tipp auf „Plan
// ansehen“), Haus antippen, Legende öffnen, Garten mit offenen Vorschlägen.
// Bilder für die eigene Durchsicht (Pixeldichte 2).
const G = require('./gemeinsam.cjs');

(async () => {
  const log = G.protokoll('p01-rundgang.txt');
  const browser = await G.starteBrowser();
  for (const kurz of ['se', 'i13', 'se-quer', 'i13-quer', '800x500', 'rechner']) {
    const page = await G.neueSeite(browser, kurz);
    await G.tippePlanAnsehen(page, 'beispiel');
    let z = await G.zustand(page);
    log(`${kurz}: Lage ${z.lage}, s ${z.fit.s.toFixed(2)} px/m, frei ${JSON.stringify(z.frei)}`);
    await G.foto(page, `p01-${kurz}-a-blatt`);
    await G.tippeObjekt(page, 'beispiel', 'beispiel-1');
    z = await G.zustand(page);
    log(`${kurz}: nach Tipp aufs Haus: wahl ${z.wahl}, steckbrief ${z.steckbrief}, selbstVerschoben ${z.selbstVerschoben}`);
    await G.foto(page, `p01-${kurz}-b-haus`);
    await G.tippeAuf(page, '.plan-legendeknopf');
    await G.warte(250);
    z = await G.zustand(page);
    log(`${kurz}: nach Legende-Knopf: legende ${z.legende}, steckbrief ${z.steckbrief}`);
    await G.foto(page, `p01-${kurz}-c-legende`);
    await G.oeffne(page, 'vorschlaege');
    await G.warte(300);
    await G.foto(page, `p01-${kurz}-d-vorschlaege`);
    log(`${kurz}: Fehler ${JSON.stringify(page.fehler)} fremd ${JSON.stringify(page.fremd)}`);
    await page.context().close();
  }
  await browser.close();
  log.speichere();
})();
