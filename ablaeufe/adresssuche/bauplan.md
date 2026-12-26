# Adresssuche: die Regeln des Dienstes einhalten – und bequem bleiben

Stand 26.12.2026, Ausgangsstand 3286ea6 (veröffentlicht). Entschieden, nicht neu
aufrollen.

## Warum

Die App fragt nominatim.openstreetmap.org seit Juni schon beim Tippen. Die
Nutzungsregeln (https://operations.osmfoundation.org/policies/nominatim/, Text
aus der amtlichen Quelle in `regeln-adressdienst.md` neben dieser Datei)
verbieten genau das: „Auto-complete search … you must not implement such a
service on the client side“, unter „strictly forbidden and will get you
banned“. Außerdem: höchstens eine Anfrage pro Sekunde für die ganze App,
gleiche Anfragen nicht wiederholen, Antworten merken, Quelle nennen. Erlaubt ist
eine Suche, die jemand selbst auslöst.

## Festlegungen

**A1 – Tippen fragt nie.** Eine Anfrage geht nur hinaus nach Enter (am Handy die
Taste „Suchen“ der Bildschirmtastatur) oder einem Tipp auf den neuen Knopf
„Suchen“ im Suchfeld. `DEBOUNCE_MS`, der Tipp-Pausen-Timer und alles, was nur
für sie da ist, fallen weg.

**A2 – Knopf „Suchen“** (`#search-knopf`, `type="button"`) rechts im Suchfeld:
kleine grüne Pille in der Akzentfarbe, Schrift weiß, 13 bis 14 px. Er ist nur zu
sehen, wenn er etwas tut:
- im Feld stehen (ohne Leerzeichen am Rand) mindestens `MIN_ZEICHEN` Zeichen,
- für genau diesen Text läuft keine Suche (dann steht dort der Spinner),
- die Antwort zu genau diesem Text ist nicht schon zu sehen (Treffer oder
  „Keine Adresse in NRW gefunden …“) – nach „nicht erreichbar“ steht er wieder
  da, damit man es noch einmal versuchen kann,
- der Text stammt nicht von der App selbst (gewählter Treffer, Name des
  geöffneten Gartens).
Im leeren Feld steht er nicht: Der Startbildschirm bleibt, wie er ist, und der
Platzhalter wird am kleinsten Handy (320) nicht abgeschnitten. Tippfläche
mindestens 44 × 44 (die Leiste ist 56 hoch; unsichtbar vergrößern geht wie bei
anderen Knöpfen der App). EINE Funktion entscheidet über seine Sichtbarkeit,
aufgerufen überall, wo sich etwas davon ändert.

**A3 – Enter und Knopf.** Enter: Gehört die angezeigte Liste genau zu diesem
Text, wählt es den obersten Treffer (wie bisher); sonst sucht es. Der Knopf sucht
nur – er wählt nie einen Treffer. So kann ein Doppelklick darauf nichts
auswählen, auch wenn die Antwort sofort da ist (siehe A7).

**A4 – Tastatur zu, Treffer sichtbar.** Mit dem Finger bedient verlässt das Feld
beim Suchen den Fokus: Die Bildschirmtastatur geht zu, die Treffer haben Platz.
Mit Maus oder Tastatur bleibt der Fokus im Feld (auch nach einem Klick auf den
Knopf, der dabei verschwindet) – dann wählt ein zweites Enter den obersten
Treffer. Ob Finger oder Maus: derselbe Weg wie `mitFingerBedient` in editor.js
(gemeinsam nutzen oder gleich gebaut, das Einfachere).

**A5 – Weitertippen.** Ändert sich der Text, verschwinden Treffer und Meldung
der vorigen Suche sofort, eine laufende Suche samt wartender Nachfrage bricht ab,
der Spinner geht weg. Darunter steht: bis zwei Zeichen `START_HINWEIS` wie
bisher, ab drei „Mit Hausnummer und Ort, dann „Suchen“.“ (`SUCH_HINWEIS`, oben
bei `START_HINWEIS`; passt bei 320 in eine Zeile). „Meine Gärten“ verhält sich
beim Tippen wie bisher. Kehrt man durch Ändern und Zurückändern zu einem schon
beantworteten Text zurück, muss man noch einmal suchen (die Antwort ist gemerkt).

**A6 – Höchstens eine Anfrage pro Sekunde,** an einer Stelle geregelt
(`frageNominatim`): gemerkt wird, wann die letzte hinausging; die nächste wartet
den Rest ab (abbrechbar – bricht die Suche ab, geht sie gar nicht hinaus). Das
gilt für die Nachfrage mit „Nordrhein-Westfalen“ wie für zwei Suchen kurz
nacheinander. `SUCHE_ABSTAND_MS = 1000`.

**A7 – Merken.** Derselbe Text (ohne Rücksicht auf Groß/klein und mehrfache
Leerzeichen) wird bis zum Neuladen aus dem Speicher der Seite beantwortet, ohne
Anfrage – auch „nichts gefunden“. Fehler und Abbrüche werden nicht gemerkt.
Höchstens `SUCHE_MERKEN = 50` Texte, die ältesten fallen weg. Nichts davon kommt
in den Speicher des Browsers (Adressen sind privat).

**A8 – Einstellungen oben in main.js:** die Adresse des Dienstes
(`ADRESSSUCHE_URL`) mit den Regeln in zwei, drei Sätzen und dem Link, dazu die
Werte aus A2, A6 und A7 und `SUCHE_ZEITLIMIT_MS`. So lässt sich der Dienst an
einer Stelle wechseln (auch das verlangen die Regeln).

**A9 – index.html:** `enterkeyhint="search"` am Feld (dann heißt die Taste am
iPhone „Suchen“). Platzhalter und Texte bleiben.

**A10 – Unverändert:** Begrenzung auf NRW, die eine Nachfrage mit dem
Bundesland, Quellenangabe unter den Treffern, Zeitlimit 15 s samt Meldung, 5
Treffer, Flug zur Adresse, Zusammenspiel mit „Meine Gärten“ und dem Öffnen eines
Gartens (eine laufende Suche bricht dabei ab), keine Suche, solange die
Suchleiste ausgeblendet ist.

## Zwei Kleinigkeiten im selben Zug

**K1** – Zwei Kommentare nennen noch „Speicherformat 5“ (src/plandaten.js oben,
src/planansicht.js bei „Öffnet das Blatt über der App“); es ist 6.

**K2** – docs/rasen-wege-zauberstab.md sagt: Kommen Rasen und Wege erst nach dem
Zauberstab, beginnt ihre Prüfung nicht von selbst. Das stimmt nicht, wenn sie
ankommen, während eine Vorschau des Zauberstabs zu sehen ist, und man ihn dann
direkt beendet (Esc, „Abbrechen“): Dann geht die Prüf-Karte von selbst auf
(`wennFrei` → `teilBAngekommen` → `teilBWeiter` ohne `nachDemZauberstab`).
Erst mit einem Browser-Test nachweisen, dann so beheben, dass die Beschreibung
stimmt: Was angekommen ist, während der Zauberstab gewählt war, beginnt seine
Prüfung nicht von selbst – die Leiste sagt, was offen ist. Ohne Zauberstab
(„Ändern“, ein Zug an einem Griff) bleibt alles wie bisher.

## Tests

- Ein gemeinsamer Helfer für „Adresse eintippen und suchen“ statt vieler Kopien
  (`page.fill` und Warten auf Treffer reicht jetzt nicht mehr – es fehlt Enter).
  Betroffen: ablauf, feinheiten, gaerten, rasen-bilanz, planansicht, zeichnen.
- Keine Prüfung fällt still weg. Prüfungen, die am Tippen hingen, prüfen das neue
  Verhalten; jede geänderte steht im Bericht mit altem und neuem Sinn.
- Neu (Desktop und iPhone 13 hochkant und quer, dazu 320 × 568), je mit
  Gegenprobe – ohne die Änderung rot:
  - Tippen allein schickt nichts, auch nach 3 s Warten nicht.
  - Der Knopf: wann er zu sehen ist (alle Fälle aus A2), Tippfläche ≥ 44 × 44, er
    verdeckt den Text nicht und ragt nicht aus dem Feld, auch bei 320.
  - Tipp auf „Suchen“ am Handy: eine Anfrage, das Feld verliert den Fokus, die
    Treffer sind ganz zu sehen; Tipp auf einen Treffer fliegt hin.
  - Doppeltipp und Doppelklick auf „Suchen“ (Helfer in tests/tippen.cjs): eine
    Anfrage, kein Treffer gewählt – auch, wenn die Antwort gemerkt ist.
  - Desktop: Enter sucht, zweites Enter wählt den obersten; Klick auf den Knopf,
    dann Enter: ebenso.
  - Weitertippen: alte Treffer sofort weg, laufende Suche abgebrochen, die
    wartende Nachfrage geht nicht mehr hinaus.
  - Abstand: zwei verschiedene Suchen kurz nacheinander gehen mindestens 1 s
    auseinander hinaus (gemessen am Absenden im Browser, wie es feinheiten schon
    tut).
  - Merken: derselbe Text noch einmal (auch anders geschrieben) – keine Anfrage;
    nach einem Fehler schon; im Speicher des Browsers steht nichts davon.
  - Garten aus der Liste geöffnet, Treffer gewählt: kein Knopf „Suchen“ im Feld.

## Beschreibung

docs/karte-und-grundstueck.md (Abschnitt „Karte und Adresssuche“: wie man sucht,
die Regeln des Dienstes in eigenen Worten mit Link, warum keine Vorschläge beim
Tippen; „Dateien im Code“ sagt noch „Adresssuche/-vervollständigung“), die Regel
„Die Adresssuche schonen“ und der Klammersatz zur Adresse in CLAUDE.md, README
(Schritt 1: „einen Vorschlag antippen“), docs/tests.md, docs/gaerten.md falls
nötig. Kurz und genau, keine alten Zustände beschreiben.
