// =========================================================================
// Test des Bausteins src/standorttexte.js (Teil „Sonne“) – ohne Browser und
// ohne Netz
// -------------------------------------------------------------------------
// Alle Texte zur Sonne in „Plan ansehen“ (Schritt 5). Geprüft wird:
//   - jeder Text wörtlich, so wie er im Bauplan steht (Abschnitt 2.5) –
//     Menüs, Legende, Karte „Stelle“, Steckbrief, Hinweise, Fehler;
//   - Stufe und Stunden widersprechen sich nie: „rund 6 Stunden“ steht nur
//     bei „sonnig“ – an jeder Stundenzahl in Schritten von 0,01, direkt an den
//     Grenzen und an 20.000 erfundenen Flächen, mit drei und mit vier Stufen;
//   - der Satz zu den Monaten sagt genau, was das Band zeigt (alle 6.561
//     Bänder hin und zurück) – und „meist sonnig“ steht nie über einem Band,
//     das nirgends „sonnig“ sagt;
//   - die anderen möglichen Antworten der Nutzerin (Fragen F2, F3, F5; immer
//     mit Laub): Ein geänderter Wert ändert alle Texte mit;
//   - die längsten Texte zum Ausmessen: Kein Text wird länger;
//   - alles noch einmal mit echten Ergebnissen aus sonnenkarte.js: an den
//     Stellen und Beeten mehrerer Gärten, in jedem Zeitraum, mit jedem Hinweis
//     und jedem Fehler, den die Rechnung liefern kann;
//   - die Sprache: du-Form, deutsche Anführungszeichen, Komma statt Punkt.
// Die Texte zum Boden prüft tests/boden.test.mjs.
// Aufruf: node tests/standorttexte.test.mjs (oder npm test)
// =========================================================================
import { readFileSync } from "node:fs";
import { isDeepStrictEqual as gleich } from "node:util";

const quelle = (pfad) => new URL(pfad, import.meta.url);
const T = await import(quelle("../src/standorttexte.js").href);
const V = await import(quelle("../src/vorschlaege.js").href);
const H = await import(quelle("../src/hoehen.js").href);
const SONNE = await import(quelle("../src/sonne.js").href);
const SCHATTEN = await import(quelle("../src/schatten.js").href);
const LAUF = await import(quelle("../src/sonnenlauf.js").href);
const KARTE = await import(quelle("../src/sonnenkarte.js").href);
const K = await import(quelle("./sonne-kuenstlich.mjs").href);

let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };
const abschnitt = (titel) => console.log("\n--- " + titel + " ---");

// Ein Text, Zeichen für Zeichen. Jeder geprüfte Text wird gesammelt – am Ende
// prüfen wir an allen die Sprache.
const gesehen = [];
const wortlaut = (wozu, ist, soll) => {
  if (typeof ist === "string") gesehen.push(ist);
  pruefe(`${wozu}: „${soll}“`, ist === soll, ist === soll ? "" : `stattdessen „${ist}“`);
};

const S = T.STANDARD;
const DREI = S.stufen;
// Frage F3, Antwort b: vier Stufen
const VIER = [{ name: "sonnig", abH: 6 }, { name: "halbsonnig", abH: 4 }, { name: "halbschattig", abH: 2 }, { name: "schattig", abH: 0 }];
const mitVier = { ...S, stufen: VIER };
const JUNI = "2024-06-29";

// Zufall mit fester Saat – jeder Lauf prüft dieselben erfundenen Flächen.
let saat = 20261225;
const zufall = () => {
  saat = (saat + 0x6d2b79f5) | 0;
  let t = Math.imul(saat ^ (saat >>> 15), 1 | saat);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// -------------------------------------------------------------------------
abschnitt("1. Die Werte, aus denen die Texte entstehen");
// -------------------------------------------------------------------------
pruefe("Gartenjahr April–September beim Öffnen, Frühling, Sommer, Herbst (Empfehlung zu F2)", S.zeitraumBeimOeffnen === "gartenjahr" && gleich(S.zeitraeume, { gartenjahr: [4, 5, 6, 7, 8, 9], fruehling: [3, 4], sommer: [6, 7], herbst: [9, 10] }));
pruefe("drei Stufen: sonnig ab 6, halbschattig ab 3, schattig (F3) – nur ganze Stunden", gleich(DREI.map((s) => [s.name, s.abH]), [["sonnig", 6], ["halbschattig", 3], ["schattig", 0]]) && DREI.every((s) => Number.isInteger(s.abH)));
pruefe("Uhrzeiten 10, 13, 16, 19 (F5), Tageszeiten nach der Uhr: 11 und 15", gleich(S.uhrzeiten, [10, 13, 16, 19]) && gleich(S.tageszeitGrenzen, [11, 15]));
pruefe("der Rahmen der Höhen passt zu hoehen.js: 500 m, mindestens 15 m Rand", H.MAX_SEITE_ZELLEN * H.ZELLE_M === S.maxRahmenSeiteM && H.RAND_M === S.randMinM);
// Was auch zum Rechnen gebraucht wird, kommt von dort (Importe, keine Kopien):
// Sonst sagte der Text etwas anderes, als der Plan zeigt.
for (const [datei, werte] of [["sonne.js", SONNE.STANDARD], ["sonnenkarte.js", KARTE.STANDARD]]) {
  const anders = Object.keys(werte).filter((name) => S[name] !== werte[name]);
  pruefe(`die Werte aus ${datei} sind dieselben – kein einziger ist überschrieben`, Object.keys(werte).length > 4 && anders.length === 0, anders.join(", "));
}

// -------------------------------------------------------------------------
abschnitt("2. Menüs: Themen, Zeiträume, Uhrzeiten");
// -------------------------------------------------------------------------
pruefe("Themen in dieser Folge: Bestand, Sonne, Boden", gleich(Object.values(T.THEMEN).map((t) => t.name), ["Bestand", "Sonne", "Boden"]));
wortlaut("Knopf mit Menü", T.knopfText(T.THEMEN.sonne.name), "Sonne ▾");
wortlaut("Zeile unter dem Gartennamen, Sonne", T.kopfZeile("sonne", 640.4), "Sonnenplan · 640 m²");
wortlaut("… Boden", T.kopfZeile("boden", 2146), "Boden · 2.146 m²");
pruefe("Zeiträume: Gartenjahr, Frühling, Sommer, Herbst mit ihren Monaten", gleich(T.ZEITRAEUME, {
  gartenjahr: { name: "Gartenjahr", monate: "April bis September" },
  fruehling: { name: "Frühling", monate: "März und April" },
  sommer: { name: "Sommer", monate: "Juni und Juli" },
  herbst: { name: "Herbst", monate: "September und Oktober" },
}), JSON.stringify(T.ZEITRAEUME));
wortlaut("Uhrzeit im Menü", T.UHRZEITEN.menue(10, { jahr: 2027, monat: 6, tag: 21, ersatz: false }), "Schatten heute um 10 Uhr");
wortlaut("… abends", T.UHRZEITEN.menue(19), "Schatten heute um 19 Uhr");
wortlaut("… im Winter (Ersatztag aus sonne.js)", T.UHRZEITEN.menue(10, { jahr: 2027, monat: 3, tag: 15, ersatz: true }), "Schatten Mitte März um 10 Uhr");
wortlaut("… auf dem Knopf", T.knopfText(T.UHRZEITEN.knopf(13)), "13 Uhr ▾");
wortlaut("… Legende dazu", `${T.UHRZEITEN.sonne} ${T.UHRZEITEN.schatten}`, "Sonne Schatten");
pruefe("die Monate heißen wie im Kalender", gleich(T.MONATE, T.MONATE.map((_, i) => new Date(Date.UTC(2024, i, 15)).toLocaleDateString("de-DE", { month: "long", timeZone: "UTC" }))));
pruefe("Monate in Worten: einer, zwei, drei am Stück, einzelne", T.monateText([5]) === "Mai" && T.monateText([3, 4]) === "März und April" && T.monateText([3, 4, 5]) === "März bis Mai" && T.monateText([3, 5, 6]) === "März, Mai und Juni" && T.monateText([9, 10]) === "September und Oktober");

// -------------------------------------------------------------------------
abschnitt("3. Stunden in Worten");
// -------------------------------------------------------------------------
for (const [h, soll] of [
  [0, "kaum direkte Sonne (unter 1 Stunde)"],
  [0.9, "kaum direkte Sonne (unter 1 Stunde)"],
  [0.999, "kaum direkte Sonne (unter 1 Stunde)"],
  [1, "rund 1 Stunde"],
  [1.49, "rund 1 Stunde"],
  [1.5, "rund 2 Stunden"],
  [2.49, "rund 2 Stunden"],
  [2.5, "knapp 3 Stunden"],
  [2.999, "knapp 3 Stunden"],
  [3, "rund 3 Stunden"],
  [4.2, "rund 4 Stunden"],
  [5.49, "rund 5 Stunden"],
  [5.5, "knapp 6 Stunden"],
  [5.99, "knapp 6 Stunden"],
  [6, "rund 6 Stunden"],
  [6.5, "rund 7 Stunden"],
  [15.2, "rund 15 Stunden"],
]) wortlaut(`${String(h).replace(".", ",")} h`, T.stundenText(h), soll);

for (const [unten, oben, soll] of [
  [7, 9, "7 bis 9 Stunden"],
  [3.2, 5.7, "3 bis knapp 6 Stunden"],
  [2.6, 7, "knapp 3 bis 7 Stunden"],
  [2.7, 5.5, "knapp 3 bis knapp 6 Stunden"],
  [0.4, 3.2, "bis zu 3 Stunden"],
  [0.4, 2.8, "bis zu knapp 3 Stunden"],
  [0, 1.2, "bis zu 1 Stunde"],
  [0.6, 1.3, "bis zu 1 Stunde"],
  [1, 2.4, "1 bis 2 Stunden"],
  [4.6, 5.4, "rund 5 Stunden"],
  [5.6, 5.9, "knapp 6 Stunden"],
  [5.7, 6.3, "rund 6 Stunden"],
  [1, 1.4, "rund 1 Stunde"],
  [0.1, 0.8, "kaum direkte Sonne (unter 1 Stunde)"],
]) wortlaut(`Spanne ${unten}–${oben} h`, T.spannenText(unten, oben), soll);

pruefe("Stufe zur Zahl: genau auf der Grenze gilt die sonnigere", [[6, "sonnig"], [5.999, "halbschattig"], [3, "halbschattig"], [2.999, "schattig"], [0, "schattig"], [15, "sonnig"]].every(([h, stufe]) => T.stufeVon(h) === stufe));

// -------------------------------------------------------------------------
abschnitt("4. Stufe und Stunden widersprechen sich nie");
// -------------------------------------------------------------------------
// Was liest jemand aus dem Text? „rund 6“ heißt 6 Stunden, „knapp 6“ etwas
// weniger, „kaum“ und „unter 1 Stunde“ fast nichts. Die Legende sagt, welche
// Stufe das ist („sonnig – ab 6 Std.“).
const zahlImText = (text) => {
  if (/kaum direkte Sonne|unter 1 Stunde/i.test(text)) return 0;
  const m = /\b(rund|knapp) (\d+) Stunden?\b/.exec(text);
  return m ? Number(m[2]) - (m[1] === "knapp" ? 0.001 : 0) : NaN;
};
const stufeLautLegende = (h, stufen) => stufen.find((s) => h >= s.abH).name;
// Alle Zahlen in Schritten von 0,01 – und die Zahlen direkt neben jeder Grenze
// (auch als Float32, so rechnet sonnenkarte.js).
const alleStunden = [];
for (let i = 0; i <= 1650; i++) alleStunden.push(i / 100);
for (const g of [1, 1.5, 2, 2.5, 3, 3.5, 4, 5.5, 6, 6.5]) for (const d of [1e-3, 1e-6, 1e-9, 1e-12]) alleStunden.push(g - d, g + d, Math.fround(g - d), Math.fround(g + d));
for (const [name, stufen] of [["drei", DREI], ["vier", VIER]]) {
  const s = { ...S, stufen };
  const falsch = alleStunden.filter((h) => stufeLautLegende(zahlImText(T.stundenText(h, s)), stufen) !== T.stufeVon(h, s));
  pruefe(`${name} Stufen: ${alleStunden.length} Stundenzahlen – die Zahl im Text gehört immer zur Stufe`, falsch.length === 0, falsch.slice(0, 3).map((h) => `${h}: ${T.stundenText(h, s)} · ${T.stufeVon(h, s)}`).join(" | "));
  const karten = alleStunden.map((h) => [h, T.stelleKarte({ stunden: h, andere: null, tageszeit: { morgens: h / 3, mittags: h / 3, nachmittags: h / 3 }, letzteSonne: 0, unterKrone: false }, {}, s)]);
  const widerspruch = karten.filter(([, k]) => stufeLautLegende(zahlImText(k.titel + " " + k.tageszeit), stufen) !== k.stufe || !k.zeile.startsWith(k.stufe + " ·"));
  pruefe(`… ebenso auf der Karte „Stelle“ (Titel, Stufe, Zeile)`, widerspruch.length === 0, widerspruch.slice(0, 3).map(([h, k]) => `${h}: ${k.titel} | ${k.zeile}`).join(" | "));
}
pruefe("Gegenprobe zur Lesart: „rund 6“ neben halbschattig fiele auf", stufeLautLegende(zahlImText("rund 6 Stunden"), DREI) === "sonnig" && stufeLautLegende(zahlImText("knapp 6 Stunden"), DREI) === "halbschattig" && stufeLautLegende(zahlImText("knapp 3 Stunden"), DREI) === "schattig");

// Ganze Flächen: Eine erfundene Fläche besteht aus ein bis drei Stücken mit je
// eigenen Stunden (etwas gestreut). Daraus rechnen wir, was objektSonne
// liefert (Bauplan 2.4: 10-%- und 90-%-Wert, Stufe ab 70 % der Zellen).
function erfundeneFlaeche(stufen) {
  const zellen = [];
  const stuecke = 1 + Math.floor(zufall() * 3);
  // Jedes zweite Mal liegen die Stücke dicht an einer Grenze (heikel)
  const mitten = Array.from({ length: stuecke }, () => (zufall() < 0.5 ? stufen[Math.floor(zufall() * (stufen.length - 1))].abH + (zufall() - 0.5) : zufall() * 14));
  // Manchmal ein paar Ausreißer: wenige Zellen mit ganz anderen Stunden
  if (zufall() < 0.2) for (let i = 0; i < 3; i++) zellen.push(zufall() < 0.5 ? 0 : 15.5);
  for (const mitte of mitten) {
    const anzahl = 2 + Math.floor(zufall() * 40);
    const streuung = zufall() < 0.5 ? 0.2 : 3;
    for (let i = 0; i < anzahl; i++) zellen.push(Math.min(16, Math.max(0, mitte + (zufall() - 0.5) * streuung)));
  }
  zellen.sort((a, b) => a - b);
  const quantil = (q) => zellen[Math.min(zellen.length - 1, Math.floor(q * zellen.length))];
  const anteile = Object.fromEntries(stufen.map((s) => [s.name, 0]));
  for (const h of zellen) anteile[stufeLautLegende(h, stufen)] += 1 / zellen.length;
  const haeufigste = Object.keys(anteile).find((name) => anteile[name] >= 0.7 - 1e-9) || null;
  return { mittel: zellen.reduce((a, b) => a + b, 0) / zellen.length, unten: quantil(0.1), oben: quantil(0.9), stufe: haeufigste, anteile, andere: null };
}
// Was behauptet der Satz – und stimmt es?
function pruefeSatz(satz, f, stufen) {
  const namen = stufen.map((s) => s.name);
  const eine = new RegExp(`^(${namen.join("|")}) – ([^,]*)`).exec(satz);
  if (eine) {
    // „sonnig – rund 8 Stunden am Tag“: Zahl und Stufe passen zusammen, und
    // die Stufe hat den größten Teil der Fläche.
    const zahl = zahlImText(eine[2]);
    if (stufeLautLegende(zahl, stufen) !== eine[1]) return "Zahl passt nicht zur Stufe";
    // … und die Zahl liegt nicht neben dem, was an fast allen Stellen gilt
    // (ein paar Ausreißer dürfen das Mittel nicht aus der Spanne ziehen).
    if (zahl > f.oben + 0.5 || (zahl > 0 && zahl < f.unten - 0.5) || (zahl === 0 && f.unten >= 1)) return "Zahl außerhalb der Spanne";
    return f.anteile[eine[1]] >= 0.7 - 1e-9 || (f.unten >= stufen.find((s) => s.name === eine[1]).abH && T.stufeVon(f.oben, { ...S, stufen }) === eine[1]) ? "" : "Stufe ohne Mehrheit";
  }
  const meist = /meist (\S+)/.exec(satz);
  const teils = [...satz.matchAll(/teils ([a-zäöü]+)/g)].map((m) => m[1]);
  const genannt = meist ? [meist[1]] : teils;
  if (!genannt.length || genannt.some((n) => !namen.includes(n))) return "keine Stufe genannt";
  if (meist && !(f.anteile[meist[1]] > 0.5)) return "„meist“ ohne die Mehrheit";
  // Das Band der Monate geht nach dem Mittel – „meist“ muss dieselbe Stufe
  // meinen. (Außer, fast alles liegt in einer Stufe, und nur ein paar Ausreißer
  // verschieben das Mittel: Dann stimmt „meist“.)
  const fastAlles = [f.unten, f.oben].every((h) => meist && stufeLautLegende(h, stufen) === meist[1]);
  if (meist && stufeLautLegende(f.mittel, stufen) !== meist[1] && !fastAlles) return "„meist“ gegen das Mittel";
  if (!meist && teils.length < 2) return "„teils“ nur einmal";
  const spanne = /^(?:(bis zu) (knapp )?(\d+)|(knapp )?(\d+) bis (knapp )?(\d+)) Stunden? – je nach Stelle/.exec(satz);
  if (spanne) {
    // Jede genannte Stufe muss in der Spanne vorkommen.
    const von = spanne[1] ? 0 : Number(spanne[5]) - (spanne[4] ? 0.001 : 0);
    const bis = spanne[1] ? Number(spanne[3]) - (spanne[2] ? 0.001 : 0) : Number(spanne[7]) - (spanne[6] ? 0.001 : 0);
    if (!(von < bis)) return "Spanne verkehrt";
    const i = (h) => namen.indexOf(stufeLautLegende(h, stufen));
    return genannt.every((n) => namen.indexOf(n) >= i(bis) && namen.indexOf(n) <= i(von)) ? "" : "Stufe außerhalb der Spanne";
  }
  // Eine Zahl, mehrere Stufen: Die Zahl muss zu einer davon gehören.
  if (!/^(rund|knapp) \d+ Stunden? am Tag/.test(satz)) return "unbekannte Form";
  return !meist && teils.includes(stufeLautLegende(zahlImText(satz), stufen)) ? "" : "Zahl passt zu keiner genannten Stufe";
}
for (const [name, stufen, zahl] of [["drei", DREI, 20000], ["vier", VIER, 10000]]) {
  const s = { ...S, stufen };
  const formen = { eine: 0, spanne: 0, einZahl: 0 };
  const fehler = [];
  for (let i = 0; i < zahl; i++) {
    const f = erfundeneFlaeche(stufen);
    const satz = T.sonneText(f, "gartenjahr", s);
    formen[/^\S+ – /.test(satz) ? "eine" : / – je nach Stelle/.test(satz) ? "spanne" : "einZahl"]++;
    const was = pruefeSatz(satz, f, stufen);
    if (was) fehler.push(`${was}: „${satz}“ bei ${JSON.stringify(f)}`);
  }
  pruefe(`${name} Stufen: ${zahl} erfundene Flächen – die Zeile „Sonne“ behauptet nichts Falsches (${formen.eine} mit einer Stufe, ${formen.spanne} mit Spanne, ${formen.einZahl} knapp um eine Grenze)`, fehler.length === 0 && formen.eine > 1000 && formen.spanne > 1000 && formen.einZahl > 50, fehler.length ? `${fehler.length} falsch, z. B. ${fehler[0]}` : "");
}

// -------------------------------------------------------------------------
abschnitt("5. Übers Jahr: der Satz zu den Monaten");
// -------------------------------------------------------------------------
const MONATE = [3, 4, 5, 6, 7, 8, 9, 10];
const KUERZEL = { s: "sonnig", h: "halbschattig", d: "schattig" }; // d = dunkel
const band = (muster) => MONATE.map((monat, i) => ({ monat, stunden: 5, stufe: KUERZEL[muster[i]] }));
for (const [muster, soll] of [
  ["sshhhhhd", "März und April sonnig, Mai bis September halbschattig, im Oktober schattig"],
  ["ssssssss", "März bis Oktober sonnig"],
  ["dddddddd", "März bis Oktober schattig"],
  ["hssssssh", "April bis September sonnig, im März und Oktober halbschattig"],
  ["dhsssshd", "Mai bis August sonnig, im April und September halbschattig, im März und Oktober schattig"],
  ["hsdddddd", "im April sonnig, im März halbschattig, Mai bis Oktober schattig"],
  ["hhhsssdh", "Juni bis August sonnig, von März bis Mai und im Oktober halbschattig, im September schattig"],
  ["dhhhddhd", "April bis Juni und im September halbschattig, im März, Juli, August und Oktober schattig".replace("April bis Juni", "von April bis Juni")],
  ["hdhhhddd", "im März und von Mai bis Juli halbschattig, im April und von August bis Oktober schattig"],
  ["sdhhdsss", "im März und von August bis Oktober sonnig, Mai und Juni halbschattig, im April und Juli schattig"],
]) wortlaut(`Band ${muster}`, T.bandSatz(band(muster)), soll);

// Hin und zurück: Aus dem Satz lesen wir wieder ab, welcher Monat welche Stufe
// hat. Das muss bei jedem möglichen Band genau das Band ergeben.
function bandAusSatz(satz, stufen) {
  const ergebnis = new Map();
  const teile = satz.match(new RegExp(`.+? (?:${stufen.map((s) => s.name).join("|")})(?=, |$)`, "g")) || [];
  for (const teil of teile) {
    const text = teil.replace(/^, /, "");
    const stufe = text.slice(text.lastIndexOf(" ") + 1);
    const wann = text.slice(0, text.lastIndexOf(" ")).replace(/\b(im|von) /g, "");
    for (const stueck of wann.split(/, | und /)) {
      const [von, bis = von] = stueck.split(" bis ").map((m) => T.MONATE.indexOf(m) + 1);
      for (let m = von; m <= bis; m++) {
        if (ergebnis.has(m)) return "doppelt";
        ergebnis.set(m, stufe);
      }
    }
  }
  return MONATE.map((m) => ergebnis.get(m) || "fehlt").join(",");
}
for (const [name, s] of [["drei", S], ["vier", mitVier]]) {
  const namen = s.stufen.map((stufe) => stufe.name);
  const anzahl = namen.length ** 8;
  const falsch = [];
  let laengster = "";
  for (let n = 0; n < anzahl; n += name === "vier" ? 7 : 1) {
    const b = MONATE.map((monat, i) => ({ monat, stufe: namen[Math.floor(n / namen.length ** i) % namen.length] }));
    const satz = T.bandSatz(b, s);
    if (bandAusSatz(satz, s.stufen) !== b.map((f) => f.stufe).join(",")) falsch.push(satz);
    if (satz.length > laengster.length) laengster = satz;
  }
  pruefe(`${name} Stufen: alle ${name === "vier" ? "geprüften (jedes 7. von " + anzahl + ")" : anzahl} Bänder – der Satz sagt genau, was das Band zeigt`, falsch.length === 0, falsch.slice(0, 2).join(" | "));
  if (name === "drei") pruefe("… und keiner ist länger als der in LAENGSTE_TEXTE", laengster.length <= Math.max(...T.LAENGSTE_TEXTE.steckbrief.jahr.map((x) => x.length)), `${laengster.length} Zeichen: ${laengster}`);
}

// -------------------------------------------------------------------------
abschnitt("6. Tageszeit und Abendsonne");
// -------------------------------------------------------------------------
const tz = (morgens, mittags, nachmittags) => ({ morgens, mittags, nachmittags });
for (const [t, soll] of [
  [tz(2, 4, 3), "Sonne morgens, mittags und nachmittags"],
  [tz(2, 2, 0.9), "Sonne morgens und mittags"],
  [tz(0, 2, 3), "Sonne mittags und nachmittags"],
  [tz(2, 0.99, 2), "Sonne morgens und nachmittags, nicht mittags"],
  [tz(3, 0, 0), "Sonne nur morgens"],
  [tz(0.5, 1, 0.5), "Sonne nur mittags"],
  [tz(0, 0, 5), "Sonne nur nachmittags"],
  [tz(0.9, 0.9, 0.9), "Zu keiner Tageszeit eine volle Stunde Sonne"],
]) wortlaut(`${t.morgens} / ${t.mittags} / ${t.nachmittags} h`, T.tageszeitText(t), soll);
pruefe("eine Tageszeit zählt ab genau 1 Stunde", T.tageszeitText(tz(1, 0, 0)) === "Sonne nur morgens" && T.tageszeitText(tz(1, 0.999, 1)) === "Sonne morgens und nachmittags, nicht mittags");

const stelle = (mehr = {}) => ({ stunden: 4.2, stufe: "halbschattig", andere: null, tageszeit: tz(2, 2.2, 0), letzteSonne: 0, band: [], unterKrone: false, ...mehr });
const abend = (letzteSonne, tageszeit = tz(2, 4, 3)) => T.stelleKarte(stelle({ letzteSonne, tageszeit })).abend;
wortlaut("20:04 Uhr", abend(20 * 60 + 4), "Im Sommer letzte Sonne gegen 20 Uhr");
wortlaut("19:20 Uhr, auf halbe Stunden", abend(19 * 60 + 20), "Im Sommer letzte Sonne gegen 19:30 Uhr");
wortlaut("20:50 Uhr", abend(20 * 60 + 50), "Im Sommer letzte Sonne gegen 21 Uhr");
wortlaut("15:01 Uhr", abend(15 * 60 + 1), "Im Sommer letzte Sonne gegen 15 Uhr");
pruefe("nach 15 Uhr keine Sonne mehr (0) oder nur bis 15 Uhr: kein Satz", abend(0) === "" && abend(15 * 60) === "" && abend(NaN) === "" && abend(undefined) === "");
wortlaut("Nennt der Satz davor den Nachmittag nicht, heißt es", abend(20 * 60, tz(3, 0, 0.4)), "Im Sommer auch später, bis etwa 20 Uhr");
pruefe("… auch nach „morgens und mittags“; nach „nur nachmittags“ und ganz ohne Tageszeit bleibt es beim gewöhnlichen Satz", abend(1200, tz(2, 2, 0)) === "Im Sommer auch später, bis etwa 20 Uhr" && abend(1200, tz(0, 0, 3)) === "Im Sommer letzte Sonne gegen 20 Uhr" && abend(1200, tz(0.9, 0.9, 0.9)) === "Im Sommer letzte Sonne gegen 20 Uhr");

// -------------------------------------------------------------------------
abschnitt("7. Die Karte „Stelle“");
// -------------------------------------------------------------------------
{
  // Das Beispiel der Skizze: südlich der Walnuss, Sonne morgens und mittags
  const karte = T.stelleKarte(stelle(), { zeitraum: "gartenjahr", objekt: { art: "flaeche", typ: "rasen", typName: "Rasen" }, stand: JUNI });
  for (const [feld, soll] of Object.entries({
    titel: "Hier: rund 4 Stunden Sonne am Tag",
    stufe: "halbschattig",
    zeile: "halbschattig · April bis September",
    andereKurz: "",
    andereLang: "",
    tageszeit: "Sonne morgens und mittags",
    abend: "",
    krone: "",
    liegtIn: "Liegt in: Rasen ›",
    fuss: "Klarer Tag gerechnet · Höhen: Stand Juni 2024",
  })) wortlaut(`Beispiel der Skizze, ${feld}`, karte[feld], soll);
}
{
  const karte = T.stelleKarte(stelle({ andere: { zeitraum: "sommer", stufe: "sonnig" } }));
  wortlaut("anders im Hochsommer, in der Zeile", `${karte.zeile} · ${karte.andereKurz}`, "halbschattig · April bis September · im Hochsommer sonnig");
  wortlaut("… als eigene Zeile", karte.andereLang, "Im Hochsommer (Juni, Juli): sonnig");
  const sommer = T.stelleKarte(stelle({ stunden: 7.2, andere: { zeitraum: "gartenjahr", stufe: "halbschattig" } }), { zeitraum: "sommer" });
  wortlaut("im Zeitraum „Sommer“ umgekehrt", `${sommer.zeile} · ${sommer.andereKurz}`, "sonnig · Juni und Juli · übers Gartenjahr halbschattig");
  wortlaut("… als eigene Zeile", sommer.andereLang, "Übers Gartenjahr: halbschattig");
  const dieselbe = T.stelleKarte(stelle({ andere: { zeitraum: "sommer", stufe: "halbschattig" } }));
  pruefe("dieselbe Stufe in der anderen Lesart wird nicht genannt", dieselbe.andereKurz === "" && dieselbe.andereLang === "");
  pruefe("ein Tipp in ein Gebäude oder daneben (stelle liefert null): keine Karte", T.stelleKarte(null) === null);
}
{
  const karte = T.stelleKarte(stelle({ stunden: 0.4, tageszeit: tz(0, 0, 0.4), unterKrone: true }));
  wortlaut("unter einer Stunde, Titel", karte.titel, "Hier: kaum direkte Sonne");
  wortlaut("… statt der Tageszeit", karte.tageszeit, "Unter 1 Stunde am Tag");
  wortlaut("… unter einem Baum, der nicht im Plan steht", karte.krone, "Unter einer Baumkrone");
  wortlaut("knapp unter der Grenze", T.stelleKarte(stelle({ stunden: 5.7 })).titel, "Hier: knapp 6 Stunden Sonne am Tag");
  wortlaut("eine Stunde (Einzahl)", T.stelleKarte(stelle({ stunden: 1.2 })).titel, "Hier: rund 1 Stunde Sonne am Tag");
}
wortlaut("Knopf zum Steckbrief, mit Namen", T.liegtText({ art: "flaeche", typ: "beet", name: "Kräuterbeet", typName: "Beet" }), "Liegt in: Kräuterbeet ›");
wortlaut("… unter einem Baum", T.liegtText({ art: "kreis", typ: "baum", name: "Walnuss" }), "Liegt unter: Walnuss ›");
wortlaut("… Baum des Nachbarn, ohne Namen", T.liegtText({ art: "kreis", typ: "nachbarbaum" }), "Liegt unter: Nachbarbaum ›");
wortlaut("… an der Hecke", T.liegtText({ art: "linie", typ: "hecke" }), "Liegt an: Hecke ›");
wortlaut("… langer Name, gekürzt wie auf dem Etikett", T.liegtText({ art: "flaeche", typ: "beet", name: "Das Staudenbeet vor der Südterrasse" }), "Liegt in: Das Staudenbeet vor… ›");
pruefe("auf noch offener Fläche und auf einem Nachbarhaus kein Knopf", T.liegtText({ offen: true, art: "flaeche", typ: "offen" }) === "" && T.liegtText({ nachbarhaus: true, art: "flaeche" }) === "" && T.liegtText(null) === "");
pruefe("nennt der Knopf schon den Baum, fehlt „Unter einer Baumkrone“ (eine Zeile weniger am kleinen iPhone)", T.stelleKarte(stelle({ unterKrone: true }), { objekt: { art: "kreis", typ: "baum" } }).krone === "" && T.stelleKarte(stelle({ unterKrone: true }), { objekt: { art: "flaeche", typ: "beet" } }).krone === "Unter einer Baumkrone");
wortlaut("ohne Datum der Höhen", T.fussText(null), "Klarer Tag gerechnet");
pruefe("der Stand heißt wie bei den Vorschlägen („Sept. 2024“)", Array.from({ length: 12 }, (_, i) => `2024-${String(i + 1).padStart(2, "0")}-15`).every((d) => T.fussText(d) === `Klarer Tag gerechnet · Höhen: ${V.standAngabe({ objekt: { herkunft: { stand: d } } })}`));

// -------------------------------------------------------------------------
abschnitt("8. Der Steckbrief");
// -------------------------------------------------------------------------
const flaeche = (mehr = {}) => ({ mittel: 8.1, unten: 7.2, oben: 8.9, stufe: "sonnig", anteile: { sonnig: 1, halbschattig: 0, schattig: 0 }, andere: null, band: band("hssssssh"), tageszeit: tz(2, 3, 3), letzteSonne: 1200, anteilUnterKrone: 0, anteilUnterH: 0, ...mehr });
const zeileSonne = (mehr, zeitraum = "gartenjahr") => T.sonneText(flaeche(mehr), zeitraum);
wortlaut("eine Stufe", zeileSonne(), "sonnig – rund 8 Stunden am Tag (April bis September)");
wortlaut("… mit Spanne ab 2 Stunden", zeileSonne({ unten: 7, oben: 9 }), "sonnig – rund 8 Stunden am Tag (April bis September), je nach Stelle 7 bis 9 Stunden");
wortlaut("… im Hochsommer anders", zeileSonne({ mittel: 5.1, unten: 4.2, oben: 5.8, stufe: "halbschattig", andere: { zeitraum: "sommer", stufe: "sonnig" } }), "halbschattig – rund 5 Stunden am Tag (April bis September); im Hochsommer sonnig");
wortlaut("… im Hochsommer dieselbe Stufe: Sie steht nicht doppelt da", zeileSonne({ andere: { zeitraum: "sommer", stufe: "sonnig" } }), "sonnig – rund 8 Stunden am Tag (April bis September)");
wortlaut("… im Zeitraum „Sommer“", zeileSonne({ andere: { zeitraum: "gartenjahr", stufe: "halbschattig" } }, "sommer"), "sonnig – rund 8 Stunden am Tag (Juni und Juli); übers Gartenjahr halbschattig");
wortlaut("mehrere Stufen", zeileSonne({ mittel: 4.4, unten: 2.2, oben: 7.1, stufe: null, anteile: { sonnig: 0.2, halbschattig: 0.6, schattig: 0.2 } }), "2 bis 7 Stunden – je nach Stelle, meist halbschattig (April bis September)");
wortlaut("… genau die Hälfte ist nicht „meist“", zeileSonne({ mittel: 4.6, unten: 1.8, oben: 7.2, stufe: null, anteile: { sonnig: 0.5, halbschattig: 0, schattig: 0.5 } }), "2 bis 7 Stunden – je nach Stelle, teils sonnig, teils schattig (April bis September)");
wortlaut("… keine mit der Hälfte: „meist“ wäre falsch", zeileSonne({ mittel: 4.4, unten: 1.2, oben: 8, stufe: null, anteile: { sonnig: 0.4, halbschattig: 0.35, schattig: 0.25 } }), "1 bis 8 Stunden – je nach Stelle, teils sonnig, teils halbschattig, teils schattig (April bis September)");
wortlaut("… ein schmaler Rand (12 %) wird nicht genannt", zeileSonne({ mittel: 5, unten: 3, oben: 8, stufe: null, anteile: { sonnig: 0.45, halbschattig: 0.43, schattig: 0.12 } }), "3 bis 8 Stunden – je nach Stelle, teils sonnig, teils halbschattig (April bis September)");
wortlaut("drei Viertel sonnig, der Rest tief im Schatten: Das Mittel (4,8 h) passte nicht zu „sonnig“ – auch nicht zu „meist sonnig“", zeileSonne({ mittel: 4.8, unten: 0.6, oben: 6.4, stufe: "sonnig", anteile: { sonnig: 0.75, halbschattig: 0, schattig: 0.25 } }), "bis zu 6 Stunden – je nach Stelle, teils sonnig, teils schattig (April bis September)");
wortlaut("… ebenso, wenn gut die Hälfte sonnig ist", zeileSonne({ mittel: 4.1, unten: 0.6, oben: 6.8, stufe: null, anteile: { sonnig: 0.55, halbschattig: 0.05, schattig: 0.4 } }), "bis zu 7 Stunden – je nach Stelle, teils sonnig, teils schattig (April bis September)");
wortlaut("… und wenn daneben jede Stufe nur ein Rand ist: Es gelten die Enden der Spanne", zeileSonne({ mittel: 5, unten: 3.4, oben: 6.4, stufe: "sonnig", anteile: { sonnig: 0.76, halbschattig: 0.14, schattig: 0.1 } }), "3 bis 6 Stunden – je nach Stelle, teils sonnig, teils halbschattig (April bis September)");
wortlaut("… liegt fast alles in einer Stufe, und ein paar Ausreißer verschieben das Mittel: Dann stimmt „meist“", zeileSonne({ mittel: 5.8, unten: 6.1, oben: 7.4, stufe: "sonnig", anteile: { sonnig: 0.92, halbschattig: 0, schattig: 0.08 } }), "6 bis 7 Stunden – je nach Stelle, meist sonnig (April bis September)");
wortlaut("knapp um die Grenze (60 % mit 5,8 h, 40 % mit 6,2 h): nicht „rund 6 Stunden, meist halbschattig“", zeileSonne({ mittel: 5.96, unten: 5.8, oben: 6.2, stufe: null, anteile: { sonnig: 0.4, halbschattig: 0.6, schattig: 0 } }), "rund 6 Stunden am Tag (April bis September), teils sonnig, teils halbschattig");
wortlaut("ein paar Ausreißer heben das Mittel über die Grenze: Es gilt die Spanne", zeileSonne({ mittel: 6.6, unten: 5.6, oben: 5.9, stufe: "halbschattig", anteile: { sonnig: 0.08, halbschattig: 0.92, schattig: 0 } }), "halbschattig – knapp 6 Stunden am Tag (April bis September)");
wortlaut("unter einer Stunde", zeileSonne({ mittel: 0.4, unten: 0, oben: 0.8, stufe: "schattig", anteile: { sonnig: 0, halbschattig: 0, schattig: 1 } }), "schattig – kaum direkte Sonne (unter 1 Stunde am Tag, April bis September)");

wortlaut("Tageszeit mit Abendsonne", T.tageszeitZeile(flaeche()), "Sonne morgens, mittags und nachmittags; im Sommer letzte Sonne gegen 20 Uhr");
wortlaut("… ohne", T.tageszeitZeile(flaeche({ letzteSonne: 0, tageszeit: tz(2, 3, 0) })), "Sonne morgens und mittags");
wortlaut("… am Nachmittag nur im Sommer", T.tageszeitZeile(flaeche({ tageszeit: tz(3, 0, 0.5) })), "Sonne nur morgens; im Sommer auch später, bis etwa 20 Uhr");
wortlaut("… kaum Sonne, aber sommerabends", T.tageszeitZeile(flaeche({ mittel: 0.7, tageszeit: tz(0, 0, 0.7), letzteSonne: 1230 })), "Im Sommer letzte Sonne gegen 20:30 Uhr");
pruefe("… kaum Sonne, auch sommerabends keine: keine Zeile", T.tageszeitZeile(flaeche({ mittel: 0.7, tageszeit: tz(0, 0, 0.7), letzteSonne: 0 })) === "");

{
  // Das Kräuterbeet der Skizze
  const zeilen = T.steckbriefZeilen(flaeche({ unten: 7, oben: 9 }), { art: "flaeche", typ: "beet", name: "Kräuterbeet" }, { zeitraum: "gartenjahr", stand: JUNI });
  pruefe("Kräuterbeet der Skizze: Sonne, Übers Jahr (Band und Satz), Tageszeit, Hinweis, klarer Tag", gleich(zeilen, [
    ["Sonne", "sonnig – rund 8 Stunden am Tag (April bis September), je nach Stelle 7 bis 9 Stunden"],
    ["Übers Jahr", { band: band("hssssssh"), satz: "April bis September sonnig, im März und Oktober halbschattig" }],
    ["Tageszeit", "Sonne morgens, mittags und nachmittags; im Sommer letzte Sonne gegen 20 Uhr"],
    ["", "Genug Sonne für Fruchtgemüse wie Tomaten – es braucht meist 6 Stunden und mehr."],
    ["", "Klarer Tag gerechnet · Höhen: Stand Juni 2024"],
  ]), JSON.stringify(zeilen));
  const baum = T.steckbriefZeilen(flaeche({ mittel: 2.2, unten: 1.8, oben: 2.4, stufe: "schattig", anteilUnterKrone: 1 }), { art: "kreis", typ: "baum", name: "Walnuss" }, { stand: JUNI });
  pruefe("bei einem Baum heißt die Zeile „Sonne darunter“ (gerechnet ist der Boden) – ohne Hinweis zur eigenen Krone", baum[0][0] === "Sonne darunter" && baum[0][1] === "schattig – rund 2 Stunden am Tag (April bis September)" && !baum.some(([, wert]) => /trockener/.test(wert)), JSON.stringify(baum));
  const neu = T.steckbriefZeilen(flaeche({ neu: true }), { art: "kreis", typ: "baum", name: "Linde" }, { stand: JUNI });
  pruefe("ein Baum, den das Höhenmodell nicht kennt: „Sonne“ (gerechnet ist es ohne ihn) – und ein Satz sagt, dass sein Schatten fehlt", neu[0][0] === "Sonne" && neu[0][1] === "sonnig – rund 8 Stunden am Tag (April bis September)" && gleich(neu.slice(-2), [["", "Das Höhenmodell kennt diesen Baum nicht (vielleicht neu gepflanzt) – sein Schatten ist nicht mitgerechnet."], ["", "Klarer Tag gerechnet · Höhen: Stand Juni 2024"]]) && !neu.some(([wovon]) => wovon === "Sonne darunter") && !baum.some(([, wert]) => /kennt diesen Baum/.test(wert)), JSON.stringify(neu));
  pruefe("ein Gebäude oder eine Linie (objektSonne liefert null): keine Zeilen", gleich(T.steckbriefZeilen(null, { art: "linie", typ: "zaun" }), []));
}

const hinweise = (mehr, objekt, optionen = {}) => T.objektHinweise(flaeche(mehr), { art: "flaeche", ...objekt }, { zeitraum: "gartenjahr", ...optionen });
wortlaut("Rasen, ein Drittel unter 4 Stunden", hinweise({ anteilUnterH: 0.33 }, { typ: "rasen" })[0], "Für Rasen knapp: Unter rund 4 Stunden wird er lückig und moosig – hier auf etwa einem Drittel der Fläche.");
for (const [a, soll] of [[0.15, "auf etwa einem Fünftel der Fläche"], [0.25, "auf etwa einem Viertel der Fläche"], [0.3, "auf etwa einem Drittel der Fläche"], [0.45, "auf etwa der Hälfte der Fläche"], [0.6, "auf etwa zwei Dritteln der Fläche"], [0.75, "auf etwa drei Vierteln der Fläche"], [0.84, "auf etwa drei Vierteln der Fläche"], [0.85, "auf fast der ganzen Fläche"], [0.95, "auf der ganzen Fläche"], [1, "auf der ganzen Fläche"]]) wortlaut(`Anteil ${String(a).replace(".", ",")}`, T.anteilText(a), soll);
pruefe("… nur ein schmaler Rand (14 %): kein Hinweis; ab 15 % schon", hinweise({ anteilUnterH: 0.14 }, { typ: "rasen" }).length === 0 && hinweise({ anteilUnterH: 0.15 }, { typ: "rasen" }).length === 1);
pruefe("Beet: „Genug Sonne …“ genau ab 6 Stunden im Mittel und nur als „sonnig“", hinweise({ mittel: 6 }, { typ: "beet" }).length === 1 && hinweise({ mittel: 5.99 }, { typ: "beet" }).length === 0 && hinweise({ mittel: 6.2, stufe: null }, { typ: "beet" }).length === 0 && hinweise({ mittel: 6.2, stufe: "halbschattig" }, { typ: "beet" }).length === 0);
pruefe("Gemüse- und Rasen-Hinweis stehen nur, wo sie hingehören: nicht bei der Terrasse, nicht beim Rasen bzw. Beet", hinweise({ anteilUnterH: 1 }, { typ: "terrasse" }).length === 0 && hinweise({ anteilUnterH: 1, mittel: 2, stufe: "schattig" }, { typ: "beet" }).length === 0 && hinweise({}, { typ: "rasen" }).length === 0);
pruefe("… und nur im Zeitraum, mit dem der Plan aufgeht (im „Herbst“ widerspräche „Genug Sonne für Tomaten“ der Zeile darüber)", hinweise({}, { typ: "beet" }, { zeitraum: "herbst" }).length === 0 && hinweise({ anteilUnterH: 1 }, { typ: "rasen" }, { zeitraum: "sommer" }).length === 0);
wortlaut("ganz unter einer Krone, mit Namen", hinweise({ anteilUnterKrone: 0.9, stufe: "schattig" }, { typ: "beet" }, { baeume: ["Walnuss"] })[0], "Unter der Krone von „Walnuss“ – der Boden bleibt dort trockener.");
wortlaut("… ohne Namen", hinweise({ anteilUnterKrone: 0.75 }, { typ: "rasen" })[0], "Unter einer Baumkrone – der Boden bleibt dort trockener.");
wortlaut("… nur zum Teil, zwei Bäume", hinweise({ anteilUnterKrone: 0.74 }, { typ: "rasen" }, { baeume: ["Walnuss", "Apfelbaum"] })[0], "Zum Teil unter den Kronen von „Walnuss“ und „Apfelbaum“ – der Boden bleibt dort trockener.");
pruefe("… unter einem Viertel, auf Terrasse und Weg: kein Hinweis", hinweise({ anteilUnterKrone: 0.24 }, { typ: "rasen" }).length === 0 && ["terrasse", "weg", "pool", "gewaechshaus"].every((typ) => hinweise({ anteilUnterKrone: 1 }, { typ }).length === 0));
pruefe("… in jedem Zeitraum (die Krone bleibt)", hinweise({ anteilUnterKrone: 1 }, { typ: "rasen" }, { zeitraum: "herbst" }).length === 1);

// -------------------------------------------------------------------------
abschnitt("9. Legende, Laden, Hinweise, Fehler");
// -------------------------------------------------------------------------
T.stufenZeilen().forEach((zeile, i) => wortlaut(`Legende, Stufe ${i + 1}`, zeile, ["sonnig – ab 6 Std.", "halbschattig – 3 bis 6 Std.", "schattig – unter 3 Std."][i]));
const legende = T.legendeSaetze({ zeitraum: "gartenjahr", stand: JUNI });
[
  "Direkte Sonne an einem klaren Tag, Mittel April bis September.",
  "Gezählt werden Stunden, nicht die Kraft der Sonne. Ganz flache Sonne kurz nach Aufgang und vor Untergang zählt nicht mit.",
  "Morgens = bis 11 Uhr, mittags = 11 bis 15 Uhr, nachmittags = ab 15 Uhr.",
  "Laubbäume ab Mai mit Laub, vorher kahl. Hecken immer dicht.",
  "Gebäude: keine Angabe.",
  "Gerechnet wie auf ebenem Grund – am Hang stimmen die Stunden weniger genau.",
  "Einzelne Nadelbäume werfen auch im Frühling vollen Schatten – das erkennt Grünriss noch nicht.",
  "Höhen: Stand Juni 2024 – Bäume sind seitdem gewachsen, manche vielleicht gefällt.",
  "Höhen: Geobasis NRW, Stand Juni 2024 · Gebäude: Kataster",
].forEach((soll, i) => wortlaut(`Satz ${i + 1} unter der Legende`, legende[i], soll));
pruefe("… genau diese neun, ohne weitere Hinweise", legende.length === 9);
wortlaut("zählt auch die flache Sonne (minHoehe 0), fehlt der Zusatz", T.LEGENDE.stunden({ ...S, minHoehe: 0 }), "Gezählt werden Stunden, nicht die Kraft der Sonne.");
wortlaut("Legende im Frühling", T.LEGENDE.direkt("fruehling"), "Direkte Sonne an einem klaren Tag, Mittel März und April.");
wortlaut("Quelle ohne Datum", T.LEGENDE.quelle(null), "Höhen: Geobasis NRW · Gebäude: Kataster");
pruefe("ohne Kataster steht es auch nicht bei den Quellen; ohne Datum kein Satz zum Alter der Höhen", ["ohne-gebaeude", { art: "ohne-gebaeude" }].every((h) => T.legendeSaetze({ stand: JUNI, hinweise: [h] }).at(-1) === "Höhen: Geobasis NRW, Stand Juni 2024") && !T.legendeSaetze({}).some((x) => /gewachsen/.test(x)));
pruefe("… dann auch nicht „Gebäude: keine Angabe.“ (ein Haus, das nicht im Plan steht, hat dort eine Farbe) – der Hinweis dazu steht da", ["ohne-gebaeude", { art: "ohne-gebaeude" }].every((h) => { const saetze = T.legendeSaetze({ stand: JUNI, hinweise: [h] }); return saetze.length === 9 && !saetze.includes("Gebäude: keine Angabe.") && saetze.some((x) => x.startsWith("Ohne die Gebäude des Katasters")); }) && T.legendeSaetze({ stand: JUNI, hinweise: ["gebaeude-unvollstaendig"] }).includes("Gebäude: keine Angabe."));
pruefe("„Skizze | Sauber“ in der Legende", gleich([T.LEGENDE.stil, T.LEGENDE.skizze, T.LEGENDE.sauber], ["Stil", "Skizze", "Sauber"]));

wortlaut("Laden, Höhen", T.LADEN.hoehen, "Höhen werden geladen …");
wortlaut("… Gebäude", T.LADEN.gebaeude, "Gebäude werden geladen …");
wortlaut("… Rechnen mit Fortschritt (4 von 10 Tagen)", T.LADEN.sonne(4, 10), "Sonne wird berechnet … 40 %");
wortlaut("… ohne", T.LADEN.sonne(), "Sonne wird berechnet …");
wortlaut("… Boden", T.LADEN.boden, "Bodenkarte wird geladen …");
pruefe("… am Anfang „0 %“, am Ende „100 %“, dazwischen ganze Prozent", T.LADEN.sonne(0, 16).endsWith("… 0 %") && T.LADEN.sonne(16, 16).endsWith("… 100 %") && T.LADEN.sonne(1, 16).endsWith("… 6 %"));

const einHinweis = (hinweis, angaben = {}) => {
  const texte = T.hinweisTexte([hinweis], angaben);
  return texte.find((x) => !/ebenem Grund|Nadelbäume|gewachsen/.test(x));
};
for (const [hinweis, angaben, soll] of [
  ["grob", {}, "Grobe Höhen: Der Dienst lieferte nur Höhenklassen – die Stunden liegen oft etwa eine halbe Stunde daneben, meist zu schattig."],
  ["ohne-gebaeude", {}, "Ohne die Gebäude des Katasters gerechnet: Unter und neben Bäumen zeigt der Plan zu viel Schatten, vor allem im Frühling. Häuser, die nicht eingezeichnet sind, erscheinen als schattige Fläche."],
  ["gebaeude-unvollstaendig", {}, "Sehr viele Gebäude in der Nähe: Weiter als 15 m vom Grundstück rechnet Grünriss alles Hohe als massiv – Bäume dort werfen eher zu viel Schatten."],
  [{ art: "hoehen-luecke", imGarten: true }, {}, "Im Höhenmodell fehlt ein Stück deines Gartens: Die Stelle bleibt im Plan ohne Farbe, und Bäume dort werfen keinen Schatten."],
  [{ art: "hoehen-luecke", imGarten: false }, {}, "Im Höhenmodell fehlt ein Stück der Umgebung: Bäume dort werfen im Plan keinen Schatten."],
  ["neue-pflanzen", {}, "Bäume und Hecken, die das Höhenmodell nicht kennt (etwa neu gepflanzte), werfen im Plan keinen Schatten."],
  ["rand-gekuerzt", { rand: 37.5 }, "Großes Grundstück: Schatten von weiter als 37 m fehlen."],
  ["ohne-laub", { stand: "2025-03-11" }, "Höhen wohl ohne Laub gemessen (März 2025) – der Schatten der Bäume ist eher zu schwach."],
  ["ohne-laub", { stand: "2025-11-20" }, "Höhen wohl ohne Laub gemessen (Nov. 2025) – der Schatten der Bäume ist eher zu schwach."],
  ["zaeune", {}, "Zäune zählen noch nicht mit – Grünriss weiß nicht, ob sie blickdicht sind."],
  [{ art: "ohne-hoehe", typ: "haus", hoehe: 7 }, {}, "Haus fehlt im Höhenmodell (wohl neu gebaut) – sein Schatten ist mit angenommenen 7 m gerechnet."],
  [{ art: "ohne-hoehe", typ: "garage", hoehe: 2.5 }, {}, "Garage fehlt im Höhenmodell (wohl neu gebaut) – ihr Schatten ist mit angenommenen 2,5 m gerechnet."],
  [{ art: "ohne-hoehe", typ: "gartenhaus", name: "Werkstatt", hoehe: 2.5 }, {}, "Werkstatt fehlt im Höhenmodell (wohl neu gebaut) – der Schatten ist mit angenommenen 2,5 m gerechnet."],
  ["ohne-hoehe", {}, "Ein Gebäude fehlt im Höhenmodell (wohl neu gebaut) – sein Schatten ist mit einer angenommenen Höhe gerechnet."],
  [{ art: "rand-gekuerzt", rand: 41 }, {}, "Großes Grundstück: Schatten von weiter als 41 m fehlen."],
]) wortlaut(`Hinweis ${typeof hinweis === "string" ? hinweis : `${hinweis.art} (${hinweis.typ || JSON.stringify(hinweis)})`}`, einHinweis(hinweis, angaben), soll);
wortlaut("mehrere Gebäude ohne Höhe (Neubaugebiet)", T.hinweisTexte([{ art: "ohne-hoehe", typ: "haus", hoehe: 7 }, { art: "ohne-hoehe", typ: "garage", hoehe: 2.5 }])[0], "2 Gebäude fehlen im Höhenmodell (wohl neu gebaut) – ihr Schatten ist mit angenommenen Höhen gerechnet (Haus 7 m, sonst 2,5 m).");
pruefe("„sein“ oder „ihr“ Schatten passt zu jedem Gebäude-Typ", ["haus", "gartenhaus", "carport"].every((typ) => / – sein Schatten /.test(einHinweis({ art: "ohne-hoehe", typ, hoehe: 7 }))) && ["garage", "ueberdachung"].every((typ) => / – ihr Schatten /.test(einHinweis({ art: "ohne-hoehe", typ, hoehe: 7 }))));
{
  const alle = T.hinweisTexte(["zaeune", "neue-pflanzen", "ohne-laub", "grob", "unbekannt", "keine-hoehen", "constructor"], { stand: "2025-03-11" });
  pruefe("feste Reihenfolge, Unbekanntes und „keine-hoehen“ (ein Fehler) übergangen", gleich(alle.map((x) => x.split(" ")[0]), ["Grobe", "Bäume", "Höhen", "Zäune", "Gerechnet", "Einzelne", "Höhen:"]), JSON.stringify(alle));
  pruefe("jeder Hinweis aus dem Bauplan hat seinen Satz", gleich(Object.keys(T.HINWEISE).sort(), ["gebaeude-unvollstaendig", "grob", "hang", "hoehen-luecke", "nadelbaeume", "neue-pflanzen", "ohne-gebaeude", "ohne-hoehe", "ohne-laub", "rand-gekuerzt", "stand", "zaeune"]));
}

wortlaut("Fehler: Höhenmodell nicht erreichbar", T.fehlerText("sonne", "nicht-erreichbar"), "Das Höhenmodell ist gerade nicht erreichbar – die Sonne lässt sich jetzt nicht berechnen. Bitte später noch einmal.");
wortlaut("… zu wenige Höhen", T.fehlerText("sonne", "keine-hoehen"), "Für dein Grundstück liefert das Höhenmodell gerade zu wenige Höhen – die Sonne lässt sich nicht berechnen. Bitte später noch einmal.");
wortlaut("… ohne Netz", T.fehlerText("sonne", "keine-hoehen", { ohneNetz: true }), "Für die Sonne braucht Grünriss das Höhenmodell des Landes – gerade gibt es keine Verbindung.");
wortlaut("… zu groß (wie bei der Suche nach Bäumen: 469 m)", T.fehlerText("sonne", "zu-gross"), "Für so ein großes Grundstück rechnet Grünriss keine Sonnenkarte (höchstens 469 m je Seite).");
pruefe("… dieselbe Zahl wie in der Leiste des Editors (vorschlaege.js)", /höchstens 469 m je Seite/.test(V.LEISTE.zuGross) && /höchstens 469 m je Seite/.test(T.FEHLER.sonne["zu-gross"]));
wortlaut("… beim Rechnen", T.fehlerText("sonne", "rechnen"), "Die Sonne ließ sich nicht berechnen – bitte die Seite neu laden.");
pruefe("… zu groß bleibt zu groß, auch ohne Netz; selbst abgebrochen: kein Text; unerwarteter Grund: wie beim Rechnen", T.fehlerText("sonne", "zu-gross", { ohneNetz: true }) === T.FEHLER.sonne["zu-gross"] && T.fehlerText("sonne", "abgebrochen") === "" && T.fehlerText("boden", "abgebrochen") === "" && T.fehlerText("sonne", "kein-grundstueck") === T.FEHLER.sonne.rechnen);

// -------------------------------------------------------------------------
abschnitt("10. Andere Antworten der Nutzerin: ein Wert, alle Texte");
// -------------------------------------------------------------------------
{
  // F3 b: vier Stufen
  pruefe("F3 b – vier Stufen in der Legende", gleich(T.stufenZeilen(mitVier), ["sonnig – ab 6 Std.", "halbsonnig – 4 bis 6 Std.", "halbschattig – 2 bis 4 Std.", "schattig – unter 2 Std."]), JSON.stringify(T.stufenZeilen(mitVier)));
  pruefe("… „knapp 4“ und „knapp 2“ an den neuen Grenzen, „rund 3“ statt „knapp 3“", T.stundenText(3.7, mitVier) === "knapp 4 Stunden" && T.stundenText(1.6, mitVier) === "knapp 2 Stunden" && T.stundenText(2.7, mitVier) === "rund 3 Stunden" && T.stufeVon(4.5, mitVier) === "halbsonnig");
  // F2 b: beim Öffnen der Sommer; F2 c: einzelne Monate
  const sommer = { ...S, zeitraumBeimOeffnen: "sommer" };
  pruefe("F2 b – beim Öffnen der Sommer: Rasen- und Gemüse-Hinweis stehen dann dort", T.objektHinweise(flaeche(), { art: "flaeche", typ: "beet" }, { zeitraum: "sommer" }, sommer).length === 1 && T.objektHinweise(flaeche(), { art: "flaeche", typ: "beet" }, { zeitraum: "gartenjahr" }, sommer).length === 0);
  const monate = { ...S, zeitraeume: { ...S.zeitraeume, mai: [5] } };
  pruefe("F2 c – ein einzelner Monat im Menü heißt wie der Monat", gleich(T.zeitraumTexte(monate).mai, { name: "Mai", monate: "Mai" }) && T.LEGENDE.direkt("mai", monate) === "Direkte Sonne an einem klaren Tag, Mittel Mai.");
  pruefe("die Grenze für Tomaten ist ein eigener Wert: ab 7 Stunden, obwohl „sonnig“ ab 6 beginnt", [[7, 1], [6.9, 0]].every(([mittel, anzahl]) => T.objektHinweise(flaeche({ mittel }), { art: "flaeche", typ: "beet" }, { zeitraum: "gartenjahr" }, { ...S, fruchtgemueseAbH: 7 }).length === anzahl));
  // Immer belaubt (Festlegung I lässt sich umstoßen)
  pruefe("immer mit Laub (tauKahl wie tauBelaubt): Die Legende sagt es", T.LEGENDE.laub({ ...S.laub, tauKahl: S.laub.tauBelaubt }) === "Bäume immer mit Laub gerechnet. Hecken immer dicht.");
  gesehen.push(T.LEGENDE.laub({ ...S.laub, tauKahl: S.laub.tauBelaubt }), ...T.stufenZeilen(mitVier));
}

// -------------------------------------------------------------------------
abschnitt("11. Die längsten Texte zum Ausmessen");
// -------------------------------------------------------------------------
{
  const L = T.LAENGSTE_TEXTE;
  const flach = (x) => (Array.isArray(x) ? x : Object.values(x).flatMap(flach));
  pruefe("je Karte: Menü, Kopf, Stelle, Steckbrief, Legende, Laden, Fehler, Boden, Fingerprobe", gleich(Object.keys(L), ["menue", "kopf", "stelle", "steckbrief", "legende", "laden", "fehler", "boden", "fingerprobe"]) && gleich(Object.keys(L.stelle), ["titel", "zeile", "andere", "tageszeit", "abend", "krone", "liegtIn", "fuss"]) && gleich(Object.keys(L.steckbrief), ["sonne", "jahr", "tageszeit", "hinweise"]));
  const listen = [L.menue, L.kopf, ...Object.values(L.stelle), ...Object.values(L.steckbrief), L.legende, L.laden, L.fehler, L.boden, L.fingerprobe];
  pruefe("… nur Texte, keine leeren, keine doppelten", listen.every((l) => l.length > 0 && l.every((x) => typeof x === "string" && x.length > 0) && new Set(l).size === l.length), listen.map((l) => l.length).join(", "));

  pruefe("… jeder feste Satz ist dabei: der zum neuen Baum, jeder Hinweis der Legende, jeder Name einer Zeile zum Boden", L.steckbrief.hinweise.includes(T.STECKBRIEF.neuerBaum) && ["grob", { art: "hoehen-luecke", imGarten: true }, "ohne-gebaeude", "gebaeude-unvollstaendig", "neue-pflanzen", "zaeune"].every((h) => T.hinweisTexte([h]).every((satz) => L.legende.includes(satz))) && Object.values(T.BODEN.zeilen).every((name) => L.boden.includes(name)));

  // Viele Karten und Steckbriefe mit allem, was vorkommen kann – kein Text ist
  // länger als der längste seiner Liste.
  const laengster = (liste) => Math.max(...liste.map((x) => x.length));
  const zuLang = new Set();
  const messe = (liste, text, wo) => { if (text && text.length > laengster(liste)) zuLang.add(`${wo}: ${text}`); };
  const namen = ["", "Walnuss", "Das Staudenbeet vor der Südterrasse", "Wintergarten-Westwand"];
  for (let i = 0; i < 20000; i++) {
    const stunden = zufall() * 16;
    const zeitraum = Object.keys(S.zeitraeume)[i % 4];
    // (Eine andere Lesart gibt es nur beim Gartenjahr und beim Sommer.)
    const lesart = { gartenjahr: "sommer", sommer: "gartenjahr" }[zeitraum];
    const andere = lesart && zufall() < 0.7 ? { zeitraum: lesart, stufe: DREI[Math.floor(zufall() * 3)].name } : null;
    const tageszeit = tz(zufall() * 5, zufall() * 4, zufall() * 6);
    const letzteSonne = zufall() < 0.2 ? 0 : 880 + zufall() * 400;
    const stand = `2024-${String(1 + (i % 12)).padStart(2, "0")}-15`;
    const objekt = { art: ["flaeche", "kreis", "linie"][i % 3], typ: ["beet", "nachbarbaum", "hecke"][i % 3], name: namen[i % 4] };
    const karte = T.stelleKarte({ stunden, andere, tageszeit, letzteSonne, unterKrone: true }, { zeitraum, objekt, stand });
    for (const feld of ["titel", "zeile", "tageszeit", "abend", "krone", "liegtIn", "fuss"]) messe(L.stelle[feld], karte[feld], feld);
    messe(L.stelle.andere, karte.andereLang, "andere");
    const f = { ...erfundeneFlaeche(DREI), andere, tageszeit, letzteSonne };
    messe(L.steckbrief.sonne, T.sonneText(f, zeitraum), "sonne");
    messe(L.steckbrief.tageszeit, T.tageszeitZeile(f), "tageszeit");
    for (const typ of ["rasen", "beet"]) for (const satz of T.objektHinweise({ ...f, anteilUnterH: zufall(), anteilUnterKrone: zufall() }, { art: "flaeche", typ }, { zeitraum, baeume: namen.filter((n) => n && zufall() < 0.4).slice(0, 2) })) messe(L.steckbrief.hinweise, satz, "hinweise");
  }
  pruefe("20.000 erfundene Stellen und Flächen: Kein Text ist länger als der längste seiner Liste", zuLang.size === 0, [...zuLang].slice(0, 3).join(" | "));
  gesehen.push(...flach(L));
}

// -------------------------------------------------------------------------
abschnitt("12. Mit echten Ergebnissen: vom Höhenbild bis zum Satz");
// -------------------------------------------------------------------------
// Bis hier waren Stellen und Flächen erfunden. Jetzt kommen sie aus der
// Rechnung selbst, auf dem Weg der App: Höhen und Gebäude → bereiteRaster →
// rechneTage → stelle und objektSonne (sonnenkarte.js) → Texte.
{
  const rechne = (name, { gitter, parcels, gebaeude, ...dazu }) => {
    const { raster, hinweise } = KARTE.bereiteRaster(gitter, parcels, gebaeude, dazu);
    const tage = KARTE.tageFuer(KARTE.ortVon(parcels), { ziele: raster.ziele.length, jahr: 2027 });
    return { name, raster, hinweise, tage, ergebnis: SCHATTEN.rechneTage(raster, tage), stand: H.standAlsDatum(dazu.stand) };
  };
  // Ein Haus mit einem Hof zwischen hohen Wänden: von voller Sonne bis „kaum“
  K.FAELLE["hof"] = () => ({ groesse: [30, 30], objekte: [K.quader([-15, 15], [-15, -11], 12), K.quader([-15, -11], [-11, 8], 12), K.quader([3, 7], [-11, 8], 12), K.baum([11, 0], 14, 4)] });
  const lies = (datei) => readFileSync(quelle(`./daten/${datei}`));
  const [info, kataster] = ["hoehen/A_coesfeld_block.json", "erkennung/coesfeld_kataster.json"].map((datei) => JSON.parse(lies(datei)));
  const coesfeld = {
    gitter: H.gitterAusBild(await H.pngZuRgba(lies("hoehen/A_coesfeld_block.png")), H.mitGroesse(info.rahmen)),
    parcels: [kataster.flurstuecke[0]],
    gebaeude: kataster.gebaeude.map((g) => ({ ring25832: g.ring25832, typ: "haus", unterirdisch: false })),
  };
  const gaerten = [...["siedlung-sued", "siedlung-nord", "baum", "hohe-hecke", "hof"].map((name) => rechne(name, K.eingabe(name))), rechne("Coesfeld", coesfeld)];

  // Was an einer Karte nicht stimmt: je Art ein Beispiel
  const L = T.LAENGSTE_TEXTE;
  const laengster = (liste) => Math.max(...liste.map((x) => x.length));
  const sammler = () => { const arten = new Map(); return { melde: (was, wo) => { if (!arten.has(was)) arten.set(was, wo); }, arten }; };
  const alsText = ({ arten }) => [...arten].slice(0, 3).map(([was, wo]) => `${was}: ${wo}`).join(" | ");

  // --- Jede dritte Stelle jedes Gartens, in jedem Zeitraum ---
  const zeiten = Object.keys(S.zeitraeume);
  const anStellen = sammler();
  const zahl = { stellen: 0, andere: 0, letzte: 0, spaeter: 0, kaum: 0, krone: 0 };
  for (const { name, raster, ergebnis, stand } of gaerten) {
    raster.ziele.filter((_, i) => i % 3 === 0).forEach((k) => {
      const punkt = [raster.west + ((k % raster.spalten) + 0.5) * raster.zelle, raster.nord - (Math.floor(k / raster.spalten) + 0.5) * raster.zelle];
      for (const zeitraum of zeiten) {
        const hier = KARTE.stelle(ergebnis, raster, punkt, zeitraum);
        const karte = T.stelleKarte(hier, { zeitraum, stand });
        const wo = `${name}, ${zeitraum}, ${JSON.stringify(karte)}`;
        zahl.stellen++;
        // Beide Bausteine nennen dieselbe Stufe, und die Zahl im Titel gehört dazu.
        if (karte.stufe !== hier.stufe) anStellen.melde(`Stufe anders als in sonnenkarte.js (${hier.stufe})`, wo);
        if (stufeLautLegende(zahlImText(`${karte.titel} ${karte.tageszeit}`), DREI) !== hier.stufe) anStellen.melde(`Zahl passt nicht zur Stufe (${hier.stunden})`, wo);
        // Die andere Lesart steht genau dann da, wenn sie eine andere Stufe hat.
        const lesart = { gartenjahr: ["sommer", "Im Hochsommer (Juni, Juli): "], sommer: ["gartenjahr", "Übers Gartenjahr: "] }[zeitraum];
        const dort = lesart && KARTE.stelle(ergebnis, raster, punkt, lesart[0]).stufe;
        if (karte.andereLang !== (dort && dort !== hier.stufe ? lesart[1] + dort : "")) anStellen.melde(`andere Lesart (${dort})`, wo);
        // Abends: auf eine Viertelstunde genau – und nie neben „nur morgens“
        const abend = /^Im Sommer (letzte Sonne gegen|auch später, bis etwa) (\d+)(?::(30))? Uhr$/.exec(karte.abend);
        if (Boolean(abend) !== hier.letzteSonne > 0) anStellen.melde(`letzte Sonne ${hier.letzteSonne}`, wo);
        if (abend && Math.abs(60 * abend[2] + Number(abend[3] || 0) - hier.letzteSonne) > 15) anStellen.melde(`Uhrzeit der letzten Sonne (${hier.letzteSonne})`, wo);
        if (abend && abend[1].startsWith("auch") !== (/morgens|mittags/.test(karte.tageszeit) && !/nachmittags/.test(karte.tageszeit))) anStellen.melde("„auch später“", wo);
        if (/undefined|NaN|null|  /.test(Object.values(karte).join("|"))) anStellen.melde("Lücke im Text", wo);
        for (const feld of ["titel", "zeile", "tageszeit", "abend", "krone", "fuss"]) if (karte[feld].length > laengster(L.stelle[feld])) anStellen.melde(`${feld} zu lang`, wo);
        if (karte.andereLang.length > laengster(L.stelle.andere)) anStellen.melde("andere Lesart zu lang", wo);
        if (karte.andereLang) zahl.andere++;
        if (abend) zahl[abend[1].startsWith("auch") ? "spaeter" : "letzte"]++;
        if (/^Hier: kaum/.test(karte.titel)) zahl.kaum++;
        if (karte.krone) zahl.krone++;
        gesehen.push(...Object.values(karte));
      }
    });
  }
  pruefe(`${zahl.stellen} Karten „Stelle“ aus ${gaerten.length} Gärten: Stufe, Zahl, andere Lesart, letzte Sonne und Länge stimmen`, anStellen.arten.size === 0, alsText(anStellen));
  pruefe("… dabei kam alles vor: eine andere Lesart, „letzte Sonne gegen“, „auch später“, „kaum direkte Sonne“, unter einer Krone", Object.values(zahl).every((n) => n > 50), JSON.stringify(zahl));

  // --- Beete, Rasen und Bäume ---
  const anFlaechen = sammler();
  const formen = { eine: 0, meist: 0, teils: 0, andere: 0, rasen: 0, tomaten: 0, krone: 0, neu: 0, baum: 0, zeilen: 0 };
  for (const { name, raster, ergebnis, stand } of gaerten) {
    const { box, west, nord, zelle } = raster;
    const breite = (box.x1 - box.x0 + 1) * zelle, tiefe = (box.y1 - box.y0 + 1) * zelle;
    const ecke = (x, y) => K.nachLngLat([west + box.x0 * zelle + x, nord - box.y0 * zelle - y]);
    const stueck = (typ, x, y, b, t) => ({ typ, art: "flaeche", coords: [[x, y], [x + b, y], [x + b, y + t], [x, y + t], [x, y]].map((p) => ecke(...p)) });
    const objekte = [stueck("rasen", 0, 0, breite, tiefe)];
    for (let i = 0; i < 60; i++) {
      const b = 1 + zufall() * 8, t = 1 + zufall() * 5, x = zufall() * (breite - b), y = zufall() * (tiefe - t);
      objekte.push(i % 3 === 2 ? { typ: "baum", art: "kreis", center: ecke(x, y), radius: b / 2 } : stueck(i % 3 ? "rasen" : "beet", x, y, b, t));
    }
    for (const objekt of objekte) for (const zeitraum of zeiten) {
      const f = KARTE.objektSonne(ergebnis, raster, objekt, zeitraum);
      const zeilen = T.steckbriefZeilen(f, objekt, { zeitraum, stand });
      if (!f) { if (zeilen.length) anFlaechen.melde("Zeilen ohne Sonne", name); continue; } // ganz im Haus
      const wo = `${name}, ${objekt.typ}, ${zeitraum}, ${JSON.stringify(zeilen)}`;
      // Stunden (keine Minuten) und Anteile von 0 bis 1, die zueinander passen:
      // „unter 4 Stunden“ ist alles Schattige und höchstens noch das Halbschattige.
      const { schattig, sonnig } = f.anteile;
      if (!(f.mittel >= 0 && f.mittel < 17 && f.unten >= 0 && f.oben < 17)) anFlaechen.melde(`keine Stunden (${f.mittel})`, wo);
      if (!(f.anteilUnterH >= schattig - 1e-9 && f.anteilUnterH <= 1 - sonnig + 1e-9)) anFlaechen.melde(`Anteil unter 4 Stunden (${f.anteilUnterH})`, wo);
      const wert = (zeile) => (zeilen.find(([wovon]) => wovon === zeile) || [])[1];
      const sonne = wert(objekt.typ === "baum" && !f.neu ? "Sonne darunter" : "Sonne");
      const was = pruefeSatz(sonne, f, DREI);
      if (was) anFlaechen.melde(was, wo);
      const { band: monate, satz } = wert("Übers Jahr");
      // Die Zeile „Sonne“ und das Band darunter widersprechen sich nicht: Nennt
      // sie eine Stufe allein, als „meist“ oder für die andere Lesart, liegt sie
      // zwischen der hellsten und der dunkelsten Stufe der Monate, die sie meint.
      // (Meist hat ein Monat genau diese Stufe. Im Frühling kann aber der März
      // schattig sein und der April sonnig – im Mittel ist das halbschattig.)
      const nummer = (stufe) => DREI.findIndex(({ name: n }) => n === stufe);
      const imBand = (stufe, z) => { const n = monate.filter((m) => S.zeitraeume[z].includes(m.monat)).map((m) => nummer(m.stufe)); return nummer(stufe) >= Math.min(...n) && nummer(stufe) <= Math.max(...n); };
      const fuerAlles = (/^(\S+) – /.exec(sonne) || /meist (\S+)/.exec(sonne) || [])[1];
      const dort = (/; (?:im Hochsommer|übers Gartenjahr) (\S+)$/.exec(sonne) || [])[1];
      if (fuerAlles && !imBand(fuerAlles, zeitraum)) anFlaechen.melde(`„${fuerAlles}“ passt nicht zum Band`, wo);
      if (dort && !imBand(dort, S.andereLesart[zeitraum])) anFlaechen.melde(`andere Lesart „${dort}“ passt nicht zum Band`, wo);
      if (!gleich(monate, f.band) || bandAusSatz(satz, DREI) !== f.band.map((m) => m.stufe).join(",")) anFlaechen.melde("Band und Satz passen nicht zusammen", wo);
      const saetze = zeilen.filter(([wovon]) => !wovon).map(([, satz]) => satz);
      const hat = (muster) => saetze.some((satz) => muster.test(satz));
      const beimOeffnen = zeitraum === S.zeitraumBeimOeffnen;
      if (hat(/^Für Rasen knapp/) !== (objekt.typ === "rasen" && beimOeffnen && f.anteilUnterH >= 0.15)) anFlaechen.melde(`Rasen-Hinweis (${f.anteilUnterH})`, wo);
      if (hat(/^Genug Sonne für Fruchtgemüse/) !== (objekt.typ === "beet" && beimOeffnen && f.stufe === "sonnig" && f.mittel >= 6)) anFlaechen.melde("Gemüse-Hinweis", wo);
      if (hat(/Baumkrone – der Boden bleibt/) !== (objekt.typ !== "baum" && f.anteilUnterKrone >= 0.25)) anFlaechen.melde(`Kronen-Hinweis (${f.anteilUnterKrone})`, wo);
      if (hat(/^Das Höhenmodell kennt diesen Baum nicht/) !== f.neu) anFlaechen.melde("Hinweis zum neuen Baum", wo);
      if (/undefined|NaN|null|  /.test(JSON.stringify(zeilen))) anFlaechen.melde("Lücke im Text", wo);
      if (sonne.length > laengster(L.steckbrief.sonne) || saetze.slice(0, -1).some((x) => x.length > laengster(L.steckbrief.hinweise)) || (wert("Tageszeit") || "").length > laengster(L.steckbrief.tageszeit) || satz.length > laengster(L.steckbrief.jahr)) anFlaechen.melde("länger als gemessen", wo);
      formen.zeilen++;
      formen[/ meist /.test(sonne) ? "meist" : / teils /.test(sonne) ? "teils" : "eine"]++;
      if (dort) formen.andere++;
      if (objekt.typ === "baum") formen[f.neu ? "neu" : "baum"]++;
      if (hat(/^Für Rasen/)) formen.rasen++;
      if (hat(/^Genug/)) formen.tomaten++;
      if (hat(/Baumkrone/)) formen.krone++;
      gesehen.push(sonne, satz, ...saetze, wert("Tageszeit") || "");
    }
  }
  pruefe(`${formen.zeilen} Steckbriefe von Beeten, Rasen und Bäumen: „Sonne“, „Übers Jahr“ und die Hinweise stimmen`, anFlaechen.arten.size === 0, alsText(anFlaechen));
  pruefe("… dabei kam alles vor: eine Stufe, „meist“, „teils“, eine andere Lesart, der Rasen-, der Gemüse- und der Kronen-Hinweis, neue Bäume und bekannte", Object.values(formen).every((n) => n >= 10), JSON.stringify(formen));
  pruefe("Zaun und Haus haben keine Sonne – und keine Zeilen", [{ typ: "zaun", art: "linie", coords: [[7.5, 51.5], [7.5001, 51.5]] }, { typ: "haus", art: "flaeche", coords: kataster.gebaeude[0].ring25832.map(K.nachLngLat) }].every((o) => T.steckbriefZeilen(KARTE.objektSonne(gaerten[5].ergebnis, gaerten[5].raster, o, "gartenjahr"), o).length === 0));

  // --- Jeder Hinweis, den bereiteRaster liefern kann, hat genau einen Satz ---
  const hinweiseVon = (name, abwandlung = {}, anders = {}) => { const e = { ...K.eingabe(name, abwandlung), ...anders }; return KARTE.bereiteRaster(e.gitter, e.parcels, e.gebaeude, e).hinweise; };
  const immer = T.hinweisTexte([]).length;
  // Eine Wiese – auch mit einer Lücke von 2 m × 2 m im Höhenmodell, so viele
  // Meter westlich der Mitte
  const wiese = K.eingabe("frei"), [mitteOst, mitteNord] = wiese.ort.mitteUtm;
  const mitLuecke = (west) => {
    const { gitter } = wiese, werte = gitter.werte.slice();
    const spalte = Math.floor((mitteOst - west - gitter.west) / gitter.zelle), zeile = Math.floor((gitter.nord - mitteNord) / gitter.zelle);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) werte[(zeile + y) * gitter.spalten + spalte + x] = NaN;
    return hinweiseVon("frei", {}, { gitter: { ...gitter, werte } });
  };
  const wiesenRaster = KARTE.bereiteRaster(wiese.gitter, wiese.parcels, wiese.gebaeude).raster;
  const linde = { typ: "baum", art: "kreis", center: K.nachLngLat([mitteOst, mitteNord]), radius: 2 };
  for (const [wann, hinweise, soll] of [
    ["grobe Höhen", hinweiseVon("frei", { stufen: "grob" }), "Grobe Höhen: Der Dienst"],
    ["Kataster nicht erreichbar", hinweiseVon("quader", { ohneKataster: true }), "Ohne die Gebäude des Katasters gerechnet"],
    ["Kataster mit 500 Einträgen", hinweiseVon("kataster-500"), "Sehr viele Gebäude in der Nähe: Weiter als 15 m"],
    ["ein Haus, neu gebaut", hinweiseVon("neubau"), "Haus fehlt im Höhenmodell (wohl neu gebaut) – sein Schatten ist mit angenommenen 7 m gerechnet."],
    ["nur 40 m Rand", hinweiseVon("frei", { rand: 40 }), "Großes Grundstück: Schatten von weiter als 40 m fehlen."],
    ["im März geflogen", hinweiseVon("frei", {}, { stand: { bdom: { jahr: 2025, monat: 3, tag: 11 } } }), "Höhen wohl ohne Laub gemessen (März 2025)"],
    ["eine Lücke im Garten", mitLuecke(0), "Im Höhenmodell fehlt ein Stück deines Gartens"],
    ["eine Lücke daneben", mitLuecke(45), "Im Höhenmodell fehlt ein Stück der Umgebung"],
    ["eine neue Linde auf der Wiese", KARTE.neuePflanzen(wiesenRaster, [linde]), "Bäume und Hecken, die das Höhenmodell nicht kennt"],
    ["Zaun im Plan", hinweiseVon("frei", {}, { planObjekte: [{ typ: "zaun", art: "linie", coords: [[7.5, 51.5], [7.5001, 51.5]] }] }), "Zäune zählen noch nicht mit"],
  ]) {
    const saetze = T.hinweisTexte(hinweise, { stand: H.standAlsDatum({ bdom: { jahr: 2025, monat: 3, tag: 11 } }) }).filter((satz) => !/ebenem Grund|Nadelbäume|gewachsen/.test(satz));
    gesehen.push(...saetze);
    pruefe(`Hinweis aus der Rechnung, ${wann}: genau der eine Satz dazu – nicht länger als ausgemessen`, hinweise.length === 1 && saetze.length === 1 && saetze[0].startsWith(soll) && saetze[0].length <= laengster(L.legende), saetze.join(" | "));
  }
  pruefe("… ein gewöhnlicher Garten: keiner", hinweiseVon("siedlung-sued").length === 0 && immer === 2, `${immer} Sätze, die immer dastehen`);

  // --- Jeder Fehler, den Laden und Rechnen werfen können, hat den richtigen Satz ---
  const e = K.eingabe("frei"), { raster } = KARTE.bereiteRaster(e.gitter, e.parcels, e.gebaeude);
  const tage = KARTE.tageFuer(e.ort, { ziele: raster.ziele.length, jahr: 2027 });
  const fehlerVon = async (tu) => { try { await tu(); return null; } catch (fehler) { return fehler.grund || `${fehler.name}: ${fehler.message}`; } };
  const [warnen, still] = [console.warn, () => {}];
  console.warn = still; // (Die Seite meldet auf der Konsole, dass der Worker fehlt.)
  const ohneWorker = () => { throw new Error("gibt es hier nicht"); };
  const ende = new AbortController();
  ende.abort();
  const riesig = [{ ring25832: [[4e5, 57e5], [4e5 + 600, 57e5], [4e5 + 600, 57e5 + 90], [4e5, 57e5 + 90], [4e5, 57e5]] }];
  const texte = T.FEHLER.sonne;
  for (const [wann, tu, grund, soll] of [
    ["der Höhen-Dienst antwortet nicht", () => H.ladeHoehen(e.parcels, { dienst: "https://hoehen.invalid/", holen: async () => { throw new TypeError("Failed to fetch"); } }), "nicht-erreichbar", texte["nicht-erreichbar"]],
    ["ein Höhenbild ohne Höhen", () => KARTE.bereiteRaster({ ...e.gitter, werte: e.gitter.werte.map(() => NaN) }, e.parcels, []), "keine-hoehen", texte["keine-hoehen"]],
    ["600 m lang", () => KARTE.randFuer(riesig), "zu-gross", texte["zu-gross"]],
    ["600 m lang, schon beim Laden", () => H.ladeHoehen(riesig, { dienst: "https://hoehen.invalid/", holen: async () => { throw new Error("nie gefragt"); } }), "zu-gross", texte["zu-gross"]],
    ["die Rechnung scheitert", () => LAUF.starteRechnung({ ...raster, h: null }, tage, { neuerWorker: ohneWorker }), "rechnen", texte.rechnen],
    ["selbst abgebrochen", () => LAUF.starteRechnung(raster, tage, { signal: ende.signal, neuerWorker: ohneWorker }), "abgebrochen", ""],
  ]) {
    const ist = await fehlerVon(tu);
    pruefe(`Fehler aus der Rechnung, ${wann}: der passende Satz`, ist === grund && T.fehlerText("sonne", ist) === soll, `${ist}: „${T.fehlerText("sonne", ist)}“`);
  }
  pruefe("… ohne Netz sagt er, dass die Verbindung fehlt", T.fehlerText("sonne", "nicht-erreichbar", { ohneNetz: true }) === texte["ohne-netz"]);

  // --- Fortschritt und Uhrzeiten ---
  const prozent = [];
  await LAUF.starteRechnung(raster, tage, { neuerWorker: ohneWorker, onFortschritt: (fertig, von) => prozent.push(T.LADEN.sonne(fertig, von)) });
  console.warn = warnen;
  pruefe("der Fortschritt der Rechnung: 16 Schritte von „6 %“ bis „100 %“", prozent.length === 16 && prozent[0] === "Sonne wird berechnet … 6 %" && prozent[15] === "Sonne wird berechnet … 100 %" && new Set(prozent).size === 16, prozent.join(" "));
  const menue = (datum) => T.UHRZEITEN.menue(13, SONNE.tagFuerUhrzeiten(datum));
  pruefe("„Schatten heute um 13 Uhr“ im Mai – an Weihnachten für Mitte März", menue({ jahr: 2027, monat: 5, tag: 2 }) === "Schatten heute um 13 Uhr" && menue({ jahr: 2026, monat: 12, tag: 25 }) === "Schatten Mitte März um 13 Uhr");
  pruefe("der Stand der Höhen, wie leseStand ihn liefert: „Stand Juni 2024“", T.fussText(gaerten[0].stand) === "Klarer Tag gerechnet · Höhen: Stand Juni 2024");
}

// -------------------------------------------------------------------------
abschnitt("13. Sprache");
// -------------------------------------------------------------------------
{
  const alle = [...new Set(gesehen.filter(Boolean))];
  const ohne = (muster) => alle.filter((x) => muster.test(x));
  pruefe(`Alle ${alle.length} Texte: keine geraden Anführungszeichen, kein „undefined“, „null“ oder „NaN“`, alle.length > 250 && ohne(/["']|undefined|\bnull\b|NaN/).length === 0, ohne(/["']|undefined|\bnull\b|NaN/).slice(0, 3).join(" | "));
  // (Punkte zwischen Ziffern dürfen nur in Tausendern und Datumsangaben, in
  // der Quellenangabe auch in der Fassung der Lizenz stehen.)
  const ohneQuelle = alle.filter((x) => !/Lizenz: |dl-de/.test(x)).map((x) => x.replace(/\d{1,3}\.\d{3}\b/g, ""));
  pruefe("… Dezimalzahlen mit Komma", ohneQuelle.filter((x) => /\d\.\d/.test(x)).length === 0, ohneQuelle.filter((x) => /\d\.\d/.test(x)).join(" | "));
  pruefe("… kein doppeltes Leerzeichen, keins am Rand, kein Bindestrich statt Gedankenstrich", ohne(/ {2}|^\s|\s$| - /).length === 0, ohne(/ {2}|^\s|\s$| - /).join(" | "));
  pruefe("… angeredet wird mit „du“: nirgends „Sie“, „Ihnen“, „Ihr“, „man“ oder „Wer …“", ohne(/\bSie\b|\bIhnen\b|\bIhre?\b|\bman\b|\bWer\b/).length === 0, ohne(/\bSie\b|\bIhnen\b|\bIhre?\b|\bman\b|\bWer\b/).join(" | "));
  pruefe("… Gedankenstriche mit Leerzeichen (außer in Zahlenspannen – die stehen hier als „bis“)", ohne(/\S–|–\S/).length === 0, ohne(/\S–|–\S/).join(" | "));
}

// -------------------------------------------------------------------------
abschnitt("14. Was der Baustein nach außen anbietet");
// -------------------------------------------------------------------------
{
  const namen = ["BODEN", "BODEN_LIZENZ", "FEHLER", "FINGERPROBE", "HINWEISE", "LADEN", "LAENGSTE_TEXTE", "LEGENDE", "MONATE", "STANDARD", "STECKBRIEF", "THEMEN", "UHRZEITEN", "ZEITRAEUME", "anteilText", "bandSatz", "bodenKarte", "fehlerText", "fussText", "hinweisTexte", "knopfText", "kopfZeile", "legendeSaetze", "liegtText", "monateText", "objektHinweise", "quelleKurz", "quelleLang", "sonneText", "spannenText", "steckbriefZeilen", "stelleKarte", "stufeVon", "stufenZeilen", "stundenText", "tageszeitText", "tageszeitZeile", "zeitraumTexte"];
  pruefe("genau diese Namen", gleich(Object.keys(T).sort(), namen.sort()), Object.keys(T).filter((n) => !namen.includes(n)).join(", "));
}

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
