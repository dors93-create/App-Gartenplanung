export const meta = {
  name: 'schritt3-einbau',
  description: 'Planansicht (Fahrplan-Schritt 3) in die App einbauen (E0–E9 aus dem Bauplan), zweifach prüfen, Funde beheben, alle Tests im Nachbau, auf eigenem Zweig sichern',
  phases: [
    { title: 'Einbau', detail: 'E0–E3, E4–E7, E8–E9 nacheinander, Sicherung nach jeder Stufe' },
    { title: 'Prüfung', detail: 'zwei unabhängige Blicke, je eine Gegenprüfung' },
    { title: 'Beheben', detail: 'bestätigte Funde beheben, alle Tests, Sicherung' },
  ],
}

const S = args.S
const W = `${S}/ist3e`
const Q = `${S}/ist3`

const KONTEXT = `
## Rahmen (gilt für dich – bitte genau einhalten)
- Projekt „Grünriss“ (Gartenplaner für NRW, reines JavaScript, Vite, MapLibre). Die Nutzerin ist keine Programmiererin. Code und Kommentare auf Deutsch, ausführlich kommentiert, Einfachheit vor Cleverness (CLAUDE.md gilt).
- Arbeitskopie für den Einbau: ${W} (Zweig arbeit-schritt3-einbau, abgezweigt vom Live-Stand 7ba524f = Fahrplan-Schritt 2 live + vorübergehende Hol-Seite public/luftbild-holen.html). node_modules ist dort installiert (npm ci).
- Die neuen Dateien von Schritt 3 liegen fertig und geprüft in ${Q} (Zweig claude/wip-schritt3, Stand cf2a3b9). Bauplan: ${Q}/entwurf-schritt3/bauplan/bauplan.md – maßgeblich sind 4.7 (Einbau), 4.8 (STANDARD), 5.1–5.5 (Abläufe, Texte wörtlich), 6.3 Teil B, 6.4, 6.5, 7.2 (E0–E9) und 7.3. Dazu ${Q}/entwurf-schritt3/bauplan/aenderungen.md und ${Q}/entwurf-schritt3/d-behebung.md (Abweichungen nach der Prüfung der Bausteine). Den Ordner entwurf-schritt3/ NIE in den Einbau übernehmen.
- Entscheidungen der Nutzerin: F1 keine Häuser der Nachbarn aufs Blatt; F2 Teilen/Drucken erst später als eigener Schritt; F3 ja – überall „Ø“, auch im Editor (statt „⌀“); F4 (Testseite für die Zurück-Wischgeste) ist noch offen und betrifft den Einbau nicht. Offen gelassene Punkte aus D1 gelten so, wie gebaut (Steckbrief des Rest-Rasens ohne Zeile „Herkunft“; bei mehreren Linien in Reichweite gilt die nächste; unbekannte Typen hinten in der Legende). Die Karte „Gemessen auf diesem Gerät“ gehört nur zur Vorschau, nicht in die App.
- Zählung in CLAUDE.md: Seit Dezember gibt es einen „Fahrplan“ in fünf Schritten; Fahrplan-Schritt 1 und 2 sind umgesetzt. Dies hier ist „Fahrplan-Schritt 3 – Planansicht“. (Im Bauplan heißt er „Schritt 3“, die Grundlagen der App heißen weiter Schritt 1, 2, 3a.)
- Fahrplan-Schritt 2 ist live: Vorschläge aus dem Höhenmodell, Prüf-Karte (src/vorschlagkarte.js, src/pruefung.js), Ruhe-Knöpfe „Automatisch ergänzen“ und „Vorschläge prüfen (n)“, Typ nachbarbaum in src/typen.js, Speicherformat 5 mit vorschlaege. Der Bauplan nennt diese Stellen als „Schritt 2“ – jetzt gibt es sie wirklich; richte den Einbau an ihnen aus (z. B. „Plan ansehen“ nie während der Prüf-Karte, alle Ruhe-Knöpfe in platzFuerLeiste).
- Schritt 4 (${S}/ist4) wird NICHT gleichzeitig eingebaut – dort nichts anfassen.
- Tests: \`npm test\` (ohne Browser). Browser: \`KATASTER=nachbau TEST_PORT=<dein Port> node tests/browser.cjs <name>\` (ohne Name: alle). www.wfs.nrw.de und www.wms.nrw.de sind aus dieser Umgebung gesperrt: nie versuchen, sie zu erreichen, keine Spiegel, keine Umwege. Kataster, Höhenmodell und Luftbild kommen in den Tests aus den Nachbauten.
- Datenschutz: ${S}/eigener-garten/ und /root/.claude/uploads/ NIE öffnen. Nur erfundene Gärten in Tests und Beispielen, keine echten Adressen.
- Git: committen mit \`git -c user.name=Claude -c user.email=noreply@anthropic.com commit\`; jede Commit-Nachricht endet mit diesen zwei Zeilen (davor eine Leerzeile):
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01XVANFuN3zhKWCTU2Vtbxd8
  Sichern NUR mit genau diesem Befehl (in ${W}): \`git push -q origin HEAD:claude/wip-schritt3-einbau\` (GitHub meldet „This repository moved“ – das ist nur eine Weiterleitung). Nie einen anderen Zweig pushen, NIE den Live-Zweig claude/grunriss-initial-setup-Fawpx, keinen Pull Request. Keine Bildschirmfotos, Hilfsskripte oder tests/ausgabe committen; Hilfsdateien gehören nach ${S}/werkstatt3e/.
- Beende nur Prozesse, die du selbst gestartet hast; gib deine Ports am Ende frei.
- Antworte auf Deutsch, klar und knapp.`

const BAU_SCHEMA = {
  type: 'object',
  properties: {
    zusammenfassung: { type: 'string' },
    dateien: { type: 'array', items: { type: 'string' } },
    tests: { type: 'string', description: 'Befehle und Ergebnisse, wörtlich die ERGEBNIS-Zeilen' },
    offen: { type: 'array', items: { type: 'string' } },
    gesichert: { type: 'string', description: 'Commit(s) und Beleg des Push (git ls-remote)' },
  },
  required: ['zusammenfassung', 'tests', 'offen', 'gesichert'],
}

const FUNDE_SCHEMA = {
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
          zeile: { type: 'number' },
          beschreibung: { type: 'string' },
          ablauf: { type: 'string', description: 'Schritte, mit denen es jemand nachstellen kann' },
          beleg: { type: 'string', description: 'Befehl/Skript und seine Ausgabe' },
          vorschlag: { type: 'string' },
          vorher_schon: { type: 'boolean', description: 'gab es den Fehler schon im Live-Stand 7ba524f?' },
        },
        required: ['titel', 'schwere', 'beschreibung', 'beleg', 'vorschlag'],
      },
    },
    geprueft: { type: 'string', description: 'was angesehen und nachgestellt wurde, was nicht' },
  },
  required: ['funde', 'geprueft'],
}

const URTEILE_SCHEMA = {
  type: 'object',
  properties: {
    urteile: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          titel: { type: 'string' },
          urteil: { type: 'string', enum: ['bestaetigt', 'plausibel', 'widerlegt'] },
          schwere: { type: 'string', enum: ['hoch', 'mittel', 'niedrig'] },
          begruendung: { type: 'string' },
          beleg: { type: 'string' },
          behebung: { type: 'string', description: 'Vorschlag für eine kleine, sichere Behebung samt Prüfung' },
        },
        required: ['titel', 'urteil', 'schwere', 'begruendung'],
      },
    },
  },
  required: ['urteile'],
}

const BEHEBUNG_SCHEMA = {
  type: 'object',
  properties: {
    zusammenfassung: { type: 'string' },
    behoben: {
      type: 'array',
      items: {
        type: 'object',
        properties: { titel: { type: 'string' }, was: { type: 'string' }, pruefung: { type: 'string' }, gegenprobe: { type: 'string' } },
        required: ['titel', 'was'],
      },
    },
    offen: {
      type: 'array',
      items: { type: 'object', properties: { titel: { type: 'string' }, grund: { type: 'string' } }, required: ['titel', 'grund'] },
    },
    tests: { type: 'string' },
    claude_md: { type: 'string' },
    gesichert: { type: 'string' },
  },
  required: ['zusammenfassung', 'behoben', 'offen', 'tests', 'gesichert'],
}

// ---------------------------------------------------------------- Einbau
phase('Einbau')

const e0 = await agent(`${KONTEXT}

## Deine Aufgabe: E0 bis E3 aus Abschnitt 7.2 des Bauplans
Port für Versuche: 5321.

E0 – Übernimm aus ${Q} (Stand cf2a3b9, \`git -C ${Q} show cf2a3b9:<pfad>\`) genau die neuen Dateien aus D1–D6 nach ${W}, Byte für Byte gleich (prüfe mit Prüfsummen):
src/beschriftung.js, src/plandaten.js, src/schriftmasse.js, src/planblatt.js, src/planansicht.js, src/planansicht.css, werkzeuge/schriftmasse-erzeugen.cjs, tests/plandaten.test.mjs, tests/planblatt.test.mjs, tests/planansicht.test.cjs, tests/planansicht-seite.html, tests/plan-pakete.mjs, tests/daten/plan-beispiele.mjs. (Prüfe mit \`git -C ${Q} diff --stat 7ba524f... cf2a3b9\` bzw. dem Stand dort, ob noch eine neue Datei aus D1–D6 dazugehört; NIE entwurf-schritt3/.)

E1 – package.json + package-lock.json: \`npm install --save-exact roughjs@4.6.6 @fontsource-variable/caveat@5.3.1\` (aus dem npm-Register; prüfe danach die genauen Fassungen in beiden Dateien und dass sonst nichts im Lock wechselt). Die Zeile "test" von Hand zusammenführen: alles, was Schritt 2 dort hat, bleibt; dazu tests/plandaten.test.mjs und tests/planblatt.test.mjs. Dann werkzeuge/lizenzen-erzeugen.mjs und damit public/lizenzen.txt (B10, Fund 9 im Bauplan): die vollen Lizenztexte aller Pakete, die im gebauten Bündel stecken, je mit Copyright-Zeile – maplibre-gl (BSD-3, mit seiner LICENSE.txt samt den Hinweisen der eingebauten Bausteine), proj4, mgrs, wkt-parser, polygon-clipping, splaytree (MIT), robust-predicates (Unlicense), Geist (OFL 1.1), neu rough.js mit hachure-fill, path-data-parser, points-on-curve, points-on-path (MIT) und Caveat (OFL 1.1), dazu three.js (MIT, public/vendor). Wichtig (gefunden bei der Vorschau D7): polygon-clipping kommt als UMD-Datei ins Bündel und bringt splaytree und robust-predicates selbst mit; darin steckt auch ein tslib-Helfer (__generator) mit Apache-2.0-Vermerk – also gehört auch der volle Apache-2.0-Text dazu. Wie die Vorschau das gelöst hat, steht in ${Q}/entwurf-schritt3/vorschau-d7/vorschau-erzeugen.mjs (legalComments, Abhängigkeiten je Paket); den Apache-Text gibt es dort als lizenz-apache-2.0.txt. Das Werkzeug soll nach einem \`npm run build\` prüfen können, ob public/lizenzen.txt noch stimmt (Modus --pruefen, wie schriftmasse-erzeugen.cjs). Wo die App auf die Lizenzen verweist, steht im Bauplan (Planansicht/Steckbrief bzw. 5.5).

E2 – src/messen.js: \`export function nachUtm\`; die Kopie in src/plandaten.js entfernen und von messen.js importieren; in tests/vorschlaege.test.mjs die Prüfung „… dazugekommen, sonst nichts: messen.js bietet dieselben Funktionen …“ um "nachUtm" ergänzen (nach dem Text suchen).

E3 – src/typen.js kennt nachbarbaum (aus Schritt 2): STANDARD.ersatzTypen in plandaten.js streichen bzw. so umstellen, wie der Bauplan sagt; P9 prüft Name und Rang aus typen.js. Zählt die Flächenbilanz von Schritt 2 Nachbarbäume über ein eigenes Feld (siehe bilanz.js), soll plandaten.js dieses nehmen (den Rückfall aus D2 dann entfernen, wenn er nicht mehr gebraucht wird).

Prüfen: \`npm test\` (mit den zwei neuen Testdateien) grün, \`node tests/plandaten.test.mjs\`, \`node tests/planblatt.test.mjs\`, \`node werkzeuge/schriftmasse-erzeugen.cjs --pruefen\`, \`npm run build\` ohne Fehler (Ausgabe in ein Verzeichnis unter ${S}/werkstatt3e/, nicht dist/ committen), \`node werkzeuge/lizenzen-erzeugen.mjs --pruefen\` nach dem Bau.

Sichern: ein Commit je Stufe ist schön, mindestens einer für E0–E1 und einer für E2–E3 („Schritt 3 einbauen: E0–E1 …“ usw.), danach pushen (Befehl oben).`, { label: 'einbau:E0-E3', phase: 'Einbau', schema: BAU_SCHEMA })

const e4 = await agent(`${KONTEXT}

## Deine Aufgabe: E4 bis E7 aus Abschnitt 7.2 des Bauplans
Ports für Browser-Tests: 5322 und 5323 (nacheinander oder parallel, aber nicht mehr als zwei Läufe zugleich – unter Last wackeln Zeit-Prüfungen).

Die Stufen E0–E3 sind schon eingebaut und gesichert (Bericht der Stufe davor):
${JSON.stringify(e0 || {}).slice(0, 6000)}

E4 – index.html: leerer \`<dialog id="plan" class="planblatt" hidden aria-label="Planansicht"></dialog>\` (mit Kommentar) nach der Rückfrage; in .toolbar__actions direkt hinter #ed-close \`<button id="ed-plan" class="btn btn--ghost" type="button" hidden>Plan ansehen</button>\`.

E5 – src/editor.js nach 4.7: btnPlan; in aktualisiere() sichtbar nur in Ruhe (modus "neutral") mit mindestens einem Objekt, nie während der Prüf-Karte von Schritt 2 (auch nicht bei „Ändern“), nie zugleich mit „Automatisch erfassen“, und nur, wenn optionen.beimPlanAnsehen da ist. In platzFuerLeiste(): btnPlan und alle Ruhe-Knöpfe von Schritt 2 in die Liste alle; dazu ein Ruhe-Zustand in zustaende (W21), damit eine umbrechende Ruhe-Leiste beim Einpassen zählt. Klick: nameUebernehmen(), dann \`const meldung = await optionen.beimPlanAnsehen({ ...garten, objekte })\` und eine Meldung (Texte 5.5) in die Leiste, wenn der Editor noch offen ist. Solange das Blatt offen ist, ist der Editor gesperrt (B5): Strg+Z/Y, Entf, Rücktaste ändern nichts, Esc schließt nur das Blatt. Offene Vorschläge von Schritt 2 zeigt das Blatt nur als Hinweis (so baut es plandaten.js schon).

E6 – src/main.js nach 4.7: Option beimPlanAnsehen an initEditor; in zeigeGaertenListe die Aktion „Plan ansehen“ (Klasse garten__aktion--plan) an zweiter Stelle nach „Weiter planen“; \`const PLAN_LADEN = () => import("./planansicht.js")\` und \`async function zeigePlanFuer(garten, quelle)\` (dauert das Laden über 300 ms: „Plan wird geladen …“ – in der Liste als Hinweis unter der Suchleiste, im Editor in seiner Leiste; Meldungen wörtlich aus 5.5, z. B. Baustein nicht ladbar → „… bitte die Seite neu laden.“, alter Garten ohne Umriss). beimWeiterPlanen (leerer Garten): aus der Liste oeffneGarten(id), aus dem Editor nur Schließen. beimPruefen: Schritt 2 ist live – gibt es im Editor einen Weg, die Prüf-Karte zu öffnen („Vorschläge prüfen“), verbinde den Knopf „Prüfen“ des Blatts damit (aus der Liste: Garten öffnen und Prüfung beginnen; aus dem Editor: Blatt schließen und Prüfung beginnen); sonst wie im Bauplan. src/style.css: \`.garten__aktionen { flex-wrap: wrap; }\` (W14).

Miss die Leistenhöhe nach 6.4 MIT den echten Knöpfen von Schritt 2 (iPhone SE, iPhone 13, SE quer, Desktop; Ruhe-Leiste mit und ohne „Plan ansehen“, auch mit „Automatisch ergänzen“ und „Vorschläge prüfen (n)“). Wird sie mit dem Knopf höher, heißt er in der Leiste nur „Plan“ und es wird neu gemessen; reicht auch das nicht, gilt die gemessene Höhe (der Ruhe-Zustand in zustaende sorgt fürs Einpassen) und es kommt in den Bericht.

Prüfen nach E4–E6: \`npm test\`; Browser zeichnen, gaerten, rasen-bilanz und vorschlaege jeweils 100 %; Liste und Editor-Knopf öffnen das Blatt (kurz selbst im Browser nachsehen, Port 5322). Sichern: ein Commit „Schritt 3 einbauen: E4–E6 …“, pushen.

E7 – eigener Commit, einzeln zurücknehmbar: src/editor.js benutzt src/beschriftung.js (ETIKETT_NAME_MAX, ganzeZeichen, kurzName, fMeter, fQm – reine Umstellung, gleiches Verhalten). F3 ist „ja“: Der Editor schreibt den Durchmesser jetzt mit „Ø“ statt „⌀“ – überall, wo die App ihn zeigt (Etiketten, Pille, Steckbrief, Bilanz, Leisten-/Prüf-Texte von Schritt 2 in src/vorschlaege.js und src/vorschlagkarte.js, falls dort „⌀“ steht). Suche alle Stellen mit \`grep -rn "⌀" src tests index.html\`. Die Prüfungen in zeichnen, rasen-bilanz, vorschlaege (Browser und Node) usw., die „⌀“ erwarten, im selben Commit anpassen. CLAUDE.md passt die nächste Stufe an. Prüfen: npm test, zeichnen, rasen-bilanz, vorschlaege und P13 in plandaten.test.mjs (erkennt, dass der Editor beschriftung.js importiert) 100 %. Commit „Schritt 3 einbauen: E7 Editor nutzt beschriftung.js, Durchmesser mit Ø“, pushen.`, { label: 'einbau:E4-E7', phase: 'Einbau', schema: BAU_SCHEMA })

const e8 = await agent(`${KONTEXT}

## Deine Aufgabe: E8 und E9 aus Abschnitt 7.2 des Bauplans und die Abnahme 6.5
Ports: 5321 bis 5323 (die Stufen davor sind fertig). Den ganzen Browser-Lauf bitte allein laufen lassen (kein zweiter Browser-Test gleichzeitig).

Berichte der Stufen davor:
E0–E3: ${JSON.stringify(e0 || {}).slice(0, 4000)}
E4–E7: ${JSON.stringify(e4 || {}).slice(0, 6000)}

E8 – Tests: tests/planansicht.test.cjs Teil B (B1–B10 aus 6.3) – in der echten App, mit den Nachbauten wie die anderen Browser-Tests (sieh dir an, wie tests/browser.cjs und z. B. tests/zeichnen.test.cjs erfundene Gärten in den Speicher legen und den Nachbau einhängen). B4 auch mit vollem Speicher; B6 Baustein nicht ladbar (Anfrage auf das Plan-Bündel abbrechen); B8: beim ersten Öffnen nur eigene Dateien, nichts von googleapis oder jsdelivr; B9 Zurück-Geste aus dem Editor (history.back()): Blatt zu, Editor unverändert, kein gruenrissPlan-Eintrag bleibt; B10 public/lizenzen.txt gleich der Ausgabe von werkzeuge/lizenzen-erzeugen.mjs. Dazu B2 auch mit der Prüf-Karte von Schritt 2 (Knopf nicht sichtbar, solange sie offen ist). tests/browser.cjs: 'planansicht' in die Liste TESTS (nach 'zeichnen'); Teil A läuft dabei mit (prüfe, wie der Test aufgerufen wird). Neue Prüfungen in zeichnen (Ruhe-Leiste mit „Plan ansehen“ zählt beim Einpassen, Leistenhöhe nach 6.4) und gaerten (jede Aktion der Liste einzeilig, Teil 8). Ein Fehler, der beim Bauen gefunden wurde, bekommt eine Prüfung.

E9 – CLAUDE.md: neuer Abschnitt „Fahrplan-Schritt 3 ist umgesetzt – Planansicht“ (hinter Fahrplan-Schritt 2; in der Art der übrigen Abschnitte: was die Nutzerin sieht und tun kann, Skizze/Sauber, Legende, Steckbriefe, Zoom, Schließen, offene Vorschläge als Hinweis, keine Häuser der Nachbarn, Teilen/Drucken kommt später, Grenzen); die Erklärung der Zählung oben anpassen (Fahrplan-Schritt 1 bis 3 umgesetzt); unter „Geplant“ Fahrplan-Schritt 3 herausnehmen; Projektstruktur (alle neuen Dateien samt werkzeuge/ und public/lizenzen.txt); Technik (rough.js, Caveat, Lizenzen); Tests (planansicht in der Liste der Browser-Tests mit Teil A/B in einem Satz; npm test nennt plandaten/planblatt); überall „⌀“ → „Ø“, wo CLAUDE.md den Durchmesser zeigt. Kurz und verständlich, in der Sprache der übrigen Datei.

Abnahme 6.5 – alles in ${W}:
- \`npm test\` grün; \`npm run build\` ohne Fehler (Ausgabe nach ${S}/werkstatt3e/bau-abnahme); Größen: Startpaket höchstens +2 KB gzip gegenüber dem Live-Stand 7ba524f (vergleiche mit einem Bau von 7ba524f), nachgeladenes Plan-Paket höchstens 45 KB gzip ohne Schrift – Zahlen in den Bericht.
- \`node werkzeuge/lizenzen-erzeugen.mjs --pruefen\` nach dem letzten Bau: public/lizenzen.txt unverändert.
- \`KATASTER=nachbau TEST_PORT=5321 node tests/browser.cjs\` – ALLE Browser-Tests (ablauf, feinheiten, gaerten, rasen-bilanz, zeichnen, planansicht, vorschlaege, inselspiel, zuzweit, zuzweit-verbindung, grundriss3d) grün; die ERGEBNIS-Zeilen wörtlich in den Bericht, ebenso jede Zeile „HINWEIS (offen)“. Wackelt eine Zeit-Prüfung, diesen Test allein wiederholen und beide Läufe nennen.
Sichern: Commit „Schritt 3 einbauen: E8 Tests Teil B, E9 Doku“, pushen.`, { label: 'einbau:E8-E9', phase: 'Einbau', schema: BAU_SCHEMA })

// ---------------------------------------------------------------- Prüfung
phase('Prüfung')

const BAU_BERICHT = JSON.stringify({ e0, e4, e8 }).slice(0, 12000)

const BLICKE = [
  {
    key: 'logik',
    port: 5324,
    gport: 5326,
    text: `Blick „Einbau und Logik“: Stimmt der Einbau mit dem Bauplan (4.7, 5.1–5.5, 7.2) und mit dem, was Schritt 2 jetzt wirklich hat? Insbesondere: Sichtbarkeit von „Plan ansehen“ in jedem Zustand des Editors (Ruhe, Zeichnen, Bearbeiten, leerer Garten, Prüf-Karte, „Ändern“, Suche läuft, Rest-Rasen), Sperre des Editors bei offenem Blatt (Tasten, Klicks auf die Karte, Rückgängig), Name wird vor dem Öffnen übernommen (auch wenn Speichern scheitert), main.js: Laden, Hinweis nach 300 ms, Meldungen, Fehlerwege (Baustein nicht ladbar, alter Garten ohne Umriss, Garten gelöscht), wiederholtes Öffnen/Schließen (Verlauf/history, Speicher, Ereignis-Abhörer, die nicht abgemeldet werden), „Prüfen“ und „Weiter planen“ vom Blatt aus, Zusammenspiel mit dem Sommerbild und der Prüfung von Schritt 2. Lizenzen: steckt alles, was im gebauten Bündel ist, mit vollem Text in public/lizenzen.txt (vergleiche mit den Vermerken im Bau), stimmt --pruefen? Größen des Bündels. Die npm-test-Zeile (nichts von Schritt 2 verloren?). Testqualität: fangen die neuen Prüfungen (Teil B, zeichnen, gaerten) echte Fehler? (Probe mit eingebauten Fehlern in deiner Kopie.) Stimmt CLAUDE.md mit dem Verhalten?`,
  },
  {
    key: 'handy',
    port: 5325,
    gport: 5327,
    text: `Blick „Handy und Bedienung“ (Chromium mit iPhone-Kennung: iPhone SE 375×667 und 320×568, iPhone 13 hoch und quer, 568×320, Desktop): „Meine Gärten“ – „Plan ansehen“ an zweiter Stelle, jede Aktion einzeilig, „Löschen“ am Handy in einer zweiten Reihe, nichts abgeschnitten; im Editor der Knopf hinter „Schließen“, Leistenhöhe (6.4), das Grundstück bleibt beim Einpassen frei (auch mit den Ruhe-Knöpfen von Schritt 2), Etiketten/Griffe am Südrand frei; das Blatt aus der Liste und aus dem Editor öffnen; schließen mit „‹ Zurück“, Esc und history.back() (danach Editor bzw. Liste unverändert, kein übrig gebliebener Verlaufseintrag, Seite nicht vergrößert, Fokus sinnvoll); Drehen bei offenem Blatt; offenes Blatt und Prüf-Karte bzw. offene Vorschläge (Hinweis-Karte, Knopf „Prüfen“); dunkles System; Vorlese-Programme (Namen, Ansagen, Fokus); Texte genau wie 5.5 und in der Du-Form der App; „Ø“ überall gleich (Editor, Bilanz, Prüf-Karte, Blatt). Bildschirmfotos mit deviceScaleFactor 2 in deine Werkstatt.`,
  },
]

const ergebnisse = await pipeline(
  BLICKE,
  (b) => agent(`${KONTEXT}

## Deine Aufgabe: unabhängige Prüfung des Einbaus von Schritt 3 vor dem Veröffentlichen
Der Einbau ist fertig und gesichert (Zweig claude/wip-schritt3-einbau, Arbeitskopie ${W}). Bericht der Einbau-Stufen:
${BAU_BERICHT}

${b.text}

Arbeite in ${W} NUR LESEND. Für Versuche eine eigene Kopie: \`git -C ${W} worktree add --detach ${S}/werkstatt3e/pruefung-${b.key}/app HEAD\` und \`ln -s ${W}/node_modules ${S}/werkstatt3e/pruefung-${b.key}/app/node_modules\`; Vite oder Tests dort auf Port ${b.port} (TEST_PORT=${b.port}). Am Ende die Kopie mit \`git -C ${W} worktree remove --force ${S}/werkstatt3e/pruefung-${b.key}/app\` wieder entfernen und deine Server beenden. Skripte, Ausgaben und Fotos in ${S}/werkstatt3e/pruefung-${b.key}/.

Melde nur echte Fehler mit Beleg (nachgestellt: Befehl und Ausgabe), keine Geschmacksfragen. Je Fund die Schwere: hoch (Datenverlust, App unbenutzbar), mittel (Funktion falsch oder irreführend, häufiger Weg), niedrig (selten, kosmetisch, Doku). Sag auch, ob es den Fehler schon im Live-Stand 7ba524f gab. Nichts committen.`, { label: `pruefen:${b.key}`, phase: 'Prüfung', schema: FUNDE_SCHEMA }),
  (r, b) => (r && r.funde && r.funde.length)
    ? agent(`${KONTEXT}

## Deine Aufgabe: Gegenprüfung (adversarial)
Ein Prüfer hat beim Einbau von Schritt 3 (Arbeitskopie ${W}, Zweig claude/wip-schritt3-einbau) diese Funde gemeldet (Blick „${b.key}“):
${JSON.stringify(r.funde).slice(0, 30000)}

Versuche jeden Fund zu WIDERLEGEN: Stimmt die Code-Stelle? Lässt er sich nachstellen? Ist er wirklich ein Fehler (Bauplan, Entscheidungen oben, CLAUDE.md) und so schwer wie gemeldet? Gib je Fund ein Urteil: bestaetigt (selbst nachgestellt), plausibel (Code-Stelle stimmt, aber nicht nachgestellt), widerlegt (mit Grund). Schlage für bestätigte/plausible eine kleine, sichere Behebung samt Prüfung vor. Ein fehlendes Urteil gilt als nicht geprüft – gib also jedem Fund eines.
Arbeite in ${W} NUR LESEND; für Versuche eine eigene Kopie (\`git -C ${W} worktree add --detach ${S}/werkstatt3e/gegen-${b.key}/app HEAD\`, node_modules als Verweis auf ${W}/node_modules, Port ${b.gport}); am Ende Kopie entfernen und Server beenden. Nichts committen.`, { label: `gegen:${b.key}`, phase: 'Prüfung', schema: URTEILE_SCHEMA })
        .then((u) => ({ blick: b.key, funde: r.funde, urteile: (u && u.urteile) || [], geprueft: r.geprueft }))
    : { blick: b.key, funde: (r && r.funde) || [], urteile: [], geprueft: r ? r.geprueft : 'Prüfer ohne Ergebnis' },
)

const alle = []
for (const e of ergebnisse.filter(Boolean)) {
  for (const f of e.funde) {
    const u = e.urteile.find((x) => x.titel === f.titel) || null
    alle.push({ blick: e.blick, ...f, urteil: u ? u.urteil : 'nicht-geprueft', schwere_gegen: u ? u.schwere : null, begruendung_gegen: u ? u.begruendung : null, beleg_gegen: u ? u.beleg : null, behebung_vorschlag: u ? u.behebung : null })
  }
}
const zuBearbeiten = alle.filter((f) => f.urteil !== 'widerlegt')
log(`Funde: ${alle.length}, davon widerlegt ${alle.length - zuBearbeiten.length}, zu bearbeiten ${zuBearbeiten.length}`)

// ---------------------------------------------------------------- Beheben
phase('Beheben')

const behebung = await agent(`${KONTEXT}

## Deine Aufgabe: Funde der Prüfung beheben, alle Tests, sichern
Arbeitskopie ${W} (Zweig arbeit-schritt3-einbau → claude/wip-schritt3-einbau). Ports: 5328 und 5329, für den ganzen Browser-Lauf auch 5321.

Funde mit Urteil der Gegenprüfung (widerlegte sind schon heraus; „nicht-geprueft“ heißt: selbst nachsehen):
${JSON.stringify(zuBearbeiten).slice(0, 60000)}

Behebe alle bestätigten und plausiblen Funde der Schwere hoch und mittel, dazu die niedrigen mit kleiner, sicherer Behebung. Zusammengehörige Funde einmal beheben. Jede Code-Behebung bekommt eine Prüfung, die ohne die Behebung rot wird (Gegenprobe: Behebung kurz zurücknehmen, Test rot, wiederherstellen – Ergebnis in den Bericht). Was du nicht behebst, kommt mit Grund unter „offen“. Ändert eine Behebung das Verhalten, das CLAUDE.md beschreibt, passe CLAUDE.md an. Wäre eine Behebung eine neue Entscheidung für die Nutzerin (nicht im Bauplan, nicht klein), behebe sie nicht, sondern nenne sie unter „offen“ mit einer Empfehlung.

Danach ALLE Tests: \`npm test\`; \`npm run build\` ohne Fehler (Ausgabe nach ${S}/werkstatt3e/bau-final) und \`node werkzeuge/lizenzen-erzeugen.mjs --pruefen\`; \`KATASTER=nachbau TEST_PORT=5321 node tests/browser.cjs\` (alle, allein laufen lassen). ERGEBNIS-Zeilen und jede Zeile „HINWEIS (offen)“ wörtlich in den Bericht. Wackelt eine Zeit-Prüfung, den Test allein wiederholen und beide Läufe nennen.

Sichern: Commit „Schritt 3 einbauen: Funde der Prüfung behoben“, pushen (Befehl oben), Beleg mit \`git ls-remote origin claude/wip-schritt3-einbau\`. \`git status\` danach sauber.`, { label: 'beheben', phase: 'Beheben', schema: BEHEBUNG_SCHEMA })

return { einbau: { e0, e4, e8 }, funde: alle, behebung }
