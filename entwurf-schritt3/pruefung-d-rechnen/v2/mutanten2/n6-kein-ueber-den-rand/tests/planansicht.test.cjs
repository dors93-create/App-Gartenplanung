// =========================================================================
// Browser-Test „Planansicht“ (Schritt 3: „Plan ansehen“)
// -------------------------------------------------------------------------
// Teil A – die Testseite tests/planansicht-seite.html (läuft schon vor dem
// Einbau in die App): eine Liste wie „Meine Gärten“ mit lauter erfundenen
// Gärten (tests/daten/plan-beispiele.mjs). Ein Tipp auf „Plan ansehen“ lädt
// den Baustein src/planansicht.js und öffnet das Blatt. Der Test bedient
// die Seite wie ein Mensch – mit dem Finger am Handy, mit der Maus am
// Rechner – und prüft, was der Bauplan in Abschnitt 6.3 verlangt:
//
//   A1  Öffnen: Das Blatt ist zu sehen und eingepasst, die Lage stimmt
//       (hochkant, quer, breit – auch 568 × 320 und 800 × 500 sind quer),
//       das Grundstück liegt frei von allen Bedienelementen und ist groß
//       genug (die längere Seite mindestens 45 % der kürzeren Fensterseite).
//   A2  Kopf: Name und Unterzeile nie gekürzt, Texte wie im Bauplan (5.5);
//       der Hinweis auf offene Vorschläge steht in einer eigenen Zeile unter
//       dem Titel; „…“ nur bei einem Namen, der länger ist als der ganze
//       Kopf.
//   A3  Steckbriefe (Haus und Garage aus dem Kataster, Baum aus dem
//       Höhenmodell, Nachbarbaum, Hecke, Rest-Rasen, noch offen); ein Tipp
//       daneben schließt; das gewählte Objekt liegt nicht unter der Karte.
//   A4  Zoomen mit zwei Fingern: Maßstab, neue Etiketten, Grenzen (es
//       federt zurück), die Bildmitte bleibt über dem Grundstück,
//       „Einpassen“.
//   A4b Ziehen nach dem Zoomen: kein Streifen ohne Plan, kein Ruckeln,
//       danach neue Etiketten.
//   A5  Rechner: Mausrad (der Punkt unter der Maus bleibt), + und −, Ziehen.
//   A6  Legende: nur, was vorkommt, nichts abgeschnitten; am Handy nie
//       zugleich mit dem Steckbrief; der Zoom-Hinweis liegt nie über einer
//       Karte; am Rechner von Anfang an offen; quer rollt sie.
//   A7  Schließen: Esc der Reihe nach, jeder Schließweg räumt seinen
//       Eintrag im Verlauf ab, der Verlauf wächst nicht, Wiederöffnen gleich
//       danach geht; Schutz vor dem Seitenzoom (soweit Chromium ihn prüfen
//       kann – den Seitenzoom selbst kann es nicht nachstellen, den prüft
//       die Vorschau am iPhone, D7).
//   A8  Drehen und Fenstergröße: neu eingepasst – außer man hat selbst
//       gezoomt.
//   A9  Knöpfe: groß genug, jeder mit Namen; mit offener Karte bleiben
//       „‹ Zurück“, Umschalter und Legende-Knopf antippbar.
//   A10 Dunkles System: Das Blatt bleibt hell.
//   A11 Sauber bleiben: keine Seitenfehler, keine fremden Anfragen, der
//       Speicher des Browsers und die Gärten bleiben unverändert (jeder Teil).
//   A12 Zeiten (Chromium, ungebremst).
//   A13 Zoom-Hinweis: einmal je Sitzung mit dem Finger, nie am Rechner.
//   A14 Schrift: Etiketten wirklich in „Caveat Variable“ bzw. „Geist
//       Variable“.
//   A15 Farbsehschwäche: Bildschirmfotos von Legende und Beispielgarten je
//       Stil mit nachgestellter Protanopie, Deuteranopie und Tritanopie (für
//       die Durchsicht mit der Nutzerin; geprüft wird das in
//       tests/planblatt.test.mjs, Z12).
//   A16 Etiketten mit Emoji: Auch nach den Maßen des Browsers (getBBox)
//       überdecken sich keine Etiketten, und alle bleiben im freien Bereich.
//
// Teil B – in der App (Liste „Meine Gärten“, Knopf im Editor) – kommt mit
// dem Einbau (Bauplan 7.2, Stufe E8) hier dazu.
//
// Fenstergrößen (Bauplan 5.3 und 6.3): iPhone SE 320 × 568 und iPhone 13
// 390 × 844 (hochkant), beide quer (568 × 320, 844 × 390), iPhone SE der
// 2./3. Generation quer (667 × 375), ein niedriges Fenster am Rechner
// (800 × 500) und der Rechner (1280 × 800). Die sechs Gärten der Prüfungen:
// Beispielgarten, leer, nur Gebäude, großer Hof, schmal, mit 4 offenen
// Vorschlägen.
//
// Der Test braucht kein Netz: Alle Gärten sind erfunden, Kataster und
// Luftbild kommen nicht vor; Anfragen an fremde Server blockiert der
// Browser (und der Test zählt sie). Ein Seitenfehler, eine Warnung auf der
// Konsole oder ein unerwartetes Browser-Fenster lässt ihn scheitern – auch
// wenn sonst alles stimmt.
//
// Voraussetzungen:
//  - Playwright mit Chromium (in den Claude-Sitzungen vorinstalliert; es
//    steht bewusst nicht in package.json).
//  - rough.js und die Handschrift Caveat. Bis zum Einbau stehen sie nicht in
//    package.json; nach jedem „npm ci“ sind sie wieder weg. Dann einmal im
//    Projektordner ausführen:
//      npm install --no-save roughjs@4.6.6 @fontsource-variable/caveat@5.3.1
//    Fehlen sie, sagt der Test das gleich am Anfang (tests/plan-pakete.mjs).
//  - Ein laufender Entwicklungsserver (Vite), z. B. npm run dev.
//
// Aufruf: node tests/planansicht.test.cjs http://127.0.0.1:5173/
// Nur einzelne Prüfungen:   … http://127.0.0.1:5173/ A1,A7
// Nur einzelne Teile:       … http://127.0.0.1:5173/ T2,T3b
// Bildschirmfotos (Pixeldichte 2) landen in tests/ausgabe/ (nicht im Git)
// – oder in dem Ordner, den die Umgebungsvariable PLAN_AUSGABE nennt.
// =========================================================================
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ADRESSE = process.argv[2] || 'http://127.0.0.1:5173/';
const SEITE = new URL('tests/planansicht-seite.html', ADRESSE).href;
const SERVER = new URL(ADRESSE).host; // nur dorthin darf die Seite fragen
const NUR = (process.argv[3] || '').split(',').map((s) => s.trim().toUpperCase()).filter(Boolean);
const AUSGABE = process.env.PLAN_AUSGABE || path.join(__dirname, 'ausgabe');
fs.mkdirSync(AUSGABE, { recursive: true });

const ergebnisse = [];
const pruefe = (name, ok, detail = '') => {
  ergebnisse.push({ name, ok: !!ok });
  console.log((ok ? 'OK    ' : 'FEHLER') + ' ' + name + (detail ? '  -> ' + String(detail).slice(0, 1500) : ''));
};
const messwerte = [];
const notiere = (text) => { messwerte.push(text); console.log('      ' + text); };
const warte = (ms) => new Promise((weiter) => setTimeout(weiter, ms));

// -------------------------------------------------------------------------
// Fenstergrößen und Lagen (Bauplan 5.3: breit, sonst quer, wenn breiter als
// hoch, sonst hochkant)
// -------------------------------------------------------------------------
const LAGEN = [
  { name: 'iPhone SE', kurz: 'se', w: 320, h: 568, finger: true, lage: 'hochkant' },
  { name: 'iPhone 13', kurz: 'i13', w: 390, h: 844, finger: true, lage: 'hochkant' },
  { name: 'iPhone 13 quer', kurz: 'i13-quer', w: 844, h: 390, finger: true, lage: 'quer' },
  { name: 'iPhone SE quer', kurz: 'se-quer', w: 568, h: 320, finger: true, lage: 'quer' },
  { name: 'iPhone SE (2./3. Generation) quer', kurz: 'se2-quer', w: 667, h: 375, finger: true, lage: 'quer' },
  { name: 'Fenster 800 × 500', kurz: '800x500', w: 800, h: 500, finger: false, lage: 'quer' },
  { name: 'Rechner', kurz: 'rechner', w: 1280, h: 800, finger: false, lage: 'breit' },
];
const lage = (kurz) => LAGEN.find((l) => l.kurz === kurz);

// -------------------------------------------------------------------------
// Sollwerte der sechs Gärten (Bauplan 5.5 und 6.1; die Zahlen des
// Beispielgartens stehen so im Bauplan, die übrigen sind die Zahlen der
// Flächenbilanz – tests/plandaten.test.mjs, P1, prüft, dass das Blatt genau
// sie nimmt)
// -------------------------------------------------------------------------
const SECHS = ['beispiel', 'leer', 'gebaeude', 'hof', 'schmal', 'vorschlaege'];
const LEGENDE_BEISPIEL = ['Haus', 'Garage', 'Überdachung', 'Gartenhaus', 'Gewächshaus', 'Stellplatz', 'Terrasse', 'Weg', 'Pool', 'Beet', 'Rasen', 'Baum', 'Nachbarbaum', 'Hecke', 'Zaun', 'noch offen', 'Grundstück (amtlich)'];
const SOLL = {
  beispiel: { name: 'Probeweg 5', unter: 'Bestandsplan · 836 m² · 17 % noch offen', legende: LEGENDE_BEISPIEL, fuss: ['Grundstück 836 m² (amtlich 838 m²) · geändert am 20.12.2026'], vorlesen: 'Bestandsplan Probeweg 5: 23 Objekte, 836 m²' },
  leer: { name: 'Probeweg 7', unter: 'Bestandsplan · 540 m² · noch leer', legende: ['noch offen', 'Grundstück (amtlich)'], fuss: ['Grundstück 540 m² · geändert am 18.12.2026'], vorlesen: 'Bestandsplan Probeweg 7: noch leer, 540 m²' },
  gebaeude: { name: 'Probeweg 9', unter: 'Bestandsplan · 650 m² · 78 % noch offen', legende: ['Haus', 'Carport', 'Gartenhaus', 'noch offen', 'Grundstück (amtlich)'], fuss: ['Grundstück 650 m² · geändert am 22.12.2026'], vorlesen: 'Bestandsplan Probeweg 9: 3 Objekte, 650 m²' },
  hof: { name: 'Hofweg 2', unter: 'Bestandsplan · 8.094 m²', legende: ['Haus', 'Garage', 'Gewächshaus', 'Stellplatz', 'Terrasse', 'Weg', 'Pool', 'Beet', 'Rasen', 'Baum', 'Nachbarbaum', 'Hecke', 'Zaun', 'Grundstück (amtlich)'], fuss: ['Grundstück 8.094 m² (amtlich 8.108 m²) · geändert am 15.12.2026'], vorlesen: 'Bestandsplan Hofweg 2: 37 Objekte, 8.094 m²' },
  schmal: { name: 'Probeweg 11', unter: 'Bestandsplan · 204 m² · 6 % noch offen', legende: ['Haus', 'Gartenhaus', 'Terrasse', 'Weg', 'Beet', 'Rasen', 'Baum', 'Hecke', 'Zaun', 'noch offen', 'Grundstück (amtlich)'], fuss: ['Grundstück 204 m² · geändert am 21.12.2026'], vorlesen: 'Bestandsplan Probeweg 11: 12 Objekte, 204 m²' },
  vorschlaege: { name: 'Probeweg 13', unter: 'Bestandsplan · 720 m² · 37 % noch offen', legende: ['Haus', 'Stellplatz', 'Terrasse', 'Rasen', 'Baum', 'noch offen', 'Grundstück (amtlich)'], fuss: ['Grundstück 720 m² · geändert am 23.12.2026'], vorlesen: 'Bestandsplan Probeweg 13: 5 Objekte, 720 m²', hinweis: '4 Vorschläge noch nicht geprüft – nicht im Plan.' },
};
// Unter 360 px Breite fehlt „Bestandsplan · “ (Bauplan 5.5)
const unterzeileFuer = (key, breite) => (breite < 360 ? SOLL[key].unter.replace(/^Bestandsplan · /, '') : SOLL[key].unter);
// Lange Namen für die Regel „„…“ nur, wenn der Name länger ist als der
// ganze Kopf“ (A2): Der erste passt am iPhone SE nur in eine eigene Zeile
// unter „‹ Zurück“, der zweite ist für jedes Handy zu lang, der dritte für
// jedes Fenster. Ob „…“ steht, entscheidet der Test je Fenster selbst: genau
// dann, wenn der Name breiter ist als der ganze Kopf.
const LANGE_NAMEN = [
  'Gartenhof am Lindenweg',
  'Schrebergarten Sonnenschein am Mühlenbach',
  'Kleingartenanlage „Sonnenschein“ am Mühlenbach, Parzelle 17 – Garten mit Obstwiese und Teich',
];
// Die Objekte des Beispielgartens, die der Test antippt
const HAUS = 'beispiel-1', GARAGE = 'beispiel-2', BAUM_HOEHE = 'beispiel-17', NACHBARBAUM = 'beispiel-18', HECKE = 'beispiel-20';
const ZOOM_HINWEIS = 'Mit zwei Fingern vergrößern';

// -------------------------------------------------------------------------
// Eine frische Seite (eigener Browser-Kontext) mit allem, was die
// Prüfungen brauchen
// -------------------------------------------------------------------------
async function neueSeite(browser, L, { dunkel = false, dpr = 2 } = {}) {
  const ctx = await browser.newContext({
    viewport: { width: L.w, height: L.h }, deviceScaleFactor: dpr, isMobile: L.finger, hasTouch: L.finger,
    locale: 'de-DE', colorScheme: dunkel ? 'dark' : 'light',
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000); // hängt ein Schritt, soll der Test nicht ewig warten
  page.L = L;
  // Fehler der Seite: jeder zählt am Ende des Teils als gescheiterte
  // Prüfung – auch eine Warnung (die Planansicht meldet damit, dass etwas
  // nicht gezeichnet werden konnte).
  page.fehler = [];
  page.fremd = [];
  page.on('pageerror', (e) => page.fehler.push('Seitenfehler: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') page.fehler.push(`Konsole (${m.type()}): ` + m.text().split('\n')[0].slice(0, 200)); });
  page.on('dialog', async (d) => { page.fehler.push(`Unerwartetes Browser-Fenster (${d.type()}): ${d.message()}`); try { await d.dismiss(); } catch { /* Seite schon zu */ } });
  // Jede Anfrage an einen anderen Server als den Entwicklungsserver zählt
  // (der Browser blockiert sie ohnehin, siehe chromium.launch unten)
  page.on('request', (r) => { const u = new URL(r.url()); if (/^(https?|wss?):$/.test(u.protocol) && u.host !== SERVER) page.fremd.push(r.url()); });
  await ladeSeite(page);
  page.cdp = await ctx.newCDPSession(page);
  return page;
}

// Die Testseite (neu) laden und warten, bis sie bereit ist.
async function ladeSeite(page) {
  await page.goto(SEITE);
  await page.waitForFunction(() => document.documentElement.dataset.bereit === '1', null, { timeout: 30000 });
  const pakete = await page.evaluate(() => document.documentElement.dataset.pakete);
  if (pakete !== 'da') {
    const meldung = await page.evaluate(() => document.getElementById('seite-meldung').textContent);
    throw new Error('Die Testseite meldet: ' + meldung);
  }
}

// --- Kleine Helfer im Browser -------------------------------------------
const zustand = (page) => page.evaluate(() => window.planSeite.zustand());
// Wie ein Tipp auf „Plan ansehen“; Rückgabe: Meldung oder null
const oeffne = (page, key, optionen = {}) => page.evaluate(([k, o]) => window.planSeite.oeffne(k, o), [key, optionen]);
// Einen Garten unter einem anderen Namen öffnen (lange Namen, A2)
const oeffneMitNamen = (page, key, name) => page.evaluate(async ([k, n]) => {
  const g = window.planSeite.garten(k);
  const r = await window.planSeite.baustein().oeffnePlan({ ...g, name: n }, { quelle: 'liste', beimWeiterPlanen: () => {} });
  return r && r.fehler ? r.fehler : null;
}, [key, name]);
const istOffen = (page) => page.evaluate(() => document.getElementById('plan').open);
// Am Handy tippen, am Rechner klicken
const tippe = (page, x, y) => (page.L.finger ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
async function tippeAuf(page, sel) {
  const b = await page.locator(sel).boundingBox();
  if (!b) throw new Error('nicht zu sehen: ' + sel);
  await tippe(page, b.x + b.width / 2, b.y + b.height / 2);
}
// Ein Punkt, an dem ein Tipp genau dieses Objekt trifft (im freien Bereich,
// nicht unter einer Karte) – oder null
const punktVon = (page, key, id) => page.evaluate(([k, i]) => window.planSeite.punktVon(k, i), [key, id]);
async function tippeObjekt(page, key, id) {
  const p = await punktVon(page, key, id);
  if (!p) throw new Error(`kein Punkt zum Antippen: ${key} / ${id}`);
  await tippe(page, p.x, p.y);
  await warte(250);
}
// Irgendein Objekt antippen, das gerade zu sehen ist (nicht unter einer
// Karte); Rückgabe: seine Kennung
async function tippeSichtbaresObjekt(page, key) {
  const ids = await page.evaluate((k) => window.planSeite.garten(k).objekte.map((o) => o.id), key);
  for (const id of ids) {
    const p = await punktVon(page, key, id);
    if (p) { await tippe(page, p.x, p.y); await warte(250); return id; }
  }
  throw new Error(`kein Objekt von ${key} zu sehen`);
}
async function setzeStil(page, stil) {
  if ((await zustand(page)).stil === stil) return;
  await tippeAuf(page, `.plan-umschalter [data-stil="${stil}"]`);
  await warte(250);
}
// Esc an das Blatt (wie eine Tastatur)
async function esc(page) { await page.keyboard.press('Escape'); await warte(220); }
// Zustand der Karten, wie man sie sieht (nicht nur, was der Baustein meint)
const karten = (page) => page.evaluate(() => {
  const sb = document.querySelector('.plan-steckbrief'), lg = document.querySelector('.plan-legende');
  const zu = (e) => !e || e.hidden || !e.getClientRects().length;
  return { offen: document.getElementById('plan').open, steckbrief: !zu(sb), legende: !zu(lg), eintrag: !!(history.state && history.state.gruenrissPlan) };
});
const kurzZustand = (k) => (k.offen ? (k.steckbrief ? 'S' : '-') + (k.legende ? 'L' : '-') : 'zu');
async function foto(page, name) {
  await warte(150);
  await page.screenshot({ path: path.join(AUSGABE, `planansicht-${name}.png`) });
}

// Zwei Finger: von Abstand d0 auf d1 um (cx, cy); loslassen = false lässt
// die Finger liegen (für einen Blick mitten in die Geste)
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
async function fingerHoch(page) {
  await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await warte(350);
}
// Ein Finger zieht um (dx, dy) – in Schritten von 16 ms, mit v px/s (der
// Finger läuft nach der Uhr, wie ein echter)
async function ziehe(page, x0, y0, dx, dy, v = 800, { messen = false } = {}) {
  const strecke = Math.hypot(dx, dy);
  await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0, id: 1 }] });
  if (messen) await page.evaluate(MESSUNG_START);
  const t0 = Date.now();
  for (;;) {
    const anteil = Math.min(1, (v * (Date.now() - t0)) / 1000 / strecke);
    await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + dx * anteil, y: y0 + dy * anteil, id: 1 }] });
    if (anteil >= 1) break;
    await warte(16);
  }
  const m = messen ? await page.evaluate(MESSUNG_ENDE) : null;
  await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await warte(400);
  return m;
}
// Mit der Maus ziehen (am Rechner)
async function mausZieht(page, x0, y0, dx, dy, schritte = 10) {
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  for (let i = 1; i <= schritte; i++) { await page.mouse.move(x0 + (dx * i) / schritte, y0 + (dy * i) / schritte); await warte(16); }
  await page.mouse.up();
  await warte(300);
}

// Während eines Zugs je gemaltem Bild messen: der breiteste Streifen der
// Planfläche, den das Plan-Bild nicht deckt, und die längste Pause zwischen
// zwei Bildern (A4b)
const MESSUNG_START = () => {
  const flaeche = document.querySelector('.plan-flaeche').getBoundingClientRect();
  const m = { laeuft: true, bilder: [], zeichnungen0: window.planSeite.zustand().zeichnungen };
  window.__messung = m;
  const schritt = (t) => {
    if (!m.laeuft) return;
    const svg = document.querySelector('.plan-plan svg');
    const r = svg ? svg.getBoundingClientRect() : { left: 1e9, right: -1e9, top: 1e9, bottom: -1e9 };
    const frei = Math.max(0, r.left - flaeche.left, flaeche.right - r.right, r.top - flaeche.top, flaeche.bottom - r.bottom);
    m.bilder.push({ t, frei });
    requestAnimationFrame(schritt);
  };
  requestAnimationFrame(schritt);
};
const MESSUNG_ENDE = () => {
  const m = window.__messung;
  m.laeuft = false;
  let pause = 0;
  for (let i = 1; i < m.bilder.length; i++) pause = Math.max(pause, m.bilder[i].t - m.bilder[i - 1].t);
  return {
    bilder: m.bilder.length,
    frei: Math.round(Math.max(0, ...m.bilder.map((b) => b.frei))),
    pause: Math.round(pause),
    imZug: window.planSeite.zustand().zeichnungen - m.zeichnungen0,
  };
};

// -------------------------------------------------------------------------
// Messungen im Browser
// -------------------------------------------------------------------------

// A1: Ist das Blatt zu sehen? Liegt das Grundstück – oder liegt eine seiner
// Seitenlängen, ein Etikett – unter einem Bedienelement oder außerhalb des
// Fensters? Die Texte werden so vermessen, wie der Browser sie malt.
const vermesseBlatt = (page) => page.evaluate(() => {
  const z = window.planSeite.zustand();
  const dialog = document.getElementById('plan');
  const fl = document.querySelector('.plan-flaeche').getBoundingClientRect();
  const q = (s) => document.querySelector(s);
  const zuSehen = (e) => !!e && !e.closest('[hidden]') && e.getClientRects().length > 0;
  const kasten = (r) => ({ l: r.left - fl.left, o: r.top - fl.top, r: r.right - fl.left, u: r.bottom - fl.top });
  // Bei Text zählt nur der Text selbst, nicht der leere Rest seiner Zeile.
  const textKasten = (e) => {
    const bereich = document.createRange();
    bereich.selectNodeContents(e);
    const a = bereich.getBoundingClientRect(), b = e.getBoundingClientRect();
    return kasten({ left: Math.max(a.left, b.left), right: Math.min(a.right, b.right), top: Math.max(a.top, b.top), bottom: Math.min(a.bottom, b.bottom) });
  };
  const bedien = [];
  const nimm = (name, e, nurText = false) => { if (zuSehen(e)) bedien.push({ name, k: nurText ? textKasten(e) : kasten(e.getBoundingClientRect()) }); };
  nimm('„‹ Zurück“', q('.plan-zurueck'));
  nimm('Name', q('.plan-titel__name'), true);
  nimm('Unterzeile', q('.plan-titel__unterzeile'), true);
  nimm('Hinweis-Karte', q('.plan-hinweis'));
  nimm('Umschalter', q('.plan-umschalter'));
  nimm('Legende-Knopf', q('.plan-legendeknopf'));
  nimm('Nordpfeil und Maßstab', q('.plan-randinfo'));
  for (const b of document.querySelectorAll('.plan-zoom button')) nimm('„' + (b.getAttribute('aria-label') || b.textContent) + '“', b);
  if (z.lage === 'breit') nimm('Legende (Spalte)', q('.plan-legende'));
  const g = z.grundstueckPx;
  const plan = [{ name: 'Grundstück', k: { l: g.x1, o: g.y1, r: g.x2, u: g.y2 } }];
  for (const t of document.querySelectorAll('.plan-plan svg .pb-schrift text')) plan.push({ name: '„' + t.textContent + '“', k: kasten(t.getBoundingClientRect()) });
  const ueber = (a, b) => a.l < b.r && b.l < a.r && a.o < b.u && b.o < a.u;
  const verdeckt = [];
  for (const p of plan) for (const b of bedien) if (ueber(p.k, b.k)) verdeckt.push(`${p.name} unter ${b.name}`);
  const raus = plan.filter((p) => p.k.l < 0 || p.k.o < 0 || p.k.r > z.breite || p.k.u > z.hoehe).map((p) => p.name);
  const r = dialog.getBoundingClientRect();
  const leer = q('.plan-leer');
  const leerK = zuSehen(leer) ? leer.getBoundingClientRect() : null;
  const f = z.frei;
  return {
    z, verdeckt, raus, texte: plan.length - 1,
    sichtbar: dialog.open && !dialog.hidden && Math.round(r.width) === innerWidth && Math.round(r.height) === innerHeight && !!q('.plan-plan svg .pb-grundstueck'),
    lageKlassen: ['hochkant', 'quer', 'breit'].filter((l) => dialog.classList.contains('lage-' + l)),
    // die Karte im leeren Garten: Text und Abstand ihrer Mitte zur Mitte des freien Bereichs
    leer: leerK ? {
      text: leer.innerText.replace(/\s+/g, ' ').trim(),
      dx: Math.round(leerK.left + leerK.width / 2 - fl.left - (f.links + z.breite - f.rechts) / 2),
      dy: Math.round(leerK.top + leerK.height / 2 - fl.top - (f.oben + z.hoehe - f.unten) / 2),
    } : null,
    // die Legende (auch wenn sie zu ist, steht ihr Inhalt schon da)
    legende: [...document.querySelectorAll('.plan-legende__liste li')].map((li) => li.textContent.trim()),
    legendenSymbole: document.querySelectorAll('.plan-legende__liste li .plan-legende__symbol svg').length,
    legendenFuss: [...document.querySelectorAll('.plan-legende__fuss p')].map((p) => p.textContent),
  };
});
const eingepasst = (z) => !z.selbstVerschoben && z.ansicht.s === z.fit.s && z.ansicht.ox === z.fit.ox && z.ansicht.oy === z.fit.oy;

// A1: Wo liegen Kopf, Fuß, Nordpfeil und Maßstab, „Einpassen“, + und −, die
// Legende? (Lagen wie im Bauplan 5.3)
const aufbau = (page) => page.evaluate(() => {
  const k = (s) => {
    const e = document.querySelector(s);
    if (!e || e.closest('[hidden]') || !e.getClientRects().length) return null;
    const r = e.getBoundingClientRect();
    return { l: r.left, o: r.top, r: r.right, u: r.bottom };
  };
  return {
    W: innerWidth, H: innerHeight, kopf: k('.plan-kopf'), umschalter: k('.plan-umschalter'), legendeKnopf: k('.plan-legendeknopf'),
    randinfo: k('.plan-randinfo'), legende: k('.plan-legende'), einpassen: k('.plan-einpassen'),
    plus: k('.plan-zoom [aria-label="Vergrößern"]'), minus: k('.plan-zoom [aria-label="Verkleinern"]'),
  };
});
function abweichungenVon53(a, lage) {
  const f = [];
  const soll = (ok, text) => { if (!ok) f.push(text); };
  const { W, H } = a;
  if (lage === 'hochkant') {
    // Kopf oben; Fuß im Daumenbereich (links Umschalter, rechts Legende);
    // darüber links Nordpfeil und Maßstab, rechts „Einpassen“
    soll(a.kopf && a.kopf.o < 0.12 * H, 'Kopf nicht oben');
    soll(a.umschalter && a.umschalter.u > H - 70 && a.umschalter.l < W / 3, 'Umschalter nicht unten links');
    soll(a.legendeKnopf && a.legendeKnopf.u > H - 70 && a.legendeKnopf.r > (2 * W) / 3, 'Legende-Knopf nicht unten rechts');
    soll(a.randinfo && a.umschalter && a.randinfo.l < W / 2 && a.randinfo.u <= a.umschalter.o + 0.5, 'Nordpfeil und Maßstab nicht links über dem Fuß');
    soll(!a.einpassen || (a.legendeKnopf && a.einpassen.r > (2 * W) / 3 && a.einpassen.u <= a.legendeKnopf.o + 0.5), '„Einpassen“ nicht rechts über dem Fuß');
    soll(!a.plus && !a.minus, '+ und − am Handy');
  } else if (lage === 'quer') {
    // links eine Spalte mit Kopf und Umschalter; rechts Legende-Knopf,
    // Maßstab und „Einpassen“; der Plan nutzt die ganze Höhe
    soll(a.kopf && a.kopf.l < 0.05 * W && a.kopf.r < 0.45 * W && a.kopf.o < 0.12 * H, 'Kopf nicht in der linken Spalte oben');
    soll(a.umschalter && a.umschalter.l < 0.05 * W && a.umschalter.r < 0.45 * W && a.umschalter.u > H - 70, 'Umschalter nicht in der linken Spalte unten');
    soll(a.legendeKnopf && a.legendeKnopf.r > 0.95 * W && a.legendeKnopf.u > H - 70, 'Legende-Knopf nicht rechts unten');
    soll(a.randinfo && a.randinfo.r > 0.95 * W && a.randinfo.o < 0.12 * H, 'Nordpfeil und Maßstab nicht rechts oben');
    soll(!a.einpassen || (a.legendeKnopf && a.einpassen.r > 0.95 * W && a.einpassen.u <= a.legendeKnopf.o + 0.5), '„Einpassen“ nicht rechts über dem Legende-Knopf');
    soll(!a.plus && !a.minus, '+ und − quer');
  } else {
    // Kopf und Umschalter oben, Legende von Anfang an als Spalte rechts,
    // + und − unten rechts
    soll(a.kopf && a.kopf.l < 0.05 * W && a.kopf.o < 0.1 * H, 'Kopf nicht links oben');
    soll(a.umschalter && a.umschalter.o < 0.1 * H, 'Umschalter nicht oben');
    soll(a.legende && a.legende.l > 0.6 * W && a.legende.r > 0.95 * W, 'Legende nicht als Spalte rechts');
    soll(a.plus && a.minus && a.plus.u > H - 70 && a.minus.u > H - 70 && Math.min(a.plus.l, a.minus.l) > 0.75 * W, '+ und − nicht unten rechts');
    soll(a.randinfo && a.randinfo.u > H - 70 && a.randinfo.l < 0.05 * W, 'Nordpfeil und Maßstab nicht unten links');
  }
  return f;
}

// A2: der Kopf – Texte, ob etwas gekürzt ist, wie breit der Name wäre und
// wie breit der ganze Kopf ist, der Hinweis auf offene Vorschläge
const kopfVermessen = (page) => page.evaluate(() => {
  const q = (s) => document.querySelector(s);
  const name = q('.plan-titel__name'), unter = q('.plan-titel__unterzeile'), kopf = q('.plan-kopf'), titel = q('.plan-titel'), h = q('.plan-hinweis');
  const t = titel.getBoundingClientRect();
  const hk = h.hidden ? null : h.getBoundingClientRect();
  const knopf = q('.plan-hinweis__knopf');
  return {
    name: name.textContent, unter: unter.textContent,
    nameGekuerzt: name.scrollWidth > name.clientWidth, unterGekuerzt: unter.scrollWidth > unter.clientWidth,
    nameBreite: name.scrollWidth, nameSicht: name.clientWidth, kopfInnen: kopf.clientWidth,
    eigeneZeile: kopf.classList.contains('plan-kopf--lang'), auslassung: getComputedStyle(name).textOverflow,
    hinweis: hk ? {
      text: q('.plan-hinweis__text').textContent,
      pruefen: !knopf.hidden && knopf.getClientRects().length ? knopf.textContent : false,
      unterTitel: hk.top >= t.bottom - 0.5, breite: Math.round(hk.width),
    } : null,
  };
});

// A9: alle Knöpfe auf dem Blatt, die zu sehen sind – Größe und Name
const knoepfe = (page) => page.evaluate(() => [...document.querySelectorAll('#plan button')]
  .filter((b) => !b.closest('[hidden]') && b.getClientRects().length)
  .map((b) => {
    const r = b.getBoundingClientRect();
    return { name: (b.getAttribute('aria-label') || b.textContent || '').replace(/\s+/g, ' ').trim(), b: r.width, h: r.height, umschalter: !!b.closest('.plan-umschalter') };
  }));
const zuKleineKnoepfe = (liste) => liste
  .filter((k) => !k.name || (k.umschalter ? k.b < 38 || k.h < 38 : k.b < 44 || k.h < 44))
  .map((k) => `${k.name || '(ohne Namen)'} ${Math.round(k.b)} × ${Math.round(k.h)} px`);
// A9: Lassen sich „‹ Zurück“, Skizze, Sauber und der Legende-Knopf antippen
// (liegt in ihrer Mitte wirklich der Knopf)?
const WICHTIG = { '„‹ Zurück“': '.plan-zurueck', Skizze: '.plan-umschalter [data-stil="skizze"]', Sauber: '.plan-umschalter [data-stil="sauber"]', 'Legende-Knopf': '.plan-legendeknopf' };
const verdeckteKnoepfe = (page) => page.evaluate((wichtig) => {
  const zu = [];
  for (const [name, sel] of Object.entries(wichtig)) {
    const e = document.querySelector(sel);
    if (!e || !e.getClientRects().length) { zu.push(name + ' fehlt'); continue; }
    const b = e.getBoundingClientRect();
    const oben = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
    if (!oben || !(oben === e || e.contains(oben))) zu.push(name + ' verdeckt' + (oben ? ' von ' + (oben.className && oben.className.baseVal === undefined ? oben.className : oben.tagName) : ''));
  }
  return zu;
}, WICHTIG);

// A3: der Steckbrief, wie er dasteht: Titel, Typ, Zeilen [Bezeichnung, Wert]
// (ein Satz als ["", Satz]), dazu das Symbol
const steckbrief = (page) => page.evaluate(() => {
  const sb = document.querySelector('.plan-steckbrief');
  if (sb.hidden || !sb.getClientRects().length) return null;
  const zeilen = [];
  let dt = null;
  for (const e of sb.querySelector('.plan-steckbrief__angaben').children) {
    if (e.tagName === 'DT') dt = e.textContent;
    else if (e.classList.contains('plan-steckbrief__satz')) zeilen.push(['', e.textContent]);
    else { zeilen.push([dt, e.textContent]); dt = null; }
  }
  const typ = sb.querySelector('.plan-steckbrief__typ');
  const symbol = sb.querySelector('.plan-steckbrief__symbol svg');
  return { titel: sb.querySelector('.plan-steckbrief__titel').textContent, typ: typ.hidden ? '' : typ.textContent, zeilen, symbol: symbol ? symbol.getAttribute('data-typ') : null };
});
// A3: Liegt das gewählte Objekt (sein umgebendes Rechteck auf dem
// Bildschirm) unter der Karte des Steckbriefs?
const objektUnterKarte = (page, key, id) => page.evaluate(async ([k, i]) => {
  const pd = await import('/src/plandaten.js');
  const plan = pd.planAusGarten(window.planSeite.garten(k));
  const o = plan.objekte.find((x) => x.id === i);
  const { s, ox, oy } = window.planSeite.zustand().ansicht;
  const fl = document.querySelector('.plan-flaeche').getBoundingClientRect();
  const b = { l: fl.left + ox + o.umriss.x1 * s, r: fl.left + ox + o.umriss.x2 * s, o: fl.top + oy - o.umriss.y2 * s, u: fl.top + oy - o.umriss.y1 * s };
  const c = document.querySelector('.plan-steckbrief').getBoundingClientRect();
  return { unter: b.l < c.right && c.left < b.r && b.o < c.bottom && c.top < b.u, objekt: b, karte: { l: c.left, r: c.right, o: c.top, u: c.bottom } };
}, [key, id]);
// A3: ein Punkt im freien Bereich, an dem nichts liegt (auch nicht 4 px
// daneben) und keine Karte – für den „Tipp daneben“
const leererPunkt = (page, key) => page.evaluate(async (k) => {
  const pd = await import('/src/plandaten.js');
  const plan = pd.planAusGarten(window.planSeite.garten(k));
  const z = window.planSeite.zustand(), f = z.frei, { s, ox, oy } = z.ansicht;
  const fl = document.querySelector('.plan-flaeche').getBoundingClientRect();
  const nichts = (x, y) => !pd.objektBei(plan, [(x - ox) / s, (oy - y) / s], s);
  for (let y = f.oben + 8; y < z.hoehe - f.unten - 8; y += 5) {
    for (let x = f.links + 8; x < z.breite - f.rechts - 8; x += 5) {
      if (![[0, 0], [-4, 0], [4, 0], [0, -4], [0, 4]].every(([dx, dy]) => nichts(x + dx, y + dy))) continue;
      const e = document.elementFromPoint(fl.left + x, fl.top + y);
      if (e && e.closest('.plan-flaeche')) return { x: fl.left + x, y: fl.top + y };
    }
  }
  return null;
}, key);

// A4: Liegt die Mitte des freien Bereichs (die Bildmitte) über dem
// Grundstück? Rückgabe: drin, Abstand zum Rand des Grundstücks (m), Mitte
const mitteUeberGrundstueck = (page, key) => page.evaluate(async (k) => {
  const pd = await import('/src/plandaten.js');
  const plan = pd.planAusGarten(window.planSeite.garten(k));
  const z = window.planSeite.zustand(), f = z.frei, { s, ox, oy } = z.ansicht;
  const p = [((f.links + z.breite - f.rechts) / 2 - ox) / s, (oy - (f.oben + z.hoehe - f.unten) / 2) / s];
  let drin = false, abstand = Infinity;
  for (const vieleck of plan.grundstueck) {
    for (const ring of vieleck) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i], [xj, yj] = ring[j];
        if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) drin = !drin;
        const dx = xj - xi, dy = yj - yi, l2 = dx * dx + dy * dy;
        const t = l2 ? Math.max(0, Math.min(1, ((p[0] - xi) * dx + (p[1] - yi) * dy) / l2)) : 0;
        abstand = Math.min(abstand, Math.hypot(p[0] - (xi + t * dx), p[1] - (yi + t * dy)));
      }
    }
  }
  return { drin, abstand: Math.round(abstand * 100) / 100, mitte: p.map((w) => Math.round(w * 100) / 100) };
}, key);
const mitteInMetern = (z) => {
  const f = z.frei;
  return [((f.links + z.breite - f.rechts) / 2 - z.ansicht.ox) / z.ansicht.s, (z.ansicht.oy - (f.oben + z.hoehe - f.unten) / 2) / z.ansicht.s];
};

// A6/A13: der Zoom-Hinweis – zu sehen? sein Text; liegt er über einer
// Karte oder einem Bedienelement? steht er im freien Bereich?
const zoomHinweis = (page) => page.evaluate(() => {
  const m = document.querySelector('.plan-meldung');
  if (m.hidden || !m.getClientRects().length) return { sichtbar: false };
  const r = m.getBoundingClientRect();
  const ueber = (e) => { const k = e.getBoundingClientRect(); return r.left < k.right && k.left < r.right && r.top < k.bottom && k.top < r.bottom; };
  const zuSehen = (e) => !e.closest('[hidden]') && e.getClientRects().length > 0;
  const karten = [...document.querySelectorAll('.plan-karte, .plan-leer')].filter(zuSehen).filter(ueber).map((e) => e.className);
  const knoepfe = [...document.querySelectorAll('#plan button, .plan-randinfo')].filter(zuSehen).filter(ueber).map((e) => (e.getAttribute('aria-label') || e.textContent || e.className).trim());
  const z = window.planSeite.zustand(), f = z.frei;
  return { sichtbar: true, text: m.textContent, karten, knoepfe, imFreien: r.left >= f.links - 0.5 && r.right <= z.breite - f.rechts + 0.5 && r.top >= f.oben - 0.5 && r.bottom <= z.hoehe - f.unten + 0.5 };
});

// A6: die Legende, wie sie dasteht
const legendeVermessen = (page) => page.evaluate(() => {
  const lg = document.querySelector('.plan-legende');
  const k = lg.getBoundingClientRect();
  const st = getComputedStyle(lg);
  return {
    eintraege: [...lg.querySelectorAll('.plan-legende__liste li')].map((li) => li.textContent.trim()),
    // abgeschnitten: breiter als sein Platz oder über den Rand der Karte
    abgeschnitten: [...lg.querySelectorAll('.plan-legende__text')].filter((e) => {
      const r = e.getBoundingClientRect();
      return e.scrollWidth > e.clientWidth || r.right > k.right || r.left < k.left;
    }).map((e) => e.textContent),
    fuss: [...lg.querySelectorAll('.plan-legende__fuss p')].map((p) => p.textContent),
    rollt: lg.scrollHeight > lg.clientHeight + 1, overflowY: st.overflowY, touchAction: st.touchAction, scrollTop: lg.scrollTop,
    // ein Punkt auf der Liste (zum Rollen)
    punkt: { x: Math.round(k.left + k.width / 2), y: Math.round(k.top + Math.min(k.height * 0.6, k.height - 30)) },
  };
});

// A16: alle Texte auf dem Plan (Etiketten und Seitenlängen) mit den Maßen
// des Browsers: getBBox, mit Drehung (getScreenCTM) als Viereck. Überdecken
// sich zwei? Ragt eins aus dem freien Bereich (dem Rahmen der Etiketten)?
const etikettenImBrowser = (page) => page.evaluate(() => {
  const z = window.planSeite.zustand();
  const svg = document.querySelector('.plan-plan svg');
  const fl = document.querySelector('.plan-flaeche').getBoundingClientRect();
  const vierecke = [...svg.querySelectorAll('.pb-schrift text')].map((t) => {
    const b = t.getBBox(), m = t.getScreenCTM();
    const p = (x, y) => { const q = new DOMPoint(x, y).matrixTransform(m); return [q.x - fl.left, q.y - fl.top]; };
    return { text: t.textContent, ecken: [p(b.x, b.y), p(b.x + b.width, b.y), p(b.x + b.width, b.y + b.height), p(b.x, b.y + b.height)] };
  });
  // Trennende Achse: Zwei konvexe Vierecke überdecken sich genau dann, wenn
  // es keine Achse gibt, auf der ihre Schatten getrennt liegen.
  const achsen = (e) => e.map((a, i) => { const b = e[(i + 1) % 4]; return [-(b[1] - a[1]), b[0] - a[0]]; });
  const schatten = (e, ax) => { const w = e.map((p) => p[0] * ax[0] + p[1] * ax[1]); return [Math.min(...w), Math.max(...w)]; };
  const ueber = (a, b) => [...achsen(a), ...achsen(b)].every((ax) => {
    const l = Math.hypot(ax[0], ax[1]) || 1, n = [ax[0] / l, ax[1] / l];
    const [a1, a2] = schatten(a, n), [b1, b2] = schatten(b, n);
    return a2 > b1 + 0.01 && b2 > a1 + 0.01; // 0,01 px: nur Rechen-Rauschen
  });
  const paare = [];
  for (let i = 0; i < vierecke.length; i++) {
    for (let j = i + 1; j < vierecke.length; j++) if (ueber(vierecke[i].ecken, vierecke[j].ecken)) paare.push(`„${vierecke[i].text}“ / „${vierecke[j].text}“`);
  }
  const f = z.frei, raus = [];
  for (const v of vierecke) {
    if (v.ecken.some(([x, y]) => x < f.links - 0.01 || x > z.breite - f.rechts + 0.01 || y < f.oben - 0.01 || y > z.hoehe - f.unten + 0.01)) raus.push(v.text);
  }
  return { anzahl: vierecke.length, texte: vierecke.map((v) => v.text), paare, raus };
});

// A12: vom Tipp auf „Plan ansehen“ bis das fertige Blatt gemalt ist (zwei
// Bilder nach der ersten Zeichnung) – im Browser gemessen
const OEFFNEN_MESSEN = async (key) => {
  const knopf = document.querySelector(`.garten__aktion--plan[data-garten="${key}"]`);
  const t0 = performance.now();
  knopf.click();
  await new Promise((fertig) => {
    const schau = () => {
      const z = window.planSeite.zustand();
      if (z && z.zeichnungen > 0) requestAnimationFrame(() => requestAnimationFrame(fertig));
      else requestAnimationFrame(schau);
    };
    requestAnimationFrame(schau);
  });
  return Math.round(performance.now() - t0);
};

// A11: Speicher des Browsers und die Gärten der Testseite (sie dürfen sich
// durch das Ansehen nicht ändern)
const speicherStand = (page) => page.evaluate((keys) => ({
  local: JSON.stringify(Object.entries(localStorage)),
  session: JSON.stringify(Object.entries(sessionStorage)),
  gaerten: keys.map((k) => JSON.stringify(window.planSeite.garten(k))),
}), [...SECHS, 'beispiel-emoji']);

// =========================================================================
// Teil 1 – je Fenstergröße: Öffnen, Kopf, Knöpfe, Karten, Emoji
// (A1, A2, A6, A9, A13, A16; dazu A3: das gewählte Objekt rückt neben die
// Karte)
// =========================================================================
const emojiGesetzt = { skizze: [], sauber: [] }; // wo das Emoji-Etikett steht (A16)
async function teilBlatt(page) {
  const L = page.L;
  const f1 = { sicht: [], aufbau: [], frei: [], leer: [] }, f2 = [], f6 = [], f9 = [];
  let kleinster = { anteil: Infinity, wo: '' };
  let hinweisGeprueft = 0;
  let zoomErst = null, zoomDanach = null;
  for (const key of SECHS) {
    const meldung = await oeffne(page, key);
    if (meldung) { f1.sicht.push(`${key}: Meldung „${meldung}“ statt Blatt`); continue; }
    // A13: der Zoom-Hinweis gleich nach dem ersten Öffnen dieser Sitzung
    // (Beispielgarten) und nach dem dritten (nur Gebäude)
    if (key === 'beispiel') zoomErst = await zoomHinweis(page);
    if (key === 'gebaeude') zoomDanach = await zoomHinweis(page);
    for (const stil of ['skizze', 'sauber']) {
      await setzeStil(page, stil);
      const wo = `${key} (${stil})`;
      const v = await vermesseBlatt(page);
      const z = v.z;
      // A1: zu sehen, Lage, eingepasst
      if (!v.sichtbar || z.lage !== L.lage || v.lageKlassen.join('+') !== L.lage || !eingepasst(z)) {
        f1.sicht.push(`${wo}: zu sehen ${v.sichtbar}, Lage ${z.lage} (${v.lageKlassen.join('+')}), eingepasst ${eingepasst(z)}`);
      }
      const ab = abweichungenVon53(await aufbau(page), L.lage);
      if (ab.length) f1.aufbau.push(`${wo}: ${ab.join(', ')}`);
      if (v.verdeckt.length || v.raus.length) f1.frei.push(`${wo}: ${[...v.verdeckt, ...v.raus.map((n) => n + ' ragt aus dem Bild')].slice(0, 4).join('; ')}`);
      const g = z.grundstueckPx, anteil = Math.max(g.x2 - g.x1, g.y2 - g.y1) / Math.min(L.w, L.h);
      if (anteil < kleinster.anteil) kleinster = { anteil, wo };
      if (key === 'leer' && !(v.leer && v.leer.text === 'Noch nichts eingezeichnet. Weiter planen' && Math.abs(v.leer.dx) <= 2 && Math.abs(v.leer.dy) <= 2)) f1.leer.push(`${wo}: ${JSON.stringify(v.leer)}`);
      // A6: nur, was vorkommt (die Liste steht schon da, auch wenn die Legende zu ist)
      if (JSON.stringify(v.legende) !== JSON.stringify(SOLL[key].legende) || v.legendenSymbole !== SOLL[key].legende.length || JSON.stringify(v.legendenFuss) !== JSON.stringify(SOLL[key].fuss)) {
        f6.push(`${wo}: ${v.legende.join(', ')} | ${v.legendenSymbole} Symbole | ${v.legendenFuss.join(' / ')}`);
      }
      // A2: Kopf
      const k = await kopfVermessen(page);
      const sollUnter = unterzeileFuer(key, L.w);
      const a2 = [];
      if (k.name !== SOLL[key].name) a2.push(`Name „${k.name}“`);
      if (k.unter !== sollUnter) a2.push(`Unterzeile „${k.unter}“ statt „${sollUnter}“`);
      if (k.nameGekuerzt) a2.push(`Name gekürzt (${k.nameBreite} > ${k.nameSicht} px)`);
      if (k.unterGekuerzt) a2.push('Unterzeile gekürzt');
      if (key === 'vorschlaege') {
        hinweisGeprueft++;
        if (!k.hinweis || k.hinweis.text !== SOLL.vorschlaege.hinweis || k.hinweis.pruefen !== 'Prüfen' || !k.hinweis.unterTitel || k.hinweis.breite > 520) a2.push('Hinweis-Karte ' + JSON.stringify(k.hinweis));
      } else if (k.hinweis) a2.push('Hinweis-Karte, obwohl nichts offen ist');
      if (a2.length) f2.push(`${wo}: ${a2.join(', ')}`);
      // A9: Knöpfe und der Name des Plans für Vorlese-Programme
      const zuKlein = zuKleineKnoepfe(await knoepfe(page));
      const vorlesen = await page.evaluate(() => { const s = document.querySelector('.plan-plan svg'); return s && s.getAttribute('role') === 'img' ? s.getAttribute('aria-label') : null; });
      if (zuKlein.length || vorlesen !== SOLL[key].vorlesen) f9.push(`${wo}: ${zuKlein.join(', ')}${vorlesen !== SOLL[key].vorlesen ? ` Plan heißt „${vorlesen}“` : ''}`);
      if ((key === 'vorschlaege' || key === 'leer') && stil === 'skizze') await foto(page, `${L.kurz}-${key}`);
    }
    await setzeStil(page, 'skizze');
  }
  pruefe(`A1 ${L.name}: Blatt zu sehen und eingepasst, Lage „${L.lage}“ – 6 Gärten, beide Stile`, f1.sicht.length === 0, f1.sicht.join(' | '));
  pruefe(`A1 ${L.name}: Kopf, Fuß, Maßstab, Legende liegen wie im Bauplan (5.3, Lage „${L.lage}“)`, f1.aufbau.length === 0, f1.aufbau.join(' | '));
  pruefe(`A1 ${L.name}: Grundstück, Seitenlängen und Etiketten frei von Bedienelementen und ganz im Bild`, f1.frei.length === 0, f1.frei.join(' | '));
  pruefe(`A1 ${L.name}: eingepasstes Grundstück groß genug – längere Seite ≥ 45 % der kürzeren Fensterseite (kleinster Wert ${Math.round(kleinster.anteil * 100)} %, ${kleinster.wo})`, kleinster.anteil >= 0.45);
  pruefe(`A1 ${L.name}: leerer Garten – „Noch nichts eingezeichnet.“ mit „Weiter planen“ mitten im freien Bereich`, f1.leer.length === 0, f1.leer.join(' | '));
  pruefe(`A2 ${L.name}: Name und Unterzeile nicht gekürzt, Texte wie im Bauplan 5.5 – 6 Gärten, beide Stile; bei 4 offenen Vorschlägen die Hinweis-Karte (mit „Prüfen“, höchstens 520 px) in eigener Zeile unter dem Titel`, f2.length === 0 && hinweisGeprueft === 2, f2.join(' | '));
  pruefe(`A6 ${L.name}: Legende mit nur dem, was vorkommt (feste Folge, je ein Symbol), Fuß mit Fläche und „geändert am …“ – 6 Gärten`, f6.length === 0, f6.join(' | '));
  pruefe(`A9 ${L.name}: jeder Knopf ≥ 44 px (Umschalter ≥ 38 px) und mit Namen; der Plan hat seinen Namen für Vorlese-Programme`, f9.length === 0, f9.join(' | '));
  // A13 (und A6): Der Zoom-Hinweis kommt nur mit dem Finger, nur beim
  // ersten Öffnen der Sitzung, nicht über einer Karte oder einem Knopf
  if (L.finger) {
    pruefe(`A13 ${L.name}: beim ersten Öffnen steht „${ZOOM_HINWEIS}“ da, beim dritten Garten nicht mehr`, zoomErst && zoomErst.sichtbar && zoomErst.text === ZOOM_HINWEIS && zoomDanach && !zoomDanach.sichtbar, JSON.stringify({ zoomErst, zoomDanach }));
    pruefe(`A6 ${L.name}: der Zoom-Hinweis liegt im freien Bereich – über keiner Karte und keinem Bedienelement`, zoomErst && zoomErst.sichtbar && zoomErst.karten.length === 0 && zoomErst.knoepfe.length === 0 && zoomErst.imFreien, JSON.stringify(zoomErst));
  } else {
    pruefe(`A13 ${L.name}: mit der Maus kein Zoom-Hinweis`, zoomErst && !zoomErst.sichtbar && zoomDanach && !zoomDanach.sichtbar, JSON.stringify({ zoomErst, zoomDanach }));
  }

  // --- A2: ohne Prüf-Karte kein „Prüfen“ ---------------------------------
  await oeffne(page, 'vorschlaege', { pruefen: false });
  let k = await kopfVermessen(page);
  pruefe(`A2 ${L.name}: kann die App die Prüf-Karte nicht öffnen, steht nur der Hinweis da (kein „Prüfen“)`, k.hinweis && k.hinweis.text === SOLL.vorschlaege.hinweis && k.hinweis.pruefen === false && k.hinweis.unterTitel, JSON.stringify(k.hinweis));

  // --- A2: lange Namen: „…“ nur, wenn der ganze Kopf nicht reicht ----------
  const lang = [];
  for (const name of LANGE_NAMEN) {
    for (const stil of ['skizze', 'sauber']) {
      const fehler = await oeffneMitNamen(page, 'beispiel', name);
      await setzeStil(page, stil);
      k = await kopfVermessen(page);
      const zuLang = k.nameBreite > k.kopfInnen; // länger als der ganze Kopf?
      const ok = !fehler && k.name === name && k.nameGekuerzt === zuLang && !k.unterGekuerzt &&
        (!k.nameGekuerzt || (k.nameSicht >= k.kopfInnen - 1 && k.auslassung === 'ellipsis'));
      lang.push({ ok, text: `${name.slice(0, 14)}… (${stil}): ${k.nameGekuerzt ? '„…“' : 'ganz'}${k.eigeneZeile ? ', eigene Zeile' : ''} – Name ${k.nameBreite} px, sichtbar ${k.nameSicht} px, Kopf ${k.kopfInnen} px` });
      if (name === LANGE_NAMEN[2] && stil === 'skizze') await foto(page, `${L.kurz}-langer-name`);
    }
  }
  await setzeStil(page, 'skizze');
  pruefe(`A2 ${L.name}: lange Namen – „…“ nur, wenn der Name länger ist als der ganze Kopf; sonst steht er ganz da (unter „‹ Zurück“, wenn nötig)`, lang.every((x) => x.ok), lang.filter((x) => !x.ok).map((x) => x.text).join(' | '));
  notiere(`${L.name}, lange Namen: ${lang.map((x) => x.text).join(' | ')}`);

  // --- Karten: Steckbrief und Legende (A9, A6, A3) -----------------------
  await oeffne(page, 'beispiel');
  if (L.lage === 'breit') {
    const kk = await karten(page);
    pruefe(`A6 ${L.name}: die Legende ist von Anfang an offen (Spalte rechts)`, kk.legende && !kk.steckbrief, JSON.stringify(kk));
  }
  await foto(page, `${L.kurz}-a-blatt`);
  const zu9 = [], neben = [];
  for (const id of [HAUS, NACHBARBAUM]) {
    await tippeObjekt(page, 'beispiel', id);
    const kk = await karten(page);
    const zu = await verdeckteKnoepfe(page);
    const klein = zuKleineKnoepfe(await knoepfe(page)); // jetzt auch „×“ der Karte
    if (!kk.steckbrief) zu9.push(`Steckbrief ${id} nicht offen`);
    else if (zu.length || klein.length) zu9.push(`Steckbrief ${id}: ${[...zu, ...klein].join(', ')}`);
    const u = await objektUnterKarte(page, 'beispiel', id);
    if (u.unter) neben.push(`${id} ${JSON.stringify(u)}`);
    if (id === HAUS) await foto(page, `${L.kurz}-b-steckbrief`);
  }
  pruefe(`A3 ${L.name}: das angetippte Objekt (Haus, Nachbarbaum) liegt nicht unter der Karte des Steckbriefs`, neben.length === 0, neben.join(' | '));
  // Legende auf: am Handy geht der Steckbrief zu, am Rechner bleibt er
  if (L.lage !== 'breit') await tippeAuf(page, '.plan-legendeknopf');
  await warte(250);
  let kk = await karten(page);
  if (L.lage === 'breit') pruefe(`A6 ${L.name}: Legende und Steckbrief dürfen nebeneinander stehen (breit)`, kk.legende && kk.steckbrief, JSON.stringify(kk));
  else pruefe(`A6 ${L.name}: die Legende geht auf, der Steckbrief zu (am Handy nie beide zugleich)`, kk.legende && !kk.steckbrief, JSON.stringify(kk));
  const zu = await verdeckteKnoepfe(page);
  const klein = zuKleineKnoepfe(await knoepfe(page));
  if (zu.length || klein.length) zu9.push(`Legende: ${[...zu, ...klein].join(', ')}`);
  pruefe(`A9 ${L.name}: mit offenem Steckbrief (Haus, Nachbarbaum) und offener Legende bleiben „‹ Zurück“, Skizze, Sauber und der Legende-Knopf antippbar; auch „×“ der Karten ist ≥ 44 px und hat einen Namen`, zu9.length === 0, zu9.join(' | '));
  const lg = await legendeVermessen(page);
  pruefe(`A6 ${L.name}: Legende vollständig, kein Name abgeschnitten, Fuß „${SOLL.beispiel.fuss[0]}“`, JSON.stringify(lg.eintraege) === JSON.stringify(SOLL.beispiel.legende) && lg.abgeschnitten.length === 0 && JSON.stringify(lg.fuss) === JSON.stringify(SOLL.beispiel.fuss), JSON.stringify({ eintraege: lg.eintraege.length, abgeschnitten: lg.abgeschnitten, fuss: lg.fuss }));
  await foto(page, `${L.kurz}-c-legende`);
  // Rollen: quer muss die Legende rollen – mit dem Finger (ein Zug nach
  // oben) bzw. dem Mausrad
  if (lg.rollt || L.lage === 'quer') {
    if (L.finger) await ziehe(page, lg.punkt.x, lg.punkt.y, 0, -120, 600);
    else { await page.mouse.move(lg.punkt.x, lg.punkt.y); await page.mouse.wheel(0, 160); }
    await warte(400);
    const nach = await legendeVermessen(page);
    const ende = await page.evaluate(() => { const l = document.querySelector('.plan-legende'); l.scrollTop = l.scrollHeight; const k = l.getBoundingClientRect(), f = l.querySelector('.plan-legende__fuss').getBoundingClientRect(); return f.bottom <= k.bottom + 0.5; });
    pruefe(`A6 ${L.name}: die Legende rollt (${L.finger ? 'Finger' : 'Mausrad'}) – bis zum Fuß`, lg.rollt && lg.overflowY === 'auto' && lg.touchAction === 'pan-y' && nach.scrollTop > lg.scrollTop && ende, JSON.stringify({ rollt: lg.rollt, overflowY: lg.overflowY, touchAction: lg.touchAction, vorher: lg.scrollTop, nachher: nach.scrollTop, ende }));
  }
  if (L.lage !== 'breit') {
    // Tipp auf ein Objekt, das neben der Legende zu sehen ist: die Legende
    // geht zu, der Steckbrief auf
    await tippeSichtbaresObjekt(page, 'beispiel');
    kk = await karten(page);
    pruefe(`A6 ${L.name}: ein Tipp auf den Plan öffnet den Steckbrief und schließt die Legende (nie beide zugleich)`, kk.steckbrief && !kk.legende, JSON.stringify(kk));
  }
  // Sauber
  await setzeStil(page, 'sauber');
  await foto(page, `${L.kurz}-d-sauber`);
  await setzeStil(page, 'skizze');

  // --- A16: Etiketten mit Emoji (beide Stile) ----------------------------
  await oeffne(page, 'beispiel-emoji');
  for (const stil of ['skizze', 'sauber']) {
    await setzeStil(page, stil);
    const e = await etikettenImBrowser(page);
    const z = await zustand(page);
    const emoji = z.etiketten.gesetzt.find((x) => x.text.startsWith('\u{1F1E9}\u{1F1EA}'));
    if (emoji) emojiGesetzt[stil].push(L.name);
    const imDom = !emoji || e.texte.includes(emoji.text);
    pruefe(`A16 ${L.name} (${stil}): Etiketten und Seitenlängen überdecken sich auch nach getBBox() nicht und bleiben im freien Bereich (${e.anzahl} Texte${emoji ? ', mit dem Emoji-Etikett' : ''})`, e.anzahl > 0 && e.paare.length === 0 && e.raus.length === 0 && imDom, `Überdeckung: ${e.paare.slice(0, 3).join('; ')} | außerhalb: ${e.raus.slice(0, 3).join('; ')} | Emoji im Bild: ${imDom}`);
    await foto(page, `${L.kurz}-emoji-${stil}`);
  }
  await setzeStil(page, 'skizze');
}

// =========================================================================
// Teil 2 – Steckbriefe (A3, Sollwerte wie P14 in tests/plandaten.test.mjs)
// =========================================================================
const STECKBRIEFE = [
  ['beispiel', HAUS, 'haus', 'Haus aus dem Kataster', { titel: 'Haus', typ: '', zeilen: [['Fläche', '110 m²'], ['Herkunft', 'aus dem Kataster (Stand 15.10.2024)'], ['Im Kataster', 'Wohnhaus']] }],
  ['beispiel', GARAGE, 'garage', 'Garage aus dem Kataster', { titel: 'Garage', typ: '', zeilen: [['Fläche', '33 m²'], ['Herkunft', 'aus dem Kataster (Stand 15.10.2024)'], ['Im Kataster', 'Gebäude zum Parken']] }],
  ['beispiel', BAUM_HOEHE, 'baum', 'Baum aus dem Höhenmodell', { titel: 'Baum', typ: '', zeilen: [['Krone', 'Ø 5,2 m'], ['Höhe', 'etwa 9,5 m'], ['Herkunft', 'aus dem Höhenmodell (Stand 29.06.2024)']] }],
  ['beispiel', NACHBARBAUM, 'nachbarbaum', 'Nachbarbaum', { titel: 'Nachbarbaum', typ: '', zeilen: [['Krone', 'Ø 7,2 m'], ['Höhe', 'etwa 12 m'], ['', 'Der Stamm steht beim Nachbarn, die Krone ragt herein.'], ['Herkunft', 'aus dem Höhenmodell (Stand 29.06.2024)']] }],
  ['beispiel', HECKE, 'hecke', 'Hecke', { titel: 'Hecke', typ: '', zeilen: [['Länge', '21 m'], ['Höhe', 'etwa 1,8 m'], ['Breite', '0,9 m'], ['Herkunft', 'aus dem Höhenmodell (Stand 29.06.2024)']] }],
  ['beispiel', 'offen', 'offen', 'noch offener Rest', { titel: 'Noch offen', typ: '', zeilen: [['Fläche', '141 m²'], ['', 'Hier ist noch nichts eingezeichnet.']] }],
  ['hof', 'gross-rest', 'rasen', 'Rest-Rasen', { titel: 'Rasen', typ: '', zeilen: [['Fläche', '6.735 m²'], ['', 'Füllt den freien Rest des Grundstücks und passt sich selbst an.']] }],
];
const auswahlMarke = (page) => page.evaluate(() => {
  const p = document.querySelector('.plan-auswahl [stroke]');
  return p ? { farbe: p.getAttribute('stroke'), gestrichelt: p.hasAttribute('stroke-dasharray') || p.getAttribute('stroke-opacity') !== null } : null;
});
async function teilSteckbriefe(page) {
  const L = page.L;
  let offenerGarten = null;
  for (const [key, id, symbol, was, soll] of STECKBRIEFE) {
    if (offenerGarten !== key) { await oeffne(page, key); offenerGarten = key; }
    await tippeObjekt(page, key, id);
    const sb = await steckbrief(page);
    const z = await zustand(page);
    const marke = await auswahlMarke(page);
    const gleich = sb && JSON.stringify({ titel: sb.titel, typ: sb.typ, zeilen: sb.zeilen }) === JSON.stringify(soll);
    pruefe(`A3 ${L.name}: Steckbrief ${was} – ${soll.zeilen.map(([n, w]) => (n ? `${n} ${w}` : `„${w}“`)).join(', ')}`, gleich && z.wahl === id && sb.symbol === symbol && marke && marke.farbe === '#16a34a' && marke.gestrichelt, JSON.stringify({ sb, wahl: z.wahl, marke }));
  }
  // Ein Tipp daneben (auf Papier, wo nichts liegt) schließt den Steckbrief
  const p = await leererPunkt(page, offenerGarten);
  if (!p) { pruefe(`A3 ${L.name}: ein Tipp daneben schließt den Steckbrief`, false, 'kein freier Punkt gefunden'); return; }
  await tippe(page, p.x, p.y);
  await warte(250);
  const k = await karten(page);
  pruefe(`A3 ${L.name}: ein Tipp daneben (wo nichts liegt) schließt den Steckbrief samt Markierung`, k.offen && !k.steckbrief && (await zustand(page)).wahl === null && !(await auswahlMarke(page)), JSON.stringify({ ...k, punkt: p }));
}

// =========================================================================
// Teil 3 – Zoomen mit zwei Fingern (A4), Zoom-Hinweis (A6, A13)
// =========================================================================
async function teilZoomen(page, { hinweis = true } = {}) {
  const L = page.L;
  await oeffne(page, 'beispiel');
  if (hinweis) {
    const h = await zoomHinweis(page);
    pruefe(`A13 ${L.name}: beim ersten Öffnen mit dem Finger steht „${ZOOM_HINWEIS}“ da`, h.sichtbar && h.text === ZOOM_HINWEIS, JSON.stringify(h));
  }
  const z0 = await zustand(page);
  const g0 = z0.grundstueckPx, cx = (g0.x1 + g0.x2) / 2, cy = (g0.y1 + g0.y2) / 2;
  await zweiFinger(page, cx, cy, 50, 160);
  if (hinweis) pruefe(`A6 ${L.name}: der Zoom-Hinweis ist nach dem ersten Berühren des Plans weg`, !(await zoomHinweis(page)).sichtbar);
  let z = await zustand(page);
  const faktor = z.ansicht.s / z0.fit.s;
  pruefe(`A4 ${L.name}: zwei Finger von 50 auf 160 px Abstand – Maßstab × 3,2 ± 0,2 (gemessen × ${faktor.toFixed(2)})`, Math.abs(faktor - 3.2) <= 0.2 && z.selbstVerschoben);
  const neu = z0.etiketten.weggelassen.filter((id) => z.etiketten.gesetzt.some((e) => e.id === id));
  pruefe(`A4 ${L.name}: nach dem Zoomen steht ein Etikett, das eingepasst keinen Platz hatte`, neu.length > 0, `neu: ${z.etiketten.gesetzt.filter((e) => neu.includes(e.id)).map((e) => e.text).join(', ')}`);
  let mitte = await mitteUeberGrundstueck(page, 'beispiel');
  pruefe(`A4 ${L.name}: nach dem Zoomen liegt die Bildmitte über dem Grundstück`, mitte.drin || mitte.abstand <= 0.01, JSON.stringify(mitte));
  const a = await aufbau(page);
  pruefe(`A4 ${L.name}: „Einpassen“ erscheint – an seinem Platz (Bauplan 5.3)`, !!a.einpassen && abweichungenVon53(a, L.lage).length === 0, JSON.stringify(abweichungenVon53(a, L.lage)));
  await foto(page, `${L.kurz}-e-gezoomt`);

  // Grenze: weit hineinzoomen. In der Geste darf es etwas darüber hinaus
  // (bis × 1,15), nach dem Loslassen federt es auf max(6 × eingepasst, 80 px/m)
  // (Die Finger bleiben im freien Bereich: höchstens so weit gespreizt, wie
  // er breit ist.)
  const spreiz = Math.min(300, z.breite - z.frei.links - z.frei.rechts - 20);
  for (let i = 0; i < 3; i++) await zweiFinger(page, cx, cy, 40, spreiz);
  await zweiFinger(page, cx, cy, 40, spreiz, { loslassen: false });
  const inDerGeste = await zustand(page);
  await fingerHoch(page);
  z = await zustand(page);
  const sMaxSoll = Math.max(6 * z.fit.s, 80);
  const sGeste = inDerGeste.ansicht.s * inDerGeste.css.k;
  pruefe(`A4 ${L.name}: Grenze max(6 × eingepasst, 80 px/m) = ${sMaxSoll.toFixed(1)} px/m – in der Geste etwas darüber (${sGeste.toFixed(1)}), danach federt es zurück (${z.ansicht.s.toFixed(1)})`, Math.abs(z.sMax - sMaxSoll) < 1e-9 && Math.abs(z.ansicht.s - sMaxSoll) < 1e-6 && sGeste > sMaxSoll && sGeste <= 1.15 * sMaxSoll + 1e-6);
  mitte = await mitteUeberGrundstueck(page, 'beispiel');
  pruefe(`A4 ${L.name}: ganz hineingezoomt liegt die Bildmitte über dem Grundstück`, mitte.drin || mitte.abstand <= 0.01, JSON.stringify(mitte));

  // Die Bildmitte bleibt über dem Grundstück – auch wenn man den Plan weit
  // wegschiebt (in alle vier Richtungen, je fünfmal 300 px)
  // (Jeder Zug bleibt im freien Bereich – dort liegt nur der Plan; so
  // viele Züge, dass zusammen mehr als der ganze gezeichnete Rahmen samt
  // Umgebung geschoben ist – von jedem Rand bis über den anderen hinaus.)
  const weg = [];
  const fx = (z.frei.links + z.breite - z.frei.rechts) / 2, fy = (z.frei.oben + z.hoehe - z.frei.unten) / 2;
  const zugX = Math.min(280, 0.8 * (z.breite - z.frei.links - z.frei.rechts)), zugY = Math.min(280, 0.8 * (z.hoehe - z.frei.oben - z.frei.unten));
  const weitX = z.rahmenPx.x2 - z.rahmenPx.x1 + 300, weitY = z.rahmenPx.y2 - z.rahmenPx.y1 + 300;
  for (const [rx, ry, name] of [[-1, 0, 'nach links'], [1, 0, 'nach rechts'], [0, -1, 'nach oben'], [0, 1, 'nach unten']]) {
    const d = rx ? zugX : zugY;
    for (let i = 0; i < Math.ceil((rx ? weitX : weitY) / d); i++) await ziehe(page, fx - (rx * d) / 2, fy - (ry * d) / 2, rx * d, ry * d, 1500);
    const m = await mitteUeberGrundstueck(page, 'beispiel');
    if (!(m.drin || m.abstand <= 0.01)) weg.push(`${name}: Mitte ${m.mitte.join(' / ')} m, ${m.abstand} m neben dem Grundstück`);
  }
  pruefe(`A4 ${L.name}: weit weggeschoben (in alle vier Richtungen) bleibt die Bildmitte über dem Grundstück`, weg.length === 0, weg.join(' | '));

  // Unter „eingepasst“ verkleinern: In der Geste etwas kleiner (bis × 0,85),
  // nach dem Loslassen federt es zurück auf „eingepasst“
  for (let i = 0; i < 4; i++) await zweiFinger(page, cx, cy, spreiz, 40);
  await zweiFinger(page, cx, cy, spreiz, 40, { loslassen: false });
  const klein = await zustand(page);
  await fingerHoch(page);
  z = await zustand(page);
  const sKlein = klein.ansicht.s * klein.css.k;
  const einpassenWeg = await page.evaluate(() => document.querySelector('.plan-einpassen').hidden);
  pruefe(`A4 ${L.name}: unter „eingepasst“ verkleinert (in der Geste ${(sKlein / z.fit.s).toFixed(2)} × eingepasst) federt es zurück – eingepasst, ohne „Einpassen“`, eingepasst(z) && sKlein < z.fit.s && sKlein >= 0.85 * z.fit.s - 1e-6 && einpassenWeg);

  // Woanders hineinzoomen (in einer Ecke) – danach „Einpassen“
  await zweiFinger(page, z.frei.links + 70, z.frei.oben + 70, 40, 120);
  mitte = await mitteUeberGrundstueck(page, 'beispiel');
  pruefe(`A4 ${L.name}: in einer Ecke hineingezoomt – die Bildmitte liegt über dem Grundstück`, mitte.drin || mitte.abstand <= 0.01, JSON.stringify(mitte));
  await tippeAuf(page, '.plan-einpassen');
  await warte(250);
  z = await zustand(page);
  pruefe(`A4 ${L.name}: „Einpassen“ zeigt wieder das ganze Grundstück und geht weg`, eingepasst(z) && (await page.evaluate(() => document.querySelector('.plan-einpassen').hidden)));
}

// A13 im Einzelnen (iPhone 13): einmal je Sitzung, nach 2,4 s von selbst
// weg, nach dem Neuladen der Seite (neue Sitzung) wieder da; eine Karte
// lässt ihn verschwinden (A6)
async function teilZoomHinweis(page) {
  const L = page.L;
  await oeffne(page, 'beispiel');
  let h = await zoomHinweis(page);
  await warte(1200);
  const nach12 = await zoomHinweis(page);
  await warte(1500);
  const nach27 = await zoomHinweis(page);
  pruefe(`A13 ${L.name}: der Zoom-Hinweis steht da und geht nach etwa 2,4 s von selbst (nach 1,2 s da, nach 2,7 s weg)`, h.sichtbar && nach12.sichtbar && !nach27.sichtbar, JSON.stringify({ h: h.sichtbar, nach12: nach12.sichtbar, nach27: nach27.sichtbar }));
  await esc(page);
  await oeffne(page, 'gebaeude');
  pruefe(`A13 ${L.name}: in derselben Sitzung kein zweites Mal`, !(await zoomHinweis(page)).sichtbar);
  await esc(page);
  // Neuladen = neue Sitzung (die Seite merkt sich nichts im Speicher)
  await ladeSeite(page);
  await oeffne(page, 'beispiel');
  h = await zoomHinweis(page);
  pruefe(`A13 ${L.name}: nach dem Neuladen (neue Sitzung) wieder da`, h.sichtbar && h.text === ZOOM_HINWEIS, JSON.stringify(h));
  await tippeAuf(page, '.plan-legendeknopf');
  await warte(250);
  const k = await karten(page);
  h = await zoomHinweis(page);
  pruefe(`A6 ${L.name}: geht eine Karte auf (Legende), ist der Zoom-Hinweis weg – er liegt nie über einer Karte`, k.legende && !h.sichtbar, JSON.stringify({ k, h }));
}

// Tablet quer mit Finger (Lage „breit“): Die Legende ist von Anfang an
// offen – der Zoom-Hinweis darf trotzdem nicht über ihr liegen (A6, A13)
async function teilTablet(page) {
  const L = page.L;
  await oeffne(page, 'beispiel');
  const z = await zustand(page), k = await karten(page), h = await zoomHinweis(page);
  pruefe(`A6/A13 ${L.name}: Lage breit, Legende offen, der Zoom-Hinweis steht da – nicht über der Legende, nicht über einem Knopf, im freien Bereich`, z.lage === 'breit' && k.legende && h.sichtbar && h.karten.length === 0 && h.knoepfe.length === 0 && h.imFreien, JSON.stringify({ lage: z.lage, k, h }));
}

// =========================================================================
// Teil 4 – Ziehen nach dem Zoomen (A4b; iPhone 13 mit Pixeldichte 3 wie in
// der Messung des Bauplans, 1.3)
// =========================================================================
async function teilZiehen(page) {
  const L = page.L;
  await oeffne(page, 'beispiel');
  const z0 = await zustand(page);
  const g0 = z0.grundstueckPx;
  await zweiFinger(page, (g0.x1 + g0.x2) / 2, (g0.y1 + g0.y2) / 2, 50, 160);
  let z = await zustand(page);
  pruefe(`A4b ${L.name}: 3,2-fach gezoomt (× ${(z.ansicht.s / z.fit.s).toFixed(2)})`, Math.abs(z.ansicht.s / z.fit.s - 3.2) <= 0.2);
  for (const v of [300, 1000]) {
    const m = await ziehe(page, 100, 480, 300, 0, v, { messen: true });
    const n = await zustand(page);
    const f = n.frei;
    const raus = n.etiketten.gesetzt.filter((e) => e.box.x1 < f.links - 0.5 || e.box.x2 > n.breite - f.rechts + 0.5 || e.box.y1 < f.oben - 0.5 || e.box.y2 > n.hoehe - f.unten + 0.5);
    notiere(`${L.name}, Zug 300 px mit ${v} px/s: ${m.bilder} Bilder, breitester Streifen ohne Plan ${m.frei} px, längste Pause ${m.pause} ms, ${m.imZug} Zeichnungen schon im Zug`);
    pruefe(`A4b ${L.name}: ein Finger zieht 300 px mit ${v} px/s – in keinem Bild ein Streifen ohne Plan (${m.frei} px), längste Pause zwischen zwei Bildern ≤ 60 ms (${m.pause} ms)`, m.frei === 0 && m.pause <= 60 && m.bilder > 5);
    pruefe(`A4b ${L.name}: nach dem Loslassen (${v} px/s) sind die Etiketten neu gesetzt – alle im freien Bereich`, n.etikettenNeu === true && n.zeichnungen > z.zeichnungen && raus.length === 0, JSON.stringify({ etikettenNeu: n.etikettenNeu, zeichnungen: [z.zeichnungen, n.zeichnungen], raus: raus.map((e) => e.text) }));
    await ziehe(page, 400, 480, -300, 0, 2000); // zurück für den nächsten Zug
    z = await zustand(page);
  }
}

// =========================================================================
// Teil 5 – Rechner: Mausrad, + und −, Ziehen (A5); Zeiten (A12)
// =========================================================================
async function teilRechner(page, { zeiten = true } = {}) {
  const L = page.L;
  // A12: vom Klick auf „Plan ansehen“ bis zum fertigen Blatt – das erste Mal
  // mit Laden des Bausteins (wie das erste „Plan ansehen“ in der App), dann
  // noch einmal
  const erstes = await page.evaluate(OEFFNEN_MESSEN, 'beispiel');
  pruefe(`A13 ${L.name}: mit der Maus kein Zoom-Hinweis`, !(await zoomHinweis(page)).sichtbar);
  await esc(page);
  const zweites = await page.evaluate(OEFFNEN_MESSEN, 'beispiel');
  if (zeiten) {
    notiere(`${L.name}: Öffnen bis zum fertigen Blatt (Beispielgarten) – erstes Mal ${erstes} ms (mit Laden des Bausteins), zweites Mal ${zweites} ms`);
    pruefe(`A12 ${L.name}: Öffnen bis zum fertigen Blatt (Beispielgarten) ≤ 500 ms – erstes Mal ${erstes} ms, zweites Mal ${zweites} ms`, erstes <= 500 && zweites <= 500);
  }

  // A5: Mausrad – der Punkt unter der Maus bleibt stehen; je Rastung 1,2
  let z = await zustand(page);
  const g = z.grundstueckPx;
  const mx = g.x1 * 0.7 + g.x2 * 0.3, my = g.y1 * 0.4 + g.y2 * 0.6;
  const unter = (zz) => [(mx - zz.ansicht.ox) / zz.ansicht.s, (zz.ansicht.oy - my) / zz.ansicht.s];
  const vorher = unter(z);
  await page.mouse.move(mx, my);
  // (Chromium liefert hier je Rad-Schritt nicht immer deltaY = 100 – geprüft
  // wird darum gegen das, was wirklich ankommt: 1,2 je 100 Bildpunkte, so
  // rechnet planansicht.js eine Rastung.)
  await page.evaluate(() => { window.__rad = 0; document.addEventListener('wheel', (e) => { window.__rad += e.deltaY; }, { capture: true, passive: true }); });
  for (let i = 0; i < 3; i++) { await page.mouse.wheel(0, -100); await warte(30); }
  await warte(450);
  z = await zustand(page);
  const summe = await page.evaluate(() => window.__rad);
  const erwartet = 1.2 ** (-summe / 100);
  const nachher = unter(z);
  const versatz = Math.hypot(nachher[0] - vorher[0], nachher[1] - vorher[1]);
  pruefe(`A5 ${L.name}: Mausrad – der Punkt unter der Maus bleibt stehen (Versatz ${versatz.toFixed(3)} m ≤ 0,05 m), 1,2 je Rastung (× ${(z.ansicht.s / z.fit.s).toFixed(3)}, erwartet × ${erwartet.toFixed(3)})`, versatz <= 0.05 && Math.abs(z.ansicht.s / z.fit.s - erwartet) < 0.01 && summe < 0);
  // + und − (Tasten) – um die Mitte, je 1,5
  const s0 = z.ansicht.s;
  await page.keyboard.press('+'); await warte(200);
  const s1 = (await zustand(page)).ansicht.s;
  await page.keyboard.press('-'); await warte(200);
  const s2 = (await zustand(page)).ansicht.s;
  pruefe(`A5 ${L.name}: Tasten + und − zoomen je um 1,5 (${s0.toFixed(2)} → ${s1.toFixed(2)} → ${s2.toFixed(2)} px/m)`, Math.abs(s1 / s0 - 1.5) < 1e-6 && Math.abs(s2 - s0) < 1e-6);
  if (L.lage === 'breit') {
    await page.click('.plan-zoom [aria-label="Vergrößern"]'); await warte(200);
    const s3 = (await zustand(page)).ansicht.s;
    await page.click('.plan-zoom [aria-label="Verkleinern"]'); await warte(200);
    const s4 = (await zustand(page)).ansicht.s;
    pruefe(`A5 ${L.name}: Knöpfe + und − zoomen ebenso`, Math.abs(s3 / s0 - 1.5) < 1e-6 && Math.abs(s4 - s0) < 1e-6, `${s3.toFixed(2)} / ${s4.toFixed(2)}`);
  }
  // Ziehen mit der Maus verschiebt genau so weit wie die Maus
  await page.keyboard.press('+'); await warte(200);
  z = await zustand(page);
  const fx = (z.frei.links + z.breite - z.frei.rechts) / 2, fy = (z.frei.oben + z.hoehe - z.frei.unten) / 2;
  await mausZieht(page, fx - 40, fy - 25, 80, 50);
  const z2 = await zustand(page);
  pruefe(`A5 ${L.name}: Ziehen mit der Maus verschiebt den Plan genau mit (80 / 50 px)`, Math.abs(z2.ansicht.ox - z.ansicht.ox - 80) < 0.5 && Math.abs(z2.ansicht.oy - z.ansicht.oy - 50) < 0.5 && Math.abs(z2.ansicht.s - z.ansicht.s) < 1e-9, `${(z2.ansicht.ox - z.ansicht.ox).toFixed(1)} / ${(z2.ansicht.oy - z.ansicht.oy).toFixed(1)} px`);
  // Ein Klick mit 2 px Wackeln bleibt ein Klick (er wählt aus); ab 3 px ist
  // es ein Zug (Bauplan 4.6) – er verschiebt den gezoomten Plan und wählt
  // nichts. (Eingepasst federt jeder Zug zurück: Dort ist ohnehin alles zu
  // sehen.)
  const p = await punktVon(page, 'beispiel', HAUS);
  await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(p.x + 2, p.y); await page.mouse.up();
  await warte(250);
  const klick = await zustand(page);
  await page.keyboard.press('Escape'); await warte(200);
  const vorZug = await zustand(page);
  const q = await punktVon(page, 'beispiel', HAUS);
  await page.mouse.move(q.x, q.y); await page.mouse.down(); await page.mouse.move(q.x + 4, q.y, { steps: 2 }); await page.mouse.up();
  await warte(300);
  const zug = await zustand(page);
  pruefe(`A5 ${L.name}: ein Klick mit 2 px Wackeln wählt das Haus aus; mit 4 px ist es ein Zug (verschiebt um 4 px, wählt nichts)`, klick.wahl === HAUS && vorZug.selbstVerschoben && zug.wahl === null && Math.abs(zug.ansicht.ox - vorZug.ansicht.ox - 4) < 0.5, JSON.stringify({ klick: klick.wahl, zug: zug.wahl, dx: zug.ansicht.ox - vorZug.ansicht.ox }));
  if (!zeiten) return;

  // A12: großer und riesiger Garten (Skizze) bis zum Bild
  await zeitenGrosserGaerten(page);
}
async function zeitenGrosserGaerten(page) {
  const L = page.L;
  for (const [key, grenze, was] of [['gross', 1500, 'großer Garten (95 × 95 m, 300 Objekte)'], ['riesig', 2000, 'riesiger Garten (200 × 200 m, 1000 Objekte)']]) {
    if (await istOffen(page)) await page.evaluate(() => window.planSeite.baustein().schliessePlan());
    await warte(400);
    await page.evaluate((k) => { window.planSeite.garten(k); }, key); // den Garten erzeugen (nicht mitgemessen)
    const t = await page.evaluate(async (k) => {
      const t0 = performance.now();
      const meldung = await window.planSeite.oeffne(k);
      await new Promise((w) => requestAnimationFrame(() => requestAnimationFrame(w)));
      const z = window.planSeite.zustand();
      return { ms: Math.round(performance.now() - t0), zeichnen: z ? Math.round(z.letzteMs) : null, stil: z ? z.stil : null, meldung };
    }, key);
    notiere(`${L.name}: ${was} (Skizze) bis zum Bild ${t.ms} ms (davon Zeichnen ${t.zeichnen} ms)`);
    pruefe(`A12 ${L.name}: ${was}, Skizze, bis zum Bild ≤ ${grenze.toLocaleString('de-DE')} ms (${t.ms} ms)`, !t.meldung && t.stil === 'skizze' && t.ms <= grenze);
    await foto(page, `${L.kurz}-${key}`);
  }
}

// =========================================================================
// Teil 6 – Neu zeichnen nach einer Geste (A12; iPhone SE, Skizze)
// -------------------------------------------------------------------------
// Gemessen im Browser: vom Abheben der Finger bis das neu gezeichnete Bild
// gemalt ist (zwei Bilder nach dem Austausch des Plans).
// =========================================================================
async function teilNeuZeichnen(page) {
  const L = page.L;
  await oeffne(page, 'beispiel');
  await page.evaluate(() => {
    window.__geste = null;
    document.addEventListener('pointerup', () => { if (window.__geste && window.__geste.los === null) window.__geste.los = performance.now(); }, { capture: true });
    new MutationObserver(() => {
      const m = window.__geste;
      if (!m || m.los === null || m.geplant) return;
      m.geplant = true;
      requestAnimationFrame(() => requestAnimationFrame(() => { m.fertig = performance.now(); }));
    }).observe(document.querySelector('.plan-plan'), { childList: true });
  });
  const z0 = await zustand(page);
  const g0 = z0.grundstueckPx, cx = (g0.x1 + g0.x2) / 2, cy = (g0.y1 + g0.y2) / 2;
  const zeiten = [];
  for (let i = 0; i < 5; i++) {
    await page.evaluate(() => { window.__geste = { los: null, geplant: false, fertig: null }; });
    await zweiFinger(page, cx, cy, 100, 130); // je × 1,3 – fünfmal bleibt unter der Grenze
    await page.waitForFunction(() => window.__geste && window.__geste.fertig !== null);
    zeiten.push(Math.round(await page.evaluate(() => window.__geste.fertig - window.__geste.los)));
  }
  const z = await zustand(page);
  notiere(`${L.name}: neu zeichnen nach einer Geste (Skizze): ${zeiten.join(', ')} ms`);
  pruefe(`A12 ${L.name}: neu zeichnen nach einer Geste (Skizze) ≤ 250 ms – fünf Gesten, die langsamste ${Math.max(...zeiten)} ms`, z.stil === 'skizze' && Math.max(...zeiten) <= 250 && z.ansicht.s > z.fit.s * 3, zeiten.join(', '));
}

// =========================================================================
// Teil 7 – Schließen, Esc und Verlauf (A7)
// =========================================================================
const WEGE = ['Knopf „‹ Zurück“', 'Esc', 'history.back()', 'close() von außen', 'schliessePlan()'];
async function schliesseUeber(page, weg) {
  if (weg === WEGE[0]) await tippeAuf(page, '.plan-zurueck');
  else if (weg === WEGE[1]) await page.keyboard.press('Escape');
  else if (weg === WEGE[2]) await page.evaluate(() => history.back());
  else if (weg === WEGE[3]) await page.evaluate(() => document.getElementById('plan').close());
  else await page.evaluate(() => window.planSeite.baustein().schliessePlan());
  await warte(300);
}
async function teilSchliessen(page) {
  const L = page.L;
  const laenge = () => page.evaluate(() => history.length);
  const L0 = await laenge();
  // --- Esc der Reihe nach -------------------------------------------------
  await oeffne(page, 'beispiel');
  const L1 = await laenge();
  if (L.lage === 'breit') {
    // Steckbrief und Legende (Spalte) offen: Esc schließt erst den
    // Steckbrief, dann das Blatt (die Legende ist hier eine Spalte und
    // gehört zum Blatt)
    await tippeObjekt(page, 'beispiel', HAUS);
    const r = [kurzZustand(await karten(page))];
    for (let i = 0; i < 3; i++) { await esc(page); r.push(kurzZustand(await karten(page))); }
    pruefe(`A7 ${L.name}: Steckbrief und Legende offen – dreimal Esc: erst der Steckbrief, dann das Blatt`, r.join(' → ') === 'SL → -L → zu → zu', r.join(' → '));
  } else {
    // Legende auf, dann ein Objekt antippen: Der Steckbrief geht auf, die
    // Legende dabei zu (am Handy ist höchstens eine Karte offen, A6 – so
    // sind hier beide nie zugleich offen). Dreimal Esc: erst der
    // Steckbrief, dann das Blatt – nie zwei auf einmal.
    await tippeAuf(page, '.plan-legendeknopf'); await warte(250);
    const r = [kurzZustand(await karten(page))];
    await tippeSichtbaresObjekt(page, 'beispiel');
    r.push(kurzZustand(await karten(page)));
    for (let i = 0; i < 3; i++) { await esc(page); r.push(kurzZustand(await karten(page))); }
    pruefe(`A7 ${L.name}: Legende auf, dann Steckbrief – dreimal Esc: erst der Steckbrief, dann das Blatt, nie zwei auf einmal`, r.join(' → ') === '-L → S- → -- → zu → zu', r.join(' → '));
    // Nur die Legende offen: Esc schließt erst sie, dann das Blatt
    await oeffne(page, 'beispiel');
    await tippeAuf(page, '.plan-legendeknopf'); await warte(250);
    const r2 = [kurzZustand(await karten(page))];
    for (let i = 0; i < 2; i++) { await esc(page); r2.push(kurzZustand(await karten(page))); }
    pruefe(`A7 ${L.name}: nur die Legende offen – Esc schließt erst die Legende, dann das Blatt`, r2.join(' → ') === '-L → -- → zu', r2.join(' → '));
  }
  pruefe(`A7 ${L.name}: nach dem Schließen mit Esc liegt kein „gruenrissPlan“-Eintrag mehr oben im Verlauf`, !(await karten(page)).eintrag);

  // --- jeder Schließweg, je zweimal -----------------------------------------
  const fehler = [];
  for (let runde = 1; runde <= 2; runde++) {
    for (const weg of WEGE) {
      await oeffne(page, 'beispiel');
      const auf = await karten(page);
      await schliesseUeber(page, weg);
      const zu = await karten(page);
      if (!(auf.offen && auf.eintrag && !zu.offen && !zu.eintrag)) fehler.push(`${weg} (Runde ${runde}): ${JSON.stringify({ auf, zu })}`);
    }
  }
  const L2 = await laenge();
  pruefe(`A7 ${L.name}: jeder Schließweg (Knopf, Esc, history.back(), close() von außen, schliessePlan()) schließt das Blatt und räumt seinen Eintrag im Verlauf ab – je zweimal`, fehler.length === 0, fehler.join(' | '));
  pruefe(`A7 ${L.name}: history.length wächst nicht – vor dem ersten Öffnen ${L0}, danach ${L1}, nach zehnmal Öffnen und Schließen ${L2}`, L1 === L0 + 1 && L2 === L1);

  // --- Wiederöffnen gleich nach dem Schließen --------------------------------
  // Schließt das Blatt selbst (Knopf, Esc, close() von außen,
  // schliessePlan()), geht es im selben Augenblick wieder auf – ohne Pause.
  // Die Zurück-Taste des Browsers (history.back()) braucht ohnehin einen
  // eigenen Tipp danach.
  const wieder = [];
  for (const weg of WEGE) {
    await oeffne(page, 'beispiel');
    if (weg === 'history.back()') {
      await page.evaluate(() => history.back());
      await oeffne(page, 'gebaeude');
    } else {
      await page.evaluate(async (w) => {
        const dialog = document.getElementById('plan');
        if (w === 'Esc') dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
        else if (w === 'close() von außen') dialog.close();
        else if (w === 'schliessePlan()') window.planSeite.baustein().schliessePlan();
        else document.querySelector('.plan-zurueck').click();
        await window.planSeite.oeffne('gebaeude');
      }, weg);
    }
    await warte(500);
    const k = await karten(page);
    const name = await page.evaluate(() => document.querySelector('.plan-titel__name').textContent);
    if (!(k.offen && k.eintrag && name === SOLL.gebaeude.name)) wieder.push(`${weg}: ${JSON.stringify({ ...k, name })}`);
    await esc(page);
  }
  const L3 = await laenge();
  pruefe(`A7 ${L.name}: Wiederöffnen gleich nach dem Schließen (jeder Weg) lässt das Blatt offen – mit eigenem Eintrag im Verlauf`, wieder.length === 0, wieder.join(' | '));
  pruefe(`A7 ${L.name}: … auch danach wächst der Verlauf nicht (${L3}), und kein Eintrag bleibt zurück`, L3 === L1 && !(await karten(page)).eintrag);

  // --- Der Fokus geht zurück auf den Knopf, der das Blatt geöffnet hat -------
  await page.focus('.garten__aktion--plan[data-garten="beispiel"]');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.planSeite.zustand());
  await esc(page);
  pruefe(`A7 ${L.name}: nach dem Schließen hat „Plan ansehen“ wieder den Fokus`, await page.evaluate(() => !!document.activeElement && document.activeElement.dataset.garten === 'beispiel'));

  // --- Schutz vor dem Seitenzoom (Safari) ---------------------------------
  // Den Seitenzoom selbst kann Chromium nicht nachstellen (Bauplan 1.3) –
  // das prüft die Vorschau am iPhone (D7). Hier: Die Gesten-Ereignisse von
  // Safari werden unterdrückt, solange das Blatt offen ist; das ganze Blatt
  // hat touch-action: none, nur die Karten (sie rollen) pan-y.
  await oeffne(page, 'beispiel');
  const schutz = await page.evaluate(() => {
    const ta = (s) => getComputedStyle(document.querySelector(s)).touchAction;
    const gesten = ['gesturestart', 'gesturechange', 'gestureend'].map((art) => { const e = new Event(art, { cancelable: true, bubbles: true }); document.dispatchEvent(e); return e.defaultPrevented; });
    return { gesten, blatt: ta('#plan'), legende: ta('.plan-legende'), steckbrief: ta('.plan-steckbrief') };
  });
  await esc(page);
  const frei = await page.evaluate(() => { const e = new Event('gesturestart', { cancelable: true, bubbles: true }); document.dispatchEvent(e); return !e.defaultPrevented; });
  pruefe(`A7 ${L.name}: solange das Blatt offen ist, sind die Gesten von Safari unterdrückt; das Blatt hat touch-action: none, die Karten pan-y – nach dem Schließen ist alles wieder frei`, schutz.gesten.every(Boolean) && schutz.blatt === 'none' && schutz.legende === 'pan-y' && schutz.steckbrief === 'pan-y' && frei, JSON.stringify({ ...schutz, frei }));
}

// =========================================================================
// Teil 8 – Drehen und Fenstergröße (A8)
// =========================================================================
async function teilDrehen(page, andere) {
  const L = page.L;
  const erst = { width: L.w, height: L.h };
  const lageVon = (g) => (g.width >= 900 && g.height >= 560 ? 'breit' : g.width > g.height ? 'quer' : 'hochkant');
  // Wie sähe ein frisch geöffnetes Blatt in dieser Größe aus? (Der Vergleich
  // für „neu eingepasst“)
  const frischeAnsicht = async () => {
    await page.evaluate(() => window.planSeite.baustein().schliessePlan());
    await warte(400);
    await oeffne(page, 'beispiel');
    return (await zustand(page)).fit;
  };
  const gleich = (a, b) => Math.abs(a.s - b.s) < 1e-6 && Math.abs(a.ox - b.ox) < 0.5 && Math.abs(a.oy - b.oy) < 0.5;
  await oeffne(page, 'beispiel');
  for (const [groesse, wie] of [[andere, 'gedreht'], [erst, 'zurückgedreht']]) {
    await page.setViewportSize(groesse);
    await warte(700);
    const v = await vermesseBlatt(page);
    const k = await karten(page);
    const fit = v.z.fit;
    const frisch = await frischeAnsicht();
    const soll = lageVon(groesse);
    pruefe(`A8 ${L.name} ${wie} (${groesse.width} × ${groesse.height}): neu eingepasst wie frisch geöffnet, Lage „${soll}“, nichts verdeckt${soll === 'breit' ? ', Legende offen' : ''}`, v.z.lage === soll && eingepasst(v.z) && gleich(fit, frisch) && v.verdeckt.length === 0 && v.raus.length === 0 && k.legende === (soll === 'breit'), JSON.stringify({ lage: v.z.lage, eingepasst: eingepasst(v.z), fit, frisch, verdeckt: v.verdeckt.slice(0, 3), raus: v.raus.slice(0, 3), legende: k.legende }));
  }
  // Selbst gezoomt: Drehen lässt Maßstab und Stelle, wie sie sind
  if (L.finger) {
    const z0 = await zustand(page);
    const g0 = z0.grundstueckPx;
    await zweiFinger(page, (g0.x1 + g0.x2) / 2, (g0.y1 + g0.y2) / 2, 60, 150);
  } else {
    await page.keyboard.press('+'); await warte(250);
  }
  const vor = await zustand(page);
  const mitteVor = mitteInMetern(vor);
  for (const [groesse, wie] of [[andere, 'gedreht'], [erst, 'zurückgedreht']]) {
    await page.setViewportSize(groesse);
    await warte(700);
    const z = await zustand(page);
    const m = mitteInMetern(z);
    const d = Math.hypot(m[0] - mitteVor[0], m[1] - mitteVor[1]);
    pruefe(`A8 ${L.name} selbst gezoomt und ${wie}: der Maßstab bleibt (${z.ansicht.s.toFixed(2)} px/m), dieselbe Stelle steht in der Mitte (${d.toFixed(3)} m daneben), „Einpassen“ steht da`, z.lage === lageVon(groesse) && z.selbstVerschoben && Math.abs(z.ansicht.s - vor.ansicht.s) < 1e-9 && d <= 0.05 && (await page.evaluate(() => !document.querySelector('.plan-einpassen').hidden)), JSON.stringify({ lage: z.lage, s: [vor.ansicht.s, z.ansicht.s], d }));
  }
}

// =========================================================================
// Teil 9 – Dunkles System (A10): Das Blatt bleibt hell
// =========================================================================
async function teilDunkel(page) {
  const L = page.L;
  await oeffne(page, 'beispiel');
  // erst der Steckbrief (Garage), dann – am Handy statt seiner – die Legende
  await tippeObjekt(page, 'beispiel', GARAGE);
  const steckbriefFarbe = await page.evaluate(() => getComputedStyle(document.querySelector('.plan-steckbrief')).backgroundColor);
  if (L.lage !== 'breit') { await tippeAuf(page, '.plan-legendeknopf'); await warte(250); }
  const farben = async () => page.evaluate(() => {
    const st = (s) => getComputedStyle(document.querySelector(s));
    const hell = (farbe) => { const [r, g, b] = farbe.match(/\d+(\.\d+)?/g).map(Number); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; };
    return {
      dunkel: matchMedia('(prefers-color-scheme: dark)').matches,
      blatt: st('#plan').backgroundColor, schema: st('#plan').colorScheme,
      legende: st('.plan-legende').backgroundColor, knopf: st('.plan-legendeknopf').backgroundColor,
      papier: document.querySelector('.plan-plan svg .pb-papier').getAttribute('fill'),
      nameHell: hell(st('.plan-titel__name').color), legendeTextHell: hell(st('.plan-legende__text').color),
    };
  });
  const skizze = await farben();
  await foto(page, `${L.kurz}-dunkel-skizze`);
  await setzeStil(page, 'sauber');
  const sauber = await farben();
  await setzeStil(page, 'skizze');
  pruefe(`A10 ${L.name}: dunkles System – Blatt, Karten (Legende, Steckbrief) und Knöpfe bleiben hell, die Schrift dunkel (Skizze und Sauber)`,
    skizze.dunkel && skizze.schema === 'light' && skizze.blatt === 'rgb(245, 239, 224)' && skizze.papier === '#f5efe0' && sauber.blatt === 'rgb(251, 250, 247)' && sauber.papier === '#fbfaf7' &&
    steckbriefFarbe === 'rgb(255, 255, 255)' &&
    [skizze, sauber].every((f) => f.legende === 'rgb(255, 255, 255)' && f.knopf === 'rgb(255, 255, 255)' && f.nameHell < 0.3 && f.legendeTextHell < 0.3),
    JSON.stringify({ skizze, sauber, steckbriefFarbe }));
}

// =========================================================================
// Teil 10 – Schrift (A14): Die Etiketten stehen wirklich in „Caveat
// Variable“ (Skizze) bzw. „Geist Variable“ (Sauber)
// -------------------------------------------------------------------------
// document.fonts.check allein genügt nicht: Es meldet auch dann „ja“, wenn
// eine Schrift gar nicht angemeldet ist. Darum dazu:
//  - Die Schrift ist geladen, und die Etiketten verlangen sie.
//  - Jedes Etikett ist im Browser genau so breit wie derselbe Text in der
//    reinen Schrift, ohne Ersatz (±0,5 %) – es steht also in ihr.
//  - Jedes Etikett ist höchstens so breit, wie die Tabelle der
//    Schriftbreiten (src/schriftmasse.js) schätzt – sonst könnten sich
//    Etiketten überdecken. (Die Tabelle rechnet mit 3 % Zuschlag und ohne
//    Unterschneidung; im Browser ist ein Etikett darum 0,94 bis 0,98 so
//    breit. Unter 0,92 stimmte etwas mit der Tabelle nicht.)
// In der Skizze trennt schon die Breite die Handschrift von jeder
// Ersatzschrift (Caveat höchstens 0,98 der Tabelle, Ersatz ab 1,08); in
// „Sauber“ ist eine Ersatzschrift fast gleich breit wie Geist – dort zeigt
// es der Vergleich mit der reinen Schrift.
// =========================================================================
async function teilSchrift(page) {
  const L = page.L;
  await oeffne(page, 'beispiel');
  for (const stil of ['skizze', 'sauber']) {
    await setzeStil(page, stil);
    const s = await page.evaluate(async (stil) => {
      const pb = await import('/src/planblatt.js');
      const familie = stil === 'skizze' ? 'Caveat Variable' : 'Geist Variable';
      const flaechen = [...document.fonts].filter((f) => f.family.replace(/["']/g, '') === familie);
      const svg = document.querySelector('.plan-plan svg');
      const texte = [...svg.querySelectorAll('.pb-schrift text')].map((t) => {
        const groesse = Number(t.getAttribute('font-size')), gewicht = Number(t.getAttribute('font-weight'));
        // derselbe Text in der reinen Schrift (ohne Ersatzschrift dahinter)
        const rein = t.cloneNode(true);
        rein.setAttribute('font-family', `"${familie}"`);
        t.parentNode.append(rein);
        const breite = t.getComputedTextLength(), reinBreite = rein.getComputedTextLength();
        rein.remove();
        return { text: t.textContent, familie: getComputedStyle(t).fontFamily, wieRein: breite / reinBreite, verhaeltnis: breite / pb.textBreite(t.textContent, stil, [groesse, gewicht]) };
      });
      const name = document.querySelector('.plan-titel__name');
      return {
        familie, geladen: flaechen.some((f) => f.status === 'loaded'), check: document.fonts.check(`500 16px "${familie}"`),
        texte: texte.length, falscheFamilie: texte.filter((t) => !t.familie.startsWith(`"${familie}"`)).map((t) => t.text),
        verhaeltnisse: texte.map((t) => t.verhaeltnis), ausreisser: texte.filter((t) => t.verhaeltnis > 1.0005 || t.verhaeltnis < 0.92).map((t) => `${t.text}: ${t.verhaeltnis.toFixed(3)}`),
        nichtRein: texte.filter((t) => Math.abs(t.wieRein - 1) > 0.005).map((t) => `${t.text}: ${t.wieRein.toFixed(4)}`),
        kopf: getComputedStyle(name).fontFamily,
      };
    }, stil);
    const v = s.verhaeltnisse;
    pruefe(`A14 ${L.name} (${stil}): Etiketten und Kopf in „${s.familie}“ – geladen, verlangt, jedes Etikett so breit wie in der reinen Schrift und höchstens so breit wie geschätzt (Browser ÷ Tabelle ${Math.min(...v).toFixed(3)} … ${Math.max(...v).toFixed(3)}, erlaubt 0,92 … 1,00)`, s.geladen && s.check && s.texte > 0 && s.falscheFamilie.length === 0 && s.nichtRein.length === 0 && s.ausreisser.length === 0 && s.kopf.startsWith(`"${s.familie}"`), JSON.stringify({ geladen: s.geladen, check: s.check, falsch: s.falscheFamilie.slice(0, 3), nichtRein: s.nichtRein.slice(0, 3), ausreisser: s.ausreisser.slice(0, 4), kopf: s.kopf }));
  }
  await setzeStil(page, 'skizze');
}

// =========================================================================
// Teil 11 – Farbsehschwäche (A15): Bildschirmfotos für die Durchsicht
// -------------------------------------------------------------------------
// Legende und Beispielgarten je Stil – normal und mit nachgestellter
// Protanopie, Deuteranopie und Tritanopie (Chromium,
// Emulation.setEmulatedVisionDeficiency). Ob sich alle Typen in Farbe oder
// Symbol unterscheiden, rechnet tests/planblatt.test.mjs (Z12) nach; die
// Bilder sind für die Durchsicht mit der Nutzerin (Vorschau, D7).
// =========================================================================
const SICHTEN = [['none', 'normal'], ['protanopia', 'protanopie'], ['deuteranopia', 'deuteranopie'], ['tritanopia', 'tritanopie']];
async function teilFarbsehschwaeche(page) {
  const L = page.L;
  await oeffne(page, 'beispiel');
  if (L.lage !== 'breit') { await tippeAuf(page, '.plan-legendeknopf'); await warte(250); }
  const bilder = [];
  for (const stil of ['skizze', 'sauber']) {
    await setzeStil(page, stil);
    if (L.lage !== 'breit' && !(await karten(page)).legende) { await tippeAuf(page, '.plan-legendeknopf'); await warte(250); }
    for (const [art, name] of SICHTEN) {
      await page.cdp.send('Emulation.setEmulatedVisionDeficiency', { type: art });
      await warte(250);
      const datei = path.join(AUSGABE, `planansicht-a15-${L.kurz}-${stil}-${name}.png`);
      const puffer = await page.screenshot({ path: datei });
      bilder.push({ stil, name, datei, puffer });
    }
    await page.cdp.send('Emulation.setEmulatedVisionDeficiency', { type: 'none' });
  }
  await setzeStil(page, 'skizze');
  const verschieden = bilder.filter((b) => b.name !== 'normal').every((b) => !b.puffer.equals(bilder.find((n) => n.stil === b.stil && n.name === 'normal').puffer));
  const k = await karten(page);
  pruefe(`A15 ${L.name}: 8 Bildschirmfotos (Skizze und Sauber; normal, Protanopie, Deuteranopie, Tritanopie) mit Legende und Beispielgarten – die nachgestellten weichen vom normalen ab`, bilder.length === 8 && bilder.every((b) => fs.existsSync(b.datei) && fs.statSync(b.datei).size > 10000) && verschieden && k.legende, bilder.map((b) => path.basename(b.datei)).join(', '));
}

// =========================================================================
// Ablauf
// =========================================================================
(async () => {
  // Zuerst: Sind rough.js und die Handschrift Caveat da? Sonst steht hier
  // auf Deutsch, was zu tun ist (mit dem genauen Befehl), und der Test endet.
  const { stellePlanPaketeSicher } = await import('./plan-pakete.mjs');
  stellePlanPaketeSicher();

  // Kein Netz: Der Browser findet keinen anderen Server als den
  // Entwicklungsserver (jede andere Adresse ist „nicht gefunden“).
  const browser = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost', '--no-proxy-server'] });
  console.log(`Testseite ${SEITE} – Chromium ${browser.version()}\nBildschirmfotos: ${AUSGABE}`);

  // Ein Teil des Tests: frische Seite (eigener Kontext), Ablauf, am Ende die
  // Prüfungen von A11 (Fehler der Seite, fremde Anfragen, Speicher).
  async function teil(nr, name, deckt, L, optionen, ablauf) {
    if (NUR.length && !deckt.some((a) => NUR.includes(a)) && !NUR.includes('T' + String(nr).toUpperCase())) return;
    console.log(`\n--- Teil ${nr}: ${name} (${deckt.join(', ')}) ---`);
    let page;
    try {
      page = await neueSeite(browser, L, optionen);
    } catch (e) {
      pruefe(`Teil ${nr}: die Testseite lädt`, false, String(e && e.message ? e.message : e).split('\n')[0]);
      return;
    }
    let vorher = null;
    try {
      vorher = await speicherStand(page);
      await ablauf(page);
    } catch (e) {
      pruefe(`Teil ${nr} läuft ohne Abbruch durch`, false, String(e && e.message ? e.message : e).split('\n')[0]);
      await page.screenshot({ path: path.join(AUSGABE, `planansicht-abbruch-teil-${nr}.png`) }).catch(() => {});
    }
    await warte(500); // auch späte Fehler noch mitnehmen
    const nachher = await speicherStand(page).catch(() => null);
    pruefe(`A11 Teil ${nr}: keine Seitenfehler, keine Warnungen, kein unerwartetes Browser-Fenster`, page.fehler.length === 0, page.fehler.slice(0, 5).join(' | '));
    const speicherGleich = !!vorher && !!nachher && vorher.local === nachher.local && vorher.session === nachher.session;
    const gaertenGleich = !!vorher && !!nachher && vorher.gaerten.every((g, i) => g === nachher.gaerten[i]);
    pruefe(`A11 Teil ${nr}: keine Anfragen an fremde Server; localStorage, sessionStorage und die Gärten unverändert`, page.fremd.length === 0 && speicherGleich && gaertenGleich, JSON.stringify({ fremd: page.fremd.slice(0, 3), speicherGleich, gaertenGleich }));
    await page.context().close();
  }

  // Teil 1: je Fenstergröße
  for (const [i, L] of LAGEN.entries()) {
    await teil(`1.${i + 1}`, `Öffnen, Kopf, Knöpfe, Karten, Emoji – ${L.name} (${L.w} × ${L.h})`, ['A1', 'A2', 'A3', 'A6', 'A9', 'A13', 'A16'], L, {}, teilBlatt);
  }
  if (!NUR.length || NUR.includes('A16')) {
    pruefe(`A16 das Emoji-Etikett („${'\u{1F1E9}\u{1F1EA} \u{1F468}\u200D\u{1F469}\u200D\u{1F467} \u{1F44D}\u{1F3FD} Beet'} · 32 m²“) steht in jedem Stil mindestens einmal auf dem Blatt (sonst prüfte A16 nichts) – Skizze: ${emojiGesetzt.skizze.join(', ') || 'nirgends'}; Sauber: ${emojiGesetzt.sauber.join(', ') || 'nirgends'}`, emojiGesetzt.skizze.length > 0 && emojiGesetzt.sauber.length > 0);
  }
  // Teil 2: Steckbriefe
  await teil(2, 'Steckbriefe – iPhone SE', ['A3'], lage('se'), {}, teilSteckbriefe);
  await teil('2b', 'Steckbriefe – Rechner', ['A3'], lage('rechner'), {}, teilSteckbriefe);
  // Teil 3: Zoomen mit zwei Fingern, Zoom-Hinweis
  await teil(3, 'Zoomen mit zwei Fingern – iPhone 13', ['A4', 'A6', 'A13'], lage('i13'), {}, teilZoomen);
  await teil('3b', 'Zoomen mit zwei Fingern – iPhone SE quer', ['A4', 'A6', 'A13'], lage('se-quer'), {}, teilZoomen);
  await teil('3c', 'Zoom-Hinweis – iPhone 13', ['A6', 'A13'], lage('i13'), {}, teilZoomHinweis);
  await teil('3d', 'Zoom-Hinweis und Legende – Tablet quer mit Finger', ['A6', 'A13'], { name: 'Tablet quer', kurz: 'tablet', w: 1024, h: 768, finger: true, lage: 'breit' }, {}, teilTablet);
  // Teil 4: Ziehen nach dem Zoomen (Pixeldichte 3 wie in der Messung)
  await teil(4, 'Ziehen nach dem Zoomen – iPhone 13, Pixeldichte 3', ['A4B'], lage('i13'), { dpr: 3 }, teilZiehen);
  // Teil 5: Rechner
  await teil(5, 'Maus und Tasten, Zeiten – Rechner', ['A5', 'A12', 'A13'], lage('rechner'), {}, teilRechner);
  await teil('5b', 'Maus und Tasten – Fenster 800 × 500', ['A5', 'A13'], lage('800x500'), {}, (page) => teilRechner(page, { zeiten: false }));
  // Teil 6: Zeiten am Handy
  await teil(6, 'Neu zeichnen nach einer Geste – iPhone SE', ['A12'], lage('se'), {}, teilNeuZeichnen);
  await teil('6b', 'Großer und riesiger Garten – iPhone 13', ['A12'], lage('i13'), {}, async (page) => { await oeffne(page, 'beispiel'); await zeitenGrosserGaerten(page); });
  // Teil 7: Schließen und Verlauf
  await teil(7, 'Schließen und Verlauf – Rechner', ['A7'], lage('rechner'), {}, teilSchliessen);
  await teil('7b', 'Schließen und Verlauf – iPhone SE quer', ['A7'], lage('se-quer'), {}, teilSchliessen);
  await teil('7c', 'Schließen und Verlauf – iPhone 13', ['A7'], lage('i13'), {}, teilSchliessen);
  // Teil 8: Drehen und Fenstergröße
  await teil(8, 'Drehen – iPhone 13', ['A8'], lage('i13'), {}, (page) => teilDrehen(page, { width: 844, height: 390 }));
  await teil('8b', 'Drehen – iPhone SE', ['A8'], lage('se'), {}, (page) => teilDrehen(page, { width: 568, height: 320 }));
  await teil('8c', 'Fenstergröße – Rechner', ['A8'], lage('rechner'), {}, (page) => teilDrehen(page, { width: 800, height: 500 }));
  // Teil 9: dunkles System
  await teil(9, 'Dunkles System – iPhone 13', ['A10'], lage('i13'), { dunkel: true }, teilDunkel);
  await teil('9b', 'Dunkles System – Rechner', ['A10'], lage('rechner'), { dunkel: true }, teilDunkel);
  // Teil 10: Schrift
  await teil(10, 'Schrift – iPhone 13', ['A14'], lage('i13'), {}, teilSchrift);
  await teil('10b', 'Schrift – Rechner', ['A14'], lage('rechner'), {}, teilSchrift);
  // Teil 11: Farbsehschwäche (Bildschirmfotos)
  await teil(11, 'Farbsehschwäche – Rechner', ['A15'], lage('rechner'), {}, teilFarbsehschwaeche);
  await teil('11b', 'Farbsehschwäche – iPhone 13', ['A15'], lage('i13'), {}, teilFarbsehschwaeche);

  await browser.close();
  if (messwerte.length) console.log('\nMesswerte:\n  ' + messwerte.join('\n  '));
  const bad = ergebnisse.filter((e) => !e.ok);
  console.log(`\nERGEBNIS: ${ergebnisse.length - bad.length} von ${ergebnisse.length} Prüfungen bestanden` + (bad.length ? ' – FEHLER: ' + bad.map((b) => b.name).join(' ; ') : ''));
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
