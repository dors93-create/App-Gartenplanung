// =========================================================================
// Erfundene Beispielgärten für die Vorschau der Planansicht (Schritt 3)
// -------------------------------------------------------------------------
// Alle Gärten sind ausgedacht. Sie liegen – wie die Probegärten der
// Browser-Tests (tests/zeichnen.test.cjs) – auf einem erfundenen Grundstück
// bei Rheda-Wiedenbrück im Messnetz des Katasters (UTM32, EPSG:25832).
// Keine echten Adressen, keine privaten Daten.
//
// Beschrieben wird jeder Garten in Metern auf seinem Grundstück:
// x nach Osten, y nach Norden, (0, 0) = Südwest-Ecke. Daraus entsteht ein
// Garten im echten Speicherformat 5 (src/gaerten.js): das Flurstück mit
// ring25832, die Objekte in [Länge, Breite] wie im Editor. Der neue Typ
// „nachbarbaum“ (Schritt 2) ist schon dabei – als Kreis wie ein Baum.
//
// Geprüft wird jeder Garten mit bereinigeGarten aus src/gaerten.js (genau
// so liest die App ihn aus dem Speicher). Den Rest-Rasen und den noch
// offenen Rest rechnet freieFlaeche aus src/bilanz.js, die Zahlen der
// Flächenbilanz berechneBilanz – dieselben Bausteine wie im Editor.
// Diese Datei ändert nichts in ist3, sie liest nur.
// =========================================================================

const IST3 = "/tmp/claude-0/s/097523609901/scratchpad/ist3";
import proj4 from "proj4";
import polygonClipping from "polygon-clipping";
const { bereinigeGarten } = await import(IST3 + "/src/gaerten.js");
const { freieFlaeche, berechneBilanz, linienLaengen } = await import(IST3 + "/src/bilanz.js");

// Dieselbe Umrechnung wie in src/messen.js
proj4.defs("EPSG:25832", "+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs");
const umrechner = proj4("EPSG:4326", "EPSG:25832");

// Rechteck aus zwei Ecken (links unten, rechts oben) als offener Ring
const R = (x1, y1, x2, y2) => [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];
// Ellipse als Ring (für Teich und Pool)
const ellipse = (cx, cy, rx, ry, n = 18) =>
  Array.from({ length: n }, (_, i) => [cx + rx * Math.cos((2 * Math.PI * i) / n), cy + ry * Math.sin((2 * Math.PI * i) / n)]);

// Ein Garten in Metern -> Garten im Speicherformat 5
function baueGarten(g) {
  const [ost0, nord0] = g.ursprung;
  const utm = ([x, y]) => [ost0 + x, nord0 + y];
  const lngLat = (p) => {
    const [lng, lat] = umrechner.inverse(utm(p));
    // 8 Nachkommastellen (gut 1 mm) – wie es in der App etwa ankommt
    return [Math.round(lng * 1e8) / 1e8, Math.round(lat * 1e8) / 1e8];
  };
  const geschlossen = (ring) => [...ring, ring[0]];

  const flurstuecke = g.flurstuecke.map((f, i) => ({
    id: `BEISPIEL-${g.id}-${i + 1}`,
    info: `Flurstück ${i + 1}, Flur 1, Gemarkung Beispiel`,
    lage: g.lage,
    amtlicheFlaeche: f.amtlich,
    // ring25832: geschlossen, ganze Zentimeter
    ring25832: geschlossen(f.ring).map(utm).map(([e, n]) => [Math.round(e * 100) / 100, Math.round(n * 100) / 100]),
  }));

  const objekte = g.objekte.map((o, i) => {
    const { ring, linie, mitte, radius, ...rest } = o;
    const id = o.id || `${g.id}-${i + 1}`;
    if (ring) return { id, art: "flaeche", ...rest, coords: geschlossen(ring).map(lngLat) };
    if (linie) return { id, art: "linie", ...rest, coords: linie.map(lngLat) };
    return { id, art: "kreis", ...rest, center: lngLat(mitte), radius };
  });

  const roh = {
    format: "gruenriss-garten",
    version: 5,
    id: "g-" + g.id,
    name: g.name,
    geaendert: g.geaendert,
    flurstuecke,
    objekte,
  };
  if (g.vorschlaege) {
    roh.vorschlaege = {
      stand: g.vorschlaege.stand,
      genau: "fein",
      offen: g.vorschlaege.offen.map((v, i) => {
        const { ring, linie, mitte, radius, quelle, sicherheit, merkmale, ...rest } = v;
        let objekt;
        if (ring) objekt = { art: "flaeche", ...rest, coords: geschlossen(ring).map(lngLat) };
        else if (linie) objekt = { art: "linie", ...rest, coords: linie.map(lngLat) };
        else objekt = { art: "kreis", ...rest, center: lngLat(mitte), radius };
        return { id: `v-${g.id}-${i + 1}`, rang: i + 1, quelle, sicherheit, merkmale, objekt, ort: objekt.center || objekt.coords[0] };
      }),
      erledigt: [],
    };
  }

  // Genau so liest die App einen Garten (src/gaerten.js)
  const garten = bereinigeGarten(roh);
  if (!garten) throw new Error("bereinigeGarten lehnt den Beispielgarten ab: " + g.id);
  if (garten.verworfen) throw new Error(`${g.id}: ${garten.verworfen} Objekt(e) verworfen`);
  delete garten.verworfen;

  // Das Grundstück als Form in [Länge, Breite] (alle Flurstücke vereint)
  const grundstueck = polygonClipping.union(...flurstuecke.map((f) => [f.ring25832.map((p) => {
    const [lng, lat] = umrechner.inverse(p);
    return [lng, lat];
  })]));

  // Rest-Rasen: „Grundstück minus alle anderen Flächen“ (wie im Editor)
  if (g.restRasen) {
    const frei = freieFlaeche(grundstueck, garten.objekte);
    garten.objekte.push({ id: `${g.id}-rest`, typ: "rasen", art: "flaeche", rest: true, multi: frei });
  }

  // Gesamtfläche wie die App (aus ring25832, Gaußsche Trapezformel)
  const ringQm = (r) => Math.abs(r.reduce((s, p, i) => (i ? s + (r[i - 1][0] * p[1] - p[0] * r[i - 1][1]) : 0), 0)) / 2;
  const gesamtQm = flurstuecke.reduce((s, f) => s + ringQm(f.ring25832), 0);

  // Was die Planansicht zusätzlich braucht – im Editor rechnet sie es selbst
  // (src/bilanz.js). Hier vorab, damit die Vorschau ohne Bibliotheken läuft.
  const offen = freieFlaeche(grundstueck, garten.objekte);
  const bilanz = berechneBilanz(grundstueck, garten.objekte, Math.round(gesamtQm));
  const laengen = linienLaengen(garten.objekte);

  // Nachbarhäuser: NICHT im Garten gespeichert. In der App kämen sie beim
  // Öffnen des Plans vom Kataster (holeGebaeude mit Rand, src/bestand.js).
  const nachbarhaeuser = (g.nachbarhaeuser || []).map((ring) => geschlossen(ring).map(lngLat));

  return { garten, zusatz: { grundstueck, offen, bilanz, laengen, gesamtQm, nachbarhaeuser } };
}

// Herkünfte, wie die App sie speichert
const KATASTER = (kennung, art) => ({ quelle: "kataster", stand: "2024-10-15", kennung, art });
const HOEHEN = { quelle: "hoehenmodell", stand: "2024-06-29" };

// -------------------------------------------------------------------------
// 1. Der Beispielgarten: fast alles, was ein Bestandsplan zeigen soll
//    22 m × 38 m (836 m²), Straße im Süden. Der Vorgarten ist noch offen.
// -------------------------------------------------------------------------
const beispiel = {
  id: "beispiel", name: "Probeweg 5", lage: "Probeweg 5", geaendert: Date.UTC(2026, 11, 20, 10),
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
    { typ: "beet", name: "Gemüsebeet", ring: R(12, 27, 20, 31) },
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
  nachbarhaeuser: [R(-12, 5, -3, 15), R(25, 4, 35, 13), R(-9, 26, -4, 30)],
};

// -------------------------------------------------------------------------
// 2. Ein leerer Garten (alle Objekte wieder gelöscht)
// -------------------------------------------------------------------------
const leer = {
  id: "leer", name: "Probeweg 7", lage: "Probeweg 7", geaendert: Date.UTC(2026, 11, 18, 9),
  ursprung: [451300, 5744700],
  flurstuecke: [{ ring: R(0, 0, 18, 30), amtlich: 540 }],
  objekte: [],
};

// -------------------------------------------------------------------------
// 3. Nur Gebäude („Automatisch erfassen“, sonst noch nichts)
// -------------------------------------------------------------------------
const nurGebaeude = {
  id: "gebaeude", name: "Probeweg 9", lage: "Probeweg 9", geaendert: Date.UTC(2026, 11, 22, 16),
  ursprung: [451400, 5744700],
  flurstuecke: [{ ring: [[0, 0], [20, 0], [20.6, 32], [0, 32]], amtlich: 650 }],
  objekte: [
    { typ: "haus", ring: R(3, 6, 13, 16), herkunft: KATASTER("DENWBEISPIEL0101", "Wohnhaus") },
    { typ: "carport", ring: R(14.5, 3, 19.5, 9), herkunft: KATASTER("DENWBEISPIEL0102", "Carport") },
    { typ: "gartenhaus", ring: R(15, 26, 19, 30), herkunft: KATASTER("DENWBEISPIEL0103", "Gebäude zur Freizeitgestaltung") },
  ],
};

// -------------------------------------------------------------------------
// 4. Ein großes Grundstück (Hof mit Obstwiese, zwei Flurstücke, gut 1 ha)
// -------------------------------------------------------------------------
const obstbaeume = [];
for (let r = 0; r < 4; r++) {
  for (let s = 0; s < 6; s++) {
    if (r === 3 && s > 3) continue;
    obstbaeume.push({ typ: "baum", mitte: [58 + s * 10 + (r % 2) * 4, 18 + r * 11], radius: 3 + ((r + s) % 3) * 0.4, hoehe: 6 + ((r * s) % 4), herkunft: HOEHEN });
  }
}
const gross = {
  id: "gross", name: "Hofweg 2", lage: "Hofweg 2", geaendert: Date.UTC(2026, 11, 15, 14),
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
  nachbarhaeuser: [R(-22, 28, -6, 42), R(60, 80, 78, 92)],
};

// -------------------------------------------------------------------------
// 5. Ein schmales Grundstück (Reihenhausgarten, 6 m × 34 m)
// -------------------------------------------------------------------------
const schmal = {
  id: "schmal", name: "Probeweg 11", lage: "Probeweg 11", geaendert: Date.UTC(2026, 11, 21, 8),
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
  nachbarhaeuser: [R(-6, 4, 0, 14), R(6, 4, 12, 14)],
};

// -------------------------------------------------------------------------
// 6. Ein Garten mit offenen Vorschlägen aus Schritt 2 (noch nicht geprüft)
// -------------------------------------------------------------------------
const mitVorschlaegen = {
  id: "vorschlaege", name: "Probeweg 13", lage: "Probeweg 13", geaendert: Date.UTC(2026, 11, 23, 11),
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
};

export const BESCHREIBUNGEN = [beispiel, leer, nurGebaeude, gross, schmal, mitVorschlaegen];

// Alle Beispielgärten im Speicherformat 5 – mit den Zusätzen der Planansicht
export function alleBeispielgaerten() {
  return BESCHREIBUNGEN.map(baueGarten);
}
