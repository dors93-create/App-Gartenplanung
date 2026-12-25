# Bauplan Bewässerung – Gießen planen

Stand 25.12.2026, **zweite Fassung nach der Prüfung** (Blicke „Fach und
Rechnen“ und „Nutzen und Bedienung“) · Vorbereitung, noch kein Einbau ·
Grundlage: `CLAUDE.md` und der Live-Stand (dcb030e, Fahrplan-Schritte 1–3
live), der Einbau von Schritt 4 (Zweige `arbeit-schritt4-einbau` und
`-c9`, Format 6), der Bauplan von Schritt 5 (`ist5/entwurf-schritt5/
bauplan.md`, Festlegungen E, T1, Y, F2, F4), die vier Recherchen in
`werkstatt-bw/` (fachwissen, andere-planer, einbau, darstellung), die
Prüfungen (`werkstatt-bw/pruefung-fach/`, `pruefung-nutzen/`), die
Rechenprobe (`rechenprobe.mjs`, zweite Fassung, Ergebnis in Abschnitt 8)
und das Leisten-Maß (`werkstatt-bw/einarbeiten/leiste-mass.mjs`,
Abschnitt 3.10). Für die Nutzerin: `entwurf.md` und `fragen.md`. Alle
Gärten in diesem Plan sind erfunden.

---

## 0 Kurz gesagt

- **Was:** Eine Ebene **„Bewässerung“** im Editor – Wasserquelle setzen,
  Eimer-Test und Druck, **Gesamtvorschlag** (Zonen, Regner, Tropfrohr,
  Leitungen) aus dem Plan, Anpassen mit laufender Prüfung (Lücken,
  Übersprühen, Wasser je Zone, Übergänge) – und ein Thema
  **„Bewässerung“** in „Plan ansehen“: Leitungsplan im Skizzen-Stil, Zonen
  hervorheben, Umschalter „Wasserkarte“, **Gießplan** und **Teileliste**
  ohne Marken.
- **Daten:** ein eigenes Feld **`garten.bewaesserung`** (nicht in
  `objekte`, Festlegung A), dazu `garten.standort.boden.eigene`
  (Fingerprobe oder bestätigte Bodenkarte, Form gemeinsam mit Schritt 5) –
  **Format 7**.
- **Wasser (neu):** geplant wird mit dem Wasser, das bei **Betriebsdruck**
  ankommt (3,5 bar am Hahn für Rotordüsen), nicht mit dem Eimer-Test bei
  offenem Hahn. Am Trinkwasser braucht eine fest verlegte Anlage nach
  mehreren Fachquellen eine **Trennstation mit Pumpe** (Kategorie 5) – dann
  zählt die Pumpe.
- **Rechnen:** Bedarf = ET0 × Kc × Sonne (Sommer) × Mulch; Bedarf **je
  Beet** (Gemüse, Stauden, trockenheitsliebend); Gabe = 50 % von nFK ×
  Wurzeltiefe, gedeckelt; Rhythmus gegen die **längste Lücke**; Laufzeit =
  Gabe ÷ Regenrate × DU-Zuschlag, **abgestimmt mit überlappenden Zonen**,
  in **Durchgängen nach Gabe und Pfützen-Vorrat**; Abdeckung auf einem
  0,25-m-UTM-Raster mit Dreiecksprofil; Zonen als **lineare Aufteilung**
  entlang der langen Achse; Typwahl nach Breite, Wasser, Druck und Boden;
  Leitungen rechtwinklig um Hindernisse; Teileliste nach Art und Größe.
- **Bedienung (neu):** Umschalter im **Kopf der Karte oben**; die Leiste
  der Ebene ist **in keinem Zustand höher als heute** – gerechnet mit den
  echten Schriftbreiten für iPhone SE und 13, hochkant und quer
  (Abschnitt 3.10, Skizzen 8–10).
- **Jetzt:** nur neue Dateien **W1–W8** (Rechnen, Texte, Tests), ohne jede
  Anfrage an Dienste und ohne Änderung an bestehenden Dateien (außer
  `package.json`). Freiwillig **W8T**, eine Testseite fürs iPhone.
  **Später:** Einbau **W9–W13**, erst nach Schritt 4 live, Schritt 5
  (S7–S10) und der Überarbeitung der Handy-Bedienung (Lücke 4); bei F6 b
  nach der Gartenplanung. **Danach:** W14–W16.
- Alle einstellbaren Werte stehen in `STANDARD` der jeweiligen Datei, jeder
  mit Grund im Kommentar; was nicht belegt ist, heißt dort „Annahme“.

### 0.1 Was die Prüfung geändert hat

| Fund (Schwere) | Änderung | wo |
|---|---|---|
| Eimer-Test bei offenem Hahn überschätzt (hoch) | Wasser bei 3,5 bar: gedrosselt messen oder aus Ruhedruck schätzen; ohne Druck 50 %; Beispiel 14 statt 24 l/min, 4 statt 2 Rasen-Zonen | E, 2.1, 3.3, 8 |
| Kategorie 5 nicht eingeplant (hoch) | Quelle „trennstation“ mit Pumpe; nutzbar = min(Pumpe, Nachlauf); Hinweis, Teileliste, F2, AVBWasserV § 12 | E, Q, 2.1, 3.6, F2 |
| Leiste in den Skizzen höher als heute (hoch) | gestrafft und gemessen; Umschalter im Kopf; quer Knöpfe neben Text; Höchstmaße als Zahlen | M, 3.10, Skizzen 1–3, 8–10 |
| 3-bar-Vorgabe, „unter 2 bar“ (mittel) | Fließdruck je Typ am Hahn; keine stille Annahme; Typwahl nach Druck | E, 3.1, 3.8 |
| Typwahl ohne Blick aufs Wasser (mittel) | Rotordüse Regelfall ab 2,5 m (kurz ab 1,8 m); Sprühregner nur klein, verwinkelt, wenn Boden und Druck sie tragen; Getrieberegner nur, wenn einer allein passt; Durchgänge aus der Gabe | 3.3, 3.8, 4 |
| Bedarf der Beete widersprüchlich (mittel, zweimal) | Bedarf je Beet (`beete`, Schild im Beet); Beispiel 7 Zonen | B, D, 2.1, 3.4, 8 |
| `hauptrichtungen` in Bildpunkten (mittel) | eigene Hauptrichtung in Metern in W1 | 3.0, 3.1, 4 |
| Einstieg und Ruhe fehlten; kein Rasen im Plan; „Hahn schafft 24“; „trocken“ geschönt; F3, F6 geschönt; Sonnen-Zeitraum; stille Änderungen (mittel) | Skizze 8; Voraussetzungen vor dem Vorschlag, Fehlertexte; immer „nutzbar“; ehrliche Texte; Zeitraum „Sommer“; Hinweiszeile bei Änderungen am Bestand | H, R, T2, 3.7, Entwurf, Fragen |
| Übergänge, Wochenplan, Tropfrohr, Frost, Brunnen, Schnittstellen zu Schritt 5, `meterNetz`, kleine Angaben, Einheiten, Gestaltung, Etiketten, „Prüfen“ (niedrig) | eingearbeitet (Abstimmen, längste Lücke, Rate aus Rohrlänge, Deckel in l je m, Rohr auf dem Flurstück, Winter-Text, Brunnen-Hinweise, `flaecheSonne`, `meterNetz` nachgebaut, Rundung, Skizzen, Platzregeln X, „Wasserkarte“) | J, Q, T2, T3, T10, X, 3.x |

---

## 1 Entscheidungen

### 1.1 Fragen an die Nutzerin (offen – `fragen.md`)

| | Frage | Empfehlung | Folge im Bau (Empfehlung) | Folge der anderen Antworten |
|---|---|---|---|---|
| F1 | Wo planen? | Ebene im Editor, Ergebnis in „Plan ansehen“ – trägt nur mit der gestrafften Leiste (3.10) | W10 (Ebene: `bewaesserungsebene.js`, `bewaesserungskarte.js`), W11 (Thema) | b: Bearbeiten in der Planansicht (Griffe, Verlauf, Speichern dort neu – eigener Entwurf, großer Bau); c: eigene Seite mit eigener Karte (doppelt zum Editor) |
| F2 | Welche Anlage? | fest verlegt + Tropfrohr; am Trinkwasser mit Trennstation; Schlauch später | `anlage: "fest"`; Quelle `trennstation`; Teileliste mit Trennstation, Ventilen, Steuergerät, PE-Rohr | b/c: `anlage: "schlauch"` – Zone = Stellung eines mobilen Regners, keine Leitungen/Ventile, Teileliste: Schlauch, Verteiler, Bewässerungscomputer, Sicherung am Hahn nach Installateur; Texte und Tests doppelt |
| F3 | Wer setzt die Regner? | Gesamtvorschlag, dann anpassen (für Rechtecke erprobt, für verwinkelte erst in einer Probe) | W8 `regnervorschlag.js` in „Jetzt“; ein Verlaufsschritt; Vorschlag erst im Arbeitsspeicher (T4) | b: W8 entfällt vorerst (nur `sektorAmRand` beim Setzen); c: Prüf-Karte je Regner – nicht empfohlen |
| F4 | Darstellung? | A Leitungsplan + „Alle Zonen ▾“ + Umschalter „Wasserkarte“ (C) | W11: `planblatt.js` Zeichen, Muster, Hervorheben, Wasserkarte | b: Zonen-Menü ohne „Alle“; c: Zonenfarben – fällt in Z12 ab vier Farben durch |
| F5 | Wetter? | feste Werte, normal und Hitze | `STANDARD.et0`, Umschalter im Gießplan | b: eigener Entwurf (Dienst, Datenschutz, Lizenz); c: W3-Gießplan entfällt (Bedarf bleibt für die Zonen) |
| F6 | Welcher Garten? | der geplante, wenn sie umgestalten will (Zielbild); sonst der heutige | b: `bezug: "geplant"`, Einbau nach der Gartenplanung (Varianten); W1–W8 bleiben gleich | a: `bezug: "plan"`, Einbau wie oben; nach einem Umbau „passt nicht mehr“ und neu vorschlagen |

### 1.2 Offene technische Entscheidungen (mit Empfehlung)

- **T1 – Name des Themas:** (a) überall **„Bewässerung“** (**Empfehlung**:
  „Wasser“ heißt in der Flächenbilanz die Gruppe des Pools, `typen.js`
  GRUPPEN); (b) „Wasser“.
- **T2 – Sonne je Zone:** (a) **an der Zone gespeichert** (`sonne`,
  `sonneQuelle`), vorbelegt aus dem Sonnenplan von Schritt 5 für den
  Zeitraum **„sommer“ (Juni und Juli)** – nicht „Gartenjahr“: gegossen wird
  im Hochsommer, und Schritt 5 nennt selbst Stellen, die übers Gartenjahr
  halbschattig, im Sommer aber sonnig sind (4,5 h gegen 7 h – mit dem
  Gartenjahr plante der Gießplan dort 20 % zu wenig). Schnittstelle (neu,
  mit Schritt 5 abzustimmen): **`flaecheSonne(ergebnis, raster, maske,
  zeitraum)`** → `{ mittel, stufe, anteile }` für eine beliebige Maske auf
  dem 0,5-m-Raster – denn `objektSonne` gibt für Linien `null`; die Hecke
  wird als Fläche (Länge × Breite) übergeben. Gerechnet wird beim Knopf
  „Sonne aus dem Sonnenplan“ in der Bewässerungs-Karte mit dem Worker von
  Schritt 5 (`sonnenlauf.js`, braucht beim ersten Mal das Höhenmodell) oder
  aus einem Ergebnis dieser Sitzung („Plan ansehen“ → Sonne). Ohne beides
  „sonnig“ mit Hinweis. (**Empfehlung**); (b) bei jedem Öffnen neu rechnen.
- **T3 – Boden:** (a) **`garten.standort.boden.eigene = { art, quelle:
  "fingerprobe" | "karte", am }`** – dieselbe Form, die Schritt 5 für F4 b
  vorsieht; „karte“ heißt: die Nutzerin hat die Bodenkarte bestätigt
  („Stimmt so“). Bis dahin die Karte der Sitzung, ohne beides „Lehm“ mit
  Hinweis (**Empfehlung**; die Form jetzt mit Schritt 5 festschreiben);
  (b) nur die Karte je Sitzung.
- **T4 – Vorschlag speichern?** (a) **Nein** – bis „Übernehmen“ nur im
  Arbeitsspeicher; nach dem Neuladen ein Tipp, und er ist wieder da
  (**Empfehlung**); (b) speichern wie die Vorschläge von Schritt 2.
- **T5 – Bezug der Wasserkarte:** (a) Verhältnis zum **Median** der
  Zielzellen je Rasen, Flecken unter 1 m² geglättet (**Empfehlung**);
  (b) zum Mittel.
- **T6 – Leitungen:** (a) **automatisch je Zone** (`auto: true`), neu
  gerechnet beim Loslassen; ändert die Nutzerin eine Leitung, bleibt die
  ganze Zone von Hand (**Empfehlung**); (b) nur von Hand.
- **T7 – Gießfenster:** (a) 4 bis 8 Uhr, änderbar (**Empfehlung**; UBA:
  früh morgens); (b) fest.
- **T8 – Wurfweite kürzen:** (a) höchstens 0,5 m über die Zielfläche, um
  höchstens 25 % (**Empfehlung**; Rechenprobe: 6 von 12 Regnern auf
  6,3 m, daneben 0,1 % statt 1,0 %); (b) nie kürzen.
- **T9 – Formatnummer:** (a) ein **gemeinsames Format 7** für
  `bewaesserung` und `standort.boden.eigene`, wenn die eigene Bodenprobe
  mit der Bewässerung kommt (**Empfehlung**); (b) 7 und 8, wenn Schritt 5
  die eigene Probe vorher bringt – dann vergibt, wer zuerst live geht, die 7.
- **T10 – Name der Prüf-Ansicht:** (a) **„Wasserkarte“** als eigener
  Umschalter im Kopf des Themas (**Empfehlung**: „Prüfen“ öffnet im Blatt
  schon die Prüf-Karte der offenen Vorschläge und schließt das Blatt –
  zwei „Prüfen“ mit verschiedener Wirkung auf einem Bildschirm; im Menü
  der Zonen sucht niemand eine Karte); (b) Eintrag „Wasserkarte“ im
  Themen-Menü.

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
  aktuellen Plan (Zielmasken, W2). Auch der **Bedarf eines Beets** hängt an
  einem Lage-Punkt (`beete: [{ ort, bedarf }]`): Er gilt für das Beet, in
  dem der Punkt liegt. Grund: Der Rest-Rasen ändert sich mit jedem Strich,
  „Rasen in Stücken“ und übernommene Vorschläge bekommen neue Kennungen.
  Verschiebt die Nutzerin ein Beet, meldet W2 „Tropfrohr liegt nicht mehr
  im Beet“ (und R).
- **C – Sektor als Richtung und Winkel.** `richtung` = Mitte des Sektors
  in Grad ab **geografisch Nord im Uhrzeigersinn** (0 = Nord, 90 = Ost),
  `winkel` = Öffnung (1–360). Auf der Karte zeichnet `teilForm` über ein
  Meter-Netz um einen Bezugspunkt – **`meterNetz` wird in W1 nachgebaut**
  (drei Zeilen über `meterJeGrad` aus `messen.js`, wie schon in
  `vorschlaege.js`), denn `formen.js` exportiert es nicht und bleibt in
  W1–W8 unverändert. Im UTM-Raster (W2) kommt die Nordabweichung dazu –
  dieselbe Rechnung und dasselbe Vorzeichen wie Schritt 5, Festlegung E
  (Aachen 2,26°, Höxter −0,30°).
- **D – Zonen als Eigenschaft der Teile, Bedarf am Ziel.** Jedes Regner- und
  Tropfrohr-Teil trägt `zone`; eine kleine Liste hält je Zone Name, Quelle,
  Sonne, Mulch, Sommerruhe. Der **Bedarf** sitzt am Ziel: Rasen →
  „rasen“, Hecke → „mittel“, Beet → aus `beete` (Vorgabe „mittel“ =
  Stauden, mit Hinweis; heißt das Beet „Gemüse …“ oder „Hochbeet …“,
  „durstig“). Der Bedarf einer Zone ergibt sich aus ihren Zielen; bei
  gemischten gilt der höhere (WUCOLS) mit Hinweis. Von Hand überschreibbar
  (`bedarfSelbst`). `objekte` bleibt unberührt (kein Untertyp am Beet).
  Grund: Hydrozonen nach Bedarf und Lage (EPA WaterSense, SWFWMD, UC); der
  Bedarf wirkt mit Faktor 2 bis 4 auf den Gießplan und muss abgefragt
  werden.
- **E – Wasser bei Betriebsdruck, offen und nachvollziehbar.**
  - **Gemessen wird bei dem Druck, den die Regner brauchen.** Fließdruck am
    Hahn = Druck an der Düse + rund 0,7 bar für Ventil, Rohr und
    Rückflusssicherung (DVS: 2,8 + 0,7 bar bei Rotordüsen): Rotordüse und
    Getrieberegner 3,5 bar, Sprühregner und Streifendüse 2,8 bar,
    Tropfrohr 1,5 bar (Annahme) – `STANDARD.druckAmHahnBar`.
  - **Messung, Weg 1 (genau):** Messgerät aus Manometer und kleinem Hahn,
    gedrosselt auf 3,5 bar, dann der Eimer (DVS, LWG: „Durchfluss in
    Abhängigkeit vom Fließdruck messen“) → das ist das nutzbare Wasser.
  - **Weg 2 (Eimer offen + Ruhedruck):** Q(p) = Q_offen · √((p_ruhe − p) ÷
    p_ruhe) – **Annahme**: Die Verluste vor dem Hahn wachsen mit Q², bei
    offenem Hahn bleibt am Auslauf kein Druck. Allgemein mit einer Messung
    bei p_m: Q(p) = Q_m · √((p_ruhe − p) ÷ (p_ruhe − p_m)).
  - **Weg 3 (nur Eimer offen):** 50 % (grob – das entspricht etwa 4,7 bar
    Ruhedruck; bei 4 bar wären es 35 %, bei 5 bar 55 %), mit Hinweis
    „Druck unbekannt – vor dem Kauf messen“. **Ohne Messung:** 12 l/min
    (die Hälfte von rund 25 l/min am Gartenhahn, Annahme), „geschätzt“.
  - **Pumpe** (Trennstation, Zisterne, Brunnen): Fördermenge bei 3,5 bar
    (Kennlinie, Datenblatt). **Trennstation:** nutzbar = min(Pumpe,
    Nachlauf); den Nachlauf des Behälters schätzt der Eimer-Test bei
    offenem Hahn an derselben Leitung (Annahme; Hersteller: die
    Dauerleistung hängt vom Zulauf ab).
  - **Keine weitere Reserve:** Die Verluste stecken in den 3,5 bar. Die
    frühere Regel „80 % des Eimer-Tests (Hunter: 20 %)“ entfällt – sie ist
    unbelegt und setzte 9,7 bar Ruhedruck voraus.
  - **Immer beides zeigen:** „30 l/min offen · nutzbar 14“ und woher die 14
    kommen; nie „der Hahn schafft 14“ (andere-planer: der DVS-Planer senkte
    einen Durchfluss still, der Nutzer war verwirrt).
  - Regner mit **angeglichenen Düsen**: Q(voll) = PR(Typ) × R², Q = Q(voll)
    × Winkel/360 (Rain Bird: PR = Q ÷ Abstand²). Eine eigene Düsenangabe
    (`durchflussLh`) geht vor. Tropfrohr: Q = Länge ÷ Tropferabstand ×
    l/h je Tropfer.
- **F – Verteilprofil „Dreieck“ (Annahme).** p(d) = p0 · (1 − d/R) im
  Sektor, p0 = 3Q ÷ (Winkel/360 · πR²). Rechteck-Regner gleichmäßig.
  Gegenprobe: Kopf an Kopf 0 % trocken, Wurfweite 0,7 × Abstand rund 11 %
  „kaum“; die Gleichmäßigkeit liegt mit 0,93–0,96 über echten Anlagen –
  darum **keine DU-Zahl**, „trocken“ mit „etwa“, Bechertest im Text.
- **G – Raster 0,25 m** auf festem UTM-Gitter (wie `hoehen.js`: Index
  `y · spalten + x`, Zeile 0 im Norden); bis 1 Mio. Zellen, darüber 0,5 m.
  Vier Zellen je Sonnenzelle aus Schritt 5.
- **H – Ziele aus dem Plan:** je Zelle das **oberste** Objekt nach `rang`
  (wie die Flächenbilanz). Ziel „rasen“ (auch Rest-Rasen, Rasen in
  Stücken), „beet“, „hecke“ (Länge × `breite`, sonst 0,8 m).
  Nicht-Ziele: befestigt, bebaut, Pool, außerhalb der Flurstücke
  („Nachbar“). Baumkronen ändern das Ziel nicht. **Offene Vorschläge zählen
  nicht.** **Voraussetzungen vor dem Vorschlag** (Fund „noch kein Rasen“):
  „noch offen“ über 20 m² → Frage nach Rasen (Knopf führt zu „Restfläche
  als Rasen“ im Bestand); offene Vorschläge → Hinweis mit „Prüfen“; Beete
  ohne Bedarf → Schilder im Beet; gar kein Ziel → Fehler „keine-ziele“ mit
  Text (3.7).
- **I – Gießplan je Trockenwoche.** ET0 normal 3,5, Hitze 5,5 mm am Tag
  (Annahme, abgestimmt auf die Richtwerte der Ratgeber – das ist eine
  Einstellung, keine Bestätigung); ohne Regen. Grund: Im NRW-Mittel ist der
  Sommer fast ausgeglichen (Klimaatlas NRW, klimatische Wasserbilanz – die
  Methode ist belegt, die Zahl −27 mm noch nicht), gegossen wird in
  Trockenphasen.
- **J – Rhythmen und längste Lücke.** 1 × je Woche (Lücke 7), 2 × je Woche
  (Mo/Do: Lücken 3 und 4 → geprüft wird 4), alle 2 Tage (als **Intervall**
  am Steuergerät, 7 Termine in 14 Tagen, Lücke 2), täglich. Gewählt wird
  der seltenste Rhythmus, dessen **längste Lücke** der Speicher trägt
  (td × Lücke ≤ Gabe höchstens); die Gabe deckt die Woche im Mittel
  (td × 7 ÷ Termine). Die Liter kommen aus den **tatsächlichen Terminen**
  des Wochenplans (über zwei Wochen gemittelt). Passt ein Morgen nicht ins
  Gießfenster, bekommt die Zone mit der längsten Einzelgabe den
  nächstkürzeren Rhythmus (halbe Gabe, doppelt so oft); was dann noch nicht
  passt, meldet „Passt nicht in den Morgen“.
- **K – Prüfen über die Abdeckung, nicht über Abstände.** Das Urteil
  „Lücke“ kommt aus dem Raster (W2); Abstände stehen beim Ziehen nur als
  Maß-Etiketten da.
- **L – Griffe am Regner** (wie die Griffe der Objekte):
  - die **Pille** am Kopf verschiebt (sie ist das Etikett, „Rotordüse ·
    6,3 m · 230°“, und rückt in den Bildrand herein); ausgewählt wird über
    den Kopf (bis 22 px Fang am Finger, Annahme), nicht über die Wurffläche;
  - der **Bogengriff** (Wurfweite und Richtung) – weiß mit dunkelgrünem
    Rand wie `.ed-griff--radius` – sitzt **20° neben der Mitte**, die
    **Winkelgriffe** – weiß mit grünem Rand wie `.ed-griff` – bei **60 %**
    der Wurfweite;
  - Schnellknöpfe **¼ ½ ¾ ○** **an Stelle des Typ-Felds**, daneben die
    Zone; der Typ steht im Menü „Mehr“; hervorgehoben ist ein Schnellknopf
    nur, wenn der Winkel genau so ist;
  - ein Griff folgt dem Finger erst ab etwa 8 Bildpunkten, der Maus ab 3.
- **M – Die Ebene ersetzt, statt anzuhängen – mit Höchstmaßen.** Der
  Umschalter ist ein Knopf im **Kopf der Karte oben** („Bewässerung“; am
  iPhone SE, wenn der Kopf schmaler als 360 px ist, nur ein Tropfen mit
  Namen für Vorlese-Programme; in der Ebene „Bestand“). Die Typenreihe
  zeigt die BW-Typen, die Flächenbilanz weicht der Bewässerungs-Karte.
  **Höchstmaß der Leiste** = die höchste gemessene Leiste von heute
  derselben Sorte: Ruhe, Wasser, Vorschlag ≤ **255 px** (iPhone 13) bzw.
  **271 px** (iPhone SE), quer ≤ **149** bzw. **194 px**; Anpassen ≤
  **228** bzw. **276 px**, quer ≤ **199 px**. Gehalten durch: Hilfetext nur
  beim ersten Mal (an Stelle eines Hinweises), Eimer-Test in einer Zeile,
  Schnellknöpfe an Stelle des Typ-Felds, **Zonenliste mit fester Höhe**
  (drei Zeilen, „alle n ›“), höchstens ein Hinweis im Kasten („Außerdem: …
  ›“), quer die Knöpfe neben dem Text (Polster 12 statt 16 px, wie die
  Prüf-Karte quer). `platzFuerLeiste` misst mit `LAENGSTE_TEXTE` (W7).
  Nachweis: Abschnitt 3.10.
- **N – Alle Texte in `bewaesserungstexte.js`** samt `LAENGSTE_TEXTE`.
- **O – Datenfarben** (Teil „darstellung“, geprüft wie Z12): Tinte
  `#1b64be`, Rand der Wurfkreise `#338ced`, Schraffur `#6aabf1`;
  Wasserkarte fünf Stufen: kaum `#b4521a` (45°, dicht), zu wenig `#e8975a`
  (45°, weit), passt ohne Farbe, mehr `#6aabf1` (135°, weit), viel zu viel
  `#1b64be` (135°, dicht). **Zonen über Nummern und Hervorheben, nie über
  Farbe.** **Text trägt nie eine Datenfarbe** – Etiketten der Hinweise in
  Text-Grau, die Farbe nur im Rand oder Zeichen; ein grüner Rand heißt
  „an“ oder „gewählt“ (wie `.chip.is-active`), sonst nichts.
- **P – Herstellerneutral:** Typen mit Bereichen, keine Marken, keine
  Preise, kein Katalog. Marken höchstens als Beispiel in Kommentaren.
- **Q – Recht und Winter vorsichtig** (Sätze mit Verweis, vor der
  Veröffentlichung mit einem Fachmann abstimmen; die Quellen sind uneinig
  und zum Teil von Anbietern):
  - **Trinkwasser:** Eine fest verlegte Anlage mit Regnern im Boden gilt
    nach mehreren Fachquellen als **Kategorie 5** (DIN EN 1717,
    DIN 1988-100) – dann genügt kein Rückflussverhinderer und kein
    Systemtrenner, nötig ist ein **freier Auslauf** (Trennstation mit
    Behälter und Pumpe). Errichten und wesentlich verändern dürfen die
    Hausinstallation nur der Versorger oder ein **eingetragenes
    Installationsunternehmen** (§ 12 AVBWasserV). Text: „Fest an der
    Trinkwasserleitung braucht es vermutlich eine Trennstation mit Pumpe
    (Kategorie 5) – bitte mit dem Installateur klären.“
  - **Regenwasser:** keine Verbindung zum Trinkwasser, Zapfstellen
    kennzeichnen; wird Regen- oder Brunnenwasser im Haus genutzt
    (Nichttrinkwasseranlage), dem Gesundheitsamt anzeigen (TrinkwV 2023
    § 12).
  - **Brunnen:** den Bau vorher bei der Unteren Wasserbehörde anzeigen
    (Erdaufschluss, § 49 WHG; Merkblätter: einen Monat bzw. vier Wochen
    vorher); Wasser auf Eisen und Mangan prüfen lassen – schon wenig davon
    verstopft Tropfrohre, ein Siebfilter hält es nicht auf; sonst eine
    Enteisenung.
  - **Dürre-Verfügungen** der Kommune: nur ein Satz.
  - **Frost:** „Vor dem ersten Frost: Absperrung im Haus zu, die Leitungen
    an den tiefsten Punkten leeren oder ausblasen (Druckluft höchstens etwa
    3 bar).“ Die tiefsten Punkte kennt Grünriss nicht (kein Geländemodell)
    – „vor Ort festlegen“, keine Stückzahl.
- **R – Nichts still:** keine stillen Korrekturen, kein stilles Weglassen.
  Ein Regner, der aufs Haus spritzt, bleibt und bekommt einen Hinweis.
  **Änderungen am Bestand,** die Teile der Bewässerung betreffen (Ziel
  verschoben, Tropfrohr nicht mehr im Beet, Zone über nutzbar, Teil
  außerhalb), zeigen im Bestand eine Hinweiszeile in der Leiste („Die
  Bewässerung passt nicht mehr ganz – in „Bewässerung“ ansehen.“ – an Stelle
  des Hinweises, keine neue Zeile), dieselbe Warnung im Kopf des Themas
  „Bewässerung“ und über Gießplan und Teileliste.
- **S – Nachladen:** Die Bausteine kommen erst beim ersten Umschalten
  (`import()`), wie Schritt 5, Festlegung V.
- **U – Verlauf:** `planAlsText` umfasst `bewaesserung`; Vorschlag
  übernehmen = ein Schritt; ein Zug an einem Griff = ein Schritt
  (`fasseZusammenSeit`); „Rückgängig“ wechselt in die Ebene, in der die
  Änderung war.
- **V – Gespeichert wird wie heute** über `fuehreNach`. Der Vorschlag
  selbst nicht (T4).
- **W – Muster statt rough.js-Füllung** für Schraffuren und Tropfpunkte im
  Blatt; keine SVG-Filter.
- **X – Etiketten der Hinweise** („trocken · etwa 10 m²“, „Weg wird nass ·
  etwa 15 m²“, „beim Nachbarn · etwa 2 m²“): dieselben Regeln wie die
  Etiketten der Objekte (nie unter Leiste, runden Knöpfen oder Bilanz;
  ragt eines über den Bildrand, rückt es herein), dazu: **nie unter einem
  Griff**, **nah an der betroffenen Stelle** (am Rand der Maske, der Mitte
  der Leiste abgewandt), m² auf 5 gerundet mit „etwa“. Prüfung in W13.

---

## 2 Datenmodell und Speicherformat (Format 7)

### 2.1 Das Feld `bewaesserung`

```
bewaesserung: {
  bezug: "plan",                     // "geplant" mit der Gartenplanung (F6 b)
  anlage: "fest",                    // F2; "schlauch" erst mit F2 b/c
  giessen?: { fensterVon: 4, fensterBis: 8 },          // T7, Stunden
  quellen: [{
    id, art: "hahn" | "trennstation" | "zisterne" | "brunnen",
    ort: [lng, lat], name?,
    eimer?: { liter, sekunden, beiBar },   // beiBar: Fließdruck bei der Messung, 0 = Hahn ganz offen
    ruhedruckBar?,                   // Manometer bei geschlossenem Auslauf oder Auskunft des Versorgers
    pumpe?: { lMinBei35 },           // Trennstation, Zisterne, Brunnen: Fördermenge bei 3,5 bar
    nachspeisungLMin?,               // Trennstation: Nachlauf des Behälters (sonst ≈ eimer offen)
    volumenL?,                       // Zisterne, Regentonne: 50–100.000
    am?                              // Datum der Messung "2027-06-12"
  }],
  beete: [{ ort: [lng, lat], bedarf: "durstig" | "mittel" | "genuegsam" }],   // D, B
  zonen: [{
    id, nr, name?, quelle,
    bedarfSelbst?: "rasen" | "durstig" | "mittel" | "genuegsam",   // sonst aus den Zielen
    sonne: "sonnig" | "halbschattig" | "schattig",
    sonneQuelle?: "gerechnet" | "selbst",
    mulch?: true, sommerruhe?: true,
    laufzeitMin?                     // eigene Laufzeit, überschreibt die Rechnung
  }],
  teile: [
    { id, art: "regner", typ: "spruehregner" | "rotorduese" | "rotordueseKurz" | "getrieberegner",
      zone, ort, wurfweite, richtung, winkel, regenrateMmH?, durchflussLh?, auto? },
    { id, art: "regner", typ: "streifenduese" | "viereckregner",
      zone, ort, rechteck: { laenge, breite, drehung, anker: "mitte" | "ende" | "seite" }, durchflussLh?, auto? },
    { id, art: "tropfrohr", zone, coords, tropferAbstand, tropferLh, auto? },
    { id, art: "leitung", zone /* null = Hauptleitung */, coords, durchmesserMm, auto },
    { id, art: "ventilkasten", ort },
    { id, art: "steuergeraet", ort }      // Ort: ein Tipp im Ablauf, Vorgabe am Haus
  ]
}
standort: { boden: { eigene: { art: "sand" | "lehmsand" | "schluff" | "lehm" | "ton" | "moor",
                               quelle: "fingerprobe" | "karte", am } } }   // T3, mit Schritt 5
```

- `ort` und `coords` in [Länge, Breite] wie die Objekte; Längen in Metern,
  Winkel in Grad. Der frühere Wert `druckBar` (Ruhe- oder Fließdruck?)
  entfällt: `eimer.beiBar` ist der Fließdruck bei der Messung,
  `ruhedruckBar` der Druck ohne Fluss.
- `nutzbar` wird nicht gespeichert, sondern aus der Quelle gerechnet (E).
- `auto: true` heißt „vom Vorschlag, unverändert“. Wird ein Teil angefasst,
  fällt `auto` weg.
- `art` „moor“ kommt aus der Bodenkarte; gerechnet wird wie Lehm (Annahme,
  mit Hinweis).

### 2.2 Grenzen beim Lesen (`bereinigeBewaesserung`, W1)

| Wert | Grenze | Grund |
|---|---|---|
| Teile / Zonen / Quellen / Beete | 500 / 24 / 4 / 200 | ein 100-m-Garten hat rund 200 Regner; Steuergeräte 4–24 Stationen |
| Punkte je Linie | 1.000 | wie die Objekte |
| Wurfweite | 0,5–30 m | |
| Winkel | 1–360° | |
| Eimer | 1–100 l, 1–600 s; `beiBar` 0–10 | |
| Ruhedruck | 0,5–10 bar | |
| Pumpe, Nachspeisung | 1–500 l/min | |
| Durchfluss eines Teils | bis 10.000 l/h | |
| Tropferabstand / l/h je Tropfer | 0,1–1 m / 0,5–25 l/h | |
| Rechteck | Seiten 0,5–30 m | |
| Namen | 40 Zeichen | wie `OBJEKTNAME_MAX` |

- Unlesbare **Teile** und **Zonen** werden gemeldet wie verworfene Objekte
  (`verworfen`); ein Teil mit unbekannter Zone verliert nur die Zone
  (Hinweis „ohne Zone“). Ein Beet-Eintrag ohne Beet an seiner Stelle bleibt
  (das Beet kann gerade verschoben sein) und wird nicht angezeigt.
- Unbekannte Felder fallen weg; eine Zone ohne Teile bleibt.

### 2.3 Was sonst mitkommt

- **Version 7** (T9), wenn Format 6 (Schritt 4) dann veröffentlicht ist.
  Eine Fassung mit Format 6 ließe das Feld beim Speichern still fallen;
  einen Garten mit 7 lehnt sie beim Öffnen ab.
- Die Datei von „Als Datei sichern“ hat dieselbe Form.
- `setzeFlurstuecke` lässt `bewaesserung` stehen; was danach außerhalb
  liegt, bekommt einen Hinweis.
- Größe: üblicher Plan rund 10 KB; 50 Verlaufsschritte rund 0,5 MB.
- In der Liste „Meine Gärten“ ändert sich nichts.

---

## 3 Bausteine und Schnittstellen (nur Rechnen)

### 3.0 Gemeinsames

- Alles in W1–W8 ist reines Rechnen ohne Karte und Oberfläche,
  Einheitstests in Node ohne Netz. Code und Kommentare deutsch; Typed
  Arrays, wo Raster sind (Worker-tauglich).
- **UTM** = EPSG:25832, über `nachUtm`/`nachLngLat` aus `messen.js`.
  **Winkel** ab geografisch Nord im Uhrzeigersinn; im Raster mit
  Nordabweichung.
- **Wiederverwendet:** `drehe`, `rechteckAus`, `istRechteck` (`formen.js`);
  `nachUtm`, `nachLngLat`, `meterJeGrad`, `kreisRing`, `linienLaenge`,
  `objektFlaeche` (`messen.js`); `fasseZusammenSeit` (`verlauf.js`);
  `TYPEN`, `rangVon` (`typen.js`); später `fuelleRinge`, `flaechenFormen`,
  `vereinfache` (`umriss.js`, Schritt 4).
- **Nicht** wiederverwendet (Funde der Prüfung): `meterNetz` (in
  `formen.js` nicht exportiert – W1 baut es nach) und `hauptrichtungen`
  (rechnet mit Schwellen in Bildpunkten – eine Seite zählt erst ab 12, alle
  zusammen ab 40; in Metern findet sie bei Beeten unter 12 m keine
  Richtung: ein 5 × 3-m-Beet, 30° gedreht, ergibt 0°). W1 bringt eine
  eigene **`hauptrichtungM`** in Metern.
- Bestehende Dateien bleiben in W1–W8 unverändert – Ausnahme
  `package.json` (neue Tests in `npm test`).
- **Fehler** mit Grund: `BewaesserungsFehler` mit `"kein-grundstueck"`,
  `"keine-ziele"`, `"zu-gross"` (über 1 Mio. Zellen auch bei 0,5 m, also
  über etwa 500 m je Seite) – die Texte in W7.

### 3.1 W1 – `src/bewaesserung.js`: Typen, Modell, Formen

`BW_TYPEN` (alle Werte „typisch“, keine Produkte):

| Typ | Name | Form | Wurfweite (Vorschlag bis) | Winkel | Regenrate | DU | Druck an der Düse → am Hahn | Quelle |
|---|---|---|---|---|---|---|---|---|
| `spruehregner` | Sprühregner | Sektor | 1,5–5 m (4,5) | 40–360° | 40 mm/h (25–50) | 0,55 | 2,1 → 2,8 bar | aqua-naturale, Rain Bird, OSU (30 psi) |
| `rotorduese` | Rotordüse | Sektor | 2,5–10,7 m (7,5) | 45–360° | 10 mm/h | 0,70 | 2,8 → 3,5 bar | Hunter MP Rotator (Datenblatt), DVS |
| `rotordueseKurz` | Rotordüse kurz | Sektor | 1,8–3,5 m | 45–360° | 20 mm/h | 0,70 | 2,8 → 3,5 bar | Hunter MP800 (Suchauszug) |
| `getrieberegner` | Getrieberegner | Sektor | 5–15 m (10) | 40–360° | 13 mm/h (10–20, Annahme) | 0,70 | 2,8 (1,7–4,5) → 3,5 bar (Annahme) | Händlerangaben, Hunter PGJ |
| `streifenduese` | Streifendüse | Rechteck | 1,2 × 4,6 m (Ende), 1,2 × 9,2 m (Seite, Mitte) | – | 40 mm/h (Annahme) | 0,55 | 2,1 → 2,8 bar | Rain Bird 15EST/SST/CST |
| `viereckregner` | Viereckregner | Rechteck | 3 × 3 bis 18 × 16 m | – | 22 mm/h | 0,60 (Annahme) | 2–4 bar | nur F2 b/c |
| `tropfrohr` | Tropfrohr | Linie | – | – | 1,6 l/h je Tropfer, alle 0,33 m (4,85 l/h je m) | 0,85 (Annahme) | 1,0 → 1,5 bar (Annahme) | DVS, Händlerangaben |

Weitere Werte in `STANDARD`: `tropfStrangHoechstensM` 80 (Annahme),
`druckAmHahnBar` (Spalte „am Hahn“; ersetzt die frühere stille Annahme
`druckAnnahmeBar` 3), `fangKopfPx` 22, `schenkelAnteil` 0,6,
`bogenGriffVersatzGrad` 20, `winkelRaster` 5.

Funktionen:

- `neuesTeil(art, { typ, ort, zone, … }, s)`, `bereinigeBewaesserung(roh)`
  → `{ bewaesserung, verworfen }`, `bereinigeStandort(roh)`.
- `meterNetz(bezug)` → `{ zuMeter, zuGrad }` (nachgebaut, C).
- `hauptrichtungM(ringUtm)` → Grad (−45 … 45): **längengewichtete
  Kantenrichtung modulo 90°** (Mittel von cos 4θ, sin 4θ). Probe: 5 × 3-m-
  Beet bei 0°, 17°, 30°, 45° genau (`formen.js`: 0° bei 17°, 30°, 45°).
- `teilForm(teil)` → Ring bzw. Linie in [Länge, Breite].
- `regnerDurchflussLh(teil, s)` (E), `tropfDurchflussLh(teil)`,
  `regenrateMmH(teil, s)`.
- `sektorAmRand(ortUtm, zielRingeUtm, s)` → `{ richtung, winkel }`.
- `etikettText(teil, s)` → „Rotordüse · 6,3 m · 230°“, „Tropfrohr · 59 m“.
- `griffPunkte(teil, s)` → `{ kopf, bogen, schenkel: [a, b] }` (L).

### 3.2 W2 – `src/abdeckung.js`: Raster, Niederschlag, Kennzahlen

| `STANDARD` | Wert | Grund |
|---|---|---|
| `zelleM` / `zelleGrobM` | 0,25 / 0,5 | G |
| `maxZellen` | 1.000.000 | Speicher unter 10 MB, Rechenzeit |
| `stufen` | `[0.5, 0.8, 1.25, 1.6]` | kaum / zu wenig / passt / mehr / viel zu viel |
| `bezug` | `"median"` | T5 |
| `glaettenM2` | 1 | wie Schritt 5, Festlegung L |
| `lueckeHinweisM2` | 1 | kleinere „kaum“-Flecken kein Hinweis (Annahme) |
| `uebersprueheHinweisM2` | `{ bebaut: 0.5, nachbar: 0.5, pool: 0.5, befestigt: 2 }` | Annahme |
| `nassAbMmH` | 0,5 | Annahme |
| `tropfSeitlichM` | 0,3 | Annahme |
| `heckeBreiteM` | 0,8 | Hecke ohne `breite` |
| `uebergangM` / `uebergangFehltAb` | 1 / 0,10 | Übergang = Zellen bis 1 m beiderseits einer Zonengrenze; Hinweis, wenn dort im Mittel mehr als 10 % des Wochensolls fehlen |

Funktionen:

- `zielRaster(garten, { zelleM, beete }, s)` → `{ spalten, zeilen, west,
  nord, zelleM, ziel: Uint8Array (0 frei, 1 rasen, 2 beet, 3 hecke, 4
  befestigt, 5 bebaut, 6 pool, 7 nachbar), bedarfJeBeet, drehung }`.
- `niederschlag(raster, regner, s)` → `Float32Array` mm/h je Zelle (F).
- `zonenFelder(raster, regner, zonen, s)` → je Zone ein Feld (nur
  Rasen-Zonen; für Abstimmen und Übergänge, W3/W4) und **Zielzellen einer
  Zone** = die Rasenzellen, deren Wasser vor allem (mehr als aus jeder
  anderen Zone) aus dieser Zone kommt.
- `zieheRegner(raster, feld, alt, neu, s)` – nur der Kasten der beiden
  Lagen neu.
- `kennzahlen(raster, feld, zonen, s)` → je Zone und Ziel `{ zielM2,
  erreichtAnteil, stufenM2, mittelMmH, medianMmH, uebersprueht }`.
- `tropfAbdeckung(raster, tropfrohre, s)`; „Tropfrohr liegt nicht mehr im
  Beet“ unter 50 % (Annahme).
- `hinweisMasken(raster, feld, s)` → Masken „trocken“ (**nur** die Stufe
  „kaum“), „nass daneben“; Umrisse in W9/W10 mit `flaechenFormen`.

### 3.3 W3 – `src/wasserbedarf.js`: Wasser, Bedarf, Gabe, Rhythmus, Laufzeit

| `STANDARD` | Wert | Grund |
|---|---|---|
| `druckAmHahnBar` | rotorduese 3,5 · rotordueseKurz 3,5 · getrieberegner 3,5 · spruehregner 2,8 · streifenduese 2,8 · tropfrohr 1,5 | E (DVS 2,8 + 0,7 bar; OSU/Rain Bird: Sprühdüsen 30 psi = 2,1 bar; Tropfrohr Annahme) |
| `ohneDruckAnteil` | 0,5 | E, Weg 3 (grob) |
| `ohneMessungLMin` | 12 | E (Annahme) |
| `et0` | `{ normal: 3.5, hitze: 5.5 }` mm/Tag | **Annahme** für NRW-Trockenwochen (I); Beregnungs-Faustwert 4 mm/Tag |
| `kc` | rasen 0,8 · durstig 1,0 · mittel 0,5 · genügsam 0,25 | UC ANR, WUCOLS; Hecke = „mittel“ |
| `sonne` | sonnig 1,0 · halbschattig 0,8 · schattig 0,6; Zeitraum `"sommer"` | **Annahme** (WUCOLS-Mikroklima); Stufen wie Schritt 5; T2 |
| `mulch` | 0,85 | **Annahme** |
| `nfkMmJeDm` | sand 10 · lehmsand 17 · schluff 24 · lehm 20 · ton 15 · moor wie lehm | HLNUG, LWG |
| `versickerungMmH` | sand 25 · lehmsand 15 · schluff 8 · lehm 7 · ton 3 | **Annahme** (Cornell) |
| `wurzelDm` | rasen 2 · durstig 2 · mittel 3 · genügsam 3 · hecke 5 | **Annahme** |
| `gabeAnteil` | 0,5 | 30–50 % des Speichers (Geisenheim) |
| `gabeHoechstensMm` / `heckeGabeHoechstensLJeM` | rasen 20 · beet 25 / **30 l je m** | LWG je Gabe; Hecke „20–30 l je laufendem Meter“ – geteilt durch die Breite (1,2 m → 25 mm) |
| `rhythmen` | `[{7, Lücke 7}, {3.5, Lücke 4}, {2, Lücke 2, Intervall}, {1, Lücke 1}]` | J |
| `fenster` | 4 bis 8 Uhr | T7 |
| `pfuetzeMm` / `durchgaengeHoechstens` / `pauseMin` | 2 / 6 / 30 | **Annahme**: so viel darf je Durchgang stehen (ebener Rasen); mehr Durchgänge: Hinweis „Der Boden schluckt zu langsam – Rotordüse oder Tropfrohr“ |
| `regen` | `{ jahrMm: 800, beiwert: { schraeg: 0.8, flach: 0.6, gruendach: 0.3 }, filter: 0.9 }` | **Annahme** |
| `auslassenAbMm` | 10 | Text |
| `rundung` | Minuten auf 5, l/m² ganz, Liter je Woche auf 100 | Fund „Zahlen genauer, als die Annahmen tragen“ – nur in der Anzeige; gerechnet wird ungerundet |

Formeln (alle in der Rechenprobe nachgerechnet):

- **Nutzbar** (E): `nutzbarLMin(quelle, druckAmHahn)` – gedrosselt
  gemessen: Q_m; Eimer offen + Ruhedruck: Q_offen · √((p_ruhe − p) ÷
  p_ruhe); nur Eimer: 0,5 · Q_offen; ohne: 12; Pumpe: Fördermenge bei
  3,5 bar, bei der Trennstation höchstens der Nachlauf. Je Typ eigener
  Wert (`druckAmHahnBar`).
- Tagesbedarf `td = et0 × kc × sonne × (mulch ? 0,85 : 1)`.
- Speicher `= nfk × wurzel`; `gabeMax = min(gabeAnteil × Speicher,
  Deckel)`, Deckel Hecke = 30 l je m ÷ Breite.
- **Rhythmus** = der seltenste mit `td × längste Lücke ≤ gabeMax`; **Gabe**
  = `td × mittlerer Abstand` (7, 3,5, 2, 1 Tage).
- **Regenrate der Zone:** Regner – **Mittel der eigenen Rate über die
  Zielzellen der Zone** (W2); Tropfrohr – **Rohrlänge × l/h je m ÷
  Fläche** (Beet: Länge aus `maeander`; Hecke: Stränge auf Länge ×
  Breite) statt „l/h je m ÷ Reihenabstand“ (das übersah Randabstand und
  ganze Reihen: Stauden 1,5 m breit 12,9 statt 14,7 mm/h).
- Laufzeit = Gabe ÷ Regenrate × Zuschlag, Zuschlag = 1 ÷ (0,4 + 0,6 × DU)
  (Irrigation Association).
- **Abstimmen überlappender Rasen-Zonen** (Fund „Übergang bekommt zu
  wenig“): Wochenwasser je Zelle W(c) = Σ_z f_z(c) × t_z × n_z ÷ Zuschlag.
  Die Laufzeiten t_z sind die Lösung des kleinen Gleichungssystems
  A · (t n) = Soll mit A_ij = Mittel von f_j über die Zielzellen von i –
  ein Durchgang je Zone, dann Zonen × Zonen. (Die Rechenprobe nähert es in
  sechs Runden; im Beispiel von 140 % auf 100 % je Zone.) Danach der
  Übergang (W2 `uebergangM`): fehlt dort mehr als 10 %, Hinweis
  „uebergang“.
- **Durchgänge** (Zyklus und Pause): je Durchgang höchstens `g =
  Rate × pfuetzeMm ÷ (Rate − Versickerung)` (wenn Rate > Versickerung);
  Durchgänge = ⌈aufgebracht ÷ g⌉ mit aufgebracht = Gabe × Zuschlag; über
  `durchgaengeHoechstens` Hinweis (statt still auf 4 zu deckeln). Der
  Wochenplan zählt nur die Laufzeit; die Durchgänge einer Zone laufen in
  den Pausen der anderen.
- Liter je Woche = Durchfluss × Laufzeit × **Termine je Woche aus dem
  Wochenplan** (Mittel über zwei Wochen).

Funktionen:

- `durchflussAusEimer({ liter, sekunden })`, `nutzbarLMin(quelle,
  druckAmHahnBar, s)`, `nutzbarText(quelle, s)` (→ W7: „30 l/min offen ·
  nutzbar 14“, „geschätzt aus 4,5 bar Ruhedruck“).
- `tagesbedarf`, `speicher`, `rhythmus({ gabeMax, td })` (längste Lücke),
  `laufzeit`, `durchgaenge({ aufgebracht, rate, boden })`.
- `abstimmen(felder, zielzellen, plaene, s)` → Laufzeiten, Übergänge.
- `zonenplan(zone, { … }, s)` → `{ td, gabeMax, gabe, rhythmus, minuten,
  durchgaenge, literJeWoche, sommerruhe }`.
- `wochenplan(plaene, { fensterMin }, s)` → **14 Morgen**: „1 ×“ und „2 ×“
  als feste Wochentage, „alle 2 Tage“ als Intervall; gierig, wenig
  bewegliche Zonen zuerst; Ausweichen (J); `{ tage, geaendert, zuVoll }`.
- `wochenmenge(plaene, wochenplan)`, `hitzeSatz(normal, hitze)` (→ W7,
  aus den Zahlen: „Alle Rasen-Zonen, Gemüse und Hecke öfter, Stauden
  länger.“), `regenwasser(…)`.

### 3.4 W4 – `src/zonen.js`: prüfen und vorschlagen

| `STANDARD` | Wert | Grund |
|---|---|---|
| `sonneTrennen` | `{ anteil: 0.4, m2: 50 }` | eigene Zone für Schatten nur ab 40 % und 50 m² (Annahme) |
| `tropfGruppen` | `[["durstig"], ["mittel", "genuegsam"]]`, Hecke eigene Gruppe | je Beet nach `beete` (D) |
| `vorschlagHoechstensZonen` | 12 | Steuergeräte 4–12 Stationen (Annahme) |
| `gemischtGilt` | `"hoeher"` | WUCOLS |

- `zonenSummen(bw, nutzbar, s)` → je Zone `{ lh, lMin, anteilAmNutzbaren }`.
- `pruefeZonen(bw, { nutzbar, plaene }, s)` → Hinweise `[{ art, zone,
  werte }]` mit `art` aus: `"zu-gross"` (Summe > nutzbar),
  `"regner-gemischt"`, `"tropf-und-regner"`, `"ohne-zone"`, `"ohne-quelle"`,
  `"bedarf-gemischt"`, `"morgen-zu-voll"`, **`"uebergang"`** (W3),
  **`"druck-zu-niedrig"`** (nutzbar für den Typ = 0), **`"boden-zu-langsam"`**
  (Durchgänge über 6), **`"regner-allein-zu-gross"`**.
- `schlageZonenVor(teile, ziele, { nutzbarJeTyp, sonneJeZiel }, s)` →
  `{ zonen, zuordnung }`: gruppieren nach Ziel-Art × Typ × Bedarf; je
  Gruppe die Regner entlang der langen Achse ordnen (Reihen) und als
  **lineare Aufteilung** schneiden: kleinstes k ≥ ⌈Summe ÷ nutzbar⌉, bei
  dem jede Zone ins nutzbare Wasser passt; bei gleich guten Teilungen erst
  möglichst wenige zerschnittene Reihen, dann die kleinste größte Zone,
  dann die beste Trennung von Sonne und Schatten (dynamische
  Programmierung, Zonen × Regner²; die erste Fassung füllte gierig und kam
  bei 14 l/min auf 9 Zonen statt 4 – `werkstatt-bw/einarbeiten/
  pruef-zonen.mjs`). Namen: „Rasen Nord“/„Rasen Süd“ bei zwei, sonst
  „Rasen 1 … n“ von Nord nach Süd; „Gemüse“, „Stauden“, „Hecke“ oder der
  Name des Objekts.

### 3.5 W5 – `src/leitungen.js`: Leitungen, Bahnen im Beet, Rohr an der Hecke

| `STANDARD` | Wert | Grund |
|---|---|---|
| `gitterM` | 0,5 | Wege um Hindernisse |
| `hindernisse` | bebaut, pool (Kosten ∞); befestigt Kosten 3 | Annahme |
| `rohr` | 25 mm bis 1,7 m³/h, 32 mm bis 2,9 m³/h | PE bei 1,5 m/s |
| `kastenAbstandM` | 0,5 | |
| `beet` | `{ reiheM: 0.33, randM: 0.15 }` | DVS |
| `heckeZweiAbM` / `heckeVersatz` / `grenzeAbstandM` | 1,0 / Breite ÷ 4 / 0,3 | DVS; Strang nie außerhalb der Flurstücke |

- `kastenVorschlag(quelle, zielRaster, s)`, `leitungsbaum(start, punkte,
  raster, s)` (rechtwinklig, Prim nach L1 + A*; im 100-m-Garten in
  Häppchen oder im Worker).
- `maeander(ringUtm, s)` → Linie in der Hauptrichtung des Beets
  (**`hauptrichtungM`**, W1), Reihen im Abstand `reiheM`; teilt in Stränge
  bis `tropfStrangHoechstensM`; liefert die **Rohrlänge** für die
  Regenrate (W3).
- `rohrAnHecke(linieUtm, breite, flurstuecke, s)` → ein oder zwei Stränge,
  **auf das Flurstück beschnitten**: Steht die Hecke auf der Grenze oder
  beim Nachbarn, nur ein Strang innen (`grenzeAbstandM` von der Grenze),
  Hinweis „Hecke steht auf der Grenze – nur ein Strang auf deiner Seite“.
- `durchmesserFuer(lh, s)` → 25 oder 32.

### 3.6 W6 – `src/teileliste.js`: Einkaufsliste ohne Marken

| `STANDARD` | Wert | Grund |
|---|---|---|
| `zugabe` | 0,10 | Längen mit 10 % Zugabe |
| `rollenM` | `[25, 50, 100]` | Annahme |
| `verbinder` | T je Abzweig, Winkel je Bogen, Anschluss je Regner, Endstopfen und Anschluss je Tropfstrang | gezählt aus W5; Rest „geschätzt“ |
| `jeTropfzone` | Filter 1, Druckminderer 1 | Tropfrohr braucht beides |
| `anschluss` | Trennstation oder Sicherung nach Installateur 1; Absperr- und Entleerventil (frostfrei) 1 | Q |
| `entleerung` | „an den tiefsten Punkten – vor Ort festlegen“, ohne Stückzahl | Q (die frühere Zeile „eins je Zone“ täuschte Genauigkeit vor) |
| `kabelAdern` | Zonen + 1, Länge „geschätzt“ aus dem Ort des Steuergeräts | |

- `teileliste(bw, { laengen, zonen }, s)` → Gruppen „Wasser holen“,
  „Leitungen“, „Regner“, „Steuern“. **Beispiel** (Abschnitt 8): Regner 12
  (4 / 6 / 2), PE-Rohr 25 mm 155 m, Tropfrohr 176 m, Verbinder ≈ 50
  (geschätzt), Ventilkasten für 7 Magnetventile, Steuergerät ab 7 Zonen,
  Steuerkabel 8 Adern ≈ 5 m (geschätzt), Filter und Druckminderer 3,
  Trennstation oder Sicherung 1, Absperr- und Entleerventil 1, Entleerung
  vor Ort.
- Bei `anlage: "schlauch"` andere Gruppen – erst mit F2 b/c.

### 3.7 W7 – `src/bewaesserungstexte.js`: alle Texte

Vorschläge wörtlich (die Prüfung vergleicht Zeichen für Zeichen):

- `EBENE`: Knopf im Kopf „Bewässerung“ / „Bestand“ (schmal: Tropfen,
  `aria-label` „Bewässerung“); Kopf „Bewässerung · Schritt 1 von 3“,
  „… Schritt 2 von 3“, „… Schritt 3 von 3“, in Ruhe „Bewässerung · 7 Zonen ·
  14 l/min“.
- `WASSER`: „Wo ist der Wasserhahn?“, „Eimer 10 l in [ ] s · Druck [ ] bar“,
  „= 30 l/min bei offenem Hahn. Bei 3,5 bar für die Rotordüsen bleiben
  etwa 14 l/min – damit plant Grünriss.“, ohne Druck „Druck unbekannt:
  Grünriss plant grob mit der Hälfte, 15 l/min – bitte vor dem Kauf
  messen.“, ohne Messung „Geschätzt: 12 l/min – bitte vor dem Kauf
  messen.“, gedrosselt „Bei 3,5 bar gemessen: 14 l/min – damit plant
  Grünriss.“, „Fest verlegt am Trinkwasser? Dann vermutlich mit
  Trennstation ›“, „Wie messe ich? ›“ (Anleitung: Manometer, Drosseln,
  zur Gießzeit messen), Menü „Wasserhahn · Trennstation · Zisterne ·
  Brunnen“, Pumpe „Was fördert die Pumpe bei 3,5 bar? (Datenblatt)“,
  Zisterne „Wie viel passt hinein?“, Brunnen „Einen Brunnen vorher bei der
  Unteren Wasserbehörde anzeigen. Wasser auf Eisen prüfen lassen – für
  Tropfrohr sonst eine Enteisenung.“
- `VORAUSSETZUNGEN` (H): „Noch offen: 180 m² – ist das Rasen? Dann im
  Bestand „Restfläche als Rasen“.“, „3 Vorschläge sind noch offen – sie
  zählen erst nach „Stimmt“.“ [Prüfen], „2 Beete: Was wächst darin? Schild
  im Beet antippen – sonst rechnet Grünriss mit Stauden.“, Schild
  „Gemüse · Stauden · trockenheitsliebend“.
- `VORSCHLAG`: „Vorschlag machen“, „Vorschlag – noch nicht übernommen“,
  „Vorschlag: 7 Zonen“, „alle 7 ›“, „12 Regner · 160 m Tropfrohr ·
  7 Ventile“, „9 von 14 l/min“, „Vier Rasen-Zonen: Nutzbar sind 14 l/min,
  der Rasen bräuchte 46. Sie laufen nacheinander.“, „Übernehmen“,
  „Verwerfen“, „Fehlendes ergänzen“, „Neu vorschlagen ersetzt deine
  Änderungen.“
- `HINWEISE`: „trocken · etwa 10 m²“, „Weg wird nass · etwa 15 m²“, „Haus
  wird nass“, „beim Nachbarn · etwa 2 m²“, „Zone 2 braucht 16 l/min –
  nutzbar sind 14.“, „Passt nicht in den Morgen: Dienstag 5 h 10 min.“,
  „Tropfrohr liegt nicht mehr im Beet.“, „Spritzt auf den Weg – auf ½
  stellen?“, „Außerdem: trocken in der Südost-Ecke ›“, „Das Staudenbeet
  bekommt mehr als nötig – eigene Zone?“, „Zwischen Zone 2 und 3 kommt
  etwa 12 % zu wenig an.“, „Am Hahn bleiben bei Betrieb keine 3,5 bar – zu
  wenig für Rotordüsen. Grünriss nimmt Sprühregner oder Tropfrohr.“, „Der
  Boden schluckt zu langsam für Sprühregner – Rotordüse oder Tropfrohr.“,
  „Hecke steht auf der Grenze – nur ein Strang auf deiner Seite.“, „Die
  Bewässerung passt nicht mehr ganz – in „Bewässerung“ ansehen.“ (R),
  Hilfe beim ersten Mal „Pille: verschieben · Punkt am Bogen: Wurfweite ·
  weiße Punkte: Winkel“.
- `KARTE` (Bewässerungs-Karte): „Hahn 30 l/min offen · nutzbar 14 (bei
  3,5 bar)“, Boden, Sonne („im Sommer“), Gießfenster, „Sonne aus dem
  Sonnenplan“.
- `STECKBRIEF`: „Rotordüse · Zone 3 · 6,3 m · 180° · etwa 3,3 l/min“ (für
  die Nutzerin nur l/min und l/m²).
- `GIESSPLAN`: „2 × je Woche, je 65 min (10 l/m²)“, „Zusammen ≈ 6.800
  Liter – davon Rasen 83 %“, „Normale Woche | Hitzewoche“, Hitze-Satz aus
  den Zahlen, „Alle 2 Tage – am Steuergerät als Abstand einstellen.“,
  „Sommerruhe – wird nicht gegossen“, „10 mm Regen sind 10 Liter je m² –
  regnet es mehr als 10 mm, eine Gabe auslassen.“, „Sonne: im Sommer (Juni
  und Juli)“, „Richtwerte, keine Messung.“
- `TEILELISTE`, `RECHT` (Q: Trinkwasser/Kategorie 5, Installateur nach
  § 12 AVBWasserV, Regenwasser, Nichttrinkwasser im Haus, Brunnen,
  Dürre-Verfügungen), `GRENZEN` („Planungshilfe – vor dem Eingraben Regner
  auslegen, laufen lassen und mit Bechern nachmessen.“, Frost-Text aus Q).
- `FEHLER`: „keine-ziele“ – „Noch nichts zu gießen: Rasen, Beete oder
  Hecken fehlen im Plan. Zeichne sie ein, bestätige offene Vorschläge oder
  nimm „Restfläche als Rasen“.“; „kein-grundstueck“ – „Ohne Grundstück
  kann Grünriss nicht planen – erst das Grundstück wählen.“; „zu-gross“ –
  „Für so ein großes Grundstück plant Grünriss die Bewässerung noch nicht
  (höchstens etwa 500 m je Seite).“
- **Prüfung der Texte:** kein „Hahn schafft“ mit dem nutzbaren Wert;
  „trocken“ nur für die Stufe „kaum“; Einzahl/Mehrzahl.
- `LAENGSTE_TEXTE` je Karte und Leiste – die Fassungen aus
  `leiste-mass.mjs` (TEXTE) sind der Anfang.

### 3.8 W8 – `src/regnervorschlag.js`: der Gesamtvorschlag

| `STANDARD` | Wert | Grund |
|---|---|---|
| `typWahl` | Breite < 1,8 m → Streifendüse (bis 9,2 m lang, wenn Wasser bei 2,8 bar und Boden sie tragen), sonst Tropfrohr; 1,8–2,5 m → Rotordüse kurz; ab 2,5 m → **Rotordüse** (Regelfall); **Getrieberegner** nur ab 300 m² und 12 m Breite **und** wenn ein Vollkreis allein ins nutzbare Wasser passt; **Sprühregner** nur für kleine, verwinkelte Flächen (bis 30 m² und 4 m Breite, Annahme) **und** wenn der Boden die Gabe in höchstens 6 Durchgängen schluckt – oder wenn der Druck für Rotordüsen nicht reicht; reicht er auch dafür nicht: Tropfrohr | Funde der Prüfung; Hunter (MP ab 2,5 m, MP800 ab 1,8 m), Recherche (Rotordüse für schmale Streifen und schwere Böden; Sprühdüse für kleine, verwinkelte Flächen) |
| `eckeAbGrad` | 20 | |
| `kuerzenHoechstens` / `ueberRandM` | 0,25 / 0,5 | T8 |
| `lueckeFuellenAbM2` | 0,5 | |
| `rundenHoechstens` | 50 | |
| `vereinfachenM` | 0,3 | |
| `breiteVon` | doppelter größter Abstand zum Rand | |

Verfahren je Rasenfläche (in der Hauptrichtung `hauptrichtungM` gerade
gedreht):

1. Rand vereinfachen; Wurfweite `R` = größter Abstand ≤ Typ-Höchstwert,
   der die Ausdehnung in beiden Richtungen in gleiche Teile teilt.
2. **Ecken** (Knick ≥ 20°) – an allen Ringen, auch an Löchern (Beet im
   Rasen: 270°-Kreise nach außen).
3. **Kanten**: gleichmäßig je höchstens `R`, Halbkreis nach innen.
4. **Innen**: Gitter, mindestens den halben Abstand vom Rand und `R/2` von
   anderen Regnern, Vollkreis.
5. **Kürzen** (T8).
6. **Lücken füllen**: solange eine „kaum“-Fläche ≥ 0,5 m² bleibt.
7. Tropfrohr (W5), Zonen (W4), Ventilkasten und Leitungen (W5).

- `waehleTyp(flaeche, { quelle, boden }, s)` → `{ typ, R, gruende }`
  (nutzbar je Typ aus W3, Durchgänge aus W3).
- `regnerFuer(ringeUtm, typ, R, raster, s)`, `gesamtVorschlag(garten,
  { quelle, boden, sonneJeZiel, beete }, s)` → `{ bewaesserung, hinweise,
  kennzahlen, voraussetzungen }`.
- Gemessen (Rechenprobe, ohne Schritt 6): Rechteck 15 × 17,5 m → 12 Regner
  (4 × 90°, 6 × 180°, 2 × 360°), 97,7 % „passt“ (Bezug Median); Quadrat
  10 × 10 → 9 Regner, 100 %; L-Form → 12 Regner mit 270° an der Innenecke,
  0 % „kaum“, 78,8 % „passt“; **Rest-Rasen mit Beet-Loch und schräger
  Grenze** (264 m²) → 17 Regner (vier 270° am Beet), 0 % „kaum“, 91,5 %
  „passt“, nichts aufs Beet – aber 5 Regner mehr als das Rechteck. Für
  verwinkelte Flächen bleiben Schritt 6 und die Testseite nötig.

### 3.9 Was der Einbau (W9–W13) an bestehenden Dateien ändert

| Datei | Änderung |
|---|---|
| `gaerten.js` | `FORMAT_VERSION` 7 (T9); `bereinigeGarten` liest `bewaesserung` und `standort`; `setzeFlurstuecke` lässt beides stehen |
| `messen.js` | `nordAbweichung(utmPunkt)` – wenn Schritt 5 es nicht schon verlegt hat |
| `editor.js` | Ebene einhängen und Helfer hineinreichen; `planAlsText` mit `bewaesserung`; Esc, Entf, Strg + Z; Bestand in der Ebene blass; Hinweiszeile bei Änderungen am Bestand (R) |
| `bilanzkarte.js`, `index.html` | Knopf „Bewässerung“/„Bestand“ im Kopf der Karte (M) – als eigener Knopf neben dem Kopf-Knopf, nicht darin |
| neu `bewaesserungsebene.js` | Quelle, Eimer-Test, Voraussetzungen, Vorschlag, Teile setzen und bearbeiten (L), Hinweise (X), MapLibre-Quellen „bw-wurf“, „bw-teile“, „bw-leitungen“, „bw-hinweise“ |
| neu `bewaesserungskarte.js` | Karte oben statt der Flächenbilanz: Zonen mit l/min, nutzbar, Boden, Sonne, Gießfenster |
| `plandaten.js` | `planAusGarten(garten, { thema: "bewaesserung" })`, `legendeVon`, `steckbriefVon`, `giessplanVon`, `teilelisteVon` |
| `planblatt.js` | Zeichen, Muster (W), Zone hervorheben, Wasserkarte; Z12 um die Datenfarben |
| `planansicht.js` / `.css` | Thema im Menü, „Alle Zonen ▾“, Umschalter „Wasserkarte“ (T10), Karten Gießplan und Teileliste, Steckbrief, Warnung „passt nicht mehr ganz“ |
| `style.css` | Leiste der Ebene, quer Knöpfe neben dem Text (M) |
| unverändert | `bilanz.js`, `typen.js`, `vorschlaege.js`, `flaechenvorschlaege.js`, `main.js`, `formen.js` |
| Tests | neu `tests/bewaesserung.test.cjs`; `speicher.test.mjs` (Format 7), `planblatt.test.mjs`, `plandaten.test.mjs` |
| `CLAUDE.md` | Stand, Projektstruktur, Tests, Speicherformat 7 |

### 3.10 Die Leiste: Höchstmaße (Nachweis zu M)

Gerechnet mit dem Leisten-Maß (`werkstatt-bw/einarbeiten/leiste-mass.mjs`):
Zeilen der Leiste aus `style.css` (Polster 12 + 12, Typen-Reihe 37,
Feldzeile 10 + 40, Knopfreihen 10 + 37 und je weitere 45, Hinweis 8 +
16,5 je Zeile), Textbreiten aus `src/schriftmasse.js` (Geist) mit 3 %
Zuschlag. **Geeicht** an `werkstatt-l4/messen/messwerte.csv`: iPhone 13
Ruhe 239 / längster Hinweis 255 / ohne Vorschläge 194; iPhone SE 239 /
271 / 194; quer 133 bzw. 178 – alle auf 1 px. Leiste ohne die runden
Knöpfe (die kommen mit 52 px darüber), längste Texte je Zustand:

| Zustand | iPhone SE hochkant | iPhone 13 hochkant | iPhone SE quer | iPhone 13 quer |
|---|---|---|---|---|
| Bestand in Ruhe (unverändert, Knopf im Kopf) | 271 | 255 | 194 | 149 |
| Bewässerung in Ruhe | 227 | 211 | 149 | 149 |
| Schritt 1 Wasser | 250 | 233 | 170 | 121 |
| Schritt 2 Vorschlag | 263 | 247 | 145 | 122 |
| Schritt 3 Anpassen | 232 | 215 | 185 | 168 |
| Anpassen, erstes Mal (Hilfe) | 215 | 215 | 168 | 152 |
| **heute höchstens** Ruhe / Bearbeiten | 271 / 276 | 255 / 228 | 194 / 199 | 149 / 199 |

- Kein Zustand ist höher als heute. Ein Knopf „Bewässerung“ neben „Plan
  ansehen“ hätte am iPhone SE (mit offenen Vorschlägen) und am iPhone 13
  quer eine Reihe gekostet (317 bzw. 178 px) – darum der Kopf.
- Wie heute schon reicht die Leiste **quer** und am **iPhone SE** über die
  Grenze des Einpassens (55 % der Bildhöhe: SE 312, iPhone 13 365, SE quer
  176, iPhone 13 quer 188 px samt Knöpfen) – das löst die Überarbeitung
  der Handy-Bedienung (Lücke 4), nicht die Bewässerung.
- Am iPhone SE hochkant sind die Schnellknöpfe 40 px breit (Zeile genau
  272 px); quer stehen die Aktionsknöpfe neben dem Hinweis.
- Die Zahlen sind gerechnet, nicht am Gerät gemessen: W8T und W14 messen
  nach, W13 prüft „nie höher als heute“ mit diesen Werten.
- Zeichnungen: Skizzen 8 (Einstieg und Ruhe), 9 (Maßblatt hochkant),
  10 (Maßblatt quer).

---

## 4 Künstliche Test-Gärten und Sollwerte

### 4.1 Generator `tests/bewaesserung-kuenstlich.mjs` (W1, ergänzt bis W8)

- Nur Node, ES-Modul, feste Saat. Ein Garten = Flurstück(e) mit
  `ring25832`, Objekte wie der Editor sie anlegt, optional Bewässerung,
  Boden, Sonne je Ziel, Bedarf je Beet. Lage wie die Nachbauten (Ost
  451000 / Nord 5744500), für die Nordabweichung auch bei Aachen und Höxter.
- Abwandlungen gegen Überanpassung: Szene gedreht 0°, 17°, 45°; Raster
  0,25 und 0,5 m. Jeder Sollwert gilt in jeder Abwandlung.

### 4.2 Fälle

| Fall | Garten | prüft vor allem |
|---|---|---|
| `beispiel` | 20 × 32 m wie die Skizzen (Rasen 15 × 17,5 m, Gemüse 5 × 3, Stauden 1,5 × 14, Hecke 29 m × 1,2 m, Walnuss), Hahn 30 l/min offen, 4,5 bar | Vorschlag, 7 Zonen, Gießplan, Teileliste gegen Abschnitt 8 |
| `trennstation` | wie `beispiel`, Trennstation (Pumpe 50 l/min bei 3,5 bar, Nachlauf ≈ 30) | nutzbar 30, 2 Rasen-Zonen |
| `druck-niedrig` | wie `beispiel`, Ruhedruck 3,2 bar | keine Rotordüsen, Sprühregner, Hinweis |
| `ohne-druck` / `ohne-messung` | nur Eimer / nichts | 15 bzw. 12 l/min, „vor dem Kauf messen“ |
| `quadrat` | Rasen 10 × 10 | 4 Ecken, 4 Kanten, 1 innen; 100 % „passt“ |
| `l-form` | Rasen L 15 × 18 | Innenecke 270°, Lücken füllen |
| `reihenhaus` | 7 × 30 m, Rasen 6 × 12 | **Rotordüse**, 6 Regner, 12 l/min, **eine Zone** |
| `gross` | 100 × 100 m | Rechenzeit, Häppchen der Leitungen, Getrieberegner nur mit Pumpe |
| `streifen` | Rasenstreifen 1,2 × 8 m und 2 × 10 m | Streifendüse bzw. Rotordüse kurz |
| `eck-lehm` | kleines verwinkeltes Eck 4 × 6 m auf Lehm und auf lehmigem Sand | Sprühregner nur auf lehmigem Sand |
| `weg-quer` | Weg quer durch den Rasen | Übersprühen auf den Weg, zwei Ziele |
| `rest-rasen` | Rest-Rasen mit Loch (Beet) und schräger Grenze | Ringe mit Löchern, „passt“ ≥ 85 % nach dem Füllen |
| `stuecke` | Rasen in Stücken (Schritt 4, F6) | mehrere Ziele, eine Zone |
| `hecke` | Hecke 0,8 m und 1,2 m an der Ostgrenze; **eine auf der Grenze** | ein bzw. zwei Stränge, Länge; auf der Grenze nur ein Strang innen |
| `beete` | L-Beet, rundes Beet, **5 × 3-m-Beet gedreht 0°, 17°, 45°** | Mäander in der Hauptrichtung (Meter), Länge gegen Hand-Rechnung |
| `bedarf` | Gemüse und Stauden ohne Angabe, mit Angabe, „Gemüse …“ im Namen | Vorgabe Stauden, Hinweis, getrennte Zonen |
| `uebergang` | zwei Rasen-Zonen mit verschiedener Sonne | Abstimmen, Hinweis ab 10 % |
| `wochenplan` | Rhythmen gemischt, Hitzewoche | längste Lücke, Intervall, Ausweichen |
| `hahn-schwach` | wie `beispiel`, 10 l/min nutzbar | mehr Zonen, Hinweis, wenn ein Regner allein zu groß ist |
| `ohne` | ohne Sonne, ohne Boden, ohne Rasen | Vorgaben, Voraussetzungen, Fehler „keine-ziele“ |
| `fehler` | Regner nach außen gedreht; Wurfweite 0,7 × Abstand; fehlender Eckregner; doppelte Düse | Übersprühen, Lücke, Stufen |
| `nordabweichung` | Pfahl-Regner bei Aachen und Höxter | Sektor im Raster gedreht (± 0,5°) |
| `grenzen` | Datei mit 501 Teilen, Wurfweite 40 m, unbekannter Zone | `bereinigeBewaesserung` |

### 4.3 Sollwerte – Rechnen

| Baustein | Prüfung | Sollwert |
|---|---|---|
| W1 | Sektorfläche | Winkel/360 · πR² auf 0,5 % |
| | Durchfluss Rotordüse 7,5 m, 90° | 140,6 l/h (exakt) |
| | Tropfrohr 101 m | 489,7 l/h (exakt) |
| | `hauptrichtungM` 5 × 3-m-Beet bei 0°, 17°, 30°, 45° | Winkel ± 0,5° |
| | `sektorAmRand` an Ecke / Kante / Innenecke / innen | 90° / 180° / 270° / 360° |
| W2 | `beispiel`, Kopf an Kopf | nicht erreicht 0 %, „passt“ ≥ 95 % |
| | Wurfweite 0,7 × Abstand | „kaum“ ≥ 5 % (Rechenprobe 10,7 %) |
| | Rand-Regner nach außen gedreht | daneben ≥ 50 % (Rechenprobe 75 %) |
| | Zielzellen `beispiel` | Zone 1 und 4 je 51,3 m², 2 und 3 je 80,0 m² (± 1 %) |
| W3 | `nutzbarLMin` offen 30, Ruhedruck 4,5 / 4 / 5 / 3,2 bar | 14,1 / 10,6 / 16,4 / 0 l/min bei 3,5 bar; 3,2 bar bei 2,8 bar 10,6 |
| | gedrosselt 3,5 bar; nur Eimer; ohne; Trennstation | = gemessen; 15,0; 12; min(50, 30) = 30 |
| | Rasen sonnig, normale Woche, je Boden | Sand: alle 2 Tage je 5,6 l/m²; lehmiger Sand, Ton: 2 × je Woche je 9,8; Schluff, Lehm: 1 × je Woche je 19,6 (längste Lücke) |
| | Durchgänge Rotordüse 10 mm/h | Sand, lehmiger Sand 1; Schluff 3; Lehm 4; Ton 5 |
| | Durchgänge Sprühregner 40 mm/h | lehmiger Sand 5; Lehm 12 → Hinweis „boden-zu-langsam“ |
| | Gemüse, sonnig | 24,5 l/m² je Woche; Sand alle 2 Tage je 7,0, sonst 2 × je Woche je 12,3 |
| | Hecke 1,2 m, lehmiger Sand | Gabe höchstens 25 mm (30 l je m); 1 × je Woche je 14,7 l je m |
| | `beispiel` Zonen 1–7, normale Woche | 63 / 76 / 109 / 105 / 56 / 63 / 98 min; 1.177 / 2.039 / 1.452 / 983 / 404 / 283 / 468 l (± 1 %); zusammen 6,8 m³, Rasen 83 % |
| | Abstimmen `beispiel` | je Zone 100 % ± 1 %; Übergang Zone 2/3 ≥ 90 % (Rechenprobe 91–93 %) |
| | Hitzewoche `beispiel` | 10,7 m³; Hecke weicht auf 2 × je Woche aus; längster Morgen ≤ 240 min (205) |
| | Wochenplan | kein Morgen über 240 min; „alle 2 Tage“ als Intervall (7 Termine in 14 Tagen); Liter aus den Terminen |
| | Regenwasser Dach 108 m² | 62,2 m³ im Jahr, 78 l je mm |
| W4 | `beispiel`, nutzbar 14,1 | 4 Rasen-Zonen = Reihen, 563 / 803 / 803 / 563 l/h; nie über nutzbar |
| | `trennstation` | 2 Rasen-Zonen à 1.365 l/h |
| | `hahn-schwach` | kleinstes k mit jeder Zone ≤ nutzbar; Hinweis, wenn ein Regner allein zu groß ist |
| W5 | Mäander Gemüse 5 × 3 m | 9 Reihen, 44,9 m (± 0,1 m); Regenrate 14,5 mm/h |
| | Stauden 1,5 × 14 m | 4 Reihen, 55,8 m; 12,9 mm/h |
| | Hecke 29 m, 1,2 m breit | 2 Stränge, 59,2 m; auf der Grenze 1 Strang innen |
| | Leitungsbaum | rechtwinklig, nie durch bebaut/Pool; Länge ≤ 1,2 × L1-Spannbaum |
| W6 | `beispiel` | Regner 12 (4 / 6 / 2), Ventile 7, Tropfrohr 176 m, PE-Rohr ± 15 % von 155 m, Kabel 8 Adern, Entleerung ohne Stückzahl |
| W7 | alle Texte | wörtlich; kein „Hahn schafft“ mit dem nutzbaren Wert; Einzahl/Mehrzahl |
| W8 | `beispiel` | 12 Regner (Lage ± 0,1 m, Winkel exakt, 6 gekürzt auf 6,33 m) |
| | `reihenhaus` | Rotordüse, 6 Regner, 12,0 l/min, 1 Zone |
| | `quadrat`, `l-form`, `rest-rasen` | nach dem Füllen „kaum“ 0 %, „passt“ ≥ 85 % |
| | Typwahl je Fall (4.2) | wie Abschnitt 8 |

### 4.4 Sollwerte – Rechenzeit

Node 22, Median aus 3 nach einem Vorlauf; iPhone geschätzt × 1,3.

| Fall | gemessen | Sollwert Node |
|---|---|---|
| Niederschlag, 40 × 30 m, 45 Regner | 2,4 ms | ≤ 20 ms |
| Niederschlag, 100 × 100 m, 204 Regner | 15 ms | ≤ 60 ms |
| Kennzahlen (Histogramm), 100 × 100 m | 1,1 ms | ≤ 10 ms |
| Regner ziehen, je Schritt, 100 × 100 m | 0,46 ms | ≤ 4 ms |
| Leitungen (A* je Regner), 40 × 30 m / 100 × 100 m | 6,4 ms / 301 ms | ≤ 30 ms / Häppchen ≤ 50 ms |
| Zonen teilen (dynamische Programmierung), 25 Regner | 0,5 ms (rohe Suche: 1,9 s) | ≤ 5 ms |
| Abstimmen (Gleichungssystem), 4 Zonen | Rechenprobe in Runden rund 30 ms | ≤ 20 ms |
| ganze Rechenprobe (zweite Fassung) | 0,6 s mit Start von Node | – |

### 4.5 Später im Browser (W13)

`tests/bewaesserung.test.cjs` – Desktop, iPhone SE und iPhone 13,
hochkant und quer, ohne Netz: Umschalten im Kopf, Quelle, Eimer-Test und
Druck, Voraussetzungen, Bedarf je Beet, Vorschlag, Übernehmen,
Rückgängig/Wiederholen, Regner ziehen (Griffe, Schnellknöpfe), Hinweise
und ihre Etiketten (X), Tropfrohr im Beet, Änderung am Bestand → Hinweis
(R), Neuladen, Datei sichern und laden, „Plan ansehen“ (Thema, „Alle
Zonen ▾“, „Wasserkarte“, Gießplan, Teileliste, Steckbrief), Flächenbilanz
unverändert, **Leiste nie höher als die Werte in 3.10**.

---

## 5 Reihenfolge

### Jetzt: nur neue Dateien (ohne Netz, ohne Änderung an der App)

Zweig `arbeit-bewaesserung` (Basis Live-Stand), Sicherung nach jeder Stufe
auf `claude/wip-bewaesserung`.

- **W1** – `src/bewaesserung.js` (mit `meterNetz`, `hauptrichtungM`),
  `tests/bewaesserung-kuenstlich.mjs` (Anfang), `tests/bewaesserung.test.mjs`.
- **W3** – `src/wasserbedarf.js` (Wasser bei Betriebsdruck, längste Lücke,
  Durchgänge, Abstimmen), `tests/wasserbedarf.test.mjs`.
- **W2** – `src/abdeckung.js`, `tests/abdeckung.test.mjs`.
- **W4** – `src/zonen.js`, **W5** – `src/leitungen.js`, **W8** –
  `src/regnervorschlag.js` (bei F3 a), je mit Tests.
- **W6** – `src/teileliste.js`, **W7** – `src/bewaesserungstexte.js`, je mit
  Tests.
- `package.json`: die neuen Tests hinten an `npm test`.

Danach zwei Prüfungen parallel (Rechnen; Modell und Texte), Funde beheben.

- **W8T (freiwillig)** – `public/bewaesserung-test.html`: eine Datei aus
  W1–W8, erfundener Garten **und ein verwinkelter Rest-Rasen**, Vorschlag,
  Griffe, Wasserkarte, Gießplan; misst die Leiste am Gerät. **Auf die
  Live-Adresse nur mit Zustimmung der Nutzerin.**

### Später: Einbau – erst nach Schritt 4 live, Schritt 5 (S7–S10) und Lücke 4

(bei F6 b zusätzlich nach der Gartenplanung)

- **W9 Daten:** `gaerten.js` Format 7, Datei, `planAlsText`,
  `nordAbweichung`; Hinweis-Umrisse mit `umriss.js`.
- **W10 Editor-Ebene:** `bewaesserungsebene.js`, `bewaesserungskarte.js`;
  Knopf im Kopf (`bilanzkarte.js`, `index.html`); `style.css`.
- **W11 Thema in „Plan ansehen“**, **W12 Gießplan und Teileliste**,
  „Sonne aus dem Sonnenplan“ (`flaecheSonne`, T2) und Boden (T3).
- **W13 Browser-Tests und Doku.**

### Danach

- **W14 Proben am iPhone:** Eimer-Test und Druck eingeben, Griffe und
  Schnellknöpfe am iPhone SE und 13, Höhe der Leiste, Rechenzeit,
  Lesbarkeit draußen.
- **W15 Probegarten der Nutzerin** (freiwillig): Vorschlag gegen ihren
  Garten, Eimer-Test und Druck echt. Nur allgemeine Änderungen ins Projekt.
- **W16 Veröffentlichen.**

---

## 6 Risiken

| Risiko | Folge | Gegenmittel |
|---|---|---|
| Eimer-Test falsch gelesen (offen statt bei Betriebsdruck, mit Schlauch, zur falschen Zeit) | Zonen zu groß, zu wenig Druck an den Regnern | E: Messung bei 3,5 bar oder mit Ruhedruck; ohne Druck 50 %; „vor dem Kauf messen“; „zur Gießzeit messen“ |
| Fest verlegt am Trinkwasser ohne freien Auslauf | Ärger mit Versorger, Gefahr fürs Trinkwasser | Q: Hinweis Kategorie 5, Trennstation, eingetragener Installateur; Text mit Fachmann |
| Trennstation verändert die Planung (Pumpe statt Hahn) | Zonen passen nicht | Quelle `trennstation` mit Pumpe; Neu vorschlagen; bis dahin vorsichtig mit dem Hahn |
| Druck zu niedrig (auch Regenfass- und Zisternenpumpen) | Rotordüsen laufen nicht | Fließdruck je Typ, Typwahl nach Druck, Hinweis |
| Frost | Rohre, Ventile, Regner frieren ein | Winter-Text, Absperr- und Entleerventil, Entleerung vor Ort |
| Brunnen ohne Anzeige; Eisen im Wasser | Ärger; verstopfte Tropfrohre | Q: Anzeige, Wasser prüfen lassen |
| Bestand ändert sich nach dem Kauf | falsche Teile vergraben | R: Hinweiszeile, Warnung über Gießplan und Teileliste |
| Übergang zwischen Zonen | Streifen zu trocken | Abstimmen, Hinweis ab 10 % |
| Konflikte in `editor.js`, `plandaten.js`, `planblatt.js` mit Schritt 4, 5 und Lücke 4 | doppelte Arbeit | Einbau nacheinander; eigene Bausteine |
| Leiste am Handy noch höher | Süden verdeckt | M, 3.10; Prüfung „nie höher als heute“; W8T misst am Gerät |
| Kleine Sektoren am Finger fummelig | Frust | L; W8T und W14 |
| Vorschlag auf verwinkelten Rasen schwach | Lücken, zu viele Regner | Lücken füllen, Hinweise; Rest-Rasen als Prüffall und auf der Testseite |
| Verteilprofil idealisiert | „trocken“ zu selten | keine DU-Zahl; „etwa“; Bechertest |
| ET0, Kc, Faktoren, Wurzeltiefe, Pfützen-Vorrat sind Annahmen | Liter und Durchgänge daneben | „Richtwerte“, Rundung, normal und Hitze |
| Sonne aus dem falschen Zeitraum | Hochsommer zu knapp | T2: Zeitraum „sommer“, Sollwert in den Tests |
| Format 7 kollidiert mit Schritt 5 | zwei Nummern | T9, T3 (gemeinsame Form) |
| Zonenfarben gewünscht | Farbsehschwäche | O, F4 |
| Nutzerin hält die Liter für eine Messung | falsches Vertrauen | „Richtwerte, keine Messung“, Bechertest |

---

## 7 Was bewusst nicht hineinkommt (erste Fassung)

- Genaue **Hydraulik**: Druckverlust im ganzen Netz, Pumpen-Kennlinie (nur
  der Wert bei 3,5 bar), Kabelplan; Gefälle und Entleerung nach Gelände.
- **Wetter** (F5), Regensensor, Steuergeräte, Anbindung an Apps.
- **Hang** (nur Hinweis), **Spritzschatten** hinter Stämmen, **Wind**.
- **Bäume und Kübel** gezielt gießen (nur ein Hinweis im Gießplan).
- **Anlage am Schlauch** (F2 a; das Feld `anlage` ist vorbereitet).
- **Katalog, Artikelnummern, Preise, Shop**, Konto, Einsenden des Plans.
- Eine **Gleichmäßigkeits-Zahl** (DU).
- **Wasserkosten in Euro**.
- Den **Vorschlag speichern** (T4).
- **Drucken und Teilen**.

---

## 8 Rechenprobe (25.12.2026, zweite Fassung)

Skript `rechenprobe.mjs` (in diesem Ordner), Ergebnis
`rechenprobe-ergebnis.txt`. Vereinfachte Fassungen von W2, W3, W4, W5, W8 –
nur zur Probe der Werte und Regeln. Erfundener Beispielgarten: Rasen
2–17 × 13,5–31 m (262,5 m²), Gemüse 5 × 3 m (durstig), Stauden 1,5 × 14 m
(mittel), Hecke 29 m (1,2 m breit), lehmiger Sand.

**Wasser:** Eimer offen 10 l in 20 s = 30 l/min; Ruhedruck 4,5 bar →
**nutzbar 14,1 l/min bei 3,5 bar** (47 %), bei 2,8 bar 18,4, bei 1,5 bar
24,5. Aus 30 l/min offen: 4 bar 10,6 · 5 bar 16,4 · 6 bar 19,4 · bis
3,5 bar nichts. 80 % (erste Fassung) setzten 9,7 bar voraus. Ohne Druck
15,0, ohne Messung 12. Trennstation (Pumpe 50 l/min bei 3,5 bar, Annahme;
Nachlauf ≈ 30) → 30. Ruhedruck 3,2 bar: Rotordüse 0, Sprühregner 10,6.

**Typwahl:** Beispiel-Rasen und Reihenhaus → Rotordüse; großer Rasen
30 × 24 m am Hahn → Rotordüse (ein Getrieberegner allein bräuchte
21,7 l/min), mit Trennstation → Getrieberegner; Streifen 1,2 × 8 m →
Streifendüse, 2 × 10 m → Rotordüse kurz; kleines Eck auf Lehm →
Rotordüse, auf lehmigem Sand → Sprühregner; Ruhedruck 3,2 bar →
Sprühregner.

**Rasen je Typ (bei 14,1 l/min):**

| Typ | Wurfweite (Abstand) | Regner | zusammen | Rasen-Zonen mindestens | „passt“ |
|---|---|---|---|---|---|
| Sprühregner | 4,4 m (3,8 × 4,4) | 25 | 198,5 l/min | 15 | 100 % |
| Rotordüse | 7,5 m (7,5 × 5,83), 6 gekürzt auf 6,33 m | 12 | 45,5 l/min | 4 | 97,7 % |
| Getrieberegner | 8,75 m | 9 | 60,9 l/min | 5 | 100 % |

**Zonen:** vier Rasen-Zonen = die vier Reihen, 563 / 803 / 803 /
563 l/h (9,4 / 13,4 / 13,4 / 9,4 l/min); mit Trennstation zwei zu je
22,8 l/min. Tropfrohr: Gemüse 9 Reihen 44,9 m (14,5 mm/h), Stauden
4 Reihen 55,8 m (12,9 mm/h), Hecke 2 Stränge 59,2 m (8,2 mm/h) – je eine
Zone. Zusammen **7 Zonen**. Zielzellen: Zone 1 und 4 je 51,3 m² (eigene
Rate 8,0 mm/h), Zone 2 und 3 je 80,0 m² (6,9 mm/h; alle Regner zusammen
10,4).

**Gießplan, trockene Woche (ET0 3,5), abgestimmt:**

| Zone | braucht | Gabe höchstens (Lücke) | Rhythmus | je Mal | Liter/Woche |
|---|---|---|---|---|---|
| 1 Rasen 1, sonnig | 2,8 mm/Tag | 17,0 mm (4 Tage) | 2 × je Woche | 9,8 l/m², 63 min | 1.177 |
| 2 Rasen 2, sonnig | 2,8 | 17,0 (4) | 2 × je Woche | 9,8 l/m², 76 min | 2.039 |
| 3 Rasen 3, halbschattig | 2,2 | 17,0 (7) | 1 × je Woche | 15,7 l/m², 109 min | 1.452 |
| 4 Rasen 4, halbschattig | 2,2 | 17,0 (7) | 1 × je Woche | 15,7 l/m², 105 min | 983 |
| 5 Gemüse | 3,5 | 17,0 (4) | 2 × je Woche | 12,3 l/m², 56 min | 404 |
| 6 Stauden | 1,8 | 25,0 (7) | 1 × je Woche | 12,3 l/m², 63 min | 283 |
| 7 Hecke | 1,8 | 25,0 (7) | 1 × je Woche | 14,7 l je m, 98 min | 468 |

Zusammen **6,8 m³**, davon Rasen 83 %. Abstimmen: je Zone von 140 % auf
100 %; Streifen je 1 m 91–109 % des Solls, der Übergang Zone 2/3 91–93 %
(ohne Abstimmen nach der Prüfung 84–86 %); 15 % der Rasenzellen liegen
unter 90 % (Ränder und Übergang). Wochenplan: Mo Zone 3 (109 min) · Di 4
(105) · Mi 7 + 5 (154) · Do 2 + 1 (139) · Fr 6 (63) · Sa 5 (56) · So 2 + 1
(139). **Hitzewoche** (ET0 5,5): 10,7 m³; Rasen 1, 2 und Gemüse alle
2 Tage, Rasen 3 und 4 2 × je Woche, Stauden 1 × (99 min); die Hecke
(1 × 154 min) passte mit den „alle 2 Tage“-Zonen nicht in den Morgen und
weicht auf 2 × je Woche je 77 min aus; längster Morgen 205 min. Satz:
„Alle Rasen-Zonen, Gemüse und Hecke öfter, Stauden länger.“
**Regenwasser:** Dach 108 m² → 62,2 m³ im Jahr, 78 l je mm; 5 m³
reichen etwa 5 Tage, ohne Rasen 4,3 Wochen.

**Boden gegen Ratgeber** (Rasen sonnig, Rotordüse): Sand alle 2 Tage je
5,6 l/m² (öfter und weniger als „10–15 l alle 3–4 Tage“: der angenommene
Speicher von 10 mm trägt keine 4-Tage-Lücke), lehmiger Sand und Ton
2 × je Woche je 9,8, Schluff und Lehm 1 × je Woche je 19,6 – je Woche
immer 20 l/m², bei Hitze 31. Durchgänge (Pfützen-Vorrat 2 mm): Sand und
lehmiger Sand 1, Schluff 3, Lehm 4, Ton 5; Sprühregner auf Schluff 11,
Lehm 12, Ton 7 → zu viele.

**Weitere Formen:** Quadrat 10 × 10 → 9 Regner, 16,7 l/min, 2 Zonen,
100 %; L-Form → 12 Regner, 3 Zonen, 78,8 %; Reihenhaus 6 × 12 →
Rotordüse, 6 Regner, 12,0 l/min, **1 Zone** (mit Sprühregnern 12 Regner,
56,5 l/min, 4 Zonen); groß 30 × 24 → 25 Rotordüsen, 131 l/min, 11 Zonen;
**Rest-Rasen mit Loch und schräger Grenze** → 17 Regner, 45,9 l/min, 0 %
„kaum“, 5,6 % „zu wenig“, 91,5 % „passt“, 2,8 % „mehr“, nichts aufs Beet.
**Fehlerfälle** (Quadrat 15 × 15): Kopf an Kopf 100 %; Wurfweite 0,7 ×
Abstand: 10,7 % „kaum“, 16,0 % „zu wenig“, 3,6 % „viel zu viel“; nach
außen gedreht: 75 % daneben. **Hauptrichtung in Metern:** 5 × 3-m-Beet
bei 0°, 17°, 30°, 45° genau.

**Leitungen (grob, L1-Spannbaum je Zone):** Haupt 2,9 m, Rasen 19,4 /
25,2 / 31,1 / 36,9 m, Gemüse 1,7 m, Stauden 20,5 m, Hecke 2,9 m → 141 m,
mit Zugabe **155 m** (größte Zone 803 l/h → 25 mm); Tropfrohr 160 m, mit
Zugabe 176 m. **Teileliste:** Regner 12 (4 / 6 / 2), 7 Magnetventile,
Steuergerät ab 7 Zonen, Kabel 8 Adern, Filter und Druckminderer 3.

**Was die Probe nicht zeigt:** das Füllen von Lücken, Wege um
Hindernisse, echte Verteilprofile, die Nordabweichung, beliebig gedrehte
Rasenflächen, Rechenzeit am iPhone. Sie rechnet in Bildschirm-Metern (x
nach Osten, y nach Süden, Winkel ab Osten im Uhrzeigersinn).

Die Skizzen (`skizze-1-…` bis `skizze-10-…`) zeigen diese Zahlen; sie
sind mit `werkstatt-bw/einarbeiten/skizzen.mjs` gezeichnet, die Leisten
mit dem Leisten-Maß (3.10); angesehen mit den Schriften der App
(`werkstatt-bw/einarbeiten/blick.cjs`).

---

## 9 Quellen

Über die vier Recherchen, die zwei Prüfungen und das Einarbeiten
(25.12.2026). WebFetch war für mehrere Seiten gesperrt (u. a.
lwg.bayern.de, hunterirrigation.com, dvs-beregnung.de, dehoust.com,
support.rainmachine.com) – gelesen wurden dort nur Auszüge der Websuche.
Vor dem Einbau sind die Originale zu prüfen.

- LWG Bayern, Bewässerung im Haus- und Kleingarten –
  https://www.lwg.bayern.de/mam/cms06/gartenakademie/dateien/bewaesserung_bericht_4.pdf
- LWG Bayern, Merkblatt Bewässerung Hausgarten („Durchfluss in
  Abhängigkeit vom Fließdruck messen“) –
  https://www.lwg.bayern.de/mam/cms06/landespflege/dateien/bewaesserung_hausgarten.pdf
- LWG Bayern, Standortangepasste Bewässerung –
  https://www.lwg.bayern.de/mam/cms06/landespflege/dateien/bewaesserung_abschlussbericht.pdf
- DVS, Durchfluss messen (gedrosselt auf 3,5 bar) –
  https://dvs-beregnung.de/messgeraet-druck-durchfluss-bestimmung-verfuegbare-wassermenge-inkl-digitalem-infomaterial
- DVS, Trinkwasser-Trennstation (unterirdisch: Kategorie 5) –
  https://dvs-beregnung.de/pumpen/trinkwasser-trennstation.md
- haustechnikdialog, Bewässerungsanlagen und DIN EN 1717 –
  https://www.haustechnikdialog.de/News/17319/Absicherung-der-Trinkwasserhygiene-nach-DIN-EN-1717-bei-Gefaehrdungen-durch-Rueckverkeimung-Bewaesserungsanlagen-erfordern-hydraulische-Abtrennung-vom-Trinkwassernetz
- DVGW, Kategorie 5 und freier Auslauf (Beispiel Viehtränken) –
  https://www.dvgw.de/medien/dvgw/leistungen/publikationen/twin-viehtraenken.pdf
- Dehoust, Trennstationen (Dauerleistung hängt vom Trinkwasserzulauf ab;
  Suchauszug) – https://www.dehoust.com/Downloads/Prospects/de-DE/dhpp_Trennstationen_Kat5_202206.pdf
- AVBWasserV § 12 – https://www.gesetze-im-internet.de/avbwasserv/__12.html
- Trinkwasserverordnung 2023, § 12 – https://www.gesetze-im-internet.de/trinkwv_2023/__12.html
- Stadt Bochum, Merkblatt Brunnen (§ 49 WHG) –
  https://www.bochum.de/C125830C0042AB74/vwContentByKey/W2BVNHWK996BOCMDE/$FILE/Merkblatt_Brunnen.pdf
- Kreis Düren, Merkblatt Hausbrunnen –
  https://kreis-dueren.de/kreishaus/amt/amt66/pdf/16_Merkblatt_Hausbrunnen_Stand-08-2022.pdf
- UC ANR, Eisen und Mangan verstopfen Tropfbewässerung –
  https://ucanr.edu/site/maintenance-microirrigation-systems/groundwater-clogging-problems-7
- Hunter, MP Rotator Datenblatt (2,8 bar) –
  https://hunterirrigation.com/sites/default/files/CA-Cutsheet-MP-Rotator-DE.pdf
- Hunter, Planungsleitfaden private Grünflächen –
  https://www.hunterirrigation.com/sites/default/files/2025-06/LIT-226-RevI-DG-ResidentialSystem-DE-web.pdf
- Oklahoma State University, Druck in der Hausbewässerung (Sprühdüsen
  30 psi) – https://extension.okstate.edu/fact-sheets/managing-pressure-in-the-home-irrigation-system
- Rain Bird, Sprühdüsen bei 30 psi – https://www.rainbird.com/prs
- Zyklus und Pause (Cycle and Soak), Formel der Laufzeit je Durchgang –
  https://open-exam-prep.com/study-guides/irrig-cit/hydraulic-math-auditing/cycle-soak-water-management ;
  https://www.heathtx.com/wp-content/uploads/2023/04/preventing-runoff-with-cycle-and-soak-irrigation.pdf
- DWD, Bewässerungsintervall –
  https://www.dwd.de/DE/fachnutzer/landwirtschaft/dokumentationen/allgemein/bewaesserungsintervall_doku.html
- DWD, tägliche potentielle Verdunstung (Raster, CC BY 4.0) –
  https://opendata.dwd.de/climate_environment/CDC/grids_germany/daily/evapo_p/BESCHREIBUNG_gridsgermany_daily_evapo_p_de.pdf
- Klimaatlas NRW, klimatische Wasserbilanz –
  https://www.klimaatlas.nrw.de/klima-nrw-monitoring/umwelt/wasserwirtschaft-und-hochwasserschutz/klimatische-wasserbilanz
- UC ANR, Kc für Rasen –
  https://ucanr.edu/site/center-landscape-urban-horticulture/turfgrass-crop-coefficients-kc
- WUCOLS (UC) – https://ucanr.edu/media/238156 ; Landschaftskoeffizient –
  https://watereuse.org/salinity-management/ew/ew_9d.html
- HLNUG, nFK nach Bodenart –
  https://www.hlnug.de/static/medien/boden/fisbo/bk/bfd50/extdoc/kenn_nfk.html
- Cornell, Infiltration nach Bodenart – https://nrcca.cals.cornell.edu/soil/CA2/CA0211.1.php
- Irrigation Association, Distribution Uniformity –
  https://www.irrigation.org/IA/FileUploads/IA/Resources/TechnicalPapers/2004/UsingDistributionUniformityToEvaluateTheQualityOfASprinklerSystem.pdf
- Rain Bird, Niederschlagsraten –
  https://www.rainbird.com/de/professionals/tipp-zum-bewaesserungsdesign-berechnung-von-niederschlagsraten
- Rain Bird, Regnerabstandsmuster –
  https://www.rainbird.com/de/professionals/tipp-zum-bewaesserungsdesign-regnerabstandsmuster
- Rain Bird, häufige Planungsfehler – https://www.rainbird.com/homeowners/common-design-problems
- aqua-naturale, Regner-Leistungsdaten – https://www.aqua-naturale.de/regner-leistungsdaten
- DVS, Beete und Hecken (Tropfrohr) – https://dvs-beregnung.de/beete-hecken-bewaesserung
- GARDENA, FAQ Sprinklersystem-Planer –
  https://www.gardena.com/de/c/entdecke/mygarden/planungstool/faq-gartenplaner/sprinklersystem-planer
- Forum: DVS-Planer senkte den Durchfluss still –
  https://www.energiesparhaus.at/forum-feedback-zu-rasenbewaesserungsplan/54810
- EPA WaterSense, wassersparende Gärten –
  https://www.epa.gov/sites/default/files/2017-01/documents/ws-outdoor-water-efficient-landscaping.pdf
- Colorado State University, Schatten braucht weniger Wasser –
  https://extension.colostate.edu/resource/watering-efficiently/
- Umweltbundesamt, effiziente Bewässerung –
  https://www.umweltbundesamt.de/effiziente-bewaesserungssysteme-in-der-0?parent=83599
- Umweltbundesamt, Regenwasser –
  https://www.umweltbundesamt.de/umwelttipps-fuer-den-alltag/tipps-fuer-eine-nachhaltige-regenwassernutzung
- Landeswassergesetz NRW, § 44 – https://lexmea.de/de/gesetz/lwg-nrw/44
- Open-Meteo – https://open-meteo.com/en/terms ; Bright Sky – https://brightsky.dev/
- Werkstatt (nicht im Projekt): `/tmp/claude-0/s/097523609901/scratchpad/werkstatt-bw/`
  – `fachwissen/`, `andere-planer/`, `einbau/`, `darstellung/`,
  `pruefung-fach/`, `pruefung-nutzen/`, `einarbeiten/` (leiste-mass.mjs,
  skizzen.mjs, blick.cjs, hauptrichtung-meter.mjs, Ergebnisse).
