export const meta = {
  name: 'aufraeumen-vor-den-naechsten-schritten',
  description: 'Unabhängig von den offenen Fragen: vier bekannte kleine Fehler am Live-Stand beheben, wacklige Tests festigen und schneller machen, die zu lang gewordene CLAUDE.md in kurze Übersicht und docs/ teilen, Vorher-Messung für die Handy-Bedienung – zusammenführen, zweifach prüfen, beheben. Nichts veröffentlichen.',
  phases: [
    { title: 'Bauen', detail: 'Korrekturen, Tests, Projektbeschreibung, Vorher-Messung nebeneinander' },
    { title: 'Zusammenführen', detail: 'ein Stand, alle Tests' },
    { title: 'Prüfen', detail: 'Korrekturen am Handy; Beschreibung und Tests' },
    { title: 'Beheben', detail: 'Funde beheben, alles noch einmal testen, sichern' },
  ],
}

const S = args.S
const LIVE = args.LIVE
const K = `${S}/ist6k`, T = `${S}/ist6t`, D = `${S}/ist6d`, M = `${S}/ist6m`
const WS = `${S}/werkstatt6`

const RAHMEN = `
## Rahmen (gilt für dich – bitte genau einhalten)
- Projekt „Grünriss“ (Gartenplaner für NRW, reines JavaScript, Vite, MapLibre). Die Nutzerin ist keine Programmiererin und benutzt die App am iPhone (Safari). Code und Kommentare auf Deutsch, ausführlich kommentiert, verständlich für Nicht-Programmierer:innen, Einfachheit vor Cleverness. Texte in der App in Du-Form, kurz.
- Ausgangsstand ist der veröffentlichte Stand ${LIVE.slice(0, 7)} (Zweig claude/grunriss-initial-setup-Fawpx). Vier Aufgaben laufen nebeneinander, jede in einer EIGENEN Arbeitskopie mit eigenem node_modules: Korrekturen ${K}, Tests ${T}, Projektbeschreibung ${D}, Vorher-Messung ${M}. Fasse nur deine eigene Kopie an. Die Kopien ${S}/ist5 und ${S}/ist5-b gehören einem anderen laufenden Ablauf (Sonne und Boden) – nicht anfassen. Werkstatt für Skripte, Protokolle, Fotos: ${WS}/ (dein Unterordner steht in der Aufgabe).
- Netz – streng: keine Anfrage an www.wms.nrw.de, www.wfs.nrw.de oder einen anderen Dienst des Landes NRW, auch nicht zum Ausprobieren und nicht über WebFetch. Browser-Tests immer mit \`KATASTER=nachbau\` und einem eigenen Port (\`TEST_PORT=…\`, deine Ports stehen in der Aufgabe). Eigene Playwright-Skripte sperren fremde Adressen (page.route) oder benutzen die Nachbauten aus tests/.
- Datenschutz – streng: ${S}/eigener-garten/ und /root/.claude/uploads/ NIE öffnen oder auflisten. Keine echten Adressen, Koordinaten privater Gärten oder Namen in Code, Tests, Kommentaren, Commits oder Berichten – nur die erfundenen Gärten und die öffentlichen Prüfdaten, die schon im Projekt liegen.
- Browser: Chromium und Playwright sind vorinstalliert (\`require('playwright')\`), nichts nachinstallieren. Im Bericht nur schreiben, was du wirklich ausgeführt hast; Ausgaben wörtlich.
- Last: 4 Kerne für alle zusammen. Höchstens zwei Browser gleichzeitig je Aufgabe, rechenlastige Läufe mit \`nice -n 10\`. Lange Befehle (über 8 Minuten) im Hintergrund starten und auf ihr Ende warten. Beende nur Prozesse, die du selbst gestartet hast; am Ende laufen keine Server von dir mehr.
- Git: committen mit \`git -c user.name=Claude -c user.email=noreply@anthropic.com commit\`; jede Commit-Nachricht endet mit diesen zwei Zeilen (davor eine Leerzeile):
  Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01XVANFuN3zhKWCTU2Vtbxd8
  Früh und in kleinen Schritten committen. Sichern NUR mit dem push-Befehl deiner Aufgabe (GitHub meldet dabei „This repository moved“ – nur eine Weiterleitung). Nie ein anderer Zweig, NIE der Live-Zweig claude/grunriss-initial-setup-Fawpx, kein Pull Request, kein force-push, keine Zweige löschen. Keine Modellnamen in Code oder Texten (außer der Zeile oben).
- Jede Behebung bekommt eine Prüfung, die ohne sie rot ist (Gegenprobe wirklich ausführen, dann wieder einbauen).
- Antworte auf Deutsch, klar und knapp, ohne erfundene Kürzel.`

const HASH = /^[0-9a-f]{40}$/
const istHash = (x) => typeof x === 'string' && HASH.test(x.trim())

const DOKU = { type: 'array', description: 'Was in der Projektbeschreibung dazu stehen muss (CLAUDE.md ändert nur die Aufgabe „Projektbeschreibung“; das Zusammenführen trägt es ein)', items: { type: 'object', properties: { stelle: { type: 'string', description: 'Abschnitt und die Worte davor in der heutigen CLAUDE.md' }, alt: { type: 'string', description: 'wörtlich, leer bei Neuem' }, neu: { type: 'string' } }, required: ['stelle', 'neu'] } }
const BAU = {
  type: 'object',
  properties: {
    zusammenfassung: { type: 'string' },
    gemacht: { type: 'array', items: { type: 'object', properties: { was: { type: 'string' }, dateien: { type: 'string' }, beleg_vorher: { type: 'string', description: 'wie der Fehler nachgestellt wurde, mit Ausgabe' }, pruefung: { type: 'string', description: 'neue Prüfung und Gegenprobe (rot ohne die Behebung), Ausgabe wörtlich' } }, required: ['was', 'dateien'] } },
    tests: { type: 'string', description: 'Befehle und ERGEBNIS-Zeilen wörtlich' },
    doku: DOKU,
    offen: { type: 'array', items: { type: 'string' } },
    gesichert: { type: 'string' },
    kopf: { type: 'string', description: 'voller Hash (40 Zeichen) deines letzten Commits' },
  },
  required: ['zusammenfassung', 'gemacht', 'tests', 'doku', 'offen', 'gesichert', 'kopf'],
}
const MESSUNG = {
  type: 'object',
  properties: {
    zusammenfassung: { type: 'string' },
    dateien: { type: 'array', items: { type: 'string' } },
    werte: { type: 'string', description: 'die Tabelle „vorher“ je Gerät: Größe des Grundstücks, verdeckter Anteil, abgeschnittene Texte, Griffe unter Leiste oder Bilanz' },
    nachgemessen: { type: 'string', description: 'Meine Gärten quer, Suche quer mit Tastatur, Grundstückswahl und Rückfrage-Fenster am kleinsten Handy und quer' },
    abweichungen: { type: 'array', items: { type: 'string' }, description: 'wo der Bauplan nicht zum heutigen Stand passt' },
    offen: { type: 'array', items: { type: 'string' } },
    gesichert: { type: 'string' },
    kopf: { type: 'string' },
  },
  required: ['zusammenfassung', 'dateien', 'werte', 'nachgemessen', 'abweichungen', 'offen', 'gesichert', 'kopf'],
}
const FUNDE = {
  type: 'object',
  properties: {
    funde: { type: 'array', items: { type: 'object', properties: { titel: { type: 'string' }, schwere: { type: 'string', enum: ['hoch', 'mittel', 'niedrig'] }, datei: { type: 'string' }, beschreibung: { type: 'string' }, beleg: { type: 'string', description: 'Befehl und Ausgabe wörtlich' }, vorschlag: { type: 'string' } }, required: ['titel', 'schwere', 'beschreibung', 'beleg', 'vorschlag'] } },
    geprueft: { type: 'string', description: 'was du geprüft hast und was in Ordnung ist' },
  },
  required: ['funde', 'geprueft'],
}
const BEHEBUNG = {
  type: 'object',
  properties: {
    zusammenfassung: { type: 'string' },
    behoben: { type: 'array', items: { type: 'object', properties: { titel: { type: 'string' }, was: { type: 'string' }, gegenprobe: { type: 'string' } }, required: ['titel', 'was'] } },
    offen: { type: 'array', items: { type: 'object', properties: { titel: { type: 'string' }, grund: { type: 'string' } }, required: ['titel', 'grund'] } },
    tests: { type: 'string', description: 'alle ERGEBNIS-Zeilen auf dem Endstand wörtlich, auch Wiederholungen' },
    gesichert: { type: 'string' },
    kopf: { type: 'string' },
  },
  required: ['zusammenfassung', 'behoben', 'offen', 'tests', 'gesichert', 'kopf'],
}

// ------------------------------------------------------------------ Bauen
phase('Bauen')

const messung = agent(`${RAHMEN}

## Deine Aufgabe: Vorher-Messung für die Handy-Bedienung (Stufe H0) – in ${M} (Zweig arbeit-luecke4-bau), Ports 5531 bis 5535, Werkstatt ${WS}/messen/
Als Nächstes soll die Handy-Bedienung überarbeitet werden. Der Bauplan steht in ${S}/ist-l4/entwurf-luecke4/bauplan.md (lies ihn ganz, vor allem Abschnitt 2 „Messgrößen“, 6 „H0“, 7.4 „Rechner-Grundlinie“ und 10); die Antworten der Nutzerin dazu fehlen noch. Darum JETZT nur messen – an src/, index.html und style.css wird nichts geändert.
Inzwischen sind die Hecken in echter Breite und Fahrplan-Schritt 4 (Rasen und Wege, Zauberstab) veröffentlicht: Dein Stand ist genau dieser. Der Bauplan nennt an vielen Stellen Werte und Zeilen von früher.
1. Messaufbau: Vorlagen sind ${S}/werkstatt-l4-abschluss/skripte/messen-s4.cjs (und die übrigen Skripte dort) sowie ${S}/werkstatt-l4/messen/skripte/messen.cjs. Vor jedem Messen prüfen, dass die Schrift Geist geladen ist. Schreibe daraus ein sauberes, kommentiertes Skript ${M}/werkzeuge/handy-messen.cjs, das dieselbe Messung später nach dem Umbau wiederholen kann (Aufruf mit Adresse und Ausgabe-Datei; Ergebnis als JSON und als kurze Tabelle). Geräte und Zustände wie im Bauplan 2 und 7.3, dazu die ausgewählte Hecke mit ihrem Griff.
2. Messe den heutigen Stand: je Gerät und Zustand die Größe des Grundstücks auf dem Bildschirm, den verdeckten Anteil, Griffe/Pille/Seitenlängen/Schild unter Leiste oder Bilanz, abgeschnittene Texte, Höhe der Tippflächen, Lage von „Rückgängig“/„Wiederholen“/„Plan ansehen“.
3. Rechner-Grundlinie (7.4): 1280 × 800, 1366 × 768, 1280 × 720 und 600 × 700, jeder Zustand; als tests/daten/handy-grundlinie.json (nur Zahlen, erfundene Gärten) mit dem Skript, das sie erzeugt. Zweimal messen: Die Werte müssen sich wiederholen (±1 Bildpunkt), sonst die Ursache beheben.
4. Nachmessen, was bisher nur hochkant geprüft ist: „Meine Gärten“ quer (Regel: mindestens zwei Gärten ganz zu sehen), die Suche quer mit eingeblendeter Tastatur (Sichtfläche entsprechend niedriger nachstellen), die Grundstückswahl am kleinsten Handy und quer samt Rückfrage-Fenster. Fotos dazu nach ${WS}/messen/fotos/.
5. Prüfe den Bauplan gegen den heutigen Code: Stimmen die genannten Stellen, Namen und Kennungen noch (verlaufBox, freieRechtecke, platzFuerLeiste, seitenEtiketten, passeKarteEin, .toolbar__stufen, HINWEISE_NACH_SUCHE, breitenLage …)? Hat sich etwas geändert, das den Umbau anders macht? Schreibe das als neuen Abschnitt „13 Stand nach Fahrplan-Schritt 4 (H0)“ in eine Kopie des Bauplans: ${M}/entwurf-luecke4/bauplan.md (die ganze Datei aus ${S}/ist-l4 übernehmen und ergänzen; auch entwurf.md, fragen.md und den Ordner vorschau/ mitnehmen, bilder/ nicht).
Sichern: \`git -C ${M} push -q origin HEAD:claude/wip-luecke4-bau\`. Unter „kopf“ den vollen Hash.`, { label: 'Vorher-Messung', phase: 'Bauen', schema: MESSUNG }).catch(() => null)

const [korr, tests, doku] = await parallel([
  () => agent(`${RAHMEN}

## Deine Aufgabe: vier bekannte kleine Fehler beheben – in ${K} (Zweig arbeit-korrekturen), Ports 5511 bis 5515, Werkstatt ${WS}/korrekturen/
Alle vier sind schon veröffentlicht. Stelle jeden zuerst nach, behebe die Ursache so klein wie möglich, ergänze eine Prüfung in der passenden Testdatei, mach die Gegenprobe. Am Aussehen ändert sich nichts.
1. Abgebrochene Berührung an einem Griff. Die Griffe sind MapLibre-Marker; deren Ziehen endet nur mit „mouseup“ oder „touchend“ (node_modules/maplibre-gl/src/ui/marker.ts, _addDragHandler/_onUp), nicht mit „touchcancel“. Bricht das iPhone eine Berührung ab (Kontrollzentrum, Anruf, Wisch vom Bildschirmrand, App-Wechsel), bleibt der Griff „am Finger“: Der nächste Zug über die Karte verschiebt das Objekt, und in src/editor.js bleibt ziehtGerade wahr – was von außen kommt, wartet dann vergeblich (wennFrei). Nachstellen mit CDP Input.dispatchTouchEvent (touchStart, touchMove, touchCancel) für jede Art Griff: Ecke, kleiner Punkt zwischen zwei Ecken, Radius eines Baums, Breite einer Hecke, Drehen, Etikett zum Verschieben – je einmal mitten im Zug und einmal, bevor er begonnen hat (Finger liegt nur auf). Soll: Der Abbruch wirkt wie Loslassen – das Objekt bleibt, wo es gerade ist, gespeichert, EIN Schritt für „Rückgängig“; der nächste Zug bewegt nur die Karte; was wartete, kommt an die Reihe. Prüfe auch: zweiter Finger dazu und Abbruch beider; Abbruch, während „Ändern“ in der Prüfung läuft; die Maustaste außerhalb des Fensters losgelassen (gleiches Bild am Rechner? nur beheben, wenn es wirklich vorkommt); wo die App sonst eigene Berührungen verfolgt (src/planansicht.js, src/bilanzkarte.js, die runden Knöpfe), ob dort ein Abbruch sauber endet.
2. Vorlese-Programme hören von der Leiste nichts. Der Hinweis der Leiste (#ed-hint) ist kein Ansagebereich. Neu: ein unsichtbarer Bereich <p id="ed-ansage" class="nur-vorlesen" role="status"> wie #plan-ansage in index.html. Hinein kommen nur: die Sätze des Zauberstabs, der laufenden Suche, das Ende der Prüfung und einmalige Meldungen (warum ein Tipp nicht zählte, „nicht gespeichert“) – nur wenn sich der Text ändert, nie die gewöhnlichen Hinweise beim Zeichnen, und nie Texte, die nur zum Ausmessen kurz in der Leiste stehen (platzFuerLeiste, messeFassungen). Dazu aria-pressed an „Frei zeichnen“, „Rechteck“, „Zauberstab“ und an den Typen der Reihe, überall dort, wo „is-active“ gesetzt wird.
3. Rasen und Wege gehen verloren, wenn die Seite neu lädt, während eine Vorschau des Zauberstabs zu sehen ist und die Suche nach Rasen und Wegen gerade fertig wurde: Die Aufgabe wartet in wennFrei auf das Ende der Vorschau und ist bis dahin nicht im gespeicherten Garten. Wartet sie auf Teil A oder auf den bloß gewählten Zauberstab, steht sie schon darin (wartenderTeilB, teilBStand, fuehreNach). Soll: auch mit sichtbarer Vorschau – ohne die Vorschau selbst zu speichern, ohne einen Schritt für „Rückgängig“ und ohne etwas zu speichern, wenn nichts Neues dabei ist.
4. Eine Lücke im Höhenbild genau auf dem Grundstück gilt als vollständige Antwort: LUECKENHAFT.hoehen in src/analysebild.js erkennt nur ein Bild ganz ohne Höhen. Die Suche selbst meldet „nicht erreichbar“ schon, wenn für das Grundstück keine einzige Höhe da ist; die Ablage merkt sich die Antwort trotzdem, und der nächste Versuch fragt nicht neu. Soll: dieselbe Regel an beiden Stellen (eine Funktion, kein doppelter Code).
Danach auf deinem Stand: alle Node-Tests und die Browser-Tests zeichnen, zauberstab-bedienung, rasenwege, vorschlaege, planansicht, rasen-bilanz (zwei Gruppen nebeneinander).
CLAUDE.md nicht ändern – was dort stehen muss, kommt unter „doku“.
Sichern: \`git -C ${K} push -q origin HEAD:claude/wip-korrekturen\`. Unter „kopf“ den vollen Hash.`, { label: 'Korrekturen', phase: 'Bauen', schema: BAU }),

  () => agent(`${RAHMEN}

## Deine Aufgabe: wacklige Tests festigen, Testläufe schneller machen – in ${T} (Zweig arbeit-tests), Ports 5521 bis 5529, Werkstatt ${WS}/tests/
Nur Dateien unter tests/ und package.json ändern, nichts in src/. (Gleichzeitig ergänzt eine andere Aufgabe neue Prüfungen in zeichnen, zauberstab-bedienung, rasenwege, vorschlaege und analysebild – ändere darum nur die Stellen, die du brauchst, und sortiere nichts um.)
1. Festigen. Bekannt wacklig, wenn der Rechner ausgelastet ist: zeichnen H13 (zwei schnelle Tipps), vorschlaege DS2 (Doppeltipp auf ein Schild), gaerten „N Handy: Doppeltipp auf den Listeneintrag“, planansicht A12 (Zeiten) und B11 am iPhone 13 (die Zahl der Ebenen kam als „?“), zuzweit „Schiff beim Gast: fährt durchgehend“, erkennung (Rechenzeit, Grenze 10 ms), flaechen (Auto-Regel höchstens 1,25-fach). Suche nach weiteren Stellen derselben Art (Doppeltipps mit echter Uhr, feste Wartezeiten vor einer Prüfung, Zeitgrenzen gegen die Wanduhr). Mittel: Doppeltipps mit vorgegebenen Zeitstempeln (page.doppeltipp in zeichnen, doppeltippBei in planansicht – gern als gemeinsamer Helfer in einer Datei); warten, bis etwas wirklich da ist, statt fest zu warten; Rechenzeiten als bester Wert aus mehreren Läufen und im Verhältnis zu einer Eichrechnung, die im selben Moment läuft. Eine Prüfung darf dadurch nie weniger fangen: je geänderter Stelle eine Gegenprobe (den Fehler einbauen, den sie fangen soll → rot). Beweis der Festigkeit: jede geänderte Prüfung fünfmal grün, während vier Rechenschleifen nebenher laufen (\`nice -n 0 node -e "while(true){}"\`, danach beenden).
2. Schneller. \`npm test\` führt 23 Dateien nacheinander aus, und jede neue Datei muss in eine lange Zeile von package.json. Neu: tests/alle.mjs – findet tests/*.test.mjs selbst, führt sie in mehreren Reihen nebeneinander aus (TEST_NEBENEINANDER, sonst Kerne minus 1, höchstens 3; die längsten zuerst), zeigt die Ausgabe je Datei am Stück, am Ende je Datei Ergebnis und Dauer und eine Zeile gesamt; Rückgabe 1, sobald eine scheitert, abstürzt oder nichts prüft; Dateinamen als Argument wählen einzelne aus. Dateien, die Rechenzeiten prüfen, dürfen dabei nicht wackeln (siehe 1; notfalls laufen sie allein am Schluss). \`npm test\` ruft nur noch diese Datei auf.
tests/browser.cjs: TEST_NEBENEINANDER=3 lässt mehrere Browser-Tests gleichzeitig gegen den einen Entwicklungsserver laufen (Vorgabe bleibt 1; die längsten zuerst; Ausgabe je Test am Stück; Rückgabe und Schlusszeile wie bisher, dazu die Dauer je Test). Prüfe, ob sich Tests dabei stören können (gleiche Dateien in tests/ausgabe/, gleiche Ports). Wenn der längste Test den ganzen Lauf bestimmt: ihn in Abschnitte teilen, die einzeln laufen können (zeichnen und planansicht nehmen schon Teile als Argument) – nur, wenn am Ende wirklich alle Teile gelaufen sind und das geprüft wird.
Miss vorher und nachher die Dauer von \`npm test\` und die eines Laufs aller Browser-Tests (nachher mit 3 nebeneinander) und gib beides an. Am Ende müssen alle Tests einmal ganz grün gelaufen sein.
CLAUDE.md nicht ändern – was dort stehen muss, kommt unter „doku“.
Sichern: \`git -C ${T} push -q origin HEAD:claude/wip-tests\`. Unter „kopf“ den vollen Hash.`, { label: 'Tests', phase: 'Bauen', schema: BAU }),

  () => agent(`${RAHMEN}

## Deine Aufgabe: die Projektbeschreibung teilen – in ${D} (Zweig arbeit-doku), Werkstatt ${WS}/doku/
CLAUDE.md ist auf rund 2.000 Zeilen (140 KB) gewachsen. Sie verspricht einen „kurzen Überblick, … damit auch Nicht-Programmierer:innen dem Projekt folgen können“, und sie wird in jeder Arbeitssitzung ganz geladen. Teile sie, ohne dass etwas verloren geht:
- CLAUDE.md wird wieder kurz (Ziel höchstens 300 Zeilen und 22 KB): was Grünriss ist; aktueller Stand – je Schritt zwei bis fünf Sätze, was die Nutzerin damit tun kann, mit Verweis auf die Einzelheiten; was geplant ist; Technik knapp; Projektstruktur mit einer Zeile je Datei; Veröffentlichung und Arbeitsweise; Tests (die Befehle und die Regeln); lokal starten; Design- und Code-Konventionen (diese beiden Abschnitte wörtlich lassen). Dazu ein neuer Abschnitt „Wo steht was“: je Datei in docs/ ein Satz, und die Regel: Vor einer Änderung an einem Bereich dessen Datei in docs/ lesen; danach dort nachtragen; CLAUDE.md bleibt kurz. Dazu ein kurzer Abschnitt „Regeln, die man leicht übersieht“ mit den bereichsübergreifenden Festlegungen, die heute verstreut im Text stehen (etwa: offene Vorschläge zählen nirgends mit; ein Wert für die Heckenbreite; alle Texte einer Sache an einer Stelle; neue lange Texte in LAENGSTE_TEXTE; Speicherformat nur mit neuer Versionsnummer ändern; Farben für Daten nur gemeinsam und geprüft ändern; „hidden“ hat Vorrang; Lizenzliste nach jedem neuen Paket) – nur sammeln, was schon irgendwo steht, nichts erfinden.
- docs/ nimmt die Einzelheiten auf, möglichst wörtlich: editor.md (Schritt 3a), gaerten.md (Meine Gärten und Speicherformat), gebaeude-und-luftbild.md (Fahrplan-Schritt 1), baeume-und-hecken.md (Fahrplan-Schritt 2), planansicht.md (Fahrplan-Schritt 3), rasen-wege-zauberstab.md (Fahrplan-Schritt 4), tests.md (was jeder Test prüft und wie die Nachbauten arbeiten), bonus-seiten.md (Inselspiel, Weißwein, Kegelpegel, Obergeschoss in 3D, Abstellraum). Jede Datei beginnt mit zwei, drei Sätzen: worum es geht, welche Dateien im Code dazugehören. Lange Absätze dürfen Zwischenüberschriften bekommen, damit man etwas findet; Sätze umformulieren nur, wo sich ein Verweis ändert („siehe oben“, „steht direkt darüber“, „siehe „Meine Gärten““ → Verweis auf die neue Datei).
- KEGELPEGEL.md, MEHRSPIELER.md und Automatisierung_dors93.md bleiben, wie sie sind; README.md nur, wenn ein Verweis nicht mehr stimmt. Verweise auf CLAUDE.md in Kommentaren (src/grundstueck.js, tests/hoehen.test.mjs, tests/zeichnen.test.cjs) auf die neue Stelle umbiegen – in src/ und tests/ sonst nichts ändern.
- Beweise, dass nichts fehlt: Ein Skript in der Werkstatt zerlegt die alte CLAUDE.md in Sätze (Leerraum vereinheitlicht) und sucht jeden in CLAUDE.md und docs/. Was nicht wörtlich da ist, listest du mit altem und neuem Wortlaut und Grund auf. Prüfe ebenso, dass jeder Verweis auf eine Datei stimmt, dass jede Datei unter src/, tests/, werkzeuge/ und public/ in der Projektstruktur vorkommt (Gruppen wie „Lizenztexte“ erlaubt) und dass die Zahlen und Befehle stimmen, die in der kurzen Fassung stehen.
- Lies am Ende CLAUDE.md so, wie es eine Nutzerin ohne Vorwissen tut: keine unerklärten Kürzel, kurze Sätze.
Danach \`npm test\` und \`node werkzeuge/lizenzen-erzeugen.mjs --pruefen\` grün.
Unter „doku“ nichts (die Datei änderst du ja selbst). Sichern: \`git -C ${D} push -q origin HEAD:claude/wip-doku\`. Unter „kopf“ den vollen Hash.`, { label: 'Projektbeschreibung', phase: 'Bauen', schema: BAU }),
])

const straenge = { korr, tests, doku }
const gut = Object.entries(straenge).filter(([, x]) => x && istHash(x.kopf)).map(([n]) => n)
log(`Fertig: ${gut.join(', ') || 'nichts'}`)
if (!gut.includes('korr')) {
  return { straenge, messung: await messung, abgebrochen: 'Korrekturen ohne gültigen Stand' }
}

// ------------------------------------------------------------------ Zusammenführen
phase('Zusammenführen')

const ohneKopf = (x, n) => JSON.stringify(x).slice(0, n)
const zusammen = await agent(`${RAHMEN}

## Deine Aufgabe: die Stränge zu einem Stand zusammenführen – in ${K} (Zweig arbeit-korrekturen), Ports 5541 bis 5545, Werkstatt ${WS}/zusammen/
Korrekturen (schon hier): ${ohneKopf(korr, 9000)}
Tests${gut.includes('tests') ? ` (Zweig arbeit-tests, ${tests.kopf.trim()})` : ' – kein gültiger Stand, weglassen'}: ${ohneKopf(tests, 8000)}
Projektbeschreibung${gut.includes('doku') ? ` (Zweig arbeit-doku, ${doku.kopf.trim()})` : ' – kein gültiger Stand, weglassen'}: ${ohneKopf(doku, 6000)}
1. Mische die gültigen Stände mit \`git merge --no-ff\` ein (alle liegen im selben Repository). Konflikte so lösen, dass beide Seiten erhalten bleiben; neue Prüfungen des Strangs „Korrekturen“ benutzen, wo es passt, die gemeinsamen Helfer des Strangs „Tests“.
2. Trage ein, was unter „doku“ gemeldet wurde – in die neue Datei in docs/, in die es gehört (die Stellen meinen die alte CLAUDE.md); in CLAUDE.md nur, wenn es in die kurze Übersicht gehört.
3. Alle Tests auf dem gemeinsamen Stand: \`npm test\` und alle Browser-Tests (KATASTER=nachbau, mit dem neuen TEST_NEBENEINANDER=3). Scheitert etwas, die Ursache finden: ein echter Fehler wird behoben; war es nur die Last, allein wiederholen und beides berichten – und die Stelle nennen, denn genau das sollte nicht mehr vorkommen.
4. \`node werkzeuge/lizenzen-erzeugen.mjs --pruefen\`, \`npx vite build\` in einen Ordner der Werkstatt.
Sichern: \`git -C ${K} push -q origin HEAD:claude/wip-korrekturen\`. Unter „kopf“ den vollen Hash.`, { label: 'Zusammenführen', phase: 'Zusammenführen', schema: BEHEBUNG })

if (!zusammen || !istHash(zusammen.kopf)) {
  return { straenge, zusammen, messung: await messung, abgebrochen: 'Zusammenführen ohne gültigen Stand' }
}
const STAND = zusammen.kopf.trim()
log(`Gemeinsamer Stand ${STAND.slice(0, 7)} – jetzt wird geprüft`)

// ------------------------------------------------------------------ Prüfen
phase('Prüfen')

const PRUEF = `${RAHMEN}

## Du prüfst nur – ändere nichts in ${K}
Der Stand ist ${STAND} (Zweig arbeit-korrekturen in ${K}); verglichen wird mit dem veröffentlichten Stand ${LIVE}. Zum Ausprobieren und für Gegenproben eine eigene Kopie: \`git -C ${K} worktree add --detach <dein Werkstatt-Ordner>/kopie ${STAND}\` und node_modules hineinkopieren; am Ende die Kopie mit \`git worktree remove --force\` entfernen. Versuche, Fehler zu finden, die die Bauenden übersehen haben; verlass dich nicht auf ihren Bericht. Melde nur, was du selbst nachgestellt hast, mit Befehl und Ausgabe. Nichts zu finden ist ein gültiges Ergebnis.
Bericht des Zusammenführens: ${ohneKopf(zusammen, 6000)}`

const [pruefA, pruefB] = await parallel([
  () => agent(`${PRUEF}

## Deine Prüfung: die vier Korrekturen am Handy und am Rechner – Ports 5551 bis 5555, Werkstatt ${WS}/pruefen/app/
Bericht der Bauenden: ${ohneKopf(korr, 9000)}
- \`git diff ${LIVE} ${STAND} -- src index.html\` ganz lesen: Gibt es Nebenwirkungen, doppelten Code, Fälle, die nicht bedacht sind?
- Abgebrochene Berührungen an jeder Art Griff, in Editor und Prüf-Karte („Ändern“), mit einem und zwei Fingern, mit anschließendem Zug, Tipp, Doppeltipp und Zwei-Finger-Zoom; der Verlauf („Rückgängig“/„Wiederholen“) danach; was wartete (Suche fertig während des Abbruchs); Speichern und Neuladen danach. Auch die gewöhnlichen Züge und kleinen verrutschten Tipps müssen sich genauso verhalten wie vorher.
- Ansagen: Was wird wann in #ed-ansage geschrieben (mit einem MutationObserver mitschreiben) – beim Zeichnen, Bearbeiten, Prüfen, bei der Suche, beim Zauberstab, beim Drehen des Handys und beim Öffnen? Zu viel, doppelt, veraltet oder falsch? aria-pressed überall richtig?
- Neuladen mit sichtbarer Vorschau in mehreren Reihenfolgen (Suche fertig vor/nach der Vorschau, nichts Neues, leerer Garten, „Rückgängig“ danach).
- Höhenbild mit Lücke: nur auf dem Grundstück, nur daneben, teils.
- Sieht die App in Ruhe, beim Zeichnen, Bearbeiten und Prüfen genauso aus wie der veröffentlichte Stand (Bildschirmfotos beider Stände Bildpunkt für Bildpunkt vergleichen, iPhone 13, iPhone SE, Rechner)?`, { label: 'Prüfung App', phase: 'Prüfen', schema: FUNDE }),

  () => agent(`${PRUEF}

## Deine Prüfung: Projektbeschreibung und Tests – Ports 5561 bis 5565, Werkstatt ${WS}/pruefen/doku/
Berichte der Bauenden: Projektbeschreibung ${ohneKopf(doku, 5000)} – Tests ${ohneKopf(tests, 7000)}
- Vollständig? Mit einem eigenen Skript (nicht dem der Bauenden) die alte CLAUDE.md (\`git show ${LIVE}:CLAUDE.md\`) gegen CLAUDE.md und docs/ prüfen: Welche Aussage fehlt oder ist sinnentstellt? Stimmen Verweise, Dateinamen, Befehle?
- Richtig? Nimm 25 Aussagen über das Verhalten der App aus docs/ (verteilt über alle Dateien) und vergleiche sie mit dem Code. Falsches melden, auch wenn es schon in der alten Fassung falsch war.
- Brauchbar? Lies CLAUDE.md wie jemand, der das Projekt nicht kennt und nicht programmiert – und wie jemand, der gleich etwas an der Planansicht ändern soll: Findet man schnell, was man wissen muss? Fehlt in der kurzen Fassung eine Regel, deren Verletzung Schaden anrichtet?
- Testläufe: tests/alle.mjs und tests/browser.cjs mit einem Test, der scheitert, einem, der abstürzt, einem, der nichts prüft, und einem unbekannten Namen – stimmen Ausgabe und Rückgabe? Wird wirklich jeder Test und jeder Teil ausgeführt (Zahl der Prüfungen je Test gegen den veröffentlichten Stand vergleichen)?
- Gefestigte Prüfungen: Baue in deiner Kopie bei mindestens sechs von ihnen den Fehler ein, den sie fangen sollen, und sieh nach, ob sie rot werden.`, { label: 'Prüfung Beschreibung und Tests', phase: 'Prüfen', schema: FUNDE }),
])

const funde = [...((pruefA && pruefA.funde) || []), ...((pruefB && pruefB.funde) || [])]
log(`${funde.length} Funde${pruefA && pruefB ? '' : ' – ACHTUNG: eine Prüfung hat kein Ergebnis geliefert'}`)

// ------------------------------------------------------------------ Beheben
phase('Beheben')

const mess = await messung
const fertig = funde.length === 0 ? null : await agent(`${RAHMEN}

## Deine Aufgabe: die Funde der beiden Prüfungen beheben – in ${K} (Zweig arbeit-korrekturen, Stand ${STAND}), Ports 5571 bis 5575, Werkstatt ${WS}/beheben/
Funde: ${JSON.stringify(funde).slice(0, 40000)}
- Prüfe jeden Fund zuerst selbst nach. Stimmt er, behebe die Ursache klein und sauber, mit einer Prüfung, die ohne die Behebung rot ist (bei der Beschreibung genügt die richtige Fassung). Stimmt er nicht oder ist er eine Geschmacksfrage: begründet unter „offen“.
- Danach alles auf dem Endstand: \`npm test\`, alle Browser-Tests (KATASTER=nachbau, TEST_NEBENEINANDER=3), \`node werkzeuge/lizenzen-erzeugen.mjs --pruefen\`, \`npx vite build\` in die Werkstatt. Hast du nach dem letzten ganzen Lauf noch etwas in src/, index.html oder tests/ geändert, laufen die betroffenen Tests noch einmal.
- Beschreibung in docs/ und CLAUDE.md nachziehen, wo sich etwas geändert hat; CLAUDE.md bleibt kurz.
Sichern: \`git -C ${K} push -q origin HEAD:claude/wip-korrekturen\`. Unter „kopf“ den vollen Hash. git status muss sauber sein, kein Server von dir läuft mehr.`, { label: 'Beheben', phase: 'Beheben', schema: BEHEBUNG })

return { straenge, zusammen, pruefungen: { app: pruefA, beschreibungUndTests: pruefB }, fertig, messung: mess, endstand: fertig && istHash(fertig.kopf) ? fertig.kopf.trim() : STAND }
