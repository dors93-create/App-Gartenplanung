# Gebäude aus dem Kataster, Flugdatum, Sommerbild (Fahrplan-Schritt 1)

Worum es geht: „Automatisch erfassen“ holt die amtlichen Gebäude mit ihrer Art
in den Garten, und die Flächenbilanz sagt, von wann das Luftbild ist – mit dem
Knopf „Sommerbild“, wenn es nicht aus dem Sommer stammt. Die Gebäude liest
`src/bestand.js` (im Code heißt dieser Teil „Schritt 3b“), um das Luftbild
kümmern sich `src/luftbild.js` und `src/luftbildzeile.js`.

## Dateien im Code

- `src/bestand.js` – Schritt 3b: amtliche Gebäude automatisch erfassen (mit
  ihrer Art aus der Funktion des Katasters)
- `src/luftbild.js` – Flugdatum des Luftbilds und Sommerbild aus dem Archiv:
  Anfragen bauen, Antworten lesen (ohne Karte/Oberfläche)
- `src/luftbildzeile.js` – Die Zeile mit dem Flugdatum in der Flächenbilanz und
  der Knopf „Sommerbild“ (wechselt das Luftbild der Karte)

**Geprüft von:** `rasen-bilanz`, `zeichnen` und `feinheiten` im Browser,
`luftbild` (auch `bestand.js`) und `luftbildzeile` mit `npm test`. Was jeder
Test prüft: [tests.md](tests.md).

## Gebäude automatisch erfassen

Im (leeren) Editor „Automatisch erfassen": Die amtlichen Gebäude (ALKIS,
Objektart `ave:GebaeudeBauwerk`) kommen mit ihrer Art in den Garten – aus der
Funktion, die das Kataster nennt (`TYP_NACH_FUNKTION` in `src/bestand.js`):

- „Gebäude zum Parken“, „Garage“ → Garage
- „Carport“ → Carport
- „Überdachung“, „Vordach“ → Überdachung
- „Gewächshaus“ → Gewächshaus
- „Gebäude zur Freizeitgestaltung“, „Gartenhaus“, „Laube“, „Schuppen“ →
  Gartenhaus
- alles andere (Wohngebäude, Schule …) → Haus

Sagt die Funktion nichts Genaues („Nach Quellenlage nicht zu spezifizieren“,
„Gebäude für Wirtschaft oder Gewerbe“, „… Land- und Forstwirtschaft“,
„Sonstiges“), helfen Größe und Nachbarn: Bis 25 m² wird es ein Gartenhaus – an
ein Haus auf dem eigenen Grundstück angebaut aber ein Haus (das Haus des
Nachbarn zählt nicht), Wand an Wand mit einer Garage oder einem ebenso
unbestimmten Gebäude bis 25 m² eine Garage, wenn beide das Maß einer Garage
haben (etwa 2,3 bis 4,5 m × 4,8 bis 8 m) und ähnlich groß sind (das größere
höchstens anderthalbmal so groß) – eine Garagenzeile, auch über die
Grundstücksgrenze; ein ausdrücklich genanntes Gartenhaus, eine Laube oder ein
Schuppen daneben zählt dafür nicht. Über 25 m² wird es immer ein Haus, unter 3
m² bleibt es weg (`typenMitNachbarn`).

Bauteile (sie liegen im Umriss ihres Gebäudes) und Unterirdisches (Tiefgarage)
bleiben weg. Jedes Gebäude merkt sich seine Herkunft: Stand der Daten, Kennung
und amtliche Bezeichnung.

### Die Anfrage ans Kataster – auch nach den Nachbarn

Gefragt wird das Kataster dabei mit 15 m Rand um das Grundstück (eine Anfrage,
`holeGebaeude`): So sieht die App auch die Gebäude der Nachbarn – für die Typen
(eine Garagenzeile über die Grenze) und für die Suche im Höhenmodell. In den
Garten kommen nur die eigenen.

Danach sucht „Automatisch erfassen“ im Höhenmodell Bäume, Hecken und
Gartenhäuser – sie kommen als Vorschläge (siehe
[baeume-und-hecken.md](baeume-und-hecken.md)). Die Leiste sagt derweil „3
Gebäude aus dem Kataster übernommen. Suche jetzt Bäume, Hecken und Gartenhäuser
…“; alle Texte der Suche stehen in `src/vorschlaege.js` (LEISTE).

### Der Rest bleibt „noch offen“

Den Rest füllt die App nicht mehr ungefragt mit Rasen – ob dort Rasen, eine
Einfahrt oder eine Terrasse liegt, weiß das Kataster nicht; er bleibt „noch
offen“ (Rasen: „Restfläche als Rasen“; ein Rest-Rasen, angelegt, während die
Antwort unterwegs war, spart die Gebäude von selbst aus).

### Nichts gefunden, keine Antwort, späte Antwort

Kennt das Kataster keine Gebäude und findet das Höhenmodell nichts, wird nichts
gespeichert (kein leerer Garten in „Meine Gärten“): „Im Kataster und im
Höhenmodell ist nichts zu finden – jetzt selbst einzeichnen.“

Antwortet das Kataster nicht binnen 20 Sekunden, sagt die Leiste das
(„Automatische Erfassung nicht möglich (Dienst nicht erreichbar).“) – ohne die
Gebäude wird auch nicht im Höhenmodell gesucht.

Alles bleibt editierbar. Kommt die Antwort des Katasters erst, während schon
gezeichnet wird, bleibt die angefangene Zeichnung; „Rückgängig“ nimmt alle
Gebäude in einem Schritt zurück.

Logik in `src/bestand.js` (WFS-Abruf, GML auslesen, Typ aus Funktion, Größe und
Nachbarn, EPSG:25832 → Lat/Lon).

## Garage und Überdachung

Garage und Überdachung stehen nicht in der Reihe der Typen zum Zeichnen (sie
kommen meist aus dem Kataster), sind aber beim Bearbeiten in der Zeile „Typ“
wählbar.

## Flugdatum des Luftbilds und der Knopf „Sommerbild“

Flugdatum des Luftbilds: Oben in der Flächenbilanz steht, von wann das Luftbild
ist („Luftbild vom 27.02.2026 · ohne Laub“) – die Auskunft gibt der
Luftbild-Dienst (Ebene `nw_dop_utm_info`). Ist das Bild nicht im Sommer
aufgenommen, legt ein Knopf „Sommerbild“ das jüngste Luftbild aus Mai bis
September aus dem Archiv des Landes über das aktuelle (WMS `wms_nw_hist_dop`,
Ebene `nw_hist_dop_<Jahr>`, auf der Karte eine eigene Ebene direkt über dem
Luftbild); ein zweiter Tipp und das Schließen des Editors nehmen es wieder weg –
auch Kacheln, die noch laden.

Der Knopf heißt immer „Sommerbild“; ist es zu sehen, trägt er einen grünen Rand
(für Vorlese-Programme: gedrückt). Gefragt wird das Archiv erst beim ersten
Tipp; die Antworten merkt sich die App je Luftbild-Kachel (1 km × 1 km) – nur
echte Antworten, keine Fehlermeldung des Dienstes.

### Wenn der Dienst nicht antwortet

Antwortet der Dienst nicht, sagt die Zeile das; gibt es kein Sommerbild oder
antwortet das Archiv nicht, steht das hinten in der Zeile, an Stelle des
Laub-Teils – das Datum bleibt stehen: „Luftbild vom 05.03.2026 · kein
Sommerbild“ (der Knopf ist dann ausgegraut) bzw. „… · Sommerbild gerade nicht
abrufbar“. Ebenso, wenn die Kacheln des Sommerbilds nicht ankommen (der Dienst
meldet einen Fehler): Die Karte zeigt dann wieder das aktuelle Luftbild, der
Knopf bleibt für einen neuen Versuch.

### Platz für die Zeile

Datum und Laub brechen nicht mittendurch um; vor einer Meldung darf die Zeile
umbrechen. Die Zeile ist von Anfang an so hoch wie mit Knopf, und neben dem
Knopf hat auch eine Meldung Platz: Die Flächenbilanz wächst nicht, wenn eine
Antwort kommt. (Nur am Handy hochkant kann die aufgeklappte Karte dabei höher
werden – am kleinsten, 320 Bildpunkte breit, mit „Sommerbild gerade nicht
abrufbar“ um eine Zeile; dort ist das Grundstück aber passend zur zugeklappten
Karte eingepasst.)

Die Zeile steht nur in der aufgeklappten Flächenbilanz – am Handy also nach
einem Tipp auf ihren Kopf; zugeklappt bliebe sonst weniger Platz für das
Grundstück. Ist das Sommerbild an, sagt das zugeklappt der Kopf: „Sommerbild
2024 · 2.146 m²“ (die amtliche Fläche steht dann nur in der aufgeklappten Karte;
die Karte wird dafür nicht höher).

Im Querformat steht die Zeile rechts neben dem Kopf, damit alle Gruppen ohne
Rollen zu lesen sind; ein langer Gartenname endet dort mit „…“, statt den Kopf
zweizeilig zu machen.

Rechnen in `src/luftbild.js`, Anzeige in `src/luftbildzeile.js`.
