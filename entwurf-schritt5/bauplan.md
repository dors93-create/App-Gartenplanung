# Bauplan Schritt 5 – Sonnenkarte und Boden

Stand 25.12.2026, nach der Prüfung überarbeitet · Vorbereitung, noch kein
Einbau · Grundlage: `CLAUDE.md` und der Live-Stand (feb7390,
Fahrplan-Schritte 1–3 live), der Einbau von Schritt 4 (Zweig
`arbeit-schritt4-einbau`, Format 6), die vier Recherchen in `werkstatt5/`
(Sonne, Boden, Nutzen und Darstellung, Einbau), ein eigener Rechenversuch
(`werkstatt5/entwurf/`), zwei Prüfungen (`werkstatt5/pruefung-rechnen/`,
`werkstatt5/pruefung-nutzen/`) und die Nachmessungen beim Einarbeiten
ihrer Funde (`werkstatt5/einarbeitung/`, Abschnitt 8.8). Für die
Nutzerin: `entwurf.md` und `fragen.md`; für ihr iPhone: `proben.md`.

---

## 0 Kurz gesagt

- **Was:** In „Plan ansehen“ eine Themenwahl **Bestand · Sonne · Boden**
  (unten links, an Stelle von „Skizze | Sauber“, das in die Legende rückt).
  - **Sonne:** Für jede 0,5-m-Zelle des Grundstücks die Stunden direkter
    Sonne an einem klaren Tag, gemittelt über einen Zeitraum (beim Öffnen
    das **Gartenjahr** April–September; dazu Frühling, Sommer, Herbst), in
    drei Stufen **sonnig ≥ 6 h · halbschattig 3–6 h · schattig < 3 h**.
    Ein Tipp gibt die Karte „Stelle“ (mit „Liegt in: … ›“ zum Steckbrief),
    ein Tipp auf ein Etikett den Steckbrief mit „Sonne“, „Übers Jahr“
    (Band März–Oktober) und „Tageszeit“ (morgens bis 11 Uhr, mittags
    11–15 Uhr, nachmittags ab 15 Uhr, dazu „im Sommer Sonne bis etwa …
    Uhr“). Weicht der Hochsommer vom Gartenjahr ab, steht das dabei. Am
    Nordpfeil der Sonnenbogen. Wahlweise Schatten um 10, 13, 16 und 19 Uhr
    (F5).
  - **Boden:** eine Karte „Boden der Gegend“ aus der Bodenkarte NRW
    1 : 50.000 (IS BK 50, GetFeatureInfo) an der Mitte des Grundstücks und
    vier Nachbarpunkten in 75 m, in Alltagssprache, mit dem Satz zu ihren
    Grenzen, der Anleitung zur Fingerprobe und dem Quellenvermerk nach
    dl-de/by-2-0. Keine eingefärbte Bodenfläche.
- **Woraus:** nDOM wie in Schritt 2, aber mit **60 m Rand**
  (`ladeHoehen(…, { rand: 60 })`); Gebäude des Katasters mit demselben
  Rand (`holeGebaeude(…, { rand: 60 })`; ab 500 Einträgen zusätzlich mit
  15 m), damit Dächer keine Kronen sind; Gebäude, Gewächshäuser und Hecken
  des Plans; Sonnenstand nach NOAA (eigene Formeln); Schatten mit dem
  Streifenverfahren **B2 nachgeschärft** (Kronenfenster je Zielhöhe,
  Hindernisse ab ihrer nahen Kante – Festlegung F), **nur auf den Linien
  durchs Grundstück**; Kronen ab 3 m mit 25 % Stammraum, Licht durch Laub
  3 %, kahl 50 %; Hecken immer massiv; **16 Stichtage** (8. und 23. jedes
  Monats März–Oktober, bis 40.000 Ziele), 15-min-Takt, Sonne ab 5°,
  Azimut um die **Nordabweichung** des Messnetzes gedreht.
- **Genauigkeit (gemessen, 8.8):** Verfahren gegen einen Strahl je Ziel
  im Gartenjahr Ø 4,7–5,1 min (erfundene Siedlung) bzw. 9,3 min (echte
  Coesfelder Höhen), 1,6–3,1 % andere Stufe; Takt und Stichtage zusammen
  Ø 2,8–3,1 min, 0,7–1,4 %.
- **Rechenzeit (gemessen, Node, unter Last):** üblicher Garten mit 60 m
  Rand 0,32 s, 100 × 100 m 0,91 s – am iPhone geschätzt 0,4 s bzw. 1,2 s,
  im Web Worker.
- **Gespeichert wird nichts** (Empfehlung T1): Die Planansicht bleibt „nur
  zum Ansehen“, das Speicherformat bleibt bei 6 (Schritt 4). Höhen und
  Gebäude werden je Seitenladen einmal geholt und im Arbeitsspeicher
  gemerkt; gerechnet wird bei jedem Öffnen von „Sonne“ neu, wenn sich der
  Plan geändert hat.
- **Jetzt:** nur neue Dateien **S1–S6** (Rechnen, Texte, Tests, die Datei
  der Hol-Seite) – ohne jede Anfrage an Dienste des Landes. **Später:**
  Skizzen je Lage (S7a), Einbau **S7–S10**, erst nach dem Einbau von
  Schritt 4 (beide ändern `main.js` und `plandaten.js`; die Umrisse der
  Stufen brauchen `src/umriss.js` aus Schritt 4; `editor.js` bleibt
  unverändert). **Danach:** Proben am iPhone (S11), Probegarten (S12),
  Veröffentlichen (S13).
- Alle einstellbaren Werte stehen in `STANDARD` der jeweiligen Datei,
  jeder mit Grund im Kommentar.

---

## 1 Entscheidungen

### 1.1 Fragen an die Nutzerin (offen – `fragen.md`)

| | Frage | Empfehlung | Folge im Bau (Empfehlung) | Folge der anderen Antworten |
|---|---|---|---|---|
| F1 | Wo zuerst? | in „Plan ansehen“ (Sonnenplan und Steckbrief) | S7–S8 in `planblatt.js`, `plandaten.js`, `planansicht.js`; Themenwahl unten links, „Skizze \| Sauber“ in der Legende (Festlegung Y); der Editor bleibt unverändert | b/c: Schicht im Editor (Knopf in der Luftbild-Zeile, Luftbild entsättigt über `raster-saturation`, Stufen als eigene MapLibre-Quelle, Regeln mit Sommerbild, Prüfung und Teil B aus Schritt 4) – braucht einen eigenen Entwurf, erst nach der Überarbeitung der Handy-Bedienung |
| F2 | Zeitraum beim Öffnen? | Gartenjahr April–September; beim Antippen die andere Lesart, wenn ihre Stufe abweicht | `STANDARD.zeitraumBeimOeffnen: "gartenjahr"`, `STANDARD.andereLesart` | b: `zeitraumBeimOeffnen: "sommer"` (die andere Lesart bleibt); c: acht Monate im Menü (Band zeigt sie schon) |
| F3 | Stufen? | drei, 6 h / 3 h | `STANDARD.stufen` mit `abH` 6 / 3 / 0 (2.4) | b: vier Stufen 6 / 4 / 2 h – eine vierte Datenfarbe, Palette neu prüfen (Z12 und Abschnitt 8.6) |
| F4 | Bodenkarte zeigen? | ja, „Boden der Gegend“ + Fingerprobe; eigene Probe später | `boden.js` liest nur, nichts wird gespeichert | b: Format 7 (`standort.boden.eigene`), Formular, Speicherweg über den Öffner der Planansicht (Editor bzw. Liste – sonst zwei Schreiber); c: kein Dienst, nur Anleitung (Proben P6–P11 entfallen). a und b nur, wenn P6 CORS zeigt – sonst c |
| F5 | Schatten zu Uhrzeiten? | ja, 10 · 13 · 16 · 19 Uhr, heute (Nov.–Feb.: 15.03.); 19 Uhr nur, solange die Sonne dann ≥ 5° steht (bei 51,5° N vom 28.03. bis 18.09.) | `STANDARD.uhrzeiten = [10, 13, 16, 19]`; je Knopf ein Sonnenstand, auf der Seite gerechnet | b: entfällt; c: Schieber (eigener Entwurf, nicht empfohlen) |
| F6 | Hol-Seite auf die Live-Adresse? | ja, vorübergehend wie bei Schritt 4 | S6 bauen, nach Zustimmung veröffentlichen, nach S11 entfernen | b: erst nach dem Einbau von Schritt 4; c: Boden bleibt offen (F4 c), Zeiten bleiben geschätzt |

Die frühere Frage zum Laub im Frühling ist jetzt Festlegung I (bis Ende
April kahl). Die Nutzerin kann sie in ihrer Antwort umstoßen
(`tauKahl: 0.03` – immer belaubt).

### 1.2 Offene technische Entscheidungen (mit Empfehlung)

- **T1 – Ergebnis speichern?** (a) **Nein** (**Empfehlung**): Gemerkt wird
  je Seitenladen nur das Heruntergeladene – Höhengitter, Stand und
  Gebäude, Schlüssel: Kennungen der Flurstücke + Rand. Raster und
  Ergebnis werden neu gerechnet, sobald sich etwas ändert, das sie
  bestimmt: Schlüssel des Ergebnisses = Schlüssel der Daten + Fassung von
  `STANDARD` + Prüfsumme der Umrisse von Gebäuden, Gewächshäusern und
  Hecken des Plans (zeichnet man im Editor ein Gartenhaus ein, stimmt die
  Sonne beim nächsten „Sonne“). (b) die Umrisse der Stufen am Garten
  speichern (Format 7, je Garten etwa 10–90 KB; offline sofort da);
  (c) das Höhenbild speichern (50–150 KB, als Text ein Drittel mehr).
  Grund für (a): Die Planansicht speichert bewusst nichts (Schritt 3);
  die Rechnung ist schnell; das Ergebnis passt immer zu den aktuellen
  Einstellungen; kein Konflikt mit Format 6 aus Schritt 4. Preis: Ohne
  Netz keine Sonne, und jedes erste „Sonne“ nach einem Neuladen braucht
  Netz (0,1–0,3 MB; Safari lädt Seiten im Hintergrund oft neu). Steht so
  im Entwurf (3 und 5); die Nutzerin wird nicht eigens gefragt (höchstens
  sechs Fragen) – (b) lässt sich später ohne andere Folgen nachrüsten.
- **T2 – Boden wann holen?** (a) beim ersten Tipp auf „Boden“ je
  Seitenladen (**Empfehlung**); (b) mit „Automatisch erfassen“ und am
  Garten speichern (Format 7).
- **T3 – Boden an wie vielen Punkten?** (a) an der Mitte des Grundstücks
  und vier Nachbarpunkten in 75 m (Norden, Osten, Süden, Westen) – fünf
  Anfragen parallel (**Empfehlung**). Liegt an einem Nachbarpunkt eine
  andere Einheit: „In der Nähe (etwa 75 m) liegt auch: …“. Nie „zwei
  Böden in deinem Garten“: Die Grenzen einer Karte 1 : 50.000 sind nur
  auf etwa 0,5–1 mm der Karte genau, also 25–50 m (Faustregel, Annahme;
  Bodengrenzen sind zudem oft fließend) – Punkte im Garten selbst können
  keine echte Grenze zeigen (Festlegung R). (b) nur die Mitte.
- **T4 – Stufen zeichnen:** (a) Flächen aus Umrissen, **gestapelt und
  deckend** (**Empfehlung**): unten R1 = alle Ziele in der Farbe
  „sonnig“, darüber R2 = halbschattig ∪ schattig, darüber R3 = schattig;
  jede Fläche einmal mit `flaechenFormen` und `vereinfache` aus
  `umriss.js` (Toleranz 0,6 Zellen). Die Farben werden vorab mit dem
  Papier gemischt (55 % Deckkraft als deckende Farbe, wie `malPapier` in
  `planblatt.js`), nicht halbdurchsichtig gezeichnet. So gibt es weder
  Lücken noch dunklere Überlappungen: Einzeln vereinfachte Stufen gaben in
  Coesfeld F13 39 Überlappungen (4,3 m²) und 58 Lücken (8,4 m²) auf etwa
  263 m Grenze (Prüfung, nachgerechnet). In „Skizze“ zusätzlich je Stufe
  eine eigene Schraffur (die untere verschwindet unter der deckenden
  oberen). Die Flächen in m² kommen aus den Zellen, nicht aus den
  Umrissen. (b) Rasterbild (Canvas → `<image>`), billiger, aber kantig
  oder verschwommen und ohne Schraffur.
- **T5 – Große Grundstücke:** (a) bis **40.000 Ziel-Zellen** (1 ha)
  16 Stichtage, darüber 8 (je Monat der 15.); der Rahmen höchstens 500 m
  je Seite (der Rand wird gekürzt, mindestens 15 m, mit Hinweis), sonst
  „zu groß“ (**Empfehlung**). Gemessen (8.8, Node): 39.346 Ziele mit 16
  Stichtagen 0,91 s, 99.842 Ziele mit 8 Stichtagen 1,44 s, 508.004 Ziele
  (Rahmen 500 m) mit 8 Stichtagen 6,75 s – am iPhone geschätzt 1,2 s,
  1,9 s und 8,8 s. Ab einer geschätzten Sekunde zeigt die Planansicht den
  Fortschritt. (b) feste Obergrenze 250 × 250 m.
- **T6 – Kronen-Unterkante:** (a) 25 % des örtlichen Höchstwerts
  (Fenster 5 × 5 Zellen = 2,5 m) (**Empfehlung**: am Kronenrand nicht zu
  tief); (b) 25 % der Zellhöhe; (c) aus der Baumhöhe von `erkennung.js`
  je Krone (genauer, koppelt aber zwei Bausteine).
- **T7 – Hang:** (a) immer ein Satz in der Legende (**Empfehlung**,
  solange kein Geländemodell); (b) Geländeneigung aus dem DGM des Landes
  (nach Probe P12) – erst ein späterer Schritt.

### 1.3 Festlegungen dieses Plans (mit Grund)

- **A – Raster 0,5 m** wie das nDOM, nirgends gröber. Gemessen: 1-m-Zellen
  liegen im Mittel 36 min daneben, 10–15 % der Zellen in einer anderen
  Stufe (8.5); das Verfahren aus F ist schnell genug.
- **B – Rand 60 m, Sonne zählt ab 5° Höhe.** Recherche „Sonne“: mit 15 m
  Rand erscheint ein Siedlungsgarten im Mittel 16–45 min zu sonnig, mit
  60 m und 5° bleiben 4–9 min (in der Prüfung bestätigt). Sonne unter 5°
  ist schwach und kommt im Siedlungsgebiet selten durch. Das Höhenbild
  bleibt klein (üblicher Garten etwa 51 KB, 100-m-Garten etwa 115 KB –
  geschätzt aus der Dichte des Coesfelder Bilds).
- **C – 15-min-Takt**, je Schritt der Stand in der Mitte. Gemessen mit B2
  nachgeschärft (8.8): Takt und Stichtage zusammen gegen jeden 2. Tag mit
  5-min-Takt im Gartenjahr Ø 2,8–3,1 min, 0,7–1,4 % andere Stufe. 30 min
  (Vorgabe von UMEP) gäbe laut Recherche etwa doppelt so viel Fehler aus
  dem Takt.
- **D – Stichtage: der 8. und der 23. jedes Monats März–Oktober (16
  Tage).** Gemessen (8.2): Gartenjahr gegen jeden 2. Tag im Mittel
  2,6–3,0 min, die Monate 6–8 min, der Herbst 4,6–7,1 min. Nur der 15.:
  Monate 10–14 min, Herbst 10–13 min und bis 5,6 % andere Stufe; der 21.
  ist schlechter als der 15. Drei Tage je Monat brächten wenig mehr
  (Monate 4–6 min) für 50 % mehr Zeit. Mit dem nachgeschärften Verfahren
  liegen Verfahren (5–9 min) und Takt/Stichtage (3 min) in derselben
  Größenordnung – an Takt und Stichtagen zu sparen lohnt nicht.
- **E – Nordabweichung:** Das Raster liegt im Messnetz (UTM, „Gitter-
  Nord“), der Sonnenstand gilt für geografisch Nord. Azimut im Messnetz =
  Azimut + Abweichung an der Mitte des Grundstücks (dieselbe Rechnung wie
  `nordWinkelAn` in `plandaten.js`: Aachen 2,26°, Köln 1,58°, Coesfeld
  1,44°, Höxter −0,30°). Gemessen (8.3): ohne die Drehung im Mittel
  5–7 min daneben, 1–2,4 % andere Stufe, um 10 Uhr 2–3 % der Zellen mit
  falschem Schatten – bei null Kosten.
- **F – Verfahren „B2 nachgeschärft“, nur auf Linien durchs Grundstück:**
  eine Fahrt je Sonnenstand über die digitalen Linien zur Sonne (der
  Höchstwert der massiven Hindernisse sinkt je Schritt um
  `fall` = Weg · tan(Höhe); Kronen werfen „Schattenfenster“ als Zähler je
  Linie), aber nur über die Linien, die das Rechteck der Ziele berühren,
  und je Linie nur bis hinter die letzte Ziel-Zelle. Zwei Korrekturen aus
  der Prüfung:
  - **K1 – Kronenfenster je Zielhöhe:** Die Fenster gelten für einen
    Zielpunkt 0,1 m über dem Boden. Für ein Ziel mit Zielpunkt z0 (Beet,
    Hecke, Strauch – Festlegung H) liegt das Fenster um (z0 − 0,1) / fall
    Schritte näher; der Zähler wird darum an der Stelle
    s + round((z0 − 0,1) / fall) gelesen (Zählerstand plus die schon
    eingetragenen Änderungen bis dorthin – nur Kronen in Richtung Sonne,
    die schon eingetragen sind, zählen). Die Vorausschau reicht höchstens
    (`zielZmax` − 0,1) / fall Schritte, so weit wird der Zähler je Linie
    geleert.
  - **K2 – Hindernis ab der nahen Kante:** Ein Strahl tritt an der nahen
    Kante in eine Zelle ein, nicht in ihrer Mitte. Massive Zellen zählen
    darum mit Höhe + fall/2, Kronenfenster reichen je Seite einen halben
    Schritt weiter. Ohne K2 ist B2 fast überall zu sonnig.
  Gemessen (8.8, gegen einen Strahl je Ziel mit 0,1 m Schritt, gleiche
  Stände): im Gartenjahr Siedlung Ø 4,7 bzw. 5,1 min (vorher 14,9 bzw.
  15,8), echte Coesfelder Höhen Ø 9,3 min (vorher 26,1), andere Stufe
  1,6–3,1 % (vorher 3,3–7,9 %), Richtung fast null (vorher bis +15 min);
  erhöhte Ziele in Coesfeld Ø 13,7 min (vorher 51,6). Verworfen: „dicke
  Linie“ (je Schritt beide Zellen beiderseits der Linie) – zu schattig
  (Coesfeld Ø 17,9 min, Richtung −9,8; mit K2 Ø 39,1 min); zwei Linien je
  Zelle – nur etwa 10 % besser für die doppelte Zeit. Kosten von K1 + K2:
  das 1,1- bis 2-fache von B2 (unter Last gemessen; in S2 schlank halten,
  Ziel höchstens 1,5-fach). „Nur Linien“ liefert in allen Zielen dasselbe
  wie das ganze Raster (für B2 gemessen in 8.1; in S2 als Prüfung).
- **G – Zellarten** (je Zelle, aus nDOM, Kataster und Plan):
  - **Gebäude:** Zelle im Umriss eines Gebäudes des Katasters, um 1 m
    erweitert (Dachüberstand), oder eines Gebäudes des Plans (Gruppe
    „bebaut“ ohne Gewächshaus) – **massiv**. Unterirdisches (Tiefgarage)
    zählt nicht. **Fehlt das Gebäude im Höhenmodell** (weniger als die
    Hälfte seines Umrisses, ohne Saum, ist dort 1,5 m hoch – meist ein
    Neubau nach dem Flug; auch eine Lücke im Datenbestand), rechnet Grünriss
    mit einer angenommenen Höhe – Haus 7 m, alle anderen Typen 2,5 m, wo
    mehr steht, bleibt das – und sagt es (`"ohne-hoehe"`). (Bis 9.8 zählte
    die höchste Zelle: Dann galt ein Neubau schon wegen eines Strauchs oder
    Autos auf dem Bauplatz als vorhanden, ein Carport wegen der Dachkante
    des Hauses.) Annahme 7 m: Mittel aus Traufe 5–6,5 m und First 8,5–10,5 m
    eines Einfamilienhauses (wie die Siedlung der Recherche); das
    vereinfachte Kataster nennt keine Geschosse.
  - **Gewächshaus** (Typ `gewaechshaus` des Plans): Glas – **nicht
    massiv**, wirft keinen Schatten (Höhe dort 0), seine Zellen sind Ziele
    mit Zielpunkt 0,1 m über dem Boden. Carport und Überdachung bleiben
    massiv und ohne Stufe.
  - **Hecke: immer massiv, gleich wie hoch.** Zellen einer Hecke des Plans
    (Linie `hecke`, halbe Breite beiderseits der Linie – `breite` des
    Objekts, sonst 1 m) und Kronen-Bereiche, die nirgends breiter als
    3,5 m sind (größter Abstand zum Rand des zusammenhängenden Bereichs
    höchstens 1,75 m – dieselbe Breite wie die Heckenregel in
    `erkennung.js`). Gemessen (Prüfung, nachgerechnet): Eine 4 m hohe,
    1,2 m breite Hecke als „Krone“ gäbe 1 m daneben im Gartenjahr 10,5
    statt 7,4 h, im April 11,0 statt 7,0 h. Ein junger schmaler Baum wird
    so auch massiv (etwas zu viel Schatten) – in Kauf genommen.
  - **Krone:** ab 3 m, kein Gebäude, keine Hecke – Licht geht zum Anteil τ
    durch, Unterkante 25 % des örtlichen Höchstwerts (T6). Stammraum laut
    UMEP (25 % der Höhe, im Code geprüft – Recherche „Sonne“).
  - **Dicht:** 1–3 m, kein Gebäude (Strauch, Auto, Schuppen ohne Eintrag)
    – massiv.
  - **Boden:** unter 1 m.
  - **Zäune des Plans** zählen nicht: Ob ein Zaun blickdicht ist, weiß der
    Plan nicht (Maschendraht wirft kaum Schatten, Sichtschutz viel). Hat
    der Plan Zäune, steht ein Hinweis da (`"zaeune"`). Später mit Höhe und
    „blickdicht“ am Objekt – nach Probe P18 (wie hoch erscheinen Mauern
    und Wände im nDOM?).
  - **Kataster aus** (Dienst nicht erreichbar): alle Zellen ab 1 m massiv
    (unter Bäumen eher zu schattig – Hinweis `"ohne-gebaeude"`).
  - **Kataster mit 500 Einträgen oder mehr:** Die Antwort kann bei
    `COUNT=500` abgeschnitten sein – in der Reihenfolge des Dienstes, nicht
    nach Abstand (Annahme: WFS 2.0 ohne `SORTBY`), also womöglich auch im
    Grundstück selbst. `holeGebaeude` liefert je Teilfläche einen Eintrag
    (mehr Einträge als Treffer); „≥ 500 Einträge“ erkennt eine
    abgeschnittene Antwort darum sicher (höchstens ein Fehlalarm, nie ein
    übersehener Fall) – `bestand.js` muss dafür nichts melden. Dann fragt
    die Planansicht zusätzlich mit 15 m Rand (wie Schritt 2) und nimmt
    diese Gebäude als vollständig für das Grundstück samt 15 m; weiter
    draußen gilt alles ab 1 m als massiv (`"gebaeude-unvollstaendig"`).
    Hat auch die zweite Antwort ≥ 500 Einträge: wie „Kataster aus“. Probe
    P4 klärt, ob der Dienst blättern kann (`STARTINDEX`) – dann ginge es
    später auch ohne die zweite Anfrage.
- **H – Zielpunkt:** unter einer Krone 0,1 m über dem Boden; sonst 0,1 m
  über der Oberfläche (Gewächshaus: über dem Boden). Ziele sind die
  Zellen, deren Mitte in einem der Flurstücke liegt – nicht in einem
  Gebäude (Kataster ohne Saum, Plan) und nicht im Saum mit 3 m und mehr
  (das ist Dach: sonst entstünde ein heller Rand um die Häuser, auch im
  Norden – in Coesfeld 108 von 2.870 Zielen, Ø 7,8 h). So steht ein hohes
  Staudenbeet oder eine Hecke nicht im eigenen Schatten (im ersten Versuch
  an echten Höhen standen 1–3 m hohe Zellen so „immer im Schatten“ –
  Abschnitt 8.4); K1 sorgt dafür, dass Kronenschatten auch diese erhöhten
  Ziele richtig trifft.
- **I – Laub nach Datum** (bisher Frage F4): belaubt vom 01.05. bis 31.10.
  (DWD-Mittel 1991–2020 für Deutschland: Vollfrühling 26.04., Blattfall
  der Stieleiche 05.11. – Annahme für NRW). Hecken sind immer massiv (G);
  einzelne Nadelbäume werden nicht unterschieden (Hinweis). **Flugdatum
  prüfen:** Die Rechnung setzt belaubte Kronen im nDOM voraus. Liegt das
  „Aufnahmedatum bDOM“ (liest `leseStand` schon) außerhalb derselben Zeit
  (vor dem 1. Mai oder nach dem 31. Oktober), sind die Kronen vermutlich
  ohne Laub erfasst (niedriger, lückiger) – unter Bäumen käme zu viel Sonne
  heraus: Hinweis `"ohne-laub"` (bis 9.8 `"fruehjahrsflug"`, auch im
  Oktober und November), gerechnet wird trotzdem. Bisher gesehen nur Juni
  2024 (drei Kacheln im Münsterland); das Land fliegt im 2-Jahres-Turnus
  abwechselnd im Frühjahr und im Sommer, das bDOM50 wird im 2-Jahres-Turnus
  fortgeführt. Ob auch aus Frühjahrsflügen, ist nirgends beschrieben –
  Probe P3; bei Geobasis NRW nachfragen (Aufgabe für S11).
- **J – Klarer Himmel, nur direkte Sonne.** Licht durch eine Krone zählt
  mit τ × Dauer (einmal je Strahl, wie UMEP). Keine Streustrahlung, kein
  Wetter. Überall steht „an einem klaren Tag“.
- **K – Stufen** auf dem Mittel der Monate des Zeitraums (je Monat gleiches
  Gewicht, je Monat Mittel seiner Stichtage).
- **L – Glätten:** Inseln unter 1 m² (4 Zellen) einer Stufe gehen an die
  umgebende Stufe (Mehrheit der Nachbarn), bevor Umrisse entstehen – sonst
  bliebe der Plan unruhig oder hätte Löcher. Die Karte „Stelle“ rechnet
  aus dem ungeglätteten Raster (Mittel der 3 × 3 Zellen um den Tipp); an
  einer geglätteten Insel kann ihre Stufe von der Farbe abweichen – bei
  unter 1 m² nur bei sehr starkem Hineinzoomen sichtbar.
- **M – Zeit:** intern Weltzeit (UTC, `Date.UTC`); Uhrzeiten für die
  Anzeige und die Abschnitte der Tageszeit (W) über
  `Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin" })` (kennt MEZ
  und MESZ); für F5 wird die Ortszeit über den Versatz der Zeitzone an
  jenem Tag in UTC umgerechnet.
- **N – Web Worker:** Die Fahrten laufen in einem Modul-Worker (Safari ab
  15; Vite baut ihn mit `new Worker(new URL("./sonnenrechner.js",
  import.meta.url), { type: "module" })`). **Hinein gehen Kopien**
  (`slice()`) von `h`, `unten`, `krone`, `zielZ` und `ziele`, als
  übertragbare Puffer; das Raster selbst bleibt im Hauptprogramm, wo es
  `auswerten`, `stelle`, `objektSonne`, die Uhrzeiten und der Rückfall
  weiter brauchen (übertragene Puffer wären dort danach leer). Das
  Ergebnis kommt als übertragene Puffer zurück. Klappt der Worker nicht,
  rechnet dieselbe Funktion auf der Seite in Häppchen von höchstens etwa
  50 ms (Zahl der Stände je Häppchen aus der Zellzahl; beim größten
  Rahmen 2–3 Stände, sonst blockierte ein Stichtag 0,6–0,8 s am Stück),
  `setTimeout` dazwischen. Die Uhrzeiten (F5) rechnet `lichtZurZeit`
  immer auf der Seite (ein Sonnenstand: üblicher Garten unter 1 ms,
  größter Rahmen etwa 20 ms). Abbruch: `terminate()` bzw. Ende der
  Häppchen.
- **O – Gespeichert wird nichts** (T1). Der Zwischenspeicher lebt in der
  Seite, bis sie neu lädt; „‹ Zurück“ bricht Laufendes ab.
- **P – Datenfarben „Palette A“:** sonnig `#f4c542`, halbschattig
  `#8fa7bf`, schattig `#2f4b7c`; in „Sauber“ als deckende Mischung mit dem
  Papier (55 %), in „Skizze“ ebenso, zusätzlich Schraffur mit eigenem
  Winkel (45°, 135°, Kreuz 0°/90°). Objekte im Thema Sonne nur als Umriss
  (die Stufenfarben ähneln dem Blau von Pool und „Bebaut“). Nur gemeinsam
  und geprüft ändern (Abschnitt 8.6). Der Sonnenbogen am Nordpfeil ist
  neutral grau – Datenfarben nur für die Stufen.
- **Q – Alle Texte** von Sonne und Boden in einer Datei,
  `src/standorttexte.js`, samt `LAENGSTE_TEXTE` für die Platzmessung (wie
  `vorschlaege.js`).
- **R – Boden nur als Text**, nie als Fläche. Klartext bzw. KA5-Kürzel der
  Auskunft lesen; Unbekanntes wörtlich zeigen („So steht es in der Karte:
  …“); Adresse (`BK50_WMS_URL`) oben in `main.js`, Ebenennamen und Format
  in `STANDARD` von `boden.js` (der Dienst wurde laut Meldung des Landes
  schon einmal neu aufgesetzt). Keine Aussage über Grenzen im Garten (T3).
- **S – Quellenangaben:** Boden **Pflicht** (dl-de/by-2-0, Abschnitt 3.6);
  Höhen und Kataster (dl-de/zero) freiwillig in der Legende genannt.
- **U – Antippen im Thema Sonne:** Ein Tipp auf ein Etikett öffnet den
  Steckbrief des Objekts (mit den Sonnen-Zeilen); jeder andere Tipp im
  Grundstück öffnet die Karte „Stelle“ – sonst bekäme man auf einem großen
  Rasen nie die Sonne der Stelle unter dem Finger. Liegt die Stelle in
  einem Objekt, ist die letzte Zeile der Karte ein Knopf (44 px hoch)
  „Liegt in: Kräuterbeet ›“, der den Steckbrief öffnet: Am iPhone haben
  viele Objekte kein Etikett (nur wo Platz ist), und ein Etikett trifft
  man nur auf der Schrift oder bis 6 px daneben (`ETIKETT_TREFFER_PX`).
  Ein Tipp außerhalb schließt die Karte. Im Thema Boden gilt das Antippen
  wie im Bestand.
- **V – Nachladen:** Die Bausteine von Schritt 5 (`sonne.js`,
  `schatten.js`, `sonnenkarte.js`, `standorttexte.js`, `boden.js`, der
  Worker) kommen erst beim ersten Tipp auf „Sonne“ bzw. „Boden“
  (`import()`), so wie die Planansicht selbst erst beim ersten „Plan
  ansehen“ – „Plan ansehen“ und der Start der App werden nicht langsamer.
- **W – Tageszeit nach der Uhr:** drei Abschnitte in Ortszeit (MEZ/MESZ,
  die Uhr an der Wand): **morgens bis 11 Uhr, mittags 11–15 Uhr,
  nachmittags ab 15 Uhr**. Nicht „vor/nach dem wahren Mittag“: Der liegt
  von April bis Oktober um 13:07–13:41 Uhr (Höxter bis Aachen) –
  „vormittags“ schlösse die kräftigste Mittagssonne ein. Beispiel
  (nachgerechnet): 4 m östlich eines 8 m hohen Hauses Sonne am 21.06. von
  05:59 bis 15:18 Uhr, 81 % vor dem wahren Mittag, davon 4,0 h zwischen 11
  und 15 Uhr – die alte Regel hätte „vor allem vormittags“ gesagt.
  Ratgeber machen Halbschatten gerade an der fehlenden Mittagssonne fest
  (11–15 Uhr). Ein Abschnitt „hat Sonne“ ab 1 h; „Mittagssonne“ ab 2 h,
  „mittags Schatten“ unter 1 h. Der Satz nennt nur die Abschnitte mit
  Sonne („Sonne morgens und mittags“, „Sonne morgens und nachmittags,
  nicht mittags“) – kurz genug für eine Zeile am iPhone SE (gemessen: der
  längere Satz „Sonne morgens und mittags, ab etwa 15 Uhr Schatten“ braucht
  317 px bei 13 px Schrift, die Karte bietet 280 px); was „morgens“,
  „mittags“ und „nachmittags“ heißt, steht in der Legende. Dazu **„Im
  Sommer Sonne bis etwa … Uhr“**:
  je Ziel die letzte Minute mit direkter Sonne (Licht 1, nicht durch eine
  Krone) an den Stichtagen im Juni und Juli, gemittelt, auf halbe Stunden
  gerundet – für die Frage nach der Abendsonne am Sitzplatz.
- **X – Stunden als Text:** ganze Stunden („rund 4 Stunden“); liegt der
  Wert knapp unter einer Stufengrenze (5,5 bis unter 6 h, 2,5 bis unter
  3 h), heißt es „knapp 6 Stunden“ bzw. „knapp 3 Stunden“ – sonst stünde
  „rund 6 Stunden“ neben „halbschattig“ (in Coesfeld F13 an 7,3 % der
  Stellen, Prüfung, nachgerechnet). Dieselbe Regel für Spannen („3 bis
  knapp 6 Stunden“). Unter 1 h: „kaum direkte Sonne“.
- **Y – Platz am Handy:** Die Themenwahl ist **ein** Knopf unten links
  („Sonne ▾“, 44 px hoch) mit kleinem Menü – an Stelle von „Skizze |
  Sauber“, das in die Legende-Karte rückt (für alle Themen). Der Zeitraum
  ist ein Knopf rechts oben („Gartenjahr ▾“) mit Menü: die vier Zeiträume
  und darunter die Uhrzeiten aus F5. Die drei Stufen stehen als schmale
  Legende im Kopf („■ sonnig ■ halbschattig ■ schattig“, die Stunden in
  der Legende-Karte): gemessen 201 px bei 12 px Schrift – neben „‹ Zurück“
  bleiben am iPhone SE hochkant nur etwa 198 px, darum dort eine eigene
  Zeile von etwa 20 px über die ganze Breite unter dem Kopf; breiter an
  Stelle der Zeile „640 m² · 17 % noch offen“. Gemessen außerdem: Knopf
  „Gartenjahr ▾“ 108 × 44 px, „Sonne ▾“ 80 × 44 px. Die
  Karte „Stelle“ ist am iPhone SE hochkant höchstens etwa 200 px hoch
  (Titel, Stufe, andere Lesart nur wenn abweichend, Tageszeit, Abendsonne,
  Band, Knopf „Liegt in“, Fußzeile – üblich 165–185 px),
  der Plan rückt die angetippte Stelle darüber (wie heute beim
  Steckbrief); sichtbar bleiben mindestens 180 px Plan. Quer stehen
  Themen- und Zeitraum-Knopf in der linken Spalte (170 px breit)
  untereinander. Grund (Prüfung, gemessen mit Geist 14 px und 44-px-Knöpfen
  wie in `planansicht.css`): vier Zeitraum-Knöpfe als Umschalter 356 px
  (mit „Jahr“ 317 px), als Pillen 376 px; am iPhone SE stehen 300 px zur
  Verfügung; der Themen-Umschalter braucht 241 px und passt weder neben
  „Skizze | Sauber“ noch quer in die linke Spalte. Vor S8 eine Skizze je
  Lage (S7a).

---

## 2 Bausteine und Schnittstellen

### 2.0 Gemeinsames

- Alles in S1–S5 ist reines Rechnen ohne Karte und Oberfläche,
  Einheitstests in Node ohne Netz (`holen` nachgestellt). Code und
  Kommentare deutsch, ausführlich; Einfachheit vor Cleverness.
- **UTM** = EPSG:25832 in Metern, Punkte `[ost, nord]`.
- **Raster** wie das Höhengitter aus `hoehen.js`: Zelle (x, y) mit Index
  `y · spalten + x`, Zeile 0 im Norden; Mitte bei
  `ost = west + (x + 0,5) · 0,5`, `nord = nord − (y + 0,5) · 0,5`.
- **Azimut** in Grad ab Nord im Uhrzeigersinn; `azimut` gilt für
  geografisch Nord, `azimutGitter` im Messnetz (Festlegung E). Richtung
  zur Sonne im Raster: `dx = sin(azimutGitter)` (Osten +),
  `dy = −cos(azimutGitter)` (Zeilen wachsen nach Süden).
- **Fehler** mit Grund (wie `HoehenFehler`): `SonnenFehler` mit
  `"kein-grundstueck"`, `"zu-gross"`, `"keine-hoehen"` (für mindestens die
  Hälfte des Grundstücks fehlen die Höhen, 9.8), `"abgebrochen"`,
  `"rechnen"` (Worker gescheitert und Rückfall auch); `BodenFehler` mit
  `"nicht-erreichbar"`, `"antwort"` (unlesbar), `"abgebrochen"`.
- In S1–S6 werden bestehende Dateien **nicht** geändert – Ausnahme
  `package.json` (neue Tests in `npm test`, hinten anhängen).

### 2.1 `src/sonne.js` (S1) – Sonnenstand und Stichtage

| `STANDARD` | Wert | Grund |
|---|---|---|
| `schrittMin` | 15 | Festlegung C |
| `minHoehe` | 5 | Festlegung B |
| `refraktion` | `true` | NOAA-Näherung: hebt die Sonne am Horizont um 0,57°, bei 5° um 0,16° – Auf- und Untergang 3–4 min, Schattenlänge unter 1 % |
| `monate` | `[3, 4, 5, 6, 7, 8, 9, 10]` | Band März–Oktober; Winter ohne Belang für die Pflanzenwahl (Dezember: 1 m Höhe wirft 3,7 m Schatten) |
| `tageJeMonat` | `[8, 23]` | Festlegung D |
| `tageJeMonatGross` | `[15]` | T5 |
| `grossAbZiele` | 40.000 | T5 (1 ha; gemessen 8.8) |
| `zeitraeume` | `{ gartenjahr: [4,5,6,7,8,9], fruehling: [3,4], sommer: [6,7], herbst: [9,10] }` | F2 |
| `zeitraumBeimOeffnen` | `"gartenjahr"` | F2 |
| `andereLesart` | `{ gartenjahr: "sommer", sommer: "gartenjahr" }` | F2: beim Antippen nennen, wenn ihre Stufe abweicht |
| `tageszeitGrenzen` | `[11, 15]` (Uhr, Ortszeit) | Festlegung W |
| `abendMonate` | `[6, 7]` | Festlegung W („im Sommer Sonne bis etwa … Uhr“) |
| `laub` | `{ ab: [5, 1], bis: [10, 31], tauBelaubt: 0.03, tauKahl: 0.5 }` | Festlegung I; Konarska u. a. 2014: 1,3–5,3 % belaubt, 40–52 % kahl; UMEP 3 % |
| `uhrzeiten` | `[10, 13, 16, 19]` | F5 |
| `zeitzone` | `"Europe/Berlin"` | Festlegung M |
| `bezugsjahr` | `null` (= das laufende Jahr) | Tests geben ein Jahr vor |

Funktionen:

- `sonnenstand(zeitMs, breite, laenge)` → `{ azimut, hoehe, hoeheGeometrisch }`
  – NOAA/Meeus (gekürzt, etwa 40 Zeilen; die Recherche hat die Fassung in
  `werkstatt5/sonne/versuche/sonne-lib.mjs` geprüft: höchstens 0,010° Höhe
  und 0,013° Azimut neben astronomy-engine, 0,5 µs je Stand).
- `staendeDesTages({ jahr, monat, tag }, { breite, laenge, drehung = 0, schrittMin, minHoehe })`
  → `[{ zeit, azimut, azimutGitter, hoehe, dauerH, abschnitt, minuteOrt }]`
  – je Schritt die Mitte; nur Stände ab `minHoehe`; `azimutGitter =
  azimut + drehung`; `abschnitt` 0 = morgens, 1 = mittags, 2 = nachmittags
  (Festlegung W, Ortszeit); `minuteOrt` = Minute des Tages in Ortszeit.
- `stichtage({ jahr, monate, tageJeMonat })` → `[{ jahr, monat, tag, gewicht }]`
  (`gewicht` = Anteil am Monat, `1 / tageJeMonat.length`).
- `istBelaubt({ monat, tag }, laub)` → `true` in der Zeit mit Laub (auch für
  das Flugdatum, Festlegung I); `tauAm({ monat, tag }, laub)` → τ.
- `aufUndUntergang({ jahr, monat, tag }, { breite, laenge })` →
  `{ auf: { zeit, azimut }, unter: { zeit, azimut } }` (Sonnenmitte bei
  −0,833° geometrisch; bei 51,5° N, 7,5° O am 21.06.2027 etwa
  05:12:35 / 21:51:00 MESZ, am 21.12.2027 08:33:05 / 16:22:50 MEZ –
  nachgerechnet mit den NOAA-Formeln).
- `sonnenbogen({ breite, laenge, jahr })` → `{ juni: { auf, unter }, dezember: { auf, unter } }`
  (Azimut am 21.06. und 21.12.; bei 51,5° N etwa 49°/311° und 129°/231°).
- `uhrzeitMoeglich({ jahr, monat, tag }, stunde, ort)` → `true`, wenn die
  Sonne dann mindestens `minHoehe` hoch steht (für 19 Uhr in F5).
- `ortszeit(zeitMs)` → `"13:15"`; `zeitAusOrtszeit({ jahr, monat, tag }, stunde, minute = 0)`
  → UTC-Millisekunden (über den Versatz von `Europe/Berlin` an jenem Tag).

### 2.2 `src/schatten.js` (S2) – Licht je Sonnenstand (Worker-tauglich)

Nur Typed Arrays und Zahlen – kein DOM, kein proj4 (läuft so im Worker).

```
Raster = {
  spalten, zeilen, zelle: 0.5,
  h:        Float32Array,   // Oberkante über dem Boden in m (keine Daten → 0)
  unten:    Float32Array,   // Unterkante der Krone in m (0 bei massiven Zellen)
  krone:    Uint8Array,     // 1 = Krone (Licht zu τ), 0 = massiv bzw. Boden
  zielZ:    Float32Array,   // Höhe des Zielpunkts über dem Boden (Festlegung H)
  zielZmax: Number,         // größter Zielpunkt eines Ziels (≤ 3,1 m) – Vorausschau K1
  ziele:    Int32Array,     // Zellnummern der Ziele, aufsteigend
  box:      { x0, x1, y0, y1 }   // Rechteck der Ziele in Zellen
}
Tag = { monat, tag, gewicht, tau, staende: [{ azimutGitter, hoehe, dauerH, abschnitt, minuteOrt }] }
```

- `lichtFuerStand(raster, stand, tau, { licht, zaehler })` → `Float32Array`
  je Zelle (1 Sonne, τ durch eine Krone, 0 Schatten) – gültig für alle
  Zellen auf den gerechneten Linien, also für alle Ziele. Verfahren „B2
  nachgeschärft“ mit K1 und K2 (Festlegung F). Vorlage: `lichtB2n` in
  `werkstatt5/einarbeitung/verfahren.mjs` (in allen Zielen gleich wie die
  ausführliche Fassung `lichtVariante` dort). Prüfungen: Der Boden unter
  einer Krone liegt in ihrem eigenen Fenster (sonst Ausreißer bis 10 h am
  Kronenrand); ein erhöhtes Ziel im Kronenschatten gegen den Bezug mit
  `zielZ` (K1); die Schattenspitze eines Quaders nicht kürzer als
  h / tan(Höhe) − 1 Zelle (K2).
- `rechneTage(raster, tage, { melde })` →
  `{ monate, minuten, morgens, mittags, letzteSonne, unterKrone }` –
  `minuten`, `morgens`, `mittags`: `Uint16Array` je Monat und Ziel (Index
  `m · ziele.length + i`), die Minuten direkter Sonne je Tag (Mittel der
  Stichtage des Monats), gesamt bzw. in den Abschnitten der Tageszeit
  (nachmittags = gesamt − morgens − mittags); `letzteSonne`: `Uint16Array`
  je Ziel, Minute des Tages in Ortszeit, Mittel über die Stichtage in
  `abendMonate` (0 = keine direkte Sonne ab 15 Uhr); `unterKrone`:
  `Uint8Array` je Ziel (1 = Zielpunkt unter einer Krone). `melde(i, n)`
  nach jedem Stichtag (Fortschritt).
- `lichtZurZeit(raster, stand, tau)` → `Uint8Array` je Ziel (0–255) – für
  F5, auf der Seite gerechnet.
- Der Bezug „ein Strahl je Zelle“ (Verfahren A) steht nur in den Tests
  (`tests/sonne-bezug.mjs`), nicht in `src/`.

Speicher beim größten Rahmen (1 Mio. Zellen, 500.000 Ziele, 8 Monate):
Raster im Hauptprogramm knapp 20 MB, Kopie für den Worker etwa 15 MB,
Ergebnis etwa 25 MB (drei Werte je Monat und Ziel) – zusammen etwa
55–60 MB (Annahme, in S3 messen). Üblich unter 2 MB.

### 2.3 `src/sonnenrechner.js` (S3) – der Worker

- `bearbeite(nachricht, posten)` (für Tests in Node ausgeführt) und
  `self.onmessage = (e) => bearbeite(e.data, (n, transfer) => self.postMessage(n, transfer))`.
- Nachrichten:
  - hinein `{ art: "rechne", raster, tage }` – `raster` mit **Kopien**
    (`slice()`) von `h`, `unten`, `krone`, `zielZ`, `ziele`, deren Puffer
    übertragen werden; das Raster des Hauptprogramms bleibt unberührt
    (Festlegung N) →
    heraus `{ art: "fortschritt", fertig, von }` je Stichtag, dann
    `{ art: "ergebnis", monate, minuten, morgens, mittags, letzteSonne, unterKrone }`
    (Puffer übertragen);
  - bei einem Fehler `{ art: "fehler", text }`.
  Die Uhrzeiten (F5) laufen nicht im Worker (Festlegung N).
- `src/sonnenlauf.js` (S8, Browser): `starteRechnung(raster, tage, { onFortschritt, signal })`
  → `Promise<Ergebnis>`; legt die Kopien an und den Worker; fällt bei einem
  Fehler auf `rechneTage` in Häppchen (≤ 50 ms) mit dem unberührten Raster
  zurück; beendet den Worker bzw. die Häppchen bei `signal`.
- Prüfung (S3 in Node, S8 im Browser): Der Worker wirft nach der Übergabe
  einen Fehler → der Rückfall liefert dasselbe Ergebnis wie `rechneTage`,
  und alle Puffer des Rasters im Hauptprogramm haben danach noch ihre
  Länge (`byteLength` wie vorher).

### 2.4 `src/sonnenkarte.js` (S4, Umrisse in S7) – Garten → Raster → Stufen

| `STANDARD` | Wert | Grund |
|---|---|---|
| `randM` / `randMinM` | 60 / 15 | Festlegung B; T5 |
| `maxRahmenSeiteM` | 500 | `MAX_SEITE_ZELLEN · ZELLE_M` aus `hoehen.js` |
| `kroneAbM` / `dichtAbM` | 3 / 1 | Festlegung G (Bäume ab 3 m wie in `erkennung.js`) |
| `heckeMaxBreiteM` | 3,5 | Festlegung G (wie die Heckenregel in `erkennung.js`) |
| `planHeckeBreiteM` | 1 | Festlegung G (Hecke des Plans ohne `breite`) |
| `stammAnteil` | 0,25 | Festlegung G; gemessen 15 %/40 %: 3,9/8,6 % andere Stufe (8.4) |
| `hoechstwertFensterZellen` | 5 | T6 |
| `gebaeudeSaumM` | 1 | Festlegung G |
| `saumOhneStufeAbM` | 3 | Festlegung H |
| `fehltImHoehenmodellUnterM` / `fehltImHoehenmodellAnteil` | 1,5 / 0,5 | Festlegung G |
| `angenommeneHoeheM` | `{ haus: 7, sonst: 2.5 }` | Festlegung G (Annahme) |
| `zielUeberM` | 0,1 | Festlegung H |
| `stufen` | `[{ name: "sonnig", abH: 6 }, { name: "halbschattig", abH: 3 }, { name: "schattig", abH: 0 }]` | F3 |
| `glaettenMinZellen` | 4 | Festlegung L |
| `tippFensterZellen` | 3 | Festlegung L |
| `spanneQuantile` / `spanneAbH` | [0,1, 0,9] / 2 | eine „Spanne“ nur, wenn das 10- und 90-%-Quantil mindestens 2 h auseinander liegen |
| `stufeMehrheit` | 0,7 | eine Stufe für ein Objekt, wenn sie 70 % seiner Zellen hat – sonst „2 bis 7 Stunden – je nach Stelle“ |
| `abschnittAbH` / `mittagssonneAbH` / `mittagsSchattenUnterH` | 1 / 2 / 1 | Festlegung W |
| `rasenKnappH` | 4 | Recherche „Nutzen“: unter rund 4 h wird Rasen lückig (UMD, Clemson) |
| `fruchtgemueseAbH` | 6 | Recherche „Nutzen“: Fruchtgemüse 6–8 h und mehr (Iowa State, Almanac) |
| `katasterGrenze` | 500 | Festlegung G (`COUNT=500` in `bestand.js`) |

Funktionen:

- `randFuer(parcels, s = STANDARD)` → `{ rand, gekuerzt }` – vor jeder
  Anfrage: so, dass der Rahmen höchstens 500 m je Seite misst; unter 15 m
  `SonnenFehler("zu-gross")`.
- `ortVon(parcels)` → `{ mitteUtm, breite, laenge, nordAbweichung }`
  (proj4 wie `messen.js`; Festlegung E).
- `brauchtNaheGebaeude(gebaeude, s)` → `true` bei ≥ `katasterGrenze`
  Einträgen (Festlegung G; dann `holeGebaeude(…, { rand: 15 })`).
- `bereiteRaster(gitter, parcels, gebaeude, { gebaeudeNah, planObjekte, stand }, s)` →
  `{ raster, hinweise }` – `gitter` aus `ladeHoehen`, `gebaeude` aus
  `holeGebaeude` mit 60 m (`null` = Kataster aus), `gebaeudeNah` aus der
  zweiten Anfrage mit 15 m (nur nach `brauchtNaheGebaeude`),
  `planObjekte` die Objekte des Gartens (Gebäude, Gewächshäuser, Hecken,
  Zäune), `stand` aus `leseStand` (Flugmonat). Zellarten (G), Unterkante
  (T6), Hecken, Zielpunkte (H), Ziele, Rechteck, `zielZmax`. `hinweise`
  aus `"grob"` (`gitter.genau`), `"hoehen-luecke"` (9.8), `"ohne-gebaeude"`,
  `"gebaeude-unvollstaendig"`, `"rand-gekuerzt"`, `"ohne-laub"`,
  `"ohne-hoehe"` (mit Typ bzw. Name und angenommener Höhe), `"zaeune"`.
- `neuePflanzen(raster, planObjekte)` → `["neue-pflanzen"]`, wenn ein Baum
  oder eine Hecke des Plans im Höhenmodell fehlt (9.8) – eine eigene
  Funktion, weil ein neuer Baum an der Rechnung nichts ändert.
- `tageFuer(ort, { jahr, ziele }, s)` → `Tag[]` für `rechneTage`
  (Stichtage nach T5, τ nach I, Stände mit `azimutGitter`, `abschnitt`,
  `minuteOrt`).
- `auswerten(ergebnis, raster, zeitraum, s)` → `{ stunden: Float32Array je
  Ziel, klassen: Uint8Array je Zelle (255 = keine), flaechen: { sonnig,
  halbschattig, schattig } in m² }` – dann `glaetten`.
- `klassenFormen(klassen, raster)` → `[{ stufe, ringe }]` in UTM,
  **gestapelt** (T4): R1 alle Ziele, R2 halbschattig ∪ schattig,
  R3 schattig – je einmal mit `flaechenFormen` und `vereinfache`
  (Toleranz 0,6 Zellen) aus `umriss.js` (**S7**, erst wenn Schritt 4 im
  Live-Zweig ist; gemessen in der Recherche „Einbau“: ein Grundstück von
  844 m² 17 ms, 25 Formen, 608 Ecken, 11,9 KB).
- `stelle(ergebnis, raster, punktUtm, zeitraum)` → `null` (außerhalb, im
  Gebäude) oder `{ stunden, stufe, andere: { zeitraum, stufe } | null,
  tageszeit: { morgens, mittags, nachmittags, art }, letzteSonne, band:
  [{ monat, stunden, stufe }], unterKrone }` – `art` einer der Sätze aus
  2.5 (W).
- `objektSonne(ergebnis, raster, objekt, zeitraum)` → `null` (Linie,
  Gebäude, keine Ziele) oder `{ mittel, unten, oben, stufe | null, andere,
  anteile, band, tageszeit, letzteSonne, anteilUnterKrone,
  anteilUnterH(rasenKnappH) }`.
- `uhrzeitStufen(licht, raster)` → Masken „Sonne“/„Schatten“ für F5.

### 2.5 `src/standorttexte.js` (S5) – alle Texte

Gruppen (Vorschläge wörtlich; die Prüfung vergleicht Zeichen für
Zeichen – was sich beim Bau geändert hat, steht in 9.5, 9.6 und 9.8):

- `THEMEN`: „Bestand“, „Sonne“, „Boden“ (Menü des Themen-Knopfs, Y); Kopf
  „Sonnenplan“ bzw. „Boden“ mit dem Namen des Gartens.
- `ZEITRAEUME`: „Gartenjahr“ / „April bis September“, „Frühling“ / „März
  und April“, „Sommer“ / „Juni und Juli“, „Herbst“ / „September und
  Oktober“; Uhrzeiten „Schatten heute um 10 Uhr“ … „19 Uhr“, im Winter
  „Schatten Mitte März um 10 Uhr“.
- `LEGENDE`: „sonnig – ab 6 Std.“, „halbschattig – 3 bis 6 Std.“,
  „schattig – unter 3 Std.“; „Direkte Sonne an einem klaren Tag, Mittel
  April bis September.“; „Gezählt werden Stunden, nicht die Kraft der
  Sonne.“; „Morgens = bis 11 Uhr, mittags = 11 bis 15 Uhr, nachmittags =
  ab 15 Uhr.“; „Laubbäume ab Mai mit Laub, vorher
  kahl. Hecken immer dicht.“; „Gebäude: keine Angabe.“; „Höhen: Geobasis
  NRW, Stand Juni 2024 · Gebäude: Kataster“; Stil „Skizze | Sauber“ (Y).
- `LADEN`: „Höhen werden geladen …“, „Gebäude werden geladen …“, „Sonne
  wird berechnet … 40 %“.
- `HINWEISE`: grob – „Grobe Höhen: Der Dienst lieferte nur Höhenklassen –
  die Stunden sind ungenauer (im Mittel etwa 10 Minuten).“; ohne Gebäude –
  „Ohne die Gebäude des Katasters gerechnet: Unter Bäumen zeigt der Plan
  eher zu viel Schatten.“; unvollständig – „Sehr viele Gebäude in der
  Nähe: Weiter als 15 m vom Grundstück rechnet Grünriss alles Hohe als
  massiv.“; Rand gekürzt – „Großes Grundstück: Schatten von weiter als
  {m} m fehlen.“; Hang – „Gerechnet wie auf ebenem Grund – am Hang
  stimmen die Stunden weniger genau.“; Stand – „Höhen: Stand {Monat Jahr}
  – Bäume sind seitdem gewachsen, manche vielleicht gefällt.“;
  Frühjahrsflug – „Höhen aus einem Frühjahrsflug ({Monat Jahr}): Die
  Bäume sind ohne Laub erfasst – ihr Schatten ist eher zu schwach.“; ohne
  Höhe – „{Haus} fehlt im Höhenmodell (wohl neu gebaut) – sein Schatten
  ist mit angenommenen {7} m gerechnet.“; Zäune – „Zäune zählen noch
  nicht mit – Grünriss weiß nicht, ob sie blickdicht sind.“; Nadelbäume –
  „Einzelne Nadelbäume werfen auch im Frühling vollen Schatten – das
  erkennt Grünriss noch nicht.“
- `FEHLER`: keine Höhen – „Das Höhenmodell ist gerade nicht erreichbar –
  die Sonne lässt sich jetzt nicht berechnen. Bitte später noch
  einmal.“; ohne Netz – „Für die Sonne braucht Grünriss das Höhenmodell
  des Landes – gerade gibt es keine Verbindung.“; zu groß – „Für so ein
  großes Grundstück rechnet Grünriss keine Sonnenkarte (höchstens 469 m
  je Seite).“ (wie die Suche in Schritt 2: Rahmen 500 m, Rand mindestens
  15 m, Rundung auf ganze Meter); Rechnen – „Die Sonne ließ sich nicht
  berechnen – bitte die Seite neu laden.“
- `stundenText(h)` (X): „rund 4 Stunden“, „knapp 6 Stunden“, „knapp 3
  Stunden“, „rund 1 Stunde“, unter 1 h „kaum direkte Sonne (unter 1
  Stunde)“; Spannen „3 bis knapp 6 Stunden“.
- `STELLE`: „Hier: rund 4 Stunden Sonne am Tag“; „halbschattig · April
  bis September“, bei abweichender anderer Lesart „· im Hochsommer
  sonnig“ bzw. „· übers Gartenjahr halbschattig“ (eigene Zeile „Im
  Hochsommer (Juni, Juli): sonnig“, wenn sie nicht mehr in die Zeile
  passt); Tageszeit (W): „Sonne morgens, mittags und nachmittags“, „Sonne
  morgens und mittags“, „Sonne mittags und nachmittags“, „Sonne morgens
  und nachmittags, nicht mittags“, „Sonne nur morgens“, „Sonne nur
  mittags“, „Sonne nur nachmittags“; „Im Sommer Sonne bis etwa 20 Uhr“
  (nur, wenn nach 15 Uhr Sonne ist); „Unter einer Baumkrone“;
  Knopf „Liegt in: Kräuterbeet ›“; „Klarer Tag gerechnet · Höhen: Stand
  Juni 2024“.
- **Monatssatz** (`bandSatz(band)`): gleiche Stufen in Folge zusammen,
  drei und mehr Monate „Mai bis September“, zwei „März und April“, einer
  „im Oktober“; Beispiel „März und April sonnig, Mai bis September
  halbschattig, im Oktober schattig“; alle gleich: „März bis Oktober
  sonnig“.
- `STECKBRIEF`: Zeilen „Sonne“ („sonnig – rund 8 Stunden am Tag (April
  bis September)“, „je nach Stelle 7 bis 9 Stunden“; gemischt „2 bis 7
  Stunden – je nach Stelle“, „meist halbschattig“; andere Lesart „im
  Hochsommer sonnig“), „Übers Jahr“ (Band + Satz), „Tageszeit“ (Satz aus
  W, dazu „im Sommer bis etwa 20 Uhr“); Hinweise Rasen („Für Rasen knapp:
  Unter rund 4 Stunden wird er lückig und moosig – hier auf etwa einem
  Drittel der Fläche.“), Beet („Genug Sonne für Fruchtgemüse wie Tomaten
  – es braucht meist 6 Stunden und mehr.“), Krone („Unter der Krone der
  Walnuss – der Boden bleibt dort trockener.“).
- `BODEN`: Kopf „Boden der Gegend“ / „laut Bodenkarte“; Bodenart je Gruppe
  (Sand, lehmiger Sand, Schluff, Lehm, Ton, Moor – Sätze aus der
  Recherche „Boden“ 5.2); Wasser in Litern („Bis in 90 cm Tiefe kann der
  Boden etwa 110 Liter Wasser je Quadratmeter für die Pflanzen halten.
  Rasen wurzelt meist nur 10 bis 20 cm tief, Gemüse 30 bis 60 cm – sie
  erreichen nur einen Teil davon.“ – Wurzeltiefen sind Faustwerte,
  Annahme, vor S9 an einer Quelle prüfen; dazu die drei Stufen
  wenig/mittel/viel aus der nFK-Klasse); Grundwasser (Stufen 1–5, 0);
  Staunässe (1–2, 3, 4–5); ökologische Feuchte; Versickerung (geeignet,
  bedingt, ungeeignet + Grund); Grabbarkeit, Verdichtung, schutzwürdig
  (sobald die Klassennamen gelesen sind); Grenzen-Satz; Nachbarn („In der
  Nähe (etwa 75 m) liegt auch: Lehm – …“); Weißfläche; Fehler; Alter
  („Die Kartierung ist oft Jahrzehnte alt.“); „pH-Wert und Nährstoffe
  stehen in keiner Karte – das sagt nur eine Bodenprobe (Labor der
  Landwirtschaftskammer NRW, rund 35 €).“; Altlasten-Satz; Quellenvermerk
  kurz und lang (3.6).
- `FINGERPROBE`: drei Schritte (walnussgroße, feuchte Probe – reiben –
  rollen) und die vier Ergebnisse (knirscht → Sand, mehlig → Schluff,
  bleistiftdicke Wurst → Lehm, glänzt und klebt → Ton); Quelle LfL
  Bayern (VDLUFA).
- `LAENGSTE_TEXTE` je Karte (Stelle, Steckbrief-Zeilen, Boden, Menüs) für
  die Messung am iPhone SE.

### 2.6 `src/boden.js` (S5, Lesen der Antwort in S9)

| `STANDARD` | Wert | Grund |
|---|---|---|
| `version` / `crs` | `"1.3.0"` / `"EPSG:25832"` | laut Metadaten; GDI-DE-Profil verlangt EPSG:25832 |
| `ebenen` | nach Probe P6/P7 (Platzhalter) | welche QUERY_LAYERS die ganze Auskunft liefern |
| `infoFormat` | nach Probe P7 (Kandidaten `text/xml`, `application/vnd.ogc.gml`, `text/html`, `text/plain`) | |
| `wartezeitMs` | 10.000 | Auskunft klein (geschätzt 2–30 KB); wie der Stand der Höhen eher kurz |
| `nachbarAbstandM` | 75 | T3 |

- `bodenAdresse(punkt, { dienst, ebenen, format, anzahl = 5 })` – wie
  `infoAdresse` in `luftbild.js` (BBOX ± 50 m, 101 × 101, I = J = 50),
  aber mit wählbarem Format und mehreren Ebenen.
- `bodenPunkte(parcels, s)` → Mitte des Grundstücks (Schwerpunkt, liegt
  er außerhalb: der Punkt im Grundstück, der ihm am nächsten ist) und vier
  Nachbarpunkte in `nachbarAbstandM`.
- `holeBoden(parcels, { dienst, holen, signal, wartezeit })` →
  `{ mitte, nachbarn, andere, abgerufen }` oder `BodenFehler` – `andere`:
  die Einheiten der Nachbarpunkte, die anders sind als die der Mitte. Eine
  Fehlermeldung des Dienstes mit Status 200 (ServiceException) gilt als
  „nicht erreichbar“ (wie beim Kataster).
- `leseAuskunft(text, typ)` → `{ einheit, symbol, weissflaeche, bodenart:
  { kuerzel, text }, bodentyp, nfk: { mm, klasse }, wurzelraumDm,
  grundwasser: { stufe, art }, staunaesse: { stufe, art }, feuchte,
  versickerung: { klasse, grund }, grabbarkeit, verdichtung, schutzwuerdig,
  roh: [[feld, wert]] }` – **erst nach Probe P7**, mit den echten Antworten
  (öffentliche Punkte) als Prüfdaten unter `tests/daten/boden/`.
- `einordnen(auskunft)` → Schlüssel für die Texte: `bodenartGruppe`
  (KA5-Kürzel → sand/lehmsand/schluff/lehm/ton/moor nach der Tabelle der
  Recherche – **Annahme**, am Bodenartendiagramm prüfen), `wasserStufe`
  (nFK sehr gering/gering → wenig, mittel → mittel, hoch und mehr → viel;
  Klassengrenzen 25/75/125/175/225 mm laut NFK.pdf), Grundwasser- und
  Staunässe-Schlüssel, Feuchte, Versickerung.
- `weissflaeche`: Einheit mit „X“ nach der Blattnummer oder Legende „XG4“
  (laut EIN.pdf/Einheit.htm) – genaue Form nach Probe P8.
- Seit 9.8: das Format in der Adresse verschlüsselt, Antworten in UTF-8 oder
  ISO-8859-1, „nass“ als eigene Feuchte, ein unbekannter Grund beim
  Versickern steht unter `unbekannt`.

### 2.7 Was der Einbau (S7–S10) an bestehenden Dateien ändert

| Datei | Änderung |
|---|---|
| `plandaten.js` | `planAusGarten(garten, { sonne })`: Stufen-Umrisse in Blattmeter (dieselbe Umrechnung wie die Objekte, Norden oben); `steckbriefVon(treffer, plan, { sonne })` hängt die Sonnen-Zeilen an – neue Zeilenart Band (`["Übers Jahr", { band }]`); `stelleVon(plan, punkt)`; `legendeVon` im Thema Sonne; `STANDARD.themen`, `STANDARD.sonne` (Deckkraft, Schraffurwinkel) |
| `planblatt.js` | `zeichnePlan(plan, { thema })`: Stufenflächen gestapelt und deckend (T4) unter den Objekten, Objekte nur als Umriss, Sonnenbogen (grau) am Nordpfeil; `SONNE_STUFEN` (Datenfarben, vorab mit dem Papier gemischt) und ihre Legenden-Symbole. Schraffur als einfaches Muster statt rough.js-Füllung, wenn das Zeichnen sonst langsamer würde (Zählung wie A17–A19, dazu P19 am iPhone) |
| `planansicht.js` / `.css` | Themen-Knopf mit Menü unten links, „Skizze \| Sauber“ in die Legende-Karte, Zeitraum-Knopf mit Menü (Zeiträume, Uhrzeiten F5), Stufen-Legende im Kopf (Y), Laden mit Fortschritt (`sonnenlauf.js`), Abbruch beim Schließen (`signal` + `terminate`), Karten „Stelle“ (mit Knopf „Liegt in“) und „Boden“, Band im Steckbrief; Esc und Zurück schließen der Reihe nach auch die neuen Karten und Menüs; Platz bei 320 px und quer messen |
| `main.js` | `BK50_WMS_URL = "https://www.wms.nrw.de/gd/bk050"`; `NDOM_WMS_URL` und `BK50_WMS_URL` als Option `dienste` an `oeffnePlan` – in `zeigePlanFuer`, das für die Liste wie für den Editor öffnet (`beimPlanAnsehen` → `zeigePlanFuer`) |
| `editor.js` | nichts (`oeffnePlan` wird nur in `main.js` aufgerufen) |
| `hoehen.js`, `bestand.js` | nichts (`ladeHoehen` und `holeGebaeude` nehmen schon `rand`; `leseStand` liefert den Flugmonat; die Regel „≥ 500 Einträge“ steckt im Aufrufer); `holeGebaeude` braucht `ringLngLat` – die Planansicht rechnet ihn aus `ring25832` |
| `gaerten.js` | nichts (T1, F4 a); bei F4 b Format 7 |
| `CLAUDE.md` | Stand, Projektstruktur, Tests |
| Tests | neu `tests/standort.test.cjs` (in `browser.cjs` eintragen); `planblatt.test.mjs` (Z12 um die drei Stufen, Stapel ohne Lücken, Rechenzeit des Themas Sonne), `plandaten.test.mjs` (Steckbrief-Zeilen, Stelle); die Planansicht-Tests von Schritt 3 an die neue Lage von „Skizze \| Sauber“ anpassen |

---

## 3 Daten und Dienste

### 3.1 Höhen (nDOM) mit 60 m Rand

- Dienst und Anfrage genau wie heute (`hoehen.js`: WMS `wms_nw_ndom`,
  Ebene `nw_ndom`, eigener Farbstil, 0,25 m je Bildpunkt, PNG, Stand über
  `nw_ndom_info`), nur `rand: 60` (bzw. gekürzt nach T5).
- Größe (geschätzt aus dem Coesfelder Bild: 166.464 Bildpunkte = 24.730
  Byte): üblicher Garten 18 × 35 m → 552 × 620 Bildpunkte ≈ 51 KB;
  100 × 100 m → 880 × 880 ≈ 115 KB; Rahmen 500 m → 2000 × 2000 ≈ 0,6 MB.
  In Gärten mit viel Grün vielleicht doppelt so viel (Annahme). Probe P1,
  P2.
- Zwei Anfragen mit verschiedenem Rahmen liefern in den gemeinsamen
  Zellen dieselben Höhen (Recherche „Einbau“: 14.880 von 14.880 Zellen
  gleich) – der Rahmen mit 60 m passt also zu dem mit 15 m aus Schritt 2.
- **Flugmonat:** Der Stand („Aufnahmedatum bDOM“) sagt auch, ob die
  Kronen belaubt erfasst sind (Festlegung I). Bisher nur Juni 2024
  gesehen (Coesfeld, Hiltrup, Roxel); das bDOM50 wird im 2-Jahres-Turnus
  fortgeführt, geflogen wird abwechselnd im Frühjahr und im Sommer – ob
  das nDOM auch aus Frühjahrsflügen kommt, klärt Probe P3. Das Alter der
  Höhen ist darum eher zwei bis vier Jahre (Annahme), nicht zwei bis drei.
- Rückfall auf grobe Klassen: gerechnet wird trotzdem, mit Hinweis
  (Recherche: im Mittel 9–11 min zu sonnig, bis 0,9 % andere Stufe).
- Lücken im Bestand (etwa an der Landesgrenze): Fehlt mindestens die Hälfte
  des Grundstücks, `"keine-hoehen"`; kleinere Lücken ab 3 × 3 Zellen
  bekommen keine Stufe und den Hinweis `"hoehen-luecke"` (9.8).

### 3.2 Gebäude (Kataster) mit 60 m Rand

- `holeGebaeude(parcels, { rand, signal })` – eine WFS-Anfrage
  `ave:GebaeudeBauwerk`, `COUNT=500`, 20 s Wartezeit (wie heute).
- Größe: gemessen 0,95–1,22 KB je Gebäude (drei echte Antworten aus
  Schritt 4, `tests/daten/luftbild/*-gebaeude.xml` auf
  `arbeit-schritt4-einbau`) – üblich geschätzt 0,05–0,15 MB, die
  Obergrenze von 500 Gebäuden etwa 0,6 MB. Die echten Antworten melden `numberMatched=
  "unknown"`.
- **500 Einträge oder mehr:** zweite Anfrage mit 15 m Rand (Festlegung G).
  Probe P4 klärt, wie oft die Grenze erreicht wird und ob der Dienst
  blättern (`STARTINDEX`) oder sortieren (`SORTBY`) kann.
- Unterirdische Gebäude zählen nicht; Bauteile schon (sie liegen im Umriss
  ihres Gebäudes).

### 3.3 Bodenkarte IS BK 50 (Geologischer Dienst NRW)

- **Adresse laut Metadaten:** `https://www.wms.nrw.de/gd/bk050` (WMS
  1.3.0, GetFeatureInfo; „bk050“, nicht „bk50“). Laut Spatineo 42 Ebenen,
  u. a. „Bodenart nach KA5 und Gruppe nach GD NRW“, „Staunässe“,
  „Grundwasser“, „Versickerungseignung“, „GBK – Bewertung“. Ein WFS zur
  BK50 ist nicht belegt, eine OGC API auch nicht (nur ein Download als
  Atom-Feed).
- **Anfrage:** GetFeatureInfo in EPSG:25832, BBOX ± 50 m um den Punkt,
  101 × 101 Bildpunkte, I = J = 50, `INFO_FORMAT` und `QUERY_LAYERS` nach
  Probe P6/P7, `FEATURE_COUNT` bis 5. Fünf Anfragen je Garten (Mitte und
  vier Nachbarpunkte in 75 m, T3), parallel, je geschätzt 2–30 KB.
- **Inhalt laut Doku:** je Fläche eine „Auskunftsseite mit einer
  Klartextausgabe“ mit über 15 Angaben (Bodeneinheit, Bodentyp,
  Bodenartengruppe des Oberbodens, Staunässe, Grundwasser,
  Durchwurzelungstiefe, nFK, Versickerungseignung, ökologische
  Feuchtestufe, Grabbarkeit, Verdichtungsempfindlichkeit, schutzwürdige
  Böden …). Die Klassentabellen stammen aus Auszügen der Websuche (die
  Seiten des GD waren aus der Arbeitsumgebung nicht erreichbar) und sind
  vor S9 am Original zu prüfen – besonders die Dauer der Nassphase je
  Staunässestufe, die Klassen von Grabbarkeit und Verdichtung und der
  Widerspruch 86 zu 173 cm/d bei der Versickerung.
- **Grenzen:** Mindestfläche 40 mm² auf der Karte ≈ 10 ha; Grenzen auf
  etwa 25–50 m genau (Faustregel, Annahme); große Siedlungsbereiche
  „können kaum kartiert“ werden (Weißflächen, Einheit mit „X“; Legende
  „XG4 überbaute Flächen“); „kann punktuelle und objektbezogene
  Untersuchungen nicht ersetzen“. Den Kartierstand je Fläche nennt die
  Karte nicht; die Kartierung ist oft Jahrzehnte alt – die App nennt die
  Quelle und „abgerufen am …“.
- **CORS** für den Pfad `/gd/` ist nirgends dokumentiert (der Pfad
  `/geobasis/` erlaubt Browserzugriff) – Probe P6. Ohne CORS geht der
  Boden im Browser nicht (GitHub Pages hat keinen eigenen Server, der
  vermitteln könnte); dann Rückfall F4 c (nur Anleitung).

### 3.4 Geländemodell (nur Probe, nicht in Schritt 5)

- Im Katalog des Landes stehen zum DGM1 die Dienste „WCS NW DGM“,
  „WCS NW Geländeneigung“, „WCS NW Höhenschichten“ und „WCS NW
  Geländestufen“; die Anleitung der Bezirksregierung Köln nennt das Muster
  `https://www.wcs.nrw.de/geobasis/<Dienst>` mit WCS 2.0.1. Der genaue Name
  (Annahme: `wcs_nw_dgm`), Formate und CORS: Probe P12.
- Nutzen später: ein Hinweis „Hang erkannt: etwa 8 % nach Süden“ (aus der
  Geländeneigung) und eine Korrektur der Sonnenstunden.

### 3.5 Klima und Winterhärte (nicht in Schritt 5)

DWD Climate Data Center (1-km-Raster 1991–2020, CC BY 4.0) und der
Datensatz der Winterhärtezonen (Hulsman u. a. 2024, 4TU, CC BY 4.0):
vorab zu einer kleinen NRW-Tabelle rechnen, mit den Pflanzen einbauen.
Dafür müssten `opendata.dwd.de` und `data.4tu.nl` im Netz der
Arbeitsumgebung freigegeben werden (offen).

### 3.6 Lizenzen und Quellenangaben

| Daten | Lizenz | Pflicht | In der App |
|---|---|---|---|
| nDOM, Kataster (Geobasis NRW) | dl-de/zero | keine | Legende Thema Sonne: „Höhen: Geobasis NRW, Stand … · Gebäude: Kataster“ |
| IS BK 50 (GD NRW) | dl-de/by-2-0 | Bereitsteller, Lizenzname mit Link, Verweis auf den Datensatz, Hinweis auf Veränderung | kurz in der Karte „Boden“: „Boden: © Geologischer Dienst NRW, Bodenkarte 1 : 50.000, dl-de/by-2-0, von Grünriss vereinfacht · abgerufen am 25.12.2026“; lang hinter „Quelle“: „IS BK 50 Bodenkarte von NRW 1 : 50.000 – WMS (https://www.wms.nrw.de/gd/bk050), Geologischer Dienst NRW, abgerufen am …. Lizenz: Datenlizenz Deutschland – Namensnennung – Version 2.0 (https://www.govdata.de/dl-de/by-2-0). Angaben von Grünriss vereinfacht und in Alltagssprache übertragen.“ |
| DWD, Winterhärtezonen (später) | CC BY 4.0 | „Quelle: Deutscher Wetterdienst“, „verändert“ | später |

Die Datenlizenzen stehen nicht in `public/lizenzen.txt` (dort stehen die
Programm-Pakete); der Wortlaut des Quellenvermerks, den der GD wünscht,
wird in Probe P6 aus der Selbstauskunft des Dienstes gelesen.

---

## 4 Künstliche Test-Raster und Sollwerte

### 4.1 Generator `tests/sonne-kuenstlich.mjs` (S2) und Bezug `tests/sonne-bezug.mjs`

- Nur Node, ES-Modul, ohne Zufall von außen (feste Saat). Eine Szene hat
  die **Wahrheit in 3D** – je Zelle Oberkante, wahre Unterkante der Krone,
  Art – und daraus die **Sicht des nDOM** (nur die Oberkante, mit den
  Stufen aus `hoehen.js`, fein oder grob) samt Umrissen „im Kataster“ und
  Objekten „im Plan“.
- Formen: Haus mit Satteldach, Quader, Mauer, Baum (Kuppel- oder
  Kegelkrone mit wahrer Unterkante), Hecke (auch über 3 m), Baumreihe,
  Beet (0,3–0,8 m), Gewächshaus; Optionen `hoehenStufen`
  (keine/fein/grob), `drehung` (Szene gedreht), `gelaende` (Hang – nur zum
  Festhalten des bekannten Fehlers), `ohneKataster` (Liste der Gebäude
  ohne Umriss), `ohneHoehe` (Gebäude im Kataster, aber nicht im nDOM –
  Neubau). Seit 9.8 dazu `proben` (die Höhe einer Zelle ist das Mittel aus
  mehreren Punkten, nicht der Wert genau in ihrer Mitte) und `weich`
  (weichgezeichnet) – so unscharf ist ein echtes Höhenmodell.
- `eingabe(name, abwandlung)` → `{ gitter (Form von hoehen.js), parcels,
  gebaeude (Form von holeGebaeude), planObjekte, stand, ort, wahr }` – so
  prüft der Test den ganzen Weg `bereiteRaster → rechneTage → auswerten`
  gegen den Bezug.
- Bezug: `strahl(raster, ziel, stand, { schritt: 0,1 })` (Verfahren A auf
  demselben Raster, Kronen- und Massiv-Prüfung mit `zielZ`) und
  `sonnenstundenBezug(raster, ziele, tage)`. Vorlage: `strahlA` in
  `werkstatt5/einarbeitung/verfahren.mjs`. Für die Wahrheit in 3D (Wirkung
  der Annahmen wie Stammraum) zusätzlich `strahl(wahr, …)`.

### 4.2 Fälle

| Fall | Grundstück | Inhalt | prüft vor allem |
|---|---|---|---|
| `frei` | 40 × 30 m | nichts | Stunden = Summe der Stände über 5° (exakt) |
| `quader` | 40 × 30 m | Quader 10 × 10 × 6 m in der Mitte | Schattenspitze h/tan(Höhe) ± 1 Zelle, nicht kürzer (K2), Richtung im Messnetz (mit Drehung) |
| `mauer` | 40 × 30 m | Ost–West-Mauer 2 m an der Südgrenze | Stunden je Abstand gegen den Bezug |
| `baum` | 40 × 30 m | Laubbaum 12 m, Krone r 4 m, wahre Unterkante 3 m | tiefe Sonne kommt unter der Krone durch (15°: Licht unter der Kronenmitte, 60°: keins); Boden unter der Krone im eigenen Fenster |
| `beet-im-kronenschatten` | 40 × 30 m | Laubbaum 12 m, nördlich davon ein Beet 0,6 m und eine Hecke 2 m | erhöhte Ziele gegen den Bezug mit `zielZ` (K1) |
| `obstbaum` | 20 × 20 m | 5 m, Unterkante 1,2 m | kleine Krone, Stammraum |
| `hohe-hecke` | 30 × 30 m | Thuja 4 m hoch, 1,2 m breit, einmal im Plan, einmal nur im nDOM | massiv (gleich wie eine 4-m-Mauer), kein Stammraum, kein Licht im April |
| `siedlung-sued`, `siedlung-nord` | 18 × 35 m, Rand 100 m | die Siedlung der Recherche (Häuser, Garagen, Bäume, Hecken, Straßenbäume) | B2 nachgeschärft gegen den Bezug, Stichtage, Rand |
| `rand` | 40 × 30 m | Baumreihe 20 m in 45 m Abstand östlich | mit 60 m Rand drin; mit 15 m fehlt sie (dokumentiert) |
| `gross` | 100 × 100 m + 60 m | Probegarten der Recherche | Rechenzeit (16 Stichtage, knapp unter 40.000 Zielen) |
| `sehr-gross` | 170 × 170 m + 60 m | Siedlung, rund 100.000 Ziele | Rechenzeit mit 8 Stichtagen (T5) |
| `riesig` | 380 × 380 m + 60 m | Siedlung bis an den Rand | Rechenzeit mit 8 Stichtagen, Speicher, T5 |
| `grob` | wie `siedlung-sued` | grobe Höhenklassen | Hinweis, Abweichung |
| `kataster-fehlt` | 40 × 30 m | Nachbarhaus 9 m ohne Umriss im Kataster | wird Krone (bekannte Grenze, `HINWEIS`); mit Kataster aus → massiv |
| `neubau` | 40 × 30 m | Haus im Kataster, im nDOM ohne Höhe | angenommene Höhe 7 m, Hinweis `"ohne-hoehe"` |
| `gewaechshaus` | 20 × 20 m | Gewächshaus 2,5 m im Plan | Ziele mit Stufe, kein Schatten daneben |
| `saum` | 40 × 30 m | Haus mit Dachüberstand 0,8 m | keine Ziele im Saum ab 3 m, kein heller Rand im Norden |
| `kataster-500` | 40 × 30 m | Nachbau mit 500 Einträgen | zweite Anfrage mit 15 m, Hinweis `"gebaeude-unvollstaendig"`; Gebäude im Grundstück massiv |
| `nordabweichung` | Pfahl 0,5 × 0,5 × 10 m bei Aachen (2,26°) und Höxter (−0,30°) | | Schatten am wahren Mittag zeigt im Raster auf Azimut = Abweichung (± 0,5°) |
| `kante` | Ziele am Rand des Rasters | | „nur Linien“ = „ganzes Raster“ |
| `hang` | Südhang 10 % | | bekannter Fehler, nur `HINWEIS` (keine Korrektur) |

Abwandlungen (gegen Überanpassung): Szene gedreht 0°, 17°, 45°; Breite
50,4° (Eifel), 51,5° und 52,5° N (Nordrand); Stufen fein und grob. Jeder
Sollwert gilt in jeder Abwandlung (gemessen ist bisher nur ohne Drehung
bei 51,5° N – in S2 nachmessen und die Sollwerte, wenn nötig, mit Grund
anpassen).

### 4.3 Sollwerte – Genauigkeit

| Baustein | Prüfung | Sollwert |
|---|---|---|
| `sonne.js` | SPA-Prüffall (NREL) | Zenit und Azimut je ± 0,01° (Recherche: 0,0007° bzw. 0,0023° daneben; Prüfung: −0,0030° ohne Druckkorrektur) |
| | Tabelle aus astronomy-engine (2027, alle 3 Tage, 10-min-Takt, über 2°; einmal erzeugt, als `tests/daten/sonne/vergleich.json`) | Höhe ≤ 0,02°, Azimut ≤ 0,03° |
| | Auf- und Untergang bei 51,5° N, 7,5° O, Sonnenmitte bei −0,833° – Tabelle mit derselben Festlegung aus astronomy-engine erzeugt (die Tabelle der Recherche nannte die Aufgänge 1–1,5 min zu spät; NOAA-Formeln: 21.06.2027 05:12:35 / 21:51:00 MESZ) | ± 1 min |
| | Ortszeit an den Umstellungen der Sommerzeit 2027 (28.03., 31.10.) | exakt |
| | Abschnitte der Tageszeit, 19 Uhr möglich (28.03.–18.09. bei 51,5° N) | exakt |
| `schatten.js` | `frei` | Stunden = Summe der Dauer über 5°, exakt |
| | `quader` | Schattenspitze ± 1 Zelle (nicht kürzer), Richtung ± 2° |
| | „nur Linien“ gegen „ganzes Raster“ | in allen Zielen exakt gleich |
| | B2 nachgeschärft gegen Bezug A (gleiche Stände, 6 Stichtage) in `siedlung-*`, Gartenjahr | Ø ≤ 7 min, Richtung ± 2 min, andere Stufe ≤ 3 % (gemessen 4,7–5,1 min, −0,5 bis +0,2, 1,6–2,1 %) |
| | dasselbe an den Coesfelder Höhen (Flurstück 13), Gartenjahr | Ø ≤ 12 min, Richtung ± 4 min, andere Stufe ≤ 4 %; erhöhte Ziele Ø ≤ 16 min (gemessen 9,3 min, −2,8, 3,1 %; erhöhte 13,7 min) |
| | `beet-im-kronenschatten` | erhöhte Ziele gegen den Bezug Ø ≤ 5 min (Siedlung gemessen 2,1–3,4 min; B2 wie zuerst geplant an echten Höhen 52 min) |
| | Takt und Stichtage: 16 Stichtage und 15 min gegen jeden 2. Tag und 5 min (B2 nachgeschärft auf beiden Seiten), `siedlung-sued` und Coesfeld | Gartenjahr Ø ≤ 5 min, andere Stufe ≤ 2 %; Herbst Ø ≤ 9 min, ≤ 5 %; einzelne Monate (Band) Ø ≤ 10 min (gemessen 2,8–3,1 min, 0,7–1,4 %; Herbst 4,9–6,7 min, 2,6–3,7 %; Monate 6,4–7,6 min) |
| | `baum` | Licht unter der Kronenmitte bei 15° Sonnenhöhe, keins bei 60° |
| | `grob` gegen fein | Ø ≤ 15 min (Recherche 9–11 min) |
| `sonnenkarte.js` | der ganze Weg gegen die Wahrheit, 12 Gärten (9.4, 9.8) | Höhe genau in der Zellmitte: Ø ≤ 7 min, ≤ 2,5 %; so unscharf wie im echten Höhenmodell: Ø ≤ 15 min und 4 % (Zellmittel) bzw. ≤ 23 min und 5 % (dazu 0,25 m weich) |
| | Nordabweichung gegen proj4 | ± 0,05° |
| | Zellarten | Haus mit Umriss massiv, ohne Umriss Krone, Haus ohne Höhe mit 7 m, Hecke 1,8 m und 4 m massiv, Auto 1,5 m dicht, Gewächshaus kein Hindernis, Rasen Boden |
| | Ziele | keine Zelle in einem Gebäude des Katasters oder des Plans, keine im Saum ab 3 m; Gewächshaus-Zellen sind Ziele; alle Zellen mit Mitte im Grundstück sonst |
| | `stelle`, `objektSonne` | gegen Hand-Rechnung an `frei` und `quader`; Spanne nur ab 2 h; Stufe nur ab 70 %; Abschnitte und „Sonne bis“ an einem Pfahl östlich bzw. westlich des Ziels |
| | Glätten | keine Insel unter 4 Zellen, Flächensumme gleich |
| | Stapel (`klassenFormen`, S7) | jede Ziel-Zelle liegt in R1; Flächen aus Zellen gleich der Summe der Stufen |
| `standorttexte.js` | alle Texte | wörtlich; Einzahl/Mehrzahl; Monatssatz an 8 Mustern; `stundenText` an den Grenzen (5,49 → „rund 5“, 5,5 → „knapp 6“, 5,99 → „knapp 6“, 6,0 → „rund 6“, 2,5 → „knapp 3“, 0,9 → „kaum“); jeder Tageszeit-Satz |
| `boden.js` | Adresse, Punkte, Einordnen | Zeichen für Zeichen; Nachbarpunkte in 75 m; jede nFK-Klasse, jede GW- und SW-Stufe |

### 4.4 Sollwerte – Rechenzeit

Node 22, `nice -n 19`, Maschine wie in 8.1, gemessen unter Last 4–6 auf
4 Kernen (nebenher Browser-Tests anderer Abläufe; Median aus 5 bzw. bei
den großen Fällen Minimum aus 2–3); Sollwerte mit Abstand zum Gemessenen.

| Fall | Ziele | gemessen (8.8): B2 wie geplant → nachgeschärft | Sollwert Node | iPhone (geschätzt × 1,3, Spanne × 1,1–1,9 aus Schritt 4) |
|---|---|---|---|---|
| Garten 18 × 35 m + 60 m, 16 Stichtage | 2.088 | 0,18 → 0,32 s | ≤ 0,6 s | 0,4 s (0,35–0,6 s) |
| Coesfeld Flurstück 13 (echt), 16 Stichtage | 2.762 | 0,22 → 0,43 s | ≤ 0,8 s | 0,6 s (0,5–0,8 s) |
| 100 × 100 m + 60 m, 16 Stichtage | 39.346 | 0,83 → 0,91 s | ≤ 2 s | 1,2 s (1,0–1,7 s), mit Fortschritt |
| 170 × 170 m + 60 m, 8 Stichtage (T5) | 99.842 | 0,99 → 1,44 s | ≤ 3 s | 1,9 s (1,6–2,7 s), mit Fortschritt |
| 380 × 380 m + 60 m, 8 Stichtage (T5) | 508.004 | 5,04 → 6,75 s | ≤ 13 s | 8,8 s (7,4–12,8 s), mit Fortschritt |
| ein Sonnenstand (F5), üblicher Garten | | ≈ 0,4 ms (0,32 s / 811 Stände) | ≤ 20 ms | |
| ein Sonnenstand (F5), größter Rahmen | | ≈ 18 ms (14,8 s / 811 Stände) | ≤ 60 ms | |
| `auswerten` + `glaetten` + `klassenFormen`, üblicher Garten | | Umrisse 17 ms (Recherche „Einbau“) | ≤ 100 ms | |

Zum Vergleich mit 16 Stichtagen: 130 × 130 m (58.595 Ziele) 1,73 → 2,66 s,
170 × 170 m 2,03 → 2,78 s, 380 × 380 m 11,7 → 14,8 s – darum ab 40.000
Zielen 8 Stichtage.

Dazu im Browser (S10, iPhone-Format): Vom Tipp auf „Sonne“ bis zum Plan
höchstens 3 s mit den Nachbauten (ohne Netz-Wartezeit); die Oberfläche
hängt dabei nie länger als 100 ms (Worker). Die echten Zeiten am iPhone
misst Probe P5.

### 4.5 Echte Prüfdaten

- Jetzt: `tests/daten/hoehen/A_coesfeld_block.*` und
  `tests/daten/erkennung/coesfeld_kataster.json` (öffentlicher Wohnblock,
  schon im Projekt). Der Rand ist dort klein (Flurstück 13: im Osten
  7,8 m, im Norden 14,9 m) – gut für Rechenzeit, Zellarten und
  Vergleiche, nicht für absolute Stunden.
- Nach P1: der Coesfelder Block mit 60 m Rand (öffentlicher Ort) unter
  `tests/daten/sonne/`, mit Quelle und Prüfsumme wie in `tests/daten/hoehen/`.
- Nach P3: die Stand-Antworten der anderen Landesteile (Flugmonate) unter
  `tests/daten/sonne/`.
- Nach P7/P9: Antworten der Bodenkarte an öffentlichen Punkten unter
  `tests/daten/boden/`.

### 4.6 Nachbau der Dienste

- **`tests/hoehen-nachbau.cjs`** (S8): neue Betriebsart `weit` – zusätzlich
  ein Wohnblock 15 m hoch 30–45 m südlich des Test-Grundstücks und eine
  Baumreihe 18 m in 45 m Abstand östlich; `katasterGml({ weit: true })`
  liefert den Wohnblock. Neu `ERWARTET_SONNE` (Anteile der Stufen im
  Gartenjahr, Stunden an drei Prüfpunkten, mit und ohne `weit`), geprüft
  in `tests/hoehen-nachbau.test.mjs`. `ERWARTET` der Vorschläge bleibt in
  allen anderen Betriebsarten unverändert. Ein Rahmen mit 60 m Rand
  (160 × 150 m → 640 × 600 Bildpunkte) liegt unter der Grenze des
  Nachbaus (5.000). Neu auch ein Stand mit Frühjahrsflug (Hinweis) und
  `katasterGml({ viele: true })` mit 500 Einträgen (zweite Anfrage).
- **`tests/boden-nachbau.cjs`** (S9, nach P7): beantwortet GetFeatureInfo
  auf `bk050` im Format der Probe; Betriebsarten `fein` (lehmiger Sand,
  nFK mittel, GW-Stufe 4, keine Staunässe, frisch, Versickerung bedingt),
  `weissflaeche`, `nachbar` (ein Nachbarpunkt anders), `fehler`
  (ServiceException mit Status 200), `aus`, `langsam`; `ERWARTET` (Texte).
- **Kataster:** wie in Schritt 4 aus `katasterGml` des Höhen-Nachbaus.

---

## 5 Reihenfolge

### Jetzt: nur neue Dateien (ohne Anfragen an Dienste des Landes)

Zweig `arbeit-schritt5` (Basis Live-Stand), Sicherung nach jeder Stufe auf
`claude/wip-schritt5`.

- **S1** – `src/sonne.js`, `tests/sonne.test.mjs`,
  `tests/daten/sonne/vergleich.json` und die Tabelle der Auf- und
  Untergänge (einmal mit astronomy-engine in der Werkstatt erzeugt – das
  Paket kommt nicht ins Projekt; Herkunft in `tests/daten/sonne/QUELLE.md`).
- **S2** – `src/schatten.js` (B2 nachgeschärft), `tests/sonne-kuenstlich.mjs`,
  `tests/sonne-bezug.mjs`, `tests/schatten.test.mjs` (Fälle 4.2, Sollwerte
  4.3/4.4). Zuerst die Abwandlungen (Drehung, Breite, grob) nachmessen.
- **S3** – `src/sonnenrechner.js` mit `bearbeite` (in Node geprüft:
  Nachrichten, Fortschritt, Ergebnis gleich `rechneTage`, Kopien statt
  Übergabe, Rückfall nach einem Fehler gleich).
- **S4** – `src/sonnenkarte.js` ohne `klassenFormen`,
  `tests/sonnenkarte.test.mjs` (auch mit den Coesfelder Daten).
- **S5** – `src/standorttexte.js`, `src/boden.js` (Adresse, Punkte,
  Einordnen, Texte; `leseAuskunft` erst in S9),
  `tests/standorttexte.test.mjs`, `tests/boden.test.mjs`.
- **S6** – Hol-Seite für Schritt 5 (`public/standort-holen.html`,
  vorübergehend; gebündelt wie die Hol-Seite von Schritt 4 aus `sonne.js`,
  `schatten.js`, `sonnenkarte.js`, `hoehen.js`, `bestand.js`-Teil,
  `boden.js`): Proben P1–P13, P17 und P18 aus `proben.md` – mit
  Fortschritt, Zwischenständen und wachem Bildschirm; Umfang wie dort
  beschrieben (etwa 70 Anfragen, rund 3 MB). **Auf die Live-Adresse erst
  mit Zustimmung der Nutzerin** (F6); sie berührt keine Datei der App.

Danach: zwei Prüfungen parallel (Rechnen; Texte und Boden), Funde beheben.

### Später: Einbau – erst wenn Schritt 4 im Live-Zweig ist

(Schritt 4 ändert `editor.js`, `main.js`, `gaerten.js`, `plandaten.js` und
bringt `umriss.js`; Schritt 5 ändert `plandaten.js`, `planblatt.js`,
`planansicht.js`, `main.js` – gemeinsam also `main.js` und `plandaten.js`.)

- **S7a Skizzen je Lage** (vor S8, zur Abstimmung mit der Nutzerin):
  iPhone SE und iPhone 13, hochkant und quer, mit 44-px-Knöpfen –
  Themen-Knopf, Zeitraum-Knopf mit Menü, Kopf mit Stufen-Legende, Karte
  „Stelle“, Legende-Karte mit „Skizze | Sauber“ (Festlegung Y).
- **S7 Stufen auf dem Blatt:** `klassenFormen` (gestapelt) mit
  `umriss.js`; `planblatt.js` Thema Sonne (Flächen, Umrisse der Objekte,
  Sonnenbogen, Legenden-Symbole); `plandaten.js` (Steckbrief-Zeilen,
  Stelle, Legende); Prüfungen (Z12 um die Stufen erweitert, Stapel ohne
  Lücken, Etiketten über den Flächen, Rechenzeit, kein SVG-Filter und
  kein Mischmodus wie A17–A19).
- **S7b Testseite für P19:** `public/sonnenplan-test.html` (erfundene
  Gärten im Thema Sonne, keine Anfragen), vorübergehend auf die
  Live-Adresse nur mit Zustimmung der Nutzerin.
- **S8 Bedienung:** `planansicht.js` – Themen-Knopf, Zeitraum-Knopf,
  Laden (`randFuer`, dann `ladeHoehen` und `holeGebaeude` parallel, bei
  ≥ 500 Einträgen die zweite Anfrage), Worker (`sonnenlauf.js`),
  Fortschritt, Zwischenspeicher je Seitenladen (T1), Abbruch, Karten
  „Stelle“ und Steckbrief, F5; `main.js` gibt `dienste` mit (über
  `zeigePlanFuer`, für Liste und Editor); `hoehen-nachbau.cjs`
  Betriebsart `weit`.
- **S9 Boden** (nach P6–P10): `leseAuskunft` mit den echten Antworten,
  Karte „Boden“, Quellenvermerk, `boden-nachbau.cjs`.
- **S10 Browser-Tests und Doku:** `tests/standort.test.cjs` – Desktop,
  iPhone SE (320 × 568) und iPhone 13, hochkant und quer: Sonne aus der
  Liste und aus dem Editor, Themen- und Zeitraum-Menü (44 px, nichts ragt
  heraus), Tippen (Stelle, „Liegt in“ → Steckbrief, Etikett → Steckbrief mit
  Band), sichtbare Planfläche bei offener Karte „Stelle“ mindestens 180 px
  (iPhone SE hochkant), Legende mit „Skizze | Sauber“, Sonnenbogen, F5 (auch
  19 Uhr nur im Sommerhalbjahr), Fehler (Höhen aus, Kataster aus, 500
  Einträge, grob, ohne Laub geflogen, Lücke in den Höhen, Gebäude ohne Höhe,
  neuer Baum im Plan, zu groß, langsam → Fortschritt), Worker scheitert →
  Rückfall gleich, Schließen während des Rechnens (Abbruch, kein Fehler
  danach), Neuladen, ohne Netz; Boden (normal, Weißfläche, Nachbar anders,
  Fehler, Quellenvermerk); „Bestand“ unverändert (die Tests der Planansicht
  bleiben grün, bis auf die neue Lage von „Skizze | Sauber“). `CLAUDE.md`.

### Danach

- **S11 Proben auswerten** (Hol-Seite): Werte in `STANDARD` nachstellen
  (Grund im Kommentar „P…“), echte Antworten öffentlicher Orte als
  Prüfdaten; die Hol-Seite wieder entfernen. Bei Geobasis NRW nachfragen,
  ob das nDOM auch aus Frühjahrsflügen fortgeführt wird (wenn P3 es nicht
  klärt).
- **S12 Probegarten der Nutzerin** (freiwillig): Fotos um 10, 13, 16 und
  19 Uhr gegen F5, Fingerprobe gegen die Karte. Nur allgemeine Änderungen
  ins Projekt, beschrieben ohne ihre Adresse.
- **S13 Veröffentlichen:** `npm test` und alle Browser-Tests grün, S11
  und P19 erledigt, die Testseite wieder entfernt, dann in den Live-Zweig
  (Arbeitsweise in `CLAUDE.md`).

---

## 6 Risiken

| Risiko | Folge | Gegenmittel |
|---|---|---|
| Bodenkarte ohne CORS-Freigabe | kein Boden im Browser | Probe P6 zuerst; Rückfall F4 c (nur Anleitung); kein eigener Vermittler (GitHub Pages) |
| Antwortformat der Bodenkarte unbekannt oder geändert (Dienst neu aufgesetzt) | Texte fehlen oder falsch | `leseAuskunft` erst nach P7, mit echten Antworten als Prüfdaten; Unbekanntes wörtlich; Ebenen zentral; Fehlermeldung mit Status 200 = nicht erreichbar |
| Klassentabellen nur aus Auszügen | falsche Grenzen in Texten | vor S9 am Original prüfen (Abschnitt 3.3) |
| **Höhen aus einem Frühjahrsflug** (Bäume ohne Laub im nDOM) | Kronen niedrig und lückig → unter Bäumen viel zu viel Sonne; Laubregel (I) passt nicht | Flugmonat prüfen und Hinweis (I); Probe P3 in anderen Landesteilen; bei Geobasis NRW nachfragen (S11) |
| Kataster mit 60 m Rand trifft 500 | auch Gebäude im Grundstück können fehlen → Dach als Krone → zu sonnig | Festlegung G: ab 500 Einträgen zweite Anfrage mit 15 m; Probe P4 (auch Blättern) |
| Gebäude fehlen im Kataster (Neubau) | Haus als Krone → tiefe Sonne „unter dem Haus durch“ | Hinweis zum Stand; Fall `kataster-fehlt` als bekannte Grenze; später Form der Krone prüfen (Dach flach, eckig – wie `erkennung.js`) |
| Gebäude fehlen im nDOM (Neubau nach dem Flug) | ohne Gegenmittel kein Schatten | angenommene Höhe und Hinweis (G); Fall `neubau` |
| Neu gepflanzte Bäume und Hecken fehlen im nDOM | unter ihnen steht „sonnig – rund 14 Stunden“ | Hinweis `"neue-pflanzen"`, im Steckbrief ein Satz dazu (9.8); mit ihnen rechnen erst „Was wäre, wenn“ (7) |
| Das nDOM ist unschärfer als die künstlichen Szenen | im Mittel 15–25 statt 5 min daneben, gleich hinter schmalen Hecken 1–2,5 h zu sonnig | gemessen und genannt (9.8); wie unscharf es wirklich ist, zeigen P1 und P18 |
| Zäune und Mauern fehlen im nDOM oder sind zu niedrig; Zäune des Plans zählen nicht | schmale Gärten zu sonnig (Nordgarten-Beispiel der Recherche: zwei 1,8-m-Zäune halbieren die Sonne, 9,1 → 4,5 h) | Hinweis bei Zäunen im Plan; im Entwurf genannt; Probe P18; später Höhe und „blickdicht“ am Zaun |
| Hohe Hecken als Krone | Sonne unter und durch die Hecke | Festlegung G: Hecken immer massiv; Fall `hohe-hecke` |
| Stammraum nur angenommen | 4–9 % andere Stufe (8.4) | Hinweis; später je Baum einstellbar |
| Laub, immergrüne Bäume | Frühling bis 44 % andere Stufe (8.4) | Festlegung I, Hinweis; Hecken immer massiv; später NDVI aus Schritt 4 (Probe P13) |
| nDOM älter als der Garten (zwei bis vier Jahre) | gefällte Bäume werfen Schatten | Stand nennen; später mit den Objekten des Plans rechnen |
| Hang | ab 5° gerechnet Ø 6–12 min (5 %), 11–23 min (10 %), 16–39 min (15 %); ab 0° wären es 8–23, 15–45, 21–61 min (Prüfung, nachgerechnet; 20.03. und 21.06.) | Hinweis (T7); DGM nach P12 |
| „Vormittags“ als „ohne Mittagssonne“ missverstanden | falsche Pflanzen (Hortensie in voller Mittagssonne) | Festlegung W: Abschnitte nach der Uhr, „mittags Schatten“/„Mittagssonne“ ausdrücklich |
| Stunden widersprechen der Stufe („rund 6 Stunden · halbschattig“) | Vertrauen in die Karte sinkt | Festlegung X („knapp 6“), Prüfung in `standorttexte.test.mjs` |
| Rechenzeit am iPhone nur geschätzt (× 1,3) | Warten | Worker, Fortschritt, T5; Probe P5 misst |
| Speicher bei riesigen Grundstücken (≈ 55–60 MB) | ältere iPhones | T5; nur eine Rechnung gleichzeitig; nach dem Schließen frei; in S3 messen |
| Datenmenge mobil (0,1–0,3 MB, riesig bis ≈ 1,5 MB) | Volumen | nur auf Knopfdruck, je Seitenladen einmal |
| Platz am iPhone SE (Thema, Zeitraum, Uhrzeiten, Band, Karte „Stelle“) | Umbrüche, verdeckter Plan | Festlegung Y (Menüs statt Umschalter, Legende im Kopf, knappe Karte); Skizzen je Lage (S7a); Mindest-Planfläche in S10 |
| Schraffuren machen das Blatt am iPhone träge | Ruckeln (wie D7) | einfache Muster statt rough.js-Füllung, Zählung wie A17–A19; Testseite P19 am iPhone der Nutzerin |
| Helle Stufe auf Papier (bei 55 % Kontrast 1,28 : 1 in „Sauber“, 1,22 : 1 in „Skizze“) | Grenze zum Papier schwach | kräftige Grundstücksgrenze, Schraffur, Text in Legende und Karten; Farbabstand bleibt ΔE00 16–21 (8.6) |
| Stunden als Wetter missverstanden | falsche Erwartung | überall „an einem klaren Tag“ |
| Versickerung als Rechtsauskunft gelesen | Ärger | nur „Sickertest machen und bei der Stadt fragen“ |
| Einbau gleichzeitig mit Schritt 4 | Konflikte | nacheinander (Abschnitt 5) |

---

## 7 Was bewusst nicht in Schritt 5 kommt

- Die Sonne als Schicht im Editor (F1) und ein Schieber für jede Uhrzeit
  (F5 c).
- Winter-Monate (November bis Februar).
- „Absonnig“ (Himmelsanteil): mit 16 Richtungen 2,1 s für 38.886 Zellen,
  am iPhone etwa 2,7 s – zu langsam; ein schnelleres Verfahren fehlt.
- Korrektur am Hang (Geländemodell) – nur der Hinweis (T7).
- Mit den Objekten des Plans als Schattenwerfer rechnen („Was wäre, wenn
  hier ein Baum stünde?“) – außer Gebäuden, Gewächshäusern und Hecken
  (G); Zäune mit Höhe und „blickdicht“; gefällte Bäume aus den Antworten
  der Prüfung tilgen (ein „Gibt es nicht“ kann auch ein Haus gewesen sein,
  das als Baum erkannt wurde – das würde echten Schatten löschen).
- Immergrüne Bäume erkennen, Stammraum je Baum einstellen.
- Je Stelle die Ursache des Schattens nennen („im Schatten der Walnuss“).
- Die eigene Bodenprobe speichern (F4 a), Laborwerte, Sickertest-Rechner.
- BK 5 (nur Acker und Wald kartiert), kommunale Bodenfunktionskarten,
  Altlasten-Karten.
- Klima, Frosttage, Winterhärtezone (mit den Pflanzen).
- Pflanzenvorschläge und Bewässerung (spätere Schritte; Sonne und nFK sind
  die Grundlage).
- Einstrahlung in kWh, Streulicht, die Kraft der Sonne je Stunde.
- Ein gröberer Außenring als eigene Anfrage (spart nur Daten: Recherche
  0,2–1,0 min Fehler; nicht nötig bei 0,1–0,3 MB).
- Speichern der Ergebnisse (T1), Teilen und Drucken der Sonne.

---

## 8 Rechenversuche

8.1–8.7: erster Versuch (Werkstatt „entwurf“) mit B2, wie zuerst
geplant. Die Zahlen zu Stichtagen, Nordabweichung, 1-m-Zellen und den
Annahmen an echten Höhen gelten weiter; Genauigkeit und Zeiten des
Verfahrens sind durch die Nachschärfung in 8.8 überholt. 8.9 nennt die
Zahlen der Prüfungen, die beim Einarbeiten nachgerechnet wurden.

Skript `werkstatt5/entwurf/versuch.mjs` (nicht im Projekt), Node 22 mit
`nice -n 19` auf 4 Kernen bei Last um 2,2 (nebenher liefen Browser-Tests).
Bausteine: NOAA-Sonnenstand mit Refraktion und B2 aus
`werkstatt5/sonne/versuche/sonne-lib.mjs`, dazu die Variante „nur Linien
durchs Grundstück“ (`lichtB2Box`). Szenen: die erfundene Siedlung der
Recherche (gleiche Saat), der 100-m-Probegarten der Recherche und die
echten Coesfelder Höhen aus `tests/daten/`. Ausgaben:
`werkstatt5/entwurf/ergebnis-*.txt`.

### 8.1 Rechenzeit (B2 wie zuerst geplant)

Sonne ab 5°, 15-min-Takt, B2 mit 25 % Stammraum; je Fall Median aus 3.

| Fall | Zellen | Ziele | 8 Stichtage (406 Stände): ganz → nur Linien | 16 Stichtage (811 Stände): ganz → nur Linien |
|---|---|---|---|---|
| Garten 18 × 35 m + 60 m | 85.560 | 2.004 | 0,65 → **0,10 s** | 1,31 → **0,20 s** |
| Garten 40 × 30 m + 60 m | 96.000 | 3.798 | 0,70 → 0,12 s | 1,42 → **0,25 s** |
| 100 × 100 m + 60 m | 193.600 | 38.886 | 1,31 → 0,45 s | 3,50 → **0,91 s** |
| 380 × 380 m + 60 m (Rahmen 500 m) | 1.000.000 | 508.165 | 8,3 → **4,7 s** | 26,3 → 11,6 s |

- „Nur Linien durchs Grundstück“ liefert in allen Zielen **genau dieselben
  Werte** (größte Abweichung 0,000 min) und ist 3- bis 6,5-mal schneller.
- Je Zelle und Stand 17–20 ns (unter Last bis 32 ns) – wie in der
  Recherche „Einbau“ (13–20 ns).
- Die hier gezogene Grenze „bis 100.000 Ziele 16 Stichtage (≤ 1 s)“ war
  zu hoch: Die Zeit wächst mit den Zellen auf den Linien, bei 100.000
  Zielen waren es schon mit B2 gut 3 s (Prüfung). Neu: T5 und 8.8.

### 8.2 Stichtage

Siedlungsgärten mit 60 m Rand; Bezug: jeder 2. Tag des Monats.

| Stichtage je Monat | Monate (Ø, schlechtester Monat) | Gartenjahr | Frühling | Sommer | Herbst |
|---|---|---|---|---|---|
| 15. | 10–14 min (6,1–9,9 % andere Stufe) | 4,2–4,9 min / 0,5–0,9 % | 6,2–13,7 min / 1,2–1,8 % | 5,9–7,1 min / 0,8–1,9 % | 10,0–13,2 min / 4,6–5,6 % |
| **8. und 23.** | **6–8 min (3,3–5,0 %)** | **2,6–3,0 min / 0,3–0,7 %** | 3,2–5,3 min / 0,8–1,4 % | 3,7–4,6 min / 0,4–1,4 % | **4,6–7,1 min / 2,2–3,6 %** |
| 5., 15. und 25. | 4–6 min (2,4–2,9 %) | 1,8–2,2 min / 0,5–0,6 % | 2,7–4,3 min / 1,0 % | 2,8–3,2 min / 0,4–1,2 % | 4,1–5,0 min / 1,9–2,0 % |

Der 21. statt des 15. ist schlechter (etwa September 30–32 min,
13,5–16,5 % andere Stufe).

### 8.3 Nordabweichung

Abweichung (wie `nordWinkelAn`): Aachen 2,26°, Köln 1,58°, Coesfeld
1,44°, Münster 1,08°, Höxter −0,30°. Übergeht man sie (Gartenjahr, Rand
60 m): Südgarten Ø 5,1 min (1,58°) bzw. 6,0 min (2,44°), größte 30–40
min, 0,85–1,05 % andere Stufe; Nordgarten Ø 5,6 bzw. 6,7 min, 1,75–2,35 %.
Schatten um 10 Uhr am 15.05.: 2,3–2,6 % der Zellen anders.

### 8.4 Echte Höhen (Coesfelder Block, Flurstück 13)

204 × 204 Zellen, Nordabweichung 1,45°, 2.870 Ziele; Kronen (ab 3 m,
außerhalb der Gebäude + 1 m) 9.702 Zellen, dicht (1–3 m) 6.067. Der
Rand ist hier klein (siehe 4.5) – die Vergleiche gelten, die absoluten
Stunden nicht. (Noch mit B2 wie zuerst geplant und ohne die Saum-Regel
aus H gerechnet.)

- Rechenzeit 8 Stichtage: ganzes Bild 416 ms, nur Linien 155 ms.
- Gartenjahr mit Zellarten (B2): Ø 6,3 h · sonnig 58 %, halbschattig
  21 %, schattig 21 %.
- Kronen massiv bis zum Boden (so sieht das nDOM aus): Ø 5,9 h · 59 / 14 /
  28 % – gegen B2 im Mittel 52 min, 11,3 % andere Stufe.
- Unter einer Krone liegen 39 % der Ziele, davon nur 41 % schattig: Tiefe
  Sonne kommt am Stamm vorbei, im April ist die Krone kahl.
- Stammraum 15 % / 40 % statt 25 %: Ø 10 / 16 min, 3,9 / 8,6 % andere
  Stufe.
- Immer belaubt statt April kahl: Gartenjahr Ø 15 min, 5,1 %; **Frühling
  Ø 91 min, 44,2 % andere Stufe** (Grund für Festlegung I).
- Band je Stufe (Mittel der Zellen, h): sonnig M 5,9 · A 8,3 · M 9,1 ·
  J 9,8 · J 9,5 · A 8,2 · S 6,0 · O 3,3; halbschattig 4,0 · 5,6 · 4,6 ·
  5,3 · 5,0 · 4,0 · 2,7 · 1,4; schattig 2,9 · 3,8 · 1,3 · 1,6 · 1,5 · 1,1 ·
  0,9 · 0,5. (Im April wird es unter den kahlen Kronen heller als im Mai.)
- Tageszeit nach der alten Regel (vor/nach dem wahren Mittag, ab 1 h
  Sonne): vor allem vormittags 25 %, vor allem nachmittags 21 %, beides
  50 %, unter 1 h 4 % – ersetzt durch Festlegung W.
- **Gefunden und behoben im Versuch:** Mit dem Zielpunkt der Recherche
  (unter 1 m auf der Oberfläche, darüber am Boden) standen alle 1–3 m
  hohen Zellen (Hecken, Sträucher, hohe Stauden, Autos) im eigenen
  Schatten – das Flurstück kam auf 41 % schattig. Daher Festlegung H.

### 8.5 1-m-Zellen

Höchstwert je 2 × 2 Zellen, Siedlungsgärten: Ø 36 min daneben, 9,8 % bzw.
14,7 % andere Stufe, nur 4-mal schneller. Verworfen (Festlegung A).

### 8.6 Farben

- Projekt-Rechnung (wie Z12, ΔE00, Farbsehschwäche nach Machado 2009;
  Skript der Recherche „Nutzen“ nachgerechnet): kleinster Abstand auf
  Papier bei 55 % Deckkraft 14,1 (Sauber) bzw. 14,5 (Skizze), über blassem
  Luftbild 16,0; dunkle Schrift auf „schattig“ bei 55 %: Kontrast 5,8 : 1.
  Helligkeit fällt in allen Sichten von sonnig zu schattig (L* 82/67/32).
- „Sonnig“ gegen das Papier (Prüfung, nachgerechnet): volles Gelb
  1,56 : 1; bei 55 % auf dem Papier nur 1,28 : 1 („Sauber“) bzw. 1,22 : 1
  („Skizze“); Farbabstand ΔE00 20,5 bzw. 16,8, unter Farbsehschwäche
  16,0–21,0 bzw. 12,9–17,3 (Tritanopie auf Skizzenpapier am kleinsten) –
  unterscheidbar, aber schwach. Gegen das Grau der Gebäude ΔE00 18–24.
- Prüfung des Skills „dataviz“: Farbsehschwäche-Abstand (OKLab) 21,3,
  normal 23,0 – bestanden. Als Rangfolge: Helligkeit fällt durchgehend,
  Schritte groß genug – bestanden; „ein Farbton“ (warm → kühl, 173°) und
  „helle Stufe hebt sich vom Papier ab“ (verlangt 2 : 1) nicht bestanden.
  Beides bewusst: Gelb = Sonne, Blau = Schatten ist sofort verständlich;
  Ausgleich durch kräftige Grundstücksgrenze, Schraffur je Stufe in
  „Skizze“ und Text in Legende, Karte und Steckbrief (die Stufe hängt nie
  an der Farbe allein). In S7 mit Bildern unter nachgestellter
  Farbsehschwäche prüfen (wie Teil A der Planansicht), mit 55 % auf beiden
  Papieren.

### 8.7 Was die Versuche nicht zeigen

- Zeiten am iPhone (nur Node; Faktor 1,3 aus Schritt 4) – Probe P5.
- Wie gut die Annahmen zu echten Gärten passen (Stammraum, Laub) – nur
  der Probegarten und Fotos (P14) zeigen es.
- Absolute Stunden an echten Daten mit 60 m Rand – erst nach P1.
- Die Abwandlungen (Drehung, andere Breiten, grob) für B2 nachgeschärft –
  in S2.

### 8.8 Nachschärfung nach der Prüfung (Werkstatt „einarbeitung“)

Skripte in `werkstatt5/einarbeitung/` (`szenen.mjs`, `verfahren.mjs`,
`vergleich*.mjs`, `zeit*.mjs`, `kette.mjs`, Ausgaben `ergebnis-*.txt`),
Node 22, `nice -n 19`, Last 4–6 auf 4 Kernen. Alle Szenen nach den
Festlegungen G und H aufgebaut (aus der Sicht des nDOM und den Umrissen
der Gebäude; Saum ab 3 m ohne Stufe). Bezug A: ein Strahl je Ziel, 0,1 m
Schritt, Kronen- und Massiv-Prüfung mit `zielZ`, dieselben Stände (15.
April–September, 15-min-Takt, ab 5°).

**Genauigkeit im Gartenjahr** (Ø Abweichung, Richtung, andere Stufe):

| Szene | Ziele | B2 wie geplant | B2 nachgeschärft (K1 + K2) |
|---|---|---|---|
| Siedlung, Südgarten | 2.088 | 14,9 min (+12,6), 3,3 % | **4,7 min (−0,5), 1,6 %** |
| Siedlung, Nordgarten | 2.088 | 15,8 min (+15,0), 5,8 % | **5,1 min (+0,2), 2,1 %** |
| Coesfeld F13 (echte Höhen) | 2.762 | 26,1 min (+6,2), 7,9 % | **9,3 min (−2,8), 3,1 %** |
| Probegarten 100 × 100 m (ohne Saum-Regel) | 39.346 | 3,6 min (+3,1), 0,4 % | **1,9 min (+0,3), 0,2 %** |

- Erhöhte Ziele (Zielpunkt ab 0,6 m): Coesfeld (689) 51,6 min (−24,2),
  12,0 % → 13,7 min (−4,6), 4,5 %; Siedlung (84) 26,6 bzw. 22,1 min →
  2,1 bzw. 3,4 min.
- Frühling und Sommer in Coesfeld (nachgeschärft): 11,0 min, 5,8 % bzw.
  13,2 min, 3,6 % (vorher 21,9 / 8,5 % bzw. 29,9 / 7,0 %).
- Nur K1 (ohne K2) macht B2 einseitig zu sonnig (Coesfeld 22,7 min,
  +22,5); erst K2 nimmt die Richtung heraus.
- Verworfen: dicke Linie (Coesfeld 17,9 min, −9,8; mit K2 39,1 min,
  −39,1), zwei Linien je Zelle (8,8 statt 9,6 min bei doppelter Zeit).
- `lichtB2n` (schlanke Fassung) ist in allen Zielen gleich der
  ausführlichen Fassung (0 Abweichungen).

**Takt und Stichtage** (16 Stichtage, 15 min gegen jeden 2. Tag, 5 min,
beide nachgeschärft): Gartenjahr Ø 2,8–3,1 min, 0,7–1,4 %; Frühling
3,7–5,4 min; Sommer 4,3–5,1 min; Herbst 4,9–6,7 min, 2,6–3,7 %; einzelne
Monate Ø 6,4–7,6 min (Siedlung Süd/Nord, Coesfeld).

**Rechenzeit** (B2 wie geplant → nachgeschärft): siehe Tabelle 4.4; das
1,1- bis 2-fache, am teuersten in kleinen Gärten mit vielen erhöhten
Zielen (die Vorausschau von K1 und das Leeren des Zählers um sie).

### 8.9 Nachgerechnete Zahlen der Prüfungen

- Hang (Sonne ab 5°, 20.03. und 21.06.): 5 % → Ø 6–12 min, 10 % → 11–23
  min, 15 % → 16–39 min (die Recherche rechnete ab 0°: 8–23, 15–45,
  21–61 min).
- F2-Beispiel (lange Wand, Sonne ab 5°, Stichtage 8./23.): 2 m nördlich
  eines 8 m hohen Hauses Gartenjahr 4,5 h (halbschattig), Juni/Juli 7,2 h
  (sonnig) – nur morgens und ab 15 Uhr, mittags 0 h; Band März–Oktober
  0,0 · 2,4 · 5,7 · 7,6 · 6,8 · 3,8 · 0,5 · 0,0. Das alte Beispiel (5 m,
  Mitte Juni 9,2 h, Gartenjahr 4,5 h) galt nur mit zwei 1,8-m-Zäunen 3 m
  links und rechts; ohne sie Mitte Juni 15,1 h, Gartenjahr 9,1 h (beides
  sonnig).
- Wahrer Mittag April–Oktober: Aachen 13:21–13:41, Coesfeld 13:16–13:36,
  Höxter 13:07–13:28 Uhr (MESZ).
- 19 Uhr Ortszeit mit Sonne ≥ 5° bei 51,5° N, 7,5° O: 28.03.–18.09.
- Hohe Hecke (4 m, 1,2 m breit): siehe G.
- Saum ab 3 m in Coesfeld F13: 108 von 2.870 Zielen, Ø 7,8 h, davon 74
  sonnig.
- Einzeln vereinfachte Stufen in Coesfeld F13: 39 Überlappungen (4,3 m²),
  58 Lücken (8,4 m²) auf etwa 263 m Grenze.
- Rundung: „rund 6 Stunden“ bei halbschattig 111 von 2.870 Stellen
  (3,9 %), „rund 3 Stunden“ bei schattig 99 (3,4 %).
- Auf- und Untergang (NOAA, Sonnenmitte −0,833°, 51,5° N, 7,5° O): 20.03.
  06:33:30 / 18:42:35, 21.06. 05:12:35 / 21:51:00, 21.12. 08:33:05 /
  16:22:50.
- Kataster: 0,95–1,22 KB je Gebäude, `numberMatched="unknown"`.
- Kontrast und Farbabstand der hellen Stufe: siehe 8.6.

---

## 9 Nach dem Bau

Was beim Bau anders oder zusätzlich entstanden ist – mit Grund – und was
nachgemessen wurde.

### 9.1 S1 – `src/sonne.js`

- **Zusätzlich** zu den Funktionen aus 2.1:
  - `standZurUhrzeit(tag, stunde, ort)` – der eine Sonnenstand für F5
    (`lichtZurZeit` braucht ihn), `null`, wenn die Sonne dann tiefer als 5°
    steht; `uhrzeitMoeglich` fragt genau das.
  - `tagFuerUhrzeiten(heute)` und `STANDARD.uhrzeitenErsatz` – „heute, von
    November bis Februar der 15. März“ (F5) stand in 1.1, hatte aber in 2.1
    keinen Platz; Rückgabe mit `ersatz: true`, damit der Text „Mitte März“
    sagen kann.
  - `minuteOrt(zeitMs)` und `bezugsjahr()` (das laufende Jahr, wenn
    `STANDARD.bezugsjahr` leer ist).
- **`ort`** ist überall `{ breite, laenge, drehung }`; `drehung` ist die
  `nordAbweichung` aus `ortVon` (S4).
- Azimut über `atan2` statt `acos` (kürzer, ohne Sonderfälle; gleiche
  Werte). Wo die Sonne nicht auf- oder untergeht (Polarkreis), steht `null`.
- Eine Uhrzeit, die es in der Nacht der Umstellung nicht oder zweimal gibt:
  eine Stunde später bzw. die zweite (für 10–19 Uhr ohne Belang).
- **Vergleichswerte** (`tests/daten/sonne/`): dazu 400 verstreute Zeiten und
  Orte (2025–2044, ganz NRW) – sonst bliebe ein Fehler unbemerkt, der nur an
  einem Ort nicht auffällt. Gemessen: Höhe ≤ 0,0103°, Azimut ≤ 0,0140°,
  Auf- und Untergang ≤ 5 s neben astronomy-engine; SPA-Prüffall −0,0030°
  (Zenit) und +0,0023° (Azimut); 0,7 µs je Sonnenstand, 6,5 µs je Uhrzeit.
- Sonnenbogen bei 51,5° N: 48,9°/311,1° im Juni, 128,4°/231,6° im Dezember
  (Sonnenmitte bei −0,833°; die 129°/231° in 2.1 waren gerundet aus einer
  anderen Festlegung des Aufgangs).

### 9.2 S2 – `src/schatten.js`

Alle Messungen: Skripte und Ausgaben in `werkstatt5/bau/schatten/` (nicht im
Projekt); die Gegenproben beider Stufen in `werkstatt5/bau/`.

**Schnittstelle** (gegen 2.2):

- `lichtFuerStand(raster, stand, tau, { licht, hoechste })` – statt
  `zaehler` (klein, wird je Aufruf angelegt) die größte Höhe im Raster
  (`hoechsteHoehe(raster)`; fehlt sie, wird sie gesucht). Das Licht gilt
  **nur für die Ziele**: Was in anderen Zellen steht, hat keine Bedeutung
  (oft noch das Licht von vorher).
- Für S3: In den Worker müssen `spalten`, `zeilen`, `zelle`, `zielZmax` und
  `box` mit – dazu die Kopien von `h`, `unten`, `krone`, `zielZ` und `ziele`.
- Neu: `rechneInHaeppchen(raster, tage)` – dieselbe Rechnung als Funktion
  mit Haltestellen (Generator), eine vor jedem Sonnenstand. Für den Rückfall
  ohne Worker (N): `next()` rufen, bis 50 ms um sind, dann `setTimeout` –
  die Zahl der Stände je Häppchen muss niemand mehr ausrechnen.
  `rechneTage` geht dieselben Schritte in einem Zug.
- `letzteSonne`: je Stichtag im Juni und Juli das **Ende** des letzten
  Zeitstücks mit direkter Sonne ab 15 Uhr, gemittelt über die Tage, die eins
  haben – 0, wenn das weniger als die Hälfte der Stichtage ist (2.2 ließ
  offen, wie Tage ohne Nachmittagssonne zählen).
- `morgens` und `mittags` sind so gerundet, dass `minuten − morgens −
  mittags` (nachmittags) nie unter 0 fällt.
- `box` schließt beide Ränder ein; `zielZmax` darf aus Float32-Zahlen oder
  genau gerechnet sein (1 mm Spiel) – und über 3,1 m liegen: Schmale Kronen
  zählen nach G als Hecke und bekommen ihren Zielpunkt oben (in der Siedlung
  bis 6,5 m).

**Verfahren:** B2 mit K1 und K2 wie festgelegt – in allen Zielen gleich
`lichtB2n` der Werkstatt (284 Mio. Vergleiche, 0 Unterschiede) – und dazu:

- **K3 – schmale schräge Mauern sind dicht** (neu, Fund der Abwandlungen):
  Eine 0,5 m dicke Mauer schräg zum Raster ist dort eine Treppe aus Zellen,
  die sich nur an den Ecken berühren; jede Linie, die beim Querrücken
  zwischen zwei von ihnen durchging, brachte Sonne. Jetzt zählt die Ecke als
  Hindernis, wenn beide Nachbarzellen massiv sind (Höhe: die niedrigere, K2
  wie sonst). Gemessen bis 1 m hinter einer 2 m hohen Mauer, gegen die feine
  Szene (unten): ohne K3 +42 / +55 / +122 min bei 17° / 30° / 45° Drehung,
  mit K3 −6 / −2 / +24 min. An Hecken ab 0,8 m, Häusern, Siedlung und
  Coesfeld ändert K3 fast nichts (Ø höchstens 0,2 min). Kosten 15–35 %.
- **Nur, was zählt:** Hindernisse, die zu weit weg sind, um bis zum
  Grundstück zu wirken, bleiben weg, und Licht wird nur im Rechteck der Ziele
  gerechnet (Ergebnis gleich). Abwechselnd gegen `lichtB2n` gemessen braucht
  das Ganze samt K3 in kleinen Gärten die Hälfte der Zeit, in Coesfeld 0,6-,
  in großen Rahmen 0,8- bis 1,1-mal so viel.

**Tests:** `tests/sonne-kuenstlich.mjs` (alle Fälle aus 4.2, `eingabe`; dazu
`rasterNachPlan` – eine einfache eigene Fassung von G und H, gegen die S4
sein `bereiteRaster` prüfen kann), `tests/sonne-bezug.mjs`,
`tests/schatten.test.mjs` (60 Prüfungen, gut 20 s; 51 Gegenproben, alle
rot). Geprüft wird auch von Hand (eine Reihe von Zellen, ein Schatten als
Vieleck) und an 3.000 zufälligen Rastern gegen dieselben Regeln ohne jede
Abkürzung (`linieZurueck`). Der Strahl je Ziel rechnet **zweierlei**: mit 0,1
m Schritt wie in 8.8 und genau von Zellgrenze zu Zellgrenze (dreimal
schneller, ohne eigenen Fehler). Der 0,1-m-Schritt übersieht angeschnittene
Ecken und zeigt 2,8–6,3 min mehr Sonne als der genaue Weg.

**Abwandlungen nachgemessen** (Siedlung Süd und Nord, Drehung 0°/17°/45°,
50,4°/51,5°/52,5° N, fein und grob – 36 Fälle, Gartenjahr, 6 Stichtage):

| schatten.js gegen | Ø | Richtung | andere Stufe |
|---|---|---|---|
| Strahl 0,1 m | 4,7–6,6 min | −1,0 bis +3,9 min | 0,9–3,0 % |
| Strahl genau | 4,5–8,5 min | +1,9 bis +7,7 min | 0,9–4,0 % |
| Coesfeld F13, Strahl 0,1 m | 9,5 min (erhöhte 14,1) | −3,1 min | 3,0 % |
| Coesfeld F13, Strahl genau | 9,4 min | +3,4 min | 2,5 % |

Gegenprobe mit sechs anderen Lagen (−20° bis 90°, 50,6°–52,3° N, 6,1°–9,3°
O; Siedlung, Beet, Kante), Strahl genau: Ø 2,2–7,8 min, +0,5 bis +6,6 min,
0–3,3 % – die Sollwerte halten auch dort.

Ist das zu sonnig? Nein: Gegen dieselbe Siedlung auf einem fünfmal feineren
Raster (0,1 m, genauer Strahl, Kronen überall ab 25 % der Baumhöhe) liegt
schatten.js **Ø 8–19 min, −3 bis −16 min** (eher zu schattig), der genaue
Strahl auf dem 0,5-m-Raster Ø 10–23 min, −8 bis −22 min. Der größere Teil
davon kommt nicht vom Verfahren, sondern aus T6 (siehe unten); allein durch
das 0,5-m-Raster sind es Ø 7–9 min, −1 bis −6 min. Am meisten macht das
Raster dicht hinter schmalen Hecken und Mauern aus: Ihre Dicke rundet es auf
halbe Meter (0,8 m → 1 m), bis 2 m dahinter bis gut eine Stunde daneben – das
kann kein Verfahren auf diesem Raster besser. (So weit bei Höhen genau aus der
Mitte jeder Zelle. Im echten Höhenmodell ist jede Zelle ein Mittel, eine
schmale Hecke darum zu niedrig: Dahinter ist es dann 1 bis 2,5 Stunden zu
sonnig – 9.8.)

**Sollwerte (4.3, 4.4), angepasst:**

- Siedlung ungedreht gegen den 0,1-m-Strahl: wie geplant (Ø ≤ 7 min, ± 2 min,
  ≤ 3 %; gemessen 5,1–5,2 min, −1,0/+0,1, 1,3–1,6 %). **Abwandlungen** gegen
  den genauen Strahl: Ø ≤ 9 min, −2 bis +8 min, ≤ 4 %.
- **`grob` gegen fein: Ø ≤ 45 min statt 15.** Gemessen in den Siedlungsgärten
  Ø 32–40 min, −29 bis −39 min (zu **schattig**), 7–10 % andere Stufe; nur
  auf dem offenen 1-Hektar-Probegarten sind es 7,8 min (daher stammte die
  Zahl der Recherche). Grund: Eine 1,8-m-Hecke zählt grob als 2,25 m, ein
  First über 10 m als 12,5 m. In 3.1 steht irrtümlich „zu sonnig“.
- Takt und Stichtage: gegen jeden 2. Tag und 5 min Ø 2,6–3,1 min, 0,7–1,4 %
  (Herbst 4,8–6,6 min, Monate 6,4–7,5 min) – wie in 8.8. Im Test gegen jeden
  5. Tag (3., 8. … 28.), das spart die Hälfte der Zeit.
- Schatten eines 6-m-Blocks gegen die reine Geometrie (30 Sonnenstände):
  keine Zelle mehr als 0,29 m neben dem Rand falsch, Fläche −0,6 % (ohne K2
  −5,9 %); um 30° gedreht 0,44 m, +3,8 %.

**Rechenzeit** (`rechneTage` samt Summen je Monat, Node 22, `nice -n 19`,
Median an der Uhr, Last 8–11 auf 4 Kernen – ungünstiger als in 8.8):

| Fall | Ziele | gemessen | Sollwert |
|---|---|---|---|
| 18 × 35 m, 16 Stichtage | 2.088 | 0,11–0,15 s | 0,6 s |
| dasselbe, 45° gedreht | 2.070 | 0,20–0,23 s | 0,6 s |
| Coesfeld F13, 16 | 2.762 | 0,27–0,30 s | 0,8 s |
| 100 × 100 m, 16 | 39.346 | 1,1–1,3 s | 2 s |
| 170 × 170 m, 8 | 99.676 | 2,1–2,2 s | 3 s |
| 380 × 380 m, 8 | 507.659 | 10,7–14,5 s (bei Last 3–5: 8–9 s) | 13 s |
| ein Sonnenstand (F5) | 2.088 / 507.659 | 0,4–0,8 / 29–50 ms | 20 / 60 ms |

Der Test zählt die Zeit, die der Prozessor daran arbeitet (380 × 380 m: 9 bis
11,5 s), nicht die Zeit an der Uhr – sonst scheiterte er, wenn die Maschine
nebenher viel zu tun hat. Beim größten Bild bremst der Speicher (17 MB je
Durchgang), nicht das Rechnen.

**Für S4 – gemessen, noch zu entscheiden** (inzwischen entschieden, siehe 9.4;
Festlegungen G und T6 – beide wirken unter Bäumen stärker als alles am
Verfahren):

- **T6, `hoechstwertFensterZellen` 13 statt 5:** Am Rand großer Kronen sieht
  das Fenster 5 × 5 den Wipfel nicht; die Krone reicht dort zu tief. Gegen
  die feine Szene (Kronen ab 25 % der Baumhöhe): Nordgarten Ø 18,7 → 8,1
  min, andere Stufe 6,4 → 2,3 %; Südgarten 10,9 → 9,1 min; unter einem
  12-m-Baum −55 → −8 min. In Coesfeld ändert es Ø 3,6 min, unter Kronen
  +16 min, 8 % andere Stufe. Ab 17 × 17 wird es für kleine Bäume neben
  großen zu hoch.
- **Kronenrand unter 3 m:** G macht Zellen von 1–3 m „dicht“. Bei kleinen
  Bäumen (Obstbaum 5 m, Krone ab 1,2 m) ist das ein Ring aus massiven Zellen
  um den Stammraum: unter dem Baum −143 min, 50 % andere Stufe. Zählen
  Zellen von 1–3 m im Abstand bis 1 m neben einer Krone zur Krone, bleiben
  −9 min, 5 %. In Coesfeld ändert das viel (Ø 17 min, 4,7 %) – dort können
  es auch Sträucher sein; an echten Bäumen ansehen (P14, P16).

**Für S4/S5 – Texte:**

- „Grobe Höhen: … (im Mittel etwa 10 Minuten)“ stimmt für kleine Gärten
  nicht: eher „oft eine halbe Stunde, meist zu wenig Sonne“.
- „Im Sommer Sonne bis etwa 20 Uhr“ klingt nach durchgehender Sonne. An
  20–42 % der Stellen liegt zwischen 15 Uhr und der letzten Sonne eine Pause
  von mehr als einer Stunde (Haus oder Baum dazwischen) – besser „Im Sommer
  letzte Sonne gegen 20 Uhr“.

### 9.3 S3 – `src/sonnenrechner.js`, `src/sonnenlauf.js`

- **`sonnenlauf.js` schon jetzt** (geplant für S8): Abbruch und Rückfall
  stecken auf der Seite, nicht im Worker – ohne den echten Code dazu ließen
  sie sich in Node nicht prüfen. Für S8 bleibt die Probe im Browser; auch die
  Hol-Seite (P5: einmal mit, einmal ohne Worker) kann ihn so nehmen.
- **Schnittstelle:** `starteRechnung(raster, tage, { onFortschritt, signal,
  neuerWorker })` → Promise auf dasselbe wie `rechneTage`, sonst
  `SonnenFehler` mit `"abgebrochen"` oder `"rechnen"`. `neuerWorker` legt den
  Worker an (die Hol-Seite: aus einem Blob); wirft es einen Fehler, rechnet
  gleich die Seite.
- **Nachrichten** wie in 2.3. Dazu: Auch ein unbekannter oder kaputter Auftrag
  bekommt genau eine Antwort (`fehler`) – sonst wartete die Seite vergeblich.
- **Neu: Zeitgrenze** `STANDARD.wartezeitMs` (20 s) auf jedes Lebenszeichen.
  Das Programm des Workers ist eine eigene Datei, die über das Netz kommt, und
  ein Handy kann einen Worker still beenden; ohne Grenze bliebe „Sonne wird
  berechnet …“ dann für immer stehen.
- **Rückfall:** dieselbe Rechnung in Häppchen von 50 ms
  (`rechneInHaeppchen`), auch wenn der Worker erst mittendrin ausfällt. Der
  gemeldete Fortschritt geht dabei nie zurück.
- **Geprüft** in Node mit einem echten Thread statt des Web Workers
  (`tests/worker-nachbau.mjs`: auch dort sind übergebene Reihen beim Absender
  danach leer; sechs Arten auszufallen) – 35 Prüfungen, 28 Gegenproben, alle
  rot. Dazu einmal in der Werkstatt mit Vite gebaut und in Chromium probiert:
  Der Worker wird eine eigene Datei (3,6 KB), das Ergebnis ist gleich, die
  Seite steht nie länger als 14 ms still (in Häppchen gut 50 ms); lädt sein
  Programm nicht, rechnet die Seite.
- **Speicher** beim größten Rahmen (1 Mio. Zellen, 507.659 Ziele, 8 Monate):
  höchstens 66 MB, gemessen 62 MB – Raster 14 MB auf der Seite und 14 MB als
  Kopie, im Worker 13 MB zum Rechnen, Ergebnis 25 MB (geschätzt waren 55–60).

### 9.4 S4 – `src/sonnenkarte.js`

Messungen: Skripte und Ausgaben in `werkstatt5/bau/karte/` (nicht im
Projekt). „Gegen die Wahrheit“ heißt hier strenger als in 9.2: Die künstliche
Szene kennt jede Höhe genau, die wahre Unterkante jeder Krone und was wo
steht; Grünriss sieht nur, was es auch in der App sieht – gerundete
Oberkanten, die Umrisse der Gebäude und den Plan.

**Schnittstelle** (gegen 2.4):

- Der Weg: `randFuer` → (Höhen und Gebäude holen; `brauchtNaheGebaeude` sagt,
  ob es die zweite Anfrage braucht) → `bereiteRaster` → `ortVon`, `tageFuer`
  → `starteRechnung` (9.3) → `auswerten`, `stelle`, `objektSonne`; für F5
  `lichtZurZeit` (9.2) → `uhrzeitStufen`.
- `raster` trägt auch `west` und `nord` (so findet `stelle` einen Punkt).
- `hinweise` mit Angaben sind Objekte, so wie `standorttexte.js` sie nimmt:
  `{ art: "rand-gekuerzt", rand }` (Meter, die es wirklich sind) und
  `{ art: "ohne-hoehe", typ, name, hoehe }` (je Gebäude eines).
- **`"keine-hoehen"` ist ein Fehler** (`SonnenFehler`), kein Hinweis: Ohne
  Höhen im Grundstück (seit 9.8: ab der Hälfte) sähe die Lücke aus wie ein
  Rasen ohne jeden Schatten. Neu ist `"kein-grundstueck"` – auch, wenn der
  Umriss nur bei einem von mehreren Flurstücken fehlt (wie in
  `plandaten.js`). Alle Gründe stehen an einer Stelle, in `sonnenlauf.js`.
- `ortVon` nennt die `nordAbweichung` auch `drehung` – so nimmt `sonne.js`
  den Ort, wie er ist. `tageFuer(ort, { ziele, jahr })` ohne `s`: Was es
  braucht, steht in `sonne.js`.
- `stelle` ohne `tageszeit.art`: Den Satz macht `standorttexte.js` aus den
  drei Zahlen. `mittagssonneAbH` und `mittagsSchattenUnterH` stehen darum nur
  dort.
- `uhrzeitStufen(licht, raster)` → je Zelle 0 (Sonne), 1 (Schatten) oder 255,
  geglättet – dieselbe Form wie `klassen`, S7 kann beide gleich zeichnen.
- Neu: `datenSchluessel(parcels, rand)` und `ergebnisSchluessel(…)` für den
  Zwischenspeicher (T1) – Text ohne Prüfsumme. Der erste gilt dem Ausschnitt
  (gleicher Rahmen, gleiche Antwort), der zweite allem, was in
  `bereiteRaster` hineingeht, und dem Jahr: Ein neues Beet ändert ihn nicht,
  ein Gartenhaus oder eine breitere Hecke schon.

**Regeln, die der Bau genauer gefasst hat** (Festlegungen G, H, L, T6). Die
Werte stehen in `STANDARD`. Mit den ersten Werten des Bauplans ergibt
`bereiteRaster` in 39 Gärten Zelle für Zelle dasselbe wie die zweite, einfache
Fassung `rasterNachPlan` (S2) – nur die Unterkante einer Krone neben einem
höheren Dach liegt anders (richtiger).

| Regel | zuerst | jetzt | Grund |
|---|---|---|---|
| `hoechstwertFensterZellen` (T6) | 5 | 13 | Am Rand großer Kronen sah das kleine Fenster den Wipfel nicht (9.2). Es zählen nur Baumhöhen, nicht das Dach daneben. |
| `kronenRandM` | – | 0,5 | Der verwischte Rand einer Krone (1–3 m hoch, eine Zelle breit) gehört zu ihr – sonst steht um jeden Obstbaum eine Mauer. 1 m brächte an den Szenen nichts mehr und verschluckte echte Sträucher. |
| `heckeLaengeJeBreite` | – | 3 | Hecke an der Form: schmal **und** dreimal so lang wie breit. Sonst wird jeder kleine Baum ein dichter Block mit einer sonnigen Stelle obendrauf. |
| `saumOhneStufeAnteil` | – | 0,6 | Dachrand ist auch, was 60 % so hoch ist wie das Dach daneben. Mit „ab 3 m“ allein lag um Garagen und flache Anbauten noch ein heller Rand (ganzer Coesfelder Block: 250 → 30 auffällig helle Stellen). |
| `planHeckeBreiteM` | 1 | 0,8 | So breit zeichnet die App eine Hecke ohne Angabe (`HECKE_BREITE_M`); mit Angabe gilt `breite`. Schmaler als eine Zelle wird sie nicht – sonst bekäme sie Lücken. |
| Hecke des Plans unter einem Baum | massiv, so hoch wie der Baum | Krone, die dort bis zum Boden reicht | Ragt über ihrer Linie mehr als das Anderthalbfache ihrer Höhe auf (oder über 6,5 m), sieht das Höhenmodell den Baum, nicht die Hecke. Ø 3,7 statt 9,8 min. |
| `glasHoechstensM`, `glasRandM` | – | 4 / 0,5 | Ragt über dem Gewächshaus mehr auf, ist es ein Baum. Auch der Rand des Glasdachs (seit 9.8 eine Zelle, zuerst 1 m) wirft keinen Schatten. |
| Ziel ohne Kataster | oben auf allem | unter allem ab 3 m am Boden | Sonst zählte ohne Kataster die Sonne auf Dächern und Wipfeln. |
| `tippHoeheM` | – | 0,5 | Beim Antippen zählen nur Zellen, die etwa gleich hoch liegen – am Fuß einer Hecke nicht die Sonne oben auf ihr. |
| `uhrzeitSonneAb` (F5) | – | 0,75 | Auch ein kahler Baum (halbes Licht) wirft einen Schatten – ohne sähe es aus, als hätte Grünriss ihn vergessen. |

(Dazu kamen mit 9.8: der Ausläufer der Krone unter 1 m, die Hecke an einem
Baum, Lücken in den Höhen, neue Bäume und Hecken.)

Was die Regeln für Kronen und Hecken bringen – Mittel aus zwölf Gärten (die
der Genauigkeit unten, nur statt Neubau und Gewächshaus zweimal ein Garten mit
zwölf kleinen Bäumen: dort 11 statt 48 min), Gartenjahr, 6 Stichtage:

| | Ø daneben | Richtung | andere Stufe |
|---|---|---|---|
| wie jetzt | 6,7 min | −1,4 min | 2,0 % |
| Fenster 5 × 5 | 9,8 min | −5,3 min | 2,7 % |
| ohne Kronenrand | 12,9 min | −8,5 min | 3,1 % |
| jeder schmale Bereich eine Hecke | 12,9 min | −3,2 min | 2,5 % |
| alles drei wie zuerst geplant | 16,8 min | −7,9 min | 3,4 % |

Die **Länge** einer Hecke ist die größte Ausdehnung in irgendeiner Richtung
(alle 15°), ihre Breite die Fläche geteilt durch sie – so zählt auch eine
Hecke über Eck. (Die Diagonale des umschließenden Rechtecks machte jeden
dritten kleinen Baum mit unregelmäßiger Krone zur Hecke: 83 statt 118 von 120
richtig.)

Kleine Festlegungen: „Letzte Sonne“ eines Beets ist 0, wenn sie weniger als
die Hälfte seiner Stellen erreicht; die „andere Lesart“ folgt derselben
70-%-Regel wie die Stufe; ist ein Beet so schmal, dass keine Zellmitte in ihm
liegt, zählen die Zellen, durch die es läuft. Geglättet wird, bis kein Fleck
unter 1 m² mehr übrig ist; zusammen hängt, was Seite an Seite liegt.

**Genauigkeit** (für Höhen genau aus der Mitte jeder Zelle – so scharf ist
kein echtes Höhenmodell; dort eher Ø 15 bis 25 min, siehe 9.8): Die
Sollwerte aus 4.3 für `sonnenkarte.js` sind eingehalten (Nordabweichung an
sieben Orten auf 0,00001° genau). **Nicht** eingehalten ist der erste Wert
für grobe Höhen (15 min): Seit 9.2 gelten dafür 45 min, hier sind es 36. Für
den ganzen Weg gab es in 4.3 keinen Sollwert; er steht jetzt im Test – im
Mittel der zwölf Gärten höchstens 7 min und 2,5 %. Gemessen (Gartenjahr, 6
Stichtage):

| Garten | Ø daneben | Richtung | andere Stufe |
|---|---|---|---|
| Siedlung Süd, ungedreht / 30° | 8,8 / 9,3 min | −2,4 / +1,2 | 2,1 / 3,1 % |
| Siedlung Nord, ungedreht / 30° | 12,4 / 12,7 min | −7,7 / −3,9 | 7,0 / 6,9 % |
| Baum, Obstbaum, Hecke, Beet, Garage, Dachüberstand, Neubau | 1,9–3,2 min | | 0–0,3 % |
| Gewächshaus | 0,0 min | | 0 % |
| **Mittel aus 12 Gärten** | **5,1 min** | | **1,7 %** |
| Siedlung Süd, grobe Höhenklassen | 35,7 min | −33,7 | 5,0 % |
| ein Haus fehlt im Kataster | 2,4 min | +2,3 | 0 %, größte Stelle 53 min |
| Kataster nicht erreichbar | 113,5 min | −108,6 | 20,9 % |

Im Nordgarten kommt der größte Teil aus den Bäumen: Ihre Kronen beginnen dort
in Wahrheit bei 15 bis 40 % der Höhe, Grünriss nimmt überall 25 % an. Wäre das
so, blieben 5,1 bzw. 6,9 min. Genauer geht es nicht – die Unterkante sieht das
Höhenmodell nicht.

Dazu gegen reine Geometrie, ohne jedes Raster: rund um einen Block an acht
Stellen höchstens 4 min daneben (einzelne Monate 15 min), ein Beet im Winkel
zweier Häuser Mittel, Spanne und Anteile auf 0,1 h bzw. 2 %. Auf der offenen
Wiese liegt jeder Monat höchstens 7 min neben der Tageslänge aus dem Lehrbuch,
alle zusammen 2 min.

**Echte Höhen (Coesfeld):** 2.696 Ziele; sonnig 369 m², halbschattig 129 m²,
schattig 176 m²; geglättet werden 49 Zellen. 55 der 59 Bäume, die
`erkennung.js` in dem Block findet, sind auch hier Kronen – die übrigen vier
stehen in schmalen Streifen zwischen Häusern und an einer Hausecke.

**Rechenzeit** (Median, `nice -n 19`, nebenher Last 10 auf 4 Kernen):

| Garten | Ziele | Raster | Rechnung | Stufen, geglättet | ein Tipp | Rasen über alles | Uhrzeit (F5) | Sollwert 4.4 |
|---|---|---|---|---|---|---|---|---|
| 18 × 35 m | 2.088 | 15–42 ms | 0,11 s | 3 ms | 0,1 ms | 4 ms | 1 ms | 0,6 s |
| Coesfeld | 2.696 | 11 ms | 0,25 s | 2 ms | 0,1 ms | 5 ms | 1 ms | 0,8 s |
| 100 × 100 m | 39.346 | 32 ms | 1,0 s | 25 ms | 0,7 ms | 62 ms | 8 ms | 2 s |
| 170 × 170 m, 8 Tage | 99.620 | 86 ms | 1,5 s | 58 ms | 1,4 ms | 0,2 s | 41 ms | 3 s |
| 380 × 380 m, 8 Tage | 507.387 | 0,3 s | 9,1 s | 0,3 s | 6 ms | 0,9 s | 0,2 s | 13 s |

Dazu 2 bis 7 ms für die Sonnenstände (`tageFuer`). Für `auswerten` samt
Glätten waren in einem üblichen Garten 100 ms erlaubt – darin noch die Umrisse
aus S7. „Uhrzeit (F5)“ ist nur `uhrzeitStufen`; der Sonnenstand davor braucht
0,5 ms im kleinen und 26 ms im größten Garten (erlaubt 20 bzw. 60 ms). Beides
zusammen: 3 ms im kleinen Garten, 16 ms bei 100 × 100 m – beim größten aber
rund 0,16 s je Uhrzeit, fast alles davon Glätten. Ruckelt der Regler dort, erst
nach dem Loslassen glätten.

**Tests:** `tests/sonnenkarte.test.mjs`, 144 Prüfungen (seit 9.8: 164),
knapp 20 s; 148 Gegenproben, alle rot. (Im ersten Lauf blieben fünf grün:
Die Prüfungen dazu sind jetzt schärfer, zwei überflüssige Bedingungen fielen
weg.)

**Bekannte Grenzen:**

- Ein Haus oder Anbau ab 3 m, das im Kataster fehlt, gilt als Baum.
- Ein Innenhof gilt als Teil des Hauses und bekommt keine Stufe: `bestand.js`
  liest nur die äußeren Umrisse.
- Hecken und Bäume, die nur im Plan stehen (frisch gepflanzt, nicht im
  Höhenmodell), werfen keinen Schatten. (Seit 9.8 sagt Grünriss das.)
- Ein schmaler, langer Streifen junger Bäume gilt als Hecke und ist damit
  dicht.
- Ragt eine Krone über ein Gebäude oder bis 1 m an seine Wand, gilt sie dort
  als Teil des Gebäudes: dicht bis zum Wipfel. Rund um ein Gartenhaus unter
  einem Baum ist es dadurch etwas zu schattig (bis 9 m weit Ø 22 min im
  Gartenjahr, knapp 1 Stunde im April); über den ganzen Coesfelder Block
  gemittelt macht es 0,8 min aus, im Frühling 3,5 min. Darum keine weitere
  Regel.

**Beim Einbau zu beachten:**

- `heckenBreite`, `istHecke` und `HECKE_BREITE_M` stehen auf dem Live-Zweig in
  `typen.js` – dieselbe Regel. Die eigenen Zeilen in `sonnenkarte.js` (dort
  mit „BEIM EINBAU“ markiert) fallen dann weg.
- **Zwei Formen des Stands:** `bereiteRaster` und `ergebnisSchluessel` nehmen
  `gitter.stand`, wie `leseStand` ihn liefert; die Texte wollen das Datum
  (`standAlsDatum(gitter.stand)`).
- `fehlerText` kennt auch den Grund „nicht-erreichbar“ aus `hoehen.js` (seit
  9.6) – der Grund eines `HoehenFehler` kann so hinein, wie er ist.
  (`"kein-grundstueck"` hat keinen eigenen Satz: Ohne Umriss geht das Blatt gar
  nicht erst auf.)
- Gemerkt werden Antworten nur, wenn sie ankamen: War das Kataster nicht
  erreichbar (`null`), beim nächsten Mal wieder fragen.
- Die Texte passen: In der Werkstatt liefen echte Ergebnisse aus sechs Gärten
  durch `standorttexte.js` (Strang B); dessen Vergleich der `STANDARD`-Werte
  mit `sonne.js` und `sonnenkarte.js` besteht. Zwei Sätze besser anders
  (erledigt, siehe 9.6):
  - „Grobe Höhen: … im Mittel etwa 10 Minuten“ – gemessen sind es im kleinen
    Garten 36 min, meist zu schattig („oft etwa eine halbe Stunde, eher zu
    wenig Sonne“).
  - „Im Sommer Sonne bis etwa 20 Uhr“ – gemeint ist die letzte Sonne des Tages,
    dazwischen kann Schatten sein („Im Sommer letzte Sonne gegen 20 Uhr“).
- An echten Bäumen ansehen (P14, P16): `kronenRandM` und das größere Fenster –
  in Coesfeld ändern sie viel.

### 9.5 S5 – `src/standorttexte.js`, `src/boden.js`

(Strang B, gleichzeitig mit S1–S4 in einer eigenen Kopie gebaut.)

**Aufteilung.** `boden.js` rechnet nur (Anfrage, Punkte, Einordnen, fünf
Anfragen) und kommt ohne andere Dateien aus – so kann die Hol-Seite (S6) es
allein nehmen. Alle Sätze, auch „Boden der Gegend“, stehen in
`standorttexte.js` (Festlegung Q). Fertig zusammengesetzt liefert es:
`stelleKarte` (Karte „Stelle“), `steckbriefZeilen` (Zeilen für
`steckbriefVon`), `legendeSaetze`, `hinweisTexte`, `fehlerText`, `bodenKarte`.

**Werte:** Woraus Texte entstehen und was zugleich zum Rechnen gebraucht
wird (13 Werte), stand beim Bau als Kopie hier – `sonne.js` und
`sonnenkarte.js` gab es noch nicht. Seit 9.6 sind es Importe.

**Was S4 und S8 liefern müssen** (genauer als in 2.4): `stufe` und die
Schlüssel von `anteile` sind die Namen der Stufen; `anteilUnterH` ist eine
Zahl (0 bis 1, Anteil unter `rasenKnappH`); `hinweise` sind Namen oder
Objekte `{ art, … }` (`{ art: "ohne-hoehe", typ, name, hoehe }` je Gebäude,
`{ art: "rand-gekuerzt", rand }`); `stand` ist ein Datum wie `"2024-06-29"`
(`standAlsDatum`); `baeume` die Namen der eingezeichneten Bäume über einem
Objekt.

**Anders als in 2.5 – mit Grund:**

1. **Monatssatz je Stufe zusammengefasst**, von sonnig nach schattig, statt
   „gleiche Stufen in Folge“. Der Entwurf (1.2) verspricht „April bis
   September sonnig, im März und Oktober halbschattig“ – das geht nur so.
   Bänder sind meist im Frühjahr und Herbst gleich: drei Teile statt fünf.
   Das Beispiel aus 2.5 bleibt wörtlich.
2. **Zeile „Sonne“:** „sonnig – rund 8 Stunden“ steht nur da, wenn Stufe
   (ab 70 % der Fläche) und Mittel zusammenpassen und das Mittel zwischen
   dem 10- und dem 90-%-Wert liegt. Sonst die Spanne – ein Beet, das zu drei
   Vierteln 6,4 h und sonst fast keine Sonne hat, hieße „sonnig – rund 5
   Stunden“. Liegt die Fläche knapp um eine Grenze: „rund 6 Stunden am Tag
   …, teils sonnig, teils halbschattig“. „meist“ nur ab der Hälfte der
   Fläche, sonst „teils …, teils …“ (Stufen unter 15 % ungenannt; seit 9.8
   „meist“ nur, wenn auch das Mittel dort liegt).
3. **Unter 1 Stunde:** Titel „Hier: kaum direkte Sonne“, an Stelle der
   Tageszeit „Unter 1 Stunde am Tag“ – der Satz aus X braucht als Titel 300
   px, die Karte hat am iPhone SE 280.
4. **„Zu keiner Tageszeit eine volle Stunde Sonne“** – der Fall fehlte in W
   (bis zu 2,9 h am Tag, aber jede Tageszeit unter 1 h).
5. **„Im Sommer auch später, bis etwa 20 Uhr“**, wenn der Satz davor den
   Nachmittag nicht nennt – sonst stünde „Sonne nur morgens“ neben „Sonne
   bis etwa 20 Uhr“ (seit 9.6 „letzte Sonne gegen 20 Uhr“).
6. **„Liegt unter: Walnuss ›“**, „Liegt an: Hecke ›“ (statt „Liegt in“); auf
   noch offener Fläche kein Knopf. Nennt der Knopf den Baum, entfällt „Unter
   einer Baumkrone“.
7. **Bei einem Baum heißt die Zeile „Sonne darunter“** – gerechnet ist der
   Boden unter der Krone (Festlegung H).
8. **„Unter der Krone von „Walnuss“ …“** statt „der Walnuss“: Den Namen gibt
   die Nutzerin; ob „der Walnuss“ oder „des Apfelbaums“, weiß Grünriss
   nicht. Ab 25 % der Fläche „Zum Teil unter …“, ab 75 % „Unter …“, nur bei
   Beet und Rasen.
9. **Hinweise zu Rasen und Tomaten** nur im Zeitraum, mit dem der Plan
   aufgeht (die Regeln meinen das Gartenjahr; im „Herbst“ widersprächen sie
   der Zeile darüber); Rasen ab 15 % der Fläche.
10. **Steckbrief endet mit „Klarer Tag gerechnet · Höhen: Stand …“**
    (Festlegung J: überall).
11. **Gebäude ohne Höhe:** „Garage … ihr Schatten“; mehrere in einem Satz
    („12 Gebäude fehlen …“) – in einem Neubaugebiet sind es viele.
12. **Boden:** „Im Winter … steht es höher“ nur, wo der Satz den Winter
    nicht schon nennt; Stufe „2A“ (etwa 0,6–1 m); „bei der Stadt fragen“
    auch bei „bedingt geeignet“ (Risiko „Rechtsauskunft“); dass Rasen und
    Gemüse nur einen Teil des Wassers erreichen, nur bei passender Tiefe.
    Liegt nebenan dieselbe Bodenart: „lehmiger Sand mit höherem
    Grundwasser“ bzw. „mehr Staunässe“ statt derselben Worte noch einmal.
    Altlasten in du-Form.
13. **Dazu gekommen:** Texte für „kein Eintrag“ an der Mitte, unlesbare
    Antwort, ohne Netz, „Bodenkarte wird geladen …“, die Karte ohne
    Bodenkarte (F4 c); ein Satz zu den Übergängen bei der Fingerprobe.

**`boden.js`, zusätzlich zu 2.6:** `STANDARD.karteZeigen` (F4: `false` =
keine Anfrage, nur die Anleitung), `nachbarPunkte` (auch für P9),
`istWeissflaeche`, Grund `"kein-grundstueck"`. `holeBoden` ist fertig bis
auf den Leser: Es nimmt `leseAuskunft`, das bis S9 nur seine Schnittstelle
beschreibt und „antwort“ meldet. Scheitert die Mitte, brechen die anderen
Anfragen ab; scheitert ein Nachbar, steht dort `null`. `ebenen` und
`infoFormat` sind `null` bis P7 (die Anfrage meldet es).
Grabbarkeit, Verdichtung und schutzwürdig stehen wörtlich da, bis die Namen
der Klassen gelesen sind; ihre Sätze liegen bereit.

**Gemessen** (Geist, wie in der Skizze): Jede Zeile der Karte „Stelle“ passt
am iPhone SE in 280 px, die breiteste ist „Sonne morgens und nachmittags,
nicht mittags“ mit 278 px; nur „… · im Hochsommer sonnig“ braucht dort die
eigene Zeile (348 px). `boden.js` allein ist gebündelt 7 KB groß,
`standorttexte.js` 27 KB (ohne die Bausteine, die die App schon geladen hat).

**Geprüft:** 213 + 136 Prüfungen (seit 9.8: 254 + 156); 167 Gegenproben (je
eine Regel zurückgenommen) alle rot; jede der 423 Zeichenketten beider
Dateien einzeln verfälscht – unbemerkt bleiben nur Meldungen für Entwickler.
„Stufe und Stunden widersprechen sich nie“: an 1.811 Stundenzahlen (auch
direkt an den Grenzen) und an 30.000 erfundenen Flächen, mit drei und mit
vier Stufen; der Monatssatz an allen 6.561 Bändern hin und zurück.

**Vor S9 zu prüfen** (im Code so markiert, bei `npm test` als „HINWEIS
(offen)“): alle Tabellen in Abschnitt 5 von `boden.js` (KA5-Gruppen,
nFK-Klassen, Grundwasser- und Staunässestufen, Feuchte, Versickerung), die
Form der Weißfläche, die Tiefen des Grundwassers, die Dauer der Staunässe
(bei „Haftnässe“ staut sich nichts über einer Schicht), Wurzeltiefen,
Fingerprobe, Wortlaut der Quellenangabe.

**Noch ohne Text** (nicht in 2.5, fällt erst in S7a/S8 an): was die Karte
„Stelle“ sagt, solange „Schatten um … Uhr“ gezeigt wird, und der
Vorlesetext für das Blatt im Thema Sonne.

### 9.6 Zusammenführen von S1–S4 und S5

- **Werte nur noch an einer Stelle:** `standorttexte.js` holt `STANDARD` aus
  `sonne.js` und `sonnenkarte.js`. Der Test prüft, dass kein Wert
  überschrieben ist.
- **Zwei Sätze nach den Messungen** aus 9.2 und 9.4:

  | zuerst (2.5) | jetzt | Grund |
  |---|---|---|
  | „… die Stunden sind ungenauer (im Mittel etwa 10 Minuten).“ | „… die Stunden liegen oft etwa eine halbe Stunde daneben, meist zu schattig.“ | gemessen 32–40 min, fast immer zu wenig Sonne |
  | „Im Sommer Sonne bis etwa 20 Uhr“ | „Im Sommer letzte Sonne gegen 20 Uhr“ | klang nach Sonne ohne Pause; an 20–42 % der Stellen liegt nachmittags mehr als eine Stunde Schatten dazwischen |

  „Im Sommer auch später, bis etwa 20 Uhr“ bleibt für Stellen, an denen der
  Satz davor den Nachmittag nicht nennt; mit „letzte Sonne“ wäre dieser Satz
  am iPhone SE zu breit (309 statt 280 px). Der neue Satz ist mit „20:30 Uhr“
  265 px breit.
- **„nicht-erreichbar“** aus `hoehen.js` hat denselben Satz wie
  „keine-hoehen“ – vorher hätte es „bitte die Seite neu laden“ geheißen,
  obwohl nur der Dienst nicht antwortet. (Seit 9.8 hat „keine-hoehen“ einen
  eigenen: Das Bild kam an, aber es fehlen zu viele Höhen.)
- **Geprüft an echten Ergebnissen** (neuer Abschnitt 12 in
  `tests/standorttexte.test.mjs`): fünf künstliche Gärten und der Block in
  Coesfeld, vom Höhenbild bis zum Satz. 23.692 Karten „Stelle“ (jede dritte
  Stelle, jeder Zeitraum) und 1.376 Steckbriefe: Stufe, Zahl, andere Lesart,
  letzte Sonne, Band und Hinweise stimmen, kein Text ist länger als
  ausgemessen. Dazu jeder Hinweis und jeder Fehler, den die Rechnung liefern
  kann, ausgelöst statt erfunden. 30 Gegenproben (eine Seite nennt etwas
  anders oder in einer anderen Einheit), alle rot.

### 9.7 S6 – Hol-Seite `public/standort-holen.html` (nicht veröffentlicht)

Eine einzelne Datei (558 KB), wie die Hol-Seite von Schritt 4 aus den
Bausteinen der App gebündelt. Auf die Live-Adresse kommt sie erst nach F6;
der Sicherungszweig veröffentlicht nichts.

- **Was sie tut:** P1–P13, P17 und P18 in 25 Einträgen, zuerst P6 – 83
  bis 84 Anfragen, höchstens fünf zugleich, geschätzt 3 MB. Die Nutzerin sieht
  „Proben starten“, eine Liste mit Fortschritt (✓ da, – geht nicht, ✗
  fehlt), „Abbrechen“, „Schon sichern, was da ist“ und am Ende „Datei
  sichern“ (PDF, daneben eine Textdatei), „Nochmal versuchen“ (fragt nur,
  was fehlt) und „Mit Mobilfunk wiederholen“ (P17, 12 Anfragen). Der
  Bildschirm bleibt wach; gespeichert und hochgeladen wird nichts. Wechseln
  die Knöpfe, nehmen sie eine halbe Sekunde keinen Tipp an: Ein Doppeltipp
  auf „Abbrechen“ träfe sonst „Nochmal versuchen“.
- **Anfragen wie die App:** Höhen, Gebäude und Boden fragen die Bausteine
  selbst (`ladeHoehen`, `holeGebaeude`, `bodenAdresse`; je Ort Mitte und
  vier Nachbarpunkte zugleich). Beim ersten Mal gelten die Zeitgrenzen der
  App, danach längere; ab dem zweiten Versuch geht es am Zwischenspeicher
  des Browsers vorbei.
- **„Darf der Browser lesen?“ (P6):** Scheitert eine Anfrage sofort, fragt
  die Seite einmal „ohne Freigabe“ nach. Antwortet der Dienst dann, fehlt
  die Freigabe – das prüft sie am Ende der Runde noch einmal und schreibt
  es als Ergebnis auf. Eine Fehlerseite ohne Freigabe sieht im Browser
  genauso aus; darum vor der Entscheidung zu F4 an einem anderen Tag noch
  einmal probieren.
- **Die Datei:** jede Antwort als eigener Anhang, Byte für Byte – nur
  Straßen (`lagebeztxt`), Gebäudenamen (`name`), Ansprechpartner und
  E-Mail-Adressen sind geleert, und der Bericht nennt, wie oft. Dazu
  `bericht.json` (je Anfrage Status, Art, Größe, Dauer, lesbar; je Eintrag
  das Ergebnis; Gerät und Browser) und `sonne-ergebnis.json` (die Stunden,
  die das iPhone für Flurstück 13 gerechnet hat).

**Anders als in `proben.md`:**

| dort | gebaut | Grund |
|---|---|---|
| P2: 500 m um die Mitte des Blocks | Rahmen verschoben | vier Ecken in vier Kacheln des Landes (1 km), sonst fragte P3 fünfmal dasselbe; P1 liegt ganz darin |
| P3: vier andere Orte | neun | geflogen wird, was an der Reihe ist; eine Antwort hat nur 1 KB |
| P7–P9: alle Ebenen, `FEATURE_COUNT` offen | bis zu 50 Einträge je Antwort (die App fragt 5) | mit allen Ebenen auf einmal ginge sonst etwas verloren |
| P17: ganzes P7 (1) | nur die Frage der App (Mitte und vier Nachbarn) | die Dauer der App zählt; etwa 1 MB statt 0,5 MB |
| P18: 40 × 40 m | 240 m (Friedhofsmauer in Bonn) und 200 m (Lärmschutzwand in Troisdorf) | die Lage ist nur auf 50–100 m bekannt |
| rund 70 Anfragen | 83–84 | die Punkte oben |

- **Orte:** aus Breite und Länge bekannter Stellen umgerechnet, ohne Karte
  und ohne Netz (Liste oben in der Seitenlogik). Vor dem Veröffentlichen
  einmal auf der Karte ansehen – vor allem die zwei Orte von P18. Die Seite
  und die PDF sagen offen, dass auch ein Wohnblock in Coesfeld dabei ist
  (der Prüf-Ort seit Schritt 2, ohne Adressen und Namen).
- **Was als beantwortet gilt:** nur, was der Dienst wirklich gesagt hat –
  auch „gibt es nicht“ oder eine Fehlermeldung zu genau dieser Frage. Weist
  er gerade ab (Nummer 403, 408, 429, ab 500) oder kommt eine Seite für
  Menschen („Wartungsarbeiten“, auch mit Status 200), steht ein ✗ da, und
  „Nochmal versuchen“ fragt wieder – beim Boden, beim Kataster, beim
  Geländemodell und auch, wenn nur das feine Höhenbild fehlt und das grobe
  kam. „Nur grob“ ist ein Ergebnis, wenn der Dienst den Farbstil der App
  ablehnt oder nicht beachtet. Unbemerkt bliebe nur eine Störseite auf die
  Frage in der Form HTML, in der keines der üblichen Worte steht („Wartung“,
  „nicht erreichbar“ …).
- **Ausfälle:** Bleibt ein Dienst zweimal stumm oder schickt er zweimal
  Unlesbares, fragt die Seite ihn in dieser Runde nicht weiter; kam nach
  sieben Einträgen gar nichts an, hört sie auf. Fehlt überall die Freigabe,
  sagt sie das – nicht „kein Internet“ – und bittet trotzdem um die Datei.
  Lässt sich die Datei am Ende nicht packen, bietet sie den letzten
  Zwischenstand an, und „Nochmal versuchen“ packt neu; fällt nur die
  Textdatei aus, gibt es die PDF trotzdem.
- **Angenommen:** die Adressen des Geländemodells (P12). Gibt es sie so
  nicht, steht genau das im Ergebnis.
- **Lizenzen:** Die Seite nimmt dieselben Paketdateien wie die App und
  trägt deren Merkzeilen; `public/lizenzen.txt` bleibt gleich
  (`--pruefen`: aktuell). Der Vermerk zur Bodenkarte nennt Anbieter,
  Datensatz, Lizenz und wo ihr Text steht, in der Fußzeile und in der PDF –
  mit Absicht ohne Link: Ein Tipp darauf verließe die Seite, und sie merkt
  sich nichts.

**Geprüft** (Playwright, nachgestellte Dienste, Rechner und
iPhone-Kennung, hoch und quer, keine echte Anfrage):

- `test-lokal.mjs`: 402 Prüfungen (vor 9.8: 237) – alles kommt an; ein
  Dienst fehlt, ist langsam, ohne Freigabe, weist ab, schickt Fehlermeldungen
  oder „Wartungsarbeiten“ mit Status 200; Abbrechen, Doppeltipps, „Nochmal
  versuchen“, kein Netz; das Packen scheitert; Teilen erlaubt, abgebrochen,
  verboten; nichts Fremdes gefragt, nichts gespeichert.
- `test-auspacken.mjs`: 15 Prüfungen – beschädigte Dateien und
  durchgerutschte Adressen fallen auf.
- 102 Gegenproben (vor 9.8: 67), alle rot (fünf erst, nachdem die Prüfung
  schärfer war: Breite am Handy, „Abbrechen“ bei hängender Anfrage, eine
  fremde Fehlerseite statt des feinen Höhenbilds, „zu viele Fragen“ zu einer
  einzelnen Form, die Nachprüfung am Ende der Runde).
- **P5 nachgerechnet:** Das Ergebnis der Seite weicht von Node höchstens
  0,0004 h ab (3.258 Zellen). Rechenzeit in Chromium auf der ausgelasteten
  Maschine: Garten 0,2–0,3 s (Node 0,15 s), sehr groß 1,5–1,9 s, der
  größte 8–11 s – unter den Sollwerten für das iPhone (0,8 / 3 / 13 s).
  Wie schnell das iPhone wirklich ist, zeigt erst P5.
- **Nicht geprüft:** Safari selbst (hier gibt es nur Chromium). Packen,
  Teilen und Wachhalten sind dieselben Mittel wie bei der Hol-Seite von
  Schritt 4.

**Werkzeuge** (nur in der Werkstatt der Sitzung, `werkstatt5/hol/`):
`erzeugen.mjs` baut die Seite aus `quelle/`; `auspacken.py DATEI ZIEL`
packt aus, prüft Prüfsummen und Datenschutz, zählt die Höhenbilder nach
und druckt die Übersicht; `nachrechnen.mjs ZIEL` rechnet P5 nach;
`test-lokal.mjs`, `gegenproben-seite.mjs`, `test-auspacken.mjs`.

### 9.8 Funde der Prüfung nach dem Bau

Zwei Prüfungen (Rechnen; Texte, Boden und Hol-Seite) fanden nach dem Bau 23
Stellen. Alle ließen sich nachstellen, alle sind behoben – jede mit einer
eigenen Prüfung, die rot wird, sobald man die Änderung zurücknimmt.

**Rechnen** (`sonnenkarte.js`; „Ø“ ist, wie weit der Plan im Gartenjahr
danebenlag):

| Was | vorher | jetzt |
|---|---|---|
| Neuer oder geplanter Bau | Galt als „im Höhenmodell“, sobald dort eine einzige Zelle 1,5 m hoch war – ein Strauch, ein Auto auf dem Bauplatz, die Dachkante nebenan genügte. Er warf dann fast keinen Schatten, und niemand sagte es. | Fehlt, wenn es nicht einmal zur Hälfte so hoch ist (`fehltImHoehenmodellAnteil`); was höher hineinragt, bleibt. Carport an der Hauswand Ø 0,8 statt 14 min, Anbau 1,4 statt 33 min. (In Coesfeld sind echte Gebäude zu 98–100 % hoch.) |
| Rand von Kronen und Glas | Der letzte Ausläufer unter 1 m blieb als niedrige Mauer um den Schatten stehen. | Direkt an der Krone oder am Glas gilt er als Boden. Unter einem 5-m-Obstbaum Ø 15 statt 120 min; im gedrehten Gewächshaus 13,5 h (wahr) statt 10,6–11,6 h. |
| Lücken in den Höhen, etwa an der Landesgrenze | Sahen aus wie Rasen ohne jeden Schatten; einen Fehler gab es nur, wenn gar nichts da war. | Ab der Hälfte des Grundstücks `"keine-hoehen"`; ab 3 × 3 Zellen der Hinweis `"hoehen-luecke"`, und im Garten bekommt die Stelle keine Stufe. |
| Hohe Hecke, die einen Baum berührt | Galt mit ihm als eine Krone (Garten Ø 34–37 min). | Wird getrennt, wenn sie mindestens 5 m lang und höchstens 6,5 m hoch ist (`heckeAmBaumAbM`): Ø 4–5 min. |
| Hecke neben dem Gewächshaus | Bis 1 m daneben gelöscht, auch eine aus dem Plan (Ø 32 min). | Nur noch 0,5 m, nie eine aus dem Plan (Ø 5 bzw. 2 min). |
| Zwei Regeln, deren Änderung kein Test bemerkte | Glätten nimmt die häufigste Stufe rundherum; Hecke ab dreimal so lang wie breit. | Eigene Prüfungen. |

**Wie genau ist der Plan bei unscharfen Höhen?** Die Ø 5 min aus 9.4 gelten
für Höhen genau aus der Mitte jeder Zelle. Ein echtes Höhenmodell mittelt über
die Zelle und verwischt Kanten. Dieselben zwölf Gärten:

| Höhe je Zelle | Ø daneben | vorher | Richtung | andere Stufe | vorher |
|---|---|---|---|---|---|
| genau in der Mitte | 5,1 min | 5,1 | −1 min | 1,7 % | 1,7 % |
| Mittel über die Zelle | 13,4 min | 15,4 | +5 min | 3,1 % | 3,4 % |
| dazu 0,25 m verwischt | 20,1 min | 24,4 | +12 min | 4,2 % | 5,2 % |
| dazu 0,5 m verwischt | 33,8 min | 41,3 | +22 min | 6,3 % | 8,1 % |

Am meisten macht es gleich hinter schmalen Hecken aus: Eine 1 m breite Hecke
ist im Mittel über die Zelle zu niedrig, bis 2,5 m dahinter zeigt der Plan 26
bis 48 min zu viel Sonne, mit verwischten Höhen 1 bis 2,5 Stunden. Wie unscharf
das echte Höhenmodell ist, zeigen P1 und P18. Der Test hat für die ersten drei
Zeilen eigene Sollwerte (4.3).

**Texte und Boden** (`standorttexte.js`, `boden.js`, `sonne.js`):

| Was | vorher | jetzt |
|---|---|---|
| Kataster nicht erreichbar | „Unter Bäumen … eher zu viel Schatten“ – in Coesfeld fehlen dort fast 2 Stunden, im Frühling fast 4, auch daneben noch Sonne. | Der Hinweis nennt „unter und neben Bäumen“, den Frühling und dass Häuser, die nicht eingezeichnet sind, als schattige Fläche erscheinen; „Gebäude: keine Angabe.“ entfällt dann. |
| Neue Bäume und Hecken im Plan | Werfen keinen Schatten – und der Steckbrief sagte „Sonne darunter: sonnig – rund 14 Stunden“. | Hinweis `"neue-pflanzen"`; der Steckbrief sagt „Sonne“ und dass der Schatten nicht mitgerechnet ist. Neu ist, was auf weniger als einem Drittel seiner Zellen 1 m hoch ist: an 74 Bäumen in Coesfeld kein Fehlalarm, auch 1 m daneben oder anderthalbmal so breit eingezeichnet; neue zu rund 90 % erkannt. |
| „meist sonnig“ im Steckbrief | Widersprach auf 194 von 11.894 gerechneten Flächen dem Band „Übers Jahr“. | „meist“ und die andere Lesart nur, wenn auch das Mittel dort liegt: kein Widerspruch mehr. |
| Sand mit hohem Grundwasser | „trocknet schnell aus“, „Öfter gießen“ neben „ein feuchter bis nasser Boden“. | Eigene Sätze für nassen Boden (`satzNass`); unter 5.040 möglichen Karten keine mehr, die sich widerspricht. |
| Einordnen des Bodens | Riet oder verschwieg: „zu hohe Durchlässigkeit“ galt als zu langsam, „Lockergestein“ als Fels, „nass“ als feucht, Staunässe als Grundwasser; eine unbekannte Bodenart nebenan fehlte. | Enge Muster, sonst wörtlich; „nass“ hat seinen Satz; „zum Versickern ungeeignet“ statt „versickert schlecht“. |
| Format in der Adresse | Der Dienst las „application/geo+json“ als „geo json“. | Verschlüsselt. |
| Höhen ohne Laub | „Frühjahrsflug (Okt. 2025)“. | Hinweis `"ohne-laub"`, außerhalb derselben Laubzeit wie in der Rechnung. |
| Flache Sonne | Dass Sonne unter 5° nicht zählt, stand nirgends (im Mittel fehlen gut 80 min je Tag). | Satz in der Legende. |
| Umlaute | Aus „mäßig trocken“ in ISO-8859-1 wurde Unlesbares. | `holeBoden` liest beide Schriften. |

**Hol-Seite:** sieben Stellen – was der Dienst gerade abweist, galt als
beantwortet (feines Höhenbild, Boden, Kataster, Geländemodell); scheiterte das
Packen, war auch der Zwischenstand weg; ein Doppeltipp auf „Abbrechen“ begann
von vorn; fünf missverständliche Meldungen; „nur öffentliche Orte“ verschwieg
den Wohnblock; der Lizenzvermerk war unvollständig. 9.7 beschreibt den Stand
danach.

**Bekannte Grenzen** (dazu, gemessen):

- Eine Hecke an einem Baum, dessen Krone selbst schmaler als 3,5 m ist (6–7 m
  hoch), lässt sich an der Form nicht trennen: Unter dem Baum fehlen gut 4
  Stunden Sonne, im ganzen Garten Ø 8–10 min. Zeichnet man die Hecke ein, sind
  es Ø 3–4 min.
- Ein neuer Anbau, der mit dem alten Haus als eine Fläche gezeichnet ist, gilt
  als vorhanden, wenn das Haus mehr als die Hälfte ausmacht. Als eigene Fläche
  gezeichnet, wird er erkannt.
- Bei sehr unscharfen Höhen (0,4–0,5 m verwischt) gelten Schuppen bis etwa
  2,5 × 2,5 m oft als fehlend und bekommen 2,5 m Höhe.
- Kommen nur die groben Höhenklassen, sind Lücken nicht zu erkennen („keine
  Daten“ und „flach“ sind dort beide durchsichtig).

**Beim Einbau zu beachten:**

- `neuePflanzen(raster, planObjekte)` bei jeder Anzeige an die Hinweise
  hängen: Ein neuer Baum ändert den `ergebnisSchluessel` nicht, das Raster
  bleibt dasselbe.
- In einer Lücke gibt es keine Stunden: `stelle` ergibt `null` wie in einem
  Gebäude (es geht keine Karte auf), ebenso `objektSonne` für ein Beet, das
  ganz darin liegt. Warum die Stelle keine Farbe hat, sagt der Hinweis in der
  Legende.
- `objektSonne(…).neu` steuert den Steckbrief; `LEGENDE.stunden` ist jetzt eine
  Funktion (sie nennt die flache Sonne nur, wenn `minHoehe` über 0 liegt).
- Ein Gebäude in einer Lücke bekommt eine angenommene Höhe, auch wenn es alt
  ist: Der Hinweis dazu sagt „(wohl neu gebaut)“.
- Den Vermerk zur Bodenkarte auch in der App mit einem Verweis auf den
  Lizenztext.

**Geprüft:** `sonnenkarte` 164, `standorttexte` 254, `boden` 156, `sonne` 33
Prüfungen; 67 neue Gegenproben für die Bausteine, alle rot. Die Rechenzeit von
`bereiteRaster` stieg (die Hecken an Bäumen): übliche Gärten 39 → 41 ms, 170 ×
170 m 55 → 72 ms, 380 × 380 m 0,15 → 0,21 s, ein geschlossener Wald dieser
Größe 0,23 → 0,73 s.

---

## 10 Quellen

- Recherchen (Werkstatt, nicht im Projekt): `werkstatt5/sonne/versuche/`
  (Sonnenstand, Verfahren, Einflüsse, Siedlung, Schattenprobe, Zeit),
  `werkstatt5/boden/notizen.txt`, `werkstatt5/nutzen-darstellung/`
  (Rechnung, Farben, Skizze), `werkstatt5/einbau/` (Rechenzeit an echten
  Höhen, Rand, Kette bis zu den Umrissen, gleiche Höhen in zwei
  Rahmen); eigener Versuch `werkstatt5/entwurf/`; Prüfungen
  `werkstatt5/pruefung-rechnen/`, `werkstatt5/pruefung-nutzen/`;
  Nachmessungen `werkstatt5/einarbeitung/`.
- Code (nur gelesen): `src/hoehen.js` (`ladeHoehen`, `rahmenUm`,
  `MAX_SEITE_ZELLEN`, Stufen, `leseStand`), `src/bestand.js`
  (`holeGebaeude`, `leseGebaeude` – je Außenring ein Eintrag –,
  `COUNT=500`), `src/luftbild.js` (`infoAdresse`), `src/main.js`
  (`zeigePlanFuer`), `src/plandaten.js` (`nordWinkelAn`, `steckbriefVon`,
  `STANDARD`), `src/planblatt.js` (`PLAN_TYPEN`, `malPapier`),
  `src/planansicht.js` (`ETIKETT_TREFFER_PX`, `oeffnePlan`),
  `src/typen.js` (Gewächshaus in „bebaut“), `src/erkennung.js`
  (Heckenregel), `tests/planblatt.test.mjs` (Z12),
  `tests/hoehen-nachbau.cjs`; Schritt 4: `src/analysebild.js`
  (`neueAblage`), `src/umriss.js`, `src/gaerten.js` (Format 6),
  `tests/daten/luftbild/*-gebaeude.xml` auf `arbeit-schritt4-einbau`.
- NOAA Solar Calculation: https://gml.noaa.gov/grad/solcalc/calcdetails.html,
  https://gml.noaa.gov/grad/solcalc/solareqns.PDF
- NREL SPA (Prüffall): https://midcdmz.nrel.gov/spa
- astronomy-engine (MIT, Bezug): https://www.npmjs.com/package/astronomy-engine
- UMEP Schattenrechner (Durchlässigkeit 3 %, Stammraum 25 %, Takt 30 min):
  https://github.com/UMEP-dev/UMEP-processing/blob/main/processor/shadow_generator_algorithm.py
- SOLWEIG (Laub Tag 97–300, `LEAF_START`/`LEAF_END`):
  https://github.com/UMEP-dev/UMEP-processing/blob/main/processor/solweig_algorithm.py
- Konarska u. a. 2014, Theor Appl Climatol 117:363–376 (Abstract):
  https://peeref.com/zh/works/15950991
- Lindberg & Grimmond 2011: https://link.springer.com/doi/10.1007/s00704-010-0382-8
- Phänologie (DWD-Mittel): https://www.wetterdienst.de/Deutschlandwetter/Thema_des_Tages/5363/phaenologie-und-temperatursummen
- Modul-Worker in Safari: https://caniuse.com/mdn-api_worker_worker_ecmascript_modules
- Übertragene Puffer sind beim Absender danach leer („detached“):
  https://html.spec.whatwg.org/multipage/structured-data.html#transferable-objects
- Stufen für Gärtner: https://www.rhs.org.uk/garden-design/shade-gardening
  („at midsummer“, laut Suchauszug – die Seite war aus der
  Arbeitsumgebung nicht abrufbar), https://extension.psu.edu/planting-in-sun-or-shade,
  https://chicagobotanic.org/plant-information/sunlight-hours
- Halbschatten in deutschen Ratgebern (Spannen „bis etwa 4 h“, „3 bis 6 h“,
  „4 bis 6 h“; Mittagssonne 11–15 Uhr meiden; laut Suchauszügen):
  https://www.gartenjournal.net/halbschatten,
  https://utopia.de/ratgeber/halbschatten-was-bedeutet-das-fuer-garten-und-zimmerpflanzen_319108/,
  https://www.obi.at/magazin/garten/gartengestaltung/halbschatten-und-schattenpflanzen,
  https://www.oekotest.de/bauen-wohnen/Schattige-Beete-Welche-Blumen-und-Kraeuter-darin-gut-wachsen_14673_1.html,
  https://www.selbst.de/balkonpflanzen-halbschattig-57808.html
- Rasen und Gemüse (Recherche „Nutzen“): https://almanac.com/shade-garden-and-plant-shade-definitions,
  https://fieldreport.caes.uga.edu/publications/C1032-4/drawing-a-landscape-plan-site-analysis
- Bildflug NRW (2-Jahres-Turnus, Frühjahrs- und Sommerbefliegung im
  Wechsel): https://www.bezreg-koeln.nrw.de/system/files/media/document/file/geobasis_lusat_konzept_bildflug-kooperation_in_nrw.pdf,
  https://www.bezreg-koeln.nrw.de/system/files/media/document/file/geobasis_lusat_infoveranstaltung_bildfluege_in_nrw.pdf;
  bDOM als Entzerrungsgrundlage: https://www.bezreg-koeln.nrw.de/system/files/media/document/file/geobasis_lusat_hist_dop_nutzerinfo_hist_dop_faq.pdf;
  bDOM50 im 2-Jahres-Turnus fortgeführt (Metadaten):
  https://ckan.open.nrw.de/dataset/7b5646e2-82cf-47ec-ba5f-91b2e1bb86be
- IS BK 50, WMS (open.nrw):
  https://ckan.open.nrw.de/dataset/is-bk-50-bodenkarte-von-nrw-1-50-000-datensatz-geo-nrw/resource/33c4e9ff-dc44-4f38-95c0-8f4ecda425f9
- GDI-DE-Metadaten des WMS: https://gdk.gdi-de.org/geonetwork/srv/api/records/3E7CC528-6560-4BBE-AAB0-7DE2417EF993
- Ebenen laut Spatineo: https://directory.spatineo.com/service/1369/
- BK50 Leseprobe (Mindestfläche): https://www.gd.nrw.de/wms_html/bk50_wms/pdf/BK50_Liesmich_Leseprobe.pdf
- Klassen der BK50 (Auszüge): https://www.gd.nrw.de/wms_html/bk50_wms/pdf/NFK.pdf,
  https://www.gd.nrw.de/wms_html/ISBK50/HTML/gws.htm,
  https://www.gd.nrw.de/wms_html/ISBK50/HTML/sws.htm,
  https://www.gd.nrw.de/wms_html/ISBK50/HTML/feu.htm,
  https://www.gd.nrw.de/wms_html/ISBK50/HTML/sic.htm,
  https://www.gd.nrw.de/wms_html/bk50_wms/pdf/EIN.pdf
- Lizenz dl-de/by-2-0: https://www.govdata.de/dl-de/by-2-0
- LUFA NRW, Hausgarten 2026: https://www.landwirtschaftskammer.de/lufa/auftragsformulare/boden/auftrag-hausgarten.pdf
- Fingerprobe (LfL Bayern): https://www.lfl.bayern.de/mam/cms07/zentrale_analytik/dateien/fingerprobe.pdf
- WCS Geobasis NRW (Anleitung): https://www.bezreg-koeln.nrw.de/system/files/media/document/file/geobasis_webdienste_anleitung_wcs.pdf
- DGM-Dienste im Katalog („WCS NW Geländeneigung“ u. a., nur über die
  Websuche gesehen): https://ckan.open.nrw.de/tl/dataset/digitales-gelandemodell-rasterweite-1-m-geotiff-geo-nrw/resource/27829bfd-eb4d-445b-9c8a-a4e06e47db4b
- Winterhärtezonen: https://data.4tu.nl/datasets/ea47df39-c6b0-4d43-9db7-f82454f3383f/1
