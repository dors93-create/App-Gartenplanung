export const meta = {
  name: 'schritt2-pruefung',
  description: 'Schritt 2 vor dem Veröffentlichen prüfen: vier unabhängige Prüfungen (Ablauf, Prüf-Karte, Daten/echte Dienste, Handy/Doku), je eine Gegenprüfung, dann Funde beheben, alle Tests im Nachbau, Sicherung',
  phases: [
    { title: 'Prüfen', detail: 'vier Blickwinkel, jeder mit eigener Gegenprüfung (Pipeline)' },
    { title: 'Beheben', detail: 'bestätigte Funde beheben, Prüfung je Fund, alle Tests, sichern' },
  ],
}

const S = args.S
const W = `${S}/ist2`
const WIP = 'claude/wip-schritt2'
const E = `${S}/werkstatt2/pruefung`

const KONTEXT = `
Projekt: Grünriss, Gartenplaner für Privatleute in NRW (reines JavaScript, Vite, MapLibre). Die Nutzerin ist keine Programmiererin und testet am iPhone.
Arbeitskopie: ${W} (Zweig arbeit-ist2-neu). Der Live-Stand ist Commit 8616852. Darauf liegt Schritt 2 „Bestand aus dem Höhenmodell“:
- Grundlage, schon früher geprüft (8616852..2d71b6e): src/hoehen.js (Höhenmodell nDOM lesen), src/erkennung.js (Bäume, Hecken, Gartenhäuser erkennen), src/vorschlaege.js (Vorschläge, Runden, alle Texte), src/gaerten.js (Speicherformat 5), src/bestand.js (Gebäude mit Umgebung).
- NEU und noch NIE unabhängig geprüft (2d71b6e..HEAD, heute nach einem Datenverlust neu gebaut): Kataster-Nachbau für die Tests (tests/kataster-nachbau.cjs), Funde in erkennung.js, B7 Nachbarbaum (typen.js, bilanz.js, bilanzkarte.js, editor.js), B8 Prüf-Karte und Prüf-Modus (src/pruefung.js, src/vorschlagkarte.js, editor.js, luftbildzeile.js – Sommerbild während der Prüfung, verlauf.js fasseZusammenSeit), B9 Anbindung („Automatisch erfassen“ / „Automatisch ergänzen“ in editor.js, Abbruch in hoehen.js und bestand.js, NDOM_WMS_URL in main.js, index.html, style.css), Doku (CLAUDE.md) und Tests.
- Was gelten soll: ${W}/CLAUDE.md, Abschnitt „Schritt 2 ist umgesetzt – Bestand aus dem Höhenmodell“ (ab etwa Zeile 401), dazu die Entscheidungen der Nutzerin in ${S}/notizen/NOTIZEN-PLANUNG.md (Abschnitt „Entscheidungen Schritt 2“). Die Texte in vorschlaege.js (LEISTE, KNOEPFE) sind verbindlich.
- Bewusst geändert gegenüber dem Live-Stand: Nach „Automatisch erfassen“ nennt die Leiste nicht mehr die Gebäudearten und rät nicht mehr zu „Rasen“; es gelten die Texte aus vorschlaege.js. Das ist kein Fund.
- Bekannt und vermerkt (kein neuer Fund): am iPhone SE quer eine abgeschnittene Begründung und die Leiste über dem Süden des Grundstücks, „Nachbarbaum“ in der Typ-Auswahl am iPhone SE abgeschnitten, im Querformat der Zaun an der Südgrenze unter der Leiste (alles für die spätere Überarbeitung der Handy-Bedienung).
Diff ansehen: git -C ${W} diff 8616852..HEAD -- <Datei> (nur lesen; Schwerpunkt 2d71b6e..HEAD).
Netz: Die Geodienste des Landes (www.wfs.nrw.de, www.wms.nrw.de) sperren diese Arbeitsumgebung seit dem 23.12. – bei der Nutzerin laufen sie. NICHT abfragen, nicht umgehen. Für den Browser gibt es Nachbauten: tests/kataster-nachbau.cjs und tests/hoehen-nachbau.cjs (sieh in den Tests nach, wie sie eingehängt werden).`

const NUR_LESEN = (port, ordner) => `
Regeln (verbindlich):
- Ändere NICHTS in ${W} (kein Edit, kein git außer lesenden Befehlen wie diff/log/show). Eigene Skripte, Kopien und Belege nur in ${E}/${ordner}/.
- Wer etwas ausprobieren will: in Node direkt die Bausteine laden (sie sind ohne Oberfläche testbar), oder eine Kopie der App in ${E}/${ordner}/app anlegen (cp -r ohne node_modules, dann ln -s ${W}/node_modules) und dort verändern. Für den Browser: eigenes kleines Playwright-Skript (vorinstalliertes Chromium, nichts installieren), Vite-Server NUR auf Port ${port} (npx vite --port ${port} --strictPort, aus ${W} oder deiner Kopie), Kataster und Höhen über die Nachbauten. Keine vollständigen Browser-Tests in ${W} starten (sie schreiben nach tests/ausgabe und stören andere). Danach nur deine eigenen Prozesse beenden.
- Gleichzeitig arbeiten andere Abläufe in ${S}/ist3 und ${S}/ist4 (Ports 5321–5329 und 5341–5349) – nicht anfassen.
- Keine privaten Daten: ${S}/eigener-garten/ und /root/.claude/uploads NICHT öffnen.
- Antworte auf Deutsch, schlicht.`

const SCHWERE = `Schwere: „hoch“ = Datenverlust, falscher Plan gespeichert, Seitenfehler oder hängende App, Funktion am iPhone nicht nutzbar, falsche Zahlen in Plan oder Bilanz; „mittel“ = falsches Verhalten in einem realistischen Ablauf, irreführender Text, Doku (CLAUDE.md) widerspricht dem Code, ein Test prüft nicht, was sein Name behauptet; „niedrig“ = seltener Randfall, Kosmetik. Fehler, die es im Live-Stand schon genauso gab und die Schritt 2 nicht verschlimmert, nur mit „vorher_schon: true“ melden.`

const FUNDE = {
  type: 'object',
  properties: {
    funde: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          titel: { type: 'string' },
          schwere: { type: 'string', enum: ['hoch', 'mittel', 'niedrig'] },
          datei: { type: 'string' },
          zeile: { type: 'integer' },
          beschreibung: { type: 'string' },
          ablauf: { type: 'string', description: 'konkrete Schritte oder Eingaben → falsches Ergebnis' },
          beleg: { type: 'string', description: 'Befehl/Skript und Ausgabe, oder genaue Code-Stelle' },
          vorschlag: { type: 'string' },
          vorher_schon: { type: 'boolean' },
        },
        required: ['titel', 'schwere', 'datei', 'beschreibung', 'ablauf', 'beleg', 'vorschlag', 'vorher_schon'],
      },
    },
    geprueft: { type: 'string', description: 'was du dir angesehen hast und was nicht' },
  },
  required: ['funde', 'geprueft'],
}

const URTEILE = {
  type: 'object',
  properties: {
    urteile: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          titel: { type: 'string', description: 'Titel des Fundes, unverändert' },
          urteil: { type: 'string', enum: ['bestaetigt', 'plausibel', 'widerlegt'] },
          schwere: { type: 'string', enum: ['hoch', 'mittel', 'niedrig'], description: 'deine Einschätzung' },
          begruendung: { type: 'string' },
          beleg: { type: 'string', description: 'Nachstellung: Befehl/Skript und Ausgabe' },
          behebung: { type: 'string', description: 'kleinste sichere Behebung und eine Prüfung, die ohne sie scheitert' },
        },
        required: ['titel', 'urteil', 'schwere', 'begruendung', 'beleg', 'behebung'],
      },
    },
  },
  required: ['urteile'],
}

const BLICKE = [
  {
    key: 'ablauf', port: 5311, vport: 5315,
    text: `Blickwinkel ABLAUF UND ZUSTAND (Schwerpunkt src/editor.js, src/hoehen.js, src/bestand.js, src/verlauf.js, src/main.js):
- „Automatisch erfassen“ (leerer Plan) und „Automatisch ergänzen“ (Plan mit Objekten): Reihenfolge Kataster → Höhenmodell → Prüfung; Fehlerfälle (Kataster/Höhen nicht erreichbar, Zeitgrenze, Grundstück über 469 m), Abbruch beim Schließen (auch laufende Anfragen), Antworten, die zu spät kommen – nach dem Schließen, nach dem Öffnen eines ANDEREN Gartens, während gezeichnet oder bearbeitet wird, während die Prüfung läuft, nach einem zweiten Tipp auf den Knopf.
- Gespeichertes: kein leerer Garten, nichts Unbestätigtes als fertiges Objekt, Vorschläge und Antworten im Speicherformat 5 richtig, bloßes Öffnen speichert nichts, Neuladen mitten in der Prüfung.
- Rückgängig/Wiederholen: Gebäude und Vorschläge je ein Schritt; was passiert mit Rückgängig während/nach der Prüfung, mit „Alle übernehmen“, „Ändern“, „Gibt es nicht“.
- Doppelklick-Schutz, Tastatur (Esc, Entf, Strg+Z) während der Prüf-Karte.`,
  },
  {
    key: 'pruefkarte', port: 5312, vport: 5316,
    text: `Blickwinkel PRÜF-KARTE, VORSCHLÄGE, NACHBARBAUM (Schwerpunkt src/pruefung.js, src/vorschlagkarte.js, src/vorschlaege.js, die Prüf-Teile von src/editor.js, src/luftbildzeile.js, src/typen.js, src/bilanz.js, src/bilanzkarte.js):
- Ablauf der Prüfung: Nummern, „Stimmt / Ändern / Gibt es nicht“, „Alle übernehmen“ nur Runde 1 (Sicherheit ab 0,6), Gartenhäuser aus dem Höhenmodell nie über „Alle übernehmen“, Runde 2, „Später“, „Automatisch ergänzen“: Was schon im Plan steckt oder beantwortet ist, kommt nicht wieder; Zählung „1 von 6“ stimmt in jedem Zustand.
- Sommerbild während der Prüfung automatisch (wenn das aktuelle Bild ohne Laub ist), danach zurück – auch bei Abbruch, Fehler des Archivs, von Hand eingeschaltetem Sommerbild.
- Nachbarbaum: eigener Typ, Darstellung, Etikett, Flächenbilanz getrennt gezählt („1 Baum · 6 beim Nachbarn“), umschaltbar Baum ↔ Nachbarbaum, Grenzbaum-Hinweis; zählt ein Nachbarbaum irgendwo als Fläche des Grundstücks oder verfälscht die Bilanz?
- „Ändern“: Griffe, Zug, Abbruch; was gilt als bestätigt.`,
  },
  {
    key: 'daten', port: 5313, vport: 5317,
    text: `Blickwinkel DATEN, RECHNEN UND ECHTE DIENSTE (Schwerpunkt src/gaerten.js, src/bilanz.js, src/typen.js, src/erkennung.js (Diff 2d71b6e..HEAD), src/hoehen.js, src/bestand.js, tests/kataster-nachbau.cjs, tests/hoehen-nachbau.cjs):
- Speicherformat 5: Lesen und Schreiben, Prüfung beschädigter Einträge, ältere Formate 2–4, Datei sichern/laden mit Vorschlägen und Nachbarbäumen; was liest eine ältere App-Fassung (Format 4) aus einem Garten mit Format 5?
- Erkennung (Funde 1 und 2 der Nachprüfung, heute behoben): Ist die Behebung richtig, verschlechtert sie echte Daten (tests/daten/hoehen)?
- ECHTE DIENSTE – das Wichtigste, weil hier nur Nachbauten laufen: Stimmen Anfrage und Antwort der Nachbauten mit dem überein, was die echten Dienste tun? Belege dafür: Kommentare mit Messungen in src/hoehen.js und src/bestand.js/src/grundstueck.js, gespeicherte echte Antworten in tests/daten/hoehen/ (PNG, JSON, XML), der Live-Code, der beim Nutzer funktioniert. Suche Stellen, an denen die App mit dem echten Dienst anders reagieren würde als im Nachbau (Felder, Namensräume, Fehlermeldungen als XML mit Status 200, CORS, Zeitgrenzen, Größe der Anfrage, Abbruch, Rand 15 m, COUNT-Grenzen bei dichter Bebauung, Stand der Daten). Frage die echten Dienste NICHT ab.`,
  },
  {
    key: 'handy-doku', port: 5314, vport: 5318,
    text: `Blickwinkel HANDY, OBERFLÄCHE, TEXTE UND DOKU (Schwerpunkt src/style.css, index.html, src/vorschlagkarte.js, die Leisten-Texte in src/vorschlaege.js, ${W}/CLAUDE.md):
- Am iPhone SE (375×667) und iPhone 13 (390×844), hochkant (und quer nur für Neues): Lässt sich die Prüfung vollständig bedienen – Knöpfe groß genug, nichts verdeckt den gezeigten Vorschlag, Prüf-Karte und Leiste überlappen nicht, kein Text ragt hinaus, Grundstück nicht verdeckt? Stelle es mit einem eigenen Playwright-Skript und den Nachbauten nach (Bildschirmfotos in ${E}/handy-doku/, deviceScaleFactor 1 genügt) – Muster für das Einhängen der Nachbauten: tests/vorschlaege.test.cjs.
- Vorlese-Programme: Rollen, aria-Angaben, Fokus der Prüf-Karte.
- Konventionen aus CLAUDE.md: eine Akzentfarbe (Datenfarben gesondert), hidden-Regel, Deutsch, ausführliche Kommentare.
- CLAUDE.md (Arbeitskopie): Stimmt JEDE Aussage im neuen Abschnitt „Schritt 2 ist umgesetzt – Bestand aus dem Höhenmodell“ und in den geänderten Teilen (Meine Gärten, Projektstruktur, Tests) mit Code und Tests überein? Ist sie für eine Nicht-Programmiererin verständlich? Widersprüche zu älteren Abschnitten?`,
  },
]

phase('Prüfen')
const ergebnisse = await pipeline(
  BLICKE,
  (b) => agent(`${KONTEXT}
Du prüfst Schritt 2 vor dem Veröffentlichen, unabhängig von anderen Prüfern.
${b.text}
Suche echte Fehler mit konkretem Ablauf (Schritte → falsches Ergebnis), keine Geschmacksfragen. Belege jeden Fund (Code-Stelle, besser: kleine Nachstellung). Höchstens 12 Funde, die wichtigsten zuerst. ${SCHWERE}
${NUR_LESEN(b.port, b.key)}`, { label: `pruefen:${b.key}`, phase: 'Prüfen', schema: FUNDE }),
  (r, b) => (r && r.funde && r.funde.length)
    ? agent(`${KONTEXT}
Gegenprüfung. Ein Prüfer (Blickwinkel „${b.key}“) meldet diese Funde zu Schritt 2:
${JSON.stringify(r.funde, null, 1)}
Versuche JEDEN Fund zu widerlegen: Stimmt die Code-Stelle? Tritt der Ablauf wirklich ein (nachstellen – in Node oder mit eigenem Playwright-Skript und den Nachbauten)? Ist er schon anderswo abgefangen? Ist er bewusst so gewollt (CLAUDE.md, NOTIZEN-PLANUNG.md, Kommentare)? Urteil je Fund: „bestaetigt“ (nachgestellt oder zweifelsfrei im Code), „plausibel“ (wahrscheinlich, aber nicht nachgestellt), „widerlegt“. Schätze die Schwere selbst ein. ${SCHWERE} Für jeden nicht widerlegten Fund: die kleinste sichere Behebung und eine Prüfung, die ohne sie scheitert.
${NUR_LESEN(b.vport, b.key + '-gegen')}`, { label: `gegen:${b.key}`, phase: 'Prüfen', schema: URTEILE })
        .then((v) => ({ blick: b.key, funde: r.funde, geprueft: r.geprueft, urteile: v ? v.urteile : null }))
    : { blick: b.key, funde: (r && r.funde) || [], geprueft: r ? r.geprueft : 'Prüfer ohne Ergebnis', urteile: [] },
)

// Zusammenführen: jeder Fund mit seinem Urteil (fehlt ein Urteil, gilt der Fund als ungeprüft).
const alle = []
for (const e of ergebnisse.filter(Boolean)) {
  for (const f of e.funde) {
    const u = (e.urteile || []).find((x) => x.titel === f.titel)
    alle.push({ blick: e.blick, ...f, urteil: u ? u.urteil : 'ungeprueft', schwere_gegen: u ? u.schwere : null, begruendung_gegen: u ? u.begruendung : null, beleg_gegen: u ? u.beleg : null, behebung: u ? u.behebung : null })
  }
}
const zuBeheben = alle.filter((f) => f.urteil !== 'widerlegt')
log(`Funde: ${alle.length}, davon widerlegt ${alle.length - zuBeheben.length}, zu bearbeiten ${zuBeheben.length}`)

phase('Beheben')
let behoben = null
if (zuBeheben.length) {
  behoben = await agent(`${KONTEXT}
Du behebst die Funde einer Prüfung von Schritt 2 in ${W}. Werkstatt: ${E}/beheben/.
Funde mit Urteil der Gegenprüfung (bestaetigt / plausibel / ungeprueft):
${JSON.stringify(zuBeheben, null, 1)}
Vorgehen:
1. Jeden Fund selbst kurz nachvollziehen. Beheben: alle „bestaetigt“ mit Schwere hoch oder mittel (Einschätzung der Gegenprüfung zählt); „niedrig“, wenn die Behebung klein und sicher ist; „plausibel“/„ungeprueft“ nur, wenn du ihn nachstellen kannst – sonst unter „offen“ mit Begründung. Was du nicht behebst, steht mit Grund unter „offen“.
2. Je behobenem Fehler eine Prüfung (Einheitstest in tests/*.test.mjs oder im passenden Browser-Test), die ohne die Behebung scheitert – Gegenprobe: Behebung kurz zurücknehmen, Test muss rot werden, dann wiederherstellen (Datei danach Byte für Byte wie vorher).
3. Ändert sich Verhalten, das CLAUDE.md beschreibt, passe CLAUDE.md an (verständlich für Nicht-Programmierer:innen).
4. Zum Schluss alles prüfen: cd ${W} && npm test (grün). Browser-Tests der Gartenplanung im Nachbau: KATASTER=nachbau TEST_PORT=530x node tests/browser.cjs <test> – ablauf, feinheiten, gaerten, rasen-bilanz, vorschlaege, zeichnen. Du darfst sie gleichzeitig auf verschiedenen Ports 5301–5309 laufen lassen (zeichnen dauert rund 16 Minuten). Hast du etwas in public/ geändert, auch inselspiel, zuzweit, zuzweit-verbindung, grundriss3d. Ein roter Test: Ursache finden und beheben, Prüfungen nie abschwächen. Ein Test, der nur unter Last wackelt, zweimal einzeln wiederholen und das melden.
Regeln (verbindlich):
- Ändern nur in ${W}. Hilfsskripte, Ausgaben, Bildschirmfotos in ${E}/beheben/ (Bildschirmfotos aus tests/ausgabe danach dorthin verschieben). Nichts in /home/user/app-gartenplanung, ${S}/ist3, ${S}/ist4, ${S}/notizen ändern.
- Browser und Vite nur auf den Ports 5301–5309; danach nur deine eigenen Prozesse beenden. Playwright mit dem vorinstallierten Chromium, nichts installieren, --trace off. Immer KATASTER=nachbau.
- Konventionen aus CLAUDE.md (Deutsch, ausführlich kommentiert, Einfachheit vor Cleverness, hidden-Regel, eine Akzentfarbe). Keine privaten Daten; ${S}/eigener-garten/ und /root/.claude/uploads NICHT öffnen.
- git nur für das SICHERN am Ende, genau so:
cd ${W} && git add -A && git -c user.name=Claude -c user.email=noreply@anthropic.com commit -q -m "Zwischenstand Schritt 2: Funde der Prüfung behoben" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XVANFuN3zhKWCTU2Vtbxd8" && git push -q origin HEAD:${WIP}
(Bei Netzfehler bis zu 4-mal mit Pause wiederholen. Nur auf ${WIP} pushen. Vorher git status: keine Hilfsdateien oder Bildschirmfotos im Arbeitsordner.) Sichere auch, wenn etwas offen bleibt – dann steht es in der Antwort. Ist ein Test am Ende rot, trotzdem sichern, mit „(Test rot)“ in der Commit-Nachricht.
- Antworte auf Deutsch, schlicht, mit Belegen (Befehl + Ergebnis).`, {
    label: 'beheben', phase: 'Beheben',
    schema: {
      type: 'object',
      properties: {
        zusammenfassung: { type: 'string' },
        behoben: { type: 'array', items: { type: 'object', properties: { titel: { type: 'string' }, was: { type: 'string' }, pruefung: { type: 'string' }, gegenprobe: { type: 'string' } }, required: ['titel', 'was', 'pruefung', 'gegenprobe'] } },
        offen: { type: 'array', items: { type: 'object', properties: { titel: { type: 'string' }, grund: { type: 'string' } }, required: ['titel', 'grund'] } },
        tests: { type: 'string' },
        claude_md: { type: 'string' },
        gesichert: { type: 'string' },
      },
      required: ['zusammenfassung', 'behoben', 'offen', 'tests', 'claude_md', 'gesichert'],
    },
  })
}

return { funde: alle, behoben, geprueft: ergebnisse.filter(Boolean).map((e) => ({ blick: e.blick, geprueft: e.geprueft })) }
