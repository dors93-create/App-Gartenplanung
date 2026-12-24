// =========================================================================
// Erfundene Beispielgärten für das Planblatt (Tests, Bildschirmfotos,
// Messungen) – keine echten Daten
// -------------------------------------------------------------------------
// Alle Gärten werden in Metern beschrieben – im Messnetz des Katasters
// (UTM32), von einem frei gewählten Punkt aus, wie in tests/messen.test.mjs –
// und für den Garten in Grad umgerechnet (so speichert sie auch der Editor).
// Jeder Garten läuft durch bereinigeGarten (gaerten.js) – genau wie ein
// Garten, der aus dem Speicher kommt.
// =========================================================================
import proj4 from "proj4";
import { bereinigeGarten } from "../../src/gaerten.js";
import { mitAktuellemRestRasen } from "../../src/bilanz.js";

proj4.defs("EPSG:25832", "+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs");
export const OST0 = 451000, NORD0 = 5744500;

// Meter (x nach Osten, y nach Norden) -> [Länge, Breite] bzw. UTM
export const punkt = (x, y) => proj4("EPSG:25832", "EPSG:4326", [OST0 + x, NORD0 + y]);
export const utm = (x, y) => [OST0 + x, NORD0 + y];
export const ring = (ecken) => [...ecken.map(([x, y]) => punkt(x, y)), punkt(ecken[0][0], ecken[0][1])];
export const ringUtm = (ecken) => [...ecken.map(([x, y]) => utm(x, y)), utm(ecken[0][0], ecken[0][1])];
export const rechteck = (x1, y1, x2, y2) => [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];

// Ein Garten im Speicherformat 5 – geprüft wie aus dem Speicher.
function garten({ id, name, grundstueck, amtlich, objekte, geaendert, flurstuecke }) {
  const daten = {
    format: "gruenriss-garten",
    version: 5,
    id,
    name,
    geaendert,
    flurstuecke: flurstuecke || [{ id: "DENW00BEISPIEL" + id.slice(-4).toUpperCase() + "FL", info: "Beispiel", lage: name, amtlicheFlaeche: amtlich, ring25832: ringUtm(grundstueck) }],
    objekte,
  };
  const g = bereinigeGarten(daten);
  if (!g) throw new Error("Beispielgarten ungültig: " + id);
  return g;
}
const flaeche = (id, typ, ecken, mehr = {}) => ({ id, typ, art: "flaeche", coords: ring(ecken), ...mehr });
const baum = (id, x, y, r, mehr = {}) => ({ id, typ: "baum", art: "kreis", center: punkt(x, y), radius: r, ...mehr });
const linie = (id, typ, pkte, mehr = {}) => ({ id, typ, art: "linie", coords: pkte.map(([x, y]) => punkt(x, y)), ...mehr });

// -------------------------------------------------------------------------
// Der Beispielgarten für die Bildschirmfotos (Lindenweg 7 ist erfunden):
// ein Grundstück von rund 790 m², die Straße im Süden. Haus und Garage
// stammen aus dem Kataster, die Hecke aus dem Höhenmodell, der Rest ist von
// Hand gezeichnet. Vorgarten und Einfahrt sind noch nicht erfasst – dort
// bleibt der „noch offene“ Rest.
// -------------------------------------------------------------------------
export const BEISPIEL_GRUNDSTUECK = [[0, 0], [24, 0], [24.6, 33], [0, 32]];
export function beispielGarten() {
  return garten({
    id: "g-beispiel-lindenweg",
    name: "Lindenweg 7 (Beispiel)",
    grundstueck: BEISPIEL_GRUNDSTUECK,
    amtlich: 792,
    geaendert: Date.UTC(2026, 11, 20, 10, 0),
    objekte: [
      flaeche("haus", "haus", rechteck(5, 13, 15, 22), { herkunft: { quelle: "kataster", stand: "2024-10-15", kennung: "DENW00BEISPIELHAUS", art: "Wohnhaus" } }),
      flaeche("garage", "garage", rechteck(17, 12, 20.2, 18.5), { herkunft: { quelle: "kataster", stand: "2024-10-15", kennung: "DENW00BEISPIELGAR", art: "Gebäude zum Parken" } }),
      flaeche("rasen", "rasen", rechteck(0.9, 22.6, 23.4, 31.1)),
      flaeche("terrasse", "terrasse", rechteck(6, 22, 13, 26)),
      flaeche("weg", "weg", rechteck(8.5, 0, 9.7, 13)),
      flaeche("beet", "beet", rechteck(2.2, 29.3, 12.2, 30.9), { name: "Staudenbeet" }),
      baum("apfel", 18, 27.3, 3, { name: "Apfelbaum" }),
      baum("baum-2", 3.6, 25.4, 2),
      { id: "nachbar-1", typ: "nachbarbaum", art: "kreis", center: punkt(26.6, 29), radius: 3.5, herkunft: { quelle: "hoehenmodell", stand: "2024-06-29" } },
      linie("hecke", "hecke", [[0.45, 12], [0.45, 31.5]], { breite: 0.8, hoehe: 1.8, herkunft: { quelle: "hoehenmodell", stand: "2024-06-29" } }),
      linie("zaun", "zaun", [[23.75, 0.4], [24.3, 32.5]]),
    ],
  });
}
// Zwei Nachbarhäuser zur Orientierung (Ringe in UTM)
export function beispielUmgebung() {
  return [{ ring25832: ringUtm(rechteck(-14, 12, -4, 21)) }, { ring25832: ringUtm(rechteck(29.5, 13, 39.5, 23)) }];
}

// -------------------------------------------------------------------------
// Gärten in drei Größen für die Messung der Rechenzeit – gleichmäßig aus
// einem festen Zufall erzeugt (jedes Mal dieselben):
//   klein   12 m × 25 m, 12 Objekte
//   mittel  30 m × 40 m, 60 Objekte
//   groß    95 m × 95 m, 300 Objekte (mit oder ohne Rest-Rasen)
// -------------------------------------------------------------------------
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
  // Haus, Garage und weitere Gebäude im vorderen Drittel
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
  // Hecken und Zäune an den Grenzen
  obj.push(linie(neu(), "hecke", [[0.5, tiefe * 0.2], [0.5, tiefe * 0.97]], { breite: 0.8, hoehe: 1.8 }));
  obj.push(linie(neu(), "zaun", [[breite - 0.4, 0.4], [breite + breite * 0.02 - 0.5, tiefe - 0.6]]));
  if (anzahl >= 30) {
    obj.push(linie(neu(), "hecke", [[1.5, tiefe * 0.985 - 0.6], [breite * 0.6, tiefe * 0.99 - 0.5]], { breite: 1.2, hoehe: 2.5 }));
    obj.push(linie(neu(), "zaun", [[0.3, 0.3], [hx - 0.5, 0.3]]));
  }
  // Rasen (von Hand) oder Rest-Rasen – dazu Beete und Bäume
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
      obj.push({ id: neu(), typ: "nachbarbaum", art: "kreis", center: punkt(breite + zw(1.2, 3), zw(tiefe * 0.3, tiefe * 0.95)), radius: r });
    }
  }
  let g = garten({
    id: "g-erzeugt-" + breite + "x" + tiefe + "-" + anzahl + (restRasen ? "-rest" : ""),
    name: name || `Testgarten ${breite} × ${tiefe} m`,
    grundstueck: grund,
    amtlich: null,
    geaendert: Date.UTC(2026, 11, 22, 9, 30),
    objekte: obj.slice(0, anzahl - (restRasen ? 1 : 0)),
  });
  if (restRasen) {
    // Der Rest-Rasen füllt, was frei ist (wie „Restfläche als Rasen“)
    const grundLngLat = [[ring(grund)]];
    const mitRest = [...g.objekte, { id: "rest", typ: "rasen", art: "flaeche", rest: true, multi: grundLngLat }];
    g = { ...g, objekte: mitAktuellemRestRasen(mitRest, grundLngLat) };
  }
  return g;
}
export const kleinerGarten = () => erzeugeGarten({ breite: 12, tiefe: 25, anzahl: 12, startwert: 3 });
export const mittlererGarten = () => erzeugeGarten({ breite: 30, tiefe: 40, anzahl: 60, startwert: 5 });
export const grosserGarten = (restRasen = false) => erzeugeGarten({ breite: 95, tiefe: 95, anzahl: 300, startwert: 9, restRasen });
