// =========================================================================
// Browser-Test „Zauberstab – Bedienung“ (Desktop + iPhone SE)
// -------------------------------------------------------------------------
// Prüft den Zauberstab im Editor (Fahrplan-Schritt 4, Bauplan C9): Typ
// wählen, in der Zeile „Frei zeichnen / Rechteck / Zauberstab“ den
// Zauberstab, in eine Fläche tippen – Grünriss fährt ihren Rand im Luftbild
// nach, zeigt ihn gestrichelt, „Kleiner“ / „Größer“, „Übernehmen“.
//
//   ZR  Rasen: die Zeile mit drei Segmenten, „Restfläche als Rasen“ und
//       „Plan ansehen“ nicht dabei; Luftbild und Höhen kommen über die
//       Ablage (je eine Anfrage, das Flugdatum, das die Luftbild-Zeile schon
//       kennt, nicht noch einmal); ein Tipp → sofort die Wartemarke, dann
//       die Vorschau auf der Karte und EIN Satz in der Leiste (genau
//       zauberstabHinweis, die Zahl wie in Node nachgerechnet); „Übernehmen“
//       legt alle Stücke mit Herkunft (Luftbild, Flugdatum) in den Plan –
//       EIN Schritt für „Rückgängig“ und „Wiederholen“; das Werkzeug bleibt,
//       „Fertig“ beendet es. Ein zweiter Gebrauch fragt nicht noch einmal.
//   ZS  Kleiner / Größer am Weg: Jede Form beginnt im Nachbau bei der
//       kleinsten Stufe – „Kleiner“ ist aus, „Größer“ und zurück; die Tasten
//       + und − sind nicht „Kleiner“ / „Größer“.
//   ZA  Ein Auto im Höhenmodell (hoehen-nachbau, { auto: true }): Der
//       Stellplatz kommt ganz, ob auf das Auto getippt oder daneben; mit Typ
//       Rasen der Hinweis „hoch“ (nie eine Sperre).
//   ZG  Hinweis „hoch“ unter einer Krone; außerhalb des Grundstücks; in
//       einem Gebäude (Haus des Plans) – mit Typ Haus geht es; ein eben von
//       Hand gezeichnetes Gartenhaus sperrt (das Raster wird neu gerechnet);
//       ein Gebäude, das nur das Kataster kennt (die Garage nach
//       „Automatisch ergänzen“, noch Vorschlag), sperrt auch.
//   ZK  Ein Tipp, um den herum sich keine Fläche umfahren lässt (eine
//       Tasche in einem U-förmigen Gartenhaus): „Hier ließ sich keine
//       Fläche umfahren …“.
//   ZZ  Ein zu großes Grundstück (70 m × 70 m): „Zauberstab“ ausgegraut,
//       ein Tipp darauf sagt warum, es wird frei gezeichnet, keine Anfrage.
//   ZL  Laden: „Luftbild für den Zauberstab wird geladen …“, ein Tipp
//       derweil zeigt die Wartemarke und wird danach gerechnet; das
//       Luftbild nicht erreichbar (die Leiste sagt es, der nächste Tipp
//       versucht es neu); ohne Höhenmodell geht es auch.
//   ZE  Esc und „Abbrechen“ beenden den Zauberstab, die Vorschau verfällt.
//   ZU  „Rückgängig“ nimmt eine Vorschau zurück (der Plan bleibt), solange
//       sie zu sehen ist, gibt es nichts zu wiederholen; zwei „Übernehmen“
//       sind zwei Schritte.
//   ZD  Doppeltipp und Doppelklick: Die Karte zoomt nicht, der zweite Tipp
//       setzt nicht noch einmal an (Desktop und iPhone SE).
//   ZB  Die Karte zeigt das aktuelle Luftbild: Ein von Hand eingeschaltetes
//       Sommerbild geht weg, solange der Zauberstab gewählt ist, kommt es
//       nicht von selbst; danach wie vorher (es bleibt aus, der Knopf
//       bringt es wieder).
//   ZW  Was von außen kommt (die Ergebnisse einer Suche), wartet, solange
//       eine Vorschau zu sehen ist – und ist danach ein eigener Schritt.
//   ZT  Zusammen mit Rasen und Wegen (Teil B der Suche, Einbau C8): Kommt
//       Teil B, während der Zauberstab gewählt ist, wartet er – auch über
//       „Übernehmen“ hinweg – und kommt erst nach „Fertig“ als eigener
//       Schritt für „Rückgängig“ (ohne dass seine Prüfung von selbst
//       beginnt); Suche, Teil B und Zauberstab teilen Luftbild und Höhen
//       (je EINE Anfrage); „Plan ansehen“ steht nie dabei (auch nicht,
//       solange Rasen und Wege noch gesucht werden). Während der
//       Prüf-Karte (auch bei „Ändern“) ist der Zauberstab nicht wählbar.
//       Das Sommerbild: Teil A mit, Teil B und Zauberstab ohne, danach nach
//       den Regeln von Schritt 2 (auch wenn „Rückgängig“ beim Zauberstab
//       eine Antwort auf Teil A wieder zeigt). Der Zauberstab rechnet im Web
//       Worker – startet keiner, auf der Seite, mit demselben Ergebnis.
//       Solange Teil B wartet, steht er schon im gespeicherten Garten; der
//       Editor zählt ihn erst, wenn er kommt. Beendet man den Zauberstab mit
//       einer Vorschau auf der Karte (Esc, „Abbrechen“), hinter der
//       Vorschläge warten, beginnt deren Prüfung nicht von selbst – für
//       Rasen und Wege wie für Bäume und Hecken (Teile 35 und 36).
//   ZN  Die Funde der Abnahme von Schritt 4 (Teile 25 bis 27): Kamen die
//       Höhen erst später, nimmt der Zauberstab sie; „Schließen“
//       verliert den fertigen Teil B nicht – mit einer Vorschau auf der
//       Karte wie ohne. (Neuladen mit gewähltem Zauberstab: siehe NL3 im
//       Test „rasenwege“.)
//   ZV  Neu geladen, während eine Vorschau zu sehen ist und die Suche gerade
//       etwas gefunden hat (Teile 31, 32 und 34, iPhone 13 und Desktop):
//       Alles davon steht schon im gespeicherten Garten – Rasen und Wege,
//       Bäume und Hecken und nach „Automatisch erfassen“ auch die Gebäude
//       aus dem Kataster –, genau so, wie es nach dem Ende der Vorschau in
//       den Plan kommt. Die Vorschau selbst steht nicht darin, und im Editor
//       ändert sich nichts. Findet die Suche nichts Neues, wird nichts
//       gespeichert.
//   ZM  Was Vorlese-Programme vom Zauberstab hören (Teil 33): jeden seiner
//       Sätze einmal – „wird geladen …“, „Tippe in die Fläche …“, die
//       Vorschau, warum ein Tipp nicht ging, „Übernommen. …“ –, aber nicht
//       den Zwischenstand, solange an einem Tipp gerechnet wird. (Die
//       übrigen Meldungen der Leiste: Test „zeichnen“, Teile 82 bis 84.)
//   ZH  Am iPhone SE (320 und 375 Bildpunkte breit): Die Zeile mit den drei
//       Segmenten passt, „Kleiner“ und „Größer“ stehen dicht nebeneinander,
//       alle Knöpfe des Zauberstabs in höchstens zwei Reihen, jeder Satz
//       des Zauberstabs (FV.LAENGSTE_TEXTE.zauberstab) in höchstens zwei
//       Zeilen; das Grundstück liegt auch mit der
//       Vorschau frei; Tipp und „Übernehmen“ mit dem Finger. Dazu ein
//       Fenster (520 × 700), in dem die Leiste des Zauberstabs die höchste
//       ist: Sie ist beim Einpassen mitgemessen.
//   ZN  Nach „Übernehmen“ sagt die Leiste „Übernommen. Tippe in die nächste
//       Fläche – …“; was schon eingezeichnet ist, wird nicht noch einmal
//       angelegt – je Stück (Teile 28 und 29, Funde der Abnahme).
//   ZF  Kein Seiten-Zoom beim Doppeltipp auf Knöpfe (touch-action), die Reihe
//       der Typen lässt sich weiter ziehen; gesperrte Knöpfe sind blass
//       (Teil 30).
//
// Ohne Netz: Luftbild (tests/luftbild-nachbau.cjs), Höhenmodell
// (tests/hoehen-nachbau.cjs) und Kataster (katasterGml des Höhen-Nachbaus –
// seine Welt mit OST0 451000, nicht die des Kataster-Nachbaus aus Schritt 2)
// sind nachgebaut; die Kartenkacheln einfarbig und die Antworten des
// Archivs (Sommerbild) wie im Test „zeichnen“ (ARCHIV_INFO). Das Grundstück
// ist das erfundene aus „zeichnen“ (40 m × 30 m), der Garten liegt im
// Speicher (mit dem Haus aus dem Kataster) und wird aus „Meine Gärten“
// geöffnet. Was der Zauberstab dort finden muss, rechnet der Test zuerst in
// Node nach – mit denselben Bausteinen und denselben Nachbauten.
//
// Aufruf: node tests/zauberstab-bedienung.test.cjs http://127.0.0.1:5173/
// (siehe browser.cjs). Nur einzelne Teile: … http://127.0.0.1:5173/ 1,2
// =========================================================================
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
// Zwei schnelle Tipps oder Klicks mit vorgegebenen Zeitpunkten
const { doppeltipp, doppelklick } = require('./tippen.cjs');
// Eine Antwort zurückhalten, bis der Test sie freigibt
const { neueSchranke } = require('./geduld.cjs');
// Bildschirmfotos landen in tests/ausgabe/ (nicht im Git).
const AUSGABE = path.join(__dirname, 'ausgabe');
fs.mkdirSync(AUSGABE, { recursive: true });
process.chdir(AUSGABE);
const URL_APP = process.argv[2] || 'http://127.0.0.1:5173/';
const NUR = (process.argv[3] || '').split(',').map(Number).filter(Boolean);
const ergebnisse = [];
const pruefe = (name, ok, detail = '') => { ergebnisse.push({ name, ok: !!ok }); console.log((ok ? 'OK    ' : 'FEHLER') + ' ' + name + (detail ? '  -> ' + detail : '')); };
const kopie = (x) => JSON.parse(JSON.stringify(x));
const HN = require('./hoehen-nachbau.cjs');
const LN = require('./luftbild-nachbau.cjs');
const { OST0, NORD0, BREITE, TIEFE } = HN;

// Umrechnung zwischen dem Messnetz des Katasters (UTM32, Meter) und Längen-
// und Breitengraden – wie in der App (src/messen.js).
const proj4Modul = require('proj4');
const proj4 = proj4Modul.default || proj4Modul;
proj4.defs('EPSG:25832', '+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');
// Meter auf dem Grundstück [x, y] -> [Länge, Breite] und zurück
const lngLat = ([x, y]) => proj4('EPSG:25832', 'EPSG:4326', [OST0 + x, NORD0 + y]);
const meter = (p) => { const [o, n] = proj4('EPSG:4326', 'EPSG:25832', p); return [o - OST0, n - NORD0]; };

// -------------------------------------------------------------------------
// Das erfundene Grundstück und seine Gärten
// -------------------------------------------------------------------------
const FLURSTUECK = { id: 'TEST-0001', info: 'Flurstück 1, Flur 1, Gemarkung Probe', lage: 'Probeweg 1', amtlicheFlaeche: 1200, ring25832: kopie(HN.GRUNDSTUECK_RING) };
const ring = (punkte) => [...punkte, punkte[0]].map(lngLat);
const rechteckRing = (x0, y0, x1, y1) => ring([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
// Das Haus der Szene – so, wie „Automatisch erfassen“ es aus dem Kataster
// (katasterGml) in den Plan legt.
const h = HN.SZENE.haus;
const HAUS = { id: 'haus-kataster', typ: 'haus', art: 'flaeche', coords: rechteckRing(h.x0, h.y0, h.x0 + h.breite, h.y0 + h.tiefe), herkunft: { quelle: 'kataster', stand: '2024-10-15', kennung: 'DENWTEST0000HAUS', art: 'Wohngebäude' } };
// Ein U-förmiges Gartenhaus an der Südgrenze (von Hand gezeichnet): Seine
// Öffnung zur Grenze ist eine Tasche von 0,6 m × 0,7 m – darin lässt sich
// keine Fläche umfahren (kleiner als die kleinste, 0,5 m²; Teil ZK).
const TASCHE = { id: 'u-gartenhaus', typ: 'gartenhaus', art: 'flaeche', coords: ring([[19, 0], [19.7, 0], [19.7, 0.7], [20.3, 0.7], [20.3, 0], [21, 0], [21, 1.6], [19, 1.6]]) };
const garten = (objekte = [HAUS], mehr = {}) => ({ format: 'gruenriss-garten', version: 6, id: 'g-zauber', name: 'Zaubergarten', geaendert: 1765000000000, flurstuecke: [kopie(FLURSTUECK)], objekte: kopie(objekte), ...mehr });
// Ein zu großes Grundstück für den Zauberstab: 70 m × 70 m (samt 15 m Rand
// mehr als 400.000 Bildpunkte zu 0,15 m).
const GROSS = { ...FLURSTUECK, id: 'TEST-0070', lage: 'Probeweg 70', amtlicheFlaeche: 4900, ring25832: [[OST0, NORD0], [OST0 + 70, NORD0], [OST0 + 70, NORD0 + 70], [OST0, NORD0 + 70], [OST0, NORD0]] };
const grosserGarten = () => garten([], { id: 'g-gross', name: 'Großer Garten', flurstuecke: [kopie(GROSS)] });

// Wohin getippt wird (örtliche Meter) – mitten in die Flächen des Bodens
// (BODEN in luftbild-nachbau.cjs) und der Szene (SZENE in hoehen-nachbau.cjs).
const T = {
  rasen: [20, 6], // Rasen südlich von Terrasse und Weg
  rasenNord: [20, 22], // Rasen nördlich davon
  weg: [20, 15.1], // die Mittellinie des Wegs (y 14,6 … 15,6)
  auto: [HN.AUTO.x, HN.AUTO.y], // das Auto auf dem Stellplatz (nur im Höhenmodell)
  nebenAuto: [2.5, 10.5], // auf dem Stellplatz, neben dem Auto
  krone: [26, 20], // unter der Krone des Laubbaums (im Höhenmodell 8 m)
  haus: [8, 20], // im Haus
  aussen: [-2.5, 15], // westlich des Grundstücks
  tasche: [20, 0.35], // die Tasche im U-förmigen Gartenhaus
  gartenhaus: [22, 3.5], // im Gartenhaus, das Teil ZG von Hand zeichnet (21 … 23, 2 … 5)
  garage: [10, 9], // die Garage, die nur das Kataster kennt (katasterGml({ garage: true }))
};

// Nachgestellte Antworten des Archivs (Sommerbild) – wie ARCHIV_INFO im Test
// „zeichnen“; die Kartenkacheln einfarbig: Rot für das aktuelle Luftbild,
// Blau für das Sommerbild (so zeigt ein Bildschirmfoto, welches Bild die
// Karte zeigt).
const ARCHIV_INFO = (daten) =>
  '<?xml version="1.0" encoding="UTF-8"?><msGMLOutput xmlns:gml="http://www.opengis.net/gml"><nw_hist_dop_info_layer><gml:name>Metadaten Historische DOP</gml:name>' +
  daten.map((d) => `<nw_hist_dop_info_feature><Bildflugdatum>${d}</Bildflugdatum><Bodenauflösung Originalbild [m/Pixel]>0.1</Bodenauflösung Originalbild [m/Pixel]><Download der Originalkachel>hist_dop_${d.slice(0, 4)}/epsg_25832/dop10rgbi.jp2</Download der Originalkachel></nw_hist_dop_info_feature>`).join('') +
  '</nw_hist_dop_info_layer></msGMLOutput>';
const KACHEL_AKTUELL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGM4YWMDAAMQAUEiFmcFAAAAAElFTkSuQmCC', 'base64');
const KACHEL_ARCHIV = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGOwsTkBAAH4AUE+E+0vAAAAAElFTkSuQmCC', 'base64');

// Fehlermeldungen der Konsole, die zum Testaufbau gehören.
const harmlos = (text) => /Failed to load resource|net::ERR_/.test(text) || (/Failed to fetch/.test(text) && /maplibre/.test(text));
const etwa = (a, b, spiel) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= spiel;
// „Rasen, rund 926 m², …“ -> 926; „Weg, rund 25 m lang“ -> 25
const zahlIn = (text) => { const m = String(text).match(/rund ([\d.]+(?:,\d+)?) m/); return m ? parseFloat(m[1].replace(/\./g, '').replace(',', '.')) : NaN; };
// Derselbe Satz – die Zahl darin auf ± spiel genau (in Prozent).
const gleicherSatz = (ist, soll, prozent = 3) => {
  const muster = (t) => String(t).replace(/rund [\d.]+(?:,\d+)? m/, 'rund # m');
  const a = zahlIn(ist), b = zahlIn(soll);
  return muster(ist) === muster(soll) && (a === b || (Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= Math.max(1, (b * prozent) / 100)));
};
// Die Fläche eines gespeicherten Rings (m², aus den Ecken in Metern).
const qmVon = (r) => { const m = r.map(meter); let s = 0; for (let i = 0; i < m.length - 1; i++) s += m[i][0] * m[i + 1][1] - m[i + 1][0] * m[i][1]; return Math.abs(s) / 2; };
// Liegt ein Punkt (Meter) in einem gespeicherten Ring?
const imRing = ([x, y], r) => { const m = r.map(meter); let drin = false; for (let i = 0, j = m.length - 1; i < m.length; j = i++) { const [xi, yi] = m[i], [xj, yj] = m[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) drin = !drin; } return drin; };

// -------------------------------------------------------------------------
// Was der Zauberstab finden muss – in Node nachgerechnet
// -------------------------------------------------------------------------
// Dieselben Bausteine wie die App (analysebild.js, zauberstab.js,
// flaechenvorschlaege.js), dieselben Nachbauten, dieselben Gebäude (die des
// Plans – das Haus aus dem Kataster – und, mit „kataster“, weitere, die nur
// das Kataster kennt: Ringe in UTM). Rückgabe je Tipp: { geht, grund,
// saetze (je Stufe), flaechen, ringe, start, zahl } – die Sätze genau so,
// wie die Leiste sie zeigt.
async function nachgerechnet(FV, tipps, { auto = false, plan = [HAUS], kataster = [] } = {}) {
  const A = await import(pathToFileURL(path.join(__dirname, '..', 'src', 'analysebild.js')).href);
  const H = await import(pathToFileURL(path.join(__dirname, '..', 'src', 'hoehen.js')).href);
  const Z = await import(pathToFileURL(path.join(__dirname, '..', 'src', 'zauberstab.js')).href);
  const parcels = [{ id: FLURSTUECK.id, ring25832: FLURSTUECK.ring25832 }];
  const bild = await A.ladeAnalysebild(parcels, { dienst: LN.DIENST, holen: LN.luftbildNachbau().holen });
  const gitter = await H.ladeHoehen(parcels, { dienst: HN.DIENST, holen: HN.hoehenNachbau({ auto }).holen });
  const gebaeude = [...kataster, ...FV.gebaeudeAusPlan(plan)];
  const raster = A.analyseRaster(bild, { gitter, grundstueck: [FLURSTUECK.ring25832], gebaeude });
  const aus = {};
  for (const [name, typ, [x, y]] of tipps) {
    const erg = Z.zauberstab(raster, [OST0 + x, NORD0 + y], { typ, gefuellt: FV.maskeDarueber(raster, plan, typ), grundstueck: [FLURSTUECK.ring25832], gebaeude });
    if (!erg.geht) { aus[name] = { geht: false, grund: erg.grund, satz: FV.tippText(erg.grund) }; continue; }
    const formen = erg.stufen.map((_, i) => erg.form(i));
    aus[name] = {
      geht: true, start: erg.start, zahl: erg.stufen.length,
      saetze: formen.map((form, i) => FV.zauberstabHinweis({ typ, form, stufe: i, stufen: erg.stufen, grenzeGefunden: erg.grenzeGefunden, hinweis: erg.hinweis })),
      flaechen: formen.map((f) => f.flaeche), ringe: formen.map((f) => f.ringe.length),
    };
  }
  return aus;
}

// -------------------------------------------------------------------------
// Eine frische Seite mit allem, was die Prüfungen brauchen
// -------------------------------------------------------------------------
// optionen: Playwright (viewport, Gerät); nachbau: { luftbild (Betriebsart
// des Luftbild-Nachbaus), auto (das Auto im Höhenmodell), hoehen
// (Betriebsart des Höhen-Nachbaus) }.
async function neueSeite(browser, optionen = {}, nachbau = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...optionen });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  page.fehler = [];
  page.on('pageerror', (e) => page.fehler.push('Seitenfehler: ' + e.message));
  page.on('console', (m) => {
    const text = m.text();
    if (m.type() === 'error' && !harmlos(text)) page.fehler.push('Konsole: ' + text.split('\n')[0].slice(0, 200));
    if (m.type() === 'warning' && /ließ sich nicht berechnen/.test(text)) page.fehler.push('Warnung: ' + text.split('\n')[0].slice(0, 200));
  });
  page.on('dialog', async (d) => { page.fehler.push(`Unerwartetes Browser-Fenster (${d.type()}): ${d.message()}`); try { await d.dismiss(); } catch (e) { /* zu */ } });
  // Jeder Web Worker für Rasen und Wege und den Zauberstab
  // (rasenwege-worker.js): wann er angelegt wurde, welche Aufträge er bekam,
  // wie viele Antworten er schickte und ob er beendet wurde. nachbau.ohneWorker: Dieser Worker startet
  // nicht (wie in einem Browser, der keine Module im Worker kann).
  await page.addInitScript((ohne) => {
    window.__arbeiter = [];
    const Echt = window.Worker;
    if (!Echt) return;
    window.Worker = class extends Echt {
      constructor(url, opt) {
        const unserer = /rasenwege-worker/.test(String(url));
        if (unserer && ohne) throw new Error('Test: kein Worker für Rasen, Wege und den Zauberstab');
        super(url, opt);
        if (!unserer) return;
        const info = { url: String(url), typ: opt && opt.type, auftraege: [], antworten: 0, beendet: false };
        window.__arbeiter.push(info);
        this.addEventListener('message', () => { info.antworten++; });
        const sende = this.postMessage.bind(this);
        this.postMessage = (daten) => { info.auftraege.push((daten && daten.art) || 'rasenwege'); sende(daten); };
        const beende = this.terminate.bind(this);
        this.terminate = () => { info.beendet = true; beende(); };
      }
    };
  }, !!nachbau.ohneWorker);
  page.arbeiter = () => page.evaluate(() => window.__arbeiter.map((a) => ({ ...a, auftraege: [...a.auftraege] })));

  // Die Kartenkacheln (einfarbig) und das Archiv; was sonst an
  // www.wms.nrw.de geht und kein Nachbau beantwortet, bricht ab.
  page.archiv = { info: 0, antwort: ARCHIV_INFO(['2024-06-25', '2022-02-28']) };
  page.kacheln = [];
  await page.route('**/www.wms.nrw.de/**', async (r) => {
    const u = new URL(r.request().url());
    const anfrage = u.searchParams.get('REQUEST');
    if (anfrage === 'GetFeatureInfo' && u.searchParams.get('QUERY_LAYERS') === 'nw_hist_dop_info') {
      page.archiv.info++;
      return r.fulfill({ status: 200, contentType: 'application/vnd.ogc.gml; charset=UTF-8', headers: { 'access-control-allow-origin': '*' }, body: page.archiv.antwort }).catch(() => {});
    }
    if (anfrage === 'GetMap') {
      const ebene = u.searchParams.get('LAYERS') || '';
      page.kacheln.push(ebene);
      return r.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: ebene.startsWith('nw_hist_dop_') ? KACHEL_ARCHIV : KACHEL_AKTUELL }).catch(() => {});
    }
    return r.abort().catch(() => {});
  });
  // Die Nachbauten – nach der allgemeinen Regel (bei Playwright gilt die
  // zuletzt angelegte passende Regel; der Luftbild-Nachbau reicht die
  // Kartenkacheln an sie weiter).
  page.hoehen = HN.hoehenNachbau({ modus: nachbau.hoehen || 'fein', auto: !!nachbau.auto });
  await page.hoehen.anbinden(page);
  page.luft = LN.luftbildNachbau({ modus: nachbau.luftbild || 'sommer' });
  await page.luft.anbinden(page);
  // Das Kataster: die Welt des Höhen-Nachbaus (katasterGml). page.kat.schranke
  // hält seine Antwort zurück, bis der Test sie freigibt (geduld.cjs).
  page.kat = { antwort: () => HN.katasterGml(), schranke: neueSchranke(), zahl: 0 };
  await page.route('**/www.wfs.nrw.de/**', async (r) => {
    page.kat.zahl++;
    await page.kat.schranke.offen();
    try { await r.fulfill({ status: 200, contentType: 'text/xml', body: page.kat.antwort() }); } catch (e) { /* Seite zu oder abgebrochen */ }
  });
  await page.route('**/nominatim.openstreetmap.org/**', (r) => r.fulfill({ contentType: 'application/json', body: '[]' }));

  const handy = !!optionen.hasTouch;
  page.handy = handy;
  page.tippe = (sel) => (handy ? page.tap(sel) : page.click(sel));
  page.tippeAuf = (x, y) => (handy ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  page.text = (sel) => page.evaluate((s) => (document.querySelector(s) || {}).textContent || '', sel);
  page.hinweis = () => page.evaluate(() => document.getElementById('ed-hint').textContent);
  page.sichtbar = (sel) => page.evaluate((s) => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0; }, sel);
  page.rahmen = (sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { l: r.left, o: r.top, r: r.right, u: r.bottom, b: r.width, h: r.height }; }, sel);
  page.garten = (id = 'g-zauber') => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), 'gruenriss:garten:' + id);
  page.verlauf = () => page.evaluate(() => ['ed-zurueck', 'ed-vor'].map((id) => { const e = document.getElementById(id); return e.getClientRects().length && !e.disabled ? 'an' : 'aus'; }).join('/'));
  // Die Leiste des Zauberstabs in Kurzform: welche Knöpfe zu sehen sind (und
  // bedienbar), welcher Typ und welches Segment gewählt ist, der Hinweis.
  page.zauber = () => page.evaluate(() => {
    const knopf = (id) => { const e = document.getElementById(id); if (!e || !e.getClientRects().length) return null; return e.disabled ? 'aus' : 'an'; };
    const seg = document.querySelector('#ed-form .seg.is-active');
    const chip = document.querySelector('.chip.is-active');
    return {
      hinweis: document.getElementById('ed-hint').textContent,
      typ: chip ? chip.dataset.typ : null,
      segment: seg ? seg.id : null,
      kleiner: knopf('ed-kleiner'), groesser: knopf('ed-groesser'), uebernehmen: knopf('ed-uebernehmen'),
      abbrechen: knopf('ed-cancel'), fertig: knopf('ed-confirm'), rest: knopf('ed-rest'), plan: knopf('ed-plan'),
      warte: !!document.querySelector('.zauber-warte') && document.querySelector('.zauber-warte').getClientRects().length > 0,
    };
  });
  page.warteAufEditor = async () => { await page.waitForFunction(() => !document.getElementById('ed-toolbar').hidden); await page.waitForTimeout(700); };
  // Bis der Hinweis der Leiste diesen Text hat (oder das Muster trifft).
  page.warteAufHinweis = (muster, timeout = 15000) => page.waitForFunction((m) => new RegExp(m).test(document.getElementById('ed-hint').textContent), muster instanceof RegExp ? muster.source : muster.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), { timeout });
  // Die Seitenlängen auf der Karte (Grundstück): Text und Lage.
  page.seiten = () => page.evaluate(() => [...document.querySelectorAll('.masslabel')].filter((e) => !e.classList.contains('masslabel--wert') && !e.classList.contains('masslabel--flaeche') && e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { text: e.textContent, x: r.left + r.width / 2, y: r.top + r.height / 2, l: r.left, o: r.top, r: r.right, u: r.bottom }; }));
  // Meter auf dem Grundstück -> Bildpunkte (aus den vier Seitenlängen des
  // Grundstücks, wie im Test „zeichnen“). Nur, solange kein Objekt
  // ausgewählt ist und die Karte ruht.
  page.messeGrundstueck = async (breite = BREITE, tiefe = TIEFE) => {
    const s = await page.seiten();
    if (s.length !== 4) throw new Error(`Erwartet: die 4 Seitenlängen des Grundstücks – gefunden: ${s.length}`);
    const nachX = [...s].sort((a, b) => a.x - b.x); const nachY = [...s].sort((a, b) => a.y - b.y);
    const links = nachX[0]; const rechts = nachX[3]; const oben = nachY[0]; const unten = nachY[3];
    const mitte = { x: (links.x + rechts.x + oben.x + unten.x) / 4, y: (links.y + rechts.y + oben.y + unten.y) / 4 };
    const ex = { x: (rechts.x - links.x) / breite, y: (rechts.y - links.y) / breite };
    const ey = { x: (oben.x - unten.x) / tiefe, y: (oben.y - unten.y) / tiefe };
    page.px = (x, y) => [mitte.x + (x - breite / 2) * ex.x + (y - tiefe / 2) * ey.x, mitte.y + (x - breite / 2) * ex.y + (y - tiefe / 2) * ey.y];
    page.pxJeMeter = Math.hypot(ex.x, ex.y);
  };
  page.tippeMeter = ([x, y]) => { const [px, py] = page.px(x, y); return page.tippeAuf(px, py); };
  // Der Maßstab der Karte (Bildpunkte je Meter, aus den Etiketten des
  // Grundstücks) – um zu sehen, ob die Karte gezoomt hat.
  page.massstab = async () => { const s = await page.seiten(); const x = s.map((e) => e.x); return (Math.max(...x) - Math.min(...x)) / BREITE; };
  // Die Farbe eines Bildpunkts auf dem Bildschirm (aus einem Bildschirmfoto).
  page.farbeBei = async ([x, y]) => {
    const foto = (await page.screenshot()).toString('base64');
    return page.evaluate(async ({ b64, x, y }) => {
      const bild = new Image(); bild.src = 'data:image/png;base64,' + b64; await bild.decode();
      const flaeche = document.createElement('canvas'); flaeche.width = bild.width; flaeche.height = bild.height;
      const stift = flaeche.getContext('2d'); stift.drawImage(bild, 0, 0);
      return [...stift.getImageData(Math.round(x), Math.round(y), 1, 1).data].slice(0, 3);
    }, { b64: foto, x, y });
  };
  // Welches Luftbild zeigt die Karte im Grundstück? „aktuell“ (rot),
  // „sommer“ (blau) – an einer freien Stelle (ohne Objekte).
  page.kartenbild = async () => { const [r, , b] = await page.farbeBei(page.px(30, 2)); return r - b > 60 ? 'aktuell' : b - r > 60 ? 'sommer' : 'keins'; };
  // Die Zeitpunkte der Rückmeldung auf einen Tipp: wann der Finger (oder
  // die Maus) aufsetzte, wann die Wartemarke erschien, wann die Vorschau
  // (der Hinweis wechselt auf einen Satz der Vorschau oder eine Meldung).
  page.zeitenMessen = () => page.evaluate(() => {
    const z = { tipp: null, warte: null, fertig: null };
    window.__zauberZeiten = z;
    const leiste = document.getElementById('ed-hint');
    const vorher = leiste.textContent;
    document.addEventListener('pointerdown', () => { if (z.tipp === null) z.tipp = performance.now(); }, { capture: true, once: true });
    new MutationObserver(() => { if (z.warte === null && document.querySelector('.zauber-warte')) z.warte = performance.now(); }).observe(document.body, { childList: true, subtree: true });
    new MutationObserver(() => { if (z.fertig === null && !document.querySelector('.zauber-warte') && leiste.textContent !== vorher) z.fertig = performance.now(); }).observe(leiste, { childList: true, characterData: true, subtree: true });
  });
  page.zeiten = () => page.evaluate(() => window.__zauberZeiten);
  return page;
}

// Füllt den Speicher, bevor die Seite zum ersten Mal lädt.
async function saeen(page, gaerten) {
  await page.addInitScript((liste) => {
    if (localStorage.getItem('test:gesaet')) return;
    localStorage.setItem('test:gesaet', '1');
    for (const g of liste) localStorage.setItem('gruenriss:garten:' + g.id, JSON.stringify(g));
  }, gaerten);
}
// Einen Garten aus „Meine Gärten“ öffnen und das Grundstück ausmessen.
async function oeffneGarten(page, gaerten = [garten()], name = 'Zaubergarten', breite = BREITE, tiefe = TIEFE) {
  await saeen(page, gaerten);
  await page.goto(URL_APP); await page.waitForTimeout(1200);
  await page.tippe(`.garten__oeffnen:has-text("${name}")`); await page.warteAufEditor(); await page.waitForTimeout(300);
  await page.messeGrundstueck(breite, tiefe);
}

(async () => {
  const browser = await chromium.launch();
  // Die Texte des Zauberstabs – genau so, wie src/flaechenvorschlaege.js sie
  // bildet.
  const FV = await import(pathToFileURL(path.join(__dirname, '..', 'src', 'flaechenvorschlaege.js')).href);
  // (… und die von Teil A – für „Vorschläge prüfen (n)“.)
  const V = await import(pathToFileURL(path.join(__dirname, '..', 'src', 'vorschlaege.js')).href);
  const L = FV.LEISTE;
  // Was der Zauberstab an der Szene finden muss (in Node nachgerechnet).
  const SOLL = await nachgerechnet(FV, [
    ['rasen', 'rasen', T.rasen], ['rasenNord', 'rasen', T.rasenNord], ['weg', 'weg', T.weg], ['krone', 'rasen', T.krone],
    ['haus', 'rasen', T.haus], ['hausAlsHaus', 'haus', T.haus], ['aussen', 'rasen', T.aussen],
  ]);
  const SOLL_AUTO = await nachgerechnet(FV, [['stellplatz', 'stellplatz', T.auto], ['neben', 'stellplatz', T.nebenAuto], ['rasenAufAuto', 'rasen', T.auto]], { auto: true });
  const SOLL_TASCHE = await nachgerechnet(FV, [['tasche', 'rasen', T.tasche]], { plan: [HAUS, TASCHE] });
  // Mit der Garage, die nur das Kataster kennt (katasterGml({ garage: true })
  // – nach „Automatisch ergänzen“ ein Vorschlag, nicht im Plan).
  const G = HN.GARAGE;
  const garageRing = [[G.x0, G.y0], [G.x1, G.y0], [G.x1, G.y1], [G.x0, G.y1], [G.x0, G.y0]].map(([x, y]) => [OST0 + x, NORD0 + y]);
  const SOLL_GARAGE = await nachgerechnet(FV, [['garage', 'rasen', T.garage], ['rasenNord', 'rasen', T.rasenNord]], { kataster: [garageRing] });
  console.log('Nachgerechnet:', JSON.stringify({ rasen: SOLL.rasen.saetze, weg: SOLL.weg.saetze, auto: SOLL_AUTO.stellplatz.saetze, tasche: SOLL_TASCHE.tasche }));

  // Ein Teil des Tests: frische Seite, Ablauf, am Ende die Fehler der Seite.
  async function teil(nr, name, optionen, nachbau, ablauf) {
    if (NUR.length && !NUR.includes(nr)) return;
    console.log(`\n--- Teil ${nr}: ${name} ---`);
    const page = await neueSeite(browser, optionen, nachbau);
    try {
      await ablauf(page);
    } catch (e) {
      pruefe(`Teil ${nr} läuft ohne Abbruch durch`, false, String(e && e.message ? e.message : e).split('\n')[0]);
      await page.screenshot({ path: `abbruch-zauberstab-teil-${nr}.png` }).catch(() => {});
    }
    await page.waitForTimeout(500).catch(() => {});
    const nachbauFehler = [...page.hoehen.fehler, ...page.luft.fehler];
    pruefe(`Teil ${nr}: keine Fehler auf der Seite, kein unerwartetes Browser-Fenster, keine Fehler in den Nachbauten`, page.fehler.length === 0 && nachbauFehler.length === 0, [...page.fehler, ...nachbauFehler].join(' | '));
    await page.context().close();
  }

  // Typ und Zauberstab wählen – bis die Leiste „Tippe in die Fläche …“ sagt
  // (Luftbild und Höhen sind dann da).
  const zauberstabWaehlen = async (page, typ, { warten = true } = {}) => {
    await page.tippe(`.chip[data-typ="${typ}"]`); await page.waitForTimeout(150);
    await page.tippe('#ed-form-zauber'); await page.waitForTimeout(100);
    if (warten) await page.warteAufHinweis(L.zStart);
  };
  // Warten, bis Rasen und Wege im Hintergrund gerechnet sind – im Web Worker
  // der Suche, die gerade läuft (`vorher`: so viele waren schon fertig).
  const rasenWegeGerechnet = (page, vorher = 0) => page.waitForFunction((n) => window.__arbeiter.filter((a) => a.auftraege.includes('rasenwege') && a.antworten > 0).length > n, vorher, { timeout: 30000 });
  const pruefKarteZuSehen = (page) => page.sichtbar('#ed-pruefkarte');
  // In die Fläche tippen und warten, bis der Zauberstab fertig ist (die
  // Wartemarke ist weg).
  const tippeZauber = async (page, stelle) => {
    await page.tippeMeter(stelle);
    await page.waitForFunction(() => !document.querySelector('.zauber-warte'), null, { timeout: 15000 });
    await page.waitForTimeout(150);
  };

  // =======================================================================
  // Teil 1: Rasen – Vorschau, Übernehmen, ein Schritt für „Rückgängig“
  // =======================================================================
  await teil(1, 'Rasen: Vorschau, Übernehmen, Rückgängig (Desktop)', {}, {}, async (page) => {
    await oeffneGarten(page);
    const vorAnfragen = { farbe: page.luft.zahl('farbe'), infrarot: page.luft.zahl('infrarot') };
    pruefe('ZR1 Beim Öffnen des Gartens fragt der Editor das Luftbild zum Rechnen noch nicht (erst beim ersten Gebrauch des Zauberstabs)', vorAnfragen.farbe === 0 && vorAnfragen.infrarot === 0, JSON.stringify(vorAnfragen));
    await page.tippe('.chip[data-typ="rasen"]'); await page.waitForTimeout(200);
    const zeile = await page.evaluate(() => [...document.querySelectorAll('#ed-form .seg')].filter((e) => e.getClientRects().length).map((e) => ({ text: e.textContent.trim(), aus: e.getAttribute('aria-disabled') === 'true' })));
    pruefe('ZR1 Bei einer Fläche steht die Zeile „Frei zeichnen / Rechteck / Zauberstab“ (der Zauberstab bedienbar)', JSON.stringify(zeile.map((s) => s.text)) === JSON.stringify(['Frei zeichnen', 'Rechteck', FV.KNOEPFE.zauberstab]) && zeile.every((s) => !s.aus), JSON.stringify(zeile));
    await page.tippe('#ed-form-zauber');
    const gleich = await page.zauber();
    pruefe('ZR1 „Zauberstab“ gewählt: Die Leiste sagt „Luftbild für den Zauberstab wird geladen …“ (oder schon „Tippe in die Fläche …“); „Restfläche als Rasen“ und „Plan ansehen“ sind nicht da, das rote „Abbrechen“ schon', (gleich.hinweis === L.zLaedt || gleich.hinweis === L.zStart) && gleich.segment === 'ed-form-zauber' && gleich.rest === null && gleich.plan === null && gleich.abbrechen === 'an' && gleich.kleiner === null && gleich.uebernehmen === null, JSON.stringify(gleich));
    await page.warteAufHinweis(L.zStart);
    pruefe('ZR1 … dann „Tippe in die Fläche – der Zauberstab fährt ihren Rand nach.“', (await page.hinweis()) === L.zStart, await page.hinweis());
    const anfragen = { farbe: page.luft.zahl('farbe'), infrarot: page.luft.zahl('infrarot'), flugdatum: page.luft.zahl('flugdatum'), hoehen: page.hoehen.zahl('karte-fein') };
    // Das Flugdatum der Kachel unter dem Grundstück kennt die Luftbild-Zeile
    // schon (eine Anfrage beim Öffnen) – die Analyse fragt nur noch die
    // westliche Kachel des Rands (450_5744).
    pruefe('ZR1 Geladen über die Ablage: je eine Anfrage für Farb- und Infrarotbild und die Höhen; das Flugdatum, das die Luftbild-Zeile kennt, nicht noch einmal (2 Anfragen: die Zeile und die Kachel im Westen)', anfragen.farbe === 1 && anfragen.infrarot === 1 && anfragen.hoehen === 1 && anfragen.flugdatum === 2, JSON.stringify(anfragen));

    // ---- ein Tipp: Wartemarke, dann die Vorschau ----
    const vorher = await page.farbeBei(page.px(...T.rasen));
    await page.zeitenMessen();
    await tippeZauber(page, T.rasen);
    const zeiten = await page.zeiten();
    const z = await page.zauber();
    const soll = SOLL.rasen;
    pruefe('ZR2 Ein Tipp in den Rasen: zuerst die Wartemarke an der Stelle, dann die Vorschau', zeiten.tipp !== null && zeiten.warte !== null && zeiten.fertig !== null && zeiten.warte <= zeiten.fertig, JSON.stringify(zeiten));
    pruefe(`ZR2 … die Leiste sagt EINEN Satz – wie in Node nachgerechnet: „${soll.saetze[soll.start]}“`, soll.geht && gleicherSatz(z.hinweis, soll.saetze[soll.start]), z.hinweis);
    pruefe('ZR2 … nur eine Stufe: „Kleiner“ und „Größer“ aus, „Übernehmen“ und „Abbrechen“ bedienbar', z.kleiner === 'aus' && z.groesser === 'aus' && z.uebernehmen === 'an' && z.abbrechen === 'an' && z.fertig === null && soll.zahl === 1, JSON.stringify(z));
    const nachher = await page.farbeBei(page.px(...T.rasen));
    pruefe('ZR2 … die Vorschau steht auf der Karte (an der Stelle des Tipps hat sich die Farbe geändert – Rasengrün über dem roten Luftbild)', nachher[1] - vorher[1] > 25, `${vorher} -> ${nachher}`);
    pruefe('ZR2 … gespeichert ist noch nichts (nur das Haus)', (await page.garten()) === null || (await page.garten()).objekte.length === 1, JSON.stringify(((await page.garten()) || { objekte: [] }).objekte.map((o) => o.typ)));

    // ---- Übernehmen ----
    await page.tippe('#ed-uebernehmen'); await page.waitForTimeout(400);
    const g = await page.garten();
    const neu = g.objekte.filter((o) => o.id !== HAUS.id);
    const summe = neu.reduce((s, o) => s + qmVon(o.coords), 0);
    pruefe(`ZR3 „Übernehmen“: ${soll.ringe[soll.start]} Rasenflächen im Plan (je Stück eins) – zusammen so groß wie die Vorschau`, neu.length === soll.ringe[soll.start] && neu.every((o) => o.typ === 'rasen' && o.art === 'flaeche') && etwa(summe, soll.flaechen[soll.start], Math.max(2, soll.flaechen[soll.start] * 0.03)), `${neu.length} Objekte, ${summe.toFixed(1)} m² (Vorschau ${soll.flaechen[soll.start].toFixed(1)} m²)`);
    pruefe('ZR3 … jedes mit Herkunft { quelle: „luftbild“, stand: „2025-06-18“ } (das Flugdatum des Nachbaus, Sommer)', neu.every((o) => JSON.stringify(o.herkunft) === JSON.stringify({ quelle: 'luftbild', stand: LN.FLUG.sommer })), JSON.stringify(neu.map((o) => o.herkunft)));
    pruefe('ZR3 … keines im Haus; der Tipp liegt in einem von ihnen', neu.every((o) => !imRing(T.haus, o.coords)) && neu.some((o) => imRing(T.rasen, o.coords)));
    const danach = await page.zauber();
    pruefe('ZR3 … der Zauberstab bleibt gewählt (Typ und Segment), die Vorschau ist weg, die Leiste sagt „Übernommen. Tippe in die nächste Fläche – oder „Fertig“.“; statt „Abbrechen“ steht „Fertig“ da', danach.typ === 'rasen' && danach.segment === 'ed-form-zauber' && danach.hinweis === L.zWeiter && danach.uebernehmen === null && danach.kleiner === null && danach.abbrechen === null && danach.fertig === 'an', JSON.stringify(danach));

    // ---- Rückgängig / Wiederholen: ein Schritt ----
    pruefe('ZR4 „Rückgängig“ ist bedienbar, „Wiederholen“ nicht', (await page.verlauf()) === 'an/aus', await page.verlauf());
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(400);
    pruefe('ZR4 „Rückgängig“ nimmt alle Stücke auf einmal zurück (EIN Schritt) – nur das Haus bleibt', (await page.garten()).objekte.length === 1 && (await page.verlauf()) === 'aus/an', `${(await page.garten()).objekte.length} Objekte · ${await page.verlauf()}`);
    await page.tippe('#ed-vor'); await page.waitForTimeout(400);
    const wieder = (await page.garten()).objekte.filter((o) => o.id !== HAUS.id);
    pruefe('ZR4 „Wiederholen“ bringt sie alle zurück – dieselben (Kennung und Ecken)', JSON.stringify(wieder) === JSON.stringify(neu), `${wieder.length} Objekte`);

    // ---- ein zweiter Gebrauch fragt nicht noch einmal ----
    await page.tippe('#ed-confirm'); await page.waitForTimeout(300);
    const ruhe = await page.zauber();
    pruefe('ZR5 „Fertig“ beendet den Zauberstab: kein Typ gewählt, die Leiste wie ohne Werkzeug, „Plan ansehen“ wieder da', ruhe.typ === null && ruhe.plan === 'an' && ruhe.abbrechen === null && ruhe.fertig === null, JSON.stringify(ruhe));
    await zauberstabWaehlen(page, 'weg');
    await tippeZauber(page, T.weg);
    const zweit = { farbe: page.luft.zahl('farbe'), infrarot: page.luft.zahl('infrarot'), flugdatum: page.luft.zahl('flugdatum'), hoehen: page.hoehen.zahl('karte-fein') };
    pruefe('ZR5 Ein zweiter Gebrauch im selben Editor fragt nichts mehr an – Luftbild und Höhen kommen aus der Ablage', JSON.stringify(zweit) === JSON.stringify(anfragen) && gleicherSatz(await page.hinweis(), SOLL.weg.saetze[SOLL.weg.start]), JSON.stringify(zweit) + ' · ' + (await page.hinweis()));
  });

  // =======================================================================
  // Teil 2: Kleiner und Größer (am Weg)
  // =======================================================================
  await teil(2, 'Kleiner und Größer am Weg (Desktop)', {}, {}, async (page) => {
    await oeffneGarten(page);
    await zauberstabWaehlen(page, 'weg');
    await tippeZauber(page, T.weg);
    const soll = SOLL.weg;
    const z0 = await page.zauber();
    pruefe(`ZS1 Weg: ${soll.zahl} Stufen, die Form beginnt bei der kleinsten – „Kleiner“ ist aus, „Größer“ und „Übernehmen“ gehen; der Satz wie nachgerechnet (ein Weg mit seiner Länge)`, soll.geht && soll.zahl === 3 && soll.start === 0 && z0.kleiner === 'aus' && z0.groesser === 'an' && z0.uebernehmen === 'an' && gleicherSatz(z0.hinweis, soll.saetze[0]) && /^Weg, rund \d+ m lang – „Größer“ oder „Übernehmen“\.$/.test(z0.hinweis), JSON.stringify(z0));
    // Die Tasten + und − zoomen die Karte – sie sind nicht „Kleiner“ /
    // „Größer“ (Ergebnis der Bauplan-Prüfung).
    await page.keyboard.press('+'); await page.waitForTimeout(250);
    await page.keyboard.press('-'); await page.waitForTimeout(600);
    const nachTasten = await page.zauber();
    pruefe('ZS1 … die Tasten + und − ändern die Stufe nicht', nachTasten.hinweis === z0.hinweis && nachTasten.kleiner === 'aus', nachTasten.hinweis);
    await page.tippe('#ed-groesser'); await page.waitForFunction(() => !document.querySelector('.zauber-warte')); await page.waitForTimeout(150);
    const z1 = await page.zauber();
    pruefe('ZS2 „Größer“: die zweite Stufe – jetzt gehen „Kleiner“, „Größer“ und „Übernehmen“', z1.kleiner === 'an' && z1.groesser === 'an' && gleicherSatz(z1.hinweis, soll.saetze[1]), JSON.stringify(z1));
    await page.tippe('#ed-groesser'); await page.waitForFunction(() => !document.querySelector('.zauber-warte')); await page.waitForTimeout(150);
    const z2 = await page.zauber();
    pruefe('ZS2 … noch einmal „Größer“: die größte Stufe (über die Fläche hinaus, in Stücken) – „Größer“ ist aus', z2.kleiner === 'an' && z2.groesser === 'aus' && gleicherSatz(z2.hinweis, soll.saetze[2]), JSON.stringify(z2));
    await page.tippe('#ed-kleiner'); await page.waitForTimeout(250);
    await page.tippe('#ed-kleiner'); await page.waitForTimeout(250);
    const zurueck = await page.zauber();
    pruefe('ZS3 Zweimal „Kleiner“: wieder die erste Stufe – derselbe Satz wie am Anfang, „Kleiner“ aus (ohne neu zu rechnen)', zurueck.hinweis === z0.hinweis && zurueck.kleiner === 'aus' && zurueck.groesser === 'an', JSON.stringify(zurueck));
    await page.tippe('#ed-uebernehmen'); await page.waitForTimeout(400);
    const neu = (await page.garten()).objekte.filter((o) => o.id !== HAUS.id);
    pruefe('ZS3 „Übernehmen“ auf der ersten Stufe: ein Weg (samt der Terrasse aus demselben Pflaster – der Zauberstab kann sie nicht trennen), so groß wie die Vorschau', neu.length === 1 && neu[0].typ === 'weg' && etwa(qmVon(neu[0].coords), soll.flaechen[0], 1.5) && imRing(T.weg, neu[0].coords), neu.map((o) => `${o.typ} ${qmVon(o.coords).toFixed(1)} m²`).join(', '));
  });

  // =======================================================================
  // Teil 3: Ein Auto im Höhenmodell (auf dem Stellplatz)
  // =======================================================================
  await teil(3, 'Auto im Höhenmodell (Desktop)', {}, { auto: true }, async (page) => {
    await oeffneGarten(page);
    await zauberstabWaehlen(page, 'stellplatz');
    await tippeZauber(page, T.auto);
    const aufAuto = await page.zauber();
    pruefe(`ZA1 Tipp auf das Auto (nur im Höhenmodell, 1,5 m): der ganze Stellplatz, ohne Hinweis – „${SOLL_AUTO.stellplatz.saetze[0]}“`, SOLL_AUTO.stellplatz.geht && SOLL_AUTO.stellplatz.ringe[0] === 1 && gleicherSatz(aufAuto.hinweis, SOLL_AUTO.stellplatz.saetze[0]) && /^Stellplatz, rund 5\d m² – „Größer“ oder „Übernehmen“\.$/.test(aufAuto.hinweis), aufAuto.hinweis);
    await tippeZauber(page, T.nebenAuto);
    const neben = await page.zauber();
    pruefe('ZA1 … daneben getippt: derselbe Stellplatz (das Loch, das das Auto im Höhenmodell macht, wird gefüllt)', gleicherSatz(neben.hinweis, SOLL_AUTO.neben.saetze[0]) && zahlIn(neben.hinweis) === zahlIn(aufAuto.hinweis), neben.hinweis);
    await page.tippe('#ed-uebernehmen'); await page.waitForTimeout(400);
    const neu = (await page.garten()).objekte.filter((o) => o.id !== HAUS.id);
    pruefe('ZA1 … übernommen: ein Stellplatz, der auch dort liegt, wo das Auto im Höhenmodell steht', neu.length === 1 && neu[0].typ === 'stellplatz' && imRing(T.auto, neu[0].coords) && imRing(T.nebenAuto, neu[0].coords) && etwa(qmVon(neu[0].coords), 50, 3), neu.map((o) => `${o.typ} ${qmVon(o.coords).toFixed(1)} m²`).join(', '));
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(400);
    await zauberstabWaehlen(page, 'rasen');
    await tippeZauber(page, T.auto);
    const rasen = await page.zauber();
    pruefe(`ZA2 Mit Typ Rasen auf das Auto getippt: dieselbe Form – mit dem Hinweis „hoch“ (nie eine Sperre): „${SOLL_AUTO.rasenAufAuto.saetze[0]}“`, gleicherSatz(rasen.hinweis, SOLL_AUTO.rasenAufAuto.saetze[0]) && rasen.hinweis.includes('hier steht etwas über 0,5 m hoch') && rasen.uebernehmen === 'an', rasen.hinweis);
  });

  // =======================================================================
  // Teil 4: Hinweis „hoch“, außerhalb, Gebäude (auch von Hand gezeichnet)
  // =======================================================================
  await teil(4, 'Hinweis, außerhalb, Gebäude (Desktop)', {}, {}, async (page) => {
    await oeffneGarten(page);
    await zauberstabWaehlen(page, 'rasen');
    await tippeZauber(page, T.krone);
    const krone = await page.zauber();
    pruefe(`ZG1 Unter der Krone des Laubbaums (im Höhenmodell 8 m): EIN Satz mit dem Hinweis „hoch“ – „${SOLL.krone.saetze[SOLL.krone.start]}“`, SOLL.krone.geht && gleicherSatz(krone.hinweis, SOLL.krone.saetze[SOLL.krone.start]) && krone.hinweis.includes('hier steht etwas über 0,5 m hoch: Form bitte prüfen.') && krone.uebernehmen === 'an', krone.hinweis);
    // außerhalb des Grundstücks (westlich davon – im Bild, nicht unter der Leiste)
    const [ax, ay] = page.px(...T.aussen);
    const bild = page.viewportSize();
    await tippeZauber(page, T.aussen);
    const aussen = await page.zauber();
    pruefe('ZG2 Ein Tipp neben das Grundstück: „Tippe in dein Grundstück.“ – die Vorschau von eben ist weg, „Übernehmen“ nicht da', ax > 10 && ay > 10 && ax < bild.width && SOLL.aussen.grund === 'ausserhalb' && aussen.hinweis === L.zAusserhalb && aussen.uebernehmen === null && aussen.kleiner === null && aussen.abbrechen === 'an', JSON.stringify({ aussen, ax, ay }));
    // im Haus (ein Gebäude des Plans, aus dem Kataster)
    await tippeZauber(page, T.haus);
    pruefe('ZG3 Ein Tipp ins Haus mit Typ Rasen: „Hier steht ein Gebäude – für Gebäude einen Gebäude-Typ wählen.“', SOLL.haus.grund === 'gebaeude' && (await page.hinweis()) === L.zGebaeude, await page.hinweis());
    await page.tippe('.chip[data-typ="haus"]'); await page.waitForTimeout(250);
    const hausTyp = await page.zauber();
    pruefe('ZG3 … ein anderer Typ (Haus): Der Zauberstab bleibt gewählt, die Meldung ist weg („Tippe in die Fläche …“)', hausTyp.typ === 'haus' && hausTyp.segment === 'ed-form-zauber' && hausTyp.hinweis === L.zStart, JSON.stringify(hausTyp));
    await tippeZauber(page, T.haus);
    pruefe(`ZG3 … mit Typ Haus geht es: „${SOLL.hausAlsHaus.saetze[SOLL.hausAlsHaus.start]}“`, SOLL.hausAlsHaus.geht && gleicherSatz(await page.hinweis(), SOLL.hausAlsHaus.saetze[SOLL.hausAlsHaus.start]), await page.hinweis());
    await page.keyboard.press('Escape'); await page.waitForTimeout(250);

    // ---- ein von Hand gezeichnetes Gartenhaus (das Raster ist schon gerechnet) ----
    await page.tippe('.chip[data-typ="gartenhaus"]'); await page.waitForTimeout(150);
    await page.tippe('#ed-form-rechteck'); await page.waitForTimeout(100);
    await page.tippeMeter([21, 2]); await page.waitForTimeout(150);
    await page.tippeMeter([23, 5]); await page.waitForTimeout(400);
    await page.tippe('#ed-confirm'); await page.waitForTimeout(300);
    const gh = (await page.garten()).objekte.find((o) => o.typ === 'gartenhaus');
    pruefe('ZG4 Ein Gartenhaus von Hand gezeichnet (Rechteck, 2 m × 3 m)', !!gh && etwa(qmVon(gh.coords), 6, 0.5), gh ? `${qmVon(gh.coords).toFixed(2)} m²` : 'keins');
    await zauberstabWaehlen(page, 'rasen');
    await tippeZauber(page, T.gartenhaus);
    pruefe('ZG4 … ein Tipp hinein mit Typ Rasen: „Hier steht ein Gebäude …“ (das Gartenhaus sperrt – das Raster ist mit ihm neu gerechnet)', (await page.hinweis()) === L.zGebaeude, await page.hinweis());
    await tippeZauber(page, T.rasen);
    await page.tippe('#ed-uebernehmen'); await page.waitForTimeout(400);
    const rasen = (await page.garten()).objekte.filter((o) => o.typ === 'rasen');
    pruefe('ZG4 … ein Rasen daneben spart das Gartenhaus aus (kein Rasen-Stück enthält es)', rasen.length > 0 && rasen.some((o) => imRing(T.rasen, o.coords)) && rasen.every((o) => !imRing(T.gartenhaus, o.coords)), `${rasen.length} Rasen-Stücke`);
  });

  // =======================================================================
  // Teil 5: Ein Gebäude, das nur das Kataster kennt
  // =======================================================================
  await teil(5, 'Gebäude nur im Kataster (Desktop)', {}, {}, async (page) => {
    // „Automatisch ergänzen“ mit der Garage im Kataster: Sie wird ein
    // Vorschlag (nicht im Plan) – die Sitzung kennt sie trotzdem.
    page.kat.antwort = () => HN.katasterGml({ garage: true });
    await oeffneGarten(page);
    await page.tippe('#ed-ergaenzen');
    await page.waitForFunction(() => !document.getElementById('ed-pruefkarte').hidden, null, { timeout: 15000 });
    await page.waitForTimeout(300);
    await page.tippe('#pk-spaeter'); await page.waitForTimeout(400);
    const g = await page.garten();
    pruefe('ZG5 Nach „Automatisch ergänzen“ (Kataster mit Garage) und „Später“: Die Garage ist ein offener Vorschlag, nicht im Plan', !!g && g.objekte.every((o) => o.typ !== 'garage') && g.vorschlaege && g.vorschlaege.offen.some((v) => v.objekt.typ === 'garage') && page.kat.zahl === 1, JSON.stringify({ objekte: g && g.objekte.map((o) => o.typ), kataster: page.kat.zahl }));
    await zauberstabWaehlen(page, 'rasen');
    await tippeZauber(page, T.garage);
    pruefe('ZG5 … ein Tipp mit Typ Rasen dorthin, wo die Garage laut Kataster steht (im Luftbild ist dort Rasen): „Hier steht ein Gebäude …“ – die Gebäude des Katasters zählen mit', (await page.hinweis()) === L.zGebaeude, await page.hinweis());
    await tippeZauber(page, T.rasenNord);
    pruefe(`ZG5 … daneben geht es (nördlich des Wegs) – ohne die Fläche der Garage: „${SOLL_GARAGE.rasenNord.saetze[SOLL_GARAGE.rasenNord.start]}“ (ohne Garage wären es ${zahlIn(SOLL.rasenNord.saetze[SOLL.rasenNord.start])} m²)`, SOLL_GARAGE.garage.grund === 'gebaeude' && gleicherSatz(await page.hinweis(), SOLL_GARAGE.rasenNord.saetze[SOLL_GARAGE.rasenNord.start]) && zahlIn(await page.hinweis()) < zahlIn(SOLL.rasenNord.saetze[SOLL.rasenNord.start]) - 50, await page.hinweis());
    pruefe('ZG5 … das Kataster wurde dafür nicht noch einmal gefragt', page.kat.zahl === 1, `${page.kat.zahl} Anfragen`);
  });

  // =======================================================================
  // Teil 6: Keine Fläche zu umfahren
  // =======================================================================
  await teil(6, 'Keine Fläche (Desktop)', {}, {}, async (page) => {
    await oeffneGarten(page, [garten([HAUS, TASCHE])]);
    await zauberstabWaehlen(page, 'rasen');
    await tippeZauber(page, T.tasche);
    const z = await page.zauber();
    pruefe('ZK1 Ein Tipp in die Tasche des U-förmigen Gartenhauses (0,6 m × 0,7 m, ringsum Gebäude und Grenze): „Hier ließ sich keine Fläche umfahren – ein Stück daneben tippen.“ – keine Vorschau, kein „Übernehmen“', SOLL_TASCHE.tasche.grund === 'keine-flaeche' && z.hinweis === L.zKeineFlaeche && z.uebernehmen === null && z.kleiner === null && z.abbrechen === 'an', JSON.stringify(z));
    await tippeZauber(page, T.rasen);
    pruefe('ZK1 … ein Stück daneben geht es wieder', (await page.zauber()).uebernehmen === 'an', await page.hinweis());
  });

  // =======================================================================
  // Teil 7: Ein zu großes Grundstück
  // =======================================================================
  await teil(7, 'Zu großes Grundstück (Desktop)', {}, {}, async (page) => {
    // Erst im üblichen Garten den Zauberstab wählen und schließen – dann den
    // großen öffnen: Dort wird frei gezeichnet.
    await saeen(page, [garten(), grosserGarten()]);
    await page.goto(URL_APP); await page.waitForTimeout(1200);
    await page.tippe('.garten__oeffnen:has-text("Zaubergarten")'); await page.warteAufEditor();
    await page.messeGrundstueck();
    await zauberstabWaehlen(page, 'rasen');
    await page.tippe('#ed-close'); await page.waitForTimeout(500);
    const vorher = page.luft.zahl('farbe');
    await page.tippe('#gaerten-knopf').catch(() => {});
    await page.waitForTimeout(300);
    await page.tippe('.garten__oeffnen:has-text("Großer Garten")'); await page.warteAufEditor();
    await page.tippe('.chip[data-typ="rasen"]'); await page.waitForTimeout(200);
    const seg = await page.evaluate(() => { const e = document.getElementById('ed-form-zauber'); return { da: e.getClientRects().length > 0, aus: e.getAttribute('aria-disabled'), titel: e.title, aktiv: document.querySelector('#ed-form .seg.is-active').id }; });
    pruefe('ZZ1 70 m × 70 m: „Zauberstab“ steht da, ist aber ausgegraut (mit dem Hinweis unter der Maus); es wird frei gezeichnet („Frei zeichnen“ gewählt)', seg.da && seg.aus === 'true' && seg.titel === L.zZuGross && seg.aktiv === 'ed-form-frei' && (await page.hinweis()) === '„Rasen“: Ecken nacheinander antippen.', JSON.stringify(seg) + ' · ' + (await page.hinweis()));
    // (Ausgegraut mit aria-disabled: Playwright tippt so einen Knopf nicht von
    // sich aus an – ein Mensch kann es. Darum ein Tipp auf seine Stelle.)
    const r = await page.rahmen('#ed-form-zauber');
    await page.tippeAuf(r.l + r.b / 2, r.o + r.h / 2); await page.waitForTimeout(300);
    const z = await page.zauber();
    pruefe('ZZ1 … ein Tipp darauf: „Für so ein großes Grundstück gibt es keinen Zauberstab.“ – es bleibt beim freien Zeichnen', z.hinweis === L.zZuGross && z.segment === 'ed-form-frei', JSON.stringify(z));
    await page.waitForTimeout(500);
    pruefe('ZZ1 … und es geht keine Anfrage an das Luftbild hinaus', page.luft.zahl('farbe') === vorher && page.luft.zahl('infrarot') === page.luft.zahl('farbe'), `${page.luft.zahl('farbe')} Farbbilder (vorher ${vorher})`);
  });

  // =======================================================================
  // Teil 8: Laden – langsam, nicht erreichbar, ohne Höhenmodell
  // =======================================================================
  await teil(8, 'Laden: langsam, nicht erreichbar, ohne Höhen (Desktop)', {}, {}, async (page) => {
    await oeffneGarten(page);
    page.luft.schranke.zu(); // (das Luftbild kommt erst, wenn derweil getippt ist)
    await zauberstabWaehlen(page, 'rasen', { warten: false });
    await page.waitForTimeout(300);
    pruefe('ZL1 Das Luftbild kommt langsam: „Luftbild für den Zauberstab wird geladen …“', (await page.hinweis()) === L.zLaedt, await page.hinweis());
    await page.zeitenMessen();
    await page.tippeMeter(T.rasen); await page.waitForTimeout(400);
    const derweil = await page.zauber();
    pruefe('ZL1 … ein Tipp derweil: Die Wartemarke dreht sich an der Stelle, die Leiste sagt weiter „… wird geladen …“', derweil.warte && derweil.hinweis === L.zLaedt && derweil.uebernehmen === null, JSON.stringify(derweil));
    page.luft.schranke.auf();
    await page.waitForFunction(() => !document.querySelector('.zauber-warte'), null, { timeout: 15000 }); await page.waitForTimeout(150);
    pruefe('ZL1 … sobald das Luftbild da ist, wird dieser Tipp gerechnet: die Vorschau', gleicherSatz(await page.hinweis(), SOLL.rasen.saetze[SOLL.rasen.start]), await page.hinweis());
  });
  await teil(9, 'Laden: nicht erreichbar, dann wieder (Desktop)', {}, { luftbild: 'fehler' }, async (page) => {
    await oeffneGarten(page);
    await zauberstabWaehlen(page, 'rasen', { warten: false });
    await page.warteAufHinweis(L.zNichtErreichbar);
    pruefe('ZL2 Das Farbbild kommt nicht (Status 500): „Das Luftbild ist gerade nicht abrufbar – bitte später noch einmal.“', (await page.hinweis()) === L.zNichtErreichbar && page.luft.zahl('farbe') === 1, `${await page.hinweis()} · ${page.luft.zahl('farbe')} Farbbilder`);
    await tippeZauber(page, T.rasen);
    pruefe('ZL2 … ein Tipp versucht es neu (eine Anfrage mehr) – wieder nicht erreichbar', (await page.hinweis()) === L.zNichtErreichbar && page.luft.zahl('farbe') === 2, `${await page.hinweis()} · ${page.luft.zahl('farbe')} Farbbilder`);
    page.luft.modus = 'sommer';
    // (Ein zweiter Tipp an derselben Stelle binnen 0,5 s gälte als zweiter
    // Tipp eines Doppeltipps – siehe Teil 12.)
    await page.waitForTimeout(700);
    await tippeZauber(page, T.rasen);
    pruefe('ZL2 … ist der Dienst wieder da, geht es mit dem nächsten Tipp', gleicherSatz(await page.hinweis(), SOLL.rasen.saetze[SOLL.rasen.start]) && page.luft.zahl('farbe') === 3, `${await page.hinweis()} · ${page.luft.zahl('farbe')} Farbbilder`);
  });
  await teil(10, 'Ohne Höhenmodell (Desktop)', {}, { hoehen: 'aus' }, async (page) => {
    await oeffneGarten(page);
    await zauberstabWaehlen(page, 'stellplatz');
    await tippeZauber(page, T.auto);
    const z = await page.zauber();
    pruefe('ZL3 Das Höhenmodell ist nicht erreichbar: Der Zauberstab geht trotzdem (ohne Höhenkante) – eine Vorschau mit „Übernehmen“', z.uebernehmen === 'an' && /^Stellplatz, rund /.test(z.hinweis), z.hinweis);
  });

  // =======================================================================
  // Teil 11: Esc, Abbrechen; Rückgängig mit Vorschau
  // =======================================================================
  await teil(11, 'Esc, Abbrechen, Rückgängig mit Vorschau (Desktop)', {}, {}, async (page) => {
    await oeffneGarten(page);
    const leer = await page.farbeBei(page.px(...T.rasen));
    await zauberstabWaehlen(page, 'rasen');
    await tippeZauber(page, T.rasen);
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    const esc = await page.zauber();
    const farbe = await page.farbeBei(page.px(...T.rasen));
    pruefe('ZE1 Esc mit einer Vorschau: Der Zauberstab ist beendet (kein Typ gewählt), die Vorschau ist weg, nichts kam in den Plan', esc.typ === null && esc.uebernehmen === null && Math.abs(farbe[1] - leer[1]) < 12 && ((await page.garten()) === null || (await page.garten()).objekte.length === 1), `${JSON.stringify(esc)} · Farbe ${leer} -> ${farbe}`);
    await zauberstabWaehlen(page, 'rasen');
    await tippeZauber(page, T.rasen);
    await page.tippe('#ed-cancel'); await page.waitForTimeout(300);
    const ab = await page.zauber();
    pruefe('ZE1 … ebenso das rote „Abbrechen“', ab.typ === null && ab.uebernehmen === null && ((await page.garten()) === null || (await page.garten()).objekte.length === 1), JSON.stringify(ab));

    // ---- Rückgängig, solange eine Vorschau zu sehen ist ----
    await zauberstabWaehlen(page, 'rasen');
    pruefe('ZU1 Vor dem ersten Tipp (nichts im Plan geändert): „Rückgängig“ und „Wiederholen“ aus', (await page.verlauf()) === 'aus/aus', await page.verlauf());
    await tippeZauber(page, T.rasen);
    pruefe('ZU1 Mit einer Vorschau ist „Rückgängig“ bedienbar (es nimmt sie zurück), „Wiederholen“ nicht', (await page.verlauf()) === 'an/aus', await page.verlauf());
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(400);
    const zu = await page.zauber();
    pruefe('ZU1 „Rückgängig“: Die Vorschau ist weg, der Zauberstab bleibt gewählt („Tippe in die Fläche …“), der Plan ist unverändert', zu.typ === 'rasen' && zu.segment === 'ed-form-zauber' && zu.hinweis === L.zStart && zu.uebernehmen === null && ((await page.garten()) === null || (await page.garten()).objekte.length === 1) && (await page.verlauf()) === 'aus/aus', JSON.stringify(zu) + ' · ' + (await page.verlauf()));
    // Strg + Z ebenso
    await tippeZauber(page, T.rasen);
    await page.keyboard.press('Control+z'); await page.waitForTimeout(300);
    pruefe('ZU1 … ebenso Strg + Z', (await page.zauber()).uebernehmen === null && (await page.hinweis()) === L.zStart, await page.hinweis());
    // Zwei „Übernehmen“: zwei Schritte
    await zauberstabWaehlen(page, 'pool');
    await tippeZauber(page, [32, 26]);
    await page.tippe('#ed-uebernehmen'); await page.waitForTimeout(400);
    await tippeZauber(page, T.weg);
    await page.tippe('#ed-uebernehmen'); await page.waitForTimeout(400);
    const zwei = (await page.garten()).objekte.map((o) => o.typ);
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(400);
    const eins = (await page.garten()).objekte.map((o) => o.typ);
    pruefe('ZU2 Zwei „Übernehmen“ (Pool, dann Weg mit Typ Pool) sind zwei Schritte: „Rückgängig“ nimmt nur das zweite zurück', zwei.length === 3 && eins.length === 2 && eins.includes('pool'), `${zwei} -> ${eins}`);
    await page.tippe('#ed-vor'); await page.waitForTimeout(400);
    pruefe('ZU2 … „Wiederholen“ bringt es wieder', (await page.garten()).objekte.length === 3, `${(await page.garten()).objekte.length} Objekte`);
  });

  // =======================================================================
  // Teil 12: Doppelklick (Desktop) – die Karte zoomt nicht, kein zweiter Ansatz
  // =======================================================================
  await teil(12, 'Doppelklick (Desktop)', {}, {}, async (page) => {
    await oeffneGarten(page);
    await zauberstabWaehlen(page, 'weg');
    const massstab = await page.massstab();
    // Zwei Klicks gleich nacheinander auf die Mitte des Wegs – für den
    // Browser ein Doppelklick, und der zoomt die Karte sonst.
    const [x, y] = page.px(...T.weg);
    const vorschauDa = async () => { await page.waitForFunction(() => !document.querySelector('.zauber-warte'), null, { timeout: 15000 }); await page.waitForTimeout(800); };
    await doppelklick(page, [x, y], { abstand: 90 });
    await vorschauDa();
    const nach = await page.massstab();
    pruefe('ZD1 Ein Doppelklick im Zauberstab zoomt die Karte nicht', etwa(nach, massstab, massstab * 0.02), `${massstab.toFixed(2)} -> ${nach.toFixed(2)} Bildpunkte je Meter`);
    // Noch einmal, der zweite 9 Bildpunkte daneben (schon auf dem Rasen):
    // Setzte er noch einmal an, zeigte die Vorschau den Rasen (mit Typ Weg).
    await doppelklick(page, [x, y], { abstand: 90, dann: [x, y - 9] });
    await vorschauDa();
    pruefe('ZD1 … und sein zweiter Klick (9 Bildpunkte daneben, auf dem Rasen) setzt nicht noch einmal an: die Vorschau des Wegs', gleicherSatz(await page.hinweis(), SOLL.weg.saetze[SOLL.weg.start]), await page.hinweis());
    // Ein langsamer zweiter Klick an derselben Stelle setzt dagegen neu an
    // (er beginnt wieder bei der ersten Stufe).
    await page.tippe('#ed-groesser'); await page.waitForFunction(() => !document.querySelector('.zauber-warte')); await page.waitForTimeout(700);
    await page.mouse.click(x, y); await page.waitForFunction(() => !document.querySelector('.zauber-warte')); await page.waitForTimeout(200);
    pruefe('ZD1 … ein späterer Klick an derselben Stelle setzt neu an (wieder die erste Stufe)', (await page.hinweis()) === SOLL.weg.saetze[0] || gleicherSatz(await page.hinweis(), SOLL.weg.saetze[0]), await page.hinweis());
    // Ein Doppelklick auf „Übernehmen“, links am Rand des Knopfs: Dorthin
    // rückt danach „Schließen“ – das trifft der zweite Klick nicht (siehe
    // DOPPELKLICK_MS in editor.js). In der Mitte ist danach nichts mehr, da
    // fiele ein Fehler nicht auf.
    const knopf = await page.rahmen('#ed-uebernehmen');
    const amRand = [knopf.l + 10, (knopf.o + knopf.u) / 2];
    await doppelklick(page, amRand); await page.waitForTimeout(600);
    const dortJetzt = await page.evaluate((wo) => { const k = document.elementFromPoint(...wo).closest('button'); return k && k.id; }, amRand);
    const g = await page.garten();
    const z = await page.zauber();
    pruefe('ZD1 Ein Doppelklick auf „Übernehmen“ übernimmt einmal – der Editor bleibt offen, der Zauberstab gewählt („Fertig“ steht da), obwohl dort jetzt „Schließen“ steht', dortJetzt === 'ed-close' && !!g && g.objekte.filter((o) => o.typ === 'weg').length === 1 && (await page.sichtbar('#ed-toolbar')) && z.typ === 'weg' && z.segment === 'ed-form-zauber' && z.fertig === 'an', JSON.stringify({ dortJetzt, objekte: g && g.objekte.map((o) => o.typ), z }));
  });

  // =======================================================================
  // Teil 13: Die Karte zeigt das aktuelle Luftbild
  // =======================================================================
  await teil(13, 'Aktuelles Luftbild statt Sommerbild (Desktop, Winterflug)', {}, { luftbild: 'winter' }, async (page) => {
    await oeffneGarten(page);
    await page.waitForFunction(() => /ohne\s+Laub/.test(document.getElementById('luftbild-text').textContent), null, { timeout: 8000 });
    await page.tippe('#luftbild-sommer');
    await page.waitForFunction(() => document.getElementById('luftbild-sommer').getAttribute('aria-pressed') === 'true', null, { timeout: 8000 });
    await page.waitForTimeout(800);
    pruefe('ZB1 Das Sommerbild von Hand eingeschaltet: Die Karte zeigt es (blau)', (await page.kartenbild()) === 'sommer', await page.kartenbild());
    await zauberstabWaehlen(page, 'rasen');
    await page.waitForTimeout(600);
    const knopf = await page.evaluate(() => document.getElementById('luftbild-sommer').getAttribute('aria-pressed'));
    pruefe('ZB1 Mit dem Zauberstab zeigt die Karte das aktuelle Luftbild (rot) – darauf wird umfahren; der Knopf „Sommerbild“ ist nicht mehr gedrückt', (await page.kartenbild()) === 'aktuell' && knopf === 'false', `${await page.kartenbild()} · gedrückt ${knopf}`);
    await tippeZauber(page, T.rasen);
    await page.waitForTimeout(400);
    pruefe('ZB1 … auch mit einer Vorschau kommt das Sommerbild nicht von selbst', (await page.evaluate(() => document.getElementById('luftbild-sommer').getAttribute('aria-pressed'))) === 'false');
    await page.tippe('#ed-cancel'); await page.waitForTimeout(500);
    const nachher = await page.zauber();
    pruefe('ZB2 Danach wie vorher: Die Leiste ohne Werkzeug, „Plan ansehen“ wieder da; die Karte zeigt weiter das aktuelle Luftbild – der Knopf bringt das Sommerbild wieder', nachher.typ === null && nachher.plan === 'an' && (await page.kartenbild()) === 'aktuell', JSON.stringify(nachher));
    await page.tippe('#luftbild-sommer');
    await page.waitForFunction(() => document.getElementById('luftbild-sommer').getAttribute('aria-pressed') === 'true', null, { timeout: 8000 });
    await page.waitForTimeout(800);
    pruefe('ZB2 … ein Tipp auf „Sommerbild“: wieder das Sommerbild', (await page.kartenbild()) === 'sommer', await page.kartenbild());
  });

  // =======================================================================
  // Teil 14: Was von außen kommt, wartet auf das Ende der Vorschau
  // =======================================================================
  await teil(14, 'Ergebnisse einer Suche warten auf das Ende der Vorschau (Desktop)', {}, {}, async (page) => {
    page.kat.antwort = () => HN.katasterGml({ garage: true });
    await oeffneGarten(page);
    page.kat.schranke.zu();
    await page.tippe('#ed-ergaenzen'); await page.waitForTimeout(300);
    await zauberstabWaehlen(page, 'rasen');
    await tippeZauber(page, T.rasenNord);
    // Ob die Ergebnisse warten, ist am Editor zu sehen: Er zählt sie noch
    // nicht. (Im gespeicherten Garten stehen sie schon – siehe ZV7.)
    const imEditor = async () => JSON.stringify({ hinweis: await page.hinweis(), uebernehmen: (await page.zauber()).uebernehmen, nichtMitgezaehlt: await page.sichtbar('#bilanz-vorschlaege'), karte: await pruefKarteZuSehen(page), verlauf: await page.verlauf() });
    const vorher = await imEditor();
    page.kat.schranke.auf();
    await rasenWegeGerechnet(page); await page.waitForTimeout(500); // (Kataster, dann die Höhen aus der Ablage, zuletzt Rasen und Wege – die Suche ist fertig)
    const derweil = await imEditor();
    pruefe('ZW1 Kommen die Ergebnisse der Suche, während die Vorschau zu sehen ist, warten sie: keine Zeile „Nicht mitgezählt“, keine Prüf-Karte, kein Schritt für „Rückgängig“ – die Vorschau bleibt, auch ihr Satz', derweil === vorher && JSON.parse(derweil).uebernehmen === 'an' && !JSON.parse(derweil).nichtMitgezaehlt, derweil === vorher ? derweil : JSON.stringify({ vorher, derweil }));
    await page.tippe('#ed-uebernehmen'); await page.waitForTimeout(800);
    const danach = await page.garten();
    pruefe('ZW1 … nach „Übernehmen“ kommen sie (offene Vorschläge im Garten)', !!(danach && danach.vorschlaege && danach.vorschlaege.offen.length > 0) && danach.objekte.some((o) => o.typ === 'rasen'), JSON.stringify({ offen: danach && danach.vorschlaege && danach.vorschlaege.offen.length, objekte: danach && danach.objekte.length }));
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(400);
    const eins = await page.garten();
    pruefe('ZW1 … als eigener Schritt: „Rückgängig“ nimmt zuerst die Vorschläge zurück – der übernommene Rasen bleibt', !eins.vorschlaege && eins.objekte.some((o) => o.typ === 'rasen'), JSON.stringify({ vorschlaege: !!eins.vorschlaege, objekte: eins.objekte.map((o) => o.typ) }));
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(400);
    pruefe('ZW1 … dann den Rasen', (await page.garten()).objekte.every((o) => o.typ !== 'rasen'), (await page.garten()).objekte.map((o) => o.typ).join(', '));
  });

  // =======================================================================
  // Teile 15 und 16: Die Leiste am iPhone SE (320 und 375 Bildpunkte)
  // =======================================================================
  // Bauplan C9: Die Zeile „Frei zeichnen / Rechteck / Zauberstab“ war bei
  // 320 Bildpunkten 7 Bildpunkte zu breit; „Kleiner“ und „Größer“ stehen
  // dicht nebeneinander, damit die Knöpfe in zwei Reihen passen; jeder Satz
  // des Zauberstabs höchstens zwei Zeilen (bei 320 Bildpunkten waren es bis
  // zur Abnahme drei – die runden Knöpfe lagen dann 21 Bildpunkte im
  // Grundstück, Fund P0)
  // – und die Leiste ist beim Einpassen des Grundstücks mitgemessen.
  for (const [nr, geraet, zeilenMax] of [[15, devices['iPhone SE'], 2], [16, devices['iPhone SE (3rd gen)'], 2]]) {
    const breite = geraet.viewport.width;
    await teil(nr, `Leiste am iPhone SE (${breite} Bildpunkte breit)`, { ...geraet }, {}, async (page) => {
      await oeffneGarten(page);
      await page.tippe('.chip[data-typ="rasen"]'); await page.waitForTimeout(250);
      const zeile = await page.evaluate(() => {
        const box = document.getElementById('ed-form');
        const leiste = document.getElementById('ed-toolbar');
        const lr = leiste.getBoundingClientRect();
        const innenRechts = lr.right - parseFloat(getComputedStyle(leiste).paddingRight);
        const elemente = [...box.querySelectorAll('.seg')].filter((e) => e.getClientRects().length);
        const segs = elemente.map((e) => e.getBoundingClientRect());
        // Je Segment die Zeilen seiner Beschriftung (ein zu schmales bricht
        // „Frei zeichnen“ in zwei Zeilen um, statt hinauszuragen).
        const zeilen = elemente.map((e) => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size; });
        return { zahl: segs.length, ueberlauf: box.scrollWidth - box.clientWidth, rechts: Math.round(Math.max(...segs.map((r) => r.right)) * 10) / 10, innenRechts: Math.round(innenRechts * 10) / 10, eineReihe: segs.every((r) => Math.abs(r.top - segs[0].top) < 1), zeilen };
      });
      pruefe(`ZH${nr} ${breite} Bildpunkte: Die drei Segmente „Frei zeichnen | Rechteck | Zauberstab“ stehen in einer Reihe, jedes einzeilig beschriftet, und passen in die Leiste (nichts ragt hinaus)`, zeile.zahl === 3 && zeile.ueberlauf <= 0 && zeile.rechts <= zeile.innenRechts + 0.5 && zeile.eineReihe && zeile.zeilen.every((n) => n === 1), JSON.stringify(zeile));
      await page.tippe('#ed-form-zauber');
      await page.warteAufHinweis(L.zStart);
      await page.zeitenMessen();
      await tippeZauber(page, T.rasen);
      const z = await page.zauber();
      pruefe(`ZH${nr} … ein Tipp mit dem Finger: die Vorschau (EIN Satz wie nachgerechnet)`, gleicherSatz(z.hinweis, SOLL.rasen.saetze[SOLL.rasen.start]) && z.uebernehmen === 'an', z.hinweis);
      // Die Knöpfe des Zauberstabs mit einer Vorschau – ausgemessen mit
      // „Größer“ und „Kleiner“ bedienbar (am Weg, drei Stufen).
      await page.tippe('.chip[data-typ="weg"]'); await page.waitForTimeout(250);
      await tippeZauber(page, T.weg);
      const knoepfe = await page.evaluate(() => ['ed-kleiner', 'ed-groesser', 'ed-uebernehmen', 'ed-cancel', 'ed-close'].map((id) => {
        const e = document.getElementById(id);
        const r = e.getBoundingClientRect();
        return { id, da: e.getClientRects().length > 0, l: r.left, r: r.right, o: Math.round(r.top) };
      }));
      await page.screenshot({ path: `zauberstab-iphone-se-${breite}.png` }); // (zum Ansehen, tests/ausgabe/)
      const reihen = new Set(knoepfe.filter((k) => k.da).map((k) => k.o)).size;
      const [kl, gr] = knoepfe;
      pruefe(`ZH${nr} … „Kleiner“ und „Größer“ stehen dicht nebeneinander (höchstens 4 Bildpunkte Lücke), alle Knöpfe („Kleiner“, „Größer“, „Übernehmen“, „Abbrechen“, „Schließen“) in höchstens zwei Reihen`, knoepfe.every((k) => k.da) && kl.o === gr.o && gr.l - kl.r >= 0 && gr.l - kl.r <= 4 && reihen <= 2, JSON.stringify({ reihen, knoepfe: knoepfe.map((k) => `${k.id} ${Math.round(k.l)}–${Math.round(k.r)} @${k.o}`) }));
      // Jeder Satz des Zauberstabs – in höchstens zeilenMax Zeilen; mit dem
      // längsten liegt die Leiste (samt runden Knöpfen) nicht über dem
      // Grundstück und seinen Seitenlängen.
      const messung = await page.evaluate((texte) => {
        const h = document.getElementById('ed-hint');
        const alt = h.textContent;
        h.textContent = 'X';
        const eine = h.getBoundingClientRect().height;
        let max = 0, laengster = '', leisteOben = Infinity, knoepfeOben = Infinity;
        for (const t of texte) {
          h.textContent = t;
          const n = Math.round(h.getBoundingClientRect().height / eine);
          if (n >= max) {
            if (n > max) laengster = t;
            max = n;
            leisteOben = Math.min(leisteOben, document.getElementById('ed-toolbar').getBoundingClientRect().top);
            knoepfeOben = Math.min(knoepfeOben, document.querySelector('.toolbar__verlauf').getBoundingClientRect().top);
          }
        }
        h.textContent = alt;
        const v = document.querySelector('.toolbar__verlauf').getBoundingClientRect();
        return { max, laengster, leisteOben, knoepfeOben, knoepfeLinks: v.left };
      }, FV.LAENGSTE_TEXTE.zauberstab);
      pruefe(`ZH${nr} … jeder Satz des Zauberstabs (${FV.LAENGSTE_TEXTE.zauberstab.length}, FV.LAENGSTE_TEXTE.zauberstab) passt in höchstens ${zeilenMax} Zeilen`, messung.max >= 1 && messung.max <= zeilenMax, `${messung.max} Zeilen: „${messung.laengster}“`);
      const ecken = [[0, 0], [BREITE, 0], [BREITE, TIEFE], [0, TIEFE]].map(([x, y]) => page.px(x, y));
      const suedRand = Math.max(...ecken.map((p) => p[1]));
      const rechterRand = Math.max(...ecken.map((p) => p[0]));
      const seiten = await page.seiten();
      const unterLeiste = seiten.filter((s) => s.u > messung.leisteOben);
      const unterKnoepfen = seiten.filter((s) => s.u > messung.knoepfeOben && s.r > messung.knoepfeLinks);
      const knoepfeFrei = (suedRand <= messung.knoepfeOben || rechterRand <= messung.knoepfeLinks) && unterKnoepfen.length === 0;
      // Unten hält das Einpassen höchstens gut die Hälfte der Karte frei
      // (main.js, „unten“: 55 %). Am kleinsten Handy reicht das schon für
      // die höchste Leiste beim Bearbeiten und Zeichnen nicht (vor dem
      // Zauberstab genauso – das Grundstück liegt dort gleich): Dann dürfen
      // die runden Knöpfe in die Südost-Ecke ragen – die Ausgabe sagt es
      // („HINWEIS (offen)“, wie im Test „zeichnen“). Die Leiste selbst nie.
      const anDerGrenze = suedRand >= page.viewportSize().height * 0.45 - 2;
      pruefe(`ZH${nr} … auch dann liegt das Grundstück frei: sein Südrand und seine Seitenlängen über der Leiste (beim Einpassen mitgemessen) – und nicht unter den runden Knöpfen${anDerGrenze ? ' (außer das Einpassen stieß an seine Grenze, siehe „HINWEIS (offen)“)' : ''}`, suedRand <= messung.leisteOben && unterLeiste.length === 0 && (knoepfeFrei || anDerGrenze), JSON.stringify({ suedRand: Math.round(suedRand), leisteOben: Math.round(messung.leisteOben), knoepfeOben: Math.round(messung.knoepfeOben), unterLeiste: unterLeiste.map((s) => s.text), unterKnoepfen: unterKnoepfen.map((s) => s.text) }));
      if (!knoepfeFrei && anDerGrenze) console.log(`HINWEIS (offen) iPhone SE (${breite} Bildpunkte): Mit dem längsten Satz des Zauberstabs ragen die runden Knöpfe ${Math.round(suedRand - messung.knoepfeOben)} Bildpunkte in die Südost-Ecke des Grundstücks – unten hält das Einpassen höchstens gut die Hälfte der Karte frei, und schon die höchste Leiste beim Bearbeiten stößt dort an (vor dem Zauberstab genauso; kommt mit der Überarbeitung der Handy-Bedienung).`);
      await page.tippe('#ed-uebernehmen'); await page.waitForTimeout(400);
      const neu = (await page.garten()).objekte.filter((o) => o.id !== HAUS.id);
      pruefe(`ZH${nr} … „Übernehmen“ mit dem Finger: der Weg im Plan`, neu.length === 1 && neu[0].typ === 'weg', neu.map((o) => o.typ).join(', '));
    });
  }

  // =======================================================================
  // Teil 17: Doppeltipp mit dem Finger (iPhone SE)
  // =======================================================================
  await teil(17, 'Doppeltipp mit dem Finger (iPhone SE)', { ...devices['iPhone SE'] }, {}, async (page) => {
    await oeffneGarten(page);
    await zauberstabWaehlen(page, 'weg');
    const massstab = await page.massstab();
    // (der zweite Tipp 8 Bildpunkte daneben – schon auf dem Rasen)
    const [x, y] = page.px(...T.weg);
    await doppeltipp(page, [x, y], { dann: [x, y - 8] });
    await page.waitForFunction(() => !document.querySelector('.zauber-warte'), null, { timeout: 15000 }); await page.waitForTimeout(800);
    pruefe('ZD2 iPhone SE: Ein Doppeltipp im Zauberstab zoomt die Karte nicht', etwa(await page.massstab(), massstab, massstab * 0.02), `${massstab.toFixed(2)} -> ${(await page.massstab()).toFixed(2)}`);
    pruefe('ZD2 … und sein zweiter Tipp (8 Bildpunkte daneben) setzt nicht noch einmal an: die Vorschau des Wegs', gleicherSatz(await page.hinweis(), SOLL.weg.saetze[SOLL.weg.start]), await page.hinweis());
  });

  // =======================================================================
  // Teil 18: Ein Fenster, in dem die Leiste des Zauberstabs die höchste ist
  // =======================================================================
  // 520 Bildpunkte breit (am Rechner mit Maus): Die Knöpfe des Zauberstabs
  // („Kleiner“, „Größer“, „Übernehmen“, „Abbrechen“, „Schließen“) brauchen
  // dort zwei Reihen, die beim Zeichnen und Bearbeiten nur eine – seine
  // Leiste ist die höchste. Beim Einpassen ist sie mitgemessen
  // (platzFuerLeiste): Das Grundstück liegt auch mit seiner Vorschau und
  // seinem längsten Satz frei.
  await teil(18, 'Fenster, in dem die Leiste des Zauberstabs die höchste ist (520 × 700)', { viewport: { width: 520, height: 700 } }, {}, async (page) => {
    await oeffneGarten(page);
    const ecken = [[0, 0], [BREITE, 0], [BREITE, TIEFE], [0, TIEFE]].map(([x, y]) => page.px(x, y));
    const suedRand = Math.max(...ecken.map((p) => p[1]));
    const rechterRand = Math.max(...ecken.map((p) => p[0]));
    const reihen = () => page.evaluate(() => new Set([...document.querySelectorAll('.toolbar__actions > *')].filter((e) => e.getClientRects().length).map((e) => Math.round(e.getBoundingClientRect().top))).size);
    // Zum Vergleich: frei zeichnen mit Ecken (die Knöpfe „Punkt zurück“,
    // „Fläche fertig“, „Abbrechen“, „Schließen“)
    await page.tippe('.chip[data-typ="beet"]'); await page.waitForTimeout(150);
    await page.tippe('#ed-form-frei');
    await page.tippeMeter([30, 2]); await page.waitForTimeout(100);
    await page.tippeMeter([33, 2]); await page.waitForTimeout(100);
    await page.tippeMeter([33, 4]); await page.waitForTimeout(250);
    const reihenFrei = await reihen();
    await page.tippe('#ed-cancel'); await page.waitForTimeout(250);
    await zauberstabWaehlen(page, 'weg');
    await tippeZauber(page, T.weg);
    const reihenZauber = await reihen();
    pruefe('ZH18 520 Bildpunkte: Die Knöpfe des Zauberstabs brauchen zwei Reihen, die beim freien Zeichnen eine – hier ist seine Leiste die höchste', reihenZauber === 2 && reihenFrei === 1, `Zauberstab ${reihenZauber}, frei ${reihenFrei} Reihe(n)`);
    const messung = await page.evaluate((texte) => {
      const h = document.getElementById('ed-hint');
      const alt = h.textContent;
      let leisteOben = Infinity, knoepfeOben = Infinity;
      for (const t of texte) {
        h.textContent = t;
        leisteOben = Math.min(leisteOben, document.getElementById('ed-toolbar').getBoundingClientRect().top);
        knoepfeOben = Math.min(knoepfeOben, document.querySelector('.toolbar__verlauf').getBoundingClientRect().top);
      }
      h.textContent = alt;
      return { leisteOben, knoepfeOben, knoepfeLinks: document.querySelector('.toolbar__verlauf').getBoundingClientRect().left };
    }, FV.LAENGSTE_TEXTE.zauberstab);
    const seiten = await page.seiten();
    const verdeckt = seiten.filter((s) => s.u > messung.leisteOben || (s.u > messung.knoepfeOben && s.r > messung.knoepfeLinks));
    pruefe('ZH18 … beim Einpassen ist sie mitgemessen: Mit der Vorschau und jedem Satz des Zauberstabs liegen Südrand und Seitenlängen des Grundstücks über der Leiste und nicht unter den runden Knöpfen', suedRand <= messung.leisteOben && (suedRand <= messung.knoepfeOben || rechterRand <= messung.knoepfeLinks) && verdeckt.length === 0, JSON.stringify({ suedRand: Math.round(suedRand), rechterRand: Math.round(rechterRand), leisteOben: Math.round(messung.leisteOben), knoepfeOben: Math.round(messung.knoepfeOben), knoepfeLinks: Math.round(messung.knoepfeLinks), verdeckt: verdeckt.map((s) => s.text) }));
  });

  // =======================================================================
  // Teile 19 bis 22: Zusammen mit Rasen und Wegen (Teil B der Suche)
  // =======================================================================
  // Ein Garten mit dem Haus, in dem alle Funde von Teil A (Höhenmodell,
  // ERWARTET.fein im Höhen-Nachbau) schon beantwortet sind: „Automatisch
  // ergänzen“ findet dort für Teil A nichts mehr – es kommt nur Teil B.
  const ohneTeilA = () => garten([HAUS], {
    vorschlaege: { stand: '2024-06-29', genau: 'fein', offen: [], erledigt: HN.ERWARTET.fein.map((e) => ({ typ: e.typ, ort: lngLat(HN.wo(e.teil)), antwort: 'gibt-es-nicht', stand: '2024-06-29' })) },
  });
  // Läuft keine Suche mehr? (Die Knöpfe der Suche sind dann nicht gesperrt –
  // auch wenn sie gerade nicht zu sehen sind.)
  const sucheFertig = (page, ms = 25000) => page.waitForFunction(() => !document.getElementById('ed-ergaenzen').disabled && !document.getElementById('ed-auto').disabled, null, { timeout: ms });
  // „Automatisch ergänzen“, dann den Zauberstab wählen, bevor die Suche fertig
  // ist, und auf ihr Ende warten. Das Luftbild kommt dafür erst, wenn er
  // gewählt ist: Auf einem beschäftigten Rechner war sie sonst manchmal schon
  // vorher fertig – Rasen und Wege kamen dann gleich in den Garten, statt auf
  // den Zauberstab zu warten.
  const sucheDannZauberstab = async (page) => {
    page.luft.schranke.zu();
    await page.tippe('#ed-ergaenzen'); await page.waitForTimeout(100);
    await zauberstabWaehlen(page, 'rasen', { warten: false });
    page.luft.schranke.auf();
    await sucheFertig(page);
  };

  await teil(19, 'Rasen und Wege kommen, während der Zauberstab gewählt ist (Desktop)', {}, {}, async (page) => {
    await oeffneGarten(page, [ohneTeilA()]);
    await sucheDannZauberstab(page); await page.waitForTimeout(600);
    const derweil = await page.garten();
    const z0 = await page.zauber();
    // (Im gespeicherten Garten stehen sie schon – lädt die Seite neu, sind
    // sie nicht verloren. Der Editor kennt sie noch nicht: Er zählt sie
    // nicht, und für „Rückgängig“ gibt es nichts.)
    const offenIm = (g) => (g && g.flaechenvorschlaege ? g.flaechenvorschlaege.offen.length : 0);
    const bilanz0 = await page.sichtbar('#bilanz-vorschlaege');
    const verlauf0 = await page.verlauf();
    pruefe('ZT1 Die Suche ist fertig (Teil B gerechnet), der Zauberstab noch gewählt: Rasen und Wege warten – keine Prüf-Karte, keine Zeile „Nicht mitgezählt“, nichts für „Rückgängig“, „Plan ansehen“ nicht da; im gespeicherten Garten stehen die 12 schon', offenIm(derweil) === 12 && !bilanz0 && verlauf0 === 'aus/aus' && !(await pruefKarteZuSehen(page)) && z0.segment === 'ed-form-zauber' && z0.plan === null, JSON.stringify({ offenB: offenIm(derweil), bilanz0, verlauf0, z: z0 }));
    // Eine Fläche übernehmen – Teil B wartet weiter.
    await page.warteAufHinweis(L.zStart);
    await tippeZauber(page, T.rasen);
    await page.tippe('#ed-uebernehmen'); await page.waitForTimeout(600);
    const nachUebernehmen = await page.garten();
    const rasen = nachUebernehmen.objekte.filter((o) => o.typ === 'rasen').length;
    const bilanz1 = await page.sichtbar('#bilanz-vorschlaege');
    pruefe('ZT1 … „Übernehmen“: die Rasenflächen im Plan – Rasen und Wege warten weiter (der Zauberstab ist noch gewählt), im Speicher nur noch, was davon nicht schon im Plan ist', rasen === SOLL.rasen.ringe[SOLL.rasen.start] && offenIm(nachUebernehmen) > 0 && offenIm(nachUebernehmen) < 12 && !bilanz1 && !(await pruefKarteZuSehen(page)), JSON.stringify({ rasen, offenB: offenIm(nachUebernehmen), bilanz1 }));
    const anfragen = { farbe: page.luft.zahl('farbe'), infrarot: page.luft.zahl('infrarot'), hoehen: page.hoehen.zahl('karte-fein') };
    pruefe('ZT2 Suche (Teil A und Teil B) und Zauberstab teilen Luftbild und Höhen: je EINE Anfrage für Farb- und Infrarotbild und die Höhen', anfragen.farbe === 1 && anfragen.infrarot === 1 && anfragen.hoehen === 1, JSON.stringify(anfragen));
    // „Fertig“: Teil B kommt – als eigener Schritt, ohne Prüf-Karte.
    await page.tippe('#ed-confirm'); await page.waitForTimeout(800);
    const g = await page.garten();
    const offenB = g.flaechenvorschlaege ? g.flaechenvorschlaege.offen.length : 0;
    const ruhe = await page.zauber();
    pruefe('ZT3 „Fertig“ beendet den Zauberstab – jetzt kommen Rasen und Wege in den Garten (offene Vorschläge); die Prüf-Karte geht nicht von selbst auf, die Leiste sagt, was offen ist, „Vorschläge prüfen (n)“ steht da – und „Plan ansehen“ (in Ruhe)', offenB > 0 && !(await pruefKarteZuSehen(page)) && ruhe.hinweis === FV.LEISTE.offen(offenB) && (await page.text('#ed-pruefen')) === V.KNOEPFE.pruefen(offenB) && ruhe.plan === 'an', JSON.stringify({ offenB, hinweis: ruhe.hinweis, pruefen: await page.text('#ed-pruefen'), plan: ruhe.plan }));
    pruefe('ZT3 … die übernommenen Rasenflächen sind dabei nicht noch einmal Vorschläge (dort ist der Plan schon)', !g.flaechenvorschlaege.offen.some((v) => v.objekt.typ === 'rasen' && imRing(T.rasen, v.objekt.coords)), g.flaechenvorschlaege.offen.map((v) => v.objekt.typ).join(', '));
    // Rückgängig: erst Teil B, dann die Rasenflächen.
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(500);
    const eins = await page.garten();
    pruefe('ZT4 „Rückgängig“ nimmt zuerst Rasen und Wege zurück (EIN Schritt) – die übernommenen Rasenflächen bleiben', !eins.flaechenvorschlaege && eins.objekte.filter((o) => o.typ === 'rasen').length === rasen && !(await pruefKarteZuSehen(page)), JSON.stringify({ flaechenvorschlaege: !!eins.flaechenvorschlaege, objekte: eins.objekte.map((o) => o.typ) }));
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(500);
    pruefe('ZT4 … dann die Rasenflächen', (await page.garten()).objekte.every((o) => o.typ !== 'rasen'), (await page.garten()).objekte.map((o) => o.typ).join(', '));
    await page.tippe('#ed-vor'); await page.waitForTimeout(400);
    await page.tippe('#ed-vor'); await page.waitForTimeout(500);
    const wieder = await page.garten();
    pruefe('ZT4 … „Wiederholen“ zweimal: Rasenflächen und Rasen und Wege wieder da', wieder.objekte.filter((o) => o.typ === 'rasen').length === rasen && !!wieder.flaechenvorschlaege && wieder.flaechenvorschlaege.offen.length === offenB, JSON.stringify({ rasen: wieder.objekte.filter((o) => o.typ === 'rasen').length, offen: wieder.flaechenvorschlaege && wieder.flaechenvorschlaege.offen.length }));
    // „Vorschläge prüfen“ beginnt die Prüfung von Teil B.
    await page.tippe('#ed-pruefen'); await page.waitForTimeout(600);
    const status = await page.text('#pk-status');
    pruefe('ZT5 „Vorschläge prüfen“ beginnt die Prüfung von Rasen und Wegen; „Plan ansehen“ und der Zauberstab sind dabei nicht zu sehen', (await pruefKarteZuSehen(page)) && /^Rasen und Wege/.test(status) && !(await page.sichtbar('#ed-plan')) && !(await page.sichtbar('#ed-form-zauber')) && !(await page.sichtbar('.chip[data-typ="rasen"]')), status);
  });

  await teil(20, 'Während der Prüf-Karte ist der Zauberstab nicht wählbar (Desktop)', {}, {}, async (page) => {
    // Ein Garten mit offenen Vorschlägen beider Teile: ein Baum (Teil A)
    // und zwei Rasen (Teil B).
    const baum = { id: 'v-baum', rang: 1, quelle: 'hoehenmodell', sicherheit: 0.9, merkmale: [], ort: lngLat([30, 25]), objekt: { typ: 'baum', art: 'kreis', center: lngLat([30, 25]), radius: 3, herkunft: { quelle: 'hoehenmodell', stand: '2024-06-29' } } };
    const lb = { quelle: 'luftbild', stand: LN.FLUG.sommer };
    const r1 = { id: 'vb-r1', rang: 1, quelle: 'luftbild', sicherheit: 0.9, merkmale: [], ort: lngLat([7, 5]), objekt: { typ: 'rasen', art: 'flaeche', coords: rechteckRing(2, 2, 12, 8), herkunft: lb } };
    const r2 = { id: 'vb-r2', rang: 2, quelle: 'luftbild', sicherheit: 0.9, merkmale: [], ort: lngLat([25, 5]), objekt: { typ: 'rasen', art: 'flaeche', coords: rechteckRing(20, 2, 30, 8), herkunft: lb } };
    await oeffneGarten(page, [garten([HAUS], { vorschlaege: { stand: '2024-06-29', genau: 'fein', gesamt: 1, offen: [baum], erledigt: [] }, flaechenvorschlaege: { stand: LN.FLUG.sommer, gesamt: 2, offen: [r1, r2], erledigt: [] } })]);
    await page.tippe('#ed-pruefen'); await page.waitForTimeout(600);
    const sichtbar = async () => ({ typen: await page.sichtbar('.chip[data-typ="rasen"]'), zeile: await page.sichtbar('#ed-form'), zauberstab: await page.sichtbar('#ed-form-zauber'), plan: await page.sichtbar('#ed-plan') });
    const a = await sichtbar();
    pruefe('ZT6 In der Prüf-Karte (Teil A): keine Typen, keine Zeile „Frei zeichnen / Rechteck / Zauberstab“, kein „Plan ansehen“', (await pruefKarteZuSehen(page)) && !a.typen && !a.zeile && !a.zauberstab && !a.plan, JSON.stringify(a));
    await page.tippe('#pk-stimmt'); await page.waitForTimeout(700);
    const b = await sichtbar();
    pruefe('ZT6 … ebenso in Teil B (Rasen und Wege)', (await pruefKarteZuSehen(page)) && /^Rasen und Wege/.test(await page.text('#pk-status')) && !b.typen && !b.zeile && !b.zauberstab && !b.plan, JSON.stringify(b));
    await page.tippe('#pk-aendern'); await page.waitForTimeout(700);
    const c = await sichtbar();
    pruefe('ZT6 … und bei „Ändern“ (das Objekt mit seinen Griffen): auch dann weder Typen noch Zauberstab', !c.typen && !c.zeile && !c.zauberstab && !c.plan, JSON.stringify(c));
    await page.tippe('#ed-confirm'); await page.waitForTimeout(600);
    await page.tippe('#pk-spaeter'); await page.waitForTimeout(600);
    await page.tippe('.chip[data-typ="rasen"]'); await page.waitForTimeout(200);
    pruefe('ZT6 Nach „Später“ ist der Zauberstab wieder da', await page.sichtbar('#ed-form-zauber'));
  });

  await teil(21, 'Sommerbild mit Teil A, Teil B und Zauberstab (Desktop, Winterflug)', {}, { luftbild: 'winter' }, async (page) => {
    const baum = { id: 'v-baum', rang: 1, quelle: 'hoehenmodell', sicherheit: 0.9, merkmale: [], ort: lngLat([30, 25]), objekt: { typ: 'baum', art: 'kreis', center: lngLat([30, 25]), radius: 3, herkunft: { quelle: 'hoehenmodell', stand: '2024-06-29' } } };
    const lb = { quelle: 'luftbild', stand: LN.FLUG.winter };
    const r1 = { id: 'vb-r1', rang: 1, quelle: 'luftbild', sicherheit: 0.5, merkmale: ['winterbild'], ort: lngLat([7, 5]), objekt: { typ: 'rasen', art: 'flaeche', coords: rechteckRing(2, 2, 12, 8), herkunft: lb } };
    const r2 = { id: 'vb-r2', rang: 2, quelle: 'luftbild', sicherheit: 0.5, merkmale: ['winterbild'], ort: lngLat([25, 5]), objekt: { typ: 'rasen', art: 'flaeche', coords: rechteckRing(20, 2, 30, 8), herkunft: lb } };
    await oeffneGarten(page, [garten([HAUS], { vorschlaege: { stand: '2024-06-29', genau: 'fein', gesamt: 1, offen: [baum], erledigt: [] }, flaechenvorschlaege: { stand: LN.FLUG.winter, gesamt: 2, offen: [r1, r2], erledigt: [] } })]);
    await page.waitForFunction(() => /ohne\s+Laub/.test(document.getElementById('luftbild-text').textContent), null, { timeout: 8000 });
    const gedrueckt = () => page.evaluate(() => document.getElementById('luftbild-sommer').getAttribute('aria-pressed'));
    const warteAufBild = async (soll) => { for (let i = 0; i < 20; i++) { if ((await page.kartenbild()) === soll) return true; await page.waitForTimeout(250); } return false; };
    await page.tippe('#ed-pruefen');
    const mitSommer = await warteAufBild('sommer');
    pruefe('ZT7 Teil A (Bäume) im Winterbild: Das Sommerbild kommt von selbst', mitSommer && (await gedrueckt()) === 'true', `${await page.kartenbild()} · gedrückt ${await gedrueckt()}`);
    await page.tippe('#pk-stimmt');
    const aktuellB = await warteAufBild('aktuell');
    pruefe('ZT7 … weiter mit Teil B (Rasen und Wege): das aktuelle Luftbild, der Knopf nicht gedrückt', aktuellB && /^Rasen und Wege/.test(await page.text('#pk-status')) && (await gedrueckt()) === 'false', `${await page.kartenbild()} · ${await page.text('#pk-status')}`);
    await page.tippe('#pk-spaeter'); await page.waitForTimeout(800);
    pruefe('ZT7 … nach „Später“ bleibt es beim aktuellen Luftbild', (await page.kartenbild()) === 'aktuell' && (await gedrueckt()) === 'false');
    // Der Zauberstab – dann „Rückgängig“: Es zeigt die Antwort auf Teil A
    // wieder (die Prüf-Karte geht auf), und das Sommerbild kommt wieder.
    await zauberstabWaehlen(page, 'rasen');
    await page.waitForTimeout(500);
    pruefe('ZT8 Mit dem Zauberstab: das aktuelle Luftbild', (await page.kartenbild()) === 'aktuell' && (await gedrueckt()) === 'false');
    await page.tippe('#ed-zurueck');
    const wiederSommer = await warteAufBild('sommer');
    pruefe('ZT8 „Rückgängig“ beim Zauberstab zeigt die Antwort auf Teil A wieder („Zurückgenommen“) – und wie in Schritt 2 kommt dafür das Sommerbild von selbst', (await pruefKarteZuSehen(page)) && /Zurückgenommen/.test(await page.text('#pk-status')) && wiederSommer, `${await page.text('#pk-status')} · ${await page.kartenbild()}`);
    await page.tippe('#pk-spaeter');
    const wiederAktuell = await warteAufBild('aktuell');
    pruefe('ZT8 … „Später“: Das Sommerbild, das die Prüfung gebracht hat, geht wieder', wiederAktuell && (await gedrueckt()) === 'false', await page.kartenbild());
    // Von Hand eingeschaltet – der Zauberstab nimmt es weg, danach bleibt es aus.
    await page.tippe('#luftbild-sommer');
    await page.waitForFunction(() => document.getElementById('luftbild-sommer').getAttribute('aria-pressed') === 'true', null, { timeout: 8000 });
    await warteAufBild('sommer');
    await zauberstabWaehlen(page, 'weg');
    const ohne = await warteAufBild('aktuell');
    await page.tippe('#ed-cancel'); await page.waitForTimeout(800);
    pruefe('ZT9 Von Hand eingeschaltet: Der Zauberstab zeigt das aktuelle Luftbild – danach bleibt es dabei (der Knopf bringt das Sommerbild wieder)', ohne && (await page.kartenbild()) === 'aktuell' && (await gedrueckt()) === 'false', await page.kartenbild());
  });

  await teil(22, 'Der Zauberstab rechnet im Web Worker – ohne ihn auf der Seite (Desktop)', {}, {}, async (page) => {
    await oeffneGarten(page);
    await zauberstabWaehlen(page, 'rasen');
    await tippeZauber(page, T.rasen);
    const satz = await page.hinweis();
    const arbeiter = await page.arbeiter();
    pruefe('ZT10 Der Zauberstab rechnet in einem Web Worker (rasenwege-worker.js, als Modul): Luftbild und Höhen gehen einmal hinüber, dann der Tipp – die Leiste sagt den Satz wie in Node nachgerechnet', arbeiter.length === 1 && arbeiter[0].typ === 'module' && arbeiter[0].auftraege[0] === 'zauber-daten' && arbeiter[0].auftraege.filter((a) => a === 'zauber-daten').length === 1 && arbeiter[0].auftraege.includes('zauber-tipp') && gleicherSatz(satz, SOLL.rasen.saetze[SOLL.rasen.start]), JSON.stringify(arbeiter.map((a) => a.auftraege)) + ' · ' + satz);
    await page.tippe('#ed-close'); await page.waitForTimeout(600);
    pruefe('ZT10 … „Schließen“ beendet ihn', (await page.arbeiter()).every((a) => a.beendet), JSON.stringify((await page.arbeiter()).map((a) => a.beendet)));
  });
  await teil(23, 'Ohne Web Worker rechnet der Zauberstab auf der Seite (Desktop)', {}, { ohneWorker: true }, async (page) => {
    await oeffneGarten(page);
    await zauberstabWaehlen(page, 'weg');
    await tippeZauber(page, T.weg);
    const satz = await page.hinweis();
    await page.tippe('#ed-groesser'); await page.waitForFunction(() => !document.querySelector('.zauber-warte')); await page.waitForTimeout(200);
    const groesser = await page.hinweis();
    await page.tippe('#ed-uebernehmen'); await page.waitForTimeout(500);
    const g = await page.garten();
    pruefe('ZT11 Startet kein Worker: Der Zauberstab rechnet auf der Seite – dieselben Sätze wie in Node nachgerechnet (auch „Größer“), „Übernehmen“ legt den Weg in den Plan', (await page.arbeiter()).length === 0 && gleicherSatz(satz, SOLL.weg.saetze[SOLL.weg.start]) && gleicherSatz(groesser, SOLL.weg.saetze[SOLL.weg.start + 1]) && g.objekte.some((o) => o.typ === 'weg'), `${satz} · ${groesser}`);
  });

  await teil(24, '„Plan ansehen“ während der Suche nach Rasen und Wegen (Desktop)', {}, {}, async (page) => {
    await oeffneGarten(page, [ohneTeilA()]);
    pruefe('ZT12 In Ruhe (Garten mit Objekten): „Plan ansehen“ steht da', (await page.zauber()).plan === 'an');
    page.luft.schranke.zu(); // (das Luftbild kommt erst, wenn der Test nachgesehen hat)
    await page.tippe('#ed-ergaenzen');
    // Bäume und Hecken sind gleich durch (nichts Neues) – Rasen und Wege
    // warten noch auf das Luftbild.
    await page.warteAufHinweis(FV.LEISTE.sucheRasen);
    const derweil = await page.zauber();
    const gesperrt = await page.evaluate(() => document.getElementById('ed-ergaenzen').disabled);
    pruefe('ZT12 Solange Rasen und Wege gesucht werden (die Leiste sagt allein „Suche Rasen und Wege im Luftbild …“ – ohne „Nichts Neues gefunden …“ davor): „Plan ansehen“ nicht da, „Automatisch ergänzen“ gesperrt', derweil.plan === null && gesperrt && derweil.hinweis === FV.LEISTE.sucheRasen, JSON.stringify({ hinweis: derweil.hinweis, plan: derweil.plan, gesperrt }));
    page.luft.schranke.auf();
    await sucheFertig(page, 30000);
    await page.waitForTimeout(600);
    const danach = await page.zauber();
    pruefe('ZT12 … danach beginnt die Prüfung von Rasen und Wegen von selbst (nichts von Teil A offen) – auch dabei kein „Plan ansehen“', (await pruefKarteZuSehen(page)) && /^Rasen und Wege/.test(await page.text('#pk-status')) && danach.plan === null, await page.text('#pk-status'));
    await page.tippe('#pk-spaeter'); await page.waitForTimeout(500);
    pruefe('ZT12 … nach „Später“ wieder in Ruhe: „Plan ansehen“ steht da', (await page.zauber()).plan === 'an');
  });

  // =======================================================================
  // Teile 25 bis 27: Die Funde der Abnahme von Schritt 4 (Desktop)
  // =======================================================================
  const offeneA = (g) => (g && g.vorschlaege ? g.vorschlaege.offen.length : 0);
  const offeneB = (g) => (g && g.flaechenvorschlaege ? g.flaechenvorschlaege.offen.length : 0);
  // Den Zaubergarten noch einmal aus „Meine Gärten“ öffnen und lesen, was
  // die Leiste sagt.
  const wiederOeffnen = async (page) => {
    if (!(await page.sichtbar('.garten__oeffnen'))) { await page.tippe('#gaerten-knopf'); await page.waitForTimeout(300); }
    await page.tippe('.garten__oeffnen:has-text("Zaubergarten")'); await page.warteAufEditor(); await page.waitForTimeout(300);
    return { hinweis: await page.hinweis(), pruefen: await page.text('#ed-pruefen') };
  };
  const alleZwoelf = (p) => p.hinweis === FV.LEISTE.offen(12) && p.pruefen === V.KNOEPFE.pruefen(12);

  await teil(25, 'Die Höhen kommen erst mit einer späteren Suche: Der Zauberstab nimmt sie (Desktop)', {}, { hoehen: 'aus' }, async (page) => {
    await oeffneGarten(page, [ohneTeilA()]);
    await zauberstabWaehlen(page, 'rasen');
    await tippeZauber(page, T.krone);
    const ohne = await page.zauber();
    await page.tippe('#ed-cancel'); await page.waitForTimeout(600);
    page.hoehen.modus = 'fein';
    await page.tippe('#ed-ergaenzen'); await page.waitForTimeout(100);
    await sucheFertig(page); await page.waitForTimeout(800);
    await page.tippe('#pk-spaeter'); await page.waitForTimeout(500);
    await zauberstabWaehlen(page, 'rasen');
    await tippeZauber(page, T.krone);
    const mit = await page.zauber();
    const soll = SOLL.krone.saetze[SOLL.krone.start];
    pruefe(`ZN1 Zauberstab ohne Höhenmodell, dann holt „Automatisch ergänzen“ die Höhen: Derselbe Tipp unter die Krone kennt sie jetzt – „${soll}“ (vorher blieb er bis „Schließen“ ohne Höhen)`, ohne.uebernehmen === 'an' && !ohne.hinweis.includes('steht etwas über 0,5 m hoch') && gleicherSatz(mit.hinweis, soll) && mit.hinweis.includes('steht etwas über 0,5 m hoch'), JSON.stringify({ ohne: ohne.hinweis, mit: mit.hinweis }));
  });

  await teil(26, '„Schließen“ mit einer Vorschau auf der Karte, während Rasen und Wege fertig warten (Desktop)', {}, {}, async (page) => {
    await oeffneGarten(page, [ohneTeilA()]);
    // Die Suche läuft, der Zauberstab wartet mit ihr auf das Luftbild (es
    // kommt erst nach dem Tipp); getippt wird schon jetzt: So steht die
    // Vorschau, wenn Teil B fertig ist – sein Ergebnis wartet, bis sie weg
    // ist.
    page.luft.schranke.zu();
    await page.tippe('#ed-ergaenzen'); await page.waitForTimeout(500);
    await zauberstabWaehlen(page, 'rasen', { warten: false });
    await page.tippeMeter([30, 3]);
    page.luft.schranke.auf();
    await rasenWegeGerechnet(page);
    await page.waitForFunction(() => !document.querySelector('.zauber-warte') && document.getElementById('ed-uebernehmen').getClientRects().length > 0, null, { timeout: 15000 });
    await page.waitForTimeout(700);
    const z = await page.zauber();
    await page.tippe('#ed-close'); await page.waitForTimeout(800);
    const g = await page.garten();
    const p = await wiederOeffnen(page);
    pruefe('ZN2 Eine Vorschau auf der Karte, Rasen und Wege sind fertig gerechnet, „Schließen“: Die Vorschau verfällt (nichts davon im Plan), die 12 Vorschläge sind beim nächsten Öffnen da – „Vorschläge prüfen (12)“ (vorher waren sie still weg)', z.uebernehmen === 'an' && offeneB(g) === 12 && g.objekte.length === 1 && alleZwoelf(p), JSON.stringify({ hinweis: z.hinweis, offenB: offeneB(g), objekte: g.objekte.length, p }));
  });

  await teil(27, '„Schließen“ mit gewähltem Zauberstab ohne Vorschau, während Rasen und Wege fertig warten (Desktop)', {}, {}, async (page) => {
    await oeffneGarten(page, [ohneTeilA()]);
    await sucheDannZauberstab(page); await page.waitForTimeout(700);
    const z = await page.zauber();
    await page.tippe('#ed-close'); await page.waitForTimeout(800);
    const g = await page.garten();
    const p = await wiederOeffnen(page);
    pruefe('ZN3 Zauberstab gewählt (keine Vorschau), Rasen und Wege warten fertig, „Schließen“: Sie sind beim nächsten Öffnen da – „Rasen und Wege: 12 Vorschläge sind noch offen – …“, „Vorschläge prüfen (12)“', z.segment === 'ed-form-zauber' && z.uebernehmen === null && offeneB(g) === 12 && alleZwoelf(p), JSON.stringify({ offenB: offeneB(g), p }));
  });

  // =======================================================================
  // Teil 31: Neu geladen mit einer Vorschau auf der Karte (iPhone 13)
  // -----------------------------------------------------------------------
  // Am iPhone lädt Safari Seiten im Hintergrund oft neu. Was von außen kommt,
  // wartet, solange eine Vorschau zu sehen ist – Rasen und Wege standen
  // derweil nirgends: Neu geladen waren sie weg, ohne ein Wort. Das Kataster
  // hält der Test zurück, bis die Vorschau da ist: So kommt das Ergebnis
  // sicher erst danach.
  // =======================================================================
  // „Automatisch ergänzen“ (oder „Automatisch erfassen“: knopf „#ed-auto“),
  // Zauberstab, ein Tipp: Die Vorschau steht – erst dann läuft die Suche
  // weiter, bis Rasen und Wege gerechnet sind.
  // Rückgabe: der gespeicherte Garten (als Text) und die Leiste davor.
  const sucheMitVorschau = async (page, stelle, knopf = '#ed-ergaenzen') => {
    const fertigVorher = (await page.arbeiter()).filter((a) => a.auftraege.includes('rasenwege') && a.antworten > 0).length;
    page.kat.schranke.zu();
    await page.waitForTimeout(600); await page.tippe(knopf); await page.waitForTimeout(300);
    await zauberstabWaehlen(page, 'rasen');
    await tippeZauber(page, stelle);
    const vorher = { roh: await page.evaluate(() => localStorage.getItem('gruenriss:garten:g-zauber')), z: await page.zauber() };
    page.kat.schranke.auf();
    await rasenWegeGerechnet(page, fertigVorher); await page.waitForTimeout(800);
    return vorher;
  };
  await teil(31, 'Neu geladen mit einer Vorschau auf der Karte, während Rasen und Wege gerade fertig wurden (iPhone 13)', { ...devices['iPhone 13'] }, {}, async (page) => {
    await oeffneGarten(page, [ohneTeilA()]);
    const vorher = await sucheMitVorschau(page, [30, 3]);
    const g1 = await page.garten();
    const p1 = { z: await page.zauber(), bilanz: await page.sichtbar('#bilanz-vorschlaege'), karte: await pruefKarteZuSehen(page), offenB: offeneB(g1), objekte: g1.objekte.map((o) => o.typ) };
    pruefe('ZV1 Eine Vorschau auf der Karte, Rasen und Wege werden fertig: Ihre 12 Vorschläge stehen gleich im gespeicherten Garten – die Vorschau nicht (im Plan weiter nur das Haus)', p1.offenB === 12 && p1.objekte.join() === 'haus', JSON.stringify({ offenB: p1.offenB, objekte: p1.objekte }));
    pruefe('ZV2 … im Editor ändert sich dadurch nichts: dieselbe Vorschau, derselbe Satz, dieselben Knöpfe, keine Prüf-Karte, keine Zeile „Nicht mitgezählt“', vorher.z.uebernehmen === 'an' && JSON.stringify(p1.z) === JSON.stringify(vorher.z) && !p1.bilanz && !p1.karte, JSON.stringify({ vorher: vorher.z, jetzt: p1.z, bilanz: p1.bilanz }));
    await page.reload(); await page.waitForTimeout(1200);
    const p2 = await wiederOeffnen(page);
    const g2 = await page.garten();
    pruefe('ZV3 … neu geladen: „Rasen und Wege: 12 Vorschläge sind noch offen – …“, „Vorschläge prüfen (12)“ (vorher waren sie still weg)', alleZwoelf(p2) && g2.objekte.length === 1, JSON.stringify({ p2, objekte: g2.objekte.length }));
    // Alle 12 beantworten und noch einmal suchen: Jetzt bringt Teil B nichts
    // Neues – dann wird auch nichts gespeichert (sonst bekäme ein
    // unveränderter Garten ein neues Datum).
    await page.tippe('#ed-pruefen'); await page.waitForTimeout(700);
    await page.tippe('#pk-alle'); await page.waitForTimeout(700);
    for (let i = 0; i < 5; i++) { await page.tippe('#pk-gibt-es-nicht'); await page.waitForTimeout(600); }
    await page.messeGrundstueck();
    const v3 = await sucheMitVorschau(page, [30, 3]);
    const danach = await page.evaluate(() => localStorage.getItem('gruenriss:garten:g-zauber'));
    const z3 = await page.zauber();
    pruefe('ZV4 Noch einmal gesucht, wieder mit einer Vorschau auf der Karte – Rasen und Wege bringen nichts Neues: Der gespeicherte Garten bleibt Zeichen für Zeichen wie vorher (auch sein Datum)', offeneB(JSON.parse(v3.roh)) === 0 && danach === v3.roh && z3.uebernehmen === 'an', JSON.stringify({ offenVorher: offeneB(JSON.parse(v3.roh)), gleich: danach === v3.roh, z: z3.hinweis }));
  });

  await teil(32, '… und kein Schritt für „Rückgängig“; warten auch Bäume und Hecken hinter der Vorschau, sind auch sie gesichert (Desktop)', {}, {}, async (page) => {
    await oeffneGarten(page, [ohneTeilA()]);
    await sucheMitVorschau(page, [30, 3]);
    // „Rückgängig“ nimmt die Vorschau zurück – danach gibt es nichts mehr
    // zurückzunehmen (Rasen und Wege warten auf das Ende des Zauberstabs).
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(700);
    const p1 = { verlauf: await page.verlauf(), z: await page.zauber(), offenB: offeneB(await page.garten()) };
    pruefe('ZV5 „Rückgängig“ nimmt nur die Vorschau zurück: Dass Rasen und Wege schon gespeichert sind, ist kein eigener Schritt', p1.verlauf === 'aus/aus' && p1.z.uebernehmen === null && p1.z.segment === 'ed-form-zauber' && p1.offenB === 12, JSON.stringify(p1));
    await page.tippe('#ed-cancel'); await page.waitForTimeout(800);
    const p2 = { hinweis: await page.hinweis(), pruefen: await page.text('#ed-pruefen'), karte: await pruefKarteZuSehen(page), verlauf: await page.verlauf() };
    pruefe('ZV6 … mit dem Ende des Zauberstabs kommen sie wie bisher in den Plan (12 offen, keine Prüf-Karte von selbst) – jetzt als ein Schritt', alleZwoelf(p2) && !p2.karte && p2.verlauf === 'an/aus', JSON.stringify(p2));
    // Ein Garten, in dem auch Teil A etwas findet: Beide warten hinter der
    // Vorschau.
    await page.evaluate((g) => { localStorage.setItem('gruenriss:garten:g-zauber', JSON.stringify(g)); }, garten());
    await page.reload(); await page.waitForTimeout(1200);
    await wiederOeffnen(page); await page.messeGrundstueck();
    await sucheMitVorschau(page, [30, 3]);
    const offen = [offeneA(await page.garten()), offeneB(await page.garten())];
    await page.reload(); await page.waitForTimeout(1200);
    const p3 = await wiederOeffnen(page);
    pruefe('ZV7 Warten auch Bäume und Hecken (Teil A) noch hinter der Vorschau, stehen auch sie schon im gespeicherten Garten: 6 Vorschläge und 12 für Rasen und Wege – neu geladen „Vorschläge prüfen (18)“ (vorher fehlten die 6, ohne ein Wort)', offen.join() === '6,12' && p3.pruefen === V.KNOEPFE.pruefen(18) && p3.hinweis === V.LEISTE.offen(18), JSON.stringify({ offen, p3 }));
  });

  // =======================================================================
  // Teil 34: Dasselbe nach „Automatisch erfassen“ im leeren Garten
  // -----------------------------------------------------------------------
  // Hier wartet auch das Haus aus dem Kataster hinter der Vorschau. Neu
  // geladen war der Garten vorher noch leer: kein Haus, keine Bäume, keine
  // Hecken – nur Rasen und Wege waren gesichert.
  // =======================================================================
  await teil(34, '„Automatisch erfassen“, dann eine Vorschau auf der Karte: Haus, Bäume, Hecken, Rasen und Wege sind gesichert (iPhone 13)', { ...devices['iPhone 13'] }, {}, async (page) => {
    const typen = (g) => (g ? g.objekte.map((o) => o.typ).join() : null);
    // Alles, was eine Suche in den Garten bringt – ohne das Datum „geändert“
    // und ohne die Kennungen der Vorschläge (die sind jedes Mal neu ausgelost)
    const inhalt = (g) => JSON.stringify([g.objekte, g.vorschlaege, g.flaechenvorschlaege], (feld, wert) => (feld === 'id' && /^vb?-/.test(wert) ? undefined : wert));
    const imEditor = async () => JSON.stringify({ z: await page.zauber(), bilanz: await page.text('#bilanz'), etiketten: await page.evaluate(() => [...document.querySelectorAll('.masslabel--wert')].map((e) => e.textContent)), karte: await pruefKarteZuSehen(page), verlauf: await page.verlauf() });
    await oeffneGarten(page, [garten([])]);
    // Vor der Antwort des Katasters steht die Vorschau schon da.
    page.kat.schranke.zu();
    await page.tippe('#ed-auto'); await page.waitForTimeout(300);
    await zauberstabWaehlen(page, 'rasen'); await tippeZauber(page, [30, 3]);
    const vorher = { editor: await imEditor(), roh: await page.evaluate(() => localStorage.getItem('gruenriss:garten:g-zauber')) };
    page.kat.schranke.auf();
    await rasenWegeGerechnet(page); await page.waitForTimeout(800);
    const g1 = await page.garten();
    const jetzt = await imEditor();
    pruefe('ZV8 „Automatisch erfassen“ im leeren Garten, eine Vorschau auf der Karte: Das Haus aus dem Kataster, 6 Vorschläge aus dem Höhenmodell und 12 aus dem Luftbild stehen gleich im gespeicherten Garten (vorher nur die 12)', JSON.parse(vorher.roh).objekte.length === 0 && typen(g1) === 'haus' && offeneA(g1) === 6 && offeneB(g1) === 12, JSON.stringify({ objekte: typen(g1), offenA: offeneA(g1), offenB: offeneB(g1) }));
    pruefe('ZV8 … im Editor ändert sich dadurch nichts: dieselbe Vorschau, derselbe Satz, kein Etikett vom Haus, dieselbe Flächenbilanz, keine Prüf-Karte, kein Schritt für „Rückgängig“', JSON.parse(jetzt).z.uebernehmen === 'an' && jetzt === vorher.editor, jetzt === vorher.editor ? '' : JSON.stringify({ vorher: vorher.editor, jetzt }));
    await page.reload(); await page.waitForTimeout(1200);
    const p2 = await wiederOeffnen(page);
    const g2 = await page.garten();
    pruefe('ZV8 … neu geladen: Das Haus steht im Plan, „18 Vorschläge sind noch offen – …“, „Vorschläge prüfen (18)“ (vorher war der Garten noch leer)', p2.pruefen === V.KNOEPFE.pruefen(18) && p2.hinweis === V.LEISTE.offen(18) && inhalt(g2) === inhalt(g1), JSON.stringify({ p2, objekte: typen(g2), offenA: offeneA(g2), offenB: offeneB(g2) }));
    // Noch einmal von vorn, diesmal ohne Neuladen: Ist die Vorschau weg,
    // kommt alles in den Plan – einmal, und genau so, wie es derweil schon
    // gespeichert war.
    await page.evaluate((g) => { localStorage.setItem('gruenriss:garten:g-zauber', JSON.stringify(g)); }, garten([]));
    await page.reload(); await page.waitForTimeout(1200);
    await wiederOeffnen(page); await page.messeGrundstueck();
    await sucheMitVorschau(page, [30, 3], '#ed-auto');
    const g3 = await page.garten();
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(700); // die Vorschau zurücknehmen
    await page.tippe('#ed-cancel'); await page.waitForTimeout(800); // den Zauberstab beenden
    const g4 = await page.garten();
    pruefe('ZV9 Ohne Neuladen („Rückgängig“ nimmt die Vorschau zurück, „Abbrechen“ beendet den Zauberstab): Haus und Vorschläge kommen in den Plan – einmal, und genau so, wie sie derweil gespeichert waren', typen(g4) === 'haus' && offeneA(g4) === 6 && offeneB(g4) === 12 && inhalt(g4) === inhalt(g3), JSON.stringify({ objekte: typen(g4), offenA: offeneA(g4), offenB: offeneB(g4), gleich: inhalt(g4) === inhalt(g3) }));
  });

  // =======================================================================
  // Teile 35 und 36: Mit einer Vorschau auf der Karte beendet
  // -----------------------------------------------------------------------
  // Was ankam, während der Zauberstab gewählt war, beginnt seine Prüfung
  // nicht von selbst – auch dann nicht, wenn bis zuletzt eine Vorschau zu
  // sehen war und man ihn direkt beendet, mit Esc oder „Abbrechen“ (und nicht
  // erst „Übernehmen“ oder „Rückgängig“ tippt). Vorher ging dann die
  // Prüf-Karte auf.
  // =======================================================================
  const nachDemEnde = async (page) => {
    const g = await page.garten();
    return { hinweis: await page.hinweis(), pruefen: await page.text('#ed-pruefen'), karte: await pruefKarteZuSehen(page), verlauf: await page.verlauf(), typ: (await page.zauber()).typ, objekte: g.objekte.map((o) => o.typ).join(), offen: [offeneA(g), offeneB(g)].join() };
  };
  await teil(35, 'Rasen und Wege kommen, während eine Vorschau zu sehen ist – dann Esc (Desktop)', {}, {}, async (page) => {
    await oeffneGarten(page, [ohneTeilA()]);
    const { z } = await sucheMitVorschau(page, [30, 3]);
    await page.keyboard.press('Escape'); await page.waitForTimeout(900);
    const p = await nachDemEnde(page);
    pruefe('ZT13 Esc mit einer Vorschau auf der Karte, hinter der Rasen und Wege warten: Sie kommen in den Plan (ein Schritt), die Vorschau nicht – die Prüf-Karte geht nicht von selbst auf, die Leiste sagt „Rasen und Wege: 12 Vorschläge sind noch offen – …“', z.uebernehmen === 'an' && p.typ === null && !p.karte && alleZwoelf(p) && p.verlauf === 'an/aus' && p.objekte === 'haus' && p.offen === '0,12', JSON.stringify(p));
    if (!p.karte) await page.tippe('#ed-pruefen');
    await page.waitForTimeout(600);
    pruefe('ZT13 … „Vorschläge prüfen (12)“ beginnt die Prüfung', !p.karte && (await pruefKarteZuSehen(page)) && /^Rasen und Wege: 12 Vorschläge/.test(await page.text('#pk-status')), await page.text('#pk-status'));
  });
  await teil(36, 'Alles kommt, während eine Vorschau zu sehen ist – dann „Abbrechen“ (iPhone 13)', { ...devices['iPhone 13'] }, {}, async (page) => {
    await oeffneGarten(page);
    const { z } = await sucheMitVorschau(page, [30, 3]);
    await page.tippe('#ed-cancel'); await page.waitForTimeout(900);
    const p = await nachDemEnde(page);
    pruefe('ZT14 „Abbrechen“ mit einer Vorschau auf der Karte, hinter der auch Bäume und Hecken warten: keine Prüf-Karte von selbst, die Leiste sagt „18 Vorschläge sind noch offen – …“', z.uebernehmen === 'an' && p.typ === null && !p.karte && p.hinweis === V.LEISTE.offen(18) && p.pruefen === V.KNOEPFE.pruefen(18) && p.objekte === 'haus' && p.offen === '6,12', JSON.stringify(p));
    if (!p.karte) await page.tippe('#ed-pruefen');
    await page.waitForTimeout(600);
    pruefe('ZT14 … „Vorschläge prüfen (18)“ beginnt mit Bäumen und Hecken', !p.karte && (await pruefKarteZuSehen(page)) && /^6 Vorschläge/.test(await page.text('#pk-status')), await page.text('#pk-status'));
  });

  // =======================================================================
  // Teil 33: Was Vorlese-Programme vom Zauberstab hören
  // -----------------------------------------------------------------------
  // Der Hinweis der Leiste ist kein Ansagebereich; die Sätze des Zauberstabs
  // schreibt der Editor zusätzlich nach #ed-ansage (siehe sageAn in
  // src/editor.js). Früher war davon nichts zu hören.
  // =======================================================================
  await teil(33, 'Was Vorlese-Programme vom Zauberstab hören (Desktop)', {}, {}, async (page) => {
    await page.addInitScript(() => {
      // Mitschreiben, was in den Ansagebereich kommt – auch, was nur einen
      // Augenblick darin steht.
      window.__gehoert = [];
      document.addEventListener('DOMContentLoaded', () => {
        const bereich = document.getElementById('ed-ansage');
        const lies = (aenderungen) => aenderungen.forEach((a) => (a.type === 'childList' ? a.addedNodes : [a.target]).forEach((n) => { if (n.textContent) window.__gehoert.push(n.textContent); }));
        if (bereich) new MutationObserver(lies).observe(bereich, { childList: true, characterData: true, subtree: true });
      });
      // Der Rechner im Hintergrund bekommt jeden Auftrag erst nach 0,4 s –
      // wie an einem langsamen Handy: So lange steht nach einem Tipp „Tippe
      // in die Fläche …“ (oder „Übernommen. …“) in der Leiste.
      const Echt = window.Worker;
      window.Worker = class extends Echt {
        constructor(...w) { super(...w); const sende = this.postMessage.bind(this); this.postMessage = (daten) => { setTimeout(() => sende(daten), 400); }; }
      };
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
    const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    await oeffneGarten(page, [garten(), grosserGarten()]);
    await gehoert();
    // (Das Luftbild kommt erst, wenn „… wird geladen …“ zu hören war.)
    page.luft.schranke.zu();
    await zauberstabWaehlen(page, 'weg', { warten: false });
    const laden = await gehoert(1);
    page.luft.schranke.auf(); await page.warteAufHinweis(L.zStart);
    laden.push(...(await gehoert(1)));
    pruefe('ZM1 „Zauberstab“ gewählt: Zu hören ist „Luftbild für den Zauberstab wird geladen …“, dann „Tippe in die Fläche – …“', gleich(laden, [L.zLaedt, L.zStart]), JSON.stringify(laden));

    await tippeZauber(page, T.aussen); const aussen1 = await gehoert(1);
    await tippeZauber(page, T.aussen); const aussen2 = await gehoert();
    await tippeZauber(page, T.haus); const haus = await gehoert(1);
    pruefe('ZM2 Warum ein Tipp nicht ging: „Tippe in dein Grundstück.“ – einmal, auch wenn man noch einmal danebentippt –, dann „Hier steht ein Gebäude – …“; solange gerechnet wird, ist nichts zu hören', gleich(aussen1, [L.zAusserhalb]) && gleich(aussen2, []) && gleich(haus, [L.zGebaeude]), JSON.stringify({ aussen1, aussen2, haus }));

    await tippeZauber(page, T.weg); const vorschau = await gehoert(1); const satz1 = await page.hinweis();
    await page.tippe('#ed-groesser'); const groesser = await gehoert(1); const satz2 = await page.hinweis();
    pruefe('ZM3 Die Vorschau: genau der Satz, der in der Leiste steht – und nach „Größer“ der neue', gleicherSatz(satz1, SOLL.weg.saetze[SOLL.weg.start]) && gleich(vorschau, [satz1]) && satz2 !== satz1 && gleich(groesser, [satz2]), JSON.stringify({ vorschau, groesser }));

    await page.tippe('#ed-uebernehmen'); await page.waitForTimeout(600); const uebernommen = await gehoert(1);
    await tippeZauber(page, T.rasen); const naechste = await gehoert(1); const satz3 = await page.hinweis();
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(400); const zurueck = await gehoert(1);
    pruefe('ZM4 „Übernehmen“: „Übernommen. Tippe in die nächste Fläche – …“; der nächste Tipp sagt gleich seine Vorschau, „Rückgängig“ wieder „Tippe in die Fläche – …“', gleich(uebernommen, [L.zWeiter]) && gleich(naechste, [satz3]) && gleich(zurueck, [L.zStart]), JSON.stringify({ uebernommen, naechste, zurueck }));
    await page.tippe('#ed-confirm'); await page.waitForTimeout(600); const ende = await gehoert();
    const danach = await page.evaluate(() => document.getElementById('ed-ansage')?.textContent);
    pruefe('ZM5 „Fertig“: Der gewöhnliche Hinweis der Leiste ist nicht zu hören, der Bereich ist leer', gleich(ende, []) && danach === '', JSON.stringify({ ende, danach }));

    await oeffneGarten(page, [], 'Großer Garten', 70, 70);
    await page.tippe('.chip[data-typ="rasen"]'); await page.waitForTimeout(600); await gehoert();
    // (Ausgegraut mit aria-disabled – darum ein Tipp auf seine Stelle, wie in
    // Teil 7.)
    const grau = await page.rahmen('#ed-form-zauber');
    await page.tippeAuf(grau.l + grau.b / 2, grau.o + grau.h / 2); const gross = await gehoert(1);
    pruefe('ZM6 Ein zu großes Grundstück: Ein Tipp auf den ausgegrauten „Zauberstab“ sagt, warum es ihn hier nicht gibt', gleich(gross, [L.zZuGross]), JSON.stringify(gross));
  });

  // =======================================================================
  // Teile 28 bis 30: Funde der Abnahme (Bedienung)
  // =======================================================================
  const typenIm = async (page, id) => (await page.garten(id)).objekte.map((o) => o.typ);
  const uebernimm = async (page) => { await page.tippe('#ed-uebernehmen'); await page.waitForTimeout(700); return page.zauber(); };

  // Ein anderer Typ in der wischbaren Reihe: erst in die Mitte schieben (am
  // Rand läge ein Blätter-Pfeil über dem Knopf).
  const andererTyp = async (page, typ) => {
    await page.evaluate((s) => document.querySelector(s).scrollIntoView({ inline: 'center', block: 'nearest' }), `.chip[data-typ="${typ}"]`); await page.waitForTimeout(200);
    await page.tippe(`.chip[data-typ="${typ}"]`); await page.waitForTimeout(300);
  };

  await teil(28, 'Nach „Übernehmen“: ein eigener Satz, und nichts wird doppelt angelegt (iPhone 13)', { ...devices['iPhone 13'] }, {}, async (page) => {
    // Ein Beet mitten im Rasen – unter ihm geht der Rasen weiter.
    const BEET = { id: 'beet', typ: 'beet', art: 'flaeche', coords: rechteckRing(18, 2, 22, 5) };
    await oeffneGarten(page, [garten([HAUS, BEET])]);
    await zauberstabWaehlen(page, 'stellplatz');
    await tippeZauber(page, T.nebenAuto);
    const z1 = await uebernimm(page);
    const g1 = await page.garten();
    pruefe('ZS1 Einen Stellplatz übernommen: „Übernommen. Tippe in die nächste Fläche – oder „Fertig“.“', z1.hinweis === L.zWeiter && z1.fertig === 'an' && (await typenIm(page)).filter((t) => t === 'stellplatz').length === 1, JSON.stringify({ z1, typen: await typenIm(page) }));
    // Derselbe Tipp noch einmal
    await tippeZauber(page, T.nebenAuto);
    const vorschau = await page.zauber();
    const z2 = await uebernimm(page);
    pruefe('ZS2 Derselbe Tipp und noch einmal „Übernehmen“: nichts doppelt – „Diese Fläche ist schon eingezeichnet.“, die Vorschau ist weg, der Plan unverändert, der Zauberstab weiter gewählt', vorschau.uebernehmen === 'an' && z2.hinweis === L.zSchonDa && z2.uebernehmen === null && z2.segment === 'ed-form-zauber' && z2.fertig === 'an' && JSON.stringify((await page.garten()).objekte) === JSON.stringify(g1.objekte), JSON.stringify({ z2, typen: await typenIm(page) }));
    // „Rückgängig“ nimmt den Stellplatz zurück (es kam kein leerer Schritt
    // dazu) – danach gilt keiner der beiden Sätze mehr.
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(700);
    const nachRueck = await typenIm(page);
    // (Beim nächsten Tipp mit demselben Typ sagt die Leiste nicht noch einmal
    // kurz „Übernommen. …“ – das wäre nicht mehr wahr.)
    await page.evaluate(() => { window.__saetze = []; const e = document.getElementById('ed-hint'); new MutationObserver(() => window.__saetze.push(e.textContent)).observe(e, { childList: true, characterData: true, subtree: true }); });
    await tippeZauber(page, T.nebenAuto);
    const saetze = await page.evaluate(() => window.__saetze);
    pruefe('ZS3 Nach „Rückgängig“ gelten „Übernommen. …“ und „Diese Fläche ist schon eingezeichnet.“ nicht mehr: Beim nächsten Tipp steht „Tippe in die Fläche …“ da, dann die Vorschau', saetze[0] === L.zStart && !saetze.includes(L.zWeiter) && !saetze.includes(L.zSchonDa) && (await page.zauber()).uebernehmen === 'an', JSON.stringify(saetze));
    await andererTyp(page, 'weg');
    const wegTyp = await page.hinweis();
    pruefe('ZS3 Ein „Rückgängig“ nimmt den Stellplatz zurück; mit einem anderen Typ steht wieder „Tippe in die Fläche …“ da', JSON.stringify(nachRueck) === JSON.stringify(['haus', 'beet']) && wegTyp === L.zStart, JSON.stringify({ nachRueck, wegTyp }));
    // Eine andere Fläche geht weiter – auch dieselbe mit einem anderen Typ
    await tippeZauber(page, T.weg);
    const z3 = await uebernimm(page);
    await andererTyp(page, 'terrasse');
    await tippeZauber(page, T.weg);
    const z4 = await uebernimm(page);
    pruefe('ZS4 Ein Weg geht – und dieselbe Fläche danach mit einem anderen Typ (Terrasse) auch: Nur derselbe Typ zählt', z3.hinweis === L.zWeiter && z4.hinweis === L.zWeiter && (await typenIm(page)).slice(2).join(',') === 'weg,terrasse', JSON.stringify(await typenIm(page)));
    // Ein Rasen unter dem Beet
    await andererTyp(page, 'rasen');
    await tippeZauber(page, [14, 6]);
    const z5 = await uebernimm(page);
    const rasen = (await page.garten()).objekte.filter((o) => o.typ === 'rasen');
    pruefe('ZS5 Ein Rasen unter dem gezeichneten Beet geht weiter („Übernommen. …“)', z5.hinweis === L.zWeiter && rasen.length >= 1 && rasen.some((o) => imRing([20, 3.5], o.coords)), JSON.stringify({ hinweis: z5.hinweis, rasen: rasen.length }));
    await page.screenshot({ path: 'zs28-uebernommen.png' });
  });

  await teil(29, 'Ein Rasen in Stücken: Nur das fehlende Stück kommt dazu (Desktop)', {}, {}, async (page) => {
    await oeffneGarten(page);
    await zauberstabWaehlen(page, 'rasen');
    await tippeZauber(page, T.rasen);
    await uebernimm(page);
    const alle = (await page.garten()).objekte.filter((o) => o.typ === 'rasen');
    // Eins der Stücke fehlt (aus dem gespeicherten Garten genommen, dann neu
    // geladen und geöffnet).
    const weg = alle[alle.length - 1];
    await page.evaluate(([id]) => { const k = 'gruenriss:garten:g-zauber'; const g = JSON.parse(localStorage.getItem(k)); g.objekte = g.objekte.filter((o) => o.id !== id); localStorage.setItem(k, JSON.stringify(g)); }, [weg.id]);
    await page.evaluate(() => document.getElementById('ed-confirm').click()); // (nichts Offenes mehr im Editor)
    await oeffneGarten(page);
    await zauberstabWaehlen(page, 'rasen');
    await tippeZauber(page, T.rasen);
    const z = await uebernimm(page);
    const danach = (await page.garten()).objekte.filter((o) => o.typ === 'rasen');
    const neue = danach.filter((o) => !alle.some((a) => a.id === o.id));
    pruefe(`ZS6 Von ${alle.length} Rasen-Stücken fehlt eins – derselbe Tipp und „Übernehmen“: nur das fehlende Stück kommt dazu, so groß wie vorher`, alle.length >= 2 && neue.length === 1 && danach.length === alle.length && etwa(qmVon(neue[0].coords), qmVon(weg.coords), 0.5) && z.hinweis === L.zWeiter, JSON.stringify({ vorher: alle.length, danach: danach.length, neu: neue.map((o) => Math.round(qmVon(o.coords))), hinweis: z.hinweis }));
  });

  await teil(30, 'Kein Seiten-Zoom beim Doppeltipp auf Knöpfe; gesperrte Knöpfe (iPhone 13)', { ...devices['iPhone 13'] }, {}, async (page) => {
    await oeffneGarten(page, [garten([HAUS, { id: 'beet', typ: 'beet', art: 'flaeche', coords: rechteckRing(17, 2, 27, 8) }])]);
    await zauberstabWaehlen(page, 'weg');
    await tippeZauber(page, T.weg);
    const ta = (sel) => page.evaluate((s) => { const e = document.querySelector(s); return e ? getComputedStyle(e).touchAction : 'fehlt'; }, sel);
    const werte = {};
    for (const sel of ['#ed-groesser', '#ed-zurueck', '.chip[data-typ="weg"]', '#ed-typ', '#ed-form-zauber', '#ed-uebernehmen', '#pk-stimmt', '#luftbild-sommer', '#map a[href$="lizenzen.txt"]']) werte[sel] = await ta(sel);
    pruefe('ZF1 Knöpfe, Auswahlfeld und Links haben „touch-action: manipulation“ – in Safari vergrößert ein Doppeltipp auf „Größer“, „Rückgängig“ oder einen Typ dann nicht die ganze Seite', Object.values(werte).every((w) => w === 'manipulation'), JSON.stringify(werte));
    const karte = await page.evaluate(() => getComputedStyle(document.querySelector('.maplibregl-canvas')).touchAction);
    pruefe('ZF1 … die Karte selbst bleibt, wie sie ist (MapLibre regelt sie: „none“)', karte === 'none', karte);
    // Die Reihe der Typen lässt sich weiter mit dem Finger ziehen – auf den
    // Knöpfen selbst angesetzt.
    const chips = await page.rahmen('.toolbar__chips');
    await page.evaluate(() => (document.querySelector('.toolbar__chips').scrollLeft = 0)); await page.waitForTimeout(200);
    const vorher = await page.evaluate(() => document.querySelector('.toolbar__chips').scrollLeft);
    const cdp = await page.context().newCDPSession(page);
    const y = chips.o + 18;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: chips.l + 260, y }] });
    for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: chips.l + 260 - i * 18, y }] }); await page.waitForTimeout(16); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await cdp.detach(); await page.waitForTimeout(500);
    const nachher = await page.evaluate(() => document.querySelector('.toolbar__chips').scrollLeft);
    pruefe('ZF2 … und die Reihe der Typen lässt sich weiter mit dem Finger ziehen', nachher - vorher > 100, `${vorher} -> ${nachher}`);
    // „Kleiner“ ist auf der ersten Stufe gesperrt – nur einmal blass.
    const klein = await page.evaluate(() => { const e = document.getElementById('ed-kleiner'); let deck = 1; for (let k = e; k; k = k.parentElement) deck *= Number(getComputedStyle(k).opacity); return { gesperrt: e.disabled, deck, zeiger: getComputedStyle(e).cursor }; });
    pruefe('ZF3 „Kleiner“ auf der ersten Stufe: gesperrt, blass (nicht doppelt) und ohne Mausfinger', klein.gesperrt && klein.deck === 0.5 && klein.zeiger === 'default', JSON.stringify(klein));
    // „Ecke löschen“ bleibt nach dem Löschen einer Ecke stehen – gesperrt, bis
    // die nächste angetippt ist. (Bis zur Abnahme sah er dabei aus wie sonst.)
    await page.tippe('#ed-cancel'); await page.waitForTimeout(700);
    await page.tippeMeter([22, 5]); await page.waitForTimeout(700);
    await page.tippe('.ed-griff:not(.ed-griff--move)'); await page.waitForTimeout(700);
    const eckeVor = await page.evaluate(() => { const e = document.getElementById('ed-ecke-weg'); return { da: e.getClientRects().length > 0, gesperrt: e.disabled, deck: getComputedStyle(e).opacity }; });
    await page.tippe('#ed-ecke-weg'); await page.waitForTimeout(700);
    const eckeNach = await page.evaluate(() => { const e = document.getElementById('ed-ecke-weg'); return { da: e.getClientRects().length > 0, gesperrt: e.disabled, deck: getComputedStyle(e).opacity }; });
    pruefe('ZF3 „Ecke löschen“: mit einer angetippten Ecke wie gewohnt, gleich nach dem Löschen gesperrt und blass', eckeVor.da && !eckeVor.gesperrt && eckeVor.deck === '1' && eckeNach.da && eckeNach.gesperrt && eckeNach.deck === '0.5', JSON.stringify({ eckeVor, eckeNach }));
    // Das Blatt „Plan ansehen“ bleibt, wie es ist.
    await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    await page.tippe('#ed-plan'); await page.waitForFunction(() => document.querySelector('dialog.planansicht[open] button'), null, { timeout: 10000 });
    const blatt = await page.evaluate(() => { const d = document.querySelector('dialog.planansicht'); return { blatt: getComputedStyle(d).touchAction, knoepfe: [...new Set([...d.querySelectorAll('button')].map((k) => getComputedStyle(k).touchAction))] }; });
    pruefe('ZF4 Das Blatt „Plan ansehen“ bleibt, wie es ist („none“ für das ganze Blatt, seine Knöpfe ohne eigene Regel)', blatt.blatt === 'none' && JSON.stringify(blatt.knoepfe) === '["auto"]', JSON.stringify(blatt));
  });

  await browser.close();
  const fehler = ergebnisse.filter((e) => !e.ok).length;
  console.log(`\nERGEBNIS: ${ergebnisse.length - fehler} von ${ergebnisse.length} Prüfungen bestanden`);
  process.exit(fehler ? 1 : 0);
})();
