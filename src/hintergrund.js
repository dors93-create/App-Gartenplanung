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
// =========================================================================

import { rechneSchritte } from "./rasenwege.js";

// So lange wartet die Seite höchstens auf den Worker (Millisekunden). Ein
// Garten braucht Zehntelsekunden, der künstliche Extremfall am iPhone gut
// 2 Sekunden – 60 Sekunden heißen also: Er hängt. Dann endet die Suche mit
// einem Fehler, statt ewig „Suche Rasen und Wege …“ zu sagen.
export const WARTEZEIT_MS = 60000;

// Ein Abbruch – ein Fehler mit dem Namen „AbortError“, wie bei fetch.
function abbruchFehler() {
  const fehler = new Error("Die Rechnung für Rasen und Wege wurde abgebrochen.");
  fehler.name = "AbortError";
  return fehler;
}

// Den Worker anlegen – oder null, wenn der Browser keinen kann. (Die
// Schreibweise mit „new URL(…, import.meta.url)“ ist die, an der Vite den
// Worker erkennt und mit seinen Bausteinen zusammen ausliefert.)
function neuerWorker() {
  if (typeof Worker !== "function") return null;
  try {
    return new Worker(new URL("./rasenwege-worker.js", import.meta.url), { type: "module" });
  } catch (fehler) {
    console.warn("Rasen und Wege: Der Web Worker startet nicht – es wird in Häppchen gerechnet.", fehler);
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
