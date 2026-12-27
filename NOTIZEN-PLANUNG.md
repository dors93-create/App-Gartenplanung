# Planungsnotizen Grünriss – Sicherung (Stand 24.12.2026)

Diese Datei sichert Entscheidungen und Zwischenstände, die sonst nur in der
Arbeitssitzung lagen (nach einem Neustart der Arbeitsumgebung waren ungesicherte
Zwischenstände weg). Sie gehört nicht in den Live-Zweig.

## Fahrplan und Stand
1. Kataster/Grundlage – live (8616852).
2. Höhenmodell: Bäume, Hecken, Gartenhäuser als Vorschläge.
   - Gesichert: Grundlage (Zweig claude/ist-zustand-2 = d00ca07: hoehen.js,
     erkennung.js, vorschlaege.js, Speicherformat 5, Gebäude mit Umgebung) und
     Erkennung Runde 2 (claude/ist-zustand-2-erk2 = 204e151).
   - Verloren beim Neustart (nicht gesichert): Oberfläche B7–B9 (Nachbarbaum,
     Prüf-Karte vorschlagkarte.js, Prüf-Modus, Anbindung „Automatisch
     erfassen/ergänzen“, Tests, Doku) – neu bauen.
3. Planansicht (Bestandsplan im Skizzen-Stil) – Prototyp liegt als Artefakt
   „Gartenplan Prototyp“ vor.
4. Infrarot-Rasen und Zauberstab – Entscheidungen unten; Entwürfe, Bauplan,
   Testbilder und erste Rechenteile verloren. Testbilder (Infrarot) lassen sich
   erst wieder holen, wenn der Luftbild-Dienst erreichbar ist.
5. Sonnenkarte und Boden.

## Entscheidungen Schritt 2 (Nutzerin)
- Nachbarbäume, deren Krone hereinragt, werden vorgeschlagen – als eigener Typ
  „nachbarbaum“: heller und gestrichelt, Etikett „Nachbarbaum · ⌀ 7 m“, in der
  Flächenbilanz getrennt gezählt („1 Baum · 6 beim Nachbarn“), in der Zeile
  „Typ“ umschaltbar Baum ↔ Nachbarbaum. Stamm mehr als 1 m jenseits der Grenze →
  Nachbarbaum; bis 1 m (Grenzbaum) → Baum mit Hinweis „vielleicht ein
  Nachbarbaum“.
- Gartenhäuser aus dem Höhenmodell nur in Runde 2, nie über „Alle übernehmen“.
- Während der Prüfung automatisch das Sommerbild, wenn das aktuelle Luftbild
  ohne Laub ist; danach zurück.
- Prüf-Karte: nummerierte Vorschläge, „Stimmt / Ändern / Gibt es nicht“,
  „Alle übernehmen“ für Runde 1 (Sicherheit ab 0,6), „Automatisch ergänzen“.
  Automatisch Erkanntes zählt erst nach Bestätigung; der Rest bleibt „noch offen“.
- Der eigene Garten der Nutzerin dient als Probegarten – seine Daten nie ins
  Projekt (Code, Tests, Doku, Commits).

## Entscheidungen Schritt 4 (Nutzerin, 24.12.2026)
- F1 ja: sichere Rasenflächen dürfen über „Alle übernehmen“ in den Plan.
- F2 ja: Terrasse, Weg, Stellplatz und Pool werden vorgeschlagen, jede einzeln.
- F4: Rasen und Wege werden auf dem aktuellen Luftbild geprüft (Bäume, Hecken,
  Gartenhäuser weiter auf dem Sommerbild).
- F3 ja: eigener Garten als Probegarten.
- F5 (Reihenfolge, nicht gefragt): Oberfläche bauen, veröffentlichen erst nach
  den Proben am echten Dienst.
- Wichtige Ergebnisse der Bauplan-Prüfung: Die Höhe am Tipp darf den Zauberstab
  nie sperren (Pool, Einfahrt, Terrasse – im Höhenmodell stand dort ein Zelt
  oder Auto); Teil A (Bäume …) wartet nicht auf das Infrarotbild, Teil B „Rasen
  und Wege“ ist ein eigener Schritt für „Rückgängig“; Grenze nach Bildpunkten
  (400.000, etwa 95 × 95 m) statt nach Seitenlänge; Zauberstab rechnet in einem
  Fenster von 60 × 60 m; Infrarot- und Farbbild mit demselben Rahmen holen und
  prüfen, ob sie übereinanderliegen (schon 0,1 m Versatz lässt den Zauberstab
  überlaufen); höchstens 24 Ecken, sonst teilen (Formänderung höchstens 3 %);
  Statuszeile kurz „Rasen und Wege · 1 von 3“; das Flugdatum muss an den Editor;
  ein von Hand eingeschaltetes Sommerbild nimmt die Karte für Teil B weg;
  fehlendes Flugdatum ist nicht der Stand der Höhen; die Tasten +/− zoomen auch
  die Karte; Pool innerhalb einer gezeichneten Terrasse bedenken.
- Gemessen (öffentlicher Beispiel-Block Coesfeld): 19 Gärten, 39 Rasenflächen
  mit 2.154 m², 45 befestigte Flächen mit 1.413 m²; Rechenzeit 3–118 ms je
  Garten, Zauberstab im Fenster rund 21 ms je Tipp; Bilddaten etwa 0,3–0,4 MB
  je Garten, nur auf Knopfdruck.

## Schritt 3 – Umfang (abgestimmt)
- „Plan ansehen“ für jeden gespeicherten Garten: Skizze/Sauber umschaltbar,
  Legende, Maßstab, Nordpfeil, einfache Etiketten, am Handy zoombar, Steckbrief
  beim Antippen. Nur zum Ansehen, Speicherformat 5 bleibt.
- Der Zeichen-Code der Testseite wird ein Baustein der App und liest dieselben
  Objekte wie der Editor. Buntstift-Technik und Handschrift werden mit der App
  ausgeliefert, ohne fremde Server.
- Einbau nach Schritt 2 und nicht gleichzeitig mit Schritt 4 (beide ändern
  editor.js und main.js).

## Erkennung Runde 2 – Funde der Nachprüfung (Code-Prüfung, 24.12.)
Erledigt am 24.12. (Neuaufbau Stufe 1b, auf claude/wip-schritt2 6347d3d): Fund 1 und 2
in erkennung.js behoben (Carports/Autos 0 von 144; 540 Gärten ohne Baum wie vor der
Brücke), Fund 3 nur im Test (Code war richtig). Restschwäche: ein 4 m langer Carport
direkt hinter dem Baum kommt unter Messrauschen in etwa 1 von 20 Läufen noch in Runde 1.
Die ursprünglichen Funde:
1. hoch – Der Zweifel-Anteil einer Fortsetzung hinter dem Baum zählt den Keim
   dahinter mit: Carport-Kante oder niedriges Auto zwischen Baum und weiterer
   Hecke landen in Runde 1 (39 von 144 künstlichen Fällen). Geprüfter Vorschlag:
   Liegen vor dem ersten Keim mehr als 1 m undeutliche Glieder mehr als 1 m
   hinter dem Kronenende, ist die Fortsetzung zweifelhaft (Carport 39 → 0,
   Auto 6 → 0, alle Tests grün, echte Gärten unverändert).
2. mittel – Die gemessene Länge zieht auch gewöhnliche Lücken ab (schräger
   Abstand über 2,5 m): Hecken ganz ohne Baum fallen aus Runde 1 (17 von 76
   Fällen). Vorschlag: Abstand entlang der Seite messen.
3. mittel – Der Test „Kronenrand eines Nachbarbaums“ ist blind: Seine Kronen
   beginnen erst am Heckenende; der Fehler tritt auf, wenn die Krone das Ende
   überdeckt (Versatz −1,5 m).

## Geodienste
- Seit 23.12.2026 gegen 11:20 UTC sperren www.wfs.nrw.de und www.wms.nrw.de
  den Zugang aus der Cloud-Arbeitsumgebung (Verbindungsaufbau bricht ab). Bei
  der Nutzerin laden Luftbild und Flurstück (bestätigt am 24.12.).

## Arbeitsweise seit dem Neustart
- Zwischenstände nach jeder Stufe eines Ablaufs auf Sicherungszweige pushen.

## Laufende Neuaufbauten (24.12., ab ca. 09:45 Uhr)
- Schritt 2: Zweig arbeit-ist2-neu (Basis 2d71b6e = Stand von Schritt 2 + Erkennung
  Runde 2 + veröffentlichter Nachtrag, gesichert als claude/ist-zustand-2-neu);
  Zwischenstände nach jeder Stufe auf claude/wip-schritt2.
- Schritt 3: Entwürfe in entwurf-schritt3/, Zwischenstände auf claude/wip-schritt3.
- Schritt 4: Bauplan und Rechenteile, Zwischenstände auf claude/wip-schritt4.
- Die Ablauf-Skripte (Aufträge an die Agenten) liegen in ablaeufe/ – nach einem
  erneuten Neustart damit von den Zwischenständen aus weitermachen.

## Stand 24.12., 11:30 UTC (nach der Nutzungsgrenze wieder aufgenommen)
- Schritt 2 (claude/wip-schritt2): Kataster-Nachbau für die Browser-Tests + Erkennungs-Funde
  (6347d3d; ablauf 32/32, feinheiten 40/40, gaerten 114/114, rasen-bilanz 136/136 im Nachbau),
  B7 Nachbarbaum (ad1b42d; zeichnen 420/420). B8 Prüf-Karte war mitten in der Arbeit,
  Teilstand gesichert auf claude/wip-schritt2-teilstand (8543946) – läuft weiter, danach B9
  und Abschluss. Browser-Tests mit KATASTER=nachbau starten.
- Schritt 3 (claude/wip-schritt3): drei Entwürfe (81235d3), Bauplan (749256a). Prüfung:
  15 Funde, keiner „hoch“ (gesichert auf claude/wip-schritt3-teilstand, 84de1fb).
  Nachbessern läuft. Klickbare Vorschau als privates Artefakt „Grünriss – Vorschau der
  Planansicht“ (Slug 25b54e55-b617-4d87-8210-524c7f4808e9). Fragen an die Nutzerin:
  Nachbarhäuser auf dem Blatt (Empfehlung: erst ohne), Teilen/Drucken (Empfehlung:
  später als PDF), Durchmesser „Ø“ oder „⌀“ (Schriften haben kein „⌀“).
- Schritt 4 (claude/wip-schritt4): Bauplan (a364775), C1 analysebild.js + C4 umriss.js
  (18ab793). C2+C3 war mitten in der Arbeit, Teilstand auf claude/wip-schritt4-teilstand
  (ef5cd4a) – läuft weiter, danach C5+C6, zwei Prüfungen, Behebung.
- 12:00 UTC: Schritt 3 Vorbereitung abgeschlossen (Bauplan nach Prüfung: b19dd3e, 11 Funde
  übernommen, 4 angepasst). Neue Fragen: F3 „Ø“ überall (Empfehlung ja; der Nutzerin schon
  als eigene Entscheidung „Ø“ mitgeteilt), F4 Testseite auf der Live-Adresse für die
  Zurück-Wischgeste (Empfehlung ja – noch fragen). Bau D1–D7 (nur neue Dateien) läuft als
  Ablauf schritt3-bausteine-d, Zwischenstände auf claude/wip-schritt3.
- Entscheidung der Nutzerin (24.12.): Empfehlungen für Schritt 3 übernommen – F1 Häuser der
  Nachbarn erst ohne (später als kleiner Nachtrag möglich), F2 Teilen/Drucken später als eigener
  Schritt (PDF, A4, Titelfeld, fester Maßstab). F3 „Ø“ überall: als eigene Entscheidung mitgeteilt,
  kein Widerspruch. F4 (Testseite auf der Live-Adresse) noch fragen, wenn die Vorschau D7 da ist.

## Stand 24.12., 15:50 UTC
- Schritt 2 fertig neu gebaut (claude/wip-schritt2 = 277068d): B7 Nachbarbaum, B8 Prüf-Karte
  (src/pruefung.js, src/vorschlagkarte.js), B9 Anbindung „Automatisch erfassen/ergänzen“ mit
  Höhenmodell, Doku, alle Tests im Nachbau grün (npm test 1168/1168; Browser: ablauf 32,
  feinheiten 41, gaerten 114, rasen-bilanz 136, vorschlaege 136, zeichnen 420, inselspiel 35,
  zuzweit 43, zuzweit-verbindung 26, grundriss3d 63). Live ist Vorfahr (schneller Vorlauf möglich).
- Bewusste Änderung an Schritt 1, der Nutzerin beim Veröffentlichen sagen: Nach „Automatisch
  erfassen“ nennt die Leiste nicht mehr die Gebäudearten und rät nicht mehr zu „Rasen“.
- Läuft: Prüfung vor dem Veröffentlichen (Ablauf schritt2-pruefung, ablaeufe/schritt2-pruefung.js,
  Lauf wf_bcdd21d6-2f3; vier Blickwinkel + Gegenprüfung, dann Behebung → claude/wip-schritt2).
  Danach: auf den Live-Zweig (schneller Vorlauf), Bescheid geben, was neu ist und was am iPhone
  auszuprobieren ist. Probe am echten Dienst (KATASTER=echt) nachholen, sobald erreichbar.
- Geodienste: auch um 14:05 UTC noch gesperrt; nächste Prüfung 20:10 UTC (geplante Nachricht).
- Schritt 4, C11: Vorschlag an die Nutzerin – vorübergehende Hol-Seite auf der Live-Adresse für
  echte Luftbilder zweier öffentlicher Orte (Coesfelder Block, Münster-Roxel), optional der
  eigene Garten (nur in der Sitzung). Antwort steht aus – vorher nichts bauen.
- 16:00 UTC: Schritt 4, Rechen-Bausteine C1–C6 fertig, zweifach geprüft (23 Funde), behoben:
  claude/wip-schritt4 = 0257604 (npm test 16 Dateien grün; Bericht entwurf-schritt4/behebung.md).
  Bauplan ergänzt (1.4, 2.7, C7–C10). Für den Einbau (C7/C8) wichtig: flaechenvorschlaege.js hat
  jetzt dieselbe Schnittstelle wie vorschlaege.js; pruefung.js und vorschlagkarte.js müssen den
  Baustein als Parameter bekommen; Sommerbild während Teil B sperren (pruefungBeginnt({sommerbild:false})).
  Frage an die Nutzerin VOR C8/C9 (Bauplan Abschnitt 7, Frage 1): Rasen in vielen Stücken – (a) so
  lassen, (b) Rasen geht unter Terrasse/Weg/Pool durch, Beete ausgespart, (c) statt Stücken
  „Restfläche als Rasen“ anbieten. Noch nicht gefragt (erst, wenn C8 ansteht).
- 16:40 UTC: Nutzungsgrenze ab etwa 16:15 (Rücksetzung 16:20). Fortgesetzt mit denselben Lauf-IDs:
  Prüfung Schritt 2 (wf_bcdd21d6-2f3; Prüf-Karte aus dem Zwischenspeicher, drei Prüfer neu) und
  Schritt 3 (wf_b57aee64-7ff; D1–D6 fertig – claude/wip-schritt3 = dc188d0 –, Prüfung, Behebung, D7 neu).
  Frage zur Hol-Seite weiter offen (die Nutzerin schrieb nur „Weiter geht's“).
- 16:55 UTC: Die Nutzerin hat der Hol-Seite zugestimmt („Klar“ auf die Frage, ob die Testseite
  vorübergehend auf der Live-Adresse liegen darf). Bau läuft: Ablauf hol-seite-luftbilder
  (ablaeufe/hol-seite-luftbilder.js, Lauf wf_1d6ca79d-0f0), Arbeitskopie ${S}/hol (Zweig
  arbeit-hol-seite, Basis Live 8616852), Zwischenstände auf claude/wip-hol-seite. Seite:
  public/luftbild-holen.html (Coesfelder Block A, Münster-Roxel über einer Kilometerlinie,
  freiwillig der eigene Garten in einer GETRENNTEN Datei ohne Namen/Adresse/Kennzeichen).
  Danach: auf den Live-Zweig, Link und Anleitung an die Nutzerin; die Datei der Nutzerin mit
  werkstatt-hol/auspacken.py auspacken – eigener Garten nur nach eigener-garten/ (chmod 700).
  Nach C11/C12 die Seite wieder entfernen. Achtung: Schritt 2 muss danach auf den neuen
  Live-Stand gesetzt werden (kein schneller Vorlauf mehr).

## Stand 24.12., abends
- Schritt 2: Prüfung fertig (29 Funde, 2 widerlegt), Behebung 2ff8ef5 auf
  claude/wip-schritt2; npm test 1198 grün; voller Browser-Lauf im Nachbau
  läuft vor dem Veröffentlichen. Bewusst geändert (der Nutzerin sagen): ein
  kleiner eigener Baum unter einer Nachbarkrone lässt den Nachbarbaum-
  Vorschlag stehen (nur ein Baum über dem Stamm macht ihn überflüssig).
- Hol-Seite für Luftbilder: live seit 967ae44 (public/luftbild-holen.html,
  Texte in Du-Form). Nach der Abstimmung (C11) wieder entfernen.
- Schritt 3: D1–D7 fertig und geprüft (cf2a3b9 auf claude/wip-schritt3);
  Vorschau als privates Artefakt „Grünriss – Planansicht zum Testen“
  (2d41df42-…). Frage F4 (Vorschau auf der Live-Adresse für die
  Zurück-Wischgeste) gestellt.
- Schritt 2 LIVE seit 7ba524f (Zusammenführung von 2ff8ef5 mit der Hol-Seite;
  alle Tests im Nachbau grün, gebaute Fassung im Rauchtest ohne Fehler,
  Deploy erfolgreich). Erster Lauf an den echten Diensten macht die Nutzerin.
  Noch offen aus der Prüfung: Kataster COUNT=500 (bei der Probe am echten
  Dienst nachholen), Hecken-Etikett am Rand, Teillücken im Höhenbild,
  iPhone SE quer.

## Rückmeldung der Nutzerin (24.12., abends)
- Schritt 2 live getestet: „klappt sehr gut und ist nutzerfreundlich“; sie hat
  ihren Garten vollständig eingegeben.
- Hol-Seite: öffentliche Orte erfolgreich geholt (23/23 Anfragen 200, CORS ja,
  Bildpunkte am iPhone gleich, Farb-/Infrarotbild decken sich bitgenau).
  Flugdaten: Coesfeld 07.04.2026, Roxel 27.02.2026 (Winter: „kaum-gruen“,
  feste Schwelle, befestigt 0 – Abstimmung C11!). Rechenzeit am iPhone:
  193 ms (199 k Bildpunkte) bzw. 356 ms (384 k), Zauberstab 7–13 ms.
  Bereinigte Daten (Lagebezeichnungen geleert): werkstatt-hol/eingang-1/
  oeffentlich-bereinigt/ (nur Scratchpad; für tests/daten/luftbild/ in ist4).
- Häkchen „Auch meinen Garten holen“ ging nicht: vermutlich Seite in Safari,
  Gärten in der Ansicht der Claude-App. Behebung läuft (Hinweis „auf demselben
  Weg öffnen“ + „Garten aus Datei wählen“) – Workflow wf_235e119a-288.
- Vorschau Planansicht: „beim Zoomen und Bewegen extrem verruckelt“, Antippen
  mit leichtem Verzug. Ursache vermutlich SVG-Filter (feTurbulence/
  feDisplacementMap, mix-blend-mode) + Nachzeichnen im Zug. Behebung läuft
  (gleicher Workflow). Danach muss die Änderung in den Einbau (ist3e).
- F4: ja – Vorschau darf vorübergehend auf die Live-Adresse (nach der
  Behebung des Ruckelns).

## Stand 25.12., 00:40 UTC
- Planansicht flüssig: b0838e5 + 017196e (Code) und be8dc14 (Vorschau mit
  Punkt 9 „Zurück wischen“) auf claude/wip-schritt3. Körnung „kachel“ statt
  SVG-Filter, Kulisse 240 px (dicht 120), Nachzeichnen erst nach drei
  Vierteln der Kulisse, Steckbrief vor dem Neuzeichnen. Offen (Geschmack):
  Buntstift von Nahem glatter – Nutzerin fragen, falls es ihr auffällt.
- LIVE seit 8793c09 (Deploy 51693752113 grün): public/planansicht-test.html
  (vorübergehend, F4) und die Hol-Seite mit „Garten aus Datei wählen“
  (68c8651 + 1bf2394). Artefakt „Grünriss – Planansicht zum Testen“
  aktualisiert (gleiche Datei).
- Einbau Schritt 3 (wf_50a4a59a-564, ist3e) läuft noch (Prüfung). Danach:
  b0838e5 + 017196e per cherry-pick in ist3e (Konflikt planansicht.js:
  beide Teile behalten; P18-Kommentar; vorschau-d7 weglassen), Tests,
  planansicht-test.html wieder entfernen, live.
- C11 läuft (wf_9102a2da-81c, ist4): Daten nach tests/daten/luftbild/,
  Wahrheit von Hand (Coesfeld, Roxel), Abstimmung, Frage 2, Tests, Prüfung.
  Frage 1 (Rasen in Stücken) danach mit echten Zahlen stellen.

## Stand 25.12., 04:30 UTC

- C11 fertig (wf_9102a2da-81c, 7 Agenten; claude/wip-schritt4 = b513639):
  echte Luftbilder Coesfeld (Flug 07.04.2026) und Roxel (27.02.2026),
  Wahrheit von Hand, STANDARD abgestimmt, zwei Prüfungen, 21 von 22 Funden
  behoben (df9f61c). Roxel: 41 falsche Rasen (alle im Winterschatten) → 0;
  neue Regel rasenInfrarot (NDVI nach Abzug des Dunkelwerts), zweiGruppen
  statt harter Trennschärfe-Klippe, Rückfall im Frühjahr 0,15, Boden-Regel
  unter Kronen nur für Rasen/Beet. luftbild-echt.test.mjs 40 Prüfungen.
- Datenschutz-Fund (Prüfung): Vermerke der Wahrheit beschrieben Gegenstände
  in privaten Gärten (Spielsachen, Möbel, Autofarben) – Repo ist öffentlich.
  Selbst behoben (b513639): Vermerke allgemein gefasst, Klassen/Lage
  unverändert, Prüfsummen in QUELLE.md. Alte Fassung steckt noch in der
  Geschichte von claude/wip-schritt4 (ab 90cd4bb) → Schritt 4 beim
  Veröffentlichen ZUSAMMENGEFASST (squash) in den Live-Zweig, die alte
  Fassung nicht mitnehmen; danach fragen, ob der Arbeitszweig weg darf.
- Frage 2 (Randzugabe): mit den Daten nicht zu entscheiden (Unterschied
  < 1 Bildpunkt) – bleibt true, an C12 prüfen. Nicht der Nutzerin vorlegen.
- Frage 1 (Rasen in Stücken) jetzt gestellt, mit echten Zahlen: Coesfelder
  Block 1–11 Stücke je Garten (Median 6); Beispielgarten 8 Stücke, 283 m²
  von 385 m² Rasen; großer Rasen in 5 Stücken. Empfehlung (c) Restfläche als
  Rasen (fängt auch Rasen unter kahlen Kronen auf, den das Frühjahrsbild
  verfehlt: 18 von 43 Punkten). Antwort vor C8/C9 nötig.
- Offen für C12: Rasen unter kahlen Kronen, Zauberstab läuft an Wegen über
  (Schattenmodell), Pool mit Infrarot, Rechenzeit iPhone (erkenneFlaechen
  181 ms > 150, form 17–106 ms > 15 → Worker in C8).
- Schritt 3 Endrunde (wf_2cc2a8cd-297): zusammenführen fertig (Kopf
  feb7390), Prüfen läuft (tests:gesamt, pruef:zusammenspiel).

## Stand 25.12., 05:40 UTC – Nutzerin will Tempo („gerne parallel“, setzt ihr Limit zurück)

- Frage 1 beantwortet: „Rasen in Stücken“ (a) → Bauplan F6 (5e3e66c).
- Schritt 3 LIVE seit 05:21 UTC: feb7390 (Vorspulen von 8793c09), Deploy
  51731106959 ok. Endrunde wf_2cc2a8cd-297 läuft weiter (pruef:leistung,
  dann beheben) – 9 Funde des Zusammenspiels, alle niedrig; was kommt, als
  Update vorspulen (Basis feb7390).
- Schritt 4 Einbau läuft: w4w4oobms / wf_0c6623a0-ab5 (C7 → C8 || C9 →
  Zusammenführen + C10 → 2 Prüfungen → Beheben), Arbeitskopie ist4e,
  Zweige claude/wip-schritt4-einbau(-c8/-c9), Ports 5390–5399. Bausteine als
  KOPIE aus 5e3e66c (keine Geschichte von wip-schritt4 → alte Vermerke
  bleiben draußen). Probelauf vorab: nur package.json-Testzeile (Vereinigung)
  und DomParserErsatz in tests/luftbild-echt.mjs (documentElement/localName,
  parsererror) – sonst Node grün. NICHT veröffentlichen vor C12 (F5).
- Schritt 5 Vorbereitung läuft: wbhigdafa / wf_72619d27-9cd (Recherche
  Sonne/Boden/Nutzen/Einbau → Entwurf, Fragen, Bauplan, Proben → 2
  Prüfungen → Überarbeiten), Arbeitskopie ist5, Zweig claude/wip-schritt5.
  Keine Anfragen an NRW-Dienste (nur Doku); Proben später per Hol-Seite.
- C12 wartet auf die Datei der Hol-Seite (eigener Garten) → nur nach
  SP/eigener-garten/.

## Stand 25.12., 06:30 UTC – C12 Probegarten

- Eigener Garten der Nutzerin: auf dem Luftbild vom 08.03.2024 eine Baustelle
  → als Probe ungeeignet (Vorschläge passen dort erst mit neuem Luftbild).
- Ersatz: Nachbargarten (sie hat Terrasse, Beete, Bäume selbst gezeichnet).
  Daten nur in SP/eigener-garten/c12/nachbar/ (die .json mit Adresse kam mit –
  nicht benutzen, nur bericht.json der Hol-Seite). Skripte privat in
  SP/eigener-garten/c12/werk/ (c12.mjs --ordner, vergleich.mjs, rest.mjs,
  zauber-vorn.mjs, rendern.cjs).
- Ergebnis „Automatisch ergänzen“ (10 Vorschläge): Terrasse erkannt (IoU 0,69,
  entfällt als schon im Plan), Rasen richtig, aber 24 m² ins gezeichnete Beet;
  4 falsche Wege/Terrassen zu 89–98 % im Beet (kahle Erde im Winter); vorn
  laut Nutzerin alles gepflastert (Stellplatz+Weg): Teil B fand ~38 m², ~30 m²
  fehlen – dort ALLES „ueberBoden“ (nDOM 15.05.2022, vermutlich Autos), halb
  im Schatten; Zauberstab dort 40 → 62 m² mit „Größer“.
- Läuft: wjvtgvs98 / wf_44ab2c5c-a81 – Regel B1 (Beet deckt Befestigtes ab)
  und B2 (Option „bekannt“: Gezeichnetes nicht noch einmal erkennen) in ist4
  (claude/wip-schritt4). Danach #61 Auto-Regel (Autos im nDOM auf Pflaster →
  Pflaster; messen an Coesfeld F04 / Roxel Parkhof). Dann B1/B2/Auto in den
  Einbau (claude/wip-schritt4-einbau) übernehmen, Aufruf von „bekannt“ im
  Worker verdrahten, alle Tests, VERÖFFENTLICHEN (F5 dann erfüllt) –
  Nutzerin: „mach weiter und sag Bescheid, wenn es live ist“.

## Stand 25.12., 06:45 UTC – „Turbo“ (Nutzerin: noch mehr parallel)

Laufen gleichzeitig (7):
- wln7utn34 / wf_2cc2a8cd-297 – Schritt 3 Endrunde (beheben) → Update live.
- w4w4oobms / wf_0c6623a0-ab5 – Schritt 4 Einbau (C8 || C9 …).
- wbhigdafa / wf_72619d27-9cd – Schritt 5 vorbereiten (Prüfungen) → danach
  sofort Bausteine S1–S6 („Jetzt: nur neue Dateien“) bauen lassen.
- wjvtgvs98 / wf_44ab2c5c-a81 – C12 Beet-Regeln B1/B2 (ist4, wip-schritt4).
- wgevg4ncb / wf_89ebb62f-45a – C12 Auto-Regel (ist4-auto, wip-schritt4-auto)
  → danach mit B1/B2 zusammenführen, dann in den Einbau.
- w0fv54l1p / wf_23b8353f-b56 – Lücke 4 Handy-Bedienung vorbereiten
  (ist-l4, wip-luecke4, Ports 5401–5404).
- w43p6hy77 / wf_edabea18-4a2 – Bewässerung vorbereiten (ist-bw,
  wip-bewaesserung).
Fragen an die Nutzerin danach GEBÜNDELT stellen (Schritt 5, Lücke 4,
Bewässerung).

## Stand 25.12., 08:15 UTC

- Schritt 5 vorbereitet (wbhigdafa fertig): claude/wip-schritt5 = 8d72f95,
  Fragen F1–F6 (Empfehlung überall a) – noch NICHT gestellt, gebündelt mit
  Lücke 4 und Bewässerung. F6: Hol-Seite standort-holen.html auf die
  Live-Adresse nur mit Zustimmung.
- Bausteine S1–S6 laufen: w3yw6pfds / wf_aee3adfd-9c3 (ist5, ist5-b,
  werkstatt5; Ports 5411–5414), nur neue Dateien, nichts veröffentlichen.
- Stand der übrigen: Schritt 3 Endrunde „beheben“; Schritt 4 C8/C9 laufen;
  Beet-Regeln „beheben“; Auto-Regel „bauen“; Lücke 4 „messen“; Bewässerung
  „entwurf“.

## Stand 25.12., 09:00 UTC

- Schritt 3 Update LIVE: dcb030e (7 kleine Behebungen; A12 nur unter Last
  rot, allein grün). Frage an die Nutzerin offen: läuft „Plan ansehen“ am
  iPhone flüssig? → dann Testseite planansicht-test.html entfernen.
- C12 Beet-Regeln fertig: 30165f9 (ist4). Am Nachbargarten privat geprüft:
  10 → 6 Vorschläge, kein falscher mehr. Übernahme in den Einbau läuft:
  wc6n8p480 / wf_0a49d958-b8a → claude/wip-schritt4-einbau-c12 (Basis C8
  790f9a7, Arbeitskopie ist4e-c12).
- C12 Auto-Regel gebaut (0f2aa00, Prüfung läuft): Nachbargarten Stellplatz
  27 → 41 m², ABER Terrasse zerfällt in 5 Teile: ringsum von Pflaster
  umgebene Erhebung 4,3 × 4 m, Median 2,25 m (Sommer 2022, Schirm/Pavillon;
  Nutzerin hat dort „Gartenhaus“ mit „Gibt es nicht“ beantwortet). Die neue
  Höhengrenze der Loch-Füllung zurücknehmen: ein ganz von Befestigtem
  umschlossenes Loch wie bisher füllen (steht dort doch ein Schuppen, liegt
  er im Plan über der Terrasse). Mit künstlichem Fall prüfen.
- Schritt 4 Einbau: C7, C8, C9 fertig, Zusammenführen läuft seit 08:41
  (ist4e). PLAN: Sobald es fertig ist (Wächter bi9tn59ch), Ablauf
  w4w4oobms anhalten, C12-Zweig(e) in ist4e mischen, Prüf- und
  Behebe-Aufträge im Skript um C12 ergänzen, mit resumeFromRunId fortsetzen
  – so prüfen die Prüfer C12 mit, und der letzte Testlauf reicht einmal.
- C8 offen für später: Teil B geht verloren, wenn Safari neu lädt, während
  Teil A geprüft wird.

## Stand 25.12., 09:50 UTC

- Nutzerin: „Zoomen klappt super“ → Testseite planansicht-test.html mit der
  Veröffentlichung von Schritt 4 entfernen (#64).
- Nutzerin: Hecken sind nur ein Strich → läuft: wbwiyxlv0 / wf_0173dc49-fe3
  (ist-hecke, claude/wip-hecke, Basis live dcb030e). Antwort „Ja, als Grün
  mitzählen“ → Bilanz: sobald „bauen“ fertig ist (Wächter bu51dlkpw), Ablauf
  anhalten und mit scripts/hecken-breite-mit-bilanz.js +
  resumeFromRunId wf_0173dc49-fe3 fortsetzen. Danach eigenes Update live.
- Beet-Regeln im Einbau fertig: claude/wip-schritt4-einbau-c12 = 1342e7d
  (probeweise ohne Konflikt in ist4e gemischt). Sätze für CLAUDE.md stehen
  im Ergebnis von wc6n8p480 (Feld claude_md).
- Auto-Regel: Prüfung fand 1 hoch (kahle Sträucher im Winter = Auto), 3
  mittel (u. a. Schirm/Pavillon-Loch) → „beheben“ läuft (wf_89ebb62f-45a);
  danach als Patch in ist4e-c12, dann alles in ist4e.

## Stand 25.12., 13:25 UTC

- 10:06 UTC: Nutzungsgrenze, fünf Agenten abgebrochen; 12:40 zurückgesetzt,
  Nutzerin: „Dann geht's jetzt weiter.“ Ungesicherte Arbeitsstände sind als
  Commit-Objekte abgelegt (teilstand-*.txt im Arbeitsordner).
- LEHRE: höchstens drei Abläufe zugleich; was die Nutzerin sieht (Hecken,
  Schritt 4), geht vor Schritt 5 und Entwürfen. Agenten sichern früh.
- Schritt 4: Einbau samt Beet-Regeln = claude/wip-schritt4-einbau 96d022b
  (23 Node-Tests grün, rasenwege 79/79, zauberstab-bedienung 141/141; davor
  auf f34a405 alle 13 Browser-Tests grün). Beschreibung in CLAUDE.md ergänzt.
- Laufend:
  - wwu4bbdr5 / wf_9e4c4c5f-0c5 – Hecken: Breite abschließen (Zwischenstand
    6d48857, ist-hecke) + Fläche als Grün (claude/wip-hecke-bilanz),
    Prüfungen, alle Tests → danach EIGENES Update live (Basis dcb030e).
  - w5nnah6am / wf_01779980-770 – Schritt 4: Auto-Regel fertig + als
    claude/wip-schritt4-einbau-auto in den Einbau; zwei Prüfungen von 96d022b
    mit Gegenprüfung. Veröffentlicht nichts.
  - ein Agent schließt den Entwurf Lücke 4 ab (claude/wip-luecke4).
- DANACH für Schritt 4 (Behebe-Runde, noch zu starten): Auto-Zweig und den
  neuen Live-Stand (Hecken) in ist4e einmischen – Konflikt in editor.js
  erwartet –, Funde beheben, planansicht-test.html entfernen (#64) samt
  Lizenzliste, alle Tests, Hol-Seiten-Test; dann Probe am Nachbargarten
  (nur ich), Privatsphäre-Prüfung, live. Später luftbild-holen.html weg.
- Schritt 5 (wf_aee3adfd-9c3) erst fortsetzen, wenn die Hecken live sind:
  S1–S3 = b858594, S5 = f4cb081, S4 angefangen (src/sonnenkarte.js
  ungesichert in ist5, Sicherung 6f35173), S6 offen.
- Fragen an die Nutzerin gebündelt: Schritt 5 F1–F6, Lücke 4 F1–F5,
  Bewässerung F1–F6.

## Stand 25.12., 14:20 UTC

- Lücke 4: Entwurf, Bauplan, Vorschau und Fragen fertig – claude/wip-luecke4
  27261a7 (26 von 26 Funden behoben). Fragen gebündelt stellen, bauen erst
  nach Schritt 4.
- FÜR DIE BEHEBE-RUNDE VON SCHRITT 4 (zusätzlich zu den Funden der Prüfung):
  das Grundstück wird hochkant kleiner eingepasst als live – iPhone 13 in
  Safari (390 × 664) 304 × 230 → 278 × 210, SE 2./3. Generation 308 × 233 →
  282 × 212. Grund: platzFuerLeiste misst die Doppelsätze nach der Suche mit
  (HINWEISE_NACH_SUCHE, bis 211 Zeichen). Entscheidung: Es soll so groß
  bleiben wie live – Doppelsätze kürzen, nicht das Grundstück.
- Einmischen der Hecken in Schritt 4 probiert: Konflikte nur in editor.js
  (zwei Stellen, beide Seiten behalten) und CLAUDE.md.

## Stand 25.12., 15:30 UTC
- Hecken in echter Breite samt Fläche als Grün: zusammengeführt und Funde
  behoben (claude/wip-hecke, Kopf b99a8e0); letzter Testlauf läuft. Danach
  sofort live (eigenes Update vor Schritt 4).
- Abnahme-Prüfung von Schritt 4 fertig (Einbau 96d022b, dazu Auto-Regel
  d56a494): 14 Funde bestätigt, keiner „hoch“ im Ablauf; die Auto-Regel machte
  aus Gegenständen auf dem Rasen eine Terrasse (A0). Behebung läuft in vier
  Strängen (Abläufe, Bedienung, Einpassen und Tempo, Auto-Regel), danach
  Zusammenführen mit den Hecken, Prüfung, alle Tests (Ablauf
  „schritt4-behebung-abschluss“, wf_d639cc2b-9ea). Zweige:
  claude/wip-schritt4-einbau, …-bedienung, …-tempo, …-einbau-auto.
- Eigene Entscheidungen (technisch, nicht gefragt):
  - Der fertige Teil B wird mitgespeichert, während er auf Teil A wartet.
  - Hochkant darf das Grundstück nicht kleiner eingepasst werden als live;
    dafür werden Doppelsätze nach der Suche kürzer.
  - Auto-Regel nur, wenn ringsum Pflaster liegt (Ring 0,6–1,2 m); was die
    Höhen-Suche als Hecke oder Baum kennt, ist kein Auto. Im Zweifel lieber
    ein Loch in der Einfahrt als eine falsche Terrasse.
  - Ein Auto genau in Nord-Süd- oder Ost-West-Richtung bleibt je nach Lage ein
    Loch: bekannte Grenze, wird nicht weiter verfolgt.
- Merkpunkte für Lücke 4 (Handy-Bedienung):
  - Bricht der Browser eine Berührung auf einem Griff ab (touchcancel), bewegt
    der nächste Zug über die Karte den Griff (schon live).
  - Vorlese-Programme: die Hinweise der Leiste und der Stand der Prüfung
    werden nicht angesagt, die Umschalter haben kein aria-pressed (F13).
  - Test zeichnen, H13: Doppeltipp mit eigenen Zeitstempeln, sonst wackelt er
    unter Last.
- Schritt 5: S1–S3 und S5 fertig, S4 angefangen; geht weiter, sobald die
  Hecken live sind und die Maschine Luft hat.
- Geodienste: 7. Versuch 14:12 UTC weiter gesperrt, nächster 20:14 UTC,
  längstens bis 27.12.

## Stand 25.12., 15:55 UTC
- LIVE (b99a8e0): Hecken in echter Breite mit Griff zum Einstellen, ihre Fläche
  zählt als Grün. Alle Tests grün (zuzweit wackelte einmal unter Last, allein
  43 von 43).
- Schritt 5: Bausteine laufen weiter (wf_aee3adfd-9c3 wieder aufgenommen; S4,
  dann S6, Prüfungen, Behebung). Die Hol-Seite standort-holen.html wird nur
  gebaut, nicht veröffentlicht – dafür erst die Nutzerin fragen (F6).
- Als Nächstes live: Schritt 4 (Rasen, Wege, Zauberstab), dann die gebündelten
  Fragen zu Handy-Bedienung, Sonne/Boden und Bewässerung.

## Stand 25.12., 20:00 UTC
- LIVE (6c6a24e, Lauf 51839727369): Fahrplan-Schritt 4 – Rasen und Wege aus dem
  Luftbild, Zauberstab. Die Testseite der Planansicht ist weg. Abnahme mit
  vier Strängen, zwei unabhängigen Prüfungen und einer Schlussrunde; auf dem
  Endstand alle 23 Node-Tests und alle 13 Browser-Tests grün (gaerten einmal
  114 von 115 neben drei Gruppen, allein 115 von 115). Zusätzlich gegen die
  gebaute Fassung unter /App-Gartenplanung/: rasenwege 140 von 140,
  zauberstab-bedienung 163 von 163. Privater Gegencheck: wie erwartet.
- Bekannte Grenzen stehen in CLAUDE.md („Ehrliche Grenzen“). Bewusst nicht
  geändert: Ein verworfener Rasen kann im Winterbild in Teilen noch einmal
  kommen (bräuchte den Umriss je Antwort im Speicher).
- Noch zu tun nach der Rückmeldung der Nutzerin: public/luftbild-holen.html
  entfernen. Der Doppeltipp-Test in gaerten (N Handy) und vorschlaege DS2
  wackeln unter Last – feste Zeitstempel (page.doppeltipp) helfen.
- CLAUDE.md ist sehr lang geworden (wird in jeder Sitzung geladen): später die
  Einzelheiten in eigene Dateien unter docs/ auslagern.
- Schritt 5: S1–S6 stehen (ed481cd), Prüfungen und Behebung laufen.
- Als Nächstes: Handy-Bedienung (Lücke 4, Bauplan 27261a7) und Schritt 5
  einbauen – die Fragen dazu gehen jetzt an die Nutzerin.

## Stand 25.12., 20:30 UTC
- Frage an die Nutzerin gestellt (20:05 UTC, Antwort offen): Handy-Bedienung
  wie empfohlen bauen (F2 a, F3 a) und Sonnenplan wie empfohlen (F1 a, F2 a,
  F3 a, F4 a, F5 a) samt Hol-Seite standort-holen.html vorübergehend auf der
  Live-Adresse (F6 a). Bis dahin beides NICHT bauen und nichts davon
  veröffentlichen. Noch nicht gefragt: Lücke 4 F1/F5 (womit und wie benutzt),
  F4 (Vorschau als Testseite), Bewässerung F1–F6.
- Läuft unabhängig davon: Ablauf „aufraeumen-vor-den-naechsten-schritten“
  (wibtvz7ka / wf_3c7d1ec1-d93, Skript in ablaeufe/): vier kleine Fehler am
  Live-Stand (ist6k → claude/wip-korrekturen), festere und schnellere Tests
  (ist6t → claude/wip-tests), CLAUDE.md kurz plus docs/ (ist6d →
  claude/wip-doku), Vorher-Messung fürs Handy (ist6m →
  claude/wip-luecke4-bau). Danach selbst prüfen und als kleines Update live.
- Schritt 5: Prüfung „Rechnen“ läuft noch, dann Behebung (wk6dbqpp8 /
  wf_aee3adfd-9c3).
- Geodienste: 8. Versuch 20:14 UTC weiter gesperrt, nächster 26.12. 02:16 UTC
  (trig_01Eu7AaZS1R3vTf93Dq6Swnn), längstens bis 27.12.

## Stand 25.12., 23:05 UTC
- Schritt 5, Bausteine S1–S6: fertig (claude/wip-schritt5 = 91463c6). Zwei
  Prüfungen, 23 Funde, alle behoben, je mit Gegenprobe; npm test dort grün
  (2.076 Prüfungen), Test der Hol-Seite 402/402; Datenschutz-Prüfung über
  alle Dateien und den Verlauf: 0 Treffer. Bauplan 9.8 = Funde, Grenzen,
  „Beim Einbau zu beachten“. Nichts davon ist veröffentlicht.
- Entscheidung (technisch, nicht fragen): Neue Bäume und Hecken aus dem Plan
  werfen in Schritt 5 noch keinen Schatten; Legende und Steckbrief sagen es
  (kommt mit „Was wäre, wenn“). Die Hol-Seite fragt auch den Wohnblock in
  Coesfeld (öffentliche Daten, schon in den Tests) und sagt es offen – beim
  Hinweis auf die Seite der Nutzerin in einem Satz dazusagen.
- Aufräumen läuft (wf_3c7d1ec1-d93); die Antwort der Nutzerin steht aus.
- Sobald die Antwort da ist: (1) Hol-Seite standort-holen.html als eigener
  kleiner Commit auf den dann aktuellen Live-Stand (nur bei „Beides so
  bauen“), (2) Ablauf „Handy-Bedienung bauen“ in ist6m, (3) Ablauf
  „Sonnenplan einbauen“ (S7, S8, S10; Boden S9 erst nach den Proben) in einer
  neuen Kopie. (2) und (3) berühren nur main.js und die Beschreibung
  gemeinsam und können nebeneinander laufen.

## Stand 26.12., 02:25 UTC

- Ablauf „Aufräumen vor den nächsten Schritten“ (wf_3c7d1ec1-d93) läuft weiter – nicht neu starten. Korrekturen (claude/wip-korrekturen, 719140a) und kurze Projektbeschreibung (claude/wip-doku, d0aaea1) sind fertig, die Tests (claude/wip-tests) noch nicht. Danach: Zusammenführen, zwei Prüfungen, Beheben.
- Die Vorher-Messung (Handy, Stufe H0) hatte ein Nutzungslimit am 25.12. um 22:58 UTC unterbrochen; der Ablauf selbst wartet nicht mehr darauf. Derselbe Agent wurde um 02:19 UTC einzeln fortgesetzt. Ergebnis: Abschnitt 13 in entwurf-luecke4/bauplan.md auf claude/wip-luecke4-bau und werkstatt6/messen/bericht.md im Scratchpad.
- Entwürfe der beiden nächsten Bau-Abläufe liegen in ablaeufe/entwuerfe/ (handy-bedienung-bauen.js, sonnenplan-einbauen.js) – Syntax geprüft, NICHT gestartet. Sie warten auf die Antwort zur Frage „Beides so bauen?“. Vor dem Start: Arbeitskopien ist7/ist7t bzw. ist8/ist8t vom dann veröffentlichten Stand anlegen (node_modules kopieren), Werkstatt-Ordner werkstatt7/werkstatt8 anlegen.
- Kleine offene Punkte aus den Korrekturen: Esc beim Zauberstab mit Vorschau, während Rasen und Wege warten – Prüfung beginnt von selbst, die Beschreibung sagt das Gegenteil (Text oder Verhalten angleichen); zwei Kommentare nennen noch „Speicherformat 5“ (planansicht.js, plandaten.js).
- Nächste Prüfung der Dienste: 26.12., 08:18 UTC (10. Versuch).

## Stand 26.12., 09:35 UTC

- **Live: 3286ea6** („Kleine Korrekturen“, veröffentlicht 09:13 UTC): Griffe lösen sich nach Anruf oder Loslassen über einem ausgegrauten Knopf; was hinter einer Vorschau oder „Ändern“ wartet, steht schon im gespeicherten Garten; Lücken in den Höhen werden neu gefragt; Ansagen für Vorlese-Programme; Tests laufen nebeneinander (npm test 90 s, Browser 24 min); kurze Projektbeschreibung mit docs/. Alle 19 Funde der beiden Prüfungen behoben. Vergleich am Rechner mit der Grundlinie: 308 Zustände, 2.084 Rahmen, 0 Bildpunkte Unterschied.
- **Neu gefunden: Die Adresssuche verstieß gegen die Regeln des Adressdienstes** (Vorschläge beim Tippen sind ausdrücklich verboten, höchstens eine Anfrage pro Sekunde). Umbau läuft: Ablauf wf_48f8e9d1-5b1 („adresssuche-regelkonform“), Arbeitskopie ist7s, Zweig claude/wip-adresssuche, Bauplan und Ablauf gesichert unter ablaeufe/adresssuche/. Danach: Datenschutz-Prüfung, veröffentlichen, Bescheid. Ein anderer Dienst (Photon) erlaubt Vorschläge nur für „very occasional searches“ – nur mit Zustimmung der Nutzerin.
- Dabei gleich miterledigt: zwei Kommentare „Speicherformat 5“ und die Prüfung, die nach Esc bei einer Vorschau von selbst begann (K1, K2 im Bauplan).
- **Folge für die Handy-Bedienung (Lücke 4):** Seit dem Umbau geht die Bildschirmtastatur beim Suchen zu. In Abschnitt 13.6 des Bauplans ist „Treffer neben dem Feld“ dann nicht mehr nötig – quer genügt: Treffer unter dem Feld, höchstens so hoch wie der Platz bis 8 über dem unteren Rand (heute fest 320, die Seite lässt sich wegrollen). Das Messwerkzeug (claude/wip-luecke4-bau, handy-messen.cjs, „davor“) muss nach dem Tippen Enter drücken, und die Grundlinie „davor“ ist nach der Veröffentlichung neu zu messen, bevor der Bau beginnt.
- Weiter offen: die Antwort auf „Beides so bauen?“ (Handy-Bedienung und Sonnenplan, dazu die Testseite für Sonne und Boden vorübergehend auf der Live-Adresse). Vorher nichts davon starten.

## Stand 26.12., 13:35 UTC

- **Live: 6572be5** (veröffentlicht 13:23 UTC): Adresssuche nach den Regeln des Adressdienstes. Gesucht wird nur noch mit Enter oder dem grünen Knopf „Suchen“, höchstens eine Anfrage pro Sekunde (gezählt ab der Antwort), dieselbe Adresse nur einmal bis zum Neuladen. Ablauf wf_48f8e9d1-5b1 beendet; zwei Prüfungen, 10 Funde (alle „niedrig“), alle behoben, je mit Gegenprobe. npm test 24 Dateien / 2.443 Prüfungen, Browser-Tests 17 Läufe / 2.402 Prüfungen, beides im ersten Durchgang grün. Neuer Browser-Test `adresssuche` (146 Prüfungen), Helfer tests/adresse.cjs.
- Vergleich am Rechner mit der alten Grundlinie: 80 Rahmen anders, alle vor dem Editor (Hinweis auf weißem Grund, „Meine Gärten“ 6 Bildpunkte tiefer), im Editor keiner.
- Mit veröffentlicht: Nach dem Zauberstab beginnt keine Prüfung mehr von selbst (auch nach Esc mit Vorschau, auch bei Bäumen und Hecken); Kommentare „Speicherformat 6“.
- **Nur am iPhone zu klären** (Nutzerin fragen, wenn sie es ausprobiert hat): Geht die Tastatur beim Suchen zu, heißt ihre Taste „Suchen“, sieht die Trefferliste aus wie vorher?
- **Plan der Handy-Bedienung angepasst** (claude/wip-luecke4-bau, cecfc43): neuer Abschnitt 13.12, er gilt vor 13.6; Messwerkzeug drückt Enter; Grundlinie neu gemessen. Der Entwurf des Ablaufs (ablaeufe/entwuerfe/handy-bedienung-bauen.js) nennt 13.12.
- **Bereit zum Start, sobald die Antwort da ist:** `werkstatt6/vorbereiten-bau.sh 6572be52dc0569684aaa5940c04e20752dc56568 handy|sonne|beides`, dann die Entwürfe mit args {S, BASIS}. Die Testseite für Sonne und Boden nur nach „Beides so bauen“ veröffentlichen.
- Nächste Prüfung der Dienste: 26.12., 14:20 UTC (11. Versuch).

## Stand 27.12., 14:22 UTC

- **Prüfung der Dienste beendet.** Auch der 13. Versuch (27.12., 14:20 UTC) blieb ohne Verbindung; es ist keiner mehr geplant. Die Browser-Tests laufen weiter mit KATASTER=nachbau. Echt gefragt wird erst wieder, wenn es einen Anlass gibt.
- Live unverändert 6572be5. Es läuft nichts im Hintergrund, und es ist nichts mehr von selbst geplant.
- Weiter offen: die Antwort auf „Beides so bauen?“ (Handy-Bedienung, Sonnenplan, Testseite für Sonne und Boden). Vorher nichts davon starten. Bereit liegt alles wie unter „Stand 26.12., 13:35 UTC“ beschrieben.
