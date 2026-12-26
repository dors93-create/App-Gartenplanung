// =========================================================================
// Browser-Test „Rasen und Bilanz“ (Desktop + Handy-Format)
// -------------------------------------------------------------------------
// Prüft zwei Dinge, die zusammengehören:
//
//   1. Den Rest-Rasen: den Rasen aus „Restfläche als Rasen“ bzw. „Automatisch
//      erfassen“. Er füllt die freie Fläche des Grundstücks und passt sich
//      selbst an, sobald etwas eingezeichnet, gezogen oder gelöscht wird.
//      Ältere Gärten (ihr Rasen kannte das noch nicht) werden beim Öffnen
//      umgestellt – ohne dass das bloße Öffnen etwas speichert.
//   2. Die Flächenbilanz: die Karte oben im Editor, die zeigt, wie sich das
//      Grundstück aufteilt (Bebaut, Befestigt, Wasser, Grün, Noch offen) –
//      samt der amtlichen Fläche, auch im unteren Bedienfeld. Eine Hecke
//      zählt darin mit ihrem Band als Grün, auch beim Ziehen am Griff für
//      ihre Breite (Teil 12).
//
// Luftbild blockiert, Adresssuche nachgestellt. Das Kataster ist echt, jede
// Abfrage geht aber nur EINMAL hinaus (drei in diesem Test): Die Antwort wird
// gemerkt und bei der nächsten gleichen Abfrage wieder verwendet.
// Ist das Kataster nicht erreichbar (oder KATASTER=nachbau), antwortet statt
// seiner der Nachbau mit erfundenen Grundstücken (tests/kataster-nachbau.cjs):
// Dann gelten für Flurstück A die Werte der erfundenen Welt (Fläche,
// amtliche Fläche, Lage), und die Prüfungen, die von ihnen abhängen, tragen
// den Vermerk „[Nachbau]“.
//
// Der Test besteht aus Teilen, jeder mit einer frischen Seite. Teil 1 und 2
// gehen den Weg wie ein Mensch und liefern dabei die Vorlagen (echte Gärten),
// aus denen die übrigen Teile ihren Speicher vorab füllen.
//
// Aufruf: node tests/rasen-bilanz.test.cjs http://127.0.0.1:5173/   (siehe browser.cjs)
// Nur einzelne Teile (Teil 1 und 2 laufen immer mit): … http://127.0.0.1:5173/ 3,6
// =========================================================================
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
const kataster = require('./kataster-nachbau.cjs');
// Eine Adresse suchen (Enter – beim Tippen fragt die App nicht)
const { waehleAdresse } = require('./adresse.cjs');
// Bildschirmfotos landen in tests/ausgabe/ (nicht im Git).
const AUSGABE = path.join(__dirname, 'ausgabe');
fs.mkdirSync(AUSGABE, { recursive: true });
process.chdir(AUSGABE);
const URL_APP = process.argv[2] || 'http://127.0.0.1:5173/';
const NUR = (process.argv[3] || '').split(',').map(Number).filter(Boolean);
const NRW = { state: 'Nordrhein-Westfalen', 'ISO3166-2-lvl4': 'DE-NW' };
const ORT = (name, lat, lon) => ({ lat: String(lat), lon: String(lon), name, display_name: `${name}, Rheda, Rheda-Wiedenbrück, Kreis Gütersloh, Nordrhein-Westfalen, 33378, Deutschland`, address: { road: name, ...NRW } });
const ergebnisse = [];
const pruefe = (name, ok, detail = '') => { ergebnisse.push({ name, ok: !!ok }); console.log((ok ? 'OK    ' : 'FEHLER') + ' ' + name + (detail ? '  -> ' + detail : '')); };
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const kopie = (x) => JSON.parse(JSON.stringify(x));

// Feste Klick-Stellen im Fenster 1280x800, gleich nach der Adresssuche:
const A = [640, 310]; // Flurstück 544, „Mozartstraße 3“ (im Nachbau: „Beispielweg 5“)
const B = [450, 250]; // das Nachbar-Flurstück
const BAUM_1 = [880, 380]; // zwei freie Stellen auf Flurstück A (dort liegt nur Rasen)
const BAUM_2 = [930, 400];
const RASEN = [920, 320]; // noch eine freie Stelle: Ein Tipp dorthin trifft den Rasen
// Ein Rechteck auf freier Fläche (50 x 40 Bildpunkte, knapp 70 m²) – für eine
// Terrasse oder einen Rasen von Hand – und ein kleineres mitten darin.
const FREI_1 = [850, 290];
const FREI_2 = [900, 330];
const INNEN_1 = [865, 300];
const INNEN_2 = [885, 320];

// Texte der App, die hier wörtlich geprüft werden.
const HINWEIS_REST = 'Dieser Rasen füllt die freie Fläche von selbst – er passt sich an, sobald du etwas einzeichnest oder änderst.';
// (Bei Flächen geht der Hinweis noch weiter – er erklärt dort auch das
// Drehen und das Einfügen von Ecken. Darum prüfen wir dort nur den Anfang.)
const HINWEIS_GRIFFE = 'Griffe ziehen zum Anpassen. „Fertig“ schließt die Bearbeitung ab.';
const HINWEIS_ENTWIRRT = 'Die Ecken waren über Kreuz angetippt – sie sind jetzt der Reihe nach verbunden.';
const HINWEIS_NICHTS_FREI = 'Es ist keine freie Fläche mehr übrig.';

// Werte von Flurstück A, die vom Kataster abhängen – so stehen sie im echten
// Kataster. Antwortet statt seiner der Nachbau, gelten die Werte seiner
// erfundenen Welt (kataster.WERTE.A): Sie werden zu Beginn eingesetzt, und
// die Prüfungen, die von ihnen abhängen, tragen dann den Vermerk
// „[Nachbau]“ (nb).
const ECHT_A = { id: '05254002600544______', lage: 'Mozartstraße 3', qm: 2146, amtlich: 2149 };
let ID_A = ECHT_A.id; // Flurstückskennzeichen
let LAGE_A = ECHT_A.lage; // amtliche Lagebezeichnung – so heißt ein neuer Garten dort
let QM_A = ECHT_A.qm; // gerechnete Fläche (ganze m², so zeigt die App sie)
let AMTLICH_A = ECHT_A.amtlich; // amtliche Fläche (m²)
// Daraus die Texte, wie die App sie zeigt (siehe setzeWerteA)
let QM_A_TEXT = '2.146 m²';
let FELD_A = '1 Flurstück übernommen – Fläche 2.146 m² (amtlich 2.149 m²).';
let FLAECHE_A = '2.146 m² · amtlich 2.149 m²';
let nachbau = null; // der Nachbau des Katasters – oder null (echtes Kataster)
// Im Nachbau: die Werte der erfundenen Welt einsetzen.
function setzeWerteA(werte) {
  ({ id: ID_A, lage: LAGE_A, qm: QM_A, amtlich: AMTLICH_A, qmText: QM_A_TEXT, feld: FELD_A, flaechenText: FLAECHE_A } = werte);
}

// -------------------------------------------------------------------------
// Kleine Helfer für Zahlen und Rechtecke
// -------------------------------------------------------------------------
// „1.716 m²“ -> 1716, „80 %“ -> 80
const zahl = (text) => parseInt(String(text).replace(/\./g, '').replace(/[^\d-]/g, ''), 10);
// 2940 -> „2.940“ (wie die App Zahlen schreibt)
const mitPunkt = (wert) => String(wert).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
// Die Flächen-Etiketten der Objekte (ohne die Durchmesser der Bäume).
const flaechen = (werte) => werte.filter((w) => / m²$/.test(w.text));
// Das größte Flächen-Etikett: Das ist der Rest-Rasen (er ist größer als jedes Gebäude).
const groesstes = (werte) => Math.max(...flaechen(werte).map((w) => zahl(w.text)));
// Das Etikett an einer Stelle (auf 8 Bildpunkte genau) – als Zahl, sonst NaN.
const etikettBei = (werte, x, y) => { const w = werte.find((e) => Math.abs(e.x - x) <= 8 && Math.abs(e.y - y) <= 8); return w ? zahl(w.text) : NaN; };
// Die Flächen-Etiketten ohne das größte, als sortierte Liste von Texten.
const ohneGroesstes = (werte) => { const liste = flaechen(werte).map((w) => zahl(w.text)).sort((a, b) => a - b); liste.pop(); return liste; };
// Stimmen zwei Zahlen bis auf höchstens 1 überein? Jede Zahl auf der Karte
// ist auf ganze m² gerundet; beim Vergleichen kann das 1 m² ausmachen. Das
// gilt auch für die Bilanz: Sie verteilt die Grundstücksfläche so auf ganze
// m², dass die Summe genau stimmt – kommt eine Gruppe dazu oder fällt eine
// weg, kann deshalb auch eine unveränderte Gruppe um 1 m² springen.
const etwa = (a, b, spiel = 1) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= spiel;
// Überlappen sich zwei Rechtecke { l, o, r, u }?
const ueberlappt = (a, b) => !!a && !!b && a.l < b.r && b.l < a.r && a.o < b.u && b.o < a.u;
// Die Regel für die Etiketten der Gebäude ohne Namen (siehe typNurMitPlatz in
// src/editor.js): mit Typ („Garage · 62 m²“), solange das Etikett so kein
// anderes Werte-Etikett überdeckt – sonst nur die Zahl („62 m²“). Verglichen
// wird wie in der App: alle Gebäude mit ihrem Typ. „etiketten“: aus
// page.werteRahmen. Rückgabe: die Etiketten, auf denen etwas anderes steht
// (leer = alle richtig).
const gegenTypRegel = (etiketten) => etiketten.filter((e) => e.mitTyp).map((e) => {
  const ueberdeckt = etiketten.some((a) => a !== e && ueberlappt(e.lang, a.lang));
  return { ist: e.text, soll: ueberdeckt ? e.nurZahl : e.mitTyp };
}).filter((e) => e.ist !== e.soll).map((e) => `„${e.ist}“ statt „${e.soll}“`);

// Die Flächenbilanz in Kurzform (für die Ausgabe) und ihre Summen.
const kurz = (b) => `${b.name} | ${b.flaeche} | ${b.zeilen.map((z) => `${z.name} ${z.qm} ${z.prozent}`).join(', ')}${b.baeume ? ' | ' + b.baeume : ''}${b.hinweis ? ' | Hinweis: ' + b.hinweis : ''}`;
const summeQm = (b) => b.zeilen.reduce((s, z) => s + zahl(z.qm), 0);
const summeProzent = (b) => b.zeilen.reduce((s, z) => s + zahl(z.prozent), 0);
const qmVon = (b, gruppe) => { const z = b.zeilen.find((e) => e.gruppe === gruppe); return z ? zahl(z.qm) : 0; };
const namen = (b) => b.zeilen.map((z) => z.name).join(' – ');
// Hat der Balken je Zeile genau ein Stück – in derselben Reihenfolge, von
// links nach rechts, in der Farbe des Farbfelds der Zeile?
const balkenPasst = (b) => b.stuecke.length === b.zeilen.length && b.stuecke.every((s, i) => s.gruppe === b.zeilen[i].gruppe && s.farbe === b.zeilen[i].farbe && s.breite > 0 && (i === 0 || s.links > b.stuecke[i - 1].links));
// Der Rest-Rasen eines gespeicherten Gartens (alle Objekte mit der Kennzeichnung).
const restVon = (g) => g.objekte.filter((o) => o.rest === true);
// Name einer Prüfung, deren Sollwerte vom Kataster abhängen (siehe oben):
// im Nachbau mit den erfundenen Werten und dem Vermerk „[Nachbau]“.
const nb = (name) => kataster.kennzeichne(name, [[ECHT_A.lage, LAGE_A], [mitPunkt(ECHT_A.qm), mitPunkt(QM_A)], [mitPunkt(ECHT_A.amtlich), mitPunkt(AMTLICH_A)]]);

// -------------------------------------------------------------------------
// Kataster: echte Antworten merken und wiederverwenden
// -------------------------------------------------------------------------
const katasterAntworten = new Map(); // Adresse der Abfrage -> Antwort des Dienstes (Text)
const echteAnfragen = new Set(); // Anfragen, die wirklich zum Dienst gingen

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

  // Fehler der Seite: jeder zählt am Ende des Teils als gescheiterte Prüfung.
  // Dazu gehört hier auch die Warnung, mit der die App meldet, dass sich eine
  // Fläche nicht berechnen ließ – das darf in keinem dieser Abläufe vorkommen.
  page.fehler = [];
  page.on('pageerror', (e) => page.fehler.push('Seitenfehler: ' + e.message));
  page.on('console', (m) => {
    const text = m.text();
    if (m.type() === 'error' && !harmlos(text)) page.fehler.push('Konsole: ' + text.split('\n')[0].slice(0, 200));
    if (m.type() === 'warning' && /ließ sich nicht berechnen/.test(text)) page.fehler.push('Warnung: ' + text.split('\n')[0].slice(0, 200));
  });
  // Dieser Test erwartet kein Fenster des Browsers („OK / Abbrechen“).
  page.on('dialog', async (d) => { page.fehler.push(`Unerwartetes Browser-Fenster (${d.type()}): ${d.message()}`); try { await d.dismiss(); } catch (e) { /* Seite schon zu */ } });

  // Luftbild blockieren, Adresssuche nachstellen.
  await page.route('**/www.wms.nrw.de/**', (r) => r.abort());
  await page.route('**/nominatim.openstreetmap.org/**', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify([ORT('Mozartstraße', 51.8487816, 8.2891470)]) }));

  // Kataster: page.wfs zählt, was die App fragt. Eine schon bekannte Antwort
  // kommt aus dem Merkzettel, nur eine neue Frage geht wirklich hinaus.
  // page.katasterWarteMs verzögert die Antwort (für einen Ablauf mit Wartezeit).
  page.wfs = [];
  page.katasterWarteMs = 0;
  page.on('response', async (antwort) => {
    const adresse = antwort.url();
    if (!echteAnfragen.has(antwort.request()) || antwort.status() !== 200 || katasterAntworten.has(adresse)) return;
    try { katasterAntworten.set(adresse, await antwort.text()); } catch (e) { /* Seite schon zu */ }
  });
  // Im Nachbau antwortet er auf alles an www.wfs.nrw.de (vor der Regel unten
  // angelegt – sie geht vor und reicht an ihn weiter).
  if (nachbau) await nachbau.anbinden(page);
  await page.route('**/www.wfs.nrw.de/**', async (route) => {
    const adresse = route.request().url();
    page.wfs.push(adresse);
    try {
      if (page.katasterWarteMs) await warte(page.katasterWarteMs);
      const bekannt = katasterAntworten.get(adresse);
      if (bekannt) return await route.fulfill({ status: 200, contentType: 'text/xml', body: bekannt });
      echteAnfragen.add(route.request());
      await kataster.weiter(route);
    } catch (e) { /* Seite inzwischen geschlossen */ }
  });

  // Am Handy tippen, am Desktop klicken.
  const handy = !!optionen.hasTouch;
  page.tippe = (sel) => (handy ? page.tap(sel) : page.click(sel));
  page.tippeAuf = (x, y) => (handy ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));

  // Kleine Abfragen der Oberfläche.
  page.text = (sel) => page.evaluate((s) => (document.querySelector(s) || {}).innerText || '', sel);
  page.anzahl = (sel) => page.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length).length, sel);
  page.sichtbar = (sel) => page.evaluate((s) => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0; }, sel);
  // Wo liegt ein Element? { l, o, r, u, b, h } = links, oben, rechts, unten, Breite, Höhe (null = nicht zu sehen).
  page.rahmen = (sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { l: Math.round(r.left), o: Math.round(r.top), r: Math.round(r.right), u: Math.round(r.bottom), b: Math.round(r.width), h: Math.round(r.height) }; }, sel);
  // Die Etiketten der Objekte auf der Karte (Fläche bzw. Durchmesser): Text und Lage.
  page.werte = () => page.evaluate(() => [...document.querySelectorAll('.masslabel--wert')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { text: e.textContent, x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; }));
  // Dieselben Etiketten (samt der Pille) mit ihrem Rahmen { l, o, r, u }. Das
  // Etikett eines Gebäudes ohne Namen kennt beide Texte: mit Typ
  // („data-mit-typ“) und nur die Zahl („data-nur-zahl“). Für diese Etiketten
  // steht dazu der Rahmen, den sie MIT Typ hätten („lang“) – gemessen an
  // einer unsichtbaren Kopie an derselben Stelle. (Bei allen anderen ist
  // „lang“ der Rahmen, wie er ist.)
  page.werteRahmen = () => page.evaluate(() => [...document.querySelectorAll('.masslabel--wert')].filter((e) => e.getClientRects().length).map((e) => {
    const rahmen = (el) => { const r = el.getBoundingClientRect(); return { l: r.left, o: r.top, r: r.right, u: r.bottom }; };
    let lang = rahmen(e);
    if (e.dataset.mitTyp) {
      const kopie = e.cloneNode(false); kopie.textContent = e.dataset.mitTyp; kopie.style.visibility = 'hidden';
      e.parentNode.appendChild(kopie); lang = rahmen(kopie); kopie.remove();
    }
    return { text: e.textContent, mitTyp: e.dataset.mitTyp || '', nurZahl: e.dataset.nurZahl || '', rahmen: rahmen(e), lang };
  }));
  // Die Seitenlängen auf der Karte: die Maße des Grundstücks und – für das
  // ausgewählte Objekt – die seiner Seiten. Text und Lage.
  page.seiten = () => page.evaluate(() => [...document.querySelectorAll('.masslabel')].filter((e) => !e.classList.contains('masslabel--wert') && !e.classList.contains('masslabel--flaeche') && e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { text: e.textContent, x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; }));
  // Wo liegt das Grundstück auf dem Bildschirm? Gemessen an seinen eigenen
  // Maßen (Seitenlängen und Fläche – sie stehen an den Seitenmitten bzw. in
  // der Mitte; die Etiketten der Objekte zählen nicht mit, denn ein Objekt
  // darf über das Grundstück hinausragen). Nur aussagekräftig, solange kein
  // Objekt ausgewählt ist (sonst kämen dessen Seitenlängen dazu).
  // Rückgabe: wie viele Maße es sind, wie viele davon unter der Bilanz, unter
  // der Werkzeugleiste oder außerhalb des Bilds liegen – und der Rahmen um
  // alle Maße { l, o, r, u, b, h }.
  page.lageGrundstueck = () => page.evaluate(() => {
    const k = document.getElementById('bilanz').getBoundingClientRect(); const t = document.getElementById('ed-toolbar').getBoundingClientRect();
    const mitten = [...document.querySelectorAll('.masslabel')].filter((m) => !m.classList.contains('masslabel--wert') && m.getClientRects().length).map((m) => { const r = m.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    const xs = mitten.map((m) => m[0]); const ys = mitten.map((m) => m[1]);
    const in_ = ([x, y], r) => x > r.left && x < r.right && y > r.top && y < r.bottom;
    const l = Math.round(Math.min(...xs)); const o = Math.round(Math.min(...ys)); const r = Math.round(Math.max(...xs)); const u = Math.round(Math.max(...ys));
    return { masse: mitten.length, unterDerBilanz: mitten.filter((m) => in_(m, k)).length, unterDerLeiste: mitten.filter((m) => in_(m, t)).length, ausserhalb: mitten.filter(([x, y]) => x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight).length, l, o, r, u, b: r - l, h: u - o };
  });
  // Die Griffe des ausgewählten Objekts.
  page.griffe = () => page.evaluate(() => [...document.querySelectorAll('.ed-griff')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { verschieben: e.classList.contains('ed-griff--move'), x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; }));
  page.warteAufEditor = async () => { await page.waitForFunction(() => !document.getElementById('ed-toolbar').hidden); await page.waitForTimeout(700); };

  // Die Flächenbilanz, wie sie auf der Karte oben steht.
  page.bilanz = () => page.evaluate(() => {
    const zuSehen = (id) => { const e = document.getElementById(id); return !!e && e.getClientRects().length > 0; };
    const kopf = document.getElementById('bilanz-kopf');
    const zeilen = [...document.querySelectorAll('#bilanz-liste .bilanz__zeile')].filter((z) => z.getClientRects().length).map((z) => ({ gruppe: z.dataset.gruppe, name: z.querySelector('.bilanz__gruppe').textContent, qm: z.querySelector('.bilanz__qm').textContent, prozent: z.querySelector('.bilanz__prozent').textContent, farbe: getComputedStyle(z.querySelector('.bilanz__farbe')).backgroundColor }));
    const stuecke = [...document.querySelectorAll('#bilanz-balken .bilanz__teil')].filter((s) => s.getClientRects().length).map((s) => { const r = s.getBoundingClientRect(); return { gruppe: s.dataset.gruppe, links: r.left, breite: r.width, farbe: getComputedStyle(s).backgroundColor }; });
    return {
      sichtbar: zuSehen('bilanz'),
      name: document.getElementById('bilanz-name').textContent,
      flaeche: document.getElementById('bilanz-flaeche').textContent,
      kopfIstKnopf: kopf.tagName === 'BUTTON' && kopf.getAttribute('aria-controls') === 'bilanz-details',
      aufgeklappt: kopf.getAttribute('aria-expanded'), // "true" oder "false"
      einzelheiten: zuSehen('bilanz-details'),
      zeilen,
      stuecke,
      baeume: zuSehen('bilanz-baeume') ? document.getElementById('bilanz-baeume').textContent : '',
      hinweis: zuSehen('bilanz-hinweis') ? document.getElementById('bilanz-hinweis').textContent.trim() : '',
    };
  });

  // Der Speicher des Browsers.
  page.gaerten = () => page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('gruenriss:garten:')).map((k) => JSON.parse(localStorage.getItem(k))));
  page.garten = (id) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), 'gruenriss:garten:' + id);
  page.speicher = () => page.evaluate(() => JSON.stringify(Object.keys(localStorage).filter((k) => k.startsWith('gruenriss:')).sort().map((k) => [k, localStorage.getItem(k)])));
  page.setzeGaerten = (gaerten) => page.evaluate((liste) => { for (const k of Object.keys(localStorage)) if (k.startsWith('gruenriss:garten:')) localStorage.removeItem(k); for (const g of liste) localStorage.setItem('gruenriss:garten:' + g.id, JSON.stringify(g)); }, gaerten);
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

// Nach der Wahl einer Adresse fliegt die Karte dorthin. Fertig ist der Flug,
// wenn die Stecknadel in der Bildmitte steht und sich nicht mehr bewegt.
// Erst dann passen die festen Klick-Stellen.
async function warteAufFlug(page) {
  const bild = page.viewportSize();
  const beginn = Date.now(); let zuletzt = ''; let ruhigSeit = Date.now();
  while (Date.now() - beginn < 12000) {
    const ort = await page.evaluate(() => { const m = document.querySelector('.marker'); if (!m) return ''; const r = m.getBoundingClientRect(); return Math.round((r.left + r.width / 2) * 10) + ',' + Math.round(r.bottom * 10); });
    if (ort !== zuletzt) { zuletzt = ort; ruhigSeit = Date.now(); }
    const [x, y] = ort.split(',').map((wert) => wert / 10);
    const inDerMitte = Math.abs(x - bild.width / 2) < 1.5 && Math.abs(y - bild.height / 2) < 1.5;
    if (inDerMitte && Date.now() - ruhigSeit > 800) break;
    await page.waitForTimeout(100);
  }
  await page.waitForTimeout(400);
}

// Der echte Dienst antwortet gelegentlich einmal nicht. Das ist kein Fehler
// der App: Der Schritt wird dann (wie von einem Menschen) wiederholt, und die
// Fehlermeldungen dieses einen Versuchs zählen nicht.
let katasterAussetzer = 0;
function verzeiheAussetzer(page) {
  katasterAussetzer++;
  console.log('      (Kataster antwortete nicht – zweiter Versuch)');
  page.fehler = page.fehler.filter((f) => !/wfs\.nrw\.de|Failed to fetch/.test(f));
}

// Von der Startseite bis „Garten erfassen“: Adresse suchen, die Flurstücke an
// den Klick-Stellen antippen, „OK, übernehmen“.
async function waehleGrundstueck(page, stellen) {
  await page.goto(URL_APP); await page.waitForTimeout(1200);
  await waehleAdresse(page, 'Mozartstraße');
  await warteAufFlug(page);
  await page.click('#gp-aktion'); await page.waitForTimeout(600); // „Grundstück auswählen“
  for (let i = 0; i < stellen.length; i++) {
    for (let versuch = 1; versuch <= 2; versuch++) {
      await page.mouse.click(stellen[i][0], stellen[i][1]);
      // Antwort des Katasters abwarten (beim ersten Mal echt, dann gemerkt).
      const antwort = await page.waitForFunction((n) => { const t = document.getElementById('gp-text').textContent; return t.startsWith(n + ' Flurstück') ? 'gewaehlt' : /nicht erreichbar/.test(t) ? 'gestoert' : false; }, i + 1).then((wert) => wert.jsonValue(), () => '');
      if (antwort !== 'gestoert' || versuch === 2) break;
      verzeiheAussetzer(page);
      await page.waitForTimeout(2000);
    }
    await page.waitForTimeout(300);
  }
  await page.click('#gp-aktion'); await page.waitForTimeout(700); // „OK, übernehmen“
}

// -------------------------------------------------------------------------
// Zeichnen und Bearbeiten im Editor (Desktop)
// -------------------------------------------------------------------------
// Eine Fläche als Rechteck zeichnen: Typ wählen, „Rechteck“, zwei Ecken
// antippen. Danach ist die neue Fläche ausgewählt.
async function zeichneRechteck(page, typ, ecke1, ecke2) {
  await page.click(`.chip[data-typ="${typ}"]`); await page.waitForTimeout(150);
  await page.click('#ed-form-rechteck');
  await page.mouse.click(ecke1[0], ecke1[1]); await page.waitForTimeout(150);
  await page.mouse.click(ecke2[0], ecke2[1]); await page.waitForTimeout(400);
}
// Die Bearbeitung mit „Fertig“ abschließen.
async function fertig(page) { await page.click('#ed-confirm'); await page.waitForTimeout(250); }
// Einen Baum setzen.
async function setzeBaum(page, stelle) {
  await page.click('.chip[data-typ="baum"]'); await page.mouse.click(stelle[0], stelle[1]); await page.waitForTimeout(400);
  await fertig(page);
}
// Einen Griff mit der Maus von einer Stelle zu einer anderen ziehen.
async function ziehe(page, von, nach) {
  await page.mouse.move(von[0], von[1]); await page.mouse.down();
  await page.mouse.move(von[0] + 4, von[1] + 4, { steps: 2 });
  await page.mouse.move(nach[0], nach[1], { steps: 8 });
  await page.mouse.up(); await page.waitForTimeout(450);
}
// Den Rasen-Typ kurz anwählen und nachsehen, ob „Restfläche als Rasen“
// angeboten wird; danach ist wieder kein Typ gewählt.
// Die Gebäude, die „Automatisch erfassen“ aus dem Kataster übernommen hat
// (sie tragen ihre Herkunft) – und die Typen, die dabei vorkommen können.
const gebaeudeAusKataster = (garten) => garten.objekte.filter((o) => o.herkunft && o.herkunft.quelle === 'kataster');
const TYPEN_BEBAUT = ['haus', 'garage', 'carport', 'ueberdachung', 'gartenhaus', 'gewaechshaus'];

async function restKnopfAngeboten(page) {
  await page.tippe('.chip[data-typ="rasen"]'); await page.waitForTimeout(200);
  const angeboten = await page.sichtbar('#ed-rest');
  await page.tippe('.chip[data-typ="rasen"]'); await page.waitForTimeout(200);
  return angeboten;
}
// Eine eckige Fläche (kein Rasen aus der Restfläche, kein Baum) auswählen:
// auf die Flächen-Etiketten tippen – das größte Gebäude zuerst –, bis ein
// Objekt mit Eck-Griffen gewählt ist. (Das Etikett steht in der Mitte der
// Ecken; bei einem verwinkelten Gebäude kann das neben ihm liegen – dann ist
// das nächste an der Reihe.) Rückgabe: true, wenn eines gewählt ist.
async function waehleEckigeFlaeche(page) {
  const etiketten = flaechen(await page.werte()).sort((a, b) => zahl(b.text) - zahl(a.text));
  for (const etikett of etiketten.slice(1)) { // das größte ist der Rest-Rasen
    await page.mouse.click(etikett.x, etikett.y); await page.waitForTimeout(350);
    if ((await page.anzahl('.ed-griff')) >= 4) return true;
    if (await page.sichtbar('#ed-confirm')) await fertig(page);
  }
  return false;
}
// Ein Objekt löschen und melden, welche Fläche (laut Etikett) dabei
// verschwunden ist. Rückgabe: { geloescht, rasenVorher, rasenNachher }.
async function loescheEineFlaeche(page) {
  const vorher = await page.werte();
  if (!(await waehleEckigeFlaeche(page))) return { geloescht: NaN, rasenVorher: groesstes(vorher), rasenNachher: NaN };
  await page.click('#ed-delete'); await page.waitForTimeout(450);
  const nachher = await page.werte();
  const uebrig = ohneGroesstes(nachher);
  const weg = ohneGroesstes(vorher).filter((wert) => { const i = uebrig.indexOf(wert); if (i < 0) return true; uebrig.splice(i, 1); return false; });
  return { geloescht: weg.length === 1 ? weg[0] : NaN, rasenVorher: groesstes(vorher), rasenNachher: groesstes(nachher) };
}

(async () => {
  // Die Texte der Leiste bei „Automatisch erfassen“ – genau so, wie
  // src/vorschlaege.js sie bildet (LEISTE). Nach dem Kataster fragt die
  // Suche das Höhenmodell; das ist in diesem Test gesperrt (wie alles auf
  // www.wms.nrw.de).
  const V = await import(require('url').pathToFileURL(require('path').join(__dirname, '..', 'src', 'vorschlaege.js')).href);
  // Ist die Suche zu Ende? Dann steht einer ihrer letzten Hinweise in der
  // Leiste (nicht mehr „Erfasse …“ oder „… Suche jetzt …“).
  const sucheFertig = () => /nicht möglich|nicht erreichbar|nicht gefunden|nichts zu finden/.test(document.getElementById('ed-hint').textContent);
  // Das Kataster: echt – oder der Nachbau mit den Werten seiner erfundenen Welt.
  nachbau = await kataster.vorbereiten();
  if (nachbau) setzeWerteA(kataster.WERTE.A);
  const browser = await chromium.launch();
  const JETZT = Date.now(); const STUNDE = 3600000;

  // Einen Teil ausführen: frische Seite, Ablauf, am Ende die Fehler der Seite
  // als eigene Prüfung. Bricht ein Ablauf ab, laufen die übrigen Teile weiter.
  async function teil(nr, name, optionen, ablauf) {
    if (nr > 2 && NUR.length && !NUR.includes(nr)) return;
    console.log(`\n--- Teil ${nr}: ${name} ---`);
    const page = await neueSeite(browser, optionen);
    try {
      await ablauf(page);
    } catch (e) {
      pruefe(`Teil ${nr} läuft ohne Abbruch durch`, false, String(e && e.message ? e.message : e).split('\n')[0]);
      await page.screenshot({ path: `abbruch-rasen-bilanz-teil-${nr}.png` }).catch(() => {});
    }
    await page.waitForTimeout(500).catch(() => {}); // auch späte Fehler noch mitnehmen
    pruefe(`Teil ${nr}: keine Fehler auf der Seite, kein unerwartetes Browser-Fenster`, page.fehler.length === 0, page.fehler.join(' | '));
    await page.context().close();
  }

  // Die Vorlagen aus Teil 1 und 2 – für die Teile, die ihren Speicher vorab füllen.
  let gartenAuto = null; // nach „Automatisch erfassen“ und „Restfläche als Rasen“: 7 Gebäude + Rest-Rasen
  let gartenMitTerrasse = null; // … dazu zwei Bäume und eine Terrasse; der Rest-Rasen spart sie aus
  let gartenAlleGruppen = null; // ein Garten, in dem alle fünf Gruppen der Bilanz vorkommen
  let rasenAuto = NaN; // Fläche des Rest-Rasens laut Etikett: nach „Automatisch erfassen“ …
  let rasenMitTerrasse = NaN; // … und mit der Terrasse
  let bebautAuto = NaN; // „Bebaut“ laut Bilanz nach „Automatisch erfassen“
  const brauche = (vorlage, name) => { if (!vorlage) throw new Error(`Die Vorlage „${name}“ aus einem früheren Teil fehlt.`); return vorlage; };
  // Ein Garten für den Speicher, aus einer Vorlage gebaut.
  const garten = (vorlage, id, name, stundenHer, aenderungen = {}) => ({ ...kopie(vorlage), id, name, geaendert: JETZT - stundenHer * STUNDE, ...kopie(aenderungen) });

  // =======================================================================
  // Teil 1: der Rest-Rasen – der ganze Weg am Desktop, echt bedient
  // =======================================================================
  await teil(1, 'Rest-Rasen: der ganze Weg (Desktop)', {}, async (page) => {
    await page.goto(URL_APP); await page.waitForTimeout(1200);
    pruefe('B5 Am Start ist keine Flächenbilanz zu sehen', !(await page.sichtbar('#bilanz')));
    await waehleGrundstueck(page, [A]);
    pruefe(nb('A1 Bedienfeld nach „OK, übernehmen“ nennt auch die amtliche Fläche'), (await page.text('#gp-text')) === FELD_A, await page.text('#gp-text'));
    pruefe('B5 Vor dem Editor ist die Flächenbilanz noch nicht zu sehen', !(await page.sichtbar('#bilanz')) && (await page.sichtbar('.search')));

    // ---- leerer Garten ----
    await page.click('#gp-aktion'); await page.warteAufEditor();
    let b = await page.bilanz();
    pruefe(nb('B4 Mit dem Editor erscheint die Bilanz – statt der Suchleiste: Name und „2.146 m² · amtlich 2.149 m²“'), b.sichtbar && !(await page.sichtbar('.search')) && b.name === LAGE_A && b.flaeche === FLAECHE_A, kurz(b));
    pruefe('B5 Der Kopf ist ein Knopf; im Fenster 1280 px ist die Karte aufgeklappt', b.kopfIstKnopf && b.aufgeklappt === 'true' && b.einzelheiten, `aria-expanded=${b.aufgeklappt}`);
    pruefe(nb('B3 Neuer Garten ohne Objekte: nur „Noch offen“ mit 2.146 m² und 100 %, ein Stück im Balken, keine Bäume'), b.zeilen.length === 1 && b.zeilen[0].name === 'Noch offen' && b.zeilen[0].qm === QM_A_TEXT && b.zeilen[0].prozent === '100 %' && balkenPasst(b) && b.baeume === '' && b.hinweis === '', kurz(b));
    pruefe('R5 Ohne Rest-Rasen wird „Restfläche als Rasen“ angeboten (bei gewähltem Rasen)', await restKnopfAngeboten(page));
    pruefe('   Das bloße Ansehen speichert nichts', (await page.gaerten()).length === 0);

    // ---- „Automatisch erfassen“ ----
    for (let versuch = 1; versuch <= 2; versuch++) {
      await page.click('#ed-auto');
      await page.waitForFunction(sucheFertig); await page.waitForTimeout(500);
      if (!/nicht möglich/.test(await page.text('#ed-hint')) || versuch === 2) break;
      verzeiheAussetzer(page); await page.waitForTimeout(2000);
    }
    let werte = await page.werte(); b = await page.bilanz(); let g = (await page.gaerten())[0];
    const ausKataster = gebaeudeAusKataster(g);
    pruefe('R1 „Automatisch erfassen“: die 7 Gebäude aus dem Kataster – jedes mit seiner Art und Herkunft (Stand, Kennung, amtliche Bezeichnung), kein Rasen; die Leiste: „7 Gebäude aus dem Kataster übernommen. Das Höhenmodell ist gerade nicht erreichbar – …“ (Text aus vorschlaege.js – das Höhenmodell ist hier gesperrt)', werte.length === 7 && g.objekte.length === 7 && ausKataster.length === 7 && ausKataster.every((o) => TYPEN_BEBAUT.includes(o.typ) && /^\d{4}-\d{2}-\d{2}$/.test(o.herkunft.stand) && !!o.herkunft.kennung && !!o.herkunft.art) && !g.objekte.some((o) => o.typ === 'rasen') && (await page.text('#ed-hint')) === V.LEISTE.hoehenNichtErreichbar(7), (await page.text('#ed-hint')) + ' | ' + ausKataster.map((o) => `${o.typ} (${o.herkunft.art})`).join(', '));
    pruefe(nb('B1 Bilanz danach: „Bebaut“ und „Noch offen“ – der Rest wird nicht ungefragt Rasen'), namen(b) === 'Bebaut – Noch offen' && summeQm(b) === QM_A && summeProzent(b) === 100, kurz(b));
    // Den Rasen legt man selbst an: „Rasen“ wählen, dann „Restfläche als Rasen“.
    await page.click('.chip[data-typ="rasen"]'); await page.waitForTimeout(200);
    await page.click('#ed-rest'); await page.waitForTimeout(500); await fertig(page);
    werte = await page.werte(); b = await page.bilanz(); g = (await page.gaerten())[0];
    let rest = restVon(g);
    pruefe('R1 … „Restfläche als Rasen“ ergänzt den Rest-Rasen (8 Objekte)', werte.length === 8 && g.objekte.length === 8 && rest.length === 1 && gebaeudeAusKataster(g).length === 7, g.objekte.map((o) => o.typ + (o.rest ? ' (Rest)' : '')).join(', '));
    pruefe('R1 Der Rest-Rasen ist gespeichert als Rasen-Fläche mit „rest: true“ und „multi“ – genau einer', rest.length === 1 && rest[0].typ === 'rasen' && rest[0].art === 'flaeche' && Array.isArray(rest[0].multi) && rest[0].multi.length >= 1 && !('coords' in rest[0]) && g.objekte.filter((o) => o.typ === 'rasen').length === 1, rest.length ? Object.keys(rest[0]).join(', ') : 'kein Rest-Rasen');
    rasenAuto = groesstes(werte); bebautAuto = qmVon(b, 'bebaut'); const gruenAuto = qmVon(b, 'gruen');
    pruefe('B1 Bilanz danach: „Bebaut“ und „Grün“, kein „Noch offen“', namen(b) === 'Bebaut – Grün', kurz(b));
    pruefe(nb('B3 Die m² ergeben zusammen genau 2.146, die Prozente genau 100'), summeQm(b) === QM_A && summeProzent(b) === 100 && bebautAuto > 0 && gruenAuto > 0, kurz(b));
    pruefe('B4 Balken: je Zeile ein Stück in derselben Reihenfolge und Farbe, die Breiten im Verhältnis der Flächen', balkenPasst(b) && Math.abs(b.stuecke[0].breite / b.stuecke[1].breite - bebautAuto / gruenAuto) < 0.02, b.stuecke.map((s) => `${s.gruppe} ${s.breite.toFixed(1)} px`).join(', '));
    // (Etiketten und Bilanz messen gleich – in UTM-Metern, wie das Kataster.
    // Beide Zahlen sind aber für sich gerundet; das kann 1 m² ausmachen. Dass
    // wirklich gleich gemessen wird, prüft Teil 5 an einem Rasen, der so groß
    // ist wie das Grundstück.)
    pruefe('R2 Etikett des Rest-Rasens und „Grün“ der Bilanz nennen dieselbe Fläche (auf 1 m² genau)', etwa(rasenAuto, gruenAuto), `Etikett ${rasenAuto} m², Bilanz ${gruenAuto} m²`);
    pruefe('R5 Solange es den Rest-Rasen gibt, wird „Restfläche als Rasen“ nicht angeboten', !(await restKnopfAngeboten(page)));
    gartenAuto = g;

    // ---- Bäume: werden gezählt, ändern aber nichts am Rasen ----
    await setzeBaum(page, BAUM_1);
    werte = await page.werte(); b = await page.bilanz(); g = (await page.gaerten())[0];
    pruefe('R2 Ein Baum ändert den Rest-Rasen nicht (gleiche Form, gleiche Fläche)', JSON.stringify(restVon(g)[0].multi) === JSON.stringify(rest[0].multi) && groesstes(werte) === rasenAuto && g.objekte.length === 9, `Rasen ${groesstes(werte)} m²`);
    pruefe('B2 … und hat in der Bilanz keine Fläche; er wird gezählt: „1 Baum“', b.baeume === '1 Baum' && namen(b) === 'Bebaut – Grün' && qmVon(b, 'gruen') === gruenAuto && qmVon(b, 'bebaut') === bebautAuto, kurz(b));
    await setzeBaum(page, BAUM_2);
    b = await page.bilanz();
    pruefe('B4 Zwei Bäume: „2 Bäume“', b.baeume === '2 Bäume', b.baeume);

    // ---- Terrasse auf dem Rasen: Der Rasen weicht aus ----
    await zeichneRechteck(page, 'terrasse', FREI_1, FREI_2);
    werte = await page.werte(); b = await page.bilanz(); g = (await page.gaerten())[0];
    const terrasse = etikettBei(werte, (FREI_1[0] + FREI_2[0]) / 2, (FREI_1[1] + FREI_2[1]) / 2);
    rasenMitTerrasse = groesstes(werte);
    pruefe('R2 Terrasse eingezeichnet: Der Rest-Rasen schrumpft um ihre Fläche (Etiketten, auf 1 m² genau)', terrasse > 20 && etwa(rasenAuto - rasenMitTerrasse, terrasse), `Rasen ${rasenAuto} -> ${rasenMitTerrasse} m², Terrasse ${terrasse} m²`);
    pruefe(nb('B6 Die Bilanz zieht sofort mit: „Befestigt“ mit der Fläche der Terrasse, „Grün“ um so viel kleiner, Summe 2.146'), namen(b) === 'Bebaut – Befestigt – Grün' && etwa(qmVon(b, 'befestigt'), terrasse) && etwa(gruenAuto - qmVon(b, 'gruen'), terrasse) && etwa(qmVon(b, 'bebaut'), bebautAuto) && summeQm(b) === QM_A && summeProzent(b) === 100 && balkenPasst(b), kurz(b));
    pruefe('R1 Gespeichert: weiterhin genau ein Rest-Rasen – mit neuer Form; die Terrasse ist ein gewöhnliches Objekt', restVon(g).length === 1 && restVon(g)[0].id === rest[0].id && JSON.stringify(restVon(g)[0].multi) !== JSON.stringify(rest[0].multi) && g.objekte.length === 11 && g.objekte.find((o) => o.typ === 'terrasse').rest === undefined);
    pruefe('   Die neue Terrasse ist ausgewählt: 5 Griffe, der gewohnte Hinweis', (await page.anzahl('.ed-griff')) === 5 && (await page.text('#ed-hint')).startsWith(HINWEIS_GRIFFE), await page.text('#ed-hint'));
    gartenMitTerrasse = g;
    await page.screenshot({ path: 'r1-desktop-terrasse-auf-rasen.png' });

    // ---- Ecke der Terrasse ziehen: Der Rasen folgt ----
    const ecke = (await page.griffe()).find((griff) => Math.abs(griff.x - FREI_2[0]) <= 4 && Math.abs(griff.y - FREI_2[1]) <= 4);
    if (!ecke) throw new Error('An der gezeichneten Ecke der Terrasse liegt kein Griff.');
    await ziehe(page, [ecke.x, ecke.y], [ecke.x + 30, ecke.y + 30]);
    werte = await page.werte(); b = await page.bilanz(); g = (await page.gaerten())[0];
    const terrasseGross = qmVon(b, 'befestigt'); const rasenNachEcke = groesstes(werte);
    pruefe(nb('R2 Ecke der Terrasse gezogen: Sie ist größer – und der Rest-Rasen um so viel kleiner (Etikett und Bilanz)'), terrasseGross > terrasse + 10 && etwa(rasenAuto - rasenNachEcke, terrasseGross) && etwa(gruenAuto - qmVon(b, 'gruen'), terrasseGross) && summeQm(b) === QM_A, `Terrasse ${terrasse} -> ${terrasseGross} m², Rasen ${rasenMitTerrasse} -> ${rasenNachEcke} m² | ${kurz(b)}`);
    const formNachEcke = JSON.stringify(restVon(g)[0].multi);
    pruefe('R2 … auch im Speicher hat der Rest-Rasen die neue Form', restVon(g).length === 1 && formNachEcke !== JSON.stringify(restVon(gartenMitTerrasse)[0].multi));

    // ---- Ganze Terrasse verschieben: Der Rasen folgt ----
    const mitte = (await page.griffe()).find((griff) => griff.verschieben);
    await ziehe(page, [mitte.x, mitte.y], [mitte.x + 12, mitte.y - 14]);
    werte = await page.werte(); b = await page.bilanz(); g = (await page.gaerten())[0];
    pruefe(nb('R2 Ganze Terrasse verschoben: Der Rest-Rasen bekommt wieder eine neue Form; „Befestigt“ und „Grün“ füllen zusammen, was vorher Grün war'), restVon(g).length === 1 && JSON.stringify(restVon(g)[0].multi) !== formNachEcke && etwa(qmVon(b, 'befestigt') + qmVon(b, 'gruen'), gruenAuto) && etwa(qmVon(b, 'bebaut'), bebautAuto) && etwa(groesstes(werte), qmVon(b, 'gruen'), 2) && summeQm(b) === QM_A, `${kurz(b)} | Rasen ${groesstes(werte)} m²`);

    // ---- Terrasse löschen: Der Rasen wächst zurück ----
    await page.click('#ed-delete'); await page.waitForTimeout(450);
    werte = await page.werte(); b = await page.bilanz(); g = (await page.gaerten())[0];
    pruefe('R2 Terrasse gelöscht: Der Rest-Rasen ist wieder so groß wie vorher, „Befestigt“ ist aus der Bilanz verschwunden', groesstes(werte) === rasenAuto && namen(b) === 'Bebaut – Grün' && qmVon(b, 'gruen') === gruenAuto && g.objekte.length === 10 && restVon(g).length === 1, `Rasen ${groesstes(werte)} m² | ${kurz(b)}`);

    // ---- Rest-Rasen auswählen: keine Griffe, eigener Hinweis ----
    await page.mouse.click(RASEN[0], RASEN[1]); await page.waitForTimeout(400);
    pruefe('R4 Rest-Rasen ausgewählt: keine Griffe, der Hinweis erklärt ihn; „Fertig“ und „Löschen“ stehen bereit', (await page.anzahl('.ed-griff')) === 0 && (await page.text('#ed-hint')) === HINWEIS_REST && (await page.sichtbar('#ed-confirm')) && (await page.sichtbar('#ed-delete')), await page.text('#ed-hint'));
    await page.screenshot({ path: 'r2-desktop-rest-rasen-gewaehlt.png' });
    let vorher = await page.speicher();
    await fertig(page);
    pruefe('R4 „Fertig“ beendet die Auswahl – der Rasen bleibt, nichts wird geschrieben', /^Wähle oben ein Objekt/.test(await page.text('#ed-hint')) && !(await page.sichtbar('#ed-delete')) && (await page.werte()).length === 10 && (await page.speicher()) === vorher);
    await page.mouse.click(BAUM_1[0], BAUM_1[1]); await page.waitForTimeout(400);
    pruefe('R6 Ein Baum auf dem Rest-Rasen bleibt auswählbar (unter dem Tipp gilt das kleinste Objekt): 2 Griffe', (await page.anzahl('.ed-griff')) === 2 && (await page.text('#ed-hint')) === HINWEIS_GRIFFE, `Griffe ${await page.anzahl('.ed-griff')}`);
    await fertig(page);

    // ---- Rest-Rasen löschen: Der Knopf kommt zurück ----
    await page.mouse.click(RASEN[0], RASEN[1]); await page.waitForTimeout(400);
    await page.click('#ed-delete'); await page.waitForTimeout(450);
    werte = await page.werte(); b = await page.bilanz(); g = (await page.gaerten())[0];
    pruefe('R4 „Löschen“ entfernt den Rest-Rasen (auf der Karte und im Speicher)', werte.length === 9 && g.objekte.length === 9 && restVon(g).length === 0 && !g.objekte.some((o) => o.typ === 'rasen'));
    pruefe(nb('B1 In der Bilanz steht dieselbe Fläche jetzt als „Noch offen“ statt als „Grün“'), namen(b) === 'Bebaut – Noch offen' && qmVon(b, 'offen') === gruenAuto && summeQm(b) === QM_A && balkenPasst(b), kurz(b));
    await page.click('.chip[data-typ="rasen"]'); await page.waitForTimeout(200);
    pruefe('R5 Ohne Rest-Rasen wird „Restfläche als Rasen“ wieder angeboten', await page.sichtbar('#ed-rest'));

    // ---- „Restfläche als Rasen“: legt ihn neu an ----
    await page.click('#ed-rest'); await page.waitForTimeout(500);
    werte = await page.werte(); b = await page.bilanz(); g = (await page.gaerten())[0]; rest = restVon(g);
    pruefe('R1 „Restfläche als Rasen“ legt den Rest-Rasen an: gespeichert mit „rest: true“ und „multi“, so groß wie zuvor', rest.length === 1 && rest[0].typ === 'rasen' && rest[0].art === 'flaeche' && Array.isArray(rest[0].multi) && !('coords' in rest[0]) && groesstes(werte) === rasenAuto && g.objekte.length === 10, `Rasen ${groesstes(werte)} m²`);
    pruefe(nb('B6 … und aus „Noch offen“ wird in der Bilanz wieder „Grün“'), namen(b) === 'Bebaut – Grün' && qmVon(b, 'gruen') === gruenAuto && summeQm(b) === QM_A, kurz(b));
    pruefe('R4 Der neue Rest-Rasen ist ausgewählt – ohne Griffe, mit seinem Hinweis', (await page.anzahl('.ed-griff')) === 0 && (await page.text('#ed-hint')) === HINWEIS_REST);
    await fertig(page);
    pruefe('R5 Jetzt wird der Knopf nicht mehr angeboten', !(await restKnopfAngeboten(page)));

    // ---- Rasen von Hand: ein gewöhnliches Objekt ----
    await zeichneRechteck(page, 'rasen', FREI_1, FREI_2);
    werte = await page.werte(); b = await page.bilanz(); g = (await page.gaerten())[0];
    const vonHand = g.objekte.find((o) => o.typ === 'rasen' && !o.rest);
    pruefe('R6 Ein von Hand gezeichneter Rasen ist ein gewöhnliches Objekt: „coords“, keine Kennzeichnung, 5 Griffe', !!vonHand && Array.isArray(vonHand.coords) && !('multi' in vonHand) && !('rest' in vonHand) && restVon(g).length === 1 && (await page.anzahl('.ed-griff')) === 5 && (await page.text('#ed-hint')).startsWith(HINWEIS_GRIFFE));
    pruefe('R2 Der Rest-Rasen weicht auch ihm aus; „Grün“ bleibt in der Summe gleich', etwa(rasenAuto - groesstes(werte), etikettBei(werte, (FREI_1[0] + FREI_2[0]) / 2, (FREI_1[1] + FREI_2[1]) / 2)) && qmVon(b, 'gruen') === gruenAuto && namen(b) === 'Bebaut – Grün', `Rest-Rasen ${groesstes(werte)} m² | ${kurz(b)}`);
    await page.click('#ed-delete'); await page.waitForTimeout(450);
    pruefe('   Rasen von Hand gelöscht: Der Rest-Rasen ist wieder vollständig', groesstes(await page.werte()) === rasenAuto);

    // ---- Neu laden und aus „Meine Gärten“ öffnen ----
    await page.reload(); await page.waitForTimeout(1500);
    vorher = await page.speicher();
    await page.click('.garten__oeffnen'); await page.warteAufEditor(); await page.waitForTimeout(500);
    werte = await page.werte(); b = await page.bilanz();
    pruefe(nb('R2 Nach dem Neuladen wieder geöffnet: ein Rest-Rasen, so groß wie zuvor; die Bilanz steht da; das Öffnen schreibt nichts'), werte.length === 10 && groesstes(werte) === rasenAuto && b.sichtbar && b.aufgeklappt === 'true' && namen(b) === 'Bebaut – Grün' && qmVon(b, 'gruen') === gruenAuto && b.baeume === '2 Bäume' && b.flaeche === FLAECHE_A && (await page.speicher()) === vorher, kurz(b));
    // Beim Öffnen aus der Liste rückt die Karte das Grundstück neben die Bilanz.
    const lage = await page.evaluate(() => { const k = document.getElementById('bilanz').getBoundingClientRect(); const t = document.getElementById('ed-toolbar').getBoundingClientRect(); const mitten = [...document.querySelectorAll('.masslabel')].map((m) => { const r = m.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); return { etiketten: mitten.length, unterDerBilanz: mitten.filter(([x, y]) => x > k.left && x < k.right && y > k.top && y < k.bottom).length, unterDerLeiste: mitten.filter(([x, y]) => x > t.left && x < t.right && y > t.top && y < t.bottom).length, ausserhalb: mitten.filter(([x, y]) => x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight).length }; });
    pruefe('B5 Aus der Liste geöffnet: Kein Etikett des Gartens liegt unter der Bilanz, unter der Werkzeugleiste oder außerhalb des Bilds', lage.etiketten >= 19 && lage.unterDerBilanz === 0 && lage.unterDerLeiste === 0 && lage.ausserhalb === 0, JSON.stringify(lage));
    const aenderung = await loescheEineFlaeche(page);
    g = (await page.gaerten())[0]; b = await page.bilanz();
    pruefe(nb('R2 … und er rechnet weiter mit: Ein Gebäude gelöscht – der Rest-Rasen wächst um dessen Fläche'), aenderung.geloescht > 0 && aenderung.rasenVorher === rasenAuto && etwa(aenderung.rasenNachher - aenderung.rasenVorher, aenderung.geloescht) && restVon(g).length === 1 && g.objekte.length === 9 && etwa(bebautAuto - qmVon(b, 'bebaut'), aenderung.geloescht) && summeQm(b) === QM_A, `gelöscht ${aenderung.geloescht} m², Rasen ${aenderung.rasenVorher} -> ${aenderung.rasenNachher} m² | ${kurz(b)}`);
  });

  // =======================================================================
  // Teil 2: die Flächenbilanz im Einzelnen (Desktop)
  // =======================================================================
  await teil(2, 'Flächenbilanz im Einzelnen (Desktop)', {}, async (page) => {
    // Ein Garten nur mit den sieben Gebäuden – ohne Rest-Rasen: Was nicht
    // bebaut ist, ist „Noch offen“.
    const haeuser = gebaeudeAusKataster(brauche(gartenAuto, 'Garten nach „Automatisch erfassen“'));
    await saeen(page, [garten(gartenAuto, 'g-haeuser', LAGE_A, 1, { objekte: haeuser })]);
    await waehleGrundstueck(page, [A]);
    await page.click('#gp-aktion'); await page.warteAufEditor();
    let b = await page.bilanz(); let werte = await page.werte();
    const offen0 = qmVon(b, 'offen');
    pruefe(nb('B1 Garten nur mit Gebäuden: „Bebaut“ und „Noch offen“, zusammen 2.146 m² und 100 %'), werte.length === 7 && namen(b) === 'Bebaut – Noch offen' && qmVon(b, 'bebaut') === bebautAuto && summeQm(b) === QM_A && summeProzent(b) === 100 && balkenPasst(b), kurz(b));

    // ---- Rasen von Hand, darauf ein Haus: Es zählt, was oben liegt ----
    await zeichneRechteck(page, 'rasen', FREI_1, FREI_2); await fertig(page);
    werte = await page.werte(); b = await page.bilanz();
    const rasen = etikettBei(werte, (FREI_1[0] + FREI_2[0]) / 2, (FREI_1[1] + FREI_2[1]) / 2);
    pruefe(nb('B6 Rasen von Hand: „Grün“ mit seiner Fläche, „Noch offen“ um so viel kleiner'), rasen > 20 && namen(b) === 'Bebaut – Grün – Noch offen' && etwa(qmVon(b, 'gruen'), rasen) && etwa(offen0 - qmVon(b, 'offen'), rasen) && summeQm(b) === QM_A, `Rasen ${rasen} m² | ${kurz(b)}`);
    await zeichneRechteck(page, 'haus', INNEN_1, INNEN_2); await fertig(page);
    werte = await page.werte(); b = await page.bilanz();
    const haus = Math.min(...flaechen(werte).filter((w) => Math.abs(w.x - (INNEN_1[0] + INNEN_2[0]) / 2) <= 8 && Math.abs(w.y - (INNEN_1[1] + INNEN_2[1]) / 2) <= 8).map((w) => zahl(w.text)));
    pruefe(nb('B2 Ein Haus mitten auf diesem Rasen zählt als „Bebaut“ – und nicht doppelt: „Grün“ wird um seine Fläche kleiner, die Summe bleibt 2.146'), haus > 5 && haus < rasen && etwa(qmVon(b, 'bebaut') - bebautAuto, haus) && etwa(rasen - qmVon(b, 'gruen'), haus) && etwa(offen0 - qmVon(b, 'offen'), rasen) && summeQm(b) === QM_A && summeProzent(b) === 100, `Haus ${haus} m² | ${kurz(b)}`);
    const bebaut = qmVon(b, 'bebaut'); const offen1 = qmVon(b, 'offen');

    // ---- Was über das Grundstück hinausragt, zählt nur mit dem Teil darin ----
    await zeichneRechteck(page, 'pool', [930, 380], [1200, 420]); await fertig(page);
    werte = await page.werte(); b = await page.bilanz();
    const pool = groesstes(werte); // das größte Objekt im Plan
    const wasser = qmVon(b, 'wasser');
    pruefe(nb('B2 Ein Pool, der weit über die Grundstücksgrenze reicht: „Wasser“ zählt nur den Teil auf dem Grundstück'), pool > 200 && wasser > 5 && wasser < pool / 2 && etwa(offen1 - qmVon(b, 'offen'), wasser) && etwa(qmVon(b, 'bebaut'), bebaut) && summeQm(b) === QM_A && summeProzent(b) === 100, `Pool laut Etikett ${pool} m², in der Bilanz ${wasser} m² | ${kurz(b)}`);
    const vorWeg = JSON.stringify(b.zeilen);
    await zeichneRechteck(page, 'weg', [1060, 300], [1160, 340]); await fertig(page);
    b = await page.bilanz();
    pruefe('B2 Ein Weg ganz außerhalb des Grundstücks ändert die Bilanz nicht (kein „Befestigt“)', (await page.werte()).length === 11 && JSON.stringify(b.zeilen) === vorWeg, kurz(b));

    // ---- alle fünf Gruppen: dazu eine kleine Terrasse, frei gezeichnet (drei Ecken, „Fläche fertig“) ----
    await page.click('.chip[data-typ="terrasse"]'); await page.waitForTimeout(150);
    await page.click('#ed-form-frei');
    for (const ecke of [[905, 340], [925, 340], [915, 360]]) { await page.mouse.click(ecke[0], ecke[1]); await page.waitForTimeout(150); }
    await page.click('#ed-finish'); await page.waitForTimeout(400);
    const dreieck = etikettBei(await page.werte(), 915, 347); const griffeDreieck = await page.anzahl('.ed-griff');
    await fertig(page);
    b = await page.bilanz();
    pruefe(nb('B6 Frei gezeichnete Terrasse (Dreieck): ausgewählt mit 4 Griffen; „Befestigt“ nennt ihre Fläche'), griffeDreieck === 4 && dreieck > 3 && etwa(qmVon(b, 'befestigt'), dreieck) && summeQm(b) === QM_A, `Terrasse ${dreieck} m² | ${kurz(b)}`);
    pruefe('B1 Alle Gruppen in fester Reihenfolge: Bebaut – Befestigt – Wasser – Grün – Noch offen', namen(b) === 'Bebaut – Befestigt – Wasser – Grün – Noch offen' && b.zeilen.map((z) => z.gruppe).join() === 'bebaut,befestigt,wasser,gruen,offen', kurz(b));
    pruefe(nb('B3 Die m² ergeben genau 2.146, die Prozente genau 100; jede Zeile nennt ganze m² und ganze Prozent'), summeQm(b) === QM_A && summeProzent(b) === 100 && b.zeilen.every((z) => /^(\d{1,3}(\.\d{3})*) m²$/.test(z.qm) && /^\d{1,3} %$/.test(z.prozent)), kurz(b));
    pruefe('B4 Balken: fünf Stücke in derselben Reihenfolge und Farbe wie die Zeilen; jede Gruppe hat ihre eigene Farbe', balkenPasst(b) && b.stuecke.length === 5 && new Set(b.stuecke.map((s) => s.farbe)).size === 5, b.stuecke.map((s) => s.gruppe + ' ' + s.farbe).join(' | '));
    gartenAlleGruppen = (await page.gaerten())[0];
    await page.screenshot({ path: 'r3-desktop-alle-gruppen.png' });

    // ---- Auf- und Zuklappen ----
    const aufgeklappt = await page.rahmen('#bilanz');
    await page.click('#bilanz-kopf'); await page.waitForTimeout(300);
    b = await page.bilanz();
    const zugeklappt = await page.rahmen('#bilanz');
    pruefe(nb('B5 Klick auf den Kopf klappt zu: aria-expanded „false“, Balken und Liste weg, Name und Fläche bleiben'), b.aufgeklappt === 'false' && !b.einzelheiten && b.zeilen.length === 0 && b.stuecke.length === 0 && b.name === LAGE_A && b.flaeche === FLAECHE_A && zugeklappt.h < aufgeklappt.h, `Höhe ${aufgeklappt.h} -> ${zugeklappt.h} px`);
    await page.screenshot({ path: 'r4-desktop-zugeklappt.png' });
    await page.keyboard.press('Enter'); await page.waitForTimeout(300); // der Knopf hat noch den Fokus
    b = await page.bilanz();
    pruefe('B5 … und die Eingabetaste klappt wieder auf', b.aufgeklappt === 'true' && b.einzelheiten && b.zeilen.length === 5);
    const karte = await page.rahmen('#bilanz'); const leiste = await page.rahmen('#ed-toolbar'); const zoom = await page.rahmen('.maplibregl-ctrl-bottom-right .maplibregl-ctrl-group');
    pruefe('B5 Die Karte liegt ganz im Bild und verdeckt weder die Werkzeugleiste noch die Zoom-Knöpfe', karte.l >= 0 && karte.o >= 0 && karte.r <= 1280 && karte.u <= 800 && !!leiste && !!zoom && !ueberlappt(karte, leiste) && !ueberlappt(karte, zoom), JSON.stringify({ karte, leiste, zoom }));

    // ---- Die Karte kommt und geht mit dem Editor ----
    await page.click('#ed-close'); await page.waitForTimeout(700);
    pruefe('B5 Nach „Schließen“ ist die Bilanz weg und die Suchleiste wieder da', !(await page.sichtbar('#bilanz')) && (await page.sichtbar('.search')));
    let vorher = await page.speicher();
    await page.click('#gp-aktion'); await page.warteAufEditor();
    b = await page.bilanz();
    pruefe(nb('B5 „Garten erfassen“ zeigt sie wieder – aufgeklappt, mit demselben Stand, ohne etwas zu schreiben'), b.sichtbar && b.aufgeklappt === 'true' && namen(b) === 'Bebaut – Befestigt – Wasser – Grün – Noch offen' && summeQm(b) === QM_A && (await page.speicher()) === vorher, kurz(b));

    // ---- Rest-Rasen dazu: füllt nur, was noch offen ist ----
    const offen2 = qmVon(b, 'offen'); const gruen2 = qmVon(b, 'gruen');
    await page.click('.chip[data-typ="rasen"]'); await page.waitForTimeout(200);
    await page.click('#ed-rest'); await page.waitForTimeout(500); await fertig(page);
    b = await page.bilanz(); let g = await page.garten('g-haeuser');
    pruefe(nb('R2 „Restfläche als Rasen“ füllt genau das Offene: „Noch offen“ verschwindet, „Grün“ wächst um diese Fläche'), namen(b) === 'Bebaut – Befestigt – Wasser – Grün' && etwa(qmVon(b, 'gruen'), gruen2 + offen2) && restVon(g).length === 1 && etwa(qmVon(b, 'bebaut'), bebaut) && summeQm(b) === QM_A && summeProzent(b) === 100, kurz(b));

    // ---- Nichts mehr frei: Der Rest-Rasen fällt weg ----
    await zeichneRechteck(page, 'stellplatz', [550, 190], [1020, 575]); await fertig(page);
    b = await page.bilanz(); g = await page.garten('g-haeuser');
    pruefe('R2 Ein Stellplatz über das ganze Grundstück: Es bleibt nichts frei – der Rest-Rasen fällt weg', restVon(g).length === 0 && g.objekte.some((o) => o.typ === 'stellplatz') && g.objekte.filter((o) => o.typ === 'rasen').length === 1, g.objekte.map((o) => o.typ + (o.rest ? ' (Rest)' : '')).join(', '));
    pruefe(nb('B2 Die Bilanz zählt, was oben liegt: Gebäude und Pool über dem Stellplatz, Rasen darunter – kein „Grün“, nichts offen'), namen(b) === 'Bebaut – Befestigt – Wasser' && etwa(qmVon(b, 'bebaut'), bebaut) && etwa(qmVon(b, 'wasser'), wasser) && summeQm(b) === QM_A && summeProzent(b) === 100, kurz(b));
    await page.click('.chip[data-typ="rasen"]'); await page.waitForTimeout(200);
    const angeboten = await page.sichtbar('#ed-rest');
    vorher = await page.speicher();
    await page.click('#ed-rest'); await page.waitForTimeout(400);
    pruefe('R5 „Restfläche als Rasen“ wird wieder angeboten; ist nichts frei, sagt es der Hinweis – und nichts ändert sich', angeboten && (await page.text('#ed-hint')) === HINWEIS_NICHTS_FREI && (await page.speicher()) === vorher, await page.text('#ed-hint'));
  });

  // =======================================================================
  // Teil 3: ältere Gärten – ihr Rasen wird beim Öffnen zum Rest-Rasen
  // =======================================================================
  await teil(3, 'ältere Gärten und fremde Dateien', {}, async (page) => {
    const haeuser = gebaeudeAusKataster(brauche(gartenAuto, 'Garten nach „Automatisch erfassen“'));
    const restRasen = restVon(gartenAuto)[0];
    const terrasse = brauche(gartenMitTerrasse, 'Garten mit Terrasse').objekte.find((o) => o.typ === 'terrasse');
    // So wurde der Rasen aus „Restfläche als Rasen“ früher gespeichert: mit
    // „multi“, aber ohne Kennzeichnung – und er blieb, wie er war.
    const { rest: kennzeichnung, ...rasenAlt } = kopie(restRasen);
    // Ein kleiner Rasen von Hand (mit „coords“), mitten in der Terrasse.
    const [x1, y1] = terrasse.coords[0]; const [x2, y2] = terrasse.coords[2];
    const zwischen = (a, b, anteil) => a + (b - a) * anteil;
    const eckeHand = (ax, ay) => [zwischen(x1, x2, ax), zwischen(y1, y2, ay)];
    const rasenHand = { id: 'rasen-hand', typ: 'rasen', art: 'flaeche', coords: [eckeHand(0.3, 0.3), eckeHand(0.7, 0.3), eckeHand(0.7, 0.7), eckeHand(0.3, 0.7), eckeHand(0.3, 0.3)] };

    // „Alter Garten“: Rasen von Hand, Gebäude, der alte Rasen, eine später
    // gezeichnete Terrasse (der alte Rasen liegt noch darunter) – und ein
    // zweiter alter Rasen (zweimal „Restfläche als Rasen“ gedrückt).
    const alt = garten(gartenAuto, 'g-alt', 'Alter Garten', 1, { objekte: [rasenHand, ...haeuser, { ...rasenAlt, id: 'rasen-alt' }, terrasse, { ...rasenAlt, id: 'rasen-zwei' }] });
    // „Fremde Datei“: zwei Rasen tragen die Kennzeichnung – und an der Stelle
    // der Terrasse liegt eine Fläche, deren Typ („teich“) Grünriss nicht kennt.
    const fremd = { id: 'fremd', typ: 'teich', art: 'flaeche', coords: terrasse.coords };
    const doppelt = garten(gartenAuto, 'g-doppelt', 'Fremde Datei', 2, { objekte: [...haeuser, { ...restRasen, id: 'rest-eins' }, fremd, { ...restRasen, id: 'rest-zwei' }] });
    // „Weit weg“: eine von Hand bearbeitete Datei, in der ein Baum und ein
    // Beet am anderen Ende der Welt liegen (bei 89° West). So weit von NRW
    // kann das Messnetz des Katasters (UTM32) nicht mehr rechnen.
    const fern = garten(gartenAuto, 'g-fern', 'Weit weg', 3, { objekte: [...haeuser, { ...restRasen, id: 'rest-fern' }, { id: 'baum-fern', typ: 'baum', art: 'kreis', center: [-89, 0], radius: 3 }, { id: 'beet-fern', typ: 'beet', art: 'flaeche', coords: [[-89, 0], [-89, 0.001], [-88.999, 0.001], [-89, 0]] }] });
    await saeen(page, [alt, doppelt, fern]);
    await page.goto(URL_APP); await page.waitForTimeout(1200);

    // ---- der alte Garten ----
    let vorher = await page.speicher();
    await page.click('.garten__oeffnen:has-text("Alter Garten")'); await page.warteAufEditor(); await page.waitForTimeout(500);
    let werte = await page.werte(); let b = await page.bilanz();
    pruefe('R3 Älterer Garten geöffnet: Von den zwei alten Rasen (mit „multi“) bleibt einer – 10 statt 11 Objekte auf der Karte', werte.length === 10, flaechen(werte).map((w) => w.text).join(', '));
    pruefe('R3 … er ist jetzt der Rest-Rasen und hat sich gleich angepasst: Die Terrasse ist ausgespart', groesstes(werte) === rasenMitTerrasse && rasenMitTerrasse < rasenAuto, `Rasen ${groesstes(werte)} m² (mit Terrasse ${rasenMitTerrasse}, veralteter Stand ${rasenAuto})`);
    pruefe(nb('B6 Die Bilanz dazu: Bebaut – Befestigt – Grün, zusammen 2.146 m²; kein „Noch offen“'), namen(b) === 'Bebaut – Befestigt – Grün' && etwa(qmVon(b, 'bebaut'), bebautAuto) && qmVon(b, 'befestigt') > 20 && summeQm(b) === QM_A && summeProzent(b) === 100 && b.name === 'Alter Garten', kurz(b));
    pruefe('R5 „Restfläche als Rasen“ wird hier nicht angeboten (der Garten hat seinen Rest-Rasen)', !(await restKnopfAngeboten(page)));
    pruefe('R3 Das Öffnen allein schreibt nichts: Der Speicher ist unverändert', (await page.speicher()) === vorher);
    let aenderung = await loescheEineFlaeche(page);
    let g = await page.garten('g-alt');
    pruefe('R3 Die nächste Änderung (ein Objekt gelöscht): Der Rasen wächst um dessen Fläche – er rechnet jetzt mit', aenderung.geloescht > 0 && etwa(aenderung.rasenNachher - aenderung.rasenVorher, aenderung.geloescht), `gelöscht ${aenderung.geloescht} m², Rasen ${aenderung.rasenVorher} -> ${aenderung.rasenNachher} m²`);
    pruefe('R3 … und mit ihr wird die Umstellung gespeichert: genau ein Rest-Rasen (der erste alte), der zweite ist weg, der Rasen von Hand bleibt ein gewöhnliches Objekt', restVon(g).length === 1 && restVon(g)[0].id === 'rasen-alt' && !g.objekte.some((o) => o.id === 'rasen-zwei') && g.objekte.length === 9 && JSON.stringify(g.objekte.find((o) => o.id === 'rasen-hand')) === JSON.stringify(rasenHand), g.objekte.map((o) => o.typ + (o.rest ? ' (Rest)' : '')).join(', '));
    await page.click('#ed-close'); await page.waitForTimeout(600);

    // ---- die fremde Datei mit zwei gekennzeichneten Rasen ----
    await page.fill('#search-input', ''); await page.click('#gaerten-knopf'); await page.waitForTimeout(300);
    vorher = await page.speicher();
    await page.click('.garten__oeffnen:has-text("Fremde Datei")'); await page.warteAufEditor(); await page.waitForTimeout(500);
    werte = await page.werte(); b = await page.bilanz();
    pruefe(nb('R3 Garten mit zwei gekennzeichneten Rest-Rasen: Auf der Karte liegt nur einer (9 Objekte), er spart die fremde Fläche aus; das Öffnen schreibt nichts'), werte.length === 9 && groesstes(werte) === rasenMitTerrasse && summeQm(b) === QM_A && (await page.speicher()) === vorher, `${flaechen(werte).map((w) => w.text).join(', ')} | ${kurz(b)}`);
    pruefe('B1 Eine Fläche mit unbekanntem Typ zählt in der Bilanz als „Befestigt“', namen(b) === 'Bebaut – Befestigt – Grün' && etwa(qmVon(b, 'befestigt'), rasenAuto - rasenMitTerrasse) && etwa(qmVon(b, 'bebaut'), bebautAuto), kurz(b));
    aenderung = await loescheEineFlaeche(page);
    g = await page.garten('g-doppelt');
    pruefe('R3 … nach der nächsten Änderung auch im Speicher: Der erste bleibt, der zweite ist entfernt', aenderung.geloescht > 0 && etwa(aenderung.rasenNachher - aenderung.rasenVorher, aenderung.geloescht) && restVon(g).length === 1 && restVon(g)[0].id === 'rest-eins' && g.objekte.length === 8 && g.objekte.some((o) => o.id === 'fremd'), g.objekte.map((o) => o.typ + (o.rest ? ' (Rest)' : '')).join(', '));
    await page.click('#ed-close'); await page.waitForTimeout(600);

    // ---- der Garten mit Objekten am anderen Ende der Welt ----
    // (Früher ließ er sich gar nicht öffnen: Die Umrechnung für den Baum
    // scheiterte, und der Editor brach ab.)
    await page.fill('#search-input', ''); await page.click('#gaerten-knopf'); await page.waitForTimeout(300);
    vorher = await page.speicher();
    await page.click('.garten__oeffnen:has-text("Weit weg")'); await page.warteAufEditor(); await page.waitForTimeout(500);
    werte = await page.werte(); b = await page.bilanz();
    // Die 7 Gebäude kennen ihren Typ – genau die Typen, die im Garten stehen
    // – und nennen ihn vor der Fläche („Garage · 62 m²“), wo das Etikett so
    // kein anderes überdeckt; sonst steht dort nur die Zahl (am Desktop etwa
    // beim Carport, der dicht am Gartenhaus steht). Rest-Rasen, Beet und Baum
    // zeigen nur ihre Zahl.
    const TYPNAME = { haus: 'Haus', garage: 'Garage', carport: 'Carport', ueberdachung: 'Überdachung', gartenhaus: 'Gartenhaus', gewaechshaus: 'Gewächshaus' };
    const typenImGarten = haeuser.map((o) => TYPNAME[o.typ]).sort();
    const etiketten = await page.werteRahmen();
    const gebaeude = etiketten.filter((e) => e.mitTyp);
    const typenAufEtiketten = gebaeude.map((e) => /^(\S+) · \d[\d.,]* m²$/.exec(e.mitTyp)).filter(Boolean).map((t) => t[1]).sort();
    const regel = gegenTypRegel(etiketten);
    const uebrige = etiketten.filter((e) => !e.mitTyp);
    const nurZahl = uebrige.filter((e) => /^(Ø )?\d[\d.,]* m²?$/.test(e.text));
    pruefe('M1 Garten mit einem Baum und einem Beet am anderen Ende der Welt: Er öffnet sich; jedes der 10 Etiketten trägt eine Zahl – die 7 Gebäude kennen dazu ihren Typ (genau die Typen im Garten) und nennen ihn, wo ihr Etikett so kein anderes überdeckt (sonst nur die Zahl); Rest-Rasen, Beet und Baum nur die Zahl, der Baum seinen Durchmesser', (await page.sichtbar('#ed-toolbar')) && werte.length === 10 && etiketten.length === 10 && haeuser.length === 7 && gebaeude.length === 7 && JSON.stringify(typenAufEtiketten) === JSON.stringify(typenImGarten) && regel.length === 0 && uebrige.length === 3 && nurZahl.length === 3 && werte.some((w) => w.text === 'Ø 6 m'), werte.map((w) => w.text).join(', ') + ' | Typen im Garten: ' + typenImGarten.join(', ') + (regel.length ? ' | gegen die Regel: ' + regel.join(', ') : ''));
    pruefe(nb('B2 … die Bilanz zählt den Baum und nur, was auf dem Grundstück liegt (Bebaut und Grün, zusammen 2.146 m²); das Öffnen schreibt nichts'), b.name === 'Weit weg' && namen(b) === 'Bebaut – Grün' && etwa(qmVon(b, 'bebaut'), bebautAuto) && summeQm(b) === QM_A && summeProzent(b) === 100 && b.baeume === '1 Baum' && (await page.speicher()) === vorher, kurz(b));
  });

  // =======================================================================
  // Teil 4: die amtliche Fläche – bei zwei Flurstücken, gleich, unbekannt
  // =======================================================================
  await teil(4, 'amtliche Fläche', {}, async (page) => {
    // ---- zwei Flurstücke: Die amtlichen Flächen werden addiert ----
    await waehleGrundstueck(page, [A, B]);
    let feld = await page.text('#gp-text');
    const treffer = /^2 Flurstücke übernommen – Fläche ([\d.]+) m² \(amtlich ([\d.]+) m²\)\.$/.exec(feld) || [];
    await page.click('#gp-aktion'); await page.warteAufEditor();
    let b = await page.bilanz();
    await page.click('.chip[data-typ="rasen"]'); await page.waitForTimeout(200);
    await page.click('#ed-rest'); await page.waitForTimeout(500); await fertig(page);
    const beide = (await page.gaerten())[0];
    const amtlich = beide.flurstuecke.map((f) => f.amtlicheFlaeche);
    pruefe(nb('A1 Zwei Flurstücke: Das Bedienfeld nennt die gerechnete Fläche und die Summe der beiden amtlichen Flächen'), treffer.length === 3 && beide.flurstuecke.length === 2 && amtlich.includes(AMTLICH_A) && amtlich.every((f) => f > 0) && treffer[2] === mitPunkt(amtlich[0] + amtlich[1]) && zahl(treffer[1]) > QM_A, `${feld} | amtlich laut Kataster: ${amtlich.join(' + ')}`);
    pruefe('B4 … die Bilanz nennt dieselben beiden Zahlen', b.flaeche === `${treffer[1]} m² · amtlich ${treffer[2]} m²` && b.zeilen.length === 1 && b.zeilen[0].name === 'Noch offen' && b.zeilen[0].qm === `${treffer[1]} m²`, kurz(b));
    b = await page.bilanz();
    pruefe('R1 „Restfläche als Rasen“ über beide Flurstücke: ein Rest-Rasen, die Bilanz zeigt das ganze Grundstück als „Grün“ (100 %)', restVon(beide).length === 1 && beide.objekte.length === 1 && b.zeilen.length === 1 && b.zeilen[0].name === 'Grün' && b.zeilen[0].qm === `${treffer[1]} m²` && b.zeilen[0].prozent === '100 %', kurz(b));
    const etikettBeide = flaechen(await page.werte()).map((w) => w.text);
    pruefe('R2 … und sein Etikett auf der Karte nennt genau diese Fläche: Der Editor misst wie das Kataster', etikettBeide.length === 1 && etikettBeide[0] === `${treffer[1]} m²`, `Etikett ${etikettBeide.join(', ')} | Grundstück ${treffer[1]} m²`);

    // ---- gleich groß, unbekannt, nur für eines von zweien bekannt: eine Zahl genügt ----
    // „Gleich groß“: Das Kataster nennt genau die gerechnete Fläche.
    // „Ohne Angabe“: Der Garten kennt die amtliche Fläche (noch) nicht.
    // „Halbe Angabe“: Sie ist nur für eines der beiden Flurstücke bekannt.
    const flurA = beide.flurstuecke.find((f) => f.id === ID_A); const flurB = beide.flurstuecke.find((f) => f.id !== ID_A);
    await page.setzeGaerten([
      garten(beide, 'g-gleich', 'Gleich groß', 1, { flurstuecke: [{ ...flurA, amtlicheFlaeche: QM_A }] }),
      garten(beide, 'g-unbekannt', 'Ohne Angabe', 2, { flurstuecke: [{ ...flurA, amtlicheFlaeche: null }] }),
      garten(beide, 'g-halb', 'Halbe Angabe', 3, { flurstuecke: [flurA, { ...flurB, amtlicheFlaeche: null }] }),
    ]);
    await page.reload(); await page.waitForTimeout(1500);
    const wfsVor = page.wfs.length;
    for (const [name, flurstuecke, flaeche] of [['Gleich groß', '1 Flurstück', QM_A_TEXT], ['Ohne Angabe', '1 Flurstück', QM_A_TEXT], ['Halbe Angabe', '2 Flurstücke', `${treffer[1]} m²`]]) {
      await page.click(`.garten__oeffnen:has-text("${name}")`); await page.warteAufEditor(); await page.waitForTimeout(300);
      b = await page.bilanz();
      await page.click('#ed-close'); await page.waitForTimeout(600);
      feld = await page.text('#gp-text');
      pruefe(`B4/A1 „${name}“: Bilanz und Bedienfeld nennen nur eine Zahl (${flaeche})`, b.name === name && b.flaeche === flaeche && b.zeilen.length === 1 && b.zeilen[0].qm === flaeche && feld === `${flurstuecke} übernommen – Fläche ${flaeche}.` && page.wfs.length === wfsVor, `Bilanz „${b.flaeche}“ | Bedienfeld „${feld}“`);
      await page.fill('#search-input', ''); await page.click('#gaerten-knopf'); await page.waitForTimeout(300);
    }
  });

  // =======================================================================
  // Teil 5: „Automatisch erfassen“ antwortet spät – es bleibt bei EINEM Rest-Rasen
  // =======================================================================
  await teil(5, 'späte Antwort von „Automatisch erfassen“', {}, async (page) => {
    await waehleGrundstueck(page, [A]);
    await page.click('#gp-aktion'); await page.warteAufEditor();
    // Die Maße des Grundstücks (noch ist kein Objekt ausgewählt).
    const seitenGrundstueck = await page.seiten();
    const flaecheGrundstueck = await page.text('.masslabel--flaeche');
    // Das Kataster braucht 6 Sekunden. In dieser Zeit wird schon „Restfläche
    // als Rasen“ gedrückt – und alles geprüft, was vor den Gebäuden gelten
    // soll (reichlich Zeit, auch auf einem langsamen Rechner).
    page.katasterWarteMs = 6000;
    await page.click('#ed-auto'); await page.waitForTimeout(300);
    await page.click('.chip[data-typ="rasen"]'); await page.waitForTimeout(200);
    await page.click('#ed-rest'); await page.waitForTimeout(500);
    // Der neue Rest-Rasen ist ausgewählt und zeigt seine Seitenlängen. Er
    // deckt das ganze Grundstück – seine Maße müssen also die des Grundstücks
    // sein: An jeder Seite stehen zwei gleiche Etiketten übereinander (eines
    // vom Grundstück, eines vom Rasen), und der Rasen ist so groß wie das
    // Grundstück. (Gemessen wird beides in UTM-Metern. Eine einfachere
    // Umrechnung läge hier bei der längsten Seite 10 cm und bei der Fläche
    // 2 m² daneben.)
    const seitenAlle = await page.seiten();
    const flaecheRasen = flaechen(await page.werte()).map((w) => w.text);
    await fertig(page);
    const jedeSeiteDoppelt = seitenAlle.every((s) => seitenAlle.filter((t) => t.text === s.text && Math.abs(t.x - s.x) <= 2 && Math.abs(t.y - s.y) <= 2).length === 2);
    pruefe(nb('R2 Der Editor misst wie das Kataster: Ein Rest-Rasen über das ganze Grundstück ist genau so groß wie das Grundstück (2.146 m²), und jede seiner Seiten ist so lang wie die des Grundstücks'), flaecheGrundstueck === QM_A_TEXT && flaecheRasen.length === 1 && flaecheRasen[0] === flaecheGrundstueck && seitenGrundstueck.length >= 4 && seitenAlle.length === 2 * seitenGrundstueck.length && jedeSeiteDoppelt, `Grundstück ${flaecheGrundstueck}: ${seitenGrundstueck.map((s) => s.text).join(', ')} | Rasen ${flaecheRasen.join(', ')}: ${seitenAlle.length - seitenGrundstueck.length} Seiten, jede doppelt: ${jedeSeiteDoppelt}`);
    let b = await page.bilanz(); let g = (await page.gaerten())[0];
    pruefe(nb('R1 Während die Gebäude noch gesucht werden: „Restfläche als Rasen“ legt den Rest-Rasen über das ganze Grundstück'), g.objekte.length === 1 && restVon(g).length === 1 && namen(b) === 'Grün' && qmVon(b, 'gruen') === QM_A, kurz(b));
    await page.waitForFunction(sucheFertig); await page.waitForTimeout(500);
    page.katasterWarteMs = 0;
    const hinweis = await page.text('#ed-hint');
    b = await page.bilanz(); g = (await page.gaerten())[0];
    pruefe('R1 Dann kommen die Gebäude: Es bleibt bei EINEM Rest-Rasen (demselben) – und er spart die Gebäude aus', g.objekte.length === 8 && gebaeudeAusKataster(g).length === 7 && g.objekte.filter((o) => o.typ === 'rasen').length === 1 && restVon(g).length === 1 && groesstes(await page.werte()) === rasenAuto, g.objekte.map((o) => o.typ + (o.rest ? ' (Rest)' : '')).join(', '));
    // Offen ist dann nichts mehr – die Leiste rät also nicht, „Rasen“ zu wählen
    // (dort gäbe es jetzt keinen Knopf „Restfläche als Rasen“). Sie nennt die
    // Zahl der Gebäude (mit den Texten aus vorschlaege.js – das Höhenmodell
    // ist hier gesperrt).
    pruefe('R1 … die Leiste nennt die Gebäude („7 Gebäude aus dem Kataster übernommen. …“) und rät nicht, „Rasen“ zu wählen', hinweis === V.LEISTE.hoehenNichtErreichbar(7) && !/Rasen/.test(hinweis), hinweis);
    pruefe(nb('B6 … die Bilanz zeigt dasselbe wie nach „Automatisch erfassen“ und „Restfläche als Rasen“: Bebaut und Grün'), namen(b) === 'Bebaut – Grün' && qmVon(b, 'bebaut') === bebautAuto && summeQm(b) === QM_A && summeProzent(b) === 100, kurz(b));

    // ---- Über Kreuz angetippt: Die Ecken werden der Reihe nach verbunden ----
    // Ein Pool, dessen vier Ecken in der Reihenfolge einer „Fliege“ angetippt
    // werden (oben links, oben rechts, unten links, unten rechts). Früher
    // kreuzten sich die Kanten in der Mitte (zwei Dreiecke, halb so groß).
    // Jetzt verbindet der Editor die Ecken beim „Fläche fertig“ der Reihe
    // nach: Es entsteht das Rechteck um die vier Ecken (knapp 70 m²). Etikett,
    // Karte und Bilanz zählen dabei dasselbe. (Eine Fläche, die sich kreuzt –
    // etwa aus einer Datei –, prüft der Test „zeichnen“.)
    await page.click('.chip[data-typ="pool"]'); await page.waitForTimeout(150);
    await page.click('#ed-form-frei');
    for (const ecke of [[FREI_1[0], FREI_1[1]], [FREI_2[0], FREI_1[1]], [FREI_1[0], FREI_2[1]], [FREI_2[0], FREI_2[1]]]) { await page.mouse.click(ecke[0], ecke[1]); await page.waitForTimeout(150); }
    await page.click('#ed-finish'); await page.waitForTimeout(400);
    const hinweisEntwirrt = await page.text('#ed-hint');
    const mitteX = (FREI_1[0] + FREI_2[0]) / 2; const mitteY = (FREI_1[1] + FREI_2[1]) / 2;
    let werte = await page.werte(); b = await page.bilanz();
    const fliege = etikettBei(werte, mitteX, mitteY);
    await fertig(page);
    pruefe('B2 Über Kreuz angetippter Pool: Die Ecken sind der Reihe nach verbunden – ein Rechteck (knapp 70 m²) statt zweier Dreiecke, und die Leiste sagt es', fliege > 55 && fliege < 85 && hinweisEntwirrt === HINWEIS_ENTWIRRT, `Etikett ${fliege} m² | „${hinweisEntwirrt}“`);
    pruefe(nb('B2 … sein Etikett nennt dieselbe Fläche wie „Wasser“ in der Bilanz; der Rest-Rasen ist um so viel kleiner'), namen(b) === 'Bebaut – Wasser – Grün' && etwa(qmVon(b, 'wasser'), fliege) && etwa(rasenAuto - groesstes(werte), fliege) && summeQm(b) === QM_A && summeProzent(b) === 100, `Etikett ${fliege} m² | Rasen ${rasenAuto} -> ${groesstes(werte)} m² | ${kurz(b)}`);
    // Die ganze Fläche ist auf der Karte gefüllt: Ein Tipp in ihre obere und in
    // ihre untere Hälfte wählt den Pool (5 Griffe) – und nicht den Rasen
    // darunter.
    const griffeJeDreieck = [];
    for (const stelle of [[mitteX, mitteY - 13], [mitteX, mitteY + 13]]) {
      await page.mouse.click(stelle[0], stelle[1]); await page.waitForTimeout(400);
      griffeJeDreieck.push(await page.anzahl('.ed-griff'));
      if (await page.sichtbar('#ed-confirm')) await fertig(page);
    }
    pruefe('B2 … und die ganze Fläche ist auf der Karte gefüllt: Ein Tipp oben und unten wählt den Pool (5 Griffe)', griffeJeDreieck.join() === '5,5', `Griffe nach dem Tipp in die obere / untere Hälfte: ${griffeJeDreieck.join(' / ')}`);
    await page.screenshot({ path: 'r8-desktop-ueber-kreuz.png' });
  });

  // =======================================================================
  // Teil 6 und 7: Handy – hochkant und quer
  // =======================================================================
  for (const [nr, geraet, lage, kuerzel] of [[6, 'iPhone 13', 'hochkant', 'hoch'], [7, 'iPhone 13 landscape', 'quer', 'quer']]) {
    await teil(nr, `Handy ${lage}`, { ...devices[geraet] }, async (p) => {
      const bild = p.viewportSize();
      // Ein Garten mit allen fünf Gruppen und zwei Bäumen.
      const baeume = brauche(gartenMitTerrasse, 'Garten mit Terrasse').objekte.filter((o) => o.art === 'kreis');
      await saeen(p, [garten(brauche(gartenAlleGruppen, 'Garten mit allen Gruppen'), 'g-alle', LAGE_A, 1, { objekte: [...gartenAlleGruppen.objekte, ...baeume] })]);
      await p.goto(URL_APP); await p.waitForTimeout(1500);
      const suchleiste = await p.rahmen('.search__box');
      await p.tap('.garten__oeffnen'); await p.warteAufEditor(); await p.waitForTimeout(500);
      let b = await p.bilanz(); let karte = await p.rahmen('#bilanz'); let leiste = await p.rahmen('#ed-toolbar');
      const zoom = await p.rahmen('.maplibregl-ctrl-bottom-right .maplibregl-ctrl-group');
      const imBild = (r) => !!r && r.l >= 0 && r.o >= 0 && r.r <= bild.width && r.u <= bild.height;
      const ohneQuerRollen = () => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth && document.getElementById('bilanz').scrollWidth <= document.getElementById('bilanz').clientWidth);
      pruefe(nb(`B5 Handy ${lage} (${bild.width}x${bild.height}): Die Bilanz erscheint zugeklappt – nur der Kopf mit Name und Fläche`), b.sichtbar && b.aufgeklappt === 'false' && !b.einzelheiten && b.name === LAGE_A && b.flaeche === FLAECHE_A, `aria-expanded=${b.aufgeklappt} | ${b.name} | ${b.flaeche}`);
      const quer = lage === 'quer';
      if (quer) {
        // Im Querformat ist jede Zeile Höhe kostbar: Die Karte steht links in
        // der Ecke und ist zugeklappt schmal – das Grundstück hat neben ihr Platz.
        pruefe('B5 Handy quer: Sie steht links oben in der Ecke (auf der Höhe der Suchleiste) und ist zugeklappt schmal (320 px)', !!suchleiste && karte.l === 16 && karte.o === suchleiste.o && karte.b === 320, `Bilanz ${JSON.stringify(karte)} | Suchleiste ${JSON.stringify(suchleiste)}`);
      } else {
        pruefe('B5 Handy hochkant: Sie steht an der Stelle der Suchleiste und ist genauso breit', !!suchleiste && karte.l === suchleiste.l && karte.o === suchleiste.o && karte.b === suchleiste.b, `Bilanz ${JSON.stringify(karte)} | Suchleiste ${JSON.stringify(suchleiste)}`);
      }
      // Beim Öffnen aus der Liste rückt die Karte das Grundstück dorthin, wo
      // es am größten zu sehen ist: hochkant unter die Bilanz, quer rechts
      // neben sie. (Quer klemmte es früher winzig zwischen Bilanz und
      // Werkzeugleiste: Der Rahmen um seine Maße war nur rund 60 px hoch.)
      const platz = await p.lageGrundstueck();
      pruefe(`B5 Handy ${lage}: Aus der Liste geöffnet liegt das Grundstück ${quer ? 'rechts neben' : 'unter'} der Bilanz – ganz im Bild, nicht unter der Werkzeugleiste und nicht winzig`, platz.masse === 10 && platz.unterDerBilanz === 0 && platz.unterDerLeiste === 0 && platz.ausserhalb === 0 && (quer ? platz.l >= karte.r && platz.h >= 90 : platz.o >= karte.u && platz.b >= 200), JSON.stringify(platz));
      pruefe(`B5 Handy ${lage}, zugeklappt: ganz im Bild, verdeckt weder Werkzeugleiste noch Zoom-Knöpfe`, imBild(karte) && !!leiste && !ueberlappt(karte, leiste) && !ueberlappt(karte, zoom) && (await ohneQuerRollen()), JSON.stringify({ karte, leiste, zoom }));
      await p.screenshot({ path: `r5-handy-${kuerzel}-zugeklappt.png` });

      await p.tap('#bilanz-kopf'); await p.waitForTimeout(400);
      b = await p.bilanz(); karte = await p.rahmen('#bilanz'); leiste = await p.rahmen('#ed-toolbar');
      // (Ist der Platz knapp, lassen sich die Einzelheiten in der Karte rollen:
      // Die Zeile mit den Bäumen steht dann weiter unten in der Karte.)
      const baumzeile = await p.evaluate(() => { const e = document.getElementById('bilanz-baeume'); return e.hidden ? '' : e.textContent; });
      pruefe(nb(`B5 Handy ${lage}: Ein Tipp auf den Kopf klappt auf – alle fünf Gruppen, zusammen 2.146 m² und 100 %, „2 Bäume“`), b.aufgeklappt === 'true' && b.einzelheiten && namen(b) === 'Bebaut – Befestigt – Wasser – Grün – Noch offen' && summeQm(b) === QM_A && summeProzent(b) === 100 && balkenPasst(b) && baumzeile === '2 Bäume', `${kurz(b)} | ${baumzeile}`);
      pruefe(`B5 Handy ${lage}, aufgeklappt: ganz im Bild, verdeckt weder Werkzeugleiste noch Zoom-Knöpfe, nichts ragt seitlich hinaus`, imBild(karte) && !ueberlappt(karte, leiste) && !ueberlappt(karte, zoom) && leiste.o - karte.u >= 8 && (await ohneQuerRollen()), JSON.stringify({ karte, leiste, zoom }));
      if (quer) pruefe('B5 Handy quer, aufgeklappt: Die Karte bleibt links stehen und wird breit (bis 560 px) – ihre Zeilen stehen zu zweit nebeneinander', karte.l === 16 && karte.b > 500 && karte.b <= 560 && (await p.evaluate(() => { const z = [...document.querySelectorAll('.bilanz__zeile')].map((e) => e.getBoundingClientRect()); return z.length === 5 && Math.abs(z[0].top - z[1].top) < 2 && z[1].left > z[0].right; })), JSON.stringify(karte));
      // Alle Zeilen liegen innerhalb der Karte (nichts ist abgeschnitten, ohne dass man rollen könnte).
      const zeilen = await p.evaluate(() => { const d = document.getElementById('bilanz-details'); const r = d.getBoundingClientRect(); return { zeilen: [...document.querySelectorAll('.bilanz__zeile')].length, ganzSichtbar: [...document.querySelectorAll('.bilanz__zeile')].filter((z) => { const q = z.getBoundingClientRect(); return q.top >= r.top - 1 && q.bottom <= r.bottom + 1; }).length, rollbar: d.scrollHeight > d.clientHeight + 1 }; });
      pruefe(`B5 Handy ${lage}: Alle fünf Zeilen sind ohne Rollen zu lesen`, zeilen.zeilen === 5 && zeilen.ganzSichtbar === 5, JSON.stringify(zeilen));
      await p.screenshot({ path: `r6-handy-${kuerzel}-aufgeklappt.png` });

      // Wächst die Werkzeugleiste (Rasen gewählt: Formwahl und ein Knopf
      // mehr), weicht die Karte aus.
      await p.tap('.chip[data-typ="rasen"]'); await p.waitForTimeout(400);
      karte = await p.rahmen('#bilanz'); leiste = await p.rahmen('#ed-toolbar');
      pruefe(`B5 Handy ${lage}: Auch wenn die Werkzeugleiste wächst (Rasen gewählt), verdeckt die Bilanz sie nicht`, (await p.sichtbar('#ed-rest')) && imBild(karte) && !ueberlappt(karte, leiste) && leiste.o - karte.u >= 8, JSON.stringify({ karte, leiste }));
      await p.screenshot({ path: `r7-handy-${kuerzel}-rasen-gewaehlt.png` });
      await p.tap('#ed-rest'); await p.waitForTimeout(500);
      b = await p.bilanz();
      pruefe(nb(`B6 Handy ${lage}: „Restfläche als Rasen“ – die Bilanz zieht mit (kein „Noch offen“ mehr, Summe 2.146)`), namen(b) === 'Bebaut – Befestigt – Wasser – Grün' && summeQm(b) === QM_A && summeProzent(b) === 100 && (await p.text('#ed-hint')) === HINWEIS_REST, kurz(b));
      await p.tap('#bilanz-kopf'); await p.waitForTimeout(300);
      b = await p.bilanz();
      pruefe(`B5 Handy ${lage}: Ein zweiter Tipp klappt wieder zu`, b.aufgeklappt === 'false' && !b.einzelheiten);
      await p.tap('#ed-confirm'); await p.waitForTimeout(300);
      await p.tap('#ed-close'); await p.waitForTimeout(700);
      pruefe(`B5 Handy ${lage}: Nach „Schließen“ ist die Bilanz weg, die Suchleiste wieder da`, !(await p.sichtbar('#bilanz')) && (await p.sichtbar('.search__box')));
    });
  }

  // =======================================================================
  // Teil 8 bis 11: Fenstergrößen – ab 600 px Breite (und mehr als 480 px
  // Höhe) ist die Karte beim Öffnen aufgeklappt; auch in einem niedrigen oder
  // kleinen Fenster verdeckt sie weder die Bedienung noch das Grundstück
  // =======================================================================
  for (const [nr, breite, hoehe, soll] of [[8, 599, 800, 'false'], [9, 600, 800, 'true'], [10, 1280, 560, 'true'], [11, 600, 481, 'true']]) {
    await teil(nr, `Fenster ${breite}x${hoehe}`, { viewport: { width: breite, height: hoehe } }, async (page) => {
      await saeen(page, [garten(brauche(gartenAlleGruppen, 'Garten mit allen Gruppen'), 'g-alle', LAGE_A, 1)]);
      await page.goto(URL_APP); await page.waitForTimeout(1200);
      await page.click('.garten__oeffnen'); await page.warteAufEditor(); await page.waitForTimeout(300);
      let b = await page.bilanz();
      const beimOeffnen = b.aufgeklappt;
      // Das Grundstück liegt neben oder unter der Bilanz – nie unter ihr.
      // (Im kleinen Fenster 600x481 lag es früher zum Teil unter der Karte.)
      const platz = await page.lageGrundstueck();
      pruefe(`B5 Fenster ${breite}x${hoehe}: Aus der Liste geöffnet liegt das Grundstück ganz im Bild – nicht unter der Bilanz, nicht unter der Werkzeugleiste`, platz.masse === 10 && platz.unterDerBilanz === 0 && platz.unterDerLeiste === 0 && platz.ausserhalb === 0 && platz.b >= 120 && platz.h >= 90, JSON.stringify(platz));
      if (beimOeffnen === 'false') { await page.click('#bilanz-kopf'); await page.waitForTimeout(300); b = await page.bilanz(); }
      const karte = await page.rahmen('#bilanz'); const leiste = await page.rahmen('#ed-toolbar'); const zoom = await page.rahmen('.maplibregl-ctrl-bottom-right .maplibregl-ctrl-group');
      pruefe(`B5 Fenster ${breite}x${hoehe}: beim Öffnen ${soll === 'true' ? 'aufgeklappt' : 'zugeklappt'}`, beimOeffnen === soll && b.sichtbar, `aria-expanded=${beimOeffnen}`);
      pruefe(nb(`B5 Fenster ${breite}x${hoehe}, aufgeklappt: alle fünf Gruppen, ganz im Bild, Werkzeugleiste und Zoom-Knöpfe frei`), b.zeilen.length === 5 && summeQm(b) === QM_A && karte.l >= 0 && karte.o >= 0 && karte.r <= breite && karte.u <= hoehe && !!leiste && !ueberlappt(karte, leiste) && !ueberlappt(karte, zoom), JSON.stringify({ karte, leiste, zoom }));
    });
  }

  // =======================================================================
  // Teil 12: eine Hecke zählt mit ihrer Fläche als Grün – und die Bilanz
  // folgt, wenn man am Griff für die Breite zieht (Antwort der Nutzerin,
  // 25.12.2026: „Ja, als Grün mitzählen“)
  // =======================================================================
  await teil(12, 'Hecke in der Flächenbilanz: Sie zählt als Grün, auch beim Ziehen am Breiten-Griff (Desktop)', {}, async (page) => {
    const M = await import(require('url').pathToFileURL(path.join(__dirname, '..', 'src', 'messen.js')).href);
    const haeuser = gebaeudeAusKataster(brauche(gartenAuto, 'Garten nach „Automatisch erfassen“'));
    await saeen(page, [garten(gartenAuto, 'g-hecke', LAGE_A, 1, { objekte: haeuser })]);
    await waehleGrundstueck(page, [A]);
    await page.click('#gp-aktion'); await page.warteAufEditor();
    let b = await page.bilanz(); const offen0 = qmVon(b, 'offen');
    pruefe('H1 Vorher: nur Gebäude – kein „Grün“ in der Bilanz', namen(b) === 'Bebaut – Noch offen', kurz(b));

    // Die Hecke im Speicher und die Fläche ihres Bands: Länge mal Breite, dazu
    // die beiden halben Kreise an den Enden (ohne Angabe 0,8 m breit).
    const heckeImPlan = async () => (await page.garten('g-hecke')).objekte.find((o) => o.art === 'linie');
    const breiteVon = (o) => (o.breite === undefined ? 0.8 : o.breite);
    const bandQm = (o) => M.linienLaenge(o.coords) * breiteVon(o) + Math.PI * (breiteVon(o) / 2) ** 2;
    const inWorten = (o) => `Hecke ${M.linienLaenge(o.coords).toFixed(1)} m × ${breiteVon(o)} m = ${bandQm(o).toFixed(1)} m²`;
    // Am Griff neben der (waagerechten) Hecke ziehen: „weg“ Bildpunkte von ihr
    // fort – negativ: zu ihr hin.
    const HECKE_Y = 310;
    const zieheBreite = async (weg) => {
      const griff = await page.rahmen('.ed-breite');
      if (!griff) throw new Error('Neben der Hecke ist kein Griff für die Breite.');
      const x = (griff.l + griff.r) / 2; const y = (griff.o + griff.u) / 2;
      await page.mouse.move(x, y); await page.mouse.down();
      await page.mouse.move(x, y + Math.sign(y - HECKE_Y) * weg, { steps: 12 });
      await page.mouse.up(); await page.waitForTimeout(500);
    };

    // ---- Zeichnen ----
    await page.click('.chip[data-typ="hecke"]'); await page.waitForTimeout(150);
    for (const x of [855, 915]) { await page.mouse.click(x, HECKE_Y); await page.waitForTimeout(350); }
    await page.click('#ed-finish'); await page.waitForTimeout(500);
    b = await page.bilanz(); let o = await heckeImPlan(); const gezeichnet = o;
    const gruen0 = qmVon(b, 'gruen');
    pruefe(nb('H1 Eine Hecke gezeichnet: Ihr Band zählt als „Grün“ (Länge mal 0,8 m), „Noch offen“ ist um so viel kleiner; Summe 2.146 m² und 100 %'), namen(b) === 'Bebaut – Grün – Noch offen' && o.breite === undefined && gruen0 > 5 && etwa(gruen0, bandQm(o)) && etwa(offen0 - qmVon(b, 'offen'), bandQm(o)) && qmVon(b, 'bebaut') === bebautAuto && summeQm(b) === QM_A && summeProzent(b) === 100 && balkenPasst(b), `${inWorten(o)} | ${kurz(b)}`);
    pruefe('H1 … ihre Länge steht wie bisher in der Zeile darunter', b.baeume === `Hecke ${M.linienLaenge(o.coords).toLocaleString('de-DE', { maximumFractionDigits: 1 })} m`, b.baeume);

    // ---- Breiter, schmaler, rückgängig ----
    await zieheBreite(40);
    b = await page.bilanz(); o = await heckeImPlan(); const gruenBreit = qmVon(b, 'gruen');
    pruefe(nb('H2 Am Griff breiter gezogen: Die Bilanz folgt – „Grün“ ist jetzt Länge mal neue Breite, „Noch offen“ um so viel kleiner; Summe 2.146 m² und 100 %'), breiteVon(o) >= 2 && gruenBreit > gruen0 + 8 && etwa(gruenBreit, bandQm(o)) && etwa(offen0 - qmVon(b, 'offen'), bandQm(o)) && summeQm(b) === QM_A && summeProzent(b) === 100, `${inWorten(o)} | ${kurz(b)}`);
    await page.screenshot({ path: 'r12-desktop-hecke-breit.png' });
    await zieheBreite(-16);
    b = await page.bilanz(); const schmaler = await heckeImPlan();
    pruefe('H2 … schmaler gezogen: „Grün“ geht mit zurück', breiteVon(schmaler) < breiteVon(o) - 0.4 && etwa(qmVon(b, 'gruen'), bandQm(schmaler)) && qmVon(b, 'gruen') < gruenBreit - 3 && summeQm(b) === QM_A, `${inWorten(schmaler)} | ${kurz(b)}`);
    await page.click('#ed-zurueck'); await page.waitForTimeout(500); b = await page.bilanz();
    const einmal = qmVon(b, 'gruen');
    await page.click('#ed-zurueck'); await page.waitForTimeout(500); b = await page.bilanz();
    pruefe('H2 … „Rückgängig“ nimmt Zug für Zug zurück – die Bilanz nennt wieder dieselben Zahlen wie davor', einmal === gruenBreit && qmVon(b, 'gruen') === gruen0 && (await heckeImPlan()).breite === undefined, `${einmal} / ${qmVon(b, 'gruen')} m²`);
    await page.click('#ed-vor'); await page.waitForTimeout(500);
    b = await page.bilanz(); o = await heckeImPlan();
    pruefe('H2 … „Wiederholen“ macht sie wieder breit', qmVon(b, 'gruen') === gruenBreit && breiteVon(o) >= 2, kurz(b));
    if (await page.sichtbar('#ed-confirm')) await fertig(page);

    // ---- Terrasse darunter: Dort zählt die Hecke ----
    await zeichneRechteck(page, 'terrasse', FREI_1, FREI_2); await fertig(page);
    b = await page.bilanz();
    const terrasse = M.objektFlaeche((await page.garten('g-hecke')).objekte.find((x) => x.typ === 'terrasse'));
    // Die Hecke ragt an einem Ende in die Terrasse hinein (gut zwei Drittel
    // ihrer Länge liegen darauf): Beide zusammen bedecken weniger als die
    // Summe ihrer Flächen.
    pruefe(nb('H3 Eine Terrasse unter der Hecke: „Grün“ bleibt, wie es ist; „Befestigt“ zählt nur, was neben der Hecke liegt; Summe 2.146 m²'), etwa(qmVon(b, 'gruen'), gruenBreit, 1) && qmVon(b, 'befestigt') < terrasse - 0.5 * bandQm(o) && qmVon(b, 'befestigt') > terrasse - bandQm(o) - 1 && etwa(offen0 - qmVon(b, 'offen'), qmVon(b, 'befestigt') + qmVon(b, 'gruen'), 1) && summeQm(b) === QM_A, `Terrasse ${terrasse.toFixed(1)} m² | ${kurz(b)}`);

    // ---- Aus der Hecke wird ein Zaun: keine Fläche mehr ----
    await page.mouse.click(910, HECKE_Y); await page.waitForTimeout(400); // das freie Ende der Hecke
    await page.selectOption('#ed-typ', 'zaun'); await page.waitForTimeout(500);
    b = await page.bilanz(); o = await heckeImPlan();
    pruefe('H4 Aus der Hecke wird ein Zaun (die Angabe ihrer Breite bleibt gespeichert): kein „Grün“ mehr, „Befestigt“ ist wieder die ganze Terrasse; unten steht der Zaun mit seiner Länge', o.typ === 'zaun' && o.breite >= 2 && namen(b) === 'Bebaut – Befestigt – Noch offen' && etwa(qmVon(b, 'befestigt'), terrasse) && /^Zaun /.test(b.baeume) && summeQm(b) === QM_A, `${kurz(b)} | ${b.baeume}`);
    pruefe('   (dieselbe Linie wie am Anfang)', JSON.stringify(o.coords) === JSON.stringify(gezeichnet.coords));
  });

  if (nachbau) {
    pruefe('Nachbau des Katasters: Er hat jede Anfrage verstanden (keine fremde Anfrage, kein Fehler in ihm)', nachbau.fehler.length === 0 && nachbau.anfragen > 0, `${nachbau.anfragen} Anfragen` + (nachbau.fehler.length ? ' | ' + nachbau.fehler.join(' | ') : ''));
    console.log(`\nAnfragen an den Nachbau des Katasters in diesem Lauf: ${nachbau.anfragen} (keine ging ins Netz)`);
  } else {
    console.log(`\nEchte Anfragen an das Kataster in diesem Lauf: ${echteAnfragen.size}` + (katasterAussetzer ? ` (${katasterAussetzer}-mal antwortete der Dienst nicht, der Schritt wurde wiederholt)` : ''));
  }
  const bad = ergebnisse.filter((e) => !e.ok);
  console.log(`\nERGEBNIS: ${ergebnisse.length - bad.length} von ${ergebnisse.length} Prüfungen bestanden` + (bad.length ? ' – FEHLER: ' + bad.map((b) => b.name).join(' ; ') : ''));
  await browser.close();
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error('SKRIPTFEHLER', e); process.exit(1); });
