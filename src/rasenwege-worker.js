// =========================================================================
// Grünriss – der Web Worker für Rasen und Wege (Fahrplan-Schritt 4, Teil B)
// -------------------------------------------------------------------------
// Ein Web Worker ist ein eigenes kleines Programm neben der Seite: Was er
// rechnet, hält die Seite nicht auf – man kann währenddessen tippen, die
// Karte ziehen, Vorschläge prüfen. Er kennt keine Karte und keine
// Oberfläche; er bekommt nur Zahlen und schickt Zahlen zurück.
//
// Dieser hier rechnet die Kette für Rasen und Wege (rasenwege.js): Er
// bekommt eine Nachricht { nr, eingabe } und antwortet mit { nr, ergebnis }
// – oder, wenn beim Rechnen etwas schiefging (ein Fehler im Programm), mit
// { nr, fehler }. Gestartet und beendet wird er von hintergrund.js.
// =========================================================================

import { rechne } from "./rasenwege.js";

self.addEventListener("message", (ereignis) => {
  const { nr, eingabe } = ereignis.data || {};
  try {
    self.postMessage({ nr, ergebnis: rechne(eingabe) });
  } catch (fehler) {
    self.postMessage({ nr, fehler: String((fehler && fehler.stack) || fehler) });
  }
});
