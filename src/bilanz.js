// =========================================================================
// Grünriss – Rest-Rasen und Flächenbilanz (nur Rechnen)
// -------------------------------------------------------------------------
// Zwei Dinge werden hier gerechnet:
//
//   1. Der Rest-Rasen: ein Rasen, der den freien Teil des Grundstücks füllt
//      und sich selbst aktuell hält. Er ist ein gewöhnliches gespeichertes
//      Objekt mit einer zusätzlichen Kennzeichnung:
//        { id, typ: "rasen", art: "flaeche", rest: true, multi: […] }
//      Je Garten gibt es höchstens einen. Seine Form ist immer
//      „Grundstück minus alle anderen Flächen“ (Bäume zählen nicht – Rasen
//      darf unter ihnen liegen).
//
//   2. Die Flächenbilanz: Wie teilt sich das Grundstück auf – bebaut,
//      befestigt, Wasser, Grün, noch offen? In ganzen Quadratmetern und
//      ganzen Prozent, die zusammen genau die Grundstücksfläche bzw. 100
//      ergeben. Eine Hecke zählt darin mit der Fläche ihres Bands als Grün
//      (siehe heckenBand).
//
// Diese Datei kennt weder Karte noch Oberfläche – nur Daten. So lässt sie
// sich ohne Browser prüfen (tests/bilanz.test.mjs).
//
// Ein Grundsatz für alles, was hier verschnitten wird: Es geht immer vom
// Grundstück und von den Umrissen der Objekte aus, so wie sie gezeichnet
// wurden – nie von einem Ergebnis einer früheren Verschneidung. Solche
// Ergebnisse haben Kanten, die „fast, aber nicht ganz“ auf den ursprünglichen
// liegen; verschneidet man sie erneut, entstehen hauchdünne Splitter, oder
// die Bibliothek gibt ganz auf.
//
// Begriffe:
//   Ring     geschlossene Punktfolge [[Länge, Breite], …] (letzter = erster)
//   Vieleck  Liste von Ringen: der Außenring, danach seine Löcher
//   Form     Liste von Vielecken („zusammengesetzte Fläche“). So liegt das
//            Grundstück vor (alle Flurstücke zusammen), und so liefert die
//            Verschneidung (polygon-clipping) ihre Ergebnisse.
// =========================================================================

import polygonClipping from "polygon-clipping";
import { GRUPPEN, TYPEN, gruppeVon, heckenBreite, istHecke, rangVon, typNameVon } from "./typen.js";
// Längen von Zaun und Hecke und die Breite einer Hecke: gemessen wie auf der
// Karte.
import { linienLaenge, meterJeGrad } from "./messen.js";

// Flächen unter diesem Wert (m²) sind keine echten Flächen, sondern
// Rechenreste: Beim Verschneiden bleiben an gemeinsamen Kanten manchmal
// hauchdünne Splitter stehen. 0,001 m² sind 10 cm² – weit über jedem
// Rechenrest und weit unter allem, was sich einzeichnen lässt.
const RECHENREST_QM = 0.001;

// So viele Meter misst ein Grad: von Nord nach Süd überall gleich viel, von
// West nach Ost je nach Breitengrad weniger (siehe ringFlaeche).
const METER_JE_GRAD = 111320;

// -------------------------------------------------------------------------
// Flächen in m²
// -------------------------------------------------------------------------

// Fläche eines Rings in m² (kurze lokale Umrechnung in Meter, dann Gauß'sche
// Trapezformel).
//  - Gerechnet wird vom ersten Punkt des Rings aus: Mit den großen Grad-Zahlen
//    selbst gingen die letzten Stellen verloren – und hier kommt es auch auf
//    sehr kleine Flächen an (Rechenreste erkennen).
//  - „breite“ ist der Breitengrad, für den ein Längengrad in Meter umgerechnet
//    wird. Flächen, die miteinander verglichen werden, müssen denselben
//    benutzen – sonst wichen gleiche Flächen um Winzigkeiten voneinander ab.
function ringFlaeche(ring, breite) {
  if (ring.length < 4) return 0;
  const meterJeLaengengrad = METER_JE_GRAD * Math.cos((breite * Math.PI) / 180);
  const [lng0, lat0] = ring[0];
  const x = (p) => (p[0] - lng0) * meterJeLaengengrad;
  const y = (p) => (p[1] - lat0) * METER_JE_GRAD;
  let doppelt = 0; // doppelte Fläche
  for (let i = 0; i < ring.length - 1; i++) {
    doppelt += x(ring[i]) * y(ring[i + 1]) - x(ring[i + 1]) * y(ring[i]);
  }
  return Math.abs(doppelt) / 2;
}

// Fläche eines Vielecks: Außenring minus Löcher.
function vieleckFlaeche(ringe, breite) {
  if (!ringe.length) return 0;
  let flaeche = ringFlaeche(ringe[0], breite);
  for (let i = 1; i < ringe.length; i++) flaeche -= ringFlaeche(ringe[i], breite);
  return Math.max(0, flaeche);
}

// Der Breitengrad, auf den sich alle Flächen einer Rechnung beziehen: der des
// ersten Punkts der Form (ein Garten ist so klein, dass jeder seiner Punkte
// dafür taugt).
const breiteVon = (form) => form[0][0][0][1];

// Fläche einer Form (aller ihrer Vielecke zusammen) in m². Ohne Angabe gilt
// der Breitengrad ihres ersten Punkts.
export function formFlaeche(form, breite) {
  if (!form.length) return 0;
  const bezug = breite === undefined ? breiteVon(form) : breite;
  return form.reduce((summe, vieleck) => summe + vieleckFlaeche(vieleck, bezug), 0);
}

// Die Form eines Flächen-Objekts: Eine einfache Fläche (coords) ist ein
// einzelnes Vieleck ohne Löcher, eine zusammengesetzte (multi) ist schon eine
// Form.
const formVon = (o) => (o.multi ? o.multi : [[o.coords]]);

// -------------------------------------------------------------------------
// 1. Der Rest-Rasen
// -------------------------------------------------------------------------

// Ist dieses Objekt der Rest-Rasen?
export const istRestRasen = (o) =>
  o.rest === true && o.typ === "rasen" && o.art === "flaeche";

// Die freie Fläche: das Grundstück minus alle Flächen-Objekte der Liste.
// Rückgabe:
//   eine Form        das ist noch frei
//   eine leere Form  es ist nichts mehr frei
//   null             es ließ sich nicht berechnen (kein Grundstück bekannt,
//                    oder die Verschneidung ist gescheitert)
// „verschneide“ ist die Bibliothek, die Flächen verschneidet. Die Tests geben
// hier eine eigene mit, um ein Scheitern nachzustellen.
export function freieFlaeche(grundstueck, objekte, verschneide = polygonClipping) {
  if (!grundstueck || !grundstueck.length) return null;
  const flaechen = objekte.filter((o) => o.art === "flaeche").map(formVon);
  try {
    const frei = flaechen.length
      ? verschneide.difference(grundstueck, ...flaechen)
      : grundstueck;
    // Hauchdünne Splitter sind kein Rasen.
    const breite = breiteVon(grundstueck);
    return frei.filter((vieleck) => vieleckFlaeche(vieleck, breite) >= RECHENREST_QM);
  } catch (fehler) {
    console.warn("Die freie Fläche ließ sich nicht berechnen:", fehler);
    return null;
  }
}

// Führt den Rest-Rasen nach: Er bekommt die Form „Grundstück minus alle
// anderen Flächen“. Rückgabe: die Objektliste auf neuem Stand.
//   - Gibt es keinen Rest-Rasen, bleibt alles, wie es ist.
//   - Ist nichts mehr frei, fällt der Rest-Rasen weg.
//   - Scheitert das Rechnen, bleibt er unverändert: Es darf nie etwas
//     verloren gehen.
// Die übergebene Liste und ihre Objekte werden nicht verändert; der
// Rest-Rasen wird durch ein neues Objekt (mit derselben Kennung) ersetzt.
export function mitAktuellemRestRasen(objekte, grundstueck, verschneide = polygonClipping) {
  const rasen = objekte.find(istRestRasen);
  if (!rasen) return objekte;

  const andere = objekte.filter((o) => o !== rasen);
  const frei = freieFlaeche(grundstueck, andere, verschneide);
  if (frei === null) return objekte; // nicht berechenbar: bisherige Form behalten
  if (frei.length === 0) return andere; // nichts mehr frei: kein Rest-Rasen mehr

  // (Ein Rest-Rasen hat immer „multi“. Stammt er aus einer fremden Datei und
  // trägt stattdessen „coords“, fällt das hier weg.)
  const { coords, ...ohneCoords } = rasen;
  const neu = { ...ohneCoords, multi: frei };
  return objekte.map((o) => (o === rasen ? neu : o));
}

// Sorgt beim Öffnen eines Gartens dafür, dass er höchstens EINEN Rest-Rasen
// hat. Rückgabe: die bereinigte Objektliste (die übergebene bleibt, wie sie
// ist).
//   - Ältere Gärten kennen die Kennzeichnung „rest“ noch nicht. Dort wird
//     der erste Rasen mit zusammengesetzter Fläche („multi“) zum Rest-Rasen
//     – solche Rasen konnten nur aus „Restfläche als Rasen“ oder
//     „Automatisch erfassen“ stammen. Weitere davon fallen weg: Ihre Fläche
//     gehört ohnehin zum Rest-Rasen.
//   - Tragen mehrere Objekte die Kennzeichnung (z. B. in einer Datei von
//     anderswo), bleibt der erste der Rest-Rasen; die anderen fallen weg.
export function mitEinemRestRasen(objekte) {
  // Die Kennzeichnung gilt nur an einem Rasen. Steht sie an etwas anderem,
  // hat sie nichts zu bedeuten und wird entfernt – das Objekt selbst bleibt.
  const liste = objekte.map((o) => {
    if (o.rest === undefined || istRestRasen(o)) return o;
    const { rest, ...ohneKennzeichnung } = o;
    return ohneKennzeichnung;
  });

  const gekennzeichnet = liste.find(istRestRasen);
  if (gekennzeichnet) {
    return liste.filter((o) => o === gekennzeichnet || !istRestRasen(o));
  }

  const istAlterRestRasen = (o) =>
    o.typ === "rasen" && o.art === "flaeche" && Array.isArray(o.multi);
  const erster = liste.find(istAlterRestRasen);
  if (!erster) return liste;
  return liste
    .filter((o) => o === erster || !istAlterRestRasen(o))
    .map((o) => (o === erster ? { ...o, rest: true } : o));
}

// -------------------------------------------------------------------------
// 2. Die Flächenbilanz
// -------------------------------------------------------------------------

// Verteilt eine ganze Zahl („gesamt“, z. B. 2146 m² oder 100 %) nach den
// Anteilen auf ganze Zahlen – so, dass diese zusammen GENAU „gesamt“ ergeben.
// Einfaches Runden schafft das nicht: Drei gleiche Teile von 100 wären
// 33 + 33 + 33 = 99.
//
// Verfahren („größte Reste“): Jeder Teil bekommt zuerst seinen abgerundeten
// Wert. Was dann noch fehlt, geht – je ein Zähler – an die Teile mit dem
// größten Nachkommarest (bei Gleichstand an den früheren in der Liste).
// Die Anteile müssen zusammen 1 ergeben.
export function verteileGanzzahlig(anteile, gesamt) {
  const genau = anteile.map((anteil) => anteil * gesamt);
  const ganze = genau.map(Math.floor);
  let fehlt = gesamt - ganze.reduce((summe, wert) => summe + wert, 0);
  const nachRest = genau
    .map((wert, i) => ({ i, rest: wert - ganze[i] }))
    .sort((a, b) => b.rest - a.rest || a.i - b.i);
  for (const { i } of nachRest) {
    if (fehlt <= 0) break;
    ganze[i]++;
    fehlt--;
  }
  return ganze;
}

// Die Flächenbilanz eines Gartens.
//   grundstueck  die Grundstücksfläche als Form (alle Flurstücke zusammen)
//   objekte      die eingezeichneten Objekte
//   gesamtQm     die Grundstücksfläche in m², wie die App sie überall zeigt
//                (aus dem amtlichen Umriss gerechnet). Fehlt sie, wird die
//                Fläche der Form genommen.
// Rückgabe:
//   {
//     gesamt: 2146,   ganze m² – genau die Summe aller Teile
//     teile: [{ id: "bebaut", name: "Bebaut", anteil: 0.2, qm: 429, prozent: 20 }, …],
//     baeume: 3,      Anzahl der eigenen Bäume
//     nachbarbaeume: 6,  Anzahl der Nachbarbäume (Typ „nachbarbaum“)
//     linien: [{ typ: "zaun", name: "Zaun", meter: 42.3 }, …]
//                     Gesamtlänge je Linien-Typ (siehe linienLaengen)
//   }
// „teile“ nennt die Gruppen in fester Reihenfolge (GRUPPEN in typen.js);
// Gruppen ohne Anteil fehlen. Bäume (Kreise) haben in der Bilanz keine
// Fläche – sie werden nur gezählt, die eigenen und die des Nachbarn
// getrennt (siehe zaehleBaeume). Auch ein Zaun hat keine; eine Hecke zählt
// mit ihrem Band als „Grün“ (siehe heckenBand). Lässt sich die Aufteilung nicht berechnen
// (kein Grundstück bekannt, oder die Verschneidung scheitert), ist „teile“
// leer.
//
// So wird gerechnet:
//   - Wo sich Flächen überlappen, zählt die, die auf der Karte oben liegt.
//     Dazu gehen wir den Stapel von oben nach unten durch und fragen nach
//     jedem Schritt: Wie viel vom Grundstück ist jetzt noch frei? Was ein
//     Schritt an freier Fläche wegnimmt, gehört seiner Gruppe. Was außerhalb
//     des Grundstücks liegt, zählt so von selbst nicht mit.
//   - Die Hecken kommen gleich nach den Gebäuden an die Reihe: Sie zählen
//     über allem anderen, nur nicht über einem Haus.
//   - Liegen im Stapel mehrere Objekte derselben Gruppe direkt übereinander,
//     bilden sie zusammen einen Schritt (das spart Rechenarbeit).
//   - Was am Ende noch frei ist, gehört dem Rest-Rasen – er füllt ja genau
//     das. Gibt es keinen, ist es „Noch offen“.
//   - Die Quadratmeter beziehen sich auf „gesamtQm“: Jede Gruppe bekommt
//     ihren Anteil davon, auf ganze Zahlen verteilt (verteileGanzzahlig).
export function berechneBilanz(grundstueck, objekte, gesamtQm, verschneide = polygonClipping) {
  const { baeume, nachbarbaeume } = zaehleBaeume(objekte);
  const linien = linienLaengen(objekte);
  const bekannt = typeof gesamtQm === "number" && gesamtQm > 0;

  // Fläche je Gruppe, gemessen auf der Karte (m²) – oder null, wenn sie sich
  // nicht berechnen lässt.
  const gemessen = misseGruppen(grundstueck, objekte, verschneide);
  if (gemessen === null) {
    return { gesamt: bekannt ? Math.round(gesamtQm) : 0, teile: [], baeume, nachbarbaeume, linien };
  }

  const summe = GRUPPEN.reduce((s, gruppe) => s + gemessen[gruppe.id], 0);
  const gesamt = Math.round(bekannt ? gesamtQm : summe);
  if (summe <= 0) return { gesamt, teile: [], baeume, nachbarbaeume, linien };

  // Anteile (zusammen 1), daraus ganze m² und ganze Prozent.
  const anteile = GRUPPEN.map((gruppe) => gemessen[gruppe.id] / summe);
  const qm = verteileGanzzahlig(anteile, gesamt);
  const prozent = verteileGanzzahlig(anteile, 100);

  const teile = GRUPPEN.map((gruppe, i) => ({
    id: gruppe.id,
    name: gruppe.name,
    anteil: anteile[i],
    qm: qm[i],
    prozent: prozent[i],
  })).filter((teil) => teil.anteil > 0);

  return { gesamt, teile, baeume, nachbarbaeume, linien };
}

// Bäume zählen – die eigenen und die des Nachbarn getrennt. Jeder Kreis ist
// ein Baum; ein Kreis vom Typ „nachbarbaum“ steht beim Nachbarn (seine Krone
// ragt herein). Auch ein Kreis mit unbekanntem Typ (aus einer fremden Datei)
// zählt als eigener Baum – so wie bisher.
// Rückgabe: { baeume, nachbarbaeume }
export function zaehleBaeume(objekte) {
  const kreise = objekte.filter((o) => o.art === "kreis");
  const nachbarbaeume = kreise.filter((o) => o.typ === "nachbarbaum").length;
  return { baeume: kreise.length - nachbarbaeume, nachbarbaeume };
}

// Die Bäume in Worten – für die Zeile unter der Flächenbilanz (vor Hecke
// und Zaun):
//   nur eigene          „1 Baum“, „3 Bäume“ (wie bisher)
//   eigene und andere   „1 Baum · 6 beim Nachbarn“, „3 Bäume · 1 beim Nachbarn“
//   nur Nachbarbäume    „1 Nachbarbaum“, „6 Nachbarbäume“
//   gar keine           "" (dann steht dort nichts dazu)
export function baeumeText(baeume, nachbarbaeume) {
  const eigene = baeume === 1 ? "1 Baum" : `${baeume} Bäume`;
  if (!(nachbarbaeume > 0)) return baeume > 0 ? eigene : "";
  if (!(baeume > 0)) return nachbarbaeume === 1 ? "1 Nachbarbaum" : `${nachbarbaeume} Nachbarbäume`;
  return `${eigene} · ${nachbarbaeume} beim Nachbarn`;
}

// Zu Zäunen und Hecken nennt die Bilanz außerdem die Länge: je Typ
// zusammengezählt, in der Reihenfolge der Typen (TYPEN in typen.js).
// Rückgabe: z. B. [{ typ: "hecke", name: "Hecke", meter: 18.4 }] – leer, wenn
// es keine Linien gibt.
export function linienLaengen(objekte) {
  const summen = new Map();
  objekte
    .filter((o) => o.art === "linie")
    .forEach((o) => summen.set(o.typ, (summen.get(o.typ) || 0) + linienLaenge(o.coords)));
  // Bekannte Typen in ihrer Reihenfolge, unbekannte (aus einer fremden
  // Datei) dahinter.
  const reihenfolge = Object.keys(TYPEN);
  const platz = (typ) => (reihenfolge.includes(typ) ? reihenfolge.indexOf(typ) : reihenfolge.length);
  return [...summen.keys()]
    .sort((a, b) => platz(a) - platz(b))
    .map((typ) => ({ typ, name: typNameVon(typ), meter: summen.get(typ) }));
}

// -------------------------------------------------------------------------
// Die Fläche einer Hecke: ihr Band
// -------------------------------------------------------------------------
// Eine Hecke ist als Linie gespeichert. Auf der Karte ist sie ein Band, so
// breit, wie sie ist (heckenBreite in typen.js), mit runden Enden und Ecken –
// und genau dieses Band zählt in der Flächenbilanz als Grün.
//
// Gebaut wird es aus einem Stück je Abschnitt: einem Rechteck, so breit wie
// die Hecke. Am Anfang und am Ende der Hecke kommt ein Halbkreis dazu, an
// jeder Ecke außen ein Stück Kreis (ein „Tortenstück“), das die Lücke zum
// nächsten Rechteck füllt. Wo sich Stücke überlappen – innen an den Ecken –,
// zählt die Stelle trotzdem nur einmal: Dafür sorgt die Verschneidung mit dem
// Grundstück.

// So weit springt die Rundung von Ecke zu Ecke: Ein ganzer Kreis hätte 32.
// (Damit fehlen ihm nur 0,6 % seiner Fläche – an den beiden Enden einer
// 0,8 m breiten Hecke zusammen 32 cm².)
const RUNDUNG_SCHRITT = (2 * Math.PI) / 32;

// Die Ecken des Bands werden auf 8 Nachkommastellen gerundet – das ist rund
// ein Millimeter. So liegen Kanten, die aufeinanderliegen sollen, wirklich
// aufeinander, statt sich um den Hauch eines Rechenrests zu kreuzen: Daran
// kann die Verschneidung scheitern.
const aufMillimeter = (grad) => Math.round(grad * 1e8) / 1e8;
// Eine Hecke, die ganz knapp neben der Grenze oder über einer Terrasse endet,
// kann dadurch einen Streifen von einem halben Millimeter übrig lassen – auf
// 50 m Länge gut 0,02 m². Unter diesem Wert (m²) ist das keine Fläche, sonst
// stünde in der Bilanz „Grün 0 m²“.
const HECKEN_REST_QM = 0.05;

// Das Band einer Hecke als Liste seiner Stücke (jedes ein Vieleck). „mehr“
// macht es um so viele Meter breiter (siehe misseGruppen).
function heckenBand(hecke, mehr) {
  const radius = (heckenBreite(hecke) + mehr) / 2;
  // Gerechnet wird in Metern ab dem ersten Punkt – denselben Metern, in denen
  // auch der Editor das Band zeichnet und die Länge misst (UTM, messen.js).
  // Zweimal derselbe Punkt hintereinander zählt einmal.
  const [lng0, lat0] = hecke.coords[0];
  const [ost, nord] = meterJeGrad(hecke.coords[0]);
  const punkte = hecke.coords
    .filter((p, i, alle) => i === 0 || p[0] !== alle[i - 1][0] || p[1] !== alle[i - 1][1])
    .map(([lng, lat]) => [(lng - lng0) * ost, (lat - lat0) * nord]);
  const inGrad = ([x, y]) => [aufMillimeter(lng0 + x / ost), aufMillimeter(lat0 + y / nord)];

  // Ein Bogen um „mitte“, gegen den Uhrzeigersinn um „weite“ gedreht – mit
  // seinem ersten und letzten Punkt (ohne Drehung: nur dieser eine Punkt).
  const bogen = (mitte, von, weite) => {
    const schritte = Math.ceil(weite / RUNDUNG_SCHRITT);
    return Array.from({ length: schritte + 1 }, (_, i) => {
      const winkel = von + (schritte ? (weite * i) / schritte : 0);
      return [mitte[0] + radius * Math.cos(winkel), mitte[1] + radius * Math.sin(winkel)];
    });
  };

  const viertel = Math.PI / 2;
  const richtungen = punkte.slice(1).map((b, i) => Math.atan2(b[1] - punkte[i][1], b[0] - punkte[i][0]));
  return richtungen.map((richtung, i) => {
    const [a, b] = [punkte[i], punkte[i + 1]];
    const rechts = richtung - viertel; // dort liegt die rechte Längsseite …
    const links = richtung + viertel; // … und dort die linke
    // Der Anfang: ein Halbkreis – oder, wenn hier schon ein Stück endet, eine
    // gerade Kante. (Auf ihr liegt der Punkt der Hecke selbst als Ecke: So
    // stoßen zwei Stücke genau aneinander.)
    const anfang = i === 0 ? bogen(a, links, Math.PI) : [...bogen(a, links, 0), a, ...bogen(a, rechts, 0)];
    // Das Ende ebenso – an einer Ecke mit dem Tortenstück auf der Seite, die
    // außen liegt. „drehung“: um so viel biegt die Hecke dort ab (nach links
    // positiv, nach rechts negativ, höchstens eine halbe Drehung).
    let ende;
    if (i === richtungen.length - 1) {
      ende = bogen(b, rechts, Math.PI);
    } else {
      const drehung = Math.atan2(Math.sin(richtungen[i + 1] - richtung), Math.cos(richtungen[i + 1] - richtung));
      ende = [
        ...bogen(b, rechts, Math.max(0, drehung)),
        b,
        ...bogen(b, links + Math.min(0, drehung), Math.max(0, -drehung)),
      ];
    }
    const ring = [...anfang, ...ende].map(inGrad);
    return [[...ring, ring[0]]];
  });
}

// Kann das Band dieser Hecke das Grundstück überhaupt berühren? Verglichen
// werden die Rechtecke um beide. (Eine Hecke, die ganz beim Nachbarn steht,
// kostet so keine Rechenzeit – und kann nichts zum Scheitern bringen.)
function reichtAnsGrundstueck(hecke, grundstueck) {
  const meter = meterJeGrad(hecke.coords[0]);
  const ecken = grundstueck.flatMap((vieleck) => vieleck[0]);
  return [0, 1].every((achse) => {
    const rand = heckenBreite(hecke) / meter[achse];
    const linie = hecke.coords.map((p) => p[achse]);
    const grenze = ecken.map((p) => p[achse]);
    return Math.max(...linie) + rand >= Math.min(...grenze) && Math.min(...linie) - rand <= Math.max(...grenze);
  });
}

// Die Rundungen der Hecken-Bänder sind für die Verschneidung die schwierigste
// Aufgabe. Scheitert sie daran einmal (an absichtlich schwierigen Gärten
// ausprobiert: in etwa einem von 300), geht deshalb nicht gleich die ganze
// Bilanz verloren: Der nächste Versuch macht die Hecken wenige Millimeter
// schmaler oder breiter – dann treffen ihre Kanten andere Stellen, und an den
// ganzen m² ändert das so gut wie nichts. Hülfe auch das nie, zählten sie
// dieses eine Mal nicht mit; alle anderen Zahlen stünden trotzdem da.
const VERSUCHE_MEHR = [0, -0.002, 0.004, -0.006, 0.008]; // Meter

// Misst, wie viel vom Grundstück jede Gruppe bedeckt. Rückgabe: je Gruppe die
// Fläche in m² ({ bebaut: …, befestigt: …, wasser: …, gruen: …, offen: … }) –
// oder null, wenn es sich nicht berechnen lässt.
function misseGruppen(grundstueck, objekte, verschneide) {
  if (!grundstueck || !grundstueck.length) return null;
  const flaechen = objekte.filter((o) => o.art === "flaeche");
  const hecken = objekte.filter((o) => istHecke(o) && o.coords.length > 1 && reichtAnsGrundstueck(o, grundstueck));

  if (hecken.length) {
    for (const mehr of VERSUCHE_MEHR) {
      try {
        return misseStapel(grundstueck, flaechen, hecken, mehr, verschneide);
      } catch (fehler) {
        console.warn("Flächenbilanz: Die Hecken ließen sich nicht verschneiden – neuer Versuch.", fehler);
      }
    }
  }
  try {
    return misseStapel(grundstueck, flaechen, [], 0, verschneide);
  } catch (fehler) {
    console.warn("Die Flächenbilanz ließ sich nicht berechnen:", fehler);
    return null;
  }
}

// Die eigentliche Messung: den Stapel von oben nach unten durchgehen (siehe
// berechneBilanz). Scheitert die Verschneidung, wirft sie einen Fehler.
function misseStapel(grundstueck, flaechen, hecken, mehr, verschneide) {
  const gemessen = {};
  GRUPPEN.forEach((gruppe) => (gemessen[gruppe.id] = 0));
  const breite = breiteVon(grundstueck);

  // Die Flächen in der Stapelfolge der Karte (wie in editor.js: nach Rang,
  // bei gleichem Rang liegt das später angelegte oben) – hier von oben nach
  // unten. Der Rest-Rasen kommt am Schluss gesondert an die Reihe.
  const restRasen = flaechen.find(istRestRasen);
  const vonOben = flaechen
    .filter((o) => o !== restRasen)
    .sort((a, b) => rangVon(a) - rangVon(b))
    .reverse()
    .map((o) => ({ gruppe: gruppeVon(o), rang: rangVon(o), formen: [formVon(o)] }));
  // Alle Hecken zusammen sind ein Schritt für sich: gleich unter den Gebäuden
  // und über allem anderen.
  if (hecken.length) {
    const unter = vonOben.findIndex((schritt) => schritt.rang < TYPEN.haus.rang);
    const formen = hecken.flatMap((o) => heckenBand(o, mehr));
    vonOben.splice(unter < 0 ? vonOben.length : unter, 0, { gruppe: gruppeVon(hecken[0]), formen });
  }

  let frei = formFlaeche(grundstueck, breite); // m², die noch nichts bedeckt
  const formen = []; // die Formen aller Objekte, die schon an der Reihe waren
  let i = 0;
  while (i < vonOben.length) {
    // Ein Schritt: dieses Objekt und alle direkt darunter, die zur selben
    // Gruppe gehören.
    const gruppe = vonOben[i].gruppe;
    while (i < vonOben.length && vonOben[i].gruppe === gruppe) {
      formen.push(...vonOben[i].formen);
      i++;
    }
    const nochFrei = formFlaeche(verschneide.difference(grundstueck, ...formen), breite);
    // (Rechnerisch kann „nochFrei“ um einen Hauch über „frei“ liegen – es
    // wird aber nie etwas frei, wenn eine Fläche dazukommt.)
    gemessen[gruppe] += Math.max(0, frei - nochFrei);
    frei = Math.min(frei, nochFrei);
  }
  gemessen[restRasen ? gruppeVon(restRasen) : "offen"] += frei;

  // Rechenreste sind keine Flächen.
  const kleinstes = hecken.length ? HECKEN_REST_QM : RECHENREST_QM;
  GRUPPEN.forEach((gruppe) => {
    if (gemessen[gruppe.id] < kleinstes) gemessen[gruppe.id] = 0;
  });
  return gemessen;
}

// -------------------------------------------------------------------------
// Die amtliche Fläche
// -------------------------------------------------------------------------

// Die amtliche Fläche aller Flurstücke zusammen (m² laut Kataster) – oder
// null, wenn sie nicht für JEDES Flurstück bekannt ist.
export function amtlicheFlaecheVon(flurstuecke) {
  if (!flurstuecke || flurstuecke.length === 0) return null;
  let summe = 0;
  for (const f of flurstuecke) {
    const flaeche = f.amtlicheFlaeche;
    if (typeof flaeche !== "number" || !Number.isFinite(flaeche) || flaeche <= 0) {
      return null;
    }
    summe += flaeche;
  }
  return summe;
}

// Die amtliche Fläche – aber nur, wenn sie neben der gerechneten Fläche
// genannt werden soll: wenn sie für alle Flurstücke bekannt ist UND, auf
// ganze m² gerundet, von der gerechneten abweicht. Sonst null (zweimal
// dieselbe Zahl zu zeigen, hilft niemandem).
export function abweichendeAmtlicheFlaeche(flurstuecke, gerechnetQm) {
  const amtlich = amtlicheFlaecheVon(flurstuecke);
  if (amtlich === null) return null;
  return Math.round(amtlich) !== Math.round(gerechnetQm) ? amtlich : null;
}
