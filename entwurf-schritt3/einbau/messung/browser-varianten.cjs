// =========================================================================
// Zwei Fragen zum Platz der Knöpfe – gemessen am Probe-Build (dist-B):
//   1. Doppelklick auf „Fertig“ (wie Q2 im Test „zeichnen“): Welcher Knopf
//      steht danach an seiner Stelle – „Plan ansehen“ vor oder nach
//      „Schließen“? Und öffnet der zweite Klick das Blatt? (darf er nicht)
//   2. Liste „Meine Gärten“ mit vier Aktionen: Varianten, die am Handy
//      einzeilig bleiben (CSS bzw. Text zur Laufzeit eingesetzt, nur Probe).
// Port 5328 (erlaubt: 5321–5329). Aufruf aus dem Ordner „einbau“:
//   node messung/browser-varianten.cjs
// =========================================================================
const { chromium, devices } = require('playwright');
const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const KOPIE = path.join(__dirname, '..', 'kopie');
const DIST = path.join(__dirname, 'dist-B-dynamisch');
const BILDER = path.join(__dirname, 'bilder');
const PORT = Number(process.env.PORT_PROBE || 5328);
const URL_APP = `http://127.0.0.1:${PORT}/`;
const messung = (name, wert) => console.log('MESSUNG ' + name + ': ' + (typeof wert === 'string' ? wert : JSON.stringify(wert)));

const proj4m = require(path.join(KOPIE, 'node_modules', 'proj4'));
const proj4 = proj4m.default || proj4m;
proj4.defs('EPSG:25832', '+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');
const OST0 = 451000, NORD0 = 5744500;
const grad = ([x, y]) => proj4('EPSG:25832', 'EPSG:4326', [OST0 + x, NORD0 + y]);
const ring = (...e) => [...e.map(grad), grad(e[0])];
const rechteck = (x, y, b, h) => ring([x, y], [x + b, y], [x + b, y + h], [x, y + h]);
const F = { id: 'TEST-0001', info: 'Flurstück 1', lage: 'Probeweg 1', amtlicheFlaeche: 1200, ring25832: [[OST0, NORD0], [OST0 + 40, NORD0], [OST0 + 40, NORD0 + 30], [OST0, NORD0 + 30], [OST0, NORD0]] };
const GARTEN = { format: 'gruenriss-garten', version: 5, id: 'g-probe', name: 'Probegarten', geaendert: 1765000000000, flurstuecke: [F], objekte: [{ id: 'terrasse', typ: 'terrasse', art: 'flaeche', coords: rechteck(5, 9, 8, 5) }] };
const ZWEI = { ...GARTEN, id: 'g-zwei', name: 'Zweiter Garten', geaendert: 1764000000000 };

const erreichbar = () => new Promise((w) => http.get(URL_APP, (a) => { a.resume(); w(a.statusCode === 200); }).on('error', () => w(false)));

(async () => {
  if (await erreichbar()) throw new Error(`Port ${PORT} belegt`);
  const vite = path.join(KOPIE, 'node_modules', 'vite', 'bin', 'vite.js');
  const server = spawn(process.execPath, [vite, 'preview', '--outDir', DIST, '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], { cwd: KOPIE, stdio: 'ignore' });
  process.on('exit', () => server.kill());
  for (let i = 0; i < 40 && !(await erreichbar()); i++) await new Promise((w) => setTimeout(w, 250));
  const browser = await chromium.launch();
  const seite = async (opt = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, ...opt });
    const page = await ctx.newPage();
    await page.route('**/www.wms.nrw.de/**', (r) => r.abort());
    await page.route('**/www.wfs.nrw.de/**', (r) => r.abort());
    await page.addInitScript((liste) => { if (localStorage.getItem('t')) return; localStorage.setItem('t', '1'); for (const g of liste) localStorage.setItem('gruenriss:garten:' + g.id, JSON.stringify(g)); }, [GARTEN, ZWEI]);
    return page;
  };

  // ---- 1. Doppelklick auf „Fertig“ -----------------------------------------
  for (const reihenfolge of ['Plan ansehen vor Schließen', 'Plan ansehen nach Schließen']) {
    const page = await seite();
    await page.goto(URL_APP); await page.waitForTimeout(1200);
    await page.evaluate((nach) => { const zu = document.getElementById('ed-close'); const plan = document.getElementById('ed-plan'); if (nach) zu.after(plan); else zu.before(plan); }, reihenfolge.includes('nach'));
    await page.click('.garten__oeffnen:has-text("Probegarten")');
    await page.waitForFunction(() => !document.getElementById('ed-toolbar').hidden); await page.waitForTimeout(800);
    // Terrasse antippen: Mitte ihres Etiketts (das Etikett liegt auf der Fläche)
    const [tx, ty] = await page.evaluate(() => { const e = [...document.querySelectorAll('.masslabel--wert')].find((m) => /40 m²/.test(m.textContent)); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2 + 14]; });
    await page.mouse.click(tx, ty); await page.waitForTimeout(500);
    const vorher = await page.isVisible('#ed-confirm');
    const r = await page.evaluate(() => { const b = document.getElementById('ed-confirm').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; });
    await page.mouse.dblclick(r[0], r[1]); await page.waitForTimeout(800);
    const nachher = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); const k = e && e.closest('button'); return { dortJetzt: k ? k.id : null, editorOffen: !document.getElementById('ed-toolbar').hidden, blattOffen: document.getElementById('plan').open }; }, r);
    messung(`Doppelklick auf „Fertig“ (${reihenfolge})`, { ausgewaehltVorher: vorher, ...nachher });
    await page.screenshot({ path: path.join(BILDER, `doppelklick-fertig-${reihenfolge.includes('nach') ? 'nach' : 'vor'}.png`) });
    await page.context().close();
  }

  // ---- 2. Liste mit vier Aktionen: Varianten ------------------------------
  const VARIANTEN = {
    'wie im Probe-Einbau': { css: '', texte: {} },
    'kürzer: „Sichern“ statt „Als Datei sichern“': { css: '', texte: { sichern: 'Sichern' } },
    'kürzer: „Plan“ und „Sichern“': { css: '', texte: { sichern: 'Sichern', plan: 'Plan' } },
    'Abstände kleiner (Innenabstand 6 px, Lücke 0)': { css: '@media (max-width: 480px) { .garten__aktionen { gap: 0 } .garten__aktion { padding: 8px 6px } }', texte: {} },
    'umbrechen erlaubt (zweite Reihe)': { css: '.garten__aktionen { flex-wrap: wrap; row-gap: 0 }', texte: {} },
    'Abstände kleiner + „Sichern“': { css: '@media (max-width: 480px) { .garten__aktionen { gap: 0 } .garten__aktion { padding: 8px 6px } }', texte: { sichern: 'Sichern' } },
  };
  for (const [gerat, opt] of [['iPhone 13', { ...devices['iPhone 13'], deviceScaleFactor: 2 }], ['iPhone SE', { ...devices['iPhone SE'], deviceScaleFactor: 2 }]]) {
    for (const [name, v] of Object.entries(VARIANTEN)) {
      const page = await seite(opt);
      await page.goto(URL_APP); await page.waitForTimeout(1000);
      const m = await page.evaluate(({ css, texte }) => {
        const stil = document.createElement('style'); stil.textContent = css; document.head.append(stil);
        for (const [klasse, text] of Object.entries(texte)) for (const b of document.querySelectorAll('.garten__aktion--' + klasse)) b.textContent = text;
        const zeile = document.querySelector('.garten');
        const aktionen = [...zeile.querySelectorAll('.garten__aktion')].map((b) => { const r = b.getBoundingClientRect(); return `${b.textContent.trim()} ${Math.round(r.width)}×${Math.round(r.height)}`; });
        const kasten = zeile.querySelector('.garten__aktionen').getBoundingClientRect();
        return { aktionen, reiheHoch: Math.round(kasten.height), seite: document.documentElement.scrollWidth, fenster: innerWidth };
      }, v);
      messung(`Liste ${gerat} – ${name}`, m);
      if (gerat === 'iPhone 13' || name.includes('+')) await page.screenshot({ path: path.join(BILDER, `liste-${gerat.replace(/\s/g, '').toLowerCase()}-${Object.keys(VARIANTEN).indexOf(name)}.png`), clip: { x: 0, y: 180, width: opt.viewport.width, height: 260 } });
      await page.context().close();
    }
  }
  await browser.close();
  server.kill();
})();
