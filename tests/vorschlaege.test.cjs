// =========================================================================
// Browser-Test „Vorschläge prüfen“ (Desktop + iPhone SE)
// -------------------------------------------------------------------------
// Prüft die Prüf-Karte und den Prüf-Modus des Editors (Schritt 2): Ein
// Garten liegt mit offenen Vorschlägen im Speicher (Speicherformat 5) – so,
// als hätte die automatische Bestandsaufnahme schon gesucht. Geprüft wird:
//
//   PK  Öffnen: Die Leiste sagt, dass Vorschläge offen sind, „Vorschläge
//       prüfen (7)“, in der Flächenbilanz „Nicht mitgezählt: 7 offene
//       Vorschläge“ – die Vorschläge zählen dort nicht mit. Die Prüf-Karte:
//       Nummer, Titel, Stand, Begründung, Knöpfe und Statuszeile – genau die
//       Texte aus src/vorschlaege.js; auf der Karte die Ladung der Runde 1
//       gestrichelt und nummeriert. „Stimmt“ (mit Herkunft in den Plan),
//       „Gibt es nicht“, je ein Schritt für „Rückgängig“ und „Wiederholen“
//       (auch Strg + Z); ein Doppelklick auf „Stimmt“ beantwortet nur einen
//       Vorschlag; Runde 2 sagt „Weitere, etwas unsicherer“; „Überspringen“,
//       ein Tipp auf einen Vorschlag auf der Karte (Schild oder Krone),
//       „Später“ (auch Esc), nach dem Neuladen sagt die Leiste wieder, dass
//       Vorschläge offen sind. „Vorschlag 2“ steht unter seiner Krone, wenn
//       darüber kein Platz ist; ragt ein Vorschlag aus dem Bild, rückt die
//       Karte nur so weit wie nötig (die übrigen Schilder bleiben antippbar).
//   AL  „Alle 3 übernehmen“ ist EIN Schritt; Ladungen zu je höchstens 10 in
//       Runde 2; am Ende „Alle Vorschläge geprüft: 5 übernommen, 8
//       verworfen.“ bzw. „2 Vorschläge übernommen – …“; „Rückgängig“ danach
//       öffnet die Prüf-Karte wieder.
//   AE  „Ändern“: Griffe, „Fertig“ übernimmt („Geändert übernommen“), alles
//       zusammen EIN Schritt; ein winziger Zug am Griff (danach meldet der
//       Browser einen Klick auf die Karte) beendet es nicht; eine kleine
//       Korrektur lässt den Vorschlag eines Nachbarbaums mit überlappender
//       Krone nicht still verschwinden (der Fehler aus dem ersten Bau);
//       „Löschen“ zählt als „Gibt es nicht“; „Rückgängig“ bis vor „Ändern“
//       öffnet den Vorschlag wieder.
//   HA  Von Hand Gezeichnetes macht Vorschläge an derselben Stelle
//       überflüssig (ohne Antwort); „Rückgängig“ bringt sie wieder, ohne die
//       Prüf-Karte zu öffnen. Ein übernommener Baum, ein wenig verschoben,
//       lässt den überlappenden Nachbarbaum offen. Ein winziger Zug am
//       Dreh-Griff hebt die Auswahl nicht auf.
//   SB  Das Sommerbild: Ist das aktuelle Luftbild ohne Laub, kommt es mit der
//       Prüfung von selbst und geht danach; selbst eingeschaltet bleibt es;
//       selbst ausgeschaltet bleibt es aus; mit Laub kommt es nicht; kommt
//       das Flugdatum erst während der Prüfung, kommt es dann; endet die
//       Prüfung, während das Archiv noch sucht, kommt es nicht mehr.
//   ZW  Kommt die Antwort des Katasters („Automatisch erfassen“), während
//       ein Griff gezogen wird, setzt „Rückgängig“ das Objekt danach nicht
//       auf eine Zwischenlage (der zweite Fehler aus dem ersten Bau). Kommt
//       sie, während „Ändern“ läuft, wartet sie bis danach und ist ein
//       eigener Schritt für „Rückgängig“ (Teil 9).
//   SE  Am iPhone SE (320 Bildpunkte breit) hochkant und quer: Die Karte
//       passt (jede Knopfreihe in einer Zeile, nichts ragt heraus), die
//       runden Knöpfe bleiben frei, hochkant verdecken Leiste und Knöpfe das
//       Grundstück nicht – auch mit den längsten Texten; hochkant steht
//       jede Begründung ganz da (dort in höchstens drei Zeilen – zwei
//       reichen für keine Hecke), quer vermerkt der Test abgeschnittene als
//       „HINWEIS (offen)“; ein Vorschlag weit draußen rückt ins Bild.
//
// Der Test braucht kein Netz: Luftbild, Kataster und Adresssuche sind
// blockiert bzw. nachgestellt. Das erfundene Grundstück (40 m × 30 m) ist
// das des Tests „zeichnen“; Stellen werden in Metern darauf angegeben.
// Aufruf: node tests/vorschlaege.test.cjs http://127.0.0.1:5173/ (siehe
// browser.cjs) – nur einzelne Teile: … http://127.0.0.1:5173/ 1,3
// =========================================================================
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const AUSGABE = path.join(__dirname, 'ausgabe');
fs.mkdirSync(AUSGABE, { recursive: true });
process.chdir(AUSGABE);
const URL_APP = process.argv[2] || 'http://127.0.0.1:5173/';
const NUR = (process.argv[3] || '').split(',').map(Number).filter(Boolean);
const ergebnisse = [];
const pruefe = (name, ok, detail = '') => { ergebnisse.push({ name, ok: !!ok }); console.log((ok ? 'OK    ' : 'FEHLER') + ' ' + name + (detail ? '  -> ' + detail : '')); };
const kopie = (x) => JSON.parse(JSON.stringify(x));
const J = (x) => JSON.stringify(x);

// -------------------------------------------------------------------------
// Das erfundene Grundstück, sein Haus und die Vorschläge
// -------------------------------------------------------------------------
const OST0 = 451000, NORD0 = 5744500;
const BREITE = 40, TIEFE = 30;
const FLURSTUECK = { id: 'TEST-0001', info: 'Flurstück 1, Flur 1, Gemarkung Probe', lage: 'Probeweg 1', amtlicheFlaeche: 1203, ring25832: [[OST0, NORD0], [OST0 + BREITE, NORD0], [OST0 + BREITE, NORD0 + TIEFE], [OST0, NORD0 + TIEFE], [OST0, NORD0]] };
const proj4Modul = require('proj4');
const proj4 = proj4Modul.default || proj4Modul;
proj4.defs('EPSG:25832', '+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');
const lngLat = ([x, y]) => proj4('EPSG:25832', 'EPSG:4326', [OST0 + x, NORD0 + y]);
const meter = (p) => { const [o, n] = proj4('EPSG:4326', 'EPSG:25832', p); return [o - OST0, n - NORD0]; };
const ring = (x0, y0, x1, y1) => [lngLat([x0, y0]), lngLat([x1, y0]), lngLat([x1, y1]), lngLat([x0, y1]), lngLat([x0, y0])];
const H = { quelle: 'hoehenmodell', stand: '2024-06-29' };
const vor = (id, rang, sicherheit, merkmale, objekt, quelle = 'hoehenmodell') => ({ id, rang, quelle, sicherheit, merkmale, objekt });
const baumV = (id, rang, x, y, radius, mehr = {}) => vor(id, rang, mehr.sicherheit ?? 0.85, mehr.merkmale || [], { typ: mehr.typ || 'baum', art: 'kreis', center: lngLat([x, y]), radius, hoehe: mehr.hoehe ?? 8, herkunft: H });
const HAUS = { id: 'haus', typ: 'haus', art: 'flaeche', coords: ring(4, 17, 15, 26), herkunft: { quelle: 'kataster', stand: '2024-10-15' } };
// Sieben Vorschläge – Runde 1: Nr. 1 bis 3, Runde 2: Nr. 4 bis 7 (so, wie
// ordne in vorschlaege.js sie nummeriert hätte). Der Baum Nr. 2 und der
// Nachbarbaum Nr. 5 haben überlappende Kronen: Die Mitte des Baums liegt in
// der Krone des Nachbarbaums.
const SIEBEN = () => [
  vor('v-garage', 1, 1, [], { typ: 'garage', art: 'flaeche', coords: ring(5, 5, 11, 11), herkunft: { quelle: 'kataster', stand: '2024-10-15', kennung: 'DENWTEST0000GARAGE', art: 'Gebäude zum Parken' } }, 'kataster'),
  baumV('v-baum', 2, 36, 27.5, 3.5),
  vor('v-hecke', 3, 0.8, ['innen'], { typ: 'hecke', art: 'linie', coords: [lngLat([39, 4.5]), lngLat([39, 21.5])], hoehe: 1.4, breite: 1.5, herkunft: H }),
  baumV('v-grenzbaum', 4, 20, 30.3, 2.75, { merkmale: ['nachbar', 'an-grenze'], sicherheit: 0.75 }),
  baumV('v-nachbar', 5, 37, 31.5, 5, { typ: 'nachbarbaum', merkmale: ['nachbar'], sicherheit: 0.7, hoehe: 9 }),
  vor('v-haeuschen', 6, 0.55, [], { typ: 'gartenhaus', art: 'flaeche', coords: ring(30.5, 7.75, 33.5, 10.25), hoehe: 2.4, herkunft: H }),
  baumV('v-kegel', 7, 24, 9, 2, { sicherheit: 0.5, hoehe: 4.5 }),
];
// Dreizehn Vorschläge (Teil 2): Runde 1 Nr. 1 bis 3, Runde 2 Nr. 4 bis 13 –
// zwei Ladungen (4 bis 10, 11 bis 13). Kleine Bäume, schön verteilt.
const DREIZEHN = () => Array.from({ length: 13 }, (_, i) => {
  const nr = i + 1;
  const x = 18 + 3.4 * (i % 6);
  const y = 3 + 4.5 * Math.floor(i / 6);
  return baumV('d' + nr, nr, x, y, 1.2, nr <= 3 ? { sicherheit: 0.9 } : { sicherheit: 0.45, hoehe: 4 });
});
const vorschlagGarten = (offen = SIEBEN(), mehr = {}) => ({ format: 'gruenriss-garten', version: 5, id: 'g-probe', name: 'Probegarten', geaendert: 1765000000000, flurstuecke: [kopie(FLURSTUECK)], objekte: [kopie(HAUS)], vorschlaege: { stand: '2024-06-29', genau: 'fein', offen, erledigt: [] }, ...mehr });

// Die nachgestellte Antwort des Katasters (Teil 6): eine Garage, 10 m × 8 m.
const GEBAEUDE_GML =
  '<?xml version="1.0"?><wfs:FeatureCollection xmlns:wfs="http://www.opengis.net/wfs/2.0" xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:ave="urn:ave">' +
  '<wfs:member><ave:GebaeudeBauwerk><ave:oid>DENWTEST0000GARAGE</ave:oid><ave:aktualit>2024-10-15Z</ave:aktualit><ave:gebnutzbez>Gebäude</ave:gebnutzbez><ave:funktion>Gebäude zum Parken</ave:funktion><ave:geometrie><gml:Polygon><gml:exterior><gml:LinearRing><gml:posList>' +
  `${OST0 + 5} ${NORD0 + 5} ${OST0 + 15} ${NORD0 + 5} ${OST0 + 15} ${NORD0 + 13} ${OST0 + 5} ${NORD0 + 13} ${OST0 + 5} ${NORD0 + 5}` +
  '</gml:posList></gml:LinearRing></gml:exterior></gml:Polygon></ave:geometrie></ave:GebaeudeBauwerk></wfs:member></wfs:FeatureCollection>';

// Nachgestellte Antworten des Luftbild-Dienstes (Teil 5) – wie im Test „zeichnen“.
const LUFTBILD_INFO = (datum) =>
  '<?xml version="1.0" encoding="UTF-8"?><msGMLOutput xmlns:gml="http://www.opengis.net/gml"><nw_dop_utm_info_layer><gml:name>DOP Metadaten</gml:name>' +
  `<nw_dop_utm_info_feature><Kachelname>32451_5744</Kachelname><Bildflugdatum>${datum}</Bildflugdatum><Bodenauflösung>0.10</Bodenauflösung></nw_dop_utm_info_feature>` +
  '</nw_dop_utm_info_layer></msGMLOutput>';
const ARCHIV_INFO = (daten) =>
  '<?xml version="1.0" encoding="UTF-8"?><msGMLOutput xmlns:gml="http://www.opengis.net/gml"><nw_hist_dop_info_layer><gml:name>Metadaten Historische DOP</gml:name>' +
  daten.map((d) => `<nw_hist_dop_info_feature><Bildflugdatum>${d}</Bildflugdatum><Bodenauflösung Originalbild [m/Pixel]>0.1</Bodenauflösung Originalbild [m/Pixel]><Download der Originalkachel>hist_dop_${d.slice(0, 4)}/epsg_25832/dop10rgbi.jp2</Download der Originalkachel></nw_hist_dop_info_feature>`).join('') +
  '</nw_hist_dop_info_layer></msGMLOutput>';
// Einfarbige Kacheln: Rot das aktuelle Luftbild, Blau das Sommerbild.
const KACHEL_AKTUELL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGM4YWMDAAMQAUEiFmcFAAAAAElFTkSuQmCC', 'base64');
const KACHEL_ARCHIV = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGOwsTkBAAH4AUE+E+0vAAAAAElFTkSuQmCC', 'base64');

const harmlos = (text) => /Failed to load resource|net::ERR_/.test(text) || (/Failed to fetch/.test(text) && /maplibre/.test(text));
const etwa = (a, b, spiel = 1) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= spiel;
const ueberlappt = (a, b) => !!a && !!b && a.l < b.r && b.l < a.r && a.o < b.u && b.o < a.u;

// -------------------------------------------------------------------------
// Eine frische Seite
// -------------------------------------------------------------------------
async function neueSeite(browser, optionen = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...optionen });
  const page = await ctx.newPage();
  page.setDefaultTimeout(12000);
  page.fehler = [];
  page.on('pageerror', (e) => page.fehler.push('Seitenfehler: ' + e.message));
  page.on('console', (m) => {
    const t = m.text();
    if (m.type() === 'error' && !harmlos(t)) page.fehler.push('Konsole: ' + t.split('\n')[0].slice(0, 200));
    if (m.type() === 'warning' && /ließ sich nicht berechnen/.test(t)) page.fehler.push('Warnung: ' + t.split('\n')[0].slice(0, 200));
  });
  page.on('dialog', async (d) => { page.fehler.push(`Unerwartetes Browser-Fenster (${d.type()}): ${d.message()}`); try { await d.dismiss(); } catch (e) { /* zu */ } });
  page.netz = { kataster: 0 };
  page.katasterErlaubt = false;
  await page.route('**/www.wms.nrw.de/**', (r) => r.abort());
  await page.route('**/www.wfs.nrw.de/**', (r) => { page.netz.kataster++; r.abort(); });
  await page.route('**/nominatim.openstreetmap.org/**', (r) => r.fulfill({ contentType: 'application/json', body: '[]' }));
  const handy = !!optionen.hasTouch;
  page.handy = handy;
  page.tippe = (sel) => (handy ? page.tap(sel) : page.click(sel));
  page.tippeAuf = (x, y) => (handy ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  page.text = (sel) => page.evaluate((s) => (document.querySelector(s) || {}).textContent || '', sel);
  page.sichtbar = (sel) => page.evaluate((s) => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0; }, sel);
  page.hinweis = () => page.text('#ed-hint');
  page.rahmen = (sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { l: Math.round(r.left), o: Math.round(r.top), r: Math.round(r.right), u: Math.round(r.bottom), b: Math.round(r.width), h: Math.round(r.height) }; }, sel);
  page.garten = (id = 'g-probe') => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), 'gruenriss:garten:' + id);
  page.verlauf = () => page.evaluate(() => ['ed-zurueck', 'ed-vor'].map((id) => { const e = document.getElementById(id); return e.getClientRects().length && !e.disabled ? 'an' : 'aus'; }).join('/'));
  // Die Prüf-Karte in Kurzform (null, wenn sie nicht zu sehen ist).
  page.karte = () => page.evaluate(() => {
    const k = document.getElementById('ed-pruefkarte');
    if (!k || !k.getClientRects().length) return null;
    const t = (id) => document.getElementById(id).textContent;
    const knopf = (id) => { const e = document.getElementById(id); return e.getClientRects().length ? e.textContent : null; };
    return { nummer: t('pk-nummer'), typ: t('pk-typ'), titel: t('pk-typ') + t('pk-rest'), stand: t('pk-stand'), begruendung: t('pk-begruendung'), status: t('pk-status'), stimmt: knopf('pk-stimmt'), aendern: knopf('pk-aendern'), gibtEsNicht: knopf('pk-gibt-es-nicht'), alle: knopf('pk-alle'), ueberspringen: knopf('pk-ueberspringen'), spaeter: knopf('pk-spaeter') };
  });
  // Die Schilder der Vorschläge auf der Karte (Text und Mitte).
  page.schilder = () => page.evaluate(() => [...document.querySelectorAll('.vorschlag-nr')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { text: e.textContent, gezeigt: e.classList.contains('ist-gezeigt'), x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), l: r.left, o: r.top, r: r.right, u: r.bottom }; }));
  // Steht das Schild des gezeigten Vorschlags („Vorschlag 3“) ganz im Bild
  // und frei – nicht unter Leiste, runden Knöpfen oder Flächenbilanz?
  page.schildFrei = () => page.evaluate(() => {
    const s = document.querySelector('.vorschlag-nr.ist-gezeigt');
    if (!s) return { frei: false, grund: 'kein Schild' };
    const r = s.getBoundingClientRect();
    const im = r.left >= 0 && r.top >= 0 && r.right <= window.innerWidth && r.bottom <= window.innerHeight;
    const ueber = ['ed-toolbar', 'bilanz'].map((id) => document.getElementById(id)).concat([document.querySelector('.toolbar__verlauf')]).filter((e) => e && e.getClientRects().length).map((e) => e.getBoundingClientRect()).filter((b) => r.left < b.right && b.left < r.right && r.top < b.bottom && b.top < r.bottom);
    return { frei: im && ueber.length === 0, text: s.textContent, l: Math.round(r.left), o: Math.round(r.top), r: Math.round(r.right), u: Math.round(r.bottom), y: Math.round(r.top + r.height / 2) };
  });
  // Liegt an der Mitte des Schilds mit diesem Text nichts darüber (lässt es
  // sich antippen)?
  page.antippbar = (text) => page.evaluate((t) => { const s = [...document.querySelectorAll('.vorschlag-nr')].find((e) => e.textContent === t); if (!s) return false; const r = s.getBoundingClientRect(); const oben = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!oben && (oben === s || s.contains(oben)); }, text);
  page.zeile = (id) => page.evaluate((i) => { const e = document.getElementById(i); return e && !e.hidden && e.getClientRects().length ? e.textContent : ''; }, id);
  page.bilanzQm = () => page.evaluate(() => { const qm = {}; document.querySelectorAll('#bilanz-liste .bilanz__zeile').forEach((z) => { qm[z.dataset.gruppe] = parseInt(z.querySelector('.bilanz__qm').textContent.replace(/\./g, ''), 10); }); return qm; });
  page.werte = () => page.evaluate(() => [...document.querySelectorAll('.masslabel--wert')].filter((e) => e.getClientRects().length).map((e) => e.textContent));
  page.griffe = () => page.evaluate(() => [...document.querySelectorAll('.ed-griff')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { verschieben: e.classList.contains('ed-griff--move'), radius: e.classList.contains('ed-griff--radius'), x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; }));
  page.ecken = () => page.evaluate(() => [...document.querySelectorAll('.ed-griff')].filter((e) => e.getClientRects().length && !e.classList.contains('ed-griff--move') && !e.classList.contains('ed-griff--radius')).map((e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }));
  page.seiten = () => page.evaluate(() => [...document.querySelectorAll('.masslabel')].filter((e) => !e.classList.contains('masslabel--wert') && !e.classList.contains('masslabel--flaeche') && e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { text: e.textContent, x: r.left + r.width / 2, y: r.top + r.height / 2, l: r.left, o: r.top, r: r.right, u: r.bottom }; }));
  page.warteAufEditor = async () => { await page.waitForFunction(() => !document.getElementById('ed-toolbar').hidden); await page.waitForTimeout(700); };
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
    page.suedRand = unten;
  };
  page.tippeMeter = (x, y) => { const [px, py] = page.px(x, y); return page.tippeAuf(px, py); };
  page.ziehe = async (von, nach) => {
    await page.mouse.move(von[0], von[1]); await page.mouse.down();
    await page.mouse.move(von[0] + 4, von[1] + 4, { steps: 2 });
    await page.mouse.move(nach[0], nach[1], { steps: 8 });
    await page.mouse.up(); await page.waitForTimeout(450);
  };
  return page;
}

async function saeen(page, gaerten) {
  await page.addInitScript((liste) => {
    if (localStorage.getItem('test:gesaet')) return;
    localStorage.setItem('test:gesaet', '1');
    for (const g of liste) localStorage.setItem('gruenriss:garten:' + g.id, JSON.stringify(g));
  }, gaerten);
}
async function oeffneGarten(page, gaerten = [vorschlagGarten()], name = 'Probegarten') {
  await saeen(page, gaerten);
  await page.goto(URL_APP); await page.waitForTimeout(1200);
  await page.tippe(`.garten__oeffnen:has-text("${name}")`); await page.warteAufEditor(); await page.waitForTimeout(300);
  await page.messeGrundstueck();
}
async function zurueck(page) { await page.tippe('#ed-zurueck'); await page.waitForTimeout(400); }
async function wiederhole(page) { await page.tippe('#ed-vor'); await page.waitForTimeout(400); }
async function antworte(page, knopf) { await page.tippe(knopf); await page.waitForTimeout(550); }
const STIMMT = '#pk-stimmt', AENDERN = '#pk-aendern', GIBT_ES_NICHT = '#pk-gibt-es-nicht', ALLE = '#pk-alle', UEBERSPRINGEN = '#pk-ueberspringen', SPAETER = '#pk-spaeter', PRUEFEN = '#ed-pruefen';

// Der nachgestellte Luftbild-Dienst (Teil 5), wie im Test „zeichnen“.
async function luftbildDienst(page) {
  const dienst = { aktuell: 0, archiv: 0, antwortAktuell: LUFTBILD_INFO('05.03.2026'), antwortArchiv: ARCHIV_INFO(['2024-06-25', '2022-02-28']), infoWarten: 0, archivWarten: 0 };
  const gml = (r, body) => (body === null ? r.abort() : r.fulfill({ status: 200, contentType: 'application/vnd.ogc.gml; charset=UTF-8', headers: { 'access-control-allow-origin': '*' }, body }));
  await page.route('**/www.wms.nrw.de/**', async (r) => {
    const u = new URL(r.request().url());
    const anfrage = u.searchParams.get('REQUEST');
    const ebene = u.searchParams.get('QUERY_LAYERS');
    if (anfrage === 'GetFeatureInfo' && ebene === 'nw_dop_utm_info') { if (dienst.infoWarten) await new Promise((w) => setTimeout(w, dienst.infoWarten)); dienst.aktuell++; return gml(r, dienst.antwortAktuell).catch(() => {}); }
    if (anfrage === 'GetFeatureInfo' && ebene === 'nw_hist_dop_info') { if (dienst.archivWarten) await new Promise((w) => setTimeout(w, dienst.archivWarten)); dienst.archiv++; return gml(r, dienst.antwortArchiv).catch(() => {}); }
    if (anfrage === 'GetMap') {
      const archiv = (u.searchParams.get('LAYERS') || '').startsWith('nw_hist_dop_');
      return r.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: archiv ? KACHEL_ARCHIV : KACHEL_AKTUELL }).catch(() => {});
    }
    return r.abort();
  });
  return dienst;
}
const zeileLuftbild = (page) => page.evaluate(() => { const k = document.getElementById('luftbild-sommer'); return { text: document.getElementById('luftbild-text').textContent.replace(/\u00a0/g, ' '), gedrueckt: k.getAttribute('aria-pressed'), aus: k.getAttribute('aria-disabled') === 'true' }; });
const warteAufLuftbild = (page, muster) => page.waitForFunction((m) => new RegExp(m).test(document.getElementById('luftbild-text').textContent.replace(/\u00a0/g, ' ')), muster.source, { timeout: 8000 });
// Welches Luftbild zeigt die Karte im Grundstück (an vier Stellen)? Die
// Stellen liegen abseits von Haus, Vorschlägen, Schildern und Etiketten –
// sonst läge dort etwas Weißes über dem Luftbild.
async function kartenbild(page) {
  const stellen = [[2, 2], [18, 11], [27, 20], [14, 4]].map(([x, y]) => page.px(x, y).map(Math.round));
  const foto = (await page.screenshot()).toString('base64');
  return page.evaluate(async ({ b64, stellen }) => {
    const bild = new Image(); bild.src = 'data:image/png;base64,' + b64; await bild.decode();
    const f = document.createElement('canvas'); f.width = bild.width; f.height = bild.height;
    const s = f.getContext('2d'); s.drawImage(bild, 0, 0);
    const art = stellen.map(([x, y]) => { const [r, , b] = s.getImageData(x, y, 1, 1).data; return r - b > 60 ? 'aktuell' : b - r > 60 ? 'sommer' : 'keins'; });
    return art.every((x) => x === art[0]) ? art[0] : art.join('/');
  }, { b64: foto, stellen });
}
async function warteAufKartenbild(page, erwartet) {
  let bild = '';
  for (let i = 0; i < 16; i++) { bild = await kartenbild(page); if (bild === erwartet) break; await page.waitForTimeout(250); }
  return bild;
}
// Die Farbe [r, g, b] an einer Stelle des Grundstücks (in Metern) – aus
// einem Bildschirmfoto.
async function farbeBei(page, x, y) {
  const [px, py] = page.px(x, y).map(Math.round);
  const foto = (await page.screenshot()).toString('base64');
  return page.evaluate(async ({ b64, px, py }) => {
    const bild = new Image(); bild.src = 'data:image/png;base64,' + b64; await bild.decode();
    const f = document.createElement('canvas'); f.width = bild.width; f.height = bild.height;
    const s = f.getContext('2d'); s.drawImage(bild, 0, 0);
    return [...s.getImageData(px, py, 1, 1).data].slice(0, 3);
  }, { b64: foto, px, py });
}
// Ist der Rand einer Form gestrichelt? Abgetastet wird eine Strecke (in
// Metern) aus einem Bildschirmfoto: Wie oft wechselt es zwischen Strich
// und Lücke?
async function strichelung(page, von, nach) {
  const [x0, y0] = page.px(...von); const [x1, y1] = page.px(...nach);
  const foto = (await page.screenshot()).toString('base64');
  return page.evaluate(async ({ b64, x0, y0, x1, y1 }) => {
    const bild = new Image(); bild.src = 'data:image/png;base64,' + b64; await bild.decode();
    const f = document.createElement('canvas'); f.width = bild.width; f.height = bild.height;
    const s = f.getContext('2d'); s.drawImage(bild, 0, 0);
    const n = Math.max(20, Math.round(Math.hypot(x1 - x0, y1 - y0)));
    const dunkel = [];
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / n); const y = Math.round(y0 + ((y1 - y0) * i) / n);
      const [r, g, b] = s.getImageData(x, y, 1, 1).data; dunkel.push(r + g + b < 450);
    }
    let wechsel = 0; for (let i = 1; i < dunkel.length; i++) if (dunkel[i] !== dunkel[i - 1]) wechsel++;
    return { wechsel, anteil: dunkel.filter(Boolean).length / dunkel.length };
  }, { b64: foto, x0, y0, x1, y1 });
}

(async () => {
  const browser = await chromium.launch();
  // Die Texte der App – genau so, wie src/vorschlaege.js sie bildet.
  const V = await import(pathToFileURL(path.join(__dirname, '..', 'src', 'vorschlaege.js')).href);
  const texteVon = (v) => ({ nummer: `Vorschlag ${v.rang}`, titel: V.titel(v, 'fein'), stand: V.standAngabe(v), begruendung: V.begruendung(v) });
  const S7 = SIEBEN();

  async function teil(nr, name, optionen, ablauf) {
    if (NUR.length && !NUR.includes(nr)) return;
    console.log(`\n--- Teil ${nr}: ${name} ---`);
    const page = await neueSeite(browser, optionen);
    try {
      await ablauf(page);
    } catch (e) {
      pruefe(`Teil ${nr} läuft ohne Abbruch durch`, false, String(e && e.message ? e.message : e).split('\n')[0]);
      await page.screenshot({ path: `abbruch-vorschlaege-teil-${nr}.png` }).catch(() => {});
    }
    await page.waitForTimeout(500).catch(() => {});
    const kataster = page.katasterErlaubt ? 0 : page.netz.kataster;
    pruefe(`Teil ${nr}: keine Fehler auf der Seite, kein unerwartetes Browser-Fenster${page.katasterErlaubt ? '' : ', keine Anfrage ans Kataster'}`, page.fehler.length === 0 && kataster === 0, page.fehler.join(' | ') + (kataster ? ` | ${kataster} Kataster-Anfrage(n)` : ''));
    await page.context().close();
  }

  // =======================================================================
  // Teil 1: Prüf-Karte, Stimmt, Gibt es nicht, Rückgängig, Später (Desktop)
  // =======================================================================
  await teil(1, 'Prüf-Karte: öffnen, Stimmt, Gibt es nicht, Rückgängig, Runde 2, Später (Desktop)', {}, async (page) => {
    await oeffneGarten(page);
    const p1 = { hinweis: await page.hinweis(), knopf: await page.zeile('ed-pruefen'), bilanz: await page.zeile('bilanz-vorschlaege'), qm: await page.bilanzQm(), schilder: (await page.schilder()).length, karte: await page.karte() };
    pruefe('PK1 Ein Garten mit 7 offenen Vorschlägen: Die Leiste sagt es („7 Vorschläge sind noch offen – …“), daneben „Vorschläge prüfen (7)“; in der Flächenbilanz „Nicht mitgezählt: 7 offene Vorschläge“ – bebaut ist nur das Haus (99 m², die Garage des Vorschlags zählt nicht); auf der Karte noch keine Vorschläge, keine Prüf-Karte',
      p1.hinweis === V.LEISTE.offen(7) && p1.knopf === V.KNOEPFE.pruefen(7) && p1.bilanz === V.bilanzZeile(7) && p1.qm.bebaut === 99 && p1.schilder === 0 && p1.karte === null, J(p1));

    await page.tippe(PRUEFEN); await page.waitForTimeout(600);
    const k1 = await page.karte();
    const soll1 = texteVon(S7[0]);
    const umgebung = { typen: await page.sichtbar('#ed-chips'), schliessen: await page.sichtbar('#ed-close'), hinweis: await page.sichtbar('#ed-hint') };
    pruefe('PK2 „Vorschläge prüfen (7)“: Die Prüf-Karte zeigt Vorschlag 1 – „Garage laut Kataster“, „Stand Okt. 2024“, „Steht so im Kataster, fehlt aber noch im Plan.“ (die Texte aus vorschlaege.js), die Knöpfe „Stimmt“, „Ändern“, „Gibt es nicht“, „Alle 3 übernehmen“, „Überspringen“, „Später“ und „7 Vorschläge – zählen erst nach „Stimmt““',
      !!k1 && k1.nummer === soll1.nummer && k1.titel === soll1.titel && k1.titel === 'Garage laut Kataster' && k1.typ === 'Garage' && k1.stand === 'Stand Okt. 2024' && k1.begruendung === soll1.begruendung && k1.stimmt === 'Stimmt' && k1.aendern === 'Ändern' && k1.gibtEsNicht === 'Gibt es nicht' && k1.alle === 'Alle 3 übernehmen' && k1.ueberspringen === 'Überspringen' && k1.spaeter === 'Später' && k1.status === '7 Vorschläge – zählen erst nach „Stimmt“', J(k1));
    pruefe('PK2 … sie steht an Stelle der übrigen Leiste: keine Typen, kein Hinweis, kein „Schließen“', !umgebung.typen && !umgebung.schliessen && !umgebung.hinweis, J(umgebung));
    const sch = await page.schilder();
    pruefe('PK3 Auf der Karte die Ladung der Runde 1: „Vorschlag 1“ über der Garage, die Schilder „2“ und „3“ – Runde 2 noch nicht', J(sch.map((s) => s.text).sort()) === J(['2', '3', 'Vorschlag 1']) && sch.find((s) => s.gezeigt).text === 'Vorschlag 1', J(sch.map((s) => s.text)));
    const strich = await strichelung(page, [5.5, 11], [10.5, 11]);
    pruefe('PK3 … gestrichelt gezeichnet: Der Rand der vorgeschlagenen Garage wechselt zwischen Strich und Lücke', strich.wechsel >= 4 && strich.anteil > 0.2 && strich.anteil < 0.9, J(strich));
    await page.screenshot({ path: 'v1-pruefkarte.png' });

    // ---- Stimmt ----
    await antworte(page, STIMMT);
    const g2 = await page.garten();
    const garage = g2.objekte.find((o) => o.typ === 'garage');
    const k2 = await page.karte();
    pruefe('PK4 „Stimmt“: Die Garage ist im Plan – mit ihrer Herkunft aus dem Kataster (Stand, Kennung, Bezeichnung) – und gespeichert; die Antwort steht unter „erledigt“',
      !!garage && garage.herkunft.quelle === 'kataster' && garage.herkunft.kennung === 'DENWTEST0000GARAGE' && garage.herkunft.art === 'Gebäude zum Parken' && g2.vorschlaege.offen.length === 6 && g2.vorschlaege.erledigt.length === 1 && g2.vorschlaege.erledigt[0].antwort === 'stimmt' && g2.vorschlaege.erledigt[0].typ === 'garage', J({ garage, erledigt: g2.vorschlaege.erledigt }));
    pruefe('PK4 … die Prüf-Karte zeigt Vorschlag 2 („Baum, etwa 8 m hoch“), die Statuszeile „Übernommen · Vorschlag 1 von 7“, „Alle 2 übernehmen“', !!k2 && k2.nummer === 'Vorschlag 2' && k2.titel === 'Baum, etwa 8 m hoch' && k2.begruendung === texteVon(S7[1]).begruendung && k2.status === 'Übernommen · Vorschlag 1 von 7' && k2.alle === 'Alle 2 übernehmen', J(k2));
    const p4 = { qm: await page.bilanzQm(), bilanz: await page.zeile('bilanz-vorschlaege'), werte: await page.werte() };
    pruefe('PK4 … jetzt zählt sie: bebaut 135 m² (Haus und Garage), „Nicht mitgezählt: 6 offene Vorschläge“, auf der Karte „Garage · 36 m²“', p4.qm.bebaut === 135 && p4.bilanz === V.bilanzZeile(6) && p4.werte.includes('Garage · 36 m²'), J(p4));
    // Der Baum Nr. 2 steht dicht an der Nordgrenze, ganz oben im Bild: Über
    // ihm ist kein Platz für „Vorschlag 2“ – das Schild steht darunter, ganz
    // zu sehen (die Karte muss dafür nicht rücken).
    await page.messeGrundstueck();
    const s4 = await page.schildFrei();
    const kroneMitte = page.px(36, 27.5)[1];
    pruefe('PK4 … „Vorschlag 2“ steht ganz frei im Bild – unter der Krone, denn darüber (am oberen Bildrand) ist kein Platz', s4.frei && s4.text === 'Vorschlag 2' && s4.y > kroneMitte, J({ s4, kroneMitte: Math.round(kroneMitte) }));

    // ---- Rückgängig / Wiederholen ----
    await zurueck(page);
    const g3 = await page.garten(); const k3 = await page.karte();
    pruefe('PK5 „Rückgängig“: Die Garage ist wieder weg (auch im Speicher), der Vorschlag wieder offen – die Prüf-Karte zeigt ihn: „Zurückgenommen · Vorschlag 1 von 7“; bebaut wieder 99 m²',
      !g3.objekte.some((o) => o.typ === 'garage') && g3.vorschlaege.offen.length === 7 && g3.vorschlaege.erledigt.length === 0 && !!k3 && k3.nummer === 'Vorschlag 1' && k3.status === 'Zurückgenommen · Vorschlag 1 von 7' && (await page.bilanzQm()).bebaut === 99, J({ k3, offen: g3.vorschlaege.offen.length }));
    await wiederhole(page);
    const k4 = await page.karte();
    pruefe('PK6 „Wiederholen“: Die Garage ist wieder da; die Prüf-Karte geht weiter zu Vorschlag 2: „Wiederhergestellt · Vorschlag 1 von 7“', (await page.garten()).objekte.some((o) => o.typ === 'garage') && !!k4 && k4.nummer === 'Vorschlag 2' && k4.status === 'Wiederhergestellt · Vorschlag 1 von 7', J(k4));

    // ---- Gibt es nicht ----
    await antworte(page, GIBT_ES_NICHT);
    const g5 = await page.garten(); const k5 = await page.karte();
    pruefe('PK7 „Gibt es nicht“ (Vorschlag 2): nicht im Plan, gemerkt („gibt-es-nicht“) – weiter zu Vorschlag 3 („Hecke, etwa 1,4 m hoch“): „Verworfen · Vorschlag 2 von 7“',
      !g5.objekte.some((o) => o.typ === 'baum') && g5.vorschlaege.erledigt.map((e) => e.antwort).join() === 'stimmt,gibt-es-nicht' && !!k5 && k5.nummer === 'Vorschlag 3' && k5.titel === 'Hecke, etwa 1,4 m hoch' && k5.status === 'Verworfen · Vorschlag 2 von 7' && k5.alle === null, J(k5));
    pruefe('PK7 … mit nur noch einem offenen in Runde 1 gibt es kein „Alle übernehmen“ und kein „Überspringen“', k5.alle === null && k5.ueberspringen === null, J(k5));
    // Strg + Z nimmt „Gibt es nicht“ zurück, Strg + Y wiederholt es.
    await page.keyboard.press('Control+z'); await page.waitForTimeout(400);
    const kz = await page.karte();
    await page.keyboard.press('Control+y'); await page.waitForTimeout(400);
    const ky = await page.karte();
    pruefe('PK7 … Strg + Z bringt Vorschlag 2 zurück („Zurückgenommen · Vorschlag 2 von 7“), Strg + Y verwirft ihn wieder', kz && kz.nummer === 'Vorschlag 2' && kz.status === 'Zurückgenommen · Vorschlag 2 von 7' && ky && ky.nummer === 'Vorschlag 3' && ky.status === 'Wiederhergestellt · Vorschlag 2 von 7', J({ kz, ky }));

    // ---- Doppelklick auf „Stimmt“: nur eine Antwort ----
    await page.dblclick(STIMMT); await page.waitForTimeout(700);
    const g6 = await page.garten(); const k6 = await page.karte();
    pruefe('PK8 Ein Doppelklick auf „Stimmt“ (Vorschlag 3) beantwortet nur ihn – nicht auch den nächsten, den noch niemand gesehen hat', g6.vorschlaege.erledigt.length === 3 && g6.vorschlaege.offen.length === 4 && g6.objekte.some((o) => o.typ === 'hecke'), J(g6.vorschlaege.erledigt.map((e) => e.typ + ':' + e.antwort)));
    pruefe('PK9 Runde 1 ist durch: Vorschlag 4 („Baum, etwa 8 m hoch“, „… steht auf der Grenze – vielleicht ein Nachbarbaum.“) mit „Weitere, etwas unsicherer · Vorschlag 4 von 7“; auf der Karte jetzt die Runde 2 (4 bis 7)',
      !!k6 && k6.nummer === 'Vorschlag 4' && k6.begruendung === texteVon(S7[3]).begruendung && k6.status === 'Weitere, etwas unsicherer · Vorschlag 4 von 7' && J((await page.schilder()).map((s) => s.text).sort()) === J(['5', '6', '7', 'Vorschlag 4']), J({ k6, schilder: (await page.schilder()).map((s) => s.text) }));

    // Die Krone des gezeigten Baum-Vorschlags Nr. 4 (innen, neben seinem
    // Schild) – zum Vergleich mit dem Nachbarbaum gleich danach.
    await page.messeGrundstueck();
    const baumFarbe = await farbeBei(page, 20, 28.6);

    // ---- Überspringen, Tipp auf die Karte ----
    await antworte(page, UEBERSPRINGEN);
    const k7 = await page.karte();
    pruefe('PK10 „Überspringen“: Vorschlag 5 („Nachbarbaum, etwa 9 m hoch“, „Krone rund 10 m breit, ragt vom Nachbarn herein.“) – „Vorschlag 5 von 7“', !!k7 && k7.nummer === 'Vorschlag 5' && k7.titel === 'Nachbarbaum, etwa 9 m hoch' && k7.begruendung === 'Krone rund 10 m breit, ragt vom Nachbarn herein.' && k7.status === 'Vorschlag 5 von 7', J(k7));
    // Seine Krone ragt oben aus dem Bild: Die Karte rückt – aber nur so weit
    // wie nötig. Die Schilder der übrigen Vorschläge (Nr. 6 und 7 im Süden
    // des Grundstücks) bleiben frei und lassen sich antippen (rückte sie ihn
    // in die Mitte, lägen sie unter der Leiste).
    const s10 = await page.schildFrei();
    const frei10 = { s6: await page.antippbar('6'), s7: await page.antippbar('7') };
    pruefe('PK10 … die Krone des Nachbarbaums ragte oben aus dem Bild: Die Karte rückt ihn herein – „Vorschlag 5“ steht ganz frei, und die Schilder 6 und 7 lassen sich weiter antippen (nichts liegt über ihnen)', s10.frei && s10.text === 'Vorschlag 5' && frei10.s6 && frei10.s7, J({ s10, frei10 }));
    await page.messeGrundstueck(); // (die Karte ist gerückt)
    // Der Nachbarbaum-Vorschlag in seinen Farben: hell gefüllt (#b5ddb0),
    // nicht dunkelgrün wie ein Baum (#3f9b46) – beide gleich durchscheinend,
    // denn beide sind der gezeigte Vorschlag.
    const nachbarFarbe = await farbeBei(page, 37, 28);
    const hell = (c) => c[0] + c[1] + c[2];
    pruefe('PK10 … der Nachbarbaum-Vorschlag ist in seinen Farben gezeichnet: grün und deutlich heller gefüllt als der Baum-Vorschlag Nr. 4 (beide als gezeigter Vorschlag)', hell(nachbarFarbe) > hell(baumFarbe) + 60 && nachbarFarbe[1] > nachbarFarbe[0] && nachbarFarbe[1] > nachbarFarbe[2] && baumFarbe[1] > baumFarbe[0], J({ baumFarbe, nachbarFarbe }));
    const schild6 = (await page.schilder()).find((s) => s.text === '6');
    await page.tippeAuf(schild6.x, schild6.y); await page.waitForTimeout(500);
    const k8 = await page.karte();
    pruefe('PK11 Ein Tipp auf das Schild „6“: Die Prüf-Karte zeigt Vorschlag 6 („Gartenhaus, etwa 2,4 m hoch“) – „Vorschlag 6 von 7“; über ihm steht jetzt „Vorschlag 6“', !!k8 && k8.nummer === 'Vorschlag 6' && k8.titel === 'Gartenhaus, etwa 2,4 m hoch' && k8.status === 'Vorschlag 6 von 7' && (await page.schilder()).find((s) => s.gezeigt).text === 'Vorschlag 6', J(k8));
    // (neben sein Schild in der Mitte: 1,35 m von der Mitte, die Krone hat 2 m)
    await page.tippeMeter(24.9, 10); await page.waitForTimeout(500);
    const k9 = await page.karte();
    pruefe('PK11 … ebenso ein Tipp auf die Krone des Vorschlags 7 (neben sein Schild)', !!k9 && k9.nummer === 'Vorschlag 7' && k9.status === 'Vorschlag 7 von 7', J(k9));
    await page.tippeMeter(2, 2); await page.waitForTimeout(400);
    pruefe('PK11 … ein Tipp daneben (auf das leere Grundstück) ändert nichts', ((await page.karte()) || {}).nummer === 'Vorschlag 7');

    // ---- Später ----
    await antworte(page, SPAETER);
    const p12 = { karte: await page.karte(), hinweis: await page.hinweis(), knopf: await page.zeile('ed-pruefen'), schilder: (await page.schilder()).length, typen: await page.sichtbar('#ed-chips'), schliessen: await page.sichtbar('#ed-close') };
    pruefe('PK12 „Später“: Die Prüf-Karte geht zu, die Vorschläge bleiben offen – die Leiste sagt „4 Vorschläge sind noch offen – …“, „Vorschläge prüfen (4)“; Typen und „Schließen“ sind wieder da, auf der Karte keine Vorschläge',
      p12.karte === null && p12.hinweis === V.LEISTE.offen(4) && p12.knopf === V.KNOEPFE.pruefen(4) && p12.schilder === 0 && p12.typen && p12.schliessen, J(p12));
    // Esc während der Prüfung ist wie „Später“
    await page.tippe(PRUEFEN); await page.waitForTimeout(500);
    const kStart = await page.karte();
    await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    pruefe('PK12 … „Vorschläge prüfen (4)“ beginnt mit Vorschlag 4 („4 Vorschläge – zählen erst nach „Stimmt““); Esc ist wie „Später“', !!kStart && kStart.nummer === 'Vorschlag 4' && kStart.status === '4 Vorschläge – zählen erst nach „Stimmt“' && (await page.karte()) === null && (await page.hinweis()) === V.LEISTE.offen(4), J(kStart));

    // ---- Neu laden ----
    await page.reload(); await page.waitForTimeout(1200);
    if (!(await page.sichtbar('.garten__oeffnen'))) { await page.tippe('#gaerten-knopf'); await page.waitForTimeout(300); }
    await page.tippe('.garten__oeffnen:has-text("Probegarten")'); await page.warteAufEditor();
    const g13 = await page.garten();
    pruefe('PK13 Neu geladen und den Garten geöffnet: Die Leiste sagt wieder „4 Vorschläge sind noch offen – …“, „Vorschläge prüfen (4)“; die beantworteten kommen nicht wieder', (await page.hinweis()) === V.LEISTE.offen(4) && (await page.zeile('ed-pruefen')) === V.KNOEPFE.pruefen(4) && g13.vorschlaege.offen.map((v) => v.rang).join() === '4,5,6,7' && g13.vorschlaege.erledigt.length === 3, J({ offen: g13.vorschlaege.offen.map((v) => v.rang) }));
  });

  // =======================================================================
  // Teil 2: Alle übernehmen, Ladungen, das Ende (Desktop)
  // =======================================================================
  await teil(2, '„Alle übernehmen“, Ladungen zu je 10, das Ende der Prüfung (Desktop)', {}, async (page) => {
    await oeffneGarten(page, [vorschlagGarten(DREIZEHN()), vorschlagGarten([baumV('z1', 1, 20, 10, 2), baumV('z2', 2, 30, 10, 2)], { id: 'g-zwei', name: 'Zweiergarten' })]);
    await page.tippe(PRUEFEN); await page.waitForTimeout(500);
    const k0 = await page.karte();
    pruefe('AL1 13 Vorschläge: „13 Vorschläge – zählen erst nach „Stimmt““, Vorschlag 1, „Alle 3 übernehmen“', !!k0 && k0.status === '13 Vorschläge – zählen erst nach „Stimmt“' && k0.nummer === 'Vorschlag 1' && k0.alle === 'Alle 3 übernehmen', J(k0));
    await antworte(page, ALLE);
    const g1 = await page.garten(); const k1 = await page.karte();
    const schilder1 = (await page.schilder()).map((s) => s.text);
    pruefe('AL2 „Alle 3 übernehmen“: drei Bäume im Plan (mit Herkunft), drei Antworten „stimmt“; weiter in Runde 2 – „Weitere, etwas unsicherer · Vorschlag 4 von 13“, ohne „Alle übernehmen“',
      g1.objekte.filter((o) => o.typ === 'baum' && o.herkunft && o.herkunft.quelle === 'hoehenmodell').length === 3 && g1.vorschlaege.erledigt.length === 3 && g1.vorschlaege.erledigt.every((e) => e.antwort === 'stimmt') && !!k1 && k1.nummer === 'Vorschlag 4' && k1.status === 'Weitere, etwas unsicherer · Vorschlag 4 von 13' && k1.alle === null, J({ k1 }));
    pruefe('AL3 … auf der Karte die erste Ladung der Runde 2: Nr. 4 bis 10 (höchstens 10, nach Nummern) – nicht 11 bis 13', J(schilder1.sort()) === J(['10', '5', '6', '7', '8', '9', 'Vorschlag 4']), J(schilder1));
    await zurueck(page);
    const g2 = await page.garten(); const k2 = await page.karte();
    pruefe('AL4 EIN „Rückgängig“ nimmt alle drei zurück: kein Baum mehr im Plan, alle 13 offen – „Zurückgenommen · Vorschlag 1 von 13“', g2.objekte.filter((o) => o.typ === 'baum').length === 0 && g2.vorschlaege.offen.length === 13 && !!k2 && k2.nummer === 'Vorschlag 1' && k2.status === 'Zurückgenommen · Vorschlag 1 von 13' && k2.alle === 'Alle 3 übernehmen', J(k2));
    await wiederhole(page);
    pruefe('AL4 … „Wiederholen“ übernimmt sie wieder in einem Schritt', (await page.garten()).objekte.filter((o) => o.typ === 'baum').length === 3 && ((await page.karte()) || {}).nummer === 'Vorschlag 4');
    for (let i = 4; i <= 10; i++) await antworte(page, GIBT_ES_NICHT);
    const k3 = await page.karte();
    pruefe('AL5 Die Ladung 4 bis 10 verworfen: Die nächste Ladung beginnt – „Weitere, etwas unsicherer · Vorschlag 11 von 13“, auf der Karte 11 bis 13', !!k3 && k3.nummer === 'Vorschlag 11' && k3.status === 'Weitere, etwas unsicherer · Vorschlag 11 von 13' && J((await page.schilder()).map((s) => s.text).sort()) === J(['12', '13', 'Vorschlag 11']), J(k3));
    await antworte(page, STIMMT); await antworte(page, STIMMT); await antworte(page, GIBT_ES_NICHT);
    const p6 = { karte: await page.karte(), hinweis: await page.hinweis(), knopf: await page.sichtbar(PRUEFEN), bilanz: await page.zeile('bilanz-vorschlaege'), schilder: (await page.schilder()).length };
    pruefe('AL6 Alles geprüft: Die Prüf-Karte geht zu, die Leiste sagt „Alle Vorschläge geprüft: 5 übernommen, 8 verworfen.“; kein „Vorschläge prüfen“, keine Zeile „Nicht mitgezählt“ mehr', p6.karte === null && p6.hinweis === V.LEISTE.allesGeprueft(5, 8) && !p6.knopf && p6.bilanz === '' && p6.schilder === 0, J(p6));
    await zurueck(page);
    const k7 = await page.karte();
    pruefe('AL7 „Rückgängig“ danach öffnet die Prüf-Karte wieder mit dem letzten Vorschlag: „Zurückgenommen · Vorschlag 13 von 13“', !!k7 && k7.nummer === 'Vorschlag 13' && k7.status === 'Zurückgenommen · Vorschlag 13 von 13', J(k7));
    await page.screenshot({ path: 'v2-ladungen.png' });

    // Ein zweiter Garten, nur Runde 1: „Alle 2 übernehmen“ – und nichts mehr offen.
    await antworte(page, SPAETER);
    await page.tippe('#ed-close'); await page.waitForTimeout(500);
    if (!(await page.sichtbar('.garten__oeffnen'))) { await page.tippe('#gaerten-knopf'); await page.waitForTimeout(300); }
    await page.tippe('.garten__oeffnen:has-text("Zweiergarten")'); await page.warteAufEditor();
    await page.tippe(PRUEFEN); await page.waitForTimeout(500);
    await antworte(page, ALLE);
    pruefe('AL8 Nur Runde 1, „Alle 2 übernehmen“: Die Leiste sagt „2 Vorschläge übernommen – „Rückgängig“ nimmt sie zurück.“', (await page.karte()) === null && (await page.hinweis()) === V.LEISTE.alleUebernommen(2) && (await page.garten('g-zwei')).objekte.filter((o) => o.typ === 'baum').length === 2, await page.hinweis());
  });

  // =======================================================================
  // Teil 3: Ändern (Desktop)
  // =======================================================================
  await teil(3, '„Ändern“: kleine Korrektur, überlappender Nachbarbaum, Löschen, ein Schritt (Desktop)', {}, async (page) => {
    await oeffneGarten(page);
    await page.tippe(PRUEFEN); await page.waitForTimeout(500);
    await antworte(page, UEBERSPRINGEN); // Vorschlag 2: der Baum, dessen Krone die des Nachbarbaums Nr. 5 überlappt
    await antworte(page, AENDERN);
    const g1 = await page.garten();
    const baum = g1.objekte.find((o) => o.typ === 'baum');
    const griffe = await page.griffe();
    const zeile = { typ: await page.evaluate(() => document.getElementById('ed-typ').value), typen: await page.sichtbar('#ed-chips'), schliessen: await page.sichtbar('#ed-close'), fertig: await page.sichtbar('#ed-confirm'), loeschen: await page.sichtbar('#ed-delete'), karte: await page.karte() };
    pruefe('AE1 „Ändern“ (Vorschlag 2): Der Baum ist mit seinen Griffen ausgewählt (Pille „⌀ 7 m“, Rand-Griff), Zeile „Typ“ (Baum), „Fertig“ und „Löschen“ – ohne Typen-Reihe und „Schließen“; die Prüf-Karte ist so lange weg',
      !!baum && griffe.length === 2 && griffe.some((g) => g.radius) && ((await page.evaluate(() => (document.querySelector('.ed-griff--etikett') || {}).textContent)) === '⌀ 7 m') && zeile.typ === 'baum' && !zeile.typen && !zeile.schliessen && zeile.fertig && zeile.loeschen && zeile.karte === null, J({ griffe: griffe.length, zeile }));
    pruefe('AE1 … gespeichert ist der Baum schon im Plan und der Vorschlag nicht mehr offen (nach einem Neuladen stünde er nicht doppelt da)', !!baum && g1.vorschlaege.offen.every((v) => v.id !== 'v-baum') && g1.vorschlaege.erledigt.length === 1);
    // Zwei kleine Korrekturen am Rand-Griff (zusammen gut 30 cm mehr Radius).
    // Die erste ist winzig (2 Bildpunkte): Mit der Maus wandert der Griff
    // mit, der Browser meldet danach aber einen Klick – und zwar auf die
    // Karte neben der Krone, nicht auf den Griff. Das darf „Ändern“ nicht
    // beenden (ein Fehler aus diesem Bau).
    let rand = (await page.griffe()).find((g) => g.radius);
    await page.ziehe([rand.x, rand.y], [rand.x + 2, rand.y]);
    const nachWinzig = { griffe: (await page.griffe()).length, karte: await page.karte() };
    pruefe('AE1 … ein winziger Zug am Rand-Griff (2 Bildpunkte, danach meldet der Browser einen Klick auf die Karte) beendet „Ändern“ nicht: die Griffe bleiben, keine Prüf-Karte', nachWinzig.griffe === 2 && nachWinzig.karte === null, J(nachWinzig));
    rand = (await page.griffe()).find((g) => g.radius);
    await page.ziehe([rand.x, rand.y], [rand.x + 0.2 * page.pxJeMeter, rand.y]);
    const verlaufMitten = await page.verlauf();
    await page.tippe('#ed-confirm'); await page.waitForTimeout(600);
    const g2 = await page.garten(); const k2 = await page.karte();
    const angepasst = g2.objekte.find((o) => o.typ === 'baum');
    pruefe('AE2 Zwei kleine Korrekturen, „Fertig“: Der Baum ist größer (Radius über 3,6 m) und übernommen – „Geändert übernommen · Vorschlag 2 von 7“, Antwort „geaendert“; weiter mit Vorschlag 3',
      !!angepasst && angepasst.radius > 3.6 && angepasst.radius < 4.5 && g2.vorschlaege.erledigt.length === 1 && g2.vorschlaege.erledigt[0].antwort === 'geaendert' && !!k2 && k2.status === 'Geändert übernommen · Vorschlag 2 von 7' && k2.nummer === 'Vorschlag 3', J({ radius: angepasst && angepasst.radius, k2, verlaufMitten }));
    pruefe('AE3 Der Nachbarbaum Nr. 5, dessen Krone sich mit der des Baums überlappt, bleibt offen – eine kleine Korrektur lässt ihn nicht still verschwinden (der Fehler aus dem ersten Bau)', g2.vorschlaege.offen.some((v) => v.id === 'v-nachbar') && g2.vorschlaege.offen.length === 6, J(g2.vorschlaege.offen.map((v) => v.rang)));
    await zurueck(page);
    const g3 = await page.garten(); const k3 = await page.karte();
    pruefe('AE4 EIN „Rückgängig“ nimmt „Ändern“ mit beiden Korrekturen zurück: kein Baum im Plan, Vorschlag 2 wieder offen – „Zurückgenommen · Vorschlag 2 von 7“', !g3.objekte.some((o) => o.typ === 'baum') && g3.vorschlaege.offen.length === 7 && g3.vorschlaege.erledigt.length === 0 && !!k3 && k3.nummer === 'Vorschlag 2' && k3.status === 'Zurückgenommen · Vorschlag 2 von 7', J(k3));
    await wiederhole(page);
    const g4 = await page.garten();
    pruefe('AE4 … „Wiederholen“ bringt den angepassten Baum zurück (gleicher Radius)', etwa((g4.objekte.find((o) => o.typ === 'baum') || {}).radius, angepasst.radius, 0.001) && ((await page.karte()) || {}).nummer === 'Vorschlag 3');
    // Vorschlag 3 (Hecke): „Ändern“, dann „Löschen“
    await antworte(page, AENDERN);
    await page.tippe('#ed-delete'); await page.waitForTimeout(600);
    const g5 = await page.garten(); const k5 = await page.karte();
    pruefe('AE5 „Ändern“, dann „Löschen“ (Hecke): nicht im Plan, Antwort „gibt-es-nicht“ – „Gelöscht · Vorschlag 3 von 7“', !g5.objekte.some((o) => o.typ === 'hecke') && g5.vorschlaege.erledigt.map((e) => e.antwort).join() === 'geaendert,gibt-es-nicht' && !!k5 && k5.status === 'Gelöscht · Vorschlag 3 von 7', J(k5));
    // Vorschlag 1 (Garage): „Ändern“ und gleich Esc – nichts geändert
    await page.waitForTimeout(300);
    const k6a = await page.karte();
    await antworte(page, AENDERN);
    await page.keyboard.press('Escape'); await page.waitForTimeout(500);
    const g6 = await page.garten(); const k6 = await page.karte();
    // (Damit ist Runde 1 durch: Die Statuszeile kündigt Runde 2 an, wie
    // nach jeder letzten Antwort in Runde 1 – siehe PK9.)
    pruefe('AE6 „Ändern“ ohne Änderung, dann Esc: übernommen wie mit „Stimmt“ (Antwort „stimmt“) – Runde 1 ist damit durch: „Weitere, etwas unsicherer · Vorschlag 4 von 7“', !!k6a && k6a.nummer === 'Vorschlag 1' && g6.objekte.some((o) => o.typ === 'garage') && g6.vorschlaege.erledigt[2].antwort === 'stimmt' && !!k6 && k6.nummer === 'Vorschlag 4' && k6.status === 'Weitere, etwas unsicherer · Vorschlag 4 von 7', J(k6));
    // Runde 2: Vorschlag 4, dann der Nachbarbaum – er ist noch da
    const k7 = await page.karte();
    await antworte(page, UEBERSPRINGEN);
    const k8 = await page.karte();
    pruefe('AE7 In Runde 2 steht der Nachbarbaum Nr. 5 zur Prüfung – „Nachbarbaum, etwa 9 m hoch“', !!k7 && k7.nummer === 'Vorschlag 4' && !!k8 && k8.nummer === 'Vorschlag 5' && k8.titel === 'Nachbarbaum, etwa 9 m hoch', J({ k7: k7 && k7.nummer, k8 }));
    // „Ändern“, ein Zug, dann zweimal „Rückgängig“: zuerst der Zug, dann „Ändern“ selbst
    await antworte(page, AENDERN);
    const mitte = (await page.griffe()).find((g) => g.verschieben);
    await page.ziehe([mitte.x, mitte.y], [mitte.x - 0.5 * page.pxJeMeter, mitte.y]);
    await zurueck(page);
    const nachZug = { auswahl: (await page.griffe()).length, karte: await page.karte() };
    await zurueck(page);
    const g9 = await page.garten(); const k9 = await page.karte();
    pruefe('AE8 Während „Ändern“ nimmt „Rückgängig“ zuerst den Zug zurück (der Nachbarbaum bleibt ausgewählt) – das zweite nimmt „Ändern“ selbst zurück: Vorschlag 5 ist wieder offen, „Zurückgenommen · Vorschlag 5 von 7“',
      nachZug.auswahl === 2 && nachZug.karte === null && !g9.objekte.some((o) => o.typ === 'nachbarbaum') && g9.vorschlaege.offen.some((v) => v.id === 'v-nachbar') && !!k9 && k9.nummer === 'Vorschlag 5' && k9.status === 'Zurückgenommen · Vorschlag 5 von 7', J({ nachZug, k9 }));
    await page.screenshot({ path: 'v3-aendern.png' });
  });

  // =======================================================================
  // Teil 4: Von Hand gezeichnet (Desktop)
  // =======================================================================
  await teil(4, 'Von Hand Gezeichnetes macht Vorschläge überflüssig – Übernommenes nicht (Desktop)', {}, async (page) => {
    await oeffneGarten(page);
    // Ein Baum, von Hand auf den Vorschlag 7 gesetzt
    await page.tippe('.chip[data-typ="baum"]'); await page.tippeMeter(24.2, 9.1); await page.waitForTimeout(400);
    await page.tippe('#ed-confirm'); await page.waitForTimeout(300);
    const g1 = await page.garten();
    pruefe('HA1 Ein Baum, von Hand auf den Vorschlag 7 gesetzt: Der Vorschlag entfällt – ohne Antwort; „6 Vorschläge sind noch offen – …“', g1.vorschlaege.offen.map((v) => v.rang).join() === '1,2,3,4,5,6' && g1.vorschlaege.erledigt.length === 0 && (await page.hinweis()) === V.LEISTE.offen(6) && (await page.zeile('ed-pruefen')) === V.KNOEPFE.pruefen(6), J(g1.vorschlaege.offen.map((v) => v.rang)));
    // Ein Gartenhaus über den Vorschlag 6
    await page.tippe('.chip[data-typ="gartenhaus"]'); await page.tippe('#ed-form-rechteck');
    await page.tippeMeter(30, 7.5); await page.waitForTimeout(150); await page.tippeMeter(34, 10.5); await page.waitForTimeout(400);
    await page.tippe('#ed-confirm'); await page.waitForTimeout(300);
    pruefe('HA2 Ein Gartenhaus, von Hand über den Vorschlag 6 gezeichnet: der entfällt', (await page.garten()).vorschlaege.offen.map((v) => v.rang).join() === '1,2,3,4,5');
    await zurueck(page);
    const p3 = { offen: (await page.garten()).vorschlaege.offen.map((v) => v.rang).join(), karte: await page.karte(), knopf: await page.zeile('ed-pruefen') };
    pruefe('HA3 „Rückgängig“: Das Gartenhaus ist weg, der Vorschlag 6 wieder offen – die Prüf-Karte öffnet sich dafür nicht von selbst, „Vorschläge prüfen (6)“', p3.offen === '1,2,3,4,5,6' && p3.karte === null && p3.knopf === V.KNOEPFE.pruefen(6), J(p3));
    // „Stimmt“ auf den Baum 2 (überlappt den Nachbarbaum 5), dann von Hand ein wenig verschieben
    await page.tippe(PRUEFEN); await page.waitForTimeout(400);
    await antworte(page, UEBERSPRINGEN); await antworte(page, STIMMT); await antworte(page, SPAETER);
    await page.messeGrundstueck(); // (falls die Karte während der Prüfung gerückt ist)
    await page.tippeMeter(35, 26); await page.waitForTimeout(400);
    const pille = (await page.griffe()).find((g) => g.verschieben);
    await page.ziehe([pille.x, pille.y], [pille.x - 0.3 * page.pxJeMeter, pille.y]);
    await page.tippe('#ed-confirm'); await page.waitForTimeout(300);
    const g4 = await page.garten();
    const verschoben = g4.objekte.find((o) => o.typ === 'baum' && o.herkunft);
    pruefe('HA4 Der übernommene Baum 2, danach von Hand ein wenig verschoben: Der Nachbarbaum 5 (seine Krone überlappt) bleibt offen', !!verschoben && etwa(meter(verschoben.center)[0], 35.7, 0.15) && g4.vorschlaege.offen.some((v) => v.id === 'v-nachbar'), J({ mitte: verschoben && meter(verschoben.center), offen: g4.vorschlaege.offen.map((v) => v.rang) }));
    // Ein winziger Zug am Dreh-Griff des Hauses (2 Bildpunkte): Der Griff
    // steht über dem Haus, der Klick danach landet auf leerer Karte. Er
    // gilt dem Griff – die Auswahl bleibt (vorher hob er sie auf).
    await page.messeGrundstueck();
    await page.tippeMeter(6, 19); await page.waitForTimeout(400);
    const dreh = await page.evaluate(() => { const e = document.querySelector('.ed-dreh'); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    if (!dreh) throw new Error('Das Haus ist nicht ausgewählt (kein Dreh-Griff)');
    await page.ziehe([dreh.x, dreh.y], [dreh.x + 2, dreh.y]);
    const nachDreh = { griffe: (await page.griffe()).length, typ: await page.evaluate(() => { const e = document.getElementById('ed-eigenschaften'); return e.getClientRects().length ? document.getElementById('ed-typ').value : null; }) };
    pruefe('HA5 Ein winziger Zug am Dreh-Griff des Hauses (der Klick danach landet auf leerer Karte) hebt die Auswahl nicht auf – das Haus bleibt mit seinen Griffen ausgewählt', nachDreh.griffe >= 4 && nachDreh.typ === 'haus', J(nachDreh));
  });

  // =======================================================================
  // Teil 5: Sommerbild (Desktop)
  // =======================================================================
  await teil(5, 'Sommerbild während der Prüfung (Desktop)', {}, async (page) => {
    const dienst = await luftbildDienst(page);
    await oeffneGarten(page);
    await warteAufLuftbild(page, /Luftbild vom/);
    const vorher = { ...(await zeileLuftbild(page)), bild: await warteAufKartenbild(page, 'aktuell') };
    await page.tippe(PRUEFEN);
    await warteAufLuftbild(page, /^Sommerbild vom/).catch(() => {});
    const an = { ...(await zeileLuftbild(page)), bild: await warteAufKartenbild(page, 'sommer') };
    pruefe('SB1 Das aktuelle Luftbild ist ohne Laub (05.03.2026): Mit der Prüfung kommt das Sommerbild von selbst – „Sommerbild vom 25.06.2024 · mit Laub“, der Knopf gedrückt, die Karte zeigt es', vorher.text === 'Luftbild vom 05.03.2026 · ohne Laub' && vorher.bild === 'aktuell' && an.text === 'Sommerbild vom 25.06.2024 · mit Laub' && an.gedrueckt === 'true' && an.bild === 'sommer', J({ vorher, an }));
    await antworte(page, STIMMT);
    pruefe('SB1 … und bleibt während der Prüfung (nach „Stimmt“)', (await kartenbild(page)) === 'sommer');
    await antworte(page, SPAETER);
    const aus = { ...(await zeileLuftbild(page)), bild: await warteAufKartenbild(page, 'aktuell') };
    pruefe('SB2 „Später“: wieder das aktuelle Luftbild – Zeile, Knopf und Karte', aus.text === 'Luftbild vom 05.03.2026 · ohne Laub' && aus.gedrueckt === 'false' && aus.bild === 'aktuell', J(aus));
    // Selbst eingeschaltet: bleibt nach der Prüfung an
    await page.tippe('#luftbild-sommer'); await warteAufLuftbild(page, /^Sommerbild vom/);
    await page.tippe(PRUEFEN); await page.waitForTimeout(500);
    await antworte(page, SPAETER);
    const selbst = { ...(await zeileLuftbild(page)), bild: await warteAufKartenbild(page, 'sommer') };
    pruefe('SB3 Selbst eingeschaltet, dann geprüft, dann „Später“: Das Sommerbild bleibt an', selbst.gedrueckt === 'true' && selbst.bild === 'sommer', J(selbst));
    await page.tippe('#luftbild-sommer'); await warteAufLuftbild(page, /Luftbild vom/);
    // Während der Prüfung selbst ausgeschaltet: bleibt aus
    await page.tippe(PRUEFEN); await warteAufLuftbild(page, /^Sommerbild vom/);
    await page.tippe('#luftbild-sommer'); await page.waitForTimeout(400);
    await antworte(page, STIMMT);
    const ausgeschaltet = { ...(await zeileLuftbild(page)), bild: await warteAufKartenbild(page, 'aktuell') };
    await antworte(page, SPAETER);
    await page.tippe(PRUEFEN); await warteAufLuftbild(page, /^Sommerbild vom/).catch(() => {});
    const wieder = { ...(await zeileLuftbild(page)), bild: await warteAufKartenbild(page, 'sommer') };
    pruefe('SB4 Während der Prüfung selbst ausgeschaltet: Es bleibt aus (auch nach der nächsten Antwort); eine neue Prüfung bringt es wieder', ausgeschaltet.gedrueckt === 'false' && ausgeschaltet.bild === 'aktuell' && wieder.gedrueckt === 'true' && wieder.bild === 'sommer', J({ ausgeschaltet, wieder }));
    await antworte(page, SPAETER);
    await page.tippe('#ed-close'); await page.waitForTimeout(500);
    // Mit Laub: kein Sommerbild
    dienst.antwortAktuell = LUFTBILD_INFO('12.06.2026');
    await page.reload(); await page.waitForTimeout(1200);
    if (!(await page.sichtbar('.garten__oeffnen'))) { await page.tippe('#gaerten-knopf'); await page.waitForTimeout(300); }
    await page.tippe('.garten__oeffnen:has-text("Probegarten")'); await page.warteAufEditor(); await page.messeGrundstueck();
    await warteAufLuftbild(page, /Luftbild vom/);
    const archivVorher = dienst.archiv;
    await page.tippe(PRUEFEN); await page.waitForTimeout(1200);
    const sommerAktuell = { ...(await zeileLuftbild(page)), bild: await kartenbild(page), archiv: dienst.archiv - archivVorher };
    pruefe('SB5 Ist das aktuelle Luftbild mit Laub (12.06.2026), kommt kein Sommerbild – das Archiv wird nicht einmal gefragt', sommerAktuell.text === 'Luftbild vom 12.06.2026 · mit Laub' && sommerAktuell.bild === 'aktuell' && sommerAktuell.archiv === 0, J(sommerAktuell));
    await antworte(page, SPAETER);
    await page.tippe('#ed-close'); await page.waitForTimeout(500);
    // Das Flugdatum kommt erst, während schon geprüft wird
    dienst.antwortAktuell = LUFTBILD_INFO('05.03.2026');
    dienst.infoWarten = 2500;
    await page.reload(); await page.waitForTimeout(1200);
    if (!(await page.sichtbar('.garten__oeffnen'))) { await page.tippe('#gaerten-knopf'); await page.waitForTimeout(300); }
    await page.tippe('.garten__oeffnen:has-text("Probegarten")'); await page.waitForFunction(() => !document.getElementById('ed-toolbar').hidden);
    await page.waitForTimeout(500);
    const frueh = await zeileLuftbild(page);
    await page.tippe(PRUEFEN);
    await warteAufLuftbild(page, /^Sommerbild vom/).catch(() => {});
    await page.messeGrundstueck();
    const spaet = { ...(await zeileLuftbild(page)), bild: await warteAufKartenbild(page, 'sommer') };
    pruefe('SB6 Die Prüfung beginnt, während das Flugdatum noch abgefragt wird – kommt es (ohne Laub), kommt das Sommerbild', /wird abgefragt/.test(frueh.text) && spaet.text === 'Sommerbild vom 25.06.2024 · mit Laub' && spaet.bild === 'sommer', J({ frueh, spaet }));
    dienst.infoWarten = 0;
    await antworte(page, SPAETER);
    // Die Prüfung endet, während das Archiv noch sucht: kein Sommerbild
    await page.tippe('#ed-close'); await page.waitForTimeout(500);
    await page.reload(); await page.waitForTimeout(1200);
    if (!(await page.sichtbar('.garten__oeffnen'))) { await page.tippe('#gaerten-knopf'); await page.waitForTimeout(300); }
    await page.tippe('.garten__oeffnen:has-text("Probegarten")'); await page.warteAufEditor(); await page.messeGrundstueck();
    await warteAufLuftbild(page, /Luftbild vom/);
    dienst.archivWarten = 1500;
    await page.tippe(PRUEFEN); await page.waitForTimeout(300);
    await antworte(page, SPAETER);
    await page.waitForTimeout(2000);
    const zuSpaet = { ...(await zeileLuftbild(page)), bild: await kartenbild(page) };
    pruefe('SB7 „Später“, während das Archiv noch nach dem Sommerbild sucht: Es kommt danach nicht mehr – die Zeile zeigt das aktuelle Luftbild', zuSpaet.text === 'Luftbild vom 05.03.2026 · ohne Laub' && zuSpaet.gedrueckt === 'false' && zuSpaet.bild === 'aktuell', J(zuSpaet));
  });

  // =======================================================================
  // Teil 6: Antwort des Katasters, während gezogen wird (Desktop)
  // =======================================================================
  await teil(6, 'Antwort des Katasters während des Ziehens: „Rückgängig“ setzt nicht auf eine Zwischenlage (Desktop)', {}, async (page) => {
    page.katasterErlaubt = true;
    let antworten = null;
    const antwortBereit = new Promise((w) => (antworten = w));
    await page.route('**/www.wfs.nrw.de/**', async (r) => {
      page.netz.kataster++;
      await antwortBereit;
      r.fulfill({ status: 200, contentType: 'text/xml', body: GEBAEUDE_GML }).catch(() => {});
    });
    const leer = { format: 'gruenriss-garten', version: 5, id: 'g-leer', name: 'Leergarten', geaendert: 1765000000000, flurstuecke: [kopie(FLURSTUECK)], objekte: [] };
    await saeen(page, [leer]);
    await page.goto(URL_APP); await page.waitForTimeout(1200);
    await page.tippe('.garten__oeffnen:has-text("Leergarten")'); await page.warteAufEditor(); await page.waitForTimeout(300);
    await page.messeGrundstueck();
    await page.tippe('#ed-auto'); await page.waitForTimeout(200);
    // Ein Beet als Rechteck – ausgewählt mit seinen Griffen
    await page.tippe('.chip[data-typ="beet"]'); await page.tippe('#ed-form-rechteck');
    await page.tippeMeter(22, 18); await page.waitForTimeout(150); await page.tippeMeter(30, 24); await page.waitForTimeout(500);
    const vorDemZug = (await page.garten('g-leer')).objekte.find((o) => o.typ === 'beet').coords.map(meter);
    const ecke = (await page.ecken()).sort((a, b) => b.x - a.x || b.y - a.y)[0]; // die Ecke rechts unten (30|18)
    // Ziehen: anfassen, ein Stück ziehen – dann kommt die Antwort – weiter ziehen, loslassen
    await page.mouse.move(ecke.x, ecke.y); await page.mouse.down();
    await page.mouse.move(ecke.x + 10, ecke.y + 4, { steps: 4 });
    await page.mouse.move(ecke.x + 2 * page.pxJeMeter, ecke.y, { steps: 6 });
    antworten(); await page.waitForTimeout(900); // die Gebäude sind da (sie warten)
    const waehrend = (await page.garten('g-leer')).objekte.length;
    await page.mouse.move(ecke.x + 4 * page.pxJeMeter, ecke.y, { steps: 6 });
    await page.mouse.up(); await page.waitForTimeout(700);
    const nach = await page.garten('g-leer');
    const beetNach = nach.objekte.find((o) => o.typ === 'beet').coords.map(meter);
    pruefe('ZW1 Die Antwort des Katasters kam, während die Ecke gezogen wurde: Die Garage kommt erst nach dem Loslassen in den Plan', waehrend <= 1 && nach.objekte.some((o) => o.typ === 'garage'), `${waehrend} Objekte während des Ziehens, danach ${nach.objekte.map((o) => o.typ).join(',')}`);
    await zurueck(page);
    const z1 = await page.garten('g-leer');
    const beetZ1 = (z1.objekte.find((o) => o.typ === 'beet') || { coords: [] }).coords.map(meter);
    pruefe('ZW2 Das erste „Rückgängig“ nimmt die Garage zurück – das Beet bleibt, wie es losgelassen wurde (keine Zwischenlage)', !z1.objekte.some((o) => o.typ === 'garage') && J(beetZ1) === J(beetNach), J({ beetZ1: beetZ1.map((p) => p.map((z) => z.toFixed(2))), beetNach: beetNach.map((p) => p.map((z) => z.toFixed(2))) }));
    await zurueck(page);
    const z2 = await page.garten('g-leer');
    const beetZ2 = (z2.objekte.find((o) => o.typ === 'beet') || { coords: [] }).coords.map(meter);
    pruefe('ZW3 Das zweite „Rückgängig“ setzt die Ecke genau dorthin zurück, wo sie vor dem Ziehen war', J(beetZ2) === J(vorDemZug), J({ beetZ2: beetZ2.map((p) => p.map((z) => z.toFixed(2))), vorDemZug: vorDemZug.map((p) => p.map((z) => z.toFixed(2))) }));
  });

  // =======================================================================
  // Teile 7 und 8: am kleinsten Handy (iPhone SE), hochkant und quer
  // =======================================================================
  // Die längsten Texte: eine Hecke beim Nachbarn (lange Begründung), ein
  // Nachbarbaum mit langem Titel – und weit draußen ein Nachbarbaum (Nr. 6),
  // der erst ins Bild rücken muss.
  const handyVorschlaege = () => [
    ...SIEBEN().slice(0, 4),
    vor('v-hecke-aussen', 5, 0.5, ['aussen'], { typ: 'hecke', art: 'linie', coords: [lngLat([0.5, 1]), lngLat([0.5, 28])], hoehe: 2.5, breite: 1.5, herkunft: H }),
    baumV('v-weit', 6, -13, 15, 14, { typ: 'nachbarbaum', merkmale: ['nachbar'], sicherheit: 0.7, hoehe: 12.5 }),
  ];
  // Was am Handy zu prüfen ist (für hochkant und quer gleich): Passt die Karte?
  const misseHandy = (page) => page.evaluate(() => {
    const r = (el) => { const b = el.getBoundingClientRect(); return { l: b.left, o: b.top, r: b.right, u: b.bottom, b: b.width, h: b.height }; };
    const karte = document.getElementById('ed-pruefkarte');
    const leiste = document.getElementById('ed-toolbar');
    const reihen = [...karte.querySelectorAll('.pruefkarte__knoepfe')].map((reihe) => { const k = [...reihe.children].filter((e) => !e.hidden && e.getClientRects().length); return { einZeilig: k.every((e) => Math.abs(e.getBoundingClientRect().top - k[0].getBoundingClientRect().top) < 1), hoehen: k.map((e) => Math.round(e.getBoundingClientRect().height)) }; });
    const begr = document.getElementById('pk-begruendung');
    const zeilenhoehe = parseFloat(getComputedStyle(begr).lineHeight);
    return { fenster: { b: window.innerWidth, h: window.innerHeight }, leiste: r(leiste), karte: r(karte), knoepfe: r(leiste.querySelector('.toolbar__verlauf')), bilanz: r(document.getElementById('bilanz')), ueberlauf: karte.scrollWidth > karte.clientWidth + 1 || leiste.scrollWidth > leiste.clientWidth + 1, reihen, begruendungZeilen: Math.round(begr.getBoundingClientRect().height / zeilenhoehe), begruendungAbgeschnitten: begr.scrollHeight > begr.clientHeight + 1, begruendung: begr.textContent };
  });

  await teil(7, 'Prüf-Karte am kleinsten Handy (iPhone SE hochkant)', { ...devices['iPhone SE'] }, async (page) => {
    await oeffneGarten(page, [vorschlagGarten(handyVorschlaege())]);
    const suedVorher = page.suedRand;
    await page.tippe(PRUEFEN); await page.waitForTimeout(600);
    const m = await misseHandy(page);
    pruefe('SE1 iPhone SE: Die Prüf-Karte liegt ganz in der Leiste, nichts ragt heraus; jede Reihe Knöpfe steht in einer Zeile (die Knöpfe mindestens 32 Bildpunkte hoch)', !m.ueberlauf && m.karte.l >= m.leiste.l && m.karte.r <= m.leiste.r && m.leiste.r <= m.fenster.b && m.reihen.every((x) => x.einZeilig && x.hoehen.every((h) => h >= 32)), J(m));
    // Unter der Prüf-Karte bleibt kein leerer Streifen: Die Reihe der Knöpfe
    // der übrigen Leiste (jetzt ohne Knopf) ist ausgeblendet – dort bleibt
    // nur der Innenrand der Leiste (12 Bildpunkte).
    pruefe('SE1 … unter der Prüf-Karte kein leerer Streifen: nur der Innenrand der Leiste (höchstens 13 Bildpunkte)', m.leiste.u - m.karte.u <= 13, J({ leisteUnten: m.leiste.u, karteUnten: m.karte.u }));
    pruefe('SE2 … die runden Knöpfe stehen frei über der Leiste – nicht auf der Flächenbilanz', m.knoepfe.u <= m.leiste.o && !ueberlappt(m.knoepfe, m.bilanz) && m.knoepfe.o >= 0, J({ knoepfe: m.knoepfe, bilanz: m.bilanz, leiste: m.leiste }));
    // Jede Begründung aus vorschlaege.js – auch die längste und eine
    // gewöhnliche Hecke – steht am kleinsten Handy ganz da: Keine wird mit
    // „…“ abgeschnitten (den Hinweis mit dem ganzen Text gibt es am Handy
    // nicht). Zwei Zeilen reichen dort für keine Hecke – drei dürfen es sein.
    const begruendungen = [...V.LAENGSTE_TEXTE.begruendung, V.begruendung(handyVorschlaege()[2]), V.begruendung(handyVorschlaege()[4])];
    const zeilenProbe = await page.evaluate((texte) => {
      const el = document.getElementById('pk-begruendung');
      const vorher = el.textContent;
      const zh = parseFloat(getComputedStyle(el).lineHeight);
      const aus = texte.map((t) => { el.textContent = t; return { t, ab: el.scrollHeight > el.clientHeight + 1, zeilen: Math.round(el.getBoundingClientRect().height / zh) }; });
      el.textContent = vorher;
      return aus;
    }, begruendungen);
    const schlecht = zeilenProbe.filter((z) => z.ab || z.zeilen > 3);
    pruefe(`SE2 … jede der ${begruendungen.length} Begründungen (die längsten aus vorschlaege.js und zwei gewöhnliche Hecken) steht dort ganz da, in höchstens drei Zeilen – keine wird mit „…“ abgeschnitten`, schlecht.length === 0, J(schlecht.length ? schlecht : zeilenProbe.map((z) => z.zeilen)));
    // Das Grundstück liegt frei über Leiste und Knöpfen – für jeden Vorschlag
    // (die Leiste ist mit den längsten Texten ausgemessen, siehe platzFuerLeiste).
    const frei = [];
    for (let i = 0; i < 5; i++) {
      const mm = await misseHandy(page);
      const k = await page.karte();
      // (Am kleinsten Handy steht das Grundstück links neben den runden
      // Knöpfen – frei heißt: Leiste und Knöpfe verdecken nichts von ihm.)
      frei.push({ nr: k.nummer, frei: !ueberlappt(suedVorher, mm.leiste) && !ueberlappt(suedVorher, mm.knoepfe), zeilen: mm.begruendungZeilen, ganz: !mm.begruendungAbgeschnitten, reihen: mm.reihen.every((x) => x.einZeilig), leisteOben: Math.round(mm.leiste.o) });
      if (i < 4) await antworte(page, i === 0 ? STIMMT : UEBERSPRINGEN);
    }
    pruefe('SE3 … für jeden Vorschlag (auch mit der langen Begründung einer Hecke) verdecken Leiste und runde Knöpfe den Südrand des Grundstücks nicht (sein Etikett); die Begründung steht ganz da (höchstens drei Zeilen), jede Knopfreihe hat eine', frei.every((f) => f.frei && f.zeilen <= 3 && f.ganz && f.reihen), J(frei));
    await page.screenshot({ path: 'v7-iphone-se.png' });
    // Der Nachbarbaum weit draußen (Nr. 6, Runde 2) rückt ins Bild. Dafür
    // erst Runde 1 zu Ende bringen („Gibt es nicht“), dann in Runde 2 weiter.
    for (let i = 0; i < 3 && ((await page.karte()) || {}).nummer !== 'Vorschlag 4'; i++) await antworte(page, GIBT_ES_NICHT);
    let weit = await page.karte();
    for (let i = 0; i < 3 && weit && weit.nummer !== 'Vorschlag 6'; i++) { await antworte(page, UEBERSPRINGEN); weit = await page.karte(); }
    await page.waitForTimeout(600);
    const s4 = await page.schildFrei();
    pruefe('SE4 Ein Vorschlag weit jenseits der Grenze (Nachbarbaum Nr. 6, Krone 28 m breit): Die Karte rückt ihn ins freie Bild – „Vorschlag 6“ steht ganz frei, zwischen Flächenbilanz und Leiste', !!weit && weit.nummer === 'Vorschlag 6' && weit.titel === 'Nachbarbaum, etwa 12,5 m hoch' && s4.frei && s4.text === 'Vorschlag 6', J({ weit, s4 }));
    // Antworten am Handy: „Ändern“, „Fertig“
    await antworte(page, AENDERN);
    const griffe = (await page.griffe()).length;
    await page.tippe('#ed-confirm'); await page.waitForTimeout(500);
    pruefe('SE5 Am Handy „Ändern“ (Griffe da) und „Fertig“: übernommen – „Übernommen · Vorschlag 6 von 6“', griffe === 2 && ((await page.karte()) || {}).status === 'Übernommen · Vorschlag 6 von 6', J(await page.karte()));
    // Ein Tipp mit dem Finger auf das Schild eines anderen Vorschlags
    await page.waitForTimeout(400);
    const gezeigtVorher = ((await page.karte()) || {}).nummer;
    const andere = (await page.schilder()).filter((x) => !x.gezeigt);
    let ziel = null;
    for (const x of andere) if (await page.antippbar(x.text)) { ziel = x; break; }
    if (ziel) { await page.tippeAuf(ziel.x, ziel.y); await page.waitForTimeout(500); }
    const nachTipp = await page.karte();
    pruefe('SE5 … ein Tipp mit dem Finger auf das Schild eines anderen Vorschlags zeigt ihn in der Prüf-Karte', !!ziel && !!nachTipp && nachTipp.nummer === 'Vorschlag ' + ziel.text && nachTipp.nummer !== gezeigtVorher, J({ ziel: ziel && ziel.text, gezeigtVorher, nachTipp: nachTipp && nachTipp.nummer }));
    await page.screenshot({ path: 'v7-iphone-se-ende.png' });
  });

  await teil(8, 'Prüf-Karte am kleinsten Handy quer (iPhone SE)', { ...devices['iPhone SE landscape'] }, async (page) => {
    await oeffneGarten(page, [vorschlagGarten(handyVorschlaege())]);
    const ohne = await page.rahmen('#ed-toolbar');
    await page.tippe(PRUEFEN); await page.waitForTimeout(600);
    const hoehen = [];
    for (let i = 0; i < 5; i++) {
      const m = await misseHandy(page);
      hoehen.push({ nr: ((await page.karte()) || {}).nummer, h: Math.round(m.leiste.h), ueberlauf: m.ueberlauf, reihen: m.reihen.every((x) => x.einZeilig), knoepfeFrei: m.knoepfe.u <= m.leiste.o && !ueberlappt(m.knoepfe, m.bilanz) && m.knoepfe.o >= 0, zeilen: m.begruendungZeilen, abgeschnitten: m.begruendungAbgeschnitten ? m.begruendung : null });
      if (i < 4) await antworte(page, UEBERSPRINGEN);
    }
    pruefe('SE6 iPhone SE quer: Die Knöpfe stehen rechts neben den Texten – die Leiste mit Prüf-Karte ist höchstens 20 Bildpunkte höher als ohne (übrige Leiste ' + ohne.h + ' Bildpunkte), nichts ragt heraus, jede Knopfreihe in einer Zeile, die Begründung höchstens zwei Zeilen', hoehen.every((x) => x.h <= ohne.h + 20 && !x.ueberlauf && x.reihen && x.zeilen <= 2), J(hoehen));
    pruefe('SE7 … die runden Knöpfe stehen frei über der Leiste, nicht auf der Flächenbilanz', hoehen.every((x) => x.knoepfeFrei), J(hoehen));
    // Quer bleibt es bei zwei Zeilen (eine dritte machte die knappe Leiste
    // noch höher): Die Begründung einer Hecke endet dort mit „…“ – offen,
    // wie die Höhe der Leiste im Querformat (kommt mit der Überarbeitung der
    // Handy-Bedienung).
    const abgeschnitten = [...new Set(hoehen.filter((x) => x.abgeschnitten).map((x) => x.abgeschnitten))];
    if (abgeschnitten.length) console.log(`HINWEIS (offen) iPhone SE quer: ${abgeschnitten.length} Begründung(en) nach zwei Zeilen mit „…“ abgeschnitten (ganz nur im Hochformat): ${abgeschnitten.join(' | ')}`);
    const m = await misseHandy(page);
    if (page.suedRand.u > Math.min(m.leiste.o, m.knoepfe.o)) console.log(`HINWEIS (offen) iPhone SE quer: Die Leiste verdeckt den Süden des Grundstücks (Südrand bei ${Math.round(page.suedRand.u)}, Leiste ab ${Math.round(Math.min(m.leiste.o, m.knoepfe.o))}) – wie schon beim Bearbeiten (kommt mit der Überarbeitung der Handy-Bedienung).`);
    await page.screenshot({ path: 'v8-iphone-se-quer.png' });
  });

  // =======================================================================
  // Teil 9: Antwort des Katasters während „Ändern“ (Desktop)
  // =======================================================================
  await teil(9, 'Antwort des Katasters während „Ändern“: ein eigener Schritt für „Rückgängig“ (Desktop)', {}, async (page) => {
    page.katasterErlaubt = true;
    let antworten = null;
    const antwortBereit = new Promise((w) => (antworten = w));
    await page.route('**/www.wfs.nrw.de/**', async (r) => {
      page.netz.kataster++;
      await antwortBereit;
      r.fulfill({ status: 200, contentType: 'text/xml', body: GEBAEUDE_GML }).catch(() => {});
    });
    // Ein Garten mit Vorschlägen, aber (noch) ohne Objekte: Dort stehen
    // „Automatisch erfassen“ und „Vorschläge prüfen“ nebeneinander.
    await oeffneGarten(page, [vorschlagGarten(SIEBEN(), { objekte: [] })]);
    await page.tippe('#ed-auto'); await page.waitForTimeout(200);
    await page.tippe(PRUEFEN); await page.waitForTimeout(500);
    await antworte(page, UEBERSPRINGEN); // Vorschlag 2: der Baum
    await antworte(page, AENDERN);
    const pille = (await page.griffe()).find((g) => g.verschieben);
    await page.ziehe([pille.x, pille.y], [pille.x - page.pxJeMeter, pille.y]);
    antworten(); await page.waitForTimeout(900); // die Antwort ist da – „Ändern“ läuft noch
    const waehrend = (await page.garten()).objekte.map((o) => o.typ);
    await page.tippe('#ed-confirm'); await page.waitForTimeout(800);
    const nach = await page.garten(); const k1 = await page.karte();
    pruefe('ZW4 Die Antwort des Katasters kam, während „Ändern“ lief: Die Garage kommt erst danach in den Plan; der Baum ist „Geändert übernommen“',
      !waehrend.includes('garage') && nach.objekte.some((o) => o.typ === 'garage') && nach.objekte.some((o) => o.typ === 'baum') && !!k1 && k1.status === 'Geändert übernommen · Vorschlag 2 von 7', J({ waehrend, nach: nach.objekte.map((o) => o.typ), k1 }));
    await zurueck(page);
    const z1 = await page.garten();
    pruefe('ZW5 Das erste „Rückgängig“ nimmt nur die Garage zurück – der angepasste Baum bleibt', !z1.objekte.some((o) => o.typ === 'garage') && z1.objekte.some((o) => o.typ === 'baum'), J(z1.objekte.map((o) => o.typ)));
    await zurueck(page);
    const z2 = await page.garten(); const k2 = await page.karte();
    pruefe('ZW5 … das zweite nimmt „Ändern“ zurück: kein Baum, Vorschlag 2 wieder offen – „Zurückgenommen · Vorschlag 2 von 7“', !z2.objekte.some((o) => o.typ === 'baum') && z2.vorschlaege.offen.some((v) => v.id === 'v-baum') && !!k2 && k2.status === 'Zurückgenommen · Vorschlag 2 von 7', J({ objekte: z2.objekte.map((o) => o.typ), k2 }));
  });

  const bad = ergebnisse.filter((e) => !e.ok);
  console.log(`\nERGEBNIS: ${ergebnisse.length - bad.length} von ${ergebnisse.length} Prüfungen bestanden` + (bad.length ? ' – FEHLER: ' + bad.map((b) => b.name).join(' ; ') : ''));
  await browser.close();
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error('SKRIPTFEHLER', e); process.exit(1); });
