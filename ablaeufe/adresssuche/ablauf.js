export const meta = {
  name: 'adresssuche-regelkonform',
  description: 'Adresssuche: keine Vorschläge mehr beim Tippen (Regeln des Adressdienstes), Knopf „Suchen“, Antworten merken, 1 s Abstand; zwei unabhängige Prüfungen, Funde beheben, alle Tests – auf eigenem Zweig, nichts veröffentlichen',
  phases: [
    { title: 'Bauen', detail: 'nach dem Bauplan: main.js, Suchfeld, Tests, Beschreibung' },
    { title: 'Prüfen', detail: 'Bedienung an Handy und Rechner; Regeln, Code, Tests und Beschreibung' },
    { title: 'Beheben', detail: 'Funde beheben, alle Tests auf dem Endstand' },
  ],
}

const S = args.S, BASIS = args.BASIS
const W = `${S}/ist7s`, WS = `${S}/werkstatt7s`

const RAHMEN = `
## Rahmen (gilt für dich – bitte genau einhalten)
- Projekt „Grünriss“ (Gartenplaner für NRW, reines JavaScript, Vite, MapLibre). Die Nutzerin ist keine Programmiererin und benutzt die App am iPhone 13 in Safari (hochkant etwa 390 × 664 sichtbar, quer etwa 844 × 342). Code und Kommentare auf Deutsch, ausführlich kommentiert, Einfachheit vor Cleverness; CLAUDE.md und die Dateien in docs/ gelten.
- Auftrag: Die Adresssuche hält künftig die Regeln des Adressdienstes ein. Der Bauplan ist ${WS}/bauplan.md – lies ihn zuerst ganz, er entscheidet (Festlegungen A1 bis A10, Kleinigkeiten K1 und K2, Tests, Beschreibung). Die Regeln des Dienstes liegen daneben: ${WS}/regeln-adressdienst.md. Wo der Plan nicht zum Code passt, wählst du die einfachste Lösung mit demselben Ergebnis und nennst die Abweichung.
- Ausgangsstand ${BASIS.slice(0, 7)} (veröffentlicht). Arbeitskopie: ${W} (Zweig arbeit-adresssuche, eigenes node_modules – nie verlinken). Skripte, Protokolle und Fotos nach ${WS}/ (dein Unterordner steht in der Aufgabe). Andere Ordner im Scratchpad nicht anfassen.
- Netz – streng: keine Anfrage an nominatim.openstreetmap.org (auch nicht zum Ausprobieren – in den Tests ist der Dienst nachgestellt), an www.wms.nrw.de, www.wfs.nrw.de oder einen anderen Dienst des Landes. Browser-Tests immer mit KATASTER=nachbau und deinen Ports; eigene Playwright-Skripte sperren fremde Adressen oder benutzen die Nachbauten aus tests/. Die Variable ECHT nie setzen.
- Datenschutz – streng: ${S}/eigener-garten/ und /root/.claude/uploads/ NIE öffnen. Nur erfundene Gärten; in Code, Tests, Commits und Berichten keine echten Adressen außer denen, die schon in den Tests stehen.
- Chromium und Playwright sind vorinstalliert, nichts nachinstallieren. Safari gibt es hier nicht: Was nur am Gerät zu prüfen ist (Tastatur, ihre Taste „Suchen“), sagst du so.
- Last: 4 Kerne für alle. Höchstens zwei Browser gleichzeitig je Aufgabe (beim ganzen Browser-Lauf TEST_NEBENEINANDER=3), lange Befehle im Hintergrund. Beende nur eigene Prozesse; am Ende läuft kein Server von dir mehr.
- Git: mit \`git -c user.name=Claude -c user.email=noreply@anthropic.com commit\`, früh und in kleinen Schritten; jede Nachricht endet mit diesen zwei Zeilen (davor eine Leerzeile):
  Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01XVANFuN3zhKWCTU2Vtbxd8
  Sichern NUR mit: git push -q origin HEAD:claude/wip-adresssuche (GitHub meldet „This repository moved“ – nur eine Weiterleitung). Nie ein anderer Zweig, NIE der Live-Zweig claude/grunriss-initial-setup-Fawpx, kein Pull Request, kein force-push. Keine Modellnamen in Code oder Texten (außer der Zeile oben).
- Tests: „npm test“ (rund 90 s); ein Browser-Test gegen den eigenen Server: „npx vite --host 127.0.0.1 --port <Port> --strictPort“ und dann „KATASTER=nachbau node tests/<name>.test.cjs http://127.0.0.1:<Port>/ [Teile]“; alle: „KATASTER=nachbau TEST_PORT=<Port> TEST_NEBENEINANDER=3 npm run test:browser“ (rund 24 min, im Hintergrund starten und auf das Ende warten).
- Berichte nur, was du wirklich ausgeführt hast; Ausgaben wörtlich. Antworte auf Deutsch, klar und knapp.`

const HASH = /^[0-9a-f]{40}$/
const istHash = (x) => typeof x === 'string' && HASH.test(x.trim())
const kurz = (x, n) => JSON.stringify(x).slice(0, n)

const BAU = {
  type: 'object',
  properties: {
    zusammenfassung: { type: 'string' },
    gebaut: { type: 'array', items: { type: 'object', properties: { festlegung: { type: 'string' }, was: { type: 'string' }, dateien: { type: 'string' } }, required: ['festlegung', 'was'] } },
    geaenderte_pruefungen: { type: 'array', items: { type: 'object', properties: { pruefung: { type: 'string' }, vorher: { type: 'string' }, jetzt: { type: 'string' } }, required: ['pruefung', 'vorher', 'jetzt'] }, description: 'jede bestehende Prüfung, deren Sinn sich geändert hat' },
    neue_pruefungen: { type: 'array', items: { type: 'object', properties: { pruefung: { type: 'string' }, gegenprobe: { type: 'string', description: 'womit sie rot wird, mit Ausgabe' } }, required: ['pruefung', 'gegenprobe'] } },
    abweichungen: { type: 'array', items: { type: 'string' } },
    tests: { type: 'string', description: 'was gelaufen ist, ERGEBNIS-Zeilen wörtlich' },
    fotos: { type: 'array', items: { type: 'string' } },
    offen: { type: 'array', items: { type: 'string' } },
    kopf: { type: 'string', description: 'voller Hash (40 Zeichen) deines letzten Commits' },
  },
  required: ['zusammenfassung', 'gebaut', 'geaenderte_pruefungen', 'neue_pruefungen', 'abweichungen', 'tests', 'offen', 'kopf'],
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
    tests: { type: 'string', description: 'alle ERGEBNIS-Zeilen auf dem Endstand wörtlich, auch Wiederholungen' },
    fotos: { type: 'array', items: { type: 'string' } },
    kopf: { type: 'string' },
  },
  required: ['zusammenfassung', 'behoben', 'offen', 'tests', 'fotos', 'kopf'],
}

phase('Bauen')
const bau = await agent(`Du baust die Adresssuche nach dem Bauplan um.
${RAHMEN}

## Deine Aufgabe
1. Bauplan, die Regeln des Dienstes, src/main.js (Abschnitte 1 und 3 bis 8), index.html (Suchleiste), src/style.css (Abschnitte 4 und 5) und die betroffenen Tests lesen.
2. A1 bis A10 bauen, dann K1 und K2 (K2 erst nachweisen, dann beheben).
3. Tests anpassen und ergänzen wie im Bauplan – jede neue Prüfung mit Gegenprobe (kurz die Änderung herausnehmen oder gegen ${BASIS.slice(0, 7)} laufen lassen; eine Vergleichskopie legst du unter ${WS}/bau/ an und entfernst sie am Ende).
4. Beschreibung anpassen.
5. Laufen lassen: npm test; ablauf, feinheiten, gaerten, rasen-bilanz ganz; aus zeichnen, planansicht und zauberstab-bedienung die Teile, die du angefasst hast. (Den ganzen Lauf macht am Ende die Phase „Beheben“.)
6. Fotos der Suchleiste (deviceScaleFactor 2) nach ${WS}/bau/: Start leer, Text getippt mit Knopf, Suche läuft, Treffer – bei 390 × 664, 844 × 342, 320 × 568 und 1280 × 800. Sieh sie dir selbst an und bessere nach, was nicht ruhig und aufgeräumt aussieht.
Ports 5601 bis 5609, Unterordner ${WS}/bau/. Committen und sichern nach jedem abgeschlossenen Stück.`, { label: 'Adresssuche bauen', phase: 'Bauen', schema: BAU })

if (!bau || !istHash(bau.kopf)) {
  log('Der Bau kam ohne gültigen Stand zurück – hier ist Schluss.')
  return { abgebrochen: 'bauen', bau }
}
log(`Gebaut: ${bau.kopf.slice(0, 7)} – jetzt zwei unabhängige Prüfungen.`)

phase('Prüfen')
const PRUEFREGEL = `Du änderst nichts am Projekt und committest nichts. Geprüft wird der Stand ${bau.kopf} in ${W} (nur lesen; für Versuche mit geändertem Code legst du dir unter deinem Unterordner eine eigene Kopie an und löschst sie am Ende). Melde nur, was du selbst nachgestellt oder am Code eindeutig belegt hast – mit Beleg. Geschmacksfragen und Vorschläge für neue Funktionen sind keine Funde. Findest du nichts, ist das ein gutes Ergebnis. Schwere: hoch = die Suche geht nicht, falsche Adresse, Anfrage gegen die Regeln; mittel = im Alltag spürbar; niedrig = Kleinigkeit.`
const pruefungen = await parallel([
  () => agent(`Du prüfst unabhängig, wie sich die umgebaute Adresssuche bedient – am iPhone und am Rechner.
${RAHMEN}

## Deine Aufgabe
${PRUEFREGEL}
Bediene die App mit eigenen Playwright-Skripten wie ein Mensch, der bisher Vorschläge beim Tippen gewohnt war: iPhone 13 (hochkant 390 × 664, quer 844 × 342), 320 × 568, 375 × 667, Rechner 1280 × 800 und ein schmales Fenster (560 × 800); mit Finger (echte Touch-Ereignisse), Maus und nur mit der Tastatur (Tab, Enter, Esc). Achte besonders auf:
- Versteht man, was nach dem Tippen zu tun ist? Ist der Knopf „Suchen“ immer da, wenn man ihn braucht, und nie, wenn er nichts täte?
- schnelles und falsches Bedienen: Doppeltipp und Doppelklick auf „Suchen“, Enter festgehalten, Enter während der Suche, Weitertippen während der Suche, Text löschen, Einfügen aus der Zwischenablage, automatisches Ausfüllen, Leerzeichen am Rand, sehr langer Text, Emojis;
- Dienst langsam, hängt, Fehler 429/500, leere Antwort, ungültiges JSON – was sagt die App, kommt man weiter?
- Zusammenspiel: Liste „Meine Gärten“ offen, Garten aus der Liste öffnen, während gesucht wird; nach „Neu beginnen“; nach dem Löschen eines Gartens; Suchleiste ausgeblendet (Editor offen, Blatt offen); Handy drehen mit offener Trefferliste;
- Fokus und Bildschirmtastatur (so weit Chromium es zeigt), Lesbarkeit, Kontrast des Knopfs, nichts abgeschnitten, nichts überdeckt;
- K2: Zauberstab mit Vorschau, während Rasen und Wege ankommen, dann Esc, „Abbrechen“, „Rückgängig“, „Übernehmen“ und „Schließen“ – jeweils wie beschrieben?
Bericht der Bauenden (nicht glauben, nachprüfen): ${kurz(bau, 7000)}
Ports 5611 bis 5619, Unterordner ${WS}/pruef1/.`, { label: 'Bedienung prüfen', phase: 'Prüfen', schema: FUNDE }),
  () => agent(`Du prüfst unabhängig, ob die umgebaute Adresssuche die Regeln des Dienstes wirklich einhält – und ob Code, Tests und Beschreibung stimmen.
${RAHMEN}

## Deine Aufgabe
${PRUEFREGEL}
- Regeln: Suche jeden Weg, auf dem eine Anfrage an den Adressdienst hinausgehen kann (Code lesen, dann mit einem Skript mitzählen: tippen, löschen, einfügen, Enter festhalten, viele verschiedene Suchen in schneller Folge, Abbrüche, Fehler, zwei Suchen mit Nachfrage hintereinander). Geht je eine ohne Enter oder „Suchen“ hinaus? Je zwei in weniger als 1 s – auch nach einem Abbruch oder Fehler? Je dieselbe zweimal, obwohl beantwortet? Gilt der Abstand auch, wenn eine wartende Suche verworfen wird und gleich die nächste kommt?
- Code: git diff ${BASIS}..${bau.kopf} ganz lesen. Tote Reste der alten Vorschläge, falsche Kommentare, Wettläufe zwischen Suche, Abbruch, Zeitlimit und Merken, Verstöße gegen CLAUDE.md. Kommt etwas Gesuchtes in den Speicher des Browsers, in die Konsole oder in eine Adresse?
- Tests: Ist eine Prüfung weggefallen oder schwächer geworden? Vergleiche die Prüfungen jedes geänderten Tests vorher und nachher (Namen und Anzahl). Ist eine neue blind (bleibt grün, wenn man die Änderung herausnimmt)? Verlassen sich welche auf knappe Wartezeiten?
- K2: Stimmen docs/rasen-wege-zauberstab.md, die Kommentare in src/editor.js und das Verhalten jetzt überein?
- Beschreibung: CLAUDE.md, README.md und docs/ zur Adresssuche am Code nachprüfen; auch nach Stellen suchen, die noch von Vorschlägen beim Tippen reden. Stimmen Link und Wiedergabe der Regeln?
Bericht der Bauenden (nicht glauben, nachprüfen): ${kurz(bau, 7000)}
Ports 5621 bis 5629, Unterordner ${WS}/pruef2/.`, { label: 'Regeln, Code, Tests prüfen', phase: 'Prüfen', schema: FUNDE }),
])
const funde = pruefungen.filter(Boolean).flatMap((p, i) => p.funde.map((f) => ({ ...f, pruefung: i === 0 ? 'Bedienung' : 'Regeln, Code, Tests' })))
const fehlt = pruefungen.filter((p) => !p).length
if (fehlt) log(`Achtung: ${fehlt} von 2 Prüfungen kamen nicht zurück.`)
log(`${funde.length} Funde (hoch: ${funde.filter((f) => f.schwere === 'hoch').length}, mittel: ${funde.filter((f) => f.schwere === 'mittel').length}, niedrig: ${funde.filter((f) => f.schwere === 'niedrig').length}).`)

phase('Beheben')
const fertig = await agent(`Du behebst die Funde der beiden Prüfungen und bringst den Stand zum Abschluss.
${RAHMEN}

## Deine Aufgabe
Stand: ${bau.kopf} in ${W}.
1. Jeden Fund selbst nachstellen. Stimmt er: beheben, mit einer Prüfung, die ohne die Behebung rot ist (bei reinen Texten genügt der Abgleich am Code). Stimmt er nicht oder widerspricht er dem Bauplan: unter „offen“ mit Grund. Nichts darüber hinaus umbauen.
2. Auf dem Endstand laufen lassen – alles auf genau dem Commit, den du als „kopf“ meldest: npm test; den ganzen Browser-Lauf (KATASTER=nachbau, TEST_NEBENEINANDER=3); „npx vite build“ nach ${WS}/beheben/bau; „node werkzeuge/lizenzen-erzeugen.mjs --pruefen“. Wird etwas rot: Ursache finden, nicht einfach wiederholen; jede Wiederholung steht im Bericht.
3. Fotos des Endstands (deviceScaleFactor 2) nach ${WS}/beheben/: Text getippt mit Knopf und Treffer, je bei 390 × 664, 844 × 342 und 1280 × 800.
4. Bericht nach ${WS}/beheben/bericht.md: je Fund, was du getan hast, die Gegenprobe, alle Schlusszeilen.
Committen und sichern nach jedem Stück; am Ende ist git status sauber und claude/wip-adresssuche steht auf deinem Kopf.
Die Funde: ${JSON.stringify(funde)}
Offen aus dem Bau: ${kurz(bau.offen, 3000)}
Ports 5631 bis 5639, Unterordner ${WS}/beheben/.`, { label: 'Funde beheben, alle Tests', phase: 'Beheben', schema: FERTIG })

return { bau: { kopf: bau.kopf, zusammenfassung: bau.zusammenfassung, abweichungen: bau.abweichungen, geaenderte_pruefungen: bau.geaenderte_pruefungen, offen: bau.offen }, funde, pruefungen_fehlen: fehlt, fertig }
