# Die Bonus-Seiten: Inselspiel, Weißwein, Kegelpegel, Obergeschoss in 3D

Worum es geht: Neben dem Gartenplaner liegen im Ordner `public/` einzelne,
eigenständige HTML-Seiten. Sie werden mit veröffentlicht; mit dem Gartenplaner
in `src/` teilen sie keinen Code.

Geprüft werden das Inselspiel (`inselspiel`, `zuzweit`, `zuzweit-verbindung`)
und das Obergeschoss in 3D samt der Planungsmappe (`grundriss3d`) – siehe
[tests.md](tests.md). Die Lizenztexte fremder Bausteine stehen in
`public/lizenzen.txt` (siehe „Lizenzen der fremden Bausteine“ in
[karte-und-grundstueck.md](karte-und-grundstueck.md)).

## Inselspiel

`public/inselspiel.html` – Eigenständiges Insel-Aufbauspiel (Bonus): eine
einzelne Datei, läuft auch ohne Server; wird mit veröffentlicht. Lässt sich als
App auf den Homescreen laden (PWA) und läuft dann im Vollbild, auch ohne
Internet. Ziel: als Erste:r 1500 Siedler. Beim ersten Start erscheint eine
kurze, überspringbare Anleitung (später über ❓).

Anleitung für zwei: [MEHRSPIELER.md](../MEHRSPIELER.md) – Zu zweit im
Inselspiel: Code vergeben, beitreten, Firebase-Freigabe.

Dazu gehören:

- `public/manifest.webmanifest` – App-Beschreibung für die Installation (Name,
  Icons, Startseite, Vollbildmodus)
- `public/sw.js` – Service Worker: legt das Spiel im Zwischenspeicher ab, damit
  es offline startet. Fängt bewusst nur die Spiel-Dateien ab, nicht die
  Gartenplanung
- `public/icon-192.png` · `icon-512.png` · `apple-touch-icon.png` – App-Symbole
  für Android und iOS

## Weißwein-Kompass

- `public/weisswein.html` – Weißwein-Kompass (Bonus): 16 Rebsorten in einer
  interaktiven Kreuzmatrix (Süße, Körper, Säure, Frucht, Duft), Filter nach
  Herkunft und Essen; ebenfalls eine einzelne Datei
- `public/weisswein-vorschau.png` – Vorschaubild, das erscheint, wenn der Link
  zum Weißwein-Kompass in einem Chat geteilt wird

## Punktestand der Kegelpegel-Olympiade

- `public/kegelpegel.html` – Punktestand der Kegelpegel-Olympiade (Bonus): zwei
  Teams, zehn Spiele, Login unten für die Spielleitung. Ebenfalls eine einzelne
  Datei; teilt den Stand über Firebase live mit allen. Anleitung:
  [KEGELPEGEL.md](../KEGELPEGEL.md) – Bedienung und Einrichtung des
  Olympiade-Punktestands
- `public/kegelpegel-banner.jpg` – Wappen des Kegelpegel (Kopf der Seite)
- `public/kegelpegel-vorschau.png` – Vorschaubild für geteilte Links

## Obergeschoss in 3D

`public/grundriss-3d.html` – Obergeschoss in 3D (Bonus): die Wohnung im oberen
Stock eines Zweifamilienhauses nach Bauplan (M 1:100), mit Möbeln in jedem Raum.

Zwei Ebenen: „1. OG“ (Plan „Grundriss DG“; „Schlafen-2“ ist als Kinderzimmer
eingerichtet) und „DG“ (Plan „Grundriss DS“: Empore über dem Westteil, Wohnraum
nach oben offen, Treppe mit 14 Stufen). Dachflächenfenster laut Plan (u. a. im
Bad).

### Der Abstellraum als Hauswirtschaftsraum

Abstellraum „Abst. 2/1“ als Hauswirtschaftsraum nach Fotos, geplant wie vom
Küchenstudio (Raster `HWR`: Sockel 10 cm, Hochschränke bis 2,12 m, Aufsatz bis
2,47 m, Blenden): Tür so wie gebaut (Nordteil, neben der Wohnungstür).

Westwand in der Reihenfolge des Waschtags, nach Vorbild-Fotos:
Wasch-Trocken-Säule (Podest = Auszug für 2 Getränkekisten, darüber Ausziehbrett
für den Korb), Wäscheschrank (2 Wäschekippen, dazwischen Klappbügelbrett aus der
Schublade, Waschmittel), Wäscheständer-Auszug (Flügel klappen ausgezogen
herunter, Seile halten sie), Schuh-Hochauszug (Schuhe quer, 3 Paar
hintereinander, 26 Paar), Putzschrank mit Saugroboter-Parkplatz (Nische, Klappe
nach oben) und Akkusauger, Koffer oben (nicht über der Säule: dort ist die
Lüftung).

Flurwand flach (22 cm): Verteiler und Stromkasten hinter Revisionstüren,
Luftentfeuchter in der offenen Nische.

Drei Zustände über den Umschalter in der Infokarte: „Fronten zu“ (Alltag),
„Innenleben“, „Wäscheständer“ (`userData.hwr`). Möbelnamen tragen die
Positionsnummern der Mappe.

### Ansichten, Maße, Aufbau des Skripts

Ansichten Offen / Mit Dach / Grundriss, Raumwahl mit Möbelliste, Rundgang auf
Augenhöhe.

Maße aus den Maßketten abgelesen; Dachneigung (aus der 2‑m‑Linie) und Möblierung
angenommen. Wände, Räume, Dachfenster und Möbel stehen als Listen oben im
Skript.

Dazu gehört:

- `public/vendor/three-r170.min.js` – three.js (3D-Bibliothek, MIT) als eigene
  Datei, damit die 3D-Seite ohne fremde Server läuft. Gebündelt mit esbuild:
  Kern + OrbitControls + RoundedBoxGeometry

## Planungsmappe für den Abstellraum

- `public/abstellraum-planung.html` – Planungsmappe für den Abstellraum wie vom
  Küchenstudio: Übersicht mit Ansichten, Grundriss und vier Wandansichten mit
  Maßketten (als SVG aus der Liste `POS` erzeugt, Maße in cm), Positionsliste,
  Hinweise und offene Punkte; druckbar (A4 quer)
- `public/abstellraum-ansicht-1.jpg` … `-6.jpg` – Ansichten aus dem 3D-Modell
  für die Mappe (geschlossen, Innenleben, Schuhauszug, Wäscheständer, Bügelbrett
  mit Wäschekippen, Saugroboter-Parkplatz); neu erzeugen mit
  `node werkzeuge/abstellraum-bilder.cjs <Adresse>`
- `werkzeuge/abstellraum-bilder.cjs` – Macht diese Bilder (Kamera hinter der
  Wand, die Wand wird mit der vorderen Schnittebene weggeschnitten; je Bild ein
  Zustand der Schränke)
