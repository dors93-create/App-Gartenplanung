export const meta = {
  name: 'schritt3-planansicht-entwurf-neu',
  description: 'Schritt 3 vorbereiten (neu nach Datenverlust): Planansicht im Skizzen-Stil – Zeichen-Baustein, Bedienung mit klickbarer Vorschau, Einbau-Analyse, Bauplan, Prüfung, Nachbesserung; Sicherung nach jeder Stufe',
  phases: [
    { title: 'Entwürfe', detail: 'Zeichnen, Bedienung, Einbau – parallel' },
    { title: 'Bauplan', detail: 'zu einem Plan zusammenführen' },
    { title: 'Prüfung', detail: 'unabhängig prüfen' },
    { title: 'Nachbessern', detail: 'Funde einarbeiten' },
  ],
}

const S = args.S
const W = `${S}/ist3`
const E = `${W}/entwurf-schritt3`
const WIP = 'claude/wip-schritt3'
const PUSH = (was) => `cd ${W} && git add -A && git -c user.name=Claude -c user.email=noreply@anthropic.com commit -q -m "Zwischenstand Schritt 3: ${was}" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XVANFuN3zhKWCTU2Vtbxd8" && git push -q origin HEAD:${WIP}   (bei Netzfehler bis zu 4-mal mit Pause wiederholen; nur auf ${WIP})`

const KONTEXT = `
Projekt: Grünriss, Gartenplaner für Privatleute in NRW (reines JavaScript, Vite, MapLibre; Konventionen in CLAUDE.md). Die Nutzerin ist keine Programmiererin und testet am iPhone.
Stand: Schritt 1 ist live; Schritt 2 (Bäume, Hecken, Gartenhäuser aus dem Höhenmodell als Vorschläge; Speicherformat 5; neuer Typ „nachbarbaum“ – heller, gestrichelt, getrennt gezählt) wird gerade neu gebaut und ist noch nicht veröffentlicht. Schritt 4 (Rasen und Wege aus dem Infrarot-Luftbild, Zauberstab) entsteht parallel.
DEINE AUFGABE BETRIFFT SCHRITT 3: „Planansicht als Bestandsplan im Stil der Skizze“. Mit der Nutzerin abgestimmt (siehe auch ${S}/NOTIZEN-PLANUNG.md, Abschnitt „Schritt 3“):
- „Plan ansehen“ für jeden gespeicherten Garten: Skizze/Sauber umschaltbar, Legende, Maßstab, Nordpfeil, einfache Etiketten, am Handy zoombar, Steckbrief beim Antippen eines Objekts. Nur zum Ansehen – kein neues Speicherformat (Format 5 bleibt).
- Der Zeichen-Code der Testseite wird ein Baustein der App und liest dieselben gespeicherten Objekte wie der Editor (keine zweite Kopie). Im Editor öffnet ein Knopf „Plan ansehen“ das Blatt; eingezeichnet wird weiter auf dem Luftbild.
- Buntstift-Technik und Handschrift werden mit der App ausgeliefert, ohne fremde Server.
- Inhalt des Bestandsplans: Grundstück (amtlich), Gebäude nach Art (Haus, Garage, Carport, Überdachung, Gartenhaus, Gewächshaus), Stellplatz, Terrasse, Weg, Pool, Beet, Rasen (auch Rest-Rasen), eigene Bäume und Nachbarbäume, Hecke und Zaun, Namen, der noch offene Rest; evtl. Nachbarhäuser zur Orientierung.
Vorhandenes: Der Prototyp der Planansicht liegt als Artefakt „Gartenplan Prototyp“ vor (Slug e8ceac82-c353-45e0-99d3-6e445403fff9). Hol ihn mit dem Werkzeug mcp__claude-artifacts__read_artifact (vorher per ToolSearch „select:mcp__claude-artifacts__read_artifact“ laden) und speichere das HTML in deinem Ordner (prototyp.html). Er nutzt rough.js, eine SVG-Bleistift-Textur und eine OFL-Handschrift, alles lokal. Die Handskizze der Nutzerin und frühere Recherchen sind bei einem Neustart verloren gegangen – der Prototyp ist die Stil-Vorlage.
Code: ${W} (Stand 2d71b6e: veröffentlichter Stand + Grundlage von Schritt 2 – typen.js, gaerten.js, bilanz.js, messen.js, editor.js, main.js). Den Typ „nachbarbaum“ gibt es dort noch nicht; plane ihn mit (Kreis, heller, gestrichelt).`

const REGELN = `
Regeln (verbindlich):
- Schreibe nur in deinen Ordner unter ${E}/ (unten genannt). Keine Änderungen an src/, tests/ oder anderen Dateien in ${W}; nichts in ${S}/ist2, ${S}/ist4, /home/user/app-gartenplanung.
- git nur, wo ausdrücklich zum Sichern verlangt (genau der angegebene Befehl).
- Keine privaten Daten; Beispielgärten erfunden oder aus den öffentlichen Testdaten (${W}/tests/daten).
- Browser erlaubt für lokale Seiten (Playwright mit dem vorinstallierten Chromium, nichts installieren). Bildschirmfotos für Menschen mit deviceScaleFactor 2. Dev-Server nur auf den Ports 5321–5329; danach nur eigene Prozesse beenden.
- Kein Netz außer Paket-Registern, falls wirklich nötig.
- Konventionen aus CLAUDE.md (Deutsch, ausführlich kommentiert, Einfachheit vor Cleverness, eine Akzentfarbe #16a34a, Datenfarben getrennt, mobile-first, hidden-Regel).
- Antworte auf Deutsch, schlicht. Zahlen mit eigenen Messungen belegen (Skript + Ergebnis im Ordner).`

const ENTWURF = {
  type: 'object',
  properties: {
    zusammenfassung: { type: 'string' },
    dateien: { type: 'array', items: { type: 'string' } },
    messungen: { type: 'string' },
    offene_fragen: { type: 'array', items: { type: 'string' } },
    risiken: { type: 'array', items: { type: 'string' } },
  },
  required: ['zusammenfassung', 'dateien', 'offene_fragen', 'risiken'],
}

phase('Entwürfe')
const [zeichnen, bedienung, einbau] = await parallel([
  () => agent(`${KONTEXT}
Deine Aufgabe (Entwurf „Zeichnen“, Ordner ${E}/zeichnen/): Mach aus dem Zeichen-Code des Prototyps einen Entwurf für den App-Baustein planblatt.js (im Ordner, nicht in src/).
- Reines Rechnen ohne DOM (in Node testbar): Garten (Format 5, Objekte wie in gaerten.js/typen.js) + Optionen → SVG als Text. Ein dünner Teil zum Einhängen ins DOM getrennt.
- Beide Stile (Skizze, Sauber). Alle heutigen Typen und „nachbarbaum“, Rest-Rasen, Linien (Hecke, Zaun) mit ihrer Breite. Der noch offene Rest sichtbar (z. B. schraffiert; Rechnen dafür in bilanz.js).
- Ruhiges Bild: fester Zufallswert je Objekt, damit die Skizze beim erneuten Zeichnen nicht wackelt.
- Etiketten (Name · Fläche bzw. ⌀ bzw. Länge, gemessen wie messen.js in UTM-Metern), Legende nur mit vorkommenden Typen, Maßstabsleiste mit runden Längen, Nordpfeil, Kopf mit Gartenname, Fläche und Datum.
- Bibliotheken und Schrift: Lizenz und Größe; wie mitliefern (npm-Abhängigkeit oder vendor-Datei); nur beim Öffnen laden (dynamischer Import).
- Rechenzeit messen: kleiner, mittlerer, großer Garten (bis etwa 95 × 95 m, bis 300 Objekte), am Rechner und mit 4- und 6-facher CPU-Drosselung in Chromium.
- Entwurf der Einheitstests planblatt.test.mjs im Stil der vorhandenen Tests (pruefe(...), Schlusszeile „ERGEBNIS: x von y Prüfungen bestanden“), lauffähig im Ordner.
- Je Stil ein Bildschirmfoto eines erfundenen Beispielgartens (Haus, Garage, Terrasse, Weg, Rasen, Beet, 2 Bäume, 1 Nachbarbaum, Hecke, Zaun, offener Rest).
${REGELN}`, { label: 'entwurf:zeichnen', phase: 'Entwürfe', schema: ENTWURF }),
  () => agent(`${KONTEXT}
Deine Aufgabe (Entwurf „Bedienung“, Ordner ${E}/bedienung/): Entwirf die Bedienung der Planansicht fürs Handy zuerst und baue eine klickbare Vorschau attrappe.html (eine Datei, ohne fremde Server, mit einem erfundenen Beispielgarten, im Stil des Prototyps).
- Wege hinein: Knopf „Plan ansehen“ im Editor (wo genau, ohne Leiste und Flächenbilanz zu überladen?) und evtl. aus „Meine Gärten“. Weg zurück.
- Das Blatt: zoomen und verschieben mit zwei Fingern, Umschalter Skizze/Sauber, Legende ein/aus, Antippen eines Objekts → Steckbrief (Typ, Name, Maß, Herkunft wie „aus dem Kataster“ / „aus dem Höhenmodell“), Querformat, kleinstes Handy (320 px), Desktop.
- Sonderfälle: leerer Garten, nur Gebäude, sehr großes oder sehr schmales Grundstück, offene Vorschläge aus Schritt 2 (gehören unbestätigte Vorschläge in den Bestandsplan? Empfehlung mit Grund), noch offener Rest.
- Texte auf Deutsch, so knapp wie die App sonst. Teilen/Drucken nur als Frage mit Empfehlung (Beschriftung und PDF sind ein späterer Schritt).
- Bildschirmfotos der Zustände (iPhone SE, iPhone 13, Desktop) und ein Übersichtsbild uebersicht.png in wenigen Bildern; prüfe die Vorschau selbst im Handy-Format (keine Fehler, keine fremden Anfragen).
${REGELN}`, { label: 'entwurf:bedienung', phase: 'Entwürfe', schema: ENTWURF }),
  () => agent(`${KONTEXT}
Deine Aufgabe (Entwurf „Einbau“, Ordner ${E}/einbau/): Untersuche, wie die Planansicht in die App kommt (editor.js, main.js, index.html, style.css, gaerten.js, typen.js, bilanz.js, messen.js in ${W}).
- Wo der Knopf hinpasst, wie das Blatt über der Karte liegt (eigene Ebene, hidden), wie es an die Daten kommt (Plan im Editor samt eben getipptem Namen; Garten aus dem Speicher aus „Meine Gärten“), was mit offenen Vorschlägen von Schritt 2 ist.
- Konflikte mit dem Einbau von Schritt 2 (wird gerade gebaut: Prüf-Karte vorschlagkarte.js, Änderungen in editor.js/main.js/bilanzkarte.js/typen.js) und von Schritt 4 (später, ändert editor.js/main.js): schlage eine Reihenfolge vor, bei der möglichst viel als neue Dateien jetzt entsteht und der Einbau klein bleibt.
- Bündelgröße: In einer KOPIE in deinem Ordner (node_modules als echte Kopie) mit „vite build“ messen, was rough.js und die Schrift dazu brächten, mit und ohne dynamischen Import.
- Tests: was als Einheitstest und was als Browser-Test (neue Datei planansicht.test.cjs, erfundener Garten im Speicher wie im Test „zeichnen“, ohne Netz) zu prüfen ist; welche vorhandenen Tests betroffen sind.
- Risiken: Safari (SVG-Filter, Schrift, Speicher), große Gärten, Handy quer; was NICHT geändert werden darf (Format 5).
${REGELN}`, { label: 'entwurf:einbau', phase: 'Entwürfe', schema: ENTWURF }),
])
const ent = { zeichnen, bedienung, einbau }
const s1 = await agent(`Sichere die Entwürfe für Schritt 3. Prüfe mit „git -C ${W} status --short“, dass nur Dateien unter ${E}/ neu oder geändert sind (sonst diese NICHT mitnehmen und melden; node_modules-Kopien in Unterordnern von ${E} nicht mitnehmen – lege dafür eine .gitignore in ${E} an mit „node_modules/“ und „dist/“). Dann: ${PUSH('drei Entwürfe')}
Antworte mit Commit-Kennung und Push-Ergebnis.`, { label: 'sichern:entwuerfe', phase: 'Entwürfe', effort: 'low' })

phase('Bauplan')
const plan = await agent(`${KONTEXT}
Drei Entwürfe liegen vor (Zusammenfassungen unten; Dateien in ${E}/zeichnen, ${E}/bedienung, ${E}/einbau – lies sie selbst):
${JSON.stringify(ent).slice(0, 50000)}
Deine Aufgabe: Führe sie zu EINEM Bauplan zusammen: ${E}/bauplan/bauplan.md mit 0 Kurz gesagt · 1 Was nachgeprüft ist (mit Zahlen) · 2 Widersprüche zwischen den Entwürfen und ihre Lösung · 3 Datenmodell (Format 5 bleibt) · 4 Bausteine und Schnittstellen (Dateien, Funktionen, Werte in einem STANDARD-Objekt) · 5 Abläufe, Zustände, Texte · 6 Tests (mit Sollwerten) · 7 Reihenfolge D1, D2 … getrennt in „jetzt, nur neue Dateien“ und „Einbau nach der Veröffentlichung von Schritt 2“ (nicht gleichzeitig mit dem Einbau von Schritt 4) · 8 Fragen an die Nutzerin (wenige, je mit Empfehlung) · 9 Risiken · 10 Bewusst nicht in Schritt 3 · 11 Belege.
Prüfe Behauptungen stichprobenartig selbst nach. Schreibe nur in ${E}/bauplan/. Zum Schluss sichern: ${PUSH('Bauplan')}
${REGELN.replace(`Schreibe nur in deinen Ordner unter ${E}/ (unten genannt).`, `Schreibe nur in ${E}/bauplan/.`)}`, { label: 'bauplan', phase: 'Bauplan', schema: {
  type: 'object', properties: { zusammenfassung: { type: 'string' }, fragen: { type: 'array', items: { type: 'string' } }, reihenfolge: { type: 'string' }, gesichert: { type: 'string' } },
  required: ['zusammenfassung', 'fragen', 'reihenfolge', 'gesichert'] } })

phase('Prüfung')
const FUNDE = { type: 'object', properties: { funde: { type: 'array', items: { type: 'object', properties: {
  nr: { type: 'number' }, titel: { type: 'string' }, schwere: { type: 'string', enum: ['hoch', 'mittel', 'niedrig'] }, stelle: { type: 'string' },
  beschreibung: { type: 'string' }, beleg: { type: 'string' }, vorschlag: { type: 'string' } }, required: ['nr', 'titel', 'schwere', 'beschreibung', 'beleg'] } },
  geprueft: { type: 'string' } }, required: ['funde', 'geprueft'] }
const pruefung = await agent(`${KONTEXT}
Prüfe den Bauplan ${E}/bauplan/bauplan.md und die Entwürfe (${E}/zeichnen, ${E}/bedienung mit attrappe.html, ${E}/einbau) unabhängig und streng. Arbeite in ${E}/pruefung/.
- Zahlen (Rechenzeit, Bündelgröße, Lizenzen) selbst nachmessen.
- Passt der Plan zum Code in ${W}, zu Format 5, zum Nachbarbaum, zu den Entscheidungen der Nutzerin (NOTIZEN-PLANUNG.md) und zur Einbau-Reihenfolge mit Schritt 2 und 4?
- Bedienung: Öffne die Vorschau selbst (320 px, iPhone 13, quer, Desktop) und probiere sie aus. Unklar, verdeckt, zu klein, nicht Deutsch?
- Kann „jetzt, nur neue Dateien“ wirklich ohne Eingriff in bestehende Dateien gebaut werden? Fehlen Tests oder Fälle (leerer Garten, riesiger Garten, Objekte außerhalb des Grundstücks, über Kreuz gezeichnete Flächen, sehr lange Namen, Emojis)?
Melde nur belegte Funde mit Schwere und Vorschlag. Ändere nichts außerhalb von ${E}/pruefung/, kein git.
${REGELN.replace(`Schreibe nur in deinen Ordner unter ${E}/ (unten genannt).`, `Schreibe nur in ${E}/pruefung/.`)}`, { label: 'pruefung', phase: 'Prüfung', schema: FUNDE })

const funde = (pruefung && pruefung.funde) || []
log(`${funde.length} Funde aus der Prüfung`)
phase('Nachbessern')
const nach = await agent(`${KONTEXT}
Die Prüfung des Bauplans ${E}/bauplan/bauplan.md hat diese Funde gemeldet: ${JSON.stringify(funde)}
Prüfe jeden selbst nach; arbeite die echten in den Bauplan ein, lehne falsche mit Begründung ab; je Fund Umgang, Stelle, Grund in ${E}/bauplan/aenderungen.md. Gibt es keine Funde, schreibe das in aenderungen.md. Zum Schluss sichern (auch den Ordner pruefung/): ${PUSH('Bauplan nach Prüfung')}
${REGELN.replace(`Schreibe nur in deinen Ordner unter ${E}/ (unten genannt).`, `Schreibe nur in ${E}/bauplan/.`)}`, { label: 'nachbessern', phase: 'Nachbessern', schema: {
  type: 'object', properties: { zusammenfassung: { type: 'string' }, funde: { type: 'array', items: { type: 'object', properties: {
    nr: { type: 'number' }, umgang: { type: 'string', enum: ['übernommen', 'angepasst', 'abgelehnt'] }, begruendung: { type: 'string' } }, required: ['nr', 'umgang', 'begruendung'] } },
    fragen: { type: 'array', items: { type: 'string' } }, gesichert: { type: 'string' } }, required: ['zusammenfassung', 'funde', 'fragen', 'gesichert'] } })

return { entwuerfe: ent, sicherung: s1, plan, pruefung, nachbesserung: nach }
