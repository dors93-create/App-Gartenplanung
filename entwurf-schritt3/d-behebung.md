# Schritt 3 – Funde der Prüfung D: Umgang und Behebung

Stand 24.12.2026 · Arbeitskopie `ist3`, Zweig `claude/wip-schritt3`.
Geändert sind nur die neuen Dateien von Schritt 3 (Abschnitt 7.1 des Bauplans):
`src/planblatt.js`, `src/planansicht.js`, `src/planansicht.css`,
`src/schriftmasse.js` (neu erzeugt), `werkzeuge/schriftmasse-erzeugen.cjs`,
`tests/plandaten.test.mjs`, `tests/planblatt.test.mjs`,
`tests/planansicht.test.cjs`, `tests/planansicht-seite.html`,
`tests/daten/plan-beispiele.mjs`. Keine Datei der App, kein `package*.json`,
kein `index.html`, keine `style.css`, keine `CLAUDE.md`.

Hilfsskripte, Ausgaben und Bilder liegen in
`/tmp/claude-0/s/097523609901/scratchpad/werkstatt3/d-behebung/` (im Folgenden
`W/`). Die Kopie `W/vorher/` ist der Stand vor der Behebung (Code von
`dc188d0`) – gegen sie liefen die neuen Prüfungen zur Gegenprobe.

## Ergebnis

- **16 Funde nachgeprüft, alle echt.** 12 ganz behoben, 4 behoben mit einem
  begründet abgelehnten Teil (F3, F8, F10, F15). Bei F16 (A4b nicht
  verlässlich) ist die Ursache die Last der Maschine; der Sollwert bleibt.
- **Je Fund eine neue Prüfung, die ohne die Behebung scheitert.** Gegenprobe
  gegen `W/vorher/`: `planblatt.test.mjs` 101 von 118 (17 Fehler),
  `planansicht.test.cjs` Teile 1.1, 1.2 und 12: 82 von 107 (25 Fehler).
  Zusätzlich 15 Mutanten des neuen Stands: 14 erkannt, der 15. ändert nichts
  (siehe F2).
- **Alle Tests grün:**
  - `node tests/plandaten.test.mjs` → `ERGEBNIS: 129 von 129` (vorher 127)
  - `node tests/planblatt.test.mjs` → `ERGEBNIS: 118 von 118` (vorher 100)
  - `node tests/planansicht.test.cjs http://127.0.0.1:5321/` (eigener
    Vite-Server) → `ERGEBNIS: 379 von 379` (vorher 310)
  - `npm test` (unverändert) → Exit 0, alle 10 Testdateien grün
  - `node werkzeuge/schriftmasse-erzeugen.cjs --pruefen` → „aktuell“

| Nr | Fund | Schwere | Umgang | neue Prüfung |
|---|---|---|---|---|
| F1 | Seitenlängen überdecken sich an Innenecken | mittel | behoben | Z4 (Innenecken), A16 (Teil 1) |
| F2 | Testlücken: 8 Mutanten bestehen | mittel | behoben (Prüfungen ergänzt) | P8, Z4, Z6, Z8, Z10, A16 |
| F3 | Kennung bei kleinem Maßstab nicht gezeichnet | niedrig | behoben, ein Teil abgelehnt | Z12 bei 9 und 2 px/m |
| F4 | riesiger Garten gezoomt über 1,5 MB | niedrig | behoben | Z11 (1- bis 8-fach) |
| F5 | Zeichen außerhalb der Breiten-Tabelle | niedrig | behoben | Z6, A16 (Teil 1, 12q) |
| F6 | gerade liegende Zwischenpunkte | niedrig | behoben (entschieden: wie die Karte) | Z4 |
| F7 | Tipp auf ein Etikett | mittel | behoben | A3 (Teil 12, 12b) |
| F8 | leerer Rand: zwei Finger, Finger hebt ab | mittel | behoben, zwei Teile abgelehnt | A4b (Teil 12c, 12d) |
| F9 | nach Drehen/Einpassen Objekt unter der Karte | mittel | behoben | A3/A8 (12e, 12f, 12g) |
| F10 | Antippen gilt als „selbst verschoben“ | mittel | behoben, ein Teil abgelehnt | A3/A4/A8 (12h, 12i) |
| F11 | Legende geht beim Drehen zu | niedrig | behoben | A6/A8 (12j, 12k) |
| F12 | Fokus nach „Einpassen“, Tab-Reihenfolge | niedrig | behoben | A5 (12l) |
| F13 | toter Eintrag im Verlauf nach Neuladen | niedrig | behoben (anders als vorgeschlagen) | A7 (12m, 12n) |
| F14 | ohne showModal öffnet nichts | niedrig | behoben | A7 (12o) |
| F15 | Vorlese-Programme | niedrig | Ansage behoben, Liste abgelehnt | A9 (12p) |
| F16 | A4b nicht verlässlich grün | niedrig | Ursache geklärt: Last; Messung im Test erweitert | A4b (Teil 4) |

---

## F1 – Seitenlängen überdecken sich an Innenecken (mittel) – behoben

**Nachgeprüft:** Das Skript der Prüfung, kopiert nach
`W/nachpruefung/r2-seitenlaengen-ueberdeckung.mjs`. Am alten Stand meldete es
„12 von 36 Zeichnungen mit überdeckten Seitenlängen“. Die neue Prüfung Z4
mit Nische, Treppe und Versatz scheiterte am alten Stand: „Nischenweg 1
(Nische)/iPhone SE/skizze: Seite 6 m ↔ Seite 6 m …“ (`W/planblatt-vorher.log`).

**Behebung (`planblatt.js`, `seitenLaengen`):** Jede Seite bekommt eine Liste
möglicher Plätze: zuerst die Mitte des sichtbaren Stücks, dann schrittweise
zu beiden Enden hin. Die Zahl bleibt dabei ganz neben ihrer Seite, mit 5 px
Luft. Die längeren Seiten werden zuerst gesetzt. Jede Zahl nimmt den ersten
Platz, der im Rahmen liegt, keine gesetzte Zahl berührt (2 px wie Z4) und über
keine Grenze des Grundstücks ragt (gerechnet am gedrehten Kasten). Findet sie
keinen, bleibt die kürzere Seite ohne Zahl; hineingezoomt hat sie Platz.

**Prüfung:** Drei Gärten mit Innenecken (`inneneckenGarten` in
`tests/daten/plan-beispiele.mjs`) laufen in allen Prüfungen von Z1/Z4/Z6/Z13
mit, dazu 1,5-fach gezoomt am iPhone SE und 13. Neu in Z4: „Innenecken …: 91
Zahlen an kurzen Seiten, keine überdeckt eine andere“. Im Browser (A16,
Teil 1) gilt das in allen 7 Fenstergrößen, gemessen mit getBBox.
**Nachher:** `node W/nachpruefung/r2-seitenlaengen-ueberdeckung.mjs` →
„0 von 36 Zeichnungen mit überdeckten Seitenlängen“ (`W/nachpruefung/r2-nachher.txt`).
Bilder: `W/bilder/nische-iPhoneSE-skizze.png`, `W/bilder/treppe-iPhoneSE-sauber.png`.

## F2 – Testlücken: 8 Mutanten bestehen alle Prüfungen (mittel) – behoben

**Nachgeprüft** mit eigenen Mutanten des neuen Stands. Das Werkzeug
`W/skripte/mutanten.mjs` macht je Kopie eine Änderung und lässt beide
Einheitstests laufen (Ergebnis in `W/mutanten-ergebnis.txt` und `-2.txt`).

| Mutante | erkannt von |
|---|---|
| m04 Objekte bis 150 m | P8 neu: Baum 40 m draußen → „ausserhalb 0“ statt 1 |
| m07 Rahmen nicht begrenzt | P8 neu: Zaun 100 m → Osten „75,98 m“ statt 16 m |
| m12 Seitenlängen innen | Z4 neu: Lage der Seitenlängen |
| n1 Seitenlängen auf der Linie | Z4 neu (und „24 m, 24,6 m …“) |
| n9 Zahlen an zu kurzen Seiten | **gleichwertig**: Die zweite Prüfung (sichtbares Stück ≥ Zahl + 10 px) schließt dieselben Seiten aus; beide Prüfungen weg (n9b) erkennt Z4 neu |
| m13 Emoji 0,6 statt 1,2 | Z6 neu: Schätzung ≥ gemessene 1,248; Browser: A16 (Teil 12q) |
| m17 „noch offen“ über den Objekten | Z8 neu: Gruppe „offen“ vor allen Objekt-Gruppen |
| n8 Rest-Rasen mit Rand um Löcher | Z10 neu: Rand nur außen (Lochweg: 101 statt 1 Ring) |
| n5 (Etikett innen ohne Wackeln) | Z4 neu: Etikett samt Wackeln ganz in seiner Fläche |

Dazu Rückfälle der Behebungen: r1 (Seitenlängen ohne Prüfung), r3 (Fugen erst
ab 11,25 px/m), r4 (nie „dicht“), r5 (Chinesisch schmal geschätzt), r6 (ohne
die Ecken der Flurstücke). Alle werden erkannt. (Eine erste Fassung von r3
war falsch gebaut: Sie ließ die leere Merkmal-Gruppe stehen. Die berichtigte
Fassung in `W/mutanten-ergebnis-2.txt` wird erkannt.)

**Mehr als eine Lücke:** Der Mutant n5b (Setzer ohne Wackeln) bestand nicht
nur, er war der alte Stand. Mit ihm ragte ein Etikett tatsächlich aus seiner
Fläche („Probeweg 9 … Carport · …“). Behoben in `passtInnen`: Gerechnet wird
jetzt mit dem Kasten samt Wackeln der Skizze. Damit die Prüfung das
nachrechnen kann, gibt `zeichnePlan` je Etikett und Seitenlänge auch seine
vier Ecken aus (`ecken`), so schräg, wie es dasteht.

## F3 – Kennung bei kleinem Maßstab nicht gezeichnet (niedrig) – behoben, ein Teil abgelehnt

**Nachgeprüft:** Die neue Prüfung Z12 bei 9 und 2 px/m scheiterte am alten
Stand: „terrasse (skizze): nichts | gartenhaus (L-Form) …“, und bei 2 px/m
„terrasse/weg (skizze, ΔE00 4,4): beide ohne Merkmal“ (`W/planblatt-vorher.log`).

**Behebung (`planblatt.js`):**
- **Terrasse:** Die Fugen stehen bei jedem Maßstab da. Eine Plattenreihe ist
  mindestens 4,5 px hoch (`fugenMuster`), bei kleinem Maßstab also gröber als
  die echten 80 × 40 cm. Damit passt die Terrasse am Handy auch zur Legende.
- **Gartenhaus, das kein (fast) Rechteck ist:** Es bekommt ein **Satteldach**,
  kein Walmdach. Der First läuft in der langen Richtung des Rechtecks um die
  Form (`rechteckUm`), dazu eine helle und eine dunkle Dachhälfte, auf die
  Form zugeschnitten (`zugeschnitten`, clipPath). Z10 bleibt: Walmdach nur bei
  Rechtecken. Kennung: „Fläche, Walmdach (andere Formen: Satteldach)“.
- **Gewächshaus, das kein Rechteck ist:** Die Sprossen stehen im Rechteck um
  die Form und sind auf sie zugeschnitten.

**Prüfung (Z12 neu):** Bei 9 px/m ist jedes Merkmal jedes Typs gezeichnet. Je
zwei Einträge mit ähnlicher Farbe (ΔE00 < 10 in einer der 8 Sichten) haben
verschiedene gezeichnete Merkmale – auch „mittel“ des Gartenhauses und die
L- und Trapezformen. Bei 2 px/m hat jeder Typ mindestens ein Merkmal, die
Terrasse ihre Fugen, Gartenhaus und Gewächshaus jeder Form das ihre. Bilder:
`W/bilder/eckig-*-14pxm.png`, `-9pxm.png`, `-2pxm.png`.

**Abgelehnt: Halme und Splitt unter 3 px/m als gröberes Muster.** Der Bauplan
verlangt in Z13 ausdrücklich: unter 3 px/m keine Halme und keine Splitt-Körner
im SVG. Eine Prüfung des Bauplans darf ich nicht abschwächen. Darum
unterscheiden sich **Weg und Rasen unter 3 px/m** weiter nur in der Farbe
(ΔE00 6,2). Die neue Prüfung bei 2 px/m nimmt genau dieses Paar aus und sagt
es. Terrasse/Weg und Terrasse/Rasen sind durch die Fugen getrennt.
**Für den Bauplan:** Halme und Splitt sind Muster in Bildpunkten. Sie kosten
je Fläche einen Pfad, sind bei jedem Maßstab gleich gut zu sehen, und unter
3 px/m ist ein Weg ohnehin ein schmales Band. Mein Vorschlag: sie unter
3 px/m behalten und Z13 entsprechend ändern. Das entscheidet, wer den Bauplan
verantwortet.

## F4 – Riesiger Garten gezoomt über 1,5 MB (niedrig) – behoben

**Nachgeprüft:** `node W/skripte/groesse-riesig.mjs` zeigt die Bytes je Typ.
Bei 3 px/m sind die **Bäume** 1.143 von 1.749 KB, je Baum 1.779 Byte (Umriss
659, Schatten 528, Füllung 592; `W/skripte/baum-teile.mjs`). Die
vorgeschlagene Behebung (Vereinfachung an der Zahl der Objekte) hätte nur
56 KB gespart (3 px/m: 1.749 → 1.693 KB), denn die Vereinfachung lässt Tupfen,
Halme und Splitt weg, nicht die Bäume.

**Behebung (`planblatt.js`):** Neu ist die Regel **„dicht“**: Können mehr als
400 Objekte zugleich im Bild stehen (`hoechstensImBild`), zeichnet der Stift
die Kronen sparsamer – Umriss mit einem Strich, Schatten-Sichel erst ab 12 px
Radius, Schraffur ein Viertel weiter. Gezählt wird auf einem Raster mit
Zellen von einem Viertel der Bildgröße: das dichteste Stück aus 5 × 5 Zellen.
Das hängt nur von Plan, Maßstab und Bildgröße ab, nicht vom Ausschnitt; beim
Verschieben bleibt das Bild Strich für Strich gleich (Z3 grün). Der
Zwischenspeicher führt „dicht“ im Schlüssel. Die Vereinfachung unter 3 px/m
nach dem Bauplan bleibt unverändert. Gärten bis 400 Objekte betrifft das nie.

**Prüfung (Z11 neu):** „riesig am iPhone 13, 1- bis 8-fach gezoomt: SVG
höchstens 1,5 MB“ → Skizze höchstens 1.401 KB, Sauber 983 KB.
`node W/skripte/riesig-sweep.mjs` (alter gegen neuer Stand,
`W/riesig-sweep-vorher.txt` / `-nachher.txt`):

| größtes SVG beim Zoomen | vorher | nachher |
|---|---|---|
| iPhone 13 Skizze | 1.759 KB | 1.401 KB |
| iPhone SE Skizze | 1.663 KB | 1.316 KB |
| iPhone 13 quer Skizze | 2.083 KB | 1.604 KB |
| Sauber (alle drei) | bis 1.254 KB | bis 1.048 KB |

**Offen:** Quer am iPhone 13 bleibt das SVG mit 1,57 MB knapp über 1,5 MB.
Quer zeigt bei 5 px/m 767 Objekte zugleich. Z11 misst wie der Bauplan am
iPhone 13 hochkant. Ob quer flüssig bleibt, zeigt D7 (Rückfall: `koernung`).

## F5 – Zeichen außerhalb der Breiten-Tabelle (niedrig) – behoben

**Nachgeprüft:** In Chromium gemessen (`node W/skripte/emoji-breite.mjs`):
- Emoji (auch Flagge, Familie, Daumen, „1️⃣“): **1,248** Schriftgrößen – die
  Schätzung 1,2 war zu schmal
- chinesische, japanische, koreanische Zeichen: 1,0 bis 1,02
- Arabisch 0,64, Griechisch 0,49 bzw. 0,66, Hebräisch bis 0,73, Thai 0,61

Die neue Browser-Prüfung (Teil 12q) scheiterte am alten Stand:
„skizze 19px „🌹🌹…“ …“ und „Russisch, Chinesisch, Ziffern im Kästchen“.

**Behebung:**
- Kyrillisch (U+0400–045F, Ґ ґ, №) steht jetzt in der Tabelle. Beide
  Schriften haben es: `werkzeuge/schriftmasse-erzeugen.cjs` erweitert, die
  Tabelle neu erzeugt (Caveat 434, Geist 426 Zeichen).
- `textBreite`: Emoji 1,25 (`EMOJI_BREITE`). Als Emoji zählt jetzt auch eine
  Folge mit U+FE0F oder U+20E3. Breite ostasiatische Zeichen 1,05
  (`BREIT_BREITE`). Jedes andere fehlende Zeichen mindestens 0,75
  (`ERSATZ_BREITE`). Lieber etwas zu breit: Dann bleibt ein Etikett höchstens
  weg, statt ein anderes zu überdecken.
- `planansicht.js`: Vor dem ersten Zeichnen lädt das Blatt die Schriftdateien
  für genau die Zeichen, die es zeigt (`zeichenDesBlatts`). Sonst stünde ein
  kyrillischer Name zuerst in einer breiteren Ersatzschrift da. Das sah man an
  der Messung der Prüfung (r8: „Russisch +11,2 px“ – die kyrillische Datei war
  noch nicht geladen).

**Prüfung:** Z6 (Kyrillisch in jedem Schnitt, Schätzungen nicht unter den
Messwerten); A16, Teil 12q: Bei 120 Texten in beiden Schriften und Größen ist
jeder im Browser höchstens so breit wie sein Kasten – Deutsch, Emoji, Ziffern
im Kästchen, Türkisch, Polnisch, Russisch, Griechisch, Arabisch, Hebräisch,
Thai, Hindi, Chinesisch. A16, Teil 1: Gärten mit russischen, chinesischen
und Tasten-Emoji-Namen überdecken sich in allen 7 Fenstergrößen nicht.
`node W/nachpruefung/r9-namen-ueberdeckung.mjs` → überall „überdeckt: keine;
aus dem Rahmen: keine“ (vorher am iPhone 13 drei Überdeckungen).

**Abweichung vom Bauplan:** Z6 nennt „1,2 Schriftgrößen“ für ein Emoji.
Gemessen sind 1,248, darum gilt jetzt 1,25.

## F6 – Gerade liegende Zwischenpunkte (niedrig) – behoben, entschieden: wie die Karte

**Nachgeprüft:** `W/nachpruefung/r1-seitenlaengen-karte.mjs` am alten Stand:
- Fall A: Karte „12 m, 18 m, …“, Blatt „30 m“
- Fall B: Karte je „15 m“, Blatt „30 m“

Die neue Prüfung scheiterte am alten Stand: „… → 20 m, 20 m, 30 m, 30 m“; mit
1 mm Versatz dagegen „12 m, 18 m, …“.

**Entscheidung:** Das Blatt bemaßt wie die Karte die Seiten der Flurstücke,
soweit sie außen liegen. Das verspricht `plandaten.js` („dieselben Zahlen wie
auf der Karte“), und es hängt nicht vom Zufall der Koordinaten ab. Die
gemeinsame Grenze zweier Flurstücke liegt innen: Sie ist fein gestrichelt und
trägt keine Zahl (die Karte bemaßt sie, das Blatt nicht – „Seitenlängen
außen“, Bauplan 5.4).

**Behebung (`planblatt.js`, `seitenRingeVon`):** Für die Bemaßung kommen die
Ecken der Flurstücke wieder in die vereinigten Ringe. Gemeint sind Ecken, die
höchstens 1 cm neben einer Seite liegen und mehr als 1 mm von ihren Enden
entfernt sind. Gezeichnet wird die Grenze wie bisher aus der Vereinigung.

**Prüfung (Z4 neu):**
- „Grenzpunkt genau auf der geraden Südseite: „12 m“ und „18 m“ wie auf der
  Karte“
- „… mit 1 mm Versatz dasselbe“
- „zwei Flurstücke: je „15 m“ und „15 m“, die gemeinsame Grenze ohne Zahl“

Die Lage-Prüfung von F2 rechnet die Seiten unabhängig nach derselben Regel.
**Nachher:** `r1` und `r1b`: Blatt = Karte in beiden Fällen, bei 0 bis 5 cm
Versatz (`W/nachpruefung/r1-nachher.txt`, `r1b-nachher.txt`).
**Für den Bauplan:** Abschnitt 5.4 um diesen Satz ergänzen.

## F7 – Tipp auf ein Etikett öffnet nicht sein Objekt (mittel) – behoben

**Nachgeprüft (Teil 12 am alten Stand):** „„Hauszugang · 7 m²“ → Steckbrief
„Noch offen““, „„Gartenteich · 14 m²“ → …“, „„Ligusterhecke · 5,7 m“ → kein
Steckbrief“ – am iPhone 13 wie am Rechner.

**Behebung (`planansicht.js`, `tippe`, `etikettBei`):** Vor `objektBei` wird
geprüft, ob der Tipp auf einem gesetzten Etikett liegt oder höchstens 6 px
daneben (`ETIKETT_TREFFER_PX`). Gemessen wird am Etikett selbst, so schräg,
wie es dasteht (seine Ecken). Bei mehreren gilt das nächste. Dann gilt das
Objekt dieses Etiketts, bei „noch offen“ der offene Rest.

**Prüfung (A3, Teil 12 und 12b):** Jedes sichtbare Etikett wird angetippt und
muss den Steckbrief seines Objekts öffnen: iPhone 13 11 Etiketten, davon 9
neben ihrem Objekt; Rechner 20, davon 16. Nach „×“ ist der Plan jedes Mal
wieder eingepasst.

## F8 – Leerer Rand: zwei Finger, Finger hebt ab, zügiger Zug (mittel) – behoben, zwei Teile abgelehnt

**Nachgeprüft (Teil 12c/12d am alten Stand), 3,2-fach gezoomt:**
- zwei Finger schieben gemeinsam: Streifen 100 px (SE 60 px), keine Zeichnung
  im Zug
- einer hebt ab: Streifen 88 px (SE 35 px), keine Zeichnung im Zug

**Behebung (`planansicht.js`):**
- **Zwei Finger schieben:** Solange sich ihr Abstand um höchstens 3 % ändert
  (`ZWEI_FINGER_RUHIG`), verschieben sie nur. Dann wird wie beim Ziehen mit
  einem Finger schon in der Geste nachgezeichnet. Danach zoomen sie, gerechnet
  ab der Grenze, damit nichts springt. Der Browser meldet jeden Finger einzeln
  (einmal ist der eine schon weiter). Darum rechnet das Blatt die zwei Finger
  einmal je Bild, wenn beide gemeldet sind (`zweiFingerSchritt`,
  requestAnimationFrame). Ohne das galt ein gemeinsamer Zug sofort als Zoom
  (gemessen: 0 Zeichnungen im Zug).
- **Ein Finger hebt ab:** Was die zwei Finger gezoomt haben, wird sofort
  übernommen (begrenzen, neu zeichnen). Der übrige Finger verschiebt im neuen
  Maßstab, und es wird wieder nachgezeichnet.

**Prüfung (A4b, Teil 12c iPhone 13 mit Pixeldichte 3, Teil 12d iPhone SE):**
In beiden Fällen in keinem Bild ein Streifen ohne Plan (0 px); 1–2
Zeichnungen schon im Zug; danach ist das Bild scharf.
Nebenwirkung, im Sollwert: A4 misst jetzt × 3,11 statt × 3,2 (erlaubt
± 0,2). Die ersten 3 % des Aufziehens verschieben nur.

**Abgelehnt:**
1. **Zwei Finger zoomen und schieben zugleich (Fall C):** In der Geste bleibt
   es eine reine CSS-Vorschau (Bauplan 4.6). Ein Nachzeichnen bei jedem neuen
   Maßstab hieße jedes Mal eine ganze Zeichnung mit neuen Etiketten (der
   Zwischenspeicher gilt je Maßstab) – beim Beispielgarten 40–70 ms, beim
   großen über 200 ms je Bild. Nach dem Loslassen ist alles da.
2. **Ein Finger mit 2.000 px/s:** A4b verlangt 300 und 1.000 px/s. Mit 120 px
   Kulisse und höchstens alle 120 ms (`nachzeichnenImZugMs`, P18 prüft genau
   diesen Wert) reicht die Kulisse bis etwa 1.000 px/s. Schnelleres Wischen
   bleibt eine Frage für D7 am iPhone. Rückfälle stehen im Bauplan.

## F9 – Nach Drehen und „Einpassen“ liegt das Objekt unter dem Steckbrief (mittel) – behoben

**Nachgeprüft (Teil 12e/12f/12g am alten Stand):**
- „beispiel-1 gedreht (844 × 390): unter der Karte | beispiel-2 …“
- „gezoomt, Garage angetippt, dann „Einpassen“ …: unter true“

**Behebung (`planansicht.js`):** Nach jedem Neueinpassen bei offenem
Steckbrief rückt sein Objekt wieder neben die Karte: in `nachGroessenwechsel`,
`einpassen` und `neuEinpassen` (Stil, Legende am Rechner, Schrift). Gerechnet
wird dabei ohne das vorige Ausweichen (`ohneAusweichen`).

**Prüfung (A3/A8, Teil 12e iPhone 13 ↔ 844 × 390, 12f SE ↔ 568 × 320):**
Haus und Garage, gedreht und zurückgedreht, liegen nicht unter der Karte.
A3/A4, Teil 12g (SE quer): gezoomt, Garage angetippt, „Einpassen“ – die
Garage liegt nicht unter der Karte.

## F10 – Antippen verschiebt den Plan und gilt als „selbst verschoben“ (mittel) – behoben, ein Teil abgelehnt

**Nachgeprüft (Teil 12h/12i am alten Stand):**
- SE quer und SE: „selbstVerschoben: true, einpassenDa: true, nachher
  eingepasst: false“
- gedreht: Maßstab 7,23 statt eingepasst 4,71 px/m

**Behebung (`planansicht.js`):** Das Rücken für den Steckbrief merkt sich
`Z.ausweichen` ({ dx, dy }) und setzt `selbstVerschoben` nicht mehr. Kein
„Einpassen“; Drehen passt neu ein. Geht der Steckbrief zu, rückt der Plan
zurück (`rueckeZurueck`). Zoomt oder verschiebt die Nutzerin inzwischen
selbst, gilt ihre Ansicht (`uebernehmeCss` vergisst das Ausweichen).

**Prüfung (A3/A4/A8, Teil 12h SE quer, 12i SE):** Nach dem Tipp auf das Haus
rückt der Plan, aber ohne „Einpassen“. Nach „×“ ist er wieder eingepasst.
Danach gedreht ist er neu eingepasst wie frisch geöffnet.

**Abgelehnt: „Quer lieber seitlich ausweichen“.** Quer steht der Steckbrief
unten über die ganze freie Breite zwischen der linken Spalte und den Knöpfen
rechts (Bauplan 5.3; SE quer 244 px, iPhone 13 quer bis 440 px). Seitlich
käme das Objekt nie neben die Karte. Dass oben ein Stück des Grundstücks
fehlt, gilt jetzt nur noch, solange der Steckbrief offen ist.

## F11 – Offene Legende geht beim Drehen zu (niedrig) – behoben

**Nachgeprüft (Teil 12j/12k am alten Stand):** nach dem Drehen „legende:
false, expanded: false“, in beide Richtungen.

**Behebung (`nachGroessenwechsel`):**
- Wechsel nach „breit“: Legende auf (Spalte).
- Wechsel von „breit“ zum Handy: Legende zu.
- Zwischen hochkant und quer: Sie bleibt, wie sie war. Ist zugleich der
  Steckbrief offen, ist sie zu (am Handy höchstens eine Karte).

**Prüfung (A6/A8, Teil 12j iPhone 13 ↔ quer, 12k quer ↔ hochkant):** Die
Legende bleibt offen, „‹ Zurück“, Umschalter und Legende-Knopf bleiben
antippbar. A8 (Teil 8c, Rechner → 800 × 500 → zurück) bleibt grün.

## F12 – Tastatur: Fokus nach „Einpassen“, Tab-Reihenfolge (niedrig) – behoben

**Nachgeprüft (Teil 12l am alten Stand):**
- „Fokus … BODY …, danach zoomt + weiter (× 1,00)“
- Tab-Folge: „Zurück → Verkleinern → Vergrößern → Skizze → …“

**Behebung (`planansicht.js`):** Verschwindet „Einpassen“, während es den
Fokus hat, geht der Fokus aufs Blatt (`fokusAus`, in `zeichne`). Die
Reihenfolge der Teile folgt der Lage (`setzeLage`): Am Rechner stehen
„Einpassen“, − und + hinter Umschalter, Legende und Karten; am Handy steht
„Einpassen“ vor dem Fuß (er steht über ihm). Alles ist absolut platziert, die
Lage ändert sich dadurch nicht (A1 grün).

**Prüfung (A5, Teil 12l):** Nach Enter auf „Einpassen“ bleibt der Fokus im
Blatt (DIALOG), und + zoomt × 1,5. Die Tab-Folge ist Zurück, Skizze, Sauber,
Legende, Legende schließen, Verkleinern, Vergrößern.

## F13 – Toter Eintrag im Verlauf nach dem Neuladen (niedrig) – behoben, anders als vorgeschlagen

**Nachgeprüft (Teil 12m/12n am alten Stand):** Nach dem Neuladen und erneutem
Öffnen und Schließen liegt weiter ein Eintrag mit `gruenrissPlan` oben.

**Behebung (`legeEintragAn`):** Liegt beim Öffnen schon ein Eintrag des
Blatts oben, obwohl es zu ist, wird er mit `replaceState(null)` zu einem
gewöhnlichen Eintrag. Danach wird wie immer ein neuer angelegt.
**Warum nicht „weiterbenutzen“ (Vorschlag):** Nach dem Neuladen gehört der
Eintrag davor zur alten, verworfenen Seite. Ein Schritt zurück dorthin lädt
die Seite neu. Mit dem weiterbenutzten Eintrag hätten „‹ Zurück“ und die
Zurück-Wischgeste die App neu geladen (aus dem Editor heraus wäre der Editor
weg). Der eine zusätzliche Eintrag nach einem Neuladen bei offenem Blatt
bleibt; Einträge lassen sich nicht löschen. Er trägt aber kein
`gruenrissPlan` mehr und wird nicht mehr.

**Prüfung (A7, Teil 12m iPhone 13, 12n Rechner):** Neuladen bei offenem
Blatt, danach dreimal öffnen und mit „‹ Zurück“ schließen. Nach jedem
Schließen liegt kein `gruenrissPlan`-Eintrag oben; `history.length` bleibt
(4, 4, 4).

## F14 – Ohne showModal (Safari vor 15.4) öffnet nichts (niedrig) – behoben

**Nachgeprüft (Teil 12o am alten Stand):** „Konsole (warning): Planansicht:
Öffnen gescheitert TypeError: Z.dialog.showModal is not a function“.

**Behebung (`planansicht.js`):** Neue Helfer wie in `rueckfrage.js`:
- `dialogAuf`: `showModal()`, wenn es sie gibt, sonst das Attribut „open“
- `dialogZu`: `close()`, sonst das Attribut entfernen und selbst aufräumen
- `dialogOffen`: fragt das Attribut „open“

Kein Aufruf von `.open`, `.close()` oder `.showModal()` mehr außerhalb dieser
Helfer. Die Testseite fängt einen Fehler beim Öffnen ab und zeigt dann ihre
Meldung, statt stumm zu bleiben.

**Prüfung (A7/A11, Teil 12o):** `showModal` und `close` aus dem Prototyp
gelöscht. Das Blatt geht auf (Attribut „open“, mit Plan) und mit Esc und
„‹ Zurück“ wieder zu. Es bleibt kein Eintrag, es gibt keinen Seitenfehler.

## F15 – Vorlese-Programme (niedrig) – Ansage behoben, Liste abgelehnt

**Nachgeprüft (Teil 12p am alten Stand):** Es gibt keinen Bereich, der einen
Steckbrief ansagt.

**Behebung:** Ein unsichtbarer Bereich `.plan-ansage` (role="status",
aria-live="polite", in `planansicht.css` nur optisch verborgen). Beim Öffnen
eines Steckbriefs steht dort Titel und erste Angabe: „Steckbrief Garage:
Fläche 33 m²“, „Steckbrief Apfelbaum (Baum): Krone Ø 5 m“. Beim Schließen
ist er leer.

**Prüfung (A9, Teil 12p):** genau diese Texte, Rolle und aria-live stimmen,
der Bereich ist unsichtbar (1 × 1 px).

**Abgelehnt (vorerst): eine verborgene Liste aller Objekte als Knöpfe.** Die
Prüfung nennt sie „wenn gewünscht“; der Bauplan sieht keine Auswahl ohne
Zeigen vor. Das wäre eine neue Bedienung – eine Frage an die Nutzerin.

## F16 – A4b nicht verlässlich grün (niedrig) – Ursache geklärt, Sollwert bleibt

**Nachgeprüft:** `node W/skripte/a4b-pausen.cjs <Adresse> 5` zieht wie A4b je
fünfmal mit 300 und 1.000 px/s. Je Bild wird festgehalten, ob neu gezeichnet
wurde und wie lange das Rechnen dauerte.
- Neuer Stand, Last 1,0–1,4 (4 Kerne): längste Pause 17–50 ms. Das
  Nachzeichnen im Zug rechnet 0–1 ms; die Bilder daneben liegen 17–33 ms
  auseinander (`W/a4b-pausen-nachher.txt`).
- Als andere Arbeitsschritte die Last auf 3,5–6 trieben, kamen Pausen von
  67–117 ms – fast alle in Bildern ohne Nachzeichnen. Das gilt am alten wie am
  neuen Stand (`W/a4b-pausen-vorher.txt`, `W/a4b-pausen-nachher-unter-last.txt`).

Die Pausen kommen also von der Last der Maschine, nicht vom Nachzeichnen. Es
gibt nichts billiger zu machen: Das Rechnen kostet höchstens 1 ms, der Rest
ist das Malen des Bildes mit Buntstift-Filter.

**Umgang:** Der Sollwert (≤ 60 ms) bleibt. A4b schreibt jetzt zu jeder
längsten Pause, ob dabei nachgezeichnet wurde, wie lange das Rechnen dauerte
und welche Last die Maschine hatte. So ist ein Scheitern künftig zuzuordnen.
Im Gesamtlauf (Last 0,9):
- 300 px/s: längste Pause 50 ms (ohne Nachzeichnen), Rechnen 0–1 ms
- 1.000 px/s: 17 ms

Das Ruckeln am iPhone prüft weiter D7, Punkt 5.

---

## Weitere Änderungen, die zu den Behebungen gehören

- `planZustand` (nur für die Prüfungen) gibt je Etikett auch `ecken` und
  `innen` aus, dazu `ausweichen`.
- `zeichnePlan` gibt `dicht` zurück.
- Neue erfundene Gärten (`tests/daten/plan-beispiele.mjs`):
  `inneneckenGarten` (Nische, Treppe, Versatz), `zwischenpunktGarten`,
  `zweiFlurstueckeGarten`, `umgebungGarten`, `namenGarten` (Russisch,
  Chinesisch, Ziffern im Kästchen). Die Testseite führt sie in ihrer Liste.

## Für den Bauplan (Entscheidungen und Abweichungen)

1. **Seitenlängen (5.4):** „wie auf der Karte: die Seiten der Flurstücke,
   soweit sie außen liegen; die gemeinsame Grenze ohne Zahl“ (F6).
2. **Z6:** Emoji 1,25 statt 1,2 Schriftgrößen (gemessen 1,248) (F5).
3. **Z13 und Kennung (4.5):** Weg und Rasen unter 3 px/m ohne Merkmal. Mein
   Vorschlag: Halme und Splitt dort behalten (F3).
4. **Neu „dicht“ (4.5):** ab 400 Objekten zugleich im Bild sparsamere Kronen.
   Z11 ergänzt um den Zoom; quer am iPhone 13 bleibt 1,57 MB (F4).
5. **4.6 Zwei Finger:** Bis 3 % Abstandsänderung verschieben sie nur; A4
   misst × 3,11 (F8).
6. **4.6 Verlauf:** Ein Eintrag aus der Zeit vor dem Neuladen wird beim
   Öffnen neutralisiert, nicht weiterbenutzt (F13).

## Befehle der Prüfläufe

```
cd /tmp/claude-0/s/097523609901/scratchpad/ist3
node tests/plandaten.test.mjs                    # 129 von 129
node tests/planblatt.test.mjs                    # 118 von 118
WURZEL=$PWD CACHE=W/vite-cache-ist3 node_modules/.bin/vite \
  --config W/vite-werkstatt.config.mjs --port 5321 --strictPort &
PLAN_AUSGABE=W/test-ausgabe node tests/planansicht.test.cjs http://127.0.0.1:5321/
                                                 # 379 von 379 (W/planansicht-gesamt-1.log)
npm test                                         # Exit 0
node werkzeuge/schriftmasse-erzeugen.cjs --pruefen   # aktuell
# Gegenprobe (alter Code, neue Prüfungen), Server auf Port 5322:
cd W/vorher && node tests/planblatt.test.mjs     # 101 von 118 (W/planblatt-vorher.log)
node tests/planansicht.test.cjs http://127.0.0.1:5322/ T12,…,T12q,T1.1,T1.2
                                                 # 82 von 107 (W/lauf-vorher-teil12.log)
node W/skripte/mutanten.mjs                      # 14 von 15 erkannt, n9 gleichwertig
```

Beide Vite-Server (5321, 5322) sind nach den Läufen beendet.
