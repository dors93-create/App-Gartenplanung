// p02c: Zweimal „‹ Zurück“ antippen, während ein großer Garten noch
// gezeichnet wird („Plan wird gezeichnet …“ steht da, die Seite ist
// beschäftigt). Beide Tipps warten, bis das Zeichnen fertig ist – kommen
// dann beide an, bevor das Blatt zugeht? Verlässt der zweite die Seite?
const G = require('./gemeinsam.cjs');

(async () => {
  const log = G.protokoll('p02c-zurueck-waehrend-zeichnen.txt');
  const browser = await G.starteBrowser();
  for (const [kurz, key, bremse, abstand] of [['i13', 'riesig', 1, 120], ['i13', 'riesig', 4, 150], ['i13', 'gross', 4, 120], ['rechner', 'riesig', 1, 120]]) {
    const page = await G.neueSeite(browser, kurz, { laden: false });
    await page.goto(G.ADRESSE + 'tests/daten/');
    await G.ladeSeite(page);
    // Baustein einmal laden (wie nach dem ersten „Plan ansehen“)
    await G.tippePlanAnsehen(page, 'beispiel');
    await G.warte(2700);
    await G.tippeAuf(page, '.plan-zurueck');
    await G.warte(500);
    if (bremse > 1) await page.cdp.send('Emulation.setCPUThrottlingRate', { rate: bremse });
    // großen Garten öffnen (ohne auf das Ende zu warten)
    page.evaluate((k) => { window.__auf = window.planSeite.oeffne(k); }, key);
    // warten, bis das Blatt offen ist (der Knopf steht schon da)
    await page.waitForFunction(() => document.getElementById('plan').open, null, { timeout: 20000 });
    const b = await page.locator('.plan-zurueck').boundingBox();
    const x = b.x + b.width / 2, y = b.y + b.height / 2;
    const t0 = Date.now();
    // zwei Tipps im Abstand „abstand“, ohne auf die Antwort zu warten
    const tipp = () => {
      if (page.L.finger) {
        page.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }).catch(() => {});
        page.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }).catch(() => {});
      } else {
        page.cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 }).catch(() => {});
        page.cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 }).catch(() => {});
      }
    };
    await G.warte(40);
    tipp();
    await G.warte(abstand);
    tipp();
    await G.warte(6000);
    let url = page.url().replace(G.ADRESSE, '/');
    const gezeichnet = await page.evaluate(() => (document.getElementById('plan') ? document.getElementById('plan').dataset.gezeichnet : 'keine Seite')).catch(() => 'Seite gewechselt');
    log(`${kurz}, ${key}, CPU ×${bremse}: zwei Tipps auf „‹ Zurück“ im Abstand von ${abstand} ms während des Zeichnens (ab ${Date.now() - t0 - 6000} ms) → Adresse danach ${url}${/planansicht-seite/.test(url) ? ' (Seite bleibt)' : ' (SEITE VERLASSEN)'}; gezeichnet: ${gezeichnet}`);
    await page.context().close();
  }
  await browser.close();
  log.speichere();
})();
