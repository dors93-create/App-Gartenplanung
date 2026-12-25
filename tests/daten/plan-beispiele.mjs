// =========================================================================
// Erfundene Gärten für die Tests der Planansicht (Schritt 3)
// -------------------------------------------------------------------------
// Alle Gärten sind ausgedacht: erfundene Grundstücke im Messnetz des
// Katasters (UTM32, EPSG:25832), keine echten Adressen, keine privaten
// Daten. Die meisten liegen – wie die Probegärten der Browser-Tests – bei
// Rheda-Wiedenbrück; je eins liegt bei Aachen und bei Höxter (nur
// Koordinaten), um die Nordrichtung zu prüfen.
//
// Beschrieben wird jeder Garten in Metern auf seinem Grundstück: x nach
// Osten, y nach Norden. Daraus entsteht ein Garten im echten
// Speicherformat 5 (src/gaerten.js): die Flurstücke mit ring25832, die
// Objekte in [Länge, Breite] wie im Editor. Jeder Garten läuft durch
// bereinigeGarten – genau wie ein Garten, der aus dem Speicher kommt. Den
// Rest-Rasen rechnet freieFlaeche bzw. mitAktuellemRestRasen aus
// src/bilanz.js – wie „Restfläche als Rasen“ im Editor.
//
// Herkunft der Gärten:
//   Entwurf „bedienung“ (Attrappe): beispielGarten (Probeweg 5, 836 m² –
//     von dort stammen die Zahlen im Bauplan: „836 m² · 17 % noch offen“,
//     „noch offen · 141 m²“, amtlich 838 m², geändert am 20.12.2026),
//     leererGarten, nurGebaeudeGarten, hofGarten (zwei Flurstücke,
//     Rest-Rasen), schmalerGarten (6 m × 34 m), vorschlaegeGarten (vier
//     offene Vorschläge) – die „6 Gärten“ der Browser-Tests (Teil A).
//   Entwurf „zeichnen“: lindenwegGarten (Lindenweg 7 – dessen Etiketten
//     zählt Z5: „12 von 12“), erzeugeGarten, kleinerGarten,
//     mittlererGarten, grosserGarten; daraus vergleichsGaerten(): die
//     35 Gärten, an denen der Bauplan „noch offen“ nachgeprüft hat
//     (bauplan/werkzeuge/offen-vergleich.mjs).
//   Entwurf „einbau“: lochGarten (95 m × 95 m, 301 Objekte, Rest-Rasen mit
//     100 Löchern).
//   Neu: riesigerGarten (200 m × 200 m = 4 ha, 1000 Objekte, Rest-Rasen –
//     wie bauplan/werkzeuge/p7-riesig.mjs), Emoji-Namen (Flagge, Familie,
//     Daumen mit Hautfarbe), lHausGarten (gedrehtes L-Haus), kreuzGarten,
//     alterPlanOhneUmriss, fernerGarten (Objekte 5 km weit weg),
//     aachenGarten, hoexterGarten, antippGarten und etikettGarten (für die
//     genauen Sollwerte beim Antippen und auf den Etiketten),
//     kaputterGarten (Objekte mit kaputten Zahlen, nicht über
//     bereinigeGarten – so etwas kann nur ein von Hand gebauter Garten
//     haben).
// =========================================================================
import proj4 from "proj4";
import polygonClipping from "polygon-clipping";
import { bereinigeGarten } from "../../src/gaerten.js";
import { freieFlaeche, mitAktuellemRestRasen } from "../../src/bilanz.js";

// Dieselbe Umrechnung wie in src/messen.js
proj4.defs("EPSG:25832", "+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs");
const umrechner = proj4("EPSG:4326", "EPSG:25832");

// -------------------------------------------------------------------------
// Namen mit Emoji (für die Beschriftung und Z6/A16): je EIN ganzes Zeichen
// sind die Flagge 🇩🇪, die Familie 👨‍👩‍👧 (drei Personen, verbunden) und der
// Daumen mit Hautfarbe 👍🏽. Als Code geschrieben, damit genau diese Zeichen
// drinstehen.
// -------------------------------------------------------------------------
export const FLAGGE = "\u{1F1E9}\u{1F1EA}"; // 🇩🇪
export const FAMILIE = "\u{1F468}\u200D\u{1F469}\u200D\u{1F467}"; // 👨‍👩‍👧
export const DAUMEN = "\u{1F44D}\u{1F3FD}"; // 👍🏽
export const EMOJI_NAME = `${FLAGGE} ${FAMILIE} ${DAUMEN} Beet`; // 10 ganze Zeichen

// Ein Ort im Messnetz: Umrechnung von Metern auf dem Grundstück (x nach
// Osten, y nach Norden ab [ost0, nord0]) nach [Länge, Breite] und UTM.
export function ort(ost0, nord0) {
  const punkt = (x, y) => proj4("EPSG:25832", "EPSG:4326", [ost0 + x, nord0 + y]);
  const utm = (x, y) => [ost0 + x, nord0 + y];
  return {
    ost0,
    nord0,
    punkt,
    utm,
    ring: (ecken) => [...ecken.map(([x, y]) => punkt(x, y)), punkt(ecken[0][0], ecken[0][1])],
    ringUtm: (ecken) => [...ecken.map(([x, y]) => utm(x, y)), utm(ecken[0][0], ecken[0][1])],
  };
}

// Rechteck aus zwei Ecken (links unten, rechts oben) als offener Ring.
export const R = (x1, y1, x2, y2) => [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];
// Ellipse als offener Ring (für Teich und Pool).
const ellipse = (cx, cy, rx, ry, n = 18) =>
  Array.from({ length: n }, (_, i) => [cx + rx * Math.cos((2 * Math.PI * i) / n), cy + ry * Math.sin((2 * Math.PI * i) / n)]);

// Herkünfte, wie die App sie speichert
const KATASTER = (kennung, art) => ({ quelle: "kataster", stand: "2024-10-15", kennung, art });
const HOEHEN = { quelle: "hoehenmodell", stand: "2024-06-29" };

// Ein Garten wie aus dem Speicher (bereinigeGarten); nichts darf dabei
// verloren gehen.
function wieGespeichert(daten) {
  const g = bereinigeGarten(daten);
  if (!g) throw new Error("Beispielgarten ungültig: " + daten.id);
  if (g.verworfen) throw new Error(`${daten.id}: ${g.verworfen} Objekt(e) verworfen`);
  return g;
}

// Das Grundstück eines Gartens als Form in [Länge, Breite] (alle
// Flurstücke vereint) – so rechnet der Editor („parcelGeom“).
export function grundstueckInGrad(garten) {
  return polygonClipping.union(...garten.flurstuecke.map((f) => [f.ring25832.map((p) => umrechner.inverse(p))]));
}

// Hängt einen Rest-Rasen an („Restfläche als Rasen“): Grundstück minus alle
// anderen Flächen.
function mitRestRasen(garten, id = "rest") {
  const frei = freieFlaeche(grundstueckInGrad(garten), garten.objekte);
  return { ...garten, objekte: [...garten.objekte, { id, typ: "rasen", art: "flaeche", rest: true, multi: frei }] };
}

// =========================================================================
// A. Gärten aus dem Entwurf „bedienung“ – in Metern beschrieben, dann
//    gebaut wie dort (Koordinaten auf 8 Nachkommastellen, also gut 1 mm,
//    ring25832 auf ganze Zentimeter – so kommt es in der App etwa an).
// =========================================================================
function baueGarten(g) {
  const [ost0, nord0] = g.ursprung;
  const utm = ([x, y]) => [ost0 + x, nord0 + y];
  const lngLat = (p) => {
    const [lng, lat] = umrechner.inverse(utm(p));
    return [Math.round(lng * 1e8) / 1e8, Math.round(lat * 1e8) / 1e8];
  };
  const geschlossen = (ring) => [...ring, ring[0]];
  const flurstuecke = g.flurstuecke.map((f, i) => ({
    id: `BEISPIEL-${g.id}-${i + 1}`,
    info: `Flurstück ${i + 1}, Flur 1, Gemarkung Beispiel`,
    lage: g.name,
    amtlicheFlaeche: f.amtlich,
    ring25832: geschlossen(f.ring).map(utm).map(([e, n]) => [Math.round(e * 100) / 100, Math.round(n * 100) / 100]),
  }));
  const objekte = g.objekte.map((o, i) => {
    const { ring, linie, mitte, radius, ...rest } = o;
    const id = o.id || `${g.id}-${i + 1}`;
    if (ring) return { ...rest, id, art: "flaeche", coords: geschlossen(ring).map(lngLat) };
    if (linie) return { ...rest, id, art: "linie", coords: linie.map(lngLat) };
    return { ...rest, id, art: "kreis", center: lngLat(mitte), radius };
  });
  const roh = { format: "gruenriss-garten", version: 5, id: "g-" + g.id, name: g.name, geaendert: g.geaendert, flurstuecke, objekte };
  if (g.vorschlaege) {
    roh.vorschlaege = {
      stand: g.vorschlaege.stand,
      genau: "fein",
      offen: g.vorschlaege.offen.map((v, i) => {
        const { ring, linie, mitte, radius, quelle, sicherheit, merkmale, ...rest } = v;
        let objekt;
        if (ring) objekt = { ...rest, art: "flaeche", coords: geschlossen(ring).map(lngLat) };
        else if (linie) objekt = { ...rest, art: "linie", coords: linie.map(lngLat) };
        else objekt = { ...rest, art: "kreis", center: lngLat(mitte), radius };
        return { id: `v-${g.id}-${i + 1}`, rang: i + 1, quelle, sicherheit, merkmale, objekt, ort: objekt.center || objekt.coords[0] };
      }),
      erledigt: [],
    };
  }
  const garten = wieGespeichert(roh);
  return g.restRasen ? mitRestRasen(garten, `${g.id}-rest`) : garten;
}

// 1. Der Beispielgarten: fast alles, was ein Bestandsplan zeigen soll.
//    22 m × 38 m (836 m², amtlich 838 m²), Straße im Süden, der Vorgarten
//    ist noch offen (134 m², 16 % – im Bauplan 141 m², 17 %: damals zählten
//    Hecken noch nicht als Grün). 23 Objekte. Mit „emoji: true“ heißt das
//    Gemüsebeet EMOJI_NAME.
export function beispielGarten({ emoji = false } = {}) {
  return baueGarten({
    id: "beispiel", name: "Probeweg 5", geaendert: Date.UTC(2026, 11, 20, 10),
    ursprung: [451200, 5744700],
    flurstuecke: [{ ring: R(0, 0, 22, 38), amtlich: 838 }],
    objekte: [
      { typ: "haus", ring: R(2, 5, 13, 15), herkunft: KATASTER("DENWBEISPIEL0001", "Wohnhaus") },
      { typ: "garage", ring: R(16, 6, 21.5, 12), herkunft: KATASTER("DENWBEISPIEL0002", "Gebäude zum Parken") },
      { typ: "stellplatz", name: "Einfahrt", ring: R(15, 0, 21.5, 6) },
      { typ: "weg", name: "Hauszugang", ring: R(6.5, 0, 8, 5) },
      { typ: "terrasse", ring: R(2, 15, 11, 20) },
      { typ: "ueberdachung", ring: R(2, 15, 6, 19) },
      { typ: "beet", name: "Kräuterbeet", ring: R(11, 15, 13, 18) },
      { typ: "rasen", ring: [[0.2, 20], [21.8, 20], [21.8, 37.8], [0.2, 37.8]] },
      { typ: "rasen", ring: R(13, 12, 21.8, 20) },
      { typ: "weg", name: "Gartenweg", ring: [[9, 20], [10.2, 20], [10.2, 32.2], [6, 32.2], [6, 31], [9, 31]] },
      { typ: "gartenhaus", ring: R(1.5, 31, 6, 35), hoehe: 2.6, herkunft: HOEHEN },
      { typ: "gewaechshaus", ring: R(14, 33, 17, 36) },
      { typ: "beet", name: emoji ? EMOJI_NAME : "Gemüsebeet", ring: R(12, 27, 20, 31) },
      { typ: "beet", name: "Staudenbeet", ring: R(0.6, 21, 2.2, 30) },
      { typ: "pool", name: "Gartenteich", ring: ellipse(16.5, 22.8, 2.6, 1.8) },
      { typ: "baum", name: "Apfelbaum", mitte: [6.5, 25.5], radius: 2.5 },
      { typ: "baum", mitte: [19.2, 16.2], radius: 2.6, hoehe: 9.5, herkunft: HOEHEN },
      { typ: "nachbarbaum", mitte: [24, 27], radius: 3.6, hoehe: 12, herkunft: HOEHEN },
      { typ: "nachbarbaum", mitte: [-1.6, 35.4], radius: 3, hoehe: 8, herkunft: HOEHEN },
      { typ: "hecke", linie: [[0.5, 37.5], [21.5, 37.5]], breite: 0.9, hoehe: 1.8, herkunft: HOEHEN },
      { typ: "hecke", name: "Ligusterhecke", linie: [[0.4, 0.5], [6.1, 0.5]], breite: 0.6, hoehe: 1 },
      { typ: "zaun", linie: [[21.9, 12.4], [21.9, 37]] },
      { typ: "zaun", linie: [[0.1, 15.4], [0.1, 37]] },
    ],
  });
}

// 2. Ein leerer Garten (alle Objekte wieder gelöscht): 18 m × 30 m.
export function leererGarten() {
  return baueGarten({
    id: "leer", name: "Probeweg 7", geaendert: Date.UTC(2026, 11, 18, 9),
    ursprung: [451300, 5744700],
    flurstuecke: [{ ring: R(0, 0, 18, 30), amtlich: 540 }],
    objekte: [],
  });
}

// 3. Nur Gebäude („Automatisch erfassen“, sonst noch nichts).
export function nurGebaeudeGarten() {
  return baueGarten({
    id: "gebaeude", name: "Probeweg 9", geaendert: Date.UTC(2026, 11, 22, 16),
    ursprung: [451400, 5744700],
    flurstuecke: [{ ring: [[0, 0], [20, 0], [20.6, 32], [0, 32]], amtlich: 650 }],
    objekte: [
      { typ: "haus", ring: R(3, 6, 13, 16), herkunft: KATASTER("DENWBEISPIEL0101", "Wohnhaus") },
      { typ: "carport", ring: R(14.5, 3, 19.5, 9), herkunft: KATASTER("DENWBEISPIEL0102", "Carport") },
      { typ: "gartenhaus", ring: R(15, 26, 19, 30), herkunft: KATASTER("DENWBEISPIEL0103", "Gebäude zur Freizeitgestaltung") },
    ],
  });
}

// 4. Ein großer Hof mit Obstwiese: zwei Flurstücke, gut 8.000 m²,
//    Rest-Rasen (nichts mehr offen).
export function hofGarten() {
  const obstbaeume = [];
  for (let r = 0; r < 4; r++) {
    for (let s = 0; s < 6; s++) {
      if (r === 3 && s > 3) continue;
      obstbaeume.push({ typ: "baum", mitte: [58 + s * 10 + (r % 2) * 4, 18 + r * 11], radius: 3 + ((r + s) % 3) * 0.4, hoehe: 6 + ((r * s) % 4), herkunft: HOEHEN });
    }
  }
  return baueGarten({
    id: "gross", name: "Hofweg 2", geaendert: Date.UTC(2026, 11, 15, 14),
    ursprung: [451500, 5744600],
    flurstuecke: [
      { ring: [[0, 0], [50, 0], [50, 72], [4, 70]], amtlich: 3448 },
      { ring: [[50, 0], [122, 4], [118, 66], [50, 72]], amtlich: 4660 },
    ],
    objekte: [
      { typ: "haus", ring: R(8, 30, 26, 42), herkunft: KATASTER("DENWBEISPIEL0201", "Wohnhaus") },
      { typ: "haus", name: "Scheune", ring: R(28, 44, 46, 58), herkunft: KATASTER("DENWBEISPIEL0202", "Gebäude für Wirtschaft oder Gewerbe") },
      { typ: "garage", ring: R(30, 30, 36, 36), herkunft: KATASTER("DENWBEISPIEL0203", "Gebäude zum Parken") },
      { typ: "stellplatz", name: "Hof", ring: R(26, 22, 48, 43) },
      { typ: "weg", name: "Zufahrt", ring: [[34, 0], [38, 0], [38, 22], [34, 22]] },
      { typ: "terrasse", ring: R(10, 42, 22, 47) },
      { typ: "pool", ring: R(10, 50, 20, 54.5) },
      { typ: "beet", name: "Bauerngarten", ring: R(4, 56, 24, 66) },
      { typ: "gewaechshaus", ring: R(4, 20, 10, 26) },
      ...obstbaeume,
      { typ: "baum", name: "Hoflinde", mitte: [44, 64], radius: 6.5, hoehe: 18, herkunft: HOEHEN },
      { typ: "nachbarbaum", mitte: [125, 30], radius: 5, hoehe: 14, herkunft: HOEHEN },
      { typ: "hecke", linie: [[1, 1], [49, 1]], breite: 1.2, hoehe: 2, herkunft: HOEHEN },
      { typ: "hecke", linie: [[121, 6], [117.2, 64]], breite: 1.5, hoehe: 2.5, herkunft: HOEHEN },
      { typ: "zaun", linie: [[52, 1.2], [121.5, 5]] },
    ],
    restRasen: true,
  });
}

// 5. Ein schmales Grundstück (Reihenhausgarten, 6 m × 34 m).
export function schmalerGarten() {
  return baueGarten({
    id: "schmal", name: "Probeweg 11", geaendert: Date.UTC(2026, 11, 21, 8),
    ursprung: [451700, 5744700],
    flurstuecke: [{ ring: R(0, 0, 6, 34), amtlich: 204 }],
    objekte: [
      { typ: "haus", ring: R(0, 4, 6, 14), herkunft: KATASTER("DENWBEISPIEL0301", "Wohnhaus") },
      { typ: "weg", ring: R(2.4, 0, 3.6, 4) },
      { typ: "beet", name: "Vorgarten", ring: R(0, 0, 2.4, 4) },
      { typ: "terrasse", ring: R(0, 14, 6, 17.5) },
      { typ: "rasen", ring: R(0, 17.5, 6, 30) },
      { typ: "beet", ring: R(0, 17.5, 0.9, 30) },
      { typ: "weg", ring: R(0, 30, 3, 34) },
      { typ: "gartenhaus", ring: R(3, 30.5, 6, 33.5) },
      { typ: "baum", name: "Kirsche", mitte: [4.4, 24], radius: 2 },
      { typ: "zaun", linie: [[0.05, 14], [0.05, 33.9]] },
      { typ: "zaun", linie: [[5.95, 14], [5.95, 30.4]] },
      { typ: "hecke", linie: [[0.3, 33.6], [2.8, 33.6]], breite: 0.5, hoehe: 1.6 },
    ],
  });
}

// 6. Ein Garten mit vier offenen Vorschlägen aus Schritt 2 (noch nicht
//    geprüft – sie kommen nicht aufs Blatt).
export function vorschlaegeGarten() {
  return baueGarten({
    id: "vorschlaege", name: "Probeweg 13", geaendert: Date.UTC(2026, 11, 23, 11),
    ursprung: [451800, 5744700],
    flurstuecke: [{ ring: R(0, 0, 24, 30), amtlich: 720 }],
    objekte: [
      { typ: "haus", ring: R(3, 4, 14, 13), herkunft: KATASTER("DENWBEISPIEL0401", "Wohnhaus") },
      { typ: "terrasse", ring: R(3, 13, 11, 17) },
      { typ: "stellplatz", ring: R(16, 0, 22, 6) },
      { typ: "rasen", ring: R(0.5, 17, 23.5, 29.5) },
      { typ: "baum", mitte: [18, 22], radius: 3.2, hoehe: 11, herkunft: HOEHEN },
    ],
    vorschlaege: {
      stand: "2024-06-29",
      offen: [
        { typ: "baum", quelle: "hoehenmodell", sicherheit: 0.82, merkmale: [], mitte: [6, 24], radius: 2.8, hoehe: 7, herkunft: HOEHEN },
        { typ: "hecke", quelle: "hoehenmodell", sicherheit: 0.74, merkmale: ["grenze", "innen"], linie: [[0.6, 29.4], [23.4, 29.4]], breite: 1, hoehe: 1.8, herkunft: HOEHEN },
        { typ: "nachbarbaum", quelle: "hoehenmodell", sicherheit: 0.66, merkmale: ["nachbar"], mitte: [26, 10], radius: 3.5, hoehe: 10, herkunft: HOEHEN },
        { typ: "gartenhaus", quelle: "hoehenmodell", sicherheit: 0.48, merkmale: [], ring: R(19, 25.5, 22.5, 28.5), hoehe: 2.4, herkunft: HOEHEN },
      ],
    },
  });
}

// Die sechs Gärten der Browser-Tests (Teil A), in dieser Reihenfolge.
export const sechsGaerten = () => [beispielGarten(), leererGarten(), nurGebaeudeGarten(), hofGarten(), schmalerGarten(), vorschlaegeGarten()];

// =========================================================================
// B. Gärten aus dem Entwurf „zeichnen“ – unverändert übernommen (dieselben
//    Zahlen, derselbe feste Zufall), damit die Messungen des Bauplans
//    wiederholbar sind.
// =========================================================================
const Z = ort(451000, 5744500);
// Ein Garten im Speicherformat 5 – geprüft wie aus dem Speicher.
function zGarten({ id, name, grundstueck, amtlich, objekte, geaendert }) {
  return wieGespeichert({
    format: "gruenriss-garten",
    version: 5,
    id,
    name,
    geaendert,
    flurstuecke: [{ id: "DENW00BEISPIEL" + id.slice(-4).toUpperCase() + "FL", info: "Beispiel", lage: name, amtlicheFlaeche: amtlich, ring25832: Z.ringUtm(grundstueck) }],
    objekte,
  });
}
const flaeche = (id, typ, ecken, mehr = {}) => ({ id, typ, art: "flaeche", coords: Z.ring(ecken), ...mehr });
const baum = (id, x, y, r, mehr = {}) => ({ id, typ: "baum", art: "kreis", center: Z.punkt(x, y), radius: r, ...mehr });
const linie = (id, typ, pkte, mehr = {}) => ({ id, typ, art: "linie", coords: pkte.map(([x, y]) => Z.punkt(x, y)), ...mehr });
const rechteck = (x1, y1, x2, y2) => [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];

// Lindenweg 7 (erfunden): rund 790 m², die Straße im Süden. Haus und Garage
// aus dem Kataster, die Hecke aus dem Höhenmodell, der Rest von Hand
// gezeichnet; Vorgarten und Einfahrt sind noch offen. 11 Objekte – mit
// „noch offen“ 12 Etiketten. Mit „emoji: true“ heißt das Staudenbeet
// EMOJI_NAME.
export function lindenwegGarten({ emoji = false } = {}) {
  return zGarten({
    id: "g-beispiel-lindenweg",
    name: "Lindenweg 7 (Beispiel)",
    grundstueck: [[0, 0], [24, 0], [24.6, 33], [0, 32]],
    amtlich: 792,
    geaendert: Date.UTC(2026, 11, 20, 10, 0),
    objekte: [
      flaeche("haus", "haus", rechteck(5, 13, 15, 22), { herkunft: { quelle: "kataster", stand: "2024-10-15", kennung: "DENW00BEISPIELHAUS", art: "Wohnhaus" } }),
      flaeche("garage", "garage", rechteck(17, 12, 20.2, 18.5), { herkunft: { quelle: "kataster", stand: "2024-10-15", kennung: "DENW00BEISPIELGAR", art: "Gebäude zum Parken" } }),
      flaeche("rasen", "rasen", rechteck(0.9, 22.6, 23.4, 31.1)),
      flaeche("terrasse", "terrasse", rechteck(6, 22, 13, 26)),
      flaeche("weg", "weg", rechteck(8.5, 0, 9.7, 13)),
      flaeche("beet", "beet", rechteck(2.2, 29.3, 12.2, 30.9), { name: emoji ? EMOJI_NAME : "Staudenbeet" }),
      baum("apfel", 18, 27.3, 3, { name: "Apfelbaum" }),
      baum("baum-2", 3.6, 25.4, 2),
      { id: "nachbar-1", typ: "nachbarbaum", art: "kreis", center: Z.punkt(26.6, 29), radius: 3.5, herkunft: { quelle: "hoehenmodell", stand: "2024-06-29" } },
      linie("hecke", "hecke", [[0.45, 12], [0.45, 31.5]], { breite: 0.8, hoehe: 1.8, herkunft: { quelle: "hoehenmodell", stand: "2024-06-29" } }),
      linie("zaun", "zaun", [[23.75, 0.4], [24.3, 32.5]]),
    ],
  });
}

// Gärten in beliebiger Größe – gleichmäßig aus einem festen Zufall erzeugt
// (jedes Mal dieselben): Haus, Garage und weitere Gebäude im vorderen
// Drittel, Hecken und Zäune an den Grenzen, Rasen (von Hand) oder
// Rest-Rasen, dazu Beete, Bäume und Nachbarbäume.
function zufallsQuelle(startwert) {
  let a = startwert >>> 0;
  return () => {
    a = (a * 1664525 + 1013904223) >>> 0;
    return a / 4294967296;
  };
}
export function erzeugeGarten({ breite, tiefe, anzahl, startwert = 7, restRasen = false, name }) {
  const z = zufallsQuelle(startwert);
  const zw = (a, b) => a + (b - a) * z();
  const obj = [];
  let n = 0;
  const neu = () => "o-" + ++n;
  const grund = [[0, 0], [breite, 0], [breite + breite * 0.02, tiefe], [0, tiefe * 0.99]];
  const hb = Math.min(12, breite * 0.45), ht = Math.min(11, tiefe * 0.3);
  const hx = breite * 0.15, hy = tiefe * 0.22;
  obj.push(flaeche(neu(), "haus", rechteck(hx, hy, hx + hb, hy + ht), { herkunft: { quelle: "kataster", stand: "2024-10-15", art: "Wohnhaus" } }));
  if (breite > hb + 8) obj.push(flaeche(neu(), "garage", rechteck(hx + hb + 1.5, hy, hx + hb + 4.7, hy + 6.5), { herkunft: { quelle: "kataster", stand: "2024-10-15", art: "Gebäude zum Parken" } }));
  obj.push(flaeche(neu(), "terrasse", rechteck(hx + 1, hy + ht, hx + hb * 0.7, hy + ht + 4)));
  obj.push(flaeche(neu(), "weg", rechteck(hx + hb * 0.45, 0, hx + hb * 0.45 + 1.2, hy)));
  if (anzahl >= 30) {
    obj.push(flaeche(neu(), "gartenhaus", rechteck(breite * 0.75, tiefe * 0.85, breite * 0.75 + 3, tiefe * 0.85 + 2.5)));
    obj.push(flaeche(neu(), "gewaechshaus", rechteck(breite * 0.1, tiefe * 0.85, breite * 0.1 + 4, tiefe * 0.85 + 2.6)));
    obj.push(flaeche(neu(), "stellplatz", rechteck(hx + hb + 1.5, 0, hx + hb + 4.7, hy - 0.5)));
    obj.push(flaeche(neu(), "carport", rechteck(hx + hb + 6, hy, hx + hb + 9, hy + 5.5)));
  }
  if (anzahl >= 100) {
    obj.push(flaeche(neu(), "pool", rechteck(breite * 0.45, tiefe * 0.55, breite * 0.45 + 8, tiefe * 0.55 + 4)));
    obj.push(flaeche(neu(), "ueberdachung", rechteck(hx + 2, hy + ht + 4.5, hx + 7, hy + ht + 8)));
  }
  obj.push(linie(neu(), "hecke", [[0.5, tiefe * 0.2], [0.5, tiefe * 0.97]], { breite: 0.8, hoehe: 1.8 }));
  obj.push(linie(neu(), "zaun", [[breite - 0.4, 0.4], [breite + breite * 0.02 - 0.5, tiefe - 0.6]]));
  if (anzahl >= 30) {
    obj.push(linie(neu(), "hecke", [[1.5, tiefe * 0.985 - 0.6], [breite * 0.6, tiefe * 0.99 - 0.5]], { breite: 1.2, hoehe: 2.5 }));
    obj.push(linie(neu(), "zaun", [[0.3, 0.3], [hx - 0.5, 0.3]]));
  }
  if (!restRasen) obj.push(flaeche(neu(), "rasen", rechteck(1.5, hy + ht + 0.5, breite * 0.98, tiefe * 0.84)));
  let beete = 0;
  while (obj.length < anzahl) {
    const art = z();
    if (art < 0.25 && beete < anzahl * 0.25) {
      const x = zw(1.5, breite - 5), y = zw(hy + ht + 5, tiefe - 3), b = zw(1.2, Math.min(6, breite * 0.25)), t = zw(0.8, 3);
      obj.push(flaeche(neu(), "beet", [[x, y], [x + b, y + zw(-0.3, 0.3)], [x + b, y + t], [x + zw(0, 0.5), y + t]], z() < 0.3 ? { name: "Beet " + (beete + 1) } : {}));
      beete++;
    } else if (art < 0.93) {
      const r = zw(1.2, Math.min(5, breite * 0.12));
      obj.push(baum(neu(), zw(r, breite - r), zw(hy + ht + 4, tiefe - r), r, z() < 0.15 ? { name: "Obstbaum " + n } : {}));
    } else {
      const r = zw(2, 4.5);
      obj.push({ id: neu(), typ: "nachbarbaum", art: "kreis", center: Z.punkt(breite + zw(1.2, 3), zw(tiefe * 0.3, tiefe * 0.95)), radius: r });
    }
  }
  let g = zGarten({
    id: "g-erzeugt-" + breite + "x" + tiefe + "-" + anzahl + (restRasen ? "-rest" : ""),
    name: name || `Testgarten ${breite} × ${tiefe} m`,
    grundstueck: grund,
    amtlich: null,
    geaendert: Date.UTC(2026, 11, 22, 9, 30),
    objekte: obj.slice(0, anzahl - (restRasen ? 1 : 0)),
  });
  if (restRasen) {
    // Der Rest-Rasen füllt, was frei ist (wie „Restfläche als Rasen“)
    const grundLngLat = [[Z.ring(grund)]];
    const mitRest = [...g.objekte, { id: "rest", typ: "rasen", art: "flaeche", rest: true, multi: grundLngLat }];
    g = { ...g, objekte: mitAktuellemRestRasen(mitRest, grundLngLat) };
  }
  return g;
}
export const kleinerGarten = () => erzeugeGarten({ breite: 12, tiefe: 25, anzahl: 12, startwert: 3 });
export const mittlererGarten = () => erzeugeGarten({ breite: 30, tiefe: 40, anzahl: 60, startwert: 5 });
export const grosserGarten = (restRasen = false) => erzeugeGarten({ breite: 95, tiefe: 95, anzahl: 300, startwert: 9, restRasen });

// Riesig: 200 m × 200 m (4 ha), 1000 Objekte, Rest-Rasen – genau wie in
// bauplan/werkzeuge/p7-riesig.mjs.
export const riesigerGarten = () => erzeugeGarten({ breite: 200, tiefe: 200, anzahl: 1000, startwert: 11, restRasen: true });

// Die 35 Gärten, an denen der Bauplan „noch offen“ nachgeprüft hat
// (bauplan/werkzeuge/offen-vergleich.mjs): Lindenweg 7, klein, mittel, groß
// ohne und mit Rest-Rasen und 30 erzeugte Gärten. Rückgabe: [[Name, Garten]].
export function vergleichsGaerten() {
  const liste = [
    ["Lindenweg 7", lindenwegGarten()],
    ["klein", kleinerGarten()],
    ["mittel", mittlererGarten()],
    ["groß", grosserGarten(false)],
    ["groß mit Rest-Rasen", grosserGarten(true)],
  ];
  for (let s = 11; s <= 40; s++) {
    const breite = 10 + (s * 7) % 40, tiefe = 15 + (s * 11) % 45;
    liste.push([`erzeugt ${breite}×${tiefe} m (${s})`, erzeugeGarten({ breite, tiefe, anzahl: 8 + (s % 25), startwert: s })]);
  }
  return liste;
}

// =========================================================================
// C. Garten aus dem Entwurf „einbau“: 95 m × 95 m, 301 Objekte – 100 Bäume,
//    100 kleine Flächen, 100 Linien und ein Rest-Rasen mit 100 Löchern.
// =========================================================================
export function lochGarten() {
  const G = ort(452000, 5744500);
  const viele = [];
  for (let i = 0; i < 100; i++) {
    viele.push({ id: "b" + i, typ: "baum", art: "kreis", center: G.punkt(5 + (i % 10) * 9, 5 + Math.floor(i / 10) * 9), radius: 2.5 });
  }
  for (let i = 0; i < 100; i++) {
    const x = 1 + (i % 10) * 9.4, y = 1 + Math.floor(i / 10) * 9.4;
    viele.push({ id: "f" + i, typ: i % 3 ? "beet" : "terrasse", art: "flaeche", coords: G.ring(R(x, y, x + 3, y + 2)) });
  }
  for (let i = 0; i < 100; i++) {
    const x = 1 + (i % 10) * 9.4, y = Math.floor(i / 10) * 9.4;
    viele.push({ id: "l" + i, typ: i % 2 ? "hecke" : "zaun", art: "linie", coords: [G.punkt(x, y + 4), G.punkt(x + 3, y + 6), G.punkt(x + 6, y + 4)] });
  }
  const garten = wieGespeichert({
    format: "gruenriss-garten", version: 5, id: "g-loecher", name: "Lochweg 1", geaendert: Date.UTC(2026, 11, 19, 12),
    flurstuecke: [{ id: "BEISPIEL-LOECHER-1", info: "", lage: "Lochweg 1", amtlicheFlaeche: 9025, ring25832: G.ringUtm(R(0, 0, 95, 95)) }],
    objekte: viele,
  });
  return mitRestRasen(garten);
}

// =========================================================================
// D. Weitere Sonderfälle
// =========================================================================

// Ein Garten in Metern an einem frei gewählten Ort – für die Sonderfälle.
function kleinGarten(G, { id, name, grundstueck, amtlich = null, objekte = [], flurstueckMehr = {}, mehr = {} }) {
  return wieGespeichert({
    format: "gruenriss-garten", version: 5, id, name, geaendert: Date.UTC(2026, 11, 20, 10),
    flurstuecke: [{ id: "BEISPIEL-" + id.toUpperCase(), info: "", lage: name, amtlicheFlaeche: amtlich, ring25832: G.ringUtm(grundstueck), ...flurstueckMehr }],
    objekte,
    ...mehr,
  });
}
const gedreht = (ecken, [cx, cy], grad) => {
  const w = (grad * Math.PI) / 180, c = Math.cos(w), s = Math.sin(w);
  return ecken.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]);
};

// Ein Haus in L-Form aus dem Kataster, um 30° gedreht (wie ein Haus, das
// schräg zur Straße steht), auf einem schrägen Grundstück.
export const L_HAUS_ECKEN = gedreht([[8, 8], [20, 8], [20, 14], [14, 14], [14, 20], [8, 20]], [14, 14], 30);
export function lHausGarten() {
  const G = ort(452400, 5744500);
  return kleinGarten(G, {
    id: "g-lhaus", name: "Winkelweg 4",
    grundstueck: gedreht(R(0, 0, 28, 30), [14, 15], 12),
    objekte: [
      { id: "lhaus", typ: "haus", art: "flaeche", coords: G.ring(L_HAUS_ECKEN), herkunft: KATASTER("DENWBEISPIEL0501", "Wohnhaus") },
      { id: "beet", typ: "beet", art: "flaeche", coords: G.ring(gedreht(R(2, 24, 10, 27), [14, 15], 12)) },
    ],
  });
}

// Eine „über Kreuz“ angetippte Fläche: die Ecken eines 10 m × 10 m großen
// Quadrats in der Reihenfolge links unten, rechts oben, rechts unten,
// links oben – zwei Dreiecke, die sich in der Mitte berühren (50 m²).
export function kreuzGarten() {
  const G = ort(452600, 5744500);
  return kleinGarten(G, {
    id: "g-kreuz", name: "Kreuzweg 2", grundstueck: R(0, 0, 20, 20),
    objekte: [{ id: "kreuz", typ: "beet", art: "flaeche", coords: G.ring([[5, 5], [15, 15], [15, 5], [5, 15]]) }],
  });
}

// Ein alter Plan aus der ersten Version, übernommen, aber noch ohne Umriss
// des Flurstücks (den holt erst „Weiter planen“ vom Kataster).
export function alterPlanOhneUmriss() {
  const G = ort(452800, 5744500);
  const g = kleinGarten(G, {
    id: "g-alt", name: "Altweg 1", grundstueck: R(0, 0, 20, 20),
    objekte: [{ id: "a1", typ: "beet", art: "flaeche", coords: G.ring(R(2, 2, 6, 5)) }],
  });
  return { ...g, flurstuecke: g.flurstuecke.map((f) => ({ ...f, ring25832: null })) };
}

// Ein Garten mit Objekten weit weg vom Grundstück (5 km östlich – ein
// Fehler in den Daten): „anzahl“ solche Bäume, dazu ein Beet auf dem
// Grundstück.
export function fernerGarten(anzahl = 1) {
  const G = ort(453000, 5744500);
  const fern = Array.from({ length: anzahl }, (_, i) => ({ id: "fern-" + (i + 1), typ: "baum", art: "kreis", center: G.punkt(5000 + i * 10, 10), radius: 2 }));
  return kleinGarten(G, {
    id: "g-fern-" + anzahl, name: "Fernweg 1", grundstueck: R(0, 0, 30, 20),
    objekte: [{ id: "beet", typ: "beet", art: "flaeche", coords: G.ring(R(2, 2, 8, 6)) }, ...fern],
  });
}

// Ein Grundstück bei Aachen und eins bei Höxter (nur Koordinaten, keine
// Adressen) – am West- und am Ostrand von NRW, wo Gitter-Nord am weitesten
// bzw. andersherum vom geografischen Nord abweicht. Je ein Haus und ein Baum.
export const AACHEN = [6.0839, 50.7753]; // [Länge, Breite]
export const HOEXTER = [9.3836, 51.7735];
function randGarten(id, name, [laenge, breite]) {
  const [ost, nord] = umrechner.forward([laenge, breite]);
  const G = ort(Math.round(ost) - 15, Math.round(nord) - 10);
  return kleinGarten(G, {
    id, name, grundstueck: R(0, 0, 30, 20), amtlich: 600,
    objekte: [
      { id: "haus", typ: "haus", art: "flaeche", coords: G.ring(R(4, 4, 14, 12)) },
      { id: "baum", typ: "baum", art: "kreis", center: G.punkt(22, 14), radius: 3 },
      { id: "zaun", typ: "zaun", art: "linie", coords: [G.punkt(0.2, 0.2), G.punkt(29.8, 0.2)] },
    ],
  });
}
export const aachenGarten = () => randGarten("g-aachen", "Westrand 1", AACHEN);
export const hoexterGarten = () => randGarten("g-hoexter", "Ostrand 1", HOEXTER);

// Zum Antippen (P11): 30 m × 24 m. Ein Zaun läuft bei x = 20 von Süden nach
// Norden – an der Ostkante eines Beets (x 14…20, y 2…8) und eines Rasens
// (x 4…20, y 10…22). Auf dem Rasen ein Baum und, quer über den Rasen bei
// y = ANTIPP_HECKE_Y, eine Hecke (ohne Angabe ihrer Breite: 0,8 m). Östlich
// des Zauns ist noch alles offen.
export const ANTIPP_ORT = ort(453200, 5744500);
export const ANTIPP_HECKE_Y = 21;
export function antippGarten() {
  const G = ANTIPP_ORT;
  return kleinGarten(G, {
    id: "g-antippen", name: "Tippweg 3", grundstueck: R(0, 0, 30, 24),
    objekte: [
      { id: "rasen", typ: "rasen", art: "flaeche", coords: G.ring(R(4, 10, 20, 22)) },
      { id: "beet", typ: "beet", art: "flaeche", coords: G.ring(R(14, 2, 20, 8)) },
      { id: "baum", typ: "baum", art: "kreis", center: G.punkt(10, 16), radius: 2.5 },
      { id: "zaun", typ: "zaun", art: "linie", coords: [G.punkt(20, 0.5), G.punkt(20, 23.5)] },
      { id: "hecke", typ: "hecke", art: "linie", coords: [G.punkt(1, ANTIPP_HECKE_Y), G.punkt(19, ANTIPP_HECKE_Y)] },
    ],
  });
}

// Für die Etiketten (P12) – jede Zahl genau so angelegt, wie sie auf dem
// Etikett stehen soll: Grundstück 20 m × 23 m = 460 m²; Terrasse 7 × 4 =
// 28 m², Kräuterbeet 4 × 3 = 12 m², Weg 2 × 4 = 8 m², der Rest-Rasen also
// 460 − 48 = 412 m²; zwei Bäume mit 3 m Radius (einer ohne, einer mit
// Namen), ein Nachbarbaum mit 3,5 m Radius, ein Zaun 22,6 + 9,5 = 32,1 m
// lang, eine Thujahecke 9 m.
export function etikettGarten() {
  const G = ort(453400, 5744500);
  const garten = kleinGarten(G, {
    id: "g-etiketten", name: "Etikettweg 1", grundstueck: R(0, 0, 20, 23), amtlich: 460,
    objekte: [
      { id: "terrasse", typ: "terrasse", art: "flaeche", coords: G.ring(R(2, 2, 9, 6)) },
      { id: "kraeuter", typ: "beet", art: "flaeche", name: "Kräuterbeet", coords: G.ring(R(11, 2, 15, 5)) },
      { id: "weg", typ: "weg", art: "flaeche", coords: G.ring(R(16, 2, 18, 6)) },
      { id: "baum", typ: "baum", art: "kreis", center: G.punkt(5, 15), radius: 3 },
      { id: "apfel", typ: "baum", art: "kreis", name: "Apfelbaum", center: G.punkt(14, 15), radius: 3 },
      { id: "nachbar", typ: "nachbarbaum", art: "kreis", center: G.punkt(22, 12), radius: 3.5 },
      { id: "zaun", typ: "zaun", art: "linie", coords: [G.punkt(0.2, 0.2), G.punkt(0.2, 22.8), G.punkt(9.7, 22.8)] },
      { id: "thuja", typ: "hecke", art: "linie", name: "Thujahecke", coords: [G.punkt(10.5, 22.6), G.punkt(19.5, 22.6)], breite: 0.9, hoehe: 1.8 },
    ],
  });
  return mitRestRasen(garten);
}

// Objekte mit kaputten Zahlen – nicht über bereinigeGarten (das ließe sie
// gar nicht erst herein). So etwas kann nur ein von Hand zusammengesetzter
// Garten haben; der Plan soll es trotzdem überstehen und zählen.
export function kaputterGarten(anzahlKaputt = 1) {
  const g = fernerGarten(0);
  const kaputt = [
    { id: "kaputt-1", typ: "baum", art: "kreis", center: [8.3, Number.NaN], radius: 2 },
    { id: "kaputt-2", typ: "beet", art: "flaeche", coords: [[8.3, 51.8], [Infinity, 51.8], [8.3001, 51.8001], [8.3, 51.8]] },
    { id: "kaputt-3", typ: "zaun", art: "linie", coords: [[8.3, 51.8]] },
  ].slice(0, anzahlKaputt);
  return { ...g, id: "g-kaputt-" + anzahlKaputt, objekte: [...g.objekte, ...kaputt] };
}

// =========================================================================
// E. Gärten aus der Prüfung D (Funde behoben – je Fund ein Garten, an dem
//    die Prüfung ohne die Behebung scheitert)
// =========================================================================

// Grundstücke mit Innenecken: eine Nische im Norden (6 m × 6 m), eine
// Treppe mit Stufen von 5 m, ein Versatz an einer Ecke (3 m × 3 m). An einer
// Innenecke stießen die Seitenlängen zweier kurzer Seiten früher in der Ecke
// zusammen (Fund „Seitenlängen überdecken sich“). Je ein Beet, damit der
// Garten nicht leer ist.
export const INNENECKEN = {
  nische: { name: "Nischenweg 1", ecken: [[0, 0], [30, 0], [30, 30], [18, 30], [18, 24], [12, 24], [12, 30], [0, 30]] },
  treppe: { name: "Treppenweg 2", ecken: [[0, 0], [25, 0], [25, 5], [20, 5], [20, 10], [15, 10], [15, 15], [10, 15], [10, 20], [0, 20]] },
  versatz: { name: "Versatzweg 3", ecken: [[0, 0], [30, 0], [30, 27], [27, 27], [27, 30], [0, 30]] },
};
export function inneneckenGarten(art = "nische") {
  const G = ort(452400, 5744200);
  const { name, ecken } = INNENECKEN[art];
  return kleinGarten(G, {
    id: "g-innenecken-" + art, name, grundstueck: ecken,
    objekte: [{ id: "beet", typ: "beet", art: "flaeche", name: "Gemüsebeet", coords: G.ring(R(3, 3, 9, 6)) }],
  });
}

// Seitenlängen wie auf der Karte (Fund „gerade liegende Zwischenpunkte“):
// (1) ein Flurstück 30 m × 20 m mit einem Grenzpunkt mitten auf der
//     Südseite – 12 m vom Westen, „versatz“ Meter nach Norden verschoben
//     (0: genau auf der Geraden). Die Karte bemaßt „12 m“ und „18 m“.
// (2) zwei Flurstücke je 15 m × 20 m nebeneinander: Die Karte bemaßt die
//     Straßenseite als „15 m“ und „15 m“.
export function zwischenpunktGarten(versatz = 0) {
  const G = ort(452500, 5744200);
  return kleinGarten(G, {
    id: "g-zwischenpunkt-" + String(versatz).replace(".", "-"), name: "Grenzpunktweg 1",
    grundstueck: [[0, 0], [12, versatz], [30, 0], [30, 20], [0, 20]],
    objekte: [{ id: "beet", typ: "beet", art: "flaeche", coords: G.ring(R(3, 8, 9, 12)) }],
  });
}
export function zweiFlurstueckeGarten() {
  const G = ort(452600, 5744200);
  return wieGespeichert({
    format: "gruenriss-garten", version: 5, id: "g-zwei-flurstuecke", name: "Doppelweg 4", geaendert: Date.UTC(2026, 11, 20, 10),
    flurstuecke: [
      { id: "BEISPIEL-ZWEI-1", info: "", lage: "Doppelweg 4", amtlicheFlaeche: 300, ring25832: G.ringUtm(R(0, 0, 15, 20)) },
      { id: "BEISPIEL-ZWEI-2", info: "", lage: "Doppelweg 4", amtlicheFlaeche: 300, ring25832: G.ringUtm(R(15, 0, 30, 20)) },
    ],
    objekte: [{ id: "beet", typ: "beet", art: "flaeche", coords: G.ring(R(3, 8, 9, 12)) }],
  });
}

// Was in die Umgebung zählt (Fund „Testlücken“, P8): ein Grundstück
// 30 m × 20 m, ein Baum 40 m östlich davon (weiter als die 15 m der
// Umgebung – er kommt nicht aufs Blatt) und ein Zaun, der 100 m weit nach
// Osten läuft (er ist auf dem Blatt, zieht den Rahmen aber nur bis an den
// Rand der Umgebung: 15 m + 1 m Rand).
export function umgebungGarten() {
  const G = ort(453600, 5744500);
  return kleinGarten(G, {
    id: "g-umgebung", name: "Umgebungsweg 1", grundstueck: R(0, 0, 30, 20),
    objekte: [
      { id: "beet", typ: "beet", art: "flaeche", coords: G.ring(R(2, 2, 8, 6)) },
      { id: "baum-40m", typ: "baum", art: "kreis", center: G.punkt(72, 10), radius: 2 },
      { id: "zaun-100m", typ: "zaun", art: "linie", coords: [G.punkt(5, 10), G.punkt(105, 10)] },
    ],
  });
}

// Namen in anderen Schriften (Fund „Zeichen außerhalb der Breiten-Tabelle“):
// eine Reihe schmaler Beete (1,6 m × 6 m, je 0,6 m Abstand) auf einem
// Rasen, die Beete mit Namen auf Russisch, Chinesisch oder mit Ziffern im
// Kästchen („1️⃣“). Wie in der Prüfung D (r9): Mit chinesischen Namen
// überdeckten sich am iPhone 13 die Etiketten im Browser.
export const NAMEN_IN_SCHRIFTEN = {
  russisch: ["Огород у забора", "Клубника и мята", "Малина у сарая", "Укроп и петрушка", "Цветы для мамы", "Огурцы и томаты"],
  chinesisch: ["玫瑰花坛和菜园", "黄瓜和西红柿园", "草莓和薄荷花坛", "奶奶的小菜园子", "葱和香菜花坛区", "妈妈的花园一角"],
  tasten: ["Beet 1️⃣2️⃣3️⃣", "Beet 4️⃣5️⃣6️⃣", "Beet 7️⃣8️⃣9️⃣", "Beet #️⃣*️⃣0️⃣", "Beet 🔟🔟", "Beet 1️⃣🔟"],
};
export function namenGarten(sprache = "chinesisch") {
  const G = ort(452800, 5744300);
  const objekte = NAMEN_IN_SCHRIFTEN[sprache].map((name, i) => ({ id: "beet-" + (i + 1), typ: "beet", art: "flaeche", name, coords: G.ring(R(2 + i * 2.2, 6, 3.6 + i * 2.2, 12)) }));
  objekte.push({ id: "rasen", typ: "rasen", art: "flaeche", coords: G.ring(R(0, 0, 24, 18)) });
  return kleinGarten(G, { id: "g-namen-" + sprache, name: "Namensweg " + { russisch: 1, chinesisch: 2, tasten: 3 }[sprache], grundstueck: R(0, 0, 24, 18), objekte });
}
