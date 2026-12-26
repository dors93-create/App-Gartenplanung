// =========================================================================
// Browser-Test „Rasen und Wege“ (Fahrplan-Schritt 4, Teil B – Desktop und
// iPhone SE)
// -------------------------------------------------------------------------
// Nach „Automatisch erfassen“ und „Automatisch ergänzen“ sucht Grünriss im
// aktuellen Luftbild auch Rasen, Terrassen, Wege, Stellplätze und Pools
// (Teil B) – nach den Bäumen, Hecken und Gartenhäusern aus dem Höhenmodell
// (Teil A). Geprüft wird hier, wie Teil B in die Prüfung kommt (Einbau C8):
//
//   AB  Der ganze Ablauf A → B: Teil B wird im Hintergrund gerechnet (ein
//       Web Worker) und wartet, solange Teil A geprüft wird – erst danach
//       kommt er in den Garten; dann zeigt die Prüf-Karte Teil B (genau die
//       Vorschläge von ERWARTET.sommer des Luftbild-Nachbaus): Runde 1 die
//       sicheren Rasen-Stücke mit „Alle 7 übernehmen“ (jedes ein eigenes
//       Objekt), dann einzeln Pool, Stellplatz, Weg, Terrassen; „Später“;
//       Leiste, „Vorschläge prüfen (n)“ und Flächenbilanz zählen Teil B
//       mit; Neuladen; „Automatisch ergänzen“ danach: nichts Neues.
//   RU  Teil B kommt an, während Teil A schon beantwortet wird; „Rückgängig“
//       je Teil: erst die Antworten auf Teil B, dann sein Eintreffen (EIN
//       Schritt), dann die Antworten auf Teil A; „Wiederholen“.
//   WI  Winterbild: Teil A mit dem Sommerbild (von selbst), Teil B auf dem
//       aktuellen Luftbild – auch wenn das Sommerbild von Hand an war –,
//       jeder Rasen einzeln, „Rasen und Wege: 13 Vorschläge …“.
//   FS  Winterbild, das Flugdatum kommt spät (der Dienst antwortet langsam),
//       Teil A leer: Teil B beginnt von selbst – ohne Sommerbild, auch als
//       das Datum („ohne Laub“) ankommt.
//   OI  Ohne Infrarot: jeder Rasen einzeln, am Ende der Hinweis der Leiste.
//   DA  Luftbild-Dienst aus: Teil A läuft normal, am Ende „Das Luftbild ist
//       gerade nicht abrufbar – …“; nichts von Teil B im Garten.
//   ZG  Ein Grundstück zu groß für das Luftbild (70 m × 70 m): kein Bild
//       angefragt, der Hinweis aus flaechenvorschlaege.js.
//   HG  Die Rechnung im Worker hält die Seite nicht auf: längste Pause des
//       Hauptthreads mit 4-fach gedrosseltem Prozessor (eine absichtliche
//       Pause zeigt, dass die Messung nicht blind ist; wie lange es ohne
//       Worker in Häppchen dauert, steht nur zum Vergleich da); „Schließen“
//       während der Rechnung beendet den Worker – ohne Seitenfehler, nichts
//       gespeichert.
//   MG  „Meine Gärten“ zählt die offenen Vorschläge beider Teile; „Prüfen“
//       auf dem Blatt „Plan ansehen“ beginnt die Prüfung von Teil B.
//   SE  Am iPhone SE: der Ablauf mit dem Finger; die Statuszeile von Teil B
//       in einer Zeile (die kurze Form, wenn die normale nicht passt); die
//       Prüf-Karte passt, die Leiste danach verdeckt das Grundstück nicht.
//   BK  Was schon eingezeichnet ist, wird nicht noch einmal erkannt (C12):
//       Im Plan stehen Haus, Terrasse und ein Beet aus kahler Erde – im
//       Winterbild sieht es aus wie Pflaster, und der Stellplatz stößt daran.
//       „Automatisch ergänzen“: nichts davon noch einmal, nichts Befestigtes
//       und kein Rasen im Beet – mit Web Worker wie ohne (Häppchen).
//   LS  Die Leiste, solange Rasen und Wege noch gesucht werden (Funde der
//       Abnahme): Endet Teil A, sagt sie „Alle Vorschläge geprüft: … Suche
//       Rasen und Wege …“ (Teil 20); „Nichts Neues gefunden …“ steht nie
//       davor (Teil 21); ohne Infrarot stimmt ihr Satz auch, wenn alles
//       geprüft ist (Teil 23).
//   UE  Übergang von Teil A zu Teil B am Handy: Der nächste Tipp an derselben
//       Stelle trifft nicht gleich „Alle 7 übernehmen“ (Teil 22).
//   HB  Eine breite Hecke an der Grenze (Hecken in echter Breite, Teil 24):
//       Rasen und Wege kommen wie sonst, der Rechnung geht ihre wirkliche
//       Breite mit, und in der Flächenbilanz zählt sie neben dem
//       übernommenen Rasen nur einmal als Grün.
//
// Dazu die Funde der Abnahme von Schritt 4 (Teile 15 bis 19):
//   NL  Die Seite wird neu geladen, während Teil A geprüft wird und Teil B
//       fertig wartet (auch mit gewähltem Zauberstab): Seine Vorschläge
//       sind danach offen. Bringt Teil B nichts Neues, wird dafür nichts
//       gespeichert.
//   GR  Über die Grenze A/B zurück und die letzte Frage neu beantwortet:
//       Teil B kommt von selbst wieder; der Satz der Leiste nach dem ersten
//       „Rückgängig“; nach „Später“ bleibt er zurückgenommen; „Plan
//       ansehen“ zählt derweil wie der Editor.
//   HA  Halbe Antwort (kein Infrarotbild): Das nächste „Automatisch
//       ergänzen“ fragt neu, danach nicht mehr.
//   HZ  „Restfläche als Rasen“ und von Hand Gezeichnetes machen Vorschläge
//       von Teil B überflüssig; „Rückgängig“ bringt sie wieder.
//   NA  Neuladen mitten in „Ändern“ in Teil B.
//   NB  Neuladen mitten in „Ändern“, während die Suche gerade etwas gefunden
//       hat (Teil B, oder eine neue Suche auch Teil A): Diese Vorschläge
//       sind danach offen, die Antwort geht mit (Teil 29; dasselbe mit einer
//       Vorschau des Zauberstabs: ZV im Test „zauberstab-bedienung“).
//   VO  Was Vorlese-Programme von Suche und Prüfung hören (Teil 30): jeden
//       Stand der Suche und das Ende der Prüfung (auch „Später“) einmal aus
//       #ed-ansage; solange die Prüf-Karte offen ist, spricht nur ihre
//       Statuszeile. Scheitert eine zweite Suche wie die erste, ist auch das
//       zu hören. (Die übrigen Meldungen der Leiste: Test „zeichnen“, Teile
//       82 bis 84.)
//
// Und die Funde der Endprüfung (Teile 25 bis 28):
//   UZ  „Rückgängig“ gleich nach dem Eintreffen von Teil A, während Teil B
//       wartet: Editor, Blatt und Speicher zählen dasselbe; „Wiederholen“
//       bringt Teil A wieder; „Vorschläge prüfen (12)“.
//   EP  Am kleinsten Handy (320 × 568): Hat der Nachbarbaum die Karte
//       verschoben, steht das Grundstück zu Beginn von Teil B wieder wie
//       nach dem Öffnen – außer man hat die Karte selbst verschoben.
//
// Alles ohne Netz: Luftbild (tests/luftbild-nachbau.cjs), Höhenmodell
// (tests/hoehen-nachbau.cjs) und Kataster (das Haus der Szene aus
// katasterGml im Höhen-Nachbau) sind nachgestellt; Adresssuche gesperrt.
// Das Grundstück (40 m × 30 m) ist das der Tests „zeichnen“ und
// „vorschlaege“.
// Aufruf: node tests/rasenwege.test.cjs http://127.0.0.1:5173/ (siehe
// browser.cjs) – nur einzelne Teile: … http://127.0.0.1:5173/ 1,3
// =========================================================================
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
// Zeitgrenzen, die auch auf einem ausgelasteten Rechner stimmen
const { besterVersuch, neueSchranke } = require('./geduld.cjs');
const AUSGABE = path.join(__dirname, 'ausgabe');
fs.mkdirSync(AUSGABE, { recursive: true });
process.chdir(AUSGABE);
const URL_APP = process.argv[2] || 'http://127.0.0.1:5173/';
const NUR = (process.argv[3] || '').split(',').map(Number).filter(Boolean);
const ergebnisse = [];
const pruefe = (name, ok, detail = '') => { ergebnisse.push({ name, ok: !!ok }); console.log((ok ? 'OK    ' : 'FEHLER') + ' ' + name + (detail ? '  -> ' + detail : '')); };
const kopie = (x) => JSON.parse(JSON.stringify(x));
const J = (x) => JSON.stringify(x);

const LN = require('./luftbild-nachbau.cjs');
const HN = require('./hoehen-nachbau.cjs');

// -------------------------------------------------------------------------
// Das erfundene Grundstück
// -------------------------------------------------------------------------
const { OST0, NORD0, BREITE, TIEFE } = HN;
const FLURSTUECK = { id: 'TEST-0001', info: 'Flurstück 1, Flur 1, Gemarkung Probe', lage: 'Probeweg 1', amtlicheFlaeche: 1203, ring25832: [[OST0, NORD0], [OST0 + BREITE, NORD0], [OST0 + BREITE, NORD0 + TIEFE], [OST0, NORD0 + TIEFE], [OST0, NORD0]] };
// Ein Grundstück, zu groß für das Luftbild (Ausschnitt samt Rand über
// 400.000 Bildpunkte), aber nicht für die Höhen.
const GROSS = { ...FLURSTUECK, id: 'TEST-0070', lage: 'Probeweg 70', amtlicheFlaeche: 4900, ring25832: [[OST0, NORD0 - 40], [OST0 + 70, NORD0 - 40], [OST0 + 70, NORD0 + 30], [OST0, NORD0 + 30], [OST0, NORD0 - 40]] };
const proj4Modul = require('proj4');
const proj4 = proj4Modul.default || proj4Modul;
proj4.defs('EPSG:25832', '+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');
const lngLat = ([x, y]) => proj4('EPSG:25832', 'EPSG:4326', [OST0 + x, NORD0 + y]);
const ring = (x0, y0, x1, y1) => [lngLat([x0, y0]), lngLat([x1, y0]), lngLat([x1, y1]), lngLat([x0, y1]), lngLat([x0, y0])];
const h = HN.SZENE.haus;
// Das Haus der Szene, so wie „Automatisch erfassen“ es aus dem Kataster
// übernimmt.
const HAUS = { id: 'haus', typ: 'haus', art: 'flaeche', coords: ring(h.x0, h.y0, h.x0 + h.breite, h.y0 + h.tiefe), herkunft: { quelle: 'kataster', stand: '2024-10-15', kennung: 'DENWTEST0000HAUS', art: 'Wohngebäude' } };
// Ein leerer Garten auf dem Grundstück – noch nie wurde in ihm gesucht.
const suchGarten = (mehr = {}) => ({ format: 'gruenriss-garten', version: 6, id: 'g-suche', name: 'Suchgarten', geaendert: 1765000000000, flurstuecke: [kopie(FLURSTUECK)], objekte: [], ...mehr });
// Ein Garten mit dem Haus, in dem alle Funde von Teil A (Höhenmodell, siehe
// ERWARTET.fein im Höhen-Nachbau) schon beantwortet sind – „Automatisch
// ergänzen“ findet dort für Teil A nichts mehr (Teil A ist „leer“).
const ohneTeilA = (mehr = {}) => suchGarten({
  id: 'g-ohne-a', name: 'Garten ohne Teil A', objekte: [kopie(HAUS)],
  vorschlaege: { stand: '2024-06-29', genau: 'fein', offen: [], erledigt: HN.ERWARTET.fein.map((e) => ({ typ: e.typ, ort: lngLat(HN.wo(e.teil)), antwort: 'gibt-es-nicht', stand: '2024-06-29' })) },
  ...mehr,
});
// Drei Vorschläge für Rasen und Wege (Teil B), wie ordne sie liefert – für
// „Meine Gärten“ und die Planansicht.
const LB = { quelle: 'luftbild', stand: '2025-06-18' };
const vb = (id, rang, typ, rr, sicherheit, merkmale = []) => ({ id, rang, quelle: 'luftbild', sicherheit, merkmale, ort: lngLat([(rr[0] + rr[2]) / 2, (rr[1] + rr[3]) / 2]), objekt: { typ, art: 'flaeche', coords: ring(...rr), herkunft: LB } });
const DREI_B = () => [vb('vb-r1', 1, 'rasen', [2, 2, 12, 12], 0.9), vb('vb-r2', 2, 'rasen', [20, 2, 30, 12], 0.9), vb('vb-t', 3, 'terrasse', [30, 20, 36, 24], 0.8, ['am-haus'])];

// (C12) Wie viele m² dieser Vorschläge liegen in einem Umriss (örtliche
// Meter)? Gezählt auf einem Gitter von 0,1 m.
const oertlich = (p) => { const [o, n] = proj4('EPSG:4326', 'EPSG:25832', p); return [o - OST0, n - NORD0]; };
const imRing = ([x, y], r) => {
  let drin = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, ay] = r[i], [bx, by] = r[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) drin = !drin;
  }
  return drin;
};
function m2Im(umriss, vorschlaege) {
  const ringe = vorschlaege.map((v) => v.objekt.coords.map(oertlich));
  const xs = umriss.map((p) => p[0]), ys = umriss.map((p) => p[1]);
  let punkte = 0;
  for (let x = Math.min(...xs) + 0.05; x < Math.max(...xs); x += 0.1) {
    for (let y = Math.min(...ys) + 0.05; y < Math.max(...ys); y += 0.1) {
      if (imRing([x, y], umriss)) punkte += ringe.filter((r) => imRing([x, y], r)).length;
    }
  }
  return Math.round(punkte * 0.01 * 10) / 10;
}
// Sind zwei „bekannt“ (vier Listen von Ringen in UTM) gleich – auf 1 mm?
const gleichBekannt = (a, b) => {
  const namen = ['rasen', 'befestigt', 'pool', 'beete'];
  if (!a || !b || J(Object.keys(a).sort()) !== J([...namen].sort())) return false;
  return namen.every((n) => a[n].length === b[n].length && a[n].every((r, i) => r.length === b[n][i].length && r.every((p, k) => Math.hypot(p[0] - b[n][i][k][0], p[1] - b[n][i][k][1]) < 0.001)));
};

// Ist zweimal dasselbe Gehölz gemeint (Linien mit Breite, Kreise mit Radius,
// in UTM) – auf 1 cm, die Reihenfolge ist egal?
const gleichGehoelz = (a, b) => {
  const zahlen = (g) => [...g.linien.map((l) => [l.breite, ...l.punkte.flat()]), ...g.kreise.map((k) => [k.radius, ...k.mitte])].map((z) => z.map((v) => v.toFixed(2)).join(' ')).sort();
  return !!a && !!b && a.linien.length === b.linien.length && a.kreise.length === b.kreise.length && J(zahlen(a)) === J(zahlen(b));
};

// Nachgestellte Antworten des Archivs (das Sommerbild) und einfarbige
// Kacheln: Rot das aktuelle Luftbild, Blau das Sommerbild (wie in den Tests
// „zeichnen“ und „vorschlaege“).
const ARCHIV_INFO = (daten) =>
  '<?xml version="1.0" encoding="UTF-8"?><msGMLOutput xmlns:gml="http://www.opengis.net/gml"><nw_hist_dop_info_layer><gml:name>Metadaten Historische DOP</gml:name>' +
  daten.map((d) => `<nw_hist_dop_info_feature><Bildflugdatum>${d}</Bildflugdatum><Bodenauflösung Originalbild [m/Pixel]>0.1</Bodenauflösung Originalbild [m/Pixel]><Download der Originalkachel>hist_dop_${d.slice(0, 4)}/epsg_25832/dop10rgbi.jp2</Download der Originalkachel></nw_hist_dop_info_feature>`).join('') +
  '</nw_hist_dop_info_layer></msGMLOutput>';
const KACHEL_AKTUELL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGM4YWMDAAMQAUEiFmcFAAAAAElFTkSuQmCC', 'base64');
const KACHEL_ARCHIV = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGOwsTkBAAH4AUE+E+0vAAAAAElFTkSuQmCC', 'base64');

const harmlos = (text) => /Failed to load resource|net::ERR_/.test(text) || (/Failed to fetch/.test(text) && /maplibre/.test(text));
const ueberlappt = (a, b) => !!a && !!b && a.l < b.r && b.l < a.r && a.o < b.u && b.o < a.u;

// -------------------------------------------------------------------------
// Eine frische Seite – mit dem Protokoll der Web Worker und der langen
// Aufgaben des Hauptthreads (für Teil HG)
// -------------------------------------------------------------------------
async function neueSeite(browser, optionen = {}, { ohneWorker = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...optionen });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  page.fehler = [];
  page.erlaubt = [];
  page.on('pageerror', (e) => page.fehler.push('Seitenfehler: ' + e.message));
  page.on('console', (m) => {
    const t = m.text();
    if (m.type() === 'error' && !harmlos(t) && !page.erlaubt.some((re) => re.test(t))) page.fehler.push('Konsole: ' + t.split('\n')[0].slice(0, 200));
  });
  page.on('dialog', async (d) => { page.fehler.push(`Unerwartetes Browser-Fenster (${d.type()}): ${d.message()}`); try { await d.dismiss(); } catch (e) { /* zu */ } });
  // Jeder Web Worker für Rasen und Wege: wann er angelegt wurde, wann seine
  // erste Antwort kam und ob er beendet wurde. Dazu die langen Aufgaben des
  // Hauptthreads (über 50 ms, „longtask“) und ein Zähler der gezeichneten
  // Bilder (requestAnimationFrame) – so lässt sich messen, ob die Seite
  // während der Rechnung bedienbar bleibt.
  await page.addInitScript((ohne) => {
    window.__arbeiter = [];
    window.__lange = [];
    window.__bilder = [];
    try {
      new PerformanceObserver((liste) => { for (const e of liste.getEntries()) window.__lange.push({ start: e.startTime, dauer: e.duration }); }).observe({ type: 'longtask', buffered: true });
    } catch (e) { /* nicht unterstützt */ }
    const bild = (t) => { window.__bilder.push(t); requestAnimationFrame(bild); };
    requestAnimationFrame(bild);
    const Echt = window.Worker;
    if (!Echt) return;
    window.Worker = class extends Echt {
      constructor(url, opt) {
        // (Nur der Worker für Rasen und Wege – die Karte, MapLibre, hat
        // eigene Worker; die bleiben, wie sie sind.) „ohne“: Dieser Worker
        // startet nicht – wie in einem Browser, der keine Module im Worker
        // kann (dann rechnet die App in Häppchen).
        const fuerRasenUndWege = /rasenwege-worker/.test(String(url));
        if (fuerRasenUndWege && ohne) throw new Error('Test: kein Worker für Rasen und Wege');
        super(url, opt);
        if (!fuerRasenUndWege) return;
        const info = { url: String(url), typ: opt && opt.type, start: performance.now(), antwort: null, beendet: false, versandMs: null };
        window.__arbeiter.push(info);
        // (antwortZeit: wann die Antwort ankam – der Zeitstempel des
        // Ereignisses, noch bevor die Seite sie verarbeitet.)
        this.addEventListener('message', (e) => { if (info.antwort === null) { info.antwort = performance.now(); info.antwortZeit = e.timeStamp; } });
        const beende = this.terminate.bind(this);
        this.terminate = () => { info.beendet = true; beende(); };
        // Wie lange das Kopieren der Eingabe (Luftbild, Höhen …) beim
        // Versand auf der Seite dauert.
        const sende = this.postMessage.bind(this);
        this.postMessage = (daten) => { const t = performance.now(); sende(daten); info.versandMs = performance.now() - t; if (daten.eingabe && daten.eingabe.bekannt) info.bekannt = daten.eingabe.bekannt; if (daten.eingabe && daten.eingabe.gehoelz) info.gehoelz = daten.eingabe.gehoelz; };
      }
    };
  }, ohneWorker);
  page.netz = { kataster: 0 };
  // Alles auf www.wms.nrw.de: die Kacheln einfarbig, das Archiv nachgestellt
  // (das Sommerbild aus 2024); der Rest bricht ab. (Den Luftbild-Dienst und
  // das Höhenmodell hängen die Nachbauten danach ein – bei Playwright gilt
  // die zuletzt angelegte passende Regel.)
  page.archiv = { info: 0, kacheln: 0 };
  await page.route('**/www.wms.nrw.de/**', async (r) => {
    const u = new URL(r.request().url());
    const anfrage = u.searchParams.get('REQUEST');
    const fertig = (antwort) => r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, ...antwort }).catch(() => {});
    if (anfrage === 'GetFeatureInfo' && u.searchParams.get('QUERY_LAYERS') === 'nw_hist_dop_info') { page.archiv.info++; return fertig({ contentType: 'application/vnd.ogc.gml; charset=UTF-8', body: ARCHIV_INFO(['2024-06-25', '2022-02-28']) }); }
    if (anfrage === 'GetMap') {
      const archiv = (u.searchParams.get('LAYERS') || '').startsWith('nw_hist_dop_');
      if (archiv) page.archiv.kacheln++;
      return fertig({ contentType: 'image/png', body: archiv ? KACHEL_ARCHIV : KACHEL_AKTUELL });
    }
    return r.abort().catch(() => {});
  });
  await page.route('**/www.wfs.nrw.de/**', (r) => { page.netz.kataster++; r.abort().catch(() => {}); });
  await page.route('**/nominatim.openstreetmap.org/**', (r) => r.fulfill({ contentType: 'application/json', body: '[]' }));
  const handy = !!optionen.hasTouch;
  page.handy = handy;
  page.tippe = (sel) => (handy ? page.tap(sel) : page.click(sel));
  page.text = (sel) => page.evaluate((s) => (document.querySelector(s) || {}).textContent || '', sel);
  page.sichtbar = (sel) => page.evaluate((s) => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0; }, sel);
  page.hinweis = () => page.text('#ed-hint');
  // Bis der Hinweis der Leiste so endet.
  page.warteAufHinweis = (ende, ms = 20000) => page.waitForFunction((t) => document.getElementById('ed-hint').textContent.endsWith(t), ende, { timeout: ms });
  page.zeile = (id) => page.evaluate((i) => { const e = document.getElementById(i); return e && !e.hidden && e.getClientRects().length ? e.textContent : ''; }, id);
  page.garten = (id = 'g-suche') => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), 'gruenriss:garten:' + id);
  page.roh = (id = 'g-suche') => page.evaluate((k) => localStorage.getItem(k), 'gruenriss:garten:' + id);
  page.karte = () => page.evaluate(() => {
    const k = document.getElementById('ed-pruefkarte');
    if (!k || !k.getClientRects().length) return null;
    const t = (id) => document.getElementById(id).textContent;
    const knopf = (id) => { const e = document.getElementById(id); return e.getClientRects().length ? e.textContent : null; };
    return { nummer: t('pk-nummer'), typ: t('pk-typ'), titel: t('pk-typ') + t('pk-rest'), stand: t('pk-stand'), begruendung: t('pk-begruendung'), status: t('pk-status'), alle: knopf('pk-alle'), ueberspringen: knopf('pk-ueberspringen') };
  });
  page.schilder = () => page.evaluate(() => [...document.querySelectorAll('.vorschlag-nr')].filter((e) => e.getClientRects().length).map((e) => e.textContent));
  page.warteAufEditor = async () => { await page.waitForFunction(() => !document.getElementById('ed-toolbar').hidden); await page.waitForTimeout(700); };
  // Läuft keine Suche mehr? (Solange sie läuft – auch für Rasen und Wege –,
  // sind „Automatisch erfassen“ und „Automatisch ergänzen“ gesperrt.)
  page.warteAufSuche = (ms = 20000) => page.waitForFunction(() => !document.getElementById('ed-auto').disabled && !document.getElementById('ed-ergaenzen').disabled, null, { timeout: ms });
  page.warteAufKarte = (muster, ms = 20000) => page.waitForFunction((m) => { const k = document.getElementById('ed-pruefkarte'); return !!k && k.getClientRects().length > 0 && new RegExp(m).test(document.getElementById('pk-status').textContent + ' ' + document.getElementById('pk-nummer').textContent + ' ' + document.getElementById('pk-typ').textContent); }, muster.source, { timeout: ms });
  // Ist Teil B im Hintergrund gerechnet (die erste Antwort eines Workers)?
  page.warteAufWorker = (ms = 25000) => page.waitForFunction(() => window.__arbeiter.some((a) => a.antwort !== null), null, { timeout: ms });
  page.arbeiter = () => page.evaluate(() => window.__arbeiter.map(({ bekannt, gehoelz, ...a }) => a));
  // Was der letzten Rechnung für Rasen und Wege im Worker als „schon
  // eingezeichnet“ mitgegeben wurde (C12: „bekannt“, vier Listen von Ringen
  // in UTM – siehe BK); null, wenn nichts.
  page.bekannt = () => page.evaluate(() => { const mit = window.__arbeiter.filter((a) => a.bekannt); return mit.length ? mit[mit.length - 1].bekannt : null; });
  // … und welches Gehölz (Hecken, Zäune, Bäume in UTM – sie gelten nicht als
  // abgestelltes Auto); null, wenn keines.
  page.gehoelz = () => page.evaluate(() => { const mit = window.__arbeiter.filter((a) => a.gehoelz); return mit.length ? mit[mit.length - 1].gehoelz : null; });
  page.verlauf = () => page.evaluate(() => ['ed-zurueck', 'ed-vor'].map((id) => { const e = document.getElementById(id); return e.getClientRects().length && !e.disabled ? 'an' : 'aus'; }).join('/'));
  return page;
}

// Die Dienste einhängen: der Luftbild-Nachbau, der Höhen-Nachbau und das
// Kataster (das Haus der Szene). Rückgabe: { luft, hoehen } – die Dienste
// (jederzeit umstellbar: luft.modus, hoehen.modus; mit luft.schranke,
// hoehen.schranke und page.kat.schranke hält der Test ihre Antworten zurück,
// siehe geduld.cjs).
// streifen: der Pflanzstreifen aus kahler Erde im Luftbild (LN.STREIFEN).
async function einrichten(page, { luftbild = 'sommer', hoehen = 'fein', streifen = false } = {}) {
  const luft = LN.luftbildNachbau({ modus: luftbild, streifen });
  await luft.anbinden(page);
  const hoe = HN.hoehenNachbau({ modus: hoehen });
  await hoe.anbinden(page);
  page.kat = { antwort: () => HN.katasterGml(), schranke: neueSchranke() };
  await page.route('**/www.wfs.nrw.de/**', async (r) => {
    page.netz.kataster++;
    await page.kat.schranke.offen();
    await r.fulfill({ status: 200, contentType: 'text/xml', body: page.kat.antwort() }).catch(() => {});
  });
  return { luft, hoehen: hoe };
}

async function saeen(page, gaerten) {
  await page.addInitScript((liste) => {
    if (localStorage.getItem('test:gesaet')) return;
    localStorage.setItem('test:gesaet', '1');
    for (const g of liste) localStorage.setItem('gruenriss:garten:' + g.id, JSON.stringify(g));
  }, gaerten);
}
async function oeffneAusListe(page, name) {
  if (!(await page.sichtbar('.garten__oeffnen'))) { await page.tippe('#gaerten-knopf'); await page.waitForTimeout(300); }
  await page.tippe(`.garten__oeffnen:has-text("${name}")`); await page.warteAufEditor(); await page.waitForTimeout(300);
}
async function oeffneGarten(page, gaerten, name) {
  await saeen(page, gaerten);
  await page.goto(URL_APP); await page.waitForTimeout(1200);
  await oeffneAusListe(page, name);
}
async function antworte(page, knopf) { await page.tippe(knopf); await page.waitForTimeout(550); }
const STIMMT = '#pk-stimmt', AENDERN = '#pk-aendern', GIBT_ES_NICHT = '#pk-gibt-es-nicht', ALLE = '#pk-alle', SPAETER = '#pk-spaeter', PRUEFEN = '#ed-pruefen';
// „Automatisch ergänzen“ steht an der Stelle von „Automatisch erfassen“ –
// ein Klick dort kurz nach einem anderen gälte als Doppelklick (siehe
// DOPPELKLICK_MS in editor.js); darum erst kurz warten, wie ein Mensch.
const ergaenze = async (page) => { await page.waitForTimeout(600); await page.tippe('#ed-ergaenzen'); };
// Teil A (ERWARTET.fein): „Alle 3 übernehmen“, dann die drei der Runde 2
// verwerfen.
async function teilAAntworten(page) {
  await antworte(page, ALLE);
  for (let i = 0; i < 3; i++) await antworte(page, GIBT_ES_NICHT);
}

// Welches Luftbild zeigt die Karte im Grundstück? Die Kacheln sind
// einfarbig: Rot das aktuelle, Blau das Sommerbild. Gemessen an Stellen,
// an denen in der Szene nichts über dem Luftbild liegt (auch keine
// Vorschläge von Teil B – an ihren Rändern).
async function kartenbild(page) {
  const foto = (await page.screenshot()).toString('base64');
  return page.evaluate(async (b64) => {
    const bild = new Image(); bild.src = 'data:image/png;base64,' + b64; await bild.decode();
    const f = document.createElement('canvas'); f.width = bild.width; f.height = bild.height;
    const s = f.getContext('2d'); s.drawImage(bild, 0, 0);
    // Die Ecken des Kartenbilds außerhalb des Grundstücks (dort ist alles
    // weiß ausgeblendet) taugen nicht – darum die Mitte der Karte, knapp
    // unter der Flächenbilanz: Dort liegt das Grundstück.
    const karte = document.getElementById('map');
    const r = karte.getBoundingClientRect();
    const zaehle = { aktuell: 0, sommer: 0, keins: 0 };
    for (let i = 0; i < 400; i++) {
      const x = Math.round(r.left + r.width * (0.25 + 0.5 * ((i % 20) / 19)));
      const y = Math.round(r.top + r.height * (0.25 + 0.5 * (Math.floor(i / 20) / 19)));
      const [rr, , bb] = s.getImageData(x, y, 1, 1).data;
      zaehle[rr - bb > 60 ? 'aktuell' : bb - rr > 60 ? 'sommer' : 'keins']++;
    }
    return zaehle.aktuell > zaehle.sommer * 3 ? 'aktuell' : zaehle.sommer > zaehle.aktuell * 3 ? 'sommer' : J(zaehle);
    function J(x) { return JSON.stringify(x); }
  }, foto);
}
async function warteAufKartenbild(page, erwartet) {
  let bild = '';
  for (let i = 0; i < 20; i++) { bild = await kartenbild(page); if (bild === erwartet) break; await page.waitForTimeout(250); }
  return bild;
}
const zeileLuftbild = (page) => page.evaluate(() => { const k = document.getElementById('luftbild-sommer'); return { text: document.getElementById('luftbild-text').textContent.replace(/\u00a0/g, ' '), gedrueckt: k.getAttribute('aria-pressed'), aus: k.getAttribute('aria-disabled') === 'true', da: !!k && !k.hidden && k.getClientRects().length > 0 }; });

(async () => {
  const browser = await chromium.launch();
  // Die Texte der App – genau so, wie src/vorschlaege.js und
  // src/flaechenvorschlaege.js sie bilden.
  const V = await import(pathToFileURL(path.join(__dirname, '..', 'src', 'vorschlaege.js')).href);
  const FV = await import(pathToFileURL(path.join(__dirname, '..', 'src', 'flaechenvorschlaege.js')).href);
  const ES = LN.ERWARTET.sommer, EW = LN.ERWARTET.winter;
  // Zwei Hinweise hintereinander (wie hinweiseZusammen in editor.js): nur,
  // wenn sie zusammen nicht länger sind als der längste einzelne von Teil A –
  // sonst steht nur der zweite da (Fund P0 der Abnahme: Für die doppelten
  // Sätze hielt das Einpassen Platz frei, und das Grundstück wurde kleiner).
  const laengsterEinzelner = Math.max(...V.LAENGSTE_TEXTE.leiste.map((x) => x.length));
  const zusammen = (a, b) => (!a || !b ? a || b : `${a} ${b}`.length <= laengsterEinzelner ? `${a} ${b}` : b);

  async function teil(nr, name, optionen, ablauf, seite = {}) {
    if (NUR.length && !NUR.includes(nr)) return;
    console.log(`\n--- Teil ${nr}: ${name} ---`);
    const page = await neueSeite(browser, optionen, seite);
    try {
      await ablauf(page);
    } catch (e) {
      pruefe(`Teil ${nr} läuft ohne Abbruch durch`, false, String(e && e.message ? e.message : e).split('\n')[0]);
      await page.screenshot({ path: `abbruch-rasenwege-teil-${nr}.png` }).catch(() => {});
    }
    await page.waitForTimeout(500).catch(() => {});
    pruefe(`Teil ${nr}: keine Fehler auf der Seite, kein unerwartetes Browser-Fenster`, page.fehler.length === 0, page.fehler.join(' | '));
    await page.context().close();
  }

  // =======================================================================
  // Teil 1: der ganze Ablauf A → B (Desktop, Sommerbild)
  // =======================================================================
  await teil(1, 'Der ganze Ablauf: Teil A, dann Teil B – Runde 1 Rasen, einzeln, Später, Neuladen, Ergänzen (Desktop)', {}, async (page) => {
    const { luft } = await einrichten(page);
    await oeffneGarten(page, [suchGarten()], 'Suchgarten');
    await page.tippe('#ed-auto');
    await page.warteAufKarte(/Vorschlag 1/);
    const kA = await page.karte();
    // Teil B rechnet im Hintergrund – und wartet, solange Teil A geprüft wird.
    await page.warteAufWorker();
    await page.waitForTimeout(500);
    const w = await page.arbeiter();
    const g0 = await page.garten();
    const k0 = await page.karte();
    pruefe('AB1 „Automatisch erfassen“: Erst kommt Teil A (Bäume, Hecken …: „6 Vorschläge – zählen erst nach „Stimmt““, Vorschlag 1 „Baum, etwa 8 m hoch“)', !!kA && kA.status === V.status('start', { gesamt: 6 }) && kA.titel === HN.ERWARTET.fein[0].titel, J(kA));
    pruefe('AB2 … Teil B wird im Hintergrund gerechnet: ein Web Worker (rasenwege-worker.js, als Modul), danach beendet', w.length === 1 && /rasenwege-worker/.test(w[0].url) && w[0].typ === 'module' && w[0].antwort !== null && w[0].beendet, J(w));
    // (Im gespeicherten Garten steht er schon: Lädt die Seite neu, sind seine
    // Vorschläge nicht verloren – siehe Teil 15. Der Editor kennt ihn noch
    // nicht.)
    const z0 = { offenB: ((g0.flaechenvorschlaege || {}).offen || []).length, bilanz: await page.zeile('bilanz-vorschlaege'), schilder: (await page.schilder()).length };
    pruefe('AB3 … und wartet: Solange Teil A geprüft wird, bleibt die Prüf-Karte bei Teil A, und gezählt werden nur seine 6 Vorschläge („Nicht mitgezählt: 6 offene Vorschläge“, auf der Karte nur die 3 seiner Ladung) – im gespeicherten Garten stehen die 12 von Teil B schon', !!k0 && k0.nummer === 'Vorschlag 1' && k0.titel === kA.titel && k0.status === kA.status && z0.offenB === 12 && z0.bilanz === V.bilanzZeile(6) && z0.schilder === 3 && luft.zahl('farbe') === 1 && luft.zahl('infrarot') === 1, J({ k0, z0 }));
    // (C12) Der Rechnung wird mitgegeben, was in diesem Augenblick im Plan
    // steht – der Garten war beim Öffnen leer.
    const b0 = await page.bekannt();
    pruefe('AB3a … dem Worker geht mit, was schon eingezeichnet ist („bekannt“): das eben aus dem Kataster übernommene Haus – für Rasen, Befestigtes und Pool, kein Beet; genau bekanntAusPlan des Plans', g0.objekte.length === 1 && g0.objekte[0].typ === 'haus' && gleichBekannt(b0, FV.bekanntAusPlan(g0.objekte)) && b0.rasen.length === 1 && b0.befestigt.length === 1 && b0.pool.length === 1 && b0.beete.length === 0, J({ objekte: g0.objekte.map((o) => o.typ), bekannt: b0 && Object.fromEntries(Object.entries(b0).map(([n, r]) => [n, r.length])) }));
    // (C12, nach der Abnahme) … und was Teil A gerade an Bäumen und Hecken
    // gefunden hat – noch ehe es geprüft ist.
    const geh = await page.gehoelz();
    const sollGeh = FV.gehoelzFuerAutos(g0.objekte, g0.vorschlaege.offen);
    pruefe('AB3b … und die Bäume und Hecken aus Teil A, noch ungeprüft („gehoelz“ – sie gelten nicht als abgestelltes Auto): genau gehoelzFuerAutos von Plan und Funden', !!geh && gleichGehoelz(geh, sollGeh) && geh.kreise.length === g0.vorschlaege.offen.filter((v) => ['baum', 'nachbarbaum'].includes(v.objekt.typ)).length && geh.kreise.length >= 3 && geh.linien.length === 1, J({ geh, sollGeh }));
    await teilAAntworten(page);
    const k1 = await page.karte();
    const g1 = await page.garten();
    const fv = g1.flaechenvorschlaege;
    const titel1 = fv ? fv.offen.map((v) => v.rang + ' ' + FV.titel(v)) : [];
    pruefe('AB4 Teil A ist durch – die Prüfung geht mit Teil B weiter: „Rasen und Wege: 12 Vorschläge – zählen nach „Stimmt““, Vorschlag 1 „Rasen, rund 386 m²“ mit Begründung und Stand aus flaechenvorschlaege.js, „Alle 7 übernehmen“', !!k1 && k1.status === FV.status('start', { gesamt: 12 }) && k1.nummer === 'Vorschlag 1' && k1.titel === ES[0].titel && k1.begruendung === ES[0].begruendung && k1.stand === ES[0].stand && k1.alle === FV.KNOEPFE.alle(7), J(k1));
    pruefe('AB5 … jetzt stehen sie im Garten: genau ERWARTET.sommer des Luftbild-Nachbaus (12, Runde 1 die 7 Rasen-Stücke), Stand = Flugdatum 2025-06-18, „gesamt“ 12, noch nichts beantwortet', !!fv && J(titel1) === J(ES.map((e) => e.rang + ' ' + e.titel)) && fv.stand === '2025-06-18' && fv.gesamt === 12 && fv.erledigt.length === 0 && FV.ladung(fv.offen).runde === 1, J(titel1));
    const sch = (await page.schilder()).sort();
    pruefe('AB6 … auf der Karte die Ladung der Runde 1 (die 7 Rasen-Stücke, „Vorschlag 1“ und 2 bis 7) – das aktuelle Luftbild', J(sch) === J(['2', '3', '4', '5', '6', '7', 'Vorschlag 1']) && (await kartenbild(page)) === 'aktuell', J(sch));
    await page.screenshot({ path: 'rw1-teil-b.png' });
    // Runde 1: „Alle 7 übernehmen“ – jedes Stück ein eigenes Objekt (F6)
    await antworte(page, ALLE);
    const g2 = await page.garten();
    const rasen = g2.objekte.filter((o) => o.typ === 'rasen');
    const k2 = await page.karte();
    pruefe('AB7 „Alle 7 übernehmen“: 7 Rasen im Plan – jedes Stück ein eigenes Objekt mit Herkunft „luftbild“ und Flugdatum (F1, F6)', rasen.length === 7 && new Set(rasen.map((o) => o.id)).size === 7 && rasen.every((o) => J(o.herkunft) === J({ quelle: 'luftbild', stand: '2025-06-18' })) && g2.flaechenvorschlaege.erledigt.length === 7, J(rasen.map((o) => o.herkunft)));
    pruefe('AB8 … weiter einzeln (Runde 2, F2): Vorschlag 8 „Pool, rund 15 m²“ – „Einzeln prüfen · Rasen und Wege 8 von 12“, kein „Alle n übernehmen“', !!k2 && k2.nummer === 'Vorschlag 8' && k2.titel === ES[7].titel && k2.status === FV.status('runde2', { nummer: 8, gesamt: 12 }) && k2.alle === null, J(k2));
    await antworte(page, STIMMT);
    const k3 = await page.karte();
    await antworte(page, GIBT_ES_NICHT);
    const k4 = await page.karte();
    const g4 = await page.garten();
    pruefe('AB9 „Stimmt“ auf den Pool, „Gibt es nicht“ auf den Stellplatz: „Übernommen · Rasen und Wege 8 von 12“, dann „Verworfen · Rasen und Wege 9 von 12“ – weiter mit dem Weg (Vorschlag 10)', !!k3 && k3.status === 'Übernommen · Rasen und Wege 8 von 12' && k3.nummer === 'Vorschlag 9' && !!k4 && k4.status === 'Verworfen · Rasen und Wege 9 von 12' && k4.nummer === 'Vorschlag 10' && k4.titel === ES[9].titel && g4.objekte.some((o) => o.typ === 'pool') && !g4.objekte.some((o) => o.typ === 'stellplatz'), J({ k3, k4 }));
    // Später: Leiste, Knopf und Flächenbilanz zählen Teil B mit
    await antworte(page, SPAETER);
    const p5 = { hinweis: await page.hinweis(), pruefen: await page.zeile('ed-pruefen'), bilanz: await page.zeile('bilanz-vorschlaege'), karte: await page.karte() };
    pruefe('AB10 „Später“: „Rasen und Wege: 3 Vorschläge sind noch offen – …“, „Vorschläge prüfen (3)“, in der Flächenbilanz „Nicht mitgezählt: 3 offene Vorschläge“', p5.hinweis === FV.LEISTE.offen(3) && p5.pruefen === V.KNOEPFE.pruefen(3) && p5.bilanz === V.bilanzZeile(3) && p5.karte === null, J(p5));
    // Neuladen
    await page.reload(); await page.waitForTimeout(1200);
    await oeffneAusListe(page, 'Suchgarten');
    const p6 = { hinweis: await page.hinweis(), pruefen: await page.zeile('ed-pruefen') };
    await page.tippe(PRUEFEN); await page.waitForTimeout(700);
    const k6 = await page.karte();
    pruefe('AB11 Neu geladen: wieder „Rasen und Wege: 3 Vorschläge sind noch offen – …“; „Vorschläge prüfen (3)“ macht mit dem Weg weiter (Vorschlag 10, „Rasen und Wege: 3 Vorschläge – zählen nach „Stimmt““) – auf dem aktuellen Luftbild', p6.hinweis === FV.LEISTE.offen(3) && p6.pruefen === V.KNOEPFE.pruefen(3) && !!k6 && k6.nummer === 'Vorschlag 10' && k6.status === FV.status('start', { gesamt: 3 }), J({ p6, k6 }));
    await antworte(page, STIMMT); await antworte(page, GIBT_ES_NICHT); await antworte(page, GIBT_ES_NICHT);
    const p7 = { hinweis: await page.hinweis(), karte: await page.karte(), pruefen: await page.sichtbar(PRUEFEN), bilanz: await page.zeile('bilanz-vorschlaege') };
    pruefe('AB12 Alles geprüft: „Rasen und Wege geprüft: 1 übernommen, 2 verworfen.“ (gezählt seit dem Öffnen) – kein „Vorschläge prüfen“, keine Zeile „Nicht mitgezählt“', p7.karte === null && p7.hinweis === FV.LEISTE.allesGeprueft(1, 2) && !p7.pruefen && p7.bilanz === '', J(p7));
    // „Automatisch ergänzen“: Alles ist im Plan oder beantwortet.
    const vorher = await page.roh();
    const farbeVorher = luft.zahl('farbe');
    await ergaenze(page); await page.warteAufSuche(); await page.waitForTimeout(500);
    const p8 = { hinweis: await page.hinweis(), karte: await page.karte(), gleich: (await page.roh()) === vorher, farbe: luft.zahl('farbe') - farbeVorher };
    pruefe('AB13 „Automatisch ergänzen“ danach: „Nichts Neues gefunden – alles ist schon im Plan oder geprüft.“ (für beide Teile – ohne zweiten Satz zu Rasen und Wegen), keine Prüf-Karte, der Garten Zeichen für Zeichen wie vorher; das Luftbild neu geholt (nach dem Neuladen eine neue Sitzung)', p8.hinweis === V.LEISTE.nichtsNeues && p8.karte === null && p8.gleich && p8.farbe === 1, J(p8));
    // Und im selben Editor noch einmal: Das Luftbild kommt aus der Ablage.
    await ergaenze(page); await page.warteAufSuche(); await page.waitForTimeout(500);
    pruefe('AB14 … noch einmal im selben Editor: das Luftbild aus der Ablage der Sitzung (keine neue Anfrage), wieder „Nichts Neues gefunden …“', luft.zahl('farbe') - farbeVorher === 1 && (await page.hinweis()) === V.LEISTE.nichtsNeues);
  });

  // =======================================================================
  // Teil 2: Teil B kommt, während Teil A beantwortet wird; Rückgängig je
  // Teil (Desktop)
  // =======================================================================
  await teil(2, 'Teil B kommt während der Antworten auf Teil A; „Rückgängig“ und „Wiederholen“ je Teil (Desktop)', {}, async (page) => {
    const { luft } = await einrichten(page);
    await oeffneGarten(page, [suchGarten()], 'Suchgarten');
    luft.schranke.zu(); // (das Luftbild kommt erst nach der ersten Antwort)
    await page.tippe('#ed-auto');
    await page.warteAufKarte(/Vorschlag 1/);
    // Eine Antwort auf Teil A, bevor Teil B da ist
    const frueh = (await page.arbeiter()).some((a) => a.antwort !== null);
    await antworte(page, STIMMT);
    const k1 = await page.karte();
    luft.schranke.auf();
    await page.warteAufWorker();
    await page.waitForTimeout(500);
    const k2 = await page.karte();
    const g2 = await page.garten();
    const bilanz2 = await page.zeile('bilanz-vorschlaege');
    // Das Warten ist kein Schritt: „Rückgängig“ nimmt die Antwort auf Teil A
    // zurück, nicht Teil B – und „Wiederholen“ bringt sie wieder.
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(500);
    const kz = await page.karte();
    const vz = await page.verlauf();
    await page.tippe('#ed-vor'); await page.waitForTimeout(500);
    const kw = await page.karte();
    pruefe('RU1 Eine Antwort auf Teil A, bevor Teil B gerechnet ist; dann kommt Teil B an: Die Prüf-Karte bleibt bei Teil A (Vorschlag 2), die Flächenbilanz zählt nur seine 5 – im gespeicherten Garten stehen die 12 von Teil B schon', !frueh && !!k1 && k1.nummer === 'Vorschlag 2' && !!k2 && k2.nummer === 'Vorschlag 2' && k2.status === k1.status && bilanz2 === V.bilanzZeile(5) && ((g2.flaechenvorschlaege || {}).offen || []).length === 12, J({ k1, k2, bilanz2, felder: Object.keys(g2) }));
    pruefe('RU1a … im Verlauf ist er noch kein Schritt: „Rückgängig“ nimmt die Antwort auf Vorschlag 1 zurück, „Wiederholen“ bringt sie wieder (weiter mit Vorschlag 2)', !!kz && kz.nummer === 'Vorschlag 1' && kz.status === 'Zurückgenommen · Vorschlag 1 von 6' && /an$/.test(vz) && !!kw && kw.nummer === 'Vorschlag 2', J({ kz, vz, kw }));
    await antworte(page, ALLE);
    for (let i = 0; i < 3; i++) await antworte(page, GIBT_ES_NICHT);
    const k3 = await page.karte();
    pruefe('RU2 … Teil A durch: weiter mit Teil B (Vorschlag 1 „Rasen, rund 386 m²“)', !!k3 && k3.status === FV.status('start', { gesamt: 12 }) && k3.titel === ES[0].titel, J(k3));
    await antworte(page, STIMMT);
    await antworte(page, GIBT_ES_NICHT);
    const k4 = await page.karte();
    pruefe('RU3 Teil B: „Stimmt“ auf Vorschlag 1, „Gibt es nicht“ auf Vorschlag 2 – weiter mit Vorschlag 3', !!k4 && k4.nummer === 'Vorschlag 3' && k4.status === 'Verworfen · Rasen und Wege 2 von 12', J(k4));
    // Rückgängig: erst die Antworten auf Teil B …
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(500);
    const r1 = await page.karte();
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(500);
    const r2 = await page.karte();
    const g5 = await page.garten();
    pruefe('RU4 „Rückgängig“: erst die Antworten auf Teil B – „Zurückgenommen · Rasen und Wege 2 von 12“, dann „… 1 von 12“; kein Rasen mehr im Plan, 12 offen', !!r1 && r1.nummer === 'Vorschlag 2' && r1.status === 'Zurückgenommen · Rasen und Wege 2 von 12' && !!r2 && r2.nummer === 'Vorschlag 1' && r2.status === 'Zurückgenommen · Rasen und Wege 1 von 12' && !g5.objekte.some((o) => o.typ === 'rasen') && g5.flaechenvorschlaege.offen.length === 12, J({ r1, r2 }));
    // … dann das Eintreffen von Teil B (EIN Schritt) …
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(500);
    const r3 = { karte: await page.karte(), garten: await page.garten(), hinweis: await page.hinweis() };
    pruefe('RU5 … dann das Eintreffen von Teil B – EIN Schritt: Die Prüf-Karte geht zu, im Garten ist nichts mehr von Teil B; die Antworten auf Teil A bleiben (6)', r3.karte === null && !('flaechenvorschlaege' in r3.garten) && r3.garten.vorschlaege.erledigt.length === 6 && r3.garten.vorschlaege.offen.length === 0, J({ karte: r3.karte, felder: Object.keys(r3.garten), hinweis: r3.hinweis }));
    // … dann die letzte Antwort auf Teil A
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(500);
    const r4 = await page.karte();
    pruefe('RU6 … dann die letzte Antwort auf Teil A: „Zurückgenommen · Vorschlag 6 von 6“ (das Häuschen)', !!r4 && r4.nummer === 'Vorschlag 6' && r4.status === 'Zurückgenommen · Vorschlag 6 von 6' && r4.titel === HN.ERWARTET.fein[5].titel, J(r4));
    // Wiederholen: die Antwort auf Teil A, dann das Eintreffen von Teil B,
    // dann die Antworten auf Teil B
    await page.tippe('#ed-vor'); await page.waitForTimeout(500);
    const v1 = { karte: await page.karte(), hinweis: await page.hinweis(), garten: await page.garten() };
    pruefe('RU7 „Wiederholen“: Die Antwort auf das Häuschen gilt wieder – Teil A durch; Teil B kommt erst mit dem nächsten „Wiederholen“ (die Prüfung endet, und die Leiste sagt das: „Die Vorschläge für Rasen und Wege sind zurückgenommen – „Wiederholen“ bringt sie wieder.“ – nicht „Alle Vorschläge geprüft: …“)', v1.karte === null && v1.hinweis === FV.LEISTE.zurueckgenommen && !('flaechenvorschlaege' in v1.garten), J({ karte: v1.karte, hinweis: v1.hinweis }));
    await page.tippe('#ed-vor'); await page.waitForTimeout(500);
    const v2 = { pruefen: await page.zeile('ed-pruefen'), garten: await page.garten() };
    await page.tippe('#ed-vor'); await page.waitForTimeout(500);
    await page.tippe('#ed-vor'); await page.waitForTimeout(500);
    const v3 = await page.garten();
    pruefe('RU8 … „Wiederholen“: Teil B ist wieder da („Vorschläge prüfen (12)“), noch zweimal: seine beiden Antworten (1 Rasen im Plan, 10 offen); danach nichts mehr zu wiederholen', v2.pruefen === V.KNOEPFE.pruefen(12) && v2.garten.flaechenvorschlaege.offen.length === 12 && v3.objekte.filter((o) => o.typ === 'rasen').length === 1 && v3.flaechenvorschlaege.offen.length === 10 && (await page.verlauf()) === 'an/aus', J({ v2: v2.pruefen, offen: v3.flaechenvorschlaege.offen.length, verlauf: await page.verlauf() }));
  });

  // =======================================================================
  // Teil 3: Winterbild – Teil A mit Sommerbild, Teil B auf dem aktuellen
  // Luftbild (Desktop)
  // =======================================================================
  await teil(3, 'Winterbild: Teil A mit dem Sommerbild, Teil B auf dem aktuellen Luftbild, jeder Rasen einzeln (Desktop)', {}, async (page) => {
    await einrichten(page, { luftbild: 'winter' });
    await oeffneGarten(page, [suchGarten()], 'Suchgarten');
    await page.waitForFunction(() => /ohne Laub/.test(document.getElementById('luftbild-text').textContent.replace(/\u00a0/g, ' ')), null, { timeout: 8000 });
    await page.tippe('#ed-auto');
    await page.warteAufKarte(/Vorschlag 1/);
    const bA = await warteAufKartenbild(page, 'sommer');
    pruefe('WI1 Winterbild (05.03.2026, ohne Laub): Teil A wird auf dem Sommerbild geprüft (es kommt von selbst)', bA === 'sommer', bA);
    // Von Hand aus und wieder an: Jetzt hat die Nutzerin es eingeschaltet.
    await page.click('#luftbild-sommer'); await page.waitForTimeout(400);
    await page.click('#luftbild-sommer');
    const bHand = await warteAufKartenbild(page, 'sommer');
    const zHand = await zeileLuftbild(page);
    await page.warteAufWorker(); await page.waitForTimeout(300);
    await teilAAntworten(page);
    const k1 = await page.karte();
    const bB = await warteAufKartenbild(page, 'aktuell');
    const zB = await zeileLuftbild(page);
    pruefe('WI2 … das Sommerbild von Hand wieder eingeschaltet – beim Übergang zu Teil B ist es weg: Rasen und Wege auf dem aktuellen Luftbild (F4); der Knopf „Sommerbild“ ist nicht gedrückt', bHand === 'sommer' && zHand.gedrueckt === 'true' && bB === 'aktuell' && zB.gedrueckt === 'false', J({ bHand, zHand, bB, zB }));
    const g1 = await page.garten();
    const titel = g1.flaechenvorschlaege.offen.map((v) => v.rang + ' ' + FV.titel(v));
    pruefe('WI3 Teil B im Winterbild: „Rasen und Wege: 13 Vorschläge – zählen nach „Stimmt““, Vorschlag 1 „Rasen, rund 341 m²“ mit der Begründung zum Winterbild, Stand März 2026, kein „Alle n übernehmen“ – genau ERWARTET.winter (erst die 8 Rasen-Stücke, dann Pool, Stellplatz, Weg, Terrassen)', !!k1 && k1.status === FV.status('start', { gesamt: 13 }) && k1.titel === EW[0].titel && k1.begruendung === EW[0].begruendung && k1.stand === EW[0].stand && k1.alle === null && J(titel) === J(EW.map((e) => e.rang + ' ' + e.titel)), J({ k1, titel }));
    const sch = await page.schilder();
    pruefe('WI4 … auf der Karte die erste Ladung (Nummern 1 bis 10)', sch.length === 10 && sch.includes('Vorschlag 1') && sch.includes('10'), J(sch));
    await antworte(page, STIMMT);
    const k2 = await page.karte();
    pruefe('WI5 „Stimmt“ auf das erste Rasen-Stück: weiter mit dem nächsten Stück desselben Rasens (Vorschlag 2, „Rasen, rund 142 m²“)', !!k2 && k2.nummer === 'Vorschlag 2' && k2.titel === EW[1].titel && k2.status === 'Übernommen · Rasen und Wege 1 von 13', J(k2));
    await antworte(page, SPAETER);
    const bSpaeter = await kartenbild(page);
    const zSpaeter = await zeileLuftbild(page);
    pruefe('WI6 „Später“: Das Sommerbild bleibt aus (aktuelles Luftbild), die Leiste sagt „Rasen und Wege: 12 Vorschläge sind noch offen – …“', bSpaeter === 'aktuell' && zSpaeter.gedrueckt === 'false' && (await page.hinweis()) === FV.LEISTE.offen(12), J({ bSpaeter, zSpaeter, hinweis: await page.hinweis() }));
    // Neue Prüfung: Teil B allein – auch dann kein Sommerbild
    await page.tippe(PRUEFEN); await page.waitForTimeout(800);
    const bNeu = await kartenbild(page);
    pruefe('WI7 „Vorschläge prüfen (12)“: Teil B (nur er ist offen) – wieder auf dem aktuellen Luftbild, kein Sommerbild von selbst', bNeu === 'aktuell' && (await page.karte()).nummer === 'Vorschlag 2', bNeu);
    await page.screenshot({ path: 'rw3-winter.png' });
  });

  // =======================================================================
  // Teil 4: Winterbild, das Flugdatum kommt spät, Teil A leer → Teil B ohne
  // Sommerbild (Desktop)
  // =======================================================================
  await teil(4, 'Winterbild, Flugdatum kommt spät, Teil A leer: Teil B ohne Sommerbild (Desktop)', {}, async (page) => {
    await einrichten(page, { luftbild: 'winter' });
    // Die Luftbild-Zeile fragt zuerst – ihre Antwort kommt erst nach 6 s
    // (danach antwortet der Dienst gleich, auch der Analyse).
    let erste = true;
    await page.route('**/www.wms.nrw.de/geobasis/wms_nw_dop**', async (r) => {
      const u = new URL(r.request().url());
      if (u.searchParams.get('REQUEST') === 'GetFeatureInfo' && erste) {
        erste = false;
        await new Promise((w) => setTimeout(w, 6000));
      }
      await r.fallback().catch(() => {});
    });
    await oeffneGarten(page, [ohneTeilA()], 'Garten ohne Teil A');
    const z0 = await zeileLuftbild(page);
    await ergaenze(page);
    await page.warteAufKarte(/Rasen und Wege/);
    const k1 = await page.karte();
    const z1 = await zeileLuftbild(page);
    pruefe('FS1 Teil A findet nichts Neues – Teil B beginnt von selbst („Rasen und Wege: … Vorschläge“), noch bevor das Flugdatum in der Luftbild-Zeile steht', !!k1 && /^Rasen und Wege: \d+ Vorschläge/.test(k1.status) && /abgefragt/.test(z0.text) && /abgefragt/.test(z1.text), J({ k1, z0: z0.text, z1: z1.text }));
    await page.waitForFunction(() => /ohne Laub/.test(document.getElementById('luftbild-text').textContent.replace(/\u00a0/g, ' ')), null, { timeout: 12000 });
    await page.waitForTimeout(1500);
    const z2 = await zeileLuftbild(page);
    const b2 = await kartenbild(page);
    pruefe('FS2 … dann kommt das Flugdatum („ohne Laub“): Das Sommerbild kommt NICHT von selbst – Teil B bleibt auf dem aktuellen Luftbild (F4); das Archiv wurde nicht gefragt', /05\.03\.2026 · ohne Laub/.test(z2.text) && z2.gedrueckt === 'false' && b2 === 'aktuell' && page.archiv.info === 0 && page.archiv.kacheln === 0, J({ z2, b2, archiv: page.archiv }));
    // Zum Vergleich: Teil A (nach „Später“ „Automatisch ergänzen“ mit Garage?
    // nicht nötig) – „Später“ und wieder öffnen: weiter ohne Sommerbild
    await antworte(page, SPAETER);
    await page.tippe(PRUEFEN); await page.waitForTimeout(1000);
    pruefe('FS3 „Später“, dann „Vorschläge prüfen“: wieder Teil B, wieder ohne Sommerbild', (await kartenbild(page)) === 'aktuell' && page.archiv.info === 0, J(page.archiv));
  });

  // =======================================================================
  // Teil 5: ohne Infrarot, Dienst aus, zu groß (Desktop)
  // =======================================================================
  await teil(5, 'Ohne Infrarot: jeder Rasen einzeln, der Hinweis am Ende (Desktop)', {}, async (page) => {
    await einrichten(page, { luftbild: 'ohne-cir' });
    await oeffneGarten(page, [suchGarten()], 'Suchgarten');
    await page.tippe('#ed-auto');
    await page.warteAufKarte(/Vorschlag 1/);
    await page.warteAufWorker(); await page.waitForTimeout(300);
    await teilAAntworten(page);
    const k1 = await page.karte();
    const g1 = await page.garten();
    const rasen = g1.flaechenvorschlaege.offen.filter((v) => v.objekt.typ === 'rasen');
    pruefe('OI1 Ohne Infrarotbild: jeder Rasen einzeln („ohne-infrarot“, Runde 2) – kein „Alle n übernehmen“; seine Begründung sagt es', !!k1 && k1.alle === null && rasen.length >= 1 && rasen.every((v) => v.merkmale.includes('ohne-infrarot') && FV.runde(v) === 2) && FV.ladung(g1.flaechenvorschlaege.offen).runde === 2 && /ohne Infrarot/.test(g1.flaechenvorschlaege.offen.map((v) => FV.begruendung(v)).join(' ')), J({ k1, merkmale: rasen.map((v) => v.merkmale) }));
    await antworte(page, SPAETER);
    const n = g1.flaechenvorschlaege.offen.length;
    const h1 = await page.hinweis();
    pruefe('OI2 „Später“: „Das Infrarotbild ist gerade nicht abrufbar – darum kommen Rasenflächen nur einzeln.“ – nur dieser Satz (mit „… sind noch offen – …“ davor wäre er zu lang für die Leiste am Handy); dass sie offen sind, sagt „Vorschläge prüfen (n)“', h1 === FV.LEISTE.ohneInfrarot(true) && h1 === zusammen(FV.LEISTE.offen(n), FV.LEISTE.ohneInfrarot(true)) && (await page.text('#ed-pruefen')).trim() === V.KNOEPFE.pruefen(n), h1);
  });

  await teil(6, 'Luftbild-Dienst aus: Teil A läuft normal, am Ende der Hinweis (Desktop)', {}, async (page) => {
    const { luft } = await einrichten(page, { luftbild: 'aus' });
    await oeffneGarten(page, [suchGarten()], 'Suchgarten');
    await page.tippe('#ed-auto');
    await page.warteAufKarte(/Vorschlag 1/);
    const kA = await page.karte();
    await page.waitForTimeout(800);
    await teilAAntworten(page);
    await page.waitForTimeout(400);
    const p = { karte: await page.karte(), hinweis: await page.hinweis(), garten: await page.garten(), arbeiter: await page.arbeiter() };
    pruefe('DA1 Das Luftbild ist nicht abrufbar: Teil A läuft normal (Vorschlag 1 „Baum, etwa 8 m hoch“, alle sechs beantwortet)', !!kA && kA.titel === HN.ERWARTET.fein[0].titel && p.garten.vorschlaege.erledigt.length === 6, J(kA));
    pruefe('DA2 … am Ende „Das Luftbild ist gerade nicht abrufbar – Rasen und Wege später über „Automatisch ergänzen“.“ – nur dieser Satz (mit „Alle Vorschläge geprüft …“ davor wäre er zu lang für die Leiste am Handy); nichts von Teil B im Garten, kein Worker', p.karte === null && p.hinweis === FV.LEISTE.nichtErreichbar && p.hinweis === zusammen(V.LEISTE.allesGeprueft(3, 3), FV.LEISTE.nichtErreichbar) && !('flaechenvorschlaege' in p.garten) && p.arbeiter.length === 0 && luft.liste.some((a) => a.abgebrochen), J({ hinweis: p.hinweis, arbeiter: p.arbeiter }));
  });

  await teil(7, 'Ein Grundstück zu groß für das Luftbild (70 m × 70 m): kein Bild, der Hinweis (Desktop)', {}, async (page) => {
    const { luft } = await einrichten(page);
    const gross = { ...suchGarten(), id: 'g-gross', name: 'Großer Garten', flurstuecke: [kopie(GROSS)] };
    await oeffneGarten(page, [gross], 'Großer Garten');
    await page.tippe('#ed-auto');
    await page.warteAufSuche(25000); await page.waitForTimeout(600);
    let karte = await page.karte();
    if (karte) { await antworte(page, SPAETER); karte = await page.karte(); }
    const h1 = await page.hinweis();
    pruefe('ZG1 Zu groß für das Luftbild (Ausschnitt samt Rand über 400.000 Bildpunkte): Teil A läuft (die Höhen gehen); danach „Für so ein großes Grundstück sucht Grünriss keinen Rasen und keine Wege (bis etwa 65 × 65 m).“', karte === null && h1 === FV.LEISTE.zuGross, h1);
    pruefe('ZG2 … kein Farb- und kein Infrarotbild angefragt, kein Worker, nichts von Teil B im Garten', luft.zahl('farbe') === 0 && luft.zahl('infrarot') === 0 && (await page.arbeiter()).length === 0 && !('flaechenvorschlaege' in ((await page.garten('g-gross')) || {})), J({ farbe: luft.zahl('farbe'), infrarot: luft.zahl('infrarot') }));
  });

  // =======================================================================
  // Teil 8: Die Rechnung im Worker hält die Seite nicht auf (Desktop, CPU
  // 4-fach gedrosselt) – zum Vergleich ohne Worker (Häppchen)
  // =======================================================================
  // Misst in einem Garten ohne Teil A (siehe ohneTeilA – dazu ein flaches
  // Höhenmodell: So rechnet auch die Suche nach Bäumen und Hecken, die auf
  // der Seite läuft, fast nichts) die Zeit vom Anlegen des Workers (bzw. vom
  // Beginn der Suche) bis zu seiner Antwort (bzw. zur Prüf-Karte von Teil
  // B) und die längste lange Aufgabe des Hauptthreads, die darin beginnt.
  // (Die Aufgabe, in der der Worker angelegt wird, beginnt davor – das
  // Kopieren der Eingabe in ihr misst versandMs.)
  async function messeRechnung(page, { mitWorker }) {
    await einrichten(page, { hoehen: 'flach' });
    await oeffneGarten(page, [ohneTeilA()], 'Garten ohne Teil A');
    await page.waitForTimeout(800);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const beginn = await page.evaluate(() => performance.now());
    await ergaenze(page);
    await page.warteAufKarte(/Rasen und Wege/, 60000);
    const ende = await page.evaluate(() => performance.now());
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    return page.evaluate(({ beginn, ende, mitWorker }) => {
      const w = window.__arbeiter[0];
      const von = mitWorker && w ? w.start : beginn;
      const bis = mitWorker && w && w.antwort ? w.antwort : ende;
      // Mit Worker: was beginnt, solange er rechnet (bevor seine Antwort
      // ankommt) – die Aufgabe, die danach die Antwort verarbeitet und die
      // Prüf-Karte zeichnet, steht für sich (danach).
      const rechnetBis = mitWorker && w && w.antwortZeit ? w.antwortZeit - 1 : bis;
      const lange = window.__lange.filter((l) => l.start >= von && l.start < rechnetBis);
      const danach = window.__lange.filter((l) => l.start >= rechnetBis && l.start < bis + 50);
      const bilder = window.__bilder.filter((t) => t > von && t < bis).length;
      return { worker: !!w, dauer: Math.round(bis - von), laengste: Math.round(lange.reduce((m, l) => Math.max(m, l.dauer), 0)), lange: lange.length, bilder, versandMs: w && w.versandMs !== null ? Math.round(w.versandMs) : null, antwortVerarbeitenMs: Math.round(danach.reduce((m, l) => Math.max(m, l.dauer), 0)) };
    }, { beginn, ende, mitWorker });
  }
  await teil(8, 'Die Rechnung im Worker hält die Seite nicht auf (CPU 4-fach gedrosselt)', {}, async (page) => {
    // (Rechnen nebenher andere Programme, stockt die Seite auch ihretwegen:
    // Es zählt der beste Versuch – jeder auf einer frischen Seite.)
    const haeltDieSeiteFrei = (m) => m.worker && m.laengste <= 100 && m.bilder >= Math.floor(m.dauer / 250) && m.versandMs !== null && m.versandMs <= 60;
    const mitWorker = await besterVersuch(async (versuch) => {
      const seite = versuch === 1 ? page : await neueSeite(browser, {}, {});
      const m = await messeRechnung(seite, { mitWorker: true });
      if (seite !== page) { page.fehler.push(...seite.fehler); await seite.context().close(); }
      return m;
    }, haeltDieSeiteFrei);
    console.log(`  Messung mit Worker: Rechnung ${mitWorker.dauer} ms, längste Pause des Hauptthreads ${mitWorker.laengste} ms (${mitWorker.lange} lange Aufgaben), ${mitWorker.bilder} Bilder gezeichnet, Versand ${mitWorker.versandMs} ms; danach die Antwort verarbeiten und die Prüf-Karte zeichnen: ${mitWorker.antwortVerarbeitenMs} ms`);
    pruefe('HG1 Mit Web Worker (CPU 4-fach gedrosselt): Teil B wird im Worker gerechnet; währenddessen ist die längste Pause des Hauptthreads höchstens 100 ms, und die Seite zeichnet weiter (mindestens ein Bild je 250 ms); das Kopieren der Eingabe beim Versand dauert höchstens 60 ms', haeltDieSeiteFrei(mitWorker), J(mitWorker));
    // Eine Messung, die nie eine Pause sieht, wäre immer grün. Darum hält der
    // Test die Seite einmal mit Absicht auf.
    const gesehen = await page.evaluate(() => new Promise((weiter) => {
      const jetzt = performance.now();
      setTimeout(() => {
        const von = performance.now();
        while (performance.now() - von < 200) { /* nichts tun, nur aufhalten */ }
        setTimeout(() => weiter(Math.round(Math.max(0, ...window.__lange.filter((l) => l.start > jetzt).map((l) => l.dauer)))), 300);
      }, 50);
    }));
    pruefe('HG3 … und die Messung ist nicht blind: Hält der Test die Seite mit Absicht 0,2 s lang auf, sieht sie diese Pause', gesehen >= 195, `${gesehen} ms`);
  });
  await teil(9, 'Zum Vergleich: ohne Web Worker in Häppchen (CPU 4-fach gedrosselt)', {}, async (page) => {
    const ohneWorker = await messeRechnung(page, { mitWorker: false });
    // (Nur zum Vergleichen, ohne Prüfung: Wie lange ein Häppchen die Seite
    // aufhält, hängt vom Rechner ab – je schneller er ist, desto kürzer.)
    console.log(`  Messung ohne Worker (Häppchen): Rechnung ${ohneWorker.dauer} ms, längste Pause des Hauptthreads ${ohneWorker.laengste} ms (${ohneWorker.lange} lange Aufgaben)`);
    const k = await page.karte();
    pruefe('HG2 Ohne Worker (der Browser kann keinen): Teil B kommt trotzdem – in Häppchen auf der Seite gerechnet, dieselbe Prüf-Karte', !ohneWorker.worker && !!k && /^Rasen und Wege: \d+ Vorschläge/.test(k.status), J({ ohneWorker, k }));
  }, { ohneWorker: true });

  await teil(10, '„Schließen“ während der Rechnung: Der Worker wird beendet, nichts gespeichert (Desktop)', {}, async (page) => {
    await einrichten(page);
    await oeffneGarten(page, [ohneTeilA()], 'Garten ohne Teil A');
    const vorher = await page.roh('g-ohne-a');
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await ergaenze(page);
    await page.waitForFunction(() => window.__arbeiter.length > 0, null, { timeout: 30000 });
    await page.tippe('#ed-close');
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await page.waitForTimeout(2500);
    const w = await page.arbeiter();
    const g = await page.garten('g-ohne-a');
    pruefe('HG4 „Schließen“, während Teil B noch im Worker gerechnet wird: Der Worker wird beendet (vor seiner Antwort), der Editor ist zu, im Garten nichts von Teil B – er ist Zeichen für Zeichen wie vorher', w.length === 1 && w[0].beendet && w[0].antwort === null && (await page.sichtbar('#gp-panel')) && !(await page.sichtbar('#ed-toolbar')) && !('flaechenvorschlaege' in g) && (await page.roh('g-ohne-a')) === vorher, J(w));
    await oeffneAusListe(page, 'Garten ohne Teil A');
    pruefe('HG5 … wieder geöffnet: keine Vorschläge offen, kein „Vorschläge prüfen“ (und keine Seitenfehler – siehe unten)', !(await page.sichtbar(PRUEFEN)) && (await page.karte()) === null);
  });

  // =======================================================================
  // Teil 11: „Meine Gärten“ und „Prüfen“ auf dem Blatt (Desktop)
  // =======================================================================
  await teil(11, '„Meine Gärten“ zählt beide Teile; „Prüfen“ auf dem Blatt beginnt Teil B (Desktop)', {}, async (page) => {
    await einrichten(page);
    const nurB = suchGarten({ id: 'g-nur-b', name: 'Garten nur B', flaechenvorschlaege: { stand: '2025-06-18', gesamt: 3, offen: DREI_B(), erledigt: [] } });
    const beide = suchGarten({ id: 'g-beide', name: 'Garten beide', vorschlaege: { stand: '2024-06-29', genau: 'fein', offen: [{ id: 'v-baum', rang: 1, quelle: 'hoehenmodell', sicherheit: 0.9, merkmale: [], objekt: { typ: 'baum', art: 'kreis', center: lngLat([10, 10]), radius: 3, hoehe: 8, herkunft: { quelle: 'hoehenmodell', stand: '2024-06-29' } } }], erledigt: [] }, flaechenvorschlaege: { stand: '2025-06-18', gesamt: 3, offen: DREI_B(), erledigt: [] } });
    await saeen(page, [nurB, beide]);
    await page.goto(URL_APP); await page.waitForTimeout(1200);
    if (!(await page.sichtbar('.garten__oeffnen'))) { await page.tippe('#gaerten-knopf'); await page.waitForTimeout(300); }
    const zeilen = await page.evaluate(() => [...document.querySelectorAll('.garten__oeffnen')].map((e) => e.textContent));
    const nurBZeile = zeilen.find((t) => t.includes('Garten nur B')) || '';
    const beideZeile = zeilen.find((t) => t.includes('Garten beide')) || '';
    pruefe('MG1 „Meine Gärten“: ein Garten ohne Objekte, nur mit Vorschlägen für Rasen und Wege, heißt „3 Vorschläge offen“ (nicht „noch leer“) – mit beiden Teilen zusammengezählt „4 Vorschläge offen“', nurBZeile.includes(V.listenZeile(3)) && !nurBZeile.includes('noch leer') && beideZeile.includes(V.listenZeile(4)), J({ nurBZeile, beideZeile }));
    // „Plan ansehen“ in der Liste, „Prüfen“ auf dem Blatt
    await page.click('.garten:has-text("Garten nur B") .garten__aktion--plan');
    await page.waitForFunction(() => { const p = document.getElementById('plan'); return !!p && !p.hidden && p.getClientRects().length > 0; }, null, { timeout: 20000 });
    await page.waitForTimeout(600);
    const knopf = await page.sichtbar('#plan .plan-hinweis__knopf');
    pruefe('MG2 „Plan ansehen“: Auf dem Blatt steht der Hinweis auf die offenen Vorschläge – mit „Prüfen“', knopf);
    await page.click('#plan .plan-hinweis__knopf');
    await page.waitForFunction(() => { const k = document.getElementById('ed-pruefkarte'); return !!k && !k.hidden && k.getClientRects().length > 0; }, null, { timeout: 20000 });
    await page.waitForTimeout(800);
    const k = await page.karte();
    pruefe('MG3 … „Prüfen“ öffnet den Garten und beginnt die Prüfung – mit Teil B („Rasen und Wege: 3 Vorschläge – zählen nach „Stimmt““, Vorschlag 1 „Rasen, rund 100 m²“, „Alle 2 übernehmen“); „Plan ansehen“ ist dabei nicht zu sehen', !!k && k.status === FV.status('start', { gesamt: 3 }) && k.nummer === 'Vorschlag 1' && k.titel === 'Rasen, rund 100 m²' && k.alle === FV.KNOEPFE.alle(2) && !(await page.sichtbar('#ed-plan')), J(k));
    await antworte(page, SPAETER);
    await page.tippe('#ed-close'); await page.waitForTimeout(600);
    // Im Garten mit beiden Teilen: erst A, dann B
    await oeffneAusListe(page, 'Garten beide');
    const p = { hinweis: await page.hinweis(), pruefen: await page.zeile('ed-pruefen'), bilanz: await page.zeile('bilanz-vorschlaege') };
    pruefe('MG4 Garten mit beiden Teilen: „4 Vorschläge sind noch offen – …“, „Vorschläge prüfen (4)“, „Nicht mitgezählt: 4 offene Vorschläge“', p.hinweis === V.LEISTE.offen(4) && p.pruefen === V.KNOEPFE.pruefen(4) && p.bilanz === V.bilanzZeile(4), J(p));
    await page.tippe(PRUEFEN); await page.waitForTimeout(700);
    const kA = await page.karte();
    await antworte(page, STIMMT);
    const kB = await page.karte();
    pruefe('MG5 … „Vorschläge prüfen“: erst Teil A (der Baum), nach seiner Antwort Teil B (Vorschlag 1, „Rasen und Wege: 3 Vorschläge …“)', !!kA && kA.titel === 'Baum, etwa 8 m hoch' && kA.status === V.status('start', { gesamt: 1 }) && !!kB && kB.status === FV.status('start', { gesamt: 3 }) && kB.titel === 'Rasen, rund 100 m²', J({ kA, kB }));
  });

  // =======================================================================
  // Teil 12: am iPhone SE (hochkant)
  // =======================================================================
  await teil(12, 'Am iPhone SE: der Ablauf mit dem Finger, die Statuszeile von Teil B in einer Zeile', { ...devices['iPhone SE'] }, async (page) => {
    await einrichten(page);
    await oeffneGarten(page, [suchGarten()], 'Suchgarten');
    await page.tippe('#ed-auto');
    await page.warteAufKarte(/Vorschlag 1/);
    await page.warteAufWorker(); await page.waitForTimeout(400);
    await teilAAntworten(page);
    const misse = () => page.evaluate(() => {
      const r = (el) => { const b = el.getBoundingClientRect(); return { l: b.left, o: b.top, r: b.right, u: b.bottom, h: b.height }; };
      const karte = document.getElementById('ed-pruefkarte');
      const leiste = document.getElementById('ed-toolbar');
      const status = document.getElementById('pk-status');
      const zeile = parseFloat(getComputedStyle(status).lineHeight);
      const reihen = [...karte.querySelectorAll('.pruefkarte__knoepfe')].map((reihe) => { const k = [...reihe.children].filter((e) => !e.hidden && e.getClientRects().length); return k.every((e) => Math.abs(e.getBoundingClientRect().top - k[0].getBoundingClientRect().top) < 1); });
      return { fenster: { b: window.innerWidth, h: window.innerHeight }, karte: r(karte), leiste: r(leiste), statusZeilen: Math.round(status.getBoundingClientRect().height / zeile), status: status.textContent, ueberlauf: karte.scrollWidth > karte.clientWidth + 1 || leiste.scrollWidth > leiste.clientWidth + 1, reihen };
    });
    const m1 = await misse();
    pruefe('SE1 iPhone SE (320 Bildpunkte): Teil B beginnt – die Statuszeile steht in EINER Zeile (die kurze Form „Rasen und Wege: 12 Vorschläge“, wenn die normale nicht passt); die Prüf-Karte passt (nichts ragt heraus, jede Knopfreihe eine Zeile)', m1.statusZeilen === 1 && [FV.status('start', { gesamt: 12 }), FV.status('start', { gesamt: 12 }, { schmal: true })].includes(m1.status) && !m1.ueberlauf && m1.reihen.every(Boolean) && m1.leiste.u <= m1.fenster.h + 1, J(m1));
    await antworte(page, ALLE);
    const m2 = await misse();
    const g2 = await page.garten();
    pruefe('SE2 „Alle 7 übernehmen“ mit dem Finger: 7 Rasen im Plan; die Statuszeile („Einzeln prüfen · …“) wieder in einer Zeile', g2.objekte.filter((o) => o.typ === 'rasen').length === 7 && m2.statusZeilen === 1 && [FV.status('runde2', { nummer: 8, gesamt: 12 }), FV.status('runde2', { nummer: 8, gesamt: 12 }, { schmal: true })].includes(m2.status), J(m2));
    await antworte(page, STIMMT);
    const m3 = await misse();
    pruefe('SE3 „Stimmt“ auf den Pool: „Übernommen · …“ in einer Zeile', m3.statusZeilen === 1 && [FV.status('stimmt', { nummer: 8, gesamt: 12 }), FV.status('stimmt', { nummer: 8, gesamt: 12 }, { schmal: true })].includes(m3.status), J(m3));
    await antworte(page, SPAETER);
    const l = await page.evaluate(() => {
      const leiste = document.getElementById('ed-toolbar');
      const hint = document.getElementById('ed-hint');
      const b = leiste.getBoundingClientRect();
      return { o: b.top, u: b.bottom, hinweis: hint.textContent, ganz: hint.scrollHeight <= hint.clientHeight + 1 && hint.scrollWidth <= hint.clientWidth + 1, ueberlauf: leiste.scrollWidth > leiste.clientWidth + 1, h: window.innerHeight };
    });
    pruefe('SE4 „Später“: „Rasen und Wege: 4 Vorschläge sind noch offen – …“ steht ganz da, nichts ragt heraus', l.hinweis === FV.LEISTE.offen(4) && l.ganz && !l.ueberlauf && l.u <= l.h + 1, J(l));
    await page.screenshot({ path: 'rw12-iphone-se.png' });
  });

  // =======================================================================
  // Teil 13 und 14: Was schon eingezeichnet ist (C12) – mit Web Worker und
  // ohne (Desktop)
  // =======================================================================
  // Die Nutzerin hat neben dem Haus schon die Terrasse und ein Beet
  // gezeichnet: den Pflanzstreifen des Luftbild-Nachbaus (LN.STREIFEN), kahle
  // Erde am Stellplatz und an der Südgrenze entlang. Im Winterbild sieht er
  // aus wie Pflaster. Wüsste die Suche nichts vom Plan, reichte der
  // Stellplatz 15 m² und der Rasen gut 4 m² in das gezeichnete Beet hinein
  // (gemessen in tests/rasenwege.test.mjs). Teil A ist schon beantwortet,
  // die Prüfung beginnt also gleich mit Rasen und Wegen.
  const BEET = { id: 'beet-1', typ: 'beet', art: 'flaeche', coords: LN.STREIFEN.ring.map(lngLat) };
  const TERRASSE = { id: 'terrasse-1', typ: 'terrasse', art: 'flaeche', coords: ring(...LN.BODEN.terrasse.rechteck) };
  const TERRASSE_UMRISS = TERRASSE.coords.map(oertlich);
  const BEFESTIGT = ['terrasse', 'weg', 'stellplatz'];
  let listeMitWorker = null;
  async function wasSchonEingezeichnetIst(page, { nr, worker }) {
    await einrichten(page, { luftbild: 'winter', streifen: true });
    await oeffneGarten(page, [ohneTeilA({ id: 'g-beet', name: 'Garten mit Beet', objekte: [kopie(HAUS), BEET, TERRASSE] })], 'Garten mit Beet');
    await ergaenze(page);
    await page.warteAufKarte(/Rasen und Wege/);
    const k = await page.karte();
    const g = await page.garten('g-beet');
    const offen = g.flaechenvorschlaege.offen;
    const titel = offen.map((v) => FV.titel(v));
    const befestigt = offen.filter((v) => BEFESTIGT.includes(v.objekt.typ)), rasen = offen.filter((v) => v.objekt.typ === 'rasen');
    const wie = worker ? 'im Web Worker' : 'ohne Web Worker, in Häppchen';
    pruefe(`${nr}a „Automatisch ergänzen“ (Winterbild, ${wie}; gezeichnet sind Haus, Terrasse und ein Beet aus kahler Erde): Rasen und Wege kommen – ${offen.length} Vorschläge`, !!k && k.status === FV.status('start', { gesamt: offen.length }) && rasen.length >= 1 && (await page.arbeiter()).length === (worker ? 1 : 0), J({ status: k && k.status, titel }));
    const mB = m2Im(LN.STREIFEN.ring, befestigt), mR = m2Im(LN.STREIFEN.ring, rasen);
    pruefe(`${nr}b … nichts Befestigtes im gezeichneten Beet (höchstens 0,5 m²): kein „Weg“ darin, der Stellplatz daneben endet an ihm („Stellplatz, rund 49 m²“ – wüsste die Suche nichts vom Plan, wären es 64 m²)`, mB <= 0.5 && titel.some((x) => /^Stellplatz, rund 4[89] m²$/.test(x)), J({ m2ImBeet: mB, befestigt: befestigt.map((v) => FV.titel(v)) }));
    pruefe(`${nr}c … der Rasen endet am gezeichneten Beet (höchstens 0,5 m² darin)`, mR <= 0.5, `${mR} m²`);
    const inTerrasse = m2Im(TERRASSE_UMRISS, offen);
    const uebrig = EW.filter((e) => ['pool', 'weg', 'kies'].includes(e.teil)).map((e) => e.titel);
    pruefe(`${nr}d … die gezeichnete Terrasse kommt nicht noch einmal; Pool, Weg und die Terrasse aus Kies kommen wie sonst (dazu der Stellplatz – sonst nichts Befestigtes)`, inTerrasse <= 0.5 && uebrig.every((x) => titel.filter((y) => y === x).length === 1) && befestigt.length === 3, J({ inTerrasse, uebrig }));
    // (der Plan selbst bleibt, wie er war)
    pruefe(`${nr}e … Haus, Beet und Terrasse im Plan sind unverändert`, J(g.objekte.map((o) => [o.typ, o.coords])) === J([HAUS, BEET, TERRASSE].map((o) => [o.typ, o.coords])));
    return { g, offen };
  }
  await teil(13, 'Was schon eingezeichnet ist, wird nicht noch einmal erkannt: gezeichnetes Beet und Terrasse im Winterbild (Desktop)', {}, async (page) => {
    const { g, offen } = await wasSchonEingezeichnetIst(page, { nr: 'BK1', worker: true });
    listeMitWorker = offen.map((v) => [v.rang, v.objekt.typ, v.objekt.coords]);
    const b = await page.bekannt();
    pruefe('BK1f … der Worker bekam dafür genau bekanntAusPlan des Plans, alle vier Listen: Rasen (Haus, Beet, Terrasse), Befestigtes (Haus), Pool (Haus), Beete (das Beet)', gleichBekannt(b, FV.bekanntAusPlan(g.objekte)) && J(['rasen', 'befestigt', 'pool', 'beete'].map((n) => b[n].length)) === J([3, 1, 1, 1]), J(b && Object.fromEntries(Object.entries(b).map(([n, r]) => [n, r.length]))));
    await page.screenshot({ path: 'rw13-beet.png' });
  });
  await teil(14, '… dasselbe ohne Web Worker, in Häppchen (Desktop)', {}, async (page) => {
    const { offen } = await wasSchonEingezeichnetIst(page, { nr: 'BK2', worker: false });
    if (listeMitWorker) pruefe('BK2f … genau dieselben Vorschläge wie mit dem Worker (Nummern, Typen, Umrisse)', J(offen.map((v) => [v.rang, v.objekt.typ, v.objekt.coords])) === J(listeMitWorker), `${offen.length} Vorschläge`);
  }, { ohneWorker: true });

  // =======================================================================
  // Teile 15 bis 19: Die Funde der Abnahme von Schritt 4 (Desktop)
  // =======================================================================
  const offenB = (g) => (g && g.flaechenvorschlaege ? g.flaechenvorschlaege.offen.length : null);
  const offenA = (g) => (g && g.vorschlaege ? g.vorschlaege.offen.length : null);
  // Örtliche Meter → Bildpunkte, aus den vier Seitenlängen des Grundstücks
  // (nur, solange kein Objekt ausgewählt ist und die Karte ruht).
  async function messe(page) {
    const m = await page.evaluate(() => [...document.querySelectorAll('.maplibregl-marker')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { t: e.textContent.trim(), x: r.left + r.width / 2, y: r.top + r.height / 2 }; }));
    const lang = m.filter((e) => e.t === '40 m').map((e) => e.y), kurz = m.filter((e) => e.t === '30 m').map((e) => e.x);
    if (lang.length !== 2 || kurz.length !== 2) throw new Error('Die vier Seitenlängen des Grundstücks sind nicht zu sehen: ' + J(m.map((e) => e.t)));
    const west = Math.min(...kurz), ost = Math.max(...kurz), nord = Math.min(...lang), sued = Math.max(...lang);
    // (Die Seitenlängen stehen auf der Mitte der Seiten.)
    return (x, y) => [west + ((ost - west) * x) / BREITE, sued - ((sued - nord) * y) / TIEFE];
  }
  // „Automatisch ergänzen“, dann den Zauberstab wählen, bevor die Suche fertig
  // ist, und auf ihr Ende warten. Das Kataster, das sie als erstes fragt,
  // antwortet dafür erst, wenn er gewählt ist: Auf einem beschäftigten Rechner
  // war sie sonst manchmal schon vorher fertig, und Teil B wartete gar nicht
  // auf ihn. (Das Luftbild zurückzuhalten hülfe nur bei der ersten Suche: Für
  // jede weitere im selben Editor liegt es schon bereit.)
  const sucheDannZauberstab = async (page) => {
    page.kat.schranke.zu();
    await ergaenze(page); await page.waitForTimeout(100);
    await page.tippe('.chip[data-typ="rasen"]'); await page.waitForTimeout(150);
    await page.tippe('#ed-form-zauber'); await page.waitForTimeout(150);
    page.kat.schranke.auf();
    await page.warteAufSuche(); await page.waitForTimeout(500);
  };

  await teil(15, 'Neu geladen, während Teil B fertig wartet: Seine Vorschläge sind offen (Desktop)', {}, async (page) => {
    const { luft } = await einrichten(page);
    await oeffneGarten(page, [suchGarten(), ohneTeilA()], 'Suchgarten');
    await page.tippe('#ed-auto');
    await page.warteAufKarte(/Vorschlag 1/);
    await antworte(page, GIBT_ES_NICHT);
    await page.warteAufWorker(); await page.waitForTimeout(500);
    await page.reload(); await page.waitForTimeout(1200);
    await oeffneAusListe(page, 'Suchgarten');
    const p1 = { hinweis: await page.hinweis(), pruefen: await page.zeile('ed-pruefen') };
    pruefe('NL1 Neu geladen, während Teil A geprüft wird (1 von 6 beantwortet) und Teil B fertig wartet: „17 Vorschläge sind noch offen – …“, „Vorschläge prüfen (17)“ – vorher fehlten Rasen und Wege ohne ein Wort', p1.hinweis === V.LEISTE.offen(17) && p1.pruefen === V.KNOEPFE.pruefen(17), J(p1));
    await page.tippe(PRUEFEN); await page.waitForTimeout(700);
    const kA = await page.karte();
    for (let i = 0; i < 5; i++) await antworte(page, GIBT_ES_NICHT);
    const kB = await page.karte();
    pruefe('NL2 … „Vorschläge prüfen“: erst die 5 von Teil A, dann „Rasen und Wege: 12 Vorschläge – zählen nach „Stimmt““ – ohne neues Luftbild (es blieb bei einer Anfrage)', !!kA && kA.nummer === 'Vorschlag 2' && !!kB && kB.status === FV.status('start', { gesamt: 12 }) && kB.titel === ES[0].titel && luft.zahl('farbe') === 1, J({ kA, kB, farbe: luft.zahl('farbe') }));
    await antworte(page, SPAETER);
    await page.tippe('#ed-close'); await page.waitForTimeout(600);
    // Dasselbe mit gewähltem Zauberstab
    await oeffneAusListe(page, 'Garten ohne Teil A');
    await sucheDannZauberstab(page);
    const waehrend = { karte: await page.karte(), bilanz: await page.zeile('bilanz-vorschlaege'), verlauf: await page.verlauf(), offenB: offenB(await page.garten('g-ohne-a')) };
    await page.reload(); await page.waitForTimeout(1200);
    await oeffneAusListe(page, 'Garten ohne Teil A');
    const p3 = { hinweis: await page.hinweis(), pruefen: await page.zeile('ed-pruefen') };
    pruefe('NL3 Teil B wartet auf den Zauberstab (im Editor noch nichts: keine Prüf-Karte, keine Zeile „Nicht mitgezählt“, nichts für „Rückgängig“), dann neu geladen: „Rasen und Wege: 12 Vorschläge sind noch offen – …“, „Vorschläge prüfen (12)“', waehrend.karte === null && waehrend.bilanz === '' && waehrend.verlauf === 'aus/aus' && waehrend.offenB === 12 && p3.hinweis === FV.LEISTE.offen(12) && p3.pruefen === V.KNOEPFE.pruefen(12), J({ waehrend, p3 }));
    // Bringt Teil B nichts Neues, wird dafür nichts gespeichert – sonst käme
    // ein leerer Garten in „Meine Gärten“, oder ein unveränderter bekäme ein
    // neues Datum. Alle 12 beantwortet, dann noch einmal gesucht:
    await page.tippe(PRUEFEN); await page.waitForTimeout(700);
    await antworte(page, ALLE);
    for (let i = 0; i < 5; i++) await antworte(page, GIBT_ES_NICHT);
    const vorher = await page.roh('g-ohne-a');
    await sucheDannZauberstab(page);
    const danach = await page.roh('g-ohne-a');
    pruefe('NL4 Noch einmal gesucht, der Zauberstab gewählt, Teil B bringt nichts Neues: Für das Warten wird nichts gespeichert – der Garten Zeichen für Zeichen wie vorher (auch sein Datum)', offenB(JSON.parse(vorher)) === 0 && danach === vorher, J({ vorher: JSON.parse(vorher).geaendert, danach: JSON.parse(danach).geaendert }));
    // … und ein Garten, der noch nicht gespeichert ist, kommt dabei nicht in
    // den Speicher (nachgestellt: sein Eintrag ist weg, der Editor offen).
    await page.tippe('#ed-cancel'); await page.waitForTimeout(400);
    await page.evaluate(() => localStorage.removeItem('gruenriss:garten:g-ohne-a'));
    await sucheDannZauberstab(page);
    pruefe('NL5 … ebenso ein Garten, der noch nicht im Speicher steht: Er kommt dadurch nicht in „Meine Gärten“', (await page.roh('g-ohne-a')) === null);
  });

  await teil(16, 'Über die Grenze A/B zurück: Die letzte Frage neu beantwortet – Teil B kommt wieder (Desktop)', {}, async (page) => {
    const { luft } = await einrichten(page);
    await oeffneGarten(page, [suchGarten(), ohneTeilA()], 'Suchgarten');
    await page.tippe('#ed-auto');
    await page.warteAufKarte(/Vorschlag 1/);
    await page.warteAufWorker(); await page.waitForTimeout(500);
    await teilAAntworten(page);
    const k1 = await page.karte();
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(500);
    const r1 = { karte: await page.karte(), hinweis: await page.hinweis(), offenB: offenB(await page.garten()) };
    pruefe('GR1 Teil A durch, Teil B offen; „Rückgängig“ nimmt sein Eintreffen zurück – die Leiste sagt es: „Die Vorschläge für Rasen und Wege sind zurückgenommen – „Wiederholen“ bringt sie wieder.“', !!k1 && k1.status === FV.status('start', { gesamt: 12 }) && r1.karte === null && r1.offenB === null && r1.hinweis === FV.LEISTE.zurueckgenommen, J(r1));
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(500);
    const r2 = { karte: await page.karte(), bilanz: await page.zeile('bilanz-vorschlaege') };
    await antworte(page, STIMMT); // (vorher „Gibt es nicht“)
    const k3 = await page.karte();
    const g3 = await page.garten();
    pruefe('GR2 … noch einmal „Rückgängig“ (die letzte Antwort auf Teil A), dann anders beantwortet: Teil B kommt von selbst wieder – „Rasen und Wege: 12 Vorschläge – zählen nach „Stimmt““ (vorher war er still weg), ohne neues Luftbild', !!r2.karte && r2.karte.status === 'Zurückgenommen · Vorschlag 6 von 6' && r2.bilanz === V.bilanzZeile(1) && !!k3 && k3.status === FV.status('start', { gesamt: 12 }) && k3.titel === ES[0].titel && offenB(g3) === 12 && g3.vorschlaege.erledigt.length === 6 && luft.zahl('farbe') === 1, J({ r2, k3, offenB: offenB(g3) }));
    // Dasselbe noch einmal: Er kommt nach jeder neuen Antwort, wieder als
    // eigener Schritt.
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(500);
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(500);
    await antworte(page, GIBT_ES_NICHT);
    const k4 = await page.karte();
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(500);
    const g4 = await page.garten();
    pruefe('GR3 … und noch einmal: wieder da, wieder EIN eigener Schritt – „Rückgängig“ nimmt nur ihn zurück (die 6 Antworten auf Teil A bleiben)', !!k4 && k4.status === FV.status('start', { gesamt: 12 }) && offenB(g4) === null && g4.vorschlaege.erledigt.length === 6 && (await page.hinweis()) === FV.LEISTE.zurueckgenommen, J({ k4, offenB: offenB(g4) }));
    await page.tippe('#ed-close'); await page.waitForTimeout(600);
    // Teil B wartet, und die Leiste ist in Ruhe: Offen ist nur ein Baum von
    // Teil A. Er wird selbst gezeichnet (und entfällt), während das Luftbild
    // noch lädt; dann kommt Teil B. „Rückgängig“ nimmt erst Teil B, dann den
    // Baum zurück – der Vorschlag ist wieder offen, Teil B liegt bereit. Im
    // Speicher steht er schon mit; „Plan ansehen“ zählt wie der Editor.
    await page.evaluate(() => {
      const k = 'gruenriss:garten:g-ohne-a';
      const g = JSON.parse(localStorage.getItem(k));
      g.vorschlaege.erledigt.shift(); // (die Antwort auf den ersten Baum)
      localStorage.setItem(k, JSON.stringify(g));
    });
    await page.reload(); await page.waitForTimeout(1200);
    await oeffneAusListe(page, 'Garten ohne Teil A');
    await page.waitForTimeout(400);
    const px = await messe(page);
    luft.schranke.zu(); // (das Luftbild kommt erst, wenn der Baum gezeichnet ist)
    await ergaenze(page); await page.warteAufKarte(/1 Vorschlag/);
    await antworte(page, SPAETER);
    await page.tippe('.chip[data-typ="baum"]'); await page.waitForTimeout(600);
    await page.mouse.click(...px(...HN.wo(HN.ERWARTET.fein[0].teil))); await page.waitForTimeout(600);
    await page.tippe('#ed-confirm');
    luft.schranke.auf();
    await page.warteAufKarte(/Rasen und Wege/); await page.waitForTimeout(600);
    await antworte(page, SPAETER);
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(600);
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(600);
    const g5 = await page.garten('g-ohne-a');
    const p5 = { hinweis: await page.hinweis(), pruefen: await page.zeile('ed-pruefen'), offenA: offenA(g5), offenB: offenB(g5), objekte: g5.objekte.map((o) => o.typ).join(', ') };
    await page.tippe('#ed-plan');
    await page.waitForFunction(() => /noch nicht geprüft/.test(document.getElementById('plan').textContent), null, { timeout: 15000 });
    const blatt = await page.evaluate(() => (document.getElementById('plan').textContent.match(/[\d.]+ Vorschl(?:ag|äge) noch nicht geprüft/) || [''])[0]);
    pruefe('GR6 Teil B liegt wieder bereit, offen ist im Editor nur ein Baum von Teil A („Vorschläge prüfen (1)“): „Plan ansehen“ zählt wie der Editor – „1 Vorschlag noch nicht geprüft“ –, auch wenn die Vorschläge für Rasen und Wege im Speicher schon mit drinstehen', p5.pruefen === V.KNOEPFE.pruefen(1) && p5.offenA === 1 && p5.offenB > 0 && p5.objekte === 'haus' && blatt === '1 Vorschlag noch nicht geprüft', J({ p5, blatt }));
    await page.keyboard.press('Escape'); await page.waitForTimeout(600);
    await page.tippe(PRUEFEN); await page.waitForTimeout(700);
    await antworte(page, GIBT_ES_NICHT);
    const k6 = await page.karte();
    pruefe('GR7 … den Baum beantwortet: Rasen und Wege kommen von selbst wieder', !!k6 && /^Rasen und Wege: 12 Vorschläge/.test(k6.status), J(k6));
  });

  await teil(17, 'Nach „Später“ zurückgenommen: Teil B bleibt weg; halbe Antwort (ohne Infrarot): Der nächste Versuch fragt neu (Desktop)', {}, async (page) => {
    const { luft } = await einrichten(page, { luftbild: 'ohne-cir' });
    await oeffneGarten(page, [suchGarten(), ohneTeilA()], 'Suchgarten');
    await page.tippe('#ed-auto');
    await page.warteAufKarte(/Vorschlag 1/);
    await page.warteAufWorker(); await page.waitForTimeout(500);
    await antworte(page, SPAETER);
    const n = offenB(await page.garten());
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(500);
    const p1 = { hinweis: await page.hinweis(), pruefen: await page.zeile('ed-pruefen'), offenB: offenB(await page.garten()) };
    pruefe('GR4 „Später“ bringt Teil B (Teil A noch offen), „Rückgängig“ nimmt ihn zurück: Die Leiste sagt es, „Vorschläge prüfen (6)“, im Garten nichts mehr von Teil B', n > 0 && p1.hinweis === FV.LEISTE.zurueckgenommen && p1.pruefen === V.KNOEPFE.pruefen(6) && p1.offenB === null, J({ n, p1 }));
    await page.tippe('#ed-close'); await page.waitForTimeout(600);
    const g2 = await page.garten();
    await oeffneAusListe(page, 'Suchgarten');
    pruefe('GR5 … auch nach „Schließen“ und Öffnen bleibt er zurückgenommen: „6 Vorschläge sind noch offen – …“', offenA(g2) === 6 && offenB(g2) === null && (await page.hinweis()) === V.LEISTE.offen(6) && (await page.zeile('ed-pruefen')) === V.KNOEPFE.pruefen(6), await page.hinweis());
    await page.tippe('#ed-close'); await page.waitForTimeout(600);
    // Eine halbe Antwort gilt nur für diesen Versuch.
    await oeffneAusListe(page, 'Garten ohne Teil A');
    const zahl0 = luft.zahl('farbe');
    await ergaenze(page); await page.warteAufKarte(/Rasen und Wege/);
    const k3 = await page.karte();
    await antworte(page, SPAETER);
    luft.modus = 'sommer';
    await ergaenze(page); await page.warteAufSuche(); await page.warteAufKarte(/Rasen und Wege/);
    const k4 = await page.karte();
    const zahl1 = luft.zahl('farbe') - zahl0;
    pruefe('HA1 „Automatisch ergänzen“ ohne Infrarotbild: jeder Rasen einzeln (kein „Alle n übernehmen“). Ist es wieder da, fragt „Automatisch ergänzen“ im selben Editor neu – jetzt „Alle 7 übernehmen“ (vorher blieb es bis „Schließen“ bei 0)', !!k3 && k3.alle === null && !!k4 && k4.alle === FV.KNOEPFE.alle(7) && k4.titel === ES[0].titel && zahl1 === 2, J({ k3, k4, anfragen: zahl1 }));
    await antworte(page, SPAETER);
    await ergaenze(page); await page.warteAufSuche(); await page.warteAufKarte(/Rasen und Wege/);
    pruefe('HA2 … das Vollständige ist gemerkt: Ein drittes „Automatisch ergänzen“ holt kein neues Luftbild', luft.zahl('farbe') - zahl0 === 2 && ((await page.karte()) || {}).alle === FV.KNOEPFE.alle(7), `${luft.zahl('farbe') - zahl0} Anfragen`);
  });

  await teil(18, '„Restfläche als Rasen“ und von Hand Gezeichnetes: Was damit überflüssig ist, entfällt (Desktop)', {}, async (page) => {
    await einrichten(page);
    await oeffneGarten(page, [ohneTeilA()], 'Garten ohne Teil A');
    await page.waitForTimeout(400);
    const px = await messe(page);
    await ergaenze(page); await page.warteAufKarte(/Rasen und Wege/);
    await antworte(page, SPAETER);
    const lies = async () => { const g = await page.garten('g-ohne-a'); return { offen: offenB(g), rasen: g.flaechenvorschlaege.offen.filter((v) => v.objekt.typ === 'rasen').length, kies: g.flaechenvorschlaege.offen.some((v) => v.rang === 12), objekte: g.objekte.map((o) => o.typ + (o.rest ? ' (Rest)' : '')).join(', '), bilanz: await page.zeile('bilanz-vorschlaege') }; };
    const p0 = await lies();
    await page.tippe('.chip[data-typ="rasen"]'); await page.waitForTimeout(200);
    await page.tippe('#ed-rest'); await page.waitForTimeout(700);
    const p1 = await lies();
    pruefe('HZ1 12 Vorschläge offen (7 Rasen), dann „Restfläche als Rasen“: Die 7 Rasen-Vorschläge entfallen, 5 bleiben offen („Nicht mitgezählt: 5 offene Vorschläge“)', p0.offen === 12 && p0.rasen === 7 && p1.offen === 5 && p1.rasen === 0 && p1.objekte === 'haus, rasen (Rest)' && p1.bilanz === V.bilanzZeile(5), J({ p0, p1 }));
    await page.waitForTimeout(600);
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(500);
    const p2 = await lies();
    pruefe('HZ2 … „Rückgängig“: Der Rest-Rasen ist weg, alle 12 sind wieder offen', p2.offen === 12 && p2.rasen === 7 && p2.objekte === 'haus', J(p2));
    // Die Terrasse aus Kies (Vorschlag 12, 34 … 37 m × 2 … 6 m) selbst
    // gezeichnet
    if (await page.sichtbar('#ed-confirm')) { await page.tippe('#ed-confirm'); await page.waitForTimeout(400); }
    await page.tippe('.chip[data-typ="terrasse"]'); await page.waitForTimeout(200);
    await page.tippe('#ed-form-rechteck'); await page.waitForTimeout(700);
    const [x0, y0, x1, y1] = LN.BODEN.kies.rechteck;
    await page.mouse.click(...px(x0, y0)); await page.waitForTimeout(700);
    await page.mouse.click(...px(x1, y1)); await page.waitForTimeout(700);
    const p3 = await lies();
    pruefe('HZ3 Die Terrasse aus Kies (Vorschlag 12) selbst gezeichnet: Genau dieser Vorschlag entfällt, 11 bleiben offen', p3.offen === 11 && !p3.kies && p3.rasen === 7 && p3.objekte === 'haus, terrasse' && p3.bilanz === V.bilanzZeile(11), J(p3));
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(600);
    const p4 = await lies();
    pruefe('HZ4 … „Rückgängig“: Vorschlag 12 ist wieder offen (12)', p4.offen === 12 && p4.kies && p4.objekte === 'haus', J(p4));
  });

  await teil(19, 'Neuladen mitten in „Ändern“ in Teil B: Der Vorschlag, auf den der Rasen gezogen wurde, ist nicht mehr offen (Desktop)', {}, async (page) => {
    await einrichten(page);
    const zwei = [vb('vb-r1', 1, 'rasen', [2, 2, 12, 8], 0.9), vb('vb-r2', 2, 'rasen', [20, 2, 30, 8], 0.9)];
    await oeffneGarten(page, [suchGarten({ objekte: [kopie(HAUS)], flaechenvorschlaege: { stand: '2025-06-18', gesamt: 2, offen: zwei, erledigt: [] } })], 'Suchgarten');
    await page.waitForTimeout(400);
    const px = await messe(page);
    await page.tippe(PRUEFEN); await page.waitForTimeout(700);
    await antworte(page, AENDERN);
    // Das Etikett „… m²“ in der Mitte des Rasens ist der Griff zum
    // Verschieben: 18 m nach Osten, genau auf Vorschlag 2.
    const [mx, my] = px(7, 5);
    const pille = await page.evaluate(([x, y]) => { const e = [...document.querySelectorAll('.maplibregl-marker')].filter((k) => k.getClientRects().length && /m²/.test(k.textContent)).map((k) => { const r = k.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]; return e || null; }, [mx, my]);
    if (!pille || Math.hypot(pille.x - mx, pille.y - my) > 25) throw new Error('Der Rasen hat keine Pille zum Verschieben: ' + J({ pille, mx, my }));
    const weit = px(25, 5)[0] - mx;
    await page.mouse.move(pille.x, pille.y); await page.mouse.down();
    for (let i = 1; i <= 20; i++) { await page.mouse.move(pille.x + (weit * i) / 20, pille.y); await page.waitForTimeout(20); }
    await page.mouse.up(); await page.waitForTimeout(500);
    await page.reload(); await page.waitForTimeout(1200);
    const g = await page.garten();
    const rasen = g.objekte.filter((o) => o.typ === 'rasen');
    const ort = rasen.length === 1 ? oertlich(rasen[0].coords[0]).map((z) => Math.round(z * 10) / 10) : null;
    pruefe('NA1 „Ändern“ auf Rasen 1, auf Vorschlag 2 gezogen, dann die Seite neu geladen (statt „Fertig“): Vorschlag 2 ist nicht mehr offen – wie nach „Fertig“; die Antwort „geaendert“ ist gemerkt, EIN Rasen steht dort', J(g.flaechenvorschlaege.offen.map((v) => v.id)) === J([]) && J(g.flaechenvorschlaege.erledigt.map((e) => e.antwort)) === J(['geaendert']) && !!ort && Math.hypot(ort[0] - 20, ort[1] - 2) < 0.6, J({ offen: g.flaechenvorschlaege.offen.map((v) => v.id), erledigt: g.flaechenvorschlaege.erledigt.map((e) => e.antwort), ort }));
  });

  // =======================================================================
  // Teile 20 bis 23: Funde der Abnahme (Bedienung)
  // =======================================================================
  // In den Teilen 20, 21, 29 und 30 antwortet der Luftbild-Dienst erst, wenn
  // der Test es sagt (luft.schranke) – so steht fest, dass Rasen und Wege noch
  // gesucht werden. Zurückgehalten wird erst nach dem Öffnen des Gartens: Die
  // Luftbild-Zeile hat ihr Datum dann schon.
  // Wie sieht ein Knopf aus? Gesperrt, Deckkraft, Mauszeiger – und wie gut
  // seine Schrift noch zu lesen ist (Kontrast auf der weißen Leiste).
  const aussehen = (page, sel) => page.evaluate((s) => {
    const e = document.querySelector(s); const st = getComputedStyle(e);
    const zahlen = (f) => { const z = f.match(/[\d.]+/g).map(Number); return z.length < 4 ? [...z, 1] : z; };
    const ueber = (vorn, hinten, a) => vorn.slice(0, 3).map((v, i) => v * a + hinten[i] * (1 - a));
    const deck = Number(st.opacity), weiss = [255, 255, 255];
    const g = zahlen(st.backgroundColor), f = zahlen(st.color);
    const innen = ueber(g, weiss, g[3]);
    const licht = (c) => { const [r, gr, b] = c.map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * gr + 0.0722 * b; };
    const [h, d] = [licht(ueber(innen, weiss, deck)), licht(ueber(ueber(f, innen, f[3]), weiss, deck))].sort((a, b) => b - a);
    return { gesperrt: e.disabled, deckkraft: deck, zeiger: st.cursor, kontrast: Math.round(((h + 0.05) / (d + 0.05)) * 10) / 10 };
  }, sel);
  const siehtGesperrtAus = (a) => a.gesperrt && a.deckkraft >= 0.4 && a.deckkraft <= 0.6 && a.zeiger === 'default' && a.kontrast >= 2.4;
  // Der Garten „ohne Teil A“ – nur diese Funde von Teil A (Nummern in
  // ERWARTET.fein, ab 0) sind noch nicht beantwortet.
  const nurOffen = (nummern, mehr = {}) => { const g = ohneTeilA(mehr); g.vorschlaege.erledigt = g.vorschlaege.erledigt.filter((_, i) => !nummern.includes(i)); return g; };

  await teil(20, 'Teil A ist durch, Rasen und Wege werden noch gesucht: Die Leiste sagt es (iPhone 13)', { ...devices['iPhone 13'] }, async (page) => {
    const { luft } = await einrichten(page);
    await oeffneGarten(page, [suchGarten(), nurOffen([0, 1, 2], { id: 'g-drei', name: 'Garten mit dreien' })], 'Suchgarten');
    luft.schranke.zu();
    await page.tippe('#ed-auto');
    await page.waitForTimeout(400);
    const waehrend = await aussehen(page, '#ed-auto');
    pruefe('LS1 „Automatisch erfassen“ sieht während der Suche gesperrt aus: blass, kein Mausfinger, die Schrift noch zu lesen', siehtGesperrtAus(waehrend), J(waehrend));
    await page.warteAufKarte(/Vorschlag 1/);
    await teilAAntworten(page);
    const l1 = { karte: await page.karte(), hinweis: await page.hinweis(), knopf: await aussehen(page, '#ed-ergaenzen') };
    pruefe('LS2 Alles von Teil A beantwortet, das Luftbild ist noch nicht da: „Alle Vorschläge geprüft: 3 übernommen, 3 verworfen. Suche Rasen und Wege im Luftbild …“', l1.karte === null && l1.hinweis === zusammen(V.LEISTE.allesGeprueft(3, 3), FV.LEISTE.sucheRasen), l1.hinweis);
    pruefe('LS2 … „Automatisch ergänzen“ ist gesperrt und sieht auch so aus', siehtGesperrtAus(l1.knopf), J(l1.knopf));
    await page.screenshot({ path: 'rw20-suche-laeuft.png' });
    luft.schranke.auf();
    await page.warteAufKarte(/Rasen und Wege/);
    pruefe('LS2 … dann kommt das Luftbild: Die Prüfung von Rasen und Wegen beginnt von selbst', (await page.karte()).status === FV.status('start', { gesamt: 12 }), J(await page.karte()));
    // Dasselbe nach „Alle n übernehmen“ (nur die drei sicheren sind offen).
    await antworte(page, SPAETER);
    await page.tippe('#ed-close'); await page.waitForTimeout(700);
    await oeffneAusListe(page, 'Garten mit dreien');
    luft.schranke.zu();
    await ergaenze(page);
    await page.warteAufKarte(/Vorschlag 1/);
    await antworte(page, ALLE);
    const l2 = { karte: await page.karte(), hinweis: await page.hinweis() };
    pruefe('LS3 Ebenso nach „Alle 3 übernehmen“: „3 Vorschläge übernommen – „Rückgängig“ nimmt sie zurück. Suche Rasen und Wege im Luftbild …“', l2.karte === null && l2.hinweis === zusammen(V.LEISTE.alleUebernommen(3), FV.LEISTE.sucheRasen), J(l2));
    luft.schranke.auf();
    await page.warteAufKarte(/Rasen und Wege/);
    await antworte(page, SPAETER);
    const danach = await page.evaluate(() => { const e = document.getElementById('ed-ergaenzen'); return { gesperrt: e.disabled, deckkraft: getComputedStyle(e).opacity }; });
    pruefe('LS3 … nach der Suche ist „Automatisch ergänzen“ wieder bedienbar und nicht mehr blass; die Leiste nennt die Suche nicht mehr', !danach.gesperrt && danach.deckkraft === '1' && !(await page.hinweis()).includes(FV.LEISTE.sucheRasen), J({ danach, hinweis: await page.hinweis() }));
  });

  await teil(21, 'Teil A findet nichts Neues: Die Leiste sagt das erst, wenn auch Rasen und Wege gesucht sind (Desktop)', {}, async (page) => {
    const { luft, hoehen } = await einrichten(page);
    await oeffneGarten(page, [ohneTeilA(), suchGarten(), suchGarten({ id: 'g-leer', name: 'Leerer Garten' })], 'Garten ohne Teil A');
    // Alles, was die Leiste nacheinander sagt.
    await page.evaluate(() => { window.__saetze = []; const e = document.getElementById('ed-hint'); new MutationObserver(() => window.__saetze.push(e.textContent)).observe(e, { childList: true, characterData: true, subtree: true }); });
    const saetze = () => page.evaluate(() => window.__saetze.splice(0));
    luft.schranke.zu();
    await ergaenze(page);
    await page.warteAufHinweis(FV.LEISTE.sucheRasen);
    await page.waitForTimeout(400);
    const h1 = await page.hinweis();
    luft.schranke.auf();
    await page.warteAufKarte(/Rasen und Wege/);
    const s1 = await saetze();
    pruefe('LS4 Bäume und Hecken sind alle schon geprüft: Solange Rasen und Wege gesucht werden, steht allein „Suche Rasen und Wege im Luftbild …“ da – nie „Nichts Neues gefunden …“ davor; dann kommen 12 Vorschläge', h1 === FV.LEISTE.sucheRasen && !s1.some((x) => x.includes('Nichts Neues')) && (await page.karte()).status === FV.status('start', { gesamt: 12 }), J({ h1, s1 }));
    await antworte(page, SPAETER);
    // Ein leerer Garten, ein Haus im Kataster, das Höhenmodell ganz flach:
    // Der Satz zu Teil A stimmte schon jetzt – mit „Suche Rasen und Wege …“
    // dahinter wäre er aber zu lang für die Leiste (siehe zusammen).
    await page.tippe('#ed-close'); await page.waitForTimeout(700);
    hoehen.modus = 'flach';
    await oeffneAusListe(page, 'Suchgarten');
    luft.schranke.zu();
    await page.tippe('#ed-auto');
    await page.warteAufHinweis(FV.LEISTE.sucheRasen);
    const h2 = await page.hinweis();
    pruefe('LS5 „Automatisch erfassen“ mit einem Haus im Kataster, sonst nichts: Während der Suche allein „Suche Rasen und Wege im Luftbild …“ (mit „1 Gebäude … hat das Höhenmodell nicht gefunden.“ davor wäre es zu lang)', h2 === FV.LEISTE.sucheRasen && h2 === zusammen(V.LEISTE.nichtsGefunden(1), FV.LEISTE.sucheRasen), h2);
    luft.schranke.auf();
    await page.warteAufKarte(/Rasen und Wege/);
    await antworte(page, SPAETER);
    // Ganz leer: auch im Kataster nichts – und am Ende kein Luftbild.
    await page.tippe('#ed-close'); await page.waitForTimeout(700);
    page.kat.antwort = () => '<?xml version="1.0"?><wfs:FeatureCollection xmlns:wfs="http://www.opengis.net/wfs/2.0" xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:ave="urn:ave"></wfs:FeatureCollection>';
    await oeffneAusListe(page, 'Leerer Garten');
    luft.modus = 'aus'; luft.schranke.zu(); // (nicht abrufbar – das erfährt die Seite erst, wenn die Schranke aufgeht)
    await saetze();
    await page.tippe('#ed-auto');
    await page.warteAufHinweis(FV.LEISTE.sucheRasen);
    await page.waitForTimeout(400);
    const h3 = await page.hinweis();
    const s3 = await saetze();
    luft.schranke.auf();
    await page.warteAufSuche(); await page.waitForTimeout(400);
    const h4 = await page.hinweis();
    pruefe('LS6 Leerer Garten ohne Gebäude, nichts im Höhenmodell: Während der Suche allein „Suche Rasen und Wege im Luftbild …“ – nicht schon „… nichts zu finden – jetzt selbst einzeichnen.“', h3 === FV.LEISTE.sucheRasen && !s3.some((x) => x.includes('selbst einzeichnen')), J({ h3, s3 }));
    pruefe('LS6 … am Ende, weil das Luftbild nicht abrufbar war: „Das Luftbild ist gerade nicht abrufbar – Rasen und Wege bitte später noch einmal.“ (im leeren Garten ohne Rat zu „Automatisch ergänzen“)', h4 === FV.LEISTE.nichtErreichbarLeer && h4 === zusammen(V.LEISTE.nichtsGefunden(0), FV.LEISTE.nichtErreichbarLeer), h4);
  });

  await teil(22, 'Übergang zu Rasen und Wegen: Der nächste Tipp an derselben Stelle übernimmt nicht gleich alle (iPhone 13)', { ...devices['iPhone 13'] }, async (page) => {
    await einrichten(page);
    const namen = ['Takt eins', 'Takt zwei', 'Takt drei'];
    await oeffneGarten(page, namen.map((name, i) => nurOffen([0], { id: `g-takt-${i + 1}`, name })), namen[0]);
    // Tipps mit vorgegebenen Zeitstempeln (Sekunden nach dem ersten) – so
    // hängt der Abstand nicht davon ab, wie beschäftigt die Seite gerade ist
    // (wie page.doppeltipp im Test „zeichnen“).
    const cdp = await page.context().newCDPSession(page);
    const beginne = () => { const t0 = Date.now() / 1000; return async ([x, y], nach) => {
      const warten = (t0 + nach) * 1000 - Date.now();
      if (warten > 0) await page.waitForTimeout(warten);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }], timestamp: t0 + nach });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: t0 + nach });
    }; };
    const mitte = (sel) => page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
    const unter = ([x, y]) => page.evaluate(([px, py]) => { const k = document.elementFromPoint(px, py).closest('button'); return k ? k.id : null; }, [x, y]);
    const rasen = async (id) => (await page.garten(id)).objekte.filter((o) => o.typ === 'rasen').length;
    // Ein Garten, in dem von Teil A nur noch ein Baum offen ist – und Teil B
    // schon bereitliegt.
    const zumLetztenVonA = async () => { const n = (await page.arbeiter()).length; await ergaenze(page); await page.warteAufKarte(/Vorschlag 1/); await page.waitForFunction((k) => window.__arbeiter.length > k && window.__arbeiter[window.__arbeiter.length - 1].antwort !== null, n, { timeout: 25000 }); await page.waitForTimeout(700); };

    await zumLetztenVonA();
    const ort = await mitte(STIMMT);
    let tipp = beginne();
    await tipp(ort, 0);
    await page.warteAufKarte(/Rasen und Wege/, 5000);
    const drunter = await unter(ort);
    await tipp(ort, 0.7);
    await page.waitForTimeout(300);
    const u1 = { karte: await page.karte(), rasen: await rasen('g-takt-1') };
    pruefe('UE1 „Stimmt“ auf den letzten Vorschlag von Teil A – darunter liegt jetzt „Alle 7 übernehmen“; ein Tipp an derselben Stelle nach 0,7 s zählt nicht: kein Rasen im Plan, die Karte bleibt bei Vorschlag 1', drunter === 'pk-alle' && !!u1.karte && u1.karte.nummer === 'Vorschlag 1' && u1.karte.alle === FV.KNOEPFE.alle(7) && u1.rasen === 0, J({ drunter, ...u1 }));
    // Ein neuer erster Tipp ist er damit auch nicht: Nach 1,1 s zählt er.
    await tipp(ort, 1.1);
    await page.waitForTimeout(500);
    pruefe('UE2 … nach 1,1 s zählt ein Tipp dort: 7 Rasen im Plan', (await rasen('g-takt-1')) === 7, String(await rasen('g-takt-1')));

    await antworte(page, SPAETER);
    await page.tippe('#ed-close'); await page.waitForTimeout(700);
    await oeffneAusListe(page, namen[1]);
    await zumLetztenVonA();
    const ort2 = await mitte(STIMMT);
    tipp = beginne();
    await tipp(ort2, 0);
    await page.warteAufKarte(/Rasen und Wege/, 5000);
    const daneben = [ort2[0] + 16, ort2[1]];
    const drunter2 = await unter(daneben);
    await tipp(daneben, 0.7);
    await page.waitForTimeout(500);
    pruefe('UE3 Ein Tipp an anderer Stelle (16 Bildpunkte daneben) zählt sofort: „Alle 7 übernehmen“ nach 0,7 s – 7 Rasen im Plan', drunter2 === 'pk-alle' && (await rasen('g-takt-2')) === 7, J({ drunter2, rasen: await rasen('g-takt-2') }));

    await antworte(page, SPAETER);
    await page.tippe('#ed-close'); await page.waitForTimeout(700);
    await oeffneAusListe(page, namen[2]);
    await zumLetztenVonA();
    tipp = beginne();
    await tipp(await mitte(STIMMT), 0);
    // (Die Tastatur im selben Augenblick, in dem die Karte kommt – in der
    // Seite selbst, damit die Sperre sicher noch gilt.)
    await page.evaluate(() => new Promise((fertig) => { const warte = () => { const k = document.getElementById('pk-alle'); if (k.getClientRects().length && /Rasen und Wege/.test(document.getElementById('pk-status').textContent)) { k.click(); fertig(); } else setTimeout(warte, 10); }; warte(); }));
    await page.waitForTimeout(500);
    pruefe('UE4 Mit der Tastatur (Klick ohne Zeiger, Zählung 0) zählt „Alle 7 übernehmen“ sofort', (await rasen('g-takt-3')) === 7, String(await rasen('g-takt-3')));
    await cdp.detach();
  });

  await teil(23, 'Ohne Infrarot alles beantwortet: Der Satz am Ende stimmt auch dann (Desktop)', {}, async (page) => {
    const { luft } = await einrichten(page, { luftbild: 'ohne-cir' });
    await oeffneGarten(page, [ohneTeilA(), ohneTeilA({ id: 'g-versatz', name: 'Garten mit Versatz' })], 'Garten ohne Teil A');
    const allesVerwerfen = async () => { let n = 0; while (n < 40 && (await page.karte())) { await antworte(page, GIBT_ES_NICHT); n++; } return n; };
    await ergaenze(page); await page.warteAufKarte(/Rasen und Wege/);
    const n1 = await allesVerwerfen();
    const h1 = await page.hinweis();
    pruefe('LS7 Ohne Infrarot, alles beantwortet: „Das Infrarotbild ist gerade nicht abrufbar – darum kommen Rasenflächen nur einzeln.“ (mit „Rasen und Wege geprüft: …“ davor wäre es zu lang)', n1 > 0 && h1 === `Das Infrarotbild ist gerade nicht abrufbar – darum kommen Rasenflächen nur einzeln.`, h1);
    await page.tippe('#ed-close'); await page.waitForTimeout(700);
    luft.modus = 'versatz';
    await oeffneAusListe(page, 'Garten mit Versatz');
    await ergaenze(page); await page.warteAufKarte(/Rasen und Wege/);
    const n2 = await allesVerwerfen();
    const h2 = await page.hinweis();
    pruefe('LS7 … ebenso, wenn es nicht genau zum Farbbild passt', n2 > 0 && h2 === `Das Infrarotbild passt nicht genau zum Farbbild – darum kommen Rasenflächen nur einzeln.`, h2);
  });

  // =======================================================================
  // Teil 29: Neuladen mitten in „Ändern“, während Teil B gerade fertig wurde
  // -----------------------------------------------------------------------
  // Was von außen kommt, wartet auch, solange „Ändern“ läuft. Neu geladen
  // (am iPhone tut Safari das oft) war Teil B dann weg, ohne ein Wort.
  // =======================================================================
  await teil(29, 'Neu geladen mitten in „Ändern“, während die Suche gerade etwas gefunden hat: Diese Vorschläge sind offen (Desktop)', {}, async (page) => {
    const { luft, hoehen } = await einrichten(page);
    await oeffneGarten(page, [suchGarten()], 'Suchgarten');
    luft.schranke.zu();
    await page.tippe('#ed-auto');
    await page.warteAufKarte(/Vorschlag 1/);
    await antworte(page, AENDERN);
    const vorher = { verlauf: await page.verlauf(), hinweis: await page.hinweis(), offenB: offenB(await page.garten()) };
    luft.schranke.auf();
    await page.warteAufWorker(); await page.waitForTimeout(600);
    const g1 = await page.garten();
    const jetzt = { verlauf: await page.verlauf(), hinweis: await page.hinweis() };
    pruefe('NB1 „Ändern“ läuft (Teil A), Teil B wird fertig: Seine 12 Vorschläge stehen gleich im gespeicherten Garten, die 5 übrigen von Teil A ebenso – im Editor ändert sich nichts', vorher.offenB === null && offenB(g1) === 12 && offenA(g1) === 5 && jetzt.verlauf === vorher.verlauf && jetzt.hinweis === vorher.hinweis && (await page.karte()) === null, J({ vorher, jetzt, offenB: offenB(g1), offenA: offenA(g1) }));
    await page.reload(); await page.waitForTimeout(1200);
    await oeffneAusListe(page, 'Suchgarten');
    const p2 = { hinweis: await page.hinweis(), pruefen: await page.zeile('ed-pruefen') };
    pruefe('NB2 … neu geladen: „17 Vorschläge sind noch offen – …“, „Vorschläge prüfen (17)“ – vorher waren es nur die 5 von Teil A', p2.hinweis === V.LEISTE.offen(17) && p2.pruefen === V.KNOEPFE.pruefen(17), J(p2));
    // Dasselbe, wenn „Ändern“ in Teil B läuft (ein Vorschlag von früher,
    // geprüft, während die neue Suche noch rechnet): Die Antwort darauf geht
    // mit – so, wie „Fertig“ sie hinterließe.
    await page.tippe('#ed-close'); await page.waitForTimeout(600);
    const frueher = vb('vb-t', 1, 'terrasse', [30, 20, 36, 24], 0.8);
    await page.evaluate((g) => localStorage.setItem('gruenriss:garten:' + g.id, JSON.stringify(g)), ohneTeilA({ flaechenvorschlaege: { stand: '2025-06-18', gesamt: 1, offen: [frueher], erledigt: [] } }));
    await page.reload(); await page.waitForTimeout(1200);
    await oeffneAusListe(page, 'Garten ohne Teil A');
    luft.schranke.zu();
    await ergaenze(page); await page.warteAufHinweis(FV.LEISTE.sucheRasen);
    await page.tippe(PRUEFEN); await page.waitForTimeout(700);
    const k3 = await page.karte();
    await antworte(page, AENDERN);
    const v3 = offenB(await page.garten('g-ohne-a'));
    luft.schranke.auf();
    await page.warteAufWorker(); await page.waitForTimeout(600);
    const g3 = await page.garten('g-ohne-a');
    const b3 = g3.flaechenvorschlaege;
    pruefe('NB3 „Ändern“ läuft in Teil B (ein Vorschlag von früher), die neue Suche wird fertig: Im gespeicherten Garten stehen die neuen Vorschläge – und die Antwort auf den alten („stimmt“, noch nichts geändert) mit seiner Terrasse im Plan', !!k3 && k3.titel.startsWith('Terrasse') && v3 === 0 && b3.offen.length > 5 && b3.erledigt.length === 1 && b3.erledigt[0].antwort === 'stimmt' && g3.objekte.map((o) => o.typ).join() === 'haus,terrasse', J({ karte: k3 && k3.titel, vorher: v3, offen: b3.offen.length, erledigt: b3.erledigt, objekte: g3.objekte.map((o) => o.typ) }));
    // Und mit einem neuen Teil A: Von früher ist ein Baum offen. Während die
    // neue Suche noch auf die Höhen wartet, wird er mit „Ändern“ geöffnet –
    // dann kommen Bäume und Hecken (und danach Rasen und Wege).
    const krone = HN.SZENE.kuppelBaum;
    const juni = { quelle: 'hoehenmodell', stand: '2024-06-29' };
    const baum = { id: 'va-alt', rang: 1, quelle: 'hoehenmodell', sicherheit: 0.9, merkmale: [], ort: lngLat([krone.x, krone.y]), objekt: { typ: 'baum', art: 'kreis', center: lngLat([krone.x, krone.y]), radius: 3.2, hoehe: 8, herkunft: juni } };
    await page.evaluate((g) => localStorage.setItem('gruenriss:garten:' + g.id, JSON.stringify(g)), suchGarten({ objekte: [kopie(HAUS)], vorschlaege: { stand: juni.stand, genau: 'fein', gesamt: 1, offen: [baum], erledigt: [] } }));
    await page.reload(); await page.waitForTimeout(1200);
    await oeffneAusListe(page, 'Suchgarten');
    hoehen.schranke.zu();
    await ergaenze(page); await page.warteAufHinweis(V.LEISTE.sucheErgaenzen);
    await page.tippe(PRUEFEN); await page.waitForTimeout(700);
    await antworte(page, AENDERN);
    const v4 = await page.garten();
    hoehen.schranke.auf();
    await page.warteAufWorker(); await page.waitForTimeout(600);
    const g4 = await page.garten();
    const stand4 = (g) => ({ objekte: g.objekte.map((o) => o.typ).join(), offenA: offenA(g), antworten: g.vorschlaege.erledigt.map((e) => `${e.typ}: ${e.antwort}`).join(), offenB: offenB(g) });
    pruefe('NB4 „Ändern“ läuft (ein Baum von früher), eine neue Suche findet Bäume und Hecken: Ihre 5 weiteren Vorschläge und die 12 für Rasen und Wege stehen gleich im gespeicherten Garten, dazu die Antwort auf den Baum – vorher nur die 12', offenA(v4) === 0 && J(stand4(g4)) === J({ objekte: 'haus,baum', offenA: 5, antworten: 'baum: stimmt', offenB: 12 }), J({ vorher: stand4(v4), jetzt: stand4(g4) }));
    await page.reload(); await page.waitForTimeout(1200);
    await oeffneAusListe(page, 'Suchgarten');
    const p4 = { hinweis: await page.hinweis(), pruefen: await page.zeile('ed-pruefen') };
    pruefe('NB4 … neu geladen: „17 Vorschläge sind noch offen – …“, „Vorschläge prüfen (17)“', p4.hinweis === V.LEISTE.offen(17) && p4.pruefen === V.KNOEPFE.pruefen(17), J(p4));
  });

  // =======================================================================
  // Teil 30: Was Vorlese-Programme von Suche und Prüfung hören
  // -----------------------------------------------------------------------
  // Der Hinweis der Leiste ist kein Ansagebereich; was die Suche tut und wie
  // die Prüfung endet, schreibt der Editor zusätzlich nach #ed-ansage (siehe
  // sageAn in src/editor.js). Die Prüf-Karte sagt ihre Statuszeile selbst an
  // (#pk-status, role="status").
  // =======================================================================
  await teil(30, 'Was Vorlese-Programme von Suche und Prüfung hören (Desktop)', {}, async (page) => {
    // Mitschreiben, was in den Ansagebereich kommt – auch, was nur einen
    // Augenblick darin steht.
    await page.addInitScript(() => {
      window.__gehoert = [];
      document.addEventListener('DOMContentLoaded', () => {
        const bereich = document.getElementById('ed-ansage');
        const lies = (aenderungen) => aenderungen.forEach((a) => (a.type === 'childList' ? a.addedNodes : [a.target]).forEach((n) => { if (n.textContent) window.__gehoert.push(n.textContent); }));
        if (bereich) new MutationObserver(lies).observe(bereich, { childList: true, characterData: true, subtree: true });
      });
    });
    // Das Gehörte seit dem letzten Mal. Angesagt wird eine Zehntelsekunde
    // später – darum erst kurz warten; muss etwas zu hören sein (mindestens
    // so viele Ansagen), bis es da ist (auf einem ausgelasteten Rechner
    // dauert das auch einmal länger).
    const gehoert = async (mindestens = 0) => {
      await page.waitForFunction((n) => window.__gehoert.length >= n, mindestens, { timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(300);
      return page.evaluate(() => window.__gehoert.splice(0));
    };
    // … und nach mehreren Sätzen hintereinander: bis dieser zu hören war.
    const gehoertBis = async (satz) => {
      await page.waitForFunction((t) => window.__gehoert[window.__gehoert.length - 1] === t, satz, { timeout: 5000 }).catch(() => {});
      return gehoert();
    };
    const gleich = (a, b) => J(a) === J(b);
    const { luft, hoehen } = await einrichten(page);
    await oeffneGarten(page, [suchGarten()], 'Suchgarten');
    await gehoert();

    // Jeder Dienst antwortet erst, wenn der Satz davor zu hören war.
    page.kat.schranke.zu(); hoehen.schranke.zu(); luft.schranke.zu();
    await page.tippe('#ed-auto');
    const suche = await gehoert(1); page.kat.schranke.auf();
    suche.push(...(await gehoert(1))); hoehen.schranke.auf();
    await page.warteAufKarte(/Vorschlag 1/); suche.push(...(await gehoert()));
    pruefe('VO1 „Automatisch erfassen“: Zu hören ist, wie weit die Suche ist – „Erfasse amtliche Gebäude …“, dann „1 Gebäude aus dem Kataster übernommen. Suche jetzt Bäume, …“', gleich(suche, [V.LEISTE.erfasse, V.LEISTE.sucheNachKataster(1)]), J(suche));

    await antworte(page, ALLE); await antworte(page, GIBT_ES_NICHT); await antworte(page, GIBT_ES_NICHT);
    const waehrend = await gehoert(); const status = (await page.karte()).status;
    await antworte(page, GIBT_ES_NICHT);
    const satzA = await page.hinweis(); const endeA = await gehoert(1);
    pruefe('VO2 Solange die Prüf-Karte offen ist, sagt nur ihre Statuszeile etwas; ist Teil A durch, ist das zu hören – und dass Rasen und Wege noch gesucht werden', gleich(waehrend, []) && !!status && gleich(endeA, [satzA]) && satzA === zusammen(V.LEISTE.allesGeprueft(3, 3), FV.LEISTE.sucheRasen), J({ waehrend, status, endeA }));

    luft.schranke.auf(); await page.warteAufKarte(/Rasen/, 30000); await page.waitForTimeout(400);
    const beimEintreffen = await gehoert();
    await page.tippe(SPAETER); await page.waitForTimeout(600); const spaeter = await gehoert(1);
    pruefe('VO3 „Später“: „12 Vorschläge sind noch offen – …“ ist zu hören (beim Eintreffen von Teil B sprach nur die Prüf-Karte)', gleich(beimEintreffen, []) && gleich(spaeter, [FV.LEISTE.offen(12)]), J({ beimEintreffen, spaeter }));

    await page.tippe(PRUEFEN); await page.waitForTimeout(700); await antworte(page, ALLE);
    for (let i = 0; i < 5; i++) await antworte(page, GIBT_ES_NICHT);
    const satzB = await page.hinweis(); const endeB = await gehoert(1);
    pruefe('VO4 Alles beantwortet: Das Ende der Prüfung ist zu hören („Rasen und Wege geprüft: …“)', gleich(endeB, [satzB]) && satzB === FV.LEISTE.allesGeprueft(7, 5), J(endeB));

    // Danach zeigt die Leiste wieder ihren gewöhnlichen Hinweis – der Bereich
    // ist leer. (Ein Typ gewählt und wieder abgewählt.)
    await page.tippe('.chip[data-typ="beet"]'); await page.waitForTimeout(600); await page.tippe('.chip[data-typ="beet"]'); await page.waitForTimeout(600);
    const gewoehnlich = await gehoert();
    // „Automatisch ergänzen“ bis zum Ende der Suche – auch hier antwortet das
    // Kataster erst, wenn der erste Satz zu hören war. Rückgabe: was am Ende
    // in der Leiste steht und alles, was zu hören war.
    const hoereErgaenzen = async () => {
      page.kat.schranke.zu(); await ergaenze(page);
      const gesagt = await gehoert(1); page.kat.schranke.auf();
      await page.warteAufSuche(30000);
      const satz = await page.hinweis();
      return [satz, [...gesagt, ...(await gehoertBis(satz))]];
    };
    const [satzC, nichts] = await hoereErgaenzen();
    pruefe('VO5 „Automatisch ergänzen“ ohne etwas Neues: „Suche Bäume, …“, „Suche Rasen und Wege …“ und am Ende „Nichts Neues gefunden – …“ – jeder Satz einmal, der gewöhnliche Hinweis davor nicht', gleich(gewoehnlich, []) && nichts[0] === V.LEISTE.sucheErgaenzen && nichts[nichts.length - 1] === V.LEISTE.nichtsNeues && satzC === V.LEISTE.nichtsNeues && new Set(nichts).size === nichts.length && nichts.every((t) => [V.LEISTE.sucheErgaenzen, FV.LEISTE.sucheRasen, V.LEISTE.nichtsNeues].includes(t)), J(nichts));

    // Das Kataster schickt nur eine Fehlerseite: Auch das ist zu hören.
    page.erlaubt.push(/Die Antwort ist keine Liste von Gebäuden/);
    page.kat.antwort = () => '<html>Wartung</html>';
    const [satzD, fehler] = await hoereErgaenzen();
    pruefe('VO6 Das Kataster ist nicht erreichbar: Die Meldung ist zu hören', gleich(fehler, [V.LEISTE.sucheErgaenzen, satzD]) && /Kataster/.test(satzD), J(fehler));

    // Ganz ohne Netz scheitert die Anfrage sofort – so schnell, dass „Suche
    // Bäume, …“ gar nicht erst zu hören ist. Beim zweiten Druck stand die
    // Meldung schon im Bereich: Früher war dann nichts zu hören.
    page.erlaubt.push(/kein Netz/);
    await page.evaluate(() => { window.fetch = () => Promise.reject(new TypeError('kein Netz')); });
    const ohneNetz = [];
    for (let i = 0; i < 2; i++) { await ergaenze(page); await page.warteAufSuche(30000); ohneNetz.push((await gehoertBis(satzD)).filter((t) => t !== V.LEISTE.sucheErgaenzen)); }
    pruefe('VO7 … ohne Netz zweimal gedrückt, die Anfrage scheitert sofort: Beide Male ist die Meldung zu hören', ohneNetz.every((da) => gleich(da, [satzD])) && (await page.hinweis()) === satzD, J(ohneNetz));
  });

  // =======================================================================
  // Teil 24: Eine breite Hecke steht schon im Plan (Desktop)
  // =======================================================================
  // Die Hecke der Szene an der Ostgrenze, 1,6 m breit, und eine zweite an der
  // Südgrenze, 3 m breit. Das Luftbild des Nachbaus zeigt unter beiden Grün –
  // der vorgeschlagene Rasen reicht also unter sie.
  await teil(24, 'Breite Hecken im Plan: Rasen und Wege daneben, die Flächenbilanz zählt nichts doppelt (Desktop)', {}, async (page) => {
    await einrichten(page);
    const he = HN.SZENE.hecke;
    const OST = { id: 'hecke-ost', typ: 'hecke', art: 'linie', breite: 1.6, coords: [lngLat([he.x, he.y0]), lngLat([he.x, he.y1])] };
    const SUED = { id: 'hecke-sued', typ: 'hecke', art: 'linie', breite: 3, coords: [lngLat([8, 1.5]), lngLat([30, 1.5])] };
    await oeffneGarten(page, [ohneTeilA({ id: 'g-hecken', name: 'Garten mit Hecken', objekte: [kopie(HAUS), OST, SUED] })], 'Garten mit Hecken');
    await ergaenze(page); await page.warteAufKarte(/Rasen und Wege/);
    const geh = await page.gehoelz();
    const breiten = geh ? geh.linien.map((l) => l.breite).sort() : [];
    pruefe('HB1 „Automatisch ergänzen“ mit zwei breiten Hecken im Plan (1,6 m und 3 m): Der Rechnung geht ihre wirkliche Breite mit („gehoelz“ – sie sind nie ein abgestelltes Auto)', breiten.includes(1.6) && breiten.includes(3), J(breiten));
    const g0 = await page.garten('g-hecken');
    const titel = g0.flaechenvorschlaege.offen.map((v) => FV.titel(v));
    pruefe('HB2 … dieselben 12 Vorschläge wie ohne die Hecken – eine breite Hecke am Rand stört Rasen und Wege nicht', J(titel) === J(ES.map((e) => e.titel)), J(titel));
    await antworte(page, ALLE); await antworte(page, SPAETER);
    const g = await page.garten('g-hecken');
    // Was ist Grün? Der übernommene Rasen und die beiden Bänder zusammen,
    // jede Stelle einmal – nachgezählt auf einem feinen, krummen Gitter (die
    // Kanten des Rasens liegen oft genau auf vollen 0,1 m), ohne Haus.
    const S = 0.0731;
    const rasen = g.objekte.filter((o) => o.typ === 'rasen').map((o) => o.coords.map(oertlich));
    const haus = HAUS.coords.map(oertlich);
    const imBand = ([x, y]) => [OST, SUED].some((o) => { const [a, b] = o.coords.map(oertlich); const l2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2; const t0 = Math.min(1, Math.max(0, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l2)); return Math.hypot(x - a[0] - t0 * (b[0] - a[0]), y - a[1] - t0 * (b[1] - a[1])) <= o.breite / 2; });
    let gruen = 0, doppelt = 0;
    for (let x = S / 2; x < BREITE; x += S) for (let y = S / 2; y < TIEFE; y += S) {
      if (imRing([x, y], haus)) continue;
      const r = rasen.some((k) => imRing([x, y], k)), b = imBand([x, y]);
      if (r || b) gruen += S * S;
      if (r && b) doppelt += S * S;
    }
    const werte = await page.evaluate(() => [...document.querySelectorAll('#bilanz-liste .bilanz__zeile')].filter((z) => z.getClientRects().length).map((z) => ({ gruppe: z.dataset.gruppe, qm: Number(z.querySelector('.bilanz__qm').textContent.replace(/[^0-9]/g, '')), prozent: Number(z.querySelector('.bilanz__prozent').textContent.replace(/[^0-9]/g, '')) })));
    const angezeigt = (werte.find((z) => z.gruppe === 'gruen') || {}).qm;
    pruefe('HB3 „Alle 7 übernehmen“: In der Flächenbilanz zählt „Grün“ Rasen und Hecken zusammen, wo beide liegen nur einmal (auf 2 m² nachgezählt); die Zeilen ergeben 1.200 m² und 100 %', Math.abs(angezeigt - gruen) <= 2 && doppelt > 20 && werte.reduce((s, z) => s + z.qm, 0) === BREITE * TIEFE && werte.reduce((s, z) => s + z.prozent, 0) === 100, J({ angezeigt, gruen: Math.round(gruen * 10) / 10, doppelt: Math.round(doppelt * 10) / 10, werte }));
    await page.screenshot({ path: 'rw24-breite-hecken.png' });
  });

  // =======================================================================
  // Teil 25: „Rückgängig“ gleich nach dem Eintreffen von Teil A, während
  // Teil B schon wartet (Desktop) – Fund der Endprüfung
  await teil(25, '„Rückgängig“ nimmt das Eintreffen von Teil A zurück, während Teil B wartet: Editor und Speicher zählen dasselbe (Desktop)', {}, async (page) => {
    await einrichten(page);
    await oeffneGarten(page, [suchGarten()], 'Suchgarten');
    await page.tippe('#ed-auto');
    await page.warteAufKarte(/Vorschlag 1/);
    await page.warteAufWorker(); await page.waitForTimeout(500);
    const stand = async () => { const g = await page.garten(); return { karte: await page.karte(), hinweis: await page.hinweis(), pruefen: await page.zeile('ed-pruefen'), bilanz: await page.zeile('bilanz-vorschlaege'), a: ((g.vorschlaege || {}).offen || []).length, b: ((g.flaechenvorschlaege || {}).offen || []).length, verlauf: await page.verlauf() }; };
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(600);
    const s1 = await stand();
    pruefe('UZ1 „Rückgängig“ gleich nach dem Eintreffen von Teil A: Die 12 Vorschläge für Rasen und Wege, die im gespeicherten Garten stehen, nennt auch der Editor („Rasen und Wege: 12 Vorschläge sind noch offen – …“, „Vorschläge prüfen (12)“, Flächenbilanz) – vorher tauchten sie erst nach dem nächsten Öffnen auf', s1.karte === null && s1.a === 0 && s1.b === 12 && s1.hinweis === FV.LEISTE.offen(12) && s1.pruefen === V.KNOEPFE.pruefen(12) && s1.bilanz === V.bilanzZeile(12) && /an$/.test(s1.verlauf), J(s1));
    await page.tippe('#ed-plan'); await page.waitForSelector('#plan:not([hidden])'); await page.waitForTimeout(600);
    const blatt = await page.text('#plan');
    await page.keyboard.press('Escape'); await page.waitForTimeout(600);
    pruefe('UZ2 … und das Blatt „Plan ansehen“ auch: „12 Vorschläge noch nicht geprüft – …“', /12 Vorschläge noch nicht geprüft/.test(blatt), blatt.slice(0, 200));
    await page.tippe('#ed-vor'); await page.waitForTimeout(600);
    const s2 = await stand();
    pruefe('UZ3 „Wiederholen“ bringt Teil A wieder (nichts verloren): „Vorschläge prüfen (18)“ – 6 und 12, im Garten genauso', s2.a === 6 && s2.b === 12 && s2.pruefen === V.KNOEPFE.pruefen(18) && s2.bilanz === V.bilanzZeile(18), J(s2));
    await page.tippe(PRUEFEN); await page.waitForTimeout(700);
    const s3 = await stand();
    await teilAAntworten(page);
    const s4 = await stand();
    pruefe('UZ4 „Vorschläge prüfen (18)“: erst Teil A (Vorschlag 1, „Baum, etwa 8 m hoch“), danach Teil B (Vorschlag 1 „Rasen, rund 386 m²“, 12 offen)', !!s3.karte && s3.karte.titel === HN.ERWARTET.fein[0].titel && !!s4.karte && s4.karte.titel === ES[0].titel && s4.a === 0 && s4.b === 12, J({ s3: s3.karte, s4: s4.karte, b: s4.b }));
  });

  // Teil 26: … und dann gleich „Vorschläge prüfen (12)“ (Desktop)
  await teil(26, '… „Vorschläge prüfen (12)“ beginnt gleich mit Rasen und Wegen (Desktop)', {}, async (page) => {
    await einrichten(page);
    await oeffneGarten(page, [suchGarten()], 'Suchgarten');
    await page.tippe('#ed-auto');
    await page.warteAufKarte(/Vorschlag 1/);
    await page.warteAufWorker(); await page.waitForTimeout(500);
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(600);
    await page.tippe(PRUEFEN); await page.waitForTimeout(700);
    const k = await page.karte();
    await antworte(page, ALLE); await antworte(page, SPAETER);
    const g = await page.garten();
    pruefe('UZ5 „Vorschläge prüfen (12)“: Vorschlag 1 „Rasen, rund 386 m²“; „Alle 7 übernehmen“, „Später“ – 7 Rasen im Plan, 5 offen, „Vorschläge prüfen (5)“', !!k && k.titel === ES[0].titel && k.nummer === 'Vorschlag 1' && g.objekte.filter((o) => o.typ === 'rasen').length === 7 && offenB(g) === 5 && (await page.zeile('ed-pruefen')) === V.KNOEPFE.pruefen(5), J({ k, offen: offenB(g) }));
  });

  // =======================================================================
  // Teil 27: Hat die Prüfung von Teil A die Karte verschoben, steht das
  // Grundstück zu Beginn von Teil B wieder ganz im freien Bild (kleinstes
  // Handy hochkant, 320 × 568) – außer man hat sie selbst verschoben
  for (const [nr, selbst] of [[27, false], [28, true]]) {
    await teil(nr, selbst ? 'Die Karte selbst verschoben: Teil B lässt sie stehen (320 × 568)' : 'Nach dem Nachbarbaum steht das Grundstück zu Beginn von Teil B wieder ganz im Bild (320 × 568)', { ...devices['iPhone SE'], viewport: { width: 320, height: 568 } }, async (page) => {
      await einrichten(page);
      await oeffneGarten(page, [suchGarten()], 'Suchgarten');
      await page.tippe('#ed-auto');
      await page.warteAufKarte(/Vorschlag 1/);
      await page.warteAufWorker(); await page.waitForTimeout(500);
      // Wo liegt das Grundstück auf dem Bildschirm? An den beiden Etiketten
      // seiner langen Seiten (Nord- und Südgrenze), dazu Flächenbilanz und
      // Schilder.
      const lage = () => page.evaluate(() => {
        const r = (e) => { const b = e.getBoundingClientRect(); return { o: Math.round(b.top), u: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right) }; };
        const seiten = [...document.querySelectorAll('.maplibregl-marker')].filter((e) => e.textContent.trim() === '40 m').map(r).sort((a, b) => a.o - b.o);
        return { nord: seiten[0], sued: seiten[seiten.length - 1], bilanz: r(document.getElementById('bilanz')), leiste: r(document.getElementById('ed-toolbar')), schilder: [...document.querySelectorAll('.vorschlag-nr')].filter((e) => e.getClientRects().length).map((e) => ({ text: e.textContent, ...r(e) })) };
      });
      const l0 = await lage();
      await antworte(page, ALLE);
      await antworte(page, GIBT_ES_NICHT); // der Grenzbaum – dann der Nachbarbaum
      await page.waitForTimeout(500);
      const l1 = await lage();
      const verschoben = l1.nord.o - l0.nord.o;
      if (selbst) {
        // Ein Zug mit der Maus über die Karte, 30 Bildpunkte nach rechts
        const m = { x: 160, y: Math.round((l1.bilanz.u + l1.leiste.o) / 2) };
        await page.mouse.move(m.x, m.y); await page.mouse.down(); await page.mouse.move(m.x + 15, m.y, { steps: 4 }); await page.mouse.move(m.x + 30, m.y, { steps: 4 }); await page.waitForTimeout(200); await page.mouse.up();
        await page.waitForTimeout(600);
      }
      const l2 = await lage();
      await antworte(page, GIBT_ES_NICHT); await antworte(page, GIBT_ES_NICHT);
      await page.waitForTimeout(800);
      const k = await page.karte();
      const l3 = await lage();
      const info = J({ verschoben, l0: l0.nord, l1: l1.nord, l2: l2.nord, l3: l3.nord, bilanz: l3.bilanz, schilder: l3.schilder });
      await page.screenshot({ path: `rw${nr}-teil-b-beginnt.png` });
      if (selbst) {
        pruefe('EP2 Hat man die Karte während Teil A selbst verschoben (30 Bildpunkte nach rechts), passt Teil B sie nicht neu ein: Sie bleibt, wo sie war', !!k && k.titel === ES[0].titel && l2.nord.l - l1.nord.l > 15 && Math.abs(l3.nord.l - l0.nord.l) > 15, info);
        return;
      }
      pruefe('EP1 Der Nachbarbaum jenseits der Südgrenze rückt die Karte nach oben; beginnt danach Teil B, steht das Grundstück wieder genau wie nach dem Öffnen (auf 2 Bildpunkte), kein Schild liegt unter Flächenbilanz oder Leiste – vorher lag der Norden samt Schild 3 unter der Flächenbilanz', !!k && k.titel === ES[0].titel && verschoben < -10 && Math.abs(l3.nord.o - l0.nord.o) <= 2 && Math.abs(l3.nord.l - l0.nord.l) <= 2 && l3.schilder.length === 7 && l3.schilder.every((s) => !ueberlappt(s, l3.bilanz) && !ueberlappt(s, l3.leiste)), info);
    });
  }

  const bad = ergebnisse.filter((e) => !e.ok);
  console.log(`\nERGEBNIS: ${ergebnisse.length - bad.length} von ${ergebnisse.length} Prüfungen bestanden` + (bad.length ? ' – FEHLER: ' + bad.map((b) => b.name).join(' ; ') : ''));
  await browser.close();
  process.exit(bad.length ? 1 : 0);
})();
