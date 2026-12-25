# Schritt 4 – Behebung der Funde aus den Prüfungen von C1–C6

Stand 24.12.2026 · Zweig `claude/wip-schritt4` · Grundlage: die zwei Prüfungen
„Rechnen“ (Funde 1–10) und „Einbau“ (Funde 11–23), die Entscheidungen in
`NOTIZEN-PLANUNG.md` (Abschnitt „Entscheidungen Schritt 4“) und der Bauplan.

Jeder Fund wurde selbst nachgeprüft. Geändert wurden nur die neuen Bausteine
von Schritt 4 (`src/analysebild.js`, `src/flaechen.js`, `src/zauberstab.js`,
`src/flaechenvorschlaege.js`), ihre Tests, der Luftbild-Nachbau und der
Bauplan. `umriss.js` ist unverändert (zwei Versuche dort wurden verworfen,
siehe Fund 3). Keine Datei aus Schritt 1/2 ist angefasst; was dort nötig ist,
steht im Bauplan (C7–C10).

**Wo die Belege liegen** (alles außerhalb des Arbeitsordners):

- Proben der Prüfer: `werkstatt4/pruefung/pruefung-rechnen/` und
  `…/pruefung-einbau/` (vorher in `entwurf-schritt4/`, dort jetzt entfernt).
  Sie laufen über Verweise `werkstatt4/src` → `ist4/src` gegen den **neuen**
  Code; Kopien unter `werkstatt4/behebung/alt/pr/` laufen gegen den **alten**
  (`werkstatt4/behebung/alt/src` = Stand vor der Behebung). p7 und p13 riefen
  `LEISTE.zVorschau` auf, die es nicht mehr gibt – angepasst in
  `werkstatt4/pruefung/angepasst/`.
- Ausgaben: `werkstatt4/behebung/vorher/`, `…/nachher/`; meine Hilfsskripte
  in `werkstatt4/behebung/`.

## Kurzfassung

| Nr. | Fund | Schwere | Umgang |
|---|---|---|---|
| 1 | Kleines Hohes am Tipp → leere Form | hoch | behoben |
| 2 | Tipp-Bildpunkt und Bezug nicht robust | mittel | behoben |
| 3 | Rasen zerfällt in Streifen, Splitter in Runde 1 | mittel | Splitter behoben; Zerfall selbst: Frage an die Nutzerin |
| 4 | Rasen-Teile verdrängen Terrassen, Wege, Pools | mittel | behoben |
| 5 | Rechenzeit im ungünstigsten Fall | mittel | teilweise behoben, Rest in C8 (Worker) |
| 6 | Otsu bei leerer Lücke am Rand | niedrig | behoben |
| 7 | Trennschärfe aus der falschen Kachel | niedrig | behoben |
| 8 | Zuschlag „klare Trennung“ trotz fester Schwelle | niedrig | behoben |
| 9 | Text „Keinen klaren Rand … „Kleiner““ | niedrig | behoben |
| 10 | Testlücken (11 Mutanten überlebten) | niedrig | 9 geschlossen, 2 gleichwertig (abgelehnt) |
| 11 | Prüfung aus Schritt 2 fest an Teil A gebunden | hoch | Baustein behoben; Einbau im Bauplan (C8) |
| 12 | Sommerbild kommt während Teil B von selbst | mittel | Bauplan C7/C8/C10 (bestehende Datei) |
| 13 | Nachbarkachel im Rand entscheidet für den Garten | mittel | behoben |
| 14 | Flugdatum doppelt geholt, nur 5 s Geduld | mittel | behoben; Anbindung in C7 |
| 15 | Gebäude des Plans zählen beim Zauberstab nicht | mittel | behoben |
| 16 | zauberstabObjekte nimmt ein Datum für alles | niedrig | behoben |
| 17 | Ablage gibt ladeHoehen kein signal | niedrig | behoben |
| 18 | Zauberstab-Leiste am kleinsten Handy | niedrig | Texte behoben; Knopfbreite in C9 |
| 19 | Statuszeile braucht die Ersatzform | niedrig | behoben (eine Zeile bei 375 px) |
| 20 | Texte (April/Oktober, Höhenflug, m², 24 Ecken, Weg) | niedrig | behoben |
| 21 | Ein Rasen-Stück von 1,5 m² in Runde 1 | niedrig | behoben (wie 3) |
| 22 | Für C10 fehlen Auto, Archiv; andere Kataster-Welt | niedrig | Bauplan C10 (bestehende Datei) |
| 23 | Teil B als eigener Rückgängig-Schritt | niedrig | Bauplan C8 |
| N1 | (beim Nachprüfen gefunden) zauberstabHinweis mit der Liste der Stufen | niedrig | behoben |

**Tests zum Schluss:** `npm test` → Exit 0, alle 16 Dateien bestanden, kein
„FEHLER“ (`werkstatt4/behebung/npmtest-ende2.txt`). Schritt 4: umriss 63,
analysebild 105, flaechen 57, zauberstab 63, flaechenvorschlaege 190,
luftbild-nachbau 66 Prüfungen (vor der Behebung 62 / 95 / 46 / 53 / 166 /
66, `npmtest-start.txt`).

---

## Gegenproben (für alle Funde)

1. **Alter Code, neue Tests** (`werkstatt4/behebung/gegenprobe/`: `src` vom
   Stand vor der Behebung, `tests` von jetzt):
   `node gegenprobe/tests/zauberstab.test.mjs` → „56 von 63“ (7 × FEHLER);
   `analysebild` → 3 × FEHLER, dann „TypeError: A.einheitlichFuer is not a
   function“; `flaechen` → 3 × FEHLER, dann „TypeError:
   F.kleineTeileAnschliessen is not a function“; `flaechenvorschlaege` →
   14 × FEHLER; `luftbild-nachbau` → „56 von 66“ (10 × FEHLER). `umriss`
   besteht (umriss.js ist unverändert; dort kamen nur Prüfungen für Lücken
   dazu – belegt mit Mutanten).
2. **Mutanten** (`node werkstatt4/behebung/mutanten.mjs`: je eine Stelle der
   Behebung – oder die alte Lücke – in einer Kopie verfälscht, dann der
   zuständige Test): `mutanten-endstand.txt` → **23 von 23 getötet**
   (Z-Gegenstand, Z-Mehrheit, Z-StoffAmTipp, Z-Start, Z-KeineFlaeche, Z4, Z5,
   A9, A-einheitlich, A-bekannt, A-Plan, A-Signal, A-Hoehenfehler, U9, F6, F7,
   F-ZuschlagFest, F16, F8, F-Otsu, F-kaumGruen, F-Splitter, F-maxFunde); dazu
   `mutanten-stufenliste.txt` → FV-Stufenliste getötet (N1).

---

## Prüfung „Rechnen“

### 1 (hoch) Zauberstab: kleines Hohes am Tipp gibt eine leere Form — behoben

- **Nachgeprüft:** `node behebung/alt/pr/pruefung-rechnen/p13-tisch-auf-terrasse.mjs`
  → „Tipp auf dem Tisch (Mitte): … Zauberstab geht true → 0 Ring(e), 0.0 m²
  … Leiste „Terrasse, rund 0,5 m² – …““ (ebenso 0,3 m vom Rand). Zufallsprobe
  `SAAT=99 node behebung/alt/pr/pruefung-rechnen/p9-zufall-absturz.mjs 70` →
  „6 Probleme“, mit `SAAT=31337` → „3 Probleme“, alle „… hat keine Form“.
- **Ursache:** Die Höhenkante misst vom Median in 1 m um den Tipp; ein Tisch
  (1 × 1 m) ändert ihn nicht und wurde ganz gesperrt – bis auf den
  Tipp-Bildpunkt.
- **Behebung (`zauberstab.js`):** Was AM Tipp steht, sperrt nie: Liegt der
  getippte Bildpunkt über der Höhenkante, wird alles freigegeben, was mit ihm
  zusammenhängt und nur wegen der Höhe gesperrt ist (Tisch, Auto, Zelt).
  Hecken und Bäume daneben sperren weiter. `pruefeTipp` liefert dazu `boden`
  (Median, für die Kante) und `hoehe` = das Größere aus Median und Höhe des
  Tipp-Bildpunkts (für den Hinweis „hoch“). Kommt keine Stufe über
  `minFlaeche`: `geht: false`, Grund **„keine-flaeche“**; Leiste
  `LEISTE.zKeineFlaeche` „Hier ließ sich keine Fläche umfahren – ein Stück
  daneben tippen.“ (`tippText`); `zauberstabHinweis` zeigt bei leerer Form
  nie „rund 0,5 m²“.
- **Prüfungen:** `zauberstab.test.mjs` „Kleiner hoher Gegenstand am Tipp
  (Tisch 1 × 1 m, 0,8 m, nur im Höhenmodell) auf einer Terrasse …“, „…
  derselbe Tisch im Rasen, Typ Rasen: geht, Hinweis „hoch“ …“, „… 4 m daneben
  getippt: kein Hinweis …“, „Tipp in einen Fleck von 0,2 m², um den herum
  nichts geht …: geht nicht, Grund „keine-flaeche““;
  `flaechenvorschlaege.test.mjs` „… Vorrang 1: keine Form …“.
- **Nachher:** `node pruefung/angepasst/p13-tisch-auf-terrasse.mjs` → an allen
  drei Stellen „1 Ring(e), 20.0 m² (Terrasse 20 m²)“, Höhe am Tipp 0,8 m;
  p9 mit beiden Saaten → „0 Probleme“. Alter Code mit den neuen Prüfungen:
  „-> Mitte: IoU 0, 0 m²“ und „-> Hinweis null, Höhe 0 m, IoU 0“.

### 2 (mittel) Tipp-Bildpunkt und Bezug nicht robust — behoben

- **Nachgeprüft:** `node behebung/alt/pr/pruefung-rechnen/p7-zauberstab-tipp.mjs`
  → a) Tipp auf eine 1-Bildpunkt-Kante: „1 Stufe(n) [[0.55,398]]“ (sofort
  beide Hälften), b) heller Fleck: „0 Ring(e), 0.00 m²“;
  `…/p14-tipp-raster.mjs` → „IoU < 0,85 bei 6 von 100 Tipps“ (kleinste 0,511)
  und mit Unschärfe 0,9 „12 von 100“ (kleinste 0,315).
- **Behebung:** Der Bezug ist der **Stoff am Tipp**: die Bildpunkte im
  5 × 5-Fenster, die dem getippten höchstens `bezugRadius` (20) gleichen,
  davon der Median, dreimal nachgeführt. Gleicht weniger als ein Drittel des
  Fensters (schmale Kante, Ball), gilt der **Stoff der Mehrheit** – auch als
  Ersatz, wenn der Stoff am Tipp keine Fläche ergibt. Die Flutung beginnt am
  Bildpunkt im Fenster, der dem Bezug am nächsten ist (Kosten 0).
- **Verworfen unterwegs:** nur „Median der näheren Hälfte“ – an den Ecken
  der Terrasse schlechter (IoU 0,04; `werkstatt4/behebung/z-raster.mjs`).
- **Prüfungen:** „Tipp genau auf einen hellen Fleck im Rasen (ein Ball) …“,
  „Tipp genau auf eine 1-Bildpunkt-Kante zwischen zwei Rasenhälften: zuerst
  eine Hälfte (40 bis 60 %), „Größer“ beide (≥ 95 %)“, „Tipp-Raster über die
  Terrasse (zweiPflaster {}, 100 Tipps …)“ und dasselbe mit Unschärfe 0,9.
- **Nachher:** `node pruefung/angepasst/p7-zauberstab-tipp.mjs` → a) „2
  Stufe(n) [[0.06,197.5],[0.56,398]]“, Start 197,5 m², Leiste „„Größer“
  oder „Übernehmen““; b) „1 Ring(e), 398.00 m²“;
  `node pruefung/pruefung-rechnen/p14-tipp-raster.mjs` → „0 von 100“ (kleinste
  IoU 0,971) und „0 von 100“ (0,982). Alle bisherigen Sollwerte des
  Zauberstabs halten.

### 3 (mittel) Rasen zerfällt in Streifen; Kleinst-Teile in Runde 1 — Splitter behoben, Zerfall: Frage an die Nutzerin

- **Nachgeprüft:** `…/p8-zerfall-generator.mjs` (alt) → „testgarten … 8
  Teile (kleinste 1.7 …; 1 unter 4 m²) · Runde 1: 8 (davon unter 4 m²: 1)“;
  `…/p4-rasen-zerfall.mjs` → 0/1/3/6/10/20 Beete ergeben 1/2/4/6/11/18
  Rasen-Teile (bestätigt).
- **Behebung:** `flaechen.kleineTeileAnschliessen`: Ein Teil unter der
  Mindestgröße seiner Familie (Rasen 4, befestigt 2, Pool 4 m²) kommt zum
  größten Nachbarteil derselben Form mit gemeinsamer Kante (ein Ring ohne
  Loch; gerade Zwischenecken fallen weg; zu viele Ecken werden wie in
  `kappeEcken` gekappt) – gibt es keinen, fällt es weg. Der Zauberstab ebenso
  ab 1 m² (`teilMin`). Runde 1 nur für Rasen ab 4 m² (doppelt gesichert in
  `flaechenvorschlaege.js`).
- **Versucht und verworfen** (`werkstatt4/behebung/zerfall-vergleich.mjs`):
  ein Schnitt durch möglichst viele Löcher zugleich und ein Schnitt durch das
  mittlere Loch. Gemessen: familie 4 → 6 Teile, viele 40 → 46 bzw. 50,
  schmalweg 2 → 3 – die Teile brauchen wegen der 24 Ecken öfter eine weitere
  Teilung. `umriss.js` bleibt darum unverändert. Ein erster Versuch ohne
  Kappen beim Anschließen senkte den härtesten Winter-Sollwert auf IoU 0,774
  / 12,1 % (Soll ≥ 0,80 / ≤ 10 %) – darum das Kappen.
- **Offen – Frage an die Nutzerin** (Bauplan Abschnitt 7): Rasen unter
  Terrasse, Weg und Pool durchgehen lassen (wie den Pool in der Terrasse)
  oder statt vieler Stücke „Restfläche als Rasen“ anbieten. Das ändert, was
  „Rasen“ heißt, und die Sollwerte – darum nicht ohne sie. (p4 nachher
  unverändert 1/2/4/6/11/18 Teile, kleinstes 4,2 m².)
- **Prüfungen:** `flaechen.test.mjs` „Splitter: kein geteiltes Teil unter der
  Mindestgröße seiner Familie … in allen 26 gerechneten Fällen (343 Funde)“,
  „Splitter: im Test-Garten kein Rasen unter 4 m² (vorher ein Teil von
  1,7 m²)“, zwei Prüfungen zu `kleineTeileAnschliessen`;
  `flaechenvorschlaege.test.mjs` „Runde 1 nur für Rasen ab 4 m² …“;
  `luftbild-nachbau.test.mjs` „Runde 1: die 7 Rasen-Teile …, jedes
  mindestens 4 m² …“.
- **Nachher:** p8 → „testgarten … 7 Teile (kleinste 9.1 …; 0 unter 4 m²)“.
  Nachbau Sommer: 12 statt 13 Vorschläge – der Splitter von 1,5 m² kam zum
  Nachbarteil (der größte Rasen hat jetzt 386 statt 384 m²). Winter-Sollwert
  (härteste Abwandlung): vorher IoU 0,808 / 9,4 %, nachher 0,806 / 9,6 %
  (`node werkstatt4/behebung/alt/tests/flaechen.test.mjs` gegen
  `npmtest-ende2.txt`).

### 4 (mittel) Viele Rasen-Teile verdrängen Terrassen, Wege und Pools — behoben

- **Nachgeprüft:** `…/p11-verdraengen.mjs` (Ausgabe der Prüfung) → „(1) …
  60 offen {"rasen":59,"terrasse":1}“, „(2) … {"rasen":40,"terrasse":20} …
  Platten, die nie vorgeschlagen werden: 60“; `…/p3-belastung.mjs` (alt) →
  „platten: … 200 Rasen, 0 befestigt“.
- **Behebung:** `flaechen.js` `maxFunde` = 100 **je Familie**, die Formen der
  Größe nach, Schluss sobald genug da sind. `flaechenvorschlaege.ordne`: nach
  Runde 1 werden die Plätze reihum je Familie verteilt (`gerechtVerteilt`),
  innerhalb wieder die sichersten zuerst.
- **Prüfungen:** `flaechen.test.mjs` „maxFunde je Familie: 441 Platten im
  Rasen – Rasen und Platten kommen beide (je höchstens 100)“;
  `flaechenvorschlaege.test.mjs` „Gerecht verteilt: 59 Rasen-Teile …
  und 100 Terrassen … → 60 Vorschläge …“, „… passen alle, bleiben alle“,
  „viele (80 Platten im Rasen): … die übrigen Plätze gerecht über die
  Familien“ (umgestellt).
- **Nachher:** p11 → (1) `{"rasen":35,"weg":1,"terrasse":24}`, (2)
  `{"rasen":35,"terrasse":25}`; p3 → „platten: … 100 Rasen, 100 befestigt“.
  Nebenbei besser (`werkstatt4/behebung/weg-platten.mjs`, `ringe-flaeche.mjs`):
  Der Weg im Fall „120 Platten und ein Weg“ kommt ganz (1 Fund, 72 von
  72 m²; vorher 4 Stücke mit 68 m²); im Muster „ringe“ wird das Pflaster zu
  2.042 von 2.056 m² gefunden (vorher 1.756 m² – der gemeinsame Deckel von
  200 Funden schnitt ab).

### 5 (mittel) Rechenzeit im ungünstigsten Fall — teilweise behoben, Rest in C8

- **Nachgeprüft:** Profil (`node --cpu-prof`, `werkstatt4/behebung/profil-inklusiv.cjs`):
  rund ⅓ Auftrennen der Löcher, ⅓ Vereinfachen und Teilen – kein einzelner
  Engpass.
- **Behebung:** Früh aufhören je Familie (Fund 4). Gemessen mit
  `p10-zeit-median.mjs` (Median aus 7 Läufen, gleiche Maschine, direkt
  nacheinander; `behebung/vorher/p10.txt`, `nachher/p10.txt`):

  | Muster | erkenneFlaechen vorher | nachher | Zauberstab-Tipp nachher |
  |---|---|---|---|
  | ganz Rasen | 238 ms | 197 ms | 29 ms |
  | schachbrett | 408 ms | 195 ms | 21 ms |
  | platten | 764 ms | 873 ms | 18 ms |
  | ringe | 1.282 ms | 900 ms | 23 ms |

  (Bei „platten“ wird jetzt auch das Pflaster umrissen – vorher fiel es weg,
  Fund 4.) Sollwerte im Test (`npmtest-ende2.txt`): testgarten 85 ms
  (≤ 150), viele 225 ms (≤ 400).
- **Nicht behoben, mit Grund:** Eine einzige Form voller Löcher (441 Platten
  in einem Rasen) oder konzentrische Ringe bleiben bei knapp 1 s. Ein Schnitt
  durch das mittlere Loch brachte keinen Gewinn und mehr Teile; die Zahl der
  aufgetrennten Löcher zu begrenzen hieße, Rasen über Platten zu legen (die
  Bedeutung ändert sich, Frage 1). Diese Muster sind künstlich – laut Bauplan
  (Abschnitt 0) brauchten echte Gärten eines öffentlichen Coesfelder Blocks
  3–118 ms. Gegen Stillstand am iPhone steht jetzt im Bauplan **C8: Teil B in
  einem Web Worker** (ersatzweise in Häppchen).
- **Prüfung:** `flaechen.test.mjs` misst den Extremfall als `HINWEIS (offen)`
  („Rechenzeit im Extremfall (441 Platten im Rasen, 64 m × 64 m): 1018 ms –
  über dem Sollwert 400 ms …“; in früheren Läufen 979 ms).

### 6 (niedrig) Otsu-Schwelle am Rand der unteren Gruppe — behoben

- **Nachgeprüft:** `…/p5-otsu-lage.mjs` (alt) → Schwelle 0,030 bei jedem
  Anteil, rund 50 % des Pflasters „nicht befestigt“.
- **Behebung:** Bei gleich großer Varianz über eine leere Lücke gilt ihre
  Mitte.
- **Prüfung:** `flaechen.test.mjs` „Otsu: leere Lücke zwischen Pflaster … und
  Rasen … – die Schwelle in der Mitte (0,15 bis 0,22) …“ (Mutante F-Otsu
  getötet). **Nachher:** p5 → 0,185 bei jedem Anteil, 0,0 %.

### 7 (niedrig) Trennschärfe aus der falschen Kachel — behoben

- **Nachgeprüft:** `…/p12-eta-zone.mjs` → „„punkte“ fehlt: true“ – es galt die
  Zone des Bildpunkts 0 (Nordwest-Ecke).
- **Behebung:** Die Zone einer Rasen-Form ist die, in der die meisten ihrer
  Bildpunkte liegen.
- **Prüfung:** `flaechen.test.mjs` „Sicherheit an der Kachelgrenze
  (trennschaerfeMin 0,6: im Sommerflug klare Trennung, im Winterflug fest) …
  mit Zuschlag (≥ 0,7)“ → 0,74 (Mutante F16 – Zone 0 – scheitert).
  (p12 selbst zeigt vorher wie nachher 0,66: Im Fall kachelgrenze liegt die
  Trennschärfe beider Zonen – 0,49 und 0,74 – unter `trennschaerfeMin` 0,75,
  beide Schwellen sind fest, also gibt es nach Fund 8 keinen Zuschlag.)

### 8 (niedrig) Zuschlag „klare Trennung“ trotz fester Schwelle — behoben

- **Behebung:** Der Zuschlag (+0,15) nur, wenn die Schwelle der Zone nicht
  fest ist (Trennschärfe ab `trennschaerfeMin`); `etaGut` entfällt.
- **Prüfung:** `flaechen.test.mjs` „Sicherheit: Test-Garten mit klarer
  Trennung (Trennschärfe 0,91) – Rasen mit Zuschlag (1); mit trennschaerfeMin
  0,95 gilt die feste Schwelle – ohne Zuschlag (höchstens 0,85)“ (Mutanten F7
  und F-ZuschlagFest getötet). Ob die Sicherheiten zu echten Bildern passen:
  C11. **C11 (25.12.2026): nicht prüfbar** – beide echten Bilder sind kein
  Sommerbild (Rasen dort ohnehin höchstens 0,55, keine Runde 1); offen bis
  C12 (Bauplan 8.6/9). Seit der Prüfung der Abstimmung gibt es den Zuschlag
  auch, wenn Otsu über „zwei Gruppen“ gilt (`zweiGruppen`, nicht fest).

### 9 (niedrig) Text „Keinen klaren Rand gefunden – „Kleiner“ …“ — behoben

- **Behebung:** `zauberstabHinweis` nennt nur die Knöpfe, die gerade gehen:
  „Rasen, rund 120 m² – kein klarer Rand: „Größer“ oder selbst zeichnen.“
- **Prüfung:** `flaechenvorschlaege.test.mjs` „… Vorrang 3: kein klarer Rand –
  nur die Knöpfe, die gehen …“.

### 10 (niedrig) Testlücken laut Mutantenprobe — 9 geschlossen, 2 abgelehnt

| Mutante | Neue Prüfung | Ergebnis |
|---|---|---|
| A9 | `analysebild.test` „Flugdatum lesen: nach dem Datum abgeschnitten …“ | getötet |
| U9 | `umriss.test` „Schnittlinien: Beim angepassten Vereinfachen wandert keine Ecke über die Schnittlinie (2502 zufällige Teile …)“, dazu eine genaue Überlappungsprüfung im Belastungstest | getötet |
| F6 | `flaechen.test` „Erdfleck von 1,4 m² im Rasen (ein Beet) …“ | getötet |
| F7, F16 | siehe Funde 7 und 8 | getötet |
| F8 | `flaechen.test` „Ohne genauen Zuschnitt (familie, zwei Abwandlungen): kein Umriss liegt zu mehr als 0,5 % in einem Gebäude …“ | getötet (0,8 %) |
| Z4 | `zauberstab.test` „Randzugabe: der Weg 0,9 m (reihenhaus, Unschärfe 0,9) …“ | getötet |
| Z5 | `zauberstab.test` „Ein Gully (0,25 m²) im Rasen …“ | getötet |
| Z10 | jetzt gleichwertig: Der Tipp ist durch die Freigabe des Gegenstands nie gesperrt; die Zeile bleibt als Sicherung. Das Verhalten prüft Fund 1 (Mutante Z-Gegenstand getötet). | – |
| A8, U4 | **abgelehnt:** gleichwertig, wie die Prüfung selbst schreibt (A8: nach `leere()` ist der Platz ohnehin frei; U4: die Formänderung fängt es ab) – keine Prüfung kann sie unterscheiden | – |

Dabei gefunden (schon vor der Behebung so): Beim 0,8-m-Weg (schmalweg) macht
die Randzugabe den Weg etwas breiter (IoU 0,84 statt 0,94 ohne) – als
`HINWEIS (offen)` im Test und als Frage 2 im Bauplan (C11).

---

## Prüfung „Einbau“

### 11 (hoch) Prüfung aus Schritt 2 fest an vorschlaege.js gebunden — Baustein behoben, Einbau im Bauplan

- **Nachgeprüft:** `pruefung-einbau/einbau-proben.mjs` P1/P2 (Ausgabe der
  Prüfung): „vorschlagkarte.js: fehlt in FV → LADUNG_MAX, OFFEN_MAX“,
  „pruefung.js: fehlt in FV → ortVon“, „FV.LEISTE.nichtsGefunden(3) →
  TypeError“; mit `V.ladung` kämen Pool (0,95) und Stellplatz (0,85) in Runde 1.
- **Behebung (`flaechenvorschlaege.js`):** wie Teil A `ortVon(objekt)` (der
  Innenpunkt – dieselbe Signatur), `LADUNG_MAX`, `OFFEN_MAX`,
  `LEISTE.offen(n)`, `LEISTE.alleUebernommen(n)`, `LEISTE.allesGeprueft(u,
  v)`; `LEISTE.nichtsGefunden` heißt `nichtsNeuesImLuftbild` (eine andere
  Form als in Teil A). `ordne`, `ausFlaechen` und `erledige` setzen den Ort
  mit `ortVon` – so gilt `v.ort === ortVon(v.objekt)`.
- **Bauplan 2.7/C8:** `pruefung.js` und `vorschlagkarte.js` (Neubau von
  Schritt 2 – ein anderer Ordner, hier nicht zu ändern) bekommen den Baustein
  als T; Nummern bei `T.ortVon(v.objekt)`; Verlauf mit `flaechenvorschlaege`;
  „Restfläche als Rasen“ ruft `FV.entfallenDurch` eigens mit dem Rest-Rasen.
- **Prüfungen:** `flaechenvorschlaege.test.mjs` Teil 10a („Schnittstelle:
  alle 25 gemeinsamen Namen und alle 4 gemeinsamen Hinweise der Leiste haben
  dieselbe Form …“, „… alles, was die Prüfung aus Schritt 2 aufruft, gibt es
  auch hier …“) und Teil 10b (eine Prüfung nach dem Vorbild von
  `pruefung.js` mit T: „„Alle n übernehmen“ mit T = Teil B nimmt nur Rasen
  …“, „… nach „Rückgängig“ findet die Prüfung zu jedem der 12 Vorschläge
  seine Antwort wieder …“, „… jede Nummer steht in ihrer Fläche … auch beim
  L-förmigen Weg …“, „… „Restfläche als Rasen“ …“).
- **Nachher:** P2 → „fehlt in FV → (nichts)“, `alleUebernommen` und
  `allesGeprueft`: function; `erledigt-probe.mjs` → „mit FV.erledige gemerkt →
  0 kommen wieder“.

### 12 (mittel) Sommerbild kommt während Teil B von selbst — im Bauplan (C7/C8/C10)

- **Nachgeprüft:** Die Ursache liegt in `luftbildzeile.js` des Neubaus von
  Schritt 2 (`datumDa` → `vielleichtVonSelbst`) – einer bestehenden Datei.
- **Umgang:** Bauplan 2.7: `pruefungBeginnt({ sommerbild: false })` für Teil
  B und den Zauberstab, `zeigeAktuelles()`; C8: beim Übergang erst
  `pruefungEndet()`, dann Teil B; C10: Test „Winterbild, Flugdatum kommt
  spät, Teil A leer → Teil B ohne Sommerbild“ (Archiv-Antwort wie
  `ARCHIV_INFO`). Ein Test ist erst mit dem Einbau möglich.

### 13 (mittel) Eine Nachbarkachel im Rand entscheidet für den Garten — behoben

- **Nachgeprüft:** `gemischt-probe.mjs` (Ausgabe der Prüfung) → (a) und (b)
  „8 Rasen … in Runde 1: 0 · „gemischt“: 8“; `kaumgruen-probe.mjs` → mit
  Straße im Westrand „Hinweise: ["schwelle-fest","kaum-gruen"]“, 9 statt 13
  Vorschläge (Stellplatz, Weg und Terrassen fehlen).
- **Behebung:** `analysebild.js`: `flug.einheitlich` nach **Jahreszeit** und
  nur über die Kacheln, die das **Grundstück** berühren (`einheitlichFuer`);
  `jahreszeitVon` steht jetzt dort. `flaechen.js`: eigene Schwellen je
  Kachel, sobald zwei Daten im Ausschnitt verschieden sind (unabhängig von
  `einheitlich`); „kaum-gruen“ und „schwelle-fest“ nur aus Zonen mit
  Grundstück (`zonen[].imGrundstueck`). `flaechenvorschlaege.js`: „gemischt“
  nur für einen Fund, dessen Fläche über Kacheln verschiedener Jahreszeit
  reicht.
- **Prüfungen:** `analysebild.test` „einheitlich: Grundstück ganz in einer
  Kachel, nur der Rand in einer Winterkachel → ja; …“, „Laden: nur der Rand in
  einer Winterkachel – einheitlich bleibt true …“, „Jahreszeit: Mai bis
  September Sommer …“; `flaechen.test` „kaum Grün nur aus Zonen mit
  Grundstück …“; `flaechenvorschlaege.test` „Zwei Flüge: ein Rasen ÜBER die
  Kachelgrenze …“, „… ein Rasen ganz in der Sommerkachel bleibt ohne
  „gemischt“ …“, „… zwei Sommerflüge an verschiedenen Tagen …“;
  `luftbild-nachbau.test` „gemischt (nur der Rand im Winterflug, das
  Grundstück ganz im Sommerflug): einheitlich true …“ (umgestellt).
- **Nachher:** gemischt-probe (a) und (b) → „7 Rasen … in Runde 1: 7 ·
  „gemischt“: 0“; kaumgruen-probe mit Straße → „Hinweise: []“, 12 Vorschläge
  mit Stellplatz, Weg und Terrassen.

### 14 (mittel) Flugdatum doppelt geholt, nur 5 s Geduld — behoben, Anbindung in C7

- **Nachgeprüft:** `einbau-proben.mjs` P3 (Ausgabe der Prüfung): „analysebild
  nach 5.3 s: flug = {"datum":null …}“ → 8 Rasen, keiner in Runde 1, kein Stand.
- **Behebung:** `WARTEZEIT_INFO_MS` 15.000 (wie die Luftbild-Zeile) und die
  Option `bekannteDaten` (je Kachel; für diese Kacheln geht keine Anfrage
  hinaus).
- **Prüfungen:** `analysebild.test` „bekannteDaten: für die bekannte Kachel
  geht keine Anfrage hinaus (3 statt 4) …“, „bekannteDaten: ein ungültiger Tag
  oder null zählt nicht …“, „Flugdatum: ist die Wartezeit fürs Datum kürzer
  als die Antwort, fehlt es; ist sie länger, kommt es (Standard 15 s …)“.
- **Nachher:** P3 → „analysebild nach 6.4 s: flug = {"datum":"2025-06-18" …}“,
  7 Rasen in Runde 1, „Stand Juni 2025“. C7: Die Zeile reicht ihre Daten je
  Kachel an `bekannteDaten` weiter (Bauplan 2.7).

### 15 (mittel) Gebäude des Plans zählen beim Zauberstab nicht — behoben

- **Behebung:** `analysebild.utmRingeAus` (auch in `flaechen.js`
  verwendet): Flächen des Plans in Länge/Breite werden umgerechnet;
  Unerkennbares (nur „ring“, ein Baum) wirft einen Fehler statt still zu
  fehlen. Neu `FV.gebaeudeAusPlan(objekte)` (alle Flächen der Gruppe
  „Bebaut“).
- **Prüfungen:** `analysebild.test` „Gebäude des Plans (Länge/Breite) im
  Raster: dieselben Gebäude-Bildpunkte wie mit den UTM-Ringen …“, „… ein Baum
  (kein Umriss) ist ein Fehler im Programm …“, „Masken: … ein Objekt nur mit
  „ring“ ist ein Fehler im Programm …“ (umgestellt);
  `flaechenvorschlaege.test` „gebaeudeAusPlan: nur die Gebäude des Plans …“,
  „… Tipp mit Typ Rasen mitten im von Hand gezeichneten Gartenhaus …“.
- **Nachher:** `einbau-proben.mjs` P5 → „Gebäude-Bildpunkte: mit dem
  Plan-Objekt 4440, mit dem UTM-Ring 4440“, beide
  `{"geht":false,"grund":"gebaeude"}`.

### 16 (niedrig) zauberstabObjekte nimmt ein Datum für alles — behoben

- **Behebung:** `zauberstabObjekte(form, typ, flug)`: das Flugdatum je Ring
  (Kachel unter seinem Innenpunkt, wie bei `ausFlaechen`); ein einzelnes
  Datum geht weiter.
- **Prüfung:** `flaechenvorschlaege.test` „zauberstabObjekte mit dem Flug: je
  Ring das Flugdatum der Kachel unter seinem Innenpunkt …“.

### 17 (niedrig) Die Ablage gibt ladeHoehen kein signal — behoben

- **Nachgeprüft:** `ablage-probe.mjs` (Ausgabe der Prüfung) → „Optionen an
  ladeHoehen: dienst, holen“, Abbruch kam als „AnalyseFehler(„abgebrochen“)“.
- **Behebung:** `neueAblage` gibt `ladeHoehen` die Option `signal` (und
  weiter ein `holen` mit Abbruch für ein älteres `ladeHoehen`); ein Abbruch
  der Höhen kommt als `HoehenFehler("abgebrochen")`.
- **Prüfungen:** `analysebild.test` „Ablage Höhen mit dem ladeHoehen aus
  Schritt 2: es bekommt das Abbruch-Signal …“, „Ablage Höhen: … Fehler:
  HoehenFehler „abgebrochen““ (umgestellt).
- **Nachher:** `ablage-probe.mjs` → „(1) Ablage: Abbruch nach 50 ms →
  HoehenFehler(„abgebrochen“) · Optionen an ladeHoehen: dienst, holen, signal“.

### 18 (niedrig) Zauberstab-Leiste am kleinsten Handy — Texte behoben, Knopfbreite in C9

- **Behebung:** `zauberstabHinweis` – EIN Satz mit fester Vorrangregel
  (keine Form → hoch → kein Rand → geteilt → Vorschau);
  `LAENGSTE_TEXTE.zauberstab` mit allen Fällen, `leiste` nur noch Teil B.
- **Gemessen** (Chromium, Gestaltung aus Schritt 2, nur gelesen;
  `werkstatt4/behebung/hinweismass2.mjs`): Zauberstab höchstens 3 Zeilen bei
  320 px und 2 bei 375 px (vorher bis 5); Teil B höchstens 3 / 2.
- **C9 (Bauplan):** Segmente bei 320 px schmaler (die Zeile „Frei zeichnen /
  Rechteck / Zauberstab“ ist 7 px zu breit), Kleiner/Größer kompakt,
  `platzFuerLeiste` misst den Zauberstab-Zustand mit.
- **Prüfungen:** `flaechenvorschlaege.test` sechs Prüfungen
  „zauberstabHinweis …“, „LAENGSTE_TEXTE: je Stelle eine Liste … – eigens –
  zauberstab …“, „… kein Hinweis von Teil B … länger als der längste in
  „leiste“; kein Satz des Zauberstabs … “.

### 19 (niedrig) Statuszeile braucht die Ersatzform — behoben

- **Behebung:** Der Start von Teil B ohne „erst“: „Rasen und Wege: 60
  Vorschläge – zählen nach „Stimmt““ – gemessen **eine Zeile bei 375 px**
  (vorher zwei; `werkstatt4/behebung/statusmass.mjs`). Bei 320 px sind Teil A
  und Teil B zweizeilig wie bisher; die Ersatzform (einzeilig) wählt dort die
  Prüf-Karte in C8 (Bauplan 2.7).
- **Prüfung:** `flaechenvorschlaege.test` „Statuszeile: „Rasen und Wege: 3
  Vorschläge – zählen nach „Stimmt““ … (kurz genug für eine Zeile am iPhone
  …)“.

### 20 (niedrig) Texte — behoben

1. April und Oktober: Begründung „Nicht aus dem Sommer – schwächer grün,
   Rand und Fläche bitte prüfen.“ und „Im Luftbild ist kaum Grün zu sehen …“
   (das Merkmal „winterbild“ – nicht in Runde 1 – bleibt). November bis März
   wie bisher „Im Winterbild …“.
2. „…, rund 120 m² – laut Höhenmodell steht hier etwas über 0,5 m hoch: Form
   bitte prüfen.“
3. „Für so ein großes Grundstück sucht Grünriss keinen Rasen und keine Wege
   (bis etwa 65 × 65 m).“ (aus `MAX_BILDPUNKTE` und dem Rand gerechnet)
4. „…, in 7 Flächen geteilt, damit sie gut zu bearbeiten sind.“
5. Der Zauberstab nennt beim Weg die Länge („Weg, rund 17 m lang – …“).

- **Nachgeprüft:** `april-probe.mjs` (Ausgabe der Prüfung) → für 20.04. und
  05.10. „Im Winterbild schwächer grün …“.
- **Prüfungen:** die wörtlichen Prüfungen in Teil 7 (umgestellt) und neu „…
  winterbild im April oder Oktober …“, „… kaum Grün im April oder Oktober …“.
- **Nachher:** `april-probe.mjs` → April/Oktober „Nicht aus dem Sommer –
  schwächer grün, …“ bzw. „Im Luftbild ist kaum Grün …“, März „Im Winterbild
  …“.

### 21 (niedrig) Ein Rasen-Stück von 1,5 m² in Runde 1 — behoben

Wie Fund 3: Der Splitter kommt zum Nachbarteil, `ERWARTET` im Nachbau ist
angepasst (12 Vorschläge, „Alle 7 übernehmen“; im Winter 13). Die Idee
„Restfläche als Rasen anbieten“ steht als Frage im Bauplan (Abschnitt 7).

### 22 (niedrig) Für C10 fehlen Auto und Archiv; andere Kataster-Welt — im Bauplan (C10)

- **Nachgeprüft:** `hoehen-nachbau.cjs` hat kein Auto und kein Zelt; das
  Muster des Luftbild-Nachbaus trifft `wms_nw_hist_dop` nicht; der
  Kataster-Nachbau aus Schritt 2 hat `OST0` 451035,59.
- **Umgang:** Bauplan C10: `hoehen-nachbau.cjs` um `{ auto: true }`
  erweitern (eine bestehende Testdatei – im Einbau, nicht hier),
  Archiv-Antworten wie in `zeichnen.test.cjs`, Gebäude aus `katasterGml` des
  Höhen-Nachbaus, „Kleiner“ ist zu Beginn aus.

### 23 (niedrig) Teil B als eigener Rückgängig-Schritt — im Bauplan (C8)

- **Umgang:** Bauplan C8 und 2.7: `flaechenvorschlaege` in `planAlsText` und
  `stelleHer`; Teil B erst beim Übergang von A zu B (oder „Später“/Schließen)
  als eigener Schritt eintragen; C10 prüft „Rückgängig je Teil“ in genau
  dieser Reihenfolge. (`editor.js` gehört zum Einbau.)

---

## N1 (beim Nachprüfen gefunden) zauberstabHinweis mit der Liste der Stufen — behoben

- **Gefunden:** Beim Anpassen von p7 an den neuen Text übergab ich, wie es
  nahe liegt, `stufen: erg.stufen` (die Liste aus `zauberstab.js`) statt
  ihrer Zahl – „Größer“ fiel still weg („Rasen, rund 198 m² – „Übernehmen“.“
  bei 2 Stufen). Der Einbau (C9) hätte denselben Fehler machen können.
- **Behebung:** `stufen` darf die Zahl oder die Liste sein.
- **Prüfung:** `flaechenvorschlaege.test` „… stufen darf auch die Liste aus
  zauberstab.js sein (erg.stufen): dieselben Knöpfe wie mit der Zahl“
  (Mutante FV-Stufenliste getötet). **Nachher:** p7 a) „„Größer“ oder
  „Übernehmen““.

## Kein Fund

Die Zufallsprobe p9 meldete einmal „Prüfung scheitert (Unable to complete
output ring …)“ – das kam aus der Messung der Probe selbst
(`polygonClipping.intersection` dort), nicht aus einem Baustein. Ebenso ist
p7 c) (ein winziger Fleck, ringsum 3 m hoch) kein Fehler: Die Höhenkante
misst vom Boden am Tipp – ist ringsum alles 3 m hoch, ist das dort der Boden
(so festgelegt: Höhe am Tipp sperrt nie).

## Offene Fragen an die Nutzerin

Im Bauplan Abschnitt 7: (1) Ein Rasen in vielen Stücken – so lassen, Rasen
unter Terrasse/Weg/Pool durchgehen lassen oder „Restfläche als Rasen“
anbieten? (2) Breite schmaler Wege mit Randzugabe – an echten Bildern (C11)
entscheiden.
