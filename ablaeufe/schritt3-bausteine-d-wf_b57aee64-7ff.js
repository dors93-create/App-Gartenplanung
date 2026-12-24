export const meta = {
  name: 'schritt3-bausteine-d',
  description: 'Schritt 3 bauen (nur neue Dateien, D1–D7 aus dem Bauplan): Beschriftung, Plan-Daten, Schriftmaße, Planblatt, Planansicht mit Testseite, Browser-Test Teil A, Prüfung, Behebung, iPhone-Vorschau – Sicherung nach jeder Stufe',
  phases: [
    { title: 'Bauen', detail: 'D1–D3, D4, D5, D6 nacheinander' },
    { title: 'Prüfen', detail: 'Rechnen/Zeichnen und Bedienung, parallel' },
    { title: 'Beheben', detail: 'bestätigte Funde beheben' },
    { title: 'Vorschau', detail: 'D7: iPhone-Vorschau als eine Datei' },
  ],
}

const S = args.S
const W = `${S}/ist3`
const E = `${W}/entwurf-schritt3`
const WIP = 'claude/wip-schritt3'
const SICHERN = (was) => `
Zum Schluss SICHERN (Pflicht, auch wenn etwas offen bleibt – dann steht es im Bericht):
cd ${W} && git status --short && git add -A && git -c user.name=Claude -c user.email=noreply@anthropic.com commit -q -m "Zwischenstand Schritt 3: ${was}" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XVANFuN3zhKWCTU2Vtbxd8" && git push -q origin HEAD:${WIP}
(Bei Netzfehler bis zu 4-mal mit Pause wiederholen; nur auf ${WIP}. Vorher mit git status prüfen: keine Änderung an vorhandenen Dateien, besonders nicht an package.json/package-lock.json; keine Hilfsdateien, Bildschirmfotos oder node_modules im Arbeitsordner außerhalb von entwurf-schritt3/ – die gehören in ${S}/werkstatt3/.)`

const KONTEXT = `
Projekt: Grünriss, Gartenplaner für Privatleute in NRW (reines JavaScript, Vite, MapLibre; Konventionen und Tests in CLAUDE.md – Deutsch, ausführlich kommentiert, Einfachheit vor Cleverness, eine Akzentfarbe, Datenfarben getrennt, mobile-first, hidden-Regel). Die Nutzerin ist keine Programmiererin und testet am iPhone.
SCHRITT 3: „Planansicht als Bestandsplan im Stil der Skizze“. Der verbindliche Bauplan ist ${E}/bauplan/bauplan.md (nach einer unabhängigen Prüfung überarbeitet; was sich dadurch geändert hat, steht in ${E}/bauplan/aenderungen.md). Lies beide zuerst. Die Entwürfe, aus denen der Plan entstand, liegen in ${E}/zeichnen, ${E}/bedienung (klickbare Attrappe), ${E}/einbau – Code daraus übernehmen, wo der Bauplan es sagt, statt neu zu erfinden.
Arbeitskopie: ${W} (Zweig ${WIP}; Code-Stand 2d71b6e = veröffentlichter Stand + Grundlage von Schritt 2). Du baust Abschnitt 7.1 „Jetzt, nur neue Dateien“: KEINE vorhandene Datei ändern (nicht src/*.js, nicht tests/*, nicht package.json/-lock, nicht index.html, nicht style.css, nicht CLAUDE.md). rough.js und Caveat nur zum Entwickeln: npm install --no-save roughjs@4.6.6 @fontsource-variable/caveat@5.3.1 (in ${W}; danach git status: package*.json unverändert).
Entscheidungen bis zur Antwort der Nutzerin (Empfehlungen aus Abschnitt 8): Häuser der Nachbarn standardmäßig NICHT auf dem Blatt (der Baustein darf sie können); kein Teilen/Drucken; Durchmesser auf dem Blatt „Ø“.
Netz: Kein Netz nötig. Die Geodienste des Landes sperren diese Arbeitsumgebung – nicht ansprechen. Nur Paket-Register, falls wirklich nötig.`

const REGELN = `
Regeln (verbindlich):
- Ändern nur in ${W}: neue Dateien unter src/, tests/, werkzeuge/ (so wie der Bauplan sie nennt) und Berichte unter ${E}/. Hilfsskripte, Ausgaben, Bildschirmfotos in ${S}/werkstatt3/<deine Stufe>/. Nichts in ${S}/ist2, ${S}/ist4, ${S}/notizen, /home/user/app-gartenplanung.
- git nur zum SICHERN (genau der angegebene Befehl), nie auf einen anderen Zweig.
- Browser (Playwright mit dem vorinstallierten Chromium, nichts installieren, --trace off) und Vite-Server nur auf den Ports 5321–5329 (--port … --strictPort); danach nur deine eigenen Prozesse beenden. Bildschirmfotos für Menschen mit deviceScaleFactor 2.
- Tests im Stil der vorhandenen (pruefe(...), Schlusszeile „ERGEBNIS: x von y Prüfungen bestanden“). Sollwerte aus Abschnitt 6 des Bauplans; Prüfungen nie abschwächen, um grün zu werden. npm test (unverändert) muss grün bleiben.
- Keine privaten Daten: nur erfundene Gärten oder die öffentlichen Testdaten in tests/daten.
- Antworte auf Deutsch, schlicht, mit Belegen (Befehl + Ergebnis).`

const BERICHT = { type: 'object', properties: {
  zusammenfassung: { type: 'string' }, dateien: { type: 'array', items: { type: 'string' } }, tests: { type: 'string' },
  messungen: { type: 'string' }, offen: { type: 'array', items: { type: 'string' } }, gesichert: { type: 'string' } },
  required: ['zusammenfassung', 'dateien', 'tests', 'offen', 'gesichert'] }

phase('Bauen')
const d1 = await agent(`${KONTEXT}
Deine Aufgabe (D1 + D2 + D3 aus 7.1): src/beschriftung.js (P13), src/plandaten.js mit STANDARD, tests/plandaten.test.mjs, tests/daten/plan-beispiele.mjs (mit „riesig“ und Emoji-Namen: Flagge, Familie, Hautfarbe), tests/plan-pakete.mjs (deutsche Meldung mit dem genauen npm-Befehl, wenn rough.js oder Caveat fehlen), src/schriftmasse.js und werkzeuge/schriftmasse-erzeugen.cjs (Tabelle neu aus den Paketen erzeugt, Z6 vorbereitet). Fertig, wenn P1–P18 und P13 grün sind (node tests/plandaten.test.mjs). Rechne alle Zahlen mit messen.js und bilanz.js (keine zweite Kopie; nachUtm bis E2 als gekennzeichnete vorläufige Kopie, wie im Bauplan).
${REGELN}
${SICHERN('D1–D3 Beschriftung, Plan-Daten, Schriftmaße')}`, { label: 'bauen:D1-D3', phase: 'Bauen', schema: BERICHT })

const d4 = await agent(`${KONTEXT}
Vorher gebaut (D1–D3): ${JSON.stringify(d1 || {}).slice(0, 5000)}
Deine Aufgabe (D4 aus 7.1): src/planblatt.js – aus ${E}/zeichnen/planblatt.js übernommen und umgebaut auf die Plan-Daten aus plandaten.js und eine \`ansicht\` (nur der sichtbare Ausschnitt in Bildschirm-Pixeln), mit gemalter Kulisse, etikettenBehalten, Vereinfachung unter 3 px/m, \`kennung\` je Typ und eigenem Symbol der Überdachung; beide Stile (Skizze, Sauber); fester Zufallswert je Objekt. Dazu tests/planblatt.test.mjs: Z1–Z13 grün (Z6 mit „steht in der Tabelle oder wird als Emoji geschätzt“, Z12 Datenfarben: Farbe oder Symbol unterscheiden sich). Rechenzeit für klein/mittel/groß/riesig messen (Node und Chromium mit 4-facher Drosselung) und mit den Sollwerten vergleichen.
${REGELN}
${SICHERN('D4 Planblatt')}`, { label: 'bauen:D4', phase: 'Bauen', schema: BERICHT })

const d5 = await agent(`${KONTEXT}
Vorher gebaut: D1–D3 ${JSON.stringify((d1 && d1.zusammenfassung) || '').slice(0, 2500)} · D4 ${JSON.stringify(d4 || {}).slice(0, 4000)}
Deine Aufgabe (D5 aus 7.1): src/planansicht.js, src/planansicht.css und tests/planansicht-seite.html (lädt den Baustein mit import(); fehlen rough.js oder Caveat, zeigt sie die deutsche Meldung aus 5.5). Bedienung genau nach Abschnitt 5 des Bauplans (nach der Prüfung überarbeitet): <dialog> mit Kopf, Umschalter Skizze/Sauber, Legende, Steckbrief, Zoom mit zwei Fingern und Mausrad/+/−, Ziehen ohne leeren Rand (Kulisse 120 px, Nachzeichnen im Zug), Esc im keydown des Blatts selbst, jedes Schließen räumt den eigenen Verlaufseintrag auf, Lage „quer“ = breiter als hoch und nicht breit, am Handy höchstens eine Karte offen, Hinweis-Karte zu offenen Vorschlägen immer unter dem Kopf, touch-action und Gesten-Ereignisse gegen Seitenzoom, Speicherzugriffe mit try/catch. Fertig, wenn die Testseite im Entwicklungsserver bedienbar ist – selbst ausprobieren am iPhone SE (320 × 568), iPhone 13, quer (568 × 320 und 844 × 390) und am Rechner; Bildschirmfotos in deiner Werkstatt.
${REGELN}
${SICHERN('D5 Planansicht und Testseite')}`, { label: 'bauen:D5', phase: 'Bauen', schema: BERICHT })

const d6 = await agent(`${KONTEXT}
Vorher gebaut: D4 ${JSON.stringify((d4 && d4.zusammenfassung) || '').slice(0, 2000)} · D5 ${JSON.stringify(d5 || {}).slice(0, 4500)}
Deine Aufgabe (D6 aus 7.1): tests/planansicht.test.cjs Teil A – A1–A16 nach Abschnitt 6 des Bauplans, gegen einen eigenen Vite-Server (node tests/planansicht.test.cjs <Adresse>), ohne Netz, mit erfundenen Gärten aus tests/daten/plan-beispiele.mjs; Desktop, iPhone SE, iPhone 13, quer. A15 liefert die Bilder für die spätere Vorschau (in ${S}/werkstatt3/d6/bilder). Ein Seitenfehler oder ein unerwartetes Browser-Fenster lässt den Test scheitern (wie in den anderen Browser-Tests). Fehler, die der Test findet, im Baustein beheben (nur in den neuen Dateien), nicht in der Prüfung.
${REGELN}
${SICHERN('D6 Browser-Test Teil A')}`, { label: 'bauen:D6', phase: 'Bauen', schema: BERICHT })

phase('Prüfen')
const FUNDE = { type: 'object', properties: { funde: { type: 'array', items: { type: 'object', properties: {
  titel: { type: 'string' }, schwere: { type: 'string', enum: ['hoch', 'mittel', 'niedrig'] }, datei: { type: 'string' }, zeile: { type: 'string' },
  beschreibung: { type: 'string' }, beleg: { type: 'string' }, vorschlag: { type: 'string' } }, required: ['titel', 'schwere', 'beschreibung', 'beleg'] } },
  geprueft: { type: 'string' } }, required: ['funde', 'geprueft'] }
const NUR_LESEN = (ordner) => `Ändere NICHTS in ${W} außer in ${E}/${ordner}/ (eigene Skripte und Belege dort), kein git. Prüfserver nur auf Ports 5321–5329, danach beenden.`
const [pz, pb] = await parallel([
  () => agent(`${KONTEXT}
Prüfe die neuen Bausteine von Schritt 3 (git -C ${W} diff 2d71b6e --stat -- src tests werkzeuge) streng auf RECHEN- und ZEICHENFEHLER: Zahlen auf dem Blatt gegen Flächenbilanz und Editor (messen.js/bilanz.js), Etiketten (Überdeckung, Emoji, sehr lange Namen, „Ø“), Objekte außerhalb des Grundstücks und weit weg, über Kreuz gezeichnete Flächen, Löcher, leerer Garten, riesiger Garten (Rechenzeit, SVG-Größe), fester Zufallswert (wackelt nichts beim Neuzeichnen/Verschieben), Datenfarben, Nachbarbaum, Rest-Rasen und „noch offen“, Tests, die immer bestehen (kleine Mutantenprobe in einer Kopie in deinem Ordner). Abweichungen vom Bauplan nennen. Melde nur belegte Funde. ${NUR_LESEN('pruefung-d-rechnen')}
Hinweis: Ein erster Versuch dieser Prüfung wurde von der Nutzungsgrenze abgebrochen, bevor er ein Ergebnis abgab. Seine Proben liegen schon in ${E}/pruefung-d-rechnen/ – du darfst sie weiterverwenden, prüfe aber jede Aussage selbst nach.
${REGELN}`, { label: 'pruefen:rechnen-zeichnen', phase: 'Prüfen', schema: FUNDE }),
  () => agent(`${KONTEXT}
Prüfe die neue Planansicht (src/planansicht.js, planansicht.css, tests/planansicht-seite.html, tests/planansicht.test.cjs) streng auf BEDIENUNG: Probiere die Testseite selbst aus (iPhone SE 320 × 568, iPhone 13, quer 568 × 320 und 844 × 390, Rechner): Zoomen, Ziehen (leerer Rand?), Antippen/Steckbrief, Legende, Umschalter, Esc, Zurück (Verlaufseinträge vorher/nachher zählen), Drehen des Handys, Fokus und Tastatur, Vorlese-Programme (Rollen, Beschriftungen), deutsche und knappe Texte, nichts verdeckt die Bedienknöpfe, Hinweis zu offenen Vorschlägen. Dazu: Safari-Risiken aus Abschnitt 9 des Bauplans (was im Code dagegen steht), Speicherzugriffe abgesichert, keine fremden Anfragen. Melde nur belegte Funde (mit Bildschirmfoto oder Messung). ${NUR_LESEN('pruefung-d-bedienung')}
Hinweis: Ein erster Versuch dieser Prüfung wurde von der Nutzungsgrenze abgebrochen, bevor er ein Ergebnis abgab. Seine Skripte, Bilder und Belege liegen schon in ${E}/pruefung-d-bedienung/ – du darfst sie weiterverwenden, prüfe aber jede Aussage selbst nach.
${REGELN}`, { label: 'pruefen:bedienung', phase: 'Prüfen', schema: FUNDE }),
])
const alle = [...((pz && pz.funde) || []), ...((pb && pb.funde) || [])]
log(`${alle.length} Funde aus der Prüfung`)

phase('Beheben')
const fix = await agent(`${KONTEXT}
Zwei Prüfungen haben diese Funde gemeldet: ${JSON.stringify(alle).slice(0, 40000)}
Prüfe jeden selbst nach; behebe die echten in den neuen Dateien (je eine Prüfung, die ohne die Behebung scheitert), lehne falsche mit Begründung ab. Danach alle Tests von Schritt 3 grün (node tests/plandaten.test.mjs, node tests/planblatt.test.mjs, node tests/planansicht.test.cjs gegen einen eigenen Server) und npm test grün. Je Fund Umgang und Grund in ${E}/d-behebung.md. Gibt es keine Funde, schreibe das dort hinein.
${REGELN}
${SICHERN('Funde der Prüfung behoben')}`, { label: 'beheben', phase: 'Beheben', schema: { type: 'object', properties: {
  behoben: { type: 'array', items: { type: 'string' } }, abgelehnt: { type: 'array', items: { type: 'string' } }, tests: { type: 'string' }, gesichert: { type: 'string' } },
  required: ['behoben', 'abgelehnt', 'tests', 'gesichert'] } })

phase('Vorschau')
const d7 = await agent(`${KONTEXT}
Stand: Bausteine D1–D6 gebaut, geprüft und behoben (${JSON.stringify(fix || {}).slice(0, 3000)}).
Deine Aufgabe (D7 aus 7.1, nur die Datei – bereitgestellt wird sie danach von der Hauptsitzung als privates Artefakt): Mach aus der Testseite eine Vorschau fürs iPhone als EINE Datei: ${E}/vorschau-d7/vorschau.html. Darin die echten Bausteine (beschriftung, plandaten, schriftmasse, planblatt, planansicht samt CSS und den nötigen Teilen aus messen.js, bilanz.js, typen.js), rough.js und die Schriften Caveat und Geist eingebettet, nur erfundene Gärten (mehrere, darunter einer mit offenen Vorschlägen, einer mit Emoji-Namen, ein großer), keine fremden Server, am Ende die vollen Lizenztexte (MIT für rough.js und seine vier Bausteine, OFL 1.1 mit den Copyright-Zeilen von Caveat und Geist). Erzeuge sie mit einem Werkzeug (werkzeuge/vorschau-erzeugen.mjs oder in ${E}/vorschau-d7/), nicht von Hand.
Die Seite läuft später in einem abgeschotteten Rahmen (sandbox ohne allow-same-origin, Inhaltsrichtlinie ohne fremde Quellen): beginnt mit <!DOCTYPE html>, hat <title>Grünriss – Planansicht zum Testen</title> und direkt danach <meta name="claude:search" content="…"> (zwei bis vier schlichte Sätze, was die Seite ist und was man tut, ohne Personen oder Orte), viewport-fit=cover nur mit env(safe-area-inset-*)-Abständen, nur Anker der Form #name (keine Pfade, kein ?), kein alert/confirm/prompt, alle Speicherzugriffe in try/catch, unter 16 MiB. Oben ein knapper Kasten „So testest du“ mit der Prüfliste aus D7 (1)–(8) in einfachen Worten.
Prüfe die Datei selbst: in Chromium direkt und in einem abgeschotteten iframe (sandbox="allow-scripts", äußere Seite mit viewport-Meta), iPhone SE, iPhone 13, quer, Rechner – keine Seitenfehler, keine fremden Anfragen, Blatt erscheint, Zoomen/Ziehen/Antippen/Zurück gehen. Bildschirmfotos (deviceScaleFactor 2) in ${S}/werkstatt3/d7/.
${REGELN}
${SICHERN('D7 Vorschau fürs iPhone')}`, { label: 'vorschau:D7', phase: 'Vorschau', schema: BERICHT })

return { d1, d4, d5, d6, pruefung: { rechnen: pz, bedienung: pb }, behebung: fix, d7 }
