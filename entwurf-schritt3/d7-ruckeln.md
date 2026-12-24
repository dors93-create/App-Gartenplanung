# Schritt 3 – Planansicht flüssig am iPhone (Rückmeldung D7)

Stand 24.12.2026 · Arbeitskopie `ist3`, Zweig `claude/wip-schritt3` (auf
`cf2a3b9`). Skripte, Messungen und Bilder liegen in der Werkstatt
`/tmp/claude-0/s/097523609901/scratchpad/werkstatt3/d7-ruckeln/` (im
Folgenden `W/`; nicht im Git).

Rückmeldung der Nutzerin zur Vorschau (D7, am iPhone in der Claude-App):
„insbesondere beim Zoomen und Bewegen extrem verruckelt. Beim Antippen hat
er auch einen leichten Verzug, das fällt aber nicht so stark auf.“

## Ergebnis

- **Vier Ursachen nachgeprüft und behoben** (Abschnitt „Ursachen“): die
  SVG-Filter und der Mischmodus im ganzen Blatt, das häufige Nachzeichnen
  beim Ziehen, eine Kleinigkeit je Bild beim Zoomen, das Neuzeichnen
  mitten im Antippen.
- **Die Skizze sieht aus wie vorher:** Buntstift-Striche von rough.js,
  Papier mit derselben Körnung (dasselbe Rauschen wie der Filter, jetzt als
  kleine Rasterkachel), dieselben Farben (der Mischmodus vorab gerechnet).
  Bilder vorher/nachher: `W/bilder/vergleich-1-skizze.png` (ganzes Blatt),
  `W/bilder/vergleich-3-skizze-zoom-ausschnitt.png` (Ausschnitt 1:1),
  einzeln `W/bilder/vorher-*.png` und `W/bilder/nachher-*.png`.
- **Gemessen** (Chromium, Pixeldichte 3, CPU 4-fach gebremst,
  Software-Darstellung): Ein üblicher Zug (150 px) kommt ohne Neuzeichnen
  aus – längste Pause 40–49 ms statt 139–147 ms; der Steckbrief eines
  Objekts unter der Karte steht nach 32 ms da statt nach 112–128 ms.
  Zahlen im Abschnitt „Messungen“.
- **Tests grün:** `plandaten` 129/129, `planblatt` 123/123 (vorher 118),
  `planansicht` Teil A 390/390 (vorher 379), `npm test` grün.
- **Vorschau neu erzeugt und geprüft** (Abschnitt „Vorschau“).

## Ursachen (nachgeprüft)

1. **SVG-Filter und Mischmodus im ganzen Blatt.** Die Skizze trug zwei
   Filter über die ganze Fläche samt Kulisse (Papier: feTurbulence mit 3
   und 2 Oktaven; Stift: zwei feTurbulence und feDisplacementMap auf der
   ganzen Farbebene), dazu `mix-blend-mode: multiply`; auch jedes Symbol in
   Legende und Steckbrief und der Maßstab hatten den Stift-Filter. Im
   geöffneten Blatt mit Legende zählte die Prüfung 82 Filter-Elemente und 21
   Elemente mit Filter. Safari rechnet SVG-Filter Bildpunkt für Bildpunkt
   auf dem Prozessor – bei jedem Neuzeichnen über das ganze Bild, mit
   Pixeldichte 3 über 6 Millionen Bildpunkte. Neu gezeichnet wurde nach
   jeder Geste und beim Ziehen alle 120 ms. Chromium rechnet dieselben
   Filter als Shader auf eigenen Fäden; dort kosten sie kaum mehr (siehe
   „Was die Messung zeigt“).
2. **Ziehen: Nachzeichnen alle 120 ms, sobald 60 px Kulisse verbraucht
   sind.** Ein Zug von 150 px zeichnete zweimal neu, einer von 300 px
   viermal. Jede Zeichnung ersetzt das ganze SVG; bis es gemalt ist, steht
   das Bild (gemessen in Chromium: je Zeichnung 110–150 ms Malen, das Bild
   steht 120–180 ms).
3. **Zoomen:** Je Bild geschieht nur der CSS-Transform – geprüft mit den
   Zählern des Browsers: kein Layout, eine Stilberechnung je Bewegung, kein
   Neuzeichnen, kein getBBox, kein Versetzen von Etiketten, Steckbrief oder
   Hinweis. Einzige Kleinigkeit: Die Klasse `plan-zieht` wurde bei jeder
   Bewegung neu gesetzt (jetzt einmal je Geste). Was am iPhone beim Zoomen
   ruckelte, sind die Filter (Ursache 1): Nach jedem Loslassen wird neu
   gezeichnet, und wer in mehreren Zügen zoomt, setzt den nächsten an,
   während Safari noch Filter rechnet. Ob Safari außerdem beim Vergrößern
   in der Geste neu malt, kann nur das iPhone zeigen – mit der Lösung ist
   jedes Malen billig.
4. **Antippen.** Es wartet nichts auf einen zweiten Tipp, `touch-action:
   none` ist gesetzt (kein Warten des Browsers), der Steckbrief kommt beim
   Abheben des Fingers. Gefunden: Liegt das Objekt unter der Karte des
   Steckbriefs, zeichnete der Tipp den Plan **im Tipp selbst** neu (ganzes
   SVG und Malen – in Chromium gebremst 52–81 ms Rechnen im Tipp, 96–136 ms
   bis zum Bild); mit den Filtern in Safari entsprechend länger. Dazu zeichnete
   jeder Tipp das Symbol des Steckbriefs mit rough.js neu. Das einmalige
   Lesen der Lage der Karte (`getBoundingClientRect`) bleibt – der Browser
   muss das Layout für das nächste Bild ohnehin rechnen.

## Was geändert ist

**`src/planblatt.js`**
- Neue Körnung `"kachel"` (Vorgabe, `KOERNUNGEN`, `filterWahl`): keine
  `<filter>`, kein `mix-blend-mode` – im Plan, in Legende und
  Steckbrief-Symbol, in Nordpfeil und Maßstab und in der festen
  Papier-Ebene. „filter“, „leicht“ und „aus“ gibt es weiter.
- Statt des Mischmodus werden die Farben vorab mit dem Papier multipliziert
  (`aufsPapier`, Weiß wird Papierfarbe). Auf dem einfarbigen Papier ergibt
  das dasselbe Bild; geprüft: Farbebene und Muster sind genau die von „aus“
  mit Farben mal Papier, der Rest des SVG ist gleich. Legende und
  Steckbrief stehen auf weißen Karten – dort ändert der Mischmodus nichts,
  ihre Farben bleiben.
- Kulisse aus dem STANDARD je Zeichnung: 240 px, bei „dicht“ (über 400
  Objekte im Bild) 120 px; das Ergebnis trägt `kulisse`.

**`src/planansicht.js`, `src/planansicht.css`**
- Körnung als Rasterkachel (Abschnitt 14): feTurbulence nach dem Verfahren
  der SVG-Spezifikation nachgerechnet, mit den Werten und Farben der Filter
  (statistisch gleich wie der Filter in Chromium: Mittel 127,5, Streuung
  31,4 gegen 31,8). Zwei kleine Bilder (feine Flecken mit hellen
  Stift-Pünktchen 96 px, große weiche Flecken 640 px), einmal je Seite
  erzeugt (Chromium: 30 ms, 4-fach gebremst 81 ms), als CSS-Hintergrund
  einer **festen Ebene über der Planfläche** – über dem Plan, unter allen
  Bedienelementen. Sie wird nie neu gemalt. (Zuerst lag die Ebene im Bild
  des Plans und wanderte mit: gemessen verdoppelte das das Malen jeder
  Zeichnung und brachte Pausen bis 157 ms beim Herauszoomen; darum fest.)
  Folge: Beim Ziehen gleitet die Zeichnung unter der feinen Körnung
  hindurch; beim Zoomen bleibt die Körnung fein, statt sich zu vergrößern
  und beim Loslassen zurückzuspringen.
- Ziehen: nachgezeichnet wird nur, wenn die Kulisse aufgebraucht zu werden
  droht – wenn der Finger bei seinem Tempo den Rand in 150 ms erreichen
  könnte oder nur noch ein Viertel übrig ist. Das Tempo kommt aus den
  Zeitstempeln der Ereignisse (kommen sie gebündelt an, stimmt es trotzdem).
  Mindestens 120 ms zwischen zwei Zeichnungen wie bisher.
- Zoomen: die Klasse `plan-zieht` einmal je Geste.
- Antippen: Der Steckbrief erscheint sofort. Liegt das Objekt unter der
  Karte, rückt der Plan zuerst nur per CSS (in der gemalten Kulisse), neu
  gezeichnet wird nach dem nächsten Bild (`spaeterZeichnen`); jede andere
  Handlung (Finger, Zoomen, Steckbrief zu …) holt das vorher nach
  (`verschiebungNachholen`). Das Symbol des Steckbriefs kommt aus einem
  Zwischenspeicher.
- `planZustand()` nennt zusätzlich `kulisse` und `spaeter`.

**`src/plandaten.js`** – STANDARD: `kulissePx` 240, `kulisseDichtPx` 120
(neu), `koernung` `"kachel"`; Kommentare.

**Tests** – `tests/plandaten.test.mjs` (P18), `tests/planblatt.test.mjs`
(Z2, Z8, Körnung; neu: Kulisse dicht/breit, „kachel“ gleich Mischmodus,
`aufsPapier`, Legende/Maßstab ohne Filter), `tests/planansicht.test.cjs`
(12c/12d angepasst, neu Teil 13 und 13b mit A17–A19).

**Vorschau** – `entwurf-schritt3/vorschau-d7/vorschau-seite.js` („Gemessen
auf diesem Gerät“ nennt jetzt auch „Steckbrief nach dem Antippen in
höchstens … s“), `vorschau-vorlage.html` (Hinweis „Neu in dieser Fassung“),
`vorschau.html` neu erzeugt.

## Messungen

Chromium 159 headless (Playwright), iPhone 13 (390 × 844), Pixeldichte 3,
Finger, `--disable-gpu --disable-gpu-compositing`, CPU 4-fach gebremst
(`Emulation.setCPUThrottlingRate`). Beispielgarten Probeweg 5, nach
3,1-fachem Zoom gezogen. Bildabstände aus dem Trace (`Display::DrawAndSwap`
= jedes gezeigte Bild) zwischen erster Bewegung und Abheben; der Finger
läuft nach der Uhr (alle 16 ms eine Lage). Tipp und Zeichnung: Event Timing
(vom Ereignis bis zum gezeigten Bild). Je Variante zwei Läufe (Lauf 1 /
Lauf 2). „heute“ = `cf2a3b9`, „aus“ = `cf2a3b9` mit `koernung: "aus"`
(keine Filter, aber Mischmodus), „Lösung“ = dieser Stand. Skript
`W/messen.cjs`, Rohwerte `W/messungen/*.json`, Protokolle
`W/messreihe-final.log`, `W/messreihe-endgueltig.log`.

Bildabstände während der Geste (gezeigte Bilder, Display::DrawAndSwap): längste Pause / Median / Anteil > 50 ms; je Zelle Lauf 1 / Lauf 2

| | heute (filter) | koernung „aus“ | Lösung |
|---|---|---|---|
| zoom 50→160 px in 1 s: längste Pause (ms) | 37 / 36,8 | 35 / 39,7 | 40,6 / 40,5 |
| … Median (ms) | 18,8 / 16,8 | 17,4 / 17,3 | 17,4 / 17,5 |
| … Anteil > 50 ms (%) | 0 / 0 | 0 / 0 | 0 / 0 |
| zoom 160→110 px in 0,6 s: längste Pause (ms) | 59,9 / 75,1 | 46 / 38,2 | 35,7 / 38,7 |
| … Median (ms) | 25,5 / 27,4 | 18,7 / 29,5 | 16,7 / 19,1 |
| … Anteil > 50 ms (%) | 4 / 5 | 0 / 0 | 0 / 0 |
| Zug 150 px mit 500 px/s: längste Pause (ms) | 147 / 139,1 | 124,4 / 117,4 | 39,7 / 49,1 |
| … Median (ms) | 39,3 / 36,4 | 19,4 / 20,1 | 19,8 / 16,8 |
| … Anteil > 50 ms (%) | 25 / 22 | 20 / 17 | 0 / 0 |
| … Neuzeichnen im Zug | 2 / 2 | 2 / 2 | 0 / 0 |
| Zug 300 px mit 300 px/s: längste Pause (ms) | 158,5 / 128 | 127,1 / 150,1 | 114,9 / 147,7 |
| … Median (ms) | 38,5 / 33,9 | 21,7 / 21,4 | 18,3 / 17,4 |
| … Anteil > 50 ms (%) | 22 / 29 | 19 / 19 | 5 / 5 |
| … Neuzeichnen im Zug | 4 / 4 | 4 / 4 | 1 / 1 |
| Zug 300 px mit 1000 px/s: längste Pause (ms) | 184,4 / 144 | 135,6 / 106,9 | 128,1 / 104,2 |
| … Median (ms) | 59,6 / 36,1 | 20,4 / 18,6 | 27,1 / 20,6 |
| … Anteil > 50 ms (%) | 67 / 43 | 25 / 22 | 22 / 22 |
| … Neuzeichnen im Zug | 2 / 2 | 2 / 2 | 2 / 2 |
| Zug 250 px senkrecht, 600 px/s: längste Pause (ms) | 144,7 / 138,1 | 138 / 147,6 | 122,4 / 138,2 |
| … Median (ms) | 34,1 / 45,5 | 19,6 / 26,8 | 31 / 16,7 |
| … Anteil > 50 ms (%) | 33 / 33 | 25 / 33 | 8 / 6 |
| … Neuzeichnen im Zug | 2 / 2 | 3 / 3 | 1 / 1 |

Tipp, Zeichnung, Öffnen (ms)

| | heute (filter) | koernung „aus“ | Lösung |
|---|---|---|---|
| Tipp → Steckbrief sichtbar (Median, 10 Objekte, iPhone 13) | 40 / 40 | 32 / 40 | 40 / 40 |
| … längster | 88 / 56 | 40 / 64 | 56 / 56 |
| Tipp → Steckbrief, Plan rückt neben die Karte (Median, 4×, 320 × 568) | 112 / 128 | 128 / 112 | 32 / 32 |
| … längster | 136 / 128 | 144 / 136 | 64 / 40 |
| Zeichnung nach Zoom: Rechnen (zeichnePlan) | 142 / 137 | 146 / 131 | 129 / 194 |
| … vom Loslassen bis zum Bild | 360 / 296 | 312 / 280 | 280 / 392 |
| Zeichnung per Taste „+“: bis zum Bild | 304 / 248 | 312 / 240 | 304 / 288 |
| … Rechnen | 111 / 82 | 156 / 98 | 157 / 139 |
| … Malen (Raster, Summe) | 191 / 132 | 108 / 165 | 155 / 141 |
| Zeichnung im Zug (Raster je Zug 300 px/300 px/s, Summe) | 567 / 482 | 433 / 507 | 104 / 164 |
| Öffnen bis zum Bild (erstes Mal) | 759 / 622 | 608 / 645 | 951 / 792 |
| Last der Maschine beim Lauf | 0,75 / 1,70 | 1,26 / 1,58 | 1,26 / 2,32 |

Weitere Messungen (je ein Lauf, `W/messungen/`): Kulisse 120/200/240/300 px
(`loesung-k*.json`): Rechnen und Malen nach einem Zoom kaum verschieden –
außerhalb des Grundstücks ist die Kulisse fast nur Papier; 300 px ließen
das SVG des riesigen Gartens auf 2,0 MB wachsen, darum 240 px und bei
„dicht“ 120 px. Körnung als Ebene im Bild des Plans (mitwandernd): Malen je
Neuzeichnen im Zug 235–360 ms statt 100–165 ms mit der festen Ebene, beim
Herauszoomen Pausen bis 157 ms (`final3-loesung-*.json`,
`versuch-dichte3-*.json`; ganz ohne Körnung `versuch-ohne-korn.json`).

## Was die Messung zeigt – und was nur das iPhone zeigen kann

- **Filter:** Chromium rechnet feTurbulence und feDisplacementMap als
  Shader auf seinen Raster-Fäden; die CPU-Bremse wirkt nur auf den
  Hauptfaden. Darum sind „heute“ und „aus“ in Chromium beim Malen fast
  gleich teuer. Safari rechnet diese Filter in Software auf dem Prozessor –
  wie teuer sie dort sind, zeigt nur das iPhone. Ebenso der Mischmodus.
- **Zoomen:** Chromium malt eine Ebene mit `will-change: transform` beim
  Vergrößern nicht neu – in Chromium ist der Zwei-Finger-Zoom darum in allen
  Varianten flüssig (längste Pause 35–41 ms). Ob Safari in der Geste neu
  malt, zeigt nur das iPhone; die Lösung macht jedes Malen billig.
- **Ziehen:** Was die Messung zeigt, gilt sinngemäß auch für Safari: Jedes
  Neuzeichnen im Zug lässt das Bild stehen, bis es gemalt ist. Die Lösung
  zeichnet bei einem üblichen Zug gar nicht und bei 300 px einmal (statt
  viermal) neu. Was bleibt, ist diese eine Pause bei langen Zügen (in
  Chromium 105–148 ms).
- **Kulisse:** Chromium malt in Kacheln, sichtbare zuerst. Safari malt eine
  so große Ebene vermutlich am Stück: Die breitere Kulisse kostet dort je
  Neuzeichnen etwas mehr Malzeit (die zusätzliche Fläche ist fast nur
  Papier) und Speicher (bei Pixeldichte 3 rund 41 statt 25 MB). Das zeigt nur
  das iPhone.
- **Körnung:** Die feste Ebene muss Chromium in jedem Bild über den Plan
  legen (Software-Darstellung: wenige Millisekunden je Bild); am iPhone
  macht das die Grafikeinheit.
- **Antippen:** Die Zeit bis zum Bild ist echte Darstellungszeit (Event
  Timing). Dass das Neuzeichnen aus dem Tipp herausgenommen ist, gilt in
  jedem Browser; die Zahl am iPhone liefert die Vorschau („Steckbrief nach
  dem Antippen in höchstens … s“).
- **Öffnen:** Das erste Öffnen dauert in Chromium gebremst 150–200 ms länger
  (die Kacheln entstehen, gut 80 ms gebremst); am iPhone geschätzt 30 ms.

## Geänderte Sollwerte des Bauplans

- **4.8 STANDARD:** `kulissePx` 120 → 240; neu `kulisseDichtPx` 120 (bei
  „dicht“); `koernung` "filter" → "kachel" (neuer Wert);
  `nachzeichnenImZugMs` bleibt 120, gilt aber nur noch, wenn die Kulisse
  aufgebraucht zu werden droht.
- **4.5:** Papier- und Buntstift-Filter nur noch mit `koernung: "filter"`;
  „Auch die Papier-Körnung hängt am Plan“ gilt nicht mehr – die Körnung
  liegt fest über der Planfläche; der Mischmodus ist durch vorab
  multiplizierte Farben ersetzt.
- **4.6:** statt „sobald die halbe Kulisse aufgebraucht ist (60 px) …
  höchstens alle 120 ms“ die neue Regel (Rand in 150 ms erreicht oder nur
  noch ein Viertel übrig); die feste Papier-Ebene hat mit „kachel“ kein SVG.
- **6.2 Z2:** „Papier und Filterbereich decken es ganz“ – mit „kachel“ ohne
  Filter (mit „filter“ weiter geprüft); `viewBox` beginnt bei −240 (dicht
  −120).
- **6.3 A4b:** unverändert grün. In Teil 12c/12d (zwei Finger) muss „schon in
  der Geste nachgezeichnet“ nur noch sein, wenn der Zug weiter reicht als
  die Kulisse.
- **7.1 D7:** Rückfall „koernung leicht/aus“ ersetzt durch „kachel“;
  `nachzeichnenImZugMs` nicht vergrößert, stattdessen die neue Regel.

## Tests

- `node tests/plandaten.test.mjs` → 129 von 129 (P18 mit den neuen Werten).
- `node tests/planblatt.test.mjs` → 123 von 123 (vorher 118). Angepasst: Z2
  (Papier deckt; mit „filter“ auch Körnung und Filterbereiche), Z8 (Farben
  der Skizze aufs Papier gerechnet), Körnung und Papier-Ebene. Neu: Kulisse
  240 px, bei „dicht“ 120 px (riesiger Garten 3-fach gezoomt); „kachel“
  gleich Mischmodus (Farbebene und Muster = „aus“ mit Farben mal Papier, Rest
  gleich, kein Weiß übrig); `aufsPapier`; Legende, Steckbrief-Symbol,
  Nordpfeil und Maßstab ohne Filter und Mischmodus.
- `node tests/planansicht.test.cjs http://127.0.0.1:5341/` (eigener
  Vite-Server, Konfiguration `W/vite.config.mjs`) → 390 von 390 (vorher 379;
  der unveränderte Test lief gegen den neuen Stand vorher auch 379/379).
  Neu Teil 13 (iPhone 13, Pixeldichte 3) und 13b (iPhone SE):
  - A17: kein SVG-Filter und kein Mischmodus im Blatt (Plan, Legende,
    Steckbrief-Symbol, Nordpfeil und Maßstab); die Körnung als feste Ebene
    über der ganzen Planfläche, über dem Plan, fängt keine Finger, bewegt
    sich beim Zoomen und Ziehen nicht, in „Sauber“ keine.
  - A18: Zwei-Finger-Zoom je Bild nur der Transform (Zähler des Browsers:
    kein Layout, kein Neuzeichnen, höchstens eine Stilberechnung je
    Bewegung); ein üblicher Zug (150 px mit 500 px/s nach dem Zoomen) ohne
    Neuzeichnen und ohne Layout, ohne Streifen, danach Etiketten neu.
  - A19: Haus angetippt (liegt unter der Karte): Als der Steckbrief erschien,
    war noch nicht neu gezeichnet, gleich danach schon; der Plan steht neben
    der Karte; nach „×“ wieder eingepasst; zwei Tipps gleich hintereinander
    holen das ausstehende Neuzeichnen nach.
  - Angepasst 12c/12d (zwei Finger schieben): Strecke bis 260 px;
    „schon in der Geste nachgezeichnet“ nur, wenn der Zug weiter reicht als
    die Kulisse. A4b (Teil 4) unverändert grün: 300 px mit 300 und 1000 px/s
    ohne Streifen, längste Pause 17 ms (ungebremst), 1 bzw. 2 Zeichnungen im
    Zug.
- **Gegenprobe** der neuen Prüfungen gegen den alten Stand (`cf2a3b9`):
  A17 (82 Filter-Elemente; keine Körnungsebene), A18 „üblicher Zug“ (2-mal
  nachgezeichnet, 2-mal Layout) und A19 (beim Erscheinen des Steckbriefs war
  schon neu gezeichnet) scheitern. A18 „Zoom“ besteht auch dort – in
  Chromium war der Weg je Bild schon vorher nur der Transform; die Prüfung
  wacht darüber, dass es so bleibt.
- `npm test` → Exit 0, alle 8 Testdateien grün (192, 86, 23, 43, 117, 144,
  228, 81 Prüfungen).

## Vorschau

- `node entwurf-schritt3/vorschau-d7/vorschau-erzeugen.mjs --bilder
  /tmp/claude-0/s/097523609901/scratchpad/werkstatt3/d7/a15` → alle
  Prüfungen des Werkzeugs grün, `vorschau.html` 1629 KB, „Stand 24.12.2026 ·
  Bausteine aus cf2a3b9 (mit Änderungen) · Prüfsumme 24e21205d5“ (die
  Änderungen sind genau die dieses Commits).
- A15-Bilder: „Sauber“ ändert sich nicht sichtbar – mit Teil T11b neu
  erzeugt (`W/a15/`) unterscheiden sich die Bilder nur in der Kantenglättung
  (5.300–5.800 Bildpunkte an Kanten, `W/bilder/sauber-unterschied.png`; das
  SVG beginnt jetzt 240 statt 120 px außerhalb). Darum die vorhandenen Bilder
  aus `werkstatt3/d7/a15`.
- Geprüft mit `W/pruefe-vorschau.cjs` (Kopie von
  `werkstatt3/d7/pruefe-vorschau.cjs`, Port 5342, Bilder nach
  `W/bilder-vorschau/`, ergänzt um zwei Prüfungen je Fenster: kein Filter
  und kein Mischmodus im Blatt, Körnung als Rasterkachel; „Gemessen auf
  diesem Gerät“ nennt die Zeit bis zum Steckbrief) → 271 von 271 (vorher
  247), als ganze Seite und im abgeschotteten Rahmen, 6 Fenstergrößen.
- Für die Nutzerin steht oben in „So testest du“: „Neu in dieser Fassung:
  Zoomen, Verschieben und Antippen sollen jetzt flüssig sein … Bitte
  besonders die Punkte 2, 3 und 5 noch einmal prüfen.“

## Offen

- Nur das iPhone kann zeigen, wie flüssig es dort wirklich ist; die
  Vorschau misst es mit („Gemessen auf diesem Gerät“).
- Lange, schnelle Züge (300 px mit 1000 px/s) zeichnen weiter zweimal neu;
  dabei steht das Bild jeweils kurz.
- Auf einem sehr langsamen Gerät kann bei einem schnellen, langen Zug am
  Rand kurz Papier ohne Zeichnung erscheinen (mit Körnung) – bewusst
  hingenommen statt mehr Neuzeichnen; nach dem Loslassen ist alles da.
- Die Körnung bewegt sich beim Ziehen nicht mit (feste Ebene). Fällt das am
  iPhone auf, wäre die Alternative eine eigene, mitwandernde Ebene (mehr
  Speicher).

## Geänderte Dateien (für den Einbau zu übernehmen)

- `src/planblatt.js`
- `src/planansicht.js`
- `src/planansicht.css`
- `src/plandaten.js`
- `tests/planblatt.test.mjs`
- `tests/plandaten.test.mjs`
- `tests/planansicht.test.cjs`

Nur Entwurf (kommt nicht in die App): `entwurf-schritt3/vorschau-d7/vorschau-seite.js`,
`entwurf-schritt3/vorschau-d7/vorschau-vorlage.html`,
`entwurf-schritt3/vorschau-d7/vorschau.html`, dieser Bericht
`entwurf-schritt3/d7-ruckeln.md`.
