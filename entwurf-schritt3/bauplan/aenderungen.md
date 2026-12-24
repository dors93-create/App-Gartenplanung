# Bauplan Schritt 3 – Umgang mit den Funden der Prüfung

Stand 24.12.2026. Die Prüfung des Bauplans hat 15 Funde gemeldet. Jeder Fund
ist hier selbst nachgeprüft – mit eigenen Skripten (`bauplan/werkzeuge/p*`)
und Ergebnissen (`bauplan/messungen/p*`, Bilder mit Pixeldichte 2 in
`bauplan/messungen/bilder/`), wo es etwas zu messen gab, sonst durch Lesen
von Code und Arbeitskopien (ist2 und ist4 nur gelesen). Alle Pfade sind
relativ zu `entwurf-schritt3/`, wenn nicht anders angegeben.

**Ergebnis:** Alle 15 Funde sind echt. 11 sind übernommen, 4 angepasst
(2, 7, 10, 11). Abgelehnt ist nur ein Teil von Fund 7 (Buntstift-Filter bei
kleinem Maßstab weglassen). Fund 10 und ein Teil von Fund 6 brauchen eine
Antwort der Nutzerin (neue Fragen F3 und F4 im Bauplan).

| Nr | Fund (kurz) | Umgang | Stellen im Bauplan |
|---|---|---|---|
| 1 | Ziehen: Rand wird leer | übernommen | 0, 1.3, W2, 4.5, 4.6, 4.8 (`kulissePx`, `nachzeichnenImZugMs`), 5.1, 5.2, A4b, D7, 9, 11 |
| 2 | „quer“ schließt 568 × 320 aus | angepasst | 0, 1.3, W22, 4.8 (`lageQuer`), 5.3, A1, A2, A9 (Fenstergrößen), 6.3 |
| 3 | `<dialog>`: zweiter Esc, Verlaufseintrag | übernommen | 0, 1.3, W16, W18, 4.6, 5.2, A7, B9, 9 |
| 4 | Hinweis-Karte kürzt Name am Rechner | übernommen | 1.3, 5.3, A2, D7 (8) |
| 5 | Karten verdecken Bedienelemente | übernommen | 1.3, W23, 4.8 (`zoomHinweisMs`), 5.1, 5.2, 5.3, A6, A9 |
| 6 | Safari-Fragen ungeprüft | übernommen | 0, 1.3, 4.6, A7, D7, F4, 9 |
| 7 | riesige Gärten ungeprüft | angepasst (ein Teil abgelehnt) | 1.3, 4.5, 4.8 (`vereinfachtUnterPxJeM`), 6, P17, Z11, Z13, A12, 9 |
| 8 | `npm ci` entfernt rough.js und Caveat | übernommen | 1.3, 4.1, 5.5, 6, 7.1, D2, D5 |
| 9 | Lizenzliste unvollständig | übernommen | 1.3, 4.1, 6.5, B10, E1, D7, 9 |
| 10 | „Ø“ gegen „⌀“ | angepasst (Frage an die Nutzerin) | 0, 1.3, W9, 4.8, P12, Z6, E7, F3 |
| 11 | Datenfarben ohne Prüfung | angepasst | 1.3, 4.5, 5.4, Z12, A15, D7, 9 |
| 12 | weit entfernte Objekte ohne Hinweis | übernommen | 3.3, 4.3 (`fussVon`), 5.5, P8, P15 |
| 13 | Emoji-Namen nie gezeichnet geprüft | übernommen | 6, Z6, A16 |
| 14 | „Stand 20.12.2026“ missverständlich | übernommen | 3.3, 4.3, W17, 5.5, P16 |
| 15 | 7.3 nennt nicht alle gemeinsamen Dateien | übernommen (und ergänzt) | 1.3, W4, 4.7, 6.4, E1, E2, 7.3 |

---

## Fund 1 – Beim Ziehen mit einem Finger wird der Rand leer (mittel)

**Umgang:** übernommen.

**Nachgeprüft:** `werkzeuge/p1-verschieben.cjs` → `messungen/p1-verschieben.txt`.
Die Attrappe wird über einen eigenen kleinen Server ausgeliefert, dabei – nur
im Speicher – eine Probe eingebaut: Kulisse 0/60/120/200 px (das SVG ist
wirklich so viel größer), Nachzeichnen während des Zugs, feste Papier-Ebene.
iPhone 13 (Pixeldichte 3), 3,2-fach gezoomt, ein Finger zieht 300 px mit 300
und mit 1000 px/s (der Finger läuft nach der Uhr weiter, wie ein echter),
CPU ungebremst und 4-fach gebremst.

- Wie bisher geplant: Streifen ohne Plan bis **291 px** – der Fund stimmt. Die
  geplanten 60 px Kulisse helfen dabei gar nicht: Das SVG ist so groß wie der
  Bildschirm und schneidet sie ab.
- Nur größere Kulisse (120 px), ohne Nachzeichnen: noch bis 180 px.
- Kulisse 60 px + Nachzeichnen: 0–8 px.
- **Kulisse 120 px + Nachzeichnen (höchstens alle 120 ms, sobald 60 px
  aufgebraucht sind): 0 px in allen vier Fällen**; ungebremst kein Ruckeln
  (längste Pause zwischen zwei Bildern 33–50 ms); 4-fach gebremst 1–3 Bilder
  mit 133–150 ms je Zug.
- Kulisse 200 px: auch 0 px, aber jede Zeichnung kostet 4-fach gebremst 183
  statt 151 ms. Eine Zeichnung in Ruhe kostet mit 120 px Kulisse so viel wie
  ohne (50 ms ungebremst).
- Bilder: `p1-zug-A-wie-bauplan.png` (leerer Streifen), `p1-zug-C-nachzeichnen.png`
  (kein Streifen), `p1-zug-E-ohne-nachzeichnen-mit-papierebene.png` (Streifen
  zeigt mit fester Papier-Ebene wenigstens Papier mit Körnung).

**Stelle und Änderung:** 4.5 – die Kulisse wird wirklich gemalt (SVG in jede
Richtung `kulissePx` größer, um `kulissePx` versetzt); neue Option
`etikettenBehalten`. 4.6 – Ziehen: schon in der Geste nachzeichnen, Etiketten
wandern mit und werden erst nach dem Loslassen neu gesetzt; feste
Papier-Ebene hinter dem Plan; Verkleinern mit zwei Fingern bleibt reine
CSS-Vorschau (dort kann kurz Papier ohne Zeichnung erscheinen – so steht es
jetzt im Plan). 4.8 – `kulissePx: 120` (statt 60), neu
`nachzeichnenImZugMs: 120`. Neue Prüfung A4b („kein Streifen ohne Plan,
längste Pause ≤ 60 ms“), D7-Punkt (5), neues Risiko in 9.

**Grund:** Der Vorschlag der Prüfung nannte zwei Wege. Nur eine größere
Fläche („eine Bildbreite“) hilft bei längeren Zügen nicht (120 px: noch
180 px leer) und macht jede Zeichnung teurer; Nachzeichnen in der Geste
schließt den Rand ganz. Die Kombination aus 120 px Kulisse und Nachzeichnen
ist die günstigste gemessene Form. Ob es am iPhone flüssig bleibt, zeigt D7;
Rückfall: seltener nachzeichnen oder weniger Filter.

## Fund 2 – Regel „quer“ schließt das kleinste Handy quer aus (mittel)

**Umgang:** angepasst (Regel wie vorgeschlagen, Prüfung mit einem anderen Maß).

**Nachgeprüft:** `werkzeuge/p2-lagen-karten.cjs` → `messungen/p2-lagen-karten.txt`
(Teil 1), sieben Fenstergrößen × sechs Gärten der Attrappe, drei Regeln. Die
Regel im Bauplan stammt aus der App (`src/style.css` Z. 951, Flächenbilanz):
`(min-width: 600px) and (max-height: 480px)`.

- 568 × 320 nach der bisherigen Regel hochkant: Beispielgarten **52 × 90 px**
  (Anteil am möglichen Maßstab 0,33), Garten mit Vorschlägen 32 × 40 px (0,15).
  Als quer: 144 × 248 px (0,93). Bild `p2-568x320-als-hochkant.png`.
- Fenster 800 × 500: nach der bisherigen Regel und nach
  `(orientation: landscape) and (max-height: 480px)` hochkant (Anteil 0,60,
  Unterzeile gekürzt), nach der Regel der Attrappe quer (0,96).

**Stelle und Änderung:** 4.8 `lageQuer: "(orientation: landscape)"` – gilt,
wenn nicht „breit“ (also wie die Attrappe: breiter als hoch). 5.3 nennt die
Reihenfolge der Regeln, W22 die Abweichung von der App. A1, A2, A9 prüfen
jetzt sieben Fenstergrößen (dazu 568 × 320 und 800 × 500). **A1 bekommt eine
Mindestgröße:** Das eingepasste Grundstück ist mit seiner längeren Seite
mindestens 45 % so lang wie die kürzere Fensterseite.

**Grund für die Anpassung:** Die Prüfung schlug „mindestens 40 % der freien
Fläche“ vor. Das fängt den Fehler nicht: Bei 568 × 320 hochkant war gerade die
freie Fläche winzig, das Grundstück füllte sie aus. Das neue Maß bezieht sich
auf das Fenster. Gemessen: mit der neuen Regel kleinster Wert 0,50 (großer
Garten bei 568 × 320), mit der alten 0,13 – die Grenze 45 % trennt beide.
Unter den beiden vorgeschlagenen Regeln ist „breiter als hoch“ besser als
`(orientation: landscape) and (max-height: 480px)`, weil sie auch niedrige
Fenster am Rechner (800 × 500) richtig einordnet.

## Fund 3 – Echter `<dialog>`: zweiter Esc nicht abfangbar, Eintrag bleibt (mittel)

**Umgang:** übernommen.

**Nachgeprüft:** `werkzeuge/p3-dialog-esc.cjs` → `messungen/p3-dialog-esc.txt`,
eigene Testseite mit echtem `<dialog>`, `showModal()` und `pushState`,
Chromium 159.

- Variante „wie bisher“ (Esc über `cancel`): Das Abbrechen klappte im ersten
  Durchgang zweimal, im zweiten (mit Klick dazwischen) nur einmal – dann
  schloss der Dialog sich selbst mit der Legende. Der eigene Eintrag blieb
  oben, nach Knopf „Zurück“, `history.back()` und `close()` wuchs der Verlauf
  von 3 auf 4. Der Fund stimmt.
- Variante „Vorschlag“ (Esc im `keydown` mit `preventDefault`, jedes `close`
  räumt auf, `popstate` schließt): Esc schließt der Reihe nach Steckbrief,
  Legende, Blatt; es kommt kein `cancel` mehr; **nach jedem Schließweg liegt
  kein Eintrag mehr oben, der Verlauf bleibt bei 3.**

**Stelle und Änderung:** 4.6 „Verlauf und Esc“ neu geschrieben (Esc im
`keydown`; `cancel` schließt höchstens eine Karte; jedes `close` räumt den
Eintrag ab; ein verspätetes `popstate` des Aufräumens wird übergangen, ein
Wiederöffnen wartet darauf). 5.2, W16, W18. A7 prüft jetzt dreimal Esc quer
mit Steckbrief und Legende und jeden Schließweg (kein `gruenrissPlan`-Eintrag
bleibt, `history.length` wächst nicht); B9 ebenso aus dem Editor.

**Grund:** gemessen wie gemeldet. Die Zurück-Taste unter Android habe ich wie
die Prüfung nicht messen können; der `close`-Handler deckt sie mit ab.

## Fund 4 – Am Rechner kürzt die Hinweis-Karte Name und Fläche weg (mittel)

**Umgang:** übernommen.

**Nachgeprüft:** `p2-lagen-karten.txt` (Teil 2), Attrappe 1280 × 800, Garten
mit 4 offenen Vorschlägen: heute Name und Unterzeile gekürzt, Titel nur
133 px breit. Mit der Hinweis-Karte in einer eigenen Zeile (per CSS
nachgestellt): nichts gekürzt, Titel 665 px. Ursache in der Attrappe: Die
Karte hat `flex-basis: 100%`, aber `max-width: 520px` – damit passt sie neben
den Titel und drückt ihn zusammen. Bilder `p2-rechner-vorschlaege-heute.png`
und `p2-rechner-vorschlaege-karte-darunter.png`.

**Stelle und Änderung:** 5.3 – die Hinweis-Karte steht in jeder Lage in einer
eigenen Zeile unter Name und Unterzeile (höchstens 520 px breit), nie
daneben. A2 prüft alle sechs Gärten in allen sieben Fenstergrößen; D7 Punkt (8).

**Grund:** gemessen wie gemeldet; nach Schritt 2 haben die meisten Gärten
offene Vorschläge.

## Fund 5 – Steckbrief und Legende verdecken Bedienelemente (niedrig)

**Umgang:** übernommen.

**Nachgeprüft:** `p2-lagen-karten.txt` (Teil 3), `elementFromPoint` in der
Mitte jedes Knopfs: Mit offenem Steckbrief sind Skizze und Sauber in allen
Handy-Lagen verdeckt, hochkant auch der Legende-Knopf. Bei 568 × 320 verdecken
Steckbrief, Legende und Zoom-Hinweis zusammen **56 %** des Grundstücks, der
Steckbrief allein 20 %; der Zoom-Hinweis liegt über den Karten (hochkant über
der Legende). Bild `p2-568x320-steckbrief-legende-hinweis.png`.

**Stelle und Änderung:** 5.2 – am Handy (hochkant und quer) nie Steckbrief und
Legende zugleich; der Zoom-Hinweis verschwindet beim ersten Berühren und
sobald eine Karte aufgeht (auch 4.8). 5.3 – keine Karte verdeckt „‹ Zurück“,
den Umschalter oder den Legende-Knopf: hochkant liegen die Karten direkt über
dem Fuß, quer steht der Steckbrief unten zwischen der linken Spalte und den
Knöpfen rechts. W23. A6 und A9 prüfen das in allen sieben Fenstergrößen.

**Grund:** gemessen wie gemeldet. Den Umschalter quer in den Kopf zu setzen
(zweiter Vorschlag der Prüfung) ist nicht nötig, wenn der Steckbrief zwischen
den Spalten steht; die Prüfung A9 legt das Ergebnis fest, nicht die genaue Lage.

## Fund 6 – Safari-Fragen werden vor dem Veröffentlichen nicht geprüft (niedrig)

**Umgang:** übernommen; dazu eine Frage an die Nutzerin (F4).

**Nachgeprüft:** Code: In der Attrappe hat nur `.blatt__flaeche`
`touch-action: none`, `gesturestart` gibt es nicht; die App setzt im
`viewport` kein `maximum-scale` und nirgends `touch-action` (grep in
`ist3/src`). Messung `werkzeuge/p6-seitenzoom.cjs` →
`messungen/p6-seitenzoom.txt`: In Chromium bleibt `visualViewport.scale` nach
Zwei-Finger-Zug und Doppeltipp **immer 1 – auch auf einer Seite ganz ohne
touch-action**. Die geplanten Tests können den Seitenzoom also gar nicht
erkennen; die Prüfung A7 („danach ist die Seite nicht vergrößert“) hätte
immer bestanden.

**Stelle und Änderung:** 4.6 – das ganze Blatt bekommt `touch-action: none`
(nur Rollbares `pan-y`), `gesturestart`/`gesturechange`/`gestureend` werden am
`document` unterdrückt, solange das Blatt offen ist (damit sind auch die
Knöpfe geschützt; `manipulation` allein verhindert nur den Doppeltipp, nicht
den Zwei-Finger-Zug). A7 sagt jetzt offen, dass Chromium den Seitenzoom nicht
nachstellen kann. D7 Punkt (6) prüft Zwei-Finger-Zug und Doppeltipp auf Kopf,
Fuß, Knöpfen und Karten am iPhone. **F4** fragt die Nutzerin, ob die Vorschau
für die Zurück-Wischgeste kurz als Testseite auf der Live-Adresse liegen darf;
bis zur Antwort steht im Bauplan, dass die Wischgeste erst nach dem
Veröffentlichen geprüft wird. Risiko-Tabelle (9) angepasst.

**Grund:** wie gemeldet; die Messung zeigt zusätzlich, dass nur das Gerät
diese Fragen beantworten kann.

## Fund 7 – Riesige Gärten sind ungeprüft (niedrig)

**Umgang:** angepasst – Testfall, Sollwerte und Vereinfachung übernommen; ein
Teil abgelehnt (Buntstift-Filter bei kleinem Maßstab weglassen).

**Nachgeprüft:** `werkzeuge/p7-riesig.mjs` → `messungen/p7-riesig.txt` (Node,
ganzes Blatt des Entwurfs zeichnen, mit Profil) und
`werkzeuge/p7b-riesig-chromium.cjs` → `messungen/p7b-riesig-chromium.txt`
(Chromium, nur Darstellen). Riesig (200 × 200 m, 1000 Objekte, Rest-Rasen),
390 px breit: Skizze **411 ms**, Sauber 267 ms, SVG 1,24 MB; `planAusGarten`
16 ms; Darstellen 50 ms ungebremst, 185 ms 4-fach gebremst. Eingepasst steht
am Handy alles im Bild (etwa 1,5 px/m) – „nur den Ausschnitt zeichnen“ hilft
dort wirklich nicht. Profil: gut ein Drittel der Zeit sucht Plätze für
Etiketten (am Ende 5 gesetzt, 995 weggelassen), ein Drittel ist rough.js.

**Stelle und Änderung:** 6 – Testfall „riesig“; P17 (≤ 300 ms), Z11 (Skizze
≤ 800 ms, Sauber ≤ 600 ms, SVG ≤ 1,5 MB), A12 (bis zum Bild ≤ 2.000 ms). 4.5
und 4.8 – unter 3 px/m keine Streupunkte, Blüten, Grashalme und Splitt-Körner;
der Etiketten-Setzer sucht nur bei Objekten, in die das kleinste Etikett
passen kann. Neue Prüfung Z13 (Vereinfachung greift; die Vorprüfung ändert
nichts an den gesetzten Etiketten). Risiko-Tabelle (9) mit den Zahlen.

**Abgelehnt:** „kein Buntstift-Filter unter 3 px/m“. Die Filter
(`feTurbulence`, `feDisplacementMap`) rechnen je Bildpunkt der gezeichneten
Fläche – in der Planansicht ist das immer etwa der Bildschirm plus Kulisse,
bei jedem Garten gleich viel. Was mit der Zahl der Objekte wächst, sind die
Striche selbst (Entwurf zeichnen, `zeichnen/messungen/malzeit-chromium.txt`:
ohne Filter 48 ms beim Beispielgarten, 178 ms beim großen) und das Rechnen
(p7). Genau dort setzen die Vereinfachung und die Vorprüfung der Etiketten an.
Darstellen insgesamt, eigene Messung p7b ungebremst: Beispielgarten 33 ms,
großer 33 ms, riesiger 50 ms. Für zu langsame Filter gibt es schon den Rückfall
`koernung` (für alle Gärten gleich), und ohne Filter sähe gerade der große
Garten am Handy plötzlich anders aus als alle anderen.

## Fund 8 – rough.js und Caveat verschwinden nach jedem `npm ci` (niedrig)

**Umgang:** übernommen.

**Nachgeprüft:** `werkzeuge/p8-npm-ci.sh` → `messungen/p8-npm-ci.txt`, ohne
Netz in einem Wegwerf-Ordner: `npm install --no-save` lässt package.json und
Lock unverändert; **nach `npm ci` fehlen roughjs und Caveat**; Node meldet
englisch „Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'roughjs' …“.

**Stelle und Änderung:** 4.1 – neuer Helfer `tests/plan-pakete.mjs`; 5.5 –
deutsche Meldung mit dem genauen Befehl; 6 und 7.1 – jede Testdatei prüft
zuerst, der Befehl steht im Kopf jeder neuen Testdatei; D2, D5 (die Testseite
lädt den Baustein mit `import()` und zeigt die Meldung).

**Grund:** gemessen wie gemeldet. Die Pakete schon jetzt in package.json
einzutragen ginge gegen die Regel „in D keine vorhandene Datei ändern“ (das
gäbe Konflikte mit Schritt 2 und 4).

## Fund 9 – Lizenzliste unvollständig; D7 ohne MIT-Text (niedrig)

**Umgang:** übernommen.

**Nachgeprüft:** `werkzeuge/p9-lizenzen.mjs` → `messungen/p9-lizenzen.txt`.
Der Bündler nimmt `roughjs/bundled/rough.esm.js` (Feld „module“); die Datei
hat keine import-Zeile, beginnt mit `rotatePoints` aus hachure-fill und
enthält die Befehls-Tabelle aus path-data-parser – alle vier Bausteine
(hachure-fill, path-data-parser, points-on-curve, points-on-path; MIT, eigene
Copyright-Zeilen 2020/2023) stecken darin. Die App bündelt heute außerdem
mgrs, wkt-parser, splaytree (MIT) und robust-predicates (Unlicense); im
gebauten JS steht kein MIT-Text, `public/` hat keine Lizenz-Datei. Die
Attrappe trägt nur die Kopfzeile „rough.js 4.6.6 – Copyright (c) 2019 Preet
Shihn – MIT-Lizenz“ und keinen OFL-Volltext.

**Stelle und Änderung:** 4.1 – neues Werkzeug `werkzeuge/lizenzen-erzeugen.mjs`,
das `public/lizenzen.txt` aus dem echten Vite-Bau erzeugt (welche Pakete im
Bündel sind, dazu ihre LICENSE-Texte; die vier Bausteine von rough.js aus
dessen Abhängigkeiten, MapLibre mit seiner LICENSE.txt samt den Hinweisen der
fertig eingebauten Bausteine, three.js aus `public/vendor`). E1 nennt die
vollständige Liste; neue Prüfung B10 und ein Punkt in der Abnahme (6.5); die
D7-Datei trägt am Ende die vollen Texte (MIT für rough.js und seine vier
Bausteine, OFL 1.1 mit den Copyright-Zeilen von Caveat und Geist).

**Grund:** MIT und OFL verlangen, dass der Lizenztext mit jeder Kopie
weitergegeben wird.

## Fund 10 – „Ø“ im Plan weicht vom Editor und von „⌀“ ab (niedrig)

**Umgang:** angepasst – die Entscheidung trifft die Nutzerin (neue Frage F3).

**Nachgeprüft:** `ist3/src/editor.js` Z. 1714 und `ist2/src/editor.js` Z. 1915
schreiben „⌀ “; abgestimmt war „Nachbarbaum · ⌀ 7 m“ (NOTIZEN-PLANUNG.md,
Schritt 2). Dass „⌀“ weder in Caveat noch in Geist steht, hatte ich schon vor
der Prüfung gemessen (`messungen/schriftzeichen.txt`). Rund 20 Prüfungen in
`tests/zeichnen.test.cjs` und `tests/rasen-bilanz.test.cjs` erwarten „⌀“.

**Stelle und Änderung:** W9, 4.8 (`durchmesser`), P12 (überall
`STANDARD.durchmesser`, nie gemischt), Z6, E7 (sagt die Nutzerin ja, schreibt
der Editor über `beschriftung.js` „Ø“, die Prüfungen werden im selben Commit
angepasst), F3 mit Empfehlung „Ø überall“.

**Grund für die Anpassung:** Der Fund stimmt – derselbe Baum hieße sonst
verschieden. Welche Schreibweise gilt, ändert ein mit der Nutzerin
abgestimmtes Etikett; das entscheidet sie. Bis dahin: „Ø“ auf dem Blatt,
Editor unverändert.

## Fund 11 – Datenfarben ohne Prüfung auf Farbsehschwäche (niedrig)

**Umgang:** angepasst – Prüfung übernommen; statt Farben zu verschieben,
unterscheiden sich ähnlich gefärbte Typen im Symbol.

**Nachgeprüft:** `werkzeuge/p11-farben.mjs` → `messungen/p11-farben.txt`,
eigene Rechnung (CIEDE2000 mit Selbstprobe an den Prüfwerten von Sharma u. a.
2005; Farbsehschwäche nach Machado u. a. 2009) für den Grundton und für die
Fläche, wie sie in „Sauber“ auf dem Papier erscheint. Die Werte der Prüfung
stimmen (Beet/Baum 0,0, Beet/Rasen 2,6, Carport/Stellplatz 3,0,
Haus/Carport 3,7; Deuteranopie Gewächshaus/Stellplatz 2,3,
Terrasse/Nachbarbaum 5,1). In „Sauber“ liegen manche Paare noch enger
(Carport/Gewächshaus bei Deuteranopie 0,6). Alle engen Paare unterscheiden
sich aber in Form oder Muster – **außer Carport und Überdachung**: gleiches
Symbol, ΔE00 in Sauber 5,4–6,1.

**Stelle und Änderung:** 4.5 – je Typ eine `kennung` (Form und Muster, in
beiden Stilen und im Legenden-Symbol gezeichnet); die Überdachung bekommt ein
eigenes Symbol (gestrichelt mit Schraffur, ohne Kreuz und Pfosten), 5.4. Neue
Prüfung Z12: je zwei Typen ΔE00 ≥ 10 in allen vier Sichten und beiden
Fassungen – oder verschiedene Kennung. A15 macht Bildschirmfotos mit
nachgestellter Farbsehschwäche (Chromium) für die Durchsicht in D7 (Punkt 7).

**Grund für die Anpassung:** Mehrere Gebäude- und Belagstypen sind in einem
Bestandsplan bewusst grau bis beige; sie alle um ΔE00 ≥ 10 auseinanderzulegen
(auch unter Simulation) ginge nur mit grellen Farben und weit weg vom
abgestimmten Prototyp. Unterschieden werden sie wie in Plänen üblich über das
Symbol – das prüft Z12 jetzt ausdrücklich, und das einzige Paar ohne
Unterschied bekommt ein eigenes Symbol.

## Fund 12 – Weit entfernte Objekte verschwinden ohne Hinweis (niedrig)

**Umgang:** übernommen.

**Nachgeprüft:** `einbau/kopie/src/plandaten.js` Z. 225 zählt
`ausserhalb: alle.length - drin.length`; ein Text dazu steht in keinem
Entwurf (grep in `bedienung/quelle`, `zeichnen/planblatt.js`).

**Stelle und Änderung:** 3.3, 4.3 (`fussVon`), 5.5 – im Fuß der Legende „1
Objekt liegt weit außerhalb des Grundstücks und ist nicht gezeichnet.“ bzw.
die Mehrzahl; P8 und P15 prüfen den Text.

**Grund:** wie gemeldet – im Editor ist so ein Objekt da, auf dem Blatt soll
es nicht wortlos fehlen.

## Fund 13 – Emoji-Namen werden nie gezeichnet geprüft (niedrig)

**Umgang:** übernommen.

**Nachgeprüft:** Z6 verlangte, dass jedes Zeichen in `schriftmasse.js` steht;
`textBreite` im Entwurf zeichnen schätzt Emoji (1,2 Schriftgrößen,
`zeichnen/planblatt.js` Z. 268–279), die Tabelle hat keine. Kein Beispielgarten
hatte einen Emoji-Namen.

**Stelle und Änderung:** 6 – ein Beet im Beispielgarten mit Flagge, Familie
und Daumen mit Hautfarbe im Namen; Z6 erlaubt „in der Tabelle oder als Emoji
geschätzt“; neue Browser-Prüfung A16 (gesetzte Etiketten überdecken sich auch
nach `getBBox()` nicht).

**Grund:** wie gemeldet.

## Fund 14 – „Stand 20.12.2026“ im Fuß der Legende ist missverständlich (niedrig)

**Umgang:** übernommen.

**Nachgeprüft:** `ist3/src/main.js` Z. 702 schreibt in „Meine Gärten“
„geändert am …“; im Steckbrief steht „Stand“ für das Datum der Daten.

**Stelle und Änderung:** 3.3 (Feld heißt jetzt `geaendert`), 4.3, W17, 5.5,
P16 – „… · geändert am 20.12.2026“.

**Grund:** wie gemeldet.

## Fund 15 – Abschnitt 7.3 nennt nicht alle gemeinsamen Dateien (niedrig)

**Umgang:** übernommen und ergänzt.

**Nachgeprüft:** Vergleich der Arbeitskopien (nur gelesen): Schritt 2 (ist2)
ändert `src/style.css`, `tests/zeichnen.test.cjs`, `tests/gaerten.test.cjs`,
`tests/browser.cjs`, `editor.js`, `index.html`, `package.json`, `CLAUDE.md`,
`typen.js`, `bilanz.js`, `gaerten.js` – **und `tests/vorschlaege.test.mjs`**:
Die Prüfung der Funktionen von `messen.js`, die E2 ergänzt, rückt dort von
Z. 114 auf Z. 117. Schritt 4 (ist4) ändert bisher nur die „test“-Zeile in
`package.json` (`umriss.test.mjs`, `analysebild.test.mjs`); Schritt 2 hängt
`pruefung.test.mjs` und `kataster-nachbau.test.mjs` an.

**Stelle und Änderung:** 7.3 als Liste mit allen gemeinsamen Dateien und dem
Hinweis, die „test“-Zeile von Hand zusammenzuführen; E1 ebenso. W4, 4.7, 6.4,
E2: `vorschlaege.test.mjs` nach dem Text der Prüfung suchen, nicht nach der
Zeilennummer.

**Grund:** wie gemeldet; der zusätzliche Fall (`vorschlaege.test.mjs`) fiel
beim Nachprüfen auf.

---

## Sonst geprüft

- Prototyp: Das Artefakt „Gartenplan Prototyp“ steht weiter auf Version
  1796945432-2eb6 – die Kopie `bauplan/prototyp.html` ist aktuell.
- Alle neuen Skripte lesen die Entwürfe nur; geschrieben wurde nur in
  `bauplan/`. Dev-Server: nur eigene kleine Server auf Port 5321, nach jeder
  Messung beendet. Kein Netz (die Pakete kamen aus dem npm-Zwischenspeicher
  und den Paket-Dateien des Entwurfs bedienung).
