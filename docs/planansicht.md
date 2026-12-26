# Die Planansicht „Plan ansehen“ (Fahrplan-Schritt 3)

Worum es geht: „Plan ansehen“ zeigt einen Garten als Bestandsplan auf Papier –
nur zum Ansehen, es wird nichts gespeichert. Drei Dateien teilen sich die
Arbeit: `src/plandaten.js` rechnet, `src/planblatt.js` zeichnet,
`src/planansicht.js` bedient das Blatt.

## Dateien im Code

- `src/plandaten.js` – Planansicht (Fahrplan-Schritt 3): Garten → Plan in
  Metern, Antippen, was das Blatt über den Garten sagt; oben STANDARD mit den
  Werten für Plan und Blatt (ohne Karte/Oberfläche)
- `src/planblatt.js` – Planansicht: zeichnet den Plan als SVG (rough.js,
  Symbole, Etiketten, Legenden-Symbole, Nordpfeil und Maßstab) – nur das Rechnen
- `src/schriftmasse.js` – Breite jedes Zeichens von Caveat und Geist (damit Test
  und App die Etiketten gleich setzen; erzeugt)
- `src/planansicht.js` und `src/planansicht.css` – Planansicht: das Blatt –
  öffnen und schließen, Zoomen, Steckbrief, Legende, die drei Lagen (hochkant,
  quer, breit), seine Knöpfe und kurzen Meldungen; erst beim ersten „Plan
  ansehen“ geladen
- `werkzeuge/schriftmasse-erzeugen.cjs` – Misst die Zeichenbreiten von Caveat
  und Geist neu (nach einer neuen Fassung einer Schrift)

**Geprüft von:** `planansicht` im Browser (die Leiste mit „Plan ansehen“ von
`zeichnen`, Teile 66 bis 70), `plandaten` und `planblatt` mit `npm test`. Was
jeder Test prüft: [tests.md](tests.md).

## Was es ist

„Plan ansehen“ zeigt einen Garten als Bestandsplan auf Papier – mit Legende,
Maßstab, Nordpfeil, Etiketten und einem Steckbrief beim Antippen. Nur zum
Ansehen: Gespeichert wird nichts, am Speicherformat ändert die Planansicht
nichts, es gibt keinen neuen Eintrag im Speicher des Browsers.

## Wo man es öffnet

Zwei Wege hinein: in „Meine Gärten“ unter jedem Garten (an zweiter Stelle – ohne
Karte und Luftbild, einmal geladen auch ohne Netz) und im Editor der Knopf „Plan
ansehen“ hinter „Schließen“. Der steht nur in Ruhe da: im Garten mit Objekten,
ohne Werkzeug, nicht beim Bearbeiten, nicht während einer Suche und nicht,
solange die Prüf-Karte offen ist. Das Blatt zeigt den Plan so, wie er gerade im
Editor ist – auch mit einem eben getippten Namen und auch, wenn das Speichern
zuletzt nicht geklappt hat.

Ein Doppeltipp auf „Plan ansehen“ öffnet nur das Blatt: Der zweite Tipp (binnen
0,5 s, höchstens 12 Bildpunkte daneben) zählt dort nicht – sonst öffnete er
gleich einen Steckbrief.

Dauert das Laden (beim ersten Mal), und man fängt inzwischen etwas anderes an –
öffnet die Prüf-Karte, beginnt zu zeichnen, schließt den Editor, öffnet einen
anderen Garten oder aus der Liste „Weiter planen“ –, geht das Blatt danach nicht
mehr auf.

## „Skizze“ und „Sauber“

Zwei Stile, umschaltbar: „Skizze“ (Buntstift-Striche, Papier mit Körnung,
Handschrift Caveat) und „Sauber“ (flächig, Schrift Geist); die Wahl gilt bis zum
Neuladen. Norden ist oben, wie auf der Karte (das Messnetz des Katasters steht
in NRW bis zu 2,4° schräg dazu). Auch bei dunkel eingestelltem Handy bleibt das
Blatt hell.

## Was auf dem Blatt steht

Auf dem Blatt: das Grundstück (kräftige Grenze, innere Flurstücksgrenzen fein
gestrichelt, die Seitenlängen außen – dieselben Zahlen wie auf der Karte), die
Gebäude nach Art (der Carport mit Kreuz, die Überdachung gestrichelt mit
Schraffur, das Gartenhaus mit Dach), Beläge, Pool, Beete, Rasen, Bäume und
Nachbarbäume (heller, gestrichelt), Hecken (so breit wie im Editor), Zäune und
der noch offene Rest (leise grau). Häuser der Nachbarn kommen nicht aufs Blatt.
Typen mit ähnlicher Farbe unterscheiden sich im Muster – geprüft auch für
Farbsehschwäche (`PLAN_TYPEN` in `planblatt.js`, nur gemeinsam und geprüft
ändern).

Etiketten: „Kräuterbeet · 12 m²“, ohne Namen mit dem Typ („Terrasse · 28 m²“ –
neben dem Blatt gibt es kein Luftbild), Bäume „Apfelbaum · Ø 6 m“ bzw. „Ø 6 m“,
„Nachbarbaum · Ø 7 m“, Linien „Zaun · 32,1 m“, der Rest „noch offen · 141 m²“
(die Zahl der Flächenbilanz); Namen wie im Editor auf 20 Zeichen gekürzt.
Etiketten überdecken sich nie; wo keins Platz hat, bleibt es weg – hineinzoomen
oder antippen.

Kopf: der Name des Gartens und „Bestandsplan · 836 m² · 17 % noch offen“ (am
kleinsten Handy ohne „Bestandsplan · “, im leeren Garten „· noch leer“). Sind
Vorschläge offen, steht darunter „4 Vorschläge noch nicht geprüft – nicht im
Plan.“ mit „Prüfen“ (öffnet die Prüf-Karte – aus der Liste mit dem Garten im
Editor); offene Vorschläge sind nicht gezeichnet. Ein leerer Garten zeigt „Noch
nichts eingezeichnet.“ mit „Weiter planen“.

Legende: nur, was vorkommt, dazu „noch offen“ und „Grundstück (amtlich)“;
darunter „Grundstück 836 m² (amtlich 838 m²) · geändert am 20.12.2026“ und ein
Satz, wenn sich ein Objekt nicht zeichnen ließ oder weit außerhalb des
Grundstücks liegt. Am Rechner steht sie von Anfang an rechts, am Handy kommt sie
mit „Legende“.

## Antippen: der Steckbrief

Steckbrief: Ein Tipp auf ein Objekt oder sein Etikett zeigt Name und Typ, die
Maße (Fläche, Krone, Länge, Höhe, Breite), die Herkunft („selbst eingezeichnet“,
„aus dem Kataster (Stand 15.10.2024)“, „aus dem Höhenmodell …“) und bei Gebäuden
aus dem Kataster die amtliche Bezeichnung; Nachbarbaum, Rest-Rasen und der
offene Rest haben einen erklärenden Satz. Das Objekt ist grün gestrichelt
markiert und rückt neben die Karte; ein Tipp daneben schließt sie.

Am Handy ist höchstens eine Karte offen (Steckbrief oder Legende), und keine
verdeckt „‹ Zurück“, „Skizze | Sauber“ oder „Legende“.

Ein Doppeltipp auf ein Objekt (oder auf „×“ einer Karte) zählt einmal: Der
zweite Tipp (binnen 0,5 s, höchstens 12 Bildpunkte daneben) trifft nicht, was
nach dem ersten dort liegt – rückt der Plan, öffnete er sonst den Steckbrief
eines anderen Objekts. Ein Zug, der dort beginnt, verschiebt den Plan wie immer.

## Zoomen, Verschieben, Drehen

Zoomen: am Handy mit zwei Fingern (ein Hinweis sagt es einmal je Sitzung),
verschieben mit einem Finger; am Rechner Mausrad, + und −, Ziehen. Nie kleiner
als eingepasst, höchstens sechsmal so groß – oder bis 80 Bildpunkte je Meter,
wenn das mehr ist. Danach ist alles wieder scharf, und Etiketten, die vorher
keinen Platz hatten, erscheinen; „Einpassen“ führt zurück.

Wird das Handy gedreht, passt das Blatt neu ein – außer man hat selbst gezoomt.
Dreht man es, während ein Finger zieht, endet der Zug dort (wie bei einem
Abbruch durch den Browser): Das Blatt steht gleich ganz gemalt in der neuen
Lage, weiterziehen geht nach neuem Aufsetzen.

## Zurück in die App

Schließen: „‹ Zurück“, die Zurück-Geste oder -Taste des Browsers oder Esc (der
Reihe nach erst der Steckbrief, am Handy dann die Legende, dann das Blatt).

Danach steht der Editor bzw. die Liste unverändert da, der Fokus wieder auf
„Plan ansehen“ (auch in Safari, wo ein angetippter Knopf keinen Fokus bekommt –
dann kommt er aus dem Tipp), und im Verlauf des Browsers bleibt kein Eintrag des
Blatts zurück – auch nach einem Doppeltipp auf „‹ Zurück“, „Prüfen“ oder „Weiter
planen“: Der zweite Tipp (binnen 0,5 s, höchstens 12 Bildpunkte daneben) trifft
nicht die App darunter (er klappte sonst etwa die Flächenbilanz auf); ein Tipp
an anderer Stelle zählt gleich wieder. Ebenso zählt eine festgehaltene
Enter-Taste auf „‹ Zurück“ einmal (die Tastenwiederholung öffnete sonst gleich
wieder das Blatt). Geht das Blatt mitten in einem Zug zu, bleibt nichts davon
zurück.

Wird die Seite neu geladen, während das Blatt offen ist (am iPhone lädt Safari
Seiten im Hintergrund oft neu), räumt die App beim Start den liegen gebliebenen
Eintrag des Blatts ab – schon der erste Druck auf „Zurück“ tut dann, was man
erwartet (`raeumeAltenPlanEintragAb` in `main.js`).

Solange das Blatt offen ist, wirken die Tasten des Editors nicht, und die App
darunter ist unsichtbar (siehe „Grenzen“).

## Geladen wird erst beim ersten Mal

Laden: Die Planansicht (mit rough.js und Caveat) kommt als eigenes Paket erst
beim ersten „Plan ansehen“ – der Start der App wird dadurch nicht langsamer.
Dauert es länger als 0,3 s, steht „Plan wird geladen …“ da (große Gärten ab 200
Objekten: „Plan wird gezeichnet …“).

Kommt das Paket nicht (etwa ohne Netz in einem Fenster, das seit einem Update
offen ist): „Der Plan lässt sich gerade nicht öffnen – bitte die Seite neu
laden.“ Fehlt einem alten Plan noch der Umriss des Grundstücks: „Für diesen
Garten fehlt noch der Umriss des Grundstücks – einmal „Weiter planen“, dann geht
es.“ Vorlese-Programme sagen diese Meldungen an (ein unsichtbarer Ansagebereich,
`#plan-ansage` in `index.html`).

## Wer was macht

Bausteine: `src/plandaten.js` rechnet (Garten → Plan in Metern, Antippen),
`src/planblatt.js` zeichnet (SVG mit rough.js, Etiketten), `src/planansicht.js`
bedient das Blatt. Die Regeln für Zahlen und Namen teilen Editor und Blatt
(`src/beschriftung.js`) – der Durchmesser heißt darum auch im Editor „Ø“.

Die Texte stehen an drei Stellen:

- in `src/plandaten.js`, was das Blatt über den Garten sagt: Kopf, Etiketten,
  Steckbrief, Legende und der Hinweis auf offene Vorschläge;
- in `src/planansicht.js` die Knöpfe, „Noch nichts eingezeichnet.“ und die kurzen
  Meldungen („Plan wird gezeichnet …“, „Mit zwei Fingern vergrößern“);
- in `src/main.js` (`PLAN_TEXTE`) die Meldungen beim Öffnen („Plan wird geladen
  …“, „Der Plan lässt sich gerade nicht öffnen – …“).

Ebenso die einstellbaren Werte: was Plan und Blatt betrifft, oben in
`src/plandaten.js` (`STANDARD`), was nur die Bedienung betrifft, oben in
`src/planansicht.js` (etwa ab wie vielen Objekten „Plan wird gezeichnet …“
kommt).

Teilen und Drucken kommen später, als eigener Schritt.

## Grenzen

Grenzen: Damit das Blatt am iPhone nicht ruckelt (Rückmeldung der Nutzerin zur
Vorschau: „beim Zoomen und Bewegen extrem verruckelt“), kommt die Skizze ohne
SVG-Filter aus: Die Körnung des Papiers ist eine kleine Kachel, die einmal
gemalt fest über dem Blatt liegt, und die Farben sind vorab mit dem Papier
gemischt (`koernung` in `STANDARD`). Beim Ziehen wird erst neu gezeichnet, wenn
der gemalte Rand fast aufgebraucht ist, und beim Antippen erscheint der
Steckbrief, bevor neu gezeichnet wird.

Solange das Blatt offen ist, ist die App darunter unsichtbar (Klasse
`plan-offen` am `<html>`, die Regel in `planansicht.css`): Der Browser malte
sonst die Etiketten des Editors bei jedem Bild mit – je Etikett eine Ebene, im
großen Testgarten 305 –, und aus dem Editor kam das Zoomen und Ziehen schlechter
mit als auf der Testseite `tests/planansicht-seite.html`.

Dass das Zoomen am iPhone jetzt flüssig geht, hat die Nutzerin bestätigt; ob die
Zurück-Wischgeste in Safari das Blatt schließt, ist am Gerät noch nicht geprüft.

In sehr großen Gärten, ganz herausgezoomt (unter 3 Bildpunkten je Meter),
unterscheiden sich Weg und Rasen nur in der Farbe.

### Die Leiste des Editors wird mit „Plan ansehen“ höher

Am Handy hochkant – an fast allen Handys außer den kleinsten, etwa 340 bis 440
Bildpunkte breit (iPhone 13, iPhone SE der 2./3. Generation, viele
Android-Handys) – und mit offenen Vorschlägen auch in manchen anderen Größen ist
die Leiste des Editors in Ruhe mit „Plan ansehen“ eine Knopfreihe höher, auch
mit „Plan“ statt „Plan ansehen“. Hochkant rechnet das Einpassen damit (der Test
`zeichnen` sagt es mit „HINWEIS (Bauplan 6.4)“). Am kleinsten Handy quer (568
× 320) mit offenen Vorschlägen nicht ganz: Dort hält das Einpassen unten
höchstens gut die Hälfte der Karte frei, und die höhere Leiste verdeckt den
Süden des Grundstücks – noch offen, wie bei der Leiste im Querformat (siehe
„Ausnahme, noch offen“ in [editor.md](editor.md); „HINWEIS (offen)“ im Test
`zeichnen`).

## Schriften und Buntstift

- **Schrift:** Geist (über `@fontsource-variable/geist` selbst gehostet); für
  die Skizze der Planansicht die Handschrift Caveat (OFL, über
  `@fontsource-variable/caveat`, Fassung 5.3.1).
- **Planansicht:** [rough.js](https://roughjs.com/) 4.6.6 (MIT) für die
  Buntstift-Striche. rough.js und Caveat kommen als npm-Pakete in das Bündel der
  App, in genau dieser Fassung (die Tabelle der Zeichenbreiten,
  `src/schriftmasse.js`, passt nur zu ihr) – kein fremder Server.
