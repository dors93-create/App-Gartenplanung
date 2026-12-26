# Karte, Adresssuche und Grundstück (Schritt 1 und 2)

Worum es geht: der Weg vom Start der App bis zum gewählten Grundstück – die
Karte mit dem Luftbild, die Adresssuche und das Antippen der Flurstücke. Im Code
sind das `src/main.js` und `src/grundstueck.js`. Dazu die Lizenzliste, denn der
Link zu ihr steht in der Quellenangabe der Karte.

## Dateien im Code

- `index.html` – Grundgerüst (Karte, Suchleiste, Panel, Editor-Leiste,
  Prüf-Karte, das Blatt „Plan ansehen“)
- `src/main.js` – Karte, Luftbild-Layer, Adresssuche (die Einstellungen stehen
  oben, auch die Adresse des Suchdienstes)
- `src/grundstueck.js` – Schritt 2: Flurstück abrufen, ausblenden, bemaßen
- `src/style.css` – Gestaltung (Design-Tokens, Suchleiste, Panel, Editor)
- `public/lizenzen.txt` – Die vollen Lizenztexte aller fremden Bausteine
  (erzeugt – nicht von Hand ändern)
- `werkzeuge/lizenzen-erzeugen.mjs` – Schreibt public/lizenzen.txt aus dem
  echten Bau: welche Pakete im Bündel stecken, mit ihren Lizenztexten (--pruefen
  vergleicht nur)
- `werkzeuge/lizenztexte/` – Lizenztexte, die keinem npm-Paket beiliegen
  (three.js r170, Apache 2.0)

**Geprüft von:** `ablauf`, `adresssuche` und `feinheiten` im Browser; die
Lizenzliste und ihr Link von `planansicht` (B10). Was jeder Test prüft:
[tests.md](tests.md).

## Karte und Adresssuche (Schritt 1)

- Bildschirmfüllende, interaktive Karte (MapLibre GL JS).
- Hintergrund: NRW-Luftbild (DOP) als WMS-Layer `nw_dop_rgb` vom Dienst
  `https://www.wms.nrw.de/geobasis/wms_nw_dop`, angefordert als JPEG-Kacheln (je
  nach Bildinhalt etwa 6- bis 15-mal kleiner als PNG).
- Adresssuche (Geocoding) über die kostenlose Nominatim-API: eine Adresse
  eintippen, dann Enter (am Handy die Taste „Suchen“ der Tastatur) oder ein Tipp
  auf den grünen Knopf „Suchen“ im Feld. Ein Tipp auf einen Treffer, und die
  Karte fliegt sanft dorthin.
- Die Suche ist auf NRW begrenzt (nur dort gibt es Luftbild und Kataster) und
  zeigt höchstens fünf Treffer.
- Oberfläche komplett auf Deutsch.

### Das Suchfeld

- Der Knopf „Suchen“ steht nur da, wenn er etwas tut (`aktualisiereSuchKnopf` in
  `main.js`): ab drei Zeichen; nicht, solange die Suche läuft (dann dreht sich
  dort ein Ring); nicht, wenn die Treffer oder „Keine Adresse in NRW gefunden …“
  zu genau diesem Text schon dastehen; und nicht bei einem Text, den die App
  selbst hineingeschrieben hat (die gewählte Adresse, der Name eines Gartens).
  Nach „Die Adresssuche ist gerade nicht erreichbar.“ ist er wieder da.
- Der Knopf sucht nur – einen Treffer wählt er nie, auch nicht bei einem
  Doppeltipp. Enter dagegen wählt den obersten Treffer, wenn die Treffer zu
  diesem Text schon dastehen.
- Am Handy verlässt der Cursor beim Suchen das Feld: Die Tastatur geht zu, und
  die Treffer haben Platz. Am Rechner bleibt er dort – zweimal Enter sucht also
  und wählt den obersten Treffer.
- Ohne Maus: Der Tabulator führt vom Feld auf die Treffer, Enter wählt einen.
  Esc schließt sie; Enter oder „Suchen“ holt sie wieder.
- Ändert sich der Text, sind die alten Treffer sofort weg, und eine laufende
  Suche bricht ab. Ebenso, wenn man inzwischen etwas anderes tut: „Meine Gärten“
  aufschlägt, einen Garten öffnet, erfasst oder aus einer Datei lädt, „Plan
  ansehen“ wählt. Sonst schöben sich ihre Treffer davor.
- Bei langsamem Netz steht das Feld schon da, bevor die App geladen ist. Was man
  dann tippt, bleibt stehen und zählt, sobald sie da ist; Enter tut bis dahin
  nichts.
- Antwortet der Dienst nicht binnen 15 Sekunden, sagt die App das.
- Hinweise und Meldungen unter dem Feld stehen auf weißem Grund: So sind sie
  auch über einem dunklen Luftbild zu lesen.

### Die Regeln des Adressdienstes

Die Adressen kommen von nominatim.openstreetmap.org. Der Dienst ist kostenlos
und läuft auf gespendeten Rechnern, die sich viele teilen. Darum hat er
[Regeln](https://operations.osmfoundation.org/policies/nominatim/). Wer sie
bricht, wird gesperrt – dann fände hier niemand mehr eine Adresse. So hält
Grünriss sie ein (jede Anfrage geht durch `frageNominatim` in `src/main.js`):

- **Keine Vorschläge beim Tippen.** Der Dienst verbietet sie ausdrücklich.
  Erlaubt ist eine Suche, die jemand selbst auslöst – darum Enter oder „Suchen“.
- **Höchstens eine Anfrage pro Sekunde.** Wer schneller sucht, wartet den Rest
  ab. Die Sekunde zählt ab der Antwort auf die vorige Anfrage (oder ab ihrem
  Abbruch), nicht ab dem Absenden: Die erste nach dem Laden ist länger unterwegs
  als die nächste, und beim Dienst kämen beide sonst enger an. Das gilt auch für
  die Nachfrage: Liegen alle Treffer außerhalb von NRW, fragt Grünriss ein
  zweites Mal, mit „Nordrhein-Westfalen“ dahinter. (Die Regel meint alle
  Nutzer:innen zusammen; ohne eigenen Server kann nur jedes Fenster für sich
  darauf achten.)
- **Nichts zweimal fragen.** Grünriss merkt sich die letzten 50 Antworten, auch
  „nichts gefunden“ – nur bis zum Neuladen und nie im Speicher des Browsers:
  Adressen sind privat. Fehler merkt es sich nicht, auch keine Antwort, in der
  ein Treffer nicht zu lesen ist: Der nächste Versuch fragt dann neu.
- **Die Quelle nennen.** Unter den Treffern steht „Adressdaten ©
  OpenStreetMap-Mitwirkende“.
- **Den Dienst wechseln können,** falls er es verlangt. Seine Adresse steht nur
  einmal im Code, oben in `src/main.js` (`ADRESSSUCHE_URL`).

## Grundstück auswählen (Schritt 2)

- Über das untere Bedienfeld auf das eigene Grundstück tippen. Mehrere
  Flurstücke sind möglich: erneutes Antippen eines markierten Flurstücks hebt
  die Markierung wieder auf (Umschalten). Ein Doppeltipp zählt dabei einmal (der
  zweite Tipp binnen 0,6 s, keine 30 Bildpunkte daneben). Und wechselt das
  Bedienfeld, nehmen seine Knöpfe 0,4 s lang nichts an – ein Doppelklick träfe
  sonst den nächsten Knopf an derselben Stelle.
- Das amtliche Flurstück wird aus dem NRW-Kataster (ALKIS) geholt: WFS
  `wfs_nw_alkis_vereinfacht`, Objektart `ave:Flurstueck`. Der Dienst erlaubt
  direkten Browser-Zugriff (CORS) und liefert GML (XML) in EPSG:25832 (UTM,
  Meter).
- Nach „OK" wird alles außerhalb der gewählten Flurstücke weiß ausgeblendet;
  jedes Flurstück wird bemaßt (Seitenlängen in Metern) und die Gesamtfläche in
  m² angezeigt – direkt aus den UTM-Koordinaten gerechnet (amtlich genau). Führt
  das Kataster eine andere amtliche Fläche (sie stammt oft aus älteren
  Vermessungen), steht sie dabei: „Fläche 2.146 m² (amtlich 2.149 m²)“.

## Dienste und Umrechnung

- **Geocoding:** [Nominatim](https://nominatim.org/) (OpenStreetMap, kostenlos).
- **Kataster:** WFS `wfs_nw_alkis_vereinfacht` (Geobasis NRW) für Flurstücke und
  Gebäude.
- **Höhenmodell:** WMS `wms_nw_ndom` (Geobasis NRW, nDOM: Höhe über dem Gelände,
  0,5 m) für Bäume, Hecken und Gartenhäuser – nur auf Knopfdruck.
- **Umrechnung:** [proj4](https://github.com/proj4js/proj4js) (EPSG:25832 ↔
  4326).

Das Luftbild zum Rechnen (für Rasen, Wege und den Zauberstab) steht in
[rasen-wege-zauberstab.md](rasen-wege-zauberstab.md).

## Lizenzen der fremden Bausteine

**Lizenzen:** Die vollen Lizenztexte aller fremden Bausteine stehen in
`public/lizenzen.txt` (auf der Live-Adresse `…/lizenzen.txt`). In der App führt
der Link „Lizenzen“ in der Quellenangabe der Karte dorthin (das „ⓘ“ unten
rechts: „Lizenzen | © Geobasis NRW (DOP)“, in einem neuen Tab; `LIZENZEN_URL`
oben in `src/main.js`). Erzeugt wird die Datei aus dem echten Bau:
`node werkzeuge/lizenzen-erzeugen.mjs` – neu ausführen nach jedem neuen Paket
oder neuer Fassung (`--pruefen` vergleicht nur).
