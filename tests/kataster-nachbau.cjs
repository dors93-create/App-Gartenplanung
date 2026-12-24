// =========================================================================
// Nachgebautes Kataster (WFS „wfs_nw_alkis_vereinfacht“) für die Browser-Tests
// -------------------------------------------------------------------------
// Grünriss holt Flurstücke und Gebäude beim Kataster des Landes (ALKIS):
//  - src/grundstueck.js: das Flurstück am getippten Punkt (Objektart
//    ave:Flurstueck, ein Rahmen von ±1 m, COUNT=5) – und für Gärten, deren
//    Umriss fehlt, ein Flurstück über sein Kennzeichen (gespeicherte Abfrage
//    „flst-by-kennzeichen“);
//  - src/bestand.js: alle Gebäude in einem Rahmen (ave:GebaeudeBauwerk,
//    COUNT=500) für „Automatisch erfassen“.
// Die Browser-Tests ablauf, feinheiten, gaerten und rasen-bilanz fragen
// dafür das echte Kataster. Ist es nicht erreichbar (etwa weil der Dienst
// eine Arbeitsumgebung sperrt), beantwortet dieser Nachbau genau diese
// Anfragen – ohne Netz, nach dem Vorbild von tests/hoehen-nachbau.cjs.
//
// Die Welt des Nachbaus ist ERFUNDEN (siehe WELT unten): ein Straßenzug
// „Beispielweg“ mit zehn Flurstücken und ihren Gebäuden, genau an der
// Stelle, an die die Tests nach der Adresssuche fliegen (ihre „Mozartstraße“
// bei Rheda-Wiedenbrück), und gut 100 m nördlich davon ein Stück der
// „Sehr-lange-Beispielstraße“ (ein Treffer der nachgestellten Adresssuche
// des Tests „feinheiten“). Die Grundstücke liegen so, dass jede Klick-Stelle
// der Tests trifft, was sie treffen soll: Flurstück A an der Adresse, sein
// Nachbar B, ein Flurstück knapp 100 m und eines rund 200 m weiter östlich,
// freie Stellen für Bäume und Terrassen, ein Gebäude dort, wo der Test
// „ablauf“ eines antippt. Außerhalb dieser beiden Stücke gibt es keine
// Flurstücke: Ein Tipp dorthin bekommt eine leere Antwort („Hier wurde kein
// Flurstück gefunden“). Die Gestalt ist dabei die des echten Orts – A hat
// 9 Seiten und 7 Gebäude, B 7 Seiten –, damit die Prüfungen, die das
// zählen, unverändert bleiben. Namen, Kennzeichen und Flächen sind
// erfunden: Prüfungen, die an solchen Werten hängen, prüfen im Nachbau die
// Werte der erfundenen Welt (WERTE.A) und tragen den Vermerk „[Nachbau]“
// (siehe kennzeichne).
//
// Echt oder Nachbau? (siehe modus)
//   - KATASTER=echt bzw. KATASTER=nachbau erzwingt das eine oder andere.
//   - Sonst wird EINMAL am Anfang geprüft, ob www.wfs.nrw.de antwortet (eine
//     GetCapabilities-Anfrage, Zeitgrenze 8 s – mit Chromium, also auf
//     demselben Weg ins Netz wie die Tests). Antwortet er, bleibt alles
//     echt. Sonst gilt der Nachbau, und die Ausgabe sagt es deutlich:
//     „HINWEIS: Kataster nicht erreichbar – die Tests antworten aus dem
//     Nachbau (erfundene Grundstücke)“.
//   tests/browser.cjs prüft einmal für alle Tests und gibt das Ergebnis
//   über die Umgebung (KATASTER, KATASTER_GRUND) an sie weiter; ein einzeln
//   aufgerufener Test prüft selbst.
//
// Benutzung im Browser-Test (Playwright):
//   const kataster = require('./kataster-nachbau.cjs');
//   const nachbau = await kataster.vorbereiten(); // null = echtes Kataster
//   if (nachbau) await nachbau.anbinden(page);    // VOR den eigenen Regeln
//                                                 // des Tests für
//                                                 // www.wfs.nrw.de
//   // In einer eigenen Regel des Tests statt route.continue():
//   await kataster.weiter(route); // echt: ins Netz; Nachbau: zum Nachbau
//   nachbau.anfragen, nachbau.zahl('flurstuecke'), nachbau.fehler
//   kataster.WERTE.A                             // die Werte von Flurstück A
//
// Der Nachbau hängt sich mit einem regulären Ausdruck ein (MUSTER), nicht
// mit dem Muster „**/www.wfs.nrw.de/**“ der Tests: So entfernt ein
// page.unroute('**/www.wfs.nrw.de/**') eines Tests nur dessen eigene Regel,
// nicht den Nachbau. Weil Playwright die zuletzt angelegte passende Regel
// zuerst fragt, gehen die Regeln der Tests vor; ihr route.fallback() (siehe
// weiter) reicht eine Anfrage an den Nachbau durch.
//
// Nur Node, kein Browser: Die Antworten baut baueAntwort(adresse) – ohne
// Playwright aufrufbar; so prüft es der Selbsttest
// tests/kataster-nachbau.test.mjs (npm test).
// =========================================================================
'use strict';

// -------------------------------------------------------------------------
// Der Dienst
// -------------------------------------------------------------------------
// Die Adresse des Dienstes – so, wie sie in src/grundstueck.js und
// src/bestand.js steht.
const DIENST = 'https://www.wfs.nrw.de/geobasis/wfs_nw_alkis_vereinfacht';
// So hängt sich der Nachbau ein: ALLES auf www.wfs.nrw.de. Was nicht zum
// Dienst oben gehört oder was er nicht versteht, beantwortet er mit einer
// Fehlermeldung des Dienstes und merkt es sich in „fehler“ – im Nachbau geht
// keine Anfrage an das Kataster ins Netz.
const MUSTER = /^https?:\/\/www\.wfs\.nrw\.de\//;
// Die gespeicherte Abfrage „Flurstück über sein Kennzeichen“ (wie in
// src/grundstueck.js).
const ABFRAGE_NACH_KENNZEICHEN = 'http://repository.gdi-de.org/query/adv/produkt/alkis-vereinfacht/2.0/flst-by-kennzeichen';
// Der Namensraum der Objektarten (ALKIS vereinfacht). Die Felder stehen wie
// beim echten Dienst ohne Vorsilbe im Text („<lagebeztxt>“) – darauf
// verlässt sich auch der Test „gaerten“, wenn er die Lagebezeichnung aus
// der Antwort streicht.
const NAMENSRAUM = 'http://repository.gdi-de.org/schemas/adv/produkt/alkis-vereinfacht/2.0';
// Das Bezugssystem der Antworten (UTM32, Meter), wie die App es verlangt.
const BEZUGSSYSTEM = 'urn:ogc:def:crs:EPSG::25832';

// Die Prüfung „Antwortet das echte Kataster?“: eine GetCapabilities-Anfrage
// mit kurzer Zeitgrenze.
const PRUEF_ADRESSE = DIENST + '?SERVICE=WFS&REQUEST=GetCapabilities';
const PRUEF_ZEITGRENZE_MS = 8000;

// Die Zeilen, mit denen die Ausgabe sagt, woher die Antworten kommen.
const HINWEIS_NICHT_ERREICHBAR = 'HINWEIS: Kataster nicht erreichbar – die Tests antworten aus dem Nachbau (erfundene Grundstücke)';
const HINWEIS_ERZWUNGEN = 'HINWEIS: KATASTER=nachbau – die Tests antworten aus dem Nachbau (erfundene Grundstücke)';
const HINWEIS_ECHT = 'Kataster: www.wfs.nrw.de antwortet – die Tests fragen das echte Kataster.';

// Die Arten von Anfragen, die der Nachbau zählt:
//   flurstuecke   GetFeature auf ave:Flurstueck mit Rahmen (BBOX)
//   gebaeude      GetFeature auf ave:GebaeudeBauwerk mit Rahmen (BBOX)
//   kennzeichen   die gespeicherte Abfrage „flst-by-kennzeichen“
//   fremd         alles andere (sollte nie vorkommen)
const ARTEN = ['flurstuecke', 'gebaeude', 'kennzeichen', 'fremd'];

// -------------------------------------------------------------------------
// Die erfundene Welt
// -------------------------------------------------------------------------
// Wo sie liegt: um die Adresse, die die Tests nachstellen (lat 51,8487816,
// lon 8,2891470) – im Messnetz des Katasters (UTM32, EPSG:25832) bei
// Ost 451035,59 / Nord 5744458,35. Alle Maße unten sind örtliche Meter ab
// diesem Punkt: x nach Osten, y nach Norden. Bei Zoomstufe 18 (so nah fliegt
// die Karte an eine Adresse heran) ist ein Bildpunkt gut 18 cm.
const OST0 = 451035.59;
const NORD0 = 5744458.35;

// Auf Millimeter runden (so genau führt das Kataster seine Punkte).
const mm = (wert) => Math.round(wert * 1000) / 1000;

// Die Nordkante des Beispielwegs: eine Gerade, leicht schräg zum Bild. Alle
// Flurstücke an der Straße beginnen auf ihr.
const strasse = (x) => [x, mm(-9.0 - ((x + 8.0) * 1.2) / 69.5)];

// Die Grenzpunkte. Zwei Flurstücke, die aneinandergrenzen, teilen sich
// dieselben Punkte – so wie im echten Kataster. (Eine Lücke oder ein
// Überlappen von Millimetern ergäbe sonst Splitter in der Flächenbilanz.)
const PUNKT = {
  // auf der Nordkante des Beispielwegs, von West nach Ost
  s1: strasse(-80), s2: strasse(-45.5), s3: strasse(-8.0), s4: strasse(61.5),
  s5: strasse(101), s6: strasse(140), s7: strasse(181), s8: strasse(226),
  // Flurstück A (an der Testadresse): Ostgrenze, Nordgrenze, Westgrenze
  a3: [60.2, 9.8], a4: [62.0, 24.5], a5: [38.0, 26.3], a6: [24.5, 30.1],
  a7: [4.0, 28.23], a8: [-7.2, 22.0], a9: [-9.1, 6.5],
  // Flurstück B (der Nachbar im Nordwesten)
  b3: [-6.4, 36.5], b4: [-24.0, 38.2], b5: [-43.5, 35.9], b6: [-44.8, 9.3], b7: [-27.0, 7.4],
  // die übrigen Ecken im Norden
  c6: [63.0, 48.0], c7: [-5.9, 51.0], w5: [-79.0, 37.0],
  e3: [100.4, 46.0], f3: [139.5, 45.0], g3: [180.6, 44.2], h3: [225.4, 43.0],
  // das Stück der Sehr-lange-Beispielstraße, gut 100 m nördlich: Nordkante
  // der Straße (l1 … l4), die Ecken im Norden (n1 … n4), Südkante (u1, u4)
  l1: [10.0, 126.0], l2: [45.0, 126.0], l3: [78.0, 126.0], l4: [112.0, 126.0],
  n1: [10.5, 172.0], n2: [45.5, 171.0], n3: [78.6, 170.5], n4: [112.4, 170.0],
  u1: [10.0, 118.0], u4: [112.0, 118.0],
};
// Die Südkante des Beispielwegs: 8 m südlich der Nordkante.
PUNKT.t1 = [-80, mm(PUNKT.s1[1] - 8)];
PUNKT.t2 = [226, mm(PUNKT.s8[1] - 8)];

// Ein geschlossener Ring aus Grenzpunkten (gegen den Uhrzeigersinn).
const ring = (...namen) => {
  const punkte = namen.map((name) => PUNKT[name]);
  return [...punkte, punkte[0]];
};
// Ein Rechteck von (x0, y0) bis (x1, y1) als geschlossener Ring.
const rechteck = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];

// Fläche eines Rings in m² (Gaußsche Trapezformel) – so rechnet auch die App.
function flaecheVon(r) {
  let summe = 0;
  for (let i = 0; i + 1 < r.length; i++) summe += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1];
  return Math.abs(summe) / 2;
}

// Die Flurstücke. Je Flurstück:
//   name     kurzer Name im Nachbau (A, B, …) – nur für Tests und Doku
//   flur     Nummer der Flur (Beispielweg: 1, Sehr-lange-Beispielstraße: 2)
//   nummer   Flurstücksnummer (Zähler); das Kennzeichen wird daraus gebaut
//   lage     amtliche Lagebezeichnung („Beispielweg 5“) – leer, wenn das
//            Kataster keine nennt (kommt bei echten Flurstücken vor)
//   nutzung  tatsächliche Nutzung (nur zur Anschauung in der Antwort)
//   abweichung  um so viele m² weicht die amtliche Fläche von der
//            gerechneten (gerundet) ab – oft so bei älteren Vermessungen
//   stand    Datum der Daten
//   ring     der Umriss
// Wofür sie gebraucht werden:
//   A  das Flurstück an der Testadresse (Klick-Stelle 640,310 im Fenster
//      1280 × 800): 9 Seiten, 7 Gebäude, amtliche Fläche 3 m² kleiner als
//      die gerechnete. Frei von Gebäuden ist der Osten (x 36 bis 60): Dort
//      setzen die Tests Bäume, Terrassen und Rasen.
//   B  der Nachbar im Nordwesten (Klick-Stelle 450,250): 7 Seiten, grenzt
//      mit einer ganzen Seite an A.
//   C  hinter A, ohne Lagebezeichnung; sein Schuppen steht knapp jenseits
//      der Nordgrenze von A – im Rechteck um A, aber nicht darauf (das Kataster
//      liefert ihn mit, die App lässt ihn weg).
//   D, W  an der Straße westlich von A
//   E  östlich von A: die Klick-Stelle „knapp 100 m neben der Adresse“
//   F, G  weiter östlich
//   H  rund 200 m östlich der Adresse (Test „gaerten“, Teil 4)
//   S  die Straße selbst (Beispielweg)
//   L1, L2, L3, SL  an der Sehr-lange-Beispielstraße (L1 ohne
//      Lagebezeichnung): Dort liegen die Treffer der nachgestellten Suche
//      „Viele Treffer“ im Handy-Teil des Tests „feinheiten“ (lat 51,85,
//      lon 8,29). Der Test fliegt nicht mehr dorthin: Er wartet auf den
//      Treffer „Mozartstraße“, bevor er tippt, und prüft, dass die Karte
//      dorthin fliegt (früher tippte er den ersten Treffer an, solange noch
//      die Liste der vorigen Suche stand). Das Stück bleibt, damit ein Tipp
//      auf einen dieser Treffer wie beim echten Kataster Flurstücke findet:
//      Ein Tipp 90 Bildpunkte über der Bildmitte trifft L2.
const FLURSTUECKE = [
  { name: 'W', nummer: 540, lage: 'Beispielweg 1', nutzung: 'Wohnbaufläche', abweichung: 2, stand: '2022-09-12', ring: ring('s1', 's2', 'b6', 'b5', 'w5') },
  { name: 'D', nummer: 541, lage: 'Beispielweg 3', nutzung: 'Wohnbaufläche', abweichung: -1, stand: '2022-09-12', ring: ring('s2', 's3', 'a9', 'b7', 'b6') },
  { name: 'B', nummer: 542, lage: 'Beispielweg 3a', nutzung: 'Wohnbaufläche', abweichung: 0, stand: '2019-04-30', ring: ring('a9', 'a8', 'b3', 'b4', 'b5', 'b6', 'b7') },
  { name: 'A', nummer: 544, lage: 'Beispielweg 5', nutzung: 'Wohnbaufläche', abweichung: -3, stand: '2025-03-14', ring: ring('s3', 's4', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9') },
  { name: 'C', nummer: 545, lage: '', nutzung: 'Gartenland', abweichung: 1, stand: '2019-04-30', ring: ring('a8', 'a7', 'a6', 'a5', 'a4', 'c6', 'c7', 'b3') },
  { name: 'E', nummer: 546, lage: 'Beispielweg 7', nutzung: 'Wohnbaufläche', abweichung: 0, stand: '2021-06-08', ring: ring('s4', 's5', 'e3', 'c6', 'a4', 'a3') },
  { name: 'F', nummer: 547, lage: 'Beispielweg 9', nutzung: 'Wohnbaufläche', abweichung: -2, stand: '2021-06-08', ring: ring('s5', 's6', 'f3', 'e3') },
  { name: 'G', nummer: 548, lage: 'Beispielweg 11', nutzung: 'Industrie- und Gewerbefläche', abweichung: 1, stand: '2023-01-19', ring: ring('s6', 's7', 'g3', 'f3') },
  { name: 'H', nummer: 549, lage: 'Beispielweg 13', nutzung: 'Wohnbaufläche', abweichung: 0, stand: '2023-01-19', ring: ring('s7', 's8', 'h3', 'g3') },
  { name: 'S', nummer: 610, lage: 'Beispielweg', nutzung: 'Straßenverkehr', abweichung: 0, stand: '2020-02-03', ring: ring('t1', 't2', 's8', 's7', 's6', 's5', 's4', 's3', 's2', 's1') },
  { name: 'L1', flur: 2, nummer: 621, lage: '', nutzung: 'Landwirtschaft', abweichung: 0, stand: '2018-07-11', ring: ring('l1', 'l2', 'n2', 'n1') },
  { name: 'L2', flur: 2, nummer: 622, lage: 'Sehr-lange-Beispielstraße 1', nutzung: 'Wohnbaufläche', abweichung: 1, stand: '2024-02-27', ring: ring('l2', 'l3', 'n3', 'n2') },
  { name: 'L3', flur: 2, nummer: 623, lage: 'Sehr-lange-Beispielstraße 3', nutzung: 'Wohnbaufläche', abweichung: -1, stand: '2024-02-27', ring: ring('l3', 'l4', 'n4', 'n3') },
  { name: 'SL', flur: 2, nummer: 620, lage: 'Sehr-lange-Beispielstraße', nutzung: 'Straßenverkehr', abweichung: 0, stand: '2018-07-11', ring: ring('u1', 'u4', 'l4', 'l3', 'l2', 'l1') },
].map((f) => {
  // Das Flurstückskennzeichen (20 Zeichen): Land 05, Gemarkung 9999 (gibt
  // es in NRW nicht – erfunden), Flur, Zähler, ohne Nenner.
  const flur = f.flur || 1;
  const kennzeichen = '059999' + String(flur).padStart(3, '0') + String(f.nummer).padStart(5, '0') + '______';
  const qm = flaecheVon(f.ring);
  return {
    ...f,
    flur,
    kennzeichen,
    oid: 'DENW99AL0000F' + String(f.nummer).padStart(3, '0'),
    qm,
    amtlich: Math.round(qm) + f.abweichung,
  };
});

// Die Gebäude. Je Gebäude:
//   name      kurzer Name im Nachbau – nur für Tests und Doku
//   auf       auf welchem Flurstück es steht (nur zur Doku; geprüft im
//             Selbsttest)
//   funktion  die Funktion, wie das Kataster sie nennt
//   art       „Gebäude“ oder „Bauteil“ (Feld gebnutzbez)
//   lage      relative Lage (Feld rellage) – nur, wenn es unter der Erde liegt
//   stand     Datum der Daten
//   teile     ein Ring je Teilfläche (ein Gebäude kann aus mehreren bestehen)
//   typ       welcher Typ daraus im Garten wird – oder null, wenn die App es
//             weglässt (so rechnet es src/bestand.js; der Selbsttest prüft es)
// Auf A stehen sieben Gebäude, die in den Garten kommen – mit sieben
// verschiedenen Funktionen, darunter ein Anbau, über den das Kataster nichts
// Genaues sagt (er wird ein Haus, weil er an das Haus gebaut ist) –, dazu
// zwei, die die App weglässt: ein Bauteil im Umriss des Hauses und ein
// Schacht unter 3 m².
const GEBAEUDE = [
  // ---- auf A (Beispielweg 5) ----
  { name: 'Haus', auf: 'A', funktion: 'Wohngebäude', stand: '2023-05-17', teile: [rechteck(13, -4, 26, 7)], typ: 'haus' },
  { name: 'Anbau', auf: 'A', funktion: 'Nach Quellenlage nicht zu spezifizieren', stand: '2023-05-17', teile: [rechteck(10, 0, 13, 4)], typ: 'haus' },
  { name: 'Überdachung', auf: 'A', funktion: 'Überdachung', stand: '2024-08-02', teile: [rechteck(15, 7, 21, 10.5)], typ: 'ueberdachung' },
  { name: 'Garage', auf: 'A', funktion: 'Gebäude zum Parken', stand: '2021-11-23', teile: [rechteck(27.5, -5, 31, 1.5)], typ: 'garage' },
  { name: 'Carport', auf: 'A', funktion: 'Carport', stand: '2024-08-02', teile: [rechteck(31, -5, 34.5, 1)], typ: 'carport' },
  { name: 'Gartenhaus', auf: 'A', funktion: 'Gebäude zur Freizeitgestaltung', stand: '2021-11-23', teile: [rechteck(-4.5, 19, -0.5, 22)], typ: 'gartenhaus' },
  { name: 'Gewächshaus', auf: 'A', funktion: 'Gewächshaus', stand: '2024-08-02', teile: [rechteck(27, 18, 31, 21)], typ: 'gewaechshaus' },
  { name: 'Bauteil', auf: 'A', funktion: 'Sonstiges', art: 'Bauteil', stand: '2023-05-17', teile: [rechteck(16, 0, 22, 4)], typ: null },
  { name: 'Schacht', auf: 'A', funktion: 'Sonstiges', stand: '2021-11-23', teile: [rechteck(35.5, 22, 36.7, 23.5)], typ: null },
  // ---- bei den Nachbarn ----
  { name: 'Haus B', auf: 'B', funktion: 'Wohngebäude', stand: '2019-04-30', teile: [rechteck(-32, 18, -20, 28)], typ: 'haus' },
  { name: 'Gartenhaus B', auf: 'B', funktion: 'Gebäude zur Freizeitgestaltung', stand: '2019-04-30', teile: [rechteck(-40, 30, -37, 33)], typ: 'gartenhaus' },
  { name: 'Haus C', auf: 'C', funktion: 'Wohngebäude', stand: '2019-04-30', teile: [rechteck(15, 36, 27, 46)], typ: 'haus' },
  { name: 'Schuppen C', auf: 'C', funktion: 'Nach Quellenlage nicht zu spezifizieren', stand: '2019-04-30', teile: [rechteck(40, 27, 44, 30)], typ: 'gartenhaus' },
  { name: 'Haus D', auf: 'D', funktion: 'Wohngebäude', stand: '2022-09-12', teile: [rechteck(-38, -4, -26, 5)], typ: 'haus' },
  { name: 'Haus W', auf: 'W', funktion: 'Wohngebäude', stand: '2022-09-12', teile: [rechteck(-70, -3, -58, 8)], typ: 'haus' },
  { name: 'Haus E', auf: 'E', funktion: 'Wohngebäude', stand: '2021-06-08', teile: [rechteck(70, -4, 82, 7)], typ: 'haus' },
  { name: 'Garage E', auf: 'E', funktion: 'Gebäude zum Parken', stand: '2021-06-08', teile: [rechteck(84, -5, 87.5, 1.5)], typ: 'garage' },
  { name: 'Haus F', auf: 'F', funktion: 'Wohngebäude', stand: '2021-06-08', teile: [rechteck(110, -5, 122, 6)], typ: 'haus' },
  { name: 'Halle G', auf: 'G', funktion: 'Gebäude für Wirtschaft oder Gewerbe', stand: '2023-01-19', teile: [rechteck(148, -6, 166, 8)], typ: 'haus' },
  { name: 'Tiefgarage G', auf: 'G', funktion: 'Tiefgarage', lage: 'Unter der Erdoberfläche', stand: '2023-01-19', teile: [rechteck(145, -8, 170, 10)], typ: null },
  // Ein Haus aus zwei Teilflächen (in der Antwort eine gml:MultiSurface)
  { name: 'Haus H', auf: 'H', funktion: 'Wohngebäude', stand: '2023-01-19', teile: [rechteck(188, -6, 197, 5), rechteck(197, -4, 202, 3)], typ: 'haus' },
  // ---- an der Sehr-lange-Beispielstraße ----
  { name: 'Haus L2', auf: 'L2', funktion: 'Wohngebäude', stand: '2024-02-27', teile: [rechteck(52, 129, 64, 139)], typ: 'haus' },
  { name: 'Haus L3', auf: 'L3', funktion: 'Wohngebäude', stand: '2024-02-27', teile: [rechteck(86, 130, 98, 141)], typ: 'haus' },
].map((g, i) => ({ art: 'Gebäude', lage: '', ...g, oid: 'DENW99AL0000G' + String(i + 1).padStart(3, '0') }));

const WELT = { OST0, NORD0, PUNKT, FLURSTUECKE, GEBAEUDE };

// Ein Flurstück der Welt über seinen kurzen Namen.
function flurstueck(name) {
  const f = FLURSTUECKE.find((x) => x.name === name);
  if (!f) throw new Error(`kataster-nachbau: Die Welt hat kein Flurstück „${name}“.`);
  return f;
}

// -------------------------------------------------------------------------
// Die Werte der erfundenen Welt, mit denen die Tests im Nachbau prüfen
// -------------------------------------------------------------------------
// An der Testadresse steht im echten Kataster ein anderes Flurstück (die
// Tests nennen seine Werte). Im Nachbau prüfen sie diese:
//   id          Flurstückskennzeichen von A (Zähler 544 – „Flurstück 544“)
//   lage        seine Lagebezeichnung – und so heißt ein neuer Garten dort
//   qm          seine Fläche, aus dem Umriss gerechnet (ganze m², so zeigt
//               die App sie)
//   amtlich     seine amtliche Fläche laut Kataster
//   qmText, amtlichText   dieselben als Text („2.534 m²“)
//   feld        der Text im unteren Bedienfeld nach „OK, übernehmen“
//   flaechenText  Fläche und amtliche Fläche, wie die Flächenbilanz sie nennt
//   datei       so beginnt der Name der Datei bei „Als Datei sichern“
// Dazu für B (der Nachbar) id, qm, amtlich.
const mitPunkt = (wert) => String(wert).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const A_ = flurstueck('A');
const B_ = flurstueck('B');
const WERTE = {
  A: {
    id: A_.kennzeichen,
    lage: A_.lage,
    qm: Math.round(A_.qm),
    amtlich: A_.amtlich,
    qmText: mitPunkt(Math.round(A_.qm)) + ' m²',
    amtlichText: mitPunkt(A_.amtlich) + ' m²',
    feld: `1 Flurstück übernommen – Fläche ${mitPunkt(Math.round(A_.qm))} m² (amtlich ${mitPunkt(A_.amtlich)} m²).`,
    flaechenText: `${mitPunkt(Math.round(A_.qm))} m² · amtlich ${mitPunkt(A_.amtlich)} m²`,
    datei: 'gruenriss-' + A_.lage.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
  },
  B: { id: B_.kennzeichen, qm: Math.round(B_.qm), amtlich: B_.amtlich },
};

// -------------------------------------------------------------------------
// Rechnen: Liegt ein Umriss im Rahmen einer Anfrage?
// -------------------------------------------------------------------------
// Wie der echte Dienst liefert der Nachbau jedes Objekt, dessen Umriss den
// Rahmen (BBOX) berührt oder schneidet – nicht schon jedes, dessen
// umschließendes Rechteck ihn berührt. (Bei einem verwinkelten Flurstück ist
// das ein Unterschied.) Alles in örtlichen Metern.

// Liegt ein Punkt im Ring? (Strahl-Methode, wie in der App)
function punktImRing([x, y], r) {
  let drin = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i];
    const [xj, yj] = r[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) drin = !drin;
  }
  return drin;
}
// Schneiden sich die Strecken p1–p2 und q1–q2 (Berühren zählt mit)?
function streckenSchneiden(p1, p2, q1, q2) {
  const seite = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  const d1 = seite(q1, q2, p1), d2 = seite(q1, q2, p2), d3 = seite(p1, p2, q1), d4 = seite(p1, p2, q2);
  if (d1 * d2 < 0 && d3 * d4 < 0) return true;
  // Berühren: ein Endpunkt liegt auf der anderen Strecke
  const auf = (a, b, c) => Math.min(a[0], b[0]) <= c[0] && c[0] <= Math.max(a[0], b[0]) && Math.min(a[1], b[1]) <= c[1] && c[1] <= Math.max(a[1], b[1]);
  return (d1 === 0 && auf(q1, q2, p1)) || (d2 === 0 && auf(q1, q2, p2)) || (d3 === 0 && auf(p1, p2, q1)) || (d4 === 0 && auf(p1, p2, q2));
}
// Berührt oder schneidet der Ring das Rechteck { west, sued, ost, nord }?
function ringImRahmen(r, rahmen) {
  const { west, sued, ost, nord } = rahmen;
  // eine Ecke des Rings im Rechteck?
  if (r.some(([x, y]) => x >= west && x <= ost && y >= sued && y <= nord)) return true;
  // eine Ecke des Rechtecks im Ring?
  const ecken = [[west, sued], [ost, sued], [ost, nord], [west, nord]];
  if (ecken.some((e) => punktImRing(e, r))) return true;
  // kreuzt eine Seite des Rings eine Seite des Rechtecks?
  for (let i = 0; i + 1 < r.length; i++) {
    for (let k = 0; k < 4; k++) {
      if (streckenSchneiden(r[i], r[i + 1], ecken[k], ecken[(k + 1) % 4])) return true;
    }
  }
  return false;
}

// -------------------------------------------------------------------------
// Die Antworten (GML 3.2 in EPSG:25832 – mit derselben Hülle und denselben
// Feldern, die die App liest)
// -------------------------------------------------------------------------
// Text sicher in XML schreiben.
const xmlText = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const feldXml = (name, wert) => `<${name}>${xmlText(wert)}</${name}>`;
// Örtliche Meter → Koordinaten des Katasters („Ost Nord Ost Nord …“, mm genau)
const posList = (r) => r.map(([x, y]) => `${(OST0 + x).toFixed(3)} ${(NORD0 + y).toFixed(3)}`).join(' ');
const polygonXml = (r, id) =>
  `<gml:Polygon gml:id="${id}" srsName="${BEZUGSSYSTEM}"><gml:exterior><gml:LinearRing><gml:posList srsDimension="2">${posList(r)}</gml:posList></gml:LinearRing></gml:exterior></gml:Polygon>`;

// Ein Flurstück als Eintrag der Antwort.
function flurstueckXml(f) {
  return (
    `<wfs:member><Flurstueck xmlns="${NAMENSRAUM}" gml:id="${f.oid}">` +
    feldXml('oid', f.oid) +
    feldXml('aktualit', f.stand + 'Z') +
    feldXml('idflurst', f.kennzeichen) +
    feldXml('flaeche', f.amtlich) +
    feldXml('flstkennz', f.kennzeichen) +
    feldXml('land', 'Nordrhein-Westfalen') +
    feldXml('gemarkung', 'Beispielfeld') +
    feldXml('gemaschl', '059999') +
    feldXml('flur', f.flur) +
    feldXml('flstnrzae', f.nummer) +
    (f.lage ? feldXml('lagebeztxt', f.lage) : '') +
    feldXml('tntxt', `${f.nutzung};${f.amtlich}`) +
    `<geometrie>${polygonXml(f.ring, f.oid + '_g')}</geometrie>` +
    '</Flurstueck></wfs:member>'
  );
}

// Ein Gebäude als Eintrag der Antwort (mit mehreren Teilflächen als
// gml:MultiSurface).
function gebaeudeXml(g) {
  const flaechen = g.teile.length === 1
    ? polygonXml(g.teile[0], g.oid + '_g')
    : `<gml:MultiSurface gml:id="${g.oid}_g" srsName="${BEZUGSSYSTEM}">` +
      g.teile.map((t, i) => `<gml:surfaceMember>${polygonXml(t, `${g.oid}_g${i + 1}`)}</gml:surfaceMember>`).join('') +
      '</gml:MultiSurface>';
  return (
    `<wfs:member><GebaeudeBauwerk xmlns="${NAMENSRAUM}" gml:id="${g.oid}">` +
    feldXml('oid', g.oid) +
    feldXml('aktualit', g.stand + 'Z') +
    feldXml('gebnutzbez', g.art) +
    feldXml('funktion', g.funktion) +
    (g.lage ? feldXml('rellage', g.lage) : '') +
    `<geometrie>${flaechen}</geometrie>` +
    '</GebaeudeBauwerk></wfs:member>'
  );
}

// Die Hülle der Antwort (wie beim echten Dienst: numberMatched „unknown“).
// Die Zeitangabe ist fest: Jede gleiche Anfrage bekommt Wort für Wort
// dieselbe Antwort.
const huelle = (eintraege) =>
  '<?xml version="1.0" encoding="utf-8"?>' +
  '<wfs:FeatureCollection xmlns:wfs="http://www.opengis.net/wfs/2.0" xmlns:gml="http://www.opengis.net/gml/3.2" ' +
  `timeStamp="2026-12-24T00:00:00Z" numberMatched="unknown" numberReturned="${eintraege.length}">` +
  eintraege.join('') +
  '</wfs:FeatureCollection>';

// Eine Fehlermeldung, wie der Dienst sie schickt (Status 400).
const KOPF = { 'access-control-allow-origin': '*' };
function fehlerAntwort(code, text) {
  return {
    art: 'fremd',
    status: 400,
    contentType: 'text/xml; charset=utf-8',
    headers: { ...KOPF },
    body:
      '<?xml version="1.0" encoding="utf-8"?>' +
      '<ows:ExceptionReport xmlns:ows="http://www.opengis.net/ows/1.1" version="2.0.0">' +
      `<ows:Exception exceptionCode="${code}"><ows:ExceptionText>${xmlText(text)}</ows:ExceptionText></ows:Exception>` +
      '</ows:ExceptionReport>',
    grund: text,
  };
}

// Die Angaben einer Anfrage (Namen in Großbuchstaben: Bei WFS ist die
// Schreibweise der Namen egal).
function parameter(adresse) {
  const q = {};
  for (const [name, wert] of new URL(adresse).searchParams) q[name.toUpperCase()] = wert;
  return q;
}

// Den Rahmen einer Anfrage lesen: „west,süd,ost,nord[,Bezugssystem]“ in
// UTM-Metern. Rückgabe: { west, sued, ost, nord } in örtlichen Metern –
// oder null, wenn er nicht zu lesen ist.
function leseRahmen(text) {
  const teile = String(text || '').split(',');
  if (teile.length !== 4 && teile.length !== 5) return null;
  if (teile.length === 5 && teile[4] !== BEZUGSSYSTEM) return null;
  const [w, s, o, n] = teile.slice(0, 4).map(Number);
  if (![w, s, o, n].every(Number.isFinite) || w > o || s > n) return null;
  return { west: w - OST0, sued: s - NORD0, ost: o - OST0, nord: n - NORD0 };
}

// Höchstens so viele Einträge (COUNT) – fehlt die Angabe, alle.
function hoechstens(q) {
  const zahl = Number(q.COUNT);
  return Number.isInteger(zahl) && zahl > 0 ? zahl : Infinity;
}

// -------------------------------------------------------------------------
// Die Antwort auf eine Adresse – ohne Browser, ohne Netz.
// Rückgabe: { art, status, contentType, headers, body } (art: siehe ARTEN;
// bei „fremd“ zusätzlich „grund“).
// -------------------------------------------------------------------------
function baueAntwort(adresse) {
  let url;
  try {
    url = new URL(adresse);
  } catch (e) {
    return fehlerAntwort('InvalidParameterValue', `Keine gültige Adresse: ${adresse}`);
  }
  if (url.origin + url.pathname !== DIENST) {
    return fehlerAntwort('OperationNotSupported', `Diesen Dienst kennt der Nachbau nicht: ${url.origin + url.pathname}`);
  }
  const q = parameter(adresse);
  if ((q.SERVICE || '').toUpperCase() !== 'WFS' || (q.REQUEST || '') !== 'GetFeature' || (q.VERSION || '') !== '2.0.0') {
    return fehlerAntwort('OperationNotSupported', `Der Nachbau beantwortet nur GetFeature (WFS 2.0.0), nicht: ${q.REQUEST || '(keine Anfrage)'}`);
  }

  // Ein Flurstück über sein Kennzeichen (gespeicherte Abfrage)
  if ('STOREDQUERY_ID' in q) {
    if (q.STOREDQUERY_ID !== ABFRAGE_NACH_KENNZEICHEN) return fehlerAntwort('InvalidParameterValue', `Unbekannte gespeicherte Abfrage: ${q.STOREDQUERY_ID}`);
    if ((q.CRS || BEZUGSSYSTEM) !== BEZUGSSYSTEM) return fehlerAntwort('InvalidParameterValue', `Der Nachbau liefert nur ${BEZUGSSYSTEM}, nicht ${q.CRS}`);
    if (!q.KENNZEICHEN) return fehlerAntwort('MissingParameterValue', 'Es fehlt das Kennzeichen (kennzeichen).');
    const treffer = FLURSTUECKE.filter((f) => f.kennzeichen === q.KENNZEICHEN);
    return { art: 'kennzeichen', status: 200, contentType: 'text/xml; charset=utf-8', headers: { ...KOPF }, body: huelle(treffer.map(flurstueckXml)) };
  }

  // Flurstücke oder Gebäude in einem Rahmen
  const objektart = q.TYPENAMES || q.TYPENAME || '';
  const art = objektart === 'ave:Flurstueck' ? 'flurstuecke' : objektart === 'ave:GebaeudeBauwerk' ? 'gebaeude' : null;
  if (!art) return fehlerAntwort('InvalidParameterValue', `Unbekannte Objektart: ${objektart || '(keine)'}`);
  if ((q.SRSNAME || '') !== BEZUGSSYSTEM) return fehlerAntwort('InvalidParameterValue', `Der Nachbau liefert nur ${BEZUGSSYSTEM}, nicht ${q.SRSNAME || '(keine Angabe)'}`);
  const rahmen = leseRahmen(q.BBOX);
  if (!rahmen) return fehlerAntwort('InvalidParameterValue', `Rahmen (BBOX) nicht lesbar: ${q.BBOX || '(keiner)'}`);
  const grenze = hoechstens(q);
  const eintraege = art === 'flurstuecke'
    ? FLURSTUECKE.filter((f) => ringImRahmen(f.ring, rahmen)).slice(0, grenze).map(flurstueckXml)
    : GEBAEUDE.filter((g) => g.teile.some((t) => ringImRahmen(t, rahmen))).slice(0, grenze).map(gebaeudeXml);
  return { art, status: 200, contentType: 'text/xml; charset=utf-8', headers: { ...KOPF }, body: huelle(eintraege) };
}

// -------------------------------------------------------------------------
// Echt oder Nachbau?
// -------------------------------------------------------------------------
// Antwortet das echte Kataster? Eine GetCapabilities-Anfrage mit Chromium –
// auf demselben Weg ins Netz wie die Tests (mit derselben Einstellung für
// einen Proxy und denselben Zertifikaten). Nur diese eine Anfrage geht
// hinaus. Rückgabe: true oder false.
async function katasterErreichbar({ zeitgrenzeMs = PRUEF_ZEITGRENZE_MS } = {}) {
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    // Nichts außer dieser einen Anfrage (kein Symbolbild der Seite o. Ä.)
    await page.route('**/*', (route) => (route.request().isNavigationRequest() ? route.continue() : route.abort()));
    const antwort = await page.goto(PRUEF_ADRESSE, { timeout: zeitgrenzeMs, waitUntil: 'commit' }).catch(() => null);
    if (!antwort || antwort.status() !== 200) return false;
    const text = await antwort.text().catch(() => '');
    return /WFS_Capabilities/.test(text);
  } catch (e) {
    return false;
  } finally {
    await browser.close().catch(() => {});
  }
}

// Den Modus aus den Angaben der Umgebung bestimmen – ohne selbst etwas zu
// prüfen. umgebung: wie process.env. Rückgabe: { modus, grund } –
// modus null heißt: Es muss erst geprüft werden.
//   grund „erzwungen“         KATASTER=echt oder KATASTER=nachbau
//   grund „nicht-erreichbar“  geprüft (von tests/browser.cjs): nicht erreichbar
//   grund „erreichbar“        geprüft: erreichbar
function modusAusUmgebung(umgebung = process.env) {
  const vorgabe = String(umgebung.KATASTER || '').trim().toLowerCase();
  if (!vorgabe) return { modus: null, grund: null };
  if (vorgabe !== 'echt' && vorgabe !== 'nachbau') {
    throw new Error(`KATASTER=${umgebung.KATASTER}: Möglich sind KATASTER=echt und KATASTER=nachbau.`);
  }
  const grund = ['nicht-erreichbar', 'erreichbar'].includes(umgebung.KATASTER_GRUND) ? umgebung.KATASTER_GRUND : 'erzwungen';
  return { modus: vorgabe, grund };
}

// Die Zeile für die Ausgabe zu Modus und Grund.
function hinweisZeile(modus, grund) {
  if (modus === 'nachbau') return grund === 'nicht-erreichbar' ? HINWEIS_NICHT_ERREICHBAR : HINWEIS_ERZWUNGEN;
  return grund === 'erreichbar' ? HINWEIS_ECHT : '';
}

// Echt oder Nachbau – einmal je Lauf bestimmt. Steht der Modus schon in der
// Umgebung (KATASTER, von Hand oder von tests/browser.cjs), gilt er.
// Sonst wird einmal geprüft; das Ergebnis kommt in die Umgebung (KATASTER,
// KATASTER_GRUND) – so erben es auch Tests, die danach gestartet werden.
// optionen (für den Selbsttest): { umgebung, pruefe, melde }.
// Rückgabe: „echt“ oder „nachbau“.
let gewaehlt = null;
async function modus({ umgebung = process.env, pruefe = katasterErreichbar, melde = (zeile) => console.log(zeile) } = {}) {
  if (gewaehlt && umgebung === process.env) return gewaehlt;
  let { modus: m, grund } = modusAusUmgebung(umgebung);
  if (!m) {
    const erreichbar = await pruefe();
    m = erreichbar ? 'echt' : 'nachbau';
    grund = erreichbar ? 'erreichbar' : 'nicht-erreichbar';
    umgebung.KATASTER = m;
    umgebung.KATASTER_GRUND = grund;
  }
  const zeile = hinweisZeile(m, grund);
  if (zeile) melde(zeile);
  if (umgebung === process.env) gewaehlt = m;
  return m;
}

// Der Modus dieses Laufs, ohne zu prüfen (nach modus(); sonst aus der
// Umgebung).
function aktiverModus() {
  return gewaehlt || modusAusUmgebung(process.env).modus || 'echt';
}

// Für eine eigene Regel eines Tests (page.route): die Anfrage weiterreichen
// – im echten Modus ins Netz (wie bisher route.continue()), im Nachbau an
// den Nachbau (route.fallback(): die nächste passende Regel – der Nachbau
// ist früher angelegt).
function weiter(route) {
  return aktiverModus() === 'nachbau' ? route.fallback() : route.continue();
}

// Für Prüfungen, deren Sollwerte vom Kataster abhängen: Im echten Modus
// bleibt der Name, wie er ist. Im Nachbau stehen darin statt der echten
// Werte die der erfundenen Welt (ersatz: Liste von [echt, erfunden]), und
// hinten steht der Vermerk „[Nachbau]“.
function kennzeichne(name, ersatz = []) {
  if (aktiverModus() !== 'nachbau') return name;
  let text = name;
  for (const [echt, erfunden] of ersatz) text = text.split(echt).join(erfunden);
  return text + ' [Nachbau]';
}

// -------------------------------------------------------------------------
// Der Nachbau als Dienst: zählen und im Browser einhängen
// -------------------------------------------------------------------------
// Rückgabe: das Objekt „dienst“:
//   anfragen       Zahl aller Anfragen an www.wfs.nrw.de
//   liste          je Anfrage { art, adresse }
//   zahl(art)      Zahl der Anfragen einer Art (siehe ARTEN)
//   fehler         was der Nachbau nicht verstand (Art „fremd“) oder was in
//                  ihm schiefging – sollte leer bleiben; die Tests prüfen
//                  das am Ende
//   antwort(adr)   die Antwort auf eine Adresse (zählt mit)
//   anbinden(page) hängt den Nachbau in eine Playwright-Seite ein (oder in
//                  einen BrowserContext)
function katasterNachbau() {
  const dienst = { anfragen: 0, liste: [], fehler: [] };
  dienst.zahl = (art) => dienst.liste.filter((a) => a.art === art).length;
  dienst.antwort = (adresse) => {
    const a = baueAntwort(adresse);
    dienst.anfragen++;
    dienst.liste.push({ art: a.art, adresse });
    if (a.art === 'fremd') dienst.fehler.push(`${a.grund} (${adresse.slice(0, 160)})`);
    return a;
  };
  dienst.anbinden = async (seite) => {
    await seite.route(MUSTER, async (route) => {
      let a;
      try {
        a = dienst.antwort(route.request().url());
      } catch (fehler) {
        // Ein Fehler im Nachbau selbst: merken und die Anfrage abbrechen,
        // damit die Seite nicht auf eine Antwort wartet, die nie kommt.
        dienst.fehler.push('Fehler im Nachbau: ' + String((fehler && fehler.message) || fehler));
        try { await route.abort(); } catch (e) { /* Seite schon zu */ }
        return;
      }
      try {
        await route.fulfill({ status: a.status, contentType: a.contentType, headers: a.headers, body: a.body });
      } catch (e) {
        // Seite schon zu oder Anfrage inzwischen abgebrochen – nichts zu tun.
      }
    });
  };
  return dienst;
}

// Für die Browser-Tests in einem Schritt: den Modus bestimmen und – im
// Nachbau – einen Nachbau anlegen. Rückgabe: der Nachbau – oder null, wenn
// das echte Kataster gilt.
async function vorbereiten() {
  return (await modus()) === 'nachbau' ? katasterNachbau() : null;
}

// Welt und Werte sind fest: Kein Test soll sie aus Versehen für die anderen
// verändern (eingefroren – ein Schreibversuch wirft einen Fehler).
const einfrieren = (x) => {
  if (x && typeof x === 'object') { Object.values(x).forEach(einfrieren); Object.freeze(x); }
  return x;
};
[WELT, WERTE].forEach(einfrieren);

module.exports = {
  DIENST, MUSTER, ABFRAGE_NACH_KENNZEICHEN, NAMENSRAUM, BEZUGSSYSTEM, PRUEF_ADRESSE, PRUEF_ZEITGRENZE_MS,
  HINWEIS_NICHT_ERREICHBAR, HINWEIS_ERZWUNGEN, HINWEIS_ECHT, ARTEN,
  OST0, NORD0, WELT, WERTE, flurstueck, flaecheVon, punktImRing, ringImRahmen,
  baueAntwort, katasterErreichbar, modusAusUmgebung, hinweisZeile, modus, aktiverModus, weiter, kennzeichne,
  katasterNachbau, vorbereiten,
};
