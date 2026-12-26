// =========================================================================
// Nachgebauter Höhen-Dienst (WMS „wms_nw_ndom“) für die Browser-Tests
// -------------------------------------------------------------------------
// Grünriss holt die Höhen über dem Boden (nDOM) als Bild vom Dienst des
// Landes (src/hoehen.js): je 0,5-m-Zelle 2 × 2 Bildpunkte in der Farbe ihrer
// Höhenstufe – mit unserem eigenen Farbstil (SLD_BODY) oder, im Rückfall,
// als Standardbild des Dienstes. Dazu fragt sie den Stand der Daten ab
// (GetFeatureInfo auf der Ebene „nw_ndom_info“).
//
// Dieser Nachbau beantwortet genau diese Anfragen – ohne Netz, nach dem
// Vorbild von tests/firebase-nachbau.cjs. Die Höhen stammen aus einer
// erfundenen Szene am erfundenen Grundstück des Browser-Tests „zeichnen“
// (40 m × 30 m bei Ost 451000 / Nord 5744500, siehe SZENE unten). So prüft
// der Browser-Test die Bedienung, nicht die Erkennung: Was erkennung.js und
// vorschlaege.js aus der Szene machen, steht unten in ERWARTET – und der
// Selbsttest tests/hoehen-nachbau.test.mjs prüft in Node (ohne Browser),
// dass genau das herauskommt.
//
// Benutzung im Browser-Test (Playwright):
//   const { hoehenNachbau, katasterGml, ERWARTET } = require('./hoehen-nachbau.cjs');
//   const dienst = hoehenNachbau();          // Betriebsart „fein“
//   await dienst.anbinden(page);             // NACH der allgemeinen Sperre
//                                            // von www.wms.nrw.de: Bei
//                                            // Playwright gilt die zuletzt
//                                            // angelegte passende Regel.
//                                            // (Statt page geht auch ein
//                                            // BrowserContext.)
//   dienst.modus = 'nur-standard';           // jederzeit umstellbar
//   dienst.auto = true;                      // ein Auto auf dem Stellplatz
//                                            // – nur im Höhenmodell (siehe
//                                            // AUTO; auch als Option:
//                                            // hoehenNachbau({ auto: true }))
//   dienst.anfragen                          // Zahl aller Anfragen
//   dienst.zahl('karte-fein')                // je Art (siehe ARTEN)
//   dienst.fehler                            // Fehler im Nachbau selbst
//                                            // (sollte leer bleiben)
//   // Das Kataster dazu (das Haus der Szene; mit { garage: true } auch die
//   // Garage, die erst nach dem Flug gebaut wurde) – ebenfalls nach der
//   // allgemeinen Sperre von www.wfs.nrw.de:
//   await page.route('**/www.wfs.nrw.de/**', (r) => r.fulfill({ status: 200,
//     contentType: 'text/xml', body: katasterGml() }));
//   // Welche Vorschläge dann kommen (Nummern, Runden, Texte): ERWARTET.
//
// Betriebsarten (dienst.modus):
//   fein          der Normalfall: Bild mit unserem Farbstil, Stand der Daten
//   nur-standard  Die Anfrage mit Farbstil bekommt Status 200 und eine
//                 XML-Fehlermeldung, die ohne Farbstil das Standardbild
//                 (so sähe es aus, wenn der Dienst den Farbstil nicht mehr
//                 annimmt) – der Rückfall auf die groben Klassen
//   aus           Jede Anfrage bricht ab. So sieht im Browser auch ein Fehler
//                 414 ohne CORS-Freigabe aus („Failed to fetch“).
//   langsam       wie „fein“, aber jede Antwort erst nach 3 Sekunden
//   flach         wie „fein“, aber die Szene ist ganz flach: nichts zu finden
//   leer          wie „fein“, aber das Bild mit Farbstil ist ganz
//                 durchsichtig – keine einzige Höhe (so sähe eine Lücke im
//                 Datenbestand des Landes aus). hoehen.js liest das als
//                 „fein, ohne Daten“, die Erkennung meldet „keine-hoehen“.
//   luecke        wie „fein“, aber genau auf dem Grundstück (und nur dort)
//                 ist das Bild durchsichtig: ringsum Höhen, für den Garten
//                 keine einzige – eine Lücke, die gerade ihn trifft. Auch
//                 dann meldet die Erkennung „keine-hoehen“.
//
// Dazu, unabhängig von der Betriebsart, { auto: true }: Beim Flug fürs
// Höhenmodell stand ein Auto auf dem Stellplatz des Luftbild-Nachbaus (ein
// etwa 1,5 m hoher Kasten, siehe AUTO) – im Luftbild ist der Stellplatz
// leer. So prüft der Browser-Test „zauberstab-bedienung“ den Zauberstab an
// einem „Auto im Höhenmodell“ (Bauplan Schritt 4, C10).
//
// Nur Node, kein Browser: Die Antworten baut baueAntwort(adresse, { modus,
// auto }) – ohne Playwright aufrufbar (so prüft es der Selbsttest). Die Bausteine
// der App (src/hoehen.js) und der Tests (tests/kuenstlich.mjs,
// tests/png-schreiben.mjs) sind ES-Module; sie werden beim ersten Gebrauch
// nachgeladen (import()), darum sind die Funktionen hier „async“.
// =========================================================================
'use strict';
const path = require('path');
const { pathToFileURL } = require('url');
const { neueSchranke } = require('./geduld.cjs');

// -------------------------------------------------------------------------
// Der Dienst und das Grundstück
// -------------------------------------------------------------------------
// Die Adresse des Dienstes – so, wie sie künftig oben in main.js steht
// (NDOM_WMS_URL, Bauplan 4.7).
const DIENST = 'https://www.wms.nrw.de/geobasis/wms_nw_ndom';
// So hängt sich der Nachbau ein (Playwright: „**“ = beliebige Zeichen, also
// auch alles hinter dem „?“). wms_nw_dop (das Luftbild) trifft das nicht.
const MUSTER = '**/www.wms.nrw.de/geobasis/wms_nw_ndom**';
// Die beiden Ebenen des Dienstes (wie in src/hoehen.js).
const EBENE_HOEHEN = 'nw_ndom';
const EBENE_INFO = 'nw_ndom_info';

// Das erfundene Grundstück des Browser-Tests „zeichnen“: 40 m × 30 m im
// Messnetz des Katasters (UTM32, EPSG:25832), bei Rheda-Wiedenbrück.
// Örtliche Meter: x nach Osten ab OST0, y nach Norden ab NORD0 – (0, 0) ist
// die Südwest-Ecke des Grundstücks, (40, 30) die Nordost-Ecke.
const OST0 = 451000, NORD0 = 5744500;
const BREITE = 40, TIEFE = 30;
const GRUNDSTUECK_RING = [[OST0, NORD0], [OST0 + BREITE, NORD0], [OST0 + BREITE, NORD0 + TIEFE], [OST0, NORD0 + TIEFE], [OST0, NORD0]];

// Kantenlänge einer Zelle des Höhenmodells (nDOM50) in Metern. Die Zellen
// liegen auf Vielfachen von 0,5 m (die Kacheln des Landes beginnen bei
// vollen Kilometern).
const ZELLE = 0.5;

// Der Stand der Daten, wie GetFeatureInfo ihn nennt: das Datum des Flugs
// (Oberfläche, bDOM – zählt für Bäume und Hecken) und der Geländemessung.
const STAND = { bdom: '2024-06-29', dgm: '2024-03-10' };

// So lange wartet die Betriebsart „langsam“ mit jeder Antwort (Bauplan 6.2).
const VERZOEGERUNG_MS = 3000;

// So groß darf ein Bild höchstens sein (wie der echte Dienst laut seiner
// Selbstauskunft GetCapabilities).
const MAX_BILDPUNKTE = 5000;

const BETRIEBSARTEN = ['fein', 'nur-standard', 'aus', 'langsam', 'flach', 'leer', 'luecke'];

// Die Arten von Anfragen, die der Nachbau zählt:
//   karte-fein      GetMap mit Farbstil (SLD_BODY)
//   karte-standard  GetMap ohne Farbstil (Standardbild, der Rückfall)
//   stand           GetFeatureInfo auf nw_ndom_info (Stand der Daten)
//   fremd           alles andere (sollte nie vorkommen)
const ARTEN = ['karte-fein', 'karte-standard', 'stand', 'fremd'];

// -------------------------------------------------------------------------
// Die Szene (örtliche Meter, siehe oben)
// -------------------------------------------------------------------------
// Was im Garten steht – die Formen kommen aus tests/kuenstlich.mjs (Kegel,
// Kuppel, Quader, Haus mit Satteldach) und werden wie dort weichgezeichnet
// (das echte Höhenmodell hat weiche Kanten). Die Maße sind die der Formen;
// im Höhenmodell erscheint Spitzes und Schmales darum etwas niedriger
// (siehe ERWARTET). Die Teile stehen so weit auseinander, dass keiner den
// anderen stört: kein Baum näher als 2 m am Haus (sonst „am-haus“), das
// Häuschen und die eigenen Bäume mehr als 5 m von jeder Grenze (sonst sähe
// die Suche nach Hecken dort einen Wall), die Garage frei von allem.
const SZENE = {
  // Wohnhaus mit Satteldach, im Kataster (katasterGml): 11 m × 9 m, First
  // 8 m (Ost–West), Traufe 5 m, Dachüberstand 0,5 m. Im Höhenbild ist der
  // First gut 7,5 m hoch (er wird weich).
  haus: { x0: 4, y0: 17, breite: 11, tiefe: 9, traufe: 5, first: 8 },
  // Zwei eigene Bäume: ein Laubbaum (Kuppel 8 m, Kronenradius 3,5 m,
  // Kronenansatz 2,5 m) und ein Nadelbaum (Kegel 6 m, Kronenradius 2,5 m,
  // Krone ab 1 m).
  kuppelBaum: { x: 26, y: 20, hoehe: 8, radius: 3.5, unten: 2.5 },
  kegelBaum: { x: 24, y: 9, hoehe: 6, radius: 2.5, unten: 1 },
  // Hecke an der Ostgrenze (x = 40), auf der eigenen Seite: 1,8 m hoch,
  // 1,2 m breit, von y = 4 bis 22 m; ihre Mitte liegt 1 m vor der Grenze.
  hecke: { x: 39, y0: 4, y1: 22, hoehe: 1.8, breite: 1.2 },
  // Ein Häuschen (Flachdach), das NICHT im Kataster steht: 3 m × 2,5 m,
  // 2,4 m hoch.
  haeuschen: { x: 32, y: 9, laenge: 3, breite: 2.5, hoehe: 2.4 },
  // Ein Grenzbaum: Stamm 0,6 m jenseits der Nordgrenze (y = 30) – ein
  // möglicher Nachbarbaum, dessen Krone hereinragt.
  grenzbaum: { x: 20, y: 30.6, hoehe: 8, radius: 3, unten: 2.5 },
  // Ein Nachbarbaum: Stamm 4 m jenseits der Südgrenze (y = 0); seine Krone
  // ragt 1 m herein.
  nachbarbaum: { x: 30, y: -4, hoehe: 9, radius: 5, unten: 3 },
};
// Nur im Kataster, nicht im Höhenmodell: eine Garage, gebaut nach dem Flug
// vom Juni 2024 (Kataster-Stand Oktober 2024) – auf dem Platz der Garage,
// die der Test „zeichnen“ schon kennt (x 5 … 15, y 5 … 13). Für „Garage
// laut Kataster“ bei „Automatisch ergänzen“ (katasterGml({ garage: true })).
const GARAGE = { x0: 5, y0: 5, x1: 15, y1: 13 };
// Nur mit { auto: true }, nur im Höhenmodell: ein Auto (ein flacher Kasten,
// 4,5 m lang, 1,8 m breit, 1,5 m hoch – auto() aus tests/kuenstlich.mjs)
// mitten auf dem Stellplatz des Luftbild-Nachbaus (x 0 … 5, y 2 … 12,
// siehe BODEN in luftbild-nachbau.cjs), längs in Nord-Süd-Richtung
// (winkel 90): x 1,6 … 3,4, y 3,75 … 8,25. Beim Flug fürs Höhenmodell
// stand es dort, im Luftbild nicht mehr – so prüft der Browser-Test
// „zauberstab-bedienung“, dass ein Auto im Höhenmodell den Zauberstab
// nicht stört (Bauplan Schritt 4, 1.2/1 und C10). Es steht nicht in SZENE:
// Der Luftbild-Nachbau zeichnet die Szene (auch ihre Schatten) – das Auto
// gehört nicht ins Luftbild.
const AUTO = { x: 2.5, y: 6, winkel: 90, hoehe: 1.5 };

// Wie stark das Höhenmodell weichzeichnet (Gauß, sigma in Metern) – wie in
// tests/kuenstlich.mjs (gelaende).
const WEICH_M = 0.5;

// -------------------------------------------------------------------------
// Die Bausteine nachladen (ES-Module)
// -------------------------------------------------------------------------
let bausteinVersprechen = null;
function bausteine() {
  if (!bausteinVersprechen) {
    const laden = (datei) => import(pathToFileURL(path.join(__dirname, datei)).href);
    bausteinVersprechen = Promise.all([laden('../src/hoehen.js'), laden('./kuenstlich.mjs'), laden('./png-schreiben.mjs')])
      .then(([H, K, P]) => ({ H, K, P }));
  }
  return bausteinVersprechen;
}

// Die Formen der Szene als Funktionen (x, y) → Höhe über dem Boden (m).
// flach: keine einzige Form. auto: dazu das Auto auf dem Stellplatz (AUTO).
function formenDerSzene(K, { flach = false, auto = false } = {}) {
  if (flach) return [];
  const s = SZENE;
  const h = s.haus, he = s.hecke, hc = s.haeuschen;
  const formen = [
    K.haus(h.x0, h.y0, h.breite, h.tiefe, h.traufe, h.first),
    K.kuppel(s.kuppelBaum.x, s.kuppelBaum.y, s.kuppelBaum.hoehe, s.kuppelBaum.radius, s.kuppelBaum.unten),
    K.kegel(s.kegelBaum.x, s.kegelBaum.y, s.kegelBaum.hoehe, s.kegelBaum.radius, s.kegelBaum.unten),
    // quader(Mitte x, Mitte y, Ausdehnung nach Osten, nach Norden, Höhe)
    K.quader(he.x, (he.y0 + he.y1) / 2, he.breite, he.y1 - he.y0, he.hoehe),
    K.quader(hc.x, hc.y, hc.laenge, hc.breite, hc.hoehe),
    K.kuppel(s.grenzbaum.x, s.grenzbaum.y, s.grenzbaum.hoehe, s.grenzbaum.radius, s.grenzbaum.unten),
    K.kuppel(s.nachbarbaum.x, s.nachbarbaum.y, s.nachbarbaum.hoehe, s.nachbarbaum.radius, s.nachbarbaum.unten),
  ];
  // (Gezählt wird je Stelle die höchste Form – die Reihenfolge ist also
  // gleich; das Auto steht hinten, damit die Szene ohne es genau die von
  // tests/luftbild-kuenstlich.mjs bleibt.)
  if (auto) formen.push(K.auto(AUTO.x, AUTO.y, AUTO.winkel, AUTO.hoehe));
  return formen;
}

// -------------------------------------------------------------------------
// Die Höhen der Szene – je 0,5-m-Zelle
// -------------------------------------------------------------------------
// Wie gelaende() in tests/kuenstlich.mjs: jede Zelle 3 × 3-mal abtasten und
// mitteln (das echte Höhenmodell ist eine stetige Fläche, keine Treppe aus
// Zellmitten), dann weichzeichnen (Gauß, sigma 0,5 m). Anders als dort gilt
// das Raster überall (nicht nur in einem festen Gitter): Zelle Nr. i (nach
// Osten) reicht von Ost i · 0,5 bis (i + 1) · 0,5, Zelle Nr. j (nach
// Norden) von Nord j · 0,5 bis (j + 1) · 0,5. Gerechnet wird mit einem Saum
// von 3 Zellen rundherum – so hängt die Höhe einer Zelle nie davon ab, wie
// groß der angefragte Ausschnitt ist: Jede Anfrage sieht dieselbe Szene.
// rahmen: { west, sued, ost, nord } in Metern (UTM).
// auto: mit dem Auto auf dem Stellplatz (siehe AUTO).
// Rückgabe: { i0, j1, spalten, zeilen, werte } – i0 = Nummer der
// westlichsten Zellspalte, j1 = Nummer der nördlichsten Zellzeile, werte =
// Float32Array, Zeile für Zeile von Nord nach Süd (wie im Höhengitter).
async function szeneHoehen(rahmen, { flach = false, auto = false } = {}) {
  const { K } = await bausteine();
  const formen = formenDerSzene(K, { flach, auto });
  const i0 = Math.floor(rahmen.west / ZELLE), i1 = Math.ceil(rahmen.ost / ZELLE) - 1;
  const j0 = Math.floor(rahmen.sued / ZELLE), j1 = Math.ceil(rahmen.nord / ZELLE) - 1;
  const spalten = i1 - i0 + 1, zeilen = j1 - j0 + 1;
  // Der Gauß-Kern (wie in kuenstlich.mjs: sigma in Zellen, Reichweite 3 sigma)
  const sigma = WEICH_M / ZELLE, R = Math.ceil(3 * sigma), kern = [];
  for (let d = -R; d <= R; d++) kern.push(Math.exp(-(d * d) / (2 * sigma * sigma)));
  const summe = kern.reduce((a, b) => a + b, 0);
  // 1) Rohe Höhen mit Saum: Zeile r (von Nord) gehört zu Zellzeile j1 + R − r
  const sb = spalten + 2 * R, zb = zeilen + 2 * R;
  const roh = new Float64Array(sb * zb);
  if (formen.length) {
    for (let r = 0; r < zb; r++) {
      const j = j1 + R - r;
      for (let c = 0; c < sb; c++) {
        const i = i0 - R + c;
        let s = 0;
        for (let a = 0; a < 3; a++) {
          for (let b = 0; b < 3; b++) {
            const x = (i + (a + 0.5) / 3) * ZELLE - OST0;
            const y = (j + 1 - (b + 0.5) / 3) * ZELLE - NORD0;
            let v = 0;
            for (const f of formen) v = Math.max(v, f(x, y));
            s += v;
          }
        }
        roh[r * sb + c] = s / 9;
      }
    }
  }
  // 2) Weichzeichnen: erst waagerecht (alle Zeilen samt Saum, nur die
  //    Spalten des Ausschnitts), dann senkrecht (nur der Ausschnitt).
  const zw = new Float64Array(spalten * zb);
  for (let r = 0; r < zb; r++) {
    for (let c = 0; c < spalten; c++) {
      let a = 0;
      for (let d = -R; d <= R; d++) a += kern[d + R] * roh[r * sb + c + R + d];
      zw[r * spalten + c] = a / summe;
    }
  }
  const werte = new Float32Array(spalten * zeilen);
  for (let r = 0; r < zeilen; r++) {
    for (let c = 0; c < spalten; c++) {
      let a = 0;
      for (let d = -R; d <= R; d++) a += kern[d + R] * zw[(r + R + d) * spalten + c];
      werte[r * spalten + c] = a / summe;
    }
  }
  return { i0, j1, spalten, zeilen, werte };
}

// -------------------------------------------------------------------------
// Die Antworten
// -------------------------------------------------------------------------
// Die Parameter einer Anfrage – Groß- und Kleinschreibung der Namen zählt
// bei einem WMS nicht.
function parameter(adresse) {
  const q = {};
  for (const [name, wert] of new URL(adresse).searchParams) q[name.toUpperCase()] = wert;
  return q;
}

// Welche Art Anfrage ist das? (siehe ARTEN)
function artVon(q) {
  const anfrage = (q.REQUEST || '').toLowerCase();
  if (anfrage === 'getmap') return 'SLD_BODY' in q ? 'karte-fein' : 'karte-standard';
  if (anfrage === 'getfeatureinfo') return 'stand';
  return 'fremd';
}

// Eine Fehlermeldung, wie der Kartendienst (MapServer) sie schickt: XML mit
// Status 200 – kein Bild. (hoehen.js erkennt das am Inhaltstyp.)
const KOPF = { 'access-control-allow-origin': '*' };
function fehlerXml(art, code, text) {
  const body =
    '<?xml version=\'1.0\' encoding="UTF-8" standalone="no" ?>\n' +
    '<ServiceExceptionReport version="1.1.1">\n' +
    `<ServiceException${code ? ` code="${code}"` : ''}>\n${text}\n</ServiceException>\n` +
    '</ServiceExceptionReport>\n';
  return { art, status: 200, contentType: 'application/vnd.ogc.se_xml; charset=UTF-8', headers: { ...KOPF }, body };
}

// Ausschnitt, Bildgröße und Bezugssystem einer Anfrage lesen. Rückgabe:
// { rahmen, breite, hoehe } – oder { fehler } mit dem Grund.
function leseAusschnitt(q) {
  const srs = q.SRS || q.CRS || '';
  if (srs.toUpperCase() !== 'EPSG:25832') return { fehler: ['InvalidSRS', `msWMSLoadGetMapParams(): Unsupported SRS: ${srs}`] };
  const bbox = (q.BBOX || '').split(',').map(Number);
  if (bbox.length !== 4 || !bbox.every(Number.isFinite) || !(bbox[0] < bbox[2] && bbox[1] < bbox[3])) {
    return { fehler: [null, `msWMSLoadGetMapParams(): Invalid BBOX: ${q.BBOX}`] };
  }
  const breite = Number(q.WIDTH), hoehe = Number(q.HEIGHT);
  const ganz = (z) => Number.isInteger(z) && z >= 1 && z <= MAX_BILDPUNKTE;
  if (!ganz(breite) || !ganz(hoehe)) return { fehler: [null, `msWMSLoadGetMapParams(): Image size out of range: ${q.WIDTH} × ${q.HEIGHT}`] };
  const [west, sued, ost, nord] = bbox;
  return { rahmen: { west, sued, ost, nord }, breite, hoehe };
}

// Das Bild zu einem Ausschnitt: je Bildpunkt die Stufe der Zelle, in der
// seine Mitte liegt. Bei 4 Bildpunkten je Meter (so fragt hoehen.js) füllt
// jede Zelle genau 2 × 2 Bildpunkte.
//   fein: 8-Bit-Palette, Farbe der Stufe i = farbeFuerStufe(i) (unser
//         Farbstil). Die Höhe wird – wie beim Dienst – auf ganze Zentimeter
//         gerundet und mit den Grenzen des Farbstils (GRENZEN, stilGrenze)
//         einer Stufe zugeordnet (feineStufe aus kuenstlich.mjs).
//   grob: das Standardbild – die Farben der 10 groben Klassen aus
//         GROBE_STUFEN, unter 1 m durchsichtig; wie beim echten Dienst eine
//         4-Bit-Palette mit Transparenz (tRNS) für die Nummer 0.
//   luecke: (nur beim feinen Bild) alle Zellen, deren Mitte im Grundstück
//         liegt, sind durchsichtig – sie tragen die Nummer hinter der letzten
//         Farbe, und die ist unsichtbar.
async function bildFuer({ rahmen, breite, hoehe }, { grob = false, flach = false, auto = false, luecke = false } = {}) {
  const { H, K, P } = await bausteine();
  const szene = await szeneHoehen(rahmen, { flach, auto });
  // Die Stufe jeder Zelle des Ausschnitts (einmal je Zelle gerechnet)
  const stufe = new Uint8Array(szene.werte.length);
  for (let k = 0; k < stufe.length; k++) stufe[k] = grob ? K.grobeStufe(szene.werte[k]) : K.feineStufe(szene.werte[k]);
  const durchsichtig = H.FEINE_STUFEN.length;
  if (luecke) {
    for (let r = 0; r < szene.zeilen; r++) {
      for (let c = 0; c < szene.spalten; c++) {
        const x = (szene.i0 + c + 0.5) * ZELLE - OST0, y = (szene.j1 - r + 0.5) * ZELLE - NORD0;
        if (x > 0 && x < BREITE && y > 0 && y < TIEFE) stufe[r * szene.spalten + c] = durchsichtig;
      }
    }
  }
  // Je Bildpunkt die Zelle unter seiner Mitte. (Die Mitte jedes Bildpunkts
  // liegt im Ausschnitt; das Begrenzen auf Zeile und Spalte ist nur eine
  // Sicherung gegen Rundungsreste.)
  const punkte = new Uint8Array(breite * hoehe);
  const mx = (rahmen.ost - rahmen.west) / breite, my = (rahmen.nord - rahmen.sued) / hoehe;
  for (let y = 0; y < hoehe; y++) {
    const nord = rahmen.nord - (y + 0.5) * my;
    const r = Math.min(szene.zeilen - 1, Math.max(0, szene.j1 - Math.floor(nord / ZELLE)));
    for (let x = 0; x < breite; x++) {
      const ost = rahmen.west + (x + 0.5) * mx;
      const c = Math.min(szene.spalten - 1, Math.max(0, Math.floor(ost / ZELLE) - szene.i0));
      punkte[y * breite + x] = stufe[r * szene.spalten + c];
    }
  }
  if (grob) {
    const palette = H.GROBE_STUFEN.map((s) => s.farbe || [0, 0, 0]);
    return P.schreibePng({ breite, hoehe, farbtyp: 3, tiefe: 4, punkte, palette, alpha: [0] });
  }
  const palette = H.FEINE_STUFEN.map((_, i) => H.farbeFuerStufe(i));
  if (luecke) {
    const alpha = [...palette.map(() => 255), 0];
    return P.schreibePng({ breite, hoehe, farbtyp: 3, tiefe: 8, punkte, palette: [...palette, [0, 0, 0]], alpha });
  }
  return P.schreibePng({ breite, hoehe, farbtyp: 3, tiefe: 8, punkte, palette });
}

// Ein ganz durchsichtiges Bild in der Größe des Ausschnitts (Betriebsart
// „leer“): eine Palette mit einer einzigen Farbe, die durchsichtig ist.
async function leeresBild({ breite, hoehe }) {
  const { P } = await bausteine();
  return P.schreibePng({ breite, hoehe, farbtyp: 3, tiefe: 8, punkte: new Uint8Array(breite * hoehe), palette: [[0, 0, 0]], alpha: [0] });
}

// Die Auskunft über den Stand der Daten – ein GML wie beim echten Dienst
// (Beleg: tests/daten/hoehen/coesfeld_info.xml), für die Kachel
// (1 km × 1 km), in der der gefragte Punkt liegt. Die Feldnamen enthalten
// Leerzeichen – kein sauberes XML, genau wie im Original.
function standGml(q) {
  let punkt = null;
  const a = leseAusschnitt({ ...q, WIDTH: q.WIDTH || '1', HEIGHT: q.HEIGHT || '1' });
  if (a.rahmen) {
    const { west, sued, ost, nord } = a.rahmen;
    // Der Punkt: Bildpunkt I, J (WMS 1.3.0; in 1.1.1 heißen sie X, Y) –
    // ohne Angabe die Mitte des Ausschnitts.
    const i = Number(q.I !== undefined ? q.I : q.X), j = Number(q.J !== undefined ? q.J : q.Y);
    const fx = Number.isFinite(i) ? (i + 0.5) / a.breite : 0.5, fy = Number.isFinite(j) ? (j + 0.5) / a.hoehe : 0.5;
    punkt = [west + fx * (ost - west), nord - fy * (nord - sued)];
  }
  const [ost, nord] = punkt || [OST0, NORD0];
  const ko = Math.floor(ost / 1000), kn = Math.floor(nord / 1000);
  const jahr = STAND.bdom.slice(0, 4);
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n\n<msGMLOutput \n' +
    '\t xmlns:gml="http://www.opengis.net/gml"\n' +
    '\t xmlns:xlink="http://www.w3.org/1999/xlink"\n' +
    '\t xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">\n' +
    '\t<nw_ndom_info_layer>\n\t<gml:name>Metadaten NDOM</gml:name>\n\t\t<nw_ndom_info_feature>\n' +
    '\t\t\t<gml:boundedBy>\n\t\t\t\t<gml:Box srsName="EPSG:25832">\n' +
    `\t\t\t\t\t<gml:coordinates>${ko * 1000}.000000,${kn * 1000}.000000 ${(ko + 1) * 1000}.000000,${(kn + 1) * 1000}.000000</gml:coordinates>\n` +
    '\t\t\t\t</gml:Box>\n\t\t\t</gml:boundedBy>\n' +
    `\t\t\t<Rechtswert>${ko * 1000}</Rechtswert>\n\t\t\t<Hochwert>${kn * 1000}</Hochwert>\n` +
    `\t\t\t<BEZEICHNER>32${ko}_${kn}</BEZEICHNER>\n\t\t\t<Kachelname>ndom50_32${ko}_${kn}_1_nw_${jahr}</Kachelname>\n` +
    `\t\t\t<Aufnahmedatum DGM>${STAND.dgm}</Aufnahmedatum DGM>\n\t\t\t<Aufnahmedatum bDOM>${STAND.bdom}</Aufnahmedatum bDOM>\n` +
    '\t\t</nw_ndom_info_feature>\n\t</nw_ndom_info_layer>\n</msGMLOutput>\n'
  );
}

// Die Antwort auf eine Anfrage – reines Rechnen, ohne Browser.
// adresse: die vollständige Adresse der Anfrage; modus: eine der
// BETRIEBSARTEN; auto: mit dem Auto auf dem Stellplatz (siehe AUTO).
// Rückgabe:
//   { art, abbrechen: true, warten }                  die Anfrage bricht ab
//   { art, status, contentType, headers, body, warten } eine Antwort
// art: siehe ARTEN; warten: so viele Millisekunden vor der Antwort (0 oder
// VERZOEGERUNG_MS); body: Buffer (Bild) oder Text (XML).
// Zusätzlich bei Bildern: stilGleich – trug die Anfrage genau unseren
// Farbstil (farbstil() aus hoehen.js)? Einen anderen kennt der Nachbau
// nicht: Er antwortet dann mit einer Fehlermeldung (so fällt ein Fehler in
// der Anfrage auf, statt still ein passendes Bild zu bekommen).
async function baueAntwort(adresse, { modus = 'fein', verzoegerung = VERZOEGERUNG_MS, auto = false } = {}) {
  if (!BETRIEBSARTEN.includes(modus)) throw new Error(`hoehen-nachbau: unbekannte Betriebsart „${modus}“ (möglich: ${BETRIEBSARTEN.join(', ')}).`);
  const { H } = await bausteine();
  const q = parameter(adresse);
  const art = artVon(q);
  const warten = modus === 'langsam' ? verzoegerung : 0;
  const mit = (antwort) => ({ ...antwort, warten });
  if (modus === 'aus') return { art, abbrechen: true, warten: 0 };

  if (art === 'stand') {
    const ebene = q.QUERY_LAYERS || q.LAYERS || '';
    if (ebene !== EBENE_INFO) return mit(fehlerXml(art, 'LayerNotQueryable', `msWMSFeatureInfo(): Layer ${ebene} is not queryable.`));
    return mit({ art, status: 200, contentType: 'application/vnd.ogc.gml; charset=UTF-8', headers: { ...KOPF }, body: standGml(q) });
  }
  if (art === 'fremd') return mit(fehlerXml(art, 'OperationNotSupported', `msWMSDispatch(): Unsupported request: ${q.REQUEST || '(keine)'}`));

  // GetMap
  if ((q.LAYERS || '') !== EBENE_HOEHEN) return mit(fehlerXml(art, 'LayerNotDefined', `msWMSLoadGetMapParams(): Invalid layer(s) given in the LAYERS parameter: ${q.LAYERS}`));
  if ((q.FORMAT || '').toLowerCase() !== 'image/png') return mit(fehlerXml(art, 'InvalidFormat', `msWMSLoadGetMapParams(): Unsupported output format: ${q.FORMAT}`));
  const ausschnitt = leseAusschnitt(q);
  if (ausschnitt.fehler) return mit(fehlerXml(art, ...ausschnitt.fehler));
  if (art === 'karte-fein') {
    const stilGleich = q.SLD_BODY === H.farbstil();
    if (modus === 'nur-standard') return mit({ ...fehlerXml(art, null, 'msSLDApplySLD(): Invalid layer. Invalid layer name in SLD.'), stilGleich });
    if (!stilGleich) return mit({ ...fehlerXml(art, null, 'msSLDApplySLD(): Der Nachbau kennt nur den Farbstil von hoehen.js (farbstil()).'), stilGleich });
    const body = modus === 'leer' ? await leeresBild(ausschnitt) : await bildFuer(ausschnitt, { flach: modus === 'flach', auto, luecke: modus === 'luecke' });
    return mit({ art, status: 200, contentType: 'image/png', headers: { ...KOPF }, body, stilGleich });
  }
  const body = await bildFuer(ausschnitt, { grob: true, flach: modus === 'flach', auto });
  return mit({ art, status: 200, contentType: 'image/png', headers: { ...KOPF }, body });
}

// -------------------------------------------------------------------------
// Der Nachbau als Dienst: zählen, im Browser einhängen, in Node als fetch
// -------------------------------------------------------------------------
// optionen: { modus, auto } (Standard „fein“, ohne Auto). Rückgabe: das
// Objekt „dienst“:
//   modus          die Betriebsart – jederzeit umstellbar
//   auto           das Auto auf dem Stellplatz (siehe AUTO) – ebenso
//   verzoegerung   Millisekunden für „langsam“ (Standard 3000)
//   schranke       hält im Browser alle Antworten zurück, bis der Test sie
//                  freigibt: schranke.zu() … schranke.auf() (geduld.cjs)
//   anfragen       Zahl aller Anfragen an den Höhen-Dienst
//   liste          je Anfrage { art, modus, bbox, breite, hoehe, stilGleich,
//                  abgebrochen }
//   zahl(art)      Zahl der Anfragen einer Art (siehe ARTEN)
//   fehler         Fehler im Nachbau selbst, die im Browser auftraten (etwa
//                  eine falsch geschriebene Betriebsart) – sollte leer
//                  bleiben; die Anfrage bricht dann ab, statt zu hängen
//   antwort(adr)   die Antwort auf eine Adresse (zählt mit)
//   anbinden(page) hängt den Nachbau in eine Playwright-Seite ein
//   holen          ein Ersatz für fetch (für Node, z. B. ladeHoehen(…, {
//                  holen: dienst.holen })) – mit Abbruch über signal
function hoehenNachbau(optionen = {}) {
  const dienst = {
    modus: optionen.modus || 'fein',
    auto: !!optionen.auto,
    verzoegerung: VERZOEGERUNG_MS,
    schranke: neueSchranke(),
    anfragen: 0,
    liste: [],
    fehler: [],
  };
  if (!BETRIEBSARTEN.includes(dienst.modus)) throw new Error(`hoehen-nachbau: unbekannte Betriebsart „${dienst.modus}“ (möglich: ${BETRIEBSARTEN.join(', ')}).`);
  dienst.zahl = (art) => dienst.liste.filter((a) => a.art === art).length;
  dienst.antwort = async (adresse) => {
    const a = await baueAntwort(adresse, { modus: dienst.modus, verzoegerung: dienst.verzoegerung, auto: dienst.auto });
    const q = parameter(adresse);
    dienst.anfragen++;
    dienst.liste.push({
      art: a.art,
      modus: dienst.modus,
      bbox: q.BBOX || null,
      breite: Number(q.WIDTH) || null,
      hoehe: Number(q.HEIGHT) || null,
      stilGleich: 'stilGleich' in a ? a.stilGleich : null,
      abgebrochen: !!a.abbrechen,
    });
    return a;
  };
  // Im Browser: alle Anfragen an wms_nw_ndom abfangen und beantworten.
  dienst.anbinden = async (seite) => {
    await seite.route(MUSTER, async (route) => {
      let a;
      try {
        a = await dienst.antwort(route.request().url());
      } catch (fehler) {
        // Ein Fehler im Nachbau selbst: merken (der Browser-Test sieht ihn in
        // dienst.fehler) und die Anfrage abbrechen, damit die Seite nicht
        // auf eine Antwort wartet, die nie kommt.
        dienst.fehler.push(String((fehler && fehler.message) || fehler));
        a = { abbrechen: true, warten: 0 };
      }
      if (a.warten) await new Promise((weiter) => setTimeout(weiter, a.warten));
      await dienst.schranke.offen();
      try {
        if (a.abbrechen) await route.abort();
        else await route.fulfill({ status: a.status, contentType: a.contentType, headers: a.headers, body: a.body });
      } catch (e) {
        // Seite schon zu oder Anfrage inzwischen abgebrochen – nichts zu tun.
      }
    });
  };
  // In Node: wie fetch. Bricht der Nachbau ab, kommt derselbe Fehler wie im
  // Browser („Failed to fetch“); ein Abbruch über signal (Zeitgrenze von
  // hoehen.js) beendet auch das Warten.
  dienst.holen = async (adresse, init = {}) => {
    const a = await dienst.antwort(adresse);
    if (a.warten) await warte(a.warten, init.signal);
    if (a.abbrechen) throw new TypeError('Failed to fetch');
    return new Response(a.body, { status: a.status, headers: { 'content-type': a.contentType, ...a.headers } });
  };
  return dienst;
}

// Warten – oder abbrechen, sobald signal es verlangt.
function warte(ms, signal) {
  return new Promise((weiter, abbruch) => {
    if (signal && signal.aborted) return abbruch(new DOMException('Abgebrochen', 'AbortError'));
    const uhr = setTimeout(weiter, ms);
    if (signal) signal.addEventListener('abort', () => { clearTimeout(uhr); abbruch(new DOMException('Abgebrochen', 'AbortError')); }, { once: true });
  });
}

// -------------------------------------------------------------------------
// Das Kataster zur Szene (nachgestellte WFS-Antwort)
// -------------------------------------------------------------------------
// Ein Gebäude als Eintrag der WFS-Antwort – genau wie gebaeudeGml in
// tests/zeichnen.test.cjs: ein Rechteck von (x0, y0) bis (x1, y1) in
// örtlichen Metern, dazu die Felder des Katasters (Kennung, Stand, Art,
// Funktion).
const gebaeudeGml = (felder, x0, y0, x1, y1) =>
  '<wfs:member><ave:GebaeudeBauwerk>' + felder + '<ave:geometrie><gml:Polygon><gml:exterior><gml:LinearRing><gml:posList>' +
  `${OST0 + x0} ${NORD0 + y0} ${OST0 + x1} ${NORD0 + y0} ${OST0 + x1} ${NORD0 + y1} ${OST0 + x0} ${NORD0 + y1} ${OST0 + x0} ${NORD0 + y0}` +
  '</gml:posList></gml:LinearRing></gml:exterior></gml:Polygon></ave:geometrie></ave:GebaeudeBauwerk></wfs:member>';

// Die Antwort des Katasters für den Garten der Szene: das Wohnhaus (so, wie
// es im Höhenbild steht) – mit garage: true dazu die neue Garage (siehe
// GARAGE), die im Höhenmodell noch fehlt.
function katasterGml({ garage = false } = {}) {
  const h = SZENE.haus;
  return (
    '<?xml version="1.0"?><wfs:FeatureCollection xmlns:wfs="http://www.opengis.net/wfs/2.0" xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:ave="urn:ave">' +
    gebaeudeGml('<ave:oid>DENWTEST0000HAUS</ave:oid><ave:aktualit>2024-10-15Z</ave:aktualit><ave:gebnutzbez>Gebäude</ave:gebnutzbez><ave:funktion>Wohngebäude</ave:funktion>', h.x0, h.y0, h.x0 + h.breite, h.y0 + h.tiefe) +
    (garage ? gebaeudeGml('<ave:oid>DENWTEST0000GARAGE</ave:oid><ave:aktualit>2024-10-15Z</ave:aktualit><ave:gebnutzbez>Gebäude</ave:gebnutzbez><ave:funktion>Gebäude zum Parken</ave:funktion>', GARAGE.x0, GARAGE.y0, GARAGE.x1, GARAGE.y1) : '') +
    '</wfs:FeatureCollection>'
  );
}

// -------------------------------------------------------------------------
// Wo ein Teil der Szene steht (örtliche Meter): die Mitte eines Baums,
// eines Häuschens oder Gebäudes, bei der Hecke die Mitte ihrer Linie. Dort
// liegt auch sein Vorschlag (höchstens 0,5 m daneben, so prüft es der
// Selbsttest). Achtung: Die Mitte des Grenzbaums liegt 0,6 m jenseits der
// Nordgrenze, die des Nachbarbaums 4 m jenseits der Südgrenze.
// teil: ein Name aus SZENE, "garage" oder "auto" (die Mitte des Autos, das
// nur mit { auto: true } im Höhenmodell steht).
// -------------------------------------------------------------------------
function wo(teil) {
  if (teil === 'garage') return [(GARAGE.x0 + GARAGE.x1) / 2, (GARAGE.y0 + GARAGE.y1) / 2];
  if (teil === 'auto') return [AUTO.x, AUTO.y];
  const t = SZENE[teil];
  if (!t) throw new Error(`hoehen-nachbau: Die Szene hat keinen Teil „${teil}“.`);
  if (teil === 'haus') return [t.x0 + t.breite / 2, t.y0 + t.tiefe / 2];
  if (teil === 'hecke') return [t.x, (t.y0 + t.y1) / 2];
  return [t.x, t.y];
}

// -------------------------------------------------------------------------
// Was aus der Szene werden muss
// -------------------------------------------------------------------------
// Die offenen Vorschläge, die erkennung.js und vorschlaege.js aus dieser
// Szene machen – in der Reihenfolge ihrer Nummern (rang). Der Selbsttest
// (tests/hoehen-nachbau.test.mjs) rechnet sie in Node nach; der
// Browser-Test nimmt Nummern und Texte von hier, statt sie selbst
// aufzuschreiben. Je Vorschlag:
//   rang, runde   Nummer auf der Karte und Runde (1: die sicheren, mit
//                 „Alle n übernehmen“; 2: „Weitere, etwas unsicherer“)
//   teil          welcher Teil der Szene es ist (Lage: wo(teil))
//   quelle, typ, merkmale, hoehe   wie im Vorschlag (hoehe in m)
//   titel, begruendung, stand      die Texte der Prüf-Karte
// Was das Höhenmodell zeigt, ist nicht ganz die Form: Spitzes und Schmales
// wird weich und niedriger. Der Kegel (6 m) zeigt sich gut 4,5 m hoch, die
// Hecke (1,8 m hoch, 1,2 m breit, 18 m lang) gut 1,3 m hoch, gut 1,3 m
// breit und 17,5 m lang (ihre weichen Enden werden weiterverfolgt), das
// Häuschen (2,4 m) gut 2,3 m hoch. (Das ist Absicht – so prüfen es auch die
// künstlichen Gärten in tests/erkennung.test.mjs: Gemeldet wird, was das
// Höhenmodell zeigt.) Unter 3 m nennt ein Vorschlag die Obergrenze seiner
// 0,1-m-Stufe (erkennung.js, hoeheGerundet): Die Hecke in der Stufe 1,30 bis
// 1,39 m heißt „etwa 1,4 m“, das Häuschen in der Stufe 2,30 bis 2,39 m
// „etwa 2,4 m“. Maße in der Begründung sind auf 0,5 m gerundet –
// nur die Breite der Hecke steht auf Zehntel genau (wie beim Bearbeiten).
// Der Nachbarbaum (Stamm 4 m jenseits der Südgrenze) kommt in Runde 2: Seine
// Krone ragt gut 4 m² herein, und solche Nachbarbäume werden vorgeschlagen
// (Frage F1, geändert nach der Probe an einem echten Garten) –
// mit dem Merkmal „nachbar“ und dem Text „… ragt vom Nachbarn herein.“, als
// eigener Typ „nachbarbaum“ (B7): Titel „Nachbarbaum, etwa 9 m hoch“. Der
// Grenzbaum (Stamm 0,6 m jenseits der Nordgrenze) bleibt ein Baum – mit
// „… vielleicht ein Nachbarbaum.“
const JUNI = 'Stand Juni 2024';
const GEFAELLT = ' Inzwischen gefällt? Dann „Gibt es nicht“.';
const ERWARTET = {
  // „Automatisch erfassen“ im leeren Garten (Betriebsart „fein“): Das Haus
  // aus dem Kataster ist dann schon ein Objekt des Plans.
  fein: [
    { rang: 1, runde: 1, teil: 'kuppelBaum', quelle: 'hoehenmodell', typ: 'baum', merkmale: [], hoehe: 8, titel: 'Baum, etwa 8 m hoch', begruendung: 'Krone rund 6,5 m breit.' + GEFAELLT, stand: JUNI },
    { rang: 2, runde: 1, teil: 'hecke', quelle: 'hoehenmodell', typ: 'hecke', merkmale: ['innen'], hoehe: 1.4, titel: 'Hecke, etwa 1,4 m hoch', begruendung: 'Rund 17,5 m lang und 1,3 m breit, an der Grenze auf deiner Seite. Auch Sichtschutz oder Mauer möglich.', stand: JUNI },
    { rang: 3, runde: 1, teil: 'kegelBaum', quelle: 'hoehenmodell', typ: 'baum', merkmale: [], hoehe: 4.5, titel: 'Baum, etwa 4,5 m hoch', begruendung: 'Krone rund 4 m breit.' + GEFAELLT, stand: JUNI },
    { rang: 4, runde: 2, teil: 'grenzbaum', quelle: 'hoehenmodell', typ: 'baum', merkmale: ['nachbar', 'an-grenze'], hoehe: 8, titel: 'Baum, etwa 8 m hoch', begruendung: 'Krone rund 5,5 m breit, steht auf der Grenze – vielleicht ein Nachbarbaum.', stand: JUNI },
    { rang: 5, runde: 2, teil: 'nachbarbaum', quelle: 'hoehenmodell', typ: 'nachbarbaum', merkmale: ['nachbar'], hoehe: 9, titel: 'Nachbarbaum, etwa 9 m hoch', begruendung: 'Krone rund 9,5 m breit, ragt vom Nachbarn herein.', stand: JUNI },
    { rang: 6, runde: 2, teil: 'haeuschen', quelle: 'hoehenmodell', typ: 'gartenhaus', merkmale: [], hoehe: 2.4, titel: 'Gartenhaus, etwa 2,4 m hoch', begruendung: 'Etwa 3 × 2,5 m, nicht im Kataster. Auch Carport oder Wintergarten möglich.', stand: JUNI },
  ],
  // Dasselbe im Rückfall (Betriebsart „nur-standard“): Höhen als Spannen,
  // die Sicherheit etwas geringer – der Kegel-Baum rückt in Runde 2.
  grob: [
    { rang: 1, runde: 1, teil: 'kuppelBaum', quelle: 'hoehenmodell', typ: 'baum', merkmale: [], hoehe: 7.5, titel: 'Baum, 5 bis 10 m hoch', begruendung: 'Krone rund 7 m breit.' + GEFAELLT, stand: JUNI },
    { rang: 2, runde: 1, teil: 'hecke', quelle: 'hoehenmodell', typ: 'hecke', merkmale: ['innen'], hoehe: 1.25, titel: 'Hecke, 1 bis 1,5 m hoch', begruendung: 'Rund 16,5 m lang und 0,8 m breit, an der Grenze auf deiner Seite. Auch Sichtschutz oder Mauer möglich.', stand: JUNI },
    { rang: 3, runde: 2, teil: 'grenzbaum', quelle: 'hoehenmodell', typ: 'baum', merkmale: ['nachbar', 'an-grenze'], hoehe: 7.5, titel: 'Baum, 5 bis 10 m hoch', begruendung: 'Krone rund 5,5 m breit, steht auf der Grenze – vielleicht ein Nachbarbaum.', stand: JUNI },
    { rang: 4, runde: 2, teil: 'nachbarbaum', quelle: 'hoehenmodell', typ: 'nachbarbaum', merkmale: ['nachbar'], hoehe: 7.5, titel: 'Nachbarbaum, 5 bis 10 m hoch', begruendung: 'Krone rund 10 m breit, ragt vom Nachbarn herein.', stand: JUNI },
    { rang: 5, runde: 2, teil: 'kegelBaum', quelle: 'hoehenmodell', typ: 'baum', merkmale: [], hoehe: 4, titel: 'Baum, 3 bis 5 m hoch', begruendung: 'Krone rund 4 m breit.' + GEFAELLT, stand: JUNI },
    { rang: 6, runde: 2, teil: 'haeuschen', quelle: 'hoehenmodell', typ: 'gartenhaus', merkmale: [], hoehe: 2.25, titel: 'Gartenhaus, 1,5 bis 3 m hoch', begruendung: 'Etwa 3 × 2,5 m, nicht im Kataster. Auch Carport oder Wintergarten möglich.', stand: JUNI },
  ],
  // „Automatisch ergänzen“ (Betriebsart „fein“, Kataster mit Garage) in
  // einem Garten, in dem das Haus schon liegt und noch nichts beantwortet
  // ist: zuerst die Garage aus dem Kataster, dann die Funde wie oben.
  ergaenzen: [
    { rang: 1, runde: 1, teil: 'garage', quelle: 'kataster', typ: 'garage', merkmale: [], hoehe: null, titel: 'Garage laut Kataster', begruendung: 'Steht so im Kataster, fehlt aber noch im Plan.', stand: 'Stand Okt. 2024' },
    { rang: 2, runde: 1, teil: 'kuppelBaum', quelle: 'hoehenmodell', typ: 'baum', merkmale: [], hoehe: 8, titel: 'Baum, etwa 8 m hoch', begruendung: 'Krone rund 6,5 m breit.' + GEFAELLT, stand: JUNI },
    { rang: 3, runde: 1, teil: 'hecke', quelle: 'hoehenmodell', typ: 'hecke', merkmale: ['innen'], hoehe: 1.4, titel: 'Hecke, etwa 1,4 m hoch', begruendung: 'Rund 17,5 m lang und 1,3 m breit, an der Grenze auf deiner Seite. Auch Sichtschutz oder Mauer möglich.', stand: JUNI },
    { rang: 4, runde: 1, teil: 'kegelBaum', quelle: 'hoehenmodell', typ: 'baum', merkmale: [], hoehe: 4.5, titel: 'Baum, etwa 4,5 m hoch', begruendung: 'Krone rund 4 m breit.' + GEFAELLT, stand: JUNI },
    { rang: 5, runde: 2, teil: 'grenzbaum', quelle: 'hoehenmodell', typ: 'baum', merkmale: ['nachbar', 'an-grenze'], hoehe: 8, titel: 'Baum, etwa 8 m hoch', begruendung: 'Krone rund 5,5 m breit, steht auf der Grenze – vielleicht ein Nachbarbaum.', stand: JUNI },
    { rang: 6, runde: 2, teil: 'nachbarbaum', quelle: 'hoehenmodell', typ: 'nachbarbaum', merkmale: ['nachbar'], hoehe: 9, titel: 'Nachbarbaum, etwa 9 m hoch', begruendung: 'Krone rund 9,5 m breit, ragt vom Nachbarn herein.', stand: JUNI },
    { rang: 7, runde: 2, teil: 'haeuschen', quelle: 'hoehenmodell', typ: 'gartenhaus', merkmale: [], hoehe: 2.4, titel: 'Gartenhaus, etwa 2,4 m hoch', begruendung: 'Etwa 3 × 2,5 m, nicht im Kataster. Auch Carport oder Wintergarten möglich.', stand: JUNI },
  ],
};
// „Automatisch erfassen“ mit { auto: true } (das Auto steht nur im
// Höhenmodell auf dem Stellplatz, siehe AUTO): genau dieselben Vorschläge
// wie „fein“ – das Auto wird kein Vorschlag: Für einen Baum (ab 3 m) und
// ein Gartenhaus (ab 1,8 m) ist es zu niedrig, und eine Hecke sieht die
// Erkennung darin nicht (der Selbsttest rechnet es nach). Im Höhenbild ist
// es gut 1,2 m hoch (weichgezeichnet). Gebraucht wird es für den Zauberstab
// (Browser-Test „zauberstab-bedienung“): Was dort nur im Höhenmodell steht,
// darf den Stellplatz nicht zerteilen (Bauplan Schritt 4, 1.2/1).
ERWARTET.auto = ERWARTET.fein;

// Szene und Erwartung sind fest: Kein Test soll sie aus Versehen für die
// anderen verändern (eingefroren – ein Schreibversuch wirft einen Fehler).
const einfrieren = (x) => {
  if (x && typeof x === 'object') { Object.values(x).forEach(einfrieren); Object.freeze(x); }
  return x;
};
[SZENE, GARAGE, AUTO, STAND, ERWARTET, GRUNDSTUECK_RING].forEach(einfrieren);

module.exports = {
  DIENST, MUSTER, EBENE_HOEHEN, EBENE_INFO, OST0, NORD0, BREITE, TIEFE, GRUNDSTUECK_RING, ZELLE, STAND,
  VERZOEGERUNG_MS, MAX_BILDPUNKTE, BETRIEBSARTEN, ARTEN, SZENE, GARAGE, AUTO, WEICH_M, ERWARTET,
  hoehenNachbau, baueAntwort, szeneHoehen, gebaeudeGml, katasterGml, wo,
};
