// =========================================================================
// Wie hoch wird die Werkzeugleiste in Ruhe, wenn Schritt 2 dort (wie
// geplant) „Automatisch ergänzen“ zeigt UND Schritt 3 „Plan ansehen“?
// Verglichen mit der Leiste beim Bearbeiten (die das Einpassen der Karte
// freihält, siehe platzFuerLeiste in editor.js). Probe-Build dist-B,
// „Automatisch ergänzen“ zur Laufzeit nachgestellt (Knopf #ed-auto mit
// diesem Text sichtbar gemacht). Port 5328.
// Aufruf aus dem Ordner „einbau“: node messung/browser-leiste.cjs
// =========================================================================
const { chromium, devices } = require('playwright');
const { spawn } = require('child_process');
const http = require('http');
const path = require('path');

const KOPIE = path.join(__dirname, '..', 'kopie');
const DIST = path.join(__dirname, 'dist-B-dynamisch');
const PORT = Number(process.env.PORT_PROBE || 5328);
const URL_APP = `http://127.0.0.1:${PORT}/`;
const proj4m = require(path.join(KOPIE, 'node_modules', 'proj4'));
const proj4 = proj4m.default || proj4m;
proj4.defs('EPSG:25832', '+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');
const OST0 = 451000, NORD0 = 5744500;
const grad = ([x, y]) => proj4('EPSG:25832', 'EPSG:4326', [OST0 + x, NORD0 + y]);
const ring = (...e) => [...e.map(grad), grad(e[0])];
const F = { id: 'TEST-0001', info: 'Flurstück 1', lage: 'Probeweg 1', amtlicheFlaeche: 1200, ring25832: [[OST0, NORD0], [OST0 + 40, NORD0], [OST0 + 40, NORD0 + 30], [OST0, NORD0 + 30], [OST0, NORD0]] };
const GARTEN = { format: 'gruenriss-garten', version: 5, id: 'g-probe', name: 'Probegarten', geaendert: 1765000000000, flurstuecke: [F], objekte: [{ id: 'terrasse', typ: 'terrasse', art: 'flaeche', coords: ring([5, 9], [13, 9], [13, 14], [5, 14]) }] };
const erreichbar = () => new Promise((w) => http.get(URL_APP, (a) => { a.resume(); w(a.statusCode === 200); }).on('error', () => w(false)));

(async () => {
  if (await erreichbar()) throw new Error(`Port ${PORT} belegt`);
  const vite = path.join(KOPIE, 'node_modules', 'vite', 'bin', 'vite.js');
  const server = spawn(process.execPath, [vite, 'preview', '--outDir', DIST, '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], { cwd: KOPIE, stdio: 'ignore' });
  process.on('exit', () => server.kill());
  for (let i = 0; i < 40 && !(await erreichbar()); i++) await new Promise((w) => setTimeout(w, 250));
  const browser = await chromium.launch();
  for (const [name, opt] of [['iPhone SE', devices['iPhone SE']], ['iPhone 13', devices['iPhone 13']], ['Desktop', {}]]) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...opt, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    await page.route('**/www.wms.nrw.de/**', (r) => r.abort());
    await page.route('**/www.wfs.nrw.de/**', (r) => r.abort());
    await page.addInitScript((g) => { if (localStorage.getItem('t')) return; localStorage.setItem('t', '1'); localStorage.setItem('gruenriss:garten:' + g.id, JSON.stringify(g)); }, GARTEN);
    await page.goto(URL_APP); await page.waitForTimeout(1200);
    await page.click('.garten__oeffnen:has-text("Probegarten")');
    await page.waitForFunction(() => !document.getElementById('ed-toolbar').hidden); await page.waitForTimeout(800);
    const hoehe = () => page.evaluate(() => ({ hoehe: Math.round(document.getElementById('ed-toolbar').getBoundingClientRect().height), knoepfe: [...document.querySelectorAll('#ed-toolbar .toolbar__actions .btn')].filter((b) => !b.hidden).map((b) => b.textContent.trim()) }));
    const ruhe = await hoehe();
    await page.evaluate(() => { const a = document.getElementById('ed-auto'); a.textContent = 'Automatisch ergänzen'; a.hidden = false; });
    const ruheMitErgaenzen = await hoehe();
    await page.evaluate(() => { document.getElementById('ed-auto').hidden = true; });
    // Bearbeiten: die Terrasse antippen (ihr Etikett liegt auf ihr)
    const [x, y] = await page.evaluate(() => { const e = [...document.querySelectorAll('.masslabel--wert')].find((m) => /40 m²/.test(m.textContent)); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2 + 12]; });
    await page.mouse.click(x, y); await page.waitForTimeout(500);
    const bearbeiten = await hoehe();
    console.log(`MESSUNG ${name}: ` + JSON.stringify({ ruhe, ruheMitErgaenzen, bearbeiten }));
    await ctx.close();
  }
  await browser.close();
  server.kill();
})();
