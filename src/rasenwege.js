// =========================================================================
// Grünriss – Rasen und Wege rechnen (Fahrplan-Schritt 4, Teil B)
// -------------------------------------------------------------------------
// Nach „Automatisch erfassen“ und „Automatisch ergänzen“ sucht Grünriss im
// aktuellen Luftbild des Landes Rasen, Terrassen, Wege, Stellplätze und
// Pools. Dafür läuft eine Kette von Bausteinen:
//
//   Luftbild, Höhen und Gebäude
//     → Raster        (analysebild.js: Farben, Grünmaß, Höhen je Bildpunkt)
//     → Flächen       (flaechen.js: Rasen, Befestigtes, Pools mit Umriss)
//     → Kandidaten    (flaechenvorschlaege.js, ausFlaechen)
//     → Vorschläge    (flaechenvorschlaege.js, ordne: nummeriert, ohne was
//                      schon im Plan steckt oder beantwortet ist)
//
// Diese Datei hält die Kette an EINER Stelle zusammen – so, wie die
// Prüfungen der Bausteine sie auch rechnen (tests/luftbild-nachbau.test.mjs).
// Sie rechnet nur, auf Zahlen-Feldern (Typed Arrays): ohne Karte, ohne
// Oberfläche, ohne Netz. Darum kann sie in einem Web Worker laufen
// (rasenwege-worker.js) – neben der Seite, die dabei bedienbar bleibt.
// Wie sie dorthin kommt (und was geschieht, wenn kein Worker startet),
// steht in hintergrund.js.
//
// Warum nicht einfach auf der Seite? Gemessen (Bauplan, C11): ein Garten
// braucht am iPhone 0,2 bis 0,4 Sekunden, künstliche Extremfälle (441
// Platten in einem Rasen) in Node gut 1 Sekunde – am iPhone das Doppelte.
// So lange hinge die Seite: kein Tipp, kein Ziehen der Karte.
//
//   rechne(eingabe)          die ganze Kette auf einmal (im Worker)
//   rechneSchritte(eingabe)  dieselbe Kette in Schritten (ein Generator):
//                            Er hält nach jedem Baustein und zwischen den
//                            Familien der Flächen (Rasen, Befestigtes,
//                            Pools) kurz an – der Rückfall in Häppchen
//
// Dazu, ganz unten, das Rechnen hinter einem Tipp mit dem Zauberstab
// (zauberstab.js): Auch er rechnet im Web Worker, damit die Seite beim
// Tippen nicht hängt (siehe „Der Zauberstab“ unten und hintergrund.js).
// =========================================================================

import { analyseRaster, jahreszeitVon } from "./analysebild.js";
import { erkenneFlaechenSchritte } from "./flaechen.js";
import { ausFlaechen, maskeDarueber, ordne } from "./flaechenvorschlaege.js";
import { zauberstab } from "./zauberstab.js";

// -------------------------------------------------------------------------
// Die Eingabe
// -------------------------------------------------------------------------
//   bild         das Analysebild von ladeAnalysebild (analysebild.js):
//                { rahmen, rgb, cir, decken, flug, … }
//   gitter       das Höhengitter von ladeHoehen (hoehen.js) – gebraucht
//                werden nur spalten, zeilen, zelle, west, nord und werte
//                (siehe gitterKurz)
//   grundstueck  die Flurstücke als Ringe in UTM ([[ost, nord], …])
//   gebaeude     alle Gebäude des Katasters im Rahmen als Ringe in UTM –
//                auch die der Nachbarn, ohne die unterirdischen (wie bei
//                der Suche nach Bäumen und Hecken)
//   objekte      der Plan, wie er war, als die Rechnung begann (für ordne:
//                was schon im Plan liegt, kommt nicht als Vorschlag)
//   erledigt     die schon beantworteten Vorschläge von Teil B
//   bekannt      (NEU C12) was die Nutzerin schon eingezeichnet hat, je
//                Familie als Ringe in UTM – bekanntAusPlan(objekte) aus
//                flaechenvorschlaege.js, mit dem Plan von demselben
//                Augenblick wie „objekte“ (so macht es der Editor, siehe
//                sucheAusfuehren). Es geht UNVERÄNDERT weiter an
//                erkenneFlaechen, alle vier Listen (rasen, befestigt, pool,
//                beete): Dort gehören diese Flächen zu keinem Fund ihrer
//                Familie – der Rasen endet am gezeichneten Beet, und kahle
//                Beet-Erde im Winterbild wird kein „Weg“ (flaechen.js,
//                Abschnitt 7b). Was die Nutzerin zeichnet, WÄHREND hier
//                gerechnet wird, steht nicht darin: Das regelt danach ordne
//                mit dem Plan von dann (teilBEintragen in editor.js).
//                Fehlt es, wird gerechnet wie ohne Plan.
//   gehoelz      Hecken, Zäune und Bäume in UTM, aus dem Plan und aus der
//                Suche im Höhenmodell (gehoelzFuerAutos aus
//                flaechenvorschlaege.js). Es geht unverändert weiter an
//                erkenneFlaechen: Was darunter liegt, gilt nie als
//                abgestelltes Auto (flaechen.js, Abschnitt 5b). Fehlt es,
//                wird gerechnet wie ohne.
//
// Das Ergebnis:
//   offen        die neuen Vorschläge, nummeriert (ordne)
//   kandidaten   dieselben Funde noch ungeordnet (ausFlaechen) – ändert
//                sich der Plan, bevor die Vorschläge in ihn kommen, ordnet
//                der Editor sie damit neu (siehe teilBEintragen in
//                editor.js)
//   hinweise     die Hinweise von erkenneFlaechen („kaum-gruen“,
//                „ohne-infrarot“ …) – für den Satz in der Leiste
//                (hinweisNachSuche in flaechenvorschlaege.js)
//   flug         das Flugdatum des Luftbilds (wie im Analysebild)
//   decken       ob Farb- und Infrarotbild sich decken (wie im Analysebild)
//   mitInfrarot  ob mit dem Infrarotbild gerechnet wurde
//   zeitMs       wie lange die Kette gerechnet hat (ohne die Pausen)
// Alles darin sind einfache Daten (keine Funktionen): So kommt es aus dem
// Worker zurück.
// -------------------------------------------------------------------------

// Vom Höhengitter nur, was analyseRaster braucht – so ist die Kopie für den
// Worker klein (die Stufen-Nummern und die Zählung bleiben weg).
export function gitterKurz(gitter) {
  if (!gitter) return null;
  const { spalten, zeilen, zelle, west, sued, ost, nord, werte } = gitter;
  return { spalten, zeilen, zelle, west, sued, ost, nord, werte };
}

// Die Kette in Schritten. Ein Generator: Jedes „yield“ ist ein Halt, an dem
// der Aufrufer eine Pause machen darf; das Ergebnis kommt mit „return“.
export function* rechneSchritte(eingabe) {
  const { bild, gitter, grundstueck = [], gebaeude = [], objekte = [], erledigt = [], bekannt = null, gehoelz = null } = eingabe || {};
  if (!bild || !bild.rgb) throw new Error("rasenwege.js: Ohne Luftbild gibt es nichts zu rechnen.");
  const flug = bild.flug || { datum: null, kacheln: [], einheitlich: true };
  // Gemessen wird nur die Zeit des Rechnens – nicht die Pausen dazwischen.
  let zeitMs = 0;
  let t = performance.now();
  const halt = () => {
    zeitMs += performance.now() - t;
  };
  const weiter = () => {
    t = performance.now();
  };

  // 1. Das Raster
  const raster = analyseRaster(bild, { gitter, grundstueck, gebaeude });
  halt();
  yield "raster";
  weiter();

  // 2. Die Flächen – mit einem Halt zwischen den Familien (siehe
  //    erkenneFlaechenSchritte in flaechen.js)
  const schritte = erkenneFlaechenSchritte(raster, { jahreszeit: jahreszeitVon(flug.datum), flug, grundstueck, gebaeude, bekannt, gehoelz });
  let erg;
  for (;;) {
    const s = schritte.next();
    if (s.done) {
      erg = s.value;
      break;
    }
    halt();
    yield s.value;
    weiter();
  }

  // 3. Kandidaten und Vorschläge
  const kandidaten = ausFlaechen(erg, { flug, mitInfrarot: raster.mitInfrarot });
  halt();
  yield "kandidaten";
  weiter();
  const offen = ordne(kandidaten, { objekte, erledigt });
  halt();

  return {
    offen,
    kandidaten,
    hinweise: [...erg.hinweise],
    flug,
    decken: bild.decken || null,
    mitInfrarot: raster.mitInfrarot,
    zeitMs: Math.round(zeitMs),
  };
}

// Die ganze Kette auf einmal (ohne Pausen) – so rechnet der Worker.
export function rechne(eingabe) {
  const schritte = rechneSchritte(eingabe);
  for (;;) {
    const s = schritte.next();
    if (s.done) return s.value;
  }
}

// -------------------------------------------------------------------------
// Der Zauberstab (Fahrplan-Schritt 4) – das Rechnen hinter einem Tipp
// -------------------------------------------------------------------------
// Der Zauberstab (zauberstab.js) fährt den Rand einer Fläche im Luftbild
// nach – auf dem Raster des Gartens (analyseRaster). Ein Tipp braucht dafür
// am Rechner Zehntelsekunden; gemessen mit 4-fach gedrosseltem Prozessor
// (so langsam wie ein älteres Handy) hing die Seite dabei bis 0,26 s, im
// Format des iPhone SE bis 0,41 s (Einbau C9). Darum rechnet auch er im Web
// Worker (rasenwege-worker.js) – startet keiner, auf der Seite (siehe
// neuerZauberRechner in hintergrund.js).
//
// Was er sich zwischen den Tipps merkt, steht in einem „Stand“ – im Worker
// oder (im Rückfall) auf der Seite: das Luftbild mit den Höhen, das Raster
// dazu und das Ergebnis des letzten Tipps (für „Kleiner“ und „Größer“).
//   neuerZauberStand()             → ein leerer Stand
//   zauberDaten(stand, daten)      merkt sich die Daten der Sitzung:
//                                  { bild, gitter, grundstueck } – das
//                                  Luftbild (ladeAnalysebild), das
//                                  Höhengitter (gitterKurz; null ohne
//                                  Höhenmodell: dann ohne Höhenkante) und
//                                  die Flurstücke als Ringe in UTM
//   zauberRaster(stand, gebaeude)  rechnet das Raster schon vorab (dann ist
//                                  der erste Tipp schneller)
//   zauberTipp(stand, auftrag)     der Tipp: { nr, tipp, typ, objekte,
//                                  gebaeude } – nr zählt die Tipps, tipp ist
//                                  [ost, nord] (UTM), typ der gewählte
//                                  Flächen-Typ, objekte der Plan (für das,
//                                  was darüber liegt: maskeDarueber),
//                                  gebaeude alle Gebäude als Ringe in UTM
//                                  (die des Katasters und die des Plans).
//                                  Rückgabe: { nr, geht: true, stufen,
//                                  start, grenzeGefunden, hoehe, hinweis,
//                                  form } (form: die Form der ersten Stufe)
//                                  – oder { nr, geht: false, grund }.
//   zauberForm(stand, { nr, stufe }) → die Form dieser Stufe zum Tipp „nr“
//                                  – oder null, wenn das nicht mehr der
//                                  letzte Tipp ist.
// Das Raster gilt für die Gebäude, mit denen es gerechnet wurde: Kommt ein
// Gebäude dazu (etwa ein eben gezeichnetes Gartenhaus), wird es neu
// gerechnet. Alles, was hinein- und herausgeht, sind einfache Daten – so
// kommt es durch postMessage.
export function neuerZauberStand() {
  return { daten: null, schluessel: null, raster: null, nr: null, erg: null };
}

export function zauberDaten(stand, daten) {
  if (!daten || !daten.bild || !daten.bild.rgb) throw new Error("rasenwege.js: Der Zauberstab braucht ein Luftbild.");
  stand.daten = { bild: daten.bild, gitter: daten.gitter || null, grundstueck: daten.grundstueck || [] };
  stand.schluessel = null;
  stand.raster = null;
  stand.nr = null;
  stand.erg = null;
  return true;
}

export function zauberRaster(stand, gebaeude = []) {
  if (!stand.daten) throw new Error("rasenwege.js: Der Zauberstab hat noch kein Luftbild (zauberDaten).");
  const schluessel = JSON.stringify(gebaeude);
  if (!stand.raster || stand.schluessel !== schluessel) {
    const { bild, gitter, grundstueck } = stand.daten;
    stand.raster = analyseRaster(bild, { gitter, grundstueck, gebaeude });
    stand.schluessel = schluessel;
  }
  return stand.raster;
}

export function zauberTipp(stand, { nr = null, tipp, typ, objekte = [], gebaeude = [] } = {}) {
  const raster = zauberRaster(stand, gebaeude);
  const erg = zauberstab(raster, tipp, {
    typ,
    gefuellt: maskeDarueber(raster, objekte, typ),
    grundstueck: stand.daten.grundstueck,
    gebaeude,
  });
  stand.nr = erg.geht ? nr : null;
  stand.erg = erg.geht ? erg : null;
  if (!erg.geht) return { nr, geht: false, grund: erg.grund };
  return {
    nr,
    geht: true,
    stufen: erg.stufen,
    start: erg.start,
    grenzeGefunden: erg.grenzeGefunden,
    hoehe: erg.hoehe,
    hinweis: erg.hinweis,
    form: erg.form(erg.start),
  };
}

export function zauberForm(stand, { nr = null, stufe } = {}) {
  if (!stand.erg || stand.nr !== nr) return null;
  return stand.erg.form(stufe);
}
