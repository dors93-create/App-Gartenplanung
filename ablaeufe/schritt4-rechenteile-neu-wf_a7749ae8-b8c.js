export const meta = {
  name: 'schritt4-rechenteile-neu',
  description: 'Schritt 4 neu (nach Datenverlust): Bauplan aus Notizen neu fassen, Rechen-Bausteine C1–C6 mit künstlichen Luftbildern bauen, zweifach prüfen, beheben – Sicherung nach jeder Stufe',
  phases: [
    { title: 'Bauplan', detail: 'aus Notizen und Code neu fassen' },
    { title: 'Bauen', detail: 'C1+C4, C2+C3, C5+C6 nacheinander' },
    { title: 'Prüfen', detail: 'Rechnen und Einbau, parallel' },
    { title: 'Beheben', detail: 'bestätigte Funde beheben' },
  ],
}

const S = args.S
const W = `${S}/ist4`
const E = `${W}/entwurf-schritt4`
const WIP = 'claude/wip-schritt4'
const SICHERN = (was) => `
Zum Schluss SICHERN (Pflicht): cd ${W} && git add -A && git -c user.name=Claude -c user.email=noreply@anthropic.com commit -q -m "Zwischenstand Schritt 4: ${was}" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XVANFuN3zhKWCTU2Vtbxd8" && git push -q origin HEAD:${WIP}
(Bei Netzfehler bis zu 4-mal mit Pause wiederholen; nur auf ${WIP}. Vorher mit git status prüfen, dass keine Hilfsdateien, node_modules-Kopien oder großen Ausgaben im Arbeitsordner liegen – die gehören in ${S}/werkstatt4/.)`

const KONTEXT = `
Projekt: Grünriss, Gartenplaner für Privatleute in NRW (reines JavaScript, Vite, MapLibre; Konventionen und Tests in CLAUDE.md). Die Nutzerin ist keine Programmiererin und testet am iPhone.
Arbeitskopie: ${W} (Zweig ${WIP}, Stand 2d71b6e = veröffentlichter Stand + Grundlage von Schritt 2: hoehen.js, erkennung.js, vorschlaege.js, gaerten.js mit Format 5). Schritt 2 (Oberfläche mit Prüf-Karte) wird parallel in einem anderen Ordner neu gebaut; Schritt 3 (Planansicht) wird parallel entworfen.
SCHRITT 4: Rasen und Wege aus dem Infrarot-Luftbild als Vorschläge, dazu ein Zauberstab, der eine Fläche per Tipp umfährt. Alles, was bisher dafür entstanden war (Entwürfe, Bauplan, Testbilder, erste Rechenteile), ging bei einem Neustart verloren. Die Entscheidungen der Nutzerin und die wichtigsten Ergebnisse stehen in ${S}/NOTIZEN-PLANUNG.md (Abschnitt „Entscheidungen Schritt 4“) – lies sie zuerst; sie sind verbindlich.
Bekannte Eckpunkte des früheren Entwurfs (übernehmen, wo nicht anders begründet):
- Luftbild-Dienst WMS wms_nw_dop: Ebenen nw_dop_rgb (Farbe), nw_dop_cir (Infrarot: Rot = Nahes Infrarot, Grün = Rot, Blau = Grün; für denselben Flug bitgleich zu Rot/Grün des Farbbilds), nw_dop_utm_info (Flugdatum). Beide Bilder mit genau demselben Rahmen holen und prüfen, ob sie übereinanderliegen (deckenSich); schon 0,1 m Versatz ließ den Zauberstab überlaufen – sonst ohne Infrarot rechnen.
- Rasen: NDVI aus dem Infrarotbild mit einer Schwelle je Garten (Otsu über Garten + 15 m Rand). Befestigt (Terrasse, Weg, Stellplatz): nicht grün, flach (Höhenmodell), kein Gebäude. Pool erkennbar (blau, kein Infrarot). Keine Beete und Teiche vorschlagen. Höchstens 24 Ecken je Fläche, sonst teilen (Formänderung höchstens 3 %); beim Vereinfachen nichts in Gebäude schieben („frei“).
- Zauberstab: Bereichswachstum auf Farbe + Infrarot + Höhe mit einer Toleranz ab dem Tipp, hält am ersten Sprung, Schatten-Regel, rechnet in einem Fenster von 60 × 60 m; „Kleiner“/„Größer“. Die Höhe am Tipp sperrt NIE (dort stand im Höhenmodell oft ein Auto oder Zelt), nur bei Rasen/Beet ein weicher Hinweis. Typ wird vor dem Tipp gewählt.
- Grenze nach Bildpunkten: bis 400.000 Bildpunkte im Rahmen (etwa 95 × 95 m), darüber keine Flächen-Vorschläge und kein Zauberstab.
- Vorschläge (Teil B „Rasen und Wege“ nach Teil A Bäume/Hecken/Gartenhäuser, eigener Schritt für Rückgängig; Teil A wartet nie auf das Infrarotbild): sichere Rasenflächen in Runde 1 („Alle übernehmen“, F1), befestigte Flächen und Pool immer einzeln (F2), höchstens 60 je Garten. Winterbild oder unbekanntes Flugdatum: Rasen einzeln, bei kaum Grün keine Wege und Plätze. Herkunft { quelle: "luftbild", stand: Flugdatum }; fehlt das Flugdatum, NICHT den Stand der Höhen nehmen. Statuszeile kurz: „Rasen und Wege · 1 von 3“. STANDARD: alleUebernehmenRasen true, befestigtVorschlagen true, teilBSommerbild false (F4: Teil B auf dem aktuellen Luftbild).
- Gemessen am öffentlichen Coesfelder Beispiel-Block: Rechenzeit 3–118 ms je Garten, Zauberstab im Fenster etwa 21 ms je Tipp, Bilddaten 0,3–0,4 MB je Garten.
- Neue Dateien: src/analysebild.js (Bilder holen und lesen, deckenSich, Ablage je Editor-Sitzung, Abbruch), src/umriss.js (gemeinsames Umriss-Handwerk: vereinfachen, kleinstes Rechteck, hoechstensEcken, flaechenFormen, innenpunkt), src/flaechen.js (Rasen, befestigt, Pool), src/zauberstab.js, src/flaechenvorschlaege.js (Kandidaten → Vorschläge im Format von vorschlaege.js, Texte, STANDARD), tests/luftbild-nachbau.cjs (nachgestellter Luftbild-Dienst für Browser-Tests).
NETZ: Die Geodienste des Landes sperren diese Arbeitsumgebung (seit 23.12.) – echte Luftbilder gibt es hier gerade NICHT. Darum: künstliche Testbilder mit bekannter Wahrheit (ein Generator in tests/, z. B. tests/luftbild-kuenstlich.mjs: Rasen mit hohem Infrarot und wenig Rot, Bäume mit Höhe, Pflaster grau mit Infrarot≈Rot, Kies hell, kahle Erde bräunlich, Schatten dunkel mit noch positivem NDVI über Rasen, Pool blau ohne Infrarot, Dächer; dazu Rauschen, Unschärfe, Winterbild mit schwächerem Grün, 0,1-m-Versatz zwischen den Bildern) – und die Abstimmung an echten Bildern (Coesfeld, Münster, Probegarten) als späteren Schritt vormerken. Die Sperre nicht umgehen.`

const REGELN = `
Regeln (verbindlich):
- Ändern nur in ${W}: neue Dateien unter src/ und tests/ (bestehende Quelldateien NICHT ändern – Ausnahme: package.json, um neue Testdateien in „npm test“ einzutragen), Pläne und Berichte unter ${E}/. Hilfsskripte und Ausgaben in ${S}/werkstatt4/. Nichts in ${S}/ist2, ${S}/ist3, /home/user/app-gartenplanung.
- git nur zum SICHERN (genau der angegebene Befehl), nie auf einen anderen Zweig.
- Kein Browser nötig; falls doch: Ports 5341–5349, danach nur eigene Prozesse beenden.
- Keine privaten Daten.
- Code und Kommentare auf Deutsch, ausführlich, Einfachheit vor Cleverness. Tests im Stil der vorhandenen (pruefe(...), Schlusszeile „ERGEBNIS: x von y Prüfungen bestanden“). npm test muss grün bleiben.
- Antworte auf Deutsch, schlicht, mit Belegen (Befehl + Ergebnis).`

const BERICHT = { type: 'object', properties: {
  zusammenfassung: { type: 'string' }, dateien: { type: 'array', items: { type: 'string' } }, tests: { type: 'string' },
  messungen: { type: 'string' }, offen: { type: 'array', items: { type: 'string' } }, gesichert: { type: 'string' } },
  required: ['zusammenfassung', 'dateien', 'tests', 'offen', 'gesichert'] }

phase('Bauplan')
const plan = await agent(`${KONTEXT}
Deine Aufgabe: Fasse den Bauplan für Schritt 4 neu: ${E}/bauplan.md. Lies dafür NOTIZEN-PLANUNG.md, CLAUDE.md und den Code (vorschlaege.js, gaerten.js – Format 5, Quellen –, hoehen.js, luftbildzeile.js, luftbild.js, editor.js nur zum Verstehen). Inhalt: 0 Kurz gesagt · 1 Entscheidungen der Nutzerin · 2 Bausteine und Schnittstellen (je Datei: Funktionen mit Ein- und Ausgaben, STANDARD-Werte mit Begründung) · 3 Künstliche Testbilder (Generator, Fälle, Wahrheit, Sollwerte: Trefferquote/IoU, Flächenfehler, Rechenzeit) · 4 Reihenfolge C1+C4 → C2+C3 → C5+C6 (jetzt, nur neue Dateien) und später C7–C10 Einbau nach Schritt 2 (nicht gleichzeitig mit Schritt 3), C11 Abstimmung an echten Bildern, sobald erreichbar (oder mit Bildern, die die Nutzerin schickt), C12 Probegarten, C13 Veröffentlichen · 5 Risiken · 6 Was bewusst nicht in Schritt 4 kommt. Knapp, aber so genau, dass die Bau-Agenten danach arbeiten können.
${REGELN}
${SICHERN('Bauplan neu gefasst')}`, { label: 'bauplan', phase: 'Bauplan', schema: BERICHT })

phase('Bauen')
const c1 = await agent(`${KONTEXT}
Bauplan: ${E}/bauplan.md (zuerst lesen). Vorheriger Bericht: ${JSON.stringify(plan || {}).slice(0, 4000)}
Deine Aufgabe (C1 + C4): src/analysebild.js und src/umriss.js samt Einheitstests (tests/analysebild.test.mjs, tests/umriss.test.mjs) und den Generator für künstliche Testbilder (tests/luftbild-kuenstlich.mjs, mit kurzer Beschreibung der Fälle). Neue Testdateien in package.json eintragen. Holen der Bilder: Anfragen bauen und Antworten lesen wie hoehen.js/luftbild.js es für ihre Dienste tun (in Tests ohne Netz, mit nachgestellten Antworten); Abbruch-Signal (keine Anfrage, wenn schon abgebrochen); Ablage je Editor-Sitzung; deckenSich. umriss.js: Rechenzeit auch für lange schmale Wege messen.
${REGELN}
${SICHERN('C1 analysebild.js und C4 umriss.js')}`, { label: 'bauen:C1+C4', phase: 'Bauen', schema: BERICHT })

const c2 = await agent(`${KONTEXT}
Bauplan: ${E}/bauplan.md. Vorher gebaut: ${JSON.stringify(c1 || {}).slice(0, 5000)}
WIEDERAUFNAHME: Ein erster Anlauf von C2 + C3 wurde um 10:48 UTC durch die Nutzungsgrenze mitten in der Arbeit abgebrochen. UNGESICHERT im Arbeitsordner: neu src/flaechen.js (erste Fassung, schon mehrfach gegen die Wahrheit der künstlichen Bilder abgestimmt), geändert tests/luftbild-kuenstlich.mjs (neue Fälle). Es fehlen noch src/zauberstab.js und die Einheitstests beider Bausteine. Seine Befunde (u. a. Schwellen je Kachel an der Kachelgrenze: Rasen-IoU 0,98 statt 0,51; Pool-Ring, Dachrand, Typ-Fehler bei befestigten Flächen; zuletzt in Arbeit: Winterrasen mit geglättetem Schatten-ExG) stehen in ${S}/werkstatt4/c2c3/anlauf1-verlauf.md, seine Prüfskripte als ${S}/werkstatt4/c2-*.mjs. Eine Kopie des Teilstands liegt auf claude/wip-schritt4-teilstand (nicht anfassen, nicht dorthin pushen). Lies zuerst den Verlauf, sichte den Teilstand kritisch, übernimm, was taugt, und mach C2 + C3 fertig – nicht von vorn beginnen, wenn es nicht nötig ist.
Deine Aufgabe (C2 + C3): src/flaechen.js (Rasen, befestigte Flächen, Pool aus Infrarot + Farbe + Höhe + Gebäuden, Schwelle je Garten, höchstens 24 Ecken mit umriss.js) und src/zauberstab.js (Bereichswachstum, Fenster 60 × 60 m, „Kleiner“/„Größer“, Schatten, Höhe sperrt nie) samt Einheitstests mit den künstlichen Testbildern: Trefferquote je Flächenart, Flächenfehler, Verhalten bei Winterbild, Schatten, Kies, kahler Erde, Versatz zwischen den Bildern, sehr großem Grundstück (Grenze 400.000 Bildpunkte), Rechenzeit. Sollwerte aus dem Bauplan; weichst du begründet ab, schreibe es in den Bericht. Neue Testdateien in package.json eintragen.
${REGELN}
${SICHERN('C2 flaechen.js und C3 zauberstab.js')}`, { label: 'bauen:C2+C3', phase: 'Bauen', schema: BERICHT })

const c3 = await agent(`${KONTEXT}
Bauplan: ${E}/bauplan.md. Vorher gebaut: ${JSON.stringify(c2 || {}).slice(0, 5000)}
Deine Aufgabe (C5 + C6): src/flaechenvorschlaege.js – macht aus den Funden von flaechen.js Vorschläge im Format von vorschlaege.js (lies vorschlaege.js und gaerten.js genau: Felder, Runden, Ladungen, erledigt, Merkmale je Typ), mit den Entscheidungen F1/F2/F4 als STANDARD-Werten, allen Texten für Teil B (Titel, Begründung – ehrlich, was es auch sein kann –, Statuszeile „Rasen und Wege · 1 von 3“ inkl. Ersatzform für 320 px, Hinweise), vorpruefeTipp für den Zauberstab (Höhe nur als weicher Hinweis bei Rasen/Beet) und der Regel für fehlendes Flugdatum; dazu tests/luftbild-nachbau.cjs (nachgestellter Luftbild-Dienst für spätere Browser-Tests: liefert zu GetMap-Anfragen auf nw_dop_rgb/nw_dop_cir künstliche Kacheln passend zu einem Testgarten, zu nw_dop_utm_info ein Flugdatum; wertet BBOX/WIDTH/HEIGHT aus). Einheitstests für beides; package.json.
${REGELN}
${SICHERN('C5 flaechenvorschlaege.js und C6 luftbild-nachbau.cjs')}`, { label: 'bauen:C5+C6', phase: 'Bauen', schema: BERICHT })

phase('Prüfen')
const FUNDE = { type: 'object', properties: { funde: { type: 'array', items: { type: 'object', properties: {
  titel: { type: 'string' }, schwere: { type: 'string', enum: ['hoch', 'mittel', 'niedrig'] }, datei: { type: 'string' }, zeile: { type: 'string' },
  beschreibung: { type: 'string' }, beleg: { type: 'string' }, vorschlag: { type: 'string' } }, required: ['titel', 'schwere', 'beschreibung', 'beleg'] } },
  geprueft: { type: 'string' } }, required: ['funde', 'geprueft'] }
const NUR_LESEN = `Ändere NICHTS in ${W} außer in deinem Prüf-Ordner (unten), kein git. Eigene Skripte dort.`
const [pr, pe] = await parallel([
  () => agent(`${KONTEXT}
Prüfe die neuen Rechen-Bausteine (git -C ${W} diff 2d71b6e --stat; src/analysebild.js, umriss.js, flaechen.js, zauberstab.js, flaechenvorschlaege.js, tests/…) streng auf RECHENFEHLER: falsche Ergebnisse, Randfälle (leere Bilder, Bildrand, NaN, ein einziges Pixel, Flächen über Kreuz, Löcher, sehr dünne Wege), Rechenzeit im ungünstigsten Fall, Tests, die immer bestehen (kleine Mutantenprobe in einer Kopie), Abweichungen vom Bauplan ${E}/bauplan.md und von den Entscheidungen in ${S}/NOTIZEN-PLANUNG.md. Prüf-Ordner: ${E}/pruefung-rechnen/. ${NUR_LESEN}
${REGELN}`, { label: 'pruefen:rechnen', phase: 'Prüfen', schema: FUNDE }),
  () => agent(`${KONTEXT}
Prüfe die neuen Bausteine auf ihren späteren EINBAU: Passen die Vorschläge aus flaechenvorschlaege.js genau zu vorschlaege.js und gaerten.js (Format 5, Merkmale, Quellen, erledigt, Runden, Texte, Längen für 320 px)? Passen analysebild.js und luftbild-nachbau.cjs zu luftbild.js/luftbildzeile.js (Flugdatum, Sommerbild, Kachelraster) und zur Art, wie hoehen.js seinen Dienst fragt? Sind alle Texte deutsch, knapp und ehrlich? Fehlt etwas, das C7–C10 brauchen werden? Prüf-Ordner: ${E}/pruefung-einbau/. ${NUR_LESEN}
${REGELN}`, { label: 'pruefen:einbau', phase: 'Prüfen', schema: FUNDE }),
])
const alle = [...((pr && pr.funde) || []), ...((pe && pe.funde) || [])]
log(`${alle.length} Funde aus der Prüfung`)

phase('Beheben')
const fix = await agent(`${KONTEXT}
Zwei Prüfungen haben diese Funde gemeldet: ${JSON.stringify(alle).slice(0, 40000)}
Prüfe jeden selbst nach; behebe die echten (je eine Prüfung, die ohne die Behebung scheitert), lehne falsche mit Begründung ab. Danach npm test grün. Schreibe je Fund Umgang und Grund in ${E}/behebung.md. Gibt es keine Funde, schreibe das dort hinein.
${REGELN}
${SICHERN('Funde der Prüfung behoben')}`, { label: 'beheben', phase: 'Beheben', schema: { type: 'object', properties: {
  behoben: { type: 'array', items: { type: 'string' } }, abgelehnt: { type: 'array', items: { type: 'string' } }, tests: { type: 'string' }, gesichert: { type: 'string' } },
  required: ['behoben', 'abgelehnt', 'tests', 'gesichert'] } })

return { plan, c1, c2, c3, pruefung: { rechnen: pr, einbau: pe }, behebung: fix }
