// =========================================================================
// Grünriss – Sonnenlauf: die lange Rechnung starten und begleiten (Schritt 5)
// -------------------------------------------------------------------------
// Die Sonnenstunden rechnet ein Web Worker (sonnenrechner.js) neben der Seite
// her. Diese Datei ist das Gegenstück auf der Seite: Sie schickt ihm das
// Raster, gibt den Fortschritt weiter und nimmt das Ergebnis an.
//
// Klappt es mit dem Worker nicht – ein alter Browser, sein Programm lädt
// nicht, er bricht mittendrin ab oder meldet sich nicht mehr –, rechnet die
// Seite selbst: dieselbe Rechnung in Häppchen von höchstens etwa 50
// Millisekunden, dazwischen eine Pause, in der der Bildschirm zu Wort kommt.
// Das dauert etwas länger; heraus kommt dasselbe.
//
// Dafür muss das Raster auf der Seite heil bleiben: Der Worker bekommt
// Kopien, nie das Original. (Die Seite braucht es ohnehin weiter – für die
// Stufen, einen Tipp auf den Plan und „Schatten um … Uhr“.)
// =========================================================================

import { rechneInHaeppchen } from "./schatten.js";

export const STANDARD = {
  // So lange (Millisekunden) rechnet die Seite höchstens am Stück, wenn sie
  // selbst rechnen muss. Eine Antwort binnen einer Zehntelsekunde fühlt sich
  // beim Tippen noch sofort an.
  haeppchenMs: 50,
  // So lange (Millisekunden) wartet sie auf ein Lebenszeichen des Workers. Er
  // meldet sich nach jedem Stichtag – am Handy selbst beim größten Grundstück
  // alle paar Sekunden. Kommt nichts, hängt er, oder sein Programm lädt nicht.
  wartezeitMs: 20000,
};

// -------------------------------------------------------------------------
// 1. Fehler
// -------------------------------------------------------------------------
// Ein Fehler mit Grund, wie HoehenFehler in hoehen.js:
//   abgebrochen       Die Rechnung wird nicht mehr gebraucht (Option
//                     „signal“).
//   rechnen           Weder der Worker noch die Seite kam zu einem Ergebnis.
// Schon vor der Rechnung, aus sonnenkarte.js:
//   kein-grundstueck  Der Umriss des Grundstücks fehlt – ganz oder bei einem
//                     der Flurstücke (ein alter Plan).
//   zu-gross          Das Grundstück misst samt dem kleinsten Rand über 500 m.
//   keine-hoehen      Für das Grundstück gibt es keine einzige Höhe (eine
//                     Lücke im Höhenmodell).
// Was die Nutzerin dazu liest, steht in standorttexte.js (fehlerText).
export class SonnenFehler extends Error {
  constructor(grund, text) {
    super(text);
    this.name = "SonnenFehler";
    this.grund = grund;
  }
}

// -------------------------------------------------------------------------
// 2. Starten
// -------------------------------------------------------------------------
// Rechnet die Sonnenstunden – raster und tage wie bei rechneTage in
// schatten.js, ebenso das Ergebnis (als Promise). Optionen, alle freiwillig:
//   onFortschritt   wird nach jedem Stichtag gerufen: onFortschritt(fertig,
//                   von). Die Zahl wächst immer – auch wenn der Worker
//                   mittendrin ausfällt und die Seite von vorn beginnt.
//   signal          ein AbortSignal: Wird es ausgelöst (der Plan schließt
//                   sich), hört die Rechnung auf, und das Promise scheitert
//                   mit dem Grund „abgebrochen“.
//   neuerWorker     legt den Worker an. Wirft es einen Fehler, rechnet gleich
//                   die Seite. (Für die Tests und die Hol-Seite.)
export async function starteRechnung(raster, tage, { onFortschritt, signal, neuerWorker = workerImBrowser } = {}) {
  const abgebrochen = () => Boolean(signal && signal.aborted);
  const pruefeAbbruch = () => {
    if (abgebrochen()) throw new SonnenFehler("abgebrochen", "Die Rechnung der Sonne wurde abgebrochen.");
  };
  let gemeldet = 0;
  const melde = (fertig, von) => {
    if (fertig <= gemeldet || abgebrochen()) return;
    gemeldet = fertig;
    if (onFortschritt) onFortschritt(fertig, von);
  };

  pruefeAbbruch();
  try {
    return await imWorker(raster, tage, melde, signal, neuerWorker);
  } catch (fehler) {
    pruefeAbbruch();
    console.warn("Sonne: Der Web Worker fällt aus – die Seite rechnet selbst.", fehler.message);
  }
  try {
    return await aufDerSeite(raster, tage, melde, pruefeAbbruch);
  } catch (fehler) {
    pruefeAbbruch();
    throw new SonnenFehler("rechnen", `Die Sonne ließ sich nicht berechnen (${fehler.message}).`);
  }
}

// -------------------------------------------------------------------------
// 3. Im Hintergrund
// -------------------------------------------------------------------------
// (Die Schreibweise „new URL(…, import.meta.url)“ ist die, an der Vite den
// Worker erkennt und mit seinen Bausteinen zusammen ausliefert.)
const workerImBrowser = () => new Worker(new URL("./sonnenrechner.js", import.meta.url), { type: "module" });

function imWorker(raster, tage, melde, signal, neuerWorker) {
  return new Promise((erfuellt, scheitert) => {
    const worker = neuerWorker();
    let uhr = 0;
    // So oder so ist er danach überflüssig: ein Worker je Rechnung.
    const ende = () => {
      clearTimeout(uhr);
      if (signal) signal.removeEventListener("abort", beiAbbruch);
      worker.onmessage = worker.onerror = worker.onmessageerror = null;
      worker.terminate();
    };
    const ausfall = (grund) => {
      ende();
      scheitert(new Error(grund));
    };
    const beiAbbruch = () => ausfall("abgebrochen");
    const warteAufIhn = () => {
      clearTimeout(uhr);
      uhr = setTimeout(() => ausfall("Er meldet sich nicht."), STANDARD.wartezeitMs);
    };

    worker.onmessage = ({ data: { art, ...antwort } }) => {
      if (art === "fortschritt") {
        warteAufIhn();
        melde(antwort.fertig, antwort.von);
      } else if (art === "ergebnis") {
        ende();
        erfuellt(antwort);
      } else {
        ausfall(antwort.text);
      }
    };
    worker.onerror = (ereignis) => {
      if (ereignis.preventDefault) ereignis.preventDefault(); // nicht noch einmal auf der Konsole
      ausfall(ereignis.message || "Sein Programm lädt nicht.");
    };
    worker.onmessageerror = () => ausfall("Seine Nachricht ist nicht zu lesen.");
    if (signal) signal.addEventListener("abort", beiAbbruch);

    warteAufIhn();
    try {
      const { nachricht, puffer } = auftragFuer(raster, tage);
      worker.postMessage(nachricht, puffer);
    } catch (fehler) {
      ausfall(fehler.message);
    }
  });
}

// Der Auftrag an den Worker: genau das, was rechneTage braucht. Die langen
// Zahlenreihen gehen als Kopien – und die Kopien werden übergeben („puffer“),
// nicht noch einmal kopiert.
function auftragFuer(raster, tage) {
  const { spalten, zeilen, zelle, zielZmax, box } = raster;
  const kopien = {};
  for (const name of ["h", "unten", "krone", "zielZ", "ziele"]) kopien[name] = raster[name].slice();
  return {
    nachricht: { art: "rechne", raster: { spalten, zeilen, zelle, zielZmax, box, ...kopien }, tage },
    puffer: Object.values(kopien).map((reihe) => reihe.buffer),
  };
}

// -------------------------------------------------------------------------
// 4. Auf der Seite, in Häppchen
// -------------------------------------------------------------------------
const pause = () => new Promise((weiter) => setTimeout(weiter, 0));

async function aufDerSeite(raster, tage, melde, pruefeAbbruch) {
  const rechnung = rechneInHaeppchen(raster, tage);
  for (;;) {
    await pause();
    pruefeAbbruch();
    const bis = performance.now() + STANDARD.haeppchenMs;
    do {
      const { done: fertig, value } = rechnung.next();
      melde(fertig ? tage.length : value, tage.length);
      if (fertig) return value;
    } while (performance.now() < bis);
  }
}
