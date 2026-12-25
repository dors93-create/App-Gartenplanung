// =========================================================================
// Grünriss – der Web Worker für Rasen und Wege (Fahrplan-Schritt 4, Teil B)
// – und für den Zauberstab
// -------------------------------------------------------------------------
// Ein Web Worker ist ein eigenes kleines Programm neben der Seite: Was er
// rechnet, hält die Seite nicht auf – man kann währenddessen tippen, die
// Karte ziehen, Vorschläge prüfen. Er kennt keine Karte und keine
// Oberfläche; er bekommt nur Zahlen und schickt Zahlen zurück.
//
// Er bekommt eine Nachricht { nr, art, eingabe } und antwortet mit
// { nr, ergebnis } – oder, wenn beim Rechnen etwas schiefging (ein Fehler im
// Programm), mit { nr, fehler }. Die Arten (alles in rasenwege.js):
//   "rasenwege"      die Kette für Rasen und Wege (rechne) – so rechnet die
//                    Suche „Automatisch erfassen / ergänzen“ (Teil B). Fehlt
//                    „art“, ist das gemeint.
//   "zauber-daten"   der Zauberstab: Luftbild, Höhen und Grundstück der
//                    Sitzung merken (zauberDaten)
//   "zauber-raster"  … das Raster schon vorab rechnen (zauberRaster)
//   "zauber-tipp"    … ein Tipp (zauberTipp)
//   "zauber-form"    … „Kleiner“ / „Größer“: die Form einer Stufe (zauberForm)
// Für den Zauberstab lebt ein Worker eine ganze Sitzung im Editor und merkt
// sich dabei Luftbild und Raster (im „Stand“ unten); für Teil B wird je
// Suche einer gestartet und danach beendet. Gestartet und beendet werden
// beide von hintergrund.js.
// =========================================================================

import { neuerZauberStand, rechne, zauberDaten, zauberForm, zauberRaster, zauberTipp } from "./rasenwege.js";

// Was der Zauberstab sich in diesem Worker merkt (siehe rasenwege.js).
const zauber = neuerZauberStand();

self.addEventListener("message", (ereignis) => {
  const { nr, art = "rasenwege", eingabe } = ereignis.data || {};
  try {
    let ergebnis;
    if (art === "rasenwege") ergebnis = rechne(eingabe);
    else if (art === "zauber-daten") ergebnis = zauberDaten(zauber, eingabe);
    else if (art === "zauber-raster") ergebnis = !!zauberRaster(zauber, eingabe);
    else if (art === "zauber-tipp") ergebnis = zauberTipp(zauber, eingabe);
    else if (art === "zauber-form") ergebnis = zauberForm(zauber, eingabe);
    else throw new Error(`rasenwege-worker.js: unbekannter Auftrag „${art}“.`);
    self.postMessage({ nr, ergebnis });
  } catch (fehler) {
    self.postMessage({ nr, fehler: String((fehler && fehler.stack) || fehler) });
  }
});
