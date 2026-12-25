# Grünriss

Ein **Garten-Planungstool** für Privatleute in NRW. Nutzer:innen sollen auf dem
aktuellen Luftbild ihres Grundstücks ihren Garten planen können.

Diese Datei gibt einen kurzen Überblick und hält die Konventionen fest, damit
auch Nicht-Programmierer:innen dem Projekt folgen können.

## Aktueller Stand

Zwei Zählungen: Die Grundlagen der App heißen „Schritt 1“, „Schritt 2“ und
„Schritt 3a“ (so stehen sie auch im Code). Seit dem Ist-Zustand im Dezember
2026 gilt für alles Weitere ein eigener **Fahrplan** in fünf Schritten:
Fahrplan-Schritt 1 (Gebäude aus dem Kataster, Flugdatum, Sommerbild),
Fahrplan-Schritt 2 (Bäume, Hecken, Gartenhäuser aus dem Höhenmodell) und
Fahrplan-Schritt 3 (Planansicht „Plan ansehen“) sind umgesetzt, die
Schritte 4 und 5 stehen unten unter „Geplant“.

**Schritt 1 ist umgesetzt:**

- Bildschirmfüllende, interaktive Karte (MapLibre GL JS).
- Hintergrund: NRW-Luftbild (DOP) als WMS-Layer `nw_dop_rgb` vom Dienst
  `https://www.wms.nrw.de/geobasis/wms_nw_dop`, angefordert als JPEG-Kacheln
  (je nach Bildinhalt etwa 6- bis 15-mal kleiner als PNG).
- Suchfeld mit Adresssuche (Geocoding) über die kostenlose Nominatim-API,
  inkl. Vorschlägen während des Tippens. Die Suche ist auf NRW begrenzt (nur
  dort gibt es Luftbild und Kataster); unter den Treffern steht die
  Quellenangabe für OpenStreetMap. Die Karte fliegt sanft zur Adresse.
- Oberfläche komplett auf Deutsch.

**Schritt 2 ist umgesetzt – Grundstück auswählen:**

- Über das untere Bedienfeld auf das eigene Grundstück tippen. Mehrere
  Flurstücke sind möglich: erneutes Antippen eines markierten Flurstücks hebt
  die Markierung wieder auf (Umschalten).
- Das amtliche Flurstück wird aus dem NRW-Kataster (ALKIS) geholt:
  WFS `wfs_nw_alkis_vereinfacht`, Objektart `ave:Flurstueck`.
  Der Dienst erlaubt direkten Browser-Zugriff (CORS) und liefert GML (XML)
  in EPSG:25832 (UTM, Meter).
- Nach „OK" wird alles außerhalb der gewählten Flurstücke weiß ausgeblendet;
  jedes Flurstück wird bemaßt (Seitenlängen in Metern) und die Gesamtfläche in
  m² angezeigt – direkt aus den UTM-Koordinaten gerechnet (amtlich genau).
  Führt das Kataster eine andere amtliche Fläche (sie stammt oft aus älteren
  Vermessungen), steht sie dabei: „Fläche 2.146 m² (amtlich 2.149 m²)“.

**Schritt 3a ist umgesetzt – Objekt-Editor:**

- Nach „Garten erfassen" können Objekte selbst eingetragen werden:
  Flächen (Haus, Gartenhaus, Gewächshaus, Carport, Stellplatz, Terrasse, Weg,
  Pool, Beet, Rasen) wahlweise frei zeichnen oder als Rechteck – es steht
  gerade auf dem Bildschirm, auch auf einer gedrehten Karte. Werden die Ecken
  „über Kreuz“ angetippt, verbindet der Editor sie der Reihe nach (mit
  Hinweis). Bäume als Kreis (Mittelpunkt + Radius): Das Werkzeug bleibt
  gewählt, jeder Tipp setzt den nächsten Baum, so groß wie der Baum, dessen
  Größe zuletzt gesetzt oder geändert wurde (auch nach „Rückgängig“ – ein
  zurückgenommener Name ändert daran nichts); „Fertig“ beendet das Setzen.
  In einer engen Reihe zählt jeder Tipp – auch zügig getippt und auch einer
  auf den Griffen des eben gesetzten Baums (selbst wenn der Finger dabei ein
  wenig verrutscht); ein kleiner Fingerzug an diesen Griffen (ab etwa 8
  Bildpunkten) setzt dagegen keinen weiteren Baum. Zaun und Hecke als Linie:
  Punkte antippen, „Linie fertig“ (Speicherform `art: "linie"`, offene
  Punktfolge) – der Zaun ein dünner Strich, die Hecke so breit, wie sie ist
  (siehe „Hecken in echter Breite“).
- Beim Zeichnen zoomt ein Doppeltipp die Karte nicht – auch nicht der, mit
  dem eine Form fertig wird. Ein Tipp (fast) auf den zuletzt gesetzten Punkt
  oder Baum zählt nicht – bei Bäumen auch der zweite Tipp eines Doppeltipps
  mit etwas verrutschtem Finger (bis 12 Bildpunkte daneben, binnen 0,3 s; ein
  versehentlicher Doppeltipp setzt also nichts doppelt). Lag der zweite Tipp
  ein Stück daneben, sagt die Leiste das – vielleicht war der nächste Baum
  einer sehr dichten Reihe gemeint (dann etwas langsamer tippen). Ecken
  dürfen dagegen schnell nacheinander und nah beieinander liegen. Wer mit
  Absicht so nah an die vorige Ecke tippt (eine sehr kleine Form), bekommt
  einen Hinweis: vorher hineinzoomen. Ein Tipp auf die erste Ecke schließt
  eine frei gezeichnete Fläche (wie „Fläche fertig“) – am Handy auch einer
  bis 12 Bildpunkte daneben, mit der Maus nur ein Klick auf den Punkt selbst
  (bis 9 Bildpunkte; ab drei Ecken ist der erste Punkt dafür etwas größer
  gezeichnet). Fehlt aber noch eine Ecke, die selbst nah an der ersten
  liegt, ist ein Tipp auf sie diese Ecke – die Fläche wird nicht still ohne
  sie angelegt. Das erkennt der Editor an der Lage des Tipps und der Form,
  die schon gezeichnet ist (`ersteEckeTipp` in `formen.js`):
  - Ein Tipp auf den Punkt selbst schließt immer – auch einen runden Teich
    oder ein Beet mit einem sanften Knick: mit dem Finger bis 4 Bildpunkte
    daneben, mit der Maus ein Klick auf den ganzen Punkt, so wie er zu sehen
    ist (7 Bildpunkte).
  - Ein Tipp auf die zuletzt gesetzte Ecke zählt nicht – auch nicht, wenn sie
    nah an der ersten liegt: Ein Doppeltipp, mit dem eine solche Ecke gesetzt
    wird, schließt die Fläche nicht.
  - Eine Öffnung in einer geraden Seite – eine Nische im Haus, ein Abzweig
    am Weg, ein Schlitz im Beet –, an einer ihrer Ecken begonnen und zuerst
    außen herum gezeichnet: Beim Schließen läge die erste Ecke mitten auf
    einer geraden Seite. Dann ist ein Tipp auf die Schluss-Seite die andere
    Ecke der Öffnung.
  - Ergäbe er als Ecke keinen Sinn (der Rand kehrte an ihm um, die erste Ecke
    läge auf einer Geraden, eine neue Seite kreuzte eine andere), schließt
    er – etwa bei einem Eckbeet, an einer spitzen Ecke begonnen.
  - Liegt er bei einer rechtwinkligen Form dort, wo die Ecke einer Stufe
    fehlt – die Schluss-Seite liefe schräg, mit ihm als Ecke dagegen parallel
    zu den Seiten (eine L-Terrasse oder ein Haus, an ihrem Absatz begonnen;
    ein L- oder U-Weg; die vierte Ecke eines Wegs, auch mit schrägem Ende) –,
    wird er diese Ecke. (Die erste Seite muss dafür selbst parallel zu den
    Seiten laufen – sonst ist die erste Ecke eher der Knick einer schrägen
    Seite.) Hat die Form auch schräge Ecken (Fase, Erker, Giebel, eine leicht
    geknickte Seite) oder läuft ihre letzte Seite schräg, könnte die schräge
    Schluss-Seite gewollt sein: Dann zählt der Tipp nicht, und die Leiste
    sagt, was hilft („Fläche fertig“ oder hineinzoomen). Keine Stufe ist es,
    wenn die Schluss-Seite genau so läuft wie eine lange Seite der Form (ein
    Beet an einem geknickten Zaun, am Knick begonnen) – oder wenn sie nur
    wenig schräg läuft gegen die Größe der Fläche (ein Rasen an einer
    schiefen Grundstücksgrenze, ein Trapez mit einer leicht schrägen Kante):
    Dann schließt der Tipp.
  - Entstünde beim Schließen an der ersten Ecke eine spitze Zacke (das Ende
    eines schmalen Wegs fehlt noch), schließt nur ein Tipp bis zur halben
    Breite dort; weiter daneben wird er eine Ecke. Entstünde die Zacke an der
    letzten Ecke (und der Tipp liegt deutlich neben der Schluss-Seite), lässt
    sich nicht sagen, was gemeint war: Ein Eckbeet, am rechten Winkel
    begonnen, sieht genauso aus wie ein Trapez-Beet, dem die vierte Ecke noch
    fehlt. Ein Tipp dort weiter daneben als die halbe Breite zählt dann
    nicht, und die Leiste sagt, was hilft.
  - Sonst ist die Fläche fertig: Ein Tipp bis 12 Bildpunkte daneben schließt
    – auch bei einem kleinen Beet und auch, wenn irgendwo eine kurze Seite
    ist (ein Absatz an der Terrasse, ein Versatz am Haus).
  Der erste Punkt ist nur dann größer gezeichnet, wenn jeder Tipp auf ihn
  schließt. Ein Tipp, der nicht schließt, aber ganz nah daneben liegt (bis
  6 Bildpunkte), zählt gar nicht – die Leiste sagt, was hilft. Nicht
  unterscheiden lässt sich eine Fase direkt an der ersten Ecke von einer
  Stufe, deren Ecke noch fehlt: Ein Tipp dorthin, wo die Stufen-Ecke läge,
  wird eine Ecke („Rückgängig“ nimmt sie zurück). Ebenso wenig ein fertiges
  kleines Dreieck, Trapez oder Parallelogramm, an seiner spitzen Ecke
  begonnen, von einem schmalen Stück, dessen Ende noch fehlt: Ein Tipp mehr
  als die halbe Breite neben der ersten Ecke, dorthin, wo das Ende liegen
  könnte, wird eine Ecke. Und eine kleine Nische mit zwei fehlenden Ecken,
  an ihrer inneren Ecke begonnen, sieht in einem großen Haus aus wie eine
  leicht schräge Seite: Dann schließt der Tipp. Schließt ein Tipp eine
  Fläche zu früh, öffnet „Rückgängig“ sie wieder (siehe dort). Bei einer
  Linie ist ein
  Tipp auf den ersten Punkt ein weiterer Punkt – ein Zaun darf rundherum
  gehen. Was keine Fläche ergibt,
  wird nicht angelegt – ein „Rechteck“ aus zwei Tipps auf gleicher Höhe, eine
  Fläche aus Ecken auf einer Linie; die Leiste sagt dann, was zu tun ist.
- Doppelklicks aus Gewohnheit: Rückt nach einem Klick ein anderer Knopf an
  dieselbe Stelle (etwa „Automatisch ergänzen“ nach „Fertig“), trifft ihn
  der zweite Klick eines Doppelklicks nicht; ein Doppelklick auf einen Typ
  wählt ihn (statt ihn gleich wieder abzuwählen). Zweimal derselbe Knopf –
  etwa „Rückgängig“ – zählt zweimal: Ändert die Leiste nach einem Tipp auf
  „Rückgängig“ oder „Wiederholen“ ihre Höhe, bleiben die beiden runden Knöpfe
  einen Moment (0,8 s) stehen, wo sie waren, und gleiten erst dann an ihren
  Platz. Tippt man in diesem Moment woanders hin (ein Objekt, einen Typ) oder
  dreht das Handy, stehen sie sofort wieder direkt über der Leiste – sie
  schweben nie mitten über der Karte, und ein Tipp dorthin gilt dem, was auf
  der Karte liegt. Gleiten sie dabei unter einen Finger, der noch aufliegt
  (oder eine gedrückte Maustaste), nehmen sie diesen Tipp nicht an – er gilt
  der Karte –, gleich danach aber wieder jeden, auch direkt nach einem Zug
  über die Karte (auch einem ganz kurzen, auch nah an den Knöpfen). Liegt
  ein Finger auf einem der beiden Knöpfe, bleiben sie,
  bis er abhebt – auch wenn sie gerade losgleiten wollten. Auch die Pfeile
  am Rand der Typen-Reihe zählen jeden Tipp. Ein
  Doppelklick auf einen Griff zoomt die Karte nicht (und hebt die Wahl einer
  eben angetippten Ecke nicht gleich wieder auf). Als Doppelklick gilt ein
  zweiter Klick binnen 0,5 s und höchstens 12 Bildpunkte neben dem ersten.
- Bearbeiten: Objekt antippen → ziehbare Griffe als native MapLibre-Marker:
  Ecken verschieben (ein Rechteck bleibt dabei ein Rechteck), an den kleinen
  Punkten zwischen zwei Ecken eine neue Ecke herausziehen, eine Ecke antippen
  und „Ecke löschen“ (ein Griff folgt dem Finger erst ab etwa 8 Bildpunkten,
  der Maus ab 3 – ein Tipp mit leicht verrutschtem Finger bleibt ein Tipp,
  und ein Klick nach einem winzigen Zug mit der Maus gilt dem Griff, nicht
  der Karte daneben: die Auswahl bleibt; ein Griff, auf dem ein Finger ruht,
  rückt nicht weg, und das Objekt folgt beim Ziehen danach genau dem
  Finger),
  bei Bäumen den Radius ändern, eine Hecke breiter oder schmaler ziehen
  (siehe „Hecken in echter Breite“), eine Fläche am Pfeil über
  ihr drehen (ist darüber kein Platz, steht der Pfeil darunter; ändern Leiste
  oder Flächenbilanz ihre Höhe, rückt er mit). Nach „Ecke löschen“ bleibt der
  Knopf ausgegraut an seinem Platz, bis die nächste Ecke angetippt ist: Ein
  zweiter Klick oder ein zweites Entf löscht nie die ganze Fläche. Wird die
  Fläche danach anders geändert (etwa verschoben), verschwinden Knopf und
  Hinweis, und Entf löscht wieder wie gewohnt das ausgewählte Objekt. Das
  Etikett mit Fläche, Durchmesser oder Länge ist zugleich der
  Griff zum Verschieben (eine „Pille“); bei einer Linie steht es neben ihr –
  bei einer geraden zur Mitte des Grundstücks hin (ein Zaun an der Grenze hat
  es innen) –, aber nie unter der Werkzeugleiste, den runden Knöpfen oder der
  Flächenbilanz: Ist dort kein Platz, kommt es auf die andere Seite. Bei
  Flächen und Bäumen steht es in der Mitte; ragte es dort über den Bildrand
  (ein langer Name nah am Rand), rückt es so weit hinein, dass es ganz zu
  sehen ist. Läge es zum Teil unter Leiste, runden Knöpfen oder Bilanz (etwa
  ein langer Name am Südrand eines schmalen Grundstücks), rückt es
  waagerecht daneben – höchstens bis an den Bildrand (am kleinsten Handy
  ragt ein sehr langes dann noch mit seinem Ende unter den Knopf). Gezogen
  wandert das Objekt trotzdem genau so weit wie der Finger. Eine
  Linie trifft auch ein Tipp knapp daneben (bei einer Hecke: neben ihrem
  Band) – liegt
  dort ein Beet oder Baum, gilt dieser, außer der Tipp trifft die Linie fast
  genau. Rote Knöpfe für Abbrechen/Löschen.
- Hecken in echter Breite (Rückmeldung der Nutzerin: Hecken über einen Meter
  dick, „nur als ein Strich gemalt“): Eine Hecke ist auf der Karte ein Band
  im Maßstab – bei jeder Zoomstufe so breit, wie sie wirklich ist, mit runden
  Enden und Ecken, nie schmaler als 5 Bildpunkte. Das gilt schon beim
  Zeichnen, auch für Vorschläge und für die ausgewählte Hecke: Sie scheint
  durch, damit man im Luftbild sieht, ob die Breite passt, und der grüne Rand
  läuft um ihr Band. Ohne gespeicherte Breite gelten 0,8 m (`HECKE_BREITE_M`
  in `typen.js` – ein Wert für Editor, Planansicht und Flächenbilanz); das bloße Öffnen
  eines Gartens speichert nichts.
  - Breite einstellen: Neben der ausgewählten Hecke steht ein runder Griff
    mit Doppelpfeil. Von ihr weg gezogen wird sie breiter, zu ihr hin
    schmaler – nach beiden Seiten, in Schritten von 0,1 m, von 0,3 bis 6 m
    (eine breiter erkannte bleibt, wie sie ist, bis man zieht). Hineingezoomt
    folgt ihr Rand dem Finger; von weitem ändert sie sich langsamer als er
    (höchstens 0,05 m je Bildpunkt), damit sich jeder Schritt treffen lässt
    (`zieheHeckenBreite` in `formen.js`). Die Leiste sagt, wie breit sie ist
    („1,2 m breit – zum Ändern am Doppelpfeil ziehen. …“), beim Ziehen auch
    die Pille. Ein Zug ist ein Schritt für „Rückgängig“; die nächste
    gezeichnete Hecke wird so breit wie die zuletzt eingestellte (wie bei
    Bäumen). Der Griff weicht Ecken, kleinen Punkten, Pille, Leiste, runden
    Knöpfen und Flächenbilanz aus: an der Hecke entlang, auf ihre andere
    Seite oder, bei einer kurzen, über ihr Ende hinaus (`breitenLage`). Noch
    offen: Am kleinsten Handy quer verdecken Leiste und Flächenbilanz fast
    die ganze Karte – dort ist er oft nicht zu erreichen.
  - Jeder Tipp auf das Band trifft die Hecke – nur ein Baum oder Beet, das
    (fast) ganz darin liegt, geht dort vor (sonst käme man nicht mehr
    heran): eines, das nirgends 14 Bildpunkte weit neben das Band ragt
    (`kaumNebenBand`). Hineingezoomt ragt es weiter heraus; dann trifft man
    es an seinem Rand, und die Mitte gehört wieder der Hecke. Ihr Etikett steht neben dem Band, nicht darauf, und
    weicht anderen Etiketten und anderen Hecken aus
    (`heckenEtikettenAusrichten`). Eine schmalere Linie liegt über einer
    breiteren: Ein Zaun, an dem eine Hecke wächst, bleibt zu sehen und
    antippbar.
  - Wird aus der Hecke ein Zaun, zählt ihre Breite nicht mehr, auch nicht in
    der Planansicht (gespeichert bleibt sie – stellt man ihn zurück, ist die
    Hecke wieder so breit).
- Typ und Name: Beim Bearbeiten steht in der Leiste eine Zeile, in der sich
  der Typ umstellen lässt (innerhalb derselben Art: aus der Terrasse wird ein
  Weg, aus der Hecke ein Zaun, aus dem Baum ein Nachbarbaum) und das Objekt
  einen Namen bekommt (höchstens
  40 Zeichen, gespeichert als `name`). Der Name steht dann auf dem Etikett,
  z. B. „Kräuterbeet · 12 m²“ – ein langer gekürzt auf 20 Zeichen („…“;
  gezählt werden ganze Zeichen, so wie man sie sieht: Ein Emoji ist eines,
  auch eine Flagge, eine Familie aus mehreren Teilen oder ein Daumen mit
  Hautfarbe). Enter speichert den
  Namen; am Rechner bleibt man dabei im Feld (die Rücktaste wirkt dann weiter
  auf den Namen, nicht auf das Objekt), am Handy und Tablet geht die Tastatur
  zu – und eine angesteckte Tastatur löscht danach mit Rücktaste oder Entf
  nicht versehentlich das Objekt (erst nach dem nächsten Tipp wieder). Esc im
  Namensfeld beendet die Bearbeitung wie „Fertig“. Gespeichert wird der Name auch, wenn man das Feld gar
  nicht verlässt – etwa beim Anfassen eines Griffs, beim Neuladen der Seite
  oder beim Wechsel in eine andere App.
- Rückgängig und Wiederholen: zwei runde Knöpfe über der Werkzeugleiste, am
  Rechner auch Strg + Z und Strg + Y. Mitten im Zeichnen nimmt „Rückgängig“
  den letzten Punkt zurück. Gleich nach dem Fertigstellen einer frei
  gezeichneten Fläche oder Linie öffnet es sie wieder – mit allen Ecken, zum
  Weiterzeichnen (etwa, wenn ein Tipp sie zu früh geschlossen hat; für eine
  Ecke nah an der ersten dann hineinzoomen). „Abbrechen“ verwirft die wieder
  offene Zeichnung, „Wiederholen“ holt die fertige Form zurück. (Hat man
  inzwischen „Vorschläge prüfen“ getippt, öffnet es nichts wieder, sondern
  nimmt die Fläche einfach zurück – in der Prüf-Karte nimmt „Rückgängig“
  Antworten zurück.) Jeder Stand
  ist der ganze Plan als Text
  (`src/verlauf.js`); mit jedem Öffnen des Editors beginnt der Verlauf neu.
  Weitere Tasten: Esc beendet Zeichnen oder Bearbeiten, Entf löscht das
  ausgewählte Objekt – oder die angetippte Ecke (eine festgehaltene Taste nur
  einmal). Die Tasten wirken auch, solange das Auswahlfeld für den Typ aktiv
  ist – nur im Namensfeld gelten sie dem Text (außer Esc).
- „Restfläche als Rasen": füllt den noch freien Teil des Grundstücks
  (Grundstück minus alle anderen Flächen) mit Rasen – und dieser „Rest-Rasen“
  rechnet mit: Sobald etwas eingezeichnet, verschoben oder gelöscht wird,
  passt er sich von selbst an. Je Garten gibt es höchstens einen
  (Kennzeichnung `rest: true`); von Hand verformen lässt er sich nicht,
  löschen schon. Der Knopf steht beim Rasen-Zeichnen nur vor der ersten Ecke
  da (danach verwürfe er die gesetzten Ecken). Gärten von früher werden beim
  Öffnen umgestellt (Flächen-Verschneidung via `polygon-clipping`).
- Flächenbilanz: Oben im Editor zeigt eine kleine Karte, wie sich das
  Grundstück aufteilt – Bebaut, Befestigt, Wasser, Grün, Noch offen – als
  schmaler Balken und in ganzen m² und Prozent, die zusammen genau die
  Grundstücksfläche bzw. 100 ergeben; darunter die Zahl der Bäume – eigene
  und Nachbarbäume getrennt („1 Baum · 6 beim Nachbarn“, ganz ohne eigene
  „6 Nachbarbäume“; wer nur eigene hat, sieht „3 Bäume“ wie bisher) – und
  die Länge von Hecke und Zaun. Eine Hecke zählt außerdem mit ihrer Fläche
  als Grün: mit dem Band, das der Editor zeichnet – Länge mal Breite, mit
  runden Enden, ohne gespeicherte Breite 0,8 m (`heckenBand` in `bilanz.js`);
  zieht man sie breiter, folgt die Bilanz. Ein Zaun hat keine Fläche. Wo sich
  Flächen überlappen, zählt die obere – eine Hecke also vor Terrasse, Pool
  und Beet, über einem Gebäude aber das Gebäude; was über die
  Grundstücksgrenze ragt, zählt nicht (von einer Hecke auf der Grenze nur
  der Teil innen, von einer beim Nachbarn nichts). Der Rest-Rasen und die
  Etiketten ändern sich durch eine Hecke nicht; „noch offen“ in der
  Planansicht ist dieselbe Zahl wie hier. Am Handy ist die Karte
  zugeklappt (ein Tipp auf den Kopf klappt sie auf); im Querformat steht sie schmal in der linken Ecke, damit das
  Grundstück daneben Platz hat. Wird das Handy gedreht, passt die Karte das
  Grundstück neu ein – außer man hat die Karte inzwischen selbst verschoben
  (das gilt für Gärten aus der Liste wie nach „Garten erfassen“). Beim
  Einpassen bleibt unten so viel frei, wie die Werkzeugleiste höchstens
  braucht – beim Bearbeiten (Zeile „Typ / Name“, Knopf „Ecke löschen“) wie
  beim Zeichnen (Zeile „Frei zeichnen / Rechteck“, „Restfläche als Rasen“,
  „Fläche fertig“), jeweils mit dem längsten Hinweis und den runden Knöpfen
  darüber, dazu etwas Rand (`GRIFF_RAND_PX` in `main.js`). So liegen auch die
  Griffe eines Objekts am unteren Rand des Grundstücks frei. Die runden
  Knöpfe stehen nur rechts über der Leiste: Ein schmales Grundstück (etwa ein
  Reihenhausgarten), das links neben ihnen bleibt, darf fast bis an die
  Leiste selbst reichen und ist so größer zu sehen – fast: Unten und rechts
  bleibt Platz für die Seitenlängen, die außen neben den Seiten stehen
  (`ETIKETT_RAND_UNTEN_PX`, `ETIKETT_RAND_RECHTS_PX`). Von beiden Lagen
  (über Leiste und Knöpfen oder links neben den Knöpfen) gilt die, in der
  das Grundstück größer zu sehen ist. Freigehalten wird unten höchstens gut
  die Hälfte der Karte; stößt am kleinsten Handy schon die Lage über den
  Knöpfen an diese Grenze, gilt bei Gleichstand die links neben ihnen.
  Ausnahme, noch offen: Im
  Querformat am Handy ist die Leiste beim Bearbeiten dafür zu hoch; sie
  verdeckt dann den Süden des Grundstücks – am kleinsten Handy quer (568 ×
  320) auch schon in Ruhe ein Stück, und mit offenen Vorschlägen, seit
  „Plan ansehen“ dort eine eigene Knopfreihe bekommt, deutlich mehr (siehe
  Fahrplan-Schritt 3, „Grenzen“). Das kommt mit der Überarbeitung der
  Handy-Bedienung; der Test `zeichnen` vermerkt es als „HINWEIS (offen)“.
- Stapelfolge: Objekte liegen nach Typ übereinander (Rasen unten, Bäume oben,
  Nachbarbäume zwischen Gebäuden und eigenen Bäumen – `rang` in `TYPEN`).
  Liegen unter einem Tipp mehrere Objekte, wird das
  kleinste gewählt; so bleibt ein Baum oder Beet auf dem Rasen erreichbar.
- Bemaßung: je Objekt die Fläche (m², bei Bäumen der Durchmesser, bei
  Linien die Länge; bei Gebäuden ohne Namen steht ihr Typ davor, wo Platz
  ist, „Garage · 36 m²“ – ihre Farben sind auf dem Luftbild kaum zu
  unterscheiden –, ebenso beim Nachbarbaum, „Nachbarbaum · Ø 8 m“; mit Namen
  immer „Walnuss · Ø 6 m“); für das ausgewählte Objekt zusätzlich die Seitenlängen
  bzw. die Länge jedes Abschnitts – außen neben der Seite, damit die Griffe
  frei bleiben (beim Rest-Rasen, der keine Griffe hat, auf der Seite wie beim
  Grundstück). Platz ist, wenn das Etikett mit dem Typ kein Etikett mit
  Fläche, Durchmesser oder Länge eines anderen Objekts überdeckt (auch nicht
  die Pille); die Seitenlängen des ausgewählten Objekts und die Etiketten
  des Grundstücks zählen dabei nicht. Sonst steht dort nur die Zahl – am
  Handy etwa bei einer Garage dicht am Haus, bis man hineinzoomt.
  Nach dem Zoomen, Drehen oder Kippen der Karte wird das neu entschieden
  (`typNurMitPlatz` in `editor.js`); die Pille des ausgewählten Objekts
  trägt immer den vollen Text. Gemessen wird wie beim
  Grundstück in UTM-Metern – so passen die Maße der Objekte zu denen des
  Grundstücks und zur Flächenbilanz. Wurde eine Fläche „über Kreuz“
  gezeichnet (ihre Kanten kreuzen sich), zählen alle ihre Schleifen – auf dem
  Etikett, auf der Karte und in der Bilanz gleich.
- Alles farbig und lokal im Browser gespeichert (localStorage), übersteht das
  Neuladen – siehe „Meine Gärten“.

**Meine Gärten – Pläne wiederfinden, sichern und laden:**

- Jeder Plan gehört zu einem „Garten“: Name (amtliche Lagebezeichnung, z. B.
  „Mozartstraße 3“), die gewählten Flurstücke samt Umriss und die Objekte.
  Gespeichert wird er mit dem ersten eingezeichneten Objekt – oder mit den
  ersten Vorschlägen der automatischen Bestandsaufnahme (kennt das Kataster
  auf dem Grundstück kein Gebäude, findet das Höhenmodell aber etwas). In
  der Liste steht ein solcher Garten ohne Objekte mit „7 Vorschläge offen“
  statt „noch leer“. Er bleibt auch, wenn alle Vorschläge verworfen sind:
  Er merkt sich die Antworten, damit die nächste Suche sie nicht wieder
  vorschlägt.
- Beim Start steht unter der Suchleiste die Liste „Meine Gärten“. Ein Tipp
  öffnet den Garten direkt im Editor – ohne Adresssuche und Antippen; die
  Karte springt auf das Grundstück (es steht dann neben oder unter der
  Flächenbilanz – dort, wo es größer zu sehen ist). Darunter stehen klein
  „Weiter planen“, „Plan ansehen“ (siehe Fahrplan-Schritt 3), „Als Datei
  sichern“ und „Löschen“ – jede in einer Zeile (passen sie am Handy nicht
  nebeneinander, rücken die letzten – eine oder zwei – in eine zweite
  Reihe).
- Wer nach der Grundstückswahl „Garten erfassen“ drückt, landet in seinem
  vorhandenen Garten, wenn genau dieselben Flurstücke gewählt sind. Überschneidet
  sich die Auswahl nur mit einem Garten (ein Flurstück mehr oder weniger),
  fragt Grünriss nach: Garten auf die neue Auswahl umstellen, unverändert
  öffnen oder einen neuen Garten anlegen. Die Flurstücke eines Gartens werden
  nie stillschweigend geändert.
- Jeder Garten trägt einen eigenen Namen; ist ein Name schon vergeben, wird
  „(2)“, „(3)“ … angehängt.
- „Als Datei sichern“ lädt den Garten als kleine Datei herunter (Sicherung,
  Mitnehmen auf ein anderes Gerät); „Garten aus Datei laden“ holt ihn zurück.
- Was aus dem Speicher oder einer Datei kommt, wird geprüft: Ein beschädigter
  Eintrag blockiert nichts, unlesbare Objekte werden ausgelassen und gemeldet.
  Schlägt das Speichern fehl, erscheint eine Warnung im Editor – erst nach
  dem Tipp, der speichert: So schiebt sie keinen Knopf unter dem Finger weg
  (etwa „Fertig“ nach einem eben getippten Namen).
- Pläne aus der ersten Version (Schlüssel `gruenriss:plan:…`) werden beim
  Start einmalig übernommen; das Original bleibt im Archiv
  (`gruenriss:archiv:…`). Logik und Speicherformat: `src/gaerten.js`.
- Das Speicherformat hat eine Versionsnummer (`version`), jetzt 5 – seit ein
  Garten seine Vorschläge aus dem Höhenmodell mitträgt (siehe
  Fahrplan-Schritt 2 unten, „Speicherformat 5“). Version 4 brachte die
  Typen Garage und
  Überdachung und die Herkunft der Objekte (Gebäude aus dem Kataster:
  `herkunft: { quelle: "kataster", stand, kennung, art }`), Version 3 Zaun
  und Hecke (Linien) und Namen an den Objekten. Die Quelle „luftbild“ ist
  schon vorbereitet – für einen späteren Schritt, ohne neue Versionsnummer.
  Gärten und Dateien der Versionen 2 bis 4 werden weiter gelesen,
  gespeichert wird immer Version 5. So lehnt eine ältere Fassung der App
  (etwa in einem Browserfenster, das seit dem letzten Update offen ist)
  einen neueren Garten beim Öffnen ab, statt Zaun und Hecke oder die
  Vorschläge stillschweigend wegzulassen oder eine Garage oder einen
  Nachbarbaum falsch zu zählen. Hat ein solches Fenster den Garten aber
  schon offen, überschreibt es ihn bei seiner nächsten Änderung noch mit
  seinem älteren Stand – so wie sich zwei offene Fenster auch sonst
  gegenseitig überschreiben.

**Fahrplan-Schritt 1 ist umgesetzt – Automatische Bestandsaufnahme:
Gebäude, Flugdatum, Sommerbild** (im Code „Schritt 3b“):

- Im (leeren) Editor „Automatisch erfassen": Die amtlichen Gebäude (ALKIS,
  Objektart `ave:GebaeudeBauwerk`) kommen mit ihrer Art in den Garten – aus
  der Funktion, die das Kataster nennt: „Gebäude zum Parken“ wird eine
  Garage, „Carport“ ein Carport, „Überdachung“ eine Überdachung, „Gebäude
  zur Freizeitgestaltung“ ein Gartenhaus, alles andere ein Haus. Sagt die
  Funktion nichts Genaues („Nach Quellenlage nicht zu spezifizieren“,
  „Gebäude für Wirtschaft oder Gewerbe“, „… Land- und Forstwirtschaft“,
  „Sonstiges“), helfen Größe und Nachbarn: Bis 25 m² wird es ein
  Gartenhaus – an ein Haus auf dem eigenen Grundstück angebaut aber ein Haus
  (das Haus des Nachbarn zählt nicht), Wand an Wand mit einer Garage oder
  einem ebenso unbestimmten Gebäude bis 25 m² eine Garage, wenn beide das
  Maß einer Garage haben (etwa 2,3 bis 4,5 m × 4,8 bis 8 m) und ähnlich groß
  sind (das größere höchstens anderthalbmal so groß) – eine Garagenzeile,
  auch über die Grundstücksgrenze; ein ausdrücklich genanntes Gartenhaus,
  eine Laube oder ein Schuppen daneben zählt dafür nicht. Über 25 m² wird
  es immer ein Haus, unter 3 m² bleibt es weg (`typenMitNachbarn`).
  Bauteile (sie liegen im Umriss ihres Gebäudes) und Unterirdisches
  (Tiefgarage) bleiben weg. Jedes Gebäude
  merkt sich seine Herkunft: Stand der Daten, Kennung und amtliche
  Bezeichnung. Gefragt wird das Kataster dabei mit 15 m Rand um das
  Grundstück (eine Anfrage, `holeGebaeude`): So sieht die App auch die
  Gebäude der Nachbarn – für die Typen (eine Garagenzeile über die Grenze)
  und für die Suche im Höhenmodell. In den Garten kommen nur die eigenen.
  Danach sucht „Automatisch erfassen“ im Höhenmodell Bäume, Hecken und
  Gartenhäuser – sie kommen als Vorschläge (siehe Fahrplan-Schritt 2
  unten). Die
  Leiste sagt derweil „3 Gebäude aus dem Kataster übernommen.
  Suche jetzt Bäume, Hecken und Gartenhäuser …“; alle Texte der Suche stehen
  in `src/vorschlaege.js` (LEISTE). Den Rest füllt die
  App nicht mehr ungefragt mit Rasen – ob dort Rasen, eine Einfahrt oder eine
  Terrasse liegt, weiß das Kataster nicht; er bleibt „noch offen“ (Rasen:
  „Restfläche als Rasen“; ein Rest-Rasen, angelegt, während die Antwort
  unterwegs war, spart die Gebäude von selbst aus). Kennt das Kataster
  keine Gebäude und findet das Höhenmodell nichts, wird nichts gespeichert
  (kein leerer Garten in „Meine Gärten“): „Im Kataster und im Höhenmodell
  ist nichts zu finden – jetzt selbst einzeichnen.“ Antwortet das Kataster
  nicht binnen 20 Sekunden, sagt die Leiste das („Automatische Erfassung
  nicht möglich (Dienst nicht erreichbar).“) – ohne die Gebäude wird auch
  nicht im Höhenmodell gesucht. Alles bleibt editierbar. Kommt die Antwort
  des Katasters erst, während schon gezeichnet wird, bleibt die angefangene
  Zeichnung; „Rückgängig“ nimmt alle Gebäude in einem Schritt zurück.
- Garage und Überdachung stehen nicht in der Reihe der Typen zum Zeichnen
  (sie kommen meist aus dem Kataster), sind aber beim Bearbeiten in der Zeile
  „Typ“ wählbar.
- Flugdatum des Luftbilds: Oben in der Flächenbilanz steht, von wann das
  Luftbild ist („Luftbild vom 27.02.2026 · ohne Laub“) – die Auskunft gibt
  der Luftbild-Dienst (Ebene `nw_dop_utm_info`). Ist das Bild nicht im
  Sommer aufgenommen, legt ein Knopf „Sommerbild“ das jüngste Luftbild aus
  Mai bis September aus dem Archiv des Landes über das aktuelle (WMS
  `wms_nw_hist_dop`, Ebene `nw_hist_dop_<Jahr>`, auf der Karte eine eigene
  Ebene direkt über dem Luftbild); ein zweiter Tipp und das Schließen des
  Editors nehmen es wieder weg – auch Kacheln, die noch laden. Der Knopf
  heißt immer „Sommerbild“; ist es zu sehen, trägt er einen grünen Rand
  (für Vorlese-Programme: gedrückt). Gefragt wird das Archiv erst beim
  ersten Tipp; die Antworten merkt sich die App je Luftbild-Kachel
  (1 km × 1 km) – nur echte Antworten, keine Fehlermeldung des Dienstes.
  Antwortet der Dienst nicht, sagt die Zeile das; gibt es kein Sommerbild
  oder antwortet das Archiv nicht, steht das hinten in der Zeile, an Stelle
  des Laub-Teils – das Datum bleibt stehen: „Luftbild vom 05.03.2026 · kein
  Sommerbild“ (der Knopf ist dann ausgegraut) bzw. „… · Sommerbild gerade
  nicht abrufbar“. Ebenso, wenn die Kacheln des Sommerbilds nicht ankommen
  (der Dienst meldet einen Fehler): Die Karte zeigt dann wieder das aktuelle
  Luftbild, der Knopf bleibt für einen neuen Versuch. Datum und Laub brechen
  nicht mittendurch um; vor einer Meldung darf die Zeile umbrechen. Die
  Zeile ist von Anfang an so hoch wie mit Knopf, und neben dem Knopf hat
  auch eine Meldung Platz: Die Flächenbilanz wächst nicht, wenn eine Antwort
  kommt. (Nur am Handy hochkant kann die aufgeklappte Karte dabei höher
  werden – am kleinsten, 320 Bildpunkte breit, mit „Sommerbild gerade nicht
  abrufbar“ um eine Zeile; dort ist das Grundstück aber passend zur
  zugeklappten Karte eingepasst.) Die Zeile steht nur in der aufgeklappten
  Flächenbilanz – am Handy also nach einem Tipp auf ihren Kopf; zugeklappt
  bliebe sonst weniger Platz für das Grundstück. Ist das Sommerbild an,
  sagt das zugeklappt der Kopf: „Sommerbild 2024 · 2.146 m²“ (die amtliche
  Fläche steht dann nur in der aufgeklappten Karte; die Karte wird dafür
  nicht höher). Im Querformat steht die Zeile rechts neben dem Kopf, damit
  alle Gruppen ohne Rollen zu lesen sind; ein langer Gartenname endet dort
  mit „…“, statt den Kopf zweizeilig zu machen. Rechnen in
  `src/luftbild.js`, Anzeige in `src/luftbildzeile.js`.
- Logik in `src/bestand.js` (WFS-Abruf, GML auslesen, Typ aus Funktion,
  Größe und Nachbarn, EPSG:25832 → Lat/Lon).

**Fahrplan-Schritt 2 ist umgesetzt – Bestand aus dem Höhenmodell:**

(Fahrplan-Schritt 1 – die Gebäude mit ihrer Art, das Flugdatum und das
Sommerbild – steht direkt darüber.)

- „Automatisch erfassen“ holt nach den Gebäuden des Katasters auch Bäume,
  Hecken und Gartenhäuser – aus dem Höhenmodell des Landes. Was es dort
  findet, kommt nicht gleich in den Plan: Es wartet als Vorschlag, bis man
  es geprüft hat („Stimmt“, „Ändern“, „Gibt es nicht“), und zählt erst
  danach – in der Flächenbilanz, beim Rest-Rasen und überall sonst. Ist
  schon etwas eingezeichnet, steht an derselben Stelle „Automatisch
  ergänzen“: Es schlägt nur vor, was im Plan noch fehlt – auch Gebäude des
  Katasters.
- Das Höhenmodell: das nDOM von Geobasis NRW (WMS `wms_nw_ndom`, Ebene
  `nw_ndom`, Datenlizenz Deutschland – Zero) – die Höhe über dem Gelände je
  halben Meter, aus einem Sommerflug, die Bäume also mit Laub. Gefragt wird
  es nur auf Knopfdruck, für das Grundstück mit 15 m Rand (so kommen auch
  Kronen herein, die vom Nachbarn herüberragen). Der Dienst liefert Bilder,
  keine Zahlen: Die App schickt einen eigenen Farbstil mit (SLD), der jeder
  Höhenstufe eine Farbe gibt – bis 3 m Höhe in Stufen von 0,1 m, darüber
  gröber –, und liest die Stufe aus der Farbe zurück. Nimmt der Dienst den
  Farbstil nicht an, nimmt sie sein Standardbild mit 10 groben Klassen; die
  Höhen sind dann Spannen („Baum, 5 bis 10 m hoch“). Den Stand der Daten
  (Ebene `nw_ndom_info`) trägt jeder Vorschlag („Stand Juni 2024“).
  Gewartet wird je Bild höchstens 20 Sekunden – kommt das feine Bild nicht,
  versucht Grünriss noch das Standardbild, zusammen also bis 40 Sekunden –
  und 5 auf den Stand (davor kann schon das Kataster bis 20 Sekunden
  brauchen; „Schließen“ bricht jederzeit ab). Für
  ein Grundstück über 469 m je Seite sucht Grünriss keine Bäume und Hecken
  (das Bild fasst 500 m samt Rand). Rechnen in `src/hoehen.js`; die Adresse
  des Dienstes steht oben in `src/main.js` (`NDOM_WMS_URL`).
- Die Erkennung (`src/erkennung.js`, nur Rechnen) findet darin Bäume ab 3 m
  Höhe (Mitte, Krone, Höhe – zwei verwachsene Kronen mit einer deutlichen
  Senke dazwischen werden zwei Bäume), Hecken an der Grundstücksgrenze (1
  bis 6,5 m hoch, höchstens 3,5 m breit, innen, auf der Grenze oder beim
  Nachbarn – auch über den Fuß eines Baums in ihrer Flucht hinweg) und
  Gartenhäuser, die nicht im Kataster stehen (ein Rechteck bis 40 m², 1,8
  bis 5 m hoch; an ein Gebäude angebaut: „Anbau oder Überdachung?“). Die
  Gebäude des Katasters – auch die der Nachbarn – braucht sie dafür: Ein
  Dach sähe sonst aus wie eine Krone. Jeder Fund trägt eine Sicherheit (0
  bis 1, zum Ordnen – keine gemessene Trefferquote) und Merkmale (feste
  Kennwörter wie „an-grenze“ oder „flach“); Worte für die Nutzerin macht
  erst `src/vorschlaege.js`. Die Schwellen sind per Sichtprüfung an zwei
  Wohnblöcken eingestellt (Coesfeld, Münster-Roxel) und an einem
  Probegarten mit bekanntem Bestand nachgeschärft. Bekannte Grenzen (im
  Kopf von `erkennung.js` beschrieben, manche vermerkt `npm test` als
  „HINWEIS (offen)“): Eine Hecke direkt an einer Hauswand findet sie erst
  ab der Hausecke, einen kleinen Baum dicht an einer großen Krone und Bäume
  unter 3 m gar nicht; ein Haus, das im Kataster fehlt, kann als Baum
  vorgeschlagen werden – mit flacherem Dach auch in Runde 1. Solches
  zeichnet man selbst ein oder stellt es mit „Ändern“ um.
- Die Vorschläge (`src/vorschlaege.js`): Aus den Funden – beim Ergänzen
  auch aus den Gebäuden des Katasters, die im Plan fehlen („Garage laut
  Kataster“ · „Steht so im Kataster, fehlt aber noch im Plan.“) – werden
  Vorschläge, nummeriert vom sichersten an. Was schon im Plan steckt, fällt
  weg: ein Baum, dessen Mitte in einem eingezeichneten Baum liegt (oder
  umgekehrt – beim Nachbarbaum nur beim Suchen, siehe „Prüfen“) oder dessen
  höchste Stelle in einem Gebäude oder Pool; eine
  Hecke, neben der auf ganzer Länge schon Zaun oder Hecke läuft (höchstens
  1,5 m daneben); ein Gartenhaus oder Gebäude, das zu mehr als einem
  Viertel auf eingezeichneten Flächen liegt (Rasen zählt dabei nicht).
  Ebenso, was schon beantwortet ist (gleicher Typ, höchstens 1,5 m daneben;
  Baum und Nachbarbaum gelten dabei als derselbe Typ): Es kommt bei keiner
  Suche wieder – außer das Land hat neu gemessen. Geprüft wird in zwei
  Runden, je in Ladungen zu höchstens 10:
  - Runde 1 – die sicheren (höchstens 10), mit „Alle n übernehmen“: die
    Gebäude aus dem Kataster und, was das Höhenmodell mit einer Sicherheit
    ab 0,6 findet (`SICHER_AB`).
  - Runde 2 („Weitere, etwas unsicherer“): der Rest – und immer
    Gartenhäuser, Nachbarbäume, Bäume auf der Grenze und Hecken beim
    Nachbarn. Sie kommen nie über „Alle übernehmen“ in den Plan.
- Nachbarbäume: Ragt die Krone eines Baums beim Nachbarn herein (mindestens
  1 m²), wird auch er vorgeschlagen. Liegt die höchste Stelle seiner Krone –
  dort steht meist der Stamm – mehr als 1 m jenseits der Grenze, wird er ein
  Nachbarbaum (Typ `nachbarbaum`: „Nachbarbaum, etwa 9 m hoch“ · „Krone
  rund 9,5 m breit, ragt vom Nachbarn herein.“). Liegt sie höchstens 1 m
  jenseits, kann es auch ein eigener Baum sein: Dann bleibt es ein Baum
  („… steht auf der Grenze – vielleicht ein Nachbarbaum.“). Sieht ein
  Nachbarbaum eher aus wie ein Stück des Nachbarhauses (dicht am Haus,
  eckig oder oben flach), wird er nicht vorgeschlagen. Auf der Karte ist ein
  Nachbarbaum ein Kreis wie der Baum, aber heller gefüllt und mit
  gestricheltem Rand. Seine Füllung liegt über den Gebäuden und unter den
  eigenen Bäumen (`rang` 4.5 in `TYPEN`); der gestrichelte Rand ist eine
  eigene Ebene der Karte und liegt obenauf – so sieht man auch, wo seine
  Krone über einen eigenen Baum reicht. Sein
  Etikett nennt den Typ, wo Platz ist („Nachbarbaum · Ø 8 m“, sonst nur
  „Ø 8 m“ – wie bei Gebäuden, `typNurMitPlatz`); mit Namen steht immer
  „Walnuss · Ø 6 m“ da, und die Pille trägt immer den vollen Text. Die
  Flächenbilanz zählt Nachbarbäume für sich („1 Baum · 6 beim Nachbarn“,
  ganz ohne eigene „6 Nachbarbäume“; wer nur eigene Bäume hat, sieht „3
  Bäume“ wie bisher). In der Reihe der Typen zum Zeichnen steht er nicht
  (er kommt meist als Vorschlag); beim Bearbeiten wird in der Zeile „Typ“
  aus einem Baum ein Nachbarbaum und umgekehrt.
- Prüfen: Offene Vorschläge zählen nirgends mit. Die Flächenbilanz sagt
  „Nicht mitgezählt: 9 offene Vorschläge“, die Leiste „9 Vorschläge sind
  noch offen – sie zählen erst, wenn du sie bestätigst.“ (auch nach
  „Später“ und nach dem Neuladen), daneben steht „Vorschläge prüfen (9)“.
  Dieser Knopf öffnet an Stelle der Leiste die Prüf-Karte: die Nummer
  („Vorschlag 3“), Titel und Stand der Daten („Baum, etwa 8 m hoch“ ·
  „Stand Juni 2024“), die Begründung („Krone rund 6,5 m breit. Inzwischen
  gefällt? Dann „Gibt es nicht“.“ – höchstens zwei Zeilen; am kleinsten
  Handy hochkant, bis 374 Bildpunkte breit, drei, weil zwei dort für keine
  Hecke reichen), die Knöpfe „Stimmt“, „Ändern“, „Gibt es nicht“, in Runde
  1 „Alle n übernehmen“ (ab zwei offenen), „Überspringen“ (wenn in der
  Ladung noch ein anderer offen ist) und „Später“ (klein, aber am Handy
  trifft ihn auch ein Tipp knapp darüber oder darunter), darunter eine
  Statuszeile („Übernommen · Vorschlag 2 von 9“ – „von 9“ bleibt, auch wenn
  der Vorschlag mit der höchsten Nummer schon beantwortet ist). Während der
  Prüfung stehen auf der Karte die Vorschläge der Ladung gestrichelt und
  nummeriert (ein Nachbarbaum in seinen Farben, eine Hecke so breit, wie sie
  erkannt wurde; nach „Später“ sind sie dort
  nicht mehr zu sehen), der gezeigte kräftiger und mit „Vorschlag 3“
  darüber – darunter, wenn oben kein Platz ist; ragte das Schild seitlich
  aus dem Bild (eine Hecke an der Ostgrenze), rückt es herein. Ein Tipp auf
  einen von ihnen (Schild, Fläche, Krone, eine Hecke auch knapp daneben)
  zeigt ihn in der Prüf-Karte; ein Doppeltipp darauf zoomt die Karte nicht.
  Ragt der gezeigte samt seinem Schild aus dem Bild oder liegt er unter
  Leiste, Knöpfen oder Flächenbilanz (etwa ein Nachbarbaum jenseits der
  Grenze), rückt die Karte ihn herein – nur so weit wie nötig, damit die
  übrigen Schilder antippbar bleiben; passt er gar nicht ins freie Bild,
  zoomt sie hinaus. Wird das Handy gedreht, passt die Karte das Grundstück
  neu ein und rückt den gezeigten Vorschlag danach wieder herein. Mit der
  Tastatur (und für Vorlese-Programme) liegt der Fokus beim Öffnen in der
  Prüf-Karte (auf „Vorschlag 3“), bei „Ändern“ auf „Fertig“ und nach
  „Später“ auf „Vorschläge prüfen“.
  - „Stimmt“ legt das Objekt mit seiner Herkunft in den Plan. „Ändern“ legt
    es hinein und wählt es mit seinen Griffen aus (Typ und Name lassen sich
    umstellen): „Fertig“, Esc oder ein Tipp daneben übernimmt es
    („Geändert übernommen“ – ohne Änderung zählt es wie „Stimmt“),
    „Löschen“ zählt als „Gibt es nicht“. Gespeichert wird dabei schon so,
    wie „Fertig“ es hinterließe – lädt die Seite zwischendurch neu (am
    iPhone lädt Safari Seiten im Hintergrund oft neu), ist auch ein
    Vorschlag, auf den man das Objekt gezogen hat, nicht mehr offen. „Gibt
    es nicht“ merkt sich die
    Antwort (siehe oben: der Vorschlag kommt nicht wieder). Jede Antwort ist
    ein Schritt für „Rückgängig“ – auch „Ändern“ mit allem Ziehen dabei und
    „Alle n übernehmen“; nimmt „Rückgängig“ eine Antwort zurück, zeigt die
    Prüf-Karte den Vorschlag wieder („Zurückgenommen · …“). Ein Doppelklick
    auf eine Antwort zählt nur einmal. Am Ende sagt die Leiste „Alle
    Vorschläge geprüft: 3 übernommen, 2 verworfen.“ (nach „Alle n
    übernehmen“: „n Vorschläge übernommen – „Rückgängig“ nimmt sie
    zurück.“).
  - Was man selbst einzeichnet oder verschiebt, macht einen Vorschlag an
    derselben Stelle überflüssig (er entfällt ohne Antwort; „Rückgängig“
    bringt ihn wieder). Was aus einem Vorschlag übernommen wurde, nicht –
    und eine kleine Korrektur mit „Ändern“ lässt einen Nachbarbaum, dessen
    Krone sich schon vorher mit ihm überlappte, offen. Einen Nachbarbaum
    macht nur ein Baum über seinem Stamm (der Mitte seiner Krone)
    überflüssig – nicht ein kleiner eigener Baum, den man unter seine
    hereinragende Krone zeichnet.
  - Was von außen kommt (die Antwort des Katasters, die Ergebnisse einer
    Suche), wartet, solange ein Griff gezogen wird oder „Ändern“ läuft: So
    setzt „Rückgängig“ nichts auf eine Zwischenlage, und das Gekommene
    bleibt ein eigener Schritt.
- Das Sommerbild während der Prüfung: Bäume und Hecken erkennt man auf
  einem Luftbild ohne Laub schlecht. Ist das aktuelle Luftbild ohne Laub,
  schaltet die Prüfung darum von selbst auf das Sommerbild (siehe
  „Flugdatum des Luftbilds“ unter Fahrplan-Schritt 1) und danach wieder
  zurück. Hat
  man es selbst eingeschaltet, bleibt es an; schaltet man es während der
  Prüfung aus, bleibt es aus. Kommt das Flugdatum erst während der Prüfung,
  kommt das Sommerbild dann; endet die Prüfung, während das Archiv noch
  sucht, kommt es nicht mehr (`src/luftbildzeile.js`).
- Die Suche im Einzelnen: Beide Knöpfe fragen erst das Kataster nach allen
  Gebäuden im Rahmen um das Grundstück (15 m Rand, eine Anfrage), dann das
  Höhenmodell mit demselben Rand. Beim Erfassen kommen die eigenen Gebäude
  gleich in den Plan (wie in Fahrplan-Schritt 1); die Leiste sagt
  nacheinander
  „Erfasse amtliche Gebäude …“ und „3 Gebäude aus dem Kataster übernommen.
  Suche jetzt Bäume, Hecken und Gartenhäuser …“. „Automatisch ergänzen“ –
  ein ruhiger grauer Knopf; am Rechner sagt ein Hinweis unter der Maus, was
  er tut – legt nichts gleich in den Plan: „Suche Bäume, Hecken und
  Gartenhäuser – und Gebäude im Kataster …“. Solange die Suche läuft, sind
  beide Knöpfe gesperrt; ein Doppelklick auf „Automatisch erfassen“ sucht
  nur einmal. Danach beginnt die Prüfung von selbst („6 Vorschläge – zählen
  erst nach „Stimmt““).
  - Geordnet wird erst, wenn die Antworten da sind – mit dem Plan, wie er
    dann ist: Was man während der Suche selbst eingezeichnet hat, kommt
    nicht noch einmal als Vorschlag. Neue Vorschläge ersetzen die offenen
    von früher (was davon noch da ist, findet die Suche wieder – und hält
    es nicht für „schon im Plan“, nur weil inzwischen ein anderer Vorschlag
    übernommen wurde, etwa ein eigener Baum, dessen Krone sich mit der eines
    offenen Nachbarbaums überlappt); die Antworten bleiben. Gebäude und
    Vorschläge sind je ein Schritt für „Rückgängig“.
  - Findet die Suche nichts, sagt die Leiste „3 Gebäude aus dem Kataster
    übernommen. Bäume, Hecken oder Gartenhäuser hat das Höhenmodell nicht
    gefunden.“, beim Ergänzen „Nichts Neues gefunden – alles ist schon im
    Plan oder geprüft.“, ganz ohne Gebäude und Funde „Im Kataster und im
    Höhenmodell ist nichts zu finden – jetzt selbst einzeichnen.“ – dann
    wird auch nichts gespeichert (kein leerer Garten in „Meine Gärten“).
  - Wird gerade gezeichnet oder ein Objekt bearbeitet, wenn die Antwort
    kommt, bleibt das, wie es ist: Die Leiste sagt einmal „6 Vorschläge
    sind noch offen – …“, geprüft wird mit „Vorschläge prüfen (6)“.
    „Schließen“ (ebenso das Öffnen eines anderen Gartens) bricht die Suche
    ab – auch ihre Anfragen, die noch unterwegs sind.
  - Ist das Kataster nicht erreichbar, wird das Höhenmodell gar nicht
    gefragt (ohne die Gebäude sähen Dächer aus wie Kronen): „Automatische
    Erfassung nicht möglich (Dienst nicht erreichbar).“ bzw. „Das Kataster
    ist gerade nicht erreichbar – bitte später noch einmal.“ Ebenso, wenn
    seine Antwort keine Liste von Gebäuden ist (etwa eine Fehlermeldung des
    Dienstes, die mit Status 200 kommt); eine leere Liste – dort steht
    wirklich kein Gebäude – ist in Ordnung. Ist das Höhenmodell nicht
    erreichbar, bleiben beim Erfassen die Gebäude („… Das Höhenmodell ist
    gerade nicht erreichbar – später „Automatisch ergänzen“.“), beim
    Ergänzen ändert sich nichts („… bitte später noch einmal.“). Dasselbe
    gilt, wenn es ein Bild ohne eine einzige Höhe für das Grundstück
    schickt (etwa eine Lücke im Datenbestand) – „nichts gefunden“ wäre dann
    falsch, und die offenen Vorschläge blieben nicht. War während der Suche
    die Prüf-Karte offen (sie lässt sich währenddessen öffnen), kommt die
    Meldung, sobald die Prüfung endet. Ist das Grundstück zu groß für die
    Höhen, kommen die
    Gebäude trotzdem; die Leiste sagt „Für so ein großes Grundstück sucht
    Grünriss keine Bäume und Hecken (höchstens 469 m je Seite).“, und die
    Prüfung beginnt nicht von selbst.
- Speicherformat 5 (`src/gaerten.js`): Ein Garten trägt seine Vorschläge
  mit – `vorschlaege: { stand, genau, gesamt, offen, erledigt }`: Stand und
  Genauigkeit der Höhen („fein“ oder im Rückfall „grob“), wie viele
  Vorschläge die letzte Suche brachte (`gesamt` – die Zahl hinter „von“ in
  „Vorschlag 4 von 9“; fehlt sie, gilt die höchste offene Nummer), die
  offenen Vorschläge (Kennung, Nummer, Quelle, Sicherheit, Merkmale und
  genau das Objekt, das „Stimmt“ in den Plan legt; höchstens 200 – einer,
  den die Prüf-Karte nicht zeigen könnte, etwa mit unbekanntem Typ, fällt
  beim Lesen still weg) und die Antworten (Typ, Ort, Antwort, Stand;
  höchstens 1.000, die neuesten). Fehlt das Feld, hat in dem Garten noch
  keine Suche etwas vorgeschlagen (so auch bei allen Gärten bis Version 4).
  Objekte aus dem Höhenmodell
  tragen ihre Höhe (`hoehe` in m), eine Hecke auch ihre Breite (`breite` in
  m – ebenso jede Hecke, deren Breite man im Editor einstellt), dazu die
  Herkunft (`herkunft: { quelle: "hoehenmodell", stand }`, im
  Rückfall mit `genau: "grob"`). Die Datei von „Als Datei sichern“ hat
  dieselbe Form. Wird ein Garten auf andere Flurstücke umgestellt, fallen
  die offenen Vorschläge weg (sie gehörten zum alten Grundstück); die
  Antworten bleiben.
- Alle Texte der Suche und der Prüfung stehen an einer Stelle:
  `src/vorschlaege.js` (KNOEPFE, LEISTE, status, titel, begruendung,
  bilanzZeile, listenZeile für „Meine Gärten“). Mit ihren längsten
  Fassungen (`LAENGSTE_TEXTE`) misst der
  Editor die Leiste aus, bevor er das Grundstück einpasst – solange
  Vorschläge offen sind, auch die Prüf-Karte (`platzFuerLeiste`). Den
  Ablauf der Prüfung rechnet `src/pruefung.js` (ohne Karte/Oberfläche), die
  Prüf-Karte zeigt `src/vorschlagkarte.js`, die Anbindung steht in
  `src/editor.js` (sucheBeginnen, sucheAusfuehren, vorschlaegeEintragen,
  pruefungZeigen).
- Noch offen, am kleinsten Handy (iPhone SE): Quer wird eine lange
  Begründung nach zwei Zeilen mit „…“ abgeschnitten (eine dritte Zeile
  machte die knappe Leiste höher), und die Leiste verdeckt quer den Süden
  des Grundstücks – wie schon beim Bearbeiten. In der Zeile „Typ“ ist
  „Nachbarbaum“ abgeschnitten, wie schon „Gewächshaus“. Die Tests vermerken
  es als „HINWEIS (offen)“; es kommt mit der Überarbeitung der
  Handy-Bedienung.

**Fahrplan-Schritt 3 ist umgesetzt – Planansicht:**

- „Plan ansehen“ zeigt einen Garten als Bestandsplan auf Papier – mit
  Legende, Maßstab, Nordpfeil, Etiketten und einem Steckbrief beim
  Antippen. Nur zum Ansehen: Gespeichert wird nichts, das Speicherformat
  bleibt 5, es gibt keinen neuen Eintrag im Speicher des Browsers.
- Zwei Wege hinein: in „Meine Gärten“ unter jedem Garten (an zweiter
  Stelle – ohne Karte und Luftbild, einmal geladen auch ohne Netz) und im
  Editor der Knopf „Plan ansehen“ hinter „Schließen“. Der steht nur in Ruhe
  da: im Garten mit Objekten, ohne Werkzeug, nicht beim Bearbeiten, nicht
  während einer Suche und nicht, solange die Prüf-Karte offen ist. Das
  Blatt zeigt den Plan so, wie er gerade im Editor ist – auch mit einem eben
  getippten Namen und auch, wenn das Speichern zuletzt nicht geklappt hat.
  Ein Doppeltipp auf „Plan ansehen“ öffnet nur das Blatt: Der zweite Tipp
  (binnen 0,5 s, höchstens 12 Bildpunkte daneben) zählt dort nicht – sonst
  öffnete er gleich einen Steckbrief. Dauert das Laden (beim ersten Mal),
  und man fängt inzwischen etwas anderes an – öffnet die Prüf-Karte,
  beginnt zu zeichnen, schließt den Editor, öffnet einen anderen Garten
  oder aus der Liste „Weiter planen“ –, geht das Blatt danach nicht mehr
  auf.
- Zwei Stile, umschaltbar: „Skizze“ (Buntstift-Striche, Papier mit
  Körnung, Handschrift Caveat) und „Sauber“ (flächig, Schrift Geist); die
  Wahl gilt bis zum Neuladen. Norden ist oben, wie auf der Karte (das
  Messnetz des Katasters steht in NRW bis zu 2,4° schräg dazu). Auch bei
  dunkel eingestelltem Handy bleibt das Blatt hell.
- Auf dem Blatt: das Grundstück (kräftige Grenze, innere Flurstücksgrenzen
  fein gestrichelt, die Seitenlängen außen – dieselben Zahlen wie auf der
  Karte), die Gebäude nach Art (der Carport mit Kreuz, die Überdachung
  gestrichelt mit Schraffur, das Gartenhaus mit Dach), Beläge, Pool, Beete,
  Rasen, Bäume und Nachbarbäume (heller, gestrichelt), Hecken (so breit wie
  im Editor), Zäune und
  der noch offene Rest (leise grau). Häuser der Nachbarn kommen nicht aufs
  Blatt. Typen mit ähnlicher Farbe unterscheiden sich im Muster – geprüft
  auch für Farbsehschwäche (`PLAN_TYPEN` in `planblatt.js`, nur gemeinsam
  und geprüft ändern).
- Etiketten: „Kräuterbeet · 12 m²“, ohne Namen mit dem Typ („Terrasse ·
  28 m²“ – neben dem Blatt gibt es kein Luftbild), Bäume „Apfelbaum · Ø 6 m“
  bzw. „Ø 6 m“, „Nachbarbaum · Ø 7 m“, Linien „Zaun · 32,1 m“, der Rest
  „noch offen · 141 m²“ (die Zahl der Flächenbilanz); Namen wie im Editor
  auf 20 Zeichen gekürzt. Etiketten überdecken sich nie; wo keins Platz hat,
  bleibt es weg – hineinzoomen oder antippen.
- Kopf: der Name des Gartens und „Bestandsplan · 836 m² · 17 % noch offen“
  (am kleinsten Handy ohne „Bestandsplan · “, im leeren Garten „· noch
  leer“). Sind Vorschläge offen, steht darunter „4 Vorschläge noch nicht
  geprüft – nicht im Plan.“ mit „Prüfen“ (öffnet die Prüf-Karte – aus der
  Liste mit dem Garten im Editor); offene Vorschläge sind nicht
  gezeichnet. Ein leerer Garten zeigt „Noch nichts eingezeichnet.“ mit
  „Weiter planen“.
- Legende: nur, was vorkommt, dazu „noch offen“ und „Grundstück
  (amtlich)“; darunter „Grundstück 836 m² (amtlich 838 m²) · geändert am
  20.12.2026“ und ein Satz, wenn sich ein Objekt nicht zeichnen ließ oder
  weit außerhalb des Grundstücks liegt. Am Rechner steht sie von Anfang an
  rechts, am Handy kommt sie mit „Legende“.
- Steckbrief: Ein Tipp auf ein Objekt oder sein Etikett zeigt Name und Typ,
  die Maße (Fläche, Krone, Länge, Höhe, Breite), die Herkunft („selbst
  eingezeichnet“, „aus dem Kataster (Stand 15.10.2024)“, „aus dem
  Höhenmodell …“) und bei Gebäuden aus dem Kataster die amtliche
  Bezeichnung; Nachbarbaum, Rest-Rasen und der offene Rest haben einen
  erklärenden Satz. Das Objekt ist grün gestrichelt markiert und rückt
  neben die Karte; ein Tipp daneben schließt sie. Am Handy ist höchstens
  eine Karte offen (Steckbrief oder Legende), und keine verdeckt „‹ Zurück“,
  „Skizze | Sauber“ oder „Legende“. Ein Doppeltipp auf ein Objekt (oder
  auf „ד einer Karte) zählt einmal: Der zweite Tipp (binnen 0,5 s,
  höchstens 12 Bildpunkte daneben) trifft nicht, was nach dem ersten dort
  liegt – rückt der Plan, öffnete er sonst den Steckbrief eines anderen
  Objekts. Ein Zug, der dort beginnt, verschiebt den Plan wie immer.
- Zoomen: am Handy mit zwei Fingern (ein Hinweis sagt es einmal je
  Sitzung), verschieben mit einem Finger; am Rechner Mausrad, + und −,
  Ziehen. Nie kleiner als eingepasst, höchstens sechsmal so groß – oder bis
  80 Bildpunkte je Meter, wenn das mehr ist. Danach ist alles wieder scharf,
  und Etiketten, die vorher keinen Platz hatten, erscheinen; „Einpassen“
  führt zurück. Wird das Handy gedreht, passt das Blatt neu ein – außer man
  hat selbst gezoomt. Dreht man es, während ein Finger zieht, endet der Zug
  dort (wie bei einem Abbruch durch den Browser): Das Blatt steht gleich
  ganz gemalt in der neuen Lage, weiterziehen geht nach neuem Aufsetzen.
- Schließen: „‹ Zurück“, die Zurück-Geste oder -Taste des Browsers oder Esc
  (der Reihe nach erst der Steckbrief, am Handy dann die Legende, dann das
  Blatt). Danach steht der Editor bzw. die Liste unverändert da, der Fokus
  wieder auf „Plan ansehen“ (auch in Safari, wo ein angetippter Knopf
  keinen Fokus bekommt – dann kommt er aus dem Tipp), und im Verlauf des
  Browsers bleibt kein Eintrag des Blatts zurück – auch nach einem
  Doppeltipp auf „‹ Zurück“, „Prüfen“ oder „Weiter planen“: Der zweite
  Tipp (binnen 0,5 s, höchstens 12 Bildpunkte daneben) trifft nicht die
  App darunter (er klappte sonst etwa die Flächenbilanz auf); ein Tipp an
  anderer Stelle zählt gleich wieder. Ebenso zählt eine festgehaltene
  Enter-Taste auf „‹ Zurück“ einmal (die Tastenwiederholung öffnete sonst
  gleich wieder das Blatt). Geht das Blatt mitten in einem Zug zu, bleibt
  nichts davon zurück. Wird die Seite neu geladen, während das Blatt offen
  ist (am iPhone lädt Safari Seiten im Hintergrund oft neu), räumt die App
  beim Start den liegen gebliebenen Eintrag des Blatts ab – schon der
  erste Druck auf „Zurück“ tut dann, was man erwartet
  (`raeumeAltenPlanEintragAb` in `main.js`). Solange das Blatt offen ist,
  wirken die Tasten des Editors nicht, und die App darunter ist unsichtbar
  (siehe „Grenzen“).
- Laden: Die Planansicht (mit rough.js und Caveat) kommt als eigenes Paket
  erst beim ersten „Plan ansehen“ – der Start der App wird dadurch nicht
  langsamer. Dauert es länger als 0,3 s, steht „Plan wird geladen …“ da
  (große Gärten ab 200 Objekten: „Plan wird gezeichnet …“). Kommt das
  Paket nicht (etwa ohne Netz in einem Fenster, das seit einem Update offen
  ist): „Der Plan lässt sich gerade nicht öffnen – bitte die Seite neu
  laden.“ Fehlt einem alten Plan noch der Umriss des Grundstücks: „Für
  diesen Garten fehlt noch der Umriss des Grundstücks – einmal „Weiter
  planen“, dann geht es.“ Vorlese-Programme sagen diese Meldungen an (ein
  unsichtbarer Ansagebereich, `#plan-ansage` in `index.html`).
- Bausteine: `src/plandaten.js` rechnet (Garten → Plan in Metern, Antippen,
  alle Texte; oben `STANDARD` mit allen einstellbaren Werten),
  `src/planblatt.js` zeichnet (SVG mit rough.js, Etiketten),
  `src/planansicht.js` bedient das Blatt. Die Regeln für Zahlen und Namen
  teilen Editor und Blatt (`src/beschriftung.js`) – der Durchmesser heißt
  darum auch im Editor „Ø“.
- Teilen und Drucken kommen später, als eigener Schritt.
- Grenzen: Damit das Blatt am iPhone nicht ruckelt (Rückmeldung der
  Nutzerin zur Vorschau: „beim Zoomen und Bewegen extrem verruckelt“),
  kommt die Skizze ohne SVG-Filter aus: Die Körnung des Papiers ist eine
  kleine Kachel, die einmal gemalt fest über dem Blatt liegt, und die
  Farben sind vorab mit dem Papier gemischt (`koernung` in `STANDARD`).
  Beim Ziehen wird erst neu gezeichnet, wenn der gemalte Rand fast
  aufgebraucht ist, und beim Antippen erscheint der Steckbrief, bevor neu
  gezeichnet wird. Solange das Blatt offen ist, ist die App darunter
  unsichtbar (Klasse `plan-offen` am `<html>`, die Regel in
  `planansicht.css`): Der Browser malte sonst die Etiketten des Editors bei
  jedem Bild mit – je Etikett eine Ebene, im großen Testgarten 305 –, und
  aus dem Editor kam das Zoomen und Ziehen schlechter mit als auf der
  Testseite. Ob es am iPhone wirklich flüssig ist und ob Safari
  dabei die ganze Seite vergrößert, zeigt nur das Gerät (die Testseite
  `public/planansicht-test.html`); die Zurück-Wischgeste in Safari ist am
  Gerät noch nicht geprüft. In sehr großen Gärten, ganz herausgezoomt
  (unter 3 Bildpunkten je Meter), unterscheiden sich Weg und Rasen nur in
  der Farbe.
  Am Handy hochkant – an fast allen Handys außer den kleinsten, etwa 340
  bis 440 Bildpunkte breit (iPhone 13, iPhone SE der 2./3. Generation,
  viele Android-Handys) – und mit offenen Vorschlägen auch in manchen
  anderen Größen ist die Leiste des Editors in Ruhe mit „Plan ansehen“
  eine Knopfreihe höher, auch mit „Plan“ statt „Plan ansehen“. Hochkant rechnet
  das Einpassen damit (der Test `zeichnen` sagt es mit „HINWEIS (Bauplan
  6.4)“). Am kleinsten Handy quer (568 × 320) mit offenen Vorschlägen
  nicht ganz: Dort hält das Einpassen unten höchstens gut die Hälfte der
  Karte frei, und die höhere Leiste verdeckt den Süden des Grundstücks –
  noch offen, wie bei der Leiste im Querformat (siehe „Ausnahme, noch
  offen“ unter Schritt 3a; „HINWEIS (offen)“ im Test `zeichnen`).

**Geplant (jeweils als eigener, späterer Schritt des Fahrplans):**

- Fahrplan-Schritt 4 – Rasen und Wege aus dem Luftbild (mit dem
  Infrarotbild) und
  ein „Zauberstab“: Rasen, Terrasse, Weg, Stellplatz und Pool als
  Vorschläge zum Prüfen, wie die Bäume und Hecken aus Fahrplan-Schritt 2.
- Fahrplan-Schritt 5 – Sonnenkarte und Boden.
- Die Überarbeitung der Handy-Bedienung (u. a. die Leiste im Querformat,
  siehe die „HINWEIS (offen)“ der Tests).

## Technik

- **Build-Tool:** [Vite](https://vitejs.dev/) (schneller Dev-Server + Build).
- **Karte:** [MapLibre GL JS](https://maplibre.org/) (freie Karten-Bibliothek).
- **Geocoding:** [Nominatim](https://nominatim.org/) (OpenStreetMap, kostenlos).
- **Kataster:** WFS `wfs_nw_alkis_vereinfacht` (Geobasis NRW) für Flurstücke
  und Gebäude.
- **Höhenmodell:** WMS `wms_nw_ndom` (Geobasis NRW, nDOM: Höhe über dem
  Gelände, 0,5 m) für Bäume, Hecken und Gartenhäuser – nur auf Knopfdruck.
- **Umrechnung:** [proj4](https://github.com/proj4js/proj4js) (EPSG:25832 ↔ 4326).
- **Schrift:** Geist (über `@fontsource-variable/geist` selbst gehostet); für
  die Skizze der Planansicht die Handschrift Caveat (OFL, über
  `@fontsource-variable/caveat`, Fassung 5.3.1).
- **Planansicht:** [rough.js](https://roughjs.com/) 4.6.6 (MIT) für die
  Buntstift-Striche. rough.js und Caveat kommen als npm-Pakete in das Bündel
  der App, in genau dieser Fassung (die Tabelle der Zeichenbreiten,
  `src/schriftmasse.js`, passt nur zu ihr) – kein fremder Server.
- **Lizenzen:** Die vollen Lizenztexte aller fremden Bausteine stehen in
  `public/lizenzen.txt` (auf der Live-Adresse `…/lizenzen.txt`). In der App
  führt der Link „Lizenzen“ in der Quellenangabe der Karte dorthin (das „ⓘ“
  unten rechts: „Lizenzen | © Geobasis NRW (DOP)“, in einem neuen Tab;
  `LIZENZEN_URL` oben in `src/main.js`). Erzeugt wird
  die Datei aus dem echten Bau: `node werkzeuge/lizenzen-erzeugen.mjs` – neu
  ausführen nach jedem neuen Paket oder neuer Fassung (`--pruefen`
  vergleicht nur).
- Reines JavaScript (kein Framework), damit der Code leicht lesbar bleibt.

## Projektstruktur

```
index.html            Grundgerüst (Karte, Suchleiste, Panel, Editor-Leiste,
                      Prüf-Karte, das Blatt „Plan ansehen“)
src/main.js           Karte, Luftbild-Layer, Adresssuche/-vervollständigung
src/grundstueck.js    Schritt 2: Flurstück abrufen, ausblenden, bemaßen
src/editor.js         Schritt 3a: Objekte zeichnen/setzen, bearbeiten (Griffe,
                      Drehen, Ecken, Typ und Name), bemaßen, speichern; die
                      Prüfung der Vorschläge und die Suche („Automatisch
                      erfassen“ / „Automatisch ergänzen“)
src/typen.js          Objekt-Typen (Name, Art, Farben, Stapelfolge, beim Zaun
                      die Strichbreite, ob ein Typ in der Reihe zum
                      Zeichnen steht und ob sein Rand gestrichelt ist),
                      zu welcher Gruppe der Flächenbilanz jeder Typ zählt
                      und wie breit eine Hecke ist
src/formen.js         Formen verändern: drehen, Rechteck aus zwei Ecken,
                      Rechteck-Ecke ziehen, über Kreuz angetippte Ecken
                      ordnen, eine Hecke breiter ziehen; ob ein Tipp nah an
                      der ersten Ecke eine Fläche schließt oder eine Ecke
                      setzt – nur das Rechnen (ohne Karte/Oberfläche)
src/verlauf.js        Rückgängig/Wiederholen: merkt sich frühere Stände des
                      Plans (ohne Karte/Oberfläche)
src/bilanz.js         Rest-Rasen und Flächenbilanz: nur das Rechnen (ohne
                      Karte/Oberfläche)
src/bilanzkarte.js    Die Karte mit der Flächenbilanz oben im Editor
src/messen.js         Längen und Flächen der Objekte messen – in UTM-Metern,
                      wie das Kataster: nur das Rechnen (ohne
                      Karte/Oberfläche)
src/bestand.js        Schritt 3b: amtliche Gebäude automatisch erfassen
                      (mit ihrer Art aus der Funktion des Katasters)
src/hoehen.js         Das Höhenmodell (nDOM) des Landes lesen – Farbstil,
                      Anfrage, Bild in Höhen umrechnen, Stand der Daten
                      (ohne Karte/Oberfläche)
src/erkennung.js      Bäume, Hecken und Gartenhäuser im Höhenmodell erkennen
                      (nur das Rechnen)
src/vorschlaege.js    Vorschläge: ordnen, Runden und Ladungen, Antworten –
                      und ALLE Texte der Prüfung (ohne Karte/Oberfläche)
src/pruefung.js       Der Ablauf der Prüfung: was eine Antwort mit Plan und
                      Vorschlägen macht, welcher Vorschlag als nächster kommt
                      (ohne Karte/Oberfläche)
src/vorschlagkarte.js Die Prüf-Karte (steht während der Prüfung an Stelle
                      der Leiste)
src/luftbild.js       Flugdatum des Luftbilds und Sommerbild aus dem Archiv:
                      Anfragen bauen, Antworten lesen (ohne Karte/Oberfläche)
src/luftbildzeile.js  Die Zeile mit dem Flugdatum in der Flächenbilanz und
                      der Knopf „Sommerbild“ (wechselt das Luftbild der Karte)
src/gaerten.js        „Meine Gärten“: Speicherformat, Prüfung, Sichern/Laden
                      als Datei, Übernahme alter Pläne (ohne Karte/Oberfläche)
src/rueckfrage.js     Rückfrage-Fenster mit beschrifteten Knöpfen (wenn eine
                      Entscheidung mehr als „Ja/Nein“ braucht)
src/beschriftung.js   Zahlen und Namen auf den Etiketten („6,4 m“,
                      „1.234 m²“, Namen auf 20 ganze Zeichen gekürzt) –
                      dieselben Regeln im Editor und in der Planansicht
src/plandaten.js      Planansicht (Fahrplan-Schritt 3): Garten → Plan in
                      Metern, Antippen, alle Texte des Blatts; oben STANDARD
                      mit allen einstellbaren Werten (ohne Karte/Oberfläche)
src/planblatt.js      Planansicht: zeichnet den Plan als SVG (rough.js,
                      Symbole, Etiketten, Legenden-Symbole, Nordpfeil und
                      Maßstab) – nur das Rechnen
src/schriftmasse.js   Breite jedes Zeichens von Caveat und Geist (damit Test
                      und App die Etiketten gleich setzen; erzeugt)
src/planansicht.js    Planansicht: das Blatt – öffnen und schließen, Zoomen,
src/planansicht.css   Steckbrief, Legende, die drei Lagen (hochkant, quer,
                      breit); erst beim ersten „Plan ansehen“ geladen
tests/                Automatische Tests (siehe Abschnitt „Tests“) – dazu
                      die Nachbauten der Dienste für die Browser-Tests
                      (hoehen-nachbau.cjs, kataster-nachbau.cjs,
                      firebase-nachbau.cjs), künstliche Gärten für die
                      Erkennung (kuenstlich.mjs), kleine PNG-Bilder für die
                      Tests (png-schreiben.mjs), echte Antworten der
                      Dienste als Prüfdaten (daten/), die Testseite der
                      Planansicht (planansicht-seite.html) mit erfundenen
                      Gärten (daten/plan-beispiele.mjs)
src/style.css         Gestaltung (Design-Tokens, Suchleiste, Panel, Editor)
public/inselspiel.html  Eigenständiges Insel-Aufbauspiel (Bonus): eine einzelne
                        Datei, läuft auch ohne Server; wird mit veröffentlicht.
                        Lässt sich als App auf den Homescreen laden (PWA) und
                        läuft dann im Vollbild, auch ohne Internet. Ziel: als
                        Erste:r 1500 Siedler. Beim ersten Start erscheint eine
                        kurze, überspringbare Anleitung (später über ❓).
public/manifest.webmanifest
                        App-Beschreibung für die Installation (Name, Icons,
                        Startseite, Vollbildmodus)
public/sw.js            Service Worker: legt das Spiel im Zwischenspeicher ab,
                        damit es offline startet. Fängt bewusst nur die
                        Spiel-Dateien ab, nicht die Gartenplanung
public/icon-192.png · icon-512.png · apple-touch-icon.png
                        App-Symbole für Android und iOS
public/weisswein.html   Weißwein-Kompass (Bonus): 16 Rebsorten in einer
                        interaktiven Kreuzmatrix (Süße, Körper, Säure, Frucht,
                        Duft), Filter nach Herkunft und Essen; ebenfalls eine
                        einzelne Datei
public/weisswein-vorschau.png
                        Vorschaubild, das erscheint, wenn der Link zum
                        Weißwein-Kompass in einem Chat geteilt wird
public/kegelpegel.html  Punktestand der Kegelpegel-Olympiade (Bonus): zwei
                        Teams, zehn Spiele, Login unten für die Spielleitung.
                        Ebenfalls eine einzelne Datei; teilt den Stand über
                        Firebase live mit allen. Anleitung: KEGELPEGEL.md
public/kegelpegel-banner.jpg
                        Wappen des Kegelpegel (Kopf der Seite)
public/kegelpegel-vorschau.png
                        Vorschaubild für geteilte Links
public/grundriss-3d.html
                        Obergeschoss in 3D (Bonus): die Wohnung im oberen
                        Stock eines Zweifamilienhauses nach Bauplan (M 1:100),
                        mit Möbeln in jedem Raum. Zwei Ebenen: „1. OG“ (Plan
                        „Grundriss DG“; „Schlafen-2“ ist als Kinderzimmer
                        eingerichtet) und „DG“ (Plan „Grundriss DS“: Empore
                        über dem Westteil, Wohnraum nach oben offen, Treppe mit
                        14 Stufen). Dachflächenfenster laut Plan (u. a. im Bad).
                        Abstellraum „Abst. 2/1“ als Hauswirtschaftsraum nach
                        Fotos, geplant wie vom Küchenstudio (Raster `HWR`:
                        Sockel 10 cm, Hochschränke bis 2,12 m, Aufsatz bis
                        2,47 m, Blenden): Tür so wie gebaut (Nordteil, neben
                        der Wohnungstür). Westwand in der Reihenfolge des
                        Waschtags, nach Vorbild-Fotos: Wasch-Trocken-Säule
                        (Podest = Auszug für 2 Getränkekisten, darüber
                        Ausziehbrett für den Korb), Wäscheschrank (2 Wäsche-
                        kippen, dazwischen Klappbügelbrett aus der Schublade,
                        Waschmittel), Wäscheständer-Auszug (Flügel klappen
                        ausgezogen herunter, Seile halten sie), Schuh-
                        Hochauszug (Schuhe quer, 3 Paar hintereinander,
                        26 Paar), Putzschrank mit Saugroboter-Parkplatz
                        (Nische, Klappe nach oben) und Akkusauger, Koffer
                        oben (nicht über der Säule: dort ist die Lüftung). Flurwand flach (22 cm): Verteiler und
                        Stromkasten hinter Revisionstüren, Luftentfeuchter in
                        der offenen Nische. Drei Zustände über den
                        Umschalter in der Infokarte: „Fronten zu“ (Alltag),
                        „Innenleben“, „Wäscheständer“ (`userData.hwr`).
                        Möbelnamen tragen die Positionsnummern der Mappe
                        Ansichten Offen / Mit Dach / Grundriss, Raumwahl mit
                        Möbelliste, Rundgang auf Augenhöhe. Maße aus den
                        Maßketten abgelesen; Dachneigung (aus der 2‑m‑Linie)
                        und Möblierung angenommen. Wände, Räume, Dachfenster
                        und Möbel stehen als Listen oben im Skript
public/abstellraum-planung.html
                        Planungsmappe für den Abstellraum wie vom Küchenstudio:
                        Übersicht mit Ansichten, Grundriss und vier Wand-
                        ansichten mit Maßketten (als SVG aus der Liste `POS`
                        erzeugt, Maße in cm), Positionsliste, Hinweise und
                        offene Punkte; druckbar (A4 quer)
public/abstellraum-ansicht-1.jpg … -6.jpg
                        Ansichten aus dem 3D-Modell für die Mappe (geschlossen,
                        Innenleben, Schuhauszug, Wäscheständer, Bügelbrett mit
                        Wäschekippen, Saugroboter-Parkplatz); neu erzeugen
                        mit `node werkzeuge/abstellraum-bilder.cjs <Adresse>`
werkzeuge/abstellraum-bilder.cjs
                        Macht diese Bilder (Kamera hinter der Wand, die Wand
                        wird mit der vorderen Schnittebene weggeschnitten;
                        je Bild ein Zustand der Schränke)
werkzeuge/schriftmasse-erzeugen.cjs
                        Misst die Zeichenbreiten von Caveat und Geist neu
                        (nach einer neuen Fassung einer Schrift)
werkzeuge/lizenzen-erzeugen.mjs
                        Schreibt public/lizenzen.txt aus dem echten Bau:
                        welche Pakete im Bündel stecken, mit ihren
                        Lizenztexten (--pruefen vergleicht nur)
werkzeuge/lizenztexte/  Lizenztexte, die keinem npm-Paket beiliegen
                        (three.js r170, Apache 2.0)
public/lizenzen.txt     Die vollen Lizenztexte aller fremden Bausteine
                        (erzeugt – nicht von Hand ändern)
public/vendor/three-r170.min.js
                        three.js (3D-Bibliothek, MIT) als eigene Datei, damit
                        die 3D-Seite ohne fremde Server läuft. Gebündelt mit
                        esbuild: Kern + OrbitControls + RoundedBoxGeometry
public/luftbild-holen.html
                        Vorübergehende Testseite für Fahrplan-Schritt 4 (Rasen
                        und Wege aus dem Luftbild): holt Luftbilder
                        öffentlicher Orte – freiwillig auch den eigenen
                        Garten (aus „Meine Gärten“ oder aus der Datei von
                        „Als Datei sichern“), ohne Name und Adresse – als
                        Datei zum Abstimmen; wird danach wieder entfernt
public/planansicht-test.html
                        Vorübergehende Testseite für Fahrplan-Schritt 3
                        (Planansicht): der Bestandsplan an erfundenen Gärten
                        zum Ausprobieren am iPhone – Zoomen, Verschieben,
                        Antippen und die Zurück-Wischgeste in Safari. Eine
                        einzelne Datei aus den Bausteinen der Planansicht;
                        speichert nichts und fragt keine Dienste an. Die
                        Planansicht steckt jetzt auch in der App; die
                        Testseite bleibt, bis die Rückmeldung der Nutzerin
                        zum Ruckeln und zur Zurück-Wischgeste da ist, und
                        kommt dann weg. (Sie trägt die Bausteine im Stand
                        der Rückmeldung D7 – die späteren Behebungen am
                        Blatt, etwa beim Doppeltipp, stecken nur in der App.)
CLAUDE.md             Diese Übersicht
KEGELPEGEL.md         Bedienung und Einrichtung des Olympiade-Punktestands
MEHRSPIELER.md        Zu zweit im Inselspiel: Code vergeben, beitreten,
                      Firebase-Freigabe
```

## Veröffentlichung

Jeder Push auf den Branch wird per GitHub Actions automatisch gebaut und auf
GitHub Pages veröffentlicht (`.github/workflows/deploy.yml`). Live-Adresse:
`https://dors93-create.github.io/App-Gartenplanung/`.

Arbeitsweise (so vereinbart am 24.11.2026): Änderungen entstehen auf einem
eigenen Zweig und werden im Browser getestet. Sind die Tests bestanden, kommen
sie ohne weitere Rückfrage in den Live-Branch
`claude/grunriss-initial-setup-Fawpx` – und sind damit veröffentlicht.

## Tests

Vor jeder Veröffentlichung laufen die automatischen Tests:

```bash
npm test               # die Bausteine ohne Oberfläche (gaerten.js, bilanz.js,
                       # messen.js, verlauf.js, formen.js, luftbild.js,
                       # hoehen.js, erkennung.js, vorschlaege.js, pruefung.js,
                       # plandaten.js, planblatt.js und aus bestand.js die
                       # Typen – auch mit Blick auf die Nachbarn – und die
                       # Zeitgrenze der Kataster-Abfrage; dazu die Nachbauten
                       # von Höhenmodell und Kataster, siehe unten), ohne
                       # Browser, Sekunden
npm run test:browser   # alle Browser-Tests, gut 50 Minuten
TEST_PORT=5301 npm run test:browser   # dasselbe mit einem anderen Port für
                                      # den Dev-Server (sonst 5199)
KATASTER=nachbau npm run test:browser # das Kataster aus dem Nachbau – ohne
                                      # jede Anfrage an www.wfs.nrw.de
npm run test:browser -- gaerten   # nur einen davon: ablauf, feinheiten, gaerten,
                                  # rasen-bilanz, zeichnen, planansicht,
                                  # vorschlaege (Gartenplaner), inselspiel,
                                  # zuzweit,
                                  # zuzweit-verbindung
                                  # (Inselspiel) oder grundriss3d
                                  # (Obergeschoss in 3D)
```

- Die Browser-Tests (`tests/*.test.cjs`) bedienen die App wie ein Mensch – am
  Desktop und im Handy-Format – und prüfen jeden Schritt. `tests/browser.cjs`
  startet dafür die App lokal und beendet sie danach wieder.
- Sie brauchen Playwright mit Chromium (in den Claude-Sitzungen vorinstalliert,
  bewusst nicht in `package.json`) und Netzzugriff auf `www.wfs.nrw.de`: Das
  Kataster wird echt abgefragt (wenige Anfragen). Luftbild und Adresssuche
  werden in den Tests nicht belastet – das Höhenmodell auch nicht: Wo eine
  Suche Höhen braucht, antwortet der Nachbau `tests/hoehen-nachbau.cjs`;
  sonst ist es gesperrt, und die Leiste sagt nach „Automatisch erfassen“
  „… Das Höhenmodell ist gerade nicht erreichbar – …“.
- Antwortet das Kataster nicht (etwa weil der Dienst eine Arbeitsumgebung
  sperrt), antwortet in ablauf, feinheiten, gaerten und rasen-bilanz statt
  seiner ein Nachbau (`tests/kataster-nachbau.cjs`) – mit einer erfundenen
  Welt: dem „Beispielweg“ an der Stelle, an die die Tests fliegen, mit
  Flurstücken und Gebäuden genau dort, wo sie tippen (Flurstück A mit 9
  Seiten, 7 Gebäuden und abweichender amtlicher Fläche, sein Nachbar B,
  Flurstücke rund 100 und 200 m weiter). `tests/browser.cjs` prüft das
  einmal am Anfang (eine Anfrage, höchstens 8 Sekunden) und sagt es mit der
  Zeile „HINWEIS: Kataster nicht erreichbar – die Tests antworten aus dem
  Nachbau (erfundene Grundstücke)“; ein einzeln gestarteter Test prüft
  selbst. Erzwingen lässt sich das eine oder andere mit `KATASTER=echt` bzw.
  `KATASTER=nachbau`. Prüfungen, die an Werten des echten Orts hängen
  (Fläche, Name, Kennzeichen), prüfen im Nachbau die erfundenen Werte und
  tragen den Vermerk „[Nachbau]“. Was der Nachbau antwortet und dass seine
  Welt zu den Klick-Stellen der Tests passt, prüft
  `tests/kataster-nachbau.test.mjs` (in `npm test`). Die echte Verbindung
  zum Kataster prüft der Nachbau natürlich nicht.
- Statt des Höhenmodells antwortet in `vorschlaege` und `zeichnen` der
  Nachbau des Höhen-Dienstes (`tests/hoehen-nachbau.cjs`) – mit einer
  erfundenen Szene auf dem Grundstück von `zeichnen` (40 m × 30 m): ein Haus
  (es steht auch im nachgestellten Kataster), zwei eigene Bäume, eine Hecke
  an der Ostgrenze, ein Häuschen, das nicht im Kataster steht, ein Baum auf
  der Grenze und ein Nachbarbaum, dessen Krone hereinragt. Was die App
  daraus machen muss – Nummern, Runden, Titel, Begründungen –, steht in
  seiner Liste `ERWARTET`; dass genau das herauskommt, prüft
  `tests/hoehen-nachbau.test.mjs` (in `npm test`). Er kann sich auch anders
  verhalten: nur das Standardbild (der Rückfall auf grobe Klassen), gar
  nicht erreichbar, langsam, ganz flach oder ganz durchsichtig (keine
  einzige Höhe). Die echte Verbindung zum Höhenmodell prüft er nicht.
- Die Bausteine von Fahrplan-Schritt 2 prüft `npm test` ohne Netz:
  `hoehen.test.mjs` (Höhenstufen und Farben, Farbstil und Anfrage – Zeichen
  für Zeichen so, wie der Dienst sie angenommen hat –, der Ausschnitt samt
  Obergrenze, der eigene PNG-Leser, Rückfall, Abbruch, ein hängender
  Stand der Daten und wie lange auf einen hängenden Dienst gewartet wird),
  `erkennung.test.mjs` (künstliche Gärten aus
  `tests/kuenstlich.mjs`, je in mehreren Rasterlagen und teils unter
  Messrauschen: Kronen, Hecken über Eck und über einen Baum hinweg, Autos,
  Carports, Schuppen, Häuser ohne Eintrag im Kataster; dazu die Rechenzeit
  großer Grundstücke – sie wächst mit der Fläche, nicht mit Fläche mal
  Fläche), `vorschlaege.test.mjs` (jede Regel für „schon im Plan“ und
  „schon beantwortet“ – auch, dass ein kleiner Baum unter der Krone eines
  Nachbarbaums ihn nicht überflüssig macht und bei „Automatisch ergänzen“
  offen bleibt, was offen war –, Runden und Ladungen, alle Texte wörtlich,
  die längsten Texte), `pruefung.test.mjs` (jede Antwort, „Ändern“,
  Rückgängig und Wiederholen, welcher Vorschlag als nächster kommt, „von 9“
  in der Statuszeile) und `speicher.test.mjs` (Speicherformat 5:
  Vorschläge samt „gesamt“, unbrauchbare Vorschläge, Höhe und Breite, die
  Versionen 2 bis 6, das Umstellen auf andere Flurstücke, der
  Nachbarbaum). Als Prüfdaten dienen auch echte Antworten des
  Höhen-Dienstes für einen Wohnblock in Coesfeld (Probe vom 23.12.2026,
  `tests/daten/hoehen/`, dazu ein Auszug des Katasters in
  `tests/daten/erkennung/`). Die Suche im Browser ist nur mit den
  Nachbauten geprüft.
- Die Bausteine der Planansicht prüft `npm test` ohne Browser:
  `plandaten.test.mjs` (dieselben Zahlen wie die Flächenbilanz, der Garten
  bleibt unverändert, Norden, Antippen wie im Editor, alle Texte,
  Steckbriefe, Legende, Rechenzeit) und `planblatt.test.mjs` (gültiges SVG,
  Ausschnitt, ruhiges Bild beim Verschieben, Etiketten ohne Überdeckung,
  jedes Zeichen in der Tabelle der Schriftbreiten, Datenfarben auch bei
  Farbsehschwäche, Rechenzeit und Größe auch im riesigen Garten). Fehlen
  rough.js oder Caveat, sagt `tests/plan-pakete.mjs` das auf Deutsch.
- Neue Funktionen bekommen eigene Prüfungen; ein Fehler, der einmal gefunden
  wurde, bekommt eine Prüfung, damit er nicht zurückkommt.
- Ein Seitenfehler oder ein unerwartetes Browser-Fenster lässt den Test
  scheitern – auch wenn sonst alles stimmt.
- In `zeichnen` stellt `page.doppeltipp` einen Doppeltipp mit vorgegebenen
  Zeitstempeln nach (Teile 47 und 49, ein Doppeltipp auf eine Ecke nah an
  der ersten): Playwright schickt jedes Ereignis erst, wenn die Seite das
  vorige verarbeitet hat – zeichnete sich die Karte gerade neu, lagen die
  beiden Tipps für den Browser sonst manchmal mehr als 0,5 s auseinander,
  und die Prüfung scheiterte ohne Fehler in der App. Ein echter Finger kennt
  das nicht; der Editor rechnet mit dem Zeitpunkt der Berührung.
- Der Garten-Test (`tests/gaerten.test.cjs`) besteht aus Teilen mit je einer
  frischen Seite; jede Kataster-Abfrage geht dabei nur einmal hinaus. Am
  Handy steht jede Aktion der Liste in einer Zeile (Teil 8).
- `rasen-bilanz` prüft den Rest-Rasen und die Flächenbilanz – und
  „Automatisch erfassen“ am echten Kataster: die Gebäude mit ihrer Art und
  Herkunft (ihre Etiketten nennen den Typ, wo Platz ist), der Rest bleibt
  offen, bis man „Restfläche als Rasen“ wählt; kommt die Antwort erst
  danach, spart der Rest-Rasen die Gebäude aus, und die Leiste rät nicht,
  „Rasen“ zu wählen (ihre Texte stehen in `vorschlaege.js`). Der
  Rasen folgt
  beim Zeichnen, Ziehen und Löschen; eine Hecke zählt als Grün, auch nach
  einem Zug an ihrem Breiten-Griff (Teil 12); Gärten von früher
  werden umgestellt, ohne dass das bloße Öffnen etwas speichert; die Zahlen der Bilanz gehen genau auf
  und passen zu den Etiketten auf der Karte (der Editor misst wie das
  Kataster); über Kreuz angetippte Ecken; ein Garten mit Objekten weit
  weg von NRW öffnet sich trotzdem; die Karte am Handy hochkant und quer und
  in verschiedenen Fenstergrößen – das Grundstück liegt nach dem Öffnen neben
  oder unter ihr, nie von ihr verdeckt; die amtliche Fläche.
- `zeichnen` prüft die Werkzeuge des Editors – ohne Netz, an einem erfundenen
  Grundstück (40 m × 30 m, einmal auch 30 m × 30 m, 7 m × 30 m und
  12 m × 30 m), das als Garten im Speicher liegt: Rückgängig und Wiederholen
  (Knöpfe und Tastatur, auch zweimal schnell, während die Leiste ihre Höhe
  ändert; wer danach gleich woanders hintippt oder das Handy dreht, findet
  die runden Knöpfe gleich wieder über der Leiste; ein Tipp oder Klick mit
  etwas Dauer dort, wohin sie gerade gleiten, gilt der Karte; eine dabei
  festgehaltene Pille zieht ihr Objekt genau mit; nach einem Zug über die
  Karte – mit Finger oder Maus, auch einem ganz kurzen, auch nah an den
  Knöpfen – zählt ein Tipp auf
  „Rückgängig“ gleich wieder; ein Finger, der auf „Rückgängig“ liegt, während die Knöpfe
  losgleiten wollen, behält den Knopf unter sich), Bäume
  nacheinander (die Größe des nächsten Baums auch nach „Rückgängig“), Drehen
  (ein kleiner Zug dreht wenig – auch nachdem Leiste oder Flächenbilanz ihre
  Höhe geändert haben), Rechtecke (auch auf gedrehter Karte), neue Ecken und
  Ecken löschen, über Kreuz Gezeichnetes (auch aus Gärten von früher), Typ
  und Name (ein Name geht nicht verloren, wenn das Feld nicht verlassen wird
  – auch nicht beim Neuladen oder Wechsel in eine andere App; lange Namen
  gekürzt, auch mit Emojis, Flaggen und Hautfarben; Enter und Esc im
  Namensfeld, auch am Tablet mit Tastatur), Zaun und Hecke (auch mit neuem
  Typ oder langem Namen genau verschieben); Bäume in enger Reihe, zügig
  getippt und mit Doppeltipp (knapp daneben: mit Hinweis), kleine Fingerzüge
  an ihren Griffen, ein Tipp mit leicht verrutschtem Finger (an Ecke und
  Rand-Griff); Ecken löschen ohne Versehen (zweites Entf, Doppelklick,
  festgehaltene Taste); Doppelklicks aus Gewohnheit auf Knöpfe, auf die
  Pfeile der Typen-Reihe und auf Griffe (die Karte zoomt nicht); eine Fläche
  an ihrer ersten Ecke schließen (am Handy auch knapp daneben, auch bei
  einer L-förmigen Terrasse, einem Haus mit Versatz, einem kleinen Beet und
  einem Eckbeet – auch an seiner spitzen Ecke begonnen –, einem runden Teich
  und einem Beet mit sanftem Knick, dort auch mit der Maus genau auf den
  Punkt, auch am kleinsten Handy – fehlt dagegen noch eine Ecke nah an der
  ersten, ist ein Tipp knapp daneben diese Ecke: bei einem schmalen Weg,
  gerade, mit schrägem Ende, in L- oder U-Form und bei einer L-Terrasse
  oder einem Haus, an ihrem Absatz begonnen, auch mit einem Zwischenpunkt
  auf einer Seite, ebenso die andere Ecke einer Nische im Haus oder eines
  Abzweigs am Weg; am kleinsten Handy ganz nah daneben, bei einer leicht
  geknickten Seite oder bei einem Trapez-Beet ein Hinweis statt einer
  stillen falschen Form; ein Doppeltipp auf eine Ecke nah an der ersten
  schließt nichts; ein Rasen an einer schiefen Grenze, ein Trapez-Rasen,
  ein Beet am geknickten Zaun und ein Rasen mit sanftem Knick an der
  letzten Ecke schließen auch mit einem Tipp schräg daneben, mit der Maus
  schon mit einem Klick auf den Rand des Punkts; ein Eckbeet, am rechten
  Winkel begonnen, bekommt bei einem Tipp außen einen Hinweis statt einer
  Phantom-Ecke; „Rückgängig“ gleich nach dem Fertigstellen öffnet Fläche
  und Linie wieder); Formen ohne
  Fläche und Tipps zu nah an der vorigen Ecke (mit Hinweis); was ein Tipp
  neben einer Linie wählt; „Automatisch erfassen“, während schon gezeichnet
  wird (die Antwort des Katasters ist dabei nachgestellt – eine Garage mit
  ihrer Herkunft und dem Etikett „Garage · 80 m²“, ein Bauteil, das
  wegbleibt –, ohne Gebäude und ohne Funde im Höhenmodell – nachgestellt,
  ganz flach – wird nichts gespeichert; ist das Kataster nicht
  erreichbar, sagt die Leiste das, gespeichert wird nichts, und ein zweiter
  Versuch geht; ein Anbau am eigenen Haus wird ein Haus, ein Schuppen am
  Haus des Nachbarn bleibt ein Gartenhaus); die Etiketten von Gebäuden
  nennen den Typ nur, wo Platz ist (am Handy – iPhone SE und iPhone 13 –
  zeigt eine Garage am Haus nur ihre Zahl, eine frei stehende den Typ,
  nichts überdeckt sich; nach dem Hineinzoomen bekommt auch die Garage am
  Haus den Typ zurück, ihre Pille trägt ihn immer; am Desktop nach dem
  Herauszoomen nur die Zahl, nach dem Drehen der Karte wieder mit Typ; die
  Etiketten des Grundstücks und die Seitenlängen des angetippten Hauses
  zählen dafür nicht; ein Gebäude mit Namen zeigt immer „Name · Fläche“,
  auch dicht am Haus und auf seiner Pille); die
  Zeile mit dem Flugdatum des Luftbilds und der Knopf
  „Sommerbild“ (die Antworten des Luftbild-Dienstes sind nachgestellt, die
  Kacheln einfarbig, so dass ein Bildschirmfoto zeigt, welches Bild die
  Karte zeigt: Datum und Laub, an und aus – auch, solange die Kacheln des
  Sommerbilds noch laden –, ein Doppeltipp, solange das Archiv noch sucht,
  beim Schließen wieder das aktuelle Luftbild, Antworten gemerkt, Dienst
  nicht erreichbar oder mit Fehlermeldung, kein Sommerbild im Archiv,
  Kacheln des Sommerbilds, die scheitern (Status 500 oder Fehlermeldung),
  gleiche Höhe vor und nach der Antwort – auch mit Meldung –, am Handy erst
  aufgeklappt (zugeklappt mit Sommerbild der Vermerk im Kopf), quer neben
  dem Kopf – auch mit langem Gartennamen und mit Meldung –, am kleinsten
  Handy ragt die Meldung nicht über den Knopf); ein Zaun an jeder
  Grundstücksgrenze (Desktop, Handy hochkant und quer); die Griffe eines
  Objekts am Südrand liegen frei (am Desktop in drei Fenstergrößen, am
  Handy; auch bei einem schmalen Grundstück, das größer zu sehen ist – ein
  breites Etikett rückt dort neben die runden Knöpfe, bei Beet und Baum;
  auch beim Zeichnen von Rasen reicht die Leiste nie bis an den Südzaun);
  die Seitenlängen eines Beets am Südrand oder in der Südost-Ecke liegen
  frei, nicht unter Leiste oder runden Knöpfen; der Nachbarbaum (heller
  gefüllt und gestrichelt – aus einem Bildschirmfoto gemessen –, sein
  Etikett mit Typ nur, wo Platz ist, nach dem Hineinzoomen wieder mit Typ,
  mit Namen immer „Walnuss · Ø 6 m“; in der Flächenbilanz für sich gezählt;
  Baum ↔ Nachbarbaum in der Zeile „Typ“, mit Rückgängig, Wiederholen und
  Strg + Z; nicht in der Reihe zum Zeichnen; am iPhone SE Etiketten, Zeile
  „Typ / Name“ und die aufgeklappte Flächenbilanz – dass „Nachbarbaum“ dort
  in der Typ-Auswahl abgeschnitten ist, wie schon „Gewächshaus“, vermerkt
  der Test als „HINWEIS (offen)“); die Leiste in Ruhe mit „Plan ansehen“
  (Teile 66 bis 70, auch am iPhone SE der 3. Generation: der Knopf hinter
  „Schließen“, beim Einpassen zählt die Leiste – auch mit ihrem längsten
  Hinweis; ihre Höhe nach dem Bauplan von Fahrplan-Schritt 3 – wo sie eine
  Reihe höher wird, sagt es „HINWEIS (Bauplan 6.4)“, und am kleinsten
  Handy quer, wo sie den Süden verdeckt, „HINWEIS (offen)“ mit ihrer Höhe
  mit und ohne den Knopf); Hecken in echter Breite (Teile 71 bis 79, ihre
  Breite aus dem Bildschirmfoto gemessen, am Desktop bei drei Zoomstufen, am
  iPhone SE und 13 bei zwei: auch ohne Angabe und in Gärten von früher, der
  Zaun bleibt dünn; ein Tipp auf den Rand des Bands und knapp daneben; der
  Griff für die Breite mit Maus und Finger, auch auf gedrehter und gekippter
  Karte und an jedem Rand des Grundstücks; ein Schritt für „Rückgängig“, die
  nächste Hecke gleich breit, Hecke ↔ Zaun; ein Zaun, ein Baum (auch einer,
  der etwas breiter ist als die Hecke) oder ein Beet im Band bleibt
  antippbar – ein Gartenhaus, das nur ein Stück darunter liegt, nimmt ihr
  den Tipp nicht weg; die Etiketten neben dem Band – auch
  nicht auf dem einer anderen Hecke –, die Leiste nicht
  höher); am
  Handy Größen, Lage und Eingabe, die höhere Leiste beim
  Bearbeiten, die aufgeklappte Flächenbilanz – und das Drehen des Handys.
- `planansicht` prüft das Blatt „Plan ansehen“ ohne Netz – Teil A an der
  Testseite `tests/planansicht-seite.html` mit erfundenen Gärten in sieben
  Fenstergrößen (Öffnen, Kopf, Steckbriefe, Zoomen und Ziehen, Legende,
  Schließen samt Verlauf, Drehen, dunkles System, Schrift, Zeiten,
  Etiketten mit Emoji, Bilder mit nachgestellter Farbsehschwäche), dazu, ob
  das Blatt flüssig bleibt (A17–A19, iPhone 13 mit Pixeldichte 3 und
  iPhone SE): kein SVG-Filter und kein Mischmodus im Blatt, die Körnung als
  feste Kachel über dem Plan; beim Zoomen und Ziehen je Bild nur das
  Verschieben des fertigen Bilds (nach den Zählern des Browsers kein
  Layout und kein Neuzeichnen); ein üblicher Zug (150 Bildpunkte, langsam
  wie zügig) und schnelle Wischer zeichnen gar nicht neu, ein langer Zug
  genau einmal und ohne Streifen ohne Plan; beim Antippen steht der
  Steckbrief da, bevor neu gezeichnet wird. (Die Zeiten selbst – etwa die
  längste Pause mit gebremstem Prozessor – prüft der Test nicht, er zählt
  das Zeichnen; wie es sich am iPhone anfühlt, zeigt nur das Gerät.) Dazu
  die Funde der Prüfung nach dem Einmischen der Ruckel-Behebung: Ein
  Doppeltipp auf ein Objekt, nach dessen erstem Tipp der Plan rückt, öffnet
  dessen Steckbrief, ein Doppeltipp daneben keinen (ein Tipp an anderer
  Stelle zählt gleich, ein Zug gleich danach verschiebt); schließt das
  Blatt mitten in einem Zug oder Zoom, bleibt nichts davon zurück (kein
  Mauszeiger „grabbing“); gedreht, während ein Finger zieht, steht das
  Blatt gleich ganz gemalt in der neuen Lage; die Seite unter dem Blatt ist
  unsichtbar, solange es offen ist (nach jedem Schließweg wieder zu
  sehen).
  Teil B in der App (Liste und Editor-Knopf, Doppeltipp – auch dort, wo
  auf dem Blatt danach der Plan liegt (iPhone 13 quer) –, eben getippter
  Name auch bei vollem Speicher – schon der erste Tipp auf „Fertig“
  wirkt –, gesperrte Tasten, Baustein nicht ladbar, alter Plan ohne
  Umriss – die Meldungen auch für Vorlese-Programme –, nur eigene Dateien,
  Zurück-Geste, Lizenzliste – auch in einer Arbeitskopie, deren
  node_modules nur eine Verknüpfung ist – und der Link „Lizenzen“ in der
  Quellenangabe der Karte: neuer Tab, seine Adresse liefert genau
  `public/lizenzen.txt`, und die Quellenangabe verdeckt keinen Knopf der
  App (iPhone SE, Rechner); das Kataster immer aus dem
  Nachbau). Dazu die Funde der Prüfung des Einbaus: Dauert das Laden, und
  man öffnet inzwischen die Prüf-Karte, zeichnet, schließt den Editor,
  öffnet einen anderen Garten oder tippt in der Liste „Weiter planen“, geht
  das Blatt danach nicht auf; ein Doppeltipp auf „‹ Zurück“ oder „Prüfen“
  (Handy und Rechner) trifft mit dem zweiten Tipp nicht die App darunter,
  andere Tipps zählen gleich wieder. Und die Funde der Prüfung nach dem
  Einmischen der Ruckel-Behebung: Der Fokus kommt auch dann auf „Plan
  ansehen“ zurück, wenn der Knopf beim Antippen keinen Fokus bekommt (wie
  in Safari nachgestellt); nach dem Neuladen bei offenem Blatt verlässt
  schon der erste Schritt zurück die App; Enter auf „‹ Zurück“
  festgehalten öffnet das Blatt nicht gleich wieder; aus dem Editor des
  großen Testgartens sind bei offenem Blatt Karte, Etiketten und Leiste
  unsichtbar und es bleiben wenige Ebenen (vorher 320), danach steht der
  Editor Bildpunkt für Bildpunkt wie vorher da.
- `vorschlaege` prüft die Prüfung der Vorschläge – ohne Netz, am erfundenen
  Grundstück von `zeichnen` (40 m × 30 m), das als Garten mit offenen
  Vorschlägen im Speicher liegt (Desktop und iPhone SE, hochkant und
  quer): die Hinweise in Leiste und Flächenbilanz (offene Vorschläge zählen
  nicht mit), die Prüf-Karte mit genau den Texten aus `vorschlaege.js`,
  gestrichelte und nummerierte Vorschläge auf der Karte, „Stimmt“ (mit
  Herkunft), „Gibt es nicht“, „Überspringen“, „Später“ (auch Esc, auch
  nach dem Neuladen), ein Tipp auf Schild oder Krone (auch mit dem
  Finger), ein Doppelklick auf „Stimmt“, Runde 1 und 2 in Ladungen zu
  höchstens 10, „Alle n übernehmen“ als ein Schritt, der Hinweis am Ende;
  „Ändern“ (Griffe, ein Schritt mit allem Ziehen, ein winziger Zug am Griff
  beendet es nicht, „Löschen“, Rückgängig mitten darin) – und die beiden
  Fallen aus dem ersten Bau: Eine kleine Korrektur lässt den überlappenden
  Nachbarbaum nicht verschwinden, und kommt die Antwort des Katasters
  während eines Zugs oder während „Ändern“, setzt „Rückgängig“ nichts auf
  eine Zwischenlage; was von Hand gezeichnet ist, macht Vorschläge
  überflüssig; das Sommerbild während der Prüfung (die Antworten des
  Luftbild-Dienstes sind nachgestellt, die Kacheln einfarbig: von selbst
  an und wieder aus, selbst ein- oder ausgeschaltet, mit Laub keins, das
  Flugdatum kommt spät, die Prüfung endet, während das Archiv noch sucht);
  ein Vorschlag, der aus dem Bild ragt, rückt herein, ohne die übrigen
  Schilder unter die Leiste zu schieben; am iPhone SE passt die Karte
  (jede Knopfreihe eine Zeile, nichts ragt heraus, kein leerer Streifen,
  jede Begründung hochkant ganz, die runden Knöpfe frei, das Grundstück
  nicht verdeckt) – quer vermerkt der Test eine abgeschnittene Begründung
  als „HINWEIS (offen)“. Dazu die Suche selbst – „Automatisch erfassen“
  und „Automatisch ergänzen“ mit dem nachgestellten Höhen-Dienst
  `tests/hoehen-nachbau.cjs` (seine Szene steht auf demselben Grundstück;
  geprüft in `npm test`) und nachgestelltem Kataster: was die Leiste
  währenddessen sagt (der Knopf gesperrt), dass die Prüfung von selbst
  beginnt – mit genau den Vorschlägen, die der Nachbau verspricht (Nummern,
  Runden, Texte, Lage), gefragt mit 15 m Rand –, Antworten, Neuladen, dass
  „Automatisch ergänzen“ nur Neues vorschlägt (auch die Garage aus dem
  Kataster) und sonst „Nichts Neues gefunden …“ sagt, ein Doppelklick auf
  „Automatisch erfassen“, Höhenmodell oder Kataster nicht erreichbar, ein
  Grundstück zu groß für die Höhen, Zeichnen während der Suche (die
  Zeichnung bleibt, ein dabei gesetzter Baum kommt nicht als Vorschlag;
  kommen die Vorschläge, während eine Ecke gezogen wird, warten sie bis zum
  Loslassen und sind ein eigener Schritt), „Schließen“ bricht die Suche
  samt ihren Anfragen ab, „Rückgängig“ und „Wiederholen“ danach, der
  Rückfall auf grobe Höhenklassen, das
  Sommerbild, und am iPhone SE die Leiste mit den längsten Hinweisen der
  Suche (das Grundstück bleibt frei), die Prüf-Karte und „Alle 3
  übernehmen“ mit dem Finger. Dazu je eine Prüfung für die Funde der
  Prüfung von Fahrplan-Schritt 2: „Rückgängig“ gleich nach „Vorschläge
  prüfen“ öffnet keine Zeichnung unter der Prüf-Karte; ein Doppeltipp auf
  ein Schild zoomt nicht (Desktop, iPhone 13); Schilder am Bildrand stehen
  ganz im Bild, und nach dem Drehen des Handys rückt die Karte den
  Vorschlag wieder herein (iPhone SE und 13 – am iPhone SE quer bleibt
  über der hohen Leiste kaum Platz, das vermerkt der Test als „HINWEIS
  (offen)“); scheitert die Suche bei offener Prüf-Karte, kommt die Meldung
  nach „Später“; Neuladen mitten in „Ändern“; ein Höhenbild ohne Daten und
  eine Antwort des Katasters ohne Liste von Gebäuden gelten wie „nicht
  erreichbar“; „7 Vorschläge offen“ in „Meine Gärten“; ein offener
  Nachbarbaum bleibt offen; „von 6“ bleibt; der Fokus folgt der
  Prüf-Karte (Tastatur); „Später“ trifft am Handy auch knapp daneben. Und
  die Hecken in echter Breite (Teil 30): ein Vorschlag so breit wie erkannt,
  mit gestricheltem Rand, auch am Rand des Bands antippbar; nach „Stimmt“
  genauso breit im Plan; mit „Ändern“ am Griff eingestellt – ein Schritt für
  „Rückgängig“.
- `grundriss3d` prüft die 3D-Seite am Desktop und im Handy-Format: Szene wird
  gezeichnet, jedes Möbel steht in seinem Raum, keine Wände überlappen, weder
  Mauer noch Möbel ragen durchs Dach, nichts flackert (Fußböden und Teppiche
  mit Abstand, genauer Tiefenpuffer), Dachfenster im Bad, Abstellraum (Tür an
  der gebauten Stelle, alles Gewünschte da, Verteiler und Stromkasten frei,
  nichts ragt in die Decke unter der Empore, im Alltag alle Fronten zu und
  mindestens 80 cm Gang, der Umschalter Fronten zu / Innenleben /
  Wäscheständer wirkt, beim Öffnen stößt nichts an, Bügelbrett auf Arbeitshöhe,
  Flügel des Wäscheständers waagerecht, vor der Roboter-Nische ist der Boden
  frei, Luftentfeuchter nicht vor Router und Kabelkanal; die Planungsmappe hat dieselben
  Maße wie das Modell und passt aufs Handy), die drei Ansichten,
  beide Ebenen (1. OG und DG mit Empore), Raumwahl, Antippen eines Möbels,
  Rundgang. WebGL läuft dabei ohne Grafikkarte (SwiftShader); kein Netz nötig.
- Das Inselspiel hat drei eigene Browser-Tests im Handy-Format: `inselspiel`
  (kurze Anleitung, Siegziel, Spielstände), `zuzweit` (gemeinsamer Start, Tempo
  und Pause vom Gastgeber, ruhige Fahrt beim Gast, kein Spielstand geht
  verloren) und `zuzweit-verbindung` (Eröffnen, Beitreten, Meldungen bei
  fehlender Freigabe oder Funkstille). Sie spielen zu zweit in zwei Fenstern
  über die echten Knöpfe. Die Firebase-Datenbank ist dabei nachgebaut
  (`tests/firebase-nachbau.cjs`): Es geht nichts ins Netz und nichts in die
  echte Datenbank – die echte Firebase-Strecke prüfen sie also nicht.
- Bildschirmfotos der Tests landen in `tests/ausgabe/` (nicht im Git).

## Lokal starten

```bash
npm install   # einmalig: Abhängigkeiten installieren
npm run dev   # Dev-Server starten – URL erscheint im Terminal (z. B. http://localhost:5173)
```

Im Browser die angezeigte Adresse öffnen. Mit `Strg + C` im Terminal stoppen.

Produktions-Build erzeugen: `npm run build` (Ergebnis liegt in `dist/`),
Vorschau davon: `npm run preview`.

## Design-Konventionen

- **Hell & ruhig:** weißer/sehr heller Hintergrund, viel Weißraum.
- **Genau EINE Akzentfarbe:** ein frisches Grün (`--accent: #16a34a`),
  sparsam eingesetzt; sonst neutrale Grautöne.
- **Farben für Daten sind etwas anderes:** Der Balken der Flächenbilanz hat je
  Gruppe eine eigene Farbe (`--bilanz-…`), angelehnt an die Farben auf der
  Karte und darauf geprüft, dass man sie auch mit Farbsehschwäche
  auseinanderhält – nur gemeinsam und geprüft ändern. Text trägt nie eine
  dieser Farben.
- **Sanfte Schatten statt harter Rahmen,** dezent abgerundete Ecken.
- **Mobile-first:** funktioniert sauber auf Handy und Desktop.
- Farben, Schatten und Radien stehen als CSS-Variablen oben in `src/style.css`.

## Code-Konventionen

- Code und Kommentare auf Deutsch, ausführlich kommentiert.
- Einfachheit vor Cleverness – verständlich für Nicht-Programmierer:innen.
- Konfigurierbare Werte (URLs, Zoomstufen) stehen gesammelt oben in `main.js`.
- Ein- und Ausblenden läuft über das HTML-Attribut `hidden`. Eine Regel oben in
  `style.css` gibt ihm Vorrang vor eigenen `display`-Angaben – nicht entfernen.
