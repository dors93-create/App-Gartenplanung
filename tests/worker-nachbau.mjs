// =========================================================================
// Ein Web Worker wie im Browser – für die Tests in Node
// -------------------------------------------------------------------------
// Node kennt keine Web Worker, aber etwas sehr Ähnliches: Threads
// (node:worker_threads). Auch dort läuft ein Programm neben dem anderen, und
// übergebene Zahlenreihen sind beim Absender danach leer – genau darauf kommt
// es in den Tests von src/sonnenlauf.js an.
//
//   globalThis.Worker = WebWorker;     danach geht new Worker(adresse, …) wie
//                                      im Browser
//   neuerWorkerMit("nach-uebergabe")   eine Fassung, die unterwegs ausfällt –
//                                      die Störungen stehen bei STOERUNGEN
//
// Diese Datei läuft auf beiden Seiten: im Test selbst (die Klasse WebWorker)
// und im Thread, wo sie nachstellt, was ein Programm in einem Web Worker
// vorfindet (self, postMessage, onmessage).
// =========================================================================
import { Worker as Thread, isMainThread, parentPort, workerData } from "node:worker_threads";

// Was im Thread schiefgehen kann: Je Störung eine Funktion, die statt des
// Programms auf den Auftrag antwortet. „weiter“ gibt den Auftrag doch an das
// Programm; „sende“ schickt der Seite eine Nachricht.
const STOERUNGEN = {
  // wirft einen Fehler, sobald der Auftrag (samt den übergebenen Puffern) da ist
  "nach-uebergabe": () => { throw new Error("Absturz nach der Übergabe"); },
  // rechnet los und stürzt nach der dritten Meldung ab
  "mittendrin": (auftrag, weiter, sende) => {
    let meldungen = 0;
    self.postMessage = (antwort, puffer) => { if (++meldungen > 3) throw new Error("Absturz mittendrin"); sende(antwort, puffer); };
    weiter(auftrag);
  },
  // meldet selbst einen Fehler, statt abzustürzen
  "meldet-fehler": (auftrag, weiter, sende) => sende({ art: "fehler", text: "kein Speicher frei" }),
  // meldet sich nie …
  "stumm": () => {},
  // … oder nach der dritten Meldung nicht mehr (das Handy hat ihn beendet)
  "verstummt": (auftrag, weiter, sende) => {
    let meldungen = 0;
    self.postMessage = (antwort, puffer) => { if (++meldungen <= 3) sende(antwort, puffer); };
    weiter(auftrag);
  },
};

export class WebWorker {
  // Alle bisher angelegten – die Tests sehen nach, was aus ihnen wurde.
  static alle = [];
  constructor(adresse, optionen = {}, stoerung = null) {
    this.adresse = String(adresse);
    this.optionen = optionen;
    this.beendet = false;
    this.auftraege = []; // was hineinging: { nachricht, puffer }
    this.thread = new Thread(new URL(import.meta.url), { workerData: { programm: this.adresse, stoerung } });
    this.thread.on("message", (data) => { if (this.onmessage) this.onmessage({ data }); });
    this.thread.on("error", (fehler) => { if (this.onerror) this.onerror({ message: fehler.message, preventDefault() {} }); });
    WebWorker.alle.push(this);
  }
  postMessage(nachricht, puffer) {
    this.auftraege.push({ nachricht, puffer });
    this.thread.postMessage(nachricht, puffer);
  }
  terminate() {
    this.beendet = true;
    this.thread.terminate();
  }
}
export const neuerWorkerMit = (stoerung) => () => new WebWorker(new URL("../src/sonnenrechner.js", import.meta.url), { type: "module" }, stoerung);

if (!isMainThread && workerData && workerData.programm) {
  // Hier ist der Thread.
  const { programm, stoerung } = workerData;
  const sende = (antwort, puffer) => parentPort.postMessage(antwort, puffer);
  globalThis.WorkerGlobalScope = class {};
  globalThis.self = globalThis;
  self.postMessage = sende;
  await import(programm);
  const weiter = (data) => self.onmessage({ data });
  parentPort.on("message", (auftrag) => (stoerung ? STOERUNGEN[stoerung](auftrag, weiter, sende) : weiter(auftrag)));
}
