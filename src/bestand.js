// =========================================================================
// Grünriss – Automatische Bestandsaufnahme (Schritt 3b, Teil 1)
// -------------------------------------------------------------------------
// Holt die amtlichen Gebäude (ALKIS) für die gewählten Flurstücke.
// Datenquelle: WFS „wfs_nw_alkis_vereinfacht", Objektart `ave:GebaeudeBauwerk`
// (über CI-Test bestätigt). Liefert GML (XML) in EPSG:25832; wir lesen die
// Außenringe und rechnen mit proj4 nach Lat/Lon für die Karte um.
//
// Zu jedem Gebäude nennt das Kataster seine Funktion, etwa „Wohngebäude“,
// „Gebäude zum Parken“ (Garage), „Carport“, „Überdachung“ oder „Gebäude zur
// Freizeitgestaltung“ (meist ein Gartenhaus). Daraus wird der Typ im Garten
// (siehe typFuerGebaeude). Dazu das Datum der Daten („aktualit“) und die
// Kennung des Gebäudes – beides merkt sich das Objekt als „herkunft“.
//
// Bewusst nur die zuverlässigen amtlichen Gebäude – die unsichere
// Luftbild-Analyse (Terrasse/Bäume) kommt als eigener, späterer Teil.
// =========================================================================

import proj4 from "proj4";

proj4.defs(
  "EPSG:25832",
  "+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs",
);
const nachLngLat = (e, n) => proj4("EPSG:25832", "EPSG:4326", [e, n]);

const WFS_URL = "https://www.wfs.nrw.de/geobasis/wfs_nw_alkis_vereinfacht";

// -------------------------------------------------------------------------
// Vom Kataster zum Typ im Garten
// -------------------------------------------------------------------------
// Die Funktion eines Gebäudes, wie das Kataster sie nennt, und der Typ, der
// daraus wird. Gesucht wird nach dem ersten passenden Wortteil, von oben
// nach unten. Alles andere (Wohngebäude, Schule …) wird ein „Haus“.
const TYP_NACH_FUNKTION = [
  [/zum Parken|Garage/i, "garage"],
  [/Carport/i, "carport"],
  [/Überdachung|Vordach/i, "ueberdachung"],
  [/Gewächshaus/i, "gewaechshaus"],
  [/Freizeitgestaltung|Gartenhaus|Laube|Schuppen/i, "gartenhaus"],
];
// Manche Funktionen sagen nicht, was das Gebäude ist („Nach Quellenlage
// nicht zu spezifizieren“, „Gebäude für Wirtschaft oder Gewerbe“,
// „Sonstiges“). Im Garten ist ein kleines solches Gebäude fast immer ein
// Schuppen oder Gartenhaus – darum wird es bis zu dieser Größe (m²) ein
// Gartenhaus, darüber ein Haus. (In Stichproben aus Wohngebieten waren diese
// Gebäude oft nur 5 bis 25 m² groß.)
const UNBESTIMMT = /nicht zu spezifizieren|Wirtschaft oder Gewerbe|^Sonstiges$/i;
const KLEINES_GEBAEUDE_QM = 25;

// Der Typ für ein Gebäude aus dem Kataster – oder null, wenn es nicht in den
// Garten gehört:
//  - Bauteile („gebnutzbez“ = „Bauteil“) liegen im Umriss ihres Gebäudes
//    (ein anderes Geschoss, ein Anbau) – sie kämen doppelt.
//  - Was unter der Erde liegt (eine Tiefgarage), sieht man im Garten nicht.
// angaben: { funktion, art (gebnutzbez), lage (rellage), flaeche (m²) }
export function typFuerGebaeude({ funktion = "", art = "", lage = "", flaeche = 0 } = {}) {
  if (/^Bauteil$/i.test(art.trim())) return null;
  if (/unter der Erd/i.test(lage)) return null;
  const f = funktion.trim();
  const treffer = TYP_NACH_FUNKTION.find(([muster]) => muster.test(f));
  if (treffer) return treffer[1];
  if (UNBESTIMMT.test(f) && flaeche > 0 && flaeche <= KLEINES_GEBAEUDE_QM) return "gartenhaus";
  return "haus";
}

// Umschließendes Rechteck (Bbox) der Flurstücke in EPSG:25832.
function bbox25832(parcels) {
  let minE = Infinity,
    minN = Infinity,
    maxE = -Infinity,
    maxN = -Infinity;
  parcels.forEach((p) =>
    (p.ring25832 || []).forEach(([e, n]) => {
      if (e < minE) minE = e;
      if (n < minN) minN = n;
      if (e > maxE) maxE = e;
      if (n > maxN) maxN = n;
    }),
  );
  return [minE, minN, maxE, maxN];
}

// Fläche eines Rings in Metern (EPSG:25832) – Gaußsche Trapezformel.
function flaecheInMetern(ring) {
  let summe = 0;
  for (let i = 0; i + 1 < ring.length; i++) {
    summe += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  }
  return Math.abs(summe) / 2;
}

// Mittelpunkt eines (geschlossenen) Rings.
function mitte(ring) {
  let x = 0,
    y = 0;
  const n = ring.length - 1;
  for (let i = 0; i < n; i++) {
    x += ring[i][0];
    y += ring[i][1];
  }
  return [x / n, y / n];
}

// Punkt-in-Vieleck-Test (Strahl-Methode) in Lat/Lon.
function punktImRing(pt, ring) {
  let drin = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0],
      yi = ring[i][1];
    const xj = ring[j][0],
      yj = ring[j][1];
    if (
      yi > pt[1] !== yj > pt[1] &&
      pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi
    )
      drin = !drin;
  }
  return drin;
}

// Ein Feld eines Gebäudes aus der GML-Antwort (leer, wenn es fehlt).
function feld(element, name) {
  const treffer = element.getElementsByTagNameNS("*", name)[0];
  return treffer ? treffer.textContent.trim() : "";
}

// Alle Gebäude aus der GML-Antwort lesen: je Teilfläche (ein Gebäude kann
// aus mehreren bestehen) ihr Außenring in Lat/Lon, ihre Fläche in m² und
// die Angaben des Katasters dazu.
function leseGebaeude(xmlText) {
  const xml = new DOMParser().parseFromString(xmlText, "application/xml");
  const gebaeude = [];
  for (const m of xml.getElementsByTagNameNS("*", "member")) {
    const angaben = {
      funktion: feld(m, "funktion"),
      art: feld(m, "gebnutzbez"),
      lage: feld(m, "rellage"),
      // „2024-10-15Z“ – gebraucht wird nur das Datum
      stand: (feld(m, "aktualit").match(/^\d{4}-\d{2}-\d{2}/) || [""])[0],
      kennung: feld(m, "oid"),
    };
    for (const ex of m.getElementsByTagNameNS("*", "exterior")) {
      const pl = ex.getElementsByTagNameNS("*", "posList")[0];
      if (!pl) continue;
      const z = pl.textContent.trim().split(/\s+/).map(Number);
      const ring25832 = [];
      for (let i = 0; i + 1 < z.length; i += 2) ring25832.push([z[i], z[i + 1]]);
      if (ring25832.length < 4) continue;
      gebaeude.push({
        ...angaben,
        ring: ring25832.map(([e, n]) => nachLngLat(e, n)),
        // In Metern gerechnet – so genau wie das Kataster selbst.
        flaeche: flaecheInMetern(ring25832),
      });
    }
  }
  return gebaeude;
}

// -------------------------------------------------------------------------
// Gebäude für die gewählten Flurstücke holen.
// Rückgabe: Liste von { ring, typ, herkunft } – ring: [[lng,lat], …]
// (geschlossen), typ: siehe typFuerGebaeude, herkunft: { quelle: "kataster",
// stand, kennung, art } (siehe gaerten.js). Nur Gebäude innerhalb des
// Grundstücks (Nachbargebäude aus der Bbox werden herausgefiltert).
// -------------------------------------------------------------------------
export async function erfasseGebaeude(parcels) {
  if (!parcels || !parcels.length) return [];

  const [minE, minN, maxE, maxN] = bbox25832(parcels);
  const bbox = `${minE},${minN},${maxE},${maxN},urn:ogc:def:crs:EPSG::25832`;
  const url =
    `${WFS_URL}?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature` +
    `&TYPENAMES=ave:GebaeudeBauwerk&COUNT=500` +
    `&SRSNAME=urn:ogc:def:crs:EPSG::25832&BBOX=${bbox}`;

  const antwort = await fetch(url);
  if (!antwort.ok) throw new Error("WFS-Status " + antwort.status);
  const gebaeude = leseGebaeude(await antwort.text());

  // Nur Gebäude behalten, deren Mittelpunkt in einem der Flurstücke liegt.
  const grenzen = parcels.filter((p) => p.ringLngLat).map((p) => p.ringLngLat);
  const ergebnis = [];
  for (const g of gebaeude) {
    const c = mitte(g.ring);
    if (!grenzen.some((grenze) => punktImRing(c, grenze))) continue;
    const typ = typFuerGebaeude(g);
    if (!typ) continue;
    const herkunft = { quelle: "kataster" };
    if (g.stand) herkunft.stand = g.stand;
    if (g.kennung) herkunft.kennung = g.kennung;
    if (g.funktion) herkunft.art = g.funktion;
    ergebnis.push({ ring: g.ring, typ, herkunft });
  }
  return ergebnis;
}
