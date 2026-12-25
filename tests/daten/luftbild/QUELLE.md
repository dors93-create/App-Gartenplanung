# Echte Luftbilder für die Abstimmung (Schritt 4, C11) – Quelle

Antworten der Landesdienste für drei **öffentliche Orte** – zum Nachstellen
der Schwellen von Schritt 4 („Rasen und Wege“, Zauberstab) an echten Bildern.
Gelesen werden sie mit `tests/luftbild-echt.mjs` (genau die Eingaben, die die
Bausteine in der App bekämen; Selbstprüfung: `node tests/luftbild-echt.mjs`).

## Herkunft

- **Geobasis NRW**, abgefragt über genau die Anfragen der App (Bausteine aus
  `src/` von Commit `0257604`, Zweig `claude/wip-schritt4`):
  - Luftbild: WMS `https://www.wms.nrw.de/geobasis/wms_nw_dop`, Ebenen
    `nw_dop_rgb` (Farbbild) und `nw_dop_cir` (Infrarotbild: Rot = Nahes
    Infrarot, Grün = Rot, Blau = Grün), beide als PNG mit **demselben
    Rahmen**, 0,15 m je Bildpunkt auf dem festen 0,15-m-Gitter, EPSG:25832,
    Bild oben = Norden; Flugdatum je 1-km-Kachel aus der Ebene
    `nw_dop_utm_info` (GetFeatureInfo).
  - Höhen: WMS `https://www.wms.nrw.de/geobasis/wms_nw_ndom`, Ebene `nw_ndom`
    mit dem feinen Farbstil von `hoehen.js` (0,25 m je Bildpunkt, 2 × 2 je
    0,5-m-Zelle), Stand der Daten aus `nw_ndom_info`.
  - Kataster: WFS `https://www.wfs.nrw.de/geobasis/wfs_nw_alkis_vereinfacht`,
    `ave:Flurstueck` und `ave:GebaeudeBauwerk` (GML 3.2, EPSG:25832), Kasten =
    Rahmen der Höhen (bei den Gärten: Flurstück + 15 m, auf ganze Meter).
- **Mit dem iPhone über die Hol-Seite geholt am 24.12.2026**
  (`public/luftbild-holen.html`), alle Antworten in der ersten Runde, Status
  200, mit CORS-Freigabe. Laut Selbstauskunft des Dienstes liefert er Bilder
  bis 5.000 × 5.000 Bildpunkte (PNG, JPEG, TIFF) – die Auskunft selbst liegt
  nicht hier (kein Test braucht sie).
- **Bereinigt:** In den Kataster-Antworten ist jede `<lagebeztxt>` geleert
  (Adressen Dritter) – sonst ist jede Datei Byte für Byte die Antwort des
  Dienstes (Ausnahme: die abgeleiteten Rest-Bilder, siehe unten). Keine
  Gerätedaten, keine Adressen.

## Lizenz

Datenlizenz Deutschland – Zero – Version 2.0
(<https://www.govdata.de/dl-de/zero-2-0>). Quelle: Geobasis NRW.

## Die drei Orte

| Ort | Rahmen Luftbild (EPSG:25832: West, Süd, Ost, Nord) | Bildpunkte | Grundstück | Flugdatum (Kachel) | Stand der Höhen |
|---|---|---|---|---|---|
| `coesfeld-garten` | 373366,50 · 5757244,50 · 373441,35 · 5757304,20 | 499 × 398 = 198.602 | echtes Flurstück: Gemarkung Coesfeld-Stadt, Flur 34, Flurstück 50 (Kennzeichen `05516803400050______`, 844 m²), Rahmen mit 15 m Rand wie in der App | 07.04.2026 (`373_5757`) | Oberfläche (bDOM) 29.06.2024, Gelände (DGM) 10.03.2024, Kachel `ndom50_32373_5757_1_nw_2024` |
| `coesfeld-block` | 373332,00 · 5757201,90 · 373434,00 · 5757304,05 | 680 × 681 = 463.080 (über der Grenze der App von 400.000) | keins – der ganze Wohnblock (102 m × 102 m, genau der Rahmen von `tests/daten/hoehen/A_coesfeld_block.*`), nur zum Messen | 07.04.2026 (`373_5757`) | wie oben |
| `roxel` | 399156,00 · 5756955,00 · 399249,00 · 5757048,00 | 620 × 620 = 384.400 | **gedacht**: das Quadrat 399171–399234 × 5756970–5757033 (63 m × 63 m, kein Flurstück; nahe dem Ortskern von Münster-Roxel, gewählt mit einer Suche bei OpenStreetMap), Rahmen mit 15 m Rand | 27.02.2026 (`399_5756` und `399_5757`) | bDOM 25.06.2024, DGM 20.01.2024, Kachel `ndom50_32399_5757_1_nw_2024` |

Rahmen der Höhen und Kasten des Katasters (ganze Meter):
`coesfeld-garten` 373366 · 5757244 · 373442 · 5757305 (Höhenbild 304 × 244),
`coesfeld-block` 373332 · 5757202 · 373434 · 5757304 (408 × 408),
`roxel` 399156 · 5756955 · 399249 · 5757048 (372 × 372).
Kataster: `coesfeld-garten` 14 Flurstücke, 15 Gebäude · `coesfeld-block` 22
Flurstücke, 43 Gebäude · `roxel` 44 Flurstücke, 26 Gebäude (keine
unterirdischen). Das Flugdatum meldet der Dienst mit „Bodenauflösung 0.10,
Photometrie RGBI, 8 Bit pro Kanal“.

## Der Garten liegt (fast) im Block – nicht doppelt abgelegt

Nachgeprüft: Auf der Überlappung sind Farb- und Infrarotbild des Gartens
**bitgleich** zum Block (178.650 von 178.650 Bildpunkten – dasselbe
0,15-m-Gitter). Der Rahmen des Gartens ragt aber über den Block hinaus: ein
Streifen von 49 Bildpunkten (7,35 m) im Osten und eine Zeile (0,15 m) im
Norden – 19.952 Bildpunkte (10 %). Darum liegen vom Garten nur diese Reste da
(`coesfeld-garten-farbe-rest.png`, `coesfeld-garten-infrarot-rest.png`:
Rahmen des Gartens, alles, was im Block liegt, durchsichtig). Der Lader setzt
den Garten aus Block und Rest wieder zusammen und prüft die Bildpunkte gegen
die Prüfsumme, die das iPhone beim Lesen bestimmt hat. Gespart: rund 1,03 MB
(die Originale hatten 556.196 und 575.065 Bytes).

Ebenso nicht doppelt: Die Höhen des Blocks und der Stand der Höhen in
Coesfeld sind **Byte für Byte** die Dateien der Probe vom 23.12.2026 –
`tests/daten/hoehen/A_coesfeld_block.png` und `tests/daten/hoehen/coesfeld_info.xml`;
der Lader liest sie von dort. Auch die Höhenbilder von Garten und Block sind
auf ihrer Überlappung bitgleich (65.280 Bildpunkte). Das Flugdatum der Kachel
`373_5757` kam für Garten und Block gleich (eine Datei für beide).

## Dateien und Prüfsummen (SHA-256)

| Datei | Bytes | SHA-256 | Inhalt |
|---|---|---|---|
| `coesfeld-block-farbe.png` | 1.286.286 | `4a784e60388f0c1da861c6dec1fb1c51f4551702acf08d50ca896306f32567a9` | Farbbild des Blocks (RGBA, unverändert) |
| `coesfeld-block-infrarot.png` | 1.341.497 | `ae961e95cee3b65c9782dc46c88529ea5e8cc99f4019e2a61ac28663bc49c00f` | Infrarotbild des Blocks (unverändert) |
| `coesfeld-block-flurstuecke.xml` | 33.462 | `3a94f07b3adc89d7c4cb947c75f09a51c99f2a921438dd85b3d4596100b9077f` | Flurstücke im Block (bereinigt) |
| `coesfeld-block-gebaeude.xml` | 40.872 | `3d9e22da2ff5d2a4829608d9fc384c889f0aabcac18dd9b3eb6aafb45ad85651` | Gebäude im Block (bereinigt) |
| `coesfeld-flugdatum-373_5757.xml` | 741 | `35d0e42e0e457e71994cc14d28290b5cceb4b65afe70853961a3aa1b72de353a` | Flugdatum der Kachel 373_5757 (Garten und Block, unverändert) |
| `coesfeld-garten-farbe-rest.png` | 51.171 | `9c9b52d8263802335d9a4ffa3dab80378bb338b158ed601e569f161c3eb2b396` | abgeleitet: Farbbild des Gartens außerhalb des Blocks |
| `coesfeld-garten-infrarot-rest.png` | 49.830 | `bcb410a56d67dd00fc58efd77471e93e5643881ac01a66c9a8fdac9f21ddcb98` | abgeleitet: Infrarotbild des Gartens außerhalb des Blocks |
| `coesfeld-garten-hoehen.png` | 11.843 | `619f5e80e1faa09141204fa63653b7fe0cfa1cdadfedb57ad8f59bc9ee6a120c` | Höhen (nDOM, fein) des Gartens (unverändert) |
| `coesfeld-garten-flurstuecke.xml` | 21.395 | `e5698d0e2c3538f404b66e33757d498c46c40278a8b97f392f4bb15a9d6533db` | Flurstücke um den Garten (bereinigt) |
| `coesfeld-garten-gebaeude.xml` | 14.921 | `1214447616659792aaa3c0829af51cec5ccfa72d9127fc9635903742deb1b9ea` | Gebäude um den Garten (bereinigt) |
| `roxel-farbe.png` | 1.045.030 | `48fffec8640b0b10b7b00e7ccf387ae914b15e66442d1a4f4f568d64d28a04eb` | Farbbild (unverändert) |
| `roxel-infrarot.png` | 1.016.212 | `7cad68e329ee1d407589b542fe005972ca2509da0c131f418c55b537939f43f5` | Infrarotbild (unverändert) |
| `roxel-flugdatum-399_5756.xml` | 741 | `7b50685b83a3ab540747fc6f313c8e0a7afa0f2c01309fcfc3a0ce05855b2042` | Flugdatum Kachel 399_5756 (unverändert) |
| `roxel-flugdatum-399_5757.xml` | 741 | `98e0ad3c22aeb9788cd5446cb0253f8f6542d49107e71d1f80c6819b21eac638` | Flugdatum Kachel 399_5757 (unverändert) |
| `roxel-hoehen.png` | 19.217 | `b756f89c6e5fd1bcd9c6f9981d3e24b04a453cb6591bd3c69937e6dc471b7208` | Höhen (nDOM, fein) (unverändert) |
| `roxel-hoehen-stand.xml` | 802 | `579c0c56e298e6c3c52454f63e535b2e94dc6153d200f86a98f2142be0160244` | Stand der Höhen (unverändert) |
| `roxel-flurstuecke.xml` | 79.037 | `40253d851e0ee08483fd9d87cf1fb9b9ac442fa0a83c3ee1e593f4a836aa14b3` | Flurstücke (bereinigt) |
| `roxel-gebaeude.xml` | 31.801 | `e7490b89548d4b14b88aa64e34f4b45449c559860f94094efa24eac64f711dff` | Gebäude (bereinigt) |
| `../hoehen/A_coesfeld_block.png` | 24.730 | `145b79c91d14376cbfaa7702ff0eacd2f1762adc1d3504b4113d9160d73045da` | Höhen des Blocks (Antwort vom 24.12. = Probe vom 23.12.) |
| `../hoehen/coesfeld_info.xml` | 802 | `26ab9ea25152d1160d8aed799a1c8f05299376999e16599ffb500d3fa0350bd8` | Stand der Höhen in Coesfeld (Garten und Block, = Probe vom 23.12.) |

Die Originale (so, wie der Dienst sie schickte – Prüfsummen aus dem Bericht
der Hol-Seite) der bereinigten und der abgeleiteten Dateien:

| Datei | Original (SHA-256) |
|---|---|
| `coesfeld-block-flurstuecke.xml` | `3c663335fd3e56606c4db6462dbecaa11f8cefc1d89351fbbcabdc2775e5d9f7` |
| `coesfeld-block-gebaeude.xml` | `a9ad01a4e7d6c25bbbf9fbb95dc1e8e9a361e2e7e0e645826f1b5adf52271ff5` |
| `coesfeld-garten-flurstuecke.xml` | `97bc9a613c48997a083624066e394e796abe67566d4530ac9fea7958dbebde8c` |
| `coesfeld-garten-gebaeude.xml` | `0c886361678cad538db289def78474b4a6606ad318cab389bd8dfb0f1cb97128` |
| `roxel-flurstuecke.xml` | `49cdee06fc4d4f10e49ddc6f483dd79dbeace18910a312bc3c10a9fbc73e4be0` |
| `roxel-gebaeude.xml` | `17092c6255cc14ecb90b353fedd2d7759a77a42dc63503aa1da7737ca3790c1e` |
| Farbbild des Gartens (→ Block + `coesfeld-garten-farbe-rest.png`) | `eab810a2103e795f8fe09e9062f92856f9eb43be11dccb6fcd874e8fc0224d1c` (556.196 Bytes) |
| Infrarotbild des Gartens (→ Block + `coesfeld-garten-infrarot-rest.png`) | `42c2f729aa0b0a9863ea53609c0a0665b093bb1570ba4a82920aad375bd68791` (575.065 Bytes) |

## Die Wahrheit – von Hand eingezeichnet (25.12.2026)

Zum Messen der Bausteine gibt es für Coesfeld und Roxel je eine **von Hand
eingezeichnete Wahrheit** – gezeichnet am 25.12.2026, **unabhängig von den
Bausteinen**: Wer sie zeichnete, hat `flaechen.js`, `zauberstab.js`,
`flaechenvorschlaege.js` und `umriss.js` weder gelesen noch aufgerufen und
ihre Ergebnisse nicht angesehen. Grundlage waren nur die Dateien oben (Farb-
und Infrarotbild, Höhen, Flugdatum, Kataster).

So ist sie entstanden:

- **Stichprobe:** zufällig gezogene Bildpunkte (Startwert 20261225, ohne
  Zurücklegen, nicht mitten in Gebäuden des Katasters). Coesfeld: 320 Punkte
  über den ganzen Block, geschichtet – 107 im Garten `coesfeld-garten`
  (Flurstück 50, ein Punkt je 6,7 m²), 197 auf den übrigen Wohnflurstücken
  (einer je 34,8 m²), 16 auf Straßenflurstücken (einer je 51 m²); das Gewicht
  für Flächenanteile steht je Punkt (`dichte_je_m2`). Roxel: 280 Punkte,
  187 im gedachten Grundstück, 93 im Rand (Straßen und Wege mit Gewicht
  0,35, Mindestabstand 5 Bildpunkte).
- **Angesehen:** jeder Punkt in vergrößerten Ausschnitten (4- bis 9-fach),
  Farbe und Infrarot nebeneinander, dunkle Ausschnitte aufgehellt, dazu die
  Höhe; danach alles noch einmal über dem Farbbild nachgeprüft und
  nachgebessert.
- **Klassen** je Punkt: `rasen`, `rasen-schatten`, `befestigt`,
  `befestigt-schatten`, `pool`, `wasser` (Teich), `beet-erde`, `gehoelz`,
  `dach` (auch nicht im Kataster und Dachüberstände), `strasse`,
  `fahrzeug`, `sonstiges`, `unklar` – je mit `sicher` (ja/nein) und einem
  Vermerk. Unsicher sind in Coesfeld 190 von 320 Punkten, in Roxel 161 von
  280 (vor allem Schatten, kahle Kronen, Kanten). Es gab keinen zweiten,
  unabhängigen Zeichner.
- **Flächen** (Umrisse auf 1–2 Bildpunkte, UTM und Bildlage): Coesfeld 10
  (Pool, zwei Wege, drei Rasen, Stellplatz, Terrasse, Beet und Teich – die
  beiden letzten „nicht vorschlagen“), Roxel 7 (Stellplätze, Platz, Wege,
  Hochbeete „nicht vorschlagen“). Rasen ist in Roxel keiner zu sehen.
- **Wege-Breiten** als Querlinien (Kanten auf halber Höhe des
  Helligkeitsprofils): Coesfeld 6 Wege (0,9 bis 1,6 m), Roxel 2 Wege mit je
  3 Querlinien (1,05 bis 1,15 m und 0,9 m).
- Keine Gerätedaten, keine Adressen.

| Datei | Bytes | SHA-256 |
|---|---|---|
| `coesfeld-wahrheit.json` | 158.609 | `46adf16c72107b1914be02ff6998e1d6a9edd8df55e8c62abb2a8faf140ccf7d` |
| `roxel-wahrheit.json` | 161.219 | `1139ce4f2c31d9efed678a8bdd222c3a974ecfbd941bce1d6ab6aec377dc8759` |

Die Wahrheit wird nicht nachträglich geändert – auch nicht, wo sie
unbequem ist. Hält jemand einen Punkt für falsch beschriftet, gehört das in
den Bericht der Abstimmung (Bauplan, Abschnitt „C11 – Ergebnis“), nicht in
die Datei.

Einzige Ausnahme (25.12.2026, nach der Prüfung der Abstimmung): Aus
Rücksicht auf die Leute, die dort wohnen, sind die Vermerke zu Gegenständen
in den Gärten allgemein gefasst – „runder Gegenstand“ statt der Sache,
„helles Auto“ statt der Farbe, ohne Vermutungen über Spielsachen oder
Möbel (33 Vermerke; vorher `coesfeld-wahrheit.json` 158.684 Bytes, SHA-256
`4c005ca4…`, `roxel-wahrheit.json` 161.240 Bytes, `129168d4…`). Klassen,
Lage, „sicher“, Flächen und Querlinien sind unverändert; alle Messwerte
gelten weiter. Für die Tests zählen nur Klasse, „sicher“ und Lage – neue
Vermerke beschreiben nur, was für die Klasse zählt (Stoff, Schatten,
Höhe), nicht, was in einem Garten herumsteht.

### Bekannte Abweichungen (Prüfung vom 25.12.2026)

Zwei Prüfungen haben die Wahrheit gegengelesen – eine davon blind (je Ort
40 Punkte neu beschriftet, ohne die Klassen vorher anzusehen):
Übereinstimmung in der Gruppe (Rasen, befestigt, sonst) Coesfeld 29 von
40, Roxel 32 von 40; auf den sicheren Punkten 15 von 16 und 18 von 19.
Flächen F03, F04, F06 und der Parkhof stimmen auf 1 bis 2 Bildpunkte, die
nachgemessenen Wegbreiten auf 0,03 bis 0,1 m. Wo es um Rasen geht, neigt
die Wahrheit bei tiefem Schatten und an Kanten zu „Rasen“ – jedes Mal bei
einem unsicheren Punkt. Fraglich (die Datei bleibt, wie sie ist):

| Punkt | Klasse laut Wahrheit | Werte im Bild | eher |
|---|---|---|---|
| Coesfeld 6 | Rasen, sicher („Rasenrand unter der Steinkante“) | R 155, G 158, B 140, NIR 212, NDVI 0,16, hell 151 | ein Mischbildpunkt an der Steinkante |
| Coesfeld 184 | Rasen, unsicher | NDVI 0,10, hell 185 | Kies |
| Coesfeld 56 | Rasen im Schatten, unsicher | NIR 69, NDVI 0,16 | Pflaster im Schatten (dort NIR um 63, NDVI bis 0,14; Rasen im Schatten NIR 146, NDVI 0,43) |
| Coesfeld 58 | Rasen im Schatten, unsicher | NIR 67, NDVI 0,14 | ebenso |
| Coesfeld 149 | Rasen im Schatten, unsicher | Höhenmodell 1,85 m | ein Strauch |
| Roxel 87, 88, 92, 94 | Rasen im Schatten, unsicher | R 11 bis 20, G 31 bis 34, NIR 26 bis 31 | nicht von Pflaster im Schatten zu unterscheiden |
| Coesfeld F07 („Beet“) | Fläche, nicht vorschlagen | NDVI 0,19, Höhenmodell 3 bis 5 m | ebenso gut kahle Sträucher |

So berücksichtigen die Prüfungen das (`tests/luftbild-echt.test.mjs`): Die
Grenzen liegen mit Abstand unter dem Erreichten. Die Punkte 56 und 58
liegen in befestigten Vorschlägen und drücken dort die Präzision im Garten
(9 von 13; ohne sie 9 von 11) – die Grenze ist 60 %. Roxel 87 bis 94
liegen in keinem Vorschlag. Dazu nennt der Test die Zahlen auch nur auf
den sicheren Punkten und nach der Fläche gewichtet (die Stichprobe ist im
Garten fünfmal so dicht wie sonst im Block).

## Prüfsummen der Bildpunkte

Prüfsummen der Bildpunkte (RGBA, Zeile für Zeile von Nordwest), wie das
iPhone sie mit dem PNG-Leser von `hoehen.js` gelesen hat – der Lader prüft
sie bei jedem Laden:

| Ort | Farbbild | Infrarotbild |
|---|---|---|
| `coesfeld-garten` | `e6f837c2eea1196dbd7e7be8b2e80ab7c47a02b0380a8b1f7921fe0d7d9894ce` | `dffb816e9e75075c2c404a921f7ece67a3948922e755c77a79e691184f9938d0` |
| `coesfeld-block` | `a4eb5ada7a91a4a3deebd45b51ae2c707532aacdb4ed635c49bf33c9e1f4a646` | `7bd758e4093f4e10a1ae842859a062bd888f89836496fab33af6bbd70580996a` |
| `roxel` | `54c6021f51b217c6c72e42f40d77939e5aaa93095db04265a78531a9867fee5c` | `8d080c26433b25829bdc4aee8f9b345c11a2372c410cce57f5dc66cdc0a23b0c` |
