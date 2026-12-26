export const meta = {
  name: 'handy-bedienung-bauen',
  description: 'Lücke 4: die Handy-Bedienung nach dem geprüften Bauplan einbauen (quer eine Spalte rechts, hochkant aufgeräumt, Rückgängig und Plan oben neben dem Gartennamen), neuer Test „handy“, drei unabhängige Prüfungen, Funde beheben – auf eigenem Zweig, nichts veröffentlichen',
  phases: [
    { title: 'Bauen', detail: 'erst quer und Kopfzeile, dann hochkant; daneben der neue Test „handy“' },
    { title: 'Zusammenführen', detail: 'bestehende Tests anpassen, alle Tests, Beschreibung' },
    { title: 'Prüfen', detail: 'iPhone quer; iPhone hochkant und Drehen; Rechner unverändert und Code' },
    { title: 'Beheben', detail: 'Funde beheben, alle Tests, Messung vorher/nachher, Fotos' },
  ],
}

// args: S = Scratchpad, BASIS = veröffentlichter Stand, auf dem gebaut wird (voller Hash),
// Der Bauplan samt Abschnitt 13 (Vorher-Messung, H0) liegt in der Arbeitskopie ist6m (Zweig claude/wip-luecke4-bau).
const S = args.S, BASIS = args.BASIS
const PLAN = `${S}/ist6m/entwurf-luecke4/bauplan.md`
const W = `${S}/ist7`, WT = `${S}/ist7t`, WS = `${S}/werkstatt7`

const RAHMEN = `
## Rahmen (gilt für dich – bitte genau einhalten)
- Projekt „Grünriss“ (Gartenplaner für NRW, reines JavaScript, Vite, MapLibre). Die Nutzerin ist keine Programmiererin und benutzt die App am iPhone 13 in Safari (hochkant etwa 390 × 664 sichtbar, quer etwa 844 × 342 mit Rändern). Code und Kommentare auf Deutsch, ausführlich kommentiert, Einfachheit vor Cleverness; CLAUDE.md und die Dateien in docs/ gelten (vor einer Änderung an einem Bereich dessen Datei lesen).
- Auftrag: Lücke 4, die Handy-Bedienung. Der geprüfte Bauplan ist ${PLAN} (nur lesen) – lies ihn ganz, vor allem Abschnitt 13 (Stand vor dem Einbau, gemessen): Wo 13 den Abschnitten 0 bis 12 widerspricht, gilt 13. Er entscheidet; wo er nicht zum Code passt, wählst du die einfachste Lösung, die seine Sollwerte (Abschnitt 2) erreicht, und nennst die Abweichung. Zeilennummern darin sind alt – nach Namen suchen. Dazu Entwurf und Vorschau: im selben Ordner entwurf.md und vorschau/ (anklickbar, mit window.__masse()).
- Entschieden (nicht neu aufrollen): Rückgängig, Wiederholen und „Plan“ stehen am Handy oben neben dem Gartennamen (F3 a); quer steht rechts eine Spalte, das Grundstück links daneben (F2 a); Rechner und Tablet ab 600 × 481 bleiben Bildpunkt für Bildpunkt, wie sie sind.
- Fallen aus der Vorher-Messung, die leicht übersehen werden: Vier CSS-Regeln aus 3.1 wirken nicht wie gedacht, richtig stehen sie in 13.9 – eine davon ließe wörtlich übernommen JEDEN Tipp in „Meine Gärten“ den Knopf „Löschen“ treffen; passeKarteEin braucht hochkant einen eigenen Zweig (13.5, Punkt 1); in Safari quer zählen die Ränder neben der Kamera für Pille, Griffe, Schild und freie Rechtecke mit (13.5, Punkt 12) und können beim Drehen später kommen als die neue Größe (Punkt 13); die Quellenangabe klappt erst beim Öffnen des Editors zu (Punkt 2).
- Dazu gehört auch der Startbildschirm: „Meine Gärten“ und Grundstückswahl quer nach dem Vorschlag in 13.6, die Suche nach 13.12 (die Treffer bleiben unter dem Feld; seit dem Umbau der Adresssuche geht die Tastatur beim Suchen zu), hochkant am kleinsten Handy 5 Bildpunkte mehr für die Liste, und der Hinweis „Gefunden. …“ verschwindet, sobald gewählt ist. Das Rückfrage-Fenster bleibt.
- Ausgangsstand ${BASIS.slice(0, 7)} (veröffentlicht). Arbeitskopien: ${W} (Bau, Zweig arbeit-handy) und ${WT} (Test, Zweig arbeit-handy-tests), jede mit eigenem node_modules. Nebenher läuft der Einbau des Sonnenplans in ${S}/ist8 und ${S}/ist8t – nicht anfassen; an src/planansicht.*, src/plandaten.js und src/planblatt.js ändert Lücke 4 nichts. Skripte, Protokolle, Fotos nach ${WS}/ (dein Unterordner steht in der Aufgabe).
- Netz – streng: keine Anfrage an www.wms.nrw.de, www.wfs.nrw.de oder einen anderen Dienst des Landes, auch nicht zum Ausprobieren. Browser-Tests immer mit KATASTER=nachbau und deinen Ports (TEST_PORT=…); eigene Playwright-Skripte sperren fremde Adressen oder benutzen die Nachbauten aus tests/.
- Datenschutz – streng: ${S}/eigener-garten/ und /root/.claude/uploads/ NIE öffnen. Nur erfundene Gärten, keine echten Adressen in Code, Tests, Commits oder Berichten.
- Vor jedem Messen prüfen, dass die Schrift Geist geladen ist (document.fonts); node_modules nie verlinken.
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
    gebaut: { type: 'array', items: { type: 'object', properties: { festlegung: { type: 'string', description: 'L1 bis L15 bzw. Abschnitt' }, was: { type: 'string' }, dateien: { type: 'string' } }, required: ['festlegung', 'was'] } },
    masse: { type: 'string', description: 'Tabelle je Gerät: Größe des Grundstücks vorher, Sollwert, jetzt; verdeckter Anteil im schlimmsten Zustand' },
    abweichungen: { type: 'array', items: { type: 'string' }, description: 'wo du vom Bauplan abgewichen bist, mit Grund' },
    tests: { type: 'string', description: 'was gelaufen ist, ERGEBNIS-Zeilen wörtlich; was erwartbar rot ist' },
    fotos: { type: 'array', items: { type: 'string' } },
    offen: { type: 'array', items: { type: 'string' } },
    kopf: { type: 'string', description: 'voller Hash (40 Zeichen) deines letzten Commits' },
  },
  required: ['zusammenfassung', 'gebaut', 'masse', 'abweichungen', 'tests', 'offen', 'kopf'],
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
    masse: { type: 'string', description: 'Tabelle vorher → nachher je Gerät und Zustand (werkzeuge/handy-messen.cjs)' },
    tests: { type: 'string', description: 'alle ERGEBNIS-Zeilen auf dem Endstand wörtlich, auch Wiederholungen' },
    fotos: { type: 'array', items: { type: 'string' } },
    kopf: { type: 'string' },
  },
  required: ['zusammenfassung', 'behoben', 'offen', 'masse', 'tests', 'fotos', 'kopf'],
}

// ------------------------------------------------------------------ Bauen
phase('Bauen')

const testBau = agent(`${RAHMEN}

## Deine Aufgabe: der neue Browser-Test „handy“ und der Test für src/lage.js – in ${WT}, Ports 5621 bis 5629, Werkstatt ${WS}/tests/
Eine andere Aufgabe baut gleichzeitig in ${W} (Zweig arbeit-handy, dasselbe Repository). Du schreibst die Prüfungen dazu aus dem Bauplan, unabhängig vom Code – so fallen Missverständnisse auf.
1. tests/handy.test.cjs nach 7.3 (Geräte gestaffelt, alle Zustände, H1 bis H8) und 7.4 (Rechner-Grundlinie tests/daten/handy-grundlinie.json ± 1 Bildpunkt). Benutze vorhandene Helfer und Nachbauten, die erfundenen Gärten aus werkzeuge/handy-messen.cjs, vorgegebene Zeitstempel für schnelle Tipps und Schranken statt fester Wartezeiten (so arbeiten die übrigen Tests seit der letzten Überarbeitung – siehe docs/tests.md). Der Test nimmt Teile als Argument wie zeichnen, damit er in Abschnitten nebeneinander laufen kann; trage ihn in tests/browser.cjs ein. Ziel höchstens 15 Minuten allein: Zustände bündeln, nicht jede Seite neu laden.
2. tests/lage.test.mjs nach 7.5.
3. Prüfungen aus 7.1 (die Vermerke „HINWEIS (offen)“ werden echte Prüfungen; heutige Stellen in 13.7) dort, wo sie heute stehen, oder im neuen Test – nichts doppelt. Dazu die Punkte aus 13.5 (3, 5, 8, 12, 13), 13.6 (mindestens zwei Gärten und ein Treffer ganz zu sehen, das Flurstück daneben antippbar) und 13.9 (ein Tipp auf den Namen eines Gartens öffnet ihn, „Löschen“ trifft nur sich selbst). Die Rechner-Grundlinie misst werkzeuge/handy-messen.cjs (messeGarten, vergleicheGrundlinie) – benutzen statt nachbauen.
4. Sieh nach, was arbeit-handy schon hat (\`git log arbeit-handy\`), mische es ein, sobald dort H1/H2 und später H3/H4 committet sind, und lass deinen Test dagegen laufen. Rot, weil der Bau noch fehlt: in Ordnung, nennen. Rot, weil der Bau vom Plan abweicht: genau aufschreiben (Gerät, Zustand, gemessen, verlangt), nicht in ${W} ändern und die Prüfung nicht aufweichen. Warte nicht länger als nötig: Ist dein Test fertig und der Bau noch nicht, schließt du ab.
5. Beweise, dass die Prüfungen greifen: auf dem Ausgangsstand ${BASIS.slice(0, 7)} müssen H1, H2, H3 und H5 rot sein, H6 grün.
Sichern: \`git -C ${WT} push -q origin HEAD:claude/wip-handy-tests\`. Unter „kopf“ den vollen Hash.`, { label: 'Test „handy“', phase: 'Bauen', schema: BAU }).catch(() => null)

const quer = await agent(`${RAHMEN}

## Deine Aufgabe: H1 und H2 – quer und Kopfzeile – in ${W}, Ports 5611 bis 5615, Werkstatt ${WS}/quer/
H1 Gerüst quer: src/lage.js (L1), CSS-Abschnitt 13 (quer: Spalte rechts, L2, L10, L11, L13; Berichtigungen in 13.9), Einpassen quer (L9, 3.3), freierBereich/freieRechtecke/freieMitte je Lage (3.2) samt Rändern (13.5, Punkte 7 und 12), Bedienelemente der Karte (L13).
H2 Kopfzeile: index.html, ordneNachLage (Umzug von Rückgängig/Wiederholen und „Plan ansehen“, L3, L4), alle Stellen, die die runden Knöpfe in der Leiste suchen, der eigene Zweig in passeKarteEin (13.5, Punkt 1), Quellenangabe (Punkt 2), Kopf der Bilanz während der Prüfung (Punkt 8), Drehen (Punkte 11 und 13), Typen-Reihe quer, Luftbild-Zeile, aufgeklappte Bilanz (L12) und die Zeile mit der amtlichen Fläche.
Als Vorlage für beides taugt die Probe aus der Vorher-Messung: ${S}/werkstatt6/messen/umbau-probe.cjs (Regeln und Rechnungen, im Browser ausprobiert, alle Sollwerte erreicht) – lesen, verstehen, sauber neu schreiben, nicht kopieren.
Sieh dir jeden Zustand aus Abschnitt 4 auf SE quer, SE 2./3. quer und iPhone 13 quer (mit Rändern) selbst auf Fotos an – nicht nur Zahlen: Wirkt es aufgeräumt, ist die Hauptaktion klar, steht nichts gequetscht? Miss mit werkzeuge/handy-messen.cjs gegen die Sollwerte. Prüfe zwischendurch mit den vorhandenen Tests, dass am Rechner nichts anders ist.
Die Knöpfe ziehen nur um, wenn kein Finger und kein Zug aktiv ist; Drehen mitten im Ziehen, Zeichnen, „Ändern“ und mit dem Zauberstab ausprobieren.
Am Handy hochkant darf nach diesem Schritt schon die Kopfzeile stehen; der Rest von hochkant folgt (H3).
Sichern: \`git -C ${W} push -q origin HEAD:claude/wip-handy\`. Unter „kopf“ den vollen Hash.`, { label: 'Quer und Kopfzeile', phase: 'Bauen', schema: BAU })

if (!quer || !istHash(quer.kopf)) return { quer, abgebrochen: 'Quer und Kopfzeile ohne gültigen Stand', tests: await testBau }
log(`Quer und Kopfzeile stehen (${quer.kopf.slice(0, 7)})`)

const hoch = await agent(`${RAHMEN}

## Deine Aufgabe: H3 und H4 – hochkant aufräumen, Zauberstab und Rasen/Wege in beiden Lagen – in ${W}, Ports 5611 bis 5615, Werkstatt ${WS}/hoch/
Bericht der Aufgabe davor (H1, H2 – derselbe Zweig): ${kurz(quer, 9000)}
H3: Hinweis über den Knöpfen (L5), Auswahl „Typ“ und Platzhalter (L6), Begründung ganz (L7), Tippflächen 44 px ohne Überlappung (L8 – in beiden Lagen), „Kleiner“/„Größer“ mit Abstand, Tipp auf die Karte klappt die Bilanz zu (L12 und 13.5, Punkt 5), Seitenlängen hereinrücken und Rand unten (L9, 13.5, Punkte 6 und 14), „Alle n übernehmen“ mit seiner Sperre (Punkt 4), dazu der Startbildschirm nach 13.6: „Meine Gärten“, Suche und Grundstückswahl quer, die zwei Kleinigkeiten hochkant.
H4: Zauberstab, Vorschau, Prüf-Karte für Rasen und Wege, Statuszeile und laufende Suche in der Spalte und hochkant; platzFuerLeiste hochkant neu messen – das Grundstück darf nirgends kleiner sein als vorher.
Danach alle Geräte und Zustände messen (werkzeuge/handy-messen.cjs) und auf Fotos ansehen. Lass die vorhandenen Browser-Tests laufen, die der Umbau berührt; was rot ist, weil es die alte Anordnung beschreibt (Bauplan 7.2), listest du auf – anpassen wird es die nächste Aufgabe.
Sichern: \`git -C ${W} push -q origin HEAD:claude/wip-handy\`. Unter „kopf“ den vollen Hash.`, { label: 'Hochkant und Zauberstab', phase: 'Bauen', schema: BAU })

if (!hoch || !istHash(hoch.kopf)) return { quer, hoch, abgebrochen: 'Hochkant ohne gültigen Stand', tests: await testBau }
const test = await testBau

// ------------------------------------------------------------------ Zusammenführen
phase('Zusammenführen')

const zusammen = await agent(`${RAHMEN}

## Deine Aufgabe: H5 – Tests zusammenführen, alles grün, Beschreibung – in ${W}, Ports 5631 bis 5639, Werkstatt ${WS}/zusammen/
Bau: ${kurz(hoch, 9000)}
Test${test && istHash(test.kopf) ? ` (Zweig arbeit-handy-tests, ${test.kopf.trim()})` : ' – kein gültiger Stand: tests/handy.test.cjs und tests/lage.test.mjs nach Bauplan 7.3 bis 7.5 selbst schreiben'}: ${kurz(test, 9000)}
1. Test-Zweig mit \`git merge --no-ff\` einmischen, den Test gegen den Bau laufen lassen. Wo beide sich widersprechen, entscheidet der Bauplan: Fehler im Bau beheben, falsche Prüfung berichtigen – nie eine Prüfung aufweichen, damit sie grün wird.
2. Bestehende Tests nach 7.2 anpassen. Was am Handy nicht mehr vorkommt (die runden Knöpfe über der Leiste), prüft dort jetzt „bewegt sich nicht“; am Rechner bleibt jede Prüfung. Keine Prüfung streichen, ohne den Ersatz zu nennen.
3. Alle Tests: \`npm test\`, alle Browser-Tests (KATASTER=nachbau, TEST_NEBENEINANDER=3), \`node werkzeuge/lizenzen-erzeugen.mjs --pruefen\`, \`npx vite build\` in die Werkstatt.
4. Beschreibung: docs/ (editor.md, tests.md, wo nötig baeume-und-hecken.md, planansicht.md, rasen-wege-zauberstab.md) und CLAUDE.md (kurz halten): neuer Stand, alle „noch offen“ zur Handy-Leiste entfernen, src/lage.js in die Projektstruktur, Laufzeit der Tests.
Sichern: \`git -C ${W} push -q origin HEAD:claude/wip-handy\`. Unter „kopf“ den vollen Hash.`, { label: 'Tests und Beschreibung', phase: 'Zusammenführen', schema: FERTIG })

if (!zusammen || !istHash(zusammen.kopf)) return { quer, hoch, test, zusammen, abgebrochen: 'Zusammenführen ohne gültigen Stand' }
const STAND = zusammen.kopf.trim()
log(`Gemeinsamer Stand ${STAND.slice(0, 7)} – drei Prüfungen`)

// ------------------------------------------------------------------ Prüfen
phase('Prüfen')

const PRUEF = `${RAHMEN}

## Du prüfst nur – ändere nichts in ${W}
Stand ${STAND} (Zweig arbeit-handy), verglichen mit dem veröffentlichten ${BASIS}. Für Versuche und Gegenproben eigene Kopien in deinem Werkstatt-Ordner (\`git -C ${W} worktree add --detach …\`, node_modules hineinkopieren, am Ende mit \`git worktree remove --force\` entfernen). Bediene die App wie die Nutzerin: mit dem Finger (Touch-Ereignisse), zügig, ungenau, mit Umwegen. Suche Fehler, die die Bauenden übersehen haben; verlass dich nicht auf ihre Berichte. Melde nur selbst Nachgestelltes, mit Befehl, Ausgabe oder Foto. Kein Fund ist ein gültiges Ergebnis.
Bericht: ${kurz(zusammen, 7000)}`

const pruefungen = await parallel([
  () => agent(`${PRUEF}

## Deine Prüfung: Handy quer – Ports 5641 bis 5645, Werkstatt ${WS}/pruefen/quer/
Alle Quer-Geräte aus Abschnitt 2, jeder Zustand aus Abschnitt 4 und ganze Abläufe: Garten öffnen, Beet und Baum zeichnen, bearbeiten, benennen (Tastatur: Sichtfläche niedriger), Hecke breiter ziehen, Vorschläge prüfen (beide Teile), „Ändern“, Zauberstab, Bilanz auf und zu, „Plan ansehen“ und zurück, Sommerbild, Rückfrage-Fenster, „Meine Gärten“, Suche. Liegt irgendwann etwas unter der Spalte, außerhalb des Bilds oder unter der Notch (Ränder links wie rechts)? Rollt etwas, das nicht rollen soll, oder rollt nicht, was muss? Ist jede Aktion erreichbar? Sieht es auf den Fotos ordentlich aus?`, { label: 'Prüfung quer', phase: 'Prüfen', schema: FUNDE }),
  () => agent(`${PRUEF}

## Deine Prüfung: Handy hochkant, Drehen und Tippflächen – Ports 5651 bis 5655, Werkstatt ${WS}/pruefen/hoch/
Alle Hochkant-Geräte aus Abschnitt 2 mit denselben Abläufen; dazu Drehen in beide Richtungen in jedem Zustand (auch mitten im Zug, beim Zeichnen, bei offener Tastatur, mit Vorschau des Zauberstabs, während einer Suche, bei aufgeklappter Bilanz, zweimal schnell hintereinander). Tippflächen: überall mindestens 44 px, ein Tipp 1 bis 3 px daneben trifft nie einen anderen Knopf. Bleiben Rückgängig, Wiederholen und „Plan“ in jedem Zustand genau an ihrem Platz? Zählen zwei schnelle Tipps auf „Rückgängig“ zweimal? Ist das Grundstück nirgends kleiner als vorher? Kein Knopf rückt unter den Finger, wenn sich die Leiste ändert?`, { label: 'Prüfung hochkant', phase: 'Prüfen', schema: FUNDE }),
  () => agent(`${PRUEF}

## Deine Prüfung: Rechner unverändert, Zugänglichkeit, Code – Ports 5661 bis 5665, Werkstatt ${WS}/pruefen/rechner/
- Rechner und Tablet ab 600 × 481: Bildschirmfotos beider Stände in jedem Zustand Bildpunkt für Bildpunkt vergleichen (mindestens sechs Fenstergrößen, auch 768 × 1024 und 1024 × 768 mit Touch). Niedrige und schmale Rechner-Fenster (1000 × 450, 560 × 800) mit Maus und Tastatur; ein Fenster langsam über die Grenzen 599/600 und 480/481 ziehen.
- Tastatur und Vorlese-Programme: Reihenfolge des Fokus nach dem Umzug der Knöpfe, Fokus bleibt beim Umzug erhalten, inert bei aufgeklappter Bilanz, Beschriftungen, Ansagen.
- Code: \`git diff ${BASIS} ${STAND} -- src index.html\` ganz lesen – doppelte Regeln, tote Regeln, Reste der alten Quer-Regeln, Konstanten an zwei Stellen, unverständliche Stellen; Einrichten und Aufräumen beim Schließen und Neuöffnen des Editors (Horcher, die sich häufen).
- Safari: Welche benutzten Mittel (:has, inert, dvh, env, sticky, clamp) gibt es ab welcher Fassung, und was geschieht darunter?
- Beschreibung und Tests: Stimmt, was in docs/ und CLAUDE.md steht? Wurde eine Prüfung schwächer? Baue in deiner Kopie fünf Fehler ein (etwa Spalte 20 px breiter, Knöpfe ziehen nicht zurück, Tippfläche 40 px) und sieh nach, ob ein Test rot wird.`, { label: 'Prüfung Rechner und Code', phase: 'Prüfen', schema: FUNDE }),
])

const funde = pruefungen.filter(Boolean).flatMap((p) => p.funde)
log(`${funde.length} Funde aus ${pruefungen.filter(Boolean).length} von 3 Prüfungen`)

// ------------------------------------------------------------------ Beheben
phase('Beheben')

const fertig = await agent(`${RAHMEN}

## Deine Aufgabe: Funde beheben, Abschluss – in ${W} (Zweig arbeit-handy, Stand ${STAND}), Ports 5671 bis 5679, Werkstatt ${WS}/abschluss/
Funde: ${JSON.stringify(funde).slice(0, 45000)}
- Prüfe jeden Fund selbst nach. Stimmt er, behebe die Ursache klein und sauber, mit einer Prüfung, die ohne die Behebung rot ist (Gegenprobe ausführen). Stimmt er nicht, begründet unter „offen“.
- Danach alles auf dem Endstand: \`npm test\`, alle Browser-Tests (KATASTER=nachbau, TEST_NEBENEINANDER=3), Lizenzliste, \`npx vite build\` in die Werkstatt.
- Vorher/nachher mit werkzeuge/handy-messen.cjs auf allen Geräten (Vorher-Werte: ${S}/ist6m/entwurf-luecke4/messung-vorher.json; dazu die Rechner-Grundlinie, 13.8); Fotos für die Nutzerin (deviceScaleFactor 2): iPhone 13 hochkant und quer, je Ruhe, Bearbeiten und Prüf-Karte, veröffentlichter Stand und neuer Stand nebeneinander als eine PNG je Lage in ${WS}/abschluss/fotos/.
- Beschreibung nachziehen, wo sich etwas geändert hat.
Sichern: \`git -C ${W} push -q origin HEAD:claude/wip-handy\`. Unter „kopf“ den vollen Hash; git status sauber, kein Server von dir läuft mehr.`, { label: 'Beheben und Abschluss', phase: 'Beheben', schema: FERTIG })

return { quer, hoch, test, zusammen, pruefungen, fertig, endstand: fertig && istHash(fertig.kopf) ? fertig.kopf.trim() : STAND }
