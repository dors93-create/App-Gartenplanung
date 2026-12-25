// =========================================================================
// Grünriss – Boden der Gegend: die Bodenkarte des Landes fragen (Schritt 5)
// -------------------------------------------------------------------------
// Welcher Boden liegt in der Gegend des Gartens – sandig oder lehmig, hält er
// Wasser, steht das Grundwasser hoch? Das sagt die Bodenkarte von NRW im
// Maßstab 1 : 50.000 („IS BK 50“) des Geologischen Dienstes NRW. Grünriss
// fragt sie an der Mitte des Grundstücks und an vier Punkten in der Nähe.
//
// Die Karte ist grob: Ihre Flächen sind meist größer als 10 Hektar, ihre
// Grenzen nur auf etwa 25 bis 50 m genau. Darum heißt es in der App immer
// „Boden der Gegend“, und darum färbt Grünriss nie Flächen im Garten danach
// ein (Bauplan Schritt 5, Festlegung R).
//
// Diese Datei macht nur das Rechnen – ohne Karte, Oberfläche und Texte:
//   bodenAdresse   die Anfrage an den Dienst (GetFeatureInfo)
//   bodenPunkte    wo gefragt wird: Mitte des Grundstücks und vier Punkte
//                  in 75 m Abstand (nachbarPunkte)
//   holeBoden      alle fünf Anfragen stellen und die Antworten lesen
//   leseAuskunft   EINE Antwort lesen – kommt erst mit Bauschritt S9, wenn
//                  echte Antworten da sind; hier steht schon fest, was
//                  herauskommt (Abschnitt 4)
//   einordnen      aus den Angaben der Karte (Kürzel, Stufen, Klassen) werden
//                  Schlüssel wie „lehmsand“ oder „viel“
// Was die Schlüssel für den Garten bedeuten, steht in standorttexte.js –
// dort stehen alle Sätze von Schritt 5 (Festlegung Q).
//
// WICHTIG – „vor S9 zu prüfen“: Die Unterlagen des Geologischen Dienstes
// waren beim Bau nicht erreichbar, nur Auszüge aus der Websuche. Was so
// markiert ist (vor allem die Tabellen in Abschnitt 5), muss vor dem Einbau
// am Original geprüft werden; die Stelle steht jeweils dabei.
// =========================================================================

// -------------------------------------------------------------------------
// 1. Einstellungen
// -------------------------------------------------------------------------
// Die Adresse des Dienstes steht nicht hier, sondern oben in main.js
// (BK50_WMS_URL) – wie bei den anderen Diensten. Sie kommt als „dienst“.
export const STANDARD = {
  // Frage F4: true = die Bodenkarte zeigen, dazu die Anleitung zur
  // Fingerprobe. false = keine Anfrage an den Dienst, nur die Anleitung – so
  // auch, falls der Dienst den Browser nicht lesen lässt (Probe P6). Dieser
  // eine Wert genügt: holeBoden fragt dann nicht und liefert null, und
  // bodenKarte (standorttexte.js) macht daraus die Karte ohne Bodenkarte.
  karteZeigen: true,

  // So spricht man den Dienst an. EPSG:25832 (UTM, Meter) muss jeder
  // Kartendienst in Deutschland anbieten – laut Metadaten auch dieser.
  version: "1.3.0",
  crs: "EPSG:25832",
  // Welche Ebenen zusammen die ganze Auskunft liefern und in welchem Format,
  // zeigen erst die Proben P6 und P7 an einem echten Browser. Bis dahin
  // null: bodenAdresse meldet das sofort, statt etwas Falsches zu fragen.
  ebenen: null,
  infoFormat: null, // Kandidaten: text/xml, application/vnd.ogc.gml, text/html, text/plain

  // Höchstens so viele Einträge je Punkt (mehrere Ebenen antworten je mit
  // einem Eintrag).
  anzahl: 5,
  // So lange (Millisekunden) warten wir auf eine Antwort. Sie ist klein
  // (geschätzt 2 bis 30 KB); wie lange sie unterwegs dauert, misst Probe P17.
  wartezeitMs: 10000,

  // So weit von der Mitte liegen die vier Nachbarpunkte (Meter) – etwas
  // weiter, als eine Grenze in der Karte ungenau ist (25 bis 50 m, eine
  // Faustregel): Liegt dort ein anderer Boden, kann er auch im Garten liegen.
  nachbarAbstandM: 75,
};

// -------------------------------------------------------------------------
// 2. Fehler
// -------------------------------------------------------------------------
// Ein Fehler mit Grund, wie HoehenFehler in hoehen.js. Gründe:
//   kein-grundstueck   kein Umriss des Grundstücks
//   nicht-erreichbar   Netz, Zeitgrenze, Status – oder der Dienst schickt eine
//                      Fehlermeldung (die kommt mit Status 200)
//   antwort            Es kam etwas, aber Grünriss kann es nicht lesen
//   abgebrochen        die Karte wurde geschlossen (Option „signal“)
// Was die Nutzerin dazu liest, steht in standorttexte.js (fehlerText).
export class BodenFehler extends Error {
  constructor(grund, text) {
    super(text);
    this.name = "BodenFehler";
    this.grund = grund;
  }
}
const abgebrochen = () => new BodenFehler("abgebrochen", "Die Abfrage der Bodenkarte wurde abgebrochen.");

// -------------------------------------------------------------------------
// 3. Wo und wie gefragt wird
// -------------------------------------------------------------------------

// Die Anfrage „Was liegt an diesem Punkt?“ (GetFeatureInfo). Gebaut genau wie
// infoAdresse in luftbild.js: ein kleiner Ausschnitt von 100 m × 100 m um den
// Punkt, gefragt wird sein mittlerer Bildpunkt. Zwei Dinge sind anders: das
// Format ist wählbar, und es dürfen mehrere Ebenen auf einmal sein.
//   punkt    [Ostwert, Nordwert] in Metern (EPSG:25832)
//   dienst   Adresse des Dienstes (ohne „?“)
//   ebenen   Liste von Ebenennamen
//   format   Format der Antwort, z. B. "text/xml"
//   anzahl   höchstens so viele Einträge
// Fehlt eine Angabe, ist das ein Fehler im Programm, nicht im Netz – darum ein
// gewöhnlicher Fehler, bevor etwas hinausgeht.
export function bodenAdresse(
  [ost, nord],
  { dienst, ebenen = STANDARD.ebenen, format = STANDARD.infoFormat, anzahl = STANDARD.anzahl } = {},
) {
  if (!dienst) throw new Error("boden.js: Die Adresse der Bodenkarte fehlt (Option „dienst“, steht oben in main.js).");
  if (!ebenen || !ebenen.length) throw new Error("boden.js: Die Ebenen der Bodenkarte fehlen (Option „ebenen“, nach Probe P7).");
  if (!format) throw new Error("boden.js: Das Format der Auskunft fehlt (Option „format“, nach Probe P7).");
  const r = 50; // Meter um den Punkt – die Größe spielt keine Rolle
  const bbox = [ost - r, nord - r, ost + r, nord + r].map((z) => z.toFixed(1)).join(",");
  // Die Namen der Ebenen dürfen Leerzeichen oder Umlaute haben; das Komma
  // dazwischen trennt sie und bleibt, wie es ist. Auch das Format wird
  // verschlüsselt: Ein „+“ (application/geo+json) läse der Dienst sonst als
  // Leerzeichen. (Der Schrägstrich darf bleiben.)
  const namen = ebenen.map(encodeURIComponent).join(",");
  const antwortAls = encodeURIComponent(format).replace(/%2F/g, "/");
  return (
    `${dienst}?SERVICE=WMS&VERSION=${STANDARD.version}&REQUEST=GetFeatureInfo&STYLES=` +
    `&CRS=${STANDARD.crs}&BBOX=${bbox}&WIDTH=101&HEIGHT=101&I=50&J=50` +
    `&INFO_FORMAT=${antwortAls}&FEATURE_COUNT=${anzahl}` +
    `&LAYERS=${namen}&QUERY_LAYERS=${namen}`
  );
}

// Die fünf Punkte, an denen gefragt wird – in Metern (EPSG:25832):
//   mitte      die Mitte des Grundstücks: der Schwerpunkt aller Flurstücke
//              zusammen. Liegt er daneben (ein Grundstück in L-Form, zwei
//              Flurstücke mit einer Straße dazwischen), gilt der Punkt des
//              Grundstücks, der ihm am nächsten ist.
//   nachbarn   vier Punkte im Norden, Osten, Süden und Westen davon
// parcels: die Flurstücke mit „ring25832“ ([[ost, nord], …], geschlossen).
export function bodenPunkte(parcels, s = STANDARD) {
  const ringe = (parcels || []).map((p) => p && p.ring25832).filter((ring) => Array.isArray(ring) && ring.length >= 4);
  if (!ringe.length) throw new BodenFehler("kein-grundstueck", "Für die Bodenkarte fehlt der Umriss des Grundstücks.");
  const schwerpunkt = schwerpunktVon(ringe);
  const mitte = ringe.some((ring) => imRing(schwerpunkt, ring)) ? schwerpunkt : naechsterPunkt(schwerpunkt, ringe);
  return { mitte, nachbarn: nachbarPunkte(mitte, s) };
}
// Vier Punkte im Norden, Osten, Süden und Westen eines Punkts – in 75 m. (Auch
// die Hol-Seite fragt so, an öffentlichen Orten: Probe P9.)
export const nachbarPunkte = ([ost, nord], { nachbarAbstandM: d } = STANDARD) =>
  [[ost, nord + d], [ost + d, nord], [ost, nord - d], [ost - d, nord]];

// Der Schwerpunkt mehrerer Ringe zusammen – ein größeres Flurstück zählt
// mehr. Gerechnet wird vom ersten Punkt aus: Mit den großen UTM-Zahlen selbst
// gingen die letzten Stellen verloren (wie bei ringFlaeche in messen.js).
function schwerpunktVon(ringe) {
  const [ost0, nord0] = ringe[0][0];
  let flaeche = 0, ost = 0, nord = 0; // die doppelte Fläche und die Summen dazu
  for (const ring of ringe) {
    let a = 0, x = 0, y = 0;
    for (let i = 0; i < ring.length - 1; i++) {
      const [x1, y1] = [ring[i][0] - ost0, ring[i][1] - nord0];
      const [x2, y2] = [ring[i + 1][0] - ost0, ring[i + 1][1] - nord0];
      const kreuz = x1 * y2 - x2 * y1;
      a += kreuz;
      x += (x1 + x2) * kreuz;
      y += (y1 + y2) * kreuz;
    }
    // Ein Ring kann rechts- oder linksherum laufen – dann hat seine Fläche ein
    // anderes Vorzeichen. Hier zählt jedes Flurstück positiv.
    const vorzeichen = Math.sign(a);
    flaeche += vorzeichen * a;
    ost += vorzeichen * x;
    nord += vorzeichen * y;
  }
  // Ohne Fläche (alle Punkte auf einer Linie) genügt der erste Punkt.
  return flaeche > 0 ? [ost0 + ost / (3 * flaeche), nord0 + nord / (3 * flaeche)] : [ost0, nord0];
}

// Liegt der Punkt im Ring? (Strahl-Verfahren, wie in plandaten.js)
function imRing([x, y], ring) {
  let drin = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) drin = !drin;
  }
  return drin;
}

// Der Punkt auf dem Rand der Ringe, der dem Punkt p am nächsten ist.
function naechsterPunkt([px, py], ringe) {
  let bester = null, abstand = Infinity;
  for (const ring of ringe) {
    for (let i = 0; i < ring.length - 1; i++) {
      const [ax, ay] = ring[i];
      const dx = ring[i + 1][0] - ax, dy = ring[i + 1][1] - ay;
      // Wie weit auf der Strecke liegt der nächste Punkt? (0 = Anfang, 1 = Ende)
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
      const punkt = [ax + t * dx, ay + t * dy];
      const d = Math.hypot(px - punkt[0], py - punkt[1]);
      if (d < abstand) {
        abstand = d;
        bester = punkt;
      }
    }
  }
  return bester;
}

// -------------------------------------------------------------------------
// 4. Eine Antwort lesen (kommt mit S9)
// -------------------------------------------------------------------------
// Die „Auskunft“ zu einem Punkt. So liefert sie leseAuskunft, und so nehmen
// sie einordnen und standorttexte.js. Jedes Feld darf fehlen.
//   einheit        Kennung der Bodeneinheit – daran erkennt holeBoden, ob
//                  nebenan ein anderer Boden liegt
//   symbol         ihr Zeichen in der Legende der Karte
//   weissflaeche   true: nicht kartiert, meist dicht bebaut (istWeissflaeche)
//   bodenart       { kuerzel, text } – im Oberboden, z. B. "Sl3" und
//                  "mittel lehmiger Sand"
//   bodentyp       Text, z. B. "Braunerde"
//   nfk            { mm, klasse } – so viel Wasser hält der Boden für die
//                  Pflanzen („nutzbare Feldkapazität“; 1 mm = 1 Liter je m²)
//                  und die Bewertung der Karte dazu, z. B. 110 und "mittel"
//   wurzelraumDm   so tief reichen Wurzeln laut Karte (in Dezimetern)
//   grundwasser    { stufe, art } – "0" bis "5", auch "2A"; art G oder H (am
//                  Hang)
//   staunaesse     { stufe, art } – "0" bis "5"; art SW, SH (am Hang) oder SP
//   feuchte        die ökologische Feuchtestufe, z. B. "frisch"
//   versickerung   { klasse, grund } – "geeignet", "bedingt geeignet" oder
//                  "ungeeignet", bei Letzterem mit dem Grund in Worten
//   grabbarkeit, verdichtung, schutzwuerdig   der Text der Karte
//   roh            [[Feld, Wert], …] – alles, wie es in der Antwort steht
// Gibt es an dem Punkt keinen Eintrag (etwa auf einem See), kommt null. Lässt
// sich die Antwort nicht lesen, wirft leseAuskunft einen BodenFehler
// „antwort“.
//
// Wie die Antwort aussieht, weiß bisher niemand sicher – darum wird sie erst
// mit den echten Antworten aus Probe P7 gebaut (Prüfdaten dann unter
// tests/daten/boden/). Bis dahin meldet sie genau das.
//   text   die Antwort des Dienstes
//   typ    ihr Content-Type, z. B. "text/xml"
export function leseAuskunft(text, typ) {
  throw new BodenFehler("antwort", `Das Lesen der Bodenkarte kommt erst mit S9 (Antwort: ${typ || "ohne Angabe"}, ${String(text || "").length} Zeichen).`);
}

// Ist diese Bodeneinheit eine „Weißfläche“ – in der Karte nicht kartiert,
// meist dicht bebaut? Laut Auszug aus Einheit.htm steht dann ein X nach der
// Blattnummer und dem Unterstrich („L1234_X…“), oder das Zeichen der Legende
// ist „XG4“ (überbaute Flächen).
// Vor S9 zu prüfen: die genaue Form (Probe P8; Einheit.htm und EIN.pdf).
export const istWeissflaeche = ({ einheit, symbol }) =>
  /^[A-Z]*\d+_X/.test(String(einheit || "").trim()) || /^XG4/.test(String(symbol || "").trim());

// -------------------------------------------------------------------------
// 5. Einordnen: Kürzel, Stufen und Klassen der Karte → Schlüssel
// -------------------------------------------------------------------------
// Alle Tabellen dieses Abschnitts stammen aus Auszügen der Websuche und sind
// VOR S9 AM ORIGINAL ZU PRÜFEN.

// Die Bodenart im Oberboden. Die Karte nennt sie mit den Kürzeln der
// „Bodenkundlichen Kartieranleitung“ (5. Auflage, KA5) – 31 Stück, dazu die
// Torfe. Für den Garten reichen sechs Gruppen.
// Vor S9 zu prüfen: welches Kürzel in welche Gruppe gehört (Annahme der
// Recherche – am Bodenartendiagramm der KA5; Grenzfälle sind Sl4, Lu, Lts und
// Lt3). Vielleicht nennt die Karte auch Unterteilungen (fS, mS, gS) oder
// eigene Gruppen des Geologischen Dienstes – dann kommen sie hier dazu.
const BODENART_GRUPPEN = {
  sand: ["Ss", "Sl2", "Su2"],
  lehmsand: ["Sl3", "Sl4", "Slu", "Su3", "Su4", "St2", "St3"],
  schluff: ["Uu", "Us", "Uls", "Ut2", "Ut3", "Ut4"],
  lehm: ["Ls2", "Ls3", "Ls4", "Lt2", "Lu", "Lts"],
  ton: ["Lt3", "Tu2", "Tu3", "Tu4", "Tl", "Tt", "Ts2", "Ts3", "Ts4"],
  moor: ["Hn", "Hh"],
};

// Wie viel Wasser hält der Boden für die Pflanzen? Die Karte bewertet die
// nutzbare Feldkapazität in sechs Klassen (Grenzen in mm: 25, 75, 125, 175,
// 225); für den Garten reichen drei: wenig, mittel, viel.
// Vor S9 zu prüfen: Namen und Grenzen in NFK.pdf (30.04.2024) – auch, zu
// welcher Klasse ein Wert genau auf der Grenze zählt (hier: zur höheren).
const NFK_KLASSEN = [
  { name: "sehr gering", unterMm: 25, stufe: "wenig" },
  { name: "gering", unterMm: 75, stufe: "wenig" },
  { name: "mittel", unterMm: 125, stufe: "mittel" },
  { name: "hoch", unterMm: 175, stufe: "viel" },
  { name: "sehr hoch", unterMm: 225, stufe: "viel" },
  { name: "extrem hoch", unterMm: Infinity, stufe: "viel" },
];

// Grundwasserstufen: 1 = sehr hoch bis 5 = tiefer als 2 m, 0 = keines. „2A“
// liegt zwischen 2 und 3. Wie tief das jeweils ist, steht in
// standorttexte.js.
// Vor S9 zu prüfen: gws.htm und GW.pdf (die Tiefen stammen aus einem Bericht
// eines Kreises, nicht aus einer amtlichen Tabelle).
const GRUNDWASSER_STUFEN = ["0", "1", "2", "2A", "3", "4", "5"];

// Staunässestufen: 1 sehr schwach bis 5 sehr stark. „0“ oder ein Strich heißt:
// keine Staunässe.
// Vor S9 zu prüfen: sws.htm und SN.pdf – vor allem, wie viele Monate zu
// welcher Stufe gehören.
const STAUNAESSE_STUFEN = { 0: "keine", 1: "schwach", 2: "schwach", 3: "mittel", 4: "stark", 5: "stark" };

// Ökologische Feuchtestufe: wie feucht der Standort für Pflanzen ist – ohne
// Sonne und Klima.
// Vor S9 zu prüfen: die Namen der Stufen in feu.htm.
const FEUCHTE_STUFEN = {
  "sehr trocken": "trocken",
  trocken: "trocken",
  frisch: "frisch",
  "sehr frisch": "frisch",
  wechseltrocken: "wechselfeucht",
  wechselfeucht: "wechselfeucht",
  staunass: "staunass",
  grundfeucht: "feucht",
  feucht: "feucht",
  nass: "nass",
};

// Kann Regenwasser versickern? Drei Klassen; bei „ungeeignet“ nennt die Karte
// einen Grund, an seinen Worten erkannt. Die Muster sind eng gefasst: Auch „zu
// hohe Durchlässigkeit“ kann ein Grund sein (dann filtert der Boden das Wasser
// zu wenig) – das Gegenteil von „zu langsam“. Was nicht passt, zeigt Grünriss
// wörtlich.
// Vor S9 zu prüfen: Namen und Gründe in sic.htm und SIC.pdf (15.12.2023) –
// und die Schwelle: Ein Auszug nennt 86 cm am Tag, ein anderer 173.
const VERSICKERUNG_KLASSEN = { geeignet: "geeignet", "bedingt geeignet": "bedingt", ungeeignet: "ungeeignet" };
const VERSICKERUNG_GRUENDE = [
  ["grundwasser", /grundwasser(?!schutz)|grundnass|grundnäss/],
  ["staunaesse", /stau/],
  ["fels", /fels|festgestein|geringe mächtigkeit|flachgründig/],
  ["langsam", /(gering|niedrig|schlecht)\S* (wasser)?(durchlässig|leitfähig)|undurchlässig/],
];

// Grabbarkeit, Verdichtung und schutzwürdige Böden haben noch keine Tabelle:
// Die Namen ihrer Klassen waren in den Auszügen nicht zu lesen (GBK.pdf,
// VER.pdf, BFE.pdf). Bis S9 zeigt Grünriss sie wörtlich; die Sätze dazu
// stehen in standorttexte.js bereit.
const NOCH_OHNE_TABELLE = ["grabbarkeit", "verdichtung", "schutzwuerdig"];

// --- Kleine Helfer zum Nachschlagen ---------------------------------------
// Steht nichts in dem Feld?
const fehlt = (wert) => wert === undefined || wert === null || String(wert).trim() === "";
// Ein Name ohne Unterschiede in Groß-/Kleinschreibung und Leerzeichen. (Nicht
// für Bodenart-Kürzel: „Sl“ und „sL“ sind verschiedene Böden.)
const schlicht = (wert) => String(wert).trim().toLowerCase().replace(/\s+/g, " ");
// Nachschlagen in einer Tabelle – nur, was wirklich darin steht (ein Wort wie
// „constructor“ ist jedem JavaScript-Objekt bekannt). Sonst null.
const suche = (tabelle, wert) => (Object.prototype.hasOwnProperty.call(tabelle, wert) ? tabelle[wert] : null);

// Zu welcher Gruppe gehört ein Kürzel der KA5 („Sl3“ → „lehmsand“)?
// Unbekannt: null.
export const bodenartGruppe = (kuerzel) =>
  Object.keys(BODENART_GRUPPEN).find((gruppe) => BODENART_GRUPPEN[gruppe].includes(String(kuerzel).trim())) || null;

// Wie viel Wasser hält der Boden: „wenig“, „mittel“ oder „viel“? Es gilt die
// Bewertung der Karte; nennt sie keine (oder eine unbekannte), rechnet
// Grünriss sie aus den Millimetern. Ohne beides: null.
export function wasserStufe({ mm, klasse } = {}) {
  const laut = NFK_KLASSEN.find((k) => k.name === schlicht(klasse));
  if (laut) return laut.stufe;
  return Number.isFinite(mm) && mm >= 0 ? NFK_KLASSEN.find((k) => mm < k.unterMm).stufe : null;
}

// Eine Auskunft (siehe Abschnitt 4) → Schlüssel für die Texte:
//   weissflaeche     true/false
//   bodenartGruppe   sand · lehmsand · schluff · lehm · ton · moor
//   wasserStufe      wenig · mittel · viel
//   grundwasser      "0" · "1" · "2" · "2A" · "3" · "4" · "5"
//   staunaesse       keine · schwach · mittel · stark
//   feuchte          trocken · frisch · wechselfeucht · staunass · feucht ·
//                    nass
//   versickerung     { klasse: geeignet · bedingt · ungeeignet,
//                      grund: grundwasser · staunaesse · fels · langsam }
//   unbekannt        [[Feld, Wert der Karte], …] – was Grünriss nicht kennt,
//                    auch ein Grund beim Versickern („versickerungGrund“). Es
//                    wird nie geraten, sondern wörtlich gezeigt.
// Nennt die Karte etwas nicht oder kennt Grünriss es nicht, steht dort null.
export function einordnen(auskunft) {
  const a = auskunft || {};
  const { bodenart = {}, nfk = {}, grundwasser = {}, staunaesse = {}, versickerung = {} } = ohneNull(a);
  const unbekannt = [];
  // Schlägt einen Wert nach und merkt sich, was nicht gefunden wurde.
  const finde = (feld, wert, nachschlagen, anzeige = wert) => {
    if (fehlt(wert)) return null;
    const schluessel = nachschlagen(wert);
    if (schluessel === null) unbekannt.push([feld, String(anzeige).trim()]);
    return schluessel;
  };

  const ergebnis = {
    weissflaeche: a.weissflaeche === true,
    // Unbekannt zeigen wir lieber in Worten als mit dem Kürzel. (Kennt die
    // Karte nur Worte, sind sie unbekannt, bis S9 sie einordnet.)
    bodenartGruppe: finde("bodenart", fehlt(bodenart.kuerzel) ? bodenart.text : bodenart.kuerzel, bodenartGruppe, fehlt(bodenart.text) ? bodenart.kuerzel : bodenart.text),
    // (Mit Millimetern braucht es die Klasse nicht – dann bleibt nichts
    // unbekannt.)
    wasserStufe: finde("wasser", fehlt(nfk.klasse) ? nfk.mm : nfk.klasse, () => wasserStufe(nfk)),
    grundwasser: finde("grundwasser", grundwasser.stufe, (stufe) => {
      const gross = String(stufe).trim().toUpperCase();
      return GRUNDWASSER_STUFEN.includes(gross) ? gross : null;
    }),
    // Ein Strich („– – –“) heißt in der Karte: keine Staunässe.
    staunaesse: finde("staunaesse", staunaesse.stufe, (stufe) =>
      /^[-–—\s]+$/.test(String(stufe)) ? "keine" : suche(STAUNAESSE_STUFEN, schlicht(stufe)),
    ),
    feuchte: finde("feuchte", a.feuchte, (stufe) => suche(FEUCHTE_STUFEN, schlicht(stufe))),
    versickerung: null,
    unbekannt,
  };
  const klasse = finde("versickerung", versickerung.klasse, (name) => suche(VERSICKERUNG_KLASSEN, schlicht(name)));
  // (Einen Grund nennt die Karte nur bei „ungeeignet“. Steht er woanders, hat
  // Grünriss keinen Satz dafür – dann steht auch er wörtlich da.)
  const [grund = null] = (klasse === "ungeeignet" && VERSICKERUNG_GRUENDE.find(([, muster]) => muster.test(schlicht(versickerung.grund || "")))) || [];
  if (klasse) ergebnis.versickerung = { klasse, grund };
  if (!grund) finde("versickerungGrund", versickerung.grund, () => null);
  for (const feld of NOCH_OHNE_TABELLE) finde(feld, a[feld], () => null);
  return ergebnis;
}

// Die Felder einer Auskunft ohne die, in denen null steht (dann gilt oben der
// leere Ersatz).
const ohneNull = (a) => Object.fromEntries(Object.entries(a).filter(([, wert]) => wert !== null));

// -------------------------------------------------------------------------
// 6. Alle fünf Punkte fragen
// -------------------------------------------------------------------------
// parcels: die Flurstücke des Gartens (mit „ring25832“).
// optionen:
//   dienst      Adresse der Bodenkarte (Pflicht; BK50_WMS_URL aus main.js)
//   signal      (freiwillig) ein AbortSignal: Schließt die Nutzerin die
//               Karte, brechen alle Anfragen ab (BodenFehler „abgebrochen“)
//   wartezeit   Millisekunden je Anfrage (Standard 10.000)
//   ebenen, format   siehe bodenAdresse (Standard: STANDARD, nach Probe P7)
//   holen, lesen, heute   für die Tests: statt fetch, statt leseAuskunft und
//               statt des heutigen Datums
// Rückgabe:
//   mitte       die Auskunft an der Mitte des Grundstücks – null, wenn die
//               Karte dort keinen Eintrag hat
//   nachbarn    die vier Auskünfte nebenan (Norden, Osten, Süden, Westen);
//               null, wo keine kam
//   andere      davon die Böden, die anders sind als der an der Mitte – jeder
//               nur einmal
//   abgerufen   das Datum von heute, z. B. "2026-12-25" (für die Quelle)
// Die fünf Anfragen gehen gleichzeitig hinaus. Zählen muss nur die Mitte:
// Fehlt nebenan eine Antwort, weiß Grünriss dort eben nichts. Kommt an der
// Mitte keine, wirft holeBoden einen BodenFehler.
// (Soll die Bodenkarte gar nicht gezeigt werden – STANDARD.karteZeigen –,
// geht nichts hinaus, und es kommt null.)
export async function holeBoden(
  parcels,
  {
    dienst,
    signal,
    wartezeit = STANDARD.wartezeitMs,
    ebenen = STANDARD.ebenen,
    format = STANDARD.infoFormat,
    holen = (adresse, init) => fetch(adresse, init),
    lesen = leseAuskunft,
    heute = new Date(),
  } = {},
) {
  if (!STANDARD.karteZeigen) return null;
  // Erst alle Adressen bauen: Fehlt eine Angabe, geht gar nichts hinaus.
  const punkte = bodenPunkte(parcels);
  const adresse = (punkt) => bodenAdresse(punkt, { dienst, ebenen, format });
  const adresseMitte = adresse(punkte.mitte);
  const adressenNachbarn = punkte.nachbarn.map(adresse);
  const istAbgebrochen = () => !!signal && signal.aborted;
  if (istAbgebrochen()) throw abgebrochen();

  // Ein gemeinsamer Schalter für alle fünf Anfragen: Er bricht ab, wenn der
  // Aufrufer abbricht – und wenn die Mitte scheitert (dann nützt der Rest
  // nichts mehr).
  const alle = new AbortController();
  const vonAussen = () => alle.abort();
  if (signal) signal.addEventListener("abort", vonAussen, { once: true });
  const frage = async (wohin) => {
    const { text, typ } = await holeText(holen, wohin, wartezeit, alle.signal);
    return lesen(text, typ) || null;
  };
  try {
    const nebenan = Promise.all(adressenNachbarn.map((wohin) => frage(wohin).catch(() => null)));
    const mitte = await frage(adresseMitte);
    const nachbarn = await nebenan;
    if (istAbgebrochen()) throw abgebrochen();
    return { mitte, nachbarn, andere: andereBoeden(mitte, nachbarn), abgerufen: alsDatum(heute) };
  } catch (fehler) {
    if (istAbgebrochen()) throw abgebrochen();
    if (fehler instanceof BodenFehler) throw fehler;
    // Beim Lesen ist etwas schiefgegangen, womit niemand gerechnet hat.
    throw new BodenFehler("antwort", `Die Auskunft der Bodenkarte ließ sich nicht lesen: ${fehler && fehler.message}`);
  } finally {
    alle.abort();
    if (signal) signal.removeEventListener("abort", vonAussen);
  }
}

// Eine Adresse holen – mit Zeitgrenze für Antwort und Inhalt zusammen.
// Rückgabe: { text, typ }; sonst ein BodenFehler „nicht-erreichbar“.
async function holeText(holen, adresse, wartezeit, signal) {
  const abbruch = new AbortController();
  const uhr = setTimeout(() => abbruch.abort(), wartezeit);
  const vonAussen = () => abbruch.abort();
  signal.addEventListener("abort", vonAussen, { once: true });
  try {
    const antwort = await holen(adresse, { signal: abbruch.signal });
    if (!antwort.ok) throw new Error(`Status ${antwort.status}`);
    const text = alsText(await antwort.arrayBuffer());
    // Kartendienste schicken ihre Fehlermeldungen mit Status 200 (wie das
    // Kataster): <ServiceException>…
    if (/<(\w+:)?ServiceException/.test(text)) throw new Error("Fehlermeldung des Dienstes");
    return { text, typ: (antwort.headers && antwort.headers.get("content-type")) || "" };
  } catch (fehler) {
    throw new BodenFehler("nicht-erreichbar", `Die Bodenkarte ist nicht zu erreichen: ${fehler && fehler.message}`);
  } finally {
    clearTimeout(uhr);
    signal.removeEventListener("abort", vonAussen);
  }
}

// Die Bytes einer Antwort als Text. Ältere Dienste schreiben ihre Umlaute noch
// in ISO-8859-1 statt in UTF-8 – falsch gelesen würde aus „mäßig trocken“
// „m??ig trocken“, und Grünriss kennte die Stufe nicht. Welche Schrift es ist,
// sieht man den Bytes an: Solche Umlaute sind in UTF-8 kein gültiges Zeichen.
function alsText(bytes) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes); // (umfasst ISO-8859-1)
  }
}

// Woran erkennt man einen Boden wieder? An der Kennung seiner Einheit – fehlt
// sie, am Zeichen der Legende.
const kennungVon = (auskunft) => (auskunft && String(auskunft.einheit || auskunft.symbol || "")) || "";

// Die Böden nebenan, die anders sind als der an der Mitte – jeder einmal, in
// der Reihenfolge der Punkte.
function andereBoeden(mitte, nachbarn) {
  const gesehen = new Set([kennungVon(mitte), ""]);
  const andere = [];
  for (const auskunft of nachbarn) {
    const kennung = kennungVon(auskunft);
    if (gesehen.has(kennung)) continue;
    gesehen.add(kennung);
    andere.push(auskunft);
  }
  return andere;
}

// Ein Datum als Text zum Merken: "2026-12-25" (nach dem Kalender des Geräts).
function alsDatum(d) {
  const zweistellig = (z) => String(z).padStart(2, "0");
  return `${d.getFullYear()}-${zweistellig(d.getMonth() + 1)}-${zweistellig(d.getDate())}`;
}
