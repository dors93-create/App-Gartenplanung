// q08b: Bildschirmfotos zu q08 – iPhone 13, Tipp auf das Etikett
// „Gartenteich · 14 m²“ und auf „Garage · 33 m²“.
const H = require('./hilfe.cjs');
(async () => {
  const log = H.protokoll('q08b-etikett-bild.txt');
  const browser = await H.starteBrowser();
  for (const [kurz, text, name] of [['i13', 'Gartenteich', 'teich'], ['i13', 'Garage', 'garage']]) {
    const page = await H.neueSeite(browser, kurz);
    await H.tippePlanAnsehen(page, 'beispiel');
    await H.warte(2700);
    const z = await H.zustand(page);
    const e = z.etiketten.gesetzt.find((x) => x.text.startsWith(text));
    const cx = (e.box.x1 + e.box.x2) / 2, cy = (e.box.y1 + e.box.y2) / 2;
    await H.foto(page, `q08b-${kurz}-${name}-vorher`);
    await H.tippe(page, cx, cy);
    await H.warte(300);
    const n = await H.zustand(page);
    const titel = await page.evaluate(() => (document.querySelector('.plan-steckbrief').hidden ? '(kein Steckbrief)' : document.querySelector('.plan-steckbrief__titel').textContent));
    const bild = await H.foto(page, `q08b-${kurz}-${name}-tipp-auf-etikett`);
    log(`${page.L.name}: Tipp auf die Mitte des Etiketts „${e.text}“ (${Math.round(cx)}, ${Math.round(cy)}) → gewählt ${n.wahl}, Steckbrief: ${titel} | Bild ${require('path').basename(bild)}`);
    await page.context().close();
  }
  await browser.close();
  log.speichere();
})();
