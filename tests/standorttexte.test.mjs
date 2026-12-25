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
//     Bänder hin und zurück);
//   - die anderen möglichen Antworten der Nutzerin (Fragen F2, F3, F5; immer
//     mit Laub): Ein geänderter Wert ändert alle Texte mit;
//   - die längsten Texte zum Ausmessen: Kein Text wird länger;
//   - die Sprache: du-Form, deutsche Anführungszeichen, Komma statt Punkt.
// Die Texte zum Boden prüft tests/boden.test.mjs.
// Aufruf: node tests/standorttexte.test.mjs (oder npm test)
// =========================================================================
import { existsSync } from "node:fs";
import { isDeepStrictEqual as gleich } from "node:util";

const quelle = (pfad) => new URL(pfad, import.meta.url);
const T = await import(quelle("../src/standorttexte.js").href);
const V = await import(quelle("../src/vorschlaege.js").href);
const H = await import(quelle("../src/hoehen.js").href);

let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };
const abschnitt = (titel) => console.log("\n--- " + titel + " ---");
// Was erst nach dem Zusammenführen mit Strang A geht: kein Fehler, aber zu sehen.
const hinweisOffen = (text) => console.log("HINWEIS (offen) " + text);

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
// sonne.js und sonnenkarte.js (S1, S4) entstehen gleichzeitig in einer anderen
// Kopie. Sobald sie da sind, müssen die Kopien hier zu ihnen passen.
for (const [datei, namen] of [
  ["sonne.js", ["zeitraeume", "zeitraumBeimOeffnen", "tageszeitGrenzen", "laub", "uhrzeiten"]],
  ["sonnenkarte.js", ["stufen", "maxRahmenSeiteM", "randMinM", "angenommeneHoeheM", "spanneAbH", "abschnittAbH", "rasenKnappH", "fruchtgemueseAbH"]],
]) {
  const pfad = quelle(`../src/${datei}`);
  if (!existsSync(pfad)) {
    hinweisOffen(`src/${datei} ist noch nicht da (Strang A) – die ${namen.length} kopierten Werte in standorttexte.js werden verglichen, sobald es sie gibt.`);
    continue;
  }
  const original = (await import(pfad.href)).STANDARD;
  const anders = namen.filter((name) => !gleich(S[name], original[name]));
  pruefe(`die Werte aus ${datei} stimmen mit dem Original überein (${namen.join(", ")})`, anders.length === 0, anders.map((name) => `${name}: ${JSON.stringify(S[name])} statt ${JSON.stringify(original[name])}`).join("; "));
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
  if (meist && !(f.anteile[meist[1]] >= 0.5)) return "„meist“ ohne die Hälfte";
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
wortlaut("20:04 Uhr", abend(20 * 60 + 4), "Im Sommer Sonne bis etwa 20 Uhr");
wortlaut("19:20 Uhr, auf halbe Stunden", abend(19 * 60 + 20), "Im Sommer Sonne bis etwa 19:30 Uhr");
wortlaut("20:50 Uhr", abend(20 * 60 + 50), "Im Sommer Sonne bis etwa 21 Uhr");
wortlaut("15:01 Uhr", abend(15 * 60 + 1), "Im Sommer Sonne bis etwa 15 Uhr");
pruefe("nach 15 Uhr keine Sonne mehr (0) oder nur bis 15 Uhr: kein Satz", abend(0) === "" && abend(15 * 60) === "" && abend(NaN) === "" && abend(undefined) === "");
wortlaut("Nennt der Satz davor den Nachmittag nicht, heißt es", abend(20 * 60, tz(3, 0, 0.4)), "Im Sommer auch später, bis etwa 20 Uhr");
pruefe("… auch nach „morgens und mittags“; nach „nur nachmittags“ und ganz ohne Tageszeit bleibt es beim gewöhnlichen Satz", abend(1200, tz(2, 2, 0)) === "Im Sommer auch später, bis etwa 20 Uhr" && abend(1200, tz(0, 0, 3)) === "Im Sommer Sonne bis etwa 20 Uhr" && abend(1200, tz(0.9, 0.9, 0.9)) === "Im Sommer Sonne bis etwa 20 Uhr");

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
wortlaut("… keine mit der Hälfte: „meist“ wäre falsch", zeileSonne({ mittel: 4.4, unten: 1.2, oben: 8, stufe: null, anteile: { sonnig: 0.4, halbschattig: 0.35, schattig: 0.25 } }), "1 bis 8 Stunden – je nach Stelle, teils sonnig, teils halbschattig, teils schattig (April bis September)");
wortlaut("… ein schmaler Rand (12 %) wird nicht genannt", zeileSonne({ mittel: 5, unten: 3, oben: 8, stufe: null, anteile: { sonnig: 0.45, halbschattig: 0.43, schattig: 0.12 } }), "3 bis 8 Stunden – je nach Stelle, teils sonnig, teils halbschattig (April bis September)");
wortlaut("drei Viertel sonnig, der Rest tief im Schatten: Das Mittel (4,8 h) passte nicht zu „sonnig“", zeileSonne({ mittel: 4.8, unten: 0.6, oben: 6.4, stufe: "sonnig", anteile: { sonnig: 0.75, halbschattig: 0, schattig: 0.25 } }), "bis zu 6 Stunden – je nach Stelle, meist sonnig (April bis September)");
wortlaut("knapp um die Grenze (60 % mit 5,8 h, 40 % mit 6,2 h): nicht „rund 6 Stunden, meist halbschattig“", zeileSonne({ mittel: 5.96, unten: 5.8, oben: 6.2, stufe: null, anteile: { sonnig: 0.4, halbschattig: 0.6, schattig: 0 } }), "rund 6 Stunden am Tag (April bis September), teils sonnig, teils halbschattig");
wortlaut("ein paar Ausreißer heben das Mittel über die Grenze: Es gilt die Spanne", zeileSonne({ mittel: 6.6, unten: 5.6, oben: 5.9, stufe: "halbschattig", anteile: { sonnig: 0.08, halbschattig: 0.92, schattig: 0 } }), "halbschattig – knapp 6 Stunden am Tag (April bis September)");
wortlaut("unter einer Stunde", zeileSonne({ mittel: 0.4, unten: 0, oben: 0.8, stufe: "schattig", anteile: { sonnig: 0, halbschattig: 0, schattig: 1 } }), "schattig – kaum direkte Sonne (unter 1 Stunde am Tag, April bis September)");

wortlaut("Tageszeit mit Abendsonne", T.tageszeitZeile(flaeche()), "Sonne morgens, mittags und nachmittags; im Sommer bis etwa 20 Uhr");
wortlaut("… ohne", T.tageszeitZeile(flaeche({ letzteSonne: 0, tageszeit: tz(2, 3, 0) })), "Sonne morgens und mittags");
wortlaut("… am Nachmittag nur im Sommer", T.tageszeitZeile(flaeche({ tageszeit: tz(3, 0, 0.5) })), "Sonne nur morgens; im Sommer auch später, bis etwa 20 Uhr");
wortlaut("… kaum Sonne, aber sommerabends", T.tageszeitZeile(flaeche({ mittel: 0.7, tageszeit: tz(0, 0, 0.7), letzteSonne: 1230 })), "Im Sommer Sonne bis etwa 20:30 Uhr");
pruefe("… kaum Sonne, auch sommerabends keine: keine Zeile", T.tageszeitZeile(flaeche({ mittel: 0.7, tageszeit: tz(0, 0, 0.7), letzteSonne: 0 })) === "");

{
  // Das Kräuterbeet der Skizze
  const zeilen = T.steckbriefZeilen(flaeche({ unten: 7, oben: 9 }), { art: "flaeche", typ: "beet", name: "Kräuterbeet" }, { zeitraum: "gartenjahr", stand: JUNI });
  pruefe("Kräuterbeet der Skizze: Sonne, Übers Jahr (Band und Satz), Tageszeit, Hinweis, klarer Tag", gleich(zeilen, [
    ["Sonne", "sonnig – rund 8 Stunden am Tag (April bis September), je nach Stelle 7 bis 9 Stunden"],
    ["Übers Jahr", { band: band("hssssssh"), satz: "April bis September sonnig, im März und Oktober halbschattig" }],
    ["Tageszeit", "Sonne morgens, mittags und nachmittags; im Sommer bis etwa 20 Uhr"],
    ["", "Genug Sonne für Fruchtgemüse wie Tomaten – es braucht meist 6 Stunden und mehr."],
    ["", "Klarer Tag gerechnet · Höhen: Stand Juni 2024"],
  ]), JSON.stringify(zeilen));
  const baum = T.steckbriefZeilen(flaeche({ mittel: 2.2, unten: 1.8, oben: 2.4, stufe: "schattig", anteilUnterKrone: 1 }), { art: "kreis", typ: "baum", name: "Walnuss" }, { stand: JUNI });
  pruefe("bei einem Baum heißt die Zeile „Sonne darunter“ (gerechnet ist der Boden) – ohne Hinweis zur eigenen Krone", baum[0][0] === "Sonne darunter" && baum[0][1] === "schattig – rund 2 Stunden am Tag (April bis September)" && !baum.some(([, wert]) => /trockener/.test(wert)), JSON.stringify(baum));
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
  "Gezählt werden Stunden, nicht die Kraft der Sonne.",
  "Morgens = bis 11 Uhr, mittags = 11 bis 15 Uhr, nachmittags = ab 15 Uhr.",
  "Laubbäume ab Mai mit Laub, vorher kahl. Hecken immer dicht.",
  "Gebäude: keine Angabe.",
  "Gerechnet wie auf ebenem Grund – am Hang stimmen die Stunden weniger genau.",
  "Einzelne Nadelbäume werfen auch im Frühling vollen Schatten – das erkennt Grünriss noch nicht.",
  "Höhen: Stand Juni 2024 – Bäume sind seitdem gewachsen, manche vielleicht gefällt.",
  "Höhen: Geobasis NRW, Stand Juni 2024 · Gebäude: Kataster",
].forEach((soll, i) => wortlaut(`Satz ${i + 1} unter der Legende`, legende[i], soll));
pruefe("… genau diese neun, ohne weitere Hinweise", legende.length === 9);
wortlaut("Legende im Frühling", T.LEGENDE.direkt("fruehling"), "Direkte Sonne an einem klaren Tag, Mittel März und April.");
wortlaut("Quelle ohne Datum", T.LEGENDE.quelle(null), "Höhen: Geobasis NRW · Gebäude: Kataster");
pruefe("ohne Kataster steht es auch nicht bei den Quellen; ohne Datum kein Satz zum Alter der Höhen", ["ohne-gebaeude", { art: "ohne-gebaeude" }].every((h) => T.legendeSaetze({ stand: JUNI, hinweise: [h] }).at(-1) === "Höhen: Geobasis NRW, Stand Juni 2024") && !T.legendeSaetze({}).some((x) => /gewachsen/.test(x)));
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
  ["grob", {}, "Grobe Höhen: Der Dienst lieferte nur Höhenklassen – die Stunden sind ungenauer (im Mittel etwa 10 Minuten)."],
  ["ohne-gebaeude", {}, "Ohne die Gebäude des Katasters gerechnet: Unter Bäumen zeigt der Plan eher zu viel Schatten."],
  ["gebaeude-unvollstaendig", {}, "Sehr viele Gebäude in der Nähe: Weiter als 15 m vom Grundstück rechnet Grünriss alles Hohe als massiv."],
  ["rand-gekuerzt", { rand: 37.5 }, "Großes Grundstück: Schatten von weiter als 37 m fehlen."],
  ["fruehjahrsflug", { stand: "2025-03-11" }, "Höhen aus einem Frühjahrsflug (März 2025): Die Bäume sind ohne Laub erfasst – ihr Schatten ist eher zu schwach."],
  ["zaeune", {}, "Zäune zählen noch nicht mit – Grünriss weiß nicht, ob sie blickdicht sind."],
  [{ art: "ohne-hoehe", typ: "haus", hoehe: 7 }, {}, "Haus fehlt im Höhenmodell (wohl neu gebaut) – sein Schatten ist mit angenommenen 7 m gerechnet."],
  [{ art: "ohne-hoehe", typ: "garage", hoehe: 2.5 }, {}, "Garage fehlt im Höhenmodell (wohl neu gebaut) – ihr Schatten ist mit angenommenen 2,5 m gerechnet."],
  [{ art: "ohne-hoehe", typ: "gartenhaus", name: "Werkstatt", hoehe: 2.5 }, {}, "Werkstatt fehlt im Höhenmodell (wohl neu gebaut) – der Schatten ist mit angenommenen 2,5 m gerechnet."],
  ["ohne-hoehe", {}, "Ein Gebäude fehlt im Höhenmodell (wohl neu gebaut) – sein Schatten ist mit einer angenommenen Höhe gerechnet."],
  [{ art: "rand-gekuerzt", rand: 41 }, {}, "Großes Grundstück: Schatten von weiter als 41 m fehlen."],
]) wortlaut(`Hinweis ${typeof hinweis === "string" ? hinweis : `${hinweis.art} (${hinweis.typ})`}`, einHinweis(hinweis, angaben), soll);
wortlaut("mehrere Gebäude ohne Höhe (Neubaugebiet)", T.hinweisTexte([{ art: "ohne-hoehe", typ: "haus", hoehe: 7 }, { art: "ohne-hoehe", typ: "garage", hoehe: 2.5 }])[0], "2 Gebäude fehlen im Höhenmodell (wohl neu gebaut) – ihr Schatten ist mit angenommenen Höhen gerechnet (Haus 7 m, sonst 2,5 m).");
pruefe("„sein“ oder „ihr“ Schatten passt zu jedem Gebäude-Typ", ["haus", "gartenhaus", "carport"].every((typ) => / – sein Schatten /.test(einHinweis({ art: "ohne-hoehe", typ, hoehe: 7 }))) && ["garage", "ueberdachung"].every((typ) => / – ihr Schatten /.test(einHinweis({ art: "ohne-hoehe", typ, hoehe: 7 }))));
{
  const alle = T.hinweisTexte(["zaeune", "fruehjahrsflug", "grob", "unbekannt", "keine-hoehen", "constructor"], { stand: "2025-03-11" });
  pruefe("feste Reihenfolge, Unbekanntes und „keine-hoehen“ (ein Fehler) übergangen", gleich(alle.map((x) => x.split(" ")[0]), ["Grobe", "Höhen", "Zäune", "Gerechnet", "Einzelne", "Höhen:"]), JSON.stringify(alle));
  pruefe("jeder Hinweis aus dem Bauplan hat seinen Satz", gleich(Object.keys(T.HINWEISE).sort(), ["fruehjahrsflug", "gebaeude-unvollstaendig", "grob", "hang", "nadelbaeume", "ohne-gebaeude", "ohne-hoehe", "rand-gekuerzt", "stand", "zaeune"]));
}

wortlaut("Fehler: keine Höhen", T.fehlerText("sonne", "keine-hoehen"), "Das Höhenmodell ist gerade nicht erreichbar – die Sonne lässt sich jetzt nicht berechnen. Bitte später noch einmal.");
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
abschnitt("12. Sprache");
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
abschnitt("13. Was der Baustein nach außen anbietet");
// -------------------------------------------------------------------------
{
  const namen = ["BODEN", "BODEN_LIZENZ", "FEHLER", "FINGERPROBE", "HINWEISE", "LADEN", "LAENGSTE_TEXTE", "LEGENDE", "MONATE", "STANDARD", "STECKBRIEF", "THEMEN", "UHRZEITEN", "ZEITRAEUME", "anteilText", "bandSatz", "bodenKarte", "fehlerText", "fussText", "hinweisTexte", "knopfText", "kopfZeile", "legendeSaetze", "liegtText", "monateText", "objektHinweise", "quelleKurz", "quelleLang", "sonneText", "spannenText", "steckbriefZeilen", "stelleKarte", "stufeVon", "stufenZeilen", "stundenText", "tageszeitText", "tageszeitZeile", "zeitraumTexte"];
  pruefe("genau diese Namen", gleich(Object.keys(T).sort(), namen.sort()), Object.keys(T).filter((n) => !namen.includes(n)).join(", "));
}

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
