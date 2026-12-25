# Bauplan Schritt 4 – Rasen und Wege aus dem Infrarot-Luftbild, Zauberstab

Stand 24.12.2026 · neu gefasst nach dem Datenverlust · **C11 (Abstimmung an
echten Luftbildern) am 25.12.2026 – Ergebnis in Abschnitt 8, die Funde
ihrer Prüfung behoben in 8.9** · **C12 (Probegarten): zwei neue Regeln am
25.12.2026 – 1.6 und 8.10, nach ihrer Prüfung nachgeschärft (Beete am
Pflaster, 8.10)** · Grundlage:
`NOTIZEN-PLANUNG.md` (Abschnitt „Entscheidungen Schritt 4“), `CLAUDE.md` und der
Code auf `claude/wip-schritt4` (2d71b6e: `vorschlaege.js`, `gaerten.js` mit
Format 5, `hoehen.js`, `luftbild.js`, `luftbildzeile.js`, `editor.js`).

---

## 0 Kurz gesagt

- **Was:** Nach „Automatisch erfassen / ergänzen“ schlägt Grünriss zusätzlich
  **Rasen, Terrassen, Wege, Stellplätze und Pools** vor – als **Teil B „Rasen
  und Wege“**, nach Teil A (Bäume, Hecken, Gartenhäuser aus Schritt 2). Dazu
  der **Zauberstab**: Typ wählen, in eine Fläche tippen, Grünriss fährt ihren
  Rand nach; „Kleiner“ / „Größer“, dann „Übernehmen“.
- **Woraus:** das aktuelle Luftbild des Landes – Farbbild `nw_dop_rgb` und
  Infrarotbild `nw_dop_cir` (Dienst `wms_nw_dop`), beide mit genau demselben
  Rahmen als PNG, 0,15 m je Bildpunkt; die Höhen aus Schritt 2 (nDOM); die
  Gebäude aus dem Kataster.
- **Wie:** Rasen = grün im Infrarot (NDVI über einer Schwelle je Garten,
  Otsu über Garten + 15 m Rand) und flach. Befestigt = nicht grün, flach, kein
  Gebäude, kein Schatten, keine kahle Erde. Pool = hellblau, ohne Infrarot.
  Umrisse höchstens 24 Ecken, sonst geteilt.
- **Prüfung wie in Schritt 2:** sichere Rasenflächen in Runde 1 („Alle
  übernehmen“), alles Befestigte und Pools einzeln, höchstens 60 je Garten.
  Statuszeile „Rasen und Wege · 1 von 3“.
- **Jetzt** (die Landesdienste sperren diese Arbeitsumgebung): nur neue
  Dateien, **C1+C4 → C2+C3 → C5+C6**, geprüft an künstlichen Luftbildern mit
  bekannter Wahrheit. **Später:** Einbau C7–C10 (nach Schritt 2, nicht
  gleichzeitig mit Schritt 3), Abstimmung an echten Bildern C11, Probegarten
  C12, Veröffentlichen C13.
- **Alle Schwellen stehen in `STANDARD`** der jeweiligen Datei. Sie waren
  Annahmen aus künstlichen Bildern; in **C11 (25.12.2026)** wurden sie an
  echten Luftbildern zweier öffentlicher Orte mit von Hand gezeichneter
  Wahrheit geprüft und nachgestellt (Coesfeld im April, Münster-Roxel im
  Februar) – Ergebnis, Änderungen und offene Punkte in **Abschnitt 8**. Nur
  zwei Orte und kein zweites Bild zum Gegenprüfen: Die Werte sind an
  denselben Daten eingestellt und geprüft, an denen sie gemessen wurden –
  dazu Abwandlungen der echten Bilder (Helligkeit, Infrarot, Dunst) im
  Test; das echte Halteset ist der Probegarten (C12).

---

## 1 Entscheidungen der Nutzerin

### 1.1 Entscheidungen (verbindlich)

| | Entscheidung | Folge im Bau |
|---|---|---|
| F1 | Sichere Rasenflächen dürfen über „Alle übernehmen“ in den Plan. | `STANDARD.alleUebernehmenRasen = true`; Runde 1 enthält nur Rasen. |
| F2 | Terrasse, Weg, Stellplatz und Pool werden vorgeschlagen – jede einzeln. | `STANDARD.befestigtVorschlagen = true`; diese Typen kommen **nie** in Runde 1 (feste Regel nach Typ, kein Schalter). |
| F3 | Eigener Garten als Probegarten. | C12. Seine Daten bleiben in der Sitzung – nie in Code, Tests, Doku, Commits. |
| F4 | Rasen und Wege werden auf dem **aktuellen** Luftbild geprüft (Bäume, Hecken, Gartenhäuser weiter auf dem Sommerbild). | `STANDARD.teilBSommerbild = false`; Analyse aus `wms_nw_dop`; während Teil B und beim Zauberstab zeigt die Karte das aktuelle Luftbild. |
| F5 | (Reihenfolge) Oberfläche bauen, veröffentlichen erst nach den Proben am echten Dienst. | C13 erst nach C11 und C12. |
| F6 | (Frage 1, 25.12.2026) Ein Rasen um Beete, Terrasse, Weg und Pool herum kommt **in Stücken** – jedes Stück ein eigener Vorschlag und ein eigenes Objekt („Rasen in Stücken“, Antwort (a) aus Abschnitt 7). | Keine Änderung an `flaechen.js`/`flaechenvorschlaege.js`; C8 zeigt jedes Stück für sich in der Prüf-Karte (wie gebaut). Kein Rest-Rasen als Vorschlag, der Rasen läuft nicht unter Terrasse und Weg durch. |

### 1.2 Ergebnisse der früheren Bauplan-Prüfung (ebenso verbindlich)

1. Die **Höhe am Tipp sperrt den Zauberstab nie** (Pool, Einfahrt, Terrasse –
   im Höhenmodell stand dort ein Zelt oder Auto). Nur bei Rasen/Beet ein
   weicher Hinweis.
2. **Teil A wartet nie auf das Infrarotbild.** Teil B ist ein **eigener
   Schritt für „Rückgängig“**.
3. **Grenze nach Bildpunkten:** 400.000 im Rahmen (≈ 95 × 95 m samt Rand),
   darüber weder Teil B noch Zauberstab.
4. Der Zauberstab rechnet in einem **Fenster von 60 × 60 m**.
5. Farb- und Infrarotbild mit **demselben Rahmen** holen und prüfen, ob sie
   sich decken (`deckenSich`); schon 0,1 m Versatz ließ den Zauberstab
   überlaufen – sonst **ohne Infrarot** rechnen.
6. **Höchstens 24 Ecken** je Fläche, sonst teilen; Formänderung höchstens 3 %;
   beim Vereinfachen nichts in Gebäude schieben („frei“).
7. Statuszeile kurz: **„Rasen und Wege · 1 von 3“**.
8. Das **Flugdatum muss an den Editor**; fehlt es, ist es **nicht** der Stand
   der Höhen.
9. Ein von Hand eingeschaltetes Sommerbild nimmt die Karte für Teil B weg.
10. Die Tasten **+/− zoomen die Karte** – nicht für „Kleiner“/„Größer“.
11. **Pool innerhalb einer gezeichneten Terrasse** bedenken.
12. **Keine Beete und keine Teiche** vorschlagen.
13. **Winterbild oder unbekanntes Flugdatum:** Rasen nur einzeln; bei **kaum
    Grün** keine Wege und Plätze.
14. Herkunft `{ quelle: "luftbild", stand: Flugdatum }`.
15. Bilddaten nur auf Knopfdruck (≈ 0,3–0,4 MB je Garten angenommen –
    **gemessen in C11: 1,1 bis 2,1 MB** für Farb- und Infrarotbild als PNG,
    2,6 bis 2,9 Bytes je Bildpunkt – Roxel 2,64 und 2,72, Coesfeld 2,8 bis
    2,9; Abschnitt 8).

Gemessen (früher, öffentlicher Coesfelder Block): 19 Gärten, 39 Rasenflächen
mit 2.154 m², 45 befestigte Flächen mit 1.413 m²; Rechenzeit 3–118 ms je
Garten; Zauberstab im Fenster ≈ 21 ms je Tipp.
Heute nachgemessen (`werkstatt4/messung-bauplan.mjs`, Node 22): Minimax-Flutung
auf 400 × 400 Bildpunkten (= 60 × 60 m) **Median 17,9 ms** – der Weg in 2.4
passt also zu den 21 ms.

### 1.3 Festlegungen dieses Plans (neu, mit Grund)

- **A – 0,15 m je Bildpunkt auf einem festen Gitter** (Vielfache von 0,15 m
  in EPSG:25832, ganzzahlig in 15-cm-Schritten gerechnet). Grund: 400.000
  Bildpunkte sind dann genau 9.000 m² ≈ 95 × 95 m (die Entscheidung); ein
  0,8 m schmaler Weg ist gut 5 Bildpunkte breit; feiner (0,1 m wie das DOP)
  kostet das 2,25-Fache an Daten und Zeit. Das feste Gitter gibt jeder Anfrage
  dasselbe Bildpunkt-Raster (Teil B, Zauberstab, Nachbau) – ohne die 2 m Zugabe,
  die ein Runden auf 3 m bräuchte. Beleg (`werkstatt4/rahmen-gitter.mjs`):
  Test-Grundstück 40 × 30 m → BBOX `450984.90,5744484.90,451055.10,5744545.05`,
  468 × 401 = 187.668 Bildpunkte; 64 × 64 m → 393.756 (geht);
  65 × 65 m → 401.956 (zu groß); 20 × 150 m → 401.134 (zu groß).
- **B – PNG für beide Bilder.** Nur verlustfrei lässt sich „deckt sich“
  bitgenau prüfen; gelesen wird mit `leseBild`/`pngZuRgba` aus `hoehen.js`
  (derselbe Code in Node und Browser, ohne Farbverwaltung).
- **C – Teil B liegt im Garten in einem eigenen Feld `flaechenvorschlaege`**
  (gleicher Aufbau wie `vorschlaege`). Grund: `vorschlaege.js` kennt die Quelle
  „luftbild“ nicht – `ordne` macht aus jeder Quelle außer „kataster“ ein
  „hoehenmodell“ und streicht Merkmale, die `MERKMALE_JE_TYP` für Rasen und
  Wege nicht kennt; `kommtInRunde1` ließe eine sichere Terrasse in Runde 1, und
  `erledige` nähme bei fehlendem Flugdatum den Stand der Höhen (`standVon` mit
  Ersatz). Außerdem ersetzt „Automatisch ergänzen“ aus Schritt 2 die offenen
  Vorschläge von Teil A – ein eigenes Feld bleibt davon unberührt, und
  `vorschlaege.js` muss nicht geändert werden.
- **D – Gleiche Schnittstelle:** `flaechenvorschlaege.js` bietet dieselben
  Namen wie `vorschlaege.js` (`ordne`, `ladung`, `runde`, `gesamtzahl`,
  `alsObjekt`, `erledige`, `entfallenDurch`, `antwortZahlen`, `titel`,
  `titelTeile`, `standAngabe`, `begruendung`, `etikett`, `status`, `KNOEPFE`,
  `LEISTE`, `bilanzZeile`, `LAENGSTE_TEXTE`). Die Prüf-Karte aus Schritt 2 zeigt
  dann beide Teile mit `const T = teil === "B" ? FV : V`.
- **E – Speicherformat:** In C7 Version **6**, wenn Format 5 (Schritt 2) dann
  schon veröffentlicht ist; sonst bleibt es 5 (wie bei B7 „Nachbarbaum“). Grund:
  Eine Fassung mit Format 5 ließe das neue Feld und die neuen Merkmale beim
  Speichern still fallen.
- **F – Doppelte Sicherung „einzeln“:** Rasen, die nicht in Runde 1 dürfen
  (Winterbild, ohne Infrarot, gemischte Flüge, Flugdatum unbekannt), tragen
  ein Merkmal **und** eine Sicherheit von höchstens 0,55. So bleiben sie
  einzeln, auch wenn ein Merkmal beim Lesen verloren geht.
- **G – Formänderung:** höchstens 3 % der Fläche **oder** ein halber Bildpunkt
  entlang des Rands, wenn das mehr ist. Grund: Bei einem 0,8 m schmalen Weg sind
  schon die Treppenstufen des Rasters mehr als 3 % – ohne diese Ausnahme würde
  jeder schmale Weg in viele Stücke geteilt.
- **H – Ohne Höhenmodell kein Teil B** (grüne Kronen, Hecken, Autos und Dächer
  ließen sich nicht vom Rasen trennen). Der Zauberstab geht auch ohne Höhen
  (dann ohne Höhenkante).
- **I – Alles bleibt im Grundstück:** Vorschläge und Zauberstab werden auf die
  Flurstücke zugeschnitten. Grund: Der Rasen des Nachbarn geht ohne sichtbare
  Grenze weiter.
- **J – Die Ablage hält Luftbild und Höhen** einer Editor-Sitzung: Teil A,
  Teil B und Zauberstab teilen sich dieselben Daten (je eine Anfrage).

### 1.4 Nach der Prüfung von C1–C6 (24.12.2026 – Einzelheiten in `behebung.md`)

Geändert in den neuen Bausteinen (je mit Prüfung, die ohne die Änderung
scheitert):

- **Zauberstab:** Was genau am Tipp steht (Tisch, Stuhl, Auto, Zelt), sperrt
  nie – der Gegenstand am Tipp wird freigegeben. Der Bezug ist der Stoff am
  Tipp (nur die ähnlichen Bildpunkte im 5 × 5-Fenster), bei einem Ausreißer
  am Tipp (Ball, schmale Kante) der Stoff der Mehrheit. Die Flutung beginnt am
  Bildpunkt des Fensters, der dem Bezug am nächsten ist. Kommt keine Fläche
  zustande: `geht: false`, Grund **„keine-flaeche“** (nie eine leere Form).
  Splitter unter 1 m² kommen zum Nachbarteil.
- **Flächen:** Splitter unter der Mindestgröße der Familie (Rasen 4 m²) kommen
  zum Nachbarteil oder fallen weg; `maxFunde` (100) gilt **je Familie**, die
  Formen der Größe nach. Otsu nimmt bei einer leeren Lücke ihre Mitte. Der
  Zuschlag „klare Trennung“ nur bei nicht fester Schwelle, aus der Zone, in der
  die meisten Bildpunkte der Form liegen. „kaum-gruen“ (und „schwelle-fest“)
  nur aus Zonen, in denen ein Teil des Grundstücks liegt.
- **Analysebild:** `flug.einheitlich` nach **Jahreszeit** und nur über die
  Kacheln, die das **Grundstück** berühren (der Rand dient nur der Schwelle).
  Flugdatum 15 s Geduld (wie die Luftbild-Zeile), neue Option
  **`bekannteDaten`**. Flächen des Plans (Länge/Breite) zählen als Umriss
  (`utmRingeAus`), Unbekanntes wirft. Die Ablage gibt `ladeHoehen` das
  Signal mit; Abbruch der Höhen = `HoehenFehler("abgebrochen")`.
- **Vorschläge (FV):** dieselbe Schnittstelle wie Teil A auch für `ortVon`
  (der Innenpunkt, Signatur wie in `vorschlaege.js`), `LADUNG_MAX`,
  `OFFEN_MAX`, `LEISTE.offen`, `LEISTE.alleUebernommen`,
  `LEISTE.allesGeprueft`; `LEISTE.nichtsGefunden` heißt jetzt
  `nichtsNeuesImLuftbild`. „gemischt“ nur für einen Fund, der über Kacheln
  verschiedener Jahreszeit reicht. Nach Runde 1 werden die Plätze **gerecht
  über die Familien** verteilt. Runde 1 nur Rasen ab 4 m².
  `zauberstabObjekte(form, typ, flug)` (Datum je Ring), `gebaeudeAusPlan`,
  `zauberstabHinweis` (EIN Satz, feste Vorrangregel), `LAENGSTE_TEXTE.zauberstab`.
  Texte: April/Oktober nicht „Winterbild“, „laut Höhenmodell …“, „bis etwa
  65 × 65 m“, „… geteilt, damit sie gut zu bearbeiten sind“, Weg mit Länge,
  Statuszeile ohne „erst“ (eine Zeile am iPhone SE).

### 1.5 Nach C11 – Abstimmung an echten Luftbildern (25.12.2026 – Einzelheiten in Abschnitt 8)

Geändert (je mit Grund im Kommentar „C11“ und mit Prüfung in
`tests/luftbild-echt.test.mjs`, die am Stand davor scheitert):

- **`flaechen.js`:** neu `kaumGruenNurSonne` – bei „kaum Grün“ ist Rasen
  nur, was in der Sonne auf flachem Boden grün ist (nicht im Schatten,
  nicht unter Kronen, nicht im Saum oder auf der Rampe). `trennschaerfeMin`
  0,75 → **0,72**.
- **`zauberstab.js`:** neu `bodenWeitAb` (2 m), `bodenWeitM` (4 m),
  `bodenQuantil` (0,1) – steht am Tipp eine Krone im Höhenmodell, gilt als
  Boden das niedrige Quantil aus dem Umkreis (nach der Prüfung nur für
  Rasen und Beet). Frage 2: `randzugabe: true` bleibt – zunächst als
  „entschieden“ berichtet, nach der Prüfung **offen** (7/2).
- **`flaechenvorschlaege.js`:** Begründung im April/Oktober „Nicht aus dem
  Sommer – unter Bäumen kann Rasen fehlen, Rand bitte prüfen.“;
  `LEISTE.kaumGruen(winter, keine)` – ohne jeden Vorschlag „… – Rasen und
  Wege bitte selbst einzeichnen.“ (beides nach der Prüfung noch einmal
  geändert – siehe den nächsten Punkt und 8.9)
- Unverändert und weiter verbindlich: Winterbild, April und unbekanntes
  Flugdatum → Rasen nur einzeln (1.2/13); bei „kaum Grün“ keine Wege und
  Plätze; Befestigtes und Pool immer einzeln (F2).
- **Nach der Prüfung der Abstimmung (8.9):** `flaechen.js` neu
  `rasenInfrarot` (Grün zählt nur, wenn es nach Abzug des Dunkelwerts des
  Bilds bleibt – gegen den Winterschatten und gegen Dunst, unabhängig von
  „kaum Grün“) und `zweiGruppen` (Otsu auch unter der Trennschärfe, wenn
  die Gruppen wie „grün und nicht grün“ aussehen); im April und Oktober ist
  der Rückfall die Schwelle des Sommers (0,15), nicht 0,07.
  `analysebild.js` neu `dunkelwerte` (Raster `dunkel`). `zauberstab.js`:
  der Boden unter einer Krone nur für Rasen und Beet (`bodenWeitTypen`).
  **Frage 2 ist doch nicht entschieden** (7/2). Texte: April „Rand und
  Fläche bitte prüfen“, „geteilt“ im Satz, der Oktober behält seinen alten
  Satz, Wege nie schmaler als 0,6 m, bei kaum Grün ohne Rasen-Vorschlag
  „… mit dem Zauberstab oder selbst einzeichnen“.

### 1.6 Nach C12 – Probegarten der Nutzerin (25.12.2026 – Einzelheiten in 8.10)

Am Probegarten (ein Winterbild, in dem die Nutzerin schon Haus, Garage,
Terrasse und Beete eingezeichnet hatte) zeigten sich zwei Fehler, die sich
ohne Plan nicht vermeiden lassen, mit Plan aber schon. Zwei allgemeine
Regeln (je mit Prüfung, die am Stand davor scheitert):

- **B1 – Ein gezeichnetes Beet deckt Befestigtes ab** (`flaechenvorschlaege.js`,
  `beeteZaehlen` und `anteileBedeckt`): Für Terrasse, Weg und Stellplatz
  zählt bei „schon im Plan“ (`ordne` und `entfallenDurch`) ein gezeichnetes
  Beet mit – zusätzlich zu den Flächen mit Rang ≥ 2. Grund: Kahle Beet-Erde
  sieht im Winter und Frühjahr aus wie Pflaster. Ein Pool im Beet bleibt ein
  Vorschlag, ein Rasen bleibt bei der bisherigen Regel. **Nach der Prüfung
  eingeschränkt:** nur, wenn das Luftbild nicht aus dem Sommer ist (Stand
  des Vorschlags; ohne Flugdatum wie Winter), und erst, wenn der Vorschlag
  fast ganz – zu mehr als 80 % (`bedecktMitBeetMax`) – im Beet und unter
  Flächen gleichen oder höheren Rangs liegt; vorher galt dafür
  `bedecktMax` (50 %).
- **B2 – Was schon eingezeichnet ist, wird nicht noch einmal erkannt**
  (`flaechen.js`, neue Option `bekannt`; `flaechenvorschlaege.js`, neu
  `bekanntAusPlan`): Bildpunkte unter den bekannten Flächen gehören zu
  keinem Fund ihrer Familie – so endet ein Rasen am gezeichneten Beet, und
  im Beet entsteht keine „Terrasse“. Welche Flächen je Familie: 2.5. Die
  Schwelle verschiebt sich dadurch nicht; ohne `bekannt` ist alles
  Zeichen für Zeichen wie vorher (90 Rechnungen verglichen, 8.10). **Nach
  der Prüfung:** Für Befestigtes stehen die Beete unter einem eigenen
  Schlüssel `beete` und gelten nur ohne Sommerbild; ihre Kante zum Pflaster
  wird nach der Farbe nachgezogen (bis 0,6 m beidseits, `beetKante`), und
  in ihnen werden keine Löcher des Befestigten gefüllt.
- **Nach der Prüfung von C12 (8.10):** Ein Beet, das ein Stück über einen
  Weg, eine Terrasse oder einen Stellplatz gezeichnet war, schnitt das
  echte Pflaster ab – auch im Sommerbild (ein 1 m breiter Weg, das Beet
  0,45 m darüber: kein Weg mehr); ein Weg durch ein Beet kam nie. Das
  Beet liegt im Plan aber unter dem Pflaster – die Nutzerin hat keinen
  Grund, seine Kante genau zu treffen. Behoben mit den beiden
  Einschränkungen oben; die Schnittstelle bleibt (`bekanntAusPlan` →
  `erkenneFlaechen`), dazu prüft `erkenneFlaechen` die Einträge von
  `bekannt` strenger (keine Fläche oder Länge/Breite statt UTM: ein Fehler
  im Programm).

---

## 2 Bausteine und Schnittstellen

### 2.0 Gemeinsames

- Alles reines Rechnen ohne Karte und Oberfläche; Einheitstests in Node ohne
  Netz (`holen` nachgestellt). Code und Kommentare deutsch, ausführlich;
  Einfachheit vor Cleverness; alle Schwellen in `STANDARD` oben in der Datei,
  jede mit Grund im Kommentar.
- **UTM** = EPSG:25832 in Metern, Punkte `[ost, nord]`. Ring = geschlossene
  Punktfolge (letzter Punkt = erster).
- **Bildpunkt (i, j)** eines Rahmens: Spalte i nach Osten, Zeile j nach Süden;
  Mitte bei `[west + (i + 0,5) · 0,15, nord − (j + 0,5) · 0,15]`.
- **Rasterkoordinaten** (in `umriss.js`): Bildpunkt (i, j) ist das Quadrat
  [i, i+1] × [j, j+1]; `raster.zuUtm([x, y]) = [west + x · 0,15, nord − y · 0,15]`.
- In Länge/Breite (für den Plan) wird erst in `flaechenvorschlaege.js`
  umgerechnet (`nachLngLat` aus `messen.js`); Plan-Objekte nach UTM über
  `proj4("EPSG:4326", "EPSG:25832")` (die Definition legt `messen.js` beim
  Import an – wie in `bestand.js`).
- Fehler tragen einen Grund (wie `HoehenFehler`).
- Bestehende Dateien werden in C1–C6 **nicht** geändert; Ausnahme
  `package.json` (neue Tests in „npm test“, hinten anhängen).

### 2.1 `src/analysebild.js` (C1) – Bilder holen und lesen

**Einstellungen**

| Name | Wert | Grund |
|---|---|---|
| `EBENE_FARBE` | `"nw_dop_rgb"` | Farbbild des Dienstes `wms_nw_dop` |
| `EBENE_INFRAROT` | `"nw_dop_cir"` | Rot = Nahes Infrarot, Grün = Rot, Blau = Grün; beim selben Flug bitgleich zu Rot/Grün des Farbbilds (gemessen) |
| `EBENE_INFO` | `EBENE_INFO_AKTUELL` aus `luftbild.js` | Flugdatum je 1-km-Kachel (`nw_dop_utm_info`) |
| `BILDPUNKT_CM` / `BILDPUNKT_M` | 15 / 0,15 | Festlegung A |
| `RAND_M` | 15 (aus `hoehen.js`) | Otsu über Garten + 15 m; derselbe Rand wie die Höhen |
| `MAX_BILDPUNKTE` | 400.000 | Entscheidung 1.2/3 (= 9.000 m² Rahmen) |
| `WARTEZEIT_MS` | 20.000 | wie `hoehen.js` |
| `WARTEZEIT_INFO_MS` | 5.000 | wie `WARTEZEIT_STAND_MS`: das Datum ist nicht lebenswichtig |
| `DECKEN` | `{ toleranz: 2, anteilMin: 0.98, suche: 2 }` | erwartet ist bitgleich; 2 Werte Spiel für eine Rundung beim Dienst; ein Versatz von 0,1 m drückt den Anteil weit unter 98 % (im Generator prüfen) |
| `HELL_SCHATTEN` | 45 | Mittel aus R, G, B unter 45 (von 255) gilt als Schatten. C11 gemessen: Pflaster im Schatten Coesfeld 62 (50–73), Roxel 39 (27–60). Bleibt fest – relativ zum Dunkelwert (Coesfeld 40) wurde das beschattete Pflaster in Coesfeld Schatten (befestigt im Schatten im Block 20 → 8 von 26) |
| `DUNKEL_QUANTIL` (nach der Prüfung von C11) | 0,005 | Dunkelwert je Kanal = 0,5-%-Quantil der deckenden Bildpunkte (Coesfeld R 42, NIR 54; Roxel R 10, NIR 21) – für `rasenInfrarot` in 2.3 |

**Fehler:** `class AnalyseFehler extends Error { grund }` – nach außen
`"kein-grundstueck"`, `"zu-gross"`, `"abgebrochen"`, `"nicht-erreichbar"`
(das Farbbild fehlt); innen `"netz"`, `"status"`, `"kein-bild"`,
`"bild-lesen"`, `"groesse"`. Fehlt die Adresse des Dienstes: gewöhnlicher
`Error`, sofort, vor jeder Anfrage (wie `pruefeDienst` in `hoehen.js`).

**Funktionen**

- `rahmenFuerBild(parcels, rand = RAND_M)` →
  `{ west, sued, ost, nord, k: { west, sued, ost, nord }, breite, hoehe, bildpunkte }`.
  Rahmen um alle `ring25832` plus Rand, **nach außen** auf das 0,15-m-Gitter
  (k = ganze Zahl der 15-cm-Schritte; Meter = k · 0,15, Text mit 2
  Nachkommastellen). Wirft `"kein-grundstueck"` (kein Umriss) und `"zu-gross"`
  (`breite · hoehe > MAX_BILDPUNKTE`) – vor jeder Anfrage.
- `bildAdresse(rahmen, ebene, { dienst })` →
  `…?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=<ebene>&STYLES=&SRS=EPSG:25832&BBOX=<w>,<s>,<o>,<n>&WIDTH=<breite>&HEIGHT=<hoehe>&FORMAT=image/png&TRANSPARENT=TRUE`.
  Alpha < 255 heißt „keine Daten“ (wie in `hoehen.js`).
- `kachelnImRahmen(rahmen)` → `[{ kachel: "451_5744", punkt: [ost, nord] }]`
  (höchstens 4; Schlüssel wie `kachelVon` in `luftbildzeile.js`; `punkt` =
  Mitte von Kachel ∩ Rahmen). Das Test-Grundstück berührt 2 Kacheln
  (`450_5744`, `451_5744`).
- `leseFlugdatum(text)` → `"JJJJ-MM-TT"` oder `null` – über `leseFluege` und
  `aktuellesFlugdatum` aus `luftbild.js`; nur eine echte Auskunft
  (`<msGMLOutput>` … `</msGMLOutput>`) zählt.
- `deckenSich(rgb, cir, einstellungen = DECKEN)` →
  `{ decken, anteil, versatz: [dx, dy], anteilVersatz }`. Vergleicht an allen
  deckenden Bildpunkten Infrarot-Grün mit Farb-Rot und Infrarot-Blau mit
  Farb-Grün (|Δ| ≤ toleranz). `decken = anteil ≥ anteilMin`. Nur wenn nicht:
  die beste ganzzahlige Verschiebung in ±`suche` Bildpunkten (nur zur Auskunft
  für C11 – verschoben wird nichts). Andere Größe → `decken: false`.
- `ladeAnalysebild(parcels, { dienst, holen = fetch, signal, wartezeit })` →
  Promise auf das **Analysebild**:
  1. Rahmen bestimmen (Fehler sofort, ohne Anfrage).
  2. Ist `signal` schon abgebrochen: `"abgebrochen"` – **keine Anfrage**.
  3. Parallel: Farbbild, Infrarotbild, Flugdatum je Kachel. Jede Anfrage hat
     einen eigenen `AbortController`, der bei der Zeitgrenze **und** bei
     `signal` abbricht (kein `AbortSignal.any` – fehlt in Safari vor 17.4).
  4. Farbbild fehlt oder ist kein PNG (Fehlermeldung des Dienstes mit
     Status 200) → `"nicht-erreichbar"`. Infrarot fehlt → `cir: null`.
     Datum fehlt → `null`. Abbruch mittendrin → `"abgebrochen"`.
  5. `deckenSich`.

  ```
  Analysebild = {
    rahmen,                                   // wie rahmenFuerBild
    rgb: { breite, hoehe, rgba },             // rgba: Uint8ClampedArray, Zeile für Zeile von Nordwest
    cir: { breite, hoehe, rgba } | null,
    decken: { decken, anteil, versatz, anteilVersatz } | { decken: false, grund: "kein-infrarot" },
    flug: { datum: "2026-03-05" | null,       // Kachel unter der Mitte des Grundstücks (wie die Luftbild-Zeile)
            kacheln: [{ kachel, datum }],
            einheitlich },                    // false, wenn zwei bekannte Daten verschieden sind
    anfragen, bytes                           // für Messungen
  }
  ```
- `analyseRaster(bild, { gitter, grundstueck, gebaeude })` → das **Raster**,
  mit dem `flaechen.js` und `zauberstab.js` rechnen:

  ```
  Raster = {
    breite, hoehe, bildpunkt: 0.15, west, nord,
    r, g, b: Uint8Array, nir: Uint8Array | null,   // nir nur, wenn decken
    gruen: Float32Array,                           // NDVI = (NIR − R)/(NIR + R); ohne Infrarot ExG = 2g − r − b (Farbanteile)
    gruenQuelle: "ndvi" | "exg",
    hell: Float32Array,                            // (R + G + B) / 3
    schatten: Uint8Array,                          // hell < HELL_SCHATTEN
    hoehe: Float32Array,                           // m über Boden aus dem 0,5-m-Gitter (Zelle unter der Bildpunktmitte), NaN = unbekannt
    imGrund, gebaeude, gueltig: Uint8Array,        // Mitte im Flurstück / in einem Gebäude / deckend
    mitInfrarot, mitHoehen,
    dunkel: { r, g, b, nir, zahl },                // Dunkelwerte des ganzen Rahmens (dunkelwerte; auch im Fenster)
    zuUtm([x, y]) → [ost, nord], zuPixel([ost, nord]) → [x, y]
  }
  ```
  `grundstueck`: Ringe in UTM (ring25832). `gebaeude`: alle Gebäude des
  Katasters im Rahmen, **auch die der Nachbarn**, ohne unterirdische (wie bei
  `erkenne`); kennt die Sitzung keine (Zauberstab ohne „Automatisch
  erfassen“), die Gebäude-Objekte des Plans. ExG statt NDVI, weil ein blauer
  Pool im Grün-Rot-Verhältnis „grün“ aussähe (2g − r − b trennt ihn).
- `fenster(raster, mitte, seiteM = 60)` → dasselbe Raster für den
  Ausschnitt um `mitte`, am Rahmen beschnitten (für den Zauberstab).
- `neueAblage({ laden = ladeAnalysebild, ladeHoehen, dienste })` →
  `{ bild(schluessel, parcels, { signal }), hoehen(schluessel, parcels, { signal }), vorhanden(schluessel), leere() }`.
  Je Garten (Schlüssel: Kennungen der Flurstücke, sortiert) **einmal**: eine
  laufende Anfrage wird geteilt, Erfolg gemerkt, **Fehler nicht** (der nächste
  Versuch fragt neu). `vorhanden` liefert synchron `{ bild, hoehen }` oder
  `null`. `leere()` bricht alles Laufende ab und vergisst alles. Lebt genau
  eine Editor-Sitzung (C7).

Speicher (Beleg aus den Größen): Test-Grundstück 187.668 Bildpunkte → zwei
Bilder 1,5 MB, Raster gut 4 MB; beim größten Rahmen gut das Doppelte – beim
Schließen des Editors frei.

### 2.2 `src/umriss.js` (C4) – gemeinsames Umriss-Handwerk

Kennt weder Rasen noch Wege – nur Masken und Ringe in Rasterkoordinaten.
`polygon-clipping` für Schnitte (wie `bilanz.js`).

| `STANDARD` | Wert | Grund |
|---|---|---|
| `maxEcken` | 24 | Entscheidung (Griffe am Handy) |
| `maxAenderung` | 0,03 | Entscheidung |
| `randBildpunkte` | 0,5 | Festlegung G: ein halber Bildpunkt Spiel entlang des Rands |
| `minTeilBildpunkte` | 20 (≈ 0,45 m²) | kleinere Teile beim Teilen fallen weg |

- `flaechenFormen(maske, breite, hoehe, { minBildpunkte = 1 })` →
  `[{ aussen: Ring, loecher: [Ring], bildpunkte, nummer }]` und dazu
  `nummern: Int32Array` (je Bildpunkt die Nummer seiner Form). Zusammenhang
  über 4 Nachbarn (zwei Flächen, die sich nur an einer Ecke berühren, bleiben
  zwei); der Umriss läuft auf den Kanten der Bildpunkte; Außenring und Löcher
  gegenläufig, für `polygon-clipping` brauchbar; keine doppelten Punkte.
- `freiAusMaske(verboten, breite, hoehe)` → `(a, b) => boolean`: Läuft die
  Strecke a–b durch keinen verbotenen Bildpunkt? (abgetastet in ≤ 0,25
  Bildpunkt-Schritten)
- `vereinfache(ring, { toleranz, frei })` → Ring. Douglas–Peucker für
  geschlossene Ringe (Start an den zwei weitest entfernten Punkten). Eine
  Abkürzung gilt nur, wenn `frei(a, b)` sie erlaubt. Nie unter 3 Ecken; das
  Ergebnis überschneidet sich nicht selbst (sonst die feinere Fassung).
- `formAenderung(roh, einfach)` → Bildpunkte, deren Mitte nur in einem der
  beiden Ringe liegt (im Raster gezählt – schneller als eine Verschneidung;
  der Test prüft es einmal mit `polygon-clipping` nach).
- `vereinfacheBis(form, { maxAenderung, randBildpunkte, frei })` → Ring: die
  gröbste Toleranz (Suche zwischen 0,25 und 8 Bildpunkten), bei der
  `formAenderung ≤ max(maxAenderung · Fläche, randBildpunkte · Umfang)`.
- `ohneLoecher(form, { fuellen })` → `[Ring]`: Löcher, die `fuellen(loch)`
  annimmt, verschwinden; jedes andere wird durch einen **senkrechten Schnitt
  durch seinen Innenpunkt** aufgelöst (Schnitt mit zwei Halbebenen-Rechtecken,
  `polygon-clipping`), wiederholt, bis kein Loch übrig ist. Teile unter
  `minTeilBildpunkte` fallen weg.
- `hoechstensEcken(form, { maxEcken, maxAenderung, randBildpunkte, frei, fuellen })`
  → `{ ringe: [Ring], geteilt }`: erst `ohneLoecher`, dann `vereinfacheBis`;
  hat ein Ring danach mehr als `maxEcken` Ecken, wird er an der Mittellinie
  quer zur längeren Seite seines kleinsten Rechtecks geteilt und jedes Teil
  neu bearbeitet. Jeder Ring ≤ `maxEcken`, ohne Loch, ohne
  Selbstüberschneidung; zusammen ≥ 97 % der Ausgangsform.
- `kleinstesRechteck(punkte)` → `{ ecken, laenge, breite, winkel, flaeche }`
  (konvexe Hülle + drehende Messschieber). Auch für 1–2 Punkte und Punkte auf
  einer Geraden (Breite 0).
- `innenpunkt(ring, loecher = [])` → ein Punkt **im** Innern, möglichst weit
  vom Rand (nicht in einem Loch; bei einem schmalen Weg auf seiner Mitte).
  Er ist der `ort` eines Vorschlags (siehe 2.5) – `ringMitte` kann bei einem
  L-Weg außerhalb liegen.
- `streifenMasse(ring)` → `{ breite, laenge }`: das Rechteck mit derselben
  Fläche und demselben Umfang (b ≤ l, kleinere Lösung von
  t² − (Umfang/2) · t + Fläche = 0). Gibt es keins (kompakte Form wie ein
  Kreis), ist b = l = √Fläche. Stimmt für gerade **und geknickte** Wege
  (1 × 17 m → 1 m breit, 17 m lang); eine 3 × 4 m-Fläche bleibt 3 m breit.
  (Die einfache „mittlere Breite“ 2 · Fläche / Umfang gäbe dort 1,7 m – ein
  „Weg“.) Gemessen am vereinfachten Ring: Die Treppenstufen des Rasters
  verlängern den Umfang.
- Kleine Hilfen, ebenfalls ausgeführt (für Tests): `ringFlaeche`, `umfang`,
  `eckenZahl`, `istEinfach`.

Rechenzeit: `flaechenFormen` linear in der Zahl der Bildpunkte;
`hoechstensEcken` für einen langen schmalen Weg (0,8 × 40 m, drei Knicke)
≤ 20 ms (Node, gemessen in C4).

### 2.3 `src/flaechen.js` (C2) – Rasen, befestigte Flächen, Pool

`erkenneFlaechen(raster, { jahreszeit = "unbekannt", einstellungen, flug, grundstueck, gebaeude, bekannt })` →

```
{ rasen: [Fund], befestigt: [Fund], pools: [Fund],
  schwelle: { wert, trennschaerfe, gruenAnteil, quelle: "ndvi" | "exg", fest },
  hinweise: [...],      // "ohne-infrarot", "kaum-gruen", "keine-hoehen", "schwelle-fest"
  zeitMs }
Fund = { typ: "rasen" | "terrasse" | "weg" | "stellplatz" | "pool",
         ring: [[ost, nord], …] (UTM, geschlossen), flaeche (m²), innen: [ost, nord],
         sicherheit (0 … 1), merkmale: [Wörter aus 2.5] }
```
`jahreszeit`: `"sommer"` (Mai–September, `istSommer` aus `luftbild.js`),
`"winter"` (sonst) oder `"unbekannt"` (kein Flugdatum – zählt wie Winter).
`bekannt` (NEU C12, Standard leer): `{ rasen: [Ring], befestigt: [Ring],
pool: [Ring], beete: [Ring] }` – je Familie die Flächen, die die Nutzerin
schon eingezeichnet hat (Ringe in UTM oder alles, was `utmRingeAus` nimmt,
etwa eine Fläche des Plans `{ art: "flaeche", coords }`; jede Liste darf
fehlen); `beete` (nach der Prüfung von C12) die gezeichneten Beete, mit
eigenen Regeln für Befestigtes (7b). Der Einbau übergibt
`FV.bekanntAusPlan(objekte)` (2.5). Etwas anderes als je Familie eine
Liste (eine einzelne Liste für alle, eine unbekannte Familie, ein
unbrauchbarer Eintrag) ist ein Fehler im Programm – sofort, auch wenn gar
nicht gerechnet wird. **Nach der Prüfung** auch ein Eintrag, aus dem keine
Fläche wird (weniger als drei gültige Ecken – vorher fiel er still weg),
und ein Ring, der in Länge und Breite statt in UTM vorliegt (alle Punkte
näher als 1 km am Nullpunkt – eine bloße Liste von Punkten gilt als UTM und
läge sonst still neben dem Raster; die Verwechslung
`objekte.map((o) => o.coords)`).

**Ablauf**

1. **Ohne Höhen** (`mitHoehen` false): leeres Ergebnis, Hinweis
   `"keine-hoehen"` (Festlegung H).
2. **Boden** = deckend, nicht im Gebäude, Höhe < `hochAb`.
3. **Schwelle je Garten:** Otsu über das Grünmaß aller Boden-Bildpunkte in
   der Sonne im ganzen Rahmen (Garten + 15 m Rand), auf `schwelleMin …
   schwelleMax` begrenzt. Trennschärfe η = Varianz zwischen den Gruppen /
   Gesamtvarianz. Otsu gilt bei η ≥ `trennschaerfeMin` **oder** (nach der
   Prüfung von C11) wenn die beiden Gruppen wie „grün und nicht grün“
   aussehen (`zweiGruppen`: die obere im Mittel ≥ `obenMin`, ≥ `abstandMin`
   grüner als die untere, jede ≥ 10 % des Bodens). Sonst die feste Schwelle
   (Hinweis `"schwelle-fest"` – ein ganz gepflasterter Hof hat eben kein
   Grün): im Sommer, April und Oktober `fest` (0,15), von November bis März
   und ohne Flugdatum `festWinter` (0,07).
   `"kaum-gruen"` kommt **nur** aus dem Grün-Anteil: im Winter/unbekannt
   (auch April und Oktober) weniger als `gruenAnteilMin` des besonnten Bodens
   grün – gezählt nur, was auch nach Abzug des Dunkelwerts grün ist.
4. **Klasse je Bildpunkt** im Grundstück. Nur Boden mit Höhe unter
   `bodenMaxHoehe` bekommt eine Klasse; alles andere bleibt „unklar“ – auch
   eine unbekannte Höhe (NaN) und Grünes von 0,3 bis 1 m (Beet, Strauch,
   Auto im nDOM). Der Reihe nach:
   - Pool: Grünmaß ≤ `pool.ndviMax` (ohne Infrarot: B ≥ G + 10),
     B ≥ R + 40, hell ≥ 60 – hellblau. Dunkles Wasser (Teich) bleibt „unklar“.
   - Schatten: Rasen, wenn Grünmaß ≥ `schattenFaktor` · Schwelle (und grün
     nach Abzug des Dunkelwerts, siehe unten) oder das Farbbild grün ist
     (ExG ab `schattenExgMin`), sonst „unklar“ – **nie befestigt**. Bei
     „kaum Grün“ ist Schatten nie Rasen (`kaumGruenNurSonne`, C11).
   - Rasen: Grünmaß ≥ Schwelle **und** (nach der Prüfung von C11) grün nach
     Abzug des Dunkelwerts (`rasenInfrarot`): Der NDVI aus (NIR − Dunkel-NIR)
     und (Rot − Dunkel-Rot) ist mindestens 0,05, und beide liegen zusammen
     mindestens 10 Stufen über dem Dunkelwert. Sonst „unklar“ (zu dunkel,
     um es zu beurteilen).
   - Bei „kaum Grün“ gibt es Rasen nur in der Sonne auf flachem Boden –
     nicht im Saum, auf der Rampe oder unter Kronen (`kaumGruenNurSonne`).
   - Kahle Erde: Sättigung ≥ 0,25, R ≥ G ≥ B, NDVI ≥ 0,03 (ohne Infrarot:
     ExG ≥ −0,05 – sonst fiele roter Klinker darunter) → „unklar“ (nicht
     vorgeschlagen). Sättigung = (größter − kleinster Farbwert) / größter.
   - Befestigt: Grünmaß < Schwelle − `randAbstand`; Kies, wenn hell ≥ 170,
     Sättigung ≤ 0,12, Streuung (3 × 3) ≥ 12.
   - Bei „kaum Grün“: keine befestigten (Pools bleiben – sie hängen nicht am
     Grün). Ob Befestigtes überhaupt vorgeschlagen wird
     (`befestigtVorschlagen`), entscheidet erst `flaechenvorschlaege.js`.
   - Ein Auto im nDOM auf dem Stellplatz macht dort ein „unklar“-Loch; Schritt
     7 füllt es (Fall `autoZelt`).
5. **Glätten:** Mehrheit in 3 × 3 je Klasse (gegen Salz und Pfeffer).
6. **Formen** je Klasse mit `flaechenFormen`; zu kleine fallen weg.
7. **Löcher:**
   - Rasen: füllen, wenn ≤ `lochFuellenRasen`, oder wenn das Loch zu ≥ 60 %
     höher als `kroneAb` ist und sein Rand zu ≥ 70 % an Rasen grenzt (eine
     Krone – darunter geht der Rasen weiter; Merkmal `"unter-baum"`). Sonst
     teilen (`ohneLoecher`).
   - Befestigt: füllen, wenn ≤ `lochFuellenBefestigt`, wenn das Loch ein
     Pool-Fund ist (der Pool liegt im Plan oben: Rang 3 > 2 – Entscheidung
     1.2/11) oder wenn es nur wegen der Höhe „unklar“ ist und bis 15 m² groß
     (Auto, Zelt im nDOM – die Farbe ist Pflaster). Sonst teilen.
   - Ebenso beim Rasen: ein Loch, das nur wegen der Höhe „unklar“ ist, bis
     15 m² und grün im Luftbild (Zelt, Trampolin im nDOM) – füllen.
7b. **Was schon eingezeichnet ist (`bekannt`, NEU C12 – 8.10):** ERST nach
   dem Füllen der Löcher fallen die Bildpunkte unter den bekannten Flächen
   (Mitte im Ring, wie Grundstück und Gebäude in `analyseRaster`) aus der
   Maske ihrer Familie – sonst füllte das Füllen ein kleines gezeichnetes
   Beet im Rasen gleich wieder auf (bis 2 m²). Befestigtes wird erst danach
   zerlegt: Was übrig bleibt, bekommt seinen Typ nach seiner eigenen Form.
   Die Mindestgrößen gelten weiter (Splitter fallen weg oder kommen zum
   Nachbarteil). Beim Vereinfachen (Schritt 9) zählen die bekannten Flächen
   wie Gebäude – verboten sind ihre inneren Bildpunkte (3 × 3 ganz außen, im
   Gebäude oder bekannt; `verbotenMitBekannt`): Eine Abkürzung quer über eine
   Bucht schlösse sonst ein kleines gezeichnetes Beet am Rand des Rasens ein
   (gemessen: drei Buchten von 1 bis 1,5 m² zu 90 bis 100 % unter dem
   Rasen). Der genaue Zuschnitt bleibt Grundstück ohne Gebäude – ein Umriss
   endet auf einen halben Bildpunkt genau an der gezeichneten Kante.
   **Unverändert** bleiben die Schwelle (Otsu, Trennschärfe, Dunkelwerte,
   Grün-Anteil, „kaum Grün“), die Klassen, die Kronen, das Glätten und das
   Füllen: Eine gezeichnete Fläche verschiebt sie nie. Ohne bekannte Flächen
   (nicht angegeben, `null`, `{}`, leere Listen) ändert sich nichts.
   **Die Beete für Befestigtes (`bekannt.beete`, nach der Prüfung von C12 –
   `beeteFuerBefestigt`):**
   - Immer (auch im Sommer) gehört zum Beet, was dort nicht befestigt
     aussieht (bepflanzt) – beim Vereinfachen verboten, so kürzt kein
     Umriss quer über eine Beet-Bucht ab –, und was erst durch das Füllen
     der Löcher befestigt wurde (ein kleines Beet in einer Terrasse ist kein
     Gully). Ebenso ein befestigt aussehender Mischbildpunkt am Rand der
     Bepflanzung, wenn er am Rand eines solchen Lochs oder an der
     gezeichneten Kante liegt.
   - Was im Beet befestigt aussieht, fällt **nur ohne Sommerbild** heraus
     (Winter, Frühjahr, Herbst, ohne Flugdatum – je Bildpunkt nach seiner
     Luftbild-Kachel). Im Sommer ist das Beet bepflanzt; was dort befestigt
     aussieht, ist eher ein echter Weg (durchs Gemüsebeet).
   - **Die Kante nachziehen:** bis `beetKante.breiteM` (0,6 m) beidseits
     der gezeichneten Kante wird die Farbe eines befestigten Bildpunkts
     (über 3 × 3 gemittelt) mit der Erde tiefer im Beet und dem Pflaster
     jenseits des Bands verglichen (je in 1,5 m Umkreis, nur Bildpunkte
     mitten im Befestigten, je Block von 0,6 m einmal gerechnet). Sind
     beide da und mindestens `kontrastMin` (20 Stufen in R, G, B)
     verschieden, gehört er zu dem, dessen Farbe näher ist – drinnen wie
     draußen (draußen nur, wenn er am Beet hängt). Drinnen sonst: deutlich
     neben der Farbe der Erde → Pflaster, deutlich neben der des Pflasters
     → Erde. Sonst sagt die Farbe nichts, und es gilt die gezeichnete Kante
     (wie C12).
8. **Befestigtes zerlegen, dann Typ:** Eine Terrasse mit angesetztem Weg aus
   demselben Pflaster ist zunächst **eine** Form. Darum zuerst „öffnen“ (im
   Abstandsbild: Kern = alles, was mehr als `wegMaxBreite / 2` vom Rand
   entfernt ist, wieder um denselben Betrag erweitert): Der Kern sind die
   Plätze; was dabei wegfällt, sind Wege (je zusammenhängendes Stück einer;
   Stücke unter `befestigtMin` fallen an den Platz daneben zurück). Dann je
   Stück (Maße aus `streifenMasse`):
   Weg – Breite ≤ `wegMaxBreite` und Länge/Breite ≥ 4;
   Stellplatz – ≥ 10 m², Breite ≥ 2,3 m, mindestens 2 m des Rands höchstens
   1 m von der Grundstücksgrenze (Merkmal `"an-grenze"`);
   sonst Terrasse (Merkmal `"am-haus"`, wenn bis 1,5 m an einem Haus).
9. **Umriss:** `hoechstensEcken` mit `frei` = kein Gebäude-Bildpunkt (seit
   C12 je Familie dazu die inneren Bildpunkte ihrer bekannten Flächen, 7b –
   bei Befestigtem die der Beete, die herausfallen oder bepflanzt sind);
   in UTM umrechnen; mit dem Grundstück schneiden (`polygon-clipping`,
   Festlegung I); danach ggf. erneut ≤ 24 Ecken. Teile tragen `"geteilt"`.
10. **Sicherheit** (zum Ordnen, keine Trefferquote; einfach, steigend, im Code
    erklärt):
    - Rasen: 0,45 + 0,4 · Abstand des Median-Grünmaßes über der Schwelle
      (bezogen auf 0,15, höchstens 1) + 0,15 bei η ≥ 0,6; − 0,15 bei mehr als
      30 % Schatten. (Die Grenze 0,55 für Winter, ohne Infrarot und
      gemischte Flüge setzt `flaechenvorschlaege.js` – sie ist eine Regel der
      Prüfung, kein Bildbefund.)
    - Befestigt: 0,4 + 0,3 · Abstand unter der Schwelle + 0,15, wenn überall
      unter 0,2 m hoch; − 0,15 bei Kies; höchstens 0,85.
    - Pool: 0,5 + 0,3, wenn es sein kleinstes Rechteck zu ≥ 85 % füllt,
      + 0,15 bei NDVI ≤ −0,3.

| `STANDARD` | Wert | Grund |
|---|---|---|
| `bodenMaxHoehe` | 0,3 m | Rasen und Pflaster liegen im nDOM bei 0–0,1 m; Staudenbeet, Auto, Hecke darüber |
| `hochAb` | 1,0 m | die Schwelle nur aus dem Boden: Kronen, Hecken, Autos bleiben draußen |
| `kroneAb` | 2,0 m | Loch im Rasen unter einer Krone |
| `schwelleMin` / `schwelleMax` | NDVI 0,05 / 0,40 · ExG 0,05 / 0,30 | gegen unsinnige Otsu-Schwellen |
| `schwelleFest` (`fest`) | NDVI 0,15 · ExG 0,12 | ohne zwei klare Gruppen im Sommer, **April und Oktober** (nach der Prüfung von C11) |
| `festWinter` | NDVI 0,07 · ExG 0,10 | ohne zwei klare Gruppen von November bis März und ohne Flugdatum (Wintergras 0,14) |
| `obenMin` / `abstandMin` (nach der Prüfung) | NDVI und ExG 0,2 / 0,15 | `zweiGruppen`: obere Gruppe grün, deutlich grüner als die untere (8.9) |
| `trennschaerfeMin` | 0,45 (C2: 0,75; **C11: 0,72**) | ab hier gilt Otsu sicher; echte zwei Gruppen 0,661–0,842, eine 0,689; künstlich eine 0,38–0,74, zwei 0,54–0,98 (8.3, 8.9) |
| `zweiGruppen.anteilMin` (nach der Prüfung) | 0,1 | Otsu auch unter `trennschaerfeMin`, wenn jede Gruppe ≥ 10 % des Bodens hat und `obenMin`/`abstandMin` gelten |
| `gruenAnteilMin` | 0,10 | Winter/unbekannt: weniger Grün → „kaum Grün“ (Entscheidung 1.2/13) |
| `kaumGruenNurSonne` (C11) | true | bei „kaum Grün“ Rasen nur in der Sonne auf flachem Boden – im Winterschatten täuscht der NDVI (8.3) |
| `rasenInfrarot` (nach der Prüfung) | `abzugMin` 0,05, `signalMin` 10, `dunkelHoechstens` 60 | Grün nur, wenn es nach Abzug des Dunkelwerts bleibt – unabhängig von „kaum Grün“ und von Dunst (8.9) |
| `randAbstand` | 0,04 | weiche Kanten nicht zum Pflaster zählen |
| `schattenFaktor` | 0,6 | Schatten über Rasen hat noch positiven, aber kleineren NDVI |
| `pool.ndviMax` | −0,2 | Wasser hat kein Infrarot |
| `rasenMin` / `befestigtMin` / `poolMin` | 4 / 2 / 4 m² | kleiner lohnt die Prüfung nicht (Planschbecken sind vorübergehend) |
| `wegMinBreite` / `wegMaxBreite` | 0,6 / 1,8 m | schmaler ist eine Fuge oder Kante; breiter ist ein Platz |
| `lochFuellenRasen` / `lochFuellenBefestigt` | 2 / 1 m² | Rauschen, Gully, Kübel |
| Stellplatz / Terrasse | siehe Schritt 8 | |
| `maxEcken` / `maxAenderung` | aus `umriss.js` | Entscheidung |
| `maxFunde` | 200 | nur Schutz gegen Ausreißer; die Grenze von 60 je Garten setzt `flaechenvorschlaege.js` |
| `beetKante` (nach der Prüfung von C12) | `breiteM` 0,6 m, `fensterM` 1,5 m, `mindestens` 20, `kontrastMin` 20 | die Kante eines gezeichneten Beets zum Pflaster nach der Farbe nachziehen (7b) – 0,6 m wie der schmalste Weg; künstlich Erde/Pflaster 62, Erde/Asphalt 61, Erde/Holz 2 Stufen auseinander, echt (Coesfeld, April) Beet-Erde/Pflaster 76 (8.10) |

### 2.4 `src/zauberstab.js` (C3)

`zauberstab(raster, tipp, { typ, gefuellt, einstellungen })` →

```
{ geht: true, stufen: [{ toleranz, flaeche }], start, grenzeGefunden, zeitMs,
  form(i) → { ringe: [Ring UTM], flaeche, geteilt } }
| { geht: false, grund: "ausserhalb" | "gebaeude" | "keine-daten" }
```
`tipp`: `[ost, nord]`; `typ`: der **vorher** gewählte Typ; `gefuellt`:
Uint8Array über dem Raster – Bildpunkte unter Plan-Objekten höheren Rangs
(baut `FV.maskeDarueber`, Löcher dort werden gefüllt; freiwillig). Der Editor
merkt sich die gezeigte Stufe i (zu Beginn `start`); „Kleiner“/„Größer“ zeigt
`form(i − 1)` bzw. `form(i + 1)` (an den Enden ausgegraut) – **ohne neue
Flutung**.

1. **Fenster** 60 × 60 m um den Tipp (`fenster`).
2. **Ablehnen nur aus diesen Gründen:** Tipp außerhalb des Grundstücks; Tipp
   in einem Gebäude, wenn der Typ kein Gebäude ist; Bildpunkt nicht deckend.
   **Die Höhe am Tipp lehnt nie ab** (Entscheidung 1.2/1).
3. **Bezug:** Median der Merkmale in 5 × 5 Bildpunkten um den Tipp.
4. **Abstand** je Bildpunkt zum Bezug:
   D = √(w_farbe · Δfarbe² + w_gruen · Δgrün² + w_hell · Δhell²) mit
   Δfarbe = Abstand der Farbanteile (r, g, b)/(r + g + b), Δgrün = Unterschied
   des Grünmaßes, Δhell = |ln(hell / hell_Bezug)|.
   **Schatten-Regel:** Liegt genau einer von beiden im Schatten, zählt die
   Helligkeit nicht und die Farbanteile nur halb (Schatten macht dunkler und
   bläulicher, ändert aber den Stoff nicht).
5. **Sperren:** außerhalb des Grundstücks (Festlegung I); Gebäude bei
   Nicht-Gebäude-Typen; **Höhenkante:** Bildpunkte, die mehr als
   `hoeheSprung` **über** dem Boden am Tipp liegen (Median in 1 m Umkreis;
   NaN = keine Kante; C11: steht am Tipp eine Krone – Median ab 2 m – und
   ist der Typ Rasen oder Beet, das 10-%-Quantil der Höhen in 4 m). Steht
   am Tipp ein Auto im Höhenmodell, sperren nur Dinge, die noch 0,6 m höher
   sind – Bäume, Häuser.
6. **Minimax-Flutung** ab dem Tipp (4 Nachbarn, Prioritätswarteschlange):
   kosten(q) = max(kosten(p), D(q)). Ergebnis: je Bildpunkt die kleinste
   Toleranz, bei der er dazugehört.
7. **Stufen („hält am ersten Sprung“):** Toleranzen 0,02 … 1,0 in
   0,02-Schritten, Fläche A(t). Solange sich eine gleichmäßige Fläche erst
   füllt, wächst A auch schnell – ein Sprung zählt darum nur **nach einer
   Ruhe**: „ruhig“ bei t heißt A(t + 0,06) ≤ 1,1 · A(t). Eine **Stufe** ist
   das Ende eines ruhigen Abschnitts (mit A ≥ `minFlaeche`), auf das ein
   Sprung folgt: binnen 0,06 auf ≥ `sprungFaktor` · A und um ≥ `sprungMinM2`.
   Dazu kommt die Fläche bei `maxToleranz` als letzte Stufe. `start` = die
   erste Stufe. Gibt es keine: `start` = die letzte, `grenzeGefunden: false`
   (Leiste: „Keinen klaren Rand gefunden …“).
8. **`form(i)`:** die Bildpunkte bis zur Toleranz der Stufe, zusammenhängend
   mit dem Tipp; Löcher füllen, wenn ≤ 4 m², wenn nur durch die Höhenkante
   gesperrt (Farbe in der Toleranz) und ≤ 15 m² (Auto, Zelt, Trampolin) oder
   unter `gefuellt`; sonst teilen. Dann `hoechstensEcken` mit `frei` = kein
   Gebäude (bei Gebäude-Typen ohne diese Sperre), in UTM, auf das Grundstück
   zugeschnitten. Mehr als ein Teil → `geteilt: true` (Leiste nennt es).

| `STANDARD` | Wert | Grund |
|---|---|---|
| `fensterM` | 60 | Entscheidung 1.2/4 (400 × 400 Bildpunkte, gemessen ≈ 18 ms) |
| `bezugBildpunkte` | 5 | Median über 0,75 m: robust gegen Rauschen |
| `gewichte` | farbe 1, gruen 1, hell 0,35 | Helligkeit schwankt am stärksten (Licht, Schatten) |
| `hoeheSprung` | 0,6 m | höher als Bordstein und Rasenkante, niedriger als jede Hecke |
| `bodenWeitAb` / `bodenWeitM` / `bodenQuantil` (C11) | 2 m / 4 m / 0,1 | steht am Tipp eine Krone, gilt als Boden das 10-%-Quantil in 4 m (kahle Bäume im Frühjahr, 8.3) |
| `bodenWeitTypen` (nach der Prüfung) | Rasen, Beet | nur dort gemessen; bei befestigten Typen gab der tiefe Boden verbundene hohe Bereiche frei (Hof A 325 → 520 m², 8.9) |
| `randzugabe` | true | Frage 2: mit den Daten aus C11 nicht zu entscheiden, bleibt vorerst (7/2) |
| `stufe` / `maxToleranz` | 0,02 / 1,0 | fein genug für „Kleiner“/„Größer“ |
| `ruheSpanne` / `ruheFaktor` | 0,06 / 1,1 | „ruhig“: über drei Schritte höchstens 10 % mehr Fläche |
| `sprungFaktor` / `sprungMinM2` | 1,6 / 2 m² | ein echter Rand lässt die Fläche plötzlich wachsen |
| `minFlaeche` | 0,5 m² | darunter zählt kein Sprung |
| `lochMax` / `hoehenLochMax` | 4 / 15 m² | Rauschen; Auto, Zelt im Höhenmodell |
| `hinweisHoehe` | 0,5 m | weicher Hinweis bei Rasen/Beet (siehe 2.5 `vorpruefeTipp`) |

### 2.5 `src/flaechenvorschlaege.js` (C5) – Kandidaten → Vorschläge, Texte

Vorschläge im **Format von `vorschlaege.js`**, Quelle `"luftbild"`:

```
{ id: "v-…", rang: 1, quelle: "luftbild", sicherheit: 0.82, merkmale: ["schatten"],
  ort: [lng, lat],                      // Innenpunkt (umriss.innenpunkt) – nicht ringMitte
  objekt: { typ: "rasen", art: "flaeche", coords: [[lng, lat], …],
            herkunft: { quelle: "luftbild", stand: "2026-03-05" } } }   // stand fehlt ohne Flugdatum
```
Im Garten (C7) unter
`flaechenvorschlaege: { stand?, offen: [Vorschlag], erledigt: [{ typ, ort, antwort, stand? }] }`
– `stand` ist das **Flugdatum**, nie das Datum der Höhen.

**`STANDARD`**

| Name | Wert | Grund |
|---|---|---|
| `alleUebernehmenRasen` | true | F1 |
| `befestigtVorschlagen` | true | F2 (einzeln ist eine feste Regel) |
| `teilBSommerbild` | false | F4: Teil B auf dem aktuellen Luftbild |
| `sicherAbRasen` | 0,6 | wie `SICHER_AB` in Teil A |
| `offenMax` | 60 | Entscheidung: höchstens 60 je Garten |
| `ladungMax` | 10 (= `LADUNG_MAX`) | wie Teil A |
| `bedecktMax` | 0,5 | ein Kandidat entfällt, wenn mehr als die Hälfte schon im Plan liegt (unter Flächen gleichen oder höheren Rangs) |
| `bedecktMitBeetMax` (nach der Prüfung von C12) | 0,8 | bei Terrasse, Weg und Stellplatz ohne Sommerbild zählen gezeichnete Beete mit – dann entfällt er erst, wenn mehr als 80 % unter ihnen und Flächen gleichen oder höheren Rangs liegen (im Probegarten 89–98 %); mit 50 % nahm ein Beet, ein Stück über einen schmalen Weg gezeichnet, ihn weg |

**Merkmale** (`MERKMALE_B`; in C7 an `VORSCHLAG_MERKMALE` in `gaerten.js`
anhängen): `"winterbild"`, `"ohne-infrarot"`, `"gemischt"`, `"schatten"`,
`"kies"`, `"unter-baum"`, `"geteilt"`; aus Teil A mitbenutzt: `"am-haus"`,
`"an-grenze"`.
Bis C7 fallen die neuen beim Lesen weg – der Test zeigt das als
`HINWEIS (offen)`; Runde und Typ-Regeln hängen deshalb nie **nur** an einem
Merkmal (Festlegung F).

**Funktionen** (gleiche Namen wie in `vorschlaege.js`, Festlegung D)

- `ausFlaechen(ergebnis, { flug, mitInfrarot, nachLngLat })` → Kandidaten
  `{ quelle: "luftbild", sicherheit, merkmale, objekt, ort }`. Bei Rasen:
  Merkmal `"winterbild"` (Flugdatum außerhalb Mai–September oder unbekannt),
  `"ohne-infrarot"` (ohne Infrarot), `"gemischt"` (`flug.einheitlich` false) –
  und dann Sicherheit **höchstens 0,55** (Festlegung F). Herkunft mit `stand`
  nur, wenn das Flugdatum ein gültiger Tag ist. Bei `befestigtVorschlagen`
  false nur Rasen.
- `ordne(kandidaten, { objekte, erledigt })` → offene Vorschläge, `rang`
  1 … n, höchstens `offenMax`:
  - **Schon im Plan:** Anteil des Kandidaten, der unter Plan-Flächen mit
    **Rang ≥ eigenem Rang** liegt (`rangVon` aus `typen.js`; als Verhältnis
    in Länge/Breite gerechnet wie `anteilBedeckt` in `vorschlaege.js`),
    > `bedecktMax` → entfällt. Der Rest-Rasen zählt nicht (er passt sich an). Gibt es einen
    Rest-Rasen, entfallen alle **Rasen**-Kandidaten. So bleibt ein Pool in
    einer gezeichneten Terrasse (Rang 3 > 2) ein Vorschlag (1.2/11).
    **NEU C12 (B1, `beeteZaehlen`/`anteileBedeckt`):** Für **Terrasse, Weg
    und Stellplatz** (Familie „befestigt“) zählt dazu ein gezeichnetes
    **Beet**, obwohl es im Plan darunter liegt (Rang 1 < 2): Kahle Beet-Erde
    sieht im Winter und Frühjahr aus wie Pflaster – hat die Nutzerin dort
    ein Beet gezeichnet, ist der Vorschlag fast sicher das Beet
    (Probegarten: vier „Terrassen“ und „Wege“ zu 89–98 % darin, 8.10).
    **Nach der Prüfung:** nur ohne Sommerbild (Stand des Vorschlags, ohne
    Flugdatum wie Winter) und erst über `bedecktMitBeetMax` (80 %) unter
    Beeten und Flächen gleichen oder höheren Rangs zusammen (Beet 70 %:
    bleibt; Beet 60 % und gezeichneter Weg 30 %: entfällt; je 30 %: bleibt
    – vorher entfiel er). Im Sommerbild bleibt auch ein Weg ganz im Beet
    (ein Weg durchs Gemüsebeet). Ein **Pool** im Beet bleibt ein Vorschlag
    (hellblau ohne Infrarot ist keine Erde), ein **Rasen** bleibt bei der
    bisherigen Regel (das Beet zählt dort ohnehin; ein Rasen zu 30 % im Beet
    bleibt – seinen Rand richtet `bekannt`).
  - **Schon beantwortet:** ein Eintrag derselben **Familie** (Rasen · Terrasse,
    Weg, Stellplatz · Pool), dessen `ort` **in** der Kandidaten-Fläche liegt,
    ohne neueres Flugdatum → entfällt. (Abstand 1,5 m wie in Teil A taugt für
    Flächen nicht: Bei einer großen Rasenfläche wandert die Mitte.)
  - **Folge:** Runde 1 zuerst – Rasen mit Sicherheit ≥ `sicherAbRasen`, ohne
    `"winterbild"`/`"ohne-infrarot"`/`"gemischt"`, nur bei
    `alleUebernehmenRasen`, höchstens 10, die sichersten; dann alle übrigen
    nach Sicherheit und Fläche.
- `runde(v)` → 1, wenn `v.objekt.typ === "rasen"`, Sicherheit ≥ 0,6, keines
  der drei Merkmale und `rang ≤ 10`; sonst 2. **Befestigtes und Pool immer 2**
  (nach Typ).
- `ladung(offen)`, `gesamtzahl(offen)` – wie in Teil A (Runde 1 ganz, dann
  Zehner der Nummern); rechnen nur mit Vorschlägen der Quelle „luftbild“.
- `alsObjekt(v, id)` – wie `V.alsObjekt` (wiederverwendet).
- `erledige(zustand, id, antwort)` – Eintrag `{ typ, ort: v.ort | innenpunkt, antwort, stand }`;
  `stand` **nur** aus `v.objekt.herkunft.stand` – kein Ersatz.
- `entfallenDurch(offen, vonHand)` – von Hand Gezeichnetes oder Geändertes
  (dazu zählen Zauberstab-Objekte): Regel wie „schon im Plan“ (seit C12
  also auch: ein von Hand gezeichnetes Beet über einem Weg-, Terrassen- oder
  Stellplatz-Vorschlag lässt ihn entfallen – nach der Prüfung nur aus einem
  Winterbild und erst fast ganz darin: ein Weg aus dem Sommerbild bleibt,
  ebenso einer, über den das Beet nur 0,6 m reicht); „Restfläche als Rasen“
  lässt alle offenen Rasen-Vorschläge entfallen, befestigte bleiben.
- **`bekanntAusPlan(objekte)` (NEU C12, B2)** → `{ rasen: [Ring], befestigt:
  [Ring], pool: [Ring], beete: [Ring] }` (Ringe in UTM, geschlossen; eine „über Kreuz“
  gezeichnete Fläche mit jeder Schleife, `teilstuecke` wie die
  Flächenbilanz) – die Option `bekannt` für `erkenneFlaechen` (2.3/7b).
  `objekte`: die Objekte des Plans (Länge/Breite). Welche je Familie – die
  Regel: was im Plan **über** der Familie liegt (höherer Rang) und unter dem
  sie nicht durchgeht, für Befestigtes dazu das Beet:

  | Familie | bekannt | Grund |
  |---|---|---|
  | Rasen (Rang 0) | Beet, Terrasse, Weg, Stellplatz, Pool, alle Gebäude (Rang 1–4) | der Rasen geht unter keinem davon durch – er kommt in Stücken um sie herum (F6) |
  | befestigt (Rang 2) | alle Gebäude (Rang 4) – immer; das Beet seit der Prüfung unter `beete` | **nicht der Pool** (Rang 3): Die Terrasse geht unter dem Pool durch (1.2/11, `flaechen.js` füllt ein Pool-Loch) – als „bekannt“ schnitte er ein Loch, und die Terrasse käme in Stücken (gemessen im Fall `familie`: 40,7 m² → Stücke von 15,9 m² und ein „Weg“ von 15,4 m²); ein Fund, der zum größten Teil im gezeichneten Pool liegt, entfällt ohnehin („schon im Plan“) |
  | Pool (Rang 3) | alle Gebäude (Rang 4) | ein Pool im Beet bleibt ein Vorschlag |
  | `beete` (nach der Prüfung von C12) | die Beete | für Befestigtes: kahle Erde sieht im Winter aus wie Pflaster (wie B1) – das Beet liegt im Plan aber unter dem Pflaster, darum nur ohne Sommerbild und mit nachgezogener Kante (2.3/7b); vorher stand es unter „befestigt“ (immer, wie gezeichnet) und schnitt ein Stück darüber gezeichnet das Pflaster ab |

  **Nie:** Flächen derselben Familie (an einem grob gezeichneten Weg oder
  Rasen blieben schmale Reststreifen als **neue** Vorschläge – „schon im
  Plan“ deckt das besser ab); ein gezeichneter Rasen für Befestigtes und
  Pool (er liegt darunter); Bäume (Kreise – unter der Krone geht der Rasen
  weiter); der Rest-Rasen (passt sich an, zählt nie als eingezeichnet);
  Linien und unbekannte Typen.
- `antwortZahlen` – wie Teil A.
- `vorpruefeTipp(raster, tipp, typ)` → `{ geht: true, hinweis: null | "hoch" }`
  oder `{ geht: false, grund }` (dieselben Gründe wie in 2.4).
  `"hoch"` nur bei Rasen/Beet, wenn die Höhe am Tipp (Median in 1 m) ≥ 0,5 m
  ist – **nie eine Sperre**.
- `maskeDarueber(raster, objekte, typ)` → `gefuellt` für den Zauberstab:
  Plan-Flächen mit Rang > Rang des Typs (ohne Rest-Rasen).
- `zauberstabObjekte(form, typ, flugdatum)` → Objekte für den Plan
  `{ typ, art: "flaeche", coords, herkunft: { quelle: "luftbild", stand? } }`
  (Kennung gibt der Editor).
- `neuerZustand(flugdatum)` → `{ stand?, offen: [], erledigt: [] }`.

**Texte** (alle an dieser Stelle; Wortlaut darf C5 glätten, Sinn und Länge
bleiben; jede Zahl deutsch mit Komma)

- `titel(v)` / `titelTeile(v)`: „**Rasen**, rund 120 m²“, „**Terrasse**, rund
  18 m²“, „**Weg**, rund 9 m lang“, „**Stellplatz**, rund 30 m²“, „**Pool**,
  rund 24 m²“ (ab 10 m² ganze m², darunter auf 0,5: „rund 4,5 m²“; die Länge
  des Wegs aus `streifenMasse`, ab 10 m auf ganze Meter). Gemessen in UTM wie
  `messen.js` – die Zahl passt zum Etikett nach „Stimmt“.
- `standAngabe(v)` – wie Teil A („Stand März 2026“), ohne Flugdatum leer.
- `begruendung(v)` (höchstens zwei Zeilen am iPhone SE; Merkmale in der Folge
  ohne-infrarot, winterbild, gemischt, schatten, kies, unter-baum, geteilt):
  - Rasen: „Grün im Infrarotbild und flach. Auch Wiese oder flaches Beet
    möglich.“ · ohne-infrarot: „Grün im Farbbild und flach – ohne Infrarot,
    bitte genau prüfen.“ · winterbild: „Im Winterbild schwächer grün – Rand
    und Fläche bitte prüfen.“ · gemischt: „Das Luftbild stammt hier aus zwei
    Flügen – bitte genau prüfen.“ · schatten: „Grün und flach, zum Teil im
    Schatten – der Rand kann abweichen.“ · unter-baum: „Grün und flach, unter
    den Bäumen angenommen. Auch Beet möglich.“ · geteilt: „Teil einer größeren
    Rasenfläche – geteilt, damit sie gut zu bearbeiten ist.“
    **Seit C11 und ihrer Prüfung:** im April „Nicht aus dem Sommer – unter
    Bäumen kann Rasen fehlen, Rand und Fläche bitte prüfen.“, im Oktober
    (nicht gemessen) weiter „Nicht aus dem Sommer – schwächer grün, Rand und
    Fläche bitte prüfen.“; bei „ohne-infrarot“, „winterbild“ und „gemischt“
    steht „geteilt“ mit im Satz („Teil einer größeren Rasenfläche, nicht aus
    dem Sommer – unter Bäumen kann Rasen fehlen, bitte prüfen.“ – vorher
    ging es hinter „winterbild“ unter).
  - Terrasse: „Nicht grün und flach, am Haus. Auch Kies, kahle Erde oder
    Schatten möglich.“ (ohne „am-haus“ ohne „, am Haus“) · kies: „Hell wie
    Kies – auch ein Kiesbeet möglich.“
  - Weg: „Rund 1 m breit, nicht grün und flach. Auch Beeteinfassung oder Kies
    möglich.“ (Breite aus `streifenMasse`, ab 1 m auf 0,5 m, darunter auf
    0,1 m und nie unter `wegMinBreite` 0,6 m – vorher „rund 0,5 m breit“)
  - Stellplatz: „Nicht grün und flach, an der Grenze. Auch Einfahrt oder
    Terrasse möglich.“
  - Pool: „Hellblau und ohne Infrarot – vermutlich Wasser. Auch eine blaue
    Plane möglich.“
- `etikett(v)` – „Vorschlag 3“ (wie Teil A; es ist immer nur ein Teil zu
  sehen).
- `status(art, { nummer, gesamt }, { schmal })` – Ersatzform `schmal`, wenn
  die normale nicht in eine Zeile passt (die Prüf-Karte misst wie
  `platzFuerLeiste`):

  | art | normal | schmal (320 px) |
  |---|---|---|
  | `"start"` | „Rasen und Wege: 3 Vorschläge – zählen erst nach „Stimmt““ (1: „… 1 Vorschlag – zählt erst nach „Stimmt““) | „Rasen und Wege: 3 Vorschläge“ |
  | `"nummer"` | **„Rasen und Wege · 1 von 3“** | dasselbe |
  | mit Vorsatz (`STATUS_VORNE` wie Teil A, `runde2`: „Einzeln prüfen“) | „Übernommen · Rasen und Wege 2 von 3“ | „Übernommen · 2 von 3“ |

- `KNOEPFE`: die aus Teil A (Stimmt, Ändern, Gibt es nicht, „Alle n
  übernehmen“, Später) und `zauberstab: "Zauberstab"`, `kleiner: "Kleiner"`,
  `groesser: "Größer"`, `uebernehmen: "Übernehmen"`; `ergaenzenTipp` neu:
  „… dazu Rasen und Wege im Luftbild“.
- `LEISTE`: `sucheRasen` „Suche Rasen und Wege im Luftbild …“ ·
  `nichtsGefunden` „Rasen und Wege: nichts Neues im Luftbild gefunden.“ ·
  `kaumGruen(winter)` „Im Winterbild ist kaum Grün zu sehen – darum keine Wege
  und Plätze, Rasen nur einzeln.“ (ohne bekanntes Flugdatum „Im Luftbild ist
  kaum Grün zu sehen – …“; **kommt kein Rasen-Vorschlag** –
  `hinweisNachSuche({ …, rasen })` –: „… – Rasen und Wege bitte mit dem
  Zauberstab oder selbst einzeichnen.“, C11 und ihre Prüfung) · `ohneInfrarot` „Das Infrarotbild passt nicht
  genau zum Farbbild – Rasen nur einzeln prüfen.“ · `nichtErreichbar` „Das
  Luftbild ist gerade nicht abrufbar – Rasen und Wege später über
  „Automatisch ergänzen“.“ · `zuGross` „Für so ein großes Grundstück sucht
  Grünriss keinen Rasen und keine Wege (Ausschnitt samt Rand höchstens
  9.000 m²).“ (Zahl aus `MAX_BILDPUNKTE · 0,15²`) · `ohneHoehen` „Ohne
  Höhenmodell sucht Grünriss keinen Rasen und keine Wege – später
  „Automatisch ergänzen“.“
  Zauberstab: `zStart` „Tippe in die Fläche – der Zauberstab fährt ihren Rand
  nach.“ · `zLaedt` „Luftbild für den Zauberstab wird geladen …“ ·
  `zAusserhalb` „Tippe in dein Grundstück.“ · `zGebaeude` „Hier steht ein
  Gebäude – für Gebäude einen Gebäude-Typ wählen.“ · `zZuGross` „Für so ein
  großes Grundstück gibt es keinen Zauberstab.“ · `zNichtErreichbar` „Das
  Luftbild ist gerade nicht abrufbar – bitte später noch einmal.“ ·
  `zKeineFlaeche` „Hier ließ sich keine Fläche umfahren – ein Stück daneben
  tippen.“ **Geändert nach der Prüfung (1.4):** Vorschau, „kein klarer Rand“,
  „hoch“ und „geteilt“ sind EIN Satz aus `zauberstabHinweis` mit fester
  Vorrangregel (keine Form → hoch → kein Rand → geteilt → Vorschau; nur die
  Knöpfe, die gehen; ein Weg mit seiner Länge), z. B. „Rasen, rund 120 m² –
  laut Höhenmodell steht hier etwas über 0,5 m hoch: Form bitte prüfen.“;
  `zuGross` „… (bis etwa 65 × 65 m).“; `nichtsGefunden` heißt
  `nichtsNeuesImLuftbild`; dazu wie in Teil A `offen(n)`,
  `alleUebernommen(n)`, `allesGeprueft(u, v)`; die Statuszeile „Rasen und
  Wege: 3 Vorschläge – zählen nach „Stimmt““ (ohne „erst“).
- `bilanzZeile` – wie Teil A (gezählt werden offene Vorschläge beider Teile).
- `LAENGSTE_TEXTE` – wie in `vorschlaege.js` (`leiste`, `status` normal und
  schmal, `titel`, `stand`, `begruendung`, `knoepfe`), erzeugt mit denselben
  Funktionen; Zahlen mit den meisten Stellen, die vorkommen können: 60
  Vorschläge, Flächen bis 9.000 m² (der größte Rahmen), Wege bis 9.999 m (ein
  0,6 m schmaler Weg in Schlangenlinien auf dem größten Grundstück bleibt
  darunter – Begründung wie bei der Hecke in `vorschlaege.js`).

### 2.6 `tests/luftbild-nachbau.cjs` (C6) – nachgestellter Luftbild-Dienst

Nach dem Vorbild von `tests/hoehen-nachbau.cjs` (gleiche Art: `baueAntwort`
ohne Browser, `luftbildNachbau()` mit `anbinden(page)`, `holen` für Node,
Zählung `anfragen`, `zahl(art)`, `liste`, `fehler`).

- Dienst `https://www.wms.nrw.de/geobasis/wms_nw_dop`, Muster
  `**/www.wms.nrw.de/geobasis/wms_nw_dop**`.
- **Szene:** genau die des Höhen-Nachbaus (`SZENE`, `GARAGE`, `OST0`, `NORD0`
  per `require('./hoehen-nachbau.cjs')`) plus der Boden aus dem Fall
  `testgarten` des Generators (3.3). Jede Anfrage sieht dieselbe Szene (Rauschen
  am festen 0,15-m-Gitter).
- **Antworten:** GetMap mit SRS/CRS EPSG:25832, `FORMAT=image/png`,
  `LAYERS=nw_dop_rgb` bzw. `nw_dop_cir`, beliebige BBOX/WIDTH/HEIGHT (≤ 5.000)
  → Bild der Szene. GetFeatureInfo `nw_dop_utm_info` → GML wie `LUFTBILD_INFO`
  in `zeichnen.test.cjs`, mit dem Kachelnamen der gefragten Kachel. **Alles
  andere** (Kartenkacheln EPSG:3857/JPEG, Archiv) → `{ art: "weiter" }`; im
  Browser `route.fallback()` an die vorher angelegte Regel des Tests.
- **Betriebsarten:** `sommer` (Bildflugdatum 18.06.2025), `winter`
  (05.03.2026 – wie im Test „zeichnen“), `ohne-datum`, `gemischt` (Kachel
  `450_5744` Winter, `451_5744` Sommer), `ohne-cir` (Infrarot: Status 200 mit
  Fehlermeldung), `versatz` (Infrarot 0,1 m nach Osten), `fehler` (Farbbild:
  Status 500), `aus` (alles bricht ab), `langsam` (3 s).
- **`ERWARTET`:** was `analysebild → flaechen → flaechenvorschlaege` aus der
  Szene macht (Zahl, Typen, Runde 1, Titel) für `sommer` und `winter`;
  `tests/luftbild-nachbau.test.mjs` prüft es in Node.
- Die Garage des Höhen-Nachbaus erscheint im Luftbild nur mit
  `{ garage: true }` – passend zu `katasterGml({ garage: true })`.

### 2.7 Was C7–C10 an bestehenden Dateien ändern (Überblick)

| Datei | Änderung |
|---|---|
| `gaerten.js` | Feld `flaechenvorschlaege` (lesen mit `bereinigeVorschlaege`, speichern in `zumSpeichern`, Datei); `VORSCHLAG_MERKMALE` + `MERKMALE_B`; `setzeFlurstuecke` leert `offen`; `FORMAT_VERSION` 6 nach Festlegung E |
| `main.js` | `DOP_ANALYSE_URL` (= `wms_nw_dop`, dieselbe Adresse wie `DOP_INFO_URL`) an den Editor |
| `luftbildzeile.js` | `flugdatum()` → `"JJJJ-MM-TT"` oder `null` – **je Kachel** (`flugdaten()` → `{ "451_5744": "2025-06-18" }` für `ladeAnalysebild(…, { bekannteDaten })`, so fragt Teil B das Datum nicht noch einmal); `zeigeAktuelles()` nimmt ein von Hand eingeschaltetes Sommerbild weg (wie ein zweiter Tipp); **`pruefungBeginnt({ sommerbild: false })`** für Teil B und den Zauberstab – dann schaltet die Zeile das Sommerbild auch nicht von selbst ein, wenn das Flugdatum erst später kommt (Prüfung: im Neubau von Schritt 2 tat sie das über `datumDa`) |
| `editor.js` | Ablage je Sitzung (öffnen → `neueAblage`, schließen → `leere()`); Teil B im Ablauf; Zauberstab als dritter Zeichenweg; `platzFuerLeiste` mit `FV.LAENGSTE_TEXTE` (Teil B: `leiste`, Zauberstab: `zauberstab`); **Verlauf:** `planAlsText`/`stelleHer` nehmen `flaechenvorschlaege` mit; die Nummern auf der Karte bei `T.ortVon(v.objekt)` |
| `pruefung.js` (aus Schritt 2) | bekommt den Baustein als Angabe **T** (statt `vorschlaege.js` fest zu importieren): `ladung`, `erledige`, `ortVon`, `entfallenDurch`, `status`, `LEISTE` – sonst nähme „Alle n übernehmen“ in Teil B Pool und Stellplatz mit (gegen F2), und nach „Rückgängig“ fände `verlaufFolgen` keine Antwort wieder (Prüfung, Fund „hoch“) |
| `vorschlagkarte.js` (aus Schritt 2) | beide Teile mit `T = V` bzw. `FV` (auch `LADUNG_MAX`, `OFFEN_MAX`, `LAENGSTE_TEXTE`); Teil B nach Teil A; die Statuszeile in der Ersatzform `{ schmal: true }`, wenn die normale nicht in eine Zeile passt (nur am kleinsten Handy, 320 px) – gemessen wird die Form, die gezeigt wird |
| `vorschlaege.js` | unverändert – die Texte für Teil B (auch der neue Tooltip zu „Automatisch ergänzen“) kommen aus `FV` |
| Tests | `speicher.test.mjs` (neues Feld, Merkmale, Format); neu `tests/rasenwege.test.cjs` (in `browser.cjs` eintragen) |

**Schnittstelle für den Einbau (NEU C12 – B1 und B2, 1.6):**

- Teil B rechnen (C8): erst `const bekannt = FV.bekanntAusPlan(objekte)`
  mit den Objekten des Plans **beim Start der Rechnung** (Länge/Breite,
  dieselben `objekte` wie für `FV.ordne`; Rest-Rasen, Bäume, Linien und
  unbekannte Typen lässt die Funktion selbst weg), dann
  `F.erkenneFlaechen(raster, { jahreszeit, flug, grundstueck, gebaeude, bekannt })`
  – `bekannt` **unverändert** weitergeben (seit der Prüfung mit vier Listen
  `rasen`, `befestigt`, `pool`, `beete`; nichts daran auswählen oder
  umbauen). `flug` muss die Flugdaten je Kachel tragen (wie
  `ladeAnalysebild` sie liefert): Daran entscheidet `erkenneFlaechen` je
  Bildpunkt, ob ein Beet für Befestigtes zählt (nur ohne Sommerbild).
  Im Web Worker: `bekannt` sind reine Zahlenlisten (gehen so, wie sie sind,
  über `postMessage`). `gebaeude` bleiben die des Katasters wie bisher – von
  Hand gezeichnete Gebäude kommen über `bekannt` (für alle drei Familien),
  ohne die Schwelle zu verschieben. Wer `bekannt` selbst baut, übergibt
  Ringe in UTM oder Flächen des Plans als Objekte `{ art: "flaeche",
  coords }` – eine bloße Liste von Punkten in Länge/Breite ist ein Fehler
  im Programm (seit der Prüfung: sofort, statt still nichts zu ändern).
- `FV.ordne(kandidaten, { objekte, erledigt })` wie bisher mit dem Plan, wie
  er ist, wenn das Ergebnis kommt – B1 (ein gezeichnetes Beet deckt
  Befestigtes ab – ohne Sommerbild, fast ganz darin) gilt dort von selbst;
  die Jahreszeit kommt aus dem Stand jedes Kandidaten (`herkunft.stand`,
  das Flugdatum von `ausFlaechen`); was die Nutzerin während der Rechnung
  zeichnet, fängt „schon im Plan“ ab.
- `FV.entfallenDurch(offen, vonHand)` unverändert – B1 gilt auch dort (mit
  dem Stand des offenen Vorschlags).
- Sonst nichts: keine neue Einstellung, kein neues Feld im Garten, das
  Speicherformat bleibt; der Zauberstab (`maskeDarueber`) bleibt, wie er
  ist. Ohne `bekannt` (ältere Aufrufe) rechnet `erkenneFlaechen` genau wie
  vorher.
- Rechnet der Einbau in Häppchen (eine eigene Fassung von
  `erkenneFlaechen`, die zwischendurch abgibt), nimmt sie `bekannt` genauso:
  `pruefeBekannt` gleich am Anfang (ein Fehler auch ohne Rechnung), die
  Masken (`bekanntMasken`) im Ausschnitt, nach dem Füllen der Löcher
  herausnehmen – bei Befestigtem die Beete über `beeteFuerBefestigt` mit der
  Maske vor dem Füllen (`befRoh`) und `ohneSommer` je Bildpunkt aus den
  Zonen –, beim Vereinfachen `verbotenMitBekannt` je Familie (Abschnitt 7b
  in `flaechen.js`).

---

## 3 Künstliche Testbilder

### 3.1 Generator `tests/luftbild-kuenstlich.mjs` (angelegt in C1+C4, Fälle ergänzen C2, C3, C6)

Nur Node, ES-Modul, **ohne Zufall von außen** – alles hängt an einer Saat und
an Weltkoordinaten, darum sieht jeder Rahmen dieselbe Szene. Der Fall
`testgarten` liest `SZENE` und `GARAGE` aus `tests/hoehen-nachbau.cjs`
(`createRequire`), und `hoehen()` liefert dort dieselben Werte wie
`szeneHoehen` des Höhen-Nachbaus (Selbstprüfung) – so laufen Höhen und
Luftbild nie auseinander.

```
BILDPUNKT_M, STOFFE, FAELLE
szene(name, abwandlung = {}) → Szene
bilder(szene, rahmen, { saat }) → { rgb, cir, pngFarbe, pngInfrarot }   // rgb/cir: { breite, hoehe, rgba }; png: Buffer (png-schreiben.mjs)
hoehen(szene, rahmen) → Höhengitter in der Form von hoehen.js (Formen und alsGitter aus kuenstlich.mjs)
wahrheit(szene, rahmen) → { klasse: Uint8Array, flaechen: [{ typ, ring, flaeche }] }
eingabe(name, abwandlung) → { szene, rahmen, bild, gitter, grundstueck, gebaeude, wahrheit, flug }   // alles für einen Test
iou(ringeA, ringeB), bewerte(funde, wahrheit) → { jeFamilie: { treffer, trefferquote, iou, flaechenfehler, typRichtig }, fehlalarme }
```
Szene = `{ bezug, grundstueck: [Ring], gebaeude: [Ring] (Kataster), stuecke: [{ stoff, ring | kreis, wahr: typ | null }] (Stapelfolge: später = oben), hoehenFormen: [f(x, y)], sonne: { azimut, hoehe }, flug: { datum }, infrarot: { versatz, fehlt, andererFlug } }`.

**Zeichnen:**
1. Je Bildpunkt 3 × 3 Abtastpunkte (weiche Kanten), oberstes Stück gewinnt.
2. Stoff → Mittelwert (R, G, B, NIR) je Jahreszeit; Struktur: Wertrauschen in
   Weltkoordinaten (Zelle 0,3 m, Stärke je Stoff); Sensorrauschen σ = 5 aus
   einem Hash von (Bildpunkt-Gitter i, j, Kanal) – gleich in jedem Rahmen.
3. Schatten: Grundriss von Gebäuden, Bäumen, Hecken, von der Sonne weg
   verschoben (Länge = Höhe / tan(Sonnenhöhe); Sommer 55°, März 30°);
   Faktoren R 0,35 · G 0,37 · B 0,50 · NIR 0,25 (diffuses Himmelslicht: blau,
   wenig Infrarot).
4. Unschärfe: Gauß σ = 0,6 Bildpunkte, dann auf 0–255 runden.
5. Infrarot = (NIR, R, G) **derselben** Zeichnung → bitgleich. `versatz`: die
   Zeichnung für den um (dx, dy) m verschobenen Rahmen; `andererFlug`:
   Infrarot aus der Winterzeichnung; `fehlt`: kein Infrarot.
6. Höhen (nDOM) je 0,5-m-Zelle aus `hoehenFormen` wie `szeneHoehen` im
   Höhen-Nachbau (weich 0,5 m, Stufen über `alsGitter`). Sie dürfen bewusst vom
   Luftbild abweichen: Auto und Zelt nur im nDOM, neue Garage nur im Luftbild.

### 3.2 Stoffe (Annahmen – in C11 an echten DOP-Werten geprüft)

Links die Annahmen der künstlichen Bilder, rechts die **echten Werte aus
C11**: je Klasse der Wahrheit der Median der Bildpunkte unter den
Stichproben-Punkten (R, G, B, NIR → NDVI, dahinter in Klammern das mittlere
Viertel q25–q75 des NDVI), Helligkeit h = (R + G + B) / 3, Sättigung s und
die Zahl der Punkte n. **Frühjahr** = Coesfeld, Flug 07.04.2026 (Rasen
frisch, die meisten Bäume kahl, lange Schatten am späten Nachmittag);
**Winter** = Roxel, Flug 27.02.2026 (kein Rasen zu sehen, tiefer Schatten).
„–“: in der Stichprobe nicht vorhanden.

| Stoff | R, G, B, NIR (Sommer) | NDVI | Winter | Höhe | Bemerkung | **echt Frühjahr** (Coesfeld) | **echt Winter** (Roxel) |
|---|---|---|---|---|---|---|---|
| Rasen | 80, 120, 55, 175 | 0,37 | 95, 110, 70, 125 → 0,14 | 0–0,05 | Struktur schwach | 116, 132, 96, 219 → **0,31** (0,25–0,34), h 115, s 0,26, n 88 | – (kein Rasen zu sehen) |
| Rasen im Schatten | 28, 44, 28, 44 | 0,22 | 33, 41, 35, 31 → −0,03 | | Faktoren aus 3.1/3 | 52, 53, 56, 146 → **0,43** (0,34–0,48), h 54, n 47 – Infrarot bleibt im Schatten zu gut 60 % | 16, 32, 51, 28 → 0,28 (0,24–0,42), h 33, n 4 (unsicher – wie Pflaster im Schatten) |
| Baumkrone | 55, 85, 45, 185 | 0,54 | kahl: 100, 92, 85, 105 (0,02), Boden scheint zur Hälfte durch | 3–15 m | | Gehölz (meist kahl, Rasen scheint durch): 106, 104, 84, 196 → 0,28 (0,21–0,38), h 99, n 34 | Gehölz (kahl, dazu Immergrüne): 41, 50, 58, 54 → 0,12 (0,03–0,23), h 48, n 42 |
| Hecke (immergrün) | 45, 75, 40, 150 | 0,54 | NIR 130 → 0,49 | 1–3 m | | (unter Gehölz) | immergrüne Hecke, Konifere: NDVI 0,3 bis 0,45 (unter Gehölz) |
| Beet bepflanzt | 70, 100, 50, 160 mit 40 % Erde-Flecken | 0,2–0,4 | | 0,3–0,8 m | nicht vorschlagen | Beet/Erde/Mulch: 125, 122, 101, 190 → 0,19 (0,14–0,24), h 119, s 0,13, n 11; Beet F07: 138, 141, 128, 200 → 0,19 | Hochbeete: 50, 55, 65, 38 → −0,14, n 4 |
| Kahle Erde | 110, 88, 68, 125 | 0,06 | gleich | 0 | Sättigung 0,38 – nicht vorschlagen | (unter Beet) | (unter Beet) |
| Pflaster grau | 155, 152, 148, 158 | 0,01 | gleich | 0 | Fugenmuster 0,3 m | befestigt in der Sonne: 162, 159, 156, 195 → **0,06** (0,04–0,10), h 157, s 0,07, n 30 | befestigt in der Sonne: 161, 156, 133, 108 → **−0,19** (−0,21 bis −0,17), h 151, s 0,15, n 33 |
| Klinker rot | 150, 95, 80, 140 | −0,03 | gleich | 0 | warm, aber kein Grün → befestigt | – | – |
| Holz (Terrasse) | 125, 118, 108, 128 | 0,01 | gleich | 0–0,2 | | helles Bretterfeld am Gartenhaus (laut Wahrheit eher ein Vordach): 159, 159, 153, 191 → 0,09 | – |
| Kies hell | 190, 185, 175, 192 | 0,01 | gleich | 0 | Streuung 18 | Ecke eines Kiesbeets (Punkt 177): 178, 175, 172, 206 → 0,07, h 175 | – |
| Asphalt | 80, 82, 85, 82 | 0,01 | gleich | 0 | | Straße: 70, 82, 95, 82 → 0,03 (0,02–0,07), h 86, n 15 | Straße: 54, 62, 72, 44 → −0,04 (−0,23–0,07), h 60, n 38 |
| Pool | 70, 165, 200, 25 | −0,47 | gleich | 0 | | Pool F01 (sichtbares Wasser): 143, 192, 220, 128 → **0,01**, h 184 – Infrarot wie Pflaster, nicht −0,47 | – |
| Teich (dunkel) | 40, 55, 50, 30 | −0,14 | gleich | 0 | nicht vorschlagen | Teich F08: 49, 47, 57, 77 → **0,23**, h 51 (Rot fast am Dunkelwert) | – |
| Ziegeldach | 145, 75, 60, 115 | −0,12 | gleich | 3–10 m | | Dach (auch außerhalb des Katasters): 140, 152, 157, 156 → 0,03 (0,01–0,06), h 152, n 36 | Dach: 63, 66, 81, 50 → −0,11 (−0,20–0,00), h 67, n 35 |
| Flachdach grau | 110, 112, 118, 105 | −0,02 | gleich | 2,5–3 m | | (unter Dach) | orange Ziegel (Sonne) 211, 155, 121, 141 → −0,20; helle Flachdächer NDVI −0,26 bis −0,30 |
| Pflaster im Schatten | 54, 56, 74, 40 | −0,16 | gleich | 0 | hell 61 – über `HELL_SCHATTEN`, bleibt befestigt (beschattetes Pflaster ist Pflaster) | 56, 57, 71, 64 → 0,07 (0,01–0,14), h 62, s 0,22, n 26 – wie angenommen über 45 hell | **24, 39, 54, 30 → 0,08 (−0,04 bis 0,23), h 39**, s 0,54, n 109 – tiefer Winterschatten: Rot fast 0, der NDVI steigt (bis 0,4) |
| Erde im Schatten | 39, 33, 34, 31 | −0,10 | gleich | 0 | hell 35 – Schatten → „unklar“, nie befestigt | – | – |
| Auto (NEU) | – | – | – | 0–1,5 m (2024) | nicht vorschlagen | 103, 123, 153, 115 → 0,04, n 4 (weiß bis 237 hell) | 21, 37, 55, 28 → 0,14 (dunkel im Schatten), n 4 |
| Beet-Erde im Winter (C12, `beeterde`) | 124, 118, 106, 127 | 0,01 | gleich | 0 | Sättigung 0,15 – unter der Erde-Regel (ab 0,25): „nicht grün und flach“ wie Pflaster (so im Probegarten, 8.10) | Beet/Erde/Mulch s 0,13 (oben) | – |

**Was die echten Werte sagen** (Folgen in Abschnitt 8):

- Der NDVI **unbewachsener Flächen hängt am Flug**: Pflaster in der Sonne
  +0,06 im April, −0,19 im Februar. Eine feste Grün-Schwelle passt nicht zu
  beiden – die Schwelle je Garten nach Otsu ist richtig.
- **Schatten im Winter** (Roxel, Sonne 29° hoch): Rot fällt fast auf den
  Dunkelwert des Bilds (0,5-%-Quantil: Rot 10, Grün 24, Blau 39, Infrarot
  21), der NDVI von beschattetem Pflaster steigt auf 0,1 bis 0,4. Im
  Frühjahrsschatten (Coesfeld, Dunkelwert Rot 42, Infrarot 54) behält Rasen
  gut 60 % seines Infrarots (angenommen: 25 %) und ist mit NDVI 0,3 bis 0,57
  grüner als in der Sonne; Pflaster im Schatten bleibt bei 0 bis 0,15.
- **April ist kein Winter für den Rasen** (NDVI 0,31 wie im Sommer
  angenommen), aber für die Bäume: Unter kahlen Kronen ist der Rasen zu
  sehen, das Höhenmodell (Juni 2024) zeigt dort 3 bis 7 m.
- **Der Pool hat Infrarot** (NIR 128, NDVI 0,01): Die Pool-Regel (NDVI
  höchstens −0,2) findet ihn nicht. Ein einziger Pool in den Daten genügt
  nicht für eine neue Regel (blaue Autos, Planen).
- **Dächer** außerhalb des Katasters sehen aus wie Pflaster (NDVI 0,03,
  hell); helle Dächer im Winter haben einen negativen NDVI wie Pflaster.
- **Nach Abzug des Dunkelwerts** (Prüfung von C11, 8.9) trennen sich die
  dunklen Stoffe: Pflaster im Schatten Roxel −0,28 (−0,47 bis 0,07),
  Coesfeld −0,22; Rasen im Schatten Coesfeld 0,72 (0,40 bis 0,98), in der
  Sonne 0,38. Ein Bildpunkt am Dunkelwert hat in Roxel einen NDVI von 0,35
  (Rot 10, Infrarot 21) – darum taugt der NDVI im tiefen Schatten nicht.

Nachgerechnet mit `werkstatt4/stoffe-pruefen.mjs` (NDVI, ExG, Sättigung,
Helligkeit je Stoff): Ohne Infrarot trennt ExG den Pool (0,14) vom
Sommerrasen (0,41), aber kaum vom Winterrasen (0,20) – darum zusätzlich die
Blau-Regel; Klinker (ExG −0,12) fällt nicht unter die Erde-Regel ohne
Infrarot (ExG ≥ −0,05), Erde (−0,01) schon.

### 3.3 Fälle

| Fall | Grundstück | Inhalt | prüft vor allem |
|---|---|---|---|
| `testgarten` | 40 × 30 m, Szene des Höhen-Nachbaus | Haus, 2 Bäume, Hecke Ost, Häuschen; Boden (örtliche Meter ab Südwest): Terrasse Pflaster x 6–13, y 14–17 (der Dachüberstand deckt y 16,5–17); Weg 1 m **aus demselben Pflaster** x 13–30, y 14,6–15,6; Stellplatz Asphalt x 0–5, y 2–12; Pool x 30–34, y 24–28; Kies x 34–37, y 2–6; Erde-Beet x 2–8, y 27–29,5; Rest Rasen | Kette bis zu den Vorschlägen; Zerlegen Terrasse/Weg; `ERWARTET` des Nachbaus |
| `familie` | 20 × 30 m | Haus mit Schatten; Pflaster-Terrasse mit Pool darin; L-Weg 1 m (Klinker); Stellplatz Asphalt an der Straße neben einer Garage (Kataster); Kiesfläche; Erde-Beet; Holzterrasse; Baum über Rasen; Hecke an der Grenze; Nachbarhaus | alle Arten, Typ, Schatten, Erde, Kies, Pool in Terrasse |
| `reihenhaus` | 7 × 30 m | Rasenstreifen, Terrasse am Haus, Weg 0,9 m an der Seite, Schatten des Nachbarhauses | schmale Formen |
| `winter` | `familie` im März | schwaches Grün, kahle Bäume, lange Schatten | Rasen einzeln, „winterbild“ |
| `kahl` | `familie` im Februar, fast kein Grün | | „kaum Grün“ → keine befestigten |
| `versatz` | `familie`, Infrarot 0,1 m verschoben | | `deckenSich` false, ohne Infrarot, kein Überlaufen |
| `ohneCir` / `andererFlug` | `familie` ohne Infrarot / Infrarot aus dem Winter | | ExG-Weg, `deckenSich` |
| `gross` | 70 × 70 m | | 400.000-Grenze vor jeder Anfrage |
| `schmalweg` | 25 × 25 m | Weg 0,8 × 40 m mit 3 Knicken; Rasen mit Sägezahn-Rand; Kreisbeet | 24 Ecken, Teilen, Regel G, Rechenzeit |
| `loch` | 20 × 20 m | Rasen mit Beet (6 m²) in der Mitte, Krone (r 3 m) über Rasen, Gully 0,3 m² | Teilen, Krone füllen |
| `kachelgrenze` | über x = 451.000 | Flugdatum West ≠ Ost | `einheitlich` false, keine Runde 1 |
| `nachbar` | 20 × 30 m | Rasen geht beim Nachbarn ohne Zaun weiter | nur im Grundstück |
| `autoZelt` | `familie` + Auto (nDOM) auf dem Stellplatz, Zelt (nDOM) auf dem Rasen | | Höhe sperrt nie, Loch gefüllt, Hinweis |
| `neubau` | Garage im Luftbild, nicht im Kataster, nicht im nDOM | | bekannte Grenze (als befestigt vorgeschlagen) → `HINWEIS` |
| `viele` | 60 × 60 m mit 80 kleinen Stücken | | höchstens 60 |
| `teich` | Pool und dunkler Teich | | Teich nie |
| `zweiPflaster` | helle Terrasse, daran Weg aus etwas dunklerem Pflaster (−15 % hell) | | Zauberstab-Stufen |
| `beetAmPflasterWinter` / `beetAmPflasterSommer` (nach der Prüfung von C12) | 20 × 30 m, März / Juni | Beete (Winter kahle Erde, Sommer bepflanzt und 0,5 m hoch) an einem Stellplatz aus Asphalt (3 × 6 m an der Straße), an einer Terrasse (6 × 3 m) und an einem 1 m breiten Weg, dazu ein Weg mitten durch ein Beet von 16 × 8 m; wie die Nutzerin zeichnet: `beetGezeichnet(stelle, d)` (d m über das Pflaster, negativ: zu schmal) | Kante nachziehen, Sommer ohne Wirkung (8.10) |
| `beetImPflasterWinter` / `beetImPflasterSommer` (nach der Prüfung von C12) | 20 × 10 m | ein kleines Beet (0,8 × 0,8 m) mitten in einer Terrasse, eine Beet-Bucht (1,2 × 1 m) in einer Terrasse von 54 m² (`BEETE_IN_PFLASTER`) | kein Füllen, kein Abkürzen über ein gezeichnetes Beet |
| `beetAmHolzWinter` (nach der Prüfung von C12) | 20 × 12 m, März | ein 1 m breiter Holzsteg an kahler Erde – fast gleich gefärbt | die Farbe sagt nichts → die gezeichnete Kante |
| `gezeichnetesBeet` (C12) | 20 × 25 m, Flug im März | Rasen; entlang der Nord- und Ostgrenze ein 1,5 m breiter Pflanzstreifen aus kahler Erde (`beeterde`, sieht aus wie Pflaster), darin drei Bodendecker-Flecken, die an den Rasen stoßen; Pflasterweg 1 × 15 m im Rasen; Straße vor dem Grundstück. Das Beet, wie die Nutzerin es zeichnet: `BEET_GEZEICHNET` | Option `bekannt` (8.10) |

**Abwandlungen** (Schleifen in den Tests, gegen Überanpassung): 5 Saaten ·
Helligkeit ±15 % · Grün ±20 % · Unschärfe 0,4–0,9 Bildpunkte · Szene gedreht
0°, 17°, 45°. Jeder Sollwert gilt in **jeder** Abwandlung.

### 3.4 Wahrheit und Maße

- Wahrheit je Bildpunkt: die Klasse des obersten Stücks an der Bildpunktmitte;
  je Fläche der Ring in UTM mit `typ` (`rasen`, `terrasse`, `weg`,
  `stellplatz`, `pool`, oder `null` = nicht vorzuschlagen: Erde, Beet, Teich),
  auf das Grundstück geschnitten. Rasen unter einer Krone zählt als Rasen.
- **IoU** = |A ∩ B| / |A ∪ B| (`polygon-clipping`, UTM).
- **Treffer:** eine wahre Fläche (ab Mindestgröße) hat einen Vorschlag
  derselben Familie mit IoU ≥ 0,5 (geteilte Teile zählen zusammen).
  **Trefferquote** = Treffer / wahre Flächen.
- **Flächenfehler** je Familie = |Σ Vorschläge − Σ Wahrheit| / Σ Wahrheit.
- **Fehlalarm:** Vorschlag, der zu weniger als 50 % auf Wahrheit seiner
  Familie liegt. **Typ richtig:** Treffer mit demselben Typ.

### 3.5 Sollwerte

**Flächen (`flaechen.js`, über `ausFlaechen`/`ordne` wo genannt)**

| Prüfung | Fälle | Sollwert |
|---|---|---|
| Rasen | testgarten, familie, reihenhaus, loch, nachbar (Sommer) | Trefferquote 100 % (≥ 4 m²); IoU aller Rasen gegen allen wahren Rasen ≥ 0,90; Flächenfehler ≤ 5 %; mindestens ein Rasen in Runde 1 |
| Rasen im Winter | winter | IoU ≥ 0,80; Flächenfehler ≤ 10 %; alle mit „winterbild“, Sicherheit ≤ 0,55, Runde 2 |
| Rasen ohne Infrarot | versatz, ohneCir, andererFlug | `deckenSich` false bzw. `cir` null; IoU ≥ 0,75; zusammen ≤ 1,15 × Wahrheit; alle „ohne-infrarot“, Runde 2 |
| Schatten | familie, reihenhaus, winter | Sommer: ≥ 80 % des beschatteten Rasens in Rasen-Vorschlägen; immer: Schatten auf Rasen oder Erde ≤ 5 % jedes befestigten Vorschlags |
| Befestigt | testgarten, familie, reihenhaus (Sommer) | Trefferquote ≥ 90 % (≥ 2 m², Wege ≥ 0,8 m); IoU je Treffer ≥ 0,80 ab 6 m², ≥ 0,65 darunter, Wege ≥ 0,70; Typ richtig ≥ 80 %; Flächenfehler ≤ 10 % |
| Terrasse mit Weg aus demselben Pflaster | testgarten | zwei Vorschläge: Terrasse (am-haus) und Weg, je IoU ≥ 0,75; eine 3 × 4 m-Kiesfläche ist kein Weg |
| Erde, Beet, Teich | familie, testgarten, teich | kein Vorschlag liegt zu mehr als 20 % darauf |
| Kies / Holz / Klinker | familie, testgarten | gefunden (IoU ≥ 0,70 / 0,75 / 0,75), Kies mit „kies“ |
| Pool | familie, testgarten, teich | IoU ≥ 0,85, Typ pool; in `familie` die Terrasse darum ohne Loch |
| Kaum Grün | kahl | keine befestigten, Hinweis „kaum-gruen“ |
| Höhe sperrt nie | autoZelt | Stellplatz eine Fläche (IoU ≥ 0,80); Rasen ohne Zelt-Loch |
| Gebäude, Grundstück | alle | ≤ 0,5 % jedes Vorschlags in einem Gebäude (auch nach dem Vereinfachen) oder außerhalb |
| Ecken | alle, besonders schmalweg | jeder Ring ≤ 24 Ecken, ohne Selbstüberschneidung, Regel G; Teile zusammen ≥ 97 % der Ausgangsform |
| Obergrenze | viele | höchstens 60 (über `ordne`) |
| Rahmen | gross | `"zu-gross"`, **0 Anfragen** |
| Kachelgrenze | kachelgrenze | `einheitlich` false; Rasen mit „gemischt“, kein Rasen in Runde 1 (über `ausFlaechen`/`ordne`) |

**Zauberstab (`zauberstab.js`)**

| Tipp auf | Sollwert |
|---|---|
| Rasen (familie) | IoU ≥ 0,90 mit dem zusammenhängenden wahren Rasen um den Tipp |
| Rasen im Schatten (Sommer) | IoU ≥ 0,80 |
| Terrasse, Pool | IoU ≥ 0,85 |
| Weg 0,9 m | IoU ≥ 0,70 |
| Auto im nDOM auf dem Stellplatz (Typ Stellplatz) | `geht`, IoU ≥ 0,80 mit dem Stellplatz, kein Hinweis |
| Zelt im nDOM (Typ Rasen) | `geht`, Hinweis „hoch“ (über `vorpruefeTipp`), IoU ≥ 0,85 |
| zweiPflaster | Start = Terrasse (IoU ≥ 0,85); „Größer“ = beide (IoU ≥ 0,85); „Kleiner“ wieder Terrasse |
| nachbar | ≤ 0,5 % außerhalb des Grundstücks |
| Dach, Typ Rasen / Gartenhaus | `geht: false`, „gebaeude“ / `geht` |
| versatz, ohne Infrarot gerechnet | IoU ≥ 0,85 (Gegenprobe mit erzwungenem versetztem Infrarot nur als `HINWEIS`) |
| außerhalb | `geht: false`, „ausserhalb“ |

**Rechenzeit** (Node 22, Median aus 5 Läufen, gemessen und im Bericht genannt)

| Schritt | Sollwert | **echt, Node** (C11, 25.12.2026; Median aus 5 nach einem Vorlauf, Spanne) | **echt, iPhone** (Hol-Seite, 24.12.2026, im Web Worker, Stand vor C11; Median aus 3, Spanne) |
|---|---|---|---|
| `analyseRaster`, 190.000 Bildpunkte | ≤ 60 ms | Garten (198.602): 5 ms (5–6); Roxel (384.400): 14 ms (10–17) | Garten 12 ms (8–12); Roxel 13 ms (8–18) |
| `deckenSich`, 400.000 (ohne Versatz-Suche) | ≤ 30 ms | Garten 1 ms, Roxel 2 ms | – |
| `erkenneFlaechen`, 190.000 / 400.000 | ≤ 150 ms / ≤ 400 ms | Garten 142 ms (108–150; vorher 133); Roxel **101 ms** (90–134; vorher 265 – ohne die 41 falschen Rasen-Stücke). Nach der Prüfung (8.9, Maschine stark ausgelastet): Garten 118–179 ms, Roxel 111–130 ms – im Rauschen wie vorher (Garten 132–247, Roxel 87–147 ms) | Garten **181 ms (149–217) – über 150 ms, schon vor C11**; Roxel 343 ms (282–420); mit Raster zusammen 193 und 356 ms |
| Zauberstab je Tipp (60 × 60 m) / `form(i)` | ≤ 40 ms / ≤ 15 ms | Tipp: Garten 6 ms (5–27), Roxel 13 ms (8–23); `form(start)`: Garten 13 ms (1–36), Roxel 18 ms (5–209) – **über 15 ms** bei großen Flächen mit vielen Löchern | Tipp 7 ms (7–18) und 13 ms (8–39); `form` 24 ms (19–30) und 25 ms (17–106) |
| `hoechstensEcken`, langer schmaler Weg | ≤ 20 ms | – | – |
| Generator je Fall | ≤ 1 s; alle neuen Tests zusammen ≤ 20 s | `tests/luftbild-echt.test.mjs` rund 15 s (3 Orte, 23 Gärten, 5 Abwandlungen des Blocks, 3 von Roxel, Zauberstab) – vorher 4,5 s | – |

Das iPhone rechnete etwa **1,3-mal so lang** wie Node (Garten 181 gegen
133 ms, Roxel 343 gegen 265 ms; je nach Messweise 1,1- bis 1,9-mal) – nicht
2- bis 4-mal wie im Abschnitt 5 befürchtet, aber auch nicht gleich schnell
(so stand es hier vor der Prüfung). Über dem Sollwert liegen am iPhone
**`erkenneFlaechen` im Garten (181 ms, Sollwert 150 ms – schon vor C11)**
und `form(i)` bei großen Rasenflächen (17 bis 106 ms; die Schwelle von 15 ms
stammt aus künstlichen Flächen mit glatten Rändern). Für die Bedienung
reicht beides (C8 rechnet Teil B im Web Worker, `form(i)` bleibt unter
0,25 s); offen in 8.6. Der Test nennt die Werte des iPhones fest als
`HINWEIS (offen)`; seine Grenzen in Node liegen beim 2- bis 3-Fachen des
Sollwerts (vorher 5- bis 30-mal über dem Gemessenen).

Weicht ein Bau-Agent begründet von einem Sollwert ab, steht der Grund im
Bericht und als Kommentar am Test – Prüfungen werden nie abgeschwächt, um grün
zu werden.

---

## 4 Reihenfolge

### Jetzt: nur neue Dateien (ohne Netz zu den Landesdiensten)

**C1 + C4** – `src/analysebild.js`, `src/umriss.js`,
`tests/luftbild-kuenstlich.mjs` (Grundgerüst: Stoffe, Zeichnen, Höhen,
Wahrheit, Maße, Fälle `testgarten`, `familie`, `versatz`, `ohneCir`,
`andererFlug`, `gross`, `schmalweg`, `loch`, `kachelgrenze`);
`tests/analysebild.test.mjs` (Rahmen auf dem 0,15-m-Gitter samt Beleg-BBOX,
Grenze, Adressen, Flugdatum, `deckenSich` bitgleich/versetzt/anderer Flug,
`ladeAnalysebild` mit nachgestelltem `holen`: Fehlerfälle, Zeitgrenze, Abbruch
vorher = 0 Anfragen, Abbruch mittendrin, nichts gemerkt; Ablage: einmal je
Garten, Fehler nicht gemerkt, `leere()` bricht ab; `analyseRaster`: NDVI/ExG
der Stoffe, Höhe, Masken am Rand ≤ 1 Bildpunkt daneben; Selbstprüfung des
Generators: Infrarot bitgleich, gleiche Szene in verschiedenen Rahmen);
`tests/umriss.test.mjs` (alle Funktionen aus 2.2, Rechenzeit schmaler Weg).
Beide in `package.json`.

**C2 + C3** – `src/flaechen.js`, `src/zauberstab.js`,
`tests/flaechen.test.mjs`, `tests/zauberstab.test.mjs`; fehlende Fälle im
Generator ergänzen (`reihenhaus`, `winter`, `kahl`, `nachbar`, `autoZelt`,
`neubau`, `viele`, `teich`, `zweiPflaster`); Sollwerte 3.5 mit allen
Abwandlungen.

**C5 + C6** – `src/flaechenvorschlaege.js`, `tests/luftbild-nachbau.cjs`,
`tests/flaechenvorschlaege.test.mjs` (Vorschlagsformat; Herkunft ohne
Flugdatum ohne `stand`; Runde 1 nur sichere Sommer-Rasen, befestigt/Pool nie,
auch nach `bereinigeVorschlaege` aus `gaerten.js` – fehlende Merkmale als
`HINWEIS (offen)`; ≤ 60; Rang-Regel „schon im Plan“ samt Pool in gezeichneter
Terrasse und Rest-Rasen; erledigt per Innenpunkt und Familie, neueres
Flugdatum; `erledige` ohne Ersatz-Stand; `entfallenDurch`; `alsObjekt` und
`zauberstabObjekte` bestehen `pruefeObjekte`; alle Texte wörtlich, Einzahl und
Mehrzahl, Rundung; Statuszeile „Rasen und Wege · 1 von 3“ und Ersatzform;
`LAENGSTE_TEXTE`; `vorpruefeTipp`: Höhe nie Sperre, Hinweis nur Rasen/Beet),
`tests/luftbild-nachbau.test.mjs` (Antworten auf BBOX/WIDTH/HEIGHT, gleiche
Szene in überlappenden Rahmen, Infrarot bitgleich, Betriebsarten, „weiter“
für Kartenkacheln, `ERWARTET`).

Danach (laut Ablauf): zwei Prüfungen parallel (Rechnen, Einbau), dann Funde
beheben. Nach jeder Stufe sichern (`claude/wip-schritt4`).

### Später: Einbau – erst wenn Schritt 2 fertig ist, nicht gleichzeitig mit dem Einbau von Schritt 3 (beide ändern `editor.js` und `main.js`)

- **C7 Daten und Dienst:** Änderungen aus 2.7 an `gaerten.js`, `main.js`,
  `luftbildzeile.js`; Ablage je Editor-Sitzung (hält auch die Höhen, die
  B9 aus Schritt 2 dann über die Ablage holt – Abbrüche kommen dort als
  `HoehenFehler("abgebrochen")` und sind still zu behandeln);
  `ladeAnalysebild` mit `bekannteDaten` aus der Luftbild-Zeile;
  `speicher.test.mjs`.
- **C8 Teil B in der Prüfung:** Bei „Automatisch erfassen/ergänzen“ laden
  Luftbild und Höhen parallel; **Teil A startet, sobald die Höhen da sind**;
  Teil B wird gerechnet, sobald Luftbild, Höhen und Gebäude da sind, und als
  **eigener Schritt** im Verlauf gespeichert (Feld `flaechenvorschlaege`).
  Geprüft wird Teil B nach Teil A (auch wenn Teil A leer ist; nach „Später“
  beide offen, beim nächsten Mal A vor B). Während Teil B zeigt die Karte das
  aktuelle Luftbild (`zeigeAktuelles()`, auch wenn das Sommerbild von Hand an
  war; danach bleibt es aus). „Alle n übernehmen“ für die sicheren Rasen = ein
  Schritt. `entfallenDurch` für beide Felder nach jeder Änderung von Hand.
  „Automatisch ergänzen“ ersetzt `flaechenvorschlaege.offen` (erledigt bleibt).
  Fehler/Grenzen mit den Texten aus `FV.LEISTE` (`hinweisNachSuche`); Teil A
  läuft dabei normal weiter.
  **Prüfung (Einbau):** `pruefung.js` und `vorschlagkarte.js` bekommen den
  Baustein als Angabe T (2.7). Teil B wird erst beim **Übergang von A zu B**
  (oder bei „Später“/Schließen) als eigener Schritt in den Verlauf
  eingetragen – bis dahin nur bereitgehalten: Sonst läge sein Schritt
  zwischen den Antworten auf Teil A, und das nächste „Rückgängig“ nähme Teil
  B statt der letzten Antwort weg. Beim Übergang: `pruefungEndet()` für Teil
  A, dann `pruefungBeginnt({ sommerbild: false })` für Teil B (F4).
  „Restfläche als Rasen“: `FV.entfallenDurch(offen, [neuerRestRasen])` eigens
  aufrufen – `handAenderungen` lässt den Rest-Rasen aus.
  **Rechenzeit:** Typische Gärten 3–120 ms (Coesfeld), Extremfälle der
  künstlichen Bilder (441 Platten in einem Rasen, Ringe) bis gut 1 s in Node
  – am iPhone das 2- bis 4-Fache. Darum rechnet C8 Teil B (`analyseRaster`,
  `erkenneFlaechen`, `ausFlaechen`, `ordne`) in einem **Web Worker** (reines
  Rechnen auf Typed Arrays, ohne Karte) – die Oberfläche hängt dann nie;
  ersatzweise in Häppchen mit `setTimeout` zwischen den Familien.
- **C9 Zauberstab:** Zeile „Frei zeichnen / Rechteck / Zauberstab“ für
  Flächen-Typen (nicht für den Rest-Rasen). Beim ersten Gebrauch Luftbild
  (und Höhen) laden, Hinweis `zLaedt`; zu großes Grundstück: Knopf
  ausgegraut mit `zZuGross`. Tipp → gestrichelte Vorschau, Leiste mit
  „Kleiner“, „Größer“, „Übernehmen“, rotem „Abbrechen“; ein weiterer Tipp
  setzt neu an; das Werkzeug bleibt gewählt (wie bei Bäumen). Übernehmen = ein
  Schritt für „Rückgängig“, Objekte aus `FV.zauberstabObjekte(form, typ,
  flug)` (mit dem ganzen Flug – Datum je Ring). Esc bricht ab.
  **Keine Tasten +/−.** Karte zeigt das aktuelle Luftbild
  (`pruefungBeginnt({ sommerbild: false })`). Die Leiste zeigt genau einen
  Satz aus `FV.zauberstabHinweis` (Vorrangregel; `stufe`, `stufen` – die
  Zahl oder gleich `erg.stufen` –, `grenzeGefunden` und `hinweis` aus dem
  Zauberstab), bei Ablehnung
  `FV.tippText(grund)` – auch „keine-flaeche“. Gebäude: die des Katasters
  UND `FV.gebaeudeAusPlan(objekte)` (von Hand gezeichnete). **Platz am
  kleinsten Handy (gemessen, Prüfung):** Die Zeile „Frei zeichnen / Rechteck /
  Zauberstab“ ist bei 320 px 7 px zu breit – dort Segmente schmaler
  (`padding 7px 10px`) oder kürzer beschriften; „Kleiner“ und „Größer“
  nebeneinander kompakt, damit die Knöpfe in zwei Reihen passen.
  `platzFuerLeiste` misst den Zauberstab-Zustand mit
  (`FV.LAENGSTE_TEXTE.zauberstab`: höchstens 3 Zeilen bei 320 px, 2 bei
  375 px – gemessen in Chromium mit der Gestaltung aus Schritt 2).
- **C10 Browser-Tests und Doku:** `tests/rasenwege.test.cjs` mit
  Luftbild-, Höhen- und Kataster-Nachbau, Desktop und iPhone SE: ganzer
  Ablauf A → B, Runde 1 Rasen, Einzelprüfung, Rückgängig je Teil (auch: Teil
  B kommt an, während Teil A schon beantwortet wird), Neuladen, Winter, ohne
  Infrarot, Dienst aus, zu groß, Zauberstab (Rasen, Weg, Auto im nDOM,
  Kleiner/Größer, Hinweis, außerhalb, Gebäude – auch ein von Hand
  gezeichnetes Gartenhaus, keine-flaeche). Dazu „Winterbild, Flugdatum kommt
  spät (Nachbau langsam), Teil A leer → Teil B ohne Sommerbild“.
  **Was dafür fehlt (Prüfung):** `hoehen-nachbau.cjs` um `{ auto: true }`
  erweitern (ein etwa 1,5 m hoher Kasten auf dem Stellplatz, nur im
  Höhenmodell) und `ERWARTET` dafür ergänzen; die Antworten des Archivs
  (Sommerbild, `wms_nw_hist_dop`) und einfarbige Kacheln übernimmt der Test
  wie in `zeichnen.test.cjs` (`ARCHIV_INFO`) – der Luftbild-Nachbau
  beantwortet sie nicht. Die Gebäude kommen aus `katasterGml` des
  Höhen-Nachbaus (seine Welt, `OST0` 451000 – der Kataster-Nachbau aus
  Schritt 2 hat eine andere, `OST0` 451035,59). Beim Zauberstab beginnt jede
  Form im Nachbau bei der kleinsten Stufe: „Kleiner“ ist am Anfang aus,
  prüfen lässt sich „Größer“ und zurück. `CLAUDE.md`: Stand,
  Projektstruktur, Tests.

### Danach

- **C11 Abstimmung an echten Bildern** – sobald `www.wms.nrw.de` von hier
  erreichbar ist (nicht umgehen), sonst mit Bildern, die die Nutzerin von
  öffentlichen Orten schickt (eine kleine Hol-Seite mit fertigen Adressen für
  Farbe, Infrarot und Flugdatum; kein privater Ort). Öffentliche Orte: der
  Coesfelder Block (wie `tests/daten/hoehen/A_coesfeld_block.*`) und
  Münster-Roxel. Prüfen: Infrarot wirklich bitgleich, CORS für PNG, größte
  Bildgröße, PNG-Größe, Flugdatum je Kachel, NDVI der Stoffe (Tabelle 3.2).
  Von Hand eingezeichnete Wahrheit, `STANDARD` nachstellen (Grund im
  Kommentar), echte Bilder unter `tests/daten/luftbild/` mit Prüfungen wie in
  `erkennung.test.mjs`. Lizenz: Datenlizenz Deutschland – Zero.
  **Erledigt am 24./25.12.2026** (Bilder über die Hol-Seite, Wahrheit von
  Hand, `STANDARD` nachgestellt, `tests/luftbild-echt.test.mjs` in
  `npm test`) – Ergebnis in Abschnitt 8. Was offen bleibt, geht an C12.
- **C12 Probegarten der Nutzerin (F3):** Teil B und Zauberstab an ihrem
  Garten, Vergleich mit ihrem Plan. Nur allgemeine Änderungen an `STANDARD`
  gehen ins Projekt – beschrieben ohne ihre Adresse.
- **C13 Veröffentlichen (F5):** `npm test` und alle Browser-Tests grün,
  C11 und C12 erledigt, dann in den Live-Zweig (Arbeitsweise in `CLAUDE.md`)
  und der Nutzerin Bescheid geben.

---

## 5 Risiken

| Risiko | Folge | Gegenmittel |
|---|---|---|
| Keine echten Bilder bis C11 | Schwellen passen zu den künstlichen Bildern, nicht zur Wirklichkeit | alle Werte in `STANDARD`; Abwandlungen statt eines festen Bilds; C11 Pflicht vor C13 – **erledigt** (Abschnitt 8): zwei Orte, Frühjahr und Winter; ein Probegarten (C12) und ein Sommerbild fehlen noch |
| Infrarot doch nicht bitgleich (Dienst ändert sich) | Teil B oft „ohne Infrarot“, Rasen nur einzeln | `deckenSich` mit Versatz-Auskunft; in C11 messen, wie oft |
| nDOM älter als das Luftbild | neue Terrasse, gefällter Baum, Auto/Zelt im nDOM | Höhe sperrt nie am Tipp; Höhe nur als „flach/hoch“; Hinweis bei Rasen/Beet |
| Neues Gebäude weder im Kataster noch im nDOM | Dach als Terrasse/Stellplatz vorgeschlagen | ehrliche Begründung; einzeln (F2); Fall `neubau` als `HINWEIS` |
| Lange Schatten im Winterbild (März ≈ 30° Sonne) | wenig befestigte Vorschläge, Rasenrand weicht ab | Schatten nie befestigt; „schatten“-Begründung; Rasen einzeln; **gemessen (Roxel, Februar): im tiefen Schatten täuscht der NDVI (Pflaster bis 0,4) – bei „kaum Grün“ ist Schatten nie Rasen, und Grün zählt nur nach Abzug des Dunkelwerts (8.9: auch mit Dunst und ohne „kaum Grün“ – nachgestellt, ein echtes Winterbild mit Rasen fehlt)** |
| Beet, kahle Erde, Kies, Holz verwechselt | falscher Typ | Erde-Regel, „kies“-Merkmal, ehrliche Texte, F2; **C12:** kahle Beet-Erde im Winter (Sättigung 0,13) sieht aus wie Pflaster – ist das Beet gezeichnet, deckt es Befestigtes ab (B1), und es wird nicht noch einmal erkannt (B2, 8.10); ein deutlich zu schmal gezeichnetes Beet lässt einen Streifen als „Weg“ übrig (einzeln); **nach der Prüfung:** beides nur ohne Sommerbild, die Kante zum Pflaster nach der Farbe nachgezogen – gleich gefärbt (Holz an brauner Erde) gilt die gezeichnete Kante, ein Beet darüber schneidet dann ab |
| Flugdaten verschieden im Rahmen (Kachelgrenze) | Schwelle mischt Jahreszeiten | `einheitlich` false → Rasen einzeln |
| Rechenzeit am iPhone (2–4 × langsamer) | Ruckeln bei großen Gärten | Sollwerte in Node mit Abstand; Pause vor dem Rechnen (C8); Fenster beim Zauberstab – **gemessen (C11): das iPhone braucht etwa 1,3-mal so lang wie Node** (193 und 356 ms je Garten im Web Worker; `erkenneFlaechen` im Garten 181 ms – über dem Sollwert 150 ms) |
| Speicher (bis ≈ 15 MB je Garten) | ältere iPhones | nur eine Sitzung, `leere()` beim Schließen |
| Datenmenge mobil (0,3–1,4 MB; **gemessen 1,1–2,1 MB**) | Volumen | nur auf Knopfdruck, je Sitzung einmal |
| Canvas-Rückfall (Safari < 16.4) verrauscht Farben | `deckenSich` false | dann ohne Infrarot – ehrlich gemeldet |
| Schnittstelle der Prüf-Karte aus Schritt 2 noch im Bau | C8 muss nachziehen | gleiche Namen (Festlegung D); C8 erst nach Schritt 2 |
| Gleichzeitiger Einbau mit Schritt 3 | Konflikte in `editor.js`/`main.js` | nacheinander |
| Geodienste sperren die Arbeitsumgebung weiter | C11 verzögert | Bilder von der Nutzerin (öffentliche Orte); Sperre nicht umgehen |
| Format 5 schon veröffentlicht | alte Fenster verlieren das neue Feld | Format 6 (Festlegung E) |
| Höhenmodell vom Sommer, Luftbild vom Frühjahr (fast immer: das Land fliegt ohne Laub) | Rasen unter kahlen Kronen fehlt (Coesfeld: 18 von 43 Rasen-Punkten in der Sonne im Garten); Zauberstab unter einer Krone ohne Höhenkante | Rasen einzeln mit ehrlicher Begründung („unter Bäumen kann Rasen fehlen“); Zauberstab: Boden aus dem Umkreis (C11, nur für Rasen und Beet – an 21 Tipps im Mittel besser, an 5 schlechter); eine bessere Kronen-Regel offen (Abschnitt 8) |
| Abgestimmt und geprüft an denselben zwei Orten (kein Halteset) | eine Regel passt nur zu diesem einen Bild (vor der Prüfung: Roxel mit 12 Stufen Dunst wieder 31 falsche Rasen; ein Coesfelder Garten mit 10 % mehr Licht auf der Winterschwelle) | Regeln relativ zum Bild (Dunkelwert, Gruppen statt einer festen Grenze), Abwandlungen der echten Bilder im Test (8.9); das echte Halteset ist C12 – erst messen, dann stellen |

---

## 6 Was bewusst nicht in Schritt 4 kommt

- Beete und Teiche vorschlagen (Entscheidung 1.2/12).
- Teil B auf dem Sommerbild, Infrarot aus dem Archiv (F4: `teilBSommerbild`
  false).
- Bäume, Hecken, Gartenhäuser aus dem Luftbild (bleibt beim Höhenmodell).
- Zauberstab für Linien (Zaun, Hecke) und Bäume; Zauberstab und Teil B für
  Grundstücke über 400.000 Bildpunkte (kein Kacheln).
- Flächen mit Löchern als Objekt (`multi` gibt es nur für den Rest-Rasen),
  Zusammenführen von Teilen.
- Stoffe erkennen (Platten, Holz, Pflaster) über das Merkmal „kies“ hinaus.
- Lernen aus den Antworten (Schwellen je Nutzerin).
- Luftbilder speichern (localStorage) oder offline bereithalten.
- Umbau von `erkennung.js` auf `umriss.js` (später aufräumen; jetzt kein
  Risiko für die eingestellte Erkennung).
- ALKIS `ave:Nutzung` (zu grob für Gärten).
- Sonnenkarte und Boden (Schritt 5), Planansicht (Schritt 3).

---

## 7 Fragen an die Nutzerin (aus der Prüfung, vor C8/C9)

1. **Ein Rasen in vielen Stücken. – Entschieden am 25.12.2026: (a) so lassen
   („Rasen in Stücken“, siehe F6 in 1.1).** Gefragt mit den Zahlen unten und
   mit (c) als Empfehlung; die Nutzerin wollte die genaue Form. Ein Plan-Objekt hat keine Löcher; darum
   wird ein Rasen um jedes Beet, jede Terrasse, jeden Pool herum geteilt (im
   Test-Garten 7 Stücke, bei 20 Beeten in einem Rasen 18). Splitter unter
   4 m² kommen schon zum Nachbarstück (behoben); ein klügerer Schnitt durch
   mehrere Löcher zugleich brachte gemessen nicht weniger Stücke (die Teile
   brauchen dann wegen der 24 Ecken öfter eine weitere Teilung). Zur Wahl:
   (a) so lassen; (b) der Rasen geht unter Terrasse, Weg und Pool durch (sie
   liegen im Plan oben – wie der Pool in der Terrasse), Beete bleiben
   ausgespart (keine Beete vorschlagen); (c) deckt der gefundene Rasen fast
   die ganze freie Fläche, statt der Stücke „Restfläche als Rasen“ anbieten
   (der Rest-Rasen darf Löcher haben).
   **Gezählt an den echten Orten (C11):** In den 17 Wohngärten des Coesfelder Blocks (April) kommen 1
   bis 11 Rasen-Stücke je Garten, im Median 6, zusammen 99. Im Garten
   „coesfeld-garten“ (844 m², 385 m² Rasen laut Wahrheit) sind es 8 Stücke
   mit 283 m²: der große Rasen (356 m²) in 5 Stücken, der Streifen am Haus
   (29 m²) in 3. In Roxel (Winterbild, kein Rasen) kommen keine mehr (vor
   der Abstimmung 41 – alle falsch).
2. **Breite der Wege mit Randzugabe – mit den Daten aus C11 nicht zu
   entscheiden** (nach der Prüfung berichtigt; vorher stand hier
   „entschieden: mit Randzugabe“). `zauberstab.js` `randzugabe: true` bleibt
   vorerst – **offen für den Probegarten (C12)**; der Nutzerin nicht
   vorgelegt (der Unterschied ist kleiner als ein Bildpunkt – eine Frage
   der Messung, nicht des Geschmacks). Gemessen
   mit dem Zauberstab (Typ Weg, Tipp in der Mitte der Querlinie, Breite der
   ersten Form entlang der Linie; seit der Prüfung zählen aneinanderstoßende
   Teile der Form zusammen – vorher wurde nur eins gemessen, an W1.1 ohne
   Randzugabe 0,70 statt 0,88 m) an den Querlinien der Wahrheit:
   - alle **11 auswertbaren ohne den Weg mit Randsteinen** (auch die
     unsicheren: Kanten im Schatten oder weich): **mit Randzugabe im Mittel
     0,16 m daneben (im Schnitt 0,09 m zu breit), ohne 0,13 m (0,03 m zu
     schmal)**.
   - die **5 sicheren** davon (Plattenweg 0,91–0,96 m, Fußweg an der Hecke
     1,05–1,15 m): mit 0,12 m (+0,08), ohne 0,11 m (−0,08) daneben; mit
     Randzugabe an 3 von 5 näher.
   - nach der Breite: unter 1 m (4 Linien) mit +0,16 m, ohne −0,01 m; ab
     1 m (7) mit +0,06 m, ohne −0,04 m.
   - Nur mit dem **Weg mit Randsteinen** (W3, 1,21–1,25 m) liegt „mit“ vorn
     (7 sichere: 0,18 gegen 0,19 m) – dort fasst der Zauberstab aber nur das
     Pflaster innen (0,68 m) und misst die Wegbreite gar nicht; jede
     Verbreiterung wirkt dort „näher“.
   - Im künstlichen 0,8-m-Weg: Überdeckung mit Randzugabe 0,84, ohne 0,94.
   Die Unterschiede sind kleiner als ein Bildpunkt (0,15 m) und als die
   Genauigkeit der Wahrheit (± 0,15 m); für schmale Wege ist „ohne“ etwas
   genauer. 8 der 21 Querlinien waren nicht auswertbar (der Zauberstab lief
   über oder zerfiel; darunter die sicheren W1.2 und zwei von W3). Die
   Prüfung in `luftbild-echt.test.mjs` sichert die Genauigkeit an Wegen mit
   dem STANDARD, nicht die Entscheidung – beide Varianten bestehen sie.
3. **Kleine gezeichnete Flächen im Rasen (aus der Prüfung von C12, offen –
   der Nutzerin noch nicht vorgelegt).** Seit C12 endet ein Rasen-Vorschlag
   an jeder gezeichneten Fläche (`bekannt`, 8.10). Eine Fläche mitten im
   Rasen wird so ein Loch, und ein Plan-Objekt hat keine Löcher: Jedes Loch
   kostet ein Rasen-Stück mehr – auch ein Beet von 0,3 × 0,3 m (im
   Test-Garten 8 statt 7 Stücke). Sechs Beete von je 1 × 1 m machen 18
   Stücke, davon 8 nicht mehr in Runde 1 („Alle übernehmen“ fasst 10, der
   Rest ist einzeln zu bestätigen). Zur Wahl: (a) so lassen (die genaue
   Form, wie in Frage 1 entschieden); (b) kleine gezeichnete Flächen (etwa
   bis 2 m²) füllt der Rasen – er läuft unter ihnen durch, sie liegen im
   Plan ohnehin oben (die Zahl auf dem Etikett des Rasens ist dann um sie
   zu groß); (c) Runde 1 zählt die Stücke eines Rasens zusammen.

---

## 8 C11 – Ergebnis (25.12.2026)

### 8.1 Daten, Wahrheit und wie gemessen wurde

- **Daten:** drei öffentliche Orte, mit dem iPhone über die Hol-Seite mit
  genau den Anfragen der App geholt (`tests/daten/luftbild/`, Herkunft und
  Prüfsummen in `QUELLE.md`, Lader `tests/luftbild-echt.mjs`): der Garten
  „coesfeld-garten“ (Flurstück 50, 198.602 Bildpunkte), der ganze
  Coesfelder Block (102 m × 102 m) – beide Flug 07.04.2026 – und ein
  gedachtes Grundstück in Münster-Roxel (63 m × 63 m, Flug 27.02.2026, zwei
  Kacheln vom selben Tag). Geprüft: Infrarot und Farbbild **bitgleich**
  (Anteil 1,0 an allen drei Orten), CORS für PNG ja, Bilder bis
  5.000 × 5.000 Bildpunkte, **1,1 bis 2,1 MB** für beide Bilder je Garten
  (2,6 bis 2,9 Bytes je Bildpunkt: Roxel 2,64 im Infrarot und 2,72 in
  Farbe, Coesfeld 2,8 bis 2,9), Flugdatum je 1-km-Kachel.
- **Wahrheit** (von Hand, unabhängig von den Bausteinen; `QUELLE.md`):
  Coesfeld 320 Punkte (130 sicher; 107 im Garten), 10 Flächen, 6 Wege mit
  Querlinien; Roxel 280 Punkte (119 sicher; 187 im Grundstück), 7 Flächen,
  6 Querlinien.
- **Gemessen** wie die App: je Flurstück `analyseRaster` → `erkenneFlaechen`
  → `ausFlaechen` → `ordne` (die eigenen Gebäude des Katasters im Plan).
  Ein Punkt zählt „in Rasen“, wenn er in einem Rasen-Vorschlag liegt (ebenso
  befestigt). Im Block wird jedes der 19 Flurstücke mit Punkten als eigener
  Garten gerechnet (am Block beschnitten), in Roxel zählen die 187 Punkte im
  Grundstück. **Seit der Prüfung (8.9):** jeder Punkt mit der Mitte seines
  Bildpunkts (vorher mit der auf 0,1 m gerundeten UTM-Angabe – Punkt 163
  lag so auf der Straße statt auf Flurstück 63), und gerechnet werden alle
  22 Flurstücke des Blocks (20 davon mit Punkten). Flächen: Überdeckung (IoU) der eingezeichneten Fläche (auf das
  Flurstück geschnitten) mit den Vorschlägen ihrer Familie, die sie
  berühren; Zauberstab: Tipp im Innenpunkt der Fläche mit ihrem Typ. Wege:
  Tipp in der Mitte der Querlinie (Typ Weg), Breite der ersten Form entlang
  der Linie. Werkstatt (nicht im Git): `werkstatt4-c11/abstimmen/`.

### 8.2 Messwerte vorher → nachher (je Ort und Klasse)

„a/b“: a von b Punkten der Wahrheit. Präzision ohne die Punkte „unklar“.

| Ort | Messung | vorher (90cd4bb) | nachher |
|---|---|---|---|
| coesfeld-garten (107 Punkte) | Rasen in der Sonne in Rasen-Vorschlägen | 25/43 | 25/43 |
| | Rasen im Schatten | 11/18 | 11/18 |
| | Punkte in Rasen-Vorschlägen, die Rasen sind | 36/37 | 36/37 |
| | befestigt (Sonne + Schatten) in befestigten Vorschlägen | 9/12 | 9/12 |
| | Punkte in befestigten Vorschlägen, die befestigt sind | 9/13 | 9/13 |
| | Fehlgriffe (Rasen / befestigt) | Rasen: 1 Plane? · befestigt: 1 Vordach?, 1 Kiste? | gleich |
| coesfeld-block (320 Punkte, 19 Flurstücke) | Rasen in der Sonne | 50/88 | 50/88 |
| | Rasen im Schatten | 36/47 | 36/47 |
| | Präzision Rasen | 86/98 | 86/97 |
| | befestigt in der Sonne / im Schatten | 15/30 · 19/26 | **16/30 · 20/26** |
| | Präzision befestigt (Wohnflurstücke) | 33/48 | **35/50** |
| | Rasen auf Dach / Gehölz / Beet / Straße / Auto | 0/36 · 2/34 · 3/11 · 0/15 · 0/4 | gleich |
| | befestigt auf Dach / Beet / Auto | 5/36 · 3/11 · 2/4 | gleich |
| | Gärten mit fester Winterschwelle 0,07 | 3 (Pflaster wurde Rasen) | **0** |
| roxel (187 Punkte) | Rasen-Vorschläge | **41 (630 m²)** | **0** |
| | Punkte in Rasen-Vorschlägen | 53: 37 Pflaster im Schatten, 6 Straße, 4 Gehölz, 1 Auto, 1 unklar, 4 Rasen im Schatten (unsicher) – Präzision 4/52 | **0** |
| | befestigt | 0 (kaum Grün) | 0 (kaum Grün) |

Eingezeichnete Flächen (IoU Vorschläge / Zauberstab, je vorher = nachher,
wo nicht anders genannt):

| Fläche | Vorschläge | Zauberstab (erste Form) |
|---|---|---|
| Coesfeld F03 Rasen im Garten (356 m²) | 0,62 (5 Stücke) | 0,59 (246 m²) |
| F05 Rasen Südwest (119 m²) | 0,74 | 0,55 |
| F10 Rasenstreifen am Haus (29 m²) | 0,69 | 0,24 (läuft in die Einfahrt) |
| F04 Einfahrt (49 m², sehr dunkel) | 0,75 (aber in 5 Stücken: Stellplatz, Weg, Terrasse) | 0,38 (119 m²) |
| F06 Terrasse Nord (23 m²) | 0,40 (meist als „Weg“) | 0,17 |
| F02 Plattenweg (13 m²) | 0,51 | 0,36 |
| F09 Weg mit Randsteinen (5 m²) | 0,51 | 0,01 (läuft über: 665 → 578 m²) |
| F01 Pool (8 m²) | – (nicht gefunden) | 0,80 |
| F07 Beet / F08 Teich (nicht vorschlagen) | 2 % / **36 %** unter Vorschlägen | – |
| Roxel Parkhof (151 m², Schatten) | – (kaum Grün) | 0,87 |
| Kirchplatz West / Fußweg / Hof A | – | 0,41 / 0,58 / 0,40 |
| Gartenweg im Winterschatten (9 m²) | – | 0,05 (läuft über) |

Zauberstab unter kahlen Kronen (Coesfeld, Typ Rasen, Höhe am Tipp 5,9 und
6,1 m): **709 → 574 m²** und **611 → 379 m²** (wahrer Rasen 356 m²), IoU
0,50 → 0,52 und 0,58 → 0,60. An allen 21 Tipps unter Kronen (siehe 8.3/3):
im Mittel 0,47 → 0,51, aber 5 schlechter.

**Weitere Zahlen nach der Prüfung (8.9, Stand nach den Behebungen):** Die
Stichprobe ist im Garten fünfmal so dicht wie sonst im Block (1 Punkt je
6,7 m² gegen 34,8 m²) – ungewichtet zieht der Garten die Präzision hoch.
Nach der Fläche gewichtet (1 / `dichte_je_m2`): im Block Rasen 66 % der
Rasen-Fläche in Rasen-Vorschlägen, Präzision Rasen **85 %** (ungewichtet
89 %); befestigt 62 % (ungewichtet 64 %), Präzision befestigt auf
Wohnflurstücken 73 % (ungewichtet 72 %). Nur auf den sicheren Punkten:
im Block Rasen 56/74, Präzision 56/58; befestigt 18/21. Im Garten
Präzision Rasen 29/29, befestigt 4/4 – die falschen Punkte in Vorschlägen
sind alle unsicher. Mit der Mitte des Bildpunkts und allen 22
Flurstücken: Präzision befestigt auf Wohnflurstücken 36/50 (vorher
berichtet 35/50 – Punkt 163 zählte zur Straße).

### 8.3 Geänderte Werte und Regeln (Grund im Kommentar „C11“)

1. **`flaechen.js` `kaumGruenNurSonne: true` (neu)** – bei „kaum Grün“
   Rasen nur in der Sonne auf flachem Boden (nicht im Schatten, nicht unter
   Kronen, nicht im Saum oder auf der Rampe). Grund: Roxel – im tiefen
   Winterschatten fällt Rot fast auf den Dunkelwert, der NDVI von Pflaster
   steigt auf 0,2 bis 0,4 (Schattenschwelle 0,6 · 0,07 = 0,04); dazu die
   Ränder immergrüner Hecken. 41 → 0 falsche Rasen-Vorschläge. Coesfeld
   (kein „kaum Grün“) und alle künstlichen Fälle unverändert.
2. **`flaechen.js` `trennschaerfeMin` 0,75 → 0,72** – zwei Gruppen in
   Coesfeld (20 von 22 Ausschnitten) 0,736 bis 0,842, eine Gruppe in Roxel
   0,689, künstlich eine Gruppe ≤ 0,59 (so berichtet; nach der Prüfung
   nachgemessen: künstlich eine Gruppe 0,38 bis 0,74, zwei 0,54 bis 0,98 –
   die Trennschärfe allein trennt nicht, darum seit 8.9 `zweiGruppen`). Mit 0,75 galt in 3 Coesfelder Gärten
   die feste Winterschwelle 0,07 statt Otsu (0,165 bis 0,21): Pflaster mit
   NDVI um 0,1 wurde Rasen, Terrassen und Wege fehlten (befestigt im Block
   +2 Treffer, Präzision 33/48 → 35/50). Künstlich ändert sich nur die
   Schwelle der Sommerkachel im Fall „kachelgrenze“ (0,15 → 0,20, alle
   Sollwerte halten).
3. **`zauberstab.js` `bodenWeitAb` 2 m, `bodenWeitM` 4 m, `bodenQuantil`
   0,1 (neu)** – steht am Tipp eine Krone (Median ab 2 m), gilt als Boden
   das 10-%-Quantil der Höhen in 4 m (ohne Gebäude, im Grundstück). Grund:
   Höhenmodell vom Sommer, Bäume im April kahl – die Höhenkante lag über
   6 m, nichts sperrte (Zahlen oben). Nur ab 2 m: Für jede Höhe angewandt
   wurde der Fußweg an der Hecke in Roxel schmaler (IoU 0,58 → 0,42).
   Künstlich unverändert. **„Sonst unverändert“ galt nur für die Tipps in
   der Mitte der eingezeichneten Flächen:** An allen 76 Punkten der Wahrheit
   (Rasen und befestigt) mit Höhe ab 2 m am Tipp war die Regel bei Rasen
   besser (Coesfeld, 36 Tipps: Anteil richtiger Punkte in der Form 67 →
   75 %), bei befestigten Flächen schlechter (Coesfeld, 9 Tipps: 35 → 23 %;
   Roxel, 29 Tipps: 73 → 70 %; Hof A 325 → 520 m²) – darum gilt sie seit der
   Prüfung nur für Rasen und Beet (`bodenWeitTypen`, 8.9). An allen 19
   Rasen-Punkten unter Kronen im Garten und den beiden Tipps oben (21):
   Überdeckung im Mittel 0,47 → 0,51, 10 besser, 5 schlechter (etwa Punkt
   37: 386 m², 0,59 → 96 m², 0,24) – im Mittel besser, aber gemischt.
4. **`zauberstab.js` `randzugabe: true` bleibt** – Frage 2 zunächst als
   „entschieden“ berichtet; nach der Prüfung (Messfehler in der
   Breitenmessung, ohne den Weg mit Randsteinen kein Vorsprung) **offen**
   (Abschnitt 7).
5. **Texte (`flaechenvorschlaege.js`)** – April/Oktober: „Nicht aus dem
   Sommer – unter Bäumen kann Rasen fehlen, Rand bitte prüfen.“ (der Rasen
   ist im April nicht schwächer grün – NDVI 0,31 –, aber unter kahlen Kronen
   fehlt er; vorher „… schwächer grün …“). `LEISTE.kaumGruen(winter, keine)`:
   ohne jeden Vorschlag „Im Winterbild ist kaum Grün zu sehen – Rasen und
   Wege bitte selbst einzeichnen.“ (vorher „… Rasen nur einzeln.“, obwohl
   keiner kam). **Nach der Prüfung (8.9):** im April „… Rand und Fläche
   bitte prüfen.“ (im Block lagen 11 von 97 Punkten in Rasen-Vorschlägen
   nicht auf Rasen), der Oktober behält „… schwächer grün, Rand und Fläche
   bitte prüfen.“ (nicht gemessen), „geteilt“ steht mit im Satz; die Leiste
   ohne Rasen-Vorschlag: „… – Rasen und Wege bitte mit dem Zauberstab oder
   selbst einzeichnen.“

### 8.4 Versucht und verworfen (mit Zahlen)

- **Feste Winterschwelle 0,07 → 0,15** (echter Aprilrasen 0,31, Pflaster
  höchstens 0,15): Die künstlichen Winterfälle (Wintergras 0,14, März)
  scheiterten (3 Prüfungen in `flaechen.test`, 1 im Nachbau). Echten
  Winterrasen gibt es in den Daten nicht – die Änderung hätte nur zum April
  gepasst. Verworfen; die Trennschärfe (oben) löst die drei Gärten.
- **Kronen-Regel: hohe, nicht grüne Nachbarn (Äste, ihr Schatten) zählen
  beim Rand nicht** – fängt den Rasen unter kahlen Kronen: im Garten Rasen
  in der Sonne 25/43 → 39/43, F03 0,62 → 0,79. Aber im Block Rasen auf
  Gehölz 2/34 → 16/34 (Sträucher mit jungem Laub, Gestrüpp), das Beet F07
  2 % → 37 %, der Teich F08 36 % → 78 % unter Rasen; mit „Krone zu 90 % über
  2 m“ bzw. „ab 3 m“ blieben Beet und Teich. Verworfen (kein Rasen auf
  Gehölz) – offen für C12 (Punkt 8.6/1).
- **Zauberstab ohne Schatten-Regel** (`schatten.alphaMin` 5): F04 0,38 →
  0,71, F05 0,55 → 0,84, Kirchplatz 0,41 → 0,72, Gartenweg-Breiten richtig –
  aber F03 Rasen 0,59 → 0,43, Pool 0,80 → 0,73, und die künstlichen
  Schatten-Sollwerte hängen an ihr. Mit den gemessenen Schattenfaktoren des
  Rasens (Infrarot 0,6) wurde Rasen besser, Wege liefen über. Verworfen.
- **Tal-Test im Histogramm** statt Trennschärfe: Die Täler streuen in
  Coesfeld von 0,26 bis 0,93 – nicht trennscharf. Nicht verwendet.
- **NDVI nach Abzug des Dunkelwerts** (0,5-%-Quantil je Kanal) im
  Schatten: trennt an beiden Orten gut (Coesfelder Rasen im Schatten ab
  0,56, Pflaster im Schatten meist darunter, Roxeler Pflaster meist unter
  0), aber im tiefen Winterschatten sind die Reste so klein (1 bis 10
  Stufen), dass das Verhältnis springt. Braucht eine Regel für „zu dunkel
  zum Urteilen“ – für C12 vorgemerkt, nicht eingebaut. **Nach der Prüfung
  doch eingebaut (8.9),** mit genau dieser Regel: Bildpunkte, die zusammen
  weniger als 10 Stufen über dem Dunkelwert liegen, sind „zu dunkel“ – und
  der Abzug entscheidet nur, ob etwas Grünes auch grün ist (er ersetzt den
  NDVI nicht).
- **Nach der Prüfung, verworfen:** eine Schatten-Grenze relativ zum
  Dunkelwert der Helligkeit (45 + Dunkelwert − 25; Coesfeld dann 59):
  befestigt im Schatten im Block 20 → 8 von 26, Präzision befestigt 72 →
  73 % bei weniger Treffern, Präzision Rasen 89 → 87 %. Ebenso „Infrarot
  mindestens 20 über dem Dunkelwert“ statt des Abzugs: Coesfeld verlor 2
  Rasen-Punkte, und der künstliche Winterrasen lag über dem Sollwert
  (Flächenfehler 10,3 %, Sollwert 10 %); mit 12 Stufen ging es, der Abzug
  trennt aber ohne eine feste Zahl in Infrarot-Stufen. Und die Regel auch
  für die Kronen über dem Rasen: Die dunkle Seite einer Krone fiel heraus,
  die Krone galt nicht mehr als Krone (im Fall „testgarten“ 35 m² Rasen
  weniger) – die Kronen prüft sie darum nicht.

### 8.5 Winterbild und Frühjahrsbild – was Teil B tut

- **Februar (Roxel):** kaum Grün (nach der Prüfung 0,8 % des besonnten
  Bodens, vorher gezählt 1,2 %), Schwelle fest. Teil B schlägt nichts vor
  und sagt das ehrlich: „Im Winterbild ist kaum Grün zu sehen – Rasen und
  Wege bitte mit dem Zauberstab oder selbst einzeichnen.“ Wege und Plätze
  gibt es bei kaum Grün ohnehin nicht (1.2/13); Rasen nur, wo er in der
  Sonne auf flachem Boden grün ist – in Roxel nirgends. Der Zauberstab geht
  (Parkhof im Schatten 0,87). **Gilt das nur für dieses eine Bild?** Vor
  der Prüfung ja: Mit 8 Stufen Dunst (alle Kanäle gleich viel heller)
  kamen 3 falsche Rasen zurück, mit 10 schon 8 (53 m²), mit 12 fiel „kaum
  Grün“ weg (Grün-Anteil 10,9 %) und es kamen 31 (506 m²). Seit dem Abzug
  des Dunkelwerts (8.9): mit 10 und 15 Stufen kein Rasen, „kaum Grün“
  bleibt (Grün-Anteil 1,7 und 2,7 %) – geprüft im Test.
- **Ein Winterbild mit grünem Rasen** (nicht „kaum Grün“): Rasen einzeln,
  „Im Winterbild schwächer grün – …“. Echte Daten gibt es dafür nicht;
  nachgestellt an Roxel, indem „kaum Grün“ abgeschaltet wird: vorher 30
  falsche Rasen-Vorschläge (461 m²) auf beschattetem Pflaster, Straße und
  Gehölz – die Schutzregel hing an „kaum Grün“. Seit dem Abzug des
  Dunkelwerts: 3 (20 m², kein Punkt der Wahrheit darin), geprüft im Test.
  Befestigtes kommt dann (32 Vorschläge, darin 17 von 26 Punkten
  befestigt, der Rest Straße, Dach, Gehölz) – einzeln zu prüfen (F2).
- **April (Coesfeld):** Rasen einzeln (Runde 2, „winterbild“, Sicherheit
  höchstens 0,55) mit „Nicht aus dem Sommer – unter Bäumen kann Rasen
  fehlen, Rand und Fläche bitte prüfen.“ (ein Teil einer größeren Fläche:
  „Teil einer größeren Rasenfläche, nicht aus dem Sommer – …“); Wege,
  Terrassen, Stellplätze einzeln (F2). Keine Runde 1 – auch nicht, wo der
  Rasen gut zu trennen ist (Trennschärfe 0,76): Der größte Fehler im April
  liegt unter den kahlen Bäumen. Die Prüf-Karte zeigt im Garten zuerst die
  15 befestigten Vorschläge, dann die 8 Rasen-Stücke (nach Sicherheit) –
  so bleibt es (offen für C8, 8.6).
- **Oktober:** nicht gemessen (die Bäume tragen dort noch Laub) – die
  Begründung bleibt „Nicht aus dem Sommer – schwächer grün, Rand und Fläche
  bitte prüfen.“.

### 8.6 Was offen bleibt

1. **Rasen unter kahlen Kronen** (Frühjahrsbild, Höhenmodell vom Sommer):
   im Garten fehlen 18 von 43 Rasen-Punkten in der Sonne, im Block 38 von
   88. Ansätze für C12: die Kronen aus Teil A (Bäume ab 3 m) nutzen, die
   Struktur (Äste und ihr Schatten) erkennen.
2. **Zauberstab läuft über** an Wegen (F09, W5, W6, Gartenweg im
   Winterschatten) und Rasenstreifen (F10); 8 von 21 Querlinien waren nicht
   auswertbar. Das Schatten-Modell (`schatten.farbe`, Infrarot 0,25
   angenommen) passt nicht zu den gemessenen Schatten (Rasen 0,6, Pflaster
   0,33) – vermutlich besser über den Dunkelwert (8.4).
3. **Pool mit Infrarot** (F01, NDVI 0,01) wird nicht gefunden; der **Teich**
   (F08) liegt zu 36 % unter Vorschlägen (Sollwert höchstens 20 %).
4. **Befestigt auf Dächern**, die weder im Kataster noch im Höhenmodell
   stehen (Gewächshaus, Vordach, Dachüberstände): 5 von 36 Dach-Punkten; auf
   2 von 4 Autos. Immer einzeln zu prüfen (F2).
5. **Rechenzeit:** `form(i)` braucht bei großen Rasenflächen 13 bis 36 ms
   (Roxel bis 209 ms) – Sollwert 15 ms; am iPhone 17 bis 106 ms.
   `erkenneFlaechen` im Garten am iPhone 181 ms – Sollwert 150 ms (schon vor
   C11; das iPhone braucht etwa 1,3-mal so lang wie Node). Den Sollwert
   anheben oder schneller werden – offen bis C8 (Web Worker).
6. **Nur zwei Orte, kein Sommerbild, kein Winterrasen, kein Halteset**
   (C12: der Probegarten brachte zwei allgemeine Regeln – 8.10):
   Abgestimmt und geprüft wurde an denselben Daten (die Grenzen im Test
   liegen knapp unter dem Erreichten). Jede Änderung wirkt nur an einem
   Ort: `kaumGruenNurSonne` nur in Roxel, `zweiGruppen` und `bodenWeit*`
   nur in Coesfeld. Die Abwandlungen im Test (Helligkeit ± 15 %, Infrarot
   ± 10 %, Dunst) zeigen nur, dass eine Regel nicht an genau diesem Bild
   hängt – kein Ersatz für ein zweites Bild. **C12 als echtes Halteset:
   erst messen, dann stellen.** `festWinter` (0,07) und alle Sommer-Werte
   bleiben Annahmen aus künstlichen Bildern.
7. Bei „kaum Grün“ bleibt Befestigtes ohne Vorschlag (Roxel: 10 Punkte in
   der Sonne, 80 im Schatten) – so entschieden (1.2/13).
8. **Winterbild mit Rasen:** nur nachgestellt (Roxel ohne „kaum Grün“:
   3 Rasen-Vorschläge mit 20 m², kein Punkt der Wahrheit darin; vorher 30).
   Ob echter Winterrasen den Abzug des Dunkelwerts übersteht, zeigt erst
   ein echtes Bild (künstlich: ja, Wintergras NDVI 0,14 bleibt).
9. **Die Sicherheiten** (zum Ordnen, `sicherheit` in `flaechen.js`) sind an
   echten Bildern nicht geprüft (`behebung.md`, Fund 8): Im April und
   Winter sind sie ohnehin auf 0,55 begrenzt, Runde 1 gibt es nur im
   Sommer – dafür fehlt ein Sommerbild (offen für C12).
10. **Frage 2 (Randzugabe)** ist offen (7/2) – für den Probegarten.
11. **Die Reihenfolge in der Prüf-Karte:** Im April kommen im Garten zuerst
    15 befestigte Vorschläge, dann 8 Rasen-Stücke (alle nach Sicherheit) –
    für C8 zu bedenken.
12. **Datenschutz – erledigt (25.12.2026):** `coesfeld-wahrheit.json`
    beschrieb Gegenstände in privaten Gärten genauer als nötig; das
    Repository ist öffentlich. Die Vermerke sind allgemein gefasst (Klassen,
    Lage, Flächen unverändert; Grund und neue Prüfsummen in
    `tests/daten/luftbild/QUELLE.md`). Die alte Fassung steht noch in der
    Geschichte des Arbeitszweigs – Schritt 4 kommt darum zusammengefasst
    in den Live-Zweig (C13).

### 8.7 Fragliche Punkte der Wahrheit (die Datei bleibt unverändert)

- **Coesfeld 6** (Rasen, sicher; „Rasenrand unter der Steinkante“): R 155,
  G 158, B 140, NIR 212, NDVI 0,16, hell 151 – ein Mischbildpunkt der
  hellen Steinkante, kein klarer Rasen (Rasen sonst NDVI 0,25 bis 0,34).
- **Coesfeld 184** (Rasen, unsicher; „Rasenrand am weißen Kiesstreifen“):
  NDVI 0,10, hell 185 – eher Kies.
- **Roxel 87, 88, 92, 94** (Rasen im Schatten, unsicher): R 11–20, G
  31–34, NIR 26–31 – im Bild nicht von Pflaster im Schatten zu
  unterscheiden (dort R 10–25, NIR 20–30); als Rasen nicht belegbar.
- **Coesfeld F07** („Beet“): NDVI 0,19, im Höhenmodell 3 bis 5 m – ebenso
  gut kahle Sträucher (die Zeichnerin war unsicher). Vordach oder Holzdeck
  am Gartenhaus (Punkte 31, 32, 34, 35) blieb dort schon offen.
- **Nach der Prüfung (blind gegengelesen, je Ort 40 Punkte):**
  **Coesfeld 56 und 58** (Rasen im Schatten, unsicher): NIR 69 und 67,
  NDVI 0,16 und 0,14 – wie Pflaster im Schatten (NIR um 63, NDVI bis 0,14),
  nicht wie Rasen im Schatten (NIR 146, NDVI 0,43); sie liegen in
  befestigten Vorschlägen (Präzision im Garten 9/13, ohne sie 9/11).
  **Coesfeld 149** (Rasen im Schatten, unsicher): Höhenmodell 1,85 m – eher
  ein Strauch. Übereinstimmung der blinden Beschriftung in der Gruppe:
  Coesfeld 29/40, Roxel 32/40, auf sicheren Punkten 15/16 und 18/19. Alle
  in `QUELLE.md` (Abschnitt „Bekannte Abweichungen“).

### 8.8 Prüfungen

`tests/luftbild-echt.test.mjs` (in `npm test`, ohne Netz; Stand der
Abstimmung rund 4,5 s, 30 Prüfungen – nach der Prüfung 40 Prüfungen in
rund 15 s, siehe 8.9): Mindest-Trefferquoten je Ort und Klasse mit Abstand, kein
Rasen auf Dach, Gehölz höchstens 3 von 34, Winterbild Roxel (kaum Grün,
kein Rasen, keine Wege und Plätze, Leiste), Frühjahrsbild Coesfeld
(einzeln, Begründung, Otsu in jedem Garten), Flächen, Wege-Breite ± 0,25 m
(im Mittel höchstens 0,15 m), Zauberstab unter kahlen Kronen, Parkhof,
Pool, Rechenzeit; 7 bekannte Grenzen als `HINWEIS (offen)`. **Gegenprobe**
am Stand vor der Abstimmung (90cd4bb): 6 der 30 scheitern – April-Text,
Otsu in jedem Garten (3 fest), Roxel ohne Rasen (41), Roxel ohne Punkte in
Vorschlägen (53), Leiste Roxel, Zauberstab unter kahlen Kronen (709/611 m²).

### 8.9 Nach der Prüfung der Abstimmung (25.12.2026)

Zwei Prüfungen haben die Abstimmung nachgerechnet (die Messzahlen stimmten
fast alle) und 22 Funde gemeldet. Behoben – je mit Prüfung, die am Stand
davor (e458e4d) scheitert (Gegenprobe: 12 der 40 Prüfungen von
`luftbild-echt.test.mjs`):

1. **Winterschatten und Dunst (hoch):** Der Schutz aus C11 hing an „kaum
   Grün“ und an der festen Schatten-Grenze (hell < 45) – mit 10 bis 15
   Stufen Dunst kamen in Roxel 8 bis 30 falsche Rasen zurück, ohne „kaum
   Grün“ 30 (461 m²). **Neu `flaechen.js` `rasenInfrarot`** und
   **`analysebild.js` `dunkelwerte`**: Grün zählt nur, wenn es nach Abzug
   des Dunkelwerts des Bilds bleibt (NDVI daraus ≥ 0,05, Signal ≥ 10
   Stufen) – für Rasen, Rasen im Schatten und den Grün-Anteil, in jeder
   Jahreszeit. Ergebnis: Roxel mit 10 und 15 Stufen Dunst 0 Rasen („kaum
   Grün“ bleibt), ohne „kaum Grün“ 3 Rasen (20 m², kein Punkt der Wahrheit
   darin); Coesfeld unverändert (Block 50/88, 36/47, Präzision 86/97);
   künstliche Fälle bis auf Rundung gleich. Die Schatten-Grenze bleibt fest
   (relativ zum Dunkelwert: befestigt im Schatten 20 → 8 von 26, 8.4).
2. **Klippe an der Trennschärfe (hoch):** Knapp unter 0,72 galt im April
   0,07, Pflaster wurde Rasen (ein Garten mit 10 % mehr Licht: η 0,730 →
   0,717, 15 Rasen- und 0 befestigte Vorschläge). **Neu `zweiGruppen`**:
   Otsu gilt auch unter der Trennschärfe, wenn die obere Gruppe im Mittel
   grün ist (≥ 0,2), ≥ 0,15 grüner als die untere und jede ≥ 10 % des
   Bodens hat; **im April und Oktober ist der Rückfall 0,15** (die Schwelle
   des Sommers). Ergebnis: alle 19 Wohngärten Otsu (auch 63 und 835, fast
   nur Pflaster: 0,14 und 0,145); unter Helligkeit ± 15 %, Infrarot ± 10 %
   und 10 Stufen Dunst nie die Winterschwelle 0,07 (vorher 2 bis 3 Gärten);
   der gedachte Garten West mit 10 und 20 % mehr Licht Otsu 0,23 (Weg F02
   IoU 0,75). Künstliche Fälle unverändert (eine Gruppe und winzige
   Pflasterstücke bleiben fest).
3. **Boden unter Kronen (mittel):** nur noch für Rasen und Beet
   (`bodenWeitTypen`) – befestigte Tipps unter etwas Hohem wieder wie vor
   C11 (Coesfeld 23 → 35 %, Roxel 70 → 73 % richtige Punkte in der Form,
   Hof A 520 → 325 m²); Rasen unverändert (75 %). Geprüft an allen 21
   Rasen-Tipps unter Kronen im Garten (statt zwei): im Mittel 0,47 → 0,51,
   10 besser, 5 schlechter.
4. **Frage 2 (mittel):** Messfehler in `breiteEntlang` (aneinanderstoßende
   Teile) behoben; danach ist „mit Randzugabe“ nicht besser – **offen**
   (7/2), der STANDARD bleibt.
5. **Tests (`luftbild-echt.test.mjs`, 30 → 40 Prüfungen, 4,5 → 15 s):**
   Punkte mit der Mitte ihres Bildpunkts, alle 22 Flurstücke; Abwandlungen
   der echten Bilder (Roxel mit Dunst und ohne „kaum Grün“; Coesfeld mit
   Helligkeit ± 15 %, Infrarot ± 10 %, Dunst); alle 5 auswertbaren sicheren
   Querlinien, die übrigen (W1.2, W3) als `HINWEIS (offen)`; Kronen an 21
   Tipps gegen „ohne Regel“, die zwei Abstimm-Tipps mit Grenzen, die alt und
   neu trennen; Hof A; robuste Flächenrechnung (bei einem Absturz von
   polygon-clipping über Masken, und ein Absturz trifft nur eine Prüfung);
   Rechenzeit-Grenzen beim 2- bis 3-Fachen des Sollwerts; die Werte des
   iPhones als fester Hinweis; Zahlen auch nur auf sicheren Punkten und
   nach der Fläche gewichtet (8.2). Einheitsprüfungen für `dunkelwerte`,
   `gruenNachAbzug`, `wieGruenUndNichtGruen`, den Rückfall im April,
   `hoeheQuantil`, `bodenWeitTypen` und die Falle aus Roxel am Fall „kahl“
   (Winterschatten mit NDVI 0,37: kein Rasen mit beiden Regeln und mit
   jeder allein, 66 m² ohne beide).
6. **Texte:** April „Rand und Fläche bitte prüfen“; „geteilt“ im Satz bei
   „ohne-infrarot“, „winterbild“, „gemischt“; Oktober behält den alten
   Satz; Wegbreite nie unter 0,6 m; bei kaum Grün ohne Rasen-Vorschlag
   „… mit dem Zauberstab oder selbst einzeichnen“ (auch wenn nur ein Pool
   kommt – vorher „Rasen nur einzeln“).
7. **Doku:** Bauplan 1.2/15, 2.1, 2.3 (Ablauf, `festWinter`, die
   Trennschärfe), 2.4 (Höhenkante), 2.5, 3.5 und Risiken (iPhone 1,3-mal
   so lang, `erkenneFlaechen` am iPhone über dem Sollwert), 7/2, 8;
   Kommentare an `HELL_SCHATTEN`, `trennschaerfeMin`, `bezugRadius`,
   `schatten.farbe`, `hoeheAmTipp`; `QUELLE.md` mit den bekannten
   Abweichungen der Wahrheit.

Nicht behoben (mit Grund): der Datenschutz-Fund zu den Vermerken in
`coesfeld-wahrheit.json` (die Wahrheit wird nicht geändert – Entscheidung
der Nutzerin, 8.6/12); „Schatten im Winter nie Rasen“ wörtlich (der Abzug
des Dunkelwerts deckt es ab, ohne den künstlichen Winterrasen im Schatten
zu verlieren) und eine Schatten-Grenze relativ zum Bild (8.4).

### 8.10 C12 – Probegarten (25.12.2026)

**Was der Probegarten gezeigt hat** (allgemein beschrieben – Adresse, Ort
und Daten des Gartens bleiben in der Sitzung, F3): ein Garten mit
Winterbild (März), in dem die Nutzerin selbst schon Haus, Garage, eine
Terrasse und Beete eingezeichnet hatte – eines davon ein Pflanzstreifen
entlang zweier Grundstücksgrenzen, im Winter kahle Erde. „Automatisch
ergänzen“ (`ordne` mit den Objekten ihres Plans) schlug 10 Flächen vor:

- Die gezeichnete Terrasse wurde richtig erkannt und entfiel als „schon im
  Plan“ (95 % des Vorschlags in ihr).
- 4 der 10 Vorschläge (2 „Terrassen“ mit 2–4 m², 2 „Wege“ mit 5–7 m²) lagen
  zu 89–98 % im gezeichneten Beet: Kahle Beet-Erde sieht im Winter aus wie
  Pflaster („nicht grün und flach“). Sie blieben, weil ein Beet (Rang 1)
  einen Vorschlag mit Rang 2 in `anteilBedeckt` nicht abdeckte.
- Der größte Rasen-Vorschlag (82 m²) reichte 24 m² (29 %) in dasselbe Beet;
  unter `bedecktMax` (50 %) blieb er – mit falscher Form und zu großer Zahl
  auf dem Etikett.

Ohne gezeichneten Plan (nur Gebäude) lassen sich beide Fehler nicht
vermeiden – das Bild allein trennt kahle Erde im Winter nicht sicher von
Pflaster (echt gemessen: Beet-Erde Sättigung 0,13, die Erde-Regel greift ab
0,25). Mit Plan schon. Darum zwei allgemeine Regeln (1.6; Regeln in 2.3 und
2.5, Schnittstelle für den Einbau in 2.7):

1. **B1 – Ein gezeichnetes Beet deckt Befestigtes ab** (`decktAb` in
   `flaechenvorschlaege.js`, gilt für `ordne` und `entfallenDurch`): bei
   Terrasse, Weg und Stellplatz zählt ein Beet mit, zusätzlich zu Rang ≥ 2.
   Pool im Beet bleibt, Rasen bei der bisherigen Regel.
2. **B2 – Was schon eingezeichnet ist, wird nicht noch einmal erkannt**
   (Option `bekannt` von `erkenneFlaechen`, Abschnitt 7b in `flaechen.js`;
   `bekanntAusPlan` in `flaechenvorschlaege.js`). Der Vorschlag zum Prüfen
   lautete: Rasen – alle gezeichneten Flächen ab Rang 1; Befestigtes – Beete
   und Rang ≥ 3; nie dieselbe Familie, nie Bäume, nie der Rest-Rasen.
   **Übernommen bis auf eins:** Für Befestigtes zählt der **Pool (Rang 3)
   nicht** – die Terrasse geht unter dem Pool durch (1.2/11); als „bekannt“
   schnitte er ein Loch, und die Terrasse käme in Stücken (gemessen im Fall
   `familie` mit dem ganzen Plan: 40,7 m² als ein Fund → mit dem Pool als
   „bekannt“ eine Terrasse von 15,9 m² und ein „Weg“ von 15,4 m²). Für den
   Pool zählen die Gebäude (dieselbe Regel: was darüber liegt).

**Nachgestellt** (der Probegarten selbst liegt nicht im Projekt): Fall
`gezeichnetesBeet` (3.3) – Rasen im März, ein 1,5 m breiter Pflanzstreifen
aus kahler Erde (`beeterde`, Sättigung 0,15) entlang der Nord- und
Ostgrenze, darin Bodendecker, die an den Rasen stoßen, ein Pflasterweg im
Rasen. In allen 4 Abwandlungen (Saat, Helligkeit, Grün, Unschärfe,
Drehung 17° und 45°):

| | ohne `bekannt` (wie im Probegarten) | mit `bekannt` (das gezeichnete Beet) |
|---|---|---|
| befestigte Funde im Beet | der Streifen als „Weg“ (49–57 m²), einmal dazu eine „Terrasse“ (6 m²) | keiner (0 m²) |
| Rasen im Beet | 6,0–14,2 m² | 0 m² |
| Weg im Rasen (IoU) | 0,91–0,99 | derselbe Umriss |
| Schwelle, Hinweise, Rasen außerhalb des Beets | – | gleich (IoU ≥ 0,98) |

In der Kette (`bekanntAusPlan` → `erkenneFlaechen` → `ausFlaechen` →
`ordne` mit dem Plan): mit `bekannt` ein Weg (15,5 m²) und zwei Rasen
(296 und 120 m², nichts im Beet); nur mit B1 entfällt der Streifen schon,
aber der Rasen reicht 14,2 m² hinein – den zweiten Fehler behebt nur B2.
Ungenau gezeichnet (die innere Kante 0,3 m zu weit innen oder 0,3 m im
Rasen): kein Reststreifen, der Rasen endet an der gezeichneten Kante. Drei
kleine gezeichnete Beete am Rand des Rasens (Buchten, 1 bis 1,5 m²) und
eines mitten darin: 0–9 % unter dem Rasen (die Randbildpunkte) – ohne die
Regel „beim Vereinfachen verboten“ 90 bis 100 %. 50 Beete von je 1 m²
mitten im Rasen des Test-Gartens: 0,8 % unter dem Rasen (würde „bekannt“
vor dem Füllen der Löcher angewandt: 83 %). Im Fall `familie` mit dem ganzen
Plan gezeichnet: Rasen auf Gezeichnetem 0–0,05 % (ohne `bekannt` bis
0,8 %), mit dem Plan bleiben nur Rasen-Vorschläge.

**Ohne `bekannt` genau wie vorher** (Werkstatt, nicht im Git): 90
Rechnungen – 66 künstliche (17 Fälle × 4 Abwandlungen, zwei davon zu groß)
und 24 echte (Coesfeld-Garten, Roxel, die 22 Flurstücke des Blocks) – mit
1.032 Funden: Funde, Schwelle, Hinweise und die Vorschläge von `ordne`
(ohne Kennungen) Zeichen für Zeichen gleich wie am Stand davor (5e3e66c);
ebenso mit `bekannt: null`, `{}` und leeren Listen.
`tests/luftbild-echt.test.mjs` 40 von 40 mit denselben Zahlen.

**Rechenzeit:** die Schritte von `bekannt` selbst (Masken, Herausnehmen,
„verboten“ und „frei“ je Familie) mit 50 Flächen in allen drei Familien:
Median 3,4 ms im Test-Garten, 6,2 ms im Fall `viele` (Werkstatt-Fassung,
die die Schritte stoppt). Ganz `erkenneFlaechen` (Test, Median der
Differenzen aus 9 Läufen): −2 bis +4 ms – im Rauschen (ein Lauf schwankt
um ± 5 ms). Wo `bekannt` das Ergebnis ändert, ändert sich die Zeit mit:
50 gezeichnete Platten im Fall `viele` (dort ist ohnehin kein Rasen) im
Rauschen; 50 NEUE Beete von 1 m² mitten im Rasen rund +55 ms – der Rasen
kommt in 36 statt 7 Stücken (so viel kosten 50 Beete, die im Luftbild zu
sehen sind, auch).

**Prüfungen** (`flaechen.test.mjs` Abschnitt 10, `flaechenvorschlaege.test.mjs`
Teil 3, 6 und 11): **Gegenprobe** am Stand davor (5e3e66c) mit den neuen
Prüfungen: `flaechen.test.mjs` 70 von 75 (es scheitern: mit `bekannt`,
ungenau gezeichnet, Buchten, falsch angegeben, 50 Beete),
`flaechenvorschlaege.test.mjs` 193 von 202 (es scheitern: das Angebot, die
Terrasse unter dem Beet, Weg und Terrasse zu 90 % im Beet, 40 % und
zusammen, der volle Plan, `entfallenDurch`; Teil 11a–c brechen ab –
`bekanntAusPlan` fehlt); mit dem neuen `bekanntAusPlan`, aber dem alten
`flaechen.js` scheitern die 3 Prüfungen der Kette. Absichtlich falsche
Fassungen: Beet deckt alle Familien ab → 3 Prüfungen (Pool im Beet, voller
Plan, `entfallenDurch`); dieselbe Familie bekannt → 2; der Pool für
Befestigtes bekannt → 2; `bekannt` vor dem Füllen der Löcher → 2; beim
Vereinfachen nicht verboten → 1 (Buchten); Rest-Rasen und Kreise mit → 2.
Die Prüfungen „Pool im Beet bleibt“ und „Rasen zu 30 % bleibt“ sichern die
bisherige Regel und bestehen darum auch am Stand davor.

**Offen:**

1. **Am Probegarten selbst nachmessen**, sobald C8 eingebaut ist – hier
   nur nachgestellt.
2. **Ein deutlich zu schmal gezeichnetes Beet** (0,6 m schmaler als die
   kahle Erde) lässt einen Streifen übrig, so breit wie der schmalste Weg:
   im Fall `gezeichnetesBeet` in 3 von 4 Abwandlungen 1–2 „Wege“ von 2 bis
   11 m² – ohne `bekannt` wäre der ganze Streifen als „schon im Plan“
   entfallen. Einzeln zu prüfen (F2); im Test `HINWEIS (offen)`. Bis 0,3 m
   daneben bleibt nichts übrig. (Nach der Prüfung: **am Pflaster behoben** –
   dort zieht die Farbe die Kante nach; **am Rasen offen** – dort gibt es
   kein Pflaster zum Vergleich, der Streifen liegt neben dem Beet.)
3. **Ist das Beet nicht gezeichnet**, bleibt es bei beiden Fehlern (s. o.).
4. **Ein Rasen-Vorschlag, der schon offen ist**, behält seine Form, wenn die
   Nutzerin das Beet erst danach zeichnet (`entfallenDurch` nimmt ihn erst
   über der Hälfte weg); „Automatisch ergänzen“ rechnet ihn neu.
5. Der Zauberstab nimmt `bekannt` nicht (er umfährt, was getippt wird;
   `maskeDarueber` bleibt).

**Nach der Prüfung von C12 (25.12.2026)** – die Funde und was daraus wurde
(Werkstatt `werkstatt4-c12/behebung`, nicht im Git):

1. **(hoch) Ein großzügig gezeichnetes Beet schnitt angrenzende echte Wege,
   Terrassen und Stellplätze ab – auch im Sommerbild.** Das Beet galt für
   Befestigtes ohne jede Toleranz – als einzige Ausnahme von der Regel
   „bekannt ist, was im Plan darüber liegt“ (Rang 1 < 2). Im übrigen Plan
   schadet ein Beet nicht, das ein Stück über Pflaster gezeichnet ist (die
   Stapelfolge zeigt das Pflaster), eine Lücke dagegen bliebe „noch offen“;
   am Handy liegt die Kante leicht 0,3 bis 0,5 m daneben. **Behoben:**
   Beete stehen in `bekannt` unter dem eigenen Schlüssel `beete` und gelten
   für Befestigtes nur ohne Sommerbild; ihre Kante zum Pflaster wird nach
   der Farbe nachgezogen (2.3/7b, `beetKante`); B1 erst über 80 %. Der
   Vorschlag der Prüfung (das Beet um 0,6 m nach innen verkleinern) wurde
   gemessen und verworfen: Ein Saum von 0,45 m ließ einen genau gezeichneten
   Weg 0,45 m ins Beet reichen (IoU 0,64 bis 0,70 – nach „Stimmt“ läge der
   Weg über dem Beet und verdeckte es), ein zu schmal gezeichnetes Beet ließ
   die Erde noch breiter an den Weg wachsen (0,6 m zu schmal: eine
   „Terrasse“ IoU 0,44 bis 0,50); der Saum verschob den Fehler nur. Er
   bleibt auch nicht als Rückfall: Wo die Farbe nichts sagt, gilt die
   gezeichnete Kante (ein Saum ließ dort einen Streifen Erde, den ein zu
   schmal gezeichnetes Beet am Rasen übrig lässt, ins Beet wachsen).
2. **(mittel) Echte Befestigte im gezeichneten Beet gingen verloren, auch
   im Sommerbild und still in `entfallenDurch`.** **Behoben:** B1 und die
   Beete in `bekannt` nur ohne Sommerbild (B1 nach dem Stand des
   Vorschlags, `bekannt` je Bildpunkt nach der Luftbild-Kachel). Im Sommer
   gilt nur noch: Was im Beet bepflanzt ist, bleibt beim Vereinfachen
   verboten, und keine Löcher werden darin gefüllt (sonst deckte eine
   Terrasse ein kleines Beet zu – das schützte vorher die Regel für alle
   Jahreszeiten).
3. **(niedrig) Die Prüfungen fingen 5 plausible Fehler nicht.** **Behoben:**
   neue Prüfungen für zwei sich überlappende bekannte Flächen (M3), ein von
   Hand gezeichnetes Gebäude über einem Pool (M1), eine Beet-Bucht in einer
   Terrasse (M2) und ein kleines Beet mitten in einer Terrasse (M5); dazu
   für jede neue Regel eine (Mutationsprobe unten). M4 (der Rand des
   Kastens in `verbotenMitBekannt`) bleibt ohne eigene Prüfung – er wirkt
   nur auf Bildpunkte außerhalb des Grundstücks, die eine bekannte Fläche
   an der Grenze berührt.
4. **(niedrig) Der Rasen zerfällt schon durch winzige gezeichnete Flächen.**
   **Nicht geändert** – F6 ist entschieden („Rasen in Stücken“, gefragt mit
   „20 Beete → 18 Stücke“, die Nutzerin wollte die genaue Form). **Der
   Nutzerin nachzureichen** (Frage 3 in Abschnitt 7): Jede gezeichnete
   Fläche mitten im Rasen ist ein Loch, und jedes Loch kostet ein Stück
   mehr – auch ein Beet von 0,3 × 0,3 m (im Test-Garten 8 statt 7 Stücke);
   sechs Beete von je 1 × 1 m machen 18 Stücke, davon 8 nicht mehr in
   Runde 1 („Alle übernehmen“ fasst 10). Zur Wahl: (a) so lassen; (b)
   kleine gezeichnete Flächen (etwa bis 2 m²) füllt der Rasen – er läuft
   unter ihnen durch, sie liegen im Plan ohnehin oben; (c) Runde 1 zählt
   die Stücke eines Rasens zusammen.
5. **(niedrig) „Ein unbrauchbarer Eintrag wirft“ stimmte nur zum Teil.**
   **Behoben:** Ein Eintrag mit weniger als drei gültigen Ecken und ein
   Ring in Länge und Breite statt UTM sind jetzt ein Fehler im Programm
   (2.3).
6. **(niedrig) 92 oder 90 Rechnungen:** in 1.6 auf 90 berichtigt.

**Gemessen** (Fall `beetAmPflasterWinter`, 4 Abwandlungen; IoU der
befestigten Funde, die zu mehr als der Hälfte auf dem wahren Pflaster
liegen, zusammen – Stellplatz / Terrasse / Weg):

| Beet gezeichnet | C12 (a1b500e) | nachher |
|---|---|---|
| genau | 0,94–0,99 / 0,98–1,00 / 0,97–1,00 | 0,95–0,98 / 0,98–1,00 / 0,97–1,00 |
| 0,3 m über das Pflaster | 0,86–0,89 / 0,88–0,90 / 0,63–0,71 | 0,93–0,98 / 0,98–1,00 / 0,89–1,00 |
| 0,45 m darüber | 0,81–0,84 / 0,83–0,84 / kein Weg | 0,90–0,98 / 0,98–0,99 / 0,89–1,00 |
| 0,6 m darüber | 0,76–0,79 / 0,79–0,80 / kein Weg | 0,94–0,98 / 0,96–0,99 / 0,81–1,00 |
| 0,8 m darüber | – | Weg 0,72–0,78 (nur 0,6 m werden nachgezogen) |
| 0,3 m zu schmal | 0,85–0,91 / 0,89–0,94 / 0,69–0,78 | 0,96–0,98 / 0,98–0,99 / 0,89–1,00 |
| 0,6 m zu schmal | 0,78–0,84 / 0,81–0,85 / 0,56–0,64 | 0,94–0,95 / 0,96–1,00 / 0,81–1,00 |

Erde unter befestigten Funden: C12 zu schmal gezeichnet 7,6 bis 16,8 m²,
nachher höchstens 2,4 m². Ein Weg mitten durch ein Beet, das als eine Fläche
gezeichnet ist, kommt im Winter in keinem Stand (er sieht aus wie die Erde
um ihn). **Im Sommerbild** (`beetAmPflasterSommer`, Beete genau, 0,45 und
0,8 m darüber, 0,6 m zu schmal): nachher wie ganz ohne gezeichnetes Beet
(IoU höchstens 0,03 schlechter als vor C12), der Weg durchs Beet kommt
(0,86–1,00); C12: 0,45 m darüber kein Weg, Stellplatz und Terrasse
0,81–0,85, 0,8 m darüber 0,70–0,75 (der Stellplatz als „Terrasse“), der
Weg durchs Beet nie. **Beete in Terrassen** (`beetImPflaster…`, klein /
Bucht unter befestigten Funden): Winter 0–20 % / 0–2 % (C12 ebenso),
Sommer 12–24 % / 0–14 % (C12 0–24 % / 0 %, vor C12 100 % / 37–86 %) – die
Randbildpunkte. **Holzsteg an brauner Erde** (`beetAmHolzWinter`, die
Farben 2 Stufen auseinander): Bildpunkt für Bildpunkt wie C12 (die
gezeichnete Kante); das Beet 0,45 m darüber: meist kein Steg (offen).

**Gegenprobe:** die neuen Prüfungen am Stand C12 (die Beete wie in C12
unter „befestigt“): `flaechen.test.mjs` 81 von 84 (es scheitern: das
Winterbild, das Sommerbild, die strengere Prüfung der Einträge),
`flaechenvorschlaege.test.mjs` 203 von 212 (es scheitern: B1 im Sommer,
„fast ganz“, der volle Plan, `entfallenDurch`, `bekanntAusPlan` mit
`beete`, die Kette im Winter und im Sommer). Die Prüfungen für Beete in
Terrassen, den Holzsteg, den Überlapp, das fleckige Pflaster, den Pool
unter einem Gebäude und die Rechenzeit bestehen auch an C12 – sie sichern,
was C12 schon konnte.
**Mutationsprobe** (je eine absichtlich falsche Fassung, beide Testdateien):
16 Fassungen, jede gefangen – die Beete auch im Sommer (Sommerbild, Kette
im Sommer), ohne Farbe (Winterbild, Kette im Winter), Vergleiche mit
Randbildpunkten (Holzsteg), draußen auch Erde, die nicht am Beet hängt
(fleckiges Pflaster), ohne Regel 0 oder ohne die Mischbildpunkte (Beete in
Terrassen), ohne den einseitigen Vergleich (Winterbild, Kette), B1 auch im
Sommer (5 Prüfungen), B1 schon ab 50 % (2), ohne die strengere Prüfung der
Einträge (je 1), das Beet wieder unter „befestigt“ (4), dazu die fünf der
Prüfung: M1 (Pool unter einem Gebäude), M2 (Winterbild, Beete in
Terrassen), M3 (Überlapp), M5 (Beete vor dem Füllen: Beete in Terrassen);
M4 bleibt ohne eigene Prüfung (oben, Fund 3). Unter Last (die Probe lief
neben anderen Abläufen) scheiterten nebenbei die Prüfungen der Rechenzeit
– auch bei Fassungen, die `flaechen.js` gar nicht ändern.

**Rechenzeit:** Die Kante nachzuziehen kostet im Fall
`beetAmPflasterWinter` (4 Beete) gut 10 ms je Lauf (Abstände 3 ms, das
Band 5,5 ms, „verboten“ 2 ms, gestoppt in einer Werkstatt-Fassung); ganz
`erkenneFlaechen` (Median der Differenzen, unter Last) 12 bis 30 ms mehr
bei Läufen von 32 bis 40 ms – Prüfung: höchstens 50 ms. Die Vergleichsfarben
werden je Block von 0,6 m einmal gerechnet (je Bildpunkt kostete das Band
gut 55 ms). Im Sommer nur Regel 0 (ein paar Durchläufe über das Raster).
**Ohne `bekannt` genau wie vorher:** 360 Rechnungen (alle 23 künstlichen
Fälle samt den neuen, je bis zu 4 Abwandlungen, ohne `bekannt`, mit `null`,
`{}` und leeren Listen samt `beete`) Zeichen für Zeichen wie C12 – Funde,
Schwelle, Hinweise und die Vorschläge von `ordne` mit den Gebäuden als
Plan; dazu `luftbild-echt` mit denselben Zahlen (`npm test`).

**Offen nach der Prüfung:**

1. Die Farbe ist nur an künstlichen Bildern geprüft (echt nur der Abstand
   Beet-Erde/Pflaster aus Coesfeld, 76 Stufen) – am Probegarten nachmessen
   (C8).
2. Gleich gefärbt (Holz, Rindenmulch an brauner Erde) gilt die gezeichnete
   Kante – ein Beet darüber schneidet das Pflaster dann ab wie in C12
   (`HINWEIS (offen)` im Test).
3. Mehr als 0,6 m über das Pflaster gezeichnet, wird nur 0,6 m nachgezogen
   (0,8 m über einem 1 m breiten Weg: IoU 0,72–0,78).
4. Im Winter kommt ein Weg mitten durch ein Beet, das als eine Fläche
   gezeichnet ist, nicht (wie in C12).
5. Frage 3 an die Nutzerin (Fund 4, oben).

