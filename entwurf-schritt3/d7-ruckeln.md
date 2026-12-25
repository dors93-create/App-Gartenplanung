# Schritt 3 – Planansicht flüssig am iPhone (Rückmeldung D7)

Stand 25.12.2026 · Arbeitskopie `ist3`, Zweig `claude/wip-schritt3` (auf
`cf2a3b9`, erste Runde `b0838e5`, nach der Prüfung nachgebessert – Abschnitt
„Funde der Prüfung“). Skripte, Messungen und Bilder liegen in den
Werkstätten `/tmp/claude-0/s/097523609901/scratchpad/werkstatt3/d7-ruckeln/`
(erste Runde, im Folgenden `W/`) und
`/tmp/claude-0/s/097523609901/scratchpad/werkstatt3/d7-funde/` (Funde der
Prüfung, im Folgenden `F/`); beide nicht im Git.

Rückmeldung der Nutzerin zur Vorschau (D7, am iPhone in der Claude-App):
„insbesondere beim Zoomen und Bewegen extrem verruckelt. Beim Antippen hat
er auch einen leichten Verzug, das fällt aber nicht so stark auf.“

## Ergebnis

- **Vier Ursachen nachgeprüft und behoben** (Abschnitt „Ursachen“): die
  SVG-Filter und der Mischmodus im ganzen Blatt, das häufige Nachzeichnen
  beim Ziehen, eine Kleinigkeit je Bild beim Zoomen, das Neuzeichnen
  mitten im Antippen.
- **Die Skizze sieht aus der Ferne aus wie vorher, aus der Nähe nicht
  ganz:** Buntstift-Striche von rough.js, Papier mit derselben Körnung
  (dasselbe Rauschen wie der Filter, jetzt als kleine Rasterkachel),
  dieselben Farben (der Mischmodus vorab gerechnet). In voller Auflösung
  (Pixeldichte 3) sind Umrisse und Schraffur aber glatter als vorher – eher
  wie mit Fineliner als mit körnigem Buntstift –, die Papierkörnung ist etwas
  schwächer und wiederholt sich alle 96 px (Fund 4 der Prüfung; ob es der
  Nutzerin fehlt, ist offen). Bilder vorher/nachher:
  `W/bilder/vergleich-1-skizze.png` (ganzes Blatt),
  `W/bilder/vergleich-3-skizze-zoom-ausschnitt.png` (Ausschnitt 1:1),
  einzeln `W/bilder/vorher-*.png` und `W/bilder/nachher-*.png`.
- **Gemessen** (Chromium, Pixeldichte 3, CPU 4-fach gebremst,
  Software-Darstellung): Ein Zug bis 150 px kommt ohne Neuzeichnen aus –
  langsam wie zügig (nach der Prüfung auch mit 1000 bis 2000 px/s: längste
  Pause 21–33 ms statt 109–184 ms); der Steckbrief eines Objekts unter der
  Karte steht nach 32 ms da statt nach 112–128 ms. Zahlen in den
  Abschnitten „Messungen“ und „Funde der Prüfung“.
- **Tests grün:** `plandaten` 129/129, `planblatt` 125/125 (vorher 118),
  `planansicht` Teil A 394/394 (vorher 379), `npm test` grün.
- **Vorschau neu erzeugt und geprüft** (Abschnitt „Vorschau“).

## Funde der Prüfung (nach der ersten Runde) – behoben

Die Prüfung der ersten Runde (`b0838e5`) meldete fünf Funde, zwei davon
mittel. Behoben sind beide mittleren und zwei der drei niedrigen; einer ist
eine Geschmacksfrage für die Nutzerin. Jede Behebung hat eine Prüfung, die
ohne sie scheitert (Gegenprobe gegen `b0838e5`).

1. **Zügige Züge zeichneten weiter mitten im Zug neu (mittel) – behoben.**
   Die Regel „nachzeichnen, wenn der Finger den Rand in 150 ms erreichen
   könnte“ löste bei zügigem Wischen fast sofort aus: Mit 1000 px/s
   zeichnete schon ein Zug von 150 px neu, mit 1500 px/s schon ein Wischer
   von 40 px – mitten im Wischer stand das Bild. Neu (`nachzeichnenImZug`):
   Nachgezeichnet wird erst, wenn **drei Viertel der Kulisse aufgebraucht**
   sind (bei 240 px nach 180 px), ganz gleich, wie schnell der Finger ist.
   Früher nachzuzeichnen bringt nichts: Bis das neue Bild gemalt ist, steht
   das Bild ohnehin still (der Zug läuft über die Ereignisse des Fingers),
   und das neue Bild ist um die Stelle gemalt, an der der Zug gerade ist –
   mit der ganzen Kulisse ringsum. Das Tempo des Fingers wird nicht mehr
   gebraucht (`merkeSpur`, `fingerTempo` sind weg).
   - Zeichnungen im Zug (`F/zug-regel.cjs`, ungebremst, 3,4-fach gezoomt,
     300/600/1000/1500/2500 px/s, Ereignisse alle 16 bzw. 8 ms): 40, 80 und
     150 px jetzt immer 0 (vorher bei 150 px 0/0/1/1/1, bei 40 px mit 8 ms
     0/0/0/1/1); 220 px jetzt immer 1 (vorher bis 2).
   - Gebremst (`F/messen.cjs`, Kopie von `pruef-fluessig/messen-pruef.cjs`;
     längste Pause zwischen zwei gezeigten Bildern, Zeichnungen im Zug):

     | Zug | vorher (`b0838e5`) | jetzt |
     |---|---|---|
     | 150 px mit 500 px/s | 34 ms, 0 | 33 ms, 0 |
     | 150 px mit 1000 px/s | 111 ms, 1 | 21 ms, 0 |
     | 150 px mit 1500 px/s | 109 ms, 1 | 25 ms, 0 |
     | 100 px mit 1500 px/s | 110 ms, 1 | 23 ms, 0 |
     | 150 px mit 2000 px/s | 184 ms, 2 | 33 ms, 0 |
     | 300 px mit 300 px/s | 116 ms, 1 | 102 ms, 1 |
     | 300 px mit 1000 px/s | 145 ms, 2 | 101 ms, 1 |
     | 250 px senkrecht, 600 px/s | 118 ms, 1 | 112 ms, 1 |

   - Prüfung A18 (Teil 13) erweitert: 150 px mit 500 **und 1000 px/s** ohne
     Neuzeichnen; schnelle Wischer (40, 80 und 150 px mit 1500 und
     2500 px/s, alle 8 ms ein Ereignis) ohne Neuzeichnen; ein langer Zug
     (300 px mit 1000 px/s) zeichnet genau einmal nach, ohne Streifen.
     Gegenprobe gegen `b0838e5`: alle drei scheitern (1-mal nachgezeichnet;
     jeder der sechs Wischer 1-mal; 2-mal). A4b, 12c und 12d bleiben grün.
2. **Die Vorschau zählte beim Antippen das aufgeschobene Neuzeichnen mit
   (mittel) – behoben.** „Steckbrief nach dem Antippen“ wurde bis zum
   zweiten Bild nach dem Abheben gemessen; das Neuzeichnen, wenn der Plan
   neben die Karte rückt, läuft genau dazwischen. Neu
   (`vorschau-seite.js`, `nachDemBild`): gemessen bis gleich nach dem
   ersten Bild (requestAnimationFrame, darin setTimeout). Weil sich die
   Messung schon beim Mitlesen des Ereignisses anmeldet, kommt sie sicher
   vor dem Neuzeichnen der Planansicht. Dazu zählt dieses aufgeschobene
   Neuzeichnen nicht mehr als „nach dem Loslassen scharf“ (der Plan war nur
   per CSS gerückt, nie unscharf) – vorher meldete die Vorschau nach reinen
   Tipps „scharf in 0,07 s“.
   - Prüfung `F/pruefe-tippzeit.cjs` (Vorschau als Datei, 320 × 568,
     Pixeldichte 3, CPU 4-fach gebremst, dreimal das Haus angetippt – der
     Plan rückt): Die gemeldete Zeit reicht bis zum Bild mit dem Steckbrief
     und endet vor dem Neuzeichnen; nach reinen Tipps kein „scharf“. Jetzt
     gemeldet 36/17/15 ms (das Bild mit dem Steckbrief beginnt nach
     29/16/15 ms, das Neuzeichnen ist nach 102/63/62 ms fertig) – 5 von 5.
     Gegenprobe gegen die Vorschau aus `b0838e5`: gemeldet 36/69/61 ms
     (Neuzeichnen fertig nach 89/68/60 ms), „scharf“ 69/61 ms – 3 von 5.
3. **Großer Garten gezoomt: SVG über 1,5 MB (niedrig) – behoben.** Die
   schmale Kulisse galt nur bei „dicht“ (über 400 Objekte im Bild); der
   große Testgarten (300 Objekte) kam nie dahin, sein SVG wuchs gezoomt auf
   bis 1,74 MB, das des riesigen Gartens 10-fach gezoomt (dort nicht mehr
   „dicht“) auf 1,65 MB. Neu (`kulisseFuer` in `planblatt.js`): schmal auch,
   wenn mit der breiten Kulisse mehr als 100 Objekte im Bild lägen und sie
   mehr als 20 davon dazubrächte. In üblichen Gärten bleibt sie immer breit.
   - `F/kulisse-scan.mjs` (iPhone 13, 14 Zoomstufen 1- bis 10-fach × 9
     Stellen, beide Stile): Beispielgarten, Hofweg, schmaler Garten,
     Lindenweg, kleiner und mittlerer Garten (60 Objekte) nie schmal;
     großer Garten höchstens 1.319 KB (vorher 1.738 KB; vor D7 1.320 KB),
     schmal in 74 von 126 Ansichten; riesiger Garten höchstens 1.401 KB
     (vorher 1.650 KB; vor D7 1.401 KB).
   - Im Browser (`F/gross-zoom.cjs`, gebremst, Taste „+“): 3,37-fach SVG
     1.342 statt 1.653 KB, bis zum Bild 832 statt 1.224 ms; 5,06-fach 1.085
     statt 1.596 KB, 744 statt 1.016 ms.
   - Prüfungen in `tests/planblatt.test.mjs`: Z2 (großer Garten eingepasst
     breit, 4-fach gezoomt schmal; übliche Gärten 1- bis 10-fach immer
     breit) und Z11 (großer Garten 1- bis 8-fach gezoomt, in der Skizze auch
     um zwei Punkte am Rand: SVG ≤ 1,5 MB). Gegenprobe gegen `b0838e5`:
     beide scheitern (4-fach 240 px; 1.738 KB).
4. **Striche verlieren die Buntstift-Körnung (niedrig) – offen, als Frage an
   die Nutzerin.** Die Aussage „sieht aus wie vorher“ ist berichtigt (oben).
   In der Vorschau steht unter „Neu in dieser Fassung“ jetzt: „Dafür sind
   die Buntstift-Striche von Nahem etwas glatter als vorher – fehlt dir der
   Buntstift, sag es gern.“ Die Striche ohne Filter aufzurauen wäre kein
   kleiner, sicherer Eingriff – erst, wenn es ihr fehlt.
5. **Übernahme in den Einbau, Bauplan auf alten Sollwerten (niedrig) –
   behoben, soweit es diesen Zweig betrifft.** Der Bauplan nennt jetzt die
   Sollwerte nach D7 und nach der Prüfung (0, 4.5, 4.6, 4.8, 6.2 Z2/Z11,
   6.3 A4b und neu A17–A19, 7.1 D7, 9); P18 und Bauplan 4.8 stimmen wieder
   überein. Wie der Einbau die Änderungen übernimmt, steht unten unter
   „Geänderte Dateien“.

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
- Kulisse je Zeichnung (`kulisseFuer`): 240 px; 120 px bei „dicht“ (über
  400 Objekte im Bild) und – nach der Prüfung – wenn mit der breiten
  Kulisse mehr als 100 Objekte im Bild lägen und sie mehr als 20 davon
  dazubrächte; das Ergebnis trägt `kulisse`.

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
- Ziehen: nachgezeichnet wird erst, wenn drei Viertel der Kulisse
  aufgebraucht sind (nach der Prüfung; in der ersten Runde schon, wenn der
  Finger bei seinem Tempo den Rand in 150 ms erreichen könnte – Fund 1).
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

Nach der Prüfung im Bauplan selbst nachgezogen (`bauplan/bauplan.md`:
0, 4.5, 4.6, 4.8, 6.2, 6.3, 7.1, 9), mit den Änderungen aus Fund 1 und 3:
nachgezeichnet wird erst nach drei Vierteln der Kulisse (nicht mehr nach
dem Tempo), schmale Kulisse auch, wo die breite viele Objekte dazubrächte.
Die Liste der ersten Runde:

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

Nach der Prüfung (zweite Runde, eigener Vite-Server auf Port 5344,
Konfiguration `F/vite.config.mjs`): `plandaten` 129/129, `planblatt`
125/125 (neu: Z2 Kulisse im großen Garten und in üblichen Gärten, Z11
großer Garten gezoomt), `planansicht` Teil A 394/394 (A18 um vier
Prüfungen erweitert, siehe Fund 1), `npm test` Exit 0. Die Gegenproben
stehen bei den Funden. Die erste Runde:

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
  besonders die Punkte 2, 3 und 5 noch einmal prüfen. Dafür sind die
  Buntstift-Striche von Nahem etwas glatter als vorher – fehlt dir der
  Buntstift, sag es gern.“ (der letzte Satz nach der Prüfung, Fund 4)
- Nach der Prüfung neu erzeugt (Bausteine der zweiten Runde, Messung des
  Antippens berichtigt – Fund 2): „Stand 25.12.2026 · Bausteine aus 017196e ·
  Prüfsumme 6319847c69“, 1629 KB, alle Prüfungen des Werkzeugs grün
  (dieselben A15-Bilder); `F/pruefe-vorschau.cjs` (Kopie von
  `W/pruefe-vorschau.cjs`, Port 5345) → 271 von 271; `F/pruefe-tippzeit.cjs`
  → 5 von 5 (gemeldet 32/17/26 ms, das Bild mit dem Steckbrief beginnt nach
  24/16/24 ms, das Neuzeichnen ist nach 87/78/77 ms fertig).

## Offen

- Nur das iPhone kann zeigen, wie flüssig es dort wirklich ist; die
  Vorschau misst es mit („Gemessen auf diesem Gerät“).
- Ein langer Zug (über 180 px) zeichnet einmal neu (300 px mit 1000 px/s:
  vorher zweimal); dabei steht das Bild kurz (gebremst gut 100 ms).
- Auf einem sehr langsamen Gerät oder bei einem sehr schnellen, langen Zug
  kann am Rand kurz Papier ohne Zeichnung erscheinen (mit Körnung) – bewusst
  hingenommen statt mehr Neuzeichnen; nach dem Loslassen ist alles da.
- Buntstift von Nahem glatter als mit den Filtern (Fund 4): Frage an die
  Nutzerin (Hinweis in der Vorschau).
- Im großen Testgarten ist die Kulisse gezoomt meist schmal (120 px): Dort
  zeichnet ein Zug nach 90 px neu – wie vor D7, nur seltener.
- Die Körnung bewegt sich beim Ziehen nicht mit (feste Ebene). Fällt das am
  iPhone auf, wäre die Alternative eine eigene, mitwandernde Ebene (mehr
  Speicher).

## Geänderte Dateien (für den Einbau zu übernehmen)

- `src/planblatt.js`
- `src/planansicht.js`
- `src/planansicht.css`
- `src/plandaten.js`
- `tests/planblatt.test.mjs`
- `tests/plandaten.test.mjs` (nur in der ersten Runde)
- `tests/planansicht.test.cjs`

Nur Entwurf (kommt nicht in die App): `entwurf-schritt3/vorschau-d7/vorschau-seite.js`,
`entwurf-schritt3/vorschau-d7/vorschau-vorlage.html`,
`entwurf-schritt3/vorschau-d7/vorschau.html`, `entwurf-schritt3/bauplan/bauplan.md`,
dieser Bericht `entwurf-schritt3/d7-ruckeln.md`.

**Nicht als Dateien kopieren** (Fund 5 der Prüfung): Der Einbau-Zweig hat
fünf der sieben Dateien selbst geändert (`planansicht.js`, `plandaten.js`
und alle drei Tests); eine Kopie drehte das zurück (etwa `tippZeit` und
`ersterTippAus` in `planansicht.js`, den Wegfall von `ersatzTypen`).
Stattdessen im Einbau die Commits übernehmen – `b0838e5` und den Commit der
zweiten Runde, `017196e` (nicht den Commit danach, der nur die Vorschau neu
erzeugt): `git cherry-pick b0838e5 017196e`. Was dabei zu tun ist, steht im
Abschnitt „Übernahme in den Einbau, nachgeprüft“ (unten).

## Übernahme in den Einbau, nachgeprüft

In einer eigenen Kopie des Repos (`F/klon`, nicht im Einbau-Ordner)
durchgespielt: Stand des Einbaus `e63ff76`, darauf `git cherry-pick b0838e5`
und danach die zweite Runde (`017196e`; durchgespielt mit demselben Inhalt
als eigenem Probe-Commit in der Kopie).

- **`b0838e5`:** zwei kleine Konflikte, sonst ohne Zutun.
  - `src/planansicht.js`, an derselben Stelle: die Funktionen `tippZeit`,
    `ersterTippAus`, `istZweiterTipp` des Einbaus und die Zeile `kulisse`
    aus D7 – **beide behalten** (erst die des Einbaus, dann `kulisse`).
  - `tests/plandaten.test.mjs`, Kommentar über P18 – zusammenführen: „Genau
    die Werte aus Abschnitt 4.8 des Bauplans (mit den Änderungen nach der
    Rückmeldung D7) – ohne „ersatzTypen“ …“. Die Liste `SOLL` selbst
    verbindet Git richtig (ohne `ersatzTypen`, mit `kulissePx: 240`,
    `kulisseDichtPx: 120`, `koernung: "kachel"`).
  - `entwurf-schritt3/…` (Vorschau, Bericht) gibt es im Einbau nicht:
    `git rm` – sie gehören nicht in die App.
- **Zweite Runde:** ohne Konflikt im Code; nur `entwurf-schritt3/…`
  (Bauplan, Bericht, Vorschau) wieder mit `git rm` weglassen.
- Danach im durchgespielten Einbau: `node tests/plandaten.test.mjs` → 130
  von 130, `node tests/planblatt.test.mjs` → 125 von 125. Die Browser-Tests
  laufen im Einbau selbst.
- Der Commit, der nur die Vorschau neu erzeugt, gehört nicht in den Einbau.
