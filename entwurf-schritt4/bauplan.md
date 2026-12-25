# Bauplan Schritt 4 – Rasen und Wege aus dem Infrarot-Luftbild, Zauberstab

Stand 24.12.2026 · neu gefasst nach dem Datenverlust · **C11 (Abstimmung an
echten Luftbildern) am 25.12.2026 – Ergebnis in Abschnitt 8** · Grundlage:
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
  Februar) – Ergebnis, Änderungen und offene Punkte in **Abschnitt 8**.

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
    2,8 bis 2,9 Bytes je Bildpunkt; Abschnitt 8).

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
  Boden das niedrige Quantil aus dem Umkreis. **Frage 2 entschieden: mit
  Randzugabe** (`randzugabe: true` bleibt, für jede Breite).
- **`flaechenvorschlaege.js`:** Begründung im April/Oktober „Nicht aus dem
  Sommer – unter Bäumen kann Rasen fehlen, Rand bitte prüfen.“;
  `LEISTE.kaumGruen(winter, keine)` – ohne jeden Vorschlag „… – Rasen und
  Wege bitte selbst einzeichnen.“
- Unverändert und weiter verbindlich: Winterbild, April und unbekanntes
  Flugdatum → Rasen nur einzeln (1.2/13); bei „kaum Grün“ keine Wege und
  Plätze; Befestigtes und Pool immer einzeln (F2).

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
| `HELL_SCHATTEN` | 45 | Mittel aus R, G, B unter 45 (von 255) gilt als Schatten (Annahme, C11) |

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

`erkenneFlaechen(raster, { jahreszeit = "unbekannt", einstellungen })` →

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

**Ablauf**

1. **Ohne Höhen** (`mitHoehen` false): leeres Ergebnis, Hinweis
   `"keine-hoehen"` (Festlegung H).
2. **Boden** = deckend, nicht im Gebäude, Höhe < `hochAb`.
3. **Schwelle je Garten:** Otsu über das Grünmaß aller Boden-Bildpunkte im
   ganzen Rahmen (Garten + 15 m Rand), auf `schwelleMin … schwelleMax`
   begrenzt. Trennschärfe η = Varianz zwischen den Gruppen / Gesamtvarianz.
   η < `trennschaerfeMin`: im Sommer feste Schwelle `schwelleFest` (Hinweis
   `"schwelle-fest"` – ein ganz gepflasterter Hof hat eben kein Grün); im
   Winter/unbekannt Hinweis `"kaum-gruen"`.
   `"kaum-gruen"` auch, wenn im Winter/unbekannt der Grün-Anteil des Bodens
   unter `gruenAnteilMin` liegt.
4. **Klasse je Bildpunkt** im Grundstück. Nur Boden mit Höhe unter
   `bodenMaxHoehe` bekommt eine Klasse; alles andere bleibt „unklar“ – auch
   eine unbekannte Höhe (NaN) und Grünes von 0,3 bis 1 m (Beet, Strauch,
   Auto im nDOM). Der Reihe nach:
   - Pool: Grünmaß ≤ `pool.ndviMax` (ohne Infrarot: B ≥ G + 10),
     B ≥ R + 40, hell ≥ 60 – hellblau. Dunkles Wasser (Teich) bleibt „unklar“.
   - Schatten: Rasen, wenn Grünmaß ≥ `schattenFaktor` · Schwelle, sonst
     „unklar“ – **nie befestigt**.
   - Rasen: Grünmaß ≥ Schwelle.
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
9. **Umriss:** `hoechstensEcken` mit `frei` = kein Gebäude-Bildpunkt; in UTM
   umrechnen; mit dem Grundstück schneiden (`polygon-clipping`, Festlegung I);
   danach ggf. erneut ≤ 24 Ecken. Teile tragen `"geteilt"`.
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
| `schwelleFest` | NDVI 0,15 · ExG 0,12 | Sommerbild ohne zwei klare Gruppen |
| `trennschaerfeMin` | 0,45 (C2: 0,75; **C11: 0,72**) | darunter keine zwei klaren Gruppen; echte zwei Gruppen 0,736–0,842, eine 0,689 (8.3) |
| `gruenAnteilMin` | 0,10 | Winter/unbekannt: weniger Grün → „kaum Grün“ (Entscheidung 1.2/13) |
| `kaumGruenNurSonne` (C11) | true | bei „kaum Grün“ Rasen nur in der Sonne auf flachem Boden – im Winterschatten täuscht der NDVI (8.3) |
| `randAbstand` | 0,04 | weiche Kanten nicht zum Pflaster zählen |
| `schattenFaktor` | 0,6 | Schatten über Rasen hat noch positiven, aber kleineren NDVI |
| `pool.ndviMax` | −0,2 | Wasser hat kein Infrarot |
| `rasenMin` / `befestigtMin` / `poolMin` | 4 / 2 / 4 m² | kleiner lohnt die Prüfung nicht (Planschbecken sind vorübergehend) |
| `wegMinBreite` / `wegMaxBreite` | 0,6 / 1,8 m | schmaler ist eine Fuge oder Kante; breiter ist ein Platz |
| `lochFuellenRasen` / `lochFuellenBefestigt` | 2 / 1 m² | Rauschen, Gully, Kübel |
| Stellplatz / Terrasse | siehe Schritt 8 | |
| `maxEcken` / `maxAenderung` | aus `umriss.js` | Entscheidung |
| `maxFunde` | 200 | nur Schutz gegen Ausreißer; die Grenze von 60 je Garten setzt `flaechenvorschlaege.js` |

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
   `hoeheSprung` **über** der Höhe am Tipp liegen (Median in 1 m Umkreis; NaN
   = keine Kante). Steht am Tipp ein Auto im Höhenmodell, sperren nur Dinge,
   die noch 0,6 m höher sind – Bäume, Häuser.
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
| `bedecktMax` | 0,5 | ein Kandidat entfällt, wenn mehr als die Hälfte schon im Plan liegt |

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
  (dazu zählen Zauberstab-Objekte): Regel wie „schon im Plan“; „Restfläche
  als Rasen“ lässt alle offenen Rasen-Vorschläge entfallen, befestigte bleiben.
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
  - Terrasse: „Nicht grün und flach, am Haus. Auch Kies, kahle Erde oder
    Schatten möglich.“ (ohne „am-haus“ ohne „, am Haus“) · kies: „Hell wie
    Kies – auch ein Kiesbeet möglich.“
  - Weg: „Rund 1 m breit, nicht grün und flach. Auch Beeteinfassung oder Kies
    möglich.“ (Breite aus `streifenMasse`, auf 0,5 m, nie „0 m“)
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
  kaum Grün zu sehen – …“) · `ohneInfrarot` „Das Infrarotbild passt nicht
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
| `erkenneFlaechen`, 190.000 / 400.000 | ≤ 150 ms / ≤ 400 ms | Garten 142 ms (108–150; vorher 133); Roxel **101 ms** (90–134; vorher 265 – ohne die 41 falschen Rasen-Stücke) | Garten 181 ms (149–217); Roxel 343 ms (282–420); mit Raster zusammen 193 und 356 ms |
| Zauberstab je Tipp (60 × 60 m) / `form(i)` | ≤ 40 ms / ≤ 15 ms | Tipp: Garten 6 ms (5–27), Roxel 13 ms (8–23); `form(start)`: Garten 13 ms (1–36), Roxel 18 ms (5–209) – **über 15 ms** bei großen Flächen mit vielen Löchern | Tipp 7 ms (7–18) und 13 ms (8–39); `form` 24 ms (19–30) und 25 ms (17–106) |
| `hoechstensEcken`, langer schmaler Weg | ≤ 20 ms | – | – |
| Generator je Fall | ≤ 1 s; alle neuen Tests zusammen ≤ 20 s | `tests/luftbild-echt.test.mjs` rund 4,5 s (3 Orte, 21 Gärten, Zauberstab) | – |

Das iPhone rechnete so schnell wie Node – nicht 2- bis 4-mal langsamer wie
im Abschnitt 5 befürchtet. Über dem Sollwert liegt nur `form(i)` bei großen
Rasenflächen (die Schwelle von 15 ms stammt aus künstlichen Flächen mit
glatten Rändern) – für die Bedienung reicht es (unter 0,25 s); offen in
Abschnitt 8.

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
| Lange Schatten im Winterbild (März ≈ 30° Sonne) | wenig befestigte Vorschläge, Rasenrand weicht ab | Schatten nie befestigt; „schatten“-Begründung; Rasen einzeln; **gemessen (Roxel, Februar): im tiefen Schatten täuscht der NDVI (Pflaster bis 0,4) – bei „kaum Grün“ ist Schatten nie Rasen** |
| Beet, kahle Erde, Kies, Holz verwechselt | falscher Typ | Erde-Regel, „kies“-Merkmal, ehrliche Texte, F2 |
| Flugdaten verschieden im Rahmen (Kachelgrenze) | Schwelle mischt Jahreszeiten | `einheitlich` false → Rasen einzeln |
| Rechenzeit am iPhone (2–4 × langsamer) | Ruckeln bei großen Gärten | Sollwerte in Node mit Abstand; Pause vor dem Rechnen (C8); Fenster beim Zauberstab – **gemessen (C11): das iPhone rechnet so schnell wie Node** (193 und 356 ms je Garten im Web Worker) |
| Speicher (bis ≈ 15 MB je Garten) | ältere iPhones | nur eine Sitzung, `leere()` beim Schließen |
| Datenmenge mobil (0,3–1,4 MB; **gemessen 1,1–2,1 MB**) | Volumen | nur auf Knopfdruck, je Sitzung einmal |
| Canvas-Rückfall (Safari < 16.4) verrauscht Farben | `deckenSich` false | dann ohne Infrarot – ehrlich gemeldet |
| Schnittstelle der Prüf-Karte aus Schritt 2 noch im Bau | C8 muss nachziehen | gleiche Namen (Festlegung D); C8 erst nach Schritt 2 |
| Gleichzeitiger Einbau mit Schritt 3 | Konflikte in `editor.js`/`main.js` | nacheinander |
| Geodienste sperren die Arbeitsumgebung weiter | C11 verzögert | Bilder von der Nutzerin (öffentliche Orte); Sperre nicht umgehen |
| Format 5 schon veröffentlicht | alte Fenster verlieren das neue Feld | Format 6 (Festlegung E) |
| Höhenmodell vom Sommer, Luftbild vom Frühjahr (fast immer: das Land fliegt ohne Laub) | Rasen unter kahlen Kronen fehlt (Coesfeld: 18 von 43 Rasen-Punkten in der Sonne im Garten); Zauberstab unter einer Krone ohne Höhenkante | Rasen einzeln mit ehrlicher Begründung („unter Bäumen kann Rasen fehlen“); Zauberstab: Boden aus dem Umkreis (C11); eine bessere Kronen-Regel offen (Abschnitt 8) |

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

## 7 Offene Fragen an die Nutzerin (aus der Prüfung, vor C8/C9)

1. **Ein Rasen in vielen Stücken.** Ein Plan-Objekt hat keine Löcher; darum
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
   **Gezählt an den echten Orten (C11, nur berichtet – entscheiden muss die
   Nutzerin):** In den 17 Wohngärten des Coesfelder Blocks (April) kommen 1
   bis 11 Rasen-Stücke je Garten, im Median 6, zusammen 99. Im Garten
   „coesfeld-garten“ (844 m², 385 m² Rasen laut Wahrheit) sind es 8 Stücke
   mit 283 m²: der große Rasen (356 m²) in 5 Stücken, der Streifen am Haus
   (29 m²) in 3. In Roxel (Winterbild, kein Rasen) kommen keine mehr (vor
   der Abstimmung 41 – alle falsch).
2. **Breite der Wege mit Randzugabe – entschieden in C11: mit Randzugabe**
   (`zauberstab.js` `randzugabe: true` bleibt, für jede Breite). Gemessen mit
   dem Zauberstab (Typ Weg, Tipp in der Mitte der Querlinie, Breite der
   ersten Form entlang der Linie) an den Querlinien der Wahrheit:
   - die 7 **sicheren** (Plattenweg 0,87–0,96 m, Weg mit Randsteinen
     1,21–1,22 m, Fußweg an der Hecke 1,05–1,15 m): **mit Randzugabe im
     Mittel 0,18 m daneben (im Schnitt 0,03 m zu schmal), ohne 0,21 m (im
     Schnitt 0,19 m zu schmal)**; mit ihr an 5 von 7 Linien näher.
   - die 5 sicheren ohne den Weg mit Randsteinen (dort fasst der Zauberstab
     nur 0,84–0,96 m – das Pflaster innen ist 0,68 m breit): mit 0,12 m,
     ohne 0,14 m daneben.
   - alle 11 auswertbaren ohne den Weg mit Randsteinen (auch die unsicheren:
     Kanten im Schatten oder weich): mit 0,16 m (zu breit um 0,10 m), ohne
     0,14 m (zu schmal um 0,04 m).
   - nach der Breite: unter 1 m (4 Linien) mit +0,16 m, ohne −0,05 m; ab 1 m
     (7) mit +0,06 m, ohne −0,04 m.
   Die Unterschiede sind kleiner als ein Bildpunkt (0,15 m) und als die
   Genauigkeit der Wahrheit selbst (± 0,15 m). An den sicheren Linien ist die
   Randzugabe besser; eine Grenze nach der Breite lässt sich mit 4 schmalen
   Wegen nicht begründen. Schmale Wege (unter 1 m) werden mit ihr gut 0,1 m
   zu breit – das steht als bekannte Grenze im Test. 8 der 21 Querlinien
   waren nicht auswertbar: Dort lief der Zauberstab über oder zerfiel
   (Abschnitt 8).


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
  (2,8 bis 2,9 Bytes je Bildpunkt), Flugdatum je 1-km-Kachel.
- **Wahrheit** (von Hand, unabhängig von den Bausteinen; `QUELLE.md`):
  Coesfeld 320 Punkte (130 sicher; 107 im Garten), 10 Flächen, 6 Wege mit
  Querlinien; Roxel 280 Punkte (119 sicher; 187 im Grundstück), 7 Flächen,
  6 Querlinien.
- **Gemessen** wie die App: je Flurstück `analyseRaster` → `erkenneFlaechen`
  → `ausFlaechen` → `ordne` (die eigenen Gebäude des Katasters im Plan).
  Ein Punkt zählt „in Rasen“, wenn er in einem Rasen-Vorschlag liegt (ebenso
  befestigt). Im Block wird jedes der 19 Flurstücke mit Punkten als eigener
  Garten gerechnet (am Block beschnitten), in Roxel zählen die 187 Punkte im
  Grundstück. Flächen: Überdeckung (IoU) der eingezeichneten Fläche (auf das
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
0,50 → 0,52 und 0,58 → 0,60.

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
   0,689, künstlich eine Gruppe ≤ 0,59. Mit 0,75 galt in 3 Coesfelder Gärten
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
   Künstlich unverändert.
4. **`zauberstab.js` `randzugabe: true` bleibt** – Frage 2 entschieden
   (Abschnitt 7).
5. **Texte (`flaechenvorschlaege.js`)** – April/Oktober: „Nicht aus dem
   Sommer – unter Bäumen kann Rasen fehlen, Rand bitte prüfen.“ (der Rasen
   ist im April nicht schwächer grün – NDVI 0,31 –, aber unter kahlen Kronen
   fehlt er; vorher „… schwächer grün …“). `LEISTE.kaumGruen(winter, keine)`:
   ohne jeden Vorschlag „Im Winterbild ist kaum Grün zu sehen – Rasen und
   Wege bitte selbst einzeichnen.“ (vorher „… Rasen nur einzeln.“, obwohl
   keiner kam).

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
  zum Urteilen“ – für C12 vorgemerkt, nicht eingebaut.

### 8.5 Winterbild und Frühjahrsbild – was Teil B tut

- **Februar (Roxel):** kaum Grün (1,2 % des besonnten Bodens), Schwelle
  fest. Teil B schlägt nichts vor und sagt das ehrlich: „Im Winterbild ist
  kaum Grün zu sehen – Rasen und Wege bitte selbst einzeichnen.“ Wege und
  Plätze gibt es bei kaum Grün ohnehin nicht (1.2/13); Rasen nur, wo er in
  der Sonne auf flachem Boden grün ist – in Roxel nirgends. Der Zauberstab
  geht (Parkhof im Schatten 0,87).
- **Ein Winterbild mit grünem Rasen** (nicht „kaum Grün“): Rasen einzeln,
  „Im Winterbild schwächer grün – …“ – unverändert; dafür gibt es keine
  echten Daten (nur künstliche).
- **April (Coesfeld):** Rasen einzeln (Runde 2, „winterbild“, Sicherheit
  höchstens 0,55) mit „Nicht aus dem Sommer – unter Bäumen kann Rasen
  fehlen, Rand bitte prüfen.“; Wege, Terrassen, Stellplätze einzeln (F2).
  Keine Runde 1 – auch nicht, wo der Rasen gut zu trennen ist (Trennschärfe
  0,76): Der größte Fehler im April liegt unter den kahlen Bäumen.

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
5. **`form(i)`** braucht bei großen Rasenflächen 13 bis 36 ms (Roxel bis
   209 ms) – Sollwert 15 ms; am iPhone 17 bis 106 ms.
6. **Nur zwei Orte, kein Sommerbild, kein Winterrasen:** `festWinter` (0,07)
   und alle Sommer-Werte bleiben Annahmen aus künstlichen Bildern.
   `trennschaerfeMin` 0,72 liegt nur 0,03 über Roxel (0,689).
7. Bei „kaum Grün“ bleibt Befestigtes ohne Vorschlag (Roxel: 10 Punkte in
   der Sonne, 80 im Schatten) – so entschieden (1.2/13).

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

### 8.8 Prüfungen

`tests/luftbild-echt.test.mjs` (in `npm test`, ohne Netz, rund 4,5 s):
30 Prüfungen – Mindest-Trefferquoten je Ort und Klasse mit Abstand, kein
Rasen auf Dach, Gehölz höchstens 3 von 34, Winterbild Roxel (kaum Grün,
kein Rasen, keine Wege und Plätze, Leiste), Frühjahrsbild Coesfeld
(einzeln, Begründung, Otsu in jedem Garten), Flächen, Wege-Breite ± 0,25 m
(im Mittel höchstens 0,15 m), Zauberstab unter kahlen Kronen, Parkhof,
Pool, Rechenzeit; 7 bekannte Grenzen als `HINWEIS (offen)`. **Gegenprobe**
am Stand vor der Abstimmung (90cd4bb): 6 der 30 scheitern – April-Text,
Otsu in jedem Garten (3 fest), Roxel ohne Rasen (41), Roxel ohne Punkte in
Vorschlägen (53), Leiste Roxel, Zauberstab unter kahlen Kronen (709/611 m²).
