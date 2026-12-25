// =========================================================================
// Grünriss – Plan-Daten für „Plan ansehen“ (nur Rechnen)
// -------------------------------------------------------------------------
// Macht aus einem gespeicherten Garten (Speicherformat 5, siehe gaerten.js)
// die Plan-Daten, die das Planblatt zeichnet (planblatt.js) und die
// Planansicht bedient (planansicht.js). Dazu die Texte des Blatts:
// Etiketten, Steckbrief, Legende, Kopf und Fuß.
//
// Alles steht in „Blattmetern“:
//   x nach Osten, y nach Norden, (0, 0) = Mitte des Grundstücks (die Mitte
//   des Rechtecks um alle seine Flurstücke).
// Vorher ist alles um diese Mitte gedreht, so dass geografisch Nord oben
// ist – so steht das Grundstück auch auf der Karte im Editor. (Das Messnetz
// des Katasters, UTM, hat sein eigenes „Gitter-Nord“; in NRW weicht es bis
// zu 2,44° vom geografischen Nord ab. Ohne die Drehung stünde das
// Grundstück auf dem Blatt schief gegenüber der Karte, und der Nordpfeil
// zeigte daneben.) Beim Drehen ändern sich Längen und Flächen nicht.
//
// Grundsätze:
//   - Der Garten bleibt unverändert, und gespeichert wird hier nie etwas:
//     Der Plan ist nur zum Ansehen. Auch ein Garten von früher wird nur für
//     das Blatt umgestellt (höchstens ein Rest-Rasen, auf aktuellem Stand) –
//     genau wie beim bloßen Öffnen im Editor.
//   - Alle Zahlen kommen aus denselben Bausteinen wie im Editor: Flächen und
//     Längen aus messen.js, Rest-Rasen, „noch offen“ und Flächenbilanz aus
//     bilanz.js, die Grundstücksfläche aus gaerten.js, Name und Stapelfolge
//     der Typen aus typen.js, Zahlen und Namen auf Etiketten aus
//     beschriftung.js. So stehen auf dem Blatt dieselben Zahlen wie auf der
//     Karte und in der Flächenbilanz.
//   - Vorschläge (Schritt 2) sind keine Objekte: Sie kommen nicht aufs
//     Blatt, es wird nur gezählt, wie viele noch zu prüfen sind.
//   - Häuser der Nachbarn stehen nicht im Garten. Der Baustein kann sie
//     zeichnen lassen, wenn man sie mitgibt (Option „nachbarhaeuser“) –
//     standardmäßig sind keine dabei (Frage F1 an die Nutzerin).
//   - Alle einstellbaren Werte der Planansicht stehen oben in STANDARD.
//
// Diese Datei kennt weder Karte noch Oberfläche – darum lässt sie sich ohne
// Browser prüfen (tests/plandaten.test.mjs).
// =========================================================================

import polygonClipping from "polygon-clipping";
import proj4 from "proj4";
// Messen wie im Editor (in UTM-Metern, wie das Kataster).
import { linienLaenge, nachLngLat, objektFlaeche, teilstuecke } from "./messen.js";
// Rest-Rasen, noch offener Rest und Flächenbilanz wie im Editor.
import {
  abweichendeAmtlicheFlaeche,
  berechneBilanz,
  freieFlaeche,
  istRestRasen,
  mitAktuellemRestRasen,
  mitEinemRestRasen,
} from "./bilanz.js";
// Name, Stapelfolge und Gruppe eines Typs wie im Editor.
import { gruppeVon, istBekannterTyp, rangVon, typNameVon } from "./typen.js";
// Die Grundstücksfläche wie in „Meine Gärten“ und in der Flächenbilanz.
import { flaecheVon } from "./gaerten.js";
// Zahlen und Namen auf Etiketten wie im Editor.
import { fMeter, fQm, kurzName } from "./beschriftung.js";

// =========================================================================
// STANDARD – alle einstellbaren Werte der Planansicht an einer Stelle
// -------------------------------------------------------------------------
// Gelesen von plandaten.js (Daten, Antippen, Beschriftung), planblatt.js
// (Zeichnen) und planansicht.js (Bedienung). Die Datenfarben je Typ stehen
// nicht hier, sondern als PLAN_TYPEN in planblatt.js – sie werden nur
// gemeinsam und geprüft geändert, wie die Farben der Flächenbilanz.
// Das Objekt ist bis in jede Ebene eingefroren: Niemand kann einen Wert
// unterwegs verändern.
// =========================================================================
export const STANDARD = tiefGefroren({
  // --- Daten ------------------------------------------------------------
  umgebungM: 15, // so weit um das Grundstück zählt Hereinragendes (RAND_M in hoehen.js)
  randM: 1, // Rand um alles Gezeichnete
  nordOben: true, // geografisch Nord oben (Drehung um die Abweichung zu Gitter-Nord)
  heckeBreiteM: 0.8, // Hecke ohne Angabe „breite“
  zaunBreiteM: 0.15, // so breit wird ein Zaun gezeichnet
  // Nur bis typen.js (Schritt 2) den Typ kennt – Stand Schritt 2:
  ersatzTypen: {
    nachbarbaum: { name: "Nachbarbaum", art: "kreis", rang: 4.5 },
  },
  // --- Antippen (wie im Editor) -------------------------------------------
  linieTrefferPx: 10, // LINIEN_TREFFER_PX
  linieGenauPx: 4, // LINIE_GENAU_PX
  zugAbPx: { touch: 8, pen: 5, mouse: 3 }, // darunter ist es ein Tipp
  // --- Beschriftung --------------------------------------------------------
  durchmesser: "Ø", // „⌀“ fehlt in Caveat und Geist (geprüft); Editor: Frage F3
  // [Größe in px, Gewicht] – der Kopf (HTML) steht in planansicht.css:
  schrift: {
    skizze: { familie: '"Caveat Variable", cursive', etikett: [19, 500], klein: [15.5, 500], zahl: [16, 500] },
    sauber: { familie: '"Geist Variable", system-ui, sans-serif', etikett: [12.5, 500], klein: [11, 400], zahl: [11, 500] },
  },
  schriftWartenMs: 2000, // länger wird auf die Schrift nicht gewartet
  legendeFolge: ["haus", "garage", "carport", "ueberdachung", "gartenhaus", "gewaechshaus",
    "stellplatz", "terrasse", "weg", "pool", "beet", "rasen", "baum", "nachbarbaum", "hecke", "zaun"],
  // --- Blatt ---------------------------------------------------------------
  papier: { skizze: "#f5efe0", sauber: "#fbfaf7" }, // wie im Prototyp
  offenSauber: "#e3e6ea", // „noch offen“ in Sauber = --bilanz-offen der Flächenbilanz
  auswahlFarbe: "#16a34a", // Akzentfarbe der App (Bedienung, keine Datenfarbe)
  etikettRandPx: 26, // Platz um das Grundstück für die Seitenlängen
  // So weit über den Bildrand hinaus wird gezeichnet – das SVG ist in jede
  // Richtung so viel größer. Seit der Rückmeldung D7 („beim Bewegen extrem
  // verruckelt“) 240 statt 120 px: Ein üblicher Zug mit einem Finger (bis
  // 180 px, auch ein schneller Wischer) kommt so ganz ohne Neuzeichnen aus –
  // jedes Neuzeichnen ersetzt das ganze Bild und kostet am iPhone spürbar
  // Zeit. Billig, weil die Kulisse außerhalb des Grundstücks fast nur Papier
  // ist (gemessen: Rechnen und Malen kaum langsamer als mit 120 px).
  kulissePx: 240,
  // Nur in großen, dicht belegten Gärten bleibt die Kulisse schmal: bei sehr
  // vielen Objekten im Bild (über 400, etwa der riesige Garten gezoomt –
  // „dicht“) und wenn die breite Kulisse viele Objekte zusätzlich ins Bild
  // brächte (der große Garten gezoomt – kulisseFuer in planblatt.js). Dort
  // wüchse das SVG mit 240 px über 1,5 MB (gemessen bis 1,86 MB).
  kulisseDichtPx: 120,
  // Beim Ziehen höchstens so oft neu zeichnen – und nur, wenn drei Viertel
  // der Kulisse aufgebraucht sind (planansicht.js, nachzeichnenImZug; die
  // Etiketten wandern dabei nur mit).
  nachzeichnenImZugMs: 120,
  vereinfachtUnterPxJeM: 3, // darunter keine Streupunkte, Blüten, Halme, Splitt-Körner
  // Körnung des Papiers und des Buntstifts (nur Skizze; planblatt.js,
  // filterWahl). "kachel": keine SVG-Filter, kein Mischmodus – die Körnung
  // legt die Planansicht als kleine Rasterkachel (CSS-Hintergrund) über den
  // Plan. So seit der Rückmeldung D7: Mit den Filtern des Prototyps
  // („filter“) ruckelte das Blatt am iPhone beim Zoomen und Verschieben
  // stark (Safari rechnet SVG-Filter Bildpunkt für Bildpunkt, bei jedem
  // Neuzeichnen). Zum Vergleich bleiben "filter" (Papier- und Stift-Filter),
  // "leicht" (nur Papier-Filter) und "aus" (keine Filter, nur Mischmodus).
  koernung: "kachel",
  // --- Bedienung -----------------------------------------------------------
  stilBeimStart: "skizze",
  einpassenHoechstensPxJeM: 60, // ein winziges Grundstück nicht riesig zeigen
  // Hineinzoomen bis max(zoomFaktor × eingepasst, zoomBisPxJeM):
  zoomFaktor: 6,
  zoomBisPxJeM: 80,
  gesteSpielraum: [0.85, 1.15], // in der Geste etwas über die Grenzen, dann federt es zurück
  tastenZoom: 1.5, // + und − am Rechner
  mausradZoom: 1.2, // je Rastung, der Punkt unter der Maus bleibt stehen
  lageBreit: "(min-width: 900px) and (min-height: 560px)", // Legende von Anfang an offen
  // Breiter als hoch – gilt nur, wenn nicht „breit“; so auch das kleinste
  // Handy quer (568 × 320). NICHT die Regel der Flächenbilanz
  // (min-width: 600px): Dort bliebe es hochkant, das Grundstück schrumpfte
  // auf 52 × 90 px.
  lageQuer: "(orientation: landscape)",
  // „Mit zwei Fingern vergrößern“: einmal je Sitzung, nur mit Finger; weg
  // beim ersten Berühren des Plans und sobald eine Karte aufgeht.
  zoomHinweisMs: 2400,
  ladeHinweisAbMs: 300, // „Plan wird geladen …“ / „Plan wird gezeichnet …“
  knopfMindestPx: 44, // Umschalter mindestens 38
});

// Friert ein Objekt samt allem, was darin steckt, ein (Object.freeze
// allein friert nur die oberste Ebene).
function tiefGefroren(wert) {
  if (wert && typeof wert === "object") {
    Object.values(wert).forEach(tiefGefroren);
    Object.freeze(wert);
  }
  return wert;
}

// -------------------------------------------------------------------------
// VORLÄUFIG (bis zum Einbau, Stufe E2) ------------------------------------
// Punkt [Länge, Breite] -> [Ostwert, Nordwert] in Metern (UTM32,
// EPSG:25832): eine genaue Kopie von nachUtm aus messen.js. Dort ist die
// Funktion noch nicht nach außen sichtbar, und messen.js wird jetzt nicht
// geändert (tests/vorschlaege.test.mjs prüft genau, welche Funktionen
// messen.js anbietet). Beim Einbau bekommt messen.js „export function
// nachUtm“; dieser Block fällt dann weg, und oben steht
//   import { nachUtm } from "./messen.js";
// (tests/plandaten.test.mjs prüft bis dahin, dass die Kopie Zeichen für
// Zeichen dieselbe Rechnung ist.)
proj4.defs(
  "EPSG:25832",
  "+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs",
);
const umrechner = proj4("EPSG:4326", "EPSG:25832");

function nachUtm(p) {
  const [e, n] = umrechner.forward([p[0], p[1]]);
  if (Number.isFinite(e) && Number.isFinite(n)) return [e, n];
  // Sehr weit weg von NRW (so etwas kann nur aus einer von Hand bearbeiteten
  // Datei kommen) liefert UTM32 keine brauchbaren Zahlen mehr. Dann genügt
  // die einfache Umrechnung „Grad mal fester Faktor“ – Hauptsache, es kommt
  // immer eine Zahl heraus und nichts stürzt ab.
  return [p[0] * 111320 * Math.cos((p[1] * Math.PI) / 180), p[1] * 111320];
}
// Ende VORLÄUFIG ----------------------------------------------------------

// =========================================================================
// 1. Typen: Name und Rang – aus typen.js, sonst aus STANDARD.ersatzTypen
// -------------------------------------------------------------------------
// Den Nachbarbaum bringt Schritt 2 nach typen.js. Bis dahin kennt ihn nur
// STANDARD.ersatzTypen – sonst hieße er auf dem Blatt „nachbarbaum“ und
// läge in der Stapelfolge in der Mitte (unter den Beeten). Ein ganz
// unbekannter Typ (aus einer fremden Datei) heißt, wie er in der Datei
// steht, und liegt in der Mitte – wie im Editor.
// =========================================================================
const hat = (objekt, schluessel) => Object.prototype.hasOwnProperty.call(objekt, schluessel);
const ersatzTyp = (typ) => (hat(STANDARD.ersatzTypen, typ) ? STANDARD.ersatzTypen[typ] : null);

// Der Name eines Typs, z. B. „Terrasse“ oder „Nachbarbaum“.
export function typNameFuer(typ) {
  if (istBekannterTyp(typ)) return typNameVon(typ);
  const ersatz = ersatzTyp(typ);
  return ersatz ? ersatz.name : typNameVon(typ);
}

// Der Rang eines Objekts in der Stapelfolge (Rasen 0 … Linien 6).
function rangFuer(o) {
  if (istBekannterTyp(o.typ)) return rangVon(o);
  const ersatz = ersatzTyp(o.typ);
  return ersatz ? ersatz.rang : rangVon(o);
}

// =========================================================================
// 2. Kleine Helfer für Punkte und Formen (in Metern)
// -------------------------------------------------------------------------
// Begriffe wie in bilanz.js: Ring = geschlossene Punktfolge (letzter Punkt
// = erster), Vieleck = Außenring und seine Löcher, Form = Liste von
// Vielecken. Eine Linie (Zaun, Hecke) ist eine offene Punktfolge.
// =========================================================================
const istPunkt = (p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]);

// Das Rechteck um viele Punkte: { x1, y1, x2, y2 }.
function umrissVon(punkte) {
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  for (const [x, y] of punkte) {
    if (x < x1) x1 = x;
    if (y < y1) y1 = y;
    if (x > x2) x2 = x;
    if (y > y2) y2 = y;
  }
  return { x1, y1, x2, y2 };
}
const ueberlappen = (a, b) => a.x1 <= b.x2 && b.x1 <= a.x2 && a.y1 <= b.y2 && b.y1 <= a.y2;
const umRand = (k, rand) => ({ x1: k.x1 - rand, y1: k.y1 - rand, x2: k.x2 + rand, y2: k.y2 + rand });
const imUmriss = ([x, y], k) => x >= k.x1 && x <= k.x2 && y >= k.y1 && y <= k.y2;

// Liegt der Punkt im Ring? (Strahl-Verfahren)
function imRing([x, y], ring) {
  let drin = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) drin = !drin;
  }
  return drin;
}
// In der Form? (im Außenring eines Vielecks, aber in keinem seiner Löcher)
const inForm = (p, form) => form.some((vieleck) => imRing(p, vieleck[0]) && !vieleck.slice(1).some((loch) => imRing(p, loch)));

// Kürzester Abstand eines Punkts zur Strecke a–b bzw. zu einer Linie.
function abstandZurStrecke([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay;
  const laenge2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / laenge2));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
function abstandZurLinie(p, punkte) {
  let d = Infinity;
  for (let i = 0; i < punkte.length - 1; i++) d = Math.min(d, abstandZurStrecke(p, punkte[i], punkte[i + 1]));
  return d;
}

// Die Abweichung von Gitter-Nord gegen geografisch Nord an einem UTM-Punkt,
// in Grad: der Winkel, um den die Richtung „genau nach Norden“ (gleiche
// geografische Länge) im Messnetz neben „oben“ liegt – positiv im
// Uhrzeigersinn. (Aachen 2,26°, Köln 1,58°, Höxter −0,30°.) Um genau diesen
// Winkel wird das Blatt gegen den Uhrzeigersinn gedreht; dann zeigt der
// geografische Norden nach oben.
function nordWinkelAn(utmPunkt) {
  const [laenge, breite] = nachLngLat(utmPunkt);
  const hier = nachUtm([laenge, breite]);
  const norden = nachUtm([laenge, breite + 0.0001]); // gut 11 m genau nach Norden
  return (Math.atan2(norden[0] - hier[0], norden[1] - hier[1]) * 180) / Math.PI;
}

// Die Umrechnung UTM-Punkt -> Blattmeter: um den Ursprung verschieben, dann
// um „winkel“ Grad gegen den Uhrzeigersinn drehen.
function umrechnungZumBlatt(ursprung, winkel) {
  const w = (winkel * Math.PI) / 180;
  const c = Math.cos(w), s = Math.sin(w);
  return ([e, n]) => {
    const dx = e - ursprung[0], dy = n - ursprung[1];
    return [dx * c - dy * s, dx * s + dy * c];
  };
}

// Ein Punkt der Karte [Länge, Breite] -> Blattmeter dieses Plans (genau so
// rechnet planAusGarten jeden Punkt der Objekte um).
export function blattPunkt(plan, punkt) {
  return umrechnungZumBlatt(plan.ursprung, plan.nordWinkel)(nachUtm(punkt));
}

// =========================================================================
// 3. Ein Objekt des Gartens -> ein Objekt des Plans
// =========================================================================

// Hat das Objekt eine Form, die sich zeichnen lässt (lauter endliche
// Zahlen)? Was aus dem Speicher oder dem Editor kommt, hat das immer (siehe
// bereinigeGarten in gaerten.js) – nur ein von Hand zusammengesetzter Garten
// kann kaputte Zahlen tragen. Solche Objekte kommen nicht aufs Blatt, der Fuß
// der Legende nennt ihre Zahl („1 Objekt ließ sich nicht zeichnen.“).
function istZeichenbar(o) {
  if (!o || typeof o !== "object" || typeof o.typ !== "string") return false;
  const istRing = (r) => Array.isArray(r) && r.length >= 4 && r.every(istPunkt);
  if (o.art === "kreis") return istPunkt(o.center) && Number.isFinite(o.radius) && o.radius > 0;
  if (o.art === "linie") return Array.isArray(o.coords) && o.coords.length >= 2 && o.coords.every(istPunkt);
  if (o.art === "flaeche") {
    if (o.multi !== undefined) {
      return Array.isArray(o.multi) && o.multi.length > 0 &&
        o.multi.every((vieleck) => Array.isArray(vieleck) && vieleck.length > 0 && vieleck.every(istRing));
    }
    return istRing(o.coords);
  }
  return false; // unbekannte Art
}

// Ein Objekt des Plans. „nr“ ist seine Stelle im Garten (für eine Kennung,
// falls es keine hat), „ausGrad“ rechnet einen Punkt [Länge, Breite] in
// Blattmeter um. Felder (nur, was das Objekt hat):
//   id, typ, art, typName, rang, gruppe (Gruppe der Flächenbilanz, nur bei
//   Flächen), name, hoehe, breite (gespeicherte Breite einer Hecke),
//   herkunft, rest (true beim Rest-Rasen)
//   Fläche:  form, flaeche (m²)
//   Kreis:   mitte, radius, durchmesser, flaeche (m²)
//   Linie:   punkte, laenge (m), flaeche (0 – eine Linie hat keine Fläche),
//            zeichenBreite (so breit wird sie gezeichnet, in Metern)
//   immer:   umriss { x1, y1, x2, y2 } – das Rechteck um alles Gezeichnete
function planObjekt(o, nr, ausGrad) {
  const p = {
    id: o.id !== undefined && o.id !== null ? String(o.id) : "objekt-" + (nr + 1),
    typ: o.typ,
    art: o.art,
    typName: typNameFuer(o.typ),
    rang: rangFuer(o),
    gruppe: o.art === "flaeche" ? gruppeVon(o) : null,
  };
  if (typeof o.name === "string" && o.name) p.name = o.name;
  if (Number.isFinite(o.hoehe) && o.hoehe > 0) p.hoehe = o.hoehe;
  if (o.art === "linie" && Number.isFinite(o.breite) && o.breite > 0) p.breite = o.breite;
  if (o.herkunft && typeof o.herkunft === "object") p.herkunft = { ...o.herkunft };
  if (istRestRasen(o)) p.rest = true;

  if (o.art === "kreis") {
    const mitte = ausGrad(o.center);
    return {
      ...p,
      mitte,
      radius: o.radius,
      durchmesser: 2 * o.radius,
      flaeche: objektFlaeche(o),
      umriss: umRand({ x1: mitte[0], y1: mitte[1], x2: mitte[0], y2: mitte[1] }, o.radius),
    };
  }
  if (o.art === "linie") {
    const punkte = o.coords.map(ausGrad);
    const zeichenBreite = p.breite !== undefined ? p.breite : o.typ === "hecke" ? STANDARD.heckeBreiteM : STANDARD.zaunBreiteM;
    return {
      ...p,
      punkte,
      laenge: linienLaenge(o.coords),
      flaeche: 0,
      zeichenBreite,
      umriss: umRand(umrissVon(punkte), zeichenBreite / 2),
    };
  }
  // Fläche: Der Rest-Rasen ist schon eine Form („multi“). Eine von Hand
  // gezeichnete Fläche nimmt der Plan so, wie der Editor sie füllt
  // (teilstuecke in messen.js) – fast immer einfach die Fläche selbst; über
  // Kreuz angetippt zerfällt sie in ihre Schleifen.
  const formGrad = o.multi ? o.multi : teilstuecke(o.coords);
  const form = formGrad.map((vieleck) => vieleck.map((ring) => ring.map(ausGrad)));
  return { ...p, form, flaeche: objektFlaeche(o), umriss: umrissVon(form.flat(2)) };
}

// Sind alle Zahlen eines Plan-Objekts endlich? (Letzte Sicherung, bevor es
// aufs Blatt kommt.)
function istEndlich(p) {
  const punkte = p.mitte ? [p.mitte] : p.punkte ? p.punkte : p.form.flat(2);
  const k = p.umriss;
  return punkte.every(istPunkt) && Number.isFinite(p.flaeche) && [k.x1, k.y1, k.x2, k.y2].every(Number.isFinite) &&
    (p.laenge === undefined || Number.isFinite(p.laenge));
}

// =========================================================================
// 4. Der ganze Garten -> die Plan-Daten
// -------------------------------------------------------------------------
// Rückgabe:
//   { fehler: "kein-umriss" }  wenn ein Flurstück noch keinen gespeicherten
//                              Umriss hat (übernommene alte Pläne – sie
//                              bekommen ihn beim ersten „Weiter planen“)
//   sonst {
//     name, geaendert      Gartenname, Zeitpunkt der letzten Änderung
//     flaeche              Grundstücksfläche in ganzen m² – wie die
//                          Flächenbilanz (ihr „gesamt“)
//     amtlich              die amtliche Fläche, nur wenn sie abweicht
//                          (sonst null) – wie in der Flächenbilanz
//     offen                der noch offene Rest als Form (leer, wenn ein
//                          Rest-Rasen alles füllt)
//     offenQm, offenProzent  seine m² und % – genau die Zahlen der
//                          Flächenbilanz (Teil „Noch offen“), sonst 0
//     nordWinkel           Drehung in Grad (Aachen 2,26, Höxter −0,30)
//     ursprung             der UTM-Punkt [Ost, Nord], der (0, 0) ist
//     rahmen               { x1, y1, x2, y2 }: Grundstück und alles, was
//                          bis STANDARD.umgebungM darüber hinausragt, dazu
//                          STANDARD.randM Rand
//     grundstueck          alle Flurstücke zusammen (Form)
//     flurstuecke          je Flurstück { id, ring } (für innere Grenzen)
//     objekte              die Objekte in Stapelfolge (unten zuerst): nach
//                          Rang, bei gleichem Rang das größere zuerst (so
//                          liegt das kleinere oben), sonst wie im Garten
//     baeume, nachbarbaeume, linien  Anzahl der Bäume und Längen der
//                          Linien – wie in der Flächenbilanz
//     ausserhalb           Objekte, die weit weg vom Grundstück liegen
//                          (nicht gezeichnet, aber gezählt)
//     fehlerhaft           Objekte mit kaputten Zahlen (nicht gezeichnet)
//     vorschlaegeOffen     noch nicht geprüfte Vorschläge (nicht gezeichnet)
//     leer                 true, wenn der Garten keine Objekte hat
//     nachbarhaeuser       Häuser der Nachbarn (nur, wenn mitgegeben)
//   }
// optionen.nachbarhaeuser: Umrisse von Häusern der Nachbarn in UTM
// (je ein Ring wie ring25832, oder { ring25832 }) – etwa aus dem Kataster.
// Nur, was in der Umgebung des Grundstücks liegt, kommt aufs Blatt.
// =========================================================================
export function planAusGarten(garten, optionen = {}) {
  const flurstuecke = garten && Array.isArray(garten.flurstuecke) ? garten.flurstuecke : [];
  if (!flurstuecke.length || flurstuecke.some((f) => !f || !Array.isArray(f.ring25832))) {
    return { fehler: "kein-umriss" };
  }

  // 1. Das Grundstück: alle Flurstücke zusammen – in UTM für das Blatt, in
  //    Grad für Rest-Rasen und Flächenbilanz (genau so rechnet der Editor,
  //    siehe „parcelGeom“ in editor.js).
  const ringeUtm = flurstuecke.map((f) => f.ring25832.map((p) => [p[0], p[1]]));
  let grundstueckUtm;
  try {
    grundstueckUtm = polygonClipping.union(...ringeUtm.map((ring) => [ring]));
  } catch (fehler) {
    grundstueckUtm = ringeUtm.map((ring) => [ring]);
  }
  let grundstueckGrad;
  try {
    grundstueckGrad = polygonClipping.union(...ringeUtm.map((ring) => [ring.map((p) => nachLngLat(p))]));
  } catch (fehler) {
    grundstueckGrad = null;
  }

  // 2. Die Objekte so, wie der Editor sie beim Öffnen hat: höchstens ein
  //    Rest-Rasen, und der in seiner aktuellen Form (bilanz.js). Objekte mit
  //    kaputten Zahlen bleiben vorher draußen – sie brächten die
  //    Verschneidung zum Scheitern.
  const roh = Array.isArray(garten.objekte) ? garten.objekte : [];
  const zeichenbar = roh.filter(istZeichenbar);
  let fehlerhaft = roh.length - zeichenbar.length;
  const objekteGarten = mitAktuellemRestRasen(mitEinemRestRasen(zeichenbar), grundstueckGrad);

  // 3. Die Zahlen der Flächenbilanz – mit denselben Angaben wie im Editor
  //    (bilanzkarte.js: berechneBilanz mit der Fläche aus flaecheVon).
  const bilanz = berechneBilanz(grundstueckGrad, objekteGarten, flaecheVon(garten));
  const offenTeil = bilanz.teile.find((teil) => teil.id === "offen");
  // Der noch offene Rest als Form: Grundstück minus alle Flächen. Hat der
  // Garten einen Rest-Rasen, füllt der genau diesen Rest – offen ist nichts.
  const frei = objekteGarten.some(istRestRasen) ? [] : freieFlaeche(grundstueckGrad, objekteGarten) || [];

  // 4. Mitte und Drehung: (0, 0) ist die Mitte des Rechtecks um das
  //    Grundstück; gedreht wird um die Abweichung von Gitter-Nord dort.
  const umUtm = umrissVon(grundstueckUtm.flat(2));
  const ursprung = [(umUtm.x1 + umUtm.x2) / 2, (umUtm.y1 + umUtm.y2) / 2];
  const nordWinkel = STANDARD.nordOben ? nordWinkelAn(ursprung) : 0;
  const zuBlatt = umrechnungZumBlatt(ursprung, nordWinkel);
  const ausGrad = (p) => zuBlatt(nachUtm(p));
  const formZumBlatt = (form, umrechnen) => form.map((vieleck) => vieleck.map((ring) => ring.map(umrechnen)));

  const grundstueck = formZumBlatt(grundstueckUtm, zuBlatt);
  const umGrundstueck = umrissVon(grundstueck.flat(2));
  const umgebung = umRand(umGrundstueck, STANDARD.umgebungM);

  // 5. Die Objekte des Plans. Was ganz außerhalb der Umgebung liegt (ein
  //    Fehler in den Daten, etwa ein Baum 5 km weit weg), kommt nicht aufs
  //    Blatt – sonst schrumpfte das Grundstück zu einem Punkt. Es wird aber
  //    gezählt, und der Fuß der Legende nennt es.
  const alle = [];
  objekteGarten.forEach((o, nr) => {
    let p = null;
    try {
      p = planObjekt(o, nr, ausGrad);
    } catch (fehler) {
      p = null;
    }
    if (p && istEndlich(p)) alle.push({ p, nr });
    else fehlerhaft++;
  });
  const drin = alle.filter(({ p }) => ueberlappen(p.umriss, umgebung));

  // 6. Der Rahmen: das Grundstück und alles, was in seiner Umgebung liegt
  //    (eine Hecke auf der Grenze, die Krone eines Nachbarbaums) – höchstens
  //    bis an den Rand der Umgebung –, dazu ein Rand.
  const r = { ...umGrundstueck };
  for (const { p } of drin) {
    r.x1 = Math.min(r.x1, Math.max(p.umriss.x1, umgebung.x1));
    r.y1 = Math.min(r.y1, Math.max(p.umriss.y1, umgebung.y1));
    r.x2 = Math.max(r.x2, Math.min(p.umriss.x2, umgebung.x2));
    r.y2 = Math.max(r.y2, Math.min(p.umriss.y2, umgebung.y2));
  }
  const rahmen = umRand(r, STANDARD.randM);

  // 7. Stapelfolge wie auf der Karte (Rang in typen.js); bei gleichem Rang
  //    liegt das kleinere oben – so bleibt ein Beet auf dem Rasen sichtbar,
  //    und es passt zur Regel beim Antippen („das kleinste gewinnt“).
  const objekte = drin
    .sort((a, b) => a.p.rang - b.p.rang || b.p.flaeche - a.p.flaeche || a.nr - b.nr)
    .map(({ p }) => p);

  // 8. Häuser der Nachbarn – nur, wenn mitgegeben (sonst keine).
  const nachbarhaeuser = [];
  (Array.isArray(optionen.nachbarhaeuser) ? optionen.nachbarhaeuser : []).forEach((h) => {
    const ring = Array.isArray(h) ? h : h && h.ring25832;
    if (!Array.isArray(ring) || ring.length < 4 || !ring.every(istPunkt)) return;
    const form = [[ring.map(zuBlatt)]];
    const umriss = umrissVon(form[0][0]);
    if (!ueberlappen(umriss, umgebung)) return;
    nachbarhaeuser.push({
      nachbarhaus: true,
      id: "nachbarhaus-" + (nachbarhaeuser.length + 1),
      typ: "nachbarhaus",
      art: "flaeche",
      typName: "Nachbarhaus",
      form,
      umriss,
    });
  });

  // Bäume: Die Flächenbilanz von Schritt 2 zählt die Nachbarbäume für sich
  // („nachbarbaeume“). Bis Schritt 2 eingebaut ist, zählt sie alle Kreise
  // als Bäume – dann werden die Nachbarbäume hier herausgerechnet.
  const nachbarbaeume = Number.isFinite(bilanz.nachbarbaeume)
    ? bilanz.nachbarbaeume
    : objekteGarten.filter((o) => o.art === "kreis" && o.typ === "nachbarbaum").length;
  const baeume = Number.isFinite(bilanz.nachbarbaeume) ? bilanz.baeume : bilanz.baeume - nachbarbaeume;

  const vorschlaege = garten.vorschlaege;
  return {
    name: typeof garten.name === "string" ? garten.name : "",
    geaendert: Number.isFinite(garten.geaendert) ? garten.geaendert : null,
    flaeche: bilanz.gesamt,
    amtlich: abweichendeAmtlicheFlaeche(flurstuecke, bilanz.gesamt),
    offen: formZumBlatt(frei, ausGrad),
    offenQm: offenTeil ? offenTeil.qm : 0,
    offenProzent: offenTeil ? offenTeil.prozent : 0,
    nordWinkel,
    ursprung,
    rahmen,
    grundstueck,
    flurstuecke: flurstuecke.map((f) => ({ id: f.id, ring: f.ring25832.map(zuBlatt) })),
    objekte,
    baeume,
    nachbarbaeume,
    linien: bilanz.linien,
    ausserhalb: alle.length - drin.length,
    fehlerhaft,
    vorschlaegeOffen: vorschlaege && Array.isArray(vorschlaege.offen) ? vorschlaege.offen.length : 0,
    leer: roh.length === 0,
    nachbarhaeuser,
  };
}

// =========================================================================
// 5. Antippen: Was liegt unter einem Punkt?
// -------------------------------------------------------------------------
// „punkt“ in Blattmetern, „s“ = Bildpunkte je Meter (der Maßstab, in dem
// das Blatt gerade gezeichnet ist). Genau die Regel des Editors (siehe
// LINIEN_TREFFER_PX und LINIE_GENAU_PX in editor.js), nur in Metern
// gerechnet:
//   1. Eine Linie (Zaun, Hecke), die der Tipp fast genau trifft – bis
//      STANDARD.linieGenauPx (4 px) neben ihrem gezeichneten Rand –,
//      gewinnt immer.
//   2. Sonst eine Fläche, die kein Rasen ist, oder ein Baum unter dem Tipp –
//      das kleinste (so bleibt ein Beet oder Baum auf dem Rasen erreichbar).
//   3. Sonst eine Linie bis STANDARD.linieTrefferPx (10 px) neben ihrem Rand
//      oder ein Rasen unter dem Tipp – das kleinste; eine Linie hat keine
//      Fläche (0 m²) und gewinnt darum gegen den Rasen.
//   4. Sonst der noch offene Rest (offenEintrag).
//   5. Sonst ein Haus der Nachbarn (nur, wenn welche mitgegeben sind).
//   6. Sonst nichts (null).
// Kommen mehrere Linien in Frage, gilt die nächste. Bei Gleichstand gilt,
// was auf dem Blatt oben liegt.
// =========================================================================
export function objektBei(plan, punkt, s) {
  if (!plan || !Array.isArray(plan.objekte) || !istPunkt(punkt)) return null;
  const massstab = Number.isFinite(s) && s > 0 ? s : 1;
  const genauM = STANDARD.linieGenauPx / massstab;
  const trefferM = STANDARD.linieTrefferPx / massstab;

  let linie = null, linieAbstand = Infinity; // die nächste Linie bis „trefferM“
  let flaeche = null; // die kleinste Fläche oder Krone, die kein Rasen ist
  let rasen = null; // der kleinste Rasen
  for (const o of plan.objekte) {
    if (o.art === "linie") {
      if (!imUmriss(punkt, umRand(o.umriss, trefferM))) continue;
      // Abstand vom gezeichneten Rand (auf dem Strich: 0)
      const abstand = Math.max(0, abstandZurLinie(punkt, o.punkte) - o.zeichenBreite / 2);
      if (abstand <= trefferM && abstand <= linieAbstand) {
        linie = o;
        linieAbstand = abstand;
      }
      continue;
    }
    if (!imUmriss(punkt, o.umriss)) continue;
    const drin = o.art === "kreis"
      ? Math.hypot(punkt[0] - o.mitte[0], punkt[1] - o.mitte[1]) <= o.radius
      : inForm(punkt, o.form);
    if (!drin) continue;
    if (o.typ === "rasen") {
      if (!rasen || o.flaeche <= rasen.flaeche) rasen = o;
    } else if (!flaeche || o.flaeche <= flaeche.flaeche) {
      flaeche = o;
    }
  }
  if (linie && linieAbstand <= genauM) return linie;
  if (flaeche) return flaeche;
  if (linie) return linie;
  if (rasen) return rasen;
  if (plan.offen && plan.offen.length && inForm(punkt, plan.offen)) return offenEintrag(plan);
  for (const haus of plan.nachbarhaeuser || []) if (inForm(punkt, haus.form)) return haus;
  return null;
}

// Der noch offene Rest als Eintrag – so, wie ihn objektBei liefert und wie
// etikettText und steckbriefVon ihn lesen. Seine Zahl ist die der
// Flächenbilanz.
export function offenEintrag(plan) {
  return {
    offen: true,
    id: "offen",
    typ: "offen",
    art: "flaeche",
    typName: "noch offen",
    form: plan.offen,
    flaeche: plan.offenQm,
  };
}

// =========================================================================
// 6. Texte des Blatts
// =========================================================================

// Das Etikett eines Objekts auf dem Plan:
//   Fläche  „Kräuterbeet · 12 m²“, ohne Namen „Terrasse · 28 m²“ (das Blatt
//           hat kein Luftbild daneben – darum steht der Typ immer dabei);
//           der Rest-Rasen „Rasen · 412 m²“
//   Baum    „Apfelbaum · Ø 6 m“, ohne Namen nur „Ø 6 m“; ein Nachbarbaum
//           ohne Namen „Nachbarbaum · Ø 7 m“
//   Linie   „Thujahecke · 18,4 m“, ohne Namen „Zaun · 32,1 m“
//   Rest    „noch offen · 141 m²“ (die Zahl der Flächenbilanz)
// Namen gekürzt auf 20 ganze Zeichen, Zahlen wie im Editor (beschriftung.js).
// Das Zeichen für den Durchmesser ist immer STANDARD.durchmesser.
export function etikettText(o) {
  if (!o) return "";
  if (o.offen) return "noch offen · " + fQm(o.flaeche);
  if (o.art === "kreis") {
    const wert = `${STANDARD.durchmesser} ${fMeter(o.durchmesser)}`;
    if (o.name) return `${kurzName(o.name)} · ${wert}`;
    return o.typ === "nachbarbaum" ? `${o.typName} · ${wert}` : wert;
  }
  const wer = o.name ? kurzName(o.name) : o.typName;
  if (o.art === "linie") return `${wer} · ${fMeter(o.laenge)}`;
  if (o.art === "flaeche" && !o.nachbarhaus) return `${wer} · ${fQm(o.flaeche)}`;
  return "";
}

// Die festen Sätze im Steckbrief.
const SATZ = {
  offen: "Hier ist noch nichts eingezeichnet.",
  nachbarbaum: "Der Stamm steht beim Nachbarn, die Krone ragt herein.",
  restRasen: "Füllt den freien Rest des Grundstücks und passt sich selbst an.",
  nachbarhaus: "Nur zur Orientierung – gehört nicht zum Garten.",
};

// Woher ein Objekt stammt – in Worten, mit dem Stand der Daten:
// „aus dem Kataster (Stand 15.10.2024)“, „aus dem Höhenmodell (Stand
// 29.06.2024, grobe Höhen)“; ohne Herkunft „selbst eingezeichnet“.
const QUELLE_TEXT = { kataster: "aus dem Kataster", hoehenmodell: "aus dem Höhenmodell", luftbild: "aus dem Luftbild" };
const datumAusText = (t) => (/^\d{4}-\d{2}-\d{2}$/.test(t || "") ? `${t.slice(8, 10)}.${t.slice(5, 7)}.${t.slice(0, 4)}` : null);
function herkunftText(h) {
  if (!h || !h.quelle) return "selbst eingezeichnet";
  const text = hat(QUELLE_TEXT, h.quelle) ? QUELLE_TEXT[h.quelle] : "übernommen";
  const klammer = [];
  const stand = datumAusText(h.stand);
  if (stand) klammer.push("Stand " + stand);
  if (h.quelle === "hoehenmodell" && h.genau === "grob") klammer.push("grobe Höhen");
  return klammer.length ? `${text} (${klammer.join(", ")})` : text;
}

// Der Steckbrief zu einem Treffer von objektBei:
//   { titel, typ, zeilen }
//   titel   der Name – ohne Namen der Typname („Haus“, „Noch offen“)
//   typ     mit Namen der Typname (steht unter dem Titel), sonst ""
//   zeilen  [[Bezeichnung, Wert], …]; ein erklärender Satz steht als
//           ["", Satz] darin
// Nur Angaben, die das Objekt wirklich hat: Fläche, Krone, Länge, Höhe (aus
// dem Höhenmodell „etwa 12 m“, beim Gartenhaus „Höhe (Dach)“), Breite einer
// Hecke, Herkunft, die Bezeichnung im Kataster. Der Rest-Rasen hat statt
// einer Herkunft seinen Satz (seine Form rechnet die App selbst).
export function steckbriefVon(treffer, plan) {
  if (!treffer) return null;
  if (treffer.offen) {
    const qm = plan && Number.isFinite(plan.offenQm) ? plan.offenQm : treffer.flaeche;
    return { titel: "Noch offen", typ: "", zeilen: [["Fläche", fQm(qm)], ["", SATZ.offen]] };
  }
  if (treffer.nachbarhaus) {
    return { titel: "Nachbarhaus", typ: "", zeilen: [["Herkunft", "aus dem Kataster"], ["", SATZ.nachbarhaus]] };
  }
  const o = treffer;
  const zeilen = [];
  if (o.art === "flaeche") zeilen.push(["Fläche", fQm(o.flaeche)]);
  if (o.art === "kreis") zeilen.push(["Krone", `${STANDARD.durchmesser} ${fMeter(o.durchmesser)}`]);
  if (o.art === "linie") zeilen.push(["Länge", fMeter(o.laenge)]);
  if (Number.isFinite(o.hoehe) && o.hoehe > 0) {
    const geschaetzt = !!o.herkunft && o.herkunft.quelle === "hoehenmodell";
    zeilen.push([o.typ === "gartenhaus" ? "Höhe (Dach)" : "Höhe", (geschaetzt ? "etwa " : "") + fMeter(o.hoehe)]);
  }
  if (o.art === "linie" && Number.isFinite(o.breite) && o.breite > 0) zeilen.push(["Breite", fMeter(o.breite)]);
  if (o.typ === "nachbarbaum") zeilen.push(["", SATZ.nachbarbaum]);
  if (o.rest) zeilen.push(["", SATZ.restRasen]);
  else zeilen.push(["Herkunft", herkunftText(o.herkunft)]);
  if (o.herkunft && o.herkunft.quelle === "kataster" && o.herkunft.art) zeilen.push(["Im Kataster", o.herkunft.art]);
  return { titel: o.name || o.typName, typ: o.name ? o.typName : "", zeilen };
}

// Die Legende: nur, was auf dem Blatt vorkommt – die Typen in fester Folge
// (STANDARD.legendeFolge; ein unbekannter Typ aus einer fremden Datei
// dahinter, unter seinem Namen), dann ggf. „Nachbarhaus“, „noch offen“ (wenn
// etwas offen ist) und immer „Grundstück (amtlich)“.
// Rückgabe: [{ typ, art, text }, …]
export function legendeVon(plan) {
  const vorkommend = new Map(); // Typ -> Art (wie das erste Objekt dieses Typs)
  for (const o of plan.objekte) if (!vorkommend.has(o.typ)) vorkommend.set(o.typ, o.art);
  const eintraege = [];
  for (const typ of STANDARD.legendeFolge) {
    if (vorkommend.has(typ)) eintraege.push({ typ, art: vorkommend.get(typ), text: typNameFuer(typ) });
  }
  for (const [typ, art] of vorkommend) {
    if (!STANDARD.legendeFolge.includes(typ)) eintraege.push({ typ, art, text: typNameFuer(typ) });
  }
  if (plan.nachbarhaeuser && plan.nachbarhaeuser.length) eintraege.push({ typ: "nachbarhaus", art: "flaeche", text: "Nachbarhaus" });
  if (plan.offenQm > 0) eintraege.push({ typ: "offen", art: "flaeche", text: "noch offen" });
  eintraege.push({ typ: "grundstueck", art: "flaeche", text: "Grundstück (amtlich)" });
  return eintraege;
}

// Eine Anzahl auf Deutsch („1.000“).
const anzahl = (n) => n.toLocaleString("de-DE");

// Der Kopf des Blatts: { titel, unterzeile }
//   titel       der Gartenname (ist er zu lang, kürzt ihn die Oberfläche
//               mit „…“)
//   unterzeile  „Bestandsplan · 836 m² · 17 % noch offen“ – schmal (unter
//               360 px Breite) ohne „Bestandsplan · “; ohne Objekte
//               „… · noch leer“; ist nichts offen, ohne den Prozent-Teil
export function kopfVon(plan, { schmal = false } = {}) {
  const teile = [];
  if (!schmal) teile.push("Bestandsplan");
  teile.push(fQm(plan.flaeche));
  if (plan.leer) teile.push("noch leer");
  else if (plan.offenProzent > 0) teile.push(`${plan.offenProzent} % noch offen`);
  return { titel: plan.name, unterzeile: teile.join(" · ") };
}

// Der Fuß der Legende – je Eintrag eine Zeile:
//   „Grundstück 836 m² (amtlich 838 m²) · geändert am 20.12.2026“ (das
//   Datum wie in „Meine Gärten“; „Stand“ heißt in der App das Datum der
//   Daten, siehe Steckbrief), dazu, wenn es solche Objekte gibt, ein Satz zu
//   den Objekten, die sich nicht zeichnen ließen, und einer zu denen weit
//   außerhalb des Grundstücks – kein Objekt fehlt ohne Hinweis.
export function fussVon(plan) {
  let erste = "Grundstück " + fQm(plan.flaeche);
  if (plan.amtlich !== null && plan.amtlich !== undefined) erste += ` (amtlich ${fQm(plan.amtlich)})`;
  if (Number.isFinite(plan.geaendert)) erste += " · geändert am " + new Date(plan.geaendert).toLocaleDateString("de-DE");
  const zeilen = [erste];
  if (plan.fehlerhaft === 1) zeilen.push("1 Objekt ließ sich nicht zeichnen.");
  else if (plan.fehlerhaft > 1) zeilen.push(`${anzahl(plan.fehlerhaft)} Objekte ließen sich nicht zeichnen.`);
  if (plan.ausserhalb === 1) zeilen.push("1 Objekt liegt weit außerhalb des Grundstücks und ist nicht gezeichnet.");
  else if (plan.ausserhalb > 1) {
    zeilen.push(`${anzahl(plan.ausserhalb)} Objekte liegen weit außerhalb des Grundstücks und sind nicht gezeichnet.`);
  }
  return zeilen;
}

// Der Hinweis auf noch nicht geprüfte Vorschläge (Schritt 2) – oder null,
// wenn es keine gibt.
export function hinweisVorschlaege(plan) {
  const n = plan.vorschlaegeOffen || 0;
  if (n <= 0) return null;
  return n === 1
    ? "1 Vorschlag noch nicht geprüft – nicht im Plan."
    : `${anzahl(n)} Vorschläge noch nicht geprüft – nicht im Plan.`;
}

// Der Plan für Vorlese-Programme: „Bestandsplan Probeweg 5: 23 Objekte,
// 836 m²“ (gezählt wird, was auf dem Blatt steht).
export function vorleseText(plan) {
  const n = plan.objekte.length;
  const was = plan.leer ? "noch leer" : n === 1 ? "1 Objekt" : `${anzahl(n)} Objekte`;
  return `Bestandsplan ${plan.name}: ${was}, ${fQm(plan.flaeche)}`;
}
