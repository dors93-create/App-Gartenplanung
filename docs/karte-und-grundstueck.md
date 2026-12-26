# Karte, Adresssuche und Grundstück (Schritt 1 und 2)

Worum es geht: der Weg vom Start der App bis zum gewählten Grundstück – die
Karte mit dem Luftbild, die Adresssuche und das Antippen der Flurstücke. Im Code
sind das `src/main.js` und `src/grundstueck.js`. Dazu die Lizenzliste, denn der
Link zu ihr steht in der Quellenangabe der Karte.

## Dateien im Code

- `index.html` – Grundgerüst (Karte, Suchleiste, Panel, Editor-Leiste,
  Prüf-Karte, das Blatt „Plan ansehen“)
- `src/main.js` – Karte, Luftbild-Layer, Adresssuche/-vervollständigung
- `src/grundstueck.js` – Schritt 2: Flurstück abrufen, ausblenden, bemaßen
- `src/style.css` – Gestaltung (Design-Tokens, Suchleiste, Panel, Editor)
- `public/lizenzen.txt` – Die vollen Lizenztexte aller fremden Bausteine
  (erzeugt – nicht von Hand ändern)
- `werkzeuge/lizenzen-erzeugen.mjs` – Schreibt public/lizenzen.txt aus dem
  echten Bau: welche Pakete im Bündel stecken, mit ihren Lizenztexten (--pruefen
  vergleicht nur)
- `werkzeuge/lizenztexte/` – Lizenztexte, die keinem npm-Paket beiliegen
  (three.js r170, Apache 2.0)

**Geprüft von:** `ablauf` und `feinheiten` im Browser; die Lizenzliste und ihr
Link von `planansicht` (B10). Was jeder Test prüft: [tests.md](tests.md).

## Karte und Adresssuche (Schritt 1)

- Bildschirmfüllende, interaktive Karte (MapLibre GL JS).
- Hintergrund: NRW-Luftbild (DOP) als WMS-Layer `nw_dop_rgb` vom Dienst
  `https://www.wms.nrw.de/geobasis/wms_nw_dop`, angefordert als JPEG-Kacheln (je
  nach Bildinhalt etwa 6- bis 15-mal kleiner als PNG).
- Suchfeld mit Adresssuche (Geocoding) über die kostenlose Nominatim-API, inkl.
  Vorschlägen während des Tippens. Die Suche ist auf NRW begrenzt (nur dort gibt
  es Luftbild und Kataster); unter den Treffern steht die Quellenangabe für
  OpenStreetMap. Die Karte fliegt sanft zur Adresse.
- Die Adresssuche ist ein kostenloser Dienst, den sich viele teilen. Darum fragt
  Grünriss erst ab drei Zeichen und nach einer Pause beim Tippen (0,4 s). Liegen
  alle Treffer außerhalb von NRW, fragt es ein zweites Mal mit „Nordrhein-Westfalen“
  – frühestens eine Sekunde nach der ersten Anfrage.
- Oberfläche komplett auf Deutsch.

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
