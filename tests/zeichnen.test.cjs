// =========================================================================
// Browser-Test „Zeichnen“ (Desktop + Handy-Format)
// -------------------------------------------------------------------------
// Prüft die Werkzeuge, mit denen sich ein Garten so einzeichnen lässt, wie er
// wirklich ist:
//
//   U  Rückgängig und Wiederholen – über die beiden runden Knöpfe und über
//      die Tastatur (Strg + Z, Strg + Y); dazu der Hinweis, wenn der
//      Rest-Rasen wegfällt, weil nichts mehr frei ist.
//
// Der Test braucht kein Netz: Luftbild und Kataster sind blockiert, die
// Adresssuche ist nachgestellt. Geprüft wird an einem erfundenen Grundstück
// (40 m × 30 m), das vorab als Garten im Speicher liegt und aus „Meine
// Gärten“ geöffnet wird – das Kataster wird dabei nicht gefragt.
//
// Stellen auf der Karte werden in Metern auf diesem Grundstück angegeben
// (x nach Osten 0 … 40, y nach Norden 0 … 30) und über die Maße des
// Grundstücks in Bildpunkte umgerechnet. So hängt der Test nicht davon ab,
// wo genau das Grundstück auf dem Bildschirm liegt.
//
// Der Test besteht aus Teilen, jeder mit einer frischen Seite.
// Aufruf: node tests/zeichnen.test.cjs http://127.0.0.1:5173/   (siehe browser.cjs)
// Nur einzelne Teile: … http://127.0.0.1:5173/ 1,2
// =========================================================================
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
// Bildschirmfotos landen in tests/ausgabe/ (nicht im Git).
const AUSGABE = path.join(__dirname, 'ausgabe');
fs.mkdirSync(AUSGABE, { recursive: true });
process.chdir(AUSGABE);
const URL_APP = process.argv[2] || 'http://127.0.0.1:5173/';
const NUR = (process.argv[3] || '').split(',').map(Number).filter(Boolean);
const ergebnisse = [];
const pruefe = (name, ok, detail = '') => { ergebnisse.push({ name, ok: !!ok }); console.log((ok ? 'OK    ' : 'FEHLER') + ' ' + name + (detail ? '  -> ' + detail : '')); };
const kopie = (x) => JSON.parse(JSON.stringify(x));

// -------------------------------------------------------------------------
// Das erfundene Grundstück und sein Garten
// -------------------------------------------------------------------------
// 40 m × 30 m im Messnetz des Katasters (UTM32), bei Rheda-Wiedenbrück.
const OST0 = 451000, NORD0 = 5744500;
const BREITE = 40, TIEFE = 30;
const FLURSTUECK = { id: 'TEST-0001', info: 'Flurstück 1, Flur 1, Gemarkung Probe', lage: 'Probeweg 1', amtlicheFlaeche: 1203, ring25832: [[OST0, NORD0], [OST0 + BREITE, NORD0], [OST0 + BREITE, NORD0 + TIEFE], [OST0, NORD0 + TIEFE], [OST0, NORD0]] };
const garten = (objekte = [], mehr = {}) => ({ format: 'gruenriss-garten', version: 2, id: 'g-probe', name: 'Probegarten', geaendert: 1765000000000, flurstuecke: [kopie(FLURSTUECK)], objekte, ...mehr });

// Texte der App, die hier wörtlich geprüft werden.
const HINWEIS_ZURUECK = 'Die letzte Änderung ist zurückgenommen.';
const HINWEIS_WIEDER = 'Die Änderung ist wiederhergestellt.';
const HINWEIS_REST_WEG = 'Es ist nichts mehr frei – der Rest-Rasen ist deshalb weggefallen. „Rückgängig“ holt ihn zurück.';

// -------------------------------------------------------------------------
// Kleine Helfer
// -------------------------------------------------------------------------
// „1.716 m²“ -> 1716
const zahl = (text) => parseInt(String(text).replace(/\./g, '').replace(/[^\d-]/g, ''), 10);
// „⌀ 9,9 m“ -> 9.9
const kommazahl = (text) => parseFloat(String(text).replace(/\./g, '').replace(/[^\d,]/g, '').replace(',', '.'));
const etwa = (a, b, spiel = 1) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= spiel;
// Überlappen sich zwei Rechtecke { l, o, r, u }?
const ueberlappt = (a, b) => !!a && !!b && a.l < b.r && b.l < a.r && a.o < b.u && b.o < a.u;
const texte = (werte) => werte.map((w) => w.text).join(', ');
// Fehlermeldungen der Konsole, die zum Testaufbau gehören: Das Luftbild ist
// blockiert, die Karte meldet deshalb jede Kachel als nicht ladbar.
const harmlos = (text) => /Failed to load resource|net::ERR_/.test(text) || (/Failed to fetch/.test(text) && /maplibre/.test(text));

// -------------------------------------------------------------------------
// Eine frische Seite mit allem, was die Prüfungen brauchen
// -------------------------------------------------------------------------
async function neueSeite(browser, optionen = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...optionen });
  const page = await ctx.newPage();
  page.setDefaultTimeout(12000); // hängt ein Schritt, soll der Test nicht lange warten

  // Fehler der Seite: jeder zählt am Ende des Teils als gescheiterte Prüfung
  // – auch die Warnung, mit der die App meldet, dass sich eine Fläche nicht
  // berechnen ließ.
  page.fehler = [];
  page.on('pageerror', (e) => page.fehler.push('Seitenfehler: ' + e.message));
  page.on('console', (m) => {
    const text = m.text();
    if (m.type() === 'error' && !harmlos(text)) page.fehler.push('Konsole: ' + text.split('\n')[0].slice(0, 200));
    if (m.type() === 'warning' && /ließ sich nicht berechnen/.test(text)) page.fehler.push('Warnung: ' + text.split('\n')[0].slice(0, 200));
  });
  // Dieser Test erwartet kein Fenster des Browsers („OK / Abbrechen“).
  page.on('dialog', async (d) => { page.fehler.push(`Unerwartetes Browser-Fenster (${d.type()}): ${d.message()}`); try { await d.dismiss(); } catch (e) { /* Seite schon zu */ } });

  // Kein Netz: Luftbild und Kataster blockiert (und gezählt), Adresssuche
  // nachgestellt (und gezählt).
  page.netz = { kataster: 0, suche: 0 };
  await page.route('**/www.wms.nrw.de/**', (r) => r.abort());
  await page.route('**/www.wfs.nrw.de/**', (r) => { page.netz.kataster++; r.abort(); });
  await page.route('**/nominatim.openstreetmap.org/**', (r) => { page.netz.suche++; r.fulfill({ contentType: 'application/json', body: '[]' }); });

  // Am Handy tippen, am Desktop klicken.
  const handy = !!optionen.hasTouch;
  page.tippe = (sel) => (handy ? page.tap(sel) : page.click(sel));
  page.tippeAuf = (x, y) => (handy ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));

  // Kleine Abfragen der Oberfläche.
  page.text = (sel) => page.evaluate((s) => (document.querySelector(s) || {}).innerText || '', sel);
  page.sichtbar = (sel) => page.evaluate((s) => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0; }, sel);
  page.hinweis = () => page.text('#ed-hint');
  // Wo liegt ein Element? { l, o, r, u, b, h } = links, oben, rechts, unten, Breite, Höhe (null = nicht zu sehen).
  page.rahmen = (sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { l: Math.round(r.left), o: Math.round(r.top), r: Math.round(r.right), u: Math.round(r.bottom), b: Math.round(r.width), h: Math.round(r.height) }; }, sel);
  // Ein Knopf: zu sehen? bedienbar? { da, an }
  page.knopf = (sel) => page.evaluate((s) => { const e = document.querySelector(s); return { da: !!e && e.getClientRects().length > 0, an: !!e && e.disabled !== true }; }, sel);
  // Die beiden runden Knöpfe in Kurzform: „an/aus“ für Rückgängig/Wiederholen.
  page.verlauf = async () => { const z = await page.knopf('#ed-zurueck'); const v = await page.knopf('#ed-vor'); return `${z.da && z.an ? 'an' : 'aus'}/${v.da && v.an ? 'an' : 'aus'}`; };
  // Die Etiketten der Objekte auf der Karte (Fläche bzw. Durchmesser): Text und Lage.
  page.werte = () => page.evaluate(() => [...document.querySelectorAll('.masslabel--wert')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { text: e.textContent, x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; }));
  // Die Seitenlängen auf der Karte (Grundstück und ausgewähltes Objekt): Text und Lage.
  page.seiten = () => page.evaluate(() => [...document.querySelectorAll('.masslabel')].filter((e) => !e.classList.contains('masslabel--wert') && !e.classList.contains('masslabel--flaeche') && e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { text: e.textContent, x: r.left + r.width / 2, y: r.top + r.height / 2 }; }));
  // Die Griffe des ausgewählten Objekts.
  page.griffe = () => page.evaluate(() => [...document.querySelectorAll('.ed-griff')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { verschieben: e.classList.contains('ed-griff--move'), radius: e.classList.contains('ed-griff--radius'), x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; }));
  page.warteAufEditor = async () => { await page.waitForFunction(() => !document.getElementById('ed-toolbar').hidden); await page.waitForTimeout(700); };
  // Der gespeicherte Garten.
  page.garten = (id = 'g-probe') => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), 'gruenriss:garten:' + id);

  // Meter auf dem Grundstück -> Bildpunkte. Berechnet aus den vier
  // Seitenlängen des Grundstücks (sie stehen an den Seitenmitten). Nur
  // aufrufen, solange kein Objekt ausgewählt ist (sonst kämen dessen
  // Seitenlängen dazu) und die Karte ruht.
  page.messeGrundstueck = async () => {
    const s = await page.seiten();
    if (s.length !== 4) throw new Error(`Erwartet: die 4 Seitenlängen des Grundstücks – gefunden: ${s.length}`);
    const nachX = [...s].sort((a, b) => a.x - b.x); const nachY = [...s].sort((a, b) => a.y - b.y);
    const links = nachX[0]; const rechts = nachX[3]; const oben = nachY[0]; const unten = nachY[3];
    const mitte = { x: (links.x + rechts.x + oben.x + unten.x) / 4, y: (links.y + rechts.y + oben.y + unten.y) / 4 };
    const ex = { x: (rechts.x - links.x) / BREITE, y: (rechts.y - links.y) / BREITE };
    const ey = { x: (oben.x - unten.x) / TIEFE, y: (oben.y - unten.y) / TIEFE };
    page.px = (x, y) => [mitte.x + (x - BREITE / 2) * ex.x + (y - TIEFE / 2) * ey.x, mitte.y + (x - BREITE / 2) * ex.y + (y - TIEFE / 2) * ey.y];
    page.pxJeMeter = Math.hypot(ex.x, ex.y);
  };
  // Auf eine Stelle des Grundstücks tippen (in Metern).
  page.tippeMeter = (x, y) => { const [px, py] = page.px(x, y); return page.tippeAuf(px, py); };
  // Liegt ein Etikett an dieser Stelle des Grundstücks (auf 10 Bildpunkte genau)?
  page.etikettBei = async (x, y) => { const [px, py] = page.px(x, y); const w = (await page.werte()).find((e) => Math.abs(e.x - px) <= 10 && Math.abs(e.y - py) <= 10); return w ? w.text : ''; };
  // Ein Stück aus der Karte herauszoomen (Mausrad über dem Grundstück) und
  // das Grundstück neu ausmessen – dann ist rundherum Platz.
  page.zoomeHeraus = async () => {
    const [x, y] = page.px(BREITE / 2, TIEFE / 2);
    await page.mouse.move(x, y); await page.mouse.wheel(0, 300); await page.waitForTimeout(1200);
    await page.messeGrundstueck();
  };
  // Mit der Maus ziehen: von Bildpunkt zu Bildpunkt.
  page.ziehe = async (von, nach) => {
    await page.mouse.move(von[0], von[1]); await page.mouse.down();
    await page.mouse.move(von[0] + 4, von[1] + 4, { steps: 2 });
    await page.mouse.move(nach[0], nach[1], { steps: 8 });
    await page.mouse.up(); await page.waitForTimeout(450);
  };
  return page;
}

// Füllt den Speicher, bevor die Seite zum ersten Mal lädt (nicht noch einmal
// beim Neuladen).
async function saeen(page, gaerten) {
  await page.addInitScript((liste) => {
    if (localStorage.getItem('test:gesaet')) return;
    localStorage.setItem('test:gesaet', '1');
    for (const g of liste) localStorage.setItem('gruenriss:garten:' + g.id, JSON.stringify(g));
  }, gaerten);
}

// Den Probegarten aus „Meine Gärten“ öffnen und das Grundstück ausmessen.
async function oeffneGarten(page, gaerten = [garten()]) {
  await saeen(page, gaerten);
  await page.goto(URL_APP); await page.waitForTimeout(1200);
  await page.tippe('.garten__oeffnen:has-text("Probegarten")'); await page.warteAufEditor(); await page.waitForTimeout(300);
  await page.messeGrundstueck();
}

// -------------------------------------------------------------------------
// Zeichnen und Bearbeiten im Editor
// -------------------------------------------------------------------------
// Eine Fläche als Rechteck zeichnen (Ecken in Metern). Danach ist die neue
// Fläche ausgewählt.
async function zeichneRechteck(page, typ, ecke1, ecke2) {
  await page.tippe(`.chip[data-typ="${typ}"]`); await page.waitForTimeout(150);
  await page.tippe('#ed-form-rechteck');
  await page.tippeMeter(ecke1[0], ecke1[1]); await page.waitForTimeout(150);
  await page.tippeMeter(ecke2[0], ecke2[1]); await page.waitForTimeout(400);
}
// Die Bearbeitung mit „Fertig“ abschließen.
async function fertig(page) { await page.tippe('#ed-confirm'); await page.waitForTimeout(250); }
// „Rückgängig“ bzw. „Wiederholen“ drücken.
async function zurueck(page) { await page.tippe('#ed-zurueck'); await page.waitForTimeout(350); }
async function vor(page) { await page.tippe('#ed-vor'); await page.waitForTimeout(350); }

(async () => {
  const browser = await chromium.launch();

  // Ein Teil des Tests: frische Seite, Ablauf, am Ende die Fehler der Seite.
  async function teil(nr, name, optionen, ablauf) {
    if (NUR.length && !NUR.includes(nr)) return;
    console.log(`\n--- Teil ${nr}: ${name} ---`);
    const page = await neueSeite(browser, optionen);
    try {
      await ablauf(page);
    } catch (e) {
      pruefe(`Teil ${nr} läuft ohne Abbruch durch`, false, String(e && e.message ? e.message : e).split('\n')[0]);
      await page.screenshot({ path: `abbruch-zeichnen-teil-${nr}.png` }).catch(() => {});
    }
    await page.waitForTimeout(500).catch(() => {}); // auch späte Fehler noch mitnehmen
    pruefe(`Teil ${nr}: keine Fehler auf der Seite, kein unerwartetes Browser-Fenster, keine Anfrage ans Kataster`, page.fehler.length === 0 && page.netz.kataster === 0, page.fehler.join(' | ') + (page.netz.kataster ? ` | ${page.netz.kataster} Kataster-Anfrage(n)` : ''));
    await page.context().close();
  }

  // =======================================================================
  // Teil 1: Rückgängig und Wiederholen (Desktop)
  // =======================================================================
  await teil(1, 'Rückgängig und Wiederholen (Desktop)', {}, async (page) => {
    // Vorab eine Adresse ins Suchfeld tippen – das Feld wird gleich
    // ausgeblendet; später darf Strg + Z dort nichts auslösen.
    await saeen(page, [garten()]);
    await page.goto(URL_APP); await page.waitForTimeout(1200);
    await page.click('#search-input'); await page.keyboard.type('Mozartstraße', { delay: 15 }); await page.waitForTimeout(900);
    const suchenNachTippen = page.netz.suche;
    await page.click('#gaerten-knopf'); await page.waitForTimeout(300);
    await page.click('.garten__oeffnen:has-text("Probegarten")'); await page.warteAufEditor(); await page.waitForTimeout(300);
    await page.messeGrundstueck();

    // ---- die beiden Knöpfe ----
    const kz = await page.rahmen('#ed-zurueck'); const kv = await page.rahmen('#ed-vor'); const leiste = await page.rahmen('#ed-toolbar');
    pruefe('U1 Im offenen Editor stehen „Rückgängig“ und „Wiederholen“ als runde Knöpfe über der rechten Ecke der Werkzeugleiste (44 px, daumengroß)', !!kz && !!kv && kz.b === 44 && kz.h === 44 && kv.b === 44 && kv.h === 44 && kz.u <= leiste.o && kv.u <= leiste.o && leiste.o - kv.u <= 12 && kv.r === leiste.r && kz.r < kv.l, JSON.stringify({ kz, kv, leiste }));
    pruefe('U1 … mit Namen für Vorlese-Programme; am Anfang ist beides nicht bedienbar (nichts zurückzunehmen)', (await page.getAttribute('#ed-zurueck', 'aria-label')) === 'Rückgängig' && (await page.getAttribute('#ed-vor', 'aria-label')) === 'Wiederholen' && (await page.verlauf()) === 'aus/aus', await page.verlauf());

    // ---- eine Fläche zeichnen, zurücknehmen, wiederholen ----
    await zeichneRechteck(page, 'terrasse', [5, 5], [15, 12]);
    await fertig(page);
    const terrasse = (await page.garten()).objekte[0];
    pruefe('U2 Eine Terrasse gezeichnet (rund 70 m²): „Rückgängig“ ist jetzt bedienbar, „Wiederholen“ nicht', (await page.werte()).length === 1 && etwa(zahl(await page.etikettBei(10, 8.5)), 70, 2) && (await page.verlauf()) === 'an/aus', texte(await page.werte()) + ' · ' + (await page.verlauf()));
    await zurueck(page);
    pruefe('U2 „Rückgängig“: Die Terrasse ist weg – auf der Karte und im Speicher; die Leiste sagt es', (await page.werte()).length === 0 && (await page.garten()).objekte.length === 0 && (await page.hinweis()) === HINWEIS_ZURUECK, `${(await page.werte()).length} Etiketten, ${(await page.garten()).objekte.length} gespeichert, „${await page.hinweis()}“`);
    pruefe('U2 … jetzt ist „Wiederholen“ bedienbar, „Rückgängig“ nicht mehr', (await page.verlauf()) === 'aus/an', await page.verlauf());
    await vor(page);
    pruefe('U2 „Wiederholen“: Die Terrasse ist wieder da – dieselbe wie vorher (Kennung und Ecken), auch im Speicher', (await page.werte()).length === 1 && JSON.stringify((await page.garten()).objekte) === JSON.stringify([terrasse]) && (await page.hinweis()) === HINWEIS_WIEDER && (await page.verlauf()) === 'an/aus', `„${await page.hinweis()}“ · ${await page.verlauf()}`);

    // ---- Tastatur ----
    await page.keyboard.press('Control+z'); await page.waitForTimeout(350);
    const nachStrgZ = (await page.garten()).objekte.length;
    await page.keyboard.press('Control+y'); await page.waitForTimeout(350);
    const nachStrgY = (await page.garten()).objekte.length;
    await page.keyboard.press('Control+z'); await page.waitForTimeout(350);
    await page.keyboard.press('Control+Shift+z'); await page.waitForTimeout(350);
    pruefe('U3 Tastatur: Strg + Z nimmt zurück, Strg + Y wiederholt – ebenso Strg + Umschalt + Z', nachStrgZ === 0 && nachStrgY === 1 && (await page.garten()).objekte.length === 1, `${nachStrgZ} / ${nachStrgY} / ${(await page.garten()).objekte.length} Objekte`);
    pruefe('U3 … und löst dabei keine Adresssuche im ausgeblendeten Suchfeld aus (früher nahm der Browser dort die Eingabe zurück und suchte)', page.netz.suche === suchenNachTippen && !(await page.sichtbar('#search-input')), `${page.netz.suche} Suchen (nach dem Tippen waren es ${suchenNachTippen})`);

    // ---- ein Baum: setzen, verschieben; jeder Schritt einzeln zurück ----
    await page.click('.chip[data-typ="baum"]'); await page.tippeMeter(30, 20); await page.waitForTimeout(400);
    const griffBaum = (await page.griffe()).find((g) => g.verschieben);
    await page.ziehe([griffBaum.x, griffBaum.y], page.px(34, 24));
    await fertig(page);
    pruefe('U4 Ein Baum gesetzt und an eine andere Stelle gezogen', (await page.etikettBei(34, 24)) === '⌀ 6 m' && (await page.etikettBei(30, 20)) === '', texte(await page.werte()));
    await zurueck(page);
    pruefe('U4 „Rückgängig“ nimmt zuerst nur das Verschieben zurück: Der Baum steht wieder, wo er gesetzt wurde', (await page.etikettBei(30, 20)) === '⌀ 6 m' && (await page.etikettBei(34, 24)) === '' && (await page.werte()).length === 2, texte(await page.werte()));
    await zurueck(page);
    pruefe('U4 … beim zweiten Mal das Setzen: Der Baum ist weg, die Terrasse bleibt', (await page.werte()).length === 1 && (await page.garten()).objekte.length === 1 && (await page.garten()).objekte[0].typ === 'terrasse');
    await vor(page); await vor(page);
    pruefe('U4 Zweimal „Wiederholen“: Der Baum steht wieder an der Stelle, an die er gezogen wurde', (await page.etikettBei(34, 24)) === '⌀ 6 m' && (await page.werte()).length === 2 && (await page.verlauf()) === 'an/aus', texte(await page.werte()));

    // ---- ein ausgewähltes Objekt bleibt beim Zurücknehmen ausgewählt ----
    await page.tippeMeter(34, 24); await page.waitForTimeout(350); // den Baum auswählen
    const rand = (await page.griffe()).find((g) => g.radius);
    await page.ziehe([rand.x, rand.y], [rand.x + 2 * page.pxJeMeter, rand.y]); // 2 m größer
    // (Beim Ziehen mit der Maus zählt jeder Bildpunkt: ± 1 Bildpunkt sind hier ± 0,1 m Durchmesser.)
    const gross = await page.etikettBei(34, 24);
    await zurueck(page);
    const griffeDanach = await page.griffe();
    pruefe('U5 Den Baum größer gezogen (⌀ 10 m) und zurückgenommen: wieder ⌀ 6 m – er bleibt ausgewählt, die Griffe sitzen an der kleinen Krone', etwa(kommazahl(gross), 10, 0.15) && (await page.etikettBei(34, 24)) === '⌀ 6 m' && griffeDanach.length === 2 && Math.abs(griffeDanach.find((g) => g.radius).x - rand.x) <= 2 && (await page.sichtbar('#ed-delete')), `${gross} -> ${await page.etikettBei(34, 24)}, ${griffeDanach.length} Griffe`);
    // Der zurückgeholte Baum lässt sich weiter bearbeiten (die Griffe gehören zum Baum von jetzt).
    const rand2 = griffeDanach.find((g) => g.radius);
    await page.ziehe([rand2.x, rand2.y], [rand2.x + page.pxJeMeter, rand2.y]); // 1 m größer
    pruefe('U5 … und lässt sich gleich weiter bearbeiten (⌀ 8 m, gespeichert)', etwa(kommazahl(await page.etikettBei(34, 24)), 8, 0.15) && etwa((await page.garten()).objekte.find((o) => o.typ === 'baum').radius, 4, 0.1), await page.etikettBei(34, 24));
    pruefe('U5 Nach einer neuen Änderung gibt es nichts mehr zu wiederholen', (await page.verlauf()) === 'an/aus', await page.verlauf());
    await fertig(page);

    // ---- der Rest-Rasen macht mit ----
    await page.click('.chip[data-typ="rasen"]'); await page.click('#ed-rest'); await page.waitForTimeout(400);
    await fertig(page);
    const rasenMitTerrasse = Math.max(...(await page.werte()).map((w) => zahl(w.text)).filter(Number.isFinite));
    await page.tippeMeter(10, 8.5); await page.waitForTimeout(350); // die Terrasse auswählen …
    await page.click('#ed-delete'); await page.waitForTimeout(450); // … und löschen
    const rasenOhne = Math.max(...(await page.werte()).map((w) => zahl(w.text)).filter(Number.isFinite));
    await zurueck(page);
    const rasenWieder = Math.max(...(await page.werte()).map((w) => zahl(w.text)).filter(Number.isFinite));
    pruefe('U6 Rest-Rasen angelegt, Terrasse gelöscht (der Rasen wächst auf 1.200 m²), zurückgenommen: Die Terrasse ist wieder da, der Rasen spart sie wieder aus', etwa(rasenMitTerrasse, 1130, 2) && rasenOhne === 1200 && rasenWieder === rasenMitTerrasse && etwa(zahl(await page.etikettBei(10, 8.5)), 70, 2), `${rasenMitTerrasse} -> ${rasenOhne} -> ${rasenWieder} m²`);
    await zurueck(page);
    pruefe('U6 Noch einmal „Rückgängig“: Der Rest-Rasen ist wieder weg (Terrasse und Baum bleiben)', (await page.garten()).objekte.length === 2 && !(await page.garten()).objekte.some((o) => o.rest));
    await vor(page);
    pruefe('U6 „Wiederholen“ bringt ihn zurück – als Rest-Rasen, der weiter mitrechnet', (await page.garten()).objekte.filter((o) => o.rest === true).length === 1 && Math.max(...(await page.werte()).map((w) => zahl(w.text)).filter(Number.isFinite)) === rasenMitTerrasse);

    // ---- nichts mehr frei: Der Rest-Rasen fällt weg – mit Hinweis ----
    // Ein Pool über das ganze Grundstück (und ein Stück darüber hinaus). Damit
    // die Ecken außerhalb des Grundstücks frei liegen (nicht unter der
    // Werkzeugleiste), wird vorher etwas herausgezoomt.
    await page.zoomeHeraus();
    await zeichneRechteck(page, 'pool', [-1.5, -1.5], [41.5, 31.5]);
    pruefe('U7 Eine Fläche über das ganze Grundstück gezeichnet: Der Rest-Rasen fällt weg, und die Leiste sagt es', !(await page.garten()).objekte.some((o) => o.rest) && (await page.hinweis()) === HINWEIS_REST_WEG, `„${await page.hinweis()}“`);
    await zurueck(page);
    pruefe('U7 „Rückgängig“ holt ihn zurück', (await page.garten()).objekte.filter((o) => o.rest === true).length === 1 && !(await page.garten()).objekte.some((o) => o.typ === 'pool') && (await page.hinweis()) === HINWEIS_ZURUECK);
    await page.screenshot({ path: 'z1-desktop-rueckgaengig.png' });

    // ---- mitten im Zeichnen: „Rückgängig“ nimmt den letzten Punkt zurück ----
    await page.click('.chip[data-typ="beet"]'); await page.click('#ed-form-frei');
    await page.tippeMeter(22, 4); await page.tippeMeter(30, 4); await page.tippeMeter(30, 9); await page.waitForTimeout(200);
    const dreiPunkte = { fertig: await page.sichtbar('#ed-finish'), verlauf: await page.verlauf(), hinweis: await page.hinweis() };
    await zurueck(page);
    const zweiPunkte = { fertig: await page.sichtbar('#ed-finish'), hinweis: await page.hinweis(), gespeichert: (await page.garten()).objekte.length };
    pruefe('U8 Beim freien Zeichnen (drei Ecken gesetzt) nimmt „Rückgängig“ die letzte Ecke zurück – der Plan selbst bleibt; „Wiederholen“ ruht solange', dreiPunkte.fertig && dreiPunkte.verlauf === 'an/aus' && !zweiPunkte.fertig && /^2 Punkt/.test(zweiPunkte.hinweis) && zweiPunkte.gespeichert === 3, `${dreiPunkte.hinweis} -> ${zweiPunkte.hinweis}`);
    await page.keyboard.press('Control+z'); await page.waitForTimeout(250);
    pruefe('U8 … ebenso Strg + Z (noch 1 Punkt)', /^1 Punkt/.test(await page.hinweis()), await page.hinweis());
    await page.click('#ed-cancel'); await page.waitForTimeout(250);

    // ---- Schließen und wieder öffnen: Der Verlauf beginnt neu ----
    const vorSchliessen = await page.verlauf();
    await page.click('#ed-close'); await page.waitForTimeout(500);
    await page.click('#gaerten-knopf').catch(() => {}); await page.waitForTimeout(300);
    if (!(await page.sichtbar('.garten__oeffnen'))) { await page.click('#gaerten-knopf'); await page.waitForTimeout(300); }
    await page.click('.garten__oeffnen:has-text("Probegarten")'); await page.warteAufEditor();
    pruefe('U9 Editor geschlossen und den Garten neu geöffnet: Der Verlauf beginnt von vorn (nichts zurückzunehmen), der Plan ist unverändert', vorSchliessen.startsWith('an/') && (await page.verlauf()) === 'aus/aus' && (await page.garten()).objekte.length === 3 && (await page.werte()).length === 3, `${vorSchliessen} -> ${await page.verlauf()}`);
  });

  // =======================================================================
  // Teil 2: Rückgängig am Handy (hochkant)
  // =======================================================================
  await teil(2, 'Rückgängig am Handy', { ...devices['iPhone 13'] }, async (page) => {
    await oeffneGarten(page);
    const kz = await page.rahmen('#ed-zurueck'); const kv = await page.rahmen('#ed-vor'); const leiste = await page.rahmen('#ed-toolbar'); const karte = await page.rahmen('#bilanz');
    const bild = page.viewportSize();
    pruefe('U1 Handy: Die beiden runden Knöpfe stehen über der Werkzeugleiste, ganz im Bild, 44 px groß – und verdecken weder Leiste noch Flächenbilanz', !!kz && !!kv && kz.b === 44 && kz.h === 44 && kv.b === 44 && kz.l >= 0 && kv.r <= bild.width && kz.u <= leiste.o && !ueberlappt(kz, karte) && !ueberlappt(kv, karte) && !ueberlappt(kz, kv), JSON.stringify({ kz, kv, leiste }));
    // Das Grundstück liegt nach dem Öffnen nicht unter den Knöpfen.
    const masse = await page.seiten();
    const unterKnopf = masse.filter((m) => [kz, kv].some((k) => m.x > k.l - 4 && m.x < k.r + 4 && m.y > k.o - 4 && m.y < k.u + 4)).length;
    pruefe('U1 Handy: Das Grundstück liegt nach dem Öffnen nicht unter den Knöpfen', masse.length === 4 && unterKnopf === 0 && Math.max(...masse.map((m) => m.y)) < kz.o, `unterstes Maß bei ${Math.round(Math.max(...masse.map((m) => m.y)))} px, Knöpfe ab ${kz.o} px`);

    await page.tap('.chip[data-typ="baum"]'); await page.tippeMeter(12, 15); await page.waitForTimeout(400);
    await fertig(page);
    await page.tap('.chip[data-typ="baum"]'); await page.tippeMeter(28, 15); await page.waitForTimeout(400);
    await fertig(page);
    pruefe('U2 Handy: zwei Bäume gesetzt', (await page.werte()).length === 2 && (await page.verlauf()) === 'an/aus', texte(await page.werte()));
    await zurueck(page);
    pruefe('U2 Handy: Ein Tipp auf „Rückgängig“ nimmt den zweiten Baum zurück', (await page.werte()).length === 1 && (await page.etikettBei(12, 15)) === '⌀ 6 m' && (await page.hinweis()) === HINWEIS_ZURUECK && (await page.verlauf()) === 'an/an', texte(await page.werte()));
    await vor(page);
    pruefe('U2 Handy: „Wiederholen“ bringt ihn zurück', (await page.werte()).length === 2 && (await page.etikettBei(28, 15)) === '⌀ 6 m' && (await page.garten()).objekte.length === 2);
    await page.screenshot({ path: 'z2-handy-rueckgaengig.png' });
  });

  const bad = ergebnisse.filter((e) => !e.ok);
  console.log(`\nERGEBNIS: ${ergebnisse.length - bad.length} von ${ergebnisse.length} Prüfungen bestanden` + (bad.length ? ' – FEHLER: ' + bad.map((b) => b.name).join(' ; ') : ''));
  await browser.close();
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error('SKRIPTFEHLER', e); process.exit(1); });
