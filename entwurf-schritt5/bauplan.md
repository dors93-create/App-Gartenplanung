# Bauplan Schritt 5 – Sonnenkarte und Boden

Stand 25.12.2026 · Vorbereitung, noch kein Einbau · Grundlage: `CLAUDE.md`
und der Live-Stand (feb7390, Fahrplan-Schritte 1–3 live), der Einbau von
Schritt 4 (Zweig `arbeit-schritt4-einbau`, Format 6), die vier Recherchen
in `werkstatt5/` (Sonne, Boden, Nutzen und Darstellung, Einbau) und ein
eigener Rechenversuch (`werkstatt5/entwurf/`, Ergebnis in Abschnitt 8).
Für die Nutzerin: `entwurf.md` und `fragen.md`; für ihr iPhone:
`proben.md`.

---

## 0 Kurz gesagt

- **Was:** In „Plan ansehen“ ein Umschalter **Bestand · Sonne · Boden**.
  - **Sonne:** Für jede 0,5-m-Zelle des Grundstücks die Stunden direkter
    Sonne an einem klaren Tag, gemittelt über einen Zeitraum (beim Öffnen
    das **Gartenjahr** April–September; dazu Frühling, Sommer, Herbst), in
    drei Stufen **sonnig ≥ 6 h · halbschattig 3–6 h · schattig < 3 h**.
    Ein Tipp gibt die Karte „Stelle“, ein Tipp auf ein Etikett den
    Steckbrief mit „Sonne“, „Übers Jahr“ (Band März–Oktober) und
    „Tageszeit“. Am Nordpfeil der Sonnenbogen. Wahlweise Schatten um 10,
    13 und 16 Uhr (F6).
  - **Boden:** eine Karte „Boden der Gegend“ aus der Bodenkarte NRW
    1 : 50.000 (IS BK 50, GetFeatureInfo), in Alltagssprache, mit dem
    Satz zu ihren Grenzen, der Anleitung zur Fingerprobe und dem
    Quellenvermerk nach dl-de/by-2-0. Keine eingefärbte Bodenfläche.
- **Woraus:** nDOM wie in Schritt 2, aber mit **60 m Rand**
  (`ladeHoehen(…, { rand: 60 })`); Gebäude des Katasters mit demselben Rand
  (`holeGebaeude(…, { rand: 60 })`), damit Dächer keine Kronen sind;
  Sonnenstand nach NOAA (eigene Formeln); Schatten mit dem
  Streifenverfahren **B2** (Kronen ab 3 m mit 25 % Stammraum, Licht durch
  Laub 3 %, kahl 50 %), **nur auf den Linien durchs Grundstück**;
  **16 Stichtage** (8. und 23. jedes Monats März–Oktober), 15-min-Takt,
  Sonne ab 5°, Azimut um die **Nordabweichung** des Messnetzes gedreht.
- **Rechenzeit (gemessen, Node):** üblicher Garten mit 60 m Rand 0,20 s,
  100 × 100 m 0,91 s – am iPhone geschätzt 0,3 s bzw. 1,2 s, im Web Worker.
- **Gespeichert wird nichts** (Empfehlung T1): Die Planansicht bleibt „nur
  zum Ansehen“, das Speicherformat bleibt bei 6 (Schritt 4). Sonne und
  Boden werden je Sitzung gerechnet bzw. geholt und im Arbeitsspeicher
  gemerkt.
- **Jetzt:** nur neue Dateien **S1–S6** (Rechnen, Texte, Tests, die Datei
  der Hol-Seite) – ohne jede Anfrage an Dienste des Landes. **Später:**
  Einbau **S7–S10**, erst nach dem Einbau von Schritt 4 (beide ändern
  `editor.js`, `main.js`, `plandaten.js`; die Umrisse der Stufen brauchen
  `src/umriss.js` aus Schritt 4). **Danach:** Proben am iPhone (S11),
  Probegarten (S12), Veröffentlichen (S13).
- Alle einstellbaren Werte stehen in `STANDARD` der jeweiligen Datei,
  jeder mit Grund im Kommentar.

---

## 1 Entscheidungen

### 1.1 Fragen an die Nutzerin (offen – `fragen.md`)

| | Frage | Empfehlung | Folge im Bau (Empfehlung) | Folge der anderen Antworten |
|---|---|---|---|---|
| F1 | Wo zuerst? | in „Plan ansehen“ (Sonnenplan und Steckbrief) | S7–S8 in `planblatt.js`, `plandaten.js`, `planansicht.js`; der Editor bleibt unverändert | b/c: Schicht im Editor (Knopf in der Luftbild-Zeile, Luftbild entsättigt über `raster-saturation`, Stufen als eigene MapLibre-Quelle, Regeln mit Sommerbild, Prüfung und Teil B aus Schritt 4) – braucht einen eigenen Entwurf, erst nach der Überarbeitung der Handy-Bedienung |
| F2 | Zeitraum zuerst? | Gartenjahr April–September, dazu Frühling, Sommer, Herbst | `STANDARD.zeitraeume`, `zeitraumBeimOeffnen: "gartenjahr"` | b: nur „sommer“; c: acht Monatsknöpfe (Platz am iPhone SE messen, eher Wischleiste) |
| F3 | Stufen? | drei, 6 h / 3 h | `STANDARD.stufen` mit `abH` 6 / 3 / 0 (2.4) | b: vier Stufen 6 / 4 / 2 h – eine vierte Datenfarbe, Palette neu prüfen (Z12 und Abschnitt 8.6) |
| F4 | Laubbäume im Frühling? | kahl bis 30.04., ab 01.05. belaubt | `STANDARD.laub = { ab: [5, 1], bis: [10, 31], tauBelaubt: 0.03, tauKahl: 0.5 }` | b: `tauKahl: 0.03` (immer belaubt); gemessen: Frühling Ø 91 min, 44 % andere Stufe (8.4) |
| F5 | Bodenkarte zeigen? | ja, „Boden der Gegend“ + Fingerprobe; eigene Probe später | `boden.js` liest nur, nichts wird gespeichert | b: Format 7 (`standort.boden.eigene`), Formular, Speicherweg über den Öffner der Planansicht (Editor bzw. Liste – sonst zwei Schreiber); c: kein Dienst, nur Anleitung (Proben P6–P11 entfallen) |
| F6 | Schatten zu Uhrzeiten? | ja, 10 · 13 · 16 Uhr, heute (Nov.–Feb.: 15.03.) | `STANDARD.uhrzeiten = [10, 13, 16]`; je Knopf ein Sonnenstand im Worker | b: entfällt; c: Schieber (eigener Entwurf, nicht empfohlen) |

### 1.2 Offene technische Entscheidungen (mit Empfehlung)

- **T1 – Ergebnis speichern?** (a) **Nein** – je Sitzung im
  Arbeitsspeicher, Schlüssel: Kennungen der Flurstücke + Fassung von
  `STANDARD` (**Empfehlung**); (b) die Umrisse der Stufen am Garten
  speichern (Format 7, je Garten etwa 10–90 KB; offline sofort da);
  (c) das Höhenbild speichern (50–150 KB, als Text ein Drittel mehr).
  Grund für (a): Die Planansicht speichert bewusst nichts (Schritt 3);
  die Rechnung ist schnell; das Ergebnis passt immer zu den aktuellen
  Einstellungen; kein Konflikt mit Format 6 aus Schritt 4. Preis: Beim
  ersten „Sonne“ je Sitzung braucht es Netz (0,1–0,3 MB).
- **T2 – Boden wann holen?** (a) beim ersten Tipp auf „Boden“ je
  Sitzung (**Empfehlung**); (b) mit „Automatisch erfassen“ und am Garten
  speichern (Format 7).
- **T3 – Boden an wie vielen Punkten?** (a) Mitte und die vier Ecken des
  Rechtecks um das Grundstück, 1 m nach innen gerückt – fünf Anfragen
  parallel (**Empfehlung**: zwei Einheiten im Garten werden erkannt);
  (b) nur die Mitte.
- **T4 – Stufen zeichnen:** (a) Flächen aus Umrissen (`flaechenFormen`
  und `vereinfache` aus `umriss.js`), in „Skizze“ mit eigenem
  Schraffurwinkel je Stufe, in „Sauber“ zu 55 % deckend (**Empfehlung**:
  scharfe Kanten, Kennung ohne Farbe, Regel aus Z12); (b) Rasterbild
  (Canvas → `<image>`), billiger, aber kantig oder verschwommen und ohne
  Schraffur.
- **T5 – Große Grundstücke:** (a) bis 100.000 Ziel-Zellen (2,5 ha)
  16 Stichtage, darüber 8 (je Monat der 15.); der Rahmen höchstens
  500 m je Seite (der Rand wird gekürzt, mindestens 15 m, mit Hinweis),
  sonst „zu groß“ (**Empfehlung**); (b) feste Obergrenze 250 × 250 m.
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
  60 m und 5° bleiben 4–9 min. Sonne unter 5° ist schwach und kommt im
  Siedlungsgebiet selten durch. Das Höhenbild bleibt klein (üblicher
  Garten etwa 51 KB, 100-m-Garten etwa 115 KB – geschätzt aus der
  Dichte des Coesfelder Bilds).
- **C – 15-min-Takt**, je Schritt der Stand in der Mitte. Recherche: im
  Mittel 6–7 min Fehler, 0,1–0,6 % andere Stufe; 30 min (Vorgabe von UMEP)
  gäbe 12–19 min.
- **D – Stichtage: der 8. und der 23. jedes Monats März–Oktober (16
  Tage).** Gemessen (8.2): Gartenjahr gegen jeden 2. Tag im Mittel
  2,6–3,0 min, die Monate 6–8 min, der Herbst 4,6–7,1 min. Nur der 15.:
  Monate 10–14 min, Herbst 10–13 min und bis 5,6 % andere Stufe; der 21.
  ist schlechter als der 15. Drei Tage je Monat brächten wenig mehr
  (Monate 4–6 min) für 50 % mehr Zeit.
- **E – Nordabweichung:** Das Raster liegt im Messnetz (UTM, „Gitter-
  Nord“), der Sonnenstand gilt für geografisch Nord. Azimut im Messnetz =
  Azimut + Abweichung an der Mitte des Grundstücks (dieselbe Rechnung wie
  `nordWinkelAn` in `plandaten.js`: Aachen 2,26°, Köln 1,58°, Coesfeld
  1,44°, Höxter −0,30°). Gemessen (8.3): ohne die Drehung im Mittel
  5–7 min daneben, 1–2,4 % andere Stufe, um 10 Uhr 2–3 % der Zellen mit
  falschem Schatten – bei null Kosten.
- **F – Verfahren B2 „nur Linien durchs Grundstück“:** eine Fahrt je
  Sonnenstand über die digitalen Linien zur Sonne (Höchstwert der
  massiven Hindernisse sinkt je Schritt um Weg · tan(Höhe); Kronen werfen
  „Schattenfenster“ als Zähler je Linie), aber nur über die Linien, die
  das Rechteck der Ziele berühren, und je Linie nur bis hinter die letzte
  Ziel-Zelle. Gemessen (8.1): in allen Zielen genau gleich wie über das
  ganze Raster, 3- bis 6,5-mal schneller. Recherche: B2 liegt im Mittel
  3,6 min neben dem Strahl je Zelle.
- **G – Zellarten** (je Zelle, aus nDOM und Kataster):
  - **Gebäude:** Zelle im Umriss eines Gebäudes des Katasters, um 1 m
    erweitert (Dachüberstand), oder eines Gebäudes des Plans (Gruppe
    „bebaut“) – **massiv**. Unterirdisches (Tiefgarage) zählt nicht.
  - **Krone:** ab 3 m, kein Gebäude – Licht geht zum Anteil τ durch,
    Unterkante 25 % des örtlichen Höchstwerts (T6). Stammraum laut UMEP
    (25 % der Höhe, im Code geprüft – Recherche „Sonne“).
  - **Dicht:** 1–3 m, kein Gebäude (Hecke, Strauch, Auto, Schuppen ohne
    Eintrag) – massiv. Eine Thuja- oder Hainbuchenhecke lässt auch ohne
    Laub kaum Sonne durch (Annahme).
  - **Boden:** unter 1 m.
  - Fehlt das Kataster (Dienst aus), sind alle Zellen ab 1 m massiv
    (unter Bäumen eher zu schattig – Hinweis). Liefert es genau 500
    Gebäude (die Obergrenze der Anfrage), gilt das außerhalb von 15 m um
    das Grundstück ebenso (Hinweis).
- **H – Zielpunkt:** unter einer Krone 0,1 m über dem Boden; sonst 0,1 m
  über der Oberfläche. Ziele sind die Zellen, deren Mitte in einem der
  Flurstücke liegt und in keinem Gebäude (Kataster ohne Saum, Plan). So
  steht ein hohes Staudenbeet oder eine Hecke nicht im eigenen Schatten
  (im ersten Versuch an echten Höhen standen 1–3 m hohe Zellen so
  „immer im Schatten“ – Abschnitt 8.4).
- **I – Laub nach Datum** (F4): belaubt vom 01.05. bis 31.10. (DWD-Mittel
  1991–2020 für Deutschland: Vollfrühling 26.04., Blattfall der Stieleiche
  05.11. – Annahme für NRW). Immergrüne werden nicht unterschieden.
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
  Anzeige über `Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin" })`
  (kennt MEZ und MESZ); für F6 wird die Ortszeit über den Versatz der
  Zeitzone an jenem Tag in UTC umgerechnet.
- **N – Web Worker:** Die Fahrten laufen in einem Modul-Worker (Safari ab
  15; Vite baut ihn mit `new Worker(new URL("./sonnenrechner.js",
  import.meta.url), { type: "module" })`). Die Raster gehen als
  übertragbare `ArrayBuffer` hinein. Klappt der Worker nicht, rechnet
  dieselbe Funktion in Häppchen je Stichtag auf der Seite (`setTimeout`
  dazwischen). Abbruch: `terminate()`.
- **O – Gespeichert wird nichts** (T1). Der Zwischenspeicher lebt in der
  Seite, bis sie neu lädt; „‹ Zurück“ bricht Laufendes ab.
- **P – Datenfarben „Palette A“:** sonnig `#f4c542`, halbschattig
  `#8fa7bf`, schattig `#2f4b7c`; in „Sauber“ zu 55 % deckend, in „Skizze“
  zusätzlich Schraffur mit eigenem Winkel (45°, 135°, Kreuz 0°/90°).
  Objekte im Thema Sonne nur als Umriss (die Stufenfarben ähneln dem
  Blau von Pool und „Bebaut“). Nur gemeinsam und geprüft ändern
  (Abschnitt 8.6).
- **Q – Alle Texte** von Sonne und Boden in einer Datei,
  `src/standorttexte.js`, samt `LAENGSTE_TEXTE` für die Platzmessung (wie
  `vorschlaege.js`).
- **R – Boden nur als Text**, nie als Fläche. Klartext bzw. KA5-Kürzel der
  Auskunft lesen; Unbekanntes wörtlich zeigen („So steht es in der Karte:
  …“); Adresse (`BK50_WMS_URL`) oben in `main.js`, Ebenennamen und Format
  in `STANDARD` von `boden.js` (der Dienst wurde laut Meldung des Landes
  schon einmal neu aufgesetzt).
- **S – Quellenangaben:** Boden **Pflicht** (dl-de/by-2-0, Abschnitt 3.6);
  Höhen und Kataster (dl-de/zero) freiwillig in der Legende genannt.
- **U – Antippen im Thema Sonne:** ein Tipp auf ein Etikett öffnet den
  Steckbrief des Objekts (mit den Sonnen-Zeilen); jeder andere Tipp im
  Grundstück öffnet die Karte „Stelle“ (mit „Liegt in: …“, wenn die
  Stelle in einem Objekt liegt) – sonst bekäme man auf einem großen Rasen
  nie die Sonne der Stelle unter dem Finger. Ein Tipp außerhalb schließt
  die Karte. Im Thema Boden gilt das Antippen wie im Bestand.
- **V – Nachladen:** Die Bausteine von Schritt 5 (`sonne.js`,
  `schatten.js`, `sonnenkarte.js`, `standorttexte.js`, `boden.js`, der
  Worker) kommen erst beim ersten Tipp auf „Sonne“ bzw. „Boden“
  (`import()`), so wie die Planansicht selbst erst beim ersten „Plan
  ansehen“ – „Plan ansehen“ und der Start der App werden nicht langsamer.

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
  `"kein-grundstueck"`, `"zu-gross"`, `"keine-hoehen"` (Höhen nicht
  erreichbar oder ohne Daten im Grundstück), `"abgebrochen"`,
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
| `grossAbZiele` | 100.000 | T5 (2,5 ha) |
| `zeitraeume` | `{ gartenjahr: [4,5,6,7,8,9], fruehling: [3,4], sommer: [6,7], herbst: [9,10] }` | F2 |
| `zeitraumBeimOeffnen` | `"gartenjahr"` | F2 |
| `laub` | `{ ab: [5, 1], bis: [10, 31], tauBelaubt: 0.03, tauKahl: 0.5 }` | F4; Konarska u. a. 2014: 1,3–5,3 % belaubt, 40–52 % kahl; UMEP 3 % |
| `zeitzone` | `"Europe/Berlin"` | Festlegung M |
| `bezugsjahr` | `null` (= das laufende Jahr) | Tests geben ein Jahr vor |

Funktionen:

- `sonnenstand(zeitMs, breite, laenge)` → `{ azimut, hoehe, hoeheGeometrisch }`
  – NOAA/Meeus (gekürzt, etwa 40 Zeilen; die Recherche hat die Fassung in
  `werkstatt5/sonne/versuche/sonne-lib.mjs` geprüft: höchstens 0,010° Höhe
  und 0,013° Azimut neben astronomy-engine, 0,5 µs je Stand).
- `staendeDesTages({ jahr, monat, tag }, { breite, laenge, drehung = 0, schrittMin, minHoehe })`
  → `[{ zeit, azimut, azimutGitter, hoehe, dauerH, vormittags }]` – je
  Schritt die Mitte; nur Stände ab `minHoehe`; `azimutGitter = azimut +
  drehung`; `vormittags` = vor dem wahren Mittag (`azimut < 180`).
- `stichtage({ jahr, monate, tageJeMonat })` → `[{ jahr, monat, tag, gewicht }]`
  (`gewicht` = Anteil am Monat, `1 / tageJeMonat.length`).
- `tauAm({ monat, tag }, laub)` → τ.
- `aufUndUntergang({ jahr, monat, tag }, { breite, laenge })` →
  `{ auf: { zeit, azimut }, unter: { zeit, azimut } }` (Sonnenmitte bei
  −0,833°).
- `sonnenbogen({ breite, laenge, jahr })` → `{ juni: { auf, unter }, dezember: { auf, unter } }`
  (Azimut am 21.06. und 21.12.; bei 51,5° N etwa 49°/311° und 129°/231°).
- `ortszeit(zeitMs)` → `"13:15"`; `zeitAusOrtszeit({ jahr, monat, tag }, stunde, minute = 0)`
  → UTC-Millisekunden (über den Versatz von `Europe/Berlin` an jenem Tag).

### 2.2 `src/schatten.js` (S2) – Licht je Sonnenstand (Worker-tauglich)

Nur Typed Arrays und Zahlen – kein DOM, kein proj4 (läuft so im Worker).

```
Raster = {
  spalten, zeilen, zelle: 0.5,
  h:      Float32Array,   // Oberkante über dem Boden in m (keine Daten → 0)
  unten:  Float32Array,   // Unterkante der Krone in m (0 bei massiven Zellen)
  krone:  Uint8Array,     // 1 = Krone (Licht zu τ), 0 = massiv bzw. Boden
  zielZ:  Float32Array,   // Höhe des Zielpunkts über dem Boden (Festlegung H)
  ziele:  Int32Array,     // Zellnummern der Ziele, aufsteigend
  box:    { x0, x1, y0, y1 }   // Rechteck der Ziele in Zellen
}
Tag = { monat, tag, gewicht, tau, staende: [{ azimutGitter, hoehe, dauerH, vormittags }] }
```

- `lichtFuerStand(raster, stand, tau, { licht, zaehler })` → `Float32Array`
  je Zelle (1 Sonne, τ durch eine Krone, 0 Schatten) – gültig für alle
  Zellen auf den gerechneten Linien, also für alle Ziele (Festlegung F).
  Vorlage: `lichtB2Box` in `werkstatt5/entwurf/versuch.mjs` (aus
  `lichtStreifenStamm` der Recherche, um das Rechteck erweitert).
  Fehlerquelle aus der Recherche als Prüfung: Der Boden unter einer Krone
  liegt in ihrem eigenen Fenster (sonst Ausreißer bis 10 h am Kronenrand).
- `rechneTage(raster, tage, { melde, monate })` →
  `{ monate, minuten: Uint16Array, vormittags: Uint16Array, unterKrone: Uint8Array }`
  – je Monat und Ziel die Minuten direkter Sonne je Tag (Mittel seiner
  Stichtage), gesamt und vor dem wahren Mittag; Index `m · ziele.length +
  i`; `unterKrone` je Ziel (1 = Zielpunkt unter einer Krone). `melde(i, n)`
  nach jedem Stichtag (Fortschritt).
- `lichtZurZeit(raster, stand, tau)` → `Uint8Array` je Ziel (0–255) – für
  F6.
- Der Bezug „ein Strahl je Zelle“ (Verfahren A) steht nur in den Tests
  (`tests/sonne-bezug.mjs`), nicht in `src/`.

Speicher (1 Mio. Zellen, Rahmen 500 m): Raster samt Puffer knapp 20 MB, Ergebnis bei
500.000 Zielen und 8 Monaten 16 MB – nur bei riesigen Grundstücken;
üblich unter 1 MB.

### 2.3 `src/sonnenrechner.js` (S3) – der Worker

- `bearbeite(nachricht, posten)` (für Tests in Node ausgeführt) und
  `self.onmessage = (e) => bearbeite(e.data, (n, transfer) => self.postMessage(n, transfer))`.
- Nachrichten:
  - hinein `{ art: "rechne", raster, tage }` (Raster-Puffer übertragen) →
    heraus `{ art: "fortschritt", fertig, von }` je Stichtag, dann
    `{ art: "ergebnis", monate, minuten, vormittags, unterKrone }`;
  - hinein `{ art: "uhrzeit", stand, tau }` → `{ art: "licht", licht }`
    (das Raster bleibt im Worker, bis er beendet wird);
  - bei einem Fehler `{ art: "fehler", text }`.
- `src/sonnenlauf.js` (S8, Browser): `starteRechnung(raster, tage, { onFortschritt, signal })`
  → `Promise<Ergebnis>`; legt den Worker an, fällt bei einem Fehler auf
  `rechneTage` in Häppchen zurück, beendet ihn bei `signal`.

### 2.4 `src/sonnenkarte.js` (S4, Umrisse in S7) – Garten → Raster → Stufen

| `STANDARD` | Wert | Grund |
|---|---|---|
| `randM` / `randMinM` | 60 / 15 | Festlegung B; T5 |
| `maxRahmenSeiteM` | 500 | `MAX_SEITE_ZELLEN · ZELLE_M` aus `hoehen.js` |
| `kroneAbM` / `dichtAbM` | 3 / 1 | Festlegung G (Bäume ab 3 m wie in `erkennung.js`) |
| `stammAnteil` | 0,25 | Festlegung G; gemessen 15 %/40 %: 3,9/8,6 % andere Stufe (8.4) |
| `hoechstwertFensterZellen` | 5 | T6 |
| `gebaeudeSaumM` | 1 | Festlegung G |
| `zielUeberM` | 0,1 | Festlegung H |
| `stufen` | `[{ name: "sonnig", abH: 6 }, { name: "halbschattig", abH: 3 }, { name: "schattig", abH: 0 }]` | F3 |
| `glaettenMinZellen` | 4 | Festlegung L |
| `tippFensterZellen` | 3 | Festlegung L |
| `spanneQuantile` / `spanneAbH` | [0,1, 0,9] / 2 | eine „Spanne“ nur, wenn das 10- und 90-%-Quantil mindestens 2 h auseinander liegen |
| `stufeMehrheit` | 0,7 | eine Stufe für ein Objekt, wenn sie 70 % seiner Zellen hat – sonst „2 bis 7 Stunden – je nach Stelle“ |
| `tageszeitAnteil` | 2/3 | „vor allem vormittags“, wenn mindestens zwei Drittel der Sonne vor dem wahren Mittag kommen |
| `rasenKnappH` | 4 | Recherche „Nutzen“: unter rund 4 h wird Rasen lückig (UMD, Clemson) |
| `fruchtgemueseAbH` | 6 | Recherche „Nutzen“: Fruchtgemüse 6–8 h und mehr (Iowa State, Almanac) |
| `kataster500` | 500 | Obergrenze der Anfrage in `bestand.js` (`COUNT=500`) |

Funktionen:

- `randFuer(parcels, s = STANDARD)` → `{ rand, gekuerzt }` – vor jeder
  Anfrage: so, dass der Rahmen höchstens 500 m je Seite misst; unter 15 m
  `SonnenFehler("zu-gross")`.
- `ortVon(parcels)` → `{ mitteUtm, breite, laenge, nordAbweichung }`
  (proj4 wie `messen.js`; Festlegung E).
- `bereiteRaster(gitter, parcels, gebaeude, planObjekte, s)` →
  `{ raster, hinweise }` – `gitter` aus `ladeHoehen`, `gebaeude` aus
  `holeGebaeude` (`null` = Kataster aus), `planObjekte` die Objekte des
  Gartens (Gebäude des Plans, Gruppe „bebaut“). Zellarten (G), Unterkante
  (T6), Zielpunkte (H), Ziele, Rechteck. `hinweise` aus `"grob"`
  (`gitter.genau`), `"ohne-gebaeude"`, `"gebaeude-unvollstaendig"`,
  `"rand-gekuerzt"`, `"keine-hoehen"` (kein Ziel mit Daten).
- `tageFuer(ort, { jahr, ziele }, s)` → `Tag[]` für `rechneTage`
  (Stichtage nach T5, τ nach I, Stände mit `azimutGitter`).
- `auswerten(ergebnis, raster, zeitraum, s)` → `{ stunden: Float32Array je
  Ziel, klassen: Uint8Array je Zelle (255 = keine), flaechen: { sonnig,
  halbschattig, schattig } in m² }` – dann `glaetten`.
- `klassenFormen(klassen, raster)` → `[{ stufe, ringe }]` in UTM – mit
  `flaechenFormen` und `vereinfache` (Toleranz 0,6 Zellen) aus
  `umriss.js` (**S7**, erst wenn Schritt 4 im Live-Zweig ist; gemessen
  in der Recherche „Einbau“: ein Grundstück von 844 m² 17 ms, 25 Formen,
  608 Ecken, 11,9 KB).
- `stelle(ergebnis, raster, punktUtm, zeitraum)` → `null` (außerhalb, im
  Gebäude) oder `{ stunden, stufe, tageszeit: "vormittags" | "nachmittags" | "beides" | "kaum", band: [{ monat, stunden, stufe }], unterKrone }`.
- `objektSonne(ergebnis, raster, objekt, zeitraum)` → `null` (Linie,
  Gebäude, keine Ziele) oder `{ mittel, unten, oben, stufe | null, anteile, band, tageszeit, anteilUnterKrone, anteilUnterH(rasenKnappH) }`.
- `uhrzeitStufen(licht, raster)` → Masken „Sonne“/„Schatten“ für F6.

### 2.5 `src/standorttexte.js` (S5) – alle Texte

Gruppen (Vorschläge wörtlich; die Prüfung vergleicht Zeichen für
Zeichen):

- `THEMEN`: „Bestand“, „Sonne“, „Boden“; Kopf „Sonnenplan · 640 m²“,
  „Boden · 640 m²“.
- `ZEITRAEUME`: „Gartenjahr“ / „April bis September“, „Frühling“ / „März
  und April“, „Sommer“ / „Juni und Juli“, „Herbst“ / „September und
  Oktober“.
- `LEGENDE`: „sonnig – ab 6 Std.“, „halbschattig – 3 bis 6 Std.“,
  „schattig – unter 3 Std.“; „Direkte Sonne an einem klaren Tag, Mittel
  April bis September.“; „Laubbäume ab Mai mit Laub, vorher kahl.“;
  „Gebäude: keine Angabe.“; „Höhen: Geobasis NRW, Stand Juni 2024 ·
  Gebäude: Kataster“.
- `LADEN`: „Höhen werden geladen …“, „Gebäude werden geladen …“, „Sonne
  wird berechnet … 40 %“.
- `HINWEISE`: grob – „Grobe Höhen: Der Dienst lieferte nur Höhenklassen –
  die Stunden sind ungenauer (im Mittel etwa 10 Minuten).“; ohne Gebäude –
  „Ohne die Gebäude des Katasters gerechnet: Unter Bäumen zeigt der Plan
  eher zu viel Schatten.“; unvollständig – „Sehr viele Gebäude in der
  Nähe: Weiter weg rechnet Grünriss alles Hohe als massiv.“; Rand gekürzt
  – „Großes Grundstück: Schatten von weiter als {m} m fehlen.“; Hang –
  „Gerechnet wie auf ebenem Grund – am Hang stimmen die Stunden weniger
  genau.“; Stand – „Höhen: Stand {Monat Jahr} – Bäume sind seitdem
  gewachsen, manche vielleicht gefällt.“; immergrün (F4 a) – „Nadelbäume
  und Thuja werfen auch im Frühling vollen Schatten – das unterscheidet
  Grünriss noch nicht.“
- `FEHLER`: keine Höhen – „Das Höhenmodell ist gerade nicht erreichbar –
  die Sonne lässt sich jetzt nicht berechnen. Bitte später noch
  einmal.“; ohne Netz – „Für die Sonne braucht Grünriss einmal das
  Höhenmodell des Landes – gerade gibt es keine Verbindung.“; zu groß –
  „Für so ein großes Grundstück rechnet Grünriss keine Sonnenkarte
  (höchstens 469 m je Seite).“ (wie die Suche in Schritt 2: Rahmen 500 m,
  Rand mindestens 15 m, Rundung auf ganze Meter); Rechnen – „Die Sonne ließ sich nicht
  berechnen – bitte die Seite neu laden.“
- `STELLE`: „Hier: rund 4 Stunden Sonne am Tag“ (unter 1 h: „Hier: kaum
  direkte Sonne (unter 1 Stunde)“; 1 h: „rund 1 Stunde“), „halbschattig ·
  April bis September“, „Sonne vor allem vormittags“ / „… vor allem
  nachmittags“ / „Sonne vormittags und nachmittags“, „Unter einer
  Baumkrone“, „Liegt in: Kräuterbeet“, „Klarer Tag gerechnet · Höhen:
  Stand Juni 2024“.
- **Monatssatz** (`bandSatz(band)`): gleiche Stufen in Folge zusammen,
  drei und mehr Monate „Mai bis September“, zwei „März und April“, einer
  „im Oktober“; Beispiel „März und April sonnig, Mai bis September
  halbschattig, im Oktober schattig“; alle gleich: „März bis Oktober
  sonnig“.
- `STECKBRIEF`: Zeilen „Sonne“ („sonnig – rund 8 Stunden am Tag (April
  bis September)“, „je nach Stelle 7 bis 9 Stunden“; gemischt „2 bis 7
  Stunden – je nach Stelle“, „meist halbschattig“), „Übers Jahr“ (Band +
  Satz), „Tageszeit“; Hinweise Rasen („Für Rasen knapp: Unter rund 4
  Stunden wird er lückig und moosig – hier auf etwa einem Drittel der
  Fläche.“), Beet („Genug Sonne für Fruchtgemüse wie Tomaten – es braucht
  meist 6 Stunden und mehr.“), Krone („Unter der Krone der Walnuss – der
  Boden bleibt dort trockener.“).
- `BODEN`: Kopf „Boden der Gegend“ / „laut Bodenkarte“; Bodenart je Gruppe
  (Sand, lehmiger Sand, Schluff, Lehm, Ton, Moor – Sätze aus der
  Recherche „Boden“ 5.2); Wasser in Litern („Bis in 90 cm Tiefe kann der
  Boden etwa 110 Liter Wasser je Quadratmeter für die Pflanzen halten.“
  und die drei Stufen wenig/mittel/viel aus der nFK-Klasse); Grundwasser
  (Stufen 1–5, 0); Staunässe (1–2, 3, 4–5); ökologische Feuchte;
  Versickerung (geeignet, bedingt, ungeeignet + Grund); Grabbarkeit,
  Verdichtung, schutzwürdig (sobald die Klassennamen gelesen sind);
  Grenzen-Satz; Weißfläche; zwei Einheiten; Fehler; „pH-Wert und
  Nährstoffe stehen in keiner Karte – das sagt nur eine Bodenprobe
  (Labor der Landwirtschaftskammer NRW, rund 35 €).“; Altlasten-Satz;
  Quellenvermerk kurz und lang (3.6).
- `FINGERPROBE`: drei Schritte (walnussgroße, feuchte Probe – reiben –
  rollen) und die vier Ergebnisse (knirscht → Sand, mehlig → Schluff,
  bleistiftdicke Wurst → Lehm, glänzt und klebt → Ton); Quelle LfL
  Bayern (VDLUFA).
- `LAENGSTE_TEXTE` je Karte (Stelle, Steckbrief-Zeilen, Boden) für die
  Messung am iPhone SE.

### 2.6 `src/boden.js` (S5, Lesen der Antwort in S9)

| `STANDARD` | Wert | Grund |
|---|---|---|
| `version` / `crs` | `"1.3.0"` / `"EPSG:25832"` | laut Metadaten; GDI-DE-Profil verlangt EPSG:25832 |
| `ebenen` | nach Probe P6/P7 (Platzhalter) | welche QUERY_LAYERS die ganze Auskunft liefern |
| `infoFormat` | nach Probe P7 (Kandidaten `text/xml`, `application/vnd.ogc.gml`, `text/html`, `text/plain`) | |
| `wartezeitMs` | 10.000 | Auskunft klein (geschätzt 2–30 KB); wie der Stand der Höhen eher kurz |
| `eckenEinrueckenM` | 1 | T3 |

- `bodenAdresse(punkt, { dienst, ebenen, format, anzahl = 5 })` – wie
  `infoAdresse` in `luftbild.js` (BBOX ± 50 m, 101 × 101, I = J = 50),
  aber mit wählbarem Format und mehreren Ebenen.
- `holeBoden(parcels, { dienst, holen, signal, wartezeit })` →
  `{ mitte, ecken, zweiEinheiten, abgerufen }` oder `BodenFehler`. Eine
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

### 2.7 Was der Einbau (S7–S10) an bestehenden Dateien ändert

| Datei | Änderung |
|---|---|
| `plandaten.js` | `planAusGarten(garten, { sonne })`: Stufen-Umrisse in Blattmeter (dieselbe Umrechnung wie die Objekte, Norden oben); `steckbriefVon(treffer, plan, { sonne })` hängt die Sonnen-Zeilen an – neue Zeilenart Band (`["Übers Jahr", { band }]`); `stelleVon(plan, punkt)`; `legendeVon` im Thema Sonne; `STANDARD.themen`, `STANDARD.sonne` (Deckkraft, Schraffurwinkel) |
| `planblatt.js` | `zeichnePlan(plan, { thema })`: Stufenflächen unter den Objekten, Objekte nur als Umriss, Sonnenbogen am Nordpfeil; `SONNE_STUFEN` (Datenfarben) und ihre Legenden-Symbole. Schraffur als einfaches Muster statt rough.js-Füllung, wenn das Zeichnen sonst langsamer würde (Zählung wie A17–A19) |
| `planansicht.js` / `.css` | Umschalter im Kopf, Zeitraum-Knöpfe, Laden mit Fortschritt (`sonnenlauf.js`), Abbruch beim Schließen (`signal` + `terminate`), Karten „Stelle“ und „Boden“, Band im Steckbrief, Uhrzeit-Knöpfe (F6); Esc und Zurück schließen der Reihe nach auch die neuen Karten; Platz bei 320 px messen (vier Zeitraum-Knöpfe ≈ 290 px – sonst „Jahr“ statt „Gartenjahr“) |
| `main.js` | `BK50_WMS_URL = "https://www.wms.nrw.de/gd/bk050"`; `NDOM_WMS_URL` und `BK50_WMS_URL` als Option `dienste` an die Planansicht |
| `editor.js` | „Plan ansehen“ gibt `dienste` mit – sonst nichts |
| `hoehen.js`, `bestand.js` | nichts (`ladeHoehen` und `holeGebaeude` nehmen schon `rand`); `holeGebaeude` braucht `ringLngLat` – die Planansicht rechnet ihn aus `ring25832` |
| `gaerten.js` | nichts (T1, F5 a); bei F5 b Format 7 |
| `CLAUDE.md` | Stand, Projektstruktur, Tests |
| Tests | neu `tests/standort.test.cjs` (in `browser.cjs` eintragen); `planblatt.test.mjs` (Z12 um die drei Stufen, Rechenzeit des Themas Sonne), `plandaten.test.mjs` (Steckbrief-Zeilen, Stelle) |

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
- Rückfall auf grobe Klassen: gerechnet wird trotzdem, mit Hinweis
  (Recherche: im Mittel 9–11 min zu sonnig, bis 0,9 % andere Stufe).
- Ohne Daten im Grundstück (Lücke im Bestand): `"keine-hoehen"`.

### 3.2 Gebäude (Kataster) mit 60 m Rand

- `holeGebaeude(parcels, { rand, signal })` – eine WFS-Anfrage
  `ave:GebaeudeBauwerk`, `COUNT=500`, 20 s Wartezeit (wie heute).
- Größe: geschätzt 1–3 KB je Gebäude, also 50–300 KB (Annahme – Probe P4).
- Genau 500 Antworten: als „unvollständig“ behandeln (Festlegung G).
- Unterirdische Gebäude zählen nicht; Bauteile schon (sie liegen im Umriss
  ihres Gebäudes).

### 3.3 Bodenkarte IS BK 50 (Geologischer Dienst NRW)

- **Adresse laut Metadaten:** `https://www.wms.nrw.de/gd/bk050` (WMS
  1.3.0, GetFeatureInfo; „bk050“, nicht „bk50“). Laut Spatineo 42 Ebenen,
  u. a. „Bodenart nach KA5 und Gruppe nach GD NRW“, „Staunässe“,
  „Grundwasser“, „Versickerungseignung“, „GBK – Bewertung“. Ein WFS zur
  BK50 ist nicht belegt, eine OGC API auch nicht.
- **Anfrage:** GetFeatureInfo in EPSG:25832, BBOX ± 50 m um den Punkt,
  101 × 101 Bildpunkte, I = J = 50, `INFO_FORMAT` und `QUERY_LAYERS` nach
  Probe P6/P7, `FEATURE_COUNT` bis 5. Fünf Anfragen je Garten (T3),
  parallel, je geschätzt 2–30 KB.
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
- **Grenzen:** Mindestfläche 40 mm² auf der Karte ≈ 10 ha; große
  Siedlungsbereiche „können kaum kartiert“ werden (Weißflächen, Einheit
  mit „X“; Legende „XG4 überbaute Flächen“); „kann punktuelle und
  objektbezogene Untersuchungen nicht ersetzen“. Den Kartierstand je
  Fläche nennt die Karte nicht – die App zeigt „abgerufen am …“.
- **CORS** für den Pfad `/gd/` ist nirgends dokumentiert (der Pfad
  `/geobasis/` erlaubt Browserzugriff) – Probe P6. Ohne CORS geht der
  Boden im Browser nicht (GitHub Pages hat keinen eigenen Server, der
  vermitteln könnte); dann Rückfall F5 c (nur Anleitung).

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
  Stufen aus `hoehen.js`, fein oder grob) samt Umrissen „im Kataster“.
- Formen: Haus mit Satteldach, Quader, Mauer, Baum (Kuppel- oder
  Kegelkrone mit wahrer Unterkante), Hecke, Baumreihe; Optionen
  `hoehenStufen` (keine/fein/grob), `drehung` (Szene gedreht),
  `gelaende` (Hang – nur zum Festhalten des bekannten Fehlers),
  `ohneKataster` (Liste der Gebäude ohne Umriss).
- `eingabe(name, abwandlung)` → `{ gitter (Form von hoehen.js), parcels,
  gebaeude (Form von holeGebaeude), ort, wahr }` – so prüft der Test den
  ganzen Weg `bereiteRaster → rechneTage → auswerten` gegen den Bezug.
- Bezug: `strahl(wahr, ziel, stand, { schritt: 0,1 })` (Verfahren A mit
  der wahren Unterkante) und `sonnenstundenBezug(wahr, ziele, tage, {
  schrittMin: 1 })`. Vorlage: `lichtStrahl` der Recherche.

### 4.2 Fälle

| Fall | Grundstück | Inhalt | prüft vor allem |
|---|---|---|---|
| `frei` | 40 × 30 m | nichts | Stunden = Summe der Stände über 5° (exakt) |
| `quader` | 40 × 30 m | Quader 10 × 10 × 6 m in der Mitte | Schattenspitze h/tan(Höhe) ± 1 Zelle, Richtung im Messnetz (mit Drehung) |
| `mauer` | 40 × 30 m | Ost–West-Mauer 2 m an der Südgrenze | Stunden je Abstand gegen den Bezug |
| `baum` | 40 × 30 m | Laubbaum 12 m, Krone r 4 m, wahre Unterkante 3 m | tiefe Sonne kommt unter der Krone durch (15°: Licht unter der Kronenmitte, 60°: keins); Boden unter der Krone im eigenen Fenster |
| `obstbaum` | 20 × 20 m | 5 m, Unterkante 1,2 m | kleine Krone, Stammraum |
| `siedlung-sued`, `siedlung-nord` | 18 × 35 m, Rand 100 m | die Siedlung der Recherche (Häuser, Garagen, Bäume, Hecken, Straßenbäume) | B2 gegen den Bezug, Stichtage, Rand |
| `rand` | 40 × 30 m | Baumreihe 20 m in 45 m Abstand östlich | mit 60 m Rand drin; mit 15 m fehlt sie (dokumentiert) |
| `gross` | 100 × 100 m + 60 m | Probegarten der Recherche | Rechenzeit |
| `riesig` | 380 × 380 m + 60 m | Siedlung bis an den Rand | Rechenzeit mit 8 Stichtagen, Speicher, T5 |
| `grob` | wie `siedlung-sued` | grobe Höhenklassen | Hinweis, Abweichung |
| `kataster-fehlt` | 40 × 30 m | Nachbarhaus 9 m ohne Umriss im Kataster | wird Krone (bekannte Grenze, `HINWEIS`); mit Kataster aus → massiv |
| `nordabweichung` | Pfahl 0,5 × 0,5 × 10 m bei Aachen (2,26°) und Höxter (−0,30°) | | Schatten am wahren Mittag zeigt im Raster auf Azimut = Abweichung (± 0,5°) |
| `kante` | Ziele am Rand des Rasters | | „nur Linien“ = „ganzes Raster“ |
| `hang` | Südhang 10 % | | bekannter Fehler, nur `HINWEIS` (keine Korrektur) |

Abwandlungen (gegen Überanpassung): Szene gedreht 0°, 17°, 45°; Breite
50,4° (Eifel), 51,5° und 52,5° N (Nordrand); Stufen fein und grob. Jeder
Sollwert gilt in jeder Abwandlung.

### 4.3 Sollwerte – Genauigkeit

| Baustein | Prüfung | Sollwert |
|---|---|---|
| `sonne.js` | SPA-Prüffall (NREL) | Zenit und Azimut je ± 0,01° (Recherche: 0,0007° bzw. 0,0023° daneben) |
| | Tabelle aus astronomy-engine (2027, alle 3 Tage, 10-min-Takt, über 2°; einmal erzeugt, als `tests/daten/sonne/vergleich.json`) | Höhe ≤ 0,02°, Azimut ≤ 0,03° |
| | Auf- und Untergang bei 51,5° N, 7,5° O (Tabelle der Recherche: 21.06. 05:14 / 21:51 MESZ …) | ± 2 min |
| | Ortszeit an den Umstellungen der Sommerzeit 2027 (28.03., 31.10.) | exakt |
| `schatten.js` | `frei` | Stunden = Summe der Dauer über 5°, exakt |
| | `quader` | Schattenspitze ± 1 Zelle, Richtung ± 2° |
| | „nur Linien“ gegen „ganzes Raster“ | in allen Zielen exakt gleich |
| | B2 gegen Bezug A (gleiche Stände, wahre Unterkante = 25 %) in `siedlung-*` | Ø ≤ 5 min, andere Stufe ≤ 1 % |
| | ganze Kette (16 Stichtage, 15 min) gegen Bezug (jeder 2. Tag, 1-min-Takt), Gartenjahr | Ø ≤ 12 min, andere Stufe ≤ 2 % (geschätzt aus 8.2 und der Recherche: Verfahren 3,6 + Takt 6–7 + Stichtage 3 min) |
| | `baum` | Licht unter der Kronenmitte bei 15° Sonnenhöhe, keins bei 60° |
| | `grob` gegen fein | Ø ≤ 15 min (Recherche 9–11 min) |
| `sonnenkarte.js` | Nordabweichung gegen proj4 | ± 0,05° |
| | Zellarten | Haus mit Umriss massiv, ohne Umriss Krone, Hecke 1,8 m dicht, Auto 1,5 m dicht, Rasen Boden |
| | Ziele | keine Zelle in einem Gebäude des Katasters oder des Plans; alle Zellen mit Mitte im Grundstück sonst |
| | `stelle`, `objektSonne` | gegen Hand-Rechnung an `frei` und `quader`; Spanne nur ab 2 h; Stufe nur ab 70 % |
| | Glätten | keine Insel unter 4 Zellen, Flächensumme gleich |
| `standorttexte.js` | alle Texte | wörtlich; Einzahl/Mehrzahl; Monatssatz an 8 Mustern |
| `boden.js` | Adresse, Einordnen | Zeichen für Zeichen; jede nFK-Klasse, jede GW- und SW-Stufe |

### 4.4 Sollwerte – Rechenzeit

Node 22, Median aus 3 nach einem Vorlauf, Maschine wie in 8.1; Sollwerte
mit Abstand zum Gemessenen (Last durch andere Tests).

| Fall | gemessen (8.1) | Sollwert Node | iPhone (geschätzt × 1,3, Spanne × 1,1–1,9 aus Schritt 4) |
|---|---|---|---|
| Garten 18 × 35 m + 60 m, 16 Stichtage | 0,20 s | ≤ 0,5 s | 0,3 s (0,2–0,4 s) |
| Garten 40 × 30 m + 60 m, 16 Stichtage | 0,25 s | ≤ 0,6 s | 0,3 s (0,3–0,5 s) |
| 100 × 100 m + 60 m, 16 Stichtage | 0,91 s | ≤ 2 s | 1,2 s (1,0–1,7 s) |
| 380 × 380 m + 60 m, 8 Stichtage (T5) | 4,7 s | ≤ 10 s | 6 s (5–9 s), mit Fortschritt |
| Coesfeld Flurstück 13 (echt), 8 Stichtage | 0,16 s | ≤ 0,5 s (16 Stichtage) | – |
| ein Sonnenstand (F6), üblicher Garten | ≈ 0,25 ms (0,20 s / 811 Stände) | ≤ 20 ms | |
| `auswerten` + `glaetten` + `klassenFormen`, üblicher Garten | Umrisse 17 ms (Recherche „Einbau“) | ≤ 100 ms | |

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
- Nach P7: Antworten der Bodenkarte an öffentlichen Punkten unter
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
  Nachbaus (5.000).
- **`tests/boden-nachbau.cjs`** (S9, nach P7): beantwortet GetFeatureInfo
  auf `bk050` im Format der Probe; Betriebsarten `fein` (lehmiger Sand,
  nFK mittel, GW-Stufe 4, keine Staunässe, frisch, Versickerung bedingt),
  `weissflaeche`, `zwei` (eine Ecke anders), `fehler` (ServiceException
  mit Status 200), `aus`, `langsam`; `ERWARTET` (Texte).
- **Kataster:** wie in Schritt 4 aus `katasterGml` des Höhen-Nachbaus.

---

## 5 Reihenfolge

### Jetzt: nur neue Dateien (ohne Anfragen an Dienste des Landes)

Zweig `arbeit-schritt5` (Basis Live-Stand), Sicherung nach jeder Stufe auf
`claude/wip-schritt5`.

- **S1** – `src/sonne.js`, `tests/sonne.test.mjs`,
  `tests/daten/sonne/vergleich.json` (einmal mit astronomy-engine in der
  Werkstatt erzeugt – das Paket kommt nicht ins Projekt; Herkunft in
  `tests/daten/sonne/QUELLE.md`).
- **S2** – `src/schatten.js`, `tests/sonne-kuenstlich.mjs`,
  `tests/sonne-bezug.mjs`, `tests/schatten.test.mjs` (Fälle 4.2, Sollwerte
  4.3/4.4).
- **S3** – `src/sonnenrechner.js` mit `bearbeite` (in Node geprüft:
  Nachrichten, Fortschritt, Ergebnis gleich `rechneTage`).
- **S4** – `src/sonnenkarte.js` ohne `klassenFormen`,
  `tests/sonnenkarte.test.mjs` (auch mit den Coesfelder Daten).
- **S5** – `src/standorttexte.js`, `src/boden.js` (Adresse, Einordnen,
  Texte; `leseAuskunft` erst in S9), `tests/standorttexte.test.mjs`,
  `tests/boden.test.mjs`.
- **S6** – Hol-Seite für Schritt 5 (`public/standort-holen.html`,
  vorübergehend; gebündelt wie die Hol-Seite von Schritt 4 aus `sonne.js`,
  `schatten.js`, `sonnenkarte.js`, `hoehen.js`, `bestand.js`-Teil): Proben
  P1–P12 aus `proben.md`. **Auf die Live-Adresse erst mit Zustimmung der
  Nutzerin** (wie bei Schritt 4); sie berührt keine Datei der App.

Danach: zwei Prüfungen parallel (Rechnen; Texte und Boden), Funde beheben.

### Später: Einbau – erst wenn Schritt 4 im Live-Zweig ist

(Schritt 4 ändert `editor.js`, `main.js`, `gaerten.js`, `plandaten.js` und
bringt `umriss.js`; Schritt 5 ändert `plandaten.js`, `planblatt.js`,
`planansicht.js`, `main.js`, `editor.js`.)

- **S7 Stufen auf dem Blatt:** `klassenFormen` mit `umriss.js`;
  `planblatt.js` Thema Sonne (Flächen, Umrisse der Objekte, Sonnenbogen,
  Legenden-Symbole); `plandaten.js` (Steckbrief-Zeilen, Stelle, Legende);
  Prüfungen (Z12 um die Stufen erweitert, Etiketten über den Flächen,
  Rechenzeit, kein SVG-Filter und kein Mischmodus wie A17–A19).
- **S8 Bedienung:** `planansicht.js` – Umschalter, Zeitraum, Laden
  (`randFuer`, dann `ladeHoehen` und `holeGebaeude` parallel), Worker
  (`sonnenlauf.js`), Fortschritt, Zwischenspeicher je Sitzung, Abbruch,
  Karten „Stelle“ und Steckbrief, F6; `main.js` und `editor.js` geben
  `dienste` mit; `hoehen-nachbau.cjs` Betriebsart `weit`.
- **S9 Boden** (nach P6–P10): `leseAuskunft` mit den echten Antworten,
  Karte „Boden“, Quellenvermerk, `boden-nachbau.cjs`.
- **S10 Browser-Tests und Doku:** `tests/standort.test.cjs` – Desktop,
  iPhone SE (320 × 568) und iPhone 13, hochkant und quer: Sonne aus der
  Liste und aus dem Editor, Zeitraum-Knöpfe, Tippen (Stelle, Etikett →
  Steckbrief mit Band), Legende, Sonnenbogen, F6, Fehler (Höhen aus,
  Kataster aus, grob, zu groß, langsam → Fortschritt), Schließen während
  des Rechnens (Abbruch, kein Fehler danach), Neuladen, ohne Netz; Boden
  (normal, Weißfläche, zwei Einheiten, Fehler, Quellenvermerk); „Bestand“
  unverändert (die Tests der Planansicht bleiben grün). `CLAUDE.md`.

### Danach

- **S11 Proben auswerten** (Hol-Seite): Werte in `STANDARD` nachstellen
  (Grund im Kommentar „P…“), echte Antworten öffentlicher Orte als
  Prüfdaten; die Hol-Seite wieder entfernen.
- **S12 Probegarten der Nutzerin** (freiwillig): Fotos um 10, 13 und
  16 Uhr gegen F6, Fingerprobe gegen die Karte. Nur allgemeine Änderungen
  ins Projekt, beschrieben ohne ihre Adresse.
- **S13 Veröffentlichen:** `npm test` und alle Browser-Tests grün, S11
  erledigt, dann in den Live-Zweig (Arbeitsweise in `CLAUDE.md`).

---

## 6 Risiken

| Risiko | Folge | Gegenmittel |
|---|---|---|
| Bodenkarte ohne CORS-Freigabe | kein Boden im Browser | Probe P6 zuerst; Rückfall F5 c (nur Anleitung); kein eigener Vermittler (GitHub Pages) |
| Antwortformat der Bodenkarte unbekannt oder geändert (Dienst neu aufgesetzt) | Texte fehlen oder falsch | `leseAuskunft` erst nach P7, mit echten Antworten als Prüfdaten; Unbekanntes wörtlich; Ebenen zentral; Fehlermeldung mit Status 200 = nicht erreichbar |
| Klassentabellen nur aus Auszügen | falsche Grenzen in Texten | vor S9 am Original prüfen (Abschnitt 3.3) |
| Kataster mit 60 m Rand trifft 500 | Häuser als Kronen mit Stammraum → zu sonnig | Festlegung G (außerhalb 15 m massiv), Probe P4 |
| Gebäude fehlen im Kataster (Neubau) | Haus als Krone → tiefe Sonne „unter dem Haus durch“ | Hinweis zum Stand; Fall `kataster-fehlt` als bekannte Grenze; später Form der Krone prüfen (Dach flach, eckig – wie `erkennung.js`) |
| Stammraum nur angenommen | 4–9 % andere Stufe (8.4) | Hinweis; später je Baum einstellbar |
| Laub, immergrüne Bäume | Frühling bis 44 % andere Stufe (8.4) | F4, Hinweis; später NDVI aus Schritt 4 (Probe P13) |
| nDOM älter als der Garten | gefällte Bäume werfen Schatten, Neubauten fehlen | Stand nennen; später mit den Objekten des Plans rechnen |
| Hang | Ø 8–23 min (5 %), 15–45 min (10 %), 21–61 min (15 %) – Recherche „Sonne“ | Hinweis (T7); DGM nach P12 |
| Rechenzeit am iPhone nur geschätzt (× 1,3) | Warten | Worker, Fortschritt, T5; Probe P5 misst |
| Speicher bei riesigen Grundstücken (≈ 35 MB) | ältere iPhones | T5; nur eine Rechnung gleichzeitig; nach dem Schließen frei |
| Datenmenge mobil (0,1–0,3 MB, riesig bis ≈ 1 MB) | Volumen | nur auf Knopfdruck, je Sitzung einmal |
| Platz am iPhone SE (Umschalter, vier Zeitraum-Knöpfe, Band) | Umbrüche, verdeckter Plan | messen; kürzere Beschriftung; Einpassen rechnet mit dem höheren Kopf |
| Schraffuren machen das Blatt am iPhone träge | Ruckeln (wie D7) | einfache Muster statt rough.js-Füllung, Zählung wie A17–A19 |
| Helle Stufe auf Papier (Kontrast 1,56 : 1) | Grenze zum Papier schwach | kräftige Grundstücksgrenze, Schraffur, Text in Legende und Karten (8.6) |
| Stunden als Wetter missverstanden | falsche Erwartung | überall „an einem klaren Tag“ |
| Versickerung als Rechtsauskunft gelesen | Ärger | nur „Sickertest machen und bei der Stadt fragen“ |
| Einbau gleichzeitig mit Schritt 4 | Konflikte | nacheinander (Abschnitt 5) |

---

## 7 Was bewusst nicht in Schritt 5 kommt

- Die Sonne als Schicht im Editor (F1) und ein Schieber für jede Uhrzeit
  (F6 c).
- Winter-Monate (November bis Februar).
- „Absonnig“ (Himmelsanteil): mit 16 Richtungen 2,1 s für 38.886 Zellen,
  am iPhone etwa 2,7 s – zu langsam; ein schnelleres Verfahren fehlt.
- Korrektur am Hang (Geländemodell) – nur der Hinweis (T7).
- Mit den Objekten des Plans rechnen („Was wäre, wenn hier ein Baum
  stünde?“), gefällte Bäume aus den Antworten der Prüfung tilgen (ein
  „Gibt es nicht“ kann auch ein Haus gewesen sein, das als Baum erkannt
  wurde – das würde echten Schatten löschen).
- Immergrüne Bäume erkennen, Stammraum je Baum einstellen.
- Die eigene Bodenprobe speichern (F5 a), Laborwerte, Sickertest-Rechner.
- BK 5 (nur Acker und Wald kartiert), kommunale Bodenfunktionskarten,
  Altlasten-Karten.
- Klima, Frosttage, Winterhärtezone (mit den Pflanzen).
- Pflanzenvorschläge und Bewässerung (spätere Schritte; Sonne und nFK sind
  die Grundlage).
- Abendsonne für die Terrasse („Sonne im Sommer bis etwa 20 Uhr“),
  Einstrahlung in kWh, Streulicht.
- Ein gröberer Außenring als eigene Anfrage (spart nur Daten: Recherche
  0,2–1,0 min Fehler; nicht nötig bei 0,1–0,3 MB).
- Speichern der Ergebnisse (T1), Teilen und Drucken der Sonne.

---

## 8 Rechenversuch (Werkstatt „entwurf“, 25.12.2026)

Skript `werkstatt5/entwurf/versuch.mjs` (nicht im Projekt), Node 22 mit
`nice -n 19` auf 4 Kernen bei Last um 2,2 (nebenher liefen Browser-Tests).
Bausteine: NOAA-Sonnenstand mit Refraktion und B2 aus
`werkstatt5/sonne/versuche/sonne-lib.mjs`, dazu die Variante „nur Linien
durchs Grundstück“ (`lichtB2Box`). Szenen: die erfundene Siedlung der
Recherche (gleiche Saat), der 100-m-Probegarten der Recherche und die
echten Coesfelder Höhen aus `tests/daten/`. Ausgaben:
`werkstatt5/entwurf/ergebnis-*.txt`.

### 8.1 Rechenzeit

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
- Daraus T5: Bis 100.000 Ziele 16 Stichtage (≤ 1 s), darüber 8.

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
Stunden nicht.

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
  Ø 91 min, 44,2 % andere Stufe** (Grund für F4).
- Band je Stufe (Mittel der Zellen, h): sonnig M 5,9 · A 8,3 · M 9,1 ·
  J 9,8 · J 9,5 · A 8,2 · S 6,0 · O 3,3; halbschattig 4,0 · 5,6 · 4,6 ·
  5,3 · 5,0 · 4,0 · 2,7 · 1,4; schattig 2,9 · 3,8 · 1,3 · 1,6 · 1,5 · 1,1 ·
  0,9 · 0,5. (Im April wird es unter den kahlen Kronen heller als im Mai.)
- Tageszeit (ab 1 h Sonne): vor allem vormittags 25 %, vor allem
  nachmittags 21 %, beides 50 %, unter 1 h 4 % – alle drei Sätze kommen
  vor.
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
- Prüfung des Skills „dataviz“: Farbsehschwäche-Abstand (OKLab) 21,3,
  normal 23,0 – bestanden. Als Rangfolge: Helligkeit fällt durchgehend,
  Schritte groß genug – bestanden; „ein Farbton“ (warm → kühl, 173°) und
  „helle Stufe hebt sich vom Papier ab“ (1,56 : 1, verlangt 2 : 1) nicht
  bestanden. Beides bewusst: Gelb = Sonne, Blau = Schatten ist sofort
  verständlich; Ausgleich durch kräftige Grundstücksgrenze, Schraffur je
  Stufe in „Skizze“ und Text in Legende, Karte und Steckbrief (die Stufe
  hängt nie an der Farbe allein). In S7 mit Bildern unter
  nachgestellter Farbsehschwäche prüfen (wie Teil A der Planansicht).

### 8.7 Was der Versuch nicht zeigt

- Zeiten am iPhone (nur Node; Faktor 1,3 aus Schritt 4) – Probe P5.
- Wie gut die Annahmen zu echten Gärten passen (Stammraum, Laub) – nur
  der Probegarten und Fotos (P14) zeigen es.
- Absolute Stunden an echten Daten mit 60 m Rand – erst nach P1.

---

## 9 Quellen

- Recherchen (Werkstatt, nicht im Projekt): `werkstatt5/sonne/versuche/`
  (Sonnenstand, Verfahren, Einflüsse, Siedlung, Schattenprobe, Zeit),
  `werkstatt5/boden/notizen.txt`, `werkstatt5/nutzen-darstellung/`
  (Rechnung, Farben, Skizze), `werkstatt5/einbau/` (Rechenzeit an echten
  Höhen, Rand, Kette bis zu den Umrissen, gleiche Höhen in zwei
  Rahmen); eigener Versuch `werkstatt5/entwurf/`.
- Code (nur gelesen): `src/hoehen.js` (`ladeHoehen`, `rahmenUm`,
  `MAX_SEITE_ZELLEN`, Stufen), `src/bestand.js` (`holeGebaeude`,
  `COUNT=500`), `src/luftbild.js` (`infoAdresse`), `src/plandaten.js`
  (`nordWinkelAn`, `steckbriefVon`, `STANDARD`), `src/planblatt.js`
  (`PLAN_TYPEN`), `tests/planblatt.test.mjs` (Z12),
  `tests/hoehen-nachbau.cjs`; Schritt 4: `src/analysebild.js`
  (`neueAblage`), `src/umriss.js`, `src/gaerten.js` (Format 6) auf
  `arbeit-schritt4-einbau`.
- NOAA Solar Calculation: https://gml.noaa.gov/grad/solcalc/calcdetails.html,
  https://gml.noaa.gov/grad/solcalc/solareqns.PDF
- NREL SPA (Prüffall): https://midcdmz.nrel.gov/spa
- astronomy-engine (MIT, Bezug): https://www.npmjs.com/package/astronomy-engine
- UMEP (Durchlässigkeit 3 %, Laub Tag 97–300, Stammraum 25 %):
  https://github.com/UMEP-dev/UMEP-processing/blob/main/processor/shadow_generator_algorithm.py
- Konarska u. a. 2014, Theor Appl Climatol 117:363–376 (Abstract):
  https://peeref.com/zh/works/15950991
- Lindberg & Grimmond 2011: https://link.springer.com/doi/10.1007/s00704-010-0382-8
- Phänologie (DWD-Mittel): https://www.wetterdienst.de/Deutschlandwetter/Thema_des_Tages/5363/phaenologie-und-temperatursummen
- Modul-Worker in Safari: https://caniuse.com/mdn-api_worker_worker_ecmascript_modules
- Stufen für Gärtner: https://www.rhs.org.uk/garden-design/shade-gardening,
  https://extension.psu.edu/planting-in-sun-or-shade,
  https://chicagobotanic.org/plant-information/sunlight-hours,
  https://www.gartenjournal.net/halbschatten
- Rasen und Gemüse (Recherche „Nutzen“): https://almanac.com/shade-garden-and-plant-shade-definitions,
  https://fieldreport.caes.uga.edu/publications/C1032-4/drawing-a-landscape-plan-site-analysis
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
