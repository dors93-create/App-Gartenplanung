// =========================================================================
// Test „Boden der Gegend“: src/boden.js und die Boden-Texte in
// src/standorttexte.js – ohne Browser und ohne Netz
// -------------------------------------------------------------------------
// Geprüft wird (Bauplan Schritt 5, Abschnitte 2.5 und 2.6):
//   - die Anfrage an die Bodenkarte, Zeichen für Zeichen – gebaut wie die
//     Anfrage nach dem Flugdatum in luftbild.js;
//   - wo gefragt wird: Mitte des Grundstücks (auch bei L-Form und getrennten
//     Flurstücken) und vier Punkte in genau 75 m;
//   - das Einordnen: jede Bodenart der KA5, jede Klasse und Stufe, jede
//     Grenze – und dass Unbekanntes nie geraten wird, sondern wörtlich dasteht
//     (auch ein Grund beim Versickern und eine Bodenart nebenan);
//   - alle fünf Anfragen: gleichzeitig, mit Zeitgrenze und Abbruch; Fehler
//     des Dienstes mit Status 200; fehlende Nachbarn stören nicht; Umlaute in
//     UTF-8 wie in ISO-8859-1;
//   - jeder Satz der Karte „Boden der Gegend“ und der Fingerprobe wörtlich,
//     die Pflicht-Quellenangabe, die Karte ohne Bodenkarte (Frage F4 c) – und
//     dass sich die Sätze einer Karte nie widersprechen (alle Paare).
// Alle Antworten sind erfunden: Wie der Dienst wirklich antwortet, zeigt erst
// die Probe P7 – so lange gibt es leseAuskunft nur als Versprechen, und die
// Prüfungen lesen ihre erfundenen Antworten mit einem eigenen kleinen Leser.
// Aufruf: node tests/boden.test.mjs (oder npm test)
// =========================================================================
import { isDeepStrictEqual as gleich } from "node:util";

// Die Uhr geht wie in NRW, egal, wo die Prüfung läuft: Kurz nach Mitternacht
// ist dort schon der nächste Tag, in der Weltzeit noch der vorige (Abschnitt 4).
process.env.TZ = "Europe/Berlin";

const quelle = (pfad) => new URL(pfad, import.meta.url).href;
const B = await import(quelle("../src/boden.js"));
const T = await import(quelle("../src/standorttexte.js"));
const L = await import(quelle("../src/luftbild.js"));

let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };
const abschnitt = (titel) => console.log("\n--- " + titel + " ---");
const hinweisOffen = (text) => console.log("HINWEIS (offen) " + text);
const wortlaut = (wozu, ist, soll) => pruefe(`${wozu}: „${soll}“`, ist === soll, ist === soll ? "" : `stattdessen „${ist}“`);
// Welcher Grund steht im Fehler? (null: gar kein Fehler)
const grundVon = async (tun) => {
  try {
    await tun();
    return null;
  } catch (e) {
    return e instanceof B.BodenFehler ? e.grund : `${e.name}: ${e.message}`;
  }
};

const DIENST = "https://boden.beispiel.invalid/bk050"; // erfunden – hier geht nichts ins Netz

// -------------------------------------------------------------------------
abschnitt("1. Die Anfrage");
// -------------------------------------------------------------------------
{
  const adresse = B.bodenAdresse([399000, 5757000], { dienst: DIENST, ebenen: ["bodenart", "nfk"], format: "text/xml" });
  const soll =
    "https://boden.beispiel.invalid/bk050?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&STYLES=" +
    "&CRS=EPSG:25832&BBOX=398950.0,5756950.0,399050.0,5757050.0&WIDTH=101&HEIGHT=101&I=50&J=50" +
    "&INFO_FORMAT=text/xml&FEATURE_COUNT=5&LAYERS=bodenart,nfk&QUERY_LAYERS=bodenart,nfk";
  pruefe("Zeichen für Zeichen: 100 m × 100 m um den Punkt, gefragt wird die Mitte, höchstens 5 Einträge", adresse === soll, adresse);
  const punkt = [406123.456, 5760987.654];
  pruefe("mit einer Ebene und dem Format des Luftbild-Dienstes genau dieselbe Adresse wie infoAdresse (luftbild.js)", B.bodenAdresse(punkt, { dienst: DIENST, ebenen: ["ebene"], format: "application/vnd.ogc.gml", anzahl: 10 }) === L.infoAdresse(DIENST, "ebene", punkt, 10));
  const mitUmlaut = B.bodenAdresse(punkt, { dienst: DIENST, ebenen: ["Staunässe & mehr", "GW"], format: "text/html" });
  pruefe("Leerzeichen, Umlaut und & im Namen einer Ebene sind verschlüsselt, das Komma dazwischen bleibt", mitUmlaut.endsWith("&LAYERS=Staun%C3%A4sse%20%26%20mehr,GW&QUERY_LAYERS=Staun%C3%A4sse%20%26%20mehr,GW"), mitUmlaut.slice(-90));
  const alsFormat = (format) => new URL(B.bodenAdresse(punkt, { dienst: DIENST, ebenen: ["a"], format })).searchParams.get("INFO_FORMAT");
  const formate = ["text/xml", "text/html", "application/vnd.ogc.gml", "application/geo+json", "text/xml; subtype=gml/3.1.1", "application/json&FEATURE_COUNT=1"];
  pruefe("der Dienst liest jedes Format genau so, wie es gemeint ist – auch mit „+“, „;“ und Leerzeichen", formate.every((f) => alsFormat(f) === f), formate.map(alsFormat).join(" | "));
  const wirft = (optionen) => { try { B.bodenAdresse(punkt, optionen); return ""; } catch (e) { return e instanceof B.BodenFehler ? "BodenFehler" : e.message; } };
  pruefe("fehlt Dienst, Ebene oder Format, ist das ein Fehler im Programm (kein BodenFehler) – so auch, bis P6/P7 die Werte liefern", /Adresse der Bodenkarte/.test(wirft({ ebenen: ["a"], format: "b" })) && /Ebenen/.test(wirft({ dienst: DIENST, format: "b" })) && /Format/.test(wirft({ dienst: DIENST, ebenen: ["a"] })) && B.STANDARD.ebenen === null && B.STANDARD.infoFormat === null);
}

// -------------------------------------------------------------------------
abschnitt("2. Wo gefragt wird");
// -------------------------------------------------------------------------
const OST = 399000, NORD = 5757000;
const ring = (...ecken) => { const r = ecken.map(([x, y]) => [OST + x, NORD + y]); return [...r, [...r[0]]]; };
const parzelle = (...ecken) => ({ ring25832: ring(...ecken) });
const rechteck = (x, y, b, t) => parzelle([x, y], [x + b, y], [x + b, y + t], [x, y + t]);
const nah = ([x, y], [sx, sy]) => Math.hypot(x - OST - sx, y - NORD - sy) < 1e-6;
const mitteVon = (...parzellen) => B.bodenPunkte(parzellen).mitte;
const inMetern = ([x, y]) => `${(x - OST).toFixed(3)} / ${(y - NORD).toFixed(3)}`;
{
  const { mitte, nachbarn } = B.bodenPunkte([rechteck(0, 0, 40, 30)]);
  pruefe("Rechteck 40 m × 30 m: die Mitte", nah(mitte, [20, 15]), inMetern(mitte));
  pruefe("die vier Nachbarpunkte liegen genau 75 m im Norden, Osten, Süden und Westen", nachbarn.length === 4 && nah(nachbarn[0], [20, 90]) && nah(nachbarn[1], [95, 15]) && nah(nachbarn[2], [20, -60]) && nah(nachbarn[3], [-55, 15]), nachbarn.map(inMetern).join(" | "));
  pruefe("… dieselben Punkte auch für einen einzelnen Ort (für die Hol-Seite)", gleich(B.nachbarPunkte([1000, 2000]), [[1000, 2075], [1075, 2000], [1000, 1925], [925, 2000]]));
  const andersherum = { ring25832: [...ring([0, 0], [40, 0], [40, 30], [0, 30])].reverse() };
  pruefe("egal, ob der Umriss rechts- oder linksherum läuft – auch gemischt", nah(mitteVon(andersherum), [20, 15]) && nah(mitteVon(andersherum, rechteck(40, 0, 40, 30)), [40, 15]));
  pruefe("zwei Flurstücke: Das größere zählt mehr (nicht die Mitte zwischen beiden Mitten, 12,5)", nah(mitteVon(rechteck(0, 0, 10, 20), rechteck(10, 0, 20, 20)), [15, 10]), inMetern(mitteVon(rechteck(0, 0, 10, 20), rechteck(10, 0, 20, 20))));
  // Ein Winkel, dessen Schwerpunkt (19,9 / 9,9) außerhalb liegt
  const winkel = parzelle([0, 0], [60, 0], [60, 5], [5, 5], [5, 40], [0, 40]);
  pruefe("L-Form, Schwerpunkt außerhalb: der nächste Punkt des Grundstücks", nah(mitteVon(winkel), [(300 * 30 + 175 * 2.5) / 475, 5]), inMetern(mitteVon(winkel)));
  pruefe("zwei Flurstücke über Eck: Der nächste Punkt ist eine Ecke (nicht ein Punkt neben der Seite)", nah(mitteVon(rechteck(0, 0, 10, 10), rechteck(30, 30, 14, 14)), [30, 30]), inMetern(mitteVon(rechteck(0, 0, 10, 10), rechteck(30, 30, 14, 14))));
  pruefe("zwei Flurstücke mit einer Straße dazwischen: der nächste Punkt am größeren", nah(mitteVon(rechteck(0, 0, 10, 20), rechteck(30, 0, 20, 20)), [30, 10]), inMetern(mitteVon(rechteck(0, 0, 10, 20), rechteck(30, 0, 20, 20))));
  pruefe("ein Umriss ohne Fläche (alle Punkte auf einer Linie): kein Absturz, ein Punkt darauf", nah(mitteVon(parzelle([0, 0], [10, 0], [20, 0])), [0, 0]));
}
pruefe("ohne Umriss: BodenFehler „kein-grundstueck“", (await grundVon(() => B.bodenPunkte([]))) === "kein-grundstueck" && (await grundVon(() => B.bodenPunkte(null))) === "kein-grundstueck" && (await grundVon(() => B.bodenPunkte([{ id: "a" }, null]))) === "kein-grundstueck");

// -------------------------------------------------------------------------
abschnitt("3. Einordnen: Kürzel, Stufen und Klassen der Karte");
// -------------------------------------------------------------------------
{
  // Die 31 Bodenarten der KA5 und zwei Torfe – hier noch einmal von Hand
  const KA5 = {
    sand: "Ss Sl2 Su2",
    lehmsand: "Sl3 Sl4 Slu Su3 Su4 St2 St3",
    schluff: "Uu Us Uls Ut2 Ut3 Ut4",
    lehm: "Ls2 Ls3 Ls4 Lt2 Lts Lu",
    ton: "Lt3 Ts2 Ts3 Ts4 Tu2 Tu3 Tu4 Tl Tt",
    moor: "Hn Hh",
  };
  const paare = Object.entries(KA5).flatMap(([gruppe, liste]) => liste.split(" ").map((kuerzel) => [kuerzel, gruppe]));
  const falsch = paare.filter(([kuerzel, gruppe]) => B.bodenartGruppe(kuerzel) !== gruppe);
  pruefe(`jede der 31 Bodenarten der KA5 (und Nieder- und Hochmoortorf) hat genau eine Gruppe`, paare.length === 33 && new Set(paare.map(([k]) => k)).size === 33 && falsch.length === 0, falsch.map(([k]) => k).join(", "));
  pruefe("jede Gruppe hat einen Text", Object.keys(KA5).every((gruppe) => T.BODEN.bodenart[gruppe] && T.BODEN.bodenart[gruppe].satz) && Object.keys(T.BODEN.bodenart).length === 6);
  const fremd = ["lS", "sL", "SL3", "sl3", "Sl5", "Sl", "X", "fS", "", "constructor", null, undefined, 3];
  pruefe("unbekannte Kürzel werden nicht geraten – auch nicht „lS“ (lehmiger Sand der Bodenschätzung) als „Ls“; Leerzeichen stören nicht", fremd.every((k) => B.bodenartGruppe(k) === null) && B.bodenartGruppe(" Sl3 ") === "lehmsand", fremd.filter((k) => B.bodenartGruppe(k) !== null).join(", "));
}
{
  const klassen = { "sehr gering": "wenig", gering: "wenig", mittel: "mittel", hoch: "viel", "sehr hoch": "viel", "extrem hoch": "viel" };
  pruefe("Wasser: jede der sechs nFK-Klassen (auch anders geschrieben)", Object.entries(klassen).every(([klasse, stufe]) => B.wasserStufe({ klasse }) === stufe) && B.wasserStufe({ klasse: " Sehr  Hoch " }) === "viel");
  const grenzen = [[0, "wenig"], [24.9, "wenig"], [25, "wenig"], [74.9, "wenig"], [75, "mittel"], [110, "mittel"], [124.9, "mittel"], [125, "viel"], [175, "viel"], [225, "viel"], [300, "viel"]];
  const falsch = grenzen.filter(([mm, stufe]) => B.wasserStufe({ mm }) !== stufe);
  pruefe("… aus Millimetern, an jeder Grenze (75 und 125 mm)", falsch.length === 0, falsch.join(" | "));
  pruefe("… die Bewertung der Karte geht vor; eine unbekannte Bewertung wird aus den Millimetern gerechnet; ohne beides nichts", B.wasserStufe({ mm: 80, klasse: "hoch" }) === "viel" && B.wasserStufe({ mm: 80, klasse: "ganz gut" }) === "mittel" && B.wasserStufe({ klasse: "ganz gut" }) === null && B.wasserStufe({}) === null && B.wasserStufe() === null && B.wasserStufe({ mm: NaN }) === null && B.wasserStufe({ mm: -5 }) === null);
}
const stufe = (feld, wert) => B.einordnen({ [feld]: { stufe: wert } })[feld];
pruefe("Grundwasser: jede Stufe (0, 1, 2, 2A, 3, 4, 5), auch als Zahl und klein geschrieben", ["0", "1", "2", "2A", "3", "4", "5"].every((s) => stufe("grundwasser", s) === s) && stufe("grundwasser", 4) === "4" && stufe("grundwasser", 0) === "0" && stufe("grundwasser", " 2a ") === "2A");
pruefe("Staunässe: 0 keine, 1 und 2 schwach, 3 mittel, 4 und 5 stark – ein Strich heißt: keine", gleich(["0", "1", "2", "3", "4", "5"].map((s) => stufe("staunaesse", s)), ["keine", "schwach", "schwach", "mittel", "stark", "stark"]) && stufe("staunaesse", 0) === "keine" && stufe("staunaesse", "– – –") === "keine" && stufe("staunaesse", "---") === "keine");
{
  const feuchte = { "sehr trocken": "trocken", trocken: "trocken", frisch: "frisch", "sehr frisch": "frisch", wechseltrocken: "wechselfeucht", wechselfeucht: "wechselfeucht", staunass: "staunass", grundfeucht: "feucht", feucht: "feucht", nass: "nass" };
  pruefe("ökologische Feuchte: jede der zehn Stufen", Object.entries(feuchte).every(([name, schluessel]) => B.einordnen({ feuchte: name }).feuchte === schluessel && T.BODEN.feuchte[schluessel]) && B.einordnen({ feuchte: "Sehr Frisch" }).feuchte === "frisch");
}
{
  const v = (klasse, grund) => B.einordnen({ versickerung: { klasse, grund } }).versickerung;
  pruefe("Versickerung: geeignet, bedingt geeignet, ungeeignet", v("geeignet").klasse === "geeignet" && v("bedingt geeignet").klasse === "bedingt" && v("Ungeeignet").klasse === "ungeeignet");
  pruefe("… der Grund bei „ungeeignet“, an seinen Worten erkannt", [["Grundwasser zu hoch", "grundwasser"], ["grundnass", "grundwasser"], ["starke Staunässe", "staunaesse"], ["staunass", "staunaesse"], ["geringe Mächtigkeit des Lockergesteins", "fels"], ["Festgestein", "fels"], ["zu geringe Wasserleitfähigkeit", "langsam"], ["gering durchlässig", "langsam"], ["schlechte Durchlässigkeit", "langsam"], ["wasserundurchlässige Schicht", "langsam"], ["aus anderen Gründen", null], ["", null], [undefined, null]].every(([worte, grund]) => v("ungeeignet", worte).grund === grund));
  const nichtErkannt = (klasse, grund) => { const e = B.einordnen({ versickerung: { klasse, grund } }); return e.versickerung.grund === null && gleich(e.unbekannt, [["versickerungGrund", grund]]); };
  pruefe("… nicht geraten, sondern wörtlich gemerkt: ein Grund, der das Gegenteil meint („zu hohe Durchlässigkeit“ ist nicht „zu langsam“), oder einer, den Grünriss nicht kennt", ["zu hohe Durchlässigkeit", "Wasserdurchlässigkeit zu hoch, Filterwirkung zu gering", "Hangneigung über 20 %", "Grundwasserschutz", "Lockergestein"].every((grund) => nichtErkannt("ungeeignet", grund)));
  pruefe("… nur dort (nicht bei „geeignet“) – ein Grund an anderer Stelle steht wörtlich da", nichtErkannt("geeignet", "Grundwasser") && nichtErkannt("bedingt geeignet", "Staunässe") && B.einordnen({ versickerung: { klasse: "ungeeignet", grund: "Staunässe" } }).unbekannt.length === 0);
}
{
  const e = B.einordnen({ bodenart: { kuerzel: "Xk7", text: "kiesiger Lehm" }, nfk: { klasse: "ganz gut" }, grundwasser: { stufe: "7" }, staunaesse: { stufe: "9" }, feuchte: "matschig", versickerung: { klasse: "vielleicht" }, grabbarkeit: "Stufe 3", verdichtung: "hoch", schutzwuerdig: "sw2_bf" });
  pruefe("Unbekanntes wird nie geraten: kein Schlüssel, dafür wörtlich gemerkt (die Bodenart in Worten statt als Kürzel)", ["bodenartGruppe", "wasserStufe", "grundwasser", "staunaesse", "feuchte", "versickerung"].every((feld) => e[feld] === null) && gleich(e.unbekannt, [["bodenart", "kiesiger Lehm"], ["wasser", "ganz gut"], ["grundwasser", "7"], ["staunaesse", "9"], ["feuchte", "matschig"], ["versickerung", "vielleicht"], ["grabbarkeit", "Stufe 3"], ["verdichtung", "hoch"], ["schutzwuerdig", "sw2_bf"]]), JSON.stringify(e.unbekannt));
  pruefe("… auch Wörter, die jedes JavaScript-Objekt kennt („constructor“)", B.einordnen({ feuchte: "constructor", staunaesse: { stufe: "toString" }, versickerung: { klasse: "valueOf" } }).unbekannt.length === 3);
  const leer = { weissflaeche: false, bodenartGruppe: null, wasserStufe: null, grundwasser: null, staunaesse: null, feuchte: null, versickerung: null, unbekannt: [] };
  pruefe("was die Karte nicht nennt, fehlt einfach (leere Auskunft, leere Felder, null)", [null, undefined, {}, { bodenart: null, nfk: null, grundwasser: { stufe: "" }, staunaesse: {}, feuchte: " ", versickerung: null, grabbarkeit: "" }].every((a) => gleich(B.einordnen(a), leer)));
  pruefe("Kürzel ohne Worte: Das Kürzel steht da; Worte ohne Kürzel: die Worte", gleich(B.einordnen({ bodenart: { kuerzel: "Xk7" } }).unbekannt, [["bodenart", "Xk7"]]) && gleich(B.einordnen({ bodenart: { text: "sandiger Lehm" } }).unbekannt, [["bodenart", "sandiger Lehm"]]));
}
pruefe("Weißfläche: ein X nach der Blattnummer oder „XG4“ in der Legende – ein X an anderer Stelle nicht", B.istWeissflaeche({ einheit: "L0000_X1" }) && B.istWeissflaeche({ symbol: "XG4" }) && !B.istWeissflaeche({ einheit: "L0000_B1X" }) && !B.istWeissflaeche({ einheit: "L0000_B1", symbol: "B1" }) && !B.istWeissflaeche({}));

// -------------------------------------------------------------------------
abschnitt("4. Alle fünf Anfragen");
// -------------------------------------------------------------------------
const GARTEN = [rechteck(0, 0, 40, 30)];
const HEUTE = new Date(2026, 11, 25, 0, 30);
// Ein erfundener Dienst: Er antwortet je Punkt mit einer Auskunft als JSON.
// „boeden“: Auskünfte in der Reihenfolge Mitte, Norden, Osten, Süden, Westen –
// eine Funktion darf auch eine ganz andere Antwort geben.
const reihenfolge = [[20, 15], [20, 90], [95, 15], [20, -60], [-55, 15]];
const welcherPunkt = (adresse) => {
  const [west, sued] = new URL(adresse).searchParams.get("BBOX").split(",").map(Number);
  return reihenfolge.findIndex(([x, y]) => Math.abs(west + 50 - OST - x) < 0.1 && Math.abs(sued + 50 - NORD - y) < 0.1);
};
function dienst(boeden) {
  const adressen = [];
  const holen = async (adresse, { signal }) => {
    adressen.push(adresse);
    const antwort = boeden[welcherPunkt(adresse)];
    if (typeof antwort === "function") return antwort(signal);
    return new Response(JSON.stringify(antwort), { headers: { "content-type": "application/json" } });
  };
  return { adressen, holen };
}
const frage = (holen, mehr = {}) => B.holeBoden(GARTEN, { dienst: DIENST, ebenen: ["alles"], format: "text/xml", lesen: (text) => JSON.parse(text), heute: HEUTE, holen, ...mehr });
// Antwortet nie – bis die Anfrage abgebrochen wird (so verhält sich fetch).
const haengt = (signal) => new Promise((_, nein) => { signal.addEventListener("abort", () => nein(new DOMException("The operation was aborted.", "AbortError")), { once: true }); });
const a = { einheit: "L0000_A1", bodenart: { kuerzel: "Sl3" } };
const b = { einheit: "L0000_B1", bodenart: { kuerzel: "Ls3" } };
const c = { einheit: "L0000_C1", bodenart: { kuerzel: "Hn" } };
{
  const d = dienst([a, b, a, b, c]);
  const ergebnis = await frage(d.holen);
  pruefe("fünf Anfragen: die Mitte und vier Punkte in 75 m, je eine", d.adressen.length === 5 && gleich(d.adressen.map(welcherPunkt).sort(), [0, 1, 2, 3, 4]) && d.adressen.every((x) => x.startsWith(`${DIENST}?SERVICE=WMS&`) && x.includes("INFO_FORMAT=text/xml") && x.endsWith("&LAYERS=alles&QUERY_LAYERS=alles")), d.adressen.length + " Anfragen");
  pruefe("Ergebnis: Mitte, vier Nachbarn, die anderen Böden je einmal, das Datum von heute (nach dem Kalender des Geräts)", gleich(ergebnis, { mitte: a, nachbarn: [b, a, b, c], andere: [b, c], abgerufen: "2026-12-25" }), JSON.stringify(ergebnis));
}
{
  // Alle fünf gehen hinaus, bevor die erste Antwort da ist.
  let offen = 0, hoechstens = 0;
  const holen = async () => { offen++; hoechstens = Math.max(hoechstens, offen); await new Promise((r) => setTimeout(r, 20)); offen--; return new Response(JSON.stringify(a)); };
  await frage(holen);
  pruefe("alle fünf gehen gleichzeitig hinaus", hoechstens === 5, `${hoechstens} auf einmal`);
}
{
  const ohneKennung = await frage(dienst([a, { bodenart: { kuerzel: "Ls3" } }, a, a, a]).holen);
  const nurSymbol = await frage(dienst([{ symbol: "B1" }, { symbol: "G2" }, { symbol: "B1" }, { symbol: "G2" }, { symbol: "B1" }]).holen);
  pruefe("ein Nachbar ohne Kennung zählt nicht als anderer Boden; ohne Kennung der Einheit gilt das Zeichen der Legende", ohneKennung.andere.length === 0 && gleich(nurSymbol.andere, [{ symbol: "G2" }]));
  const see = await frage(dienst([null, b, null, null, null]).holen);
  pruefe("an der Mitte kein Eintrag (etwa ein See): mitte ist null, kein Fehler; der Boden nebenan zählt", see.mitte === null && gleich(see.andere, [b]));
}
const antwortMit = (text, init) => () => new Response(text, init);
const FEHLERMELDUNG = '<?xml version="1.0"?><ServiceExceptionReport><ServiceException code="LayerNotDefined">Layer nicht bekannt</ServiceException></ServiceExceptionReport>';
{
  // Umlaute: Ein älterer Dienst schreibt sie in ISO-8859-1 (ein Byte je
  // Zeichen) statt in UTF-8 – mal sagt er es im Kopf der Antwort, mal nur in
  // der ersten Zeile, mal gar nicht.
  const auskunft = { einheit: "L0000_A1", bodenart: { text: "kiesiger, mäßig steiniger Lößlehm" }, versickerung: { klasse: "ungeeignet", grund: "starke Staunässe" } };
  const alt = Uint8Array.from(JSON.stringify(auskunft), (zeichen) => zeichen.charCodeAt(0));
  const faelle = [[alt, "text/xml;charset=ISO-8859-1"], [alt, "text/xml"], [alt, undefined], [new TextEncoder().encode(JSON.stringify(auskunft)), "text/xml"], [new TextEncoder().encode(JSON.stringify(auskunft)), "text/xml; charset=ISO-8859-1"]];
  const gelesen = [];
  for (const [bytes, art] of faelle) gelesen.push((await frage(dienst([() => new Response(bytes, art ? { headers: { "content-type": art } } : {}), a, a, a, a]).holen)).mitte);
  pruefe("Umlaute kommen heil an – in UTF-8 wie in ISO-8859-1, was immer der Dienst dazu sagt", gelesen.every((m) => gleich(m, auskunft)), gelesen.map((m) => m.bodenart.text).join(" | "));
}
{
  const nichtDa = (mitte) => grundVon(() => frage(dienst([mitte, a, a, a, a]).holen));
  pruefe("Mitte mit Status 500 oder 404: „nicht-erreichbar“", (await nichtDa(antwortMit("kaputt", { status: 500 }))) === "nicht-erreichbar" && (await nichtDa(antwortMit("", { status: 404 }))) === "nicht-erreichbar");
  pruefe("… Netzfehler (auch: der Dienst lässt den Browser nicht lesen, CORS): „nicht-erreichbar“", (await nichtDa(() => { throw new TypeError("Failed to fetch"); })) === "nicht-erreichbar");
  pruefe("… eine Fehlermeldung des Dienstes mit Status 200 (ServiceException, auch mit Vorsilbe): „nicht-erreichbar“", (await nichtDa(antwortMit(FEHLERMELDUNG))) === "nicht-erreichbar" && (await nichtDa(antwortMit(FEHLERMELDUNG.replaceAll("Service", "ogc:Service")))) === "nicht-erreichbar");
  pruefe("… unlesbar: „antwort“ – ob der Leser das selbst meldet oder stolpert", (await nichtDa(antwortMit("das ist kein JSON"))) === "antwort" && (await grundVon(() => frage(dienst([a, a, a, a, a]).holen, { lesen: () => { throw new B.BodenFehler("antwort", "x"); } }))) === "antwort");
}
{
  const teils = await frage(dienst([a, antwortMit("kaputt", { status: 500 }), antwortMit(FEHLERMELDUNG), antwortMit("kein JSON"), b]).holen);
  pruefe("scheitern nur Nachbarn, bleibt die Karte: Dort steht null", gleich(teils, { mitte: a, nachbarn: [null, null, null, b], andere: [b], abgerufen: "2026-12-25" }), JSON.stringify(teils));
}
{
  const beginn = Date.now();
  const grund = await grundVon(() => frage(dienst([haengt, a, a, a, a]).holen, { wartezeit: 60 }));
  pruefe("hängt die Mitte, ist nach der Wartezeit Schluss: „nicht-erreichbar“", grund === "nicht-erreichbar" && Date.now() - beginn < 5000, `${grund} nach ${Date.now() - beginn} ms`);
  const nurNachbar = await frage(dienst([a, haengt, a, b, a]).holen, { wartezeit: 60 });
  pruefe("hängt ein Nachbar, kommt die Karte trotzdem", gleich(nurNachbar.nachbarn, [null, a, b, a]) && gleich(nurNachbar.andere, [b]));
  pruefe("ohne Angabe wartet Grünriss 10 Sekunden je Anfrage", B.STANDARD.wartezeitMs === 10000);
}
{
  // Scheitert die Mitte, hören auch die anderen Anfragen auf.
  let abgebrochene = 0;
  const zaehlt = (signal) => haengt(signal).catch((e) => { abgebrochene++; throw e; });
  const grund = await grundVon(() => frage(dienst([antwortMit("", { status: 500 }), zaehlt, zaehlt, zaehlt, zaehlt]).holen, { wartezeit: 60000 }));
  await new Promise((r) => setTimeout(r, 5));
  pruefe("scheitert die Mitte, brechen die vier anderen Anfragen gleich ab", grund === "nicht-erreichbar" && abgebrochene === 4, `${abgebrochene} abgebrochen`);
}
{
  const schalter = new AbortController();
  const d = dienst([haengt, haengt, haengt, haengt, haengt]);
  const lauf = grundVon(() => frage(d.holen, { signal: schalter.signal }));
  setTimeout(() => schalter.abort(), 20);
  const beginn = Date.now();
  const grund = await lauf;
  pruefe("schließt die Nutzerin die Karte, bricht alles ab: „abgebrochen“ – sofort, nicht erst nach der Wartezeit", grund === "abgebrochen" && d.adressen.length === 5 && Date.now() - beginn < 3000, `${grund} nach ${Date.now() - beginn} ms`);
  // … auch, wenn die Mitte schon da ist und nur ein Nachbar noch läuft
  const zweiter = new AbortController();
  const spaet = grundVon(() => frage(dienst([a, haengt, a, a, a]).holen, { signal: zweiter.signal }));
  setTimeout(() => zweiter.abort(), 20);
  pruefe("… auch, wenn nur noch ein Nachbar fehlt", (await spaet) === "abgebrochen");
  // Nach getaner Arbeit horcht nichts mehr auf den Schalter (die Planansicht
  // benutzt ihn länger als für eine Anfrage).
  const dritter = new AbortController();
  let horcht = 0;
  const { addEventListener: dazu, removeEventListener: weg } = dritter.signal;
  dritter.signal.addEventListener = function (...x) { horcht++; return dazu.apply(this, x); };
  dritter.signal.removeEventListener = function (...x) { if (x[0] === "abort") horcht--; return weg.apply(this, x); };
  await frage(dienst([a, a, a, a, a]).holen, { signal: dritter.signal });
  pruefe("… ist alles da, horcht nichts mehr auf den Abbruch-Schalter", horcht === 0, `${horcht} übrig`);
  const nichts = dienst([a, a, a, a, a]);
  pruefe("… war schon vorher Schluss, geht gar nichts hinaus", (await grundVon(() => frage(nichts.holen, { signal: AbortSignal.abort() }))) === "abgebrochen" && nichts.adressen.length === 0);
}
{
  const d = dienst([a, a, a, a, a]);
  pruefe("fehlt die Adresse des Dienstes oder der Umriss, geht nichts hinaus", /Adresse der Bodenkarte/.test(await grundVon(() => frage(d.holen, { dienst: undefined }))) && (await grundVon(() => B.holeBoden([], { dienst: DIENST, ebenen: ["alles"], format: "text/xml", holen: d.holen }))) === "kein-grundstueck" && d.adressen.length === 0);
  pruefe("leseAuskunft gibt es bis S9 nur als Versprechen: Es meldet „antwort“, statt etwas zu erfinden", (await grundVon(() => B.leseAuskunft("<xml/>", "text/xml"))) === "antwort" && (await grundVon(() => frage(d.holen, { lesen: undefined }))) === "antwort");
}

// -------------------------------------------------------------------------
abschnitt("5. Die Karte „Boden der Gegend“");
// -------------------------------------------------------------------------
const karte = (mitte, andere = []) => T.bodenKarte({ mitte, andere, abgerufen: "2026-12-25" }, { dienst: "https://www.wms.nrw.de/gd/bk050" });
const zeile = (auskunft, feld) => karte(auskunft).zeilen.find((z) => z.feld === feld) || {};
const GRENZEN = "Grob: Die Karte unterscheidet erst Flächen ab etwa 10 Hektar (14 Fußballfelder). Beim Hausbau wird Gartenboden oft verändert. Sicher zeigt es eine Fingerprobe.";
{
  // Das Beispiel der Skizze
  const k = karte({ einheit: "L0000_B1", bodenart: { kuerzel: "Sl3", text: "mittel lehmiger Sand" }, nfk: { mm: 108, klasse: "mittel" }, wurzelraumDm: 9, grundwasser: { stufe: "4", art: "G" }, staunaesse: { stufe: "0" }, feuchte: "frisch", versickerung: { klasse: "bedingt geeignet" } });
  wortlaut("Kopf", `${k.titel} | ${k.unterzeile}`, "Boden der Gegend | laut Bodenkarte");
  wortlaut("Bodenart, Überschrift", k.bodenart.name, "Lehmiger Sand");
  wortlaut("… Satz", k.bodenart.satz, "Gut zu bearbeiten, hält etwas mehr Wasser als reiner Sand, trocknet im Sommer aber schnell aus.");
  pruefe("die Zeilen in fester Folge: Wasser, Grundwasser, Staunässe, Feuchte, Regenwasser", gleich(k.zeilen.map((z) => [z.name, z.kurz]), [["Wasser", "mittel – etwa 110 Liter je m² bis 90 cm Tiefe"], ["Grundwasser", "tief, etwa 1,3 bis 2 m"], ["Staunässe", "keine"], ["Feuchte", "frisch"], ["Regenwasser", "versickert eher langsam"]]), JSON.stringify(k.zeilen.map((z) => [z.name, z.kurz])));
  wortlaut("Wasser, der Satz", k.zeilen[0].satz, "Speichert mittelmäßig viel Wasser – in längeren Trockenzeiten gießen. Bis in 90 cm Tiefe kann der Boden etwa 110 Liter Wasser je Quadratmeter für die Pflanzen halten. Rasen wurzelt meist nur 10 bis 20 cm tief, Gemüse 30 bis 60 cm – sie erreichen nur einen Teil davon.");
  wortlaut("wie grob die Karte ist", k.grenzen, GRENZEN);
  pruefe("dazu Alter, Nährstoffe, Altlasten; nichts nebenan, kein Ersatzsatz", gleich(k.mehr, ["Die Kartierung ist oft Jahrzehnte alt.", "pH-Wert und Nährstoffe stehen in keiner Karte – das sagt nur eine Bodenprobe (Labor der Landwirtschaftskammer NRW, rund 35 €).", "Über Altlasten sagt die Karte nichts – baust du in der Stadt Gemüse an, frag beim Umweltamt nach."]) && k.nebenan === "" && k.satz === "", JSON.stringify(k.mehr));
  wortlaut("Quelle, kurz (Pflicht)", k.quelleKurz, "Boden: © Geologischer Dienst NRW, Bodenkarte 1 : 50.000, dl-de/by-2-0, von Grünriss vereinfacht · abgerufen am 25.12.2026");
  wortlaut("Quelle, lang", k.quelleLang, "IS BK 50 Bodenkarte von NRW 1 : 50.000 – WMS (https://www.wms.nrw.de/gd/bk050), Geologischer Dienst NRW, abgerufen am 25.12.2026. Lizenz: Datenlizenz Deutschland – Namensnennung – Version 2.0 (https://www.govdata.de/dl-de/by-2-0). Angaben von Grünriss vereinfacht und in Alltagssprache übertragen.");
  pruefe("… der Name der Lizenz steht genau einmal darin (dort kommt der Link hin)", k.quelleKurz.split(T.BODEN_LIZENZ.kurz).length === 2 && k.quelleLang.includes(`${T.BODEN_LIZENZ.name} (${T.BODEN_LIZENZ.url})`) && T.BODEN_LIZENZ.url === "https://www.govdata.de/dl-de/by-2-0");
}
for (const [kuerzel, name, satz] of [
  ["Ss", "Sand", "Leicht und locker. Er trocknet schnell aus und hält wenig Nährstoffe. Öfter gießen, jeweils weniger (was zu viel ist, versickert ungenutzt); Kompost und Mulch helfen. Wird im Frühjahr früh warm."],
  ["Ut3", "Schluffiger Boden, oft Löss", "Speichert viel Wasser und ist sehr fruchtbar. Nach starkem Regen bildet sich leicht eine Kruste; Mulch hilft."],
  ["Ls3", "Lehm", "Hält Wasser und Nährstoffe gut, ein guter Gartenboden. Bei Nässe nicht betreten oder umgraben, sonst wird er dicht."],
  ["Tu3", "Toniger, schwerer Boden", "Speichert viel Wasser, gibt es aber zäh ab. Nass klebrig, trocken hart und rissig; wird im Frühjahr spät warm. Seltener, dafür reichlich gießen; Kompost lockert ihn mit der Zeit."],
  ["Hn", "Moorboden", "Sehr humusreich und meist nass. Trocknet er aus, sackt er zusammen."],
]) wortlaut(`Bodenart ${kuerzel}`, Object.values(karte({ bodenart: { kuerzel } }).bodenart).join(" | "), `${name} | ${satz}`);

for (const [nfk, wurzelraumDm, kurz, satz] of [
  [{ klasse: "gering" }, undefined, "wenig", "Speichert wenig Wasser – im Sommer wird es schnell knapp. Öfter gießen, mulchen."],
  [{ klasse: "sehr hoch" }, 11, "viel", "Speichert viel Wasser – Pflanzen kommen lange ohne Gießen aus; Bäume und Sträucher besonders."],
  [{ mm: 182 }, undefined, "viel – etwa 180 Liter je m²", "Speichert viel Wasser – Pflanzen kommen lange ohne Gießen aus; Bäume und Sträucher besonders. Im Wurzelraum kann der Boden etwa 180 Liter Wasser je Quadratmeter für die Pflanzen halten."],
  [{ mm: 41 }, 3, "wenig – etwa 40 Liter je m² bis 30 cm Tiefe", "Speichert wenig Wasser – im Sommer wird es schnell knapp. Öfter gießen, mulchen. Bis in 30 cm Tiefe kann der Boden etwa 40 Liter Wasser je Quadratmeter für die Pflanzen halten. Rasen wurzelt meist nur 10 bis 20 cm tief – er erreicht nur einen Teil davon."],
  [{ mm: 6 }, 2, "wenig – etwa 6 Liter je m² bis 20 cm Tiefe", "Speichert wenig Wasser – im Sommer wird es schnell knapp. Öfter gießen, mulchen. Bis in 20 cm Tiefe kann der Boden etwa 6 Liter Wasser je Quadratmeter für die Pflanzen halten."],
]) wortlaut(`Wasser ${JSON.stringify(nfk)}, ${wurzelraumDm || "?"} dm`, `${zeile({ nfk, wurzelraumDm }, "wasser").kurz} | ${zeile({ nfk, wurzelraumDm }, "wasser").satz}`, `${kurz} | ${satz}`);
pruefe("… „Gemüse erreicht nur einen Teil“ steht erst da, wenn der Wurzelraum tiefer als 60 cm ist", !/Gemüse/.test(zeile({ nfk: { mm: 90 }, wurzelraumDm: 6 }, "wasser").satz) && /Gemüse/.test(zeile({ nfk: { mm: 90 }, wurzelraumDm: 7 }, "wasser").satz));

const HOEHER = " Im Winter und nach viel Regen steht es höher.";
for (const [s, kurz, satz] of [
  ["0", "tiefer als 2 m", "Kein Grundwasser in Reichweite der Wurzeln (tiefer als 2 m)."],
  ["5", "tiefer als 2 m", "Kein Grundwasser in Reichweite der Wurzeln (tiefer als 2 m)."],
  ["4", "tief, etwa 1,3 bis 2 m", "Grundwasser tief, etwa 1,3 bis 2 m – nur tief wurzelnde Bäume erreichen es." + HOEHER],
  ["3", "etwa 0,8 bis 1,3 m tief", "Grundwasser in etwa 0,8 bis 1,3 m Tiefe – Bäume und Sträucher erreichen es; in der Tiefe bleibt der Boden länger feucht." + HOEHER],
  ["2A", "etwa 0,6 bis 1 m tief", "Grundwasser in etwa 0,6 bis 1 m Tiefe – im Winter oft nass; Bäume und Sträucher erreichen es."],
  ["2", "hoch, etwa 0,4 bis 0,8 m", "Grundwasser hoch, etwa 0,4 bis 0,8 m – im Winter oft nass. Ungünstig für Pflanzen, die keine nassen Füße mögen."],
  ["1", "sehr hoch, flacher als 0,4 m", "Grundwasser sehr hoch, oft weniger als 40 cm unter der Oberfläche – ein feuchter bis nasser Boden." + HOEHER],
]) wortlaut(`Grundwasser Stufe ${s}`, `${zeile({ grundwasser: { stufe: s } }, "grundwasser").kurz} | ${zeile({ grundwasser: { stufe: s } }, "grundwasser").satz}`, `${kurz} | ${satz}`);
for (const [s, kurz, satz] of [
  ["0", "keine", ""],
  ["1", "selten und kurz", "Nach langem Regen kann sich das Wasser kurz im Boden stauen."],
  ["2", "selten und kurz", "Nach langem Regen kann sich das Wasser kurz im Boden stauen."],
  ["3", "im Winter und Frühjahr", "Im Winter und Frühjahr staut sich oft wochenlang Wasser über einer dichten Schicht. Bei Nässe nicht betreten."],
  ["4", "viele Monate im Jahr", "Der Boden ist viele Monate im Jahr nass, weil das Wasser über einer dichten Schicht steht. Pflanzen wählen, die das mögen, oder Beete erhöhen."],
  ["5", "viele Monate im Jahr", "Der Boden ist viele Monate im Jahr nass, weil das Wasser über einer dichten Schicht steht. Pflanzen wählen, die das mögen, oder Beete erhöhen."],
]) wortlaut(`Staunässe Stufe ${s}`, `${zeile({ staunaesse: { stufe: s } }, "staunaesse").kurz} | ${zeile({ staunaesse: { stufe: s } }, "staunaesse").satz}`, `${kurz} | ${satz}`);
for (const [name, kurz, satz] of [
  ["sehr trocken", "trocken", "Trockener Standort – Pflanzen für trockene Böden wählen."],
  ["sehr frisch", "frisch", "Frischer Boden – weder trocken noch nass. Das mögen die meisten Gartenpflanzen."],
  ["wechseltrocken", "wechselfeucht", "Wechselfeucht – im Winter nass, im Sommer oft trocken. Pflanzen wählen, die beides vertragen."],
  ["staunass", "staunass", "Staunass – oft lange nass über einer dichten Schicht."],
  ["grundfeucht", "feucht", "Feuchter Boden – gut für Pflanzen, die das mögen."],
  ["feucht", "feucht", "Feuchter Boden – gut für Pflanzen, die das mögen."],
  ["nass", "nass", "Nasser Boden – nur für Pflanzen, die nasse Füße vertragen."],
]) wortlaut(`Feuchte „${name}“`, `${zeile({ feuchte: name }, "feuchte").kurz} | ${zeile({ feuchte: name }, "feuchte").satz}`, `${kurz} | ${satz}`);
{
  const feucht = (grundwasser, name = "feucht") => zeile({ feuchte: name, grundwasser: { stufe: grundwasser } }, "feuchte").satz;
  wortlaut("Feuchte „grundfeucht“ und Grundwasser in Reichweite", feucht("3", "grundfeucht"), "Feucht durch Grundwasser – gut für Pflanzen, die feuchten Boden lieben.");
  pruefe("… „durch Grundwasser“ steht nur da, wenn die Karte auch Grundwasser in Reichweite nennt (nicht neben „Kein Grundwasser in Reichweite“)", ["1", "2", "2A", "3"].every((s) => /durch Grundwasser/.test(feucht(s))) && ["0", "4", "5", ""].every((s) => !/Grundwasser/.test(feucht(s))));
}
{
  // Die Sätze einer Karte dürfen sich nicht widersprechen: Wo der Boden laut
  // Karte die meiste Zeit feucht bis nass ist, trocknet nichts schnell aus, und
  // niemand muss öfter gießen – für jede Bodenart, jedes Grundwasser, jede
  // Staunässe, jede Feuchte und jede Wassermenge.
  const TROCKEN = /trocknet (im Sommer aber )?schnell aus|öfter gießen|reichlich gießen|schnell knapp|Trockenzeiten/i;
  const NASS = /nasser Boden|im Winter oft nass|Monate im Jahr nass|lange nass|^Feucht/;
  const kartenVon = (jeTeil) => jeTeil.reduce((bisher, werte) => bisher.flatMap((k) => werte.map((w) => ({ ...k, ...w }))), [{}]);
  const alle = kartenVon([
    ["Ss", "Sl3", "Uu", "Ls3", "Tt", "Hn"].map((kuerzel) => ({ bodenart: { kuerzel } })),
    ["", "0", "1", "2", "2A", "3", "4", "5"].map((s) => ({ grundwasser: { stufe: s } })),
    ["", "0", "2", "3", "5"].map((s) => ({ staunaesse: { stufe: s } })),
    ["", "trocken", "frisch", "wechselfeucht", "staunass", "feucht", "nass"].map((feuchte) => ({ feuchte })),
    [50, 100, 200].map((mm) => ({ nfk: { mm } })),
  ]);
  const saetze = (k) => [k.bodenart.satz, ...k.zeilen.map((z) => z.satz)];
  const laengster = Math.max(...T.LAENGSTE_TEXTE.boden.map((x) => x.length));
  let nasse = 0, trockene = 0, zuLang = 0;
  const falsch = alle.filter((auskunft) => {
    const s = saetze(karte(auskunft));
    if (s.some((x) => x.length > laengster)) zuLang++;
    const nass = s.some((x) => NASS.test(x)), trocken = s.some((x) => TROCKEN.test(x));
    if (nass) nasse++;
    if (trocken) trockene++;
    return nass && trocken;
  });
  pruefe(`keine der ${alle.length.toLocaleString("de-DE")} möglichen Karten sagt „nass“ und „trocknet schnell aus“ oder „öfter gießen“ zugleich`, alle.length === 5040 && falsch.length === 0 && nasse > 2000 && trockene > 500, falsch.length ? `${falsch.length}, etwa ${JSON.stringify(falsch[0])}` : `${nasse} nasse, ${trockene} trockene`);
  pruefe("… und kein Satz ist länger als der längste in LAENGSTE_TEXTE", zuLang === 0, `${zuLang} zu lang`);
  // Dasselbe für den Boden nebenan: Dort zählt, wie nass ER ist.
  const nebenan = (hier, dort) => karte(hier, [{ einheit: "x", ...dort }]).nebenan;
  wortlaut("… auch nebenan: nasser Sand", nebenan({ bodenart: { kuerzel: "Ls3" } }, { bodenart: { kuerzel: "Ss" }, grundwasser: { stufe: "1" } }), "In der Nähe (etwa 75 m) liegt auch: Sand – leicht und locker. Er hält wenig Nährstoffe; Kompost hilft.");
  pruefe("… trockener Sand neben einem nassen Garten behält seinen Satz", /Öfter gießen/.test(nebenan({ bodenart: { kuerzel: "Ls3" }, grundwasser: { stufe: "1" } }, { bodenart: { kuerzel: "Ss" }, grundwasser: { stufe: "5" } })));
}
for (const [kuerzel, satz] of [
  ["Ss", "Leicht und locker. Er hält wenig Nährstoffe; Kompost hilft."],
  ["Sl3", "Gut zu bearbeiten, hält etwas mehr Wasser als reiner Sand."],
  ["Tt", "Speichert viel Wasser, gibt es aber zäh ab. Nass klebrig, trocken hart und rissig; wird im Frühjahr spät warm. Kompost lockert ihn mit der Zeit."],
]) wortlaut(`Bodenart ${kuerzel} bei hohem Grundwasser`, karte({ bodenart: { kuerzel }, grundwasser: { stufe: "2" } }).bodenart.satz, satz);
wortlaut("Wasser bei hohem Grundwasser", [50, 100, 200].map((mm) => zeile({ nfk: { mm }, grundwasser: { stufe: "2" } }, "wasser").satz.split(". ")[0]).join(" | "), "Speichert selbst wenig Wasser | Speichert mittelmäßig viel Wasser | Speichert viel Wasser – Pflanzen kommen lange ohne Gießen aus; Bäume und Sträucher besonders");
for (const [klasse, grund, kurz, satz] of [
  ["geeignet", "", "versickert gut", "Regenwasser versickert hier laut Karte gut – eine flache Mulde im Rasen kann das Dachwasser aufnehmen. Vorher mit dem Sickertest prüfen und bei der Stadt fragen."],
  ["bedingt geeignet", "", "versickert eher langsam", "Regenwasser versickert eher langsam – eine Mulde braucht viel Platz. Vorher Sickertest machen und bei der Stadt fragen."],
  ["ungeeignet", "Grundwasser", "zum Versickern ungeeignet", "Zum Versickern laut Karte ungeeignet – das Grundwasser steht zu hoch. Regenwasser besser sammeln (Tonne, Zisterne)."],
  ["ungeeignet", "Staunässe", "zum Versickern ungeeignet", "Zum Versickern laut Karte ungeeignet – Wasser staut sich. Regenwasser besser sammeln (Tonne, Zisterne)."],
  ["ungeeignet", "Festgestein", "zum Versickern ungeeignet", "Zum Versickern laut Karte ungeeignet – der Boden ist zu dünn über dem Fels. Regenwasser besser sammeln (Tonne, Zisterne)."],
  ["ungeeignet", "gering durchlässig", "zum Versickern ungeeignet", "Zum Versickern laut Karte ungeeignet – der Boden lässt Wasser zu langsam durch. Regenwasser besser sammeln (Tonne, Zisterne)."],
  ["ungeeignet", "", "zum Versickern ungeeignet", "Zum Versickern laut Karte ungeeignet. Regenwasser besser sammeln (Tonne, Zisterne)."],
]) {
  const z = zeile({ versickerung: { klasse, grund } }, "versickerung");
  wortlaut(`Regenwasser, ${klasse}${grund ? ` (${grund})` : ""}`, `${z.kurz} | ${z.satz}`, `${kurz} | ${satz}`);
}
{
  const k = karte({ versickerung: { klasse: "ungeeignet", grund: "zu hohe Durchlässigkeit" } });
  pruefe("… ein Grund, den Grünriss nicht kennt, steht wörtlich darunter", gleich(k.zeilen.map((z) => [z.name, z.kurz, z.satz]), [["Regenwasser", "zum Versickern ungeeignet", "Zum Versickern laut Karte ungeeignet. Regenwasser besser sammeln (Tonne, Zisterne)."], ["Regenwasser, Grund", "", "So steht es in der Karte: zu hohe Durchlässigkeit"]]), JSON.stringify(k.zeilen));
}
{
  const k = karte({ bodenart: { text: "kiesiger  Lehm\n" }, grabbarkeit: "Stufe 3", schutzwuerdig: "x".repeat(200) });
  pruefe("Unbekanntes steht wörtlich da, in einer Zeile und höchstens 80 Zeichen lang – die Bodenart als Zeile statt als Überschrift", k.bodenart === null && gleich(k.zeilen.slice(0, 2).map((z) => [z.name, z.satz]), [["Bodenart", "So steht es in der Karte: kiesiger Lehm"], ["Graben", "So steht es in der Karte: Stufe 3"]]) && k.zeilen[2].satz === `So steht es in der Karte: ${"x".repeat(79)}…` && k.satz === "" && k.grenzen === GRENZEN, JSON.stringify(k.zeilen.map((z) => z.satz.slice(0, 60))));
}
pruefe("jede Zeile hat ihren Namen, auch wenn Grünriss die Angabe nicht kennt", gleich(karte({ bodenart: { text: "a" }, nfk: { klasse: "b" }, grundwasser: { stufe: "c" }, staunaesse: { stufe: "d" }, feuchte: "e", versickerung: { klasse: "f" }, grabbarkeit: "g", verdichtung: "h", schutzwuerdig: "i" }).zeilen.map((z) => z.name), ["Bodenart", "Wasser", "Grundwasser", "Staunässe", "Feuchte", "Regenwasser", "Graben", "Verdichtung", "Schutzwürdig"]));
{
  const KEINE = "Für diese Stelle hat die Bodenkarte keine Angaben";
  const weiss = karte({ einheit: "L0000_X1", weissflaeche: true, grundwasser: { stufe: "4" } });
  wortlaut("Weißfläche", weiss.satz, `${KEINE} – sie liegt in dicht bebautem Gebiet. Mit der Fingerprobe findest du heraus, was du hast.`);
  pruefe("… dann ohne Zeilen, auch wenn in der Antwort noch etwas steht – und ohne „Grob: …“ und Alter (die Karte sagt ja nichts); die Quelle bleibt", weiss.zeilen.length === 0 && weiss.bodenart === null && weiss.grenzen === "" && weiss.mehr.length === 2 && weiss.quelleKurz.includes("Geologischer Dienst"));
  wortlaut("kein Eintrag an der Mitte", karte(null).satz, `${KEINE}. Mit der Fingerprobe findest du heraus, was du hast.`);
  wortlaut("… ebenso ein leerer Eintrag", karte({ einheit: "L0000_B1" }).satz, `${KEINE}. Mit der Fingerprobe findest du heraus, was du hast.`);
}
{
  const hier = { bodenart: { kuerzel: "Sl3" }, grundwasser: { stufe: "4" }, staunaesse: { stufe: "0" } };
  const LEHM = "Lehm – hält Wasser und Nährstoffe gut, ein guter Gartenboden. Bei Nässe nicht betreten oder umgraben, sonst wird er dicht.";
  const nebenan = (...andere) => karte(hier, andere).nebenan;
  wortlaut("nebenan ein anderer Boden", nebenan(b), `In der Nähe (etwa 75 m) liegt auch: ${LEHM}`);
  wortlaut("… zwei andere", nebenan(b, c), "In der Nähe (etwa 75 m) liegen auch: Lehm und Moorboden.");
  wortlaut("… drei andere", nebenan(...["Ss", "Uu", "Tt"].map((kuerzel) => ({ einheit: kuerzel, bodenart: { kuerzel } }))), "In der Nähe (etwa 75 m) liegen auch: Sand, schluffiger Boden und toniger Boden.");
  wortlaut("… dieselbe Bodenart, aber das Grundwasser höher", nebenan({ ...hier, grundwasser: { stufe: "2" } }), "In der Nähe (etwa 75 m) liegt auch: lehmiger Sand mit höherem Grundwasser.");
  wortlaut("… mit weniger Staunässe", karte({ ...hier, staunaesse: { stufe: "3" } }, [hier]).nebenan, "In der Nähe (etwa 75 m) liegt auch: lehmiger Sand mit weniger Staunässe.");
  wortlaut("… tiefer und mit mehr Staunässe", nebenan({ ...hier, grundwasser: { stufe: "0" }, staunaesse: { stufe: "4" } }), "In der Nähe (etwa 75 m) liegt auch: lehmiger Sand mit tieferem Grundwasser und mehr Staunässe.");
  pruefe("… Stufe 5 und 0 sind für den Garten dasselbe; unterscheidet sich nichts, was Grünriss nennt, steht dort nichts", karte({ ...hier, grundwasser: { stufe: "5" } }, [{ ...hier, grundwasser: { stufe: "0" } }]).nebenan === "" && nebenan({ ...hier, einheit: "L0000_B2", bodentyp: "Gley" }) === "" && nebenan({ einheit: "L0000_X1", weissflaeche: true }) === "" && nebenan() === "");
  const kies = { einheit: "L0000_K1", bodenart: { kuerzel: "Xk7", text: "kiesiger  Sand" } };
  wortlaut("… eine Bodenart, die Grünriss nicht kennt, steht wörtlich da", nebenan(kies), "In der Nähe (etwa 75 m) liegt auch: „kiesiger Sand“.");
  wortlaut("… auch neben einer bekannten", nebenan(b, kies), "In der Nähe (etwa 75 m) liegen auch: Lehm und „kiesiger Sand“.");
  pruefe("… nicht, wenn sie auch im Garten liegt", karte({ ...kies, einheit: "L0000_K2" }, [kies]).nebenan === "");
  pruefe("… eine Weißfläche nebenan ist nicht kartiert – auch nicht, wenn in der Antwort noch eine Bodenart steht", nebenan({ ...b, weissflaeche: true }) === "" && nebenan({ ...kies, weissflaeche: true }) === "" && nebenan({ ...b, weissflaeche: true }, c) === nebenan(c));
  pruefe("… zwei Einheiten mit derselben Bodenart stehen nur einmal da", nebenan(b, { ...b, einheit: "L0000_B9" }) === nebenan(b));
  const weiss = karte({ weissflaeche: true, ...b }, [{ ...b, einheit: "L0000_B9", grundwasser: { stufe: "1" } }]);
  pruefe("im Garten eine Weißfläche, nebenan Lehm: ohne „auch“ – und mit dem Satz, wie grob die Karte ist (Reste in der Antwort der Weißfläche zählen nicht)", weiss.nebenan === `In der Nähe (etwa 75 m) liegt: ${LEHM}` && weiss.grenzen === GRENZEN && weiss.bodenart === null, weiss.nebenan);
}
{
  // Reihenfolge der Tiefen: Jede flachere Stufe heißt „höher“.
  const folge = ["1", "2", "2A", "3", "4", "5"];
  const text = (hierStufe, dortStufe) => karte({ bodenart: { kuerzel: "Ss" }, grundwasser: { stufe: hierStufe } }, [{ einheit: "x", bodenart: { kuerzel: "Ss" }, grundwasser: { stufe: dortStufe } }]).nebenan;
  pruefe("Grundwasser nebenan: „höher“ und „tiefer“ stimmen für jedes Paar von Stufen", folge.every((h, i) => folge.every((d, j) => (i === j ? text(h, d) === "" : text(h, d).includes(j < i ? "höherem" : "tieferem")))));
  const sw = (h, d) => karte({ bodenart: { kuerzel: "Ss" }, staunaesse: { stufe: h } }, [{ einheit: "x", bodenart: { kuerzel: "Ss" }, staunaesse: { stufe: d } }]).nebenan;
  pruefe("… Staunässe ebenso (1 und 2 sind dieselbe Stufe)", sw("0", "3").includes("mehr Staunässe") && sw("4", "3").includes("weniger Staunässe") && sw("1", "2") === "" && sw("3", "1").includes("weniger Staunässe"));
}
{
  // Für S9 bereitgelegte Sätze (die Namen der Klassen fehlen noch)
  pruefe("bereit für S9: Graben, Verdichtung, schutzwürdig", gleich(T.BODEN.graben, { leicht: "Lässt sich leicht graben.", mittel: "Mittelschwer zu graben (Steine oder dichter Lehm).", schwer: "Schwer zu graben – viele Steine oder Fels." }) && gleich(T.BODEN.verdichtung, { hoch: "Empfindlich gegen Druck – bei Nässe nicht betreten oder befahren; Trittplatten legen." }) && gleich(T.BODEN.schutzwuerdig, { fruchtbar: "Laut Karte ein besonders fruchtbarer Boden – er gehört zu den schutzwürdigen Böden in NRW.", selten: "Ein seltener, sehr trockener, nasser oder nährstoffarmer Boden – gut für besondere Pflanzen.", archiv: "Ein Boden, der Natur- oder Kulturgeschichte bewahrt (zum Beispiel ein alter Plaggenesch)." }));
  // Jede Klasse, die einordnen liefern kann, hat ihren Text – und umgekehrt.
  const jede = [
    ...["Ss", "Sl3", "Uu", "Ls3", "Tt", "Hn"].map((kuerzel) => ({ bodenart: { kuerzel } })),
    ...["0", "1", "2", "2A", "3", "4", "5"].map((s) => ({ grundwasser: { stufe: s } })),
    ...["0", "1", "2", "3", "4", "5"].map((s) => ({ staunaesse: { stufe: s } })),
  ].map((auskunft) => karte(auskunft));
  pruefe("jede Klasse hat ihren Text (kein „undefined“ auf der Karte)", jede.every((k) => !/undefined/.test(JSON.stringify(k)) && (k.bodenart || k.zeilen.length === 1)));
}

wortlaut("Fehler: nicht erreichbar", T.fehlerText("boden", "nicht-erreichbar"), "Die Bodenkarte ist gerade nicht erreichbar – bitte später noch einmal.");
wortlaut("… ohne Netz", T.fehlerText("boden", "nicht-erreichbar", { ohneNetz: true }), "Für den Boden braucht Grünriss die Bodenkarte des Landes – gerade gibt es keine Verbindung.");
wortlaut("… unlesbar", T.fehlerText("boden", "antwort"), "Die Antwort der Bodenkarte ließ sich nicht lesen. Die Fingerprobe geht auch ohne sie.");
pruefe("… ein Grund, mit dem niemand gerechnet hat: derselbe Satz", T.fehlerText("boden", "etwas-anderes") === T.FEHLER.boden.antwort);

// -------------------------------------------------------------------------
abschnitt("6. Frage F4, Antwort c: ohne Bodenkarte");
// -------------------------------------------------------------------------
{
  const d = dienst([a, a, a, a, a]);
  B.STANDARD.karteZeigen = false;
  const nichts = await frage(d.holen);
  B.STANDARD.karteZeigen = true;
  const k = T.bodenKarte(nichts, { dienst: DIENST });
  pruefe("ein Wert genügt (karteZeigen: false): keine Anfrage, kein Ergebnis", nichts === null && d.adressen.length === 0);
  wortlaut("die Karte ohne Bodenkarte", `${k.titel} | ${k.satz}`, "Boden selbst prüfen | Mit der Fingerprobe findest du heraus, welchen Boden du hast.");
  pruefe("… ohne Quelle, Zeilen und Hinweise auf eine Karte", k.unterzeile === "" && k.zeilen.length === 0 && k.bodenart === null && k.grenzen === "" && k.mehr.length === 0 && k.quelleKurz === "" && k.quelleLang === "");
}

// -------------------------------------------------------------------------
abschnitt("7. Die Fingerprobe");
// -------------------------------------------------------------------------
wortlaut("Knopf", T.FINGERPROBE.knopf, "Fingerprobe – so geht’s");
[
  "Nimm eine walnussgroße Probe Erde. Feucht soll sie sein, nicht nass – ist sie trocken, knete ein paar Tropfen Wasser ein.",
  "Reibe sie zwischen Daumen und Zeigefinger: Knirscht es, oder fühlt es sich mehlig an?",
  "Rolle sie zwischen den Händen zu einer Wurst, so dick wie ein Bleistift: Hält die Wurst, oder zerfällt sie?",
].forEach((soll, i) => wortlaut(`Schritt ${i + 1}`, T.FINGERPROBE.schritte[i], soll));
["Knirscht und rieselt, lässt sich nicht formen: Sand", "Fühlt sich mehlig an und haftet in den Fingerrillen: Schluff", "Lässt sich zu einer bleistiftdicken Wurst rollen: Lehm", "Glänzt und klebt, lässt sich noch dünner rollen: Ton"].forEach((soll, i) => {
  const e = T.FINGERPROBE.ergebnisse[i];
  wortlaut(`Ergebnis ${i + 1}`, `${e.merkmal}: ${e.name}`, soll);
});
pruefe("drei Schritte, vier Ergebnisse – zu jedem gehört der Satz einer Bodenart", T.FINGERPROBE.schritte.length === 3 && gleich(T.FINGERPROBE.ergebnisse.map((e) => e.gruppe), ["sand", "schluff", "lehm", "ton"]) && T.FINGERPROBE.ergebnisse.every((e) => T.BODEN.bodenart[e.gruppe]));
wortlaut("Dazwischen", T.FINGERPROBE.dazwischen, "Vieles liegt dazwischen: Lehmiger Sand etwa knirscht und hält ein wenig zusammen, zerfällt aber beim Rollen.");
wortlaut("Quelle", T.FINGERPROBE.quelle, "Vereinfacht nach: Fingerprobe, LfL Bayern (VDLUFA)");

// -------------------------------------------------------------------------
abschnitt("8. Was der Baustein nach außen anbietet");
// -------------------------------------------------------------------------
{
  const namen = ["BodenFehler", "STANDARD", "bodenAdresse", "bodenPunkte", "bodenartGruppe", "einordnen", "holeBoden", "istWeissflaeche", "leseAuskunft", "nachbarPunkte", "wasserStufe"];
  pruefe("genau diese Namen", gleich(Object.keys(B).sort(), namen), Object.keys(B).join(", "));
  pruefe("ein BodenFehler nennt Namen und Grund", new B.BodenFehler("antwort", "x").name === "BodenFehler" && new B.BodenFehler("antwort", "x").grund === "antwort" && new B.BodenFehler("antwort", "x") instanceof Error);
}

// -------------------------------------------------------------------------
abschnitt("9. Vor S9 am Original zu prüfen");
// -------------------------------------------------------------------------
// Diese Tabellen stammen aus Auszügen der Websuche. Die Prüfungen oben
// zeigen, dass der Baustein sie richtig anwendet – nicht, dass sie stimmen.
for (const text of [
  "Bodenart: Welches KA5-Kürzel in welche Gruppe gehört (Annahme; Grenzfälle Sl4, Lu, Lts, Lt3) – Bodenartendiagramm der KA5, BDA.pdf",
  "Wasser: Namen und Grenzen der sechs nFK-Klassen (25, 75, 125, 175, 225 mm) – NFK.pdf",
  "Grundwasser: Tiefen je Stufe (aus dem Bericht eines Kreises), „2A“ aus der BK5 – gws.htm, GW.pdf",
  "Staunässe: Dauer der Nässe je Stufe, Strich statt 0, Haftnässe (SP) – sws.htm, SN.pdf",
  "Feuchte: Namen der Stufen – feu.htm",
  "Versickerung: Klassen, Gründe, Schwelle 86 oder 173 cm am Tag – sic.htm, SIC.pdf",
  "Grabbarkeit, Verdichtung, schutzwürdig: Namen der Klassen (fehlen ganz) – GBK.pdf, VER.pdf, BFE.pdf",
  "Weißfläche: Form der Kennung (X, XG4) – Probe P8, Einheit.htm, EIN.pdf",
  "Wurzeltiefen von Rasen und Gemüse (Faustwerte), Fingerprobe (LfL Bayern), Wortlaut der Quellenangabe (Probe P6)",
  "leseAuskunft, STANDARD.ebenen und STANDARD.infoFormat – nach den Proben P6 und P7",
]) hinweisOffen(text);

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
