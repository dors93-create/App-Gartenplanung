# Schritt 5 – Proben am iPhone (Hol-Seite)

Stand 25.12.2026 · Die Kartendienste des Landes (`www.wms.nrw.de`,
`www.wfs.nrw.de`) sperren Claudes Arbeitsumgebung; an deinem iPhone gehen
sie. Was sich nur am echten Dienst klären lässt – ob der Browser
die Antwort lesen darf (CORS), wie die Antwort aussieht, was an einem Ort
herauskommt, wie lange es dauert –, prüft darum wie bei Schritt 4 eine
kleine **Hol-Seite** (Bauplan S6).

---

## So läuft es

- Die Hol-Seite (`public/standort-holen.html`, vorübergehend) liegt erst
  nach deiner Zustimmung auf der Live-Adresse und kommt nach der
  Auswertung wieder weg. Am Gartenplaner selbst ändert sie nichts.
- Du öffnest sie in Safari, tippst **„Proben starten“** und danach
  **„Datei sichern“** und hängst die Datei im Chat an. Für einige Proben
  steht dort ein zweiter Knopf **„Mit Mobilfunk wiederholen“** (WLAN aus).
- Sie stellt **genau die Anfragen der App** (gebaut aus denselben
  Bausteinen, Bauplan S1–S5), speichert nichts, lädt nichts hoch und
  fragt nur bei `www.wms.nrw.de` und `www.wfs.nrw.de` an (bei der
  freiwilligen Probe P12 auch `www.wcs.nrw.de`).
- **Nur öffentliche Orte:** der Coesfelder Prüf-Wohnblock (aus den Tests
  von Schritt 2 und 4), der Ortskern von Münster-Roxel (aus Schritt 4)
  und einige öffentliche Stellen (Platz, Park, Feldweg, Parkplatz) –
  ihre Punkte legt der Bau der Hol-Seite fest, nie ein Wohnhaus.
- **Dein eigener Garten** ist freiwillig (P15) und kommt wie bei Schritt 4
  in eine getrennte Datei – nur Koordinaten, ohne Name, Adresse und
  Kennzeichen. Seine Daten bleiben in der Sitzung und kommen nie ins
  Projekt.
- Je Anfrage hält die Seite fest: Status, Art der Antwort
  (Content-Type), ob der Browser lesen durfte (CORS), Größe, Dauer und –
  bei Text – den vollständigen Text.

**Reihenfolge:** zuerst P6 (darf der Browser die Bodenkarte überhaupt
lesen?), dann die Muss-Proben, dann der Rest.

| | Probe | Vorrang |
|---|---|---|
| P1 | Höhen mit 60 m Rand | Muss |
| P2 | größter Rahmen (500 m) | Soll |
| P3 | Stand der Höhen an den Ecken eines großen Rahmens | Soll |
| P4 | Gebäude mit 60 m Rand | Muss |
| P5 | Rechenzeit der Sonne am iPhone | Muss |
| P6 | Bodenkarte: Selbstauskunft und CORS | Muss (zuerst) |
| P7 | Bodenkarte: Auskunft an sechs öffentlichen Punkten | Muss |
| P8 | Bodenkarte in dicht bebauter Innenstadt | Soll |
| P9 | Bodenkarte an einer Grenze zweier Einheiten | Soll |
| P10 | Bodenkarte als Bild und Legende | Soll |
| P11 | Bodenkarte: Fehlerbild | Soll |
| P12 | Geländemodell für Hanglagen | Kann |
| P13 | Infrarot: immergrün oder kahl? | Kann |
| P14 | Fotos im eigenen Garten zu festen Uhrzeiten | Kann (freiwillig) |
| P15 | Boden im eigenen Garten und eigene Proben | Kann (freiwillig) |
| P16 | Kronenansatz eigener Bäume | Kann (freiwillig) |
| P17 | Dauer im Mobilfunk | Soll |

---

## Teil A – Sonne

### P1 Höhen mit 60 m Rand (Muss)

- **Anfrage:** GetMap des Höhenmodells, genau wie `hoehenAdresse` in
  `src/hoehen.js` – Dienst `https://www.wms.nrw.de/geobasis/wms_nw_ndom`,
  Ebene `nw_ndom`, eigener Farbstil (SLD_BODY), EPSG:25832, 0,25 m je
  Bildpunkt, PNG; dazu der Stand über `nw_ndom_info` (GetFeatureInfo wie
  `standAdresse`).
- **Orte:** der Coesfelder Block (Rahmen aus
  `tests/daten/hoehen/A_coesfeld_block.json`) mit 60 m Rand; Münster-Roxel
  mit 60 m Rand.
- **Festhalten:** dazu die Bildgröße, die Zählung beim Lesen (`daten`,
  `leer`, `fremd`, `ungleich` – erwartet `fremd` = `ungleich` = 0), fein
  oder grob, der Stand.
- **Wir lernen:** wie groß und wie langsam die Höhen mit 60 m Rand am
  Handy sind (geschätzt 50–120 KB), ob die Ränder vollständig sind; die
  Daten werden Prüfdaten (`tests/daten/sonne/`, öffentlicher Ort).

### P2 Größter Rahmen (Soll)

- **Anfrage:** wie P1, Rahmen 500 m × 500 m (2.000 × 2.000 Bildpunkte)
  um die Mitte des Coesfelder Blocks.
- **Wir lernen:** ob die größte Anfrage der App ankommt (Bauplan T5),
  wie lange sie dauert (Grenze 20 s) und wie groß sie ist (geschätzt
  0,6 MB).

### P3 Stand der Höhen in einem großen Rahmen (Soll)

- **Anfrage:** GetFeatureInfo auf `nw_ndom_info` an den vier Ecken und
  der Mitte des 500-m-Rahmens aus P2.
- **Wir lernen:** ob in einem Rahmen verschiedene Flugdaten
  zusammenkommen – dann nennt die Legende mehrere Stände oder den
  ältesten.

### P4 Gebäude mit 60 m Rand (Muss)

- **Anfrage:** WFS GetFeature `ave:GebaeudeBauwerk`, `COUNT=500`, genau
  wie `holeGebaeude` in `src/bestand.js` – Dienst
  `https://www.wfs.nrw.de/geobasis/wfs_nw_alkis_vereinfacht`.
- **Orte:** der Coesfelder Block mit 60 m Rand; ein öffentlicher Platz in
  einer dicht bebauten Großstadt-Innenstadt mit 60 m Rand.
- **Festhalten:** Zahl der gelesenen Gebäude-Teile, ob genau 500 kamen,
  Größe, Dauer.
- **Wir lernen:** ob die Obergrenze von 500 in der Innenstadt erreicht
  wird (Bauplan, Festlegung G) und wie groß die Antwort ist (geschätzt
  50–300 KB).

### P5 Rechenzeit der Sonne am iPhone (Muss)

- **Ohne neue Anfrage:** Die Seite rechnet mit den Höhen aus P1 und den
  Gebäuden aus P4 die Sonne für Flurstück 13 des Coesfelder Blocks – 16
  Stichtage, 15-min-Takt – einmal im Web Worker und einmal ohne; dazu ohne
  Netz den künstlichen Fall „riesig“ (Rahmen 500 m, 8 Stichtage).
- **Festhalten:** Millisekunden je Stichtag und gesamt, ob der Worker
  startete, Safari-Fassung (aus der Kennung des Browsers), ob die Seite
  dabei hing.
- **Wir lernen:** den echten Faktor iPhone zu Node (geschätzt 1,3) und ob
  die Sollwerte im Bauplan (Abschnitt 4.4) halten.

---

## Teil B – Boden (Bodenkarte NRW 1 : 50.000, Geologischer Dienst NRW)

Adresse laut Metadaten: `https://www.wms.nrw.de/gd/bk050` (WMS 1.3.0, mit
GetFeatureInfo). Ob der Browser von `github.io` aus lesen darf, ist für
den Pfad `/gd/` nirgends dokumentiert.

### P6 Selbstauskunft und CORS (Muss – zuerst)

- **Anfrage:** `https://www.wms.nrw.de/gd/bk050?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetCapabilities`
  per `fetch` aus der Seite.
- **Festhalten:** Status, CORS-Freigabe, Größe, Dauer; aus dem Text alle
  Ebenen (Name, Titel, abfragbar ja/nein), die Koordinatensysteme
  (EPSG:25832?), die Formate von GetFeatureInfo, Angaben zu Gebühren,
  Zugriff und Namensnennung, ein Datenstand.
- **Wir lernen:** ob der Boden im Browser überhaupt geht (sonst Frage F5
  → nur die Anleitung), die Ebenennamen und Formate für `boden.js`, den
  gewünschten Wortlaut des Quellenvermerks.

### P7 Auskunft an sechs öffentlichen Punkten (Muss)

- **Anfrage:** GetFeatureInfo in EPSG:25832 (BBOX ± 50 m, 101 × 101
  Bildpunkte, I = J = 50, wie `infoAdresse` in `src/luftbild.js`), je
  Punkt mit `INFO_FORMAT` `text/xml`, `application/vnd.ogc.gml`,
  `text/html`, `text/plain` (und `application/json`, falls P6 es nennt);
  einmal mit allen abfragbaren Ebenen in einer Anfrage, einmal je
  Auswertung einzeln.
- **Orte:** (1) Coesfelder Block, (2) Ortskern Münster-Roxel, (3) ein
  öffentlicher Platz in einer dicht bebauten Großstadt-Innenstadt, (4) ein
  öffentlicher Feldweg am Ortsrand (Acker), (5) ein öffentlicher Park in
  einer Flussaue, (6) ein öffentlicher Parkplatz im Bergland.
- **Wir lernen:** in welcher Form die Auskunft kommt (Klartext oder
  Kürzel: Bodenart nach KA5, Stufen von Grund- und Staunässe, Klassen von
  Versickerung, Grabbarkeit, Feuchte), welche Ebenen die ganze Auskunft
  liefern, ob Verweise auf die Erläuterungen dabei sind. Die Antworten
  werden Prüfdaten (`tests/daten/boden/`) – erst danach wird
  `leseAuskunft` gebaut (Bauplan S9).

### P8 Dicht bebaute Innenstadt (Soll)

- **Aus P7 (3):** Was kommt dort – eine Weißfläche (Einheit mit „X“),
  „überbaute Flächen“ (XG4) oder gar nichts?
- **Wir lernen:** wann der Satz „Für diese Stelle hat die Bodenkarte keine
  Angaben“ erscheinen muss.

### P9 Grenze zweier Einheiten (Soll)

- **Anfrage:** GetFeatureInfo an der Mitte und den vier Ecken eines
  erfundenen Rechtecks von 30 × 40 m auf öffentlichem Gelände, wo laut
  Kartenbild (P10) zwei Einheiten aneinanderstoßen.
- **Wir lernen:** ob die fünf Anfragen zwei Böden zeigen (Bauplan T3).

### P10 Bild und Legende (Soll)

- **Anfrage:** GetMap einer Ebene (Bodenart) für den Rahmen des
  Coesfelder Blocks mit 15 m Rand, dazu GetLegendGraphic.
- **Wir lernen:** ob über einem Grundstück wirklich nur eine Farbe liegt
  (dann bleibt es bei „keine Einfärbung im Plan“) und wo sich eine Stelle
  für P9 findet.

### P11 Fehlerbild (Soll)

- **Anfrage:** GetFeatureInfo an einem öffentlichen Punkt knapp außerhalb
  von NRW und auf einem großen Fluss.
- **Wir lernen:** ob der Dienst dann eine Fehlermeldung mit Status 200
  schickt oder eine leere Antwort – damit die App „nicht erreichbar“ und
  „keine Angabe“ richtig unterscheidet.

---

## Teil C – freiwillig und später

### P12 Geländemodell für Hanglagen (Kann)

- **Anfrage:** GetCapabilities des WCS für das Geländemodell – Muster laut
  Anleitung der Bezirksregierung Köln `https://www.wcs.nrw.de/geobasis/<Dienst>`
  mit WCS 2.0.1; der Name ist eine Annahme (`wcs_nw_dgm`, im Katalog „WCS
  NW DGM“), dazu der Dienst „WCS NW Geländeneigung“ (Name aus der
  Selbstauskunft). Eine kleine GetCoverage (100 × 100 m) an einem
  öffentlichen Hang.
- **Wir lernen:** CORS, Formate (lässt sich die Antwort im Browser
  lesen?), ob ein Hinweis „Hang erkannt“ später möglich ist (Bauplan T7).

### P13 Infrarot: immergrün oder kahl? (Kann)

- **Ohne neue Anfrage-Art:** das Infrarotbild aus Schritt 4 an einem
  öffentlichen Ort mit bekannten Nadelbäumen (Park, Friedhof) im aktuellen
  Frühjahrsflug.
- **Wir lernen:** ob Kronen, die im Frühjahr grün sind (Infrarot), sich
  als immergrün erkennen lassen – für einen späteren Ausbau von F4.

### P14 Fotos im eigenen Garten (Kann, freiwillig)

- An einem sonnigen Tag zwischen März und Oktober um 10, 13 und 16 Uhr je
  ein Foto von denselben Standorten; dazu kurz notieren, welche Beete und
  welcher Teil des Rasens in der Sonne liegen.
- **Wir lernen:** ob „Schatten um … Uhr“ (F6) zu deinem Garten passt
  (Ziel, Annahme: höchstens 15–30 min daneben). Die Fotos bleiben in der
  Sitzung.

### P15 Boden im eigenen Garten (Kann, freiwillig)

- Die Auskunft der Bodenkarte an Mitte und Ecken deines Gartens (getrennte
  Datei, nur Koordinaten), dazu deine eigenen Proben: Fingerprobe (Sand,
  Lehm, Ton?), Sickertest (wie viele Zentimeter sinkt das Wasser in
  15 Minuten?), Spatenprobe, steht nach Regen Wasser?
- **Wir lernen:** wie gut „Boden der Gegend“ zu einem echten Garten passt.

### P16 Kronenansatz eigener Bäume (Kann, freiwillig)

- Für ein bis drei Bäume geschätzt: Wie hoch ist der Baum, in welcher Höhe
  beginnen die untersten Äste?
- **Wir lernen:** ob die Annahme „Krone ab einem Viertel der Höhe“ passt
  (sie ändert an einem echten Garten 4–9 % der Stellen, Bauplan 8.4).

### P17 Dauer im Mobilfunk (Soll)

- P1, P4 und P7 (1) einmal mit Mobilfunk wiederholen.
- **Wir lernen:** ob die Zeitgrenzen der App (Höhen 20 s, Gebäude 20 s,
  Boden 10 s) unterwegs reichen.
