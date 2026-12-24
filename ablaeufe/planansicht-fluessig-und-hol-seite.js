export const meta = {
  name: 'planansicht-fluessig-und-hol-seite',
  description: 'Planansicht am iPhone flüssig machen (Zoomen, Ziehen, Antippen) und neue Vorschau erzeugen; Hol-Seite: Garten auch aus Datei, Hinweis zum Öffnen – je gebaut, unabhängig geprüft, behoben, auf eigenem Zweig gesichert',
  phases: [
    { title: 'Bauen', detail: 'Planansicht flüssig (ist3) und Hol-Seite (hol) parallel' },
    { title: 'Prüfen', detail: 'je eine unabhängige, kritische Prüfung' },
    { title: 'Beheben', detail: 'nur wenn die Prüfung etwas findet' },
  ],
}

const S = args.S
const P3 = `${S}/ist3`
const H = `${S}/hol`

const RAHMEN = `
## Rahmen (bitte genau einhalten)
- Projekt „Grünriss“ (Gartenplaner für NRW, reines JavaScript). Die Nutzerin ist keine Programmiererin und testet am iPhone (iOS 18.7, Safari, Pixeldichte 3, 4 Kerne – so steht es im Bericht ihres Geräts). Code und Kommentare auf Deutsch, ausführlich kommentiert, Einfachheit vor Cleverness.
- Datenschutz: ${S}/eigener-garten/ und /root/.claude/uploads/ NIE öffnen. Nur erfundene Gärten in Tests und Beispielen.
- www.wfs.nrw.de und www.wms.nrw.de sind aus dieser Umgebung gesperrt: nie versuchen, sie zu erreichen, keine Umwege. In Tests antworten Nachbauten.
- Git: committen mit \`git -c user.name=Claude -c user.email=noreply@anthropic.com commit\`; jede Nachricht endet (nach einer Leerzeile) mit
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01XVANFuN3zhKWCTU2Vtbxd8
  Pushen NUR mit dem Befehl, der in deiner Aufgabe steht. Nie den Live-Zweig claude/grunriss-initial-setup-Fawpx, keinen Pull Request. Keine Bildschirmfotos/Hilfsskripte committen.
- Gleichzeitig läuft in ${S}/ist3e ein anderer Arbeitsgang (Einbau von Schritt 3, Ports 5321–5329): dort und in ${S}/ist2, ${S}/ist4 und im Hauptordner /home/user/app-gartenplanung nichts ändern. Beende nur Prozesse, die du selbst gestartet hast. Starte höchstens einen Browser-Lauf zugleich (die anderen Tests messen Zeiten).
- Antworte auf Deutsch, klar und knapp.`

const BAU = {
  type: 'object',
  properties: {
    zusammenfassung: { type: 'string' },
    messungen: { type: 'string', description: 'vorher/nachher, mit Zahlen und wie gemessen' },
    dateien: { type: 'array', items: { type: 'string' } },
    tests: { type: 'string' },
    offen: { type: 'array', items: { type: 'string' } },
    gesichert: { type: 'string' },
  },
  required: ['zusammenfassung', 'tests', 'offen', 'gesichert'],
}
const PRUEF = {
  type: 'object',
  properties: {
    funde: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          titel: { type: 'string' },
          schwere: { type: 'string', enum: ['hoch', 'mittel', 'niedrig'] },
          beschreibung: { type: 'string' },
          beleg: { type: 'string' },
          vorschlag: { type: 'string' },
        },
        required: ['titel', 'schwere', 'beschreibung', 'beleg', 'vorschlag'],
      },
    },
    bestaetigt: { type: 'string', description: 'was am Bau stimmt (mit eigenen Messungen/Belegen)' },
    geprueft: { type: 'string' },
  },
  required: ['funde', 'bestaetigt', 'geprueft'],
}

phase('Bauen')

const AUFGABEN = [
  {
    key: 'planansicht',
    prompt: `${RAHMEN}

## Aufgabe: Die Planansicht am iPhone flüssig machen
Arbeitskopie: ${P3} (Zweig claude/wip-schritt3, Stand cf2a3b9; die Bausteine von Schritt 3: src/planansicht.js, src/planansicht.css, src/planblatt.js, src/plandaten.js mit STANDARD, Tests tests/plandaten.test.mjs, tests/planblatt.test.mjs, tests/planansicht.test.cjs Teil A; Bauplan ${P3}/entwurf-schritt3/bauplan/bauplan.md, Abschnitte 4.5, 4.6, 4.8, 6.3, 7.1 Zeile D7). Ports: 5341 und 5342.

Rückmeldung der Nutzerin zur Vorschau (D7, als Artefakt in der Claude-App am iPhone geöffnet): „insbesondere beim Zoomen und Bewegen extrem verruckelt. Beim Antippen hat er auch einen leichten Verzug, das fällt aber nicht so stark auf.“

Vermutete Ursachen (prüfen, nicht einfach glauben):
- Die Skizze legt SVG-Filter über das ganze Blatt: Papier (feTurbulence, 3 bzw. 2 Oktaven) und Stift (zwei feTurbulence + feDisplacementMap auf der ganzen Gruppe pb-farbe), dazu mix-blend-mode: multiply (planblatt.js um Z. 1355–1376 und 1984–1985). Safari/WebKit rechnet SVG-Filter auf der CPU; bei einem Zoom per JavaScript (CSS-Transform mit wechselndem Maßstab) zeichnet WebKit die Ebene bei jedem neuen Maßstab neu – samt Filtern, bei Pixeldichte 3 sehr teuer.
- Beim Ziehen wird im Zug neu gezeichnet (nachzeichnenImZug, STANDARD.nachzeichnenImZugMs 120, kulissePx 120): jede Zeichnung ersetzt das ganze SVG (innerHTML) – mit den Filtern erneut teuer; am iPhone vermutlich 100 ms und mehr je Zeichnung.
- Antippen: prüfe, was zwischen Tipp und Steckbrief geschieht (wartet etwas auf einen möglichen zweiten Tipp? Wird neu gezeichnet, etwa für die Markierung? Fehlt touch-action, so dass der Browser 300 ms wartet? Layout-Lesen?).

Ziel: Zoomen mit zwei Fingern und Ziehen folgen dem Finger flüssig, der Steckbrief kommt ohne spürbaren Verzug – am iPhone mit Safari bzw. in der Ansicht der Claude-App. Der Bauplan nennt als Rückfall STANDARD.koernung „leicht“ (nur Papier) bzw. „aus“ und ein größeres nachzeichnenImZugMs. Geh so weit wie nötig, aber nicht weiter:
1. Keine SVG-Filter und kein mix-blend-mode im bewegten bzw. interaktiven Plan (Skizze wie Sauber). Den Papiercharakter bitte billig erhalten: z. B. eine kleine, einmal erzeugte Raster-Kachel (Rauschen) als CSS-Hintergrund des Blatts statt feTurbulence. Der Handzeichnungs-Charakter kommt weiter von rough.js. Die Skizze soll erkennbar eine Buntstift-Skizze bleiben (Bildschirmfotos vorher/nachher in deine Werkstatt, gleiche Garten/Ausschnitte).
2. Ziehen: im Zug nur dann neu zeichnen, wenn die Kulisse wirklich aufgebraucht zu werden droht; Kulisse so groß, dass ein üblicher Zug ohne Nachzeichnen auskommt, solange das billig bleibt. A4b („kein Streifen ohne Plan“) bleibt grün.
3. Zoomen: während der Geste nur der CSS-Transform; prüfe, dass pro Bild nichts anderes Arbeit macht (Layout lesen, Etiketten/Steckbrief/Hinweis versetzen, getBBox …).
4. Antippen: den Verzug finden und, wenn möglich, beseitigen.
Messen (vorher/nachher, Zahlen in den Bericht): Chromium headless mit deviceScaleFactor 3 (iPhone 13), CPU gedrosselt (CDP Emulation.setCPUThrottlingRate 4) und möglichst mit Software-Darstellung (Start-Argumente --disable-gpu, --disable-gpu-compositing), damit Filterkosten ähnlich zu Buche schlagen wie bei WebKit. Je Variante: Bildabstände während eines Zwei-Finger-Zooms und eines Ein-Finger-Zugs (längste Pause, Median, Anteil > 50 ms), Zeit vom Tipp bis zum sichtbaren Steckbrief, Dauer einer Zeichnung. Varianten mindestens: heute, koernung „aus“, deine Lösung. WebKit selbst gibt es hier nicht – schreib dazu, was die Messung zeigt und was nur das iPhone zeigen kann.
STANDARD und seine Kommentare anpassen; alle betroffenen Prüfungen nachziehen (Bauplan-Sollwerte, die sich durch die Rückmeldung der Nutzerin ändern, im Bericht nennen). Grün halten: \`node tests/plandaten.test.mjs\`, \`node tests/planblatt.test.mjs\`, Teil A: \`node tests/planansicht.test.cjs http://127.0.0.1:5341/\` gegen einen eigenen Vite-Server (wie in ${P3}/entwurf-schritt3/d-behebung.md bzw. ${S}/werkstatt3/d7/vite-d7.config.mjs beschrieben), \`npm test\`.
Danach die Vorschau neu erzeugen: \`node entwurf-schritt3/vorschau-d7/vorschau-erzeugen.mjs --bilder ${S}/werkstatt3/d7/a15\` (die A15-Bilder zeigen „Sauber“ – erzeuge sie mit Teil T11b neu, falls sich „Sauber“ sichtbar ändert) und mit ${S}/werkstatt3/d7/pruefe-vorschau.cjs prüfen (Ports anpassen: 5342). Kurzer Bericht nach ${P3}/entwurf-schritt3/d7-ruckeln.md.
Sichern: Commit „Schritt 3: Planansicht flüssig (Rückmeldung D7)“ in ${P3}, pushen mit \`git push -q origin HEAD:claude/wip-schritt3\`. Nenne im Bericht die geänderten Dateien genau – sie müssen später in den Einbau übernommen werden.`,
  },
  {
    key: 'hol',
    prompt: `${RAHMEN}

## Aufgabe: Hol-Seite für Luftbilder – eigenen Garten zuverlässig dazunehmen
Arbeitskopie: ${H} (Zweig arbeit-hol-seite, Stand 967ae44; die Seite public/luftbild-holen.html ist dort ERZEUGT – Quellen ${S}/werkstatt-hol/quelle/seite.js und vorlage.html, Erzeuger \`node ${S}/werkstatt-hol/erzeugen.mjs\`, lokaler Test \`node ${S}/werkstatt-hol/test-lokal.cjs\` (Port 5361), Auspacken/Prüfen \`python3 -I ${S}/werkstatt-hol/auspacken.py\`). Die Seite ist live; die Nutzerin hat damit am iPhone die öffentlichen Orte erfolgreich geholt (alle 23 Anfragen mit Status 200, CORS ja).

Rückmeldung: „Auf ‚Auch meinen Garten holen‘ konnte ich nicht klicken. Die Checkbox hat nicht reagiert.“ Ursache sehr wahrscheinlich: Die Seite fand in diesem Browserfenster keinen Garten (leseGaerten → leer → Häkchen gesperrt). Die Anleitung hatte gesagt, die Seite „direkt in Safari“ zu öffnen; die Nutzerin öffnet den Gartenplaner aber vermutlich über die Links im Claude-Chat (eigene Ansicht der App mit eigenem Speicher). Dann liegen ihre Gärten dort, nicht in Safari.

Zu tun:
1. Text bei leerem Speicher (vorlage.html, id garten-leer) und alle anderen Stellen, die „direkt in Safari öffnen“ sagen: Die Seite muss auf DEMSELBEN Weg geöffnet werden wie der Gartenplaner – öffnet die Nutzerin den Gartenplaner über den Link im Claude-Chat, dann auch diese Seite über den Link im Chat (ohne zu Safari zu wechseln); benutzt sie ihn in Safari, dann diese Seite in Safari. Kurz und gut lesbar (nicht nur kleiner grauer Text), Du-Form wie die übrige Seite.
2. Neuer Weg, der überall geht: „Garten aus Datei wählen“ (input type=file). Die Datei ist die von „Als Datei sichern“ in „Meine Gärten“ (Form wie im Speicher, siehe /home/user/app-gartenplanung/src/gaerten.js: alsDateiText, ausDateiText, Versionen 2–5 – nur LESEN, dort nichts ändern). Prüfen wie leseGaerten (format "gruenriss-garten", flurstuecke mit ring25832), dann in die Auswahl aufnehmen, Häkchen freigeben und setzen. Ein Satz, wie man zu der Datei kommt („Im Gartenplaner unter ‚Meine Gärten‘ bei deinem Garten ‚Als Datei sichern‘ tippen, dann hier die Datei wählen.“). Unlesbare oder fremde Datei: klare Meldung. Die Seite speichert nichts. Der Name dient nur der Auswahl auf dem Bildschirm; in die Garten-PDF kommen wie bisher weder Name, Lagebezeichnung, Gemarkung, Flurstückskennzeichen, Kennungen noch Objektnamen – auch nicht aus der Datei (die Datei kann mehr Felder haben als der Speicher – prüfe genau, was die Seite daraus übernimmt).
3. test-lokal.cjs erweitern: leerer Speicher + Datei gewählt (erzeuge die Datei mit alsDateiText aus /home/user/app-gartenplanung/src/gaerten.js für einen erfundenen Garten „Beispielweg 5“ aus der Kataster-Welt der Nachbauten, mit Objektnamen) → Häkchen frei, Garten-PDF entsteht, anonym (rohe PDF, Textdatei, alle Anhänge durchsucht); kaputte Datei → Meldung, nichts geholt; Text bei leerem Speicher. Alle bisherigen Prüfungen bleiben grün.
4. \`node ${S}/werkstatt-hol/erzeugen.mjs\`, dann test-lokal komplett grün; Bildschirmfotos (iPhone-Größen, deviceScaleFactor 2) in ${S}/werkstatt-hol/bauen/bilder-datei/.
Sichern: in ${H} Commit „Hol-Seite: eigenen Garten auch aus Datei, Hinweis zum Öffnen“, pushen mit \`git push -q origin HEAD:claude/wip-hol-seite\`. NICHT veröffentlichen – das macht die Hauptsitzung. Gib in „offen“ eine kurze Anleitung für die Nutzerin (Du-Form, beide Wege).`,
  },
]

const PRUEFUNG = {
  planansicht: `Prüfe kritisch den Bau „Planansicht flüssig“ in ${P3} (Zweig claude/wip-schritt3, letzter Commit; Vergleich mit cf2a3b9). Miss selbst nach (eigener Vite-Server Port 5343, CPU gedrosselt 4×, deviceScaleFactor 3, Software-Darstellung): Stimmen die Zahlen des Berichts? Ist der Gewinn groß genug, dass Zoomen und Ziehen am iPhone voraussichtlich flüssig sind, oder bleibt eine teure Stelle (pro Bild Arbeit, große SVGs, Layout-Lesen, Bilder, die neu gezeichnet werden)? Kommt der Steckbrief ohne Verzug? Sieht die Skizze noch nach Buntstift aus (Bildschirmfotos vorher/nachher, gleiche Ausschnitte; Sauber unverändert)? Bleiben alle Prüfungen grün (plandaten, planblatt, Teil A inkl. A4/A4b/A12, npm test), und wurden Sollwerte nur dort geändert, wo die Rückmeldung es verlangt? Ist die neue Vorschau sauber (keine fremden Anfragen, keine Speicherzugriffe, Größe)? Lassen sich die Änderungen später sauber in den Einbau übernehmen (Liste der Dateien vollständig)? Für Versuche eine eigene Kopie: \`git -C ${P3} worktree add --detach ${S}/werkstatt3/pruef-fluessig/app HEAD\` mit node_modules als Verweis auf ${P3}/node_modules; am Ende entfernen. Nichts committen.`,
  hol: `Prüfe kritisch den Bau „Hol-Seite: eigener Garten auch aus Datei“ in ${H} (Zweig arbeit-hol-seite, letzter Commit; Vergleich mit 967ae44). Schwerpunkte: (1) Datenschutz – erzeuge mit dem echten Code der App (/home/user/app-gartenplanung/src/gaerten.js, alsDateiText) eine Datei für einen erfundenen Garten mit Name, Lagebezeichnung, Gemarkung, Kennzeichen, Objektnamen und allen optionalen Feldern (Format 5 mit vorschlaege, herkunft, hoehe), wähle sie auf der Seite und durchsuche die entstehende Garten-PDF (roh), die Textdatei und alle Anhänge nach jedem dieser Werte; (2) Bedienung am iPhone (390×844, 375×667, 320×568, Safari-Fenster mit Leisten): Ist der neue Weg verständlich, das Häkchen danach sicher an, der Text bei leerem Speicher klar? (3) Fehlerfälle: falsche Datei, leere Datei, Datei ohne Umriss, zwei Mal wählen, Wahl nach „Bilder holen“; (4) test-lokal.cjs komplett grün (Port 5362), auspacken.py liest die Garten-PDF. Für Versuche nur Kopien; im Arbeitsordner nichts ändern, nichts committen.`,
}

const ergebnisse = await pipeline(
  AUFGABEN,
  (a) => agent(a.prompt, { label: `bauen:${a.key}`, phase: 'Bauen', schema: BAU }),
  (bau, a) => bau ? agent(`${RAHMEN}

## Aufgabe: unabhängige, kritische Prüfung
Bericht des Baus:
${JSON.stringify(bau).slice(0, 12000)}

${PRUEFUNG[a.key]}

Melde nur echte Fehler mit Beleg (Befehl und Ausgabe), keine Geschmacksfragen; Schwere hoch/mittel/niedrig.`, { label: `pruefen:${a.key}`, phase: 'Prüfen', schema: PRUEF }).then((p) => ({ bau, pruefung: p })) : null,
  (r, a) => {
    if (!r || !r.pruefung) return r
    const zuTun = (r.pruefung.funde || []).filter((f) => f.schwere !== 'niedrig' || /Datenschutz|Name|Adresse|Kennzeichen/i.test(f.titel + f.beschreibung))
    const kleine = (r.pruefung.funde || []).filter((f) => !zuTun.includes(f))
    if (!zuTun.length && !kleine.length) return { ...r, behebung: null }
    const ziel = a.key === 'planansicht' ? `${P3}, pushen mit \`git push -q origin HEAD:claude/wip-schritt3\` (Ports 5344/5345)` : `${H}, pushen mit \`git push -q origin HEAD:claude/wip-hol-seite\` (Port 5363; Seite mit erzeugen.mjs neu erzeugen, test-lokal komplett grün)`
    return agent(`${RAHMEN}

## Aufgabe: Funde der Prüfung beheben
Bau: ${JSON.stringify(r.bau).slice(0, 6000)}
Funde: ${JSON.stringify(r.pruefung.funde).slice(0, 20000)}

Behebe alle Funde der Schwere hoch und mittel sowie jeden Fund zum Datenschutz; kleine, sichere niedrige auch. Jede Behebung mit einer Prüfung, die ohne sie rot wird (Gegenprobe nennen). Danach alle Tests dieses Baus grün (siehe Bericht). Arbeitsordner und Sicherung: ${ziel}. Commit-Nachricht „… : Funde der Prüfung behoben“. Was du nicht behebst, mit Grund unter „offen“.`, { label: `beheben:${a.key}`, phase: 'Beheben', schema: BAU }).then((b) => ({ ...r, behebung: b }))
  },
)

return { planansicht: ergebnisse[0], hol: ergebnisse[1] }
