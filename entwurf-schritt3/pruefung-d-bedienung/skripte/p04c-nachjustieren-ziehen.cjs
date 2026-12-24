// p04c: Zwei Finger kurz nachjustieren, einen Finger heben, mit dem
// anderen weiterziehen – mit Zeiger-Ereignissen, die in der Seite erzeugt
// werden (CDP kann einen einzelnen Finger nicht heben, siehe p04b).
// Gemessen je gemaltem Bild: breitester Streifen der Planfläche ohne Plan.
const G = require('./gemeinsam.cjs');

// läuft in der Seite: Ablauf mit echter Uhr (alle 16 ms ein Ereignis)
const ABLAUF = async ({ cx, cy, d0, d1, dx, dy, v, ohneZweiFinger }) => {
  const fl = document.querySelector('.plan-flaeche');
  const warte = (ms) => new Promise((w) => setTimeout(w, ms));
  const ev = (typ, id, x, y) => fl.dispatchEvent(new PointerEvent(typ, { pointerId: id, pointerType: 'touch', isPrimary: id === 101, clientX: x, clientY: y, bubbles: true, cancelable: true, button: 0, buttons: typ === 'pointerup' ? 0 : 1 }));
  let x1 = cx + d0 / 2;
  if (ohneZweiFinger) {
    ev('pointerdown', 102, x1, cy);
  } else {
    ev('pointerdown', 101, cx - d0 / 2, cy);
    ev('pointerdown', 102, x1, cy);
    for (let i = 1; i <= 6; i++) {
      const d = d0 + ((d1 - d0) * i) / 6;
      ev('pointermove', 101, cx - d / 2, cy);
      x1 = cx + d / 2;
      ev('pointermove', 102, x1, cy);
      await warte(16);
    }
    ev('pointerup', 101, cx - d1 / 2, cy); // Finger 1 hebt ab
    await warte(30);
  }
  const kNachZwei = window.planSeite.zustand().css.k;
  // Messung je Bild
  const flR = fl.getBoundingClientRect();
  const bilder = [];
  let laeuft = true;
  const z0 = window.planSeite.zustand().zeichnungen;
  const schritt = (t) => {
    if (!laeuft) return;
    const svg = document.querySelector('.plan-plan svg');
    const r = svg.getBoundingClientRect();
    bilder.push({ t, frei: Math.max(0, r.left - flR.left, flR.right - r.right, r.top - flR.top, flR.bottom - r.bottom) });
    requestAnimationFrame(schritt);
  };
  requestAnimationFrame(schritt);
  const strecke = Math.hypot(dx, dy), t0 = performance.now();
  for (;;) {
    const a = Math.min(1, (v * (performance.now() - t0)) / 1000 / strecke);
    ev('pointermove', 102, x1 + dx * a, cy + dy * a);
    if (a >= 1) break;
    await warte(16);
  }
  await warte(60);
  laeuft = false;
  const zImZug = window.planSeite.zustand();
  const ergebnis = { kNachZwei: Math.round(kNachZwei * 1000) / 1000, kImZug: Math.round(zImZug.css.k * 1000) / 1000, freiMax: Math.round(Math.max(0, ...bilder.map((b) => b.frei))), bilder: bilder.length, zeichnungenImZug: zImZug.zeichnungen - z0 };
  window.__nochLoslassen = () => ev('pointerup', 102, x1 + dx, cy + dy);
  return ergebnis;
};

(async () => {
  const log = G.protokoll('p04c-nachjustieren-ziehen.txt');
  const browser = await G.starteBrowser();
  for (const kurz of ['i13', 'se']) {
    for (const [name, opt] of [
      ['nur ein Finger zieht 300 px (Vergleich)', { d0: 100, d1: 100, dx: -300, dy: 0, v: 1000, ohneZweiFinger: true }],
      ['zwei Finger 100→106 px, einer hebt ab, der andere zieht 300 px', { d0: 100, d1: 106, dx: -300, dy: 0, v: 1000 }],
      ['zwei Finger 100→94 px, einer hebt ab, der andere zieht 300 px', { d0: 100, d1: 94, dx: -300, dy: 0, v: 1000 }],
      ['zwei Finger 100→100 px (nur aufgelegt), einer hebt ab, der andere zieht 300 px nach oben', { d0: 100, d1: 100, dx: 0, dy: -300, v: 1000 }],
    ]) {
      const page = await G.neueSeite(browser, kurz, { dpr: 2 });
      await G.tippePlanAnsehen(page, 'beispiel');
      await G.warte(2600);
      const z0 = await G.zustand(page);
      const cx = (z0.frei.links + z0.breite - z0.frei.rechts) / 2, cy = (z0.frei.oben + z0.hoehe - z0.frei.unten) / 2;
      await G.zweiFinger(page, cx, cy, 50, 160); // erst 3,2-fach hineinzoomen (echte Finger über CDP)
      const z = await G.zustand(page);
      const m = await page.evaluate(ABLAUF, { cx, cy, ...opt });
      const datei = await G.foto(page, `p04c-${kurz}-${opt.ohneZweiFinger ? 'ein-finger' : 'nachjustiert-' + opt.d1}-${opt.dy ? 'hoch' : 'links'}`);
      await page.evaluate(() => window.__nochLoslassen());
      await G.warte(400);
      const nach = await G.zustand(page);
      log(`${kurz}, gezoomt ×${(z.ansicht.s / z.fit.s).toFixed(2)}, ${name}: CSS-Faktor nach zwei Fingern ${m.kNachZwei}, im Zug ${m.kImZug}; Streifen ohne Plan bis ${m.freiMax} px (${m.bilder} Bilder), ${m.zeichnungenImZug} Zeichnungen im Zug; nach dem Loslassen neu gezeichnet: ${nach.zeichnungen > z.zeichnungen} | Bild: ${require('path').basename(datei)}`);
      if (page.fehler.filter((f) => !/GL Driver/.test(f)).length) log('  Fehler:', page.fehler);
      await page.context().close();
    }
  }
  await browser.close();
  log.speichere();
})();
