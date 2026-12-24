// =========================================================================
// Grünriss – Luftbild: Flugdatum und Sommerbild (nur das Rechnen)
// -------------------------------------------------------------------------
// Das aktuelle Luftbild (DOP) des Landes NRW wird alle zwei Jahre neu
// geflogen – oft im Februar bis April, wenn die Bäume noch kahl sind. Damit
// man weiß, was man sieht, fragt Grünriss den Dienst nach dem Flugdatum an
// der Stelle des Grundstücks. Belaubt zeigt den Garten ein älteres
// Sommerbild aus dem Archiv des Landes (historische DOP): das jüngste aus
// Mai bis September.
//
// Beide Fragen stellt man dem Kartendienst (WMS) als „GetFeatureInfo“ an
// einem Punkt. Die Antwort ist ein kleines GML (XML), z. B.
//   aktuelles Luftbild:  <Bildflugdatum>27.02.2026</Bildflugdatum>
//   Archiv, je Jahrgang: <Bildflugdatum>2024-06-25</Bildflugdatum>
//                        <Download der Originalkachel>hist_dop_2024/…
// Das GML des Archivs ist kein sauberes XML (Feldnamen mit Leerzeichen,
// siehe oben) – es wird darum hier mit einfachen Suchmustern gelesen statt
// mit einem XML-Leser.
//
// Diese Datei kennt weder Karte noch Oberfläche: Sie baut die Anfragen und
// liest die Antworten. Die Anzeige steht in luftbildzeile.js.
// =========================================================================

// Die Ebenen der beiden Dienste, die Auskunft geben.
export const EBENE_INFO_AKTUELL = "nw_dop_utm_info";
export const EBENE_INFO_ARCHIV = "nw_hist_dop_info";
// So heißt die Ebene eines Jahrgangs im Archiv, z. B. „nw_hist_dop_2024“.
export const ebeneArchiv = (jahr) => `nw_hist_dop_${jahr}`;

// Monate mit Laub an den Bäumen (Mai bis September).
const SOMMER_VON = 5;
const SOMMER_BIS = 9;

// -------------------------------------------------------------------------
// Die Anfrage „Was weißt du über diesen Punkt?“ (GetFeatureInfo). Gefragt
// wird in Metern (EPSG:25832) in einem kleinen Ausschnitt um den Punkt –
// genau in seiner Mitte. Rückgabe: die vollständige Adresse.
// -------------------------------------------------------------------------
export function infoAdresse(dienst, ebene, [ost, nord], anzahl = 10) {
  const r = 50; // Meter um den Punkt – die Größe spielt keine Rolle
  const bbox = [ost - r, nord - r, ost + r, nord + r].map((z) => z.toFixed(1)).join(",");
  return (
    `${dienst}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&STYLES=` +
    `&CRS=EPSG:25832&BBOX=${bbox}&WIDTH=101&HEIGHT=101&I=50&J=50` +
    `&INFO_FORMAT=application/vnd.ogc.gml&FEATURE_COUNT=${anzahl}` +
    `&LAYERS=${ebene}&QUERY_LAYERS=${ebene}`
  );
}

// -------------------------------------------------------------------------
// Ein Datum aus der Antwort lesen: „27.02.2026“ oder „2024-06-25“.
// Rückgabe: { jahr, monat, tag } – oder null, wenn es kein gültiges Datum ist.
// -------------------------------------------------------------------------
export function leseDatum(text) {
  const t = String(text || "").trim();
  let m = t.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  let jahr, monat, tag;
  if (m) [, tag, monat, jahr] = m.map(Number);
  else {
    m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (!m) return null;
    [, jahr, monat, tag] = m.map(Number);
  }
  // Gibt es diesen Tag? (Der 31.02. etwa nicht.)
  const probe = new Date(Date.UTC(jahr, monat - 1, tag));
  if (
    jahr < 1900 ||
    probe.getUTCFullYear() !== jahr ||
    probe.getUTCMonth() !== monat - 1 ||
    probe.getUTCDate() !== tag
  ) {
    return null;
  }
  return { jahr, monat, tag };
}

// Die Einträge einer Antwort: je Luftbild-Kachel ein Block mit Flugdatum.
// Rückgabe: Liste von { datum, jahrgang } – „jahrgang“ ist das Jahr der
// Archiv-Ebene, in der das Bild liegt (aus dem Pfad der Originalkachel,
// sonst das Jahr des Flugs).
export function leseFluege(antwortText) {
  const text = String(antwortText || "");
  const fluege = [];
  // Ein Block je Eintrag („…_feature“) – fehlt die Einteilung, gilt die
  // ganze Antwort als ein Block.
  const bloecke = text.match(/<(\w+_feature)>[\s\S]*?<\/\1>/g) || [text];
  for (const block of bloecke) {
    const roh = block.match(/<Bildflugdatum>([^<]*)<\/Bildflugdatum>/);
    const datum = roh && leseDatum(roh[1]);
    if (!datum) continue;
    const pfad = block.match(/hist_dop_(\d{4})\//);
    fluege.push({ datum, jahrgang: pfad ? Number(pfad[1]) : datum.jahr });
  }
  return fluege;
}

// Hat ein Bild aus diesem Monat Laub an den Bäumen?
export const istSommer = (datum) =>
  !!datum && datum.monat >= SOMMER_VON && datum.monat <= SOMMER_BIS;

// Datum als Zahl zum Vergleichen (JJJJMMTT).
const alsZahl = (d) => d.jahr * 10000 + d.monat * 100 + d.tag;

// Das jüngste Sommerbild aus der Antwort des Archivs – oder null.
export function juengstesSommerbild(fluege) {
  let bestes = null;
  for (const f of fluege || []) {
    if (!istSommer(f.datum)) continue;
    if (!bestes || alsZahl(f.datum) > alsZahl(bestes.datum)) bestes = f;
  }
  return bestes;
}

// Das Flugdatum des aktuellen Luftbilds – das jüngste in der Antwort
// (gewöhnlich gibt es dort genau eines) – oder null.
export function aktuellesFlugdatum(fluege) {
  let bestes = null;
  for (const f of fluege || []) {
    if (!bestes || alsZahl(f.datum) > alsZahl(bestes)) bestes = f.datum;
  }
  return bestes;
}

// -------------------------------------------------------------------------
// In Worten: „27.02.2026“ und „ohne Laub“ / „mit Laub“ (im April und
// Oktober nichts – dann hängt es vom Jahr ab).
// -------------------------------------------------------------------------
const zweistellig = (z) => String(z).padStart(2, "0");
export const datumText = (d) => `${zweistellig(d.tag)}.${zweistellig(d.monat)}.${d.jahr}`;

export function laubText(datum) {
  if (!datum) return "";
  if (istSommer(datum)) return "mit Laub";
  if (datum.monat >= 11 || datum.monat <= 3) return "ohne Laub";
  return "";
}

// Ist das Luftbild ohne Laub aufgenommen (November bis März) – so, wie die
// Zeile es sagt („· ohne Laub“)? Dann schaltet die Prüfung der Vorschläge
// von selbst auf das Sommerbild (siehe luftbildzeile.js): Bäume und Hecken
// erkennt man auf einem kahlen Bild schlecht. Im April und Oktober sagt
// die Zeile nichts zum Laub – dann bleibt das Bild, wie es ist (wer das
// Sommerbild will, tippt auf den Knopf).
export const ohneLaub = (datum) => laubText(datum) === "ohne Laub";
