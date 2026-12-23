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
// (siehe typFuerGebaeude). Sagt die Funktion nichts Genaues, helfen Größe,
// Form und Nachbarn (siehe typenMitNachbarn). Dazu das Datum der Daten
// („aktualit“) und die Kennung des Gebäudes – beides merkt sich das Objekt
// als „herkunft“.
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

// So lange (Millisekunden) warten wir höchstens auf das Kataster. Hängt der
// Dienst, endet die Abfrage mit der Meldung „nicht möglich“ – statt dass
// „Erfasse amtliche Gebäude …“ stehen bleibt und der Knopf gesperrt.
const WARTEZEIT_MS = 20000;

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
// nicht zu spezifizieren“, „Gebäude für Wirtschaft oder Gewerbe“, „Gebäude
// für Land- und Forstwirtschaft“, „Sonstiges“). Im Garten ist ein kleines
// solches Gebäude meist ein Schuppen oder Gartenhaus – darum wird es bis zu
// dieser Größe (m²) ein Gartenhaus, darüber ein Haus. (In Stichproben aus
// Wohngebieten waren diese Gebäude oft nur 5 bis 25 m² groß.) Ganz kleine
// (unter 3 m², etwa ein Schacht oder ein Sockel) lässt die App weg.
// Ausnahmen über die Nachbarn: siehe typenMitNachbarn.
const UNBESTIMMT = /nicht zu spezifizieren|Wirtschaft oder Gewerbe|Land- und Forstwirtschaft|^Sonstiges$/i;
const KLEINES_GEBAEUDE_QM = 25;
const WINZIG_QM = 3;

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
  if (UNBESTIMMT.test(f) && flaeche > 0 && flaeche < WINZIG_QM) return null;
  if (UNBESTIMMT.test(f) && flaeche > 0 && flaeche <= KLEINES_GEBAEUDE_QM) return "gartenhaus";
  return "haus";
}

// -------------------------------------------------------------------------
// Mit Blick auf die Nachbarn: Ein kleines Gebäude, über das die Funktion
// nichts sagt (oben zum Gartenhaus geworden), ist nicht immer ein
// Gartenhaus:
//  - Ist es an ein Haus auf dem eigenen Grundstück angebaut (eine
//    gemeinsame Wand), gehört es zum Haus – ein Anbau, ein Windfang, ein
//    Abstellraum. → Haus
//    Das Haus des Nachbarn zählt dafür nicht: Ein Schuppen, der an der
//    Grenze Wand an Wand mit ihm steht, ist kein Anbau.
//  - Steht es Wand an Wand mit einer Garage oder mit einem ebenso
//    unbestimmten Gebäude bis 25 m² (auch das ist oben zum Gartenhaus
//    geworden), haben beide das Maß einer Garage (siehe hatGaragenmass)
//    und sind sie ähnlich groß (das größere höchstens anderthalbmal so
//    groß wie das kleinere), ist es eine Garage – eine Garagenzeile. Der
//    Nachbar darf dabei auch jenseits der Grenze stehen: Eine Garagenzeile
//    endet nicht an der Grundstücksgrenze. → Garage
//    (Ein einzelnes Gebäude dieser Größe kann auch ein großes Gartenhaus
//    sein: Erst die Zeile zeigt die Garage. Ein Gebäude, das das Kataster
//    ausdrücklich als Gartenhaus, Laube oder Schuppen führt, zählt darum
//    nicht mit. Ein unbestimmtes Gebäude in Garagengröße an einer Garage
//    wird dagegen eine Garage, auch wenn es ein Schuppen ist – das sagt
//    das Kataster nicht.)
//    Ein unbestimmtes Gebäude über 25 m² ist schon oben ein Haus geworden
//    (siehe typFuerGebaeude): Es wird selbst nie eine Garage und zählt auch
//    nicht als Partner – auch nicht, wenn es das Maß einer Garage hat. (Auf
//    dem eigenen Grundstück macht es das kleine Gebäude daneben zu einem
//    Anbau, also einem Haus; steht es jenseits der Grenze, zählt es für das
//    kleine gar nicht.)
//    Das Garagenmaß bis 4,5 m × 8 m (bis 36 m²) zählt für den Partner also
//    nur, wenn er eine ausdrückliche Garage ist. So bewusst: In Stichproben
//    aus echten Daten kam ein solcher Fall nicht vor – ihn zuzulassen,
//    müsste erst an echten Daten geprüft werden.
//  - Sonst bleibt es ein Gartenhaus.
// gebaeude: Liste von { funktion, art, lage, flaeche, ring25832 } (alle
// gelesenen Gebäude, auch die der Nachbarn).
// aufDemGrundstueck (freiwillig): eine Liste mit true oder false je Gebäude
// (in derselben Reihenfolge) – steht es auf einem der gewählten Flurstücke?
// (Siehe erfasseGebaeude.) Fehlt sie, zählt jedes Haus wie ein eigenes.
// Rückgabe: der Typ je Gebäude (oder null).
// -------------------------------------------------------------------------
// Wie nah zwei Gebäude sein müssen, damit sie als „Wand an Wand“ gelten (m).
const BERUEHRT_M = 0.3;

export function typenMitNachbarn(gebaeude, aufDemGrundstueck) {
  const grundtyp = gebaeude.map((g) => typFuerGebaeude(g));
  // Sagt die Funktion nichts Genaues (siehe UNBESTIMMT)?
  const unbestimmt = (g) => UNBESTIMMT.test((g.funktion || "").trim());
  // Steht Gebäude j auf dem gewählten Grundstück? (Ohne Liste: jedes.)
  const eigenes = (j) => !aufDemGrundstueck || aufDemGrundstueck[j] === true;
  return gebaeude.map((g, i) => {
    if (grundtyp[i] !== "gartenhaus" || !unbestimmt(g)) {
      return grundtyp[i];
    }
    const nachbarn = gebaeude
      .map((h, j) => ({ h, typ: grundtyp[j], j }))
      .filter(({ h, typ, j }) => j !== i && typ && beruehren(g.ring25832, h.ring25832));
    // Angebaut an das eigene Haus?
    if (nachbarn.some(({ typ, j }) => typ === "haus" && eigenes(j))) return "haus";
    // In einer Garagenzeile? Partner ist eine Garage oder ein ebenso
    // unbestimmtes Gebäude bis 25 m² (oben zum Gartenhaus geworden) – kein
    // ausdrückliches Gartenhaus und kein unbestimmtes Gebäude über 25 m²
    // (das ist oben ein Haus geworden).
    const inGaragenreihe = nachbarn.some(
      ({ h, typ }) =>
        (typ === "garage" || (typ === "gartenhaus" && unbestimmt(h))) &&
        hatGaragenmass(g) &&
        hatGaragenmass(h) &&
        Math.max(g.flaeche, h.flaeche) <= 1.5 * Math.min(g.flaeche, h.flaeche),
    );
    return inGaragenreihe ? "garage" : "gartenhaus";
  });
}

// Kürzester Abstand eines Punkts zu einer Strecke (alles in Metern).
function abstandZurStrecke([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

// Berühren sich zwei Gebäude – liegt eine Ecke des einen (fast) auf dem Rand
// des anderen? (Bei einer gemeinsamen Wand ist das immer so.)
function beruehren(a, b) {
  if (!a || !b) return false;
  const eckeAmRand = (p, q) =>
    p.some((punkt) => q.some((ecke, k) => k > 0 && abstandZurStrecke(punkt, q[k - 1], ecke) <= BERUEHRT_M));
  return eckeAmRand(a, b) || eckeAmRand(b, a);
}

// Hat ein Gebäude das Maß einer Garage – ein Rechteck von etwa 2,3 bis
// 4,5 m Breite und 4,8 bis 8 m Länge? Gemessen längs seiner längsten Seite.
function hatGaragenmass(g) {
  const ring = g.ring25832 || [];
  let laengste = 0;
  let ux = 1;
  let uy = 0;
  for (let k = 1; k < ring.length; k++) {
    const dx = ring[k][0] - ring[k - 1][0];
    const dy = ring[k][1] - ring[k - 1][1];
    const l = Math.hypot(dx, dy);
    if (l > laengste) [laengste, ux, uy] = [l, dx / l, dy / l];
  }
  if (!laengste) return false;
  // Ausdehnung längs dieser Seite und quer dazu (vom ersten Punkt aus
  // gerechnet: so bleiben die Zahlen klein und genau).
  const [x0, y0] = ring[0];
  let minL = 0, maxL = 0, minQ = 0, maxQ = 0;
  for (const [x, y] of ring) {
    const l = (x - x0) * ux + (y - y0) * uy;
    const q = -(x - x0) * uy + (y - y0) * ux;
    minL = Math.min(minL, l); maxL = Math.max(maxL, l);
    minQ = Math.min(minQ, q); maxQ = Math.max(maxQ, q);
  }
  const kurz = Math.min(maxL - minL, maxQ - minQ);
  const lang = Math.max(maxL - minL, maxQ - minQ);
  const rechteckig = g.flaeche >= 0.85 * kurz * lang;
  return rechteckig && kurz >= 2.3 && kurz <= 4.5 && lang >= 4.8 && lang <= 8;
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
        ring25832,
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

  const abbruch = new AbortController();
  const uhr = setTimeout(() => abbruch.abort(), WARTEZEIT_MS);
  let text;
  try {
    const antwort = await fetch(url, { signal: abbruch.signal });
    if (!antwort.ok) throw new Error("WFS-Status " + antwort.status);
    text = await antwort.text();
  } finally {
    clearTimeout(uhr);
  }
  const gebaeude = leseGebaeude(text);

  // Welche Gebäude stehen auf dem Grundstück – liegt ihr Mittelpunkt in
  // einem der Flurstücke? Nur sie kommen in den Garten.
  const grenzen = parcels.filter((p) => p.ringLngLat).map((p) => p.ringLngLat);
  const aufDemGrundstueck = gebaeude.map((g) => grenzen.some((grenze) => punktImRing(mitte(g.ring), grenze)));

  // Die Typen – mit Blick auf alle gelesenen Gebäude, auch die der Nachbarn
  // (eine Garagenzeile endet nicht an der Grenze). Ein angebautes Gebäude
  // wird aber nur am eigenen Haus ein Haus (siehe typenMitNachbarn).
  const typen = typenMitNachbarn(gebaeude, aufDemGrundstueck);

  const ergebnis = [];
  for (const [i, g] of gebaeude.entries()) {
    if (!aufDemGrundstueck[i]) continue;
    const typ = typen[i];
    if (!typ) continue;
    const herkunft = { quelle: "kataster" };
    if (g.stand) herkunft.stand = g.stand;
    if (g.kennung) herkunft.kennung = g.kennung;
    if (g.funktion) herkunft.art = g.funktion;
    ergebnis.push({ ring: g.ring, typ, herkunft });
  }
  return ergebnis;
}
