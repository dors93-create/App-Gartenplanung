// q04: Fokus und Tastatur (Rechner 1280 × 800 und Fenster 800 × 500).
//  1. Tab-Reihenfolge nach dem Öffnen per Tastatur
//  2. „Einpassen“ per Tastatur (Enter): Wo ist der Fokus danach? Zoomen +
//     und − danach noch? Was tut Esc danach?
//  3. Steckbrief per Mausklick geöffnet: Wie viele Tabs bis „×“?
const H = require('./hilfe.cjs');

const fokus = (page) => page.evaluate(() => {
  const e = document.activeElement;
  if (!e || e === document.body) return 'body (außerhalb des Blatts)';
  if (e.id === 'plan') return 'Blatt (dialog)';
  return (e.getAttribute('aria-label') || e.textContent || e.tagName).replace(/\s+/g, ' ').trim().slice(0, 30) + (e.closest('[hidden]') ? ' (versteckt)' : '');
});
const karten = (page) => page.evaluate(() => {
  const d = document.getElementById('plan');
  const zu = (s) => { const e = document.querySelector(s); return !e || e.hidden || !e.getClientRects().length; };
  return { blatt: d.open ? 'offen' : 'zu', steckbrief: !zu('.plan-steckbrief'), legende: !zu('.plan-legende'), eintragImVerlauf: !!(history.state && history.state.gruenrissPlan) };
});

(async () => {
  const log = H.protokoll('q04-tastatur.txt');
  const browser = await H.starteBrowser();
  for (const kurz of ['rechner', '800x500']) {
    const page = await H.neueSeite(browser, kurz);
    // per Tastatur zu „Plan ansehen“ (Beispielgarten) und Enter
    await page.focus('.garten__aktion--plan[data-garten="beispiel"]');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => { const z = window.planSeite.zustand(); return z && z.zeichnungen > 0; });
    await H.warte(400);
    log(`== ${page.L.name}: mit Enter geöffnet, Fokus: ${await fokus(page)}`);
    const reihe = [];
    for (let i = 0; i < 10; i++) { await page.keyboard.press('Tab'); reihe.push(await fokus(page)); }
    log(`${page.L.name}: Tab-Reihenfolge: ${reihe.join(' → ')}`);
    // sichtbare Lage der Knöpfe (zum Vergleich mit der Reihenfolge)
    const lagen = await page.evaluate(() => [...document.querySelectorAll('#plan button')].filter((b) => !b.closest('[hidden]') && b.getClientRects().length).map((b) => { const r = b.getBoundingClientRect(); return `${(b.getAttribute('aria-label') || b.textContent).trim().slice(0, 14)} @(${Math.round(r.left)},${Math.round(r.top)})`; }));
    log(`${page.L.name}: Knöpfe in DOM-Folge mit Lage: ${lagen.join(' | ')}`);

    // 2. „+“ (zoomt), dann „Einpassen“ per Tab + Enter
    await page.evaluate(() => document.getElementById('plan').focus());
    await page.keyboard.press('+');
    await H.warte(300);
    let z = await H.zustand(page);
    log(`${page.L.name}: Taste „+“ mit Fokus im Blatt: Maßstab ${z.ansicht.s.toFixed(2)} (eingepasst ${z.fit.s.toFixed(2)}), „Einpassen“ zu sehen: ${!(await page.evaluate(() => document.querySelector('.plan-einpassen').hidden))}`);
    // mit Tab zu „Einpassen“
    for (let i = 0; i < 12; i++) { await page.keyboard.press('Tab'); if ((await fokus(page)).startsWith('Einpassen')) break; }
    log(`${page.L.name}: mit Tab angesteuert: ${await fokus(page)}`);
    await page.keyboard.press('Enter');
    await H.warte(300);
    z = await H.zustand(page);
    log(`${page.L.name}: Enter auf „Einpassen“: eingepasst ${Math.abs(z.ansicht.s - z.fit.s) < 1e-6}, Fokus jetzt: ${await fokus(page)}`);
    await page.keyboard.press('+');
    await H.warte(300);
    const z2 = await H.zustand(page);
    log(`${page.L.name}: danach Taste „+“: Maßstab ${z.ansicht.s.toFixed(2)} → ${z2.ansicht.s.toFixed(2)} (${z2.ansicht.s > z.ansicht.s + 1e-6 ? 'zoomt' : 'zoomt NICHT'})`);
    // Steckbrief öffnen per Mausklick? Nein – der Klick holte den Fokus zurück. Stattdessen Esc gleich jetzt:
    const vorEsc = await karten(page);
    await page.keyboard.press('Escape');
    await H.warte(400);
    log(`${page.L.name}: danach Esc: vorher ${JSON.stringify(vorEsc)} → nachher ${JSON.stringify(await karten(page))}, Fokus ${await fokus(page)}`);
    if ((await karten(page)).blatt === 'zu') {
      await H.tippePlanAnsehen(page, 'beispiel');
      await H.warte(300);
    }
    // 3. Steckbrief per Klick (Haus), dann Tab bis „×“
    await H.tippeObjekt(page, 'beispiel', 'beispiel-1');
    log(`${page.L.name}: Haus angeklickt: ${JSON.stringify(await karten(page))}, Fokus: ${await fokus(page)}`);
    const weg = [];
    for (let i = 0; i < 14; i++) { await page.keyboard.press('Tab'); const f = await fokus(page); weg.push(f); if (f === 'Steckbrief schließen') break; }
    log(`${page.L.name}: Tabs bis „Steckbrief schließen“: ${weg.length} (${weg.join(' → ')})`);
    if (page.fehler.length) log(`${page.L.name}: Fehler ${JSON.stringify(page.fehler)}`);
    await page.context().close();
  }
  await browser.close();
  log.speichere();
})();
