// q10: Speicher und Netz während einer ganzen Sitzung (Öffnen, Zoomen,
// Ziehen, Antippen, Legende, Stil, Schließen; dazu der große Garten):
// Jeder Zugriff auf localStorage/sessionStorage/indexedDB/Cookies/Caches
// wird gezählt (vor allen Skripten der Seite eingehängt); jede Anfrage
// mit Ziel notiert.
const H = require('./hilfe.cjs');
const INIT = () => {
  window.__speicher = [];
  const merke = (was) => { try { window.__speicher.push(was + ' @ ' + (new Error().stack.split('\n')[2] || '').trim().slice(0, 120)); } catch { /* egal */ } };
  for (const name of ['localStorage', 'sessionStorage']) {
    const d = Object.getOwnPropertyDescriptor(window, name);
    if (d && d.get) Object.defineProperty(window, name, { configurable: true, get() { merke(name); return d.get.call(window); } });
  }
  const sp = Storage.prototype;
  for (const m of ['getItem', 'setItem', 'removeItem', 'clear', 'key']) { const o = sp[m]; sp[m] = function (...a) { merke('Storage.' + m); return o.apply(this, a); }; }
  if (window.indexedDB) { const o = indexedDB.open.bind(indexedDB); indexedDB.open = (...a) => { merke('indexedDB.open'); return o(...a); }; }
  const c = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie');
  Object.defineProperty(document, 'cookie', { configurable: true, get() { merke('cookie lesen'); return c.get.call(document); }, set(v) { merke('cookie schreiben'); c.set.call(document, v); } });
  if (window.caches) { const o = caches.open.bind(caches); caches.open = (...a) => { merke('caches.open'); return o(...a); }; }
};
(async () => {
  const log = H.protokoll('q10-speicher-netz.txt');
  const browser = await H.starteBrowser();
  for (const kurz of ['i13', 'rechner']) {
    const page = await H.neueSeite(browser, kurz, { init: INIT });
    const nachLaden = await page.evaluate(() => window.__speicher.slice());
    await page.evaluate(() => { window.__speicher.length = 0; });
    const anfragenVorher = page.anfragen.length;
    await H.tippePlanAnsehen(page, 'beispiel');
    await H.warte(2700);
    const z0 = await H.zustand(page);
    const g = z0.grundstueckPx;
    if (page.L.finger) await H.zweiFinger(page, (g.x1 + g.x2) / 2, (g.y1 + g.y2) / 2, 60, 150);
    else { await page.mouse.move((g.x1 + g.x2) / 2, (g.y1 + g.y2) / 2); await page.mouse.wheel(0, -300); await H.warte(500); }
    await H.tippeObjekt(page, 'beispiel', 'beispiel-1');
    await H.tippeAuf(page, '.plan-legendeknopf');
    await H.tippeAuf(page, '.plan-umschalter [data-stil="sauber"]');
    await H.warte(300);
    await page.keyboard.press('Escape'); await H.warte(300);
    await page.keyboard.press('Escape'); await H.warte(300);
    if (await page.evaluate(() => document.getElementById('plan').open)) { await page.keyboard.press('Escape'); await H.warte(400); }
    await H.tippePlanAnsehen(page, 'gross');
    await H.tippeAuf(page, '.plan-zurueck');
    await H.warte(500);
    const zugriffe = await page.evaluate(() => window.__speicher.slice());
    const ziele = [...new Set(page.anfragen.slice(anfragenVorher))];
    log(`${page.L.name}: Speicherzugriffe beim Laden der Testseite: ${nachLaden.length}; während der Sitzung mit dem Blatt: ${zugriffe.length}${zugriffe.length ? ' – ' + zugriffe.slice(0, 5).join(' | ') : ''}`);
    log(`${page.L.name}: Ziele der Anfragen während der Sitzung: ${ziele.join(', ')}; fremde Anfragen insgesamt: ${page.fremd.length}${page.fremd.length ? ' – ' + page.fremd.slice(0, 3).join(', ') : ''}`);
    const dateien = [...new Set((await page.evaluate(() => performance.getEntriesByType('resource').map((r) => r.name))).map((u) => u.replace(H.ADRESSE, '/').replace(/\?.*$/, '')))].filter((u) => /caveat|rough|plan/.test(u));
    log(`${page.L.name}: geladene Dateien des Blatts (Auswahl): ${dateien.join(', ')}`);
    if (page.fehler.length) log('  Fehler', page.fehler);
    await page.context().close();
  }
  await browser.close();
  log.speichere();
})();
