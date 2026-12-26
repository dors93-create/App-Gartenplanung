# Meine Gärten: speichern, wiederfinden, sichern – und das Speicherformat

Worum es geht: Jeder Plan liegt als „Garten“ im Speicher des Browsers und steht
beim Start in der Liste „Meine Gärten“. Von hier aus lässt er sich weiter
planen, ansehen, als Datei sichern und löschen. Speichern und Lesen stecken in
`src/gaerten.js`; die Liste baut `src/main.js`.

## Dateien im Code

- `src/gaerten.js` – „Meine Gärten“: Speicherformat, Prüfung, Sichern/Laden als
  Datei, Übernahme alter Pläne (ohne Karte/Oberfläche)
- `src/rueckfrage.js` – Rückfrage-Fenster mit beschrifteten Knöpfen (wenn eine
  Entscheidung mehr als „Ja/Nein“ braucht)

**Geprüft von:** `gaerten` im Browser, `speicher` mit `npm test`. Was jeder Test
prüft: [tests.md](tests.md).

## Was ein Garten ist und wann er gespeichert wird

Jeder Plan gehört zu einem „Garten“: Name (amtliche Lagebezeichnung, z. B.
„Mozartstraße 3“), die gewählten Flurstücke samt Umriss und die Objekte.

Gespeichert wird er mit dem ersten eingezeichneten Objekt – oder mit den ersten
Vorschlägen der automatischen Bestandsaufnahme (kennt das Kataster auf dem
Grundstück kein Gebäude, findet das Höhenmodell aber etwas). In der Liste steht
ein solcher Garten ohne Objekte mit „7 Vorschläge offen“ statt „noch leer“. Er
bleibt auch, wenn alle Vorschläge verworfen sind: Er merkt sich die Antworten,
damit die nächste Suche sie nicht wieder vorschlägt.

## Die Liste beim Start

Beim Start steht unter der Suchleiste die Liste „Meine Gärten“. Ein Tipp öffnet
den Garten direkt im Editor – ohne Adresssuche und Antippen; die Karte springt
auf das Grundstück (es steht dann neben oder unter der Flächenbilanz – dort, wo
es größer zu sehen ist).

Darunter stehen klein „Weiter planen“, „Plan ansehen“ (siehe
[planansicht.md](planansicht.md)), „Als Datei sichern“ und „Löschen“ – jede in
einer Zeile (passen sie am Handy nicht nebeneinander, rücken die letzten – eine
oder zwei – in eine zweite Reihe).

Das bloße Öffnen speichert nichts – mit einer Ausnahme (`aktualisiereFlurstuecke`
in `src/main.js`): Was das Kataster dabei neu zu den Flurstücken liefert, kommt
gleich mit in den Garten. Das ist der Umriss, wenn er einem alten Plan noch fehlt,
und nach „Garten erfassen“ alles, was sich an Umriss, Lage oder amtlicher Fläche
geändert hat. Heißt der Garten nur „Mein Garten“ oder „Flurstück 544“, bekommt er
dabei die amtliche Lagebezeichnung als Namen.

## Vorhandener Garten oder neuer?

Wer nach der Grundstückswahl „Garten erfassen“ drückt, landet in seinem
vorhandenen Garten, wenn genau dieselben Flurstücke gewählt sind. Überschneidet
sich die Auswahl nur mit einem Garten (ein Flurstück mehr oder weniger), fragt
Grünriss nach: Garten auf die neue Auswahl umstellen, unverändert öffnen oder
einen neuen Garten anlegen. Die Flurstücke eines Gartens werden nie
stillschweigend geändert.

Jeder Garten trägt einen eigenen Namen; ist ein Name schon vergeben, wird „(2)“,
„(3)“ … angehängt.

## Als Datei sichern und laden

„Als Datei sichern“ lädt den Garten als kleine Datei herunter (Sicherung,
Mitnehmen auf ein anderes Gerät); „Garten aus Datei laden“ holt ihn zurück.

## Beschädigte Einträge, voller Speicher

Was aus dem Speicher oder einer Datei kommt, wird geprüft: Ein beschädigter
Eintrag blockiert nichts, unlesbare Objekte werden ausgelassen und gemeldet.

Schlägt das Speichern fehl, erscheint eine Warnung im Editor – erst nach dem
Tipp, der speichert: So schiebt sie keinen Knopf unter dem Finger weg (etwa
„Fertig“ nach einem eben getippten Namen).

## Pläne aus der ersten Version

Pläne aus der ersten Version (Schlüssel `gruenriss:plan:…`) werden beim Start
einmalig übernommen; das Original bleibt im Archiv (`gruenriss:archiv:…`). Logik
und Speicherformat: `src/gaerten.js`.

## Das Speicherformat und seine Versionen

Das Speicherformat hat eine Versionsnummer (`version`), jetzt 6 – seit ein
Garten auch seine Vorschläge aus dem Luftbild mitträgt: das Feld
`flaechenvorschlaege` (Rasen und Wege, siehe
[rasen-wege-zauberstab.md](rasen-wege-zauberstab.md)), gleich aufgebaut wie
`vorschlaege` (`{ stand, gesamt, offen, erledigt }` – der Stand ist das
Flugdatum des Luftbilds; offen höchstens 60, und nur Flächen aus dem Luftbild:
Rasen, Terrasse, Weg, Stellplatz, Pool), dazu Objekte mit der Herkunft
`{ quelle: "luftbild", stand: Flugdatum }`.

Version 5 brachte die Vorschläge aus dem Höhenmodell (siehe unten,
„Speicherformat 5“), Version 4 die Typen Garage und Überdachung und die Herkunft
der Objekte (Gebäude aus dem Kataster:
`herkunft: { quelle: "kataster", stand, kennung, art }`), Version 3 Zaun und
Hecke (Linien) und Namen an den Objekten.

Gärten und Dateien der Versionen 2 bis 5 werden weiter gelesen, gespeichert wird
immer Version 6 (auch in der Datei von „Als Datei sichern“). So lehnt eine
ältere Fassung der App (etwa in einem Browserfenster, das seit dem letzten
Update offen ist) einen neueren Garten beim Öffnen ab, statt Zaun und Hecke oder
die Vorschläge stillschweigend wegzulassen oder eine Garage oder einen
Nachbarbaum falsch zu zählen.

Hat ein solches Fenster den Garten aber schon offen, überschreibt es ihn bei
seiner nächsten Änderung noch mit seinem älteren Stand – so wie sich zwei offene
Fenster auch sonst gegenseitig überschreiben.

### Speicherformat 5: Vorschläge, Höhe und Breite

Speicherformat 5 (`src/gaerten.js`): Ein Garten trägt seine Vorschläge mit –
`vorschlaege: { stand, genau, gesamt, offen, erledigt }`: Stand und Genauigkeit
der Höhen („fein“ oder im Rückfall „grob“), wie viele Vorschläge die letzte
Suche brachte (`gesamt` – die Zahl hinter „von“ in „Vorschlag 4 von 9“; fehlt
sie, gilt die höchste offene Nummer), die offenen Vorschläge (Kennung, Nummer,
Quelle, Sicherheit, Merkmale und genau das Objekt, das „Stimmt“ in den Plan
legt; höchstens 200 – einer, den die Prüf-Karte nicht zeigen könnte, etwa mit
unbekanntem Typ, fällt beim Lesen still weg) und die Antworten (Typ, Ort,
Antwort, Stand; höchstens 1.000, die neuesten).

Fehlt das Feld, hat in dem Garten noch keine Suche etwas vorgeschlagen (so auch
bei allen Gärten bis Version 4).

Objekte aus dem Höhenmodell tragen ihre Höhe (`hoehe` in m), eine Hecke auch
ihre Breite (`breite` in m – ebenso jede Hecke, deren Breite man im Editor
einstellt), dazu die Herkunft (`herkunft: { quelle: "hoehenmodell", stand }`, im
Rückfall mit `genau: "grob"`). Die Datei von „Als Datei sichern“ hat dieselbe
Form.

Wird ein Garten auf andere Flurstücke umgestellt, fallen die offenen Vorschläge
weg (sie gehörten zum alten Grundstück); die Antworten bleiben.
