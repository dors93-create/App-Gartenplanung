// =========================================================================
// Grünriss – Rasen und Wege im Hintergrund rechnen (Fahrplan-Schritt 4)
// -------------------------------------------------------------------------
// Die Kette für Rasen und Wege (rasenwege.js) braucht am Handy bis zu
// einigen Zehntelsekunden, in Extremfällen Sekunden. Liefe sie auf der
// Seite selbst, hinge so lange alles: kein Tipp, kein Ziehen der Karte,
// keine Antwort in der Prüf-Karte. Darum rechnet sie in einem Web Worker
// (rasenwege-worker.js) – einem eigenen kleinen Programm neben der Seite.
//
// Startet der Worker nicht (ein sehr alter Browser, ein Fehler beim Laden),
// rechnet die Seite selbst – aber in Häppchen: nach jedem Baustein und
// zwischen den Familien der Flächen (Rasen, Befestigtes, Pools) eine kurze
// Pause (setTimeout), in der der Browser zeichnen und Tipps annehmen kann.
// Das Ergebnis ist in beiden Fällen dasselbe.
//
//   rechneImHintergrund(eingabe, { signal }) → Promise auf das Ergebnis
//     eingabe  wie bei rechne in rasenwege.js (Luftbild, Höhen, Gebäude,
//              Plan, Antworten und was schon eingezeichnet ist) – beide Wege
//              bekommen sie unverändert, der Worker als Kopie
//     signal   ein AbortSignal: Bricht es ab („Schließen“, ein anderer
//              Garten), wird der Worker beendet (terminate) bzw. hören die
//              Häppchen auf – das Versprechen scheitert dann mit einem
//              Fehler namens „AbortError“ (still zu behandeln).
//   Andere Fehler: einer im Programm (die Kette selbst scheiterte) oder
//   „zu lange“ (der Worker antwortet nicht binnen WARTEZEIT_MS).
//
// Das Luftbild wird dem Worker KOPIERT, nicht übergeben: Die Ablage der
// Sitzung behält es (für den Zauberstab und eine zweite Suche, siehe
// editor.js) – ein übergebenes Feld wäre auf der Seite danach leer. Eine
// Kopie von 2 bis 4 MB dauert nur Millisekunden.
//
// Ebenso der Zauberstab (unten, neuerZauberRechner): Er rechnet in einem
// Worker, der eine ganze Sitzung im Editor lebt und sich Luftbild und
// Raster merkt – die Seite schickt ihm nur den Tipp und bekommt die Form
// zurück.
// =========================================================================

import { neuerZauberStand, rechneSchritte, zauberDaten, zauberForm, zauberRaster, zauberTipp } from "./rasenwege.js";

// So lange wartet die Seite höchstens auf den Worker (Millisekunden). Ein
// Garten braucht Zehntelsekunden, der künstliche Extremfall am iPhone gut
// 2 Sekunden – 60 Sekunden heißen also: Er hängt. Dann endet die Suche mit
// einem Fehler, statt ewig „Suche Rasen und Wege …“ zu sagen.
export const WARTEZEIT_MS = 60000;

// Ein Abbruch – ein Fehler mit dem Namen „AbortError“, wie bei fetch.
// „was“: welche Rechnung (für die Meldung).
function abbruchFehler(was = "Die Rechnung für Rasen und Wege") {
  const fehler = new Error(`${was} wurde abgebrochen.`);
  fehler.name = "AbortError";
  return fehler;
}

// Den Worker anlegen – oder null, wenn der Browser keinen kann. (Die
// Schreibweise mit „new URL(…, import.meta.url)“ ist die, an der Vite den
// Worker erkennt und mit seinen Bausteinen zusammen ausliefert.) „warnung“:
// was auf der Konsole steht, wenn er nicht startet.
function neuerWorker(warnung = "Rasen und Wege: Der Web Worker startet nicht – es wird in Häppchen gerechnet.") {
  if (typeof Worker !== "function") return null;
  try {
    return new Worker(new URL("./rasenwege-worker.js", import.meta.url), { type: "module" });
  } catch (fehler) {
    console.warn(warnung, fehler);
    return null;
  }
}

// rechneImHintergrund(eingabe, { signal, mitWorker }) – siehe oben.
// mitWorker false: gleich in Häppchen (für die Prüfungen ohne Browser).
export function rechneImHintergrund(eingabe, { signal = null, mitWorker = true } = {}) {
  if (signal && signal.aborted) return Promise.reject(abbruchFehler());
  const worker = mitWorker ? neuerWorker() : null;
  if (!worker) return inHaeppchen(eingabe, signal);
  return new Promise((erfuellt, scheitert) => {
    let fertig = false;
    const ende = () => {
      fertig = true;
      clearTimeout(uhr);
      if (signal) signal.removeEventListener("abort", beiAbbruch);
      worker.terminate();
    };
    const beiAbbruch = () => {
      if (fertig) return;
      ende();
      scheitert(abbruchFehler());
    };
    // Startet der Worker nicht (sein Programm lädt nicht, der Browser kennt
    // keine Module im Worker), meldet er einen Fehler, bevor er etwas
    // rechnet: Dann rechnet die Seite in Häppchen weiter.
    const rueckfall = (ereignis) => {
      if (fertig) return;
      ende();
      console.warn("Rasen und Wege: Der Web Worker startet nicht – es wird in Häppchen gerechnet.", (ereignis && ereignis.message) || "");
      inHaeppchen(eingabe, signal).then(erfuellt, scheitert);
    };
    const uhr = setTimeout(() => {
      if (fertig) return;
      ende();
      scheitert(new Error("Die Rechnung für Rasen und Wege hat zu lange gedauert."));
    }, WARTEZEIT_MS);
    if (signal) signal.addEventListener("abort", beiAbbruch, { once: true });
    worker.addEventListener("error", (ereignis) => {
      if (ereignis && ereignis.preventDefault) ereignis.preventDefault(); // (nicht noch einmal auf der Konsole)
      rueckfall(ereignis);
    });
    worker.addEventListener("messageerror", rueckfall);
    worker.addEventListener("message", (ereignis) => {
      if (fertig) return;
      ende();
      const antwort = ereignis.data || {};
      if (antwort.fehler) scheitert(new Error("Rasen und Wege: " + antwort.fehler));
      else erfuellt(antwort.ergebnis);
    });
    worker.postMessage({ nr: 1, eingabe });
  });
}

// Die Kette auf der Seite selbst, in Häppchen: nach jedem Halt der Kette
// (siehe rechneSchritte in rasenwege.js) eine Pause mit setTimeout. Bricht
// „signal“ ab, endet es beim nächsten Halt.
function inHaeppchen(eingabe, signal) {
  return new Promise((erfuellt, scheitert) => {
    let schritte;
    try {
      schritte = rechneSchritte(eingabe);
    } catch (fehler) {
      scheitert(fehler);
      return;
    }
    const weiter = () => {
      if (signal && signal.aborted) {
        scheitert(abbruchFehler());
        return;
      }
      let s;
      try {
        s = schritte.next();
      } catch (fehler) {
        scheitert(fehler);
        return;
      }
      if (s.done) erfuellt(s.value);
      else setTimeout(weiter, 0);
    };
    setTimeout(weiter, 0);
  });
}

// =========================================================================
// Der Zauberstab im Hintergrund (Fahrplan-Schritt 4)
// =========================================================================
// Ein Tipp mit dem Zauberstab hielt die Seite auf der Seite gerechnet zu
// lange auf: gemessen mit 4-fach gedrosseltem Prozessor (so langsam wie ein
// älteres Handy) bis 0,26 s am Rechner und 0,41 s im Format des iPhone SE
// (Einbau C9 – die Grenze war 0,1 s). Darum rechnet er im selben Worker wie
// Rasen und Wege (rasenwege-worker.js, das Rechnen in rasenwege.js).
//
//   neuerZauberRechner({ mitWorker }) → {
//     vorbereiten(daten, gebaeude)  Luftbild und Raster schon vor dem ersten
//                                   Tipp in den Worker (dann ist der erste
//                                   Tipp schneller)
//     tipp(daten, auftrag)  → Promise auf das Ergebnis (wie zauberTipp)
//     form(auftrag)         → Promise auf die Form einer Stufe (wie
//                             zauberForm; null, wenn der Tipp nicht mehr
//                             der letzte ist)
//     beende()              beendet den Worker; was noch wartet, scheitert
//                           mit „AbortError“
//   }
//   daten     { bild, gitter, grundstueck } (siehe zauberDaten in
//             rasenwege.js) – je Sitzung dasselbe Objekt: Dem Worker wird es
//             nur geschickt (kopiert), wenn es neu ist.
//   gebaeude  alle Gebäude als Ringe in UTM
//   auftrag   wie bei zauberTipp bzw. zauberForm in rasenwege.js
// Ein Rechner gehört zu einer Sitzung im Editor: angelegt beim ersten
// Gebrauch des Zauberstabs, beendet beim Schließen (oder wenn ein anderer
// Garten aufgeht). Startet der Worker nicht oder fällt er aus (er meldet
// einen Fehler, antwortet nicht binnen WARTEZEIT_ZAUBER_MS), rechnet die
// Seite selbst – jeweils erst nach dem nächsten Bild, so ist die
// Wartemarke im Editor schon zu sehen; was gerade auf den Worker wartete,
// wird dann auf der Seite gerechnet. Ein Fehler beim Rechnen (einer im
// Programm) kommt als Fehler an.
// mitWorker false: gleich auf der Seite (für die Prüfungen ohne Browser);
// wartezeitMs: statt WARTEZEIT_ZAUBER_MS (für die Prüfungen).

// So lange wartet die Seite höchstens auf eine Antwort des Workers zum
// Zauberstab (Millisekunden). Ein Tipp braucht Zehntelsekunden – kommt bis
// dahin nichts, hängt er: Dann rechnet die Seite selbst.
export const WARTEZEIT_ZAUBER_MS = 20000;

// Nach dem nächsten Bild (requestAnimationFrame – ohne Browser gleich).
function nachDemNaechstenBild() {
  return new Promise((weiter) => {
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => setTimeout(weiter, 0));
    else setTimeout(weiter, 0);
  });
}

export function neuerZauberRechner({ mitWorker = true, wartezeitMs = WARTEZEIT_ZAUBER_MS } = {}) {
  // Der Stand auf der Seite – nur im Rückfall gebraucht – und für welche
  // Daten er gilt.
  const seite = neuerZauberStand();
  let seiteDaten = null;
  // Der Worker (oder null) und die Daten, die er schon hat.
  let worker = mitWorker ? neuerWorker("Zauberstab: Der Web Worker startet nicht – es wird auf der Seite gerechnet.") : null;
  let workerDaten = null;
  // Der letzte Tipp { daten, auftrag } – fällt der Worker aus, rechnet die
  // Seite ihn nach, damit „Kleiner“ und „Größer“ weiter gehen.
  let letzterTipp = null;
  // Was auf eine Antwort des Workers wartet: nr → { erfuellt, scheitert,
  // rechnung (dasselbe auf der Seite), uhr }.
  const wartend = new Map();
  let zaehler = 0;
  let beendet = false;

  // Die Rechnung auf der Seite – nach dem nächsten Bild.
  function aufDerSeite(rechnung) {
    return nachDemNaechstenBild().then(() => {
      if (beendet) throw abbruchFehler("Die Rechnung des Zauberstabs");
      return rechnung();
    });
  }
  // Der Stand auf der Seite mit diesen Daten.
  function seiteMit(daten) {
    if (seiteDaten === daten) return;
    zauberDaten(seite, daten);
    seiteDaten = daten;
  }

  // Der Worker fällt aus: ab jetzt rechnet die Seite – auch, was gerade auf
  // ihn wartete.
  function workerFaelltAus(grund) {
    if (!worker) return;
    console.warn("Zauberstab: Der Web Worker antwortet nicht – es wird auf der Seite gerechnet.", grund || "");
    worker.terminate();
    worker = null;
    workerDaten = null;
    const liste = [...wartend.values()];
    wartend.clear();
    for (const w of liste) {
      clearTimeout(w.uhr);
      aufDerSeite(w.rechnung).then(w.erfuellt, w.scheitert);
    }
  }

  if (worker) {
    worker.addEventListener("error", (ereignis) => {
      if (ereignis && ereignis.preventDefault) ereignis.preventDefault(); // (nicht noch einmal auf der Konsole)
      workerFaelltAus(ereignis && ereignis.message);
    });
    worker.addEventListener("messageerror", () => workerFaelltAus("messageerror"));
    worker.addEventListener("message", (ereignis) => {
      const { nr, ergebnis, fehler } = ereignis.data || {};
      const w = wartend.get(nr);
      if (!w) return;
      wartend.delete(nr);
      clearTimeout(w.uhr);
      if (fehler) w.scheitert(new Error("Zauberstab: " + fehler));
      else w.erfuellt(ergebnis);
    });
  }

  // Ein Auftrag an den Worker (art, eingabe: siehe rasenwege-worker.js) –
  // ohne Worker gleich „rechnung“ auf der Seite.
  function auftrag(art, eingabe, rechnung) {
    if (beendet) return Promise.reject(abbruchFehler("Die Rechnung des Zauberstabs"));
    if (!worker) return aufDerSeite(rechnung);
    return new Promise((erfuellt, scheitert) => {
      const nr = ++zaehler;
      const uhr = setTimeout(() => workerFaelltAus("keine Antwort"), wartezeitMs);
      wartend.set(nr, { erfuellt, scheitert, rechnung, uhr });
      try {
        worker.postMessage({ nr, art, eingabe });
      } catch (fehler) {
        // (Lässt sich die Nachricht nicht kopieren, geht es nur auf der Seite.)
        workerFaelltAus(String(fehler));
      }
    });
  }
  // Die Daten in den Worker – nur, wenn er sie noch nicht hat. (Was dabei
  // schiefgeht, zeigt sich am Tipp danach.)
  function datenInDenWorker(daten) {
    if (!worker || workerDaten === daten) return;
    workerDaten = daten;
    auftrag("zauber-daten", daten, () => {
      seiteMit(daten);
      return true;
    }).catch(() => {});
  }

  return {
    vorbereiten(daten, gebaeude = []) {
      datenInDenWorker(daten);
      return auftrag("zauber-raster", gebaeude, () => {
        seiteMit(daten);
        zauberRaster(seite, gebaeude);
        return true;
      });
    },
    tipp(daten, a) {
      letzterTipp = { daten, auftrag: a };
      datenInDenWorker(daten);
      return auftrag("zauber-tipp", a, () => {
        seiteMit(daten);
        return zauberTipp(seite, a);
      });
    },
    form(a) {
      return auftrag("zauber-form", a, () => {
        // (Im Rückfall kennt die Seite den Tipp vielleicht noch nicht – er
        // wurde im Worker gerechnet: dann erst nachrechnen.)
        if (letzterTipp && (seiteDaten !== letzterTipp.daten || seite.nr !== letzterTipp.auftrag.nr)) {
          seiteMit(letzterTipp.daten);
          zauberTipp(seite, letzterTipp.auftrag);
        }
        return zauberForm(seite, a);
      });
    },
    beende() {
      beendet = true;
      if (worker) worker.terminate();
      worker = null;
      workerDaten = null;
      const liste = [...wartend.values()];
      wartend.clear();
      for (const w of liste) {
        clearTimeout(w.uhr);
        w.scheitert(abbruchFehler("Die Rechnung des Zauberstabs"));
      }
      // (Luftbild und Raster freigeben – sie brauchen einige MB.)
      Object.assign(seite, neuerZauberStand());
      seiteDaten = null;
      letzterTipp = null;
    },
  };
}
