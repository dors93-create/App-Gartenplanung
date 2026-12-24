// =========================================================================
// Grünriss – Verlauf („Rückgängig“ und „Wiederholen“)
// -------------------------------------------------------------------------
// Merkt sich die Stände des Plans, damit sich jede Änderung zurücknehmen –
// und das Zurücknehmen wieder aufheben – lässt.
//
// Nur das Merken – ohne Karte und Oberfläche; so lässt sich der Baustein
// ohne Browser prüfen (tests/verlauf.test.mjs). Ein „Stand“ kann alles sein;
// der Editor übergibt den Plan als Text (alle Objekte, wie sie auch
// gespeichert werden).
//
// So wird er benutzt:
//   - Nach jeder Änderung: merke(standVorDerAenderung)
//   - „Rückgängig“:  zurueck(aktuellerStand)  liefert den Stand davor
//   - „Wiederholen“: vor(aktuellerStand)      liefert den Stand danach
//   - Mehrere Schritte zu einem machen: fasseZusammenSeit(standVorher)
// Wer nach einem „Rückgängig“ etwas Neues ändert, kann das Zurückgenommene
// nicht mehr wiederholen – wie in jedem Schreib- oder Zeichenprogramm.
// =========================================================================

// So viele Schritte lassen sich höchstens zurücknehmen. Ältere fallen weg.
export const VERLAUF_SCHRITTE = 50;

export function neuerVerlauf(hoechstens = VERLAUF_SCHRITTE) {
  let frueher = []; // Stände vor den letzten Änderungen (der jüngste zuletzt)
  let spaeter = []; // zurückgenommene Stände (für „Wiederholen“)

  return {
    // Eine Änderung ist geschehen: den Stand davor merken.
    merke(standDavor) {
      frueher.push(standDavor);
      if (frueher.length > hoechstens) frueher.shift();
      spaeter = []; // nach einer neuen Änderung gibt es nichts zu wiederholen
    },

    // Gibt es etwas zurückzunehmen bzw. zu wiederholen?
    kannZurueck: () => frueher.length > 0,
    kannVor: () => spaeter.length > 0,

    // „Rückgängig“: liefert den Stand vor der letzten Änderung (oder null,
    // wenn es nichts zurückzunehmen gibt). „aktuell“ ist der Stand von jetzt –
    // er wird für „Wiederholen“ aufgehoben.
    zurueck(aktuell) {
      if (frueher.length === 0) return null;
      spaeter.push(aktuell);
      return frueher.pop();
    },

    // „Wiederholen“: liefert den zuletzt zurückgenommenen Stand (oder null).
    vor(aktuell) {
      if (spaeter.length === 0) return null;
      frueher.push(aktuell);
      return spaeter.pop();
    },

    // Mehrere Schritte zu EINEM zusammenfassen: Alles, was seit „stand“
    // gemerkt wurde, fällt weg – „Rückgängig“ führt danach in einem Schritt
    // zu „stand“ zurück. So zählt etwa „Ändern“ in der Prüfung der
    // Vorschläge als ein Schritt, auch wenn dabei mehrmals gezogen wurde
    // (siehe editor.js). „stand“ muss ein Stand sein, der gemerkt wurde –
    // ist er schon herausgefallen (mehr Schritte als erlaubt seither), bleibt
    // er als einziger. Zu wiederholen gibt es danach nichts mehr.
    fasseZusammenSeit(stand) {
      const stelle = frueher.lastIndexOf(stand);
      if (stelle >= 0) frueher.length = stelle + 1;
      else frueher = [stand];
      spaeter = [];
    },

    // Alles vergessen (ein anderer Garten wird geöffnet).
    leere() {
      frueher = [];
      spaeter = [];
    },
  };
}
