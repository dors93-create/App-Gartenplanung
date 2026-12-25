// =========================================================================
// Grünriss – Lauf der Sonne: Sonnenstand, Stichtage, Uhrzeiten (Schritt 5)
// -------------------------------------------------------------------------
// Wo steht die Sonne zu einer bestimmten Zeit an einem bestimmten Ort? Daraus
// rechnet schatten.js, welche Stellen des Gartens gerade Sonne haben – und
// über den ganzen Tag, wie viele Stunden es sind.
//
// Zwei Winkel beschreiben den Stand der Sonne (beide in Grad):
//   azimut   die Himmelsrichtung, ab Norden im Uhrzeigersinn: 0° Norden,
//            90° Osten, 180° Süden, 270° Westen
//   hoehe    wie hoch die Sonne über dem Horizont steht: 0° am Horizont, 90°
//            genau über uns (so hoch kommt sie in NRW nie – am 21. Juni sind
//            es mittags rund 62°, am 21. Dezember nur rund 15°)
//
// Gerechnet wird nicht jeder Tag des Jahres, sondern eine Auswahl: zwei
// Stichtage je Monat von März bis Oktober, alle 15 Minuten ein Sonnenstand.
// Wie genau das ist, steht im Bauplan von Schritt 5 (gemessen gegen jeden 2.
// Tag und alle 5 Minuten: im Mittel rund 3 Minuten Unterschied am Tag).
//
// Zeiten: Innen rechnet Grünriss in Weltzeit (UTC, Millisekunden wie bei
// Date.now()). Die Uhr an der Wand – Winterzeit oder Sommerzeit – kommt erst
// dazu, wo Menschen eine Uhrzeit lesen oder „morgens“ und „mittags“ gemeint
// sind.
//
// Diese Datei kennt weder Karte noch Oberfläche; alles ist reines Rechnen
// und läuft auch in Node (tests/sonne.test.mjs) und im Web Worker.
// =========================================================================

// -------------------------------------------------------------------------
// 1. Einstellungen
// -------------------------------------------------------------------------
// Alle Werte, an denen sich drehen lässt, stehen hier – jeder mit seinem
// Grund. Die Buchstaben (A–Y) und Fragen (F1–F6) meinen den Bauplan.
export const STANDARD = {
  // Alle wie viel Minuten ein Sonnenstand? 15 Minuten; genommen wird die
  // Mitte des Zeitstücks (C). 30 Minuten gäben etwa doppelt so viel Fehler.
  schrittMin: 15,
  // Ab dieser Höhe (Grad) zählt die Sonne (B). Tiefer ist sie schwach und
  // kommt zwischen Häusern und Bäumen selten durch – und was weiter als 60 m
  // weg steht und sie dann verdeckt, kennt Grünriss gar nicht.
  minHoehe: 5,
  // Die Lufthülle biegt das Licht: Die Sonne erscheint etwas höher, als sie
  // steht – am Horizont rund 0,5°, in 5° Höhe noch 0,16°. true = einrechnen.
  refraktion: true,

  // Diese Monate werden gerechnet (3 = März): das „Band“ im Steckbrief. Im
  // Winter wirft schon ein Meter Höhe fast vier Meter Schatten – für die
  // Wahl von Pflanzen spielt das keine Rolle.
  monate: [3, 4, 5, 6, 7, 8, 9, 10],
  // An diesen Tagen jedes Monats (D): Der 8. und der 23. zusammen treffen das
  // Mittel des Monats gut (im Gartenjahr rund 3 Minuten daneben).
  tageJeMonat: [8, 23],
  // Sehr große Grundstücke (mehr als „grossAbZiele“ Zellen zu 0,5 m, also
  // über 1 Hektar) bekommen nur einen Tag je Monat, sonst dauert es am Handy
  // zu lang (T5).
  tageJeMonatGross: [15],
  grossAbZiele: 40000,

  // Die Zeiträume im Menü (F2) und der, mit dem der Sonnenplan aufgeht.
  zeitraeume: { gartenjahr: [4, 5, 6, 7, 8, 9], fruehling: [3, 4], sommer: [6, 7], herbst: [9, 10] },
  zeitraumBeimOeffnen: "gartenjahr",
  // Beim Antippen einer Stelle nennt Grünriss auch die andere Lesart, wenn
  // dort eine andere Stufe herauskommt („im Hochsommer sonnig“).
  andereLesart: { gartenjahr: "sommer", sommer: "gartenjahr" },

  // Morgens bis 11 Uhr, mittags 11 bis 15 Uhr, nachmittags ab 15 Uhr – nach
  // der Uhr an der Wand (W). Zwischen 11 und 15 Uhr ist die Sonne am
  // kräftigsten.
  tageszeitGrenzen: [11, 15],
  // „Im Sommer Sonne bis etwa … Uhr“ meint diese Monate (W).
  abendMonate: [6, 7],

  // Laub (I): vom 1. Mai bis zum 31. Oktober. Durch eine belaubte Krone kommt
  // kaum Licht (3 %), durch eine kahle etwa die Hälfte. Wer immer mit Laub
  // rechnen möchte, setzt tauKahl auch auf 0.03. (Dieselbe Zeit gilt für den
  // Flug: Höhen, die davor oder danach gemessen wurden, zeigen die Bäume wohl
  // ohne Laub – dann sagt Grünriss das dazu, siehe istBelaubt.)
  laub: { ab: [5, 1], bis: [10, 31], tauBelaubt: 0.03, tauKahl: 0.5 },

  // „Schatten um … Uhr“ (F5) – für den heutigen Tag. Von November bis Februar
  // steht die Sonne zu tief; dann zeigt Grünriss stattdessen Mitte März.
  uhrzeiten: [10, 13, 16, 19],
  uhrzeitenErsatz: { monate: [11, 12, 1, 2], tag: { monat: 3, tag: 15 } },

  // Nach dieser Zeitzone geht die Uhr an der Wand (M) – samt Sommerzeit.
  zeitzone: "Europe/Berlin",
  // Für welches Jahr gerechnet wird. null = das laufende. (Von Jahr zu Jahr
  // ändert sich am selben Tag fast nichts – die Tests geben eins vor.)
  bezugsjahr: null,
};

// Das Jahr, für das gerechnet wird.
export const bezugsjahr = () => STANDARD.bezugsjahr ?? new Date().getUTCFullYear();

// -------------------------------------------------------------------------
// 2. Der Sonnenstand
// -------------------------------------------------------------------------
// Rechnen mit Winkeln in Grad (Math.sin und Co. erwarten Bogenmaß).
const RAD = Math.PI / 180;
const sin = (grad) => Math.sin(grad * RAD);
const cos = (grad) => Math.cos(grad * RAD);
const tan = (grad) => Math.tan(grad * RAD);

const TAG_MS = 86400000; // ein Tag in Millisekunden
const MINUTE_MS = 60000;
// In einer Minute dreht sich die Erde um 0,25° – für 1° braucht sie 4 Minuten.
const MINUTEN_JE_GRAD = 4;

// Der Sonnenstand zu einem Zeitpunkt an einem Ort.
//   zeitMs           Millisekunden seit 1970 (Weltzeit, wie Date.now())
//   breite, laenge   in Grad (Norden und Osten positiv)
// Rückgabe: { azimut, hoehe, hoeheGeometrisch } in Grad. „hoehe“ ist die
// Höhe, in der man die Sonne sieht (mit der Lichtbrechung der Luft),
// „hoeheGeometrisch“ die ohne – für Auf- und Untergang.
//
// Die Formeln stammen aus dem Sonnenrechner der US-Wetterbehörde NOAA (nach
// J. Meeus, „Astronomical Algorithms“). Gegen das Astronomie-Paket
// astronomy-engine geprüft: höchstens 0,02° daneben. Die Sonne selbst ist
// 0,5° breit – für Schatten im Garten ist das weit mehr als genug.
export function sonnenstand(zeitMs, breite, laenge) {
  // Zeit seit dem 1. Januar 2000, 12 Uhr Weltzeit – in Jahrhunderten.
  const T = (zeitMs / TAG_MS - 10957.5) / 36525;

  // a) Wo steht die Erde auf ihrer Bahn um die Sonne? Die Bahn ist nicht ganz
  //    kreisrund, darum die Korrektur „mitte“ (im Januar läuft die Erde etwas
  //    schneller, im Juli langsamer).
  const mittlereLaenge = 280.46646 + T * (36000.76983 + T * 0.0003032);
  const anomalie = 357.52911 + T * (35999.05029 - T * 0.0001537);
  const exzentrizitaet = 0.016708634 - T * (0.000042037 + T * 0.0000001267);
  const mitte =
    sin(anomalie) * (1.914602 - T * (0.004817 + T * 0.000014)) +
    sin(2 * anomalie) * (0.019993 - T * 0.000101) +
    sin(3 * anomalie) * 0.000289;
  const knoten = 125.04 - 1934.136 * T;
  const scheinbareLaenge = mittlereLaenge + mitte - 0.00569 - 0.00478 * sin(knoten);

  // b) Die Erdachse steht schief (rund 23,4°). Darum wandert die Sonne im
  //    Lauf des Jahres nach Norden und Süden – das ist die Deklination: im
  //    Juni +23,4°, im Dezember −23,4°.
  const schiefe =
    23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60 + 0.00256 * cos(knoten);
  const deklination = Math.asin(sin(schiefe) * sin(scheinbareLaenge)) / RAD;

  // c) Die Zeitgleichung (Minuten): So viel geht eine Sonnenuhr vor – oder
  //    nach (im November 16 Minuten vor, im Februar 14 Minuten nach).
  const y = tan(schiefe / 2) ** 2;
  const zeitgleichung =
    (MINUTEN_JE_GRAD / RAD) *
    (y * sin(2 * mittlereLaenge) -
      2 * exzentrizitaet * sin(anomalie) +
      4 * exzentrizitaet * y * sin(anomalie) * cos(2 * mittlereLaenge) -
      0.5 * y * y * sin(4 * mittlereLaenge) -
      1.25 * exzentrizitaet * exzentrizitaet * sin(2 * anomalie));

  // d) Der Stundenwinkel: 0° am wahren Mittag (die Sonne steht genau im
  //    Süden), vormittags negativ, nachmittags positiv, 15° je Stunde.
  const minutenWeltzeit = (zeitMs % TAG_MS) / MINUTE_MS;
  const stundenwinkel = (minutenWeltzeit + zeitgleichung) / MINUTEN_JE_GRAD + laenge - 180;

  // e) Daraus Höhe und Himmelsrichtung an diesem Ort.
  const hoeheGeometrisch =
    Math.asin(sin(breite) * sin(deklination) + cos(breite) * cos(deklination) * cos(stundenwinkel)) / RAD;
  const vonSueden =
    Math.atan2(sin(stundenwinkel), cos(stundenwinkel) * sin(breite) - tan(deklination) * cos(breite)) / RAD;

  return {
    azimut: vonSueden + 180,
    hoehe: hoeheGeometrisch + (STANDARD.refraktion ? lichtbrechung(hoeheGeometrisch) : 0),
    hoeheGeometrisch,
  };
}

// Um wie viel Grad die Luft die Sonne scheinbar anhebt (Refraktion) – die
// Näherung der NOAA für gewöhnliches Wetter. Je tiefer die Sonne, desto mehr
// Luft durchquert ihr Licht. (Im Ergebnis der Formeln stehen Bogensekunden:
// 3.600 je Grad.)
function lichtbrechung(hoehe) {
  if (hoehe > 85) return 0;
  const t = tan(hoehe);
  let sekunden;
  if (hoehe > 5) sekunden = 58.1 / t - 0.07 / t ** 3 + 0.000086 / t ** 5;
  else if (hoehe > -0.575) sekunden = 1735 + hoehe * (-518.2 + hoehe * (103.4 + hoehe * (-12.79 + hoehe * 0.711)));
  else sekunden = -20.772 / t;
  return sekunden / 3600;
}

// -------------------------------------------------------------------------
// 3. Die Uhr an der Wand (Winterzeit und Sommerzeit)
// -------------------------------------------------------------------------
// Der Browser kennt die Regeln der Sommerzeit. „h23“ heißt: Mitternacht ist
// 00:00 (nicht 24:00).
const wanduhr = new Intl.DateTimeFormat("de-DE", {
  timeZone: STANDARD.zeitzone,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

// Um so viele Minuten geht die Uhr an der Wand der Weltzeit voraus: 60 in der
// Winterzeit (MEZ), 120 in der Sommerzeit (MESZ).
function versatzMinuten(zeitMs) {
  const t = {};
  for (const { type, value } of wanduhr.formatToParts(new Date(zeitMs))) t[type] = Number(value);
  // Was die Uhr anzeigt, als wäre es Weltzeit – der Unterschied ist der
  // Versatz. (Die Uhr zeigt nur ganze Minuten; das Aufrunden gleicht die
  // weggelassenen Sekunden aus.)
  const angezeigt = Date.UTC(t.year, t.month - 1, t.day, t.hour, t.minute);
  return Math.ceil((angezeigt - zeitMs) / MINUTE_MS);
}

// Die Minute des Tages nach der Uhr an der Wand: 13:15 Uhr → 795. (Auch
// Bruchteile: Die Mitte eines Zeitstücks von 15 Minuten liegt auf halben
// Minuten.)
export function minuteOrt(zeitMs) {
  const minuten = zeitMs / MINUTE_MS + versatzMinuten(zeitMs);
  return ((minuten % 1440) + 1440) % 1440;
}

const zweistellig = (z) => String(z).padStart(2, "0");

// Die Uhrzeit zum Anzeigen, z. B. „13:15“ (wie eine Uhr: angefangene Minuten
// zählen nicht).
export function ortszeit(zeitMs) {
  const minuten = Math.floor(minuteOrt(zeitMs));
  return `${zweistellig(Math.floor(minuten / 60))}:${zweistellig(minuten % 60)}`;
}

// Umgekehrt: 13 Uhr an diesem Tag → Weltzeit in Millisekunden.
// An den beiden Tagen, an denen die Uhr umgestellt wird, gilt nachts: Fehlt
// die Uhrzeit (im März springt die Uhr von 2 auf 3), kommt sie eine Stunde
// später heraus; gibt es sie zweimal (im Oktober), gilt die zweite. Zwischen
// 3 Uhr und Mitternacht ist es immer eindeutig.
export function zeitAusOrtszeit({ jahr, monat, tag }, stunde, minute = 0) {
  const angezeigt = Date.UTC(jahr, monat - 1, tag, stunde, minute);
  // Erst ungefähr (der Versatz einer nahen Zeit), dann genau.
  const ungefaehr = angezeigt - versatzMinuten(angezeigt) * MINUTE_MS;
  return angezeigt - versatzMinuten(ungefaehr) * MINUTE_MS;
}

// In welchem Abschnitt des Tages liegt diese Minute (Festlegung W)?
// 0 = morgens, 1 = mittags, 2 = nachmittags.
const abschnittVon = (minute) => STANDARD.tageszeitGrenzen.filter((stunde) => minute >= stunde * 60).length;

// -------------------------------------------------------------------------
// 4. Die Sonnenstände eines Tages
// -------------------------------------------------------------------------
// Der Sonnenstand zu einem Zeitpunkt, mit allem, was schatten.js braucht –
// oder null, wenn die Sonne dann tiefer als „minHoehe“ steht.
// ort:
//   breite, laenge   in Grad
//   drehung          Um so viel Grad liegt das Messnetz des Katasters gegen
//                    Norden verdreht (Nordabweichung, Festlegung E): Das
//                    Höhengitter steht im Messnetz, der Sonnenstand gilt für
//                    geografisch Norden. In Aachen sind es 2,3°, in Höxter
//                    −0,3°.
//   minHoehe         sonst die aus STANDARD (5°)
// Rückgabe:
//   zeit           Weltzeit (Millisekunden)
//   azimut         Himmelsrichtung ab geografisch Norden (Grad)
//   azimutGitter   dieselbe Richtung im Messnetz – damit rechnet schatten.js
//   hoehe          Höhe über dem Horizont (Grad)
//   abschnitt      0 morgens, 1 mittags, 2 nachmittags
//   minuteOrt      Minute des Tages nach der Uhr an der Wand
function standBei(zeit, { breite, laenge, drehung = 0, minHoehe = STANDARD.minHoehe }) {
  const { azimut, hoehe } = sonnenstand(zeit, breite, laenge);
  if (hoehe < minHoehe) return null;
  const uhr = minuteOrt(zeit);
  return {
    zeit,
    azimut,
    azimutGitter: (azimut + drehung + 360) % 360,
    hoehe,
    abschnitt: abschnittVon(uhr),
    minuteOrt: uhr,
  };
}

// Ein ganzer Tag { jahr, monat, tag }: in gleich lange Zeitstücke geteilt, je
// Stück der Sonnenstand in seiner Mitte (siehe standBei) – nur, solange die
// Sonne hoch genug steht. Dazu „dauerH“: wie lang das Zeitstück ist, in
// Stunden (0,25).
// ort wie bei standBei, dazu freiwillig schrittMin (sonst 15 Minuten).
// (Der Tag läuft von 0 bis 24 Uhr Weltzeit. In NRW steht die Sonne um diese
// Zeit nie am Himmel – es geht also kein Stück verloren.)
export function staendeDesTages({ jahr, monat, tag }, { schrittMin = STANDARD.schrittMin, ...ort }) {
  const mitternacht = Date.UTC(jahr, monat - 1, tag);
  const staende = [];
  for (let minute = schrittMin / 2; minute < 1440; minute += schrittMin) {
    const stand = standBei(mitternacht + minute * MINUTE_MS, ort);
    if (stand) staende.push({ ...stand, dauerH: schrittMin / 60 });
  }
  return staende;
}

// -------------------------------------------------------------------------
// 5. Stichtage und Laub
// -------------------------------------------------------------------------
// Die Tage, die stellvertretend für ihren Monat gerechnet werden. „gewicht“
// ist ihr Anteil am Monat (bei zwei Tagen je 0,5) – so zählt jeder Monat
// gleich viel.
export function stichtage({
  jahr = bezugsjahr(),
  monate = STANDARD.monate,
  tageJeMonat = STANDARD.tageJeMonat,
} = {}) {
  return monate.flatMap((monat) => tageJeMonat.map((tag) => ({ jahr, monat, tag, gewicht: 1 / tageJeMonat.length })));
}

// Tragen Laubbäume an diesem Tag Laub (Festlegung I)? Der erste und der letzte
// Tag mit Laub zählen mit.
export function istBelaubt({ monat, tag }, { ab, bis } = STANDARD.laub) {
  const alsZahl = ([m, t]) => 100 * m + t; // 1. Mai → 501
  const heute = alsZahl([monat, tag]);
  return heute >= alsZahl(ab) && heute <= alsZahl(bis);
}

// Wie viel Licht an diesem Tag durch eine Baumkrone kommt (0 bis 1): wenig
// mit Laub, etwa die Hälfte ohne.
export const tauAm = (tag, laub = STANDARD.laub) => (istBelaubt(tag, laub) ? laub.tauBelaubt : laub.tauKahl);

// -------------------------------------------------------------------------
// 6. Auf- und Untergang, Sonnenbogen
// -------------------------------------------------------------------------
// Die Sonne geht auf, wenn ihr oberer Rand am Horizont erscheint. Ihre Mitte
// steht dann noch 0,833° darunter: 0,267° ist ihr halber Durchmesser, 0,566°
// hebt die Luft sie an. (So ist der Sonnenaufgang im Kalender gemeint.)
const HOEHE_BEIM_AUFGANG = -0.833;

// Auf- und Untergang an einem Tag { jahr, monat, tag }.
// Rückgabe: { auf: { zeit, azimut }, unter: { zeit, azimut } } – zeit in
// Weltzeit (Millisekunden), azimut ab geografisch Norden. Geht die Sonne an
// diesem Tag gar nicht auf oder unter (nur weit im Norden), steht dort null.
export function aufUndUntergang({ jahr, monat, tag }, { breite, laenge }) {
  // Ungefähr am wahren Mittag (bis 16 Minuten daneben – das stört nicht).
  const mittag = Date.UTC(jahr, monat - 1, tag, 12) - laenge * MINUTEN_JE_GRAD * MINUTE_MS;
  const halberTag = TAG_MS / 2;
  return {
    auf: durchgang(mittag - halberTag, mittag, breite, laenge),
    unter: durchgang(mittag + halberTag, mittag, breite, laenge),
  };
}

// Sucht den Zeitpunkt, zu dem die Sonne durch den Horizont geht: „nacht“ ist
// eine Zeit, zu der sie darunter steht, „tag“ eine, zu der sie darüber steht.
// Die Zeit dazwischen wird immer wieder halbiert, bis auf eine Millisekunde.
function durchgang(nacht, tag, breite, laenge) {
  const istTag = (zeit) => sonnenstand(zeit, breite, laenge).hoeheGeometrisch >= HOEHE_BEIM_AUFGANG;
  if (istTag(nacht) || !istTag(tag)) return null;
  while (Math.abs(tag - nacht) > 1) {
    const dazwischen = (tag + nacht) / 2;
    if (istTag(dazwischen)) tag = dazwischen;
    else nacht = dazwischen;
  }
  const zeit = Math.round(tag);
  return { zeit, azimut: sonnenstand(zeit, breite, laenge).azimut };
}

// Der Sonnenbogen am Nordpfeil: In welcher Richtung geht die Sonne am
// längsten und am kürzesten Tag auf und unter? Azimute ab geografisch Norden,
// in NRW etwa 49° und 311° im Juni, 128° und 232° im Dezember.
export function sonnenbogen({ breite, laenge, jahr = bezugsjahr() }) {
  const richtungen = (monat) => {
    const { auf, unter } = aufUndUntergang({ jahr, monat, tag: 21 }, { breite, laenge });
    return { auf: auf && auf.azimut, unter: unter && unter.azimut };
  };
  return { juni: richtungen(6), dezember: richtungen(12) };
}

// -------------------------------------------------------------------------
// 7. „Schatten um … Uhr“ (Frage F5)
// -------------------------------------------------------------------------
// Für welchen Tag? Gewöhnlich für heute – im Winter für Mitte März (dann mit
// „ersatz: true“, damit die Anzeige es sagen kann).
export function tagFuerUhrzeiten({ jahr, monat, tag }) {
  const { monate, tag: ersatz } = STANDARD.uhrzeitenErsatz;
  return monate.includes(monat) ? { jahr, ...ersatz, ersatz: true } : { jahr, monat, tag, ersatz: false };
}

// Der eine Sonnenstand zu einer vollen Stunde (Uhr an der Wand) – in
// derselben Form wie bei staendeDesTages, nur ohne Dauer. Steht die Sonne
// dann tiefer als „minHoehe“, kommt null.
export const standZurUhrzeit = (tag, stunde, ort) => standBei(zeitAusOrtszeit(tag, stunde), ort);

// Lässt sich diese Uhrzeit an diesem Tag zeigen? (19 Uhr etwa nur von Ende
// März bis Mitte September.)
export const uhrzeitMoeglich = (tag, stunde, ort) => standZurUhrzeit(tag, stunde, ort) !== null;
