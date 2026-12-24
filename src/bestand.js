// =========================================================================
// Grünriss – Automatische Bestandsaufnahme: Gebäude aus dem Kataster
// (Schritt 3b, Teil 1)
// -------------------------------------------------------------------------
// Holt die amtlichen Gebäude (ALKIS) für die gewählten Flurstücke.
// Datenquelle: WFS „wfs_nw_alkis_vereinfacht", Objektart `ave:GebaeudeBauwerk`
// (über CI-Test bestätigt). Liefert GML (XML) in EPSG:25832; wir lesen die
// Außenringe und rechnen mit proj4 nach Lat/Lon für die Karte um.
//
// Zwei Wege hinein, jeder mit genau einer Anfrage beim Kataster:
//  - erfasseGebaeude(parcels): die Gebäude auf dem Grundstück, so wie sie
//    als Objekte in den Garten kommen (so fragte „Automatisch erfassen“ in
//    Schritt 1 – ohne Rand).
//  - holeGebaeude(parcels, { rand, signal }): ALLE Gebäude im Rahmen um die
//    Flurstücke, auf Wunsch mit einem Rand drumherum – auch die der
//    Nachbarn, jedes mit dem Vermerk, ob es auf dem Grundstück steht.
//    Das brauchen die Vorschläge aus dem Höhenmodell (Bäume, Hecken,
//    Gartenhäuser): Die Erkennung muss wissen, wo Gebäude stehen – auch
//    nebenan –, sonst hielte sie ein Dach für eine Baumkrone. So fragt der
//    Editor heute bei „Automatisch erfassen“ und „Automatisch ergänzen“
//    (mit 15 m Rand); die Gebäude für den Garten filtert er daraus wie
//    erfasseGebaeude.
// Das Lesen der Antwort braucht den DOMParser des Browsers; geprüft wird es
// darum in den Browser-Tests (etwa `zeichnen` und `rasen-bilanz`).
//
// Zu jedem Gebäude nennt das Kataster seine Funktion, etwa „Wohngebäude“,
// „Gebäude zum Parken“ (Garage), „Carport“, „Überdachung“ oder „Gebäude zur
// Freizeitgestaltung“ (meist ein Gartenhaus). Daraus wird der Typ im Garten
// (siehe typFuerGebaeude). Sagt die Funktion nichts Genaues, helfen Größe,
// Form und Nachbarn (siehe typenMitNachbarn). Dazu das Datum der Daten
// („aktualit“) und die Kennung des Gebäudes – beides merkt sich das Objekt
// als „herkunft“.
//
// Hier stehen nur die zuverlässigen amtlichen Gebäude. Bäume, Hecken und
// Gartenhäuser, die das Kataster nicht kennt, werden im Höhenmodell
// gesucht – nicht in dieser Datei.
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

// Liegt ein Gebäude unter der Erde (etwa eine Tiefgarage)? Das sagt das
// Kataster in „rellage“: „Unter der Erdoberfläche“. Im Garten sieht man so
// ein Gebäude nicht – und im Höhenmodell auch nicht.
function istUnterirdisch(lage = "") {
  return /unter der Erd/i.test(lage);
}

// Der Typ für ein Gebäude aus dem Kataster – oder null, wenn es nicht in den
// Garten gehört:
//  - Bauteile („gebnutzbez“ = „Bauteil“) liegen im Umriss ihres Gebäudes
//    (ein anderes Geschoss, ein Anbau) – sie kämen doppelt.
//  - Was unter der Erde liegt (eine Tiefgarage), sieht man im Garten nicht.
// angaben: { funktion, art (gebnutzbez), lage (rellage), flaeche (m²) }
export function typFuerGebaeude({ funktion = "", art = "", lage = "", flaeche = 0 } = {}) {
  if (/^Bauteil$/i.test(art.trim())) return null;
  if (istUnterirdisch(lage)) return null;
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
//  - Ist es an ein Haus angebaut (eine gemeinsame Wand), gehört es zum
//    Haus – ein Anbau, ein Windfang, ein Abstellraum. → Haus
//    Das Haus muss dafür auf derselben Seite der Grundstücksgrenze stehen:
//    Ein Schuppen auf dem eigenen Grundstück, der an die Wand des
//    Nachbarhauses gebaut ist, gehört nicht zum Haus des Nachbarn – er
//    bleibt ein Gartenhaus. (Sonst hinge sein Typ davon ab, ob das
//    Nachbarhaus zufällig im Rahmen der Anfrage liegt: mit einem Rand
//    drumherum fast immer, ohne Rand nur bei einer schrägen Grenze.)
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
// gebaeude: Liste von { funktion, art, lage, flaeche, ring25832,
// imGrundstueck } (alle gelesenen Gebäude, auch die der Nachbarn – eine
// Garagenzeile endet nicht an der Grundstücksgrenze). imGrundstueck sagt,
// ob das Gebäude auf dem Grundstück steht; fehlt es, gilt: nein (stehen alle
// ohne diese Angabe da, zählt also jedes angebaute Haus).
// aufDemGrundstueck (freiwillig): eine Liste mit true oder false je Gebäude
// (in derselben Reihenfolge) – steht es auf einem der gewählten Flurstücke?
// Ist sie mitgegeben, gilt sie statt imGrundstueck.
// Rückgabe: der Typ je Gebäude (oder null).
// -------------------------------------------------------------------------
// Wie nah zwei Gebäude sein müssen, damit sie als „Wand an Wand“ gelten (m).
const BERUEHRT_M = 0.3;

// Stehen zwei Gebäude auf derselben Seite der Grundstücksgrenze – beide auf
// dem Grundstück oder beide daneben?
const gleicheSeite = (a, b) => Boolean(a.imGrundstueck) === Boolean(b.imGrundstueck);

export function typenMitNachbarn(gebaeude, aufDemGrundstueck) {
  // Mit Liste: Sie sagt, welches Gebäude auf dem Grundstück steht.
  if (Array.isArray(aufDemGrundstueck)) {
    gebaeude = gebaeude.map((g, j) => ({ ...g, imGrundstueck: aufDemGrundstueck[j] === true }));
  }
  const grundtyp = gebaeude.map((g) => typFuerGebaeude(g));
  // Sagt die Funktion nichts Genaues (siehe UNBESTIMMT)?
  const unbestimmt = (g) => UNBESTIMMT.test((g.funktion || "").trim());
  return gebaeude.map((g, i) => {
    if (grundtyp[i] !== "gartenhaus" || !unbestimmt(g)) {
      return grundtyp[i];
    }
    const nachbarn = gebaeude
      .map((h, j) => ({ h, typ: grundtyp[j], j }))
      .filter(({ h, typ, j }) => j !== i && typ && beruehren(g.ring25832, h.ring25832));
    // Angebaut an ein Haus auf derselben Seite der Grenze? (Auf dem eigenen
    // Grundstück also nur an das eigene Haus.)
    if (nachbarn.some(({ h, typ }) => typ === "haus" && gleicheSeite(g, h))) return "haus";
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

// Der Rahmen, für den wir das Kataster fragen: das Rechteck um die
// Flurstücke, auf jeder Seite um „rand“ Meter größer (EPSG:25832).
// Rückgabe: [west, süd, ost, nord] – oder null, wenn kein Flurstück einen
// Umriss hat (dann gibt es nichts zu fragen).
//  - Ohne Rand (so fragt erfasseGebaeude) ist es genau das Rechteck um die
//    Flurstücke: „Automatisch erfassen“ stellt dieselbe Anfrage wie bisher.
//  - Mit Rand runden wir nach außen auf ganze Meter: So rechnet auch der
//    Rahmen des Höhengitters (hoehen.js). Die Gebäude decken damit das
//    ganze Gitter ab, und die Zahlen in der Adresse bleiben kurz.
function rahmenUmFlurstuecke(parcels, rand) {
  const [west, sued, ost, nord] = bbox25832(parcels);
  if (![west, sued, ost, nord].every(Number.isFinite)) return null;
  if (rand === 0) return [west, sued, ost, nord];
  return [
    Math.floor(west - rand),
    Math.floor(sued - rand),
    Math.ceil(ost + rand),
    Math.ceil(nord + rand),
  ];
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
// Ist die Antwort gar keine Liste von Gebäuden (eine wfs:FeatureCollection),
// gibt es einen Fehler – wie bei einem Dienst, der nicht antwortet: etwa
// eine Fehlermeldung des Dienstes, die mit Status 200 kommt
// (ows:ExceptionReport – so schickt derselbe Anbieter Fehler seiner
// Kartendienste), eine HTML-Seite oder unlesbares XML. Sonst gälte so eine
// Antwort als „keine Gebäude“, und die Suche im Höhenmodell hielte die
// Dächer für Baumkronen (Fund der Prüfung von Schritt 2). Eine leere Liste
// – das Kataster kennt dort wirklich kein Gebäude – ist dagegen in Ordnung.
function leseGebaeude(xmlText) {
  const xml = new DOMParser().parseFromString(xmlText, "application/xml");
  const wurzel = xml.documentElement;
  if (!wurzel || wurzel.localName !== "FeatureCollection" || xml.getElementsByTagName("parsererror").length > 0) {
    throw new Error("Kataster: Die Antwort ist keine Liste von Gebäuden (" + (wurzel ? wurzel.localName : "leer") + ")");
  }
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

// Das Kataster nach allen Gebäuden in einem Rahmen fragen (höchstens 500)
// und die Antwort als Text liefern. Hängt der Dienst, bricht die Anfrage
// nach WARTEZEIT_MS ab; dann – oder wenn der Dienst einen Fehler meldet –
// gibt es einen Fehler statt einer Antwort. „signal“ (freiwillig): Bricht
// der Aufrufer ab (etwa, weil der Editor geschlossen wird), bricht auch die
// Anfrage gleich ab – mit einem Fehler „AbortError“.
async function frageKataster([west, sued, ost, nord], signal) {
  const bbox = `${west},${sued},${ost},${nord},urn:ogc:def:crs:EPSG::25832`;
  const url =
    `${WFS_URL}?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature` +
    `&TYPENAMES=ave:GebaeudeBauwerk&COUNT=500` +
    `&SRSNAME=urn:ogc:def:crs:EPSG::25832&BBOX=${bbox}`;

  const abbruch = new AbortController();
  const uhr = setTimeout(() => abbruch.abort(), WARTEZEIT_MS);
  // Bricht der Aufrufer ab, bricht diese Anfrage mit ab.
  const vonAussen = () => abbruch.abort();
  if (signal) {
    if (signal.aborted) abbruch.abort();
    else signal.addEventListener("abort", vonAussen, { once: true });
  }
  try {
    const antwort = await fetch(url, { signal: abbruch.signal });
    if (!antwort.ok) throw new Error("WFS-Status " + antwort.status);
    return await antwort.text();
  } finally {
    clearTimeout(uhr);
    if (signal) signal.removeEventListener("abort", vonAussen);
  }
}

// Die Herkunft eines Gebäudes, so wie sich das Objekt im Garten sie merkt
// (siehe gaerten.js): { quelle: "kataster", stand, kennung, art } – „art“
// ist die Funktion laut Kataster. Stand, Kennung und Art nur, wenn das
// Kataster sie nennt.
function herkunftVon(g) {
  const herkunft = { quelle: "kataster" };
  if (g.stand) herkunft.stand = g.stand;
  if (g.kennung) herkunft.kennung = g.kennung;
  if (g.funktion) herkunft.art = g.funktion;
  return herkunft;
}

// Liegt die Mitte eines Gebäudes (Ring in Lat/Lon) in einem der Flurstücke?
function mitteImGrundstueck(ring, grenzen) {
  const c = mitte(ring);
  return grenzen.some((grenze) => punktImRing(c, grenze));
}

// -------------------------------------------------------------------------
// ALLE Gebäude im Rahmen um die Flurstücke holen – auf Wunsch mit einem
// Rand drumherum (in Metern), also auch die der Nachbarn. Eine Anfrage beim
// Kataster, wie bei erfasseGebaeude, nur mit größerem Rahmen; mehr als 500
// Gebäude liefert der Dienst dabei nicht.
// (Für die Vorschläge aus dem Höhenmodell fragt der Editor mit 15 m Rand:
// Die Erkennung muss wissen, wo Gebäude stehen – auch nebenan –, sonst
// hielte sie ein Dach für eine Baumkrone.)
//
// Rückgabe: je gelesener Teilfläche ein Eintrag (ein Gebäude kann aus
// mehreren bestehen)
//   { ring, ring25832, typ, herkunft, imGrundstueck, unterirdisch }
//  - ring: der Umriss in Lat/Lon, [[lng, lat], …], geschlossen – für die
//    Karte
//  - ring25832: derselbe Umriss in UTM-Metern (EPSG:25832) – zum Rechnen
//  - typ: der Typ im Garten (siehe typFuerGebaeude und typenMitNachbarn)
//    oder null für Bauteile, Unterirdisches und Winziges. Bestimmt mit
//    Blick auf ALLE gelesenen Gebäude: Mit Rand sieht die App mehr Nachbarn
//    – etwa eine Garagenreihe, die hinter der Grenze weitergeht. Ein
//    Nachbarhaus macht dagegen aus einem eigenen Schuppen, der an seine
//    Wand gebaut ist, kein Haus (siehe typenMitNachbarn) – mit und ohne
//    Rand.
//  - herkunft: { quelle: "kataster", stand, kennung, art } (siehe
//    herkunftVon)
//  - imGrundstueck: true, wenn die Mitte des Gebäudes in einem der
//    Flurstücke liegt
//  - unterirdisch: true, wenn das Kataster es unter der Erdoberfläche führt
//    (eine Tiefgarage) – im Höhenmodell ist es nicht zu sehen
// Die Gebäude für den Garten sind die mit imGrundstueck und einem Typ – so
// filtert erfasseGebaeude (und ebenso der Editor bei „Automatisch erfassen“,
// der die Gebäude mit Rand für die Vorschläge ohnehin holt: eine Anfrage).
// Wirft einen Fehler, wenn der Dienst nicht (rechtzeitig) antwortet – und
// einen „AbortError“, wenn der Aufrufer über „signal“ abbricht (siehe
// frageKataster).
// -------------------------------------------------------------------------
export async function holeGebaeude(parcels, { rand = 0, signal } = {}) {
  if (!parcels || !parcels.length) return [];
  // Ein Rand ist eine Zahl von Metern über 0 – alles andere heißt: kein Rand.
  const r = Number.isFinite(rand) && rand > 0 ? rand : 0;
  const rahmen = rahmenUmFlurstuecke(parcels, r);
  if (!rahmen) return [];

  const gebaeude = leseGebaeude(await frageKataster(rahmen, signal));

  // Welche Gebäude stehen auf dem Grundstück? Das braucht schon die
  // Bestimmung der Typen: Ein Anbau gehört nur zu einem Haus auf derselben
  // Seite der Grenze. (Die Grenzen der Flurstücke in Lat/Lon – wie die Ringe
  // der Gebäude.)
  const grenzen = parcels.filter((p) => p.ringLngLat).map((p) => p.ringLngLat);
  for (const g of gebaeude) g.imGrundstueck = mitteImGrundstueck(g.ring, grenzen);

  // Die Typen – mit Blick auf alle gelesenen Gebäude, auch die der Nachbarn.
  const typen = typenMitNachbarn(gebaeude);

  return gebaeude.map((g, i) => ({
    ring: g.ring,
    ring25832: g.ring25832,
    typ: typen[i],
    herkunft: herkunftVon(g),
    imGrundstueck: g.imGrundstueck,
    unterirdisch: istUnterirdisch(g.lage),
  }));
}

// -------------------------------------------------------------------------
// Die Gebäude auf dem Grundstück, so wie sie in den Garten kommen
// („Automatisch erfassen“).
// Rückgabe: Liste von { ring, typ, herkunft } (wie bei holeGebaeude) – nur
// Gebäude, deren Mitte in einem der Flurstücke liegt und die in den Garten
// gehören (Typ nicht null). Gefragt wird genau das Rechteck um die
// Flurstücke, ohne Rand: Gebäude der Nachbarn, die hineinragen, helfen nur
// beim Bestimmen der Typen.
// -------------------------------------------------------------------------
export async function erfasseGebaeude(parcels) {
  const alle = await holeGebaeude(parcels);
  return alle
    .filter((g) => g.imGrundstueck && g.typ)
    .map(({ ring, typ, herkunft }) => ({ ring, typ, herkunft }));
}
