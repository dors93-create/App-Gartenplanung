# Bauplan Bewässerung – Gießen planen

Stand 25.12.2026 · Vorbereitung, noch kein Einbau · Grundlage: `CLAUDE.md`
und der Live-Stand (feb7390, Fahrplan-Schritte 1–3 live), der Einbau von
Schritt 4 (Zweige `arbeit-schritt4-einbau` und `-c9`, Format 6), der
Bauplan von Schritt 5 (`ist5/entwurf-schritt5/bauplan.md`, Festlegungen E,
T1, Y), die vier Recherchen in `werkstatt-bw/` (fachwissen, andere-planer,
einbau, darstellung) und eine eigene Rechenprobe (`rechenprobe.mjs`,
Ergebnis in Abschnitt 8). Für die Nutzerin: `entwurf.md` und `fragen.md`.
Alle Gärten in diesem Plan sind erfunden.

---

## 0 Kurz gesagt

- **Was:** Eine Ebene **„Bestand | Bewässerung“** im Editor – Wasserquelle
  setzen und Eimer-Test, **Gesamtvorschlag** (Zonen, Regner, Tropfrohr,
  Leitungen) aus dem Plan, Anpassen mit laufender Prüfung (Lücken,
  Übersprühen, Wasser je Zone) – und ein Thema **„Bewässerung“** in „Plan
  ansehen“: Leitungsplan im Skizzen-Stil, Zonen hervorheben, „Prüfen“
  (Wasserkarte), **Gießplan** und **Teileliste** ohne Marken.
- **Daten:** ein eigenes Feld **`garten.bewaesserung`** (nicht in
  `objekte`, Festlegung A), dazu `garten.standort.boden` (Fingerprobe oder
  bestätigte Bodenkarte) – **Format 7**.
- **Rechnen:** Bedarf = ET0 × Kc × Sonne × Mulch (Landschaftskoeffizient
  nach WUCOLS); Gabe = 50 % von nFK × Wurzeltiefe, gedeckelt; Rhythmus
  1 × / 2 × je Woche, alle 2 Tage, täglich; Laufzeit = Gabe ÷ Regenrate ×
  DU-Zuschlag, in Durchgängen, wenn der Boden langsamer schluckt; Abdeckung
  auf einem 0,25-m-UTM-Raster mit Dreiecksprofil; Zonen nach dem nutzbaren
  Wasser (80 % des Eimer-Tests); Vorschlag „Ecken, Kanten, innen, Lücken
  füllen“; Leitungen rechtwinklig um Hindernisse; Teileliste nach Art und
  Größe.
- **Rechenzeit (gemessen, Node):** Abdeckung im üblichen Garten 2–5 ms,
  im 100-m-Garten etwa 16 ms; Regner ziehen 0,5 ms je Schritt; die ganze
  Rechenprobe (fünf Gärten, alles) 0,2 s. Nur Leitungswege um Hindernisse
  im 100-m-Garten brauchen etwa 0,3 s (Häppchen oder Worker).
- **Jetzt:** nur neue Dateien **W1–W8** (Rechnen, Texte, Tests), ohne jede
  Anfrage an Dienste und ohne Änderung an bestehenden Dateien (außer
  `package.json`). Freiwillig **W8T**, eine Testseite mit einem erfundenen
  Garten fürs iPhone. **Später:** Einbau **W9–W13**, erst nach Schritt 4
  live, Schritt 5 (S7–S10) und der Überarbeitung der Handy-Bedienung
  (Lücke 4). **Danach:** W14–W16.
- Alle einstellbaren Werte stehen in `STANDARD` der jeweiligen Datei, jeder
  mit Grund im Kommentar; was nicht belegt ist, heißt dort „Annahme“.

---

## 1 Entscheidungen

### 1.1 Fragen an die Nutzerin (offen – `fragen.md`)

| | Frage | Empfehlung | Folge im Bau (Empfehlung) | Folge der anderen Antworten |
|---|---|---|---|---|
| F1 | Wo planen? | Ebene im Editor, Ergebnis in „Plan ansehen“ | W10 (Ebene: `bewaesserungsebene.js`, `bewaesserungskarte.js`), W11 (Thema) | b: Bearbeiten in der Planansicht (Griffe, Verlauf, Speichern dort neu – eigener Entwurf, großer Bau); c: eigene Seite mit eigener Karte (doppelt zum Editor) |
| F2 | Welche Anlage? | fest verlegt + Tropfrohr; Schlauch später | `anlage: "fest"`; Typen ohne Viereckregner in der Reihe; Teileliste mit Ventilen, Steuergerät, PE-Rohr | b/c: `anlage: "schlauch"` – Zone = Stellung eines mobilen Regners, keine Leitungen/Ventile, Teileliste: Schlauch, Verteiler, Bewässerungscomputer; Gießplan mit „Regner umstellen“; Texte und Tests doppelt |
| F3 | Wer setzt die Regner? | Gesamtvorschlag, dann anpassen | W8 `regnervorschlag.js` gehört in „Jetzt“; ein Verlaufsschritt; Vorschlag erst im Arbeitsspeicher (T4) | b: W8 entfällt vorerst (nur `sektorAmRand` beim Setzen); c: Prüf-Karte je Regner (`pruefung.js`-Muster) – nicht empfohlen (andere-planer: zu mühsam) |
| F4 | Darstellung? | A Leitungsplan + Zonen-Menü + „Prüfen“ (C) | W11: `planblatt.js` Zeichen, Muster, Hervorheben, Wasserkarte; Zonen-Knopf „Alle Zonen ▾“ | b: Zonen-Menü ohne „Alle“; c: Zonenfarben – fällt in Z12 ab vier Farben durch (Teil „darstellung“), nicht empfohlen |
| F5 | Wetter? | feste Werte, normal und Hitze | `STANDARD.et0`, Umschalter im Gießplan | b: eigener Entwurf (Dienst, Datenschutz, Lizenz Open-Meteo CC BY 4.0 nur nicht-kommerziell, Bright Sky/DWD); c: W3-Gießplan entfällt (Bedarf bleibt für die Zonen) |
| F6 | Für welchen Stand? | der Plan, wie er ist; später „geplant“ | `bezug: "plan"`; mit der Gartenplanung `bezug: "geplant"` | b: Einbau erst nach der Gartenplanung (Varianten); W1–W8 bleiben gleich |

### 1.2 Offene technische Entscheidungen (mit Empfehlung)

- **T1 – Name des Themas:** (a) überall **„Bewässerung“** – im Editor-
  Umschalter und im Themen-Menü der Planansicht (**Empfehlung**: Schritt 5
  macht die Themenwahl zu einem Knopf mit Menü, Festlegung Y – Platz ist
  da; „Wasser“ heißt in der Flächenbilanz die Gruppe des Pools, `typen.js`
  GRUPPEN); (b) „Wasser“ (kurz, wie im Teil „darstellung“ gezeichnet).
- **T2 – Sonne je Zone:** (a) **an der Zone gespeichert** (`sonne`,
  `sonneQuelle`): vorbelegt aus dem Sonnenplan, wenn er in dieser Sitzung
  gerechnet ist (Schritt 5 `objektSonne` über die Zielzellen der Zone,
  Stufe der Mehrheit, bei weniger als 70 % die sonnigere), sonst
  „sonnig“ mit Hinweis und Knopf „Sonne aus dem Sonnenplan“ (**Empfehlung**:
  Gießplan stabil, ohne Netz, in der Planansicht sofort da; die Nutzerin
  kann umstellen); (b) bei jedem Öffnen neu rechnen (Netz, langsam, Ergebnis
  schwankt mit dem Stand der Höhen).
- **T3 – Boden:** (a) **`garten.standort.boden`** – Fingerprobe der
  Nutzerin oder die Bodenkarte aus Schritt 5, sobald sie sie bestätigt
  („Stimmt so“) (**Empfehlung**); bis dahin die Karte der Sitzung, ohne
  beides „Lehm“ mit Hinweis; (b) nur die Karte je Sitzung (ohne Netz kein
  Gießplan).
- **T4 – Vorschlag speichern?** (a) **Nein** – bis „Übernehmen“ nur im
  Arbeitsspeicher; nach dem Neuladen ein Tipp, und er ist wieder da (er ist
  aus dem Plan neu rechenbar) (**Empfehlung**); (b) speichern wie die
  Vorschläge von Schritt 2 (Format, Prüfung, Grenzen – viel Aufwand für
  wenig).
- **T5 – Bezug der Wasserkarte:** (a) Verhältnis zum **Median** der
  Zielzellen je Rasen, Flecken unter 1 m² geglättet (**Empfehlung**:
  eine einzelne zu große Düse verschiebt den Median kaum; ohne Glätten
  zeigte die Skizze Krümel, Rechenprobe); (b) Verhältnis zum Mittel.
- **T6 – Leitungen:** (a) **automatisch je Zone** (`auto: true`), neu
  gerechnet beim Loslassen und nach jeder Änderung an den Teilen der Zone;
  ändert die Nutzerin eine Leitung, bleibt die ganze Zone von Hand
  (**Empfehlung**: wie der Rest-Rasen – rechnet mit, bis man ihn anfasst);
  (b) nur von Hand.
- **T7 – Gießfenster:** (a) 4 bis 8 Uhr, in der Bewässerungs-Karte
  änderbar (**Empfehlung**; UBA: früh morgens); (b) fest.
- **T8 – Wurfweite kürzen:** (a) der Vorschlag kürzt je Regner, damit er
  höchstens 0,5 m über die Zielfläche hinaus wirft – um höchstens 25 %
  (**Empfehlung**; Rechenprobe: im Beispiel 6 von 12 Regnern auf 6,3 m,
  Übersprühen 0,1 % statt 1,0 %); (b) nie kürzen.
- **T9 – Formatnummer:** (a) ein **gemeinsames Format 7** für
  `bewaesserung` und `standort.boden`, wenn die eigene Bodenprobe mit der
  Bewässerung kommt (Schritt 5, F4 a) (**Empfehlung**); (b) 7 und 8, wenn
  Schritt 5 die eigene Probe vorher bringt (F4 b) – dann vergibt, wer
  zuerst live geht, die 7.

### 1.3 Festlegungen dieses Plans (mit Grund)

- **A – Eigenes Feld `bewaesserung`, nicht in `objekte`.** Der Code
  erzwingt es (Recherche „Einbau“, nachgelesen im Live-Stand):

  | Stelle | was dort passiert | Folge, wenn Teile in `objekte` lägen |
  |---|---|---|
  | `bilanz.js` `zaehleBaeume` | jeder Kreis ist ein Baum | ein Regner zählte als Baum |
  | `bilanz.js` `freieFlaeche`, `berechneBilanz` | jede Fläche wird abgezogen; unbekannter Typ = „befestigt“ (`typen.js` `gruppeVon`) | eine Zonen- oder Regnerfläche schnitte den Rest-Rasen aus |
  | `bilanz.js` `linienLaengen` | jede Linie wird gezählt | Tropfrohr stünde neben Hecke und Zaun in der Bilanz |
  | `vorschlaege.js` (Kreise als Bäume, „schon im Plan“) | | Regner unterdrückten Baum-Vorschläge |
  | `plandaten.js` `planAusGarten` | alle Objekte aufs Blatt | Regner als Kronen gezeichnet |
  | `gaerten.js` `bereinigeForm` | `art: "punkt"` wird ein Kreis mit 3 m (`BAUM_RADIUS_ALT`) | ein Hahn als Punkt wäre nach dem Neuladen ein Baum |
  | `gaerten.js` `bereinigeGarten` | nur bekannte Felder; höhere Version wird abgelehnt | neues Feld braucht neue Version (Muster Format 5 und 6) |
  | `editor.js` `planAlsText` (Z. 1036) | Verlaufsstand = `JSON.stringify({ objekte, vorschlaege })` | das neue Feld muss hinein |

  Mit dem eigenen Feld bleiben `bilanz.js`, `typen.js`, `vorschlaege.js`
  und (Schritt 4) `flaechenvorschlaege.js` unverändert.
- **B – Bezug über die Lage.** Kein Teil trägt die Kennung eines Rasens
  oder Beets. Was ein Teil gießt, rechnet Grünriss jedes Mal aus dem
  aktuellen Plan (Zielmasken, W2). Grund: Der Rest-Rasen ändert sich mit
  jedem Strich, „Rasen in Stücken“ (Schritt 4, F6) und übernommene
  Vorschläge bekommen neue Kennungen. Verschiebt die Nutzerin ein Beet,
  meldet W2 „Tropfrohr liegt nicht mehr im Beet“.
- **C – Sektor als Richtung und Winkel.** `richtung` = Mitte des Sektors
  in Grad ab **geografisch Nord im Uhrzeigersinn** (0 = Nord, 90 = Ost),
  `winkel` = Öffnung (1–360). Symmetrisch, leicht am Rand auszurichten; die
  Schenkel liegen bei `richtung ± winkel/2`. Auf der Karte zeichnet
  `teilForm` über `meterNetz` (geografisch Nord, `formen.js`). Im UTM-Raster
  (W2) kommt die Nordabweichung dazu – dieselbe Rechnung und dasselbe
  Vorzeichen wie Schritt 5, Festlegung E (Aachen 2,26°, Höxter −0,30°).
- **D – Zonen als Eigenschaft der Teile.** Jedes Regner- und
  Tropfrohr-Teil trägt `zone`; eine kleine Liste hält je Zone Name,
  Quelle, **Bedarf** (rasen, durstig, mittel, genügsam), Sonne, Mulch,
  Sommerruhe. Zonen werden nicht als Fläche gezeichnet; ihre Fläche ergibt
  sich aus den Teilen. Grund: Hydrozonen nach Bedarf und Lage (EPA
  WaterSense, SWFWMD, UC); der Bedarf sitzt an der Zone, `objekte` bleibt
  unberührt (ein Beet bekommt keinen Untertyp).
- **E – Durchfluss offen und nachvollziehbar.**
  - Nutzbar = 0,8 × gemessener Durchfluss (Hunter-Planungsleitfaden: 20 %
    für Druckverluste) – **angezeigt**, nie still abgezogen (andere-planer:
    DVS senkte einen Durchfluss still, der Nutzer war verwirrt).
  - Regner mit **angeglichenen Düsen**: Q(voll) = PR(Typ) × R², Q = Q(voll)
    × Winkel/360 (Kopf an Kopf im Quadrat, Rain Bird: PR = Q ÷ Abstand²).
    Eine eigene Düsenangabe (`durchflussLh`) geht vor.
  - Tropfrohr: Q = Länge ÷ Tropferabstand × l/h je Tropfer.
- **F – Verteilprofil „Dreieck“ (Annahme).** p(d) = p0 · (1 − d/R) im
  Sektor, p0 so, dass das Integral Q ergibt (p0 = 3Q ÷ (Winkel/360 · πR²)).
  Rechteck-Regner gleichmäßig (Q ÷ Fläche). Gegenprobe (Rechenprobe,
  Recherche „Einbau“): Kopf an Kopf 0 % trocken, Wurfweite 0,7 × Abstand
  rund 10 % „kaum“; die Gleichmäßigkeit liegt mit 0,93–0,96 über echten
  Anlagen – darum **keine DU-Zahl** zeigen, nur Lücken, Übersprühen und
  die Stufen der Wasserkarte.
- **G – Raster 0,25 m** auf festem UTM-Gitter (Zellen wie in `hoehen.js`:
  Index `y · spalten + x`, Zeile 0 im Norden); bis 1 Mio. Zellen, darüber
  0,5 m. Vier Zellen je Sonnenzelle aus Schritt 5 (0,5 m, gleiches Gitter).
- **H – Ziele aus dem Plan:** je Zelle das **oberste** Objekt nach `rang`
  (wie die Flächenbilanz: „wo sich Flächen überlappen, zählt die obere“).
  Ziel „rasen“ (auch Rest-Rasen, Rasen in Stücken), „beet“, „hecke“ (Länge
  × `breite`, sonst 0,8 m). Nicht-Ziele: befestigt, bebaut, Pool, außerhalb
  der Flurstücke („Nachbar“). Baumkronen ändern das Ziel nicht (der Rasen
  liegt darunter). **Offene Vorschläge zählen nicht** (wie überall).
- **I – Gießplan je Trockenwoche.** ET0 normal 3,5, Hitze 5,5 mm am Tag
  (Annahme, Abschnitt 2.3); ohne Regen. Grund: Im NRW-Mittel ist der
  Sommer fast ausgeglichen (Klimaatlas NRW, klimatische Wasserbilanz
  1991–2020: −27 mm), gegossen wird in Trockenphasen.
- **J – Rhythmen 7 / 3,5 / 2 / 1 Tage** (1 × je Woche, 2 × je Woche, alle
  2 Tage, täglich): der längste Abstand, den der Bodenspeicher trägt.
  Grund: so programmieren Steuergeräte, so liest es ein Mensch.
- **K – Prüfen über die Abdeckung, nicht über Abstände.** Kopf an Kopf ist
  der Ausgangspunkt des Vorschlags; nach dem Kürzen (T8) gilt die
  Abstandsregel nicht mehr streng (ein gekürzter Vollkreis reicht nicht bis
  zum Nachbarn, der Rasen bekommt trotzdem überall Wasser). Das Urteil
  „Lücke“ kommt darum aus dem Raster (W2); beim Ziehen stehen die Abstände
  zu den Nachbarn nur als Maß-Etiketten da.
- **L – Griffe am Regner** (Recherche „Einbau“ 5, nachgeschärft):
  - die **Pille** am Kopf verschiebt; ausgewählt wird über den Kopf (bis
    22 px Fang am Finger, Annahme), nicht über die Wurffläche – Kopf an
    Kopf liegt jede Stelle in drei bis vier Sektoren;
  - der **Bogengriff** (Wurfweite und Richtung) sitzt auf dem Bogen **20°
    neben der Mitte**, die **Schenkelgriffe** (Winkel) bei **60 %** der
    Wurfweite – Kopf an Kopf lägen Bogenmitte und Schenkelenden genau auf
    den Nachbar-Regnern;
  - Schnellknöpfe **¼ ½ ¾ ○** in der Zeile „Typ / Zone“ – am iPhone SE oft
    der bequemste Weg;
  - ein Griff folgt dem Finger erst ab etwa 8 Bildpunkten, der Maus ab 3
    (wie die Griffe der Objekte).
- **M – Die Ebene ersetzt, statt anzuhängen.** Die Typenreihe zeigt die
  BW-Typen, die Zeile „Typ / Name“ wird „Typ / Zone“, die Flächenbilanz
  weicht der Bewässerungs-Karte. Grund: Inventar Lücke 4 – Leiste und
  runde Knöpfe nehmen am Handy hochkant schon 40–58 % der Bildhöhe ein.
  `platzFuerLeiste` misst mit `LAENGSTE_TEXTE` aus W7.
- **N – Alle Texte in `bewaesserungstexte.js`** samt `LAENGSTE_TEXTE`
  (wie `vorschlaege.js`, `standorttexte.js`).
- **O – Datenfarben** (Teil „darstellung“, geprüft wie Z12 und mit dem
  Prüfer des dataviz-Skills): Tinte `#1b64be` (Kontrast 5,7 : 1 auf
  Papier), Rand der Wurfkreise `#338ced` (3,5 : 1), Schraffur `#6aabf1`
  (2,4 : 1 – nur Schraffur, der Rand trägt die Form). Wasserkarte fünf
  Stufen: kaum `#b4521a` (45°, dicht), zu wenig `#e8975a` (45°, weit),
  passt ohne Farbe, mehr `#6aabf1` (135°, weit), viel zu viel `#1b64be`
  (135°, dicht); kleinster Abstand ΔE00 18,9 in allen vier Sichten.
  **Zonen über Nummern und Hervorheben, nie über Farbe** (ab vier Farben
  fällt die Prüfung durch). Im Thema Objekte nur als Umriss (die Blautöne
  ähneln dem Pool, ΔE00 3,1 zwischen Wurfrand und Pool dunkel). Text trägt
  nie eine Datenfarbe. Nur gemeinsam und geprüft ändern.
- **P – Herstellerneutral:** Typen mit Bereichen, keine Marken, keine
  Preise, kein Katalog, kein Bestellweg. Marken höchstens als Beispiel in
  Kommentaren von `STANDARD`.
- **Q – Recht vorsichtig:** Hinweise zu Trinkwasser (DIN EN 1717,
  Rückflusssicherung; „Installateur oder Wasserversorger fragen“),
  Regenwasser („keine Verbindung zum Trinkwasser, Zapfstellen
  kennzeichnen“) und Dürre-Verfügungen nur als Satz mit Verweis. Vor der
  Veröffentlichung mit einem Fachmann abstimmen (die Quellen sind uneinig,
  Recherche „fachwissen“ 8).
- **R – Nichts still:** keine stillen Korrekturen, kein stilles Weglassen
  (andere-planer: GARDENA schloss Regner über „nicht beregnen“-Flächen
  still nicht an). Ein Regner, der aufs Haus spritzt, bleibt und bekommt
  einen Hinweis.
- **S – Nachladen:** Die Bausteine kommen erst beim ersten Umschalten auf
  die Ebene bzw. das Thema (`import()`), wie Schritt 5, Festlegung V.
- **U – Verlauf:** `planAlsText` umfasst `bewaesserung` (und das Feld aus
  Schritt 4); Vorschlag übernehmen = ein Schritt; ein Zug an einem Griff =
  ein Schritt (`fasseZusammenSeit`); „Rückgängig“ wechselt in die Ebene,
  in der die Änderung war.
- **V – Gespeichert wird wie heute** über `fuehreNach` (nach jeder
  Änderung, beim Loslassen). Der Vorschlag selbst nicht (T4).
- **W – Muster statt rough.js-Füllung** für Schraffuren und Tropfpunkte im
  Blatt (Teil „darstellung“: Skizze A hatte 237 KB Pfade; `planblatt.js`
  kennt `schraffurMusterAb`). Keine SVG-Filter (Lehre aus D7).

---

## 2 Datenmodell und Speicherformat (Format 7)

### 2.1 Das Feld `bewaesserung`

```
bewaesserung: {
  bezug: "plan",                     // später "geplant" (Gartenplanung, F6)
  anlage: "fest",                    // F2; "schlauch" erst mit F2 b/c
  giessen?: { fensterVon: 4, fensterBis: 8 },          // T7, Stunden
  quellen: [{
    id, art: "hahn" | "zisterne" | "brunnen",
    ort: [lng, lat], name?,
    durchflussLMin?,                 // gemessen oder angegeben, 1–500
    gemessen?: "eimer" | "angabe",   // fehlt: geschätzt (STANDARD.ohneMessungLMin)
    eimer?: { liter, sekunden },     // nur zum Wieder-Anzeigen
    druckBar?,                       // 0,5–10
    volumenL?,                       // Zisterne, Regentonne: 50–100.000
    am?                              // Datum der Messung "2027-06-12"
  }],
  zonen: [{
    id, nr,                          // nr = Reihenfolge und Anzeige (1 …)
    name?, quelle,                   // Kennung einer Quelle
    bedarf: "rasen" | "durstig" | "mittel" | "genuegsam",
    sonne: "sonnig" | "halbschattig" | "schattig",
    sonneQuelle?: "gerechnet" | "selbst",   // fehlt: Vorgabe
    mulch?: true, sommerruhe?: true,
    laufzeitMin?                     // eigene Laufzeit, überschreibt die Rechnung
  }],
  teile: [
    { id, art: "regner", typ: "spruehregner" | "rotorduese" | "getrieberegner",
      zone, ort, wurfweite, richtung, winkel,
      regenrateMmH?, durchflussLh?, auto? },        // Sektor (Festlegung C)
    { id, art: "regner", typ: "streifenduese" | "viereckregner",
      zone, ort, rechteck: { laenge, breite, drehung, anker: "mitte" | "ende" | "seite" },
      durchflussLh?, auto? },
    { id, art: "tropfrohr", zone, coords, tropferAbstand, tropferLh, auto? },
    { id, art: "leitung", zone /* null = Hauptleitung */, coords, durchmesserMm, auto },
    { id, art: "ventilkasten", ort },
    { id, art: "steuergeraet", ort }
  ]
}
standort: { boden: { art: "sand" | "lehmsand" | "schluff" | "lehm" | "ton" | "moor",
                     quelle: "fingerprobe" | "karte", am } }
```

- `ort` und `coords` in [Länge, Breite] wie die Objekte; Längen in Metern,
  Winkel in Grad.
- `auto: true` heißt „vom Vorschlag, unverändert“ (Leitungen: T6). Wird ein
  Teil angefasst, fällt `auto` weg.
- `art` „moor“ kommt aus der Bodenkarte (Schritt 5 `einordnen`); gerechnet
  wird wie Lehm (Annahme, mit Hinweis).

### 2.2 Grenzen beim Lesen (`bereinigeBewaesserung`, W1)

| Wert | Grenze | Grund |
|---|---|---|
| Teile / Zonen / Quellen | 500 / 24 / 4 | ein 100-m-Garten hat rund 200 Regner (Rechenprobe der Recherche „Einbau“); Steuergeräte 4–24 Stationen |
| Punkte je Linie | 1.000 | wie die Objekte |
| Wurfweite | 0,5–30 m | über den größten Getrieberegner hinaus |
| Winkel | 1–360° | |
| Durchfluss eines Teils | bis 10.000 l/h | |
| Tropferabstand / l/h je Tropfer | 0,1–1 m / 0,5–25 l/h | |
| Rechteck | Seiten 0,5–30 m | |
| Namen | 40 Zeichen | wie `OBJEKTNAME_MAX` |

- Unlesbare **Teile** und **Zonen** werden gemeldet wie verworfene Objekte
  (`verworfen`), denn sie sind von Hand gemacht; ein Teil mit unbekannter
  Zone verliert nur die Zone (Hinweis „ohne Zone“).
- Unbekannte Felder fallen weg; eine Zone ohne Teile bleibt (sie kann
  gerade leer sein).

### 2.3 Was sonst mitkommt

- **Version 7** (T9), wenn Format 6 (Schritt 4) dann veröffentlicht ist –
  Muster von Schritt 4, Festlegung E: Eine Fassung mit Format 6 ließe das
  Feld beim Speichern still fallen; einen Garten mit 7 lehnt sie beim
  Öffnen ab.
- Die Datei von „Als Datei sichern“ hat dieselbe Form; die Hol-Seite liest
  jede Version unter 1000.
- `setzeFlurstuecke` (andere Flurstücke) lässt `bewaesserung` stehen; was
  danach außerhalb liegt, bekommt einen Hinweis.
- Größe: üblicher Plan rund 10 KB (Annahme: 15 Regner, 5 Tropfrohre, 8
  Leitungen); 50 Verlaufsschritte rund 0,5 MB im Arbeitsspeicher.
- In der Liste „Meine Gärten“ ändert sich nichts.

---

## 3 Bausteine und Schnittstellen (nur Rechnen)

### 3.0 Gemeinsames

- Alles in W1–W8 ist reines Rechnen ohne Karte und Oberfläche,
  Einheitstests in Node ohne Netz. Code und Kommentare deutsch,
  ausführlich; Einfachheit vor Cleverness; Typed Arrays, wo Raster sind
  (Worker-tauglich).
- **UTM** = EPSG:25832, Punkte `[ost, nord]`, über `nachUtm`/`nachLngLat`
  aus `messen.js`. **Winkel** in Grad ab geografisch Nord im Uhrzeigersinn
  (Festlegung C); im Raster mit Nordabweichung.
- **Wiederverwendet:** `meterNetz`, `drehe`, `rechteckAus`, `istRechteck`,
  `hauptrichtungen` (`formen.js`); `nachUtm`, `nachLngLat`, `meterJeGrad`,
  `kreisRing`, `linienLaenge`, `objektFlaeche` (`messen.js`);
  `fasseZusammenSeit` (`verlauf.js`); `TYPEN`, `rangVon` (`typen.js`);
  später `fuelleRinge`, `flaechenFormen`, `vereinfache` (`umriss.js`,
  Schritt 4).
- Bestehende Dateien bleiben in W1–W8 unverändert – Ausnahme
  `package.json` (neue Tests in `npm test`, hinten angehängt).
- **Fehler** mit Grund: `BewaesserungsFehler` mit `"kein-grundstueck"`,
  `"keine-ziele"`, `"zu-gross"` (über 1 Mio. Zellen auch bei 0,5 m).

### 3.1 W1 – `src/bewaesserung.js`: Typen, Modell, Formen

`BW_TYPEN` (alle Werte „typisch“, keine Produkte; Beispiele nur im
Kommentar):

| Typ | Name | Form | Wurfweite (Vorschlag bis) | Winkel | Regenrate | DU | Druck | Quelle |
|---|---|---|---|---|---|---|---|---|
| `spruehregner` | Sprühregner | Sektor | 1,5–5 m (4,5) | 40–360° | 40 mm/h (25–50) | 0,55 | ab 2 bar | aqua-naturale, Rain Bird, Hunter |
| `rotorduese` | Rotordüse | Sektor | 2,5–10,7 m (7,5) | 45–360° | 10 mm/h | 0,70 | 2,8 bar | Hunter MP Rotator (Datenblatt) |
| `getrieberegner` | Getrieberegner | Sektor | 5–15 m (10) | 40–360° | 13 mm/h (10–20, Annahme) | 0,70 | 1,7–4,5 bar | Gardena T 200 (Händler), Hunter PGJ |
| `streifenduese` | Streifendüse | Rechteck | 1,2 × 4,6 m (Ende), 1,2 × 9,2 m (Seite, Mitte) | – | 40 mm/h (Annahme, Sprühdüsen-Klasse) | 0,55 | 2 bar | Rain Bird 15EST/SST/CST |
| `viereckregner` | Viereckregner | Rechteck | 3 × 3 bis 18 × 16 m | – | 22 mm/h (Kärcher: 64 m² bei 24 l/min) | 0,60 (Annahme) | 2–4 bar | nur F2 b/c |
| `tropfrohr` | Tropfrohr | Linie | – | – | 1,6 l/h je Tropfer, alle 0,33 m (4,85 l/h je m) | 0,85 (Annahme) | 0,5–4 bar | DVS, Händlerangaben |

Weitere Werte in `STANDARD`: `tropfStrangHoechstensM` 80 (Annahme;
Produktbeispiel 110 m bei 4 bar), `druckAnnahmeBar` 3,
`fangKopfPx` 22, `schenkelAnteil` 0,6, `bogenGriffVersatzGrad` 20,
`winkelRaster` 5.

Funktionen:

- `neuesTeil(art, { typ, ort, zone, … }, s)` → Teil mit Standardwerten
  und neuer Kennung.
- `bereinigeBewaesserung(roh)` → `{ bewaesserung, verworfen }` (2.2;
  aufgerufen von `gaerten.js` in W9). `bereinigeStandort(roh)` →
  `{ standort }`.
- `teilForm(teil)` → Ring bzw. Linie in [Länge, Breite] (Sektor mit einem
  Punkt je 5°, Rechteck über `rechteckAus`/`drehe`) – für Karte und Blatt.
- `regnerDurchflussLh(teil, s)` (Festlegung E), `tropfDurchflussLh(teil)`,
  `regenrateMmH(teil, s)`.
- `sektorAmRand(ortUtm, zielRingeUtm, s)` → `{ richtung, winkel }`: an
  einer Ecke der Innenwinkel (L-Innenecke 270°), an einer Kante 180°, innen
  360° – gerundet auf 5°; Fang wie die erste Ecke (12 px am Finger, in
  Metern übergeben).
- `etikettText(teil, s)` → „Rotordüse · 7,5 m · 90°“, „Tropfrohr · 59 m“.
- `griffPunkte(teil, s)` → `{ kopf, bogen, schenkel: [a, b] }` (Festlegung L).

### 3.2 W2 – `src/abdeckung.js`: Raster, Niederschlag, Kennzahlen

| `STANDARD` | Wert | Grund |
|---|---|---|
| `zelleM` / `zelleGrobM` | 0,25 / 0,5 | Festlegung G |
| `maxZellen` | 1.000.000 | Speicher unter 10 MB, Rechenzeit (Abschnitt 8) |
| `stufen` | `[0.5, 0.8, 1.25, 1.6]` | Grenzen kaum / zu wenig / passt / mehr / viel zu viel (Teil „darstellung“) |
| `bezug` | `"median"` | T5 |
| `glaettenM2` | 1 | wie Schritt 5, Festlegung L |
| `lueckeHinweisM2` | 1 | kleinere „kaum“-Flecken kein Hinweis (Annahme) |
| `uebersprueheHinweisM2` | `{ bebaut: 0.5, nachbar: 0.5, pool: 0.5, befestigt: 2 }` | Wände und Nachbar zuerst (Annahme) |
| `nassAbMmH` | 0,5 | darunter zählt eine Zelle nicht als „nass“ (Annahme) |
| `tropfSeitlichM` | 0,3 | so weit feuchtet ein Tropfrohr seitlich (Annahme; Lehm mehr, Sand weniger) |
| `heckeBreiteM` | 0,8 | Hecke ohne `breite` |

Funktionen:

- `zielRaster(garten, { zelleM }, s)` → `{ spalten, zeilen, west, nord,
  zelleM, ziel: Uint8Array (0 frei, 1 rasen, 2 beet, 3 hecke, 4 befestigt,
  5 bebaut, 6 pool, 7 nachbar), drehung }` – oberstes Objekt nach Rang
  (Festlegung H); Füllen mit einer eigenen Scanline-Füllung (gerade–
  ungerade), bis `umriss.js` live ist, danach `fuelleRinge`.
- `niederschlag(raster, regner, s)` → `Float32Array` mm/h je Zelle
  (Festlegung F, Sektor mit Nordabweichung).
- `zieheRegner(raster, feld, alt, neu, s)` – nur der Kasten der beiden
  Lagen neu (gemessen 0,46 ms je Schritt im 100-m-Garten; Abweichung zu
  ganz neu 2e-5 mm/h – beim Loslassen ganz neu).
- `kennzahlen(raster, feld, zonen, s)` → je Zone und Ziel `{ zielM2,
  erreichtAnteil, stufenM2: { kaum, wenig, passt, mehr, viel }, mittelMmH,
  medianMmH, uebersprueht: { befestigt, bebaut, pool, nachbar, beet } }` –
  über ein Histogramm (1,1 ms statt 44 ms mit Sortieren im 100-m-Garten).
- `tropfAbdeckung(raster, tropfrohre, s)` → je Beet und Hecke der Anteil
  der Zellen bis `tropfSeitlichM` neben einem Rohr; „Tropfrohr liegt nicht
  mehr im Beet“ unter 50 % (Annahme).
- `hinweisMasken(raster, feld, s)` → Masken „kaum“, „nass daneben“ – die
  Umrisse dazu erst in W9/W10 mit `flaechenFormen` und `vereinfache`.

### 3.3 W3 – `src/wasserbedarf.js`: Bedarf, Gabe, Rhythmus, Laufzeit

| `STANDARD` | Wert | Grund |
|---|---|---|
| `et0` | `{ normal: 3.5, hitze: 5.5 }` mm/Tag | **Annahme** für NRW-Trockenwochen; DWD-Klassen ≤ 2 gering, 2–4 mittel, > 4 hoch, Strahlungstage 7–8; Beregnungs-Faustwert 4 mm/Tag. Später aus DWD-Rastern (opendata.dwd.de, CC BY 4.0 – Netzfreigabe nötig, wie in Schritt 5 offen) |
| `kc` | rasen 0,8 · durstig 1,0 · mittel 0,5 · genügsam 0,25 | UC ANR kühle Gräser 0,80; Gemüse 0,8–1,1 (Annahme, FAO-Basis – Geisenheim rechnet auf Penman-Basis, nicht mischen); WUCOLS mittel 0,4–0,6, niedrig 0,1–0,3. Hecke = „mittel“ |
| `sonne` | sonnig 1,0 · halbschattig 0,8 · schattig 0,6 | **Annahme** nach dem Mikroklima-Faktor von WUCOLS (Spanne 0,5–0,9 für Schatten); Stufen wie Schritt 5 (≥ 6 h, 3–6 h, < 3 h) |
| `mulch` | 0,85 | **Annahme**: Mulch senkt die Bodenverdunstung um 41–67 %, auf den Bedarf eines bepflanzten Beets 10–20 % |
| `nfkMmJeDm` | sand 10 · lehmsand 17 · schluff 24 · lehm 20 · ton 15 · moor wie lehm | HLNUG: Sand 5–12, lehmiger Sand 14–20, Lehm/Schluff 18–26, Ton 12–18; LWG: Sand 5, Lehm 22, Ton 13. Sand am oberen Rand (Gartenboden mit Humus, Annahme) |
| `versickerungMmH` | sand 25 · lehmsand 15 · schluff 8 · lehm 7 · ton 3 | **Annahme** aus Cornell (Zoll/h umgerechnet); LWG: Gartenboden höchstens 8–10 l/m² je Stunde |
| `wurzelDm` | rasen 2 · durstig 2 · mittel 3 · genügsam 3 · hecke 5 | **Annahme** (Rasen 1–2, Gemüse flach 2–3, Stauden 2–4, Hecke 4–6 dm) |
| `gabeAnteil` | 0,5 | 30–50 % des Speichers im Wurzelraum (Geisenheim: bei 60 % nFK auf 90 %); oberes Ende, weil „selten, aber durchdringend“ |
| `gabeHoechstensMm` | rasen 20 · beet 25 · hecke 30 | LWG je Gabe: Rasen 15–20, Gemüse 20–25 l/m²; Hecke 20–30 l je m |
| `rhythmenTage` | `[7, 3.5, 2, 1]` | Festlegung J |
| `fenster` | 4 bis 8 Uhr | T7 |
| `nutzbarAnteil` | 0,8 | Festlegung E |
| `ohneMessungLMin` | 15 | vorsichtig (am Hahn oft ~25 l/min, mit ½-Zoll-Schlauch 14) |
| `durchgaengeHoechstens` / `pauseMin` | 4 / 30 | LWG: 10–20 l/m² brauchen 1–2 h zum Einsickern (Annahme 30 min Pause) |
| `regen` | `{ jahrMm: 800, beiwert: { schraeg: 0.8, flach: 0.6, gruendach: 0.3 }, filter: 0.9 }` | **Annahme**: NRW rund 900 mm, Niederrhein 764; Beiwerte nach DIN 1989 aus dem Gedächtnis der Recherche, nur Gründach 0,3 bestätigt |
| `auslassenAbMm` | 10 | „Regnet es mehr als 10 mm, eine Gabe auslassen“ (Annahme, Text) |

Formeln (alle in der Rechenprobe nachgerechnet):

- Tagesbedarf `td = et0 × kc × sonne × (mulch ? 0,85 : 1)` (mm/Tag).
- Speicher `= nfk × wurzel` (mm); `gabeMax = min(gabeAnteil × Speicher,
  gabeHoechstens[ziel])`.
- Abstand = der größte Rhythmus ≤ `gabeMax ÷ td`; Gabe = `td × Abstand`.
- Laufzeit = Gabe ÷ Regenrate × Zuschlag, Zuschlag = 1 ÷ (0,4 + 0,6 × DU)
  (Irrigation Association: DU 0,55 → 1,37; 0,70 → 1,22; 0,85 → 1,10).
  Regenrate der Zone: bei Regnern der **Mittelwert aus W2** über ihre
  Zielzellen, bei Tropfrohr l/h je m ÷ Reihenabstand (Beet) bzw. Stränge ×
  l/h je m ÷ Breite (Hecke).
- Durchgänge = ⌈Regenrate ÷ Versickerung⌉, höchstens 4, wenn die
  Regenrate größer ist.
- Liter je Woche = Durchfluss der Zone × Laufzeit × (7 ÷ Abstand).

Funktionen:

- `durchflussAusEimer({ liter, sekunden })` → l/min; `nutzbarLh(lMin, s)`.
- `tagesbedarf(zone, fall, s)`, `speicher({ boden, ziel, bedarf }, s)`,
  `rhythmus({ gabeMax, td }, s)`, `laufzeit({ gabe, regenrate, du, boden }, s)`.
- `zonenplan(zone, { boden, ziel, regenrateMmH, durchflussLh, du, fall }, s)`
  → `{ td, gabeMax, gabe, abstand, malJeWoche, minuten, durchgaenge,
  literJeWoche, sommerruhe }` (Sommerruhe: 0 Liter, Text).
- `wochenplan(plaene, { fensterMin }, s)` → `{ tage: [{ zonen: [{ id,
  startMin, minuten }], minuten }], zuVoll: [Tag …] }` – gierig: längste
  Zone zuerst, je Zone das Muster (Mo/Do, Di/Fr …), bei dem der vollste
  Morgen am leersten bleibt.
- `wochenmenge(plaene)` → `{ liter, literRasen, anteilRasen }`.
- `regenwasser({ dachM2, dach, volumenL, literJeWoche, literOhneRasen }, s)`
  → `{ ertragJahrL, literJeMm, reichtTage, reichtTageOhneRasen }` – die
  Dachfläche aus den Gebäuden des Plans (Gruppe „bebaut“, Haus).

### 3.4 W4 – `src/zonen.js`: prüfen und vorschlagen

| `STANDARD` | Wert | Grund |
|---|---|---|
| `sonneTrennen` | `{ anteil: 0.4, m2: 50 }` | eigene Zone für Schatten nur, wenn er mindestens 40 % und 50 m² eines Rasens ausmacht (Annahme; Colorado State: Schatten braucht bis zu 50 % weniger) |
| `tropfGruppen` | `[["durstig"], ["mittel", "genuegsam"]]` | Gemüse für sich, der Rest zusammen; Hecke als eigene Zone (tiefere Wurzeln, anderer Rhythmus) |
| `vorschlagHoechstensZonen` | 12 | gängige Steuergeräte 4–12 Stationen (Annahme) |
| `gemischtGilt` | `"hoeher"` | gemischte Zone: die höhere Bedarfsklasse gilt (WUCOLS) |

- `zonenSummen(bw, s)` → je Zone `{ lh, lMin, anteilAmNutzbaren }`.
- `pruefeZonen(bw, { nutzbarLh, plaene }, s)` → Hinweise `[{ art, zone,
  werte }]` mit `art` aus: `"zu-gross"` (Summe > nutzbar), `"regner-gemischt"`
  (verschiedene Regenraten in einer Zone – Rain Bird: nie Sprüh- und
  Getrieberegner zusammen), `"tropf-und-regner"`, `"ohne-zone"`,
  `"ohne-quelle"`, `"bedarf-gemischt"` (Beet mit Gemüse und Stauden: „Das
  Staudenbeet bekommt mehr als nötig“), `"morgen-zu-voll"`.
- `schlageZonenVor(teile, ziele, { nutzbarLh, sonneJeZiel }, s)` →
  `{ zonen, zuordnung }`: gruppieren nach Ziel-Art × Typ × Bedarf; je Gruppe
  die kleinste Zahl k = ⌈Summe ÷ nutzbar⌉, Regner entlang der langen Achse
  der Fläche ordnen und gierig zu k ausgeglichenen Zonen füllen (sonst
  k + 1); bei gleich guten Teilungen die, die Sonne und Schatten am besten
  trennt; Namen „Rasen Nord“, „Rasen Süd“ (Lage zur Mitte), „Beete“,
  „Hecke“ oder der Name des Objekts („Kräuterbeet“).

### 3.5 W5 – `src/leitungen.js`: Leitungen, Bahnen im Beet, Rohr an der Hecke

| `STANDARD` | Wert | Grund |
|---|---|---|
| `gitterM` | 0,5 | Wege um Hindernisse (Recherche „Einbau“: A* je Regner 1,8–6,4 ms im üblichen Garten) |
| `hindernisse` | bebaut, pool (Kosten ∞); befestigt Kosten 3 | Rohr nicht unter Haus und Pool; unter Terrasse nur zur Not (Annahme) |
| `rohr` | 25 mm bis 1,7 m³/h, 32 mm bis 2,9 m³/h | PE bei 1,5 m/s (eigene Rechnung der Recherche) |
| `kastenAbstandM` | 0,5 | Ventilkasten 0,5 m außerhalb der Rasenfläche, am Rand nächst der Quelle |
| `beet` | `{ reiheM: 0.33, randM: 0.15 }` | DVS: rund 3 m Tropfrohr je m² Beet |
| `heckeZweiAbM` / `heckeVersatz` | 1,0 / Breite ÷ 4 | DVS: je ein Strang vor und hinter der Hecke; unter 1 m einer (Annahme) |

- `kastenVorschlag(quelle, zielRaster, s)` → Ort.
- `leitungsbaum(start, punkte, raster, s)` → `{ linien, laengeM, tStuecke,
  boegen }` – rechtwinkliger Baum (Prim nach L1-Abstand, je Verbindung A*
  auf dem 0,5-m-Gitter), gerade Stücke zusammengefasst. Im 100-m-Garten
  bis 0,3 s: in Häppchen je Zone (`setTimeout` dazwischen) oder im Worker.
- `maeander(ringUtm, s)` → Linie in der Hauptrichtung des Beets
  (`hauptrichtungen`), Reihen im Abstand `reiheM`, `randM` vom Rand, an den
  Enden verbunden; teilt in Stränge bis `tropfStrangHoechstensM`.
- `rohrAnHecke(linieUtm, breite, s)` → ein oder zwei Stränge (versetzt um
  `heckeVersatz`), am Ende verbunden.
- `durchmesserFuer(lh, s)` → 25 oder 32.

### 3.6 W6 – `src/teileliste.js`: Einkaufsliste ohne Marken

| `STANDARD` | Wert | Grund |
|---|---|---|
| `zugabe` | 0,10 | Längen mit 10 % Zugabe (Teil „darstellung“) |
| `rollenM` | `[25, 50, 100]` | übliche Rollen (Annahme) |
| `verbinder` | T je Abzweig, Winkel je Bogen, Anschluss je Regner, Endstopfen und Anschluss je Tropfstrang | gezählt aus W5; Rest „geschätzt“ |
| `jeTropfzone` | Filter 1, Druckminderer 1 | Tropfrohr braucht Filter (120 mesh) und Druckminderer |
| `entleerungJeZone` | 1 | winterfest machen (Rain Bird, Hunter) |
| `kabelAdern` | Zonen + 1 | ein gemeinsamer Leiter |

- `teileliste(bw, { laengen, zonen }, s)` → `[{ titel: "Wasser holen" |
  "Leitungen" | "Regner" | "Steuern", zeilen: [{ text, menge, einheit,
  hinweis? }] }]`. Beispiel (Beispielgarten, Abschnitt 8): Regner 12 (4 /
  6 / 2), PE-Rohr 25 mm 125 m, Tropfrohr 176 m, Ventilkasten mit 4
  Ventilen, Steuergerät für 4 Zonen, Rückflusssicherung (Art klären),
  Filter und Druckminderer 2, Entleerungsventile 4.
- Bei `anlage: "schlauch"` (F2 b/c) andere Gruppen (Schlauch, Verteiler,
  Bewässerungscomputer) – erst mit F2 b/c.

### 3.7 W7 – `src/bewaesserungstexte.js`: alle Texte

Vorschläge wörtlich (die Prüfung vergleicht Zeichen für Zeichen):

- `EBENE`: „Bestand“, „Bewässerung“; Kopf „Bewässerung · Schritt 1 von 3:
  Wasser“, „… Schritt 2 von 3: Vorschlag“, danach „Bewässerung · 4 Zonen ·
  Rasen Süd 23 von 24 l/min“.
- `WASSER`: „Wo ist der Wasserhahn?“, „Gesetzt – zum Verschieben ziehen.“,
  „Eimer-Test: Wie viele Sekunden braucht ein 10-Liter-Eimer, bis er voll
  ist?“, „Hahn ganz auf, alle anderen zu“, „= 30 Liter je Minute. Grünriss
  plant mit 24 – etwas Reserve für Rohre und Höhenunterschied.“, ohne
  Messung „Geschätzt: 15 Liter je Minute – bitte messen, bevor du kaufst.“,
  „Zisterne statt Hahn“, „Wie viel passt hinein?“, Druck „Ohne Messung
  rechnet Grünriss mit 3 bar.“
- `VORSCHLAG`: „Vorschlag machen“, „Vorschlag – noch nicht übernommen“,
  „Vorschlag: 4 Zonen“, „12 Regner · 160 m Tropfrohr · 4 Ventile“,
  „23 von 24 l/min“, „Zwei Rasen-Zonen: Dein Hahn schafft 24 l/min, der
  Rasen bräuchte 46. Sie laufen nacheinander.“, „Übernehmen“, „Verwerfen“,
  „Fehlendes ergänzen“, „Neu vorschlagen ersetzt deine Änderungen.“
- `HINWEISE`: „trocken · 5 m²“, „Weg wird nass · 14 m²“, „Haus wird nass“,
  „beim Nachbarn · 2 m²“, „Zone 2 braucht 31 l/min – der Hahn schafft 24.“,
  „Passt nicht in den Morgen: Dienstag 5 h 10 min.“, „Tropfrohr liegt nicht
  mehr im Beet.“, „Spritzt auf den Weg – auf ½ stellen?“, „Das Staudenbeet
  bekommt mehr als nötig – eigene Zone?“, „Unter 2 bar: Rotordüsen werfen
  nicht so weit.“
- `KARTE` (Bewässerungs-Karte), `STECKBRIEF` („Rotordüse · Zone 1 ·
  7,5 m · 90° · etwa 140 l/h“), `GIESSPLAN` („2 × je Woche, je 69 min
  (9,8 l/m²)“, „Zusammen ≈ 7.000 Liter – davon Rasen 80 %“, „Normale Woche |
  Hitzewoche“, „Sommerruhe – wird nicht gegossen“, „Regnet es mehr als
  10 mm, eine Gabe auslassen.“, „Richtwerte, keine Messung.“),
  `TEILELISTE`, `RECHT` (Trinkwasser, Regenwasser, Dürre-Verfügungen – Q),
  `GRENZEN` („Planungshilfe – vor dem Eingraben Regner auslegen und laufen
  lassen.“, Bechertest), `FEHLER`.
- `LAENGSTE_TEXTE` je Karte und Leiste (für `platzFuerLeiste` und die
  Messung am iPhone SE).

### 3.8 W8 – `src/regnervorschlag.js`: der Gesamtvorschlag

| `STANDARD` | Wert | Grund |
|---|---|---|
| `typWahl` | Breite < 2,5 m → Streifendüse (bis 9,2 m lang) sonst Tropfrohr; < 6 m → Sprühregner; ≥ 300 m² und Breite ≥ 12 m → Getrieberegner; sonst Rotordüse | DVS: Streifen unter 3 m Streifendüse; Rotordüse: wenig Wasser je Fläche, gut für schwere Böden und schwache Hähne (Rechenprobe: Beispiel-Rasen mit Sprühregnern 25 Regner, 199 l/min) |
| `eckeAbGrad` | 20 | Knick, ab dem ein Punkt eine Ecke ist |
| `kuerzenHoechstens` / `ueberRandM` | 0,25 / 0,5 | T8; Hersteller: Wurfweite bis −25 % einstellbar |
| `lueckeFuellenAbM2` | 0,5 | Lücken füllen, solange eine größer ist |
| `rundenHoechstens` | 50 | Abbruch |
| `vereinfachenM` | 0,3 | Rasenrand vor dem Setzen vereinfachen |
| `breiteVon` | doppelter größter Abstand zum Rand (Distanzfeld im Raster) | „Breite“ einer beliebigen Fläche |

Verfahren je Rasenfläche (in der Hauptrichtung gerade gedreht):

1. Rand vereinfachen; Wurfweite `R` = größter Abstand ≤ Typ-Höchstwert,
   der die Ausdehnung in beiden Richtungen in gleiche Teile teilt
   (Rechteck 15 × 17,5 m, Rotordüse → 7,5 × 5,83 m, `R` 7,5).
2. **Ecken** (Knick ≥ 20°): Regner mit dem Innenwinkel (gerundet auf 5°),
   Richtung zur Winkelhalbierenden.
3. **Kanten**: gleichmäßig je höchstens `R`, Halbkreis nach innen.
4. **Innen**: Gitter im selben Abstand, mindestens den halben Abstand vom
   Rand und `R/2` von anderen Regnern, Vollkreis.
5. **Kürzen** (T8): je Regner der kürzeste Weg bis zum Rand in seinem
   Sektor (Schenkel 2° nach innen) + 0,5 m, höchstens 25 % weniger.
6. **Lücken füllen**: solange eine „kaum“-Fläche ≥ 0,5 m² bleibt, ein
   Regner in ihre Mitte (am Rand als Halbkreis); höchstens 50 Runden.
7. Tropfrohr: `maeander` je Beet, `rohrAnHecke` je Hecke (W5); Zonen
   (W4); Ventilkasten und Leitungen (W5).

- `waehleTyp(flaeche, { druckBar, boden }, s)` → `{ typ, R }`.
- `regnerFuer(ringeUtm, typ, R, raster, s)` → Teile (ohne Zone).
- `gesamtVorschlag(garten, { quelle, boden, sonneJeZiel }, s)` →
  `{ bewaesserung, hinweise, kennzahlen }` – nur Ziele ohne Teile, wenn
  `ergaenzen: true` („Fehlendes ergänzen“).
- Gemessen (Rechenprobe, ohne Schritt 6): Rechteck 15 × 17,5 m → 12
  Regner (4 × 90°, 6 × 180°, 2 × 360°), 0 % nicht erreicht, 98,7 %
  „passt“; Quadrat 10 × 10 → 9 Regner, 100 % „passt“; L-Form 15 × 18 → 12
  Regner mit einem 270°-Kreis an der Innenecke, 0 % „kaum“, aber nur 72 %
  „passt“ – für verwinkelte Flächen ist Schritt 6 (und vielleicht ein
  feineres Gitter) nötig.

### 3.9 Was der Einbau (W9–W13) an bestehenden Dateien ändert

| Datei | Änderung |
|---|---|
| `gaerten.js` | `FORMAT_VERSION` 7 (T9); `bereinigeGarten` liest `bewaesserung` (über `bereinigeBewaesserung`) und `standort`; Kopfkommentar; `setzeFlurstuecke` lässt beides stehen |
| `messen.js` | `nordAbweichung(utmPunkt)` (heute `nordWinkelAn` in `plandaten.js`, nicht exportiert) – wenn Schritt 5 es nicht schon verlegt hat |
| `editor.js` | Umschalter „Bestand \| Bewässerung“; `planAlsText` mit `bewaesserung`; Ebene einhängen und Helfer hineinreichen (Griffe, Verlauf, Speichern, `platzFuerLeiste`, Karte); Esc, Entf, Strg + Z; Bestand in der Ebene blass und nicht antippbar; „Plan ansehen“ öffnet im Thema der Ebene |
| neu `bewaesserungsebene.js` | Quelle setzen, Eimer-Test, Vorschlag zeigen/übernehmen, Teile setzen und bearbeiten (Festlegung L), Hinweise, MapLibre-Quellen „bw-wurf“, „bw-teile“, „bw-leitungen“, „bw-hinweise“ |
| neu `bewaesserungskarte.js` | Karte oben statt der Flächenbilanz: Zonen mit l/min, Boden, Sonne, Gießfenster |
| `plandaten.js` | `planAusGarten(garten, { thema: "bewaesserung" })` (Teile in Blattmeter), `legendeVon` (nur Vorkommendes, mit Stückzahl und Länge), `steckbriefVon` für Teile und Zonen, `giessplanVon`, `teilelisteVon`, `STANDARD.themen` |
| `planblatt.js` | Zeichen in Skizze und Sauber (Teil „darstellung“, `zeichen.svg`), Muster (W), Zone hervorheben (andere `#b9b3a8`), Wasserkarte; Prüfung Z12 um die Datenfarben (O) |
| `planansicht.js` / `.css` | Thema im Menü (Schritt 5, Y), Knopf „Alle Zonen ▾“ mit „Prüfen“, Karten Gießplan und Teileliste, Steckbrief; Esc und Zurück schließen der Reihe nach |
| `index.html`, `style.css` | Leiste der Ebene, Bewässerungs-Karte |
| unverändert | `bilanz.js`, `typen.js`, `vorschlaege.js`, `flaechenvorschlaege.js`, `main.js` (kein Dienst) |
| Tests | neu `tests/bewaesserung.test.cjs` (in `browser.cjs` eintragen); `speicher.test.mjs` (Format 7, Grenzen, verworfene Teile, Flächenbilanz unverändert), `planblatt.test.mjs` (Z12), `plandaten.test.mjs` (Legende, Steckbrief) |
| `CLAUDE.md` | Stand, Projektstruktur, Tests, Speicherformat 7 |

---

## 4 Künstliche Test-Gärten und Sollwerte

### 4.1 Generator `tests/bewaesserung-kuenstlich.mjs` (W1, ergänzt bis W8)

- Nur Node, ES-Modul, feste Saat. Ein Garten = Flurstück(e) mit
  `ring25832`, Objekte wie der Editor sie anlegt (lng/lat), optional
  Bewässerung, Boden, Sonne je Ziel. Lage wie die Nachbauten (Ost 451000 /
  Nord 5744500) – für die Nordabweichung auch bei Aachen und Höxter.
- Abwandlungen gegen Überanpassung: Szene gedreht 0°, 17°, 45°; Raster
  0,25 und 0,5 m; Jeder Sollwert gilt in jeder Abwandlung.

### 4.2 Fälle

| Fall | Garten | prüft vor allem |
|---|---|---|
| `beispiel` | 20 × 32 m wie die Skizzen (Rasen 15 × 17,5 m, Gemüse 5 × 3, Stauden 1,5 × 14, Hecke 29 m, Walnuss) | Vorschlag, Zonen, Gießplan, Teileliste gegen Abschnitt 8 |
| `quadrat` | Rasen 10 × 10 | 4 Ecken, 4 Kanten, 1 innen; 100 % „passt“ |
| `l-form` | Rasen L 15 × 18 | Innenecke 270°, Lücken füllen |
| `reihenhaus` | 7 × 30 m, Rasen 6 × 12 | Sprühregner, schmale Fläche |
| `gross` | 100 × 100 m | Rechenzeit, Häppchen der Leitungen |
| `streifen` | Rasenstreifen 1,2 × 8 m | Streifendüse oder Tropfrohr |
| `weg-quer` | Weg quer durch den Rasen (zwei Stücke) | Übersprühen auf den Weg, zwei Ziele |
| `rest-rasen` | Rest-Rasen mit Loch (Beet) | `multi`, Ziel unter höherem Rang |
| `stuecke` | Rasen in Stücken (Schritt 4, F6) | mehrere Ziele, eine Zone |
| `hecke` | Hecke 0,8 m und 1,2 m an der Ostgrenze | ein bzw. zwei Stränge, Länge |
| `beete` | L-Beet, rundes Beet | Mäander-Länge gegen Hand-Rechnung |
| `hahn-schwach` | wie `beispiel`, 10 l/min | mehr Zonen, Hinweis |
| `gemischt` | Gemüse + Stauden in einer Zone | „höher gilt“, Hinweis |
| `ohne` | ohne Sonne, ohne Boden | Vorgaben „sonnig“, „Lehm“, Hinweise |
| `fehler` | Regner nach außen gedreht; Wurfweite 0,7 × Abstand; fehlender Eckregner; doppelte Düse | Übersprühen, Lücke, Stufen der Wasserkarte |
| `nordabweichung` | Pfahl-Regner bei Aachen (2,26°) und Höxter (−0,30°) | Sektor im Raster um die Abweichung gedreht (± 0,5°) |
| `grenzen` | Datei mit 501 Teilen, Wurfweite 40 m, unbekannter Zone | `bereinigeBewaesserung`: verworfen, gemeldet |

### 4.3 Sollwerte – Rechnen

| Baustein | Prüfung | Sollwert |
|---|---|---|
| W1 | Sektorfläche | Winkel/360 · πR² auf 0,5 % |
| | Durchfluss Rotordüse 7,5 m, 90° | 10 · 7,5² · ¼ = 140,6 l/h (exakt) |
| | Tropfrohr 101 m, 1,6 l/h alle 0,33 m | 489,7 l/h (exakt) |
| | `sektorAmRand` an Ecke / Kante / Innenecke / innen | 90° / 180° / 270° / 360°, Richtung ± 1° |
| W2 | `beispiel`, Kopf an Kopf | nicht erreicht 0 %, „passt“ ≥ 95 % |
| | Wurfweite 0,7 × Abstand (Quadrat 15 × 15) | „kaum“ ≥ 5 % (Rechenprobe 9,8 %, Recherche „Einbau“ 13 %) |
| | Rand-Regner nach außen gedreht | daneben ≥ 50 % des Wassers (Rechenprobe 75 %) |
| | Ziehen gegen ganz neu | Abweichung < 1e-3 mm/h; beim Loslassen exakt |
| | Mittelwert Rechteck | Summe Q ÷ Fläche ± 2 % |
| W3 | Rasen, sonnig, normale Woche, je Boden | Sand, lehmiger Sand, Ton: 2 × je Woche je 9,8 l/m²; Schluff, Lehm: 1 × je Woche je 19,6 l/m² (Ratgeber: Lehm 15–20 l einmal, Sand 10–15 l alle 3–4 Tage) |
| | Wochenmenge Rasen sonnig | 19,6 l/m² normal, 30,8 Hitze (Recherche: 15–25 bzw. 25–30) |
| | Gemüse, sonnig | 24,5 l/m² je Woche; Sand alle 2 Tage je 7,0, sonst 2 × je Woche je 12,3 |
| | `beispiel` Zonen 1–4 | 69 / 110 / 55 / 100 min; 3.139 / 2.511 / 895 / 478 l (± 1 %) |
| | Durchgänge | Sprühregner 40 mm/h auf Lehm (7 mm/h) → 4 Durchgänge |
| | Wochenplan `beispiel` | kein Morgen über 240 min; jede Zone so oft wie geplant |
| | Regenwasser Dach 108 m² | 62,2 m³ im Jahr, 78 l je mm |
| W4 | `beispiel`, 24 l/min nutzbar | 2 Rasen-Zonen à 1.365 l/h; nie über nutzbar |
| | `hahn-schwach` | ⌈Summe ÷ nutzbar⌉ oder eine mehr; Hinweis, wenn ein Regner allein zu groß ist |
| W5 | Mäander Gemüse 5 × 3 m | 9 Reihen, 44,9 m (± 0,1 m) |
| | Hecke 29 m, 1,2 m breit | 2 Stränge, 59,2 m |
| | Leitungsbaum | rechtwinklig, nie durch bebaut/Pool; Länge ≤ 1,2 × L1-Spannbaum |
| W6 | `beispiel` | Regner 12 (4 / 6 / 2), Ventile 4, Tropfrohr 176 m, PE-Rohr innerhalb ± 15 % von 125 m |
| W7 | alle Texte | wörtlich; Einzahl/Mehrzahl („1 Regner“, „2 Regner“) |
| W8 | `beispiel` | 12 Regner wie Abschnitt 8 (Lage ± 0,1 m, Winkel exakt, 6 gekürzt auf 6,33 m) |
| | `quadrat`, `l-form` | 9 bzw. 12 Regner vor dem Füllen; nach dem Füllen „kaum“ 0 %, „passt“ ≥ 85 % (L-Form) |

### 4.4 Sollwerte – Rechenzeit

Node 22, Median aus 3 nach einem Vorlauf; gemessen in der Recherche
„Einbau“ (4 Kerne, Last 6,6, `nice 10` – eher zu hoch) und in der
Rechenprobe. iPhone geschätzt × 1,3 (Schritt 4, C11; Spanne × 1,1–1,9).

| Fall | gemessen | Sollwert Node |
|---|---|---|
| Niederschlag, 40 × 30 m, 45 Regner, 19.200 Zellen | 2,4 ms | ≤ 20 ms |
| Niederschlag, 100 × 100 m, 204 Regner, 160.000 Zellen | 15 ms | ≤ 60 ms |
| Kennzahlen (Histogramm), 100 × 100 m | 1,1 ms | ≤ 10 ms |
| Regner ziehen, je Schritt, 100 × 100 m | 0,46 ms | ≤ 4 ms |
| Leitungen (A* je Regner), 40 × 30 m / 100 × 100 m | 6,4 ms / 301 ms | ≤ 30 ms / in Häppchen ≤ 50 ms je Happen |
| ganzer Vorschlag `beispiel` | Rechenprobe gesamt 0,2 s (5 Gärten, mit Start von Node) | ≤ 200 ms |

### 4.5 Später im Browser (W13)

`tests/bewaesserung.test.cjs` – Desktop, iPhone SE (320 × 568) und iPhone
13, hochkant und quer, ohne Netz (die Bewässerung fragt keinen Dienst; für
„Sonne aus dem Sonnenplan“ die Nachbauten von Schritt 5): Umschalten,
Quelle setzen, Eimer-Test, Vorschlag, Übernehmen, Rückgängig/Wiederholen,
Regner ziehen (Griffe, Schnellknöpfe), Hinweise, Tropfrohr im Beet,
Neuladen, Datei sichern und laden, „Plan ansehen“ (Thema, Zonen-Menü,
Prüfen, Gießplan, Teileliste, Steckbrief), Flächenbilanz unverändert, Leiste
nie höher als heute (Lücke 4).

---

## 5 Reihenfolge

### Jetzt: nur neue Dateien (ohne Netz, ohne Änderung an der App)

Zweig `arbeit-bewaesserung` (Basis Live-Stand), Sicherung nach jeder Stufe
auf `claude/wip-bewaesserung`.

- **W1** – `src/bewaesserung.js`, `tests/bewaesserung-kuenstlich.mjs`
  (Anfang), `tests/bewaesserung.test.mjs`.
- **W3** – `src/wasserbedarf.js`, `tests/wasserbedarf.test.mjs` (die
  Tabellen aus 4.3, Rechenprobe als Vorlage).
- **W2** – `src/abdeckung.js` (mit eigener Scanline-Füllung),
  `tests/abdeckung.test.mjs`.
- **W4** – `src/zonen.js`, **W5** – `src/leitungen.js`, **W8** –
  `src/regnervorschlag.js` (bei F3 a), je mit Tests.
- **W6** – `src/teileliste.js`, **W7** – `src/bewaesserungstexte.js`, je mit
  Tests.
- `package.json`: die neuen Tests hinten an `npm test`.

Danach zwei Prüfungen parallel (Rechnen; Modell und Texte), Funde beheben.

- **W8T (freiwillig)** – `public/bewaesserung-test.html`: eine einzelne
  Datei aus W1–W8 (gebündelt wie `planansicht-test.html`), erfundener
  Garten, Vorschlag, Griffe, Wasserkarte, Gießplan; speichert nichts, fragt
  keinen Dienst. **Auf die Live-Adresse nur mit Zustimmung der Nutzerin**;
  kommt mit dem Einbau wieder weg. Zweck: Griffe und Schnellknöpfe am
  iPhone früh ausprobieren.

### Später: Einbau – erst nach Schritt 4 live, Schritt 5 (S7–S10) und Lücke 4

(Schritt 4 ändert `editor.js`, `gaerten.js`, `plandaten.js` und bringt
`umriss.js`; Schritt 5 ändert `plandaten.js`, `planblatt.js`,
`planansicht.js`, `editor.js` und bringt Sonne und Boden; Lücke 4 baut die
Leiste am Handy um. Die Bewässerung ändert dieselben Dateien.)

- **W9 Daten:** `gaerten.js` Format 7 (mit `standort.boden`, T9), Datei,
  `planAlsText`, `nordAbweichung` in `messen.js`; Hinweis-Umrisse mit
  `umriss.js`; `speicher.test.mjs`.
- **W10 Editor-Ebene:** `bewaesserungsebene.js`, `bewaesserungskarte.js`;
  in `editor.js` nur Umschalter und Weitergabe der Helfer; `index.html`,
  `style.css`.
- **W11 Thema in „Plan ansehen“:** `plandaten.js`, `planblatt.js`
  (Zeichen, Muster, Wasserkarte, Z12), `planansicht.js`.
- **W12 Gießplan und Teileliste** als Karten der Planansicht; „Sonne aus
  dem Sonnenplan“ und Boden (Schritt 5) angebunden.
- **W13 Browser-Tests und Doku:** `tests/bewaesserung.test.cjs`,
  `CLAUDE.md`.

### Danach

- **W14 Proben am iPhone:** Eimer-Test eingeben, Griffe und Schnellknöpfe
  am iPhone SE und 13, Rechenzeit des Vorschlags, Lesbarkeit von Plan und
  Wasserkarte draußen.
- **W15 Probegarten der Nutzerin** (freiwillig): Vorschlag gegen ihren
  Garten, Eimer-Test echt. Nur allgemeine Änderungen ins Projekt,
  beschrieben ohne Adresse.
- **W16 Veröffentlichen:** `npm test` und alle Browser-Tests grün, dann in
  den Live-Zweig (Arbeitsweise in `CLAUDE.md`).

---

## 6 Risiken

| Risiko | Folge | Gegenmittel |
|---|---|---|
| Konflikte in `editor.js`, `plandaten.js`, `planblatt.js` mit Schritt 4, Schritt 5 und Lücke 4 | doppelte Arbeit | Einbau nacheinander; eigene Bausteine, `editor.js` nur Umschalter |
| Leiste am Handy noch höher | Süden des Grundstücks verdeckt | Festlegung M; `LAENGSTE_TEXTE`; Prüfung „nie höher als heute“ |
| Kleine Sektoren am Finger fummelig | Frust | Festlegung L (Griffe neben den Nachbarn, Schnellknöpfe, Ausrichten am Rand); W8T und W14 früh am iPhone |
| Vorschlag auf verwinkelten Rasen schwach | Lücken, zu viele Regner | Lücken füllen, Hinweise, „Fehlendes ergänzen“; L-Form als Prüffall (4.3); Nutzerin verschiebt |
| Verteilprofil idealisiert | Gleichmäßigkeit zu gut | keine DU-Zahl; nur Lücken, Übersprühen, Stufen; Bechertest im Text |
| Herstellerwerte schwanken | Laufzeiten daneben | Bereiche je Typ; eigene Regenrate/Durchfluss je Regner |
| ET0, Kc, Sonne-, Mulchfaktor, Wurzeltiefe sind Annahmen | Liter daneben | „Richtwert“ in jedem Text; normal und Hitze; später DWD-Raster |
| Eimer-Test falsch (mit Schlauch, zur falschen Zeit) | Zonen zu groß | Anleitung im Text; Reserve 20 % offen; „zur Gießzeit messen“ |
| Druck zu niedrig für Rotordüsen (2,8 bar) | kürzere Wurfweite | Druck freiwillig, Hinweis unter 2 bar, Typwahl |
| Rechtliches (DIN EN 1717, Anzeige beim Gesundheitsamt) missverstanden | Ärger | Festlegung Q; Text vorher mit Fachmann |
| Format 7 kollidiert mit Schritt 5 (eigene Bodenprobe) | zwei Nummern | T9 |
| Zonenfarben gewünscht | Farbsehschwäche | Festlegung O, F4 |
| Sonne braucht Netz | Gießplan ohne Sonne | T2: gespeichert an der Zone, Vorgabe „sonnig“ mit Hinweis |
| Große Gärten | Leitungen 0,3 s | Häppchen oder Worker; Raster 0,5 m ab 1 Mio. Zellen |
| Blatt wird träge (Schraffuren) | Ruckeln am iPhone | Muster statt rough.js-Füllung (W), Zählung wie A17–A19 |
| Nutzerin hält die Liter für eine Messung | falsches Vertrauen | „Richtwerte, keine Messung“, Bechertest, Planungshilfe-Satz in Legende |

---

## 7 Was bewusst nicht hineinkommt (erste Fassung)

- Genaue **Hydraulik**: Druckverlust im ganzen Netz, Pumpen-Kennlinie,
  Kabelplan; Gefälle und Entleerung nach Gelände (kein Geländemodell).
- **Wetter** (F5), Regensensor, Steuergeräte, Anbindung an Apps oder Cloud.
- **Hang** (nur Hinweis), **Spritzschatten** hinter Stämmen, **Wind**
  (nur Text: bei Wind nicht regnen).
- **Bäume und Kübel** gezielt gießen (Jungbaum 50–100 l je Gabe, Kübel
  5–15 % des Topfvolumens am Tag – nur als Hinweis im Gießplan),
  Micro-Drip für Einzelpflanzen.
- **Anlage am Schlauch** (F2 a; das Feld `anlage` ist vorbereitet).
- **Katalog, Artikelnummern, Preise, Shop**, Konto, Einsenden des Plans,
  KI-Nachzeichnen fremder Satellitenbilder.
- Eine **Gleichmäßigkeits-Zahl** (DU) – das Profil ist idealisiert.
- **Wasserkosten in Euro** (Preise je Stadt verschieden) – nur der Hinweis
  auf den Gartenwasserzähler (Abwassergebühr; Bund der Steuerzahler NRW).
- Den **Vorschlag speichern** (T4); Varianten „heute/geplant“ (F6).
- **Drucken und Teilen** – kommt mit dem Schritt „Teilen“.

---

## 8 Rechenprobe (25.12.2026)

Skript `rechenprobe.mjs` (in diesem Ordner), Ergebnis
`rechenprobe-ergebnis.txt`. Vereinfachte Fassungen von W2, W3, W4, W5, W8 –
nur zur Probe der Werte und Regeln, nicht der spätere Code. Erfundener
Beispielgarten: Rasen 2–17 × 13,5–31 m (262,5 m²), Gemüse 5 × 3 m, Stauden
1,5 × 14 m, Hecke 29 m (1,2 m breit), Hahn mit 10 l in 20 s, lehmiger Sand.

**Anschluss:** 30 l/min gemessen, 24 l/min nutzbar (1.440 l/h).

**Rasen je Typ:**

| Typ | Wurfweite (Abstand) | Regner | zusammen | Rasen-Zonen mindestens | „passt“ | daneben |
|---|---|---|---|---|---|---|
| Sprühregner | 4,4 m (3,8 × 4,4) | 25 | 199 l/min | 9 | 100 % | 0,2 % |
| Rotordüse | 7,5 m (7,5 × 5,83), 6 gekürzt auf 6,33 m | 12 | 45,5 l/min | 2 | 98,7 % | 0,1 % |
| Getrieberegner | 8,75 m (7,5 × 8,75) | 9 | 60,9 l/min | 3 | 100 % | 0,1 % |

Ohne Kürzen (T8) warf die Rotordüse 1,0 % des Wassers neben den Rasen.

**Vorschlag (Rotordüse):** Ecken 90° mit 7,5 m (141 l/h), Nord- und
Südkante 180° mit 7,5 m (281 l/h), West- und Ostkante 180° mit 6,33 m
(201 l/h), innen zwei Vollkreise mit 6,33 m (401 l/h). Zwei Rasen-Zonen
(Reihen 1–2, Reihen 3–4) zu je 1.365 l/h = 22,8 l/min. Tropfrohr: Gemüse
9 Reihen 44,9 m, Stauden 4 Reihen 55,8 m (Zone Beete 101 m, 488 l/h),
Hecke 2 Stränge 59,2 m (287 l/h). Leitungen grob (L1-Spannbaum): 113 m,
mit Zugabe 125 m; Tropfrohr mit Zugabe 176 m.

**Gießplan, trockene Woche (ET0 3,5):**

| Zone | braucht | Gabe höchstens | Rhythmus | je Mal | Liter/Woche |
|---|---|---|---|---|---|
| 1 Rasen Nord, sonnig | 2,8 mm/Tag | 17,0 mm (6,1 Tage) | 2 × je Woche | 9,8 l/m², 69 min | 3.139 |
| 2 Rasen Süd, halbschattig | 2,2 | 17,0 (7,6 Tage) | 1 × je Woche | 15,7 l/m², 110 min | 2.511 |
| 3 Beete, durstig | 3,5 | 17,0 (4,9 Tage) | 2 × je Woche | 12,3 l/m², 55 min | 895 |
| 4 Hecke, mittel | 1,8 | 30,0 (17,1 Tage) | 1 × je Woche | 12,3 l/m², 100 min | 478 |

Zusammen 7,0 m³, davon Rasen 80 %. Wochenplan: Mo Zone 2 (110 min) · Di
Zone 4 (100) · Mi Zone 1 (69) · Do Zone 3 (55) · Fr frei · Sa Zone 1 ·
So Zone 3. **Hitzewoche** (ET0 5,5): 11,0 m³; Rasen Süd 2 × je Woche,
Beete alle 2 Tage, längster Morgen 157 min. **Regenwasser:** Dach 108 m² →
62,2 m³ im Jahr, 78 l je mm; eine 5-m³-Zisterne reicht etwa 5 Tage, ohne
Rasen rund 3,6 Wochen.

**Fehlerfälle (Quadrat 15 × 15):** Kopf an Kopf 100 % „passt“; Wurfweite
0,7 × Abstand: 9,8 % „kaum“, 16,0 % „zu wenig“, 4,9 % „viel zu viel“;
Rand-Regner nach außen gedreht: 75 % des Wassers daneben, 40,9 % „kaum“.

**Was die Probe nicht zeigt:** das Füllen von Lücken (Schritt 6 von W8),
Wege um Hindernisse (nur L1-Spannbaum), echte Verteilprofile, die
Nordabweichung, beliebig gedrehte Flächen, Rechenzeit am iPhone. Die Probe
rechnet in Bildschirm-Metern (x nach Osten, y nach Süden, Winkel ab Osten
im Uhrzeigersinn) – der Code dagegen in UTM mit Winkeln ab geografisch Nord
(Festlegung C).

Die Skizzen (`skizze-1-…` bis `skizze-7-…`) zeigen genau diese Zahlen; sie
sind mit einem Werkstatt-Skript gezeichnet
(`werkstatt-bw/entwurf/skizzen.mjs`, nicht im Projekt), Schriften der
Geräte, Schraffuren als SVG-Muster (11–42 KB je Datei).

---

## 9 Quellen

Alle über die vier Recherchen (25.12.2026); WebFetch war für mehrere
Herstellerseiten und Fachseiten gesperrt (lwg.bayern.de, ktbl.de,
hunterirrigation.com, gardena.com u. a.) – gelesen wurden dort nur
Auszüge der Websuche. Vor dem Einbau sind die Originaltabellen zu prüfen
(Recherche „fachwissen“, offen).

- LWG Bayern, Bewässerung im Haus- und Kleingarten –
  https://www.lwg.bayern.de/mam/cms06/gartenakademie/dateien/bewaesserung_bericht_4.pdf
- LWG Bayern, Merkblatt Bewässerung Hausgarten –
  https://lwg.bayern.de/mam/cms06/landespflege/dateien/bewaesserung_hausgarten.pdf
- LWG Bayern, Standortangepasste Bewässerung –
  https://www.lwg.bayern.de/mam/cms06/landespflege/dateien/bewaesserung_abschlussbericht.pdf
- DWD, Bewässerungsintervall –
  https://www.dwd.de/DE/fachnutzer/landwirtschaft/dokumentationen/allgemein/bewaesserungsintervall_doku.html
- DWD-Vortrag Beregnung (Verdunstungsklassen) –
  https://www.landwirtschaft.sachsen.de/download/dwd_vortrag_091117_Beregnung_Nossen.pdf
- DWD, tägliche potentielle Verdunstung (Raster, CC BY 4.0) –
  https://opendata.dwd.de/climate_environment/CDC/grids_germany/daily/evapo_p/BESCHREIBUNG_gridsgermany_daily_evapo_p_de.pdf
- Klimaatlas NRW, klimatische Wasserbilanz –
  https://www.klimaatlas.nrw.de/klima-nrw-monitoring/umwelt/wasserwirtschaft-und-hochwasserschutz/klimatische-wasserbilanz
- UC ANR, Kc für Rasen –
  https://ucanr.edu/site/center-landscape-urban-horticulture/turfgrass-crop-coefficients-kc
- WUCOLS (UC) – https://ucanr.edu/media/238156 ; Landschaftskoeffizient
  KL = Ks · Kd · Kmc – https://watereuse.org/salinity-management/ew/ew_9d.html
- HLNUG, nFK nach Bodenart –
  https://www.hlnug.de/static/medien/boden/fisbo/bk/bfd50/extdoc/kenn_nfk.html
- Cornell, Infiltration nach Bodenart –
  https://nrcca.cals.cornell.edu/soil/CA2/CA0211.1.php
- Zinkernagel u. a. (BÜL), Bewässerungssteuerung Gemüse –
  https://buel.bmel.de/index.php/buel/article/download/432/643/2862
- Irrigation Association, Distribution Uniformity –
  https://www.irrigation.org/IA/FileUploads/IA/Resources/TechnicalPapers/2004/UsingDistributionUniformityToEvaluateTheQualityOfASprinklerSystem.pdf
- Hunter, Planungsleitfaden private Grünflächen –
  https://www.hunterirrigation.com/sites/default/files/2025-06/LIT-226-RevI-DG-ResidentialSystem-DE-web.pdf
- Hunter, MP Rotator Datenblatt –
  https://www.hunterirrigation.com/sites/default/files/CA-Cutsheet-MP-Rotator-DE.pdf
- Rain Bird, Berechnung von Niederschlagsraten –
  https://www.rainbird.com/de/professionals/tipp-zum-bewaesserungsdesign-berechnung-von-niederschlagsraten
- Rain Bird, Regnerabstandsmuster –
  https://www.rainbird.com/de/professionals/tipp-zum-bewaesserungsdesign-regnerabstandsmuster
- Rain Bird, Plan mit Legende –
  https://rainbird.com/sites/default/files/media/documents/2018-08/SpecNews_IrrigationDesignTip_IrrigationPlan.pdf
- Rain Bird, häufige Planungsfehler – https://www.rainbird.com/homeowners/common-design-problems
- aqua-naturale, Regner-Leistungsdaten – https://www.aqua-naturale.de/regner-leistungsdaten
- DVS, Beete und Hecken (Tropfrohr) – https://dvs-beregnung.de/beete-hecken-bewaesserung
- DVS, Durchfluss messen –
  https://dvs-beregnung.de/messgeraet-druck-durchfluss-bestimmung-verfuegbare-wassermenge-inkl-digitalem-infomaterial
- DVS, Beregnungsplaner-Leitfaden –
  https://dvs-beregnung.de/media/image/storage/opc/dvs-beregnungsplaner/dvs%20beregnungsplaner-leitfaden.pdf
- GARDENA, FAQ Sprinklersystem-Planer –
  https://www.gardena.com/de/c/entdecke/mygarden/planungstool/faq-gartenplaner/sprinklersystem-planer
- Forum: DVS-Planer senkte den Durchfluss still –
  https://www.energiesparhaus.at/forum-feedback-zu-rasenbewaesserungsplan/54810
- SprinklerMap, Hydrozonen –
  https://sprinklermap.com/en/blog/hydrozones-garden-irrigation-design/
- EPA WaterSense, wassersparende Gärten –
  https://www.epa.gov/sites/default/files/2017-01/documents/ws-outdoor-water-efficient-landscaping.pdf
- Colorado State University, Schatten braucht weniger Wasser –
  https://extension.colostate.edu/resource/watering-efficiently/
- Umweltbundesamt, effiziente Bewässerung –
  https://www.umweltbundesamt.de/effiziente-bewaesserungssysteme-in-der-0?parent=83599
- Umweltbundesamt, Regenwasser –
  https://www.umweltbundesamt.de/umwelttipps-fuer-den-alltag/tipps-fuer-eine-nachhaltige-regenwassernutzung
- DVS zu DIN EN 1717 –
  https://support.dvs-beregnung.de/was-schreibt-die-din-1717-f%C3%BCr-trinkwasserinstallationen-vor
- Trinkwasserverordnung 2023, § 12 – https://www.gesetze-im-internet.de/trinkwv_2023/__12.html
- Landeswassergesetz NRW, § 44 – https://lexmea.de/de/gesetz/lwg-nrw/44
- Bund der Steuerzahler NRW, Gartenwasser –
  https://www.steuerzahler.de/aktuelles/detail/so-sparen-sie-geld-beim-giessen/
- Uni Hohenheim, Windabdrift –
  https://440ejournals.uni-hohenheim.de/index.php/agrartechnik/article/view/5515/5223
- Open-Meteo, Bedingungen und Lizenz – https://open-meteo.com/en/terms ,
  https://open-meteo.com/en/license ; Bright Sky (DWD-API) – https://brightsky.dev/
- Werkstatt der Recherchen (nicht im Projekt):
  `/tmp/claude-0/s/097523609901/scratchpad/werkstatt-bw/` – `fachwissen/`
  (faustwerte.json, rechenversuch.mjs), `andere-planer/`
  (quellen-notizen.txt), `einbau/` (notizen.md, Versuche zur Rechenzeit),
  `darstellung/` (Skizzen A–C, zeichen.svg, farben-pruefen.mjs).
