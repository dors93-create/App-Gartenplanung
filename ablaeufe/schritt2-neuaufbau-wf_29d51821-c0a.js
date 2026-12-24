export const meta = {
  name: 'schritt2-neuaufbau',
  description: 'Schritt 2 neu aufbauen (nach Datenverlust): Kataster-Nachbau, Erkennungs-Funde, Nachbarbaum, Prüf-Karte, Anbindung, Doku und alle Tests – mit Sicherung nach jeder Stufe',
  phases: [
    { title: 'Grundlagen', detail: 'Kataster-Nachbau für die Tests und drei bekannte Erkennungs-Funde (parallel)' },
    { title: 'Oberfläche', detail: 'B7 Nachbarbaum, B8 Prüf-Karte, B9 Anbindung – nacheinander' },
    { title: 'Abschluss', detail: 'CLAUDE.md, alle Tests' },
  ],
}

const S = args.S
const W = `${S}/ist2`
const WIP = 'claude/wip-schritt2'

const SICHERN = (was) => `
Zum Schluss SICHERN (Pflicht, auch wenn etwas offen bleibt – dann steht es in der Nachricht): 
cd ${W} && git add -A && git -c user.name=Claude -c user.email=noreply@anthropic.com commit -q -m "Zwischenstand Schritt 2: ${was}" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XVANFuN3zhKWCTU2Vtbxd8" && git push -q origin HEAD:${WIP}
(Bei einem Netzfehler bis zu 4-mal mit Pause wiederholen. Nur auf ${WIP} pushen, nie auf einen anderen Zweig. Vorher prüfen, dass keine Hilfsdateien oder Bildschirmfotos im Arbeitsordner liegen – die gehören in deinen Werkstatt-Ordner.)`

const KONTEXT = `
Projekt: Grünriss, Gartenplaner für Privatleute in NRW (reines JavaScript, Vite, MapLibre). Konventionen, Aufbau und Tests stehen in CLAUDE.md – halte sie ein (Deutsch, ausführlich kommentiert, Einfachheit vor Cleverness, hidden-Regel, eine Akzentfarbe). Die Nutzerin ist keine Programmiererin und testet am iPhone.
Arbeitskopie: ${W} (Zweig arbeit-ist2-neu, Stand 2d71b6e). Darin: der veröffentlichte Stand (Schritt 1 samt Nachtrag) und die Grundlage von Schritt 2: src/hoehen.js (Höhenmodell nDOM lesen, ladeHoehen), src/erkennung.js (Bäume, Hecken, Gartenhäuser erkennen), src/vorschlaege.js (Vorschläge: Runden, Ladungen, erledige, entfallenDurch, alsObjekt, ALLE Texte der Prüfung in KNOEPFE/LEISTE/status/titel/begruendung, LAENGSTE_TEXTE), src/gaerten.js (Speicherformat 5 mit Vorschlägen und erledigten Antworten), src/bestand.js (holeGebaeude mit Rand, erfasseGebaeude), tests/hoehen-nachbau.cjs (nachgestellter Höhen-Dienst für Browser-Tests).
WICHTIG: Die schon einmal gebaute Oberfläche von Schritt 2 (B7–B9) und ihr Bauplan sind bei einem Neustart der Arbeitsumgebung verloren gegangen. Die Kommentare in vorschlaege.js und gaerten.js verweisen noch auf Abschnitte dieses Bauplans – der Code dort ist die verbindliche Vorgabe: Baue die Oberfläche so, dass sie genau diese Logik und diese Texte nutzt, statt sie neu zu erfinden. Entscheidungen der Nutzerin stehen in ${S}/NOTIZEN-PLANUNG.md (lesen!).
Netz: Die Geodienste des Landes (www.wfs.nrw.de, www.wms.nrw.de) sperren diese Arbeitsumgebung seit dem 23.12. – bei der Nutzerin laufen sie. Nicht umgehen, nicht wiederholt abklopfen. Tests laufen mit Nachbauten (Höhen: hoehen-nachbau.cjs; Kataster: der Nachbau aus Stufe 1).`

const REGELN = `
Regeln (verbindlich):
- Ändern nur in ${W}. Hilfsskripte, Ausgaben und Bildschirmfotos in deinem Werkstatt-Ordner (unten genannt), nicht im Arbeitsordner. Nichts in /home/user/app-gartenplanung, ${S}/ist3, ${S}/ist4, ${S}/notizen ändern.
- git nur für das SICHERN am Ende (genau der angegebene Befehl). Kein anderer Zweig, kein Live-Zweig.
- Browser-Tests nur auf den Ports 5301–5309 (schau in tests/browser.cjs und im jeweiligen Test, wie der Port gewählt wird; sonst eigener Vite-Server mit --port … --strictPort). Danach nur deine eigenen Prozesse beenden. Playwright mit dem vorinstallierten Chromium; nichts installieren; --trace off.
- Neue Funktionen bekommen eigene Prüfungen; Prüfungen nie abschwächen, um grün zu werden. npm test muss grün bleiben.
- Keine privaten Daten (keine Adressen von Privatleuten, nichts aus anderen Ordnern als genannt).
- Antworte auf Deutsch, schlicht, mit Belegen (Befehl + Ergebnis).`

const NACHBAU_PFLICHT = `
Browser-Tests immer mit KATASTER=nachbau starten (und TEST_PORT bzw. eigenem Port aus 5301–5309): Ohne diese Angabe fragt jeder Lauf den gesperrten Kataster-Dienst einmal ab – das soll nicht sein.`

const BERICHT = {
  type: 'object',
  properties: {
    zusammenfassung: { type: 'string' },
    dateien: { type: 'array', items: { type: 'string' } },
    tests: { type: 'string' },
    offen: { type: 'array', items: { type: 'string' } },
    gesichert: { type: 'string', description: 'Commit-Kennung und Ergebnis des Push auf ' + 'claude/wip-schritt2' },
  },
  required: ['zusammenfassung', 'dateien', 'tests', 'offen', 'gesichert'],
}

phase('Grundlagen')
const [nachbau, erkfunde] = await parallel([
  () => agent(`${KONTEXT}
Deine Aufgabe (Stufe 1a, Kataster-Nachbau; Werkstatt ${S}/werkstatt2/nachbau/):
Die Browser-Tests ablauf, feinheiten, gaerten und rasen-bilanz fragen das Kataster (WFS wfs_nw_alkis_vereinfacht) echt ab – das geht von hier nicht mehr. Baue einen Kataster-Nachbau für die Tests, wie es ihn für das Höhenmodell gibt (tests/hoehen-nachbau.cjs ansehen):
1. tests/kataster-nachbau.cjs: beantwortet die GetFeature-Anfragen der App (lies src/grundstueck.js und src/bestand.js: Objektarten ave:Flurstueck und ave:GebaeudeBauwerk, BBOX/Filter, COUNT, SRSNAME, Antwort als GML in EPSG:25832 mit derselben Hülle und denselben Feldern, die die App liest – Kennung, amtliche Fläche, Lagebezeichnung, Funktion, Aktualität …).
2. Gespeicherte echte Antworten gibt es nicht mehr (beim Neustart verloren). Darum eine ERFUNDENE, feste Welt: Flurstücke und Gebäude an genau den Stellen, die die Tests antippen (die Orte stehen in den Tests), so gebaut, dass möglichst jede Prüfung unverändert sinnvoll bleibt – z. B. ein Flurstück, dessen amtliche Fläche etwas von der gerechneten abweicht (für „Fläche … (amtlich …)“), Nachbarflurstücke für das Mehrfach-Antippen, Gebäude mit verschiedenen Funktionen für „Automatisch erfassen“. Die Welt muss bei jeder Anfrage gleich antworten (BBOX-Auswertung wie in Teil 63 von tests/zeichnen.test.cjs).
3. Umschalter in tests/browser.cjs (und für Einzelaufrufe der Tests): einmal am Anfang prüfen, ob www.wfs.nrw.de antwortet (eine GetCapabilities-Anfrage, kurze Zeitgrenze, z. B. 8 s). Antwortet er, bleibt alles echt wie bisher. Sonst gilt der Nachbau, mit der deutlichen Zeile „HINWEIS: Kataster nicht erreichbar – die Tests antworten aus dem Nachbau (erfundene Grundstücke)“. Erzwingen mit KATASTER=echt bzw. KATASTER=nachbau.
4. In den vier Tests nur die Stelle ändern, an der heute die echte Anfrage hinausgeht. Prüfungen, die an echten Werten hängen (Flächen, Namen, Typen eines echten Orts), im Nachbau mit den Werten der erfundenen Welt prüfen – sichtbar gekennzeichnet, im echten Modus unverändert.
5. Alle vier Tests vollständig im Nachbau laufen lassen (Ports 5301–5304), bis sie grün sind (Fehler im Nachbau beheben, nicht die Prüfungen aufweichen). Laufzeiten notieren.
6. CLAUDE.md, Abschnitt „Tests“: ein kurzer Absatz zum Nachbau.
${REGELN}
${SICHERN('Kataster-Nachbau für die Browser-Tests')}
WICHTIG: Ein zweiter Agent arbeitet gleichzeitig in ${W} an src/erkennung.js und tests/erkennung.test.mjs – fasse diese beiden Dateien nicht an und SICHERE NICHT selbst (das macht danach ein eigener Schritt); lass den Befehl oben also weg und schreibe stattdessen in „gesichert“: „nicht gesichert (parallel)“.`, { label: 'grundlage:kataster-nachbau', phase: 'Grundlagen', schema: BERICHT }),
  () => agent(`${KONTEXT}
Deine Aufgabe (Stufe 1b, drei bekannte Funde in der Erkennung; Werkstatt ${S}/werkstatt2/erkennung/):
Eine Nachprüfung der Hecken-Brücke in src/erkennung.js (Commit 204e151) hat diese Funde gemeldet (Details und geprüfte Vorschläge in ${S}/NOTIZEN-PLANUNG.md, Abschnitt „Erkennung Runde 2 – Funde der Nachprüfung“):
1. hoch – Der Zweifel-Anteil einer Fortsetzung hinter dem Baum zählt den Keim dahinter mit; Carport-Kante oder niedriges Auto zwischen Baum und weiterer Hecke landen so in Runde 1.
2. mittel – Die gemessene Länge zieht auch gewöhnliche Lücken ab (schräger Abstand über heckeLuecke + 0,5 m); Hecken ganz ohne Baum fallen aus Runde 1.
3. mittel – Der Test „Kronenrand eines Nachbarbaums“ ist blind: Seine Kronen beginnen erst am Heckenende; der Fehler tritt auf, wenn die Krone das Ende überdeckt (Versatz −1,5 m).
Prüfe jeden Fund selbst nach (eigene künstliche Gärten wie tests/kuenstlich.mjs, mehrere Rasterlagen, Messrauschen; Vergleich mit dem Stand vor der Brücke: git -C ${W} show d00ca07:src/erkennung.js), behebe ihn in src/erkennung.js und tests/erkennung.test.mjs (je eine Prüfung, die ohne die Behebung scheitert), und zeige mit den echten Coesfelder Daten (tests/daten), dass sich dort nichts verschlechtert. npm test grün.
Ändere NUR src/erkennung.js und tests/erkennung.test.mjs (ein zweiter Agent arbeitet gleichzeitig an den Browser-Tests). SICHERE NICHT selbst; schreibe in „gesichert“: „nicht gesichert (parallel)“.
${REGELN}`, { label: 'grundlage:erkennung-funde', phase: 'Grundlagen', schema: BERICHT }),
])

const sicher1 = await agent(`Sichere den Zwischenstand in ${W}. Führe genau aus:
cd ${W} && git status --short && npm test > ${S}/werkstatt2/npmtest-stufe1.txt 2>&1; echo "npm test exit $?"
Ist npm test grün (exit 0): git add -A && git -c user.name=Claude -c user.email=noreply@anthropic.com commit -q -m "Zwischenstand Schritt 2: Kataster-Nachbau, Erkennungs-Funde" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XVANFuN3zhKWCTU2Vtbxd8" && git push -q origin HEAD:${WIP}
(Bei Netzfehler bis zu 4-mal mit Pause wiederholen.) Ist npm test rot: trotzdem committen und pushen, aber mit der Nachricht „Zwischenstand Schritt 2 (npm test rot): …“ und die fehlschlagende Prüfung melden. Prüfe vorher, dass keine Hilfsdateien oder Bildschirmfotos im Arbeitsordner gelandet sind (git status) – solche nicht mitnehmen, sondern in ${S}/werkstatt2/ verschieben. Antworte mit Commit-Kennung, Push-Ergebnis und dem Ergebnis von npm test.`, { label: 'sichern:stufe1', phase: 'Grundlagen', effort: 'low' })

phase('Oberfläche')
const b7 = await agent(`${KONTEXT}
Vorher erledigt: ${JSON.stringify({ nachbau: nachbau && nachbau.zusammenfassung, erkennung: erkfunde && erkfunde.zusammenfassung, sicherung: sicher1 }).slice(0, 6000)}
Deine Aufgabe (B7, Nachbarbaum als eigener Typ; Werkstatt ${S}/werkstatt2/b7/) – Entscheidung der Nutzerin, so schon einmal gebaut und geprüft:
- typen.js: neuer Typ „nachbarbaum“: Kreis wie der Baum, hellere Füllung (z. B. #b5ddb0) und gestrichelter Rand, steht NICHT in der Reihe der Typen zum Zeichnen (wie Garage/Überdachung), in der Stapelfolge zwischen Gebäuden und eigenen Bäumen.
- editor.js: eigene Ebene für den gestrichelten Rand. Etikett „Nachbarbaum · ⌀ 8 m“ nur, wo Platz ist (die Platz-Regel typNurMitPlatz gibt es schon), sonst nur „⌀ 8 m“; mit Namen immer „Walnuss · ⌀ 6 m“. In der Zeile „Typ“ lässt sich Baum ↔ Nachbarbaum umstellen (Rückgängig/Wiederholen wie bei jedem Typwechsel).
- bilanz.js und bilanzkarte.js: Bäume und Nachbarbäume getrennt zählen: „1 Baum“ / „3 Bäume“; mit Nachbarbäumen „1 Baum · 6 beim Nachbarn“; ganz ohne eigene Bäume „6 Nachbarbäume“ / „1 Nachbarbaum“. Wer nur eigene Bäume hat, sieht dieselbe Zeile wie bisher.
- vorschlaege.js: Ein erkannter Baum mit dem Merkmal „nachbar“ ohne „an-grenze“ wird als Nachbarbaum vorgeschlagen (objekt.typ = „nachbarbaum“, Titel „Nachbarbaum, etwa 14 m hoch“); ein Grenzbaum (an-grenze) bleibt ein Baum mit dem Hinweis „vielleicht ein Nachbarbaum“. Nachbarbäume kommen immer in Runde 2. LAENGSTE_TEXTE umfasst die Nachbarbaum-Titel. Bei schon beantworteten Vorschlägen gelten Baum und Nachbarbaum als derselbe Typ (sonst käme ein verworfener Baum unter dem anderen Typ wieder).
- gaerten.js: Format 5 kennt den Typ (keine neue Versionsnummer – 5 ist noch nicht veröffentlicht); Nachbarbaum übersteht Lesen, Datei, Speicher und das Umstellen auf andere Flurstücke.
- Tests: speicher, bilanz, vorschlaege, hoehen-nachbau (Erwartung beim Nachbarbaum) und in tests/zeichnen.test.cjs zwei neue Teile 64 (Desktop: helle gestrichelte Zeichnung aus einem Bildschirmfoto gemessen, Etiketten mit und ohne Platz, Bilanzzeile, Umstellen Baum ↔ Nachbarbaum mit Rückgängig/Wiederholen/Strg+Z, kein Nachbarbaum in der Reihe zum Zeichnen, nach dem Hineinzoomen wieder mit Typ) und 65 (iPhone SE: Etiketten, Zeile „Typ / Name“, aufgeklappte Bilanz). Ist „Nachbarbaum“ in der Typ-Auswahl am iPhone SE abgeschnitten (wie heute schon „Gewächshaus“), als „HINWEIS (offen)“ ausgeben, nicht die Gestaltung umbauen.
- Lass danach die betroffenen Teile von zeichnen und npm test laufen.
${REGELN}
${SICHERN('B7 Nachbarbaum')}`, { label: 'bauen:B7-nachbarbaum', phase: 'Oberfläche', schema: BERICHT })

const b8 = await agent(`${KONTEXT}
Vorher erledigt (B7 Nachbarbaum): ${JSON.stringify(b7 || {}).slice(0, 5000)}
Deine Aufgabe (B8, Prüf-Karte und Prüf-Modus im Editor; Werkstatt ${S}/werkstatt2/b8/):
WIEDERAUFNAHME: Ein erster Anlauf von B8 wurde um 10:48 UTC durch die Nutzungsgrenze mitten in der Arbeit abgebrochen. Seine unfertigen Änderungen liegen UNGESICHERT im Arbeitsordner (git -C ${W} status und git -C ${W} diff zeigen sie): neu src/pruefung.js, src/vorschlagkarte.js, tests/pruefung.test.mjs (zuletzt 49 von 49 grün) und tests/vorschlaege.test.cjs (Teil 1 fast grün); geändert editor.js, index.html, style.css, bilanzkarte.js, luftbild.js, luftbildzeile.js, verlauf.js, package.json, tests/verlauf.test.mjs, tests/luftbild.test.mjs. Zuletzt offen: Ein Tipp auf das Schild bzw. die Krone eines Vorschlags auf der Karte wählte ihn nicht (Probe-Skripte ${S}/werkstatt2/b8/probe*.cjs). Seine Überlegungen und Befunde stehen in ${S}/werkstatt2/b8/anlauf1-verlauf.md – zuerst lesen. Eine Kopie dieses Teilstands liegt auf dem Zweig claude/wip-schritt2-teilstand (nicht anfassen, nicht dorthin pushen). Sichte den Teilstand kritisch gegen die Aufgabe unten, übernimm, was taugt, behebe, was fehlt oder falsch ist, und mach B8 fertig – nicht von vorn beginnen, wenn es nicht nötig ist.
${NACHBAU_PFLICHT}
Lies zuerst src/vorschlaege.js und src/gaerten.js vollständig – Logik, Texte und Speicherform der Prüfung stehen dort. Baue darauf:
- Neue Datei src/vorschlagkarte.js: die Prüf-Karte. Zeigt den aktuellen Vorschlag mit Nummer („Vorschlag 3“), Titel (titel), Stand (standAngabe), Begründung (begruendung, höchstens zwei Zeilen), den Knöpfen aus KNOEPFE („Stimmt“, „Ändern“, „Gibt es nicht“, „Alle n übernehmen“ nur für Runde 1, „Später“) und der Statuszeile (status). Erst Runde 1, dann Runde 2, in Ladungen (ladung, LADUNG_MAX). Am Ende ein Hinweis mit den Zahlen (antwortZahlen).
- Auf der Karte: offene Vorschläge gestrichelt und nummeriert (Nachbarbaum in seinen Farben); ein Tipp auf einen Vorschlag wählt ihn in der Karte. Was offen ist, zählt nicht in der Flächenbilanz (bilanzZeile für den Hinweis auf offene Vorschläge).
- „Stimmt“ legt alsObjekt(...) in den Plan (mit Herkunft), „Ändern“ öffnet das Objekt mit Griffen zum Anpassen, danach übernehmen (Antwort „geaendert“), „Gibt es nicht“ merkt die Antwort (kommt nicht wieder). Jede Antwort ist ein Schritt für Rückgängig; „Alle übernehmen“ ist EIN Schritt. „Später“ lässt die Vorschläge offen; beim nächsten Öffnen des Gartens sagt die Leiste, dass Vorschläge offen sind (Texte in LEISTE).
- Sommerbild (Entscheidung der Nutzerin): Ist das aktuelle Luftbild ohne Laub (die Luftbild-Zeile weiß das), schaltet die Prüfung von selbst aufs Sommerbild und danach zurück; hat die Nutzerin es selbst eingeschaltet, bleibt es an.
- Bekannte Fallen aus dem ersten Bau (unbedingt vermeiden und mit Prüfungen absichern): (hoch) „Ändern“ mit einer kleinen Korrektur darf den Vorschlag eines Nachbarbaums mit überlappender Krone nicht still verschwinden lassen (entfallenDurch); (mittel) kommen Suchergebnisse an, während ein Objekt gezogen wird, darf „Rückgängig“ es danach nicht auf eine Zwischenlage setzen.
- Handy zuerst: Die Karte passt am iPhone SE (320 px) und quer; sie verdeckt weder die runden Knöpfe noch das Grundstück unnötig (siehe die Regeln zum Einpassen in CLAUDE.md und main.js).
- Tests: Einheitstests wo es reines Rechnen ist; Browser-Teile in tests/zeichnen.test.cjs (ab Teil 66) oder in einer neuen Datei tests/vorschlaege.test.cjs (dann in tests/browser.cjs eintragen) mit einem Garten im Speicher, der schon Vorschläge trägt (ohne Netz). Desktop und iPhone SE.
${REGELN}
${SICHERN('B8 Prüf-Karte und Prüf-Modus')}`, { label: 'bauen:B8-pruefkarte', phase: 'Oberfläche', schema: BERICHT })

const b9 = await agent(`${KONTEXT}
Vorher erledigt (B8): ${JSON.stringify(b8 || {}).slice(0, 5000)}
Deine Aufgabe (B9, Anbindung „Automatisch erfassen“ / „Automatisch ergänzen“ mit dem Höhenmodell; Werkstatt ${S}/werkstatt2/b9/):
Prüfe zuerst mit git -C ${W} log/diff, was B8 an „Automatisch erfassen“ schon angefasst hat (B8 hat dort u. a. das Warten während eines Zugs eingebaut), und baue darauf auf.
${NACHBAU_PFLICHT}
- „Automatisch erfassen“ (leerer Editor, gibt es seit Schritt 1 für Gebäude): zusätzlich das Höhenmodell laden (hoehen.js: ladeHoehen mit Rand), die Gebäude mit Rand holen (bestand.js: holeGebaeude), erkennen (erkennung.js: erkenne) und daraus Vorschläge machen (vorschlaege.js: ausErkennung, ausKataster, ordne) – dann startet die Prüfung (B8). Wie die Gebäude des Katasters behandelt werden, ergibt sich aus vorschlaege.js (ausKataster, LEISTE-Texte mit gebaeudeSatz) – lies es genau und halte dich daran.
- „Automatisch ergänzen“ (Garten mit Objekten): neu holen, nur vorschlagen, was weder im Plan steckt noch schon beantwortet ist.
- Fehler und Zeitgrenzen: Höhenmodell oder Kataster nicht erreichbar → die Texte aus LEISTE; Zeitgrenzen aus hoehen.js. Schließen des Editors bricht alles ab. Kommt die Antwort, während gezeichnet wird, bleibt die Zeichnung (wie in Schritt 1).
- Browser-Test (tests/vorschlaege.test.cjs, falls B8 sie angelegt hat, sonst neu): der ganze Ablauf mit nachgestelltem Höhen-Dienst (tests/hoehen-nachbau.cjs) und nachgestelltem Kataster: Automatisch erfassen → Vorschläge → Stimmt/Ändern/Gibt es nicht/Alle übernehmen/Später → Neuladen → Hinweis → weiter; Automatisch ergänzen; Höhenmodell nicht erreichbar; Sommerbild an und aus (Luftbild-Antworten nachgestellt wie in zeichnen); Desktop und iPhone SE.
${REGELN}
${SICHERN('B9 Anbindung mit Höhenmodell')}`, { label: 'bauen:B9-anbindung', phase: 'Oberfläche', schema: BERICHT })

phase('Abschluss')
const ab = await agent(`${KONTEXT}
Vorher erledigt: ${JSON.stringify({ b7: b7 && b7.zusammenfassung, b8: b8 && b8.zusammenfassung, b9: b9 && b9.zusammenfassung, offen: [].concat((b7 && b7.offen) || [], (b8 && b8.offen) || [], (b9 && b9.offen) || []) }).slice(0, 12000)}
Deine Aufgabe (Abschluss; Werkstatt ${S}/werkstatt2/abschluss/):
${NACHBAU_PFLICHT}
Dazu ein Fund aus Stufe 1a (Kataster-Nachbau), im Test zu beheben: Der Test feinheiten tippt im Handy-Teil nach „Viele Treffer bitte“ den ersten Treffer an, während noch die alte Trefferliste steht – vor dem Tipp auf die neuen Treffer warten (die Prüfung selbst nicht abschwächen).
1. CLAUDE.md auf den neuen Stand bringen: ein Abschnitt „Schritt 2 ist umgesetzt – Bestand aus dem Höhenmodell“ im Stil der anderen (Nachbarbaum, Prüf-Karte, Automatisch erfassen/ergänzen, Sommerbild während der Prüfung, Speicherformat 5), Projektstruktur (neue Dateien), Abschnitt Tests (neue Tests, Nachbauten). Den Abschnitt „Geplant“ anpassen. Nichts erfinden: Beschreibe nur, was im Code steht und getestet ist.
2. Alle Tests laufen lassen: npm test und die Browser-Tests (alle Gartenplaner-Tests: ablauf, feinheiten, gaerten, rasen-bilanz, zeichnen, vorschlaege – die Inselspiel- und 3D-Tests nur, wenn Zeit bleibt; Ports 5301–5309). Fehler beheben (im Code, nicht durch Aufweichen der Prüfungen). Laufzeit und Ergebnis je Test angeben.
${REGELN}
${SICHERN('Doku und alle Tests')}`, { label: 'abschluss', phase: 'Abschluss', schema: BERICHT })

return { nachbau, erkfunde, sicher1, b7, b8, b9, abschluss: ab }
