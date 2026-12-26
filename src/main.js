// =========================================================================
// Grünriss – Hauptlogik (Schritt 1)
// -------------------------------------------------------------------------
// Was diese Datei macht:
//   1. Sie baut eine bildschirmfüllende Karte mit MapLibre GL JS.
//   2. Als Hintergrund zeigt sie das NRW-Luftbild (DOP) über einen WMS-Dienst.
//   3. Über das Suchfeld kann man eine Adresse suchen – mit Enter oder dem
//      Knopf „Suchen“. Sie wird mit der kostenlosen Nominatim-API
//      (OpenStreetMap) in Koordinaten übersetzt (das nennt man "Geocoding").
//      Nach einem Tipp auf einen Treffer fliegt die Karte sanft dorthin.
//
// Der Code ist bewusst einfach gehalten und ausführlich kommentiert.
// =========================================================================

// MapLibre samt zugehörigem Standard-CSS importieren.
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

// Schriftart Geist selbst einbinden (kein externer Font-Server nötig).
import "@fontsource-variable/geist";

// Unsere eigene Gestaltung.
import "./style.css";

// Logik für die Grundstücksauswahl (Schritt 2) in eigener Datei.
import { initGrundstueck } from "./grundstueck.js";

// Objekt-Editor (Schritt 3a): Garten selbst erfassen. (Ob das Gerät mit dem
// Finger bedient wird, fragt auch die Adresssuche.)
import { initEditor, mitFingerBedient } from "./editor.js";

// Flugdatum des Luftbilds und „Sommerbild“ (Zeile in der Flächenbilanz).
import { initLuftbildZeile } from "./luftbildzeile.js";

// „Meine Gärten“: gespeicherte Pläne wiederfinden, sichern und laden.
import {
  alleGaerten,
  ladeGarten,
  speichereGarten,
  loescheGarten,
  neuerGarten,
  setzeFlurstuecke,
  sucheGaertenFuer,
  freierName,
  flaecheVon,
  alsDateiText,
  dateiName,
  ausDateiText,
  uebernehmeAltePlaene,
  altePlaeneUebrig,
} from "./gaerten.js";

// Rückfrage-Fenster für Entscheidungen mit mehr als zwei Möglichkeiten.
import { frage } from "./rueckfrage.js";

// Der Text für offene Vorschläge in der Liste „Meine Gärten“ (alle Texte
// der Vorschläge stehen in vorschlaege.js).
import { listenZeile } from "./vorschlaege.js";

// -------------------------------------------------------------------------
// 1. Konfiguration
// -------------------------------------------------------------------------

// WMS-Dienst des Landes NRW mit den digitalen Orthophotos (Luftbildern).
// "nw_dop_rgb" ist der echtfarbige RGB-Layer (über GetCapabilities des
// Dienstes wms_nw_dop als der RGB-Orthophoto-Layer ausgewiesen).
//
// MapLibre lädt Rasterkacheln. Wir bauen darum eine WMS-GetMap-URL und lassen
// MapLibre den Platzhalter {bbox-epsg-3857} pro Kachel mit dem passenden
// Ausschnitt füllen. CRS EPSG:3857 = Web-Mercator (Standard für Webkarten).
//
// Bildformat JPEG: Für Fotos ist es je nach Bildinhalt etwa 6- bis 15-mal
// kleiner als PNG (gemessen z. B. 14 statt 87 kB je Kachel) – das spart
// Ladezeit und Datenvolumen am Handy.
// JPEG kennt keine Transparenz; wo es kein Luftbild gibt (außerhalb von NRW),
// füllt der Dienst die Kachel mit BGCOLOR – hier der helle Seitenhintergrund.
const DOP_WMS_URL =
  "https://www.wms.nrw.de/geobasis/wms_nw_dop" +
  "?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap" +
  "&LAYERS=nw_dop_rgb&STYLES=" +
  "&CRS=EPSG:3857&BBOX={bbox-epsg-3857}" +
  "&WIDTH=256&HEIGHT=256&FORMAT=image/jpeg&BGCOLOR=0xF5F6F7";

// Pflicht-Quellenangabe für die Luftbilder (Geobasisdaten NRW) – auch für
// das Sommerbild aus dem Archiv.
const DOP_QUELLENANGABE =
  '© <a href="https://www.geoportal.nrw" target="_blank" rel="noopener">Geobasis NRW</a> (DOP)';

// Dieselben Luftbilder als Auskunft (Flugdatum, siehe luftbildzeile.js) und
// das Archiv der Luftbilder des Landes (historische DOP, je Jahrgang eine
// Ebene „nw_hist_dop_<Jahr>“): Aus ihm kommt das „Sommerbild“ – das jüngste
// Luftbild aus Mai bis September, mit Laub an den Bäumen.
const DOP_INFO_URL = "https://www.wms.nrw.de/geobasis/wms_nw_dop";
const DOP_ARCHIV_URL = "https://www.wms.nrw.de/geobasis/wms_nw_hist_dop";
const dopArchivKacheln = (jahrgang) =>
  DOP_ARCHIV_URL +
  "?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap" +
  `&LAYERS=nw_hist_dop_${jahrgang}&STYLES=` +
  "&CRS=EPSG:3857&BBOX={bbox-epsg-3857}" +
  "&WIDTH=256&HEIGHT=256&FORMAT=image/jpeg&BGCOLOR=0xF5F6F7";

// Das Höhenmodell des Landes (nDOM: Höhe über dem Gelände, Raster 0,5 m) –
// daraus erkennt „Automatisch erfassen“ bzw. „Automatisch ergänzen“ Bäume,
// Hecken und Gartenhäuser (siehe hoehen.js und erkennung.js). Gefragt wird
// es nur auf Knopfdruck, je Suche zwei Anfragen (Höhenbild und Stand der
// Daten), im Rückfall drei.
const NDOM_WMS_URL = "https://www.wms.nrw.de/geobasis/wms_nw_ndom";

// Das aktuelle Luftbild als Bild zum Rechnen (Fahrplan-Schritt 4: Rasen und
// Wege, Zauberstab – siehe analysebild.js): derselbe Dienst wie oben
// (wms_nw_dop), aber als eigener Ausschnitt um das Grundstück – Farbbild
// „nw_dop_rgb“ und Infrarotbild „nw_dop_cir“ als PNG in EPSG:25832 (0,15 m
// je Bildpunkt), dazu das Flugdatum je Luftbild-Kachel. Gefragt wird nur auf
// Knopfdruck und je Sitzung des Editors höchstens einmal (gemessen 1 bis
// 2 MB je Garten).
const DOP_ANALYSE_URL = "https://www.wms.nrw.de/geobasis/wms_nw_dop";

// Startansicht: Überblick über NRW (Längengrad, Breitengrad) und Zoomstufe.
const NRW_CENTER = [7.55, 51.45];
const NRW_ZOOM = 7;

// Zoomstufe, auf die wir bei einer gefundenen Adresse heranfliegen.
// 18 zeigt einzelne Grundstücke/Gärten gut erkennbar.
const ADDRESS_ZOOM = 18;

// Grünriss funktioniert nur in NRW: Luftbild und Kataster enden an der
// Landesgrenze. Die Adresssuche wird deshalb auf NRW begrenzt.
//  - NRW_SUCHRAHMEN: Rechteck um NRW (West, Nord, Ost, Süd in Grad). Nominatim
//    liefert damit nur Treffer aus diesem Ausschnitt.
//  - NRW_KENNUNG / NRW_NAME: Das Rechteck schließt Randgebiete der Nachbar-
//    länder ein; daran erkennen wir die Treffer, die wirklich in NRW liegen.
const NRW_SUCHRAHMEN = "5.86,52.54,9.47,50.32";
const NRW_KENNUNG = "DE-NW";
const NRW_NAME = "Nordrhein-Westfalen";

// Die Adresssuche: Nominatim, der Suchdienst von OpenStreetMap. Er ist
// kostenlos, läuft auf gespendeten Rechnern und sperrt Apps, die sich nicht
// an seine Regeln halten: fragen nur, wenn jemand wirklich sucht – nie schon
// beim Tippen –, höchstens einmal pro Sekunde, dieselbe Frage nicht mehrmals,
// und die Quelle nennen (OSM_QUELLE).
//   https://operations.osmfoundation.org/policies/nominatim/
// Jede Anfrage geht durch frageNominatim – dort stehen der Abstand und das
// Merken. Der Dienst muss sich außerdem jederzeit wechseln lassen: Dafür genügt
// es, hier die Adresse eines anderen einzutragen, der dieselben Anfragen
// versteht.
const ADRESSSUCHE_URL = "https://nominatim.openstreetmap.org/search";
// Kürzere Texte sucht Grünriss nicht.
const MIN_ZEICHEN = 3;
// So viele Millisekunden liegen mindestens zwischen zwei Anfragen – gezählt
// ab der Antwort auf die vorige (warum, steht in frageNominatim).
const SUCHE_ABSTAND_MS = 1000;
// So viele Antworten merkt sich die Seite (bis zum Neuladen).
const SUCHE_MERKEN = 50;
// Antwortet der Dienst so lange nicht (Millisekunden), geben wir auf.
const SUCHE_ZEITLIMIT_MS = 15000;
// Der zweite Tipp eines Doppeltipps auf „Suchen“ zählt nicht: so lange
// (Millisekunden) nach dem ersten und so nah (Bildpunkte) neben ihm – wie bei
// den Knöpfen des Editors.
const DOPPELTIPP_MS = 500;
const DOPPELTIPP_PX = 12;

// Quellenangabe für die Adresssuche (Daten von OpenStreetMap, Lizenz ODbL).
// Sie erscheint direkt unter den Suchtreffern.
const OSM_QUELLE =
  'Adressdaten © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>-Mitwirkende';

// Die Lizenzen der fremden Bausteine (Programm-Pakete und Schriften) stehen
// vollständig in einer eigenen Datei neben der App: public/lizenzen.txt,
// erzeugt mit werkzeuge/lizenzen-erzeugen.mjs. Die Quellenangabe der Karte
// (das „ⓘ“ unten rechts) nennt sie mit einem Link. Die Adresse gilt relativ
// zur Basis der App – lokal „/“, auf GitHub Pages „/App-Gartenplanung/“
// (siehe vite.config.js) –, und sie öffnet in einem neuen Tab: So bleibt
// der Plan in der App offen.
const LIZENZEN_TEXT = "Lizenzen";
const LIZENZEN_URL = import.meta.env.BASE_URL + "lizenzen.txt";
const LIZENZEN_QUELLENANGABE = `<a href="${LIZENZEN_URL}" target="_blank" rel="noopener">${LIZENZEN_TEXT}</a>`;

// Der Hinweis unter dem leeren Suchfeld – und der, sobald dort genug für eine
// Suche steht (er passt auch am kleinsten Handy in eine Zeile).
const START_HINWEIS = "Gib deine Adresse ein, um zu starten.";
const SUCH_HINWEIS = "Mit Hausnummer und Ort, dann „Suchen“.";
// Die Antwort, wenn es die gesuchte Adresse in NRW nicht gibt.
const NICHTS_GEFUNDEN =
  "Keine Adresse in NRW gefunden. Bitte Eingabe prüfen – Grünriss gibt es bisher nur für Nordrhein-Westfalen.";

// Taugt die gesuchte Adresse als Name für einen neuen Garten? Nur, wenn sie
// bei den gewählten Flurstücken liegt – höchstens so viele Meter daneben.
const ADRESSE_NAH_METER = 100;

// Nach „Als Datei sichern“ halten wir die erzeugte Datei noch so lange bereit
// (Millisekunden). Manche Browser – vor allem auf dem iPhone – beginnen den
// Download erst nach einer Rückfrage; gäben wir die Datei gleich wieder frei,
// käme er nicht zustande.
const SICHERUNG_FREIGABE_MS = 60000;

// Beim Öffnen eines Gartens rückt die Karte das Grundstück über die
// Werkzeugleiste – mit so viel Abstand (Bildpunkte) zu ihr und den runden
// Knöpfen über ihr. Dann liegen auch die Griffe eines Objekts am unteren
// Rand des Grundstücks frei (eine Ecke ragt gut 9 Bildpunkte über ihre
// Stelle hinaus).
const GRIFF_RAND_PX = 14;
// Ein schmales Grundstück darf links neben den runden Knöpfen bis an die
// Leiste selbst reichen – mit so viel Abstand (Bildpunkte) zur Leiste und zu
// den Knöpfen. Dann stehen auch die Seitenlängen eines ausgewählten Objekts
// am Süd- oder Ostrand frei: Sie stehen außen neben der Seite (6 Bildpunkte
// Abstand, 18 hoch, gut 40 breit).
const ETIKETT_RAND_UNTEN_PX = 28;
const ETIKETT_RAND_RECHTS_PX = 52;

// „Plan ansehen“ (Fahrplan-Schritt 3): Dauert das Laden der Planansicht
// länger als so viele Millisekunden (beim ersten Mal, über ein langsames
// Netz), steht „Plan wird geladen …“ da – vorher nicht, damit bei schnellem
// Laden nichts aufblitzt. (Derselbe Wert wie STANDARD.ladeHinweisAbMs in
// plandaten.js – der Baustein selbst ist ja noch nicht geladen.)
const PLAN_LADE_HINWEIS_AB_MS = 300;

// Die Meldungen zu „Plan ansehen“ (wörtlich wie im Bauplan von Schritt 3).
const PLAN_TEXTE = {
  laden: "Plan wird geladen …",
  // Die Planansicht lässt sich nicht laden – etwa ohne Netz beim ersten Mal
  // oder in einem Fenster, das seit dem letzten Update offen ist (die alte
  // Datei gibt es dann nicht mehr).
  nichtLadbar: "Der Plan lässt sich gerade nicht öffnen – bitte die Seite neu laden.",
  // Ein alter Plan, dessen Flurstücke noch keinen Umriss haben: Den holt
  // „Weiter planen“ aus dem Kataster.
  keinUmriss: "Für diesen Garten fehlt noch der Umriss des Grundstücks – einmal „Weiter planen“, dann geht es.",
  zeichnen: "Der Plan lässt sich gerade nicht zeichnen.",
};

// -------------------------------------------------------------------------
// 2. Karte aufbauen
// -------------------------------------------------------------------------

const map = new maplibregl.Map({
  container: "map", // die <div id="map"> aus index.html
  // Wir definieren den Kartenstil direkt hier (kein externer Style nötig).
  style: {
    version: 8,
    sources: {
      // Das NRW-Luftbild als Raster-Quelle.
      "nrw-dop": {
        type: "raster",
        tiles: [DOP_WMS_URL],
        tileSize: 256,
        // Pflicht-Quellenangabe für die NRW-Geobasisdaten.
        attribution: DOP_QUELLENANGABE,
      },
    },
    layers: [
      // Heller Untergrund, solange das Luftbild noch lädt.
      {
        id: "hintergrund",
        type: "background",
        paint: { "background-color": "#f5f6f7" },
      },
      // Das Luftbild selbst.
      { id: "nrw-dop", type: "raster", source: "nrw-dop" },
    ],
  },
  center: NRW_CENTER,
  zoom: NRW_ZOOM,
  // DOP deckt nur NRW ab – wir lassen aber freie Navigation zu.
  attributionControl: false, // wir fügen das Control unten bewusst kompakt hinzu
});

// Bedienelemente: Zoom-Buttons (unten rechts) und kompakte Quellenangabe –
// mit dem Link „Lizenzen“ (siehe LIZENZEN_URL). Die Reihenfolge darin legt
// MapLibre selbst fest (die kürzere Angabe zuerst): „Lizenzen | © Geobasis
// NRW (DOP)“.
map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
map.addControl(
  new maplibregl.AttributionControl({ compact: true, customAttribution: LIZENZEN_QUELLENANGABE }),
  "bottom-right",
);

// Ein einzelner Marker, den wir bei jeder Suche wiederverwenden.
let marker = null;

// Wird erfüllt, sobald der Kartenstil geladen ist – erst dann lassen sich
// Ebenen anlegen. Das dauert nur einen Augenblick nach dem Seitenaufruf.
const karteBereit = new Promise((weiter) => map.once("styledata", weiter));

// Die Luftbild-Zeile in der Flächenbilanz: Der Editor zeigt sie beim Öffnen
// eines Gartens und nimmt sie beim Schließen zurück.
const luftbildZeile = initLuftbildZeile(map, {
  ebene: "nrw-dop",
  quellenangabe: DOP_QUELLENANGABE,
  kachelnArchiv: dopArchivKacheln,
  infoAktuell: DOP_INFO_URL,
  infoArchiv: DOP_ARCHIV_URL,
});

// Objekt-Editor (Schritt 3a) einrichten. Wird er geschlossen, kann sich die
// Liste „Meine Gärten“ geändert haben (neuer Garten, neues Änderungsdatum).
// Für „Automatisch erfassen“ und „Automatisch ergänzen“ bekommt er die
// Adresse des Höhenmodells – und die des Luftbilds zum Rechnen (Rasen und
// Wege, Zauberstab: Fahrplan-Schritt 4). „Plan ansehen“ in seiner Leiste
// öffnet das Blatt mit dem Bestandsplan (siehe zeigePlanFuer).
const editor = initEditor(map, {
  luftbild: luftbildZeile,
  hoehenDienst: NDOM_WMS_URL,
  luftbildDienst: DOP_ANALYSE_URL,
  beimPlanAnsehen: (garten, klick) => zeigePlanFuer(garten, "editor", klick),
  // Hat die Prüfung der Vorschläge die Karte verschoben: das Grundstück
  // wieder einpassen – nicht, wenn man sie selbst bewegt hat.
  passeWiederEin: () => {
    if (eingepasst) passeKarteEin(eingepasst);
  },
  beimSchliessen: () => {
    eingepasst = null; // (siehe passeKarteEin)
    // Das Bedienfeld erscheint wieder. Seine Knöpfe zählen einen Moment lang
    // noch nicht: Der zweite Tipp eines Doppeltipps auf „Schließen“ träfe
    // sonst „Neu beginnen“ an derselben Stelle.
    grundstueck.sperreKnoepfeKurz();
    aktualisiereGaertenAnzeige();
  },
});

// Steuerung der Grundstücksauswahl (Schritt 2) einrichten. Beim Klick auf
// „Garten erfassen“ öffnet sich der Editor mit dem passenden Garten;
// „Neu beginnen“ räumt ihn mit auf.
const grundstueck = initGrundstueck(map, {
  beimErfassen: (parcels) => oeffneEditorFuer(parcels).catch(console.error),
  // Beim Antippen der Flurstücke stört die Liste „Meine Gärten“ nur – am
  // Handy verdeckt sie die halbe Karte.
  beimAuswaehlen: () => {
    gaertenOffen = false;
    aktualisiereGaertenAnzeige();
  },
  beimNeustart: () => editor.leeren(),
});

// -------------------------------------------------------------------------
// 3. Verweise auf die HTML-Elemente der Suchleiste
// -------------------------------------------------------------------------

const suchleiste = document.querySelector(".search");
const form = document.getElementById("search-form");
const input = document.getElementById("search-input");
const suchKnopf = document.getElementById("search-knopf");
const spinner = document.getElementById("search-spinner");
const resultsList = document.getElementById("search-results");
const hint = document.getElementById("search-hint");

// -------------------------------------------------------------------------
// 4. Kleine Hilfsfunktionen für die Oberfläche
// -------------------------------------------------------------------------

// Der Suchtext, zu dem die laufende Suche gehört – und danach ihre Treffer
// oder ihre Meldung ("" = keiner). Damit übernimmt Enter nie einen Treffer,
// der noch von einer früheren Eingabe stammt.
let gesuchterText = "";

// Hat die App den Text ins Suchfeld geschrieben (die gewählte Adresse, den
// Namen eines Gartens)? Dann gibt es dazu nichts zu suchen.
let textVonApp = false;

// Was gerade im Suchfeld steht – ohne Leerzeichen am Rand.
const suchtext = () => input.value.trim();

// Den Knopf „Suchen“ zeigen oder verstecken – aufgerufen überall, wo sich
// etwas davon ändert. Er steht nur da, wenn er etwas tut:
//   - im Feld steht genug für eine Suche, und nicht von der App selbst;
//   - es läuft gerade keine (dann dreht sich dort der Spinner);
//   - die Antwort auf genau diesen Text ist nicht schon zu sehen: Treffer
//     oder „nichts gefunden“.
function aktualisiereSuchKnopf() {
  const nichtsGefunden = !hint.hidden && hint.textContent === NICHTS_GEFUNDEN;
  const antwortSteht =
    suchtext() === gesuchterText && (!resultsList.hidden || nichtsGefunden);
  suchKnopf.hidden =
    suchtext().length < MIN_ZEICHEN ||
    textVonApp ||
    !spinner.hidden ||
    antwortSteht;
}

// Spinner ein-/ausblenden (zeigt an, dass gerade gesucht wird).
function setLoading(isLoading) {
  spinner.hidden = !isLoading;
  aktualisiereSuchKnopf();
}

// Einen Hinweis bzw. eine Fehlermeldung unter dem Suchfeld anzeigen.
function showHint(text, isError = false) {
  hint.textContent = text;
  hint.classList.toggle("is-error", isError);
  hint.hidden = false;
  aktualisiereSuchKnopf();
}

// Trefferliste leeren und verstecken.
function clearResults() {
  resultsList.innerHTML = "";
  resultsList.hidden = true;
  aktualisiereSuchKnopf();
  aktualisiereGaertenAnzeige(); // ohne Trefferliste ist wieder Platz dafür
}

// Die App schreibt selbst etwas ins Suchfeld (oder leert es). Eine Suche, die
// noch läuft, gilt dann nicht mehr.
function setzeSuchtext(text) {
  brichSucheAb();
  input.value = text;
  textVonApp = true;
  gesuchterText = "";
  aktualisiereSuchKnopf();
}

// -------------------------------------------------------------------------
// 5. Geocoding über Nominatim (OpenStreetMap)
// -------------------------------------------------------------------------

// Fragt Nominatim nach einer Adresse und gibt die Treffer in NRW zurück.
// "signal" erlaubt es, eine laufende Suche abzubrechen (wer weitertippt, will
// die alten Treffer nicht mehr sehen).
async function geocode(query, signal) {
  // Zuerst genau so fragen, wie getippt wurde. Zur Sicherheit nur die Treffer
  // behalten, die wirklich in NRW liegen (das Such-Rechteck enthält auch
  // Randgebiete der Nachbarländer).
  const roh = await frageNominatim(query, signal);
  let treffer = roh.filter(liegtInNrw);

  // Bei häufigen Straßennamen ohne Ort („Hauptstraße 1“) kommen die 5
  // Treffer leicht alle aus dem Rand der Nachbarländer, und aus NRW bleibt
  // keiner übrig. Dann fragen wir EINMAL nach – mit angehängtem Bundesland.
  // (Bewusst nicht von vornherein: Schreibweisen wie „Köln Hauptstraße 1“
  // oder „…, Deutschland“ versteht der Dienst mit dem Zusatz nicht mehr.)
  const nenntLand = query.toLowerCase().includes(NRW_NAME.toLowerCase());
  if (roh.length > 0 && treffer.length === 0 && !nenntLand) {
    const mitLand = query.replace(/[,\s]+$/, "") + ", " + NRW_NAME;
    treffer = (await frageNominatim(mitLand, signal)).filter(liegtInNrw);
  }

  return treffer;
}

// Wartet die angegebene Zeit (Millisekunden). Wird die Suche inzwischen
// verworfen ("signal"), endet das Warten sofort mit einem Abbruch.
function warte(ms, signal) {
  return new Promise((weiter, abbruch) => {
    const abgebrochen = () =>
      abbruch(new DOMException("Suche abgebrochen", "AbortError"));
    if (signal.aborted) return abgebrochen();
    const timer = setTimeout(weiter, Math.max(0, Math.ceil(ms)));
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        abgebrochen();
      },
      { once: true },
    );
  });
}

// Wann zuletzt eine Anfrage an Nominatim hinausging oder ihre Antwort kam
// (performance.now) – und was der Dienst schon geantwortet hat: Suchtext →
// Treffer. Beides gilt nur bis zum Neuladen; in den Speicher des Browsers
// kommt davon nichts (Adressen sind privat).
let letzteAnfrageUm = -Infinity;
const gemerkteAntworten = new Map();

// Schickt EINE Anfrage an Nominatim und gibt die Treffer unverändert zurück.
// Nur hier fragt Grünriss den Dienst – und hält dabei zwei seiner Regeln ein
// (siehe ADRESSSUCHE_URL): Was er schon beantwortet hat, fragen wir nicht noch
// einmal, und zwischen zwei Anfragen liegt mindestens eine Sekunde.
async function frageNominatim(frageText, signal) {
  // Schon beantwortet? Groß- und Kleinbuchstaben und mehrfache Leerzeichen
  // machen für den Dienst keinen Unterschied.
  const merkText = frageText.trim().toLowerCase().replace(/\s+/g, " ");
  if (gemerkteAntworten.has(merkText)) return gemerkteAntworten.get(merkText);

  // Den Rest der Sekunde abwarten. Wird die Suche inzwischen verworfen, geht
  // die Anfrage gar nicht erst hinaus.
  await warte(letzteAnfrageUm + SUCHE_ABSTAND_MS - performance.now(), signal);
  letzteAnfrageUm = performance.now();

  // Wir bauen die Anfrage-URL zusammen:
  //  - format=json   -> maschinenlesbare Antwort
  //  - addressdetails -> liefert strukturierte Adressbestandteile
  //  - limit=5        -> höchstens 5 Treffer
  //  - countrycodes=de-> nur Deutschland
  //  - viewbox+bounded-> nur Treffer im Rechteck um NRW (siehe NRW_SUCHRAHMEN)
  const url = new URL(ADRESSSUCHE_URL);
  url.searchParams.set("q", frageText);
  url.searchParams.set("format", "json");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("limit", "5");
  url.searchParams.set("countrycodes", "de");
  url.searchParams.set("viewbox", NRW_SUCHRAHMEN);
  url.searchParams.set("bounded", "1");

  let response;
  try {
    response = await fetch(url, {
      signal, // erlaubt das Abbrechen der Anfrage
      headers: {
        // Antworten auf Deutsch anfordern (Ortsnamen; auch liegtInNrw
        // vergleicht ersatzweise den deutschen Namen des Bundeslands).
        "Accept-Language": "de",
      },
    });
  } finally {
    // Die Sekunde zählt ab der Antwort (oder dem Abbruch): Es kommt darauf an,
    // wann die Anfragen beim Dienst ankommen. Die erste nach dem Laden baut
    // noch die Verbindung auf und ist länger unterwegs als die nächste – ab dem
    // Absenden gezählt, kämen beide dort weniger als eine Sekunde nacheinander
    // an.
    letzteAnfrageUm = performance.now();
  }

  if (!response.ok) {
    throw new Error("Nominatim antwortet mit Status " + response.status);
  }
  // Ohne Bezeichnung lässt sich ein Treffer nicht anzeigen. Fehlt sie auch nur
  // bei einem, ist die Antwort ein Fehler wie jeder andere.
  const treffer = await response.json();
  const lesbar =
    Array.isArray(treffer) &&
    treffer.every((place) => typeof place?.display_name === "string");
  if (!lesbar) {
    throw new Error("Nominatim antwortet ohne lesbare Trefferliste");
  }

  // Merken – auch „nichts gefunden“, aber keinen Fehler (bis hierher kommt
  // keiner). Wird es zu viel, fällt die älteste Antwort weg.
  gemerkteAntworten.set(merkText, treffer);
  if (gemerkteAntworten.size > SUCHE_MERKEN) {
    gemerkteAntworten.delete(gemerkteAntworten.keys().next().value);
  }
  return treffer;
}

// Liegt ein Nominatim-Treffer in NRW? (Bundesland steht in den Adressdetails.)
function liegtInNrw(place) {
  const adresse = place.address || {};
  return (
    adresse["ISO3166-2-lvl4"] === NRW_KENNUNG || adresse.state === NRW_NAME
  );
}

// Zerlegt einen Treffer in Titel (fett) und Zusatz (grau darunter).
// Nominatim stellt bei Hausadressen die Hausnummer voran („3, Mozartstraße,
// Rheda, …“). Dann setzen wir Straße und Hausnummer zu einem lesbaren Titel
// zusammen („Mozartstraße 3“) statt nur „3“ zu zeigen.
function trefferTexte(place) {
  const teile = place.display_name.split(",").map((teil) => teil.trim());
  const adresse = place.address || {};

  if (
    adresse.house_number &&
    teile[0] === adresse.house_number &&
    teile.length > 1
  ) {
    const rest = teile.slice(1);
    // Die Straße steht in den Adressdetails. Fehlt sie (Häuser in Weilern
    // sind oft nur nach dem Ortsteil benannt), steht der passende Name gleich
    // hinter der Hausnummer.
    const strasse = adresse.road || rest[0];
    const stelle = rest.indexOf(strasse);
    if (stelle >= 0) rest.splice(stelle, 1); // steht schon im Titel
    return {
      titel: strasse + " " + adresse.house_number,
      zusatz: rest.join(", "),
    };
  }

  // Sonst wie bisher: markantester Teil vorn, der Rest als Kontext.
  return { titel: teile[0], zusatz: teile.slice(1).join(", ") };
}

// -------------------------------------------------------------------------
// 6. Treffer anzeigen und auswählen
// -------------------------------------------------------------------------

// Baut die klickbare Trefferliste aus den Nominatim-Ergebnissen.
function renderResults(results) {
  clearResults();

  results.forEach((place) => {
    // Ein echter Knopf: So kommt man auch mit der Tabulatortaste auf jeden
    // Treffer, und Enter wählt ihn.
    const item = document.createElement("button");
    item.type = "button";
    item.className = "results__item";

    const texte = trefferTexte(place);

    // Erste Zeile: der markanteste Teil (Straße + Hausnummer bzw. Name).
    const title = document.createElement("div");
    title.className = "results__title";
    title.textContent = texte.titel;

    // Zweite Zeile: der restliche Adresstext als Kontext.
    const subtitle = document.createElement("div");
    subtitle.className = "results__subtitle";
    subtitle.textContent = texte.zusatz;

    item.append(title, subtitle);

    // Bei Klick: zu diesem Ort fliegen. (Kommt der Klick von einer Taste,
    // ist detail 0.)
    item.addEventListener("click", (event) =>
      selectPlace(place, event.detail === 0),
    );

    const zeile = document.createElement("li");
    zeile.append(item);
    resultsList.append(zeile);
  });

  // Quellenangabe unter den Treffern (kein Treffer zum Anklicken).
  if (results.length > 0) {
    const quelle = document.createElement("li");
    quelle.className = "results__quelle";
    quelle.innerHTML = OSM_QUELLE; // feste Zeichenkette von oben, kein fremder Text
    resultsList.append(quelle);
  }

  resultsList.hidden = results.length === 0;
  resultsList.scrollTop = 0; // neue Treffer immer von oben zeigen
  aktualisiereSuchKnopf();
  aktualisiereGaertenAnzeige(); // Trefferliste und Gartenliste nie zugleich
}

// Fliegt sanft zum gewählten Ort und setzt dort einen Marker. "mitTaste": mit
// der Tastatur gewählt, nicht angeklickt oder angetippt.
function selectPlace(place, mitTaste) {
  // Nominatim liefert lat/lon als Text – in Zahlen umwandeln.
  const lngLat = [parseFloat(place.lon), parseFloat(place.lat)];

  // Vorhandenen Marker wiederverwenden oder neu anlegen.
  if (!marker) {
    const el = document.createElement("div");
    el.className = "marker";
    marker = new maplibregl.Marker({ element: el, anchor: "bottom" });
  }
  marker.setLngLat(lngLat).addTo(map);

  // Sanfter, geschwungener Flug zum Ziel.
  map.flyTo({
    center: lngLat,
    zoom: ADDRESS_ZOOM,
    speed: 1.2, // Fluggeschwindigkeit
    curve: 1.4, // wie stark die Kamera "ausholt"
    essential: true, // auch bei reduzierter Bewegung ausführen
  });

  // Oberfläche aufräumen: Adresse ins Suchfeld übernehmen, Liste schließen –
  // und am Handy die Tastatur, sie verdeckte sonst das Bedienfeld. Wer am
  // Rechner mit der Tastatur wählt, steht danach wieder im Feld (der Treffer,
  // auf dem er stand, ist gleich weg).
  if (mitFingerBedient()) input.blur();
  else if (mitTaste) input.focus();
  setzeSuchtext(trefferTexte(place).titel);
  gaertenOffen = false; // jetzt geht es um eine neue Adresse
  vorgangNr++; // ein Garten, der gerade noch geöffnet wird, gilt nicht mehr
  gewaehlteAdresse = { titel: trefferTexte(place).titel, lngLat };
  clearResults();
  showHint("Gefunden. Wähle als Nächstes dein Grundstück aus.");

  // Schritt 2 anbieten: das untere Bedienfeld erscheint.
  grundstueck.zeigeStart();
}

// -------------------------------------------------------------------------
// 7. Suchen: mit Enter oder dem Knopf „Suchen“ – nie schon beim Tippen
// -------------------------------------------------------------------------

// Die laufende Suche (zum Abbrechen) – oder null.
let laufendeSuche = null;

// Eine laufende Suche abbrechen, samt der Nachfrage, die vielleicht noch
// wartet. Ihre Antwort zählt danach nicht mehr. So geschieht es, sobald man
// etwas anderes tut: weitertippt, „Meine Gärten“ aufschlägt, einen Garten
// öffnet, erfasst oder aus einer Datei lädt, „Plan ansehen“ wählt.
function brichSucheAb() {
  if (!laufendeSuche) return;
  laufendeSuche.abort();
  laufendeSuche = null;
  setLoading(false);
}

// Nach Enter oder einem Tipp auf „Suchen“: Sucht, was im Feld steht. Einen
// Treffer wählt das nie – sonst nähme ein Doppelklick auf „Suchen“ gleich den
// obersten, wenn die Antwort schon gemerkt ist.
function starteSuche() {
  // Ist die Suchleiste ausgeblendet (der Editor ist offen), wird nicht gesucht.
  if (input.closest("[hidden]")) return;
  if (suchtext().length < MIN_ZEICHEN) return;

  // Mit dem Finger bedient: das Feld verlassen – so geht die Tastatur zu, und
  // die Treffer haben Platz. Am Rechner bleibt der Cursor im Feld (auch nach
  // einem Klick auf den Knopf): Das nächste Enter wählt den obersten Treffer.
  if (mitFingerBedient()) input.blur();
  else input.focus();

  if (laufendeSuche && gesuchterText === suchtext()) return; // sie läuft schon
  sucheAdresse(suchtext());
}

// Sucht eine Adresse und zeigt die Treffer – oder eine Meldung.
async function sucheAdresse(text) {
  brichSucheAb();
  const suche = new AbortController();
  laufendeSuche = suche;
  gesuchterText = text;
  textVonApp = false;
  clearResults();
  showHint(SUCH_HINWEIS);
  setLoading(true);

  // Antwortet der Dienst nicht, geben wir nach einer Weile auf und melden es
  // (statt den Spinner endlos drehen zu lassen).
  const zeitlimit = setTimeout(() => suche.abort(), SUCHE_ZEITLIMIT_MS);
  // Gilt diese Suche noch? Nicht mehr, sobald sie jemand abgebrochen hat
  // (brichSucheAb) – das Zeitlimit dagegen wird gemeldet wie ein Fehler.
  const giltNoch = () => laufendeSuche === suche;

  try {
    const treffer = await geocode(text, suche.signal);
    if (!giltNoch()) return;
    if (treffer.length === 0) {
      showHint(NICHTS_GEFUNDEN, true);
    } else {
      renderResults(treffer);
      hint.hidden = true;
    }
  } catch (fehler) {
    if (!giltNoch()) return;
    console.error(fehler);
    showHint("Die Adresssuche ist gerade nicht erreichbar.", true);
  } finally {
    clearTimeout(zeitlimit);
    if (giltNoch()) {
      laufendeSuche = null;
      setLoading(false);
    }
  }
}

// Der Text im Feld hat sich geändert. Gesucht wird dabei nie (siehe
// ADRESSSUCHE_URL) – aber was von der vorigen Suche noch dasteht oder
// unterwegs ist, gehört nicht mehr dazu.
function suchtextGeaendert() {
  // Ist die Suchleiste ausgeblendet (der Editor ist offen), hat hier niemand
  // getippt: Mit Strg + Z nimmt der Browser auch Eingaben in Feldern zurück,
  // die gerade nicht zu sehen sind.
  if (input.closest("[hidden]")) return;

  textVonApp = false;
  // Nur ein Leerzeichen am Rand? Dann ist es noch dieselbe Suche.
  if (suchtext() !== "" && suchtext() === gesuchterText) {
    aktualisiereSuchKnopf();
    return;
  }
  gesuchterText = "";
  brichSucheAb();

  // Wer eine Adresse tippt, braucht die Liste „Meine Gärten“ gerade nicht.
  const listeStoert = suchtext() !== "" && gaertenOffen;
  if (listeStoert) gaertenOffen = false;
  if (listeStoert || !resultsList.hidden) clearResults();

  showHint(suchtext().length < MIN_ZEICHEN ? START_HINWEIS : SUCH_HINWEIS);
}
input.addEventListener("input", suchtextGeaendert);

// Enter (am Handy die Taste „Suchen“ der Tastatur): Stehen die Treffer zu
// genau diesem Text schon da, den obersten wählen – sonst suchen.
form.addEventListener("submit", (event) => {
  event.preventDefault(); // kein Neuladen der Seite
  if (!resultsList.hidden && gesuchterText === suchtext()) {
    resultsList.querySelector(".results__item").click();
  } else {
    starteSuche();
  }
});

// Ein festgehaltenes Enter zählt einmal. Sonst suchte es und wählte gleich
// darauf den obersten Treffer, noch ehe man ihn gesehen hat.
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && event.repeat) event.preventDefault();
});

// Esc schließt die Treffer, der Cursor steht danach im Feld. Enter oder
// „Suchen“ holt sie wieder – ohne Anfrage, die Antwort ist gemerkt.
suchleiste.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || resultsList.hidden) return;
  clearResults();
  showHint(SUCH_HINWEIS);
  input.focus();
});

// Der Knopf „Suchen“. Der zweite Tipp eines Doppeltipps zählt nicht: Der
// Knopf ist dann schon weg, und der Tipp träfe das Feld – am Handy käme die
// Tastatur wieder hoch und verdeckte die Treffer.
let suchTipp = null; // der letzte Tipp auf „Suchen“
const istZweiterTipp = (event) =>
  suchTipp !== null &&
  event.timeStamp - suchTipp.timeStamp <= DOPPELTIPP_MS &&
  Math.hypot(
    event.clientX - suchTipp.clientX,
    event.clientY - suchTipp.clientY,
  ) <= DOPPELTIPP_PX;

suchKnopf.addEventListener("click", (event) => {
  if (istZweiterTipp(event)) return;
  suchTipp = event;
  starteSuche();
});
form.addEventListener("mousedown", (event) => {
  if (istZweiterTipp(event)) event.preventDefault(); // das Feld bekommt keinen Fokus
});

// -------------------------------------------------------------------------
// 8. Meine Gärten: gespeicherte Pläne wiederfinden, sichern und laden
// -------------------------------------------------------------------------
// Jeder Plan gehört zu einem „Garten“ (Name, Flurstücke, Objekte – siehe
// gaerten.js). Unter der Suchleiste steht die Liste aller Gärten: Ein Tipp
// öffnet den Garten wieder genau dort, wo man aufgehört hat.

const gaertenKnopf = document.getElementById("gaerten-knopf");
const gaertenBox = document.getElementById("gaerten");
const gaertenListe = document.getElementById("gaerten-liste");
const gaertenLaden = document.getElementById("gaerten-laden");
const gaertenDatei = document.getElementById("gaerten-datei");

// Soll die Liste „Meine Gärten“ zu sehen sein? Beim Start ja; sobald eine
// Adresse getippt oder ein Garten geöffnet wird, macht sie Platz.
let gaertenOffen = true;
// Wird gerade ein Garten geöffnet? Dann zählen weitere Tipps auf die Liste nicht.
let gartenWirdGeoeffnet = false;
// Laufende Nummer dessen, was zuletzt begonnen wurde (Adresse gewählt, Garten
// geöffnet). Muss beim Öffnen eines Gartens erst das Kataster befragt werden
// und wurde inzwischen etwas anderes begonnen, erkennen wir das an der Nummer
// – und lassen das verspätete Öffnen fallen.
let vorgangNr = 0;
// Die zuletzt in der Suche gewählte Adresse: { titel, lngLat } – oder null.
// Sie dient als Namensvorschlag für einen neuen Garten.
let gewaehlteAdresse = null;

// Das Bedienfeld unten. Solange ein Garten geöffnet wird, sind es und die
// Suchleiste (samt Gartenliste) gesperrt.
const bedienfeld = document.getElementById("gp-panel");

// Flächen hübsch auf Deutsch, z. B. „2.146 m²“.
const alsFlaeche = (m2) => Math.round(m2).toLocaleString("de-DE") + " m²";

// Namen, die nur als Platzhalter vergeben wurden („Mein Garten“; übernommene
// alte Pläne heißen zunächst „Flurstück 544“). Sie weichen der amtlichen
// Lagebezeichnung, sobald wir sie kennen.
const istPlatzhalter = (name) =>
  /^Mein Garten( \(\d+\))?$/.test(name) || /^Flurstück \d/.test(name);

// Die amtliche Lagebezeichnung der Flurstücke („Mozartstraße 3“) – oder "",
// wenn das Kataster für keines eine nennt. (Auf 70 Zeichen gekürzt: Namen
// dürfen höchstens 80 lang sein, und für „ (2)“ soll noch Platz bleiben.)
function lageVon(parcels) {
  const mitLage = parcels.find((p) => p.lage);
  return mitLage ? mitLage.lage.trim().slice(0, 70) : "";
}

// Liegt die zuletzt gesuchte Adresse bei den gewählten Flurstücken? (Wer nach
// der Suche die Karte weit verschiebt und anderswo ein Grundstück wählt, soll
// dafür nicht den Namen der gesuchten Adresse bekommen.)
function adresseLiegtBei(parcels) {
  if (!gewaehlteAdresse) return false;
  // Rechteck um alle gewählten Flurstücke …
  const rahmen = new maplibregl.LngLatBounds();
  parcels.forEach((p) => p.ringLngLat.forEach((punkt) => rahmen.extend(punkt)));
  // … die Adresse darf von seiner Mitte höchstens so weit entfernt sein, wie
  // das Rechteck reicht, plus ADRESSE_NAH_METER.
  const reichweite =
    rahmen.getSouthWest().distanceTo(rahmen.getNorthEast()) / 2;
  const abstand = maplibregl.LngLat.convert(gewaehlteAdresse.lngLat).distanceTo(
    rahmen.getCenter(),
  );
  return abstand <= reichweite + ADRESSE_NAH_METER;
}

// Ein Namensvorschlag für einen neuen Garten: die amtliche Lagebezeichnung
// des Grundstücks („Mozartstraße 3“), sonst die gesuchte Adresse (wenn sie
// dort liegt), sonst der Platzhalter „Mein Garten“. Bewusst nie das, was
// gerade im Suchfeld steht – das kann irgendein angefangener Text sein.
function vorschlagName(parcels) {
  const lage = lageVon(parcels);
  if (lage) return lage;
  if (adresseLiegtBei(parcels)) return gewaehlteAdresse.titel;
  return "Mein Garten";
}

// Umfasst der Garten genau diese Flurstücke (die Reihenfolge ist egal)?
function gleicheFlurstuecke(garten, parcels) {
  const eigene = new Set(garten.flurstuecke.map((f) => f.id));
  const andere = new Set(parcels.map((p) => p.id));
  return (
    eigene.size === andere.size && [...eigene].every((id) => andere.has(id))
  );
}

// Bringt die gespeicherten Flurstücke eines Gartens auf den Stand der
// übergebenen (Umriss, Lage, amtliche Fläche) und ersetzt einen Platzhalter-
// Namen durch die Lagebezeichnung. Sind es andere Flurstücke als bisher (der
// Garten wird auf diese Auswahl umgestellt), fallen dabei seine offenen
// Vorschläge weg; was schon beantwortet ist, bleibt (siehe setzeFlurstuecke
// in gaerten.js). Gespeichert wird nur, wenn sich dabei etwas geändert hat.
function aktualisiereFlurstuecke(garten, parcels) {
  const vorher = JSON.stringify(garten.flurstuecke) + garten.name;
  setzeFlurstuecke(garten, parcels);
  const lage = lageVon(parcels);
  if (lage && istPlatzhalter(garten.name)) {
    garten.name = freierName(lage, garten.id);
  }
  if (JSON.stringify(garten.flurstuecke) + garten.name !== vorher) {
    speichereGarten(garten);
  }
}

// Kurzbeschreibung für die Liste: „2.146 m² · 12 Objekte · geändert am 24.11.2026“.
// Ein Garten ohne Objekte, in dem aber Vorschläge der automatischen
// Bestandsaufnahme warten (das Kataster kennt dort kein Gebäude, das
// Höhenmodell fand etwas), heißt nicht „noch leer“, sondern „7 Vorschläge
// offen“ – sonst hielte man ihn für leer und löschte ihn vielleicht (Fund
// der Prüfung von Schritt 2). Gezählt werden die offenen Vorschläge beider
// Teile: Bäume, Hecken, Gartenhäuser und Gebäude (vorschlaege) und Rasen
// und Wege aus dem Luftbild (flaechenvorschlaege, Fahrplan-Schritt 4).
function beschreibeGarten(garten) {
  const teile = [];
  const flaeche = flaecheVon(garten);
  if (flaeche != null) teile.push(alsFlaeche(flaeche));
  const anzahl = garten.objekte.length;
  const offenIn = (feld) => (garten[feld] && Array.isArray(garten[feld].offen) ? garten[feld].offen.length : 0);
  const offen = offenIn("vorschlaege") + offenIn("flaechenvorschlaege");
  teile.push(
    anzahl === 0
      ? offen > 0
        ? listenZeile(offen)
        : "noch leer"
      : anzahl === 1
        ? "1 Objekt"
        : anzahl + " Objekte",
  );
  teile.push(
    "geändert am " + new Date(garten.geaendert).toLocaleDateString("de-DE"),
  );
  return teile.join(" · ");
}

// Baut die Liste der Gärten: je Garten ein großer Knopf zum Weiterplanen und
// darunter klein „Weiter planen“, „Plan ansehen“, „Als Datei sichern“ und
// „Löschen“. (Passen sie am Handy nicht in eine Reihe, rücken die letzten
// in eine zweite – kein Knopftext bricht mitten im Wort um, siehe style.css.)
function zeigeGaertenListe(gaerten) {
  gaertenListe.innerHTML = "";
  gaerten.forEach((garten) => {
    const zeile = document.createElement("li");
    zeile.className = "garten";

    const oeffnen = document.createElement("button");
    oeffnen.type = "button";
    oeffnen.className = "garten__oeffnen";
    const name = document.createElement("div");
    name.className = "garten__name";
    name.textContent = garten.name;
    const info = document.createElement("div");
    info.className = "garten__info";
    info.textContent = beschreibeGarten(garten);
    oeffnen.append(name, info);
    oeffnen.addEventListener("click", () => oeffneGarten(garten.id));

    const aktionen = document.createElement("div");
    aktionen.className = "garten__aktionen";
    // „Weiter planen“ sagt ausdrücklich, was ein Tipp auf den Garten bewirkt.
    const weiter = document.createElement("button");
    weiter.type = "button";
    weiter.className = "garten__aktion garten__aktion--weiter";
    weiter.textContent = "Weiter planen";
    weiter.addEventListener("click", () => oeffneGarten(garten.id));
    // „Plan ansehen“ (Fahrplan-Schritt 3): der Garten als Bestandsplan auf
    // Papier – ohne Karte und Luftbild (siehe zeigePlanAusListe).
    const plan = document.createElement("button");
    plan.type = "button";
    plan.className = "garten__aktion garten__aktion--plan";
    plan.textContent = "Plan ansehen";
    plan.addEventListener("click", (ereignis) => zeigePlanAusListe(garten.id, ereignis));
    const sichern = document.createElement("button");
    sichern.type = "button";
    sichern.className = "garten__aktion garten__aktion--sichern";
    sichern.textContent = "Als Datei sichern";
    sichern.addEventListener("click", () => sichereAlsDatei(garten));
    const loeschen = document.createElement("button");
    loeschen.type = "button";
    loeschen.className = "garten__aktion garten__aktion--loeschen";
    loeschen.textContent = "Löschen";
    loeschen.addEventListener("click", () => loescheNachRueckfrage(garten));
    aktionen.append(weiter, plan, sichern, loeschen);

    zeile.append(oeffnen, aktionen);
    gaertenListe.append(zeile);
  });
}

// -------------------------------------------------------------------------
// „Plan ansehen“ (Fahrplan-Schritt 3): der Garten als Bestandsplan
// -------------------------------------------------------------------------
// Das Blatt mit dem Plan kommt aus src/planansicht.js. Dieser Baustein –
// samt rough.js (die Buntstift-Striche), der Handschrift Caveat und den
// Bausteinen, die den Plan rechnen und zeichnen (plandaten.js,
// planblatt.js) – wird erst beim ersten „Plan ansehen“ geladen („import()“).
// So wird der Start der App nicht langsamer; danach ist er da.
const PLAN_LADEN = () => import("./planansicht.js");

// Ein Eintrag des Blatts im Verlauf, der beim Start der App obenauf liegt:
// Das Blatt legt beim Öffnen einen Eintrag an (die Zurück-Geste schließt es,
// statt die App zu verlassen) und räumt ihn beim Schließen wieder ab. Wird
// die Seite aber neu geladen, während es offen ist – am iPhone lädt Safari
// Seiten im Hintergrund oft neu –, bleibt er liegen: Das Blatt ist zu, und
// der erste Druck auf „Zurück“ führte nur auf denselben Stand der Seite
// darunter – es geschah nichts Sichtbares, erst der zweite verließ die App
// (gefunden bei der Prüfung nach dem Einmischen der Ruckel-Behebung). Darum
// geht die App beim Start einen Schritt zurück, wenn so ein Eintrag oben
// liegt – genau so räumt das Blatt selbst seinen Eintrag ab. (Ihn nur
// umzuschreiben reichte nicht: Dann lägen zwei gleiche Einträge
// übereinander.)
function raeumeAltenPlanEintragAb() {
  try {
    if (history.state && history.state.gruenrissPlan === true) history.back();
  } catch {
    // ohne Verlauf (eingebettete Ansicht): nichts abzuräumen
  }
}

// Wird das Blatt gerade geöffnet? Dann zählt ein weiterer Tipp auf „Plan
// ansehen“ nicht (etwa der zweite eines Doppeltipps, solange der Baustein
// noch lädt).
let planWirdGeoeffnet = false;

// Für Vorlese-Programme: Die Meldungen zu „Plan ansehen“ („Plan wird
// geladen …“ und warum das Blatt nicht aufgeht) stehen zusätzlich in einem
// unsichtbaren Ansagebereich (role="status" in index.html) – sonst hörte
// man nach dem Tipp gar nichts. Die Hinweiszeilen selbst sind keine
// Ansagebereiche: Der Editor schreibt seine ständig neu. Erst leeren, dann
// einen Augenblick später der Text – so wird auch dieselbe Meldung ein
// zweites Mal angesagt.
const planAnsage = document.getElementById("plan-ansage");
let planAnsageUhr = 0;
function sagePlanAn(text) {
  if (!planAnsage) return;
  clearTimeout(planAnsageUhr);
  planAnsage.textContent = "";
  planAnsageUhr = setTimeout(() => {
    planAnsage.textContent = text;
  }, 100);
}

// „Plan ansehen“ in der Liste „Meine Gärten“: den Garten frisch aus dem
// Speicher lesen und das Blatt öffnen. Geht das nicht, sagt es der Hinweis
// unter der Suchleiste. („klick“: der Klick auf den Knopf, siehe
// zeigePlanFuer.)
async function zeigePlanAusListe(id, klick) {
  const garten = ladeGarten(id);
  if (!garten) {
    aktualisiereGaertenAnzeige(); // der Eintrag ist inzwischen weg
    return;
  }
  brichSucheAb(); // Ihre Treffer verdrängten die Liste – und damit das Blatt.
  const meldung = await zeigePlanFuer(garten, "liste", klick);
  if (meldung) showHint(meldung, true);
}

// Öffnet das Blatt für einen Garten. „quelle“ sagt, woher der Wunsch kommt:
//   "liste"   aus „Meine Gärten“ – der Garten so, wie er gespeichert ist;
//   "editor"  aus dem Editor – der Plan so, wie er gerade im Editor ist.
// Dauert das Laden länger als PLAN_LADE_HINWEIS_AB_MS, steht „Plan wird
// geladen …“ da: in der Liste als Hinweis unter der Suchleiste, im Editor in
// seiner Leiste. Danach steht dort wieder, was vorher dastand.
// „klick“ ist der Klick (oder Tipp) auf „Plan ansehen“: Das Blatt erfährt
// so, wo er war – ein zweiter Tipp eines Doppeltipps an derselben Stelle
// zählt dort dann nicht (er öffnete sonst gleich einen Steckbrief).
// Rückgabe: null, wenn das Blatt offen ist (oder der Wunsch nicht mehr gilt,
// siehe unten) – sonst die Meldung, warum nicht (PLAN_TEXTE). Wer gefragt
// hat, zeigt sie: die Liste unter der Suchleiste, der Editor in seiner
// Leiste. Vorlese-Programme sagen sie an (sagePlanAn).
async function zeigePlanFuer(garten, quelle, klick = null) {
  if (!garten || planWirdGeoeffnet) return null;
  planWirdGeoeffnet = true;
  const ausDemEditor = quelle === "editor";
  // Gilt der Wunsch noch? Solange der Baustein lädt (beim ersten Mal, bei
  // langsamem Netz), ist die App nicht gesperrt: Inzwischen kann man etwas
  // anderes angefangen haben – die Prüf-Karte geöffnet, zu zeichnen
  // begonnen, den Editor geschlossen, einen anderen Garten geöffnet. Dann
  // geht das Blatt nicht mehr auf (gefunden bei der Prüfung des Einbaus).
  // Diese Funktion gibt den Garten, den das Blatt jetzt zeigen soll – oder
  // null, wenn der Wunsch nicht mehr gilt:
  //   aus dem Editor: der Plan von jetzt, solange der Editor denselben
  //     Garten in Ruhe zeigt (so, dass „Plan ansehen“ dastünde – siehe
  //     planFuerBlatt in editor.js);
  //   aus der Liste: der Garten frisch aus dem Speicher, solange die Liste
  //     zu sehen ist, der Editor zu ist und es den Garten noch gibt.
  //   Steht gerade eine Rückfrage da (etwa „Löschen?“), gilt er nie.
  const gartenFuerBlatt = () => {
    const rueckfrage = document.getElementById("rueckfrage");
    if (rueckfrage && rueckfrage.open) return null;
    if (ausDemEditor) return editor.planFuerBlatt(garten.id);
    const listeZuSehen = !gaertenBox.closest("[hidden]") && gaertenBox.getClientRects().length > 0;
    if (editor.istOffen() || !listeZuSehen) return null;
    return ladeGarten(garten.id);
  };
  // Der Hinweis unter der Suchleiste, wie er vorher war (für die Liste).
  const vorher = { text: hint.textContent, fehler: hint.classList.contains("is-error"), versteckt: hint.hidden };
  const ladeUhr = setTimeout(() => {
    if (!gartenFuerBlatt()) return; // (inzwischen etwas anderes angefangen)
    if (ausDemEditor) editor.zeigeHinweis(PLAN_TEXTE.laden);
    else showHint(PLAN_TEXTE.laden);
    sagePlanAn(PLAN_TEXTE.laden);
  }, PLAN_LADE_HINWEIS_AB_MS);
  // Eine Meldung zurückgeben – und von Vorlese-Programmen ansagen lassen
  const meldung = (text) => {
    sagePlanAn(text);
    return text;
  };
  try {
    let baustein = null;
    try {
      baustein = await PLAN_LADEN();
    } catch (fehler) {
      console.warn("Planansicht: Baustein nicht geladen", fehler);
    }
    // Gilt der Wunsch noch (siehe oben)? Sonst geht nichts auf, und es kommt
    // auch keine Meldung.
    const jetzt = gartenFuerBlatt();
    if (!jetzt) return null;
    garten = jetzt;
    if (!baustein) return meldung(PLAN_TEXTE.nichtLadbar);
    // Was die beiden Knöpfe des Blatts danach tun – das Blatt schließt sich
    // dabei von selbst:
    //   „Weiter planen“ (im leeren Garten): aus der Liste den Garten im
    //     Editor öffnen; aus dem Editor genügt das Schließen.
    //   „Prüfen“ (beim Hinweis auf offene Vorschläge): die Prüfung beginnen
    //     wie „Vorschläge prüfen (n)“ – aus der Liste erst den Garten öffnen.
    const knoepfe = ausDemEditor
      ? {
          beimWeiterPlanen: () => {},
          beimPruefen: () => editor.pruefeVorschlaege(),
        }
      : {
          beimWeiterPlanen: () => oeffneGarten(garten.id),
          beimPruefen: async () => {
            if (await oeffneGarten(garten.id)) editor.pruefeVorschlaege();
          },
        };
    const ergebnis = await baustein.oeffnePlan(garten, { quelle: ausDemEditor ? "editor" : "liste", ...knoepfe, klick });
    if (ergebnis && ergebnis.fehler === "kein-umriss") return meldung(PLAN_TEXTE.keinUmriss);
    if (ergebnis && ergebnis.fehler) return meldung(PLAN_TEXTE.zeichnen);
    return null;
  } catch (fehler) {
    // Ein Fehler im Baustein selbst: lieber eine Meldung als gar nichts.
    console.warn("Planansicht: Öffnen gescheitert", fehler);
    return meldung(PLAN_TEXTE.zeichnen);
  } finally {
    clearTimeout(ladeUhr);
    // „Plan wird geladen …“ wieder weg (falls es dasteht).
    if (ausDemEditor) {
      editor.hinweisWeg(PLAN_TEXTE.laden);
    } else if (hint.textContent === PLAN_TEXTE.laden) {
      hint.textContent = vorher.text;
      hint.classList.toggle("is-error", vorher.fehler);
      hint.hidden = vorher.versteckt;
      aktualisiereSuchKnopf();
    }
    planWirdGeoeffnet = false;
  }
}

// Liste und Knopf passend ein- bzw. ausblenden. Die Liste erscheint nur,
// wenn es Gärten gibt und gerade keine Suchtreffer angezeigt werden.
function aktualisiereGaertenAnzeige() {
  const gaerten = alleGaerten();
  const listeSichtbar =
    gaertenOffen && gaerten.length > 0 && resultsList.hidden;

  gaertenBox.hidden = !listeSichtbar;
  if (listeSichtbar) zeigeGaertenListe(gaerten);

  // Der kleine Knopf holt die Liste zurück. Gibt es noch keinen Garten,
  // führt er direkt zur Dateiauswahl (gesicherten Garten laden).
  gaertenKnopf.hidden = listeSichtbar || !resultsList.hidden;
  gaertenKnopf.textContent =
    gaerten.length > 0 ? "Meine Gärten" : "Garten aus Datei laden";
}

gaertenKnopf.addEventListener("click", () => {
  if (alleGaerten().length === 0) {
    gaertenDatei.click();
    return;
  }
  brichSucheAb(); // Ihre Treffer verdrängten sonst gleich wieder die Liste.
  gaertenOffen = true;
  clearResults(); // blendet dabei auch die Liste ein
});

// Rückt die Karte so, dass das Grundstück über der Werkzeugleiste des Editors
// ganz zu sehen ist – und nicht unter der Flächenbilanz liegt. Ohne
// Flug-Animation: Die würde auf dem Weg viele Luftbild-Kacheln laden, die
// niemand braucht.
function passeKarteEin(parcels) {
  const rahmen = new maplibregl.LngLatBounds();
  parcels.forEach((p) => p.ringLngLat.forEach((punkt) => rahmen.extend(punkt)));

  const breite = map.getContainer().clientWidth;
  const hoehe = map.getContainer().clientHeight;

  // Diese Ränder des Bilds bleiben in jedem Fall frei. Unten kommt der Platz
  // für die Werkzeugleiste dazu – so viel, wie sie höchstens braucht (beim
  // Bearbeiten oder Zeichnen, siehe platzFuerLeiste in editor.js), samt den
  // beiden runden Knöpfen („Rückgängig“, „Wiederholen“), die über ihrer
  // rechten Ecke schweben – und noch ein wenig Abstand (siehe GRIFF_RAND_PX
  // und kameraMitLeiste). Sonst lägen die Griffe eines Objekts am unteren
  // Rand des Grundstücks beim Bearbeiten unter der Leiste. Höchstens aber
  // gut die Hälfte des Bilds – sonst bliebe für das Grundstück kaum Platz
  // (Handy im Querformat).
  const platz = editor.platzFuerLeiste() || { leiste: 0, mitKnoepfen: 0, knoepfeLinks: breite };
  const unten = (hoch, abstand) => Math.min(hoch + abstand, hoehe * 0.55);
  const raender = { top: 40, left: 30, right: 30 };

  // Die Kamera, die das Grundstück zwischen diese Ränder einpasst – oder
  // null, wenn dazwischen gar kein Platz bleibt.
  const kameraFuer = (rand) => {
    const platzBreit = breite - rand.left - rand.right;
    const platzHoch = hoehe - rand.top - rand.bottom;
    if (platzBreit <= 0 || platzHoch <= 0) return null;
    return map.cameraForBounds(rahmen, { padding: rand, maxZoom: 20 }) || null;
  };

  // Bis wohin (Bildpunkte, von links) reicht das Grundstück, wenn diese
  // Kamera es zwischen die Ränder „rand“ einpasst? Sie stellt es mittig
  // zwischen sie. (Bei Zoomstufe z ist die ganze Welt 512 · 2^z Bildpunkte
  // breit; „MercatorCoordinate“ sagt, welcher Teil davon das Grundstück ist.)
  const rechteKante = (kamera, rand) => {
    const westen = maplibregl.MercatorCoordinate.fromLngLat([rahmen.getWest(), rahmen.getCenter().lat]);
    const osten = maplibregl.MercatorCoordinate.fromLngLat([rahmen.getEast(), rahmen.getCenter().lat]);
    const grundstueckBreit = (osten.x - westen.x) * 512 * Math.pow(2, kamera.zoom);
    return (rand.left + breite - rand.right) / 2 + grundstueckBreit / 2;
  };

  // Die Kamera für diese Ränder (oben, links, rechts). Das Grundstück kann
  // auf zwei Arten über der Leiste stehen – genommen wird, wo es größer zu
  // sehen ist:
  //   - über den runden Knöpfen, die ganze Breite des Bilds entlang
  //     (GRIFF_RAND_PX Abstand zu den Knöpfen);
  //   - links neben den Knöpfen bis an die Leiste selbst (Abstand
  //     ETIKETT_RAND_UNTEN_PX zur Leiste und ETIKETT_RAND_RECHTS_PX zu den
  //     Knöpfen). Das lohnt sich für schmale Grundstücke (Reihenhausgärten
  //     etwa): Sie sind so größer zu sehen. Am liebsten steht es dabei in
  //     der Mitte des Bilds; reicht es dort zu nah an die Knöpfe, rückt es
  //     nach links.
  // Gleich groß: lieber über den Knöpfen, dann steht es in der Mitte. Ist
  // dafür aber gar nicht genug Platz (kleine Handys: unten bleibt höchstens
  // gut die Hälfte des Bilds frei, siehe „unten“ – die Knöpfe ragten dann ins
  // Grundstück), lieber links daneben.
  const kameraMitLeiste = (rand) => {
    const oben = kameraFuer({ ...rand, bottom: unten(platz.mitKnoepfen, GRIFF_RAND_PX) });
    const obenZuKnapp = platz.mitKnoepfen + GRIFF_RAND_PX > hoehe * 0.55;
    const knapp = { ...rand, bottom: unten(platz.leiste, ETIKETT_RAND_UNTEN_PX) };
    let links = kameraFuer(knapp);
    if (links && rechteKante(links, knapp) + ETIKETT_RAND_RECHTS_PX > platz.knoepfeLinks) {
      const rechts = Math.max(rand.right, breite - platz.knoepfeLinks + ETIKETT_RAND_RECHTS_PX);
      links = kameraFuer({ ...knapp, right: rechts });
    }
    if (!links) return oben;
    if (!oben || links.zoom > oben.zoom || (obenZuKnapp && links.zoom >= oben.zoom)) return links;
    return oben;
  };

  // Oben liegt die Flächenbilanz. Das Grundstück kann rechts neben ihr stehen
  // oder unter ihr – genommen wird, wo es größer zu sehen ist. Steht die
  // Karte schmal in der linken Ecke (große Fenster, Handy im Querformat), ist
  // das meist daneben; ist sie so breit wie das Bild (Handy hochkant), bleibt
  // nur darunter.
  let kamera = null;
  const bilanz = document.getElementById("bilanz");
  if (bilanz && !bilanz.hidden) {
    const karte = bilanz.getBoundingClientRect();
    const daneben = kameraMitLeiste({ ...raender, left: karte.right + 16 });
    const darunter = kameraMitLeiste({ ...raender, top: karte.bottom + 16 });
    kamera = daneben;
    if (darunter && (!kamera || darunter.zoom > kamera.zoom)) kamera = darunter;
  }
  // Ohne Bilanz – oder wenn das Grundstück weder neben noch unter sie passt
  // (sehr kleines Fenster): ohne Rücksicht auf sie einpassen.
  if (!kamera) kamera = kameraMitLeiste(raender);

  // Passt das Grundstück gar nicht aufs Bild, wenigstens seine Mitte zeigen.
  map.jumpTo(kamera || { center: rahmen.getCenter(), zoom: ADDRESS_ZOOM });
  eingepasst = parcels;
}

// Wird das Handy gedreht (oder das Fenster größer oder kleiner), passt die
// Karte das Grundstück neu ein – solange der Editor offen ist und niemand die
// Karte seit dem Einpassen selbst verschoben oder gezoomt hat. Sonst stünde es
// nach dem Drehen halb außerhalb des Bilds: Im Querformat steht es ja
// absichtlich rechts neben der Flächenbilanz.
let eingepasst = null; // die zuletzt eingepassten Flurstücke – oder null
map.on("movestart", (e) => {
  if (e.originalEvent) eingepasst = null; // selbst bewegt: so lassen
});
map.on("resize", () => {
  const leiste = document.getElementById("ed-toolbar");
  if (eingepasst && leiste && !leiste.hidden) passeKarteEin(eingepasst);
});

// Bedienung sperren oder wieder freigeben: Suchleiste (samt Gartenliste) und
// Bedienfeld reagieren dann weder auf Tippen noch auf die Tastatur.
function sperreBedienung(gesperrt) {
  suchleiste.toggleAttribute("inert", gesperrt);
  bedienfeld.toggleAttribute("inert", gesperrt);
}

// Einen gespeicherten Garten wieder aufschlagen („Weiter planen“).
//
// Das geht in zwei Abschnitten. Erst werden seine Flurstücke vervollständigt:
// Fehlt ein Umriss, wird das Kataster gefragt – das kann einige Sekunden
// dauern. In dieser Zeit ist die Bedienung gesperrt, und an Karte und Speicher
// ändert sich nichts. Erst danach – und nur, wenn das Öffnen dann noch
// erwünscht ist und es den Garten noch gibt – wird er angezeigt.
// Rückgabe: true, wenn der Garten danach im Editor offen ist (das braucht
// „Prüfen“ auf dem Blatt „Plan ansehen“, siehe zeigePlanFuer).
async function oeffneGarten(id) {
  if (gartenWirdGeoeffnet) return;
  const gespeichert = ladeGarten(id);
  if (!gespeichert) {
    aktualisiereGaertenAnzeige(); // der Eintrag ist inzwischen weg
    return;
  }

  gartenWirdGeoeffnet = true;
  const nr = ++vorgangNr; // Nummer dieses Vorgangs (siehe vorgangNr)
  // Eine laufende Adresssuche abbrechen – ihre Treffer kämen sonst mitten ins
  // Öffnen.
  brichSucheAb();
  sperreBedienung(true);
  setLoading(true);
  showHint("Garten wird geöffnet …");

  try {
    // --- Abschnitt 1: Flurstücke vervollständigen (ändert noch nichts) ---
    let parcels;
    try {
      await karteBereit;
      parcels = await grundstueck.vervollstaendige(gespeichert.flurstuecke);
    } catch (fehler) {
      console.error(fehler);
      showHint(
        fehler.name === "FlurstueckFehlt"
          ? "Das Flurstück dieses Gartens ist im Kataster nicht mehr zu finden – der Garten lässt sich so nicht öffnen."
          : "Der Garten lässt sich gerade nicht öffnen (Kataster-Dienst nicht erreichbar).",
        true,
      );
      return;
    }

    // Wurde inzwischen etwas anderes begonnen? Dann gilt dieses Öffnen nicht mehr.
    if (nr !== vorgangNr) return;

    // Den Garten frisch aus dem Speicher lesen: Wurde er während des Wartens
    // gelöscht oder verändert (etwa in einem zweiten Fenster), darf hier
    // nicht sein alter Stand wieder entstehen.
    const garten = ladeGarten(id);
    if (!garten) {
      showHint("Diesen Garten gibt es nicht mehr.", true);
      aktualisiereGaertenAnzeige();
      return;
    }
    if (!gleicheFlurstuecke(garten, parcels)) {
      showHint(
        "Dieser Garten wurde inzwischen geändert – bitte noch einmal antippen.",
        true,
      );
      aktualisiereGaertenAnzeige();
      return;
    }

    // --- Abschnitt 2: Garten anzeigen ---
    try {
      // Was das Kataster nachgeliefert hat, gleich mitspeichern.
      aktualisiereFlurstuecke(garten, parcels);

      // Oberfläche: Stecknadel einer früheren Suche weg, Name ins Suchfeld.
      if (marker) marker.remove();
      gewaehlteAdresse = null;
      setzeSuchtext(garten.name);
      gaertenOffen = false;
      clearResults();
      hint.hidden = true;

      // Karte: Maske und Bemaßung wie nach „OK, übernehmen“, dann der Editor.
      grundstueck.uebernimm(parcels);
      editor.starten(parcels, garten);
      passeKarteEin(parcels);
      return true;
    } catch (fehler) {
      // Das darf eigentlich nicht vorkommen (die Daten wurden beim Lesen
      // geprüft). Falls doch: nichts Halbes stehen lassen – Editor zu, Karte
      // leer, Liste wieder da.
      console.error(fehler);
      editor.leeren();
      editor.schliessen();
      grundstueck.zuruecksetzen();
      gaertenOffen = true;
      aktualisiereGaertenAnzeige();
      showHint(
        "Dieser Garten lässt sich nicht öffnen – seine gespeicherten Daten sind beschädigt.",
        true,
      );
    }
  } finally {
    gartenWirdGeoeffnet = false;
    setLoading(false);
    sperreBedienung(false);
  }
}

// Den Editor für einen Garten öffnen (die Flurstücke liegen schon auf der
// Karte). „gleichSpeichern“: siehe editor.starten – nur nach dem Umstellen
// eines Gartens auf andere Flurstücke.
function starteEditor(parcels, garten, gleichSpeichern = false) {
  gaertenOffen = false;
  editor.starten(parcels, garten, gleichSpeichern);
  // Die Karte bleibt, wo sie ist (dort hat man eben das Grundstück
  // gewählt). Wird das Handy aber gedreht, bevor man sie selbst bewegt,
  // passt sie das Grundstück neu ein – wie bei einem Garten aus der Liste
  // (siehe passeKarteEin).
  eingepasst = parcels;
}

// „1 Flurstück“ bzw. „3 Flurstücke“.
const flurstueckeText = (anzahl) =>
  anzahl === 1 ? "1 Flurstück" : anzahl + " Flurstücke";

// Baut die Rückfrage für den Fall, dass sich die Auswahl mit einem
// gespeicherten Garten nur überschneidet (siehe oeffneEditorFuer).
function frageZuUeberschneidung(garten, parcels) {
  const eigene = new Set(garten.flurstuecke.map((f) => f.id));
  const gewaehlt = new Set(parcels.map((p) => p.id));
  const gemeinsam = [...eigene].filter((id) => gewaehlt.has(id)).length;
  // Ist die Auswahl nur größer geworden (alle bisherigen Flurstücke sind
  // dabei)? Oder nur kleiner (alle gewählten gehören schon zum Garten)?
  const erweitert = gemeinsam === eigene.size;
  const verkleinert = gemeinsam === gewaehlt.size;

  let lage;
  if (erweitert) {
    lage = `Der Garten „${garten.name}“ umfasst bisher ${flurstueckeText(eigene.size)} – jetzt sind ${gewaehlt.size} gewählt.`;
  } else if (verkleinert) {
    lage =
      `Der Garten „${garten.name}“ umfasst ${flurstueckeText(eigene.size)} – jetzt ` +
      (gewaehlt.size === 1 ? "ist nur 1" : `sind nur ${gewaehlt.size}`) +
      " davon gewählt.";
  } else {
    lage = `Der Garten „${garten.name}“ umfasst zum Teil andere Flurstücke als die jetzt gewählten.`;
  }

  return {
    titel: "Hier gibt es schon einen Garten",
    text: lage + "\nDie eingezeichneten Objekte bleiben in jedem Fall erhalten.",
    // Empfohlen (grün) ist das Umstellen nur, wenn dabei kein Flurstück
    // wegfällt – sonst das unveränderte Öffnen.
    knoepfe: [
      {
        wert: "umstellen",
        text: "Garten auf diese Auswahl umstellen",
        haupt: erweitert,
      },
      { wert: "oeffnen", text: "Garten unverändert öffnen", haupt: !erweitert },
      { wert: "neu", text: "Neuen Garten anlegen" },
    ],
  };
}

// „Garten erfassen“ nach der Grundstückswahl: den Garten zu den gewählten
// Flurstücken im Editor öffnen. Der Reihe nach:
//   a) Liegt der Garten noch im Editor (er wurde nur geschlossen)? Dann genau
//      dort weitermachen – auch wenn er sich nicht speichern ließ. (Nur ein
//      leerer Entwurf weicht einem inzwischen gespeicherten, passenden Garten.)
//   b) Gibt es einen gespeicherten Garten mit genau diesen Flurstücken? Öffnen.
//   c) Überschneidet sich die Auswahl nur mit einem Garten (ein Flurstück mehr
//      oder weniger)? Nachfragen – die Flurstücke eines Gartens werden nie
//      stillschweigend geändert.
//   d) Sonst: ein neuer Garten.
async function oeffneEditorFuer(parcels) {
  brichSucheAb(); // Im Editor ist die Suchleiste weg – ihre Suche gilt nicht mehr.
  const { genau, teilweise } = sucheGaertenFuer(parcels.map((p) => p.id));

  // a) Derselbe Garten wie eben.
  const offen = editor.aktuellerGarten();
  if (offen && gleicheFlurstuecke(offen, parcels)) {
    // Ausnahme: Er ist nur ein leerer Entwurf (nichts gezeichnet, nie
    // gespeichert), und inzwischen gibt es einen gespeicherten Garten mit
    // genau diesen Flurstücken – etwa eben aus einer Datei geladen. Dann ist
    // der gemeint (weiter bei b).
    const nurEntwurf = offen.objekte.length === 0 && !ladeGarten(offen.id);
    if (!(nurEntwurf && genau.length > 0)) {
      starteEditor(parcels, offen);
      return;
    }
  }

  // b) Genau passender Garten (gibt es mehrere, der zuletzt geänderte).
  if (genau.length > 0) {
    aktualisiereFlurstuecke(genau[0], parcels); // Umriss, Lage auf neuem Stand
    starteEditor(parcels, genau[0]);
    return;
  }

  // c) Nur eine Überschneidung: nachfragen (zum ähnlichsten Garten).
  if (teilweise.length > 0) {
    const vorhanden = teilweise[0];
    const antwort = await frage(frageZuUeberschneidung(vorhanden, parcels));
    if (antwort === "umstellen") {
      // Speichert die neue Auswahl. Offene Vorschläge gehören zum alten
      // Grundstück und fallen dabei weg (Erledigtes bleibt).
      aktualisiereFlurstuecke(vorhanden, parcels);
      // Mit den Flurstücken ändert sich die freie Fläche: Der Rest-Rasen
      // passt sich an – und wird gleich in seiner neuen Form gespeichert.
      starteEditor(parcels, vorhanden, true);
    } else if (antwort === "oeffnen") {
      await oeffneGarten(vorhanden.id); // mit SEINEN Flurstücken, wie aus der Liste
    } else if (antwort === "neu") {
      starteEditor(parcels, neuerGartenFuer(parcels));
    }
    // („Abbrechen“: nichts tun – das Bedienfeld bietet weiter „Garten erfassen“ an.)
    return;
  }

  // d) Neuer Garten.
  starteEditor(parcels, neuerGartenFuer(parcels));
}

// Ein neuer Garten für die gewählten Flurstücke, mit einem Namen, den noch
// kein anderer trägt. Gespeichert wird er erst mit dem ersten Objekt (oder
// mit den ersten Vorschlägen der automatischen Bestandsaufnahme) – sonst
// stünde jedes nur angesehene Grundstück in der Liste.
function neuerGartenFuer(parcels) {
  return neuerGarten(parcels, freierName(vorschlagName(parcels)));
}

// Liegt der Garten mit dieser Kennung gerade auf der Karte (im Editor – auch
// nach „Schließen“ noch)? Dann dort aufräumen wie bei einer neuen Adresse.
// Sonst bliebe sein alter Stand stehen und würde mit der nächsten Änderung
// wieder gespeichert, obwohl der Garten gelöscht oder ersetzt wurde.
// Rückgabe: true, wenn aufgeräumt wurde.
function raeumeKarteAuf(id) {
  const offen = editor.aktuellerGarten();
  if (!offen || offen.id !== id) return false;
  grundstueck.zeigeStart(); // leert auch den Editor
  setzeSuchtext("");
  return true;
}

// „Als Datei sichern“: Der Browser lädt den Garten als kleine Datei herunter.
// Sie ist die Sicherung für den Fall, dass die Browserdaten verloren gehen,
// und der Weg, einen Garten auf ein anderes Gerät mitzunehmen.
function sichereAlsDatei(garten) {
  const inhalt = new Blob([alsDateiText(garten)], { type: "application/json" });
  const adresse = URL.createObjectURL(inhalt);
  const link = document.createElement("a");
  link.href = adresse;
  link.download = dateiName(garten);
  document.body.append(link);
  link.click();
  link.remove();
  // Die Datei erst später wieder freigeben (siehe SICHERUNG_FREIGABE_MS).
  setTimeout(() => URL.revokeObjectURL(adresse), SICHERUNG_FREIGABE_MS);
}

function loescheNachRueckfrage(garten) {
  const sicher = window.confirm(
    `Garten „${garten.name}“ wirklich löschen? Das lässt sich nicht rückgängig machen.`,
  );
  if (!sicher) return;
  loescheGarten(garten.id);
  // Lag genau dieser Garten gerade auf der Karte? Dann auch dort entfernen.
  if (raeumeKarteAuf(garten.id)) showHint(START_HINWEIS);
  aktualisiereGaertenAnzeige();
}

// „Garten aus Datei laden“: gesicherte Datei auswählen, prüfen, übernehmen.
gaertenLaden.addEventListener("click", () => gaertenDatei.click());

gaertenDatei.addEventListener("change", async () => {
  const datei = gaertenDatei.files[0];
  gaertenDatei.value = ""; // dieselbe Datei soll sich erneut wählen lassen
  if (!datei) return;
  brichSucheAb(); // Ihre Treffer verdrängten sonst die Liste und den Hinweis.

  let text;
  try {
    text = await new Response(datei).text();
  } catch (fehler) {
    console.error(fehler);
    showHint("Die Datei lässt sich nicht lesen.", true);
    return;
  }

  const { garten, fehler } = ausDateiText(text);
  if (fehler) {
    showHint(fehler, true);
    return;
  }

  const vorhanden = ladeGarten(garten.id);
  if (
    vorhanden &&
    !window.confirm(
      `Den Garten „${vorhanden.name}“ gibt es hier schon. Durch den Stand aus der Datei ersetzen?`,
    )
  ) {
    return;
  }

  // Jeder Garten trägt einen eigenen Namen – zwei gleich benannte wären in
  // der Liste nicht zu unterscheiden.
  garten.name = freierName(garten.name, garten.id);
  const ausgelassen = garten.verworfen; // Objekte, die nicht lesbar waren

  if (!speichereGarten(garten)) {
    showHint(
      "Der Garten konnte nicht gespeichert werden – der Speicher des Browsers ist voll oder gesperrt.",
      true,
    );
    return;
  }
  // Lag der ersetzte Garten gerade auf der Karte? Dann dort den alten Stand
  // entfernen – er gilt nicht mehr.
  raeumeKarteAuf(garten.id);
  gaertenOffen = true;
  clearResults(); // zeigt die Liste mit dem neuen Garten
  showHint(
    `„${garten.name}“ wurde geladen. Tippe darauf, um weiterzuplanen.` +
      (ausgelassen === 1
        ? " 1 Objekt der Datei war nicht lesbar und wurde ausgelassen."
        : ausgelassen > 1
          ? ` ${ausgelassen} Objekte der Datei waren nicht lesbar und wurden ausgelassen.`
          : ""),
  );
});

// Beim Start: einen liegen gebliebenen Eintrag des Blatts im Verlauf
// abräumen (siehe raeumeAltenPlanEintragAb), Pläne aus der ersten Version
// übernehmen und die Liste zeigen.
raeumeAltenPlanEintragAb();
uebernehmeAltePlaene();
aktualisiereGaertenAnzeige();
// Bei langsamem Netz kann man schon tippen, bevor die App geladen ist. Dann
// zählt der Text jetzt, als wäre er eben getippt – mit dem Knopf „Suchen“ und
// dem passenden Hinweis.
if (suchtext() !== "") suchtextGeaendert();
// Ließ sich ein alter Plan nicht übernehmen (der Speicher des Browsers ist
// voll oder gesperrt), soll ihn niemand für verloren halten.
if (altePlaeneUebrig()) {
  showHint(
    "Ein früherer Plan konnte noch nicht übernommen werden – der Speicher des Browsers ist voll oder gesperrt. Verloren ist er nicht.",
    true,
  );
}
