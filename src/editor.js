// =========================================================================
// Grünriss – Objekt-Editor (Schritt 3a)
// -------------------------------------------------------------------------
// Nach der Grundstücksauswahl erfasst die Nutzer:in hier ihren Garten:
//
//   Flächen (Haus, Terrasse, Rasen, Weg, Beet):
//     - "Frei zeichnen": Ecken nacheinander antippen, dann "Fläche fertig".
//     - "Rechteck": zwei gegenüberliegende Ecken antippen.
//   Bäume: als Kreis (ein Tipp setzt Mittelpunkt mit Standard-Radius).
//
//   Bearbeiten: Objekt antippen -> es erscheinen ziehbare Griffe.
//     - Eckpunkte verschieben (Flächen), Radius/Mittelpunkt ziehen (Bäume),
//       ganzes Objekt am gefüllten Griff verschieben.
//     - "Löschen" (rot) entfernt das Objekt.
//
//   Rest-Rasen: „Restfläche als Rasen“ (und „Automatisch erfassen“) legt
//   einen Rasen an, der den freien Teil des Grundstücks füllt und sich nach
//   jeder Änderung selbst anpasst. Er hat deshalb keine Griffe.
//
//   Flächenbilanz: Oben zeigt eine Karte, wie sich das Grundstück aufteilt
//   (bebaut, befestigt, Wasser, Grün, noch offen) – immer auf aktuellem Stand.
//   Gerechnet wird beides in bilanz.js, angezeigt wird die Bilanz von
//   bilanzkarte.js.
//
// Die Griffe sind native, ziehbare MapLibre-Marker – das funktioniert
// zuverlässig auf Touch (Handy) und Maus.
//
// Alles wird lokal im Browser gespeichert – als Teil des „Gartens“, zu dem
// der Plan gehört (siehe gaerten.js).
// Die spätere automatische Bestandsaufnahme (3b) befüllt dasselbe Modell.
// =========================================================================

import maplibregl from "maplibre-gl";
import polygonClipping from "polygon-clipping";
import proj4 from "proj4";
import { erfasseGebaeude } from "./bestand.js";
import { speichereGarten } from "./gaerten.js";
// Objekt-Typen (Name, Art, Farben) und ihre Stapelfolge („rang“).
import { TYPEN, rangVon } from "./typen.js";
// Rest-Rasen: freie Fläche berechnen, nachführen, ältere Gärten umstellen.
import {
  freieFlaeche,
  istRestRasen,
  mitAktuellemRestRasen,
  mitEinemRestRasen,
} from "./bilanz.js";
// Die Karte mit der Flächenbilanz (oben, solange der Editor offen ist).
import { initBilanzKarte } from "./bilanzkarte.js";

const BAUM_RADIUS = 3; // Standard-Radius eines neuen Baums in Metern

// So lange nach dem Öffnen des Editors zählen Klicks noch nicht
// (Millisekunden). Wer einen Garten mit einem Doppelklick oder Doppeltipp
// öffnet, träfe mit dem zweiten Klick sonst schon die Karte oder einen Knopf
// der Werkzeugleiste, die inzwischen an derselben Stelle erschienen ist –
// und die Karte würde obendrein hineinzoomen.
const START_SPERRE_MS = 400;

// IDs der Karten-Quellen/-Ebenen.
const SRC_OBJ = "ed-objekte";
const SRC_SEL = "ed-auswahl";
const SRC_PROG = "ed-fortschritt";
const LAYER_FILL = "ed-fill";

// -------------------------------------------------------------------------
// Messen wie das Kataster
// -------------------------------------------------------------------------
// Längen und Flächen der Objekte werden in UTM-Koordinaten gemessen
// (EPSG:25832, Meter) – genauso wie die Maße des Grundstücks (grundstueck.js).
// So passen die Seitenlängen und Flächen der Objekte zu denen des Grundstücks
// und zu den Zahlen der Flächenbilanz. (Eine einfache Umrechnung „Grad mal
// fester Faktor“ läge bei Längen um bis zu 0,3 % daneben – bei einer 35 m
// langen Seite sind das 10 cm, bei einem großen Rasen gut 1 m².)
proj4.defs(
  "EPSG:25832",
  "+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs",
);
// Punkt [lng,lat] -> UTM32 [ostwert, nordwert] in Metern.
const nachUtm = (p) => proj4("EPSG:4326", "EPSG:25832", [p[0], p[1]]);
// UTM32 [ostwert, nordwert] -> Punkt [lng,lat].
const vonUtm = (p) => proj4("EPSG:25832", "EPSG:4326", [p[0], p[1]]);

// -------------------------------------------------------------------------
// Kleine Geometrie-Helfer
// -------------------------------------------------------------------------

// Abstand zweier Punkte [lng,lat] in Metern.
function abstandMeter(a, b) {
  const [e1, n1] = nachUtm(a);
  const [e2, n2] = nachUtm(b);
  return Math.hypot(e2 - e1, n2 - n1);
}

// Kreis (Mittelpunkt + Radius in Metern) als Vieleck-Ring [lng,lat] annähern.
function kreisRing(center, radiusMeter, ecken = 48) {
  const [e, n] = nachUtm(center);
  const ring = [];
  for (let i = 0; i < ecken; i++) {
    const winkel = (2 * Math.PI * i) / ecken;
    ring.push(
      vonUtm([
        e + radiusMeter * Math.cos(winkel),
        n + radiusMeter * Math.sin(winkel),
      ]),
    );
  }
  ring.push([ring[0][0], ring[0][1]]); // Ring schließen: letzter Punkt = erster
  return ring;
}

// Punkt „radius Meter östlich“ des Mittelpunkts (Position des Radius-Griffs).
function radiusPunkt(center, radiusMeter) {
  const [e, n] = nachUtm(center);
  return vonUtm([e + radiusMeter, n]);
}

// Mittelpunkt (Schwerpunkt) eines geschlossenen Rings.
function ringMitte(ring) {
  let lng = 0,
    lat = 0;
  const n = ring.length - 1; // letzter Punkt = erster
  for (let i = 0; i < n; i++) {
    lng += ring[i][0];
    lat += ring[i][1];
  }
  return [lng / n, lat / n];
}

// Fläche eines Rings in m² (in UTM-Meter umrechnen, dann Gauß'sche
// Trapezformel). Gerechnet wird vom ersten Punkt des Rings aus: Mit den
// großen UTM-Zahlen selbst gingen bei kleinen Flächen die letzten Stellen
// verloren.
function ringFlaeche(ring) {
  if (ring.length < 4) return 0;
  const punkte = ring.map(nachUtm);
  const [e0, n0] = punkte[0];
  let doppelt = 0; // doppelte Fläche
  for (let i = 0; i < punkte.length - 1; i++) {
    doppelt +=
      (punkte[i][0] - e0) * (punkte[i + 1][1] - n0) -
      (punkte[i + 1][0] - e0) * (punkte[i][1] - n0);
  }
  return Math.abs(doppelt) / 2;
}

// Fläche einer Polygon-Koordinatenliste (Außenring minus Löcher).
function polygonFlaeche(ringe) {
  if (!ringe.length) return 0;
  let a = ringFlaeche(ringe[0]);
  for (let i = 1; i < ringe.length; i++) a -= ringFlaeche(ringe[i]);
  return Math.max(0, a);
}

// Fläche eines Objekts in m² – egal ob Kreis (Baum), einfache Fläche oder
// zusammengesetzte Fläche (Rest-Rasen).
function objektFlaeche(o) {
  if (o.art === "kreis") return Math.PI * o.radius * o.radius;
  const polys = o.multi ? o.multi : [[o.coords]];
  return polys.reduce((summe, p) => summe + polygonFlaeche(p), 0);
}

// Zahlen hübsch auf Deutsch.
const fMeter = (w) =>
  w.toLocaleString("de-DE", { maximumFractionDigits: 1 }) + " m";
const fQm = (w) => Math.round(w).toLocaleString("de-DE") + " m²";

// -------------------------------------------------------------------------
// Hauptfunktion: richtet den Editor ein.
// Rückgabe: { starten, leeren, schliessen, aktuellerGarten }.
// „optionen.beimSchliessen“ wird aufgerufen, wenn der Editor geschlossen wird.
// -------------------------------------------------------------------------
export function initEditor(map, optionen = {}) {
  // HTML-Elemente
  const toolbar = document.getElementById("ed-toolbar");
  const chipBox = document.getElementById("ed-chips");
  const formBox = document.getElementById("ed-form");
  const btnFormFrei = document.getElementById("ed-form-frei");
  const btnFormRechteck = document.getElementById("ed-form-rechteck");
  const hint = document.getElementById("ed-hint");
  const btnUndo = document.getElementById("ed-undo");
  const btnFinish = document.getElementById("ed-finish");
  const btnConfirm = document.getElementById("ed-confirm");
  const btnDelete = document.getElementById("ed-delete");
  const btnCancel = document.getElementById("ed-cancel");
  const btnClose = document.getElementById("ed-close");
  const btnRest = document.getElementById("ed-rest");
  const btnAuto = document.getElementById("ed-auto");
  const warnung = document.getElementById("ed-warnung");
  const suchleiste = document.querySelector(".search");
  const gpPanel = document.getElementById("gp-panel");

  // Die Karte mit der Flächenbilanz (oben; nur zu sehen, solange der Editor
  // offen ist).
  const bilanzKarte = initBilanzKarte();

  // Zustand
  let aktiv = false; // Editor offen?
  let modus = "neutral"; // "neutral"|"frei"|"rechteck"|"baum"|"bearbeiten"
  let aktiverTyp = null; // gewählter Typ beim Zeichnen
  let formModus = "frei"; // "frei"|"rechteck" (für Flächen)
  let punkte = []; // Ecken der gerade gezeichneten Fläche
  let objekte = []; // alle erfassten Objekte
  let selektiertId = null; // gerade ausgewähltes Objekt
  let griffe = []; // ziehbare Marker des ausgewählten Objekts
  let garten = null; // der gerade geöffnete Garten (Aufbau siehe gaerten.js)
  let speicherFehler = false; // konnte dieser Garten zuletzt nicht gespeichert werden?
  let sperreBis = -Infinity; // bis zu diesem Zeitpunkt zählen Klicks noch nicht
  let sperreTimer = null; // schaltet danach den Doppelklick-Zoom wieder ein
  let sperreNr = 0; // laufende Nummer der Start-Sperre (ältere gelten nicht mehr)
  let chipEls = [];
  let parcelGeom = null; // Grundstücksfläche (für Rest-Rasen und Flächenbilanz)
  let parcelsData = []; // die gewählten Flurstücke (für die Auto-Erfassung)
  let massMarker = []; // Beschriftungen (Seitenlängen, Flächen)

  // -----------------------------------------------------------------------
  // Werkzeugleiste: Chips je Typ erzeugen.
  // -----------------------------------------------------------------------
  Object.entries(TYPEN).forEach(([schluessel, typ]) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip";
    chip.dataset.typ = schluessel;
    chip.innerHTML =
      `<span class="chip__farbe" style="background:${typ.farbe}"></span>` +
      typ.name;
    chip.addEventListener("click", () => waehleTyp(schluessel));
    chipBox.append(chip);
    chipEls.push(chip);
  });

  // Am Handy passen nicht alle Typen nebeneinander; die Reihe ist dann
  // wischbar. Ein kleiner Pfeil am Rand (siehe style.css) zeigt an, auf
  // welcher Seite noch weitere Typen liegen.
  function aktualisiereChipRand() {
    const rechtsUebrig =
      chipBox.scrollWidth - chipBox.clientWidth - chipBox.scrollLeft;
    chipBox.classList.toggle("hat-mehr-links", chipBox.scrollLeft > 4);
    chipBox.classList.toggle("hat-mehr-rechts", rechtsUebrig > 4);
  }

  // Den gewählten Chip in die Mitte der (am Handy wischbaren) Reihe holen –
  // so bleibt er sichtbar, und auch seine Nachbarn kommen ins Bild.
  function zentriereAktivenChip() {
    const chip = chipEls.find((c) => c.dataset.typ === aktiverTyp);
    if (!chip) return;
    const mitte = chip.offsetLeft - chipBox.offsetLeft + chip.offsetWidth / 2;
    chipBox.scrollTo({ left: mitte - chipBox.clientWidth / 2, behavior: "smooth" });
  }

  chipBox.addEventListener("scroll", aktualisiereChipRand, { passive: true });

  // Ein Tipp auf einen der Rand-Pfeile blättert die Reihe weiter. Der Pfeil
  // ist nur gemalt und kann selbst keine Tipps annehmen; deshalb prüfen wir
  // hier, ob der Tipp im Pfeilbereich am linken oder rechten Rand liegt, und
  // fangen ihn ab, bevor er den (verdeckten) Chip darunter wählen würde.
  const PFEIL_BREITE = 40; // Pixel, wie in style.css
  chipBox.addEventListener(
    "click",
    (e) => {
      // Nur echte Tipps und Mausklicks haben eine Position. Eine Auswahl per
      // Tastatur (Enter/Leertaste auf einem Chip) lassen wir immer durch.
      if (e.detail === 0) return;
      const rand = chipBox.getBoundingClientRect();
      const links =
        chipBox.classList.contains("hat-mehr-links") &&
        e.clientX < rand.left + PFEIL_BREITE;
      const rechts =
        chipBox.classList.contains("hat-mehr-rechts") &&
        e.clientX > rand.right - PFEIL_BREITE;
      if (!links && !rechts) return;
      e.stopPropagation(); // der Chip unter dem Pfeil bekommt den Tipp nicht
      chipBox.scrollBy({
        left: (rechts ? 0.7 : -0.7) * chipBox.clientWidth,
        behavior: "smooth",
      });
    },
    true, // „true“: diese Prüfung kommt vor den Chips an die Reihe
  );

  // Fenstergröße geändert oder Handy gedreht: Pfeile und Position nachführen.
  window.addEventListener("resize", () => {
    aktualisiereChipRand();
    zentriereAktivenChip();
  });

  // -----------------------------------------------------------------------
  // Karten-Ebenen einmalig anlegen.
  // -----------------------------------------------------------------------
  function ebenenSicherstellen() {
    if (map.getSource(SRC_OBJ)) return;

    const leer = { type: "FeatureCollection", features: [] };
    map.addSource(SRC_OBJ, { type: "geojson", data: leer });
    map.addSource(SRC_SEL, { type: "geojson", data: leer });
    map.addSource(SRC_PROG, { type: "geojson", data: leer });

    // Farb-Zuordnung je Typ (alle Objekte sind Vielecke).
    const fuellFarbe = ["match", ["get", "typ"]];
    const randFarbe = ["match", ["get", "typ"]];
    Object.entries(TYPEN).forEach(([k, t]) => {
      fuellFarbe.push(k, t.farbe);
      randFarbe.push(k, t.rand);
    });
    fuellFarbe.push("#cccccc");
    randFarbe.push("#999999");

    map.addLayer({
      id: LAYER_FILL,
      type: "fill",
      source: SRC_OBJ,
      paint: { "fill-color": fuellFarbe, "fill-opacity": 0.5 },
    });
    map.addLayer({
      id: "ed-linie",
      type: "line",
      source: SRC_OBJ,
      paint: { "line-color": randFarbe, "line-width": 2 },
    });

    // Hervorhebung des ausgewählten Objekts.
    map.addLayer({
      id: "ed-sel-linie",
      type: "line",
      source: SRC_SEL,
      paint: { "line-color": "#16a34a", "line-width": 4 },
    });

    // Gerade gezeichnete Fläche.
    map.addLayer({
      id: "ed-prog-linie",
      type: "line",
      source: SRC_PROG,
      filter: ["==", ["geometry-type"], "LineString"],
      paint: { "line-color": "#16a34a", "line-width": 2, "line-dasharray": [2, 1] },
    });
    map.addLayer({
      id: "ed-prog-punkte",
      type: "circle",
      source: SRC_PROG,
      filter: ["==", ["geometry-type"], "Point"],
      paint: {
        "circle-radius": 5,
        "circle-color": "#16a34a",
        "circle-stroke-color": "#ffffff",
        "circle-stroke-width": 2,
      },
    });
  }

  // Ein Objekt -> GeoJSON-Feature (immer ein Vieleck).
  function alsFeature(o) {
    let geometry;
    if (o.art === "kreis") {
      geometry = { type: "Polygon", coordinates: [kreisRing(o.center, o.radius)] };
    } else if (o.multi) {
      // Zusammengesetzte Fläche (z. B. die Rasen-Restfläche).
      geometry = { type: "MultiPolygon", coordinates: o.multi };
    } else {
      geometry = { type: "Polygon", coordinates: [o.coords] };
    }
    return { type: "Feature", properties: { id: o.id, typ: o.typ }, geometry };
  }

  function zeichneObjekte() {
    ebenenSicherstellen();
    // In Stapelfolge zeichnen (siehe „rang“ in TYPEN): Was später in der
    // Liste steht, liegt auf der Karte oben. Bei gleichem Rang bleibt die
    // Reihenfolge des Anlegens erhalten.
    const gestapelt = [...objekte].sort((a, b) => rangVon(a) - rangVon(b));
    map.getSource(SRC_OBJ).setData({
      type: "FeatureCollection",
      features: gestapelt.map(alsFeature),
    });
    // Auswahl-Hervorhebung mitführen.
    const sel = objekte.find((o) => o.id === selektiertId);
    map.getSource(SRC_SEL).setData(
      sel
        ? { type: "FeatureCollection", features: [alsFeature(sel)] }
        : { type: "FeatureCollection", features: [] },
    );
  }

  function zeichneFortschritt() {
    ebenenSicherstellen();
    const features = [];
    if (punkte.length >= 2) {
      features.push({
        type: "Feature",
        geometry: { type: "LineString", coordinates: punkte },
      });
    }
    punkte.forEach((p) =>
      features.push({ type: "Feature", geometry: { type: "Point", coordinates: p } }),
    );
    map.getSource(SRC_PROG).setData({ type: "FeatureCollection", features });
  }

  // -----------------------------------------------------------------------
  // Speichern / Laden
  // -----------------------------------------------------------------------
  // Die Objekte gehören zum geöffneten Garten und werden mit ihm gespeichert.
  //
  // fuehreNach() ist DIE zentrale Stelle für alles, was nach einer Änderung
  // am Plan mitziehen muss. Jede Änderung endet hier (über speichere()), und
  // einmal läuft sie beim Öffnen des Editors – dann ohne zu speichern: Das
  // bloße Öffnen eines Gartens schreibt nichts.
  //   1. Der Rest-Rasen bekommt seine neue Form (Grundstück minus alle
  //      anderen Flächen). Ist nichts mehr frei, fällt er weg; scheitert das
  //      Rechnen, bleibt er, wie er war (siehe bilanz.js).
  //   2. Der Plan wird gespeichert.
  //   3. Die Flächenbilanz oben wird neu gerechnet und angezeigt.
  function fuehreNach(mitSpeichern) {
    objekte = mitAktuellemRestRasen(objekte, parcelGeom);
    if (garten) {
      garten.objekte = objekte;
      if (mitSpeichern) {
        // Klappt das Speichern nicht (Speicher des Browsers voll oder
        // gesperrt), muss man das sehen – sonst wäre die Arbeit beim nächsten
        // Öffnen unbemerkt verloren. Die Warnung bleibt, bis es wieder klappt
        // – auch wenn der Editor zwischendurch geschlossen und wieder
        // geöffnet wird.
        speicherFehler = !speichereGarten(garten);
        warnung.hidden = !speicherFehler;
      }
    }
    // (Erst nach dem Speichern: Beim allerersten Speichern kann der Garten
    // noch einen anderen Namen bekommen, falls seiner inzwischen vergeben ist.)
    bilanzKarte.fuelle({
      name: garten ? garten.name : "",
      flurstuecke: parcelsData,
      grundstueck: parcelGeom,
      objekte,
    });
  }

  // Nach jeder Änderung am Plan aufzurufen.
  function speichere() {
    fuehreNach(true);
  }
  // (Geprüft und bereinigt wurden die Objekte schon beim Lesen des Gartens.)
  function lade() {
    objekte = garten ? garten.objekte : [];
  }

  const neueId = () =>
    Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);

  // Fällt dieser Klick oder Tipp noch in die Start-Sperre (START_SPERRE_MS)?
  // Es zählt der Zeitpunkt, zu dem getippt wurde – nicht der, zu dem der
  // Browser den Tipp abarbeitet: Solange die Karte den eben geöffneten Garten
  // zeichnet, kommt ein Tipp leicht eine halbe Sekunde verspätet hier an.
  // (Sehr alte Browser zählen den Zeitstempel anders; dann gilt „jetzt“.)
  function inStartSperre(ereignis) {
    const jetzt = performance.now();
    const getippt =
      ereignis && ereignis.timeStamp > 0
        ? Math.min(ereignis.timeStamp, jetzt)
        : jetzt;
    return getippt < sperreBis;
  }

  // Nach dem Ziehen: speichern, neu zeichnen (der Rest-Rasen hat sich dabei
  // angepasst) UND Bemaßung neu setzen.
  function gespeichertMass() {
    speichere();
    zeichneObjekte();
    aktualisiereMasse();
  }

  // -----------------------------------------------------------------------
  // Bemaßung: Flächen (m²) je Objekt, Seitenlängen für das gewählte Objekt,
  // bei Bäumen der Durchmesser. Als nicht klickbare HTML-Etiketten.
  // -----------------------------------------------------------------------
  function massWeg() {
    massMarker.forEach((m) => m.remove());
    massMarker = [];
  }
  function massEtikett(lngLat, text, klasse) {
    const el = document.createElement("div");
    el.className = "masslabel " + (klasse || "");
    el.textContent = text;
    massMarker.push(
      new maplibregl.Marker({ element: el }).setLngLat(lngLat).addTo(map),
    );
  }
  function aktualisiereMasse() {
    massWeg();
    objekte.forEach((o) => {
      if (o.art === "kreis") {
        massEtikett(o.center, "⌀ " + fMeter(o.radius * 2), "masslabel--wert");
        return;
      }
      const polys = o.multi ? o.multi : [[o.coords]];

      // Flächen-Etikett in der Mitte des größten Teilstücks.
      let flaeche = 0;
      let groesster = polys[0][0];
      let bestA = -1;
      polys.forEach((p) => {
        flaeche += polygonFlaeche(p);
        const a = ringFlaeche(p[0]);
        if (a > bestA) {
          bestA = a;
          groesster = p[0];
        }
      });
      massEtikett(ringMitte(groesster), fQm(flaeche), "masslabel--wert");

      // Seitenlängen nur für das ausgewählte Objekt (sonst zu unruhig).
      if (o.id === selektiertId) {
        polys.forEach((p) => {
          const ring = p[0];
          for (let i = 0; i < ring.length - 1; i++) {
            const mitte = [
              (ring[i][0] + ring[i + 1][0]) / 2,
              (ring[i][1] + ring[i + 1][1]) / 2,
            ];
            massEtikett(mitte, fMeter(abstandMeter(ring[i], ring[i + 1])), "");
          }
        });
      }
    });
  }

  // -----------------------------------------------------------------------
  // Bearbeitungs-Griffe (ziehbare Marker) anlegen/entfernen
  // -----------------------------------------------------------------------
  function griffeWeg() {
    griffe.forEach((g) => g.remove());
    griffe = [];
  }

  // Einen ziehbaren Marker erzeugen.
  function griff(lngLat, klasse) {
    const el = document.createElement("div");
    el.className = "ed-griff " + (klasse || "");
    return new maplibregl.Marker({ element: el, draggable: true })
      .setLngLat(lngLat)
      .addTo(map);
  }

  function griffeZeigen(obj) {
    griffeWeg();
    if (!obj) return;

    if (obj.art === "kreis") {
      // Mittelpunkt-Griff (verschiebt den ganzen Baum).
      const mitte = griff(obj.center, "ed-griff--move");
      // Radius-Griff (verändert die Größe).
      const rand = griff(radiusPunkt(obj.center, obj.radius), "ed-griff--radius");

      mitte.on("drag", () => {
        obj.center = mitte.getLngLat().toArray();
        rand.setLngLat(radiusPunkt(obj.center, obj.radius));
        zeichneObjekte();
      });
      mitte.on("dragend", gespeichertMass);

      rand.on("drag", () => {
        obj.radius = Math.max(0.5, abstandMeter(obj.center, rand.getLngLat().toArray()));
        zeichneObjekte();
      });
      rand.on("dragend", gespeichertMass);

      griffe.push(mitte, rand);
      return;
    }

    // Der Rest-Rasen formt sich selbst (siehe fuehreNach) – von Hand lässt er
    // sich nicht verändern, nur auswählen und löschen. Dasselbe gilt für jede
    // andere zusammengesetzte Fläche.
    if (istRestRasen(obj) || obj.multi) return;

    // Fläche: ein Griff je Eckpunkt + ein Verschiebe-Griff in der Mitte.
    const ring = obj.coords;
    const n = ring.length - 1; // letzter Punkt = erster

    for (let i = 0; i < n; i++) {
      const g = griff(ring[i]);
      g.on("drag", () => {
        const p = g.getLngLat().toArray();
        ring[i] = p;
        if (i === 0) ring[n] = p; // Ring geschlossen halten
        zeichneObjekte();
      });
      g.on("dragend", gespeichertMass);
      griffe.push(g);
    }

    // Verschiebe-Griff: bewegt alle Eckpunkte gemeinsam.
    const move = griff(ringMitte(ring), "ed-griff--move");
    let startRef, startRing;
    move.on("dragstart", () => {
      startRef = move.getLngLat().toArray();
      startRing = ring.map((p) => [...p]); // Kopie der Ausgangslage
    });
    move.on("drag", () => {
      const jetzt = move.getLngLat().toArray();
      const dLng = jetzt[0] - startRef[0];
      const dLat = jetzt[1] - startRef[1];
      for (let i = 0; i < ring.length; i++) {
        ring[i] = [startRing[i][0] + dLng, startRing[i][1] + dLat];
      }
      // Eckpunkt-Griffe mitziehen.
      for (let i = 0; i < n; i++) griffe[i].setLngLat(ring[i]);
      zeichneObjekte();
    });
    move.on("dragend", gespeichertMass);
    griffe.push(move);
  }

  // -----------------------------------------------------------------------
  // Auswahl eines Objekts (zum Bearbeiten/Löschen)
  // -----------------------------------------------------------------------
  function selektiere(id) {
    selektiertId = id || null;
    const obj = objekte.find((o) => o.id === selektiertId);
    if (obj) {
      modus = "bearbeiten";
      aktiverTyp = null;
      chipEls.forEach((c) => c.classList.remove("is-active"));
      griffeZeigen(obj);
    } else {
      modus = "neutral";
      griffeWeg();
    }
    zeichneObjekte();
    aktualisiereMasse();
    aktualisiere();
  }

  // -----------------------------------------------------------------------
  // Einen Objekt-Typ wählen (oder durch erneutes Tippen abwählen)
  // -----------------------------------------------------------------------
  function waehleTyp(schluessel) {
    griffeWeg();
    selektiertId = null;
    punkte = [];
    zeichneFortschritt();
    zeichneObjekte();

    aktiverTyp = aktiverTyp === schluessel ? null : schluessel;
    chipEls.forEach((c) =>
      c.classList.toggle("is-active", c.dataset.typ === aktiverTyp),
    );

    zentriereAktivenChip();

    if (!aktiverTyp) {
      modus = "neutral";
    } else if (TYPEN[aktiverTyp].art === "kreis") {
      modus = "baum";
    } else {
      modus = formModus; // "frei" oder "rechteck"
    }
    aktualisiere();
  }

  // -----------------------------------------------------------------------
  // Knöpfe und Hinweistext an den Modus anpassen
  // -----------------------------------------------------------------------
  function aktualisiere() {
    const istFlaeche = aktiverTyp && TYPEN[aktiverTyp].art === "flaeche";

    btnUndo.hidden = !(modus === "frei" && punkte.length > 0);
    btnFinish.hidden = !(modus === "frei" && punkte.length >= 3);
    btnCancel.hidden = !(modus === "frei" || modus === "rechteck" || modus === "baum");
    btnConfirm.hidden = modus !== "bearbeiten";
    btnDelete.hidden = modus !== "bearbeiten";
    // „Restfläche als Rasen“ nur bei Rasen – und nur, solange der Garten
    // noch keinen Rest-Rasen hat (es gibt höchstens einen).
    btnRest.hidden = !(aktiverTyp === "rasen" && !objekte.some(istRestRasen));
    // „Automatisch erfassen“ nur am Anfang (leerer Plan, kein Werkzeug aktiv).
    btnAuto.hidden = !(modus === "neutral" && objekte.length === 0);
    formBox.hidden = !istFlaeche;

    btnFormFrei.classList.toggle("is-active", formModus === "frei");
    btnFormRechteck.classList.toggle("is-active", formModus === "rechteck");

    if (modus === "neutral") {
      hint.textContent =
        "Wähle oben ein Objekt zum Zeichnen – oder tippe ein vorhandenes an, um es zu bearbeiten.";
    } else if (modus === "frei") {
      hint.textContent =
        punkte.length === 0
          ? `„${TYPEN[aktiverTyp].name}“: Ecken nacheinander antippen.`
          : `${punkte.length} Punkt(e) – weiter tippen oder „Fläche fertig“.`;
    } else if (modus === "rechteck") {
      hint.textContent =
        punkte.length === 0
          ? `„${TYPEN[aktiverTyp].name}“: erste Ecke antippen.`
          : "Gegenüberliegende Ecke antippen.";
    } else if (modus === "baum") {
      hint.textContent = "Tippe auf die Karte, um einen Baum zu setzen.";
    } else if (modus === "bearbeiten") {
      const gewaehlt = objekte.find((o) => o.id === selektiertId);
      hint.textContent =
        gewaehlt && istRestRasen(gewaehlt)
          ? "Dieser Rasen füllt die freie Fläche von selbst – er passt sich an, sobald du etwas einzeichnest oder änderst."
          : "Griffe ziehen zum Anpassen. „Fertig“ schließt die Bearbeitung ab.";
    }
  }

  // -----------------------------------------------------------------------
  // Ein neues Objekt anlegen und gleich zum Bearbeiten auswählen.
  // -----------------------------------------------------------------------
  function neuesObjekt(obj) {
    objekte.push(obj);
    speichere();
    punkte = [];
    zeichneFortschritt();
    selektiere(obj.id); // direkt anpassbar
  }

  // Ein neuer Rest-Rasen mit dieser Form (zusammengesetzte Fläche). Die
  // Kennzeichnung „rest“ sorgt dafür, dass er sich nach jeder Änderung selbst
  // anpasst (siehe fuehreNach).
  function neuerRestRasen(form) {
    return { id: neueId(), typ: "rasen", art: "flaeche", rest: true, multi: form };
  }

  // -----------------------------------------------------------------------
  // Klick auf die Karte
  // -----------------------------------------------------------------------
  map.on("click", (e) => {
    if (!aktiv) return;
    // Gerade erst geöffnet? Dann ist das der zweite Klick eines Doppelklicks.
    if (inStartSperre(e.originalEvent)) return;

    // Ein Tipp auf einen Griff (ohne zu ziehen) gilt dem Griff, nicht der
    // Karte – sonst würde er die Auswahl aufheben oder ein anderes Objekt wählen.
    const ziel = e.originalEvent && e.originalEvent.target;
    if (ziel && ziel.closest && ziel.closest(".ed-griff")) return;

    const p = [e.lngLat.lng, e.lngLat.lat];

    if (modus === "frei") {
      punkte.push(p);
      zeichneFortschritt();
      aktualisiere();
    } else if (modus === "rechteck") {
      punkte.push(p);
      if (punkte.length === 2) {
        const [a, c] = punkte;
        const ring = [
          [a[0], a[1]],
          [c[0], a[1]],
          [c[0], c[1]],
          [a[0], c[1]],
          [a[0], a[1]],
        ];
        neuesObjekt({ id: neueId(), typ: aktiverTyp, art: "flaeche", coords: ring });
      } else {
        zeichneFortschritt();
        aktualisiere();
      }
    } else if (modus === "baum") {
      neuesObjekt({
        id: neueId(),
        typ: aktiverTyp,
        art: "kreis",
        center: p,
        radius: BAUM_RADIUS,
      });
    } else {
      // neutral oder bearbeiten: vorhandenes Objekt antippen/auswählen.
      const treffer = map.queryRenderedFeatures(e.point, { layers: [LAYER_FILL] });
      selektiere(kleinsterTreffer(treffer));
    }
  });

  // Liegen unter dem Tipp mehrere Objekte übereinander, gilt das kleinste:
  // Ein Baum oder Beet auf dem Rasen bleibt so immer auswählbar – den großen
  // Rasen erreicht man an jeder freien Stelle. Rückgabe: id oder null.
  function kleinsterTreffer(treffer) {
    let besteId = null;
    let besteFlaeche = Infinity;
    treffer.forEach((t) => {
      const o = objekte.find((x) => x.id === t.properties.id);
      if (!o) return;
      const flaeche = objektFlaeche(o);
      if (flaeche < besteFlaeche) {
        besteFlaeche = flaeche;
        besteId = o.id;
      }
    });
    return besteId;
  }

  // -----------------------------------------------------------------------
  // Knöpfe
  // -----------------------------------------------------------------------
  btnFormFrei.addEventListener("click", () => {
    formModus = "frei";
    if (aktiverTyp && TYPEN[aktiverTyp].art === "flaeche") {
      punkte = [];
      zeichneFortschritt();
      modus = "frei";
    }
    aktualisiere();
  });
  btnFormRechteck.addEventListener("click", () => {
    formModus = "rechteck";
    if (aktiverTyp && TYPEN[aktiverTyp].art === "flaeche") {
      punkte = [];
      zeichneFortschritt();
      modus = "rechteck";
    }
    aktualisiere();
  });

  btnUndo.addEventListener("click", () => {
    punkte.pop();
    zeichneFortschritt();
    aktualisiere();
  });

  btnFinish.addEventListener("click", () => {
    if (punkte.length >= 3) {
      neuesObjekt({
        id: neueId(),
        typ: aktiverTyp,
        art: "flaeche",
        coords: [...punkte, punkte[0]],
      });
    }
  });

  btnConfirm.addEventListener("click", () => selektiere(null)); // Bearbeitung fertig

  btnDelete.addEventListener("click", () => {
    if (!selektiertId) return;
    objekte = objekte.filter((o) => o.id !== selektiertId);
    speichere();
    selektiere(null);
  });

  btnCancel.addEventListener("click", () => {
    // Laufende Zeichnung verwerfen, zurück in den neutralen Modus.
    punkte = [];
    zeichneFortschritt();
    aktiverTyp = null;
    chipEls.forEach((c) => c.classList.remove("is-active"));
    modus = "neutral";
    aktualisiere();
  });

  // „Restfläche als Rasen“: legt den Rest-Rasen an – Grundstücksfläche minus
  // alle anderen Flächen (Bäume bleiben außen vor: Rasen darf unter ihnen
  // liegen). Von da an passt er sich selbst an.
  btnRest.addEventListener("click", () => {
    const frei = freieFlaeche(parcelGeom, objekte);
    if (frei === null) {
      hint.textContent = "Die freie Fläche lässt sich gerade nicht berechnen.";
      return;
    }
    if (frei.length === 0) {
      hint.textContent = "Es ist keine freie Fläche mehr übrig.";
      return;
    }
    neuesObjekt(neuerRestRasen(frei));
  });

  // „Automatisch erfassen“: amtliche Gebäude als Haus eintragen und den Rest
  // als Rasen ergänzen (zuverlässige Daten als Startpunkt; alles editierbar).
  btnAuto.addEventListener("click", async () => {
    hint.textContent = "Erfasse amtliche Gebäude …";
    btnAuto.disabled = true;
    const gartenBeimStart = garten; // für welchen Garten wird hier gefragt?
    try {
      const haeuser = await erfasseGebaeude(parcelsData);
      // Wurde der Editor inzwischen geschlossen oder ein anderer Garten
      // geöffnet? Dann gehört die verspätete Antwort nicht mehr hierher –
      // sonst lägen die Gebäude plötzlich auf einer aufgeräumten Karte.
      if (!aktiv || garten !== gartenBeimStart) return;
      haeuser.forEach((ring) => {
        const r = [...ring];
        const a = r[0];
        const z = r[r.length - 1];
        if (a[0] !== z[0] || a[1] !== z[1]) r.push(a); // Ring schließen
        objekte.push({ id: neueId(), typ: "haus", art: "flaeche", coords: r });
      });
      // Nach den Gebäuden: der Rest-Rasen drumherum (wenn etwas frei bleibt).
      // Es gibt höchstens einen: Wurde er angelegt, während die Antwort des
      // Katasters noch unterwegs war, kommt kein zweiter dazu – der
      // vorhandene passt sich beim Speichern gleich an die Gebäude an.
      if (!objekte.some(istRestRasen)) {
        const frei = freieFlaeche(parcelGeom, objekte);
        if (frei && frei.length) objekte.push(neuerRestRasen(frei));
      }

      speichere();
      selektiere(null); // neu zeichnen + Bemaßung
      hint.textContent =
        (haeuser.length === 0
          ? "Keine Gebäude gefunden"
          : haeuser.length === 1
            ? "1 Gebäude erkannt"
            : haeuser.length + " Gebäude erkannt") +
        "; Restfläche als Rasen ergänzt. Jetzt anpassen oder Terrasse/Bäume ergänzen.";
    } catch (e) {
      console.error(e);
      // Auch die Fehlermeldung gehört nur zu dem Garten, für den gefragt wurde.
      if (!aktiv || garten !== gartenBeimStart) return;
      hint.textContent = "Automatische Erfassung nicht möglich (Dienst nicht erreichbar).";
    } finally {
      btnAuto.disabled = false;
    }
  });

  btnClose.addEventListener("click", () => beenden());

  // Kurz nach dem Öffnen zählen auch Klicks auf die Werkzeugleiste noch nicht
  // (siehe START_SPERRE_MS). Wir fangen sie ab, bevor sie einen Knopf
  // erreichen. Die Bedienung per Tastatur bleibt davon unberührt: Dort hat
  // das Klick-Ereignis die Zählung 0.
  toolbar.addEventListener(
    "click",
    (e) => {
      if (e.detail > 0 && inStartSperre(e)) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true,
  );

  // -----------------------------------------------------------------------
  // Editor schließen (alles bleibt gespeichert und sichtbar).
  // -----------------------------------------------------------------------
  function beenden() {
    aktiv = false;
    // Die Start-Sperre ist damit erledigt; der Doppelklick-Zoom gilt wieder.
    sperreNr++;
    clearTimeout(sperreTimer);
    sperreBis = -Infinity;
    map.doubleClickZoom.enable();
    modus = "neutral";
    aktiverTyp = null;
    punkte = [];
    selektiertId = null;
    griffeWeg();
    zeichneFortschritt();
    zeichneObjekte();
    aktualisiereMasse(); // Flächen-Etiketten bleiben sichtbar
    chipEls.forEach((c) => c.classList.remove("is-active"));
    toolbar.hidden = true;
    bilanzKarte.verberge(); // die Flächenbilanz gehört zum offenen Editor
    if (suchleiste) suchleiste.hidden = false;
    if (gpPanel) gpPanel.hidden = false;
    if (optionen.beimSchliessen) optionen.beimSchliessen();
  }

  // -----------------------------------------------------------------------
  // Nach außen
  // -----------------------------------------------------------------------
  return {
    // Öffnet den Editor für einen Garten. „parcels“ sind seine Flurstücke
    // (mit Umriss), „geoeffneterGarten“ der Garten aus gaerten.js – seine
    // Objekte werden angezeigt, jede Änderung wird in ihm gespeichert.
    starten(parcels, geoeffneterGarten) {
      // Ein anderer Garten als bisher? Dann gilt eine frühere Speicher-Warnung
      // nicht mehr. (Derselbe Garten – nach „Schließen“ erneut geöffnet –
      // behält sie: Er ist ja immer noch nicht gespeichert.)
      if (geoeffneterGarten !== garten) speicherFehler = false;
      garten = geoeffneterGarten;
      parcelsData = parcels || []; // für die automatische Gebäude-Erfassung

      // Grundstücksfläche (Vereinigung aller gewählten Flurstücke) merken –
      // Grundlage für den Rest-Rasen und die Flächenbilanz.
      try {
        const polys = (parcels || [])
          .filter((p) => p.ringLngLat)
          .map((p) => [p.ringLngLat]);
        parcelGeom = polys.length ? polygonClipping.union(...polys) : null;
      } catch (e) {
        parcelGeom = null;
      }

      lade();
      // Der Garten hat höchstens EINEN Rest-Rasen. Ältere Gärten kennen ihn
      // noch nicht: Dort wird der Rasen aus „Restfläche als Rasen“ bzw.
      // „Automatisch erfassen“ jetzt dazu (siehe bilanz.js). Danach bekommt
      // er gleich seine aktuelle Form, und die Flächenbilanz wird gerechnet.
      // Das geschieht nur hier im Editor – gespeichert wird es erst mit der
      // nächsten Änderung.
      objekte = mitEinemRestRasen(objekte);
      fuehreNach(false);
      ebenenSicherstellen();

      aktiv = true;
      modus = "neutral";
      aktiverTyp = null;
      punkte = [];
      selektiertId = null;
      griffeWeg();
      zeichneObjekte();
      aktualisiereMasse();
      zeichneFortschritt();

      if (suchleiste) suchleiste.hidden = true;
      if (gpPanel) gpPanel.hidden = true;
      toolbar.hidden = false;
      bilanzKarte.zeige(); // an der Stelle der Suchleiste
      warnung.hidden = !speicherFehler;
      aktualisiere();
      aktualisiereChipRand(); // erst jetzt ist die Typ-Reihe sichtbar und messbar

      // War ein Teil des gespeicherten Plans nicht lesbar, sagen wir es einmal.
      if (garten && garten.verworfen > 0) {
        hint.textContent =
          (garten.verworfen === 1
            ? "1 Objekt dieses Plans war"
            : garten.verworfen + " Objekte dieses Plans waren") +
          " nicht lesbar und wurde" +
          (garten.verworfen === 1 ? "" : "n") +
          " ausgelassen.";
        garten.verworfen = 0;
      }

      // Kurze Sperre gegen den zweiten Klick eines Doppelklicks (siehe
      // START_SPERRE_MS): Klicks zählen noch nicht, die Karte zoomt nicht.
      sperreBis = performance.now() + START_SPERRE_MS;
      map.doubleClickZoom.disable();
      clearTimeout(sperreTimer);
      // Den Zoom erst wieder einschalten, wenn die Karte den Garten gezeichnet
      // hat (zwei Bilder später) und danach die Sperrzeit vergangen ist.
      // Solange sie zeichnet, kommt ein Doppeltipp verspätet an – er soll die
      // Karte dann trotzdem nicht mehr zoomen.
      const nr = ++sperreNr;
      const wiederEin = () => {
        if (aktiv && nr === sperreNr) map.doubleClickZoom.enable();
      };
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (nr === sperreNr) sperreTimer = setTimeout(wiederEin, START_SPERRE_MS);
        }),
      );
    },

    // Den Editor schließen – dasselbe wie der Knopf „Schließen“.
    schliessen() {
      beenden();
    },

    // Der Garten, der gerade im Editor liegt. Das gilt auch nach „Schließen“
    // noch (seine Objekte bleiben ja auf der Karte) – erst leeren() setzt ihn
    // auf null.
    aktuellerGarten() {
      return garten;
    },

    leeren() {
      garten = null;
      speicherFehler = false;
      warnung.hidden = true;
      objekte = [];
      punkte = [];
      selektiertId = null;
      griffeWeg();
      massWeg();
      if (map.getSource(SRC_OBJ)) {
        const leer = { type: "FeatureCollection", features: [] };
        map.getSource(SRC_OBJ).setData(leer);
        map.getSource(SRC_SEL).setData(leer);
        map.getSource(SRC_PROG).setData(leer);
      }
    },
  };
}
