// Helfer der Bedienungs-Prüfung (Planansicht, Stufe D) – zweiter Durchgang.
// Nur lesen und bedienen: In ist3 wird nichts geändert. Bilder landen in
// ../bilder2, Protokolle in ../belege2 (beides im Prüf-Ordner).
//
// Kein Netz: Chromium bekommt dieselben Schalter wie tests/planansicht.test.cjs
// (jeder fremde Name wird nicht aufgelöst), und jede Anfrage an einen fremden
// Server wird zusätzlich im Browser abgebrochen und gezählt.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ADRESSE = process.env.PRUEF_ADRESSE || 'http://127.0.0.1:5326/';
const SEITE = new URL('tests/planansicht-seite.html', ADRESSE).href;
const SERVER = new URL(ADRESSE).host;
const HIER = path.join(__dirname, '..');
const BILDER = path.join(HIER, 'bilder2');
const BELEGE = path.join(HIER, 'belege2');
fs.mkdirSync(BILDER, { recursive: true });
fs.mkdirSync(BELEGE, { recursive: true });

const LAGEN = {
  se: { name: 'iPhone SE', w: 320, h: 568, finger: true },
  i13: { name: 'iPhone 13', w: 390, h: 844, finger: true },
  'se-quer': { name: 'iPhone SE quer', w: 568, h: 320, finger: true },
  'i13-quer': { name: 'iPhone 13 quer', w: 844, h: 390, finger: true },
  '800x500': { name: 'Fenster 800 × 500', w: 800, h: 500, finger: false },
  rechner: { name: 'Rechner 1280 × 800', w: 1280, h: 800, finger: false },
};

const warte = (ms) => new Promise((w) => setTimeout(w, ms));

async function starteBrowser() {
  return chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost', '--no-proxy-server'] });
}

// Eine frische Seite (eigener Kontext).
async function neueSeite(browser, kurz, { dunkel = false, dpr = 2, vorher = null, laden = true, init = null } = {}) {
  const L = typeof kurz === 'string' ? LAGEN[kurz] : kurz;
  const ctx = await browser.newContext({
    viewport: { width: L.w, height: L.h }, deviceScaleFactor: dpr, isMobile: !!L.finger, hasTouch: !!L.finger,
    locale: 'de-DE', colorScheme: dunkel ? 'dark' : 'light',
  });
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  page.L = L;
  page.fehler = [];
  page.fremd = [];
  page.anfragen = [];
  await ctx.route('**/*', (route) => {
    const u = new URL(route.request().url());
    page.anfragen.push(u.protocol + '//' + u.host);
    if (/^(https?|wss?):$/.test(u.protocol) && u.host !== SERVER) {
      page.fremd.push(route.request().url());
      return route.abort();
    }
    return route.continue();
  });
  page.on('pageerror', (e) => page.fehler.push('Seitenfehler: ' + e.message));
  page.on('console', (m) => {
    if ((m.type() === 'error' || m.type() === 'warning') && !/GL Driver Message|GPU stall/.test(m.text())) page.fehler.push(`Konsole (${m.type()}): ` + m.text().split('\n')[0].slice(0, 200));
  });
  page.on('dialog', async (d) => { page.fehler.push(`Browser-Fenster (${d.type()}): ${d.message()}`); try { await d.dismiss(); } catch { /* egal */ } });
  if (vorher) await vorher(page, ctx);
  if (laden) await ladeSeite(page);
  page.cdp = await ctx.newCDPSession(page);
  return page;
}

async function ladeSeite(page) {
  await page.goto(SEITE);
  await page.waitForFunction(() => document.documentElement.dataset.bereit === '1', null, { timeout: 30000 });
  const pakete = await page.evaluate(() => document.documentElement.dataset.pakete);
  if (pakete !== 'da') throw new Error('Pakete fehlen: ' + (await page.evaluate(() => document.getElementById('seite-meldung').textContent)));
}

const zustand = (page) => page.evaluate(() => window.planSeite.zustand());
const oeffne = (page, key, optionen = {}) => page.evaluate(([k, o]) => window.planSeite.oeffne(k, o), [key, optionen]);
const tippe = (page, x, y) => (page.L.finger ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));

async function kasten(page, sel) {
  return page.evaluate((s) => {
    const e = document.querySelector(s);
    if (!e || e.closest('[hidden]') || !e.getClientRects().length) return null;
    const r = e.getBoundingClientRect();
    return { l: Math.round(r.left * 10) / 10, o: Math.round(r.top * 10) / 10, r: Math.round(r.right * 10) / 10, u: Math.round(r.bottom * 10) / 10, b: Math.round(r.width), h: Math.round(r.height) };
  }, sel);
}
async function tippeAuf(page, sel) {
  const b = await page.locator(sel).boundingBox();
  if (!b) throw new Error('nicht zu sehen: ' + sel);
  await tippe(page, b.x + b.width / 2, b.y + b.height / 2);
}
// Echter Tipp auf „Plan ansehen“ in der Liste (so, wie es die Nutzerin tut)
async function tippePlanAnsehen(page, key) {
  const sel = `.garten__aktion--plan[data-garten="${key}"]`;
  await page.locator(sel).scrollIntoViewIfNeeded();
  await tippeAuf(page, sel);
  await page.waitForFunction(() => { const z = window.planSeite.zustand(); return z && z.zeichnungen > 0; }, null, { timeout: 30000 });
  await warte(150);
}
const punktVon = (page, key, id) => page.evaluate(([k, i]) => window.planSeite.punktVon(k, i), [key, id]);
async function tippeObjekt(page, key, id) {
  const p = await punktVon(page, key, id);
  if (!p) throw new Error(`kein Punkt: ${key}/${id}`);
  await tippe(page, p.x, p.y);
  await warte(250);
  return p;
}
async function foto(page, name) {
  await warte(150);
  const datei = path.join(BILDER, name + '.png');
  await page.screenshot({ path: datei });
  return datei;
}

// --- echte Finger über CDP ------------------------------------------------
async function zweiFinger(page, cx, cy, d0, d1, { schritte = 12, loslassen = true } = {}) {
  const punkte = (d) => [{ x: cx - d / 2, y: cy, id: 0 }, { x: cx + d / 2, y: cy, id: 1 }];
  await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: punkte(d0) });
  for (let i = 1; i <= schritte; i++) {
    await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: punkte(d0 + ((d1 - d0) * i) / schritte) });
    await warte(16);
  }
  if (!loslassen) return;
  await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await warte(350);
}

// Protokoll: jede Zeile auch auf die Konsole
function protokoll(datei) {
  const zeilen = [];
  const log = (...t) => { const z = t.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' '); zeilen.push(z); console.log(z); };
  log.speichere = () => fs.writeFileSync(path.join(BELEGE, datei), zeilen.join('\n') + '\n');
  return log;
}

// Welche Bedienelemente/Karten liegen über welchem Punkt? (für „verdeckt“)
const BEDIEN = ['.plan-zurueck', '.plan-umschalter', '.plan-legendeknopf', '.plan-einpassen', '.plan-hinweis__knopf', '.plan-zoom .plan-rund'];

module.exports = {
  ADRESSE, SEITE, SERVER, BILDER, BELEGE, LAGEN, BEDIEN, warte, starteBrowser, neueSeite, ladeSeite, zustand, oeffne, tippe, kasten, tippeAuf,
  tippePlanAnsehen, punktVon, tippeObjekt, foto, zweiFinger, protokoll,
};
