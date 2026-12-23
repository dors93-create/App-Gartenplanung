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

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
