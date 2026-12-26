# Grünriss

Ein **Garten-Planungstool** für Privatleute in Nordrhein-Westfalen (NRW).
Nutzer:innen sollen auf dem aktuellen Luftbild ihres Grundstücks ihren Garten
planen können.

Diese Datei gibt einen kurzen Überblick und hält die Konventionen fest, damit
auch Nicht-Programmierer:innen dem Projekt folgen können. Die Einzelheiten
stehen im Ordner `docs/` – dorthin führen die Pfeile (→).

## Aktueller Stand

Zwei Zählungen: Die Grundlagen der App heißen „Schritt 1“, „Schritt 2“ und
„Schritt 3a“ (so stehen sie auch im Code). Seit Dezember 2026 gilt für alles
Weitere ein eigener **Fahrplan** in fünf Schritten. Vier davon sind umgesetzt.

**Schritt 1 – Karte und Adresssuche.** Grünriss zeigt das aktuelle Luftbild des
Landes als Karte über den ganzen Bildschirm. Man tippt eine Adresse in NRW ein,
sucht sie mit Enter oder „Suchen“, wählt einen Treffer, und die Karte fliegt
dorthin.

**Schritt 2 – Grundstück auswählen.** Man tippt auf sein Grundstück – besteht es
aus mehreren Stücken („Flurstücken“), auf jedes. Die Grenzen kommen aus dem
Kataster, dem amtlichen Verzeichnis der Grundstücke und Gebäude. Alles außerhalb
wird weiß; dazu stehen die Seitenlängen in Metern und die Fläche in m².
→ [karte-und-grundstueck.md](docs/karte-und-grundstueck.md) (auch zu Schritt 1)

**Schritt 3a – Garten zeichnen (der Editor).** Man trägt ein, was da ist: Haus,
Terrasse, Weg, Beet und Rasen als Flächen, Bäume als Kreise, Zaun und Hecke als
Linien. Alles lässt sich verschieben, ändern, benennen und löschen;
„Rückgängig“ nimmt jeden Schritt zurück. Die Flächenbilanz zeigt, wie viel vom
Grundstück bebaut, befestigt, Wasser, grün oder noch offen ist. → [editor.md](docs/editor.md)

**Meine Gärten.** Jeder Plan wird von selbst gespeichert, im Browser auf diesem
Gerät. Beim nächsten Start steht er in der Liste „Meine Gärten“. Als Datei
gesichert, lässt er sich auf ein anderes Gerät mitnehmen. → [gaerten.md](docs/gaerten.md)

**Fahrplan-Schritt 1 – Gebäude, Flugdatum, Sommerbild.** Der Knopf „Automatisch
erfassen“ holt die amtlichen Gebäude in den Garten, jedes mit seiner Art (Haus,
Garage, Gartenhaus …). Die Flächenbilanz sagt, von wann das Luftbild ist. Stammt
es nicht aus dem Sommer, legt „Sommerbild“ die jüngste Sommeraufnahme aus dem
Archiv darüber. → [gebaeude-und-luftbild.md](docs/gebaeude-und-luftbild.md)

**Fahrplan-Schritt 2 – Bäume, Hecken, Gartenhäuser.** Danach sucht „Automatisch
erfassen“ im Höhenmodell des Landes – es sagt, wie hoch etwas über dem Boden
steht. Jeder Fund ist erst ein Vorschlag und zählt noch nicht. Die Prüf-Karte
zeigt ihn, und man antwortet „Stimmt“, „Ändern“ oder „Gibt es nicht“. Was später
noch fehlt, sucht „Automatisch ergänzen“. → [baeume-und-hecken.md](docs/baeume-und-hecken.md)

**Fahrplan-Schritt 3 – „Plan ansehen“.** Der Garten erscheint wie auf einem Blatt
Papier: als Buntstift-Skizze oder sauber gezeichnet, mit Legende, Maßstab und
Nordpfeil. Ein Tipp auf ein Objekt zeigt seine Maße und woher es kommt. Das Blatt
ist nur zum Ansehen; Teilen und Drucken kommen später. → [planansicht.md](docs/planansicht.md)

**Fahrplan-Schritt 4 – Rasen und Wege, Zauberstab.** Die Suche schlägt auch
Rasen, Terrassen, Wege, Stellplätze und Pools vor – aus dem aktuellen Luftbild.
Mit dem Zauberstab tippt man in eine Fläche, und Grünriss fährt ihren Rand nach.
(Im Code heißen Bäume und Hecken „Teil A“, Rasen und Wege „Teil B“.)
→ [rasen-wege-zauberstab.md](docs/rasen-wege-zauberstab.md)

**Geplant (jeweils als eigener, späterer Schritt des Fahrplans):**

- Fahrplan-Schritt 5 – Sonnenkarte und Boden.
- Die Überarbeitung der Handy-Bedienung (u. a. die Leiste im Querformat,
  siehe die „HINWEIS (offen)“ der Tests).

## Wo steht was

**Die Regel:** Vor einer Änderung an einem Bereich seine Datei in `docs/` lesen,
danach dort nachtragen. CLAUDE.md bleibt kurz: Hier stehen nur der Überblick und
was überall gilt.

- [karte-und-grundstueck.md](docs/karte-und-grundstueck.md) – Karte, Adresssuche, Grundstück, Dienste, Lizenzen.
- [editor.md](docs/editor.md) – zeichnen und bearbeiten, Hecken, Rückgängig, Rest-Rasen, Flächenbilanz, Maße.
- [gaerten.md](docs/gaerten.md) – „Meine Gärten“, Sichern und Laden, das Speicherformat und seine Versionen.
- [gebaeude-und-luftbild.md](docs/gebaeude-und-luftbild.md) – Gebäude aus dem Kataster, Flugdatum, „Sommerbild“.
- [baeume-und-hecken.md](docs/baeume-und-hecken.md) – Höhenmodell, Erkennung, Vorschläge, Prüf-Karte, Ablauf der Suche.
- [planansicht.md](docs/planansicht.md) – das Blatt „Plan ansehen“: was es zeigt, Zoomen, Steckbrief, Grenzen.
- [rasen-wege-zauberstab.md](docs/rasen-wege-zauberstab.md) – Rasen, Wege und Pools, der Zauberstab, ihre Grenzen.
- [tests.md](docs/tests.md) – was jeder Test prüft und wie die Dienste nachgebaut sind.
- [bonus-seiten.md](docs/bonus-seiten.md) – Inselspiel, Weißwein-Kompass, Kegelpegel, Obergeschoss in 3D, Abstellraum.

## Regeln, die man leicht übersieht

- **Offene Vorschläge zählen nirgends mit** – nicht in der Flächenbilanz, nicht
  auf dem Blatt, nicht beim Rest-Rasen (dem Rasen, der die freie Fläche füllt).
- **„Alle übernehmen“ gibt es nur für Sicheres.** Nachbarbäume, Gartenhäuser aus
  dem Höhenmodell, Terrassen, Wege, Stellplätze und Pools kommen immer einzeln.
- **Eine Antwort gilt:** Was jemand geprüft hat, schlägt keine Suche wieder vor –
  außer das Land hat neu gemessen oder neu geflogen.
- **Drei Entscheidungen der Nutzerin:** Sichere Rasenflächen darf man auf einmal
  übernehmen. Ein Rasen um Beete herum kommt in Stücken. Rasen und Wege prüft
  man auf dem aktuellen Luftbild, nicht auf dem Sommerbild.
- **Ohne Kataster keine Suche:** Antwortet es nicht, fragt Grünriss auch das
  Höhenmodell nicht – Dächer sähen sonst aus wie Baumkronen. Und ohne Höhen
  sucht es keinen Rasen und keine Wege.
- **Was von außen kommt, wartet:** Antworten der Dienste kommen nie mitten in ein
  Ziehen, ein „Ändern“ oder eine Vorschau des Zauberstabs. Sie sind ein eigener
  Schritt für „Rückgängig“.
- **Doppeltipps:** Rückt nach einem Tipp etwas anderes an dieselbe Stelle, trifft
  der zweite Tipp es nicht – im Editor und auf dem Blatt binnen 0,5 s und höchstens
  12 Bildpunkte daneben (die Grundstückswahl hat eigene Werte in ihrer Datei).
- **Das bloße Öffnen eines Gartens speichert nichts** – außer, was das Kataster
  dabei neu zu seinen Flurstücken liefert (etwa den Umriss, der einem alten Plan
  noch fehlt). Welche Flurstücke dazugehören, ändert sich nie stillschweigend.
- **Das Speicherformat nur mit neuer Versionsnummer ändern** (jetzt 6, in
  `src/gaerten.js`). Ältere Gärten und Dateien bleiben lesbar.
- **Überall dieselben Zahlen:** Gemessen wird wie im Kataster (`src/messen.js`).
  Zahlen und Namen auf den Etiketten schreibt `src/beschriftung.js`, im Editor wie
  auf dem Blatt.
- **Ein Wert für die Heckenbreite:** Ohne gespeicherte Breite gilt überall
  `HECKE_BREITE_M` aus `src/typen.js` – Editor, Planansicht und Flächenbilanz.
- **Alle Texte einer Sache stehen an einer Stelle:** die Suche und die Prüfung in
  `src/vorschlaege.js`, Rasen, Wege und Zauberstab in
  `src/flaechenvorschlaege.js`. Nur „Plan ansehen“ hat drei: was es über den
  Garten sagt (Kopf, Steckbrief, Legende) in `src/plandaten.js`, Knöpfe und kurze
  Meldungen in `src/planansicht.js`, die Meldungen beim Öffnen in `src/main.js`.
- **Neue lange Texte gehören auch in `LAENGSTE_TEXTE`** am Ende ihrer Datei – wenn
  sie in der Leiste unten oder in der Prüf-Karte stehen. Damit misst der Editor,
  wie viel Platz sie brauchen, bevor er das Grundstück einpasst.
- **Neue Meldungen im Editor** gehen über `zeigeMeldung` oder `einmalHinweis`
  (`src/editor.js`). Nur dann hören sie auch Vorlese-Programme (VoiceOver).
- **Schwellen der Erkennung und Maße des Blatts** stehen oben in ihrer Datei, meist
  unter `STANDARD`, der Grund einer Änderung daneben im Kommentar.
- **Luftbild und Höhen holt der Editor nur einmal,** bis man ihn schließt. Suche
  und Zauberstab teilen sie sich; gemerkt wird nur, was vollständig ankam.
- **Farben für Daten nur gemeinsam und geprüft ändern** – auch für Farbsehschwäche:
  `--bilanz-…` in `src/style.css`, `PLAN_TYPEN` in `src/planblatt.js`.
- **Die Adresssuche hält sich an die Regeln ihres Dienstes,** sonst sperrt er die
  App: Vorschläge beim Tippen verbietet er – gefragt wird nur nach Enter oder
  „Suchen“. Dazu höchstens eine Anfrage pro Sekunde, und nichts zweimal
  (`frageNominatim` in `src/main.js`). → [karte-und-grundstueck.md](docs/karte-und-grundstueck.md)
- **Das Repository ist öffentlich:** Keine echten Adressen, keine Namen, keine
  Koordinaten privater Gärten in Code, Tests, Kommentaren oder Commits – nur
  erfundene Gärten und die öffentlichen Prüfdaten in `tests/daten/`.
- **`hidden` hat Vorrang:** Was im HTML so markiert ist, bleibt unsichtbar (die
  Regel oben in `src/style.css` nicht entfernen).
- **Die Planansicht kommt ohne SVG-Filter aus** (Bildeffekte des Browsers) – mit
  ihnen ruckelte sie am iPhone.
- **Nach jedem neuen Paket (fremder Baustein) die Lizenzliste neu erzeugen:**
  `node werkzeuge/lizenzen-erzeugen.mjs` (mit `--pruefen` vergleicht es nur).
- **rough.js und die Schrift Caveat bleiben in genau ihrer Fassung.** Nur zu ihr
  passen die Zeichenbreiten in `src/schriftmasse.js`.

## Technik

- **Build-Tool:** [Vite](https://vitejs.dev/) (schneller Dev-Server + Build) –
  startet die App zum Ausprobieren und packt sie zum Veröffentlichen.
- **Karte:** [MapLibre GL JS](https://maplibre.org/) (freie Karten-Bibliothek).
- **Adresssuche:** [Nominatim](https://nominatim.org/) (OpenStreetMap, kostenlos).
- **Daten des Landes NRW:** Luftbild, Kataster und Höhenmodell. Höhen und das
  Luftbild zum Rechnen holt Grünriss nur auf Knopfdruck.
- **Rechnen im Hintergrund:** Rasen, Wege und Zauberstab rechnet ein eigenes
  kleines Programm neben der Seite (ein „Web Worker“). So bleibt sie bedienbar.
- **Schriften und Buntstift-Striche** (Geist, Caveat, rough.js) stecken in der
  App selbst – kein fremder Server.
- Reines JavaScript (kein Framework), damit der Code leicht lesbar bleibt.

## Projektstruktur

Eine Zeile je Datei. Mehr zu jeder steht in `docs/`, in der Datei ihres Bereichs.

```
index.html                 Grundgerüst: Karte, Leisten, Prüf-Karte, Blatt „Plan ansehen“
src/                       die App
  main.js                  Start: Karte, Adresssuche, „Meine Gärten“; oben die Einstellungen
  style.css                die Gestaltung
  grundstueck.js           Flurstücke wählen, den Rest ausblenden, bemaßen
  gaerten.js               Gärten speichern, prüfen, als Datei sichern und laden
  rueckfrage.js            Rückfrage-Fenster mit beschrifteten Knöpfen
  editor.js                der Editor: zeichnen, bearbeiten, suchen, prüfen, Zauberstab
  typen.js                 Objekt-Typen: Name, Farben, Stapelfolge, Gruppe der Flächenbilanz
  formen.js                Formen ändern: drehen, Rechteck, Heckenbreite, Fläche schließen
  verlauf.js               Rückgängig und Wiederholen
  messen.js                Längen und Flächen messen, wie im Kataster
  beschriftung.js          Zahlen und Namen auf den Etiketten
  bilanz.js                Rest-Rasen und Flächenbilanz rechnen
  bilanzkarte.js           die Karte mit der Flächenbilanz oben im Editor
  luftbild.js              nach Flugdatum und Sommerbild fragen, Antworten lesen
  luftbildzeile.js         die Zeile mit dem Flugdatum, der Knopf „Sommerbild“
  bestand.js               amtliche Gebäude mit ihrer Art aus dem Kataster holen
  hoehen.js                das Höhenmodell holen und lesen
  erkennung.js             Bäume, Hecken und Gartenhäuser in den Höhen erkennen
  vorschlaege.js           Vorschläge ordnen – und alle Texte der Suche und Prüfung
  pruefung.js              der Ablauf der Prüfung: was eine Antwort bewirkt
  vorschlagkarte.js        die Prüf-Karte (steht dann an Stelle der Leiste)
  analysebild.js           das Luftbild zum Rechnen holen und aufbereiten
  flaechen.js              Rasen, befestigte Flächen und Pools darin finden
  umriss.js                aus Bildpunkten Umrisse mit wenigen Ecken machen
  zauberstab.js            vom Tipp aus den Rand einer Fläche nachfahren
  flaechenvorschlaege.js   Vorschläge für Rasen und Wege – und alle Texte dazu
  rasenwege.js             die Rechnung für Rasen, Wege und Zauberstab im Ganzen
  rasenwege-worker.js      das kleine Programm neben der Seite, das sie ausführt
  hintergrund.js           startet es; geht das nicht, rechnet die Seite selbst
  planansicht.js · planansicht.css  das Blatt „Plan ansehen“: Bedienung und Gestaltung
  plandaten.js             aus einem Garten den Plan rechnen; was das Blatt über ihn sagt
  planblatt.js             den Plan zeichnen
  schriftmasse.js          Breite jedes Zeichens von Caveat und Geist (erzeugt)
tests/                     die automatischen Tests
  *.test.mjs               prüfen die Bausteine ohne Browser (npm test)
  *.test.cjs               bedienen die App im Browser (npm run test:browser)
  alle.mjs · browser.cjs   starten sie; browser.cjs startet dafür auch die App
  ausfuehren.cjs · abschnitt.cjs  gemeinsamer Teil der beiden Startprogramme
  tippen.cjs · geduld.cjs · rechenzeit.mjs  Helfer gegen wacklige Prüfungen
  adresse.cjs              eine Adresse eintippen, suchen und wählen
  *-nachbau.cjs            antworten statt der echten Dienste (Kataster, Höhen, Luftbild …)
  kuenstlich.mjs · luftbild-kuenstlich.mjs  künstliche Gärten und Luftbilder
  luftbild-echt.mjs        liest die echten Luftbilder öffentlicher Orte aus daten/
  png-schreiben.mjs        kleine Bilder für die Tests
  plan-pakete.mjs          sagt auf Deutsch, wenn rough.js oder Caveat fehlt
  planansicht-seite.html   Testseite der Planansicht
  daten/                   Prüfdaten: echte Antworten der Dienste, erfundene Gärten
werkzeuge/                 kleine Programme, von Hand gestartet
  lizenzen-erzeugen.mjs    schreibt public/lizenzen.txt aus dem echten Bau
  lizenztexte/             Lizenztexte, die keinem Paket beiliegen
  schriftmasse-erzeugen.cjs  misst die Zeichenbreiten neu
  abstellraum-bilder.cjs   macht die Ansichten für die Mappe des Abstellraums
public/                    wird unverändert mit veröffentlicht
  lizenzen.txt             Lizenztexte aller fremden Bausteine (erzeugt)
  luftbild-holen.html      vorübergehende Testseite zu Fahrplan-Schritt 4
  inselspiel.html          Insel-Aufbauspiel (Bonus)
  manifest.webmanifest · sw.js  damit es als App und ohne Internet läuft
  icon-192.png · icon-512.png · apple-touch-icon.png  seine Symbole
  weisswein.html · weisswein-vorschau.png  Weißwein-Kompass (Bonus), Vorschaubild
  kegelpegel.html · kegelpegel-*  Punktestand der Kegelpegel-Olympiade (Bonus), Bilder
  grundriss-3d.html        Obergeschoss in 3D (Bonus)
  vendor/three-r170.min.js  three.js, die 3D-Bibliothek dafür
  abstellraum-planung.html · abstellraum-ansicht-*.jpg  Planungsmappe mit Ansichten
docs/                      die Einzelheiten, siehe „Wo steht was“
CLAUDE.md                  diese Übersicht
README.md                  kurze Einführung: starten, bedienen
KEGELPEGEL.md              Bedienung und Einrichtung des Olympiade-Punktestands
MEHRSPIELER.md             zu zweit im Inselspiel
Automatisierung_dors93.md  Fallbeschreibung: wie das Inselspiel entstanden ist
```

## Veröffentlichung

Jeder Push (das Hochladen von Änderungen) auf den Live-Branch, den
veröffentlichten Zweig, wird per GitHub Actions automatisch gebaut und auf
GitHub Pages veröffentlicht (`.github/workflows/deploy.yml`). Live-Adresse:
`https://dors93-create.github.io/App-Gartenplanung/`.

Arbeitsweise (so vereinbart am 24.11.2026): Änderungen entstehen auf einem
eigenen Zweig und werden im Browser getestet. Sind die Tests bestanden, kommen
sie ohne weitere Rückfrage in den Live-Branch
`claude/grunriss-initial-setup-Fawpx` – und sind damit veröffentlicht.

## Tests

Vor jeder Veröffentlichung laufen die automatischen Tests:

```bash
npm test                               # ohne Browser, etwa anderthalb Minuten
npm test -- bilanz umriss              # nur einzelne Dateien davon
npm run test:browser                   # alle Browser-Tests, rund eine Stunde
TEST_NEBENEINANDER=3 npm run test:browser  # drei zugleich, gut 20 Minuten
TEST_PORT=5301 npm run test:browser    # mit einem anderen Port (sonst 5199)
KATASTER=nachbau npm run test:browser  # ohne jede Anfrage an das echte Kataster
npm run test:browser -- gaerten        # nur einen davon (die Namen stehen unten)
```

- Die Browser-Tests bedienen die App wie ein Mensch, am Rechner und im
  Handy-Format: `ablauf`, `adresssuche`, `feinheiten`, `gaerten`, `rasen-bilanz`,
  `zeichnen`, `zauberstab-bedienung`, `planansicht`, `vorschlaege`, `rasenwege`;
  dazu `inselspiel`, `zuzweit`, `zuzweit-verbindung` (Inselspiel) und `grundriss3d`
  (Obergeschoss in 3D). Was jeder prüft und wie man nur einzelne Teile startet:
  → [tests.md](docs/tests.md)
- Sie brauchen Playwright mit Chromium, einen ferngesteuerten Browser (in den
  Claude-Sitzungen vorinstalliert, bewusst nicht in `package.json`).
- Nur das Kataster wird echt gefragt, mit wenigen Anfragen. Antwortet es nicht,
  springt ein Nachbau ein. Alle anderen Dienste sind nachgestellt oder gesperrt.
- Neue Funktionen bekommen eigene Prüfungen; ein Fehler, der einmal gefunden
  wurde, bekommt eine Prüfung, damit er nicht zurückkommt. Für schnelle Tipps,
  Zeitgrenzen und späte Antworten der Dienste gibt es gemeinsame Helfer.
- Ein Seitenfehler oder ein unerwartetes Browser-Fenster lässt den Test
  scheitern – auch wenn sonst alles stimmt.
- „HINWEIS (offen)“ in der Ausgabe ist eine bekannte Schwäche, kein Fehler.

## Lokal starten

```bash
npm install   # einmalig: Abhängigkeiten installieren
npm run dev   # Dev-Server starten – URL erscheint im Terminal (z. B. http://localhost:5173)
```

Im Browser die angezeigte Adresse öffnen. Mit `Strg + C` im Terminal stoppen.

Produktions-Build erzeugen: `npm run build` (Ergebnis liegt in `dist/`),
Vorschau davon: `npm run preview`.

## Design-Konventionen

- **Hell & ruhig:** weißer/sehr heller Hintergrund, viel Weißraum.
- **Genau EINE Akzentfarbe:** ein frisches Grün (`--accent: #16a34a`),
  sparsam eingesetzt; sonst neutrale Grautöne.
- **Farben für Daten sind etwas anderes:** Der Balken der Flächenbilanz hat je
  Gruppe eine eigene Farbe (`--bilanz-…`), angelehnt an die Farben auf der
  Karte und darauf geprüft, dass man sie auch mit Farbsehschwäche
  auseinanderhält – nur gemeinsam und geprüft ändern. Text trägt nie eine
  dieser Farben.
- **Sanfte Schatten statt harter Rahmen,** dezent abgerundete Ecken.
- **Gesperrte Knöpfe sehen gesperrt aus:** Eine Regel für `.btn:disabled` in
  `style.css` macht sie blass; ein grüner Hauptknopf wird dabei grau, damit
  seine Schrift lesbar bleibt.
- **Mobile-first:** funktioniert sauber auf Handy und Desktop.
- Farben, Schatten und Radien stehen als CSS-Variablen oben in `src/style.css`.

## Code-Konventionen

- Code und Kommentare auf Deutsch, ausführlich kommentiert.
- Einfachheit vor Cleverness – verständlich für Nicht-Programmierer:innen.
- Einstellbare Werte stehen gesammelt oben in ihrer Datei: Zoomstufen und die
  Adressen von Luftbild, Höhenmodell und Adresssuche in `main.js`, die Adresse des
  Katasters in `bestand.js` und `grundstueck.js`.
- Ein- und Ausblenden läuft über das HTML-Attribut `hidden`. Eine Regel oben in
  `style.css` gibt ihm Vorrang vor eigenen `display`-Angaben – nicht entfernen.
