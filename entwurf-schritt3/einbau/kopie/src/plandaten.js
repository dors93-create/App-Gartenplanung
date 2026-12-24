// =========================================================================
// Grünriss – Daten für die Planansicht (nur Rechnen)          [ENTWURF]
// -------------------------------------------------------------------------
// Macht aus einem gespeicherten Garten (Aufbau siehe gaerten.js, Format 5)
// das, was die Planansicht („Plan ansehen“) zeichnet – alles in Metern auf
// dem Grundstück:
//   x nach Osten, y nach Norden, (0, 0) = Südwest-Ecke des Rahmens um das
//   Grundstück (Norden ist oben, wie im Prototyp der Planansicht).
//
// Grundsätze:
//   - Der Garten bleibt unverändert. Gespeichert wird hier nie etwas: Die
//     Planansicht ist nur zum Ansehen. (Auch ein Garten von früher wird nur
//     für das Blatt umgestellt – genau wie beim bloßen Öffnen im Editor.)
//   - Gemessen wird mit denselben Bausteinen wie im Editor (messen.js,
//     bilanz.js, gaerten.js). So stehen auf dem Blatt dieselben Zahlen wie
//     auf den Etiketten der Karte und in der Flächenbilanz.
//   - Vorschläge (Schritt 2) sind keine Objekte: Sie kommen nicht aufs Blatt,
//     es wird nur gezählt, wie viele noch zu prüfen sind.
//
// Diese Datei kennt weder Karte noch Oberfläche – darum lässt sie sich ohne
// Browser prüfen (tests/plandaten.test.mjs).
// =========================================================================

import polygonClipping from "polygon-clipping";
import proj4 from "proj4";
// Messen – wie im Editor (in UTM-Metern, wie das Kataster).
import { nachLngLat, objektFlaeche, linienLaenge, teilstuecke } from "./messen.js";
// Rest-Rasen und Flächenbilanz – wie im Editor.
import { berechneBilanz, abweichendeAmtlicheFlaeche, freieFlaeche, istRestRasen, mitAktuellemRestRasen, mitEinemRestRasen } from "./bilanz.js";
// Name, Stapelfolge und Gruppe eines Typs – wie im Editor.
import { istBekannterTyp, typNameVon, rangVon, gruppeVon } from "./typen.js";
// Grundstücksfläche wie in „Meine Gärten“ und in der Flächenbilanz.
import { flaecheVon } from "./gaerten.js";

// So weit (Meter) um das Grundstück herum wird noch gezeichnet: Was dort
// liegt, gehört zum Bild – eine Hecke auf der Grenze, die Krone eines
// Nachbarbaums, die hereinragt (das Höhenmodell sucht ebenso weit, siehe
// RAND_M in hoehen.js).
export const UMGEBUNG_M = 15;
// Rand (Meter) um alles Gezeichnete – Platz für die Linie des Grundstücks.
export const RAND_M = 1;

// Punkt [Länge, Breite] -> [Ostwert, Nordwert] in Metern (UTM32). Dieselbe
// Umrechnung wie in messen.js (dort heißt sie nachUtm, ist aber nicht nach
// außen gegeben – und der Test vorschlaege.test.mjs prüft genau, welche
// Funktionen messen.js anbietet). Darum hier noch einmal, wie auch in
// grundstueck.js und bestand.js.
proj4.defs("EPSG:25832", "+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs");
const umrechner = proj4("EPSG:4326", "EPSG:25832");
function nachUtm(p) {
  const [e, n] = umrechner.forward([p[0], p[1]]);
  if (Number.isFinite(e) && Number.isFinite(n)) return [e, n];
  // Sehr weit weg von NRW (nur aus einer von Hand bearbeiteten Datei möglich):
  // wie in messen.js die einfache Umrechnung – Hauptsache, es kommt eine Zahl.
  return [p[0] * 111320 * Math.cos((p[1] * Math.PI) / 180), p[1] * 111320];
}

// Typen, die die Planansicht schon kennt, auch wenn typen.js sie (noch)
// nicht führt: Den Nachbarbaum bringt Schritt 2 mit. Ohne diesen Eintrag
// läge er in der Stapelfolge in der Mitte (rangVon) – unter den Beeten.
const ERSATZ = {
  nachbarbaum: { name: "Nachbarbaum", rang: 5 },
};

const nameVon = (typ) => (istBekannterTyp(typ) ? typNameVon(typ) : ERSATZ[typ]?.name || typNameVon(typ));
const rangVonObjekt = (o) => (istBekannterTyp(o.typ) ? rangVon(o) : ERSATZ[o.typ]?.rang ?? rangVon(o));

// -------------------------------------------------------------------------
// Kleine Helfer für Formen
// -------------------------------------------------------------------------
// Begriffe wie in bilanz.js: Ring = geschlossene Punktfolge, Vieleck = Ring
// mit Löchern, Form = Liste von Vielecken.

// Ein Ring in Grad -> derselbe Ring in UTM-Metern.
const ringUtm = (ring) => ring.map(nachUtm);

// Umriss (Rechteck) um viele Punkte.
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
const alleEcken = (form) => form.flat(2);

// -------------------------------------------------------------------------
// Ein Objekt des Gartens -> ein Objekt des Blatts (noch in UTM-Metern)
// -------------------------------------------------------------------------
function blattObjekt(o) {
  const basis = {
    id: o.id,
    typ: o.typ,
    art: o.art,
    typName: nameVon(o.typ),
    rang: rangVonObjekt(o),
    gruppe: o.art === "flaeche" ? gruppeVon(o) : null,
  };
  if (o.name) basis.name = o.name;
  if (o.hoehe) basis.hoehe = o.hoehe;
  if (o.breite) basis.breite = o.breite;
  if (o.herkunft) basis.herkunft = { ...o.herkunft };
  if (istRestRasen(o)) basis.rest = true;

  if (o.art === "kreis") {
    const mitte = nachUtm(o.center);
    return { ...basis, mitte, radius: o.radius, durchmesser: 2 * o.radius, flaeche: objektFlaeche(o), umriss: { x1: mitte[0] - o.radius, y1: mitte[1] - o.radius, x2: mitte[0] + o.radius, y2: mitte[1] + o.radius } };
  }
  if (o.art === "linie") {
    const punkte = o.coords.map(nachUtm);
    return { ...basis, punkte, laenge: linienLaenge(o.coords), umriss: umrissVon(punkte) };
  }
  // Fläche: der Rest-Rasen hat „multi“; eine von Hand „über Kreuz“
  // gezeichnete Fläche zerfällt in ihre Schleifen – so wie der Editor sie
  // füllt und misst (teilstuecke in messen.js).
  const formGrad = o.multi ? o.multi : teilstuecke(o.coords);
  const form = formGrad.map((vieleck) => vieleck.map(ringUtm));
  return { ...basis, form, flaeche: objektFlaeche(o), umriss: umrissVon(alleEcken(form)) };
}

// Verschiebt alle Punkte eines Blatt-Objekts um den Ursprung.
function verschoben(o, [ox, oy]) {
  const p = ([x, y]) => [x - ox, y - oy];
  const neu = { ...o, umriss: { x1: o.umriss.x1 - ox, y1: o.umriss.y1 - oy, x2: o.umriss.x2 - ox, y2: o.umriss.y2 - oy } };
  if (o.mitte) neu.mitte = p(o.mitte);
  if (o.punkte) neu.punkte = o.punkte.map(p);
  if (o.form) neu.form = o.form.map((vieleck) => vieleck.map((ring) => ring.map(p)));
  return neu;
}

// -------------------------------------------------------------------------
// Der ganze Garten -> das Blatt
// -------------------------------------------------------------------------
// Rückgabe:
//   { fehler: "kein-umriss" }  wenn ein Flurstück noch keinen gespeicherten
//                              Umriss hat (übernommene alte Pläne – sie
//                              bekommen ihn beim ersten „Weiter planen“)
//   sonst {
//     name, flaeche (m², gerechnet wie die Flächenbilanz), amtlich (oder null),
//     ursprung [ost, nord] (UTM-Punkt, der (0, 0) ist),
//     rahmen { x1, y1, x2, y2 } (Meter; was zu zeichnen ist),
//     grundstueck (Form in Metern: alle Flurstücke vereinigt),
//     flurstuecke [{ id, ring }] (je Flurstück; für innere Grenzen),
//     objekte (in Stapelfolge: unten zuerst; bei gleichem Rang die größere
//              Fläche zuerst, damit kleine obenauf liegen),
//     offen (Form in Metern: der noch offene Rest – leer, wenn ein
//            Rest-Rasen alles füllt), offenQm (wie in der Flächenbilanz),
//     baeume, nachbarbaeume (Anzahl), linien (Längen je Typ),
//     ausserhalb (Objekte weit weg vom Grundstück: nicht gezeichnet),
//     vorschlaegeOffen (noch zu prüfende Vorschläge: nicht gezeichnet)
//   }
export function planAusGarten(garten) {
  const flurstuecke = garten.flurstuecke || [];
  if (!flurstuecke.length || flurstuecke.some((f) => !f.ring25832)) return { fehler: "kein-umriss" };

  // Grundstück in Metern (für das Blatt) und in Grad (für Rest-Rasen und
  // Bilanz – so rechnet auch der Editor, siehe editor.starten).
  const ringeGrad = flurstuecke.map((f) => f.ring25832.map((p) => nachLngLat(p)));
  let grundstueckGrad = null;
  try {
    grundstueckGrad = polygonClipping.union(...ringeGrad.map((r) => [r]));
  } catch (e) {
    grundstueckGrad = null;
  }
  let grundstueckM;
  try {
    grundstueckM = polygonClipping.union(...flurstuecke.map((f) => [f.ring25832]));
  } catch (e) {
    grundstueckM = flurstuecke.map((f) => [f.ring25832]);
  }

  // Die Objekte so, wie der Editor sie beim Öffnen zeigt: höchstens ein
  // Rest-Rasen, und der in seiner aktuellen Form. (Nur für das Blatt – der
  // Garten selbst bleibt, wie er ist.)
  const objekteGarten = mitAktuellemRestRasen(mitEinemRestRasen(garten.objekte || []), grundstueckGrad);

  // Zahlen wie in der Flächenbilanz.
  const flaeche = flaecheVon(garten);
  const bilanz = berechneBilanz(grundstueckGrad, objekteGarten, flaeche);
  const offenTeil = bilanz.teile.find((t) => t.id === "offen");
  const frei = objekteGarten.some(istRestRasen) ? [] : freieFlaeche(grundstueckGrad, objekteGarten) || [];

  // Rahmen: das Grundstück, dazu, was in seiner Umgebung liegt.
  const umGrundstueck = umrissVon(alleEcken(grundstueckM));
  const umgebung = { x1: umGrundstueck.x1 - UMGEBUNG_M, y1: umGrundstueck.y1 - UMGEBUNG_M, x2: umGrundstueck.x2 + UMGEBUNG_M, y2: umGrundstueck.y2 + UMGEBUNG_M };
  const alle = objekteGarten.map(blattObjekt);
  const drin = alle.filter((o) => ueberlappen(o.umriss, umgebung));
  const rahmenUtm = { ...umGrundstueck };
  for (const o of drin) {
    rahmenUtm.x1 = Math.min(rahmenUtm.x1, Math.max(o.umriss.x1, umgebung.x1));
    rahmenUtm.y1 = Math.min(rahmenUtm.y1, Math.max(o.umriss.y1, umgebung.y1));
    rahmenUtm.x2 = Math.max(rahmenUtm.x2, Math.min(o.umriss.x2, umgebung.x2));
    rahmenUtm.y2 = Math.max(rahmenUtm.y2, Math.min(o.umriss.y2, umgebung.y2));
  }
  const ursprung = [rahmenUtm.x1 - RAND_M, rahmenUtm.y1 - RAND_M];
  const p = ([x, y]) => [x - ursprung[0], y - ursprung[1]];

  // Stapelfolge wie auf der Karte (rang in typen.js); bei gleichem Rang
  // liegt die kleinere Fläche oben.
  const objekte = drin
    .map((o) => verschoben(o, ursprung))
    .sort((a, b) => a.rang - b.rang || (b.flaeche || 0) - (a.flaeche || 0));

  const offen = frei.map((vieleck) => vieleck.map((ring) => ring.map((q) => p(nachUtm(q)))));
  const vorschlaege = garten.vorschlaege && Array.isArray(garten.vorschlaege.offen) ? garten.vorschlaege.offen.length : 0;

  return {
    name: garten.name,
    flaeche: bilanz.gesamt,
    amtlich: abweichendeAmtlicheFlaeche(flurstuecke, bilanz.gesamt),
    ursprung,
    rahmen: { x1: 0, y1: 0, x2: rahmenUtm.x2 - ursprung[0] + RAND_M, y2: rahmenUtm.y2 - ursprung[1] + RAND_M },
    grundstueck: grundstueckM.map((vieleck) => vieleck.map((ring) => ring.map(p))),
    flurstuecke: flurstuecke.map((f) => ({ id: f.id, ring: f.ring25832.map(p) })),
    objekte,
    offen,
    offenQm: offenTeil ? offenTeil.qm : 0,
    baeume: objekte.filter((o) => o.typ === "baum").length,
    nachbarbaeume: objekte.filter((o) => o.typ === "nachbarbaum").length,
    linien: bilanz.linien,
    ausserhalb: alle.length - drin.length,
    vorschlaegeOffen: vorschlaege,
  };
}

// Welches Objekt liegt unter einem Punkt (Meter auf dem Blatt)? Wie im
// Editor: Liegen mehrere übereinander, gilt das kleinste (so bleibt ein
// Baum oder Beet auf dem Rasen erreichbar). Linien treffen bis „spiel“
// Meter daneben. Rückgabe: das Objekt oder null.
export function objektBei(plan, [x, y], spiel = 0.5) {
  const imRing = (ring) => {
    let drin = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i], [xj, yj] = ring[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) drin = !drin;
    }
    return drin;
  };
  const imVieleck = (vieleck) => imRing(vieleck[0]) && !vieleck.slice(1).some(imRing);
  const zurStrecke = ([ax, ay], [bx, by]) => {
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
    return Math.hypot(x - ax - t * dx, y - ay - t * dy);
  };
  let bestes = null, kleinste = Infinity;
  for (const o of plan.objekte) {
    let groesse = null;
    if (o.art === "kreis" && Math.hypot(x - o.mitte[0], y - o.mitte[1]) <= o.radius) groesse = o.flaeche;
    else if (o.art === "flaeche" && o.form.some(imVieleck)) groesse = o.flaeche;
    else if (o.art === "linie" && o.punkte.slice(1).some((q, i) => zurStrecke(o.punkte[i], q) <= spiel + (o.breite || 0) / 2)) groesse = 0;
    if (groesse !== null && groesse < kleinste) { kleinste = groesse; bestes = o; }
  }
  return bestes;
}
