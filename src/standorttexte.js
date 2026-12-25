// =========================================================================
// Grünriss – Sonne und Boden: ALLE Texte (Schritt 5)
// -------------------------------------------------------------------------
// „Plan ansehen“ bekommt zwei neue Themen: „Sonne“ (wie viel direkte Sonne
// hat jede Stelle des Gartens?) und „Boden“ (welcher Boden liegt in der
// Gegend?). Gerechnet wird in sonne.js, schatten.js, sonnenkarte.js und
// boden.js. Was die Nutzerin davon liest, steht hier – jeder Satz an einer
// Stelle (Bauplan Schritt 5, Festlegung Q), so wie vorschlaege.js es für die
// Vorschläge macht. Diese Datei kennt weder Karte noch Oberfläche; geprüft
// wird sie in tests/standorttexte.test.mjs und tests/boden.test.mjs.
//
// Grundregeln:
//   - Angeredet wird mit „du“, kurz und in Alltagssprache.
//   - Eine Stundenzahl widerspricht nie der Stufe daneben: „rund 6 Stunden“
//     steht nur bei „sonnig“, denn sonnig ist ab 6 Stunden. Knapp darunter
//     heißt es „knapp 6 Stunden“ (Festlegung X; Abschnitt 4 und 8).
//   - „Morgens“, „mittags“, „nachmittags“ gehen nach der Uhr: bis 11 Uhr, 11
//     bis 15 Uhr, ab 15 Uhr (Festlegung W).
//   - Alles gilt für einen klaren Tag, und das steht auch dabei
//     (Festlegung J).
//   - Beim Boden wird nie geraten: Was Grünriss nicht kennt, steht wörtlich
//     da („So steht es in der Karte: …“).
//
// Was hineinkommt (Bauplan 2.4, aus sonnenkarte.js):
//   stelle        eine angetippte Stelle:
//                 { stunden, andere, tageszeit, letzteSonne, band, unterKrone }
//   objektSonne   ein ganzes Beet, ein Rasen, der Boden unter einem Baum:
//                 { mittel, unten, oben, stufe, anteile, andere, tageszeit,
//                   letzteSonne, band, anteilUnterKrone, anteilUnterH, neu }
//   darin:
//     stunden, mittel     Stunden direkte Sonne am Tag, Mittel des Zeitraums
//     unten, oben         an fast allen Stellen liegt sie zwischen diesen
//                         beiden Werten (10 und 90 %)
//     stufe               Name der Stufe, wenn mindestens 70 % der Fläche sie
//                         haben – sonst null
//     anteile             { sonnig: 0.2, halbschattig: 0.5, schattig: 0.3 }
//     andere              { zeitraum, stufe }, wenn in der anderen Lesart
//                         (Gartenjahr oder Hochsommer) eine andere Stufe
//                         herauskommt – sonst null
//     tageszeit           { morgens, mittags, nachmittags } in Stunden
//     letzteSonne         Minute des Tages, bis zu der im Juni und Juli die
//                         Sonne scheint (0: nach 15 Uhr nicht mehr)
//     band                je Monat { monat, stunden, stufe }
//     unterKrone, anteilUnterKrone   unter einer Baumkrone? welcher Anteil?
//     anteilUnterH        welcher Anteil der Fläche hat weniger als 4 Stunden
//                         (STANDARD.rasenKnappH)?
//     neu                 ein Baum, den das Höhenmodell nicht kennt?
// =========================================================================

import { fMeter, fQm, kurzName } from "./beschriftung.js";
import { STANDARD as BODEN_STANDARD, einordnen } from "./boden.js";
import { datumText, leseDatum } from "./luftbild.js";
import { STANDARD as AUS_SONNE } from "./sonne.js";
import { STANDARD as AUS_SONNENKARTE } from "./sonnenkarte.js";
import { gruppeVon, typNameVon } from "./typen.js";
// „Juni 2024“, „Sept. 2024“ – genau wie in der Prüf-Karte der Vorschläge.
import { standKurz } from "./vorschlaege.js";

// -------------------------------------------------------------------------
// 1. Einstellungen
// -------------------------------------------------------------------------
// Aus diesen Werten entstehen die Texte. Ändert die Nutzerin eine Antwort
// (etwa vier Stufen statt drei, Frage F3), ändert man nur den Wert – Legende,
// Stunden und Sätze passen sich an.
//
// Was auch zum Rechnen gebraucht wird – Zeiträume, Tageszeiten, Laub,
// Uhrzeiten (sonne.js), Stufen und Grenzen (sonnenkarte.js) –, steht dort und
// kommt von dort: So sagen Plan und Texte immer dasselbe.
export const STANDARD = {
  ...AUS_SONNE,
  ...AUS_SONNENKARTE,
  // Unter einer Stunde heißt es „kaum direkte Sonne“ (X).
  kaumUnterH: 1,
  // Hat eine Fläche mehrere Stufen: „meist halbschattig“ bei mehr als der
  // Hälfte (und nur, wenn auch das Mittel dort liegt, siehe stufenMischung),
  // sonst „teils sonnig, teils halbschattig“. Dabei zählt nur, was mehr als
  // einen Rand ausmacht. (Über 10 % muss es sein: So viel lässt die Spanne an
  // jedem Ende weg – sonst stünde dort eine Stufe, die in „3 bis 5 Stunden“
  // gar nicht vorkommt.)
  meistAbAnteil: 0.5,
  teilsAbAnteil: 0.15,
  // Den Hinweis „Für Rasen knapp“ erst, wenn mehr als ein schmaler Rand
  // betroffen ist – fast jeder Rasen hat an einer Hecke oder Hauswand ein
  // schattiges Stück.
  rasenHinweisAbAnteil: 0.15,
  // „Zum Teil unter einer Baumkrone“ ab einem Viertel der Fläche, „Unter …“
  // ab drei Vierteln.
  kroneTeilAbAnteil: 0.25,
  kroneGanzAbAnteil: 0.75,
  // „gegen 20 Uhr“: auf halbe Stunden gerundet (W).
  uhrAufMinuten: 30,
  // So viele Zeichen einer unbekannten Angabe der Bodenkarte zeigt Grünriss
  // höchstens.
  woertlichMax: 80,
};

// -------------------------------------------------------------------------
// 2. Kleine Helfer
// -------------------------------------------------------------------------
export const MONATE = [
  "Januar", "Februar", "März", "April", "Mai", "Juni",
  "Juli", "August", "September", "Oktober", "November", "Dezember",
];

// Eine Aufzählung: „a“, „a und b“, „a, b und c“.
const aufzaehlung = (teile) =>
  teile.length < 2 ? teile.join("") : `${teile.slice(0, -1).join(", ")} und ${teile[teile.length - 1]}`;

// Der erste Buchstabe groß – für einen Satz, der auch mitten im Text steht.
const gross = (text) => text.charAt(0).toUpperCase() + text.slice(1);

// Eine Liste von Monaten in Stücke teilen, die am Stück liegen:
// [3, 5, 6, 7] → [[3], [5, 6, 7]].
function amStueck(monate) {
  const stuecke = [];
  for (const m of monate) {
    const letztes = stuecke[stuecke.length - 1];
    if (letztes && m === letztes[letztes.length - 1] + 1) letztes.push(m);
    else stuecke.push([m]);
  }
  return stuecke;
}

// Monate in Worten: „April bis September“ (drei und mehr am Stück), „März und
// April“, „Mai“.
export function monateText(monate) {
  const namen = monate.map((m) => MONATE[m - 1]);
  return monate.length >= 3 && amStueck(monate).length === 1
    ? `${namen[0]} bis ${namen[namen.length - 1]}`
    : aufzaehlung(namen);
}

// -------------------------------------------------------------------------
// 3. Menüs: Themen, Zeiträume, Uhrzeiten
// -------------------------------------------------------------------------
// Die Themen (Knopf unten links) und das erste Wort der Zeile unter dem
// Gartennamen. (Beim Bestand schreibt kopfVon in plandaten.js diese Zeile.)
export const THEMEN = {
  bestand: { name: "Bestand" },
  sonne: { name: "Sonne", kopf: "Sonnenplan" },
  boden: { name: "Boden", kopf: "Boden" },
};
// „Sonnenplan · 640 m²“
export const kopfZeile = (thema, quadratmeter) => `${THEMEN[thema].kopf} · ${fQm(quadratmeter)}`;

// Ein Knopf, der ein Menü öffnet: „Sonne ▾“, „Gartenjahr ▾“, „10 Uhr ▾“.
export const knopfText = (name) => `${name} ▾`;

// Die Zeiträume (Knopf rechts oben): Name und Monate. Ein Zeitraum ohne
// eigenen Namen heißt nach seinen Monaten („Mai“) – so gehen auch einzelne
// Monate ins Menü (F2, Antwort c).
const ZEITRAUM_NAMEN = { gartenjahr: "Gartenjahr", fruehling: "Frühling", sommer: "Sommer", herbst: "Herbst" };
const monateVon = (zeitraum, s) => monateText(s.zeitraeume[zeitraum]);
export const zeitraumTexte = (s = STANDARD) =>
  Object.fromEntries(
    Object.keys(s.zeitraeume).map((zeitraum) => {
      const monate = monateVon(zeitraum, s);
      return [zeitraum, { name: ZEITRAUM_NAMEN[zeitraum] || monate, monate }];
    }),
  );
export const ZEITRAEUME = zeitraumTexte();

// Schatten zu einer Uhrzeit (F5), im selben Menü. „tag“ kommt aus
// tagFuerUhrzeiten in sonne.js: Im Winter steht die Sonne zu tief, dann ist es
// ein Ersatztag Mitte März (ersatz: true).
export const UHRZEITEN = {
  menue: (stunde, tag) =>
    tag && tag.ersatz ? `Schatten Mitte ${MONATE[tag.monat - 1]} um ${stunde} Uhr` : `Schatten heute um ${stunde} Uhr`,
  knopf: (stunde) => `${stunde} Uhr`,
  // Die Legende dazu: zwei Farben statt drei Stufen
  sonne: "Sonne",
  schatten: "Schatten",
};

// -------------------------------------------------------------------------
// 4. Stunden und Stufen
// -------------------------------------------------------------------------
// In welcher Stufe liegen so viele Stunden? (sonnig ab 6 Stunden …) Dieselbe
// Regel wie auf dem Plan (auswerten in sonnenkarte.js).
export const stufeVon = (stunden, s = STANDARD) =>
  (s.stufen.find((stufe) => stunden >= stufe.abH) || s.stufen[s.stufen.length - 1]).name;

// Stunden auf ganze Stunden gerundet. Überspringt das Runden dabei eine Grenze
// zwischen zwei Stufen – 5,6 wird 6, aber sonnig ist erst ab 6 –, ist die
// Zahl „knapp“.
function gerundet(stunden, s) {
  const zahl = Math.round(stunden);
  return { zahl, knapp: s.stufen.some(({ abH }) => stunden < abH && abH <= zahl) };
}
const mitWort = (zahl) => `${zahl} ${zahl === 1 ? "Stunde" : "Stunden"}`;

// „rund 4 Stunden“, „knapp 6 Stunden“, „rund 1 Stunde“ – und unter einer
// Stunde „kaum direkte Sonne (unter 1 Stunde)“.
export function stundenText(stunden, s = STANDARD) {
  if (stunden < s.kaumUnterH) return `kaum direkte Sonne (unter ${mitWort(s.kaumUnterH)})`;
  const { zahl, knapp } = gerundet(stunden, s);
  return `${knapp ? "knapp" : "rund"} ${mitWort(zahl)}`;
}

// Eine Spanne: „7 bis 9 Stunden“, „3 bis knapp 6 Stunden“; fängt sie unter
// einer Stunde an, „bis zu 3 Stunden“. Runden beide Enden auf dieselbe Zahl,
// ist es keine Spanne mehr: „rund 6 Stunden“.
export function spannenText(unten, oben, s = STANDARD) {
  if (istEineZahl(unten, oben, s)) return stundenText(oben, s);
  const [a, b] = [gerundet(unten, s), gerundet(oben, s)];
  const ende = `${b.knapp ? "knapp " : ""}${mitWort(b.zahl)}`;
  return unten < s.kaumUnterH ? `bis zu ${ende}` : `${a.knapp ? "knapp " : ""}${a.zahl} bis ${ende}`;
}
// Steht für beide Enden dieselbe Zahl da? („kaum“ ist auch eine.)
const istEineZahl = (unten, oben, s) =>
  oben < s.kaumUnterH || (unten >= s.kaumUnterH && gerundet(unten, s).zahl === gerundet(oben, s).zahl);

// Die Zeilen der Legende: „sonnig – ab 6 Std.“, „halbschattig – 3 bis 6
// Std.“, „schattig – unter 3 Std.“
export const stufenZeilen = (s = STANDARD) =>
  s.stufen.map(({ name, abH }, i) => {
    if (i === 0) return `${name} – ab ${abH} Std.`;
    const bis = s.stufen[i - 1].abH;
    return i === s.stufen.length - 1 ? `${name} – unter ${bis} Std.` : `${name} – ${abH} bis ${bis} Std.`;
  });

// -------------------------------------------------------------------------
// 5. Übers Jahr: das Band der Monate in einem Satz
// -------------------------------------------------------------------------
// Je Stufe ein Teil, von der sonnigsten an; darin die Monate zusammengefasst:
//   „März und April sonnig, Mai bis September halbschattig, im Oktober
//   schattig“
//   „April bis September sonnig, im März und Oktober halbschattig“
//   „März bis Oktober sonnig“
// So hat der Satz nie mehr Teile als Stufen – auch wenn es (wie meistens) im
// Frühjahr und im Herbst gleich schattig ist.
export function bandSatz(band, s = STANDARD) {
  const teile = [];
  for (const { name } of s.stufen) {
    const monate = band.filter((feld) => feld.stufe === name).map((feld) => feld.monat);
    if (monate.length) teile.push(`${wann(monate)} ${name}`);
  }
  return teile.join(", ");
}

// Wann? Ein Monat: „im Oktober“; mehrere am Stück: „März und April“, „Mai bis
// September“; einzelne: „im März und Oktober“; gemischt: „von März bis Mai und
// im Oktober“.
function wann(monate) {
  const stuecke = amStueck(monate);
  if (stuecke.length === 1) return monate.length === 1 ? `im ${monateText(monate)}` : monateText(monate);
  const teile = [];
  let einzelne = [];
  const einzelneDazu = () => {
    if (einzelne.length) teile.push(`im ${aufzaehlung(einzelne)}`);
    einzelne = [];
  };
  for (const stueck of stuecke) {
    if (stueck.length >= 3) {
      einzelneDazu();
      teile.push(`von ${monateText(stueck)}`);
    } else {
      einzelne.push(...stueck.map((m) => MONATE[m - 1]));
    }
  }
  einzelneDazu();
  return aufzaehlung(teile);
}

// -------------------------------------------------------------------------
// 6. Tageszeit und Abendsonne
// -------------------------------------------------------------------------
const TAGESZEITEN = ["morgens", "mittags", "nachmittags"];
const mitSonne = (tageszeit, s) => TAGESZEITEN.filter((name) => tageszeit[name] >= s.abschnittAbH);

// „Sonne morgens und mittags“ – genannt werden nur die Tageszeiten mit Sonne
// (mindestens eine Stunde), damit der Satz am kleinsten iPhone in eine Zeile
// passt. Fehlt gerade der Mittag, steht es dabei: Dann ist die Sonne am
// kräftigsten, und viele Halbschatten-Pflanzen vertragen sie nicht.
export function tageszeitText(tageszeit, s = STANDARD) {
  const mit = mitSonne(tageszeit, s);
  if (!mit.length) return "Zu keiner Tageszeit eine volle Stunde Sonne";
  if (mit.length === 1) return `Sonne nur ${mit[0]}`;
  return `Sonne ${aufzaehlung(mit)}${mit.includes("mittags") ? "" : ", nicht mittags"}`;
}

// Wann kommt im Sommer die letzte Sonne des Tages? Nur, wenn sie nach 15 Uhr
// noch kommt – für die Frage, ob der Sitzplatz Abendsonne hat. Rückgabe: ""
// oder was hinter „Im Sommer …“ gehört:
//   „letzte Sonne gegen 20 Uhr“ – nicht „Sonne bis etwa 20 Uhr“: Das klänge,
//   als schiene sie bis dahin durch. An vielen Stellen (20 bis 42 %) liegt am
//   Nachmittag aber mehr als eine Stunde Schatten dazwischen.
//   „auch später, bis etwa 20 Uhr“, wenn der Satz zur Tageszeit den Nachmittag
//   gar nicht nennt („Sonne nur morgens“)
function sommerAbend(letzteSonne, tageszeit, s) {
  if (!(letzteSonne > s.tageszeitGrenzen[1] * 60)) return "";
  const minuten = Math.round(letzteSonne / s.uhrAufMinuten) * s.uhrAufMinuten;
  const stunde = Math.floor(minuten / 60);
  const rest = minuten % 60;
  const uhr = rest ? `${stunde}:${String(rest).padStart(2, "0")} Uhr` : `${stunde} Uhr`;
  const mit = mitSonne(tageszeit, s);
  return mit.length && !mit.includes("nachmittags") ? `auch später, bis etwa ${uhr}` : `letzte Sonne gegen ${uhr}`;
}

// -------------------------------------------------------------------------
// 7. Die Karte „Stelle“ (ein Tipp in den Sonnenplan)
// -------------------------------------------------------------------------
// Die andere Lesart (F2) in Worten: „kurz“ für dieselbe Zeile („… · im
// Hochsommer sonnig“), „lang“ für eine eigene, wenn die Zeile am Handy nicht
// reicht.
const LESART = {
  sommer: { kurz: "im Hochsommer", lang: (s) => `Im Hochsommer (${s.zeitraeume.sommer.map((m) => MONATE[m - 1]).join(", ")})` },
  gartenjahr: { kurz: "übers Gartenjahr", lang: () => "Übers Gartenjahr" },
};

// Der letzte Satz jeder Karte zur Sonne: „Klarer Tag gerechnet · Höhen: Stand
// Juni 2024“. stand: Datum der Höhen, z. B. "2024-06-29" (standAlsDatum in
// hoehen.js) – ohne Datum fehlt der zweite Teil.
export const fussText = (stand) => {
  const kurz = standKurz(stand);
  return `Klarer Tag gerechnet${kurz ? ` · Höhen: Stand ${kurz}` : ""}`;
};

// Der Knopf zum Steckbrief: „Liegt in: Kräuterbeet ›“, bei einem Baum „Liegt
// unter: Walnuss ›“, an Zaun und Hecke „Liegt an: Hecke ›“. objekt ist der
// Treffer von objektBei (plandaten.js); auf noch offener Fläche gibt es
// keinen Knopf.
export function liegtText(objekt) {
  if (!objekt || objekt.offen || objekt.nachbarhaus) return "";
  const wo = { kreis: "unter", linie: "an" }[objekt.art] || "in";
  return `Liegt ${wo}: ${objekt.name ? kurzName(objekt.name) : typNameVon(objekt.typ)} ›`;
}

// Alles, was auf der Karte steht – je Zeile ein Text, "" wenn es die Zeile
// nicht gibt:
//   titel       „Hier: rund 4 Stunden Sonne am Tag“
//   stufe       „halbschattig“ (für die Farbe daneben)
//   zeile       „halbschattig · April bis September“
//   andereKurz  „im Hochsommer sonnig“ – hinter der Zeile, mit „ · “
//   andereLang  „Im Hochsommer (Juni, Juli): sonnig“ – als eigene Zeile
//   tageszeit   „Sonne morgens und mittags“
//   abend       „Im Sommer letzte Sonne gegen 20 Uhr“
//   krone       „Unter einer Baumkrone“ (nicht, wenn liegtIn den Baum nennt)
//   liegtIn     „Liegt in: Kräuterbeet ›“
//   fuss        „Klarer Tag gerechnet · Höhen: Stand Juni 2024“
// Die Stufe bestimmt hier dieselbe Zahl, aus der auch die Stunden werden – so
// passen beide immer zusammen. Ohne Stelle (null: ein Tipp in ein Gebäude, in
// eine Lücke im Höhenmodell oder neben das Grundstück) gibt es keine Karte:
// null.
export function stelleKarte(stelle, { zeitraum = STANDARD.zeitraumBeimOeffnen, objekt = null, stand = null } = {}, s = STANDARD) {
  if (!stelle) return null;
  const { stunden, andere, tageszeit, letzteSonne, unterKrone } = stelle;
  const stufe = stufeVon(stunden, s);
  const kaum = stunden < s.kaumUnterH;
  const anders = andere && andere.stufe !== stufe ? LESART[andere.zeitraum] : null;
  // (Unter einer Stunde gibt es keine Tageszeit zu nennen – in der Zeile steht
  // dann, was für den Titel zu lang wäre.)
  const abend = sommerAbend(letzteSonne, tageszeit, s);
  return {
    titel: kaum ? "Hier: kaum direkte Sonne" : `Hier: ${stundenText(stunden, s)} Sonne am Tag`,
    stufe,
    zeile: `${stufe} · ${monateVon(zeitraum, s)}`,
    andereKurz: anders ? `${anders.kurz} ${andere.stufe}` : "",
    andereLang: anders ? `${anders.lang(s)}: ${andere.stufe}` : "",
    tageszeit: kaum ? `Unter ${mitWort(s.kaumUnterH)} am Tag` : tageszeitText(tageszeit, s),
    abend: abend && `Im Sommer ${abend}`,
    krone: unterKrone && !(objekt && objekt.art === "kreis") ? "Unter einer Baumkrone" : "",
    liegtIn: liegtText(objekt),
    fuss: fussText(stand),
  };
}

// -------------------------------------------------------------------------
// 8. Die Sonne im Steckbrief eines Objekts
// -------------------------------------------------------------------------
// Bei einem Baum gilt die Rechnung dem Boden unter seiner Krone, nicht dem
// Baum – darum heißt die Zeile dort „Sonne darunter“.
export const STECKBRIEF = {
  sonne: "Sonne",
  sonneDarunter: "Sonne darunter",
  jahr: "Übers Jahr",
  tageszeit: "Tageszeit",
  neuerBaum: "Das Höhenmodell kennt diesen Baum nicht (vielleicht neu gepflanzt) – sein Schatten ist nicht mitgerechnet.",
};

// Die Zeile „Sonne“:
//   „sonnig – rund 8 Stunden am Tag (April bis September), je nach Stelle 7
//   bis 9 Stunden“
//   „2 bis 7 Stunden – je nach Stelle, meist halbschattig (April bis
//   September)“
// dazu, wenn es im Hochsommer anders ist: „; im Hochsommer sonnig“.
//
// Die erste Form nennt EINE Stufe und EINE Zahl, das Mittel der Fläche – das
// geht nur, wenn beide zusammenpassen. Selbstverständlich ist das nicht:
// Liegen drei Viertel eines Beets mit gut 6 Stunden in der Sonne und der Rest
// im tiefen Schatten, ist seine Stufe „sonnig“, sein Mittel aber unter 5
// Stunden. Auch ein paar einzelne Stellen können das Mittel verschieben – bis
// neben das, was an fast allen Stellen gilt. Dann (und wenn keine Stufe
// überwiegt) steht dort die Spanne.
// Runden ihre beiden Enden auf dieselbe Zahl, ist das die Zahl der Fläche;
// liegen sie knapp um eine Grenze, heißt es „rund 6 Stunden am Tag …, teils
// sonnig, teils halbschattig“.
export function sonneText(sonne, zeitraum, s = STANDARD) {
  const { mittel, unten, oben, stufe, anteile, andere } = sonne;
  const monate = monateVon(zeitraum, s);
  const zusatz = andere && andere.stufe !== stufe ? `; ${LESART[andere.zeitraum].kurz} ${andere.stufe}` : "";
  const amTag = (stunden) =>
    stunden < s.kaumUnterH
      ? `kaum direkte Sonne (unter ${mitWort(s.kaumUnterH)} am Tag, ${monate})`
      : `${stundenText(stunden, s)} am Tag (${monate})`;

  if (stufe && stufe === stufeVon(mittel, s) && unten <= mittel && mittel <= oben) {
    const spanne = oben - unten >= s.spanneAbH ? `, je nach Stelle ${spannenText(unten, oben, s)}` : "";
    return `${stufe} – ${amTag(mittel)}${spanne}${zusatz}`;
  }
  if (!istEineZahl(unten, oben, s)) {
    return `${spannenText(unten, oben, s)} – je nach Stelle, ${stufenMischung(sonne, s)} (${monate})${zusatz}`;
  }
  const [hell, dunkel] = [stufeVon(oben, s), stufeVon(unten, s)];
  return hell === dunkel ? `${hell} – ${amTag(oben)}${zusatz}` : `${amTag(oben)}, teils ${hell}, teils ${dunkel}${zusatz}`;
}

// Mehrere Stufen auf einer Fläche: „meist halbschattig“, wenn mehr als die
// Hälfte diese Stufe hat und auch das Mittel dort liegt – sonst „teils sonnig,
// teils halbschattig“.
// Das Mittel zählt mit, weil das Band der Monate darunter nach ihm geht: Liegt
// ein Beet gut zur Hälfte mit 6 Stunden in der Sonne und sonst im tiefen
// Schatten, kommt es im Mittel auf 4. „Meist sonnig“ stünde dann über einem
// Band, das in keinem Monat „sonnig“ sagt.
function stufenMischung({ mittel, unten, oben, anteile }, s) {
  const imMittel = stufeVon(mittel, s);
  if (anteile[imMittel] > s.meistAbAnteil) return `meist ${imMittel}`;
  const namen = s.stufen.map((stufe) => stufe.name);
  let genannt = namen.filter((name) => anteile[name] >= s.teilsAbAnteil);
  // Macht daneben keine andere mehr als einen Rand aus, gelten die Stufen an
  // den beiden Enden der Spanne.
  if (genannt.length < 2) genannt = namen.filter((name) => [oben, unten].some((stunden) => stufeVon(stunden, s) === name));
  return genannt.length > 1 ? genannt.map((name) => `teils ${name}`).join(", ") : `meist ${genannt[0]}`;
}

// Die Zeile „Tageszeit“: „Sonne morgens, mittags und nachmittags; im Sommer
// letzte Sonne gegen 20 Uhr“ – oder "".
export function tageszeitZeile({ mittel, tageszeit, letzteSonne }, s = STANDARD) {
  const satz = mittel < s.kaumUnterH ? "" : tageszeitText(tageszeit, s);
  const abend = sommerAbend(letzteSonne, tageszeit, s);
  if (!abend) return satz;
  return satz ? `${satz}; im Sommer ${abend}` : `Im Sommer ${abend}`;
}

// Leise Hinweise, wo sie nützen – jeder ein Satz.
//
// Rasen und Gemüse: Die Regeln („unter 4 Stunden“, „ab 6 Stunden“) meinen das
// ganze Gartenjahr. Darum stehen die Hinweise nur bei dem Zeitraum, mit dem
// der Plan aufgeht – im „Herbst“ stünde sonst „Genug Sonne für Tomaten“ neben
// „halbschattig – rund 4 Stunden“.
export function objektHinweise(sonne, objekt, { zeitraum, baeume = [] }, s = STANDARD) {
  const saetze = [];
  if (zeitraum === s.zeitraumBeimOeffnen) {
    if (objekt.typ === "rasen" && sonne.anteilUnterH >= s.rasenHinweisAbAnteil) {
      saetze.push(`Für Rasen knapp: Unter rund ${s.rasenKnappH} Stunden wird er lückig und moosig – hier ${anteilText(sonne.anteilUnterH)}.`);
    }
    // (Nur, wenn auch die Zeile „Sonne“ von „sonnig“ spricht.)
    const sonnig = sonne.stufe === s.stufen[0].name && sonne.stufe === stufeVon(sonne.mittel, s);
    if (objekt.typ === "beet" && sonnig && sonne.mittel >= s.fruchtgemueseAbH) {
      saetze.push(`Genug Sonne für Fruchtgemüse wie Tomaten – es braucht meist ${s.fruchtgemueseAbH} Stunden und mehr.`);
    }
  }
  // Unter einer Baumkrone bleibt der Boden trocken (sie fängt den Regen ab) –
  // wichtig nur, wo etwas wächst: Beet und Rasen.
  if (objekt.art === "flaeche" && gruppeVon(objekt) === "gruen" && sonne.anteilUnterKrone >= s.kroneTeilAbAnteil) {
    const wo = sonne.anteilUnterKrone >= s.kroneGanzAbAnteil ? "Unter" : "Zum Teil unter";
    saetze.push(`${wo} ${kronenText(baeume)} – der Boden bleibt dort trockener.`);
  }
  return saetze;
}

// Ein Anteil der Fläche in Worten: „auf etwa einem Drittel der Fläche“.
const BRUECHE = [
  [1 / 5, "einem Fünftel"],
  [1 / 4, "einem Viertel"],
  [1 / 3, "einem Drittel"],
  [1 / 2, "der Hälfte"],
  [2 / 3, "zwei Dritteln"],
  [3 / 4, "drei Vierteln"],
];
export function anteilText(anteil) {
  if (anteil >= 0.95) return "auf der ganzen Fläche";
  if (anteil >= 0.85) return "auf fast der ganzen Fläche";
  const naechster = BRUECHE.reduce((a, b) => (Math.abs(b[0] - anteil) < Math.abs(a[0] - anteil) ? b : a));
  return `auf etwa ${naechster[1]} der Fläche`;
}

// „einer Baumkrone“ – oder mit den Namen der Bäume: „der Krone von „Walnuss““.
// Die Namen stehen in Anführungszeichen: Die Nutzerin hat sie vergeben, und
// Grünriss weiß nicht, ob es „der Walnuss“ oder „des Apfelbaums“ heißt.
function kronenText(namen) {
  if (!namen.length) return "einer Baumkrone";
  const alle = aufzaehlung(namen.map((name) => `„${kurzName(name)}“`));
  return namen.length === 1 ? `der Krone von ${alle}` : `den Kronen von ${alle}`;
}

// Alle Zeilen zur Sonne für den Steckbrief – in derselben Form wie die übrigen
// (steckbriefVon in plandaten.js): [[Bezeichnung, Wert], …], ein erklärender
// Satz als ["", Satz]. Nur „Übers Jahr“ hat statt eines Texts
//   { band, satz } – das Band der Monate zum Zeichnen und der Satz dazu.
//   sonne       objektSonne (oder null: ein Gebäude, eine Linie – keine Zeile)
//   objekt      das Objekt des Plans (typ, art)
//   zeitraum    der gewählte Zeitraum („gartenjahr“ …)
//   stand       Datum der Höhen
//   baeume      Namen der eingezeichneten Bäume über dem Objekt (nur die mit
//               Namen)
//
// Einen neuen Baum kennt das Höhenmodell noch nicht: Gerechnet ist, wie viel
// Sonne dort ohne ihn ist. Darum heißt es dann nicht „Sonne darunter“, und ein
// Satz sagt, warum.
export function steckbriefZeilen(sonne, objekt, { zeitraum = STANDARD.zeitraumBeimOeffnen, stand = null, baeume = [] } = {}, s = STANDARD) {
  if (!sonne) return [];
  const zeilen = [
    [objekt.art === "kreis" && !sonne.neu ? STECKBRIEF.sonneDarunter : STECKBRIEF.sonne, sonneText(sonne, zeitraum, s)],
    [STECKBRIEF.jahr, { band: sonne.band, satz: bandSatz(sonne.band, s) }],
  ];
  const tageszeit = tageszeitZeile(sonne, s);
  if (tageszeit) zeilen.push([STECKBRIEF.tageszeit, tageszeit]);
  if (sonne.neu) zeilen.push(["", STECKBRIEF.neuerBaum]);
  for (const satz of objektHinweise(sonne, objekt, { zeitraum, baeume }, s)) zeilen.push(["", satz]);
  zeilen.push(["", fussText(stand)]);
  return zeilen;
}

// -------------------------------------------------------------------------
// 9. Legende, Laden, Hinweise, Fehler
// -------------------------------------------------------------------------
export const LEGENDE = {
  direkt: (zeitraum, s = STANDARD) => `Direkte Sonne an einem klaren Tag, Mittel ${monateVon(zeitraum, s)}.`,
  // (Unter 5° zählt sie nicht: minHoehe in sonne.js.)
  stunden: ({ minHoehe } = STANDARD) =>
    `Gezählt werden Stunden, nicht die Kraft der Sonne.${minHoehe > 0 ? " Ganz flache Sonne kurz nach Aufgang und vor Untergang zählt nicht mit." : ""}`,
  tageszeit: ([bis, ab] = STANDARD.tageszeitGrenzen) =>
    `Morgens = bis ${bis} Uhr, mittags = ${bis} bis ${ab} Uhr, nachmittags = ab ${ab} Uhr.`,
  // (Wer immer mit Laub rechnen möchte, setzt in sonne.js beide Werte gleich.)
  laub: ({ ab, tauBelaubt, tauKahl } = STANDARD.laub) =>
    tauKahl > tauBelaubt
      ? `Laubbäume ab ${MONATE[ab[0] - 1]} mit Laub, vorher kahl. Hecken immer dicht.`
      : "Bäume immer mit Laub gerechnet. Hecken immer dicht.",
  gebaeude: "Gebäude: keine Angabe.",
  // Woher die Daten kommen – ohne das Kataster, wenn es nicht erreichbar war.
  quelle: (stand, { kataster = true } = {}) => {
    const kurz = standKurz(stand);
    return `Höhen: Geobasis NRW${kurz ? `, Stand ${kurz}` : ""}${kataster ? " · Gebäude: Kataster" : ""}`;
  },
  // „Skizze | Sauber“ steht jetzt in der Legende (Festlegung Y).
  stil: "Stil",
  skizze: "Skizze",
  sauber: "Sauber",
};

// Während geladen und gerechnet wird. Bei der Sonne mit Fortschritt: „fertig“
// von „von“ Tagen (so meldet es der Rechner); ohne Angabe ohne Prozent.
export const LADEN = {
  hoehen: "Höhen werden geladen …",
  gebaeude: "Gebäude werden geladen …",
  sonne: (fertig, von) => `Sonne wird berechnet …${von > 0 ? ` ${Math.round((100 * fertig) / von)} %` : ""}`,
  boden: "Bodenkarte wird geladen …",
};

// Die Hinweise zur Rechnung, unten in der Legende. Der Name links ist der, den
// sonnenkarte.js in „hinweise“ liefert (Bauplan 2.4); die letzten drei stehen
// immer da.
export const HINWEISE = {
  grob: () => "Grobe Höhen: Der Dienst lieferte nur Höhenklassen – die Stunden liegen oft etwa eine halbe Stunde daneben, meist zu schattig.",
  // (Bäume, die dort stehen; ein Gebäude des Katasters bekäme eine angenommene
  // Höhe.)
  "hoehen-luecke": ({ imGarten }) =>
    imGarten
      ? "Im Höhenmodell fehlt ein Stück deines Gartens: Die Stelle bleibt im Plan ohne Farbe, und Bäume dort werfen keinen Schatten."
      : "Im Höhenmodell fehlt ein Stück der Umgebung: Bäume dort werfen im Plan keinen Schatten.",
  // Ohne die Gebäude könnte jeder Baum ein Haus sein, und alles Hohe gilt als
  // massiv – auch vor dem Mai, wenn durch kahle Kronen viel Sonne kommt.
  "ohne-gebaeude": () =>
    "Ohne die Gebäude des Katasters gerechnet: Unter und neben Bäumen zeigt der Plan zu viel Schatten, vor allem im Frühling. Häuser, die nicht eingezeichnet sind, erscheinen als schattige Fläche.",
  "gebaeude-unvollstaendig": (angaben, s) =>
    `Sehr viele Gebäude in der Nähe: Weiter als ${s.randMinM} m vom Grundstück rechnet Grünriss alles Hohe als massiv – Bäume dort werfen eher zu viel Schatten.`,
  "ohne-hoehe": ({ gebaeude }, s) => ohneHoeheText(gebaeude, s),
  "neue-pflanzen": () => "Bäume und Hecken, die das Höhenmodell nicht kennt (etwa neu gepflanzte), werfen im Plan keinen Schatten.",
  "rand-gekuerzt": ({ rand }) => `Großes Grundstück: Schatten von weiter als ${Math.floor(rand)} m fehlen.`,
  "ohne-laub": ({ stand }) => `Höhen wohl ohne Laub gemessen (${standKurz(stand)}) – der Schatten der Bäume ist eher zu schwach.`,
  zaeune: () => "Zäune zählen noch nicht mit – Grünriss weiß nicht, ob sie blickdicht sind.",
  hang: () => "Gerechnet wie auf ebenem Grund – am Hang stimmen die Stunden weniger genau.",
  nadelbaeume: () => "Einzelne Nadelbäume werfen auch im Frühling vollen Schatten – das erkennt Grünriss noch nicht.",
  stand: ({ stand }) => `Höhen: Stand ${standKurz(stand)} – Bäume sind seitdem gewachsen, manche vielleicht gefällt.`,
};

// Gebäude, die im Höhenmodell fehlen (gebaut nach dem Flug): eines mit Namen
// oder Typ, mehrere als Zahl – in einem Neubaugebiet sind es schnell zehn.
//   gebaeude: [{ typ, name, hoehe }, …] – hoehe ist die angenommene, in m; was
//   fehlt, bleibt weg
function ohneHoeheText(gebaeude, s) {
  if (gebaeude.length > 1) {
    const { haus, sonst } = s.angenommeneHoeheM;
    return `${gebaeude.length} Gebäude fehlen im Höhenmodell (wohl neu gebaut) – ihr Schatten ist mit angenommenen Höhen gerechnet (Haus ${fMeter(haus)}, sonst ${fMeter(sonst)}).`;
  }
  const { typ, name, hoehe } = gebaeude[0];
  // „Haus … sein Schatten“, „Garage … ihr Schatten“; bei einem eigenen Namen
  // weiß Grünriss nicht, ob es „sein“ oder „ihr“ heißt.
  const wer = name ? kurzName(name) : typ ? typNameVon(typ) : "Ein Gebäude";
  const wessen = name ? "der" : ["garage", "ueberdachung"].includes(typ) ? "ihr" : "sein";
  const wie = hoehe > 0 ? `angenommenen ${fMeter(hoehe)}` : "einer angenommenen Höhe";
  return `${wer} fehlt im Höhenmodell (wohl neu gebaut) – ${wessen} Schatten ist mit ${wie} gerechnet.`;
}

// Alle Hinweise eines Plans als Sätze, in fester Reihenfolge.
//   hinweise   aus bereiteRaster (sonnenkarte.js): Namen wie "grob" – oder
//              Objekte mit Angaben dazu, { art: "ohne-hoehe", typ, name,
//              hoehe } (je Gebäude eines), { art: "rand-gekuerzt", rand },
//              { art: "hoehen-luecke", imGarten }; dazu "neue-pflanzen" aus
//              neuePflanzen
//   stand      Datum der Höhen, rand: der gekürzte Rand in m
// Ein Name, den Grünriss hier nicht kennt, wird übergangen; "keine-hoehen" ist
// ein Fehler (siehe fehlerText), kein Hinweis.
export function hinweisTexte(hinweise = [], { stand = null, rand = null } = {}, s = STANDARD) {
  const alle = [
    ...hinweise.map((h) => (typeof h === "string" ? { art: h } : h)),
    { art: "hang" },
    { art: "nadelbaeume" },
    { art: standKurz(stand) ? "stand" : "" },
  ];
  const texte = [];
  for (const [art, text] of Object.entries(HINWEISE)) {
    const treffer = alle.filter((h) => h.art === art);
    if (treffer.length) texte.push(text({ stand, rand, ...treffer[0], gebaeude: treffer }, s));
  }
  return texte;
}

// Alle Sätze unter der Legende im Thema „Sonne“, in dieser Reihenfolge: was
// gezeigt wird, was dabei gilt, die Hinweise, die Quelle. (Fehlt das Kataster,
// kann ein Haus doch eine Farbe haben – der Hinweis dazu sagt es.)
export function legendeSaetze({ zeitraum = STANDARD.zeitraumBeimOeffnen, hinweise = [], stand = null, rand = null } = {}, s = STANDARD) {
  const kataster = !hinweise.some((h) => h === "ohne-gebaeude" || h.art === "ohne-gebaeude");
  return [
    LEGENDE.direkt(zeitraum, s),
    LEGENDE.stunden(s),
    LEGENDE.tageszeit(s.tageszeitGrenzen),
    LEGENDE.laub(s.laub),
    ...(kataster ? [LEGENDE.gebaeude] : []),
    ...hinweisTexte(hinweise, { stand, rand }, s),
    LEGENDE.quelle(stand, { kataster }),
  ];
}

// Größer darf ein Grundstück nicht sein (Meter je Seite): der Rahmen der Höhen
// weniger den kleinsten Rand auf beiden Seiten und weniger 1 m fürs Aufrunden
// auf ganze Meter – 469 m, wie bei der Suche nach Bäumen (vorschlaege.js).
const GROESSTE_SEITE_M = STANDARD.maxRahmenSeiteM - 2 * STANDARD.randMinM - 1;

// Was schiefgehen kann. Links der „grund“ aus HoehenFehler (hoehen.js),
// SonnenFehler (sonnenlauf.js) und BodenFehler (boden.js).
export const FEHLER = {
  sonne: {
    "nicht-erreichbar": "Das Höhenmodell ist gerade nicht erreichbar – die Sonne lässt sich jetzt nicht berechnen. Bitte später noch einmal.",
    // (Das Bild kam an, aber mindestens der Hälfte des Grundstücks fehlen die
    // Höhen.)
    "keine-hoehen": "Für dein Grundstück liefert das Höhenmodell gerade zu wenige Höhen – die Sonne lässt sich nicht berechnen. Bitte später noch einmal.",
    "ohne-netz": "Für die Sonne braucht Grünriss das Höhenmodell des Landes – gerade gibt es keine Verbindung.",
    "zu-gross": `Für so ein großes Grundstück rechnet Grünriss keine Sonnenkarte (höchstens ${GROESSTE_SEITE_M} m je Seite).`,
    rechnen: "Die Sonne ließ sich nicht berechnen – bitte die Seite neu laden.",
  },
  boden: {
    "nicht-erreichbar": "Die Bodenkarte ist gerade nicht erreichbar – bitte später noch einmal.",
    "ohne-netz": "Für den Boden braucht Grünriss die Bodenkarte des Landes – gerade gibt es keine Verbindung.",
    antwort: "Die Antwort der Bodenkarte ließ sich nicht lesen. Die Fingerprobe geht auch ohne sie.",
  },
};
// Der Satz zu einem Fehler.
//   thema      "sonne" oder "boden"
//   grund      fehler.grund
//   ohneNetz   true, wenn das Gerät gerade keine Verbindung hat – dann liegt
//              es nicht am Dienst
// Hat die Nutzerin selbst abgebrochen, gibt es nichts zu sagen: "".
export function fehlerText(thema, grund, { ohneNetz = false } = {}) {
  if (grund === "abgebrochen") return "";
  const texte = FEHLER[thema];
  if (ohneNetz && (grund === "keine-hoehen" || grund === "nicht-erreichbar")) return texte["ohne-netz"];
  // Ein Grund, mit dem niemand gerechnet hat
  return texte[grund] || (thema === "boden" ? texte.antwort : texte.rechnen);
}

// -------------------------------------------------------------------------
// 10. Boden der Gegend
// -------------------------------------------------------------------------
// Links stehen die Schlüssel aus einordnen (boden.js). „kurz“ und „satz“ sind
// zwei Fassungen derselben Aussage: kurz für die Zeile der Karte, der Satz
// sagt ausführlich, was es für den Garten heißt. Beide direkt untereinander
// wären doppelt.
// VOR S9 ZU PRÜFEN: Die Sätze stammen aus der Recherche; die Klassen dahinter
// sind noch nicht am Original gelesen (Tabellen in boden.js). Hier besonders:
// die Tiefen des Grundwassers (aus dem Bericht eines Kreises), die Dauer der
// Staunässe (Tabelle in SN.pdf; bei „Haftnässe“, SP, staut sich nichts über
// einer Schicht) und wie tief Rasen und Gemüse wurzeln (Faustwerte).
export const BODEN = {
  titel: "Boden der Gegend",
  unterzeile: "laut Bodenkarte",

  // Die Bodenart im Oberboden: name (Überschrift), kurz (in einer
  // Aufzählung), satz – und satzNass für einen Boden, der die meiste Zeit
  // feucht bis nass ist (istNass, weiter unten): Dort trocknet auch Sand nicht
  // schnell aus, und niemand muss öfter gießen.
  bodenart: {
    sand: {
      name: "Sand",
      kurz: "Sand",
      satz: "leicht und locker. Er trocknet schnell aus und hält wenig Nährstoffe. Öfter gießen, jeweils weniger (was zu viel ist, versickert ungenutzt); Kompost und Mulch helfen. Wird im Frühjahr früh warm.",
      satzNass: "leicht und locker. Er hält wenig Nährstoffe; Kompost hilft.",
    },
    lehmsand: {
      name: "Lehmiger Sand",
      kurz: "lehmiger Sand",
      satz: "gut zu bearbeiten, hält etwas mehr Wasser als reiner Sand, trocknet im Sommer aber schnell aus.",
      satzNass: "gut zu bearbeiten, hält etwas mehr Wasser als reiner Sand.",
    },
    schluff: {
      name: "Schluffiger Boden, oft Löss",
      kurz: "schluffiger Boden",
      satz: "speichert viel Wasser und ist sehr fruchtbar. Nach starkem Regen bildet sich leicht eine Kruste; Mulch hilft.",
    },
    lehm: {
      name: "Lehm",
      kurz: "Lehm",
      satz: "hält Wasser und Nährstoffe gut, ein guter Gartenboden. Bei Nässe nicht betreten oder umgraben, sonst wird er dicht.",
    },
    ton: {
      name: "Toniger, schwerer Boden",
      kurz: "toniger Boden",
      satz: "speichert viel Wasser, gibt es aber zäh ab. Nass klebrig, trocken hart und rissig; wird im Frühjahr spät warm. Seltener, dafür reichlich gießen; Kompost lockert ihn mit der Zeit.",
      satzNass: "speichert viel Wasser, gibt es aber zäh ab. Nass klebrig, trocken hart und rissig; wird im Frühjahr spät warm. Kompost lockert ihn mit der Zeit.",
    },
    moor: {
      name: "Moorboden",
      kurz: "Moorboden",
      satz: "sehr humusreich und meist nass. Trocknet er aus, sackt er zusammen.",
    },
  },

  // Wie viel Wasser er hält
  wasser: {
    wenig: { kurz: "wenig", satz: "Speichert wenig Wasser – im Sommer wird es schnell knapp. Öfter gießen, mulchen.", satzNass: "Speichert selbst wenig Wasser." },
    mittel: { kurz: "mittel", satz: "Speichert mittelmäßig viel Wasser – in längeren Trockenzeiten gießen.", satzNass: "Speichert mittelmäßig viel Wasser." },
    viel: { kurz: "viel", satz: "Speichert viel Wasser – Pflanzen kommen lange ohne Gießen aus; Bäume und Sträucher besonders." },
  },

  // (Die Tiefen gelten im Sommer. Wo der Satz den Winter nicht nennt, steht
  // dabei, dass es dann höher steht.)
  grundwasser: {
    0: { kurz: "tiefer als 2 m", satz: "Kein Grundwasser in Reichweite der Wurzeln (tiefer als 2 m)." },
    5: { kurz: "tiefer als 2 m", satz: "Kein Grundwasser in Reichweite der Wurzeln (tiefer als 2 m)." },
    4: { kurz: "tief, etwa 1,3 bis 2 m", satz: "Grundwasser tief, etwa 1,3 bis 2 m – nur tief wurzelnde Bäume erreichen es. Im Winter und nach viel Regen steht es höher." },
    3: { kurz: "etwa 0,8 bis 1,3 m tief", satz: "Grundwasser in etwa 0,8 bis 1,3 m Tiefe – Bäume und Sträucher erreichen es; in der Tiefe bleibt der Boden länger feucht. Im Winter und nach viel Regen steht es höher." },
    // „2A“ liegt zwischen 2 und 3 (6 bis 10 dm – aus der Bodenkarte 1 : 5.000)
    "2A": { kurz: "etwa 0,6 bis 1 m tief", satz: "Grundwasser in etwa 0,6 bis 1 m Tiefe – im Winter oft nass; Bäume und Sträucher erreichen es." },
    2: { kurz: "hoch, etwa 0,4 bis 0,8 m", satz: "Grundwasser hoch, etwa 0,4 bis 0,8 m – im Winter oft nass. Ungünstig für Pflanzen, die keine nassen Füße mögen." },
    1: { kurz: "sehr hoch, flacher als 0,4 m", satz: "Grundwasser sehr hoch, oft weniger als 40 cm unter der Oberfläche – ein feuchter bis nasser Boden. Im Winter und nach viel Regen steht es höher." },
  },

  staunaesse: {
    keine: { kurz: "keine", satz: "" },
    schwach: { kurz: "selten und kurz", satz: "Nach langem Regen kann sich das Wasser kurz im Boden stauen." },
    mittel: { kurz: "im Winter und Frühjahr", satz: "Im Winter und Frühjahr staut sich oft wochenlang Wasser über einer dichten Schicht. Bei Nässe nicht betreten." },
    stark: { kurz: "viele Monate im Jahr", satz: "Der Boden ist viele Monate im Jahr nass, weil das Wasser über einer dichten Schicht steht. Pflanzen wählen, die das mögen, oder Beete erhöhen." },
  },

  feuchte: {
    trocken: { kurz: "trocken", satz: "Trockener Standort – Pflanzen für trockene Böden wählen." },
    frisch: { kurz: "frisch", satz: "Frischer Boden – weder trocken noch nass. Das mögen die meisten Gartenpflanzen." },
    wechselfeucht: { kurz: "wechselfeucht", satz: "Wechselfeucht – im Winter nass, im Sommer oft trocken. Pflanzen wählen, die beides vertragen." },
    staunass: { kurz: "staunass", satz: "Staunass – oft lange nass über einer dichten Schicht." },
    // (Woher die Nässe kommt, steht nur da, wenn die Karte auch Grundwasser in
    // Reichweite nennt – sonst kann es ebenso gut Staunässe sein.)
    feucht: {
      kurz: "feucht",
      satz: "Feuchter Boden – gut für Pflanzen, die das mögen.",
      satzGrundwasser: "Feucht durch Grundwasser – gut für Pflanzen, die feuchten Boden lieben.",
    },
    nass: { kurz: "nass", satz: "Nasser Boden – nur für Pflanzen, die nasse Füße vertragen." },
  },

  // Regenwasser versickern lassen. Nie als Auskunft über Recht oder
  // Genehmigung – nur „Sickertest machen und bei der Stadt fragen“.
  versickerung: {
    geeignet: {
      kurz: "versickert gut",
      satz: "Regenwasser versickert hier laut Karte gut – eine flache Mulde im Rasen kann das Dachwasser aufnehmen. Vorher mit dem Sickertest prüfen und bei der Stadt fragen.",
    },
    bedingt: {
      kurz: "versickert eher langsam",
      satz: "Regenwasser versickert eher langsam – eine Mulde braucht viel Platz. Vorher Sickertest machen und bei der Stadt fragen.",
    },
    ungeeignet: {
      kurz: "zum Versickern ungeeignet",
      satz: (grund) => `Zum Versickern laut Karte ungeeignet${grund ? ` – ${grund}` : ""}. Regenwasser besser sammeln (Tonne, Zisterne).`,
    },
  },
  versickerungGrund: {
    grundwasser: "das Grundwasser steht zu hoch",
    staunaesse: "Wasser staut sich",
    fels: "der Boden ist zu dünn über dem Fels",
    langsam: "der Boden lässt Wasser zu langsam durch",
  },

  // Für S9 bereitgelegt: Sobald die Namen der Klassen gelesen sind (GBK.pdf,
  // VER.pdf, BFE.pdf), bekommen sie in boden.js eine Tabelle. Bis dahin steht
  // die Angabe der Karte wörtlich da.
  graben: {
    leicht: "Lässt sich leicht graben.",
    mittel: "Mittelschwer zu graben (Steine oder dichter Lehm).",
    schwer: "Schwer zu graben – viele Steine oder Fels.",
  },
  verdichtung: { hoch: "Empfindlich gegen Druck – bei Nässe nicht betreten oder befahren; Trittplatten legen." },
  schutzwuerdig: {
    fruchtbar: "Laut Karte ein besonders fruchtbarer Boden – er gehört zu den schutzwürdigen Böden in NRW.",
    selten: "Ein seltener, sehr trockener, nasser oder nährstoffarmer Boden – gut für besondere Pflanzen.",
    archiv: "Ein Boden, der Natur- oder Kulturgeschichte bewahrt (zum Beispiel ein alter Plaggenesch).",
  },

  // So heißen die Zeilen der Karte
  zeilen: {
    bodenart: "Bodenart",
    wasser: "Wasser",
    grundwasser: "Grundwasser",
    staunaesse: "Staunässe",
    feuchte: "Feuchte",
    versickerung: "Regenwasser",
    versickerungGrund: "Regenwasser, Grund",
    grabbarkeit: "Graben",
    verdichtung: "Verdichtung",
    schutzwuerdig: "Schutzwürdig",
  },
  // Etwas, das Grünriss nicht kennt
  woertlich: "So steht es in der Karte: ",

  // Wie grob das ist – steht immer dabei
  grenzen: "Grob: Die Karte unterscheidet erst Flächen ab etwa 10 Hektar (14 Fußballfelder). Beim Hausbau wird Gartenboden oft verändert. Sicher zeigt es eine Fingerprobe.",
  alter: "Die Kartierung ist oft Jahrzehnte alt.",
  naehrstoffe: "pH-Wert und Nährstoffe stehen in keiner Karte – das sagt nur eine Bodenprobe (Labor der Landwirtschaftskammer NRW, rund 35 €).",
  altlasten: "Über Altlasten sagt die Karte nichts – baust du in der Stadt Gemüse an, frag beim Umweltamt nach.",

  // Statt einer Bodenart
  weissflaeche: "Für diese Stelle hat die Bodenkarte keine Angaben – sie liegt in dicht bebautem Gebiet. Mit der Fingerprobe findest du heraus, was du hast.",
  keineAngabe: "Für diese Stelle hat die Bodenkarte keine Angaben. Mit der Fingerprobe findest du heraus, was du hast.",
  // Ohne Bodenkarte (Frage F4, Antwort c)
  ohneKarte: { titel: "Boden selbst prüfen", satz: "Mit der Fingerprobe findest du heraus, welchen Boden du hast." },
};
// (Preis der Bodenprobe: LUFA NRW, Hausgarten, Stand 01.01.2026 – 30,40 €
// und 4,08 € je Bescheid.)

// Die Lizenz der Bodenkarte. Anders als Höhen und Kataster VERLANGT sie eine
// Quellenangabe mit Link (Bauplan 3.6) – „kurz“ kommt in beiden Vermerken vor
// und lässt sich dort durch den Link ersetzen.
export const BODEN_LIZENZ = {
  kurz: "dl-de/by-2-0",
  name: "Datenlizenz Deutschland – Namensnennung – Version 2.0",
  url: "https://www.govdata.de/dl-de/by-2-0",
};
// Vor S9 zu prüfen: der Wortlaut, den der Geologische Dienst wünscht
// (Selbstauskunft des Dienstes, Probe P6).
//   abgerufen   "2026-12-25" (aus holeBoden)
//   dienst      Adresse des Dienstes (BK50_WMS_URL aus main.js)
export const quelleKurz = (abgerufen) =>
  `Boden: © Geologischer Dienst NRW, Bodenkarte 1 : 50.000, ${BODEN_LIZENZ.kurz}, von Grünriss vereinfacht · abgerufen am ${tag(abgerufen)}`;
export const quelleLang = (abgerufen, dienst) =>
  `IS BK 50 Bodenkarte von NRW 1 : 50.000 – WMS (${dienst}), Geologischer Dienst NRW, abgerufen am ${tag(abgerufen)}. ` +
  `Lizenz: ${BODEN_LIZENZ.name} (${BODEN_LIZENZ.url}). Angaben von Grünriss vereinfacht und in Alltagssprache übertragen.`;
const tag = (datum) => datumText(leseDatum(datum));

// Die Karte „Boden der Gegend“.
//   ergebnis   aus holeBoden – oder null: ohne Bodenkarte (Frage F4 c)
//   dienst     Adresse des Dienstes, für die lange Quellenangabe
// Rückgabe ("" oder leer, was es nicht gibt):
//   titel, unterzeile   „Boden der Gegend“, „laut Bodenkarte“
//   satz        statt einer Bodenart: keine Angaben, ohne Karte
//   bodenart    { name: "Lehmiger Sand", satz: "Gut zu bearbeiten, …" } oder
//               null
//   zeilen      [{ feld, name, kurz, satz }, …] – Wasser, Grundwasser …; nur,
//               was die Karte nennt. (kurz ODER satz zeigen, siehe BODEN; bei
//               Unbekanntem ist kurz leer, bei „keine Staunässe“ der Satz.)
//   nebenan     „In der Nähe (etwa 75 m) liegt auch: Lehm – …“
//   grenzen     der Satz, wie grob die Karte ist
//   mehr        [Alter, Nährstoffe, Altlasten]
//   quelleKurz, quelleLang   die Pflicht-Quellenangabe
// Die Anleitung zur Fingerprobe (FINGERPROBE) gehört in jedem Fall dazu.
export function bodenKarte(ergebnis, { dienst } = {}) {
  const leer = { unterzeile: "", satz: "", bodenart: null, zeilen: [], nebenan: "", grenzen: "", mehr: [], quelleKurz: "", quelleLang: "" };
  if (!ergebnis) return { ...leer, ...BODEN.ohneKarte };

  const { mitte, andere, abgerufen } = ergebnis;
  // Eine Weißfläche ist nicht kartiert – was dort trotzdem in der Antwort
  // steht, gilt nicht für den Boden.
  const { weissflaeche } = einordnen(mitte);
  const hier = weissflaeche ? einordnen(null) : einordnen(mitte);
  const art = BODEN.bodenart[hier.bodenartGruppe];
  const zeilen = bodenZeilen(mitte, hier);
  const hatAngaben = !!art || zeilen.length > 0;
  const nebenan = nebenanText(hier, andere, hatAngaben);
  return {
    titel: BODEN.titel,
    unterzeile: BODEN.unterzeile,
    satz: hatAngaben ? "" : weissflaeche ? BODEN.weissflaeche : BODEN.keineAngabe,
    bodenart: art ? { name: art.name, satz: gross(satzVon(art, hier)) } : null,
    zeilen,
    nebenan,
    // Wie grob die Karte ist, steht überall dabei, wo sie etwas sagt.
    grenzen: hatAngaben || nebenan ? BODEN.grenzen : "",
    mehr: [hatAngaben || nebenan ? BODEN.alter : "", BODEN.naehrstoffe, BODEN.altlasten].filter(Boolean),
    quelleKurz: quelleKurz(abgerufen),
    quelleLang: quelleLang(abgerufen, dienst),
  };
}

// Ist der Boden die meiste Zeit feucht bis nass (e: aus einordnen)? Dann gelten
// die Sätze ohne Austrocknen und Gießen – sonst stünde „Öfter gießen“ neben „ein
// feuchter bis nasser Boden“.
const istNass = ({ grundwasser, staunaesse, feuchte }) =>
  ["1", "2", "2A"].includes(grundwasser) || staunaesse === "stark" || ["feucht", "nass", "staunass"].includes(feuchte);
const satzVon = ({ satz, satzNass }, e) => (istNass(e) && satzNass) || satz;

// Die Zeilen der Karte – in fester Folge; was Grünriss nicht kennt, wörtlich.
function bodenZeilen(auskunft, e) {
  const zeilen = [];
  const dazu = (feld, kurz, satz) => zeilen.push({ feld, name: BODEN.zeilen[feld], kurz, satz });
  if (e.wasserStufe) dazu("wasser", ...wasserTexte(auskunft, e));
  if (e.grundwasser) dazu("grundwasser", BODEN.grundwasser[e.grundwasser].kurz, BODEN.grundwasser[e.grundwasser].satz);
  if (e.staunaesse) dazu("staunaesse", BODEN.staunaesse[e.staunaesse].kurz, BODEN.staunaesse[e.staunaesse].satz);
  if (e.feuchte) {
    const { kurz, satz, satzGrundwasser } = BODEN.feuchte[e.feuchte];
    const vomGrundwasser = ["1", "2", "2A", "3"].includes(e.grundwasser);
    dazu("feuchte", kurz, (vomGrundwasser && satzGrundwasser) || satz);
  }
  if (e.versickerung) {
    const { kurz, satz } = BODEN.versickerung[e.versickerung.klasse];
    dazu("versickerung", kurz, typeof satz === "function" ? satz(BODEN.versickerungGrund[e.versickerung.grund]) : satz);
  }
  for (const [feld, wert] of e.unbekannt) dazu(feld, "", BODEN.woertlich + gekuerzt(wert));
  return zeilen;
}

// Wasser: „mittel – etwa 110 Liter je m² bis 90 cm Tiefe“ und der Satz dazu.
// Dass Rasen und Gemüse nur an einen Teil davon kommen, stimmt nur, wenn der
// Wurzelraum tiefer ist, als sie wurzeln.
function wasserTexte({ nfk, wurzelraumDm }, e) {
  const { kurz } = BODEN.wasser[e.wasserStufe];
  const satz = satzVon(BODEN.wasser[e.wasserStufe], e);
  const mm = nfk && nfk.mm; // 1 mm = 1 Liter je m²
  if (!(mm > 0)) return [kurz, satz];
  const liter = mm < 10 ? Math.round(mm) : Math.round(mm / 10) * 10;
  const cm = wurzelraumDm > 0 ? Math.round(wurzelraumDm * 10) : 0;
  const saetze = [satz, `${cm ? `Bis in ${cm} cm Tiefe` : "Im Wurzelraum"} kann der Boden etwa ${liter} Liter Wasser je Quadratmeter für die Pflanzen halten.`];
  if (cm > 60) saetze.push("Rasen wurzelt meist nur 10 bis 20 cm tief, Gemüse 30 bis 60 cm – sie erreichen nur einen Teil davon.");
  else if (cm > 20) saetze.push("Rasen wurzelt meist nur 10 bis 20 cm tief – er erreicht nur einen Teil davon.");
  return [`${kurz} – etwa ${liter} Liter je m²${cm ? ` bis ${cm} cm Tiefe` : ""}`, saetze.join(" ")];
}

// Eine unbekannte Angabe der Karte: eine Zeile, höchstens 80 Zeichen.
function gekuerzt(wert) {
  const text = String(wert).replace(/\s+/g, " ").trim();
  return text.length <= STANDARD.woertlichMax ? text : text.slice(0, STANDARD.woertlichMax - 1).trimEnd() + "…";
}

// Was 75 m weiter liegt. Die Karte ist nur auf 25 bis 50 m genau – der Boden
// nebenan kann also auch der im Garten sein (T3).
//   „In der Nähe (etwa 75 m) liegt auch: Lehm – hält Wasser und …“
//   „In der Nähe (etwa 75 m) liegen auch: Lehm und Moorboden.“
//   „In der Nähe (etwa 75 m) liegt auch: lehmiger Sand mit höherem
//   Grundwasser.“ – dieselbe Bodenart, nur nasser
//   „In der Nähe (etwa 75 m) liegt auch: „kiesiger Sand“.“ – wörtlich, was
//   Grünriss nicht kennt
// Unterscheidet sich nebenan nichts, was Grünriss nennt: "". Hat die Karte im
// Garten selbst keine Angaben (hatAngaben: false), fehlt das „auch“. Eine
// Weißfläche nebenan ist nicht kartiert – was dort in der Antwort steht, sagt
// nichts über den Boden.
function nebenanText(hier, andere, hatAngaben) {
  const funde = new Map(); // Text → Eintrag, wenn es dazu einen ganzen Satz gibt (jeder Text einmal)
  for (const auskunft of andere) {
    const dort = einordnen(auskunft);
    if (dort.weissflaeche) continue;
    if (!dort.bodenartGruppe) {
      const woertlich = unbekannteBodenart(dort);
      if (woertlich && woertlich !== unbekannteBodenart(hier)) funde.set(`„${woertlich}“`, null);
      continue;
    }
    const { kurz } = BODEN.bodenart[dort.bodenartGruppe];
    if (dort.bodenartGruppe !== hier.bodenartGruppe) {
      funde.set(kurz, dort);
      continue;
    }
    const mit = [
      vergleich(GRUNDWASSER_TIEFER, dort.grundwasser, hier.grundwasser, "höherem Grundwasser", "tieferem Grundwasser"),
      vergleich(STAUNAESSE_WENIGER, dort.staunaesse, hier.staunaesse, "mehr Staunässe", "weniger Staunässe"),
    ].filter(Boolean);
    if (mit.length) funde.set(`${kurz} mit ${mit.join(" und ")}`, null);
  }
  if (!funde.size) return "";
  const [[text, dort]] = funde;
  const vorn = `In der Nähe (etwa ${BODEN_STANDARD.nachbarAbstandM} m) ${funde.size > 1 ? "liegen" : "liegt"}${hatAngaben ? " auch" : ""}: `;
  if (funde.size > 1) return `${vorn}${aufzaehlung([...funde.keys()])}.`;
  if (!dort) return `${vorn}${text}.`;
  const art = BODEN.bodenart[dort.bodenartGruppe];
  return `${vorn}${art.name} – ${satzVon(art, dort)}`;
}
// Die Bodenart in den Worten der Karte, wenn Grünriss sie nicht kennt – sonst "".
const unbekannteBodenart = (e) => gekuerzt((e.unbekannt.find(([feld]) => feld === "bodenart") || ["", ""])[1]);

// Von nass nach trocken – so lässt sich vergleichen, wo mehr Wasser steht.
// (Grundwasser 0 und 5 heißen für den Garten dasselbe.)
const GRUNDWASSER_TIEFER = { 1: 1, 2: 2, "2A": 3, 3: 4, 4: 5, 5: 6, 0: 6 };
const STAUNAESSE_WENIGER = { stark: 1, mittel: 2, schwach: 3, keine: 4 };
const vergleich = (folge, dort, hier, nasser, trockener) =>
  !dort || !hier || folge[dort] === folge[hier] ? "" : folge[dort] < folge[hier] ? nasser : trockener;

// -------------------------------------------------------------------------
// 11. Die Fingerprobe
// -------------------------------------------------------------------------
// Drei Schritte, vier Ergebnisse – vereinfacht nach der Anleitung der LfL
// Bayern (nach VDLUFA). „gruppe“ passt zu BODEN.bodenart: So steht zu jedem
// Ergebnis auch der Satz, was es für den Garten heißt.
// Vor S9 zu prüfen: der Ablauf am Original (fingerprobe.pdf der LfL).
export const FINGERPROBE = {
  knopf: "Fingerprobe – so geht’s",
  schritte: [
    "Nimm eine walnussgroße Probe Erde. Feucht soll sie sein, nicht nass – ist sie trocken, knete ein paar Tropfen Wasser ein.",
    "Reibe sie zwischen Daumen und Zeigefinger: Knirscht es, oder fühlt es sich mehlig an?",
    "Rolle sie zwischen den Händen zu einer Wurst, so dick wie ein Bleistift: Hält die Wurst, oder zerfällt sie?",
  ],
  ergebnisse: [
    { gruppe: "sand", name: "Sand", merkmal: "Knirscht und rieselt, lässt sich nicht formen" },
    { gruppe: "schluff", name: "Schluff", merkmal: "Fühlt sich mehlig an und haftet in den Fingerrillen" },
    { gruppe: "lehm", name: "Lehm", merkmal: "Lässt sich zu einer bleistiftdicken Wurst rollen" },
    { gruppe: "ton", name: "Ton", merkmal: "Glänzt und klebt, lässt sich noch dünner rollen" },
  ],
  dazwischen: "Vieles liegt dazwischen: Lehmiger Sand etwa knirscht und hält ein wenig zusammen, zerfällt aber beim Rollen.",
  quelle: "Vereinfacht nach: Fingerprobe, LfL Bayern (VDLUFA)",
};

// -------------------------------------------------------------------------
// 12. Die längsten Texte – zum Ausmessen am kleinsten iPhone
// -------------------------------------------------------------------------
// Bevor die Planansicht ihre Karten aufbaut (S8), misst sie, wie viel Platz
// sie höchstens brauchen – wie der Editor mit LAENGSTE_TEXTE aus
// vorschlaege.js. Je Karte und je Stelle eine Liste; gemessen wird jeder Text
// einzeln, der breiteste gilt. Erzeugt mit denselben Funktionen wie oben, also
// immer passend.
function baueLaengsteTexte() {
  const S = STANDARD;
  const einmal = (texte) => [...new Set(texte)].filter(Boolean);
  const zeitraeume = Object.keys(S.zeitraeume);
  const stufen = S.stufen.map(({ name }) => name);
  // Ein Name mit 20 breiten Zeichen (mehr zeigt keine Karte), ein Stand in
  // jedem Monat, jede Verteilung der Sonne auf die drei Tageszeiten.
  const name = "Mammutbaum Wildwiese";
  const staende = MONATE.map((_, i) => `2024-${String(i + 1).padStart(2, "0")}-15`);
  const tageszeiten = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => ({ morgens: n & 1, mittags: n & 2, nachmittags: n & 4 }));
  const [halbNeun, garNicht] = [20.5 * 60, 0];

  // Karte „Stelle“: jede ganze Stundenzahl (auch „knapp“ und „kaum“), jede
  // Tageszeit, jede andere Lesart, jede Art von Objekt, jeder Stand
  const stelle = (mehr) => ({ stunden: 4, tageszeit: tageszeiten[7], letzteSonne: halbNeun, andere: null, unterKrone: true, ...mehr });
  const karten = [
    ...Array.from({ length: 32 }, (_, i) => stelleKarte(stelle({ stunden: i / 2 }))),
    ...tageszeiten.map((tageszeit) => stelleKarte(stelle({ tageszeit }))),
    ...zeitraeume.flatMap((zeitraum) => S.stufen.map(({ abH }) => stelleKarte(stelle({ stunden: abH + 1 }), { zeitraum }))),
    ...Object.keys(LESART).flatMap((zeitraum) => stufen.flatMap((stufe) => [7, 1].map((stunden) => stelleKarte(stelle({ stunden, andere: { zeitraum, stufe } }))))),
    ...["flaeche", "kreis", "linie"].map((art) => stelleKarte(stelle(), { objekt: { art, name } })),
    ...staende.map((stand) => stelleKarte(stelle(), { stand })),
  ];
  const ausKarten = (feld) => einmal(karten.map((karte) => karte[feld]));

  // Steckbrief: eine Stufe mit Spanne, mehrere Stufen, eine Zahl mit mehreren
  // Stufen – je mit anderer Lesart; alle Hinweise
  const teils = Object.fromEntries(stufen.map((stufe) => [stufe, 1 / stufen.length]));
  const flaechen = [
    { mittel: 0.5, unten: 0.2, oben: 2.7, stufe: "schattig" },
    { mittel: 4, unten: 2.7, oben: 5.7, stufe: "halbschattig" },
    { mittel: 4, unten: 2.7, oben: 5.7, stufe: null, anteile: teils },
    { mittel: 3, unten: 2.8, oben: 3.2, stufe: null, anteile: teils },
  ].flatMap((flaeche) => stufen.map((stufe) => ({ ...flaeche, andere: { zeitraum: "sommer", stufe } })));
  const zeitraum = S.zeitraumBeimOeffnen;
  const rasen = { art: "flaeche", typ: "rasen" };
  const beet = { art: "flaeche", typ: "beet" };
  const hinweise = [
    STECKBRIEF.neuerBaum,
    ...[...BRUECHE.map(([bruch]) => bruch), 0.9, 1].flatMap((anteilUnterH) => objektHinweise({ anteilUnterH }, rasen, { zeitraum })),
    ...objektHinweise({ stufe: stufen[0], mittel: S.fruchtgemueseAbH }, beet, { zeitraum }),
    ...[[], [name], [name, name]].flatMap((baeume) => objektHinweise({ anteilUnterKrone: 0.5 }, beet, { zeitraum, baeume })),
  ];
  // (Der längste Satz zum Jahr – „von April bis Juni und im September und
  // Oktober sonnig, im März und August halbschattig, im Juli schattig“.)
  const jahr = [1, 0, 0, 0, 2, 1, 0, 0].map((i, monat) => ({ monat: monat + 3, stufe: stufen[i] }));

  // Boden: je Klasse der Karte eine Auskunft – so kommt jeder Satz und jeder
  // Name einer Zeile einmal vor. „breit“: eine Angabe, die Grünriss nicht
  // kennt, so lang es geht.
  const breit = "M".repeat(S.woertlichMax);
  const auskuenfte = [
    ...["Ss", "Sl3", "Uu", "Ls3", "Tt", "Hn"].map((kuerzel) => ({ einheit: kuerzel, bodenart: { kuerzel } })),
    ...[20, 100, 200].map((mm) => ({ nfk: { mm }, wurzelraumDm: 11 })),
    ...["0", "1", "2", "2A", "3", "4", "5"].map((stufe) => ({ grundwasser: { stufe }, staunaesse: { stufe } })),
    ...["trocken", "frisch", "wechselfeucht", "staunass", "feucht", "nass"].map((feuchte) => ({ feuchte })),
    { feuchte: "feucht", grundwasser: { stufe: "1" } },
    ...["geeignet", "bedingt geeignet", "ungeeignet"].map((klasse) => ({ versickerung: { klasse } })),
    ...["Grundwasser", "Staunässe", "Festgestein", "gering durchlässig", breit].map((grund) => ({ versickerung: { klasse: "ungeeignet", grund } })),
    { bodenart: { text: breit }, grabbarkeit: breit, verdichtung: breit, schutzwuerdig: breit },
    { weissflaeche: true },
    null,
  ];
  const mitte = auskuenfte[0];
  const bodenKarten = [
    ...auskuenfte.map((auskunft) => ({ mitte: auskunft, andere: [] })),
    ...auskuenfte.slice(1, 6).map((nebenan) => ({ mitte, andere: [nebenan] })),
    { mitte, andere: auskuenfte.slice(1, 6) },
    { mitte, andere: [{ bodenart: { text: breit } }] },
  ].map((ergebnis) => bodenKarte({ ...ergebnis, abgerufen: "2026-12-25" }, { dienst: "https://www.wms.nrw.de/gd/bk050" }));

  return {
    menue: einmal([
      ...Object.values(THEMEN).map((thema) => knopfText(thema.name)),
      ...Object.values(ZEITRAEUME).flatMap((z) => [knopfText(z.name), z.monate]),
      ...S.uhrzeiten.flatMap((stunde) => [knopfText(UHRZEITEN.knopf(stunde)), UHRZEITEN.menue(stunde), UHRZEITEN.menue(stunde, { monat: 3, ersatz: true })]),
    ]),
    // (469 m × 469 m, das größte Grundstück, sind 219.961 m².)
    kopf: ["sonne", "boden"].map((thema) => kopfZeile(thema, GROESSTE_SEITE_M ** 2)),
    stelle: {
      titel: ausKarten("titel"),
      zeile: ausKarten("zeile"),
      andere: ausKarten("andereLang"),
      tageszeit: ausKarten("tageszeit"),
      abend: ausKarten("abend"),
      krone: ausKarten("krone"),
      liegtIn: ausKarten("liegtIn"),
      fuss: ausKarten("fuss"),
    },
    steckbrief: {
      sonne: einmal(flaechen.flatMap((flaeche) => zeitraeume.map((z) => sonneText(flaeche, z)))),
      jahr: [bandSatz(jahr)],
      tageszeit: einmal(tageszeiten.flatMap((tageszeit) => [halbNeun, garNicht].map((letzteSonne) => tageszeitZeile({ mittel: 4, tageszeit, letzteSonne })))),
      hinweise: einmal(hinweise),
    },
    legende: einmal([
      ...stufenZeilen(),
      ...zeitraeume.flatMap((z) => legendeSaetze({ zeitraum: z })),
      ...staende.flatMap((stand, i) => legendeSaetze({ stand, hinweise: i < 4 || i > 9 ? ["ohne-laub"] : [] })),
      ...legendeSaetze({ hinweise: ["grob", { art: "hoehen-luecke", imGarten: true }, "ohne-gebaeude", "gebaeude-unvollstaendig", "neue-pflanzen", "rand-gekuerzt", "zaeune", { art: "ohne-hoehe", name, hoehe: S.angenommeneHoeheM.sonst }], rand: 59 }),
      ...legendeSaetze({ hinweise: Array(10).fill({ art: "ohne-hoehe" }) }),
    ]),
    laden: [LADEN.hoehen, LADEN.gebaeude, LADEN.sonne(1, 1), LADEN.boden],
    fehler: einmal([...Object.values(FEHLER.sonne), ...Object.values(FEHLER.boden)]),
    boden: einmal([
      ...bodenKarten.flatMap((karte) => [
        `${karte.titel} ${karte.unterzeile}`,
        karte.satz,
        ...(karte.bodenart ? [karte.bodenart.name, karte.bodenart.satz] : []),
        ...karte.zeilen.flatMap((zeile) => [zeile.name, zeile.kurz, zeile.satz]),
        karte.nebenan,
        karte.grenzen,
        ...karte.mehr,
        karte.quelleKurz,
        karte.quelleLang,
      ]),
      ...Object.values(BODEN.ohneKarte),
      ...[BODEN.graben, BODEN.verdichtung, BODEN.schutzwuerdig].flatMap((tabelle) => Object.values(tabelle)),
    ]),
    fingerprobe: [FINGERPROBE.knopf, ...FINGERPROBE.schritte, ...FINGERPROBE.ergebnisse.map(({ merkmal, name: boden }) => `${merkmal}: ${boden}`), FINGERPROBE.dazwischen, FINGERPROBE.quelle],
  };
}
export const LAENGSTE_TEXTE = baueLaengsteTexte();
