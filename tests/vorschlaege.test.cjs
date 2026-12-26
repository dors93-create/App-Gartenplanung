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
//       (auch Strg + Z); Runde 2 sagt „Weitere, etwas unsicherer“; „Überspringen“,
//       ein Tipp auf einen Vorschlag auf der Karte (Schild oder Krone),
//       „Später“ (auch Esc), nach dem Neuladen sagt die Leiste wieder, dass
//       Vorschläge offen sind. „Vorschlag 2“ steht unter seiner Krone, wenn
//       darüber kein Platz ist; ragt ein Vorschlag aus dem Bild, rückt die
//       Karte nur so weit wie nötig (die übrigen Schilder bleiben antippbar).
//       Ein Doppelklick oder Doppeltipp auf eine Antwort (PK8, Teile 33 und
//       34: „Stimmt“, „Gibt es nicht“, „Alle 3 übernehmen“) zählt einmal –
//       auch wenn danach wieder ein Knopf an derselben Stelle liegt.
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
// Die Suche selbst (Teile 10 bis 14) – „Automatisch erfassen“ im leeren
// Garten und „Automatisch ergänzen“ im Garten mit Objekten –, mit dem
// nachgestellten Höhen-Dienst (tests/hoehen-nachbau.cjs, seine Szene liegt
// auf demselben Grundstück) und nachgestelltem Kataster:
//   SU  Der ganze Ablauf (Desktop): „Erfasse amtliche Gebäude …“ (der Knopf
//       gesperrt), „1 Gebäude aus dem Kataster übernommen. Suche jetzt …“,
//       dann beginnt die Prüfung von selbst – mit genau den Vorschlägen, die
//       der Nachbau verspricht (ERWARTET: Nummern, Runden, Titel, Stand,
//       Begründungen, Lage), gefragt mit 15 m Rand; „Stimmt“, „Ändern“,
//       „Gibt es nicht“, „Später“, Neuladen (die Leiste sagt es wieder),
//       weiter prüfen; „Automatisch ergänzen“ schlägt nur noch vor, was
//       weder im Plan steckt noch beantwortet ist – auch die Garage aus dem
//       Kataster; alles beantwortet: „Nichts Neues gefunden …“.
//   SF  Fehler und Grenzen: Höhenmodell nicht erreichbar (beim Erfassen
//       bleiben die Gebäude, beim Ergänzen ändert sich nichts), Kataster
//       nicht erreichbar (dann wird das Höhenmodell gar nicht gefragt), ein
//       Grundstück zu groß für die Höhen (die Gebäude kommen trotzdem) – je
//       mit dem Text aus vorschlaege.js.
//   SZ  Während der Suche gezeichnet: Die Zeichnung bleibt, ein dabei
//       gesetzter Baum kommt nicht noch einmal als Vorschlag; „Schließen“
//       bricht die Suche ab (die Anfragen auch, nichts wird gespeichert);
//       „Rückgängig“ nimmt erst die Vorschläge, dann die Gebäude zurück;
//       der Rückfall auf die groben Höhenklassen („Baum, 5 bis 10 m hoch“).
//   SS  Das Sommerbild kommt mit der Prüfung, die die Suche beginnt, und
//       geht mit „Später“.
//   SH  Am iPhone SE: die Suche, die Prüf-Karte, „Alle 3 übernehmen“ (mit
//       dem Finger), danach die Leiste mit „Automatisch ergänzen“ und
//       „Vorschläge prüfen“ – das Grundstück bleibt frei.
//
// Die Funde der Prüfung von Schritt 2 (Teile 16 bis 27), je mit einer
// Prüfung, damit sie nicht zurückkommen:
//   RP  „Rückgängig“ gleich nach „Vorschläge prüfen“ (nach einer eben fertig
//       gezeichneten Fläche) nimmt die Fläche zurück – die Zeichnung öffnet
//       sich nicht wieder unter der Prüf-Karte.
//   DS  Ein Doppelklick / Doppeltipp auf ein Schild zoomt die Karte nicht
//       (Desktop, iPhone 13).
//   SR  Schilder am Bildrand (eine Hecke an der Ostgrenze, ein Nachbarbaum in
//       der Nordost-Ecke) stehen ganz im Bild, frei; nach dem Drehen des
//       Handys rückt die Karte den Vorschlag wieder herein (iPhone SE, 13).
//   SP  Scheitert die Suche, während die Prüf-Karte offen ist, sagt die
//       Leiste es nach „Später“.
//   AN  Neuladen mitten in „Ändern“: gespeichert wie nach „Fertig“.
//   HL  Ein Höhenbild ohne eine einzige Höhe gilt wie „nicht erreichbar“.
//   KF  Eine Antwort des Katasters mit Status 200, aber ohne Liste von
//       Gebäuden, gilt wie „nicht erreichbar“.
//   MG  „Meine Gärten“: „7 Vorschläge offen“ statt „noch leer“.
//   NO  Ein offener Nachbarbaum bleibt offen – neben einem übernommenen und
//       unter einem selbst gezeichneten Baum, auch bei „Automatisch
//       ergänzen“.
//   VZ  „Vorschlag 4 von 6“: Die Zahl hinter „von“ bleibt.
//   FK  Der Fokus folgt der Prüf-Karte (Tastatur): beim Öffnen in die Karte,
//       bei „Ändern“ auf „Fertig“, nach „Später“ auf „Vorschläge prüfen“.
//   ST  „Später“ trifft am Handy auch ein Tipp knapp darüber oder darunter.
//   HB  Hecken in echter Breite (Rückmeldung der Nutzerin vom 25.12.2026):
//       Ein Hecken-Vorschlag ist so breit zu sehen, wie er erkannt wurde, mit
//       gestricheltem Rand; ein Tipp auf den Rand des Bands zeigt ihn. Nach
//       „Stimmt“ ist er genauso breit im Plan, mit „Ändern“ lässt sich die
//       Breite am Griff einstellen – ein Schritt für „Rückgängig“.
//   BA  Bricht das Handy die Berührung an einem Griff ab (Kontrollzentrum,
//       Anruf, App-Wechsel), gilt das wie Loslassen: Was wartete – hier die
//       Vorschläge der Suche –, kommt an die Reihe, und „Ändern“ geht weiter
//       (der nächste Zug bewegt nur die Karte, „Fertig“ übernimmt; ein
//       Schritt für „Rückgängig“). Jede Art Griff: Test „zeichnen“, Teil 80.
//   HG  Hat das Höhenbild eine Lücke genau auf dem Grundstück (ringsum sind
//       Höhen da), gilt das wie „nicht erreichbar“ – und die Sitzung merkt
//       es sich nicht: Der nächste Versuch fragt neu.
//
// Der Test braucht kein Netz: Luftbild, Kataster, Höhenmodell und
// Adresssuche sind blockiert bzw. nachgestellt. Das erfundene Grundstück
// (40 m × 30 m) ist das des Tests „zeichnen“; Stellen werden in Metern
// darauf angegeben.
// Aufruf: node tests/vorschlaege.test.cjs http://127.0.0.1:5173/ (siehe
// browser.cjs) – nur einzelne Teile: … http://127.0.0.1:5173/ 1,3
// =========================================================================
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
// Zwei schnelle Tipps oder Klicks mit vorgegebenen Zeitpunkten
const { doppeltipp, doppelklick } = require('./tippen.cjs');
// Eine Antwort zurückhalten, bis der Test hingesehen hat
const { neueSchranke } = require('./geduld.cjs');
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
// (Die Teile 10 bis 14 haben eine andere Szene – dort andere Stellen.)
async function kartenbild(page, meterStellen = [[2, 2], [18, 11], [27, 20], [14, 4]]) {
  const stellen = meterStellen.map(([x, y]) => page.px(x, y).map(Math.round));
  const foto = (await page.screenshot()).toString('base64');
  return page.evaluate(async ({ b64, stellen }) => {
    const bild = new Image(); bild.src = 'data:image/png;base64,' + b64; await bild.decode();
    const f = document.createElement('canvas'); f.width = bild.width; f.height = bild.height;
    const s = f.getContext('2d'); s.drawImage(bild, 0, 0);
    const art = stellen.map(([x, y]) => { const [r, , b] = s.getImageData(x, y, 1, 1).data; return r - b > 60 ? 'aktuell' : b - r > 60 ? 'sommer' : 'keins'; });
    return art.every((x) => x === art[0]) ? art[0] : art.join('/');
  }, { b64: foto, stellen });
}
async function warteAufKartenbild(page, erwartet, meterStellen) {
  let bild = '';
  for (let i = 0; i < 16; i++) { bild = await kartenbild(page, meterStellen); if (bild === erwartet) break; await page.waitForTimeout(250); }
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

// -------------------------------------------------------------------------
// Die Suche (Teile 10 bis 14): nachgestellter Höhen-Dienst und Kataster
// -------------------------------------------------------------------------
// Der Nachbau des Höhen-Dienstes: seine Szene (Haus, zwei Bäume, Hecke an
// der Ostgrenze, Häuschen, Grenzbaum, Nachbarbaum) steht auf demselben
// Grundstück, und ERWARTET sagt, welche Vorschläge daraus werden müssen.
const N = require('./hoehen-nachbau.cjs');
// Ein leerer Garten auf dem Grundstück – noch nie wurde in ihm gesucht.
const suchGarten = (mehr = {}) => ({ format: 'gruenriss-garten', version: 5, id: 'g-suche', name: 'Suchgarten', geaendert: 1765000000000, flurstuecke: [kopie(FLURSTUECK)], objekte: [], ...mehr });
// So fragen Kataster und Höhenmodell: das Grundstück und 15 m Rand, auf
// ganze Meter nach außen gerundet (West, Süd, Ost, Nord).
const RAHMEN_MIT_RAND = `${OST0 - 15},${NORD0 - 15},${OST0 + BREITE + 15},${NORD0 + TIEFE + 15}`;
// Stellen auf dem Grundstück, an denen in dieser Szene nichts über dem
// Luftbild liegt (für kartenbild).
const FREIE_STELLEN = [[2, 2], [18, 11], [34, 20], [14, 4]];

// Hängt die Nachbauten ein – nach den allgemeinen Sperren aus neueSeite
// (bei Playwright gilt die zuletzt angelegte passende Regel), den Höhen-
// Dienst nach dem Luftbild-Dienst (der sonst auch dessen Bilder lieferte).
// page.kat: { antwort (liefert das GML), schranke (hält die Antwort zurück,
// siehe geduld.cjs), aus (bricht ab), rahmen (die BBOX jeder Anfrage) } –
// jederzeit umstellbar. Gescheiterte
// Anfragen an Höhenmodell und Kataster (etwa vom Editor abgebrochene)
// sammelt page.gescheitert.
async function sucheEinrichten(page, { hoehen = 'fein', luftbild = false } = {}) {
  page.katasterErlaubt = true;
  const luft = luftbild ? await luftbildDienst(page) : null;
  const dienst = N.hoehenNachbau({ modus: hoehen });
  await dienst.anbinden(page);
  page.kat = { antwort: () => N.katasterGml(), schranke: neueSchranke(), aus: false, rahmen: [] };
  await page.route('**/www.wfs.nrw.de/**', async (r) => {
    page.netz.kataster++;
    page.kat.rahmen.push(new URL(r.request().url()).searchParams.get('BBOX'));
    const k = page.kat;
    await k.schranke.offen();
    try {
      if (k.aus) await r.abort();
      else await r.fulfill({ status: 200, contentType: 'text/xml', body: k.antwort() });
    } catch (e) { /* Seite schon zu oder Anfrage abgebrochen */ }
  });
  page.gescheitert = [];
  page.on('requestfailed', (r) => {
    const u = r.url();
    if (u.includes('wms_nw_ndom') || u.includes('wfs.nrw.de')) page.gescheitert.push((u.includes('ndom') ? 'hoehen ' : 'kataster ') + ((r.failure() || {}).errorText || '?'));
  });
  // Läuft keine Suche mehr? (Solange sie läuft, sind „Automatisch erfassen“
  // und „Automatisch ergänzen“ gesperrt.)
  page.warteAufSuche = () => page.waitForFunction(() => !document.getElementById('ed-auto').disabled && !document.getElementById('ed-ergaenzen').disabled, null, { timeout: 15000 });
  // Die beiden Knöpfe der Suche: { erfassen, ergaenzen } – je null (nicht zu
  // sehen), "an" oder "gesperrt", dazu ihre Beschriftung.
  page.suchKnoepfe = () => page.evaluate(() => {
    const k = (id) => { const e = document.getElementById(id); return e.getClientRects().length ? { text: e.textContent.trim(), an: !e.disabled } : null; };
    return { erfassen: k('ed-auto'), ergaenzen: k('ed-ergaenzen') };
  });
  return { dienst, luft };
}

// Wann sind die Vorschläge einer Suche gerechnet? Das verrät die Konsole:
// Gleich danach meldet der Editor, dass er kein Luftbild bekommt (es ist hier
// gesperrt). Rückgabe: ein Objekt, dessen „gerechnet“ dann wahr wird – für
// Teile, in denen derweil ein Griff gezogen wird (vor der Antwort des
// Höhenmodells rufen).
function achteAufsRechnen(page) {
  const vorschlaege = { gerechnet: false };
  page.waitForEvent('console', { predicate: (m) => m.text().startsWith('Luftbild:'), timeout: 30000 }).then(() => { vorschlaege.gerechnet = true; }, () => {});
  return vorschlaege;
}

// Vergleicht offene Vorschläge (aus dem Speicher) mit einer Liste aus
// ERWARTET (tests/hoehen-nachbau.cjs): Nummer, Runde, Quelle, Typ,
// Merkmale, Titel, Begründung, Stand – und die Lage (höchstens 0,5 m neben
// dem Teil der Szene). Rückgabe: die Abweichungen (leer = alles gleich).
function abweichungen(V, offen, erwartet, genau) {
  const funde = [];
  if (offen.length !== erwartet.length) funde.push(`${offen.length} statt ${erwartet.length} Vorschläge`);
  erwartet.forEach((e, i) => {
    const v = offen[i];
    if (!v) return;
    const ist = { rang: v.rang, runde: V.runde(v), quelle: v.quelle, typ: v.objekt.typ, merkmale: v.merkmale, titel: V.titel(v, genau), begruendung: V.begruendung(v), stand: V.standAngabe(v) };
    for (const feld of Object.keys(ist)) if (J(ist[feld]) !== J(e[feld])) funde.push(`Nr. ${i + 1} ${feld}: ${J(ist[feld])} statt ${J(e[feld])}`);
    const ort = meter(V.ortVon(v.objekt));
    const soll = N.wo(e.teil);
    if (Math.hypot(ort[0] - soll[0], ort[1] - soll[1]) > 0.5) funde.push(`Nr. ${i + 1} (${e.teil}) liegt bei ${ort.map((z) => z.toFixed(2))} statt bei ${soll}`);
  });
  return funde;
}

(async () => {
  const browser = await chromium.launch();
  // Die Texte der App – genau so, wie src/vorschlaege.js sie bildet.
  const V = await import(pathToFileURL(path.join(__dirname, '..', 'src', 'vorschlaege.js')).href);
  // Seit Fahrplan-Schritt 4 sucht „Automatisch erfassen / ergänzen“ nach den
  // Bäumen und Hecken (Teil A) auch Rasen und Wege im Luftbild (Teil B,
  // src/flaechenvorschlaege.js). Das Luftbild ist in diesem Test gesperrt –
  // dann läuft Teil A wie bisher, und wo die Suche endet (am Ende der
  // Prüfung, nach „Später“, ohne Prüfung), sagt die Leiste das:
  // „Das Luftbild ist gerade nicht abrufbar – …“. Der Satz zu Teil A steht
  // nur dann davor, wenn beide zusammen nicht länger sind als der längste
  // einzelne von Teil A (hinweiseZusammen in editor.js, Fund P0 der Abnahme)
  // – neben diesem Satz hat keiner Platz. Rasen und Wege selbst prüft
  // tests/rasenwege.test.cjs.
  const FV = await import(pathToFileURL(path.join(__dirname, '..', 'src', 'flaechenvorschlaege.js')).href);
  const laengsterEinzelner = Math.max(...V.LAENGSTE_TEXTE.leiste.map((x) => x.length));
  const mitLuftbild = (text) => (`${text} ${FV.LEISTE.nichtErreichbar}`.length <= laengsterEinzelner ? `${text} ${FV.LEISTE.nichtErreichbar}` : FV.LEISTE.nichtErreichbar);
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

    // ---- Die letzte Antwort der Runde 1 ----
    await antworte(page, STIMMT);
    const g6 = await page.garten(); const k6 = await page.karte();
    pruefe('PK9 „Stimmt“ (Vorschlag 3): Die Hecke ist im Plan – 3 beantwortet, 4 noch offen', g6.vorschlaege.erledigt.length === 3 && g6.vorschlaege.offen.length === 4 && g6.objekte.some((o) => o.typ === 'hecke'), J(g6.vorschlaege.erledigt.map((e) => e.typ + ':' + e.antwort)));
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
    pruefe('AE1 „Ändern“ (Vorschlag 2): Der Baum ist mit seinen Griffen ausgewählt (Pille „Ø 7 m“, Rand-Griff), Zeile „Typ“ (Baum), „Fertig“ und „Löschen“ – ohne Typen-Reihe und „Schließen“; die Prüf-Karte ist so lange weg',
      !!baum && griffe.length === 2 && griffe.some((g) => g.radius) && ((await page.evaluate(() => (document.querySelector('.ed-griff--etikett') || {}).textContent)) === 'Ø 7 m') && zeile.typ === 'baum' && !zeile.typen && !zeile.schliessen && zeile.fertig && zeile.loeschen && zeile.karte === null, J({ griffe: griffe.length, zeile }));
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
    // Dass die Garage wartet, ist am Editor zu sehen: kein Etikett auf der
    // Karte, nichts Bebautes in der Flächenbilanz. Im gespeicherten Garten
    // steht sie schon – lädt die Seite neu, ist sie nicht verloren.
    const garage = async () => ({ aufDerKarte: (await page.werte()).some((t) => t.startsWith('Garage')), bebaut: ((await page.bilanzQm()).bebaut || 0) > 0, gespeichert: (await page.garten()).objekte.some((o) => o.typ === 'garage') });
    const waehrend = await garage();
    await page.tippe('#ed-confirm'); await page.waitForTimeout(800);
    const nach = await garage(); const k1 = await page.karte();
    pruefe('ZW4 Die Antwort des Katasters kam, während „Ändern“ lief: Die Garage kommt erst danach in den Plan (kein Etikett, nichts Bebautes) – gespeichert ist sie gleich', J(waehrend) === J({ aufDerKarte: false, bebaut: false, gespeichert: true }), J(waehrend));
    pruefe('ZW4 … nach „Fertig“ steht sie da, und der Baum ist „Geändert übernommen“', J(nach) === J({ aufDerKarte: true, bebaut: true, gespeichert: true }) && (await page.garten()).objekte.some((o) => o.typ === 'baum') && !!k1 && k1.status === 'Geändert übernommen · Vorschlag 2 von 7', J({ nach, k1 }));
    await zurueck(page);
    const z1 = await page.garten();
    pruefe('ZW5 Das erste „Rückgängig“ nimmt nur die Garage zurück – der angepasste Baum bleibt', !z1.objekte.some((o) => o.typ === 'garage') && z1.objekte.some((o) => o.typ === 'baum'), J(z1.objekte.map((o) => o.typ)));
    await zurueck(page);
    const z2 = await page.garten(); const k2 = await page.karte();
    pruefe('ZW5 … das zweite nimmt „Ändern“ zurück: kein Baum, Vorschlag 2 wieder offen – „Zurückgenommen · Vorschlag 2 von 7“', !z2.objekte.some((o) => o.typ === 'baum') && z2.vorschlaege.offen.some((v) => v.id === 'v-baum') && !!k2 && k2.status === 'Zurückgenommen · Vorschlag 2 von 7', J({ objekte: z2.objekte.map((o) => o.typ), k2 }));
  });

  // =======================================================================
  // Teile 10 bis 14: die Suche – „Automatisch erfassen“ und „Automatisch
  // ergänzen“ mit dem nachgestellten Höhen-Dienst und Kataster
  // =======================================================================
  // Der gewohnte Hinweis ohne Werkzeug (wie in src/editor.js).
  const HINWEIS_NEUTRAL = 'Wähle oben ein Objekt zum Zeichnen – oder tippe ein vorhandenes an, um es zu bearbeiten.';
  // Einen Garten aus der Liste „Meine Gärten“ öffnen (ohne das Grundstück
  // auszumessen).
  const oeffneAusListe = async (page, name) => {
    if (!(await page.sichtbar('.garten__oeffnen'))) { await page.tippe('#gaerten-knopf'); await page.waitForTimeout(300); }
    await page.tippe(`.garten__oeffnen:has-text("${name}")`); await page.warteAufEditor(); await page.waitForTimeout(300);
  };
  const warteAufHinweis = (page, text) => page.waitForFunction((t) => document.getElementById('ed-hint').textContent === t, text, { timeout: 10000 });
  const roh = (page, id) => page.evaluate((k) => localStorage.getItem(k), 'gruenriss:garten:' + id);
  // „Automatisch ergänzen“ steht an der Stelle von „Automatisch erfassen“.
  // Ein Klick dort binnen 0,5 s nach einem Klick auf einen anderen Knopf gilt
  // als zweiter Klick eines Doppelklicks und trifft ihn nicht (so will es
  // der Editor, siehe DOPPELKLICK_MS) – darum erst kurz warten, wie ein
  // Mensch es täte.
  const ergaenze = async (page) => { await page.waitForTimeout(600); await page.tippe('#ed-ergaenzen'); };

  // =======================================================================
  // Teil 10: der ganze Ablauf (Desktop)
  // =======================================================================
  await teil(10, '„Automatisch erfassen“ mit dem Höhenmodell: Vorschläge, Antworten, Neuladen, „Automatisch ergänzen“ (Desktop)', {}, async (page) => {
    const { dienst } = await sucheEinrichten(page);
    await oeffneGarten(page, [suchGarten()], 'Suchgarten');
    const k0 = await page.suchKnoepfe();
    pruefe('SU1 Im leeren Garten steht „Automatisch erfassen“ (Beschriftung aus vorschlaege.js) – kein „Automatisch ergänzen“, kein „Vorschläge prüfen“', !!k0.erfassen && k0.erfassen.text === V.KNOEPFE.erfassen && k0.erfassen.an && k0.ergaenzen === null && !(await page.sichtbar(PRUEFEN)), J(k0));
    // Kataster und Höhenmodell antworten erst, wenn der Test sie lässt – so
    // ist in Ruhe zu sehen, was die Leiste derweil sagt.
    page.kat.schranke.zu(); dienst.schranke.zu();
    await page.tippe('#ed-auto'); await page.waitForTimeout(250);
    const w1 = { hinweis: await page.hinweis(), knoepfe: await page.suchKnoepfe() };
    page.kat.schranke.auf();
    await warteAufHinweis(page, V.LEISTE.sucheNachKataster(1));
    const w2 = { hinweis: await page.hinweis(), knoepfe: await page.suchKnoepfe(), objekte: ((await page.garten('g-suche')) || { objekte: [] }).objekte.map((o) => o.typ + ':' + (o.herkunft || {}).quelle), karte: await page.karte() };
    pruefe('SU2 „Automatisch erfassen“: Solange das Kataster gefragt wird, sagt die Leiste „Erfasse amtliche Gebäude …“, der Knopf ist gesperrt', w1.hinweis === V.LEISTE.erfasse && !!w1.knoepfe.erfassen && !w1.knoepfe.erfassen.an, J(w1));
    pruefe('SU3 … dann ist das Haus aus dem Kataster im Plan, und die Leiste sagt „1 Gebäude aus dem Kataster übernommen. Suche jetzt Bäume, Hecken und Gartenhäuser …“; an Stelle von „Automatisch erfassen“ steht „Automatisch ergänzen“ – gesperrt, solange gesucht wird', w2.hinweis === V.LEISTE.sucheNachKataster(1) && J(w2.objekte) === J(['haus:kataster']) && w2.knoepfe.erfassen === null && !!w2.knoepfe.ergaenzen && !w2.knoepfe.ergaenzen.an && w2.karte === null, J(w2));
    dienst.schranke.auf();
    await page.warteAufSuche(); await page.waitForTimeout(600);
    const g1 = await page.garten('g-suche');
    const k1 = await page.karte();
    const funde1 = abweichungen(V, g1.vorschlaege.offen, N.ERWARTET.fein, g1.vorschlaege.genau);
    pruefe('SU4 Dann beginnt die Prüfung von selbst: „6 Vorschläge – zählen erst nach „Stimmt““, Vorschlag 1 „Baum, etwa 8 m hoch“ (Stand Juni 2024) mit seiner Begründung, „Alle 3 übernehmen“', !!k1 && k1.status === V.status('start', { gesamt: 6 }) && k1.nummer === 'Vorschlag 1' && k1.titel === N.ERWARTET.fein[0].titel && k1.stand === N.ERWARTET.fein[0].stand && k1.begruendung === N.ERWARTET.fein[0].begruendung && k1.alle === V.KNOEPFE.alle(3), J(k1));
    pruefe('SU5 … gespeichert sind genau die Vorschläge, die der Nachbau verspricht (ERWARTET.fein: Nummern, Runden, Typen, Merkmale, Titel, Begründungen, Stand, Lage) – mit Stand „2024-06-29“ und genau „fein“, noch nichts beantwortet', funde1.length === 0 && g1.vorschlaege.stand === '2024-06-29' && g1.vorschlaege.genau === 'fein' && g1.vorschlaege.erledigt.length === 0, funde1.join(' | ') || J(g1.vorschlaege.offen.map((v) => v.rang + ' ' + V.titel(v))));
    const feinBild = dienst.liste.find((a) => a.art === 'karte-fein');
    pruefe('SU6 … gefragt wurden Kataster und Höhenmodell je einmal, beide mit 15 m Rand um das Grundstück – das Höhenbild mit unserem Farbstil, dazu der Stand der Daten', page.kat.rahmen.length === 1 && page.kat.rahmen[0] === RAHMEN_MIT_RAND + ',urn:ogc:def:crs:EPSG::25832' && dienst.zahl('karte-fein') === 1 && dienst.zahl('stand') === 1 && dienst.zahl('karte-standard') === 0 && !!feinBild && feinBild.bbox === RAHMEN_MIT_RAND && dienst.liste.every((a) => a.stilGleich !== false) && dienst.fehler.length === 0, J({ kataster: page.kat.rahmen, hoehen: dienst.liste }));
    const sch = (await page.schilder()).map((s) => s.text).sort();
    const p7 = { bilanz: await page.zeile('bilanz-vorschlaege'), qm: await page.bilanzQm() };
    pruefe('SU7 … auf der Karte die Runde 1 (Vorschlag 1, 2, 3); in der Flächenbilanz „Nicht mitgezählt: 6 offene Vorschläge“, bebaut ist nur das Haus (99 m²)', J(sch) === J(['2', '3', 'Vorschlag 1']) && p7.bilanz === V.bilanzZeile(6) && p7.qm.bebaut === 99, J({ sch, p7 }));
    await page.screenshot({ path: 'v10-erfassen.png' });

    // ---- Stimmt (Baum), Ändern (Hecke), Gibt es nicht (Baum) ----
    await antworte(page, STIMMT);
    const g2 = await page.garten('g-suche');
    const baum = g2.objekte.find((o) => o.typ === 'baum');
    const k2 = await page.karte();
    pruefe('SU8 „Stimmt“: Der Baum ist im Plan – mit Höhe und Herkunft aus dem Höhenmodell (Stand 2024-06-29); weiter mit Vorschlag 2 („Hecke, etwa 1,4 m hoch“): „Übernommen · Vorschlag 1 von 6“', !!baum && baum.hoehe === 8 && J(baum.herkunft) === J({ quelle: 'hoehenmodell', stand: '2024-06-29' }) && !!k2 && k2.nummer === 'Vorschlag 2' && k2.titel === N.ERWARTET.fein[1].titel && k2.status === 'Übernommen · Vorschlag 1 von 6', J({ baum, k2 }));
    await antworte(page, AENDERN);
    // Die Prüf-Karte und danach die Leiste nennen dieselbe Breite (vorher
    // „1,5 m breit“ und „1,3 m breit“ für dieselbe Hecke).
    const breit = (t) => (/([0-9,]+ m) breit/.exec(t) || [])[1];
    const leiste2 = await page.hinweis();
    pruefe('SU8a Die Hecke ist in der Prüf-Karte so breit wie nach „Ändern“ in der Leiste („1,3 m breit“)', !!k2 && breit(k2.begruendung) === '1,3 m' && breit(leiste2) === '1,3 m', J({ karte: k2 && k2.begruendung, leiste2 }));
    const pille = (await page.griffe()).find((gr) => gr.verschieben);
    await page.ziehe([pille.x, pille.y], [pille.x - 0.4 * page.pxJeMeter, pille.y]);
    await page.tippe('#ed-confirm'); await page.waitForTimeout(600);
    const g3 = await page.garten('g-suche');
    const hecke = g3.objekte.find((o) => o.typ === 'hecke');
    const k3 = await page.karte();
    pruefe('SU9 „Ändern“ (die Hecke ein Stück verschoben), „Fertig“: übernommen mit Höhe, Breite und Herkunft – „Geändert übernommen · Vorschlag 2 von 6“, Antwort „geaendert“', !!hecke && hecke.art === 'linie' && hecke.hoehe === 1.4 && hecke.breite > 1 && hecke.herkunft.quelle === 'hoehenmodell' && g3.vorschlaege.erledigt.map((e) => e.antwort).join() === 'stimmt,geaendert' && !!k3 && k3.status === 'Geändert übernommen · Vorschlag 2 von 6' && k3.nummer === 'Vorschlag 3', J({ hecke: hecke && { hoehe: hecke.hoehe, breite: hecke.breite }, k3 }));
    await antworte(page, GIBT_ES_NICHT);
    const g4 = await page.garten('g-suche');
    const k4 = await page.karte();
    pruefe('SU10 „Gibt es nicht“ (Vorschlag 3, der kleinere Baum): nicht im Plan, gemerkt – Runde 1 ist durch: „Weitere, etwas unsicherer · Vorschlag 4 von 6“ (der Grenzbaum)', g4.objekte.filter((o) => o.typ === 'baum').length === 1 && g4.vorschlaege.erledigt.map((e) => e.antwort).join() === 'stimmt,geaendert,gibt-es-nicht' && !!k4 && k4.nummer === 'Vorschlag 4' && k4.status === 'Weitere, etwas unsicherer · Vorschlag 4 von 6' && k4.begruendung === N.ERWARTET.fein[3].begruendung, J(k4));

    // ---- Später, Neuladen, weiter ----
    await antworte(page, SPAETER);
    const p11 = { hinweis: await page.hinweis(), pruefen: await page.zeile('ed-pruefen'), knoepfe: await page.suchKnoepfe(), karte: await page.karte(), tipp: await page.evaluate(() => document.getElementById('ed-ergaenzen').title) };
    // (Seit Fahrplan-Schritt 4 nennt der Hinweis unter der Maus auch Rasen
    // und Wege – aus flaechenvorschlaege.js; und die Leiste sagt statt „3
    // Vorschläge sind noch offen – …“, dass das Luftbild nicht abrufbar war,
    // siehe mitLuftbild.)
    pruefe('SU11 „Später“: „Das Luftbild ist gerade nicht abrufbar – …“, daneben „Automatisch ergänzen“ (bedienbar, am Rechner mit dem Hinweis aus flaechenvorschlaege.js) und „Vorschläge prüfen (3)“', p11.hinweis === mitLuftbild(V.LEISTE.offen(3)) && p11.pruefen === V.KNOEPFE.pruefen(3) && !!p11.knoepfe.ergaenzen && p11.knoepfe.ergaenzen.an && p11.knoepfe.ergaenzen.text === V.KNOEPFE.ergaenzen && p11.tipp === FV.KNOEPFE.ergaenzenTipp && p11.knoepfe.erfassen === null && p11.karte === null, J(p11));
    await page.reload(); await page.waitForTimeout(1200);
    await oeffneAusListe(page, 'Suchgarten');
    const p12 = { hinweis: await page.hinweis(), pruefen: await page.zeile('ed-pruefen') };
    await page.tippe(PRUEFEN); await page.waitForTimeout(600);
    const k12 = await page.karte();
    pruefe('SU12 Neu geladen und den Garten geöffnet: Die Leiste sagt wieder „3 Vorschläge sind noch offen – …“; „Vorschläge prüfen (3)“ macht mit Vorschlag 4 weiter („3 Vorschläge – zählen erst nach „Stimmt““)', p12.hinweis === V.LEISTE.offen(3) && p12.pruefen === V.KNOEPFE.pruefen(3) && !!k12 && k12.nummer === 'Vorschlag 4' && k12.status === V.status('start', { gesamt: 3 }), J({ p12, k12 }));
    await antworte(page, STIMMT);
    const k13 = await page.karte();
    pruefe('SU13 … „Stimmt“ auf den Grenzbaum: „Übernommen · Vorschlag 4 von 6“, weiter mit dem Nachbarbaum (Vorschlag 5)', !!k13 && k13.status === 'Übernommen · Vorschlag 4 von 6' && k13.nummer === 'Vorschlag 5' && k13.titel === N.ERWARTET.fein[4].titel, J(k13));
    await antworte(page, SPAETER);

    // ---- Automatisch ergänzen: jetzt steht auch die Garage im Kataster ----
    page.kat.antwort = () => N.katasterGml({ garage: true });
    page.kat.schranke.zu();
    const anfragenVorher = dienst.anfragen;
    await ergaenze(page); await page.waitForTimeout(200);
    const w14 = { hinweis: await page.hinweis(), knoepfe: await page.suchKnoepfe() };
    page.kat.schranke.auf();
    await page.warteAufSuche(); await page.waitForTimeout(600);
    const g14 = await page.garten('g-suche');
    const k14 = await page.karte();
    const erwartetErgaenzt = N.ERWARTET.ergaenzen.filter((e) => ['garage', 'nachbarbaum', 'haeuschen'].includes(e.teil)).map((e, i) => ({ ...e, rang: i + 1 }));
    const funde14 = abweichungen(V, g14.vorschlaege.offen, erwartetErgaenzt, g14.vorschlaege.genau);
    pruefe('SU14 „Automatisch ergänzen“: Während gesucht wird, sagt die Leiste „Suche Bäume, Hecken und Gartenhäuser – und Gebäude im Kataster …“, der Knopf ist gesperrt', w14.hinweis === V.LEISTE.sucheErgaenzen && !!w14.knoepfe.ergaenzen && !w14.knoepfe.ergaenzen.an, J(w14));
    pruefe('SU15 … dann beginnt die Prüfung – nur mit der Garage aus dem Kataster („Garage laut Kataster“, Stand Okt. 2024) und dem, was noch niemand beantwortet hat (Nachbarbaum, Häuschen); nichts, was schon im Plan steckt (Haus, Baum, Hecke, Grenzbaum) oder verworfen ist (der kleinere Baum)', funde14.length === 0 && !!k14 && k14.nummer === 'Vorschlag 1' && k14.titel === 'Garage laut Kataster' && k14.stand === 'Stand Okt. 2024' && k14.begruendung === N.ERWARTET.ergaenzen[0].begruendung && k14.status === V.status('start', { gesamt: 3 }) && k14.alle === null, funde14.join(' | ') || J({ k14, offen: g14.vorschlaege.offen.map((v) => v.rang + ' ' + V.titel(v)) }));
    // (Die Seite wurde seit der ersten Suche neu geladen – SU12 –, das ist
    // eine neue Sitzung des Editors: Ihre Ablage kennt die Höhen noch nicht.
    // Im selben Editor fragt eine zweite Suche das Höhenmodell nicht noch
    // einmal – siehe SU18.)
    pruefe('SU15 … die Antworten von vorher bleiben gemerkt (4); gefragt wurden Kataster (mit Rand) und Höhenmodell noch einmal (nach dem Neuladen eine neue Sitzung)', g14.vorschlaege.erledigt.length === 4 && page.kat.rahmen.length === 2 && page.kat.rahmen[1] === RAHMEN_MIT_RAND + ',urn:ogc:def:crs:EPSG::25832' && dienst.anfragen === anfragenVorher + 2, J({ erledigt: g14.vorschlaege.erledigt.length, kataster: page.kat.rahmen.length, hoehen: dienst.anfragen - anfragenVorher }));
    await antworte(page, STIMMT);
    const g16 = await page.garten('g-suche');
    const garage = g16.objekte.find((o) => o.typ === 'garage');
    const k16 = await page.karte();
    pruefe('SU16 „Stimmt“ auf die Garage: im Plan mit ihrer Herkunft aus dem Kataster (Stand, Kennung, Bezeichnung) – weiter in Runde 2: „Weitere, etwas unsicherer · Vorschlag 2 von 3“', !!garage && J(garage.herkunft) === J({ quelle: 'kataster', stand: '2024-10-15', kennung: 'DENWTEST0000GARAGE', art: 'Gebäude zum Parken' }) && !!k16 && k16.status === 'Weitere, etwas unsicherer · Vorschlag 2 von 3', J({ garage: garage && garage.herkunft, k16 }));
    await antworte(page, GIBT_ES_NICHT); await antworte(page, GIBT_ES_NICHT);
    const p17 = { karte: await page.karte(), hinweis: await page.hinweis(), pruefen: await page.sichtbar(PRUEFEN), knoepfe: await page.suchKnoepfe() };
    pruefe('SU17 Alles geprüft: „Das Luftbild ist gerade nicht abrufbar – …“ (an Stelle von „Alle Vorschläge geprüft: 1 übernommen, 2 verworfen.“) – „Automatisch ergänzen“ steht wieder da', p17.karte === null && p17.hinweis === mitLuftbild(V.LEISTE.allesGeprueft(1, 2)) && !p17.pruefen && !!p17.knoepfe.ergaenzen && p17.knoepfe.ergaenzen.an, J(p17));
    const vorher18 = await roh(page, 'g-suche');
    const anfragen18 = dienst.anfragen, kataster18 = page.kat.rahmen.length;
    await ergaenze(page); await page.warteAufSuche(); await page.waitForTimeout(400);
    const p18 = { hinweis: await page.hinweis(), karte: await page.karte(), gleich: (await roh(page, 'g-suche')) === vorher18 };
    pruefe('SU18 Noch einmal „Automatisch ergänzen“: nichts Neues, nur „Das Luftbild ist gerade nicht abrufbar – …“ – keine Prüf-Karte, der Garten bleibt Zeichen für Zeichen, wie er war', p18.hinweis === mitLuftbild(V.LEISTE.nichtsNeues) && p18.karte === null && p18.gleich, J(p18));
    // Seit Fahrplan-Schritt 4 holt die Suche die Höhen über die Ablage der
    // Sitzung (editor.js): im selben Editor nur einmal.
    const p18b = { hoehen: dienst.anfragen - anfragen18, kataster: page.kat.rahmen.length - kataster18 };
    pruefe('SU18 … dabei fragt sie das Kataster noch einmal, das Höhenmodell nicht: Seine Höhen hat diese Sitzung schon (Ablage der Sitzung)', p18b.hoehen === 0 && p18b.kataster === 1, J(p18b));
    await page.screenshot({ path: 'v10-ergaenzen.png' });
    // Die Ablage lebt eine Sitzung: Nach „Schließen“ und erneutem Öffnen
    // fragt „Automatisch ergänzen“ das Höhenmodell wieder (Bild und Stand).
    const anfragen19 = dienst.anfragen;
    await page.tippe('#ed-close'); await page.waitForTimeout(500);
    await oeffneAusListe(page, 'Suchgarten');
    await ergaenze(page); await page.warteAufSuche(); await page.waitForTimeout(400);
    const p19 = { hoehen: dienst.anfragen - anfragen19, arten: dienst.liste.slice(anfragen19).map((a) => a.art).sort(), hinweis: await page.hinweis() };
    pruefe('SU19 Editor geschlossen und denselben Garten wieder geöffnet: Die Ablage der Sitzung ist geleert – „Automatisch ergänzen“ fragt das Höhenmodell neu (Höhenbild und Stand) und findet wieder nichts Neues', p19.hoehen === 2 && J(p19.arten) === J(['karte-fein', 'stand']) && p19.hinweis === mitLuftbild(V.LEISTE.nichtsNeues), J(p19));
  });

  // =======================================================================
  // Teil 11: Fehler und Grenzen (Desktop)
  // =======================================================================
  const GROSS = { ...FLURSTUECK, id: 'TEST-0009', lage: 'Probeweg 9', amtlicheFlaeche: 14400, ring25832: [[OST0, NORD0], [OST0 + 480, NORD0], [OST0 + 480, NORD0 + TIEFE], [OST0, NORD0 + TIEFE], [OST0, NORD0]] };
  await teil(11, 'Suche: Höhenmodell oder Kataster nicht erreichbar, Grundstück zu groß (Desktop)', {}, async (page) => {
    const { dienst } = await sucheEinrichten(page, { hoehen: 'aus' });
    await oeffneGarten(page, [suchGarten(), suchGarten({ id: 'g-zwei', name: 'Zweitgarten' }), suchGarten({ id: 'g-gross', name: 'Großgarten', flurstuecke: [kopie(GROSS)] })], 'Suchgarten');
    // Ein Doppelklick aus Gewohnheit: Der zweite Klick sucht nicht noch
    // einmal – und trifft auch nicht „Automatisch ergänzen“, das hier
    // schnell an derselben Stelle steht (das Höhenmodell antwortet ja nicht).
    await doppelklick(page, '#ed-auto'); await page.warteAufSuche(); await page.waitForTimeout(700);
    pruefe('SF0 Ein Doppelklick auf „Automatisch erfassen“ sucht nur einmal: eine Anfrage ans Kataster, ein Versuch beim Höhenmodell (Bild, Standardbild, Stand)', page.kat.rahmen.length === 1 && dienst.anfragen === 3, J({ kataster: page.kat.rahmen.length, hoehen: dienst.anfragen }));
    const g1 = await page.garten('g-suche');
    const p1 = { hinweis: await page.hinweis(), karte: await page.karte(), knoepfe: await page.suchKnoepfe(), objekte: g1.objekte.map((o) => o.typ), vorschlaege: 'vorschlaege' in g1, hoehen: dienst.liste.map((a) => a.art + (a.abgebrochen ? ' (abgebrochen)' : '')).sort() };
    pruefe('SF1 Höhenmodell nicht erreichbar beim Erfassen: Das Haus kommt trotzdem in den Plan, die Leiste sagt „1 Gebäude aus dem Kataster übernommen. Das Höhenmodell ist gerade nicht erreichbar – später „Automatisch ergänzen“.“ – keine Prüf-Karte, keine Vorschläge, „Automatisch ergänzen“ steht bereit', p1.hinweis === V.LEISTE.hoehenNichtErreichbar(1) && p1.karte === null && J(p1.objekte) === J(['haus']) && !p1.vorschlaege && !!p1.knoepfe.ergaenzen && p1.knoepfe.ergaenzen.an, J(p1));
    pruefe('SF1 … versucht wurden das Höhenbild, der Rückfall aufs Standardbild und der Stand der Daten (alle drei brachen ab)', J(p1.hoehen) === J(['karte-fein (abgebrochen)', 'karte-standard (abgebrochen)', 'stand (abgebrochen)']), J(p1.hoehen));
    const vorher2 = await roh(page, 'g-suche');
    await ergaenze(page); await page.warteAufSuche(); await page.waitForTimeout(300);
    pruefe('SF2 … „Automatisch ergänzen“, solange es nicht erreichbar ist: „Das Höhenmodell ist gerade nicht erreichbar – bitte später noch einmal.“ – im Garten ändert sich nichts', (await page.hinweis()) === V.LEISTE.hoehenNichtErreichbarErgaenzen && (await roh(page, 'g-suche')) === vorher2 && (await page.karte()) === null, await page.hinweis());
    dienst.modus = 'fein';
    await ergaenze(page); await page.warteAufSuche(); await page.waitForTimeout(600);
    const g3 = await page.garten('g-suche');
    const funde3 = abweichungen(V, g3.vorschlaege.offen, N.ERWARTET.fein, g3.vorschlaege.genau);
    const k3 = await page.karte();
    pruefe('SF3 … wieder erreichbar: „Automatisch ergänzen“ bringt dieselben 6 Vorschläge wie das Erfassen (ERWARTET.fein – das Haus aus dem Kataster steckt ja schon im Plan), die Prüfung beginnt', funde3.length === 0 && !!k3 && k3.status === V.status('start', { gesamt: 6 }), funde3.join(' | ') || J(k3));
    await antworte(page, SPAETER);

    // ---- Das Kataster nicht erreichbar ----
    page.kat.aus = true;
    let hoehenVorher = dienst.anfragen;
    const vorher4 = await roh(page, 'g-suche');
    await ergaenze(page); await page.warteAufSuche(); await page.waitForTimeout(300);
    const p4 = { hinweis: await page.hinweis(), hoehen: dienst.anfragen - hoehenVorher, gleich: (await roh(page, 'g-suche')) === vorher4 };
    pruefe('SF4 Kataster nicht erreichbar beim Ergänzen: „Das Kataster ist gerade nicht erreichbar – bitte später noch einmal.“ – das Höhenmodell wird dann gar nicht gefragt, im Garten ändert sich nichts (die 6 Vorschläge bleiben offen)', p4.hinweis === V.LEISTE.katasterNichtErreichbarErgaenzen && p4.hoehen === 0 && p4.gleich, J(p4));
    await page.tippe('#ed-close'); await page.waitForTimeout(500);
    await oeffneAusListe(page, 'Zweitgarten');
    hoehenVorher = dienst.anfragen;
    const vorher5 = await roh(page, 'g-zwei');
    await page.tippe('#ed-auto'); await page.warteAufSuche(); await page.waitForTimeout(300);
    const p5 = { hinweis: await page.hinweis(), hoehen: dienst.anfragen - hoehenVorher, gleich: (await roh(page, 'g-zwei')) === vorher5, knoepfe: await page.suchKnoepfe() };
    pruefe('SF5 … und beim Erfassen: „Automatische Erfassung nicht möglich (Dienst nicht erreichbar).“ (wie in Schritt 1) – kein Höhenmodell, nichts gespeichert, „Automatisch erfassen“ wieder bedienbar', p5.hinweis === V.LEISTE.katasterNichtErreichbar && p5.hoehen === 0 && p5.gleich && !!p5.knoepfe.erfassen && p5.knoepfe.erfassen.an, J(p5));
    // (Die App meldet den Fehler des Katasters auch in der Konsole – das
    // gehört hier zum Ablauf und zählt nicht als Fehler der Seite.)
    page.fehler = page.fehler.filter((f) => !/Failed to fetch/.test(f));
    page.kat.aus = false;

    // ---- Ein Grundstück, zu groß für die Höhen (480 m × 30 m) ----
    await page.tippe('#ed-close'); await page.waitForTimeout(500);
    await oeffneAusListe(page, 'Großgarten');
    hoehenVorher = dienst.anfragen;
    await page.tippe('#ed-auto'); await page.warteAufSuche(); await page.waitForTimeout(300);
    const g6 = await page.garten('g-gross');
    const p6 = { hinweis: await page.hinweis(), hoehen: dienst.anfragen - hoehenVorher, objekte: g6.objekte.map((o) => o.typ), vorschlaege: 'vorschlaege' in g6, karte: await page.karte() };
    pruefe('SF6 Ein Grundstück, zu groß für die Höhen (480 m breit): Das Haus aus dem Kataster kommt trotzdem; die Leiste sagt „Für so ein großes Grundstück sucht Grünriss keine Bäume und Hecken (höchstens 469 m je Seite).“ – keine einzige Anfrage ans Höhenmodell', p6.hinweis === V.LEISTE.zuGross && p6.hoehen === 0 && J(p6.objekte) === J(['haus']) && !p6.vorschlaege && p6.karte === null, J(p6));
    page.kat.antwort = () => N.katasterGml({ garage: true });
    await ergaenze(page); await page.warteAufSuche(); await page.waitForTimeout(400);
    const g7 = await page.garten('g-gross');
    const p7 = { hinweis: await page.hinweis(), hoehen: dienst.anfragen - hoehenVorher, offen: (g7.vorschlaege || { offen: [] }).offen.map((v) => v.quelle + ':' + v.objekt.typ), stand: (g7.vorschlaege || {}).stand || null, karte: await page.karte(), pruefen: await page.zeile('ed-pruefen') };
    pruefe('SF7 … „Automatisch ergänzen“ dort: Die Garage aus dem Kataster wird ein Vorschlag (ohne Stand von Höhen); die Prüfung beginnt nicht von selbst – die Leiste sagt, warum keine Bäume dabei sind, „Vorschläge prüfen (1)“ steht bereit', p7.hinweis === V.LEISTE.zuGross && p7.hoehen === 0 && J(p7.offen) === J(['kataster:garage']) && p7.stand === null && p7.karte === null && p7.pruefen === V.KNOEPFE.pruefen(1), J(p7));
  });

  // =======================================================================
  // Teil 12: während der Suche gezeichnet, „Schließen“, „Rückgängig“,
  // Rückfall (Desktop)
  // =======================================================================
  await teil(12, 'Suche: Zeichnen währenddessen, „Schließen“ bricht ab, „Rückgängig“, Rückfall auf grobe Höhen (Desktop)', {}, async (page) => {
    const { dienst } = await sucheEinrichten(page);
    await oeffneGarten(page, [suchGarten(), suchGarten({ id: 'g-zwei', name: 'Zweitgarten' }), suchGarten({ id: 'g-drei', name: 'Drittgarten' }), suchGarten({ id: 'g-vier', name: 'Viertgarten' })], 'Suchgarten');
    dienst.schranke.zu(); // (das Höhenmodell antwortet erst, wenn die zwei Ecken stehen)
    await page.tippe('#ed-auto');
    await warteAufHinweis(page, V.LEISTE.sucheNachKataster(1));
    // Während das Höhenmodell noch antwortet: ein Baum, von Hand auf den
    // kleineren Baum der Szene gesetzt – dann eine Terrasse angefangen
    // (2 Ecken).
    await page.tippe('.chip[data-typ="baum"]'); await page.waitForTimeout(150);
    await page.tippeMeter(24, 9); await page.waitForTimeout(300);
    await page.tippe('#ed-confirm'); await page.waitForTimeout(200);
    await page.tippe('.chip[data-typ="terrasse"]'); await page.waitForTimeout(150); await page.tippe('#ed-form-frei');
    await page.tippeMeter(2, 2); await page.waitForTimeout(250); await page.tippeMeter(8, 2); await page.waitForTimeout(250);
    const vorAntwort = await page.hinweis();
    dienst.schranke.auf();
    await page.warteAufSuche(); await page.waitForTimeout(400);
    const g1 = await page.garten('g-suche');
    const p1 = { vorAntwort, hinweis: await page.hinweis(), karte: await page.karte(), chip: await page.evaluate(() => { const c = document.querySelector('.chip.is-active'); return c ? c.dataset.typ : null; }), punktZurueck: await page.sichtbar('#ed-undo'), offen: g1.vorschlaege.offen.map((v) => v.objekt.typ + (v.merkmale.length ? '(' + v.merkmale.join(',') + ')' : '')) };
    pruefe('SZ1 Die Antwort des Höhenmodells kommt, während eine Terrasse gezeichnet wird (2 Ecken): Die Zeichnung bleibt (Werkzeug, Ecken, „Punkt zurück“), keine Prüf-Karte – die Leiste sagt „Das Luftbild ist gerade nicht abrufbar – …“', p1.vorAntwort === '2 Punkt(e) – weiter tippen oder „Fläche fertig“.' && p1.hinweis === mitLuftbild(V.LEISTE.offen(5)) && p1.karte === null && p1.chip === 'terrasse' && p1.punktZurueck, J(p1));
    pruefe('SZ2 … der Baum, der während der Suche von Hand auf den kleineren Baum der Szene gesetzt wurde, kommt nicht noch einmal als Vorschlag: 5 statt 6', J(p1.offen) === J(['baum', 'hecke(innen)', 'baum(nachbar,an-grenze)', 'nachbarbaum(nachbar)', 'gartenhaus']), J(p1.offen));
    await page.tippeMeter(8, 7); await page.waitForTimeout(300);
    const dritte = await page.hinweis();
    await page.tippe('#ed-finish'); await page.waitForTimeout(400);
    await page.tippe('#ed-confirm'); await page.waitForTimeout(400);
    const g2 = await page.garten('g-suche');
    const p2 = { dritte, typen: g2.objekte.map((o) => o.typ), hinweis: await page.hinweis(), pruefen: await page.zeile('ed-pruefen') };
    pruefe('SZ3 … weitergezeichnet: Die dritte Ecke zählt, die Terrasse entsteht; danach „5 Vorschläge sind noch offen – …“ und „Vorschläge prüfen (5)“', p2.dritte === '3 Punkt(e) – weiter tippen oder „Fläche fertig“.' && J(p2.typen) === J(['haus', 'baum', 'terrasse']) && p2.hinweis === V.LEISTE.offen(5) && p2.pruefen === V.KNOEPFE.pruefen(5), J(p2));

    // ---- „Schließen“, während das Höhenmodell noch gefragt wird ----
    await page.tippe('#ed-close'); await page.waitForTimeout(500);
    await oeffneAusListe(page, 'Zweitgarten');
    let anfragenVorher = dienst.anfragen;
    dienst.schranke.zu();
    await page.tippe('#ed-auto');
    await warteAufHinweis(page, V.LEISTE.sucheNachKataster(1));
    await page.waitForTimeout(300);
    page.gescheitert.length = 0;
    await page.tippe('#ed-close'); await page.waitForTimeout(300);
    dienst.schranke.auf(); // (jetzt käme die Antwort – es wartet aber niemand mehr auf sie)
    await page.waitForTimeout(900);
    const g4 = await page.garten('g-zwei');
    pruefe('SZ4 „Schließen“, während das Höhenmodell noch gefragt wird: Die Suche bricht ab – ihre beiden Anfragen auch (Höhenbild und Stand); gespeichert bleibt nur das Haus, keine Vorschläge', J(g4.objekte.map((o) => o.typ)) === J(['haus']) && !('vorschlaege' in g4) && J([...page.gescheitert].sort()) === J(['hoehen net::ERR_ABORTED', 'hoehen net::ERR_ABORTED']) && dienst.anfragen === anfragenVorher + 2, J({ objekte: g4.objekte.map((o) => o.typ), vorschlaege: g4.vorschlaege || null, gescheitert: page.gescheitert }));
    await oeffneAusListe(page, 'Zweitgarten');
    const p5 = { hinweis: await page.hinweis(), pruefen: await page.sichtbar(PRUEFEN), knoepfe: await page.suchKnoepfe() };
    pruefe('SZ5 … wieder geöffnet: nichts von der abgebrochenen Suche – die gewohnte Leiste, kein „Vorschläge prüfen“, „Automatisch ergänzen“ bedienbar', p5.hinweis === HINWEIS_NEUTRAL && !p5.pruefen && !!p5.knoepfe.ergaenzen && p5.knoepfe.ergaenzen.an, J(p5));
    // … und während noch das Kataster gefragt wird
    await page.tippe('#ed-close'); await page.waitForTimeout(500);
    await oeffneAusListe(page, 'Drittgarten');
    page.kat.schranke.zu();
    anfragenVorher = dienst.anfragen;
    const vorher6 = await roh(page, 'g-drei');
    page.gescheitert.length = 0;
    await page.tippe('#ed-auto'); await page.waitForTimeout(300);
    await page.tippe('#ed-close'); await page.waitForTimeout(300);
    page.kat.schranke.auf();
    await page.waitForTimeout(900);
    pruefe('SZ6 „Schließen“, während noch das Kataster gefragt wird: Seine Anfrage bricht ab, das Höhenmodell wird gar nicht erst gefragt, der Garten bleibt, wie er war', (await roh(page, 'g-drei')) === vorher6 && dienst.anfragen === anfragenVorher && J(page.gescheitert) === J(['kataster net::ERR_ABORTED']), J({ gescheitert: page.gescheitert, hoehen: dienst.anfragen - anfragenVorher }));

    // ---- „Rückgängig“ gleich nach der Suche ----
    await oeffneAusListe(page, 'Drittgarten');
    await page.tippe('#ed-auto'); await page.warteAufSuche(); await page.waitForTimeout(600);
    const k7 = await page.karte();
    await zurueck(page);
    const g7 = await page.garten('g-drei');
    const p7 = { karte: await page.karte(), hinweis: await page.hinweis(), objekte: g7.objekte.map((o) => o.typ), vorschlaege: g7.vorschlaege || null };
    pruefe('SZ7 „Rückgängig“ gleich nach der Suche (die Prüfung hat begonnen): Es nimmt die Vorschläge zurück – die Prüf-Karte geht zu, das Haus bleibt', !!k7 && k7.status === V.status('start', { gesamt: 6 }) && p7.karte === null && J(p7.objekte) === J(['haus']) && p7.vorschlaege === null && p7.hinweis === HINWEIS_NEUTRAL, J({ k7: k7 && k7.status, p7 }));
    await zurueck(page);
    const p8 = { objekte: (await page.garten('g-drei')).objekte.length, knoepfe: await page.suchKnoepfe() };
    pruefe('SZ8 … das zweite „Rückgängig“ nimmt das Haus zurück – der Plan ist leer, „Automatisch erfassen“ wieder da', p8.objekte === 0 && !!p8.knoepfe.erfassen && p8.knoepfe.erfassen.an, J(p8));
    await wiederhole(page); await wiederhole(page);
    const g9 = await page.garten('g-drei');
    const p9 = { objekte: g9.objekte.map((o) => o.typ), offen: g9.vorschlaege ? g9.vorschlaege.offen.length : 0, pruefen: await page.zeile('ed-pruefen'), karte: await page.karte() };
    pruefe('SZ9 … zweimal „Wiederholen“: Haus und Vorschläge sind wieder da – „Vorschläge prüfen (6)“ (die Prüf-Karte öffnet sich dafür nicht von selbst)', J(p9.objekte) === J(['haus']) && p9.offen === 6 && p9.pruefen === V.KNOEPFE.pruefen(6) && p9.karte === null, J(p9));

    // ---- Rückfall: Der Dienst nimmt unseren Farbstil nicht an ----
    dienst.modus = 'nur-standard';
    await page.tippe('#ed-close'); await page.waitForTimeout(500);
    await oeffneAusListe(page, 'Viertgarten');
    anfragenVorher = dienst.anfragen;
    await page.tippe('#ed-auto'); await page.warteAufSuche(); await page.waitForTimeout(600);
    const g10 = await page.garten('g-vier');
    const funde10 = abweichungen(V, g10.vorschlaege.offen, N.ERWARTET.grob, g10.vorschlaege.genau);
    const k10 = await page.karte();
    pruefe('SZ10 Rückfall (der Dienst nimmt unseren Farbstil nicht an): drei Anfragen (Bild, Standardbild, Stand), genau „grob“ – die Vorschläge wie ERWARTET.grob; die Prüf-Karte nennt Spannen („Baum, 5 bis 10 m hoch“), „Alle 2 übernehmen“', funde10.length === 0 && g10.vorschlaege.genau === 'grob' && dienst.anfragen - anfragenVorher === 3 && !!k10 && k10.titel === 'Baum, 5 bis 10 m hoch' && k10.alle === V.KNOEPFE.alle(2), funde10.join(' | ') || J(k10));
  });

  // =======================================================================
  // Teil 13: das Sommerbild (Desktop)
  // =======================================================================
  await teil(13, 'Suche: Das Sommerbild kommt mit der Prüfung, die die Suche beginnt (Desktop)', {}, async (page) => {
    await sucheEinrichten(page, { luftbild: true });
    await oeffneGarten(page, [suchGarten()], 'Suchgarten');
    await warteAufLuftbild(page, /Luftbild vom/);
    const vorher = { ...(await zeileLuftbild(page)), bild: await warteAufKartenbild(page, 'aktuell', FREIE_STELLEN) };
    await page.tippe('#ed-auto'); await page.warteAufSuche();
    await warteAufLuftbild(page, /^Sommerbild vom/).catch(() => {});
    await page.messeGrundstueck(); // (falls die Karte für den ersten Vorschlag gerückt ist)
    const an = { ...(await zeileLuftbild(page)), bild: await warteAufKartenbild(page, 'sommer', FREIE_STELLEN), status: ((await page.karte()) || {}).status };
    pruefe('SS1 Das aktuelle Luftbild ist ohne Laub (05.03.2026): Beginnt die Suche die Prüfung, kommt das Sommerbild von selbst – „Sommerbild vom 25.06.2024 · mit Laub“, der Knopf gedrückt, die Karte zeigt es', vorher.text === 'Luftbild vom 05.03.2026 · ohne Laub' && vorher.bild === 'aktuell' && an.text === 'Sommerbild vom 25.06.2024 · mit Laub' && an.gedrueckt === 'true' && an.bild === 'sommer' && an.status === V.status('start', { gesamt: 6 }), J({ vorher, an }));
    await antworte(page, SPAETER);
    await page.messeGrundstueck();
    const aus = { ...(await zeileLuftbild(page)), bild: await warteAufKartenbild(page, 'aktuell', FREIE_STELLEN) };
    pruefe('SS2 „Später“: wieder das aktuelle Luftbild – Zeile, Knopf und Karte', aus.text === 'Luftbild vom 05.03.2026 · ohne Laub' && aus.gedrueckt === 'false' && aus.bild === 'aktuell', J(aus));
  });

  // =======================================================================
  // Teil 14: am kleinsten Handy (iPhone SE hochkant)
  // =======================================================================
  await teil(14, 'Suche am kleinsten Handy (iPhone SE hochkant)', { ...devices['iPhone SE'] }, async (page) => {
    const { dienst } = await sucheEinrichten(page, { hoehen: 'aus' });
    await oeffneGarten(page, [suchGarten()], 'Suchgarten');
    const sued = page.suedRand;
    // Zuerst ist das Höhenmodell nicht erreichbar: Die Leiste zeigt einen
    // der längsten Hinweise der Suche – mit „Automatisch ergänzen“.
    await page.tippe('#ed-auto'); await page.warteAufSuche(); await page.waitForTimeout(400);
    const misseLeiste = () => page.evaluate(() => {
      const r = (el) => { const b = el.getBoundingClientRect(); return { l: b.left, o: b.top, r: b.right, u: b.bottom }; };
      const leiste = document.getElementById('ed-toolbar');
      const hint = document.getElementById('ed-hint');
      return { leiste: r(leiste), knoepfe: r(leiste.querySelector('.toolbar__verlauf')), bilanz: r(document.getElementById('bilanz')), ueberlauf: leiste.scrollWidth > leiste.clientWidth + 1, hinweisGanz: hint.scrollHeight <= hint.clientHeight + 1 && hint.scrollWidth <= hint.clientWidth + 1, hinweis: hint.textContent, sichtbar: [...leiste.querySelectorAll('.toolbar__actions > button')].filter((b) => !b.hidden && b.getClientRects().length).map((b) => b.textContent.trim()) };
    });
    const l0 = await misseLeiste();
    // (Hinter „Schließen“ steht seit Fahrplan-Schritt 3 in Ruhe auch „Plan
    // ansehen“ – der Plan hat ja jetzt ein Gebäude.)
    pruefe('SH1 iPhone SE, Höhenmodell nicht erreichbar: „1 Gebäude aus dem Kataster übernommen. Das Höhenmodell ist gerade nicht erreichbar – …“ steht ganz da, mit „Automatisch ergänzen“, „Schließen“ und „Plan ansehen“; nichts ragt heraus – und Leiste und runde Knöpfe verdecken den Südrand des Grundstücks nicht', l0.hinweis === V.LEISTE.hoehenNichtErreichbar(1) && l0.hinweisGanz && !l0.ueberlauf && J(l0.sichtbar) === J([V.KNOEPFE.ergaenzen, 'Schließen', 'Plan ansehen']) && !ueberlappt(sued, l0.leiste) && !ueberlappt(sued, l0.knoepfe), J({ l0, sued }));
    // Jetzt antwortet es: „Automatisch ergänzen“ mit dem Finger
    dienst.modus = 'fein';
    await ergaenze(page); await page.warteAufSuche(); await page.waitForTimeout(700);
    const m = await misseHandy(page);
    const k1 = await page.karte();
    const s1 = await page.schildFrei();
    pruefe('SH2 … „Automatisch ergänzen“ mit dem Finger: Die Prüfung beginnt („6 Vorschläge – …“); die Prüf-Karte passt (nichts ragt heraus, jede Knopfreihe eine Zeile), „Vorschlag 1“ steht frei im Bild', !!k1 && k1.status === V.status('start', { gesamt: 6 }) && !m.ueberlauf && m.reihen.every((x) => x.einZeilig) && s1.frei && s1.text === 'Vorschlag 1', J({ k1: k1 && k1.status, ueberlauf: m.ueberlauf, reihen: m.reihen, s1 }));
    await antworte(page, ALLE);
    const g2 = await page.garten('g-suche');
    const k2 = await page.karte();
    pruefe('SH3 „Alle 3 übernehmen“ mit dem Finger: die beiden Bäume und die Hecke im Plan (mit Herkunft aus dem Höhenmodell) – weiter in Runde 2: „Weitere, etwas unsicherer · Vorschlag 4 von 6“', g2.objekte.filter((o) => o.herkunft && o.herkunft.quelle === 'hoehenmodell').map((o) => o.typ).sort().join() === 'baum,baum,hecke' && !!k2 && k2.status === 'Weitere, etwas unsicherer · Vorschlag 4 von 6', J({ typen: g2.objekte.map((o) => o.typ), k2 }));
    await antworte(page, SPAETER);
    const l4 = await misseLeiste();
    pruefe('SH4 „Später“: Die Leiste zeigt „Automatisch ergänzen“, „Vorschläge prüfen (3)“, „Schließen“ und „Plan ansehen“, der Hinweis „Das Luftbild ist gerade nicht abrufbar – …“ steht ganz da; nichts ragt heraus, die runden Knöpfe stehen frei über der Leiste', J(l4.sichtbar) === J([V.KNOEPFE.ergaenzen, V.KNOEPFE.pruefen(3), 'Schließen', 'Plan ansehen']) && l4.hinweis === mitLuftbild(V.LEISTE.offen(3)) && l4.hinweisGanz && !l4.ueberlauf && l4.knoepfe.u <= l4.leiste.o && !ueberlappt(l4.knoepfe, l4.bilanz), J(l4));
    await page.screenshot({ path: 'v14-iphone-se.png' });
  });

  // =======================================================================
  // Teil 15: Die Vorschläge kommen, während ein Griff gezogen wird (Desktop)
  // =======================================================================
  await teil(15, 'Suche: Die Vorschläge kommen, während eine Ecke gezogen wird – sie warten, ein eigener Schritt (Desktop)', {}, async (page) => {
    const { dienst } = await sucheEinrichten(page);
    // Ein Garten mit dem Haus der Szene (so, wie es aus dem Kataster kommt).
    const haus = { id: 'haus', typ: 'haus', art: 'flaeche', coords: ring(4, 17, 15, 26), herkunft: { quelle: 'kataster', stand: '2024-10-15', kennung: 'DENWTEST0000HAUS', art: 'Wohngebäude' } };
    await oeffneGarten(page, [suchGarten({ objekte: [haus] })], 'Suchgarten');
    // Ein Beet als Rechteck, ausgewählt mit seinen Griffen (frei von allem in
    // der Szene).
    await page.tippe('.chip[data-typ="beet"]'); await page.tippe('#ed-form-rechteck');
    await page.tippeMeter(2, 3); await page.waitForTimeout(150); await page.tippeMeter(9, 8); await page.waitForTimeout(500);
    await page.tippe('#ed-confirm'); await page.waitForTimeout(300);
    const vorDemZug = (await page.garten('g-suche')).objekte.find((o) => o.typ === 'beet').coords.map(meter);
    // „Automatisch ergänzen“ – dann das Beet antippen (es ist mit seinen
    // Griffen ausgewählt), die Ecke rechts oben (9|8) anfassen und langsam
    // ziehen: Die Antwort des Höhenmodells kommt mitten im Zug – der Test gibt
    // sie frei, sobald er zieht.
    dienst.schranke.zu();
    await ergaenze(page); await page.waitForTimeout(300);
    await page.tippeMeter(5.5, 5.5); await page.waitForTimeout(400);
    // (Die Karte hat sich seit dem Öffnen nicht bewegt – page.px gilt noch.)
    const [ex, ey] = page.px(9, 8);
    await page.mouse.move(ex, ey); await page.mouse.down();
    await page.mouse.move(ex + 10, ey - 4, { steps: 4 });
    // Gezogen wird, bis die Vorschläge gerechnet sind – von da an warten sie
    // nur noch auf das Ende des Zugs.
    const vorschlaege = achteAufsRechnen(page);
    dienst.schranke.auf();
    for (let i = 1; i <= 25 || (!vorschlaege.gerechnet && i <= 300); i++) { await page.mouse.move(ex + 10 + Math.min(1, i / 25) * 2 * page.pxJeMeter, ey - 4, { steps: 1 }); await page.waitForTimeout(80); }
    await page.waitForTimeout(200);
    const waehrend = (await page.garten('g-suche')).vorschlaege || null;
    await page.mouse.up();
    await page.waitForFunction(() => !!(JSON.parse(localStorage.getItem('gruenriss:garten:g-suche')) || {}).vorschlaege, null, { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(800);
    const g1 = await page.garten('g-suche');
    const beetNach = g1.objekte.find((o) => o.typ === 'beet').coords.map(meter);
    const p1 = { gerechnet: vorschlaege.gerechnet, waehrend: waehrend && waehrend.offen.length, offen: g1.vorschlaege ? g1.vorschlaege.offen.length : 0, hinweis: await page.hinweis(), karte: await page.karte(), auswahl: (await page.griffe()).length };
    pruefe('SZ11 Die Antwort des Höhenmodells kam, während eine Ecke des Beets gezogen wurde: Die Vorschläge kommen erst nach dem Loslassen – das Beet bleibt ausgewählt, keine Prüf-Karte; die Leiste sagt „Das Luftbild ist gerade nicht abrufbar – …“', p1.gerechnet && p1.waehrend === null && p1.offen === 6 && p1.hinweis === mitLuftbild(V.LEISTE.offen(6)) && p1.karte === null && p1.auswahl >= 4, J(p1));
    await zurueck(page);
    const z1 = await page.garten('g-suche');
    const beetZ1 = z1.objekte.find((o) => o.typ === 'beet').coords.map(meter);
    pruefe('SZ12 Das erste „Rückgängig“ nimmt die Vorschläge zurück – das Beet bleibt, wie es losgelassen wurde (keine Zwischenlage)', !z1.vorschlaege && J(beetZ1) === J(beetNach) && J(beetNach) !== J(vorDemZug), J({ vorschlaege: !!z1.vorschlaege, beetZ1: beetZ1.map((p) => p.map((z) => z.toFixed(2))), beetNach: beetNach.map((p) => p.map((z) => z.toFixed(2))) }));
    await zurueck(page);
    const beetZ2 = (await page.garten('g-suche')).objekte.find((o) => o.typ === 'beet').coords.map(meter);
    pruefe('SZ13 Das zweite „Rückgängig“ setzt die Ecke genau dorthin zurück, wo sie vor dem Ziehen war', J(beetZ2) === J(vorDemZug), J({ beetZ2: beetZ2.map((p) => p.map((z) => z.toFixed(2))), vorDemZug: vorDemZug.map((p) => p.map((z) => z.toFixed(2))) }));
  });

  // =======================================================================
  // Teile 16 bis 27: Funde der Prüfung von Schritt 2 – jeder bekommt eine
  // Prüfung, damit er nicht zurückkommt
  // =======================================================================

  // -----------------------------------------------------------------------
  // Teil 16: „Rückgängig“ in der Prüfung, gleich nach einer fertig
  // gezeichneten Fläche (Desktop)
  // -----------------------------------------------------------------------
  // Gleich nach dem Fertigstellen öffnet „Rückgängig“ eine Fläche wieder (zum
  // Weiterzeichnen) – aber nicht unter der Prüf-Karte: Dort nimmt es Antworten
  // zurück. Vorher stand danach eine halbe Zeichnung unter der Prüf-Karte, und
  // „Rückgängig“ nahm einen unsichtbaren Punkt statt der Antwort zurück.
  const beetZeichnen = async (page) => {
    await page.tippe('.chip[data-typ="beet"]'); await page.waitForTimeout(150); await page.tippe('#ed-form-frei');
    await page.tippeMeter(16, 2); await page.waitForTimeout(300);
    await page.tippeMeter(21, 2); await page.waitForTimeout(300);
    await page.tippeMeter(18.5, 6); await page.waitForTimeout(300);
    await page.tippe('#ed-finish'); await page.waitForTimeout(700);
    await page.tippe('#ed-confirm'); await page.waitForTimeout(700);
  };
  // Zeichnet gerade etwas? Ein aktiver Typ, die Zeile „Frei zeichnen /
  // Rechteck“, „Punkt zurück“.
  const zeichnung = (page) => page.evaluate(() => {
    const c = document.querySelector('.chip.is-active');
    const da = (id) => document.getElementById(id).getClientRects().length > 0;
    return { aktiverTyp: c ? c.dataset.typ : null, form: da('ed-form'), punktZurueck: da('ed-undo') };
  });
  await teil(16, '„Rückgängig“ in der Prüfung nach einer eben fertig gezeichneten Fläche (Desktop)', {}, async (page) => {
    await oeffneGarten(page);
    await beetZeichnen(page);
    pruefe('RP0 Vorbereitung: ein Beet, frei gezeichnet (3 Ecken), ist fertig', (await page.garten()).objekte.some((o) => o.typ === 'beet'));
    await page.tippe(PRUEFEN); await page.waitForTimeout(600);
    await zurueck(page);
    const p1 = { karte: await page.karte(), ...(await zeichnung(page)), objekte: (await page.garten()).objekte.map((o) => o.typ) };
    pruefe('RP1 „Vorschläge prüfen“, dann „Rückgängig“: Das Beet ist zurückgenommen, die Prüf-Karte bleibt („Vorschlag 1 von 7“) – die Zeichnung öffnet sich nicht wieder unter ihr (kein Typ aktiv, keine Zeile „Frei zeichnen / Rechteck“, kein „Punkt zurück“)', !!p1.karte && p1.karte.status === 'Vorschlag 1 von 7' && !p1.objekte.includes('beet') && p1.aktiverTyp === null && !p1.form && !p1.punktZurueck, J(p1));
    await antworte(page, STIMMT);
    await zurueck(page);
    const k2 = await page.karte();
    pruefe('RP2 … „Stimmt“, dann „Rückgängig“: Die Antwort ist zurückgenommen – „Zurückgenommen · Vorschlag 1 von 7“', !!k2 && k2.status === 'Zurückgenommen · Vorschlag 1 von 7', J(k2));
    await antworte(page, SPAETER);
    const p3 = { ...(await zeichnung(page)), hinweis: await page.hinweis() };
    pruefe('RP3 … „Später“: kein Typ aktiv, keine halbe Zeichnung – die Leiste sagt, dass 7 Vorschläge offen sind', p3.aktiverTyp === null && !p3.form && !p3.punktZurueck && p3.hinweis === V.LEISTE.offen(7), J(p3));
    // Noch einmal – mit „Stimmt“ vor den beiden „Rückgängig“
    await page.waitForTimeout(600);
    await beetZeichnen(page);
    await page.tippe(PRUEFEN); await page.waitForTimeout(600);
    await antworte(page, STIMMT);
    await zurueck(page); await zurueck(page);
    const p4 = { karte: await page.karte(), ...(await zeichnung(page)), objekte: (await page.garten()).objekte.map((o) => o.typ) };
    pruefe('RP4 Beet fertig, „Vorschläge prüfen“, „Stimmt“, zweimal „Rückgängig“: erst die Antwort, dann das Beet – die Prüf-Karte bleibt („Vorschlag 1 von 7“), die Zeichnung öffnet sich nicht wieder', !!p4.karte && p4.karte.status === 'Vorschlag 1 von 7' && !p4.objekte.includes('beet') && !p4.objekte.includes('garage') && p4.aktiverTyp === null && !p4.form && !p4.punktZurueck, J(p4));
  });

  // -----------------------------------------------------------------------
  // Teile 17 und 18: Ein Doppeltipp auf ein Schild zoomt nicht
  // -----------------------------------------------------------------------
  // Der erste Tipp zeigt den Vorschlag – sein Schild rückt dabei als
  // „Vorschlag 3“ über ihn. Der zweite Tipp traf deshalb die Karte, und sie
  // zoomte auf das Doppelte. Gemessen wird der Maßstab (Bildpunkte je Meter)
  // an den Seitenlängen des Grundstücks.
  const doppeltippAufSchild = async (page) => {
    await oeffneGarten(page);
    await page.tippe(PRUEFEN); await page.waitForTimeout(800);
    await page.messeGrundstueck();
    const vorher = page.pxJeMeter;
    const s = (await page.schilder()).find((x) => x.text === '3');
    if (!s) throw new Error('Kein Schild „3“ auf der Karte');
    await (page.handy ? doppeltipp : doppelklick)(page, s, { abstand: 110 });
    await page.waitForTimeout(1000);
    await page.messeGrundstueck();
    return { vorher: +vorher.toFixed(2), nachher: +page.pxJeMeter.toFixed(2), karte: ((await page.karte()) || {}).nummer || null };
  };
  await teil(17, 'Ein Doppelklick auf ein Schild zoomt die Karte nicht (Desktop)', {}, async (page) => {
    const r = await doppeltippAufSchild(page);
    pruefe('DS1 Ein Doppelklick auf das Schild „3“: Die Prüf-Karte zeigt Vorschlag 3 – und die Karte zoomt nicht (Maßstab gleich)', r.karte === 'Vorschlag 3' && Math.abs(r.nachher / r.vorher - 1) < 0.02, J(r));
  });
  await teil(18, 'Ein Doppeltipp auf ein Schild zoomt die Karte nicht (iPhone 13)', { ...devices['iPhone 13'] }, async (page) => {
    const r = await doppeltippAufSchild(page);
    pruefe('DS2 Am iPhone ein Doppeltipp auf das Schild „3“: Vorschlag 3 – die Karte zoomt nicht (Maßstab gleich)', r.karte === 'Vorschlag 3' && Math.abs(r.nachher / r.vorher - 1) < 0.02, J(r));
  });

  // -----------------------------------------------------------------------
  // Teile 19 und 20: Schilder am Bildrand, nach dem Drehen des Handys
  // (iPhone SE und iPhone 13)
  // -----------------------------------------------------------------------
  // Eine Hecke an der Ostgrenze und ein Nachbarbaum in der Nordost-Ecke
  // (Krone 6 m, Mitte 1,5 m östlich und 1 m nördlich der Ecke). Ihre
  // Schilder sind breiter als sie selbst: Die Karte muss mit der Breite des
  // Schilds rechnen, sonst ragte es aus dem Bild oder läge unter der
  // Flächenbilanz. Dazu ein Nachbarbaum weit im Westen (Krone 28 m, wie in
  // Teil 7): Die Karte rückt ihn herein – und nach dem Drehen des Handys
  // (main.js passt das Grundstück dann neu ein und höbe das Hereinrücken
  // auf) rückt sie ihn wieder herein, samt Schild.
  const randVorschlaege = () => [
    vor('v-ost', 1, 0.8, ['innen'], { typ: 'hecke', art: 'linie', coords: [lngLat([39, 4.5]), lngLat([39, 21.5])], hoehe: 1.4, breite: 1.5, herkunft: H }),
    baumV('v-ecke', 2, 41.5, 31, 3, { typ: 'nachbarbaum', merkmale: ['nachbar'], sicherheit: 0.7, hoehe: 9 }),
    baumV('v-weit', 3, -13, 15, 14, { typ: 'nachbarbaum', merkmale: ['nachbar'], sicherheit: 0.7, hoehe: 12.5 }),
  ];
  // Wo steht die Krone des Nachbarbaums weit im Westen auf dem Bildschirm –
  // ganz im Bild, über der Leiste und unter der Flächenbilanz? Und steht sein
  // Schild bei ihr (seine Mitte über der Krone)?
  const weitImBild = async (page) => {
    await page.messeGrundstueck();
    const [cx, cy] = page.px(-13, 15);
    const r = 14 * page.pxJeMeter;
    const rand = await page.evaluate(() => ({ b: window.innerWidth, leiste: document.getElementById('ed-toolbar').getBoundingClientRect().top, bilanz: document.getElementById('bilanz').getBoundingClientRect().bottom }));
    const schild = await page.schildFrei();
    const krone = { l: Math.round(cx - r), r: Math.round(cx + r), o: Math.round(cy - r), u: Math.round(cy + r) };
    const mitteSchild = (schild.l + schild.r) / 2;
    return { imBild: krone.l >= 0 && krone.r <= rand.b && krone.o >= rand.bilanz && krone.u <= rand.leiste, beiDerKrone: mitteSchild >= krone.l && mitteSchild <= krone.r, krone, rand, schild };
  };
  const randUndDrehen = async (page, name) => {
    await oeffneGarten(page, [vorschlagGarten(randVorschlaege())]);
    await page.tippe(PRUEFEN); await page.waitForTimeout(1000);
    const hecke = await page.schildFrei();
    await antworte(page, GIBT_ES_NICHT); await page.waitForTimeout(800);
    const ecke = await page.schildFrei();
    const karte = ((await page.karte()) || {}).nummer || null;
    await page.screenshot({ path: `v${name}-schild-ecke.png` });
    await antworte(page, UEBERSPRINGEN); await page.waitForTimeout(800);
    const weitKarte = ((await page.karte()) || {}).nummer || null;
    const weit = await weitImBild(page);
    const vp = page.viewportSize();
    await page.setViewportSize({ width: vp.height, height: vp.width }); await page.waitForTimeout(1200);
    const quer = await page.schildFrei();
    await page.setViewportSize(vp); await page.waitForTimeout(1200);
    const wieder = await weitImBild(page);
    await page.screenshot({ path: `v${name}-schild-gedreht.png` });
    return { hecke, ecke, karte, weitKarte, weit, quer, wieder };
  };
  for (const [nr, geraet, name] of [[19, 'iPhone SE', 'iPhone SE'], [20, 'iPhone 13', 'iPhone 13']]) {
    await teil(nr, `Schilder am Bildrand und nach dem Drehen (${name})`, { ...devices[geraet] }, async (page) => {
      const r = await randUndDrehen(page, nr);
      pruefe(`SR1 ${name}: „Vorschlag 1“ über einer Hecke an der Ostgrenze steht ganz im Bild, frei – nicht halb aus dem Bild`, r.hecke.frei && r.hecke.text === 'Vorschlag 1', J(r.hecke));
      pruefe(`SR2 ${name}: „Vorschlag 2“ über einem Nachbarbaum in der Nordost-Ecke steht ganz im Bild, frei – nicht hinter der Flächenbilanz`, r.karte === 'Vorschlag 2' && r.ecke.frei && r.ecke.text === 'Vorschlag 2', J(r.ecke));
      pruefe(`SR3 ${name}: „Vorschlag 3“, ein Nachbarbaum weit im Westen (Krone 28 m): Die Karte rückt ihn herein – Krone und Schild frei im Bild`, r.weitKarte === 'Vorschlag 3' && r.weit.imBild && r.weit.beiDerKrone && r.weit.schild.frei && r.weit.schild.text === 'Vorschlag 3', J(r.weit));
      pruefe(`SR4 ${name}: … quer gedreht und wieder hochkant: Die Karte rückt ihn nach dem Einpassen wieder herein – Krone und Schild frei im Bild, das Schild bei ihr`, r.wieder.imBild && r.wieder.beiDerKrone && r.wieder.schild.frei && r.wieder.schild.text === 'Vorschlag 3', J(r.wieder));
      // Quer: Am iPhone 13 steht das Schild auch dort frei. Am kleinsten
      // iPhone (568 × 320) bleibt quer über der hohen Leiste und unter der
      // Flächenbilanz kaum ein Streifen frei – noch offen, wie die Höhe der
      // Leiste im Querformat (kommt mit der Überarbeitung der
      // Handy-Bedienung).
      if (geraet === 'iPhone SE') {
        if (!r.quer.frei) console.log(`HINWEIS (offen) iPhone SE quer: Das Schild „${r.quer.text}“ steht nicht frei (l ${r.quer.l}, o ${r.quer.o}) – über der hohen Leiste bleibt quer kaum Platz (kommt mit der Überarbeitung der Handy-Bedienung).`);
      } else {
        pruefe(`SR5 ${name}: quer gedreht steht das Schild „Vorschlag 3“ frei`, r.quer.frei && r.quer.text === 'Vorschlag 3', J(r.quer));
      }
    });
  }

  // -----------------------------------------------------------------------
  // Teil 21: Die Suche scheitert, während die Prüf-Karte offen ist (Desktop)
  // -----------------------------------------------------------------------
  // „Vorschläge prüfen“ lässt sich auch während einer Suche öffnen. Scheitert
  // die Suche dann, ist die Leiste verborgen – die Meldung kommt, sobald die
  // Prüfung endet (vorher sah man sie nie).
  await teil(21, 'Die Suche scheitert, während die Prüf-Karte offen ist: Die Meldung kommt nach „Später“ (Desktop)', {}, async (page) => {
    await sucheEinrichten(page, { hoehen: 'aus' });
    await oeffneGarten(page);
    page.kat.schranke.zu(); // (das Kataster antwortet erst, wenn die Prüf-Karte offen ist)
    await ergaenze(page); await page.waitForTimeout(300);
    await page.tippe(PRUEFEN); await page.waitForTimeout(500);
    const waehrend = ((await page.karte()) || {}).nummer || null;
    page.kat.schranke.auf();
    await page.warteAufSuche(); await page.waitForTimeout(300);
    const danach = ((await page.karte()) || {}).nummer || null;
    await antworte(page, SPAETER);
    const p1 = { waehrend, danach, hinweis: await page.hinweis() };
    pruefe('SP1 Höhenmodell nicht erreichbar, während die Prüf-Karte offen ist: Sie bleibt, bis man „Später“ tippt – dann sagt die Leiste „Das Höhenmodell ist gerade nicht erreichbar – bitte später noch einmal.“', p1.waehrend === 'Vorschlag 1' && p1.danach === 'Vorschlag 1' && p1.hinweis === V.LEISTE.hoehenNichtErreichbarErgaenzen, J(p1));
    page.kat.aus = true;
    page.kat.schranke.zu();
    await ergaenze(page); await page.waitForTimeout(300);
    await page.tippe(PRUEFEN); await page.waitForTimeout(500);
    page.kat.schranke.auf();
    await page.warteAufSuche(); await page.waitForTimeout(300);
    await antworte(page, SPAETER);
    const h2 = await page.hinweis();
    pruefe('SP2 … ebenso, wenn das Kataster nicht erreichbar ist: „Das Kataster ist gerade nicht erreichbar – bitte später noch einmal.“', h2 === V.LEISTE.katasterNichtErreichbarErgaenzen, h2);
    // (Die App meldet den Fehler des Katasters auch in der Konsole – das
    // gehört hier zum Ablauf.)
    page.fehler = page.fehler.filter((f) => !/Failed to fetch/.test(f));
  });

  // -----------------------------------------------------------------------
  // Teil 22: Neuladen mitten in „Ändern“ (Desktop)
  // -----------------------------------------------------------------------
  // Während „Ändern“ wird schon gespeichert – so, wie „Fertig“ es
  // hinterließe: Ein Vorschlag, auf den das Objekt gezogen wurde, ist dann
  // nicht mehr offen. (Vorher blieb er nach dem Neuladen offen, und „Stimmt“
  // darauf legte einen zweiten Baum an dieselbe Stelle.)
  await teil(22, 'Neuladen mitten in „Ändern“: Der Vorschlag, auf den das Objekt gezogen wurde, ist nicht mehr offen (Desktop)', {}, async (page) => {
    await oeffneGarten(page);
    await page.tippe(PRUEFEN); await page.waitForTimeout(500);
    await antworte(page, UEBERSPRINGEN); // Vorschlag 2: der Baum
    await page.messeGrundstueck();
    await antworte(page, AENDERN);
    const pille = (await page.griffe()).find((g) => g.verschieben);
    if (!pille) throw new Error('Der Baum hat keine Pille zum Verschieben');
    await page.ziehe([pille.x, pille.y], page.px(24, 9)); // auf Vorschlag 7, den kleinen Baum
    await page.reload(); await page.waitForTimeout(1200);
    const g = await page.garten();
    const baeume = g.objekte.filter((o) => o.typ === 'baum').map((o) => meter(o.center).map((z) => +z.toFixed(1)));
    pruefe('AN1 „Ändern“ auf den Baum Nr. 2, auf den Vorschlag 7 gezogen, dann die Seite neu geladen (statt „Fertig“): Vorschlag 7 ist nicht mehr offen – wie nach „Fertig“; die Antwort „geaendert“ ist gemerkt, ein einziger Baum steht dort', !g.vorschlaege.offen.some((v) => v.id === 'v-kegel') && g.vorschlaege.erledigt.some((e) => e.typ === 'baum' && e.antwort === 'geaendert') && baeume.length === 1 && Math.hypot(baeume[0][0] - 24, baeume[0][1] - 9) < 1, J({ offen: g.vorschlaege.offen.map((v) => v.rang), erledigt: g.vorschlaege.erledigt.map((e) => e.typ + ':' + e.antwort), baeume }));
  });

  // -----------------------------------------------------------------------
  // Teil 23: Ein Höhenbild ohne eine einzige Höhe (Desktop)
  // -----------------------------------------------------------------------
  // Schickt der Dienst ein ganz durchsichtiges Bild (etwa eine Lücke im
  // Datenbestand), hat die Suche nichts gesehen. Das gilt wie „nicht
  // erreichbar“: Die offenen Vorschläge bleiben (vorher ersetzte eine leere
  // Liste sie, und die Leiste sagte „Nichts Neues gefunden …“).
  await teil(23, 'Suche: Höhenbild ohne Daten – wie „nicht erreichbar“, die offenen Vorschläge bleiben (Desktop)', {}, async (page) => {
    const { dienst } = await sucheEinrichten(page, { hoehen: 'leer' });
    await oeffneGarten(page, [vorschlagGarten(), suchGarten()]);
    const vorher = await roh(page, 'g-probe');
    await ergaenze(page); await page.warteAufSuche(); await page.waitForTimeout(400);
    const p1 = { hinweis: await page.hinweis(), gleich: (await roh(page, 'g-probe')) === vorher, knopf: await page.zeile('ed-pruefen'), bilanz: await page.zeile('bilanz-vorschlaege'), bilder: dienst.zahl('karte-fein') };
    pruefe('HL1 „Automatisch ergänzen“, das Höhenbild ist ganz durchsichtig: „Das Höhenmodell ist gerade nicht erreichbar – bitte später noch einmal.“ – die 7 offenen Vorschläge bleiben („Vorschläge prüfen (7)“, „Nicht mitgezählt: 7 offene Vorschläge“), im Garten ändert sich nichts', p1.hinweis === V.LEISTE.hoehenNichtErreichbarErgaenzen && p1.gleich && p1.knopf === V.KNOEPFE.pruefen(7) && p1.bilanz === V.bilanzZeile(7) && p1.bilder >= 1, J(p1));
    await page.tippe('#ed-close'); await page.waitForTimeout(500);
    await oeffneAusListe(page, 'Suchgarten');
    await page.tippe('#ed-auto'); await page.warteAufSuche(); await page.waitForTimeout(400);
    const g2 = await page.garten('g-suche');
    const p2 = { hinweis: await page.hinweis(), objekte: g2.objekte.map((o) => o.typ), vorschlaege: 'vorschlaege' in g2, karte: await page.karte() };
    pruefe('HL2 … „Automatisch erfassen“ im leeren Garten: Das Haus kommt, die Leiste sagt „1 Gebäude aus dem Kataster übernommen. Das Höhenmodell ist gerade nicht erreichbar – später „Automatisch ergänzen“.“ – keine Prüf-Karte, keine Vorschläge', p2.hinweis === V.LEISTE.hoehenNichtErreichbar(1) && J(p2.objekte) === J(['haus']) && !p2.vorschlaege && p2.karte === null, J(p2));
    // Der Rat der Leiste („später „Automatisch ergänzen““) hilft auch: Das
    // Leere hat sich die Sitzung nicht gemerkt, der zweite Versuch fragt neu.
    const bilderVorher = dienst.zahl('karte-fein');
    dienst.modus = 'fein';
    await ergaenze(page); await page.warteAufSuche(); await page.waitForTimeout(500);
    const k3 = await page.karte();
    const g3 = await page.garten('g-suche');
    const p3 = { karte: k3, offen: ((g3.vorschlaege || {}).offen || []).length, bilder: dienst.zahl('karte-fein') - bilderVorher };
    pruefe('HL3 … liefert der Dienst danach wieder Höhen, bringt „Automatisch ergänzen“ im selben Editor die 6 Vorschläge – er wird neu gefragt (vorher hieß es bis „Schließen“ immer wieder „nicht erreichbar“)', p3.offen === 6 && !!k3 && k3.status === V.status('start', { gesamt: 6 }) && p3.bilder === 1, J(p3));
  });

  // -----------------------------------------------------------------------
  // Teil 24: Das Kataster antwortet mit Status 200, aber ohne Liste von
  // Gebäuden (Desktop)
  // -----------------------------------------------------------------------
  // Eine Fehlermeldung des Dienstes mit Status 200 (ows:ExceptionReport) oder
  // eine HTML-Seite galt vorher als „keine Gebäude“ – dann hielt die Suche im
  // Höhenmodell das Wohnhaus für einen Baum (sicher, in Runde 1). Jetzt gilt
  // sie wie „nicht erreichbar“: Das Höhenmodell wird gar nicht gefragt.
  const KATASTER_FEHLER_200 =
    '<?xml version="1.0" encoding="UTF-8"?><ows:ExceptionReport xmlns:ows="http://www.opengis.net/ows/1.1" version="2.0.0">' +
    '<ows:Exception exceptionCode="NoApplicableCode"><ows:ExceptionText>Interner Fehler</ows:ExceptionText></ows:Exception></ows:ExceptionReport>';
  const KATASTER_HTML_200 = '<!DOCTYPE html><html><head><title>Wartung</title></head><body><p>Der Dienst wird gerade gewartet.</p></body></html>';
  await teil(24, 'Suche: Das Kataster antwortet mit Status 200, aber ohne Liste von Gebäuden – wie „nicht erreichbar“ (Desktop)', {}, async (page) => {
    const { dienst } = await sucheEinrichten(page);
    page.kat.antwort = () => KATASTER_FEHLER_200;
    await oeffneGarten(page, [suchGarten(), vorschlagGarten()], 'Suchgarten');
    const vorher1 = await roh(page, 'g-suche');
    await page.tippe('#ed-auto'); await page.warteAufSuche(); await page.waitForTimeout(400);
    const p1 = { hinweis: await page.hinweis(), hoehen: dienst.anfragen, gleich: (await roh(page, 'g-suche')) === vorher1, karte: await page.karte() };
    pruefe('KF1 „Automatisch erfassen“, das Kataster schickt eine Fehlermeldung mit Status 200: „Automatische Erfassung nicht möglich (Dienst nicht erreichbar).“ – das Höhenmodell wird nicht gefragt, nichts gespeichert, keine Prüf-Karte (kein Wohnhaus als Baum)', p1.hinweis === V.LEISTE.katasterNichtErreichbar && p1.hoehen === 0 && p1.gleich && p1.karte === null, J(p1));
    page.kat.antwort = () => KATASTER_HTML_200;
    await page.tippe('#ed-close'); await page.waitForTimeout(500);
    await oeffneAusListe(page, 'Probegarten');
    const vorher2 = await roh(page, 'g-probe');
    await ergaenze(page); await page.warteAufSuche(); await page.waitForTimeout(400);
    const p2 = { hinweis: await page.hinweis(), hoehen: dienst.anfragen, gleich: (await roh(page, 'g-probe')) === vorher2 };
    pruefe('KF2 … „Automatisch ergänzen“, das Kataster schickt eine HTML-Seite mit Status 200: „Das Kataster ist gerade nicht erreichbar – bitte später noch einmal.“ – kein Höhenmodell, im Garten ändert sich nichts', p2.hinweis === V.LEISTE.katasterNichtErreichbarErgaenzen && p2.hoehen === 0 && p2.gleich, J(p2));
    // (Die App meldet die unbrauchbare Antwort auch in der Konsole – das
    // gehört hier zum Ablauf.)
    page.fehler = page.fehler.filter((f) => !/keine Liste von Gebäuden/.test(f));
  });

  // -----------------------------------------------------------------------
  // Teil 25: „Meine Gärten“ – ein Garten nur mit offenen Vorschlägen
  // (Desktop)
  // -----------------------------------------------------------------------
  // Kennt das Kataster kein Gebäude und findet das Höhenmodell etwas, wird
  // der Garten mit seinen Vorschlägen gespeichert, ohne ein Objekt. In der
  // Liste stand er als „noch leer“ – jetzt „7 Vorschläge offen“.
  await teil(25, '„Meine Gärten“: ein Garten ohne Objekte, aber mit offenen Vorschlägen (Desktop)', {}, async (page) => {
    await saeen(page, [vorschlagGarten(SIEBEN(), { objekte: [] }), suchGarten()]);
    await page.goto(URL_APP); await page.waitForTimeout(1200);
    const liste = await page.evaluate(() => [...document.querySelectorAll('.garten')].map((g) => ({ name: g.querySelector('.garten__name').textContent, info: g.querySelector('.garten__info').textContent })));
    const probe = liste.find((x) => x.name === 'Probegarten');
    const leer = liste.find((x) => x.name === 'Suchgarten');
    pruefe('MG1 In „Meine Gärten“ steht ein Garten ohne Objekte, aber mit 7 offenen Vorschlägen als „… · 7 Vorschläge offen · …“ (nicht „noch leer“); ein Garten ohne beides bleibt „noch leer“', !!probe && probe.info.includes(' · ' + V.listenZeile(7) + ' · ') && !probe.info.includes('noch leer') && !!leer && leer.info.includes('noch leer'), J(liste));
  });

  // -----------------------------------------------------------------------
  // Teil 26: „Automatisch ergänzen“ – ein offener Nachbarbaum bleibt offen
  // (Desktop)
  // -----------------------------------------------------------------------
  // Der Nachbarbaum der Szene (Stamm 4 m jenseits der Südgrenze, Krone gut
  // 4,7 m) wartet als offener Vorschlag. Im Plan steht ein Baum unter seiner
  // Krone – einmal übernommen (aus dem Höhenmodell), einmal von Hand
  // gezeichnet. Beide halten ihn nicht fern: Er bleibt offen – beim Zeichnen
  // und bei „Automatisch ergänzen“ (vorher verschwand er still, und die
  // Leiste sagte womöglich „Nichts Neues gefunden – alles ist schon im Plan
  // oder geprüft.“).
  await teil(26, '„Automatisch ergänzen“: Ein offener Nachbarbaum bleibt offen – neben einem übernommenen und unter einem selbst gezeichneten Baum (Desktop)', {}, async (page) => {
    await sucheEinrichten(page);
    const hausSzene = { id: 'haus', typ: 'haus', art: 'flaeche', coords: ring(4, 17, 15, 26), herkunft: { quelle: 'kataster', stand: '2024-10-15', kennung: 'DENWTEST0000HAUS', art: 'Wohngebäude' } };
    const nachbarOffen = () => baumV('v-nb', 5, 30, -4, 4.75, { typ: 'nachbarbaum', merkmale: ['nachbar'], sicherheit: 0.7, hoehe: 9 });
    const uebernommen = { id: 'b-ueb', typ: 'baum', art: 'kreis', center: lngLat([30, 0]), radius: 3, hoehe: 7, herkunft: H };
    const gA = suchGarten({ id: 'g-nb-a', name: 'Nachbargarten A', objekte: [hausSzene, uebernommen], vorschlaege: { stand: '2024-06-29', genau: 'fein', offen: [nachbarOffen()], erledigt: [{ typ: 'baum', ort: lngLat([30, 0]), antwort: 'stimmt', stand: '2024-06-29' }] } });
    const gB = suchGarten({ id: 'g-nb-b', name: 'Nachbargarten B', objekte: [kopie(hausSzene)], vorschlaege: { stand: '2024-06-29', genau: 'fein', offen: [nachbarOffen()], erledigt: [] } });
    const nachbarDa = (g) => !!g && !!g.vorschlaege && g.vorschlaege.offen.some((v) => v.objekt.typ === 'nachbarbaum' && Math.hypot(meter(v.objekt.center)[0] - 30, meter(v.objekt.center)[1] + 4) < 1.5);
    await oeffneGarten(page, [gA, gB], 'Nachbargarten A');
    await ergaenze(page); await page.warteAufSuche(); await page.waitForTimeout(600);
    const a = await page.garten('g-nb-a');
    pruefe('NO1 Ein übernommener eigener Baum (Mitte in der Krone des Nachbarbaums): „Automatisch ergänzen“ findet den Nachbarbaum wieder – er bleibt offen', nachbarDa(a), J(a.vorschlaege.offen.map((v) => v.objekt.typ + '@' + meter(v.objekt.center || v.objekt.coords[0]).map((z) => z.toFixed(1)))));
    // (Die Prüfung hat von selbst begonnen – erst „Später“, dann „Schließen“.)
    if (await page.karte()) await antworte(page, SPAETER);
    await page.tippe('#ed-close'); await page.waitForTimeout(500);
    await oeffneAusListe(page, 'Nachbargarten B');
    await page.messeGrundstueck();
    await page.tippe('.chip[data-typ="baum"]'); await page.waitForTimeout(200);
    await page.tippeMeter(30, 0.5); await page.waitForTimeout(500);
    await page.tippe('#ed-confirm'); await page.waitForTimeout(500);
    const b1 = await page.garten('g-nb-b');
    pruefe('NO2 Ein kleiner eigener Baum, von Hand unter die hereinragende Krone gesetzt (4,5 m von ihrem Stamm): Der Nachbarbaum bleibt offen – „Vorschläge prüfen (1)“', b1.objekte.some((o) => o.typ === 'baum') && nachbarDa(b1) && (await page.zeile('ed-pruefen')) === V.KNOEPFE.pruefen(1), J({ objekte: b1.objekte.map((o) => o.typ), offen: b1.vorschlaege.offen.map((v) => v.objekt.typ) }));
    await ergaenze(page); await page.warteAufSuche(); await page.waitForTimeout(600);
    const b2 = await page.garten('g-nb-b');
    pruefe('NO3 … und nach „Automatisch ergänzen“ ist er weiter offen', nachbarDa(b2), J(b2.vorschlaege.offen.map((v) => v.objekt.typ)));
  });

  // -----------------------------------------------------------------------
  // Teil 27: „Vorschlag 4 von 6“ – die Zahl hinter „von“ bleibt (Desktop)
  // -----------------------------------------------------------------------
  // Wird zuerst der Vorschlag mit der höchsten Nummer beantwortet (ein Tipp
  // auf sein Schild), bleibt „von 6“ stehen – vorher folgte auf „Vorschlag 6
  // von 6“ ein „Vorschlag 4 von 5“. Der Garten merkt sich dafür, wie viele
  // die Suche brachte („gesamt“).
  await teil(27, 'Statuszeile: „von 6“ bleibt, auch wenn zuerst der letzte Vorschlag beantwortet ist (Desktop)', {}, async (page) => {
    await sucheEinrichten(page);
    await oeffneGarten(page, [suchGarten()], 'Suchgarten');
    await page.tippe('#ed-auto'); await page.warteAufSuche(); await page.waitForTimeout(800);
    await antworte(page, ALLE); await page.waitForTimeout(400);
    const k4 = await page.karte();
    const s6 = (await page.schilder()).find((x) => x.text === '6');
    if (!s6) throw new Error('Kein Schild „6“ auf der Karte');
    await page.tippeAuf(s6.x, s6.y); await page.waitForTimeout(700);
    const k6 = await page.karte();
    await antworte(page, GIBT_ES_NICHT);
    const k6b = await page.karte();
    await antworte(page, GIBT_ES_NICHT);
    const k4b = await page.karte();
    const g = await page.garten('g-suche');
    pruefe('VZ1 Nach „Alle 3 übernehmen“ (Runde 2: Nr. 4 bis 6) ein Tipp auf Schild „6“, „Gibt es nicht“: „Verworfen · Vorschlag 6 von 6“ – dann „Gibt es nicht“ auf Nr. 4: „Verworfen · Vorschlag 4 von 6“ (nicht „von 5“); der Garten merkt sich „gesamt“ 6', !!k4 && k4.nummer === 'Vorschlag 4' && !!k6 && k6.nummer === 'Vorschlag 6' && !!k6b && k6b.status === 'Verworfen · Vorschlag 6 von 6' && k6b.nummer === 'Vorschlag 4' && !!k4b && k4b.status === 'Verworfen · Vorschlag 4 von 6' && g.vorschlaege.gesamt === 6, J({ k4: k4 && k4.status, k6: k6 && k6.nummer, k6b: k6b && k6b.status, k4b: k4b && k4b.status, gesamt: g.vorschlaege.gesamt }));
  });

  // -----------------------------------------------------------------------
  // Teil 28: Der Fokus folgt der Prüf-Karte (Desktop, Tastatur)
  // -----------------------------------------------------------------------
  // Wer mit der Tastatur (oder einem Vorlese-Programm) prüft, landet beim
  // Öffnen in der Prüf-Karte, bei „Ändern“ auf „Fertig“ und nach „Später“
  // auf „Vorschläge prüfen“ – vorher lag der Fokus jedes Mal auf der Seite
  // selbst, und Tab ging zuerst in die Karte.
  await teil(28, 'Der Fokus folgt der Prüf-Karte – mit der Tastatur (Desktop)', {}, async (page) => {
    await oeffneGarten(page);
    const fokus = () => page.evaluate(() => { const a = document.activeElement; return a ? (a.id || a.tagName) : null; });
    await page.focus(PRUEFEN); await page.keyboard.press('Enter'); await page.waitForTimeout(600);
    const f1 = await fokus();
    await page.keyboard.press('Tab');
    const f2 = await fokus();
    pruefe('FK1 Enter auf „Vorschläge prüfen“: Der Fokus liegt in der Prüf-Karte (auf „Vorschlag 1“), der nächste Tab geht zu „Später“', f1 === 'pk-nummer' && f2 === 'pk-spaeter', J({ f1, f2 }));
    await page.focus(UEBERSPRINGEN); await page.keyboard.press('Enter'); await page.waitForTimeout(500);
    await page.focus(AENDERN); await page.keyboard.press('Enter'); await page.waitForTimeout(600);
    const f3 = await fokus();
    await page.keyboard.press('Enter'); await page.waitForTimeout(700);
    const f4 = await fokus();
    const k4 = await page.karte();
    pruefe('FK2 Enter auf „Ändern“: Der Fokus liegt auf „Fertig“ – Enter darauf übernimmt, und der Fokus ist wieder in der Prüf-Karte (beim nächsten Vorschlag)', f3 === 'ed-confirm' && f4 === 'pk-nummer' && !!k4 && k4.status === 'Übernommen · Vorschlag 2 von 7', J({ f3, f4, k4: k4 && k4.status }));
    await page.focus(SPAETER); await page.keyboard.press('Enter'); await page.waitForTimeout(600);
    const f5 = await fokus();
    pruefe('FK3 Enter auf „Später“: Der Fokus liegt auf „Vorschläge prüfen (6)“', f5 === 'ed-pruefen' && (await page.zeile('ed-pruefen')) === V.KNOEPFE.pruefen(6), J({ f5 }));
  });

  // -----------------------------------------------------------------------
  // Teil 29: „Später“ trifft auch ein Tipp knapp daneben (iPhone SE)
  // -----------------------------------------------------------------------
  // Der Knopf ist klein (gut 20 Bildpunkte hoch). Ein unsichtbarer Rand
  // darüber (bis an die Oberkante der Leiste) und darunter zählt beim
  // Antippen mit – ohne die Zeile höher zu machen.
  await teil(29, '„Später“ trifft auch ein Tipp knapp darüber oder darunter (iPhone SE)', { ...devices['iPhone SE'] }, async (page) => {
    await oeffneGarten(page, [vorschlagGarten(handyVorschlaege())]);
    await page.tippe(PRUEFEN); await page.waitForTimeout(600);
    const treffer = await page.evaluate(() => {
      const k = document.getElementById('pk-spaeter').getBoundingClientRect();
      const leiste = document.getElementById('ed-toolbar').getBoundingClientRect();
      const x = k.left + k.width / 2;
      const wer = (y) => { const e = document.elementFromPoint(x, y); return e ? (e.closest('#pk-spaeter') ? 'pk-spaeter' : e.id || e.className) : null; };
      return { hoehe: Math.round(k.height), darueber: wer(k.top - 6), darunter: wer(k.bottom + 4), leisteOben: Math.round(leiste.top), knopfOben: Math.round(k.top) };
    });
    pruefe('ST1 iPhone SE: Ein Tipp 6 Bildpunkte über „Später“ und einer 4 Bildpunkte darunter treffen „Später“ (der Knopf selbst ist gut 20 Bildpunkte hoch)', treffer.darueber === 'pk-spaeter' && treffer.darunter === 'pk-spaeter', J(treffer));
    await page.touchscreen.tap(...(await page.evaluate(() => { const k = document.getElementById('pk-spaeter').getBoundingClientRect(); return [k.left + k.width / 2, k.top - 6]; })));
    await page.waitForTimeout(600);
    pruefe('ST2 … und der Tipp dorthin beendet die Prüfung wie „Später“', (await page.karte()) === null && (await page.hinweis()) === V.LEISTE.offen(6), await page.hinweis());
    const m = await misseHandy(page);
    pruefe('ST3 … dabei ragt nichts aus der Prüf-Karte heraus (der Rand reicht seitlich nicht über den Knopf)', !m.ueberlauf, J({ ueberlauf: m.ueberlauf }));
  });

  // =======================================================================
  // Teil 30: Hecken in echter Breite (Rückmeldung der Nutzerin vom
  // 25.12.2026) – Desktop
  // -----------------------------------------------------------------------
  // Ein Hecken-Vorschlag ist auf der Karte so breit zu sehen, wie er erkannt
  // wurde: ein durchscheinendes Band mit gestricheltem Rand. Nach „Stimmt“
  // ist die Hecke genauso breit im Plan; mit „Ändern“ lässt sich die Breite
  // am Griff neben ihr einstellen – auch das ist mit allem Ziehen ein
  // Schritt für „Rückgängig“.
  // =======================================================================
  await teil(30, 'Ein Hecken-Vorschlag ist so breit zu sehen, wie er erkannt wurde – auch nach „Stimmt“ und mit „Ändern“ (Desktop)', {}, async (page) => {
    const hecke = (id, rang, punkte, breite) => vor(id, rang, 0.8, ['innen'], { typ: 'hecke', art: 'linie', coords: punkte.map(lngLat), hoehe: 2.2, breite, herkunft: H });
    await oeffneGarten(page, [vorschlagGarten([hecke('v-mittel', 1, [[20, 14], [36, 14]], 1.5), hecke('v-breit', 2, [[6, 6], [30, 6]], 2.5), baumV('v-baum', 3, 32, 23, 2.5)])]);
    // Wie breit ist ein Band auf der Karte zu sehen (Bildpunkte)? Gemessen an
    // einem Bildschirmfoto quer über die waagerechte Hecke bei y – an 40
    // Stellen nebeneinander: Wo gerade ein Strich des Rands liegt, ist es
    // breiter, in den Lücken ist es das Band allein. Rückgabe: { schmal,
    // breit, anteil } – anteil: an wie vielen der Stellen ein Strich liegt.
    const band = async (x, y, meterBreit) => {
      const [px, py] = page.px(x, y); const m = page.pxJeMeter;
      const foto = (await page.screenshot()).toString('base64');
      return page.evaluate(async ({ b64, px, py, weit }) => {
        const bild = new Image(); bild.src = 'data:image/png;base64,' + b64; await bild.decode();
        const f = document.createElement('canvas'); f.width = bild.width; f.height = bild.height;
        const s = f.getContext('2d'); s.drawImage(bild, 0, 0);
        const hell = (u, v) => { const [r, g, b] = s.getImageData(Math.round(u), Math.round(v), 1, 1).data; return 0.299 * r + 0.587 * g + 0.114 * b; };
        const breiten = [];
        for (let i = 0; i < 40; i++) {
          const boden = hell(px + i, py - weit); const kern = hell(px + i, py); let summe = 0;
          for (let d = -weit; d <= weit; d++) summe += Math.min(1, Math.max(0, (boden - hell(px + i, py + d)) / (boden - kern)));
          breiten.push(summe);
        }
        const schmal = Math.min(...breiten); const breit = Math.max(...breiten);
        return { schmal: Math.round(schmal * 10) / 10, breit: Math.round(breit * 10) / 10, anteil: breiten.filter((w) => w > (schmal + breit) / 2).length / breiten.length };
      }, { b64: foto, px, py, weit: Math.round((meterBreit * m) / 2 + 5) });
    };
    const griff = () => page.evaluate(() => { const g = document.querySelector('.ed-breite'); if (!g || !g.getClientRects().length) return null; const r = g.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    const m = page.pxJeMeter;

    await page.tippe(PRUEFEN); await page.waitForTimeout(700);
    const b1 = await band(24, 14, 1.5); const b2 = await band(8, 6, 2.5);
    pruefe('HB1 Beide Hecken-Vorschläge sind so breit zu sehen, wie sie erkannt wurden (1,5 m und 2,5 m, im Bildschirmfoto gemessen) – der gezeigte und der andere', etwa(b1.schmal, 1.5 * m, 1.2) && etwa(b2.schmal, 2.5 * m, 1.2), J({ m: m.toFixed(2), b1, soll1: (1.5 * m).toFixed(1), b2, soll2: (2.5 * m).toFixed(1) }));
    pruefe('HB2 … mit gestricheltem Rand an beiden Längsseiten: Striche und Lücken wechseln sich ab (der gezeigte mit 3, der andere mit 2 Bildpunkten Strichstärke)', etwa(b1.breit - b1.schmal, 6, 1.6) && etwa(b2.breit - b2.schmal, 4, 1.6) && [b1, b2].every((b) => b.anteil > 0.3 && b.anteil < 0.85), J({ b1, b2 }));
    const schild = (await page.schilder()).find((s) => s.gezeigt); const [, my] = page.px(28, 14);
    pruefe('HB3 Das Schild „Vorschlag 1“ steht über dem Band, nicht darauf', schild.text === 'Vorschlag 1' && schild.u <= my - 0.75 * m, J({ schild, bandOben: Math.round(my - 0.75 * m) }));
    // Ein Tipp ganz am Rand des Bands zeigt den Vorschlag in der Prüf-Karte.
    const [ax, ay] = page.px(23, 6);
    await page.mouse.click(ax, ay - (1.25 * m - 2)); await page.waitForTimeout(500);
    pruefe('HB4 Ein Tipp auf den Rand des anderen Bands (gut 1 m neben seiner Mittellinie) zeigt ihn: „Vorschlag 2“', ((await page.karte()) || {}).nummer === 'Vorschlag 2', J(await page.karte()));

    // ---- Stimmt: genauso breit im Plan ----
    await antworte(page, STIMMT);
    const g1 = await page.garten(); const o1 = g1.objekte.find((o) => o.typ === 'hecke');
    const b3 = await band(8, 6, 2.5);
    pruefe('HB5 „Stimmt“: Die Hecke ist mit ihrer Breite im Plan (2,5 m) und genauso breit zu sehen – jetzt ohne gestrichelten Rand', !!o1 && o1.breite === 2.5 && etwa(b3.schmal, 2.5 * m, 1.2) && b3.breit - b3.schmal < 1, J({ breite: o1 && o1.breite, b3 }));
    const etikett = await page.evaluate(() => { const e = [...document.querySelectorAll('.masslabel--wert')].find((x) => x.textContent.startsWith('Hecke · ')); const r = e.getBoundingClientRect(); return { text: e.textContent, o: r.top, u: r.bottom }; });
    const [, hy] = page.px(18, 6);
    pruefe('HB6 … ihr Etikett („Hecke · 24 m“) steht neben dem Band, nicht darauf', etikett.text === 'Hecke · 24 m' && (etikett.u <= hy - 1.25 * m || etikett.o >= hy + 1.25 * m), J({ etikett, hy: Math.round(hy) }));

    // ---- Ändern: am Griff breiter ----
    const karte = await page.karte();
    if (karte.nummer !== 'Vorschlag 1') { const s = (await page.schilder()).find((x) => x.text === '1'); await page.mouse.click(s.x, s.y); await page.waitForTimeout(500); }
    await antworte(page, AENDERN);
    const g0 = await griff(); const h0 = await page.hinweis(); const [, by] = page.px(28, 14);
    await page.mouse.move(g0.x, g0.y); await page.mouse.down();
    await page.mouse.move(g0.x, g0.y + Math.sign(g0.y - by) * 24, { steps: 12 }); await page.mouse.up(); await page.waitForTimeout(500);
    const h1 = await page.hinweis();
    pruefe('HB7 „Ändern“ (Vorschlag 1): Der Griff für die Breite ist da, die Leiste sagt „1,5 m breit – …“; 24 Bildpunkte von der Hecke weg gezogen wird sie rund 1 m breiter', !!g0 && h0.startsWith('1,5 m breit – zum Ändern am Doppelpfeil ziehen.') && /^2,[4-7] m breit – /.test(h1), J({ h0, h1 }));
    await page.tippe('#ed-confirm'); await page.waitForTimeout(600);
    const g2 = await page.garten(); const o2 = g2.objekte.filter((o) => o.typ === 'hecke').find((o) => o.coords[0][0] === lngLat([20, 14])[0]);
    pruefe('HB8 … „Fertig“: übernommen mit der neuen Breite – die Antwort ist „geaendert“', !!o2 && o2.breite >= 2.4 && o2.breite <= 2.7 && g2.vorschlaege.erledigt.map((e) => e.antwort).join() === 'stimmt,geaendert' && o2.hoehe === 2.2, J({ breite: o2 && o2.breite, erledigt: g2.vorschlaege.erledigt.map((e) => e.antwort) }));
    await zurueck(page);
    const g3 = await page.garten(); const k3 = await page.karte();
    pruefe('HB9 EIN „Rückgängig“ nimmt „Ändern“ samt dem Zug zurück: Vorschlag 1 ist wieder offen – mit der erkannten Breite (1,5 m)', g3.objekte.filter((o) => o.typ === 'hecke').length === 1 && (g3.vorschlaege.offen.find((v) => v.id === 'v-mittel') || { objekt: {} }).objekt.breite === 1.5 && !!k3 && k3.nummer === 'Vorschlag 1', J(k3));
    await page.screenshot({ path: 'v30-hecken-breite.png' });
  });

  // =======================================================================
  // Teil 31: Das Handy bricht die Berührung an einem Griff ab (iPhone 13)
  // -----------------------------------------------------------------------
  // Der Griff blieb danach „am Finger“, und was auf das Loslassen wartete,
  // kam nie: Die Suche stand in der Leiste, ihre Vorschläge blieben weg.
  // =======================================================================
  await teil(31, 'Abgebrochene Berührung: Was wartet, kommt an die Reihe; „Ändern“ geht weiter (iPhone 13)', { ...devices['iPhone 13'] }, async (page) => {
    const cdp = await page.context().newCDPSession(page);
    const finger = (type, punkte = []) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: punkte.map(([x, y], i) => ({ x, y, id: i + 1 })) });
    const { dienst } = await sucheEinrichten(page);
    const haus = { id: 'haus', typ: 'haus', art: 'flaeche', coords: ring(4, 17, 15, 26), herkunft: { quelle: 'kataster', stand: '2024-10-15', kennung: 'DENWTEST0000HAUS', art: 'Wohngebäude' } };
    const beet = { id: 'beet', typ: 'beet', art: 'flaeche', coords: ring(2, 3, 9, 8) };
    await oeffneGarten(page, [suchGarten({ objekte: [haus, beet] })], 'Suchgarten');
    const beetVon = (g) => J(g.objekte.find((o) => o.id === 'beet').coords);

    // ---- Die Antwort des Höhenmodells kommt mitten im Zug ----
    dienst.schranke.zu();
    await ergaenze(page); await page.waitForTimeout(300);
    await page.tippeMeter(5.5, 5.5); await page.waitForTimeout(400);
    const [ex, ey] = page.px(9, 8);
    await finger('touchStart', [[ex, ey]]);
    for (let i = 1; i <= 6; i++) { await finger('touchMove', [[ex + i * 5, ey - 6]]); await page.waitForTimeout(30); }
    // (Solange ein Griff gezogen wird, nimmt er selbst keine Tipps an – daran
    // ist zu sehen, dass der Zug läuft.)
    await page.waitForFunction(() => [...document.querySelectorAll('.ed-griff')].some((e) => e.style.pointerEvents === 'none'), null, { timeout: 5000 });
    // Weiterziehen, bis die Vorschläge gerechnet sind (wie in Teil 15).
    const vorschlaege = achteAufsRechnen(page);
    dienst.schranke.auf();
    for (let i = 0; !vorschlaege.gerechnet && i < 300; i++) { await finger('touchMove', [[ex + 24 + (i % 12), ey - 6]]); await page.waitForTimeout(80); }
    await page.waitForTimeout(200);
    const waehrend = (await page.garten('g-suche')).vorschlaege || null;
    await finger('touchCancel'); await page.warteAufSuche().catch(() => {}); await page.waitForTimeout(400);
    const g1 = await page.garten('g-suche');
    const p1 = { gerechnet: vorschlaege.gerechnet, waehrend: waehrend && waehrend.offen.length, offen: g1.vorschlaege ? g1.vorschlaege.offen.length : 0, hinweis: await page.hinweis(), auswahl: (await page.griffe()).length };
    pruefe('BA1 Die Vorschläge der Suche kamen, während eine Ecke gezogen wurde; dann bricht das Handy die Berührung ab: Sie kommen gleich an die Reihe (6 offen), die Suche ist zu Ende – das Beet bleibt ausgewählt', p1.gerechnet && p1.waehrend === null && p1.offen === 6 && p1.hinweis === mitLuftbild(V.LEISTE.offen(6)) && p1.auswahl >= 4, J(p1));
    await zurueck(page); const z1 = await page.garten('g-suche');
    await zurueck(page); const z2 = await page.garten('g-suche');
    pruefe('BA2 … als eigener Schritt: Das erste „Rückgängig“ nimmt die Vorschläge zurück, das zweite den abgebrochenen Zug', !z1.vorschlaege && beetVon(z1) === beetVon(g1) && beetVon(z2) === J(beet.coords), J({ vorschlaege: !!z1.vorschlaege, zugBleibt: beetVon(z1) === beetVon(g1), wieVorher: beetVon(z2) === J(beet.coords) }));

    // ---- Abbruch, während „Ändern“ läuft ----
    await page.goto(URL_APP); await page.waitForTimeout(800);
    await page.evaluate((g) => localStorage.setItem('gruenriss:garten:' + g.id, JSON.stringify(g)), vorschlagGarten());
    await page.reload(); await page.waitForTimeout(1200);
    await page.tippe('.garten__oeffnen:has-text("Probegarten")'); await page.warteAufEditor(); await page.waitForTimeout(300);
    await page.tippe(PRUEFEN); await page.waitForTimeout(600);
    await antworte(page, UEBERSPRINGEN); // Vorschlag 2: ein Baum (Radius 3,5 m)
    await antworte(page, AENDERN);
    const rand = (await page.griffe()).find((g) => g.radius);
    await finger('touchStart', [[rand.x, rand.y]]);
    for (let i = 1; i <= 6; i++) { await finger('touchMove', [[rand.x + i * 3, rand.y]]); await page.waitForTimeout(20); }
    await finger('touchCancel'); await page.waitForTimeout(400);
    const baumVon = (g) => g.objekte.find((o) => o.typ === 'baum');
    const g3 = await page.garten(); const nachAbbruch = { griffe: (await page.griffe()).length, karte: await page.karte(), radius: baumVon(g3) && baumVon(g3).radius };
    // Der nächste Zug (über eine leere Stelle der Karte) bewegt nur die Karte.
    const schildVorher = (await page.griffe()).find((g) => g.verschieben);
    await finger('touchStart', [[120, 260]]);
    for (let i = 1; i <= 8; i++) { await finger('touchMove', [[120 + i * 5, 260 + i * 2]]); await page.waitForTimeout(20); }
    await finger('touchEnd'); await page.waitForTimeout(700);
    const g4 = await page.garten(); const karteMit = (await page.griffe()).find((g) => g.verschieben).x - schildVorher.x;
    pruefe('BA3 Abbruch am Rand-Griff, während „Ändern“ läuft: Der Baum behält die neue Größe (gespeichert), „Ändern“ läuft weiter – der nächste Zug bewegt nur die Karte', nachAbbruch.radius > 3.7 && nachAbbruch.griffe === 2 && nachAbbruch.karte === null && J(baumVon(g4)) === J(baumVon(g3)) && karteMit > 25, J({ ...nachAbbruch, danach: baumVon(g4), karteMit }));
    await page.tippe('#ed-confirm'); await page.waitForTimeout(600);
    const g5 = await page.garten(); const k5 = await page.karte();
    await zurueck(page); const g6 = await page.garten(); const k6 = await page.karte();
    pruefe('BA4 … „Fertig“ übernimmt ihn („Geändert übernommen · …“), EIN „Rückgängig“ nimmt „Ändern“ samt dem abgebrochenen Zug zurück', g5.vorschlaege.erledigt.map((e) => e.antwort).join() === 'geaendert' && !!k5 && k5.status === 'Geändert übernommen · Vorschlag 2 von 7' && !baumVon(g6) && g6.vorschlaege.offen.length === 7 && !!k6 && k6.nummer === 'Vorschlag 2', J({ k5: k5 && k5.status, k6: k6 && k6.nummer }));
  });

  // =======================================================================
  // Teil 32: Eine Lücke im Höhenbild genau auf dem Grundstück (Desktop)
  // -----------------------------------------------------------------------
  // Ringsum hat das Bild Höhen, für den Garten keine einzige. Die Suche sagte
  // schon „nicht erreichbar“ – die Ablage der Sitzung hielt das Bild aber für
  // vollständig, und jeder weitere Versuch bekam es wieder (bis
  // „Schließen“). Beide richten sich jetzt nach derselben Regel (warumLeer).
  // =======================================================================
  await teil(32, 'Suche: Lücke im Höhenbild genau auf dem Grundstück – der nächste Versuch fragt neu (Desktop)', {}, async (page) => {
    const { dienst } = await sucheEinrichten(page, { hoehen: 'luecke' });
    const haus = { id: 'haus', typ: 'haus', art: 'flaeche', coords: ring(4, 17, 15, 26), herkunft: { quelle: 'kataster', stand: '2024-10-15', kennung: 'DENWTEST0000HAUS', art: 'Wohngebäude' } };
    await oeffneGarten(page, [suchGarten({ objekte: [haus] })], 'Suchgarten');
    await ergaenze(page); await page.warteAufSuche(); await page.waitForTimeout(400);
    const g1 = await page.garten('g-suche');
    const p1 = { hinweis: await page.hinweis(), vorschlaege: 'vorschlaege' in g1, karte: await page.karte(), bilder: dienst.zahl('karte-fein') };
    pruefe('HG1 „Automatisch ergänzen“, das Höhenbild hat genau auf dem Grundstück eine Lücke: „Das Höhenmodell ist gerade nicht erreichbar – bitte später noch einmal.“ – keine Vorschläge', p1.hinweis === V.LEISTE.hoehenNichtErreichbarErgaenzen && !p1.vorschlaege && p1.karte === null && p1.bilder === 1, J(p1));
    dienst.modus = 'fein';
    await ergaenze(page); await page.warteAufSuche(); await page.waitForTimeout(500);
    const g2 = await page.garten('g-suche'); const k2 = await page.karte();
    const p2 = { offen: ((g2.vorschlaege || {}).offen || []).length, karte: k2 && k2.status, bilder: dienst.zahl('karte-fein') - p1.bilder };
    pruefe('HG2 … liefert der Dienst die Höhen später, bringt „Automatisch ergänzen“ im selben Editor die 6 Vorschläge: Er wird neu gefragt', p2.offen === 6 && !!k2 && k2.status === V.status('start', { gesamt: 6 }) && p2.bilder === 1, J(p2));
    // Das vollständige Bild ist jetzt gemerkt: Ein drittes Mal fragt nicht mehr.
    if (k2) await antworte(page, SPAETER);
    await ergaenze(page); await page.warteAufSuche(); await page.waitForTimeout(400);
    pruefe('HG3 … das vollständige Bild merkt sich die Sitzung: Ein weiteres „Automatisch ergänzen“ holt es nicht noch einmal', dienst.zahl('karte-fein') === p1.bilder + p2.bilder, `${dienst.zahl('karte-fein')} Bilder`);
  });

  // =======================================================================
  // Teile 33 und 34: Zweimal schnell auf eine Antwort
  // -----------------------------------------------------------------------
  // Nach einer Antwort zeigt die Karte schon den nächsten Vorschlag, und meist
  // liegt derselbe Knopf wieder unter der Maus oder dem Finger: Der zweite
  // Klick beantwortete einen Vorschlag, den noch niemand gesehen hat. Dass
  // dort wirklich wieder ein Knopf liegt, prüft der Test mit („dort“). Rückt
  // die Karte nämlich nach der Antwort – die Reihe „Alle n übernehmen“
  // verschwindet –, geht der zweite Klick ins Leere, und die Prüfung merkte
  // nicht, wenn der Schutz fehlt. (Genau so war es früher: Geprüft wurde nur
  // „Stimmt“ auf den letzten Vorschlag der Runde 1.)
  // =======================================================================
  for (const [nr, geraet, optionen, zweimal] of [
    [33, 'Doppelklick am Desktop', {}, doppelklick],
    [34, 'Doppeltipp am iPhone 13', { ...devices['iPhone 13'] }, doppeltipp],
  ]) {
    await teil(nr, `Zweimal schnell auf „Stimmt“, „Gibt es nicht“ oder „Alle 3 übernehmen“ zählt einmal (${geraet})`, optionen, async (page) => {
      await oeffneGarten(page, [vorschlagGarten(DREIZEHN())]);
      await page.tippe(PRUEFEN); await page.waitForTimeout(600);
      const zweimalAuf = async (knopf) => {
        const ort = await page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, knopf);
        await zweimal(page, ort); await page.waitForTimeout(700);
        const dort = await page.evaluate(([x, y]) => { const k = document.elementFromPoint(x, y).closest('button'); return k ? k.id : null; }, ort);
        return { antworten: (await page.garten()).vorschlaege.erledigt.map((e) => e.antwort).join(), zeigt: ((await page.karte()) || {}).nummer, dort };
      };
      const stimmt = await zweimalAuf(STIMMT);
      pruefe(`PK8 ${geraet} auf „Stimmt“ (Vorschlag 1): Nur er ist beantwortet, die Karte zeigt Vorschlag 2 – obwohl an derselben Stelle wieder „Stimmt“ liegt`, J(stimmt) === J({ antworten: 'stimmt', zeigt: 'Vorschlag 2', dort: 'pk-stimmt' }), J(stimmt));
      await zurueck(page); await page.waitForTimeout(400);
      const nicht = await zweimalAuf(GIBT_ES_NICHT);
      pruefe(`PK8 … auf „Gibt es nicht“ (wieder Vorschlag 1): Nur er ist verworfen, obwohl dort wieder „Gibt es nicht“ liegt`, J(nicht) === J({ antworten: 'gibt-es-nicht', zeigt: 'Vorschlag 2', dort: 'pk-gibt-es-nicht' }), J(nicht));
      await zurueck(page); await page.waitForTimeout(400);
      const alle = await zweimalAuf(ALLE);
      pruefe(`PK8 … auf „Alle 3 übernehmen“: genau die drei der Runde 1 – die Karte bleibt bei Vorschlag 4, obwohl dort jetzt „Überspringen“ liegt`, J(alle) === J({ antworten: 'stimmt,stimmt,stimmt', zeigt: 'Vorschlag 4', dort: 'pk-ueberspringen' }), J(alle));
    });
  }

  const bad = ergebnisse.filter((e) => !e.ok);
  console.log(`\nERGEBNIS: ${ergebnisse.length - bad.length} von ${ergebnisse.length} Prüfungen bestanden` + (bad.length ? ' – FEHLER: ' + bad.map((b) => b.name).join(' ; ') : ''));
  await browser.close();
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error('SKRIPTFEHLER', e); process.exit(1); });
