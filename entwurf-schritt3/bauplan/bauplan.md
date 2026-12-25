# Bauplan Schritt 3 – Planansicht „Plan ansehen“

Stand 24.12.2026 · Grundlage: Arbeitskopie `ist3`, Zweig `claude/wip-schritt3`
(Stand 81235d3 = veröffentlichter Stand + Grundlage von Schritt 2 (2d71b6e) +
die drei Entwürfe). Zusammengeführt aus den Entwürfen **zeichnen**,
**bedienung** und **einbau** (`entwurf-schritt3/…`). Eigene Stichproben:
Skripte in `bauplan/werkzeuge/`, Ergebnisse in `bauplan/messungen/`. Alle Pfade
in diesem Plan sind relativ zu `/tmp/claude-0/s/097523609901/scratchpad/ist3`,
wenn nicht anders angegeben. Alle Beispielgärten sind erfunden.

**Überarbeitet nach der Prüfung** (15 Funde, alle nachgeprüft, Abschnitt 1.3;
Umgang je Fund in `bauplan/aenderungen.md`). Neue eigene Messungen:
`bauplan/werkzeuge/p*.{cjs,mjs,sh}` → `bauplan/messungen/p*.txt`, Bilder in
`bauplan/messungen/bilder/`.

---

## 0 Kurz gesagt

- **Was entsteht:** „Plan ansehen“ zeigt jeden gespeicherten Garten als
  Bestandsplan auf Papier – als Buntstift-Skizze oder sauber und flächig, mit
  Legende, Maßstab, Nordpfeil, einfachen Etiketten und einem Steckbrief beim
  Antippen. Am Handy mit zwei Fingern zoombar. Nur zum Ansehen:
  Speicherformat 5 bleibt, nichts wird geschrieben, kein neuer
  Speicher-Schlüssel.
- **Zwei Wege hinein:** im Editor der Knopf „Plan ansehen“ (nur in Ruhe,
  hinter „Schließen“) und in „Meine Gärten“ eine vierte kleine Aktion „Plan
  ansehen“ (öffnet ohne Karte und Luftbild, auch ohne Netz, sobald der
  Baustein einmal geladen ist).
- **Drei Bausteine mit je einer Aufgabe:** `plandaten.js` rechnet (Garten →
  Plan in Metern, alle Zahlen aus `messen.js` und `bilanz.js`; aus Entwurf
  einbau), `planblatt.js` zeichnet (SVG als Text, rough.js, Etiketten; aus
  Entwurf zeichnen), `planansicht.js` bedient (Blatt, Zoom, Steckbrief,
  Legende; aus Entwurf bedienung). Dazu `beschriftung.js` (Zahlen und Namen
  genau wie im Editor) und die Tabelle der Schriftbreiten `schriftmasse.js`.
- **Ohne fremde Server:** rough.js 4.6.6 (MIT) und die Handschrift Caveat 5.3.1
  (OFL) kommen als npm-Pakete in das Bündel der App und werden erst beim
  ersten „Plan ansehen“ geladen. Beim Start kostet das 1,6 KB (nachgemessen).
- **Festlegungen, wo die Entwürfe auseinandergingen** (Abschnitt 2): Der Plan
  steht wie die Karte (geografisch Nord oben – Gitter-Nord weicht in NRW bis
  2,44° ab); „noch offen“ nimmt die Zahl der Flächenbilanz (die eigene Messung
  des Entwurfs wich in 6 von 35 Gärten um 1 m² ab); Durchmesser auf dem Blatt
  „Ø“ (das Zeichen „⌀“ fehlt in beiden Schriften – ob der Editor dann auch „Ø“
  schreibt, entscheidet die Nutzerin, F3); Nachbarbaum mit Rang 4,5 wie in
  Schritt 2; der Knopf steht hinter „Schließen“.
- **Nach der Prüfung geändert** (Auswahl): Beim Ziehen nach dem Zoomen wird
  schon in der Geste nachgezeichnet, die Kulisse ist 120 px breit – kein
  leerer Rand mehr (gemessen: vorher bis 291 px, jetzt 0 px). „Quer“ heißt
  jetzt: breiter als hoch und nicht „breit“ – auch das kleinste Handy quer.
  Esc behandelt das Blatt selbst (der Reihe nach Steckbrief, Legende, Blatt),
  und jedes Schließen entfernt den eigenen Eintrag im Verlauf wieder. Am Handy
  ist höchstens eine Karte offen, und keine verdeckt die Bedienknöpfe.
  Datenfarben werden geprüft (Farbe oder Symbol verschieden), die Lizenzliste
  wird aus dem Bau erzeugt.
- **Nach der Rückmeldung D7 geändert** („beim Zoomen und Bewegen extrem
  verruckelt“, `d7-ruckeln.md`): keine SVG-Filter und kein Mischmodus mehr
  (`koernung` „kachel“, die Körnung als Rasterkachel auf einer festen
  Ebene), die Kulisse ist 240 px breit (schmal nur in großen, dicht
  belegten Gärten), nachgezeichnet wird beim Ziehen erst, wenn drei Viertel
  von ihr aufgebraucht sind, und der Steckbrief erscheint, bevor neu
  gezeichnet wird.
- **Reihenfolge:** Jetzt, parallel zu Schritt 2 und 4, nur neue Dateien
  (D1–D8; D7 ist eine Vorschau fürs iPhone). Der Einbau (E0–E9) kommt erst,
  wenn Schritt 2 veröffentlicht ist, und nicht gleichzeitig mit dem Einbau von
  Schritt 4.
- **Vier Fragen an die Nutzerin:** Nachbarhäuser (Empfehlung: erst ohne),
  Teilen/Drucken (Empfehlung: später, eigener Schritt), Durchmesser-Zeichen
  „Ø“ auch im Editor (Empfehlung: ja) und eine Testseite auf der Live-Adresse,
  um die Zurück-Wischgeste in Safari vor dem Einbau zu prüfen (Empfehlung: ja).
- **Größtes Risiko:** wie flüssig die Buntstift-Filter auf dem iPhone (Safari)
  laufen – auch beim Nachzeichnen während des Ziehens. Das lässt sich nur am
  Gerät klären (D7); ein Rückfall mit weniger Filter ist vorgesehen. Ebenfalls
  nur am Gerät prüfbar: Seitenzoom und Zurück-Wischgeste in Safari (Chromium
  kann den Seitenzoom in den Tests gar nicht nachstellen, gemessen in
  `messungen/p6-seitenzoom.txt`).

---

## 1 Was nachgeprüft ist (mit Zahlen)

### 1.1 Eigene Stichproben

| Behauptung (Quelle) | Ergebnis der Stichprobe | Beleg |
|---|---|---|
| Prototyp in allen Entwürfen gleich, 1418 Zeilen, „alles lokal“ (Auftrag) | Die drei Kopien sind gleich (md5 `bb92040b…`), 1418 Zeilen. Das Artefakt (Version 1796945432-2eb6) hat 1418 Zeilen; Zeilen 1–30, 700–712 und 1405–1418 sind wörtlich gleich. **„Alles lokal“ stimmt nicht:** Zeile 5 lädt die Schriften von fonts.googleapis.com, Zeile 124 rough.js von cdn.jsdelivr.net (die Entwürfe haben das richtig bemerkt). | `bauplan/prototyp.html` (Kopie), Vergleich mit read_artifact |
| Einheitstest zeichnen: 56 von 56 | 56 von 56 | `werkzeuge/tests-der-entwuerfe.sh` → `messungen/tests-der-entwuerfe.txt` |
| Einheitstest einbau: 25 von 25, großer Garten 26 ms | 25 von 25; großer Garten (95 × 95 m, 301 Objekte) 63 ms in diesem Lauf, 27 ms im eigenen Vergleich | dieselbe Datei; `messungen/offen-vergleich.txt` |
| `nachUtm` zu exportieren lässt `vorschlaege.test.mjs` scheitern (einbau) | stimmt: Zeile 114 prüft die genaue Liste der Funktionen von `messen.js` (heute 228 von 228). Eine Zeile im Test muss mitgeändert werden. | `messungen/tests-der-entwuerfe.txt` |
| „noch offen“ auf dem Blatt = Flächenbilanz (zeichnen: „in allen vier Testgärten gleich“) | **nur mit der Zahl aus `berechneBilanz`.** Die eigene Summe des Entwurfs zeichnen weicht in **6 von 35** erfundenen Gärten um 1 m² ab (z. B. 1.246 statt 1.247 m², 945 statt 944 m²), weil die Bilanz ganze m² nach größten Resten verteilt. | `werkzeuge/offen-vergleich.mjs` → `messungen/offen-vergleich.txt` |
| Gitter-Nord weicht bis 2,26° ab (bedienung) | Aachen 2,26°, Selfkant 2,44°, Köln 1,58°, Coesfeld 1,44°, Münster 1,08°, Paderborn 0,19°, Höxter −0,30° | `werkzeuge/nordrichtung.mjs` → `messungen/nordrichtung.txt` |
| Caveat hat kein „⌀“, Sauber schreibt „⌀ wie der Editor“ (zeichnen) | „⌀“ (U+2300) steht **weder in Caveat noch in Geist** und in keinem unicode-range der Pakete – auch im Editor kommt es schon heute aus einer Ersatzschrift. „Ø“, „²“, „·“, „…“, „–“, „×“, „°“, Umlaute und ß haben beide Schriften. | `werkzeuge/schriftzeichen-cmap.mjs` (liest die Zeichentabelle der woff2-Dateien) → `messungen/schriftzeichen.txt` |
| Breiten-Tabelle kennt die nötigen Zeichen | `schriftmasse.js` (zeichnen): 217 Zeichen je Caveat-Schnitt, 219 je Geist-Schnitt; von den Zeichen des Plans (Ziffern, Buchstaben, Umlaute, ß, „Ø“, „²“, „·“, „…“, „–“, Anführungszeichen) fehlt keins; „⌀“ fehlt | `werkzeuge/schriftmasse-pruefen.mjs` → `messungen/schriftmasse.txt` |
| Startpaket +1,6 KB, nachgeladen 26 KB + Schrift 73,2 KB (einbau) | 314,2 → 315,8 KB gzip (+0,5 %); Probe-Baustein 24,7 KB + 1,3 KB CSS; Caveat Latein 73,2 KB. Das `planblatt.js` des Entwurfs zeichnen (samt rough.js und Breiten-Tabelle) ist 28,6 KB gzip. | `werkzeuge/groessen.mjs` → `messungen/groessen.txt` |
| Rechenzeit/Größe zeichnen: großer Garten 198 ms, 1.032 KB | großer Garten Skizze 232 ms / 1.032 KB, Sauber 62 ms / 458 KB; Beispielgarten 26 / 5 ms. Bei 390 px Breite setzt der Beispielgarten 7 von 12 Etiketten (Skizze) bzw. 10 von 12 (Sauber). | `werkzeuge/rechenzeit-blatt.mjs` → `messungen/rechenzeit-blatt.txt` |
| Editor-Tasten sind gesperrt, solange ein `<dialog>` offen ist (einbau) | stimmt: `src/editor.js` Z. 1142 | Code gelesen |
| Das Höhenmodell sucht 15 m um das Grundstück (einbau) | `src/hoehen.js` Z. 79 `RAND_M = 15` | Code gelesen |
| Tipp-Regel des Editors | `LINIEN_TREFFER_PX = 10`, `LINIE_GENAU_PX = 4`; Rasen gilt dabei nicht als „andere Fläche“ (`src/editor.js` Z. 109–115 und 2829–2848) | Code gelesen |
| Liste „Meine Gärten“ | `.garten__aktionen` hat kein `flex-wrap` (`src/style.css` Z. 315) – darum brechen Knopftexte am Handy mitten im Wort um | Code gelesen |
| Nachbarbaum in Schritt 2 | Arbeitsstand Schritt 2 (`ist2`, noch nicht gesichert): `rang: 4.5`, Farbe `#b5ddb0`, `gestrichelt: true` (`../ist2/src/typen.js` Z. 58). Alle drei Entwürfe nahmen Rang 5 an. | nur gelesen |
| Filter und Symbole aus dem Prototyp (zeichnen) | dieselben `feTurbulence`-/`feDisplacementMap`-Werte wie im Prototyp; Walmdach, Plattenfugen und Gewächshaus richten sich nach der längsten Kante, also auch bei gedrehten Gebäuden | Code gelesen |

### 1.2 Aus den Entwürfen übernommen (Protokolle gelesen, nicht neu gemessen)

- Knopf **vor** „Schließen“: Test `zeichnen` Q2 scheitert (15 von 16), weil nach
  „Fertig“ „Plan ansehen“ an dessen Stelle rückt
  (`einbau/messung/ergebnis-zeichnen-teil-15-plan-vor-schliessen.txt`).
- Ohne den neuen Knopf in `platzFuerLeiste` (Liste `alle`): 395 von 399 (A5,
  C2, Teil 30, R1); mit: 400 von 400 (`einbau/messung/ergebnis-zeichnen-ganz-*.txt`).
- Leiste in Ruhe ohne und mit Knopf gleich hoch: iPhone SE 170, iPhone 13 153,
  SE quer 153, Desktop 179 px. Mit angenommenen Knöpfen von Schritt 2 gehen
  die Entwürfe auseinander: bedienung (zwei Knöpfe) iPhone 13 199 → 245 px,
  SE quer 153 → 199 px; einbau (ein Knopf) unverändert
  (`bedienung/messungen/app-einstieg.txt`, `einbau/messung/ergebnis-leiste.txt`).
- Liste mit vier Aktionen: am iPhone 13 brechen alle Knopftexte zweizeilig um
  (50 px), am SE dreizeilig (67 px); mit erlaubtem Umbruch bleiben alle
  einzeilig, die Reihe ist 72 px hoch (`einbau/messung/ergebnis-varianten.txt`).
- Probe-Einbau, Desktop: Klick bis fertiges Blatt 210 ms, zweites Öffnen
  65 ms; geladen werden nur drei eigene Dateien (`einbau/messung/ergebnis-browser.txt`).
- Filterkosten in Chromium ohne Grafikkarte: Beispielgarten Skizze 101 / 185 ms
  (Pixeldichte 1 / 2) gegen 48 / 55 ms ohne Filter; Handy mit Pixeldichte 3,
  großer Garten 220 ms gegen 63 ms (`zeichnen/messungen/malzeit-chromium.txt`).
- Neu zeichnen nach einer Geste (Attrappe, SE): Skizze 46–74 ms, mit 4-fach
  gebremster CPU 101–210 ms; Sauber 33 ms (`bedienung/messungen/zeichenzeit.txt`).
- Attrappe: 132 von 132 Prüfungen; eingepasster Maßstab am SE: Beispielgarten
  8,9 px/m, großes Grundstück 2,0, schmales 9,9
  (`bedienung/messungen/attrappe-pruefung.txt`).
- In der Probe mit skaliertem `viewBox` waren die Etiketten am iPhone 13 nur
  8,3 px groß, quer 7,6 px – darum zeichnet die Planansicht in
  Bildschirm-Pixeln (W2).

### 1.3 Nachgeprüft nach der Bauplan-Prüfung (eigene Messungen)

Alle 15 Funde sind echt; bei Fund 7 ist ein Teil des Vorschlags abgelehnt,
bei Fund 10 entscheidet die Nutzerin (Einzelheiten in `aenderungen.md`).

| Fund | Nachgeprüft | Ergebnis | Beleg |
|---|---|---|---|
| 1 Ziehen: leerer Rand | Attrappe mit eingebauter Probe, iPhone 13 (Pixeldichte 3), 3,2-fach gezoomt, Zug 300 px mit 300 und 1000 px/s, CPU ×1 und ×4 | wie bisher geplant: Streifen ohne Plan **bis 291 px**. Nur größere Kulisse (120 px): noch bis 180 px. **Kulisse 120 px + Nachzeichnen in der Geste: 0 px** in allen vier Fällen; ungebremst kein Ruckeln (längste Pause 33–50 ms), 4-fach gebremst 1–3 Bilder mit 133–150 ms. Kulisse 200 px: auch 0 px, aber jede Zeichnung 4-fach gebremst 183 statt 151 ms. Ruhe-Zeichnung mit 120 px Kulisse so teuer wie ohne (50 ms ungebremst) | `werkzeuge/p1-verschieben.cjs` → `messungen/p1-verschieben.txt`, Bilder `p1-zug-*.png` |
| 2 Lage „quer“ | Attrappe, 7 Fenstergrößen × 6 Gärten, drei Lage-Regeln | 568 × 320 nach bisheriger Regel hochkant: Grundstück **52 × 90 px** (Beispielgarten), mit Vorschlägen 32 × 40 px; als quer 144 × 248 px. Fenster 800 × 500: hochkant 156 × 270 px (Unterzeile gekürzt), quer 248 × 428 px. Kleinster Wert „längere Seite des Grundstücks / kürzere Fensterseite“ mit der neuen Regel 0,50 (großer Garten, 568 × 320), mit der alten 0,13 | `werkzeuge/p2-lagen-karten.cjs` → `messungen/p2-lagen-karten.txt` (1.), Bilder `p2-568x320-als-*.png` |
| 3 `<dialog>`, Esc, Verlauf | eigene Testseite mit echtem `<dialog>`, Chromium 159 | über `cancel` (bisher): das Abbrechen klappt mal zweimal, mal nur einmal (je nach Klick dazwischen); danach bleibt der eigene Eintrag oben, nach Knopf „Zurück“, `history.back()` oder `close()` wächst der Verlauf (3 → 4). Mit Esc im `keydown` und Aufräumen im `close`: Esc schließt der Reihe nach Steckbrief, Legende, Blatt; **in allen Schließwegen bleibt kein Eintrag zurück**, der Verlauf bleibt bei 3; kein `cancel` mehr | `werkzeuge/p3-dialog-esc.cjs` → `messungen/p3-dialog-esc.txt` |
| 4 Kopf am Rechner | Attrappe 1280 × 800, Garten mit 4 Vorschlägen | heute: Name und Unterzeile gekürzt, Titel 133 px breit; Hinweis-Karte in eigener Zeile darunter: nichts gekürzt, Titel 665 px | `p2-lagen-karten.txt` (2.), Bilder `p2-rechner-vorschlaege-*.png` |
| 5 Karten verdecken | Attrappe, Steckbrief offen, `elementFromPoint` | Skizze/Sauber verdeckt in allen Handy-Lagen, Legende-Knopf hochkant auch; 568 × 320 mit Steckbrief + Legende + Zoom-Hinweis: **56 %** des Grundstücks verdeckt, nur Steckbrief 20 %; der Zoom-Hinweis liegt über den Karten | `p2-lagen-karten.txt` (3.), Bild `p2-568x320-steckbrief-legende-hinweis.png` |
| 6 Safari | Testseite mit Kopf, Fuß und Planfläche, Zwei-Finger-Zug und Doppeltipp (CDP), `visualViewport.scale` | in Chromium bleibt der Maßstab **immer 1 – auch ganz ohne touch-action**: Die Tests können den Seitenzoom nicht erkennen. Code: nur `.blatt__flaeche` hat `touch-action: none`, kein `gesturestart` in der Attrappe | `werkzeuge/p6-seitenzoom.cjs` → `messungen/p6-seitenzoom.txt` |
| 7 riesiger Garten | Node (ganzes Blatt, Entwurf zeichnen) und Chromium (nur Darstellen) | 200 × 200 m, 1000 Objekte, 390 px: Skizze **411 ms**, Sauber 267 ms, SVG 1,24 MB; `planAusGarten` 16 ms; Darstellen 50 ms (4-fach gebremst 185 ms). Gut ein Drittel der Rechenzeit sucht Plätze für Etiketten, die am Ende fast alle wegfallen (5 gesetzt, 995 weg); ein Drittel ist rough.js | `werkzeuge/p7-riesig.mjs`, `p7b-riesig-chromium.cjs` → `messungen/p7-riesig.txt`, `p7b-riesig-chromium.txt` |
| 8 `npm ci` | Probe-Projekt ohne Netz | `--no-save` lässt package.json und Lock unverändert; **nach `npm ci` fehlen roughjs und Caveat**; Node meldet englisch „ERR_MODULE_NOT_FOUND … 'roughjs'“ | `werkzeuge/p8-npm-ci.sh` → `messungen/p8-npm-ci.txt` |
| 9 Lizenzen | package.json-Felder, Spuren im Code, gebautes Bündel | rough.js: Bündler nimmt `bundled/rough.esm.js`, ohne import-Zeile, mit dem Code von hachure-fill und path-data-parser darin (alle vier Bausteine MIT, eigene Copyright-Zeilen 2020/2023). Die App bündelt heute auch mgrs, wkt-parser, splaytree (MIT), robust-predicates (Unlicense); im gebauten JS steht kein MIT-Text, `public/` hat keine Lizenz-Datei; die Attrappe trägt nur eine Kopfzeile, keinen MIT- und keinen OFL-Volltext | `werkzeuge/p9-lizenzen.mjs` → `messungen/p9-lizenzen.txt` |
| 10 „Ø“/„⌀“ | Code und Notizen gelesen | Editor heute „⌀ “ (`src/editor.js` Z. 1714, in Schritt 2 Z. 1915); abgestimmt war „Nachbarbaum · ⌀ 7 m“; rund 20 Prüfungen in `zeichnen` und `rasen-bilanz` erwarten „⌀“ | `grep` (siehe `aenderungen.md`) |
| 11 Datenfarben | eigene Rechnung ΔE00 (Selbstprobe mit den Sharma-Prüfwerten) und Machado-Simulation, Grundton und „Sauber auf Papier“ | Werte der Prüfung bestätigt (Beet/Baum 0,0, Beet/Rasen 2,6, Carport/Stellplatz 3,0); in Sauber noch enger (Carport/Gewächshaus bei Deuteranopie 0,6). Alle engen Paare unterscheiden sich im Symbol – **außer Carport/Überdachung** (gleiches Symbol, ΔE00 in Sauber 5,4–6,1) | `werkzeuge/p11-farben.mjs` → `messungen/p11-farben.txt` |
| 12–15 | Code und Arbeitskopien gelesen (`einbau/kopie/src/plandaten.js` Z. 225; `src/main.js` Z. 702; `diff` ist3 ↔ ist2/ist4) | wie gemeldet; zusätzlich ändert Schritt 2 auch `tests/vorschlaege.test.mjs` (die Prüfung der Funktionen von `messen.js` rückt von Z. 114 auf Z. 117) | `aenderungen.md` |

---

## 2 Widersprüche zwischen den Entwürfen und ihre Lösung

| Nr | Frage | zeichnen | bedienung | einbau | Lösung im Bauplan |
|---|---|---|---|---|---|
| W1 | Aufbau | `planblatt.js` rechnet alles selbst aus dem Garten | eigener Zeichen-Code mit eigener UTM-Formel | `plandaten.js` + Probe aus dem Prototyp | Drei Bausteine: `plandaten` (einbau) → `planblatt` (zeichnen) → `planansicht` (bedienung). Eine einzige Umrechnung (`messen.js`). |
| W2 | Blatt und Zoom | ganzes Blatt als SVG (Kopf, Legende, Maßstab darin); Zoom = breiteres Blatt neu zeichnen | feste Bedienelemente, zoombare Planfläche; in der Geste nur vergrößern, danach neu zeichnen | Probe mit `viewBox` (Etiketten 8,3 px) | Wie bedienung: Die Planfläche wird in Bildschirm-Pixeln gezeichnet, nur der sichtbare Ausschnitt (+120 px Kulisse; beim Ziehen schon in der Geste nachgezeichnet, 4.6). Kopf, Legende, Maßstab und Nordpfeil sind Bedienelemente, gezeichnet mit demselben Stift. Das ganze Blatt mit Kopf und Legende bleibt für Teilen/Drucken (später). |
| W3 | Knopf im Editor | – | links neben „Schließen“ | hinter „Schließen“ | hinter „Schließen“ (sonst scheitert `zeichnen` Q2, 15 von 16) |
| W4 | `nachUtm` | aus `messen.js` exportieren | eigene Formel | eigene Kopie, `messen.js` nicht anfassen | jetzt eine als VORLÄUFIG markierte Kopie in `plandaten.js`; beim Einbau (E2) exportieren und die Prüfung der Funktionen von `messen.js` in `vorschlaege.test.mjs` ergänzen (heute Z. 114, nach Schritt 2 Z. 117); Kopie weg |
| W5 | Rang Nachbarbaum | 5 | 5 | 5 | 4,5 wie in Schritt 2 (eigene Bäume liegen oben); nach dem Einbau aus `typen.js` |
| W6 | Zahl „noch offen“ | eigene Summe | vorab gerechnet | `berechneBilanz` | `berechneBilanz` – die eigene Summe wich in 6 von 35 Gärten um 1 m² ab |
| W7 | Umfeld für den Rahmen | 25 m | – | 15 m | 15 m wie `RAND_M` in `hoehen.js` |
| W8 | Etiketten-Text | Fläche immer mit Typ („Terrasse · 28 m²“), Baum „Ø 6 m“ | „Name sonst Typ · m²“, Bäume nur mit Namen | – | Regel von zeichnen (passt zum Editor von Schritt 2: „Nachbarbaum · ⌀ 7 m“). Unbenannte Bäume nur innen in der Krone. Außerhalb seines Objekts steht ein Etikett nur über Rasen, „noch offen“ oder Papier (Einwand von bedienung: „Hoflinde“ darf nicht wie der Name der Scheune aussehen). |
| W9 | Durchmesser-Zeichen | Skizze „Ø“, Sauber „⌀“ | „ø“ | offene Frage | „Ø“ in beiden Stilen und im Steckbrief – „⌀“ fehlt in beiden Schriften (1.1). Der Editor schreibt heute „⌀“: Ob er beim Einbau (E7) auch „Ø“ schreibt, entscheidet die Nutzerin (F3); sagt sie nein, steht auch auf dem Blatt „⌀“ (aus einer Ersatzschrift) |
| W10 | Stapelfolge bei gleichem Rang | kleineres oben | kleineres oben | kleineres oben | kleineres oben. Die Bilanz ändert das nicht (gleicher Rang = gleiche Gruppe), und es passt zur Tipp-Regel „das kleinste gewinnt“. Der Editor legt dagegen das später Gezeichnete oben – bewusster Unterschied. |
| W11 | Antippen | Bildpunkte; Linie gewinnt nur fast genau | Meter, 14 px für Linien | Meter, Linie gewinnt immer | in Metern, aber genau die Editor-Regel (10 px / 4 px, Rasen zählt nicht), umgerechnet mit dem aktuellen Maßstab |
| W12 | Norden | Gitter-Nord oben (Drehung als Option) | um die Abweichung drehen | Gitter-Nord | drehen: geografisch Nord oben, wie die Karte im Editor; der Nordpfeil zeigt genau nach oben |
| W13 | Nachbarhäuser | wenn mitgegeben | ja, leise | lieber weglassen | nicht in Schritt 3; Frage F1 |
| W14 | Liste mit vier Aktionen | – | so lassen (SE dreizeilig) | Varianten a/b/c | Umbruch erlauben (b): kein Knopftext bricht mitten im Wort; „Löschen“ (am SE auch „Als Datei sichern“) rückt in eine zweite Reihe. „Als Datei sichern“ wird nicht gekürzt. |
| W15 | Wahl Skizze/Sauber merken | – | sessionStorage | nur mit eigenem Schlüssel | nur im Arbeitsspeicher bis zum Neuladen, kein Schlüssel |
| W16 | Zurück-Geste | – | Verlaufseintrag mit `#plan-…` | – | Verlaufseintrag ohne Adresse: die Zurück-Geste schließt das Blatt, Neuladen öffnet nichts; jedes Schließen (Knopf, Esc, Zurück, von außen) räumt den Eintrag wieder ab (4.6, gemessen in 1.3) |
| W17 | Kopf | Name, Grundstück (amtlich), Stand | Name, m², % noch offen | Titel | wie bedienung; amtliche Fläche und das Änderungsdatum („geändert am …“, nicht „Stand“) stehen im Fuß der Legende |
| W18 | HTML-Gerüst | – | – | +31 Zeilen in `index.html` | in `index.html` nur ein leerer `<dialog id="plan" hidden>`; den Inhalt baut `planansicht.js` – so funktioniert auch die Testseite vor dem Einbau. Esc behandelt der Dialog selbst im `keydown`: Das `cancel`-Ereignis eines `<dialog>` lässt sich nicht verlässlich abbrechen (1.3) |
| W19 | Offene Vorschläge | – | Hinweis + „Prüfen“ | nur gezählt | Hinweis immer; „Prüfen“ nur, wenn Schritt 2 eine Funktion zum Öffnen der Prüf-Karte bietet |
| W20 | Zoom-Grenze | höchstens 4-fach breiteres Blatt | Text „6-fach bzw. 80 px/m“, Code `max(6 × eingepasst, 80 px/m)` | – | `max(6 × eingepasst, 80 px/m)`; eingepasst höchstens 60 px/m |
| W21 | Leiste mit Knöpfen von Schritt 2 | – | 2 Knöpfe angenommen: +46 px | 1 Knopf angenommen: 0 px | beim Einbau mit den echten Knöpfen messen; Ruhe-Zustand in `platzFuerLeiste` aufnehmen; Sollwert in 6.4 |
| W22 | Lage „quer“ (Bauplan gegen Attrappe) | – | breiter als hoch = quer | – | wie die Attrappe: quer, wenn breiter als hoch und nicht „breit“ (`(orientation: landscape)`). Die Regel der App für die Flächenbilanz (`min-width: 600px`) ließe das kleinste Handy quer (568 × 320) hochkant – das Grundstück schrumpfte auf 52 × 90 px (1.3) |
| W23 | Karten am Handy quer | – | Steckbrief und Legende zugleich offen | – | am Handy (hochkant und quer) höchstens eine Karte; nur „breit“ darf die Legende als Spalte neben dem Steckbrief stehen (568 × 320: beide zusammen verdeckten 56 % des Grundstücks) |

---

## 3 Datenmodell (Format 5 bleibt)

### 3.1 Was gelesen wird

- Garten: `name`, `geaendert`, `flurstuecke[]` (`id`, `amtlicheFlaeche`,
  `ring25832`), `objekte[]`, von `vorschlaege` nur die Anzahl `offen.length`.
- Objekt: `typ`, `art`, `coords` bzw. `multi` (Rest-Rasen) bzw. `center` +
  `radius`, `name`, `hoehe`, `breite` (Hecke), `herkunft` (`quelle`, `stand`,
  `art`, `genau`), `rest`.
- Aus dem Editor kommt `{ ...garten, objekte }` – der Stand im Editor, nachdem
  ein eben getippter Name übernommen wurde (auch wenn das Speichern gerade
  scheitert). Aus „Meine Gärten“ kommt `ladeGarten(id)`.

### 3.2 Was nie geschieht

- Kein Schreiben in den Speicher, kein neues Feld, kein neuer Schlüssel, keine
  neue Versionsnummer. Die Wahl Skizze/Sauber und „Zoom-Hinweis schon gezeigt“
  leben nur im Arbeitsspeicher (bis zum Neuladen).
- Gärten von früher werden nur für das Blatt umgestellt (`mitEinemRestRasen`,
  `mitAktuellemRestRasen`) – wie beim bloßen Öffnen im Editor; gespeichert wird
  das nicht.
- Vorschläge sind keine Objekte: Sie werden nicht gezeichnet, nur gezählt.
- Kein Kataster-Abruf beim Öffnen (siehe F1).

### 3.3 Plan-Daten (nur im Arbeitsspeicher; Ergebnis von `planAusGarten`)

„Blattmeter“: x nach Osten, y nach Norden, (0, 0) = Mitte des Grundstücks.
Vorher ist alles um die Mitte gedreht, so dass **geografisch Nord oben** ist
(Drehwinkel = Abweichung Gitter-Nord gegen geografisch Nord an der Mitte,
gegen den Uhrzeigersinn). Längen und Flächen ändern sich dabei nicht.

| Feld | Inhalt |
|---|---|
| `fehler` | nur `"kein-umriss"`, wenn ein Flurstück keinen `ring25832` hat (übernommene alte Pläne) – sonst fehlt das Feld |
| `name`, `geaendert` | Gartenname, Zeitpunkt der letzten Änderung (`geaendert`); auf dem Blatt „geändert am 20.12.2026“ wie in „Meine Gärten“ – „Stand“ meint in der App das Datum der Daten (Steckbrief: „aus dem Kataster (Stand 15.10.2024)“) |
| `flaeche`, `amtlich` | Grundstücksfläche wie die Flächenbilanz (`bilanz.gesamt`), amtliche Fläche nur wenn abweichend (`abweichendeAmtlicheFlaeche`), sonst `null` |
| `offen`, `offenQm`, `offenProzent` | noch offener Rest als Form; m² und % aus `berechneBilanz` (Teil „offen“); 0 und leer, wenn ein Rest-Rasen alles füllt |
| `nordWinkel` | Drehwinkel in Grad (Aachen 2,26, Höxter −0,30) |
| `ursprung` | UTM-Punkt [Ost, Nord] der Mitte |
| `rahmen` | `{x1, y1, x2, y2}`: Grundstück und alles, was bis 15 m darüber hinausragt, +1 m Rand |
| `grundstueck`, `flurstuecke` | Form aller Flurstücke zusammen; je Flurstück `{ id, ring }` (für innere Grenzen) |
| `objekte` | in Stapelfolge (Rang, bei gleichem Rang das größere zuerst, sonst Reihenfolge im Garten): `{ id, typ, art, typName, rang, gruppe, name, hoehe, breite, herkunft, rest, form` bzw. `mitte + radius` bzw. `punkte, flaeche, laenge, durchmesser, umriss }` |
| `baeume`, `nachbarbaeume`, `linien` | Anzahl und Längen wie in der Flächenbilanz |
| `ausserhalb`, `fehlerhaft`, `vorschlaegeOffen`, `leer` | Objekte weit weg (nicht gezeichnet), nicht zeichenbare Objekte (kaputte Zahlen), Anzahl offener Vorschläge, „keine Objekte“. `ausserhalb` und `fehlerhaft` stehen als Satz im Fuß der Legende (5.5) – kein Objekt fehlt auf dem Blatt ohne Hinweis |

### 3.4 Der Nachbarbaum

Typ `nachbarbaum` (Kreis) kommt mit Schritt 2 nach `typen.js`. Bis dahin
liefert `STANDARD.ersatzTypen` Name („Nachbarbaum“) und Rang (4,5). Auf dem
Blatt: heller, gestrichelter Umriss, eigener Legenden-Eintrag; Etikett
„Nachbarbaum · Ø 7 m“; im Steckbrief der Satz „Der Stamm steht beim Nachbarn,
die Krone ragt herein.“

---

## 4 Bausteine und Schnittstellen

### 4.1 Überblick

| Datei | neu/geändert | Umfang (geschätzt) | Herkunft | Aufgabe |
|---|---|---|---|---|
| `src/beschriftung.js` | neu (D1) | ~60 Z. | Editor (Regeln), zeichnen | `ganzeZeichen`, `kurzName`, `fMeter`, `fQm` – dieselben Regeln wie im Editor; ab E7 auch vom Editor benutzt |
| `src/plandaten.js` | neu (D2) | ~450 Z. | einbau + Drehung + Texte | `STANDARD`, Garten → Plan-Daten, Antippen, Etikett-Text, Steckbrief, Legende, Kopf |
| `src/schriftmasse.js` | neu (D3) | 1 Tabelle | zeichnen | Zeichenbreiten von Caveat und Geist, aus den Schriftdateien gemessen |
| `werkzeuge/schriftmasse-erzeugen.cjs` | neu (D3) | ~130 Z. | zeichnen | erzeugt die Tabelle neu |
| `src/planblatt.js` | neu (D4) | ~1.500 Z. | zeichnen (ohne Datenteil und Blatt-Kopf) | Plan-Daten + Ansicht → SVG-Text; Symbole, Etiketten, Seitenlängen, Legenden-Symbole, Nordpfeil und Maßstab |
| `src/planansicht.js`, `src/planansicht.css` | neu (D5) | ~600 + ~220 Z. | bedienung | das Blatt: öffnen, schließen, Zoom, Steckbrief, Legende, Lagen |
| `tests/plandaten.test.mjs` | neu (D2) | ~400 Z. | einbau + neu | siehe 6.1 |
| `tests/planblatt.test.mjs` | neu (D4) | ~250 Z. | zeichnen | siehe 6.2 |
| `tests/planansicht.test.cjs`, `tests/planansicht-seite.html` | neu (D6/E8) | ~650 + ~40 Z. | einbau + bedienung | siehe 6.3 |
| `tests/daten/plan-beispiele.mjs` | neu (D2) | ~300 Z. | zeichnen + bedienung | erfundene Gärten (Format 5), auch „riesig“ und Namen mit Emoji (6) |
| `tests/plan-pakete.mjs` | neu (D2) | ~30 Z. | neu (Fund 8) | prüft vor den Tests, ob rough.js und Caveat installiert sind; fehlen sie, deutsche Meldung mit dem genauen Befehl (5.5) statt der englischen Node-Meldung |
| `werkzeuge/lizenzen-erzeugen.mjs` | neu (E1) | ~120 Z. | neu (Fund 9) | erzeugt `public/lizenzen.txt` aus dem echten Vite-Bau: welche Pakete im Bündel stecken (Modul-Liste des Baus), dazu ihre LICENSE-Texte |
| `public/lizenzen.txt` | neu (E1, erzeugt) | – | – | volle Lizenztexte aller Pakete im Bündel – auch der vier Bausteine, die rough.js in sich trägt –, die Schriften (OFL 1.1 mit beiden Copyright-Zeilen) und three.js (`public/vendor`) |
| `index.html`, `src/editor.js`, `src/main.js`, `src/style.css`, `src/messen.js`, `package.json` (+Lock), `tests/browser.cjs`, `tests/vorschlaege.test.mjs`, `tests/zeichnen.test.cjs`, `tests/gaerten.test.cjs`, `CLAUDE.md` | geändert (E1–E9) | zusammen ~+120 Z. | einbau | Einbau, siehe 4.7 |

`planansicht.js` wird mit `import()` geladen. Damit landen rough.js,
`planblatt.js`, `plandaten.js`, `schriftmasse.js`, die CSS und die Handschrift
in einem eigenen Paket, das erst beim ersten „Plan ansehen“ kommt. Sollwert:
höchstens 45 KB gzip nachgeladen (ohne Schrift; Schätzung 37–40 KB aus 28,6 KB
für `planblatt` samt rough.js, 2 KB `plandaten`, ~7 KB Oberfläche und CSS),
beim Start höchstens +2 KB.

### 4.2 `src/beschriftung.js` (nur Rechnen)

```js
export const ETIKETT_NAME_MAX = 20;            // wie im Editor
export function ganzeZeichen(text) {}           // Intl.Segmenter, sonst Array.from
export function kurzName(name) {}               // ≤ 20 ganze Zeichen, sonst 19 + „…“
export const fMeter = (w) => "6,4 m";           // de-DE, höchstens 1 Nachkommastelle
export const fQm = (w) => "1.234 m²";           // gerundet, de-DE
```

Ab E7 importiert `editor.js` diese vier statt eigener Kopien (reine Umstellung,
eigener Commit). Bis dahin prüft `plandaten.test.mjs`, dass sie für dieselben
Beispiele dasselbe liefern wie die Regeln im Editor (Emoji, Flagge,
Familie, Hautfarbe zählen als ein Zeichen).

### 4.3 `src/plandaten.js` (nur Rechnen, ohne Karte und Oberfläche)

```js
export const STANDARD = Object.freeze({ … });   // ganz in 4.8

// Garten (Format 5) → Plan-Daten (3.3). Verändert den Garten nicht.
export function planAusGarten(garten) {}

// Was liegt unter einem Punkt [x, y] (Blattmeter)? s = Bildpunkte je Meter.
// Regel wie im Editor: Linie bis 4 px (gemessen ab ihrem gezeichneten Rand)
// gewinnt immer; sonst eine andere Fläche als Rasen oder ein Baum – das
// kleinste; sonst Linien bis 10 px und Rasen – das kleinste (Linie = 0 m²);
// sonst der noch offene Rest ({ offen: true }); sonst null.
export function objektBei(plan, punkt, s) {}

export function etikettText(o) {}               // Regel in 5.4
export function steckbriefVon(treffer, plan) {} // { titel, typ, zeilen: [[name, wert] | ["", satz]] }
export function legendeVon(plan) {}             // [{ typ, art, text }] – nur Vorkommendes, feste Folge
export function kopfVon(plan, { schmal }) {}    // { titel, unterzeile }
export function fussVon(plan) {}                // [„Grundstück 836 m² (amtlich 838 m²) · geändert am 20.12.2026“,
                                                //  ggf. Satz zu `fehlerhaft`, ggf. Satz zu `ausserhalb` (5.5)]
export function hinweisVorschlaege(plan) {}     // Text oder null
```

Umrechnung: bis E2 eine Kopie von `nachUtm` (genau wie `messen.js`, oben als
VORLÄUFIG markiert), ab E2 `import { nachUtm } from "./messen.js"`.
Flächen, Längen und Bilanz kommen ausschließlich aus `messen.js` und
`bilanz.js`; Name und Rang aus `typen.js` (Rückfall `STANDARD.ersatzTypen`).

### 4.4 `src/schriftmasse.js` und `werkzeuge/schriftmasse-erzeugen.cjs`

Tabelle `BREITEN` je Schnitt (`caveat400/500/700`, `geist400/500/600`): die
Zeichen und ihre Breite in Tausendstel der Schriftgröße – gemessen aus den
woff2-Dateien der npm-Pakete. Ohne Browser kennt Node keine Textbreiten; mit
der Tabelle setzen Test (Node) und App (Browser) die Etiketten gleich. Zeichen
außerhalb der Tabelle werden geschätzt (+3 %). Das Werkzeug wird neu
ausgeführt, wenn sich die Fassung einer Schrift ändert.

### 4.5 `src/planblatt.js` (nur Rechnen; braucht rough.js)

```js
export const PLANBLATT_VERSION = "1";
// Plan-Daten + Ansicht → SVG-Text der Planfläche (ohne Kopf und Legende).
// ansicht: s = Bildpunkte je Meter, (ox, oy) = Bildschirmlage von (0, 0);
// x_px = ox + x·s, y_px = oy − y·s. etikettRahmen: Bereich, in dem
// Etiketten stehen dürfen (frei von Bedienelementen).
export function zeichnePlan(plan, { stil, ansicht, breite, hoehe, etikettRahmen, idPraefix, etikettenBehalten }) {}
//   → { svg, etiketten: { gesetzt: [{ id, text, box }], weggelassen: [id] }, objekte, ms }
//   etikettenBehalten: Ergebnis der vorigen Zeichnung – deren Etiketten werden
//   nur verschoben, nicht neu gesetzt (Nachzeichnen während des Ziehens)
export function auswahlUmriss(objekt, ansicht) {}        // grün gestrichelt (#16a34a)
export function legendenSymbol(eintrag, stil, groesse) {} // kleines <svg> je Legenden-Eintrag
export function randInfo(stil, s) {}                      // { svg, meter }: Nordpfeil + Maßstab
export function massstabsLaenge(s, maxPx) {}              // { meter: 1|2|5|10|20|50…, teile }
export function textBreite(text, stil, [groesse, gewicht]) {}
```

Übernommen aus zeichnen: Stift (rough.js bzw. glatt), Papier- und
Buntstift-Filter des Prototyps, alle Symbole (je Typ, `PLAN_TYPEN` mit den
Datenfarben), Etiketten-Setzer (innen, längs gedreht, daneben, Führungslinie),
Seitenlängen, fester Zufall je Objekt aus seiner Kennung, eindeutige Kennungen
im SVG je `idPraefix`. Entfällt dort: `bereiteVor` (jetzt `plandaten.js`),
Kopf, Legenden-Spalte und Maßstab im Blatt (jetzt Bedienelemente), Steckbrief
(jetzt `plandaten.js`). Neu: Eingabe `ansicht`; gezeichnet wird nur, was im
Bild liegt (+`STANDARD.kulissePx`, 240 px; schmal mit
`STANDARD.kulisseDichtPx`, 120 px, nur in großen, dicht belegten Gärten:
bei „dicht“ und wenn mit der breiten Kulisse mehr als 100 Objekte im Bild
lägen und sie mehr als 20 davon dazubrächte – `kulisseFuer`; so seit D7 und
der Prüfung danach). **Die Kulisse wird wirklich gemalt:** Das
SVG ist in jede Richtung `kulissePx` größer als die Planfläche und liegt um
`kulissePx` nach links oben versetzt (Papier, Filterbereich und
`transform-origin` passend) – sonst schneidet der Rand des SVG sie ab, und beim
Ziehen erscheint sofort leeres Papier (so in der Attrappe, 1.3). Die Objekte
stehen in einer Gruppe mit `transform="translate(ox oy)"` und eigenen
Koordinaten (x·s, −y·s): Verschieben ändert nur diese eine Angabe, jedes Objekt
bleibt Strich für Strich gleich (Z3). Die Papier-Körnung liegt seit D7 nicht
mehr im Plan: Mit `STANDARD.koernung` „kachel“ (Vorgabe) legt die
Planansicht sie als Rasterkachel auf eine feste Ebene über der Planfläche
(4.6) – sie bewegt sich nie und wird nie neu gemalt. Etiketten und
Seitenlängen stehen in Bildschirm-Koordinaten (sie werden für jeden Ausschnitt
neu gesetzt). `STANDARD.koernung`: „kachel“ (Vorgabe seit D7) = keine
SVG-Filter und kein Mischmodus – die Farben sind vorab mit dem Papier
multipliziert (`aufsPapier`, ergibt auf dem einfarbigen Papier dasselbe Bild
wie der Mischmodus); „filter“ = Papier- und Stift-Filter wie im Prototyp,
„leicht“ = nur die Papier-Körnung, „aus“ = keine Filter (diese drei mit
Mischmodus „multiply“; sie bleiben zum Vergleich). Am iPhone ruckelte das
Blatt mit „filter“ beim Zoomen und Verschieben stark (Rückmeldung D7: Safari
rechnet SVG-Filter Bildpunkt für Bildpunkt, bei jedem Neuzeichnen).

- **Option `etikettenBehalten`:** zeichnet nur Papier und Objekte neu und
  übernimmt die Etiketten der vorigen Zeichnung (um den Versatz verschoben) –
  für das Nachzeichnen während des Ziehens (4.6).
- **Vereinfacht unter `STANDARD.vereinfachtUnterPxJeM` (3 px/m):** keine
  Streupunkte, Blüten, Grashalme und Splitt-Körner (dort nicht mehr zu
  erkennen). Der Etiketten-Setzer sucht nur bei Objekten Plätze, in die bzw.
  neben die das kleinste Etikett überhaupt passen kann (Prüfung über den
  umgebenden Kasten). Im riesigen Garten ist das heute gut ein Drittel der
  Rechenzeit, und 995 von 1000 Etiketten fallen am Ende ohnehin weg (1.3).
  Buntstift- und Papier-Filter bleiben: Ihre Kosten hängen von der Fläche in
  Bildpunkten ab, nicht von der Zahl der Objekte (dafür gibt es
  `koernung`).
- **Kennung je Typ:** `PLAN_TYPEN[typ].kennung` beschreibt kurz Form und
  Muster („Fläche, Pflaster“, „Kreis, Krone gestrichelt“ …). Sie wird in beiden
  Stilen und im Legenden-Symbol gezeichnet. Zwei Typen mit ähnlicher Farbe
  müssen sich in der Kennung unterscheiden (Z12). Heute haben Carport und
  Überdachung dasselbe Symbol bei ähnlicher Farbe (ΔE00 in Sauber 5,4–6,1):
  **Die Überdachung bekommt ein eigenes Symbol** – gestrichelter Rand und
  Schraffur in einer Richtung, ohne Kreuz und Pfosten (ein Dach, meist am
  Haus); der Carport behält Kreuz und Pfosten.

### 4.6 `src/planansicht.js` und `src/planansicht.css` (Oberfläche)

```js
import "@fontsource-variable/caveat";   // Handschrift aus dem Bündel (OFL)
import "./planansicht.css";
// Öffnet das Blatt über der App. quelle: "liste" | "editor".
// beimWeiterPlanen: leerer Garten → „Weiter planen“; beimPruefen: nur wenn
// Schritt 2 die Prüf-Karte öffnen kann (sonst kein Knopf „Prüfen“).
export async function oeffnePlan(garten, { quelle, beimWeiterPlanen, beimPruefen } = {}) {}
//   → null | { fehler: "kein-umriss" | "zeichnen" }
export function schliessePlan() {}
export function istPlanOffen() {}
```

- Beim ersten Öffnen baut es den Inhalt in `<dialog id="plan">` (Aufbau in
  5.3), öffnet mit `hidden = false` + `showModal()` und schließt mit `close()` +
  `hidden = true`. Die Editor-Tasten sind dann von selbst gesperrt (1.1).
- Es wartet höchstens `STANDARD.schriftWartenMs` auf die Schrift und zeichnet
  neu, wenn sie später kommt (`document.fonts` „loadingdone“).
- **Verlauf und Esc** (so in Chromium nachgemessen, 1.3):
  - Beim Öffnen `history.pushState({ gruenrissPlan: true }, "")` ohne neue
    Adresse. „‹ Zurück“ ruft `history.back()`, wenn der eigene Eintrag oben
    liegt, sonst `close()`; `popstate` schließt den Dialog.
  - **Esc behandelt der Dialog selbst im `keydown`** (`preventDefault`): erst
    Steckbrief zu, dann Legende zu (hochkant und quer), dann wie „‹ Zurück“.
    Das `cancel`-Ereignis taugt dafür nicht: Der Browser lässt es nur
    abbrechen, solange es seine Regeln zur Nutzer-Aktivierung erlauben – in
    der Messung mal zweimal, mal nur einmal; dann schließt der Dialog sich
    selbst, und quer gingen Legende und Blatt auf einmal zu.
  - `cancel` (etwa die Zurück-Taste unter Android am offenen Dialog) schließt
    nur noch eine Karte, wenn der Browser das Abbrechen erlaubt; sonst darf
    der Dialog zugehen.
  - **Jedes `close` räumt auf:** Liegt der eigene Eintrag noch oben (Esc, ein
    `cancel`, das nicht abbrechbar war, `close()` von außen), ruft es
    `history.back()`. So bleibt nach keinem Schließweg ein Eintrag zurück,
    und der nächste „Zurück“-Druck der Nutzerin tut wieder, was sie erwartet.
  - `history.back()` wirkt nicht sofort: Das Aufräumen merkt sich, dass sein
    `popstate` noch aussteht, und dieses `popstate` schließt nichts. Öffnet
    die Nutzerin das Blatt, bevor es angekommen ist, wartet das Öffnen darauf
    (höchstens 300 ms) – sonst nähme das verspätete `popstate` den neuen
    Eintrag gleich wieder mit.
  - Scheitert `pushState` (eingebettete Ansicht), gibt es keinen Eintrag –
    Schließen geht dann über Knopf und Esc.
- **Gesten:** Zeiger-Ereignisse auf der Planfläche. Das **ganze Blatt** hat
  `touch-action: none` – Kopf, Fuß, Knöpfe und Karten eingeschlossen –, nur
  was rollt (Legende, ein langer Steckbrief) `pan-y`; so vergrößert weder ein
  Zwei-Finger-Zug noch ein Doppeltipp auf einem Knopf die Seite. Dazu, solange
  das Blatt offen ist, `gesturestart`/`gesturechange`/`gestureend` am
  `document` mit `preventDefault` (Safari, nicht passiv). Ein Zug beginnt ab
  8 px (Finger), 5 px (Stift), 3 px (Maus) – darunter ist es ein Tipp. Kein
  Doppeltipp-Zoom.
- **Zoomen mit zwei Fingern:** in der Geste nur CSS-`transform`, danach
  begrenzen und neu zeichnen. Beim Verkleinern in der Geste kann am Rand kurz
  Papier ohne Zeichnung erscheinen; nach dem Loslassen ist alles da.
- **Ziehen mit einem Finger (gleicher Maßstab):** Das Bild folgt per
  CSS-`transform`. Erst wenn **drei Viertel der Kulisse aufgebraucht** sind
  (bei 240 px nach 180 px – ganz gleich, wie schnell der Finger ist) und
  seit der letzten Zeichnung `STANDARD.nachzeichnenImZugMs` (120 ms)
  vergangen sind, wird **schon während der Geste nachgezeichnet**, mit
  `etikettenBehalten` (die Etiketten wandern mit und werden erst nach dem
  Loslassen neu gesetzt). Die vorhandenen Objekte bleiben Strich für Strich
  gleich (Z3), neue kommen am Rand dazu. Warum so spät (nach D7 und der
  Prüfung danach): Bis ein neues Bild gemalt ist, steht das Bild still – der
  Zug läuft über die Ereignisse des Fingers, und die warten so lange; früher
  nachzuzeichnen brächte nichts, ließe aber jeden zügigen Zug und jeden
  schnellen Wischer ruckeln. So kommt ein üblicher Zug (auch 150 px mit
  1000 px/s, auch ein Wischer mit 2500 px/s) ganz ohne Neuzeichnen aus, ein
  langer Zug von 300 px zeichnet einmal nach (vorher: ab 60 px Kulisse alle
  120 ms; dann zwischenzeitlich nach dem Tempo des Fingers). Gemessen an der
  Attrappe: kein Streifen ohne Plan (0 px statt bis 291 px), ungebremst kein
  Ruckeln (1.3).
- **Feste Papier-Ebene:** Hinter dem Plan liegt eine Ebene mit Papierfarbe
  über die ganze Planfläche (mit „filter“, „leicht“ und „aus“ als SVG samt
  Körnung, gezeichnet nur beim Öffnen, beim Wechsel des Stils und bei neuer
  Fenstergröße). Erscheint doch einmal ein Streifen ohne Zeichnung
  (schneller Zug auf einem langsamen Gerät, Verkleinern in der Geste), zeigt
  er Papier mit Körnung statt einer glatten Fläche mit harter Kante (Bild
  `messungen/bilder/p1-zug-E-…png`). Das Plan-SVG behält sein eigenes Papier.
- **Körnung als Rasterkachel** (`koernung` „kachel“, seit D7): zwei kleine
  Bilder (feine Flecken mit hellen Stift-Pünktchen 96 px, große weiche
  Flecken 640 px), einmal je Seite erzeugt – dasselbe Rauschen wie die Filter
  des Prototyps (feTurbulence nach der SVG-Spezifikation nachgerechnet) –,
  als CSS-Hintergrund einer **festen Ebene über der Planfläche** (über dem
  Plan, unter allen Bedienelementen, fängt keine Finger). Sie bewegt sich
  nie und wird nie neu gemalt; beim Ziehen gleitet die Zeichnung unter ihr
  hindurch.
- **Antippen** (seit D7): Der Steckbrief erscheint beim Abheben sofort. Liegt
  das Objekt unter seiner Karte, rückt der Plan zuerst nur per CSS (in der
  gemalten Kulisse) und wird erst nach dem nächsten Bild neu gezeichnet; jede
  andere Handlung vorher (Finger, Zoomen, Steckbrief zu) holt das nach. Das
  Symbol des Steckbriefs kommt aus einem Zwischenspeicher.
- Die CSS benutzt die Tokens aus `style.css` (`--accent`, `--shadow-lift`,
  `--radius` …); die Papierfarbe setzt `planansicht.js` aus `STANDARD.papier`
  als `--plan-papier`. Das Blatt bleibt auch bei dunklem System hell
  (`color-scheme: light`). Sichere Ränder: `env(safe-area-inset-*)`. Die
  Legende rollt (`touch-action: pan-y`).

### 4.7 Einbau in vorhandene Dateien (E1–E8)

- **`index.html`:** nach der Rückfrage
  `<dialog id="plan" class="planblatt" hidden aria-label="Planansicht"></dialog>`
  (mit Kommentar); in `.toolbar__actions` direkt hinter `#ed-close`
  `<button id="ed-plan" class="btn btn--ghost" type="button" hidden>Plan ansehen</button>`.
- **`src/editor.js`:**
  - `const btnPlan = document.getElementById("ed-plan");`
  - in `aktualisiere()`: `btnPlan.hidden = !(modus === "neutral" &&
    objekte.length > 0 && !<Prüf-Karte von Schritt 2 offen> &&
    !!optionen.beimPlanAnsehen);` – so steht nie zugleich „Automatisch
    erfassen“ da.
  - in `platzFuerLeiste()`: `btnPlan` (und jeder Ruhe-Knopf von Schritt 2) in
    die Liste `alle`; dazu ein Zustand `{ knoepfe: [btnPlan, …Ruhe-Knöpfe von
    Schritt 2], hinweise: [HINWEIS_NEUTRAL] }` in `zustaende`, damit eine
    Ruhe-Leiste, die umbricht, beim Einpassen zählt (W21).
  - Klick: `nameUebernehmen();` dann
    `const meldung = await optionen.beimPlanAnsehen({ ...garten, objekte });`
    und, wenn eine Meldung kommt und der Editor noch offen ist, sie in die
    Leiste schreiben.
- **`src/main.js`:**
  - `initEditor(map, { …, beimPlanAnsehen: (garten) => zeigePlanFuer(garten, "editor") })`
  - in `zeigeGaertenListe`: Aktion „Plan ansehen“ (Klasse
    `garten__aktion--plan`) an zweiter Stelle, nach „Weiter planen“.
  - `const PLAN_LADEN = () => import("./planansicht.js");` und
    `async function zeigePlanFuer(garten, quelle)`: lädt den Baustein (dauert
    es länger als 300 ms, steht „Plan wird geladen …“ da – in der Liste als
    Hinweis unter der Suchleiste, im Editor in seiner Leiste), ruft
    `oeffnePlan` und gibt eine Meldung zurück (Texte in 5.5) oder `null`.
    `beimWeiterPlanen` (leerer Garten): aus der Liste `oeffneGarten(id)`, aus
    dem Editor nur Schließen. `beimPruefen` nur, wenn Schritt 2 dafür eine
    Funktion anbietet.
- **`src/style.css`:** `.garten__aktionen { flex-wrap: wrap; }` (W14).
- **`src/messen.js`:** `export function nachUtm` (E2).
- **`package.json` + Lock:** `"roughjs": "4.6.6"`,
  `"@fontsource-variable/caveat": "5.3.1"` (genaue Fassungen, aus dem
  npm-Register); `npm test` um `tests/plandaten.test.mjs` und
  `tests/planblatt.test.mjs` erweitert.
- **Tests:** `tests/browser.cjs` TESTS + `'planansicht'` (nach `'zeichnen'`);
  in `tests/vorschlaege.test.mjs` die Prüfung „… dazugekommen, sonst nichts:
  messen.js bietet dieselben Funktionen …“ um `"nachUtm"` ergänzt (heute
  Z. 114, nach Schritt 2 Z. 117 – nach dem Text suchen); neue Prüfungen in
  `zeichnen` und `gaerten` (6.4).
- Nicht angefasst: `gaerten.js`, `bilanz.js`, `typen.js` (kommt fertig mit
  Schritt 2), IDs und Klassen bestehender Knöpfe, die `hidden`-Regel, `sw.js`
  (der Service Worker fängt die Gartenplanung weiterhin nicht ab).

### 4.8 Das STANDARD-Objekt (oben in `src/plandaten.js`)

Alle einstellbaren Werte an einer Stelle. Datenfarben je Typ stehen nicht
hier, sondern als `PLAN_TYPEN` in `planblatt.js` (nur gemeinsam und geprüft
ändern, wie die Farben der Flächenbilanz).

```js
export const STANDARD = Object.freeze({
  // --- Daten ------------------------------------------------------------
  umgebungM: 15,          // so weit um das Grundstück zählt Hereinragendes (RAND_M in hoehen.js)
  randM: 1,               // Rand um alles Gezeichnete
  nordOben: true,         // geografisch Nord oben (Drehung um die Abweichung zu Gitter-Nord)
  heckeBreiteM: 0.8,      // Hecke ohne Angabe „breite“
  zaunBreiteM: 0.15,      // so breit wird ein Zaun gezeichnet
  ersatzTypen: {          // nur bis typen.js (Schritt 2) den Typ kennt – Stand Schritt 2
    nachbarbaum: { name: "Nachbarbaum", art: "kreis", rang: 4.5 },
  },
  // --- Antippen (wie im Editor) -------------------------------------------
  linieTrefferPx: 10,     // LINIEN_TREFFER_PX
  linieGenauPx: 4,        // LINIE_GENAU_PX
  zugAbPx: { touch: 8, pen: 5, mouse: 3 }, // darunter ist es ein Tipp
  // --- Beschriftung --------------------------------------------------------
  durchmesser: "Ø",       // „⌀“ fehlt in Caveat und Geist (geprüft); Editor: Frage F3
  schrift: {             // [Größe in px, Gewicht] – der Kopf (HTML) steht in planansicht.css
    skizze: { familie: '"Caveat Variable", cursive', etikett: [19, 500], klein: [15.5, 500], zahl: [16, 500] },
    sauber: { familie: '"Geist Variable", system-ui, sans-serif', etikett: [12.5, 500], klein: [11, 400], zahl: [11, 500] },
  },
  schriftWartenMs: 2000,  // länger wird auf die Schrift nicht gewartet
  legendeFolge: ["haus", "garage", "carport", "ueberdachung", "gartenhaus", "gewaechshaus",
    "stellplatz", "terrasse", "weg", "pool", "beet", "rasen", "baum", "nachbarbaum", "hecke", "zaun"],
  // --- Blatt ---------------------------------------------------------------
  papier: { skizze: "#f5efe0", sauber: "#fbfaf7" }, // wie im Prototyp
  offenSauber: "#e3e6ea", // „noch offen“ in Sauber = --bilanz-offen der Flächenbilanz
  auswahlFarbe: "#16a34a",// Akzentfarbe der App (Bedienung, keine Datenfarbe)
  etikettRandPx: 26,      // Platz um das Grundstück für die Seitenlängen
  kulissePx: 240,         // so weit über den Bildrand hinaus wird gezeichnet – das SVG ist
                          // in jede Richtung so viel größer (seit D7 240 statt 120 px: ein
                          // üblicher Zug kommt ohne Neuzeichnen aus; außerhalb des
                          // Grundstücks ist die Kulisse fast nur Papier)
  kulisseDichtPx: 120,    // schmale Kulisse in großen, dicht belegten Gärten („dicht“, und wenn
                          // die breite mit über 100 Objekten im Bild über 20 dazubrächte –
                          // kulisseFuer in planblatt.js; sonst SVG bis 1,86 MB)
  nachzeichnenImZugMs: 120, // beim Ziehen höchstens so oft neu zeichnen – und erst, wenn drei
                          // Viertel der Kulisse aufgebraucht sind (Etiketten wandern nur mit)
  vereinfachtUnterPxJeM: 3, // darunter keine Streupunkte, Blüten, Halme, Splitt-Körner
  koernung: "kachel",     // "kachel" (seit D7: keine SVG-Filter, kein Mischmodus, Körnung als
                          // Rasterkachel) | "filter" (Prototyp) | "leicht" (nur Papier) | "aus"
  // --- Bedienung -----------------------------------------------------------
  stilBeimStart: "skizze",
  einpassenHoechstensPxJeM: 60,  // ein winziges Grundstück nicht riesig zeigen
  zoomFaktor: 6,                 // hineinzoomen bis max(6 × eingepasst, …
  zoomBisPxJeM: 80,              //                      … 80 px/m)
  gesteSpielraum: [0.85, 1.15],  // in der Geste etwas über die Grenzen, dann federt es zurück
  tastenZoom: 1.5,               // + und − am Rechner
  mausradZoom: 1.2,              // je Rastung, der Punkt unter der Maus bleibt stehen
  lageBreit: "(min-width: 900px) and (min-height: 560px)", // Legende von Anfang an offen
  lageQuer: "(orientation: landscape)", // breiter als hoch – gilt nur, wenn nicht „breit“;
                                 // so auch das kleinste Handy quer (568 × 320). NICHT die
                                 // Regel der Flächenbilanz (min-width: 600px): Dort bliebe es
                                 // hochkant, das Grundstück schrumpfte auf 52 × 90 px
  zoomHinweisMs: 2400,           // „Mit zwei Fingern vergrößern“, einmal je Sitzung, nur mit Finger;
                                 // weg beim ersten Berühren des Plans und sobald eine Karte aufgeht
  ladeHinweisAbMs: 300,          // „Plan wird geladen …“ / „Plan wird gezeichnet …“
  knopfMindestPx: 44,            // Umschalter mindestens 38
});
```

---

## 5 Abläufe, Zustände, Texte

### 5.1 Abläufe

1. **Aus „Meine Gärten“:** Tipp auf „Plan ansehen“ → `ladeGarten(id)` →
   `zeigePlanFuer(garten, "liste")` → Baustein laden → `oeffnePlan`. Fehler
   erscheinen als Hinweis unter der Suchleiste (`showHint`). „Weiter planen“
   im leeren Garten öffnet den Editor (`oeffneGarten`).
2. **Aus dem Editor (in Ruhe):** Tipp → Name übernehmen → Blatt über dem
   Editor. Solange es offen ist, wirken die Editor-Tasten nicht; nach dem
   Schließen ist der Editor unverändert.
3. **Antippen:** Tipp (kein Zug) → `objektBei` → Steckbrief und grüne,
   gestrichelte Markierung; ein Objekt, das unter der Karte des Steckbriefs
   läge, rückt daneben (in jeder Handy-Lage). Am Handy geht dabei eine offene
   Legende zu. Tipp daneben schließt den Steckbrief.
4. **Zoomen und Verschieben:** zwei Finger zoomen, ein Finger verschiebt; am
   Rechner Mausrad, Ziehen, + und −. Geste → CSS-Vorschau (beim Ziehen mit
   einem Finger schon in der Geste nachgezeichnet, 4.6) → am Ende begrenzen
   (nie kleiner als eingepasst, höchstens `max(6 × eingepasst, 80 px/m)`, die
   Bildmitte bleibt über dem Grundstück) → neu zeichnen (Etiketten neu, weitere
   erscheinen). Nach dem ersten eigenen Zoomen steht „Einpassen“ da.
5. **Stil umschalten:** neu zeichnen (andere Schrift, andere Etiketten),
   Legende und Steckbrief-Symbol neu.
6. **Drehen oder Fenstergröße:** neu einpassen – außer man hat selbst
   gezoomt oder verschoben (wie im Editor).
7. **Schließen:** „Zurück“, Zurück-Geste oder Esc → Blatt zu, Steckbrief und
   Legende mit; der Fokus geht zurück auf den Knopf, der es geöffnet hat.

### 5.2 Zustände

- `zu` → `lädt` (Baustein, Schrift; Hinweis ab 300 ms) → `offen, eingepasst`
  ⇄ `offen, selbst gezoomt` (mit „Einpassen“).
- Darüber: `Steckbrief offen` oder `Legende offen` – **am Handy (hochkant und
  quer) nie beide zugleich**: Geht die eine auf, geht die andere zu. Nur breit
  ist die Legende eine Spalte und darf neben dem Steckbrief stehen.
- Der Zoom-Hinweis verschwindet beim ersten Berühren des Plans und sobald eine
  Karte aufgeht; er steht nie über einer Karte.
- `Geste läuft`: CSS-Vorschau; beim Ziehen (gleicher Maßstab) zusätzlich
  Nachzeichnen ohne neue Etiketten (4.6).
- Esc der Reihe nach: Steckbrief zu → (hochkant und quer) Legende zu → Blatt zu
  (im `keydown` des Dialogs, 4.6).

### 5.3 Aufbau und Lagen (wie Entwurf bedienung, mit den Änderungen nach der Prüfung)

Welche Lage gilt: **breit**, wenn `lageBreit`; sonst **quer**, wenn breiter als
hoch (`lageQuer`); sonst **hochkant** – geprüft an sieben Fenstergrößen von
320 × 568 bis 1280 × 800 (1.3).

- **Hochkant (Handy):** Kopf oben (links „‹ Zurück“, daneben Name und
  Unterzeile); Fuß im Daumenbereich (links Umschalter „Skizze | Sauber“,
  rechts „Legende“); darüber links Nordpfeil und Maßstab, rechts „Einpassen“.
  Steckbrief und Legende als Karte unten **direkt über dem Fuß** (Legende
  zweispaltig): Umschalter und Legende-Knopf bleiben antippbar, Maßstab und
  „Einpassen“ dürfen verdeckt sein.
- **Quer (Handy und niedrige Fenster, `lageQuer`):** links eine Spalte mit dem
  Kopf (darunter ggf. die Hinweis-Karte) und dem Umschalter; rechts
  Legende-Knopf, Maßstab und „Einpassen“; der Plan nutzt die ganze Höhe.
  Legende als Spalte rechts (rollt). Der Steckbrief steht unten zwischen der
  linken Spalte und den Knöpfen rechts – so breit, wie dort Platz ist (lange
  Zeilen brechen um), nie über dem Umschalter oder dem Legende-Knopf.
- **Breit (Rechner, Tablet, `lageBreit`):** Kopf und Umschalter oben, Legende
  von Anfang an als Spalte rechts, Steckbrief links unten, + und − unten
  rechts.
- **Für alle Lagen:** Keine Karte verdeckt „‹ Zurück“, den Umschalter oder den
  Legende-Knopf (heute in allen Handy-Lagen verdeckt, 1.3); das gewählte
  Objekt rückt neben die Karte.
- **Einpassen:** `plan.rahmen` in den freien Bereich zwischen den
  Bedienelementen, mit `etikettRandPx` Rand, höchstens 60 px/m.
- **Hinweis-Karte** (offene Vorschläge) **in jeder Lage in einer eigenen Zeile
  unter Name und Unterzeile**, höchstens 520 px breit, nie daneben. Daneben
  kürzte sie am Rechner Name und Unterzeile (Titel 133 statt 665 px breit,
  1.3) – nach Schritt 2 ist das bei den meisten Gärten der Fall. Sie zählt zum
  belegten Bereich, das Grundstück bleibt frei.
- **Leerer Garten:** Grundstück, „noch offen“ und mittig die Karte „Noch
  nichts eingezeichnet.“ mit „Weiter planen“.

### 5.4 Zeichnen: Symbole, Etiketten, Stapelfolge

- **Inhalt:** Grundstück (kräftige Grenze, innere Flurstücksgrenzen fein
  gestrichelt, Seitenlängen außen), Gebäude nach Art (Haus, Garage, Carport
  mit Kreuz und Pfosten, Überdachung gestrichelt mit Schraffur ohne Kreuz,
  Gartenhaus mit Walmdach, Gewächshaus), Stellplatz (Pflaster),
  Terrasse (Platten), Weg (Splitt), Pool, Beet, Rasen und Rest-Rasen, eigene
  Bäume und Nachbarbäume, Hecke (mit ihrer Breite, sonst 0,8 m) und Zaun, der
  noch offene Rest (leise graue Schraffur; in Sauber Füllung wie
  `--bilanz-offen`). Unbekannte Typen: schlichtes graues Symbol ihrer Art.
- **Stapelfolge:** Rang aus `typen.js` (Rasen 0 … Linien 6, Nachbarbaum 4,5);
  bei gleichem Rang das kleinere oben; das Grundstück liegt obenauf.
- **Etiketten-Text:**
  - Fläche: „Name · 28 m²“, ohne Namen „Typ · 28 m²“ (das Blatt hat kein
    Luftbild daneben); Rest-Rasen „Rasen · 412 m²“.
  - Baum: „Name · Ø 6 m“, ohne Namen „Ø 6 m“; Nachbarbaum ohne Namen
    „Nachbarbaum · Ø 7 m“.
  - Linie: „Name · 32,1 m“ bzw. „Zaun · 32,1 m“.
  - Rest: „noch offen · 141 m²“ (Zahl aus der Flächenbilanz).
  - Namen gekürzt auf 20 ganze Zeichen (`kurzName`); Zahlen wie im Editor
    (Fläche gerundet, Längen mit höchstens einer Nachkommastelle).
- **Etiketten-Platz:** der Reihe nach (Gebäude und Benanntes zuerst, Kleines
  vor Großem, Rest-Rasen und „noch offen“ zuletzt) der erste freie Platz:
  1. in der Fläche oder Krone (längliche Flächen auch längs gedreht), erst
     große, dann kleine Schrift;
  2. dicht daneben – nur über Rasen, „noch offen“ oder Papier (Flächen ab
     4 m², benannte Bäume, Nachbarbäume, Linien neben der Linie);
  3. weiter weg mit dünner Führungslinie – nur Gebäude und Benanntes.
  Passt nichts, bleibt es weg; der Steckbrief nennt die Angaben. Etiketten
  überdecken sich nie und bleiben im `etikettRahmen`. Unbenannte Bäume nur
  innen.

### 5.5 Texte (wörtlich)

| Stelle | Text |
|---|---|
| Knopf Liste und Editor | „Plan ansehen“ |
| Laden dauert | „Plan wird geladen …“ |
| Zeichnen dauert (großer Garten) | „Plan wird gezeichnet …“ |
| Baustein nicht ladbar (nach Update, ohne Netz) | „Der Plan lässt sich gerade nicht öffnen – bitte die Seite neu laden.“ |
| kein Umriss | „Für diesen Garten fehlt noch der Umriss des Grundstücks – einmal „Weiter planen“, dann geht es.“ |
| Zeichnen gescheitert | „Der Plan lässt sich gerade nicht zeichnen.“ |
| Kopf, Titel | Gartenname (Skizze in Handschrift, Sauber in Geist; zu lang → „…“) |
| Kopf, Unterzeile | „Bestandsplan · 836 m² · 17 % noch offen“; unter 360 px Breite ohne „Bestandsplan · “; ohne Objekte „· noch leer“; bei 0 % ohne Prozent-Teil |
| Zurück | „‹ Zurück“ (Name für Vorlese-Programme: „Zurück“) |
| Umschalter | „Skizze“ · „Sauber“ (gedrückt: `aria-pressed`) |
| Legende | Knopf „Legende“; Überschrift „Legende“; Einträge mit Symbol und Typname, dazu „noch offen“ und „Grundstück (amtlich)“; Fuß „Grundstück 836 m² (amtlich 838 m²) · geändert am 20.12.2026“, dazu ggf. „1 Objekt ließ sich nicht zeichnen.“ / „2 Objekte ließen sich nicht zeichnen.“ und „1 Objekt liegt weit außerhalb des Grundstücks und ist nicht gezeichnet.“ / „3 Objekte liegen weit außerhalb des Grundstücks und sind nicht gezeichnet.“ |
| Einpassen | „Einpassen“ |
| Zoom-Hinweis | „Mit zwei Fingern vergrößern“ |
| Offene Vorschläge | „1 Vorschlag noch nicht geprüft – nicht im Plan.“ / „4 Vorschläge noch nicht geprüft – nicht im Plan.“ (+ „Prüfen“, wenn möglich) |
| Leerer Garten | „Noch nichts eingezeichnet.“ + „Weiter planen“ |
| Maßstab, Nordpfeil | „0“ … „10 m“; „N“ |
| Plan für Vorlese-Programme | „Bestandsplan Mozartstraße 3: 23 Objekte, 836 m²“ |
| Steckbrief, Titel und Typ | Name, sonst Typname; mit Namen darunter der Typname |
| Steckbrief, Maße | „Fläche“ 28 m² · „Krone“ Ø 6 m · „Länge“ 32,1 m · „Höhe“ 12 m (aus dem Höhenmodell: „etwa 12 m“; Gartenhaus: „Höhe (Dach)“) · „Breite“ 0,9 m (Hecke) |
| Steckbrief, Herkunft | „selbst eingezeichnet“ · „aus dem Kataster (Stand 15.10.2024)“ · „aus dem Höhenmodell (Stand 29.06.2024)“ bzw. „… (Stand 29.06.2024, grobe Höhen)“ · „aus dem Luftbild (Stand 27.02.2026)“ (Schritt 4); ohne Stand nur „aus dem Kataster“ usw. |
| Steckbrief, Kataster | „Im Kataster“: amtliche Bezeichnung, z. B. „Gebäude zum Parken“ |
| Steckbrief, Sätze | Nachbarbaum: „Der Stamm steht beim Nachbarn, die Krone ragt herein.“ · Rest-Rasen: „Füllt den freien Rest des Grundstücks und passt sich selbst an.“ · Noch offen: „Hier ist noch nichts eingezeichnet.“ |
| Pakete fehlen (nur Tests und Testseite, Fund 8) | „rough.js und die Handschrift Caveat fehlen – nach „npm ci“ sind sie wieder weg, solange sie nicht in package.json stehen. Bitte im Projektordner ausführen: npm install --no-save roughjs@4.6.6 @fontsource-variable/caveat@5.3.1“ |

---

## 6 Tests (mit Sollwerten)

Alle Gärten erfunden (`tests/daten/plan-beispiele.mjs`): Beispielgarten (mit
einem Beet, dessen Name Emoji trägt: Flagge, Familie, Daumen mit Hautfarbe –
etwa „🇩🇪 👨‍👩‍👧 👍🏽 Beet“), leer, nur Gebäude, groß (95 × 95 m, 301 Objekte,
Rest-Rasen mit Löchern), **riesig (200 × 200 m = 4 ha, 1000 Objekte,
Rest-Rasen; wie in `werkzeuge/p7-riesig.mjs`)**, schmal (6 × 34 m), mit 4
offenen Vorschlägen, gedrehtes L-Haus, über Kreuz gezeichnete Fläche, alter
Plan ohne Umriss, Objekt 5 km weit weg, je ein Grundstück bei Aachen und
Höxter (nur Koordinaten, keine Adressen) und die 30 erzeugten Gärten aus
`bauplan/werkzeuge/offen-vergleich.mjs`. Jede Testdatei prüft zuerst mit
`tests/plan-pakete.mjs`, ob rough.js und Caveat da sind (5.5).

### 6.1 `tests/plandaten.test.mjs` (Node)

| Nr | Prüfung | Sollwert |
|---|---|---|
| P1 | Zahlen wie die Flächenbilanz | in allen 35 Gärten `offenQm`, `offenProzent`, `flaeche` = `berechneBilanz` (heute ohne diese Regel: 6 von 35 daneben) |
| P2 | Garten unverändert | JSON vorher = nachher |
| P3 | Rest-Rasen mit Löchern | Form mit Löchern, `flaeche` = `objektFlaeche` |
| P4 | über Kreuz gezeichnet | in Schleifen zerlegt, `flaeche` = `objektFlaeche` > 0 |
| P5 | Gärten von früher | genau ein Rest-Rasen, gespeichert wird nichts |
| P6 | kein Umriss | `{ fehler: "kein-umriss" }` |
| P7 | Vorschläge | `vorschlaegeOffen` = 4, kein Vorschlag unter `objekte` |
| P8 | weit weg | Objekt 5 km weg: nicht im Rahmen, `ausserhalb` = 1; Rahmen ≤ Grundstück + 15 m + 1 m je Seite; `fussVon` nennt „1 Objekt liegt weit außerhalb des Grundstücks und ist nicht gezeichnet.“ (mit 3 solchen Objekten die Mehrzahl) |
| P9 | Nachbarbaum | Name „Nachbarbaum“, Rang 4,5 (ab E3 aus `typen.js`), liegt unter eigenen Bäumen |
| P10 | Norden | Punkt 100 m geografisch nördlich der Mitte: \|Δx\| ≤ 0,01 m; Drehwinkel Aachen 2,26° ± 0,02°, Höxter −0,30° ± 0,02°; Seitenlängen ± 1 mm, Flächen ± 0,01 m² gegenüber ungedreht |
| P11 | Antippen (Editor-Regel) bei 8 und 40 px/m | Baum auf Rasen → Baum; Tipp 3 px neben dem Zaun auf einem Beet → Zaun; 6 px → Beet; 8 px neben dem Zaun auf Rasen → Zaun; 12 px → Rasen; auf dem offenen Rest → `{ offen: true }`; außerhalb → `null` |
| P12 | Etikett-Text | „Terrasse · 28 m²“, „Kräuterbeet · 12 m²“, „Ø 6 m“, „Apfelbaum · Ø 6 m“, „Nachbarbaum · Ø 7 m“, „Zaun · 32,1 m“, „Rasen · 412 m²“; das Durchmesser-Zeichen ist überall `STANDARD.durchmesser` (heute „Ø“, nach F3 vielleicht „⌀“), nie beide gemischt |
| P13 | Beschriftung wie im Editor | Name mit 25 Zeichen → 19 + „…“; Flagge, Familie, Daumen mit Hautfarbe je ein Zeichen; `fMeter(6.44)` = „6,4 m“, `fQm(1234.4)` = „1.234 m²“ |
| P14 | Steckbrief | Haus aus dem Kataster: Fläche, „aus dem Kataster (Stand 15.10.2024)“, „Im Kataster: Gebäude zum Parken“; Baum aus dem Höhenmodell: „Höhe etwa 12 m“; Hecke: Länge und Breite; Nachbarbaum, Rest-Rasen, noch offen: ihre Sätze |
| P15 | Legende | nur vorkommende Typen in `legendeFolge`, dann „noch offen“ (wenn > 0) und „Grundstück (amtlich)“; Fuß mit „geändert am …“ und den Sätzen zu `fehlerhaft` und `ausserhalb` (Einzahl und Mehrzahl, 5.5) |
| P16 | Kopf und Fuß | „Bestandsplan · 836 m² · 17 % noch offen“; schmal ohne „Bestandsplan · “; leer „· noch leer“; amtlich nur, wenn abweichend; Fuß „… · geändert am 20.12.2026“ – das Wort „Stand“ nur für das Datum der Daten (Steckbrief) |
| P17 | Rechenzeit | großer Garten ≤ 200 ms (gemessen 27–63 ms); riesig ≤ 300 ms (gemessen 16 ms) |
| P18 | STANDARD | eingefroren; alle Werte aus 4.8 vorhanden |

### 6.2 `tests/planblatt.test.mjs` (Node)

| Nr | Prüfung | Sollwert |
|---|---|---|
| Z1 | gültiges SVG | beide Stile wohlgeformt; keine Kennung doppelt (Fehler, den der Entwurf schon einmal hatte), auch nicht mit zwei `idPraefix` auf einer Seite |
| Z2 | Ausschnitt | jedes Objekt im Bild (+240 px Kulisse) hat eine Gruppe `data-id`; Objekte weiter weg fehlen; das SVG ist in jede Richtung um die Kulisse größer als die Planfläche (`viewBox` beginnt bei −240 −240), das Papier deckt es ganz (mit „filter“ auch Körnung und beide Filterbereiche); Kulisse 240 px, schmal (120 px) beim riesigen Garten 3-fach gezoomt („dicht“) und beim großen Garten 4-fach gezoomt (die breite brächte viele Objekte dazu), eingepasst breit; übliche Gärten (auch der mittlere mit 60 Objekten) 1- bis 10-fach immer 240 px |
| Z3 | ruhiges Bild | zweimal gezeichnet → gleicher Text; ein Objekt verschoben → alle anderen Gruppen gleich; gleiche Ansicht verschoben (gleicher Maßstab) → jede Objekt-Gruppe gleich; mit `etikettenBehalten` dieselben Etiketten, nur um den Versatz verschoben |
| Z4 | Etiketten | keine Überdeckung (2 px Abstand), alle im `etikettRahmen`; Text = `etikettText` |
| Z5 | Etiketten-Menge | Ansicht 1000 × 700 px: Beispielgarten 12 von 12; iPhone SE eingepasst: Skizze ≥ 6, Sauber ≥ 9; 3-fach gezoomt um den Teich: „Gartenteich“ gesetzt |
| Z6 | Zeichen | jedes Zeichen aller Etiketten steht in `schriftmasse.js` oder ist ein Emoji (wird geschätzt: 1,2 Schriftgrößen); als Durchmesser nur `STANDARD.durchmesser`; auch der Beispielgarten mit Emoji-Namen besteht |
| Z7 | Nachbarbaum | heller als der Baum, gestrichelter Umriss (`stroke-dasharray`), unter eigenen Bäumen |
| Z8 | noch offen | Schraffur (Skizze) bzw. Füllung `#e3e6ea` (Sauber); Etikett mit `plan.offenQm` |
| Z9 | Legende, Nordpfeil, Maßstab | `legendenSymbol` für jeden Typ, „noch offen“ und „Grundstück“ gültig; Maßstab 1/2/5/10/20/50 m, Balken ≤ `maxPx` |
| Z10 | Formen aus dem Kataster | gedrehtes L-Haus, Rest-Rasen mit Löchern, über Kreuz: gezeichnet ohne Fehler, Walmdach nur bei (fast) Rechtecken |
| Z11 | Rechenzeit (Node, 1000 × 700) | Beispielgarten Skizze ≤ 100 ms (gemessen 26 ms als ganzes Blatt); großer Garten Skizze ≤ 600 ms (232–290 ms); riesig, eingepasst wie am iPhone (390 px breit): Skizze ≤ 800 ms, Sauber ≤ 600 ms, SVG ≤ 1,5 MB (ganzes Blatt heute ohne Vereinfachung 411 / 267 ms, 1,24 MB); riesig und groß (300 Objekte) am iPhone 13, 1- bis 8-fach gezoomt (groß in der Skizze auch um zwei Punkte am Rand): SVG ≤ 1,5 MB (groß gemessen höchstens 1.319 KB, mit breiter Kulisse überall waren es 1.738 KB) |
| Z12 | Datenfarben (Fund 11) | je zwei Typen und „noch offen“: ΔE00 ≥ 10 – im Grundton und so, wie die Fläche in „Sauber“ auf dem Papier erscheint, jeweils bei normalem Sehen und nachgestellter Protanopie, Deuteranopie, Tritanopie (Machado 2009, Rechnung wie `werkzeuge/p11-farben.mjs`) – **oder** verschiedene `kennung`. Heute scheitert nur Carport/Überdachung; mit dem eigenen Symbol der Überdachung (4.5) keines |
| Z13 | vereinfacht (Fund 7) | riesig eingepasst (unter 3 px/m): keine Streupunkte, Blüten, Halme und Splitt-Körner im SVG; Beispielgarten bei 14 px/m: alles da; die Vorprüfung der Etiketten-Plätze ändert nichts daran, welche Etiketten gesetzt werden (Vergleich mit und ohne, alle Beispielgärten) |

### 6.3 `tests/planansicht.test.cjs` (Browser: iPhone SE, iPhone 13, beide quer, 568 × 320, 800 × 500, Desktop 1280 × 800)

**Teil A – Testseite `tests/planansicht-seite.html`** (läuft schon in D6, nur
mit erfundenen Gärten):

| Nr | Prüfung | Sollwert |
|---|---|---|
| A1 | Öffnen | Blatt sichtbar und eingepasst; Grundstück frei von Bedienelementen – alle 7 Fenstergrößen, 6 Gärten; Lage wie 5.3 (568 × 320 und 800 × 500 sind quer); das eingepasste Grundstück ist mit seiner längeren Seite **mindestens 45 % so lang wie die kürzere Fensterseite** (Attrappe mit der neuen Regel: kleinster Wert 50 %, großer Garten bei 568 × 320; mit der alten Regel 13 %, 1.3) |
| A2 | Kopf | Name und Unterzeile nicht gekürzt (`scrollWidth` ≤ `clientWidth`) – alle 6 Gärten in allen 7 Fenstergrößen, auch mit 4 offenen Vorschlägen; die Hinweis-Karte steht unter dem Titel; „…“ nur bei einem Namen, der länger ist als der ganze Kopf; Text wie 5.5 |
| A3 | Steckbriefe | Haus (Kataster), Nachbarbaum, Hecke, offener Rest wie P14; Tipp daneben schließt |
| A4 | Zoom mit zwei Fingern | 50 → 160 px Abstand: Maßstab × 3,2 ± 0,2; vorher fehlendes Etikett erscheint; Grenze `max(6 × eingepasst, 80 px/m)`; unter eingepasst federt zurück; Bildmitte bleibt über dem Grundstück; „Einpassen“ erscheint und wirkt |
| A4b | Ziehen nach dem Zoomen (Fund 1) | 3,2-fach gezoomt, ein Finger zieht 300 px – einmal mit 300, einmal mit 1000 px/s: in keinem Bild ein Streifen ohne Plan (das Plan-SVG deckt die Planfläche ganz; Probe 0 px, bisher bis 291 px); längste Pause zwischen zwei Bildern ≤ 60 ms (ungebremst; Probe 33–50 ms); nach dem Loslassen Etiketten neu gesetzt. Zwei Finger schieben (Teil 12c/12d): schon in der Geste nachgezeichnet nur, wenn der Zug weiter reicht als die Kulisse (seit D7) |
| A5 | Rechner | Mausrad: Punkt unter der Maus bleibt (Versatz ≤ 0,05 m); + und −; Ziehen verschiebt |
| A6 | Legende | nur Vorkommendes; kein Name abgeschnitten; am Handy (hochkant und quer) nie zugleich mit dem Steckbrief; der Zoom-Hinweis liegt nie über einer Karte und ist nach dem ersten Berühren weg; breit von Anfang an offen; quer rollbar |
| A7 | Schließen | Esc der Reihe nach: Steckbrief, Legende, Blatt – auch quer mit offenem Steckbrief und offener Legende (dreimal Esc); `history.back()` schließt das Blatt; nach jedem Schließweg (Knopf, Esc, `history.back()`, `close()` von außen) liegt kein `gruenrissPlan`-Eintrag mehr oben, und `history.length` wächst über mehrere Öffnen/Schließen nicht (Testseite 1.3: bleibt 3); Wiederöffnen gleich nach dem Schließen lässt das Blatt offen. Den Seitenzoom kann Chromium nicht nachstellen (1.3) – den prüft D7 |
| A8 | Drehen | neu eingepasst, nichts verdeckt; selbst gezoomt → bleibt |
| A9 | Knöpfe | ≥ 44 px (Umschalter ≥ 38 px); jeder hat einen Namen; mit offenem Steckbrief bzw. offener Legende bleiben „‹ Zurück“, Umschalter und Legende-Knopf antippbar (`elementFromPoint` in ihrer Mitte) – alle 7 Fenstergrößen |
| A10 | dunkles System | Blatt bleibt hell |
| A11 | sauber bleiben | keine Seitenfehler, keine fremden Anfragen, localStorage vorher = nachher |
| A12 | Zeiten (Chromium, ungebremst) | Öffnen bis Blatt (Beispielgarten, Desktop) ≤ 500 ms (Probe: 210 ms); neu zeichnen nach einer Geste (SE, Skizze) ≤ 250 ms (gemessen 46–74 ms); großer Garten Skizze bis zum Bild ≤ 1.500 ms; riesig Skizze bis zum Bild ≤ 2.000 ms (gemessen: Rechnen 411 ms in Node, Darstellen 50 ms in Chromium) |
| A13 | Zoom-Hinweis | einmal je Sitzung mit Finger, nie am Rechner |
| A14 | Schrift | Etiketten in „Caveat Variable“ bzw. „Geist Variable“ (`document.fonts.check`) |
| A15 | Farbsehschwäche (Fund 11) | Bildschirmfotos von Legende und Beispielgarten je Stil mit nachgestellter Protanopie, Deuteranopie und Tritanopie (Chromium `Emulation.setEmulatedVisionDeficiency`) – für die Durchsicht mit der Nutzerin in D7; automatisch geprüft wird Z12 |
| A16 | Etiketten mit Emoji (Fund 13) | Beispielgarten mit dem Emoji-Namen in beiden Stilen: Die gesetzten Etiketten überdecken sich auch nach `getBBox()` des Browsers nicht und bleiben im `etikettRahmen` |
| A17 | Filter und Körnung (D7) | im geöffneten Blatt kein SVG-Filter und kein Mischmodus (Plan, Legende, Steckbrief-Symbol, Nordpfeil und Maßstab); die Körnung als feste Ebene über der ganzen Planfläche (zwei Rasterbilder, fängt keine Finger), unbewegt beim Zoomen und Ziehen, in „Sauber“ keine |
| A18 | Zoomen und Ziehen (D7 und Prüfung danach) | iPhone 13, Pixeldichte 3, 3,2-fach gezoomt: Zwei-Finger-Zoom je Bild nur der CSS-Transform (kein Layout, kein Neuzeichnen, höchstens eine Stilberechnung je Bewegung); ein Zug von 150 px mit 500 und mit 1000 px/s ohne Neuzeichnen, ohne Layout, ohne Streifen, danach Etiketten neu; schnelle Wischer (40, 80 und 150 px mit 1500 und 2500 px/s, alle 8 ms ein Ereignis) ohne Neuzeichnen; ein langer Zug (300 px mit 1000 px/s) zeichnet genau einmal nach, ohne Streifen |
| A19 | Antippen (D7) | iPhone SE, Haus (liegt unter der Karte): Als der Steckbrief erscheint, ist noch nicht neu gezeichnet (der Plan nur per CSS gerückt), gleich danach schon; der Plan steht neben der Karte; nach „×“ wieder eingepasst; zwei Tipps gleich hintereinander holen das ausstehende Neuzeichnen nach |

**Teil B – in der App** (ab E8):

| Nr | Prüfung | Sollwert |
|---|---|---|
| B1 | Liste | „Plan ansehen“ an zweiter Stelle; jede Aktion einzeilig (≤ 34 px hoch) auf SE, iPhone 13 und Desktop |
| B2 | Editor-Knopf | nur in Ruhe mit Objekten, hinter „Schließen“; nicht beim Zeichnen, Bearbeiten, im leeren Garten, nicht während der Prüf-Karte |
| B3 | Leiste | siehe 6.4 (Sollwert Leistenhöhe) |
| B4 | eben getippter Name | steht auf dem Blatt – auch, wenn das Speichern scheitert (voller Speicher) |
| B5 | Editor gesperrt | Strg+Z, Entf, Rücktaste bei offenem Blatt ändern nichts; Esc schließt nur das Blatt |
| B6 | Baustein nicht ladbar | Meldung „… bitte die Seite neu laden.“, kein halbes Blatt |
| B7 | alter Plan ohne Umriss | Meldung wie 5.5 |
| B8 | Dateien | beim ersten Öffnen nur eigene Dateien (Baustein JS + CSS, Caveat Latein); nichts von googleapis oder jsdelivr |
| B9 | Zurück-Geste aus dem Editor | Blatt zu, Editor unverändert da; kein `gruenrissPlan`-Eintrag bleibt zurück |
| B10 | Lizenzen (Fund 9) | `public/lizenzen.txt` ist da und gleich der Ausgabe von `werkzeuge/lizenzen-erzeugen.mjs` für den aktuellen Bau; sie nennt mindestens rough.js und seine vier Bausteine, Caveat, Geist, MapLibre (mit dessen eigenen Hinweisen), proj4, mgrs, wkt-parser, polygon-clipping, splaytree, robust-predicates und three.js |

### 6.4 Vorhandene Tests, die sich ändern

- `zeichnen`: Q2 bleibt grün (Knopf hinter „Schließen“). Neue Prüfung:
  „Leiste in Ruhe mit ‚Plan ansehen‘ zählt beim Einpassen“. **Sollwert
  Leistenhöhe:** Mit „Plan ansehen“ ist die Ruhe-Leiste auf iPhone SE,
  iPhone 13, SE quer und Desktop nicht höher als ohne ihn (gemessen nach dem
  Einbau von Schritt 2, mit dessen echten Knöpfen; heute 170 / 153 / 153 /
  179 px). Wird sie höher, heißt der Knopf in der Leiste nur „Plan“ und es
  wird neu gemessen. Reicht auch das nicht, gilt die gemessene Höhe (dank des
  Ruhe-Zustands in `zustaende` stimmt das Einpassen trotzdem), und es steht im
  Bericht.
- `gaerten`: neue Prüfung „jede Aktion der Liste einzeilig“ (Teil 8).
- `vorschlaege.test.mjs` (Prüfung der Funktionen von `messen.js`, heute Z. 114,
  nach Schritt 2 Z. 117): `nachUtm` gehört dazu.
- `browser.cjs`: `planansicht` in der Liste.

### 6.5 Abnahme vor dem Veröffentlichen

- `npm test` grün (mit den zwei neuen Tests), `npm run build` ohne Fehler;
  Startpaket ≤ +2 KB gzip, nachgeladen ≤ 45 KB gzip ohne Schrift.
- `node werkzeuge/lizenzen-erzeugen.mjs` nach dem letzten Bau: `public/lizenzen.txt`
  bleibt unverändert (B10).
- `npm run test:browser` grün. Die vier Tests mit echtem Kataster (`ablauf`,
  `feinheiten`, `gaerten`, `rasen-bilanz`) laufen aus der Cloud nur mit dem
  Kataster-Nachbau (läuft als eigene Aufgabe); sonst ausdrücklich als „nicht
  gelaufen“ melden.
- Bildschirmfotos (Pixeldichte 2) aus Teil A und B in `tests/ausgabe/`.

---

## 7 Reihenfolge

### 7.1 Jetzt, nur neue Dateien (parallel zu Schritt 2 und 4)

Zweig `claude/wip-schritt3`; nach jeder Stufe sichern (pushen). Keine
vorhandene Datei wird geändert. rough.js und Caveat nur zum Entwickeln mit
`npm install --no-save roughjs@4.6.6 @fontsource-variable/caveat@5.3.1`
(danach prüfen: `git status` zeigt keine Änderung an `package*.json`). Nach
jedem `npm ci` – frische Arbeitskopie, anderer Arbeitsschritt – sind die beiden
wieder weg (gemessen, 1.3). Darum prüfen Tests und Testseite zuerst
(`tests/plan-pakete.mjs`), ob sie da sind, und nennen sonst auf Deutsch genau
diesen Befehl (5.5); er steht auch im Kopf jeder neuen Testdatei.

| Stufe | Inhalt | fertig, wenn |
|---|---|---|
| D1 | `src/beschriftung.js` | P13 grün |
| D2 | `src/plandaten.js` mit `STANDARD`, `tests/plandaten.test.mjs`, `tests/daten/plan-beispiele.mjs` (mit „riesig“ und Emoji-Namen), `tests/plan-pakete.mjs` | P1–P18 grün (`node tests/plandaten.test.mjs`) |
| D3 | `src/schriftmasse.js`, `werkzeuge/schriftmasse-erzeugen.cjs` | Tabelle neu erzeugt aus den Paketen, Z6 vorbereitet |
| D4 | `src/planblatt.js` (aus zeichnen, umgebaut auf Plan-Daten und `ansicht`; mit gemalter Kulisse, `etikettenBehalten`, Vereinfachung unter 3 px/m, `kennung` je Typ und eigenem Symbol der Überdachung), `tests/planblatt.test.mjs` | Z1–Z13 grün |
| D5 | `src/planansicht.js`, `src/planansicht.css`, `tests/planansicht-seite.html` (lädt den Baustein mit `import()`; fehlen rough.js oder Caveat, zeigt sie die deutsche Meldung aus 5.5) | Testseite im Entwicklungsserver bedienbar |
| D6 | `tests/planansicht.test.cjs` Teil A | A1–A16 grün (A15 liefert die Bilder für D7) (`node tests/planansicht.test.cjs <Adresse>` gegen einen eigenen Vite-Server) |
| D7 | Vorschau fürs iPhone: die Testseite als eine Datei (Bausteine, rough.js und Schriften eingebettet, nur erfundene Gärten, keine fremden Server), als Artefakt bereitgestellt. Die Nutzerin prüft: (1) Blatt erscheint in höchstens etwa 2 s; (2) beim Zoomen folgt das Bild flüssig und ist nach dem Loslassen in etwa einer halben Sekunde scharf; (3) Schrift lesbar, Steckbrief kommt sofort; (4) nach dem Schließen ist nichts vergrößert; (5) nach dem Zoomen mit einem Finger ziehen: kein leerer Rand, das Bild folgt flüssig; (6) Zwei-Finger-Zug und Doppeltipp auf Kopf, Fuß, Knöpfen und Karten vergrößern die Seite nicht (das kann nur das Gerät zeigen, 1.3); (7) in „Sauber“ und in der Legende sind alle Typen auseinanderzuhalten (dazu die Bilder aus A15); (8) Garten mit offenen Vorschlägen: Name und Unterzeile ganz zu lesen. Die Datei trägt am Ende die vollen Lizenztexte (MIT für rough.js und seine vier Bausteine, OFL 1.1 mit den Copyright-Zeilen von Caveat und Geist). Zurück-Wischgeste und Verlauf lassen sich in der eingebetteten Vorschau nicht echt prüfen – dafür F4 | Rückmeldung da. Rückmeldung vom 24.12.2026: beim Zoomen und Bewegen „extrem verruckelt“, beim Antippen ein leichter Verzug. Statt des vorgesehenen Rückfalls (`koernung` „leicht“/„aus“, `nachzeichnenImZugMs` größer) behoben mit `koernung` „kachel“ (keine SVG-Filter, kein Mischmodus), Kulisse 240 px mit der Regel „erst nachzeichnen, wenn drei Viertel aufgebraucht sind“ und dem Steckbrief vor dem Neuzeichnen (`entwurf-schritt3/d7-ruckeln.md`) – dann noch einmal prüfen lassen. Bei F4 „ja“: dieselbe Datei als Testseite auf der Live-Adresse, die Nutzerin prüft die Zurück-Wischgeste, danach kommt die Seite wieder weg |
| D8 | Sicherung, kurzer Bericht | alles auf `claude/wip-schritt3` |

### 7.2 Einbau nach der Veröffentlichung von Schritt 2

Nicht gleichzeitig mit dem Einbau von Schritt 4 (beide ändern `editor.js` und
`main.js`).

| Stufe | Inhalt | fertig, wenn |
|---|---|---|
| E0 | Voraussetzung: Schritt 2 ist live, Schritt 4 wird gerade nicht eingebaut. Neuer Zweig vom Live-Zweig; nur die neuen Dateien aus D1–D6 übernehmen (nie `entwurf-schritt3/`) | Zweig steht |
| E1 | `package.json` + Lock (zwei Pakete, genaue Fassung), `npm ci`, `npm test`-Zeile (von Hand mit den Zeilen von Schritt 2 und 4 zusammenführen, 7.3), `werkzeuge/lizenzen-erzeugen.mjs` und damit `public/lizenzen.txt`: volle Texte aller Pakete im Bündel – heute maplibre-gl (BSD-3, mit seiner LICENSE.txt samt den Hinweisen der fertig eingebauten Bausteine), proj4, mgrs, wkt-parser, polygon-clipping, splaytree (MIT), robust-predicates (Unlicense), Geist (OFL 1.1); neu rough.js mit hachure-fill, path-data-parser, points-on-curve und points-on-path (MIT, je eigene Copyright-Zeile) und Caveat (OFL 1.1); dazu three.js (MIT, `public/vendor`) | `npm test` grün; B10 |
| E2 | `messen.js`: `export function nachUtm`; in `vorschlaege.test.mjs` die Prüfung der Funktionen von `messen.js` um `nachUtm` ergänzen (nach dem Text suchen – Schritt 2 verschiebt sie von Z. 114 auf Z. 117); Kopie in `plandaten.js` weg | `npm test` grün |
| E3 | `typen.js` kennt `nachbarbaum` (aus Schritt 2): `ersatzTypen` streichen; P9 prüft Name und Rang aus `typen.js` | P9 grün |
| E4 | `index.html`: leerer `<dialog id="plan">`, Knopf `#ed-plan` hinter `#ed-close` | – |
| E5 | `editor.js`: `btnPlan`, `aktualisiere()`, `platzFuerLeiste()` (`alle` + Ruhe-Zustand), Klick mit `nameUebernehmen()` | `zeichnen` 100 %, Leistenhöhe nach 6.4 gemessen |
| E6 | `main.js`: Option `beimPlanAnsehen`, Aktion in der Liste, `zeigePlanFuer`; `style.css`: `flex-wrap` der Liste | Liste und Editor-Knopf öffnen das Blatt; `zeichnen` und `gaerten` 100 % |
| E7 | `editor.js` benutzt `beschriftung.js` (reine Umstellung, eigener Commit, einzeln zurücknehmbar). Sagt die Nutzerin bei F3 ja, schreibt der Editor damit „Ø“, und die rund 20 Prüfungen in `zeichnen` und `rasen-bilanz`, die „⌀“ erwarten, werden im selben Commit angepasst | `zeichnen` und `rasen-bilanz` 100 % |
| E8 | Tests: Teil B, `browser.cjs`, neue Prüfungen in `zeichnen` und `gaerten` | Teil B grün, Abnahme 6.5 |
| E9 | `CLAUDE.md`: Abschnitt „Schritt 3 ist umgesetzt – Planansicht“, Projektstruktur, Technik (rough.js, Caveat), Tests, Lizenzen; dann nach der vereinbarten Arbeitsweise veröffentlichen | live |

### 7.3 Verhältnis zu Schritt 4

- Schritt 3 jetzt (D) ist frei von Konflikten: nur neue Dateien.
- Empfohlen: Einbau Schritt 3 direkt nach der Veröffentlichung von Schritt 2,
  dann Schritt 4 – der Einbau von Schritt 3 ist klein (~120 Zeilen in
  vorhandenen Dateien) und gut geprüft. Ist Schritt 4 zuerst fertig, geht es
  auch umgekehrt; dann setzt Schritt 3 auf dessen Stand auf.
- Gemeinsame Stellen, die der Zweite nachziehen muss (Vergleich der
  Arbeitskopien ist3 ↔ ist2/ist4, nur gelesen, 1.3):
  - `editor.js`: `aktualisiere()`, `platzFuerLeiste()` (`alle` und `zustaende`
    – jeder neue Knopf muss dort hinein) und der Knopf-Block;
  - `main.js`: die Optionen von `initEditor`; `index.html`: `.toolbar__actions`;
  - `src/style.css` (E6: `flex-wrap` der Liste) – ändert auch Schritt 2;
  - `tests/zeichnen.test.cjs` und `tests/gaerten.test.cjs` (E8) – ändert auch
    Schritt 2;
  - `tests/vorschlaege.test.mjs` (E2) – ändert auch Schritt 2, die Prüfung der
    Funktionen von `messen.js` rückt dabei von Z. 114 auf Z. 117;
  - `tests/browser.cjs` (Liste der Tests) – ändert auch Schritt 2;
  - `package.json` „test“: Schritt 2 hängt `pruefung.test.mjs` und
    `kataster-nachbau.test.mjs` an, Schritt 4 `umriss.test.mjs` und
    `analysebild.test.mjs`, Schritt 3 `plandaten.test.mjs` und
    `planblatt.test.mjs` – **die Zeile von Hand zusammenführen**, keine Fassung
    überschreibt die andere;
  - `CLAUDE.md`.
- Objekte aus Schritt 4 (Rasen und Wege aus dem Luftbild,
  `herkunft.quelle: "luftbild"`) zeigt der Plan ohne Änderung; der Steckbrief
  kennt „aus dem Luftbild“ schon.

---

## 8 Fragen an die Nutzerin

**F1 – Häuser der Nachbarn mit aufs Blatt?** Sie wären blass und nur zur
Orientierung. Dafür müsste die App bei jedem Öffnen das Kataster fragen; ohne
Netz fehlen sie, und am Handy wird der Plan dadurch etwas kleiner.
**Empfehlung: erst ohne.** Wenn du sie vermisst, kommen sie als kleiner
Nachtrag (der Zeichen-Baustein kann sie schon).

**F2 – Den Plan schon jetzt teilen oder drucken können?** **Empfehlung: nein,
später als eigener Schritt** – dann richtig als PDF (A4, Titelfeld, fester
Maßstab). Bis dahin reicht ein Bildschirmfoto.

**F3 – Durchmesser-Zeichen: „Ø“ auch im Editor?** Im Plan steht „Nachbarbaum ·
Ø 7 m“. Das Zeichen „⌀“, das der Editor heute schreibt (so war es auch
abgestimmt), gibt es weder in der Handschrift noch in der Schrift der App – es
käme aus einer anderen Schrift und sähe in der Handschrift fremd aus. Damit
derselbe Baum überall gleich heißt, soll der Editor beim Einbau auch „Ø“
schreiben. **Empfehlung: ja, überall „Ø“** (die beiden Zeichen sehen fast gleich
aus). Wenn du lieber „⌀“ behältst, steht es auch im Plan.

**F4 – Eine Testseite auf der Live-Adresse für die Prüfung in Safari?** Ob die
Zurück-Wischgeste am iPhone das Blatt schließt (und nicht die App verlässt),
lässt sich in der Vorschau (D7) nicht echt prüfen, und die automatischen Tests
können es gar nicht. Dafür würde die Vorschau als eigene Seite mit erfundenen
Gärten auf der Live-Adresse liegen (die App selbst bleibt unverändert) – du
prüfst dann vor dem Einbau. Sonst prüfen wir es erst, wenn alles
veröffentlicht ist. **Empfehlung: ja, Testseite** (sie kommt nach deinem Test
wieder weg).

(Alles andere ist entschieden und in Abschnitt 2 begründet – etwa Skizze als
erste Ansicht, „Plan ansehen“ als zweiter kleiner Knopf in „Meine Gärten“ mit
„Löschen“ in einer zweiten Reihe am Handy, offene Vorschläge nur als Hinweis.
Bis F3 und F4 beantwortet sind, gilt: „Ø“ auf dem Blatt, Editor unverändert;
Safari-Fragen in D7, die Zurück-Wischgeste nach dem Veröffentlichen.)

---

## 9 Risiken

| Risiko | Wie groß | Was dagegen hilft | wo geprüft |
|---|---|---|---|
| Buntstift-Filter am iPhone zu langsam (Safari rechnet Filter oft ohne Grafikkarte; in Chromium verdoppeln bis verdreifachen sie das Malen) | eingetreten (D7: „extrem verruckelt“) | `koernung` „kachel“: keine SVG-Filter und kein Mischmodus mehr, Körnung als Rasterkachel auf fester Ebene (4.5, 4.6); in der Geste nur CSS-Vorschau | D7 am Gerät, A17, A12 |
| Großer und riesiger Garten brauchen lange (riesig, 4 ha mit 1000 Objekten: 411 ms Rechnen + 50 ms Darstellen ungebremst; 4-fach gebremst gut 1,8 s) | mittel | nur den Ausschnitt zeichnen (hilft eingepasst nicht – dann ist alles im Bild); vereinfacht unter 3 px/m und Vorprüfung der Etiketten-Plätze (4.5); Hinweis „Plan wird gezeichnet …“; bei Bedarf später ein Web Worker (`planblatt.js` braucht kein DOM) | A12, Z11, Z13 |
| Ruhe-Leiste wird mit den Knöpfen von Schritt 2 höher (+46 px am iPhone 13 bei zwei Knöpfen) | mittel | Ruhe-Zustand in `platzFuerLeiste`; Sollwert 6.4; Rückfall Knopftext „Plan“ | E5 |
| Schritt 2 noch nicht fertig: Rang/Name des Nachbarbaums, Feld der offenen Vorschläge, Name der Prüf-Karte können sich ändern | mittel | Rückfall in `STANDARD`, beim Einbau abgleichen (E3, E5) | P9, B2 |
| Verlaufseintrag ist neu in der App (Zusammenspiel mit offener Zeichnung, Rückfrage, Neuladen) | mittel | Eintrag ohne Adresse; nur das Blatt nutzt ihn; Esc im `keydown`, jedes `close` räumt den Eintrag ab (in Chromium nachgemessen, 1.3); Rückfall ohne Eintrag | A7, B9; Zurück-Wischgeste in Safari nur am Gerät (F4) |
| Seitenzoom von Safari bleibt nach dem Schließen | mittel | eigene Gesten; das ganze Blatt `touch-action: none` (nur Rollbares `pan-y`); `gesturestart`/`gesturechange` am Dokument unterdrückt, solange das Blatt offen ist | nur D7: Chromium vergrößert in den Tests nicht einmal eine Seite ganz ohne Schutz (1.3) |
| Nachzeichnen beim Ziehen ruckelt auf langsamen Geräten | mittel | Kulisse 240 px, nachgezeichnet erst nach drei Vierteln (4.6): ein üblicher Zug und ein schneller Wischer ohne Neuzeichnen, 300 px einmal (4-fach gebremst gemessen: längste Pause 150 px mit 1000 px/s 21 ms statt 111 ms, 300 px 101 statt 145 ms); Etiketten werden dabei nicht neu gesetzt; höchstens alle 120 ms. Bleibt: ein langer Zug steht einmal kurz | A4b, A18, D7 |
| Etiketten am Handy: eingepasst fallen manche weg (Beispielgarten 5 von 12 in der Skizze) | gering | Zoom zeigt mehr; Steckbrief hat alle Angaben; Hinweis „Mit zwei Fingern vergrößern“ | Z5, A4 |
| Textbreiten aus der Tabelle; lädt die Schrift nicht, stehen Etiketten etwas anders | gering | höchstens 2 s warten, neu zeichnen, wenn sie kommt; Zuschlag 3 % | A14 |
| Nach einem Update fehlt die alte Datei in einem offenen Fenster | gering | Meldung „bitte die Seite neu laden“ | B6 |
| Doppelter Code: `nachUtm` und Beschriftung | gering | E2 und E7 heben ihn auf | P13 |
| Kataster-Tests laufen aus der Cloud nicht (Geodienste gesperrt) | mittel | Kataster-Nachbau; sonst offen melden | 6.5 |
| Lizenzen: Im gebauten Bündel steht kein Lizenztext, rough.js trägt vier weitere Pakete in sich, die App bündelt mehr Pakete als die Liste in E1 bisher nannte | gering | `public/lizenzen.txt` aus dem Bau erzeugt (alle Pakete, volle Texte); die D7-Datei trägt die vollen Texte | E1, B10 |
| Datenfarben: Typen mit ähnlicher Farbe, auch bei Farbsehschwäche (Beet/Baum gleich, Carport/Stellplatz in Sauber 1,7) | gering | Kennung je Typ in beiden Stilen und in der Legende; eigenes Symbol für die Überdachung | Z12, A15, D7 |
| Speicherplatz am Handy: großes Blatt in der Skizze bis ~1 MB SVG-Text | gering | nur der Ausschnitt wird gezeichnet | Z2 |

---

## 10 Bewusst nicht in Schritt 3

- Teilen, Drucken, PDF (A4, Titelfeld, fester Maßstab) – eigener Schritt (F2).
- Häuser der Nachbarn (F1, Empfehlung erst ohne).
- Bearbeiten auf dem Blatt; „Im Editor zeigen“ aus dem Steckbrief.
- Offene Vorschläge zeichnen; Vorschläge im Blatt prüfen.
- Eine eigene Drehung durch die Nutzerin; schräge Grundstücke automatisch
  drehen (der Plan steht immer wie die Karte).
- Ein neuer Speicher-Schlüssel (auch nicht für die Wahl Skizze/Sauber), ein
  neues Feld oder eine neue Versionsnummer.
- Kleines Vorschaubild des Plans in „Meine Gärten“.
- Pflanzenlisten und mehrzeilige Beschriftungen wie in der Handskizze,
  Höhenlinien, Sonne und Boden (Schritt 5), Bewässerung, 3D.
- Offline-Betrieb über den Service Worker (er fängt die Gartenplanung
  weiterhin nicht ab).
- Ein Web Worker zum Zeichnen – nur, wenn A12 oder D7 es verlangen.

---

## 11 Belege

**Eigene Stichproben** (Ordner `entwurf-schritt3/bauplan/`):

| Skript | Ergebnis | Inhalt |
|---|---|---|
| `werkzeuge/tests-der-entwuerfe.sh` | `messungen/tests-der-entwuerfe.txt` | Einheitstests zeichnen 56/56, einbau 25/25, vorschlaege 228/228 |
| `werkzeuge/offen-vergleich.mjs` | `messungen/offen-vergleich.txt` | „noch offen“: 35 Gärten, 6 mit 1 m² Abweichung; Rechenzeit `planAusGarten` |
| `werkzeuge/nordrichtung.mjs` | `messungen/nordrichtung.txt` | Gitter-Nord gegen geografisch Nord an 7 Orten in NRW |
| `werkzeuge/schriftzeichen-cmap.mjs` | `messungen/schriftzeichen.txt` | Zeichen in Caveat und Geist (cmap der woff2-Dateien, unicode-range) |
| `werkzeuge/schriftmasse-pruefen.mjs` | `messungen/schriftmasse.txt` | Breiten-Tabelle des Entwurfs: alle Zeichen des Plans da, „⌀“ fehlt |
| `werkzeuge/groessen.mjs` | `messungen/groessen.txt` | Paketgrößen gzip aus den gebauten Ordnern der Entwürfe |
| `werkzeuge/rechenzeit-blatt.mjs` | `messungen/rechenzeit-blatt.txt` | Rechenzeit, SVG-Größe und Etiketten des Entwurfs zeichnen |
| – | `prototyp.html` | Kopie des Prototyps (gleich den drei Entwurfs-Kopien; Stichprobe gegen das Artefakt; das Artefakt steht weiter auf Version 1796945432-2eb6, nachgesehen nach der Prüfung) |

**Nach der Prüfung** (Funde 1–15, Abschnitt 1.3; Bilder mit Pixeldichte 2 in
`messungen/bilder/`):

| Skript | Ergebnis | Inhalt |
|---|---|---|
| `werkzeuge/p1-verschieben.cjs` | `messungen/p1-verschieben.txt`, Bilder `p1-zug-*.png` | Ziehen nach dem Zoomen in der Attrappe mit eingebauter Probe (Kulisse 0/60/120/200 px, mit und ohne Nachzeichnen, feste Papier-Ebene) |
| `werkzeuge/p2-lagen-karten.cjs` | `messungen/p2-lagen-karten.txt`, Bilder `p2-*.png` | Lage-Regeln an 7 Fenstergrößen × 6 Gärten, Kürzung im Kopf, Hinweis-Karte darunter, was Karten und Zoom-Hinweis verdecken |
| `werkzeuge/p3-dialog-esc.cjs` | `messungen/p3-dialog-esc.txt` | `<dialog>`: Esc über `cancel` gegen Esc im `keydown`, Verlauf nach jedem Schließweg |
| `werkzeuge/p6-seitenzoom.cjs` | `messungen/p6-seitenzoom.txt` | lässt sich der Seitenzoom in Chromium nachstellen? (nein) |
| `werkzeuge/p7-riesig.mjs`, `p7b-riesig-chromium.cjs` | `messungen/p7-riesig.txt`, `p7b-riesig-chromium.txt` | Rechenzeit, SVG-Größe und Profil bis zum riesigen Garten; Darstellen in Chromium |
| `werkzeuge/p8-npm-ci.sh` | `messungen/p8-npm-ci.txt` | `npm install --no-save` und danach `npm ci` (ohne Netz) |
| `werkzeuge/p9-lizenzen.mjs` | `messungen/p9-lizenzen.txt` | Pakete im Bündel und ihre Lizenzen, Spuren der vier Bausteine in rough.js, Vermerke im gebauten Bündel |
| `werkzeuge/p11-farben.mjs` | `messungen/p11-farben.txt` | ΔE00 und Farbsehschwäche (Machado 2009) für alle Typenpaare, Kennungen |

**Aus den Entwürfen** (gelesen, nicht neu gemessen):

- `entwurf-schritt3/einbau/messung/ergebnis-zeichnen-teil-15-plan-vor-schliessen.txt`
  (Q2), `…/ergebnis-zeichnen-ganz-ohne-korrektur.txt` (395/399),
  `…/ergebnis-zeichnen-ganz-mit-korrektur.txt` (400/400),
  `…/ergebnis-browser.txt` (Öffnen 210 ms, Bildaufbau, Schriftgrößen der
  Probe), `…/ergebnis-varianten.txt` (Liste), `…/ergebnis-leiste.txt` und
  `…/ergebnis-browser-basis.txt` (Leiste), `…/ergebnis-groessen.txt`.
- `entwurf-schritt3/bedienung/messungen/attrappe-pruefung.txt` (132/132,
  Maßstäbe), `…/zeichenzeit.txt`, `…/app-einstieg.txt` (Leiste mit
  angenommenen Knöpfen von Schritt 2), `…/app-varianten.txt`,
  `…/utm-vergleich.txt`.
- `entwurf-schritt3/zeichnen/messungen/malzeit-chromium.txt` (Filterkosten),
  `…/rechenzeit-chromium.txt`, `…/pakete.txt`.
- Vorlagen für den Bau: `entwurf-schritt3/einbau/kopie/src/plandaten.js` und
  `…/tests/plandaten.test.mjs`, `…/entwurf/einbau.diff`,
  `…/messung/browser-probe.cjs`; `entwurf-schritt3/zeichnen/planblatt.js`,
  `…/schriftmasse.js`, `…/planblatt.test.mjs`, `…/beispielgaerten.mjs`,
  `…/werkzeuge/schriftmasse-erzeugen.cjs`;
  `entwurf-schritt3/bedienung/quelle/blatt.js`, `…/quelle/attrappe.html`,
  `…/werkzeuge/pruefe-attrappe.mjs`, `…/werkzeuge/beispielgaerten.mjs`.

**Code-Stellen** (Stand ist3):

- `src/editor.js` Z. 109–115 (Tipp-Regel Linien), Z. 241–255 (Namen,
  ganze Zeichen), Z. 365–367 (`fMeter`, `fQm`), Z. 1142 (`dialog[open]`),
  Z. 1445–1540 (`platzFuerLeiste`, `alle`, `zustaende`), Z. 2526
  (`nameUebernehmen`), Z. 2610 (`btnAuto`), Z. 2829–2848 (Antippen).
- `src/hoehen.js` Z. 79 (`RAND_M = 15`); `src/style.css` Z. 50
  (`--bilanz-offen`), Z. 315 (`.garten__aktionen`); `src/bilanz.js`
  (`berechneBilanz`, `freieFlaeche`); `src/gaerten.js` Z. 11–70 (Format 5,
  `vorschlaege`); `tests/vorschlaege.test.mjs` Z. 114; `tests/browser.cjs`
  (TESTS, Port 5199, Adresse als Argument).
- Arbeitsstand Schritt 2 (nur gelesen, noch nicht gesichert):
  `../ist2/src/typen.js` Z. 58 (Nachbarbaum), `../ist2/src/editor.js` Z. 1720–1755
  (Etikett „Nachbarbaum · ⌀ 8 m“), `../ist2/src/bilanz.js` Z. 293
  (`nachbarbaeume`).
