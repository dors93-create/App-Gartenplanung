# Bäume, Hecken und Gartenhäuser aus dem Höhenmodell (Fahrplan-Schritt 2)

Worum es geht: „Automatisch erfassen“ und „Automatisch ergänzen“ finden im
Höhenmodell des Landes, was im Garten hoch steht, und legen es als Vorschläge
zum Prüfen vor. Die Kette im Code: `src/hoehen.js` holt die Höhen,
`src/erkennung.js` findet darin Bäume, Hecken und Gartenhäuser,
`src/vorschlaege.js` macht Vorschläge daraus, und `src/pruefung.js` mit
`src/vorschlagkarte.js` führt durch die Prüfung.

Im Code heißt diese Suche auch „Teil A“ – „Teil B“ sind Rasen und Wege
([rasen-wege-zauberstab.md](rasen-wege-zauberstab.md)). Wie ein Garten seine
Vorschläge speichert, steht unter „Speicherformat 5“ in
[gaerten.md](gaerten.md).

## Dateien im Code

- `src/hoehen.js` – Das Höhenmodell (nDOM) des Landes lesen – Farbstil, Anfrage,
  Bild in Höhen umrechnen, Stand der Daten (ohne Karte/Oberfläche)
- `src/erkennung.js` – Bäume, Hecken und Gartenhäuser im Höhenmodell erkennen
  (nur das Rechnen)
- `src/vorschlaege.js` – Vorschläge: ordnen, Runden und Ladungen, Antworten –
  und ALLE Texte der Prüfung (ohne Karte/Oberfläche)
- `src/pruefung.js` – Der Ablauf der Prüfung: was eine Antwort mit Plan und
  Vorschlägen macht, welcher Vorschlag als nächster kommt – je Teil mit seinem
  Baustein (pruefungMit; ohne Karte/Oberfläche)
- `src/vorschlagkarte.js` – Die Prüf-Karte (steht während der Prüfung an Stelle
  der Leiste) – für Bäume und Hecken wie für Rasen und Wege

**Geprüft von:** `vorschlaege` im Browser, `hoehen`, `erkennung`, `vorschlaege`,
`pruefung` und `hoehen-nachbau` mit `npm test`. Was jeder Test prüft:
[tests.md](tests.md).

## Worum es bei den Vorschlägen geht

(Fahrplan-Schritt 1 – die Gebäude mit ihrer Art, das Flugdatum und das
Sommerbild – steht in [gebaeude-und-luftbild.md](gebaeude-und-luftbild.md).)

„Automatisch erfassen“ holt nach den Gebäuden des Katasters auch Bäume, Hecken
und Gartenhäuser – aus dem Höhenmodell des Landes. Was es dort findet, kommt
nicht gleich in den Plan: Es wartet als Vorschlag, bis man es geprüft hat
(„Stimmt“, „Ändern“, „Gibt es nicht“), und zählt erst danach – in der
Flächenbilanz, beim Rest-Rasen und überall sonst. Ist schon etwas eingezeichnet,
steht an derselben Stelle „Automatisch ergänzen“: Es schlägt nur vor, was im
Plan noch fehlt – auch Gebäude des Katasters.

## Die Höhen holen und lesen

Das Höhenmodell: das nDOM von Geobasis NRW (WMS `wms_nw_ndom`, Ebene `nw_ndom`,
Datenlizenz Deutschland – Zero) – die Höhe über dem Gelände je halben Meter, aus
einem Sommerflug, die Bäume also mit Laub. Gefragt wird es nur auf Knopfdruck,
für das Grundstück mit 15 m Rand (so kommen auch Kronen herein, die vom Nachbarn
herüberragen).

Der Dienst liefert Bilder, keine Zahlen: Die App schickt einen eigenen Farbstil
mit (SLD), der jeder Höhenstufe eine Farbe gibt – bis 3 m Höhe in Stufen von 0,1
m, darüber gröber –, und liest die Stufe aus der Farbe zurück. Nimmt der Dienst
den Farbstil nicht an, nimmt sie sein Standardbild mit 10 groben Klassen; die
Höhen sind dann Spannen („Baum, 5 bis 10 m hoch“). Den Stand der Daten (Ebene
`nw_ndom_info`) trägt jeder Vorschlag („Stand Juni 2024“).

Gewartet wird je Bild höchstens 20 Sekunden – kommt das feine Bild nicht,
versucht Grünriss noch das Standardbild, zusammen also bis 40 Sekunden – und 5
auf den Stand (davor kann schon das Kataster bis 20 Sekunden brauchen;
„Schließen“ bricht jederzeit ab).

Für ein Grundstück über 469 m je Seite sucht Grünriss keine Bäume und Hecken
(das Bild fasst 500 m samt Rand). Rechnen in `src/hoehen.js`; die Adresse des
Dienstes steht oben in `src/main.js` (`NDOM_WMS_URL`).

## Was die Erkennung findet – und was nicht

Die Erkennung (`src/erkennung.js`, nur Rechnen) findet darin Bäume ab 3 m Höhe
(Mitte, Krone, Höhe – zwei verwachsene Kronen mit einer deutlichen Senke
dazwischen werden zwei Bäume), Hecken an der Grundstücksgrenze (1 bis 6,5 m
hoch, höchstens 3,5 m breit, innen, auf der Grenze oder beim Nachbarn – auch
über den Fuß eines Baums in ihrer Flucht hinweg) und Gartenhäuser, die nicht im
Kataster stehen (ein Rechteck bis 40 m², 1,8 bis 5 m hoch; an ein Gebäude
angebaut: „Anbau oder Überdachung?“). Die Gebäude des Katasters – auch die der
Nachbarn – braucht sie dafür: Ein Dach sähe sonst aus wie eine Krone.

Jeder Fund trägt eine Sicherheit (0 bis 1, zum Ordnen – keine gemessene
Trefferquote) und Merkmale (feste Kennwörter wie „an-grenze“ oder „flach“);
Worte für die Nutzerin macht erst `src/vorschlaege.js`. Die Schwellen sind per
Sichtprüfung an zwei Wohnblöcken eingestellt (Coesfeld, Münster-Roxel) und an
einem Probegarten mit bekanntem Bestand nachgeschärft.

Bekannte Grenzen (im Kopf von `erkennung.js` beschrieben, manche vermerkt
`npm test` als „HINWEIS (offen)“): Eine Hecke direkt an einer Hauswand findet
sie erst ab der Hausecke, einen kleinen Baum dicht an einer großen Krone und
Bäume unter 3 m gar nicht; ein Haus, das im Kataster fehlt, kann als Baum
vorgeschlagen werden – mit flacherem Dach auch in Runde 1. Solches zeichnet man
selbst ein oder stellt es mit „Ändern“ um.

## Aus Funden werden Vorschläge

Die Vorschläge (`src/vorschlaege.js`): Aus den Funden – beim Ergänzen auch aus
den Gebäuden des Katasters, die im Plan fehlen („Garage laut Kataster“ · „Steht
so im Kataster, fehlt aber noch im Plan.“) – werden Vorschläge, nummeriert vom
sichersten an.

Was schon im Plan steckt, fällt weg:

- ein Baum, dessen Mitte in einem eingezeichneten Baum liegt (oder umgekehrt –
  beim Nachbarbaum nur beim Suchen, siehe „Prüfen“) oder dessen höchste Stelle
  in einem Gebäude oder Pool;
- eine Hecke, neben der auf ganzer Länge schon Zaun oder Hecke läuft (höchstens
  1,5 m daneben);
- ein Gartenhaus oder Gebäude, das zu mehr als einem Viertel auf eingezeichneten
  Flächen liegt (Rasen zählt dabei nicht).

Ebenso, was schon beantwortet ist (gleicher Typ, höchstens 1,5 m daneben; Baum
und Nachbarbaum gelten dabei als derselbe Typ): Es kommt bei keiner Suche wieder
– außer das Land hat neu gemessen.

Geprüft wird in zwei Runden, je in Ladungen zu höchstens 10:

- Runde 1 – die sicheren (höchstens 10), mit „Alle n übernehmen“: die Gebäude
  aus dem Kataster (auch ein Gartenhaus) und, was das Höhenmodell mit einer
  Sicherheit ab 0,6 findet (`SICHER_AB`).
- Runde 2 („Weitere, etwas unsicherer“): der Rest – und immer Gartenhäuser aus
  dem Höhenmodell, Nachbarbäume, Bäume auf der Grenze und Hecken beim Nachbarn.
  Sie kommen nie über „Alle übernehmen“ in den Plan.

## Eigener Baum oder Nachbarbaum?

Nachbarbäume: Ragt die Krone eines Baums beim Nachbarn herein (mindestens 1 m²),
wird auch er vorgeschlagen. Liegt die höchste Stelle seiner Krone – dort steht
meist der Stamm – mehr als 1 m jenseits der Grenze, wird er ein Nachbarbaum (Typ
`nachbarbaum`: „Nachbarbaum, etwa 9 m hoch“ · „Krone rund 9,5 m breit, ragt vom
Nachbarn herein.“). Liegt sie höchstens 1 m jenseits, kann es auch ein eigener
Baum sein: Dann bleibt es ein Baum („… steht auf der Grenze – vielleicht ein
Nachbarbaum.“). Sieht ein Nachbarbaum eher aus wie ein Stück des Nachbarhauses
(dicht am Haus, eckig oder oben flach), wird er nicht vorgeschlagen.

Auf der Karte ist ein Nachbarbaum ein Kreis wie der Baum, aber heller gefüllt
und mit gestricheltem Rand. Seine Füllung liegt über den Gebäuden und unter den
eigenen Bäumen (`rang` 4.5 in `TYPEN`); der gestrichelte Rand ist eine eigene
Ebene der Karte und liegt obenauf – so sieht man auch, wo seine Krone über einen
eigenen Baum reicht. Sein Etikett nennt den Typ, wo Platz ist („Nachbarbaum · Ø
8 m“, sonst nur „Ø 8 m“ – wie bei Gebäuden, `typNurMitPlatz`); mit Namen steht
immer „Walnuss · Ø 6 m“ da, und die Pille trägt immer den vollen Text.

Die Flächenbilanz zählt Nachbarbäume für sich („1 Baum · 6 beim Nachbarn“, ganz
ohne eigene „6 Nachbarbäume“; wer nur eigene Bäume hat, sieht „3 Bäume“ wie
bisher). In der Reihe der Typen zum Zeichnen steht er nicht (er kommt meist als
Vorschlag); beim Bearbeiten wird in der Zeile „Typ“ aus einem Baum ein
Nachbarbaum und umgekehrt.

## Prüfen: die Prüf-Karte

Prüfen: Offene Vorschläge zählen nirgends mit. Die Flächenbilanz sagt „Nicht
mitgezählt: 9 offene Vorschläge“, die Leiste „9 Vorschläge sind noch offen – sie
zählen erst, wenn du sie bestätigst.“ (auch nach „Später“ und nach dem
Neuladen), daneben steht „Vorschläge prüfen (9)“.

Dieser Knopf öffnet an Stelle der Leiste die Prüf-Karte: die Nummer („Vorschlag
3“), Titel und Stand der Daten („Baum, etwa 8 m hoch“ · „Stand Juni 2024“), die
Begründung („Krone rund 6,5 m breit. Inzwischen gefällt? Dann „Gibt es nicht“.“
– höchstens zwei Zeilen; am kleinsten Handy hochkant, bis 374 Bildpunkte breit,
drei, weil zwei dort für keine Hecke reichen), die Knöpfe „Stimmt“, „Ändern“,
„Gibt es nicht“, in Runde 1 „Alle n übernehmen“ (ab zwei offenen),
„Überspringen“ (wenn in der Ladung noch ein anderer offen ist) und „Später“
(klein, aber am Handy trifft ihn auch ein Tipp knapp darüber oder darunter),
darunter eine Statuszeile („Übernommen · Vorschlag 2 von 9“ – „von 9“ bleibt,
auch wenn der Vorschlag mit der höchsten Nummer schon beantwortet ist).

### Die Vorschläge auf der Karte

Während der Prüfung stehen auf der Karte die Vorschläge der Ladung gestrichelt
und nummeriert (ein Nachbarbaum in seinen Farben, eine Hecke so breit, wie sie
erkannt wurde; nach „Später“ sind sie dort nicht mehr zu sehen), der gezeigte
kräftiger und mit „Vorschlag 3“ darüber – darunter, wenn oben kein Platz ist;
ragte das Schild seitlich aus dem Bild (eine Hecke an der Ostgrenze), rückt es
herein. Ein Tipp auf einen von ihnen (Schild, Fläche, Krone, eine Hecke auch
knapp daneben) zeigt ihn in der Prüf-Karte; ein Doppeltipp darauf zoomt die
Karte nicht.

Ragt der gezeigte samt seinem Schild aus dem Bild oder liegt er unter Leiste,
Knöpfen oder Flächenbilanz (etwa ein Nachbarbaum jenseits der Grenze), rückt die
Karte ihn herein – nur so weit wie nötig, damit die übrigen Schilder antippbar
bleiben; passt er gar nicht ins freie Bild, zoomt sie hinaus. Wird das Handy
gedreht, passt die Karte das Grundstück neu ein und rückt den gezeigten
Vorschlag danach wieder herein.

Mit der Tastatur (und für Vorlese-Programme) liegt der Fokus beim Öffnen in der
Prüf-Karte (auf „Vorschlag 3“), bei „Ändern“ auf „Fertig“ und nach „Später“ auf
„Vorschläge prüfen“.

### Maße in der Begründung

Die Maße in der Begründung sind auf 0,5 m gerundet; nur die Breite einer Hecke
steht auf Zehntel da („Rund 17,5 m lang und 1,3 m breit, …“) – dieselbe Zahl,
die nach „Ändern“ in der Leiste steht.

### Die Antworten: „Stimmt“, „Ändern“, „Gibt es nicht“

„Stimmt“ legt das Objekt mit seiner Herkunft in den Plan. „Ändern“ legt es
hinein und wählt es mit seinen Griffen aus (Typ und Name lassen sich umstellen):
„Fertig“, Esc oder ein Tipp daneben übernimmt es („Geändert übernommen“ – ohne
Änderung zählt es wie „Stimmt“), „Löschen“ zählt als „Gibt es nicht“.
Gespeichert wird dabei schon so, wie „Fertig“ es hinterließe – lädt die Seite
zwischendurch neu (am iPhone lädt Safari Seiten im Hintergrund oft neu), ist
auch ein Vorschlag, auf den man das Objekt gezogen hat, nicht mehr offen.

„Gibt es nicht“ merkt sich die Antwort (siehe oben: der Vorschlag kommt nicht
wieder). Jede Antwort ist ein Schritt für „Rückgängig“ – auch „Ändern“ mit allem
Ziehen dabei und „Alle n übernehmen“; nimmt „Rückgängig“ eine Antwort zurück,
zeigt die Prüf-Karte den Vorschlag wieder („Zurückgenommen · …“). Ein
Doppelklick auf eine Antwort zählt nur einmal.

Am Ende sagt die Leiste „Alle Vorschläge geprüft: 3 übernommen, 2 verworfen.“
(nach „Alle n übernehmen“: „n Vorschläge übernommen – „Rückgängig“ nimmt sie
zurück.“).

### Selbst Eingezeichnetes macht Vorschläge überflüssig

Was man selbst einzeichnet oder verschiebt, macht einen Vorschlag an derselben
Stelle überflüssig (er entfällt ohne Antwort; „Rückgängig“ bringt ihn wieder).
Was aus einem Vorschlag übernommen wurde, nicht – und eine kleine Korrektur mit
„Ändern“ lässt einen Nachbarbaum, dessen Krone sich schon vorher mit ihm
überlappte, offen. Einen Nachbarbaum macht nur ein Baum über seinem Stamm (der
Mitte seiner Krone) überflüssig – nicht ein kleiner eigener Baum, den man unter
seine hereinragende Krone zeichnet.

### Was von außen kommt, wartet

Was von außen kommt (die Antwort des Katasters, die Ergebnisse einer Suche),
wartet, solange ein Griff gezogen wird, „Ändern“ läuft oder der Zauberstab eine
Vorschau zeigt (Fahrplan-Schritt 4): So setzt „Rückgängig“ nichts auf eine
Zwischenlage, und das Gekommene bleibt ein eigener Schritt.

Im gespeicherten Garten steht es derweil schon – die Gebäude, Bäume und Hecken,
Rasen und Wege –, genau so, wie es danach in den Plan kommt: Lädt die Seite neu
(am iPhone tut Safari das oft), ist nichts davon verloren (`sichereWartendes` in
`src/editor.js`). Im Editor ändert das nichts, und die Vorschau des Zauberstabs
selbst wird nicht gespeichert. Hat die Suche nichts Neues gefunden, wird auch
nichts gespeichert.

## Das Sommerbild während der Prüfung

Das Sommerbild während der Prüfung: Bäume und Hecken erkennt man auf einem
Luftbild ohne Laub schlecht. Ist das aktuelle Luftbild ohne Laub, schaltet die
Prüfung darum von selbst auf das Sommerbild (siehe „Flugdatum des Luftbilds“ in
[gebaeude-und-luftbild.md](gebaeude-und-luftbild.md)) und danach wieder zurück.
Hat man es selbst eingeschaltet, bleibt es an; schaltet man es während der
Prüfung aus, bleibt es aus. Kommt das Flugdatum erst während der Prüfung, kommt
das Sommerbild dann; endet die Prüfung, während das Archiv noch sucht, kommt es
nicht mehr (`src/luftbildzeile.js`).

## Die Suche, Schritt für Schritt

Die Suche im Einzelnen: Beide Knöpfe fragen erst das Kataster nach allen
Gebäuden im Rahmen um das Grundstück (15 m Rand, eine Anfrage), dann das
Höhenmodell mit demselben Rand (und zugleich das Luftbild für Rasen und Wege –
siehe [rasen-wege-zauberstab.md](rasen-wege-zauberstab.md)). Beim Erfassen
kommen die eigenen Gebäude gleich in den Plan (wie in Fahrplan-Schritt 1); die
Leiste sagt nacheinander „Erfasse amtliche Gebäude …“ und „3 Gebäude aus dem
Kataster übernommen. Suche jetzt Bäume, Hecken und Gartenhäuser …“.

„Automatisch ergänzen“ – ein ruhiger grauer Knopf; am Rechner sagt ein Hinweis
unter der Maus, was er tut – legt nichts gleich in den Plan: „Suche Bäume,
Hecken und Gartenhäuser – und Gebäude im Kataster …“.

Solange die Suche läuft, sind beide Knöpfe gesperrt; ein Doppelklick auf
„Automatisch erfassen“ sucht nur einmal. Danach beginnt die Prüfung von selbst
(„6 Vorschläge – zählen erst nach „Stimmt““).

### Geordnet wird erst am Ende

Geordnet wird erst, wenn die Antworten da sind – mit dem Plan, wie er dann ist:
Was man während der Suche selbst eingezeichnet hat, kommt nicht noch einmal als
Vorschlag. Neue Vorschläge ersetzen die offenen von früher (was davon noch da
ist, findet die Suche wieder – und hält es nicht für „schon im Plan“, nur weil
inzwischen ein anderer Vorschlag übernommen wurde, etwa ein eigener Baum, dessen
Krone sich mit der eines offenen Nachbarbaums überlappt); die Antworten bleiben.
Gebäude und Vorschläge sind je ein Schritt für „Rückgängig“.

### Nichts gefunden

Findet die Suche nichts, sagt die Leiste „3 Gebäude aus dem Kataster übernommen.
Bäume, Hecken oder Gartenhäuser hat das Höhenmodell nicht gefunden.“, beim
Ergänzen „Nichts Neues gefunden – alles ist schon im Plan oder geprüft.“, ganz
ohne Gebäude und Funde „Im Kataster und im Höhenmodell ist nichts zu finden –
jetzt selbst einzeichnen.“ – dann wird auch nichts gespeichert (kein leerer
Garten in „Meine Gärten“).

### Während gezeichnet wird – und „Schließen“

Wird gerade gezeichnet – auch mit dem Zauberstab – oder ein Objekt bearbeitet,
wenn die Antwort kommt, bleibt das, wie es ist: Die Leiste sagt einmal „6
Vorschläge sind noch offen – …“, geprüft wird mit „Vorschläge prüfen (6)“.
„Schließen“ (ebenso das Öffnen eines anderen Gartens) bricht die Suche ab – auch
ihre Anfragen, die noch unterwegs sind.

### Dienst nicht erreichbar, Grundstück zu groß

Ist das Kataster nicht erreichbar, wird das Höhenmodell gar nicht gefragt (ohne
die Gebäude sähen Dächer aus wie Kronen): „Automatische Erfassung nicht möglich
(Dienst nicht erreichbar).“ bzw. „Das Kataster ist gerade nicht erreichbar –
bitte später noch einmal.“ Ebenso, wenn seine Antwort keine Liste von Gebäuden
ist (etwa eine Fehlermeldung des Dienstes, die mit Status 200 kommt); eine leere
Liste – dort steht wirklich kein Gebäude – ist in Ordnung.

Ist das Höhenmodell nicht erreichbar, bleiben beim Erfassen die Gebäude („… Das
Höhenmodell ist gerade nicht erreichbar – später „Automatisch ergänzen“.“), beim
Ergänzen ändert sich nichts („… bitte später noch einmal.“). Dasselbe gilt, wenn
es ein Bild ohne eine einzige Höhe für das Grundstück schickt (etwa eine Lücke
im Datenbestand) – „nichts gefunden“ wäre dann falsch, und die offenen
Vorschläge blieben nicht; der nächste Versuch fragt neu (eine Regel für Suche
und Ablage: `warumLeer` in `erkennung.js`).

War während der Suche die Prüf-Karte offen (sie lässt sich währenddessen
öffnen), kommt die Meldung, sobald die Prüfung endet.

Ist das Grundstück zu groß für die Höhen, kommen die Gebäude trotzdem; die
Leiste sagt „Für so ein großes Grundstück sucht Grünriss keine Bäume und Hecken
(höchstens 469 m je Seite).“, und die Prüfung beginnt nicht von selbst.

## Alle Texte an einer Stelle – und wie die Leiste gemessen wird

Alle Texte der Suche und der Prüfung stehen an einer Stelle:
`src/vorschlaege.js` (KNOEPFE, LEISTE, status, titel, begruendung, bilanzZeile,
listenZeile für „Meine Gärten“). Mit ihren längsten Fassungen (`LAENGSTE_TEXTE`)
misst der Editor die Leiste aus, bevor er das Grundstück einpasst – solange
Vorschläge offen sind, auch die Prüf-Karte (`platzFuerLeiste`). Dafür stehen
alle Texte einmal kurz unsichtbar nebeneinander (`messeFassungen` in
`vorschlagkarte.js`): Der Browser rechnet die Anordnung so beim Drehen des
Handys rund 20- bis 30-mal aus statt mehrere hundert Mal.

Den Ablauf der Prüfung rechnet `src/pruefung.js` (ohne Karte/Oberfläche), die
Prüf-Karte zeigt `src/vorschlagkarte.js`, die Anbindung steht in `src/editor.js`
(sucheBeginnen, sucheAusfuehren, vorschlaegeEintragen, pruefungZeigen).

## Noch offen

Noch offen, am kleinsten Handy (iPhone SE): Quer wird eine lange Begründung nach
zwei Zeilen mit „…“ abgeschnitten (eine dritte Zeile machte die knappe Leiste
höher), und die Leiste verdeckt quer den Süden des Grundstücks – wie schon beim
Bearbeiten. In der Zeile „Typ“ ist „Nachbarbaum“ abgeschnitten, wie schon
„Gewächshaus“. Die Tests vermerken es als „HINWEIS (offen)“; es kommt mit der
Überarbeitung der Handy-Bedienung.
