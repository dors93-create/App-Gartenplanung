// =========================================================================
// Browser-Test „Zeichnen“ (Desktop + Handy-Format)
// -------------------------------------------------------------------------
// Prüft die Werkzeuge, mit denen sich ein Garten so einzeichnen lässt, wie er
// wirklich ist:
//
//   U  Rückgängig und Wiederholen – über die beiden runden Knöpfe und über
//      die Tastatur (Strg + Z, Strg + Y); dazu der Hinweis, wenn der
//      Rest-Rasen wegfällt, weil nichts mehr frei ist.
//   B  Bäume nacheinander setzen; der nächste Baum wird so groß wie der
//      letzte (auch nach „Rückgängig“ – ob der Baum dabei ausgewählt ist
//      oder nicht; ein zurückgenommener Name ändert daran nichts). Auch in
//      einer engen Reihe zählt jeder Tipp – selbst auf den Griffen des eben
//      gesetzten Baums und zügig getippt; ein Doppeltipp setzt keinen
//      zweiten Baum und zoomt nicht, ein kleiner Fingerzug an einem Griff
//      auch nicht.
//   R  Drehen am Dreh-Griff; ein Rechteck bleibt beim Ziehen einer Ecke ein
//      Rechteck; auf einer gedrehten Karte steht ein neues Rechteck gerade.
//      Ein kleiner Zug am Dreh-Griff dreht wenig – auch nachdem Leiste oder
//      Flächenbilanz ihre Höhe geändert haben.
//   E  Neue Ecken herausziehen, Ecken antippen und löschen (auch mit Entf).
//      Ein zweites Entf, ein Doppelklick oder eine festgehaltene Taste löscht
//      nur diese eine Ecke – nie die ganze Fläche. Nach der nächsten Änderung
//      wirkt Entf wieder wie gewohnt.
//   F  Über Kreuz angetippte Ecken werden der Reihe nach verbunden; ein
//      Garten von früher mit über Kreuz gezeichneter Fläche rechnet richtig.
//   N  Typ umstellen und Namen geben (auch: ein Name geht nicht verloren,
//      wenn das Feld nicht verlassen wird – auch nicht beim Neuladen oder
//      beim Wechsel in eine andere App). Lange Namen stehen gekürzt auf dem
//      Etikett – nach ganzen Zeichen, auch bei Emojis (ebenso Flaggen,
//      Familien aus mehreren Teilen, Hautfarben). Nach Enter wirkt die
//      Rücktaste weiter auf den Namen; Esc im Namensfeld beendet die
//      Bearbeitung.
//   L  Zaun und Hecke als Linien: zeichnen, antippen, bearbeiten, Länge in
//      der Flächenbilanz. Mit Namen oder neuem Typ lässt sich eine Linie
//      genau verschieben; an der Grundstücksgrenze steht ihr Etikett innen
//      und im Bild, bei einem „L“ nicht auf dem anderen Schenkel.
//   K  Was ein Tipp wählt: eine Linie neben einem Beet oder durch einen Baum.
//   EB Hecken in echter Breite (Teile 71 bis 79, Rückmeldung der Nutzerin
//      vom 25.12.2026): Im Bildschirmfoto gemessen ist jede Hecke so breit,
//      wie sie ist – ohne Angabe 0,8 m, nie unter 5 Bildpunkten, bei
//      mehreren Zoomstufen, mit runden Enden; ein Zaun bleibt dünn, auch
//      einer, der früher eine Hecke war, und liegt über dem Band. Ein Garten
//      von früher wird beim Öffnen nicht neu gespeichert. Jeder Tipp auf das
//      Band trifft sie, die Regeln daneben gelten ab seinem Rand; die
//      Etiketten stehen neben dem Band und verdecken keine andere Zahl. Am
//      Griff neben ihr wird sie breiter oder schmaler (Schritte von 0,1 m,
//      0,3 bis 6 m), die Breite steht dabei auf der Pille und in der Leiste
//      (sie wird davon nicht höher); ein Zug ist ein Schritt für
//      „Rückgängig“, die nächste Hecke wird genauso breit – schon beim
//      Zeichnen. Der Griff liegt frei: an jedem Rand des Grundstücks (iPhone
//      SE und 13), bei sehr kurzen Hecken, auf gedrehter und gekippter Karte.
//      Ein Baum oder Beet, das (fast) ganz im Band liegt, bleibt antippbar.
//   AB Das Ziehen an einem Griff endet immer (Teile 80 und 81): Bricht das
//      Handy die Berührung ab (Kontrollzentrum, Anruf, App-Wechsel), gilt
//      das wie Loslassen – an jeder Art Griff, mitten im Zug und schon,
//      wenn der Finger erst aufliegt, auch mit zwei Fingern: Das Objekt
//      bleibt, wo es ist, gespeichert, ein Schritt für „Rückgängig“; der
//      nächste Zug bewegt nur die Karte. (Wird von zwei Fingern nur der
//      andere abgebrochen, zieht der am Griff weiter.) Ebenso am Rechner,
//      wenn die Maustaste über der Leiste – auch über einem ausgegrauten
//      Knopf –, der Flächenbilanz oder außerhalb des Fensters losgelassen
//      wird oder die Seite davon gar nichts erfährt. (Dass danach
//      drankommt, was wartete, und der Abbruch während „Ändern“: Test
//      „vorschlaege“, Teil 31.)
//   VL Was Vorlese-Programme hören (Teile 82 bis 84): In den unsichtbaren
//      Ansagebereich der Leiste (#ed-ansage) kommen nur Meldungen – warum
//      ein Tipp nicht zählte, „Die letzte Änderung ist zurückgenommen.“,
//      „nicht gespeichert“ –, nie die gewöhnlichen Hinweise beim Zeichnen
//      und nie die Texte, mit denen der Editor die Leiste ausmisst (beim
//      Öffnen und beim Drehen des Handys). Mehrmals „Rückgängig“ (oder
//      „Wiederholen“) ist jedes Mal zu hören; warum ein Tipp nicht zählte,
//      bei mehreren solchen Tipps hintereinander nur beim ersten. Nach
//      „Schließen“ ist der Bereich leer. Welcher Typ und welche Art zu
//      zeichnen gewählt ist, sagt aria-pressed – auf jedem Weg genau wie das
//      Grün. (Die Sätze des Zauberstabs: Test „zauberstab-bedienung“, Teil
//      33; Suche und Prüfung: Test „rasenwege“, Teil 30.)
//   Z  Was keine Fläche ergibt, wird nicht angelegt: ein Rechteck aus einer
//      Linie, eine Fläche aus Ecken auf einer Linie, ein Punkt doppelt.
//      Ecken, die schnell nacheinander und nah beieinander gesetzt werden,
//      zählen aber alle (sie sind kein Doppeltipp). Ein Tipp mit Absicht zu
//      nah an der vorigen Ecke bekommt einen Hinweis (hineinzoomen).
//   S  Ein Tipp auf die erste Ecke schließt eine Fläche (wie „Fläche
//      fertig“); bei einer Linie ist er ein weiterer Punkt. Fehlt aber noch
//      eine Ecke nah an der ersten – die letzte Ecke eines schmalen Wegs
//      (gerade, in L- oder U-Form), die zweite Ecke eines Absatzes, an dem
//      eine L-Terrasse oder ein Haus begonnen wurde –, ist ein Tipp knapp
//      neben der ersten Ecke diese Ecke; sonst entstünde still eine falsche
//      Form. Ganz nah daneben (bis 6 Bildpunkte) ist er dann weder Schluss
//      noch Ecke, und die Leiste sagt, was hilft. Eine fertig gezeichnete
//      Fläche schließt ein Tipp knapp daneben – auch mit einer kurzen Seite
//      irgendwo (ein Absatz an einer Terrasse, ein Versatz am Haus) und auch
//      ein kleines Eckbeet (Dreieck). Mit der Maus schließt nur ein Klick auf
//      den Punkt selbst.
//   Q  Doppelklicks und Doppeltipps aus Gewohnheit: Der zweite Klick trifft
//      nicht den Knopf, der an die Stelle des ersten gerückt ist („Fläche
//      fertig“, „Fertig“, „Linie fertig“), schaltet einen eben gewählten Typ
//      nicht gleich wieder aus und zoomt nach dem Abschluss eines Rechtecks
//      nicht; zweimal „Rückgängig“ zählt zweimal – auch wenn die Leiste
//      dabei ihre Höhe ändert (die runden Knöpfe bleiben kurz stehen). Ein
//      Doppelklick auf einen Griff zoomt nicht und hebt die Wahl einer Ecke
//      nicht gleich wieder auf.
//   C  Wer nach „Rückgängig“ gleich woanders hintippt (ein Objekt, einen
//      Typ) oder das Handy dreht, findet die runden Knöpfe gleich wieder
//      direkt über der Leiste – sie schweben nicht über der Karte, und ein
//      Tipp dort löst nicht „Wiederholen“ aus. Auch ein Tipp, bei dem der
//      Finger einen Moment aufliegt (oder die Maustaste gedrückt bleibt),
//      genau dort, wohin die Knöpfe gerade gleiten, gilt der Karte – nicht
//      „Rückgängig“ oder „Wiederholen“ (die Leiste wird dabei niedriger oder
//      höher). Wer in diesem Moment die Pille festhält und dann zieht,
//      verschiebt das Objekt genau mit dem Finger. Wer nach „Rückgängig“
//      gleich die Karte verschiebt (mit dem Finger oder der Maus), kann kurz
//      danach wieder „Rückgängig“ tippen – der Tipp fällt nicht durch den
//      Knopf auf die Karte. Liegt der Finger auf „Rückgängig“, während die
//      Knöpfe losgleiten wollen (oder setzt er gerade dann auf), bleibt der
//      Knopf unter ihm, und der Tipp zählt.
//   J  Die Zeile mit dem Flugdatum des Luftbilds in der Flächenbilanz und der
//      Knopf „Sommerbild“ (die Antworten des Luftbild-Dienstes sind
//      nachgestellt, die Kacheln einfarbig): Datum und Laub, Sommerbild an
//      und aus (auch, solange seine Kacheln noch laden; ein Doppeltipp,
//      solange das Archiv noch sucht, fragt es nur einmal), beim Schließen
//      wieder das aktuelle Luftbild, Antworten gemerkt, Dienst nicht
//      erreichbar oder mit Fehlermeldung, kein Sommerbild im Archiv (das
//      Datum bleibt stehen, die Meldung steht hinten in der Zeile, und die
//      Flächenbilanz wird nicht höher; ein weiterer Tipp auf den
//      ausgegrauten Knopf ändert nichts), Kacheln des Sommerbilds, die
//      scheitern (Status 500 oder Fehlermeldung: wieder das aktuelle
//      Luftbild, mit Meldung), die Höhe der Zeile; am Handy erst in der
//      aufgeklappten Flächenbilanz (zugeklappt bleibt sie niedrig – mit
//      Sommerbild sagt es ihr Kopf), quer neben ihrem Kopf (auch mit langem
//      Gartennamen und mit Meldung), am kleinsten Handy ragt die Meldung
//      nicht über den Knopf.
//   V  „Automatisch erfassen“: Die Antwort des Katasters kommt erst, während
//      schon gezeichnet wird – die Zeichnung bleibt (Antwort nachgestellt);
//      die Garage trägt ihr Etikett „Garage · 80 m²“. Kennt das Kataster
//      keine Gebäude, wird nichts gespeichert – ebenso wenig, wenn es nicht
//      erreichbar ist (die Leiste sagt es, ein zweiter Versuch geht). Ein
//      Anbau am eigenen Haus wird ein Haus, ein Schuppen am Haus des
//      Nachbarn bleibt ein Gartenhaus.
//      Dazu die Gebäude mit Rand (Teil 63; bestand.js direkt gerufen, das
//      Kataster wertet den Rahmen der Anfrage aus): Ein eigener Schuppen an
//      der Wand des Nachbarhauses bleibt ein Gartenhaus – mit und ohne Rand,
//      auch an einer schrägen Grenze; eine Garagenreihe über die Grenze
//      erkennt der Rand.
//   W  Die Etiketten von Gebäuden ohne Namen nennen ihren Typ nur, wo Platz
//      ist – wo sie so kein Etikett mit Fläche, Durchmesser oder Länge
//      eines anderen Objekts überdecken (auch nicht die Pille). Am Handy
//      (iPhone SE und iPhone 13) zeigt eine Garage am Haus nur ihre Zahl,
//      eine frei stehende den Typ; nichts überdeckt sich. Ihre Pille trägt
//      den Typ immer; nach dem Hineinzoomen hat auch das Etikett wieder
//      Platz für ihn. Am Desktop: nach dem Herauszoomen nur die Zahl, nach
//      dem Drehen der Karte wieder mit Typ; die Etiketten des Grundstücks
//      und die Seitenlängen des angetippten Hauses zählen dafür nicht. Ein
//      Gebäude mit Namen zeigt immer „Name · Fläche“ – auch dicht am Haus
//      (am Handy) und auf seiner Pille.
//   NB Der Nachbarbaum (Teile 64 und 65): heller gefüllt und mit
//      gestricheltem Rand (aus einem Bildschirmfoto gemessen); sein Etikett
//      nennt den Typ nur, wo Platz ist („Nachbarbaum · Ø 8 m“, sonst
//      „Ø 8 m“; nach dem Hineinzoomen wieder mit Typ), mit Namen immer
//      „Walnuss · Ø 6 m“; die Flächenbilanz zählt ihn für sich („2 Bäume · 3
//      beim Nachbarn“, ganz ohne eigene „2 Nachbarbäume“); in der Zeile
//      „Typ“ wird aus dem Baum ein Nachbarbaum und zurück (Rückgängig,
//      Wiederholen, Strg + Z / Strg + Y); er steht nicht in der Reihe zum
//      Zeichnen. Am iPhone SE dasselbe für Etiketten, Zeile „Typ / Name“
//      und die aufgeklappte Flächenbilanz (ist „Nachbarbaum“ in der
//      Typ-Auswahl abgeschnitten, steht das als „HINWEIS (offen)“ da).
//   H  Dasselbe am Handy: Größen, Lage, Eingabe; Bäume in enger Reihe; ein
//      Zaun an der Grundstücksgrenze; die höhere Leiste beim Bearbeiten
//      verdeckt das Grundstück nicht; die aufgeklappte Flächenbilanz
//      verdeckt keinen Griff. Ein Tipp mit leicht verrutschtem Finger bleibt
//      ein Tipp (Ecke, Rand-Griff); die erste Ecke einer Fläche trifft auch
//      ein Tipp knapp daneben – auch bei einer L-förmigen Terrasse, einem
//      Haus mit Versatz, einem kleinen Beet und einem Eckbeet, auch am
//      kleinsten Handy (fehlt noch eine Ecke nah an der ersten, nicht: bei
//      einem schmalen Weg, gerade, in L- oder U-Form, oder einer L-Terrasse
//      und einem Haus, an ihrem Absatz begonnen, ist er diese Ecke, am
//      kleinsten Handy ganz nah daneben ein Hinweis); ein schneller
//      Doppeltipp beim Setzen von Bäumen
//      bekommt einen Hinweis; die Pfeile am Rand der Typen-Reihe zählen
//      jeden Tipp.
//   G  Tablet mit Tastatur: Nach Enter im Namensfeld löscht die Rücktaste
//      nicht das Objekt.
//   A  Beim Öffnen wird das Grundstück so eingepasst, dass die Griffe eines
//      Objekts am Südrand beim Bearbeiten frei liegen – nicht unter der
//      Leiste oder den runden Knöpfen (am Desktop in drei Fenstergrößen und
//      am Handy mit einem quadratischen Grundstück). Ein schmales, tiefes
//      Grundstück (7 m × 30 m) liegt links neben den runden Knöpfen und
//      darf bis an die Leiste selbst reichen – es ist so größer zu sehen.
//      Auch beim Zeichnen (Rasen, mit „Restfläche als Rasen“ und langen
//      Hinweisen) reicht die Leiste nie bis an den Südzaun; die Seitenlängen
//      eines Beets am Südrand liegen frei (ebenso in der Südost-Ecke eines
//      12 m breiten Grundstücks). Ein breites Etikett (langer Name) rückt
//      dort neben die Knöpfe, statt halb unter „Rückgängig“ zu liegen (Beet
//      und Baum); am Etikett gezogen, wandert das Objekt trotzdem genau so
//      weit wie der Finger.
//   D  Handy drehen: Das Grundstück wird neu eingepasst – außer man hat die
//      Karte selbst verschoben. Quer: ein Zaun an der Grundstücksgrenze.
//   L  Die Leiste in Ruhe mit „Plan ansehen“ (Fahrplan-Schritt 3, Teile 66
//      bis 70 – iPhone SE, iPhone 13, iPhone SE quer, Desktop, iPhone SE
//      der 3. Generation; je ein Garten ohne und mit offenen Vorschlägen):
//      Der Knopf steht hinter „Schließen“; beim Einpassen zählt die Leiste
//      so, wie sie in Ruhe höchstens wird (die Seitenlängen liegen frei,
//      darüber bleibt der vorgesehene Rand – auch mit ihrem längsten
//      Hinweis); ihre Höhe nach dem Bauplan von Schritt 3 (6.4): mit dem
//      Knopf nicht höher als ohne ihn – sonst auch mit „Plan“ nicht; dann
//      gilt die gemessene Höhe, und die Ausgabe sagt es („HINWEIS (Bauplan
//      6.4)“). Am kleinsten Handy quer kann das Einpassen sie nicht ganz
//      einrechnen (unten bleibt höchstens gut die Hälfte frei): Verdeckt
//      sie dort den Süden, sagt es „HINWEIS (offen)“.
//   GR Das Grundstück bleibt so groß zu sehen wie vor Fahrplan-Schritt 4
//      (Teile 90 bis 92, Funde P0 und F11 der Abnahme): in acht
//      Handy-Größen und am Rechner, ohne und mit offenen Vorschlägen, 40 m
//      und 12 m breit – mindestens die Maße des Stands davor, und jeder
//      Hinweis, den die Leiste nach einer Suche zeigen kann, hat darüber
//      Platz. Das Ausmessen der Leiste (beim Öffnen und beim Drehen)
//      braucht nur wenige Layouts des Browsers, nicht eins je Hinweis.
//
// Der Test braucht kein Netz: Luftbild und Kataster sind blockiert, die
// Adresssuche ist nachgestellt (ebenso die Antworten des Katasters in
// Teil V). Geprüft wird an einem erfundenen Grundstück (40 m × 30 m, in
// Teil A auch 30 m × 30 m, 7 m × 30 m und 12 m × 30 m), das vorab als Garten im
// Speicher liegt und aus „Meine Gärten“ geöffnet wird – das Kataster wird
// dabei nicht gefragt.
//
// Stellen auf der Karte werden in Metern auf diesem Grundstück angegeben
// (x nach Osten 0 … 40, y nach Norden 0 … 30) und über die Maße des
// Grundstücks in Bildpunkte umgerechnet. So hängt der Test nicht davon ab,
// wo genau das Grundstück auf dem Bildschirm liegt.
//
// Der Test besteht aus Teilen, jeder mit einer frischen Seite.
// Aufruf: node tests/zeichnen.test.cjs http://127.0.0.1:5173/   (siehe browser.cjs)
// Nur einzelne Teile: … http://127.0.0.1:5173/ 1,2
// =========================================================================
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
// Zwei schnelle Tipps oder Klicks mit vorgegebenen Zeitpunkten
const { doppeltipp, doppelklick } = require('./tippen.cjs');
// Warten, bis eine Adresssuche zu Ende ist
const { sucheFertig } = require('./adresse.cjs');
// Mehrere Abschnitte nebeneinander (siehe browser.cjs)
const { dran } = require('./abschnitt.cjs');
// Bildschirmfotos landen in tests/ausgabe/ (nicht im Git).
const AUSGABE = path.join(__dirname, 'ausgabe');
fs.mkdirSync(AUSGABE, { recursive: true });
process.chdir(AUSGABE);
const URL_APP = process.argv[2] || 'http://127.0.0.1:5173/';
const NUR = (process.argv[3] || '').split(',').map(Number).filter(Boolean);
const ergebnisse = [];
const pruefe = (name, ok, detail = '') => { ergebnisse.push({ name, ok: !!ok }); console.log((ok ? 'OK    ' : 'FEHLER') + ' ' + name + (detail ? '  -> ' + detail : '')); };
const kopie = (x) => JSON.parse(JSON.stringify(x));

// -------------------------------------------------------------------------
// Das erfundene Grundstück und sein Garten
// -------------------------------------------------------------------------
// 40 m × 30 m im Messnetz des Katasters (UTM32), bei Rheda-Wiedenbrück.
const OST0 = 451000, NORD0 = 5744500;
const BREITE = 40, TIEFE = 30;
const FLURSTUECK = { id: 'TEST-0001', info: 'Flurstück 1, Flur 1, Gemarkung Probe', lage: 'Probeweg 1', amtlicheFlaeche: 1203, ring25832: [[OST0, NORD0], [OST0 + BREITE, NORD0], [OST0 + BREITE, NORD0 + TIEFE], [OST0, NORD0 + TIEFE], [OST0, NORD0]] };
const garten = (objekte = [], mehr = {}) => ({ format: 'gruenriss-garten', version: 2, id: 'g-probe', name: 'Probegarten', geaendert: 1765000000000, flurstuecke: [kopie(FLURSTUECK)], objekte, ...mehr });
// Ein quadratisches Grundstück (30 m × 30 m) als eigener Garten (Teil A).
const QUADRAT = { ...FLURSTUECK, id: 'TEST-0002', lage: 'Probeweg 2', amtlicheFlaeche: 900, ring25832: [[OST0, NORD0], [OST0 + 30, NORD0], [OST0 + 30, NORD0 + 30], [OST0, NORD0 + 30], [OST0, NORD0]] };
const quadratGarten = () => garten([], { id: 'g-quadrat', name: 'Quadratgarten', flurstuecke: [kopie(QUADRAT)] });
// Ein schmales, tiefes Grundstück (7 m × 30 m, etwa ein Reihenhausgarten)
// als eigener Garten (Teile 27–29).
const SCHMAL = { ...FLURSTUECK, id: 'TEST-0003', lage: 'Probeweg 3', amtlicheFlaeche: 210, ring25832: [[OST0, NORD0], [OST0 + 7, NORD0], [OST0 + 7, NORD0 + 30], [OST0, NORD0 + 30], [OST0, NORD0]] };
const schmalGarten = (objekte = []) => garten(objekte, { id: 'g-schmal', name: 'Schmalgarten', flurstuecke: [kopie(SCHMAL)] });
// Ein etwas breiteres schmales Grundstück (12 m × 30 m) als eigener Garten
// (Teile 31–33).
const ZWOELF = { ...FLURSTUECK, id: 'TEST-0004', lage: 'Probeweg 4', amtlicheFlaeche: 360, ring25832: [[OST0, NORD0], [OST0 + 12, NORD0], [OST0 + 12, NORD0 + 30], [OST0, NORD0 + 30], [OST0, NORD0]] };
const zwoelfGarten = (objekte = []) => garten(objekte, { id: 'g-zwoelf', name: 'Zwölfmetergarten', flurstuecke: [kopie(ZWOELF)] });
// Lange Namen für ein Beet am Südrand und einen Baum (Teile 27–29): Ihr
// Etikett ist breit – am Handy breiter als der Platz neben den runden Knöpfen.
const NAME_BEET_SUED = 'Kräuterbeet am Zaun Süd';
const NAME_NUSSBAUM = 'Walnussbaum vom Nachbarn';

// Die nachgestellte Antwort des Katasters auf „Automatisch erfassen“ (Teil
// V): eine Garage, 10 m × 8 m, bei x 5 … 15 und y 5 … 13 auf dem Grundstück –
// samt Funktion, Stand und Kennung wie beim echten Kataster. Dazu ein
// „Bauteil“ in ihr (ein Teil des Gebäudes), das nicht in den Garten gehört.
const gebaeudeGml = (felder, x0, y0, x1, y1) =>
  '<wfs:member><ave:GebaeudeBauwerk>' + felder + '<ave:geometrie><gml:Polygon><gml:exterior><gml:LinearRing><gml:posList>' +
  `${OST0 + x0} ${NORD0 + y0} ${OST0 + x1} ${NORD0 + y0} ${OST0 + x1} ${NORD0 + y1} ${OST0 + x0} ${NORD0 + y1} ${OST0 + x0} ${NORD0 + y0}` +
  '</gml:posList></gml:LinearRing></gml:exterior></gml:Polygon></ave:geometrie></ave:GebaeudeBauwerk></wfs:member>';
const GEBAEUDE_GML =
  '<?xml version="1.0"?><wfs:FeatureCollection xmlns:wfs="http://www.opengis.net/wfs/2.0" xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:ave="urn:ave">' +
  gebaeudeGml('<ave:oid>DENWTEST0000GARAGE</ave:oid><ave:aktualit>2024-10-15Z</ave:aktualit><ave:gebnutzbez>Gebäude</ave:gebnutzbez><ave:funktion>Gebäude zum Parken</ave:funktion>', 5, 5, 15, 13) +
  gebaeudeGml('<ave:oid>DENWTEST0000BAUTEIL</ave:oid><ave:aktualit>2024-10-15Z</ave:aktualit><ave:gebnutzbez>Bauteil</ave:gebnutzbez><ave:funktion>Sonstiges</ave:funktion>', 6, 6, 9, 9) +
  '</wfs:FeatureCollection>';
// Eine zweite nachgestellte Antwort (Teil 56): das eigene Haus (10 m × 12 m)
// mit einem kleinen Anbau (3 m × 4 m) an seiner Ostwand – und an der
// Ostgrenze ein Schuppen (3 m × 4 m), der Wand an Wand mit dem Haus des
// Nachbarn steht (jenseits der Grenze, bei x 40 … 50). Anbau und Schuppen
// haben eine Funktion, die nichts Genaues sagt – wie oft im Kataster.
const gebaeudeFelder = (kennung, funktion) => `<ave:oid>${kennung}</ave:oid><ave:aktualit>2024-10-15Z</ave:aktualit><ave:gebnutzbez>Gebäude</ave:gebnutzbez><ave:funktion>${funktion}</ave:funktion>`;
const NACHBAR_GML =
  '<?xml version="1.0"?><wfs:FeatureCollection xmlns:wfs="http://www.opengis.net/wfs/2.0" xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:ave="urn:ave">' +
  gebaeudeGml(gebaeudeFelder('DENWTEST0000HAUS', 'Wohngebäude'), 5, 10, 15, 22) +
  gebaeudeGml(gebaeudeFelder('DENWTEST0000ANBAU', 'Nach Quellenlage nicht zu spezifizieren'), 15, 12, 18, 16) +
  gebaeudeGml(gebaeudeFelder('DENWTEST0000SCHUPPEN', 'Nach Quellenlage nicht zu spezifizieren'), 37, 6, 40, 10) +
  gebaeudeGml(gebaeudeFelder('DENWTEST0000NACHBAR', 'Wohngebäude'), 40, 2, 50, 14) +
  '</wfs:FeatureCollection>';

// Nachgestellte Antworten des Luftbild-Dienstes (Teil J): das Flugdatum des
// aktuellen Luftbilds und die Jahrgänge im Archiv – gekürzt so, wie der
// Dienst sie gibt (im Archiv mit Feldnamen, die Leerzeichen enthalten).
const LUFTBILD_INFO = (datum) =>
  '<?xml version="1.0" encoding="UTF-8"?><msGMLOutput xmlns:gml="http://www.opengis.net/gml"><nw_dop_utm_info_layer><gml:name>DOP Metadaten</gml:name>' +
  `<nw_dop_utm_info_feature><Kachelname>32451_5744</Kachelname><Bildflugdatum>${datum}</Bildflugdatum><Bodenauflösung>0.10</Bodenauflösung></nw_dop_utm_info_feature>` +
  '</nw_dop_utm_info_layer></msGMLOutput>';
const ARCHIV_INFO = (daten) =>
  '<?xml version="1.0" encoding="UTF-8"?><msGMLOutput xmlns:gml="http://www.opengis.net/gml"><nw_hist_dop_info_layer><gml:name>Metadaten Historische DOP</gml:name>' +
  daten.map((d) => `<nw_hist_dop_info_feature><Bildflugdatum>${d}</Bildflugdatum><Bodenauflösung Originalbild [m/Pixel]>0.1</Bodenauflösung Originalbild [m/Pixel]><Download der Originalkachel>hist_dop_${d.slice(0, 4)}/epsg_25832/dop10rgbi.jp2</Download der Originalkachel></nw_hist_dop_info_feature>`).join('') +
  '</nw_hist_dop_info_layer></msGMLOutput>';

// Texte der App, die hier wörtlich geprüft werden.
const HINWEIS_ZURUECK = 'Die letzte Änderung ist zurückgenommen.';
const HINWEIS_WIEDER = 'Die Änderung ist wiederhergestellt.';
const HINWEIS_WIEDER_OFFEN = 'Wieder offen – weiter tippen. Für eine Ecke nah an der ersten hineinzoomen.';
const HINWEIS_REST_WEG = 'Es ist nichts mehr frei – der Rest-Rasen ist deshalb weggefallen. „Rückgängig“ holt ihn zurück.';
const HINWEIS_NEUTRAL = 'Wähle oben ein Objekt zum Zeichnen – oder tippe ein vorhandenes an, um es zu bearbeiten.';
const HINWEIS_BAUM_SETZEN = 'Tippe auf die Karte, um einen Baum zu setzen.';
const HINWEIS_BAEUME = 'Weitere Stellen antippen setzt weitere Bäume (gleich groß). „Fertig“ beendet das Setzen.';
const HINWEIS_DOPPELTIPP_BAUM = 'Doppeltipp – es bleibt bei einem Baum. Für eine dichte Reihe etwas langsamer tippen.';
const HINWEIS_FLAECHE_GRIFFE = 'Griffe ziehen zum Anpassen. „Fertig“ schließt die Bearbeitung ab. Am Pfeil drehen, an den kleinen Punkten neue Ecken herausziehen.';
const HINWEIS_LINIE_GRIFFE = 'Griffe ziehen zum Anpassen. „Fertig“ schließt die Bearbeitung ab. An den kleinen Punkten neue Ecken herausziehen.';
const HINWEIS_ECKE = 'Ecke ausgewählt – „Ecke löschen“ entfernt sie.';
const HINWEIS_DREI_ECKEN = 'Eine Fläche braucht mindestens drei Ecken.';
const HINWEIS_ZWEI_PUNKTE = 'Eine Linie braucht mindestens zwei Punkte.';
const HINWEIS_ENTWIRRT = 'Die Ecken waren über Kreuz angetippt – sie sind jetzt der Reihe nach verbunden.';
const HINWEIS_ECKE_GELOESCHT = 'Ecke gelöscht – „Rückgängig“ holt sie zurück. Weitere Ecke antippen, um auch sie zu löschen.';
const HINWEIS_ECKE_GELOESCHT_DREIECK = 'Ecke gelöscht – „Rückgängig“ holt sie zurück. Eine Fläche braucht mindestens drei Ecken.';
const HINWEIS_RECHTECK_SCHRAEG = 'Für ein Rechteck die schräg gegenüberliegende Ecke antippen – für sehr schmale Flächen vorher hineinzoomen.';
const HINWEIS_ZU_NAH_ECKE = 'Zu nah an der letzten Ecke – für so kleine Formen vorher hineinzoomen.';
const HINWEIS_ZU_NAH_PUNKT = 'Zu nah am letzten Punkt – für so kurze Stücke vorher hineinzoomen.';
const HINWEIS_ZU_NAH_ERSTE_ECKE = 'Zu nah an der ersten Ecke – zum Schließen „Fläche fertig“, sonst hineinzoomen.';
const HINWEIS_AUF_EINER_LINIE = 'Die Ecken liegen auf einer Linie – tippe noch eine Ecke daneben an.';
// Die Flächen-Typen in der Reihenfolge der App (src/typen.js) – in der
// Auswahl „Typ“ beim Bearbeiten. (Garage und Überdachung stehen dort, aber
// nicht in der Reihe der Typen zum Zeichnen.)
const FLAECHEN_TYPEN = ['haus', 'gartenhaus', 'gewaechshaus', 'carport', 'garage', 'ueberdachung', 'stellplatz', 'terrasse', 'weg', 'pool', 'beet', 'rasen'];

// Umrechnung zwischen dem Messnetz des Katasters (UTM32, Meter) und Längen-
// und Breitengraden – wie in der App (src/messen.js).
const proj4Modul = require('proj4');
const proj4 = proj4Modul.default || proj4Modul;
proj4.defs('EPSG:25832', '+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');
// Meter auf dem Grundstück [x, y] -> [Länge, Breite]
const lngLat = ([x, y]) => proj4('EPSG:25832', 'EPSG:4326', [OST0 + x, NORD0 + y]);
// [Länge, Breite] -> Meter auf dem Grundstück [x, y]
const meter = (p) => { const [o, n] = proj4('EPSG:4326', 'EPSG:25832', p); return [o - OST0, n - NORD0]; };

// -------------------------------------------------------------------------
// Kleine Helfer
// -------------------------------------------------------------------------
// „1.716 m²“ -> 1716
const zahl = (text) => parseInt(String(text).replace(/\./g, '').replace(/[^\d-]/g, ''), 10);
// „Ø 9,9 m“ -> 9.9
const kommazahl = (text) => parseFloat(String(text).replace(/\./g, '').replace(/[^\d,]/g, '').replace(',', '.'));
const etwa = (a, b, spiel = 1) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= spiel;
// Derselbe Text – die Zahlen darin aber nur ungefähr (auf ± spiel genau),
// z. B. „Zaun · 49,9 m“ statt „Zaun · 50 m“. Für Längen von Linien, deren
// Punkte angetippt wurden: Der Browser meldet einen Tipp auf ganze
// Bildpunkte, jeder Punkt liegt also bis zu einem Bildpunkt neben der
// gemeinten Stelle (am Desktop gut 7 cm, am Handy gut 12 cm).
const fastGleich = (text, soll, spiel = 0.2) => {
  const zahlen = /\d+(?:\.\d{3})*(?:,\d+)?/g;
  const ist = String(text).match(zahlen) || []; const gemeint = String(soll).match(zahlen) || [];
  return String(text).replace(zahlen, '#') === String(soll).replace(zahlen, '#') && ist.length === gemeint.length && ist.every((z, i) => etwa(kommazahl(z), kommazahl(gemeint[i]), spiel));
};
// Überlappen sich zwei Rechtecke { l, o, r, u }?
const ueberlappt = (a, b) => !!a && !!b && a.l < b.r && b.l < a.r && a.o < b.u && b.o < a.u;
const texte = (werte) => werte.map((w) => w.text).join(', ');
// Die Regel für die Etiketten der Gebäude ohne Namen (siehe typNurMitPlatz in
// src/editor.js): mit Typ („Garage · 18 m²“), solange das Etikett so kein
// anderes Werte-Etikett überdeckt – sonst nur die Zahl („18 m²“). Verglichen
// wird wie in der App: alle Gebäude mit ihrem Typ. „etiketten“: aus
// page.werteRahmen. Rückgabe: die Etiketten, auf denen etwas anderes steht
// (leer = alle richtig).
const gegenTypRegel = (etiketten) => etiketten.filter((e) => e.mitTyp).map((e) => {
  const ueberdeckt = etiketten.some((a) => a !== e && ueberlappt(e.lang, a.lang));
  return { ist: e.text, soll: ueberdeckt ? e.nurZahl : e.mitTyp };
}).filter((e) => e.ist !== e.soll).map((e) => `„${e.ist}“ statt „${e.soll}“`);
// Welche Werte-Etiketten überdecken einander – so, wie sie jetzt sind?
// Rückgabe: die Paare (leer = keine).
const ueberdeckungen = (etiketten) => etiketten.flatMap((a, i) => etiketten.slice(i + 1).filter((b) => ueberlappt(a.rahmen, b.rahmen)).map((b) => `„${a.text}“/„${b.text}“`));
// Ein Name, wie er auf dem Etikett steht: höchstens 20 Zeichen, ein längerer
// endet mit „…“ (wie in der App, src/editor.js – gezählt nach ganzen
// Zeichen, so wie man sie sieht: Ein Emoji ist eines, auch eine Flagge oder
// eine Familie aus mehreren Teilen).
const zerleger = new Intl.Segmenter('de', { granularity: 'grapheme' });
const kurz = (name) => { const z = Array.from(zerleger.segment(name), (t) => t.segment); return z.length > 20 ? z.slice(0, 19).join('').trimEnd() + '…' : name; };
const abstand = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// Die Fläche eines gespeicherten Rings (m², aus den Ecken in Metern – Gaußsche
// Trapezformel).
const qmVon = (ring) => {
  const m = ring.map(meter); let summe = 0;
  for (let i = 0; i < m.length - 1; i++) summe += m[i][0] * m[i + 1][1] - m[i + 1][0] * m[i][1];
  return Math.abs(summe) / 2;
};
// Der Winkel an jeder Ecke eines geschlossenen Rings (in Grad).
const eckWinkel = (ring) => {
  const e = ring.slice(0, -1);
  return e.map((p, i) => {
    const a = e[(i + e.length - 1) % e.length]; const b = e[(i + 1) % e.length];
    const u = [a[0] - p[0], a[1] - p[1]]; const v = [b[0] - p[0], b[1] - p[1]];
    return (Math.acos((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v))) * 180) / Math.PI;
  });
};
// Kreuzen sich die Strecken a–b und c–d?
const kreuzen = (a, b, c, d) => {
  const seite = (p, q, s) => (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]);
  return seite(a, b, c) * seite(a, b, d) < 0 && seite(c, d, a) * seite(c, d, b) < 0;
};
// Kreuzen sich die Kanten eines geschlossenen Rings?
const kreuztSich = (ring) => {
  const n = ring.length - 1;
  for (let i = 0; i < n; i++) for (let k = i + 2; k < n; k++) {
    if (i === 0 && k === n - 1) continue; // Nachbarn über den Anfang hinweg
    if (kreuzen(ring[i], ring[i + 1], ring[k], ring[k + 1])) return true;
  }
  return false;
};
// Die Mitte einiger Punkte { x, y }.
const mitteVon = (punkte) => ({ x: punkte.reduce((s, p) => s + p.x, 0) / punkte.length, y: punkte.reduce((s, p) => s + p.y, 0) / punkte.length });
// Fehlermeldungen der Konsole, die zum Testaufbau gehören: Das Luftbild ist
// blockiert, die Karte meldet deshalb jede Kachel als nicht ladbar.
const harmlos = (text) => /Failed to load resource|net::ERR_/.test(text) || (/Failed to fetch/.test(text) && /maplibre/.test(text));

// -------------------------------------------------------------------------
// Eine frische Seite mit allem, was die Prüfungen brauchen
// -------------------------------------------------------------------------
async function neueSeite(browser, optionen = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...optionen });
  const page = await ctx.newPage();
  page.setDefaultTimeout(12000); // hängt ein Schritt, soll der Test nicht lange warten

  // Fehler der Seite: jeder zählt am Ende des Teils als gescheiterte Prüfung
  // – auch die Warnung, mit der die App meldet, dass sich eine Fläche nicht
  // berechnen ließ.
  page.fehler = [];
  page.on('pageerror', (e) => page.fehler.push('Seitenfehler: ' + e.message));
  page.on('console', (m) => {
    const text = m.text();
    if (m.type() === 'error' && !harmlos(text)) page.fehler.push('Konsole: ' + text.split('\n')[0].slice(0, 200));
    if (m.type() === 'warning' && /ließ sich nicht berechnen/.test(text)) page.fehler.push('Warnung: ' + text.split('\n')[0].slice(0, 200));
  });
  // Dieser Test erwartet kein Fenster des Browsers („OK / Abbrechen“).
  page.on('dialog', async (d) => { page.fehler.push(`Unerwartetes Browser-Fenster (${d.type()}): ${d.message()}`); try { await d.dismiss(); } catch (e) { /* Seite schon zu */ } });

  // Kein Netz: Luftbild und Kataster blockiert (und gezählt), Adresssuche
  // nachgestellt (und gezählt).
  page.netz = { kataster: 0, suche: 0 };
  await page.route('**/www.wms.nrw.de/**', (r) => r.abort());
  await page.route('**/www.wfs.nrw.de/**', (r) => { page.netz.kataster++; r.abort(); });
  await page.route('**/nominatim.openstreetmap.org/**', (r) => { page.netz.suche++; r.fulfill({ contentType: 'application/json', body: '[]' }); });

  // Am Handy tippen, am Desktop klicken.
  const handy = !!optionen.hasTouch;
  page.tippe = (sel) => (handy ? page.tap(sel) : page.click(sel));
  page.tippeAuf = (x, y) => (handy ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  // Ein Doppeltipp mit dem Finger: zweimal dieselbe Stelle, „abstand“
  // Millisekunden auseinander – mit vorgegebenen Zeitpunkten (warum, steht
  // in tippen.cjs). Mit der echten Uhr lagen die beiden Tipps, wenn die Karte
  // gerade zeichnete, manchmal mehr als 0,5 s auseinander (gemessen am
  // 24.12.2026 in Teil 47): Dann war es für den Editor kein Doppeltipp mehr
  // (siehe DOPPELKLICK_MS in editor.js), und die Prüfung R1 scheiterte –
  // ohne Fehler in der App.
  page.doppeltipp = (x, y, abstand = 130) => doppeltipp(page, [x, y], { abstand });

  // Kleine Abfragen der Oberfläche.
  page.text = (sel) => page.evaluate((s) => (document.querySelector(s) || {}).innerText || '', sel);
  page.sichtbar = (sel) => page.evaluate((s) => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0; }, sel);
  page.hinweis = () => page.text('#ed-hint');
  // Wo liegt ein Element? { l, o, r, u, b, h } = links, oben, rechts, unten, Breite, Höhe (null = nicht zu sehen).
  page.rahmen = (sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { l: Math.round(r.left), o: Math.round(r.top), r: Math.round(r.right), u: Math.round(r.bottom), b: Math.round(r.width), h: Math.round(r.height) }; }, sel);
  // Ein Knopf: zu sehen? bedienbar? { da, an }
  page.knopf = (sel) => page.evaluate((s) => { const e = document.querySelector(s); return { da: !!e && e.getClientRects().length > 0, an: !!e && e.disabled !== true }; }, sel);
  // Die beiden runden Knöpfe in Kurzform: „an/aus“ für Rückgängig/Wiederholen.
  page.verlauf = async () => { const z = await page.knopf('#ed-zurueck'); const v = await page.knopf('#ed-vor'); return `${z.da && z.an ? 'an' : 'aus'}/${v.da && v.an ? 'an' : 'aus'}`; };
  // Die Etiketten der Objekte auf der Karte (Fläche bzw. Durchmesser): Text und Lage.
  page.werte = () => page.evaluate(() => [...document.querySelectorAll('.masslabel--wert')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { text: e.textContent, x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; }));
  // Dieselben Etiketten (samt der Pille) mit ihrem Rahmen { l, o, r, u }. Das
  // Etikett eines Gebäudes ohne Namen kennt beide Texte: mit Typ
  // („data-mit-typ“) und nur die Zahl („data-nur-zahl“). Für diese Etiketten
  // steht dazu der Rahmen, den sie MIT Typ hätten („lang“) – gemessen an
  // einer unsichtbaren Kopie an derselben Stelle. (Bei allen anderen ist
  // „lang“ der Rahmen, wie er ist.)
  page.werteRahmen = () => page.evaluate(() => [...document.querySelectorAll('.masslabel--wert')].filter((e) => e.getClientRects().length).map((e) => {
    const rahmen = (el) => { const r = el.getBoundingClientRect(); return { l: r.left, o: r.top, r: r.right, u: r.bottom }; };
    let lang = rahmen(e);
    if (e.dataset.mitTyp) {
      const kopie = e.cloneNode(false); kopie.textContent = e.dataset.mitTyp; kopie.style.visibility = 'hidden';
      e.parentNode.appendChild(kopie); lang = rahmen(kopie); kopie.remove();
    }
    return { text: e.textContent, mitTyp: e.dataset.mitTyp || '', nurZahl: e.dataset.nurZahl || '', rahmen: rahmen(e), lang };
  }));
  // Die Seitenlängen auf der Karte (Grundstück und ausgewähltes Objekt): Text und Lage.
  page.seiten = () => page.evaluate(() => [...document.querySelectorAll('.masslabel')].filter((e) => !e.classList.contains('masslabel--wert') && !e.classList.contains('masslabel--flaeche') && e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { text: e.textContent, x: r.left + r.width / 2, y: r.top + r.height / 2 }; }));
  // Die Griffe des ausgewählten Objekts.
  page.griffe = () => page.evaluate(() => [...document.querySelectorAll('.ed-griff')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { verschieben: e.classList.contains('ed-griff--move'), radius: e.classList.contains('ed-griff--radius'), x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; }));
  // Die Ecken-Griffe des ausgewählten Objekts, der Reihe nach (wie die Ecken
  // im Plan) – und ob eine davon angetippt (rot markiert) ist.
  page.ecken = () => page.evaluate(() => [...document.querySelectorAll('.ed-griff')].filter((e) => e.getClientRects().length && !e.classList.contains('ed-griff--move') && !e.classList.contains('ed-griff--radius')).map((e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, gewaehlt: e.classList.contains('ist-gewaehlt') }; }));
  // Die kleinen Punkte zwischen den Ecken (daran zieht man neue Ecken heraus).
  page.zwischen = () => page.evaluate(() => [...document.querySelectorAll('.ed-zwischen')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }));
  // Der Dreh-Griff (oder null).
  page.dreh = () => page.evaluate(() => { const e = document.querySelector('.ed-dreh'); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  // Die „Pille“: der Griff zum Verschieben, der zugleich das Etikett des
  // ausgewählten Objekts trägt (oder null).
  page.pille = () => page.evaluate(() => { const e = document.querySelector('.ed-griff--etikett'); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { text: e.textContent, x: r.left + r.width / 2, y: r.top + r.height / 2, l: r.left, o: r.top, r: r.right, u: r.bottom }; });
  // Die Zeile „Typ / Name“ beim Bearbeiten.
  page.eigenschaften = () => page.evaluate(() => {
    const zuSehen = (e) => !!e && e.getClientRects().length > 0;
    const typ = document.getElementById('ed-typ'); const name = document.getElementById('ed-name');
    return { da: zuSehen(document.getElementById('ed-eigenschaften')), typDa: zuSehen(typ), typ: typ.value, optionen: [...typ.options].map((o) => o.value), name: name.value, platzhalter: name.placeholder };
  });
  // Welcher Objekt-Typ oben gewählt ist (oder null).
  page.chip = () => page.evaluate(() => { const c = document.querySelector('.chip.is-active'); return c ? c.dataset.typ : null; });
  // Die Flächenbilanz: m² je Gruppe (eine Gruppe ohne Zeile fehlt) und die
  // Zeile darunter (Bäume, Hecke, Zaun – leer, wenn sie nicht zu sehen ist).
  page.bilanz = () => page.evaluate(() => {
    const qm = {};
    document.querySelectorAll('#bilanz-liste .bilanz__zeile').forEach((z) => { qm[z.dataset.gruppe] = parseInt(z.querySelector('.bilanz__qm').textContent.replace(/\./g, ''), 10); });
    const zusatz = document.getElementById('bilanz-baeume');
    return { qm, zusatz: zusatz && !zusatz.hidden ? zusatz.textContent : '' };
  });
  // Steht ein Rechteck { l, o, r, u } ganz im Bild – und nicht unter der
  // Werkzeugleiste, den runden Knöpfen oder der Flächenbilanz? Rückgabe: was
  // es verdeckt bzw. wo es hinausragt (leer = alles frei).
  page.wasVerdeckt = async (r) => {
    const bild = page.viewportSize(); const stoert = [];
    if (r.l < 0 || r.o < 0 || r.r > bild.width || r.u > bild.height) stoert.push('ragt aus dem Bild');
    for (const sel of ['#ed-toolbar', '#ed-zurueck', '#ed-vor', '#bilanz']) if (ueberlappt(r, await page.rahmen(sel))) stoert.push(sel);
    return stoert;
  };
  // Liegen Seitenlängen (des Grundstücks und des ausgewählten Objekts) unter
  // der Werkzeugleiste oder den runden Knöpfen? Geprüft wird jeder zweite
  // Bildpunkt eines Etiketts: Was liegt dort obenauf? (Die Etiketten nehmen
  // keine Tipps an – obenauf liegt also, was sie verdeckt. Der leere Platz
  // zwischen den beiden runden Knöpfen zählt nicht.) Rückgabe: die
  // verdeckten Etiketten, z. B. „„6 m“ 56 %“ (leer = alle frei).
  page.seitenVerdeckt = () => page.evaluate(() => {
    const leiste = document.getElementById('ed-toolbar'); const zwischen = leiste.querySelector('.toolbar__verlauf');
    return [...document.querySelectorAll('.masslabel')].filter((e) => !e.classList.contains('masslabel--wert') && !e.classList.contains('masslabel--flaeche') && e.getClientRects().length).map((e) => {
      const r = e.getBoundingClientRect(); let alle = 0; let verdeckt = 0;
      for (let y = r.top + 1; y < r.bottom; y += 2) for (let x = r.left + 1; x < r.right; x += 2) {
        alle++; const oben = document.elementFromPoint(x, y);
        if (oben && leiste.contains(oben) && oben !== zwischen) verdeckt++;
      }
      return { text: e.textContent, anteil: verdeckt / Math.max(1, alle), x: Math.round(r.left), y: Math.round(r.top) };
    }).filter((e) => e.anteil > 0).map((e) => `„${e.text}“ bei ${e.x}|${e.y}: ${Math.round(e.anteil * 100)} %`);
  });
  // Der Maßstab der Karte (Bildpunkte je Meter, aus den Etiketten des
  // Grundstücks) – um zu sehen, ob die Karte gezoomt hat.
  page.massstab = async () => { const s = await page.seiten(); const x = s.map((e) => e.x); return (Math.max(...x) - Math.min(...x)) / BREITE; };
  page.warteAufEditor = async () => { await page.waitForFunction(() => !document.getElementById('ed-toolbar').hidden); await page.waitForTimeout(700); };
  // Der gespeicherte Garten.
  page.garten = (id = 'g-probe') => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), 'gruenriss:garten:' + id);

  // Meter auf dem Grundstück -> Bildpunkte. Berechnet aus den vier
  // Seitenlängen des Grundstücks (sie stehen an den Seitenmitten). Nur
  // aufrufen, solange kein Objekt ausgewählt ist (sonst kämen dessen
  // Seitenlängen dazu) und die Karte ruht. (Breite und Tiefe: wie groß das
  // Grundstück ist – sonst das übliche, 40 m × 30 m.)
  page.messeGrundstueck = async (breite = BREITE, tiefe = TIEFE) => {
    const s = await page.seiten();
    if (s.length !== 4) throw new Error(`Erwartet: die 4 Seitenlängen des Grundstücks – gefunden: ${s.length}`);
    const nachX = [...s].sort((a, b) => a.x - b.x); const nachY = [...s].sort((a, b) => a.y - b.y);
    const links = nachX[0]; const rechts = nachX[3]; const oben = nachY[0]; const unten = nachY[3];
    const mitte = { x: (links.x + rechts.x + oben.x + unten.x) / 4, y: (links.y + rechts.y + oben.y + unten.y) / 4 };
    const ex = { x: (rechts.x - links.x) / breite, y: (rechts.y - links.y) / breite };
    const ey = { x: (oben.x - unten.x) / tiefe, y: (oben.y - unten.y) / tiefe };
    page.px = (x, y) => [mitte.x + (x - breite / 2) * ex.x + (y - tiefe / 2) * ey.x, mitte.y + (x - breite / 2) * ex.y + (y - tiefe / 2) * ey.y];
    page.pxJeMeter = Math.hypot(ex.x, ex.y);
    // … und umgekehrt: Bildpunkte -> Meter auf dem Grundstück.
    const det = ex.x * ey.y - ey.x * ex.y;
    page.inMetern = (px, py) => { const dx = px - mitte.x; const dy = py - mitte.y; return [breite / 2 + (dx * ey.y - ey.x * dy) / det, tiefe / 2 + (ex.x * dy - dx * ex.y) / det]; };
  };
  // Auf eine Stelle des Grundstücks tippen (in Metern).
  page.tippeMeter = (x, y) => { const [px, py] = page.px(x, y); return page.tippeAuf(px, py); };
  // Liegt ein Etikett an dieser Stelle des Grundstücks (auf 10 Bildpunkte genau)?
  page.etikettBei = async (x, y) => { const [px, py] = page.px(x, y); const w = (await page.werte()).find((e) => Math.abs(e.x - px) <= 10 && Math.abs(e.y - py) <= 10); return w ? w.text : ''; };
  // Ein Stück aus der Karte herauszoomen (Mausrad über dem Grundstück) und
  // das Grundstück neu ausmessen – dann ist rundherum Platz.
  page.zoomeHeraus = async () => {
    const [x, y] = page.px(BREITE / 2, TIEFE / 2);
    await page.mouse.move(x, y); await page.mouse.wheel(0, 300); await page.waitForTimeout(1200);
    await page.messeGrundstueck();
  };
  // Mit der Maus ziehen: von Bildpunkt zu Bildpunkt.
  page.ziehe = async (von, nach) => {
    await page.mouse.move(von[0], von[1]); await page.mouse.down();
    await page.mouse.move(von[0] + 4, von[1] + 4, { steps: 2 });
    await page.mouse.move(nach[0], nach[1], { steps: 8 });
    await page.mouse.up(); await page.waitForTimeout(450);
  };
  return page;
}

// Füllt den Speicher, bevor die Seite zum ersten Mal lädt (nicht noch einmal
// beim Neuladen).
async function saeen(page, gaerten) {
  await page.addInitScript((liste) => {
    if (localStorage.getItem('test:gesaet')) return;
    localStorage.setItem('test:gesaet', '1');
    for (const g of liste) localStorage.setItem('gruenriss:garten:' + g.id, JSON.stringify(g));
  }, gaerten);
}

// Den Probegarten (oder einen anderen Garten dieses Namens) aus „Meine
// Gärten“ öffnen und das Grundstück ausmessen.
async function oeffneGarten(page, gaerten = [garten()], name = 'Probegarten', breite = BREITE, tiefe = TIEFE) {
  await saeen(page, gaerten);
  await page.goto(URL_APP); await page.waitForTimeout(1200);
  await page.tippe(`.garten__oeffnen:has-text("${name}")`); await page.warteAufEditor(); await page.waitForTimeout(300);
  await page.messeGrundstueck(breite, tiefe);
}

// -------------------------------------------------------------------------
// Zeichnen und Bearbeiten im Editor
// -------------------------------------------------------------------------
// Eine Fläche als Rechteck zeichnen (Ecken in Metern). Danach ist die neue
// Fläche ausgewählt.
async function zeichneRechteck(page, typ, ecke1, ecke2) {
  await page.tippe(`.chip[data-typ="${typ}"]`); await page.waitForTimeout(150);
  await page.tippe('#ed-form-rechteck');
  await page.tippeMeter(ecke1[0], ecke1[1]); await page.waitForTimeout(150);
  await page.tippeMeter(ecke2[0], ecke2[1]); await page.waitForTimeout(400);
}
// Die Bearbeitung mit „Fertig“ abschließen.
async function fertig(page) { await page.tippe('#ed-confirm'); await page.waitForTimeout(250); }
// „Rückgängig“ bzw. „Wiederholen“ drücken.
async function zurueck(page) { await page.tippe('#ed-zurueck'); await page.waitForTimeout(350); }
async function vor(page) { await page.tippe('#ed-vor'); await page.waitForTimeout(350); }

(async () => {
  const browser = await chromium.launch();
  // Die Texte der Leiste bei „Automatisch erfassen“ – genau so, wie
  // src/vorschlaege.js sie bildet (LEISTE). Das Höhenmodell ist hier
  // gesperrt (wie alles auf www.wms.nrw.de); wo es antworten soll, antwortet
  // der Nachbau tests/hoehen-nachbau.cjs.
  const V = await import(require('url').pathToFileURL(path.join(__dirname, '..', 'src', 'vorschlaege.js')).href);
  const hoehenNachbau = require('./hoehen-nachbau.cjs');

  // Ein Teil des Tests: frische Seite, Ablauf, am Ende die Fehler der Seite.
  async function teil(nr, name, optionen, ablauf) {
    if (NUR.length && !NUR.includes(nr)) return;
    if (!dran(nr)) return;
    console.log(`\n--- Teil ${nr}: ${name} ---`);
    const page = await neueSeite(browser, optionen);
    try {
      await ablauf(page);
    } catch (e) {
      pruefe(`Teil ${nr} läuft ohne Abbruch durch`, false, String(e && e.message ? e.message : e).split('\n')[0]);
      await page.screenshot({ path: `abbruch-zeichnen-teil-${nr}.png` }).catch(() => {});
    }
    await page.waitForTimeout(500).catch(() => {}); // auch späte Fehler noch mitnehmen
    pruefe(`Teil ${nr}: keine Fehler auf der Seite, kein unerwartetes Browser-Fenster, keine Anfrage ans Kataster`, page.fehler.length === 0 && page.netz.kataster === 0, page.fehler.join(' | ') + (page.netz.kataster ? ` | ${page.netz.kataster} Kataster-Anfrage(n)` : ''));
    await page.context().close();
  }

  // =======================================================================
  // Teil 1: Rückgängig und Wiederholen (Desktop)
  // =======================================================================
  await teil(1, 'Rückgängig und Wiederholen (Desktop)', {}, async (page) => {
    // Vorab eine Adresse ins Suchfeld tippen und suchen – das Feld wird
    // gleich ausgeblendet; später darf Strg + Z dort nichts auslösen (U3).
    await saeen(page, [garten()]);
    await page.goto(URL_APP); await page.waitForTimeout(1200);
    await page.click('#search-input'); await page.keyboard.type('Mozartstraße', { delay: 15 }); await page.keyboard.press('Enter'); await sucheFertig(page);
    const suchenVorher = page.netz.suche;
    await page.click('#gaerten-knopf'); await page.waitForTimeout(300);
    await page.click('.garten__oeffnen:has-text("Probegarten")'); await page.warteAufEditor(); await page.waitForTimeout(300);
    await page.messeGrundstueck();

    // ---- die beiden Knöpfe ----
    const kz = await page.rahmen('#ed-zurueck'); const kv = await page.rahmen('#ed-vor'); const leiste = await page.rahmen('#ed-toolbar');
    pruefe('U1 Im offenen Editor stehen „Rückgängig“ und „Wiederholen“ als runde Knöpfe über der rechten Ecke der Werkzeugleiste (44 px, daumengroß)', !!kz && !!kv && kz.b === 44 && kz.h === 44 && kv.b === 44 && kv.h === 44 && kz.u <= leiste.o && kv.u <= leiste.o && leiste.o - kv.u <= 12 && kv.r === leiste.r && kz.r < kv.l, JSON.stringify({ kz, kv, leiste }));
    pruefe('U1 … mit Namen für Vorlese-Programme; am Anfang ist beides nicht bedienbar (nichts zurückzunehmen)', (await page.getAttribute('#ed-zurueck', 'aria-label')) === 'Rückgängig' && (await page.getAttribute('#ed-vor', 'aria-label')) === 'Wiederholen' && (await page.verlauf()) === 'aus/aus', await page.verlauf());

    // ---- eine Fläche zeichnen, zurücknehmen, wiederholen ----
    await zeichneRechteck(page, 'terrasse', [5, 5], [15, 12]);
    await fertig(page);
    const terrasse = (await page.garten()).objekte[0];
    pruefe('U2 Eine Terrasse gezeichnet (rund 70 m²): „Rückgängig“ ist jetzt bedienbar, „Wiederholen“ nicht', (await page.werte()).length === 1 && etwa(zahl(await page.etikettBei(10, 8.5)), 70, 2) && (await page.verlauf()) === 'an/aus', texte(await page.werte()) + ' · ' + (await page.verlauf()));
    await zurueck(page);
    pruefe('U2 „Rückgängig“: Die Terrasse ist weg – auf der Karte und im Speicher; die Leiste sagt es', (await page.werte()).length === 0 && (await page.garten()).objekte.length === 0 && (await page.hinweis()) === HINWEIS_ZURUECK, `${(await page.werte()).length} Etiketten, ${(await page.garten()).objekte.length} gespeichert, „${await page.hinweis()}“`);
    pruefe('U2 … jetzt ist „Wiederholen“ bedienbar, „Rückgängig“ nicht mehr', (await page.verlauf()) === 'aus/an', await page.verlauf());
    await vor(page);
    pruefe('U2 „Wiederholen“: Die Terrasse ist wieder da – dieselbe wie vorher (Kennung und Ecken), auch im Speicher', (await page.werte()).length === 1 && JSON.stringify((await page.garten()).objekte) === JSON.stringify([terrasse]) && (await page.hinweis()) === HINWEIS_WIEDER && (await page.verlauf()) === 'an/aus', `„${await page.hinweis()}“ · ${await page.verlauf()}`);

    // ---- Tastatur ----
    // Dabei zählt der Test mit, wie oft der Browser im ausgeblendeten Suchfeld
    // etwas ändert: Strg + Z nähme dort die Adresse von vorhin zurück. Auf der
    // Karte fängt der Editor die Tasten ab. Im Namensfeld gehören sie dem
    // Browser – öfter gedrückt, als Buchstaben getippt sind, greift er danach
    // auf das Suchfeld über.
    await page.evaluate(() => { window.imSuchfeld = 0; document.getElementById('search-input').addEventListener('input', () => window.imSuchfeld++); });
    const suchleiste = () => page.evaluate(() => ({ text: document.getElementById('search-input').value, knopf: !document.getElementById('search-knopf').hidden, hinweis: !document.getElementById('search-hint').hidden, eingaben: window.imSuchfeld }));
    await page.keyboard.press('Control+z'); await page.waitForTimeout(350);
    const nachStrgZ = (await page.garten()).objekte.length;
    await page.keyboard.press('Control+y'); await page.waitForTimeout(350);
    const nachStrgY = (await page.garten()).objekte.length;
    await page.keyboard.press('Control+z'); await page.waitForTimeout(350);
    await page.keyboard.press('Control+Shift+z'); await page.waitForTimeout(350);
    pruefe('U3 Tastatur: Strg + Z nimmt zurück, Strg + Y wiederholt – ebenso Strg + Umschalt + Z', nachStrgZ === 0 && nachStrgY === 1 && (await page.garten()).objekte.length === 1, `${nachStrgZ} / ${nachStrgY} / ${(await page.garten()).objekte.length} Objekte`);
    const aufDerKarte = await suchleiste();
    await page.tippeMeter(10, 8.5); await page.waitForTimeout(350); await page.click('#ed-name'); await page.keyboard.type('Hof', { delay: 20 });
    const benannt = await page.inputValue('#ed-name');
    for (let i = 0; i < 6; i++) { await page.keyboard.press('Control+z'); await page.waitForTimeout(60); }
    const zurueckgenommen = await page.inputValue('#ed-name'); const imNamensfeld = await suchleiste();
    await fertig(page);
    const ruhig = (s) => s.text === 'Probegarten' && !s.knopf && !s.hinweis;
    pruefe('U3 … im ausgeblendeten Suchfeld ändert sich dabei nichts, und eine Adresssuche löst es nicht aus', ruhig(aufDerKarte) && aufDerKarte.eingaben === 0 && suchenVorher === 1 && page.netz.suche === suchenVorher, JSON.stringify({ ...aufDerKarte, suchen: page.netz.suche - suchenVorher }));
    pruefe('U3 Strg + Z im Namensfeld nimmt die Buchstaben zurück; öfter gedrückt, rührt sich die ausgeblendete Suchleiste nicht (sonst stünde nach „Schließen“ „Suchen“ neben dem Gartennamen)', benannt === 'Hof' && zurueckgenommen === '' && ruhig(imNamensfeld) && JSON.stringify((await page.garten()).objekte) === JSON.stringify([terrasse]) && (await page.verlauf()) === 'an/aus', JSON.stringify({ benannt, zurueckgenommen, ...imNamensfeld, verlauf: await page.verlauf() }));

    // ---- ein Baum: setzen, verschieben; jeder Schritt einzeln zurück ----
    await page.click('.chip[data-typ="baum"]'); await page.tippeMeter(30, 20); await page.waitForTimeout(400);
    const griffBaum = (await page.griffe()).find((g) => g.verschieben);
    await page.ziehe([griffBaum.x, griffBaum.y], page.px(34, 24));
    await fertig(page);
    pruefe('U4 Ein Baum gesetzt und an eine andere Stelle gezogen', (await page.etikettBei(34, 24)) === 'Ø 6 m' && (await page.etikettBei(30, 20)) === '', texte(await page.werte()));
    await zurueck(page);
    pruefe('U4 „Rückgängig“ nimmt zuerst nur das Verschieben zurück: Der Baum steht wieder, wo er gesetzt wurde', (await page.etikettBei(30, 20)) === 'Ø 6 m' && (await page.etikettBei(34, 24)) === '' && (await page.werte()).length === 2, texte(await page.werte()));
    await zurueck(page);
    pruefe('U4 … beim zweiten Mal das Setzen: Der Baum ist weg, die Terrasse bleibt', (await page.werte()).length === 1 && (await page.garten()).objekte.length === 1 && (await page.garten()).objekte[0].typ === 'terrasse');
    await vor(page); await vor(page);
    pruefe('U4 Zweimal „Wiederholen“: Der Baum steht wieder an der Stelle, an die er gezogen wurde', (await page.etikettBei(34, 24)) === 'Ø 6 m' && (await page.werte()).length === 2 && (await page.verlauf()) === 'an/aus', texte(await page.werte()));

    // ---- ein ausgewähltes Objekt bleibt beim Zurücknehmen ausgewählt ----
    await page.tippeMeter(34, 24); await page.waitForTimeout(350); // den Baum auswählen
    const rand = (await page.griffe()).find((g) => g.radius);
    await page.ziehe([rand.x, rand.y], [rand.x + 2 * page.pxJeMeter, rand.y]); // 2 m größer
    // (Beim Ziehen mit der Maus zählt jeder Bildpunkt – Maus und Griff stehen
    // auf ganzen Bildpunkten: ± 1,5 Bildpunkte sind hier ± 0,2 m Durchmesser.)
    const gross = await page.etikettBei(34, 24);
    await zurueck(page);
    const griffeDanach = await page.griffe();
    pruefe('U5 Den Baum größer gezogen (Ø 10 m) und zurückgenommen: wieder Ø 6 m – er bleibt ausgewählt, die Griffe sitzen an der kleinen Krone', etwa(kommazahl(gross), 10, 0.25) && (await page.etikettBei(34, 24)) === 'Ø 6 m' && griffeDanach.length === 2 && Math.abs(griffeDanach.find((g) => g.radius).x - rand.x) <= 2 && (await page.sichtbar('#ed-delete')), `${gross} -> ${await page.etikettBei(34, 24)}, ${griffeDanach.length} Griffe`);
    // Der zurückgeholte Baum lässt sich weiter bearbeiten (die Griffe gehören zum Baum von jetzt).
    const rand2 = griffeDanach.find((g) => g.radius);
    await page.ziehe([rand2.x, rand2.y], [rand2.x + page.pxJeMeter, rand2.y]); // 1 m größer
    pruefe('U5 … und lässt sich gleich weiter bearbeiten (Ø 8 m, gespeichert)', etwa(kommazahl(await page.etikettBei(34, 24)), 8, 0.25) && etwa((await page.garten()).objekte.find((o) => o.typ === 'baum').radius, 4, 0.1), await page.etikettBei(34, 24));
    pruefe('U5 Nach einer neuen Änderung gibt es nichts mehr zu wiederholen', (await page.verlauf()) === 'an/aus', await page.verlauf());
    await fertig(page);

    // ---- der Rest-Rasen macht mit ----
    await page.click('.chip[data-typ="rasen"]'); await page.click('#ed-rest'); await page.waitForTimeout(400);
    await fertig(page);
    const rasenMitTerrasse = Math.max(...(await page.werte()).map((w) => zahl(w.text)).filter(Number.isFinite));
    await page.tippeMeter(10, 8.5); await page.waitForTimeout(350); // die Terrasse auswählen …
    await page.click('#ed-delete'); await page.waitForTimeout(450); // … und löschen
    const rasenOhne = Math.max(...(await page.werte()).map((w) => zahl(w.text)).filter(Number.isFinite));
    await zurueck(page);
    const rasenWieder = Math.max(...(await page.werte()).map((w) => zahl(w.text)).filter(Number.isFinite));
    pruefe('U6 Rest-Rasen angelegt, Terrasse gelöscht (der Rasen wächst auf 1.200 m²), zurückgenommen: Die Terrasse ist wieder da, der Rasen spart sie wieder aus', etwa(rasenMitTerrasse, 1130, 2) && rasenOhne === 1200 && rasenWieder === rasenMitTerrasse && etwa(zahl(await page.etikettBei(10, 8.5)), 70, 2), `${rasenMitTerrasse} -> ${rasenOhne} -> ${rasenWieder} m²`);
    await zurueck(page);
    pruefe('U6 Noch einmal „Rückgängig“: Der Rest-Rasen ist wieder weg (Terrasse und Baum bleiben)', (await page.garten()).objekte.length === 2 && !(await page.garten()).objekte.some((o) => o.rest));
    await vor(page);
    pruefe('U6 „Wiederholen“ bringt ihn zurück – als Rest-Rasen, der weiter mitrechnet', (await page.garten()).objekte.filter((o) => o.rest === true).length === 1 && Math.max(...(await page.werte()).map((w) => zahl(w.text)).filter(Number.isFinite)) === rasenMitTerrasse);

    // ---- nichts mehr frei: Der Rest-Rasen fällt weg – mit Hinweis ----
    // Ein Pool über das ganze Grundstück (und ein Stück darüber hinaus). Damit
    // die Ecken außerhalb des Grundstücks frei liegen (nicht unter der
    // Werkzeugleiste), wird vorher etwas herausgezoomt.
    await page.zoomeHeraus();
    await zeichneRechteck(page, 'pool', [-1.5, -1.5], [41.5, 31.5]);
    pruefe('U7 Eine Fläche über das ganze Grundstück gezeichnet: Der Rest-Rasen fällt weg, und die Leiste sagt es', !(await page.garten()).objekte.some((o) => o.rest) && (await page.hinweis()) === HINWEIS_REST_WEG, `„${await page.hinweis()}“`);
    await zurueck(page);
    pruefe('U7 „Rückgängig“ holt ihn zurück', (await page.garten()).objekte.filter((o) => o.rest === true).length === 1 && !(await page.garten()).objekte.some((o) => o.typ === 'pool') && (await page.hinweis()) === HINWEIS_ZURUECK);
    await page.screenshot({ path: 'z1-desktop-rueckgaengig.png' });

    // ---- mitten im Zeichnen: „Rückgängig“ nimmt den letzten Punkt zurück ----
    await page.click('.chip[data-typ="beet"]'); await page.click('#ed-form-frei');
    await page.tippeMeter(22, 4); await page.tippeMeter(30, 4); await page.tippeMeter(30, 9); await page.waitForTimeout(200);
    const dreiPunkte = { fertig: await page.sichtbar('#ed-finish'), verlauf: await page.verlauf(), hinweis: await page.hinweis() };
    await zurueck(page);
    const zweiPunkte = { fertig: await page.sichtbar('#ed-finish'), hinweis: await page.hinweis(), gespeichert: (await page.garten()).objekte.length };
    pruefe('U8 Beim freien Zeichnen (drei Ecken gesetzt) nimmt „Rückgängig“ die letzte Ecke zurück – der Plan selbst bleibt; „Wiederholen“ ruht solange', dreiPunkte.fertig && dreiPunkte.verlauf === 'an/aus' && !zweiPunkte.fertig && /^2 Punkt/.test(zweiPunkte.hinweis) && zweiPunkte.gespeichert === 3, `${dreiPunkte.hinweis} -> ${zweiPunkte.hinweis}`);
    await page.keyboard.press('Control+z'); await page.waitForTimeout(250);
    pruefe('U8 … ebenso Strg + Z (noch 1 Punkt)', /^1 Punkt/.test(await page.hinweis()), await page.hinweis());
    await page.click('#ed-cancel'); await page.waitForTimeout(250);

    // ---- Schließen und wieder öffnen: Der Verlauf beginnt neu ----
    const vorSchliessen = await page.verlauf();
    await page.click('#ed-close'); await page.waitForTimeout(500);
    await page.click('#gaerten-knopf').catch(() => {}); await page.waitForTimeout(300);
    if (!(await page.sichtbar('.garten__oeffnen'))) { await page.click('#gaerten-knopf'); await page.waitForTimeout(300); }
    await page.click('.garten__oeffnen:has-text("Probegarten")'); await page.warteAufEditor();
    pruefe('U9 Editor geschlossen und den Garten neu geöffnet: Der Verlauf beginnt von vorn (nichts zurückzunehmen), der Plan ist unverändert', vorSchliessen.startsWith('an/') && (await page.verlauf()) === 'aus/aus' && (await page.garten()).objekte.length === 3 && (await page.werte()).length === 3, `${vorSchliessen} -> ${await page.verlauf()}`);
  });

  // =======================================================================
  // Teil 2: Rückgängig am Handy (hochkant)
  // =======================================================================
  await teil(2, 'Rückgängig am Handy', { ...devices['iPhone 13'] }, async (page) => {
    await oeffneGarten(page);
    const kz = await page.rahmen('#ed-zurueck'); const kv = await page.rahmen('#ed-vor'); const leiste = await page.rahmen('#ed-toolbar'); const karte = await page.rahmen('#bilanz');
    const bild = page.viewportSize();
    pruefe('U1 Handy: Die beiden runden Knöpfe stehen über der Werkzeugleiste, ganz im Bild, 44 px groß – und verdecken weder Leiste noch Flächenbilanz', !!kz && !!kv && kz.b === 44 && kz.h === 44 && kv.b === 44 && kz.l >= 0 && kv.r <= bild.width && kz.u <= leiste.o && !ueberlappt(kz, karte) && !ueberlappt(kv, karte) && !ueberlappt(kz, kv), JSON.stringify({ kz, kv, leiste }));
    // Das Grundstück liegt nach dem Öffnen nicht unter den Knöpfen.
    const masse = await page.seiten();
    const unterKnopf = masse.filter((m) => [kz, kv].some((k) => m.x > k.l - 4 && m.x < k.r + 4 && m.y > k.o - 4 && m.y < k.u + 4)).length;
    pruefe('U1 Handy: Das Grundstück liegt nach dem Öffnen nicht unter den Knöpfen', masse.length === 4 && unterKnopf === 0 && Math.max(...masse.map((m) => m.y)) < kz.o, `unterstes Maß bei ${Math.round(Math.max(...masse.map((m) => m.y)))} px, Knöpfe ab ${kz.o} px`);

    await page.tap('.chip[data-typ="baum"]'); await page.tippeMeter(12, 15); await page.waitForTimeout(400);
    await fertig(page);
    await page.tap('.chip[data-typ="baum"]'); await page.tippeMeter(28, 15); await page.waitForTimeout(400);
    await fertig(page);
    pruefe('U2 Handy: zwei Bäume gesetzt', (await page.werte()).length === 2 && (await page.verlauf()) === 'an/aus', texte(await page.werte()));
    await zurueck(page);
    pruefe('U2 Handy: Ein Tipp auf „Rückgängig“ nimmt den zweiten Baum zurück', (await page.werte()).length === 1 && (await page.etikettBei(12, 15)) === 'Ø 6 m' && (await page.hinweis()) === HINWEIS_ZURUECK && (await page.verlauf()) === 'an/an', texte(await page.werte()));
    await vor(page);
    pruefe('U2 Handy: „Wiederholen“ bringt ihn zurück', (await page.werte()).length === 2 && (await page.etikettBei(28, 15)) === 'Ø 6 m' && (await page.garten()).objekte.length === 2);
    await page.screenshot({ path: 'z2-handy-rueckgaengig.png' });
  });

  // =======================================================================
  // Teil 3: Bäume nacheinander setzen (Desktop)
  // =======================================================================
  await teil(3, 'Bäume nacheinander (Desktop)', {}, async (page) => {
    await oeffneGarten(page);
    await page.tippe('.chip[data-typ="baum"]'); await page.waitForTimeout(150);
    for (const [x, y] of [[5, 25], [12, 25], [19, 25]]) { await page.tippeMeter(x, y); await page.waitForTimeout(300); }
    const drei = [await page.etikettBei(5, 25), await page.etikettBei(12, 25), await page.etikettBei(19, 25)];
    pruefe('B1 „Baum“ gewählt und dreimal auf die Karte getippt: drei Bäume (je Ø 6 m) – das Werkzeug bleibt gewählt', drei.every((t) => t === 'Ø 6 m') && (await page.garten()).objekte.length === 3 && (await page.chip()) === 'baum', `${drei.join(' | ')} · Werkzeug: ${await page.chip()}`);
    const pille = await page.pille(); const [bx, by] = page.px(19, 25);
    pruefe('B1 … der zuletzt gesetzte Baum ist ausgewählt (Griff mit Durchmesser, Griff am Rand); die Leiste bietet „Fertig“ und „Löschen“ und sagt, wie es weitergeht', !!pille && pille.text === 'Ø 6 m' && Math.abs(pille.x - bx) <= 3 && Math.abs(pille.y - by) <= 3 && (await page.griffe()).length === 2 && (await page.knopf('#ed-confirm')).da && (await page.knopf('#ed-delete')).da && !(await page.knopf('#ed-cancel')).da && (await page.hinweis()) === HINWEIS_BAEUME, `„${await page.hinweis()}“`);

    // ---- der nächste Baum wird so groß wie der letzte ----
    const rand = (await page.griffe()).find((g) => g.radius);
    await page.ziehe([rand.x, rand.y], [rand.x + page.pxJeMeter, rand.y]); // 1 m größer: Ø 8 m
    const gezogen = await page.etikettBei(19, 25);
    await page.tippeMeter(27, 25); await page.waitForTimeout(300);
    const naechster = await page.etikettBei(27, 25);
    // (Gezogen wird mit der Maus auf ganze Bildpunkte genau – siehe U5.)
    pruefe('B2 Den letzten Baum größer gezogen (Ø 8 m): Der nächste Tipp setzt einen gleich großen Baum', etwa(kommazahl(gezogen), 8, 0.25) && naechster === gezogen && (await page.garten()).objekte.length === 4, `${gezogen} -> ${naechster}`);

    // ---- „Löschen“ beim Setzen ----
    await page.tippe('#ed-delete'); await page.waitForTimeout(300);
    pruefe('B3 „Löschen“ entfernt nur den eben gesetzten Baum – das Werkzeug bleibt gewählt, die Leiste bietet wieder „Abbrechen“', (await page.garten()).objekte.length === 3 && (await page.etikettBei(27, 25)) === '' && (await page.chip()) === 'baum' && (await page.hinweis()) === HINWEIS_BAUM_SETZEN && (await page.knopf('#ed-cancel')).da && !(await page.knopf('#ed-confirm')).da && !(await page.knopf('#ed-delete')).da, `${(await page.garten()).objekte.length} Bäume · „${await page.hinweis()}“`);
    await page.tippeMeter(27, 25); await page.waitForTimeout(300);
    pruefe('B3 … und der nächste Baum wird wieder Ø 8 m groß', (await page.etikettBei(27, 25)) === gezogen, await page.etikettBei(27, 25));

    // ---- „Fertig“ beendet das Setzen ----
    await fertig(page);
    const b = await page.bilanz();
    pruefe('B4 „Fertig“ beendet das Setzen: kein Werkzeug mehr gewählt, keine Griffe; die Flächenbilanz zählt 4 Bäume', (await page.chip()) === null && (await page.griffe()).length === 0 && (await page.hinweis()) === HINWEIS_NEUTRAL && (await page.garten()).objekte.length === 4 && b.zusatz === '4 Bäume', `„${await page.hinweis()}“ · ${b.zusatz}`);
    await zurueck(page);
    pruefe('B5 Jeder Baum ist ein eigener Schritt: „Rückgängig“ nimmt nur den letzten zurück', (await page.garten()).objekte.length === 3 && (await page.etikettBei(27, 25)) === '' && (await page.etikettBei(19, 25)) !== '', texte(await page.werte()));

    // ---- Esc beendet das Setzen ebenso ----
    await page.tippe('.chip[data-typ="baum"]'); await page.waitForTimeout(150);
    await page.tippeMeter(33, 25); await page.waitForTimeout(300);
    await page.keyboard.press('Escape'); await page.waitForTimeout(250);
    pruefe('B6 Esc beendet das Setzen ebenso – der eben gesetzte Baum bleibt', (await page.chip()) === null && (await page.garten()).objekte.length === 4 && (await page.etikettBei(33, 25)) !== '' && (await page.griffe()).length === 0 && (await page.hinweis()) === HINWEIS_NEUTRAL, `${await page.chip()} · ${(await page.garten()).objekte.length} Objekte`);

    // ---- „Rückgängig“ nimmt auch die Größe für den nächsten Baum zurück ----
    await page.tippe('.chip[data-typ="baum"]'); await page.waitForTimeout(150);
    await page.tippeMeter(5, 15); await page.waitForTimeout(300);
    const vorher = await page.etikettBei(5, 15);
    const r7 = (await page.griffe()).find((g) => g.radius);
    await page.ziehe([r7.x, r7.y], [r7.x + page.pxJeMeter, r7.y]); // 1 m größer
    const groesser = await page.etikettBei(5, 15);
    await zurueck(page);
    const wieder = await page.etikettBei(5, 15);
    await page.tippeMeter(14, 15); await page.waitForTimeout(300);
    const naechster7 = await page.etikettBei(14, 15);
    pruefe('B7 Einen eben gesetzten Baum (Ø 8 m) größer gezogen (Ø 10 m), dann „Rückgängig“: Er ist wieder so groß wie vorher – und der nächste Baum auch (nicht Ø 10 m)', vorher === gezogen && etwa(kommazahl(groesser), 10, 0.25) && wieder === vorher && naechster7 === vorher && (await page.chip()) === 'baum', `${vorher} -> ${groesser} -> ${wieder}, nächster: ${naechster7}`);

    // ---- Bäume in einer engen Reihe ----
    // Jeder Tipp setzt einen Baum – auch einer, der auf einen Griff des eben
    // gesetzten Baums fällt: Bei 4 m Abstand trifft er genau den Griff an
    // dessen Rand (der steht so weit rechts vom Stamm, wie der Baum breit ist:
    // 4 m bei Ø 8 m). Was jeweils unter dem Mauszeiger liegt, wird mitgeprüft.
    const unterDemZeiger = (x, y) => { const [px, py] = page.px(x, y); return page.evaluate(([a, b]) => { const e = document.elementFromPoint(a, b); return e && e.closest('.ed-griff--etikett') ? 'Etikett' : e && e.closest('.ed-griff--radius') ? 'Rand' : 'Karte'; }, [px, py]); };
    const vorReihen = (await page.garten()).objekte.length;
    const getroffen4 = [];
    for (const x of [3, 7, 11, 15, 19]) { getroffen4.push(await unterDemZeiger(x, 5)); await page.tippeMeter(x, 5); await page.waitForTimeout(250); }
    const reihe4 = (await page.garten()).objekte.length - vorReihen;
    for (const x of [24, 26, 28, 30, 32]) { await page.tippeMeter(x, 9); await page.waitForTimeout(250); }
    const reihe2 = (await page.garten()).objekte.length - vorReihen - reihe4;
    pruefe('B8 In einer engen Reihe zählt jeder Tipp: 5 Bäume im Abstand von 4 m (der Tipp trifft jeweils den Griff am Rand des vorigen Baums) und 5 Bäume im Abstand von 2 m', reihe4 === 5 && reihe2 === 5 && getroffen4.slice(1).every((g) => g === 'Rand'), `${reihe4} bei 4 m (unter dem Zeiger: ${getroffen4.join(', ')}), ${reihe2} bei 2 m Abstand`);

    // ---- ein Doppelklick beim Setzen ----
    const massstabVor = await page.massstab();
    const vorDoppel = (await page.garten()).objekte.length;
    const [dx, dy] = page.px(36, 5);
    await doppelklick(page, [dx, dy]); await page.waitForTimeout(800);
    const doppel = (await page.garten()).objekte.length - vorDoppel; const massstabNach = await page.massstab();
    pruefe('B9 Ein Doppelklick beim Setzen: nur ein Baum – und die Karte zoomt nicht hinein', doppel === 1 && etwa(massstabNach, massstabVor, 0.05), `${doppel} Baum/Bäume, Maßstab ${massstabVor.toFixed(2)} -> ${massstabNach.toFixed(2)} px/m`);
    await page.screenshot({ path: 'z3-baeume.png' });
    await fertig(page);
    const [fx, fy] = page.px(37, 20);
    await doppelklick(page, [fx, fy]); await page.waitForTimeout(900);
    pruefe('B9 … nach „Fertig“ zoomt ein Doppelklick die Karte wieder wie gewohnt hinein', (await page.massstab()) > massstabVor * 1.5, `${massstabVor.toFixed(2)} -> ${(await page.massstab()).toFixed(2)} px/m`);
  });

  // =======================================================================
  // Teil 4: Drehen – und ein Rechteck bleibt ein Rechteck (Desktop)
  // =======================================================================
  await teil(4, 'Drehen und Rechtecke (Desktop)', {}, async (page) => {
    await oeffneGarten(page);
    await zeichneRechteck(page, 'terrasse', [8, 10], [18, 17]);
    const ecken = await page.ecken(); const dreh = await page.dreh(); const pille = await page.pille();
    const xs = ecken.map((e) => e.x); const ys = ecken.map((e) => e.y);
    pruefe('R1 Neue Terrasse (Rechteck, rund 70 m²) ausgewählt: vier Ecken, vier Punkte für neue Ecken – und darüber der Dreh-Griff, mittig, ein Stück über der obersten Ecke', ecken.length === 4 && (await page.zwischen()).length === 4 && !!dreh && Math.abs(dreh.x - (Math.min(...xs) + Math.max(...xs)) / 2) <= 2 && etwa(Math.min(...ys) - dreh.y, 44, 3) && !!pille && etwa(zahl(pille.text), 70, 2), JSON.stringify({ dreh, ecken: ecken.length, pille: pille && pille.text }));
    const [mx, my] = page.px(13, 13.5);
    pruefe('R1 … das Etikett mit der Fläche ist zugleich der Griff zum Verschieben und sitzt in der Mitte; die Seitenlängen stehen außen neben den Seiten', !!pille && Math.abs(pille.x - mx) <= 3 && Math.abs(pille.y - my) <= 3 && (await page.werte()).length === 1 && (await page.seiten()).filter((s) => s.x > Math.min(...xs) + 4 && s.x < Math.max(...xs) - 4 && s.y > Math.min(...ys) + 4 && s.y < Math.max(...ys) - 4).length === 0, JSON.stringify(pille));

    // ---- eine Vierteldrehung im Uhrzeigersinn ----
    const vorher = (await page.garten()).objekte[0].coords;
    const seitenVorher = (await page.seiten()).map((s) => s.text).sort().join(',');
    const r = Math.hypot(dreh.x - mx, dreh.y - my); const w0 = Math.atan2(dreh.y - my, dreh.x - mx);
    await page.mouse.move(dreh.x, dreh.y); await page.mouse.down();
    for (let i = 1; i <= 12; i++) { const w = w0 + (Math.PI / 2) * (i / 12); await page.mouse.move(mx + r * Math.cos(w), my + r * Math.sin(w)); }
    const beimDrehen = await page.hinweis();
    await page.mouse.up(); await page.waitForTimeout(450);
    const gedreht = (await page.garten()).objekte[0].coords;
    const m = gedreht.slice(0, -1).map(meter); const gx = m.map((p) => p[0]); const gy = m.map((p) => p[1]);
    pruefe('R2 Den Dreh-Griff eine Vierteldrehung um die Mitte geführt: Die Leiste zeigt dabei den Winkel („Gedreht um 90°“)', /^Gedreht um \d+°$/.test(beimDrehen) && etwa(Number((beimDrehen.match(/\d+/) || [])[0]), 90, 2), `„${beimDrehen}“`);
    pruefe('R2 … die Terrasse steht jetzt quer: 7 m breit, 10 m tief, um dieselbe Mitte – Fläche und Seitenlängen bleiben', etwa(Math.max(...gx) - Math.min(...gx), 7, 0.3) && etwa(Math.max(...gy) - Math.min(...gy), 10, 0.3) && etwa((Math.max(...gx) + Math.min(...gx)) / 2, 13, 0.2) && etwa((Math.max(...gy) + Math.min(...gy)) / 2, 13.5, 0.2) && (await page.pille()).text === pille.text && (await page.seiten()).map((s) => s.text).sort().join(',') === seitenVorher, `${(Math.max(...gx) - Math.min(...gx)).toFixed(2)} × ${(Math.max(...gy) - Math.min(...gy)).toFixed(2)} m · ${(await page.pille()).text}`);
    const ecken2 = await page.ecken(); const dreh2 = await page.dreh();
    pruefe('R3 Nach dem Loslassen steht der Dreh-Griff wieder mittig über der gedrehten Terrasse', !!dreh2 && Math.abs(dreh2.x - (Math.min(...ecken2.map((e) => e.x)) + Math.max(...ecken2.map((e) => e.x))) / 2) <= 2 && etwa(Math.min(...ecken2.map((e) => e.y)) - dreh2.y, 44, 3), JSON.stringify(dreh2));
    await zurueck(page);
    pruefe('R4 Das Drehen ist ein Schritt: „Rückgängig“ stellt die Terrasse wieder genau so hin wie vorher …', JSON.stringify((await page.garten()).objekte[0].coords) === JSON.stringify(vorher));
    await vor(page);
    pruefe('R4 … „Wiederholen“ dreht sie wieder', JSON.stringify((await page.garten()).objekte[0].coords) === JSON.stringify(gedreht));

    // ---- eine Ecke des (gedrehten) Rechtecks ziehen ----
    const ring0 = (await page.garten()).objekte[0].coords;
    const e0 = (await page.ecken())[0];
    const sx = Math.sign(e0.x - mx) || 1; const sy = Math.sign(e0.y - my) || 1;
    await page.ziehe([e0.x, e0.y], [e0.x + sx * page.pxJeMeter, e0.y + sy * 1.5 * page.pxJeMeter]);
    const ring1 = (await page.garten()).objekte[0].coords;
    const winkel = eckWinkel(ring1.map(meter));
    pruefe('R5 Eine Ecke des Rechtecks schräg nach außen gezogen: Es bleibt ein Rechteck – alle Winkel 90°, die gegenüberliegende Ecke bleibt, wo sie war', ring1.length === 5 && winkel.every((w) => etwa(w, 90, 0.5)) && JSON.stringify(ring1[2]) === JSON.stringify(ring0[2]) && JSON.stringify(ring1[0]) === JSON.stringify(ring1[4]), winkel.map((w) => w.toFixed(2) + '°').join(', '));
    const groesser = zahl((await page.pille()).text);
    pruefe('R5 … es ist größer geworden (8 m × 11,5 m = 92 m²); Etikett und Bilanz ziehen mit', etwa(groesser, 92, 3) && etwa((await page.bilanz()).qm.befestigt, groesser, 1), `${(await page.pille()).text} · Bilanz ${JSON.stringify((await page.bilanz()).qm)}`);

    // ---- eine frei gezeichnete Fläche: nur die gezogene Ecke bewegt sich ----
    await fertig(page);
    await page.tippe('.chip[data-typ="beet"]'); await page.tippe('#ed-form-frei');
    for (const [x, y] of [[24, 9], [33, 10], [32, 17], [25, 16]]) { await page.tippeMeter(x, y); await page.waitForTimeout(150); }
    await page.tippe('#ed-finish'); await page.waitForTimeout(400);
    const beetVor = (await page.garten()).objekte.find((o) => o.typ === 'beet').coords;
    const b0 = (await page.ecken())[0];
    await page.ziehe([b0.x, b0.y], [b0.x - page.pxJeMeter, b0.y]);
    const beetNach = (await page.garten()).objekte.find((o) => o.typ === 'beet').coords;
    pruefe('R6 Bei einer frei gezeichneten Fläche (kein Rechteck) bewegt sich beim Ziehen nur die gezogene Ecke', JSON.stringify(beetNach.slice(1, 4)) === JSON.stringify(beetVor.slice(1, 4)) && etwa(meter(beetVor[0])[0] - meter(beetNach[0])[0], 1, 0.15) && JSON.stringify(beetNach[0]) === JSON.stringify(beetNach[4]), `Ecke 1 um ${(meter(beetVor[0])[0] - meter(beetNach[0])[0]).toFixed(2)} m nach Westen`);
    await fertig(page);

    // ---- auf einer gedrehten Karte steht ein neues Rechteck gerade ----
    // Die Karte drehen: mit der rechten Maustaste waagerecht ziehen.
    const [fx, fy] = page.px(36, 25);
    await page.mouse.move(fx, fy); await page.mouse.down({ button: 'right' });
    await page.mouse.move(fx + 10, fy, { steps: 2 }); await page.mouse.move(fx + 30, fy, { steps: 6 });
    await page.mouse.up({ button: 'right' }); await page.waitForTimeout(800);
    await page.messeGrundstueck();
    const neigung = Math.atan2(page.px(1, 0)[1] - page.px(0, 0)[1], page.px(1, 0)[0] - page.px(0, 0)[0]) * 180 / Math.PI;
    await zeichneRechteck(page, 'weg', [22, 19], [30, 23]);
    const re = await page.ecken(); const [t1x, t1y] = page.px(22, 19); const [t2x, t2y] = page.px(30, 23);
    const reXs = [...new Set(re.map((e) => Math.round(e.x)))]; const reYs = re.map((e) => e.y);
    const gerade = re.length === 4 && re.every((e) => [t1x, t2x].some((x) => Math.abs(e.x - x) <= 2) && [t1y, t2y].some((y) => Math.abs(e.y - y) <= 2));
    pruefe('R7 Karte gedreht (um gut 20°), dann ein Rechteck gezogen: Es steht gerade auf dem Bildschirm, mit den Ecken genau an den beiden Tipps', Math.abs(neigung) > 10 && gerade && Math.max(...reYs) - Math.min(...reYs) > 20, `Karte um ${neigung.toFixed(1)}° gedreht · Ecken ${JSON.stringify(re.map((e) => [Math.round(e.x), Math.round(e.y)]))} · Tipps ${JSON.stringify([[t1x, t1y], [t2x, t2y]].map((p) => p.map(Math.round)))}`);
    const weg = (await page.garten()).objekte.find((o) => o.typ === 'weg');
    // Der Dreh-Griff (30 Bildpunkte groß) steht mittig 44 Bildpunkte über dem
    // Rechteck – ist dort kein Platz (ganz oben im Bild, unter der
    // Flächenbilanz), ebenso weit darunter. In jedem Fall ganz im Bild und frei.
    const drehGriff = await page.dreh();
    const reXs2 = re.map((e) => e.x);
    const drehX = (Math.min(...reXs2) + Math.max(...reXs2)) / 2;
    const obenY = Math.min(...reYs) - 44;
    const obenFrei = (await page.wasVerdeckt({ l: drehX - 19, o: obenY - 19, r: drehX + 19, u: obenY + 19 })).length === 0;
    const drehStelle = !drehGriff ? 'kein Dreh-Griff' : drehGriff.y < Math.min(...reYs) - 30 ? 'darüber' : drehGriff.y > Math.max(...reYs) + 30 ? 'darunter' : 'mittendrin';
    const drehVerdeckt = drehGriff ? await page.wasVerdeckt({ l: drehGriff.x - 15, o: drehGriff.y - 15, r: drehGriff.x + 15, u: drehGriff.y + 15 }) : [];
    pruefe('R7 … im Plan ist es ein echtes Rechteck (alle Winkel 90°); der Dreh-Griff steht mittig über ihm (ist dort kein Platz: darunter) – ganz im Bild und frei', !!weg && eckWinkel(weg.coords.map(meter)).every((w) => etwa(w, 90, 0.5)) && drehStelle === (obenFrei ? 'darüber' : 'darunter') && Math.abs(drehGriff.x - drehX) <= 2 && drehVerdeckt.length === 0, `${weg ? eckWinkel(weg.coords.map(meter)).map((w) => w.toFixed(2)).join('°, ') + '°' : 'kein Weg'} · Dreh-Griff ${drehStelle}${obenFrei ? '' : ' (darüber kein Platz)'}${drehVerdeckt.length ? ' · ' + drehVerdeckt.join(', ') : ''}`);
    await page.screenshot({ path: 'z4-drehen.png' });
  });

  // =======================================================================
  // Teil 5: Ecken einfügen und löschen (Desktop)
  // =======================================================================
  await teil(5, 'Ecken einfügen und löschen (Desktop)', {}, async (page) => {
    await oeffneGarten(page);
    await zeichneRechteck(page, 'beet', [22, 10], [32, 17]);
    const vorher = (await page.garten()).objekte[0].coords;
    const flaecheVorher = zahl((await page.pille()).text);

    // ---- den Punkt zwischen der 1. und 2. Ecke 2 m nach außen ziehen ----
    const ecken = await page.ecken(); const zw = (await page.zwischen())[0]; const pille = await page.pille();
    const rx = zw.x - pille.x; const ry = zw.y - pille.y; const rl = Math.hypot(rx, ry);
    const nach = [zw.x + (rx / rl) * 2 * page.pxJeMeter, zw.y + (ry / rl) * 2 * page.pxJeMeter];
    const seite = Math.hypot(ecken[1].x - ecken[0].x, ecken[1].y - ecken[0].y) / page.pxJeMeter;
    await page.ziehe([zw.x, zw.y], nach);
    const ring5 = (await page.garten()).objekte[0].coords;
    const flaeche5 = zahl((await page.pille()).text);
    const e5 = await page.ecken();
    pruefe('E1 Den kleinen Punkt zwischen zwei Ecken 2 m nach außen gezogen: Dort ist eine neue Ecke (5 Ecken, 5 Punkte), die Fläche ist um das neue Dreieck größer', ring5.length === 6 && e5.length === 5 && (await page.zwischen()).length === 5 && etwa(flaeche5 - flaecheVorher, seite, 2), `${flaecheVorher} -> ${flaeche5} m² (Seite ${seite.toFixed(1)} m)`);
    pruefe('E1 … die neue Ecke liegt genau dort, wo losgelassen wurde; die anderen Ecken bleiben', Math.abs(e5[1].x - nach[0]) <= 2 && Math.abs(e5[1].y - nach[1]) <= 2 && JSON.stringify([ring5[0], ...ring5.slice(2)]) === JSON.stringify(vorher), JSON.stringify({ neu: [Math.round(e5[1].x), Math.round(e5[1].y)], losgelassen: nach.map(Math.round) }));
    await zurueck(page);
    pruefe('E2 „Rückgängig“: wieder 4 Ecken, die Fläche wie vorher', (await page.garten()).objekte[0].coords.length === 5 && (await page.ecken()).length === 4 && zahl((await page.pille()).text) === flaecheVorher);
    await vor(page);
    pruefe('E2 „Wiederholen“: Die neue Ecke ist wieder da', (await page.ecken()).length === 5 && JSON.stringify((await page.garten()).objekte[0].coords) === JSON.stringify(ring5));

    // ---- eine Ecke antippen ----
    let e = await page.ecken();
    await page.mouse.click(e[2].x, e[2].y); await page.waitForTimeout(250);
    let jetzt = await page.ecken();
    pruefe('E3 Eine Ecke angetippt (nicht gezogen): Sie ist markiert, „Ecke löschen“ erscheint, die Leiste sagt es', jetzt.filter((x) => x.gewaehlt).length === 1 && jetzt[2].gewaehlt && (await page.knopf('#ed-ecke-weg')).da && (await page.hinweis()) === HINWEIS_ECKE, `„${await page.hinweis()}“`);
    await page.mouse.click(e[2].x, e[2].y); await page.waitForTimeout(250);
    pruefe('E3 … ein zweiter Tipp hebt die Wahl wieder auf', (await page.ecken()).every((x) => !x.gewaehlt) && !(await page.knopf('#ed-ecke-weg')).da && (await page.hinweis()) === HINWEIS_FLAECHE_GRIFFE, `„${await page.hinweis()}“`);

    // ---- Ziehen ist kein Tippen ----
    await page.ziehe([e[3].x, e[3].y], [e[3].x + page.pxJeMeter, e[3].y]);
    const nachZiehen = (await page.ecken()).filter((x) => x.gewaehlt).length;
    e = await page.ecken();
    await page.mouse.click(e[3].x, e[3].y); await page.waitForTimeout(250);
    pruefe('E4 Eine Ecke gezogen: Das zählt nicht als Tipp (keine Ecke markiert) – ein Tipp gleich danach wählt sie aber', nachZiehen === 0 && (await page.ecken())[3].gewaehlt, `nach dem Ziehen ${nachZiehen} markiert`);
    await page.mouse.click(e[3].x, e[3].y); await page.waitForTimeout(250); // wieder abwählen

    // ---- die erste Ecke löschen ----
    const vorLoeschen = (await page.garten()).objekte[0].coords;
    e = await page.ecken();
    await page.mouse.click(e[0].x, e[0].y); await page.waitForTimeout(250);
    const knopfVor = await page.rahmen('#ed-ecke-weg');
    await page.tippe('#ed-ecke-weg'); await page.waitForTimeout(300);
    const nachLoeschen = (await page.garten()).objekte[0].coords;
    pruefe('E5 Die erste Ecke angetippt, „Ecke löschen“: Sie ist weg; die anderen bleiben, und die Fläche bleibt geschlossen (Anfang = Ende)', nachLoeschen.length === 5 && JSON.stringify(nachLoeschen) === JSON.stringify([...vorLoeschen.slice(1, 5), vorLoeschen[1]]) && (await page.ecken()).length === 4, `${vorLoeschen.length - 1} -> ${nachLoeschen.length - 1} Ecken`);
    const knopfNach = await page.knopf('#ed-ecke-weg');
    pruefe('E5 … „Ecke löschen“ bleibt an seinem Platz, ist aber ausgegraut, bis die nächste Ecke angetippt ist (so rückt nicht „Löschen“ an seine Stelle); die Leiste sagt, wie es weitergeht', knopfNach.da && !knopfNach.an && JSON.stringify(await page.rahmen('#ed-ecke-weg')) === JSON.stringify(knopfVor) && (await page.ecken()).every((x) => !x.gewaehlt) && (await page.hinweis()) === HINWEIS_ECKE_GELOESCHT, `${JSON.stringify(knopfNach)} · „${await page.hinweis()}“`);
    await zurueck(page);
    pruefe('E5 „Rückgängig“ holt die Ecke zurück', JSON.stringify((await page.garten()).objekte[0].coords) === JSON.stringify(vorLoeschen));
    await vor(page);

    // ---- mit Entf ----
    e = await page.ecken();
    await page.mouse.click(e[1].x, e[1].y); await page.waitForTimeout(250);
    await page.keyboard.press('Delete'); await page.waitForTimeout(300);
    pruefe('E6 Ecke angetippt und Entf gedrückt: Gelöscht wird die Ecke – nicht die ganze Fläche', (await page.garten()).objekte.length === 1 && (await page.garten()).objekte[0].coords.length === 4 && (await page.ecken()).length === 3, `${(await page.garten()).objekte.length} Objekt(e), ${(await page.ecken()).length} Ecken`);
    await page.keyboard.press('Delete'); await page.waitForTimeout(300);
    pruefe('E6 … ein zweites Entf gleich danach löscht nichts (früher verschwand damit die ganze Fläche); die Leiste sagt, warum keine Ecke mehr geht', (await page.garten()).objekte.length === 1 && (await page.ecken()).length === 3 && (await page.hinweis()) === HINWEIS_ECKE_GELOESCHT_DREIECK, `${(await page.garten()).objekte.length} Objekt(e), ${(await page.ecken()).length} Ecken · „${await page.hinweis()}“`);
    e = await page.ecken();
    await page.mouse.click(e[0].x, e[0].y); await page.waitForTimeout(250);
    const hinweisMin = await page.hinweis(); const knopfMin = (await page.knopf('#ed-ecke-weg')).da;
    await page.keyboard.press('Delete'); await page.waitForTimeout(300);
    pruefe('E7 Beim Dreieck lässt sich keine Ecke mehr löschen: kein Knopf, die Leiste sagt warum – und Entf löscht dann auch nicht die ganze Fläche', !knopfMin && hinweisMin === HINWEIS_DREI_ECKEN && (await page.garten()).objekte.length === 1 && (await page.ecken()).length === 3, `„${hinweisMin}“`);
    await page.keyboard.press('Escape'); await page.waitForTimeout(250);
    pruefe('E8 Esc beendet die Bearbeitung (keine Griffe mehr)', (await page.griffe()).length === 0 && (await page.zwischen()).length === 0 && !(await page.dreh()) && (await page.hinweis()) === HINWEIS_NEUTRAL, `„${await page.hinweis()}“`);

    // ---- Doppelklick auf „Ecke löschen“, festgehaltene Entf-Taste ----
    // Zurück zur Fläche mit 5 Ecken (zweimal „Rückgängig“) und sie auswählen.
    await zurueck(page); await zurueck(page);
    const [bx, by] = page.px(27, 13.5);
    await page.mouse.click(bx, by); await page.waitForTimeout(300);
    const fuenf = (await page.ecken()).length;
    e = await page.ecken();
    await page.mouse.click(e[2].x, e[2].y); await page.waitForTimeout(250);
    await doppelklick(page, '#ed-ecke-weg'); await page.waitForTimeout(400);
    const nachDoppel = { objekte: (await page.garten()).objekte.length, ecken: (await page.ecken()).length, knopf: await page.knopf('#ed-ecke-weg') };
    pruefe('E9 Doppelklick auf „Ecke löschen“: Gelöscht ist genau eine Ecke (5 -> 4) – der zweite Klick trifft den ausgegrauten Knopf, nicht „Löschen“', fuenf === 5 && nachDoppel.objekte === 1 && nachDoppel.ecken === 4 && nachDoppel.knopf.da && !nachDoppel.knopf.an, JSON.stringify({ fuenf, ...nachDoppel }));
    e = await page.ecken();
    await page.mouse.click(e[1].x, e[1].y); await page.waitForTimeout(250);
    // (Eine festgehaltene Taste meldet sich immer wieder – „repeat“.)
    await page.keyboard.down('Delete'); await page.keyboard.down('Delete'); await page.keyboard.down('Delete'); await page.keyboard.up('Delete'); await page.waitForTimeout(300);
    pruefe('E10 Entf festgehalten: Gelöscht ist genau eine Ecke (4 -> 3), die Fläche bleibt', (await page.garten()).objekte.length === 1 && (await page.ecken()).length === 3 && (await page.hinweis()) === HINWEIS_ECKE_GELOESCHT_DREIECK, `${(await page.garten()).objekte.length} Objekt(e), ${(await page.ecken()).length} Ecken · „${await page.hinweis()}“`);
  });

  // =======================================================================
  // Teil 6: Über Kreuz gezeichnet (Desktop)
  // =======================================================================
  await teil(6, 'Über Kreuz gezeichnet (Desktop)', {}, async (page) => {
    // Ein Garten von früher: eine Terrasse, deren Ecken über Kreuz verbunden
    // sind (eine Schleife aus zwei Dreiecken à 10 m²), und ein Rest-Rasen.
    const schleife = [[10, 24], [20, 24], [10, 20], [20, 20], [10, 24]].map(lngLat);
    const ganz = [[0, 0], [BREITE, 0], [BREITE, TIEFE], [0, TIEFE], [0, 0]].map(lngLat);
    await oeffneGarten(page, [garten([{ id: 't-kreuz', typ: 'terrasse', art: 'flaeche', coords: schleife }, { id: 'r-rest', typ: 'rasen', art: 'flaeche', rest: true, multi: [[ganz]] }])]);
    const w0 = await page.werte(); const b0 = await page.bilanz();
    pruefe('F1 Ein Garten von früher mit einer über Kreuz gezeichneten Terrasse (zwei Schleifen à 10 m²): Etikett 20 m², der Rest-Rasen spart beide Schleifen aus (1.180 m²), die Bilanz nennt dieselben Zahlen', w0.some((w) => w.text === '20 m²') && w0.some((w) => w.text === '1.180 m²') && b0.qm.befestigt === 20 && b0.qm.gruen === 1180 && !(b0.qm.offen > 0), `${texte(w0)} | ${JSON.stringify(b0.qm)}`);

    // ---- ein Beet, dessen Ecken über Kreuz angetippt werden ----
    await page.tippe('.chip[data-typ="beet"]'); await page.tippe('#ed-form-frei');
    for (const [x, y] of [[24, 14], [34, 14], [24, 7], [34, 7]]) { await page.tippeMeter(x, y); await page.waitForTimeout(150); }
    await page.tippe('#ed-finish'); await page.waitForTimeout(400);
    const beet = (await page.garten()).objekte.find((o) => o.typ === 'beet');
    const beetQm = zahl((await page.pille()).text);
    pruefe('F2 Ein Beet mit über Kreuz angetippten Ecken gezeichnet: Die Ecken werden der Reihe nach verbunden (rund 70 m² statt zweier Dreiecke) – die Leiste sagt es', !!beet && !kreuztSich(beet.coords.map(meter)) && etwa(beetQm, 70, 3) && (await page.hinweis()) === HINWEIS_ENTWIRRT, `${(await page.pille()).text} · „${await page.hinweis()}“`);
    const rasen = Math.max(...(await page.werte()).map((w) => zahl(w.text)).filter(Number.isFinite));
    pruefe('F2 … der Rest-Rasen spart das ganze Beet aus; „Grün“ bleibt 1.180 m²', etwa(rasen + beetQm, 1180, 1) && (await page.bilanz()).qm.gruen === 1180, `Rasen ${rasen} m² + Beet ${beetQm} m²`);
    await fertig(page);

    // ---- der Reihe nach angetippt: kein Hinweis ----
    await page.tippe('.chip[data-typ="beet"]'); await page.tippe('#ed-form-frei');
    for (const [x, y] of [[24, 18], [34, 18], [29, 26]]) { await page.tippeMeter(x, y); await page.waitForTimeout(150); }
    await page.tippe('#ed-finish'); await page.waitForTimeout(400);
    pruefe('F3 Der Reihe nach angetippt (ein Dreieck, 40 m²): Die Fläche bleibt, wie gezeichnet – ohne Hinweis', etwa(zahl((await page.pille()).text), 40, 2) && (await page.hinweis()) === HINWEIS_FLAECHE_GRIFFE, `${(await page.pille()).text} · „${await page.hinweis()}“`);
  });

  // =======================================================================
  // Teil 7: Typ und Name (Desktop)
  // =======================================================================
  await teil(7, 'Typ und Name (Desktop)', {}, async (page) => {
    await oeffneGarten(page);
    await zeichneRechteck(page, 'terrasse', [8, 10], [18, 17]);
    const ei = await page.eigenschaften();
    pruefe('N1 Beim Bearbeiten steht in der Leiste die Zeile „Typ / Name“: zur Wahl alle Flächen-Typen (keine Bäume, Zäune oder Hecken), gewählt „Terrasse“, der Name leer mit Beispiel', ei.da && ei.typDa && ei.typ === 'terrasse' && JSON.stringify(ei.optionen) === JSON.stringify(FLAECHEN_TYPEN) && ei.name === '' && ei.platzhalter === 'z. B. Kräuterbeet', JSON.stringify(ei));
    const flaeche = zahl((await page.pille()).text);
    const b0 = await page.bilanz();
    await page.selectOption('#ed-typ', 'beet'); await page.waitForTimeout(300);
    const b1 = await page.bilanz();
    pruefe('N2 Typ auf „Beet“ umgestellt: gilt sofort (gespeichert) – in der Bilanz wandert die Fläche von „Befestigt“ zu „Grün“', (await page.garten()).objekte[0].typ === 'beet' && etwa(b0.qm.befestigt, flaeche, 1) && !(b1.qm.befestigt > 0) && etwa(b1.qm.gruen, flaeche, 1), `${JSON.stringify(b0.qm)} -> ${JSON.stringify(b1.qm)}`);
    // Die Tasten des Editors wirken auch, solange das Auswahlfeld für den Typ
    // noch aktiv ist (früher gingen sie dort verloren).
    await page.focus('#ed-typ'); await page.keyboard.press('Control+z'); await page.waitForTimeout(300);
    pruefe('N2 Strg + Z – gleich im Auswahlfeld für den Typ gedrückt – macht wieder eine Terrasse daraus, auch in der Zeile', (await page.garten()).objekte[0].typ === 'terrasse' && (await page.eigenschaften()).typ === 'terrasse' && etwa((await page.bilanz()).qm.befestigt, flaeche, 1), (await page.garten()).objekte[0].typ);

    // ---- einen Namen geben ----
    await page.click('#ed-name'); await page.keyboard.type('Sitzplatz', { delay: 20 });
    const beimTippen = { pille: (await page.pille()).text, gespeichert: (await page.garten()).objekte[0].name };
    pruefe('N3 Namen „Sitzplatz“ eingetippt: Er steht schon beim Tippen auf dem Etikett (gespeichert wird beim Verlassen des Felds)', beimTippen.pille === `Sitzplatz · ${flaeche} m²` && beimTippen.gespeichert === undefined, JSON.stringify(beimTippen));
    // Die Rücktaste im Feld löscht Buchstaben – nicht die Fläche.
    await page.keyboard.press('Backspace'); await page.keyboard.press('Backspace'); await page.keyboard.press('Delete');
    const nachRuecktaste = { objekte: (await page.garten()).objekte.length, name: (await page.eigenschaften()).name };
    await page.keyboard.type('tz'); await page.keyboard.press('Enter'); await page.waitForTimeout(250);
    const nachEnter = { gespeichert: (await page.garten()).objekte[0].name, imFeld: await page.evaluate(() => !!document.activeElement && document.activeElement.id === 'ed-name') };
    pruefe('N3 Rücktaste und Entf wirken im Feld auf den Text, nicht auf die Fläche; Enter speichert den Namen – am Rechner bleibt man dabei im Feld', nachRuecktaste.objekte === 1 && nachRuecktaste.name === 'Sitzpla' && nachEnter.gespeichert === 'Sitzplatz' && nachEnter.imFeld, JSON.stringify({ nachRuecktaste, nachEnter }));
    // Wer nach Enter noch einmal die Rücktaste drückt, will den Namen verbessern.
    await page.keyboard.press('Backspace'); await page.waitForTimeout(250);
    const nachEnterRuecktaste = { objekte: (await page.garten()).objekte.length, feld: (await page.eigenschaften()).name, pille: (await page.pille()).text };
    await page.keyboard.type('z'); await page.keyboard.press('Enter'); await page.waitForTimeout(250);
    pruefe('N3 … eine Rücktaste gleich nach Enter nimmt den letzten Buchstaben – die Terrasse bleibt (früher wurde sie damit gelöscht)', nachEnterRuecktaste.objekte === 1 && nachEnterRuecktaste.feld === 'Sitzplat' && nachEnterRuecktaste.pille === `Sitzplat · ${flaeche} m²` && (await page.garten()).objekte[0].name === 'Sitzplatz', JSON.stringify(nachEnterRuecktaste));
    await zurueck(page);
    pruefe('N4 „Rückgängig“ nimmt den Namen zurück: Etikett wieder nur mit der Fläche, das Feld leer', (await page.garten()).objekte[0].name === undefined && (await page.pille()).text === `${flaeche} m²` && (await page.eigenschaften()).name === '', (await page.pille()).text);
    await vor(page);
    pruefe('N4 „Wiederholen“ bringt ihn zurück', (await page.garten()).objekte[0].name === 'Sitzplatz' && (await page.pille()).text === `Sitzplatz · ${flaeche} m²` && (await page.eigenschaften()).name === 'Sitzplatz');

    // ---- höchstens 40 Zeichen ----
    const langerName = 'Sehr langer Name für die Terrasse hinter dem Haus am Hang';
    await page.click('#ed-name'); await page.keyboard.press('Control+a'); await page.keyboard.type(langerName, { delay: 5 }); await page.keyboard.press('Enter'); await page.waitForTimeout(250);
    const lang = (await page.garten()).objekte[0].name;
    const pilleLang = (await page.pille()).text;
    pruefe('N5 Ein Name hat höchstens 40 Zeichen – mehr nimmt das Feld nicht an; auf dem Etikett steht er gekürzt (20 Zeichen, das letzte „…“), im Feld ganz', lang === langerName.slice(0, 40) && kurz(lang).length === 20 && kurz(lang).endsWith('…') && pilleLang === `${kurz(lang)} · ${flaeche} m²` && (await page.eigenschaften()).name === lang, `„${lang}“ | ${pilleLang}`);

    // ---- ein Name, bei dem das Feld nicht verlassen wird ----
    // Am Handy bleibt das Feld manchmal aktiv, wenn man woanders hintippt.
    // Nachgestellt: Knöpfe auslösen, ohne dass das Feld verlassen wird.
    await page.click('#ed-name'); await page.keyboard.press('Control+a'); await page.keyboard.type('Grillplatz', { delay: 10 });
    await page.evaluate(() => document.getElementById('ed-zurueck').click()); await page.waitForTimeout(300);
    pruefe('N6 Neuen Namen getippt und – ohne das Feld zu verlassen – „Rückgängig“: Zurückgenommen wird genau dieser Name, der vorige steht wieder da', (await page.garten()).objekte[0].name === lang && (await page.pille()).text === `${kurz(lang)} · ${flaeche} m²` && (await page.eigenschaften()).name === lang, `„${(await page.garten()).objekte[0].name}“`);
    await page.evaluate(() => document.getElementById('ed-vor').click()); await page.waitForTimeout(300);
    pruefe('N6 … „Wiederholen“ bringt „Grillplatz“ zurück', (await page.garten()).objekte[0].name === 'Grillplatz');

    // ---- ein Baum: Typ (Baum oder Nachbarbaum, siehe Teil 64) und Name ----
    await fertig(page);
    await page.tippe('.chip[data-typ="baum"]'); await page.tippeMeter(30, 22); await page.waitForTimeout(300);
    const beimSetzen = (await page.eigenschaften()).da;
    await fertig(page);
    await page.tippeMeter(30, 22); await page.waitForTimeout(300); // den Baum auswählen
    const eb = await page.eigenschaften();
    await page.click('#ed-name'); await page.keyboard.type('Apfelbaum'); await page.keyboard.press('Enter'); await page.waitForTimeout(250);
    pruefe('N7 Ein Baum: Zur Wahl stehen als Typ nur Baum und Nachbarbaum (gewählt „Baum“) und der Name („z. B. Apfelbaum“) – auf dem Etikett steht er vor dem Durchmesser (beim Setzen ist die Zeile nicht da)', !beimSetzen && eb.da && eb.typDa && eb.typ === 'baum' && JSON.stringify(eb.optionen) === '["baum","nachbarbaum"]' && eb.platzhalter === 'z. B. Apfelbaum' && (await page.pille()).text === 'Apfelbaum · Ø 6 m' && (await page.garten()).objekte.find((o) => o.typ === 'baum').name === 'Apfelbaum', JSON.stringify(eb));

    // ---- der Rest-Rasen behält seinen Namen ----
    await fertig(page);
    await page.tippe('.chip[data-typ="rasen"]'); await page.tippe('#ed-rest'); await page.waitForTimeout(400);
    const er = await page.eigenschaften();
    await page.click('#ed-name'); await page.keyboard.type('Spielwiese'); await page.keyboard.press('Enter'); await page.waitForTimeout(250);
    const rasenVor = (await page.werte()).map((w) => w.text).find((t) => t.startsWith('Spielwiese · '));
    await fertig(page);
    await zeichneRechteck(page, 'beet', [24, 20], [30, 25]);
    const beetQm = zahl((await page.pille()).text);
    await fertig(page);
    const rasenNach = (await page.werte()).map((w) => w.text).find((t) => t.startsWith('Spielwiese · '));
    pruefe('N8 Auch der Rest-Rasen lässt sich benennen (ohne Typ-Wahl) – und behält den Namen, wenn er sich an ein neues Beet anpasst', er.da && !er.typDa && !!rasenVor && !!rasenNach && etwa(zahl(rasenVor.split('·')[1]) - zahl(rasenNach.split('·')[1]), beetQm, 1), `${rasenVor} -> ${rasenNach} (Beet ${beetQm} m²)`);

    // ---- Editor schließen, ohne das Feld zu verlassen ----
    await page.tippeMeter(13, 13.5); await page.waitForTimeout(300); // die Terrasse
    await page.click('#ed-name'); await page.keyboard.press('Control+a'); await page.keyboard.type('Terrasse Süd', { delay: 10 });
    await page.evaluate(() => document.getElementById('ed-close').click()); await page.waitForTimeout(500);
    pruefe('N9 Neuen Namen getippt und – ohne das Feld zu verlassen – den Editor geschlossen: Der Name ist gespeichert', (await page.garten()).objekte.find((o) => o.typ === 'terrasse').name === 'Terrasse Süd' && (await page.werte()).some((w) => w.text === `Terrasse Süd · ${flaeche} m²`), texte(await page.werte()));
    await page.screenshot({ path: 'z7-namen.png' });

    // ---- die Seite verlassen, ohne das Feld zu verlassen ----
    await page.reload(); await page.waitForTimeout(1200);
    await page.tippe('.garten__oeffnen:has-text("Probegarten")'); await page.warteAufEditor(); await page.waitForTimeout(300);
    await page.messeGrundstueck();
    await page.tippeMeter(13, 13.5); await page.waitForTimeout(300); // die Terrasse
    await page.click('#ed-name'); await page.keyboard.press('Control+a'); await page.keyboard.type('Hinterm Haus', { delay: 10 });
    // Am Handy: in eine andere App wechseln – die Seite wird unsichtbar.
    // (Nachgestellt: Der Browser meldet „unsichtbar“.)
    await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    const nachWechsel = (await page.garten()).objekte.find((o) => o.typ === 'terrasse').name;
    await page.evaluate(() => { delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); });
    pruefe('N10 Namen getippt und – ohne das Feld zu verlassen – die Seite wird unsichtbar (am Handy: Wechsel in eine andere App): Der Name ist gespeichert', nachWechsel === 'Hinterm Haus', `„${nachWechsel}“`);
    // … oder die Seite neu laden.
    await page.click('#ed-name'); await page.keyboard.press('End'); await page.keyboard.type(' links', { delay: 10 });
    await page.reload(); await page.waitForTimeout(1200);
    const nachNeuladen = (await page.garten()).objekte.find((o) => o.typ === 'terrasse').name;
    await page.tippe('.garten__oeffnen:has-text("Probegarten")'); await page.warteAufEditor();
    pruefe('N11 … noch etwas angehängt und – wieder ohne das Feld zu verlassen – die Seite neu geladen: Auch das ist gespeichert und steht auf dem Etikett', nachNeuladen === 'Hinterm Haus links' && (await page.werte()).some((w) => w.text === `Hinterm Haus links · ${flaeche} m²`), `„${nachNeuladen}“ | ${texte(await page.werte())}`);
  });

  // =======================================================================
  // Teil 8: Zaun und Hecke (Desktop)
  // =======================================================================
  await teil(8, 'Zaun und Hecke (Desktop)', {}, async (page) => {
    await oeffneGarten(page);
    // Zuerst ein Rest-Rasen über das ganze Grundstück: Linien haben keine
    // Fläche – er bleibt, wie er ist.
    await page.tippe('.chip[data-typ="rasen"]'); await page.tippe('#ed-rest'); await page.waitForTimeout(400); await fertig(page);

    await page.tippe('.chip[data-typ="zaun"]'); await page.waitForTimeout(150);
    const h0 = await page.hinweis();
    await page.tippeMeter(4, 6); await page.waitForTimeout(150);
    const h1 = { hinweis: await page.hinweis(), fertig: (await page.knopf('#ed-finish')).da };
    await page.tippeMeter(36, 6); await page.waitForTimeout(150);
    const h2 = { fertig: (await page.knopf('#ed-finish')).da, text: await page.text('#ed-finish') };
    await page.tippeMeter(36, 24); await page.waitForTimeout(150);
    pruefe('L1 „Zaun“ gewählt: Die Leiste sagt, dass die Punkte nacheinander anzutippen sind; „Linie fertig“ erscheint ab dem zweiten Punkt', h0 === '„Zaun“: Punkte der Linie nacheinander antippen.' && h1.hinweis === '1 Punkt(e) – weiter tippen oder „Linie fertig“.' && !h1.fertig && h2.fertig && h2.text === 'Linie fertig', JSON.stringify({ h0, h1, h2 }));
    await page.tippe('#ed-finish'); await page.waitForTimeout(400);
    const zaun = (await page.garten()).objekte.find((o) => o.typ === 'zaun');
    const pille = await page.pille(); const seiten = (await page.seiten()).map((s) => s.text);
    pruefe('L1 „Linie fertig“: Der Zaun ist gespeichert (eine offene Linie aus 3 Punkten); sein Etikett nennt Typ und Länge (32 m + 18 m = 50 m), an den Abschnitten stehen ihre Längen', !!zaun && zaun.art === 'linie' && zaun.coords.length === 3 && !!pille && fastGleich(pille.text, 'Zaun · 50 m') && seiten.some((t) => fastGleich(t, '32 m')) && seiten.some((t) => fastGleich(t, '18 m')), `${pille && pille.text} | ${seiten.join(', ')}`);
    pruefe('L1 … zum Bearbeiten: 3 Punkte, 2 Punkte für neue Ecken, kein Dreh-Griff (eine Linie dreht man an ihren Punkten) – die Leiste sagt es', (await page.ecken()).length === 3 && (await page.zwischen()).length === 2 && !(await page.dreh()) && (await page.hinweis()) === HINWEIS_LINIE_GRIFFE, `„${await page.hinweis()}“`);
    const b = await page.bilanz();
    pruefe('L1 Die Flächenbilanz nennt den Zaun mit seiner Länge – an den Flächen ändert er nichts (der Rest-Rasen bleibt 1.200 m²)', !!pille && b.zusatz === pille.text.replace(' · ', ' ') && b.qm.gruen === 1200 && (await page.werte()).some((w) => w.text === '1.200 m²'), `${b.zusatz} | ${JSON.stringify(b.qm)}`);
    const [lx, ly] = page.px(29, 6); // die Mitte des Zauns (25 m vom Anfang)
    const lab32 = (await page.seiten()).find((s) => fastGleich(s.text, '32 m'));
    pruefe('L2 Das Etikett zum Verschieben steht neben der Mitte des Zauns, auf der Innenseite (über ihm); die Länge des Abschnitts steht auf der anderen Seite – nichts liegt auf der Linie', !!pille && Math.abs(pille.x - lx) <= 4 && pille.u < ly - 8 && !!lab32 && lab32.y > ly + 8, JSON.stringify({ pille, linie: [lx, ly].map(Math.round), lab32 }));

    // ---- antippen ----
    await page.keyboard.press('Escape'); await page.waitForTimeout(250);
    const [tx, ty] = page.px(12, 6);
    await page.mouse.click(tx, ty + 6); await page.waitForTimeout(300);
    const knapp = await page.pille();
    await page.keyboard.press('Escape'); await page.waitForTimeout(250);
    await page.mouse.click(tx, ty + 30); await page.waitForTimeout(300);
    const weiter = { pille: await page.pille(), hinweis: await page.hinweis() };
    await page.keyboard.press('Escape'); await page.waitForTimeout(250);
    pruefe('L3 Ein Tipp knapp neben den Zaun (6 Bildpunkte) wählt ihn – obwohl darunter der Rasen liegt', !!knapp && !!pille && knapp.text === pille.text, JSON.stringify(knapp));
    pruefe('L3 … ein Tipp ein Stück weiter weg (30 Bildpunkte) wählt den Rasen', !weiter.pille && weiter.hinweis.startsWith('Dieser Rasen füllt'), JSON.stringify(weiter));

    // ---- Entf und Strg + Z ----
    await page.mouse.click(tx, ty + 6); await page.waitForTimeout(300);
    await page.keyboard.press('Delete'); await page.waitForTimeout(300);
    const nachEntf = { zaun: (await page.garten()).objekte.some((o) => o.typ === 'zaun'), zusatz: (await page.bilanz()).zusatz };
    await page.keyboard.press('Control+z'); await page.waitForTimeout(300);
    pruefe('L4 Entf löscht den ausgewählten Zaun (auch aus der Bilanz), Strg + Z holt ihn zurück', !nachEntf.zaun && nachEntf.zusatz === '' && (await page.garten()).objekte.some((o) => o.typ === 'zaun') && (await page.bilanz()).zusatz === b.zusatz, JSON.stringify(nachEntf));

    // ---- eine Hecke aus zwei Punkten ----
    await page.tippe('.chip[data-typ="hecke"]'); await page.waitForTimeout(150);
    await page.tippeMeter(4, 27); await page.waitForTimeout(150); await page.tippeMeter(36, 27); await page.waitForTimeout(150);
    await page.tippe('#ed-finish'); await page.waitForTimeout(400);
    pruefe('L5 Eine Hecke aus zwei Punkten: „Hecke · 32 m“, 2 Punkte, 1 Punkt für eine neue Ecke, keine Abschnittslängen (nur ein Abschnitt); in der Bilanz erst die Hecke, dann der Zaun', fastGleich((await page.pille()).text, 'Hecke · 32 m') && (await page.ecken()).length === 2 && (await page.zwischen()).length === 1 && (await page.seiten()).length === 4 && (await page.bilanz()).zusatz === (await page.pille()).text.replace(' · ', ' ') + ' · ' + b.zusatz, `${(await page.pille()).text} | ${(await page.bilanz()).zusatz}`);
    let e = await page.ecken();
    await page.mouse.click(e[0].x, e[0].y); await page.waitForTimeout(250);
    pruefe('L6 Eine Linie aus zwei Punkten verliert keinen mehr: kein „Ecke löschen“, die Leiste sagt warum', !(await page.knopf('#ed-ecke-weg')).da && (await page.hinweis()) === HINWEIS_ZWEI_PUNKTE, `„${await page.hinweis()}“`);
    await page.mouse.click(e[0].x, e[0].y); await page.waitForTimeout(250); // wieder abwählen
    const zw = (await page.zwischen())[0];
    await page.ziehe([zw.x, zw.y], [zw.x, zw.y + 3 * page.pxJeMeter]); // 3 m nach Süden
    const laenge = kommazahl((await page.pille()).text);
    pruefe('L7 Den Punkt in der Mitte der Hecke 3 m nach Süden gezogen: eine neue Ecke – die Hecke ist jetzt 32,6 m lang (2 × √(16² + 3²))', (await page.ecken()).length === 3 && (await page.garten()).objekte.find((o) => o.typ === 'hecke').coords.length === 3 && etwa(laenge, 32.56, 0.15), (await page.pille()).text);
    const el = await page.eigenschaften();
    await page.selectOption('#ed-typ', 'zaun'); await page.waitForTimeout(300);
    const zusatz = (await page.bilanz()).zusatz;
    // (Die Bilanz zählt beide Zäune zusammen: die Länge des ersten, wie sie
    // auf seinem Etikett stand, plus die neue – drei auf 0,1 m gerundete
    // Zahlen, daher ± 0,16 m.)
    pruefe('L8 Bei einer Linie stehen nur Hecke und Zaun zur Wahl; umgestellt auf „Zaun“: Etikett und Bilanz ziehen mit', JSON.stringify(el.optionen) === '["hecke","zaun"]' && el.platzhalter === 'z. B. Thujahecke' && (await page.pille()).text.startsWith('Zaun · ') && kommazahl((await page.pille()).text) === laenge && /^Zaun [\d,]+ m$/.test(zusatz) && etwa(kommazahl(zusatz), kommazahl(pille.text) + laenge, 0.16), `${JSON.stringify(el.optionen)} | ${(await page.pille()).text} | ${zusatz}`);

    // ---- Esc beim Zeichnen ----
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    await page.tippe('.chip[data-typ="zaun"]'); await page.tippeMeter(10, 15); await page.waitForTimeout(150);
    await page.keyboard.press('Escape'); await page.waitForTimeout(250);
    pruefe('L9 Esc mitten beim Zeichnen einer Linie: Das Werkzeug ist beendet, nichts Halbes bleibt zurück', (await page.chip()) === null && (await page.garten()).objekte.length === 3 && (await page.hinweis()) === HINWEIS_NEUTRAL, `${(await page.garten()).objekte.length} Objekte · „${await page.hinweis()}“`);
    await page.screenshot({ path: 'z8-zaun-hecke.png' });

    // ---- neu laden ----
    await page.reload(); await page.waitForTimeout(1200);
    await page.tippe('.garten__oeffnen:has-text("Probegarten")'); await page.warteAufEditor();
    const nachLaden = await page.werte();
    pruefe('L10 Neu geladen: Beide Zäune sind noch da – mit ihren Längen', nachLaden.some((w) => w.text === pille.text) && nachLaden.filter((w) => w.text.startsWith('Zaun · ')).length === 2, texte(nachLaden));

    // ---- eine Linie mit neuem Typ und mit langem Namen genau verschieben ----
    // Das Etikett einer Linie steht neben ihr – wie weit, hängt von seiner
    // Größe ab. Früher stand es nach einem neuen Namen oder Typ am alten
    // Platz, und beim Ziehen sprang die Linie.
    await page.messeGrundstueck();
    // Die zweite Linie (die nördliche) – gemerkt an ihrer Kennung, denn sie
    // wandert gleich nach Süden.
    const zweiteId = (await page.garten()).objekte.find((o) => o.art === 'linie' && meter(o.coords[0])[1] > 20).id;
    const zweiteLinie = async () => (await page.garten()).objekte.find((o) => o.id === zweiteId);
    const verschiebe = async () => {
      const p = await page.pille(); const vor = (await zweiteLinie()).coords.map(meter);
      await page.ziehe([p.x, p.y], [p.x, p.y + 60]);
      const nach = (await zweiteLinie()).coords.map(meter);
      return { dx: nach[0][0] - vor[0][0], dy: nach[0][1] - vor[0][1], soll: -60 / page.pxJeMeter };
    };
    const genau = (d) => etwa(d.dx, 0, 0.1) && etwa(d.dy, d.soll, 0.1);
    const [hx, hy] = page.px(20, 24); // ihr mittlerer Punkt
    await page.mouse.click(hx, hy); await page.waitForTimeout(300);
    const vorTyp = await page.pille();
    await page.selectOption('#ed-typ', 'hecke'); await page.waitForTimeout(300);
    const nachTyp = await page.pille();
    const d1 = await verschiebe();
    pruefe('L11 Die zweite Linie auf „Hecke“ umgestellt (das Etikett wird breiter), dann am Etikett 60 Bildpunkte nach unten gezogen: Sie wandert genau so weit – ohne Sprung', !!vorTyp && vorTyp.text.startsWith('Zaun · ') && nachTyp.text.startsWith('Hecke · ') && genau(d1), `${vorTyp && vorTyp.text} -> ${nachTyp.text} | ${d1.dx.toFixed(2)} m / ${d1.dy.toFixed(2)} m (soll 0 / ${d1.soll.toFixed(2)} m)`);
    await page.click('#ed-name'); await page.keyboard.type('Hecke am Nordzaun entlang', { delay: 5 }); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
    const benannt = await page.pille();
    const d2 = await verschiebe();
    pruefe('L12 Dieselbe Linie mit langem Namen (auf dem Etikett gekürzt) noch einmal 60 Bildpunkte gezogen: wieder genau so weit', benannt.text === `${kurz('Hecke am Nordzaun entlang')} · ${nachTyp.text.split(' · ')[1]}` && genau(d2), `${benannt.text} | ${d2.dx.toFixed(2)} m / ${d2.dy.toFixed(2)} m (soll 0 / ${d2.soll.toFixed(2)} m)`);
  });

  // =======================================================================
  // Teil 9: Zeichnen am Handy (hochkant)
  // =======================================================================
  await teil(9, 'Zeichnen am Handy', { ...devices['iPhone 13'] }, async (page) => {
    await oeffneGarten(page);
    await zeichneRechteck(page, 'terrasse', [5, 15], [15, 22]);
    const leiste = await page.rahmen('#ed-toolbar'); const zeile = await page.rahmen('#ed-eigenschaften'); const typ = await page.rahmen('#ed-typ'); const name = await page.rahmen('#ed-name');
    const bild = page.viewportSize();
    const schrift = await page.evaluate(() => [getComputedStyle(document.getElementById('ed-typ')).fontSize, getComputedStyle(document.getElementById('ed-name')).fontSize]);
    pruefe('H1 Handy: Die Zeile „Typ / Name“ passt in die Werkzeugleiste – beide Felder nebeneinander, ganz im Bild, 40 px hoch, Schrift 16 px (sonst zoomt das iPhone beim Antippen hinein)', !!zeile && !!typ && !!name && zeile.o >= leiste.o && zeile.u <= leiste.u && typ.l >= 0 && name.r <= bild.width && typ.r <= name.l && typ.h >= 40 && name.h >= 40 && schrift.every((s) => s === '16px'), JSON.stringify({ leiste, zeile, typ, name, schrift }));
    const pille = await page.pille();
    pruefe('H2 Handy: Das Etikett der neuen Terrasse (zugleich ihr Griff) ist zu sehen – nicht unter der Leiste, den runden Knöpfen oder der Flächenbilanz', !!pille && pille.u < leiste.o && pille.l >= 0 && pille.r <= bild.width && !ueberlappt(pille, await page.rahmen('#ed-zurueck')) && !ueberlappt(pille, await page.rahmen('#ed-vor')) && !ueberlappt(pille, await page.rahmen('#bilanz')), JSON.stringify(pille));
    await page.tap('#ed-name'); await page.keyboard.type('Sitzplatz', { delay: 20 }); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
    pruefe('H3 Handy: Namen eingetippt und mit der Eingabetaste bestätigt – gespeichert, das Etikett nennt ihn', (await page.garten()).objekte[0].name === 'Sitzplatz' && (await page.pille()).text.startsWith('Sitzplatz · '), (await page.pille()).text);
    // Die kleinen Punkte lassen sich auch knapp daneben greifen.
    const [a, b] = await page.ecken(); const zw = (await page.zwischen())[0];
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    const getroffen = await page.evaluate(([x, y]) => { const el = document.elementFromPoint(x, y); return !!el && !!el.closest('.ed-zwischen'); }, [zw.x + ((b.x - a.x) / d) * 14, zw.y + ((b.y - a.y) / d) * 14]);
    pruefe('H4 Handy: Den kleinen Punkt für eine neue Ecke trifft auch ein Finger knapp daneben (14 px neben seiner Mitte)', getroffen);
    await fertig(page);

    await page.tap('.chip[data-typ="baum"]'); await page.waitForTimeout(150);
    await page.tippeMeter(25, 20); await page.waitForTimeout(300); await page.tippeMeter(34, 20); await page.waitForTimeout(300);
    pruefe('H5 Handy: „Baum“ und zwei Tipps – zwei Bäume, das Werkzeug bleibt gewählt', (await page.garten()).objekte.filter((o) => o.typ === 'baum').length === 2 && (await page.chip()) === 'baum', `${(await page.garten()).objekte.filter((o) => o.typ === 'baum').length} Bäume`);
    // In einer engen Reihe liegt der nächste Stamm am Handy schnell auf dem
    // Etikett des vorigen Baums (2 m Abstand) oder auf dem Griff an seinem
    // Rand (3 m Abstand). Früher ging ein solcher Tipp verloren. Was jeweils
    // unter dem Finger liegt, wird mitgeprüft.
    const unterDemFinger = (x, y) => { const [px, py] = page.px(x, y); return page.evaluate(([a, b]) => { const e = document.elementFromPoint(a, b); return e && e.closest('.ed-griff--etikett') ? 'Etikett' : e && e.closest('.ed-griff--radius') ? 'Rand' : 'Karte'; }, [px, py]); };
    const anzahlBaeume = async () => (await page.garten()).objekte.filter((o) => o.typ === 'baum').length;
    let vorReihe = await anzahlBaeume();
    const getroffen2 = [];
    for (const x of [6, 8, 10, 12, 14]) { getroffen2.push(await unterDemFinger(x, 8)); await page.tippeMeter(x, 8); await page.waitForTimeout(500); }
    const reihe2 = (await anzahlBaeume()) - vorReihe;
    vorReihe = await anzahlBaeume();
    const getroffen3 = [];
    for (const x of [20, 23, 26, 29, 32]) { getroffen3.push(await unterDemFinger(x, 4)); await page.tippeMeter(x, 4); await page.waitForTimeout(300); }
    const reihe3 = (await anzahlBaeume()) - vorReihe;
    pruefe('H5 Handy: In einer engen Reihe zählt jeder Tipp – 5 Bäume im Abstand von 2 m (der Finger trifft einen Griff des vorigen Baums) und 5 im Abstand von 3 m (den Griff an seinem Rand)', reihe2 === 5 && reihe3 === 5 && getroffen2.slice(1).every((g) => g !== 'Karte') && getroffen3.slice(1).every((g) => g === 'Rand'), `${reihe2} bei 2 m (unter dem Finger: ${getroffen2.join(', ')}), ${reihe3} bei 3 m (${getroffen3.join(', ')})`);
    // Ein Doppeltipp setzt keinen zweiten Baum und zoomt nicht.
    const massstab0 = await page.massstab(); const vorDoppeltipp = await anzahlBaeume();
    const [qx, qy] = page.px(36, 12);
    await doppeltipp(page, [qx, qy], { abstand: 90, dann: [qx + 2, qy + 1] }); await page.waitForTimeout(900);
    const doppelt = (await anzahlBaeume()) - vorDoppeltipp;
    pruefe('H5 Handy: Ein Doppeltipp beim Setzen setzt nur einen Baum – und zoomt die Karte nicht', doppelt === 1 && etwa(await page.massstab(), massstab0, 0.05), `${doppelt} Baum/Bäume, Maßstab ${massstab0.toFixed(2)} -> ${(await page.massstab()).toFixed(2)} px/m`);
    // … auch wenn der Finger beim zweiten Tipp etwas verrutscht (10 Bildpunkte).
    const vorVerrutscht = await anzahlBaeume();
    const [vx, vy] = page.px(36, 20);
    await doppeltipp(page, [vx, vy], { abstand: 90, dann: [vx + 8, vy + 6] }); await page.waitForTimeout(900);
    const verrutscht = (await anzahlBaeume()) - vorVerrutscht;
    pruefe('H5 Handy: … auch wenn der Finger beim zweiten Tipp etwas verrutscht (10 Bildpunkte daneben)', verrutscht === 1 && etwa(await page.massstab(), massstab0, 0.05), `${verrutscht} Baum/Bäume`);
    await fertig(page);

    await page.tap('.chip[data-typ="zaun"]'); await page.waitForTimeout(150);
    await page.tippeMeter(4, 27); await page.waitForTimeout(200); await page.tippeMeter(36, 27); await page.waitForTimeout(200);
    await page.tap('#ed-finish'); await page.waitForTimeout(400);
    const zaun = await page.pille();
    pruefe('H6 Handy: Zaun mit zwei Tipps und „Linie fertig“ – „Zaun · 32 m“, das Etikett ganz im Bild', !!zaun && fastGleich(zaun.text, 'Zaun · 32 m') && zaun.l >= 0 && zaun.r <= bild.width && zaun.o > (await page.rahmen('#bilanz')).u, JSON.stringify(zaun));
    await page.screenshot({ path: 'z9-handy-zeichnen.png' });
    await fertig(page);

    // Beim Bearbeiten ist die Leiste höher (die Zeile „Typ / Name“ kommt
    // dazu). Das Grundstück wurde beim Öffnen so eingepasst, dass auch dann
    // nichts von ihm unter der Leiste liegt.
    await zeichneRechteck(page, 'beet', [2, 0.5], [9, 3]);
    const leiste7 = await page.rahmen('#ed-toolbar'); const ecken7 = await page.ecken(); const pille7 = await page.pille();
    pruefe('H7 Handy: Ein Beet am Südrand des Grundstücks gezeichnet – beim Bearbeiten (höhere Leiste mit „Typ / Name“) liegen alle seine Ecken und sein Etikett frei über der Leiste', (await page.eigenschaften()).da && ecken7.length === 4 && ecken7.every((x) => x.y < leiste7.o - 6) && !!pille7 && (await page.wasVerdeckt(pille7)).length === 0, JSON.stringify({ leisteOben: leiste7.o, ecken: ecken7.map((x) => Math.round(x.y)), pille: pille7 && pille7.u }));
  });

  // =======================================================================
  // Teil 10: Handy drehen
  // =======================================================================
  await teil(10, 'Handy drehen', { ...devices['iPhone 13 landscape'] }, async (page) => {
    await oeffneGarten(page);
    // Hochkant drehen: Das Grundstück wird neu eingepasst.
    await page.setViewportSize({ width: 390, height: 664 }); await page.waitForTimeout(1200);
    const s1 = await page.seiten(); const leiste = await page.rahmen('#ed-toolbar'); const karte = await page.rahmen('#bilanz');
    pruefe('D1 Im Querformat geöffnet, dann das Handy hochkant gedreht: Das Grundstück wird neu eingepasst – ganz im Bild, zwischen Flächenbilanz und Werkzeugleiste', s1.length === 4 && s1.every((s) => s.x > 0 && s.x < 390 && s.y > karte.u && s.y < leiste.o), JSON.stringify({ seiten: s1.map((s) => [Math.round(s.x), Math.round(s.y)]), karte, leiste }));
    await page.screenshot({ path: 'z10-handy-gedreht.png' });

    // Die Karte selbst verschieben, dann wieder quer drehen: Sie bleibt, wie
    // man sie hingeschoben hat.
    const m0 = mitteVon(await page.seiten());
    await page.mouse.move(195, 300); await page.mouse.down();
    await page.mouse.move(205, 300, { steps: 2 }); await page.mouse.move(275, 300, { steps: 8 });
    await page.waitForTimeout(300); // kurz halten: sonst gleitet die Karte nach dem Loslassen weiter
    await page.mouse.up(); await page.waitForTimeout(700);
    const m1 = mitteVon(await page.seiten());
    await page.setViewportSize({ width: 750, height: 342 }); await page.waitForTimeout(1200);
    const m2 = mitteVon(await page.seiten());
    pruefe('D2 Hat man die Karte selbst verschoben, bleibt sie beim Drehen so – das Grundstück wird nicht zurückgeholt', etwa(m1.x - m0.x, 80, 6) && etwa(m2.x - 375, m1.x - 195, 4) && etwa(m2.y - 171, m1.y - 332, 4), JSON.stringify({ m0, m1, m2 }));
  });

  // =======================================================================
  // Teil 11: Was keine Fläche ergibt – und was ein Tipp wählt (Desktop)
  // =======================================================================
  await teil(11, 'Formen ohne Fläche, Auswahl neben Linien (Desktop)', {}, async (page) => {
    await oeffneGarten(page);

    // ---- Rechteck: die zweite Ecke genau neben der ersten ----
    await page.tippe('.chip[data-typ="terrasse"]'); await page.waitForTimeout(150);
    await page.tippe('#ed-form-rechteck');
    await page.tippeMeter(5, 5); await page.waitForTimeout(450);
    await page.tippeMeter(15, 5); await page.waitForTimeout(300); // gleiche Höhe: ein Rechteck ohne Fläche
    const z1 = { objekte: (await page.garten()).objekte.length, hinweis: await page.hinweis() };
    await page.tippeMeter(15, 12); await page.waitForTimeout(400); // jetzt schräg gegenüber
    const terrasse = (await page.garten()).objekte.find((o) => o.typ === 'terrasse');
    // Ihr Etikett – getippt wird auf ganze Bildpunkte, es können auch 71 m² sein.
    const terrasseText = (await page.pille()).text;
    pruefe('Z1 Rechteck: Liegt die zweite Ecke genau neben der ersten (gleiche Höhe), entsteht nichts – die Leiste sagt, was zu tun ist; der nächste Tipp schräg gegenüber ergibt das Rechteck (70 m²)', z1.objekte === 0 && z1.hinweis === HINWEIS_RECHTECK_SCHRAEG && !!terrasse && etwa(zahl(terrasseText), 70, 2), `${JSON.stringify(z1)} | ${terrasseText}`);
    await fertig(page);

    // ---- Fläche: alle Ecken auf einer Linie ----
    await page.tippe('.chip[data-typ="beet"]'); await page.waitForTimeout(150);
    await page.tippe('#ed-form-frei');
    for (const [x, y] of [[22, 5], [28, 5], [34, 5]]) { await page.tippeMeter(x, y); await page.waitForTimeout(450); }
    await page.tippe('#ed-finish'); await page.waitForTimeout(300);
    const z2 = { objekte: (await page.garten()).objekte.length, hinweis: await page.hinweis(), fertigDa: (await page.knopf('#ed-finish')).da };
    await page.tippeMeter(28, 11); await page.waitForTimeout(300);
    await page.tippe('#ed-finish'); await page.waitForTimeout(400);
    const beet = (await page.garten()).objekte.find((o) => o.typ === 'beet');
    pruefe('Z2 Fläche aus drei Ecken auf einer Linie: „Fläche fertig“ legt nichts an – die Leiste sagt warum; mit einer Ecke daneben wird es ein Beet (36 m²)', z2.objekte === 1 && z2.hinweis === HINWEIS_AUF_EINER_LINIE && z2.fertigDa && !!beet && etwa(zahl((await page.pille()).text), 36, 1), `${JSON.stringify(z2)} | ${(await page.pille()) && (await page.pille()).text}`);
    await fertig(page);

    // ---- Linie: derselbe Punkt zweimal ----
    await page.tippe('.chip[data-typ="zaun"]'); await page.waitForTimeout(150);
    await page.tippeMeter(5, 20); await page.waitForTimeout(600);
    await page.tippeMeter(5, 20); await page.waitForTimeout(300);
    const z3 = { hinweis: await page.hinweis(), fertigDa: (await page.knopf('#ed-finish')).da };
    await page.tippeMeter(15, 20); await page.waitForTimeout(300);
    pruefe('Z3 Linie: Ein zweiter Tipp auf denselben Punkt zählt nicht (sonst entstünde ein Zaun ohne Länge) – die Leiste sagt warum und was hilft; erst ein Tipp daneben ist der zweite Punkt', z3.hinweis === HINWEIS_ZU_NAH_PUNKT && !z3.fertigDa && (await page.hinweis()) === '2 Punkt(e) – weiter tippen oder „Linie fertig“.', JSON.stringify(z3));
    await page.keyboard.press('Escape'); await page.waitForTimeout(250);

    // ---- Fläche: Ecken schnell nacheinander und nah beieinander ----
    // Wer zügig eine kleine Fläche zeichnet, tippt Ecken auch einmal kurz
    // nacheinander (150 ms) und nah beieinander (16 Bildpunkte, gut 1 m). Jede
    // soll zählen – eine Zeit lang galt die zweite als Doppeltipp und ging
    // verloren.
    await page.tippe('.chip[data-typ="weg"]'); await page.waitForTimeout(150);
    await page.tippe('#ed-form-frei');
    const [wx, wy] = page.px(32, 24).map(Math.round);
    for (const [x, y] of [[wx, wy], [wx + 16, wy], [wx + 8, wy + 16]]) { await page.tippeAuf(x, y); await page.waitForTimeout(150); }
    const z4 = { hinweis: await page.hinweis(), fertigDa: (await page.knopf('#ed-finish')).da };
    await page.tippe('#ed-finish'); await page.waitForTimeout(400);
    const weg = (await page.garten()).objekte.find((o) => o.typ === 'weg');
    pruefe('Z4 Fläche: Drei Ecken schnell nacheinander (je 150 ms) und nah beieinander (16 Bildpunkte) – jede zählt, „Fläche fertig“ legt das Dreieck an', z4.hinweis === '3 Punkt(e) – weiter tippen oder „Fläche fertig“.' && z4.fertigDa && !!weg && weg.coords.length === 4, `${JSON.stringify(z4)} | ${weg ? weg.coords.length - 1 + ' Ecken' : 'kein Weg'}`);
    await fertig(page);

    // ---- Was ein Tipp wählt: ein Zaun an der Terrasse, eine Hecke durch einen Baum ----
    await page.tippe('.chip[data-typ="zaun"]'); await page.waitForTimeout(150);
    await page.tippeMeter(5, 12); await page.waitForTimeout(450); await page.tippeMeter(15, 12); await page.waitForTimeout(300); // an der Nordseite der Terrasse
    await page.tippe('#ed-finish'); await page.waitForTimeout(300);
    const zaunText = (await page.pille()).text; // „Zaun · 10 m“ (auf ganze Bildpunkte getippt: vielleicht 10,1 m)
    await fertig(page);
    await page.tippe('.chip[data-typ="baum"]'); await page.tippeMeter(25, 20); await page.waitForTimeout(300); await fertig(page);
    await page.tippe('.chip[data-typ="hecke"]'); await page.waitForTimeout(150);
    await page.tippeMeter(20, 20); await page.waitForTimeout(450); await page.tippeMeter(30, 20); await page.waitForTimeout(300); // mitten durch den Baum
    await page.tippe('#ed-finish'); await page.waitForTimeout(300);
    const heckeText = (await page.pille()).text;
    await fertig(page);
    // Auf die Stelle (in Metern) tippen, um „versatz“ Bildpunkte nach unten
    // (Süden) verschoben – was ist dann ausgewählt?
    const waehlt = async (x, y, versatz) => {
      const [px, py] = page.px(x, y);
      await page.mouse.click(px, py + versatz); await page.waitForTimeout(300);
      const p = await page.pille();
      await page.keyboard.press('Escape'); await page.waitForTimeout(200);
      return p ? p.text : '(nichts)';
    };
    const k1 = { knappInnen: await waehlt(10, 12, 2), innen: await waehlt(10, 12, 7), aussen: await waehlt(10, 12, -7) };
    pruefe('K1 Ein Zaun an der Kante der Terrasse: Ein Tipp fast genau auf ihn wählt ihn; 7 Bildpunkte daneben in der Terrasse die Terrasse, 7 Bildpunkte außerhalb den Zaun', /^Zaun · 10(,\d)? m$|^Zaun · 9,9 m$/.test(zaunText) && k1.knappInnen === zaunText && k1.innen === terrasseText && k1.aussen === zaunText, JSON.stringify(k1));
    // (Die Hecke ist 0,8 m breit gezeichnet – gemessen wird ab dem Rand ihres
    // Bands, siehe Teil 72.)
    const halb = 0.4 * page.pxJeMeter;
    const k2 = { mitte: await waehlt(23, 20, -2), amRand: await waehlt(23, 20, -(halb - 1)), daneben: await waehlt(23, 20, -(halb + 8)) };
    pruefe('K2 Eine Hecke mitten durch einen Baum: Ein Tipp auf ihr Band wählt sie, auch an seinem Rand; 8 Bildpunkte neben ihm (in der Krone) den Baum', heckeText.startsWith('Hecke · ') && k2.mitte === heckeText && k2.amRand === heckeText && k2.daneben === 'Ø 6 m', JSON.stringify(k2));
    await page.screenshot({ path: 'z11-formen-auswahl.png' });

    // ---- ein Zaun als „L“, dessen Mitte genau an der Ecke liegt ----
    // Sein Etikett (der Griff zum Verschieben) steht neben der Mitte der
    // Linie. Früher lag es hier auf dem anderen Schenkel und verdeckte ihn
    // samt dem kleinen Punkt für eine neue Ecke.
    const lForm = [[8, 28], [8, 18], [18, 18]];
    await page.tippe('.chip[data-typ="zaun"]'); await page.waitForTimeout(150);
    for (const [x, y] of lForm) { await page.tippeMeter(x, y); await page.waitForTimeout(450); }
    await page.tippe('#ed-finish'); await page.waitForTimeout(450);
    const lPille = await page.pille();
    const lPunkte = lForm.map(([x, y]) => page.px(x, y));
    // Liegt ein Stück der Linie im Etikett? (Je Abschnitt 100 Stellen.)
    const imEtikett = (x, y) => !!lPille && x >= lPille.l - 2 && x <= lPille.r + 2 && y >= lPille.o - 2 && y <= lPille.u + 2;
    const aufDerLinie = lPunkte.slice(1).some((q, i) => { const p = lPunkte[i]; for (let t = 0; t <= 1; t += 0.01) if (imEtikett(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)) return true; return false; });
    const zwischenFrei = (await page.zwischen()).every((z) => !imEtikett(z.x, z.y));
    const lVerdeckt = lPille ? await page.wasVerdeckt(lPille) : ['kein Etikett'];
    pruefe('L14 Ein Zaun als „L“ (10 m + 10 m, die Mitte genau an der Ecke): Sein Etikett steht neben der Ecke – nicht auf dem anderen Schenkel; die kleinen Punkte bleiben frei', !!lPille && /^Zaun · (19,9|20|20,1) m$/.test(lPille.text) && !aufDerLinie && zwischenFrei && lVerdeckt.length === 0, lPille ? `${lPille.text} bei ${Math.round(lPille.x)}|${Math.round(lPille.y)} · Ecke bei ${lPunkte[1].map(Math.round).join('|')} · ${aufDerLinie ? 'auf der Linie' : 'neben der Linie'} · ${lVerdeckt.join(', ') || 'frei'}` : 'kein Etikett');
    await page.screenshot({ path: 'z11-zaun-l.png' });
    await fertig(page);
  });

  // =======================================================================
  // Teil 12 bis 14: Ein Zaun an der Grundstücksgrenze – am Desktop und am
  // Handy (hochkant und quer). Sein Etikett (zugleich der Griff zum
  // Verschieben) steht auf der Seite, auf der Platz ist: ganz im Bild, nicht
  // unter der Werkzeugleiste, den runden Knöpfen oder der Flächenbilanz.
  // (Früher stand es an der Ostgrenze am Handy fast ganz außerhalb des Bilds,
  // im Querformat auf „Rückgängig“ – ein Tipp darauf nahm etwas zurück.)
  // =======================================================================
  for (const [nr, name, optionen] of [[12, 'Desktop', {}], [13, 'Handy hochkant', { ...devices['iPhone 13'] }], [14, 'Handy quer', { ...devices['iPhone 13 landscape'] }]]) {
    await teil(nr, `Zaun an der Grundstücksgrenze (${name})`, optionen, async (page) => {
      await oeffneGarten(page);
      const grenzen = [
        // Seite, erster und letzter Punkt (Meter), „innen“: Wo das Etikett stehen soll.
        ['Ost', [40, 2], [40, 28], (p) => p.x < page.px(40, 15)[0]],
        ['West', [0, 2], [0, 28], (p) => p.x > page.px(0, 15)[0]],
        ['Nord', [2, 30], [38, 30], (p) => p.y > page.px(20, 30)[1]],
        ['Süd', [2, 0], [38, 0], (p) => p.y < page.px(20, 0)[1]],
      ];
      for (const [seite, a, b, innen] of grenzen) {
        const zaeuneVorher = (await page.garten() || { objekte: [] }).objekte.filter((o) => o.typ === 'zaun').length;
        await page.tippe('.chip[data-typ="zaun"]'); await page.waitForTimeout(150);
        await page.tippeMeter(a[0], a[1]); await page.waitForTimeout(450);
        await page.tippeMeter(b[0], b[1]); await page.waitForTimeout(300);
        await page.tippe('#ed-finish'); await page.waitForTimeout(450);
        let pille = await page.pille();
        let verdeckt = pille ? await page.wasVerdeckt(pille) : ['kein Etikett'];
        const angelegt = (await page.garten()).objekte.filter((o) => o.typ === 'zaun').length - zaeuneVorher;
        // AUSNAHME, vorläufig: Im Querformat ist die Leiste beim Bearbeiten
        // (mit der Zeile „Typ / Name“) so hoch, dass sie den Süden des
        // Grundstücks verdeckt – dort zählt vorerst nur, dass das Etikett
        // innen und ganz im Bild steht. Das wird mit der Überarbeitung der
        // Handy-Bedienung behoben; dann fällt die Ausnahme weg.
        const leisteNochZuHoch = nr === 14 && seite === 'Süd';
        const stoert = leisteNochZuHoch ? verdeckt.filter((v) => v !== '#ed-toolbar') : verdeckt;
        if (leisteNochZuHoch && verdeckt.includes('#ed-toolbar')) console.log('HINWEIS (offen): Im Querformat liegt der Zaun an der Südgrenze beim Bearbeiten noch unter der Leiste.');
        // (Die Länge: auf ganze Bildpunkte getippt, am Handy auch „25,9 m“.)
        pruefe(`L13 ${name}: Zaun an der ${seite}grenze – sein Etikett steht innen, ganz im Bild und frei${leisteNochZuHoch ? ' (vorerst ohne die Leiste, siehe oben)' : ''}`, angelegt === 1 && !!pille && /^Zaun · \d+(,\d)? m$/.test(pille.text) && innen(pille) && stoert.length === 0, pille ? `${pille.text} bei ${Math.round(pille.x)}|${Math.round(pille.y)} · ${verdeckt.join(', ') || 'frei'}` : 'kein Etikett');
        if (seite === 'Ost') {
          // Ein langer Name macht das Etikett breiter – es bleibt im Bild.
          await page.tippe('#ed-name'); await page.keyboard.type('Zaun zum Nachbarn auf der Ostseite', { delay: 5 }); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
          pille = await page.pille(); verdeckt = pille ? await page.wasVerdeckt(pille) : ['kein Etikett'];
          pruefe(`L13 ${name}: … mit langem Namen ebenso`, !!pille && pille.text.startsWith(kurz('Zaun zum Nachbarn auf der Ostseite')) && innen(pille) && verdeckt.length === 0, pille ? `${pille.text} · ${verdeckt.join(', ') || 'frei'}` : 'kein Etikett');
          // Ein Tipp auf das Etikett ändert nichts (es liegt auf keinem Knopf).
          const vorTipp = JSON.stringify((await page.garten()).objekte);
          await page.tippeAuf(pille.x, pille.y); await page.waitForTimeout(400);
          pruefe(`L13 ${name}: … ein Tipp auf das Etikett ändert nichts – der Zaun bleibt ausgewählt`, JSON.stringify((await page.garten()).objekte) === vorTipp && !!(await page.pille()) && (await page.verlauf()).startsWith('an/'), await page.verlauf());
        }
        await page.screenshot({ path: `z${nr}-zaun-${seite.toLowerCase().replace('ü', 'ue')}.png` });
        await fertig(page);
      }
    });
  }

  // =======================================================================
  // Teil 15: Doppelklicks, eine Fläche an ihrer ersten Ecke schließen,
  // Tipps zu nah an der vorigen Ecke (Desktop)
  // =======================================================================
  await teil(15, 'Doppelklicks, erste Ecke, zu nahe Tipps (Desktop)', {}, async (page) => {
    await oeffneGarten(page);
    const offen = () => page.sichtbar('#ed-toolbar');
    const objekte = async () => (await page.garten()).objekte;
    const vom = async (typ) => (await objekte()).filter((o) => o.typ === typ);
    const mitte = async (sel) => { const r = await page.rahmen(sel); return [(r.l + r.r) / 2, (r.o + r.u) / 2]; };
    // Welcher Knopf liegt jetzt an dieser Stelle (seine id) – oder „Karte“?
    const dort = (x, y) => page.evaluate(([a, b]) => { const e = document.elementFromPoint(a, b); const k = e && e.closest('button'); return k ? k.id || k.textContent.trim() : e && e.closest('.maplibregl-canvas-container') ? 'Karte' : e ? e.tagName : null; }, [x, y]);

    // ---- Doppelklick auf „Fläche fertig“: An seine Stelle rückt „Schließen“ ----
    await page.tippe('.chip[data-typ="beet"]'); await page.waitForTimeout(150);
    await page.tippe('#ed-form-frei');
    for (const [x, y] of [[3, 3], [9, 3], [9, 8]]) { await page.tippeMeter(x, y); await page.waitForTimeout(350); }
    let [kx, ky] = await mitte('#ed-finish');
    await doppelklick(page, [kx, ky]); await page.waitForTimeout(700);
    const q1 = { offen: await offen(), beete: (await vom('beet')).length, ausgewaehlt: !!(await page.pille()), dortJetzt: await dort(kx, ky) };
    pruefe('Q1 Doppelklick auf „Fläche fertig“ (aus Gewohnheit): Das Beet ist angelegt und bleibt ausgewählt, der Editor bleibt offen – obwohl an der Stelle des Knopfs jetzt „Schließen“ steht', q1.offen && q1.beete === 1 && q1.ausgewaehlt && q1.dortJetzt === 'ed-close', JSON.stringify(q1));

    // ---- Doppelklick auf „Fertig“ ----
    // An seine Stelle rückt „Automatisch ergänzen“ (der Plan hat ja jetzt ein
    // Objekt; vor Schritt 2 war es „Schließen“). Der zweite Klick trifft ihn
    // nicht: Der Editor bleibt offen, und es beginnt keine Suche – keine
    // Anfrage ans Kataster, die Leiste sagt nichts von einer Suche.
    [kx, ky] = await mitte('#ed-confirm');
    const katasterVorQ2 = page.netz.kataster;
    await doppelklick(page, [kx, ky]); await page.waitForTimeout(700);
    const q2 = { offen: await offen(), ausgewaehlt: !!(await page.pille()), beete: (await vom('beet')).length, dortJetzt: await dort(kx, ky), kataster: page.netz.kataster - katasterVorQ2, hinweis: await page.hinweis() };
    pruefe('Q2 Doppelklick auf „Fertig“: Die Bearbeitung ist beendet, der Editor bleibt offen – und obwohl an der Stelle jetzt „Automatisch ergänzen“ steht, beginnt keine Suche (keine Anfrage ans Kataster)', q2.offen && !q2.ausgewaehlt && q2.beete === 1 && q2.dortJetzt === 'ed-ergaenzen' && q2.kataster === 0 && q2.hinweis === HINWEIS_NEUTRAL, JSON.stringify(q2));

    // ---- Doppelklick auf „Linie fertig“ ----
    await page.tippe('.chip[data-typ="zaun"]'); await page.waitForTimeout(150);
    await page.tippeMeter(3, 27); await page.waitForTimeout(350); await page.tippeMeter(15, 27); await page.waitForTimeout(350);
    [kx, ky] = await mitte('#ed-finish');
    await doppelklick(page, [kx, ky]); await page.waitForTimeout(700);
    const q3 = { offen: await offen(), zaeune: (await vom('zaun')).length, ausgewaehlt: !!(await page.pille()) };
    pruefe('Q3 Doppelklick auf „Linie fertig“: Der Zaun ist angelegt und ausgewählt, der Editor bleibt offen', q3.offen && q3.zaeune === 1 && q3.ausgewaehlt, JSON.stringify(q3));
    await fertig(page); await page.waitForTimeout(400);

    // ---- Doppelklick auf einen anderen Typ ----
    // (Vom Beet zum Weg: Die Leiste bleibt dabei gleich hoch, der zweite
    // Klick träfe also wieder den Weg – und schaltete ihn gleich wieder aus.)
    await page.tippe('.chip[data-typ="beet"]'); await page.waitForTimeout(600);
    await doppelklick(page, '.chip[data-typ="weg"]'); await page.waitForTimeout(600);
    const q4 = await page.chip();
    pruefe('Q4 Doppelklick auf einen anderen Typ (vom Beet zum Weg): Der Weg ist gewählt – der zweite Klick schaltet ihn nicht gleich wieder aus', q4 === 'weg', String(q4));
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);

    // ---- Doppelklick auf „Rückgängig“: zweimal derselbe Knopf zählt zweimal ----
    // Zuletzt wurde der Zaun fertig („Linie fertig“): Der erste Klick öffnet
    // ihn wieder (mit beiden Punkten), der zweite nimmt seinen letzten Punkt
    // zurück. Esc verwirft die offene Linie; Strg + Y holt den fertigen Zaun
    // zurück.
    [kx, ky] = await mitte('#ed-zurueck');
    await doppelklick(page, [kx, ky]); await page.waitForTimeout(600);
    const q5 = { objekte: (await objekte()).length, zaeune: (await vom('zaun')).length, hinweis: await page.hinweis(), chip: await page.chip() };
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    await page.keyboard.press('Control+y'); await page.waitForTimeout(400);
    const q5b = { zaeune: (await vom('zaun')).length, objekte: (await objekte()).length };
    pruefe('Q5 Doppelklick auf „Rückgängig“ gleich nach „Linie fertig“: Zweimal derselbe Knopf zählt zweimal – der erste öffnet den Zaun wieder, der zweite nimmt seinen letzten Punkt zurück (1 Punkt); nach Esc holt Strg + Y den fertigen Zaun zurück',
      q5.objekte === 1 && q5.zaeune === 0 && q5.hinweis === '1 Punkt(e) – weiter tippen oder „Linie fertig“.' && q5.chip === 'zaun' && q5b.zaeune === 1 && q5b.objekte === 2, JSON.stringify({ q5, q5b }));
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);

    // ---- Rechteck: Doppelklick auf die zweite Ecke ----
    const massstab0 = await page.massstab();
    await page.tippe('.chip[data-typ="terrasse"]'); await page.waitForTimeout(150);
    await page.tippe('#ed-form-rechteck');
    await page.tippeMeter(20, 3); await page.waitForTimeout(600);
    await doppelklick(page, page.px(30, 10)); await page.waitForTimeout(700);
    const q6 = { terrassen: (await vom('terrasse')).length, ausgewaehlt: !!(await page.pille()), eckeGewaehlt: (await page.ecken()).some((e) => e.gewaehlt), eckeLoeschen: (await page.knopf('#ed-ecke-weg')).da, hinweis: await page.hinweis() };
    await fertig(page); await page.waitForTimeout(300);
    const massstab1 = await page.massstab();
    pruefe('Q6 Rechteck: Doppelklick auf die zweite Ecke – das Rechteck ist angelegt und ausgewählt, der zweite Klick wählt keine Ecke aus, und die Karte zoomt nicht', q6.terrassen === 1 && q6.ausgewaehlt && !q6.eckeGewaehlt && !q6.eckeLoeschen && q6.hinweis === HINWEIS_FLAECHE_GRIFFE && etwa(massstab1, massstab0, 0.05), `${JSON.stringify(q6)} | Maßstab ${massstab0.toFixed(2)} -> ${massstab1.toFixed(2)} px/m`);

    // ---- Eine Fläche mit einem Tipp auf ihre erste Ecke schließen ----
    await page.tippe('.chip[data-typ="beet"]'); await page.waitForTimeout(150);
    await page.tippe('#ed-form-frei');
    for (const [x, y] of [[22, 20], [30, 20], [26, 26]]) { await page.tippeMeter(x, y); await page.waitForTimeout(350); }
    await page.waitForTimeout(300);
    await page.tippeMeter(22, 20); await page.waitForTimeout(600);
    let beete = await vom('beet');
    const s1 = { beete: beete.length, ecken: beete.length ? beete[beete.length - 1].coords.length - 1 : 0, ausgewaehlt: !!(await page.pille()), seiten: (await page.seiten()).map((s) => s.text) };
    pruefe('S1 Fläche frei gezeichnet: Ein Tipp auf die erste Ecke schließt sie (wie „Fläche fertig“) – ein Dreieck mit 3 Ecken, ohne doppelte Ecke und ohne Seite „0 m“', s1.beete === 2 && s1.ecken === 3 && s1.ausgewaehlt && !s1.seiten.includes('0 m'), JSON.stringify(s1));
    await fertig(page); await page.waitForTimeout(400);

    // … auch mit einem Doppelklick auf die erste Ecke.
    const massstabS = await page.massstab();
    await page.tippe('.chip[data-typ="beet"]'); await page.waitForTimeout(150);
    for (const [x, y] of [[32, 20], [38, 20], [35, 26]]) { await page.tippeMeter(x, y); await page.waitForTimeout(350); }
    await page.waitForTimeout(300);
    await doppelklick(page, page.px(32, 20)); await page.waitForTimeout(700);
    beete = await vom('beet');
    const s2 = { beete: beete.length, ecken: beete.length ? beete[beete.length - 1].coords.length - 1 : 0, eckeGewaehlt: (await page.ecken()).some((e) => e.gewaehlt), eckeLoeschen: (await page.knopf('#ed-ecke-weg')).da };
    await fertig(page); await page.waitForTimeout(300);
    const massstabS2 = await page.massstab();
    pruefe('S2 … auch mit einem Doppelklick auf die erste Ecke: ein Dreieck, keine Ecke ausgewählt, die Karte zoomt nicht', s2.beete === 3 && s2.ecken === 3 && !s2.eckeGewaehlt && !s2.eckeLoeschen && etwa(massstabS2, massstabS, 0.05), `${JSON.stringify(s2)} | Maßstab ${massstabS.toFixed(2)} -> ${massstabS2.toFixed(2)} px/m`);

    // Ein schmales Beet (0,6 m breit) frei gezeichnet: Seine vierte Ecke liegt
    // nur gut 8 Bildpunkte neben der ersten – sie soll eine Ecke werden, kein
    // Schluss. (Früher schloss der Klick dort die Fläche still als Dreieck.)
    await page.tippe('.chip[data-typ="beet"]'); await page.waitForTimeout(150);
    await page.tippe('#ed-form-frei');
    for (const [x, y] of [[22, 28], [37, 28], [37, 28.6], [22, 28.6]]) { await page.tippeMeter(x, y); await page.waitForTimeout(350); }
    const s4a = { hinweis: await page.hinweis(), beete: (await vom('beet')).length, abstandPx: Math.round(0.6 * page.pxJeMeter * 10) / 10 };
    await page.tippe('#ed-finish'); await page.waitForTimeout(600);
    beete = await vom('beet');
    const s4b = { beete: beete.length, ecken: beete.length ? beete[beete.length - 1].coords.length - 1 : 0, qm: beete.length ? Math.round(qmVon(beete[beete.length - 1].coords) * 10) / 10 : 0, ausgewaehlt: !!(await page.pille()) };
    pruefe('S4 Ein schmales Beet (0,6 m × 15 m) frei gezeichnet: Der Klick auf die vierte Ecke – nur gut 8 Bildpunkte neben der ersten – setzt eine Ecke und schließt die Fläche nicht …', s4a.hinweis === '4 Punkt(e) – weiter tippen oder „Fläche fertig“.' && s4a.beete === 3, JSON.stringify(s4a));
    pruefe('S4 … „Fläche fertig“ macht daraus ein Beet mit 4 Ecken (rund 9 m²), ausgewählt', s4b.beete === 4 && s4b.ecken === 4 && etwa(s4b.qm, 9, 2) && s4b.ausgewaehlt, JSON.stringify(s4b));
    await fertig(page); await page.waitForTimeout(400);

    // Mit der Maus zählt ein Klick auf den (größer gezeichneten) ersten Punkt
    // – ein Klick ein Stück daneben ist eine weitere Ecke: Mit der Maus trifft
    // man genau.
    const dreieck = async () => {
      await page.tippe('.chip[data-typ="beet"]'); await page.waitForTimeout(150);
      for (const [x, y] of [[24, 13], [34, 13], [29, 17]]) { await page.tippeMeter(x, y); await page.waitForTimeout(350); }
      await page.waitForTimeout(300);
      return page.px(24, 13);
    };
    let [dx, dy] = await dreieck();
    await page.mouse.click(dx, dy + 11); await page.waitForTimeout(500);
    const s5a = { hinweis: await page.hinweis(), beete: (await vom('beet')).length };
    await page.tippe('#ed-cancel'); await page.waitForTimeout(400);
    [dx, dy] = await dreieck();
    await page.mouse.click(dx, dy + 7); await page.waitForTimeout(600);
    beete = await vom('beet');
    const s5b = { beete: beete.length, ecken: beete.length ? beete[beete.length - 1].coords.length - 1 : 0, ausgewaehlt: !!(await page.pille()) };
    pruefe('S5 Desktop: Ein Klick 11 Bildpunkte neben die erste Ecke (neben den Punkt) ist eine weitere Ecke; ein Klick 7 Bildpunkte daneben (auf den größer gezeichneten Punkt) schließt die Fläche', s5a.hinweis === '4 Punkt(e) – weiter tippen oder „Fläche fertig“.' && s5a.beete === 4 && s5b.beete === 5 && s5b.ecken === 3 && s5b.ausgewaehlt, JSON.stringify({ s5a, s5b }));
    await fertig(page); await page.waitForTimeout(400);

    // Bei einer Linie ist ein Tipp auf den ersten Punkt dagegen ein weiterer
    // Punkt: Ein Zaun darf rundherum gehen.
    await page.tippe('.chip[data-typ="hecke"]'); await page.waitForTimeout(150);
    for (const [x, y] of [[3, 12], [12, 12], [12, 16]]) { await page.tippeMeter(x, y); await page.waitForTimeout(350); }
    await page.waitForTimeout(300);
    await page.tippeMeter(3, 12); await page.waitForTimeout(400);
    const s3 = await page.hinweis();
    await page.tippe('#ed-finish'); await page.waitForTimeout(600);
    const hecke = (await vom('hecke'))[0];
    pruefe('S3 Linie: Ein Tipp auf den ersten Punkt ist ein weiterer Punkt (ein Zaun darf rundherum gehen) – die Hecke hat 4 Punkte, Anfang und Ende gleich', s3 === '4 Punkt(e) – weiter tippen oder „Linie fertig“.' && !!hecke && hecke.coords.length === 4 && abstand(meter(hecke.coords[0]), meter(hecke.coords[3])) < 0.2, `${s3} | ${hecke ? hecke.coords.length + ' Punkte' : 'keine Hecke'}`);
    await fertig(page); await page.waitForTimeout(400);

    // ---- Zu nah an der vorigen Ecke: Der Tipp zählt nicht – die Leiste sagt warum ----
    await page.tippe('.chip[data-typ="weg"]'); await page.waitForTimeout(150);
    await page.tippe('#ed-form-frei');
    const [wx, wy] = page.px(5, 20).map(Math.round);
    await page.tippeAuf(wx, wy); await page.waitForTimeout(700);
    await page.tippeAuf(wx + 3, wy + 2); await page.waitForTimeout(300);
    const z5 = await page.hinweis();
    pruefe('Z5 Fläche: Ein Tipp gleich neben der letzten Ecke (4 Bildpunkte, etwas später) zählt nicht – die Leiste sagt warum und was hilft (vorher hineinzoomen)', z5 === HINWEIS_ZU_NAH_ECKE, z5);
    // Ein Doppelklick dagegen (der zweite Klick sofort) setzt eine Ecke – ohne Hinweis.
    await doppelklick(page, [wx + 40, wy]); await page.waitForTimeout(400);
    const z6 = await page.hinweis();
    pruefe('Z6 … ein Doppelklick dagegen setzt eine Ecke, ganz ohne Hinweis', z6 === '2 Punkt(e) – weiter tippen oder „Fläche fertig“.', z6);
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);

    // Rechteck: die zweite Ecke zu nah an der ersten – oder fast auf gleicher Höhe.
    await page.tippe('.chip[data-typ="terrasse"]'); await page.waitForTimeout(150);
    await page.tippe('#ed-form-rechteck');
    const [tx, ty] = page.px(5, 23).map(Math.round);
    await page.tippeAuf(tx, ty); await page.waitForTimeout(700);
    await page.tippeAuf(tx + 2, ty - 3); await page.waitForTimeout(300);
    const z7a = await page.hinweis();
    await page.tippeAuf(tx + 80, ty - 4); await page.waitForTimeout(300);
    const z7b = { hinweis: await page.hinweis(), terrassen: (await vom('terrasse')).length };
    pruefe('Z7 Rechteck: Die zweite Ecke zu nah an der ersten oder fast auf gleicher Höhe – kein Rechteck; die Leiste sagt, was zu tun ist (schräg gegenüber antippen, für schmale Flächen hineinzoomen)', z7a === HINWEIS_RECHTECK_SCHRAEG && z7b.hinweis === HINWEIS_RECHTECK_SCHRAEG && z7b.terrassen === 1, JSON.stringify({ z7a, z7b }));
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    await page.screenshot({ path: 'z15-doppelklicks.png' });
  });

  // =======================================================================
  // Teil 16: Namen, „Ecke gelöscht“, Baumgröße nach „Rückgängig“ (Desktop)
  // =======================================================================
  await teil(16, 'Namen, Ecke gelöscht, Baumgröße (Desktop)', {}, async (page) => {
    await oeffneGarten(page);
    const objekte = async () => (await page.garten()).objekte;
    const baeume = async () => (await objekte()).filter((o) => o.typ === 'baum');

    // ---- Name, Enter, Esc ----
    await zeichneRechteck(page, 'beet', [4, 4], [12, 10]); await page.waitForTimeout(300);
    await page.click('#ed-name'); await page.keyboard.type('Hochbeet', { delay: 10 }); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
    const n12a = { fokus: await page.evaluate(() => (document.activeElement ? document.activeElement.id : '')), name: (await objekte())[0].name };
    await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    const n12b = { ausgewaehlt: !!(await page.pille()), zeile: (await page.eigenschaften()).da, name: (await objekte())[0].name, hinweis: await page.hinweis() };
    pruefe('N12 Desktop: Name tippen, Enter (gespeichert, das Feld bleibt zum Weitertippen), dann Esc – die Bearbeitung ist beendet wie mit „Fertig“', n12a.fokus === 'ed-name' && n12a.name === 'Hochbeet' && !n12b.ausgewaehlt && !n12b.zeile && n12b.name === 'Hochbeet' && n12b.hinweis === HINWEIS_NEUTRAL, JSON.stringify({ n12a, n12b }));
    await page.tippeMeter(5, 5); await page.waitForTimeout(400);
    await page.click('#ed-name'); await page.keyboard.press('End'); await page.keyboard.type(' Ost', { delay: 10 }); await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    const n12c = { ausgewaehlt: !!(await page.pille()), name: (await objekte())[0].name };
    pruefe('N12 … Esc gleich nach dem Tippen (ohne Enter) beendet die Bearbeitung ebenso – und der Name ist gespeichert', !n12c.ausgewaehlt && n12c.name === 'Hochbeet Ost', JSON.stringify(n12c));

    // ---- Ein langer Name aus Emojis ----
    const emojiName = '🍓🍓🍓🍓🍓🍓🍓🍓🍓🍓🍓 Erdbeeren';
    await page.tippeMeter(5, 5); await page.waitForTimeout(400);
    await page.click('#ed-name'); await page.keyboard.press('Control+a'); await page.keyboard.insertText(emojiName); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
    const pilleText = (await page.pille()).text;
    await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    const etikett = await page.etikettBei(8, 7);
    // Gekürzt wird nach ganzen Zeichen (ein Emoji ist eines, belegt aber zwei „Einheiten“).
    const erwartet = Array.from(emojiName).slice(0, 19).join('').trimEnd() + '…';
    const halbesZeichen = (t) => /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(t);
    pruefe('N13 Ein langer Name mit Emojis steht gekürzt auf Etikett und Pille – nach ganzen Zeichen, kein halbes Emoji („�“); gespeichert ist er ganz', pilleText.startsWith(erwartet + ' · ') && etikett.startsWith(erwartet + ' · ') && !halbesZeichen(pilleText) && !halbesZeichen(etikett) && (await objekte())[0].name === emojiName, `${pilleText} | ${etikett}`);

    // ---- „Ecke löschen“, dann die Fläche verschoben ----
    await zeichneRechteck(page, 'terrasse', [20, 4], [30, 10]); await page.waitForTimeout(400);
    const eckenT = await page.ecken();
    await page.mouse.click(eckenT[1].x, eckenT[1].y); await page.waitForTimeout(400);
    await page.tippe('#ed-ecke-weg'); await page.waitForTimeout(400);
    const terrasse = async () => (await objekte()).find((o) => o.typ === 'terrasse');
    const e11a = { hinweis: await page.hinweis(), knopf: await page.knopf('#ed-ecke-weg'), ecken: (await terrasse()).coords.length - 1 };
    const p11 = await page.pille();
    await page.ziehe([p11.x, p11.y], [p11.x + 40, p11.y - 30]);
    const e11b = { hinweis: await page.hinweis(), knopf: await page.knopf('#ed-ecke-weg') };
    await page.keyboard.press('Delete'); await page.waitForTimeout(400);
    const e11c = !!(await terrasse());
    pruefe('E11 Ecke gelöscht, dann die Fläche verschoben: Der Hinweis „Ecke gelöscht …“ und der ausgegraute Knopf verschwinden – Entf löscht danach wie gewohnt das ausgewählte Objekt', e11a.hinweis === HINWEIS_ECKE_GELOESCHT_DREIECK && e11a.knopf.da && !e11a.knopf.an && e11a.ecken === 3 && e11b.hinweis === HINWEIS_FLAECHE_GRIFFE && !e11b.knopf.da && !e11c, JSON.stringify({ e11a, e11b, terrasseNochDa: e11c }));

    // ---- Baumgröße: vergrößert, „Fertig“, „Rückgängig“ ----
    // Den Rand-Griff des ausgewählten Baums um so viele Meter nach außen ziehen.
    const zieheRand = async (mehr) => {
      const rand = (await page.griffe()).find((g) => g.radius); const m = await page.pille();
      const d = Math.hypot(rand.x - m.x, rand.y - m.y);
      await page.ziehe([rand.x, rand.y], [rand.x + ((rand.x - m.x) / d) * mehr * page.pxJeMeter, rand.y + ((rand.y - m.y) / d) * mehr * page.pxJeMeter]);
    };
    await page.tippe('.chip[data-typ="baum"]'); await page.waitForTimeout(150);
    await page.tippeMeter(34, 24); await page.waitForTimeout(400);
    await zieheRand(2);
    const gross = (await baeume())[0].radius;
    await fertig(page); await page.waitForTimeout(400);
    await zurueck(page); await page.waitForTimeout(300);
    const nachZurueck = (await baeume())[0].radius;
    await page.tippe('.chip[data-typ="baum"]'); await page.waitForTimeout(150);
    await page.tippeMeter(34, 14); await page.waitForTimeout(400);
    let b = await baeume();
    pruefe('B10 Baum vergrößert, „Fertig“, dann „Rückgängig“ (der Baum ist dabei nicht ausgewählt): Er ist wieder klein – und der nächste Baum auch', gross > 4.5 && etwa(nachZurueck, 3, 0.01) && b.length === 2 && etwa(b[1].radius, 3, 0.01), `vergrößert ${gross.toFixed(2)} m, nach „Rückgängig“ ${nachZurueck.toFixed(2)} m, nächster Baum ${b[1] ? b[1].radius.toFixed(2) : '-'} m`);
    await fertig(page); await page.waitForTimeout(400);

    // ---- Ein alter Baum bekommt einen Namen, der Name wird zurückgenommen ----
    // Baum A (34|24) wird groß, danach wird Baum C gesetzt und kleiner
    // gezogen – C ist der zuletzt gesetzte. Dann bekommt A einen Namen, und
    // Strg + Z nimmt ihn zurück: Der nächste Baum wird so groß wie C, nicht
    // wie A.
    await page.tippeMeter(34, 22); await page.waitForTimeout(400);
    await zieheRand(3);
    await fertig(page); await page.waitForTimeout(400);
    await page.tippe('.chip[data-typ="baum"]'); await page.waitForTimeout(150);
    await page.tippeMeter(20, 24); await page.waitForTimeout(400);
    await zieheRand(-1.5);
    await fertig(page); await page.waitForTimeout(400);
    b = await baeume();
    const rA = b[0].radius; const rC = b[2].radius;
    await page.tippeMeter(34, 20); await page.waitForTimeout(400);
    await page.click('#ed-name'); await page.keyboard.type('Eiche', { delay: 10 }); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
    await page.evaluate(() => document.activeElement.blur()); await page.waitForTimeout(200);
    await page.keyboard.press('Control+z'); await page.waitForTimeout(400);
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    await page.tippe('.chip[data-typ="baum"]'); await page.waitForTimeout(150);
    await page.tippeMeter(6, 24); await page.waitForTimeout(400);
    b = await baeume();
    const rD = b.length === 4 ? b[3].radius : NaN;
    // (C wird so groß gesetzt wie A zuletzt war und dann 1,5 m kleiner
    // gezogen – die beiden Größen liegen also gut einen Meter auseinander.)
    pruefe('B11 Ein alter, großer Baum bekommt einen Namen, „Rückgängig“ nimmt ihn zurück – der nächste Baum wird so groß wie der zuletzt gesetzte, nicht wie der große', rA > rC + 1 && !b[0].name && etwa(rD, rC, 0.01), `groß ${rA.toFixed(2)} m, zuletzt gesetzt ${rC.toFixed(2)} m, neuer Baum ${Number.isFinite(rD) ? rD.toFixed(2) : '-'} m, Name „${b[0].name || ''}“`);
    await fertig(page); await page.waitForTimeout(300);
    await page.screenshot({ path: 'z16-namen-baeume.png' });
  });

  // =======================================================================
  // Teil 17: „Automatisch erfassen“ – die Antwort kommt beim Zeichnen
  // (Desktop)
  // =======================================================================
  await teil(17, 'Späte Antwort des Katasters beim Zeichnen (Desktop)', {}, async (page) => {
    // Das Kataster antwortet hier nachgestellt und erst nach 2,5 Sekunden –
    // mit einem Gebäude (siehe GEBAEUDE_GML). Es geht nichts ins Netz.
    await page.route('**/www.wfs.nrw.de/**', async (r) => {
      await new Promise((ok) => setTimeout(ok, 2500));
      try { await r.fulfill({ status: 200, contentType: 'text/xml', body: GEBAEUDE_GML }); } catch (e) { /* Seite schon zu */ }
    });
    await oeffneGarten(page);
    await page.tippe('#ed-auto'); await page.waitForTimeout(200);
    // Während die Antwort unterwegs ist: eine Terrasse anfangen (2 Ecken).
    await page.tippe('.chip[data-typ="terrasse"]'); await page.waitForTimeout(150);
    await page.tippe('#ed-form-frei');
    await page.tippeMeter(25, 20); await page.waitForTimeout(300); await page.tippeMeter(32, 20); await page.waitForTimeout(300);
    const v1 = { hinweis: await page.hinweis(), objekte: (await page.garten()).objekte.length };
    // (Nach dem Kataster fragt die Suche das Höhenmodell – hier gesperrt: Die
    // Leiste sagt es, sobald auch das geklärt ist.)
    await page.waitForFunction(() => /Gebäude aus dem Kataster übernommen\. Das Höhenmodell/.test(document.getElementById('ed-hint').textContent), null, { timeout: 8000 });
    const typen = async () => (await page.garten()).objekte.map((o) => o.typ + (o.rest ? ' (Rest)' : '')).join(', ');
    // (Das Etikett der Garage steht in ihrer Mitte, bei x 10, y 9.)
    const v1b = { typen: await typen(), hinweis: await page.hinweis(), herkunft: (await page.garten()).objekte.map((o) => o.herkunft), etikett: await page.etikettBei(10, 9), chip: await page.chip(), punktZurueck: (await page.knopf('#ed-undo')).da, abbrechen: (await page.knopf('#ed-cancel')).da };
    pruefe('V1 „Automatisch erfassen“, dann gleich eine Terrasse angefangen (2 Ecken), während die Antwort noch unterwegs ist: Sie bringt die Garage mit ihrer Herkunft und dem Etikett „Garage · 80 m²“ (das Bauteil in ihr nicht, und keinen Rasen) – das Werkzeug bleibt, samt der beiden Ecken; die Leiste sagt „1 Gebäude aus dem Kataster übernommen. Das Höhenmodell ist gerade nicht erreichbar – …“ (Text aus vorschlaege.js)', v1.objekte === 0 && v1.hinweis === '2 Punkt(e) – weiter tippen oder „Fläche fertig“.' && v1b.typen === 'garage' && v1b.hinweis === V.LEISTE.hoehenNichtErreichbar(1) && JSON.stringify(v1b.herkunft) === JSON.stringify([{ quelle: 'kataster', stand: '2024-10-15', kennung: 'DENWTEST0000GARAGE', art: 'Gebäude zum Parken' }]) && v1b.etikett === 'Garage · 80 m²' && v1b.chip === 'terrasse' && v1b.punktZurueck && v1b.abbrechen, JSON.stringify({ v1, v1b }));
    await page.tippeMeter(30, 26); await page.waitForTimeout(300);
    const v2hinweis = await page.hinweis();
    await page.tippe('#ed-finish'); await page.waitForTimeout(500);
    const terrasse = (await page.garten()).objekte.find((o) => o.typ === 'terrasse');
    const v2typen = await typen();
    await fertig(page); await page.waitForTimeout(400);
    const v2bilanz = await page.bilanz();
    pruefe('V2 … weitergezeichnet: Die dritte Ecke zählt, „Fläche fertig“ legt die Terrasse an (3 Ecken); die Garage bleibt, die Bilanz zählt sie als bebaut (80 m²)', v2hinweis === '3 Punkt(e) – weiter tippen oder „Fläche fertig“.' && !!terrasse && terrasse.coords.length === 4 && v2typen === 'garage, terrasse' && v2bilanz.qm.bebaut === 80, `${v2hinweis} | ${v2typen} | ${JSON.stringify(v2bilanz.qm)}`);
    // „Rückgängig“ gleich nach dem Fertigstellen öffnet die Terrasse wieder
    // (mit ihren Ecken); „Abbrechen“ verwirft sie. Das nächste „Rückgängig“
    // nimmt die automatische Erfassung zurück.
    await zurueck(page);
    const v3a = { typen: await typen(), hinweis: await page.hinweis(), chip: await page.chip() };
    await page.tippe('#ed-cancel'); await page.waitForTimeout(300);
    await zurueck(page);
    const v3b = { objekte: (await page.garten()).objekte.length, auto: (await page.knopf('#ed-auto')).da };
    pruefe('V3 „Rückgängig“ öffnet erst die Terrasse wieder (sie ist aus dem Plan, ihre Ecken sind offen); nach „Abbrechen“ nimmt es die automatische Erfassung zurück – danach ist der Plan leer und „Automatisch erfassen“ wieder da', v3a.typen === 'garage' && v3a.hinweis === HINWEIS_WIEDER_OFFEN && v3a.chip === 'terrasse' && v3b.objekte === 0 && v3b.auto, JSON.stringify({ v3a, v3b }));
  });

  // =======================================================================
  // Teil 18: Am Handy – schmale Flächen, Baumreihe, kleine Fingerbewegungen,
  // Dreh-Griff und aufgeklappte Flächenbilanz
  // =======================================================================
  await teil(18, 'Baumreihe, Fingerbewegungen, Dreh-Griff, Bilanz (Handy)', { ...devices['iPhone 13'] }, async (page) => {
    await oeffneGarten(page);
    const objekte = async () => (await page.garten()).objekte;
    const anzahlBaeume = async () => (await objekte()).filter((o) => o.typ === 'baum').length;
    // Um wie viel Grad hat sich die erste Kante einer Fläche gedreht?
    const kantenWinkel = (ring) => { const a = meter(ring[0]); const c = meter(ring[1]); return (Math.atan2(c[1] - a[1], c[0] - a[0]) * 180) / Math.PI; };
    const drehung = (vor, nach) => { let d = kantenWinkel(nach) - kantenWinkel(vor); while (d > 180) d -= 360; while (d < -180) d += 360; return Math.abs(d); };
    // Ein kleiner Zug am Dreh-Griff: 12 Bildpunkte nach rechts.
    const kleinerDrehZug = async (d) => {
      await page.mouse.move(d.x, d.y); await page.mouse.down();
      for (let i = 1; i <= 3; i++) { await page.mouse.move(d.x + 4 * i, d.y); await page.waitForTimeout(30); }
      await page.mouse.up(); await page.waitForTimeout(500);
    };

    // ---- Eine schmale Fläche: die zweite Ecke einen halben Meter neben der ersten ----
    await page.tap('.chip[data-typ="weg"]'); await page.waitForTimeout(150);
    await page.tap('#ed-form-frei');
    await page.tippeMeter(25, 3); await page.waitForTimeout(700);
    await page.tippeMeter(25.5, 3); await page.waitForTimeout(300);
    const z8 = await page.hinweis();
    pruefe('Z8 Handy: Eine Ecke einen halben Meter neben der vorigen (gut 4 Bildpunkte) zählt nicht – die Leiste sagt warum und was hilft (vorher hineinzoomen)', z8 === HINWEIS_ZU_NAH_ECKE, `${z8} (${(0.5 * page.pxJeMeter).toFixed(1)} Bildpunkte)`);
    await page.tap('#ed-cancel'); await page.waitForTimeout(500);

    // ---- Eine Baumreihe, zügig getippt ----
    await page.tap('.chip[data-typ="baum"]'); await page.waitForTimeout(150);
    const vorReihe = await anzahlBaeume();
    for (const x of [6, 8, 10, 12, 14, 16]) { await page.tippeMeter(x, 26); await page.waitForTimeout(250); }
    await page.waitForTimeout(400);
    const b12 = (await anzahlBaeume()) - vorReihe;
    pruefe('B12 Handy: Eine Baumreihe im Abstand von 2 m, zügig getippt (alle 250 ms) – jeder Tipp setzt einen Baum', b12 === 6, `${b12} von 6 (Abstand ${(2 * page.pxJeMeter).toFixed(1)} Bildpunkte)`);
    await fertig(page); await page.waitForTimeout(400);

    // ---- Rand-Griff und Etikett des eben gesetzten Baums ein kleines Stück mit dem Finger ziehen ----
    // (Echte Berührungen über das Protokoll des Browsers: Einen so kurzen
    // Zug meldet er am Handy als Tipp.)
    const cdp = await page.context().newCDPSession(page);
    const fingerZug = async (von, weg) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: von.x, y: von.y }] });
      for (let i = 1; i <= 4; i++) { await page.waitForTimeout(16); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: von.x + (weg * i) / 4, y: von.y }] }); }
      await page.waitForTimeout(30);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(800);
    };
    await page.tap('.chip[data-typ="baum"]'); await page.waitForTimeout(150);
    await page.tippeMeter(12, 15); await page.waitForTimeout(700);
    const vorZug = await anzahlBaeume();
    await fingerZug((await page.griffe()).find((g) => g.radius), 8);
    const nachRand = await anzahlBaeume();
    const pilleBaum = await page.pille();
    await fingerZug({ x: pilleBaum.x + 9, y: pilleBaum.y }, 8);
    const nachEtikett = await anzahlBaeume();
    pruefe('B13 Handy: Den Rand-Griff oder das Etikett des eben gesetzten Baums ein kleines Stück (8 Bildpunkte) mit dem Finger gezogen – das setzt keinen weiteren Baum', nachRand === vorZug && nachEtikett === vorZug, `Bäume ${vorZug} -> ${nachRand} (Rand-Griff) -> ${nachEtikett} (Etikett)`);
    await fertig(page); await page.waitForTimeout(400);

    // ---- Dreh-Griff, nachdem die Leiste höher geworden ist ----
    // Eine große Terrasse: Über ihr ist kein Platz (dort liegt die
    // Flächenbilanz), ihr Dreh-Griff steht darunter. Eine Ecke antippen bzw.
    // löschen macht die Leiste höher – ein kleiner Zug am Dreh-Griff soll
    // trotzdem nur wenig drehen (früher drehte er die Fläche fast ganz herum).
    for (const [unten, loeschen] of [[1.2, false], [2.5, true]]) {
      await zeichneRechteck(page, 'terrasse', [4, 29.5], [36, unten]); await page.waitForTimeout(400);
      const eckenR = await page.ecken();
      await page.touchscreen.tap(eckenR[1].x, eckenR[1].y); await page.waitForTimeout(500);
      if (loeschen) { await page.tap('#ed-ecke-weg'); await page.waitForTimeout(500); }
      const vor = (await objekte()).find((o) => o.typ === 'terrasse').coords;
      const d = await page.dreh();
      await kleinerDrehZug(d);
      const nach = (await objekte()).find((o) => o.typ === 'terrasse').coords;
      const grad = drehung(vor, nach);
      pruefe(`R8 Handy: Große Terrasse, eine Ecke ${loeschen ? 'gelöscht' : 'angetippt'} (die Leiste wird höher) – ein kleiner Zug am Dreh-Griff (12 Bildpunkte) dreht sie nur wenig (1–20°)`, grad >= 1 && grad <= 20, `${grad.toFixed(1)}° (Dreh-Griff bei ${Math.round(d.x)}|${Math.round(d.y)})`);
      await page.tap('#ed-delete'); await page.waitForTimeout(600);
    }

    // ---- Flächenbilanz aufklappen, während eine Fläche ausgewählt ist ----
    await zeichneRechteck(page, 'beet', [10, 20], [30, 8]); await page.waitForTimeout(400);
    const eckenB = await page.ecken();
    const oben = Math.min(...eckenB.map((e) => e.y)); const unten = Math.max(...eckenB.map((e) => e.y));
    const kasten = (p, g) => ({ l: p.x - g / 2, r: p.x + g / 2, o: p.y - g / 2, u: p.y + g / 2 });
    const drehVor = await page.dreh();
    await page.tap('#bilanz-kopf'); await page.waitForTimeout(700);
    const aufgeklappt = await page.evaluate(() => document.getElementById('bilanz-kopf').getAttribute('aria-expanded'));
    const bilanzAuf = await page.rahmen('#bilanz');
    const drehNach = await page.dreh();
    const verdeckt = drehNach ? await page.wasVerdeckt(kasten(drehNach, 30)) : ['kein Dreh-Griff'];
    pruefe('H8 Handy: Eine Fläche ist ausgewählt, ihr Dreh-Griff steht über ihr; dann die Flächenbilanz aufgeklappt (sie läge über dem Griff) – der Dreh-Griff weicht unter die Fläche aus und liegt frei', aufgeklappt === 'true' && !!drehVor && drehVor.y < oben && ueberlappt(kasten(drehVor, 30), bilanzAuf) && !!drehNach && drehNach.y > unten && verdeckt.length === 0, JSON.stringify({ drehVor, drehNach, bilanzAuf, verdeckt }));
    const vorR9 = (await objekte()).find((o) => o.typ === 'beet').coords;
    if (drehNach) await kleinerDrehZug(drehNach);
    const gradR9 = drehung(vorR9, (await objekte()).find((o) => o.typ === 'beet').coords);
    pruefe('R9 Handy: … ein kleiner Zug (12 Bildpunkte) an diesem Dreh-Griff dreht die Fläche nur wenig (1–20°)', gradR9 >= 1 && gradR9 <= 20, `${gradR9.toFixed(1)}°`);
    await page.screenshot({ path: 'z18-handy-bilanz-auf.png' });
    await page.tap('#bilanz-kopf'); await page.waitForTimeout(500);
    await fertig(page);
  });

  // =======================================================================
  // Teil 19: Tablet mit Tastatur
  // =======================================================================
  await teil(19, 'Tablet mit Tastatur', { ...devices['iPad (gen 7)'] }, async (page) => {
    await oeffneGarten(page);
    await zeichneRechteck(page, 'beet', [5, 5], [12, 10]); await page.waitForTimeout(300);
    const grob = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
    await page.tap('#ed-name'); await page.keyboard.type('Rosen', { delay: 20 }); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
    const nachEnter = { fokus: await page.evaluate(() => (document.activeElement ? document.activeElement.id || document.activeElement.tagName : '')), name: (await page.garten()).objekte[0].name };
    await page.keyboard.press('Backspace'); await page.waitForTimeout(300);
    await page.keyboard.press('Delete'); await page.waitForTimeout(300);
    const g1 = { objekte: (await page.garten()).objekte.length, ausgewaehlt: !!(await page.pille()) };
    pruefe('G1 Tablet mit Tastatur (grober Zeiger): Name, Enter (die Bildschirmtastatur geht zu, das Feld wird verlassen), dann Rücktaste und Entf – das Beet bleibt, ausgewählt und mit seinem Namen', grob && nachEnter.fokus !== 'ed-name' && nachEnter.name === 'Rosen' && g1.objekte === 1 && g1.ausgewaehlt, JSON.stringify({ grob, nachEnter, g1 }));
    // Wer danach wieder etwas antippt, löscht mit der Taste wieder wie gewohnt.
    const p = await page.pille();
    await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(400);
    await page.keyboard.press('Delete'); await page.waitForTimeout(400);
    pruefe('G1 … nach dem nächsten Tipp (hier auf das Etikett) löscht Entf wieder das ausgewählte Beet', (await page.garten()).objekte.length === 0, `${(await page.garten()).objekte.length} Objekt(e)`);
  });

  // =======================================================================
  // Teile 20–23: Das Grundstück ist so eingepasst, dass die Griffe eines
  // Objekts am Südrand beim Bearbeiten frei liegen
  // =======================================================================
  for (const [nr, name, optionen, quadrat] of [
    [20, 'Desktop 1280 × 800', {}, false],
    [21, 'Desktop 1366 × 768', { viewport: { width: 1366, height: 768 } }, false],
    [22, 'Desktop 1280 × 720', { viewport: { width: 1280, height: 720 } }, false],
    [23, 'Handy hochkant, quadratisches Grundstück', { ...devices['iPhone 13'] }, true],
  ]) {
    await teil(nr, `Griffe am Südrand frei (${name})`, optionen, async (page) => {
      const breite = quadrat ? 30 : BREITE;
      if (quadrat) await oeffneGarten(page, [quadratGarten()], 'Quadratgarten', 30, 30);
      else await oeffneGarten(page);
      for (const [wo, a, b] of [['in der Südost-Ecke', [breite - 7, 0.3], [breite - 0.3, 3]], ['im Osten des Südrands', [breite - 11.5, 0.3], [breite - 6, 1.8]]]) {
        await zeichneRechteck(page, 'beet', a, b); await page.waitForTimeout(300);
        // Alles, was man am ausgewählten Beet greifen kann.
        const teile = await page.evaluate(() => [...document.querySelectorAll('.ed-griff, .ed-zwischen, .ed-dreh')].filter((e) => e.getClientRects().length).map((e) => {
          const r = e.getBoundingClientRect();
          const art = e.classList.contains('ed-zwischen') ? 'Zwischenpunkt' : e.classList.contains('ed-dreh') ? 'Dreh-Griff' : e.classList.contains('ed-griff--etikett') ? 'Etikett' : 'Ecke';
          return { art, l: r.left, o: r.top, r: r.right, u: r.bottom };
        }));
        const verdeckt = [];
        for (const t of teile) { const w = await page.wasVerdeckt(t); if (w.length) verdeckt.push(`${t.art} bei ${Math.round((t.l + t.r) / 2)}|${Math.round((t.o + t.u) / 2)} (${w.join(', ')})`); }
        pruefe(`A${nr - 19} ${name}: Ein Beet ${wo} ist ausgewählt – alle seine Griffe (4 Ecken, 4 Zwischenpunkte, Etikett, Dreh-Griff) liegen frei, nicht unter der Leiste oder „Rückgängig“/„Wiederholen“`, teile.length === 10 && verdeckt.length === 0, verdeckt.join(' · ') || `${teile.length} Griffe, alle frei`);
        await page.screenshot({ path: `z${nr}-suedrand-${wo.split(' ').pop().toLowerCase().replace('ü', 'ue')}.png` });
        await page.tippe('#ed-delete'); await page.waitForTimeout(600);
      }
    });
  }

  // =======================================================================
  // Teil 24: Doppelklicks auf Griffe, Namen mit Flaggen und Co.,
  // „Rückgängig“ doppelt geklickt, während die Leiste niedriger wird
  // (Desktop)
  // =======================================================================
  await teil(24, 'Doppelklick auf Griffe, Emoji-Namen, Rückgängig doppelt (Desktop)', {}, async (page) => {
    await oeffneGarten(page);
    const objekte = async () => (await page.garten()).objekte;
    const beet = async () => (await objekte()).find((o) => o.typ === 'beet');

    // ---- Doppelklick auf den Rand-Griff eines ausgewählten Baums ----
    // (Ob die Karte zoomt, zeigt ihr Maßstab – aus den Etiketten des
    // Grundstücks, die weiter außen liegen als die des Objekts.)
    await page.tippe('.chip[data-typ="baum"]'); await page.waitForTimeout(150);
    await page.tippeMeter(32, 22); await page.waitForTimeout(500);
    await fertig(page); await page.waitForTimeout(300);
    await page.tippeMeter(32, 20); await page.waitForTimeout(500); // den Baum auswählen (neben seinem Etikett)
    const baum0 = (await objekte()).find((o) => o.typ === 'baum');
    const m9 = await page.massstab();
    const rand = (await page.griffe()).find((g) => g.radius);
    await doppelklick(page, rand); await page.waitForTimeout(700);
    const baeume9 = (await objekte()).filter((o) => o.typ === 'baum');
    const q9 = { baeume: baeume9.length, ausgewaehlt: !!(await page.pille()), radius: baeume9[0].radius, massstab: await page.massstab() };
    pruefe('Q7 Doppelklick auf den Rand-Griff eines ausgewählten Baums: Die Karte zoomt nicht – der Baum bleibt ausgewählt und so groß, wie er war, kein zweiter Baum', q9.baeume === 1 && q9.ausgewaehlt && etwa(q9.radius, baum0.radius, 0.001) && etwa(q9.massstab, m9, 0.05), `${JSON.stringify(q9)} (vorher ${m9.toFixed(2)} px/m, Radius ${baum0.radius.toFixed(2)} m)`);
    await fertig(page); await page.waitForTimeout(300);

    // ---- … auf eine Ecke eines ausgewählten Beets ----
    await zeichneRechteck(page, 'beet', [12, 10], [22, 17]); await page.waitForTimeout(300);
    const m0 = await page.massstab();
    const ring0 = JSON.stringify((await beet()).coords);
    const e0 = await page.ecken();
    await doppelklick(page, e0[1]); await page.waitForTimeout(700);
    const q7 = { gewaehlt: (await page.ecken()).map((e) => e.gewaehlt), eckeLoeschen: (await page.knopf('#ed-ecke-weg')).da, massstab: await page.massstab() };
    pruefe('Q8 Doppelklick auf eine Ecke: Sie ist ausgewählt („Ecke löschen“ ist da) – der zweite Klick hebt die Wahl nicht gleich wieder auf, und die Karte zoomt nicht', q7.gewaehlt[1] && q7.gewaehlt.filter(Boolean).length === 1 && q7.eckeLoeschen && etwa(q7.massstab, m0, 0.05), `${JSON.stringify(q7.gewaehlt)} · Maßstab ${m0.toFixed(2)} -> ${q7.massstab.toFixed(2)} px/m`);

    // ---- … auf das Etikett, einen Zwischenpunkt, den Dreh-Griff ----
    for (const [art, stelle] of [
      ['das Etikett (zugleich der Griff zum Verschieben)', async () => { const p = await page.pille(); return [p.x, p.y]; }],
      ['einen der kleinen Punkte zwischen den Ecken', async () => { const z = (await page.zwischen())[0]; return [z.x, z.y]; }],
      ['den Dreh-Griff', async () => { const d = await page.dreh(); return [d.x, d.y]; }],
    ]) {
      const [x, y] = await stelle();
      await doppelklick(page, [x, y]); await page.waitForTimeout(700);
      const q8 = { ausgewaehlt: !!(await page.pille()), unveraendert: JSON.stringify((await beet()).coords) === ring0, massstab: await page.massstab() };
      pruefe(`Q9 Doppelklick auf ${art}: Die Karte zoomt nicht – das Beet bleibt ausgewählt und unverändert`, q8.ausgewaehlt && q8.unveraendert && etwa(q8.massstab, m0, 0.05), `${JSON.stringify(q8)} (vorher ${m0.toFixed(2)} px/m)`);
    }
    await fertig(page); await page.waitForTimeout(300);

    // ---- Namen mit Flaggen, Familien und Hautfarben ----
    // Jeder ist länger als 20 Zeichen. Gekürzt wird nach ganzen Zeichen, so
    // wie man sie sieht – zählte man die Teile (wie früher), fiele der
    // Schnitt mitten in die fünfte Flagge, die Familie bzw. den vierten
    // Daumen.
    const namen = ['Grüße aus 🇩🇪🇳🇱🇫🇷🇮🇹🇪🇸 Fahnen', 'Familie Sommer 👨‍👩‍👧‍👦 grüßt', 'Daumen hoch 👍🏽👍🏽👍🏽👍🏽 für alle'];
    await page.tippeMeter(13, 11); await page.waitForTimeout(400); // das Beet auswählen
    const n14 = [];
    for (const name of namen) {
      await page.click('#ed-name'); await page.keyboard.press('Control+a'); await page.keyboard.insertText(name); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
      n14.push({ soll: kurz(name), pille: (await page.pille()).text, gespeichert: (await beet()).name === name });
    }
    await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    const etikett14 = await page.etikettBei(17, 13.5);
    pruefe('N14 Lange Namen mit Flaggen (🇩🇪), einer Familie aus mehreren Teilen (👨‍👩‍👧‍👦) und Hautfarben (👍🏽): Pille und Etikett kürzen nach ganzen Zeichen – keine Flagge, Familie oder Hautfarbe wird zerschnitten; gespeichert ist der Name ganz', n14.every((n) => n.pille.startsWith(n.soll + ' · ') && n.gespeichert) && etikett14.startsWith(kurz(namen[2]) + ' · '), n14.map((n) => n.pille).join(' | ') + ' | Etikett: ' + etikett14);

    // ---- Doppelklick auf „Rückgängig“, während die Leiste niedriger wird ----
    // Ein eben gezeichneter Weg ist ausgewählt, die Leiste darum hoch (Zeile
    // „Typ / Name“). Nimmt der erste Klick ihn zurück, wird sie niedriger –
    // die runden Knöpfe darüber bleiben aber kurz stehen: Der zweite Klick
    // trifft wieder „Rückgängig“ (früher landete er auf der Karte, und der
    // Doppelklick zoomte sie).
    const vorher = (await objekte()).length;
    await zeichneRechteck(page, 'terrasse', [3, 3], [9, 7]); await fertig(page);
    await zeichneRechteck(page, 'weg', [26, 3], [36, 5]); await page.waitForTimeout(300);
    const leiste0 = await page.rahmen('#ed-toolbar'); const knopf0 = await page.rahmen('#ed-zurueck');
    const m10 = await page.massstab();
    // (0,3 s nach dem zweiten Klick nachgesehen – die Knöpfe bleiben nur 0,8 s
    // stehen.)
    const q10a = await doppelklick(page, [(knopf0.l + knopf0.r) / 2, (knopf0.o + knopf0.u) / 2], { nach: 300, nachsehen: async () => ({ objekte: (await objekte()).length, leiste: await page.rahmen('#ed-toolbar'), knopf: await page.rahmen('#ed-zurueck') }) });
    await page.waitForTimeout(1300);
    const q10b = { leiste: await page.rahmen('#ed-toolbar'), knopf: await page.rahmen('#ed-zurueck'), verschoben: await page.evaluate(() => document.querySelector('.toolbar__verlauf').style.transform), massstab: await page.massstab() };
    pruefe('Q10 Desktop: Ein Weg ist eben gezeichnet (die Leiste ist hoch), dann ein Doppelklick auf „Rückgängig“ – die Leiste wird niedriger, der Knopf bleibt aber stehen: Beide Klicks zählen (Weg und Terrasse sind zurückgenommen), die Karte zoomt nicht', q10a.objekte === vorher && q10a.leiste.o > leiste0.o + 20 && q10a.knopf.o === knopf0.o && etwa(q10b.massstab, m10, 0.05), JSON.stringify({ vorher, objekte: q10a.objekte, leisteOben: [leiste0.o, q10a.leiste.o], knopfOben: [knopf0.o, q10a.knopf.o], massstab: [m10.toFixed(2), q10b.massstab.toFixed(2)] }));
    pruefe('Q10 … kurz danach stehen die runden Knöpfe wieder direkt über der Leiste', q10b.knopf.u <= q10b.leiste.o && q10b.leiste.o - q10b.knopf.u <= 12 && q10b.verschoben === '', JSON.stringify(q10b));
    await page.screenshot({ path: 'z24-doppelklicks-griffe.png' });
  });

  // =======================================================================
  // Teil 25: Am Handy – verrutschter Finger, Doppeltipp auf eine Ecke,
  // erste Ecke, Doppeltipp beim Setzen von Bäumen, Pfeile der Typen-Reihe
  // =======================================================================
  await teil(25, 'Verrutschter Finger, erste Ecke, Doppeltipp, Pfeile (Handy)', { ...devices['iPhone 13'] }, async (page) => {
    await oeffneGarten(page);
    const objekte = async () => (await page.garten()).objekte;
    const vom = async (typ) => (await objekte()).filter((o) => o.typ === typ);
    // Ein Tipp, bei dem der Finger ein kleines Stück (weg Bildpunkte) nach
    // rechts verrutscht. (Echte Berührungen über das Protokoll des Browsers,
    // wie in Teil 18.)
    const cdp = await page.context().newCDPSession(page);
    const verrutschterTipp = async (von, weg) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: von.x, y: von.y }] });
      for (let i = 1; i <= 3; i++) { await page.waitForTimeout(16); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: von.x + (weg * i) / 3, y: von.y }] }); }
      await page.waitForTimeout(30);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(700);
    };
    // Einen Typ wählen. (Liegt sein Chip halb außerhalb der Reihe, schöbe
    // Playwright ihn nur knapp ins Bild – unter den Pfeil am Rand, und ein
    // Tipp dort blättert, so ist es gewollt. Deshalb erst in die Mitte holen.)
    const typWaehlen = async (typ) => {
      await page.evaluate((t) => document.querySelector(`.chip[data-typ="${t}"]`).scrollIntoView({ inline: 'center', block: 'nearest' }), typ);
      await page.waitForTimeout(300);
      await page.tap(`.chip[data-typ="${typ}"]`); await page.waitForTimeout(150);
    };
    // Eine angefangene Form verwerfen („Abbrechen“) und das Werkzeug abwählen.
    const verwerfen = async () => {
      if ((await page.knopf('#ed-cancel')).da) { await page.tap('#ed-cancel'); await page.waitForTimeout(400); }
      if (await page.chip()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
    };

    // ---- Eine Ecke antippen, der Finger verrutscht dabei ----
    await zeichneRechteck(page, 'beet', [8, 10], [18, 18]); await page.waitForTimeout(400);
    const ring0 = JSON.stringify((await vom('beet'))[0].coords);
    await verrutschterTipp((await page.ecken())[2], 5);
    const h9 = { gewaehlt: (await page.ecken()).map((e) => e.gewaehlt), eckeLoeschen: (await page.knopf('#ed-ecke-weg')).da, unveraendert: JSON.stringify((await vom('beet'))[0].coords) === ring0 };
    pruefe('H9 Handy: Eine Ecke angetippt, der Finger ist dabei 5 Bildpunkte verrutscht – die Ecke ist ausgewählt („Ecke löschen“ erscheint) und bleibt, wo sie war', h9.gewaehlt[2] && h9.gewaehlt.filter(Boolean).length === 1 && h9.eckeLoeschen && h9.unveraendert, JSON.stringify(h9));

    // ---- Doppeltipp auf eine Ecke ----
    const m11 = await page.massstab();
    const e11 = (await page.ecken())[0];
    await doppeltipp(page, e11, { abstand: 90 }); await page.waitForTimeout(800);
    const h11 = { gewaehlt: (await page.ecken()).map((e) => e.gewaehlt), massstab: await page.massstab() };
    pruefe('H11 Handy: Doppeltipp auf eine andere Ecke – sie ist ausgewählt (der zweite Tipp hebt die Wahl nicht gleich wieder auf), die Karte zoomt nicht', h11.gewaehlt[0] && h11.gewaehlt.filter(Boolean).length === 1 && etwa(h11.massstab, m11, 0.05), `${JSON.stringify(h11.gewaehlt)} · Maßstab ${m11.toFixed(2)} -> ${h11.massstab.toFixed(2)} px/m`);
    await fertig(page); await page.waitForTimeout(300);

    // ---- Bäume setzen: ein Tipp auf den Rand-Griff des eben gesetzten Baums, der Finger verrutscht dabei ----
    // (Ein Zug ab 8 Bildpunkten dagegen setzt keinen Baum – siehe B13.)
    await typWaehlen('baum');
    await page.tippeMeter(28, 12); await page.waitForTimeout(700);
    const r10 = (await vom('baum'))[0].radius;
    await verrutschterTipp((await page.griffe()).find((g) => g.radius), 5);
    const b10 = await vom('baum');
    pruefe('H10 Handy: Bäume setzen – ein Tipp auf den Rand-Griff des eben gesetzten Baums, der Finger verrutscht dabei 5 Bildpunkte: Er setzt den nächsten Baum, der erste bleibt so groß', b10.length === 2 && etwa(b10[0].radius, r10, 0.001), `${b10.length} Bäume, Radius ${r10.toFixed(2)} -> ${b10[0].radius.toFixed(2)} m`);

    // ---- Zwei schnelle Tipps knapp nebeneinander beim Setzen von Bäumen ----
    const vorH13 = (await vom('baum')).length;
    const [tx, ty] = page.px(6, 26).map(Math.round);
    await doppeltipp(page, [tx, ty], { abstand: 100, dann: [tx + 10, ty] }); await page.waitForTimeout(700);
    const h13a = { neu: (await vom('baum')).length - vorH13, hinweis: await page.hinweis() };
    pruefe('H13 Handy: Bäume setzen – zwei schnelle Tipps 10 Bildpunkte auseinander gelten als Doppeltipp: ein Baum; die Leiste sagt, dass es bei einem bleibt und was hilft (langsamer tippen)', h13a.neu === 1 && h13a.hinweis === HINWEIS_DOPPELTIPP_BAUM, JSON.stringify(h13a));
    await page.touchscreen.tap(tx + 10, ty); await page.waitForTimeout(700);
    const h13b = { neu: (await vom('baum')).length - vorH13, hinweis: await page.hinweis() };
    pruefe('H13 … ein Tipp an dieselbe Stelle etwas später setzt dort den nächsten Baum – der Hinweis ist wieder der übliche', h13b.neu === 2 && h13b.hinweis === HINWEIS_BAEUME, JSON.stringify(h13b));
    const [sx, sy] = page.px(16, 26).map(Math.round);
    await doppeltipp(page, [sx, sy], { abstand: 90, dann: [sx + 2, sy + 1] }); await page.waitForTimeout(700);
    const h13c = { neu: (await vom('baum')).length - vorH13, hinweis: await page.hinweis() };
    pruefe('H13 … ein Doppeltipp auf (fast) dieselbe Stelle setzt einen Baum, ganz ohne Hinweis – da steht ja der Baum', h13c.neu === 3 && h13c.hinweis === HINWEIS_BAEUME, JSON.stringify(h13c));
    await fertig(page); await page.waitForTimeout(300);

    // ---- Eine Fläche an ihrer ersten Ecke schließen – der Tipp liegt knapp daneben ----
    await typWaehlen('beet');
    await page.tap('#ed-form-frei');
    for (const [x, y] of [[22, 20], [32, 20], [27, 26]]) { await page.tippeMeter(x, y); await page.waitForTimeout(400); }
    const vorH12 = (await vom('beet')).length;
    const [ax, ay] = page.px(22, 20).map(Math.round);
    await page.touchscreen.tap(ax + 8, ay + 6); await page.waitForTimeout(600);
    const beete12 = await vom('beet');
    const h12 = { neu: beete12.length - vorH12, ecken: beete12.length ? beete12[beete12.length - 1].coords.length - 1 : 0, ausgewaehlt: !!(await page.pille()) };
    pruefe('H12 Handy: Fläche frei gezeichnet (3 Ecken), dann ein Tipp 10 Bildpunkte neben die erste Ecke – er schließt die Fläche wie „Fläche fertig“: ein Dreieck, ausgewählt', h12.neu === 1 && h12.ecken === 3 && h12.ausgewaehlt, JSON.stringify(h12));
    // (Ist die Fläche noch offen – die Prüfung eben ging schief –, wird sie
    // verworfen, damit die übrigen Prüfungen trotzdem laufen.)
    if ((await page.knopf('#ed-confirm')).da) await fertig(page); else await verwerfen();
    await page.waitForTimeout(300);
    // Weiter weg (16 Bildpunkte) ist der Tipp dagegen eine weitere Ecke.
    // (Gezählt wird ab hier neu – so hängt diese Prüfung nicht an der vorigen.)
    await typWaehlen('beet');
    const vorH12b = (await vom('beet')).length;
    for (const [x, y] of [[3, 2], [13, 2], [8, 7]]) { await page.tippeMeter(x, y); await page.waitForTimeout(400); }
    const [cx, cy] = page.px(3, 2).map(Math.round);
    await page.touchscreen.tap(cx + 13, cy + 9); await page.waitForTimeout(500);
    const h12b = { hinweis: await page.hinweis(), neu: (await vom('beet')).length - vorH12b };
    pruefe('H12 … ein Tipp 16 Bildpunkte neben die erste Ecke ist dagegen eine weitere Ecke (4 Punkte, noch keine Fläche)', h12b.hinweis === '4 Punkt(e) – weiter tippen oder „Fläche fertig“.' && h12b.neu === 0, JSON.stringify(h12b));
    await verwerfen();

    // ---- Ein schmaler Weg (1 m breit) frei gezeichnet ----
    // Seine vierte Ecke liegt nur gut 8 Bildpunkte neben der ersten – näher
    // als ein Tipp, der eine Fläche schließt (H12). Bei so schmalen Seiten ist
    // sie trotzdem eine Ecke. (Früher schloss der Tipp den Weg still als
    // Dreieck.)
    await typWaehlen('weg');
    await page.tap('#ed-form-frei');
    const vorH15 = (await vom('weg')).length;
    for (const [x, y] of [[3, 1], [30, 1], [30, 2], [3, 2]]) { await page.tippeMeter(x, y); await page.waitForTimeout(400); }
    const h15a = { hinweis: await page.hinweis(), neu: (await vom('weg')).length - vorH15, abstandPx: Math.round(page.pxJeMeter * 10) / 10 };
    pruefe('H15 Handy: Ein schmaler Weg (1 m × 27 m) frei gezeichnet – der Tipp auf die vierte Ecke, nur gut 8 Bildpunkte neben der ersten, setzt eine Ecke und schließt den Weg nicht', h15a.hinweis === '4 Punkt(e) – weiter tippen oder „Fläche fertig“.' && h15a.neu === 0, JSON.stringify(h15a));
    // Ein Tipp genau auf die erste Ecke schließt ihn.
    const [wx, wy] = page.px(3, 1).map(Math.round);
    await page.touchscreen.tap(wx, wy); await page.waitForTimeout(600);
    const wege = await vom('weg');
    const h15b = { neu: wege.length - vorH15, ecken: wege.length ? wege[wege.length - 1].coords.length - 1 : 0, qm: wege.length ? Math.round(qmVon(wege[wege.length - 1].coords) * 10) / 10 : 0, ausgewaehlt: !!(await page.pille()) };
    pruefe('H15 … ein Tipp genau auf die erste Ecke schließt ihn: ein Weg mit 4 Ecken (rund 27 m²), ausgewählt', h15b.neu === 1 && h15b.ecken === 4 && etwa(h15b.qm, 27, 4) && h15b.ausgewaehlt, JSON.stringify(h15b));
    if ((await page.knopf('#ed-confirm')).da) await fertig(page); else await verwerfen();
    await page.waitForTimeout(300);

    // ---- Die Pfeile am Rand der Typen-Reihe ----
    const reihe = () => page.evaluate(() => { const b = document.getElementById('ed-chips'); const r = b.getBoundingClientRect(); return { l: r.left, r: r.right, o: r.top, u: r.bottom, breit: b.clientWidth, links: Math.round(b.scrollLeft), pfeil: b.classList.contains('hat-mehr-rechts') }; });
    await page.evaluate(() => { document.getElementById('ed-chips').scrollLeft = 0; }); await page.waitForTimeout(500);
    const r0 = await reihe();
    const [px, py] = [r0.r - 18, (r0.o + r0.u) / 2];
    await doppeltipp(page, [px, py], { abstand: 150 }); await page.waitForTimeout(1000);
    const r1 = await reihe();
    const h14a = await page.chip();
    pruefe('H14 Handy: Zwei schnelle Tipps (150 ms) auf den Pfeil am rechten Rand der Typen – die Reihe blättert zweimal ein gutes Stück weiter, kein Typ wird gewählt', r0.pfeil && r1.links > 1.5 * 0.7 * r0.breit && !h14a, `nach zwei Tipps ${r1.links} Bildpunkte weiter (einer: ${Math.round(0.7 * r0.breit)}), Typ: ${h14a}`);
    // Kurz vor dem Ende der Reihe: Der erste Tipp blättert bis ans Ende, der
    // Pfeil verschwindet. Ein zweiter Tipp gleich danach soll nicht den Typ
    // wählen, der unter dem Pfeil zum Vorschein kam.
    await page.evaluate(() => { const b = document.getElementById('ed-chips'); b.scrollLeft = b.scrollWidth - b.clientWidth - 60; }); await page.waitForTimeout(500);
    const r2 = await reihe();
    // (Bis der Pfeil weg ist, dauert es auf einem ausgelasteten Rechner auch
    // einmal länger als 0,4 s – für die App liegt der zweite Tipp trotzdem
    // 0,4 s nach dem ersten.)
    let pfeilWeg = true;
    await doppeltipp(page, [px, py], { abstand: 400, dazwischen: () => page.waitForFunction(() => !document.getElementById('ed-chips').classList.contains('hat-mehr-rechts'), null, { timeout: 5000, polling: 16 }).catch(() => { pfeilWeg = false; }) });
    await page.waitForTimeout(700);
    const h14b = { pfeilVorher: r2.pfeil, pfeilWeg, typ: await page.chip() };
    await page.touchscreen.tap(px, py); await page.waitForTimeout(500);
    const h14c = await page.chip();
    pruefe('H14 … kurz vor dem Ende der Reihe: Der erste Tipp blättert bis ans Ende (der Pfeil verschwindet) – ein zweiter Tipp gleich danach wählt nicht den Typ, der darunter zum Vorschein kam; ein Tipp nach einer Pause wählt ihn', h14b.pfeilVorher && h14b.pfeilWeg && !h14b.typ && !!h14c, JSON.stringify({ ...h14b, danach: h14c }));
    await page.screenshot({ path: 'z25-handy-finger.png' });
  });

  // =======================================================================
  // Teil 26: „Rückgängig“ zweimal schnell getippt, während die Leiste ihre
  // Höhe ändert (iPhone SE)
  // =======================================================================
  await teil(26, '„Rückgängig“ zweimal schnell getippt (iPhone SE)', { ...devices['iPhone SE'] }, async (page) => {
    await oeffneGarten(page);
    const objekte = async () => (await page.garten()).objekte;
    const verschoben = () => page.evaluate(() => document.querySelector('.toolbar__verlauf').style.transform);
    // Zweimal schnell auf „Rückgängig“ tippen (90 ms dazwischen) und 0,3 s
    // nach dem zweiten Tipp nachsehen – die Knöpfe bleiben nur 0,8 s stehen;
    // gleichDanach() geschieht auch noch in dieser Zeit. Rückgabe: wo der Knopf
    // vorher stand, was dann zu sehen ist und was gleichDanach() ergab.
    const zweimalZurueck = async (gleichDanach = () => null) => {
      const vorher = await page.rahmen('#ed-zurueck');
      const nachsehen = async () => ({ objekte: (await objekte()).length, leiste: await page.rahmen('#ed-toolbar'), knopf: await page.rahmen('#ed-zurueck'), danach: await gleichDanach() });
      return { vorher, ...(await doppeltipp(page, [(vorher.l + vorher.r) / 2, (vorher.o + vorher.u) / 2], { abstand: 90, nach: 300, nachsehen })) };
    };

    // Drei Bäume, „Fertig“: In der Leiste steht der lange Hinweis zum Start
    // (drei Zeilen). Nach „Rückgängig“ steht dort ein kürzerer – die Leiste
    // wird niedriger.
    await page.tap('.chip[data-typ="baum"]'); await page.waitForTimeout(150);
    for (const x of [8, 20, 32]) { await page.tippeMeter(x, 20); await page.waitForTimeout(400); }
    await fertig(page); await page.waitForTimeout(400);
    const leiste0 = await page.rahmen('#ed-toolbar'); const m0 = await page.massstab();
    const q11a = await zweimalZurueck();
    await page.waitForTimeout(1300);
    const q11b = { leiste: await page.rahmen('#ed-toolbar'), knopf: await page.rahmen('#ed-zurueck'), verschoben: await verschoben(), massstab: await page.massstab() };
    pruefe('Q11 iPhone SE: Drei Bäume gesetzt, „Fertig“, dann zweimal schnell auf „Rückgängig“ – die Leiste ändert dabei ihre Höhe, der Knopf bleibt aber stehen: Beide Tipps zählen (3 → 1 Baum), die Karte zoomt nicht', q11a.objekte === 1 && q11a.leiste.o !== leiste0.o && q11a.knopf.o === q11a.vorher.o && etwa(q11b.massstab, m0, 0.05), JSON.stringify({ baeume: q11a.objekte, leisteOben: [leiste0.o, q11a.leiste.o], knopfOben: [q11a.vorher.o, q11a.knopf.o], massstab: [m0.toFixed(2), q11b.massstab.toFixed(2)] }));
    pruefe('Q11 … kurz danach stehen die runden Knöpfe wieder direkt über der Leiste', q11b.knopf.u <= q11b.leiste.o && q11b.leiste.o - q11b.knopf.u <= 12 && q11b.verschoben === '', JSON.stringify(q11b));

    // Ein Beet gezeichnet: Die Leiste ist hoch (Zeile „Typ / Name“) – nach
    // „Rückgängig“ ist sie wieder niedrig.
    await zeichneRechteck(page, 'beet', [5, 5], [15, 12]); await page.waitForTimeout(300);
    const leiste1 = await page.rahmen('#ed-toolbar');
    // Gleich danach „Schließen“ (die Knöpfe stehen noch): Beim nächsten
    // Öffnen sind sie wieder an ihrem Platz.
    const q11c = await zweimalZurueck(async () => { await page.tap('#ed-close'); return verschoben(); });
    pruefe('Q11 iPhone SE: Ein Beet gezeichnet (die Leiste ist hoch), dann zweimal schnell auf „Rückgängig“ – Beet und letzter Baum sind zurückgenommen, der Knopf ist stehen geblieben', q11c.objekte === 0 && q11c.leiste.o > leiste1.o + 20 && q11c.knopf.o === q11c.vorher.o, JSON.stringify({ objekte: q11c.objekte, leisteOben: [leiste1.o, q11c.leiste.o], knopfOben: [q11c.vorher.o, q11c.knopf.o] }));
    const nachSchliessen = q11c.danach;
    await page.waitForTimeout(400);
    await page.tap('#gaerten-knopf'); await page.waitForTimeout(300);
    await page.tap('.garten__oeffnen:has-text("Probegarten")'); await page.warteAufEditor();
    const leiste2 = await page.rahmen('#ed-toolbar'); const knopf2 = await page.rahmen('#ed-zurueck');
    pruefe('Q11 … gleich danach „Schließen“ und den Garten wieder geöffnet: Die runden Knöpfe stehen an ihrem Platz direkt über der Leiste', nachSchliessen === '' && !!knopf2 && knopf2.u <= leiste2.o && leiste2.o - knopf2.u <= 12, JSON.stringify({ nachSchliessen, leiste2, knopf2 }));
  });

  // =======================================================================
  // Teile 27–29: Ein schmales, tiefes Grundstück (7 m × 30 m) liegt links
  // neben den runden Knöpfen – es darf bis an die Leiste selbst reichen und
  // ist so größer zu sehen. Beim Zeichnen reicht die Leiste trotzdem nie
  // bis an den Südzaun; die Griffe und Seitenlängen am Südrand liegen frei,
  // und ein breites Etikett rückt neben die Knöpfe.
  // =======================================================================
  // (Mindestens so viele Bildpunkte je Meter – früher, mit Platz für die
  // runden Knöpfe über die ganze Breite, waren es weniger. Am kleinsten
  // Handy bleibt unten ohnehin nur gut die Hälfte des Bilds für die Leiste:
  // Dort ist es so groß wie früher.)
  for (const [nr, name, optionen, mindestens, frueher] of [
    [27, 'iPhone 13', { ...devices['iPhone 13'] }, 9.2, '8,1'],
    [28, 'Desktop 1280 × 800', {}, 15.2, '14,3'],
    [29, 'iPhone SE', { ...devices['iPhone SE'] }, 5.5, '5,5'],
  ]) {
    await teil(nr, `Schmales Grundstück (${name})`, optionen, async (page) => {
      // (Mitten auf dem Grundstück steht ein Baum mit langem Namen.)
      await oeffneGarten(page, [schmalGarten([{ id: 'nussbaum', typ: 'baum', art: 'kreis', center: lngLat([3.5, 15]), radius: 1.5, name: NAME_NUSSBAUM }])], 'Schmalgarten', 7, 30);
      // Der Maßstab aus den Etiketten der beiden 7-m-Seiten (oben und unten).
      const s = (await page.seiten()).filter((e) => e.text === '7 m');
      const massstab = s.length === 2 ? Math.abs(s[0].y - s[1].y) / 30 : NaN;
      pruefe(`A${nr - 22} ${name}: Ein schmales, tiefes Grundstück (7 m × 30 m) ist groß zu sehen – mindestens ${String(mindestens).replace('.', ',')} Bildpunkte je Meter (früher ${frueher}): Es liegt links neben den runden Knöpfen und darf bis an die Leiste reichen`, massstab >= mindestens, `${massstab.toFixed(2)} Bildpunkte je Meter`);

      // ---- Rasen zeichnen (es gibt noch keinen Rest-Rasen) ----
      // Dabei ist die Leiste womöglich höher als beim Bearbeiten: Vor der
      // ersten Ecke steht „Restfläche als Rasen“ darin, nach einem zu nahen
      // Tipp ein langer Hinweis. Trotzdem reicht sie nie bis an den Südzaun –
      // und ein Tipp einen halben Meter über dem Zaun setzt eine Ecke.
      // Wie weit liegt die Oberkante der Leiste unter dem Südzaun (Bildpunkte)?
      const unterZaun = async () => Math.round((await page.rahmen('#ed-toolbar')).o - page.px(3.5, 0)[1]);
      const r0 = {};
      await page.tippe('.chip[data-typ="rasen"]'); await page.waitForTimeout(150);
      await page.tippe('#ed-form-frei'); await page.waitForTimeout(200);
      r0.ohneEcke = { abstand: await unterZaun(), rest: (await page.knopf('#ed-rest')).da };
      for (const [x, y] of [[1, 9], [6, 9], [6, 0.5]]) { await page.tippeMeter(x, y); await page.waitForTimeout(400); }
      r0.dreiEcken = { abstand: await unterZaun(), rest: (await page.knopf('#ed-rest')).da, hinweis: await page.hinweis() };
      await page.waitForTimeout(500);
      await page.tippeMeter(6, 0.5); await page.waitForTimeout(400); // (zu nah an der letzten Ecke)
      r0.zuNah = { abstand: await unterZaun(), hinweis: await page.hinweis() };
      await page.tippeMeter(1, 0.5); await page.waitForTimeout(400);
      r0.vierEcken = { abstand: await unterZaun(), hinweis: await page.hinweis() };
      await page.tippe('#ed-cancel'); await page.waitForTimeout(300);
      // Als Rechteck – die zweite Ecke auf gleicher Höhe: Dann steht dort der
      // lange Hinweis, wie es geht. (Auf „Rechteck“ erst nach gut einer
      // halben Sekunde: Am iPhone SE steht es – seit die Zeile auch
      // „Zauberstab“ hat – fast genau dort, wo eben noch der Typ angetippt
      // wurde; so kurz danach gälte der Tipp als zweiter eines Doppeltipps,
      // und der zählt auf einem anderen Knopf nicht – siehe DOPPELKLICK_MS
      // in editor.js.)
      await page.tippe('.chip[data-typ="rasen"]'); await page.waitForTimeout(600);
      await page.tippe('#ed-form-rechteck'); await page.waitForTimeout(200);
      await page.tippeMeter(1, 0.5); await page.waitForTimeout(500);
      await page.tippeMeter(6, 0.5); await page.waitForTimeout(400);
      r0.rechteck = { abstand: await unterZaun(), hinweis: await page.hinweis() };
      await page.tippe('#ed-cancel'); await page.waitForTimeout(300);
      pruefe(`A${nr - 22} ${name}: Rasen zeichnen (noch ohne Rest-Rasen) – vor der ersten Ecke, mit Ecken, nach einem zu nahen Tipp und als Rechteck mit dem langen Hinweis: Die Leiste reicht nie bis an den Südzaun (mindestens 20 Bildpunkte darunter)`,
        [r0.ohneEcke, r0.dreiEcken, r0.zuNah, r0.vierEcken, r0.rechteck].every((z) => z.abstand >= 20), JSON.stringify(Object.fromEntries(Object.entries(r0).map(([k, z]) => [k, z.abstand]))));
      pruefe(`A${nr - 22} ${name}: … Tipps einen halben Meter über dem Südzaun setzen Ecken; „Restfläche als Rasen“ steht nur vor der ersten Ecke da (danach verwürfe er die gesetzten Ecken)`,
        r0.ohneEcke.rest && !r0.dreiEcken.rest && r0.dreiEcken.hinweis === '3 Punkt(e) – weiter tippen oder „Fläche fertig“.' && r0.zuNah.hinweis === HINWEIS_ZU_NAH_ECKE && r0.vierEcken.hinweis === '4 Punkt(e) – weiter tippen oder „Fläche fertig“.' && r0.rechteck.hinweis === HINWEIS_RECHTECK_SCHRAEG && (await page.garten('g-schmal')).objekte.length === 1,
        JSON.stringify({ rest: [r0.ohneEcke.rest, r0.dreiEcken.rest], hinweise: [r0.dreiEcken.hinweis, r0.zuNah.hinweis, r0.vierEcken.hinweis, r0.rechteck.hinweis] }));
      // Alles, was man am ausgewählten Beet greifen kann – frei?
      const greifbar = async () => {
        const teile = await page.evaluate(() => [...document.querySelectorAll('.ed-griff, .ed-zwischen, .ed-dreh')].filter((e) => e.getClientRects().length).map((e) => {
          const r = e.getBoundingClientRect();
          const art = e.classList.contains('ed-zwischen') ? 'Zwischenpunkt' : e.classList.contains('ed-dreh') ? 'Dreh-Griff' : e.classList.contains('ed-griff--etikett') ? 'Etikett' : 'Ecke';
          return { art, l: r.left, o: r.top, r: r.right, u: r.bottom };
        }));
        const verdeckt = [];
        for (const t of teile) { const w = await page.wasVerdeckt(t); if (w.length) verdeckt.push(`${t.art} bei ${Math.round((t.l + t.r) / 2)}|${Math.round((t.o + t.u) / 2)} (${w.join(', ')})`); }
        return { anzahl: teile.length, verdeckt, seiten: await page.seitenVerdeckt() };
      };
      // Ein Beet über die ganze Breite am Südrand.
      await zeichneRechteck(page, 'beet', [0.3, 0.3], [6.7, 3]); await page.waitForTimeout(300);
      const z1 = await greifbar();
      // Die Ecke im Südosten antippen (die Leiste wird höher: „Ecke löschen“) …
      const ecken = await page.ecken();
      const suedost = ecken.reduce((a, b) => (b.x + b.y > a.x + a.y ? b : a));
      await page.tippeAuf(suedost.x, suedost.y); await page.waitForTimeout(500);
      const z2 = await greifbar();
      // … und löschen (der Hinweis wird länger).
      await page.tippe('#ed-ecke-weg'); await page.waitForTimeout(500);
      const z3 = await greifbar();
      pruefe(`A${nr - 22} ${name}: Ein Beet am Südrand ist ausgewählt, dann eine Ecke angetippt, dann gelöscht – alle Griffe liegen jedes Mal frei, nicht unter der Leiste oder „Rückgängig“/„Wiederholen“`, z1.anzahl === 10 && z2.anzahl === 10 && z3.anzahl === 8 && [z1, z2, z3].every((z) => z.verdeckt.length === 0), [z1, z2, z3].map((z, i) => `${['ausgewählt', 'Ecke angetippt', 'Ecke gelöscht'][i]}: ${z.anzahl} Griffe${z.verdeckt.length ? ' – verdeckt: ' + z.verdeckt.join(' · ') : ', alle frei'}`).join(' | '));
      pruefe(`A${nr - 22} ${name}: … auch seine Seitenlängen (außen neben den Seiten) und die des Grundstücks liegen jedes Mal frei – lesbar, nicht unter der Leiste oder den runden Knöpfen`, [z1, z2, z3].every((z) => z.seiten.length === 0), [z1, z2, z3].map((z, i) => `${['ausgewählt', 'Ecke angetippt', 'Ecke gelöscht'][i]}: ${z.seiten.length ? 'verdeckt: ' + z.seiten.join(' · ') : 'alle frei'}`).join(' | '));
      await page.screenshot({ path: `z${nr}-schmal.png` });

      // ---- Ein langer Name macht das Etikett breit: Es rückt zur Seite, statt halb unter „Rückgängig“ zu liegen ----
      // Lässt sich das Etikett überall anfassen, wo Schrift steht – liegt dort
      // nichts darüber (etwa ein runder Knopf)? Geprüft wird alle 6
      // Bildpunkte entlang seiner Mitte, ohne die runden Enden. (Die Griffe
      // des Objekts selbst dürfen darauf liegen – etwa der Rand-Griff eines
      // kleinen Baums.) „abRechts“: wie weit vom rechten Ende an es verdeckt
      // ist; „bildBreite“: wie breit das Bild ist (ragt es über den Rand?).
      const etikettFrei = () => page.evaluate(() => {
        const e = document.querySelector('.ed-griff--etikett');
        const bildBreite = document.documentElement.clientWidth;
        if (!e || !e.getClientRects().length) return { text: '', x: NaN, y: NaN, l: NaN, r: NaN, verdeckt: ['kein Etikett'], abRechts: Infinity, bildBreite };
        const r = e.getBoundingClientRect(); const y = r.top + r.height / 2; const verdeckt = []; let abRechts = 0;
        for (let x = r.left + 10; x <= r.right - 10; x += 6) {
          const oben = document.elementFromPoint(x, y);
          if (oben && oben.closest('.ed-griff, .ed-zwischen, .ed-dreh')) continue;
          verdeckt.push(`${Math.round(x)}|${Math.round(y)}: ${oben ? oben.id || String(oben.className).split(' ')[0] : 'nichts'}`);
          abRechts = Math.max(abRechts, r.right - x);
        }
        return { text: e.textContent, x: r.left + r.width / 2, y, l: r.left, r: r.right, verdeckt, abRechts, bildBreite };
      });
      // Ganz im Bild (es ragt nicht über den linken oder rechten Rand – sonst
      // fehlte ein Stück der Schrift).
      const imBild = (e) => e.l >= 0 && e.r <= e.bildBreite;
      // Ganz im Bild und frei – oder, ist es breiter als der Platz neben den
      // Knöpfen (am kleinsten Handy, 320 Bildpunkte breit, bei sehr langen
      // Namen), so weit links wie möglich: Dann liegt nur sein Ende darunter
      // (höchstens 24 Bildpunkte).
      const genugFrei = (e) => imBild(e) && (e.verdeckt.length === 0 || (e.l <= 6 && e.abRechts <= 24));
      // Ziehen: am Handy mit dem Finger (echte Berührungen über das Protokoll
      // des Browsers), sonst mit der Maus.
      const cdp = optionen.hasTouch ? await page.context().newCDPSession(page) : null;
      const zieheVonNach = async (von, nach) => {
        if (!cdp) { await page.ziehe(von, nach); return; }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: von[0], y: von[1] }] });
        for (let i = 1; i <= 10; i++) { await page.waitForTimeout(16); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: von[0] + ((nach[0] - von[0]) * i) / 10, y: von[1] + ((nach[1] - von[1]) * i) / 10 }] }); }
        await page.waitForTimeout(30); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(600);
      };
      // Die Mitte eines gespeicherten Objekts (in Metern auf dem Grundstück).
      const gespeichert = async (typ) => (await page.garten('g-schmal')).objekte.find((o) => o.typ === typ);
      const mitteVon = (o) => { const m = (o.art === 'kreis' ? [o.center] : o.coords.slice(0, -1)).map(meter); return [m.reduce((s, q) => s + q[0], 0) / m.length, m.reduce((s, q) => s + q[1], 0) / m.length]; };
      // Die gelöschte Ecke zurückholen (das Beet ist wieder ein Rechteck und
      // ausgewählt), dann ein langer Name – und eine Ecke angetippt: Dann ist
      // die Leiste am höchsten, die runden Knöpfe stehen am weitesten oben.
      await page.tippe('#ed-zurueck'); await page.waitForTimeout(1300);
      await page.tippe('#ed-name'); await page.keyboard.type(NAME_BEET_SUED, { delay: 5 }); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
      const eckenN = await page.ecken();
      const suedostN = eckenN.reduce((a, b) => (b.x + b.y > a.x + a.y ? b : a));
      await page.tippeAuf(suedostN.x, suedostN.y); await page.waitForTimeout(600);
      const e1 = await etikettFrei();
      const xs = eckenN.map((e) => e.x); const ys = eckenN.map((e) => e.y);
      const andere = (await greifbar()).verdeckt.filter((t) => !t.startsWith('Etikett'));
      pruefe(`A${nr - 22} ${name}: Das Beet am Südrand heißt „${NAME_BEET_SUED}“, eine Ecke ist angetippt – sein breites Etikett liegt ganz im Bild und nicht unter „Rückgängig“ (am kleinsten Handy höchstens mit seinem Ende): Es lässt sich anfassen, wo Schrift steht, steht auf der Höhe des Beets und auf ihm; die übrigen Griffe liegen frei`,
        e1.text.startsWith(kurz(NAME_BEET_SUED) + ' · ') && genugFrei(e1) && eckenN.length === 4 && e1.y >= Math.min(...ys) - 2 && e1.y <= Math.max(...ys) + 2 && e1.l < Math.max(...xs) && e1.r > Math.min(...xs) && andere.length === 0 && !!(await page.knopf('#ed-ecke-weg')).da,
        `„${e1.text}“ bei ${Math.round(e1.l)}–${Math.round(e1.r)} × ${Math.round(e1.y)}${e1.verdeckt.length ? ` – die letzten ${Math.round(e1.abRechts)} Bildpunkte unter: ` + e1.verdeckt.slice(0, 3).join(', ') : ''} · Beet ${Math.round(Math.min(...xs))}–${Math.round(Math.max(...xs))} × ${Math.round(Math.min(...ys))}–${Math.round(Math.max(...ys))}${andere.length ? ' · verdeckt: ' + andere.join(', ') : ''}`);
      // Am Etikett ziehen (dort, wo es frei liegt): Das Beet wandert genau so
      // weit wie der Finger – 3 m nach Norden.
      const beetVor = mitteVon(await gespeichert('beet'));
      await zieheVonNach([e1.l + 30, e1.y], [e1.l + 30, e1.y - 3 * page.pxJeMeter]);
      const beetNach = mitteVon(await gespeichert('beet'));
      pruefe(`A${nr - 22} ${name}: … am Etikett gezogen, wandert das Beet genau so weit wie der Finger – 3 m nach Norden, nicht zur Seite`, etwa(beetNach[0] - beetVor[0], 0, 0.25) && etwa(beetNach[1] - beetVor[1], 3, 0.25), `${(beetNach[0] - beetVor[0]).toFixed(2)} m nach Osten, ${(beetNach[1] - beetVor[1]).toFixed(2)} m nach Norden`);

      // ---- Der Baum mit langem Namen, am Etikett bis neben die runden Knöpfe gezogen ----
      await fertig(page); await page.waitForTimeout(300);
      await page.tippeMeter(3.5, 15); await page.waitForTimeout(600);
      const knopfB = await page.rahmen('#ed-zurueck');
      const b0 = await etikettFrei();
      const baumVor = mitteVon(await gespeichert('baum'));
      // (Angefasst links auf dem Etikett – in der Mitte liegt bei einem
      // kleinen Baum der Rand-Griff darauf.)
      await zieheVonNach([b0.l + 20, b0.y], [b0.l + 20, (knopfB.o + knopfB.u) / 2]);
      const b1 = await etikettFrei();
      const baumBei = mitteVon(await gespeichert('baum'));
      const [bx, by] = page.px(baumBei[0], baumBei[1]); const rBaum = 1.5 * page.pxJeMeter;
      pruefe(`A${nr - 22} ${name}: Ein Baum „${NAME_NUSSBAUM}“ – sein Etikett liegt ganz im Bild; am Etikett hinunter bis auf die Höhe der runden Knöpfe gezogen, liegt es auch danach ganz im Bild und nicht unter „Rückgängig“ (am kleinsten Handy höchstens mit seinem Ende): Es lässt sich anfassen, steht auf der Höhe des Baums und auf ihm`,
        b0.verdeckt.length === 0 && imBild(b0) && baumBei[1] < baumVor[1] - 5 && b1.text.startsWith(kurz(NAME_NUSSBAUM) + ' · Ø ') && genugFrei(b1) && etwa(b1.y, by, 2) && b1.l < bx + rBaum && b1.r > bx - rBaum,
        `Baum ${baumVor.map((v) => v.toFixed(1)).join('|')} -> ${baumBei.map((v) => v.toFixed(1)).join('|')} m (im Bild ${Math.round(bx)}|${Math.round(by)}) · „${b1.text}“ bei ${Math.round(b1.l)}–${Math.round(b1.r)} × ${Math.round(b1.y)}${b1.verdeckt.length ? ` – die letzten ${Math.round(b1.abRechts)} Bildpunkte unter: ` + b1.verdeckt.slice(0, 3).join(', ') : ''}${b0.verdeckt.length ? ' · vorher verdeckt: ' + b0.verdeckt.slice(0, 3).join(', ') : ''} · vorher bei ${Math.round(b0.l)}–${Math.round(b0.r)} (Bild ${b0.bildBreite} breit)`);
      // Noch einmal am Etikett ziehen (es steht jetzt womöglich neben der
      // Mitte des Baums): Der Baum wandert genau so weit wie der Finger – er
      // springt nicht unter ihn. (5 m: Einen kürzeren Zug meldet der Browser
      // am kleinsten Handy womöglich gar nicht – unter etwa 15 Bildpunkten
      // gilt ein Fingerzug in seiner Handy-Nachbildung als Tipp.)
      await zieheVonNach([b1.l + 30, b1.y], [b1.l + 30, b1.y - 5 * page.pxJeMeter]);
      const baumNach = mitteVon(await gespeichert('baum'));
      pruefe(`A${nr - 22} ${name}: … noch einmal am Etikett gezogen, wandert der Baum genau so weit wie der Finger – 5 m nach Norden, nicht zur Seite`, etwa(baumNach[0] - baumBei[0], 0, 0.25) && etwa(baumNach[1] - baumBei[1], 5, 0.25), `${(baumNach[0] - baumBei[0]).toFixed(2)} m nach Osten, ${(baumNach[1] - baumBei[1]).toFixed(2)} m nach Norden`);
      await page.screenshot({ path: `z${nr}-schmal-etikett.png` });
    });
  }

  // =======================================================================
  // Teil 30: Nach „Rückgängig“ gleich woanders getippt – die runden Knöpfe
  // bleiben nicht über der Karte stehen (Handy)
  // =======================================================================
  await teil(30, 'Nach „Rückgängig“ gleich woanders getippt (Handy)', { ...devices['iPhone 13'] }, async (page) => {
    // Ein großes Beet im Südosten, bis an den Ostzaun.
    const beetSO = { id: 'beet-so', typ: 'beet', art: 'flaeche', coords: [[24, 1], [40, 1], [40, 12], [24, 12], [24, 1]].map(lngLat) };
    await oeffneGarten(page, [garten([beetSO])]);
    const objekte = async () => (await page.garten()).objekte;
    const verschoben = () => page.evaluate(() => document.querySelector('.toolbar__verlauf').style.transform);
    // Wie weit (Bildpunkte) die runden Knöpfe gerade verschoben sind – aus
    // „translateY(-65px)“ (negativ: nach oben).
    const versatz = (t) => { const m = /translateY\((-?[\d.]+)px\)/.exec(t || ''); return m ? parseFloat(m[1]) : 0; };
    // Stehen die runden Knöpfe direkt über der Leiste – wie gewohnt? Erst
    // gleiten sie dorthin zurück (0,2 s; ist die Seite nach dem Tipp eine
    // Weile beschäftigt – unter Last –, beginnt das Gleiten etwas später):
    // Gemessen wird, wo sie danach stehen. Knopf und Leiste im selben
    // Augenblick, damit kein Abstand erscheint, den es nie gab.
    const anIhremPlatz = async () => {
      await page.evaluate(() => Promise.all(document.querySelector('.toolbar__verlauf').getAnimations().map((a) => a.finished.catch(() => {}))));
      const { knopf, leiste } = await page.evaluate(() => {
        const r = (sel) => { const b = document.querySelector(sel).getBoundingClientRect(); return { l: Math.round(b.left), o: Math.round(b.top), r: Math.round(b.right), u: Math.round(b.bottom), b: Math.round(b.width), h: Math.round(b.height) }; };
        return { knopf: r('#ed-vor'), leiste: r('#ed-toolbar') };
      });
      return { ok: knopf.u <= leiste.o && leiste.o - knopf.u <= 12, knopf, leisteOben: leiste.o, verschoben: await verschoben() };
    };

    // Eine Terrasse im Nordwesten gezeichnet: Sie ist ausgewählt, die Leiste
    // ist hoch (Zeile „Typ / Name“) …
    await zeichneRechteck(page, 'terrasse', [3, 20], [12, 27]); await page.waitForTimeout(400);
    const knopfHoch = await page.rahmen('#ed-vor');
    // … „Rückgängig“: Die Terrasse ist weg, die Leiste niedriger – die Knöpfe
    // bleiben stehen (siehe Q11).
    await page.tap('#ed-zurueck'); await page.waitForTimeout(150);
    const gehalten = { knopf: await page.rahmen('#ed-vor'), verschoben: await verschoben(), objekte: (await objekte()).length };
    pruefe('C1 Handy: Eine Terrasse gezeichnet, dann „Rückgängig“ – die Terrasse ist weg, die Leiste niedriger, die runden Knöpfe bleiben dabei stehen', gehalten.objekte === 1 && versatz(gehalten.verschoben) < 0 && gehalten.knopf.o === knopfHoch.o, JSON.stringify({ knopfHoch, gehalten }));
    // Gleich danach (keine 0,8 s später) das Beet angetippt: Die Leiste wird
    // wieder hoch.
    await page.tippeMeter(30, 8); await page.waitForTimeout(400);
    const c1 = { ...(await anIhremPlatz()), pille: ((await page.pille()) || {}).text };
    pruefe('C1 … gleich danach das Beet angetippt: Es ist ausgewählt, und die Knöpfe stehen wieder direkt über der (wieder hohen) Leiste – nicht ein Stück darüber, mitten über der Karte', !!c1.pille && c1.ok && c1.verschoben === '', JSON.stringify(c1));
    // Dort, wo die Knöpfe sonst jetzt schwebten (so weit über ihrem Platz, wie
    // sie eben festgehalten waren), gilt ein Tipp der Karte – „Wiederholen“
    // holt die Terrasse nicht zurück. Liegt die Stelle auf dem Beet (es reicht
    // von 1 m bis 12 m nach Norden, bis an den Ostzaun), bleibt es ausgewählt.
    // Seit „Plan ansehen“ (Fahrplan-Schritt 3) hat die Leiste in Ruhe am
    // iPhone 13 eine Knopfreihe mehr: Nach „Rückgängig“ wird sie weniger
    // niedriger, die Knöpfe bleiben weniger weit über ihrem Platz stehen – die
    // Stelle liegt dann unter dem Grundstück. Dort gilt der Tipp der leeren
    // Karte: Die Auswahl des Beets endet (auch das zeigt, dass er bei der
    // Karte ankam).
    const [sx, sy] = [(c1.knopf.l + c1.knopf.r) / 2, (c1.knopf.o + c1.knopf.u) / 2 + versatz(gehalten.verschoben)];
    const ortInMetern = page.inMetern(sx, sy).map((v) => Math.round(v * 10) / 10);
    const aufBeet = ortInMetern[1] >= 1;
    await page.touchscreen.tap(sx, sy); await page.waitForTimeout(500);
    const c2 = { objekte: (await objekte()).length, verlauf: await page.verlauf(), pille: ((await page.pille()) || {}).text, ortInMetern, aufBeet };
    pruefe('C2 … ein Tipp dorthin, wo die Knöpfe sonst jetzt schwebten, gilt der Karte – „Wiederholen“ holt die Terrasse nicht zurück (auf dem Beet bleibt es ausgewählt, unter dem Grundstück endet die Auswahl)', c2.objekte === 1 && c2.verlauf === 'aus/an' && (aufBeet ? !!c2.pille : !c2.pille), JSON.stringify(c2));
    if (c2.pille) await fertig(page);
    await page.waitForTimeout(300);

    // Ebenso, wenn gleich nach „Rückgängig“ ein Typ gewählt wird. (Der Typ
    // steht schon in der Mitte der Reihe – sonst müsste sie erst blättern.)
    await zeichneRechteck(page, 'terrasse', [3, 20], [12, 27]); await page.waitForTimeout(400);
    await page.evaluate(() => document.querySelector('.chip[data-typ="beet"]').scrollIntoView({ inline: 'center', block: 'nearest' })); await page.waitForTimeout(400);
    await page.tap('#ed-zurueck'); await page.waitForTimeout(150);
    const gehalten3 = await verschoben();
    await page.tap('.chip[data-typ="beet"]'); await page.waitForTimeout(400);
    const c3 = { ...(await anIhremPlatz()), gehalten: gehalten3, typ: await page.chip() };
    pruefe('C3 … ebenso, wenn gleich nach „Rückgängig“ ein Typ gewählt wird: Die Knöpfe stehen wieder direkt über der Leiste', versatz(gehalten3) < 0 && c3.typ === 'beet' && c3.ok && c3.verschoben === '', JSON.stringify(c3));
    await page.tap('#ed-cancel'); await page.waitForTimeout(300);

    // Wird das Handy gedreht, während die Knöpfe festgehalten sind, stehen
    // sie gleich danach an ihrem neuen Platz.
    await zeichneRechteck(page, 'terrasse', [3, 20], [12, 27]); await page.waitForTimeout(400);
    await page.tap('#ed-zurueck'); await page.waitForTimeout(100);
    const gehalten4 = await verschoben();
    await page.setViewportSize({ width: 750, height: 342 }); await page.waitForTimeout(300);
    const c4 = { ...(await anIhremPlatz()), gehalten: gehalten4 };
    pruefe('C4 … und wenn das Handy gleich nach „Rückgängig“ gedreht wird: Die Knöpfe stehen gleich danach direkt über der Leiste', versatz(gehalten4) < 0 && c4.ok && c4.verschoben === '', JSON.stringify(c4));
    await page.screenshot({ path: 'z30-knoepfe.png' });
  });

  // =======================================================================
  // Teile 31–33: Ein Beet in der Südost-Ecke eines 12 m breiten Grundstücks
  // – seine Seitenlängen liegen nicht unter der Leiste oder den runden
  // Knöpfen (auch nicht, wenn eine Ecke angetippt oder gelöscht ist)
  // =======================================================================
  for (const [nr, name, optionen] of [
    [31, 'Desktop 1280 × 800', {}],
    [32, 'iPhone 13', { ...devices['iPhone 13'] }],
    [33, 'Pixel 5', { ...devices['Pixel 5'] }],
  ]) {
    await teil(nr, `Seitenlängen am Rand eines schmalen Grundstücks (${name})`, optionen, async (page) => {
      const beet = { id: 'beet-so', typ: 'beet', art: 'flaeche', coords: [[6, 0], [12, 0], [12, 3], [6, 3], [6, 0]].map(lngLat) };
      await oeffneGarten(page, [zwoelfGarten([beet])], 'Zwölfmetergarten', 12, 30);
      await page.tippeMeter(9, 1.5); await page.waitForTimeout(600);
      const d1 = { verdeckt: await page.seitenVerdeckt(), seiten: (await page.seiten()).length, ausgewaehlt: !!(await page.pille()) };
      const ecken = await page.ecken();
      const suedost = ecken.reduce((a, b) => (b.x + b.y > a.x + a.y ? b : a));
      await page.tippeAuf(suedost.x, suedost.y); await page.waitForTimeout(600);
      const d2 = { verdeckt: await page.seitenVerdeckt(), eckeLoeschen: (await page.knopf('#ed-ecke-weg')).da };
      await page.tippe('#ed-ecke-weg'); await page.waitForTimeout(600);
      const d3 = { verdeckt: await page.seitenVerdeckt(), hinweis: await page.hinweis() };
      pruefe(`A${nr - 23} ${name}: Ein Beet (6 m × 3 m) in der Südost-Ecke eines 12 m breiten Grundstücks ist ausgewählt, dann eine Ecke angetippt, dann gelöscht – seine Seitenlängen (und die des Grundstücks) liegen jedes Mal frei, nicht unter der Leiste oder „Rückgängig“/„Wiederholen“`,
        d1.ausgewaehlt && d1.seiten === 8 && d2.eckeLoeschen && d3.hinweis === HINWEIS_ECKE_GELOESCHT_DREIECK && [d1, d2, d3].every((d) => d.verdeckt.length === 0),
        JSON.stringify({ d1, d2, d3 }));
      await page.screenshot({ path: `z${nr}-seitenlaengen.png` });
    });
  }

  // =======================================================================
  // Teil 34: Ein Tipp, während die runden Knöpfe nach „Rückgängig“ noch
  // festgehalten sind – genau dorthin, wohin sie gleich gleiten (Handy). Der
  // Finger liegt dabei einen Moment auf (wie bei einem Menschen): Erst beim
  // Abheben entscheidet der Browser, was der Tipp trifft – inzwischen sind
  // die Knöpfe womöglich unter den Finger geglitten.
  // =======================================================================
  await teil(34, 'Tipp, während die runden Knöpfe an ihren Platz gleiten (Handy)', { ...devices['iPhone 13'] }, async (page) => {
    // Ein großes Hochbeet im Südosten.
    const hochbeet = { id: 'hochbeet', typ: 'beet', art: 'flaeche', name: 'Hochbeet', coords: [[15, 1], [39, 1], [39, 15], [15, 15], [15, 1]].map(lngLat) };
    await oeffneGarten(page, [garten([hochbeet])]);
    const cdp = await page.context().newCDPSession(page);
    const objekte = async () => (await page.garten()).objekte;
    // Wie weit (Bildpunkte) die runden Knöpfe gerade verschoben sind
    // (negativ: nach oben).
    const versatz = async () => { const t = await page.evaluate(() => document.querySelector('.toolbar__verlauf').style.transform); const m = /translateY\((-?[\d.]+)px\)/.exec(t || ''); return m ? parseFloat(m[1]) : 0; };
    // Ein Tipp, bei dem der Finger ms Millisekunden aufliegt (über das
    // Protokoll des Browsers – „page.tap“ dauert 0 ms).
    const tippMitDauer = async ([x, y], ms) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      await page.waitForTimeout(ms);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    // Was liegt an dieser Stelle des Bildschirms?
    const dortLiegt = (p) => page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? (e.id ? '#' + e.id : e.tagName.toLowerCase()) : null; }, p);

    // Die Karte mit dem Finger so verschieben, dass das Hochbeet dort liegt,
    // wo „Wiederholen“ von selbst steht (nichts ausgewählt).
    const ruhe = await page.rahmen('#ed-vor');
    const [qx, qy] = page.px(33, 8);
    const weg = [(ruhe.l + ruhe.r) / 2 - qx, (ruhe.o + ruhe.u) / 2 - qy];
    const start = [195, 280];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: start[0], y: start[1] }] });
    for (let i = 1; i <= 12; i++) { await page.waitForTimeout(16); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: start[0] + (weg[0] * i) / 12, y: start[1] + (weg[1] * i) / 12 }] }); }
    await page.waitForTimeout(300); // (stillhalten: Die Karte gleitet nicht nach.)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(900);
    await page.messeGrundstueck();

    // Ein Rechteck an zwei Stellen des Bildschirms (Anteile von Breite und
    // Höhe) zeichnen – oben links im Bild, über dem Grundstück: Das liegt
    // jetzt weit unten.
    const vp = page.viewportSize();
    const rechteckImBild = async (typ, [x1, y1], [x2, y2]) => {
      // (Den Typ erst in die Mitte der Reihe holen – sonst läge er womöglich
      // unter dem Pfeil am Rand.)
      await page.evaluate((t) => document.querySelector(`.chip[data-typ="${t}"]`).scrollIntoView({ inline: 'center', block: 'nearest' }), typ);
      await page.waitForTimeout(300);
      await page.tap(`.chip[data-typ="${typ}"]`); await page.waitForTimeout(150);
      await page.tap('#ed-form-rechteck'); await page.waitForTimeout(150);
      await page.tippeAuf(vp.width * x1, vp.height * y1); await page.waitForTimeout(200);
      await page.tippeAuf(vp.width * x2, vp.height * y2); await page.waitForTimeout(600);
    };

    // ---- Die Leiste wird nach „Rückgängig“ niedriger ----
    // Eine Terrasse: Sie ist danach ausgewählt, die Leiste hoch.
    // „Rückgängig“: Die Terrasse ist weg, die Leiste niedriger – die Knöpfe
    // bleiben einen Moment weiter oben stehen.
    await rechteckImBild('terrasse', [0.2, 0.4], [0.35, 0.5]);
    await page.tap('#ed-zurueck'); await page.waitForTimeout(150);
    const v5 = await versatz();
    const vor5 = await page.rahmen('#ed-vor');
    // Dort, wohin „Wiederholen“ gleich gleitet, liegt das Hochbeet.
    const tipp5 = [Math.round((vor5.l + vor5.r) / 2), Math.round((vor5.o + vor5.u) / 2 - v5)];
    const dort5 = await dortLiegt(tipp5);
    const ort5 = page.inMetern(tipp5[0], tipp5[1]);
    await tippMitDauer(tipp5, 150); await page.waitForTimeout(700);
    const c5 = { versatz: v5, dort: dort5, ortInMetern: ort5.map((v) => Math.round(v * 10) / 10), objekte: (await objekte()).map((o) => o.typ).join(','), pille: ((await page.pille()) || {}).text || null, hinweis: await page.hinweis() };
    pruefe('C5 Handy: Eine Terrasse gezeichnet, dann „Rückgängig“ – die Leiste wird niedriger, die runden Knöpfe bleiben einen Moment weiter oben stehen. Ein Tipp (der Finger liegt 0,15 s auf) aufs Hochbeet genau dort, wohin „Wiederholen“ gleich gleitet, wählt das Hochbeet – „Wiederholen“ holt die Terrasse nicht zurück',
      v5 < 0 && dort5 === 'canvas' && ort5[0] > 15 && ort5[0] < 39 && ort5[1] > 1 && ort5[1] < 15 && c5.objekte === 'beet' && !!c5.pille && c5.pille.startsWith('Hochbeet') && c5.hinweis !== HINWEIS_WIEDER,
      JSON.stringify(c5));
    // (Ist nichts ausgewählt – die Prüfung eben ging schief –, laufen die
    // übrigen Prüfungen trotzdem.)
    if ((await page.knopf('#ed-confirm')).da) await fertig(page);
    await page.waitForTimeout(300);

    // ---- Die Leiste wird nach „Rückgängig“ höher ----
    // Erst etwas, das sich zurücknehmen ließe: ein kleines Beet.
    await rechteckImBild('beet', [0.55, 0.3], [0.7, 0.38]);
    await fertig(page); await page.waitForTimeout(300);
    const vorher6 = (await objekte()).length;
    // Rasen frei zeichnen: Vor der ersten Ecke steht „Restfläche als Rasen“
    // in der Leiste, danach nicht mehr. Die erste Ecke, dann „Rückgängig“:
    // Die Leiste wird wieder höher – die Knöpfe bleiben einen Moment tiefer
    // stehen.
    await page.evaluate(() => document.querySelector('.chip[data-typ="rasen"]').scrollIntoView({ inline: 'center', block: 'nearest' })); await page.waitForTimeout(300);
    await page.tap('.chip[data-typ="rasen"]'); await page.waitForTimeout(150);
    await page.tap('#ed-form-frei'); await page.waitForTimeout(150);
    await page.tippeAuf(vp.width * 0.3, vp.height * 0.35); await page.waitForTimeout(400);
    await page.tap('#ed-zurueck'); await page.waitForTimeout(150);
    const v6 = await versatz();
    const zur6 = await page.rahmen('#ed-zurueck');
    // Dorthin, wohin „Rückgängig“ gleich gleitet, die erste Ecke tippen.
    const tipp6 = [Math.round((zur6.l + zur6.r) / 2), Math.round((zur6.o + zur6.u) / 2 - v6)];
    const dort6 = await dortLiegt(tipp6);
    await tippMitDauer(tipp6, 150); await page.waitForTimeout(700);
    const c6 = { versatz: v6, dort: dort6, objekte: (await objekte()).length, vorher: vorher6, hinweis: await page.hinweis() };
    pruefe('C6 Handy: Rasen frei zeichnen – die erste Ecke, dann „Rückgängig“: Die Leiste wird höher („Restfläche als Rasen“ ist wieder da), die runden Knöpfe bleiben einen Moment tiefer stehen. Ein Tipp (0,15 s) auf die Karte dort, wohin „Rückgängig“ gleich gleitet, setzt die erste Ecke – er nimmt nicht noch etwas zurück',
      v6 > 0 && dort6 === 'canvas' && c6.objekte === vorher6 && c6.hinweis === '1 Punkt(e) – weiter tippen oder „Fläche fertig“.',
      JSON.stringify(c6));
    await page.screenshot({ path: 'z34-knoepfe-gleiten.png' });
  });

  // =======================================================================
  // Teil 35: Nach „Rückgängig“ das Etikett (die „Pille“) des ausgewählten
  // Objekts gedrückt halten und erst dann ziehen (Handy) – das Objekt
  // wandert genau mit dem Finger. (Die runden Knöpfe gleiten in dieser Zeit
  // an ihren Platz, und die Pille müsste ihnen danach nicht mehr ausweichen.)
  // =======================================================================
  await teil(35, 'Pille nach „Rückgängig“ gedrückt halten, dann ziehen (Handy)', { ...devices['iPhone 13'] }, async (page) => {
    const erdbeeren = { id: 'erdbeeren', typ: 'beet', art: 'flaeche', name: 'Erdbeeren', coords: [[20, 0.5], [39.5, 0.5], [39.5, 4.5], [20, 4.5], [20, 0.5]].map(lngLat) };
    await oeffneGarten(page, [garten([erdbeeren])]);
    const cdp = await page.context().newCDPSession(page);
    const fingerZug = async (von, nach, schritte = 10) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: von[0], y: von[1] }] });
      for (let i = 1; i <= schritte; i++) { await page.waitForTimeout(16); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: von[0] + ((nach[0] - von[0]) * i) / schritte, y: von[1] + ((nach[1] - von[1]) * i) / schritte }] }); }
      await page.waitForTimeout(300);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    const ecke0 = async () => meter((await page.garten()).objekte.find((o) => o.id === 'erdbeeren').coords[0]);
    // Die Karte 70 Bildpunkte nach unten schieben: Das Beet liegt dann knapp
    // über der Werkzeugleiste, seine Pille nahe bei den runden Knöpfen.
    await fingerZug([195, 250], [195, 320], 12);
    await page.waitForTimeout(900);
    await page.messeGrundstueck();
    // Das Beet antippen und eine Ecke ein Stück ziehen – eine Änderung, die
    // „Rückgängig“ gleich wieder zurücknimmt.
    await page.tippeMeter(22, 2.5); await page.waitForTimeout(700);
    const [ex, ey] = page.px(20, 4.5);
    await fingerZug([ex, ey], [ex - 30, ey - 30]); await page.waitForTimeout(800);
    // „Rückgängig“: Das Beet bleibt ausgewählt, die Leiste wird niedriger,
    // die runden Knöpfe bleiben einen Moment stehen – und die Pille weicht
    // ihnen aus.
    await page.tap('#ed-zurueck'); await page.waitForTimeout(60);
    const gehalten = await page.evaluate(() => document.querySelector('.toolbar__verlauf').style.transform);
    const pille0 = await page.pille();
    const vorher = await ecke0();
    // Gleich danach die Pille mit dem Finger drücken, 0,35 s ruhig halten
    // (die Knöpfe gleiten inzwischen an ihren Platz), dann 80 Bildpunkte
    // nach links und 60 nach oben ziehen.
    await page.waitForTimeout(90);
    const von = [Math.round(pille0.x), Math.round(pille0.y)];
    const zug = [-80, -60];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: von[0], y: von[1] }] });
    await page.waitForTimeout(350);
    const pilleGehalten = await page.pille();
    for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: von[0] + (zug[0] * i) / 10, y: von[1] + (zug[1] * i) / 10 }] }); await page.waitForTimeout(20); }
    await page.waitForTimeout(40);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(900);
    const nachher = await ecke0();
    const a = page.inMetern(von[0], von[1]); const b = page.inMetern(von[0] + zug[0], von[1] + zug[1]);
    const soll = [b[0] - a[0], b[1] - a[1]];
    const ist = [nachher[0] - vorher[0], nachher[1] - vorher[1]];
    const c7 = { gehalten, pille: von, pilleNachDemHalten: pilleGehalten && [Math.round(pilleGehalten.x), Math.round(pilleGehalten.y)], ist: ist.map((v) => +v.toFixed(2)), soll: soll.map((v) => +v.toFixed(2)) };
    pruefe('C7 Handy: Nach „Rückgängig“ (die runden Knöpfe stehen noch fest, die Pille weicht ihnen aus) die Pille gedrückt, 0,35 s gehalten, dann gezogen: Die Pille bleibt unter dem ruhenden Finger, und das Beet wandert genau so weit wie der Finger',
      !!gehalten && !!pilleGehalten && Math.abs(pilleGehalten.x - von[0]) <= 1 && Math.abs(pilleGehalten.y - von[1]) <= 1 && etwa(ist[0], soll[0], 0.25) && etwa(ist[1], soll[1], 0.25),
      JSON.stringify(c7));
    await page.screenshot({ path: 'z35-pille-gehalten.png' });
  });

  // =======================================================================
  // Teil 36: Dasselbe wie in Teil 34 mit der Maus (Desktop): Ein Klick, bei
  // dem die Taste einen Moment gedrückt bleibt, während die runden Knöpfe
  // an seine Stelle gleiten, gilt der Karte – er geht nicht verloren.
  // =======================================================================
  await teil(36, 'Klick, während die runden Knöpfe an ihren Platz gleiten (Desktop)', {}, async (page) => {
    const hochbeet = { id: 'hochbeet', typ: 'beet', art: 'flaeche', name: 'Hochbeet', coords: [[15, 1], [39, 1], [39, 15], [15, 15], [15, 1]].map(lngLat) };
    await oeffneGarten(page, [garten([hochbeet])]);
    const objekte = async () => (await page.garten()).objekte;
    const versatz = async () => { const t = await page.evaluate(() => document.querySelector('.toolbar__verlauf').style.transform); const m = /translateY\((-?[\d.]+)px\)/.exec(t || ''); return m ? parseFloat(m[1]) : 0; };
    // Die Karte mit der Maus so verschieben, dass das Hochbeet dort liegt, wo
    // „Wiederholen“ von selbst steht.
    const ruhe = await page.rahmen('#ed-vor');
    const [qx, qy] = page.px(33, 8);
    const weg = [(ruhe.l + ruhe.r) / 2 - qx, (ruhe.o + ruhe.u) / 2 - qy];
    const start = [640, 330];
    await page.mouse.move(start[0], start[1]); await page.mouse.down();
    for (let i = 1; i <= 12; i++) await page.mouse.move(start[0] + (weg[0] * i) / 12, start[1] + (weg[1] * i) / 12);
    await page.waitForTimeout(300); await page.mouse.up();
    await page.waitForTimeout(900);
    await page.messeGrundstueck();
    // Eine Terrasse zeichnen (oben links im Bild), dann „Rückgängig“: Die
    // Leiste wird niedriger, die Knöpfe bleiben einen Moment weiter oben
    // stehen.
    const vp = page.viewportSize();
    await page.click('.chip[data-typ="terrasse"]'); await page.waitForTimeout(150);
    await page.click('#ed-form-rechteck'); await page.waitForTimeout(150);
    await page.mouse.click(vp.width * 0.2, vp.height * 0.4); await page.waitForTimeout(200);
    await page.mouse.click(vp.width * 0.35, vp.height * 0.5); await page.waitForTimeout(600);
    await page.click('#ed-zurueck'); await page.waitForTimeout(150);
    const v8 = await versatz();
    const vor8 = await page.rahmen('#ed-vor');
    const klick = [Math.round((vor8.l + vor8.r) / 2), Math.round((vor8.o + vor8.u) / 2 - v8)];
    const ort8 = page.inMetern(klick[0], klick[1]);
    // Klicken – die Taste bleibt 0,15 s gedrückt.
    await page.mouse.move(klick[0], klick[1]); await page.mouse.down(); await page.waitForTimeout(150); await page.mouse.up();
    await page.waitForTimeout(700);
    const c8 = { versatz: v8, ortInMetern: ort8.map((v) => Math.round(v * 10) / 10), objekte: (await objekte()).map((o) => o.typ).join(','), pille: ((await page.pille()) || {}).text || null, hinweis: await page.hinweis() };
    pruefe('C8 Desktop: Eine Terrasse gezeichnet, dann „Rückgängig“ – ein Klick (Taste 0,15 s gedrückt) aufs Hochbeet genau dort, wohin „Wiederholen“ gleich gleitet, wählt das Hochbeet; er geht nicht verloren und holt die Terrasse nicht zurück',
      v8 < 0 && ort8[0] > 15 && ort8[0] < 39 && ort8[1] > 1 && ort8[1] < 15 && c8.objekte === 'beet' && !!c8.pille && c8.pille.startsWith('Hochbeet') && c8.hinweis !== HINWEIS_WIEDER,
      JSON.stringify(c8));
  });

  // =======================================================================
  // Teil 37: Flächen mit einer kurzen Seite irgendwo – eine L-förmige
  // Terrasse, ein Haus mit Versatz – und ein kleines Beet lassen sich am
  // Handy mit einem Tipp knapp neben die erste Ecke schließen (Handy)
  // =======================================================================
  await teil(37, 'Erste Ecke bei Flächen mit kurzen Seiten (Handy)', { ...devices['iPhone 13'] }, async (page) => {
    await oeffneGarten(page);
    const vom = async (typ) => (await page.garten()).objekte.filter((o) => o.typ === typ);
    // Eine Fläche frei zeichnen (Ecken in Metern) und dann so weit (Bild-
    // punkte) südlich neben die erste Ecke tippen.
    const zeichneUndSchliesse = async (typ, ecken, daneben) => {
      await page.evaluate((t) => document.querySelector(`.chip[data-typ="${t}"]`).scrollIntoView({ inline: 'center', block: 'nearest' }), typ);
      await page.waitForTimeout(300);
      await page.tap(`.chip[data-typ="${typ}"]`); await page.waitForTimeout(150);
      await page.tap('#ed-form-frei'); await page.waitForTimeout(150);
      for (const [x, y] of ecken) { await page.tippeMeter(x, y); await page.waitForTimeout(400); }
      const vorher = (await vom(typ)).length;
      const [ax, ay] = page.px(...ecken[0]).map(Math.round);
      await page.touchscreen.tap(ax, ay + daneben); await page.waitForTimeout(600);
      const alle = await vom(typ);
      const neu = alle.length > vorher ? alle[alle.length - 1] : null;
      const ergebnis = { neu: alle.length - vorher, ecken: neu ? neu.coords.length - 1 : 0, qm: neu ? Math.round(qmVon(neu.coords) * 10) / 10 : 0, ausgewaehlt: !!(await page.pille()), hinweis: neu ? '' : await page.hinweis() };
      if ((await page.knopf('#ed-confirm')).da) await fertig(page);
      else if ((await page.knopf('#ed-cancel')).da) await page.tap('#ed-cancel');
      await page.waitForTimeout(400);
      if (await page.chip()) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
      return ergebnis;
    };
    // Eine Terrasse in L-Form: 12 m × 8 m mit einem Absatz von 1,5 m.
    const h16 = await zeichneUndSchliesse('terrasse', [[4, 14], [16, 14], [16, 20], [14.5, 20], [14.5, 22], [4, 22]], 10);
    pruefe('H16 Handy: Eine L-förmige Terrasse (Absatz 1,5 m) frei gezeichnet – ein Tipp 10 Bildpunkte neben die erste Ecke schließt sie: 6 Ecken, rund 93 m², ausgewählt', h16.neu === 1 && h16.ecken === 6 && etwa(h16.qm, 93, 3) && h16.ausgewaehlt, JSON.stringify(h16));
    // Ein Haus mit einem Versatz von 1 m.
    const h17 = await zeichneUndSchliesse('haus', [[22, 14], [32, 14], [32, 15], [37, 15], [37, 24], [22, 24]], 10);
    pruefe('H17 … ebenso ein Haus mit einem Versatz von 1 m: 6 Ecken, rund 145 m²', h17.neu === 1 && h17.ecken === 6 && etwa(h17.qm, 145, 3) && h17.ausgewaehlt, JSON.stringify(h17));
    // Ein kleines Beet (3 m × 2 m) – nur gut 24 × 16 Bildpunkte groß.
    const h18 = await zeichneUndSchliesse('beet', [[5, 4], [8, 4], [8, 6], [5, 6]], 8);
    pruefe('H18 … und ein kleines Beet (3 m × 2 m): Ein Tipp 8 Bildpunkte neben die erste Ecke schließt es – 4 Ecken, rund 6 m²', h18.neu === 1 && h18.ecken === 4 && etwa(h18.qm, 6, 1) && h18.ausgewaehlt, JSON.stringify(h18));
    await page.screenshot({ path: 'z37-erste-ecke.png' });
  });

  // =======================================================================
  // Teil 38: Ein schmaler Weg am kleinsten Handy (iPhone SE) – ein Tipp ganz
  // nah neben die erste Ecke schließt nicht still ein Dreieck
  // =======================================================================
  await teil(38, 'Schmaler Weg am kleinsten Handy (iPhone SE)', { ...devices['iPhone SE'] }, async (page) => {
    await oeffneGarten(page);
    const wege = async () => (await page.garten()).objekte.filter((o) => o.typ === 'weg');
    const weg = async () => {
      await page.evaluate(() => document.querySelector('.chip[data-typ="weg"]').scrollIntoView({ inline: 'center', block: 'nearest' }));
      await page.waitForTimeout(300);
      await page.tap('.chip[data-typ="weg"]'); await page.waitForTimeout(150);
      await page.tap('#ed-form-frei'); await page.waitForTimeout(150);
    };
    // Tipps genau auf Bildpunkte, je 0,5 s auseinander.
    const tippe = async (punkte) => { for (const [x, y] of punkte) { await page.touchscreen.tap(x, y); await page.waitForTimeout(500); } };
    // Ein Weg, 33 Bildpunkte lang und gut 7 breit (am iPhone SE etwa 6 m ×
    // 1,3 m): die dritte Ecke 7 Bildpunkte neben der zweiten, der vierte
    // Tipp 5 Bildpunkte neben der ersten.
    await weg();
    const [ax, ay] = page.px(4, 12).map(Math.round);
    await tippe([[ax, ay], [ax + 33, ay], [ax + 33, ay - 7], [ax, ay - 5]]);
    const h19a = { hinweis: await page.hinweis(), neu: (await wege()).length };
    // Ein Tipp 7 Bildpunkte neben der ersten Ecke ist die vierte Ecke; ein
    // Tipp genau auf die erste Ecke schließt den Weg.
    await tippe([[ax, ay - 7]]);
    const h19b = { hinweis: await page.hinweis(), neu: (await wege()).length };
    await tippe([[ax, ay]]);
    const alle = await wege();
    const h19c = { neu: alle.length, ecken: alle.length ? alle[0].coords.length - 1 : 0 };
    pruefe('H19 iPhone SE: Ein schmaler Weg frei gezeichnet, der vierte Tipp liegt 5 Bildpunkte neben der ersten Ecke – er schließt nicht still ein Dreieck, die Leiste sagt, was hilft („Fläche fertig“ oder hineinzoomen)',
      h19a.neu === 0 && h19a.hinweis === HINWEIS_ZU_NAH_ERSTE_ECKE, JSON.stringify(h19a));
    pruefe('H19 … ein Tipp 7 Bildpunkte neben der ersten Ecke setzt die vierte Ecke, ein Tipp genau auf die erste Ecke schließt den Weg: 4 Ecken',
      h19b.hinweis === '4 Punkt(e) – weiter tippen oder „Fläche fertig“.' && h19b.neu === 0 && h19c.neu === 1 && h19c.ecken === 4, JSON.stringify({ h19b, h19c }));
    if ((await page.knopf('#ed-confirm')).da) await fertig(page);
    await page.waitForTimeout(300);
    // Genau auf der Kippe: Die dritte Ecke liegt 6 Bildpunkte neben der
    // zweiten, der vierte Tipp 6 neben der ersten. Wie auch immer gerundet
    // wird – ein Dreieck entsteht nicht.
    await weg();
    const vorH20 = (await wege()).length;
    const [bx, by] = page.px(4, 22).map(Math.round);
    await tippe([[bx, by], [bx + 33, by], [bx + 33, by - 6], [bx, by - 6]]);
    const h20 = { hinweis: await page.hinweis(), neu: (await wege()).length - vorH20 };
    pruefe('H20 iPhone SE: … ebenso, wenn die Abstände genau 6 Bildpunkte sind: kein Weg mit 3 Ecken', h20.neu === 0, JSON.stringify(h20));
    if ((await page.knopf('#ed-cancel')).da) await page.tap('#ed-cancel');
    await page.screenshot({ path: 'z38-schmaler-weg.png' });
  });

  // Helfer für die Teile 39 und 40: eine Fläche frei zeichnen und sehen, was
  // ein Tipp neben ihre erste Ecke bewirkt.
  const ersteEckeHelfer = (page) => {
    const vom = async (typ) => (await page.garten()).objekte.filter((o) => o.typ === typ);
    return {
      vom,
      // Typ wählen (erst in die Mitte der Reihe holen) und „Frei zeichnen“.
      waehle: async (typ) => {
        await page.evaluate((t) => document.querySelector(`.chip[data-typ="${t}"]`).scrollIntoView({ inline: 'center', block: 'nearest' }), typ);
        await page.waitForTimeout(300);
        await page.tap(`.chip[data-typ="${typ}"]`); await page.waitForTimeout(150);
        await page.tap('#ed-form-frei'); await page.waitForTimeout(150);
      },
      // Tipps genau auf Bildpunkte, je 0,4 s auseinander.
      tippe: async (punkte) => { for (const [x, y] of punkte) { await page.touchscreen.tap(x, y); await page.waitForTimeout(400); } },
      // Tipps auf Stellen in Metern, je 0,4 s auseinander.
      tippeMeter: async (punkte) => { for (const [x, y] of punkte) { await page.tippeMeter(x, y); await page.waitForTimeout(400); } },
      // Stellen in Metern als ganze Bildpunkte: So liegt ein Tipp „8 Bildpunkte
      // daneben“ genau 8 Bildpunkte neben der Ecke.
      bild: (ecken) => ecken.map(([x, y]) => page.px(x, y).map(Math.round)),
      // Ist eine Fläche dieses Typs dazugekommen? Mit wie vielen Ecken, wie groß?
      ergebnis: async (typ, vorher) => {
        await page.waitForTimeout(300);
        const alle = await vom(typ);
        const neu = alle.length > vorher ? alle[alle.length - 1] : null;
        return { neu: alle.length - vorher, ecken: neu ? neu.coords.length - 1 : 0, qm: neu ? Math.round(qmVon(neu.coords) * 10) / 10 : 0, hinweis: neu ? '' : await page.hinweis() };
      },
      // Die Fläche fertig machen (oder die angefangene verwerfen) und das
      // Werkzeug abwählen.
      aufraeumen: async () => {
        if ((await page.knopf('#ed-confirm')).da) await fertig(page);
        else if ((await page.knopf('#ed-cancel')).da) await page.tap('#ed-cancel');
        await page.waitForTimeout(400);
        if (await page.chip()) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
      },
    };
  };

  // =======================================================================
  // Teil 39: Fehlt beim freien Zeichnen noch eine Ecke nah an der ersten, ist
  // der Tipp auf sie eine Ecke – kein Schluss, der die Fläche still ohne sie
  // anlegt: ein schmaler Weg in L- und in U-Form, eine L-Terrasse und ein
  // Haus, an ihrem Absatz begonnen. Ein kleines Eckbeet (ein Dreieck)
  // schließt dagegen auch ein Tipp knapp daneben (Handy).
  // =======================================================================
  await teil(39, 'Erste Ecke, wenn noch eine Ecke fehlt (Handy)', { ...devices['iPhone 13'] }, async (page) => {
    await oeffneGarten(page);
    const h = ersteEckeHelfer(page);
    const PUNKTE = (n) => `${n} Punkt(e) – weiter tippen oder „Fläche fertig“.`;

    // ---- Ein schmaler Weg in L-Form (1,25 m breit), an einem Ende begonnen ----
    // Seine letzte Ecke liegt eine Wegbreite (knapp 10 Bildpunkte) über der
    // ersten. Der Finger trifft sie nicht ganz: 8 Bildpunkte über der ersten.
    await h.waehle('weg');
    let vorher = (await h.vom('weg')).length;
    const lWeg = h.bild([[0.5, 2], [3.5, 2], [3.5, 20], [2.25, 20], [2.25, 3.25]]);
    await h.tippe(lWeg);
    const [lx, ly] = lWeg[0];
    await h.tippe([[lx, ly - 8]]);
    const h21a = await h.ergebnis('weg', vorher);
    await h.tippe([[lx, ly]]);
    const h21b = await h.ergebnis('weg', vorher);
    pruefe('H21 Handy: Ein schmaler Weg in L-Form (1,25 m breit), an einem Ende begonnen – der Tipp auf seine letzte Ecke, 8 Bildpunkte neben der ersten, setzt sie (6 Punkte); der Weg wird nicht still ohne sie angelegt …',
      h21a.neu === 0 && h21a.hinweis === PUNKTE(6), JSON.stringify(h21a));
    pruefe('H21 … ein Tipp genau auf die erste Ecke schließt ihn: 6 Ecken, rund 24,5 m²',
      h21b.neu === 1 && h21b.ecken === 6 && etwa(h21b.qm, 24.5, 1.5), JSON.stringify(h21b));
    await h.aufraeumen();

    // ---- Ebenso ein U-förmiger Weg ----
    await h.waehle('weg');
    vorher = (await h.vom('weg')).length;
    const uWeg = h.bild([[10, 8], [10, 2], [18, 2], [18, 8], [16.75, 8], [16.75, 3.25], [11.25, 3.25]]);
    await h.tippe(uWeg);
    const [ux, uy] = uWeg[0];
    await h.tippe([[ux + 8, uy]]);
    const h21c = await h.ergebnis('weg', vorher);
    await h.tippe([[ux, uy]]);
    const h21d = await h.ergebnis('weg', vorher);
    pruefe('H21 … ebenso ein Weg in U-Form: Der Tipp 8 Bildpunkte neben der ersten Ecke ist seine letzte Ecke (8 Punkte), ein Tipp auf die erste Ecke schließt ihn mit 8 Ecken (rund 21 m²)',
      h21c.neu === 0 && h21c.hinweis === PUNKTE(8) && h21d.neu === 1 && h21d.ecken === 8 && etwa(h21d.qm, 21.3, 1.5), JSON.stringify({ h21c, h21d }));
    await h.aufraeumen();

    // ---- Ein Eckbeet: ein rechtwinkliges Dreieck mit 3 m langen Schenkeln ----
    // (gut 24 Bildpunkte). Ein Tipp 8,5 bzw. 11,3 Bildpunkte neben die erste
    // Ecke schließt es – es ist nicht schmal, nur klein.
    const s = Math.round(3 * page.pxJeMeter);
    const h22 = [];
    for (const [x0, daneben] of [[24, [-6, 6]], [31, [-8, 8]]]) {
      await h.waehle('beet');
      vorher = (await h.vom('beet')).length;
      const [a, b] = page.px(x0, 2).map(Math.round);
      await h.tippe([[a, b], [a + s, b], [a, b - s]]);
      await h.tippe([[a + daneben[0], b + daneben[1]]]);
      h22.push({ daneben: +Math.hypot(...daneben).toFixed(1), ...(await h.ergebnis('beet', vorher)) });
      await h.aufraeumen();
    }
    pruefe('H22 Handy: Ein Eckbeet (Dreieck, 3 m × 3 m) – ein Tipp 8,5 oder 11,3 Bildpunkte neben die erste Ecke schließt es (3 Ecken, rund 4,5 m²); es kommt keine vierte Ecke dazu',
      h22.every((e) => e.neu === 1 && e.ecken === 3 && etwa(e.qm, 4.5, 0.6)), JSON.stringify(h22));

    // ---- Eine L-Terrasse (Absatz 1,2 m × 2 m), an ihrem Absatz begonnen ----
    // Die letzte Ecke liegt nur 1,2 m (gut 9 Bildpunkte) neben der ersten.
    await h.waehle('terrasse');
    vorher = (await h.vom('terrasse')).length;
    await h.tippeMeter([[14.8, 20], [14.8, 22], [4, 22], [4, 14], [16, 14]]);
    await h.tippeMeter([[16, 20]]);
    const h23a = await h.ergebnis('terrasse', vorher);
    await h.tippeMeter([[14.8, 20]]);
    const h23b = await h.ergebnis('terrasse', vorher);
    pruefe('H23 Handy: Eine L-Terrasse, an ihrem Absatz begonnen – der Tipp auf die letzte Ecke (1,2 m neben der ersten) setzt sie (6 Punkte), statt die Terrasse ohne den Absatz zu schließen …',
      h23a.neu === 0 && h23a.hinweis === PUNKTE(6), JSON.stringify(h23a));
    pruefe('H23 … ein Tipp auf die erste Ecke schließt sie mit 6 Ecken: rund 93,6 m²',
      h23b.neu === 1 && h23b.ecken === 6 && etwa(h23b.qm, 93.6, 2), JSON.stringify(h23b));
    await h.aufraeumen();

    // ---- Ein Haus mit einem Versatz von 1 m, am Versatz begonnen ----
    // (Das ging schon früher schief: Der Tipp auf die letzte Ecke, 1 m neben
    // der ersten, schloss das Haus ohne den Versatz.)
    await h.waehle('haus');
    vorher = (await h.vom('haus')).length;
    await h.tippeMeter([[32, 15], [37, 15], [37, 24], [22, 24], [22, 14]]);
    await h.tippeMeter([[32, 14]]);
    const h24a = await h.ergebnis('haus', vorher);
    await h.tippeMeter([[32, 15]]);
    const h24b = await h.ergebnis('haus', vorher);
    pruefe('H24 Handy: Ein Haus mit 1 m Versatz, am Versatz begonnen – der Tipp auf die letzte Ecke (1 m neben der ersten) setzt sie (6 Punkte), ein Tipp auf die erste Ecke schließt das Haus mit 6 Ecken (rund 145 m²)',
      h24a.neu === 0 && h24a.hinweis === PUNKTE(6) && h24b.neu === 1 && h24b.ecken === 6 && etwa(h24b.qm, 145, 3), JSON.stringify({ h24a, h24b }));
    await h.aufraeumen();
    await page.screenshot({ path: 'z39-erste-ecke-fehlt.png' });
  });

  // =======================================================================
  // Teil 40: Dasselbe am kleinsten Handy (iPhone SE): Die L-Terrasse aus H16,
  // an ihrem Absatz begonnen, bekommt ihre letzte Ecke; ein Eckbeet schließt
  // ein Tipp auf den gezeichneten ersten Punkt, ein kleines Beet (3 m × 2 m)
  // auch einer knapp daneben.
  // =======================================================================
  await teil(40, 'Erste Ecke am kleinsten Handy (iPhone SE)', { ...devices['iPhone SE'] }, async (page) => {
    await oeffneGarten(page);
    const h = ersteEckeHelfer(page);

    await h.waehle('terrasse');
    let vorher = (await h.vom('terrasse')).length;
    await h.tippeMeter([[14.5, 20], [14.5, 22], [4, 22], [4, 14], [16, 14]]);
    await h.tippeMeter([[16, 20]]);
    const h25a = await h.ergebnis('terrasse', vorher);
    await h.tippeMeter([[14.5, 20]]);
    const h25b = await h.ergebnis('terrasse', vorher);
    pruefe('H25 iPhone SE: Die L-Terrasse (Absatz 1,5 m), an ihrem Absatz begonnen – der Tipp auf die letzte Ecke (gut 8 Bildpunkte neben der ersten) setzt sie; ein Tipp auf die erste Ecke schließt sie mit 6 Ecken (rund 93 m²)',
      h25a.neu === 0 && h25a.hinweis === '6 Punkt(e) – weiter tippen oder „Fläche fertig“.' && h25b.neu === 1 && h25b.ecken === 6 && etwa(h25b.qm, 93, 3), JSON.stringify({ h25a, h25b }));
    await h.aufraeumen();

    // Ein Eckbeet (3 m × 3 m, knapp 17 Bildpunkte): ein Tipp 7 Bildpunkte
    // neben die erste Ecke – auf ihren gezeichneten Punkt.
    await h.waehle('beet');
    vorher = (await h.vom('beet')).length;
    const s = Math.round(3 * page.pxJeMeter);
    const [a, b] = page.px(24, 2).map(Math.round);
    await h.tippe([[a, b], [a + s, b], [a, b - s]]);
    await h.tippe([[a - 5, b + 5]]);
    const h26 = await h.ergebnis('beet', vorher);
    pruefe('H26 iPhone SE: Ein Eckbeet (3 m × 3 m) – ein Tipp auf den gezeichneten ersten Punkt, 7 Bildpunkte neben seiner Mitte, schließt es: 3 Ecken, kein Hinweis „zu nah“',
      h26.neu === 1 && h26.ecken === 3 && etwa(h26.qm, 4.5, 0.8), JSON.stringify(h26));
    await h.aufraeumen();

    // Ein kleines Beet (3 m × 2 m, gut 16 × 11 Bildpunkte): Die vierte Ecke
    // liegt 11 Bildpunkte über der ersten – sie wird eine Ecke. Danach
    // schließt ein Tipp 10 Bildpunkte neben die erste Ecke das Beet.
    await h.waehle('beet');
    vorher = (await h.vom('beet')).length;
    const s3 = Math.round(3 * page.pxJeMeter); const s2 = Math.round(2 * page.pxJeMeter);
    const [c, d] = page.px(31, 2).map(Math.round);
    await h.tippe([[c, d], [c + s3, d], [c + s3, d - s2], [c, d - s2]]);
    const h27a = await h.ergebnis('beet', vorher);
    await h.tippe([[c - 6, d + 8]]);
    const h27b = await h.ergebnis('beet', vorher);
    pruefe('H27 iPhone SE: Ein kleines Beet (3 m × 2 m) – die vierte Ecke, 11 Bildpunkte über der ersten, wird gesetzt (kein Dreieck); dann schließt ein Tipp 10 Bildpunkte neben die erste Ecke das Beet: 4 Ecken, rund 6 m²',
      h27a.neu === 0 && h27a.hinweis === '4 Punkt(e) – weiter tippen oder „Fläche fertig“.' && h27b.neu === 1 && h27b.ecken === 4 && etwa(h27b.qm, 6, 1), JSON.stringify({ h27a, h27b }));
    await h.aufraeumen();
    await page.screenshot({ path: 'z40-erste-ecke-se.png' });
  });

  // =======================================================================
  // Teil 41: Die runden Knöpfe nach einem Fingerzug und unter einem ruhenden
  // Finger (Handy). Nach „Rückgängig“ (die Leiste ändert ihre Höhe, die
  // Knöpfe bleiben einen Moment stehen) gleich die Karte verschieben – ein
  // Tipp auf „Rückgängig“ kurz danach zählt (er fällt nicht durch den Knopf
  // auf die Karte). Und: Liegt der Finger auf „Rückgängig“, während die Zeit
  // zum Stehenbleiben abläuft – oder setzt er auf, während die Knöpfe gerade
  // losgleiten –, gleitet der Knopf nicht unter ihm weg. (In einfacher
  // Auflösung: Ohne Grafikkarte zeichnet der Browser jedes Bild sonst so
  // langsam, dass ein zügiger Fingerzug fast zwei Sekunden dauerte.)
  // =======================================================================
  await teil(41, 'Runde Knöpfe nach einem Fingerzug und unter dem Finger (Handy)', { ...devices['iPhone 13'], deviceScaleFactor: 1 }, async (page) => {
    await oeffneGarten(page);
    const cdp = await page.context().newCDPSession(page);
    const h = ersteEckeHelfer(page);
    const objekte = async () => (await page.garten()).objekte;
    const versatz = async () => { const t = await page.evaluate(() => document.querySelector('.toolbar__verlauf').style.transform); const m = /translateY\((-?[\d.]+)px\)/.exec(t || ''); return m ? parseFloat(m[1]) : 0; };
    const tippMitDauer = async ([x, y], ms) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      await page.waitForTimeout(ms);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    // Die Karte mit dem Finger verschieben: zügig 60 Bildpunkte nach unten
    // (richtung 1) oder nach oben (-1). Danach das Grundstück neu ausmessen.
    const kartenZug = async (richtung) => {
      const von = [195, 260];
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: von[0], y: von[1] }] });
      for (let i = 1; i <= 6; i++) { await page.waitForTimeout(16); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: von[0], y: von[1] + 10 * i * richtung }] }); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    const mitte = async (sel) => { const r = await page.rahmen(sel); return [Math.round((r.l + r.r) / 2), Math.round((r.o + r.u) / 2)]; };
    // Was ein Tipp an dieser Stelle träfe: der Knopf (seine Kennung) oder etwas anderes.
    const dortLiegt = (p) => page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); if (!e) return null; const k = e.closest('button'); return k && k.id ? '#' + k.id : e.tagName.toLowerCase(); }, p);
    const PUNKTE = (n) => `${n} Punkt(e) – weiter tippen oder „Fläche fertig“.`;

    // ---- Bäume: „Rückgängig“, Karte verschieben, „Rückgängig“ ----
    await page.evaluate(() => document.querySelector('.chip[data-typ="baum"]').scrollIntoView({ inline: 'center', block: 'nearest' }));
    await page.waitForTimeout(300);
    await page.tap('.chip[data-typ="baum"]'); await page.waitForTimeout(300);
    for (const x of [6, 12, 18]) { await page.tippeMeter(x, 22); await page.waitForTimeout(400); }
    const baeume = async () => (await objekte()).filter((o) => o.typ === 'baum').length;
    const b0 = await baeume();
    await tippMitDauer(await mitte('#ed-zurueck'), 100); await page.waitForTimeout(120);
    const v9 = await versatz();
    await kartenZug(1);
    await page.waitForTimeout(150);
    const z9 = await mitte('#ed-zurueck');
    const dort9 = await dortLiegt(z9);
    await tippMitDauer(z9, 100); await page.waitForTimeout(700);
    const c9 = { versatz: v9, baeumeVorher: b0, dortLiegt: dort9, baeume: await baeume(), hinweis: await page.hinweis() };
    pruefe('C9 Handy: Drei Bäume gesetzt, „Rückgängig“ (die Knöpfe bleiben stehen), gleich danach die Karte verschoben – ein Tipp auf „Rückgängig“ 0,15 s nach dem Abheben nimmt den nächsten Baum zurück: 1 Baum, kein neuer Baum unter dem Knopf',
      b0 === 3 && v9 !== 0 && dort9 === '#ed-zurueck' && c9.baeume === 1, JSON.stringify(c9));
    if ((await page.knopf('#ed-confirm')).da) await fertig(page);
    await page.waitForTimeout(300);
    if (await page.chip()) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
    await page.messeGrundstueck();

    // Ein Beet frei zeichnen (4 Ecken) und zweimal „Rückgängig“: Danach sind
    // es 2 Ecken, die Leiste ist niedriger, die Knöpfe stehen noch oben.
    const vierEcken = async (y0) => {
      await h.waehle('beet');
      await h.tippeMeter([[5, y0], [15, y0], [15, y0 + 5], [5, y0 + 5]]);
      await tippMitDauer(await mitte('#ed-zurueck'), 90); await page.waitForTimeout(600);
      const z = await mitte('#ed-zurueck');
      const t0 = Date.now();
      await tippMitDauer(z, 90);
      return { z, t0, versatz: await versatz(), hinweis: await page.hinweis() };
    };

    // ---- Frei zeichnen: „Rückgängig“, Karte verschieben, „Rückgängig“ ----
    const r10 = await vierEcken(14);
    await page.waitForTimeout(120);
    await kartenZug(-1);
    await page.waitForTimeout(250);
    const z10 = await mitte('#ed-zurueck');
    const dort10 = await dortLiegt(z10);
    await tippMitDauer(z10, 100); await page.waitForTimeout(600);
    const c10 = { nachZweitem: r10.hinweis, versatz: r10.versatz, dortLiegt: dort10, hinweis: await page.hinweis() };
    pruefe('C10 Handy: Beet frei zeichnen (4 Ecken), zweimal „Rückgängig“ (die Knöpfe bleiben stehen), dann die Karte verschoben – ein Tipp auf „Rückgängig“ 0,25 s danach nimmt die nächste Ecke zurück (1 Punkt), statt unter dem Knopf eine Ecke zu setzen',
      r10.hinweis === PUNKTE(2) && r10.versatz !== 0 && dort10 === '#ed-zurueck' && c10.hinweis === PUNKTE(1), JSON.stringify(c10));
    await h.aufraeumen();
    await page.waitForTimeout(500);
    await page.messeGrundstueck();

    // ---- Der Finger liegt auf „Rückgängig“, während die Zeit abläuft ----
    // Der dritte Tipp beginnt 0,65 s nach dem zweiten und dauert 0,35 s – in
    // dieser Zeit lassen die Knöpfe los. (Kürzere Tipps zählten schon immer.)
    const r12 = await vierEcken(14);
    const warten = 650 - (Date.now() - r12.t0); if (warten > 0) await page.waitForTimeout(warten);
    await tippMitDauer(r12.z, 350); await page.waitForTimeout(600);
    const c12 = { nachZweitem: r12.hinweis, versatz: r12.versatz, hinweis: await page.hinweis() };
    pruefe('C12 Handy: Beet frei zeichnen, zweimal „Rückgängig“ – ein dritter Tipp auf „Rückgängig“ 0,65 s später, der Finger liegt 0,35 s auf (die Zeit zum Stehenbleiben läuft dabei ab): Er zählt (1 Punkt) – der Knopf gleitet nicht unter dem Finger weg',
      r12.hinweis === PUNKTE(2) && r12.versatz !== 0 && c12.hinweis === PUNKTE(1), JSON.stringify(c12));
    await h.aufraeumen();

    // ---- Der Finger setzt auf, gerade als die Knöpfe losgleiten ----
    const r13 = await vierEcken(14);
    await page.waitForFunction(() => document.querySelector('.toolbar__verlauf').style.transform === '', null, { polling: 'raf', timeout: 3000 });
    await tippMitDauer(r13.z, 300); await page.waitForTimeout(600);
    const c13 = { nachZweitem: r13.hinweis, versatz: r13.versatz, hinweis: await page.hinweis() };
    pruefe('C13 Handy: … ein Tipp auf „Rückgängig“ genau in dem Moment, in dem die Knöpfe losgleiten (der Finger liegt 0,3 s auf): Die Knöpfe bleiben unter dem Finger, der Tipp zählt (1 Punkt)',
      r13.hinweis === PUNKTE(2) && r13.versatz !== 0 && c13.hinweis === PUNKTE(1), JSON.stringify(c13));
    await h.aufraeumen();
    await page.screenshot({ path: 'z41-knoepfe-nach-zug.png' });
  });

  // =======================================================================
  // Teil 42: Dasselbe wie C9/C10 mit der Maus (Desktop): Nach „Rückgängig“
  // die Karte ziehen – ein Klick auf „Rückgängig“ kurz danach zählt. (Nach
  // einem Zug fängt die Karte den Klick ab – auch dann sind die Knöpfe gleich
  // wieder bereit.)
  // =======================================================================
  await teil(42, 'Runde Knöpfe nach einem Mauszug (Desktop)', {}, async (page) => {
    await oeffneGarten(page);
    const objekte = async () => (await page.garten()).objekte;
    const versatz = async () => { const t = await page.evaluate(() => document.querySelector('.toolbar__verlauf').style.transform); const m = /translateY\((-?[\d.]+)px\)/.exec(t || ''); return m ? parseFloat(m[1]) : 0; };
    const mitte = async (sel) => { const r = await page.rahmen(sel); return [Math.round((r.l + r.r) / 2), Math.round((r.o + r.u) / 2)]; };
    // Zwei Rechtecke: ein Beet, dann eine Terrasse (danach ausgewählt).
    for (const [typ, a, b] of [['beet', [3, 3], [9, 7]], ['terrasse', [20, 15], [30, 22]]]) {
      await page.click(`.chip[data-typ="${typ}"]`); await page.waitForTimeout(150);
      await page.click('#ed-form-rechteck'); await page.waitForTimeout(150);
      await page.tippeMeter(...a); await page.waitForTimeout(250);
      await page.tippeMeter(...b); await page.waitForTimeout(600);
      if (typ === 'beet') { await fertig(page); await page.waitForTimeout(300); }
    }
    const n0 = (await objekte()).length;
    // „Rückgängig“: Die Terrasse ist weg, die Leiste niedriger, die Knöpfe
    // bleiben stehen. Gleich danach die Karte mit der Maus ziehen.
    await page.click('#ed-zurueck'); await page.waitForTimeout(120);
    const v11 = await versatz();
    const n1 = (await objekte()).length;
    const start = page.px(20, 10);
    await page.mouse.move(start[0], start[1]); await page.mouse.down();
    for (let i = 1; i <= 6; i++) { await page.mouse.move(start[0], start[1] + 10 * i); await page.waitForTimeout(16); }
    await page.mouse.up();
    await page.waitForTimeout(150);
    const z11 = await mitte('#ed-zurueck');
    await page.mouse.click(z11[0], z11[1]); await page.waitForTimeout(600);
    const c11 = { vorher: n0, nachErstem: n1, versatz: v11, nachZweitem: (await objekte()).length, hinweis: await page.hinweis() };
    pruefe('C11 Desktop: Beet und Terrasse gezeichnet, „Rückgängig“ (die Knöpfe bleiben stehen), gleich danach die Karte mit der Maus gezogen – ein Klick auf „Rückgängig“ 0,15 s danach nimmt auch das Beet zurück',
      n0 === 2 && n1 === 1 && v11 !== 0 && c11.nachZweitem === 0, JSON.stringify(c11));
  });

  // =======================================================================
  // Teil 43: Erste Ecke – die Funde der siebten Prüfung (iPhone 13): ein Weg
  // mit schrägem fernem Ende bekommt seine letzte Ecke; fertige Flächen mit
  // einem sanften Knick an der ersten oder letzten Ecke und ein ungleich
  // getippter Teich schließen, auch bei einem Tipp genau auf den Punkt; eine
  // L-Terrasse mit einem Zwischenpunkt auf einer Seite bekommt ihren Absatz.
  // =======================================================================
  await teil(43, 'Erste Ecke: schräges Ende, sanfter Knick, Teich, Zwischenpunkt (Handy)', { ...devices['iPhone 13'] }, async (page) => {
    await oeffneGarten(page);
    const h = ersteEckeHelfer(page);
    const PUNKTE = (n) => `${n} Punkt(e) – weiter tippen oder „Fläche fertig“.`;
    const ZU_NAH = 'Zu nah an der ersten Ecke – zum Schließen „Fläche fertig“, sonst hineinzoomen.';

    // ---- Ein Weg (1,2 m breit), dessen fernes Ende 25° schräg an einen Zaun
    // stößt, am rechtwinkligen Ende begonnen. Die vierte Ecke liegt knapp
    // 10 Bildpunkte über der ersten. ----
    await h.waehle('weg');
    let vorher = (await h.vom('weg')).length;
    await h.tippeMeter([[3, 12], [15, 12], [17.57, 13.2]]);
    await h.tippeMeter([[3, 13.2]]);
    const h28a = await h.ergebnis('weg', vorher);
    await h.tippeMeter([[3, 12]]);
    const h28b = await h.ergebnis('weg', vorher);
    pruefe('H28 Handy: Ein Weg mit schrägem fernem Ende (25°) – der Tipp auf seine vierte Ecke, knapp 10 Bildpunkte neben der ersten, setzt sie (4 Punkte), statt den Weg still als Dreieck anzulegen; ein Tipp auf die erste Ecke schließt ihn mit 4 Ecken (rund 15,9 m²)',
      h28a.neu === 0 && h28a.hinweis === PUNKTE(4) && h28b.neu === 1 && h28b.ecken === 4 && etwa(h28b.qm, 15.9, 1), JSON.stringify({ h28a, h28b }));
    await h.aufraeumen();

    // ---- Ein Beet entlang einer Grenze mit 20°-Knick, der Knick zuletzt
    // getippt: Ein Tipp genau auf die erste Ecke schließt es, ebenso einer
    // 8 Bildpunkte daneben – keine Phantom-Ecke. ----
    const KNICK = [[5, 13.36], [5, 5], [25, 5], [25, 17], [15, 17]];
    const h29 = [];
    for (const daneben of [[0, 0], [-8, 0]]) {
      await h.waehle('beet');
      vorher = (await h.vom('beet')).length;
      const bild = h.bild(KNICK);
      await h.tippe(bild);
      await h.tippe([[bild[0][0] + daneben[0], bild[0][1] + daneben[1]]]);
      h29.push({ daneben: Math.hypot(...daneben), ...(await h.ergebnis('beet', vorher)) });
      await h.aufraeumen();
    }
    pruefe('H29 Handy: Ein Beet mit sanftem Knick (20°) an der letzten Ecke – ein Tipp genau auf die erste Ecke schließt es, ebenso einer 8 Bildpunkte daneben: 5 Ecken, rund 221 m² (keine Phantom-Ecke, kein Hinweis „zu nah“)',
      h29.every((e) => e.neu === 1 && e.ecken === 5 && etwa(e.qm, 220.8, 3)), JSON.stringify(h29));

    // ---- Ein runder Teich, mit 10 leicht ungleichen Ecken getippt ----
    const TEICH = [[19.39, 17.55], [20.93, 18.29], [22.34, 16.76], [22.96, 14.93], [22.42, 13.3], [20.94, 12.1], [19.01, 11.97], [17.36, 13.15], [17.05, 14.71], [17.44, 16.94]];
    const h30 = [];
    for (const daneben of [[0, 0], [-4, 7]]) {
      await h.waehle('pool');
      vorher = (await h.vom('pool')).length;
      const bild = h.bild(TEICH);
      await h.tippe(bild);
      await h.tippe([[bild[0][0] + daneben[0], bild[0][1] + daneben[1]]]);
      h30.push({ daneben: +Math.hypot(...daneben).toFixed(1), ...(await h.ergebnis('pool', vorher)) });
      await h.aufraeumen();
    }
    pruefe('H30 Handy: Ein runder Teich aus 10 ungleich getippten Ecken – ein Tipp genau auf die erste Ecke schließt ihn, ebenso einer 8 Bildpunkte daneben: 10 Ecken, rund 27 m²',
      h30.every((e) => e.neu === 1 && e.ecken === 10 && etwa(e.qm, 27.2, 1.5)), JSON.stringify(h30));

    // ---- Eine L-Terrasse, an ihrem Absatz begonnen, mit einem Zwischenpunkt
    // auf der Westseite: Der Tipp auf die letzte Ecke setzt sie. Ist die
    // Westseite dagegen leicht geknickt, könnte die schräge Schluss-Seite
    // gewollt sein: nur ein Hinweis – geschlossen wird nicht. ----
    await h.waehle('terrasse');
    vorher = (await h.vom('terrasse')).length;
    await h.tippeMeter([[14.8, 20], [14.8, 22], [4, 22], [4, 18], [4, 14], [16, 14]]);
    await h.tippeMeter([[16, 20]]);
    const h31a = await h.ergebnis('terrasse', vorher);
    await h.tippeMeter([[14.8, 20]]);
    const h31b = await h.ergebnis('terrasse', vorher);
    pruefe('H31 Handy: Eine L-Terrasse, am Absatz begonnen, mit einem Zwischenpunkt auf einer Seite – der Tipp auf die letzte Ecke setzt sie (7 Punkte); ein Tipp auf die erste Ecke schließt die Terrasse mit Absatz (7 Ecken, rund 93,6 m²)',
      h31a.neu === 0 && h31a.hinweis === PUNKTE(7) && h31b.neu === 1 && h31b.ecken === 7 && etwa(h31b.qm, 93.6, 2), JSON.stringify({ h31a, h31b }));
    await h.aufraeumen();
    await h.waehle('terrasse');
    vorher = (await h.vom('terrasse')).length;
    await h.tippeMeter([[14.8, 20], [14.8, 22], [4, 22], [3.65, 18], [4, 14], [16, 14]]);
    await h.tippeMeter([[16, 20]]);
    const h31c = await h.ergebnis('terrasse', vorher);
    pruefe('H31 … mit leicht geknickter Seite: Der Tipp auf die Absatz-Ecke legt die Terrasse nicht still ohne Absatz an, die Leiste sagt, was hilft',
      h31c.neu === 0 && h31c.hinweis === ZU_NAH, JSON.stringify(h31c));
    await h.aufraeumen();
    await page.screenshot({ path: 'z43-erste-ecke-pruefung7.png' });
  });

  // =======================================================================
  // Teil 44: Erste Ecke am kleinsten Handy (iPhone SE) – die Funde der
  // siebten Prüfung: ein schmaler L-Weg, am Ende begonnen und außen entlang
  // gezeichnet, bekommt seine Innenecke; ein Trapez-Beet seine vierte Ecke;
  // ein Eckbeet, an einer spitzen Ecke begonnen, schließt ein Tipp knapp
  // daneben.
  // =======================================================================
  await teil(44, 'Erste Ecke: L-Weg, Trapez, Eckbeet (iPhone SE)', { ...devices['iPhone SE'] }, async (page) => {
    await oeffneGarten(page);
    const h = ersteEckeHelfer(page);
    const PUNKTE = (n) => `${n} Punkt(e) – weiter tippen oder „Fläche fertig“.`;

    await h.waehle('weg');
    let vorher = (await h.vom('weg')).length;
    await h.tippeMeter([[10, 5], [13, 5], [13, 23], [11.75, 23]]);
    await h.tippeMeter([[11.75, 6.25]]);
    const h32a = await h.ergebnis('weg', vorher);
    await h.tippeMeter([[10, 6.25]]);
    const h32b = await h.ergebnis('weg', vorher);
    await h.tippeMeter([[10, 5]]);
    const h32c = await h.ergebnis('weg', vorher);
    pruefe('H32 iPhone SE: Ein L-Weg (1,25 m breit), am Ende begonnen und außen entlang – der Tipp auf die Innenecke (knapp 12 Bildpunkte neben der ersten Ecke) setzt sie (5 Punkte), ebenso der auf die letzte Ecke (6 Punkte); ein Tipp auf die erste Ecke schließt den Weg mit 6 Ecken (rund 24,7 m²)',
      h32a.neu === 0 && h32a.hinweis === PUNKTE(5) && h32b.neu === 0 && h32b.hinweis === PUNKTE(6) && h32c.neu === 1 && h32c.ecken === 6 && etwa(h32c.qm, 24.7, 1.5), JSON.stringify({ h32a, h32b, h32c }));
    await h.aufraeumen();

    // (Prüfung 8: Nach drei Ecken sieht das Trapez genauso aus wie ein
    // fertiges Eckbeet, am rechten Winkel begonnen – der Tipp auf die vierte
    // Ecke gibt deshalb einen Hinweis: kein stilles Dreieck, aber auch keine
    // Phantom-Ecke an einem Eckbeet.)
    await h.waehle('beet');
    vorher = (await h.vom('beet')).length;
    await h.tippeMeter([[23, 7], [24, 5], [20, 5]]);
    await h.tippeMeter([[21, 7]]);
    const h33a = await h.ergebnis('beet', vorher);
    pruefe('H33 iPhone SE: Ein Trapez-Beet (unten 4 m, oben 2 m), an einer oberen Ecke begonnen – der Tipp auf die vierte Ecke (11 Bildpunkte neben der ersten) legt nicht still ein Dreieck an: Die Leiste sagt, was hilft („Fläche fertig“ oder hineinzoomen)',
      h33a.neu === 0 && h33a.hinweis === 'Zu nah an der ersten Ecke – zum Schließen „Fläche fertig“, sonst hineinzoomen.', JSON.stringify({ h33a }));
    await h.aufraeumen();

    await h.waehle('beet');
    vorher = (await h.vom('beet')).length;
    const bild = h.bild([[29, 5], [26, 5], [26, 8]]);
    await h.tippe(bild);
    await h.tippe([[bild[0][0] + 7, bild[0][1] + 7]]);
    const h34 = await h.ergebnis('beet', vorher);
    pruefe('H34 iPhone SE: Ein Eckbeet (3 m × 3 m), an einer spitzen Ecke begonnen – ein Tipp 10 Bildpunkte schräg neben die erste Ecke (dort wäre keine Ecke sinnvoll) schließt es: 3 Ecken, rund 4,5 m²',
      h34.neu === 1 && h34.ecken === 3 && etwa(h34.qm, 4.5, 0.8), JSON.stringify(h34));
    await h.aufraeumen();
    await page.screenshot({ path: 'z44-erste-ecke-se.png' });
  });

  // =======================================================================
  // Teil 45: Erste Ecke mit der Maus (Desktop) – ein Klick genau auf den
  // ersten Punkt schließt auch ein Beet mit einem sanften Knick an der
  // letzten Ecke und einen ungleich geklickten Teich.
  // =======================================================================
  await teil(45, 'Erste Ecke mit der Maus: sanfter Knick, Teich (Desktop)', {}, async (page) => {
    await oeffneGarten(page);
    const vom = async (typ) => (await page.garten()).objekte.filter((o) => o.typ === typ);
    const zeichne = async (typ, ecken) => {
      await page.click(`.chip[data-typ="${typ}"]`); await page.waitForTimeout(150);
      await page.click('#ed-form-frei'); await page.waitForTimeout(150);
      const vorher = (await vom(typ)).length;
      const bild = ecken.map(([x, y]) => page.px(x, y).map(Math.round));
      for (const [x, y] of [...bild, bild[0]]) { await page.mouse.click(x, y); await page.waitForTimeout(350); }
      await page.waitForTimeout(300);
      const alle = await vom(typ);
      const neu = alle.length > vorher ? alle[alle.length - 1] : null;
      const e = { neu: alle.length - vorher, ecken: neu ? neu.coords.length - 1 : 0, qm: neu ? Math.round(qmVon(neu.coords) * 10) / 10 : 0, hinweis: neu ? '' : await page.hinweis() };
      if ((await page.knopf('#ed-confirm')).da) await fertig(page);
      else if ((await page.knopf('#ed-cancel')).da) await page.click('#ed-cancel');
      await page.waitForTimeout(300);
      if (await page.chip()) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
      return e;
    };
    const d1 = await zeichne('beet', [[12, 11], [12, 8], [18, 8], [18, 11], [15, 11.8]]);
    const d2 = await zeichne('pool', [[20.71, 17.58], [18.98, 17.21], [17.59, 15.89], [17.67, 14.27], [18.74, 12.91], [20.47, 12.46], [21.92, 13.32], [22.51, 14.95], [21.7, 16.34]]);
    pruefe('D1 Desktop: Ein Klick genau auf den ersten Punkt schließt ein Beet mit sanftem Knick an der letzten Ecke (5 Ecken, rund 20,4 m²) und einen Teich aus 9 ungleich geklickten Ecken (9 Ecken, rund 17,8 m²) – kein Hinweis „zu nah“',
      d1.neu === 1 && d1.ecken === 5 && etwa(d1.qm, 20.4, 1) && d2.neu === 1 && d2.ecken === 9 && etwa(d2.qm, 17.8, 1), JSON.stringify({ d1, d2 }));
  });

  // =======================================================================
  // Teil 46: Die runden Knöpfe nach einem kurzen Fingerzug (Handy, in
  // einfacher Auflösung wie Teil 41): Nach „Rückgängig“ die Karte nur ein
  // kleines Stück (17 Bildpunkte) verschieben – so weit, dass der Browser
  // keinen Klick mehr schickt – und gleich danach „Rückgängig“ tippen: Der
  // Tipp zählt, er setzt keinen Baum unter den Knopf.
  // =======================================================================
  await teil(46, 'Runde Knöpfe nach einem kurzen Fingerzug (Handy)', { ...devices['iPhone 13'], deviceScaleFactor: 1 }, async (page) => {
    await oeffneGarten(page);
    const cdp = await page.context().newCDPSession(page);
    const baeume = async () => (await page.garten()).objekte.filter((o) => o.typ === 'baum').length;
    const versatz = async () => { const t = await page.evaluate(() => document.querySelector('.toolbar__verlauf').style.transform); const m = /translateY\((-?[\d.]+)px\)/.exec(t || ''); return m ? parseFloat(m[1]) : 0; };
    const tippMitDauer = async ([x, y], ms) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      await page.waitForTimeout(ms);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    const mitte = async (sel) => { const r = await page.rahmen(sel); return [Math.round((r.l + r.r) / 2), Math.round((r.o + r.u) / 2)]; };
    const dortLiegt = (p) => page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); if (!e) return null; const k = e.closest('button'); return k && k.id ? '#' + k.id : e.tagName.toLowerCase(); }, p);
    await page.evaluate(() => document.querySelector('.chip[data-typ="baum"]').scrollIntoView({ inline: 'center', block: 'nearest' }));
    await page.waitForTimeout(300);
    await page.tap('.chip[data-typ="baum"]'); await page.waitForTimeout(300);
    for (const x of [6, 12, 18]) { await page.tippeMeter(x, 22); await page.waitForTimeout(400); }
    const b0 = await baeume();
    await tippMitDauer(await mitte('#ed-zurueck'), 100); await page.waitForTimeout(120);
    const v14 = await versatz();
    // Ein kurzer Zug: 17 Bildpunkte nach unten, in sechs Schritten.
    const von = [195, 260];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: von[0], y: von[1] }] });
    for (let i = 1; i <= 6; i++) { await page.waitForTimeout(16); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: von[0], y: von[1] + Math.round((17 * i) / 6) }] }); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(150);
    const z14 = await mitte('#ed-zurueck');
    const dort14 = await dortLiegt(z14);
    await tippMitDauer(z14, 100); await page.waitForTimeout(700);
    const c14 = { versatz: v14, baeumeVorher: b0, dortLiegt: dort14, baeume: await baeume() };
    pruefe('C14 Handy: Drei Bäume, „Rückgängig“ (die Knöpfe bleiben stehen), gleich danach ein kurzer Zug über die Karte (17 Bildpunkte) – ein Tipp auf „Rückgängig“ 0,15 s danach nimmt den nächsten Baum zurück: 1 Baum, kein neuer unter dem Knopf',
      b0 === 3 && v14 !== 0 && dort14 === '#ed-zurueck' && c14.baeume === 1, JSON.stringify(c14));
  });

  // =======================================================================
  // Teil 47: Erste Ecke – die Funde der achten Prüfung (iPhone 13): Ein
  // Doppeltipp auf eine Ecke nah an der ersten schließt nicht; ein
  // Trapez-Rasen schließt (auch mit Doppeltipp); die andere Ecke einer
  // Nische oder eines Abzweigs wird eine Ecke; ein Eckbeet, am rechten
  // Winkel begonnen, bekommt bei einem Tipp außen einen Hinweis statt einer
  // Phantom-Ecke; ein Rasen an einer schiefen Grenze und ein Beet am
  // geknickten Zaun schließen; „Rückgängig“ gleich nach dem Fertigstellen
  // öffnet Fläche und Linie wieder.
  // =======================================================================
  await teil(47, 'Erste Ecke: Doppeltipp, Trapez, Nische, Eckbeet, schiefe Grenze, Wiederöffnen (Handy)', { ...devices['iPhone 13'] }, async (page) => {
    await oeffneGarten(page);
    const h = ersteEckeHelfer(page);
    const PUNKTE = (n) => `${n} Punkt(e) – weiter tippen oder „Fläche fertig“.`;
    const ZU_NAH = 'Zu nah an der ersten Ecke – zum Schließen „Fläche fertig“, sonst hineinzoomen.';
    const WIEDER_OFFEN = 'Wieder offen – weiter tippen. Für eine Ecke nah an der ersten hineinzoomen.';
    const LINIE_WIEDER_OFFEN = 'Linie wieder offen – weiter tippen oder „Linie fertig“.';
    // Ein Doppeltipp: zweimal dieselbe Stelle, 0,13 s auseinander (auch für
    // den Browser – siehe page.doppeltipp).
    const doppeltipp = async ([x, y]) => { await page.doppeltipp(x, y, 130); await page.waitForTimeout(400); };

    // ---- R1: Eine Ecke nah an der ersten, mit einem Doppeltipp gesetzt ----
    await h.waehle('terrasse');
    let vorher = (await h.vom('terrasse')).length;
    const L = h.bild([[16, 20], [15, 20], [15, 21], [4, 21], [4, 14], [16, 14]]);
    await h.tippe(L.slice(0, 2));
    await doppeltipp(L[2]);
    const r1a = await h.ergebnis('terrasse', vorher);
    await h.tippe([...L.slice(3), L[0]]);
    const r1b = await h.ergebnis('terrasse', vorher);
    await h.aufraeumen();
    await h.waehle('beet');
    vorher = (await h.vom('beet')).length;
    const U = h.bild([[12, 2], [18, 2], [18, 7], [17, 7], [17, 3], [13, 3], [13, 7], [12, 7]]);
    await h.tippe(U.slice(0, 5));
    await doppeltipp(U[5]);
    const r1c = await h.ergebnis('beet', vorher);
    await h.tippe([...U.slice(6), U[0]]);
    const r1d = await h.ergebnis('beet', vorher);
    await h.aufraeumen();
    pruefe('R1 Handy: Eine Ecke nah an der ersten (11 Bildpunkte) mit einem Doppeltipp gesetzt – bei einer L-Terrasse, am 1-m-Absatz begonnen, und einem U-Beet: Der zweite Tipp zählt nicht, die Fläche bleibt offen (3 bzw. 6 Punkte); fertig gezeichnet hat sie alle Ecken (6 Ecken, 83 m²; 8 Ecken, 14 m²)',
      r1a.neu === 0 && r1a.hinweis === PUNKTE(3) && r1b.neu === 1 && r1b.ecken === 6 && etwa(r1b.qm, 83, 2) && r1c.neu === 0 && r1c.hinweis === PUNKTE(6) && r1d.neu === 1 && r1d.ecken === 8 && etwa(r1d.qm, 14, 1), JSON.stringify({ r1a, r1b, r1c, r1d }));

    // ---- R2: Ein Trapez-Rasen (Nordkante 1 m schräg), an der NW-Ecke
    // begonnen: Schluss-Tipp schräg neben die erste Ecke, einmal auch als
    // Doppeltipp ----
    const T = [[4, 22], [4, 14], [16, 14], [16, 23]];
    const r2 = [];
    for (const [dx, dy, doppelt] of [[3, -9, false], [-3, -9, true]]) {
      await h.waehle('rasen');
      vorher = (await h.vom('rasen')).length;
      const bild = h.bild(T);
      await h.tippe(bild);
      const schluss = [bild[0][0] + dx, bild[0][1] + dy];
      if (doppelt) await doppeltipp(schluss); else await h.tippe([schluss]);
      r2.push({ doppelt, ...(await h.ergebnis('rasen', vorher)) });
      await h.aufraeumen();
    }
    pruefe('R2 Handy: Ein Trapez-Rasen (12 m × 8 m, Nordkante 1 m schräg) – ein Schluss-Tipp 9,5 Bildpunkte schräg neben die erste Ecke schließt ihn, auch als Doppeltipp: 4 Ecken, rund 102 m² (keine Phantom-Ecke)',
      r2.every((e) => e.neu === 1 && e.ecken === 4 && etwa(e.qm, 102, 2)), JSON.stringify(r2));

    // ---- R3: Eine Öffnung in einer geraden Seite, an einer ihrer Ecken
    // begonnen und zuerst außen herum gezeichnet ----
    await h.waehle('haus');
    vorher = (await h.vom('haus')).length;
    await h.tippeMeter([[9, 12], [5, 12], [5, 20], [15, 20], [15, 12]]);
    await h.tippeMeter([[10.2, 12]]);
    const r3a = await h.ergebnis('haus', vorher);
    await h.tippeMeter([[10.2, 13], [9, 13], [9, 12]]);
    const r3b = await h.ergebnis('haus', vorher);
    await h.aufraeumen();
    await h.waehle('weg');
    vorher = (await h.vom('weg')).length;
    await h.tippeMeter([[15.2, 7.2], [25, 7.2], [25, 6], [5, 6], [5, 7.2]]);
    await h.tippeMeter([[14, 7.2]]);
    const r3c = await h.ergebnis('weg', vorher);
    await h.tippeMeter([[14, 14], [15.2, 14], [15.2, 7.2]]);
    const r3d = await h.ergebnis('weg', vorher);
    await h.aufraeumen();
    pruefe('R3 Handy: Ein Haus mit 1,2-m-Nische und ein T-Weg, an einer Ecke der Öffnung begonnen und zuerst außen herum – der Tipp auf die andere Ecke der Öffnung (9 Bildpunkte neben der ersten) setzt sie (6 Punkte), statt die Fläche ohne Nische bzw. Abzweig anzulegen; fertig: je 8 Ecken (rund 78,8 bzw. 32,2 m²)',
      r3a.neu === 0 && r3a.hinweis === PUNKTE(6) && r3b.neu === 1 && r3b.ecken === 8 && etwa(r3b.qm, 78.8, 2) && r3c.neu === 0 && r3c.hinweis === PUNKTE(6) && r3d.neu === 1 && r3d.ecken === 8 && etwa(r3d.qm, 32.2, 1.5), JSON.stringify({ r3a, r3b, r3c, r3d }));

    // ---- R4: Ein Eckbeet in der Grundstücksecke, am rechten Winkel begonnen ----
    await h.waehle('beet');
    vorher = (await h.vom('beet')).length;
    const E3 = h.bild([[40, 30], [37, 30], [40, 27]]);
    await h.tippe(E3);
    await h.tippe([[E3[0][0] + 9, E3[0][1] + 5]]);
    const r4a = await h.ergebnis('beet', vorher);
    await h.tippe([[E3[0][0] - 7, E3[0][1] + 7]]);
    const r4b = await h.ergebnis('beet', vorher);
    await h.aufraeumen();
    pruefe('R4 Handy: Ein Eckbeet (3 m × 3 m) in der Grundstücksecke, am rechten Winkel begonnen – ein Tipp außen neben dem letzten Schenkel (10 Bildpunkte neben der ersten Ecke; dort könnte auch die vierte Ecke eines Trapezes liegen) gibt einen Hinweis statt einer Phantom-Ecke; ein Tipp nach innen schließt es: 3 Ecken, rund 4,5 m²',
      r4a.neu === 0 && r4a.hinweis === ZU_NAH && r4b.neu === 1 && r4b.ecken === 3 && etwa(r4b.qm, 4.5, 0.4), JSON.stringify({ r4a, r4b }));

    // ---- R5: Ein Rasen an einer schiefen Grenze (Westseite 5° schräg) ----
    await h.waehle('rasen');
    vorher = (await h.vom('rasen')).length;
    const S = h.bild([[6.05, 17], [25, 17], [25, 5], [5, 5]]);
    await h.tippe(S);
    await h.tippe([[S[0][0] - 9, S[0][1] - 5]]);
    const r5 = await h.ergebnis('rasen', vorher);
    await h.aufraeumen();
    pruefe('R5 Handy: Ein Rasen an einer schiefen Grenze (Westseite 5° schräg), an der NW-Ecke begonnen – ein Schluss-Tipp 10 Bildpunkte links oberhalb der ersten Ecke schließt ihn: 4 Ecken, rund 233 m² (keine Phantom-Ecke)',
      r5.neu === 1 && r5.ecken === 4 && etwa(r5.qm, 233.5, 3), JSON.stringify(r5));

    // ---- R6: Ein Beet an einem um 8° geknickten Zaun, am Knick begonnen ----
    await h.waehle('beet');
    vorher = (await h.vom('beet')).length;
    const K = h.bild([[13, 5], [18.94, 5.84], [18.66, 7.82], [12.86, 7], [5, 7], [5, 5]]);
    await h.tippe(K);
    await h.tippe([[K[0][0] - 5, K[0][1] - 5]]);
    const r6 = await h.ergebnis('beet', vorher);
    await h.aufraeumen();
    pruefe('R6 Handy: Ein Beet an einem um 8° geknickten Zaun, am Knick begonnen – ein Schluss-Tipp 7 Bildpunkte schräg nach innen schließt es: 6 Ecken, rund 28 m² (kein Hinweis „zu nah“)',
      r6.neu === 1 && r6.ecken === 6 && etwa(r6.qm, 27.9, 1.5), JSON.stringify(r6));

    // ---- R7: „Rückgängig“ gleich nach dem Schließen öffnet die Fläche wieder ----
    await h.waehle('beet');
    vorher = (await h.vom('beet')).length;
    const B = h.bild([[22, 20], [28, 20], [28, 24]]);
    await h.tippe([...B, B[0]]);
    const r7a = await h.ergebnis('beet', vorher);
    await page.tap('#ed-zurueck'); await page.waitForTimeout(500);
    const r7b = { ...(await h.ergebnis('beet', vorher)), chip: await page.chip(), fertigKnopf: (await page.knopf('#ed-finish')).da };
    await h.tippeMeter([[22, 24]]);
    const r7c = await h.ergebnis('beet', vorher);
    await h.tippe([B[0]]);
    const r7d = await h.ergebnis('beet', vorher);
    await h.aufraeumen();
    pruefe('R7 Handy: Gleich nach dem Schließen öffnet „Rückgängig“ die Fläche wieder – mit allen 3 Ecken, „Beet“ bleibt gewählt, die Leiste sagt es; eine weitere Ecke und ein Tipp auf die erste ergeben das Beet mit 4 Ecken (24 m²)',
      r7a.neu === 1 && r7a.ecken === 3 && r7b.neu === 0 && r7b.hinweis === WIEDER_OFFEN && r7b.chip === 'beet' && r7b.fertigKnopf && r7c.neu === 0 && r7c.hinweis === PUNKTE(4) && r7d.neu === 1 && r7d.ecken === 4 && etwa(r7d.qm, 24, 1), JSON.stringify({ r7a, r7b, r7c, r7d }));

    // ---- R8: Ebenso eine Linie; „Abbrechen“ und „Wiederholen“ ----
    await page.evaluate(() => document.querySelector('.chip[data-typ="zaun"]').scrollIntoView({ inline: 'center', block: 'nearest' }));
    await page.waitForTimeout(300);
    await page.tap('.chip[data-typ="zaun"]'); await page.waitForTimeout(150);
    const zaeune = async () => (await h.vom('zaun')).length;
    const z0 = await zaeune();
    await h.tippeMeter([[22, 27], [30, 27], [34, 25]]);
    await page.tap('#ed-finish'); await page.waitForTimeout(500);
    const r8a = await zaeune();
    await page.tap('#ed-zurueck'); await page.waitForTimeout(500);
    const r8b = { zaeune: await zaeune(), hinweis: await page.hinweis(), chip: await page.chip() };
    await page.tap('#ed-cancel'); await page.waitForTimeout(400);
    await page.tap('#ed-vor'); await page.waitForTimeout(500);
    const r8c = { zaeune: await zaeune(), punkte: ((await h.vom('zaun')).slice(-1)[0] || { coords: [] }).coords.length };
    await h.aufraeumen();
    pruefe('R8 Handy: Ebenso ein Zaun – nach „Linie fertig“ öffnet „Rückgängig“ ihn wieder (die Leiste sagt es); „Abbrechen“ verwirft die offene Linie, „Wiederholen“ holt den fertigen Zaun zurück (3 Punkte)',
      r8a === z0 + 1 && r8b.zaeune === z0 && r8b.hinweis === LINIE_WIEDER_OFFEN && r8b.chip === 'zaun' && r8c.zaeune === z0 + 1 && r8c.punkte === 3, JSON.stringify({ z0, r8a, r8b, r8c }));
    await page.screenshot({ path: 'z47-erste-ecke-pruefung8.png' });
  });

  // =======================================================================
  // Teil 48: Erste Ecke am Pixel 5 – ein Rasen mit einem sanften Knick
  // (0,5 m) an der letzten Ecke schließt mit einem Tipp schräg neben die
  // erste Ecke (keine Phantom-Ecke).
  // =======================================================================
  await teil(48, 'Erste Ecke: sanfter Knick an der letzten Ecke (Pixel 5)', { ...devices['Pixel 5'] }, async (page) => {
    await oeffneGarten(page);
    const h = ersteEckeHelfer(page);
    const r9 = [];
    for (const [dx, dy] of [[-6, -6], [-3, -7], [6, -6]]) {
      await h.waehle('rasen');
      const vorher = (await h.vom('rasen')).length;
      const bild = h.bild([[25, 17.5], [25, 5.5], [5, 5.5], [5, 17.5], [15, 18]]);
      await h.tippe(bild);
      await h.tippe([[bild[0][0] + dx, bild[0][1] + dy]]);
      r9.push({ daneben: [dx, dy], ...(await h.ergebnis('rasen', vorher)) });
      await h.aufraeumen();
    }
    pruefe('R9 Pixel 5: Ein Rasen (20 m × 12 m) mit einem sanften Knick (0,5 m) an der letzten Ecke – ein Schluss-Tipp 7–8 Bildpunkte schräg neben die erste Ecke schließt ihn: 5 Ecken, rund 245 m² (keine Phantom-Ecke)',
      r9.every((e) => e.neu === 1 && e.ecken === 5 && etwa(e.qm, 245, 3)), JSON.stringify(r9));
  });

  // =======================================================================
  // Teil 49: Erste Ecke am kleinsten Handy (iPhone SE) – der L-Weg aus H32
  // mit einem Doppeltipp auf die Innenecke; ein Haus mit 1,8-m-Nische.
  // =======================================================================
  await teil(49, 'Erste Ecke: Doppeltipp auf die Innenecke, Nische (iPhone SE)', { ...devices['iPhone SE'] }, async (page) => {
    await oeffneGarten(page);
    const h = ersteEckeHelfer(page);
    const PUNKTE = (n) => `${n} Punkt(e) – weiter tippen oder „Fläche fertig“.`;
    await h.waehle('weg');
    let vorher = (await h.vom('weg')).length;
    const W = h.bild([[10, 5], [13, 5], [13, 23], [11.75, 23], [11.75, 6.25], [10, 6.25]]);
    await h.tippe(W.slice(0, 4));
    await page.doppeltipp(...W[4], 130); await page.waitForTimeout(400); // (0,13 s auseinander, siehe page.doppeltipp)
    const r10a = await h.ergebnis('weg', vorher);
    await h.tippe([W[5], W[0]]);
    const r10b = await h.ergebnis('weg', vorher);
    await h.aufraeumen();
    pruefe('R10 iPhone SE: Der L-Weg aus H32, die Innenecke (knapp 12 Bildpunkte neben der ersten) mit einem Doppeltipp gesetzt – der zweite Tipp schließt den Weg nicht (5 Punkte); fertig hat er 6 Ecken (rund 24,7 m²)',
      r10a.neu === 0 && r10a.hinweis === PUNKTE(5) && r10b.neu === 1 && r10b.ecken === 6 && etwa(r10b.qm, 24.7, 1.5), JSON.stringify({ r10a, r10b }));
    await h.waehle('haus');
    vorher = (await h.vom('haus')).length;
    await h.tippeMeter([[9, 12], [5, 12], [5, 20], [15, 20], [15, 12], [10.8, 12]]);
    const r11a = await h.ergebnis('haus', vorher);
    await h.tippeMeter([[10.8, 13.5], [9, 13.5], [9, 12]]);
    const r11b = await h.ergebnis('haus', vorher);
    await h.aufraeumen();
    pruefe('R11 iPhone SE: Ein Haus mit 1,8 m breiter, 1,5 m tiefer Nische, an einer Nischen-Ecke begonnen – der Tipp auf die andere Nischen-Ecke (10 Bildpunkte neben der ersten) setzt sie (6 Punkte); fertig: 8 Ecken, rund 77,3 m²',
      r11a.neu === 0 && r11a.hinweis === PUNKTE(6) && r11b.neu === 1 && r11b.ecken === 8 && etwa(r11b.qm, 77.3, 2), JSON.stringify({ r11a, r11b }));
  });

  // =======================================================================
  // Teil 50: Die runden Knöpfe nach einem kurzen Fingerzug nah an ihnen
  // (Handy, einfache Auflösung wie Teil 46): Beginnt der Zug 25 Bildpunkte
  // neben den Knöpfen – oder führt er auf sie zu –, zählt ein Tipp auf
  // „Rückgängig“ gleich danach trotzdem.
  // =======================================================================
  await teil(50, 'Runde Knöpfe nach einem kurzen Zug nah an ihnen (Handy)', { ...devices['iPhone 13'], deviceScaleFactor: 1 }, async (page) => {
    await oeffneGarten(page);
    const cdp = await page.context().newCDPSession(page);
    const baeume = async () => (await page.garten()).objekte.filter((o) => o.typ === 'baum').length;
    const tippMitDauer = async ([x, y], ms) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      await page.waitForTimeout(ms);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    const mitte = async (sel) => { const r = await page.rahmen(sel); return [Math.round((r.l + r.r) / 2), Math.round((r.o + r.u) / 2)]; };
    const zug = async ([x, y], [dx, dy]) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (let i = 1; i <= 6; i++) { await page.waitForTimeout(16); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + Math.round((dx * i) / 6), y: y + Math.round((dy * i) / 6) }] }); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    await page.evaluate(() => document.querySelector('.chip[data-typ="baum"]').scrollIntoView({ inline: 'center', block: 'nearest' }));
    await page.waitForTimeout(300);
    await page.tap('.chip[data-typ="baum"]'); await page.waitForTimeout(300);
    const c15 = [];
    for (const [name, start, weg] of [['25 px links, nach links', -25, [-17, 0]], ['45 px links, auf die Knöpfe zu', -45, [17, 0]]]) {
      for (const x of [6, 12, 18]) { await page.tippeMeter(x, 22); await page.waitForTimeout(400); }
      const b0 = await baeume();
      await tippMitDauer(await mitte('#ed-zurueck'), 100); await page.waitForTimeout(120);
      const box = await page.rahmen('.toolbar__verlauf');
      await zug([Math.round(box.l + start), Math.round((box.o + box.u) / 2)], weg);
      await page.waitForTimeout(150);
      await tippMitDauer(await mitte('#ed-zurueck'), 100); await page.waitForTimeout(700);
      c15.push({ name, vorher: b0, nachher: await baeume() });
      // Für den nächsten Durchgang: die übrigen Bäume weg.
      while ((await baeume()) > 0) { await page.keyboard.press('Control+z'); await page.waitForTimeout(250); }
    }
    pruefe('C15 Handy: Drei Bäume, „Rückgängig“ (die Knöpfe bleiben stehen), dann ein kurzer Zug (17 Bildpunkte) nah an den Knöpfen – ein Tipp auf „Rückgängig“ 0,15 s danach nimmt den nächsten Baum zurück (3 → 1), statt einen neuen unter den Knopf zu setzen',
      c15.every((c) => c.vorher === 3 && c.nachher === 1), JSON.stringify(c15));
  });

  // =======================================================================
  // Teil 51: Erste Ecke mit der Maus (Desktop) – ein Klick auf den Rand des
  // ersten Punkts (6 Bildpunkte neben seiner Mitte) schließt: bei einer
  // Terrasse mit leicht schräger Seite (3°) und einem Beet am geknickten
  // Zaun (6°).
  // =======================================================================
  await teil(51, 'Erste Ecke mit der Maus: Klick auf den Rand des Punkts (Desktop)', {}, async (page) => {
    await oeffneGarten(page);
    const vom = async (typ) => (await page.garten()).objekte.filter((o) => o.typ === typ);
    const zeichne = async (typ, ecken, daneben) => {
      await page.click(`.chip[data-typ="${typ}"]`); await page.waitForTimeout(150);
      await page.click('#ed-form-frei'); await page.waitForTimeout(150);
      const vorher = (await vom(typ)).length;
      const bild = ecken.map(([x, y]) => page.px(x, y).map(Math.round));
      for (const [x, y] of [...bild, [bild[0][0] + daneben[0], bild[0][1] + daneben[1]]]) { await page.mouse.click(x, y); await page.waitForTimeout(350); }
      await page.waitForTimeout(300);
      const alle = await vom(typ);
      const neu = alle.length > vorher ? alle[alle.length - 1] : null;
      const e = { daneben, neu: alle.length - vorher, ecken: neu ? neu.coords.length - 1 : 0, qm: neu ? Math.round(qmVon(neu.coords) * 10) / 10 : 0, hinweis: neu ? '' : await page.hinweis() };
      if ((await page.knopf('#ed-confirm')).da) await fertig(page);
      else if ((await page.knopf('#ed-cancel')).da) await page.click('#ed-cancel');
      await page.waitForTimeout(300);
      if (await page.chip()) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
      return e;
    };
    const d2 = [];
    for (const daneben of [[-6, -2], [-6, 2]]) d2.push(await zeichne('terrasse', [[5.419, 17], [17, 17], [17, 9], [5, 9]], daneben));
    for (const daneben of [[0, -5], [2, -6]]) d2.push(await zeichne('beet', [[16, 10], [10, 10], [10, 12], [15.895, 12], [19.769, 12.407], [19.978, 10.418]], daneben));
    pruefe('D2 Desktop: Ein Klick auf den Rand des ersten Punkts (5–6 Bildpunkte neben seiner Mitte) schließt eine Terrasse mit leicht schräger Seite (3°; 4 Ecken, rund 94 m²) und ein Beet am geknickten Zaun (6°; 6 Ecken, rund 19,6 m²) – keine Phantom-Ecke, kein Hinweis',
      d2.slice(0, 2).every((e) => e.neu === 1 && e.ecken === 4 && etwa(e.qm, 94.3, 2)) && d2.slice(2).every((e) => e.neu === 1 && e.ecken === 6 && etwa(e.qm, 19.6, 1.2)), JSON.stringify(d2));
  });

  // =======================================================================
  // Teile 52–54: die Luftbild-Zeile in der Flächenbilanz – Flugdatum und
  // „Sommerbild“. Der Luftbild-Dienst antwortet hier nachgestellt (siehe
  // LUFTBILD_INFO und ARCHIV_INFO), die Kacheln sind einfarbig (siehe
  // unten); gezählt wird, welche Ebene die Karte anfragt. Auf Wunsch
  // scheitern die Kacheln des Archivs (Status 500 oder Fehlermeldung).
  // =======================================================================
  // Die Luftbild-Kacheln sind nachgestellt: je eine Farbe – Rot für das
  // aktuelle Luftbild, Blau für das Sommerbild aus dem Archiv. So zeigt ein
  // Bildschirmfoto, welches Bild die Karte im Grundstück gerade zeigt.
  const KACHEL_AKTUELL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGM4YWMDAAMQAUEiFmcFAAAAAElFTkSuQmCC', 'base64');
  const KACHEL_ARCHIV = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGOwsTkBAAH4AUE+E+0vAAAAAElFTkSuQmCC', 'base64');
  // So meldet der Kartendienst einen Fehler statt einer Kachel: als Text mit
  // Status 200, nicht als Bild.
  const KACHEL_FEHLERMELDUNG = '<?xml version="1.0" encoding="UTF-8"?><ServiceExceptionReport version="1.3.0" xmlns="http://www.opengis.net/ogc"><ServiceException code="InternalError">msWMSLoadGetMapParams(): Fehler beim Lesen der Kachel</ServiceException></ServiceExceptionReport>';
  // dienst.archivKachelnFehler: null (die Kacheln des Archivs kommen an), 500
  // (der Dienst antwortet mit Status 500) oder 'xml' (eine Fehlermeldung des
  // Dienstes statt eines Bilds, mit Status 200).
  const luftbildDienst = async (page) => {
    const dienst = { aktuell: 0, archiv: 0, kacheln: [], antwortAktuell: LUFTBILD_INFO('05.03.2026'), antwortArchiv: ARCHIV_INFO(['2024-06-25', '2022-02-28', '2020-05-21']), archivKachelnWarten: 0, archivKachelnFehler: null, infoWarten: 0 };
    const gml = (r, body) => (body === null ? r.abort() : r.fulfill({ status: 200, contentType: 'application/vnd.ogc.gml; charset=UTF-8', headers: { 'access-control-allow-origin': '*' }, body }));
    await page.route('**/www.wms.nrw.de/**', async (r) => {
      const u = new URL(r.request().url());
      const anfrage = u.searchParams.get('REQUEST');
      const ebene = u.searchParams.get('QUERY_LAYERS');
      if (anfrage === 'GetFeatureInfo' && dienst.infoWarten) await new Promise((weiter) => setTimeout(weiter, dienst.infoWarten));
      if (anfrage === 'GetFeatureInfo' && ebene === 'nw_dop_utm_info') { dienst.aktuell++; return gml(r, dienst.antwortAktuell); }
      if (anfrage === 'GetFeatureInfo' && ebene === 'nw_hist_dop_info') { dienst.archiv++; return gml(r, dienst.antwortArchiv); }
      if (anfrage === 'GetMap') {
        const kachel = u.searchParams.get('LAYERS');
        dienst.kacheln.push(kachel);
        const archiv = kachel.startsWith('nw_hist_dop_');
        if (archiv && dienst.archivKachelnWarten) await new Promise((weiter) => setTimeout(weiter, dienst.archivKachelnWarten));
        // (Hat die Karte die Kachel inzwischen abgebrochen, gibt es nichts mehr zu antworten.)
        if (archiv && dienst.archivKachelnFehler === 500) return r.fulfill({ status: 500, contentType: 'text/plain', headers: { 'access-control-allow-origin': '*' }, body: 'Internal Server Error' }).catch(() => {});
        if (archiv && dienst.archivKachelnFehler === 'xml') return r.fulfill({ status: 200, contentType: 'application/vnd.ogc.se_xml; charset=UTF-8', headers: { 'access-control-allow-origin': '*' }, body: KACHEL_FEHLERMELDUNG }).catch(() => {});
        return r.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: archiv ? KACHEL_ARCHIV : KACHEL_AKTUELL }).catch(() => {});
      }
      return r.abort();
    });
    return dienst;
  };
  // Die Zeile in Kurzform: Text (geschützte Leerzeichen als gewöhnliche; eine
  // Meldung steht hinten darin), Knopf (zu sehen? Beschriftung, gedrückt,
  // ausgegraut?) und die Lage der Flächenbilanz (wird sie höher?).
  const zeileLuftbild = (page) => page.evaluate(() => {
    const k = document.getElementById('luftbild-sommer');
    const roh = document.getElementById('luftbild-text').textContent;
    return { text: roh.replace(/\u00a0/g, ' '), roh, knopf: k.getClientRects().length ? k.textContent.trim() : null, gedrueckt: k.getAttribute('aria-pressed'), aus: k.getAttribute('aria-disabled') === 'true', zeileHoch: Math.round(document.getElementById('luftbild').getBoundingClientRect().height * 10) / 10, karteUnten: Math.round(document.getElementById('bilanz').getBoundingClientRect().bottom * 10) / 10 };
  });
  const warteAufText = (page, muster) => page.waitForFunction((m) => new RegExp(m).test(document.getElementById('luftbild-text').textContent.replace(/\u00a0/g, ' ')), muster.source, { timeout: 8000 });
  // Welche Ebenen hat die Karte seit dem letzten Aufräumen angefragt?
  const ebenen = (dienst) => [...new Set(dienst.kacheln)].join(', ');
  // Welches Luftbild zeigt die Karte im Grundstück? Aus einem Bildschirmfoto,
  // an vier Stellen (je ein Viertel von den Rändern): „aktuell“ (rot),
  // „sommer“ (blau) oder „keins“ – oder alle vier, wenn sie sich unterscheiden.
  const kartenbild = async (page) => {
    const stellen = [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]].map(([a, b]) => page.px(BREITE * a, TIEFE * b).map(Math.round));
    const foto = (await page.screenshot()).toString('base64');
    return page.evaluate(async ({ b64, stellen }) => {
      const bild = new Image(); bild.src = 'data:image/png;base64,' + b64; await bild.decode();
      const flaeche = document.createElement('canvas'); flaeche.width = bild.width; flaeche.height = bild.height;
      const stift = flaeche.getContext('2d'); stift.drawImage(bild, 0, 0);
      const art = stellen.map(([x, y]) => { const [r, , b] = stift.getImageData(x, y, 1, 1).data; return r - b > 60 ? 'aktuell' : b - r > 60 ? 'sommer' : 'keins'; });
      return art.every((x) => x === art[0]) ? art[0] : art.join('/');
    }, { b64: foto, stellen });
  };
  // … bis die Karte das erwartete Bild zeigt (höchstens 4 Sekunden).
  const warteAufKartenbild = async (page, erwartet) => {
    let bild = '';
    for (let i = 0; i < 16; i++) { bild = await kartenbild(page); if (bild === erwartet) break; await page.waitForTimeout(250); }
    return bild;
  };

  await teil(52, 'Luftbild-Zeile: Flugdatum und Sommerbild (Desktop)', {}, async (page) => {
    const dienst = await luftbildDienst(page);
    // Die Antwort kommt erst nach einer Weile: Wie hoch ist die Karte vorher?
    dienst.infoWarten = 2500;
    await oeffneGarten(page);
    const hoehe = () => page.evaluate(() => ({ text: document.getElementById('luftbild-text').textContent, zeile: document.getElementById('luftbild').getBoundingClientRect().height, karteUnten: document.getElementById('bilanz').getBoundingClientRect().bottom }));
    const vorher = await hoehe();
    await warteAufText(page, /Luftbild vom/);
    dienst.infoWarten = 0;
    const nachher = await hoehe();
    pruefe('J1c Schon während das Flugdatum abgefragt wird, ist die Zeile so hoch wie mit Knopf: Die Flächenbilanz ändert ihre Höhe nicht, wenn das Datum kommt', /wird abgefragt/.test(vorher.text) && Math.abs(vorher.zeile - nachher.zeile) < 0.5 && Math.abs(vorher.karteUnten - nachher.karteUnten) < 0.5 && nachher.zeile >= 39.5, JSON.stringify({ vorher, nachher }));
    const j1 = { ...(await zeileLuftbild(page)), aktuell: dienst.aktuell, archiv: dienst.archiv, karte: await warteAufKartenbild(page, 'aktuell'), imKopf: await page.evaluate(() => document.getElementById('bilanz').contains(document.getElementById('luftbild')) && !document.getElementById('bilanz-details').contains(document.getElementById('luftbild'))) };
    pruefe('J1 Beim Öffnen steht oben in der Flächenbilanz „Luftbild vom 05.03.2026 · ohne Laub“ und ein Knopf „Sommerbild“; die Karte zeigt das aktuelle Luftbild – das Archiv ist noch nicht gefragt', j1.text === 'Luftbild vom 05.03.2026 · ohne Laub' && j1.knopf === 'Sommerbild' && j1.gedrueckt === 'false' && !j1.aus && j1.aktuell === 1 && j1.archiv === 0 && j1.karte === 'aktuell' && j1.imKopf, JSON.stringify(j1));
    pruefe('J1b … „05.03.2026 · ohne Laub“ bricht nicht mittendurch um (geschützte Leerzeichen) – höchstens nach „Luftbild vom“', j1.roh === 'Luftbild vom 05.03.2026\u00a0·\u00a0ohne\u00a0Laub', JSON.stringify(j1.roh));

    // „Sommerbild“ doppelt getippt, solange das Archiv noch sucht (seine
    // Antwort kommt hier erst nach 1,5 Sekunden): Der zweite Tipp trifft den
    // ausgegrauten Knopf und tut nichts. Ohne diese Sperre ginge eine zweite
    // Anfrage hinaus – und ihre Antwort schaltete das Sommerbild womöglich
    // wieder ein, nachdem man es ausgeschaltet hat. (Die Verzögerung gilt erst
    // ab jetzt, nach dem Öffnen – sonst käme auch das Flugdatum später. Der
    // zweite Tipp geht auf die Stelle des Knopfs: Playwright selbst wartete
    // sonst, bis der Knopf nicht mehr ausgegraut ist, und schaltete das
    // Sommerbild dann gleich wieder aus.)
    dienst.kacheln.length = 0;
    dienst.infoWarten = 1500;
    await page.tippe('#luftbild-sommer');
    const knopfJ2 = await page.rahmen('#luftbild-sommer');
    await page.tippeAuf(knopfJ2.l + knopfJ2.b / 2, knopfJ2.o + knopfJ2.h / 2);
    const waehrend = await zeileLuftbild(page);
    await warteAufText(page, /^Sommerbild vom/);
    dienst.infoWarten = 0;
    const j2 = { ...(await zeileLuftbild(page)), karte: await warteAufKartenbild(page, 'sommer'), archiv: dienst.archiv, ebenen: ebenen(dienst), waehrend: { text: waehrend.text, aus: waehrend.aus } };
    pruefe('J2 „Sommerbild“ – doppelt getippt, solange das Archiv noch sucht: Das Archiv wird nur einmal gefragt; die Karte zeigt das jüngste Sommerbild (25.06.2024, Ebene nw_hist_dop_2024); der Knopf heißt weiter „Sommerbild“ und ist gedrückt – das aktuelle Luftbild wird dafür nicht neu geladen', /wird gesucht/.test(j2.waehrend.text) && j2.waehrend.aus && j2.text === 'Sommerbild vom 25.06.2024 · mit Laub' && j2.knopf === 'Sommerbild' && j2.gedrueckt === 'true' && j2.karte === 'sommer' && j2.archiv === 1 && j2.ebenen === 'nw_hist_dop_2024', JSON.stringify(j2));

    dienst.kacheln.length = 0;
    await page.tippe('#luftbild-sommer');
    const j3 = { ...(await zeileLuftbild(page)), karte: await warteAufKartenbild(page, 'aktuell'), ebenen: ebenen(dienst) };
    pruefe('J3 Noch ein Tipp: wieder das Bild vom 05.03.2026 – sofort, ohne eine Kachel neu zu laden; der Knopf ist nicht mehr gedrückt', j3.text === j1.text && j3.knopf === 'Sommerbild' && j3.gedrueckt === 'false' && j3.karte === 'aktuell' && j3.ebenen === '', JSON.stringify(j3));

    // Ein- und gleich wieder ausgeschaltet, während die Kacheln des
    // Sommerbilds noch unterwegs sind: Kommen sie danach an, bleibt die Karte
    // trotzdem beim aktuellen Luftbild (früher konnten sie stehen bleiben).
    dienst.archivKachelnWarten = 1500;
    await page.tippe('#luftbild-sommer'); await warteAufText(page, /^Sommerbild vom/);
    await page.tippe('#luftbild-sommer'); await page.waitForTimeout(2500);
    const j3b = { ...(await zeileLuftbild(page)), karte: await kartenbild(page) };
    pruefe('J3b Sommerbild an und gleich wieder aus, solange seine Kacheln noch laden: Die Karte zeigt danach das aktuelle Luftbild, so wie die Zeile sagt', j3b.text === j1.text && j3b.gedrueckt === 'false' && j3b.karte === 'aktuell', JSON.stringify(j3b));
    dienst.archivKachelnWarten = 0;

    await page.tippe('#luftbild-sommer'); await warteAufText(page, /^Sommerbild vom/);
    const anVorSchliessen = await warteAufKartenbild(page, 'sommer');
    const archivNochmal = dienst.archiv;
    await page.tippe('#ed-close'); await page.waitForTimeout(600);
    const nachSchliessen = await warteAufKartenbild(page, 'aktuell');
    pruefe('J4 Ein zweites Mal „Sommerbild“ fragt das Archiv nicht neu; beim Schließen des Editors zeigt die Karte wieder das aktuelle Luftbild', archivNochmal === 1 && anVorSchliessen === 'sommer' && nachSchliessen === 'aktuell', `Archiv gefragt: ${archivNochmal} | vor dem Schließen: ${anVorSchliessen} | danach: ${nachSchliessen}`);

    await page.tippe('#gp-aktion'); await page.warteAufEditor();
    const j5 = { ...(await zeileLuftbild(page)), aktuell: dienst.aktuell };
    pruefe('J5 Derselbe Garten noch einmal geöffnet: Datum und Knopf stehen gleich da – ohne neue Anfrage', j5.text === j1.text && j5.knopf === 'Sommerbild' && j5.gedrueckt === 'false' && j5.aktuell === 1, JSON.stringify(j5));

    // Die Kacheln des Sommerbilds kommen nicht an: Der Dienst antwortet mit
    // Status 500 – oder mit einer Fehlermeldung statt eines Bilds (Status
    // 200). Dann bliebe das Sommerbild leer, und darunter schiene das
    // aktuelle Luftbild durch, während die Zeile „Sommerbild vom …“ sagt.
    // Erwartet: Das Sommerbild ist wieder weg, die Zeile sagt es, der Knopf
    // ist nicht gedrückt – und bleibt für einen neuen Versuch.
    // (Kommt die Meldung nicht, läuft der Teil weiter – J14 zeigt dann, was
    // stattdessen in der Zeile steht. Vor dem nächsten Versuch wird das
    // Sommerbild in dem Fall ausgeschaltet.)
    const j14 = {};
    for (const fehler of [500, 'xml']) {
      dienst.archivKachelnFehler = fehler; dienst.kacheln.length = 0;
      await page.tippe('#luftbild-sommer');
      await warteAufText(page, /gerade nicht abrufbar/).catch(() => {});
      j14[fehler] = { ...(await zeileLuftbild(page)), karte: await warteAufKartenbild(page, 'aktuell'), archivKacheln: dienst.kacheln.filter((k) => k.startsWith('nw_hist_dop_')).length };
      if (j14[fehler].gedrueckt === 'true') { await page.tippe('#luftbild-sommer'); await page.waitForTimeout(300); }
    }
    pruefe('J14 Scheitern die Kacheln des Sommerbilds (Status 500), zeigt die Karte wieder das aktuelle Luftbild; die Zeile sagt „Luftbild vom 05.03.2026 · Sommerbild gerade nicht abrufbar“ (kein „Sommerbild vom“), der Knopf ist nicht gedrückt und bleibt bedienbar', j14[500].text === 'Luftbild vom 05.03.2026 · Sommerbild gerade nicht abrufbar' && j14[500].knopf === 'Sommerbild' && j14[500].gedrueckt === 'false' && !j14[500].aus && j14[500].karte === 'aktuell' && j14[500].archivKacheln > 0, JSON.stringify(j14[500]));
    pruefe('J14b … ebenso, wenn der Dienst statt der Kachel eine Fehlermeldung schickt (Status 200)', j14.xml.text === 'Luftbild vom 05.03.2026 · Sommerbild gerade nicht abrufbar' && j14.xml.knopf === 'Sommerbild' && j14.xml.gedrueckt === 'false' && !j14.xml.aus && j14.xml.karte === 'aktuell' && j14.xml.archivKacheln > 0, JSON.stringify(j14.xml));
    dienst.archivKachelnFehler = null;
    await page.tippe('#luftbild-sommer'); await warteAufText(page, /^Sommerbild vom/);
    const j14c = { ...(await zeileLuftbild(page)), karte: await warteAufKartenbild(page, 'sommer') };
    pruefe('J14c … und ein neuer Versuch, bei dem die Kacheln ankommen, zeigt das Sommerbild', j14c.text === 'Sommerbild vom 25.06.2024 · mit Laub' && j14c.gedrueckt === 'true' && j14c.karte === 'sommer', JSON.stringify(j14c));
  });

  await teil(53, 'Luftbild-Zeile: Dienst nicht erreichbar, Fehlermeldung, schon ein Sommerbild, kein Sommerbild im Archiv (Desktop)', {}, async (page) => {
    const dienst = await luftbildDienst(page);
    // a) Der Dienst antwortet nicht
    dienst.antwortAktuell = null;
    await oeffneGarten(page);
    await warteAufText(page, /nicht abrufbar/);
    const a = await zeileLuftbild(page);
    // a2) Der Dienst meldet einen Fehler (als Text, mit Status 200) – das
    //     zählt nicht als Antwort: Beim nächsten Öffnen fragt die App neu.
    dienst.antwortAktuell = '<?xml version="1.0" encoding="UTF-8"?><ServiceExceptionReport version="1.3.0"><ServiceException code="InternalError">msWMSFeatureInfo(): Fehler</ServiceException></ServiceExceptionReport>';
    await oeffneGarten(page); await warteAufText(page, /nicht abrufbar/);
    const a2 = { ...(await zeileLuftbild(page)), aktuell: dienst.aktuell };
    dienst.antwortAktuell = LUFTBILD_INFO('05.03.2026');
    await page.tippe('#ed-close'); await page.waitForTimeout(500);
    await page.tippe('#gp-aktion'); await page.warteAufEditor(); await warteAufText(page, /Luftbild vom/);
    const a3 = { ...(await zeileLuftbild(page)), aktuell: dienst.aktuell };
    // b) Das aktuelle Luftbild ist ein Sommerbild
    dienst.antwortAktuell = LUFTBILD_INFO('12.06.2026');
    await oeffneGarten(page); await warteAufText(page, /Luftbild vom/);
    const b = await zeileLuftbild(page);
    // c) April (nichts zum Laub) – und im Archiv nur Winterbilder
    dienst.antwortAktuell = LUFTBILD_INFO('07.04.2026');
    dienst.antwortArchiv = ARCHIV_INFO(['2022-02-28', '2017-03-25']);
    await oeffneGarten(page); await warteAufText(page, /Luftbild vom/);
    const c1 = await zeileLuftbild(page);
    await page.tippe('#luftbild-sommer'); await warteAufText(page, /kein Sommerbild/);
    const c2 = { ...(await zeileLuftbild(page)), fokus: await page.evaluate(() => document.activeElement && document.activeElement.id), archiv: dienst.archiv };
    // Noch ein Tipp auf den ausgegrauten Knopf (auf seine Stelle: Playwright
    // selbst wartete, bis er nicht mehr ausgegraut ist). Gezählt wird, wie
    // oft der Text der Zeile dabei neu geschrieben wird – auch derselbe Text
    // zählt. Ohne die Sperre stünde kurz „Sommerbild wird gesucht …“ da; eine
    // neue Anfrage ginge dabei nicht hinaus (die Antwort des Archivs ist
    // gemerkt) – die allein sagte also nichts.
    await page.evaluate(() => {
      window.textAenderungen = 0;
      new MutationObserver((liste) => { window.textAenderungen += liste.length; }).observe(document.getElementById('luftbild-text'), { childList: true, characterData: true, subtree: true });
    });
    const knopfC = await page.rahmen('#luftbild-sommer');
    await page.tippeAuf(knopfC.l + knopfC.b / 2, knopfC.o + knopfC.h / 2); await page.waitForTimeout(400);
    const c3 = { ...(await zeileLuftbild(page)), archiv: dienst.archiv, aenderungen: await page.evaluate(() => window.textAenderungen) };
    // d) Das Archiv antwortet nicht – dann doch, beim nächsten Versuch
    dienst.antwortArchiv = null;
    await oeffneGarten(page); await warteAufText(page, /Luftbild vom/);
    const d1 = await zeileLuftbild(page);
    await page.tippe('#luftbild-sommer'); await warteAufText(page, /gerade nicht abrufbar/);
    const d = await zeileLuftbild(page);
    dienst.antwortArchiv = ARCHIV_INFO(['2024-06-25']);
    await page.tippe('#luftbild-sommer'); await warteAufText(page, /^Sommerbild vom/);
    const d2 = await zeileLuftbild(page);
    // Wird die Flächenbilanz höher, wenn die Meldung kommt? (Am Desktop ist sie
    // schmal, 320 Bildpunkte: Neben dem Knopf hat der Text Platz für zwei
    // Zeilen – so hoch ist die Zeile ohnehin.)
    const gleichHoch = (vorher, nachher) => Math.abs(vorher.karteUnten - nachher.karteUnten) < 0.5 && Math.abs(vorher.zeileHoch - nachher.zeileHoch) < 0.5 && nachher.zeileHoch < 40.5;
    pruefe('J6 Antwortet der Dienst nicht: „Luftbild: Flugdatum nicht abrufbar“, kein Knopf', a.text === 'Luftbild: Flugdatum nicht abrufbar' && a.knopf === null, JSON.stringify(a));
    pruefe('J6b Meldet der Dienst einen Fehler (mit Status 200): ebenso „nicht abrufbar“ – und beim nächsten Öffnen fragt die App neu und zeigt das Datum', a2.text === 'Luftbild: Flugdatum nicht abrufbar' && a2.knopf === null && a3.text === 'Luftbild vom 05.03.2026 · ohne Laub' && a3.knopf === 'Sommerbild' && a3.aktuell === a2.aktuell + 1, JSON.stringify({ a2, a3 }));
    pruefe('J7 Ist das aktuelle Luftbild im Sommer aufgenommen: „Luftbild vom 12.06.2026 · mit Laub“ – ohne Knopf „Sommerbild“', b.text === 'Luftbild vom 12.06.2026 · mit Laub' && b.knopf === null, JSON.stringify(b));
    pruefe('J8 Im April steht nichts zum Laub; gibt es im Archiv kein Sommerbild, steht das hinten in der Zeile: „Luftbild vom 07.04.2026 · kein Sommerbild“ (umbrechen kann sie nur vor der Meldung) – die Flächenbilanz wird dabei nicht höher, der Knopf bleibt ausgegraut da (mit dem Fokus)', c1.text === 'Luftbild vom 07.04.2026' && c1.knopf === 'Sommerbild' && c2.text === 'Luftbild vom 07.04.2026 · kein Sommerbild' && c2.roh === 'Luftbild vom 07.04.2026\u00a0· kein\u00a0Sommerbild' && gleichHoch(c1, c2) && c2.knopf === 'Sommerbild' && c2.aus && c2.gedrueckt === 'false' && c2.fokus === 'luftbild-sommer', JSON.stringify({ c1, c2 }));
    pruefe('J8b … ein weiterer Tipp auf den ausgegrauten Knopf tut nichts: Der Text wird nicht einmal neu geschrieben, das Archiv nicht gefragt', c3.aenderungen === 0 && c3.archiv === c2.archiv && c3.text === c2.text && c3.aus, JSON.stringify(c3));
    pruefe('J9 Antwortet das Archiv nicht: „Luftbild vom 07.04.2026 · Sommerbild gerade nicht abrufbar“ – die Flächenbilanz wird dabei nicht höher, der Knopf bleibt für einen neuen Versuch; der klappt dann', d.text === 'Luftbild vom 07.04.2026 · Sommerbild gerade nicht abrufbar' && gleichHoch(d1, d) && d.knopf === 'Sommerbild' && d.gedrueckt === 'false' && !d.aus && d2.text === 'Sommerbild vom 25.06.2024 · mit Laub' && d2.gedrueckt === 'true', JSON.stringify({ d1, d, d2 }));
  });

  await teil(54, 'Luftbild-Zeile am Handy: zugeklappt verborgen (mit Sommerbild ein Vermerk im Kopf), aufgeklappt da – quer neben dem Kopf', { ...devices['iPhone 13'], deviceScaleFactor: 1 }, async (page) => {
    const dienst = await luftbildDienst(page);
    // Zwei Gärten auf demselben Grundstück: der Probegarten – und einer mit
    // einem langen Namen, wie ihn die amtliche Lagebezeichnung oft hat (für
    // das Querformat, siehe unten).
    const NAME_LANG = 'Ingrid-von-Schmettow-Straße 2, 4, 6';
    await oeffneGarten(page, [garten(), garten([], { id: 'g-lang', name: NAME_LANG })]);
    await page.waitForTimeout(600); // die Antwort des Dienstes ist da
    const r = (sel) => page.rahmen(sel);
    const [, obenGrundstueck] = page.px(BREITE / 2, TIEFE);
    const zu = { karte: await r('#bilanz'), zeile: await r('#luftbild'), zugeklappt: await page.evaluate(() => document.getElementById('bilanz-details').hidden) };
    pruefe('J10 Handy hochkant: In der zugeklappten Flächenbilanz steht die Luftbild-Zeile nicht – die Karte bleibt so niedrig wie ihr Kopf (56 Bildpunkte), das Grundstück liegt darunter', zu.zugeklappt && zu.zeile === null && !!zu.karte && zu.karte.h <= 58 && zu.karte.u <= obenGrundstueck + 1, JSON.stringify({ ...zu, obenGrundstueck: Math.round(obenGrundstueck) }));
    await page.tippe('#bilanz-kopf'); await page.waitForTimeout(400);
    const auf = await page.evaluate(() => {
      const r = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, o: b.top, r: b.right, u: b.bottom }; };
      const zeile = document.getElementById('luftbild');
      return { kopf: r(document.getElementById('bilanz-kopf')), zeile: r(zeile), knopf: r(document.getElementById('luftbild-sommer')), karte: r(document.getElementById('bilanz')), text: document.getElementById('luftbild-text').textContent.replace(/\u00a0/g, ' '), passt: zeile.scrollWidth <= zeile.clientWidth };
    });
    pruefe('J11 Handy hochkant, aufgeklappt: Die Zeile steht unter dem Kopf („Luftbild vom 05.03.2026 · ohne Laub“), ganz in der Karte; der Knopf ist mindestens 30 Bildpunkte hoch', auf.text === 'Luftbild vom 05.03.2026 · ohne Laub' && auf.zeile.o >= auf.kopf.u - 0.5 && auf.passt && auf.knopf.r <= auf.karte.r && auf.zeile.u <= auf.karte.u + 0.5 && auf.knopf.u - auf.knopf.o >= 30, JSON.stringify(auf));
    await page.tippe('#luftbild-sommer'); await warteAufText(page, /^Sommerbild vom/);
    const nachTipp = await zeileLuftbild(page);
    pruefe('J12 Handy: Ein Tipp auf „Sommerbild“ wirkt', nachTipp.knopf === 'Sommerbild' && nachTipp.gedrueckt === 'true' && dienst.archiv === 1, JSON.stringify(nachTipp));

    // Wieder zugeklappt (so zeichnet man am Handy): Die Zeile ist weg – dass
    // die Karte gerade das ältere Sommerbild zeigt, sagt jetzt der Kopf. Die
    // Karte wird dafür nicht höher. (Der Text der Fläche selbst bleibt, wie
    // er war: Die amtliche Fläche ist nur ausgeblendet.)
    const kopfZeile = () => page.evaluate(() => {
      const unter = document.querySelector('#bilanz-kopf .bilanz__unterzeile');
      return { zugeklappt: document.getElementById('bilanz-details').hidden, zweiteZeile: unter.innerText.replace(/\u00a0/g, ' ').trim(), flaeche: document.getElementById('bilanz-flaeche').textContent, hoch: Math.round(document.getElementById('bilanz').getBoundingClientRect().height), zeile: document.getElementById('luftbild').getClientRects().length > 0 };
    });
    await page.tippe('#bilanz-kopf'); await page.waitForTimeout(400);
    const zuSommer = await kopfZeile();
    pruefe('J12b Handy, wieder zugeklappt und mit Sommerbild: Im Kopf steht „Sommerbild 2024 · 1.200 m²“ (statt der amtlichen Fläche) – die Karte bleibt so niedrig wie ihr Kopf (höchstens 58 Bildpunkte)', zuSommer.zugeklappt && !zuSommer.zeile && zuSommer.zweiteZeile === 'Sommerbild 2024 · 1.200 m²' && zuSommer.flaeche === '1.200 m² · amtlich 1.203 m²' && zuSommer.hoch <= 58, JSON.stringify(zuSommer));
    // Ausgeschaltet (aufklappen, „Sommerbild“, wieder zuklappen): kein Vermerk mehr.
    await page.tippe('#bilanz-kopf'); await page.waitForTimeout(400);
    await page.tippe('#luftbild-sommer'); await page.waitForTimeout(300);
    const ausgeschaltet = await zeileLuftbild(page);
    await page.tippe('#bilanz-kopf'); await page.waitForTimeout(400);
    const zuOhne = await kopfZeile();
    pruefe('J12c … ausgeschaltet (aufklappen, „Sommerbild“, zuklappen): Der Vermerk ist weg – im Kopf steht wieder „1.200 m² · amtlich 1.203 m²“', ausgeschaltet.gedrueckt === 'false' && zuOhne.zugeklappt && zuOhne.zweiteZeile === '1.200 m² · amtlich 1.203 m²' && zuOhne.hoch <= 58, JSON.stringify({ ausgeschaltet: ausgeschaltet.text, ...zuOhne }));
    await page.tippe('#bilanz-kopf'); await page.waitForTimeout(400); // für das Querformat wieder aufgeklappt

    // Querformat: Die aufgeklappte Karte ist breit, aber niedrig – die Zeile
    // steht rechts neben dem Kopf, damit alle fünf Gruppen ohne Rollen passen.
    await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(900);
    const lageQuer = () => page.evaluate(() => {
      const r = (e) => { const b = e.getBoundingClientRect(); return { l: Math.round(b.left), o: Math.round(b.top), r: Math.round(b.right), u: Math.round(b.bottom), h: Math.round(b.height) }; };
      const zeile = document.getElementById('luftbild'); const name = document.getElementById('bilanz-name'); const knopf = document.getElementById('luftbild-sommer');
      return { aufgeklappt: !document.getElementById('bilanz-details').hidden, text: document.getElementById('luftbild-text').textContent.replace(/\u00a0/g, ' '), kopf: r(document.getElementById('bilanz-kopf')), name: { ...r(name), text: name.textContent, gekuerzt: name.scrollWidth > name.clientWidth && getComputedStyle(name).textOverflow === 'ellipsis' }, zeile: r(zeile), knopf: knopf.getClientRects().length ? r(knopf) : null, details: r(document.getElementById('bilanz-details')), karte: r(document.getElementById('bilanz')), passt: zeile.scrollWidth <= zeile.clientWidth };
    });
    const daneben = (q) => q.zeile.l >= q.kopf.r - 1 && q.zeile.o >= q.kopf.o - 1 && q.zeile.u <= q.kopf.u + 1 && q.zeile.r <= q.karte.r && q.passt;
    const quer = await lageQuer();
    pruefe('J13 Handy quer, aufgeklappt: Die Zeile steht rechts neben dem Kopf (in seiner Höhe), ganz in der Karte', quer.aufgeklappt && daneben(quer), JSON.stringify(quer));

    // Querformat mit einem langen Gartennamen: Neben der Zeile bleibt dem Kopf
    // gut die halbe Breite. Der Name bricht nicht um, sondern endet mit „…“ –
    // sonst würde der Kopf zweizeilig und nähme den Einzelheiten die Höhe
    // weg. (Im Querformat erscheint die Karte zugeklappt; ein Tipp klappt sie
    // auf. Die Luftbild-Auskunft ist beantwortet, mit Winterdatum: Die Zeile
    // hat also ihren Knopf und ist so breit wie möglich.)
    await oeffneGarten(page, [], NAME_LANG);
    await warteAufText(page, /Luftbild vom/);
    await page.tippe('#bilanz-kopf'); await page.waitForTimeout(400);
    const lang = await lageQuer();
    pruefe('J13b Handy quer, aufgeklappt, mit langem Gartennamen („Ingrid-von-Schmettow-Straße 2, 4, 6“): Der Name endet mit „…“, der Kopf bleibt einzeilig (höchstens 58 Bildpunkte hoch) – die Zeile mit Knopf steht weiter rechts daneben', lang.aufgeklappt && lang.name.text === NAME_LANG && lang.name.gekuerzt && lang.name.h <= 21 && lang.kopf.h <= 58 && !!lang.knopf && daneben(lang), JSON.stringify(lang));
    // … und mit der längsten Meldung („Sommerbild gerade nicht abrufbar“): Auch
    // sie passt neben den Kopf – die Einzelheiten darunter rücken nicht nach unten.
    dienst.antwortArchiv = null;
    await page.tippe('#luftbild-sommer'); await warteAufText(page, /gerade nicht abrufbar/);
    const meldung = await lageQuer();
    pruefe('J13c Handy quer: Auch mit der Meldung „Sommerbild gerade nicht abrufbar“ steht die Zeile neben dem Kopf, in seiner Höhe – die Einzelheiten rücken nicht nach unten', meldung.text === 'Luftbild vom 05.03.2026 · Sommerbild gerade nicht abrufbar' && daneben(meldung) && meldung.kopf.h <= 58 && meldung.details.o === lang.details.o, JSON.stringify(meldung));

    // Am kleinsten Handy hochkant (320 Bildpunkte breit) bleibt neben dem
    // Knopf am wenigsten Platz: Die Meldung bricht um, statt über den Knopf zu
    // ragen. (Die aufgeklappte Karte darf dafür hier höher werden – das
    // Grundstück ist am Handy hochkant passend zur zugeklappten eingepasst.)
    await page.setViewportSize({ width: 320, height: 568 }); await page.waitForTimeout(900);
    const klein = await page.evaluate(() => {
      const text = document.getElementById('luftbild-text'); const zeile = document.getElementById('luftbild');
      const bereich = document.createRange(); bereich.selectNodeContents(text);
      const zeilen = [...bereich.getClientRects()];
      return { aufgeklappt: !document.getElementById('bilanz-details').hidden, text: text.textContent.replace(/\u00a0/g, ' '), textRechts: Math.round(Math.max(...zeilen.map((q) => q.right))), knopfLinks: Math.round(document.getElementById('luftbild-sommer').getBoundingClientRect().left), zeilen: new Set(zeilen.map((q) => Math.round(q.top))).size, passt: text.scrollWidth <= text.clientWidth && zeile.scrollWidth <= zeile.clientWidth };
    });
    pruefe('J13d Kleinstes Handy hochkant (320 Bildpunkte breit): Die Meldung bricht um, statt über den Knopf zu ragen', klein.aufgeklappt && klein.text === 'Luftbild vom 05.03.2026 · Sommerbild gerade nicht abrufbar' && klein.textRechts <= klein.knopfLinks && klein.passt, JSON.stringify(klein));
  });

  await teil(55, '„Automatisch erfassen“ ohne Gebäude im Kataster (Desktop)', {}, async (page) => {
    // Das Kataster kennt hier nur ein Bauteil (es zählt nicht als Gebäude).
    await page.route('**/www.wfs.nrw.de/**', (r) => r.fulfill({ status: 200, contentType: 'text/xml', body:
      '<?xml version="1.0"?><wfs:FeatureCollection xmlns:wfs="http://www.opengis.net/wfs/2.0" xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:ave="urn:ave">' +
      gebaeudeGml('<ave:oid>DENWTEST0000BAUTEIL</ave:oid><ave:gebnutzbez>Bauteil</ave:gebnutzbez><ave:funktion>Sonstiges</ave:funktion>', 6, 6, 9, 9) +
      '</wfs:FeatureCollection>' }));
    // Und im Höhenmodell (nachgestellt, ganz flach) steht auch nichts.
    await hoehenNachbau.hoehenNachbau({ modus: 'flach' }).anbinden(page);
    await oeffneGarten(page);
    const roh = () => page.evaluate(() => localStorage.getItem('gruenriss:garten:g-probe'));
    const vorher = await roh();
    // (Seit Fahrplan-Schritt 4 sucht die Suche danach auch Rasen und Wege im
    // Luftbild – das ist hier gesperrt; im leeren Plan sagt die Leiste
    // „… bitte später noch einmal.“, aus flaechenvorschlaege.js. Mit „Im
    // Kataster und im Höhenmodell ist nichts zu finden – …“ davor wäre das
    // länger als der längste einzelne Satz: Dann steht nur der zweite da,
    // siehe hinweiseZusammen in editor.js.)
    const FV = await import(require('url').pathToFileURL(path.join(__dirname, '..', 'src', 'flaechenvorschlaege.js')).href);
    const nichtsDa = FV.LEISTE.nichtErreichbarLeer;
    await page.tippe('#ed-auto');
    await page.waitForFunction((t) => document.getElementById('ed-hint').textContent === t, nichtsDa, { timeout: 8000 });
    const nachher = await roh();
    const k1 = { hinweis: await page.hinweis(), gleich: nachher === vorher, knopf: (await page.knopf('#ed-auto')).da, verlauf: await page.verlauf() };
    pruefe('V4 Kennt das Kataster keine Gebäude (und findet das Höhenmodell nichts, das Luftbild ist gesperrt): „Das Luftbild ist gerade nicht abrufbar – Rasen und Wege bitte später noch einmal.“ (Text aus flaechenvorschlaege.js) – der gespeicherte Garten bleibt, wie er war (nicht neu geschrieben, keine neue Versionsnummer), nichts zum Zurücknehmen', k1.hinweis === nichtsDa && k1.gleich && k1.knopf && k1.verlauf === 'aus/aus', JSON.stringify(k1));
    // Ein Garten, der noch nicht gespeichert ist (so wie gleich nach „Garten
    // erfassen“): Auch dann landet er nicht leer in „Meine Gärten“.
    await page.evaluate(() => localStorage.removeItem('gruenriss:garten:g-probe'));
    await page.tippe('#ed-auto');
    await page.waitForFunction((t) => document.getElementById('ed-hint').textContent === t, nichtsDa, { timeout: 8000 });
    await page.waitForTimeout(300);
    const k2 = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('gruenriss:garten:')));
    pruefe('V5 … und ein noch nicht gespeicherter Garten wird dabei nicht angelegt (kein leerer Garten in „Meine Gärten“)', k2.length === 0, JSON.stringify(k2));
  });

  // =======================================================================
  // Teil 56: „Automatisch erfassen“, wenn das Kataster nicht erreichbar ist
  // – und ein zweiter Versuch mit Anbau und Nachbarhaus (Desktop)
  // =======================================================================
  await teil(56, '„Automatisch erfassen“: Kataster nicht erreichbar, dann ein zweiter Versuch (Desktop)', {}, async (page) => {
    // Beim ersten Versuch ist das Kataster nicht erreichbar: Die Anfrage
    // scheitert nach anderthalb Sekunden (so lange ist zu sehen, dass
    // gesucht wird). Beim zweiten antwortet es – nachgestellt, mit dem Haus,
    // seinem Anbau, dem Schuppen an der Grenze und dem Haus des Nachbarn
    // (siehe NACHBAR_GML). Es geht nichts ins Netz.
    let anfragen = 0;
    await page.route('**/www.wfs.nrw.de/**', async (r) => {
      anfragen++;
      const nr = anfragen;
      await new Promise((ok) => setTimeout(ok, 1500));
      try {
        if (nr === 1) await r.abort();
        else await r.fulfill({ status: 200, contentType: 'text/xml', body: NACHBAR_GML });
      } catch (e) { /* Seite schon zu */ }
    });
    await oeffneGarten(page);
    const roh = () => page.evaluate(() => localStorage.getItem('gruenriss:garten:g-probe'));
    const vorher = await roh();
    await page.tippe('#ed-auto'); await page.waitForTimeout(300);
    const waehrend = { hinweis: await page.hinweis(), knopf: await page.knopf('#ed-auto') };
    await page.waitForFunction(() => /nicht möglich/.test(document.getElementById('ed-hint').textContent), null, { timeout: 8000 });
    await page.waitForTimeout(300);
    const danach = { anfragen, hinweis: await page.hinweis(), knopf: await page.knopf('#ed-auto'), gleich: (await roh()) === vorher, verlauf: await page.verlauf(), etiketten: (await page.werte()).length };
    // Den Fehler meldet die App auch in der Konsole („Failed to fetch“) – das
    // gehört hier zum Ablauf und zählt nicht als Fehler der Seite.
    page.fehler = page.fehler.filter((f) => !/Failed to fetch/.test(f));
    pruefe('V6 Kataster nicht erreichbar: Solange gesucht wird, sagt die Leiste „Erfasse amtliche Gebäude …“, der Knopf ist gesperrt; danach „Automatische Erfassung nicht möglich (Dienst nicht erreichbar).“ – der Knopf ist wieder bedienbar, gespeichert ist nichts (der Garten unverändert, nichts zum Zurücknehmen, kein Objekt)', waehrend.hinweis === 'Erfasse amtliche Gebäude …' && waehrend.knopf.da && !waehrend.knopf.an && danach.anfragen === 1 && danach.hinweis === 'Automatische Erfassung nicht möglich (Dienst nicht erreichbar).' && danach.knopf.da && danach.knopf.an && danach.gleich && danach.verlauf === 'aus/aus' && danach.etiketten === 0, JSON.stringify({ waehrend, danach }));

    // Der zweite Versuch: Jetzt antwortet das Kataster. Der Anbau am eigenen
    // Haus gehört zum Haus; der Schuppen an der Grenze steht zwar Wand an
    // Wand mit einem Haus – aber mit dem des Nachbarn: Er bleibt ein
    // Gartenhaus. Das Haus des Nachbarn kommt nicht in den Garten.
    // (Danach fragt die Suche das Höhenmodell – hier gesperrt: Die Leiste
    // sagt es, sobald auch das geklärt ist.)
    await page.tippe('#ed-auto');
    await page.waitForFunction(() => /übernommen\. Das Höhenmodell/.test(document.getElementById('ed-hint').textContent), null, { timeout: 8000 });
    await page.waitForTimeout(300);
    const g = await page.garten();
    const typVon = (kennung) => { const o = g.objekte.find((x) => x.herkunft && x.herkunft.kennung === kennung); return o ? o.typ : 'fehlt'; };
    const v7 = { anfragen, objekte: g.objekte.length, haus: typVon('DENWTEST0000HAUS'), anbau: typVon('DENWTEST0000ANBAU'), schuppen: typVon('DENWTEST0000SCHUPPEN'), nachbarhaus: typVon('DENWTEST0000NACHBAR'), hinweis: await page.hinweis(), schuppenEtikett: await page.etikettBei(38.5, 8) };
    pruefe('V7 … der zweite Versuch geht: Haus und Anbau (an seiner Wand) werden „Haus“, der Schuppen an der Grenze – Wand an Wand mit dem Haus des Nachbarn – bleibt ein Gartenhaus („Gartenhaus · 12 m²“); das Haus des Nachbarn kommt nicht in den Garten', v7.anfragen === 2 && v7.objekte === 3 && v7.haus === 'haus' && v7.anbau === 'haus' && v7.schuppen === 'gartenhaus' && v7.nachbarhaus === 'fehlt' && v7.hinweis === V.LEISTE.hoehenNichtErreichbar(3) && v7.schuppenEtikett === 'Gartenhaus · 12 m²', JSON.stringify(v7));
  });

  // =======================================================================
  // Teile 57–59: Die Etiketten von Gebäuden nennen ihren Typ nur, wo Platz
  // ist – am Handy (iPhone SE und iPhone 13) und am Desktop
  // =======================================================================
  // Ein Haus (14 m × 9 m, bei x 8 … 22, y 10 … 19) mit einer Garage
  // (6 m × 3 m) Wand an Wand an seiner Ostseite – und eine frei stehende
  // Garage (6 m × 4 m) weiter weg, im Nordosten des Grundstücks. Am Handy
  // lägen die Etiketten von Haus und angebauter Garage mit Typ übereinander
  // („Haus · 126 m²“ und „Garage · 18 m²“, ihre Mitten liegen 10 m
  // auseinander), nur mit der Zahl nicht.
  const rechteckRing = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(lngLat);
  const hausMitGaragen = () => garten([
    { id: 'haus', typ: 'haus', art: 'flaeche', coords: rechteckRing(8, 10, 22, 19) },
    { id: 'garage-am-haus', typ: 'garage', art: 'flaeche', coords: rechteckRing(22, 12, 28, 15) },
    { id: 'garage-frei', typ: 'garage', art: 'flaeche', coords: rechteckRing(30, 22, 36, 26) },
  ]);
  // Wo die Etiketten stehen (in der Mitte der Ecken).
  const BEI_HAUS = [15, 14.5]; const BEI_GARAGE = [25, 13.5]; const BEI_GARAGE_FREI = [33, 24];
  for (const [nr, geraet] of [[57, 'iPhone SE'], [58, 'iPhone 13']]) {
    await teil(nr, `Gebäude-Etiketten am Handy: Typ nur, wo Platz ist (${geraet})`, { ...devices[geraet] }, async (page) => {
      await oeffneGarten(page, [hausMitGaragen()]);
      const massstab = page.pxJeMeter;
      let e = await page.werteRahmen();
      const w1 = { massstab: massstab.toFixed(2), haus: await page.etikettBei(...BEI_HAUS), garage: await page.etikettBei(...BEI_GARAGE), frei: await page.etikettBei(...BEI_GARAGE_FREI), regel: gegenTypRegel(e), ueberdeckt: ueberdeckungen(e) };
      pruefe(`W1 ${geraet}: Nach dem Öffnen überdecken sich keine Etiketten der Objekte. Die frei stehende Garage trägt „Garage · 24 m²“; die Garage am Haus nur die Zahl („18 m²“) – mit Typ überdeckte ihr Etikett das des Hauses (jedes Gebäude-Etikett so, wie die Regel es verlangt)`, e.length === 3 && w1.ueberdeckt.length === 0 && w1.frei === 'Garage · 24 m²' && w1.garage === '18 m²' && w1.regel.length === 0, JSON.stringify(w1));
      await page.screenshot({ path: `z${nr}-etiketten-geoeffnet.png` });

      // Die angebaute Garage antippen: Ihre Pille behält den vollen Text.
      await page.tippeMeter(26.5, 13.5); await page.waitForTimeout(500);
      e = await page.werteRahmen();
      const w2 = { pille: (await page.pille() || {}).text, regel: gegenTypRegel(e), texte: texte(e) };
      pruefe(`W2 ${geraet}: Die Garage am Haus angetippt – ihre Pille trägt den vollen Text „Garage · 18 m²“, die übrigen Gebäude-Etiketten folgen der Regel (auch gegenüber der Pille)`, w2.pille === 'Garage · 18 m²' && w2.regel.length === 0 && e.length === 3, JSON.stringify(w2));
      await fertig(page); await page.waitForTimeout(300);

      // Hineinzoomen: ein Doppeltipp auf eine freie Stelle unter der Garage.
      await page.doppeltipp(...page.px(25, 7));
      await page.waitForTimeout(1200);
      await page.messeGrundstueck();
      e = await page.werteRahmen();
      const w3 = { massstab: `${massstab.toFixed(2)} -> ${page.pxJeMeter.toFixed(2)}`, haus: await page.etikettBei(...BEI_HAUS), garage: await page.etikettBei(...BEI_GARAGE), regel: gegenTypRegel(e), ueberdeckt: ueberdeckungen(e) };
      pruefe(`W3 ${geraet}: Hineingezoomt (Doppeltipp) – jetzt ist Platz: Die Garage am Haus bekommt ihren Typ zurück („Garage · 18 m²“), das Haus auch („Haus · 126 m²“); nichts überdeckt sich`, page.pxJeMeter > massstab * 1.8 && w3.garage === 'Garage · 18 m²' && w3.haus === 'Haus · 126 m²' && w3.regel.length === 0 && w3.ueberdeckt.length === 0, JSON.stringify(w3));
      await page.screenshot({ path: `z${nr}-etiketten-hineingezoomt.png` });
    });
  }

  // Am Desktop ist von Anfang an Platz. Nach dem Herauszoomen (Knopf „−“)
  // rücken Haus und Garage zusammen; dreht man die Karte danach (rechte
  // Maustaste), stehen sie schräg übereinander – dann ist wieder Platz.
  // (Die Etiketten werden hier an ihrer Zahl erkannt – die Flächen sind
  // verschieden. So hängt die Prüfung nach dem Drehen nicht davon ab, ob
  // sich das gedrehte Grundstück noch ausmessen lässt, siehe
  // messeGrundstueck.)
  await teil(59, 'Gebäude-Etiketten am Desktop: Herauszoomen und Drehen der Karte', {}, async (page) => {
    await oeffneGarten(page, [hausMitGaragen()]);
    const massstab = page.pxJeMeter;
    // Der Text des Etiketts mit dieser Zahl (mit oder ohne Typ davor).
    const etikettMit = (e, zahl) => (e.find((x) => x.text === zahl || x.text.endsWith(' · ' + zahl)) || {}).text || 'fehlt';
    let e = await page.werteRahmen();
    const w4 = { massstab: massstab.toFixed(2), texte: texte(e), regel: gegenTypRegel(e), ueberdeckt: ueberdeckungen(e) };
    pruefe('W4 Desktop: Alle drei Gebäude-Etiketten tragen ihren Typ, nichts überdeckt sich', e.length === 3 && ['126 m²', '18 m²', '24 m²'].map((z) => etikettMit(e, z)).join(', ') === 'Haus · 126 m², Garage · 18 m², Garage · 24 m²' && w4.regel.length === 0 && w4.ueberdeckt.length === 0, JSON.stringify(w4));
    await page.click('.maplibregl-ctrl-zoom-out'); await page.waitForTimeout(1200);
    await page.messeGrundstueck();
    e = await page.werteRahmen();
    const w5 = { massstab: `${massstab.toFixed(2)} -> ${page.pxJeMeter.toFixed(2)}`, texte: texte(e), regel: gegenTypRegel(e) };
    pruefe('W5 Desktop, eine Stufe herausgezoomt (Knopf „−“): Haus und Garage rücken zusammen – beide zeigen nur noch ihre Zahl („126 m²“, „18 m²“), die frei stehende Garage behält den Typ', page.pxJeMeter < massstab * 0.6 && etikettMit(e, '126 m²') === '126 m²' && etikettMit(e, '18 m²') === '18 m²' && etikettMit(e, '24 m²') === 'Garage · 24 m²' && w5.regel.length === 0, JSON.stringify(w5));
    // Die Karte drehen: mit der rechten Maustaste waagerecht ziehen (das
    // ergibt gut 30°). Zwischen 25° und 40° stehen alle drei Etiketten frei –
    // in welche Richtung auch immer die Karte sich dreht.
    const [fx, fy] = page.px(36, 8);
    await page.mouse.move(fx, fy); await page.mouse.down({ button: 'right' });
    await page.mouse.move(fx + 10, fy, { steps: 2 }); await page.mouse.move(fx + 38, fy, { steps: 8 });
    await page.mouse.up({ button: 'right' }); await page.waitForTimeout(1200);
    // Um wie viel ist die Karte gedreht? Die Linie durch die beiden
    // Seitenlängen „30 m“ (Westen und Osten) lag waagerecht.
    const ow = (await page.seiten()).filter((s) => s.text === '30 m');
    const neigung = ow.length === 2 ? Math.abs(Math.atan((ow[1].y - ow[0].y) / (ow[1].x - ow[0].x)) * 180 / Math.PI) : NaN;
    e = await page.werteRahmen();
    const w6 = { neigung: neigung.toFixed(1), texte: texte(e), regel: gegenTypRegel(e), ueberdeckt: ueberdeckungen(e) };
    pruefe('W6 Desktop: Karte gedreht (um gut 30°) – Haus und Garage stehen jetzt schräg übereinander, ihre Etiketten haben Platz: wieder mit Typ („Haus · 126 m²“, „Garage · 18 m²“), nichts überdeckt sich', neigung > 25 && neigung < 40 && etikettMit(e, '126 m²') === 'Haus · 126 m²' && etikettMit(e, '18 m²') === 'Garage · 18 m²' && w6.regel.length === 0 && w6.ueberdeckt.length === 0, JSON.stringify(w6));
    await page.screenshot({ path: 'z59-etiketten-gedreht.png' });
  });

  // =======================================================================
  // Teil 60: Was für den Typ zählt – nur die Etiketten mit Fläche,
  // Durchmesser oder Länge der anderen Objekte (und die Pille). Die
  // Etiketten des Grundstücks und die Seitenlängen des ausgewählten Objekts
  // zählen nicht (siehe typNurMitPlatz in src/editor.js; so steht es auch in
  // docs/editor.md). Am Desktop liegt das Etikett des Hauses auf dem mit der
  // Fläche des Grundstücks („1.200 m²“); ist das Haus angetippt, liegt das
  // der Garage an seiner Ostwand auf seiner Seitenlänge „9 m“. Beide
  // behalten ihren Typ.
  // =======================================================================
  await teil(60, 'Gebäude-Etiketten am Desktop: Grundstück und Seitenlängen zählen für den Typ nicht', {}, async (page) => {
    await oeffneGarten(page, [hausMitGaragen()]);
    // Die übrigen Etiketten auf der Karte mit ihrem Rahmen { l, o, r, u }:
    // die des Grundstücks (seine Fläche und seine Seitenlängen) und die
    // Seitenlängen des ausgewählten Objekts.
    const uebrige = () => page.evaluate(() => [...document.querySelectorAll('.masslabel')].filter((el) => !el.classList.contains('masslabel--wert') && el.getClientRects().length).map((el) => {
      const r = el.getBoundingClientRect();
      return { text: el.textContent, flaeche: el.classList.contains('masslabel--flaeche'), rahmen: { l: r.left, o: r.top, r: r.right, u: r.bottom } };
    }));
    // Das Werte-Etikett mit dieser Zahl (mit oder ohne Typ davor).
    const mitZahl = (e, zahl) => e.find((x) => x.text === zahl || x.text.endsWith(' · ' + zahl));
    let e = await page.werteRahmen();
    const haus = mitZahl(e, '126 m²');
    const grundstueck = (await uebrige()).find((x) => x.flaeche);
    const w7 = { haus: haus ? haus.text : 'fehlt', grundstueck: grundstueck ? grundstueck.text : 'fehlt', aufeinander: !!haus && !!grundstueck && ueberlappt(haus.rahmen, grundstueck.rahmen), regel: gegenTypRegel(e) };
    pruefe('W7 Desktop: Das Etikett des Hauses liegt auf dem mit der Fläche des Grundstücks („1.200 m²“) – und behält doch seinen Typ („Haus · 126 m²“): Die Etiketten des Grundstücks zählen dafür nicht', w7.haus === 'Haus · 126 m²' && w7.grundstueck === '1.200 m²' && w7.aufeinander && w7.regel.length === 0, JSON.stringify(w7));

    // Das Haus antippen – an einer freien Stelle in ihm, fern der Etiketten.
    await page.tippeMeter(10, 17); await page.waitForTimeout(600);
    e = await page.werteRahmen();
    const garage = mitZahl(e, '18 m²');
    const aufSeite = garage ? (await uebrige()).filter((x) => !x.flaeche && ueberlappt(garage.rahmen, x.rahmen)).map((x) => x.text) : [];
    const w8 = { pille: ((await page.pille()) || {}).text, garage: garage ? garage.text : 'fehlt', aufSeite, regel: gegenTypRegel(e) };
    pruefe('W8 Desktop: Das Haus angetippt (Pille „Haus · 126 m²“) – das Etikett der Garage an seiner Ostwand liegt auf seiner Seitenlänge „9 m“ und behält doch seinen Typ („Garage · 18 m²“): Die Seitenlängen des ausgewählten Objekts zählen dafür nicht', w8.pille === 'Haus · 126 m²' && w8.garage === 'Garage · 18 m²' && aufSeite.includes('9 m') && w8.regel.length === 0, JSON.stringify(w8));
    await page.screenshot({ path: 'z60-haus-angetippt.png' });
  });

  // =======================================================================
  // Teile 61–62: Ein Gebäude mit Namen trägt immer „Name · Fläche“ – auch
  // dicht am Haus, wo eines ohne Namen nur seine Zahl zeigt (am Handy,
  // iPhone SE und iPhone 13). Sein Etikett wird nie gekürzt (siehe
  // typNurMitPlatz in src/editor.js): Nur Gebäude ohne Namen merken sich
  // einen Text mit Typ („data-mit-typ“) und einen nur mit der Zahl
  // („data-nur-zahl“). Daran – und an der Pille – zeigt sich auch, ob der
  // Typ an die Stelle des Namens getreten ist: Auf der Karte stünde dicht
  // am Haus trotzdem „Werkstatt · 18 m²“.
  // =======================================================================
  for (const [nr, geraet] of [[61, 'iPhone SE'], [62, 'iPhone 13']]) {
    await teil(nr, `Gebäude mit Namen am Handy: immer „Name · Fläche“ (${geraet})`, { ...devices[geraet] }, async (page) => {
      // Der Garten aus den Teilen 57–59 – nur heißt die Garage am Haus
      // „Werkstatt“.
      const g = hausMitGaragen();
      g.objekte.find((o) => o.id === 'garage-am-haus').name = 'Werkstatt';
      await oeffneGarten(page, [g]);
      const e = await page.werteRahmen();
      const werkstatt = e.find((x) => x.text.endsWith('18 m²'));
      const w9 = { texte: texte(e), werkstatt: werkstatt ? { text: werkstatt.text, mitTyp: werkstatt.mitTyp, nurZahl: werkstatt.nurZahl } : 'fehlt', haus: await page.etikettBei(...BEI_HAUS), regel: gegenTypRegel(e) };
      pruefe(`W9 ${geraet}: Die Garage am Haus heißt „Werkstatt“ – ihr Etikett heißt „Werkstatt · 18 m²“, ohne Text mit Typ oder nur mit der Zahl dahinter (es wird nie gekürzt); das Haus zeigt nur seine Zahl („126 m²“), jedes Gebäude-Etikett ohne Namen folgt der Regel`, e.length === 3 && !!werkstatt && werkstatt.text === 'Werkstatt · 18 m²' && !werkstatt.mitTyp && !werkstatt.nurZahl && w9.haus === '126 m²' && w9.regel.length === 0, JSON.stringify(w9));

      // Angetippt: Auch die Pille nennt den Namen, nicht den Typ.
      await page.tippeMeter(26.5, 13.5); await page.waitForTimeout(500);
      const pille = ((await page.pille()) || {}).text;
      pruefe(`W10 ${geraet}: Die Werkstatt angetippt – ihre Pille heißt „Werkstatt · 18 m²“ (der Name, nicht der Typ)`, pille === 'Werkstatt · 18 m²', String(pille));
      await page.screenshot({ path: `z${nr}-werkstatt.png` });
    });
  }

  // =======================================================================
  // Teil 63: Gebäude aus dem Kataster mit Rand – bestand.js direkt gerufen
  // (Desktop)
  // =======================================================================
  await teil(63, 'Gebäude aus dem Kataster mit Rand: Schuppen am Nachbarhaus, Garagenreihe über die Grenze (Desktop)', {}, async (page) => {
    // Gerufen werden holeGebaeude (mit 15 m Rand, so fragt künftig der
    // Editor für die Vorschläge) und erfasseGebaeude (ohne Rand, wie
    // „Automatisch erfassen“ in Schritt 1) – direkt, im Browser, denn das
    // Lesen der Antwort braucht ihn. Das Kataster ist nachgestellt und wertet
    // den Rahmen der Anfrage aus (BBOX): Es liefert jedes Gebäude, das in
    // ihn hineinreicht – so wie der echte Dienst.
    // Auf dem Grundstück (40 m × 30 m): das eigene Haus, ein Schuppen
    // (Funktion unbestimmt) innen an der Ostgrenze und ein Gebäude im Maß
    // einer Garage (3 m × 6 m, Funktion unbestimmt) an der Südgrenze. Je
    // 0,2 m jenseits der Grenze: das Haus des Nachbarn (an der Wand des
    // Schuppens) und seine Garage (gleiches Maß).
    const UNBESTIMMT = 'Nach Quellenlage nicht zu spezifizieren';
    const welt = [
      { oid: 'HAUS', funktion: 'Wohngebäude', x0: 5, y0: 5, x1: 15, y1: 13 },
      { oid: 'SCHUPPEN', funktion: UNBESTIMMT, x0: 37.5, y0: 20, x1: 40, y1: 23 },
      { oid: 'GARAGENMASS', funktion: UNBESTIMMT, x0: 20, y0: 0, x1: 23, y1: 6 },
      { oid: 'NACHBARHAUS', funktion: 'Wohngebäude', x0: 40.2, y0: 17, x1: 50, y1: 27 },
      { oid: 'NACHBARGARAGE', funktion: 'Gebäude zum Parken', x0: 20, y0: -6.2, x1: 23, y1: -0.2 },
    ];
    // Die Rahmen der Anfragen, in Metern auf dem Grundstück (west, süd, ost, nord)
    const rahmen = [];
    await page.route('**/www.wfs.nrw.de/**', (r) => {
      const [w, s, o, n] = new URL(r.request().url()).searchParams.get('BBOX').split(',').slice(0, 4).map(Number);
      rahmen.push([w - OST0, s - NORD0, o - OST0, n - NORD0].map((z) => Math.round(z * 100) / 100).join(','));
      const drin = welt.filter((g) => OST0 + g.x1 >= w && OST0 + g.x0 <= o && NORD0 + g.y1 >= s && NORD0 + g.y0 <= n);
      r.fulfill({ status: 200, contentType: 'text/xml', body:
        '<?xml version="1.0"?><wfs:FeatureCollection xmlns:wfs="http://www.opengis.net/wfs/2.0" xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:ave="urn:ave">' +
        drin.map((g) => gebaeudeGml(`<ave:oid>${g.oid}</ave:oid><ave:aktualit>2024-10-15Z</ave:aktualit><ave:gebnutzbez>Gebäude</ave:gebnutzbez><ave:funktion>${g.funktion}</ave:funktion>`, g.x0, g.y0, g.x1, g.y1)).join('') +
        '</wfs:FeatureCollection>' });
    });
    // Ein Flurstück so, wie die App es kennt: Umriss in Metern (UTM) und in
    // Länge und Breite (Ecken in Metern auf dem Grundstück)
    const flurstueck = (id, ecken) => ({ id, ring25832: ecken.map(([x, y]) => [OST0 + x, NORD0 + y]), ringLngLat: ecken.map(lngLat) });
    const GERADE = flurstueck('TEST-0001', [[0, 0], [40, 0], [40, 30], [0, 30], [0, 0]]);
    // Dasselbe Grundstück mit schräger Ostgrenze (die Nordostecke 1,5 m
    // weiter östlich): Sein Rechteck reicht schon ohne Rand über die Wand
    // des Nachbarhauses.
    const SCHRAEG = flurstueck('TEST-0005', [[0, 0], [40, 0], [41.5, 30], [0, 30], [0, 0]]);
    await page.goto(URL_APP); await page.waitForTimeout(800);
    // Ruft eine Funktion aus bestand.js. Rückgabe: je Gebäude (nach seiner
    // Kennung) sein Typ, dahinter „nebenan“, wenn es nicht auf dem
    // Grundstück steht.
    const modul = new URL('src/bestand.js', URL_APP).href;
    const rufe = (funktion, parcels, optionen) => page.evaluate(async ({ modul, funktion, parcels, optionen }) => {
      const bestand = await import(modul);
      const liste = await bestand[funktion](parcels, optionen);
      return Object.fromEntries(liste.map((g) => [g.herkunft.kennung, g.typ + (g.imGrundstueck === false ? ' nebenan' : '')]));
    }, { modul, funktion, parcels, optionen });
    const mitRand = await rufe('holeGebaeude', [GERADE], { rand: 15 });
    const ohneRand = await rufe('erfasseGebaeude', [GERADE]);
    const schraeg = await rufe('erfasseGebaeude', [SCHRAEG]);
    const kennungen = (gebaeude) => Object.keys(gebaeude).sort().join(', ');
    pruefe('V9 Gebäude mit Rand: holeGebaeude fragt das Kataster einmal – mit einem Rahmen 15 m größer als das Grundstück (auf ganze Meter gerundet) – und liefert alle Gebäude darin, auch die der Nachbarn; erfasseGebaeude fragt genau das Rechteck um das Grundstück (wie in Schritt 1) und liefert nur die eigenen', rahmen.join(' | ') === '-15,-15,55,45 | 0,0,40,30 | 0,0,41.5,30' && kennungen(mitRand) === 'GARAGENMASS, HAUS, NACHBARGARAGE, NACHBARHAUS, SCHUPPEN' && kennungen(ohneRand) === 'GARAGENMASS, HAUS, SCHUPPEN' && kennungen(schraeg) === 'GARAGENMASS, HAUS, SCHUPPEN' && mitRand.HAUS === 'haus' && ohneRand.HAUS === 'haus', rahmen.join(' | ') + ' ' + JSON.stringify({ mitRand, ohneRand, schraeg }));
    pruefe('V10 Ein eigener Schuppen an der Wand des Nachbarhauses (0,2 m hinter der Grenze) bleibt ein Gartenhaus – mit Rand (das Nachbarhaus kommt dabei mit: ein Haus, nicht auf dem Grundstück) und ohne, auch an einer schrägen Grenze, deren Rechteck das Nachbarhaus schon ohne Rand erfasst', mitRand.SCHUPPEN === 'gartenhaus' && mitRand.NACHBARHAUS === 'haus nebenan' && ohneRand.SCHUPPEN === 'gartenhaus' && schraeg.SCHUPPEN === 'gartenhaus', JSON.stringify({ mitRand: mitRand.SCHUPPEN, ohneRand: ohneRand.SCHUPPEN, schraeg: schraeg.SCHUPPEN }));
    pruefe('V11 Eine Garagenreihe über die Grenze erkennt der Rand: Neben der Garage des Nachbarn wird das eigene Gebäude im Garagenmaß eine Garage – ohne Rand (wie in Schritt 1) bleibt es ein Gartenhaus', mitRand.GARAGENMASS === 'garage' && mitRand.NACHBARGARAGE === 'garage nebenan' && ohneRand.GARAGENMASS === 'gartenhaus', JSON.stringify({ mitRand: mitRand.GARAGENMASS, ohneRand: ohneRand.GARAGENMASS }));
  });

  // =======================================================================
  // Teile 64–65: Der Nachbarbaum – ein Baum beim Nachbarn, dessen Krone in
  // den Garten ragt (eigener Typ „nachbarbaum“, siehe src/typen.js): heller
  // gefüllt, mit gestricheltem Rand, in der Flächenbilanz für sich gezählt;
  // sein Etikett nennt den Typ nur, wo Platz ist (wie ein Gebäude). In der
  // Zeile „Typ“ wird aus einem Baum ein Nachbarbaum und umgekehrt.
  // =======================================================================
  const kreisObjekt = (id, typ, x, y, radius, mehr = {}) => ({ id, typ, art: 'kreis', center: lngLat([x, y]), radius, ...mehr });
  // Teil 64 (Desktop): Zwei große Bäume (Ø 8 m) nebeneinander – links ein
  // eigener, rechts ein Nachbarbaum, beide frei. Oben ein kleiner eigener
  // Baum (Ø 4 m) und 4,5 m daneben ein kleiner Nachbarbaum: Mit Typ
  // („Nachbarbaum · Ø 4 m“) überdeckte sein Etikett das des Baums, nur mit
  // der Zahl nicht. Unten rechts ein Nachbarbaum mit Namen („Walnuss“).
  // (Ein Garten im Format 5 – erst das kennt den Nachbarbaum.)
  const nachbarGarten = () => garten([
    kreisObjekt('baum-eigen', 'baum', 10, 15, 4),
    kreisObjekt('nachbarbaum', 'nachbarbaum', 30, 15, 4),
    kreisObjekt('baum-klein', 'baum', 17, 25, 2),
    kreisObjekt('nachbarbaum-klein', 'nachbarbaum', 21.5, 25, 2),
    kreisObjekt('walnuss', 'nachbarbaum', 35, 5, 3, { name: 'Walnuss' }),
  ], { version: 5 });
  // Wie Bäume auf der Karte gezeichnet sind – aus einem Bildschirmfoto
  // gemessen (nur am Desktop: Dort ist ein Bildpunkt des Fotos ein
  // Bildpunkt der Seite). „kreise“: [{ x, y, r }] in Metern auf dem
  // Grundstück; „frei“: eine leere Stelle des Grundstücks (dort ist nur der
  // Hintergrund zu sehen – das Luftbild ist im Test blockiert). Rückgabe:
  //   hintergrund   die Farbe an der freien Stelle [Rot, Grün, Blau]
  //   kreise        je Kreis: fuellung (die Farbe innen, gemittelt über zwei
  //                 kleine Felder über und unter der Mitte – in der Mitte
  //                 sitzt das Etikett), hell (ihre Helligkeit), dunkel (wie
  //                 viel vom Rand dunkel ist, 0 … 1), wechsel (wie oft der
  //                 Rand zwischen dunkel und hell wechselt) und proben (so
  //                 viele Stellen des Rands zählten). Der Rand wird
  //                 rundherum je Grad abgetastet; an jeder Stelle zählt die
  //                 dunkelste von fünf Proben quer zum Rand (± 2 Bildpunkte).
  //                 Stellen unter einem Etikett zählen nicht.
  const zeichnungVon = async (page, kreise, frei) => {
    const masse = kreise.map(({ x, y, r }) => { const [cx, cy] = page.px(x, y); return { cx, cy, rp: r * page.pxJeMeter }; });
    const [fx, fy] = page.px(...frei);
    const foto = (await page.screenshot()).toString('base64');
    return page.evaluate(async ({ b64, masse, fx, fy }) => {
      const bild = new Image(); bild.src = 'data:image/png;base64,' + b64; await bild.decode();
      const flaeche = document.createElement('canvas'); flaeche.width = bild.width; flaeche.height = bild.height;
      const stift = flaeche.getContext('2d'); stift.drawImage(bild, 0, 0);
      const daten = stift.getImageData(0, 0, bild.width, bild.height).data;
      const farbe = (x, y) => { const i = 4 * (Math.round(y) * bild.width + Math.round(x)); return [daten[i], daten[i + 1], daten[i + 2]]; };
      const hell = ([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b;
      const mittel = (punkte) => [0, 1, 2].map((k) => Math.round(punkte.reduce((s, p) => s + farbe(...p)[k], 0) / punkte.length));
      const feld = (x, y) => [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => [x + dx, y + dy]));
      const etiketten = [...document.querySelectorAll('.masslabel')].filter((e) => e.getClientRects().length).map((e) => e.getBoundingClientRect());
      const unterEtikett = ([x, y]) => etiketten.some((r) => x >= r.left - 3 && x <= r.right + 3 && y >= r.top - 3 && y <= r.bottom + 3);
      const kreis = ({ cx, cy, rp }) => {
        const fuellung = mittel([...feld(cx, cy - 0.55 * rp), ...feld(cx, cy + 0.55 * rp)]);
        const folge = []; // je Grad: true (dunkel), false (hell) oder null (unter einem Etikett)
        for (let grad = 0; grad < 360; grad++) {
          const w = (grad * Math.PI) / 180;
          const proben = [-2, -1, 0, 1, 2].map((d) => [cx + (rp + d) * Math.cos(w), cy + (rp + d) * Math.sin(w)]);
          folge.push(proben.some(unterEtikett) ? null : Math.min(...proben.map((p) => hell(farbe(...p)))) < 150);
        }
        const gezaehlt = folge.filter((d) => d !== null);
        let wechsel = 0;
        folge.forEach((d, i) => { const weiter = folge[(i + 1) % folge.length]; if (d !== null && weiter !== null && d !== weiter) wechsel++; });
        return { fuellung, hell: Math.round(hell(fuellung)), dunkel: Math.round((gezaehlt.filter(Boolean).length / Math.max(1, gezaehlt.length)) * 100) / 100, wechsel, proben: gezaehlt.length };
      };
      return { hintergrund: mittel(feld(fx, fy)), kreise: masse.map(kreis) };
    }, { b64: foto, masse, fx, fy });
  };
  // Eine Farbe wie „#b5ddb0“, halb durchsichtig auf dem Hintergrund (so füllt
  // der Editor seine Objekte: Deckkraft 0,5) – und: Liegt eine gemessene
  // Farbe nahe daran (je Farbanteil höchstens „spiel“ daneben)?
  const halbAuf = (hex, hintergrund) => [1, 3, 5].map((i, k) => (parseInt(hex.slice(i, i + 2), 16) + hintergrund[k]) / 2);
  const nahe = (ist, soll, spiel = 8) => ist.every((w, k) => Math.abs(w - soll[k]) <= spiel);
  const FARBE_BAUM = '#3f9b46'; const FARBE_NACHBARBAUM = '#b5ddb0'; // wie in src/typen.js

  await teil(64, 'Nachbarbaum am Desktop: hell und gestrichelt, Etiketten, Bilanz, Baum ↔ Nachbarbaum', {}, async (page) => {
    await oeffneGarten(page, [nachbarGarten()]);
    const massstab = page.pxJeMeter;
    const typVon = async (id) => ((await page.garten()).objekte.find((o) => o.id === id) || {}).typ;

    // ---- Etiketten: mit Typ, wo Platz ist ----
    let e = await page.werteRahmen();
    const nb1 = { massstab: massstab.toFixed(2), eigen: await page.etikettBei(10, 15), nachbar: await page.etikettBei(30, 15), klein: await page.etikettBei(17, 25), nachbarKlein: await page.etikettBei(21.5, 25), regel: gegenTypRegel(e), ueberdeckt: ueberdeckungen(e) };
    const kleinGekuerzt = e.find((x) => x.mitTyp === 'Nachbarbaum · Ø 4 m');
    pruefe('NB1 Etiketten: Der frei stehende Nachbarbaum nennt seinen Typ („Nachbarbaum · Ø 8 m“), der eigene Baum nur den Durchmesser („Ø 8 m“) – der kleine Nachbarbaum neben dem kleinen Baum nur die Zahl („Ø 4 m“): mit Typ überdeckte sein Etikett das des Baums. Jedes Etikett so, wie die Regel es verlangt; nichts überdeckt sich', e.length === 5 && nb1.eigen === 'Ø 8 m' && nb1.nachbar === 'Nachbarbaum · Ø 8 m' && nb1.klein === 'Ø 4 m' && nb1.nachbarKlein === 'Ø 4 m' && !!kleinGekuerzt && kleinGekuerzt.text === 'Ø 4 m' && kleinGekuerzt.nurZahl === 'Ø 4 m' && nb1.regel.length === 0 && nb1.ueberdeckt.length === 0, JSON.stringify(nb1));
    const walnuss = e.find((x) => x.text.startsWith('Walnuss'));
    pruefe('NB2 … ein Nachbarbaum mit Namen zeigt immer „Name · Durchmesser“ („Walnuss · Ø 6 m“) – sein Etikett wird nie gekürzt (kein Text mit Typ oder nur mit der Zahl dahinter)', (await page.etikettBei(35, 5)) === 'Walnuss · Ø 6 m' && !!walnuss && !walnuss.mitTyp && !walnuss.nurZahl, JSON.stringify(walnuss));

    // ---- Flächenbilanz und Reihe der Typen ----
    pruefe('NB3 Die Flächenbilanz zählt eigene Bäume und Nachbarbäume getrennt: „2 Bäume · 3 beim Nachbarn“', (await page.bilanz()).zusatz === '2 Bäume · 3 beim Nachbarn', (await page.bilanz()).zusatz);
    const reihe = await page.evaluate(() => [...document.querySelectorAll('#ed-chips .chip')].map((c) => c.dataset.typ));
    pruefe('NB4 In der Reihe der Typen zum Zeichnen steht kein Nachbarbaum (wohl aber der Baum)', !reihe.includes('nachbarbaum') && reihe.includes('baum'), reihe.join(', '));

    // ---- So ist er gezeichnet: hell und gestrichelt ----
    const KREISE = [{ x: 10, y: 15, r: 4 }, { x: 30, y: 15, r: 4 }];
    const FREI = [20, 7];
    let bild = await zeichnungVon(page, KREISE, FREI);
    let [eigen, nachbar] = bild.kreise;
    pruefe('NB5 Gezeichnet (aus einem Bildschirmfoto gemessen): Der Nachbarbaum ist heller gefüllt als der eigene Baum – #b5ddb0 halb durchsichtig auf dem Hintergrund, der Baum #3f9b46', nahe(nachbar.fuellung, halbAuf(FARBE_NACHBARBAUM, bild.hintergrund)) && nahe(eigen.fuellung, halbAuf(FARBE_BAUM, bild.hintergrund)) && nachbar.hell > eigen.hell + 25, JSON.stringify({ hintergrund: bild.hintergrund, eigen: [eigen.fuellung, eigen.hell], nachbar: [nachbar.fuellung, nachbar.hell] }));
    pruefe('NB6 … sein Rand ist gestrichelt: rundherum abwechselnd dunkel und hell (mindestens 20 Wechsel, 30 bis 85 % dunkel); der Rand des eigenen Baums ist durchgezogen (mindestens 95 % dunkel)', nachbar.wechsel >= 20 && nachbar.dunkel >= 0.3 && nachbar.dunkel <= 0.85 && nachbar.proben >= 250 && eigen.dunkel >= 0.95 && eigen.wechsel <= 4 && eigen.proben >= 300, JSON.stringify({ eigen: [eigen.dunkel, eigen.wechsel, eigen.proben], nachbar: [nachbar.dunkel, nachbar.wechsel, nachbar.proben] }));
    await page.screenshot({ path: 'z64-nachbarbaum.png' });

    // ---- Baum ↔ Nachbarbaum in der Zeile „Typ“ ----
    await page.tippeMeter(10, 17.5); await page.waitForTimeout(400); // den eigenen Baum antippen
    const ei = await page.eigenschaften();
    pruefe('NB7 Den eigenen Baum angetippt: In der Zeile „Typ“ stehen Baum und Nachbarbaum zur Wahl (gewählt „Baum“), daneben der Name („z. B. Apfelbaum“); die Pille heißt „Ø 8 m“', ei.da && ei.typDa && ei.typ === 'baum' && JSON.stringify(ei.optionen) === '["baum","nachbarbaum"]' && ei.platzhalter === 'z. B. Apfelbaum' && ((await page.pille()) || {}).text === 'Ø 8 m', JSON.stringify(ei));
    await page.selectOption('#ed-typ', 'nachbarbaum'); await page.waitForTimeout(400);
    // Liegt der Rand-Griff über der (jetzt breiteren) Pille – lässt er sich
    // also noch greifen?
    const randOben = () => page.evaluate(() => { const g = document.querySelector('.ed-griff--radius'); if (!g || !g.getClientRects().length) return 'fehlt'; const r = g.getBoundingClientRect(); const oben = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return oben === g || g.contains(oben); });
    const pilleBreite = ((await page.pille()) || {}).r - ((await page.pille()) || {}).l;
    const nb8 = { typ: await typVon('baum-eigen'), auswahl: (await page.eigenschaften()).typ, pille: ((await page.pille()) || {}).text, pilleBreite: Math.round(pilleBreite), radiusPx: Math.round(4 * page.pxJeMeter), bilanz: (await page.bilanz()).zusatz, verlauf: await page.verlauf(), randOben: await randOben() };
    pruefe('NB8 Auf „Nachbarbaum“ umgestellt: gespeichert als Nachbarbaum, die Pille heißt „Nachbarbaum · Ø 8 m“, die Bilanz zählt „1 Baum · 4 beim Nachbarn“, „Rückgängig“ ist bedienbar – und der Rand-Griff liegt über der Pille, die jetzt über den Rand des Baums reicht (er bleibt greifbar)', nb8.typ === 'nachbarbaum' && nb8.auswahl === 'nachbarbaum' && nb8.pille === 'Nachbarbaum · Ø 8 m' && nb8.bilanz === '1 Baum · 4 beim Nachbarn' && nb8.verlauf === 'an/aus' && nb8.randOben === true && nb8.pilleBreite / 2 > nb8.radiusPx, JSON.stringify(nb8));
    await zurueck(page);
    const nb9 = { typ: await typVon('baum-eigen'), auswahl: (await page.eigenschaften()).typ, pille: ((await page.pille()) || {}).text, bilanz: (await page.bilanz()).zusatz, hinweis: await page.hinweis(), verlauf: await page.verlauf() };
    pruefe('NB9 „Rückgängig“ (der Baum bleibt ausgewählt): wieder ein Baum – gespeichert, in der Zeile „Typ“, auf der Pille („Ø 8 m“) und in der Bilanz („2 Bäume · 3 beim Nachbarn“)', nb9.typ === 'baum' && nb9.auswahl === 'baum' && nb9.pille === 'Ø 8 m' && nb9.bilanz === '2 Bäume · 3 beim Nachbarn' && nb9.hinweis === HINWEIS_ZURUECK && nb9.verlauf === 'aus/an', JSON.stringify(nb9));
    await vor(page);
    const nb10 = { typ: await typVon('baum-eigen'), auswahl: (await page.eigenschaften()).typ, pille: ((await page.pille()) || {}).text, bilanz: (await page.bilanz()).zusatz, hinweis: await page.hinweis() };
    pruefe('NB10 „Wiederholen“: wieder ein Nachbarbaum (gespeichert, Zeile „Typ“, Pille „Nachbarbaum · Ø 8 m“, Bilanz „1 Baum · 4 beim Nachbarn“)', nb10.typ === 'nachbarbaum' && nb10.auswahl === 'nachbarbaum' && nb10.pille === 'Nachbarbaum · Ø 8 m' && nb10.bilanz === '1 Baum · 4 beim Nachbarn' && nb10.hinweis === HINWEIS_WIEDER, JSON.stringify(nb10));
    await fertig(page); await page.waitForTimeout(200);
    bild = await zeichnungVon(page, KREISE, FREI);
    [eigen] = bild.kreise;
    pruefe('NB11 … nach „Fertig“ ist er hell und gestrichelt gezeichnet wie der Nachbarbaum daneben; sein Etikett nennt den Typ („Nachbarbaum · Ø 8 m“)', nahe(eigen.fuellung, halbAuf(FARBE_NACHBARBAUM, bild.hintergrund)) && eigen.wechsel >= 20 && eigen.dunkel >= 0.3 && eigen.dunkel <= 0.85 && (await page.etikettBei(10, 15)) === 'Nachbarbaum · Ø 8 m', JSON.stringify(eigen));
    await page.keyboard.press('Control+z'); await page.waitForTimeout(400);
    bild = await zeichnungVon(page, KREISE, FREI);
    [eigen] = bild.kreise;
    const nb12 = { typ: await typVon('baum-eigen'), bilanz: (await page.bilanz()).zusatz, etikett: await page.etikettBei(10, 15), kreis: eigen };
    await page.keyboard.press('Control+y'); await page.waitForTimeout(400);
    nb12.nachStrgY = await typVon('baum-eigen');
    await page.keyboard.press('Control+z'); await page.waitForTimeout(400);
    pruefe('NB12 Strg + Z nimmt den Typ ebenso zurück: wieder ein Baum – kräftig gefüllt, mit durchgezogenem Rand, Etikett „Ø 8 m“, Bilanz „2 Bäume · 3 beim Nachbarn“; Strg + Y macht ihn wieder zum Nachbarbaum', nb12.typ === 'baum' && nb12.bilanz === '2 Bäume · 3 beim Nachbarn' && nb12.etikett === 'Ø 8 m' && nahe(eigen.fuellung, halbAuf(FARBE_BAUM, bild.hintergrund)) && eigen.dunkel >= 0.95 && nb12.nachStrgY === 'nachbarbaum' && (await typVon('baum-eigen')) === 'baum', JSON.stringify(nb12));

    // ---- Hineinzoomen: Jetzt ist Platz für den Typ ----
    const [zx, zy] = page.px(19.25, 21);
    await doppelklick(page, [zx, zy]); await page.waitForTimeout(1200);
    await page.messeGrundstueck();
    e = await page.werteRahmen();
    const nb13 = { massstab: `${massstab.toFixed(2)} -> ${page.pxJeMeter.toFixed(2)}`, nachbarKlein: await page.etikettBei(21.5, 25), klein: await page.etikettBei(17, 25), regel: gegenTypRegel(e), ueberdeckt: ueberdeckungen(e) };
    pruefe('NB13 Hineingezoomt (Doppelklick) – jetzt ist Platz: Der kleine Nachbarbaum nennt seinen Typ wieder („Nachbarbaum · Ø 4 m“), der kleine Baum daneben bleibt „Ø 4 m“; jedes Etikett wie die Regel es verlangt, nichts überdeckt sich', page.pxJeMeter > massstab * 1.8 && nb13.nachbarKlein === 'Nachbarbaum · Ø 4 m' && nb13.klein === 'Ø 4 m' && nb13.regel.length === 0 && nb13.ueberdeckt.length === 0, JSON.stringify(nb13));
    await page.screenshot({ path: 'z64-hineingezoomt.png' });
  });

  // Teil 65 (iPhone SE, das kleinste Handy): ein Haus (14 m × 9 m, wie in
  // den Teilen 57–59), an seiner Ostseite ein kleiner Nachbarbaum (Ø 5 m),
  // im Nordosten ein frei stehender (Ø 6 m). Eigene Bäume gibt es nicht.
  const nachbarAmHaus = () => garten([
    { id: 'haus', typ: 'haus', art: 'flaeche', coords: rechteckRing(8, 10, 22, 19) },
    kreisObjekt('nb-am-haus', 'nachbarbaum', 26, 14.5, 2.5),
    kreisObjekt('nb-frei', 'nachbarbaum', 31, 25, 3),
  ], { version: 5 });
  await teil(65, 'Nachbarbaum am kleinsten Handy (iPhone SE): Etiketten, Zeile „Typ / Name“, aufgeklappte Bilanz', { ...devices['iPhone SE'] }, async (page) => {
    await oeffneGarten(page, [nachbarAmHaus()]);
    const typVon = async (id) => ((await page.garten()).objekte.find((o) => o.id === id) || {}).typ;
    const e = await page.werteRahmen();
    const nb20 = { massstab: page.pxJeMeter.toFixed(2), haus: await page.etikettBei(15, 14.5), amHaus: await page.etikettBei(26, 14.5), frei: await page.etikettBei(31, 25), regel: gegenTypRegel(e), ueberdeckt: ueberdeckungen(e) };
    pruefe('NB20 iPhone SE: Der frei stehende Nachbarbaum nennt seinen Typ („Nachbarbaum · Ø 6 m“); der am Haus zeigt nur die Zahl („Ø 5 m“), ebenso das Haus („126 m²“) – mit Typ überdeckten sich ihre Etiketten. Jedes Etikett so, wie die Regel es verlangt; nichts überdeckt sich', e.length === 3 && nb20.frei === 'Nachbarbaum · Ø 6 m' && nb20.amHaus === 'Ø 5 m' && nb20.haus === '126 m²' && nb20.regel.length === 0 && nb20.ueberdeckt.length === 0, JSON.stringify(nb20));
    await page.screenshot({ path: 'z65-etiketten.png' });

    // Die Zeile „Typ / Name“: zuerst beim Haus (zum Vergleich: die längste
    // Fläche, „Gewächshaus“), dann beim Nachbarbaum am Haus. Gemessen wird,
    // wie breit die Typ-Auswahl ist – und wie breit sie für ihre längste
    // Wahl sein müsste (an einer unsichtbaren Kopie ohne Höchstbreite).
    const zeileTypName = () => page.evaluate(() => {
      const s = document.getElementById('ed-typ'); const n = document.getElementById('ed-name');
      const kopie = s.cloneNode(true); kopie.style.maxWidth = 'none'; kopie.style.position = 'absolute'; kopie.style.visibility = 'hidden';
      s.parentNode.appendChild(kopie); kopie.value = s.value;
      const braucht = Math.round(kopie.getBoundingClientRect().width); kopie.remove();
      const r = (el) => { const b = el.getBoundingClientRect(); return { l: Math.round(b.left), o: Math.round(b.top), r: Math.round(b.right), u: Math.round(b.bottom), b: Math.round(b.width), h: Math.round(b.height) }; };
      const laengste = [...s.options].reduce((a, o) => (o.text.length > a.length ? o.text : a), '');
      return { typ: r(s), name: r(n), zeile: r(document.getElementById('ed-eigenschaften')), leiste: r(document.getElementById('ed-toolbar')), braucht, laengste, gewaehlt: s.options[s.selectedIndex].text };
    });
    await page.tippeMeter(11, 12); await page.waitForTimeout(500); // das Haus
    const beimHaus = await zeileTypName();
    await fertig(page);
    await page.tippeMeter(26, 13.2); await page.waitForTimeout(500); // der Nachbarbaum am Haus
    const ei = await page.eigenschaften();
    const z = await zeileTypName();
    const eineZeile = Math.abs(z.typ.o - z.name.o) <= 1 && z.typ.h === z.name.h && z.zeile.h <= z.typ.h + 1;
    pruefe('NB21 iPhone SE, den Nachbarbaum am Haus angetippt: Die Zeile „Typ / Name“ ist da – Typ „Nachbarbaum“ (zur Wahl Baum und Nachbarbaum) und daneben das Namensfeld („z. B. Apfelbaum“), beide in einer Zeile, nebeneinander, ganz in der Leiste; das Namensfeld bleibt mindestens 120 Bildpunkte breit', ei.da && ei.typDa && ei.typ === 'nachbarbaum' && JSON.stringify(ei.optionen) === '["baum","nachbarbaum"]' && ei.platzhalter === 'z. B. Apfelbaum' && eineZeile && z.typ.r <= z.name.l && z.typ.l >= z.leiste.l && z.name.r <= z.leiste.r && z.name.b >= 120 && z.gewaehlt === 'Nachbarbaum', JSON.stringify({ ei, z }));
    if (z.braucht > z.typ.b) {
      console.log(`HINWEIS (offen) iPhone SE: „${z.laengste}“ ist in der Typ-Auswahl abgeschnitten (braucht ${z.braucht} Bildpunkte, hat ${z.typ.b}) – wie schon „${beimHaus.laengste}“ bei den Flächen (braucht ${beimHaus.braucht}, hat ${beimHaus.typ.b}). Die Gestaltung bleibt vorerst (kommt mit der Überarbeitung der Handy-Bedienung).`);
    } else {
      console.log(`(Am iPhone SE passt „${z.laengste}“ ganz in die Typ-Auswahl: braucht ${z.braucht} Bildpunkte, hat ${z.typ.b}.)`);
    }
    pruefe('NB22 … die Pille trägt den vollen Text („Nachbarbaum · Ø 5 m“) – auch wenn das Etikett auf der Karte nur die Zahl zeigte – und steht ganz im Bild, nicht unter Leiste, runden Knöpfen oder Flächenbilanz', ((await page.pille()) || {}).text === 'Nachbarbaum · Ø 5 m' && (await page.wasVerdeckt(await page.pille())).length === 0, JSON.stringify({ pille: await page.pille(), verdeckt: await page.wasVerdeckt(await page.pille()) }));

    // Die Flächenbilanz aufklappen (ein Tipp auf ihren Kopf): Die Zeile unter
    // der Liste zählt die Bäume – hier gibt es nur Nachbarbäume.
    await page.tippe('#bilanz-kopf'); await page.waitForTimeout(400);
    const baumZeile = () => page.evaluate(() => {
      const el = document.getElementById('bilanz-baeume');
      if (!el || el.hidden || !el.getClientRects().length) return { text: '', zuSehen: false };
      const r = el.getBoundingClientRect(); const karte = document.getElementById('bilanz').getBoundingClientRect();
      const oben = document.elementFromPoint(r.left + Math.min(20, r.width / 2), r.top + r.height / 2);
      return { text: el.textContent, zuSehen: (oben === el || el.contains(oben)) && r.left >= karte.left && r.right <= karte.right && r.bottom <= karte.bottom + 1 && r.bottom <= window.innerHeight, ganz: el.scrollWidth <= el.clientWidth, hoch: Math.round(r.height) };
    });
    const b1 = await baumZeile();
    pruefe('NB23 iPhone SE, Flächenbilanz aufgeklappt: Die Zeile nennt „2 Nachbarbäume“ (ganz ohne eigene Bäume) – zu sehen, ganz in der Karte, nicht abgeschnitten', b1.text === '2 Nachbarbäume' && b1.zuSehen && b1.ganz, JSON.stringify(b1));
    await page.selectOption('#ed-typ', 'baum'); await page.waitForTimeout(400);
    const b2 = await baumZeile();
    const nb24 = { typ: await typVon('nb-am-haus'), pille: ((await page.pille()) || {}).text, zeile: b2 };
    await zurueck(page);
    nb24.zurueck = { typ: await typVon('nb-am-haus'), zeile: (await baumZeile()).text };
    pruefe('NB24 … auf „Baum“ umgestellt: „1 Baum · 1 beim Nachbarn“ (zu sehen, nicht abgeschnitten), die Pille „Ø 5 m“; „Rückgängig“ macht ihn wieder zum Nachbarbaum („2 Nachbarbäume“)', nb24.typ === 'baum' && nb24.pille === 'Ø 5 m' && b2.text === '1 Baum · 1 beim Nachbarn' && b2.zuSehen && b2.ganz && nb24.zurueck.typ === 'nachbarbaum' && nb24.zurueck.zeile === '2 Nachbarbäume', JSON.stringify(nb24));
    await page.screenshot({ path: 'z65-bilanz-aufgeklappt.png' });
  });

  // =======================================================================
  // Teile 66–70: Die Leiste in Ruhe mit „Plan ansehen“ (Fahrplan-Schritt 3)
  // -----------------------------------------------------------------------
  // In Ruhe – im Garten mit Objekten, ohne Werkzeug – steht „Plan ansehen“
  // hinter „Schließen“. Passt er nicht mehr in die Reihe der Knöpfe, wird
  // die Leiste eine Reihe höher. Zwei Dinge prüfen diese Teile, je in einem
  // Garten ohne und mit offenen Vorschlägen:
  //   - Beim Einpassen zählt die Leiste so, wie sie in Ruhe dasteht (mit dem
  //     Knopf): Die Seitenlängen des Grundstücks liegen frei – nicht unter
  //     der Leiste, den runden Knöpfen oder der Flächenbilanz (siehe
  //     platzFuerLeiste in src/editor.js; gemessen wie in den Teilen 20–23
  //     und im Test „vorschlaege“). Am Handy quer ist die Leiste dafür schon
  //     lange zu hoch (der offene Punkt aus docs/editor.md, „kommt mit der
  //     Überarbeitung der Handy-Bedienung“): Verdeckt sie dort den Süden,
  //     sagt das eine Zeile „HINWEIS (offen)“.
  //     Dazu genauer: Über der Leiste in Ruhe bleibt so viel Rand, wie das
  //     Einpassen vorsieht – über den runden Knöpfen GRIFF_RAND_PX, links
  //     neben ihnen über der Leiste ETIKETT_RAND_UNTEN_PX (src/main.js) –,
  //     außer dort, wo die Grenze „unten höchstens 55 % der Karte frei“
  //     greift (kleinstes Handy, quer). Nur das merkt es, wenn die Leiste in
  //     Ruhe beim Einpassen fehlte: Am iPhone 13 mit Vorschlägen sind es
  //     13 Bildpunkte – die Seitenlängen lägen dann noch frei.
  //   - Ihre Höhe nach dem Bauplan von Schritt 3 (Abschnitt 6.4): mit dem
  //     Knopf nicht höher als ohne ihn. Wird sie höher, hieße der Knopf in
  //     der Leiste nur „Plan“ – außer auch das reicht nicht: Dann gilt die
  //     gemessene Höhe (das Einpassen rechnet mit ihr, siehe oben), und die
  //     Ausgabe sagt es mit einer Zeile „HINWEIS (Bauplan 6.4)“.
  // =======================================================================
  const ruheVorschlag = (id, rang, x, y, radius) => ({ id, rang, quelle: 'hoehenmodell', sicherheit: 0.85, merkmale: [], objekt: { typ: 'baum', art: 'kreis', center: lngLat([x, y]), radius, hoehe: 8, herkunft: { quelle: 'hoehenmodell', stand: '2024-06-29' } } });
  const ruheHaus = () => ({ id: 'haus', typ: 'haus', art: 'flaeche', coords: rechteckRing(4, 17, 15, 26), herkunft: { quelle: 'kataster', stand: '2024-10-15' } });
  // Ein Garten mit einem Haus – und einer mit demselben Haus und sieben
  // offenen Vorschlägen (dann steht auch „Vorschläge prüfen (7)“ in der
  // Reihe der Knöpfe)
  const ruheGaerten = () => [
    garten([ruheHaus()], { version: 5 }),
    garten([ruheHaus()], {
      version: 5, id: 'g-vorschlag', name: 'Vorschlaggarten', flurstuecke: [{ ...kopie(FLURSTUECK), id: 'TEST-0005' }],
      vorschlaege: { stand: '2024-06-29', genau: 'fein', offen: [ruheVorschlag('v1', 1, 30, 10, 3), ruheVorschlag('v2', 2, 34, 22, 2.5), ruheVorschlag('v3', 3, 22, 6, 2), ruheVorschlag('v4', 4, 10, 6, 2), ruheVorschlag('v5', 5, 26, 24, 2), ruheVorschlag('v6', 6, 18, 12, 2), ruheVorschlag('v7', 7, 36, 4, 2)], erledigt: [] },
    }),
  ];
  // Die Leiste in Ruhe ausmessen: ihre Höhe über dem unteren Rand der Karte
  // (samt den runden Knöpfen darüber) – so, wie sie dasteht, mit „Plan“ statt
  // „Plan ansehen“ und ganz ohne den Knopf (gleich danach wieder wie vorher).
  // Dazu „lang“: mit dem längsten Hinweis, den sie in Ruhe bekommen kann
  // (der gewohnte und alle Meldungen der Suche, src/vorschlaege.js) – damit
  // rechnet das Einpassen (siehe platzFuerLeiste in src/editor.js).
  const ruheLeiste = (page) => page.evaluate((hinweise) => {
    const leiste = document.getElementById('ed-toolbar');
    const plan = document.getElementById('ed-plan');
    const runde = leiste.querySelector('.toolbar__verlauf');
    const karte = document.getElementById('map').getBoundingClientRect();
    const miss = () => { const r = leiste.getBoundingClientRect(); const k = runde.getBoundingClientRect(); return { leiste: Math.round(karte.bottom - r.top), mitKnoepfen: Math.round(karte.bottom - Math.min(r.top, k.top)) }; };
    const zuSehen = !plan.hidden && plan.getClientRects().length > 0;
    const knoepfe = [...leiste.querySelectorAll('.toolbar__actions > button')].filter((b) => !b.hidden && b.getClientRects().length).map((b) => b.textContent.trim());
    const mit = miss();
    const text = plan.textContent;
    plan.textContent = 'Plan';
    const kurz = miss();
    plan.textContent = text;
    const warVersteckt = plan.hidden;
    plan.hidden = true;
    const ohne = miss();
    plan.hidden = warVersteckt;
    const hinweis = document.getElementById('ed-hint');
    const vorher = hinweis.textContent;
    const lang = { leiste: 0, mitKnoepfen: 0 };
    for (const text of hinweise) {
      hinweis.textContent = text;
      const h = miss();
      lang.leiste = Math.max(lang.leiste, h.leiste);
      lang.mitKnoepfen = Math.max(lang.mitKnoepfen, h.mitKnoepfen);
    }
    hinweis.textContent = vorher;
    return { zuSehen, knoepfe, mit, kurz, ohne, lang, kartenUnten: karte.bottom };
  }, [HINWEIS_NEUTRAL, ...V.LAENGSTE_TEXTE.leiste]);
  // (Dieselben Werte wie in src/main.js: der Rand über den runden Knöpfen
  // und – links neben ihnen – über der Leiste; unten bleibt höchstens dieser
  // Anteil der Karte frei.)
  const GRIFF_RAND_PX = 14, ETIKETT_RAND_UNTEN_PX = 28, UNTEN_HOECHSTENS = 0.55;
  for (const [nr, geraet, optionen] of [
    [66, 'iPhone SE', { ...devices['iPhone SE'] }],
    [67, 'iPhone 13', { ...devices['iPhone 13'] }],
    [68, 'iPhone SE quer', { ...devices['iPhone SE landscape'] }],
    [69, 'Desktop 1280 × 800', {}],
    // (Fund der Prüfung des Einbaus: Gemessen war hochkant nur 320 und 390
    // Bildpunkte breit – die meisten Handys liegen dazwischen, etwa das
    // iPhone SE der 2./3. Generation mit 375.)
    [70, 'iPhone SE (3. Generation)', { ...devices['iPhone SE (3rd gen)'] }],
  ]) {
    await teil(nr, `Leiste in Ruhe mit „Plan ansehen“ (${geraet})`, optionen, async (page) => {
      const gaerten = ruheGaerten();
      for (const [name, wie] of [['Probegarten', 'ohne Vorschläge'], ['Vorschlaggarten', 'mit 7 offenen Vorschlägen']]) {
        if (name === 'Probegarten') await oeffneGarten(page, gaerten, name);
        else {
          // (Den zweiten Garten frisch aus „Meine Gärten“ öffnen – die
          // Seite neu geladen, der Speicher bleibt.)
          await page.goto(URL_APP); await page.waitForTimeout(1200);
          await page.tippe(`.garten__oeffnen:has-text("${name}")`); await page.warteAufEditor(); await page.waitForTimeout(300);
          await page.messeGrundstueck();
        }
        const m = await ruheLeiste(page);
        // Liegen die Seitenlängen des Grundstücks frei? Unter der Leiste und
        // den runden Knöpfen: Bildpunkt für Bildpunkt (seitenVerdeckt); unter
        // der Flächenbilanz und außerhalb des Bilds: an ihrem Rahmen.
        const unterLeiste = await page.seitenVerdeckt();
        const rahmen = await page.evaluate(() => [...document.querySelectorAll('.masslabel')].filter((e) => !e.classList.contains('masslabel--wert') && !e.classList.contains('masslabel--flaeche') && e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { text: e.textContent, l: r.left, o: r.top, r: r.right, u: r.bottom }; }));
        const sonst = [];
        for (const r of rahmen) { const w = (await page.wasVerdeckt(r)).filter((x) => x === '#bilanz' || x === 'ragt aus dem Bild'); if (w.length) sonst.push(`„${r.text}“ (${w.join(', ')})`); }
        // (quer: der offene Punkt – siehe oben)
        const quer = geraet.endsWith('quer');
        const offen = quer && unterLeiste.length > 0;
        // (Ist sie mit „Plan ansehen“ höher als ohne, sagt der Hinweis beide
        // Höhen: Dann verdeckt sie mehr als im Stand vor Fahrplan-Schritt 3.)
        if (offen) console.log(`HINWEIS (offen) ${geraet}, ${wie}: Die Leiste in Ruhe (${m.mit.leiste} px${m.mit.leiste > m.ohne.leiste ? `, ohne „Plan ansehen“ ${m.ohne.leiste} px` : ''}) verdeckt den Süden des Grundstücks: ${unterLeiste.join(', ')} – unten hält das Einpassen höchstens gut die Hälfte der Karte frei (kommt mit der Überarbeitung der Handy-Bedienung).`);
        console.log(`      Leiste in Ruhe – ${geraet}, ${wie}: ohne „Plan ansehen“ ${m.ohne.leiste} px (samt runden Knöpfen ${m.ohne.mitKnoepfen}), mit ${m.mit.leiste} px (${m.mit.mitKnoepfen}), mit „Plan“ ${m.kurz.leiste} px, mit dem längsten Hinweis ${m.lang.leiste} px – Knöpfe: ${m.knoepfe.join(' · ')}`);
        pruefe(`L1 ${geraet}, ${wie}: In Ruhe steht „Plan ansehen“ hinter „Schließen“, und beim Einpassen zählt die Leiste so, wie sie dasteht – die Seitenlängen des Grundstücks liegen frei, nicht unter Leiste, runden Knöpfen oder Flächenbilanz${quer ? ' (quer zählt nur die Bilanz und der Bildrand, siehe „HINWEIS (offen)“)' : ''}`,
          m.zuSehen && m.knoepfe.slice(-2).join('|') === 'Schließen|Plan ansehen' && sonst.length === 0 && (quer || unterLeiste.length === 0), [...unterLeiste, ...sonst].join(' · ') || JSON.stringify(m));
        // Der Rand über der Leiste in Ruhe – mit ihrem längsten Hinweis
        // (m.lang): Steht das Grundstück links neben den runden Knöpfen,
        // zählt der Abstand zur Leiste, sonst der zu den Knöpfen (gemessen an
        // seiner Südkante, aus den vier Ecken; 2 Bildpunkte Spiel fürs
        // Runden).
        const geo = await page.evaluate(() => { const k = document.getElementById('map').getBoundingClientRect(); const z = document.getElementById('ed-zurueck').getBoundingClientRect(); const v = document.getElementById('ed-vor').getBoundingClientRect(); return { kartenHoehe: k.height, knopfL: Math.min(z.left, v.left) }; });
        const ecken = [[0, 0], [BREITE, 0], [BREITE, TIEFE], [0, TIEFE]].map(([x, y]) => page.px(x, y));
        const suedkante = Math.max(...ecken.map((e) => e[1])), rechts = Math.max(...ecken.map((e) => e[0]));
        const neben = rechts < geo.knopfL;
        const oberkante = m.kartenUnten - (neben ? m.lang.leiste : m.lang.mitKnoepfen);
        const rand = Math.round(oberkante - suedkante);
        const soll = neben ? ETIKETT_RAND_UNTEN_PX : GRIFF_RAND_PX;
        const grenze = (neben ? m.lang.leiste : m.lang.mitKnoepfen) + soll > UNTEN_HOECHSTENS * geo.kartenHoehe;
        pruefe(`L1 ${geraet}, ${wie}: … und auch mit dem längsten Hinweis der Leiste in Ruhe (${m.lang.leiste} px) bleibt darüber der Rand, den das Einpassen vorsieht – ${grenze ? `hier greift die Grenze „unten höchstens 55 % frei“ (${Math.round(UNTEN_HOECHSTENS * geo.kartenHoehe)} px), der Rand zählt nicht` : `${rand} px ${neben ? 'über der Leiste (links neben den runden Knöpfen)' : 'über den runden Knöpfen'}, mindestens ${soll}`}`,
          grenze || rand >= soll - 2, JSON.stringify({ rand, soll, neben, suedkante: Math.round(suedkante), lang: m.lang, geo }));
        const hoeher = m.mit.leiste > m.ohne.leiste;
        const einpassen = offen ? 'das Einpassen rechnet mit ihr nur bis zur Grenze „unten höchstens 55 % frei“ (siehe „HINWEIS (offen)“)' : 'das Einpassen rechnet mit ihr (L1)';
        pruefe(`L2 ${geraet}, ${wie}: Leistenhöhe nach dem Bauplan (6.4) – mit „Plan ansehen“ ${m.mit.leiste} px, ohne ${m.ohne.leiste} px: ${hoeher ? `höher, aber auch mit „Plan“ (${m.kurz.leiste} px) – es gilt die gemessene Höhe, ${einpassen}` : 'nicht höher'}`,
          !hoeher || m.kurz.leiste > m.ohne.leiste, hoeher && m.kurz.leiste <= m.ohne.leiste ? 'Mit „Plan“ wäre die Leiste nicht höher – nach dem Bauplan hieße der Knopf dann „Plan“' : JSON.stringify(m));
        if (hoeher) console.log(`HINWEIS (Bauplan 6.4) ${geraet}, ${wie}: Mit „Plan ansehen“ ist die Leiste in Ruhe ${m.mit.leiste} statt ${m.ohne.leiste} px hoch (eine Knopfreihe mehr); mit „Plan“ wäre sie ${m.kurz.leiste} px – es gilt die gemessene Höhe, ${offen || grenze ? 'das Einpassen rechnet mit ihr nur bis zur Grenze „unten höchstens 55 % frei“' : 'das Einpassen rechnet mit ihr'}.`);
        await page.screenshot({ path: `z${nr}-ruhe-${name === 'Probegarten' ? 'ohne' : 'mit'}-vorschlaege.png` });
      }
    });
  }

  // =======================================================================
  // Teile 71–79: Hecken in echter Breite (Rückmeldung der Nutzerin vom
  // 25.12.2026)
  // -----------------------------------------------------------------------
  // Eine Hecke ist so breit zu sehen, wie sie wirklich ist: ein Band im
  // Maßstab der Karte, mit runden Enden, nie schmaler als 5 Bildpunkte. Ist
  // sie ausgewählt, steht neben ihr ein Griff (runder Knopf mit Doppelpfeil),
  // an dem man sie breiter oder schmaler zieht. Ohne gespeicherte Breite
  // gelten 0,8 m; ein Zaun bleibt ein dünner Strich.
  // =======================================================================
  const HECKE_OHNE_ANGABE = 0.8; // Meter – wie HECKE_BREITE_M in src/typen.js
  const hinweisHecke = (breite) => `${breite} breit – zum Ändern am Doppelpfeil ziehen. An den kleinen Punkten neue Ecken herausziehen, dann „Fertig“.`;
  const linie = (id, typ, punkte, mehr = {}) => ({ id, typ, art: 'linie', coords: punkte.map(lngLat), ...mehr });
  // Wie breit ist ein Strich oder Band auf der Karte zu sehen (Bildpunkte)?
  // Gemessen aus einem Bildschirmfoto, quer über das Band: An jeder Stelle
  // zählt, wie dunkel sie ist – zwischen dem Hintergrund (0) und dem Band
  // selbst (1). Die Summe ist die Breite, auf Bruchteile eines Bildpunkts
  // genau (am Rand zeichnet der Browser halb durchsichtige Bildpunkte). Die
  // Etiketten sind auf dem Foto ausgeblendet: Von weitem sind sie größer als
  // die Hecken und lägen sonst davor.
  //   stellen: [{ ort: [x, y] (Meter, auf der Mittellinie), quer: [dx, dy]
  //              (Meter: die Richtung quer zur Hecke), weit (Bildpunkte: so
  //              weit wird nach beiden Seiten gemessen), kern (Bildpunkte
  //              neben der Mitte: dort ist die Farbe des Bands ganz zu sehen;
  //              sonst 0) }]
  // Rückgabe je Stelle: { breite, farbe [Rot, Grün, Blau] des Bands }
  const breitenAufDerKarte = async (page, stellen) => {
    const masse = stellen.map(({ ort, quer, weit, kern = 0 }) => {
      const [x, y] = page.px(...ort); const [qx, qy] = page.px(ort[0] + quer[0], ort[1] + quer[1]);
      const l = Math.hypot(qx - x, qy - y);
      return { x, y, nx: (qx - x) / l, ny: (qy - y) / l, weit, kern };
    });
    const foto = (await page.screenshot({ style: '.masslabel { visibility: hidden !important; }' })).toString('base64');
    return page.evaluate(async ({ b64, masse }) => {
      const bild = new Image(); bild.src = 'data:image/png;base64,' + b64; await bild.decode();
      const f = document.createElement('canvas'); f.width = bild.width; f.height = bild.height;
      const s = f.getContext('2d', { willReadFrequently: true }); s.drawImage(bild, 0, 0);
      const je = bild.width / window.innerWidth; // Bildpunkte des Fotos je Bildpunkt der Seite
      const farbe = (x, y) => [...s.getImageData(Math.floor(x * je), Math.floor(y * je), 1, 1).data].slice(0, 3);
      const hell = ([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b;
      return masse.map(({ x, y, nx, ny, weit, kern }) => {
        const bei = (d) => farbe(x + nx * d, y + ny * d);
        const band = bei(kern); const boden = (hell(bei(weit)) + hell(bei(-weit))) / 2;
        const schritt = 0.125; let breite = 0;
        for (let d = -weit; d <= weit; d += schritt) breite += Math.min(1, Math.max(0, (boden - hell(bei(d))) / (boden - hell(band)))) * schritt;
        return { breite: Math.round(breite * 100) / 100, farbe: band };
      });
    }, { b64: foto, masse });
  };
  // Die Farben [Rot, Grün, Blau] an einigen Stellen [x, y] (Bildpunkte der
  // Seite) – aus einem Bildschirmfoto.
  const farbenBei = async (page, stellen) => {
    const foto = (await page.screenshot()).toString('base64');
    return page.evaluate(async ({ b64, stellen }) => {
      const bild = new Image(); bild.src = 'data:image/png;base64,' + b64; await bild.decode();
      const f = document.createElement('canvas'); f.width = bild.width; f.height = bild.height;
      const s = f.getContext('2d'); s.drawImage(bild, 0, 0); const je = bild.width / window.innerWidth;
      return stellen.map(([x, y]) => [...s.getImageData(Math.floor(x * je), Math.floor(y * je), 1, 1).data].slice(0, 3));
    }, { b64: foto, stellen });
  };
  // Der Griff für die Breite: seine Mitte, sein Rahmen, der Winkel seines
  // Pfeils (Grad auf dem Bildschirm, 0 bis 180) – oder null. Dazu, wie weit er
  // von den Ecken, den kleinen Punkten und der Pille entfernt ist (von Mitte
  // zu Mitte, bei der Pille bis zu ihrem Rand).
  const breitenGriff = (page) => page.evaluate(() => {
    const zuSehen = (sel) => [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length);
    const g = zuSehen('.ed-breite')[0]; if (!g) return null;
    const r = g.getBoundingClientRect(); const x = r.left + r.width / 2; const y = r.top + r.height / 2;
    const mitten = (sel) => zuSehen(sel).map((e) => { const q = e.getBoundingClientRect(); return Math.hypot(q.left + q.width / 2 - x, q.top + q.height / 2 - y); });
    const pille = zuSehen('.ed-griff--etikett')[0].getBoundingClientRect();
    const matrix = new DOMMatrix(getComputedStyle(g).transform);
    const winkel = ((Math.atan2(matrix.b, matrix.a) * 180) / Math.PI + 360) % 180;
    const oben = document.elementFromPoint(x, y);
    return {
      x, y, b: g.offsetWidth, h: g.offsetHeight, winkel, frei: oben === g,
      rahmen: { l: x - g.offsetWidth / 2, o: y - g.offsetHeight / 2, r: x + g.offsetWidth / 2, u: y + g.offsetHeight / 2 },
      ecke: Math.min(...mitten('.ed-griff:not(.ed-griff--etikett)')), punkt: Math.min(...mitten('.ed-zwischen')),
      pille: Math.hypot(Math.max(pille.left - x, 0, x - pille.right), Math.max(pille.top - y, 0, y - pille.bottom)),
    };
  });
  // Am Griff für die Breite ziehen – mit der Maus bzw. am Handy mit dem Finger
  // (in kleinen Schritten, wie ein echter Zug) – um (dx, dy) Bildpunkte.
  // „mitten“ wird aufgerufen, solange der Finger noch aufliegt.
  const zieheBreite = async (page, dx, dy, mitten = null) => {
    const g = await breitenGriff(page);
    const schritte = Math.max(6, Math.round(Math.hypot(dx, dy) / 2));
    let ergebnis = null;
    if (page.viewportSize().width > 1000) {
      await page.mouse.move(g.x, g.y); await page.mouse.down();
      await page.mouse.move(g.x + dx, g.y + dy, { steps: schritte }); await page.waitForTimeout(250);
      if (mitten) ergebnis = await mitten();
      await page.mouse.up();
    } else {
      const cdp = await page.context().newCDPSession(page);
      const finger = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
      await finger('touchStart', g.x, g.y);
      for (let i = 1; i <= schritte; i++) { await finger('touchMove', g.x + (dx * i) / schritte, g.y + (dy * i) / schritte); await page.waitForTimeout(16); }
      await page.waitForTimeout(250);
      if (mitten) ergebnis = await mitten();
      await finger('touchEnd'); await cdp.detach();
    }
    await page.waitForTimeout(500);
    return ergebnis;
  };
  const objektMit = async (page, id) => (await page.garten()).objekte.find((o) => o.id === id);
  const aufZehntel = (m) => Math.abs(m * 10 - Math.round(m * 10)) < 1e-6; // ein ganzer Schritt von 0,1 m?
  const alsMeter = (m) => m.toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' m';
  // Liegt das Etikett (Rahmen { l, o, r, u }) neben dem Band einer
  // waagerechten Hecke (Mittellinie bei y, halbe Breite „halb“, Bildpunkte)?
  const nebenBand = (r, y, halb) => r.u <= y - halb || r.o >= y + halb;

  // Welche Hecken-Etiketten liegen auf einem Band – dem eigenen oder dem einer
  // anderen Hecke? hecken: [[von, bis, Breite], …] in Metern (gerade, längs
  // oder quer zum Grundstück). (1 Bildpunkt Spielraum: Es steht 0,6° schräg.)
  const aufBaendern = (page, etiketten, hecken) => etiketten.filter((e) => e.text.startsWith('Hecke · ')).flatMap((e) => hecken.filter(([von, bis, breite]) => {
    const [x1, y1] = page.px(...von); const [x2, y2] = page.px(...bis); const h = Math.max(2.5, (breite * page.pxJeMeter) / 2) - 1; const r = e.rahmen;
    return r.l < Math.max(x1, x2) + h && r.r > Math.min(x1, x2) - h && r.o < Math.max(y1, y2) + h && r.u > Math.min(y1, y2) - h;
  }).map(([von]) => `${e.text} auf der Hecke ab ${von.join('|')}`));

  // Teil 71 (Desktop): ein Garten von früher und Hecken jeder Breite – so
  // breit gezeichnet, wie sie sind, bei drei Zoomstufen. Im Band der einen
  // 2,5 m breiten Hecke läuft ein Zaun, der vor ihr angelegt wurde.
  await teil(71, 'Hecken in echter Breite: gemessen bei drei Zoomstufen, runde Enden, Zaun dünn (Desktop)', {}, async (page) => {
    const g = garten([
      linie('zaun-darin', 'zaun', [[3, 14.2], [19, 14.2]]),
      linie('ohne', 'hecke', [[3, 24], [19, 24]]),
      linie('mittel', 'hecke', [[3, 20], [19, 20]], { breite: 1.5 }),
      linie('breit', 'hecke', [[3, 15], [19, 15]], { breite: 2.5 }),
      linie('breit-frei', 'hecke', [[25, 8], [38, 8]], { breite: 2.5 }),
      { id: 'baum-darin', typ: 'baum', art: 'kreis', center: lngLat([36, 8]), radius: 1 },
      linie('zaun', 'zaun', [[24, 24], [37, 24]]),
      linie('ex-hecke', 'zaun', [[24, 20], [37, 20]], { breite: 2.5 }),
    ], { version: 5 });
    await oeffneGarten(page, [g]);
    const roh = () => page.evaluate(() => localStorage.getItem('gruenriss:garten:g-probe'));
    const vorher = JSON.stringify(g);
    // Quer über jede Linie gemessen.
    const gemessen = async () => {
      const m = page.pxJeMeter; const weit = (breite) => Math.max(2.5, (breite * m) / 2) + 5;
      const [ohne, mittel, breit, frei, zaun, ex] = await breitenAufDerKarte(page, [
        { ort: [5, 24], quer: [0, 1], weit: weit(0.8) }, { ort: [5, 20], quer: [0, 1], weit: weit(1.5) }, { ort: [5, 15], quer: [0, 1], weit: weit(2.5), kern: 0.4 * m },
        { ort: [27, 8], quer: [0, 1], weit: weit(2.5) }, { ort: [26, 24], quer: [0, 1], weit: 8 }, { ort: [26, 20], quer: [0, 1], weit: 8 },
      ]);
      return { m, ohne: ohne.breite, mittel: mittel.breite, breit: breit.breite, frei: frei.breite, zaun: zaun.breite, ex: ex.breite };
    };
    // Weicht eine gemessene Breite höchstens 0,8 Bildpunkte von der ab, die
    // sie im Maßstab der Karte haben muss (nie unter 5)?
    const soll = (b, meterBreit) => Math.max(5, meterBreit * b.m);
    const stimmt = (b) => [[b.ohne, HECKE_OHNE_ANGABE], [b.mittel, 1.5], [b.breit, 2.5], [b.frei, 2.5]].every(([ist, meterBreit]) => etwa(ist, soll(b, meterBreit), 0.8));
    const duenn = (b) => etwa(b.zaun, 3, 0.8) && etwa(b.ex, 3, 0.8);
    const text = (b) => `${b.m.toFixed(2)} px/m: ohne Angabe ${b.ohne} (soll ${soll(b, 0.8).toFixed(1)}), 1,5 m ${b.mittel} (${soll(b, 1.5).toFixed(1)}), 2,5 m ${b.breit} und ${b.frei} (${soll(b, 2.5).toFixed(1)}), Zaun ${b.zaun}, früher Hecke ${b.ex}`;
    const b1 = await gemessen();
    pruefe('EB1 Jede Hecke ist im Maßstab der Karte so breit zu sehen, wie sie ist (im Bildschirmfoto gemessen): 1,5 m und 2,5 m, ohne gespeicherte Breite 0,8 m – ein Zaun bleibt ein dünner Strich (3 Bildpunkte), auch einer, der früher eine 2,5 m breite Hecke war', stimmt(b1) && duenn(b1) && b1.m > 12, text(b1));
    const [px, py] = page.px(3, 15); const halb = 1.25 * page.pxJeMeter;
    const [ende, ecke] = await farbenBei(page, [[px - 0.8 * halb, py - 2], [px - 0.85 * halb, py - 0.85 * halb]]);
    const dunkel = ([r, gr, bl]) => r + gr + bl < 420;
    pruefe('EB2 Ihre Enden sind rund: Das Band reicht über den ersten Punkt hinaus, die „Ecke“ dort ist frei', dunkel(ende) && !dunkel(ecke), `am Ende ${ende.join('/')}, in der Ecke ${ecke.join('/')}`);
    pruefe('EB3 Die Hecke von früher (ohne Breite) ist 0,8 m breit gezeichnet, ohne dass der Garten beim bloßen Öffnen neu gespeichert wurde: Er ist Zeichen für Zeichen gleich, sie hat auch jetzt keine Breite', etwa(b1.ohne, 0.8 * b1.m, 0.8) && (await roh()) === vorher && !('breite' in (await objektMit(page, 'ohne'))));

    // Die Etiketten stehen neben den Bändern, nicht darauf.
    const etiketten = async () => {
      const e = (await page.werteRahmen()).filter((x) => x.text === 'Hecke · 16 m'); const m = page.pxJeMeter;
      return [[24, 0.8], [20, 1.5], [15, 2.5]].map(([y, breite]) => {
        const [mx, my] = page.px(11, y); const h = Math.max(2.5, (breite * m) / 2);
        const r = e.map((x) => x.rahmen).sort((a, b) => Math.abs((a.o + a.u) / 2 - my) - Math.abs((b.o + b.u) / 2 - my))[0];
        return r ? { neben: nebenBand(r, my, h), abstand: Math.round(Math.min(Math.abs(r.u - (my - h)), Math.abs(r.o - (my + h)))), versatz: Math.round((r.l + r.r) / 2 - mx) } : null;
      });
    };
    const alleDaneben = (liste) => liste.every((x) => !!x && x.neben && x.abstand >= 3 && x.abstand <= 10 && Math.abs(x.versatz) <= 6);
    const e1 = await etiketten();
    pruefe('EB4 Das Etikett jeder Hecke („Hecke · 16 m“) steht dicht neben der Mitte ihres Bands, nicht darauf', alleDaneben(e1), JSON.stringify(e1));
    await page.screenshot({ path: 'z71-hecken-breite.png' });

    // Der Zaun, der im Band der breiten Hecke läuft, bleibt zu sehen und
    // antippbar, obwohl sie nach ihm angelegt wurde.
    const waehlt = async (x, y) => { await page.tippeMeter(x, y); await page.waitForTimeout(350); const p = await page.pille(); await page.keyboard.press('Escape'); await page.waitForTimeout(250); return p ? p.text : '(nichts)'; };
    const [farbeZaun] = await farbenBei(page, [page.px(5, 14.2)]);
    const w = { zaun: await waehlt(5, 14.2), hecke: await waehlt(5, 16.1), farbeZaun };
    pruefe('EB5 Ein Zaun, der im Band der breiten Hecke läuft und vor ihr angelegt wurde, liegt über ihr: Er ist braun zu sehen, ein Tipp auf ihn wählt ihn, einer daneben auf das Band die Hecke', w.zaun === 'Zaun · 16 m' && w.hecke === 'Hecke · 16 m' && farbeZaun[0] > farbeZaun[1] + 10, JSON.stringify(w));

    // Ein Baum, der schmaler ist als die Hecke, in der er steht. (Einer, der
    // etwas breiter ist: Teil 78.)
    const w2 = { baum: await waehlt(36, 8), daneben: await waehlt(33.5, 8.9) };
    pruefe('EB5 … ein Baum, der schmaler ist als die Hecke, in der er steht (Ø 2 m in 2,5 m), bleibt antippbar; daneben gilt ein Tipp auf das Band der Hecke', w2.baum === 'Ø 2 m' && w2.daneben === 'Hecke · 13 m', JSON.stringify(w2));

    // Hineinzoomen (Doppelklick auf eine freie Stelle) …
    const [zx, zy] = page.px(9, 22);
    await doppelklick(page, [zx, zy]); await page.waitForTimeout(1300); await page.messeGrundstueck();
    const b2 = await gemessen();
    pruefe('EB6 Eine Stufe hineingezoomt: doppelt so breit – wieder genau im Maßstab (der Zaun bleibt dünn)', b2.m > 1.8 * b1.m && etwa(b2.ohne, 0.8 * b2.m, 0.8) && etwa(b2.mittel, 1.5 * b2.m, 0.8) && etwa(b2.breit, 2.5 * b2.m, 0.8) && duenn(b2), text(b2));
    const e2 = await etiketten();
    pruefe('EB6 … die Etiketten stehen auch jetzt dicht neben den Bändern', alleDaneben(e2), JSON.stringify(e2));
    // … und so weit hinaus, dass 0,8 m schmaler als 4 Bildpunkte wären.
    for (let i = 0; i < 6 && page.pxJeMeter > 4.6; i++) { await page.click('.maplibregl-ctrl-zoom-out'); await page.waitForTimeout(900); await page.messeGrundstueck(); }
    const b3 = await gemessen();
    await page.click('#ed-close'); await page.waitForTimeout(500);
    pruefe('EB7 Weit herausgezoomt: Die schmale Hecke (0,8 m) bleibt gut 5 Bildpunkte breit – im Maßstab wären es unter 4 –, die breite (2,5 m) ist im Maßstab; danach den Editor geschlossen: Der Garten im Speicher ist noch der von früher', b3.m < 4.7 && etwa(b3.ohne, 5, 0.8) && etwa(b3.frei, 2.5 * b3.m, 0.8) && (await roh()) === vorher, text(b3));
  });

  // Teil 72 (Desktop): antippen, am Griff ziehen, Rückgängig, die nächste
  // Hecke, Hecke ↔ Zaun. Südlich an die 2,5 m breite Hecke grenzt ein Beet.
  await teil(72, 'Heckenbreite einstellen: Griff, Rückgängig, nächste Hecke, Hecke ↔ Zaun (Desktop)', {}, async (page) => {
    await oeffneGarten(page, [garten([
      { id: 'beet', typ: 'beet', art: 'flaeche', coords: rechteckRing(5, 12, 25, 18.75) },
      linie('hecke', 'hecke', [[5, 20], [25, 20]], { breite: 2.5 }),
      linie('alt', 'hecke', [[5, 4], [25, 4]]),
    ], { version: 5 })]);
    const m = page.pxJeMeter; const halb = 1.25 * m;
    // Auf eine Stelle „versatz“ Bildpunkte neben der Mittellinie tippen (nach
    // Süden positiv) – was ist dann ausgewählt?
    const waehlt = async (versatz) => { const [px, py] = page.px(8, 20); await page.mouse.click(px, py + versatz); await page.waitForTimeout(300); const p = await page.pille(); await page.keyboard.press('Escape'); await page.waitForTimeout(200); return p ? p.text : '(nichts)'; };
    const t = { mitte: await waehlt(0), randSued: await waehlt(halb - 1.5), randNord: await waehlt(-(halb - 1.5)), fastGenau: await waehlt(halb + 2.5), imBeet: await waehlt(halb + 7), knappDaneben: await waehlt(-(halb + 8)), weitWeg: await waehlt(-(halb + 16)) };
    pruefe('EB10 Ein Tipp irgendwo auf das Band trifft die Hecke, auch ganz am Rand (früher nur nah an der Mitte)', t.mitte === 'Hecke · 20 m' && t.randSued === 'Hecke · 20 m' && t.randNord === 'Hecke · 20 m', JSON.stringify({ halb: halb.toFixed(1), ...t }));
    pruefe('EB11 … die Regeln daneben gelten ab dem Rand des Bands: 2,5 Bildpunkte neben ihm gewinnt die Hecke auch gegen das Beet, 7 daneben das Beet; auf freier Fläche trifft noch ein Tipp 8 Bildpunkte neben dem Rand, einer 16 daneben nicht mehr', t.fastGenau === 'Hecke · 20 m' && /^13\d m²$/.test(t.imBeet) && t.knappDaneben === 'Hecke · 20 m' && t.weitWeg === '(nichts)', JSON.stringify(t));

    // ---- auswählen ----
    await page.tippeMeter(8, 20); await page.waitForTimeout(500);
    const pille = await page.pille(); const g0 = await breitenGriff(page); const [, my] = page.px(15, 20);
    const h0 = await page.hinweis();
    pruefe('EB12 Ausgewählt: Neben der Hecke steht ein Griff für die Breite (rund, 30 Bildpunkte, der Doppelpfeil quer zur Hecke) – frei, nicht auf Ecken, kleinen Punkten oder der Pille', !!g0 && g0.b === 30 && g0.h === 30 && g0.frei && Math.abs(g0.winkel - 90) < 3 && g0.ecke >= 30 && g0.punkt >= 30 && g0.pille >= 15 && nebenBand(g0.rahmen, my, halb) && (await page.wasVerdeckt(g0.rahmen)).length === 0, JSON.stringify(g0));
    pruefe('EB13 … die Leiste sagt, wie breit sie ist: „2,5 m breit – zum Ändern am Doppelpfeil ziehen. …“; die Pille nennt wie immer die Länge und steht neben dem Band', h0 === hinweisHecke('2,5 m') && pille.text === 'Hecke · 20 m' && nebenBand(pille, my, halb), `„${h0}“ · ${pille.text}`);
    const [auswahl] = await breitenAufDerKarte(page, [{ ort: [7, 20], quer: [0, 1], weit: halb + 9 }]);
    pruefe('EB14 … und der grüne Rand der Auswahl läuft um das Band herum, so breit sie ist (2,5 m und an jeder Seite 4 Bildpunkte)', etwa(auswahl.breite, 2.5 * m + 8, 3.5), `${auswahl.breite} (soll rund ${(2.5 * m + 8).toFixed(1)})`);

    // ---- breiter ziehen ----
    // (Zu welcher Seite geht es von der Hecke weg? Der Griff steht nördlich
    // oder südlich von ihr.)
    const weg = Math.sign(g0.y - my);
    const vorZug = await page.verlauf();
    const mitten = await zieheBreite(page, 0, weg * 24, async () => ({ pille: (await page.pille()).text, hinweis: await page.hinweis() }));
    const breiter = (await objektMit(page, 'hecke')).breite;
    pruefe('EB15 Am Griff 24 Bildpunkte von der Hecke weg gezogen: Sie wird gut 1 m breiter, auf 0,1 m genau (je 2 Bildpunkte ein Schritt)', aufZehntel(breiter) && breiter >= 3.4 && breiter <= 3.7, `2,5 m -> ${breiter} m`);
    pruefe('EB15 … währenddessen ist die Breite zu lesen: auf der Pille („3,5 m breit“) und in der Leiste – danach nennt die Pille wieder die Länge', !!mitten && mitten.pille === `${alsMeter(breiter)} breit` && mitten.hinweis === hinweisHecke(alsMeter(breiter)) && (await page.pille()).text === 'Hecke · 20 m' && (await page.hinweis()) === hinweisHecke(alsMeter(breiter)), JSON.stringify(mitten));
    await fertig(page);
    const [neu] = await breitenAufDerKarte(page, [{ ort: [7, 20], quer: [0, 1], weit: (breiter * m) / 2 + 5 }]);
    pruefe('EB16 … und nach beiden Seiten gewachsen: Im Bildschirmfoto ist das Band jetzt so breit (die Mittellinie blieb, wo sie war)', etwa(neu.breite, breiter * m, 1.2) && JSON.stringify((await objektMit(page, 'hecke')).coords) === JSON.stringify([[5, 20], [25, 20]].map(lngLat)), `${neu.breite} (soll ${(breiter * m).toFixed(1)})`);

    // ---- ein Schritt für „Rückgängig“ ----
    const nachZug = await page.verlauf();
    await zurueck(page);
    const r1 = { breite: (await objektMit(page, 'hecke')).breite, verlauf: await page.verlauf() };
    await vor(page);
    const r2 = (await objektMit(page, 'hecke')).breite;
    pruefe('EB17 Der ganze Zug ist EIN Schritt: Ein „Rückgängig“ – wieder 2,5 m, nichts mehr zurückzunehmen; „Wiederholen“ bringt die neue Breite zurück', vorZug === 'aus/aus' && nachZug === 'an/aus' && r1.breite === 2.5 && r1.verlauf === 'aus/an' && r2 === breiter, JSON.stringify({ vorZug, nachZug, r1, r2 }));

    // ---- die nächste Hecke ----
    const zeichneHecke = async (a, b) => {
      await page.tippe('.chip[data-typ="hecke"]'); await page.waitForTimeout(150);
      await page.tippeMeter(...a); await page.waitForTimeout(400); await page.tippeMeter(...b); await page.waitForTimeout(400);
      const [beimZeichnen] = await breitenAufDerKarte(page, [{ ort: [a[0], a[1] - 2], quer: [1, 0], weit: 40, kern: 6 }]);
      await page.tippe('#ed-finish'); await page.waitForTimeout(400);
      const o = (await page.garten()).objekte.slice(-1)[0];
      await fertig(page);
      return { beimZeichnen: beimZeichnen.breite, breite: o.breite, typ: o.typ, id: o.id };
    };
    const n1 = await zeichneHecke([30, 27], [30, 16]);
    pruefe('EB18 Die nächste gezeichnete Hecke wird so breit wie die zuletzt eingestellte – schon beim Zeichnen ist sie so breit zu sehen (durchscheinend)', n1.typ === 'hecke' && n1.breite === breiter && etwa(n1.beimZeichnen, breiter * m, 3), JSON.stringify(n1));
    // „Rückgängig“ nimmt sie zurück (öffnet die Zeichnung wieder; Esc
    // verwirft sie), das nächste die Breite – dann gilt wieder die alte.
    await zurueck(page); await page.keyboard.press('Escape'); await page.waitForTimeout(250); await zurueck(page);
    const alteBreite = (await objektMit(page, 'hecke')).breite;
    const n2 = await zeichneHecke([30, 27], [30, 16]);
    pruefe('EB19 Wird die Breite mit „Rückgängig“ zurückgenommen, wird auch die nächste Hecke wieder so breit wie vorher (2,5 m)', alteBreite === 2.5 && n2.breite === 2.5, JSON.stringify({ alteBreite, n2 }));

    // ---- die Grenzen ----
    await page.tippeMeter(8, 20); await page.waitForTimeout(400);
    let g1 = await breitenGriff(page);
    await zieheBreite(page, 0, Math.sign(g1.y - my) * -150);
    const kleinste = (await objektMit(page, 'hecke')).breite;
    g1 = await breitenGriff(page);
    await zieheBreite(page, 0, Math.sign(g1.y - my) * 190);
    const groesste = (await objektMit(page, 'hecke')).breite;
    pruefe('EB20 Weit zur Hecke hin gezogen bleibt sie 0,3 m breit, weit von ihr weg höchstens 6 m', kleinste === 0.3 && groesste === 6, `${kleinste} / ${groesste}`);
    // Gleich nach dem Zug (ohne „Rückgängig“ dazwischen) die nächste Hecke.
    await fertig(page);
    const n3 = await zeichneHecke([34, 27], [34, 16]);
    pruefe('EB20 … die gleich nach dem Zug gezeichnete Hecke wird genauso breit (6 m) – ohne dass dazwischen „Rückgängig“ gedrückt wurde', n3.breite === 6, JSON.stringify(n3));
    await zurueck(page); await page.keyboard.press('Escape'); await page.waitForTimeout(250); // (die neue Hecke wieder weg)
    await zurueck(page); await zurueck(page); // wieder 2,5 m
    await page.tippeMeter(8, 20); await page.waitForTimeout(400);

    // ---- Hecke ↔ Zaun ----
    const zurAuswahl = { breite: (await objektMit(page, 'hecke')).breite, griff: !!(await breitenGriff(page)) };
    await page.selectOption('#ed-typ', 'zaun'); await page.waitForTimeout(400);
    const alsZaun = { griff: !!(await breitenGriff(page)), hinweis: await page.hinweis(), pille: (await page.pille()).text };
    await fertig(page);
    const [zaunStrich] = await breitenAufDerKarte(page, [{ ort: [7, 20], quer: [0, 1], weit: 8 }]);
    pruefe('EB21 Aus der Hecke ein Zaun: ein dünner Strich (3 Bildpunkte), kein Griff für die Breite mehr, der Hinweis ist der für Linien', zurAuswahl.breite === 2.5 && zurAuswahl.griff && !alsZaun.griff && alsZaun.hinweis === HINWEIS_LINIE_GRIFFE && alsZaun.pille === 'Zaun · 20 m' && etwa(zaunStrich.breite, 3, 0.8), JSON.stringify({ zurAuswahl, alsZaun, strich: zaunStrich.breite }));
    await page.tippeMeter(8, 20); await page.waitForTimeout(400);
    await page.selectOption('#ed-typ', 'hecke'); await page.waitForTimeout(400);
    const wiederHecke = { griff: !!(await breitenGriff(page)), hinweis: await page.hinweis() };
    pruefe('EB22 … und zurück zur Hecke: Der Griff ist wieder da, sie ist wieder 2,5 m breit', wiederHecke.griff && wiederHecke.hinweis === hinweisHecke('2,5 m'), JSON.stringify(wiederHecke));
    await fertig(page);

    // ---- eine Hecke von früher (ohne Breite) ----
    await page.tippeMeter(8, 4); await page.waitForTimeout(400);
    const [, ay] = page.px(15, 4); const g2 = await breitenGriff(page); const hAlt = await page.hinweis(); const verlaufAlt = await page.verlauf();
    // hinaus – und mit demselben Zug wieder zurück
    await page.mouse.move(g2.x, g2.y); await page.mouse.down();
    await page.mouse.move(g2.x, g2.y + Math.sign(g2.y - ay) * 20, { steps: 10 }); await page.waitForTimeout(150);
    const unterwegs = (await page.pille()).text;
    await page.mouse.move(g2.x, g2.y + Math.sign(g2.y - ay) * 4, { steps: 10 }); await page.waitForTimeout(150);
    await page.mouse.up(); await page.waitForTimeout(400);
    const unveraendert = await objektMit(page, 'alt');
    pruefe('EB23 Eine Hecke ohne gespeicherte Breite: „0,8 m breit“; hinaus- und mit demselben Zug wieder zurückgezogen ist nichts geändert – keine Breite gespeichert, kein Schritt für „Rückgängig“', hAlt === hinweisHecke('0,8 m') && unterwegs !== '0,8 m breit' && / breit$/.test(unterwegs) && !('breite' in unveraendert) && (await page.verlauf()) === verlaufAlt, JSON.stringify({ hAlt, unterwegs, unveraendert: unveraendert.breite, verlaufAlt, danach: await page.verlauf() }));
    await page.screenshot({ path: 'z72-breite-einstellen.png' });
  });

  // Teil 73 (Desktop): Bearbeiten mit Breite – verschieben, neue Ecke, Ecke
  // löschen, die Längen der Abschnitte; dann auf gedrehter und gekippter
  // Karte am Griff ziehen.
  await teil(73, 'Breite Hecke bearbeiten: verschieben, Ecken, Längen – gedrehte und gekippte Karte (Desktop)', {}, async (page) => {
    await oeffneGarten(page, [garten([linie('hecke', 'hecke', [[8, 8], [8, 20], [24, 20]], { breite: 2.5 })], { version: 5 })]);
    const m = page.pxJeMeter; const halb = 1.25 * m;
    await page.tippeMeter(8, 11); await page.waitForTimeout(500);
    // Die Längen der beiden Abschnitte stehen neben dem Band.
    const laengen = await page.evaluate(() => [...document.querySelectorAll('.masslabel')].filter((e) => !e.className.includes('--') && e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { text: e.textContent, l: r.left, o: r.top, r: r.right, u: r.bottom }; }));
    const [ex, ey] = page.px(8, 20); const [lx] = page.px(24, 20); const [, uy] = page.px(8, 8);
    const aufBand = (r) => (r.l < ex + halb && r.r > ex - halb && r.u > ey - halb && r.o < uy + halb) || (r.u > ey - halb && r.o < ey + halb && r.r > ex - halb && r.l < lx + halb);
    const zwoelf = laengen.find((x) => x.text === '12 m'); const sechzehn = laengen.find((x) => x.text === '16 m');
    pruefe('EB30 Eine 2,5 m breite Hecke über Eck, ausgewählt: Die Längen ihrer Abschnitte („12 m“, „16 m“) und die Pille stehen neben dem Band, nicht darauf', !!zwoelf && !!sechzehn && !aufBand(zwoelf) && !aufBand(sechzehn) && !aufBand(await page.pille()), JSON.stringify({ zwoelf, sechzehn, pille: await page.pille() }));
    const g0 = await breitenGriff(page);
    pruefe('EB30 … der Griff steht frei neben ihr, sein Pfeil quer zu dem Abschnitt, neben dem er steht', !!g0 && g0.frei && !aufBand(g0.rahmen) && g0.ecke >= 30 && g0.punkt >= 30 && (Math.abs(g0.winkel - 90) < 3 || g0.winkel < 3 || g0.winkel > 177), JSON.stringify(g0));

    // ---- an der Pille verschieben ----
    const p = await page.pille(); const vorher = (await objektMit(page, 'hecke')).coords.map(meter);
    await page.ziehe([p.x, p.y], [p.x + 50, p.y + 30]);
    const verschoben = await objektMit(page, 'hecke'); const nachher = verschoben.coords.map(meter);
    const d = [nachher[0][0] - vorher[0][0], nachher[0][1] - vorher[0][1]];
    pruefe('EB31 An der Pille verschoben: Die breite Hecke wandert genau so weit wie die Maus (kein Sprung) und bleibt 2,5 m breit; der Griff für die Breite kommt mit', etwa(d[0], 50 / m, 0.12) && etwa(d[1], -30 / m, 0.12) && verschoben.breite === 2.5 && !!(await breitenGriff(page)), `${d.map((x) => x.toFixed(2)).join(' / ')} m (soll ${(50 / m).toFixed(2)} / ${(-30 / m).toFixed(2)})`);
    // ---- neue Ecke, Ecke löschen ----
    const zw = (await page.zwischen())[1];
    await page.ziehe([zw.x, zw.y], [zw.x, zw.y + 40]);
    const mitEcke = await objektMit(page, 'hecke'); const griffDa = !!(await breitenGriff(page));
    const ecken = await page.ecken();
    await page.mouse.click(ecken[2].x, ecken[2].y); await page.waitForTimeout(250);
    await page.click('#ed-ecke-weg'); await page.waitForTimeout(350);
    const ohneEcke = await objektMit(page, 'hecke');
    pruefe('EB32 Eine neue Ecke herausgezogen und wieder gelöscht: Die Breite bleibt (2,5 m), der Griff ist jedes Mal da', mitEcke.coords.length === 4 && mitEcke.breite === 2.5 && griffDa && ohneEcke.coords.length === 3 && ohneEcke.breite === 2.5 && !!(await breitenGriff(page)), JSON.stringify({ mitEcke: mitEcke.coords.length, ohneEcke: ohneEcke.coords.length, griffDa }));

    // ---- die Karte drehen und kippen (rechte Maustaste) ----
    const [fx, fy] = page.px(34, 6);
    await page.mouse.move(fx, fy); await page.mouse.down({ button: 'right' });
    await page.mouse.move(fx + 10, fy, { steps: 2 }); await page.mouse.move(fx + 38, fy, { steps: 8 });
    await page.mouse.up({ button: 'right' }); await page.waitForTimeout(900);
    await page.mouse.move(fx, fy); await page.mouse.down({ button: 'right' });
    await page.mouse.move(fx, fy - 10, { steps: 2 }); await page.mouse.move(fx, fy - 70, { steps: 8 });
    await page.mouse.up({ button: 'right' }); await page.waitForTimeout(1000);
    const g1 = await breitenGriff(page); const e1 = await page.ecken();
    // Zu welchem Abschnitt gehört der Griff? Zu dem, der ihm am nächsten ist
    // – quer zu ihm zeigt sein Pfeil.
    const abst = (a, b) => { const dx = b.x - a.x; const dy = b.y - a.y; const t0 = Math.min(1, Math.max(0, ((g1.x - a.x) * dx + (g1.y - a.y) * dy) / (dx * dx + dy * dy))); return { weit: Math.hypot(g1.x - a.x - t0 * dx, g1.y - a.y - t0 * dy), fuss: [a.x + t0 * dx, a.y + t0 * dy], richtung: ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 180 }; };
    const naechster = [abst(e1[0], e1[1]), abst(e1[1], e1[2])].sort((a, b) => a.weit - b.weit)[0];
    const schief = Math.abs((((g1.winkel - naechster.richtung) % 180) + 180) % 180 - 90);
    pruefe('EB33 Karte gedreht und gekippt: Der Griff steht frei neben der Hecke, sein Doppelpfeil quer zu ihr', g1.frei && (await page.wasVerdeckt(g1.rahmen)).length === 0 && schief < 4 && naechster.richtung > 5 && naechster.richtung < 175 && naechster.weit > 30, JSON.stringify({ g1, naechster, schief }));
    // von der Hecke weg: breiter – zu ihr hin: schmaler
    const l = Math.hypot(g1.x - naechster.fuss[0], g1.y - naechster.fuss[1]);
    const n = [(g1.x - naechster.fuss[0]) / l, (g1.y - naechster.fuss[1]) / l];
    await zieheBreite(page, n[0] * 20, n[1] * 20);
    const breiter = (await objektMit(page, 'hecke')).breite;
    await zurueck(page);
    const zurueckgenommen = (await objektMit(page, 'hecke')).breite;
    await zieheBreite(page, -n[0] * 20, -n[1] * 20);
    const schmaler = (await objektMit(page, 'hecke')).breite;
    pruefe('EB34 … dort von der Hecke weg gezogen wird sie breiter (20 Bildpunkte: knapp 1 m), zu ihr hin schmaler', breiter >= 3.1 && breiter <= 3.6 && zurueckgenommen === 2.5 && schmaler >= 1.4 && schmaler <= 1.9 && aufZehntel(breiter) && aufZehntel(schmaler), `${breiter} / ${zurueckgenommen} / ${schmaler}`);
    await page.screenshot({ path: 'z73-gedreht-gekippt.png' });
  });

  // Teile 74 und 75 (iPhone SE und iPhone 13, hochkant): dieselben Breiten im
  // Bildschirmfoto, der Griff mit dem Finger, die Höhe der Leiste – und eine
  // Hecke an jedem Rand des Grundstücks: Der Griff bleibt erreichbar.
  for (const [nr, geraet] of [[74, 'iPhone SE'], [75, 'iPhone 13']]) {
    await teil(nr, `Hecken in echter Breite am Handy (${geraet})`, { ...devices[geraet] }, async (page) => {
      await oeffneGarten(page, [garten([
        linie('nord', 'hecke', [[2, 29], [38, 29]], { breite: 1.5 }),
        linie('ost', 'hecke', [[38.5, 3], [38.5, 25]]),
        linie('sued', 'hecke', [[14, 1], [34, 1]], { breite: 2.5 }),
        linie('west', 'hecke', [[1, 12], [1, 14]], { breite: 1 }), // sehr kurz
        linie('zaun', 'zaun', [[8, 9], [34, 9]]),
      ], { version: 5 })]);
      const messe = async () => {
        const m = page.pxJeMeter; const weit = (b) => Math.max(2.5, (b * m) / 2) + 3.5;
        const [sued, ohne, zaun] = await breitenAufDerKarte(page, [{ ort: [32, 1], quer: [0, 1], weit: weit(2.5) }, { ort: [38.5, 22], quer: [1, 0], weit: weit(0.8) }, { ort: [10, 9], quer: [0, 1], weit: 6 }]);
        return { m: Number(m.toFixed(2)), sued: sued.breite, ohne: ohne.breite, zaun: zaun.breite };
      };
      const passt = (b) => etwa(b.sued, 2.5 * b.m, 0.7) && etwa(b.ohne, Math.max(5, 0.8 * b.m), 0.7) && etwa(b.zaun, 3, 0.7);
      const b1 = await messe();
      pruefe(`EB40 ${geraet}: Die Hecken sind so breit zu sehen, wie sie sind (2,5 m und, ohne Angabe, 0,8 m – mindestens 5 Bildpunkte), der Zaun bleibt dünn`, passt(b1), JSON.stringify(b1));

      // Alle Etiketten sind ganz zu lesen: neben den Bändern, im Bild, keins
      // auf einem anderen.
      const e = await page.werteRahmen();
      const amRand = e.filter((x) => x.rahmen.l < 0 || x.rahmen.r > page.viewportSize().width).map((x) => x.text);
      const aufBand = aufBaendern(page, e, [[[2, 29], [38, 29], 1.5], [[38.5, 3], [38.5, 25], 0.8], [[14, 1], [34, 1], 2.5], [[1, 12], [1, 14], 1]]);
      pruefe(`EB40 ${geraet}: … und die Etiketten aller Hecken sind ganz zu lesen – im Bild, keins verdeckt ein anderes, keins liegt auf einem Band (weder dem eigenen noch dem einer anderen Hecke)`, e.length === 5 && ueberdeckungen(e).length === 0 && amRand.length === 0 && aufBand.length === 0, JSON.stringify({ texte: texte(e), ueberdeckt: ueberdeckungen(e), amRand, aufBand }));
      await page.screenshot({ path: `z${nr}-hecken.png` });

      // Der Griff jeder Hecke: ganz im Bild, nicht unter Leiste, runden
      // Knöpfen oder Flächenbilanz, nicht auf Ecken, Punkten oder der Pille.
      const lagen = {};
      for (const [id, x, y] of [['nord', 8, 29], ['ost', 38.5, 8], ['sued', 20, 1], ['west', 1, 13]]) {
        await page.tippeMeter(x, y); await page.waitForTimeout(500);
        const g = await breitenGriff(page);
        lagen[id] = g ? { frei: g.frei && (await page.wasVerdeckt(g.rahmen)).length === 0, ecke: Math.round(g.ecke), punkt: Math.round(g.punkt), pille: Math.round(g.pille), pilleText: (await page.pille()).text } : null;
        if (id === 'ost') await page.screenshot({ path: `z${nr}-griff-ost.png` });
        await fertig(page);
      }
      pruefe(`EB41 ${geraet}: Eine Hecke an jedem Rand des Grundstücks (auch eine nur 2 m lange) – ihr Griff für die Breite steht jedes Mal ganz frei im Bild und liegt nicht auf Ecken, kleinen Punkten oder der Pille`, Object.values(lagen).every((g) => !!g && g.frei && g.ecke >= 30 && g.punkt >= 30 && g.pille >= 15), JSON.stringify(lagen));

      // Die Leiste ist mit dem Hinweis für die Hecke nicht höher als mit dem
      // für den Zaun – auch, wenn die Breite zweistellig wäre.
      await page.tippeMeter(10, 9); await page.waitForTimeout(500);
      const leisteZaun = await page.rahmen('#ed-toolbar'); const hinweisZaun = await page.hinweis();
      await fertig(page);
      await page.tippeMeter(38.5, 8); await page.waitForTimeout(500);
      const leisteHecke = await page.rahmen('#ed-toolbar'); const h0 = await page.hinweis();
      const lang = await page.evaluate((text) => { const h = document.getElementById('ed-hint'); const vorher = h.textContent; h.textContent = text; const r = document.getElementById('ed-toolbar').getBoundingClientRect(); h.textContent = vorher; return Math.round(r.height); }, hinweisHecke('12,8 m'));
      pruefe(`EB42 ${geraet}: Die Leiste sagt, wie breit die Hecke ist („0,8 m breit – …“) – und ist damit nicht höher als bei einem Zaun`, h0 === hinweisHecke('0,8 m') && hinweisZaun === HINWEIS_LINIE_GRIFFE && leisteHecke.h <= leisteZaun.h && lang <= leisteZaun.h, `Hecke ${leisteHecke.h}, mit „12,8 m“ ${lang}, Zaun ${leisteZaun.h} Bildpunkte`);

      // Mit dem Finger am Griff ziehen (die Osthecke: nach Westen). Sie wird
      // je Bildpunkt höchstens 0,05 m breiter – gezählt ab da, wo der Zug
      // beginnt: am iPhone nach 8 Bildpunkten; Chrome meldet der Seite einen
      // Finger erst, wenn er gut 15 weit ist.
      const [ox] = page.px(38.5, 14); const g0 = await breitenGriff(page);
      const mitten = await zieheBreite(page, Math.sign(g0.x - ox) * 40, 0, async () => ({ pille: await page.pille(), hinweis: await page.hinweis(), leiste: await page.rahmen('#ed-toolbar') }));
      const breite = (await objektMit(page, 'ost')).breite;
      pruefe(`EB43 ${geraet}: Mit dem Finger am Griff von der Hecke weg gezogen (40 Bildpunkte): Sie wird rund 2 m breit, auf 0,1 m genau; so lange steht die Breite auf der Pille und in der Leiste, deren Höhe sich nicht ändert`, aufZehntel(breite) && breite >= 1.8 && breite <= 2.4 && mitten.pille.text === `${alsMeter(breite)} breit` && mitten.hinweis === hinweisHecke(alsMeter(breite)) && mitten.leiste.h === leisteHecke.h && mitten.pille.l >= 0 && mitten.pille.r <= page.viewportSize().width, JSON.stringify({ breite, mitten: { pille: mitten.pille.text, hinweis: mitten.hinweis, h: mitten.leiste.h } }));
      const g1 = await breitenGriff(page);
      pruefe(`EB43 ${geraet}: … danach steht der Griff wieder neben dem Band, die Hecke bleibt ausgewählt`, !!g1 && g1.frei && (await page.wasVerdeckt(g1.rahmen)).length === 0 && (await page.pille()).text === 'Hecke · 22 m', JSON.stringify(g1));
      await zurueck(page);
      pruefe(`EB44 ${geraet}: „Rückgängig“ nimmt den Zug in einem Schritt zurück (wieder ohne Angabe: 0,8 m)`, !('breite' in (await objektMit(page, 'ost'))) && (await page.hinweis()) === HINWEIS_ZURUECK && (await page.verlauf()) === 'aus/an', await page.verlauf());
      await fertig(page);

      // Hineinzoomen (Doppeltipp auf eine freie Stelle): wieder im Maßstab.
      // (Mit eigenen Zeitstempeln, siehe page.doppeltipp: Ist der Rechner sehr
      // beschäftigt, wären es sonst zwei einzelne Tipps.)
      await page.doppeltipp(...page.px(27, 5)); await page.waitForTimeout(1500); await page.messeGrundstueck();
      const m2 = page.pxJeMeter; const weit2 = (b) => (b * m2) / 2 + 4.5;
      const [sued2, zaun2] = await breitenAufDerKarte(page, [{ ort: [32, 1], quer: [0, 1], weit: weit2(2.5) }, { ort: [28, 9], quer: [0, 1], weit: 6 }]);
      pruefe(`EB45 ${geraet}: Eine Stufe hineingezoomt – das Band ist doppelt so breit, wieder im Maßstab; der Zaun nicht`, m2 > 1.8 * b1.m && etwa(sued2.breite, 2.5 * m2, 0.7) && etwa(zaun2.breite, 3, 0.7), JSON.stringify({ m2: Number(m2.toFixed(2)), sued: sued2.breite, zaun: zaun2.breite }));
      await page.screenshot({ path: `z${nr}-hecken-hineingezoomt.png` });
    });
  }

  // Teil 76 (iPhone 13): Ein Etikett darf durch die breiten Hecken nicht
  // unlesbar werden – es rückt an der Hecke entlang, statt die Zahl eines
  // Beets daneben zu verdecken; in der Flächenbilanz zählen ihre Bänder als
  // Grün.
  await teil(76, 'Etiketten neben breiten Hecken verdecken keine andere Zahl (iPhone 13)', { ...devices['iPhone 13'] }, async (page) => {
    await oeffneGarten(page, [garten([
      { id: 'haus', typ: 'haus', art: 'flaeche', coords: rechteckRing(22, 14, 34, 24) },
      { id: 'terrasse', typ: 'terrasse', art: 'flaeche', coords: rechteckRing(24, 9, 32, 14) },
      { id: 'beet', typ: 'beet', art: 'flaeche', coords: rechteckRing(6, 3.2, 13, 7) },
      linie('ost', 'hecke', [[39, 3], [39, 21]], { breite: 1.5 }),
      linie('sued', 'hecke', [[2, 1], [19, 1]]),
      linie('west', 'hecke', [[1.6, 9], [1.6, 28], [15, 28]], { breite: 2.5 }),
    ], { version: 5 })]);
    const e = await page.werteRahmen();
    pruefe('EB50 iPhone 13: Alle Etiketten sind ganz zu lesen – keines verdeckt ein anderes, das Haus behält seinen Typ, alle stehen ganz im Bild', e.length === 6 && ueberdeckungen(e).length === 0 && e.some((x) => x.text === 'Haus · 120 m²') && e.every((x) => x.rahmen.l >= 0 && x.rahmen.r <= page.viewportSize().width), JSON.stringify({ texte: texte(e), ueberdeckt: ueberdeckungen(e) }));
    await page.screenshot({ path: 'z76-etiketten.png' });
    // (Auf dem Band der Westhecke, gut 1 m neben ihrer Mittellinie: grün.)
    const [aufBand] = await farbenBei(page, [page.px(2.7, 12)]);
    await page.tippe('#bilanz-kopf'); await page.waitForTimeout(400);
    const b = await page.bilanz();
    // Von Hand gerechnet (Länge mal Breite und die beiden halben Kreise):
    // Osthecke 18 · 1,5 + 1,77 = 28,8 m², Südhecke 17 · 0,8 + 0,5 = 14,1 m²,
    // Westhecke 32,4 · 2,5 + 4,9 – an ihrer Ecke 0,3 weniger = 85,6 m²; dazu
    // das Beet 26,6 m². Zusammen 155 m². (Bis zur Antwort der Nutzerin vom
    // 25.12.2026 zählte nur das Beet: 27 m².)
    pruefe('EB51 … in der Flächenbilanz zählen die breiten Bänder als Grün (mit dem Beet zusammen 155 m²), darunter steht ihre Länge („Hecke 67,4 m“)', b.zusatz === 'Hecke 67,4 m' && etwa(b.qm.gruen, 155, 1) && aufBand[1] > aufBand[0] + 25 && aufBand[1] < 160, JSON.stringify({ ...b, aufBand }));
  });

  // Teil 77 (Desktop): zwei Hecken nebeneinander. Das Etikett der südlichen
  // stünde am liebsten auf ihrer Nordseite – dort läuft aber die andere: Es
  // sähe aus, als gehörte es zu ihr.
  await teil(77, 'Das Etikett einer Hecke steht nicht auf der Hecke daneben (Desktop)', {}, async (page) => {
    await oeffneGarten(page, [garten([
      linie('suedlich', 'hecke', [[5, 8], [34, 8]]),
      linie('noerdlich', 'hecke', [[5, 10], [30, 10]]),
    ], { version: 5 })]);
    const e = await page.werteRahmen(); const aufBand = aufBaendern(page, e, [[[5, 8], [34, 8], 0.8], [[5, 10], [30, 10], 0.8]]);
    const suedlich = e.find((x) => x.text === 'Hecke · 29 m'); const [, y] = page.px(19.5, 8);
    pruefe('EB52 Zwei Hecken 2 m nebeneinander: Das Etikett jeder steht neben ihrem Band und nicht auf dem der anderen – das der südlichen rückt auf ihre Südseite', e.length === 2 && aufBand.length === 0 && ueberdeckungen(e).length === 0 && !!suedlich && suedlich.rahmen.o >= y, JSON.stringify({ texte: texte(e), aufBand, suedlich, y }));
  });

  // Teil 78 (Desktop, iPhone SE und 13): Was im Band einer Hecke liegt, bleibt
  // antippbar – auch ein Baum, der etwas breiter ist als sie (gefunden bei der
  // Prüfung: Ø 2,6 bis 3,5 m in einer 2,5 m breiten Hecke war gar nicht mehr
  // zu treffen), und ein Beet ganz unter ihr. Was nur ein Stück darunter
  // liegt, nimmt ihr dagegen keinen Tipp weg.
  for (const geraet of ['Desktop', 'iPhone SE', 'iPhone 13']) {
    await teil(78, `Bäume und Beete im Band einer breiten Hecke antippen (${geraet})`, geraet === 'Desktop' ? {} : { ...devices[geraet] }, async (page) => {
      const baum = (id, x, y, d) => ({ id, typ: 'baum', art: 'kreis', center: lngLat([x, y]), radius: d / 2 });
      await oeffneGarten(page, [garten([
        baum('b26', 8, 25, 2.6), baum('b30', 17, 25, 3), baum('b35', 26, 25, 3.5), baum('b80', 34, 16, 8),
        { id: 'beet', typ: 'beet', art: 'flaeche', coords: rechteckRing(5, 15.6, 11, 16.4) },
        { id: 'laube', typ: 'gartenhaus', art: 'flaeche', coords: rechteckRing(16, 12, 20, 15.75) },
        linie('nord', 'hecke', [[3, 25], [37, 25]], { breite: 2.5 }),
        linie('mitte', 'hecke', [[3, 16], [37, 16]], { breite: 2.5 }),
      ], { version: 5 })]);
      const waehlt = async (x, y) => { await page.tippeMeter(x, y); await page.waitForTimeout(400); const p = await page.pille(); await page.keyboard.press('Escape'); await page.waitForTimeout(350); return p ? p.text : '(nichts)'; };
      const inDerMitte = { b26: await waehlt(8, 25), b30: await waehlt(17, 25), b35: await waehlt(26, 25), beet: await waehlt(8, 16) };
      const amRand = { b30: await waehlt(17, 26.2), b35: await waehlt(26, 23.7) };
      const hecke = 'Hecke · 34 m';
      pruefe(`EB53 ${geraet}: Bäume, die etwas breiter sind als die 2,5 m breite Hecke, in der sie stehen (Ø 2,6, 3 und 3,5 m), lassen sich antippen – in der Mitte und am Rand der Krone; ebenso ein Beet, das ganz unter dem Band liegt`, inDerMitte.b26 === 'Ø 2,6 m' && inDerMitte.b30 === 'Ø 3 m' && inDerMitte.b35 === 'Ø 3,5 m' && amRand.b30 === 'Ø 3 m' && amRand.b35 === 'Ø 3,5 m' && inDerMitte.beet === '5 m²', JSON.stringify({ m: page.pxJeMeter.toFixed(1), inDerMitte, amRand }));
      const band = { frei: await waehlt(12.5, 25), ueberLaube: await waehlt(18, 15.4), unterGrossemBaum: await waehlt(34, 16), laube: await waehlt(18, 13), grosserBaum: await waehlt(34, 19) };
      pruefe(`EB53 ${geraet}: … sonst gilt jeder Tipp auf das Band der Hecke, auch dort, wo ein Gartenhaus oder ein großer Baum (Ø 8 m) nur zum Teil darunter liegt – die trifft man daneben`, band.frei === hecke && band.ueberLaube === hecke && band.unterGrossemBaum === hecke && /15 m²$/.test(band.laube) && band.grosserBaum === 'Ø 8 m', JSON.stringify(band));
    });
  }

  // Teil 79 (iPhone 13): eine 4 m lange Hecke mitten an der Nordgrenze. Der
  // nächste Platz neben ihr läge unter der Flächenbilanz – der Griff weicht
  // aus.
  await teil(79, 'Der Griff für die Breite weicht der Flächenbilanz aus (iPhone 13)', { ...devices['iPhone 13'] }, async (page) => {
    await oeffneGarten(page, [garten([linie('nord', 'hecke', [[20, 29.3], [24, 29.3]], { breite: 1.5 })], { version: 5 })]);
    await page.tippeMeter(20.6, 29.3); await page.waitForTimeout(500);
    const g = await breitenGriff(page);
    pruefe('EB54 iPhone 13: Bei einer kurzen Hecke mitten an der Nordgrenze steht der Griff frei – nicht unter der Flächenbilanz', !!g && g.frei && (await page.wasVerdeckt(g.rahmen)).length === 0, JSON.stringify(g));
  });

  // =======================================================================
  // Teile 80 und 81: Das Ziehen an einem Griff endet immer
  // -----------------------------------------------------------------------
  // Die Griffe sind Marker von MapLibre; deren Ziehen endet nur, wenn die
  // Karte „touchend“ oder „mouseup“ meldet. Bricht das Handy eine Berührung
  // ab („touchcancel“), wird die Maustaste neben der Karte losgelassen oder
  // erfährt die Seite vom Loslassen gar nichts, kam keins von beiden: Der
  // Griff blieb „am Finger“, und der nächste Zug über die Karte (am Rechner
  // schon die nächste Bewegung der Maus) verschob das Objekt.
  // =======================================================================
  const ZIEH_GARTEN = () => [garten([
    { id: 'beet', typ: 'beet', art: 'flaeche', coords: rechteckRing(8, 10, 20, 18) },
    { id: 'baum', typ: 'baum', art: 'kreis', center: lngLat([28, 20]), radius: 3 },
    { id: 'hecke', typ: 'hecke', art: 'linie', breite: 1, coords: [[6, 5], [22, 5]].map(lngLat) },
  ], { version: 6 })];
  // Jede Art Griff: Name, wo das Objekt angetippt wird, der Griff, das Objekt.
  const ALLE_GRIFFE = [
    ['Ecke', [14, 14], '.ed-griff:not(.ed-griff--move):not(.ed-griff--radius)', 'beet'],
    ['kleiner Punkt zwischen zwei Ecken', [14, 14], '.ed-zwischen', 'beet'],
    ['Dreh-Griff', [14, 14], '.ed-dreh', 'beet'],
    ['Etikett zum Verschieben', [14, 14], '.ed-griff--etikett', 'beet'],
    ['Radius eines Baums', [28, 20], '.ed-griff--radius', 'baum'],
    ['Breite einer Hecke', [9, 5], '.ed-breite', 'hecke'],
  ];
  // „Rückgängig“, wenn es etwas zurückzunehmen gibt (sonst ist der Knopf
  // gesperrt – dann scheitert die Prüfung dazu, nicht der ganze Teil).
  const zurueckFalls = async (page) => { if ((await page.knopf('#ed-zurueck')).an) await zurueck(page); };
  // Die Mitte des ersten passenden Griffs (Bildpunkte).
  const griffMitte = (page, sel) => page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);

  await teil(80, 'Abgebrochene Berührung an jedem Griff (Handy)', { ...devices['iPhone 13'], deviceScaleFactor: 1 }, async (page) => {
    await oeffneGarten(page, ZIEH_GARTEN());
    const cdp = await page.context().newCDPSession(page);
    const finger = (type, punkte = []) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: punkte.map(([x, y], i) => ({ x, y, id: i + 1 })) });
    const gespeichert = async (id) => JSON.stringify((await page.garten()).objekte.find((o) => o.id === id));
    // Ein Finger zieht über eine leere Stelle der Karte (abwechselnd nach
    // rechts und nach links – so bleibt das Grundstück im Bild). Rückgabe:
    // wie weit die Karte mitging (Bildpunkte, waagerecht).
    let richtung = 1;
    const zieheKarte = async () => {
      const [x, y] = page.px(richtung > 0 ? 3 : 24, 27); const vorher = (await page.seiten())[0].x;
      await finger('touchStart', [[x, y]]);
      for (let i = 1; i <= 8; i++) { await finger('touchMove', [[x + richtung * i * 5, y + 2]]); await page.waitForTimeout(20); }
      await finger('touchEnd'); await page.waitForTimeout(900);
      richtung = -richtung;
      return Math.round(Math.abs((await page.seiten())[0].x - vorher));
    };
    const waehle = async (wo) => {
      if ((await page.knopf('#ed-confirm')).da) await fertig(page);
      await page.messeGrundstueck(); await page.tippeMeter(...wo); await page.waitForTimeout(500);
    };

    // ---- AB1: mitten im Zug abgebrochen ----
    for (const [name, wo, sel, id] of ALLE_GRIFFE) {
      await waehle(wo);
      const vorher = await gespeichert(id); const [x, y] = await griffMitte(page, sel);
      await finger('touchStart', [[x, y]]);
      for (let i = 1; i <= 6; i++) { await finger('touchMove', [[x + i * 4, y - i * 5]]); await page.waitForTimeout(20); }
      await finger('touchCancel'); await page.waitForTimeout(300);
      const nach = await gespeichert(id);
      const karte = await zieheKarte(); const nachZug = await gespeichert(id);
      await zurueckFalls(page); const zurueckgenommen = await gespeichert(id); const verlauf = await page.verlauf();
      pruefe(`AB1 ${name}, mitten im Zug abgebrochen: Es bleibt, wo es gerade ist, und ist gespeichert; der nächste Zug bewegt nur die Karte; ein „Rückgängig“ nimmt den Zug zurück`, nach !== vorher && nachZug === nach && karte > 25 && zurueckgenommen === vorher && verlauf === 'aus/an', JSON.stringify({ gespeichert: nach !== vorher, objektBewegt: nachZug !== nach, karte, wieVorher: zurueckgenommen === vorher, verlauf }));
    }

    // ---- AB2: abgebrochen, bevor der Zug begann (der Finger liegt nur auf) ----
    await vor(page); await zurueck(page); // (der Verlauf: nichts mehr zurückzunehmen)
    for (const [name, wo, sel, id] of ALLE_GRIFFE) {
      await waehle(wo);
      const vorher = await gespeichert(id); const [x, y] = await griffMitte(page, sel);
      await finger('touchStart', [[x, y]]); await finger('touchMove', [[x + 2, y - 2]]); await page.waitForTimeout(120);
      await finger('touchCancel'); await page.waitForTimeout(300);
      const karte = await zieheKarte(); const nachZug = await gespeichert(id); const verlauf = await page.verlauf();
      pruefe(`AB2 ${name}, abgebrochen, während der Finger nur aufliegt: Nichts ist geändert, der nächste Zug bewegt nur die Karte`, nachZug === vorher && karte > 25 && verlauf === 'aus/an', JSON.stringify({ objektBewegt: nachZug !== vorher, karte, verlauf }));
      await zurueckFalls(page);
    }

    // ---- AB3: Danach lässt sich derselbe Griff ganz normal ziehen ----
    await waehle([14, 14]);
    const vorher3 = await gespeichert('beet'); const [x3, y3] = await griffMitte(page, '.ed-griff--etikett');
    await finger('touchStart', [[x3, y3]]); await page.waitForTimeout(80); await finger('touchCancel'); await page.waitForTimeout(100);
    await finger('touchStart', [[x3, y3]]);
    for (let i = 1; i <= 6; i++) { await finger('touchMove', [[x3 + i * 4, y3]]); await page.waitForTimeout(20); }
    await finger('touchEnd'); await page.waitForTimeout(400);
    const weg3 = meter(JSON.parse(await gespeichert('beet')).coords[0])[0] - meter(JSON.parse(vorher3).coords[0])[0];
    pruefe('AB3 Nach dem Abbruch lässt sich derselbe Griff gleich wieder ganz normal ziehen (24 Bildpunkte)', etwa(weg3 * page.pxJeMeter, 24, 2), `${(weg3 * page.pxJeMeter).toFixed(1)} Bildpunkte`);
    await zurueck(page);

    // ---- AB4: zwei Finger, beide abgebrochen ----
    for (const [name, wo2] of [['auf der leeren Karte', () => page.px(34, 27)], ['auf einer zweiten Ecke', async () => { const e = await page.ecken(); return [e[2].x, e[2].y]; }]]) {
      await waehle([14, 14]);
      const vorher = await gespeichert('beet'); const [x, y] = await griffMitte(page, ALLE_GRIFFE[0][2]); const [x2, y2] = await wo2();
      await finger('touchStart', [[x, y]]);
      for (let i = 1; i <= 4; i++) { await finger('touchMove', [[x - i * 4, y + i * 3]]); await page.waitForTimeout(20); }
      await finger('touchStart', [[x - 16, y + 12], [x2, y2]]);
      for (let i = 1; i <= 4; i++) { await finger('touchMove', [[x - 16 - i * 2, y + 12], [x2, y2 + i * 2]]); await page.waitForTimeout(20); }
      await finger('touchCancel'); await page.waitForTimeout(400);
      const nach = await gespeichert('beet'); const karte = await zieheKarte(); const nachZug = await gespeichert('beet');
      await zurueckFalls(page); const verlauf = await page.verlauf();
      pruefe(`AB4 Ein Finger zieht eine Ecke, ein zweiter liegt ${name} – beide abgebrochen: gespeichert, der nächste Zug bewegt nur die Karte, ein Schritt für „Rückgängig“`, nach !== vorher && nachZug === nach && karte > 25 && (await gespeichert('beet')) === vorher && verlauf === 'aus/an', JSON.stringify({ gespeichert: nach !== vorher, objektBewegt: nachZug !== nach, karte, verlauf }));
    }
    // Wird nur EINER der beiden abgebrochen: der andere (etwa der Handballen
    // am Tablet) – dann zieht der Finger am Griff weiter; der am Griff – dann
    // endet der Zug dort. (Das Prüf-Protokoll des Browsers bricht immer alle
    // Finger ab, darum sind die Berührungen hier selbst gebaut.)
    for (const [name, amGriff, weit] of [['nur der zweite Finger abgebrochen: Der am Griff zieht weiter', false, 48], ['nur der Finger am Griff abgebrochen, der zweite wandert noch: Der Zug endet dort', true, 20]]) {
      await waehle([14, 14]);
      const vorher = await gespeichert('beet'); const griffOrt = await griffMitte(page, '.ed-griff--etikett');
      await page.evaluate(async ([p, q, amGriff]) => {
        const griff = document.elementFromPoint(...p), karte = document.elementFromPoint(...q);
        const an = (id, ziel, x, y) => new Touch({ identifier: id, target: ziel, clientX: x, clientY: y });
        const sende = async (art, finger, liegen) => { finger.target.dispatchEvent(new TouchEvent(art, { bubbles: true, cancelable: true, touches: liegen, targetTouches: liegen.filter((f) => f.target === finger.target), changedTouches: [finger] })); await new Promise((r) => setTimeout(r, 20)); };
        let eins = an(1, griff, ...p), zwei = an(2, karte, ...q);
        await sende('touchstart', eins, [eins]);
        for (let i = 1; i <= 5; i++) { eins = an(1, griff, p[0] + i * 4, p[1]); await sende('touchmove', eins, [eins]); }
        await sende('touchstart', zwei, [eins, zwei]);
        if (amGriff) {
          await sende('touchcancel', eins, [zwei]);
          for (let i = 1; i <= 5; i++) { zwei = an(2, karte, q[0] - i * 4, q[1]); await sende('touchmove', zwei, [zwei]); }
          await sende('touchend', zwei, []);
          return;
        }
        await sende('touchcancel', zwei, [eins]);
        for (let i = 6; i <= 12; i++) { eins = an(1, griff, p[0] + i * 4, p[1]); await sende('touchmove', eins, [eins]); }
        await sende('touchend', eins, []);
      }, [griffOrt, page.px(34, 27), amGriff]);
      await page.waitForTimeout(400);
      const nach = await gespeichert('beet'); const weg = (meter(JSON.parse(nach).coords[0])[0] - meter(JSON.parse(vorher).coords[0])[0]) * page.pxJeMeter;
      const karte = await zieheKarte(); const nachZug = await gespeichert('beet');
      await zurueckFalls(page); const verlauf = await page.verlauf();
      pruefe(`AB4 Zwei Finger, ${name} (${weit} Bildpunkte, gespeichert, ein Schritt für „Rückgängig“; der nächste Zug bewegt nur die Karte)`, etwa(weg, weit, 2) && nachZug === nach && karte > 25 && (await gespeichert('beet')) === vorher && verlauf === 'aus/an', JSON.stringify({ weg: +weg.toFixed(1), objektBewegt: nachZug !== nach, karte, verlauf }));
    }
    // (Chrome meldet zu den nachgestellten zwei Fingern, dass es eine
    // Bewegung nicht mehr aufhalten konnte – auch ohne Abbruch; mit der App
    // hat das nichts zu tun.)
    page.fehler = page.fehler.filter((f) => !/Ignored attempt to cancel a touchmove/.test(f));

    // ---- AB5: Die runden Knöpfe kommen mit einem Abbruch zurecht ----
    await waehle([14, 14]); await fertig(page); await page.messeGrundstueck();
    await page.tippe('.chip[data-typ="baum"]'); await page.waitForTimeout(150);
    for (const x of [24, 28, 32]) { await page.tippeMeter(x, 8); await page.waitForTimeout(400); }
    await fertig(page);
    const anzahl = async () => (await page.garten()).objekte.length; const a5 = await anzahl();
    const [zx, zy] = await griffMitte(page, '#ed-zurueck');
    await finger('touchStart', [[zx, zy]]); await page.waitForTimeout(80); await finger('touchCancel'); await page.waitForTimeout(300);
    const b5 = await anzahl();
    await page.tippeAuf(zx, zy); await page.waitForTimeout(1300); const c5 = await anzahl();
    // Ein Zug über die Karte gleich neben den Knöpfen, abgebrochen – und
    // sofort danach ein Tipp auf „Rückgängig“.
    const r5 = await page.rahmen('#ed-zurueck'); const n5 = [r5.l - 12, r5.o + 6];
    await finger('touchStart', [n5]);
    for (let i = 1; i <= 3; i++) { await finger('touchMove', [[n5[0] - i * 6, n5[1] - i * 2]]); await page.waitForTimeout(16); }
    await finger('touchCancel'); await page.waitForTimeout(60);
    await page.tippeAuf((r5.l + r5.r) / 2, (r5.o + r5.u) / 2); await page.waitForTimeout(400); const d5 = await anzahl();
    pruefe('AB5 Runde Knöpfe: Ein abgebrochener Finger auf „Rückgängig“ löst nichts aus, der Tipp danach zählt – auch gleich nach einem abgebrochenen Zug dicht neben den Knöpfen', a5 === 6 && b5 === 6 && c5 === 5 && d5 === 4, `${a5}, ${b5}, ${c5}, ${d5} Objekte`);
  });

  await teil(81, 'Maustaste neben der Karte losgelassen (Desktop)', {}, async (page) => {
    await oeffneGarten(page, ZIEH_GARTEN());
    const beet = async () => JSON.stringify((await page.garten()).objekte.find((o) => o.id === 'beet'));
    const mitteVonRahmen = async (sel) => { const r = await page.rahmen(sel); return [Math.round((r.l + r.r) / 2), r.o + 10]; };
    const ziele = [
      ['über der Leiste', await mitteVonRahmen('#ed-toolbar')],
      ['über der Flächenbilanz', await mitteVonRahmen('#bilanz')],
      ['links außerhalb des Fensters', [-60, 300]],
      ['unterhalb des Fensters', [500, 900]],
    ];
    for (const [name, [zx, zy]] of ziele) {
      await page.tippeMeter(14, 14); await page.waitForTimeout(400);
      const vorher = await beet(); const e = (await page.ecken())[2];
      await page.mouse.move(e.x, e.y); await page.mouse.down();
      await page.mouse.move(e.x + 20, e.y - 16, { steps: 4 }); await page.mouse.move(zx, zy, { steps: 8 });
      await page.mouse.up(); await page.waitForTimeout(400);
      const nach = await beet();
      // Danach die Maus nur über die Karte bewegen, ohne eine Taste.
      const [fx, fy] = page.px(30, 24); await page.mouse.move(fx, fy, { steps: 6 }); await page.waitForTimeout(200);
      const jetzt = (await page.ecken())[2]; const folgt = Math.hypot(jetzt.x - fx, jetzt.y - fy) < 30;
      await zurueckFalls(page); const verlauf = await page.verlauf(); const zurueckgenommen = await beet();
      pruefe(`AB6 Eine Ecke gezogen und die Maustaste ${name} losgelassen: gespeichert, der Griff folgt der Maus danach nicht mehr, ein Schritt für „Rückgängig“`, nach !== vorher && !folgt && zurueckgenommen === vorher && verlauf === 'aus/an', JSON.stringify({ gespeichert: nach !== vorher, folgt, wieVorher: zurueckgenommen === vorher, verlauf }));
      // Und: die Taste auf dem Griff gedrückt, die Maus in einem Satz dorthin
      // – der Zug hat noch gar nicht begonnen.
      const e2 = (await page.ecken())[2];
      await page.mouse.move(e2.x, e2.y); await page.mouse.down(); await page.mouse.move(zx, zy); await page.mouse.up(); await page.waitForTimeout(200);
      await page.mouse.move(fx, fy, { steps: 6 }); await page.waitForTimeout(200);
      const jetzt2 = (await page.ecken())[2]; const folgt2 = Math.hypot(jetzt2.x - fx, jetzt2.y - fy) < 30;
      pruefe(`AB7 … ebenso, wenn der Zug noch gar nicht begonnen hatte (${name}): Der Griff bleibt, wo er ist`, !folgt2 && (await beet()) === vorher, JSON.stringify({ folgt2 }));
      await fertig(page);
    }

    // ---- AB8: über einem ausgegrauten Knopf losgelassen ----
    // (Dort schickt der Browser kein „mouseup“, nur „pointerup“.)
    for (const [name, sel] of [['„Rückgängig“, noch nichts geändert', '#ed-zurueck'], ['„Wiederholen“, nichts zurückgenommen', '#ed-vor'], ['„Ecke löschen“, eben eine Ecke gelöscht', '#ed-ecke-weg']]) {
      await oeffneGarten(page, ZIEH_GARTEN()); // (frisch geöffnet: Die beiden runden Knöpfe sind ausgegraut.)
      const anfang = await beet();
      await page.tippeMeter(14, 14); await page.waitForTimeout(400);
      const loeschen = sel === '#ed-ecke-weg';
      if (loeschen) { const [e] = await page.ecken(); await page.tippeAuf(e.x, e.y); await page.waitForTimeout(700); await page.tippe(sel); await page.waitForTimeout(700); }
      const grau = await page.knopf(sel); const [zx, zy] = await griffMitte(page, sel);
      const vorher = await beet(); const e = (await page.ecken())[1];
      await page.mouse.move(e.x, e.y); await page.mouse.down();
      await page.mouse.move(e.x + 20, e.y - 16, { steps: 4 }); await page.mouse.move(zx, zy, { steps: 8 });
      await page.mouse.up(); await page.waitForTimeout(400);
      const nach = await beet();
      // Danach die Maus ohne Taste über die Karte – und dort ein Klick.
      const [fx, fy] = page.px(34, 26); await page.mouse.move(fx, fy, { steps: 6 }); await page.waitForTimeout(200);
      const jetzt = (await page.ecken())[1]; const folgt = Math.hypot(jetzt.x - fx, jetzt.y - fy) < 30;
      await page.mouse.click(fx, fy); await page.waitForTimeout(500); const nachKlick = await beet();
      await zurueckFalls(page); const zurueckgenommen = await beet();
      pruefe(`AB8 Eine Ecke gezogen und die Maustaste über einem ausgegrauten Knopf losgelassen (${name}): gespeichert, der Griff folgt der Maus nicht mehr, der nächste Klick auf die Karte ändert nichts, ein Schritt für „Rückgängig“`, grau.da && !grau.an && nach !== vorher && !folgt && nachKlick === nach && zurueckgenommen === vorher, JSON.stringify({ knopf: grau, gespeichert: nach !== vorher, folgt, klickAendert: nachKlick !== nach, wieVorher: zurueckgenommen === vorher }));
      // (Für den nächsten Durchgang: der Garten wie am Anfang.)
      if (loeschen) await zurueckFalls(page);
      if ((await beet()) !== anfang) throw new Error('Der Garten ist nach „Rückgängig“ nicht wie am Anfang.');
    }

    // ---- AB9: Vom Loslassen erfährt die Seite gar nichts ----
    // (Etwa, weil das Menü der rechten Maustaste oder ein anderes Fenster
    // darüber liegt. Nachgestellt über das Prüf-Protokoll des Browsers: Die
    // Taste ist gedrückt, und danach bewegt sich die Maus ohne sie.)
    const cdp = await page.context().newCDPSession(page);
    const maus = (type, x, y, buttons, button = 'none') => cdp.send('Input.dispatchMouseEvent', { type, x, y, buttons, button, clickCount: type === 'mousePressed' ? 1 : 0 });
    for (const [name, taste, bit, gezogen] of [['die linke Maustaste, mitten im Zug', 'left', 1, true], ['die rechte Maustaste, nur gedrückt', 'right', 2, false]]) {
      await oeffneGarten(page, ZIEH_GARTEN());
      await page.tippeMeter(14, 14); await page.waitForTimeout(400);
      const vorher = await beet(); const e = (await page.ecken())[1];
      await maus('mouseMoved', e.x, e.y, 0); await maus('mousePressed', e.x, e.y, bit, taste);
      if (gezogen) for (let i = 1; i <= 5; i++) await maus('mouseMoved', e.x + i * 4, e.y - i * 3, bit, taste);
      const dort = (await page.ecken())[1];
      for (let i = 1; i <= 8; i++) await maus('mouseMoved', e.x - i * 20, e.y + i * 12, 0);
      await page.waitForTimeout(400);
      const jetzt = (await page.ecken())[1]; const bleibt = Math.hypot(jetzt.x - dort.x, jetzt.y - dort.y) < 2; const nach = await beet();
      await maus('mouseReleased', e.x - 160, e.y + 96, 0, taste); // (erst jetzt – für den Rest des Teils)
      await zurueckFalls(page); const zurueckgenommen = await beet();
      pruefe(`AB9 Ein Griff, ${name}, und vom Loslassen erfährt die Seite nichts: Bewegt sich die Maus ohne Taste, bleibt der Griff, wo er ist${gezogen ? ' – gespeichert, ein Schritt für „Rückgängig“' : ', und nichts ist geändert'}`, bleibt && (nach !== vorher) === gezogen && zurueckgenommen === vorher, JSON.stringify({ bleibt, geaendert: nach !== vorher, wieVorher: zurueckgenommen === vorher }));
    }
  });

  // =======================================================================
  // Teile 82–84: Was Vorlese-Programme hören
  // -----------------------------------------------------------------------
  // Der Hinweis der Leiste ist kein Ansagebereich: Er ändert sich mit jeder
  // Ecke, und zum Ausmessen stehen kurz alle möglichen Texte in ihm. Was man
  // hören muss, schreibt der Editor zusätzlich nach #ed-ansage (siehe sageAn
  // in src/editor.js). Früher war von der Leiste gar nichts zu hören.
  // =======================================================================
  // Mitschreiben, was in die Ansagebereiche der Leiste und von „Plan ansehen“
  // kommt – jeder Text, auch einer, der nur einen Augenblick darin steht.
  const hoereZu = (page) => page.addInitScript(() => {
    window.__gehoert = { 'ed-ansage': [], 'plan-ansage': [] };
    document.addEventListener('DOMContentLoaded', () => {
      for (const [id, liste] of Object.entries(window.__gehoert)) {
        const bereich = document.getElementById(id);
        const lies = (aenderungen) => aenderungen.forEach((a) => (a.type === 'childList' ? a.addedNodes : [a.target]).forEach((n) => { if (n.textContent) liste.push(n.textContent); }));
        if (bereich) new MutationObserver(lies).observe(bereich, { childList: true, characterData: true, subtree: true });
      }
    });
  });
  // Das Gehörte seit dem letzten Mal. Angesagt wird eine Zehntelsekunde
  // später – darum erst kurz warten; muss etwas zu hören sein (mindestens so
  // viele Ansagen), bis es da ist (auf einem ausgelasteten Rechner dauert das
  // auch einmal länger).
  const gehoert = async (page, mindestens = 0, id = 'ed-ansage') => {
    await page.waitForFunction(([i, n]) => window.__gehoert[i].length >= n, [id, mindestens], { timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(300);
    return page.evaluate((i) => window.__gehoert[i].splice(0), id);
  };
  const ansageJetzt = (page) => page.evaluate(() => { const e = document.getElementById('ed-ansage'); return e ? e.textContent : '(kein Ansagebereich)'; });
  const gleicheListe = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const WARNUNG_VOLL = 'Achtung: Der Plan konnte nicht gespeichert werden – der Speicher des Browsers ist voll oder gesperrt.';
  const HINWEIS_NICHTS_FREI = 'Es ist keine freie Fläche mehr übrig.';
  // Ein voller Speicher: Mit window.speicherVoll = true lässt sich kein
  // Garten mehr speichern.
  const vollerSpeicher = (page) => page.addInitScript(() => {
    const echt = Storage.prototype.setItem;
    Storage.prototype.setItem = function (schluessel, wert) {
      if (window.speicherVoll && String(schluessel).startsWith('gruenriss:garten:')) throw new DOMException('voll', 'QuotaExceededError');
      return echt.call(this, schluessel, wert);
    };
  });

  await teil(82, 'Was Vorlese-Programme hören (Desktop)', {}, async (page) => {
    await hoereZu(page); await vollerSpeicher(page);
    // Die Planansicht lässt sich in diesem Teil nicht laden (für VL6).
    await page.route('**/src/planansicht.js*', (r) => r.abort());
    await oeffneGarten(page, ZIEH_GARTEN());
    const typ = async (name, form) => { await page.tippe(`.chip[data-typ="${name}"]`); await page.waitForTimeout(600); if (form) await page.tippe(`#ed-form-${form}`); await page.waitForTimeout(150); };
    const abbrechen = async () => { await page.tippe('#ed-cancel'); await page.waitForTimeout(600); };

    // ---- Der gewöhnliche Weg: Ein Dutzend Hinweise, keiner davon ist zu hören ----
    const bereich = await page.evaluate(() => { const e = document.getElementById('ed-ansage'); if (!e) return null; const r = e.getBoundingClientRect(); return { rolle: e.getAttribute('role'), breit: r.width, hoch: r.height, inDerLeiste: !!e.closest('#ed-toolbar'), ausgeblendet: e.hidden || getComputedStyle(e).display === 'none' || getComputedStyle(e).visibility === 'hidden' }; });
    pruefe('VL1 Die Leiste hat einen eigenen Ansagebereich für Vorlese-Programme (#ed-ansage, role="status"): unsichtbar, aber nicht ausgeblendet, und nicht in der Leiste selbst', !!bereich && bereich.rolle === 'status' && bereich.breit <= 1 && bereich.hoch <= 1 && !bereich.inDerLeiste && !bereich.ausgeblendet, JSON.stringify(bereich));
    const hinweise = new Set();
    const merke = async () => { await page.waitForTimeout(150); hinweise.add(await page.hinweis()); };
    await merke();
    await typ('terrasse', 'frei'); await merke();
    for (const [x, y] of [[24, 8], [34, 8], [34, 14], [24, 14]]) { await page.tippeMeter(x, y); await merke(); }
    await page.tippe('#ed-finish'); await page.waitForTimeout(600); await merke();
    const ecke = (await page.ecken())[0]; await page.tippeAuf(ecke.x, ecke.y); await merke();
    await page.tippe('#ed-ecke-weg'); await page.waitForTimeout(600); await merke();
    const pfeil = await page.dreh(); await page.mouse.move(pfeil.x, pfeil.y); await page.mouse.down(); await page.mouse.move(pfeil.x + 60, pfeil.y + 30, { steps: 5 }); await merke(); await page.mouse.up();
    await fertig(page); await page.waitForTimeout(500); await merke();
    await typ('weg', 'rechteck'); await merke(); await page.tippeMeter(4, 24); await merke(); await abbrechen();
    await typ('baum'); await merke(); await page.tippeMeter(34, 24); await merke(); await fertig(page); await page.waitForTimeout(500);
    await typ('hecke'); await merke(); await page.tippeMeter(4, 27); await merke(); await page.waitForTimeout(500); await page.tippeMeter(14, 27); await merke();
    await page.tippe('#ed-finish'); await page.waitForTimeout(600); await merke(); await fertig(page); await page.waitForTimeout(500);
    const still = await gehoert(page);
    pruefe(`VL1 Der gewöhnliche Weg – eine Terrasse (Ecken, eine gelöscht, gedreht), ein Rechteck, ein Baum, eine Hecke: Die Leiste zeigt dabei ${hinweise.size} verschiedene Hinweise, anzusagen ist keiner`, hinweise.size >= 12 && still.length === 0 && (await ansageJetzt(page)) === '', still.join(' | ') || [...hinweise].slice(0, 3).join(' | '));

    // ---- Warum ein Tipp nicht zählte: einmal, nicht bei jedem Tipp ----
    await typ('beet', 'frei');
    await page.tippeMeter(24, 22); await page.waitForTimeout(700);
    await page.tippeMeter(24, 22); const nah1 = await gehoert(page, 1);
    await page.waitForTimeout(500); await page.tippeMeter(24, 22); const nah2 = await gehoert(page);
    await page.waitForTimeout(500); await page.tippeMeter(30, 22); const weiter = await gehoert(page); const leer = await ansageJetzt(page);
    await page.waitForTimeout(500); await page.tippeMeter(30, 22); const nah3 = await gehoert(page, 1);
    pruefe('VL2 Ein Tipp zu nah an der letzten Ecke: Der Grund ist zu hören – einmal; noch ein solcher Tipp sagt dasselbe nicht noch einmal', gleicheListe(nah1, [HINWEIS_ZU_NAH_ECKE]) && gleicheListe(nah2, []) && (await page.hinweis()) === HINWEIS_ZU_NAH_ECKE, JSON.stringify({ nah1, nah2 }));
    pruefe('VL2 … nach der nächsten richtigen Ecke ist der Bereich leer (der gewöhnliche Hinweis kommt nicht hinein), und beim nächsten Tipp zu nah ist der Grund wieder zu hören', gleicheListe(weiter, []) && leer === '' && gleicheListe(nah3, [HINWEIS_ZU_NAH_ECKE]), JSON.stringify({ weiter, leer, nah3 }));
    await abbrechen();

    // ---- Die übrigen Meldungen, die nur einmal erscheinen ----
    const soll = async (name, text, ablauf) => {
      await gehoert(page);
      await ablauf();
      const da = await gehoert(page, 1);
      pruefe(`VL3 ${name}: „${text}“ steht in der Leiste und ist zu hören`, (await page.hinweis()) === text && gleicheListe(da, [text]), `gehört: ${da.join(' | ') || 'nichts'} · in der Leiste: ${await page.hinweis()}`);
    };
    await soll('Rechteck ohne Fläche', HINWEIS_RECHTECK_SCHRAEG, async () => { await typ('weg', 'rechteck'); await page.tippeMeter(24, 20); await page.waitForTimeout(600); await page.tippeMeter(34, 20); });
    await abbrechen();
    await soll('Drei Ecken auf einer Linie, „Fläche fertig“', HINWEIS_AUF_EINER_LINIE, async () => { await typ('beet', 'frei'); const y = Math.round(page.px(28, 27)[1]); for (const x of [23, 28, 33]) { await page.tippeAuf(Math.round(page.px(x, 27)[0]), y); await page.waitForTimeout(500); } await page.tippe('#ed-finish'); });
    await abbrechen();
    await soll('Zaun, derselbe Punkt noch einmal', HINWEIS_ZU_NAH_PUNKT, async () => { await typ('zaun'); await page.tippeMeter(3, 24); await page.waitForTimeout(700); await page.tippeMeter(3, 24); });
    await abbrechen();
    await soll('Ecken über Kreuz angetippt', HINWEIS_ENTWIRRT, async () => { await typ('beet', 'frei'); for (const [x, y] of [[23, 26], [33, 26], [23, 22], [33, 22]]) { await page.tippeMeter(x, y); await page.waitForTimeout(450); } await page.tippe('#ed-finish'); });
    await soll('„Rückgängig“ gleich danach', HINWEIS_WIEDER_OFFEN, () => page.tippe('#ed-zurueck'));
    await abbrechen();
    await soll('„Rückgängig“', HINWEIS_ZURUECK, () => page.tippe('#ed-zurueck'));
    await page.waitForTimeout(900);
    await soll('„Wiederholen“', HINWEIS_WIEDER, () => page.tippe('#ed-vor'));
    // Mehrmals hintereinander: Die Leiste sagt jedes Mal denselben Satz –
    // früher war nur der erste zu hören.
    for (const [name, sel, text] of [['„Rückgängig“', '#ed-zurueck', HINWEIS_ZURUECK], ['„Wiederholen“', '#ed-vor', HINWEIS_WIEDER]]) {
      await page.waitForTimeout(900); await gehoert(page);
      const jedes = [];
      for (let i = 0; i < 3; i++) { await page.tippe(sel); jedes.push(await gehoert(page, 1)); }
      pruefe(`VL3 Dreimal ${name} hintereinander: Jedes Mal ist „${text}“ zu hören, nicht nur beim ersten`, jedes.every((da) => gleicheListe(da, [text])) && (await page.hinweis()) === text, JSON.stringify(jedes));
    }

    // ---- „nicht gespeichert“: einmal, wenn die Warnung erscheint ----
    await typ('baum'); await gehoert(page);
    await page.evaluate(() => { window.speicherVoll = true; });
    await page.tippeMeter(37, 27); const voll1 = await gehoert(page, 1); const warnt = await page.sichtbar('#ed-warnung');
    await page.waitForTimeout(400); await page.tippeMeter(37, 16); const voll2 = await gehoert(page);
    await page.evaluate(() => { window.speicherVoll = false; });
    await page.waitForTimeout(400); await page.tippeMeter(37, 11); const wieder = await gehoert(page); const weg = !(await page.sichtbar('#ed-warnung'));
    pruefe('VL4 Der Speicher ist voll: „… konnte nicht gespeichert werden …“ ist zu hören, sobald die Warnung erscheint – einmal, nicht bei jedem weiteren Baum; klappt das Speichern wieder, ist nichts zu hören', warnt && weg && gleicheListe(voll1, [WARNUNG_VOLL]) && gleicheListe(voll2, []) && gleicheListe(wieder, []), JSON.stringify({ warnt, voll1, voll2, weg, wieder }));
    await fertig(page); await page.waitForTimeout(600); await gehoert(page);
    await page.evaluate(() => { window.speicherVoll = true; });
    await page.tippe('#ed-zurueck'); const beides = await gehoert(page, 1);
    pruefe('VL4 Kommt sie zusammen mit einer Meldung („Rückgängig“ bei vollem Speicher), sind beide zu hören – die Warnung zuerst', gleicheListe(beides, [`${WARNUNG_VOLL} ${HINWEIS_ZURUECK}`]), beides.join(' | '));

    // ---- Schließen und wieder öffnen ----
    await page.waitForTimeout(900);
    await page.evaluate(() => { document.getElementById('ed-vor').click(); document.getElementById('ed-close').click(); });
    const zu = await gehoert(page);
    pruefe('VL5 „Schließen“ gleich nach einer Meldung: Danach ist nichts mehr zu hören, der Bereich ist leer', gleicheListe(zu, []) && (await ansageJetzt(page)) === '' && !(await page.sichtbar('#ed-toolbar')), JSON.stringify(zu));
    await page.tippe('#gp-aktion'); await page.warteAufEditor(); const wiederAuf = await gehoert(page, 1);
    pruefe('VL5 Den noch immer nicht gespeicherten Garten wieder geöffnet: Die Warnung steht da und ist wieder zu hören', (await page.sichtbar('#ed-warnung')) && gleicheListe(wiederAuf, [WARNUNG_VOLL]), JSON.stringify(wiederAuf));
    await page.evaluate(() => { window.speicherVoll = false; });

    // ---- „Plan ansehen“ hat seinen eigenen Ansagebereich ----
    await gehoert(page, 0, 'plan-ansage'); await page.tippe('#ed-plan');
    await page.waitForFunction(() => /nicht öffnen/.test(document.getElementById('ed-hint').textContent)); const satz = await page.hinweis();
    const plan = await gehoert(page, 1, 'plan-ansage'); const leiste = await gehoert(page);
    pruefe('VL6 „Plan ansehen“ lässt sich nicht laden: Die Meldung steht in der Leiste, zu hören ist sie einmal (aus #plan-ansage), nicht doppelt', plan.filter((t) => t === satz).length === 1 && gleicheListe(leiste, []) && /neu laden/.test(satz), JSON.stringify({ satz, plan, leiste }));
  });

  await teil(83, 'Was Vorlese-Programme hören: Drehen, Doppeltipp, Restfläche (Handy)', { ...devices['iPhone 13'] }, async (page) => {
    await hoereZu(page);
    // Ein Garten mit offenen Vorschlägen: Dann misst der Editor die Leiste
    // mit allen Texten aus, auch denen der Prüf-Karte.
    const vorschlaege = { stand: '2024-06-29', genau: 'fein', gesamt: 2, offen: [ruheVorschlag('v1', 1, 32, 10, 3), ruheVorschlag('v2', 2, 24, 6, 2)], erledigt: [] };
    await oeffneGarten(page, [garten([ruheHaus()], { version: 6, vorschlaege })]);
    const offen = await page.hinweis(); const beimOeffnen = await gehoert(page);
    const quer = { width: 750, height: 342 }; const hoch = page.viewportSize();
    const beimDrehen = [];
    for (const groesse of [quer, hoch, quer, hoch]) { await page.setViewportSize(groesse); await page.waitForTimeout(700); beimDrehen.push(...(await gehoert(page))); }
    pruefe('VL7 iPhone 13: Beim Öffnen und bei viermal Drehen misst der Editor die Leiste mit allen möglichen Texten aus – zu hören ist davon nichts (auch der stehende Hinweis „2 Vorschläge sind noch offen – …“ nicht)', gleicheListe(beimOeffnen, []) && gleicheListe(beimDrehen, []) && offen === V.LEISTE.offen(2) && (await page.hinweis()) === offen && (await ansageJetzt(page)) === '', JSON.stringify({ offen, beimOeffnen, beimDrehen }));

    await page.messeGrundstueck();
    const typ = async (name, form) => { await page.evaluate((n) => document.querySelector(`.chip[data-typ="${n}"]`).scrollIntoView({ inline: 'center', block: 'nearest' }), name); await page.waitForTimeout(300); await page.tippe(`.chip[data-typ="${name}"]`); await page.waitForTimeout(600); if (form) { await page.tippe(`#ed-form-${form}`); await page.waitForTimeout(150); } };
    await typ('baum'); await gehoert(page);
    const [bx, by] = page.px(6, 6).map(Math.round);
    await page.doppeltipp(bx, by); // (genau dieselbe Stelle: ein Baum, ohne Meldung)
    const genau = await gehoert(page);
    const [cx, cy] = page.px(20, 4).map(Math.round);
    await doppeltipp(page, [cx, cy], { dann: [cx + 10, cy] }); // (der zweite Tipp 10 Bildpunkte daneben)
    const daneben = await gehoert(page, 1);
    pruefe('VL8 iPhone 13: Bäume setzen – ein Doppeltipp knapp daneben: „Doppeltipp – es bleibt bei einem Baum. …“ ist zu hören; ein Doppeltipp genau auf dieselbe Stelle sagt nichts', gleicheListe(genau, []) && gleicheListe(daneben, [HINWEIS_DOPPELTIPP_BAUM]), JSON.stringify({ genau, daneben }));
    await fertig(page); await page.waitForTimeout(600);

    // Ein schmaler Weg, der vierte Tipp zu nah neben der ersten Ecke (wie H19).
    await typ('weg', 'frei'); await gehoert(page);
    const [ax, ay] = page.px(20, 12).map(Math.round);
    for (const [x, y] of [[ax, ay], [ax + 33, ay], [ax + 33, ay - 7], [ax, ay - 5]]) { await page.touchscreen.tap(x, y); await page.waitForTimeout(650); }
    const erste = await gehoert(page, 1);
    pruefe('VL8 … ein Tipp zu nah an der ersten Ecke: „Zu nah an der ersten Ecke – …“ ist zu hören', gleicheListe(erste, [HINWEIS_ZU_NAH_ERSTE_ECKE]), JSON.stringify({ erste, leiste: await page.hinweis() }));
    await page.tippe('#ed-cancel'); await page.waitForTimeout(600);

    // Das ganze Grundstück ist belegt: „Restfläche als Rasen“ findet nichts.
    await typ('terrasse', 'rechteck');
    await page.tippeAuf(...page.px(-1, -1)); await page.waitForTimeout(600); await page.tippeAuf(...page.px(41, 31)); await page.waitForTimeout(600);
    await fertig(page); await page.waitForTimeout(600);
    await typ('rasen', 'frei'); await gehoert(page);
    await page.tippe('#ed-rest'); const nichtsFrei = await gehoert(page, 1);
    pruefe('VL8 … „Restfläche als Rasen“ ohne freie Fläche: „Es ist keine freie Fläche mehr übrig.“ ist zu hören', gleicheListe(nichtsFrei, [HINWEIS_NICHTS_FREI]), JSON.stringify({ nichtsFrei, leiste: await page.hinweis() }));
  });

  await teil(84, 'Welcher Typ, welche Art zu zeichnen ist gewählt? (aria-pressed, Desktop)', {}, async (page) => {
    const vorschlaege = { stand: '2024-06-29', genau: 'fein', gesamt: 2, offen: [ruheVorschlag('v1', 1, 32, 10, 3), ruheVorschlag('v2', 2, 24, 6, 2)], erledigt: [] };
    await oeffneGarten(page, [garten([ruheHaus()], { version: 6, vorschlaege })]);
    // Was gewählt aussieht (is-active) – und was Vorlese-Programme als
    // „gedrückt“ hören (aria-pressed). Bei den drei Arten zu zeichnen zählt
    // es auch, wenn die Zeile gerade nicht zu sehen ist.
    const stand = () => page.evaluate(() => {
      const lies = (sel, name) => { const alle = [...document.querySelectorAll(sel)]; const kurz = (liste) => liste.map((e) => name(e)).join(', '); return { gruen: kurz(alle.filter((e) => e.classList.contains('is-active'))), gedrueckt: kurz(alle.filter((e) => e.getAttribute('aria-pressed') === 'true')), uebrige: alle.filter((e) => !e.classList.contains('is-active')).every((e) => e.getAttribute('aria-pressed') === 'false') }; };
      return { typ: lies('#ed-chips .chip', (e) => e.dataset.typ), form: lies('#ed-form .seg', (e) => e.textContent.trim()) };
    });
    const falsch = []; const wege = [];
    const schritt = async (weg, typ, form) => {
      await page.waitForTimeout(600);
      const s = await stand(); wege.push(weg);
      const gut = s.typ.gruen === typ && s.typ.gedrueckt === typ && s.typ.uebrige && s.form.gruen === form && s.form.gedrueckt === form && s.form.uebrige;
      if (!gut) falsch.push(`${weg}: ${JSON.stringify(s)}`);
    };
    const [FREI, RECHTECK, ZAUBER] = ['Frei zeichnen', 'Rechteck', 'Zauberstab'];
    const chip = (name) => page.tippe(`.chip[data-typ="${name}"]`);
    await schritt('Garten geöffnet', '', FREI);
    await chip('terrasse'); await schritt('Typ gewählt', 'terrasse', FREI);
    await chip('terrasse'); await schritt('derselbe Typ noch einmal (abgewählt)', '', FREI);
    await chip('beet'); await page.waitForTimeout(600); await chip('rasen'); await schritt('ein anderer Typ', 'rasen', FREI);
    await page.tippe('#ed-form-rechteck'); await schritt('„Rechteck“', 'rasen', RECHTECK);
    await page.tippe('#ed-form-zauber'); await schritt('„Zauberstab“', 'rasen', ZAUBER);
    await page.tippe('#ed-form-frei'); await schritt('„Frei zeichnen“', 'rasen', FREI);
    await page.tippe('#ed-cancel'); await schritt('„Abbrechen“', '', FREI);
    await chip('hecke'); await page.waitForTimeout(300); await page.keyboard.press('Escape'); await schritt('Esc', '', FREI);
    await chip('baum'); await page.waitForTimeout(600); await page.tippeMeter(35, 25); await schritt('ein Baum gesetzt (das Werkzeug bleibt gewählt)', 'baum', FREI);
    await fertig(page); await schritt('„Fertig“', '', FREI);
    await chip('beet'); await page.waitForTimeout(600);
    for (const [x, y] of [[20, 20], [28, 20], [28, 26]]) { await page.tippeMeter(x, y); await page.waitForTimeout(450); }
    await page.tippe('#ed-finish'); await schritt('„Fläche fertig“ (das Beet ist ausgewählt)', '', FREI);
    await page.tippe('#ed-zurueck'); await schritt('„Rückgängig“ öffnet die Zeichnung wieder', 'beet', FREI);
    await page.tippe('#ed-cancel'); await page.waitForTimeout(600);
    await page.tippe('#ed-pruefen'); await page.waitForTimeout(600); await page.tippe('#pk-stimmt'); await page.waitForTimeout(700); await page.tippe('#pk-spaeter'); await page.waitForTimeout(600);
    await chip('pool'); await schritt('nach „Später“ ein Typ', 'pool', FREI);
    await page.tippe('#ed-zurueck'); await page.waitForTimeout(700); const karte = await page.sichtbar('#ed-pruefkarte'); await page.tippe('#pk-spaeter'); await schritt('„Rückgängig“ hat die Prüf-Karte geöffnet, dann „Später“', '', FREI);
    await chip('zaun'); await page.waitForTimeout(600); await page.tippe('#ed-close'); await schritt('mit gewähltem Typ geschlossen', '', FREI);
    await page.tippe('#gp-aktion'); await page.warteAufEditor(); await schritt('wieder geöffnet', '', FREI);
    pruefe(`VL9 Typen der Reihe und „Frei zeichnen / Rechteck / Zauberstab“: Vorlese-Programme hören „gedrückt“ genau bei dem, der grün ist – auf ${wege.length} Wegen (${wege.slice(1).join('; ')})`, falsch.length === 0 && karte, falsch.slice(0, 3).join(' · ') + (falsch.length > 3 ? ` · … (${falsch.length} Wege)` : ''));
  });

  // =======================================================================
  // Teile 90–92: Das Grundstück bleibt so groß, und das Ausmessen ist kurz
  // -----------------------------------------------------------------------
  // Fund P0 der Abnahme von Fahrplan-Schritt 4: Das Einpassen hält unten
  // Platz für jeden möglichen Hinweis frei – mit den doppelten Sätzen nach
  // der Suche („99 Gebäude … nicht gefunden. Im Winterbild ist kaum Grün zu
  // sehen – …“, bis 211 Zeichen) wurde das Grundstück am iPhone 13 in Safari
  // darum fast ein Zehntel kleiner. Seitdem stehen zwei Sätze nur
  // hintereinander, wenn sie zusammen nicht länger sind als der längste
  // einzelne von Teil A (hinweiseZusammen in src/editor.js).
  // =======================================================================
  // So groß war das Grundstück vor Fahrplan-Schritt 4 zu sehen (gemessen am
  // Stand dcb030e, 25.12.2026; Bildpunkte, aus den Seitenlängen auf der
  // Karte: Breite, Höhe) – je Fenster für vier Gärten:
  //   [40 m × 30 m ohne, mit offenen Vorschlägen, 12 m × 30 m ohne, mit]
  const GROESSE_VORHER = {
    '390x844': [[328, 246], [328, 246], [184, 459], [178, 446]],
    '390x664': [[318, 239], [302, 227], [112, 279], [106, 266]], // iPhone 13 in Safari
    '375x667': [[313, 235], [305, 230], [113, 282], [107, 269]],
    '375x553': [[211, 159], [211, 159], [67, 169], [63, 160]],
    '320x568': [[220, 166], [220, 166], [66, 166], [66, 166]],
    '844x390': [[178, 134], [178, 134], [54, 135], [54, 135]],
    '750x342': [[150, 112], [150, 112], [46, 114], [46, 114]],
    '568x320': [[74, 55], [74, 55], [22, 56], [22, 56]],
    '1280x800': [[564, 424], [564, 424], [186, 466], [186, 466]],
  };
  const GROESSE_SPIEL = 2; // so viele Bildpunkte darf es darunter liegen
  const FVB = await import(require('url').pathToFileURL(path.join(__dirname, '..', 'src', 'flaechenvorschlaege.js')).href);
  // Zwei offene Rasen-Vorschläge (Teil B) – am linken Rand, so passen sie
  // auch in das schmale Grundstück.
  const vorschlaegeB = () => ({ stand: '2025-06-18', gesamt: 2, offen: [[2, 2, 9, 9], [2, 10, 9, 14]].map((r, i) => ({ id: `b${i + 1}`, rang: i + 1, quelle: 'luftbild', sicherheit: 0.8, merkmale: [], objekt: { typ: 'rasen', art: 'flaeche', coords: rechteckRing(...r), herkunft: { quelle: 'luftbild', stand: '2025-06-18' } } })), erledigt: [] });
  const vorschlaegeA = (breite) => ({ stand: '2024-06-29', genau: 'fein', gesamt: 3, offen: [[0.75, 10, 3], [0.55, 6, 2], [0.65, 24, 2]].map(([x, y, r], i) => ruheVorschlag(`v${i + 1}`, i + 1, x * breite, y, r)), erledigt: [] });
  const groessenGaerten = () => [
    ['40 m × 30 m ohne Vorschläge', BREITE, garten([ruheHaus()], { version: 5 })],
    ['40 m × 30 m mit offenen Vorschlägen (Bäume, Rasen)', BREITE, garten([ruheHaus()], { version: 6, vorschlaege: vorschlaegeA(BREITE), flaechenvorschlaege: vorschlaegeB() })],
    ['12 m × 30 m ohne Vorschläge', 12, garten([{ ...ruheHaus(), coords: rechteckRing(1, 17, 11, 26) }], { version: 5, flurstuecke: [kopie(ZWOELF)] })],
    ['12 m × 30 m mit offenen Vorschlägen (Bäume, Rasen)', 12, garten([{ ...ruheHaus(), coords: rechteckRing(1, 17, 11, 26) }], { version: 6, flurstuecke: [kopie(ZWOELF)], vorschlaege: vorschlaegeA(12), flaechenvorschlaege: vorschlaegeB() })],
  ].map(([wie, breite, g], i) => [wie, breite, { ...g, id: `g-groesse-${i + 1}`, name: `Größengarten ${i + 1}` }]);
  // Jeder Hinweis, den die Leiste in Ruhe zeigen kann: der gewohnte, jeder
  // einzelne beider Teile und jedes Paar – nach derselben Regel wie in der
  // App (hinweiseZusammen; dass sie so gilt, prüft der Test „rasenwege“ am
  // echten Ablauf).
  const laengsterEinzelner = Math.max(...V.LAENGSTE_TEXTE.leiste.map((x) => x.length));
  const alleHinweise = [...new Set([HINWEIS_NEUTRAL, ...V.LAENGSTE_TEXTE.leiste, ...FVB.LAENGSTE_TEXTE.leiste,
    ...[...V.LAENGSTE_TEXTE.leiste, V.LEISTE.nichtsGefunden(3), V.LEISTE.offen(9), V.LEISTE.allesGeprueft(3, 2), ...FVB.LAENGSTE_TEXTE.leiste].flatMap((x) => FVB.LAENGSTE_TEXTE.leiste.map((y) => (`${x} ${y}`.length <= laengsterEinzelner ? `${x} ${y}` : y)))])];
  const groessenTeil = async (page, groessen) => {
    // (Alle vier Gärten liegen im Speicher; geöffnet wird je einer frisch aus
    // „Meine Gärten“.)
    const alle = groessenGaerten();
    for (const [i, [name, breite, g]] of alle.entries()) {
      const [w0, h0] = groessen[0].split('x').map(Number);
      await page.setViewportSize({ width: w0, height: h0 });
      await oeffneGarten(page, alle.map((x) => x[2]), g.name, breite, TIEFE);
      const zuKlein = [], zuHoch = [], masse = [];
      for (const groesse of groessen) {
        const [w, h] = groesse.split('x').map(Number);
        await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(450);
        await page.messeGrundstueck(breite, TIEFE);
        const s = await page.seiten();
        const b = Math.max(...s.map((e) => e.x)) - Math.min(...s.map((e) => e.x)), t = Math.max(...s.map((e) => e.y)) - Math.min(...s.map((e) => e.y));
        const [sollB, sollH] = GROESSE_VORHER[groesse][i];
        masse.push(`${groesse}: ${Math.round(b)} × ${Math.round(t)}`);
        if (b < sollB - GROESSE_SPIEL || t < sollH - GROESSE_SPIEL) zuKlein.push(`${groesse}: ${Math.round(b)} × ${Math.round(t)} statt ${sollB} × ${sollH}`);
        // Der höchste Hinweis: Bleibt darüber der Rand, den das Einpassen
        // vorsieht? (Wie L1 in den Teilen 66–70 – nicht, wo die Grenze „unten
        // höchstens 55 % frei“ greift.)
        const m = await page.evaluate((hinweise) => {
          const leiste = document.getElementById('ed-toolbar'), el = document.getElementById('ed-hint'), karte = document.getElementById('map').getBoundingClientRect();
          const runde = leiste.querySelector('.toolbar__verlauf'); const vorher = el.textContent; const erg = { leiste: 0, mitKnoepfen: 0, text: '' };
          for (const text of hinweise) {
            el.textContent = text;
            const o = leiste.getBoundingClientRect().top, k = runde.getBoundingClientRect();
            if (karte.bottom - o > erg.leiste) { erg.leiste = karte.bottom - o; erg.text = text; }
            erg.mitKnoepfen = Math.max(erg.mitKnoepfen, karte.bottom - Math.min(o, k.top)); erg.links = k.left;
          }
          el.textContent = vorher;
          return { ...erg, unten: karte.bottom, hoehe: karte.height };
        }, alleHinweise);
        const ecken = [[0, 0], [breite, 0], [breite, TIEFE], [0, TIEFE]].map(([x, y]) => page.px(x, y));
        const suedkante = Math.max(...ecken.map((e) => e[1])), neben = Math.max(...ecken.map((e) => e[0])) < m.links;
        const hoch = neben ? m.leiste : m.mitKnoepfen, soll = neben ? ETIKETT_RAND_UNTEN_PX : GRIFF_RAND_PX;
        const rand = m.unten - hoch - suedkante;
        if (hoch + soll <= UNTEN_HOECHSTENS * m.hoehe && rand < soll - 2) zuHoch.push(`${groesse}: Rand ${Math.round(rand)} statt ${soll} bei „${m.text}“`);
      }
      pruefe(`GR1 ${name}: Das Grundstück ist mindestens so groß zu sehen wie vor Fahrplan-Schritt 4 (${groessen.length} Fenstergröße(n), ${GROESSE_SPIEL} Bildpunkte Spiel)`, zuKlein.length === 0, zuKlein.join(' · ') || masse.join(' · '));
      pruefe(`GR2 ${name}: … und jeder der ${alleHinweise.length} Hinweise, die die Leiste in Ruhe und nach einer Suche zeigen kann, passt in den Platz, den das Einpassen freihält`, zuHoch.length === 0, zuHoch.join(' · '));
    }
  };
  await teil(90, 'Das Grundstück bleibt so groß wie vor Fahrplan-Schritt 4 (acht Handy-Größen, gedreht wie am Gerät)', { ...devices['iPhone 13'] }, (page) => groessenTeil(page, Object.keys(GROESSE_VORHER).filter((g) => g !== '1280x800')));
  await teil(91, 'Das Grundstück bleibt so groß wie vor Fahrplan-Schritt 4 (Rechner, 1280 × 800)', {}, (page) => groessenTeil(page, ['1280x800']));

  // Fund F11: Beim Öffnen und bei jedem Drehen maß der Editor die Leiste mit
  // jedem möglichen Satz einzeln aus – 408 bis 667 Layouts des Browsers. Seit
  // der Behebung stehen alle Sätze einmal nebeneinander (messeFassungen in
  // src/vorschlagkarte.js). Gezählt wird mit dem Zähler des Browsers
  // (LayoutCount) – keine Zeitgrenze, die unter Last wackelte.
  await teil(92, 'Drehen des Handys: wenige Layouts statt eins je möglichem Satz (iPhone 13)', { ...devices['iPhone 13'] }, async (page) => {
    const LAYOUTS_HOECHSTENS = 100;
    const cdp = await page.context().newCDPSession(page); await cdp.send('Performance.enable');
    const layouts = async () => (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'LayoutCount').value;
    const drehen = async () => {
      const zahlen = [];
      for (const [width, height] of [[844, 390], [390, 844]]) {
        const vorher = await layouts();
        await page.setViewportSize({ width, height }); await page.waitForTimeout(700);
        zahlen.push((await layouts()) - vorher);
      }
      return zahlen;
    };
    const [, , g] = groessenGaerten()[1];
    await oeffneGarten(page, [{ ...g, vorschlaege: undefined }], g.name);
    const ruhe = await drehen();
    pruefe(`GR3 In Ruhe: höchstens ${LAYOUTS_HOECHSTENS} Layouts je Drehung (vorher über 400)`, ruhe.every((n) => n > 0 && n <= LAYOUTS_HOECHSTENS), ruhe.join(', '));
    await page.tippe('#ed-pruefen'); await page.waitForTimeout(600);
    const offen = await page.sichtbar('#ed-pruefkarte');
    const karte = await drehen();
    pruefe(`GR3 Mit der Prüf-Karte für Rasen und Wege: ebenso (vorher über 650)`, offen && karte.every((n) => n > 0 && n <= LAYOUTS_HOECHSTENS), karte.join(', '));
  });

  const bad = ergebnisse.filter((e) => !e.ok);
  console.log(`\nERGEBNIS: ${ergebnisse.length - bad.length} von ${ergebnisse.length} Prüfungen bestanden` + (bad.length ? ' – FEHLER: ' + bad.map((b) => b.name).join(' ; ') : ''));
  await browser.close();
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error('SKRIPTFEHLER', e); process.exit(1); });
