// p05: Fokus und Tastatur am Rechner – Tab-Reihenfolge, was nach „Einpassen“
// (per Tastatur) den Fokus hat, Esc danach, Pfeiltasten, + und −.
const G = require('./gemeinsam.cjs');

const fokus = (page) => page.evaluate(() => {
  const e = document.activeElement;
  if (!e || e === document.body) return 'body';
  if (e.id === 'plan') return 'Blatt (dialog)';
  return (e.getAttribute('aria-label') || e.textContent || e.tagName).replace(/\s+/g, ' ').trim().slice(0, 40) + (e.closest('[hidden]') ? ' (versteckt)' : '');
});
const karten = (page) => page.evaluate(() => {
  const d = document.getElementById('plan');
  const zu = (s) => { const e = document.querySelector(s); return !e || e.hidden || !e.getClientRects().length; };
  return { offen: d.open, steckbrief: !zu('.plan-steckbrief'), legende: !zu('.plan-legende'), eintrag: !!(history.state && history.state.gruenrissPlan) };
});

(async () => {
  const log = G.protokoll('p05-tastatur.txt');
  const browser = await G.starteBrowser();
  for (const kurz of ['rechner', '800x500']) {
    const page = await G.neueSeite(browser, kurz);
    // per Tastatur zu „Plan ansehen“ (Beispielgarten) und Enter
    await page.focus('.garten__aktion--plan[data-garten="beispiel"]');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => { const z = window.planSeite.zustand(); return z && z.zeichnungen > 0; });
    await G.warte(300);
    log(`== ${kurz}: geöffnet mit Enter, Fokus: ${await fokus(page)}`);
    // Tab-Reihenfolge
    const reihe = [];
    for (let i = 0; i < 9; i++) { await page.keyboard.press('Tab'); reihe.push(await fokus(page)); }
    log(`${kurz}: Tab-Reihenfolge: ${reihe.join(' → ')}`);
    // Zoomen mit +, dann Pfeiltasten
    await page.evaluate(() => document.getElementById('plan').focus());
    const a0 = (await G.zustand(page)).ansicht;
    await page.keyboard.press('+');
    await G.warte(300);
    const a1 = (await G.zustand(page)).ansicht;
    for (const t of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) await page.keyboard.press(t);
    await G.warte(300);
    const a2 = (await G.zustand(page)).ansicht;
    log(`${kurz}: „+“: Maßstab ${a0.s.toFixed(2)} → ${a1.s.toFixed(2)} px/m; danach je einmal ←, →, ↑, ↓: Lage (ox, oy) ${a1.ox.toFixed(1)}, ${a1.oy.toFixed(1)} → ${a2.ox.toFixed(1)}, ${a2.oy.toFixed(1)} (${a1.ox === a2.ox && a1.oy === a2.oy ? 'unverändert – Verschieben per Tastatur geht nicht' : 'verschoben'})`);
    // „Einpassen“ per Tastatur
    await page.focus('.plan-einpassen');
    log(`${kurz}: Fokus auf „Einpassen“: ${await fokus(page)}`);
    await page.keyboard.press('Enter');
    await G.warte(300);
    log(`${kurz}: nach Enter auf „Einpassen“: Fokus ${await fokus(page)}, Einpassen sichtbar ${await page.evaluate(() => !document.querySelector('.plan-einpassen').hidden)}`);
    // Jetzt einen Steckbrief öffnen (Maus) und Esc drücken, ohne vorher zu klicken
    await page.keyboard.press('+');
    await G.warte(200);
    await page.focus('.plan-einpassen');
    await page.keyboard.press('Enter'); // Fokus geht verloren (siehe oben)
    await G.warte(200);
    const p = await G.punktVon(page, 'beispiel', 'beispiel-1');
    // Steckbrief per Programm öffnen wie ein Tipp, ohne den Fokus zu ändern
    await page.evaluate(([x, y]) => {
      const fl = document.querySelector('.plan-flaeche');
      const opt = (typ) => new PointerEvent(typ, { pointerId: 7, pointerType: 'mouse', isPrimary: true, clientX: x, clientY: y, bubbles: true, button: 0, buttons: typ === 'pointerup' ? 0 : 1 });
      fl.dispatchEvent(opt('pointerdown'));
      fl.dispatchEvent(opt('pointerup'));
    }, [p.x, p.y]);
    await G.warte(200);
    log(`${kurz}: Steckbrief per Tipp geöffnet: ${JSON.stringify(await karten(page))}, Fokus ${await fokus(page)}`);
    // (der Tipp holt den Fokus ins Blatt – also ohne Tipp nachstellen:)
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    log(`${kurz}: Fokus weggenommen (wie nach „Einpassen“): ${await fokus(page)}`);
    await page.keyboard.press('Escape');
    await G.warte(400);
    log(`${kurz}: erstes Esc mit Fokus auf body: ${JSON.stringify(await karten(page))}`);
    await page.keyboard.press('Escape');
    await G.warte(400);
    log(`${kurz}: zweites Esc: ${JSON.stringify(await karten(page))}`);
    log(`${kurz}: Fehler ${JSON.stringify(page.fehler.filter((f) => !/GL Driver/.test(f)))}`);
    await page.context().close();
  }
  await browser.close();
  log.speichere();
})();
