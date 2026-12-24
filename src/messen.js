// =========================================================================
// Grünriss – Messen (Längen und Flächen der Objekte)
// -------------------------------------------------------------------------
// Nur das Rechnen – ohne Karte und Oberfläche. Deshalb lässt sich dieser
// Baustein auch ohne Browser prüfen (tests/messen.test.mjs).
//
// Gemessen wird wie im Kataster: in UTM-Koordinaten (EPSG:25832, Meter) –
// genauso wie die Maße des Grundstücks (grundstueck.js). So passen die
// Seitenlängen und Flächen der Objekte zu denen des Grundstücks und zu den
// Zahlen der Flächenbilanz. (Eine einfache Umrechnung „Grad mal fester
// Faktor“ läge bei Längen um bis zu 0,3 % daneben – bei einer 35 m langen
// Seite sind das 10 cm, bei einem großen Rasen gut 1 m².)
//
// Punkte sind hier immer [Länge, Breite] in Grad (wie auf der Karte); ein
// „Ring“ ist eine geschlossene Punktfolge (letzter Punkt = erster).
// =========================================================================

import polygonClipping from "polygon-clipping";
import proj4 from "proj4";

proj4.defs(
  "EPSG:25832",
  "+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs",
);
// Der Umrechner wird einmal angelegt und dann für jeden Punkt benutzt – das
// ist deutlich schneller, als ihn bei jedem Aufruf neu aufzubauen (beim
// Ziehen wird sehr oft gemessen).
const umrechner = proj4("EPSG:4326", "EPSG:25832");

// Punkt [lng,lat] -> [ostwert, nordwert] in Metern (UTM32). Auch die
// Planansicht rechnet damit (plandaten.js) – so liegt jeder Punkt auf dem
// Blatt genau dort, wo das Messen ihn sieht.
export function nachUtm(p) {
  const [e, n] = umrechner.forward([p[0], p[1]]);
  if (Number.isFinite(e) && Number.isFinite(n)) return [e, n];
  // Sehr weit weg von NRW (so etwas kann nur aus einer von Hand bearbeiteten
  // Datei kommen) liefert UTM32 keine brauchbaren Zahlen mehr. Dann genügt
  // die einfache Umrechnung „Grad mal fester Faktor“ – Hauptsache, es kommt
  // immer eine Zahl heraus und nichts stürzt ab.
  return [p[0] * 111320 * Math.cos((p[1] * Math.PI) / 180), p[1] * 111320];
}

// Der umgekehrte Weg: Punkt [ostwert, nordwert] in Metern (UTM32, EPSG:25832)
// -> [lng, lat] in Grad für die Karte. Gebraucht, wo Formen in Metern
// entstehen und auf die Karte sollen – etwa die Funde des Höhenmodells
// (vorschlaege.js). Es ist genau dieselbe Umrechnung wie
// proj4("EPSG:25832", "EPSG:4326", [ost, nord]) in bestand.js (dort steht
// sie bisher als eigene Zeile), nur mit dem einmal angelegten Umrechner von
// oben – schneller bei vielen Punkten.
export function nachLngLat(p) {
  const [lng, lat] = umrechner.inverse([p[0], p[1]]);
  return [lng, lat];
}

// Abstand zweier Punkte [lng,lat] in Metern.
export function abstandMeter(a, b) {
  const [e1, n1] = nachUtm(a);
  const [e2, n2] = nachUtm(b);
  return Math.hypot(e2 - e1, n2 - n1);
}

// So viele Meter misst an dieser Stelle ein Grad – [nach Osten, nach Norden].
// Gemessen an einem kleinen Schritt von rund 10 m. (Die Untergrenze von 1 m
// verhindert nur, dass irgendwo durch null geteilt wird – am Pol wäre ein
// Grad „nach Osten“ null Meter lang.)
export function meterJeGrad(punkt) {
  const schritt = 0.0001;
  const ost = abstandMeter(punkt, [punkt[0] + schritt, punkt[1]]) / schritt;
  const nord = abstandMeter(punkt, [punkt[0], punkt[1] + schritt]) / schritt;
  return [Math.max(ost, 1), Math.max(nord, 1)];
}

// Kreis (Mittelpunkt + Radius in Metern) als Vieleck-Ring [lng,lat] annähern.
export function kreisRing(center, radiusMeter, ecken = 48) {
  const [ost, nord] = meterJeGrad(center);
  const ring = [];
  for (let i = 0; i < ecken; i++) {
    const winkel = (2 * Math.PI * i) / ecken;
    ring.push([
      center[0] + (radiusMeter * Math.cos(winkel)) / ost,
      center[1] + (radiusMeter * Math.sin(winkel)) / nord,
    ]);
  }
  ring.push([ring[0][0], ring[0][1]]); // Ring schließen: letzter Punkt = erster
  return ring;
}

// Punkt „radius Meter östlich“ des Mittelpunkts (Position des Radius-Griffs).
export function radiusPunkt(center, radiusMeter) {
  return [center[0] + radiusMeter / meterJeGrad(center)[0], center[1]];
}

// Mittelpunkt (Schwerpunkt der Ecken) eines geschlossenen Rings.
export function ringMitte(ring) {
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
export function ringFlaeche(ring) {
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

// Fläche eines Vielecks (Außenring minus Löcher).
export function polygonFlaeche(ringe) {
  if (!ringe.length) return 0;
  let a = ringFlaeche(ringe[0]);
  for (let i = 1; i < ringe.length; i++) a -= ringFlaeche(ringe[i]);
  return Math.max(0, a);
}

// Länge einer Linie (Zaun, Hecke) in Metern: die Summe ihrer Teilstrecken.
// „punkte“ ist eine offene Punktfolge – der letzte Punkt ist NICHT der erste.
export function linienLaenge(punkte) {
  let laenge = 0;
  for (let i = 0; i < punkte.length - 1; i++) {
    laenge += abstandMeter(punkte[i], punkte[i + 1]);
  }
  return laenge;
}

// Die Mitte einer Linie: der Punkt auf halber Strecke (dort steht ihr Etikett
// und der Griff zum Verschieben).
export function linienMitte(punkte) {
  const halb = linienLaenge(punkte) / 2;
  let weg = 0; // bis hierher zurückgelegte Meter
  for (let i = 0; i < punkte.length - 1; i++) {
    const stueck = abstandMeter(punkte[i], punkte[i + 1]);
    if (stueck > 0 && weg + stueck >= halb) {
      const anteil = (halb - weg) / stueck;
      return [
        punkte[i][0] + anteil * (punkte[i + 1][0] - punkte[i][0]),
        punkte[i][1] + anteil * (punkte[i + 1][1] - punkte[i][1]),
      ];
    }
    weg += stueck;
  }
  return [punkte[0][0], punkte[0][1]]; // alle Punkte liegen aufeinander
}

// Die Teilstücke einer von Hand gezeichneten Fläche – als Liste von Vielecken
// (jedes: Außenring und, wenn vorhanden, Löcher). Fast immer ist das einfach
// die Fläche selbst. Wurden ihre Ecken aber „über Kreuz“ angetippt, kreuzen
// sich die Kanten, und sie zerfällt in mehrere Schleifen. Dann zählt jede
// Schleife für sich – so rechnet auch die Flächenbilanz (bilanz.js), und so
// wird die Fläche auf der Karte gefüllt. (Die einfache Formel zöge die
// Schleifen voneinander ab: Ein über Kreuz gezeichnetes Viereck hätte 0 m².)
export function teilstuecke(coords) {
  try {
    const teile = polygonClipping.union([coords]);
    if (teile.length) return teile;
  } catch (e) {
    // Dann eben die Fläche, wie sie ist.
  }
  return [[coords]];
}

// Fläche eines Objekts in m² – egal ob Kreis (Baum), einfache Fläche oder
// zusammengesetzte Fläche (Rest-Rasen). Eine Linie (Zaun, Hecke) hat keine.
export function objektFlaeche(o) {
  if (o.art === "linie") return 0;
  if (o.art === "kreis") return Math.PI * o.radius * o.radius;
  const polys = o.multi ? o.multi : teilstuecke(o.coords);
  return polys.reduce((summe, p) => summe + polygonFlaeche(p), 0);
}
