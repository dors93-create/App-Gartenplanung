// =========================================================================
// Grünriss – Sonnenrechner: der Web Worker für die Sonnenkarte (Schritt 5)
// -------------------------------------------------------------------------
// Ein Web Worker ist ein eigenes kleines Programm neben der Seite: Was er
// rechnet, hält die Seite nicht auf. Die Sonne eines üblichen Gartens zu
// rechnen dauert am Handy knapp eine halbe Sekunde, die eines sehr großen
// Grundstücks mehrere Sekunden – ohne Worker ließe sich so lange nichts
// antippen, und auch „Sonne wird berechnet … 40 %“ bliebe stehen.
//
// Gerechnet wird in schatten.js; hier steht nur, wie Seite und Worker
// miteinander reden. Gestartet und beendet wird er von sonnenlauf.js.
//
//   Die Seite schickt einen Auftrag:
//     { art: "rechne", raster, tage }      (wie bei rechneTage in schatten.js)
//   Der Worker antwortet nach jedem Stichtag
//     { art: "fortschritt", fertig, von }  (fertig: 1, 2 … von)
//   und am Ende mit dem Ergebnis von rechneTage
//     { art: "ergebnis", monate, minuten, morgens, mittags, letzteSonne,
//       unterKrone }
//   – oder, wenn etwas schiefging, mit
//     { art: "fehler", text }
//
// Kopieren oder übergeben? Lange Zahlenreihen lassen sich zwischen Seite und
// Worker übergeben, statt sie zu kopieren – das geht sofort, aber wer sie
// abgibt, hat sie danach nicht mehr (die Reihe ist dann leer). Das Ergebnis
// übergibt der Worker: Er braucht es nicht mehr. Das Raster dagegen braucht
// die Seite weiter; darum schickt sie Kopien (siehe sonnenlauf.js).
// =========================================================================

import { rechneTage } from "./schatten.js";

// Einen Auftrag bearbeiten.
//   nachricht   siehe oben
//   posten      schickt eine Antwort: posten(antwort, puffer) – „puffer“ sind
//               die Speicher der Zahlenreihen, die übergeben werden
// (Als eigene Funktion, damit die Tests sie ohne Browser aufrufen können.)
export function bearbeite(nachricht, posten) {
  try {
    const { art, raster, tage } = nachricht;
    if (art !== "rechne") throw new Error(`sonnenrechner.js: unbekannter Auftrag „${art}“.`);
    const ergebnis = rechneTage(raster, tage, { melde: (fertig, von) => posten({ art: "fortschritt", fertig, von }, []) });
    const reihen = Object.values(ergebnis).filter((wert) => ArrayBuffer.isView(wert));
    posten({ art: "ergebnis", ...ergebnis }, reihen.map((reihe) => reihe.buffer));
  } catch (fehler) {
    // Die Seite bekommt immer eine Antwort – sonst wartete sie vergeblich.
    posten({ art: "fehler", text: String((fehler && fehler.message) || fehler) }, []);
  }
}

// Im Worker: jeden Auftrag der Seite bearbeiten. („WorkerGlobalScope“ gibt es
// nur dort – in Node, wo die Tests laufen, passiert hier nichts.)
if (typeof WorkerGlobalScope !== "undefined") {
  self.onmessage = (ereignis) => bearbeite(ereignis.data, (antwort, puffer) => self.postMessage(antwort, puffer));
}
