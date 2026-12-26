// Rechenzeiten messen, ohne dass eine Prüfung wackelt, nur weil der Rechner
// gerade noch anderes tut (andere Tests nebenher, ein Browser, ein Bau).
//
// Früher stoppten die Tests mit der Uhr (performance.now). Läuft nebenher
// etwas anderes, muss unser Programm aber immer wieder warten, bis der
// Prozessor frei ist – und die Uhr zählt dieses Warten mit. Eine Rechnung von
// 80 ms sah dann aus wie eine von 250 ms, und die Prüfung scheiterte, ohne
// dass sich im Programm etwas geändert hatte.
//
// Darum drei Dinge zusammen:
//
// 1. Gezählt wird die RECHENZEIT: wie lange der Prozessor wirklich für unser
//    Programm gearbeitet hat (process.cpuUsage). Warten zählt nicht mit.
//    Auf einem ruhigen Rechner ist das dieselbe Zahl wie auf der Uhr.
// 2. Es gilt der SCHNELLSTE von mehreren Läufen. Ein Programm wird durch
//    Störungen nur langsamer, nie schneller – der schnellste Lauf kommt der
//    wahren Zeit also am nächsten. Ist das Programm selbst zu langsam, hilft
//    ihm auch der schnellste Lauf nicht: Die Prüfung bleibt rot.
// 3. Dazwischen läuft immer wieder eine kleine EICHRECHNUNG, die nie etwas
//    anderes tut. Braucht auch sie länger als auf dem ruhigen Rechner, an dem
//    die Grenzen festgelegt wurden, ist gerade der ganze Rechner langsamer
//    (ein älteres Gerät, ein voll ausgelasteter Prozessor) – im selben Maß
//    wird unsere Zeit heruntergerechnet. Ist der Rechner schneller, wird
//    nichts umgerechnet: Eine Prüfung zeigt nie mehr an, als wirklich
//    gebraucht wurde.
//
// Benutzt von den Tests ohne Browser (tests/*.test.mjs); geprüft in
// testwerkzeuge.test.mjs.

/** So lange (ms) braucht die Eichrechnung auf dem ruhigen Rechner, an dem die
 *  Grenzen in den Tests festgelegt wurden (4 Kerne, 2,1 GHz, Node 22). */
const EICH_RUHIG_MS = 0.7;

/** Bisher verbrauchte Rechenzeit dieses Programms in Millisekunden. */
export const cpuMs = () => {
  const v = process.cpuUsage(); // in Millionstel Sekunden
  return (v.user + v.system) / 1000;
};

// --- Die Eichrechnung ------------------------------------------------------
// Eine feste kleine Aufgabe von knapp einer Millisekunde, gemischt wie unsere
// Bausteine: Zahlen lesen und schreiben, ganze Zahlen, Wurzeln, Vergleiche.
// Ihr Ergebnis braucht niemand; es wird nur zurückgegeben, damit die
// JavaScript-Maschine die Rechnung nicht als überflüssig weglässt.
// (Mit Absicht nur eine gewöhnliche Liste: Mit einem Float64Array und einem
// Uint32Array lief sie im Test „erkennung“ immer 1,8-mal so lange, obwohl der
// Rechner nicht langsamer war – so taugt sie nicht zum Eichen.)
const ZAHLEN = Array.from({ length: 1 << 15 }, (_, i) => i + 0.5);
function eichrechnung() {
  let zahl = 2166136261, summe = 0;
  for (let runde = 0; runde < 12; runde++) {
    for (let i = 0; i < 32768; i++) {
      zahl = Math.imul(zahl ^ (i + runde), 16777619) >>> 0;
      ZAHLEN[i] = Math.sqrt(i + runde + 1) + ZAHLEN[zahl & 32767] * 0.5;
      summe += ZAHLEN[i] > 100 ? 1 : ZAHLEN[i];
    }
  }
  return summe;
}

let warm = false;
/** Die Eichrechnung einmal gemessen: das Schnellste aus drei Läufen (ms). */
function eichen() {
  // Die ersten Läufe sind langsamer (die JavaScript-Maschine übersetzt eine
  // Rechnung erst dann in schnellen Maschinencode, wenn sie oft vorkommt).
  if (!warm) { for (let i = 0; i < 40; i++) eichrechnung(); warm = true; }
  let beste = Infinity;
  for (let i = 0; i < 3; i++) { const t = cpuMs(); eichrechnung(); beste = Math.min(beste, cpuMs() - t); }
  return beste;
}

/**
 * Misst mehrere Rechnungen abwechselnd, Runde für Runde, dazwischen die
 * Eichrechnung – so trifft eine Störung alle gleich, und man kann sie
 * miteinander vergleichen („mit“ gegen „ohne“).
 *
 * @param {Object<string, function>} rechnungen  z. B. { mit: () => …, ohne: () => … }
 * @param {object}   [wie]
 * @param {number}   [wie.laeufe=9]    so viele Runden mindestens
 * @param {function} [wie.genug]       bekommt den Zwischenstand { mit, ohne }
 *   (ms). Sagt sie nach den Mindest-Runden noch „nein“, wird weiter gemessen,
 *   bis sie „ja“ sagt oder `hoechstens` erreicht ist. Das hilft unter Last:
 *   Mit jeder Runde nähert sich der schnellste Lauf der wahren Zeit. Ist eine
 *   Rechnung wirklich zu langsam, bleibt es beim „nein“.
 * @param {number}   [wie.hoechstens=40] so viele Runden höchstens (nur mit `genug`)
 * @returns je Name die Zeit in ms (umgerechnet auf den ruhigen Rechner), dazu
 *   `faktor` (wievielmal langsamer der Rechner gerade ist, mindestens 1),
 *   `laeufe` und `ergebnis` (je Name das Ergebnis des letzten Laufs)
 */
export function bestzeiten(rechnungen, { laeufe = 9, genug = null, hoechstens = 40 } = {}) {
  const namen = Object.keys(rechnungen);
  const beste = Object.fromEntries(namen.map((n) => [n, Infinity]));
  const ergebnis = {};
  let eich = eichen(), runden = 0;
  const stand = () => {
    const faktor = Math.max(1, eich / EICH_RUHIG_MS);
    return { ...Object.fromEntries(namen.map((n) => [n, beste[n] / faktor])), faktor, laeufe: runden, ergebnis };
  };
  while (runden < laeufe || (genug && runden < hoechstens && !genug(stand()))) {
    // Jede zweite Runde rückwärts: So steht nicht immer dieselbe Rechnung
    // hinter derselben anderen (und räumt deren Speicher auf).
    for (const n of runden % 2 ? [...namen].reverse() : namen) {
      const t = cpuMs();
      ergebnis[n] = rechnungen[n]();
      beste[n] = Math.min(beste[n], cpuMs() - t);
    }
    eich = Math.min(eich, eichen());
    runden++;
  }
  return stand();
}

/**
 * Misst eine Rechnung: der schnellste von mehreren Läufen.
 * @param {function} rechnung
 * @param {number|object} [wie]  Zahl der Läufe – oder { laeufe, genug, hoechstens }
 *   wie bei bestzeiten(); `genug` bekommt hier einfach die Zeit in ms
 * @returns {{ ms: number, faktor: number, laeufe: number, ergebnis: any }}
 */
export function bestzeit(rechnung, wie = {}) {
  const { laeufe = 7, genug = null, hoechstens } = typeof wie === "number" ? { laeufe: wie } : wie;
  const z = bestzeiten({ sie: rechnung }, { laeufe, hoechstens, genug: genug && ((s) => genug(s.sie)) });
  return { ms: z.sie, faktor: z.faktor, laeufe: z.laeufe, ergebnis: z.ergebnis.sie };
}

/**
 * Für alles, was nur einmal laufen kann oder soll: Rechenzeit eines einzigen
 * Laufs, umgerechnet wie oben (geeicht direkt davor und danach). Weniger
 * genau als bestzeit() – nur für Grenzen mit viel Luft.
 */
export function einmalZeit(rechnung) {
  const vorher = eichen(), t = cpuMs();
  const ergebnis = rechnung();
  const roh = cpuMs() - t;
  const faktor = Math.max(1, Math.min(vorher, eichen()) / EICH_RUHIG_MS);
  return { ms: roh / faktor, faktor, laeufe: 1, ergebnis };
}

/** Zusatz für die Ausgabe: „ (Rechner gerade 1,8-fach langsamer, umgerechnet)“
 *  – leer, solange der Rechner ruhig ist. */
export const langsamer = ({ faktor }) => (faktor > 1.1 ? ` (Rechner gerade ${faktor.toFixed(1).replace(".", ",")}-fach langsamer – umgerechnet)` : "");
