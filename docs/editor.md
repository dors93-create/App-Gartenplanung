# Der Editor: Objekte zeichnen, bearbeiten, bemaßen (Schritt 3a)

Worum es geht: Im Editor zeichnet man ein, was im Garten steht, ändert es und
sieht seine Maße; oben zeigt die Flächenbilanz, wie sich das Grundstück
aufteilt. Die Bedienung steckt in `src/editor.js`, gerechnet wird in kleinen
Bausteinen ohne Oberfläche.

Der Zauberstab steht in [rasen-wege-zauberstab.md](rasen-wege-zauberstab.md),
die Prüfung der Vorschläge in [baeume-und-hecken.md](baeume-und-hecken.md).

## Dateien im Code

- `src/editor.js` – Schritt 3a: Objekte zeichnen/setzen, bearbeiten (Griffe,
  Drehen, Ecken, Typ und Name), bemaßen, speichern; die Prüfung der Vorschläge
  beider Teile und die Suche („Automatisch erfassen“ / „Automatisch ergänzen“,
  auch nach Rasen und Wegen); der Zauberstab
- `src/typen.js` – Objekt-Typen (Name, Art, Farben, Stapelfolge, beim Zaun die
  Strichbreite, ob ein Typ in der Reihe zum Zeichnen steht und ob sein Rand
  gestrichelt ist), zu welcher Gruppe der Flächenbilanz jeder Typ zählt und wie
  breit eine Hecke ist
- `src/formen.js` – Formen verändern: drehen, Rechteck aus zwei Ecken,
  Rechteck-Ecke ziehen, über Kreuz angetippte Ecken ordnen, eine Hecke breiter
  ziehen; ob ein Tipp nah an der ersten Ecke eine Fläche schließt oder eine Ecke
  setzt – nur das Rechnen (ohne Karte/Oberfläche)
- `src/verlauf.js` – Rückgängig/Wiederholen: merkt sich frühere Stände des Plans
  (ohne Karte/Oberfläche)
- `src/bilanz.js` – Rest-Rasen und Flächenbilanz: nur das Rechnen (ohne
  Karte/Oberfläche)
- `src/bilanzkarte.js` – Die Karte mit der Flächenbilanz oben im Editor
- `src/messen.js` – Längen und Flächen der Objekte messen – in UTM-Metern, wie
  das Kataster: nur das Rechnen (ohne Karte/Oberfläche)
- `src/beschriftung.js` – Zahlen und Namen auf den Etiketten („6,4 m“, „1.234
  m²“, Namen auf 20 ganze Zeichen gekürzt) – dieselben Regeln im Editor und in
  der Planansicht

**Geprüft von:** `zeichnen` und `rasen-bilanz` im Browser, `formen`, `verlauf`,
`bilanz` und `messen` mit `npm test`. Was jeder Test prüft:
[tests.md](tests.md).

## Zeichnen: Flächen, Bäume, Linien

Nach „Garten erfassen" können Objekte selbst eingetragen werden: Flächen (Haus,
Gartenhaus, Gewächshaus, Carport, Stellplatz, Terrasse, Weg, Pool, Beet, Rasen)
wahlweise frei zeichnen, als Rechteck – es steht gerade auf dem Bildschirm, auch
auf einer gedrehten Karte – oder mit dem Zauberstab (siehe
[rasen-wege-zauberstab.md](rasen-wege-zauberstab.md)). Werden die Ecken „über
Kreuz“ angetippt, verbindet der Editor sie der Reihe nach (mit Hinweis).

Bäume als Kreis (Mittelpunkt + Radius): Das Werkzeug bleibt gewählt, jeder Tipp
setzt den nächsten Baum, so groß wie der Baum, dessen Größe zuletzt gesetzt oder
geändert wurde (auch nach „Rückgängig“ – ein zurückgenommener Name ändert daran
nichts); „Fertig“ beendet das Setzen. In einer engen Reihe zählt jeder Tipp –
auch zügig getippt und auch einer auf den Griffen des eben gesetzten Baums
(selbst wenn der Finger dabei ein wenig verrutscht); ein kleiner Fingerzug an
diesen Griffen (ab etwa 8 Bildpunkten) setzt dagegen keinen weiteren Baum.

Zaun und Hecke als Linie: Punkte antippen, „Linie fertig“ (Speicherform
`art: "linie"`, offene Punktfolge) – der Zaun ein dünner Strich, die Hecke so
breit, wie sie ist (siehe „Hecken in echter Breite“).

### Doppeltipps und Tipps dicht beieinander

Beim Zeichnen zoomt ein Doppeltipp die Karte nicht – auch nicht der, mit dem
eine Form fertig wird. Ein Tipp (fast) auf den zuletzt gesetzten Punkt oder Baum
zählt nicht – bei Bäumen auch der zweite Tipp eines Doppeltipps mit etwas
verrutschtem Finger (bis 12 Bildpunkte daneben, binnen 0,3 s; ein
versehentlicher Doppeltipp setzt also nichts doppelt). Lag der zweite Tipp ein
Stück daneben, sagt die Leiste das – vielleicht war der nächste Baum einer sehr
dichten Reihe gemeint (dann etwas langsamer tippen).

Ecken dürfen dagegen schnell nacheinander und nah beieinander liegen. Wer mit
Absicht so nah an die vorige Ecke tippt (eine sehr kleine Form), bekommt einen
Hinweis: vorher hineinzoomen.

### Eine Fläche an ihrer ersten Ecke schließen

Ein Tipp auf die erste Ecke schließt eine frei gezeichnete Fläche (wie „Fläche
fertig“) – am Handy auch einer bis 12 Bildpunkte daneben, mit der Maus nur ein
Klick auf den Punkt selbst (bis 9 Bildpunkte; ab drei Ecken ist der erste Punkt
dafür etwas größer gezeichnet).

Fehlt aber noch eine Ecke, die selbst nah an der ersten liegt, ist ein Tipp auf
sie diese Ecke – die Fläche wird nicht still ohne sie angelegt. Das erkennt der
Editor an der Lage des Tipps und der Form, die schon gezeichnet ist
(`ersteEckeTipp` in `formen.js`):

- Ein Tipp auf den Punkt selbst schließt immer – auch einen runden Teich oder
  ein Beet mit einem sanften Knick: mit dem Finger bis 4 Bildpunkte daneben, mit
  der Maus ein Klick auf den ganzen Punkt, so wie er zu sehen ist (7
  Bildpunkte).
- Ein Tipp auf die zuletzt gesetzte Ecke zählt nicht – auch nicht, wenn sie nah
  an der ersten liegt: Ein Doppeltipp, mit dem eine solche Ecke gesetzt wird,
  schließt die Fläche nicht.
- Eine Öffnung in einer geraden Seite – eine Nische im Haus, ein Abzweig am Weg,
  ein Schlitz im Beet –, an einer ihrer Ecken begonnen und zuerst außen herum
  gezeichnet: Beim Schließen läge die erste Ecke mitten auf einer geraden Seite.
  Dann ist ein Tipp auf die Schluss-Seite die andere Ecke der Öffnung.
- Ergäbe er als Ecke keinen Sinn (der Rand kehrte an ihm um, die erste Ecke läge
  auf einer Geraden, eine neue Seite kreuzte eine andere), schließt er – etwa
  bei einem Eckbeet, an einer spitzen Ecke begonnen.
- Liegt er bei einer rechtwinkligen Form dort, wo die Ecke einer Stufe fehlt –
  die Schluss-Seite liefe schräg, mit ihm als Ecke dagegen parallel zu den
  Seiten (eine L-Terrasse oder ein Haus, an ihrem Absatz begonnen; ein L- oder
  U-Weg; die vierte Ecke eines Wegs, auch mit schrägem Ende) –, wird er diese
  Ecke. (Die erste Seite muss dafür selbst parallel zu den Seiten laufen – sonst
  ist die erste Ecke eher der Knick einer schrägen Seite.) Hat die Form auch
  schräge Ecken (Fase, Erker, Giebel, eine leicht geknickte Seite) oder läuft
  ihre letzte Seite schräg, könnte die schräge Schluss-Seite gewollt sein: Dann
  zählt der Tipp nicht, und die Leiste sagt, was hilft („Fläche fertig“ oder
  hineinzoomen). Keine Stufe ist es, wenn die Schluss-Seite genau so läuft wie
  eine lange Seite der Form (ein Beet an einem geknickten Zaun, am Knick
  begonnen) – oder wenn sie nur wenig schräg läuft gegen die Größe der Fläche
  (ein Rasen an einer schiefen Grundstücksgrenze, ein Trapez mit einer leicht
  schrägen Kante): Dann schließt der Tipp.
- Entstünde beim Schließen an der ersten Ecke eine spitze Zacke (das Ende eines
  schmalen Wegs fehlt noch), schließt nur ein Tipp bis zur halben Breite dort;
  weiter daneben wird er eine Ecke. Entstünde die Zacke an der letzten Ecke (und
  der Tipp liegt deutlich neben der Schluss-Seite), lässt sich nicht sagen, was
  gemeint war: Ein Eckbeet, am rechten Winkel begonnen, sieht genauso aus wie
  ein Trapez-Beet, dem die vierte Ecke noch fehlt. Ein Tipp dort weiter daneben
  als die halbe Breite zählt dann nicht, und die Leiste sagt, was hilft.
- Sonst ist die Fläche fertig: Ein Tipp bis 12 Bildpunkte daneben schließt –
  auch bei einem kleinen Beet und auch, wenn irgendwo eine kurze Seite ist (ein
  Absatz an der Terrasse, ein Versatz am Haus).

Der erste Punkt ist nur dann größer gezeichnet, wenn jeder Tipp auf ihn
schließt. Ein Tipp, der nicht schließt, aber ganz nah daneben liegt (bis 6
Bildpunkte), zählt gar nicht – die Leiste sagt, was hilft.

#### Was sich nicht unterscheiden lässt

Nicht unterscheiden lässt sich eine Fase direkt an der ersten Ecke von einer
Stufe, deren Ecke noch fehlt: Ein Tipp dorthin, wo die Stufen-Ecke läge, wird
eine Ecke („Rückgängig“ nimmt sie zurück). Ebenso wenig ein fertiges kleines
Dreieck, Trapez oder Parallelogramm, an seiner spitzen Ecke begonnen, von einem
schmalen Stück, dessen Ende noch fehlt: Ein Tipp mehr als die halbe Breite neben
der ersten Ecke, dorthin, wo das Ende liegen könnte, wird eine Ecke. Und eine
kleine Nische mit zwei fehlenden Ecken, an ihrer inneren Ecke begonnen, sieht in
einem großen Haus aus wie eine leicht schräge Seite: Dann schließt der Tipp.

Schließt ein Tipp eine Fläche zu früh, öffnet „Rückgängig“ sie wieder (siehe
„Rückgängig, Wiederholen und die Tasten“).

### Linien rundherum, Formen ohne Fläche

Bei einer Linie ist ein Tipp auf den ersten Punkt ein weiterer Punkt – ein Zaun
darf rundherum gehen.

Was keine Fläche ergibt, wird nicht angelegt – ein „Rechteck“ aus zwei Tipps auf
gleicher Höhe, eine Fläche aus Ecken auf einer Linie; die Leiste sagt dann, was
zu tun ist.

## Doppelklicks und die runden Knöpfe

Doppelklicks aus Gewohnheit: Rückt nach einem Klick ein anderer Knopf an
dieselbe Stelle (etwa „Automatisch ergänzen“ nach „Fertig“), trifft ihn der
zweite Klick eines Doppelklicks nicht; ein Doppelklick auf einen Typ wählt ihn
(statt ihn gleich wieder abzuwählen).

Zweimal derselbe Knopf – etwa „Rückgängig“ – zählt zweimal: Ändert die Leiste
nach einem Tipp auf „Rückgängig“ oder „Wiederholen“ ihre Höhe, bleiben die
beiden runden Knöpfe einen Moment (0,8 s) stehen, wo sie waren, und gleiten erst
dann an ihren Platz. Tippt man in diesem Moment woanders hin (ein Objekt, einen
Typ) oder dreht das Handy, stehen sie sofort wieder direkt über der Leiste – sie
schweben nie mitten über der Karte, und ein Tipp dorthin gilt dem, was auf der
Karte liegt.

Gleiten sie dabei unter einen Finger, der noch aufliegt (oder eine gedrückte
Maustaste), nehmen sie diesen Tipp nicht an – er gilt der Karte –, gleich danach
aber wieder jeden, auch direkt nach einem Zug über die Karte (auch einem ganz
kurzen, auch nah an den Knöpfen). Liegt ein Finger auf einem der beiden Knöpfe,
bleiben sie, bis er abhebt – auch wenn sie gerade losgleiten wollten.

Auch die Pfeile am Rand der Typen-Reihe zählen jeden Tipp. Ein Doppelklick auf
einen Griff zoomt die Karte nicht (und hebt die Wahl einer eben angetippten Ecke
nicht gleich wieder auf). Als Doppelklick gilt ein zweiter Klick binnen 0,5 s
und höchstens 12 Bildpunkte neben dem ersten.

Am iPhone soll ein Doppeltipp auf einen Knopf, ein Auswahlfeld oder einen Link
nicht die ganze Seite vergrößern (`touch-action: manipulation` in `style.css`;
am Gerät noch nicht geprüft); die Karte und das Blatt „Plan ansehen“ regeln das
selbst.

## Bearbeiten mit Griffen

Bearbeiten: Objekt antippen → ziehbare Griffe als native MapLibre-Marker:

- Ecken verschieben (ein Rechteck bleibt dabei ein Rechteck),
- an den kleinen Punkten zwischen zwei Ecken eine neue Ecke herausziehen,
- eine Ecke antippen und „Ecke löschen“ (ein Griff folgt dem Finger erst ab etwa
  8 Bildpunkten, der Maus ab 3 – ein Tipp mit leicht verrutschtem Finger bleibt
  ein Tipp, und ein Klick nach einem winzigen Zug mit der Maus gilt dem Griff,
  nicht der Karte daneben: die Auswahl bleibt; ein Griff, auf dem ein Finger
  ruht, rückt nicht weg, und das Objekt folgt beim Ziehen danach genau dem
  Finger),
- bei Bäumen den Radius ändern,
- eine Hecke breiter oder schmaler ziehen (siehe „Hecken in echter Breite“),
- eine Fläche am Pfeil über ihr drehen (ist darüber kein Platz, steht der Pfeil
  darunter; ändern Leiste oder Flächenbilanz ihre Höhe, rückt er mit).

Bricht das Handy die Berührung ab – Kontrollzentrum, Anruf, Wisch vom
Bildschirmrand –, lässt man die Maustaste neben der Karte los (auch über einem
ausgegrauten Knopf) oder erfährt die Seite vom Loslassen gar nichts (das Menü
der rechten Maustaste liegt darüber), gilt das als Loslassen: Das Objekt bleibt,
wo es gerade ist, gespeichert, ein Schritt für „Rückgängig“. Das gilt für jeden
Griff, auch für die Pille. Wird von zwei Fingern nur der andere abgebrochen,
zieht der am Griff weiter.

Nach „Ecke löschen“ bleibt der Knopf ausgegraut an seinem Platz, bis die nächste
Ecke angetippt ist: Ein zweiter Klick oder ein zweites Entf löscht nie die ganze
Fläche. Wird die Fläche danach anders geändert (etwa verschoben), verschwinden
Knopf und Hinweis, und Entf löscht wieder wie gewohnt das ausgewählte Objekt.

### Das Etikett ist der Griff zum Verschieben (die „Pille“)

Das Etikett mit Fläche, Durchmesser oder Länge ist zugleich der Griff zum
Verschieben (eine „Pille“); bei einer Linie steht es neben ihr – bei einer
geraden zur Mitte des Grundstücks hin (ein Zaun an der Grenze hat es innen) –,
aber nie unter der Werkzeugleiste, den runden Knöpfen oder der Flächenbilanz:
Ist dort kein Platz, kommt es auf die andere Seite.

Bei Flächen und Bäumen steht es in der Mitte; ragte es dort über den Bildrand
(ein langer Name nah am Rand), rückt es so weit hinein, dass es ganz zu sehen
ist. Läge es zum Teil unter Leiste, runden Knöpfen oder Bilanz (etwa ein langer
Name am Südrand eines schmalen Grundstücks), rückt es waagerecht daneben –
höchstens bis an den Bildrand (am kleinsten Handy ragt ein sehr langes dann noch
mit seinem Ende unter den Knopf).

Gezogen wandert das Objekt trotzdem genau so weit wie der Finger.

### Was ein Tipp trifft

Eine Linie trifft auch ein Tipp knapp daneben (bei einer Hecke: neben ihrem
Band) – liegt dort ein Beet oder Baum, gilt dieser, außer der Tipp trifft die
Linie fast genau.

Rote Knöpfe für Abbrechen/Löschen.

## Hecken in echter Breite

Hecken in echter Breite (Rückmeldung der Nutzerin: Hecken über einen Meter dick,
„nur als ein Strich gemalt“): Eine Hecke ist auf der Karte ein Band im Maßstab –
bei jeder Zoomstufe so breit, wie sie wirklich ist, mit runden Enden und Ecken,
nie schmaler als 5 Bildpunkte. Das gilt schon beim Zeichnen, auch für Vorschläge
und für die ausgewählte Hecke: Sie scheint durch, damit man im Luftbild sieht,
ob die Breite passt, und der grüne Rand läuft um ihr Band.

Ohne gespeicherte Breite gelten 0,8 m (`HECKE_BREITE_M` in `typen.js` – ein Wert
für Editor, Planansicht und Flächenbilanz); das bloße Öffnen eines Gartens
speichert nichts.

### Der Griff für die Breite

Breite einstellen: Neben der ausgewählten Hecke steht ein runder Griff mit
Doppelpfeil. Von ihr weg gezogen wird sie breiter, zu ihr hin schmaler – nach
beiden Seiten, in Schritten von 0,1 m, von 0,3 bis 6 m (eine breiter erkannte
bleibt, wie sie ist, bis man zieht). Hineingezoomt folgt ihr Rand dem Finger;
von weitem ändert sie sich langsamer als er (höchstens 0,05 m je Bildpunkt),
damit sich jeder Schritt treffen lässt (`zieheHeckenBreite` in `formen.js`). Die
Leiste sagt, wie breit sie ist („1,2 m breit – zum Ändern am Doppelpfeil ziehen.
…“), beim Ziehen auch die Pille. Ein Zug ist ein Schritt für „Rückgängig“; die
nächste gezeichnete Hecke wird so breit wie die zuletzt eingestellte (wie bei
Bäumen).

Der Griff weicht Ecken, kleinen Punkten, Pille, Leiste, runden Knöpfen und
Flächenbilanz aus: an der Hecke entlang, auf ihre andere Seite oder, bei einer
kurzen, über ihr Ende hinaus (`breitenLage`). Noch offen: Am kleinsten Handy
quer verdecken Leiste und Flächenbilanz fast die ganze Karte – dort ist er oft
nicht zu erreichen.

### Antippen und Etikett einer Hecke

Jeder Tipp auf das Band trifft die Hecke – nur ein Baum oder Beet, das (fast)
ganz darin liegt, geht dort vor (sonst käme man nicht mehr heran): eines, das
nirgends 14 Bildpunkte weit neben das Band ragt (`kaumNebenBand`). Hineingezoomt
ragt es weiter heraus; dann trifft man es an seinem Rand, und die Mitte gehört
wieder der Hecke.

Ihr Etikett steht neben dem Band, nicht darauf, und weicht anderen Etiketten und
anderen Hecken aus (`heckenEtikettenAusrichten`).

Eine schmalere Linie liegt über einer breiteren: Ein Zaun, an dem eine Hecke
wächst, bleibt zu sehen und antippbar.

### Aus der Hecke wird ein Zaun

Wird aus der Hecke ein Zaun, zählt ihre Breite nicht mehr, auch nicht in der
Planansicht (gespeichert bleibt sie – stellt man ihn zurück, ist die Hecke
wieder so breit).

## Typ umstellen, Namen vergeben

Typ und Name: Beim Bearbeiten steht in der Leiste eine Zeile, in der sich der
Typ umstellen lässt (innerhalb derselben Art: aus der Terrasse wird ein Weg, aus
der Hecke ein Zaun, aus dem Baum ein Nachbarbaum) und das Objekt einen Namen
bekommt (höchstens 40 Zeichen, gespeichert als `name`).

Der Name steht dann auf dem Etikett, z. B. „Kräuterbeet · 12 m²“ – ein langer
gekürzt auf 20 Zeichen („…“; gezählt werden ganze Zeichen, so wie man sie sieht:
Ein Emoji ist eines, auch eine Flagge, eine Familie aus mehreren Teilen oder ein
Daumen mit Hautfarbe).

Enter speichert den Namen; am Rechner bleibt man dabei im Feld (die Rücktaste
wirkt dann weiter auf den Namen, nicht auf das Objekt), am Handy und Tablet geht
die Tastatur zu – und eine angesteckte Tastatur löscht danach mit Rücktaste oder
Entf nicht versehentlich das Objekt (erst nach dem nächsten Tipp wieder). Esc im
Namensfeld beendet die Bearbeitung wie „Fertig“. Gespeichert wird der Name auch,
wenn man das Feld gar nicht verlässt – etwa beim Anfassen eines Griffs, beim
Neuladen der Seite oder beim Wechsel in eine andere App.

## Rückgängig, Wiederholen und die Tasten

Rückgängig und Wiederholen: zwei runde Knöpfe über der Werkzeugleiste, am
Rechner auch Strg + Z und Strg + Y. Mitten im Zeichnen nimmt „Rückgängig“ den
letzten Punkt zurück.

Gleich nach dem Fertigstellen einer frei gezeichneten Fläche oder Linie öffnet
es sie wieder – mit allen Ecken, zum Weiterzeichnen (etwa, wenn ein Tipp sie zu
früh geschlossen hat; für eine Ecke nah an der ersten dann hineinzoomen).
„Abbrechen“ verwirft die wieder offene Zeichnung, „Wiederholen“ holt die fertige
Form zurück. (Hat man inzwischen „Vorschläge prüfen“ getippt, öffnet es nichts
wieder, sondern nimmt die Fläche einfach zurück – in der Prüf-Karte nimmt
„Rückgängig“ Antworten zurück.)

Jeder Stand ist der ganze Plan als Text (`src/verlauf.js`); mit jedem Öffnen des
Editors beginnt der Verlauf neu.

Weitere Tasten: Esc beendet Zeichnen oder Bearbeiten, Entf löscht das
ausgewählte Objekt – oder die angetippte Ecke (eine festgehaltene Taste nur
einmal). Die Tasten wirken auch, solange das Auswahlfeld für den Typ aktiv ist –
nur im Namensfeld gelten sie dem Text (außer Esc).

## Rest-Rasen

„Restfläche als Rasen": füllt den noch freien Teil des Grundstücks (Grundstück
minus alle anderen Flächen) mit Rasen – und dieser „Rest-Rasen“ rechnet mit:
Sobald etwas eingezeichnet, verschoben oder gelöscht wird, passt er sich von
selbst an. Je Garten gibt es höchstens einen (Kennzeichnung `rest: true`); von
Hand verformen lässt er sich nicht, löschen schon. Der Knopf steht beim
Rasen-Zeichnen nur vor der ersten Ecke da (danach verwürfe er die gesetzten
Ecken). Gärten von früher werden beim Öffnen umgestellt (Flächen-Verschneidung
via `polygon-clipping`).

## Die Karte mit der Flächenbilanz

Flächenbilanz: Oben im Editor zeigt eine kleine Karte, wie sich das Grundstück
aufteilt – Bebaut, Befestigt, Wasser, Grün, Noch offen – als schmaler Balken und
in ganzen m² und Prozent, die zusammen genau die Grundstücksfläche bzw. 100
ergeben; darunter die Zahl der Bäume – eigene und Nachbarbäume getrennt („1 Baum
· 6 beim Nachbarn“, ganz ohne eigene „6 Nachbarbäume“; wer nur eigene hat, sieht
„3 Bäume“ wie bisher) – und die Länge von Hecke und Zaun.

Eine Hecke zählt außerdem mit ihrer Fläche als Grün: mit dem Band, das der
Editor zeichnet – Länge mal Breite, mit runden Enden, ohne gespeicherte Breite
0,8 m (`heckenBand` in `bilanz.js`); zieht man sie breiter, folgt die Bilanz.
Ein Zaun hat keine Fläche.

Wo sich Flächen überlappen, zählt die obere – eine Hecke also vor Terrasse, Pool
und Beet, über einem Gebäude aber das Gebäude; was über die Grundstücksgrenze
ragt, zählt nicht (von einer Hecke auf der Grenze nur der Teil innen, von einer
beim Nachbarn nichts). Der Rest-Rasen und die Etiketten ändern sich durch eine
Hecke nicht; „noch offen“ in der Planansicht ist dieselbe Zahl wie hier.

Am Handy ist die Karte zugeklappt (ein Tipp auf den Kopf klappt sie auf); im
Querformat steht sie schmal in der linken Ecke, damit das Grundstück daneben
Platz hat.

## Das Grundstück einpassen

Wird das Handy gedreht, passt die Karte das Grundstück neu ein – außer man hat
die Karte inzwischen selbst verschoben (das gilt für Gärten aus der Liste wie
nach „Garten erfassen“).

Beim Einpassen bleibt unten so viel frei, wie die Werkzeugleiste höchstens
braucht – beim Bearbeiten (Zeile „Typ / Name“, Knopf „Ecke löschen“) wie beim
Zeichnen (Zeile „Frei zeichnen / Rechteck / Zauberstab“, „Restfläche als Rasen“,
„Fläche fertig“, beim Zauberstab „Kleiner“, „Größer“ und „Übernehmen“), jeweils
mit dem längsten Hinweis und den runden Knöpfen darüber, dazu etwas Rand
(`GRIFF_RAND_PX` in `main.js`). So liegen auch die Griffe eines Objekts am
unteren Rand des Grundstücks frei.

Die runden Knöpfe stehen nur rechts über der Leiste: Ein schmales Grundstück
(etwa ein Reihenhausgarten), das links neben ihnen bleibt, darf fast bis an die
Leiste selbst reichen und ist so größer zu sehen – fast: Unten und rechts bleibt
Platz für die Seitenlängen, die außen neben den Seiten stehen
(`ETIKETT_RAND_UNTEN_PX`, `ETIKETT_RAND_RECHTS_PX`). Von beiden Lagen (über
Leiste und Knöpfen oder links neben den Knöpfen) gilt die, in der das Grundstück
größer zu sehen ist. Freigehalten wird unten höchstens gut die Hälfte der Karte;
stößt am kleinsten Handy schon die Lage über den Knöpfen an diese Grenze, gilt
bei Gleichstand die links neben ihnen.

### Ausnahme, noch offen

Ausnahme, noch offen: Im Querformat am Handy ist die Leiste beim Bearbeiten
dafür zu hoch; sie verdeckt dann den Süden des Grundstücks – am kleinsten Handy
quer (568 × 320) auch schon in Ruhe ein Stück, und mit offenen Vorschlägen, seit
„Plan ansehen“ dort eine eigene Knopfreihe bekommt, deutlich mehr (siehe
„Grenzen“ in [planansicht.md](planansicht.md)). Das kommt mit der Überarbeitung
der Handy-Bedienung; der Test `zeichnen` vermerkt es als „HINWEIS (offen)“.

## Was übereinander liegt

Stapelfolge: Objekte liegen nach Typ übereinander, von unten nach oben: Rasen,
Beete, Beläge (Stellplatz, Terrasse, Weg), Pool, Gebäude, Nachbarbäume, eigene
Bäume, ganz oben Hecken und Zäune (`rang` in `TYPEN`). Liegen unter einem Tipp
mehrere Objekte, wird das kleinste gewählt; so bleibt ein Baum oder Beet auf dem
Rasen erreichbar.

## Maße und Etiketten

Bemaßung: je Objekt die Fläche (m², bei Bäumen der Durchmesser, bei Linien die
Länge; bei Gebäuden ohne Namen steht ihr Typ davor, wo Platz ist, „Garage · 36
m²“ – ihre Farben sind auf dem Luftbild kaum zu unterscheiden –, ebenso beim
Nachbarbaum, „Nachbarbaum · Ø 8 m“; mit Namen immer „Walnuss · Ø 6 m“); für das
ausgewählte Objekt zusätzlich die Seitenlängen bzw. die Länge jedes Abschnitts –
außen neben der Seite, damit die Griffe frei bleiben (beim Rest-Rasen, der keine
Griffe hat, auf der Seite wie beim Grundstück).

Platz ist, wenn das Etikett mit dem Typ kein Etikett mit Fläche, Durchmesser
oder Länge eines anderen Objekts überdeckt (auch nicht die Pille); die
Seitenlängen des ausgewählten Objekts und die Etiketten des Grundstücks zählen
dabei nicht. Sonst steht dort nur die Zahl – am Handy etwa bei einer Garage
dicht am Haus, bis man hineinzoomt. Nach dem Zoomen, Drehen oder Kippen der
Karte wird das neu entschieden (`typNurMitPlatz` in `editor.js`); die Pille des
ausgewählten Objekts trägt immer den vollen Text.

Gemessen wird wie beim Grundstück in UTM-Metern – so passen die Maße der Objekte
zu denen des Grundstücks und zur Flächenbilanz. Wurde eine Fläche „über Kreuz“
gezeichnet (ihre Kanten kreuzen sich), zählen alle ihre Schleifen – auf dem
Etikett, auf der Karte und in der Bilanz gleich.

## Vorlese-Programme (VoiceOver)

Den Hinweis der Leiste sagen Vorlese-Programme nicht an – er ändert sich beim
Zeichnen mit jeder Ecke. Was man hören muss, schreibt der Editor zusätzlich in
einen unsichtbaren Ansagebereich (`#ed-ansage` in `index.html`, `sageAn` in
`editor.js`): die Sätze des Zauberstabs, was die Suche tut und findet, das Ende
der Prüfung und einmalige Meldungen (warum ein Tipp nicht zählte, „Die letzte
Änderung ist zurückgenommen.“, „nicht gespeichert“) – nie die gewöhnlichen
Hinweise beim Zeichnen.

Was die Leiste nach einer Aktion meldet („Rückgängig“, „Wiederholen“, das Ende
einer Suche), ist jedes Mal zu hören, auch wenn es derselbe Satz ist. Tippt man
dagegen mehrmals so, dass der Tipp nicht zählt, ist der Grund nur beim ersten
Mal zu hören. Solange die Prüf-Karte offen ist, spricht nur ihre Statuszeile.

Welcher Typ und welche Art zu zeichnen gewählt ist, sagt `aria-pressed` – immer
zusammen mit dem Grün gesetzt (`zeigeGewaehlt`).

Eine neue einmalige Meldung geht über `einmalHinweis` (jedes Mal angesagt) oder
`zeigeMeldung` (warum ein Tipp nicht zählte), dann ist sie auch zu hören.

## Speichern

Alles farbig und lokal im Browser gespeichert (localStorage), übersteht das
Neuladen – siehe [gaerten.md](gaerten.md).
