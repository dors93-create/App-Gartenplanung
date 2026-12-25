# Schritt 5 – Proben am iPhone (Hol-Seite)

Stand 25.12.2026, nach der Prüfung überarbeitet · Die Kartendienste des
Landes (`www.wms.nrw.de`, `www.wfs.nrw.de`) sperren Claudes
Arbeitsumgebung; an deinem iPhone gehen sie. Was sich nur am echten
Dienst klären lässt – ob der Browser die Antwort lesen darf (CORS), wie
die Antwort aussieht, was an einem Ort herauskommt, wie lange es dauert –,
prüft darum wie bei Schritt 4 eine kleine **Hol-Seite** (Bauplan S6).

---

## So läuft es

- Die Hol-Seite (`public/standort-holen.html`, vorübergehend) kommt erst
  nach deinem Okay auf die Live-Adresse (Frage F6) und nach der Auswertung
  wieder weg. Am Gartenplaner selbst ändert sie nichts.
- Du öffnest sie in Safari, tippst **„Proben starten“** und danach
  **„Datei sichern“** und hängst die Datei im Chat an. Ein Durchgang
  dauert etwa **2 bis 4 Minuten** im WLAN, rund **85 Anfragen** mit
  zusammen etwa **3 MB** (geschätzt; das meiste ist das größte Höhenbild
  in P2 und die Gebäude der Innenstadt in P4). Bitte währenddessen auf der
  Seite bleiben; sie hält den Bildschirm wach (wie bei Schritt 4). Die
  Seite zeigt den Fortschritt und hält jedes Ergebnis sofort fest: Bricht
  der Durchgang ab, sichert „Datei sichern“ alles bis dahin.
- Ein zweiter Knopf **„Mit Mobilfunk wiederholen“** (WLAN aus) wiederholt
  nur P1, P4 und P7 (1) – etwa 1 MB (P17).
- Sie stellt **genau die Anfragen der App** (gebaut aus denselben
  Bausteinen, Bauplan S1–S5), speichert nichts, lädt nichts hoch und
  fragt nur bei `www.wms.nrw.de` und `www.wfs.nrw.de` an (bei der
  freiwilligen Probe P12 auch `www.wcs.nrw.de`).
- **Orte:** ein Wohnblock in Coesfeld (der Prüf-Ort aus den Tests von
  Schritt 2 und 4 – ohne Adressen und Namen), der Ortskern von
  Münster-Roxel (aus Schritt 4) und einige öffentliche Stellen (Platz,
  Park, Feldweg, Parkplatz, eine Mauer) – ihre Punkte legt der Bau der
  Hol-Seite fest. Nie dein Garten (außer P15, freiwillig).
- **Dein eigener Garten** ist freiwillig (P15) und kommt wie bei Schritt 4
  in eine getrennte Datei – nur Koordinaten, ohne Name, Adresse und
  Kennzeichen. Seine Daten bleiben in der Sitzung und kommen nie ins
  Projekt.
- Je Anfrage hält die Seite fest: Status, Art der Antwort
  (Content-Type), ob der Browser lesen durfte (CORS), Größe, Dauer und –
  bei Text – den vollständigen Text.
- **Gebaut** ist die Hol-Seite seit dem 25.12.2026, veröffentlicht nicht.
  Was anders ist als unten beschrieben – die Orte von P3 und P18, der
  Rahmen von P2 –, steht mit Grund im Bauplan, Abschnitt 9.7.
- **Was als beantwortet gilt:** nur, was der Dienst wirklich gesagt hat.
  Weist er kurz ab („zu viele Fragen“, „Wartungsarbeiten“, eine
  Fehlerseite), steht ein ✗ da, und „Nochmal versuchen“ fragt noch einmal –
  auch, wenn nur das feine Höhenbild fehlt und das grobe kam.
- **Ein Durchgang reicht:** Alles, was die Hol-Seite braucht, steht vorher
  fest (auch die Nachbarpunkte von P9). Nur die Testseite P19 kommt
  später, wenn der Sonnenplan gebaut ist.

**Reihenfolge:** zuerst P6 (darf der Browser die Bodenkarte überhaupt
lesen?), dann die Muss-Proben, dann der Rest.

| | Probe | Vorrang |
|---|---|---|
| P1 | Höhen mit 60 m Rand | Muss |
| P2 | größter Rahmen (500 m) | Soll |
| P3 | Flugdatum der Höhen: großer Rahmen und andere Landesteile | Muss |
| P4 | Gebäude mit 60 m Rand, Obergrenze 500 | Muss |
| P5 | Rechenzeit der Sonne am iPhone | Muss |
| P6 | Bodenkarte: Selbstauskunft und CORS | Muss (zuerst) |
| P7 | Bodenkarte: Auskunft an sechs öffentlichen Punkten | Muss |
| P8 | Bodenkarte in dicht bebauter Innenstadt | Soll |
| P9 | Bodenkarte: Nachbarpunkte in 75 m | Soll |
| P10 | Bodenkarte als Bild und Legende | Soll |
| P11 | Bodenkarte: Fehlerbild | Soll |
| P12 | Geländemodell für Hanglagen | Kann |
| P13 | Infrarot: immergrün oder kahl? | Kann |
| P14 | Fotos im eigenen Garten zu festen Uhrzeiten | Kann (freiwillig) |
| P15 | Boden im eigenen Garten und eigene Proben | Kann (freiwillig) |
| P16 | Kronenansatz eigener Bäume | Kann (freiwillig) |
| P17 | Dauer im Mobilfunk | Soll |
| P18 | Mauer und Zaun im Höhenmodell | Soll |
| P19 | Testseite: Sonnenplan flüssig am iPhone (nach S7) | Soll |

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

### P3 Flugdatum der Höhen (Muss)

- **Anfrage:** GetFeatureInfo auf `nw_ndom_info` (wie `standAdresse`) an
  den vier Ecken und der Mitte des 500-m-Rahmens aus P2 – und an je einem
  öffentlichen Ort in vier anderen Landesteilen außerhalb des
  Münsterlands (Rheinland, Bergisches Land, Sauerland, Ostwestfalen; die
  Punkte legt der Bau der Hol-Seite fest).
- **Festhalten:** je Ort Kachelname, „Aufnahmedatum bDOM“ und
  „Aufnahmedatum DGM“.
- **Wir lernen:** ob in einem Rahmen verschiedene Flugdaten
  zusammenkommen (dann nennt die Legende den ältesten Stand) – und vor
  allem, ob es Höhen **ohne Laub** gibt, etwa aus einem Frühjahrsflug (bDOM
  vor Mai oder nach Oktober). Bisher ist nur Juni 2024 gesehen, alles
  im Münsterland. Das Land fliegt im 2-Jahres-Takt abwechselnd im Frühjahr
  und im Sommer; ob das Höhenmodell auch aus Frühjahrsflügen fortgeführt
  wird, ist nirgends beschrieben (Bauplan, Risiko „Höhen ohne Laub“).

### P4 Gebäude mit 60 m Rand, Obergrenze 500 (Muss)

- **Anfrage:** WFS GetFeature `ave:GebaeudeBauwerk`, `COUNT=500`, genau
  wie `holeGebaeude` in `src/bestand.js` – Dienst
  `https://www.wfs.nrw.de/geobasis/wfs_nw_alkis_vereinfacht`. Kommen 500
  Einträge oder mehr, dazu dieselbe Anfrage mit 15 m Rand (so macht es die
  App, Bauplan G). Einmal die Selbstauskunft des WFS (GetCapabilities).
- **Orte:** der Coesfelder Block mit 60 m Rand; ein öffentlicher Platz in
  einer dicht bebauten Großstadt-Innenstadt mit 60 m Rand.
- **Festhalten:** Zahl der `wfs:member`, `numberReturned`,
  `numberMatched`, Zahl der gelesenen Teilflächen, Größe, Dauer; aus der
  Selbstauskunft, ob der Dienst Blättern kann (`ImplementsResultPaging`,
  `STARTINDEX`) und nach Abstand sortieren kann (`SORTBY`).
- **Wir lernen:** ob die Obergrenze von 500 in der Innenstadt erreicht
  wird, ob die Anfrage mit 15 m Rand dann reicht und wie groß die Antwort
  ist (gemessen in Schritt 4: etwa 1 KB je Gebäude).

### P5 Rechenzeit der Sonne am iPhone (Muss)

- **Ohne neue Anfrage:** Die Seite rechnet mit den Höhen aus P1 und den
  Gebäuden aus P4 die Sonne für Flurstück 13 des Coesfelder Blocks – 16
  Stichtage, 15-min-Takt, Verfahren wie in der App (Bauplan F) – einmal im
  Web Worker und einmal ohne; dazu ohne Netz die künstlichen Fälle „groß“
  (100.000 Ziele, 8 Stichtage) und „riesig“ (Rahmen 500 m, 8 Stichtage).
- **Festhalten:** Millisekunden je Stichtag und gesamt, ob der Worker
  startete, Safari-Fassung (aus der Kennung des Browsers), ob die Seite
  dabei hing.
- **Wir lernen:** den echten Faktor iPhone zu Node (geschätzt 1,3) und ob
  die Sollwerte im Bauplan (Abschnitt 4.4) halten.

### P18 Mauer und Zaun im Höhenmodell (Soll)

- **Anfrage:** wie P1, kleiner Rahmen (40 × 40 m) an zwei öffentlichen
  Orten mit bekannter Höhe: eine Mauer (etwa eine Friedhofs- oder
  Parkmauer) und eine Lärmschutzwand oder ein hoher Zaun.
- **Wir lernen:** wie hoch schmale Mauern und Wände im Höhenmodell
  erscheinen – ob sie fehlen, zu niedrig oder richtig sind. Davon hängt
  ab, ob Grünriss Zäune später mit einer angenommenen Höhe einrechnen
  muss (Bauplan G, Risiko „Zäune und Mauern fehlen“).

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
- **Wir lernen:** ob der Boden im Browser überhaupt geht (sonst Frage F4
  → nur die Anleitung), die Ebenennamen und Formate für `boden.js`, den
  gewünschten Wortlaut des Quellenvermerks.

### P7 Auskunft an sechs öffentlichen Punkten (Muss)

- **Anfrage:** GetFeatureInfo in EPSG:25832 (BBOX ± 50 m, 101 × 101
  Bildpunkte, I = J = 50, wie `infoAdresse` in `src/luftbild.js`).
  - **Punkt 1** ausführlich: je `INFO_FORMAT` `text/xml`,
    `application/vnd.ogc.gml`, `text/html`, `text/plain` (und
    `application/json`, falls P6 es nennt) einmal mit allen abfragbaren
    Ebenen; dazu je Auswertung (Bodenart, Wasser, Grundwasser, Staunässe,
    Versickerung, Feuchte, Grabbarkeit, Verdichtung, schutzwürdig) einmal
    einzeln im besten Format – zusammen etwa 15 Anfragen.
  - **Punkte 2–6:** je eine Anfrage, alle Ebenen, bestes Format.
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

### P9 Nachbarpunkte in 75 m (Soll)

- **Anfrage:** an jedem der sechs Punkte aus P7 zusätzlich vier
  Nachbarpunkte in 75 m Abstand (Norden, Osten, Süden, Westen) – genau
  wie die App (Bauplan T3); bestes Format, 24 Anfragen.
- **Wir lernen:** wie oft in 75 m ein anderer Boden liegt – also wie oft
  die Karte „In der Nähe liegt auch: …“ zeigen würde.

### P10 Bild und Legende (Soll)

- **Anfrage:** GetMap einer Ebene (Bodenart) für den Rahmen des
  Coesfelder Blocks mit 15 m Rand, dazu GetLegendGraphic.
- **Wir lernen:** ob über einem Grundstück wirklich nur eine Farbe liegt
  (dann bleibt es bei „keine Einfärbung im Plan“).

### P11 Fehlerbild (Soll)

- **Anfrage:** GetFeatureInfo an einem öffentlichen Punkt knapp außerhalb
  von NRW und auf einem großen Fluss.
- **Wir lernen:** ob der Dienst dann eine Fehlermeldung mit Status 200
  schickt oder eine leere Antwort – damit die App „nicht erreichbar“ und
  „keine Angabe“ richtig unterscheidet.

---

## Teil C – freiwillig, später und unterwegs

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

- **Anfrage:** das Infrarotbild aus Schritt 4 (Anfrage wie dort) an einem
  öffentlichen Ort mit bekannten Nadelbäumen (Park, Friedhof) im aktuellen
  Frühjahrsflug.
- **Wir lernen:** ob Kronen, die im Frühjahr grün sind (Infrarot), sich
  als immergrün erkennen lassen – für später (Nadelbäume, Festlegung I).

### P14 Fotos im eigenen Garten (Kann, freiwillig)

- An einem sonnigen Tag zwischen März und Oktober um 10, 13, 16 und
  19 Uhr je ein Foto von denselben Standorten; dazu kurz notieren, welche
  Beete und welcher Teil des Rasens in der Sonne liegen.
- **Wir lernen:** ob „Schatten um … Uhr“ (F5) zu deinem Garten passt
  (Ziel, Annahme: höchstens 15–30 min daneben). Die Fotos bleiben in der
  Sitzung.

### P15 Boden im eigenen Garten (Kann, freiwillig)

- Die Auskunft der Bodenkarte an der Mitte deines Gartens und den vier
  Nachbarpunkten (getrennte Datei, nur Koordinaten), dazu deine eigenen
  Proben: Fingerprobe (Sand, Lehm, Ton?), Sickertest (wie viele
  Zentimeter sinkt das Wasser in 15 Minuten?), Spatenprobe, steht nach
  Regen Wasser?
- **Wir lernen:** wie gut „Boden der Gegend“ zu einem echten Garten passt.

### P16 Kronenansatz eigener Bäume (Kann, freiwillig)

- Für ein bis drei Bäume geschätzt: Wie hoch ist der Baum, in welcher Höhe
  beginnen die untersten Äste?
- **Wir lernen:** ob die Annahme „Krone ab einem Viertel der Höhe“ passt
  (sie ändert an einem echten Garten 4–9 % der Stellen, Bauplan 8.4).

### P17 Dauer im Mobilfunk (Soll)

- P1, P4 und P7 (1) einmal mit Mobilfunk wiederholen (zweiter Knopf,
  etwa 1 MB). Vom Boden fragt die Seite dabei nur, was die App fragt
  (Mitte und vier Nachbarpunkte).
- **Wir lernen:** ob die Zeitgrenzen der App (Höhen 20 s, Gebäude 20 s,
  Boden 10 s) unterwegs reichen.

### P19 Testseite: Sonnenplan flüssig am iPhone (Soll, nach S7, vor S13)

- **Ohne Anfrage an Dienste:** eine Testseite wie
  `public/planansicht-test.html` (`public/sonnenplan-test.html`,
  vorübergehend) mit erfundenen Gärten im Thema Sonne: klein, groß, mit
  vielen kleinen Stufen-Inseln, je in „Skizze“ und „Sauber“.
- Du zoomst, verschiebst und tippst – wie bei der Testseite von Schritt 3.
- **Wir lernen:** ob das Blatt mit den Stufenflächen und Schraffuren am
  iPhone flüssig bleibt. In Schritt 3 fiel das Ruckeln erst an deinem
  iPhone auf, nicht in den Tests am Rechner.
