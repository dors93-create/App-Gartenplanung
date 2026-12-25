// =========================================================================
// Künstliche Gärten für die Tests der Sonnenkarte (Schritt 5)
// -------------------------------------------------------------------------
// Erfundene Grundstücke mit Häusern, Bäumen, Hecken und Mauern, bei denen
// wir genau wissen, was dort steht – die „Wahrheit“. Daraus entsteht alles,
// was die App bekommt: das Höhengitter (so, wie hoehen.js es liefert: nur die
// Oberkanten, auf die Stufen des Dienstes gerundet), die Umrisse der
// Gebäude, wie das Kataster sie nennt, und die Objekte im Plan.
//
//   eingabe(name, abwandlung)  → ein Fall mit allem, was dazugehört
//   rasterNachPlan(eingabe)    → das Raster für schatten.js daraus
//
// Die Fälle stehen unten in FAELLE (Bauplan 4.2). Jeder lässt sich
// abwandeln, damit kein Wert nur zufällig an einer Lage stimmt:
//   drehung        die ganze Szene gegen das Raster gedreht (Grad, gegen den
//                  Uhrzeigersinn um die Mitte des Grundstücks) – Häuser stehen
//                  selten genau in Nord-Süd-Richtung
//   breite, laenge der Ort (Grad); 50,4° ist die Eifel, 52,5° der Nordrand
//   stufen         "keine" (genaue Höhen), "fein" (wie der Dienst, Standard)
//                  oder "grob" (der Rückfall auf 10 Klassen)
//   proben         Aus wie vielen Punkten je Seite einer Zelle ihre Höhe
//                  gemittelt wird. 1 (Standard): Es zählt die Höhe genau in
//                  ihrer Mitte – so scharf ist kein echtes Höhenmodell. 3:
//                  das Mittel aus 3 × 3 Punkten; an jeder Kante steht dann
//                  eine Zelle mit einem Wert dazwischen.
//   weich          so viele Meter weichgezeichnet (Standard 0), wie beim
//                  Zusammenrechnen eines echten Höhenmodells
//   rand           Meter um das Grundstück (Standard 60)
//   ohneKataster   true: Das Kataster antwortet nicht (gebaeude = null)
//
// Szenen werden in Metern beschrieben: x nach Osten, y nach Norden, (0, 0)
// ist die Mitte des Grundstücks. Alles ist erfunden; nirgends steht eine
// Adresse.
// =========================================================================
import proj4 from "proj4";
import { rahmenUm, ZELLE_M } from "../src/hoehen.js";
import { TYPEN } from "../src/typen.js";
import { alsGitter, zufallsfolge } from "./kuenstlich.mjs";

proj4.defs("EPSG:25832", "+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs");
const umrechner = proj4("EPSG:4326", "EPSG:25832");
export const nachUtm = (p) => umrechner.forward([p[0], p[1]]);
export const nachLngLat = (p) => umrechner.inverse([p[0], p[1]]);

const RAD = Math.PI / 180;

// -------------------------------------------------------------------------
// 1. Bausteine einer Szene
// -------------------------------------------------------------------------
// Jeder Baustein ist ein Rechteck { x: [von, bis], y: [von, bis] } oder ein
// Kreis { mitte, r } und sagt, wie hoch er an einer Stelle ist.
//   art       haus, baum, hecke, mauer, beet, gewaechshaus
//   hoehe     (x, y) → Oberkante in m
//   unten     Unterkante der Krone in m (nur beim Baum: die wahre)
//   typ       Typ im Kataster bzw. im Plan (haus, garage, …)
//   kataster  Steht das Gebäude im Kataster?   (Standard beim Haus: ja)
//   imModell  Ist es im Höhenmodell zu sehen?  (nein: gebaut nach dem Flug)
//   imPlan    Ist es im Plan eingezeichnet?    (Standard: nein)
//   umriss    Umriss im Kataster, wenn das Dach darüber hinausragt

// Haus mit Satteldach (First Ost–West): außen die Traufe, in der Mitte der
// First. Mit „ueberstand“ ragt das Dach so viele Meter über den Umriss.
export function haus([x0, x1], [y0, y1], traufe, first, { ueberstand = 0, ...mehr } = {}) {
  const mitte = (y0 + y1) / 2, halb = (y1 - y0) / 2;
  const hoehe = (x, y) => first - ((first - traufe) * Math.abs(y - mitte)) / halb;
  const dach = { x: [x0 - ueberstand, x1 + ueberstand], y: [y0 - ueberstand, y1 + ueberstand] };
  return { art: "haus", typ: "haus", kataster: true, ...dach, umriss: { x: [x0, x1], y: [y0, y1] }, hoehe, ...mehr };
}
// Ein Block mit flachem Dach
export const quader = (x, y, h, mehr = {}) => ({ art: "haus", typ: "haus", kataster: true, x, y, hoehe: () => h, ...mehr });
// Dicht bis zum Boden und nicht im Kataster: Mauer, Hecke, Beet
const block = (art) => (x, y, h, mehr = {}) => ({ art, x, y, hoehe: () => h, ...mehr });
export const mauer = block("mauer"), hecke = block("hecke"), beet = block("beet");
// Laubbaum: Krone als Kuppel – in der Mitte H, am Rand gut die halbe Höhe
export const baum = (mitte, H, r, unten = 0.25 * H) => ({ art: "baum", mitte, r, unten, hoehe: (x, y) => H * (1 - 0.45 * (Math.hypot(x - mitte[0], y - mitte[1]) / r) ** 2) });
// Gewächshaus im Plan: Glas, 2,5 m hoch
export const gewaechshaus = (x, y, h = 2.5) => ({ art: "gewaechshaus", typ: "gewaechshaus", kataster: false, imPlan: true, x, y, hoehe: () => h });

// -------------------------------------------------------------------------
// 2. Die Siedlung der Recherche
// -------------------------------------------------------------------------
// Reihen von Einfamilienhäusern auf Grundstücken von 18 m × 35 m, dazwischen
// Straßen mit Bäumen; Garagen, Gartenhäuser, Hecken und Bäume nach einem
// festen Zufall (dieselbe Saat wie in der Recherche – so passen die Werte zu
// den dort gemessenen). Hier zählt y nach Süden, wie dort; „siedlung“ rechnet
// um. Die Unterkanten der Kronen (15 bis 40 % der Höhe) kommen aus einer
// eigenen Zufallsfolge.
const BLOCK_M = 82; // von einer Straße zur nächsten
let siedlungFertig = null;
function siedlungObjekte() {
  if (siedlungFertig) return siedlungFertig;
  let saat = 20271225;
  const zufall = () => ((saat = (saat * 1103515245 + 12345) % 2147483648) / 2147483648);
  const zwischen = (a, b) => a + (b - a) * zufall();
  const kronenAnsatz = zufallsfolge(5);
  const objekte = [];
  const baumBei = (mitte, H, r) => objekte.push({ art: "baum", mitte, H, r, unten: (0.15 + 0.25 * kronenAnsatz()) * H });
  for (let k = -2; k <= 2; k++) {
    const y0 = k * BLOCK_M;
    // Straßenbäume
    for (let x = -160; x <= 180; x += 15) if (zufall() < 0.5) baumBei([x + zwischen(-2, 2), y0 - 10.5], zwischen(12, 18), zwischen(4, 6));
    for (let p = -9; p <= 9; p++) {
      const x0 = p * 18;
      for (const nordreihe of [true, false]) {
        const zielGarten = k === 0 && p === 0;
        const py0 = nordreihe ? y0 : y0 + 35; // Nordkante des Grundstücks
        const hy0 = nordreihe ? py0 + 5 : py0 + 21; // Nordkante des Hauses
        // Haus 10 m × 9 m, jedes fünfte mit flachem Dach
        const flach = zufall() < 0.2;
        const traufe = zwischen(5, 6.5), first = zwischen(8.5, 10.5), flachHoehe = zwischen(6, 7);
        objekte.push({ art: "haus", typ: "haus", x: [x0 + 4, x0 + 14], y: [hy0, hy0 + 9], hoehe: flach ? () => flachHoehe : (x, y) => traufe + (first - traufe) * (1 - Math.abs(y - (hy0 + 4.5)) / 4.5) });
        // Garage neben jedem zweiten Haus
        if (zielGarten || zufall() < 0.5) objekte.push({ art: "haus", typ: "garage", x: [x0 + 14.5, x0 + 17.5], y: nordreihe ? [hy0, hy0 + 6] : [hy0 + 3, hy0 + 9], hoehe: () => 2.8 });
        const garten = nordreihe ? [hy0 + 9, py0 + 35] : [py0, hy0];
        if (zufall() < 0.3) objekte.push({ art: "haus", typ: "gartenhaus", x: [x0 + 13, x0 + 15.5], y: nordreihe ? [garten[1] - 3, garten[1] - 0.5] : [garten[0] + 0.5, garten[0] + 3], hoehe: () => 2.3 });
        const baeume = zielGarten ? 1 : Math.floor(zufall() * 4);
        for (let i = 0; i < baeume; i++) {
          const gross = zufall() < 0.4;
          const H = gross ? zwischen(10, 16) : zwischen(4, 6.5), r = gross ? zwischen(3, 5.5) : zwischen(1.8, 3);
          baumBei([x0 + zwischen(3, 15), zwischen(garten[0] + 3, garten[1] - 2)], H, r);
        }
        // Hecken an der Ostgrenze und an der hinteren Grenze
        if (zufall() < 0.5) objekte.push({ art: "hecke", x: [x0 + 17.6, x0 + 18.4], y: garten, hoehe: () => 1.8 });
        if (zufall() < 0.3) objekte.push({ art: "hecke", x: [x0, x0 + 18], y: nordreihe ? [py0 + 34.6, py0 + 35.4] : [py0 - 0.4, py0 + 0.4], hoehe: () => 2 });
      }
    }
  }
  return (siedlungFertig = objekte);
}
// Ein Ausschnitt der Siedlung als Grundstück: Rechteck x von … bis, y (nach
// Süden) von … bis; die Mitte wird zu (0, 0), y zeigt dann nach Norden.
function siedlung([xa, xb], [ya, yb]) {
  const mx = (xa + xb) / 2, my = (ya + yb) / 2;
  const objekte = siedlungObjekte().map((o) => {
    if (o.art === "baum") return baum([o.mitte[0] - mx, my - o.mitte[1]], o.H, o.r, o.unten);
    return { ...o, kataster: o.art === "haus", x: o.x.map((v) => v - mx), y: [my - o.y[1], my - o.y[0]], hoehe: (x, y) => o.hoehe(x + mx, my - y) };
  });
  return { groesse: [xb - xa, yb - ya], objekte };
}

// Der große Probegarten der Recherche (100 m × 100 m).
const probegarten = () => ({ groesse: [100, 100], objekte: [
  // Haus, Garage, Gartenhaus, zwei Hecken an der Grenze
  haus([-15, -3], [32, 42], 6, 9), quader([0, 6], [34, 40], 3, { typ: "garage" }), quader([30, 33], [-22.5, -20], 2.5, { typ: "gartenhaus" }),
  hecke([-49.5, -48.5], [-45, 30], 2), hecke([-20, 20], [-49.5, -48.5], 3),
  // Bäume im Garten
  baum([-30, -10], 15, 6), baum([25, 15], 10, 4), baum([10, -25], 6, 2.5), baum([-10, -30], 5, 2.5),
  // Häuser und Bäume der Nachbarn
  quader([-64, -54], [10, 20], 8), haus([-30, -18], [-78, -68], 6, 9), quader([58, 68], [-20, -10], 8), quader([60, 80], [-85, -70], 15),
  baum([0, -58], 18, 7), baum([90, 0], 20, 6),
] });

// -------------------------------------------------------------------------
// 3. Die Fälle (Bauplan 4.2)
// -------------------------------------------------------------------------
const FELD = [40, 30]; // das übliche Grundstück der Fälle: 40 m × 30 m
export const FAELLE = {
  // Nichts als Rasen
  "frei": () => ({ groesse: FELD, objekte: [] }),
  // Ein Block 10 m × 10 m, 6 m hoch, mitten im Grundstück
  "quader": () => ({ groesse: FELD, objekte: [quader([-5, 5], [-5, 5], 6)] }),
  // Eine 2 m hohe Mauer längs der Südgrenze, 0,5 m dick
  "mauer": () => ({ groesse: FELD, objekte: [mauer([-20, 20], [-15, -14.5], 2)] }),
  // Ein Laubbaum, 12 m hoch, Krone 8 m breit, darunter 3 m Luft
  "baum": () => ({ groesse: FELD, objekte: [baum([0, 0], 12, 4, 3)] }),
  // Derselbe Baum, nördlich davon ein Beet (0,6 m) und eine Hecke (2 m) – hohe
  // Ziele im Schatten einer Krone
  "beet-im-kronenschatten": () => ({ groesse: FELD, objekte: [baum([0, -6], 12, 4, 3), beet([-8, 8], [0, 4], 0.6), hecke([-8, 8], [7, 8], 2)] }),
  // Ein kleiner Obstbaum, 5 m hoch, Krone ab 1,2 m
  "obstbaum": () => ({ groesse: [20, 20], objekte: [baum([0, 0], 5, 2.5, 1.2)] }),
  // Eine Thuja-Hecke an der Westgrenze, 4 m hoch, 1,2 m breit – nur im
  // Höhenmodell zu sehen bzw. auch im Plan eingezeichnet
  "hohe-hecke": () => ({ groesse: [30, 30], objekte: [hecke([-14.6, -13.4], [-15, 15], 4)] }),
  "hohe-hecke-im-plan": () => ({ groesse: [30, 30], objekte: [hecke([-14.6, -13.4], [-15, 15], 4, { imPlan: true, breite: 1.2 })] }),
  // Zwei Gärten der Siedlung: Haus im Norden bzw. im Süden
  "siedlung-sued": () => siedlung([0, 18], [0, 35]),
  "siedlung-nord": () => siedlung([0, 18], [35, 70]),
  // Eine Reihe hoher Bäume, 45 m östlich des Grundstücks
  "rand": () => ({ groesse: FELD, objekte: [{ art: "baum", x: [65, 71], y: [-60, 60], unten: 5, hoehe: () => 20 }] }),
  // Große Grundstücke (Rechenzeit): 100 m, 170 m und 380 m je Seite
  "gross": probegarten,
  "sehr-gross": () => siedlung([-80, 90], [-60, 110]),
  "riesig": () => siedlung([-190, 190], [-190, 190]),
  // Ein Nachbarhaus (9 m), das im Kataster fehlt
  "kataster-fehlt": () => ({ groesse: FELD, objekte: [quader([-6, 6], [-28, -18], 9, { kataster: false })] }),
  // Ein Haus im Kataster, das im Höhenmodell fehlt (nach dem Flug gebaut)
  "neubau": () => ({ groesse: FELD, objekte: [quader([-6, 6], [-5, 5], 7, { imModell: false })] }),
  // Ein Gewächshaus im Plan
  "gewaechshaus": () => ({ groesse: [20, 20], objekte: [gewaechshaus([-2, 2], [-1.5, 1.5])] }),
  // Ein Haus, dessen Dach 0,8 m über den Umriss im Kataster ragt
  "saum": () => ({ groesse: FELD, objekte: [haus([-6, 6], [-4, 4], 5, 8, { ueberstand: 0.8 })] }),
  // Das Haus vom „quader“, davor in der Liste des Katasters 500 winzige
  // Gebäude am Rand des Bilds: Die Antwort ist abgeschnitten, das Haus fehlt
  "kataster-500": () => ({ groesse: FELD, objekte: [...Array.from({ length: 500 }, (_, i) => { const x = (i % 50) - 70, y = Math.floor(i / 50) + 50; return quader([x, x + 0.8], [y, y + 0.8], 2.4, { typ: "gartenhaus" }); }), quader([-5, 5], [-5, 5], 6)] }),
  // Ein Pfahl, 10 m hoch, genau eine Zelle dick (Mitte bei 0,25 m / 0,25 m)
  "nordabweichung": () => ({ groesse: FELD, objekte: [mauer([0, 0.5], [0, 0.5], 10)] }),
  // Hindernisse bis an den Rand des Bilds (Aufruf mit rand: 0)
  "kante": () => ({ groesse: FELD, objekte: [quader([-20, -14], [9, 15], 6), mauer([10, 20], [-15, -14], 2.5), baum([17, 12], 9, 3), hecke([-20, -19], [-15, 5], 1.8), beet([2, 6], [-3, 3], 0.5)] }),
  // Ein Hang: 10 % Gefälle nach Süden, darauf die Szene vom Beet
  "hang": () => ({ ...FAELLE["beet-im-kronenschatten"](), gelaende: (x, y) => 0.1 * y }),
};

// -------------------------------------------------------------------------
// 4. Vom Fall zur Eingabe der App
// -------------------------------------------------------------------------
// Rückgabe:
//   name, abwandlung   was aufgerufen wurde
//   gitter             Höhengitter in der Form von hoehen.js
//   parcels            die Flurstücke (eins) mit ring25832 und ringLngLat
//   gebaeude           die Gebäude des Katasters in der Form von holeGebaeude
//                      (bestand.js) – null, wenn es nicht antwortet
//   gebaeudeNah        die Antwort der zweiten Anfrage mit 15 m Rand – nur,
//                      wenn die erste abgeschnitten ist (sonst null)
//   planObjekte        die Objekte im Plan des Gartens
//   stand              Stand der Höhen wie von leseStand (ein Sommerflug)
//   ort                { mitteUtm, breite, laenge, nordAbweichung }
//   wahr               die Wahrheit als Raster für schatten.js: genaue Höhen
//                      und die wahren Unterkanten der Kronen; am Hang dazu
//                      „gelaende“ (Höhe des Bodens je Zelle)
export function eingabe(name, abwandlung = {}) {
  if (!FAELLE[name]) throw new Error(`sonne-kuenstlich.mjs: Den Fall „${name}“ gibt es nicht.`);
  const { drehung = 0, breite = 51.5, laenge = 7.5, stufen = "fein", rand = 60, ohneKataster = false, proben = 1, weich = 0 } = abwandlung;
  const szene = FAELLE[name]();
  const [b, t] = szene.groesse;

  // Der Ort: Die Südwest-Ecke des (ungedrehten) Grundstücks liegt auf ganzen
  // Metern, die Szene also genau auf dem Raster – erst gedreht liegt sie quer.
  const [e, n] = nachUtm([laenge, breite]);
  const mitteUtm = [Math.round(e - b / 2) + b / 2, Math.round(n - t / 2) + t / 2];
  const c = Math.cos(drehung * RAD), s = Math.sin(drehung * RAD);
  const zuUtm = ([x, y]) => [mitteUtm[0] + x * c - y * s, mitteUtm[1] + x * s + y * c];
  const zurSzene = (ost, nord) => { const dx = ost - mitteUtm[0], dy = nord - mitteUtm[1]; return [dx * c + dy * s, dy * c - dx * s]; };
  const rechteck = ({ x, y }) => [[x[0], y[0]], [x[1], y[0]], [x[1], y[1]], [x[0], y[1]], [x[0], y[0]]].map(zuUtm);
  const ringe = (ring25832) => ({ ring25832, ringLngLat: ring25832.map(nachLngLat) });

  const parcels = [{ id: "05-erfunden-1", ...ringe(rechteck({ x: [-b / 2, b / 2], y: [-t / 2, t / 2] })) }];
  const rahmen = rahmenUm(parcels, rand);
  const { spalten, zeilen } = rahmen, zahl = spalten * zeilen;

  // Die Wahrheit und die Sicht des Höhenmodells, Zelle für Zelle. Liegen zwei
  // Dinge übereinander, zählt das höhere. Für die Wahrheit zählt die Mitte
  // einer Zelle, fürs Höhenmodell das Mittel seiner Punkte darin (proben).
  const wahr = { spalten, zeilen, zelle: ZELLE_M, h: new Float32Array(zahl), unten: new Float32Array(zahl), krone: new Uint8Array(zahl) };
  const punkte = Array.from({ length: proben * proben }, (_, i) => ({
    ost: (((i % proben) + 0.5) / proben - 0.5) * ZELLE_M, nord: ((Math.floor(i / proben) + 0.5) / proben - 0.5) * ZELLE_M, hoehen: new Float32Array(zahl),
  }));
  const istHaus = new Uint8Array(zahl);
  for (const o of szene.objekte) {
    const ecken = (o.mitte ? rechteck({ x: [o.mitte[0] - o.r, o.mitte[0] + o.r], y: [o.mitte[1] - o.r, o.mitte[1] + o.r] }) : rechteck(o)).slice(0, 4);
    const hoeheBei = (ost, nord) => {
      const [x, y] = zurSzene(ost, nord);
      const drin = o.mitte ? Math.hypot(x - o.mitte[0], y - o.mitte[1]) <= o.r : x >= o.x[0] && x < o.x[1] && y >= o.y[0] && y < o.y[1];
      return drin ? o.hoehe(x, y) : 0;
    };
    jedeZelleIm(ecken, rahmen, (k, ost, nord) => {
      if (o.imModell !== false) for (const p of punkte) p.hoehen[k] = Math.max(p.hoehen[k], hoeheBei(ost + p.ost, nord + p.nord));
      const hoehe = hoeheBei(ost, nord);
      // Glas wirft keinen Schatten: In der Wahrheit ist dort nur Boden.
      if (o.art === "gewaechshaus" || hoehe <= wahr.h[k]) return;
      wahr.h[k] = hoehe;
      wahr.krone[k] = o.art === "baum" ? 1 : 0;
      wahr.unten[k] = o.art === "baum" ? Math.min(o.unten, hoehe) : 0;
      istHaus[k] = o.art === "haus" ? 1 : 0;
    });
  }
  if (szene.gelaende) {
    wahr.gelaende = new Float32Array(zahl);
    jedeZelle(rahmen, (k, ost, nord) => { wahr.gelaende[k] = szene.gelaende(...zurSzene(ost, nord)); });
  }
  setzeZiele(wahr, (k) => !istHaus[k], parcels, rahmen);

  // Das Höhengitter – wie der Dienst es rundet oder (stufen "keine") genau
  const roh = weichgezeichnet(Float32Array.from(wahr.h, (_, k) => punkte.reduce((summe, p) => summe + p.hoehen[k], 0) / punkte.length), weich / ZELLE_M, rahmen);
  const gitter = alsGitter(roh, rahmen, { grob: stufen === "grob" });
  if (stufen === "keine") gitter.werte = roh;

  // Das Kataster: je Gebäude im Bild ein Eintrag wie von holeGebaeude – aber
  // höchstens 500 (mehr schickt der Dienst nicht). Sind es mehr, holt die App
  // die im Umkreis von 15 m noch einmal (Festlegung G).
  const eintrag = (o, i) => {
    const { ring25832, ringLngLat } = ringe(rechteck(o.umriss || o));
    const [mx, my] = [0, 1].map((a) => (Math.min(...ring25832.map((p) => p[a])) + Math.max(...ring25832.map((p) => p[a]))) / 2);
    const [x, y] = zurSzene(mx, my);
    return { ring: ringLngLat, ring25832, typ: o.typ, herkunft: { quelle: "kataster", stand: "2026-01-15", kennung: `ERFUNDEN${i}`, art: "Wohngebäude" }, imGrundstueck: Math.abs(x) < b / 2 && Math.abs(y) < t / 2, unterirdisch: false };
  };
  const imUmkreis = (weit) => { const r = rahmenUm(parcels, weit); return (g) => g.ring25832.some(([ost, nord]) => ost > r.west && ost < r.ost && nord > r.sued && nord < r.nord); };
  const imBild = szene.objekte.filter((o) => o.kataster).map(eintrag).filter(imUmkreis(rand));
  const gebaeude = ohneKataster ? null : imBild.slice(0, 500);
  const gebaeudeNah = !ohneKataster && imBild.length >= 500 ? imBild.filter(imUmkreis(15)) : null;

  // Der Plan: Hecken als Linie, Gebäude und Gewächshäuser als Fläche
  const planObjekte = szene.objekte.filter((o) => o.imPlan).map((o, i) => {
    if (o.art !== "hecke") return { id: `p${i}`, typ: o.typ, art: "flaeche", coords: rechteck(o).map(nachLngLat) };
    const [xm, ym] = [(o.x[0] + o.x[1]) / 2, (o.y[0] + o.y[1]) / 2];
    const linie = o.x[1] - o.x[0] > o.y[1] - o.y[0] ? [[o.x[0], ym], [o.x[1], ym]] : [[xm, o.y[0]], [xm, o.y[1]]];
    return { id: `p${i}`, typ: "hecke", art: "linie", breite: o.breite, coords: linie.map(zuUtm).map(nachLngLat) };
  });

  return {
    name, abwandlung, gitter, parcels, gebaeude, gebaeudeNah, planObjekte, wahr,
    stand: { bdom: { jahr: 2024, monat: 6, tag: 29 }, dgm: { jahr: 2019, monat: 3, tag: 1 }, kachel: "erfunden" },
    ort: ortBei(mitteUtm),
  };
}

// Weichzeichnen mit einer Glockenkurve (sigma in Zellen), erst längs der
// Zeilen, dann längs der Spalten; am Rand des Bilds gilt der letzte Wert.
function weichgezeichnet(werte, sigma, { spalten, zeilen }) {
  if (!sigma) return werte;
  const weit = Math.ceil(3 * sigma), gewichte = Array.from({ length: 2 * weit + 1 }, (_, i) => Math.exp(-((i - weit) ** 2) / (2 * sigma * sigma)));
  const summe = gewichte.reduce((a, b) => a + b);
  const entlang = (von, laenge, schritt, anfang) => {
    const aus = new Float32Array(von.length);
    for (let k = 0; k < von.length; k++) {
      const wo = anfang(k), start = k - wo * schritt; // die wo-te Zelle ihrer Reihe
      gewichte.forEach((gewicht, i) => { aus[k] += (gewicht / summe) * von[start + schritt * Math.min(laenge - 1, Math.max(0, wo + i - weit))]; });
    }
    return aus;
  };
  return entlang(entlang(werte, spalten, 1, (k) => k % spalten), zeilen, spalten, (k) => Math.floor(k / spalten));
}

// Der Ort eines Punkts im Messnetz – mit der Nordabweichung: Um so viel Grad
// liegt eine Himmelsrichtung im Messnetz weiter im Uhrzeigersinn als auf der
// Erde (so rechnet auch nordWinkelAn in plandaten.js).
export function ortBei(mitteUtm) {
  const [laenge, breite] = nachLngLat(mitteUtm);
  const hier = nachUtm([laenge, breite]), norden = nachUtm([laenge, breite + 0.0001]);
  return { mitteUtm, breite, laenge, nordAbweichung: Math.atan2(norden[0] - hier[0], norden[1] - hier[1]) / RAD };
}

// Jede Zelle eines Rahmens: ruft tu(Nummer, ost, nord) mit ihrer Mitte
function jedeZelle({ west, nord, spalten, zeilen }, tu) {
  for (let y = 0; y < zeilen; y++) for (let x = 0; x < spalten; x++) tu(y * spalten + x, west + (x + 0.5) * ZELLE_M, nord - (y + 0.5) * ZELLE_M);
}
// … nur die Zellen im Rechteck um einige Punkte
function jedeZelleIm(punkte, { west, nord, spalten, zeilen }, tu) {
  const ost = punkte.map((p) => p[0]), hoch = punkte.map((p) => p[1]);
  const x0 = Math.max(0, Math.floor((Math.min(...ost) - west) / ZELLE_M)), x1 = Math.min(spalten - 1, Math.floor((Math.max(...ost) - west) / ZELLE_M));
  const y0 = Math.max(0, Math.floor((nord - Math.max(...hoch)) / ZELLE_M)), y1 = Math.min(zeilen - 1, Math.floor((nord - Math.min(...hoch)) / ZELLE_M));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) tu(y * spalten + x, west + (x + 0.5) * ZELLE_M, nord - (y + 0.5) * ZELLE_M);
}
// Die Nummern der Zellen, deren Mitte in einem Ring (UTM-Meter) liegt
export function zellenIm(ring, rahmen) {
  const zellen = [];
  jedeZelleIm(ring, rahmen, (k, ost, nord) => {
    let innen = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i], [xj, yj] = ring[j];
      if (yi > nord !== yj > nord && ost < ((xj - xi) * (nord - yi)) / (yj - yi) + xi) innen = !innen;
    }
    if (innen) zellen.push(k);
  });
  return zellen;
}

// Trägt in ein Raster ein, was zu den Zielen gehört (Festlegung H): der
// Zielpunkt je Zelle – unter einer Krone 0,1 m über dem Boden, sonst 0,1 m
// über der Oberfläche –, die Ziele (Mitte im Grundstück und istZiel(k)), ihr
// Rechteck und der höchste Zielpunkt.
function setzeZiele(raster, istZiel, parcels, rahmen) {
  const { spalten, h, krone } = raster;
  raster.zielZ = h.map((hoehe, k) => (krone[k] ? 0 : hoehe) + 0.1);
  const ziele = [...new Set(parcels.flatMap((p) => zellenIm(p.ring25832, rahmen)))].filter(istZiel).sort((a, b) => a - b);
  const box = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  raster.zielZmax = 0;
  for (const k of ziele) {
    const x = k % spalten, y = Math.floor(k / spalten);
    box.x0 = Math.min(box.x0, x); box.x1 = Math.max(box.x1, x);
    box.y0 = Math.min(box.y0, y); box.y1 = Math.max(box.y1, y);
    raster.zielZmax = Math.max(raster.zielZmax, raster.zielZ[k]);
  }
  raster.ziele = Int32Array.from(ziele);
  raster.box = box;
  return raster;
}

// -------------------------------------------------------------------------
// 5. Von der Eingabe zum Raster (Festlegungen G und H)
// -------------------------------------------------------------------------
// Eine einfache, eigene Fassung für die Tests von schatten.js. Die App macht
// das mit bereiteRaster in sonnenkarte.js (S4); beide zu vergleichen, prüft
// dann auch bereiteRaster.
export function rasterNachPlan({ gitter, parcels, gebaeude, planObjekte = [] }, { schmaleKronen = true } = {}) {
  const { spalten, zeilen } = gitter, zahl = spalten * zeilen;
  const h = Float32Array.from(gitter.werte, (v) => (v > 0 ? v : 0)); // ohne Daten: Boden
  const utmRing = (o) => o.coords.map(nachUtm);
  const imPlan = (typen) => planObjekte.filter((o) => o.art === "flaeche" && typen(o.typ));

  // Gebäude: massiv. Fehlt eins im Höhenmodell, gilt eine angenommene Höhe.
  const umrisse = [
    ...(gebaeude || []).filter((g) => !g.unterirdisch).map((g) => ({ ring: g.ring25832, typ: g.typ })),
    ...imPlan((typ) => TYPEN[typ].gruppe === "bebaut" && typ !== "gewaechshaus").map((o) => ({ ring: utmRing(o), typ: o.typ })),
  ];
  const istHaus = new Uint8Array(zahl);
  for (const { ring, typ } of umrisse) {
    const zellen = zellenIm(ring, gitter);
    const zuNiedrig = zellen.every((k) => h[k] < 1.5);
    for (const k of zellen) { istHaus[k] = 1; if (zuNiedrig) h[k] = typ === "haus" ? 7 : 2.5; }
  }
  // Der Dachüberstand: 1 m (2 Zellen) um jedes Gebäude
  const saum = new Uint8Array(zahl);
  istHaus.forEach((drin, k) => { if (drin) umgebung(k, 2, gitter, (q) => { saum[q] = 1; }); });

  // Gewächshaus: Glas – kein Hindernis, der Boden darin ist ein Ziel
  for (const o of imPlan((typ) => typ === "gewaechshaus")) for (const k of zellenIm(utmRing(o), gitter)) h[k] = 0;

  // Kronen: ab 3 m, kein Gebäude, keine Hecke. Ohne Kataster gibt es keine –
  // dann könnte jede ein Dach sein, und alles gilt als massiv.
  const hecken = new Uint8Array(zahl);
  for (const o of planObjekte.filter((p) => p.typ === "hecke")) {
    const [p, q] = o.coords.map(nachUtm), halb = (o.breite || 1) / 2;
    jedeZelle(gitter, (k, ost, nord) => { if (abstandZurStrecke([ost, nord], p, q) <= halb) hecken[k] = 1; });
  }
  const krone = Uint8Array.from(h, (v, k) => (gebaeude && v >= 3 && !saum[k] && !hecken[k] ? 1 : 0));
  if (schmaleKronen) schmaleKronenSindHecken(krone, gitter);

  // Unterkante: ein Viertel der größten Höhe im Fenster 5 × 5 Zellen (T6)
  const unten = new Float32Array(zahl);
  krone.forEach((ist, k) => { if (!ist) return; let max = 0; umgebung(k, 2, gitter, (q) => { max = Math.max(max, h[q]); }); unten[k] = max / 4; });

  // Ziele: nicht im Gebäude, nicht auf dem Dachüberstand (Saum ab 3 m)
  return setzeZiele({ spalten, zeilen, zelle: ZELLE_M, h, unten, krone }, (k) => !istHaus[k] && !(saum[k] && h[k] >= 3), parcels, gitter);
}

// Ruft tu für jede Zelle im Quadrat von „weit“ Zellen um die Zelle k
function umgebung(k, weit, { spalten, zeilen }, tu) {
  const x = k % spalten, y = Math.floor(k / spalten);
  for (let yy = Math.max(0, y - weit); yy <= Math.min(zeilen - 1, y + weit); yy++) for (let xx = Math.max(0, x - weit); xx <= Math.min(spalten - 1, x + weit); xx++) tu(yy * spalten + xx);
}
function abstandZurStrecke([x, y], [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0;
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}
// Zusammenhängende Kronen-Bereiche, die nirgends breiter als 3,5 m sind, sind
// Hecken (Festlegung G): keine Zelle liegt weiter als 1,75 m vom Rand – also
// höchstens 2 m von der nächsten Zelle, die nicht dazugehört.
function schmaleKronenSindHecken(krone, { spalten, zeilen }) {
  const WEIT = 4; // Zellen (2 m)
  const tief = (k) => { // liegt k weiter als 2 m von allem, was keine Krone ist?
    const x = k % spalten, y = Math.floor(k / spalten);
    for (let dy = -WEIT; dy <= WEIT; dy++) for (let dx = -WEIT; dx <= WEIT; dx++) {
      const xx = x + dx, yy = y + dy;
      if (dx * dx + dy * dy <= WEIT * WEIT && xx >= 0 && yy >= 0 && xx < spalten && yy < zeilen && !krone[yy * spalten + xx]) return false;
    }
    return true;
  };
  const gesehen = new Uint8Array(krone.length), schmal = [];
  for (let k = 0; k < krone.length; k++) {
    if (!krone[k] || gesehen[k]) continue;
    const bereich = [k];
    let breit = false;
    gesehen[k] = 1;
    for (let i = 0; i < bereich.length; i++) {
      if (!breit && tief(bereich[i])) breit = true;
      umgebung(bereich[i], 1, { spalten, zeilen }, (q) => { if (krone[q] && !gesehen[q]) { gesehen[q] = 1; bereich.push(q); } });
    }
    if (!breit) schmal.push(...bereich);
  }
  for (const k of schmal) krone[k] = 0;
}
