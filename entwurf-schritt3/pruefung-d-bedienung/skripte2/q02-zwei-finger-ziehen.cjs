// q02: Leerer Rand beim Verschieben – nicht nur mit einem Finger (das prüft
// A4b), sondern so, wie man am iPhone eine Karte bedient:
//   A  Vergleich: 3,2-fach gezoomt, dann ein Finger zieht 300 px (wie A4b)
//   B  zwei Finger liegen auf und schieben gemeinsam 300 px (Abstand gleich)
//   C  zwei Finger zoomen ein wenig (100 -> 110 px) und schieben dabei 300 px
//   D  zwei Finger zoomen (100 -> 106 px), einer hebt ab, der andere zieht
//      300 px weiter (CDP kann keinen einzelnen Finger heben, q00 – darum
//      hier mit Zeiger-Ereignissen, die in der Seite erzeugt werden)
// Gemessen je gemaltem Bild: der breiteste Streifen der Planfläche, den das
// Plan-Bild nicht deckt (Methode wie A4b in tests/planansicht.test.cjs).
const H = require('./hilfe.cjs');

const MESSUNG_START = () => {
  const flaeche = document.querySelector('.plan-flaeche').getBoundingClientRect();
  const m = { laeuft: true, bilder: [], z0: window.planSeite.zustand().zeichnungen };
  window.__messung = m;
  const schritt = (t) => {
    if (!m.laeuft) return;
    const svg = document.querySelector('.plan-plan svg');
    const r = svg ? svg.getBoundingClientRect() : { left: 1e9, right: -1e9, top: 1e9, bottom: -1e9 };
    m.bilder.push({ t, frei: Math.max(0, r.left - flaeche.left, flaeche.right - r.right, r.top - flaeche.top, flaeche.bottom - r.bottom), k: window.planSeite.zustand().css.k });
    requestAnimationFrame(schritt);
  };
  requestAnimationFrame(schritt);
};
const MESSUNG_ENDE = () => {
  const m = window.__messung;
  m.laeuft = false;
  return { bilder: m.bilder.length, frei: Math.round(Math.max(0, ...m.bilder.map((b) => b.frei))), kImZug: Math.round(m.bilder[m.bilder.length - 1].k * 1000) / 1000, zeichnungenImZug: window.planSeite.zustand().zeichnungen - m.z0 };
};

async function cdpZug(page, startPunkte, schritt, dauerMs, { messen = true, fotoName = null } = {}) {
  await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: startPunkte(0) });
  await H.warte(40);
  if (messen) await page.evaluate(MESSUNG_START);
  const t0 = Date.now();
  for (;;) {
    const a = Math.min(1, (Date.now() - t0) / dauerMs);
    await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: schritt(a) });
    if (a >= 1) break;
    await H.warte(16);
  }
  await H.warte(60);
  const m = messen ? await page.evaluate(MESSUNG_ENDE) : null;
  const bild = fotoName ? await H.foto(page, fotoName) : null; // Finger liegen noch
  await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await H.warte(500);
  return { ...m, bild: bild && require('path').basename(bild) };
}

// D: in der Seite erzeugte Zeiger-Ereignisse (Finger 1 hebt wirklich ab)
const ABLAUF_D = async ({ cx, cy, d0, d1, dx, dauerMs }) => {
  const fl = document.querySelector('.plan-flaeche');
  const w = (ms) => new Promise((r) => setTimeout(r, ms));
  const ev = (typ, id, x, y) => fl.dispatchEvent(new PointerEvent(typ, { pointerId: id, pointerType: 'touch', isPrimary: id === 201, clientX: x, clientY: y, bubbles: true, cancelable: true, button: 0, buttons: typ === 'pointerup' ? 0 : 1 }));
  ev('pointerdown', 201, cx - d0 / 2, cy);
  ev('pointerdown', 202, cx + d0 / 2, cy);
  for (let i = 1; i <= 6; i++) { const d = d0 + ((d1 - d0) * i) / 6; ev('pointermove', 201, cx - d / 2, cy); ev('pointermove', 202, cx + d / 2, cy); await w(16); }
  ev('pointerup', 201, cx - d1 / 2, cy); // Finger 1 hebt ab
  await w(30);
  const flR = fl.getBoundingClientRect();
  const bilder = [];
  let laeuft = true;
  const z0 = window.planSeite.zustand().zeichnungen;
  const schritt = (t) => { if (!laeuft) return; const r = document.querySelector('.plan-plan svg').getBoundingClientRect(); bilder.push(Math.max(0, r.left - flR.left, flR.right - r.right, r.top - flR.top, flR.bottom - r.bottom)); requestAnimationFrame(schritt); };
  requestAnimationFrame(schritt);
  const x1 = cx + d1 / 2, t0 = performance.now();
  for (;;) { const a = Math.min(1, (performance.now() - t0) / dauerMs); ev('pointermove', 202, x1 + dx * a, cy); if (a >= 1) break; await w(16); }
  await w(60);
  laeuft = false;
  const z = window.planSeite.zustand();
  window.__losD = () => ev('pointerup', 202, x1 + dx, cy);
  return { bilder: bilder.length, frei: Math.round(Math.max(0, ...bilder)), kImZug: Math.round(z.css.k * 1000) / 1000, zeichnungenImZug: z.zeichnungen - z0 };
};

(async () => {
  const log = H.protokoll('q02-zwei-finger-ziehen.txt');
  const browser = await H.starteBrowser();
  for (const kurz of ['i13', 'se']) {
    for (const fall of ['A', 'B', 'C', 'D']) {
      const page = await H.neueSeite(browser, kurz, { dpr: 2 });
      await H.tippePlanAnsehen(page, 'beispiel');
      await H.warte(2600); // Zoom-Hinweis weg
      const z0 = await H.zustand(page);
      const g = z0.grundstueckPx;
      const cx = (g.x1 + g.x2) / 2, cy = (g.y1 + g.y2) / 2;
      await H.zweiFinger(page, cx, cy, 50, 160); // 3,2-fach hineinzoomen
      const z = await H.zustand(page);
      const fx = page.L.w * 0.75, fy = page.L.h * 0.5; // Finger rechts der Mitte, zieht nach links
      let m;
      const name = `q02-${kurz}-${fall}`;
      if (fall === 'A') {
        m = await cdpZug(page, () => [{ x: fx, y: fy, id: 1 }], (a) => [{ x: fx - 300 * a, y: fy, id: 1 }], 300, { fotoName: name });
      } else if (fall === 'B') {
        m = await cdpZug(page, () => [{ x: fx - 50, y: fy, id: 0 }, { x: fx + 50 > page.L.w - 5 ? page.L.w - 5 : fx + 50, y: fy, id: 1 }],
          (a) => [{ x: fx - 50 - 300 * a, y: fy, id: 0 }, { x: Math.min(fx + 50, page.L.w - 5) - 300 * a, y: fy, id: 1 }], 300, { fotoName: name });
      } else if (fall === 'C') {
        m = await cdpZug(page, () => [{ x: fx - 50, y: fy, id: 0 }, { x: Math.min(fx + 50, page.L.w - 5), y: fy, id: 1 }],
          (a) => [{ x: fx - 50 - 5 * a - 300 * a, y: fy, id: 0 }, { x: Math.min(fx + 50, page.L.w - 5) + 5 * a - 300 * a, y: fy, id: 1 }], 300, { fotoName: name });
      } else {
        m = await page.evaluate(ABLAUF_D, { cx: fx, cy: fy, d0: 100, d1: 106, dx: -300, dauerMs: 300 });
        m.bild = require('path').basename(await H.foto(page, name));
        await page.evaluate(() => window.__losD());
        await H.warte(500);
      }
      const n = await H.zustand(page);
      log(`${page.L.name}, 3,2-fach gezoomt (× ${(z.ansicht.s / z.fit.s).toFixed(2)}), Fall ${fall}: breitester Streifen ohne Plan ${m.frei} px von ${page.L.w} px (${m.bilder} Bilder), CSS-Faktor im Zug ${m.kImZug}, ${m.zeichnungenImZug} Zeichnungen im Zug; nach dem Loslassen neu gezeichnet: ${n.zeichnungen > z.zeichnungen} | Bild ${m.bild}`);
      if (page.fehler.length) log('  Fehler:', page.fehler);
      await page.context().close();
    }
  }
  await browser.close();
  log.speichere();
})();
