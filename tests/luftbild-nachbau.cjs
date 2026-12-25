// =========================================================================
// Nachgebauter Luftbild-Dienst (WMS „wms_nw_dop“) für die Browser-Tests
// -------------------------------------------------------------------------
// Für „Rasen und Wege“ (Schritt 4, Teil B) und den Zauberstab holt Grünriss
// beim Luftbild-Dienst des Landes (src/analysebild.js):
//   - das Farbbild      GetMap auf „nw_dop_rgb“ – PNG, EPSG:25832
//   - das Infrarotbild  GetMap auf „nw_dop_cir“ – derselbe Ausschnitt
//   - das Flugdatum     GetFeatureInfo auf „nw_dop_utm_info“, je
//                       Luftbild-Kachel (1 km × 1 km)
// Dieser Nachbau beantwortet genau diese Anfragen – ohne Netz, nach dem
// Vorbild von tests/hoehen-nachbau.cjs. Die Bilder zeigt er von einer
// erfundenen Szene: dem Grundstück des Browser-Tests „zeichnen“ (40 m ×
// 30 m bei Ost 451000 / Nord 5744500) mit genau der Szene des
// Höhen-Nachbaus (Haus, Bäume, Hecke, Häuschen – SZENE in
// hoehen-nachbau.cjs) und dem Boden aus dem Fall „testgarten“ des
// Generators tests/luftbild-kuenstlich.mjs (Terrasse, Weg aus demselben
// Pflaster, Stellplatz, Pool, Kies, Erde-Beet, sonst Rasen – siehe BODEN).
// Gezeichnet wird mit dem Generator: Jede Anfrage sieht dieselbe Szene
// (Rauschen am festen 0,15-m-Gitter), das Infrarotbild ist bitgleich zum
// Farbbild (Grün = Rot, Blau = Grün) – wie beim echten Dienst.
//
// Was analysebild.js → flaechen.js → flaechenvorschlaege.js aus dieser
// Szene machen, steht unten in ERWARTET; der Selbsttest
// tests/luftbild-nachbau.test.mjs rechnet es in Node (ohne Browser) nach.
//
// Benutzung im Browser-Test (Playwright):
//   const { luftbildNachbau, ERWARTET } = require('./luftbild-nachbau.cjs');
//   const dienst = luftbildNachbau();        // Betriebsart „sommer“
//   await dienst.anbinden(page);             // NACH der allgemeinen Regel
//                                            // für www.wms.nrw.de (die
//                                            // Kartenkacheln): Bei Playwright
//                                            // gilt die zuletzt angelegte
//                                            // passende Regel – was der
//                                            // Nachbau nicht kennt, reicht
//                                            // er an sie weiter
//                                            // (route.fallback()).
//   dienst.modus = 'winter';                 // jederzeit umstellbar
//   dienst.garage = true;                    // die neue Garage auch im Bild
//                                            // (passend zu katasterGml({
//                                            // garage: true }) des
//                                            // Höhen-Nachbaus)
//   dienst.streifen = true;                  // dazu ein Pflanzstreifen aus
//                                            // kahler Erde (STREIFEN)
//   dienst.anfragen, dienst.zahl('farbe'), dienst.liste, dienst.fehler
//
// Betriebsarten (dienst.modus):
//   sommer      der Normalfall: Bildflugdatum 18.06.2025
//   winter      Winterflug (05.03.2026 – wie im Test „zeichnen“): schwaches
//               Grün, kahle Bäume, lange Schatten
//   ohne-datum  wie sommer, aber die Auskunft nennt kein Flugdatum
//   gemischt    zwei Flüge: Kachel 450_5744 (der westliche Rand des
//               Ausschnitts) im Winter, 451_5744 (das Grundstück) im Sommer
//               – das Grundstück liegt ganz im Sommerflug: Seit der Prüfung
//               ist das „einheitlich“, die Rasen kommen in Runde 1 (nur der
//               Rand liegt im anderen Flug)
//   ohne-cir    das Infrarotbild kommt nicht: Status 200 mit Fehlermeldung
//   versatz     das Infrarotbild liegt 0,1 m weiter östlich – es deckt sich
//               nicht mit dem Farbbild
//   fehler      das Farbbild: Status 500 (der Rest wie sommer)
//   aus         jede Anfrage, die der Nachbau beantwortet, bricht ab (so
//               sieht im Browser auch ein gesperrter Dienst aus); die
//               Kartenkacheln gehen weiter an die Regel des Tests
//   langsam     wie sommer, aber jede Antwort erst nach 3 Sekunden
//
// Nur Node, kein Browser: Die Antworten baut baueAntwort(adresse, { modus,
// garage, streifen }) – ohne Playwright aufrufbar (so prüft es der
// Selbsttest). Der Generator und der PNG-Schreiber sind ES-Module; sie
// werden beim ersten Gebrauch nachgeladen (import()), darum sind die
// Funktionen „async“.
// =========================================================================
'use strict';
const path = require('path');
const { pathToFileURL } = require('url');
const HN = require('./hoehen-nachbau.cjs');
const { neueSchranke } = require('./geduld.cjs');

// -------------------------------------------------------------------------
// Der Dienst und das Grundstück
// -------------------------------------------------------------------------
// Die Adresse des Dienstes – dieselbe wie DOP_INFO_URL in main.js (dort
// fragt die Luftbild-Zeile nach dem Flugdatum).
const DIENST = 'https://www.wms.nrw.de/geobasis/wms_nw_dop';
// So hängt sich der Nachbau ein (Playwright: „**“ = beliebige Zeichen, also
// auch alles hinter dem „?“). Das Archiv (wms_nw_hist_dop) und das
// Höhenmodell (wms_nw_ndom) trifft das nicht.
const MUSTER = '**/www.wms.nrw.de/geobasis/wms_nw_dop**';
// Die drei Ebenen (wie in src/analysebild.js).
const EBENE_FARBE = 'nw_dop_rgb';
const EBENE_INFRAROT = 'nw_dop_cir';
const EBENE_INFO = 'nw_dop_utm_info';

// Das Grundstück und die Szene des Höhen-Nachbaus (örtliche Meter: x nach
// Osten ab OST0, y nach Norden ab NORD0).
const { OST0, NORD0, BREITE, TIEFE, GRUNDSTUECK_RING, SZENE, GARAGE } = HN;

// Der Boden – genau der des Falls „testgarten“ im Generator (der
// Selbsttest vergleicht beide): je Stück ein Rechteck [x0, y0, x1, y1] in
// örtlichen Metern, der Stoff und was daraus werden soll (typ; null = nicht
// vorzuschlagen). Alles andere ist Rasen. Der Kies ist eine 3 × 4 m große
// Fläche – kein Weg, sondern eine Terrasse aus Kies.
const BODEN = {
  terrasse: { rechteck: [6, 14, 13, 17], stoff: 'pflaster', typ: 'terrasse' },
  weg: { rechteck: [13, 14.6, 30, 15.6], stoff: 'pflaster', typ: 'weg' },
  stellplatz: { rechteck: [0, 2, 5, 12], stoff: 'asphalt', typ: 'stellplatz' },
  pool: { rechteck: [30, 24, 34, 28], stoff: 'pool', typ: 'pool' },
  kies: { rechteck: [34, 2, 37, 6], stoff: 'kies', typ: 'terrasse' },
  beet: { rechteck: [2, 27, 8, 29.5], stoff: 'erde', typ: null },
};

// Nur mit { streifen: true } (C12, Einbau): ein Pflanzstreifen aus kahler
// Beet-Erde – für die Prüfungen zu „Was schon eingezeichnet ist, wird nicht
// noch einmal erkannt“ (bekanntAusPlan in flaechenvorschlaege.js). Der
// Boden oben hat kein solches Beet: Das Erde-Beet ist braun gefärbt, das
// erkennt flaechen.js als Erde. Kahle, graubraune Beet-Erde dagegen sieht im
// Winterbild aus wie Pflaster. Örtliche Meter, dieselben Zahlen wie STREIFEN
// im Generator (der Selbsttest vergleicht beide):
//   ring   der Umriss: ein L, 1,5 m breit – östlich am Stellplatz (er stößt
//          an dessen Asphalt) und an der Südgrenze entlang. So zeichnet ihn
//          die Nutzerin im Test als Beet.
//   gruen  an seinem Ostende Bodendecker, grün wie Rasen, die an den Rasen
//          stoßen: ein Rechteck [x0, y0, x1, y1]
// Wer das Beet nicht kennt, macht im Winterbild den Stellplatz 15 m² zu
// groß, findet im Streifen einen „Weg“ und lässt den Rasen 4,5 m²
// hineinreichen (gemessen in tests/rasenwege.test.mjs). Gedacht für
// „winter“ (im Sommer wäre das Beet bepflanzt). ERWARTET gilt ohne den
// Streifen, und imTeil kennt ihn nicht.
const STREIFEN = {
  ring: [[5, 0], [20, 0], [20, 1.5], [6.5, 1.5], [6.5, 12], [5, 12], [5, 0]],
  gruen: [17, 0, 20, 1.5],
};

// Die Flugdaten (wie der Dienst sie nennt: „TT.MM.JJJJ“; hier als
// „JJJJ-MM-TT“).
const FLUG = { sommer: '2025-06-18', winter: '2026-03-05' };
// Die beiden Luftbild-Kacheln, die der Ausschnitt der App berührt: Der Rand
// von 15 m reicht im Westen über Ost 451000 hinaus.
const KACHEL_WEST = '450_5744', KACHEL_OST = '451_5744';

// So lange wartet die Betriebsart „langsam“ mit jeder Antwort – kürzer als
// die Zeitgrenze für das Flugdatum in analysebild.js (5 s), sonst käme es
// im Browser-Test nie an.
const VERZOEGERUNG_MS = 3000;
// So groß darf ein Bild je Seite höchstens sein (wie beim Höhen-Dienst).
const MAX_BILDPUNKTE = 5000;
// So viele Bildpunkte zu 0,15 m zeichnet der Nachbau höchstens für eine
// Anfrage (gut 150 m × 150 m – die App fragt höchstens 400.000). Mehr
// dauerte zu lange; darüber antwortet er mit einer Fehlermeldung.
const MAX_GITTER = 1000000;

const BETRIEBSARTEN = ['sommer', 'winter', 'ohne-datum', 'gemischt', 'ohne-cir', 'versatz', 'fehler', 'aus', 'langsam'];

// Die Arten von Anfragen, die der Nachbau zählt:
//   farbe      GetMap auf nw_dop_rgb, EPSG:25832, PNG (das Farbbild)
//   infrarot   GetMap auf nw_dop_cir, EPSG:25832, PNG (das Infrarotbild)
//   flugdatum  GetFeatureInfo auf nw_dop_utm_info
//   weiter     alles andere (die Kartenkacheln in EPSG:3857 als JPEG,
//              GetCapabilities …) – das beantwortet der Nachbau nicht: im
//              Browser geht es an die vorher angelegte Regel des Tests
//              weiter, in Node bricht es ab
const ARTEN = ['farbe', 'infrarot', 'flugdatum', 'weiter'];

// Bildpunkt des festen Gitters (wie in analysebild.js): 15 cm.
const BILDPUNKT_MM = 150;

// -------------------------------------------------------------------------
// Die Bausteine nachladen (ES-Module)
// -------------------------------------------------------------------------
let bausteinVersprechen = null;
function bausteine() {
  if (!bausteinVersprechen) {
    const laden = (datei) => import(pathToFileURL(path.join(__dirname, datei)).href);
    bausteinVersprechen = Promise.all([laden('./luftbild-kuenstlich.mjs'), laden('./png-schreiben.mjs')]).then(([L, P]) => ({ L, P }));
  }
  return bausteinVersprechen;
}

// Die Szene einer Betriebsart: welche Abwandlung des Falls „testgarten“
// gezeichnet wird. Was sich nur in den Antworten unterscheidet (ohne Datum,
// ohne Infrarot, Fehler, aus, langsam), zeichnet die Sommerszene.
function zeichnungVon(modus) {
  if (modus === 'winter') return 'winter';
  if (modus === 'gemischt') return 'gemischt';
  if (modus === 'versatz') return 'versatz';
  return 'sommer';
}
// extra: { garage, streifen } – was dazukommt (siehe luftbildNachbau).
function abwandlungVon(zeichnung, { garage, streifen }) {
  const ab = { garage: !!garage, streifen: !!streifen };
  if (zeichnung === 'winter') ab.flug = { datum: FLUG.winter };
  if (zeichnung === 'gemischt') ab.flug = { datum: FLUG.sommer, kacheln: { [KACHEL_WEST]: FLUG.winter, [KACHEL_OST]: FLUG.sommer } };
  if (zeichnung === 'versatz') ab.infrarot = { versatz: [0.1, 0] };
  return ab;
}

// Die Zeichnungen der letzten Anfragen (Farb- und Infrarotbild kommen
// gleichzeitig mit demselben Rahmen – gezeichnet wird nur einmal; eine
// Zeichnung für den Ausschnitt der App kostet gut 0,35 s). Höchstens
// ZEICHNUNGEN_MAX, die ältesten fallen heraus – je Zeichnung des
// App-Ausschnitts gut 2 MB (Farb- und Infrarotbild samt PNG). 12 reichen für
// alle Betriebsarten und die kleinen Ausschnitte des Selbsttests.
const ZEICHNUNGEN_MAX = 12;
const zeichnungen = new Map();
async function zeichnungFuer(modus, extra, k) {
  const { L } = await bausteine();
  const z = zeichnungVon(modus);
  const schluessel = `${z}|${extra.garage ? 1 : 0}|${extra.streifen ? 1 : 0}|${k.west},${k.sued},${k.ost},${k.nord}`;
  if (!zeichnungen.has(schluessel)) {
    const sz = L.szene('testgarten', abwandlungVon(z, extra));
    zeichnungen.set(schluessel, L.bilder(sz, { k }));
    while (zeichnungen.size > ZEICHNUNGEN_MAX) zeichnungen.delete(zeichnungen.keys().next().value);
  }
  return zeichnungen.get(schluessel);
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
const klein = (t) => String(t || '').toLowerCase();
const bezugssystem = (q) => (q.SRS || q.CRS || '').toUpperCase();

// Welche Art Anfrage ist das? (siehe ARTEN)
function artVon(q) {
  const anfrage = klein(q.REQUEST);
  if (anfrage === 'getmap') {
    const ebene = klein(q.LAYERS);
    if ((ebene === EBENE_FARBE || ebene === EBENE_INFRAROT) && bezugssystem(q) === 'EPSG:25832' && klein(q.FORMAT) === 'image/png') {
      return ebene === EBENE_FARBE ? 'farbe' : 'infrarot';
    }
    return 'weiter';
  }
  if (anfrage === 'getfeatureinfo' && klein(q.QUERY_LAYERS || q.LAYERS) === EBENE_INFO) return 'flugdatum';
  return 'weiter';
}

// Eine Fehlermeldung, wie der Kartendienst (MapServer) sie schickt: XML mit
// Status 200 – kein Bild. (analysebild.js erkennt das am Inhaltstyp.)
const KOPF = { 'access-control-allow-origin': '*' };
function fehlerXml(art, code, text) {
  const body =
    '<?xml version=\'1.0\' encoding="UTF-8" standalone="no" ?>\n' +
    '<ServiceExceptionReport version="1.1.1">\n' +
    `<ServiceException${code ? ` code="${code}"` : ''}>\n${text}\n</ServiceException>\n` +
    '</ServiceExceptionReport>\n';
  return { art, status: 200, contentType: 'application/vnd.ogc.se_xml; charset=UTF-8', headers: { ...KOPF }, body };
}

// Ausschnitt und Bildgröße einer Anfrage lesen. Rückgabe: { rahmen, breite,
// hoehe } – oder { fehler } mit Code und Text.
function leseAusschnitt(q) {
  if (bezugssystem(q) !== 'EPSG:25832') return { fehler: ['InvalidSRS', `msWMSLoadGetMapParams(): Unsupported SRS: ${q.SRS || q.CRS || ''}`] };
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

// Das feste 0,15-m-Gitter um einen Ausschnitt – seine Ränder in ganzen
// 15-cm-Schritten (k), nach außen gerundet. Gerechnet über ganze
// Millimeter (so genau steht die BBOX in der Anfrage), ohne Rundungsreste.
const mm = (m) => Math.round(m * 1000);
function gitterUm({ west, sued, ost, nord }) {
  return {
    west: Math.floor(mm(west) / BILDPUNKT_MM),
    sued: Math.floor(mm(sued) / BILDPUNKT_MM),
    ost: Math.ceil(mm(ost) / BILDPUNKT_MM),
    nord: Math.ceil(mm(nord) / BILDPUNKT_MM),
  };
}

// Das Bild zu einem Ausschnitt (PNG, RGBA). Liegt der Ausschnitt genau auf
// dem Gitter und hat einen Bildpunkt je 0,15 m (so fragt analysebild.js),
// ist es genau das Bild des Generators. Sonst bekommt jeder Bildpunkt den
// Bildpunkt des Gitters unter seiner Mitte (wie ein WMS, das umrechnet).
// art: 'farbe' oder 'infrarot'; extra: { garage, streifen }. Rückgabe:
// { body } oder { fehler }.
async function bildFuer({ rahmen, breite, hoehe }, art, modus, extra) {
  const { P } = await bausteine();
  const k = gitterUm(rahmen);
  const Wg = k.ost - k.west, Hg = k.nord - k.sued;
  if (Wg * Hg > MAX_GITTER) return { fehler: [null, `Nachbau: Der Ausschnitt ist zu groß zum Zeichnen (${Wg} × ${Hg} Bildpunkte zu 0,15 m, höchstens ${MAX_GITTER}).`] };
  const b = await zeichnungFuer(modus, extra, k);
  const quelle = art === 'farbe' ? b.rgb : b.cir;
  if (!quelle) return { fehler: ['LayerNotDefined', `msWMSLoadGetMapParams(): Invalid layer(s) given in the LAYERS parameter: ${EBENE_INFRAROT}`] };
  const aufGitter =
    mm(rahmen.west) === k.west * BILDPUNKT_MM && mm(rahmen.sued) === k.sued * BILDPUNKT_MM &&
    mm(rahmen.ost) === k.ost * BILDPUNKT_MM && mm(rahmen.nord) === k.nord * BILDPUNKT_MM && breite === Wg && hoehe === Hg;
  if (aufGitter) return { body: art === 'farbe' ? b.pngFarbe : b.pngInfrarot };
  const rgba = new Uint8Array(breite * hoehe * 4);
  const mx = (rahmen.ost - rahmen.west) / breite, my = (rahmen.nord - rahmen.sued) / hoehe;
  const bp = BILDPUNKT_MM / 1000;
  for (let y = 0; y < hoehe; y++) {
    const n = rahmen.nord - (y + 0.5) * my;
    const j = Math.min(Hg - 1, Math.max(0, k.nord - 1 - Math.floor(n / bp)));
    for (let x = 0; x < breite; x++) {
      const o = rahmen.west + (x + 0.5) * mx;
      const i = Math.min(Wg - 1, Math.max(0, Math.floor(o / bp) - k.west));
      const von = 4 * (j * Wg + i), nach = 4 * (y * breite + x);
      for (let c = 0; c < 4; c++) rgba[nach + c] = quelle.rgba[von + c];
    }
  }
  return { body: P.schreibePng({ breite, hoehe, farbtyp: 6, punkte: rgba }) };
}

// Das Flugdatum einer Betriebsart an einem Punkt [ost, nord] (oder null).
function flugdatumBei(modus, punkt) {
  if (modus === 'ohne-datum') return null;
  if (modus === 'winter') return FLUG.winter;
  if (modus === 'gemischt') {
    const kachel = `${Math.floor(punkt[0] / 1000)}_${Math.floor(punkt[1] / 1000)}`;
    return kachel === KACHEL_WEST ? FLUG.winter : FLUG.sommer;
  }
  return FLUG.sommer;
}

// Die Auskunft über das Flugdatum – ein GML wie beim echten Dienst (wie
// LUFTBILD_INFO in tests/zeichnen.test.cjs, gebaut von infoAntwort im
// Generator), für die Kachel, in der der gefragte Punkt liegt. Der Punkt:
// Bildpunkt I, J (WMS 1.3.0; in 1.1.1 heißen sie X, Y) im Ausschnitt – ohne
// Angabe seine Mitte; ohne Ausschnitt die Mitte des Grundstücks.
async function flugdatumAntwort(q, modus) {
  const { L } = await bausteine();
  let punkt = [OST0 + BREITE / 2, NORD0 + TIEFE / 2];
  const a = leseAusschnitt({ ...q, WIDTH: q.WIDTH || '1', HEIGHT: q.HEIGHT || '1' });
  if (a.rahmen) {
    const { west, sued, ost, nord } = a.rahmen;
    const i = Number(q.I !== undefined ? q.I : q.X), j = Number(q.J !== undefined ? q.J : q.Y);
    const fx = Number.isFinite(i) ? (i + 0.5) / a.breite : 0.5, fy = Number.isFinite(j) ? (j + 0.5) / a.hoehe : 0.5;
    punkt = [west + fx * (ost - west), nord - fy * (nord - sued)];
  }
  const kachel = `${Math.floor(punkt[0] / 1000)}_${Math.floor(punkt[1] / 1000)}`;
  return { status: 200, contentType: 'application/vnd.ogc.gml; charset=UTF-8', headers: { ...KOPF }, body: L.infoAntwort(flugdatumBei(modus, punkt), kachel) };
}

// Die Antwort auf eine Anfrage – reines Rechnen, ohne Browser.
// adresse: die vollständige Adresse; modus: eine der BETRIEBSARTEN; garage:
// die neue Garage im Bild (wie katasterGml({ garage: true })); streifen: der
// Pflanzstreifen aus kahler Erde (STREIFEN). Rückgabe:
//   { art, weiter: true }                               nicht für den Nachbau
//   { art, abbrechen: true, warten }                    die Anfrage bricht ab
//   { art, status, contentType, headers, body, warten } eine Antwort
// art: siehe ARTEN; warten: so viele Millisekunden vor der Antwort (0 oder
// verzoegerung); body: Buffer (Bild) oder Text (XML, GML).
async function baueAntwort(adresse, { modus = 'sommer', garage = false, streifen = false, verzoegerung = VERZOEGERUNG_MS } = {}) {
  if (!BETRIEBSARTEN.includes(modus)) throw new Error(`luftbild-nachbau: unbekannte Betriebsart „${modus}“ (möglich: ${BETRIEBSARTEN.join(', ')}).`);
  const q = parameter(adresse);
  const art = artVon(q);
  if (art === 'weiter') return { art, weiter: true, warten: 0 };
  if (modus === 'aus') return { art, abbrechen: true, warten: 0 };
  const warten = modus === 'langsam' ? verzoegerung : 0;
  const mit = (antwort) => ({ art, ...antwort, warten });

  if (art === 'flugdatum') return mit(await flugdatumAntwort(q, modus));
  // GetMap: Farb- oder Infrarotbild
  if (art === 'farbe' && modus === 'fehler') return mit({ status: 500, contentType: 'text/plain; charset=UTF-8', headers: { ...KOPF }, body: 'Internal Server Error' });
  if (art === 'infrarot' && modus === 'ohne-cir') return mit(fehlerXml(art, 'LayerNotDefined', `msWMSLoadGetMapParams(): Invalid layer(s) given in the LAYERS parameter: ${EBENE_INFRAROT}`));
  const ausschnitt = leseAusschnitt(q);
  if (ausschnitt.fehler) return mit(fehlerXml(art, ...ausschnitt.fehler));
  const bild = await bildFuer(ausschnitt, art, modus, { garage, streifen });
  if (bild.fehler) return mit(fehlerXml(art, ...bild.fehler));
  return mit({ status: 200, contentType: 'image/png', headers: { ...KOPF }, body: bild.body });
}

// -------------------------------------------------------------------------
// Der Nachbau als Dienst: zählen, im Browser einhängen, in Node als fetch
// -------------------------------------------------------------------------
// optionen: { modus, garage, streifen } (Standard „sommer“, ohne Garage,
// ohne Pflanzstreifen). Rückgabe: das Objekt „dienst“:
//   modus, garage, streifen  jederzeit umstellbar
//   verzoegerung   Millisekunden für „langsam“ (Standard 3000)
//   schranke       hält im Browser alle Antworten zurück, bis der Test sie
//                  freigibt: schranke.zu() … schranke.auf() (geduld.cjs)
//   anfragen       Zahl aller Anfragen, die beim Nachbau ankamen (auch die
//                  weitergereichten)
//   liste          je Anfrage { art, modus, ebene, bbox, breite, hoehe,
//                  abgebrochen, weiter }
//   zahl(art)      Zahl der Anfragen einer Art (siehe ARTEN)
//   fehler         Fehler im Nachbau selbst, die im Browser auftraten –
//                  sollte leer bleiben; die Anfrage bricht dann ab
//   antwort(adr)   die Antwort auf eine Adresse (zählt mit)
//   anbinden(page) hängt den Nachbau in eine Playwright-Seite ein (oder
//                  einen BrowserContext)
//   holen          ein Ersatz für fetch (für Node, z. B. ladeAnalysebild(…,
//                  { holen: dienst.holen })) – mit Abbruch über signal;
//                  was der Nachbau nicht kennt („weiter“), bricht ab wie
//                  eine gesperrte Anfrage („Failed to fetch“)
function luftbildNachbau(optionen = {}) {
  const dienst = {
    modus: optionen.modus || 'sommer',
    garage: !!optionen.garage,
    streifen: !!optionen.streifen,
    verzoegerung: VERZOEGERUNG_MS,
    schranke: neueSchranke(),
    anfragen: 0,
    liste: [],
    fehler: [],
  };
  if (!BETRIEBSARTEN.includes(dienst.modus)) throw new Error(`luftbild-nachbau: unbekannte Betriebsart „${dienst.modus}“ (möglich: ${BETRIEBSARTEN.join(', ')}).`);
  dienst.zahl = (art) => dienst.liste.filter((a) => a.art === art).length;
  dienst.antwort = async (adresse) => {
    const a = await baueAntwort(adresse, { modus: dienst.modus, garage: dienst.garage, streifen: dienst.streifen, verzoegerung: dienst.verzoegerung });
    const q = parameter(adresse);
    dienst.anfragen++;
    dienst.liste.push({
      art: a.art,
      modus: dienst.modus,
      ebene: q.QUERY_LAYERS || q.LAYERS || null,
      bbox: q.BBOX || null,
      breite: Number(q.WIDTH) || null,
      hoehe: Number(q.HEIGHT) || null,
      abgebrochen: !!a.abbrechen,
      weiter: !!a.weiter,
    });
    return a;
  };
  // Im Browser: alle Anfragen an wms_nw_dop abfangen. Was der Nachbau nicht
  // kennt, geht an die vorher angelegte Regel des Tests weiter.
  dienst.anbinden = async (seite) => {
    await seite.route(MUSTER, async (route) => {
      let a;
      try {
        a = await dienst.antwort(route.request().url());
      } catch (fehler) {
        // Ein Fehler im Nachbau selbst: merken und abbrechen, damit die Seite
        // nicht auf eine Antwort wartet, die nie kommt.
        dienst.fehler.push(String((fehler && fehler.message) || fehler));
        a = { abbrechen: true, warten: 0 };
      }
      try {
        if (a.weiter) {
          await route.fallback();
          return;
        }
        if (a.warten) await new Promise((weiter) => setTimeout(weiter, a.warten));
        await dienst.schranke.offen();
        if (a.abbrechen) await route.abort();
        else await route.fulfill({ status: a.status, contentType: a.contentType, headers: a.headers, body: a.body });
      } catch (e) {
        // Seite schon zu oder Anfrage inzwischen abgebrochen – nichts zu tun.
      }
    });
  };
  // In Node: wie fetch. Ein Abbruch über signal (Zeitgrenze von
  // analysebild.js) beendet auch das Warten.
  dienst.holen = async (adresse, init = {}) => {
    if (init.signal && init.signal.aborted) throw new DOMException('Abgebrochen', 'AbortError');
    const a = await dienst.antwort(adresse);
    if (a.warten) await warte(a.warten, init.signal);
    if (a.abbrechen || a.weiter) throw new TypeError('Failed to fetch');
    if (init.signal && init.signal.aborted) throw new DOMException('Abgebrochen', 'AbortError');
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
// Wo ein Teil des Bodens liegt (örtliche Meter)
// -------------------------------------------------------------------------
// imTeil([x, y], teil) → liegt der Punkt in diesem Teil? teil: ein Name aus
// BODEN oder „rasen“ (im Grundstück, in keinem Stück des Bodens und nicht
// im Haus der Szene – mit { garage: true } auch nicht in der Garage).
function imRechteck([x, y], [x0, y0, x1, y1]) {
  return x >= x0 && x <= x1 && y >= y0 && y <= y1;
}
function imTeil(punkt, teil, { garage = false } = {}) {
  if (teil === 'rasen') {
    const h = SZENE.haus;
    if (!imRechteck(punkt, [0, 0, BREITE, TIEFE])) return false;
    if (imRechteck(punkt, [h.x0, h.y0, h.x0 + h.breite, h.y0 + h.tiefe])) return false;
    if (garage && imRechteck(punkt, [GARAGE.x0, GARAGE.y0, GARAGE.x1, GARAGE.y1])) return false;
    return Object.values(BODEN).every((b) => !imRechteck(punkt, b.rechteck));
  }
  const b = BODEN[teil];
  if (!b) throw new Error(`luftbild-nachbau: Der Boden hat keinen Teil „${teil}“.`);
  return imRechteck(punkt, b.rechteck);
}

// -------------------------------------------------------------------------
// Was aus der Szene werden muss
// -------------------------------------------------------------------------
// Die offenen Vorschläge von Teil B, die analysebild.js → flaechen.js →
// flaechenvorschlaege.js aus dieser Szene machen (Garten mit dem Haus aus
// dem Kataster, sonst leer, nichts beantwortet) – in der Reihenfolge ihrer
// Nummern. Der Selbsttest (tests/luftbild-nachbau.test.mjs) rechnet sie in
// Node nach, mit den Höhen aus dem Höhen-Nachbau; der Browser-Test nimmt
// Nummern und Texte von hier. Je Vorschlag:
//   rang, runde   Nummer und Runde (1: die sicheren Rasenflächen, „Alle n
//                 übernehmen“; 2: einzeln)
//   teil          welcher Teil der Szene es ist (siehe imTeil)
//   typ, merkmale wie im Vorschlag
//   titel, begruendung, stand   die Texte der Prüf-Karte
//   ort           wo seine Nummer steht (örtliche Meter, auf 0,1 m – der
//                 Selbsttest erlaubt 0,3 m Abweichung)
// Der Rasen ist im Sommer in sieben Teile geteilt (im Winter in acht):
// Höchstens 24 Ecken je Fläche, und um Haus, Terrasse, Weg, Pool und Beet
// herum hat er viele Ecken. (Seit der Prüfung kommt ein Splitter unter
// 4 m² zum Nachbarteil – vorher stand hier ein eigener Rasen von 1,5 m² in
// Runde 1 –, und „ort“ ist ortVon(objekt), der Innenpunkt, mit dem auch die
// Prüfung einen Vorschlag wiederfindet.) Die Merkmale
// „unter-baum“ (die Kronen über dem Rasen) gelten für die ganze Fläche –
// jedes Teil erbt sie. Im Sommer sind alle Rasen-Teile sicher (Runde 1),
// Terrassen, Weg, Stellplatz und Pool immer einzeln (Runde 2). Im Winter ist
// jeder Rasen einzeln zu prüfen (Merkmal „winterbild“, Sicherheit höchstens
// 0,55). Seit dem Einbau C8 kommen in Runde 2 erst die Rasen-Stücke – die
// eines Rasens beieinander, hier alle acht vom selben Rasen, das größte
// zuerst –, dann Pool, Stellplatz, Weg und Terrassen nach Sicherheit
// (vorher nur nach Sicherheit: erst Pool, Stellplatz und Weg; siehe
// inPruefFolge in flaechenvorschlaege.js).
const JUNI = 'Stand Juni 2025', MAERZ = 'Stand März 2026';
const RASEN_TEIL = 'Teil einer größeren Rasenfläche, zum Teil unter Bäumen angenommen. Auch Beet möglich.';
// (Ein geteiltes Teil sagt es seit der Prüfung von C11 mit – vorher ging
// „geteilt“ hinter „winterbild“ unter.)
const WINTERBILD = 'Teil einer größeren Rasenfläche, im Winterbild schwächer grün – Rand und Fläche bitte prüfen.';
const POOL = 'Hellblau und ohne Infrarot – vermutlich Wasser. Auch eine blaue Plane möglich.';
const STELLPLATZ = 'Nicht grün und flach, an der Grenze. Auch Einfahrt oder Terrasse möglich.';
const WEG = 'Rund 1 m breit, nicht grün und flach. Auch Beeteinfassung oder Kies möglich.';
const TERRASSE = 'Nicht grün und flach, am Haus. Auch Kies, kahle Erde oder Schatten möglich.';
const KIES = 'Hell wie Kies – auch ein Kiesbeet möglich.';
const ERWARTET = {
  sommer: [
    { rang: 1, runde: 1, teil: 'rasen', typ: 'rasen', merkmale: ['unter-baum', 'geteilt'], titel: 'Rasen, rund 386 m²', begruendung: RASEN_TEIL, stand: JUNI, ort: [15.6, 7.4] },
    { rang: 2, runde: 1, teil: 'rasen', typ: 'rasen', merkmale: ['unter-baum', 'geteilt'], titel: 'Rasen, rund 262 m²', begruendung: RASEN_TEIL, stand: JUNI, ort: [22.7, 22.8] },
    { rang: 3, runde: 1, teil: 'rasen', typ: 'rasen', merkmale: ['unter-baum', 'geteilt'], titel: 'Rasen, rund 89 m²', begruendung: RASEN_TEIL, stand: JUNI, ort: [37.2, 25.9] },
    { rang: 4, runde: 1, teil: 'rasen', typ: 'rasen', merkmale: ['unter-baum', 'geteilt'], titel: 'Rasen, rund 84 m²', begruendung: RASEN_TEIL, stand: JUNI, ort: [33.7, 12.1] },
    { rang: 5, runde: 1, teil: 'rasen', typ: 'rasen', merkmale: ['unter-baum', 'geteilt'], titel: 'Rasen, rund 65 m²', begruendung: RASEN_TEIL, stand: JUNI, ort: [2.4, 14.3] },
    { rang: 6, runde: 1, teil: 'rasen', typ: 'rasen', merkmale: ['unter-baum', 'geteilt'], titel: 'Rasen, rund 21 m²', begruendung: RASEN_TEIL, stand: JUNI, ort: [39.4, 22.6] },
    { rang: 7, runde: 1, teil: 'rasen', typ: 'rasen', merkmale: ['unter-baum', 'geteilt'], titel: 'Rasen, rund 9 m²', begruendung: RASEN_TEIL, stand: JUNI, ort: [2.4, 1] },
    { rang: 8, runde: 2, teil: 'pool', typ: 'pool', merkmale: [], titel: 'Pool, rund 15 m²', begruendung: POOL, stand: JUNI, ort: [32, 26] },
    { rang: 9, runde: 2, teil: 'stellplatz', typ: 'stellplatz', merkmale: ['an-grenze'], titel: 'Stellplatz, rund 49 m²', begruendung: STELLPLATZ, stand: JUNI, ort: [2.5, 9.4] },
    { rang: 10, runde: 2, teil: 'weg', typ: 'weg', merkmale: [], titel: 'Weg, rund 17 m lang', begruendung: WEG, stand: JUNI, ort: [13.7, 15.1] },
    { rang: 11, runde: 2, teil: 'terrasse', typ: 'terrasse', merkmale: ['am-haus'], titel: 'Terrasse, rund 18 m²', begruendung: TERRASSE, stand: JUNI, ort: [9.6, 15.3] },
    { rang: 12, runde: 2, teil: 'kies', typ: 'terrasse', merkmale: ['kies'], titel: 'Terrasse, rund 12 m²', begruendung: KIES, stand: JUNI, ort: [35.5, 4] },
  ],
  winter: [
    { rang: 1, runde: 2, teil: 'rasen', typ: 'rasen', merkmale: ['winterbild', 'unter-baum', 'geteilt'], titel: 'Rasen, rund 341 m²', begruendung: WINTERBILD, stand: MAERZ, ort: [14.4, 7.2] },
    { rang: 2, runde: 2, teil: 'rasen', typ: 'rasen', merkmale: ['winterbild', 'unter-baum', 'geteilt'], titel: 'Rasen, rund 142 m²', begruendung: WINTERBILD, stand: MAERZ, ort: [19.8, 24.6] },
    { rang: 3, runde: 2, teil: 'rasen', typ: 'rasen', merkmale: ['winterbild', 'unter-baum', 'geteilt'], titel: 'Rasen, rund 101 m²', begruendung: WINTERBILD, stand: MAERZ, ort: [28.4, 4.6] },
    { rang: 4, runde: 2, teil: 'rasen', typ: 'rasen', merkmale: ['winterbild', 'unter-baum', 'geteilt'], titel: 'Rasen, rund 83 m²', begruendung: WINTERBILD, stand: MAERZ, ort: [33.7, 12.1] },
    { rang: 5, runde: 2, teil: 'rasen', typ: 'rasen', merkmale: ['winterbild', 'unter-baum', 'geteilt'], titel: 'Rasen, rund 77 m²', begruendung: WINTERBILD, stand: MAERZ, ort: [27, 27] },
    { rang: 6, runde: 2, teil: 'rasen', typ: 'rasen', merkmale: ['winterbild', 'unter-baum', 'geteilt'], titel: 'Rasen, rund 49 m²', begruendung: WINTERBILD, stand: MAERZ, ort: [37.2, 27.1] },
    { rang: 7, runde: 2, teil: 'rasen', typ: 'rasen', merkmale: ['winterbild', 'unter-baum', 'geteilt'], titel: 'Rasen, rund 40 m²', begruendung: WINTERBILD, stand: MAERZ, ort: [36.9, 7.5] },
    { rang: 8, runde: 2, teil: 'rasen', typ: 'rasen', merkmale: ['winterbild', 'unter-baum', 'geteilt'], titel: 'Rasen, rund 21 m²', begruendung: WINTERBILD, stand: MAERZ, ort: [39.4, 22.6] },
    { rang: 9, runde: 2, teil: 'pool', typ: 'pool', merkmale: [], titel: 'Pool, rund 15 m²', begruendung: POOL, stand: MAERZ, ort: [32, 26] },
    { rang: 10, runde: 2, teil: 'stellplatz', typ: 'stellplatz', merkmale: ['an-grenze'], titel: 'Stellplatz, rund 48 m²', begruendung: STELLPLATZ, stand: MAERZ, ort: [2.5, 4.6] },
    { rang: 11, runde: 2, teil: 'weg', typ: 'weg', merkmale: [], titel: 'Weg, rund 17 m lang', begruendung: WEG, stand: MAERZ, ort: [14.9, 15.1] },
    { rang: 12, runde: 2, teil: 'terrasse', typ: 'terrasse', merkmale: ['am-haus'], titel: 'Terrasse, rund 18 m²', begruendung: TERRASSE, stand: MAERZ, ort: [7.3, 15.3] },
    { rang: 13, runde: 2, teil: 'kies', typ: 'terrasse', merkmale: ['kies'], titel: 'Terrasse, rund 12 m²', begruendung: KIES, stand: MAERZ, ort: [35.5, 4] },
  ],
};

// Szene, Boden und Erwartung sind fest: Kein Test soll sie aus Versehen für
// die anderen verändern (eingefroren – ein Schreibversuch wirft einen
// Fehler).
const einfrieren = (x) => {
  if (x && typeof x === 'object') { Object.values(x).forEach(einfrieren); Object.freeze(x); }
  return x;
};
[BODEN, STREIFEN, FLUG, ERWARTET].forEach(einfrieren);

module.exports = {
  DIENST, MUSTER, EBENE_FARBE, EBENE_INFRAROT, EBENE_INFO, OST0, NORD0, BREITE, TIEFE, GRUNDSTUECK_RING, SZENE, GARAGE, BODEN, STREIFEN,
  FLUG, KACHEL_WEST, KACHEL_OST, VERZOEGERUNG_MS, MAX_BILDPUNKTE, MAX_GITTER, BETRIEBSARTEN, ARTEN, ERWARTET,
  luftbildNachbau, baueAntwort, imTeil,
};
