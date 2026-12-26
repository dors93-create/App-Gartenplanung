export const meta = {
  name: 'sonnenplan-einbauen',
  description: 'Fahrplan-Schritt 5, Einbau (S7, S8, S10): Thema „Sonne“ in „Plan ansehen“ – Stufen auf dem Blatt, Zeiträume, Uhrzeiten, Karte „Stelle“, Steckbrief; Tests, drei unabhängige Prüfungen, Funde beheben – auf eigenem Zweig, nichts veröffentlichen. Der Boden (S9) folgt nach den Proben am iPhone.',
  phases: [
    { title: 'Bauen', detail: 'Stufen auf dem Blatt, dann die Bedienung; daneben Nachbau und Browser-Test' },
    { title: 'Zusammenführen', detail: 'alle Tests, Beschreibung' },
    { title: 'Prüfen', detail: 'Bedienung am iPhone; stimmt die Sonne?; Bestand unverändert, Leistung und Fehlerfälle' },
    { title: 'Beheben', detail: 'Funde beheben, alle Tests, Fotos' },
  ],
}

// args: S = Scratchpad, BASIS = veröffentlichter Stand, auf dem gebaut wird (voller Hash)
const S = args.S, BASIS = args.BASIS
const W = `${S}/ist8`, WT = `${S}/ist8t`, WS = `${S}/werkstatt8`
const PLAN = `${S}/ist5/entwurf-schritt5/bauplan.md`

const RAHMEN = `
## Rahmen (gilt für dich – bitte genau einhalten)
- Projekt „Grünriss“ (Gartenplaner für NRW, reines JavaScript, Vite, MapLibre). Die Nutzerin ist keine Programmiererin und benutzt die App am iPhone 13 in Safari (hochkant etwa 390 × 664 sichtbar, quer etwa 844 × 342 mit Rändern). Code und Kommentare auf Deutsch, ausführlich kommentiert, Einfachheit vor Cleverness; CLAUDE.md und die Dateien in docs/ gelten (vor einer Änderung an einem Bereich dessen Datei lesen – hier vor allem docs/planansicht.md).
- Auftrag: Fahrplan-Schritt 5, „Sonne“. Der geprüfte Bauplan ist ${PLAN} (nur lesen) – lies ihn ganz, vor allem 0 bis 2.7, 4, 5 („Später: Einbau“), 6, 8.6 und 9 (9.2, 9.4, 9.5, 9.8 „Beim Einbau zu beachten“). Entwurf und Skizzen: im selben Ordner. Er entscheidet; wo er nicht zum Code passt, wählst du die einfachste Lösung mit demselben Ergebnis für die Nutzerin und nennst die Abweichung. Zeilennummern darin sind alt.
- Entschieden (nicht neu aufrollen): F1 in „Plan ansehen“, der Editor bleibt; F2 beim Öffnen das Gartenjahr April bis September; F3 drei Stufen, 6 und 3 Stunden; F5 Schatten um 10, 13, 16 und 19 Uhr; gespeichert wird nichts (T1); Regeln für das Handy aus ${S}/ist-l4/entwurf-luecke4/bauplan.md Abschnitt 4.2 (quer stehen die Karten in der Spalte rechts, Tippflächen 44 px ohne Überlappung, ein Tipp zählt erst nach dem Loslassen ohne Zug).
- Noch NICHT dabei: der Boden (S9 – erst nach Proben am iPhone). Das Menü der Themen kommt aus einer Liste und zeigt vorerst „Bestand“ und „Sonne“; nirgends ein toter Knopf oder ein Satz zum Boden. Ebenso nicht: eine eigene Testseite (S7b), die Hol-Seite public/standort-holen.html.
- Die Rechen-Bausteine sind fertig und geprüft (Zweig arbeit-schritt5 im selben Repository, Arbeitskopie ${S}/ist5 – nur lesen): src/sonne.js, schatten.js, sonnenkarte.js, sonnenlauf.js, sonnenrechner.js, standorttexte.js, boden.js und ihre Tests. An den Regeln und Werten darin nichts ändern; ein Fehler darin wird gemeldet und klein behoben, mit Prüfung.
- Ausgangsstand ${BASIS.slice(0, 7)} (veröffentlicht). Arbeitskopien: ${W} (Bau, Zweig arbeit-sonnenplan) und ${WT} (Test, Zweig arbeit-sonnenplan-tests), jede mit eigenem node_modules. Nebenher läuft die Überarbeitung der Handy-Bedienung in ${S}/ist7 und ${S}/ist7t – nicht anfassen; an src/editor.js und den Regeln der Editor-Leiste in src/style.css ändert dieser Auftrag nichts. Skripte, Protokolle, Fotos nach ${WS}/ (dein Unterordner steht in der Aufgabe).
- Netz – streng: keine Anfrage an www.wms.nrw.de, www.wfs.nrw.de oder einen anderen Dienst des Landes, auch nicht zum Ausprobieren. Browser-Tests immer mit KATASTER=nachbau und deinen Ports (TEST_PORT=…); eigene Playwright-Skripte sperren fremde Adressen oder benutzen die Nachbauten aus tests/.
- Datenschutz – streng: ${S}/eigener-garten/ und /root/.claude/uploads/ NIE öffnen. Nur erfundene Gärten und die öffentlichen Prüfdaten, die schon im Projekt liegen; keine echten Adressen in Code, Tests, Commits oder Berichten.
- Chromium und Playwright sind vorinstalliert, nichts nachinstallieren. Safari gibt es hier nicht: Was nur am Gerät zu prüfen ist, sagst du so.
- Last: 4 Kerne für alle. Höchstens zwei Browser gleichzeitig je Aufgabe, rechenlastige Läufe mit nice -n 10, lange Befehle im Hintergrund. Beende nur eigene Prozesse; am Ende läuft kein Server von dir mehr.
- Git: mit \`git -c user.name=Claude -c user.email=noreply@anthropic.com commit\`, früh und in kleinen Schritten; jede Nachricht endet mit diesen zwei Zeilen (davor eine Leerzeile):
  Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01XVANFuN3zhKWCTU2Vtbxd8
  Sichern NUR mit dem push-Befehl deiner Aufgabe (GitHub meldet „This repository moved“ – nur eine Weiterleitung). Nie ein anderer Zweig, NIE der Live-Zweig claude/grunriss-initial-setup-Fawpx, kein Pull Request, kein force-push. Keine Modellnamen in Code oder Texten (außer der Zeile oben).
- Berichte nur, was du wirklich ausgeführt hast; Ausgaben wörtlich. Antworte auf Deutsch, klar und knapp.`

const HASH = /^[0-9a-f]{40}$/
const istHash = (x) => typeof x === 'string' && HASH.test(x.trim())
const kurz = (x, n) => JSON.stringify(x).slice(0, n)

const BAU = {
  type: 'object',
  properties: {
    zusammenfassung: { type: 'string' },
    gebaut: { type: 'array', items: { type: 'object', properties: { teil: { type: 'string' }, was: { type: 'string' }, dateien: { type: 'string' } }, required: ['teil', 'was'] } },
    schnittstellen: { type: 'string', description: 'was die nächste Aufgabe braucht: Funktionen, Felder, Klassen, Kennungen' },
    abweichungen: { type: 'array', items: { type: 'string' }, description: 'wo du vom Bauplan abgewichen bist, mit Grund' },
    tests: { type: 'string', description: 'was gelaufen ist, ERGEBNIS-Zeilen wörtlich; Gegenproben' },
    messungen: { type: 'string', description: 'Rechen- und Zeichenzeiten, Größen der Pakete, Platz am Handy' },
    fotos: { type: 'array', items: { type: 'string' } },
    offen: { type: 'array', items: { type: 'string' } },
    kopf: { type: 'string', description: 'voller Hash (40 Zeichen) deines letzten Commits' },
  },
  required: ['zusammenfassung', 'gebaut', 'schnittstellen', 'abweichungen', 'tests', 'offen', 'kopf'],
}
const FUNDE = {
  type: 'object',
  properties: {
    funde: { type: 'array', items: { type: 'object', properties: { titel: { type: 'string' }, schwere: { type: 'string', enum: ['hoch', 'mittel', 'niedrig'] }, datei: { type: 'string' }, beschreibung: { type: 'string' }, beleg: { type: 'string', description: 'Befehl und Ausgabe oder Foto-Pfad' }, vorschlag: { type: 'string' }, vorher_schon: { type: 'boolean', description: 'gab es das schon im veröffentlichten Stand?' } }, required: ['titel', 'schwere', 'beschreibung', 'beleg', 'vorschlag', 'vorher_schon'] } },
    geprueft: { type: 'string' },
    fotos: { type: 'array', items: { type: 'string' } },
  },
  required: ['funde', 'geprueft'],
}
const FERTIG = {
  type: 'object',
  properties: {
    zusammenfassung: { type: 'string' },
    behoben: { type: 'array', items: { type: 'object', properties: { titel: { type: 'string' }, was: { type: 'string' }, gegenprobe: { type: 'string' } }, required: ['titel', 'was'] } },
    offen: { type: 'array', items: { type: 'object', properties: { titel: { type: 'string' }, grund: { type: 'string' } }, required: ['titel', 'grund'] } },
    messungen: { type: 'string', description: 'Zeiten, Paketgrößen (gzip) gegen den veröffentlichten Stand' },
    tests: { type: 'string', description: 'alle ERGEBNIS-Zeilen auf dem Endstand wörtlich, auch Wiederholungen' },
    fotos: { type: 'array', items: { type: 'string' } },
    kopf: { type: 'string' },
  },
  required: ['zusammenfassung', 'behoben', 'offen', 'messungen', 'tests', 'fotos', 'kopf'],
}

// ------------------------------------------------------------------ Bauen
phase('Bauen')

const testBau = agent(`${RAHMEN}

## Deine Aufgabe: Nachbauten und Browser-Test für die Sonne – in ${WT}, Ports 5721 bis 5729, Werkstatt ${WS}/tests/
Eine andere Aufgabe baut gleichzeitig in ${W} (Zweig arbeit-sonnenplan, dasselbe Repository). Du schreibst Nachbau und Prüfungen aus dem Bauplan, unabhängig vom Code – so fallen Missverständnisse auf.
1. tests/hoehen-nachbau.cjs: Betriebsart „weit“ (Bauplan 4.6): dieselbe erfundene Szene mit 60 m Rand – dazu Nachbarhäuser und hohe Bäume außerhalb des bisherigen Randes, die Schatten ins Grundstück werfen; außerdem ohne Laub geflogen, eine Lücke in den Höhen, langsam, nicht erreichbar, grob. Der Kataster-Nachbau kennt dieselben Nachbarhäuser (auch „500 Einträge“ und nicht erreichbar). Was die bisherigen Tests bekommen, bleibt gleich. Prüfung in tests/hoehen-nachbau.test.mjs: Mit den fertigen Bausteinen (arbeit-schritt5) kommen an fünf festen Stellen die Stunden heraus, die ein eigener, unabhängiger Strahl (tests/sonne-bezug.mjs) ergibt.
2. tests/standort.test.cjs nach Bauplan S10 (ohne die Teile zum Boden): Rechner, iPhone SE (320 × 568) und iPhone 13, hochkant und quer; in Teilen, die einzeln laufen können, in tests/browser.cjs eingetragen; vorgegebene Zeitstempel für schnelle Tipps, Schranken statt fester Wartezeiten (docs/tests.md). Ziel höchstens 12 Minuten allein. Datum und Uhrzeit der Seite festsetzen (die Uhrzeiten hängen am Tag; auch Januar und Hochsommer).
3. Sieh nach, was arbeit-sonnenplan schon hat, mische es ein, sobald dort etwas Neues committet ist, und lass deinen Test dagegen laufen. Rot, weil der Bau noch fehlt: nennen. Rot, weil der Bau vom Plan abweicht: genau aufschreiben, nicht in ${W} ändern und keine Prüfung aufweichen. Warte nicht länger als nötig: Ist dein Test fertig und der Bau noch nicht, schließt du ab.
Sichern: \`git -C ${WT} push -q origin HEAD:claude/wip-sonnenplan-tests\`. Unter „kopf“ den vollen Hash.`, { label: 'Nachbau und Test', phase: 'Bauen', schema: BAU }).catch(() => null)

const blatt = await agent(`${RAHMEN}

## Deine Aufgabe: S7 – die Stufen auf dem Blatt – in ${W}, Ports 5711 bis 5715, Werkstatt ${WS}/blatt/
1. Zuerst die Bausteine herüberholen, nur als Dateien (\`git -C ${W} checkout arbeit-schritt5 -- src/sonne.js src/schatten.js src/sonnenkarte.js src/sonnenlauf.js src/sonnenrechner.js src/standorttexte.js src/boden.js\` und ihre Tests, Testhilfen und tests/daten/sonne; NICHT entwurf-schritt5/, NICHT public/standort-holen.html, keine alten Fassungen anderer Dateien). \`npm test\` muss sie finden und grün sein. Ein Commit.
2. S7 nach dem Bauplan: klassenFormen (gestapelt und deckend, T4) mit src/umriss.js in sonnenkarte.js; planblatt.js Thema „Sonne“ (Flächen unter den Objekten, Objekte nur als Umriss, Etiketten über den Flächen, Sonnenbogen am Nordpfeil, Symbole der Legende, Palette A und Prüfung auf Farbsehschwäche, beide Stile); plandaten.js (Stufen in Blattmetern mit derselben Umrechnung wie die Objekte – Norden oben! –, Zeilen im Steckbrief samt Band „Übers Jahr“, Stelle, Legende, Themen aus einer Liste).
3. Ruhig und schnell: kein SVG-Filter, kein Mischmodus, Schraffur als einfaches Muster, wenn die rough.js-Füllung das Zeichnen merklich verlängert; Zeichenzeit für einen üblichen und einen riesigen Garten messen. Das Paket der Planansicht wächst so wenig wie möglich (die Rechen-Bausteine kommen erst beim ersten „Sonne“, Festlegung V).
4. Sieh dir das Blatt in beiden Stilen auf Fotos an (üblicher Garten, viele Objekte, schmaler Garten, gedrehtes Grundstück): Liest man die Stufen auf einen Blick, bleiben die Objekte erkennbar, sieht es schön aus? Bessere nach.
Prüfungen in planblatt.test.mjs und plandaten.test.mjs nach dem Bauplan, je mit Gegenprobe.
Sichern: \`git -C ${W} push -q origin HEAD:claude/wip-sonnenplan\`. Unter „kopf“ den vollen Hash.`, { label: 'Stufen auf dem Blatt', phase: 'Bauen', schema: BAU })

if (!blatt || !istHash(blatt.kopf)) return { blatt, abgebrochen: 'Blatt ohne gültigen Stand', tests: await testBau }
log(`Stufen auf dem Blatt stehen (${blatt.kopf.slice(0, 7)})`)

const bedienung = await agent(`${RAHMEN}

## Deine Aufgabe: S8 – die Bedienung – in ${W}, Ports 5711 bis 5715, Werkstatt ${WS}/bedienung/
Bericht der Aufgabe davor (S7, derselbe Zweig): ${kurz(blatt, 10000)}
Baue S8 nach dem Bauplan (Festlegungen O, U, V, X, Y, 2.7 und 9.8 „Beim Einbau zu beachten“): Themen-Knopf mit Menü unten links, „Skizze | Sauber“ in der Legende, Zeitraum-Knopf mit Menü und Uhrzeiten, die drei Stufen im Kopf, Laden (Höhen und Kataster mit 60 m Rand gleichzeitig, je Seitenladen einmal; bei 500 Einträgen die zweite Anfrage), Rechnen im Web Worker mit Rückfall in Häppchen, Fortschritt, Abbruch beim Schließen, Karte „Stelle“ mit „Liegt in: …“, Steckbrief mit Sonne, alle Hinweise und Fehlertexte aus standorttexte.js; main.js gibt die Adressen der Dienste mit (für die Liste wie für den Editor).
- Schließen, Esc, Zurück-Geste, Fokus, Doppeltipps, Drehen, Verlauf des Browsers: dieselben Regeln wie bei den bisherigen Karten des Blatts (docs/planansicht.md) – auch für Menüs und neue Karten.
- Wechselt man das Thema oder den Zeitraum, bleibt der Ausschnitt stehen; die Stufen erscheinen ohne Flackern; ein zweiter Tipp während des Ladens startet nichts doppelt. Zeichnet man im Editor weiter und öffnet das Blatt neu, stimmt die Sonne zum neuen Plan (Schlüssel des Ergebnisses), ohne neue Anfragen.
- Ohne Netz, Dienst nicht erreichbar, zu groß, keine Höhen: „Bestand“ bleibt benutzbar, ein klarer Satz, „Nochmal versuchen“, wenn es Sinn hat.
- Sieh dir jede Lage selbst auf Fotos an (iPhone SE, iPhone 13, hochkant und quer, Rechner): genug Plan zu sehen, nichts überlappt, Tippflächen 44 px.
Sichern: \`git -C ${W} push -q origin HEAD:claude/wip-sonnenplan\`. Unter „kopf“ den vollen Hash.`, { label: 'Bedienung', phase: 'Bauen', schema: BAU })

if (!bedienung || !istHash(bedienung.kopf)) return { blatt, bedienung, abgebrochen: 'Bedienung ohne gültigen Stand', tests: await testBau }
const test = await testBau

// ------------------------------------------------------------------ Zusammenführen
phase('Zusammenführen')

const zusammen = await agent(`${RAHMEN}

## Deine Aufgabe: S10 – Tests zusammenführen, alles grün, Beschreibung – in ${W}, Ports 5731 bis 5739, Werkstatt ${WS}/zusammen/
Bau: ${kurz(bedienung, 10000)}
Test${test && istHash(test.kopf) ? ` (Zweig arbeit-sonnenplan-tests, ${test.kopf.trim()})` : ' – kein gültiger Stand: Nachbau „weit“ und tests/standort.test.cjs nach dem Bauplan selbst schreiben'}: ${kurz(test, 9000)}
1. Test-Zweig mit \`git merge --no-ff\` einmischen und gegen den Bau laufen lassen. Wo beide sich widersprechen, entscheidet der Bauplan: Fehler im Bau beheben, falsche Prüfung berichtigen – nie eine Prüfung aufweichen, damit sie grün wird.
2. Die Tests der Planansicht an die neue Lage von „Skizze | Sauber“ anpassen; „Bestand“ bleibt sonst Bildpunkt für Bildpunkt gleich – beweise es mit einem Vergleich gegen ${BASIS.slice(0, 7)}.
3. Alle Tests: \`npm test\`, alle Browser-Tests (KATASTER=nachbau, TEST_NEBENEINANDER=3), \`node werkzeuge/lizenzen-erzeugen.mjs --pruefen\`, \`npx vite build\` in die Werkstatt; standort zusätzlich gegen den fertigen Bau unter /App-Gartenplanung/ (der Worker muss dort starten).
4. Beschreibung: neue Datei docs/sonne.md (was man sieht und was es bedeutet, woraus gerechnet wird, Genauigkeit, ehrliche Grenzen, Bausteine), docs/planansicht.md und docs/tests.md nachziehen, CLAUDE.md kurz halten (Stand, Projektstruktur, „Wo steht was“). Der Boden steht dort als „folgt“.
Sichern: \`git -C ${W} push -q origin HEAD:claude/wip-sonnenplan\`. Unter „kopf“ den vollen Hash.`, { label: 'Tests und Beschreibung', phase: 'Zusammenführen', schema: FERTIG })

if (!zusammen || !istHash(zusammen.kopf)) return { blatt, bedienung, test, zusammen, abgebrochen: 'Zusammenführen ohne gültigen Stand' }
const STAND = zusammen.kopf.trim()
log(`Gemeinsamer Stand ${STAND.slice(0, 7)} – drei Prüfungen`)

// ------------------------------------------------------------------ Prüfen
phase('Prüfen')

const PRUEF = `${RAHMEN}

## Du prüfst nur – ändere nichts in ${W}
Stand ${STAND} (Zweig arbeit-sonnenplan), verglichen mit dem veröffentlichten ${BASIS}. Für Versuche und Gegenproben eigene Kopien in deinem Werkstatt-Ordner (\`git -C ${W} worktree add --detach …\`, node_modules hineinkopieren, am Ende mit \`git worktree remove --force\` entfernen). Suche Fehler, die die Bauenden übersehen haben; verlass dich nicht auf ihre Berichte. Melde nur selbst Nachgestelltes, mit Befehl, Ausgabe oder Foto. Kein Fund ist ein gültiges Ergebnis.
Bericht: ${kurz(zusammen, 7000)}`

const pruefungen = await parallel([
  () => agent(`${PRUEF}

## Deine Prüfung: Bedienung am iPhone – Ports 5741 bis 5745, Werkstatt ${WS}/pruefen/bedienung/
Bediene das Blatt wie die Nutzerin mit dem Finger, zügig und ungenau: iPhone 13 und iPhone SE, hochkant und quer (mit Rändern), dazu der Rechner. Aus der Liste und aus dem Editor; Themen und Zeiträume wechseln, während noch geladen oder gezoomt wird; jede Uhrzeit; Stelle, „Liegt in“, Etikett, Legende, Drehen in jedem Zustand, Zurück-Geste, Esc, Doppeltipps, Schließen mitten im Laden, wieder öffnen; langsames Netz, Abbruch, ohne Netz. Versteht jemand ohne Vorwissen, was die Farben heißen und was zu tun ist? Texte: Du-Form, kurz, keine Fachwörter, passen sie überall? Wie viel Plan bleibt zu sehen? Tippflächen? Vorlese-Programme und Tastatur (Menüs, Fokus, Ansagen)?`, { label: 'Prüfung Bedienung', phase: 'Prüfen', schema: FUNDE }),
  () => agent(`${PRUEF}

## Deine Prüfung: Stimmt die Sonne auf dem Blatt? – Ports 5751 bis 5755, Werkstatt ${WS}/pruefen/sonne/
Vom Bildschirm zurück zur Wahrheit: Rechne mit einem eigenen kleinen Programm (Sonnenstand aus einer zweiten Formel, Strahl gegen die wahre Szene des Nachbaus) die Stunden für mindestens 40 Stellen in drei erfundenen Gärten (auch schräg zum Kartennetz, auch mit zwei Flurstücken) und vergleiche sie mit dem, was die Karte „Stelle“ und die Farbe des Bildpunkts dort sagen – in jedem Zeitraum und zu jeder Uhrzeit. Gespiegelt, verdreht, um eine Zelle versetzt, falsche Stunde (Sommerzeit), falscher Monat? Stimmen Nordpfeil und Sonnenbogen? Passen Stufe, Stunden, Tageszeit, Band und Steckbrief zueinander? Stimmen die Flächenangaben? Was zeigt das Blatt unter Bäumen, in Gebäuden, am Rand, in Lücken? Halten die Farben bei Farbsehschwäche und in beiden Stilen? Welche Aussagen in Texten und docs/sonne.md sind zu stark für die gemessene Genauigkeit?`, { label: 'Prüfung Sonne', phase: 'Prüfen', schema: FUNDE }),
  () => agent(`${PRUEF}

## Deine Prüfung: Bestand unverändert, Leistung, Fehlerfälle, Code – Ports 5761 bis 5765, Werkstatt ${WS}/pruefen/rest/
- „Bestand“ gegen den veröffentlichten Stand: Bildschirmfotos Bildpunkt für Bildpunkt (alle Beispielgärten, beide Stile, fünf Fenstergrößen); Start der App und erstes „Plan ansehen“ nicht langsamer (Größe der Pakete, Zahl der Anfragen); ohne „Sonne“ keine einzige neue Anfrage.
- Leistung: 4-fach gebremster Prozessor, iPhone 13 mit Pixeldichte 3: Zoomen und Ziehen im Thema Sonne zeichnet so wenig neu wie im Bestand; längste Pause der Seite beim Rechnen; riesiger Garten; Speicher nach zehnmal Öffnen und Schließen; kein Worker bleibt übrig.
- Fehlerfälle: Höhen oder Kataster aus, langsam, Fehlermeldung mit Status 200, 500 Einträge, ohne Worker, Garten ohne Umriss, alter Garten, leerer Garten, Grundstück zu groß, Daten von zwei Gärten nacheinander (nichts verwechselt).
- Code: \`git diff ${BASIS} ${STAND} -- src index.html\` ganz lesen – doppelter Code, Reste, Horcher, die sich häufen, unverständliche Stellen. Tests: Baue in deiner Kopie sechs Fehler ein (etwa Ost und West vertauscht, Zeitraum bleibt stehen, Abbruch fehlt, Farben vertauscht) und sieh nach, ob ein Test rot wird. Stimmt die Beschreibung?`, { label: 'Prüfung Rest', phase: 'Prüfen', schema: FUNDE }),
])

const funde = pruefungen.filter(Boolean).flatMap((p) => p.funde)
log(`${funde.length} Funde aus ${pruefungen.filter(Boolean).length} von 3 Prüfungen`)

// ------------------------------------------------------------------ Beheben
phase('Beheben')

const fertig = await agent(`${RAHMEN}

## Deine Aufgabe: Funde beheben, Abschluss – in ${W} (Zweig arbeit-sonnenplan, Stand ${STAND}), Ports 5771 bis 5779, Werkstatt ${WS}/abschluss/
Funde: ${JSON.stringify(funde).slice(0, 45000)}
- Prüfe jeden Fund selbst nach. Stimmt er, behebe die Ursache klein und sauber, mit einer Prüfung, die ohne die Behebung rot ist (Gegenprobe ausführen). Stimmt er nicht, begründet unter „offen“.
- Danach alles auf dem Endstand: \`npm test\`, alle Browser-Tests (KATASTER=nachbau, TEST_NEBENEINANDER=3), Lizenzliste, \`npx vite build\` in die Werkstatt, standort gegen den fertigen Bau.
- Fotos für die Nutzerin (iPhone 13, deviceScaleFactor 2): der Sonnenplan in „Skizze“ und „Sauber“, die Karte „Stelle“, der Schatten um 16 Uhr – in ${WS}/abschluss/fotos/.
- Beschreibung nachziehen, wo sich etwas geändert hat.
Sichern: \`git -C ${W} push -q origin HEAD:claude/wip-sonnenplan\`. Unter „kopf“ den vollen Hash; git status sauber, kein Server von dir läuft mehr.`, { label: 'Beheben und Abschluss', phase: 'Beheben', schema: FERTIG })

return { blatt, bedienung, test, zusammen, pruefungen, fertig, endstand: fertig && istHash(fertig.kopf) ? fertig.kopf.trim() : STAND }
