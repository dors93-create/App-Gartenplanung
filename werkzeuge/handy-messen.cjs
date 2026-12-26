// =========================================================================
// Handy-Bedienung vermessen: Wie viel vom Garten ist zu sehen?
// -------------------------------------------------------------------------
// Dieses Werkzeug öffnet erfundene Gärten in der App – so, wie man es mit
// dem Finger täte –, bringt den Editor nacheinander in jeden Zustand (Ruhe,
// Zeichnen, Bearbeiten, Prüf-Karte, Zauberstab, Suche läuft …) und misst ihn
// aus: in 15 Fenstergrößen, vom kleinsten Handy bis zum Rechner. An der App
// ändert es nichts.
//
// Wozu: Die Handy-Bedienung wird umgebaut (entwurf-luecke4/bauplan.md). Vor
// dem Umbau aufgerufen, hält es den heutigen Stand fest; danach noch einmal
// aufgerufen, zeigt es, was besser geworden ist – und ob sich am Rechner
// wirklich nichts geändert hat (die „Grundlinie“).
//
// Vorher die App lokal starten („npm run dev“ – der gebaute Stand geht
// nicht, siehe karteMitlesen unten). Dann:
//   node werkzeuge/handy-messen.cjs <Adresse> <Ausgabe.json> [Wünsche]
//
//   node werkzeuge/handy-messen.cjs http://127.0.0.1:5173/ vorher.json
//       misst alles; schreibt vorher.json und daneben die Tabelle vorher.txt
//   … nachher.json --vorher vorher.json
//       dasselbe, die Tabelle zeigt „vorher → jetzt“
//   … tests/daten/handy-grundlinie.json --grundlinie
//       nur die vier Rechner-Fenster, nur die Rahmen (für den Vergleich) –
//       der Editor in jedem Zustand und alles, was davor kommt
//   … zweite.json --grundlinie --vergleiche tests/daten/handy-grundlinie.json
//       misst sie noch einmal und meldet jede Abweichung über 1 Bildpunkt
//       (dann endet das Skript mit dem Fehlercode 1)
//
// Wünsche:
//   --geraete SE,SE-q      nur diese Geräte (Kürzel siehe GERAETE)
//   --gaerten breit,hecken nur diese Gärten (siehe GAERTEN)
//   --zustaende ruhe,…     nur diese Zustände (siehe ZUSTAENDE)
//   --teil editor|davor    nur der Editor – oder nur, was davor kommt: die
//                          Liste „Meine Gärten“, die Suche mit Tastatur, die
//                          Grundstückswahl und das Rückfrage-Fenster
//   --fotos <Ordner>       von jedem Zustand ein Bild
//   --browser 2            zwei Browser nebeneinander (sonst einer)
//
// Was gemessen wird (alles in Bildpunkten, wie die Seite rechnet):
//   - wie groß das Grundstück zu sehen ist und welcher Anteil davon verdeckt
//     ist – durch Leiste, Bilanz, runde Knöpfe, Bedienelemente der Karte
//     oder den Bildrand;
//   - Griffe, Pille (das Etikett zum Verschieben), Seitenlängen und das
//     Schild „Vorschlag n“: ganz frei oder verdeckt, und wovon;
//   - abgeschnittene Texte – verglichen wird der Text selbst mit seinem
//     Kasten, nicht der Kasten mit seinem Inhalt;
//   - die Tippfläche jedes Knopfs: von seiner Mitte aus abgetastet, bis ein
//     Tipp etwas anderes träfe;
//   - wo „Rückgängig“, „Wiederholen“ und „Plan ansehen“ stehen.
// Jeder Zustand beginnt mit einem frisch geöffneten Garten – so hängt keine
// Messung von der vorigen ab.
//
// Ohne Netz: Luftbild, Höhenmodell, Kataster und Adresssuche antworten aus
// den Nachbauten der Tests (tests/…-nachbau.cjs) oder aus diesem Skript; jede
// andere fremde Adresse ist gesperrt. Alle Gärten sind erfunden.
//
// Die Schrift Geist muss geladen sein, sonst stimmen die Maße nicht (die
// Leisten wären mit der Ersatzschrift 4 bis 6 Bildpunkte niedriger). Vite
// liefert sie nur aus, wenn node_modules ein echter Ordner ist, keine
// Verknüpfung. Das Skript prüft es vor jedem Messen und bricht sonst ab.
// =========================================================================
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { pathToFileURL } = require('url');
const { execFileSync } = require('child_process');
const { chromium, devices } = require('playwright');
const proj4Paket = require('proj4');
const HN = require('../tests/hoehen-nachbau.cjs');
const LN = require('../tests/luftbild-nachbau.cjs');
const KN = require('../tests/kataster-nachbau.cjs');

const PROJEKT = path.join(__dirname, '..');
const proj4 = proj4Paket.default || proj4Paket;
proj4.defs('EPSG:25832', '+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');

// -------------------------------------------------------------------------
// 1. Geräte
// -------------------------------------------------------------------------
// b, h: Breite und Höhe der Seite in Bildpunkten. handy: mit dem Finger
// bedient (sonst Maus). raender: die Ränder neben Kamera-Aussparung und
// Home-Balken, die Safari meldet (env(safe-area-inset-…)).
// tastatur: so viel der Seite verdeckt die eingeblendete Tastatur – ANNAHME
// aus den bekannten Maßen (Tasten und Wortvorschläge; quer 200, beim iPhone
// ohne Home-Knopf 209; hochkant liegt beim iPhone 13 die Adressleiste
// zwischen Seite und Tastatur). Safari zeigt darüber noch eine Leiste mit
// Pfeilen und „Fertig“ (etwa 44) – siehe TASTATUR_LEISTE.
// rechner: gehört zur Grundlinie, dort darf sich nichts ändern.
const GERAETE = [
  { kurz: 'SE', name: 'iPhone SE (1. Generation)', b: 320, h: 568, handy: true, tastatur: 253 },
  { kurz: 'SE-q', name: 'iPhone SE (1. Generation) quer', b: 568, h: 320, handy: true, tastatur: 200 },
  { kurz: 'SE3', name: 'iPhone SE (2./3. Generation)', b: 375, h: 667, handy: true, tastatur: 260 },
  { kurz: 'SE3-q', name: 'iPhone SE (2./3. Generation) quer', b: 667, h: 375, handy: true, tastatur: 200 },
  { kurz: 'i13', name: 'iPhone 13 in Safari', b: 390, h: 664, handy: true, tastatur: 253 },
  { kurz: 'i13-q', name: 'iPhone 13 quer (ohne Ränder)', b: 750, h: 342, handy: true, tastatur: 209 },
  { kurz: 'i13-qs', name: 'iPhone 13 quer in Safari (mit Rändern)', b: 844, h: 342, handy: true, tastatur: 209, raender: { left: 47, right: 47, bottom: 21 } },
  { kurz: 'i15max', name: 'großes iPhone', b: 430, h: 932, handy: true, tastatur: 346 },
  { kurz: 'i15max-q', name: 'großes iPhone quer', b: 932, h: 430, handy: true, tastatur: 209 },
  { kurz: 'PC-niedrig', name: 'niedriges Fenster am Rechner', b: 1000, h: 450 },
  { kurz: 'PC-schmal', name: 'schmales Fenster am Rechner', b: 560, h: 800 },
  { kurz: 'PC', name: 'Rechner', b: 1280, h: 800, rechner: true },
  { kurz: 'PC-1366', name: 'Rechner (Laptop)', b: 1366, h: 768, rechner: true },
  { kurz: 'PC-720', name: 'Rechner (niedriger)', b: 1280, h: 720, rechner: true },
  { kurz: 'PC-600', name: 'kleinstes Rechner-Fenster', b: 600, h: 700, rechner: true },
];
const TASTATUR_LEISTE = 44;
const TIPPFLAECHE_MIN = 44; // so groß soll jede Tippfläche mindestens sein
const TOLERANZ_GRUNDLINIE = 1; // Bildpunkte

// -------------------------------------------------------------------------
// 2. Erfundene Gärten
// -------------------------------------------------------------------------
// Alle liegen an derselben Stelle wie das Grundstück der Browser-Tests (auch
// die Nachbauten von Luftbild und Höhenmodell kennen es). Gerechnet wird in
// örtlichen Metern: x nach Osten, y nach Norden, (0, 0) ist die Ecke im
// Südwesten.
const { OST0, NORD0 } = HN;
const lngLat = ([x, y]) => proj4('EPSG:25832', 'EPSG:4326', [OST0 + x, NORD0 + y]);
const rechteck = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(lngLat);

const flaeche = (id, typ, ecken, mehr = {}) => ({ id, typ, art: 'flaeche', coords: rechteck(...ecken), ...mehr });
const linie = (id, typ, punkte, mehr = {}) => ({ id, typ, art: 'linie', coords: punkte.map(lngLat), ...mehr });
const kreis = (id, typ, mitte, radius, mehr = {}) => ({ id, typ, art: 'kreis', center: lngLat(mitte), radius, ...mehr });

// Offene Vorschläge: Teil A (Bäume, Hecken, Gebäude – aus dem Höhenmodell
// oder dem Kataster) und Teil B (Rasen und Wege – aus dem Luftbild).
const STAND_HOEHEN = '2024-06-29';
const STAND_LUFTBILD = '2026-04-08'; // im Frühjahr: dann sind die Begründungen am längsten
const AUS_HOEHEN = { quelle: 'hoehenmodell', stand: STAND_HOEHEN };
const AUS_KATASTER = { quelle: 'kataster', stand: '2024-10-15', kennung: 'DENWTEST0000MESS1', art: 'Gebäude zum Parken' };
const ohneId = ({ id, ...objekt }) => objekt;
const vorschlagA = (rang, sicherheit, objekt, merkmale = [], quelle = 'hoehenmodell') =>
  ({ id: 'a-' + rang, rang, quelle, sicherheit, merkmale, objekt: { ...ohneId(objekt), herkunft: quelle === 'kataster' ? AUS_KATASTER : AUS_HOEHEN } });
const vorschlagB = (rang, sicherheit, objekt, merkmale) =>
  ({ id: 'b-' + rang, rang, quelle: 'luftbild', sicherheit, merkmale, objekt: { ...ohneId(objekt), herkunft: { quelle: 'luftbild', stand: STAND_LUFTBILD } } });

// Ein Garten von b × t Metern. stellen: wo die Zustände hintippen (je
// mehrere Stellen; genommen wird die erste, die frei liegt).
function garten(kurz, { name = 'Beispielweg 5', b, t, amtlich = b * t, objekte = [], teilA = null, teilB = null, stellen = {} }) {
  const ecken = [[0, 0], [b, 0], [b, t], [0, t]];
  const feld = (offen, mehr) => ({ ...mehr, gesamt: offen.length, offen, erledigt: [] });
  return {
    kurz, b, t, stellen,
    ecken: ecken.map(lngLat), // Südwest, Südost, Nordost, Nordwest
    daten: {
      format: 'gruenriss-garten', version: 6, id: 'mess-' + kurz, name, geaendert: 1765000000000,
      flurstuecke: [{
        id: 'MESSUNG-' + kurz, info: 'Flurstück 1, Flur 1, Gemarkung Probe', lage: name, amtlicheFlaeche: amtlich,
        ring25832: [...ecken, ecken[0]].map(([x, y]) => [OST0 + x, NORD0 + y]),
      }],
      objekte,
      ...(teilA ? { vorschlaege: feld(teilA, { stand: STAND_HOEHEN, genau: 'fein' }) } : {}),
      ...(teilB ? { flaechenvorschlaege: feld(teilB, { stand: STAND_LUFTBILD }) } : {}),
    },
  };
}

// Der große Mess-Garten, 40 × 30 m: Haus, Terrasse, Gewächshaus, zwei Beete
// am Südrand (eines in der Südost-Ecke), ein Zaun an der Südgrenze, ein
// Nachbarbaum im Westen. Das Kataster führt eine andere amtliche Fläche.
const objekteBreit = () => [
  flaeche('haus', 'haus', [4, 17, 15, 26], { herkunft: { quelle: 'kataster', stand: '2024-10-15' } }),
  flaeche('terrasse', 'terrasse', [4, 13, 15, 17]),
  flaeche('gewaechshaus', 'gewaechshaus', [18, 21, 23, 25]),
  flaeche('beet-sued', 'beet', [20, 0.6, 30, 3]),
  flaeche('beet-suedost', 'beet', [34, 0.6, 39.4, 3.5]),
  linie('zaun-sued', 'zaun', [[0.3, 0.25], [39.7, 0.25]]),
  kreis('nachbarbaum', 'nachbarbaum', [-1, 10], 3.5),
];
const teilABreit = () => [
  vorschlagA(1, 1, flaeche('', 'garage', [5, 5, 11, 11]), [], 'kataster'),
  vorschlagA(2, 0.85, kreis('', 'baum', [36, 27.5], 3.5, { hoehe: 8 })),
  vorschlagA(3, 0.8, linie('', 'hecke', [[39, 4.5], [39, 21.5]], { hoehe: 1.4, breite: 1.5 }), ['innen']),
  vorschlagA(4, 0.75, kreis('', 'baum', [20, 30.3], 2.75, { hoehe: 8 }), ['nachbar', 'an-grenze']),
  vorschlagA(5, 0.7, kreis('', 'nachbarbaum', [37, 31.5], 5, { hoehe: 9 }), ['nachbar']),
  vorschlagA(6, 0.55, flaeche('', 'gartenhaus', [30.5, 7.75, 33.5, 10.25], { hoehe: 2.4 })),
  vorschlagA(7, 0.5, kreis('', 'baum', [24, 9], 2, { hoehe: 4.5 })),
];
const teilBBreit = () => [
  vorschlagB(1, 0.8, flaeche('', 'rasen', [16, 4.5, 21.5, 12]), ['winterbild', 'geteilt']),
  vorschlagB(2, 0.75, flaeche('', 'rasen', [26.5, 11.5, 33, 19]), ['winterbild', 'geteilt']),
  vorschlagB(3, 0.6, flaeche('', 'weg', [16, 12.5, 17, 29.5]), ['kies']),
  vorschlagB(4, 0.55, flaeche('', 'terrasse', [24, 21, 29, 25]), ['schatten']),
  vorschlagB(5, 0.5, flaeche('', 'pool', [33.5, 19, 37.5, 22.5]), []),
];
const stellenBreit = {
  gewaechshaus: [[20.5, 23], [19, 24], [22, 22]],
  beetSued: [[25, 1.8], [25, 2.7], [21, 2.7], [29, 2.7]],
  beetSuedost: [[36.7, 2], [36.7, 3.2], [35, 3.2], [38.5, 3.2]],
  nachbarbaum: [[1.2, 10], [1.8, 11], [0.8, 8]],
  zaunSued: [[10, 0.25], [17, 0.25], [32, 0.25], [5, 0.25]],
  rasen: [[20, 6], [20, 9], [17, 11.5], [20, 19.5], [28, 20], [35, 15]],
  ecken: [[26, 14], [32, 14], [32, 19]],
  linie: [[18, 18], [28, 18]],
  baum: [[30, 16]],
};

// Eine Hecke an jeder Grenze, je eine lange und eine 2 m kurze (1 m breit).
const HECKEN = {
  sued: [[2, 0.6], [26, 0.6]], 'sued-kurz': [[32, 0.6], [34, 0.6]],
  ost: [[39.4, 8], [39.4, 28]], 'ost-kurz': [[39.4, 2.5], [39.4, 4.5]],
  nord: [[14, 29.4], [37, 29.4]], 'nord-kurz': [[4, 29.4], [6, 29.4]],
  west: [[0.6, 3], [0.6, 20]], 'west-kurz': [[0.6, 24], [0.6, 26]],
};
const zwischen = ([a, b], f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
const stellenHecken = Object.fromEntries(Object.entries(HECKEN).map(([wo, strecke]) =>
  ['hecke-' + wo, (wo.endsWith('kurz') ? [0.5, 0.4, 0.6] : [0.4, 0.6, 0.25, 0.75, 0.15, 0.85]).map((f) => zwischen(strecke, f))]));

const GAERTEN = [
  garten('breit', { b: 40, t: 30, amtlich: 1203, objekte: objekteBreit(), teilA: teilABreit(), teilB: teilBBreit(), stellen: stellenBreit }),
  // … derselbe Garten nur mit Teil A (so war er vor Fahrplan-Schritt 4), nur
  // mit Teil B (dann öffnet „Vorschläge prüfen“ gleich Rasen und Wege) und
  // ohne Vorschläge
  garten('breit-a', { b: 40, t: 30, amtlich: 1203, objekte: objekteBreit(), teilA: teilABreit(), stellen: stellenBreit }),
  garten('breit-b', { b: 40, t: 30, amtlich: 1203, objekte: objekteBreit(), teilB: teilBBreit(), stellen: stellenBreit }),
  garten('breit-ohne', { b: 40, t: 30, amtlich: 1203, objekte: objekteBreit(), stellen: stellenBreit }),
  garten('leer', { b: 40, t: 30, stellen: stellenBreit }),
  // Hecken ringsum, mit einem langen Gartennamen
  garten('hecken', {
    name: 'Sehr-lange-Beispielstraße 123a', b: 40, t: 30, amtlich: 1203, stellen: stellenHecken,
    objekte: Object.entries(HECKEN).map(([wo, strecke]) => linie('hecke-' + wo, 'hecke', strecke, { breite: 1 })),
  }),
  // Ein Vorschlag weit jenseits der Westgrenze (Krone 28 m, wie im Test
  // „vorschlaege“, Teil 19): Die Karte rückt ihn herein
  garten('nachbar', { b: 40, t: 30, amtlich: 1203, objekte: objekteBreit(), stellen: stellenBreit, teilA: [vorschlagA(1, 0.7, kreis('', 'nachbarbaum', [-13, 15], 14, { hoehe: 12.5 }), ['nachbar'])] }),
  // Andere Formen: ein Reihenhausgarten, ein großer, ein kleiner, ein flacher
  garten('schmal', {
    b: 7, t: 30,
    objekte: [flaeche('terrasse', 'terrasse', [0.5, 25, 6.5, 29]), flaeche('beet-sued', 'beet', [1, 0.6, 6, 2.6])],
    teilA: [vorschlagA(1, 0.85, kreis('', 'baum', [3.5, 12], 2.5, { hoehe: 8 })), vorschlagA(2, 0.8, linie('', 'hecke', [[6.6, 3], [6.6, 22]], { hoehe: 1.4, breite: 1.5 }), ['innen'])],
    stellen: { beetSued: [[3.5, 1.6], [3.5, 2.4], [1.5, 2.4]], ecken: [[1.5, 17], [5, 17], [5, 21]] },
  }),
  garten('gross', {
    b: 80, t: 45,
    objekte: [flaeche('haus', 'haus', [8, 28, 26, 40], { herkunft: { quelle: 'kataster', stand: '2024-10-15' } }), flaeche('beet-sued', 'beet', [35, 0.8, 55, 4])],
    teilA: [vorschlagA(1, 0.85, kreis('', 'baum', [60, 30], 4, { hoehe: 8 })), vorschlagA(2, 0.8, linie('', 'hecke', [[79, 5], [79, 35]], { hoehe: 1.4, breite: 1.5 }), ['innen'])],
    stellen: { beetSued: [[45, 2.5], [45, 3.6], [37, 3.6]], ecken: [[30, 22], [40, 22], [40, 28]] },
  }),
  garten('klein', {
    b: 12, t: 9,
    objekte: [flaeche('beet-sued', 'beet', [2, 0.4, 8, 1.8])],
    teilA: [vorschlagA(1, 0.85, kreis('', 'baum', [9, 6], 1.8, { hoehe: 8 })), vorschlagA(2, 0.8, linie('', 'hecke', [[11.6, 1], [11.6, 8]], { hoehe: 1.4, breite: 1.5 }), ['innen'])],
    stellen: { beetSued: [[5, 1.1], [5, 1.6], [3, 1.6]], ecken: [[3, 5], [6, 5], [6, 7]] },
  }),
  garten('flach', {
    b: 45, t: 12,
    objekte: [flaeche('beet-sued', 'beet', [15, 0.5, 30, 2.5])],
    teilA: [vorschlagA(1, 0.85, kreis('', 'baum', [38, 8], 2.5, { hoehe: 8 })), vorschlagA(2, 0.8, linie('', 'hecke', [[44.6, 1], [44.6, 11]], { hoehe: 1.4, breite: 1.5 }), ['innen'])],
    stellen: { beetSued: [[22, 1.5], [22, 2.3], [16, 2.3]], ecken: [[8, 7], [14, 7], [14, 10]] },
  }),
];

// Welcher Garten in welchen Zuständen gemessen wird.
// „…-gedreht“ gibt es nur am Handy: Dort beginnt der Zustand in der anderen
// Lage (quer statt hochkant oder umgekehrt), dann wird das Handy gedreht.
const ANDERE_FORM = ['ruhe', 'bearbeiten-beet-sued', 'zeichnen-ecken', 'pruefkarte', 'pruefkarte-hecke'];
const ZUSTAENDE = {
  breit: [
    'ruhe', 'ruhe-lang', 'ruhe-doppel', 'bilanz-umgeschaltet', 'sommerbild',
    'zeichnen-rasen-start', 'zeichnen-start', 'zeichnen-ecken', 'zeichnen-rechteck', 'zeichnen-linie', 'baeume-setzen',
    'bearbeiten-gewaechshaus', 'bearbeiten-ecke', 'bearbeiten-beet-sued', 'bearbeiten-beet-suedost', 'bearbeiten-zaun-sued', 'bearbeiten-nachbarbaum',
    'zauberstab-start', 'zauberstab-vorschau', 'zauberstab-lang',
    'pruefkarte', 'pruefkarte-hecke', 'pruefkarte-lang', 'pruefkarte-aendern', 'pruefkarte-gedreht', 'suche-laeuft',
  ],
  'breit-a': ['ruhe', 'bearbeiten-gewaechshaus', 'bearbeiten-beet-sued', 'pruefkarte'],
  'breit-b': ['ruhe', 'pruefkarte-b', 'pruefkarte-b-lang', 'pruefkarte-b-aendern'],
  'breit-ohne': ['ruhe', 'bearbeiten-beet-sued', 'zeichnen-ecken'],
  leer: ['ruhe'],
  hecken: ['ruhe', ...Object.keys(HECKEN).map((wo) => 'bearbeiten-hecke-' + wo)],
  nachbar: ['pruefkarte', 'pruefkarte-gedreht'],
  schmal: ANDERE_FORM,
  gross: ANDERE_FORM,
  klein: ANDERE_FORM,
  flach: ANDERE_FORM,
};

// -------------------------------------------------------------------------
// 3. Nachgestellte Dienste (nichts geht ins Netz)
// -------------------------------------------------------------------------
// Eine einfarbige Kachel (256 × 256) als PNG – das „Luftbild“ der Karte.
function kachel([r, g, b]) {
  const crc32 = (bytes) => { let c = 0xffffffff; for (const x of bytes) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; } return (c ^ 0xffffffff) >>> 0; };
  const abschnitt = (name, inhalt) => {
    const kopf = Buffer.alloc(8), ende = Buffer.alloc(4);
    kopf.writeUInt32BE(inhalt.length, 0); kopf.write(name, 4, 'latin1');
    ende.writeUInt32BE(crc32(Buffer.concat([Buffer.from(name, 'latin1'), inhalt])), 0);
    return Buffer.concat([kopf, inhalt, ende]);
  };
  const kopf = Buffer.alloc(13); kopf.writeUInt32BE(256, 0); kopf.writeUInt32BE(256, 4); kopf[8] = 8; kopf[9] = 2;
  const zeile = Buffer.concat([Buffer.from([0]), Buffer.concat(Array(256).fill(Buffer.from([r, g, b])))]);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), abschnitt('IHDR', kopf), abschnitt('IDAT', zlib.deflateSync(Buffer.concat(Array(256).fill(zeile)))), abschnitt('IEND', Buffer.alloc(0))]);
}
const KACHEL_AKTUELL = kachel([176, 190, 150]);
const KACHEL_SOMMER = kachel([128, 168, 108]);

// Die Auskunft des Archivs: ein Sommerbild von 2024 (und ein älteres
// Winterbild) – in der Form, in der der Dienst sie gibt.
const ARCHIV = '<?xml version="1.0" encoding="UTF-8"?><msGMLOutput xmlns:gml="http://www.opengis.net/gml"><nw_hist_dop_info_layer><gml:name>Metadaten Historische DOP</gml:name>' +
  ['2024-06-25', '2022-02-28'].map((tag) => `<nw_hist_dop_info_feature><Bildflugdatum>${tag}</Bildflugdatum><Bodenauflösung Originalbild [m/Pixel]>0.1</Bodenauflösung Originalbild [m/Pixel]><Download der Originalkachel>hist_dop_${tag.slice(0, 4)}/epsg_25832/dop10rgbi.jp2</Download der Originalkachel></nw_hist_dop_info_feature>`).join('') +
  '</nw_hist_dop_info_layer></msGMLOutput>';

// Fünf erfundene Treffer der Adresssuche. Der erste liegt dort, wo der
// Kataster-Nachbau sein Flurstück A hat (die Stelle der Browser-Tests).
const ADRESSE = { lat: 51.8487816, lon: 8.289147 };
const TREFFER = ['Beispielweg 5', 'Beispielweg 5a', 'Beispielweg 50', 'Beispielweg 51', 'Beispielweg 52'].map((titel, i) => {
  const [road, house_number] = titel.split(' ');
  return {
    lat: String(ADRESSE.lat + i * 0.0002), lon: String(ADRESSE.lon), name: '',
    display_name: `${house_number}, ${road}, Probeviertel, Musterstadt, Musterkreis, Nordrhein-Westfalen, 12345, Deutschland`,
    address: { house_number, road, suburb: 'Probeviertel', town: 'Musterstadt', county: 'Musterkreis', state: 'Nordrhein-Westfalen', 'ISO3166-2-lvl4': 'DE-NW', postcode: '12345', country: 'Deutschland' },
  };
});

// Richtet alle Dienste an einer Seite ein. Was Playwright zuletzt eingehängt
// bekommt, fragt es zuerst – die Sperre für alles Fremde steht darum vorn.
async function dienste(page, { kataster = 'editor' } = {}) {
  const eigene = new URL(page.adresse).origin;
  page.fremd = []; // gesperrte Anfragen – sollte leer bleiben
  await page.route((url) => /^https?:$/.test(url.protocol) && url.origin !== eigene, (r) => { page.fremd.push(r.request().url().slice(0, 120)); return r.abort(); });
  const gib = (r, contentType, body) => r.fulfill({ status: 200, contentType, headers: { 'access-control-allow-origin': '*' }, body }).catch(() => {});
  await page.route('**/www.wms.nrw.de/**', (r) => {
    const q = new URL(r.request().url()).searchParams;
    if (q.get('QUERY_LAYERS') === 'nw_hist_dop_info') return gib(r, 'application/vnd.ogc.gml; charset=UTF-8', ARCHIV);
    if (q.get('REQUEST') === 'GetMap') return gib(r, 'image/png', (q.get('LAYERS') || '').startsWith('nw_hist_dop_') ? KACHEL_SOMMER : KACHEL_AKTUELL);
    page.fremd.push(r.request().url().slice(0, 120));
    return r.abort();
  });
  // Luftbild zum Rechnen, Flugdatum (05.03.2026, ohne Laub) und Höhenmodell
  // aus den Nachbauten der Tests
  await HN.hoehenNachbau({ modus: 'fein' }).anbinden(page);
  await LN.luftbildNachbau({ modus: 'winter' }).anbinden(page);
  // Das Kataster: im Editor das Haus der erfundenen Szene – oder, für „Suche
  // läuft“, gar keine Antwort; vor dem Editor die erfundene Welt der Tests
  page.katasterHaengt = false;
  if (kataster === 'editor') await page.route('**/www.wfs.nrw.de/**', (r) => (page.katasterHaengt ? undefined : gib(r, 'text/xml', HN.katasterGml())));
  else await KN.katasterNachbau().anbinden(page);
  await page.route('**/nominatim.openstreetmap.org/**', (r) => gib(r, 'application/json', JSON.stringify(TREFFER)));
}

// -------------------------------------------------------------------------
// 4. Mess-Hilfen, die in der Seite laufen
// -------------------------------------------------------------------------
// Diese Funktion wird in jede Seite gelegt, bevor die App startet. Sie stellt
// unter window.__mess kleine Helfer bereit; die Messungen (Abschnitt 5 und 7)
// setzen sich daraus zusammen.
function messHilfen() {
  const M = (window.__mess = {});
  const rund = (z) => Math.round(z * 10) / 10;

  // Ist das Element zu sehen (nicht ausgeblendet)?
  M.sichtbar = (el) => !!el && !el.closest('[hidden]') && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  // Sein Rahmen: links, oben, rechts, unten – oder null, wenn es nicht zu sehen ist
  M.rahmen = (el) => { if (!M.sichtbar(el)) return null; const r = el.getBoundingClientRect(); return { l: r.left, o: r.top, r: r.right, u: r.bottom }; };
  // … als Liste [links, oben, Breite, Höhe] fürs Ergebnis
  M.liste = (r) => (r ? [rund(r.l), rund(r.o), rund(r.r - r.l), rund(r.u - r.o)] : null);
  M.liegtIn = (a, b) => !!a && !!b && a.l >= b.l - 0.5 && a.r <= b.r + 0.5 && a.o >= b.o - 0.5 && a.u <= b.u + 0.5;
  M.kurz = (el) => (el.textContent || el.value || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 60);

  // --- Was liegt über der Karte? -----------------------------------------
  // Eine Decke: { name, r: Rahmen, rund } – „rund“ für die runden Knöpfe,
  // deren Ecken frei sind. Was ganz in Leiste oder Bilanz liegt, zählt nicht
  // für sich (etwa „Plan ansehen“ in der Leiste).
  M.decken = () => {
    const leiste = M.rahmen(document.getElementById('ed-toolbar')), bilanz = M.rahmen(document.getElementById('bilanz'));
    const einzeln = [
      ['Knöpfe', '#ed-zurueck', true], ['Knöpfe', '#ed-vor', true], ['Knöpfe', '#ed-plan', false],
      ['Karte', '.maplibregl-ctrl-group', false], ['Karte', '.maplibregl-ctrl-attrib', false],
      ['Suche', '.search__box', false], ['Suche', '#search-hint', false], ['Suche', '#gaerten-knopf', false], ['Suche', '#gaerten', false], ['Suche', '#search-results', false],
      ['Bedienfeld', '#gp-panel', false],
    ].map(([name, wahl, rundlich]) => ({ name, r: M.rahmen(document.querySelector(wahl)), rund: rundlich }));
    return [{ name: 'Leiste', r: leiste }, { name: 'Bilanz', r: bilanz }, ...einzeln.filter((d) => !M.liegtIn(d.r, leiste) && !M.liegtIn(d.r, bilanz))].filter((d) => d.r);
  };
  const imKreis = (d, x, y) => Math.hypot(x - (d.r.l + d.r.r) / 2, y - (d.r.o + d.r.u) / 2) <= (d.r.r - d.r.l) / 2;
  const punktUnter = (d, x, y) => x >= d.r.l && x < d.r.r && y >= d.r.o && y < d.r.u && (!d.rund || imKreis(d, x, y));
  // Der Name der obersten Decke über einem Punkt, „Rand“ außerhalb des Bilds,
  // null, wenn er frei ist
  M.ueberPunkt = (decken, x, y) => {
    if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return 'Rand';
    const d = decken.find((e) => punktUnter(e, x, y));
    return d ? d.name : null;
  };
  // Wovon wird ein Rahmen (ein Griff, ein Etikett) auch nur ein Stück verdeckt?
  M.verdecktVon = (decken, r) => {
    const namen = decken.filter((d) => {
      if (!(r.l < d.r.r - 0.5 && d.r.l < r.r - 0.5 && r.o < d.r.u - 0.5 && d.r.o < r.u - 0.5)) return false;
      if (!d.rund) return true;
      const mx = (d.r.l + d.r.r) / 2, my = (d.r.o + d.r.u) / 2;
      return Math.hypot(Math.max(r.l - mx, 0, mx - r.r), Math.max(r.o - my, 0, my - r.u)) < (d.r.r - d.r.l) / 2 - 0.5;
    }).map((d) => d.name);
    if (r.l < -0.5 || r.o < -0.5 || r.r > innerWidth + 0.5 || r.u > innerHeight + 0.5) namen.push('Rand');
    return [...new Set(namen)];
  };

  // --- Die Karte ----------------------------------------------------------
  // Wo steht ein Ort [Länge, Breite] auf dem Bildschirm? (window.__messKarte:
  // siehe karteMitlesen.)
  M.aufDemSchirm = (ort) => { const p = window.__messKarte.project(ort), k = window.__messKarte.getContainer().getBoundingClientRect(); return [p.x + k.left, p.y + k.top]; };
  const imVieleck = (x, y, ecken) => {
    let drin = false;
    for (let i = 0, j = ecken.length - 1; i < ecken.length; j = i++) {
      const [xi, yi] = ecken[i], [xj, yj] = ecken[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) drin = !drin;
    }
    return drin;
  };
  // Welcher Anteil eines Flurstücks (Ring aus Orten) ist verdeckt, und wovon?
  // Dafür tastet ein Raster es ab, alle anderthalb Bildpunkte.
  M.verdeckterAnteil = (ring) => {
    const ecken = ring.map(M.aufDemSchirm), decken = M.decken(), SCHRITT = 1.5;
    const xs = ecken.map((e) => e[0]), ys = ecken.map((e) => e[1]);
    const r = { l: Math.min(...xs), o: Math.min(...ys), r: Math.max(...xs), u: Math.max(...ys) };
    let alle = 0; const durch = {};
    for (let y = r.o + SCHRITT / 2; y < r.u; y += SCHRITT) for (let x = r.l + SCHRITT / 2; x < r.r; x += SCHRITT) {
      if (!imVieleck(x, y, ecken)) continue;
      alle++;
      const name = M.ueberPunkt(decken, x, y);
      if (name) durch[name] = (durch[name] || 0) + 1;
    }
    const prozent = (n) => (alle ? Math.round((1000 * n) / alle) / 10 : 0);
    return { rahmen: r, verdeckt: prozent(Object.values(durch).reduce((a, b) => a + b, 0)), durch: Object.fromEntries(Object.entries(durch).map(([name, n]) => [name, prozent(n)])) };
  };
  // Trifft ein Tipp hier die Karte (nicht Leiste, Knopf oder Griff)?
  M.karteFrei = (x, y) => {
    if (x < 2 || y < 2 || x > innerWidth - 2 || y > innerHeight - 2) return false;
    const e = document.elementFromPoint(x, y);
    return !!e && !!e.closest('#map') && !e.closest('.ed-griff, .ed-zwischen, .ed-dreh, .ed-breite, .vorschlag-nr, .maplibregl-ctrl');
  };
  // Eine freie Stelle mitten in einem Flurstück (Ring) – oder null
  M.freieStelleIn = (ring) => {
    const ecken = ring.map(M.aufDemSchirm), gut = [];
    const frei = (x, y) => imVieleck(x, y, ecken) && M.karteFrei(x, y);
    for (let y = 6; y < innerHeight; y += 6) for (let x = 6; x < innerWidth; x += 6) {
      if (frei(x, y) && frei(x - 12, y) && frei(x + 12, y) && frei(x, y - 12) && frei(x, y + 12)) gut.push([x, y]);
    }
    return gut.length ? gut[Math.floor(gut.length / 2)] : null;
  };

  // --- Abgeschnittene Texte ----------------------------------------------
  // Verglichen wird der Rahmen des Texts selbst mit seinem Kasten und mit
  // jedem Kasten darum, der Überstehendes abschneidet (overflow). So zählt
  // ein unsichtbarer Rand, der nur die Tippfläche vergrößert, nicht mit. Was
  // sich herrollen lässt (die Reihe der Typen), ist nicht abgeschnitten.
  // Senkrecht zählt erst, was mehr als 4 Bildpunkte übersteht: Der Rahmen
  // eines Texts ist etwas höher als seine Zeile.
  M.abgeschnitten = (wurzeln) => {
    const funde = [];
    const wo = (el) => { const mitId = el.closest('[id]'); return el.id ? '#' + el.id : (mitId ? '#' + mitId.id + ' ' : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.split(' ')[0] : el.tagName.toLowerCase()); };
    for (const wurzel of wurzeln.filter(M.sichtbar)) for (const el of [wurzel, ...wurzel.querySelectorAll('*')]) {
      if (!M.sichtbar(el) || el.closest('svg, select') || el.closest('.nur-vorlesen')) continue;
      if (![...el.childNodes].some((k) => k.nodeType === Node.TEXT_NODE && k.textContent.trim())) continue;
      const bereich = document.createRange(); bereich.selectNodeContents(el);
      const text = bereich.getBoundingClientRect();
      for (let kasten = el; kasten; kasten = kasten.parentElement) {
        const stil = getComputedStyle(kasten), schneidet = stil.overflowX !== 'visible' || stil.overflowY !== 'visible';
        if (/auto|scroll/.test(stil.overflowX + stil.overflowY)) break; // lässt sich rollen
        if (kasten === el || schneidet) {
          const k = kasten.getBoundingClientRect();
          const seitlich = Math.max(text.right - k.right, k.left - text.left), senkrecht = Math.max(text.bottom - k.bottom, k.top - text.top);
          if (seitlich > 1 || senkrecht > 4) { funde.push({ wo: wo(el), text: M.kurz(el), fehlt: Math.round(Math.max(seitlich, senkrecht)), richtung: seitlich > 1 ? 'seitlich' : 'unten' }); break; }
        }
        if (kasten === wurzel) break;
      }
    }
    // Die Auswahl „Typ“ und der blasse Text im Namensfeld: Der Browser verrät
    // nicht, ob er sie kürzt – darum eine unsichtbare Kopie ohne
    // Höchstbreite daneben ausmessen.
    const typ = document.getElementById('ed-typ'), name = document.getElementById('ed-name');
    if (M.sichtbar(typ)) {
      const kopie = typ.cloneNode(false), wahl = document.createElement('option');
      wahl.text = typ.options[typ.selectedIndex] ? typ.options[typ.selectedIndex].text : ''; kopie.removeAttribute('id'); kopie.append(wahl);
      kopie.style.cssText = 'position:absolute;visibility:hidden;left:0;top:0;width:auto;max-width:none;min-width:0';
      typ.after(kopie); const braucht = kopie.getBoundingClientRect().width, hat = typ.getBoundingClientRect().width; kopie.remove();
      if (braucht > hat + 0.5) funde.push({ wo: '#ed-typ', text: wahl.text, fehlt: Math.round(braucht - hat), richtung: 'seitlich' });
    }
    if (M.sichtbar(name) && !name.value && name.placeholder) {
      const stil = getComputedStyle(name), kopie = document.createElement('span');
      kopie.textContent = name.placeholder; kopie.style.cssText = `position:absolute;visibility:hidden;white-space:nowrap;font:${stil.font}`;
      name.after(kopie); const braucht = kopie.getBoundingClientRect().width, hat = name.clientWidth - parseFloat(stil.paddingLeft) - parseFloat(stil.paddingRight); kopie.remove();
      if (braucht > hat + 0.5) funde.push({ wo: '#ed-name', text: name.placeholder, fehlt: Math.round(braucht - hat), richtung: 'seitlich' });
    }
    return funde;
  };
  // Welche Kästen lassen sich (senkrecht) rollen, und um wie viel?
  M.rollt = (wurzeln) => wurzeln.filter(M.sichtbar).flatMap((w) => [w, ...w.querySelectorAll('*')]).filter((el) => M.sichtbar(el) && /auto|scroll/.test(getComputedStyle(el).overflowY) && el.scrollHeight - el.clientHeight > 1)
    .map((el) => ({ wo: el.id ? '#' + el.id : '.' + String(el.className).split(' ')[0], um: el.scrollHeight - el.clientHeight }));

  // --- Tippflächen --------------------------------------------------------
  // Von der Mitte aus nach links, rechts, oben und unten tasten: Wie weit
  // trifft ein Tipp noch dieses Element? So zählen unsichtbare Ränder mit,
  // und Nachbarn, die darüber liegen, nicht. (Höchstens 40 Bildpunkte je
  // Richtung – mehr braucht es für „mindestens 44“ nicht.)
  M.tippflaeche = (el) => {
    const r = el.getBoundingClientRect(), mx = r.left + r.width / 2, my = r.top + r.height / 2;
    const trifft = (x, y) => { const e = document.elementFromPoint(x, y); return !!e && (e === el || el.contains(e)); };
    if (!trifft(mx, my)) return null;
    const weit = (dx, dy) => { let n = 0; while (n < 40 && trifft(mx + dx * (n + 1), my + dy * (n + 1))) n++; return n; };
    return { b: weit(-1, 0) + weit(1, 0) + 1, h: weit(0, -1) + weit(0, 1) + 1 };
  };
  // Alle Bedienelemente aus „wahl“: welche sind kleiner als „mindestens“, bei
  // welchen trifft ein Tipp auf die Mitte etwas anderes? Gleichartige
  // (Typen-Knöpfe, Ecken) stehen zusammen: die kleinste, und wie viele.
  M.tippflaechen = (wahl, mindestens) => {
    const art = (el) => el.classList.contains('chip') ? 'Typ-Knöpfe' : el.classList.contains('vorschlag-nr') ? 'Schilder' : el.classList.contains('maplibregl-ctrl-zoom-in') ? 'Karte „+“' : el.classList.contains('maplibregl-ctrl-zoom-out') ? 'Karte „−“' : el.closest('.maplibregl-ctrl-attrib') ? 'Karte „ⓘ“' : M.griffArt(el) || (el.id ? '#' + el.id : el.closest('.gaerten__liste') ? 'Liste: ' + M.kurz(el).replace(/^.*geändert.*$/, 'Garten') : el.closest('[id]') ? '#' + el.closest('[id]').id + ': ' + (M.kurz(el) || el.tagName.toLowerCase()) : M.kurz(el));
    const klein = {}, verdeckt = {};
    let gesamt = 0;
    for (const el of [...document.querySelectorAll(wahl)].filter(M.sichtbar)) {
      const r = el.getBoundingClientRect(), mx = r.left + r.width / 2, my = r.top + r.height / 2;
      if (r.width < 1 || mx < 0 || my < 0 || mx > innerWidth || my > innerHeight) continue; // nicht im Bild
      let weggerollt = false; // in einem rollbaren Kasten außerhalb des Sichtbaren?
      for (let k = el.parentElement; k; k = k.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(k).overflowX + getComputedStyle(k).overflowY)) { const q = k.getBoundingClientRect(); if (mx < q.left || mx > q.right || my < q.top || my > q.bottom) weggerollt = true; }
      if (weggerollt) continue;
      gesamt++;
      const name = art(el), t = M.tippflaeche(el);
      if (!t) verdeckt[name] = (verdeckt[name] || 0) + 1;
      else if (Math.min(t.b, t.h) < mindestens) { const k = (klein[name] = klein[name] || { b: 999, h: 999, zahl: 0 }); k.b = Math.min(k.b, t.b); k.h = Math.min(k.h, t.h); k.zahl++; }
    }
    return { gesamt, klein: Object.entries(klein).map(([wo, k]) => ({ wo, ...k })), verdeckt: Object.entries(verdeckt).map(([wo, zahl]) => ({ wo, zahl })) };
  };
  M.griffArt = (el) => (el.classList.contains('ed-griff--etikett') ? 'Pille' : el.classList.contains('ed-griff--radius') ? 'Größe' : el.classList.contains('ed-griff--move') ? 'Verschieben' : el.classList.contains('ed-griff') ? 'Ecke' : el.classList.contains('ed-zwischen') ? 'Zwischenpunkt' : el.classList.contains('ed-dreh') ? 'Drehen' : el.classList.contains('ed-breite') ? 'Breite' : null);

  // --- Zeilen -------------------------------------------------------------
  M.zeilen = (el) => { if (!M.sichtbar(el) || !el.textContent.trim()) return 0; const s = getComputedStyle(el), hoehe = parseFloat(s.lineHeight) || parseFloat(s.fontSize) * 1.2; return Math.round(el.getBoundingClientRect().height / hoehe); };
  // In wie vielen Reihen stehen diese Knöpfe?
  M.reihen = (els) => { const oben = []; els.filter(M.sichtbar).forEach((e) => { const y = e.getBoundingClientRect().top; if (!oben.some((o) => Math.abs(o - y) < 6)) oben.push(y); }); return oben.length; };

  // Warten, bis alles ruht: mindestens „mindestens“ ms – und danach, bis sich
  // „ruhig“ ms lang nichts mehr bewegt hat (Leiste, Knöpfe, Etiketten,
  // Griffe, die Karte selbst). Rückgabe: true – oder false nach 8 Sekunden.
  M.ruhe = async (mindestens, ruhig) => {
    const schlaf = (ms) => new Promise((f) => setTimeout(f, ms));
    const lage = () => {
      const k = window.__messKarte, m = k && k.getCenter();
      const els = document.querySelectorAll('#ed-toolbar, #ed-toolbar button, #bilanz, #bilanz button, .maplibregl-marker, .maplibregl-ctrl, #gp-panel, #gp-panel button, .search, #gaerten, #search-results, #rueckfrage, #rueckfrage button');
      return (k ? [m.lng.toFixed(8), m.lat.toFixed(8), k.getZoom().toFixed(4), k.isMoving()].join() : '') + [...els].filter(M.sichtbar).map((el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map((z) => z.toFixed(1)).join(); }).join(';');
    };
    const anfang = performance.now();
    await schlaf(mindestens);
    let alt = lage(), seit = performance.now();
    while (performance.now() - anfang < 8000) {
      await schlaf(50);
      const neu = lage();
      if (neu !== alt) { alt = neu; seit = performance.now(); } else if (performance.now() - seit >= ruhig) return true;
    }
    return false;
  };
}

// -------------------------------------------------------------------------
// 5. Die Messung im Editor (läuft in der Seite)
// -------------------------------------------------------------------------
// ecken: das Grundstück (Südwest, Südost, Nordost, Nordwest) als Orte; b, t:
// seine Breite und Tiefe in Metern.
function messeEditor({ ecken, b, t, mindestens }) {
  const M = window.__mess, $ = (id) => document.getElementById(id);
  const rund = (z) => Math.round(z * 10) / 10;
  const leisteEl = $('ed-toolbar'), bilanzEl = $('bilanz');
  const decken = M.decken();

  // --- Das Grundstück -----------------------------------------------------
  const [sw, so, , nw] = ecken.map(M.aufDemSchirm);
  const breite = Math.hypot(so[0] - sw[0], so[1] - sw[1]), hoehe = Math.hypot(nw[0] - sw[0], nw[1] - sw[1]);
  const anteil = M.verdeckterAnteil(ecken);
  // Seine Südkante: Welcher Anteil liegt frei? (Dort liegt am Handy die
  // Leiste – und dort stehen oft Beete, Hecken und Zäune.)
  let suedFrei = 0; const PUNKTE = 400;
  for (let i = 0; i < PUNKTE; i++) { const f = (i + 0.5) / PUNKTE; if (!M.ueberPunkt(decken, sw[0] + (so[0] - sw[0]) * f + (nw[0] - sw[0]) * 0.002, sw[1] + (so[1] - sw[1]) * f + (nw[1] - sw[1]) * 0.002)) suedFrei++; }
  const grundstueck = { breite: rund(breite), hoehe: rund(hoehe), pxJeMeter: Math.round((breite / b) * 100) / 100, verdeckt: anteil.verdeckt, durch: anteil.durch, suedkanteVerdeckt: rund(100 - (100 * suedFrei) / PUNKTE) };

  // --- Griffe, Pille, Seitenlängen, Schild ---------------------------------
  const dinge = (wahl) => [...document.querySelectorAll(wahl)].filter(M.sichtbar).map((el) => { const r = M.rahmen(el); return { el, r, durch: M.verdecktVon(decken, r) }; });
  const zusammen = (liste, name) => { const z = {}; liste.forEach((d) => { const k = name(d); z[k] = (z[k] || 0) + 1; }); return z; };
  const griffe = dinge('.ed-griff, .ed-zwischen, .ed-dreh, .ed-breite');
  const griffVerdeckt = griffe.filter((d) => d.durch.length);
  const nichtTreffbar = griffe.filter((d) => { const e = document.elementFromPoint((d.r.l + d.r.r) / 2, (d.r.o + d.r.u) / 2); return !e || !(e === d.el || d.el.contains(e) || e.closest('.ed-griff, .ed-zwischen, .ed-dreh, .ed-breite')); });
  const einzeln = (art) => { const d = griffe.find((g) => M.griffArt(g.el) === art); return d ? { rahmen: M.liste(d.r), ...(art === 'Pille' ? { text: M.kurz(d.el) } : {}), durch: d.durch } : null; };
  // Seitenlängen: die des Grundstücks tragen ein Merkmal (siehe oeffneGarten)
  const seiten = dinge('.masslabel:not(.masslabel--wert):not(.masslabel--flaeche)');
  const nachArt = (liste) => ({ gesamt: liste.length, verdeckt: liste.filter((d) => d.durch.length).map((d) => ({ text: M.kurz(d.el), durch: d.durch })) });
  const etiketten = nachArt(dinge('.masslabel--wert:not(.ed-griff)'));
  const schilder = dinge('.vorschlag-nr');
  const gezeigt = schilder.find((d) => d.el.classList.contains('ist-gezeigt'));

  // --- Leiste und Bilanz ----------------------------------------------------
  const chips = [...document.querySelectorAll('#ed-chips .chip')].filter(M.sichtbar), chipReihe = M.rahmen($('ed-chips'));
  const leiste = M.sichtbar(leisteEl) ? {
    knopfreihen: M.reihen([...document.querySelectorAll('.toolbar__actions button')]),
    knoepfe: [...document.querySelectorAll('.toolbar__actions button, #ed-pruefkarte button')].filter(M.sichtbar).map(M.kurz),
    hinweis: M.sichtbar($('ed-hint')) ? $('ed-hint').textContent.trim() : '', hinweisZeilen: M.zeilen($('ed-hint')),
    typKnoepfe: chips.length, typKnoepfeGanz: chipReihe ? chips.filter((c) => { const r = M.rahmen(c); return r.l >= chipReihe.l - 0.5 && r.r <= chipReihe.r + 0.5; }).length : 0,
  } : null;
  const bilanz = M.sichtbar(bilanzEl) ? { offen: $('bilanz-kopf').getAttribute('aria-expanded') === 'true', text: M.kurz($('bilanz-kopf')) } : null;

  return {
    fenster: [innerWidth, innerHeight],
    rahmen: {
      leiste: M.liste(M.rahmen(leisteEl)), bilanz: M.liste(M.rahmen(bilanzEl)),
      zurueck: M.liste(M.rahmen($('ed-zurueck'))), vor: M.liste(M.rahmen($('ed-vor'))), plan: M.liste(M.rahmen($('ed-plan'))),
      zoom: M.liste(M.rahmen(document.querySelector('.maplibregl-ctrl-group'))), quelle: M.liste(M.rahmen(document.querySelector('.maplibregl-ctrl-attrib'))),
      grundstueck: M.liste(anteil.rahmen),
    },
    grundstueck, leiste, bilanz,
    objekt: M.sichtbar($('ed-typ')) ? { typ: $('ed-typ').value, pille: einzeln('Pille'), drehen: einzeln('Drehen'), breite: einzeln('Breite') } : null,
    griffe: { gesamt: griffe.length, verdeckt: griffVerdeckt.length, verdecktArten: zusammen(griffVerdeckt, (d) => M.griffArt(d.el) + ' unter ' + d.durch.join('+')), nichtTreffbar: nichtTreffbar.length, nichtTreffbarArten: zusammen(nichtTreffbar, (d) => M.griffArt(d.el)) },
    seitenObjekt: nachArt(seiten.filter((d) => !d.el.dataset.messGrundstueck)), seitenGrundstueck: nachArt(seiten.filter((d) => d.el.dataset.messGrundstueck)),
    etiketten,
    schild: gezeigt ? { text: M.kurz(gezeigt.el), rahmen: M.liste(gezeigt.r), durch: gezeigt.durch } : null,
    schilderVerdeckt: schilder.filter((d) => d.durch.length).length, schilder: schilder.length,
    abgeschnitten: M.abgeschnitten([leisteEl, bilanzEl]),
    rollt: M.rollt([leisteEl, bilanzEl]),
    tippflaechen: M.tippflaechen('#ed-toolbar button, #ed-toolbar select, #ed-toolbar input, #bilanz button, #ed-zurueck, #ed-vor, #ed-plan, .ed-griff, .ed-zwischen, .ed-dreh, .ed-breite, .vorschlag-nr, .maplibregl-ctrl button, .maplibregl-ctrl summary', mindestens),
  };
}

// -------------------------------------------------------------------------
// 6. Eine Seite, und wie man den Editor in jeden Zustand bringt
// -------------------------------------------------------------------------
// Geht ein Zustand gar nicht (etwa weil das Beet unter der Leiste liegt und
// sich nicht antippen lässt), ist das kein Fehler des Skripts, sondern ein
// Ergebnis: Es steht mit dem Grund in der Tabelle.
class NichtErreichbar extends Error {}

// Die App verrät nach außen nicht, wo die Karte steht. Damit die Messung auf
// den Bildpunkt genau weiß, wo das Grundstück liegt, hängt das Skript an die
// ausgelieferte Datei main.js eine Zeile an, die ihm die Karte zeigt – nur im
// Browser der Messung, nicht im Projekt. (Dafür muss die App vom Dev-Server
// kommen; gebaut heißt die Datei anders.)
async function karteMitlesen(page) {
  await page.route((url) => url.pathname.endsWith('/src/main.js'), async (r) => {
    const antwort = await r.fetch();
    await r.fulfill({ response: antwort, body: (await antwort.text()) + '\n;window.__messKarte = map; // nur für werkzeuge/handy-messen.cjs\n' });
  });
}

// Meldungen des Browsers, die ohne Netz dazugehören und kein Fehler der App sind
const harmlos = (text) => /Failed to load resource|net::ERR_|WebGL|GPU stall/.test(text);

async function neueSeite(browser, geraet, adresse, { kataster, speicher }) {
  const ctx = await browser.newContext({
    viewport: { width: geraet.b, height: geraet.h }, reducedMotion: 'reduce',
    ...(geraet.handy ? { deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: devices['iPhone 13'].userAgent } : {}),
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(6000);
  page.adresse = adresse;
  page.geraet = geraet;
  page.fehler = [];
  page.on('pageerror', (e) => page.fehler.push('Seitenfehler: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !harmlos(m.text())) page.fehler.push('Konsole: ' + m.text().split('\n')[0].slice(0, 160)); });
  page.on('dialog', (d) => { page.fehler.push('Browser-Fenster: ' + d.message()); d.dismiss().catch(() => {}); });
  await dienste(page, { kataster });
  await karteMitlesen(page);
  await page.addInitScript(messHilfen);
  // Der Speicher ist bei jedem Laden wieder genau so gefüllt
  await page.addInitScript((gaerten) => { localStorage.clear(); gaerten.forEach((g) => localStorage.setItem('gruenriss:garten:' + g.id, JSON.stringify(g))); }, speicher);
  const cdp = geraet.raender ? await ctx.newCDPSession(page) : null;
  // Das Handy hinlegen: „wieGeraet“ in der Lage, die gemessen wird – sonst in
  // der anderen (dort ohne die Ränder: hochkant liegt die Seite in Safari
  // unter der Kamera-Aussparung und über dem Home-Balken)
  page.lege = async (wieGeraet) => {
    await page.setViewportSize(wieGeraet ? { width: geraet.b, height: geraet.h } : { width: geraet.h, height: geraet.b });
    if (cdp) await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: wieGeraet ? geraet.raender : {} });
  };
  await page.lege(true);
  page.tippe = (wahl) => (geraet.handy ? page.tap(wahl) : page.click(wahl));
  page.tippeAuf = (x, y) => (geraet.handy ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  return page;
}

// Warten, bis alles ruht (siehe M.ruhe)
async function ruhe(page, mindestens = 200) {
  if (!(await page.evaluate((m) => window.__mess.ruhe(m, 300), mindestens))) page.fehler.push('Die Seite kam nicht zur Ruhe');
}
const zuSehen = (page, wahl) => page.evaluate((w) => window.__mess.sichtbar(document.querySelector(w)), wahl);
// Playwright tippt auf die Mitte eines Knopfs und wartet, bis er dort zu
// treffen ist. Klappt das nicht: Was liegt im Weg? Seine Meldung nennt es in
// der Zeile „<button id="…"> … intercepts pointer events“. Steht darin nichts
// dergleichen, war nur der Rechner zu langsam – kein Ergebnis (null).
function wasImWeg(meldung) {
  if (/outside of the viewport/.test(meldung)) return 'nicht zu treffen – er liegt nicht im Bild';
  const zeile = meldung.split('\n').find((z) => z.includes('intercepts pointer events')), wer = zeile && /(id|class)="([^" ]+)/.exec(zeile);
  return wer ? `nicht zu treffen – seine Mitte liegt unter ${wer[1] === 'id' ? '#' : '.'}${wer[2]}` : null;
}

async function ladeSeite(page) {
  await page.goto(page.adresse);
  const da = await page.waitForFunction(() => !!window.__messKarte, null, { timeout: 30000 }).catch(() => null);
  if (!da) throw new Error('Die Karte ist nicht zu finden – zeigt die Adresse auf den Dev-Server („npm run dev“)?');
  const geist = await page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].some((f) => /Geist/.test(f.family) && f.status === 'loaded'); });
  if (!geist) throw new Error('Die Schrift Geist ist nicht geladen – die Maße wären falsch (ist node_modules ein echter Ordner?)');
}

// Einen Garten aus „Meine Gärten“ öffnen
async function oeffneGarten(page) {
  await ladeSeite(page);
  await page.tippe('.garten__oeffnen');
  await page.waitForFunction(() => !document.getElementById('ed-toolbar').hidden && document.querySelectorAll('.masslabel').length >= 4);
  // Das Flugdatum kommt vom (nachgestellten) Dienst – darauf warten
  await page.waitForFunction(() => /Luftbild vom/.test(document.getElementById('luftbild-text').textContent));
  await ruhe(page, 300);
  // Die ersten vier Etiketten ohne besondere Klasse sind die Seitenlängen des
  // Grundstücks (noch ist nichts ausgewählt): merken – später kommen die des
  // ausgewählten Objekts dazu.
  await page.evaluate(() => [...document.querySelectorAll('.masslabel:not(.masslabel--wert):not(.masslabel--flaeche)')].forEach((e) => (e.dataset.messGrundstueck = '1')));
}

const aufDemSchirm = (page, stelle) => page.evaluate((ort) => window.__mess.aufDemSchirm(ort), lngLat(stelle));
const karteFrei = (page, [x, y]) => page.evaluate(([a, b]) => window.__mess.karteFrei(a, b), [x, y]);

// Ein Objekt antippen: die erste freie Stelle aus der Liste
async function waehleObjekt(page, stellen, typ) {
  const getroffen = [];
  for (const stelle of stellen) {
    const punkt = await aufDemSchirm(page, stelle);
    if (!(await karteFrei(page, punkt))) continue;
    await page.tippeAuf(...punkt);
    await ruhe(page);
    const was = (await zuSehen(page, '#ed-eigenschaften')) ? await page.inputValue('#ed-typ') : 'nichts';
    if (was === typ) return;
    getroffen.push(was);
    await page.keyboard.press('Escape'); // etwas anderes getroffen: weg damit
    await ruhe(page);
  }
  throw new NichtErreichbar(getroffen.length ? `nicht zu treffen – getroffen wurde: ${getroffen.join(', ')}` : 'nicht antippbar – liegt ganz unter der Bedienung');
}

// Einen Typ in der Reihe wählen (am Handy lässt sie sich wischen: der Knopf
// rückt erst in die Mitte, damit der Tipp nicht auf den Rand-Pfeil trifft)
async function waehleTyp(page, typ) {
  await page.evaluate((t) => document.querySelector(`.chip[data-typ="${t}"]`).scrollIntoView({ inline: 'center', block: 'nearest' }), typ);
  await ruhe(page, 100);
  await page.tippe(`.chip[data-typ="${typ}"]`);
  await ruhe(page);
  if (!(await page.evaluate((t) => { const c = document.querySelector('.chip.is-active'); return !!c && c.dataset.typ === t; }, typ))) throw new NichtErreichbar(`Typ „${typ}“ ließ sich nicht wählen`);
}

// Eine Ecke setzen: an der gewünschten Stelle – liegt sie unter der Leiste,
// so weit nördlich davon, bis die Karte frei ist
async function setzePunkt(page, g, [x, y]) {
  for (let n = y; n < g.t; n += g.t / 20) {
    const punkt = await aufDemSchirm(page, [x, n]);
    if (await karteFrei(page, punkt)) { await page.tippeAuf(...punkt); await ruhe(page); return; }
  }
  throw new NichtErreichbar('keine freie Stelle zum Zeichnen');
}

// Von mehreren Texten den einsetzen, mit dem das Element am höchsten wird
const setzeHoechsten = (page, id, texte) => page.evaluate(({ id, texte }) => {
  const el = document.getElementById(id);
  let bester = texte[0], hoch = -1;
  for (const t of texte) { el.textContent = t; if (el.scrollHeight > hoch) { hoch = el.scrollHeight; bester = t; } }
  el.textContent = bester;
  return bester;
}, { id, texte });

// Die Texte der App (aus ihren eigenen Bausteinen gelesen, damit die Messung
// auch nach einer Änderung mit den richtigen rechnet)
let T = null;
async function ladeTexte() {
  if (T) return T;
  const lade = (datei) => import(pathToFileURL(path.join(PROJEKT, 'src', datei)).href);
  const V = await lade('vorschlaege.js'), FV = await lade('flaechenvorschlaege.js');
  // Welche Hinweise kann die Leiste in Ruhe zeigen? Die einzelnen – und zwei
  // Sätze hintereinander (Bäume und Hecken, dann Rasen und Wege), aber nur,
  // wenn sie zusammen nicht länger sind als der längste einzelne von Teil A
  // (hinweiseZusammen in editor.js; dieselbe Regel wie im Test „zeichnen“,
  // Teil 90).
  const laengster = Math.max(...V.LAENGSTE_TEXTE.leiste.map((t) => t.length));
  const einzeln = [...new Set([...V.LAENGSTE_TEXTE.leiste, V.LEISTE.nichtsGefunden(3), V.LEISTE.offen(9), V.LEISTE.allesGeprueft(3, 2), ...FV.LAENGSTE_TEXTE.leiste])];
  const doppelt = einzeln.flatMap((x) => FV.LAENGSTE_TEXTE.leiste.map((y) => x + ' ' + y)).filter((t) => t.length <= laengster);
  T = { V, FV, einzeln, doppelt };
  return T;
}

// „Vorschläge prüfen (n)“ antippen
async function oeffnePruefung(page) {
  await page.tippe('#ed-pruefen');
  await page.waitForFunction(() => window.__mess.sichtbar(document.getElementById('ed-pruefkarte')));
  await ruhe(page, 300);
}
// Die Prüf-Karte mit ihren längsten Texten füllen – wie es der Editor beim
// Ausmessen seiner Leiste tut (missMitLaengstenTexten in vorschlagkarte.js):
// je Zeile der Text, mit dem sie am höchsten wird, und alle Knöpfe.
async function laengstePruefkarte(page, teilB) {
  const { V, FV } = await ladeTexte(), L = teilB ? FV.LAENGSTE_TEXTE : V.LAENGSTE_TEXTE;
  await page.evaluate(({ titel, stand, nummer, alle }) => {
    const $ = (id) => document.getElementById(id), zeile = document.querySelector('.pruefkarte__titelzeile');
    $('pk-nummer').textContent = nummer;
    $('pk-alle').textContent = alle; $('pk-alle').hidden = false; $('pk-ueberspringen').hidden = false;
    $('pk-stand').textContent = stand;
    const setze = (t) => { const ende = t.search(/,| laut /), typ = ende < 0 ? t : t.slice(0, ende); $('pk-typ').textContent = typ; $('pk-rest').textContent = t.slice(typ.length); };
    let bester = titel[0], hoch = -1;
    for (const t of titel) { setze(t); const h = zeile.getBoundingClientRect().height + $('pk-typ').parentElement.getBoundingClientRect().width / 10000; if (h > hoch) { hoch = h; bester = t; } }
    setze(bester);
  }, { titel: L.titel, stand: [...L.stand].sort((a, b) => b.length - a.length)[0], nummer: V.etikett({ rang: teilB ? 60 : 200 }), alle: V.KNOEPFE.alle(10) });
  const begruendung = await setzeHoechsten(page, 'pk-begruendung', L.begruendung);
  // Die Statuszeile von Teil B hat eine kurze Form: Sie gilt, wo die normale
  // nicht in eine Zeile passt
  let status = await setzeHoechsten(page, 'pk-status', L.status);
  if (teilB && (await page.evaluate(() => window.__mess.zeilen(document.getElementById('pk-status')))) > 1) status = await setzeHoechsten(page, 'pk-status', L.statusSchmal);
  await ruhe(page);
  return `Prüf-Karte mit den längsten Texten: „${begruendung}“ / „${status}“`;
}

// Den Zauberstab wählen – und mit „tippen“ in den Rasen tippen und auf die
// umfahrene Fläche warten
async function zauberstab(page, g, tippen) {
  const { FV } = await ladeTexte();
  await waehleTyp(page, 'rasen');
  await page.tippe('#ed-form-zauber');
  await page.waitForFunction((t) => document.getElementById('ed-hint').textContent.trim() === t, FV.LEISTE.zStart, { timeout: 15000 });
  await ruhe(page);
  if (!tippen) return;
  for (const stelle of g.stellen.rasen) {
    const punkt = await aufDemSchirm(page, stelle);
    if (!(await karteFrei(page, punkt))) continue;
    await page.tippeAuf(...punkt);
    await page.waitForFunction((t) => !document.querySelector('.zauber-warte') && document.getElementById('ed-hint').textContent.trim() !== t, FV.LEISTE.zStart, { timeout: 30000 });
    await ruhe(page);
    if (await zuSehen(page, '#ed-uebernehmen')) return;
  }
  throw new NichtErreichbar('keine Fläche für den Zauberstab gefunden');
}

// Je Zustand: hinbringen; Rückgabe: was zu sehen ist (kurz, für die Tabelle)
const HINWEIS = (page) => page.evaluate(() => document.getElementById('ed-hint').textContent.trim());
const ZUSTAND = {
  ruhe: async () => 'gleich nach dem Öffnen',
  'ruhe-lang': async (page) => { const { einzeln, doppelt } = await ladeTexte(); const t = await setzeHoechsten(page, 'ed-hint', [...einzeln, ...doppelt]); await ruhe(page); return 'längster Hinweis: ' + t; },
  'ruhe-doppel': async (page) => { const { doppelt } = await ladeTexte(); if (!doppelt.length) throw new NichtErreichbar('zwei Sätze hintereinander kommen nicht mehr vor'); const t = await setzeHoechsten(page, 'ed-hint', doppelt); await ruhe(page); return 'längster Hinweis aus zwei Sätzen: ' + t; },
  'bilanz-umgeschaltet': async (page) => { await page.tippe('#bilanz-kopf'); await ruhe(page, 300); return (await page.getAttribute('#bilanz-kopf', 'aria-expanded')) === 'true' ? 'Bilanz aufgeklappt' : 'Bilanz zugeklappt'; },
  sommerbild: async (page) => {
    // Der Knopf steht nur in der aufgeklappten Bilanz; danach wieder zu wie
    // vorher – zugeklappt steht dann „Sommerbild 2024“ im Kopf
    const war = await page.getAttribute('#bilanz-kopf', 'aria-expanded');
    if (war !== 'true') { await page.tippe('#bilanz-kopf'); await ruhe(page, 300); }
    await page.tippe('#luftbild-sommer');
    await page.waitForFunction(() => document.getElementById('luftbild-sommer').getAttribute('aria-pressed') === 'true');
    await ruhe(page, 300);
    if ((await page.getAttribute('#bilanz-kopf', 'aria-expanded')) !== war) { await page.tippe('#bilanz-kopf'); await ruhe(page, 300); }
    return 'Sommerbild an: ' + (await page.evaluate(() => window.__mess.kurz(document.querySelector('.bilanz__unterzeile'))));
  },
  'zeichnen-rasen-start': async (page) => { await waehleTyp(page, 'rasen'); return 'Rasen gewählt, vor der ersten Ecke'; },
  'zeichnen-start': async (page) => { await waehleTyp(page, 'gewaechshaus'); return 'Gewächshaus gewählt, vor der ersten Ecke'; },
  'zeichnen-ecken': async (page, g) => { await waehleTyp(page, 'beet'); for (const s of g.stellen.ecken) await setzePunkt(page, g, s); if (!(await zuSehen(page, '#ed-finish'))) throw new NichtErreichbar('„Fläche fertig“ erscheint nicht'); return 'Beet frei gezeichnet, drei Ecken'; },
  'zeichnen-rechteck': async (page, g) => { await waehleTyp(page, 'beet'); await page.tippe('#ed-form-rechteck'); await ruhe(page); await setzePunkt(page, g, g.stellen.ecken[0]); return 'Beet als Rechteck, erste Ecke'; },
  'zeichnen-linie': async (page, g) => { await waehleTyp(page, 'zaun'); for (const s of g.stellen.linie) await setzePunkt(page, g, s); return 'Zaun, zwei Punkte'; },
  'baeume-setzen': async (page, g) => { await waehleTyp(page, 'baum'); await setzePunkt(page, g, g.stellen.baum[0]); return 'ein Baum gesetzt, der nächste kann kommen'; },
  'bearbeiten-gewaechshaus': async (page, g) => { await waehleObjekt(page, g.stellen.gewaechshaus, 'gewaechshaus'); return 'Gewächshaus angetippt'; },
  'bearbeiten-ecke': async (page, g) => {
    await waehleObjekt(page, g.stellen.gewaechshaus, 'gewaechshaus');
    const ecke = await page.evaluate(() => {
      for (const e of [...document.querySelectorAll('.ed-griff')].filter((x) => window.__mess.sichtbar(x) && window.__mess.griffArt(x) === 'Ecke')) { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; if (document.elementFromPoint(x, y) === e) return [x, y]; }
      return null;
    });
    if (!ecke) throw new NichtErreichbar('keine Ecke zu treffen');
    await page.tippeAuf(...ecke); await ruhe(page);
    if (!(await zuSehen(page, '#ed-ecke-weg'))) throw new NichtErreichbar('„Ecke löschen“ erscheint nicht');
    return 'eine Ecke angetippt („Ecke löschen“)';
  },
  'bearbeiten-beet-sued': async (page, g) => { await waehleObjekt(page, g.stellen.beetSued, 'beet'); return 'Beet am Südrand angetippt'; },
  'bearbeiten-beet-suedost': async (page, g) => { await waehleObjekt(page, g.stellen.beetSuedost, 'beet'); return 'Beet in der Südost-Ecke angetippt'; },
  'bearbeiten-zaun-sued': async (page, g) => { await waehleObjekt(page, g.stellen.zaunSued, 'zaun'); return 'Zaun an der Südgrenze angetippt'; },
  'bearbeiten-nachbarbaum': async (page, g) => { await waehleObjekt(page, g.stellen.nachbarbaum, 'nachbarbaum'); return 'Nachbarbaum angetippt'; },
  'zauberstab-start': async (page, g) => { await zauberstab(page, g, false); return 'Zauberstab gewählt: ' + (await HINWEIS(page)); },
  'zauberstab-vorschau': async (page, g) => { await zauberstab(page, g, true); return 'Vorschau: ' + (await HINWEIS(page)); },
  'zauberstab-lang': async (page, g) => { const { FV } = await ladeTexte(); await zauberstab(page, g, true); const t = await setzeHoechsten(page, 'ed-hint', FV.LAENGSTE_TEXTE.zauberstab); await ruhe(page); return 'Vorschau mit dem längsten Satz: ' + t; },
  pruefkarte: async (page) => { await oeffnePruefung(page); return PRUEFKARTE_TEXT(page); },
  'pruefkarte-hecke': async (page) => {
    await oeffnePruefung(page);
    for (let i = 0; i < 9 && !/^Hecke/.test(await page.textContent('#pk-typ')); i++) { if (!(await zuSehen(page, '#pk-ueberspringen'))) break; await page.tippe('#pk-ueberspringen'); await ruhe(page, 300); }
    if (!/^Hecke/.test(await page.textContent('#pk-typ'))) throw new NichtErreichbar('keine Hecke unter den Vorschlägen');
    return PRUEFKARTE_TEXT(page);
  },
  // Die Prüf-Karte (mit der Hecke, wenn es eine gibt) in der anderen Lage
  // geöffnet, dann gedreht
  'pruefkarte-gedreht': async (page, g) => {
    await page.lege(false);
    await oeffneGarten(page);
    if (g.kurz === 'nachbar') await oeffnePruefung(page); else await ZUSTAND['pruefkarte-hecke'](page);
    await page.lege(true);
    await ruhe(page, 1000);
    return 'gedreht: ' + (await PRUEFKARTE_TEXT(page));
  },
  'pruefkarte-lang': async (page) => { await oeffnePruefung(page); return laengstePruefkarte(page, false); },
  'pruefkarte-aendern': async (page) => { await oeffnePruefung(page); const was = await page.textContent('#pk-typ'); await page.tippe('#pk-aendern'); await ruhe(page, 300); return `„Ändern“: ${was}`; },
  'suche-laeuft': async (page) => {
    page.katasterHaengt = true;
    await page.tippe((await zuSehen(page, '#ed-ergaenzen')) ? '#ed-ergaenzen' : '#ed-auto');
    await ruhe(page, 300);
    return 'Suche läuft: ' + (await HINWEIS(page));
  },
};
const PRUEFKARTE_TEXT = (page) => page.evaluate(() => ['pk-nummer', 'pk-typ', 'pk-rest'].map((id) => document.getElementById(id).textContent).join(' ').replace(' ,', ','));
// Teil B der Prüfung (Rasen und Wege) – im Garten „breit-b“ beginnt sie damit
ZUSTAND['pruefkarte-b'] = ZUSTAND.pruefkarte;
ZUSTAND['pruefkarte-b-lang'] = async (page) => { await oeffnePruefung(page); return laengstePruefkarte(page, true); };
ZUSTAND['pruefkarte-b-aendern'] = ZUSTAND['pruefkarte-aendern'];
for (const wo of Object.keys(HECKEN)) ZUSTAND['bearbeiten-hecke-' + wo] = async (page, g) => { await waehleObjekt(page, g.stellen['hecke-' + wo], 'hecke'); return `Hecke (${wo}) angetippt`; };

// Ein Gerät mit einem Garten: jeden Zustand anfahren und messen
async function messeGarten(browser, geraet, g, zustaende, wunsch) {
  const page = await neueSeite(browser, geraet, wunsch.adresse, { kataster: 'editor', speicher: [g.daten] });
  const ergebnisse = [];
  for (const zustand of zustaende) {
    const satz = { geraet: geraet.kurz, garten: g.kurz, zustand };
    page.katasterHaengt = false;
    await page.lege(true);
    await oeffneGarten(page);
    try {
      satz.was = await ZUSTAND[zustand](page, g);
    } catch (e) {
      // „Nicht erreichbar“ ist ein Ergebnis – ebenso, wenn ein Knopf auch
      // nach 6 Sekunden nicht zu treffen war, weil etwas darüberliegt
      satz.nichtErreichbar = e instanceof NichtErreichbar ? e.message : wasImWeg(e.message);
      if (!satz.nichtErreichbar) throw e;
      await page.lege(true);
    }
    satz.masse = await page.evaluate(messeEditor, { ecken: g.ecken, b: g.b, t: g.t, mindestens: TIPPFLAECHE_MIN });
    if (wunsch.fotos) await page.screenshot({ path: path.join(wunsch.fotos, `${geraet.kurz}_${g.kurz}_${zustand}.jpg`), type: 'jpeg', quality: 80 });
    const fehler = [...page.fehler.splice(0), ...page.fremd.splice(0).map((u) => 'gesperrt: ' + u)];
    if (fehler.length) satz.fehler = fehler;
    ergebnisse.push(satz);
  }
  await page.context().close();
  return ergebnisse;
}

// -------------------------------------------------------------------------
// 7. Vor dem Editor: Liste, Suche mit Tastatur, Grundstückswahl, Rückfrage
// -------------------------------------------------------------------------
// Ein einziger Durchlauf je Gerät, so wie man das erste Mal zu seinem Garten
// kommt: „Meine Gärten“ ansehen, eine Adresse suchen, das Flurstück antippen,
// „Garten erfassen“ – dort fragt Grünriss nach, denn einer der Gärten im
// Speicher überschneidet sich mit der Auswahl.
const KATASTER_ORT = ([x, y]) => proj4('EPSG:25832', 'EPSG:4326', [KN.OST0 + x, KN.NORD0 + y]);
function gaertenFuerDieListe() {
  const flurstueck = (name) => { const f = KN.flurstueck(name); return { id: KN.WERTE[name].id, info: 'Flurstück ' + name, lage: name === 'A' ? KN.WERTE.A.lage : '', amtlicheFlaeche: KN.WERTE[name].amtlich, ring25832: f.ring.map(([x, y]) => [KN.OST0 + x, KN.NORD0 + y]) }; };
  const einer = (nr, name, b, t, objekte, mehr = {}) => { const g = garten('liste-' + nr, { name, b, t, objekte, ...mehr }).daten; g.geaendert -= nr * 86400000; return g; };
  const beide = einer(1, 'Beispielweg 5', 40, 30, objekteBreit());
  beide.flurstuecke = [flurstueck('A'), flurstueck('B')];
  return [
    beide,
    einer(2, 'Sehr-lange-Beispielstraße 123a', 40, 30, objekteBreit().slice(0, 4)),
    einer(3, 'Beispielweg 12', 7, 30, [], { teilA: teilABreit() }), // „7 Vorschläge offen“
    einer(4, 'Mein Garten', 12, 9, []),
    einer(5, 'Beispielweg 12 (2)', 80, 45, objekteBreit().slice(0, 1)),
  ];
}

// Die Messung vor dem Editor (läuft in der Seite). flurstuecke: Ringe der
// gewählten Flurstücke – oder nichts.
function messeDavor({ flurstuecke, mindestens }) {
  const M = window.__mess, $ = (id) => document.getElementById(id);
  const liste = $('gaerten-liste'), treffer = $('search-results'), panel = $('gp-panel'), frage = $('rueckfrage'), suche = document.querySelector('.search');
  // Ganz zu sehen? (4 Bildpunkte dürfen fehlen – das ist nur der leere Rand)
  const ganzIn = (r, k) => r.o >= k.o - 0.5 && r.u <= Math.min(k.u, innerHeight) + 4;
  // Einträge einer Liste: wo sie stehen, ob ganz zu sehen, und wie viel davon
  const eintraege = (kasten, wahl) => { const k = M.rahmen(kasten); return k ? [...kasten.querySelectorAll(wahl)].map((el) => { const r = M.rahmen(el); return { oben: Math.round(r.o), unten: Math.round(r.u), ganz: ganzIn(r, k), zuSehen: Math.max(0, Math.round(Math.min(r.u, k.u, innerHeight) - Math.max(r.o, k.o))) }; }) : null; };
  const etiketten = [...document.querySelectorAll('.masslabel')].filter(M.sichtbar).map((el) => M.verdecktVon(M.decken(), M.rahmen(el)));
  const sucheUnten = Math.max(0, ...[...suche.children].filter(M.sichtbar).map((el) => M.rahmen(el).u)), panelOben = M.sichtbar(panel) ? M.rahmen(panel).o : innerHeight;
  const wurzeln = [suche, panel, frage.open ? frage : null].filter(Boolean);
  return {
    fenster: [innerWidth, innerHeight],
    rahmen: { suchfeld: M.liste(M.rahmen(document.querySelector('.search__box'))), hinweis: M.liste(M.rahmen($('search-hint'))), gaertenKnopf: M.liste(M.rahmen($('gaerten-knopf'))), gaerten: M.liste(M.rahmen($('gaerten'))), gaertenListe: M.liste(M.rahmen(liste)), treffer: M.liste(M.rahmen(treffer)), bedienfeld: M.liste(M.rahmen(panel)), rueckfrage: frage.open ? M.liste(M.rahmen(frage)) : null },
    // So weit ließe sich die ganze Seite rollen (sollte 0 sein)
    seiteRollt: Math.max(0, document.scrollingElement.scrollHeight - innerHeight),
    gaerten: eintraege(liste, '.garten'), treffer: eintraege(treffer, '.results__item'),
    text: M.sichtbar(panel) ? { text: $('gp-text').textContent, zeilen: M.zeilen($('gp-text')), knoepfe: [...panel.querySelectorAll('button')].filter(M.sichtbar).map(M.kurz) } : null,
    frage: frage.open ? { titelZeilen: M.zeilen($('rueckfrage-titel')), textZeilen: M.zeilen($('rueckfrage-text')), knoepfe: [...frage.querySelectorAll('button')].filter(M.sichtbar).map((k) => ({ text: M.kurz(k), rahmen: M.liste(M.rahmen(k)), ganz: ganzIn(M.rahmen(k), M.rahmen(frage)) })) } : null,
    freieHoehe: Math.round(panelOben - sucheUnten), // Karte zwischen Suche und Bedienfeld
    flurstueck: flurstuecke ? flurstuecke.map((ring) => { const a = M.verdeckterAnteil(ring); return { rahmen: M.liste(a.rahmen), verdeckt: a.verdeckt, durch: a.durch }; }) : null,
    etiketten: { gesamt: etiketten.length, verdeckt: etiketten.filter((d) => d.length).length },
    abgeschnitten: M.abgeschnitten(wurzeln), rollt: M.rollt(wurzeln),
    tippflaechen: M.tippflaechen(frage.open ? '#rueckfrage button' : '.search button, .search input, #gp-panel button, .maplibregl-ctrl button', mindestens),
  };
}

// Für die Fotos: ein grauer Block dort, wo die Tastatur läge
const tastaturMalen = (page, hoehe, leiste) => page.evaluate(({ hoehe, leiste }) => {
  document.getElementById('mess-tastatur')?.remove();
  if (!hoehe) return;
  const k = document.createElement('div'); k.id = 'mess-tastatur';
  k.style.cssText = `position:fixed;left:0;right:0;bottom:0;height:${hoehe}px;z-index:999;pointer-events:none;background:rgba(120,126,136,.93);color:#fff;font:500 13px system-ui;display:flex;align-items:center;justify-content:center;box-shadow:0 -${leiste}px 0 rgba(120,126,136,.45)`;
  k.textContent = 'Tastatur (Annahme) – darüber die Safari-Leiste mit „Fertig“'; document.body.append(k);
}, { hoehe, leiste });

async function messeVorDemEditor(browser, geraet, wunsch) {
  const page = await neueSeite(browser, geraet, wunsch.adresse, { kataster: 'welt', speicher: gaertenFuerDieListe() });
  const ergebnisse = [], ringe = { A: KN.flurstueck('A').ring.map(KATASTER_ORT), B: KN.flurstueck('B').ring.map(KATASTER_ORT) };
  const miss = async (zustand, was, { flurstuecke = null, tastatur = 0 } = {}) => {
    const satz = { geraet: geraet.kurz, garten: '–', zustand, was };
    if (typeof was === 'string') satz.masse = await page.evaluate(messeDavor, { flurstuecke, mindestens: TIPPFLAECHE_MIN });
    if (tastatur) {
      // Was bleibt über der Tastatur zu sehen? – ohne und mit der Leiste von Safari
      const zahl = (liste, sicht) => (liste ? liste.filter((e) => e.unten <= sicht).length : null);
      satz.tastatur = Object.fromEntries([['ohneLeiste', geraet.h - tastatur], ['mitLeiste', geraet.h - tastatur - TASTATUR_LEISTE]].map(([name, sicht]) => [name, { sicht, trefferGanz: zahl(satz.masse.treffer, sicht), gaertenGanz: zahl((satz.masse.gaerten || []).filter((g) => g.ganz), sicht) }]));
    }
    if (wunsch.fotos) { if (tastatur) await tastaturMalen(page, tastatur, TASTATUR_LEISTE); await page.screenshot({ path: path.join(wunsch.fotos, `davor_${geraet.kurz}_${zustand}.png`) }); if (tastatur) await tastaturMalen(page, 0); }
    const fehler = [...page.fehler.splice(0), ...page.fremd.splice(0).map((u) => 'gesperrt: ' + u)];
    if (fehler.length) satz.fehler = fehler;
    ergebnisse.push(satz);
  };
  const tippeIn = async (name) => {
    const punkt = await page.evaluate((ring) => window.__mess.freieStelleIn(ring), ringe[name]);
    if (!punkt) throw new NichtErreichbar(`Flurstück ${name} liegt nirgends frei`);
    await page.waitForTimeout(700); // (zwei Tipps kurz nacheinander zählten als Doppeltipp)
    await page.tippeAuf(...punkt);
  };
  const warteAufText = (muster) => page.waitForFunction((m) => new RegExp(m).test(document.getElementById('gp-text').textContent), muster, { timeout: 10000 });
  const bedienfeld = () => page.textContent('#gp-text');

  const gehtNicht = (zustand, e) => { const grund = e instanceof NichtErreichbar ? e.message : wasImWeg(e.message); if (!grund) throw e; ergebnisse.push({ geraet: geraet.kurz, garten: '–', zustand, nichtErreichbar: grund }); };

  await ladeSeite(page); await ruhe(page, 500);
  await miss('gaerten-liste', 'Start mit fünf Gärten');
  // Die Suche mit Tastatur: Sie legt sich über die Seite (so macht es Safari)
  await page.tippe('#search-input'); await ruhe(page);
  await miss('suche-start', 'ins Suchfeld getippt, noch nichts eingegeben', { tastatur: geraet.tastatur });
  // (Mit Enter: Schon beim Tippen sucht Grünriss nicht, siehe docs/karte-und-grundstueck.md)
  await page.keyboard.type('Beispielweg 5'); await page.keyboard.press('Enter');
  await page.waitForSelector('.results__item'); await ruhe(page, 300);
  await miss('suche-treffer', 'fünf Treffer', { tastatur: geraet.tastatur });
  // … oder die Seite wird niedriger (andere Browser)
  if (geraet.tastatur) {
    await page.setViewportSize({ width: geraet.b, height: geraet.h - geraet.tastatur }); await ruhe(page, 300);
    await miss('suche-treffer-niedrig', 'fünf Treffer, die Seite ist um die Tastatur niedriger');
    await page.setViewportSize({ width: geraet.b, height: geraet.h }); await ruhe(page, 300);
  }

  // Die Grundstückswahl
  await page.tippe('.results__item');
  await page.waitForFunction(() => !window.__messKarte.isMoving(), null, { timeout: 30000 }); await ruhe(page, 800);
  await miss('wahl-bereit', await bedienfeld(), { flurstuecke: [ringe.A] });
  await page.tippe('#gp-aktion'); await warteAufText('^Tippe'); await ruhe(page, 500);
  await miss('wahl-tippen', await bedienfeld(), { flurstuecke: [ringe.A] });
  await tippeIn('A'); await warteAufText('^1 Flurstück gewählt'); await ruhe(page, 500);
  await miss('wahl-gewaehlt', await bedienfeld(), { flurstuecke: [ringe.A] });
  try {
    await tippeIn('B'); await warteAufText('^2 Flurstücke gewählt'); await ruhe(page, 500);
    await miss('wahl-zwei', await bedienfeld(), { flurstuecke: [ringe.A, ringe.B] });
    await tippeIn('B'); await warteAufText('^1 Flurstück gewählt'); await ruhe(page, 500);
  } catch (e) { gehtNicht('wahl-zwei', e); }
  // Der längste Text des Bedienfelds (eingesetzt): kein Flurstück getroffen
  const vorher = await bedienfeld();
  await page.evaluate((t) => { document.getElementById('gp-text').textContent = t; }, 'Hier wurde kein Flurstück gefunden. Bitte direkt auf das Grundstück tippen.'); await ruhe(page);
  await miss('wahl-daneben', await bedienfeld(), { flurstuecke: [ringe.A] });
  await page.evaluate((t) => { document.getElementById('gp-text').textContent = t; }, vorher);
  await page.waitForTimeout(700); await page.tippe('#gp-aktion'); await warteAufText('übernommen'); await ruhe(page, 800);
  await miss('wahl-fertig', await bedienfeld(), { flurstuecke: [ringe.A] });
  await page.tippe('#gp-panel button:has-text("Garten erfassen")');
  await page.waitForFunction(() => document.getElementById('rueckfrage').open); await ruhe(page, 500);
  await miss('rueckfrage', await page.textContent('#rueckfrage-titel'));
  await page.context().close();
  return ergebnisse;
}

// -------------------------------------------------------------------------
// 8. Die Tabelle
// -------------------------------------------------------------------------
const zeichen = (text) => [...String(text)].length;
const spalten = (zeilen) => {
  const breiten = zeilen[0].map((_, i) => Math.max(...zeilen.map((z) => zeichen(z[i]))));
  return zeilen.map((z) => z.map((w, i) => String(w) + ' '.repeat(breiten[i] - zeichen(w))).join('  ').trimEnd()).join('\n');
};
const zahl = (z) => String(z).replace('.', ',');
const ganz = (z) => String(Math.round(z));
const schluessel = (s) => [s.geraet, s.garten, s.zustand].join('|');
const anteilText = (g) => zahl(g.verdeckt) + ' %' + (g.verdeckt ? ' (' + Object.entries(g.durch).sort((a, b) => b[1] - a[1]).map(([n, p]) => `${n} ${zahl(p)}`).join(', ') + ')' : '');
const mass = (b, h) => `${b >= 81 ? 'über 80' : b} × ${h >= 81 ? 'über 80' : h}`; // (weiter tastet M.tippflaeche nicht)
// Von … bis … – oder ein Wert, wenn alle gleich sind
const spanne = (werte) => { const w = werte.map(Math.round); return !w.length ? '–' : Math.min(...w) === Math.max(...w) ? ganz(w[0]) : `${Math.min(...w)}–${Math.max(...w)}`; };

// Die Werte eines Zustands im Editor, so wie sie in der Tabelle stehen
function werteEditor(s) {
  const m = s.masse, g = m.grundstueck;
  const lage = (r) => (r ? `${ganz(r[0])}/${ganz(r[1])}` : '–');
  const frei = (x) => (x ? (x.durch.length ? 'unter ' + x.durch.join('+') : 'frei') : '–');
  return {
    'Grundstück': `${ganz(g.breite)} × ${ganz(g.hoehe)}`,
    verdeckt: anteilText(g),
    'Südkante': zahl(g.suedkanteVerdeckt) + ' %',
    'Leiste hoch': m.rahmen.leiste ? ganz(m.rahmen.leiste[3]) : '–',
    'Knopfreihen': m.leiste ? ganz(m.leiste.knopfreihen) : '–',
    '„Rückgängig“': lage(m.rahmen.zurueck),
    '„Wiederholen“': lage(m.rahmen.vor),
    '„Plan ansehen“': lage(m.rahmen.plan),
    'Griffe verdeckt': m.griffe.gesamt ? `${m.griffe.verdeckt} von ${m.griffe.gesamt}` : '–',
    'nicht zu treffen': m.griffe.gesamt ? ganz(m.griffe.nichtTreffbar) : '–',
    'Pille': frei(m.objekt && m.objekt.pille),
    'Seitenlängen verdeckt': m.seitenObjekt.gesamt ? `${m.seitenObjekt.verdeckt.length} von ${m.seitenObjekt.gesamt}` : '–',
    'Schild': frei(m.schild),
    'Texte gekürzt': ganz(m.abgeschnitten.length),
  };
}

// Gleiches zusammenfassen: [[was, wo], …] → „was – wo, wo und 3 weitere“
function zusammengefasst(liste) {
  const z = new Map();
  liste.forEach(([was, wo]) => { if (!z.has(was)) z.set(was, new Set()); z.get(was).add(wo); });
  return [...z].map(([was, wo]) => `    ${was} – ${[...wo].slice(0, 6).join(', ')}${wo.size > 6 ? ` und ${wo.size - 6} weitere` : ''}`);
}
// Dasselbe für Tippflächen: je Art die kleinste, und in wie vielen Zuständen
function tippflaechenZeilen(saetze) {
  const klein = new Map();
  saetze.forEach((s) => s.masse.tippflaechen.klein.forEach((k) => {
    const e = klein.get(k.wo) || { b: 999, h: 999, zustaende: 0 };
    klein.set(k.wo, { b: Math.min(e.b, k.b), h: Math.min(e.h, k.h), zustaende: e.zustaende + 1 });
  }));
  return [...klein].sort((a, b) => Math.min(a[1].b, a[1].h) - Math.min(b[1].b, b[1].h)).map(([wo, k]) => `${wo} ${mass(k.b, k.h)} (${k.zustaende})`);
}
// Lange Aufzählungen auf Zeilen verteilen
function umbrochen(teile, breite = 150) {
  const zeilen = [];
  for (const t of teile) { if (zeilen.length && zeichen(zeilen[zeilen.length - 1]) + zeichen(t) < breite) zeilen[zeilen.length - 1] += ', ' + t; else zeilen.push('    ' + t); }
  return zeilen;
}

// Überblick: eine Zeile je Gerät
function ueberblick(geraete, saetze) {
  const kopf = ['Gerät', 'Fenster', 'Grundstück 40 × 30', 'verdeckt in Ruhe', 'am meisten verdeckt', 'Bilanz umgeschaltet', 'Griffe verdeckt', 'nicht herstellbar', 'mit gekürzten Texten', 'Leiste hoch', '„Rückgängig“ bei x / y', '„Wiederholen“', '„Plan ansehen“'];
  const zeilen = geraete.map((d) => {
    const alle = saetze.filter((s) => s.geraet === d.kurz), da = alle.filter((s) => !s.nichtErreichbar), breit = alle.filter((s) => s.garten === 'breit');
    if (!alle.length) return null;
    const ruhe = breit.find((s) => s.zustand === 'ruhe'), eine = ruhe || alle[0], summe = (f) => da.reduce((n, s) => n + f(s.masse), 0);
    // Der schlimmste Zustand – ohne die umgeschaltete Bilanz: Aufgeklappt deckt
    // sie am Handy fast alles zu, das steht in einer eigenen Spalte
    const bilanz = breit.find((s) => s.zustand === 'bilanz-umgeschaltet');
    const schlimm = breit.filter((s) => !s.nichtErreichbar && s !== bilanz).reduce((a, s) => (!a || s.masse.grundstueck.verdeckt > a.masse.grundstueck.verdeckt ? s : a), null);
    const lagen = (name) => { const r = breit.map((s) => s.masse.rahmen[name]).filter(Boolean); return `${spanne(r.map((x) => x[0]))} / ${spanne(r.map((x) => x[1]))}`; };
    return [d.kurz, `${d.b} × ${d.h}`, `${ganz(eine.masse.grundstueck.breite)} × ${ganz(eine.masse.grundstueck.hoehe)}`, ruhe ? zahl(ruhe.masse.grundstueck.verdeckt) + ' %' : '–',
      schlimm && schlimm.masse.grundstueck.verdeckt ? `${zahl(schlimm.masse.grundstueck.verdeckt)} % (${schlimm.zustand})` : '–', bilanz ? zahl(bilanz.masse.grundstueck.verdeckt) + ' %' : '–',
      `${summe((m) => m.griffe.verdeckt)} von ${summe((m) => m.griffe.gesamt)}`, `${alle.length - da.length} von ${alle.length}`, `${da.filter((s) => s.masse.abgeschnitten.length).length} von ${da.length}`,
      spanne(breit.map((s) => s.masse.rahmen.leiste).filter(Boolean).map((r) => r[3])), lagen('zurueck'), lagen('vor'), lagen('plan')];
  }).filter(Boolean);
  return ['ÜBERBLICK (Editor)', spalten([kopf, ...zeilen]), '',
    'Grundstück, „verdeckt“, Leiste und Knöpfe: im Garten „breit“ (von … bis … über alle seine Zustände). „Bilanz umgeschaltet“: so viel ist',
    'verdeckt, wenn man sie am Handy auf- bzw. am Rechner zuklappt. Griffe, „nicht herstellbar“ (Zustände, in die man auf diesem Gerät nicht',
    'kommt) und gekürzte Texte: in allen Gärten.', ''];
}

// Ein Gerät: jeder Zustand eine Zeile, darunter, was genau nicht stimmt
function geraetEditor(d, saetze, alt) {
  const ort = (s) => `${s.garten}/${s.zustand}`, da = saetze.filter((s) => !s.nichtErreichbar), nicht = saetze.filter((s) => s.nichtErreichbar);
  const zeilen = saetze.map((s) => {
    const w = werteEditor(s), v = alt.get(schluessel(s)), vw = v ? werteEditor(v) : null;
    const ging = v && !v.nichtErreichbar !== !s.nichtErreichbar ? (s.nichtErreichbar ? ' (geht nicht mehr)' : ' (geht jetzt)') : '';
    return [s.garten, s.zustand + (s.nichtErreichbar ? ' (*)' : '') + ging, ...Object.entries(w).map(([k, x]) => (vw && vw[k] !== x ? `${vw[k]} → ${x}` : x))];
  });
  const text = [`${d.kurz} – ${d.name}, ${d.b} × ${d.h}`, spalten([['Garten', 'Zustand', ...Object.keys(werteEditor(saetze[0]))], ...zeilen])];
  const block = (titel, inhalt) => { if (inhalt.length) text.push(titel, ...inhalt); };
  block('(*) Der Zustand ließ sich nicht herstellen – gemessen ist, was stattdessen zu sehen war:', nicht.map((s) => `    ${ort(s)}: ${s.nichtErreichbar}`));
  block('Abgeschnittene Texte (so viele Bildpunkte fehlen):', zusammengefasst(da.flatMap((s) => s.masse.abgeschnitten.map((a) => [`${a.wo} „${a.text}“ (${a.fehlt} ${a.richtung})`, ort(s)]))));
  block('Griffe verdeckt:', zusammengefasst(da.flatMap((s) => Object.entries(s.masse.griffe.verdecktArten).map(([a, n]) => [a, ort(s) + (n > 1 ? ` (${n})` : '')]))));
  const seiten = (name) => zusammengefasst(da.flatMap((s) => { const z = {}; s.masse[name].verdeckt.forEach((a) => { const k = 'unter ' + a.durch.join('+'); z[k] = (z[k] || 0) + 1; }); return Object.entries(z).map(([k, n]) => [k, ort(s) + (n > 1 ? ` (${n})` : '')]); }));
  block('Seitenlängen des gewählten Objekts verdeckt:', seiten('seitenObjekt'));
  block('Seitenlängen des Grundstücks verdeckt:', seiten('seitenGrundstueck'));
  block(`Tippflächen unter ${TIPPFLAECHE_MIN} (kleinste Breite × Höhe, in Klammern: in wie vielen Zuständen):`, umbrochen(tippflaechenZeilen(da)));
  block('Ihre Mitte trifft etwas anderes:', zusammengefasst(da.flatMap((s) => s.masse.tippflaechen.verdeckt.map((k) => [k.wo, ort(s) + (k.zahl > 1 ? ` (${k.zahl})` : '')]))));
  block('Nur durch Rollen ganz zu lesen:', zusammengefasst(da.flatMap((s) => s.masse.rollt.map((a) => [a.wo, `${ort(s)} (${a.um})`]))));
  block('Fehler auf der Seite:', zusammengefasst(saetze.flatMap((s) => (s.fehler || []).map((f) => [f, ort(s)]))));
  return [...text, ''];
}

// Ein Gerät: Liste, Suche, Grundstückswahl, Rückfrage – je Zustand ein Absatz
function geraetDavor(d, saetze) {
  const text = [`${d.kurz} – vor dem Editor, ${d.b} × ${d.h} (angenommene Tastatur: ${d.tastatur} hoch)`];
  for (const s of saetze) {
    if (s.nichtErreichbar) { text.push(`  ${s.zustand}: ${s.nichtErreichbar}`); continue; }
    const m = s.masse, teile = [];
    if (m.gaerten) { const n = m.gaerten.filter((e) => e.ganz).length; teile.push(`${n} von ${m.gaerten.length} Gärten ganz zu sehen${n < m.gaerten.length ? `, vom nächsten ${m.gaerten[n].zuSehen}` : ''} (Liste ${ganz(m.rahmen.gaertenListe[3])} hoch, die Gärten ${m.gaerten.map((e) => e.unten - e.oben).join('/')})`); }
    if (m.treffer) teile.push(`${m.treffer.filter((e) => e.ganz).length} von ${m.treffer.length} Treffern ganz im Bild (sie enden bei ${m.treffer.map((e) => e.unten).join(', ')})`);
    if (s.tastatur) teile.push(...Object.entries(s.tastatur).map(([n, t]) => `über der Tastatur${n === 'mitLeiste' ? ' samt Safari-Leiste' : ''} bleiben ${t.sicht}: ${m.treffer ? `${t.trefferGanz} Treffer ganz zu sehen` : `${t.gaertenGanz} Gärten ganz zu sehen`}`));
    if (m.text) teile.push(`Bedienfeld von ${ganz(m.rahmen.bedienfeld[1])} bis ${ganz(m.rahmen.bedienfeld[1] + m.rahmen.bedienfeld[3])}, ${m.text.zeilen} Zeile(n) „${m.text.text}“ [${m.text.knoepfe.join(' | ')}], darüber ${m.freieHoehe} der Karte frei`);
    if (m.flurstueck) teile.push(...m.flurstueck.map((f, i) => `Flurstück ${i ? 'B' : 'A'} ${ganz(f.rahmen[2])} × ${ganz(f.rahmen[3])}, verdeckt ${anteilText(f)}`));
    if (m.etiketten.gesamt) teile.push(`${m.etiketten.verdeckt} von ${m.etiketten.gesamt} Etiketten verdeckt`);
    if (m.frage) teile.push(`Fenster ${ganz(m.rahmen.rueckfrage[2])} × ${ganz(m.rahmen.rueckfrage[3])}, oben bei ${ganz(m.rahmen.rueckfrage[1])}, Titel ${m.frage.titelZeilen} und Text ${m.frage.textZeilen} Zeile(n), ${m.frage.knoepfe.filter((k) => k.ganz).length} von ${m.frage.knoepfe.length} Knöpfen ganz zu sehen`);
    if (m.seiteRollt) teile.push(`die ganze Seite rollt um ${m.seiteRollt}`);
    if (m.rollt.length) teile.push('rollt: ' + m.rollt.map((a) => `${a.wo} um ${a.um}`).join(', '));
    if (m.abgeschnitten.length) teile.push('abgeschnitten: ' + m.abgeschnitten.map((a) => `${a.wo} „${a.text}“`).join(', '));
    if (m.tippflaechen.klein.length) teile.push(`Tippflächen unter ${TIPPFLAECHE_MIN}: ` + m.tippflaechen.klein.map((k) => `${k.wo} ${mass(k.b, k.h)}`).join(', '));
    if (m.tippflaechen.verdeckt.length) teile.push('ihre Mitte trifft etwas anderes: ' + m.tippflaechen.verdeckt.map((k) => k.wo).join(', '));
    if (s.fehler) teile.push('FEHLER: ' + s.fehler.join('; '));
    text.push(`  ${s.zustand}${m.text ? '' : ` (${s.was})`}`, ...teile.map((t) => '      ' + t));
  }
  return [...text, ''];
}

function tabelle(ergebnis, vorher) {
  const alt = new Map((vorher ? vorher.messungen : []).map((s) => [schluessel(s), s]));
  const editor = ergebnis.messungen.filter((s) => s.garten !== '–'), davor = ergebnis.messungen.filter((s) => s.garten === '–');
  const geraete = GERAETE.filter((d) => ergebnis.messungen.some((s) => s.geraet === d.kurz));
  const text = [`Handy-Bedienung, gemessen am Stand ${ergebnis.stand}${vorher ? `, verglichen mit ${vorher.stand} („vorher → jetzt“, wo sich etwas geändert hat)` : ''}`,
    'Alle Maße in Bildpunkten; erzeugt mit werkzeuge/handy-messen.cjs (dort steht, was die Gärten und Zustände sind).', ''];
  if (editor.length) text.push(...(vorher ? ['VORHER – ' + ueberblick(geraete, vorher.messungen.filter((s) => s.garten !== '–'))[0], ueberblick(geraete, vorher.messungen.filter((s) => s.garten !== '–'))[1], ''] : []), ...ueberblick(geraete, editor));
  for (const d of geraete) {
    const eigene = editor.filter((s) => s.geraet === d.kurz), vorn = davor.filter((s) => s.geraet === d.kurz);
    if (eigene.length) text.push(...geraetEditor(d, eigene, alt));
    if (vorn.length) text.push(...geraetDavor(d, vorn));
  }
  return text.join('\n') + '\n';
}

// -------------------------------------------------------------------------
// 9. Die Rechner-Grundlinie
// -------------------------------------------------------------------------
// Nur die Rahmen, je Fenster und Zustand eine Zeile – so zeigt ein Vergleich
// in Git genau, was sich geändert hat.
// („davor“: Liste, Suche, Grundstückswahl und Rückfrage – vor dem Editor)
const RAHMEN = ['leiste', 'bilanz', 'zurueck', 'vor', 'plan', 'zoom', 'quelle', 'grundstueck'];
const RAHMEN_DAVOR = ['suchfeld', 'hinweis', 'gaertenKnopf', 'gaerten', 'gaertenListe', 'treffer', 'bedienfeld', 'rueckfrage'];
function alsGrundlinie(ergebnis) {
  const fenster = {};
  for (const s of ergebnis.messungen) {
    if (!s.masse) continue; // (nicht herstellbar – der Vergleich meldet ihn als „nicht gemessen“)
    const davor = s.garten === '–';
    (fenster[s.geraet] = fenster[s.geraet] || {})[`${davor ? 'davor' : s.garten}/${s.zustand}`] = Object.fromEntries((davor ? RAHMEN_DAVOR : RAHMEN).map((name) => [name, s.masse.rahmen[name]]));
  }
  return {
    was: 'Rechner-Grundlinie der Handy-Bedienung: Rahmen [links, oben, Breite, Höhe] in Bildpunkten je Fenster und Garten/Zustand („davor“ = vor dem Editor), null = nicht zu sehen. Erfundene Gärten. Erzeugt mit werkzeuge/handy-messen.cjs --grundlinie (dort steht, wie man sie vergleicht).',
    groessen: Object.fromEntries(GERAETE.filter((d) => fenster[d.kurz]).map((d) => [d.kurz, [d.b, d.h]])),
    fenster,
  };
}
function schreibeGrundlinie(datei, linie) {
  const zeilen = ['{', `  "was": ${JSON.stringify(linie.was)},`, `  "groessen": ${JSON.stringify(linie.groessen)},`, '  "fenster": {'];
  Object.entries(linie.fenster).forEach(([kurz, zustaende], i, alle) => {
    zeilen.push(`    ${JSON.stringify(kurz)}: {`);
    Object.entries(zustaende).forEach(([name, rahmen], j, liste) => zeilen.push(`      ${JSON.stringify(name)}: ${JSON.stringify(rahmen)}${j < liste.length - 1 ? ',' : ''}`));
    zeilen.push(`    }${i < alle.length - 1 ? ',' : ''}`);
  });
  fs.writeFileSync(datei, zeilen.concat('  }', '}').join('\n') + '\n');
}
// Vergleicht zwei Grundlinien: jede Abweichung über der Toleranz, jeder
// Zustand, der nur in einer steht. Rückgabe: { verglichen, groesste, funde }
function vergleicheGrundlinie(soll, ist, toleranz = TOLERANZ_GRUNDLINIE) {
  const funde = []; let verglichen = 0, groesste = 0;
  for (const [kurz, zustaende] of Object.entries(soll.fenster)) {
    if (!ist.fenster[kurz]) { funde.push(`${kurz}: nicht gemessen`); continue; }
    for (const [name, rahmen] of Object.entries(zustaende)) {
      const jetzt = ist.fenster[kurz][name];
      if (!jetzt) { funde.push(`${kurz} ${name}: nicht gemessen`); continue; }
      for (const teil of Object.keys(rahmen)) {
        const a = rahmen[teil], b = jetzt[teil];
        if (!a !== !b) { funde.push(`${kurz} ${name}, ${teil}: ${a ? 'war da, fehlt jetzt' : 'war nicht da, steht jetzt da'}`); continue; }
        if (!a) continue;
        const abstand = Math.max(...a.map((z, i) => Math.abs(z - b[i])));
        verglichen++; groesste = Math.max(groesste, abstand);
        if (abstand > toleranz) funde.push(`${kurz} ${name}, ${teil}: ${a.join('/')} → ${b.join('/')}`);
      }
    }
  }
  return { verglichen, groesste: Math.round(groesste * 10) / 10, funde };
}

// -------------------------------------------------------------------------
// 10. Der Ablauf
// -------------------------------------------------------------------------
function leseWuensche(argumente) {
  const [adresse, ausgabe, ...rest] = argumente;
  const w = { adresse, ausgabe, browser: 1 };
  const listen = { '--geraete': 'geraete', '--gaerten': 'gaerten', '--zustaende': 'zustaende' }, werte = { '--teil': 'teil', '--fotos': 'fotos', '--vorher': 'vorher', '--vergleiche': 'vergleiche', '--browser': 'browser' };
  while (rest.length) {
    const name = rest.shift();
    if (name === '--grundlinie') w.grundlinie = true;
    else if (listen[name]) w[listen[name]] = rest.shift().split(',');
    else if (werte[name]) w[werte[name]] = rest.shift();
    else throw new Error('Unbekannter Wunsch: ' + name);
  }
  if (!adresse || !ausgabe || !/^https?:\/\/(127\.0\.0\.1|localhost)[:/]/.test(adresse)) throw new Error('Aufruf: node werkzeuge/handy-messen.cjs <Adresse des Dev-Servers, etwa http://127.0.0.1:5173/> <Ausgabe.json> [Wünsche – siehe oben im Skript]');
  return w;
}

async function haupt() {
  const wunsch = leseWuensche(process.argv.slice(2));
  const geraete = GERAETE.filter((d) => (wunsch.geraete ? wunsch.geraete.includes(d.kurz) : !wunsch.grundlinie || d.rechner));
  if (wunsch.fotos) fs.mkdirSync(wunsch.fotos, { recursive: true });
  // Der Stand der App: der letzte Commit, der sie geändert hat – und ob seither
  // noch etwas geändert, aber nicht gesichert ist
  let stand = 'unbekannt';
  try {
    const git = (...a) => execFileSync('git', ['-C', PROJEKT, ...a, '--', 'src', 'index.html']).toString().trim();
    stand = git('log', '-1', '--format=%h') + (git('status', '--porcelain') ? ' mit noch nicht gesicherten Änderungen' : '');
  } catch { /* ohne Git */ }

  // Die Arbeit in Stücken: je Gerät und Garten eines, dazu je Handy eines für
  // alles, was vor dem Editor kommt (am Rechner nur für die Grundlinie)
  const stuecke = [];
  for (const geraet of geraete) {
    if (wunsch.teil !== 'davor') for (const g of GAERTEN) {
      if (wunsch.gaerten && !wunsch.gaerten.includes(g.kurz)) continue;
      const zustaende = ZUSTAENDE[g.kurz].filter((z) => (!wunsch.zustaende || wunsch.zustaende.includes(z)) && (geraet.handy || !z.endsWith('gedreht')));
      if (zustaende.length) stuecke.push({ name: `${geraet.kurz} ${g.kurz}`, tun: (browser) => messeGarten(browser, geraet, g, zustaende, wunsch) });
    }
    if (wunsch.teil !== 'editor' && !wunsch.gaerten && !wunsch.zustaende && (geraet.handy || wunsch.grundlinie)) stuecke.push({ name: `${geraet.kurz} vor dem Editor`, tun: (browser) => messeVorDemEditor(browser, geraet, wunsch) });
  }

  const anfang = Date.now(), sekunden = () => Math.round((Date.now() - anfang) / 1000);
  const fertig = new Array(stuecke.length).fill(null), aufgegeben = [];
  const bisher = () => ({ stand, geraete: geraete.map(({ kurz, name, b, h }) => ({ kurz, name, b, h })), messungen: fertig.filter(Boolean).flat() });
  let naechstes = 0, geschafft = 0;
  const arbeite = async () => {
    const browser = await chromium.launch();
    try {
      while (naechstes < stuecke.length) {
        const nr = naechstes++, { name, tun } = stuecke[nr];
        // Auf einem überlasteten Rechner dauert ein Schritt manchmal zu lange:
        // dann dieses Stück noch einmal von vorn. Scheitert es wieder, geht es
        // mit dem nächsten weiter – am Ende steht, was fehlt.
        for (let versuch = 1; !fertig[nr] && versuch <= 2; versuch++) {
          try {
            fertig[nr] = await tun(browser);
          } catch (e) {
            console.log(`     ${name}: Versuch ${versuch} abgebrochen – ${e.message.split('\n')[0]}`);
            if (versuch === 2) aufgegeben.push(name);
            for (const c of browser.contexts()) await c.close();
          }
        }
        // Nach jedem Stück schreiben, was schon da ist
        if (!wunsch.grundlinie) schreibeMessung(wunsch.ausgabe, bisher());
        console.log(`${String(++geschafft).padStart(3)} von ${stuecke.length}  ${name}: ${(fertig[nr] || []).length} Zustände (${sekunden()} s)`);
      }
    } finally {
      await browser.close();
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Number(wunsch.browser) || 1) }, arbeite));

  const ergebnis = bisher();
  const seitenfehler = ergebnis.messungen.filter((s) => s.fehler);
  if (wunsch.grundlinie) {
    const linie = alsGrundlinie(ergebnis);
    schreibeGrundlinie(wunsch.ausgabe, linie);
    console.log(`${ergebnis.messungen.length} Zustände in ${wunsch.ausgabe}`);
    if (wunsch.vergleiche) {
      const v = vergleicheGrundlinie(JSON.parse(fs.readFileSync(wunsch.vergleiche, 'utf8')), linie);
      console.log(`Verglichen mit ${wunsch.vergleiche}: ${v.verglichen} Rahmen, größter Unterschied ${zahl(v.groesste)} Bildpunkte, ${v.funde.length} Abweichungen über ${TOLERANZ_GRUNDLINIE}`);
      v.funde.forEach((f) => console.log('  ' + f));
      if (v.funde.length) process.exitCode = 1;
    }
  } else {
    const text = tabelle(ergebnis, wunsch.vorher ? JSON.parse(fs.readFileSync(wunsch.vorher, 'utf8')) : null);
    const daneben = wunsch.ausgabe.replace(/\.json$/, '') + '.txt';
    fs.writeFileSync(daneben, text);
    console.log(`${ergebnis.messungen.length} Zustände in ${wunsch.ausgabe}, die Tabelle in ${daneben}`);
  }
  const nicht = ergebnis.messungen.filter((s) => s.nichtErreichbar);
  if (nicht.length) console.log(`${nicht.length} Zustände ließen sich nicht herstellen:\n` + nicht.map((s) => `  ${schluessel(s).split('|').join(' ')}: ${s.nichtErreichbar}`).join('\n'));
  if (seitenfehler.length) { console.log(`Fehler auf der Seite in ${seitenfehler.length} Zuständen:\n` + seitenfehler.map((s) => `  ${schluessel(s).split('|').join(' ')}: ${s.fehler.join('; ')}`).join('\n')); process.exitCode = 1; }
  if (aufgegeben.length) { console.log(`NICHT GEMESSEN (zweimal abgebrochen): ${aufgegeben.join(', ')}`); process.exitCode = 1; }
  console.log(`Fertig nach ${sekunden()} s`);
}

// Das Ergebnis als JSON, eine Zeile je Zustand
function schreibeMessung(datei, { stand, geraete, messungen }) {
  fs.writeFileSync(datei, `{\n"stand": ${JSON.stringify(stand)},\n"geraete": ${JSON.stringify(geraete)},\n"messungen": [\n${messungen.map((s) => JSON.stringify(s)).join(',\n')}\n]\n}\n`);
}

// (Der Browser-Test „handy“ nach dem Umbau kann Geräte, Gärten und den
// Vergleich der Grundlinie von hier nehmen.)
module.exports = { GERAETE, GAERTEN, ZUSTAENDE, messeGarten, messeVorDemEditor, alsGrundlinie, vergleicheGrundlinie, tabelle };
if (require.main === module) haupt().catch((e) => { console.error(e.message.startsWith('Aufruf') || e.message.startsWith('Unbekannter') ? e.message : e); process.exit(1); });
