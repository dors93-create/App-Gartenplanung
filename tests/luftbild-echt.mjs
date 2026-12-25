// =========================================================================
// Grünriss – echte Luftbilder für die Abstimmung (Schritt 4, C11): der Lader
// -------------------------------------------------------------------------
// Liest einen der drei öffentlichen Orte aus tests/daten/luftbild/ und gibt
// GENAU die Eingaben zurück, die die Bausteine von Schritt 4 in der App
// bekämen – alle im selben Rahmen (Herkunft und Prüfsummen der Daten:
// tests/daten/luftbild/QUELLE.md):
//
//   coesfeld-garten  ein Garten im Coesfelder Wohnblock: das echte
//                    Flurstück (Flur 34, Flurstück 50), Rahmen mit 15 m Rand
//                    wie in der App. Flug am 07.04.2026 (Frühjahr).
//   coesfeld-block   der ganze Block in einem Stück (102 m × 102 m) – ohne
//                    Grundstück, nur zum Messen. Größer, als die App rechnet
//                    (463.080 statt höchstens 400.000 Bildpunkte); einzelne
//                    Gärten darin schneidet gartenImBlock heraus.
//   roxel            Münster-Roxel nahe dem Ortskern: ein GEDACHTES
//                    Grundstück (63 m × 63 m, kein Flurstück) mit 15 m Rand.
//                    Flug am 27.02.2026 (Winter), zwei Luftbild-Kacheln.
//
// So kommen die Eingaben zustande – über dieselben Wege wie in der App und
// auf der Hol-Seite (die die Daten am 24.12.2026 mit dem iPhone geholt hat):
//   - Farb- und Infrarotbild, Flugdatum: ladeAnalysebild (analysebild.js)
//     mit einem nachgestellten Dienst, der aus den Dateien antwortet. Der
//     Block geht – wie auf der Hol-Seite – an der Grenze von 400.000
//     Bildpunkten vorbei: dieselben Adressen und Prüfungen, nur einzeln.
//     Gelesen wird mit dem eigenen PNG-Leser des Projekts (hoehen.js).
//   - Höhen: ladeHoehen (hoehen.js) mit demselben nachgestellten Dienst.
//   - Gebäude (eigene und die der Nachbarn): holeGebaeude (bestand.js) mit
//     15 m Rand. bestand.js fragt mit fetch und liest mit dem DOMParser des
//     Browsers – beides gibt es in Node nicht. Für die Dauer dieses einen
//     Aufrufs stehen darum zwei kleine Ersätze bereit (siehe
//     mitBrowserErsatz): ein fetch, das aus der Datei antwortet, und ein
//     DOMParser, der genau so viel XML liest, wie bestand.js braucht.
//   - Das Grundstück: wie grundstueck.js es aus der Antwort des Katasters
//     liest (Flurstück), bzw. das gedachte Quadrat.
// Jede Anfrage, die die Bausteine stellen, muss Zeichen für Zeichen die
// sein, die das iPhone gestellt hat (ERWARTET). Fragen sie anders – etwa,
// weil sich der Rand oder das Gitter geändert hat –, passen die Dateien
// nicht mehr, und der Lader bricht mit einer Erklärung ab, statt still
// falsche Eingaben zu liefern. Ebenso prüft er die Bildpunkte gegen die
// Prüfsummen, die das iPhone beim Lesen bestimmt hat.
//
// Nur Rechnen und Dateien lesen – keine Anfrage ins Netz.
//
// Benutzung (etwa in einem Werkstatt-Skript oder einem späteren Test):
//   import { ladeOrt, raster } from "./luftbild-echt.mjs";
//   const ort = await ladeOrt("coesfeld-garten");
//   const R = raster(ort);   // analyseRaster mit Höhen, Grundstück, Gebäuden
//   const erg = erkenneFlaechen(R, { jahreszeit: ort.jahreszeit, flug: ort.flug,
//                                    grundstueck: ort.grundstueck, gebaeude: ort.gebaeude });
// Selbstprüfung: node tests/luftbild-echt.mjs (lädt alle drei Orte).
// =========================================================================

import fs from "node:fs";
import crypto from "node:crypto";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import proj4 from "proj4";

const A = await import(new URL("../src/analysebild.js", import.meta.url).href);
const H = await import(new URL("../src/hoehen.js", import.meta.url).href);
const BESTAND = await import(new URL("../src/bestand.js", import.meta.url).href);

// -------------------------------------------------------------------------
// 1. Feste Werte
// -------------------------------------------------------------------------
// Wo die Daten liegen.
export const DATEN = new URL("./daten/luftbild/", import.meta.url);

// Die Dienste – dieselben Adressen wie in der App (main.js: DOP_INFO_URL;
// hoehen.js: NDOM_WMS_URL aus main.js; bestand.js: WFS_URL) und auf der
// Hol-Seite. Angefragt wird keiner von ihnen: Der nachgestellte Dienst
// (dateiDienst) antwortet aus den Dateien.
export const DIENST_LUFTBILD = "https://www.wms.nrw.de/geobasis/wms_nw_dop";
export const DIENST_HOEHEN = "https://www.wms.nrw.de/geobasis/wms_nw_ndom";
export const DIENST_KATASTER = "https://www.wfs.nrw.de/geobasis/wfs_nw_alkis_vereinfacht";

// Rand um das Grundstück für Höhen und Kataster – wie die App (hoehen.js
// RAND_M; der Editor fragt holeGebaeude mit 15 m Rand).
const RAND_M = 15;

// Der Coesfelder Block – genau der Rahmen der echten Höhen in
// tests/daten/hoehen/A_coesfeld_block.json (102 m × 102 m, ganze Meter).
const COESFELD_BLOCK = Object.freeze({ west: 373332, sued: 5757202, ost: 373434, nord: 5757304 });

// Das gedachte Grundstück in Münster-Roxel (63 m × 63 m, Vielfache von
// 3 m – so liegen Luftbild, Höhen und Kataster genau auf demselben Rahmen;
// gewählt auf der Hol-Seite, siehe QUELLE.md).
const ROXEL_GRUNDSTUECK = Object.freeze([
  [399171, 5756970], [399234, 5756970], [399234, 5757033], [399171, 5757033], [399171, 5756970],
]);

const ringAus = ({ west, sued, ost, nord }) => [[west, sued], [ost, sued], [ost, nord], [west, nord], [west, sued]];

// -------------------------------------------------------------------------
// 2. Die Orte
// -------------------------------------------------------------------------
// Je Ort: welche Datei welche Anfrage beantwortet (Namen in
// tests/daten/luftbild/, „../hoehen/…“ in tests/daten/hoehen/), wie das
// Grundstück zustande kommt – und was herauskommen muss (soll), so wie es
// das iPhone gemessen hat (Hol-Seite, Bericht vom 24.12.2026).
//
// Zwei Besonderheiten (Begründung in QUELLE.md):
//   - Die Bilder des Gartens liegen nicht doppelt da: 178.650 seiner
//     198.602 Bildpunkte (90 %) sind bitgleich im Bild des Blocks. Der Rest
//     (ein Streifen von 7,35 m im Osten und eine Zeile von 0,15 m im Norden
//     ragt über den Block hinaus) liegt in „…-rest.png“; dort ist alles, was
//     im Block liegt, durchsichtig. setzeGartenZusammen fügt beides wieder
//     zusammen – geprüft gegen die Prüfsumme der Bildpunkte vom iPhone.
//   - Höhen des Blocks und Stand der Höhen in Coesfeld sind bitgleich zu den
//     Dateien in tests/daten/hoehen/ (Probe vom 23.12.2026) – sie werden von
//     dort gelesen.
const ORTE_LISTE = [
  {
    name: "coesfeld-garten",
    titel: "Coesfeld – ein Garten im Wohnblock (Flur 34, Flurstück 50)",
    weg: "app",
    gedacht: false,
    // Das echte Flurstück: aus der Antwort des Katasters, wie grundstueck.js
    // es liest (Kennzeichen = flstkennz).
    grundstueck: { kennzeichen: "05516803400050______", datei: "coesfeld-garten-flurstuecke.xml" },
    dateien: {
      farbe: { block: "coesfeld-block-farbe.png", rest: "coesfeld-garten-farbe-rest.png" },
      infrarot: { block: "coesfeld-block-infrarot.png", rest: "coesfeld-garten-infrarot-rest.png" },
      flugdatum: { "373_5757": "coesfeld-flugdatum-373_5757.xml" },
      hoehen: "coesfeld-garten-hoehen.png",
      hoehenStand: "../hoehen/coesfeld_info.xml",
      gebaeude: "coesfeld-garten-gebaeude.xml",
      flurstuecke: "coesfeld-garten-flurstuecke.xml",
    },
    erwartet: {
      farbe: "https://www.wms.nrw.de/geobasis/wms_nw_dop?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=nw_dop_rgb&STYLES=&SRS=EPSG:25832&BBOX=373366.50,5757244.50,373441.35,5757304.20&WIDTH=499&HEIGHT=398&FORMAT=image/png&TRANSPARENT=TRUE",
      infrarot: "https://www.wms.nrw.de/geobasis/wms_nw_dop?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=nw_dop_cir&STYLES=&SRS=EPSG:25832&BBOX=373366.50,5757244.50,373441.35,5757304.20&WIDTH=499&HEIGHT=398&FORMAT=image/png&TRANSPARENT=TRUE",
      "flugdatum:373_5757": "https://www.wms.nrw.de/geobasis/wms_nw_dop?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&STYLES=&CRS=EPSG:25832&BBOX=373353.9,5757224.3,373453.9,5757324.3&WIDTH=101&HEIGHT=101&I=50&J=50&INFO_FORMAT=application/vnd.ogc.gml&FEATURE_COUNT=5&LAYERS=nw_dop_utm_info&QUERY_LAYERS=nw_dop_utm_info",
      hoehenStand: "https://www.wms.nrw.de/geobasis/wms_nw_ndom?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&STYLES=&CRS=EPSG:25832&BBOX=373354.0,5757224.5,373454.0,5757324.5&WIDTH=101&HEIGHT=101&I=50&J=50&INFO_FORMAT=application/vnd.ogc.gml&FEATURE_COUNT=1&LAYERS=nw_ndom_info&QUERY_LAYERS=nw_ndom_info",
      // Die Höhen mit dem Farbstil von hoehen.js (6.643 Zeichen): der Teil
      // vor „&SLD_BODY=“ und die Prüfsumme der ganzen Adresse.
      hoehen: { vorne: "https://www.wms.nrw.de/geobasis/wms_nw_ndom?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=nw_ndom&SRS=EPSG:25832&BBOX=373366,5757244,373442,5757305&WIDTH=304&HEIGHT=244&FORMAT=image/png&TRANSPARENT=TRUE", sha256: "1a0b33a3ef4ff151d11696ae2c78bf29bc44d670a88c4545e84fa46c37477db1" },
      gebaeude: "https://www.wfs.nrw.de/geobasis/wfs_nw_alkis_vereinfacht?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=ave:GebaeudeBauwerk&COUNT=500&SRSNAME=urn:ogc:def:crs:EPSG::25832&BBOX=373366,5757244,373442,5757305,urn:ogc:def:crs:EPSG::25832",
    },
    soll: {
      k: { west: 2489110, sued: 38381630, ost: 2489609, nord: 38382028 },
      rgbaSha256: { farbe: "e6f837c2eea1196dbd7e7be8b2e80ab7c47a02b0380a8b1f7921fe0d7d9894ce", infrarot: "dffb816e9e75075c2c404a921f7ece67a3948922e755c77a79e691184f9938d0" },
      // So groß waren die Antworten des Dienstes (der Garten wird aus Block
      // und Rest neu zusammengesetzt – ladeAnalysebild zählt dann andere
      // Bytes).
      pngBytes: { farbe: 556196, infrarot: 575065 },
      flug: { "373_5757": "2026-04-07" },
      hoehen: { spalten: 152, zeilen: 122, zaehlung: { daten: 18544, leer: 0, fremd: 0, ungleich: 0 }, kachel: "ndom50_32373_5757_1_nw_2024" },
      gebaeude: 15,
      flurstuecke: 14,
    },
  },
  {
    name: "coesfeld-block",
    titel: "Coesfeld – der ganze Wohnblock in einem Stück (102 m × 102 m, nur zum Messen)",
    weg: "ganz",
    gedacht: false,
    grundstueck: null,
    dateien: {
      farbe: "coesfeld-block-farbe.png",
      infrarot: "coesfeld-block-infrarot.png",
      flugdatum: { "373_5757": "coesfeld-flugdatum-373_5757.xml" },
      hoehen: "../hoehen/A_coesfeld_block.png",
      hoehenStand: "../hoehen/coesfeld_info.xml",
      gebaeude: "coesfeld-block-gebaeude.xml",
      flurstuecke: "coesfeld-block-flurstuecke.xml",
    },
    erwartet: {
      farbe: "https://www.wms.nrw.de/geobasis/wms_nw_dop?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=nw_dop_rgb&STYLES=&SRS=EPSG:25832&BBOX=373332.00,5757201.90,373434.00,5757304.05&WIDTH=680&HEIGHT=681&FORMAT=image/png&TRANSPARENT=TRUE",
      infrarot: "https://www.wms.nrw.de/geobasis/wms_nw_dop?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=nw_dop_cir&STYLES=&SRS=EPSG:25832&BBOX=373332.00,5757201.90,373434.00,5757304.05&WIDTH=680&HEIGHT=681&FORMAT=image/png&TRANSPARENT=TRUE",
      "flugdatum:373_5757": "https://www.wms.nrw.de/geobasis/wms_nw_dop?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&STYLES=&CRS=EPSG:25832&BBOX=373333.0,5757203.0,373433.0,5757303.0&WIDTH=101&HEIGHT=101&I=50&J=50&INFO_FORMAT=application/vnd.ogc.gml&FEATURE_COUNT=5&LAYERS=nw_dop_utm_info&QUERY_LAYERS=nw_dop_utm_info",
      hoehenStand: "https://www.wms.nrw.de/geobasis/wms_nw_ndom?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&STYLES=&CRS=EPSG:25832&BBOX=373333.0,5757203.0,373433.0,5757303.0&WIDTH=101&HEIGHT=101&I=50&J=50&INFO_FORMAT=application/vnd.ogc.gml&FEATURE_COUNT=1&LAYERS=nw_ndom_info&QUERY_LAYERS=nw_ndom_info",
      hoehen: { vorne: "https://www.wms.nrw.de/geobasis/wms_nw_ndom?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=nw_ndom&SRS=EPSG:25832&BBOX=373332,5757202,373434,5757304&WIDTH=408&HEIGHT=408&FORMAT=image/png&TRANSPARENT=TRUE", sha256: "1805576c5d36a3956cfe2396084ad89fc576545b10e4b74eeef2ca0156426686" },
      gebaeude: "https://www.wfs.nrw.de/geobasis/wfs_nw_alkis_vereinfacht?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=ave:GebaeudeBauwerk&COUNT=500&SRSNAME=urn:ogc:def:crs:EPSG::25832&BBOX=373332,5757202,373434,5757304,urn:ogc:def:crs:EPSG::25832",
    },
    soll: {
      k: { west: 2488880, sued: 38381346, ost: 2489560, nord: 38382027 },
      rgbaSha256: { farbe: "a4eb5ada7a91a4a3deebd45b51ae2c707532aacdb4ed635c49bf33c9e1f4a646", infrarot: "7bd758e4093f4e10a1ae842859a062bd888f89836496fab33af6bbd70580996a" },
      pngBytes: { farbe: 1286286, infrarot: 1341497 },
      flug: { "373_5757": "2026-04-07" },
      hoehen: { spalten: 204, zeilen: 204, zaehlung: { daten: 41616, leer: 0, fremd: 0, ungleich: 0 }, kachel: "ndom50_32373_5757_1_nw_2024" },
      gebaeude: 43,
      flurstuecke: 22,
    },
  },
  {
    name: "roxel",
    titel: "Münster-Roxel – nahe dem Ortskern (gedachtes Grundstück 63 m × 63 m)",
    weg: "app",
    gedacht: true,
    grundstueck: { ring: ROXEL_GRUNDSTUECK },
    dateien: {
      farbe: "roxel-farbe.png",
      infrarot: "roxel-infrarot.png",
      flugdatum: { "399_5756": "roxel-flugdatum-399_5756.xml", "399_5757": "roxel-flugdatum-399_5757.xml" },
      hoehen: "roxel-hoehen.png",
      hoehenStand: "roxel-hoehen-stand.xml",
      gebaeude: "roxel-gebaeude.xml",
      flurstuecke: "roxel-flurstuecke.xml",
    },
    erwartet: {
      farbe: "https://www.wms.nrw.de/geobasis/wms_nw_dop?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=nw_dop_rgb&STYLES=&SRS=EPSG:25832&BBOX=399156.00,5756955.00,399249.00,5757048.00&WIDTH=620&HEIGHT=620&FORMAT=image/png&TRANSPARENT=TRUE",
      infrarot: "https://www.wms.nrw.de/geobasis/wms_nw_dop?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=nw_dop_cir&STYLES=&SRS=EPSG:25832&BBOX=399156.00,5756955.00,399249.00,5757048.00&WIDTH=620&HEIGHT=620&FORMAT=image/png&TRANSPARENT=TRUE",
      "flugdatum:399_5756": "https://www.wms.nrw.de/geobasis/wms_nw_dop?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&STYLES=&CRS=EPSG:25832&BBOX=399152.5,5756927.5,399252.5,5757027.5&WIDTH=101&HEIGHT=101&I=50&J=50&INFO_FORMAT=application/vnd.ogc.gml&FEATURE_COUNT=5&LAYERS=nw_dop_utm_info&QUERY_LAYERS=nw_dop_utm_info",
      "flugdatum:399_5757": "https://www.wms.nrw.de/geobasis/wms_nw_dop?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&STYLES=&CRS=EPSG:25832&BBOX=399152.5,5756974.0,399252.5,5757074.0&WIDTH=101&HEIGHT=101&I=50&J=50&INFO_FORMAT=application/vnd.ogc.gml&FEATURE_COUNT=5&LAYERS=nw_dop_utm_info&QUERY_LAYERS=nw_dop_utm_info",
      hoehenStand: "https://www.wms.nrw.de/geobasis/wms_nw_ndom?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&STYLES=&CRS=EPSG:25832&BBOX=399152.5,5756951.5,399252.5,5757051.5&WIDTH=101&HEIGHT=101&I=50&J=50&INFO_FORMAT=application/vnd.ogc.gml&FEATURE_COUNT=1&LAYERS=nw_ndom_info&QUERY_LAYERS=nw_ndom_info",
      hoehen: { vorne: "https://www.wms.nrw.de/geobasis/wms_nw_ndom?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=nw_ndom&SRS=EPSG:25832&BBOX=399156,5756955,399249,5757048&WIDTH=372&HEIGHT=372&FORMAT=image/png&TRANSPARENT=TRUE", sha256: "a215d43a3571401045a73910e9315d0a5f0766d132ddbd1ca5b8298695cd498b" },
      gebaeude: "https://www.wfs.nrw.de/geobasis/wfs_nw_alkis_vereinfacht?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=ave:GebaeudeBauwerk&COUNT=500&SRSNAME=urn:ogc:def:crs:EPSG::25832&BBOX=399156,5756955,399249,5757048,urn:ogc:def:crs:EPSG::25832",
    },
    soll: {
      k: { west: 2661040, sued: 38379700, ost: 2661660, nord: 38380320 },
      rgbaSha256: { farbe: "54c6021f51b217c6c72e42f40d77939e5aaa93095db04265a78531a9867fee5c", infrarot: "8d080c26433b25829bdc4aee8f9b345c11a2372c410cce57f5dc66cdc0a23b0c" },
      pngBytes: { farbe: 1045030, infrarot: 1016212 },
      flug: { "399_5756": "2026-02-27", "399_5757": "2026-02-27" },
      hoehen: { spalten: 186, zeilen: 186, zaehlung: { daten: 34596, leer: 0, fremd: 0, ungleich: 0 }, kachel: "ndom50_32399_5757_1_nw_2024" },
      gebaeude: 26,
      flurstuecke: 44,
    },
  },
];
export const ORTE = Object.freeze(Object.fromEntries(ORTE_LISTE.map((o) => [o.name, o])));
export const ORT_NAMEN = Object.freeze(ORTE_LISTE.map((o) => o.name));

// Die Prüfsumme (SHA-256) jeder Datei, die der Lader liest – dieselben wie
// in QUELLE.md. Eine veränderte Datei fällt so sofort auf.
export const PRUEFSUMMEN = Object.freeze({
  "coesfeld-block-farbe.png": "4a784e60388f0c1da861c6dec1fb1c51f4551702acf08d50ca896306f32567a9",
  "coesfeld-block-infrarot.png": "ae961e95cee3b65c9782dc46c88529ea5e8cc99f4019e2a61ac28663bc49c00f",
  "coesfeld-block-flurstuecke.xml": "3a94f07b3adc89d7c4cb947c75f09a51c99f2a921438dd85b3d4596100b9077f",
  "coesfeld-block-gebaeude.xml": "3d9e22da2ff5d2a4829608d9fc384c889f0aabcac18dd9b3eb6aafb45ad85651",
  "coesfeld-flugdatum-373_5757.xml": "35d0e42e0e457e71994cc14d28290b5cceb4b65afe70853961a3aa1b72de353a",
  "coesfeld-garten-farbe-rest.png": "9c9b52d8263802335d9a4ffa3dab80378bb338b158ed601e569f161c3eb2b396",
  "coesfeld-garten-infrarot-rest.png": "bcb410a56d67dd00fc58efd77471e93e5643881ac01a66c9a8fdac9f21ddcb98",
  "coesfeld-garten-hoehen.png": "619f5e80e1faa09141204fa63653b7fe0cfa1cdadfedb57ad8f59bc9ee6a120c",
  "coesfeld-garten-flurstuecke.xml": "e5698d0e2c3538f404b66e33757d498c46c40278a8b97f392f4bb15a9d6533db",
  "coesfeld-garten-gebaeude.xml": "1214447616659792aaa3c0829af51cec5ccfa72d9127fc9635903742deb1b9ea",
  "roxel-farbe.png": "48fffec8640b0b10b7b00e7ccf387ae914b15e66442d1a4f4f568d64d28a04eb",
  "roxel-infrarot.png": "7cad68e329ee1d407589b542fe005972ca2509da0c131f418c55b537939f43f5",
  "roxel-flugdatum-399_5756.xml": "7b50685b83a3ab540747fc6f313c8e0a7afa0f2c01309fcfc3a0ce05855b2042",
  "roxel-flugdatum-399_5757.xml": "98e0ad3c22aeb9788cd5446cb0253f8f6542d49107e71d1f80c6819b21eac638",
  "roxel-hoehen-stand.xml": "579c0c56e298e6c3c52454f63e535b2e94dc6153d200f86a98f2142be0160244",
  "roxel-hoehen.png": "b756f89c6e5fd1bcd9c6f9981d3e24b04a453cb6591bd3c69937e6dc471b7208",
  "roxel-flurstuecke.xml": "40253d851e0ee08483fd9d87cf1fb9b9ac442fa0a83c3ee1e593f4a836aa14b3",
  "roxel-gebaeude.xml": "e7490b89548d4b14b88aa64e34f4b45449c559860f94094efa24eac64f711dff",
  "../hoehen/A_coesfeld_block.png": "145b79c91d14376cbfaa7702ff0eacd2f1762adc1d3504b4113d9160d73045da",
  "../hoehen/coesfeld_info.xml": "26ab9ea25152d1160d8aed799a1c8f05299376999e16599ffb500d3fa0350bd8",
});

// -------------------------------------------------------------------------
// 3. Kleine Helfer
// -------------------------------------------------------------------------
const sha256 = (daten) => crypto.createHash("sha256").update(daten).digest("hex");
const nachLngLat = (e, n) => proj4("EPSG:25832", "EPSG:4326", [e, n]); // wie grundstueck.js (bestand.js legt EPSG:25832 an)

// Eine Datei lesen (als Bytes) – und ihre Prüfsumme prüfen.
function liesDatei(name) {
  const bytes = new Uint8Array(fs.readFileSync(new URL(name, DATEN)));
  const soll = PRUEFSUMMEN[name];
  if (!soll) throw new Error(`luftbild-echt: Für „${name}“ ist keine Prüfsumme hinterlegt.`);
  const ist = sha256(bytes);
  if (ist !== soll) throw new Error(`luftbild-echt: „${name}“ ist verändert (Prüfsumme ${ist.slice(0, 12)}… statt ${soll.slice(0, 12)}…).`);
  return bytes;
}
const alsText = (bytes) => new TextDecoder("utf-8").decode(bytes);

// -------------------------------------------------------------------------
// 4. Ein kleiner Ersatz für den DOMParser des Browsers
// -------------------------------------------------------------------------
// bestand.js (Gebäude) liest die Antwort des Katasters mit
//   new DOMParser().parseFromString(text, "application/xml"),
//   dokument.documentElement.localName (ist die Antwort überhaupt eine
//   Liste von Gebäuden, „FeatureCollection“?),
//   dokument.getElementsByTagName("parsererror") (ließ sie sich lesen?),
//   element.getElementsByTagNameNS("*", name) und element.textContent.
// Genau das – und nicht mehr – kann der Ersatz: Er liest wohlgeformtes XML
// (Elemente, Text, Kommentare, CDATA; Attribute werden übergangen),
// getElementsByTagNameNS("*", name) liefert alle Elemente darunter mit
// diesem Namen ohne Präfix („gml:posList“ → „posList“) in der Reihenfolge
// der Datei, textContent den ganzen Text darin. Unlesbares wirft einen
// Fehler (der Browser lieferte ein Dokument mit <parsererror>).
// (Einbau C7: Das heutige bestand.js prüft die Wurzel und „parsererror“ –
// seit der Prüfung von Schritt 2, damit eine Fehlermeldung des Dienstes
// nicht als „keine Gebäude“ gilt. Ohne documentElement, localName und
// getElementsByTagName scheiterte hier jede Antwort mit „Die Antwort ist
// keine Liste von Gebäuden (leer)“.)
class XmlElement {
  constructor(name) {
    this.name = name;
    this.lokal = name.includes(":") ? name.slice(name.indexOf(":") + 1) : name;
    this.kinder = []; // Elemente und Texte, in der Reihenfolge der Datei
  }
  // Der Name ohne Präfix – wie element.localName im Browser
  // („wfs:FeatureCollection“ → „FeatureCollection“).
  get localName() {
    return this.lokal;
  }
  get textContent() {
    return this.kinder.map((k) => (typeof k === "string" ? k : k.textContent)).join("");
  }
  getElementsByTagNameNS(_namensraum, lokal) {
    return this.elementeDarunter((k) => lokal === "*" || k.lokal === lokal);
  }
  // Alle Elemente darunter mit genau diesem Namen, so wie er in der Datei
  // steht (mit Präfix: „gml:posList“) – so vergleicht der Browser in einem
  // XML-Dokument. bestand.js fragt damit nach „parsererror“; das findet der
  // Ersatz nie (bei Unlesbarem wirft er gleich einen Fehler, siehe oben).
  getElementsByTagName(name) {
    return this.elementeDarunter((k) => name === "*" || k.name === name);
  }
  // Alle Elemente darunter (in der Reihenfolge der Datei), für die „passt“
  // gilt.
  elementeDarunter(passt) {
    const treffer = [];
    const suche = (e) => {
      for (const k of e.kinder) {
        if (typeof k === "string") continue;
        if (passt(k)) treffer.push(k);
        suche(k);
      }
    };
    suche(this);
    return treffer;
  }
}
// Das Dokument: ein Element ohne eigenen Namen, dazu documentElement – das
// oberste Element (in einer Antwort des Katasters wfs:FeatureCollection),
// ohne Element null. So wie im Browser.
class XmlDokument extends XmlElement {
  constructor() {
    super("#dokument");
  }
  get documentElement() {
    return this.kinder.find((k) => typeof k !== "string") || null;
  }
}

const ENTITAETEN = { lt: "<", gt: ">", amp: "&", quot: '"', apos: "'" };
const ohneEntitaeten = (t) =>
  t.replace(/&(#x[0-9a-fA-F]+|#\d+|lt|gt|amp|quot|apos);/g, (_, e) =>
    e[0] === "#" ? String.fromCodePoint(e[1] === "x" ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENTITAETEN[e]);

export function leseXml(text) {
  const dokument = new XmlDokument();
  const stapel = [dokument];
  // Der Reihe nach: Kommentar, Verarbeitungsanweisung (<?xml …?>), CDATA,
  // DOCTYPE, End-Tag, Start-Tag (Attribute in Anführungszeichen; „/>“ =
  // leeres Element), Text.
  const teil = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[([\s\S]*?)\]\]>|<!DOCTYPE[^>]*>|<\/([^\s>]+)\s*>|<([^\s/>!?]+)(?:\s+[^\s=/>]+\s*=\s*(?:"[^"]*"|'[^']*'))*\s*(\/?)>|([^<]+)/g;
  let m, bis = 0;
  while ((m = teil.exec(text))) {
    if (m.index !== bis) break; // etwas, das keines der Muster trifft
    bis = teil.lastIndex;
    const oben = stapel[stapel.length - 1];
    if (m[1] !== undefined) oben.kinder.push(m[1]);
    else if (m[2] !== undefined) {
      if (oben.name !== m[2]) throw new Error(`luftbild-echt: XML unlesbar – </${m[2]}> schließt <${oben.name}>.`);
      stapel.pop();
    } else if (m[3] !== undefined) {
      const e = new XmlElement(m[3]);
      oben.kinder.push(e);
      if (!m[4]) stapel.push(e);
    } else if (m[5] !== undefined) oben.kinder.push(ohneEntitaeten(m[5]));
  }
  if (bis !== text.length || stapel.length !== 1) throw new Error("luftbild-echt: XML unlesbar (nicht wohlgeformt).");
  return dokument;
}
class DomParserErsatz {
  parseFromString(text) {
    return leseXml(String(text));
  }
}

// mitBrowserErsatz(fetchErsatz, aufgabe) → Ergebnis von aufgabe()
// Für die Dauer von aufgabe (asynchron) gelten globalThis.fetch =
// fetchErsatz und – wenn es keinen gibt – globalThis.DOMParser =
// DomParserErsatz; danach ist alles wie vorher. Mehrere Aufrufe laufen
// nacheinander (sonst überschnitten sich die Ersätze).
let warteschlange = Promise.resolve();
function mitBrowserErsatz(fetchErsatz, aufgabe) {
  const lauf = warteschlange.then(async () => {
    const vorher = { fetch: globalThis.fetch, DOMParser: globalThis.DOMParser };
    globalThis.fetch = fetchErsatz;
    if (typeof vorher.DOMParser !== "function") globalThis.DOMParser = DomParserErsatz;
    try {
      return await aufgabe();
    } finally {
      globalThis.fetch = vorher.fetch;
      if (typeof vorher.DOMParser !== "function") delete globalThis.DOMParser;
    }
  });
  warteschlange = lauf.catch(() => {});
  return lauf;
}

// -------------------------------------------------------------------------
// 5. Flurstücke lesen – wie grundstueck.js
// -------------------------------------------------------------------------
// Je <wfs:member> ein Flurstück: der erste Umriss (posList, EPSG:25832),
// Kennung = flstkennz (sonst oid), die Angaben wie in grundstueck.js. Die
// Lagebezeichnung ist in den abgelegten Antworten geleert (QUELLE.md).
// Rückgabe: [{ id, ring25832, ringLngLat, info, nutzung, amtlicheFlaeche }]
export function leseFlurstuecke(xmlText) {
  const xml = new DomParserErsatz().parseFromString(xmlText);
  const liste = [];
  for (const m of xml.getElementsByTagNameNS("*", "member")) {
    const pos = m.getElementsByTagNameNS("*", "posList")[0];
    if (!pos) continue;
    const z = pos.textContent.trim().split(/\s+/).map(Number);
    const ring25832 = [];
    for (let i = 0; i + 1 < z.length; i += 2) ring25832.push([z[i], z[i + 1]]);
    if (ring25832.length < 4) continue;
    const feld = (name) => {
      const e = m.getElementsByTagNameNS("*", name)[0];
      return e ? e.textContent.trim() : "";
    };
    const teile = [];
    if (feld("gemarkung")) teile.push("Gemarkung " + feld("gemarkung"));
    if (feld("flur")) teile.push("Flur " + feld("flur"));
    if (feld("flstnrzae")) teile.push("Flurstück " + feld("flstnrzae"));
    liste.push({
      id: feld("flstkennz") || feld("oid") || ring25832[0].join(","),
      ring25832,
      ringLngLat: ring25832.map(([e, n]) => nachLngLat(e, n)),
      info: teile.join(", "),
      nutzung: feld("tntxt"),
      amtlicheFlaeche: Number(feld("flaeche")) || null,
    });
  }
  return liste;
}

// -------------------------------------------------------------------------
// 6. Der nachgestellte Dienst: antwortet aus den Dateien
// -------------------------------------------------------------------------
// dateiDienst(ort, { kataster }) → { holen, angefragt, fehler }
//   holen(adresse, init)  wie fetch: eine Response mit den Bytes der Datei
//                         (Status 200, Inhaltstyp wie beim Dienst)
//   angefragt             [{ art, adresse }] – jede Anfrage, der Reihe nach
//   fehler                Anfragen, die nicht zu den Dateien passen – die
//                         Bausteine fangen manche Fehler selbst ab (ein
//                         fehlendes Flugdatum ist für sie kein Fehler);
//                         darum prüft ladeOrt diese Liste nach jedem Schritt.
// Erkannt wird die Art der Anfrage an Dienst, REQUEST und Ebene; dann muss
// die Adresse genau die erwartete sein (ort.erwartet).
// kataster: statt der erwarteten Antwort des Katasters diese Datei für
// JEDEN Kasten (nur für gartenImBlock – dort fragt holeGebaeude mit dem
// Kasten des Gartens, geantwortet wird mit allen Gebäuden des Blocks).
function dateiDienst(ort, { kataster = null, bilder = {} } = {}) {
  const angefragt = [], fehler = [];
  const antwort = (bytes, typ) => new Response(bytes, { status: 200, headers: { "content-type": typ } });
  function artVon(url) {
    const p = (n) => url.searchParams.get(n) || "";
    const dienst = url.origin + url.pathname;
    if (dienst === DIENST_LUFTBILD && p("REQUEST") === "GetMap" && p("LAYERS") === A.EBENE_FARBE) return "farbe";
    if (dienst === DIENST_LUFTBILD && p("REQUEST") === "GetMap" && p("LAYERS") === A.EBENE_INFRAROT) return "infrarot";
    if (dienst === DIENST_LUFTBILD && p("REQUEST") === "GetFeatureInfo" && p("QUERY_LAYERS") === A.EBENE_INFO) {
      // Die Kachel unter der Mitte des gefragten Ausschnitts
      const b = p("BBOX").split(",").map(Number);
      return "flugdatum:" + A.kachelVon([(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]);
    }
    if (dienst === DIENST_HOEHEN && p("REQUEST") === "GetMap" && p("LAYERS") === H.EBENE_HOEHEN) return p("SLD_BODY") ? "hoehen" : "hoehen-standardbild";
    if (dienst === DIENST_HOEHEN && p("REQUEST") === "GetFeatureInfo" && p("QUERY_LAYERS") === H.EBENE_INFO) return "hoehenStand";
    if (dienst === DIENST_KATASTER && p("REQUEST") === "GetFeature" && p("TYPENAMES") === "ave:GebaeudeBauwerk") return "gebaeude";
    return null;
  }
  function passt(art, adresse) {
    if (art === "gebaeude" && kataster) return true;
    const soll = ort.erwartet[art];
    if (!soll) return false;
    if (typeof soll === "string") return adresse === soll;
    return adresse.startsWith(soll.vorne + "&SLD_BODY=") && sha256(adresse) === soll.sha256;
  }
  async function holen(adresse, init = {}) {
    if (init && init.signal && init.signal.aborted) throw new DOMException("Abgebrochen", "AbortError");
    const text = String(adresse);
    const art = artVon(new URL(text));
    angefragt.push({ art, adresse: text });
    if (!art || !passt(art, text)) {
      const meldung = `Anfrage passt nicht zu den abgelegten Daten von „${ort.name}“ (${art || "unbekannte Art"}): ${text.slice(0, 260)}${text.length > 260 ? " …" : ""}` +
        (art && ort.erwartet[art] ? `\n   erwartet: ${typeof ort.erwartet[art] === "string" ? ort.erwartet[art] : ort.erwartet[art].vorne + "&SLD_BODY=…"}` : "");
      fehler.push(meldung);
      throw new Error(meldung);
    }
    const d = ort.dateien;
    if (art === "farbe" || art === "infrarot") return antwort(bilder[art] || liesDatei(d[art]), "image/png");
    if (art.startsWith("flugdatum:")) return antwort(liesDatei(d.flugdatum[art.slice(10)]), "application/vnd.ogc.gml; charset=UTF-8");
    if (art === "hoehen") return antwort(liesDatei(d.hoehen), "image/png");
    if (art === "hoehenStand") return antwort(liesDatei(d.hoehenStand), "application/vnd.ogc.gml; charset=UTF-8");
    return antwort(liesDatei(kataster || d.gebaeude), "application/gml+xml; version=3.2.1; charset=utf-8");
  }
  return { holen, angefragt, fehler };
}

// -------------------------------------------------------------------------
// 7. Der Garten aus Block und Rest
// -------------------------------------------------------------------------
// Ein Bild als PNG (RGBA, 8 Bit, ohne Filter) – damit ladeAnalysebild den
// zusammengesetzten Garten genau so bekommt wie eine Antwort des Dienstes
// (und ihn mit dem eigenen PNG-Leser liest).
const CRC_TABELLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABELLE[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function abschnitt(name, inhalt) {
  const kopf = Buffer.alloc(8);
  kopf.writeUInt32BE(inhalt.length, 0);
  kopf.write(name, 4, "latin1");
  const pruef = Buffer.alloc(4);
  pruef.writeUInt32BE(crc32(Buffer.concat([Buffer.from(name, "latin1"), inhalt])), 0);
  return Buffer.concat([kopf, inhalt, pruef]);
}
export function alsPng({ breite, hoehe, rgba }) {
  const zeile = breite * 4;
  const roh = Buffer.alloc(hoehe * (zeile + 1)); // je Zeile: Filter 0, dann die Bildpunkte
  for (let y = 0; y < hoehe; y++) Buffer.from(rgba.buffer, rgba.byteOffset + y * zeile, zeile).copy(roh, y * (zeile + 1) + 1);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(breite, 0);
  ihdr.writeUInt32BE(hoehe, 4);
  ihdr[8] = 8; // 8 Bit je Kanal
  ihdr[9] = 6; // RGBA
  return new Uint8Array(Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), abschnitt("IHDR", ihdr), abschnitt("IDAT", zlib.deflateSync(roh)), abschnitt("IEND", Buffer.alloc(0))]));
}

// Rahmen des Blocks auf dem 0,15-m-Gitter – genau wie die Hol-Seite ihn
// fragt (rahmenOhneGrenze: die Ränder nach außen auf das Gitter, über ganze
// Millimeter wie rahmenFuerBild; ohne die Grenze von 400.000 Bildpunkten).
export function rahmenOhneGrenze({ west, sued, ost, nord }) {
  const mm = (m) => Math.round(m * 1000);
  const schritt = A.BILDPUNKT_CM * 10; // 150 mm
  const k = { west: Math.floor(mm(west) / schritt), sued: Math.floor(mm(sued) / schritt), ost: Math.ceil(mm(ost) / schritt), nord: Math.ceil(mm(nord) / schritt) };
  const breite = k.ost - k.west, hoehe = k.nord - k.sued;
  const m = (z) => (z * A.BILDPUNKT_CM) / 100;
  return { west: m(k.west), sued: m(k.sued), ost: m(k.ost), nord: m(k.nord), k, breite, hoehe, bildpunkte: breite * hoehe };
}
const BLOCK_RAHMEN = rahmenOhneGrenze(COESFELD_BLOCK);

// setzeGartenZusammen(art, rahmenGarten) → { breite, hoehe, rgba }
// Wo der Rest deckend ist, gilt er; sonst der Block an derselben Stelle
// (gleiches 0,15-m-Gitter: Bildpunkt (i, j) des Gartens ist der Bildpunkt
// des Blocks mit derselben Lage in ganzen 15-cm-Schritten).
async function setzeGartenZusammen(datei, rahmen) {
  const block = await H.pngZuRgba(liesDatei(datei.block));
  const rest = await H.pngZuRgba(liesDatei(datei.rest));
  const kg = rahmen.k, kb = BLOCK_RAHMEN.k;
  if (rest.breite !== rahmen.breite || rest.hoehe !== rahmen.hoehe || block.breite !== BLOCK_RAHMEN.breite || block.hoehe !== BLOCK_RAHMEN.hoehe) {
    throw new Error("luftbild-echt: Block oder Rest des Gartens haben nicht die erwartete Größe.");
  }
  const rgba = new Uint8ClampedArray(rest.rgba);
  for (let j = 0; j < rest.hoehe; j++) {
    const jb = kb.nord - kg.nord + j; // dieselbe Zeile im Block
    for (let i = 0; i < rest.breite; i++) {
      const q = 4 * (j * rest.breite + i);
      if (rest.rgba[q + 3] === 255) continue;
      const ib = kg.west - kb.west + i;
      if (ib < 0 || ib >= block.breite || jb < 0 || jb >= block.hoehe) throw new Error("luftbild-echt: Im Rest des Gartens fehlt ein Bildpunkt außerhalb des Blocks.");
      const p = 4 * (jb * block.breite + ib);
      rgba[q] = block.rgba[p];
      rgba[q + 1] = block.rgba[p + 1];
      rgba[q + 2] = block.rgba[p + 2];
      rgba[q + 3] = block.rgba[p + 3];
    }
  }
  return { breite: rest.breite, hoehe: rest.hoehe, rgba };
}

// -------------------------------------------------------------------------
// 8. Einen Ort laden
// -------------------------------------------------------------------------
// ladeOrt(name) → Promise auf
//   { name, titel, weg, gedacht,
//     parcels      die Flurstücke, wie grundstueck.js sie liefert ([] beim
//                  Block): { id, ring25832, ringLngLat, info, nutzung,
//                  amtlicheFlaeche } – beim gedachten Grundstück nur id,
//                  ring25832, ringLngLat
//     grundstueck  [Ring] in UTM (ring25832 der parcels) – das, was die
//                  Bausteine als „grundstueck“ bekommen
//     rahmen       der Rahmen des Luftbilds (wie rahmenFuerBild)
//     bild         das Analysebild wie aus ladeAnalysebild: { rahmen, rgb,
//                  cir, decken, flug, anfragen, bytes }
//     gitter       das Höhengitter wie aus ladeHoehen (mit stand, rueckfall,
//                  anfragen)
//     gebaeudeListe  alle Gebäude im Rahmen samt Nachbarn, wie holeGebaeude
//                  (bestand.js) sie liefert: { ring, ring25832, typ,
//                  herkunft, imGrundstueck, unterirdisch }
//     gebaeude     [Ring] in UTM: alle Gebäude ohne die unterirdischen – das,
//                  was die Bausteine als „gebaeude“ bekommen (wie in der App
//                  und auf der Hol-Seite)
//     flurstuecke  alle Flurstücke der Kataster-Antwort (leseFlurstuecke)
//     flug         bild.flug: { datum, kacheln: [{ kachel, datum }], einheitlich }
//     jahreszeit   jahreszeitVon(flug.datum): "sommer", "winter", "unbekannt"
//     anfragen     [{ art, adresse }]: was die Bausteine gefragt haben
//     pngBytes     { farbe, infrarot }: so groß waren die Antworten des
//                  Dienstes }
// Wirft einen Fehler, wenn etwas nicht zu den abgelegten Daten passt.
export async function ladeOrt(name) {
  const ort = ORTE[name];
  if (!ort) throw new Error(`luftbild-echt: Unbekannter Ort „${name}“ (bekannt: ${ORT_NAMEN.join(", ")}).`);
  const flurstuecke = leseFlurstuecke(alsText(liesDatei(ort.dateien.flurstuecke)));

  // Das Grundstück
  let parcels = [];
  if (ort.grundstueck && ort.grundstueck.kennzeichen) {
    const f = flurstuecke.find((x) => x.id === ort.grundstueck.kennzeichen);
    if (!f) throw new Error(`luftbild-echt: Flurstück ${ort.grundstueck.kennzeichen} fehlt in ${ort.dateien.flurstuecke}.`);
    parcels = [f];
  } else if (ort.grundstueck && ort.grundstueck.ring) {
    const ring25832 = ort.grundstueck.ring.map((p) => [p[0], p[1]]);
    parcels = [{ id: `${name}-gedacht`, ring25832, ringLngLat: ring25832.map(([e, n]) => nachLngLat(e, n)) }];
  }

  // Für den Garten: Block + Rest zusammensetzen und als PNG bereitlegen
  const bilder = {};
  let rahmen = ort.weg === "app" ? A.rahmenFuerBild(parcels) : rahmenOhneGrenze(COESFELD_BLOCK);
  if (!["west", "sued", "ost", "nord"].every((s) => rahmen.k[s] === ort.soll.k[s])) {
    throw new Error(`luftbild-echt: Der Rahmen von „${name}“ ist heute ${JSON.stringify(rahmen.k)} statt ${JSON.stringify(ort.soll.k)} – die Daten passen nicht mehr.`);
  }
  for (const art of ["farbe", "infrarot"]) {
    if (typeof ort.dateien[art] === "object") bilder[art] = alsPng(await setzeGartenZusammen(ort.dateien[art], rahmen));
  }
  const dienst = dateiDienst(ort, { bilder });
  const pruefeAnfragen = (schritt) => {
    if (dienst.fehler.length) throw new Error(`luftbild-echt (${schritt}):\n` + dienst.fehler.join("\n"));
  };

  // Farbbild, Infrarotbild, Flugdatum
  let bild;
  if (ort.weg === "app") {
    // Wie die App: ladeAnalysebild mit den Flurstücken (die Hol-Seite:
    // „ueberLadeAnalysebild“)
    bild = await A.ladeAnalysebild(parcels, { dienst: DIENST_LUFTBILD, holen: dienst.holen });
  } else {
    bild = await ladeGanzenRahmen(rahmen, dienst.holen, [COESFELD_BLOCK.west, COESFELD_BLOCK.sued, COESFELD_BLOCK.ost, COESFELD_BLOCK.nord]);
  }
  pruefeAnfragen("Luftbild");
  // Die Hol-Seite rechnet die Deckung noch einmal (pruefeOrt) – dasselbe
  // Ergebnis wie in ladeAnalysebild.
  bild.decken = A.deckenSich(bild.rgb, bild.cir);
  for (const art of ["farbe", "infrarot"]) {
    const b = art === "farbe" ? bild.rgb : bild.cir;
    if (!b || sha256(b.rgba) !== ort.soll.rgbaSha256[art]) {
      throw new Error(`luftbild-echt: Die Bildpunkte des ${art === "farbe" ? "Farbbilds" : "Infrarotbilds"} von „${name}“ sind nicht die, die das iPhone gelesen hat.`);
    }
  }
  for (const [kachel, datum] of Object.entries(ort.soll.flug)) {
    const k = bild.flug.kacheln.find((x) => x.kachel === kachel);
    if (!k || k.datum !== datum) throw new Error(`luftbild-echt: Flugdatum der Kachel ${kachel} ist ${k && k.datum} statt ${datum}.`);
  }

  // Höhen – wie die App (Flurstücke, 15 m Rand); beim Block wie die
  // Hol-Seite: der Rahmen des Blocks ohne Rand
  const hoehenParcels = ort.weg === "app" ? parcels : [{ ring25832: ringAus(COESFELD_BLOCK) }];
  const gitter = await H.ladeHoehen(hoehenParcels, { dienst: DIENST_HOEHEN, holen: dienst.holen, rand: ort.weg === "app" ? RAND_M : 0 });
  pruefeAnfragen("Höhen");
  const sh = ort.soll.hoehen;
  if (gitter.genau !== "fein" || gitter.spalten !== sh.spalten || gitter.zeilen !== sh.zeilen || JSON.stringify(gitter.zaehlung) !== JSON.stringify(sh.zaehlung) || !gitter.stand || gitter.stand.kachel !== sh.kachel) {
    throw new Error(`luftbild-echt: Die Höhen von „${name}“ sind anders als am iPhone (${gitter.genau}, ${gitter.spalten} × ${gitter.zeilen}, ${JSON.stringify(gitter.zaehlung)}).`);
  }

  // Gebäude – wie die App: holeGebaeude mit 15 m Rand (beim Block: der
  // Rahmen des Blocks ohne Rand, wie auf der Hol-Seite)
  const gebaeudeListe = await mitBrowserErsatz(dienst.holen, () =>
    BESTAND.holeGebaeude(ort.weg === "app" ? parcels : [{ ring25832: ringAus(COESFELD_BLOCK) }], { rand: ort.weg === "app" ? RAND_M : 0 }));
  pruefeAnfragen("Kataster");
  if (gebaeudeListe.length !== ort.soll.gebaeude) throw new Error(`luftbild-echt: ${gebaeudeListe.length} statt ${ort.soll.gebaeude} Gebäude für „${name}“.`);
  if (flurstuecke.length !== ort.soll.flurstuecke) throw new Error(`luftbild-echt: ${flurstuecke.length} statt ${ort.soll.flurstuecke} Flurstücke für „${name}“.`);

  return {
    name,
    titel: ort.titel,
    weg: ort.weg,
    gedacht: ort.gedacht,
    parcels,
    grundstueck: parcels.map((p) => p.ring25832),
    rahmen: bild.rahmen,
    bild,
    gitter,
    gebaeudeListe,
    gebaeude: gebaeudeListe.filter((g) => !g.unterirdisch).map((g) => g.ring25832),
    flurstuecke,
    flug: bild.flug,
    jahreszeit: A.jahreszeitVon(bild.flug.datum),
    anfragen: dienst.angefragt.slice(),
    pngBytes: { ...ort.soll.pngBytes },
  };
}

// Ein Rahmen in einem Stück, an der Grenze der App vorbei – wie die
// Hol-Seite den ganzen Block holt (holeBildEinzeln, holeFlugdatumEinzeln,
// flugVon): dieselben Adressen (bildAdresse, infoAdresseFuer), dieselben
// Prüfungen (PNG, lesbar, so groß wie angefragt), dasselbe „flug“.
// kasten: [west, süd, ost, nord] – „das Grundstück“ für die Mitte und für
// einheitlich (beim Block: der Block selbst).
async function ladeGanzenRahmen(rahmen, holen, kasten) {
  const bildHolen = async (ebene) => {
    const antwort = await holen(A.bildAdresse(rahmen, ebene, { dienst: DIENST_LUFTBILD }));
    if (!antwort.ok || !/^image\/png/i.test(antwort.headers.get("content-type") || "")) throw new Error("luftbild-echt: kein PNG");
    const b = await H.leseBild(new Uint8Array(await antwort.arrayBuffer()));
    if (b.breite !== rahmen.breite || b.hoehe !== rahmen.hoehe) throw new Error(`luftbild-echt: Bild ${b.breite} × ${b.hoehe} statt ${rahmen.breite} × ${rahmen.hoehe}.`);
    return b;
  };
  const rgb = await bildHolen(A.EBENE_FARBE);
  const cir = await bildHolen(A.EBENE_INFRAROT);
  const kacheln = [];
  for (const k of A.kachelnImRahmen(rahmen)) {
    const antwort = await holen(A.infoAdresseFuer(DIENST_LUFTBILD, k.punkt));
    kacheln.push({ kachel: k.kachel, datum: A.leseFlugdatum(await antwort.text()) });
  }
  const mitte = [(kasten[0] + kasten[2]) / 2, (kasten[1] + kasten[3]) / 2];
  const unter = kacheln.find((k) => k.kachel === A.kachelVon(mitte));
  const flug = { datum: unter ? unter.datum : null, kacheln, einheitlich: A.einheitlichFuer(kacheln, kasten) };
  return { rahmen, rgb, cir, decken: A.deckenSich(rgb, cir), flug, anfragen: 2 + kacheln.length, bytes: 0 };
}

// -------------------------------------------------------------------------
// 9. Ein Garten im Block
// -------------------------------------------------------------------------
// gartenImBlock(block, kennzeichen, { rand }) → dieselbe Form wie ladeOrt,
// für ein Flurstück im Coesfelder Block: Der Rahmen ist der, den die App
// für dieses Flurstück holte (rahmenFuerBild, 15 m Rand) – ausgeschnitten
// aus dem Bild des Blocks (gleiches 0,15-m-Gitter, nachgeprüft: der Garten
// „coesfeld-garten“ ist in der Überlappung bitgleich). Ragt der Rahmen über
// den Block hinaus, wird er am Block beschnitten – dann ist der Rand an
// dieser Seite schmaler als in der App (randGekuerzt: true, rand je Seite in
// Metern). Die Höhen sind die des Blocks (auch sie bitgleich, nachgeprüft),
// die Gebäude die des Blocks – holeGebaeude rechnet für dieses Flurstück
// (eigene und Nachbarn, Typen) aus der Antwort für den ganzen Block.
// block: das Ergebnis von ladeOrt("coesfeld-block").
export async function gartenImBlock(block, kennzeichen, { rand = RAND_M } = {}) {
  if (!block || block.name !== "coesfeld-block") throw new Error("luftbild-echt: gartenImBlock braucht ladeOrt(\"coesfeld-block\").");
  const f = block.flurstuecke.find((x) => x.id === kennzeichen);
  if (!f) throw new Error(`luftbild-echt: Flurstück ${kennzeichen} liegt nicht im Block.`);
  const parcels = [f];
  const b = block.bild.rahmen;
  // Der Rahmen wie in der App – ohne die Grenze (die prüft erst
  // rahmenAusSchritten) –, dann am Block beschnitten
  const voll = rahmenOhneGrenze({
    west: Math.min(...f.ring25832.map((p) => p[0])) - rand,
    sued: Math.min(...f.ring25832.map((p) => p[1])) - rand,
    ost: Math.max(...f.ring25832.map((p) => p[0])) + rand,
    nord: Math.max(...f.ring25832.map((p) => p[1])) + rand,
  }).k;
  const k = { west: Math.max(voll.west, b.k.west), sued: Math.max(voll.sued, b.k.sued), ost: Math.min(voll.ost, b.k.ost), nord: Math.min(voll.nord, b.k.nord) };
  const rahmen = A.rahmenAusSchritten(k);
  const randJeSeite = {
    west: rand - ((voll.west === k.west ? 0 : k.west - voll.west) * A.BILDPUNKT_CM) / 100,
    sued: rand - ((voll.sued === k.sued ? 0 : k.sued - voll.sued) * A.BILDPUNKT_CM) / 100,
    ost: rand - ((voll.ost === k.ost ? 0 : voll.ost - k.ost) * A.BILDPUNKT_CM) / 100,
    nord: rand - ((voll.nord === k.nord ? 0 : voll.nord - k.nord) * A.BILDPUNKT_CM) / 100,
  };
  const schneide = (q) => {
    const rgba = new Uint8ClampedArray(rahmen.breite * rahmen.hoehe * 4);
    const x0 = k.west - b.k.west, y0 = b.k.nord - k.nord;
    for (let j = 0; j < rahmen.hoehe; j++) {
      rgba.set(q.rgba.subarray(4 * ((y0 + j) * q.breite + x0), 4 * ((y0 + j) * q.breite + x0 + rahmen.breite)), 4 * j * rahmen.breite);
    }
    return { breite: rahmen.breite, hoehe: rahmen.hoehe, rgba };
  };
  const rgb = schneide(block.bild.rgb), cir = schneide(block.bild.cir);
  const datumVon = new Map(block.flug.kacheln.map((x) => [x.kachel, x.datum]));
  const kacheln = A.kachelnImRahmen(rahmen).map((x) => ({ kachel: x.kachel, datum: datumVon.has(x.kachel) ? datumVon.get(x.kachel) : null }));
  const kasten = [Math.min(...f.ring25832.map((p) => p[0])), Math.min(...f.ring25832.map((p) => p[1])), Math.max(...f.ring25832.map((p) => p[0])), Math.max(...f.ring25832.map((p) => p[1]))];
  const mitte = [(kasten[0] + kasten[2]) / 2, (kasten[1] + kasten[3]) / 2];
  const unter = kacheln.find((x) => x.kachel === A.kachelVon(mitte));
  const flug = { datum: unter ? unter.datum : null, kacheln, einheitlich: A.einheitlichFuer(kacheln, kasten) };
  const bild = { rahmen, rgb, cir, decken: A.deckenSich(rgb, cir), flug, anfragen: 0, bytes: 0 };

  // Gebäude: holeGebaeude für dieses Flurstück, geantwortet wird mit allen
  // Gebäuden des Blocks
  const dienst = dateiDienst(ORTE["coesfeld-block"], { kataster: ORTE["coesfeld-block"].dateien.gebaeude });
  const gebaeudeListe = await mitBrowserErsatz(dienst.holen, () => BESTAND.holeGebaeude(parcels, { rand }));
  if (dienst.fehler.length) throw new Error("luftbild-echt (Garten im Block):\n" + dienst.fehler.join("\n"));

  return {
    name: `coesfeld-block/${kennzeichen}`,
    titel: `Coesfelder Block – ${f.info || kennzeichen}`,
    weg: "ausschnitt",
    gedacht: false,
    parcels,
    grundstueck: [f.ring25832],
    rahmen,
    bild,
    gitter: block.gitter,
    gebaeudeListe,
    gebaeude: gebaeudeListe.filter((g) => !g.unterirdisch).map((g) => g.ring25832),
    flurstuecke: block.flurstuecke,
    flug,
    jahreszeit: A.jahreszeitVon(flug.datum),
    anfragen: [],
    randGekuerzt: Object.values(randJeSeite).some((r) => r < rand - 1e-9),
    rand: randJeSeite,
  };
}

// -------------------------------------------------------------------------
// 10. Das Raster für die Analyse
// -------------------------------------------------------------------------
// raster(ort) → analyseRaster(bild, { gitter, grundstueck, gebaeude }) –
// genau so ruft die Hol-Seite es auf (rechneMessung), und so wird es die App
// tun (C8). Beim Block ohne Grundstück: kein Bildpunkt ist „im Grundstück“.
export function raster(ort) {
  return A.analyseRaster(ort.bild, { gitter: ort.gitter, grundstueck: ort.grundstueck, gebaeude: ort.gebaeude });
}

// -------------------------------------------------------------------------
// Selbstprüfung: node tests/luftbild-echt.mjs
// -------------------------------------------------------------------------
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  for (const name of ORT_NAMEN) {
    const t0 = performance.now();
    const o = await ladeOrt(name);
    const ms = Math.round(performance.now() - t0);
    console.log(
      `OK  ${name}: ${o.rahmen.breite} × ${o.rahmen.hoehe} Bildpunkte, Infrarot deckt ${o.bild.decken.decken} (Anteil ${o.bild.decken.anteil}), ` +
      `Flug ${o.flug.kacheln.map((k) => `${k.kachel} ${k.datum}`).join(", ")} (${o.jahreszeit}, einheitlich ${o.flug.einheitlich}), ` +
      `Höhen ${o.gitter.genau} ${o.gitter.spalten} × ${o.gitter.zeilen}, ${o.gebaeudeListe.length} Gebäude (${o.gebaeudeListe.filter((g) => g.imGrundstueck).length} eigene), ` +
      `${o.flurstuecke.length} Flurstücke, ${o.anfragen.length} Anfragen – ${ms} ms`,
    );
  }
}
