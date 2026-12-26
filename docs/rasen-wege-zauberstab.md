# Rasen und Wege aus dem Luftbild, Zauberstab (Fahrplan-Schritt 4)

Worum es geht: Grünriss sucht im aktuellen Luftbild nach Rasen, Terrassen,
Wegen, Stellplätzen und Pools und legt sie als Vorschläge zum Prüfen vor; mit
dem Zauberstab tippt man selbst in eine Fläche, und Grünriss fährt ihren Rand
nach. Im Code heißt diese Suche „Teil B“ – „Teil A“ sind Bäume, Hecken und
Gartenhäuser ([baeume-und-hecken.md](baeume-und-hecken.md)). Das Bild holt
`src/analysebild.js`, die Flächen findet `src/flaechen.js`, den Zauberstab
rechnet `src/zauberstab.js`; alle Texte stehen in `src/flaechenvorschlaege.js`.

## Dateien im Code

- `src/analysebild.js` – Fahrplan-Schritt 4: das Luftbild zum Rechnen holen
  (Farb- und Infrarotbild, Flugdatum je Kachel), prüfen, ob beide sich decken,
  und daraus das Raster machen (Grünmaß, Helligkeit, Höhe je Bildpunkt); die
  Ablage der Sitzung (ohne Karte/Oberfläche)
- `src/flaechen.js` – Rasen, befestigte Flächen und Pools im Raster finden (nur
  das Rechnen)
- `src/umriss.js` – Umrisse aus Bildpunkten: nachfahren, vereinfachen (höchstens
  24 Ecken), teilen (nur das Rechnen)
- `src/zauberstab.js` – Der Zauberstab: den Rand einer Fläche vom Tipp aus
  nachfahren, in Stufen (nur das Rechnen)
- `src/flaechenvorschlaege.js` – Vorschläge für Rasen und Wege: ordnen, Runden,
  Antworten – und ALLE Texte von Rasen und Wegen und vom Zauberstab (dieselben
  Namen wie vorschlaege.js; ohne Karte/Oberfläche)
- `src/rasenwege.js` – Die Kette für Rasen und Wege (Raster → Flächen →
  Vorschläge) und das Rechnen hinter einem Tipp des Zauberstabs – nur Zahlen, so
  läuft sie im Web Worker
- `src/rasenwege-worker.js` – Der Web Worker dafür (rechnet neben der Seite)
- `src/hintergrund.js` – Startet den Worker für Rasen und Wege und den
  Zauberstab – startet keiner, rechnet die Seite selbst (Rasen und Wege in
  Häppchen)
- `public/luftbild-holen.html` – Vorübergehende Testseite für Fahrplan-Schritt 4
  (Rasen und Wege aus dem Luftbild): holt Luftbilder öffentlicher Orte –
  freiwillig auch den eigenen Garten (aus „Meine Gärten“ oder aus der Datei von
  „Als Datei sichern“), ohne Name und Adresse – als Datei zum Abstimmen; wird
  danach wieder entfernt

**Geprüft von:** `rasenwege` und `zauberstab-bedienung` im Browser, `umriss`,
`analysebild`, `flaechen`, `zauberstab`, `flaechenvorschlaege`, `luftbildzeile`,
`rasenwege`, `luftbild-echt` und `luftbild-nachbau` mit `npm test`. Was jeder
Test prüft: [tests.md](tests.md).

## Was gesucht wird

„Automatisch erfassen“ und „Automatisch ergänzen“ suchen jetzt auch im aktuellen
Luftbild – nach Rasen, Terrassen, Wegen, Stellplätzen und Pools („Rasen und
Wege“, im Code „Teil B“; die Bäume, Hecken und Gartenhäuser aus Fahrplan-Schritt
2 sind „Teil A“). Auch sie kommen als Vorschläge zum Prüfen und zählen erst nach
„Stimmt“. Beete und Teiche schlägt Grünriss nicht vor (zu leicht mit Rasen,
Pflaster oder Schatten zu verwechseln). Dazu der **Zauberstab**: in eine Fläche
tippen, Grünriss fährt ihren Rand nach (siehe unten).

## Woran Grünriss Rasen und Pflaster erkennt

Die Daten: das Luftbild des Landes (WMS `wms_nw_dop`, dieselbe Adresse wie für
das Flugdatum, `DOP_ANALYSE_URL` oben in `src/main.js`) – das Farbbild
(`nw_dop_rgb`) und das Infrarotbild (`nw_dop_cir`), beide als PNG mit genau
demselben Rahmen (Grundstück mit 15 m Rand, 0,15 m je Bildpunkt; Datenlizenz
Deutschland – Zero). Gefragt wird nur auf Knopfdruck (bzw. beim ersten Gebrauch
des Zauberstabs), am Handy gut 1 bis 2 MB.

Rasen ist, was im Infrarot grün und flach ist (die Grenze zwischen grün und
nicht grün sucht Grünriss je Garten im Bild selbst); befestigt, was nicht grün,
flach, kein Gebäude und nicht im Schatten ist; ein Pool hellblau und ohne
Infrarot. Dafür braucht es auch die Höhen (Bäume, Hecken, Autos, Dächer) und die
Gebäude des Katasters: Ohne Höhenmodell sucht Grünriss keinen Rasen und keine
Wege. Decken sich Farb- und Infrarotbild nicht genau (schon 0,1 m Versatz
stört), wird ohne Infrarot gerechnet – Rasen dann nur einzeln.

Für ein Grundstück über etwa 65 × 65 m (samt Rand mehr als 400.000 Bildpunkte)
sucht Grünriss keinen Rasen und keine Wege, und den Zauberstab gibt es dort
nicht.

## Jedes Bild nur einmal holen

Luftbild und Höhen holt der Editor je Sitzung nur einmal (die Ablage der
Sitzung, `neueAblage` in `src/analysebild.js`): Bäume und Hecken, Rasen und Wege
und der Zauberstab teilen sie – je eine Anfrage, auch wenn alle drei
gleichzeitig laden; ein zweites „Automatisch ergänzen“ im selben Editor holt sie
nicht noch einmal (nur das Kataster wird jedes Mal gefragt).

Gemerkt wird aber nur Vollständiges: Fehlten das Infrarotbild oder das
Flugdatum, kamen die Höhen nur grob, ohne Stand oder ohne eine einzige Höhe für
das Grundstück (auch, wenn ringsum welche da sind), gilt das für diesen Versuch,
und der nächste fragt neu – der Rat der Leiste „später „Automatisch ergänzen““
hilft also auch ohne „Schließen“. Der Zauberstab nimmt, was eine Suche so
nachgeholt hat. Das Flugdatum, das die Zeile in der Flächenbilanz schon kennt,
wird nicht noch einmal gefragt. „Schließen“ (ebenso das Öffnen eines anderen
Gartens) räumt die Ablage weg.

## Erst Bäume und Hecken, dann Rasen und Wege

Der Ablauf der Suche: Nach dem Kataster laden Höhen und Luftbild gleichzeitig.
Bäume und Hecken beginnen, sobald die Höhen da sind – sie warten nie auf das
Luftbild. Rasen und Wege werden danach gerechnet, im Hintergrund (in einem Web
Worker; startet keiner, rechnet die Seite in Häppchen): Die Seite bleibt dabei
bedienbar.

Solange sagt die Leiste „Suche Rasen und Wege im Luftbild …“ – auch, wenn Bäume
und Hecken inzwischen alle beantwortet sind („Alle Vorschläge geprüft: 6
übernommen, 0 verworfen. Suche Rasen und Wege im Luftbild …“) –, und beide
Knöpfe der Suche bleiben gesperrt und sehen auch so aus (blass). „Nichts Neues
gefunden …“ und „… nichts zu finden – jetzt selbst einzeichnen.“ stehen nie
davor: Das sagt die Leiste erst, wenn beide Teile fertig sind.

### Geprüft wird in derselben Prüf-Karte

Geprüft wird in derselben Prüf-Karte, erst Teil A, dann Teil B – auch, wenn Teil
A nichts hat; nach „Später“ beim nächsten Mal wieder A vor B. Die Statuszeile
nennt den Teil: „Rasen und Wege: 12 Vorschläge – zählen nach „Stimmt““,
„Übernommen · Rasen und Wege 3 von 12“ (am kleinsten Handy, wo sie sonst
zweizeilig würde, kurz: „Rasen und Wege: 12 Vorschläge“).

Kommt Teil B, während Teil A geprüft wird, wartet er, bis Teil A durch ist (oder
bis „Später“ oder „Schließen“) – ebenso, solange der Zauberstab gewählt ist;
erst dann wird er ein eigener Schritt für „Rückgängig“. Im gespeicherten Garten
steht er schon, während er wartet: Lädt die Seite neu (am iPhone tut Safari das
oft), sind seine Vorschläge offen statt weg. Das gilt für alles, was hinter
einer Vorschau des Zauberstabs oder hinter „Ändern“ wartet – auch für die
Gebäude und Teil A (siehe „Was von außen kommt, wartet“ in
[baeume-und-hecken.md](baeume-und-hecken.md)).

Der Editor zählt ihn erst, wenn er kommt – oder wenn gar keine Prüfung mehr
läuft: Nimmt „Rückgängig“ das Eintreffen von Teil A zurück, während Teil B
wartet, steht „Vorschläge prüfen (12)“ da (und „Wiederholen“ bringt Teil A
wieder). Bringt Teil B nichts Neues, wird dafür nichts gespeichert. „Schließen“
mit einer Vorschau des Zauberstabs auf der Karte verwirft nur die Vorschau,
nicht Teil B.

### „Rückgängig“ über beide Teile hinweg

So nimmt „Rückgängig“ der Reihe nach zurück: die Antworten auf Teil B, dann sein
Eintreffen (ein Schritt – die Leiste sagt „Die Vorschläge für Rasen und Wege
sind zurückgenommen – „Wiederholen“ bringt sie wieder.“), dann die Antworten auf
Teil A. Beantwortet man die danach neu, kommt Teil B von selbst wieder;
wiederholt man sie mit „Wiederholen“, bringt ihn das nächste „Wiederholen“ (die
Leiste sagt es). Kam er durch „Später“, bleibt er nach „Rückgängig“
zurückgenommen – auch nach „Schließen“ und Öffnen.

### Nach dem Zauberstab, beim Zählen, auf der Karte

Kommt er an, während der Zauberstab gewählt ist, beginnt seine Prüfung danach
nicht von selbst – gleich, wie man den Zauberstab beendet („Fertig“,
„Abbrechen“, Esc, auch mit einer Vorschau auf der Karte): Die Leiste sagt „Rasen
und Wege: 5 Vorschläge sind noch offen – sie zählen erst, wenn du sie
bestätigst.“, „Vorschläge prüfen (5)“ beginnt sie. Für Bäume und Hecken gilt
dasselbe.

Leiste, „Vorschläge prüfen (n)“, Flächenbilanz, „Meine Gärten“ und das Blatt
„Plan ansehen“ (mit „Prüfen“) zählen beide Teile.

Hat die Prüfung von Teil A die Karte verschoben (etwa zu einem Nachbarbaum
jenseits der Grenze), steht das Grundstück zu Beginn von Teil B wieder so da wie
nach dem Öffnen – außer man hat die Karte selbst verschoben.

## Die zwei Runden

Runden: In Runde 1 stehen nur sichere Rasenflächen – aus einem Sommerbild, mit
Infrarot, ab 4 m², mit einer Sicherheit ab 0,6 – mit „Alle n übernehmen“
(Entscheidung der Nutzerin).

Beginnt Teil B gleich nach einer Antwort auf Teil A, liegt dieser Knopf am Handy
oft dort, wo eben noch „Stimmt“ war: Ein Tipp an derselben Stelle (höchstens 12
Bildpunkte daneben) zählt dort erst 1 s nach dem letzten; Tipps an anderer
Stelle und die Tastatur zählen sofort.

Terrassen, Wege, Stellplätze und Pools kommen immer einzeln in Runde 2, nie über
„Alle übernehmen“. In Runde 2 zuerst die übrigen Rasen-Stücke, die Stücke eines
Rasens nebeneinander (der Rasen mit dem sichersten Stück zuerst), dann
Befestigtes und Pools nach Sicherheit. Höchstens 60 Vorschläge je Garten, in
Ladungen zu 10.

## Ein Rasen kommt in Stücken

Rasen in Stücken (Entscheidung der Nutzerin): Ein Objekt des Plans hat keine
Löcher. Ein Rasen um Beete, Terrasse, Weg oder Pool herum kommt darum in Stücken
– jedes ein eigener Vorschlag und ein eigenes Objekt („Teil einer größeren
Rasenfläche, …“); eine Fläche hat höchstens 24 Ecken, sonst wird sie geteilt.
Der Rasen läuft nicht unter Terrasse und Weg durch, einen Rest-Rasen schlägt
Grünriss nicht vor. „Restfläche als Rasen“ macht offene Rasen-Vorschläge
überflüssig (Befestigtes und Pools bleiben).

## Was schon eingezeichnet ist

Was schon eingezeichnet ist, wird nicht noch einmal erkannt: Die Suche nach
Rasen und Wegen kennt den Plan, wie er ist, wenn sie zu rechnen beginnt
(`bekanntAusPlan` in `src/flaechenvorschlaege.js`; beim Erfassen samt den eben
übernommenen Gebäuden). Ein Rasen endet an gezeichneten Beeten, Terrassen,
Wegen, Stellplätzen, Pools und Gebäuden; Befestigtes und Pools enden an
gezeichneten Gebäuden (unter einem gezeichneten Pool geht die Terrasse durch).
Ab wann etwas als grün gilt, ändert sich dadurch nicht.

Für Beete gibt es bei Terrasse, Weg und Stellplatz eine eigene Regel, denn kahle
Beet-Erde sieht im Winter und Frühjahr aus wie Pflaster: Ist das Luftbild nicht
aus dem Sommer (oder fehlt sein Flugdatum), entsteht in einem gezeichneten Beet
kein „Weg“, und ein Stellplatz daneben wächst nicht hinein. Genau zeichnen muss
man dafür nicht: Bis 0,6 m beidseits zieht Grünriss die Kante nach der Farbe
nach – ein Beet, das ein Stück über einen Weg gezeichnet ist, schneidet ihn
nicht ab. Liegt ein solcher Vorschlag fast ganz (über 80 %) im gezeichneten
Beet, entfällt er – auch ein offener, wenn man das Beet erst danach zeichnet. Im
Sommerbild nimmt ein Beet dem Pflaster nichts (dort kommt auch ein Weg durchs
Gemüsebeet).

Was man zeichnet, während gerechnet wird, zählt beim Eintragen der Vorschläge;
den Rand eines Rasens richtet erst das nächste „Automatisch ergänzen“ danach.

## Autos aus dem Sommerflug

Autos aus dem Sommerflug: Das Höhenmodell stammt aus einem anderen Flug als das
Luftbild. Was damals auf der Einfahrt stand – meist ein Auto –, ist darin eine
Erhebung, auch wenn das Luftbild dort nur Pflaster zeigt. Früher bekam der
Stellplatz an der Stelle ein Loch oder zerfiel in Stücke; jetzt gilt eine
Erhebung, die nach Höhe und Größe ein Auto sein kann und auf Pflaster steht, als
Pflaster, und die Einfahrt kommt als eine Fläche.

Auf Pflaster steht sie nur, wenn auch ein Stück weiter weg (0,6 bis 1,2 m um sie
herum) genug befestigt ist: mindestens ein Fünftel – und 35 %, wenn das, was
dort steht, im Luftbild selbst aussieht wie Pflaster (der Lack mancher Autos,
ein Anhänger, das Dach eines Spiel- oder Gartenhauses). So macht die Regel
daraus keine Terrasse, weder mitten auf dem Rasen noch an einem Gartenweg oder
einer Terrassenkante; im Zweifel bleibt lieber ein Loch. Ein dunkles Auto auf
einem Stellplatz, kaum größer als es selbst, erkennt sie am Rand: Ist er direkt
um das Auto fast ganz befestigt (80 %) und die Erhebung mindestens 3,2 m lang,
genügt das.

Hecken (so breit, wie sie sind), Zäune und Bäume aus dem Plan sind nie ein Auto
(`gehoelzFuerAutos` in `src/flaechenvorschlaege.js`). Was die Suche gerade erst
im Höhenmodell gefunden hat, zählt dafür auch, das hilft aber selten: bei Hecken
nur, wenn sie etwa 5,5 bis 7 m lang sind (kürzere sehen dort aus wie ein Auto an
der Grenze, längere hält die Regel ohnehin für keines).

Grüne Büsche und Hecken und dunkle, kahle Beet-Erde bleiben auch sonst, was sie
sind (Grenzen siehe unten), und in einem gezeichneten Beet ändert die Regel
nichts (Abschnitt 5b in `src/flaechen.js`, `STANDARD.auto`).

## Ehrliche Begründungen, Antworten, Herkunft

Die Begründungen sagen ehrlich, was es auch sein könnte: „Nicht grün und flach,
am Haus. Auch Kies, kahle Erde oder Schatten möglich.“, „Hellblau und ohne
Infrarot – vermutlich Wasser. Auch eine blaue Plane möglich.“, ein Weg mit Länge
und Breite („Weg, rund 17 m lang“ · „Rund 1 m breit, …“).

Was schon im Plan liegt, kommt nicht (auch nicht, was man während der Suche
einzeichnet); was beantwortet ist, kommt nicht wieder – außer das Land hat neu
geflogen. Was man selbst einzeichnet – auch mit dem Zauberstab –, macht einen
offenen Vorschlag an derselben Stelle überflüssig. „Automatisch ergänzen“
ersetzt die offenen Vorschläge von Teil B, die Antworten bleiben.

Übernommenes trägt seine Herkunft
(`herkunft: { quelle: "luftbild", stand: Flugdatum }` – nie das Datum der
Höhen), der Steckbrief auf dem Blatt „Plan ansehen“ sagt „aus dem Luftbild
(Stand 05.03.2026)“.

## Geprüft wird auf dem aktuellen Luftbild

Das aktuelle Luftbild (Entscheidung der Nutzerin): Rasen und Wege werden auf dem
aktuellen Luftbild geprüft, nicht auf dem Sommerbild – nur so passen die Ränder.
Beim Übergang zu Teil B geht ein Sommerbild weg (das von Teil A und auch eines,
das man selbst eingeschaltet hat), während Teil B kommt es nicht von selbst
(auch nicht, wenn das Flugdatum spät kommt), danach bleibt es aus – der Knopf
„Sommerbild“ bringt es wieder. Für Bäume und Hecken (Teil A) gilt weiter das
Sommerbild wie in Fahrplan-Schritt 2.

## Bilder ohne Laub

Winter- und Frühjahrsbild: Das Land fliegt meist ohne Laub (Februar bis April).
Ist das Luftbild nicht aus dem Sommer (Mai bis September) oder fehlt sein
Flugdatum, kommen Rasen nur einzeln, nicht in Runde 1 – im April mit „Nicht aus
dem Sommer – unter Bäumen kann Rasen fehlen, Rand und Fläche bitte prüfen.“, im
Oktober „Nicht aus dem Sommer – schwächer grün, …“, von November bis März „Im
Winterbild schwächer grün – Rand und Fläche bitte prüfen.“.

Ist kaum Grün zu sehen, schlägt Grünriss keine Wege und Plätze vor (ohne Grün im
Bild ist nicht zu unterscheiden, was Pflaster und was brauner Rasen ist), Rasen
nur, wo er in der Sonne grün ist; kommt gar kein Vorschlag, sagt die Leiste „Im
Winterbild ist kaum Grün zu sehen – Rasen und Wege bitte mit dem Zauberstab oder
selbst einzeichnen.“.

## Was die Leiste meldet

Meldungen: „Das Luftbild ist gerade nicht abrufbar – Rasen und Wege später über
„Automatisch ergänzen“.“ (Teil A läuft normal), „Für so ein großes Grundstück
sucht Grünriss keinen Rasen und keine Wege (bis etwa 65 × 65 m).“, „Das
Infrarotbild ist gerade nicht abrufbar – darum kommen Rasenflächen nur einzeln.“
(bzw. „Das Infrarotbild passt nicht genau zum Farbbild – …“); nichts Neues:
„Rasen und Wege: nichts Neues im Luftbild gefunden.“ (sagen beide Teile, dass
nichts Neues kam, steht nur „Nichts Neues gefunden – alles ist schon im Plan
oder geprüft.“ da).

Der Satz zu Bäumen und Hecken steht nur dann davor, wenn beide zusammen nicht
länger sind als der längste einzelne Satz von Teil A (`hinweiseZusammen` in
`editor.js`) – sonst steht nur der zu Rasen und Wegen da: Das Einpassen hält für
jeden möglichen Hinweis Platz frei, und mit den doppelten Sätzen wurde das
Grundstück am Handy kleiner.

Alle Texte von Teil B und vom Zauberstab stehen in `src/flaechenvorschlaege.js`
(KNOEPFE, LEISTE, status, titel, begruendung, zauberstabHinweis, tippText,
LAENGSTE_TEXTE).

## Der Zauberstab

Der **Zauberstab**: Bei einer Fläche (etwa „Terrasse“) hat die Zeile jetzt drei
Teile, „Frei zeichnen | Rechteck | Zauberstab“. Mit dem Zauberstab in die Fläche
tippen: Gleich steht ein kleiner drehender Ring an der Stelle, dann zeigt die
Karte die umfahrene Fläche gestrichelt in den Farben des Typs, und die Leiste
sagt EINEN Satz dazu („Terrasse, rund 18 m² – „Größer“ oder „Übernehmen“.“).

„Kleiner“ und „Größer“ (dicht nebeneinander) zeigen die nächste Stufe,
„Übernehmen“ legt die Fläche in den Plan – in Stücken bis 24 Ecken, alle
zusammen ein Schritt für „Rückgängig“, mit der Herkunft aus dem Luftbild; sie
zählt wie selbst gezeichnet. Danach sagt die Leiste „Übernommen. Tippe in die
nächste Fläche – oder „Fertig“.“.

Was schon eingezeichnet ist (zu mehr als 90 % unter Flächen desselben Typs, je
Stück geprüft; der Rest-Rasen zählt nicht mit), wird nicht noch einmal angelegt
– bleibt nichts übrig: „Diese Fläche ist schon eingezeichnet.“

Das Werkzeug bleibt gewählt wie beim Setzen von Bäumen: Ein neuer Tipp setzt neu
an, „Fertig“ (vorher das rote „Abbrechen“) oder Esc beenden es; „Rückgängig“
nimmt zuerst eine Vorschau zurück. Die Tasten + und − zoomen weiter die Karte,
ein Doppeltipp zoomt nicht und setzt nicht zweimal an, ein Doppelklick auf
„Übernehmen“ übernimmt einmal.

### Laden, rechnen, was gesperrt ist

Der Zauberstab im Einzelnen: Beim ersten Gebrauch lädt er Luftbild und Höhen
(„Luftbild für den Zauberstab wird geladen …“ – aus der Ablage, dieselben wie
die Suche); ohne Höhenmodell geht er auch, dann ohne Höhenkante. Er rechnet in
einem Fenster von 60 × 60 m um den Tipp, im Hintergrund (derselbe Web Worker wie
Rasen und Wege; gemessen mit 4-fach gedrosseltem Prozessor hing die Seite je
Tipp sonst bis 0,4 s).

Gesperrt sind Gebäude – die des Katasters (auch die der Nachbarn) und die des
Plans, auch ein eben von Hand gezeichnetes Gartenhaus („Hier steht ein Gebäude –
für Gebäude einen Gebäude-Typ wählen.“) – und alles außerhalb des Grundstücks
(„Tippe in dein Grundstück.“). Was am Tipp hoch steht (ein Auto, ein Zelt im
Höhenmodell), sperrt nie; bei Rasen und Beet sagt die Leiste dann „… – hier
steht etwas über 0,5 m hoch: Form bitte prüfen.“. Was im Plan über dem Typ liegt
(ein Beet im Rasen, ein Pool in der Terrasse), wird nicht ausgespart.

Die Karte zeigt dabei das aktuelle Luftbild (wie bei Rasen und Wegen). Für ein
zu großes Grundstück ist „Zauberstab“ ausgegraut, ein Tipp darauf sagt warum.
Solange er gewählt ist, stehen „Restfläche als Rasen“ und „Plan ansehen“ nicht
da; in der Prüf-Karte (auch bei „Ändern“) ist er nicht wählbar.

Was von außen kommt, wartet, solange eine Vorschau zu sehen ist (Rasen und Wege
sogar, solange er gewählt ist – siehe oben).

Jeder seiner Sätze passt auch am kleinsten Handy (320 Bildpunkte breit) in zwei
Zeilen; mit dem längsten ragen die runden Knöpfe dort noch 4 Bildpunkte in die
Südost-Ecke des Grundstücks – beim Bearbeiten ist es dort schon genauso (kommt
mit der Überarbeitung der Handy-Bedienung; der Test `zauberstab-bedienung`
vermerkt es als „HINWEIS (offen)“).

## Grenzen

Ehrliche Grenzen (abgestimmt an echten Luftbildern zweier öffentlicher Orte –
Coesfeld im April, Münster-Roxel im Februar –, ein Sommerbild war nicht dabei):
Im Frühjahrsbild fehlt Rasen unter kahlen Bäumen teils – das Höhenmodell ist vom
Sommer und zeigt dort noch die Kronen (in einem Coesfelder Garten fehlten 18 von
43 Rasen-Punkten in der Sonne).

Der Zauberstab läuft an manchen Wegen und schmalen Rasenstreifen über (dann
„Kleiner“ oder selbst zeichnen).

Ein abgedeckter Pool – oder einer, dessen Wasser im Infrarot nicht dunkel genug
ist – wird nicht gefunden; der Zauberstab umfährt ihn. Ein dunkler Teich kann
als Pflaster erscheinen; ein Dach, das weder im Kataster noch im Höhenmodell
steht (Gewächshaus, Vordach), oder ein Auto kann als Terrasse oder Stellplatz
vorgeschlagen werden – darum ist Befestigtes immer einzeln zu prüfen.

Im Winterbild bleiben Wege und Plätze ohne Vorschlag, wenn kaum Grün zu sehen
ist. Ein kahles Beet, das nicht eingezeichnet ist, kann im Winter- und
Frühjahrsbild als Weg oder Terrasse vorgeschlagen werden, und ein Rasen kann
hineinreichen. Sehen Erde und Belag gleich aus (ein Holzsteg an brauner Erde),
gilt die gezeichnete Kante; ein deutlich zu schmal gezeichnetes Beet kann am
Rasen einen schmalen „Weg“ übrig lassen; ein Weg mitten durch ein Beet, das als
eine Fläche gezeichnet ist, kommt im Winterbild nicht.

### Autos, Anhänger, Sträucher

Autos aus dem Sommerflug: Ob dort ein Auto stand, sieht Grünriss nicht – es
urteilt nach Höhe, Größe und dem Boden ringsum. Anderes in dieser Größe kann
darum auch als Pflaster gelten (ein Trampolin am Rand des Hofs, ein Holzstapel
oder eine Mauer schräg an der Pflasterkante, ein Auto auf dem Rasen – vor allem
ein dunkelblaues oder rotes –, das mit der langen Seite dicht neben einem Weg
steht, im Winterbild manchmal auch ein Spielhaus oder Anhänger direkt am Weg).

Ein kahler Strauch oder eine kahle Hecke bis etwa 6 m Länge direkt neben
Pflaster kann im Winterbild auf heller Erde oder grauem Mulch samt dem Beet als
Pflaster gelten, solange sie nicht eingezeichnet ist – wer Hecken und Beete
vorher einzeichnet, bekommt bessere Vorschläge.

Steht ein Auto genau in Nord-Süd- oder Ost-West-Richtung, bleibt je nach seiner
Lage im Raster der Höhen weiter ein Loch. Und ein Auto oder Anhänger, der im
Luftbild selbst zu sehen ist und frei auf dem Rasen steht, kann – auch ohne
diese Regel – als kleine Terrasse kommen: Sein Lack sieht aus wie Pflaster.

Wie bisher überdeckt eine Pflasterfläche auch, was ganz von ihr umgeben ist und
nicht im Kataster steht (ein kleiner Schuppen, ein Container), und ein kahler
Strauch über Kies sieht im Winterbild aus wie Kies.

Umgekehrt bleibt das Loch, wo ein Auto dicht an etwas Höherem stand, das nicht
im Kataster steht (Carport, Baumkrone, Hecke), oder mehr als zwei Autos dicht
nebeneinander – und manchmal bei einem schwarzen Auto auf einem Stellplatz, der
kaum größer ist als es selbst; mit dem Standardbild der Höhen (grobe Klassen)
findet die Regel weniger Autos, und ist kaum Grün zu sehen, ändert sie nichts.

### Ein verworfener Rasen kann wiederkommen

Und von einem Rasen, den man mit „Gibt es nicht“ verworfen hat, kann im
Winterbild ein Teil noch einmal kommen: Grünriss merkt sich nur einen Punkt je
Antwort, und die nächste Suche teilt den Rasen dort manchmal anders auf (noch
einmal „Gibt es nicht“, dann ist Ruhe).

## Bausteine

Bausteine (nur das Rechnen, ohne Karte und Oberfläche). Die Schwellen stehen in
`flaechen.js`, `umriss.js`, `zauberstab.js` und `flaechenvorschlaege.js` oben in
`STANDARD`, in `analysebild.js` (Bildpunkt, Rand, Grenze für große Grundstücke)
und `hintergrund.js` (Wartezeiten) als einzelne Werte. Der Grund jeder Änderung
aus der Abstimmung steht daneben im Kommentar „C11“:

- `src/analysebild.js` (Bilder holen und prüfen, ob sie sich decken; das Raster
  mit Grünmaß und Höhe je Bildpunkt; die Ablage der Sitzung),
- `src/flaechen.js` (Rasen, Befestigtes, Pools),
- `src/umriss.js` (Umrisse: nachfahren, vereinfachen, teilen),
- `src/zauberstab.js`,
- `src/flaechenvorschlaege.js` (Vorschläge, Runden, Antworten, was schon
  eingezeichnet ist – `bekanntAusPlan` –, welche Hecken und Bäume keine Autos
  sind – `gehoelzFuerAutos` – und alle Texte; dieselben Namen wie
  `vorschlaege.js`, so zeigt die Prüf-Karte beide Teile),
- `src/rasenwege.js` (die Kette für Rasen und Wege und das Rechnen hinter einem
  Tipp des Zauberstabs),
- `src/rasenwege-worker.js` (der Web Worker) und
- `src/hintergrund.js` (startet ihn – und rechnet auf der Seite, wenn keiner
  startet).

Den Ablauf der Prüfung rechnet `src/pruefung.js` jetzt je Teil mit dessen
Baustein (`pruefungMit`).

### Das Luftbild zum Rechnen und der Web Worker

- **Luftbild zum Rechnen:** WMS `wms_nw_dop` (Geobasis NRW, Datenlizenz
  Deutschland – Zero), Farbbild `nw_dop_rgb` und Infrarotbild `nw_dop_cir` als
  PNG mit 0,15 m je Bildpunkt – für Rasen und Wege und den Zauberstab, nur auf
  Knopfdruck. Gelesen mit dem eigenen PNG-Leser aus `hoehen.js` (in Node und im
  Browser gleich).
- **Rechnen im Hintergrund:** ein Web Worker (`src/rasenwege-worker.js`, von
  Vite als eigene Datei ausgeliefert) für Rasen und Wege und den Zauberstab –
  startet keiner, rechnet die Seite selbst (in Häppchen).
