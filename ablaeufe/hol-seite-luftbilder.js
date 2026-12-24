export const meta = {
  name: 'hol-seite-luftbilder',
  description: 'Vorübergehende Hol-Seite für echte Luftbilder (Schritt 4, C11/C12): bauen und lokal mit Nachbauten testen, zweifach prüfen (Datenschutz/Dienste, iPhone/Bedienung), beheben, auf eigenem Zweig sichern',
  phases: [
    { title: 'Bauen', detail: 'Seite, Erzeuger, Auspack-Werkzeug, lokaler Test mit Nachbauten' },
    { title: 'Prüfen', detail: 'Datenschutz und Dienste · iPhone und Bedienung (parallel)' },
    { title: 'Beheben', detail: 'bestätigte Funde beheben, Test, sichern' },
  ],
}

const S = args.S
const W = `${S}/hol`
const IST4 = `${S}/ist4`
const IST2 = `${S}/ist2`
const E = `${S}/werkstatt-hol`
const WIP = 'claude/wip-hol-seite'

const SICHERN = (was) => `
Zum Schluss SICHERN (Pflicht, auch wenn etwas offen bleibt – dann steht es in der Antwort):
cd ${W} && git status --short && git add -A && git -c user.name=Claude -c user.email=noreply@anthropic.com commit -q -m "Hol-Seite für Luftbilder: ${was}" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XVANFuN3zhKWCTU2Vtbxd8" && git push -q origin HEAD:${WIP}
(Bei Netzfehler bis zu 4-mal mit Pause wiederholen. Nur auf ${WIP} pushen, nie auf einen anderen Zweig. Vorher prüfen: Im Arbeitsordner liegen nur public/luftbild-holen.html und die Änderung an CLAUDE.md – Hilfsskripte, Ausgaben, Bildschirmfotos gehören nach ${E}/. node_modules ist ein ignorierter Verweis, nicht mitnehmen.)`

const KONTEXT = `
Projekt: Grünriss, Gartenplaner für Privatleute in NRW (reines JavaScript, Vite, MapLibre), veröffentlicht auf GitHub Pages: https://dors93-create.github.io/App-Gartenplanung/. Die Nutzerin ist keine Programmiererin und testet am iPhone (Safari). Konventionen in CLAUDE.md (Deutsch, ausführlich kommentiert, Einfachheit vor Cleverness, eine Akzentfarbe #16a34a, hell und ruhig).
WARUM DIESE SEITE: Schritt 4 (Rasen, Terrassen, Wege, Pools aus dem Luftbild erkennen; „Zauberstab“) ist in ${IST4} gebaut, aber nur an künstlichen Bildern geprüft. Die Geodienste des Landes (www.wms.nrw.de, www.wfs.nrw.de) sperren diese Cloud-Umgebung seit dem 23.12. – bei der Nutzerin laufen sie. Die Nutzerin hat zugestimmt, dass eine VORÜBERGEHENDE Testseite auf der Live-Adresse liegt: Sie öffnet sie am iPhone, tippt „Bilder holen“, dann „Datei sichern“, und hängt die Datei im Chat an. Danach wird die Seite wieder entfernt. Am Gartenplaner selbst ändert sich NICHTS.
Was die Abstimmung braucht (Bauplan ${IST4}/entwurf-schritt4/bauplan.md, „C11“ und „C12“ unter „Danach“; Abschnitt 3.2 Stoffe): echte Farb- (nw_dop_rgb) und Infrarotbilder (nw_dop_cir) als PNG mit genau den Anfragen der App (src/analysebild.js: rahmenFuerBild, bildAdresse, ladeAnalysebild, leseFlugdatum, deckenSich, analyseRaster), das Flugdatum je Kachel (nw_dop_utm_info), die Höhen (nDOM, src/hoehen.js ladeHoehen) und das Kataster (Flurstücke und Gebäude, wie src/bestand.js und src/grundstueck.js fragen) für dieselben Rahmen; dazu Antworten auf: Ist das Infrarotbild bitgleich deckend? Geht CORS für PNG? Größte Bildgröße (GetCapabilities MaxWidth/MaxHeight)? Wie groß sind die PNG-Dateien? Liest Safari die Bildpunkte unverändert (Prüfsumme der entschlüsselten RGBA-Werte)? Wie lange rechnen analyseRaster + erkenneFlaechen (src/flaechen.js) und zauberstab (src/zauberstab.js) am iPhone?
Orte (öffentlich, keine privaten Adressen):
1. Coesfelder Block: genau der Rahmen von ${IST4}/tests/daten/hoehen/A_coesfeld_block.json (West 373332, Süd 5757202, Ost 373434, Nord 5757304, EPSG:25832) – dazu gibt es schon echte Höhen und einen Kataster-Auszug (${IST2}/tests/daten/erkennung/coesfeld_kataster.json). Der ganze Rahmen hat bei 0,15 m mehr als 400.000 Bildpunkte: Hole ihn zusätzlich so, wie die App einen Garten in diesem Block holen würde (über ladeAnalysebild mit einem gedachten Grundstück, Rahmen ≤ 400.000 Bildpunkte), und den ganzen Rahmen A in einem Stück (mit bildAdresse/rahmenAusSchritten, ohne die App-Grenze) – das zeigt auch, ob der Dienst größere Bilder liefert.
2. Münster-Roxel: Wähle EINMAL einen Rahmen in einem Wohngebiet nahe dem Ortskern von Roxel (eine einzige Nominatim-Suche „Roxel, Münster“ über https://nominatim.openstreetmap.org/search?format=json&q=… mit einem schlichten User-Agent wie „Gruenriss-Testseite“, keine persönlichen Angaben), so gelegt, dass er eine Kilometerlinie kreuzt (zwei Luftbild-Kacheln, für „Flugdatum je Kachel“), Größe wie bei der App (≤ 400.000 Bildpunkte). Fest in die Seite schreiben, mit Kommentar, wie er gewählt wurde.
3. Freiwillig, nur mit Häkchen (Standard: aus): der eigene Garten der Nutzerin aus „Meine Gärten“ (localStorage derselben Adresse, Schlüssel gruenriss:garten:…, Aufbau siehe src/gaerten.js im Live-Stand ${W}/src/gaerten.js, Version 4 – lies auch Version 5 aus ${IST2}/src/gaerten.js, denn Schritt 2 mit Format 5 geht bald live). Nur LESEN, nie schreiben. Mehrere Gärten: Auswahl. Rahmen wie die App (Grundstück + 15 m Rand).
DATENSCHUTZ (verbindlich): Der eigene Garten kommt in eine EIGENE, getrennte Datei („gruenriss-mein-garten-….pdf“), nie in die Datei der öffentlichen Orte. Darin nur, was die Abstimmung braucht: Bilder, Flugdatum, Höhen, Gebäude des Katasters im Rahmen, der Umriss des Grundstücks (UTM) und die eingezeichneten Objekte (Typ, Art, Form, rest/herkunft.quelle) – OHNE Gartenname, Lagebezeichnung/Adresse, Flurstückskennzeichen, Garten-Kennung und ohne die Namen der Objekte. Die Seite schickt selbst nie etwas irgendwohin außer den Anfragen an www.wms.nrw.de und www.wfs.nrw.de (keine Statistik, keine fremden Schriften oder Skripte, keine Nominatim-Anfrage auf der Seite). In Code, Kommentaren, Tests und Commits stehen keine Daten der Nutzerin. ${S}/eigener-garten/ und /root/.claude/uploads NICHT öffnen.
NETZ: Die Geodienste NICHT abfragen und nicht umgehen (gesperrt). Getestet wird lokal mit Nachbauten: ${IST4}/tests/luftbild-nachbau.cjs (GetMap nw_dop_rgb/nw_dop_cir für beliebige Rahmen, nw_dop_utm_info), ${IST4}/tests/hoehen-nachbau.cjs, ${IST2}/tests/kataster-nachbau.cjs (sieh in den Tests nach, wie sie eingehängt werden; fehlt etwas – etwa GetCapabilities –, stelle es im Test selbst nach). Nominatim nur das eine Mal beim Bauen.`

const REGELN = `
Regeln (verbindlich):
- Ändern nur in ${W} (nur public/luftbild-holen.html neu und eine Zeile in CLAUDE.md) und in ${E}/ (alles andere: Erzeuger, Tests, Ausgaben). Nichts in /home/user/app-gartenplanung, ${IST2}, ${S}/ist3, ${IST4}, ${S}/notizen ändern – dort nur lesen.
- Browser und Server nur auf den Ports 5361–5369 (--strictPort); danach nur eigene Prozesse beenden. Playwright mit dem vorinstallierten Chromium, nichts installieren außer – falls nötig – Python-Pakete mit pip in ${E}/py (pip install --target). --trace off.
- Gleichzeitig arbeiten andere Abläufe in ${IST2} (Ports 5301–5319), ${S}/ist3 (5321–5329) – nicht stören.
- git nur für das SICHERN am Ende (genau der angegebene Befehl).
- Antworte auf Deutsch, schlicht, mit Belegen (Befehl + Ergebnis).`

const BERICHT = {
  type: 'object',
  properties: {
    zusammenfassung: { type: 'string' },
    anleitung_fuer_nutzerin: { type: 'string', description: 'kurze Schritt-für-Schritt-Anleitung (Deutsch, schlicht, 3–6 Schritte) für die Nachricht an die Nutzerin' },
    adresse: { type: 'string', description: 'Pfad der Seite unter der Live-Adresse' },
    dateien: { type: 'array', items: { type: 'string' } },
    tests: { type: 'string' },
    offen: { type: 'array', items: { type: 'string' } },
    gesichert: { type: 'string' },
  },
  required: ['zusammenfassung', 'anleitung_fuer_nutzerin', 'adresse', 'dateien', 'tests', 'offen', 'gesichert'],
}

phase('Bauen')
const bau = await agent(`${KONTEXT}
Deine Aufgabe: Baue die Hol-Seite. Werkstatt ${E}/bauen/.
1. public/luftbild-holen.html in ${W}: EINE Datei, läuft ohne fremde Server; das Skript ist ein mit esbuild (aus ${IST4}/node_modules) gebündelter, LESBARER (nicht verkleinerter) Auszug der echten Bausteine aus ${IST4}/src (analysebild.js, flaechen.js, zauberstab.js, umriss.js, hoehen.js und was sie brauchen) plus die Seitenlogik. Ziel Safari 15. Kopf-Kommentar: was die Seite ist, dass sie vorübergehend ist, wie man sie neu erzeugt. <meta name="robots" content="noindex">, viewport mit viewport-fit=cover und env(safe-area-inset-*).
   Erzeuger in ${E}/erzeugen.mjs (nicht im Projekt, er liest aus ${IST4}).
2. Ablauf auf der Seite (alle Texte Deutsch, schlicht, große Knöpfe): kurzer Satz, wozu die Seite da ist und dass nichts hochgeladen wird; Häkchen „Auch meinen Garten holen“ (aus; an → Auswahl, wenn mehrere) mit dem Hinweis, was in die getrennte Datei kommt und was nicht; Knopf „Bilder holen“ mit Fortschritt („5 von 14“) und je Eintrag ✓/✗ in Worten; bei Fehlern „Nochmal versuchen“ nur für das Fehlende; was ankam, wird trotzdem gesichert (mit Vermerk im Bericht). Halte den Bildschirm wach, wenn möglich (navigator.wakeLock, sonst Hinweis „Bildschirm anlassen“).
   Je Rahmen: Farbe und Infrarot über die Anfragen der App (eigenes holen, das die rohen Bytes jeder Antwort aufhebt), Flugdatum je Kachel, Höhen (ladeHoehen), Kataster-Antworten (Flurstücke und Gebäude im Rahmen, GML roh), dazu einmal GetCapabilities von wms_nw_dop. Je Anfrage im Bericht: Adresse, Status, Inhaltstyp, Bytes, Dauer, CORS ja/nein (bzw. Fehlertext). Je Bild: Breite, Höhe, SHA-256 der Datei, SHA-256 der entschlüsselten RGBA-Werte (GENAU der Entschlüsselungsweg, den analysebild.js im Browser nimmt), deckenSich(Farbe, Infrarot). Rechenzeit am Gerät: analyseRaster + erkenneFlaechen (je Rahmen 3 Läufe, Mittelwert und Median) und zauberstab an 5 festen Stellen. Gerät: userAgent, devicePixelRatio, Bildschirmgröße, hardwareConcurrency, deviceMemory (falls da), Zeitpunkt.
3. „Datei sichern“: eine PDF-Datei „gruenriss-luftbilder-JJJJ-MM-TT.pdf“ (ASCII-Name): Seite 1 eine kurze Übersicht als Text (Helvetica, WinAnsi, Umlaute richtig), dazu ALLE Dateien unverändert als eingebettete Dateien (/EmbeddedFiles, Ströme ohne Filter, Prüfsummen im Bericht): die PNGs, die XML-/GML-Antworten, GetCapabilities und bericht.json. Eigener, kleiner PDF-Schreiber (keine Bibliothek), sauber nach PDF 1.7 (xref stimmt). Die PDF ist fertig gebaut, BEVOR der Knopf tippbar wird: Der Tipp ruft sofort navigator.share({ files: [pdf] }) auf (falls navigator.canShare das erlaubt), ohne await davor (sonst lehnt Safari ab); sonst ein Download-Verweis (a[download] mit Blob-Adresse). Daneben klein „Falls die PDF nicht geht: als Textdatei sichern“ (JSON mit base64, gleicher Inhalt). Mit Häkchen gibt es eine ZWEITE, getrennte Datei für den eigenen Garten mit eigenem Knopf („Datei mit meinem Garten sichern“).
4. Auspack-Werkzeug ${E}/auspacken.py (Python 3, nur Standardbibliothek): liest eine solche PDF (oder die Textdatei), legt alle eingebetteten Dateien in einen Zielordner, prüft jede gegen die Prüfsummen in bericht.json und druckt eine Übersicht (Anfragen, Größen, Flugdaten, Deckung, Rechenzeiten, Fehler). Gegenprobe mit pypdf (pip in ${E}/py), dass die PDF gültig ist und dieselben Dateien liefert.
5. Lokaler Test ${E}/test-lokal.cjs (Playwright, Chromium, iPhone 13 und iPhone SE 375×667, dazu 320×568; Server für ${W} auf Port 5361, z. B. vite aus ${W}; Nachbauten eingehängt, ALLE anderen fremden Anfragen sperren und zählen): (a) öffentliche Orte: alles ✓, PDF herunterladen (Download-Ereignis; navigator.share im Test nicht vorhanden), mit auspacken.py prüfen: die eingebetteten PNG sind Byte für Byte die Antworten des Nachbaus; (b) eigener Garten: einen ERFUNDENEN Garten (aus der erfundenen Welt des Kataster-Nachbaus, z. B. „Beispielweg 5“, mit Objekten mit Namen) in localStorage legen, Häkchen setzen, zwei Dateien; die Garten-Datei enthält weder Gartenname noch Lagebezeichnung noch Kennzeichen noch Objektnamen, die öffentliche Datei nichts aus localStorage; localStorage ist danach unverändert; (c) Fehler: ein Dienst antwortet nicht/500/ServiceException-XML → Meldung, „Nochmal versuchen“ holt nur das Fehlende, Sichern geht mit Vermerk; (d) keine Seitenfehler, keine Anfrage an andere Rechner als localhost, www.wms.nrw.de, www.wfs.nrw.de (und die gehen im Test an die Nachbauten); (e) Bildschirmfotos (deviceScaleFactor 2) in ${E}/bauen/bilder.
6. CLAUDE.md in ${W}: in der Projektstruktur unter den public/-Dateien EINE kurze Zeile: public/luftbild-holen.html – vorübergehende Testseite für Schritt 4 (holt Luftbilder öffentlicher Orte als Datei zum Abstimmen); wird wieder entfernt.
Gib in „anleitung_fuer_nutzerin“ die Schritte so an, wie die Nutzerin sie am iPhone macht (Seite öffnen, Häkchen ja/nein, „Bilder holen“, warten, „Datei sichern“ → „In Dateien sichern“ oder direkt an die Claude-App, im Chat über das Plus die Datei anhängen).
${REGELN}
${SICHERN('gebaut und lokal getestet')}`, { label: 'bauen', phase: 'Bauen', schema: BERICHT })

phase('Prüfen')
const FUNDE = {
  type: 'object',
  properties: {
    funde: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          titel: { type: 'string' },
          schwere: { type: 'string', enum: ['hoch', 'mittel', 'niedrig'] },
          beschreibung: { type: 'string' },
          beleg: { type: 'string', description: 'Nachstellung: Befehl/Skript und Ausgabe, oder genaue Code-Stelle' },
          vorschlag: { type: 'string' },
          nachgestellt: { type: 'boolean' },
        },
        required: ['titel', 'schwere', 'beschreibung', 'beleg', 'vorschlag', 'nachgestellt'],
      },
    },
    geprueft: { type: 'string' },
  },
  required: ['funde', 'geprueft'],
}
const NUR_LESEN = (ordner, port) => `
Regeln: Ändere NICHTS in ${W} und nichts an ${E}/erzeugen.mjs, auspacken.py, test-lokal.cjs (Kopien in ${E}/${ordner}/ sind erlaubt). Eigene Skripte und Belege nur in ${E}/${ordner}/. Kein git. Server/Browser nur auf Port ${port}, danach nur eigene Prozesse beenden. Die Geodienste NICHT abfragen (gesperrt), nur Nachbauten. ${S}/eigener-garten/ und /root/.claude/uploads NICHT öffnen. Melde nur Funde, die du nachgestellt oder zweifelsfrei im Code belegt hast; Schwere: hoch = Daten der Nutzerin gelangen in die falsche Datei oder nach außen, die Seite bricht am iPhone ab, die Datei ist unbrauchbar oder nicht bitgenau, die Anfragen weichen von denen der App ab; mittel = ein realistischer Ablauf geht schief oder ist für die Nutzerin unverständlich; niedrig = Kosmetik. Antworte auf Deutsch, schlicht.`

const [p1, p2] = await parallel([
  () => agent(`${KONTEXT}
Bericht des Bauens: ${JSON.stringify(bau || {}).slice(0, 6000)}
Prüfe die Hol-Seite ${W}/public/luftbild-holen.html streng auf DATENSCHUTZ, DATEI und DIENSTE:
- Gelangt irgendetwas aus localStorage in die öffentliche Datei? Enthält die Garten-Datei Gartenname, Lagebezeichnung, Flurstückskennzeichen, Kennungen, Objektnamen oder sonst Persönliches (auch in Adressen der Anfragen, Dateinamen, Bericht, PDF-Metadaten wie /Title, /Author)? Schreibt die Seite irgendetwas in localStorage oder ändert einen Garten? Geht eine Anfrage an einen anderen Rechner als www.wms.nrw.de/www.wfs.nrw.de?
- Sind die Anfragen Zeichen für Zeichen die der App (vergleiche die erzeugten Adressen mit denen, die ${IST4}/src/analysebild.js und hoehen.js in Node für denselben Rahmen bauen)? Lösen sie einen CORS-Vorabtest aus (eigene Kopfzeilen)? Sind die Rahmen richtig (Coesfeld A, Roxel über einer Kilometerlinie, App-Grenze 400.000 Bildpunkte)?
- Ist die PDF gültig (pypdf, eigener Leser, xref-Versatz), sind die eingebetteten Dateien Byte für Byte die Antworten (gegen die Nachbauten), stimmen die Prüfsummen, funktioniert auspacken.py auch mit der Textdatei?
${NUR_LESEN('pruefung-daten', 5362)}`, { label: 'pruefen:daten-dienste', phase: 'Prüfen', schema: FUNDE }),
  () => agent(`${KONTEXT}
Bericht des Bauens: ${JSON.stringify(bau || {}).slice(0, 6000)}
Prüfe die Hol-Seite ${W}/public/luftbild-holen.html streng auf iPHONE UND BEDIENUNG:
- iOS-Safari-Fallen: navigator.share mit Dateien braucht eine frische Nutzer-Geste (kein await vor dem Aufruf; die PDF muss vorher fertig sein); Abbruch des Teilen-Dialogs (AbortError) darf nichts kaputt machen; Rückfall a[download] mit Blob-Adresse (iOS 13+); Speicher (alle Bilder gleichzeitig entschlüsselt? ImageBitmap/Canvas freigeben); createImageBitmap/OffscreenCanvas-Verfügbarkeit in Safari 15/16 (sieh nach, welchen Weg analysebild.js nimmt und ob es einen Rückweg gibt); Farbraum beim Auslesen (getImageData mit colorSpace srgb); Bildschirmsperre während des Holens; Seite neu geladen mitten im Holen.
- Bedienung: iPhone SE (375×667 und 320×568), iPhone 13, quer; Knöpfe groß genug, Texte verständlich für eine Nicht-Programmiererin, Fortschritt, Fehlermeldungen mit klarem nächsten Schritt, nichts verdeckt; das Häkchen und was es bedeutet ist klar; was die Nutzerin danach im Chat tun soll, steht da. Bildschirmfotos (deviceScaleFactor 2) in ${E}/pruefung-iphone/.
- Langsames Netz (Nachbau mit Verzögerung): Zeitgrenzen, Fortschritt, kein Hängen.
${NUR_LESEN('pruefung-iphone', 5363)}`, { label: 'pruefen:iphone', phase: 'Prüfen', schema: FUNDE }),
])

const funde = [...((p1 && p1.funde) || []).map((f) => ({ blick: 'daten-dienste', ...f })), ...((p2 && p2.funde) || []).map((f) => ({ blick: 'iphone', ...f }))]
log(`${funde.length} Funde aus den zwei Prüfungen`)

phase('Beheben')
const fix = await agent(`${KONTEXT}
Zwei Prüfungen der Hol-Seite haben diese Funde gemeldet: ${JSON.stringify(funde).slice(0, 40000)}
Prüfe jeden selbst nach (nachstellen), behebe die echten (Erzeuger ${E}/erzeugen.mjs und daraus neu ${W}/public/luftbild-holen.html; auspacken.py; test-lokal.cjs um eine Prüfung je behobenem Fehler ergänzen, die ohne die Behebung scheitert), lehne falsche mit Begründung ab. Danach den lokalen Test vollständig grün (alle Fälle a–e) und auspacken.py gegen eine frisch erzeugte PDF und Textdatei. Werkstatt ${E}/beheben/. Gib in „anleitung_fuer_nutzerin“ die endgültige Anleitung an.
${REGELN}
${SICHERN('Funde der Prüfung behoben')}`, { label: 'beheben', phase: 'Beheben', schema: {
  type: 'object',
  properties: {
    behoben: { type: 'array', items: { type: 'string' } },
    abgelehnt: { type: 'array', items: { type: 'string' } },
    tests: { type: 'string' },
    anleitung_fuer_nutzerin: { type: 'string' },
    offen: { type: 'array', items: { type: 'string' } },
    gesichert: { type: 'string' },
  },
  required: ['behoben', 'abgelehnt', 'tests', 'anleitung_fuer_nutzerin', 'offen', 'gesichert'],
} })

return { bau, funde, fix }
