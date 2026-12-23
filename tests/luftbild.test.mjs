// =========================================================================
// Test der Bausteine src/luftbild.js und src/bestand.js – ohne Browser
// -------------------------------------------------------------------------
// luftbild.js: Anfragen an den Luftbild-Dienst bauen, das Flugdatum und die
// Sommerbilder aus den Antworten lesen. Die Antworten unten sind gekürzte
// echte Antworten der Dienste (Dezember 2026) – samt der Eigenheit des
// Archivs: Feldnamen mit Leerzeichen, also kein sauberes XML.
// bestand.js: welcher Typ aus einem Gebäude des Katasters wird.
// Aufruf: npm test
// =========================================================================
import { isDeepStrictEqual as gleich } from "node:util";

const L = await import(new URL("../src/luftbild.js", import.meta.url).href);
const B = await import(new URL("../src/bestand.js", import.meta.url).href);

let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };

// --- Antworten der Dienste -------------------------------------------------
const AKTUELL = `<?xml version="1.0" encoding="UTF-8"?>
<msGMLOutput xmlns:gml="http://www.opengis.net/gml">
	<nw_dop_utm_info_layer>
	<gml:name>DOP Metadaten</gml:name>
		<nw_dop_utm_info_feature>
			<Kachelname>32406_5751</Kachelname>
			<Bildflugdatum>05.03.2026</Bildflugdatum>
			<Bodenauflösung>0.10</Bodenauflösung>
		</nw_dop_utm_info_feature>
	</nw_dop_utm_info_layer>
</msGMLOutput>`;
const eintrag = (datum, jahrgang) => `
		<nw_hist_dop_info_feature>
			<Bezeichner>32N3995757</Bezeichner>
			<Bildflugdatum>${datum}</Bildflugdatum>
			<Bodenauflösung Originalbild [m/Pixel]>0.1</Bodenauflösung Originalbild [m/Pixel]>
			<Download der Originalkachel>hist_dop_${jahrgang}/epsg_25832/dop10rgbi_32_399_5757_1_nw_${jahrgang}.jp2</Download der Originalkachel>
		</nw_hist_dop_info_feature>`;
const ARCHIV = `<?xml version="1.0" encoding="UTF-8"?>
<msGMLOutput xmlns:gml="http://www.opengis.net/gml">
	<nw_hist_dop_info_layer>
	<gml:name>Metadaten Historische DOP</gml:name>${eintrag("2024-06-25", 2024)}${eintrag("2022-02-28", 2022)}${eintrag("2020-05-21", 2020)}${eintrag("2017-03-25", 2017)}
	</nw_hist_dop_info_layer>
</msGMLOutput>`;

// --- Datum lesen -----------------------------------------------------------
pruefe("Datum: „27.02.2026“ und „2024-06-25“", gleich(L.leseDatum("27.02.2026"), { jahr: 2026, monat: 2, tag: 27 }) && gleich(L.leseDatum(" 2024-06-25 "), { jahr: 2024, monat: 6, tag: 25 }));
pruefe("Datum: kein Datum, falscher Tag, leer", L.leseDatum("31.02.2026") === null && L.leseDatum("2024-13-01") === null && L.leseDatum("gestern") === null && L.leseDatum("") === null && L.leseDatum(undefined) === null);

// --- Antworten lesen -------------------------------------------------------
const aktuell = L.leseFluege(AKTUELL);
pruefe("aktuelles Luftbild: ein Eintrag, Flugdatum 05.03.2026", aktuell.length === 1 && gleich(L.aktuellesFlugdatum(aktuell), { jahr: 2026, monat: 3, tag: 5 }), JSON.stringify(aktuell));
const archiv = L.leseFluege(ARCHIV);
pruefe("Archiv: vier Jahrgänge – trotz der Feldnamen mit Leerzeichen", archiv.length === 4 && gleich(archiv.map((f) => f.jahrgang), [2024, 2022, 2020, 2017]), JSON.stringify(archiv));
pruefe("Archiv: das jüngste Sommerbild ist das vom 25.06.2024 (Ebene 2024)", gleich(L.juengstesSommerbild(archiv), { datum: { jahr: 2024, monat: 6, tag: 25 }, jahrgang: 2024 }));
pruefe("… ohne den Sommer 2024 ist es das vom 21.05.2020", gleich(L.juengstesSommerbild(archiv.filter((f) => f.jahrgang !== 2024)), { datum: { jahr: 2020, monat: 5, tag: 21 }, jahrgang: 2020 }));
pruefe("… ohne jedes Sommerbild: keins", L.juengstesSommerbild(archiv.filter((f) => f.datum.monat < 5)) === null && L.juengstesSommerbild([]) === null && L.juengstesSommerbild(null) === null);
pruefe("Jahrgang ohne Pfad der Originalkachel: das Jahr des Flugs", gleich(L.leseFluege("<a_feature><Bildflugdatum>2018-07-02</Bildflugdatum></a_feature>"), [{ datum: { jahr: 2018, monat: 7, tag: 2 }, jahrgang: 2018 }]));
pruefe("leere, fremde oder kaputte Antwort: keine Flüge", L.leseFluege("").length === 0 && L.leseFluege("<html>Fehler</html>").length === 0 && L.leseFluege("<x_feature><Bildflugdatum>kaputt</Bildflugdatum></x_feature>").length === 0 && L.aktuellesFlugdatum([]) === null);

// --- In Worten ---------------------------------------------------------------
pruefe("Datum in Worten: „05.03.2026“", L.datumText({ jahr: 2026, monat: 3, tag: 5 }) === "05.03.2026");
pruefe("Laub: März ohne, Juni mit, April und Oktober nichts", L.laubText({ jahr: 2026, monat: 3, tag: 5 }) === "ohne Laub" && L.laubText({ jahr: 2024, monat: 6, tag: 25 }) === "mit Laub" && L.laubText({ jahr: 2026, monat: 4, tag: 7 }) === "" && L.laubText({ jahr: 2026, monat: 10, tag: 7 }) === "" && L.laubText({ jahr: 2026, monat: 11, tag: 7 }) === "ohne Laub" && L.laubText(null) === "");
pruefe("Sommer: Mai bis September", [5, 6, 7, 8, 9].every((monat) => L.istSommer({ jahr: 2024, monat, tag: 1 })) && ![1, 2, 3, 4, 10, 11, 12].some((monat) => L.istSommer({ jahr: 2024, monat, tag: 1 })) && !L.istSommer(null));

// --- Anfrage ----------------------------------------------------------------
const adresse = new URL(L.infoAdresse("https://www.wms.nrw.de/geobasis/wms_nw_hist_dop", L.EBENE_INFO_ARCHIV, [399540, 5757320], 100));
const p = Object.fromEntries(adresse.searchParams);
pruefe("Anfrage: GetFeatureInfo genau in der Mitte eines Ausschnitts um den Punkt, als GML", p.REQUEST === "GetFeatureInfo" && p.CRS === "EPSG:25832" && p.BBOX === "399490.0,5757270.0,399590.0,5757370.0" && p.I === "50" && p.J === "50" && p.WIDTH === "101" && p.INFO_FORMAT === "application/vnd.ogc.gml" && p.QUERY_LAYERS === "nw_hist_dop_info" && p.LAYERS === "nw_hist_dop_info" && p.FEATURE_COUNT === "100", adresse.search);
pruefe("Ebene eines Jahrgangs im Archiv: „nw_hist_dop_2024“", L.ebeneArchiv(2024) === "nw_hist_dop_2024");

// --- Gebäude aus dem Kataster -> Typ -----------------------------------------
const typ = (funktion, mehr = {}) => B.typFuerGebaeude({ funktion, art: "Gebäude", ...mehr });
pruefe("Kataster: Wohngebäude und gemischt genutzte Gebäude werden ein Haus", typ("Wohngebäude") === "haus" && typ("Gemischt genutztes Gebäude mit Wohnen") === "haus" && typ("Allgemein bildende Schule", { flaeche: 12 }) === "haus");
pruefe("Kataster: Gebäude zum Parken -> Garage, Carport -> Carport, Überdachung -> Überdachung", typ("Gebäude zum Parken") === "garage" && typ("Carport", { art: "Sonstiges Bauwerk oder sonstige Einrichtung" }) === "carport" && typ("Überdachung", { art: "Sonstiges Bauwerk oder sonstige Einrichtung" }) === "ueberdachung");
pruefe("Kataster: Gebäude zur Freizeitgestaltung -> Gartenhaus, Gewächshaus -> Gewächshaus", typ("Gebäude zur Freizeitgestaltung") === "gartenhaus" && typ("Gewächshaus (verschiebbar)") === "gewaechshaus");
pruefe("Kataster: unbestimmte Funktion – bis 25 m² ein Gartenhaus, darüber ein Haus", typ("Gebäude für Wirtschaft oder Gewerbe", { flaeche: 12.4 }) === "gartenhaus" && typ("Nach Quellenlage nicht zu spezifizieren", { flaeche: 25 }) === "gartenhaus" && typ("Nach Quellenlage nicht zu spezifizieren", { flaeche: 25.1 }) === "haus" && typ("Gebäude für Wirtschaft oder Gewerbe", { flaeche: 140 }) === "haus" && typ("Sonstiges", { art: "Sonstiges Bauwerk oder sonstige Einrichtung", flaeche: 6 }) === "gartenhaus");
pruefe("Kataster: Bauteile (liegen im Gebäude) und Unterirdisches (Tiefgarage) kommen nicht in den Garten", typ("Sonstiges", { art: "Bauteil" }) === null && typ("Tiefgarage", { art: "Bauteil", lage: "Unter der Erdoberfläche" }) === null && typ("Gebäude zum Parken", { lage: "Unter der Erdoberfläche" }) === null);
pruefe("Kataster: ohne Angaben ein Haus", B.typFuerGebaeude({}) === "haus" && B.typFuerGebaeude() === "haus");
pruefe("Kataster: unbestimmte Funktion unter 3 m² (ein Schacht, ein Sockel) bleibt weg; Land- und Forstwirtschaft zählt als unbestimmt", typ("Sonstiges", { art: "Sonstiges Bauwerk oder sonstige Einrichtung", flaeche: 0.9 }) === null && typ("Gebäude für Wirtschaft oder Gewerbe", { flaeche: 2.9 }) === null && typ("Gebäude für Wirtschaft oder Gewerbe", { flaeche: 3 }) === "gartenhaus" && typ("Carport", { flaeche: 1 }) === "carport" && typ("Gebäude für Land- und Forstwirtschaft", { flaeche: 18.7 }) === "gartenhaus" && typ("Gebäude für Land- und Forstwirtschaft", { flaeche: 300 }) === "haus");

// --- … mit Blick auf die Nachbarn ---------------------------------------------
// Ein Rechteck (b × t Meter) mit der Ecke unten links bei (x, y), in Metern
// – so, wie es das Kataster liefert (EPSG:25832).
const O = 399000, N = 5757000;
const rechteck = (x, y, b, t) => [[O + x, N + y], [O + x + b, N + y], [O + x + b, N + y + t], [O + x, N + y + t], [O + x, N + y]];
const geb = (funktion, ring) => ({ funktion, art: "Gebäude", ring25832: ring, flaeche: Math.abs(ring.slice(1).reduce((s, q, k) => s + ring[k][0] * q[1] - q[0] * ring[k][1], 0)) / 2 });
const WG = "Gebäude für Wirtschaft oder Gewerbe";
const reihe = B.typenMitNachbarn([geb(WG, rechteck(0, 0, 3, 6)), geb(WG, rechteck(3, 0, 3.2, 6)), geb(WG, rechteck(6.2, 0, 2.9, 6.1))]);
pruefe("Nachbarn: drei gleich große Rechtecke um 3 m × 6 m, Wand an Wand – eine Garagenreihe", gleich(reihe, ["garage", "garage", "garage"]), JSON.stringify(reihe));
const einzeln = B.typenMitNachbarn([geb(WG, rechteck(0, 0, 3, 6)), geb("Wohngebäude", rechteck(20, 0, 10, 12))]);
pruefe("… ein einzelnes Rechteck dieser Größe, frei stehend: ein Gartenhaus (es könnte ein großes sein)", gleich(einzeln, ["gartenhaus", "haus"]), JSON.stringify(einzeln));
const neben = B.typenMitNachbarn([geb(WG, rechteck(0, 0, 3, 6)), geb("Gebäude zum Parken", rechteck(3.1, 0, 3, 6))]);
pruefe("… neben einer Garage gleichen Maßes (bis 30 cm Fuge): auch eine Garage", gleich(neben, ["garage", "garage"]), JSON.stringify(neben));
const anbau = B.typenMitNachbarn([geb("Wohngebäude", rechteck(0, 0, 10, 12)), geb("Nach Quellenlage nicht zu spezifizieren", rechteck(10, 2, 3, 4)), geb("Gebäude zur Freizeitgestaltung", rechteck(-3, 0, 3, 3)), geb(WG, rechteck(0, 20, 4, 5))]);
pruefe("… an ein Haus angebaut: gehört zum Haus (ein ausdrücklich genanntes Gartenhaus bleibt eines, ein frei stehendes auch)", gleich(anbau, ["haus", "haus", "gartenhaus", "gartenhaus"]), JSON.stringify(anbau));
const ecke = B.typenMitNachbarn([geb("Wohngebäude", rechteck(0, 0, 10, 12)), geb(WG, rechteck(10.5, 12.5, 3, 3))]);
pruefe("… nur über Eck in einem halben Meter Abstand: kein Anbau – ein Gartenhaus", gleich(ecke, ["haus", "gartenhaus"]), JSON.stringify(ecke));
// Wo steht ein Gebäude – auf dem Grundstück oder daneben? (So gibt es
// holeGebaeude in bestand.js mit.) Ein Grundstück von 40 m × 30 m: das
// eigene Haus, ein Schuppen (Funktion unbestimmt) innen an der Ostgrenze und
// das Haus des Nachbarn 0,2 m hinter der Grenze – mit einem Rand um das
// Grundstück liefert das Kataster es mit.
const UN = "Nach Quellenlage nicht zu spezifizieren";
const eigen = (g) => ({ ...g, imGrundstueck: true });
const fremd = (g) => ({ ...g, imGrundstueck: false });
const eigenesHaus = eigen(geb("Wohngebäude", rechteck(5, 5, 10, 8)));
const schuppen = eigen(geb(UN, rechteck(37.5, 20, 2.5, 3)));
const nachbarhaus = fremd(geb("Wohngebäude", rechteck(40.2, 17, 9.8, 10)));
const amNachbarhaus = B.typenMitNachbarn([eigenesHaus, schuppen, nachbarhaus]);
const ohneNachbarhaus = B.typenMitNachbarn([eigenesHaus, schuppen]);
pruefe("… an das Haus des Nachbarn gebaut (jenseits der Grundstücksgrenze): kein Anbau – der eigene Schuppen bleibt ein Gartenhaus, genau wie ohne das Nachbarhaus in der Antwort (der Typ hängt nicht am Rahmen der Anfrage)", gleich(amNachbarhaus, ["haus", "gartenhaus", "haus"]) && gleich(ohneNachbarhaus, ["haus", "gartenhaus"]), JSON.stringify({ amNachbarhaus, ohneNachbarhaus }));
const beiderseits = B.typenMitNachbarn([eigen(geb("Wohngebäude", rechteck(0, 0, 10, 12))), eigen(geb(UN, rechteck(10, 2, 3, 4))), fremd(geb("Wohngebäude", rechteck(20, 0, 10, 12))), fremd(geb(UN, rechteck(30, 2, 3, 4)))]);
pruefe("… an das eigene Haus gebaut bleibt es ein Anbau (ein Haus) – ebenso beim Nachbarn an dessen Haus", gleich(beiderseits, ["haus", "haus", "haus", "haus"]), JSON.stringify(beiderseits));
const reiheUeberGrenze = B.typenMitNachbarn([eigen(geb(WG, rechteck(0, 0, 3, 6))), fremd(geb("Gebäude zum Parken", rechteck(3.1, 0, 3, 6)))]);
pruefe("… eine Garagenreihe darf über die Grenze gehen: neben der Garage des Nachbarn (gleiches Maß) eine Garage", gleich(reiheUeberGrenze, ["garage", "garage"]), JSON.stringify(reiheUeberGrenze));
// Eine echte Garagenreihe aus Bonn (Geobasis NRW, dl-de/zero-2-0): neun
// „Gebäude für Wirtschaft oder Gewerbe“ von je etwa 3 m × 6,1 m, schräg zum
// Gitter, in zwei Gruppen. Koordinaten ab einer Ecke der ersten Garage.
const BONN_REIHE = [
  [[0,0],[1.34,-2.92],[6.9,-0.37],[5.56,2.55]], [[2.6,-5.68],[4.01,-8.76],[9.57,-6.22],[8.16,-3.14]], [[-1.39,3.05],[0,0],[5.56,2.55],[4.17,5.59]],
  [[10.82,-28.59],[12.08,-31.23],[17.58,-28.61],[16.32,-25.97]], [[1.34,-2.92],[2.6,-5.68],[8.16,-3.14],[6.9,-0.37]], [[8.18,-23.05],[9.52,-25.87],[15.02,-23.25],[13.67,-20.42]],
  [[14.62,-36.56],[15.92,-39.29],[21.42,-36.67],[20.12,-33.93]], [[9.52,-25.87],[10.82,-28.59],[16.32,-25.97],[15.02,-23.25]], [[13.36,-33.92],[14.62,-36.56],[20.12,-33.93],[18.86,-31.3]],
].map((ecken) => geb(WG, [...ecken, ecken[0]].map(([x, y]) => [361859.25 + x, 5620222.31 + y])));
const bonn = B.typenMitNachbarn(BONN_REIHE);
pruefe("… die echte Garagenreihe aus Bonn: alle neun werden Garagen", bonn.length === 9 && bonn.every((t) => t === "garage"), JSON.stringify(bonn));

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
