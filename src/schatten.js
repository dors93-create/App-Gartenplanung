// =========================================================================
// Grünriss – Schatten: Welche Stelle hat wann Sonne? (Schritt 5)
// -------------------------------------------------------------------------
// Für einen Sonnenstand (sonne.js) sagt diese Datei je Stelle des Gartens,
// ob sie Sonne hat – und über viele Sonnenstände, wie viele Minuten am Tag.
// Die Karte dazu (Raster) baut sonnenkarte.js aus dem Höhenmodell, den
// Gebäuden des Katasters und dem Plan.
//
// Das Raster: Zellen von 0,5 m × 0,5 m, je Zelle eine Höhe über dem Boden.
// Zwei Arten von Hindernissen:
//   massiv   Häuser, Mauern, Hecken, Sträucher: dicht bis zum Boden, kein
//            Licht kommt durch.
//   Krone    Baumkronen: Darunter ist Luft (der Stammraum), und durch die
//            Krone selbst kommt ein wenig Licht („tau“: 3 % mit Laub, die
//            Hälfte ohne).
// Ein „Ziel“ ist eine Zelle, für die wir die Sonne wissen wollen. Ihr
// Zielpunkt liegt 0,1 m über dem Boden – auf einem Beet oder einer Hecke 0,1
// m über deren Oberkante.
//
// So wird gerechnet
//   Naheliegend wäre: von jedem Ziel ein Strahl zur Sonne, Stück für Stück,
//   und nachsehen, ob er anstößt. Das ist genau (die Tests rechnen so zum
//   Vergleich), aber langsam: Jeder Strahl prüft dieselben Häuser und Bäume
//   noch einmal.
//   Schneller geht es andersherum – mit dem Licht. Wir legen viele parallele
//   Linien über das Raster, alle in Richtung der Sonnenstrahlen, und gehen
//   jede einmal entlang: von der Sonnenseite weg, Zelle für Zelle. Unterwegs
//   merken wir uns nur, wie hoch der Schatten gerade reicht:
//
//      Sonne  \
//              \  ┌────┐
//               \ │Haus│·.
//                \│    │  ·.   ← Schattenkante: sinkt mit jedem Schritt
//      ───────────┴────┴─────·───────  Boden
//                             └ ab hier wieder Sonne
//
//   Mit jedem Schritt sinkt die Schattenkante um denselben Betrag („fall“ –
//   bei hoher Sonne viel, bei tiefer Sonne wenig). Steht an der nächsten
//   Zelle etwas Höheres, beginnt die Kante dort neu. Ein Zielpunkt unter der
//   Kante liegt im Schatten.
//   Jede Zelle liegt auf genau einer Linie; darum reicht eine Fahrt je Linie
//   für alle Ziele auf ihr. (Im Bauplan heißt das Verfahren „B2
//   nachgeschärft“, Festlegung F.)
//
//   Kronen haben eine Unterkante, darum passt eine einzige Schattenkante für
//   sie nicht: Dicht hinter dem Stamm scheint tiefe Sonne unter der Krone
//   durch. Eine Krone wirft ihren Schatten nur in ein „Fenster“:
//
//      Sonne  \  \
//              \( Krone )
//               \  │ \   ·.
//                \ │  \     ·.
//      ────────────┴───[######]──────  Boden
//                      Fenster: hier ist der Schatten der Krone
//
//   Wir zählen je Linie mit, in wie vielen Fenstern der Boden gerade liegt.
//
//   Dazu drei Feinheiten, im Code mit K1 bis K3 bezeichnet (jede einzeln
//   gemessen, Bauplan 8.8 und 9.2):
//     K1  höhere Ziele – auf einem Beet, einer Hecke – liegen anders in den
//         Fenstern der Kronen als der Boden
//     K2  ein Hindernis zählt ab seiner Kante, nicht ab der Mitte seiner Zelle
//     K3  eine schmale, schräg stehende Mauer ist dicht, auch wo sich ihre
//         Zellen nur an den Ecken berühren
//
// Wie genau das ist, prüft tests/schatten.test.mjs gegen den Strahl je Ziel:
// in Siedlungsgärten im Mittel rund 5 bis 8, an echten Höhen rund 10 Minuten
// Unterschied am Tag (Bauplan 4.3 und 9.2).
//
// Diese Datei rechnet nur mit Zahlen und Zahlenreihen (Typed Arrays) – kein
// Bildschirm, keine Karte. So läuft sie auch im Web Worker
// (sonnenrechner.js), ohne dass die Seite dabei hängt.
//
// Das Raster { … } im Einzelnen (Zelle (x, y) hat die Nummer
// y · spalten + x; Zeile 0 liegt im Norden, Spalte 0 im Westen):
//   spalten, zeilen   Größe in Zellen
//   zelle             Kantenlänge einer Zelle in Metern (0,5)
//   h                 Float32Array: Oberkante über dem Boden in m
//   unten             Float32Array: Unterkante der Krone in m (sonst 0)
//   krone             Uint8Array: 1 = Krone, 0 = massiv oder Boden
//   zielZ             Float32Array: Höhe des Zielpunkts über dem Boden in m
//   zielZmax          der höchste Zielpunkt eines Ziels in m
//   ziele             Int32Array: die Nummern der Ziel-Zellen, aufsteigend
//   box               { x0, x1, y0, y1 }: das Rechteck um alle Ziele (Spalten
//                     und Zeilen, beide Ränder gehören dazu)
// =========================================================================

import { STANDARD } from "./sonne.js";

const RAD = Math.PI / 180;

// Für einen Zielpunkt in dieser Höhe (m) gelten die Schattenfenster der
// Kronen – die meisten Ziele liegen genau so hoch (0,1 m über dem Boden).
// Für höhere Ziele werden die Fenster verschoben (siehe „voraus“ unten).
const FENSTER_FUER_M = 0.1;

// -------------------------------------------------------------------------
// 1. Ein Sonnenstand
// -------------------------------------------------------------------------
// Wie viel Licht hat jedes Ziel bei diesem Sonnenstand?
//   raster   siehe oben
//   stand    { azimutGitter, hoehe } in Grad (aus sonne.js, hoehe über 0)
//   tau      wie viel Licht durch eine Krone kommt (0 bis 1)
// optionen (nur, damit viele Sonnenstände nacheinander schnell gehen):
//   licht      Float32Array, je Zelle des Rasters ein Wert – wird benutzt und
//              zurückgegeben, statt eine neue anzulegen
//   hoechste   die größte Höhe im Raster (hoechsteHoehe), sonst wird sie
//              gesucht
// Rückgabe: Float32Array mit einem Wert je Zelle: 1 = Sonne, tau = Schatten
// einer Krone, 0 = Schatten. Lesen darf man nur die Ziele: Was in anderen
// Zellen steht, hat keine Bedeutung (oft noch das Licht von vorher).
export function lichtFuerStand(raster, stand, tau, { licht, hoechste } = {}) {
  const { spalten, zeilen, zelle, h, unten, krone, zielZ, zielZmax, box } = raster;
  if (!licht) licht = new Float32Array(spalten * zeilen);
  if (!raster.ziele.length) return licht;
  if (hoechste === undefined) hoechste = hoechsteHoehe(raster);

  // Richtung zur Sonne: nach Osten (Spalten wachsen nach Osten) und nach
  // Süden (Zeilen wachsen nach Süden).
  const nachOsten = Math.sin(stand.azimutGitter * RAD);
  const nachSueden = -Math.cos(stand.azimutGitter * RAD);

  // Die Linien gehen „längs“ in ganzen Zellen – entlang der Achse, in die die
  // Sonne stärker zeigt – und rücken dabei „quer“ um höchstens eine Zelle je
  // Schritt. Beide Achsen werden gleich behandelt; nur diese paar Zahlen
  // unterscheiden sich:
  const laengsOstWest = Math.abs(nachOsten) >= Math.abs(nachSueden);
  const [laengsZellen, laengsSprung, zurSonneLaengs] = laengsOstWest ? [spalten, 1, nachOsten] : [zeilen, spalten, nachSueden];
  const [querZellen, querSprung, zurSonneQuer] = laengsOstWest ? [zeilen, spalten, nachSueden] : [spalten, 1, nachOsten];
  const [laengsVon, laengsBis, querVon, querBis] = laengsOstWest ? [box.x0, box.x1, box.y0, box.y1] : [box.y0, box.y1, box.x0, box.x1];

  // Schritt 0 liegt am Rand auf der Sonnenseite, von dort geht es weg von ihr.
  const start = zurSonneLaengs > 0 ? laengsZellen - 1 : 0;
  const richtung = zurSonneLaengs > 0 ? -1 : 1;
  const querJeSchritt = -zurSonneQuer / Math.abs(zurSonneLaengs);

  // So weit sinkt die Schattenkante je Schritt (m).
  const fall = zelle * Math.hypot(1, querJeSchritt) * Math.tan(stand.hoehe * RAD);
  const schritteJeMeter = 1 / fall;

  // Alle Linien laufen gleich, nur seitlich versetzt. Darum einmal für alle:
  //   quer     um so viele Zellen ist die Linie nach s Schritten quer gerückt
  //   sprung   um so viel ändert sich damit die Nummer der Zelle
  //   rueckt   so viel davon kommt daher, dass die Linie in genau diesem
  //            Schritt quer rückt (0, wenn sie geradeaus geht)
  const quer = new Int32Array(laengsZellen);
  const sprung = new Int32Array(laengsZellen);
  const rueckt = new Int32Array(laengsZellen);
  for (let s = 0; s < laengsZellen; s++) {
    quer[s] = Math.round(s * querJeSchritt);
    sprung[s] = (start + s * richtung) * laengsSprung + quer[s] * querSprung;
    rueckt[s] = s > 0 ? (quer[s] - quer[s - 1]) * querSprung : 0;
  }

  // Die Schritte, in denen eine Linie das Rechteck der Ziele längs kreuzt –
  // und die Linien, die es überhaupt berühren. Alle anderen fallen weg: Ihr
  // Schatten trifft kein Ziel.
  const [ersterSchritt, letzterSchritt] = [(laengsVon - start) * richtung, (laengsBis - start) * richtung].sort((a, b) => a - b);
  const [querMin, querMax] = [quer[ersterSchritt], quer[letzterSchritt]].sort((a, b) => a - b);

  // Weiter weg als so viele Schritte kann kein Hindernis mehr Schatten bis zu
  // einem Ziel werfen – auch das höchste nicht. Bei hoher Sonne spart das den
  // größten Teil des Wegs. (Nie unter 0: Auf einer leeren Wiese ist der
  // höchste Punkt niedriger als die Ziele.)
  const reichweite = Math.max(0, Math.floor((hoechste - FENSTER_FUER_M) * schritteJeMeter + 0.5));
  // Der höchste Zielpunkt (einen Hauch darüber: Die Zahlenreihen runden) –
  // und so viele Schritte schaut er bei den Fenstern voraus.
  const hoechstesZiel = zielZmax + 0.001;
  const maxVoraus = Math.ceil((hoechstesZiel - FENSTER_FUER_M) * schritteJeMeter) + 1;
  // Zählt je Schritt: Wie viele Fenster beginnen hier (+1), wie viele waren
  // im Schritt davor zu Ende (−1)?
  const fenster = new Int32Array(laengsZellen + maxVoraus + 1);

  for (let linie = querVon - querMax; linie <= querBis - querMin; linie++) {
    // Wo betritt und verlässt die Linie das Rechteck der Ziele (s0 … s1)?
    let s0 = ersterSchritt, s1 = letzterSchritt;
    while (linie + quer[s0] < querVon || linie + quer[s0] > querBis) s0++;
    while (linie + quer[s1] < querVon || linie + quer[s1] > querBis) s1--;
    // Von wo an kann ein Hindernis bis dorthin wirken? (Nicht vor dem Rand
    // des Rasters.)
    let sVon = Math.max(0, s0 - reichweite);
    while (linie + quer[sVon] < 0 || linie + quer[sVon] >= querZellen) sVon++;

    const ende = s1 + maxVoraus; // weiter hinten fragt niemand nach Fenstern
    fenster.fill(0, s0, ende + 1);
    let kante = -Infinity; // so hoch (m) reicht der Schatten der massiven Hindernisse hier
    let imFenster = 0; //     in so vielen Kronen-Fenstern liegt der Boden hier

    for (let s = sVon; s <= s1; s++) {
      const q = linie * querSprung + sprung[s]; // Nummer der Zelle
      kante -= fall;

      // Rückt die Linie hier quer um eine Zelle, schlüpft sie zwischen zwei
      // Zellen durch, die sich nur über Eck berühren. Sind beide massiv – eine
      // schmale Mauer, die schräg zum Raster steht –, ist dort trotzdem dicht
      // (K3). Die Ecke liegt einen halben Schritt vor dieser Zelle.
      if (rueckt[s] && s > sVon) {
        const eine = q - rueckt[s], andere = q - richtung * laengsSprung;
        if (!krone[eine] && !krone[andere]) kante = Math.max(kante, Math.min(h[eine], h[andere]) - fall / 2);
      }

      if (krone[q]) {
        // Eine Krone: Ihr Schatten beginnt, wo der Strahl an ihrer Unterkante
        // vorbeigeht, und endet, wo er über ihre Oberkante geht. Der Strahl
        // braucht die Krone nur zu streifen; darum reicht das Fenster auf
        // beiden Seiten einen halben Schritt weiter (K2, wie unten).
        const von = Math.max(s0, s, s + Math.ceil((unten[q] - FENSTER_FUER_M) * schritteJeMeter - 0.5));
        const bis = s + Math.floor((h[q] - FENSTER_FUER_M) * schritteJeMeter + 0.5);
        if (von <= bis && von <= ende) {
          fenster[von]++;
          if (bis < ende) fenster[bis + 1]--;
        }
      }

      if (s >= s0) {
        imFenster += fenster[s];
        const z = zielZ[q];
        // (Was höher liegt als jedes Ziel, etwa ein Dach, ist selbst keins.)
        if (z <= hoechstesZiel) {
          // Ein höherer Zielpunkt (auf einem Beet, einer Hecke): Der Strahl
          // durch ihn träfe den Boden erst ein paar Schritte weiter hinten –
          // dort lesen wir die Fenster ab (K1). Eingetragen sind bis hierher
          // nur Kronen vor ihm, zur Sonne hin; andere zählen also nicht mit.
          let zahl = imFenster;
          const voraus = s + Math.round((z - FENSTER_FUER_M) * schritteJeMeter);
          for (let v = s + 1; v <= voraus; v++) zahl += fenster[v];
          licht[q] = kante > z ? 0 : zahl > 0 ? tau : 1;
        }
      }

      // Ein massives Hindernis (auch der Boden selbst): Ragt es über die
      // Schattenkante, beginnt sie hier neu. Der Strahl stößt schon an der
      // Kante der Zelle an, die dem Ziel am nächsten ist – einen halben
      // Schritt vor ihrer Mitte; darum die halbe Stufe mehr (K2). Ohne sie
      // wären alle Schatten eine halbe Zelle zu kurz.
      if (!krone[q]) kante = Math.max(kante, h[q] + fall / 2);
    }
  }
  return licht;
}

// Die größte Höhe im Raster (m).
export function hoechsteHoehe({ h }) {
  let hoechste = 0;
  for (let k = 0; k < h.length; k++) if (h[k] > hoechste) hoechste = h[k];
  return hoechste;
}

// Dasselbe für „Schatten um … Uhr“ (Frage F5): ein Sonnenstand, das Licht nur
// für die Ziele, in ihrer Reihenfolge – als Uint8Array von 0 (Schatten) bis
// 255 (Sonne). Das geht so schnell, dass die Seite es selbst rechnet.
export function lichtZurZeit(raster, stand, tau) {
  const licht = lichtFuerStand(raster, stand, tau);
  const { ziele } = raster;
  const aus = new Uint8Array(ziele.length);
  for (let i = 0; i < ziele.length; i++) aus[i] = Math.round(licht[ziele[i]] * 255);
  return aus;
}

// -------------------------------------------------------------------------
// 2. Viele Sonnenstände: Minuten Sonne je Monat
// -------------------------------------------------------------------------
// Rechnet alle Stichtage durch und zählt für jedes Ziel zusammen, wie viele
// Minuten am Tag es direkte Sonne hat. Licht durch eine Krone zählt mit
// seinem Anteil (Festlegung J): 60 Minuten unter einer kahlen Krone sind 30.
//   tage    die Stichtage, je { monat, tag, gewicht, tau, staende }:
//           gewicht = Anteil am Monat (stichtage in sonne.js), tau = Licht
//           durch eine Krone an diesem Tag (tauAm), staende = die
//           Sonnenstände (staendeDesTages)
//   melde   (freiwillig) wird nach jedem Stichtag gerufen: melde(fertig, von)
//           – für „Sonne wird berechnet … 40 %“
// Rückgabe – nz ist die Zahl der Ziele; das Ziel i im m-ten Monat der Liste
// „monate“ steht an der Stelle m · nz + i:
//   monate        die Monate, z. B. [3, 4, 5, 6, 7, 8, 9, 10]
//   minuten       Uint16Array: Minuten Sonne an einem Tag dieses Monats
//                 (Mittel seiner Stichtage)
//   morgens       Uint16Array: davon morgens (bis 11 Uhr) …
//   mittags       … und mittags (11 bis 15 Uhr). Der Rest ist nachmittags:
//                 minuten − morgens − mittags, nie unter 0
//   letzteSonne   Uint16Array, je Ziel ein Wert: Bis wann scheint die Sonne
//                 im Sommer (Juni und Juli) dorthin? Als Minute des Tages
//                 (1200 = 20 Uhr) – oder 0, wenn dort ab 15 Uhr meist keine
//                 direkte Sonne mehr ist
//   unterKrone    Uint8Array, je Ziel: 1 = unter einer Baumkrone
export function rechneTage(raster, tage, { melde } = {}) {
  const rechnung = rechneInHaeppchen(raster, tage);
  let gemeldet = 0;
  for (;;) {
    const { done: fertig, value } = rechnung.next();
    const erledigt = fertig ? tage.length : value;
    if (melde && erledigt > gemeldet) melde((gemeldet = erledigt), tage.length);
    if (fertig) return value;
  }
}

// Dieselbe Rechnung zum Anhalten – für den Fall, dass kein Web Worker läuft
// und die Seite selbst rechnen muss (Festlegung N): Sie rechnet ein Häppchen,
// lässt den Bildschirm kurz zu Wort kommen und rechnet weiter.
// „function*“ ist eine Funktion mit Haltestellen: Bei jedem „yield“ – hier
// vor jedem Sonnenstand – hält sie an, bis jemand next() ruft. next() liefert
// { value: wie viele Stichtage fertig sind, done: false } und ganz am Ende
// { value: das Ergebnis (wie bei rechneTage), done: true }.
export function* rechneInHaeppchen(raster, tage) {
  const { ziele } = raster;
  const nz = ziele.length;
  const monate = [...new Set(tage.map((t) => t.monat))];
  const minuten = new Uint16Array(monate.length * nz);
  const morgens = new Uint16Array(monate.length * nz);
  const mittags = new Uint16Array(monate.length * nz);

  const licht = new Float32Array(raster.spalten * raster.zeilen);
  const hoechste = hoechsteHoehe(raster);
  // Minuten im laufenden Monat, getrennt nach morgens, mittags, nachmittags
  const summen = [new Float32Array(nz), new Float32Array(nz), new Float32Array(nz)];
  const abend = neueAbendsonne(nz);

  let erledigt = 0;
  for (const [m, monat] of monate.entries()) {
    for (const summe of summen) summe.fill(0);
    const imSommer = STANDARD.abendMonate.includes(monat);
    for (const tag of tage.filter((t) => t.monat === monat)) {
      for (const stand of tag.staende) {
        yield erledigt;
        lichtFuerStand(raster, stand, tag.tau, { licht, hoechste });
        zaehleDazu(summen[stand.abschnitt], licht, ziele, stand.dauerH * 60 * tag.gewicht);
        if (imSommer && stand.abschnitt === 2) abend.merke(licht, ziele, stand);
      }
      if (imSommer) abend.tagZuEnde();
      erledigt++;
    }
    rundeMonat(summen, m * nz, { minuten, morgens, mittags });
  }

  const unterKrone = new Uint8Array(nz);
  for (let i = 0; i < nz; i++) unterKrone[i] = raster.krone[ziele[i]];
  return { monate, minuten, morgens, mittags, letzteSonne: abend.mittel(), unterKrone };
}

// Zählt zu jedem Ziel die Minuten dieses Sonnenstands dazu.
function zaehleDazu(summe, licht, ziele, minuten) {
  for (let i = 0; i < ziele.length; i++) summe[i] += licht[ziele[i]] * minuten;
}

// Ein Monat ist durchgerechnet: auf ganze Minuten runden und eintragen (ab
// der Stelle „ab“). Gerundet wird der Stand um 11 Uhr, um 15 Uhr und am Ende
// des Tages; „mittags“ ist der Unterschied der ersten beiden. So geht die
// Rechnung immer auf: Was für den Nachmittag übrig bleibt, ist nie negativ.
function rundeMonat([frueh, mitte, spaet], ab, { minuten, morgens, mittags }) {
  for (let i = 0; i < frueh.length; i++) {
    const um11 = Math.round(frueh[i]);
    const um15 = Math.round(frueh[i] + mitte[i]);
    morgens[ab + i] = um11;
    mittags[ab + i] = um15 - um11;
    minuten[ab + i] = Math.round(frueh[i] + mitte[i] + spaet[i]);
  }
}

// „Im Sommer Sonne bis etwa … Uhr“ (Festlegung W): merkt sich je Stichtag im
// Juni und Juli, wann ein Ziel zuletzt direkte Sonne hatte – nicht durch eine
// Krone –, und mittelt am Ende.
function neueAbendsonne(nz) {
  const letzte = new Uint16Array(nz); // heute zuletzt Sonne (Minute des Tages, 0 = noch keine ab 15 Uhr)
  const summe = new Float32Array(nz); // zusammengezählt über die Tage mit Sonne …
  const mitSonne = new Uint8Array(nz); // … und wie viele das waren
  let stichtage = 0;
  return {
    // Ein Sonnenstand am Nachmittag: Wer Sonne hat, hat sie bis zum Ende
    // dieses Zeitstücks (der Stand gilt für seine Mitte).
    merke(licht, ziele, { minuteOrt, dauerH }) {
      const bis = minuteOrt + (dauerH * 60) / 2;
      for (let i = 0; i < nz; i++) if (licht[ziele[i]] === 1 && bis > letzte[i]) letzte[i] = bis;
    },
    tagZuEnde() {
      stichtage++;
      for (let i = 0; i < nz; i++) {
        if (!letzte[i]) continue;
        summe[i] += letzte[i];
        mitSonne[i]++;
      }
      letzte.fill(0);
    },
    // Das Mittel der Tage mit Nachmittagssonne – aber nur, wenn das
    // mindestens die Hälfte der Stichtage ist: Ein einziger Lichtblick
    // zwischen zwei Kronen ist noch keine Abendsonne.
    mittel() {
      const aus = new Uint16Array(nz);
      for (let i = 0; i < nz; i++) if (mitSonne[i] && 2 * mitSonne[i] >= stichtage) aus[i] = Math.round(summe[i] / mitSonne[i]);
      return aus;
    },
  };
}
