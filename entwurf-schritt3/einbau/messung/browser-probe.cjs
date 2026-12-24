// =========================================================================
// Browser-Messung zur Planansicht (Probe-Einbau in der Kopie)
// -------------------------------------------------------------------------
// Startet „vite preview“ mit dem Build dist-B-dynamisch (Port 5327) und
// prüft/misst – ohne Netz (Luftbild, Kataster, Adresssuche blockiert wie im
// Test „zeichnen“), mit erfundenen Gärten im Speicher:
//   L  Liste „Meine Gärten“ mit vierter Aktion „Plan ansehen“ (Desktop,
//      iPhone 13, iPhone SE): passt sie in die Breite, bleibt jede Aktion
//      einzeilig?
//   P  „Plan ansehen“ aus der Liste: was wird geladen (nur eigene Dateien?),
//      wie lange bis zum fertigen Blatt (erstes und zweites Mal), ändert
//      sich etwas im Speicher (darf nicht), Esc schließt.
//   E  „Plan ansehen“ im Editor: nur in Ruhe zu sehen; ein eben getippter
//      Name steht auf dem Blatt; Strg+Z und Entf wirken nicht auf den Plan
//      darunter, solange das Blatt offen ist; auch wenn das Speichern
//      scheitert, zeigt das Blatt den Stand im Editor; die Leiste wird
//      durch den Knopf nicht höher.
//   F  Fehlerfälle: alter Plan ohne Umriss; Baustein nicht ladbar (nach
//      einem Update, alte Datei weg).
//   G  großer Garten (95 m × 95 m, 301 Objekte): Zeichenzeit, Zahl der
//      SVG-Elemente, Bildwechsel beim Zoomen (viewBox) mit und ohne Filter.
//   H  Handy hochkant und quer: wie groß steht die Schrift da?
//   S  Handschrift: welche Zeichen hat „Caveat Variable“ nicht?
// Bildschirmfotos (deviceScaleFactor 2) nach messung/bilder/.
// Aufruf: node messung/browser-probe.cjs   (aus dem Ordner „einbau“)
// =========================================================================
const { chromium, devices } = require('playwright');
const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const EINBAU = path.join(__dirname, '..');
const KOPIE = path.join(EINBAU, 'kopie');
// Welcher Build? Standard: der Probe-Einbau. Mit DIST_NAME=dist-0-basis NUR_BASIS=1
// misst das Skript zum Vergleich nur Liste und Leiste des unveränderten Stands.
const DIST = path.join(__dirname, process.env.DIST_NAME || 'dist-B-dynamisch');
const NUR_BASIS = !!process.env.NUR_BASIS;
const BILDER = path.join(__dirname, 'bilder');
fs.mkdirSync(BILDER, { recursive: true });
const PORT = Number(process.env.PORT_PROBE || 5327); // erlaubt: 5321–5329 (5321 war belegt)
const URL_APP = `http://127.0.0.1:${PORT}/`;

const ergebnisse = [];
const pruefe = (name, ok, detail = '') => { ergebnisse.push({ name, ok: !!ok }); console.log((ok ? 'OK    ' : 'FEHLER') + ' ' + name + (detail ? '  -> ' + detail : '')); };
const messung = (name, wert) => console.log('MESSUNG ' + name + ': ' + (typeof wert === 'string' ? wert : JSON.stringify(wert)));

// ---- erfundene Gärten (Meter im Messnetz des Katasters, wie im Test „zeichnen“)
const proj4m = require(path.join(KOPIE, 'node_modules', 'proj4'));
const proj4 = proj4m.default || proj4m;
proj4.defs('EPSG:25832', '+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');
const OST0 = 451000, NORD0 = 5744500;
const grad = ([x, y]) => proj4('EPSG:25832', 'EPSG:4326', [OST0 + x, NORD0 + y]);
const ring = (...e) => [...e.map(grad), grad(e[0])];
const rechteck = (x, y, b, h) => ring([x, y], [x + b, y], [x + b, y + h], [x, y + h]);
const flurstueck = (id, b, t) => ({ id, info: 'Flurstück ' + id, lage: 'Probeweg 1', amtlicheFlaeche: b * t, ring25832: [[OST0, NORD0], [OST0 + b, NORD0], [OST0 + b, NORD0 + t], [OST0, NORD0 + t], [OST0, NORD0]] });
const o = (id, typ, art, mehr) => ({ id, typ, art, ...mehr });
const kataster = (kennung, art) => ({ quelle: 'kataster', stand: '2024-10-15', kennung, art });

async function baueGaerten() {
  const bilanz = await import(pathToFileURL(path.join(KOPIE, 'src', 'bilanz.js')).href);
  const messen = await import(pathToFileURL(path.join(KOPIE, 'src', 'messen.js')).href);
  const grundstueckGrad = (f) => [[f.ring25832.map((p) => messen.nachLngLat(p))]];
  const mitRest = (f, objekte) => [...objekte, o('rest', 'rasen', 'flaeche', { rest: true, multi: bilanz.freieFlaeche(grundstueckGrad(f), objekte) })];
  const F1 = flurstueck('TEST-0001', 40, 30);
  const probe = mitRest(F1, [
    o('haus', 'haus', 'flaeche', { coords: rechteck(5, 14, 10, 12), herkunft: kataster('DENWTEST0000HAUS', 'Wohngebäude') }),
    o('garage', 'garage', 'flaeche', { coords: rechteck(16, 22, 6, 3.5), herkunft: kataster('DENWTEST0000GARAGE', 'Gebäude zum Parken') }),
    o('terrasse', 'terrasse', 'flaeche', { coords: rechteck(5, 9, 8, 5) }),
    o('weg', 'weg', 'flaeche', { coords: rechteck(15.5, 0, 1.2, 14) }),
    o('beet', 'beet', 'flaeche', { coords: rechteck(24, 1.5, 12, 2.5), name: 'Kräuterbeet' }),
    o('pool', 'pool', 'flaeche', { coords: rechteck(26, 9, 6, 3) }),
    o('baum1', 'baum', 'kreis', { center: grad([33, 22]), radius: 3, hoehe: 9 }),
    o('baum2', 'baum', 'kreis', { center: grad([8, 4]), radius: 1.8 }),
    o('nachbar', 'nachbarbaum', 'kreis', { center: grad([42, 26]), radius: 4 }),
    o('hecke', 'hecke', 'linie', { coords: [grad([0.4, 0.5]), grad([0.4, 29.5])], breite: 0.8, hoehe: 1.8 }),
    o('zaun', 'zaun', 'linie', { coords: [grad([0.2, 0.15]), grad([39.8, 0.15])] }),
  ]);
  const FG = flurstueck('TEST-0009', 95, 95);
  const viele = [];
  for (let i = 0; i < 100; i++) viele.push(o('b' + i, 'baum', 'kreis', { center: grad([5 + (i % 10) * 9, 5 + Math.floor(i / 10) * 9]), radius: 2.5 }));
  for (let i = 0; i < 100; i++) viele.push(o('f' + i, i % 3 ? 'beet' : 'terrasse', 'flaeche', { coords: rechteck(1 + (i % 10) * 9.4, 1 + Math.floor(i / 10) * 9.4, 3, 2) }));
  for (let i = 0; i < 100; i++) viele.push(o('l' + i, i % 2 ? 'hecke' : 'zaun', 'linie', { coords: [grad([1 + (i % 10) * 9.4, 4 + Math.floor(i / 10) * 9.4]), grad([4 + (i % 10) * 9.4, 6 + Math.floor(i / 10) * 9.4]), grad([7 + (i % 10) * 9.4, 4 + Math.floor(i / 10) * 9.4])] }));
  const garten = (id, name, flurstuecke, objekte, geaendert) => ({ format: 'gruenriss-garten', version: 5, id, name, geaendert, flurstuecke, objekte });
  return {
    probe: garten('g-probe', 'Probegarten', [F1], probe, 1765000003000),
    gross: garten('g-gross', 'Großer Garten', [FG], mitRest(FG, viele), 1765000002000),
    alt: garten('g-alt', 'Alter Plan', [{ ...flurstueck('TEST-0005', 20, 20), ring25832: null }], [o('a1', 'beet', 'flaeche', { coords: rechteck(2, 2, 4, 3) })], 1765000001000),
    leer: garten('g-leer', 'Leerer Garten', [flurstueck('TEST-0006', 40, 30)], [], 1765000000000),
  };
}

// ---- Server
const erreichbar = () => new Promise((w) => http.get(URL_APP, (a) => { a.resume(); w(a.statusCode === 200); }).on('error', () => w(false)));
async function starteServer() {
  if (await erreichbar()) throw new Error(`Port ${PORT} ist schon belegt`);
  const vite = path.join(KOPIE, 'node_modules', 'vite', 'bin', 'vite.js');
  const server = spawn(process.execPath, [vite, 'preview', '--outDir', DIST, '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], { cwd: KOPIE, stdio: 'ignore' });
  for (let i = 0; i < 40 && !(await erreichbar()); i++) await new Promise((w) => setTimeout(w, 250));
  return server;
}

// ---- eine frische Seite
async function neueSeite(browser, optionen, gaerten) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, ...optionen });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  page.fehler = [];
  page.on('pageerror', (e) => page.fehler.push('Seitenfehler: ' + e.message));
  // Harmlos (wie im Test „zeichnen“): blockierte Luftbild-/Kataster-Anfragen. Im
  // Build steht im Stapel nicht „maplibre“, sondern das Haupt-Bündel (assets/index-…).
  const harmlos = (t) => /Failed to load resource|net::ERR_/.test(t) || (/Failed to fetch/.test(t) && /maplibre|assets\/index-/.test(t));
  page.on('console', (m) => { if (m.type() === 'error' && !harmlos(m.text())) page.fehler.push('Konsole: ' + m.text().slice(0, 300)); });
  page.anfragen = [];
  page.on('request', (r) => page.anfragen.push(r.url()));
  await page.route('**/www.wms.nrw.de/**', (r) => r.abort());
  await page.route('**/www.wfs.nrw.de/**', (r) => r.abort());
  await page.route('**/nominatim.openstreetmap.org/**', (r) => r.fulfill({ contentType: 'application/json', body: '[]' }));
  await page.addInitScript((liste) => {
    if (localStorage.getItem('test:gesaet')) return;
    localStorage.setItem('test:gesaet', '1');
    for (const g of liste) localStorage.setItem('gruenriss:garten:' + g.id, JSON.stringify(g));
  }, gaerten);
  page.speicher = () => page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('gruenriss:')).sort().map((k) => k + '=' + localStorage.getItem(k)).join('\n'));
  page.blattOffen = () => page.evaluate(() => { const d = document.getElementById('plan'); return !!d && d.open && !d.hidden; });
  page.warteAufBlatt = () => page.waitForFunction(() => { const d = document.getElementById('plan'); return d && d.open && d.dataset.fertig; });
  page.warteAufEditor = async () => { await page.waitForFunction(() => !document.getElementById('ed-toolbar').hidden); await page.waitForTimeout(700); };
  page.listenAktion = (name, klasse) => `.garten:has-text("${name}") .${klasse}`;
  return page;
}

// Grundstück im Editor ausmessen (wie im Test „zeichnen“: an den vier Seitenlängen)
async function messeGrundstueck(page, breite, tiefe) {
  const s = await page.evaluate(() => [...document.querySelectorAll('.masslabel')].filter((e) => !e.classList.contains('masslabel--wert') && !e.classList.contains('masslabel--flaeche') && e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }));
  if (s.length !== 4) throw new Error('Seitenlängen des Grundstücks: ' + s.length);
  const nx = [...s].sort((a, b) => a.x - b.x), ny = [...s].sort((a, b) => a.y - b.y);
  const mitte = { x: (nx[0].x + nx[3].x + ny[0].x + ny[3].x) / 4, y: (nx[0].y + nx[3].y + ny[0].y + ny[3].y) / 4 };
  const ex = { x: (nx[3].x - nx[0].x) / breite, y: (nx[3].y - nx[0].y) / breite };
  const ey = { x: (ny[0].x - ny[3].x) / tiefe, y: (ny[0].y - ny[3].y) / tiefe };
  page.px = (x, y) => [mitte.x + (x - breite / 2) * ex.x + (y - tiefe / 2) * ey.x, mitte.y + (x - breite / 2) * ex.y + (y - tiefe / 2) * ey.y];
}

(async () => {
  const G = await baueGaerten();
  const server = await starteServer();
  process.on('exit', () => server.kill());
  const browser = await chromium.launch();
  const alleGaerten = [G.probe, G.gross, G.alt];

  async function teil(name, optionen, gaerten, ablauf) {
    console.log(`\n--- ${name} ---`);
    const page = await neueSeite(browser, optionen, gaerten);
    try { await ablauf(page); } catch (e) { pruefe(`${name}: läuft ohne Abbruch durch`, false, String(e.message || e).split('\n')[0]); await page.screenshot({ path: path.join(BILDER, 'abbruch.png') }).catch(() => {}); }
    await page.waitForTimeout(300).catch(() => {});
    pruefe(`${name}: keine Fehler auf der Seite`, page.fehler.length === 0, page.fehler.join(' | '));
    await page.context().close();
  }

  // =====================================================================
  // Vergleich: unveränderter Stand (NUR_BASIS) – Liste mit drei Aktionen und
  // die Leiste in Ruhe, ohne „Plan ansehen“
  if (NUR_BASIS) {
    for (const [name, opt] of [['Desktop', {}], ['iPhone 13', { ...devices['iPhone 13'], deviceScaleFactor: 2 }], ['iPhone SE', { ...devices['iPhone SE'], deviceScaleFactor: 2 }]]) {
      await teil(`Basis (${name}): Liste und Leiste ohne „Plan ansehen“`, opt, alleGaerten, async (page) => {
        await page.goto(URL_APP); await page.waitForTimeout(1200);
        const liste = await page.evaluate(() => ({ seite: document.documentElement.scrollWidth, fenster: innerWidth, hoehen: [...new Set([...document.querySelectorAll('.garten__aktion')].map((b) => Math.round(b.getBoundingClientRect().height)))], aktionen: [...[...document.querySelectorAll('.garten')][0].querySelectorAll('.garten__aktion')].map((b) => b.textContent.trim() + ':' + Math.round(b.getBoundingClientRect().width) + '×' + Math.round(b.getBoundingClientRect().height)) }));
        messung(`L Basis ${name}: Liste`, liste);
        await page.screenshot({ path: path.join(BILDER, `basis-liste-${name.replace(/\s/g, '').toLowerCase()}.png`) });
        const handy = !!opt.hasTouch;
        await (handy ? page.tap('.garten__oeffnen:has-text("Probegarten")') : page.click('.garten__oeffnen:has-text("Probegarten")'));
        await page.warteAufEditor();
        messung(`E Basis ${name}: Leiste in Ruhe (Garten mit Objekten)`, await page.evaluate(() => ({ hoehe: Math.round(document.getElementById('ed-toolbar').getBoundingClientRect().height), knoepfe: [...document.querySelectorAll('#ed-toolbar .toolbar__actions .btn')].filter((b) => !b.hidden).map((b) => b.textContent.trim()) })));
      });
    }
    await browser.close();
    server.kill();
    console.log(`\nERGEBNIS: ${ergebnisse.filter((e) => e.ok).length} von ${ergebnisse.length} Prüfungen bestanden`);
    process.exit(0);
  }

  // =====================================================================
  await teil('Teil 1: Liste und Blatt am Desktop', {}, alleGaerten, async (page) => {
    await page.goto(URL_APP); await page.waitForTimeout(1200);
    const liste = await page.evaluate(() => ({ seite: document.documentElement.scrollWidth, fenster: innerWidth, aktionen: [...document.querySelectorAll('.garten')].map((z) => [...z.querySelectorAll('.garten__aktion')].map((b) => b.textContent.trim() + ':' + Math.round(b.getBoundingClientRect().height))) }));
    pruefe('L Desktop: jeder Garten hat vier Aktionen, „Plan ansehen“ an zweiter Stelle, alle einzeilig', liste.aktionen.length === 3 && liste.aktionen.every((a) => a.length === 4 && a[1].startsWith('Plan ansehen')) && liste.aktionen.flat().every((a) => Number(a.split(':')[1]) <= 34), JSON.stringify(liste.aktionen[0]));
    await page.screenshot({ path: path.join(BILDER, 'liste-desktop.png') });

    const vorher = await page.speicher();
    const startAnfragen = page.anfragen.length;
    const t0 = Date.now();
    await page.click(page.listenAktion('Probegarten', 'garten__aktion--plan'));
    await page.warteAufBlatt();
    const dauer1 = Date.now() - t0;
    const m1 = await page.evaluate(() => window.__planMessung);
    const geladen = page.anfragen.slice(startAnfragen);
    messung('P erstes Öffnen (Klick bis fertiges Blatt, ms)', dauer1);
    messung('P davon: Daten / Schriften / Zeichnen (ms), SVG-Elemente', m1);
    messung('P beim ersten Öffnen geladen', geladen.map((u) => u.replace(URL_APP, '/')));
    pruefe('P Beim ersten „Plan ansehen“ kommen nur eigene Dateien: der Baustein (JS + CSS) und die Handschrift (Caveat, Latein)', geladen.every((u) => u.startsWith(URL_APP)) && geladen.some((u) => /planblatt-probe-.*\.js$/.test(u)) && geladen.some((u) => /planblatt-probe-.*\.css$/.test(u)) && geladen.some((u) => /caveat-latin-wght/.test(u)), geladen.length + ' Anfragen');
    pruefe('P Keine fremden Server (kein fonts.googleapis.com, kein jsdelivr) – während der ganzen Seite', !page.anfragen.some((u) => /googleapis|gstatic|jsdelivr|unpkg/.test(u)));
    await page.screenshot({ path: path.join(BILDER, 'blatt-desktop-skizze.png') });
    messung('H Desktop 1280 × 800: Schrift der Etiketten auf dem Bildschirm (px)', await page.evaluate(() => { const ts = [...document.querySelectorAll('#blatt text tspan')][0]; return Math.round(parseFloat(ts.getAttribute('font-size')) * document.getElementById('blatt').getScreenCTM().a * 10) / 10; }));
    const sauberMs = await page.evaluate(() => { const t = performance.now(); document.querySelector('#plan [data-stil="sauber"]').click(); return Math.round(performance.now() - t); });
    messung('P Umschalten auf „Sauber“ (ms)', sauberMs);
    await page.screenshot({ path: path.join(BILDER, 'blatt-desktop-sauber.png') });
    // Steckbrief: ein Tipp auf den Pool (Mitte des Pools im Blatt)
    const poolPunkt = await page.evaluate(() => { const g = document.querySelector('#blatt [data-id="pool-0"]'); const r = g.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await page.mouse.click(poolPunkt[0], poolPunkt[1]); await page.waitForTimeout(200);
    const steckbrief = await page.evaluate(() => { const s = document.getElementById('steckbrief'); return s.hidden ? '' : s.innerText.replace(/\s+/g, ' '); });
    pruefe('P Ein Tipp auf ein Objekt zeigt seinen Steckbrief', /Fläche/.test(steckbrief), steckbrief);
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    if (await page.blattOffen()) { await page.keyboard.press('Escape'); await page.waitForTimeout(200); }
    pruefe('P Esc schließt das Blatt (wieder „hidden“, nicht offen)', !(await page.blattOffen()) && (await page.evaluate(() => document.getElementById('plan').hidden)));
    pruefe('P Im Speicher hat sich nichts geändert (nur ansehen)', (await page.speicher()) === vorher);
    const t1 = Date.now();
    await page.click(page.listenAktion('Probegarten', 'garten__aktion--plan'));
    await page.warteAufBlatt();
    messung('P zweites Öffnen (ms)', Date.now() - t1);
    await page.click('#plan-zu'); await page.waitForTimeout(150);
    pruefe('P „Schließen“ schließt das Blatt', !(await page.blattOffen()));

    // F: alter Plan ohne Umriss
    await page.click(page.listenAktion('Alter Plan', 'garten__aktion--plan')); await page.waitForTimeout(300);
    const hinweis = await page.evaluate(() => document.getElementById('search-hint').innerText);
    pruefe('F Alter Plan ohne Umriss: kein Blatt, der Hinweis sagt, was hilft', !(await page.blattOffen()) && /Umriss/.test(hinweis), hinweis);

    // G: großer Garten. Das Blatt merkt sich den zuletzt gewählten Stil (hier
    // „Sauber“) – darum wird jeder Stil ausdrücklich gezeichnet und gemessen.
    const t2 = Date.now();
    await page.click(page.listenAktion('Großer Garten', 'garten__aktion--plan'));
    await page.warteAufBlatt();
    messung('G großer Garten: Klick bis Blatt (ms), Stil beim Öffnen', { ms: Date.now() - t2, stil: await page.evaluate(() => document.getElementById('plan').dataset.fertig) });
    const stilZeichnen = (stil) => page.evaluate((stil) => {
      const d = document.getElementById('plan');
      if (d.dataset.fertig === stil) document.querySelector(`#plan [data-stil="${stil === 'skizze' ? 'sauber' : 'skizze'}"]`).click();
      const t = performance.now();
      document.querySelector(`#plan [data-stil="${stil}"]`).click();
      return { ms: Math.round(performance.now() - t), elemente: document.getElementById('blatt').querySelectorAll('*').length };
    }, stil);
    // Bildaufbau: Wie lange braucht ein Bildschirmfoto (JPEG) nach einer kleinen
    // Änderung der viewBox? Das enthält das Rastern mit allen Filtern – ein
    // Anhaltspunkt für das Zoomen (Chromium ohne Grafikkarte, nicht Safari).
    const bildAufbau = async (faktor) => {
      const zeiten = [];
      for (let i = 0; i < 5; i++) {
        await page.evaluate((f) => { const svg = document.getElementById('blatt'); if (!svg.dataset.vb) svg.dataset.vb = svg.getAttribute('viewBox'); const [x, y, w, h] = svg.dataset.vb.split(' ').map(Number); svg.setAttribute('viewBox', [x + (w - w / f) / 2, y + (h - h / f) / 2, w / f, h / f].join(' ')); }, faktor * (1 + 0.01 * i));
        const t = Date.now(); await page.screenshot({ type: 'jpeg', quality: 40 }); zeiten.push(Date.now() - t);
      }
      await page.evaluate(() => { const svg = document.getElementById('blatt'); svg.setAttribute('viewBox', svg.dataset.vb); delete svg.dataset.vb; });
      zeiten.sort((a, b) => a - b);
      return zeiten[2]; // Mittelwert (Median) von fünf
    };
    for (const stil of ['skizze', 'sauber']) {
      messung(`G großer Garten „${stil}“: Zeichnen (ms), SVG-Elemente`, await stilZeichnen(stil));
      messung(`G großer Garten „${stil}“: Bildaufbau ganz / 3-fach gezoomt (ms, Median von 5)`, { ganz: await bildAufbau(1), zoom3: await bildAufbau(3) });
      await page.screenshot({ path: path.join(BILDER, `blatt-gross-${stil}.png`) });
    }
    // Probegarten zum Vergleich: Zeichenzeit beider Stile
    await page.keyboard.press('Escape'); await page.waitForTimeout(150);
    await page.click(page.listenAktion('Probegarten', 'garten__aktion--plan')); await page.warteAufBlatt();
    for (const stil of ['skizze', 'sauber']) {
      messung(`G Probegarten (40 m × 30 m, 12 Objekte) „${stil}“: Zeichnen (ms), SVG-Elemente`, await stilZeichnen(stil));
      messung(`G Probegarten „${stil}“: Bildaufbau ganz / 3-fach gezoomt (ms, Median von 5)`, { ganz: await bildAufbau(1), zoom3: await bildAufbau(3) });
    }
  });

  // =====================================================================
  await teil('Teil 2: Plan ansehen im Editor (Desktop)', {}, [G.probe], async (page) => {
    await page.goto(URL_APP); await page.waitForTimeout(1200);
    await page.click('.garten__oeffnen:has-text("Probegarten")'); await page.warteAufEditor();
    const leisteMit = await page.evaluate(() => Math.round(document.getElementById('ed-toolbar').getBoundingClientRect().height));
    pruefe('E Im Editor (in Ruhe, Plan nicht leer) steht „Plan ansehen“ neben „Schließen“', await page.isVisible('#ed-plan'));
    await page.screenshot({ path: path.join(BILDER, 'editor-desktop-knopf.png') });
    await messeGrundstueck(page, 40, 30);
    const [tx, ty] = page.px(9, 11.5);
    await page.mouse.click(tx, ty); await page.waitForTimeout(400);
    pruefe('E Beim Bearbeiten (Terrasse angetippt) ist „Plan ansehen“ nicht zu sehen', !(await page.isVisible('#ed-plan')) && (await page.isVisible('#ed-name')));
    await page.click('#ed-name'); await page.keyboard.type('Sonnenterrasse', { delay: 10 });
    await page.click('#ed-confirm'); await page.waitForTimeout(700); // (Schutz vor Doppelklick: 0,5 s)
    await page.click('#ed-plan'); await page.warteAufBlatt();
    const text = await page.evaluate(() => document.getElementById('blatt').textContent);
    pruefe('E Der eben getippte Name steht auf dem Blatt („Sonnenterrasse“) – und ist gespeichert', text.includes('Sonnenterrasse') && (await page.evaluate(() => localStorage.getItem('gruenriss:garten:g-probe').includes('Sonnenterrasse'))));
    const vorher = await page.speicher();
    await page.keyboard.press('Control+z'); await page.keyboard.press('Delete'); await page.keyboard.press('Backspace'); await page.waitForTimeout(300);
    pruefe('E Strg+Z, Entf und Rücktaste bei offenem Blatt ändern am Plan nichts', (await page.speicher()) === vorher && (await page.blattOffen()));
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    pruefe('E Esc schließt nur das Blatt – der Editor bleibt offen, der Plan unverändert', !(await page.blattOffen()) && (await page.isVisible('#ed-toolbar')) && (await page.speicher()) === vorher);
    // Speichern scheitert: das Blatt zeigt trotzdem den Stand im Editor
    await page.evaluate(() => { const echt = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (String(k).startsWith('gruenriss:garten:')) throw new DOMException('voll', 'QuotaExceededError'); return echt.call(this, k, v); }; });
    const [bx, by] = page.px(30, 2.75);
    await page.mouse.click(bx, by); await page.waitForTimeout(400);
    await page.click('#ed-name'); await page.keyboard.press('Control+a'); await page.keyboard.type('Gemüsebeet', { delay: 10 });
    // (Erst Enter: Das Speichern scheitert, die Warnung erscheint und die Leiste wird
    // höher. Direkt „Fertig“ träfe sonst ins Leere – der Knopf rückt beim Erscheinen
    // der Warnung nach oben; das ist schon heute so, siehe Bericht.)
    await page.keyboard.press('Enter'); await page.waitForTimeout(400);
    await page.click('#ed-confirm'); await page.waitForTimeout(700); // (Schutz vor Doppelklick: 0,5 s)
    const warnung = await page.isVisible('#ed-warnung');
    await page.click('#ed-plan'); await page.warteAufBlatt();
    const text2 = await page.evaluate(() => document.getElementById('blatt').textContent);
    pruefe('E Speichern scheitert (Speicher voll): Warnung im Editor – das Blatt zeigt trotzdem „Gemüsebeet“ (Stand im Editor)', warnung && text2.includes('Gemüsebeet') && !(await page.evaluate(() => localStorage.getItem('gruenriss:garten:g-probe').includes('Gemüsebeet'))));
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    messung('E Höhe der Werkzeugleiste in Ruhe mit „Plan ansehen“ (px)', leisteMit);
  });

  // =====================================================================
  await teil('Teil 3: Baustein nicht ladbar (nach einem Update)', {}, [G.probe], async (page) => {
    page.fehler.erlaubt = true;
    await page.route(/planblatt-probe-.*\.js$/, (r) => r.fulfill({ status: 404, body: 'weg' }));
    await page.goto(URL_APP); await page.waitForTimeout(1200);
    await page.click(page.listenAktion('Probegarten', 'garten__aktion--plan')); await page.waitForTimeout(800);
    const hinweis = await page.evaluate(() => document.getElementById('search-hint').innerText);
    pruefe('F Baustein nicht ladbar: kein halbes Blatt, der Hinweis sagt „bitte die Seite neu laden“', !(await page.blattOffen()) && /neu laden/.test(hinweis), hinweis);
    page.fehler = page.fehler.filter((f) => !/404|Failed to load resource|dynamically imported|planblatt-probe/.test(f)); // erwartete Meldungen des Browsers
  });

  // =====================================================================
  await teil('Teil 4: iPhone 13 hochkant und quer', { ...devices['iPhone 13'], deviceScaleFactor: 2 }, alleGaerten, async (page) => {
    await page.goto(URL_APP); await page.waitForTimeout(1200);
    const liste = await page.evaluate(() => ({ seite: document.documentElement.scrollWidth, fenster: innerWidth, rechts: Math.round(document.getElementById('gaerten').getBoundingClientRect().right), hoehen: [...document.querySelectorAll('.garten__aktion')].map((b) => Math.round(b.getBoundingClientRect().height)), breiten: [...document.querySelectorAll('.garten')][0] && [...[...document.querySelectorAll('.garten')][0].querySelectorAll('.garten__aktion')].map((b) => b.textContent.trim() + ':' + Math.round(b.getBoundingClientRect().width)) }));
    messung('L iPhone 13: Liste', liste);
    pruefe('L iPhone 13: Liste mit vier Aktionen passt in die Breite', liste.seite <= liste.fenster && liste.rechts <= liste.fenster);
    pruefe('L iPhone 13: jede Aktion bleibt einzeilig (höchstens 34 px hoch, wie am Desktop)', Math.max(...liste.hoehen) <= 34, liste.hoehen.join(','));
    await page.screenshot({ path: path.join(BILDER, 'liste-iphone13.png') });
    await page.tap(page.listenAktion('Probegarten', 'garten__aktion--plan')); await page.warteAufBlatt();
    const schrift = () => page.evaluate(() => {
      const t = [...document.querySelectorAll('#blatt text')].find((e) => e.textContent && e.getAttribute('font-family') && e.getAttribute('font-family').includes('Caveat') && e.querySelector('tspan'));
      const ts = t.querySelector('tspan'); const gr = parseFloat(ts.getAttribute('font-size'));
      const skala = document.getElementById('blatt').getScreenCTM().a;
      const blatt = document.getElementById('blatt').getBoundingClientRect();
      const vb = document.getElementById('blatt').viewBox.baseVal;
      return { schriftPx: Math.round(gr * skala * 10) / 10, blatt: [Math.round(blatt.width), Math.round(blatt.height)], genutzt: [Math.round(vb.width * skala), Math.round(vb.height * skala)], fenster: [innerWidth, innerHeight], rollt: document.getElementById('plan').scrollHeight > document.getElementById('plan').clientHeight };
    });
    const hoch = await schrift();
    messung('H iPhone 13 hochkant: Schrift der Etiketten auf dem Bildschirm (px), Blatt, Fenster', hoch);
    await page.screenshot({ path: path.join(BILDER, 'blatt-iphone13-hochkant.png') });
    await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(700);
    const quer = await schrift();
    messung('H iPhone 13 quer: Schrift der Etiketten (px), Blatt, Fenster', quer);
    await page.screenshot({ path: path.join(BILDER, 'blatt-iphone13-quer.png') });
    messung('H Quer genutzte Breite des Blatts / Breite des Fensters (px)', `${quer.genutzt[0]} von ${quer.fenster[0]}`);
  });

  // =====================================================================
  await teil('Teil 5: iPhone SE (320 px)', { ...devices['iPhone SE'], deviceScaleFactor: 2 }, [...alleGaerten, G.leer], async (page) => {
    await page.goto(URL_APP); await page.waitForTimeout(1200);
    const liste = await page.evaluate(() => ({ seite: document.documentElement.scrollWidth, fenster: innerWidth, rechts: Math.round(document.getElementById('gaerten').getBoundingClientRect().right), hoehen: [...document.querySelectorAll('.garten__aktion')].map((b) => Math.round(b.getBoundingClientRect().height)), breiten: [...[...document.querySelectorAll('.garten')][0].querySelectorAll('.garten__aktion')].map((b) => b.textContent.trim() + ':' + Math.round(b.getBoundingClientRect().width)) }));
    messung('L iPhone SE: Liste', liste);
    pruefe('L iPhone SE: Liste mit vier Aktionen passt in die Breite', liste.seite <= liste.fenster && liste.rechts <= liste.fenster);
    pruefe('L iPhone SE: jede Aktion bleibt einzeilig (höchstens 34 px hoch, wie am Desktop)', Math.max(...liste.hoehen) <= 34, liste.hoehen.join(','));
    await page.screenshot({ path: path.join(BILDER, 'liste-iphone-se.png') });
    // Leiste: leerer Garten (mit „Automatisch erfassen“) gegen Garten mit Objekten (mit „Plan ansehen“)
    await page.tap('.garten__oeffnen:has-text("Leerer Garten")'); await page.warteAufEditor();
    const leer = await page.evaluate(() => ({ hoehe: Math.round(document.getElementById('ed-toolbar').getBoundingClientRect().height), knoepfe: [...document.querySelectorAll('#ed-toolbar .toolbar__actions .btn')].filter((b) => !b.hidden).map((b) => b.textContent.trim()) }));
    await page.tap('#ed-close'); await page.waitForTimeout(600);
    await page.tap('#gaerten-knopf').catch(() => {}); await page.waitForTimeout(400);
    await page.tap('.garten__oeffnen:has-text("Probegarten")'); await page.warteAufEditor();
    const voll = await page.evaluate(() => ({ hoehe: Math.round(document.getElementById('ed-toolbar').getBoundingClientRect().height), knoepfe: [...document.querySelectorAll('#ed-toolbar .toolbar__actions .btn')].filter((b) => !b.hidden).map((b) => b.textContent.trim()) }));
    messung('E iPhone SE: Leiste in Ruhe – leerer Garten / Garten mit Objekten', { leer, voll });
    pruefe('E iPhone SE: Mit „Plan ansehen“ wird die Leiste nicht höher als mit „Automatisch erfassen“', voll.hoehe <= leer.hoehe && voll.knoepfe.includes('Plan ansehen'), `${leer.hoehe} px / ${voll.hoehe} px`);
    await page.screenshot({ path: path.join(BILDER, 'editor-iphone-se-knopf.png') });
  });

  // =====================================================================
  await teil('Teil 6: Zeichen der Handschrift', {}, [G.probe], async (page) => {
    await page.goto(URL_APP); await page.waitForTimeout(1000);
    await page.click(page.listenAktion('Probegarten', 'garten__aktion--plan')); await page.warteAufBlatt();
    const fehlt = await page.evaluate(async () => {
      await document.fonts.load('500 40px "Caveat Variable"', 'ÄÖÜäöüß„“–·×²⌀Ø€…’−°½');
      const c = document.createElement('canvas').getContext('2d');
      const breite = (schrift, z) => { c.font = schrift; return c.measureText(z).width; };
      const zeichen = [...'aäöüÄÖÜß„“‚‘–—·×²³⌀Ø€…’−°±½¼'];
      return zeichen.filter((z) => ['monospace', 'serif'].every((ersatz) => Math.abs(breite(`500 40px "Caveat Variable", ${ersatz}`, z) - breite(`500 40px ${ersatz}`, z)) < 0.01));
    });
    messung('S Zeichen, die „Caveat Variable“ nicht hat (Ersatzschrift springt ein)', fehlt.join(' ') || 'keine');
    pruefe('S Umlaute, ß, „…“, – und ² hat die Handschrift', !fehlt.some((z) => 'äöüÄÖÜß„“–²'.includes(z)), fehlt.join(' '));
  });

  await browser.close();
  const bestanden = ergebnisse.filter((e) => e.ok).length;
  console.log(`\nERGEBNIS: ${bestanden} von ${ergebnisse.length} Prüfungen bestanden`);
  server.kill();
  process.exit(bestanden === ergebnisse.length ? 0 : 1);
})();
