# Die Tests: was sie prüfen und wie die Nachbauten arbeiten

Worum es geht: `npm test` prüft die Rechen-Bausteine ohne Browser (die Dateien
`tests/*.test.mjs`, gestartet von `tests/alle.mjs`), `npm run test:browser`
bedient die App im Browser (die Dateien `tests/*.test.cjs`, gestartet von
`tests/browser.cjs`). Die Befehle und die Regeln stehen in
[CLAUDE.md](../CLAUDE.md) unter „Tests“; hier steht, was jeder Test prüft – neue
Prüfungen bitte beim passenden Test nachtragen.

## Dateien im Code

- `tests/` – Automatische Tests – dazu die Startprogramme (alle.mjs für „npm
  test“, browser.cjs für die Browser-Tests; gemeinsam: ausfuehren.cjs,
  abschnitt.cjs), die Helfer gegen wacklige Prüfungen (tippen.cjs, geduld.cjs,
  rechenzeit.mjs), der Helfer für die Adresssuche (adresse.cjs), die Nachbauten
  der Dienste für die Browser-Tests
  (hoehen-nachbau.cjs, kataster-nachbau.cjs, luftbild-nachbau.cjs,
  firebase-nachbau.cjs), künstliche Gärten für die Erkennung (kuenstlich.mjs)
  und künstliche Luftbilder mit bekannter Wahrheit (luftbild-kuenstlich.mjs),
  kleine PNG-Bilder für die Tests (png-schreiben.mjs), echte Antworten der
  Dienste als Prüfdaten (daten/ – darin in daten/luftbild/ die Luftbilder zweier
  öffentlicher Orte mit von Hand gezeichneter Wahrheit, Herkunft und Lizenz in
  QUELLE.md; gelesen mit luftbild-echt.mjs), die Testseite der Planansicht
  (planansicht-seite.html) mit erfundenen Gärten (daten/plan-beispiele.mjs)

## `npm test`: die Bausteine ohne Oberfläche

`npm test` prüft die Bausteine ohne Oberfläche (gaerten.js, bilanz.js,
messen.js, verlauf.js, formen.js, luftbild.js, hoehen.js, erkennung.js,
vorschlaege.js, pruefung.js, plandaten.js, planblatt.js, für Rasen und Wege und
den Zauberstab umriss.js, analysebild.js, flaechen.js, zauberstab.js,
flaechenvorschlaege.js, luftbildzeile.js und rasenwege.js samt hintergrund.js,
dazu echte Luftbilder zweier öffentlicher Orte, und aus bestand.js die Typen –
auch mit Blick auf die Nachbarn – und die Zeitgrenze der Kataster-Abfrage; dazu
die Nachbauten von Höhenmodell, Kataster und Luftbild, siehe unten, und die
Helfer der Tests selbst, `testwerkzeuge.test.mjs`), ohne Browser – bis zu drei
Dateien nebeneinander, etwa anderthalb Minuten.

Eine neue Datei `tests/<name>.test.mjs` läuft bei `npm test` von selbst mit
(`tests/alle.mjs`) – sie muss nirgends eingetragen werden, nur mit der Zeile
„ERGEBNIS: 23 von 23 Prüfungen bestanden“ enden. Mit `npm test -- bilanz umriss`
laufen nur einzelne Dateien.

### Speichern, Rechnen, Messen

- `speicher.test.mjs` prüft `gaerten.js`; der Speicher des Browsers ist dafür
  nachgebaut: die Übernahme alter Pläne, Speichern und Wiederfinden, die Prüfung
  von Objekten und Flurstücken, die Suche nach dem passenden Garten, eindeutige
  Namen, beschädigte Einträge, Sichern und Laden als Datei, ein voller oder
  gesperrter Speicher (zu den Speicherformaten 5 und 6 siehe unten).
- `bilanz.test.mjs`: die Flächenbilanz (Gruppen, Überlappungen, Beschneiden auf
  das Grundstück, Zahlen, die genau aufgehen, Bäume und Nachbarbäume, Zaun und
  Hecke), der Rest-Rasen, das Umstellen älterer Gärten und die amtliche Fläche.
- `messen.test.mjs`: Längen und Flächen stimmen mit dem Kataster überein;
  Kreise, über Kreuz gezeichnete Flächen, Flächen mit Loch, Punkte weit weg von
  NRW.
- `verlauf.test.mjs`: „Rückgängig“ und „Wiederholen“.
- `formen.test.mjs`: Drehen, das Rechteck aus zwei Tipps und seine gezogene
  Ecke, über Kreuz angetippte Ecken, die Breite einer Hecke am Griff, Länge und
  Mitte einer Linie und wann ein Tipp neben der ersten Ecke eine Fläche
  schließt.
- `luftbild.test.mjs`: für `luftbild.js` die Anfragen an den Luftbild-Dienst,
  das Flugdatum und die Sommerbilder, für `bestand.js`, welcher Typ aus einem
  Gebäude des Katasters wird und dass die Abfrage aufgibt, wenn das Kataster
  nicht antwortet.

### Bäume, Hecken und Gartenhäuser (Fahrplan-Schritt 2)

Die Bausteine von Fahrplan-Schritt 2 prüft `npm test` ohne Netz:

- `hoehen.test.mjs` (Höhenstufen und Farben, Farbstil und Anfrage – Zeichen für
  Zeichen so, wie der Dienst sie angenommen hat –, der Ausschnitt samt
  Obergrenze, der eigene PNG-Leser, Rückfall, Abbruch, ein hängender Stand der
  Daten und wie lange auf einen hängenden Dienst gewartet wird),
- `erkennung.test.mjs` (künstliche Gärten aus `tests/kuenstlich.mjs`, je in
  mehreren Rasterlagen und teils unter Messrauschen: Kronen, Hecken über Eck und
  über einen Baum hinweg, Autos, Carports, Schuppen, Häuser ohne Eintrag im
  Kataster; wann Höhen für das Grundstück gar nichts taugen (`warumLeer`); dazu
  die Rechenzeit großer Grundstücke – sie wächst mit der Fläche, nicht mit
  Fläche mal Fläche),
- `vorschlaege.test.mjs` (jede Regel für „schon im Plan“ und „schon beantwortet“
  – auch, dass ein kleiner Baum unter der Krone eines Nachbarbaums ihn nicht
  überflüssig macht und bei „Automatisch ergänzen“ offen bleibt, was offen war
  –, Runden und Ladungen, alle Texte wörtlich, die längsten Texte),
- `pruefung.test.mjs` (jede Antwort, „Ändern“, Rückgängig und Wiederholen,
  welcher Vorschlag als nächster kommt, „von 9“ in der Statuszeile) und
- `speicher.test.mjs` (Speicherformat 5: Vorschläge samt „gesamt“, unbrauchbare
  Vorschläge, Höhe und Breite, die Versionen 2 bis 6, das Umstellen auf andere
  Flurstücke, der Nachbarbaum).

Als Prüfdaten dienen auch echte Antworten des Höhen-Dienstes für einen Wohnblock
in Coesfeld (Probe vom 23.12.2026, `tests/daten/hoehen/`, dazu ein Auszug des
Katasters in `tests/daten/erkennung/`). Die Suche im Browser ist nur mit den
Nachbauten geprüft.

### Die Planansicht (Fahrplan-Schritt 3)

Die Bausteine der Planansicht prüft `npm test` ohne Browser:

- `plandaten.test.mjs` (dieselben Zahlen wie die Flächenbilanz, der Garten
  bleibt unverändert, Norden, Antippen wie im Editor, alle Texte, Steckbriefe,
  Legende, Rechenzeit) und
- `planblatt.test.mjs` (gültiges SVG, Ausschnitt, ruhiges Bild beim Verschieben,
  Etiketten ohne Überdeckung, jedes Zeichen in der Tabelle der Schriftbreiten,
  Datenfarben auch bei Farbsehschwäche, Rechenzeit und Größe auch im riesigen
  Garten).

Fehlen rough.js oder Caveat, sagt `tests/plan-pakete.mjs` das auf Deutsch.

### Rasen, Wege und Zauberstab (Fahrplan-Schritt 4)

Die Bausteine von Fahrplan-Schritt 4 prüft `npm test` ohne Netz – an künstlichen
Luftbildern mit bekannter Wahrheit (`tests/luftbild-kuenstlich.mjs`, dazu
Abwandlungen: Helligkeit, Grün, Drehung, Unschärfe) und an echten:

- `umriss.test.mjs` (Umrisse nachfahren, vereinfachen, teilen – höchstens 24
  Ecken),
- `analysebild.test.mjs` (Rahmen auf dem 0,15-m-Gitter, Grenze von 400.000
  Bildpunkten, Anfragen, Flugdatum je Kachel, ob sich Farb- und Infrarotbild
  decken, Laden mit Fehlern, Zeitgrenze und Abbruch, die Ablage – einmal je
  Garten, halbe Antworten werden geteilt, aber nicht gemerkt, auch Höhen mit
  einer Lücke genau auf dem Grundstück),
- `flaechen.test.mjs` (Rasen, Befestigtes und Pools – im Sommer und Winter, ohne
  Infrarot, an Kachelgrenzen, im Schatten, Beet und Teich nie; was schon
  eingezeichnet ist – gezeichnete Beete, auch ungenau gezeichnet, im Winter- und
  im Sommerbild –; Autos aus dem Sommerflug: Die Einfahrt kommt als eine Fläche
  – auch eine enge, mit zwei Autos nebeneinander oder im Hausschatten, und ein
  Stellplatz, kaum größer als das dunkelblaue Auto darauf –, Strauch, Hecke,
  Schuppen, Pool und kahle Erde bleiben, Autos, Anhänger, Spielhaus und
  Gartenhaus frei auf dem Rasen macht die Regel nicht zu Pflaster (Sommer und
  Winter, je sechs Lagen), ebenso wenig ein kleines Gartenhaus oder Spielhaus an
  einem 1 m breiten Weg und ein niedriges Häuschen mit dunklem Dach auf einer
  Platte, eine bekannte Hecke oder Krone ist kein Auto – auch auf heller Erde
  und grauem Mulch; ist sie nicht bekannt, vermerkt der Test den Fehler dort als
  „HINWEIS (offen)“ –, jede Schwelle der Regel hat ihre eigene Prüfung, ohne
  passende Erhebung ändert die Regel nichts, und ein gezeichnetes Beet neben
  einem Auto bleibt Beet; in Schritten kommt dasselbe heraus wie am Stück;
  Rechenzeit),
- `zauberstab.test.mjs` (Flutung und Stufen, Sperren – die Höhe sperrt nie –,
  „Kleiner“ und „Größer“ ohne neue Flutung, Rechenzeit),
- `flaechenvorschlaege.test.mjs` (Runden – Befestigtes nie in Runde 1 –, „schon
  im Plan“, welche Flächen des Plans die Suche kennt (`bekanntAusPlan`), was der
  Zauberstab nicht noch einmal anlegt (`schonEingezeichnet`), welche Hecken,
  Zäune und Bäume aus Plan und Höhenmodell keine Autos sind (`gehoelzFuerAutos`
  – jede Hecke so breit, wie sie ist), Antworten, alle Texte wörtlich, die
  längsten Texte),
- `luftbildzeile.test.mjs` (Flugdaten je Kachel, das aktuelle Luftbild für Rasen
  und Wege und den Zauberstab),
- `rasenwege.test.mjs` (die Kette auf einmal und in Häppchen, im Worker – auch
  der Zauberstab, mit dem echten Worker in Node nachgestellt –, Abbruch,
  Rückfall; der Plan geht mit: Ein gezeichnetes Beet am Rand wird im Winterbild
  kein „Weg“, der Rasen endet an ihm, eine gezeichnete kahle Hecke wird kein
  Stellplatz) und
- `luftbild-echt.test.mjs`: die echten Luftbilder zweier öffentlicher Orte (ein
  Wohnblock in Coesfeld im April, Münster-Roxel im Februar,
  `tests/daten/luftbild/`, Datenlizenz Deutschland – Zero) mit von Hand
  gezeichneter Wahrheit – wie viel Rasen und Befestigtes gefunden wird, was
  nicht vorgeschlagen werden darf, der Zauberstab an Wegen und Rasen, dazu
  Abwandlungen der echten Bilder (Helligkeit, Infrarot, Dunst). Was dort noch
  nicht stimmt, vermerkt er als „HINWEIS (offen)“.

`speicher.test.mjs` prüft das Speicherformat 6 (das Feld `flaechenvorschlaege`,
die Versionen 2 bis 6).

## Die Browser-Tests und was sie brauchen

Die Browser-Tests (`tests/*.test.cjs`) bedienen die App wie ein Mensch – am
Desktop und im Handy-Format – und prüfen jeden Schritt. `tests/browser.cjs`
startet dafür die App lokal und beendet sie danach wieder.

Mit `TEST_NEBENEINANDER=3` laufen drei Browser-Tests gleichzeitig gegen den
einen lokalen Server, die längsten zuerst; `zeichnen` und `planansicht` dabei in
Abschnitten (`tests/abschnitt.cjs`). Am Ende prüft `browser.cjs`, dass zusammen
wirklich jeder Teil gelaufen ist. Die Ausgabe eines Tests steht am Stück da,
darunter eine Übersicht mit der Dauer je Test. Rot ist ein Test auch, wenn seine
Schlusszeile fehlt, wenn eine Prüfung erst nach ihr scheitert oder wenn er
hängen bleibt (dieselben Regeln wie bei `npm test`, `tests/ausfuehren.cjs`).

Ein neuer Browser-Test gehört in die Liste `TESTS` in `browser.cjs`; ein neuer
Teil von `zeichnen` oder `planansicht` kommt von selbst in einen Abschnitt.

**Nur einzelne Teile:** `adresssuche`, `gaerten`, `rasen-bilanz`, `zeichnen`,
`zauberstab-bedienung`, `planansicht`, `vorschlaege` und `rasenwege` bestehen aus
Teilen mit Nummern (in der Ausgabe „--- Teil 8: …“). Wer an einer Stelle
arbeitet, startet die App (`npm run dev`) und in einem zweiten Terminal nur die
passenden Teile – mit der Adresse, die dort steht:

```bash
KATASTER=nachbau node tests/rasenwege.test.cjs http://localhost:5173/ 8,9
KATASTER=nachbau node tests/planansicht.test.cjs http://localhost:5173/ A4B,TB1.2
```

Bei `planansicht` nennt man eine Gruppe (A4B – sie steht in der Ausgabe in
Klammern hinter dem Teil) oder ein „T“ und die Nummer (TB1.2 ist Teil B1.2).
Immer dabei sind in `gaerten` der Teil 1 und in `rasen-bilanz` die Teile 1 und 2.
Vor dem Veröffentlichen zählt nur der ganze Lauf.

Sie brauchen Playwright mit Chromium (in den Claude-Sitzungen vorinstalliert,
bewusst nicht in `package.json`) und Netzzugriff auf `www.wfs.nrw.de`: Das
Kataster wird echt abgefragt (wenige Anfragen).

Luftbild und Adresssuche werden in den Tests nicht belastet – das Höhenmodell
auch nicht: Wo eine Suche Höhen braucht, antwortet der Nachbau
`tests/hoehen-nachbau.cjs`; sonst ist es gesperrt, und die Leiste sagt nach
„Automatisch erfassen“ „… Das Höhenmodell ist gerade nicht erreichbar – …“.

Den Adressdienst stellt jeder Test selbst nach. Wer zu einer Adresse will, nimmt
`waehleAdresse` aus `tests/adresse.cjs` (oder `sucheAdresse`, wenn die Treffer
geprüft werden): Nur einzutippen reicht nicht, gesucht wird erst mit Enter.

Bildschirmfotos der Tests landen in `tests/ausgabe/` (nicht im Git).

## Damit Prüfungen nicht wackeln

Damit eine Prüfung nicht scheitert, nur weil der Rechner gerade viel zu tun hat,
gibt es drei gemeinsame Helfer (geprüft in `testwerkzeuge.test.mjs`) – bitte
auch in neuen Prüfungen benutzen:

- `tippen.cjs` – zwei schnelle Tipps, Klicks oder Tastendrücke (`doppeltipp`,
  `doppelklick`, `zweimalTaste`) mit vorgegebenen Zeitpunkten. Playwright
  schickt jedes Ereignis erst, wenn die Seite das vorige verarbeitet hat;
  zeichnete sich die Karte gerade neu, lagen zwei Tipps sonst manchmal mehr als
  0,5 s auseinander. Ein echter Finger kennt das nicht; der Editor rechnet mit
  dem Zeitpunkt der Berührung. Auch die Uhr der Seite wartet dabei auf den
  zweiten Tipp: Sperren wie „0,4 s nach dem Öffnen zoomt die Karte nicht“ sind
  so auf jedem Rechner gleich zu prüfen – und auf Wunsch steht sie danach noch
  einmal still, damit der Test in Ruhe nachsehen kann (`nachsehen`).
- `geduld.cjs` – Zeitgrenzen im Browser: Es zählt der beste von mehreren
  Versuchen (`besterVersuch`), und was andere Programme gerade an Rechenzeit
  wegnehmen, wird herausgerechnet (`gedraenge`). Dazu die Schranke für die
  Nachbauten: Nach `dienst.schranke.zu()` halten sie ihre Antworten zurück, bis
  `dienst.schranke.auf()` sie freigibt – so sieht ein Test in Ruhe nach, was
  währenddessen zu sehen ist, statt feste Sekunden zu warten.
- `rechenzeit.mjs` – Rechenzeiten in den Tests ohne Browser: die Zeit des
  Prozessors statt der Uhr, der schnellste von mehreren Läufen, geeicht an einer
  kleinen Rechnung im selben Moment.

## Die Nachbauten der Dienste

### Das Kataster (`tests/kataster-nachbau.cjs`)

Antwortet das Kataster nicht (etwa weil der Dienst eine Arbeitsumgebung sperrt),
antwortet in ablauf, feinheiten, gaerten und rasen-bilanz statt seiner ein
Nachbau (`tests/kataster-nachbau.cjs`) – mit einer erfundenen Welt: dem
„Beispielweg“ an der Stelle, an die die Tests fliegen, mit Flurstücken und
Gebäuden genau dort, wo sie tippen (Flurstück A mit 9 Seiten, 7 Gebäuden und
abweichender amtlicher Fläche, sein Nachbar B, Flurstücke rund 100 und 200 m
weiter).

`tests/browser.cjs` prüft das einmal am Anfang (eine Anfrage, höchstens 8
Sekunden) und sagt es mit der Zeile „HINWEIS: Kataster nicht erreichbar – die
Tests antworten aus dem Nachbau (erfundene Grundstücke)“; ein einzeln
gestarteter Test prüft selbst. Erzwingen lässt sich das eine oder andere mit
`KATASTER=echt` bzw. `KATASTER=nachbau`.

Prüfungen, die an Werten des echten Orts hängen (Fläche, Name, Kennzeichen),
prüfen im Nachbau die erfundenen Werte und tragen den Vermerk „[Nachbau]“. Was
der Nachbau antwortet und dass seine Welt zu den Klick-Stellen der Tests passt,
prüft `tests/kataster-nachbau.test.mjs` (in `npm test`). Die echte Verbindung
zum Kataster prüft der Nachbau natürlich nicht.

### Das Höhenmodell (`tests/hoehen-nachbau.cjs`)

Statt des Höhenmodells antwortet in `vorschlaege`, `zeichnen`, `rasenwege` und
`zauberstab-bedienung` der Nachbau des Höhen-Dienstes
(`tests/hoehen-nachbau.cjs`) – mit einer erfundenen Szene auf dem Grundstück von
`zeichnen` (40 m × 30 m): ein Haus (es steht auch im nachgestellten Kataster),
zwei eigene Bäume, eine Hecke an der Ostgrenze, ein Häuschen, das nicht im
Kataster steht, ein Baum auf der Grenze und ein Nachbarbaum, dessen Krone
hereinragt.

Was die App daraus machen muss – Nummern, Runden, Titel, Begründungen –, steht
in seiner Liste `ERWARTET`; dass genau das herauskommt, prüft
`tests/hoehen-nachbau.test.mjs` (in `npm test`).

Er kann sich auch anders verhalten: nur das Standardbild (der Rückfall auf grobe
Klassen), gar nicht erreichbar, langsam, ganz flach, ganz durchsichtig (keine
einzige Höhe) oder mit einer Lücke genau auf dem Grundstück (`luecke` – ringsum
sind Höhen da); mit `{ auto: true }` steht ein 1,5 m hohes Auto auf dem
Stellplatz (nur im Höhenmodell – für den Zauberstab). Die echte Verbindung zum
Höhenmodell prüft er nicht.

### Das Luftbild (`tests/luftbild-nachbau.cjs`)

Statt des Luftbild-Dienstes antwortet in `rasenwege` und `zauberstab-bedienung`
(und in den Tests ohne Browser) der Nachbau `tests/luftbild-nachbau.cjs`:
Farbbild, Infrarotbild (bitgleich wie beim echten Dienst) und Flugdatum je
Kachel – von einer erfundenen Szene auf demselben Grundstück (die Szene des
Höhen-Nachbaus, dazu Terrasse, Weg, Stellplatz, Pool, Kies, ein Beet und sonst
Rasen), gezeichnet mit dem Generator künstlicher Luftbilder
`tests/luftbild-kuenstlich.mjs`.

Was daraus werden muss, steht in seiner Liste `ERWARTET` (Sommer und Winter);
dass genau das herauskommt, prüft `tests/luftbild-nachbau.test.mjs`.

Er kann auch anders: Winterflug, ohne Flugdatum, zwei Flüge, ohne Infrarot,
Infrarot um 0,1 m versetzt, Farbbild mit Status 500, gar nicht erreichbar,
langsam. Mit `{ streifen: true }` liegt dazu ein Pflanzstreifen aus kahler
Beet-Erde am Stellplatz und an der Südgrenze – im Winterbild sieht er aus wie
Pflaster (für die Prüfungen zu dem, was schon eingezeichnet ist).

Die Antworten des Archivs (Sommerbild) und die Kartenkacheln stellen die Tests
selbst nach. Die echte Verbindung zum Luftbild-Dienst prüft er nicht.

### Die Datenbank des Inselspiels (`tests/firebase-nachbau.cjs`)

Der Nachbau der Firebase-Datenbank ist unten bei den Tests des Inselspiels
beschrieben.

## Was jeder Browser-Test prüft

### `ablauf`

Der Hauptweg am Desktop: Start, Adresssuche, Grundstückswahl, Editor (Auswahl,
Griffe, Stapelfolge), eine neue Adresse und das Wiederöffnen des gespeicherten
Plans.

### `adresssuche`

`adresssuche` prüft das Suchfeld und die Regeln des Adressdienstes – ohne Netz,
der Dienst ist nachgestellt. Am Desktop, am iPhone 13 hochkant und quer und am
kleinsten Handy (320 × 568), je mit einer frischen Seite:

- Tippen allein fragt nie, auch nicht nach 3 s Warten;
- der Knopf „Suchen“: wann er zu sehen ist (15 Fälle), Tippfläche mindestens
  44 × 44, neben dem Text und nicht darauf; der Platzhalter ist ganz zu lesen,
  der Hinweis darunter steht in einer Zeile und auf weißem Grund (Teile 1 bis
  4);
- ein Tipp darauf: eine Anfrage, am Handy verliert das Feld den Fokus, alle
  Treffer sind ganz zu sehen und liegen auch über dem Bedienfeld, ein Tipp auf
  einen fliegt hin;
- Doppeltipp und Doppelklick auf „Suchen“ (eine Anfrage, kein Treffer gewählt –
  auch, wenn die Antwort schon gemerkt ist), Enter und noch einmal Enter, ein
  festgehaltenes Enter, der Weg ohne Maus: mit dem Tabulator auf den Knopf und
  auf jeden Treffer, Esc schließt sie (Teile 5 bis 8);
- Weitertippen: Die alten Treffer sind im selben Augenblick weg, die laufende
  Suche bricht ab, was noch wartete – die Nachfrage mit dem Bundesland, eine
  zweite Suche –, geht nicht mehr hinaus;
- zwischen zwei Anfragen liegt immer mindestens 1 s, gezählt ab der Antwort auf
  die vorige oder ab ihrem Abbruch; dieselbe Adresse fragt nur einmal, auch
  anders geschrieben, nach einem Fehler aber wieder – auch nach einer Antwort,
  die nicht ganz zu lesen ist; im Speicher des Browsers steht nichts davon;
  gemerkt werden höchstens 50 Antworten (Teil 11);
- „Meine Gärten“ (Teile 9 und 10): Eine laufende Suche bricht ab, wenn man die
  Liste aufschlägt, darin „Plan ansehen“ wählt oder einen Garten öffnet, „Garten
  erfassen“ tippt oder einen Garten aus einer Datei lädt – ihre Treffer
  verdrängen nichts davon; der Name eines Gartens im Feld bekommt keinen Knopf
  „Suchen“; solange der Editor offen ist, rührt sich das ausgeblendete Feld
  nicht und fragt nichts;
- schon getippt, bevor die App geladen ist (Teile 12 und 13): Enter lädt die
  Seite nicht neu und schreibt die Adresse nicht in die Adresszeile, der Text
  bleibt stehen, und danach steht „Suchen“ daneben.

Dass die Tastatur am iPhone wirklich zugeht und ihre Taste „Suchen“ heißt, zeigt
nur das Gerät.

### `feinheiten`

Zeitabläufe und Randfälle, am Desktop und im Handy-Format: die Suche (Nachfrage
mit Bundesland, Zeitlimit, Enter), die Grundstückswahl (Doppeltipp, langsame und
hängende Antworten des Katasters, mehrere Flurstücke), eine späte Antwort von
„Automatisch erfassen“ und die Reihe der Typen in kleinen Fenstern und am Handy
(Pfeile, Drehen).

### `gaerten`

„Meine Gärten“, am Desktop und im Handy-Format: Wiederfinden nach dem Neuladen,
die Liste, „Weiter planen“, Sichern und Laden als Datei, Löschen, die Übernahme
alter Pläne, beschädigte Einträge, Speicherfehler – und alles rund um „Garten
erfassen“: derselbe Garten nach „Schließen“, ein genau passender Garten, die
Rückfrage bei einer Überschneidung, Namen, ein langsames oder gestörtes
Kataster, ein Doppelklick.

Der Garten-Test (`tests/gaerten.test.cjs`) besteht aus Teilen mit je einer
frischen Seite; jede Kataster-Abfrage geht dabei nur einmal hinaus. Am Handy
steht jede Aktion der Liste in einer Zeile (Teil 8).

### `rasen-bilanz`

`rasen-bilanz` prüft den Rest-Rasen und die Flächenbilanz – und „Automatisch
erfassen“ am echten Kataster: die Gebäude mit ihrer Art und Herkunft (ihre
Etiketten nennen den Typ, wo Platz ist), der Rest bleibt offen, bis man
„Restfläche als Rasen“ wählt; kommt die Antwort erst danach, spart der
Rest-Rasen die Gebäude aus, und die Leiste rät nicht, „Rasen“ zu wählen (ihre
Texte stehen in `vorschlaege.js`).

Der Rasen folgt beim Zeichnen, Ziehen und Löschen; eine Hecke zählt als Grün,
auch nach einem Zug an ihrem Breiten-Griff (Teil 12); Gärten von früher werden
umgestellt, ohne dass das bloße Öffnen etwas speichert; die Zahlen der Bilanz
gehen genau auf und passen zu den Etiketten auf der Karte (der Editor misst wie
das Kataster); über Kreuz angetippte Ecken; ein Garten mit Objekten weit weg von
NRW öffnet sich trotzdem; die Karte am Handy hochkant und quer und in
verschiedenen Fenstergrößen – das Grundstück liegt nach dem Öffnen neben oder
unter ihr, nie von ihr verdeckt; die amtliche Fläche.

### `zeichnen`

`zeichnen` prüft die Werkzeuge des Editors – ohne Netz, an einem erfundenen
Grundstück (40 m × 30 m, einmal auch 30 m × 30 m, 7 m × 30 m und 12 m × 30 m),
das als Garten im Speicher liegt:

- Rückgängig und Wiederholen (Knöpfe und Tastatur, auch zweimal schnell, während
  die Leiste ihre Höhe ändert; wer danach gleich woanders hintippt oder das
  Handy dreht, findet die runden Knöpfe gleich wieder über der Leiste; ein Tipp
  oder Klick mit etwas Dauer dort, wohin sie gerade gleiten, gilt der Karte;
  eine dabei festgehaltene Pille zieht ihr Objekt genau mit; nach einem Zug über
  die Karte – mit Finger oder Maus, auch einem ganz kurzen, auch nah an den
  Knöpfen – zählt ein Tipp auf „Rückgängig“ gleich wieder; ein Finger, der auf
  „Rückgängig“ liegt, während die Knöpfe losgleiten wollen, behält den Knopf
  unter sich; Strg + Z lässt das ausgeblendete Adressfeld in Ruhe, auch im
  Namensfeld öfter gedrückt, als Buchstaben getippt sind),
- Bäume nacheinander (die Größe des nächsten Baums auch nach „Rückgängig“),
- Drehen (ein kleiner Zug dreht wenig – auch nachdem Leiste oder Flächenbilanz
  ihre Höhe geändert haben),
- Rechtecke (auch auf gedrehter Karte), neue Ecken und Ecken löschen, über Kreuz
  Gezeichnetes (auch aus Gärten von früher),
- Typ und Name (ein Name geht nicht verloren, wenn das Feld nicht verlassen wird
  – auch nicht beim Neuladen oder Wechsel in eine andere App; lange Namen
  gekürzt, auch mit Emojis, Flaggen und Hautfarben; Enter und Esc im Namensfeld,
  auch am Tablet mit Tastatur),
- Zaun und Hecke (auch mit neuem Typ oder langem Namen genau verschieben);
- Bäume in enger Reihe, zügig getippt und mit Doppeltipp (knapp daneben: mit
  Hinweis), kleine Fingerzüge an ihren Griffen, ein Tipp mit leicht verrutschtem
  Finger (an Ecke und Rand-Griff);
- Ecken löschen ohne Versehen (zweites Entf, Doppelklick, festgehaltene Taste);
- Doppelklicks aus Gewohnheit auf Knöpfe, auf die Pfeile der Typen-Reihe und auf
  Griffe (die Karte zoomt nicht);
- eine Fläche an ihrer ersten Ecke schließen (am Handy auch knapp daneben, auch
  bei einer L-förmigen Terrasse, einem Haus mit Versatz, einem kleinen Beet und
  einem Eckbeet – auch an seiner spitzen Ecke begonnen –, einem runden Teich und
  einem Beet mit sanftem Knick, dort auch mit der Maus genau auf den Punkt, auch
  am kleinsten Handy – fehlt dagegen noch eine Ecke nah an der ersten, ist ein
  Tipp knapp daneben diese Ecke: bei einem schmalen Weg, gerade, mit schrägem
  Ende, in L- oder U-Form und bei einer L-Terrasse oder einem Haus, an ihrem
  Absatz begonnen, auch mit einem Zwischenpunkt auf einer Seite, ebenso die
  andere Ecke einer Nische im Haus oder eines Abzweigs am Weg; am kleinsten
  Handy ganz nah daneben, bei einer leicht geknickten Seite oder bei einem
  Trapez-Beet ein Hinweis statt einer stillen falschen Form; ein Doppeltipp auf
  eine Ecke nah an der ersten schließt nichts; ein Rasen an einer schiefen
  Grenze, ein Trapez-Rasen, ein Beet am geknickten Zaun und ein Rasen mit
  sanftem Knick an der letzten Ecke schließen auch mit einem Tipp schräg
  daneben, mit der Maus schon mit einem Klick auf den Rand des Punkts; ein
  Eckbeet, am rechten Winkel begonnen, bekommt bei einem Tipp außen einen
  Hinweis statt einer Phantom-Ecke; „Rückgängig“ gleich nach dem Fertigstellen
  öffnet Fläche und Linie wieder);
- Formen ohne Fläche und Tipps zu nah an der vorigen Ecke (mit Hinweis);
- was ein Tipp neben einer Linie wählt;
- „Automatisch erfassen“, während schon gezeichnet wird (die Antwort des
  Katasters ist dabei nachgestellt – eine Garage mit ihrer Herkunft und dem
  Etikett „Garage · 80 m²“, ein Bauteil, das wegbleibt –, ohne Gebäude und ohne
  Funde im Höhenmodell – nachgestellt, ganz flach – wird nichts gespeichert; ist
  das Kataster nicht erreichbar, sagt die Leiste das, gespeichert wird nichts,
  und ein zweiter Versuch geht; ein Anbau am eigenen Haus wird ein Haus, ein
  Schuppen am Haus des Nachbarn bleibt ein Gartenhaus);
- die Etiketten von Gebäuden nennen den Typ nur, wo Platz ist (am Handy – iPhone
  SE und iPhone 13 – zeigt eine Garage am Haus nur ihre Zahl, eine frei stehende
  den Typ, nichts überdeckt sich; nach dem Hineinzoomen bekommt auch die Garage
  am Haus den Typ zurück, ihre Pille trägt ihn immer; am Desktop nach dem
  Herauszoomen nur die Zahl, nach dem Drehen der Karte wieder mit Typ; die
  Etiketten des Grundstücks und die Seitenlängen des angetippten Hauses zählen
  dafür nicht; ein Gebäude mit Namen zeigt immer „Name · Fläche“, auch dicht am
  Haus und auf seiner Pille);
- die Zeile mit dem Flugdatum des Luftbilds und der Knopf „Sommerbild“ (die
  Antworten des Luftbild-Dienstes sind nachgestellt, die Kacheln einfarbig, so
  dass ein Bildschirmfoto zeigt, welches Bild die Karte zeigt: Datum und Laub,
  an und aus – auch, solange die Kacheln des Sommerbilds noch laden –, ein
  Doppeltipp, solange das Archiv noch sucht, beim Schließen wieder das aktuelle
  Luftbild, Antworten gemerkt, Dienst nicht erreichbar oder mit Fehlermeldung,
  kein Sommerbild im Archiv, Kacheln des Sommerbilds, die scheitern (Status 500
  oder Fehlermeldung), gleiche Höhe vor und nach der Antwort – auch mit Meldung
  –, am Handy erst aufgeklappt (zugeklappt mit Sommerbild der Vermerk im Kopf),
  quer neben dem Kopf – auch mit langem Gartennamen und mit Meldung –, am
  kleinsten Handy ragt die Meldung nicht über den Knopf);
- ein Zaun an jeder Grundstücksgrenze (Desktop, Handy hochkant und quer);
- die Griffe eines Objekts am Südrand liegen frei (am Desktop in drei
  Fenstergrößen, am Handy; auch bei einem schmalen Grundstück, das größer zu
  sehen ist – ein breites Etikett rückt dort neben die runden Knöpfe, bei Beet
  und Baum; auch beim Zeichnen von Rasen reicht die Leiste nie bis an den
  Südzaun);
- die Seitenlängen eines Beets am Südrand oder in der Südost-Ecke liegen frei,
  nicht unter Leiste oder runden Knöpfen;
- der Nachbarbaum (heller gefüllt und gestrichelt – aus einem Bildschirmfoto
  gemessen –, sein Etikett mit Typ nur, wo Platz ist, nach dem Hineinzoomen
  wieder mit Typ, mit Namen immer „Walnuss · Ø 6 m“; in der Flächenbilanz für
  sich gezählt; Baum ↔ Nachbarbaum in der Zeile „Typ“, mit Rückgängig,
  Wiederholen und Strg + Z; nicht in der Reihe zum Zeichnen; am iPhone SE
  Etiketten, Zeile „Typ / Name“ und die aufgeklappte Flächenbilanz – dass
  „Nachbarbaum“ dort in der Typ-Auswahl abgeschnitten ist, wie schon
  „Gewächshaus“, vermerkt der Test als „HINWEIS (offen)“);
- die Leiste in Ruhe mit „Plan ansehen“ (Teile 66 bis 70, auch am iPhone SE
  der 3. Generation: der Knopf hinter „Schließen“, beim Einpassen zählt die
  Leiste – auch mit ihrem längsten Hinweis; ihre Höhe nach dem Bauplan von
  Fahrplan-Schritt 3 – wo sie eine Reihe höher wird, sagt es „HINWEIS (Bauplan
  6.4)“, und am kleinsten Handy quer, wo sie den Süden verdeckt, „HINWEIS
  (offen)“ mit ihrer Höhe mit und ohne den Knopf);
- das Grundstück bleibt so groß zu sehen wie vor Fahrplan-Schritt 4 (Teile 90
  bis 92: acht Handy-Größen und der Rechner, 40 m und 12 m breit, ohne und mit
  offenen Vorschlägen – gemessen gegen die Maße von damals –, und jeder Hinweis,
  den die Leiste nach einer Suche zeigen kann, hat Platz; beim Drehen des Handys
  höchstens 100 Layouts des Browsers, gezählt statt gestoppt);
- Hecken in echter Breite (Teile 71 bis 79, ihre Breite aus dem Bildschirmfoto
  gemessen, am Desktop bei drei Zoomstufen, am iPhone SE und 13 bei zwei: auch
  ohne Angabe und in Gärten von früher, der Zaun bleibt dünn; ein Tipp auf den
  Rand des Bands und knapp daneben; der Griff für die Breite mit Maus und
  Finger, auch auf gedrehter und gekippter Karte und an jedem Rand des
  Grundstücks; ein Schritt für „Rückgängig“, die nächste Hecke gleich breit,
  Hecke ↔ Zaun; ein Zaun, ein Baum (auch einer, der etwas breiter ist als die
  Hecke) oder ein Beet im Band bleibt antippbar – ein Gartenhaus, das nur ein
  Stück darunter liegt, nimmt ihr den Tipp nicht weg; die Etiketten neben dem
  Band – auch nicht auf dem einer anderen Hecke –, die Leiste nicht höher);
- am Handy Größen, Lage und Eingabe, die höhere Leiste beim Bearbeiten, die
  aufgeklappte Flächenbilanz – und das Drehen des Handys;
- eine abgebrochene Berührung an jeder der sechs Arten Griff – mitten im Zug und
  bevor er beginnt, auch mit zwei Fingern (wird nur der andere abgebrochen,
  zieht der am Griff weiter) – und die Maustaste, die über der Leiste (auch über
  einem ausgegrauten Knopf), der Flächenbilanz oder außerhalb des Fensters
  losgelassen wird oder deren Loslassen gar nicht ankommt (Teile 80 und 81:
  gespeichert, ein Schritt für „Rückgängig“, der nächste Zug bewegt nur die
  Karte);
- was Vorlese-Programme hören (Teile 82 bis 84: Der Test schreibt mit, was in
  den Ansagebereich kommt – jede Meldung einmal, mehrmals „Rückgängig“ oder
  „Wiederholen“ jedes Mal, nie die gewöhnlichen Hinweise und nie die Texte zum
  Ausmessen, auch nicht beim Drehen des Handys;
  `aria-pressed` ist auf jedem Weg genau dort gesetzt, wo der Knopf grün ist).

### `zauberstab-bedienung`

`zauberstab-bedienung` prüft den Zauberstab – ohne Netz, mit denselben
Nachbauten (Desktop, iPhone SE mit 320 und 375 Bildpunkten, ein Fenster von 520
× 700): die Zeile mit drei Teilen, Vorschau, „Übernehmen“ als ein Schritt,
Kleiner und Größer, ein Auto im Höhenmodell, der Hinweis „hoch“, Gebäude (auch
von Hand gezeichnet und nur im Kataster), außerhalb, keine Fläche, ein zu großes
Grundstück, Laden (langsam, nicht erreichbar, ohne Höhen), Esc und Abbrechen,
Doppeltipp und Doppelklick, das aktuelle Luftbild, was von außen kommt, wartet
auf das Ende der Vorschau, die Leiste am iPhone SE (jeder Satz in höchstens zwei
Zeilen, auch bei 320 Bildpunkten).

Dazu das Zusammenspiel mit Rasen und Wegen: Teil B wartet, solange der
Zauberstab gewählt ist, und kommt nach „Fertig“ als eigener Schritt; warten
Vorschläge hinter einer Vorschau, und man beendet den Zauberstab mit ihr (Esc,
„Abbrechen“), geht die Prüf-Karte nicht von selbst auf (Teile 35 und 36); Suche
und Zauberstab teilen Luftbild und Höhen (je eine Anfrage); kein Zauberstab in
der Prüf-Karte; das Sommerbild mit Teil A, Teil B und Zauberstab; der Zauberstab
rechnet im Web Worker – ohne ihn auf der Seite.

Dazu die Funde der Abnahme (Teile 25 bis 30): Kamen die Höhen erst mit einer
späteren Suche, nimmt der Zauberstab sie; „Schließen“ verliert den fertigen Teil
B nicht – mit einer Vorschau auf der Karte wie ohne; der Satz nach „Übernehmen“,
dieselbe Fläche nicht doppelt (mit einem anderen Typ oder unter einem Beet geht
sie weiter), von einem Rasen in Stücken nur das fehlende Stück; `touch-action`
an Knöpfen, Auswahlfeld und Link, die Reihe der Typen lässt sich weiter mit dem
Finger ziehen, gesperrte Knöpfe (auch „Ecke löschen“) sind blass.

Dazu: neu geladen mit einer Vorschau auf der Karte, während die Suche gerade
etwas gefunden hat (Teile 31, 32 und 34: Rasen und Wege, Bäume und Hecken und
nach „Automatisch erfassen“ auch das Haus sind da, die Vorschau ist nicht
gespeichert, kein Schritt für „Rückgängig“; ohne Neuladen kommt nichts doppelt),
und was Vorlese-Programme vom Zauberstab hören (Teil 33).

### `planansicht`

`planansicht` prüft das Blatt „Plan ansehen“ ohne Netz – Teil A an der Testseite
`tests/planansicht-seite.html` mit erfundenen Gärten in sieben Fenstergrößen
(Öffnen, Kopf, Steckbriefe, Zoomen und Ziehen, Legende, Schließen samt Verlauf,
Drehen, dunkles System, Schrift, Zeiten, Etiketten mit Emoji, Bilder mit
nachgestellter Farbsehschwäche), dazu, ob das Blatt flüssig bleibt (A17–A19,
iPhone 13 mit Pixeldichte 3 und iPhone SE): kein SVG-Filter und kein Mischmodus
im Blatt, die Körnung als feste Kachel über dem Plan; beim Zoomen und Ziehen je
Bild nur das Verschieben des fertigen Bilds (nach den Zählern des Browsers kein
Layout und kein Neuzeichnen); ein üblicher Zug (150 Bildpunkte, langsam wie
zügig) und schnelle Wischer zeichnen gar nicht neu, ein langer Zug genau einmal
und ohne Streifen ohne Plan; beim Antippen steht der Steckbrief da, bevor neu
gezeichnet wird.

(Die Zeiten selbst – etwa die längste Pause mit gebremstem Prozessor – prüft der
Test nicht, er zählt das Zeichnen; wie es sich am iPhone anfühlt, zeigt nur das
Gerät.)

Dazu die Funde der Prüfung nach dem Einmischen der Ruckel-Behebung: Ein
Doppeltipp auf ein Objekt, nach dessen erstem Tipp der Plan rückt, öffnet dessen
Steckbrief, ein Doppeltipp daneben keinen (ein Tipp an anderer Stelle zählt
gleich, ein Zug gleich danach verschiebt); schließt das Blatt mitten in einem
Zug oder Zoom, bleibt nichts davon zurück (kein Mauszeiger „grabbing“); gedreht,
während ein Finger zieht, steht das Blatt gleich ganz gemalt in der neuen Lage;
die Seite unter dem Blatt ist unsichtbar, solange es offen ist (nach jedem
Schließweg wieder zu sehen).

Teil B in der App (Liste und Editor-Knopf, Doppeltipp – auch dort, wo auf dem
Blatt danach der Plan liegt (iPhone 13 quer) –, eben getippter Name auch bei
vollem Speicher – schon der erste Tipp auf „Fertig“ wirkt –, gesperrte Tasten,
Baustein nicht ladbar, alter Plan ohne Umriss – die Meldungen auch für
Vorlese-Programme –, nur eigene Dateien, Zurück-Geste, Lizenzliste – auch in
einer Arbeitskopie, deren node_modules nur eine Verknüpfung ist – und der Link
„Lizenzen“ in der Quellenangabe der Karte: neuer Tab, seine Adresse liefert
genau `public/lizenzen.txt`, und die Quellenangabe verdeckt keinen Knopf der App
(iPhone SE, Rechner); das Kataster immer aus dem Nachbau).

Dazu die Funde der Prüfung des Einbaus: Dauert das Laden, und man öffnet
inzwischen die Prüf-Karte, zeichnet, schließt den Editor, öffnet einen anderen
Garten oder tippt in der Liste „Weiter planen“, geht das Blatt danach nicht auf;
ein Doppeltipp auf „‹ Zurück“ oder „Prüfen“ (Handy und Rechner) trifft mit dem
zweiten Tipp nicht die App darunter, andere Tipps zählen gleich wieder.

Und die Funde der Prüfung nach dem Einmischen der Ruckel-Behebung: Der Fokus
kommt auch dann auf „Plan ansehen“ zurück, wenn der Knopf beim Antippen keinen
Fokus bekommt (wie in Safari nachgestellt); nach dem Neuladen bei offenem Blatt
verlässt schon der erste Schritt zurück die App; Enter auf „‹ Zurück“
festgehalten öffnet das Blatt nicht gleich wieder; aus dem Editor des großen
Testgartens sind bei offenem Blatt Karte, Etiketten und Leiste unsichtbar und es
bleiben wenige Ebenen (vorher 320), danach steht der Editor Bildpunkt für
Bildpunkt wie vorher da.

### `vorschlaege`

`vorschlaege` prüft die Prüfung der Vorschläge – ohne Netz, am erfundenen
Grundstück von `zeichnen` (40 m × 30 m), das als Garten mit offenen Vorschlägen
im Speicher liegt (Desktop und iPhone SE, hochkant und quer):

- die Hinweise in Leiste und Flächenbilanz (offene Vorschläge zählen nicht mit),
  die Prüf-Karte mit genau den Texten aus `vorschlaege.js`, gestrichelte und
  nummerierte Vorschläge auf der Karte, „Stimmt“ (mit Herkunft), „Gibt es
  nicht“, „Überspringen“, „Später“ (auch Esc, auch nach dem Neuladen), ein Tipp
  auf Schild oder Krone (auch mit dem Finger), ein Doppelklick oder Doppeltipp
  auf eine Antwort (Teile 33 und 34: Er zählt einmal, auch wenn danach wieder
  ein Knopf an derselben Stelle liegt), Runde 1 und 2 in Ladungen zu höchstens
  10, „Alle n übernehmen“ als ein Schritt, der Hinweis am Ende;
- „Ändern“ (Griffe, ein Schritt mit allem Ziehen, ein winziger Zug am Griff
  beendet es nicht, „Löschen“, Rückgängig mitten darin) – und die beiden Fallen
  aus dem ersten Bau: Eine kleine Korrektur lässt den überlappenden Nachbarbaum
  nicht verschwinden, und kommt die Antwort des Katasters während eines Zugs
  oder während „Ändern“, setzt „Rückgängig“ nichts auf eine Zwischenlage; was
  von Hand gezeichnet ist, macht Vorschläge überflüssig;
- das Sommerbild während der Prüfung (die Antworten des Luftbild-Dienstes sind
  nachgestellt, die Kacheln einfarbig: von selbst an und wieder aus, selbst ein-
  oder ausgeschaltet, mit Laub keins, das Flugdatum kommt spät, die Prüfung
  endet, während das Archiv noch sucht);
- ein Vorschlag, der aus dem Bild ragt, rückt herein, ohne die übrigen Schilder
  unter die Leiste zu schieben; am iPhone SE passt die Karte (jede Knopfreihe
  eine Zeile, nichts ragt heraus, kein leerer Streifen, jede Begründung hochkant
  ganz, die runden Knöpfe frei, das Grundstück nicht verdeckt) – quer vermerkt
  der Test eine abgeschnittene Begründung als „HINWEIS (offen)“.

Dazu die Suche selbst – „Automatisch erfassen“ und „Automatisch ergänzen“ mit
dem nachgestellten Höhen-Dienst `tests/hoehen-nachbau.cjs` (seine Szene steht
auf demselben Grundstück; geprüft in `npm test`) und nachgestelltem Kataster:
was die Leiste währenddessen sagt (der Knopf gesperrt), dass die Prüfung von
selbst beginnt – mit genau den Vorschlägen, die der Nachbau verspricht (Nummern,
Runden, Texte, Lage), gefragt mit 15 m Rand –, Antworten, Neuladen, dass
„Automatisch ergänzen“ nur Neues vorschlägt (auch die Garage aus dem Kataster)
und sonst „Nichts Neues gefunden …“ sagt, ein Doppelklick auf „Automatisch
erfassen“, Höhenmodell oder Kataster nicht erreichbar, ein Grundstück zu groß
für die Höhen, Zeichnen während der Suche (die Zeichnung bleibt, ein dabei
gesetzter Baum kommt nicht als Vorschlag; kommen die Vorschläge, während eine
Ecke gezogen wird, warten sie bis zum Loslassen und sind ein eigener Schritt),
„Schließen“ bricht die Suche samt ihren Anfragen ab, „Rückgängig“ und
„Wiederholen“ danach, der Rückfall auf grobe Höhenklassen, das Sommerbild, und
am iPhone SE die Leiste mit den längsten Hinweisen der Suche (das Grundstück
bleibt frei), die Prüf-Karte und „Alle 3 übernehmen“ mit dem Finger.

Dazu je eine Prüfung für die Funde der Prüfung von Fahrplan-Schritt 2:
„Rückgängig“ gleich nach „Vorschläge prüfen“ öffnet keine Zeichnung unter der
Prüf-Karte; ein Doppeltipp auf ein Schild zoomt nicht (Desktop, iPhone 13);
Schilder am Bildrand stehen ganz im Bild, und nach dem Drehen des Handys rückt
die Karte den Vorschlag wieder herein (iPhone SE und 13 – am iPhone SE quer
bleibt über der hohen Leiste kaum Platz, das vermerkt der Test als „HINWEIS
(offen)“); scheitert die Suche bei offener Prüf-Karte, kommt die Meldung nach
„Später“; Neuladen mitten in „Ändern“; ein Höhenbild ohne Daten und eine Antwort
des Katasters ohne Liste von Gebäuden gelten wie „nicht erreichbar“ (liefert der
Dienst danach wieder Höhen, bringt das nächste „Automatisch ergänzen“ im selben
Editor die Vorschläge); „7 Vorschläge offen“ in „Meine Gärten“; ein offener
Nachbarbaum bleibt offen; „von 6“ bleibt; der Fokus folgt der Prüf-Karte
(Tastatur); „Später“ trifft am Handy auch knapp daneben.

Und die Hecken in echter Breite (Teil 30): ein Vorschlag so breit wie erkannt,
mit gestricheltem Rand, auch am Rand des Bands antippbar (Prüf-Karte und Leiste
nennen dieselbe Breite); nach „Stimmt“ genauso breit im Plan; mit „Ändern“ am
Griff eingestellt – ein Schritt für „Rückgängig“.

Dazu eine abgebrochene Berührung, während „Ändern“ läuft (Teil 31: was wartete,
kommt danach an die Reihe), und eine Lücke im Höhenbild genau auf dem Grundstück
(Teil 32: „nicht erreichbar“, das nächste „Automatisch ergänzen“ fragt neu).

### `rasenwege`

`rasenwege` prüft Rasen und Wege in der Suche und Prüfung – ohne Netz, mit den
Nachbauten von Luftbild, Höhenmodell und Kataster, am Grundstück von `zeichnen`
(Desktop und iPhone SE): der ganze Ablauf A → B (Teil B wartet, solange Teil A
geprüft wird; Runde 1 mit „Alle 7 übernehmen“, jedes Rasen-Stück ein eigenes
Objekt; Pool, Stellplatz, Weg und Terrassen einzeln), „Rückgängig“ je Teil
(auch, wenn Teil B ankommt, während Teil A schon beantwortet wird), Neuladen,
„Automatisch ergänzen“ danach, Winterbild (Teil A mit Sommerbild, Teil B auf dem
aktuellen Luftbild – auch wenn das Sommerbild von Hand an war), ein spätes
Flugdatum, ohne Infrarot, Luftbild-Dienst aus, ein zu großes Grundstück (in
diesen drei Fällen steht nur der Satz zu Rasen und Wegen in der Leiste – mit dem
zu Bäumen und Hecken davor wäre er zu lang), die Rechnung im Web Worker (die
Seite bleibt mit 4-fach gedrosseltem Prozessor bedienbar; „Schließen“ beendet
ihn), „Meine Gärten“ und „Prüfen“ auf dem Blatt „Plan ansehen“, am iPhone SE die
kurze Statuszeile.

Dazu, was schon eingezeichnet ist: im Winterbild ein gezeichnetes Beet aus
kahler Erde neben dem Stellplatz und die gezeichnete Terrasse – „Automatisch
ergänzen“ schlägt nichts davon noch einmal vor, Stellplatz und Rasen enden am
Beet, mit Web Worker wie ohne (in Häppchen); beim Erfassen geht das eben
übernommene Haus mit.

Dazu die Funde der Abnahme (Teile 15 bis 23): Neu geladen, während Teil B fertig
wartet (auch mit gewähltem Zauberstab), sind seine Vorschläge offen, ohne neues
Luftbild – und bringt er nichts Neues, wird nichts gespeichert; über die Grenze
A/B zurück und neu geantwortet, kommt Teil B wieder, nach „Später“
zurückgenommen bleibt er weg, „Plan ansehen“ zählt derweil wie der Editor; nach
einem Versuch ohne Infrarotbild fragt der nächste neu; „Restfläche als Rasen“
und eine selbst gezeichnete Terrasse machen Vorschläge überflüssig, „Rückgängig“
bringt sie wieder; Neuladen mitten in „Ändern“ in Teil B.

Ist Teil A beantwortet, während Rasen und Wege noch gesucht werden, sagt die
Leiste das, und die Knöpfe der Suche sehen gesperrt aus (iPhone 13); „Nichts
Neues gefunden …“ steht nie vor „Suche Rasen und Wege …“; nach der letzten
Antwort auf Teil A übernimmt ein Tipp an derselben Stelle nicht gleich „Alle 7“
(Tipps mit vorgegebenen Zeitstempeln; daneben und mit der Tastatur sofort); ohne
Infrarot stimmt der Satz auch, wenn alles geprüft ist.

Dazu die Funde der Endprüfung (Teile 25 bis 28): „Rückgängig“ gleich nach dem
Eintreffen von Teil A, während Teil B wartet – Editor, Blatt und Speicher zählen
dasselbe, „Wiederholen“ bringt Teil A wieder –; am kleinsten Handy (320 × 568)
steht das Grundstück zu Beginn von Teil B wieder ganz im Bild, auch wenn der
Nachbarbaum die Karte verschoben hatte (selbst verschoben bleibt sie stehen).

Und breite Hecken im Plan (Teil 24): Rasen und Wege kommen daneben wie sonst,
die Rechnung kennt ihre wirkliche Breite, und wo sie auf dem übernommenen Rasen
liegen, zählt die Flächenbilanz nichts doppelt.

Dazu: neu geladen mitten in „Ändern“, während die Suche gerade etwas gefunden
hat (Teil 29: Diese Vorschläge sind offen, die Antwort geht mit), und was
Vorlese-Programme von Suche und Prüfung hören (Teil 30).

### `grundriss3d`

`grundriss3d` prüft die 3D-Seite am Desktop und im Handy-Format: Szene wird
gezeichnet, jedes Möbel steht in seinem Raum, keine Wände überlappen, weder
Mauer noch Möbel ragen durchs Dach, nichts flackert (Fußböden und Teppiche mit
Abstand, genauer Tiefenpuffer), Dachfenster im Bad, Abstellraum (Tür an der
gebauten Stelle, alles Gewünschte da, Verteiler und Stromkasten frei, nichts
ragt in die Decke unter der Empore, im Alltag alle Fronten zu und mindestens 80
cm Gang, der Umschalter Fronten zu / Innenleben / Wäscheständer wirkt, beim
Öffnen stößt nichts an, Bügelbrett auf Arbeitshöhe, Flügel des Wäscheständers
waagerecht, vor der Roboter-Nische ist der Boden frei, Luftentfeuchter nicht vor
Router und Kabelkanal; die Planungsmappe hat dieselben Maße wie das Modell und
passt aufs Handy), die drei Ansichten, beide Ebenen (1. OG und DG mit Empore),
Raumwahl, Antippen eines Möbels, Rundgang.

WebGL läuft dabei ohne Grafikkarte (SwiftShader); kein Netz nötig.

### `inselspiel`, `zuzweit`, `zuzweit-verbindung`

Das Inselspiel hat drei eigene Browser-Tests im Handy-Format: `inselspiel`
(kurze Anleitung, Siegziel, Spielstände), `zuzweit` (gemeinsamer Start, Tempo
und Pause vom Gastgeber, ruhige Fahrt beim Gast, kein Spielstand geht verloren)
und `zuzweit-verbindung` (Eröffnen, Beitreten, Meldungen bei fehlender Freigabe
oder Funkstille). Sie spielen zu zweit in zwei Fenstern über die echten Knöpfe.

Die Firebase-Datenbank ist dabei nachgebaut (`tests/firebase-nachbau.cjs`): Es
geht nichts ins Netz und nichts in die echte Datenbank – die echte
Firebase-Strecke prüfen sie also nicht.
