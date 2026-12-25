// =========================================================================
// Test des Bausteins src/sonne.js – ohne Browser, ohne Netz
// -------------------------------------------------------------------------
// Geprüft: der Sonnenstand gegen zwei fremde Rechnungen – den Prüffall des
// Sonnenrechners SPA (NREL, USA) und eine Tabelle aus dem Astronomie-Paket
// astronomy-engine (tests/daten/sonne/, Herkunft in QUELLE.md: ein ganzes
// Jahr am selben Ort, dazu verstreute Zeiten und Orte in NRW) –, Auf- und
// Untergang samt Sonnenbogen, die Uhr an der Wand rund um die Umstellungen
// der Sommerzeit, die Sonnenstände eines Tages (Takt, Mindesthöhe, Richtung
// im Messnetz, morgens / mittags / nachmittags), Stichtage, Laub und die
// Uhrzeiten für „Schatten um … Uhr“.
// Aufruf: npm test (oder node tests/sonne.test.mjs)
// =========================================================================
import { readFileSync } from "node:fs";
import { isDeepStrictEqual as gleich } from "node:util";

const S = await import(new URL("../src/sonne.js", import.meta.url).href);
const lies = (name) => JSON.parse(readFileSync(new URL(`./daten/sonne/${name}`, import.meta.url), "utf8"));

let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };
const etwa = (a, soll, spiel) => Number.isFinite(a) && Math.abs(a - soll) <= spiel;
// Unterschied zweier Himmelsrichtungen in Grad (359° und 1° sind 2° auseinander)
const winkel = (a, b) => ((((a - b) % 360) + 540) % 360) - 180;
const HIER = { breite: 51.5, laenge: 7.5 }; // ein gedachter Punkt mitten in NRW
const tag = (jahr, monat, t) => ({ jahr, monat, tag: t });
// Alle Tage des Jahres 2027
const JAHR_2027 = Array.from({ length: 365 }, (_, i) => { const d = new Date(Date.UTC(2027, 0, 1 + i)); return tag(2027, d.getUTCMonth() + 1, d.getUTCDate()); });

// -------------------------------------------------------------------------
// Die Einstellungen – so, wie der Bauplan sie festlegt
// -------------------------------------------------------------------------
pruefe("STANDARD: die Werte aus dem Bauplan (15-min-Takt, ab 5°, 8. und 23. von März bis Oktober, Gartenjahr zuerst, 11 und 15 Uhr, Laub Mai bis Oktober, 10/13/16/19 Uhr)", gleich(S.STANDARD, {
  schrittMin: 15, minHoehe: 5, refraktion: true,
  monate: [3, 4, 5, 6, 7, 8, 9, 10], tageJeMonat: [8, 23], tageJeMonatGross: [15], grossAbZiele: 40000,
  zeitraeume: { gartenjahr: [4, 5, 6, 7, 8, 9], fruehling: [3, 4], sommer: [6, 7], herbst: [9, 10] },
  zeitraumBeimOeffnen: "gartenjahr", andereLesart: { gartenjahr: "sommer", sommer: "gartenjahr" },
  tageszeitGrenzen: [11, 15], abendMonate: [6, 7],
  laub: { ab: [5, 1], bis: [10, 31], tauBelaubt: 0.03, tauKahl: 0.5 },
  uhrzeiten: [10, 13, 16, 19], uhrzeitenErsatz: { monate: [11, 12, 1, 2], tag: { monat: 3, tag: 15 } },
  zeitzone: "Europe/Berlin", bezugsjahr: null,
}), JSON.stringify(S.STANDARD));
pruefe("Bezugsjahr: ohne Vorgabe das laufende Jahr", S.bezugsjahr() === new Date().getUTCFullYear());

// -------------------------------------------------------------------------
// Der Sonnenstand
// -------------------------------------------------------------------------
{
  // Prüffall aus der Beschreibung des SPA (Reda und Andreas,
  // NREL/TP-560-34302): 17.10.2003, 12:30:30 Uhr in Golden, Colorado
  // (UTC − 7 Stunden). Dort: Zenitwinkel 50,11162° (das ist 90° minus Höhe),
  // Azimut 194,34024°.
  const s = S.sonnenstand(Date.UTC(2003, 9, 17, 19, 30, 30), 39.742476, -105.1786);
  pruefe("Sonnenstand: Prüffall des SPA (NREL) auf 0,01° – Zenitwinkel 50,11162°, Azimut 194,34024°", etwa(90 - s.hoehe, 50.11162, 0.01) && etwa(s.azimut, 194.34024, 0.01), `${(90 - s.hoehe).toFixed(5)}°, ${s.azimut.toFixed(5)}°`);
}
{
  const V = lies("vergleich.json");
  let n = 0, hoehe = 0, azimut = 0, tief = 90, hoch = 0;
  for (const t of V.jahr) {
    t.azimut.forEach((soll, i) => {
      const s = S.sonnenstand(Date.parse(t.datum) + (t.abMinute + i * V.schrittMin) * 60000, V.ort.breite, V.ort.laenge);
      hoehe = Math.max(hoehe, Math.abs(s.hoehe - t.hoehe[i] / 1000));
      azimut = Math.max(azimut, Math.abs(winkel(s.azimut, soll / 1000)));
      tief = Math.min(tief, s.hoehe); hoch = Math.max(hoch, s.hoehe);
      n++;
    });
  }
  pruefe("Sonnenstand: das ganze Jahr 2027 gegen astronomy-engine – Höhe höchstens 0,02°, Azimut höchstens 0,03° daneben", n === 8526 && hoehe <= 0.02 && azimut <= 0.03, `${n} Stände von ${tief.toFixed(1)}° bis ${hoch.toFixed(1)}° Höhe: Höhe höchstens ${hoehe.toFixed(4)}°, Azimut höchstens ${azimut.toFixed(4)}°`);

  let ohne = 0;
  hoehe = azimut = 0;
  for (const [zeit, breite, laenge, az, h, g] of V.verstreut) {
    const s = S.sonnenstand(Date.parse(zeit), breite, laenge);
    hoehe = Math.max(hoehe, Math.abs(s.hoehe - h / 1000));
    ohne = Math.max(ohne, Math.abs(s.hoeheGeometrisch - g / 1000));
    azimut = Math.max(azimut, Math.abs(winkel(s.azimut, az / 1000)));
  }
  pruefe("… ebenso 400 verstreute Zeiten von 2025 bis 2044 an Orten in ganz NRW – auch die Höhe ohne Lichtbrechung", V.verstreut.length === 400 && hoehe <= 0.02 && ohne <= 0.02 && azimut <= 0.03, `Höhe ${hoehe.toFixed(4)}°, ohne Lichtbrechung ${ohne.toFixed(4)}°, Azimut ${azimut.toFixed(4)}°`);
}
{
  // Um wie viel hebt die Luft die Sonne an? Zeitpunkte suchen, zu denen sie
  // (ohne Lichtbrechung) am Horizont, in 5° und in 60° Höhe steht.
  const beiHoehe = (ziel) => { for (let m = 0; m < 1440; m += 0.1) { const s = S.sonnenstand(Date.UTC(2027, 5, 21) + m * 60000, 51.5, 7.5); if (s.hoeheGeometrisch >= ziel) return s.hoehe - s.hoeheGeometrisch; } return NaN; };
  const h = [0, 5, 60].map(beiHoehe);
  pruefe("Lichtbrechung: rund 0,48° am Horizont, 0,16° in 5° Höhe, fast nichts in 60° Höhe", etwa(h[0], 0.48, 0.01) && etwa(h[1], 0.16, 0.005) && h[2] > 0 && h[2] < 0.011, h.map((x) => x.toFixed(3) + "°").join(", "));
}

// -------------------------------------------------------------------------
// Auf- und Untergang, Sonnenbogen
// -------------------------------------------------------------------------
{
  const A = lies("auf-untergang.json");
  let auf = 0, unter = 0, azimut = 0;
  for (const [datum, aufS, aufAz, unterS, unterAz] of A.tage) {
    const [j, m, t] = datum.split("-").map(Number);
    const e = S.aufUndUntergang(tag(j, m, t), A.ort);
    auf = Math.max(auf, Math.abs((e.auf.zeit - Date.parse(datum)) / 1000 - aufS));
    unter = Math.max(unter, Math.abs((e.unter.zeit - Date.parse(datum)) / 1000 - unterS));
    azimut = Math.max(azimut, Math.abs(winkel(e.auf.azimut, aufAz / 1000)), Math.abs(winkel(e.unter.azimut, unterAz / 1000)));
  }
  pruefe("Auf- und Untergang: 122 Tage des Jahres 2027 gegen astronomy-engine – höchstens 1 Minute daneben", A.tage.length === 122 && auf <= 60 && unter <= 60 && azimut <= 0.2, `Aufgang höchstens ${auf.toFixed(0)} s, Untergang ${unter.toFixed(0)} s, Richtung ${azimut.toFixed(3)}°`);
}
{
  // Nachgerechnet mit den Formeln der NOAA (Bauplan 8.9), Zeiten der Uhr an
  // der Wand; hier in Sekunden seit Mitternacht (Weltzeit).
  const uhr = (h, m, s) => (h * 60 + m) * 60 + s;
  const soll = [[6, 21, uhr(3, 12, 35), uhr(19, 51, 0)], [3, 20, uhr(5, 33, 30), uhr(17, 42, 35)], [12, 21, uhr(7, 33, 5), uhr(15, 22, 50)]];
  const ist = soll.map(([m, t]) => { const e = S.aufUndUntergang(tag(2027, m, t), HIER); return [e.auf.zeit, e.unter.zeit].map((z) => (z - Date.UTC(2027, m - 1, t)) / 1000); });
  pruefe("… am 21.06.2027 um 05:12:35 und 21:51:00, am 20.03. um 06:33:30 und 18:42:35, am 21.12. um 08:33:05 und 16:22:50 (auf 5 Sekunden)", soll.every(([, , a, u], i) => etwa(ist[i][0], a, 5) && etwa(ist[i][1], u, 5)), soll.map(([m, t]) => { const e = S.aufUndUntergang(tag(2027, m, t), HIER); return `${t}.${m}. ${S.ortszeit(e.auf.zeit)}–${S.ortszeit(e.unter.zeit)}`; }).join(", "));
}
{
  const b = S.sonnenbogen({ ...HIER, jahr: 2027 });
  pruefe("Sonnenbogen: im Juni geht die Sonne bei 49° auf und bei 311° unter, im Dezember bei 128° und 232°", etwa(b.juni.auf, 49, 0.6) && etwa(b.juni.unter, 311, 0.6) && etwa(b.dezember.auf, 128.4, 0.6) && etwa(b.dezember.unter, 231.6, 0.6), JSON.stringify(b));
  const nord = S.aufUndUntergang(tag(2027, 6, 21), { breite: 70, laenge: 25 });
  const nacht = S.aufUndUntergang(tag(2027, 12, 21), { breite: 70, laenge: 25 });
  pruefe("Mitternachtssonne und Polarnacht (70° Nord): kein Auf- und Untergang – und kein Absturz", nord.auf === null && nord.unter === null && nacht.auf === null && nacht.unter === null && S.sonnenbogen({ breite: 70, laenge: 25, jahr: 2027 }).juni.auf === null);
}

// -------------------------------------------------------------------------
// Die Uhr an der Wand
// -------------------------------------------------------------------------
{
  // Umstellungen 2027: am 28.03. von 2 auf 3 Uhr, am 31.10. von 3 auf 2 Uhr –
  // beide um 1 Uhr Weltzeit.
  const u = (m, t, h, min) => S.ortszeit(Date.UTC(2027, m - 1, t, h, min));
  pruefe("Ortszeit: Winterzeit und Sommerzeit – auch auf die Minute genau an den Umstellungen 2027", u(1, 15, 12, 15) === "13:15" && u(7, 15, 11, 15) === "13:15" && u(3, 28, 0, 59) === "01:59" && u(3, 28, 1, 0) === "03:00" && u(10, 31, 0, 59) === "02:59" && u(10, 31, 1, 0) === "02:00" && u(6, 30, 22, 0) === "00:00", [u(1, 15, 12, 15), u(7, 15, 11, 15), u(3, 28, 0, 59), u(3, 28, 1, 0), u(10, 31, 0, 59), u(10, 31, 1, 0), u(6, 30, 22, 0)].join(" "));
  pruefe("… eine angefangene Minute zählt noch nicht (wie bei einer Uhr)", S.ortszeit(Date.UTC(2027, 6, 15, 11, 15, 59, 999)) === "13:15" && S.minuteOrt(Date.UTC(2027, 6, 15, 11, 7, 30)) === 13 * 60 + 7.5);
  const w = (m, t, h, min) => new Date(S.zeitAusOrtszeit(tag(2027, m, t), h, min)).toISOString().slice(0, 16);
  pruefe("Zeit aus Ortszeit: 10 Uhr ist am Tag vor der Umstellung 9 Uhr Weltzeit, am Tag der Umstellung 8 Uhr – im Herbst umgekehrt", w(3, 27, 10) === "2027-03-27T09:00" && w(3, 28, 10) === "2027-03-28T08:00" && w(10, 30, 19) === "2027-10-30T17:00" && w(10, 31, 19) === "2027-10-31T18:00" && w(6, 8, 13, 30) === "2027-06-08T11:30", [w(3, 27, 10), w(3, 28, 10), w(10, 30, 19), w(10, 31, 19)].join(" "));
  pruefe("… auch nachts neben der Umstellung: 1:30 Uhr am 28.03. ist noch Winterzeit; 2:30 Uhr gibt es da nicht (wird 3:30), am 31.10. zweimal (es gilt die zweite)", w(3, 28, 1, 30) === "2027-03-28T00:30" && w(3, 28, 2, 30) === "2027-03-28T01:30" && w(10, 31, 2, 30) === "2027-10-31T01:30" && w(10, 31, 1, 30) === "2027-10-30T23:30", [w(3, 28, 1, 30), w(3, 28, 2, 30), w(10, 31, 2, 30), w(10, 31, 1, 30)].join(" "));
  const daneben = JAHR_2027.filter((t) => [0, 5, 10, 13, 16, 19, 23].some((h) => S.ortszeit(S.zeitAusOrtszeit(t, h)) !== `${String(h).padStart(2, "0")}:00`));
  pruefe("… hin und zurück dieselbe Uhrzeit, an jedem Tag des Jahres", daneben.length === 0, daneben.length ? JSON.stringify(daneben) : "");
}

// -------------------------------------------------------------------------
// Die Sonnenstände eines Tages
// -------------------------------------------------------------------------
{
  const juni = S.staendeDesTages(tag(2027, 6, 8), HIER);
  // Von Hand: alle Viertelstunden, deren Mitte die Sonne über 5° sieht
  const soll = [];
  for (let k = 0; k < 96; k++) { const zeit = Date.UTC(2027, 5, 8) + (k * 15 + 7.5) * 60000; if (S.sonnenstand(zeit, 51.5, 7.5).hoehe >= 5) soll.push(zeit); }
  pruefe("Ein Tag: je Viertelstunde ein Sonnenstand – in ihrer Mitte, nur ab 5° Höhe, je 0,25 Stunden", juni.length === 60 && gleich(juni.map((s) => s.zeit), soll) && juni.every((s) => s.hoehe >= 5 && s.dauerH === 0.25), `${juni.length} Stände, erster um ${S.ortszeit(juni[0].zeit)} Uhr (${juni[0].hoehe.toFixed(1)}°), letzter um ${S.ortszeit(juni.at(-1).zeit)} Uhr (${juni.at(-1).hoehe.toFixed(1)}°)`);
  const stand = juni[20], direkt = S.sonnenstand(stand.zeit, 51.5, 7.5);
  pruefe("… mit den Werten von sonnenstand", stand.azimut === direkt.azimut && stand.hoehe === direkt.hoehe && stand.minuteOrt === S.minuteOrt(stand.zeit));
  const fein = S.staendeDesTages(tag(2027, 6, 8), { ...HIER, schrittMin: 5, minHoehe: 0 });
  pruefe("… Takt und Mindesthöhe lassen sich vorgeben (5 Minuten, ab 0°)", fein.length > 3 * juni.length && etwa(fein[0].dauerH, 1 / 12, 1e-12) && fein.some((s) => s.hoehe < 5) && fein.every((s) => s.hoehe >= 0) && fein[1].zeit - fein[0].zeit === 300000, `${fein.length} Stände`);

  const gedreht = S.staendeDesTages(tag(2027, 6, 8), { ...HIER, drehung: 2.26 });
  const zurueck = S.staendeDesTages(tag(2027, 6, 8), { ...HIER, drehung: -70 });
  pruefe("Richtung im Messnetz: Azimut plus Nordabweichung (Aachen 2,26°), immer von 0° bis 360° – der Azimut ab Norden bleibt", gedreht.every((s, i) => s.azimut === juni[i].azimut && etwa(s.azimutGitter, juni[i].azimut + 2.26, 1e-9)) && juni.every((s) => etwa(s.azimutGitter, s.azimut, 1e-9)) && zurueck.every((s, i) => s.azimutGitter >= 0 && s.azimutGitter < 360 && etwa(winkel(s.azimutGitter, juni[i].azimut), -70, 1e-9)));

  // Morgens / mittags / nachmittags: die Uhr an der Wand entscheidet
  const h = [0, 1, 2].map((a) => juni.filter((s) => s.abschnitt === a).reduce((summe, s) => summe + s.dauerH, 0));
  pruefe("Tageszeit: mittags sind genau die 4 Stunden von 11 bis 15 Uhr, davor morgens, danach nachmittags", h[1] === 4 && juni.every((s) => s.abschnitt === (s.minuteOrt < 660 ? 0 : s.minuteOrt < 900 ? 1 : 2)) && h[0] + h[1] + h[2] === 15, `morgens ${h[0]} h, mittags ${h[1]} h, nachmittags ${h[2]} h`);
  const winter = S.staendeDesTages(tag(2027, 3, 8), HIER), hW = [0, 1, 2].map((a) => winter.filter((s) => s.abschnitt === a).length / 4);
  pruefe("… auch in der Winterzeit (8. März): 4 Stunden mittags; die Uhr geht dann nur eine Stunde vor", hW[1] === 4 && winter.find((s) => s.abschnitt === 1).zeit === Date.UTC(2027, 2, 8, 10, 7, 30), `morgens ${hW[0]} h, mittags ${hW[1]} h, nachmittags ${hW[2]} h`);
  const um = (stunde) => S.standZurUhrzeit(tag(2027, 6, 8), stunde, HIER).abschnitt;
  pruefe("… genau um 11 Uhr beginnt der Mittag, genau um 15 Uhr der Nachmittag", um(10) === 0 && um(11) === 1 && um(14) === 1 && um(15) === 2);
}

// -------------------------------------------------------------------------
// Stichtage und Laub
// -------------------------------------------------------------------------
{
  const t = S.stichtage({ jahr: 2027 });
  pruefe("Stichtage: der 8. und der 23. von März bis Oktober, 16 Tage, je halb so viel Gewicht wie der Monat", t.length === 16 && gleich(t[0], { jahr: 2027, monat: 3, tag: 8, gewicht: 0.5 }) && gleich(t[15], { jahr: 2027, monat: 10, tag: 23, gewicht: 0.5 }) && t.every((x, i) => x.monat === 3 + Math.floor(i / 2) && x.tag === [8, 23][i % 2]));
  const anzahl = t.reduce((summe, x) => summe + S.staendeDesTages(x, HIER).length, 0);
  pruefe("… zusammen 811 Sonnenstände (51,5° Nord, 7,5° Ost)", anzahl === 811, String(anzahl));
  const gross = S.stichtage({ jahr: 2027, tageJeMonat: S.STANDARD.tageJeMonatGross });
  pruefe("… für sehr große Grundstücke ein Tag je Monat (der 15.) mit vollem Gewicht", gross.length === 8 && gross.every((x) => x.tag === 15 && x.gewicht === 1));
  pruefe("… andere Monate gehen auch; ohne Jahr gilt das laufende", S.stichtage({ jahr: 2027, monate: [6, 7] }).length === 4 && S.stichtage()[0].jahr === new Date().getUTCFullYear());
}
{
  const tau = (monat, t, laub) => S.tauAm({ monat, tag: t }, laub);
  pruefe("Laub: bis zum 30. April kahl (0,5), vom 1. Mai bis zum 31. Oktober belaubt (0,03), danach wieder kahl", tau(3, 8) === 0.5 && tau(4, 30) === 0.5 && tau(5, 1) === 0.03 && tau(7, 23) === 0.03 && tau(10, 31) === 0.03 && tau(11, 1) === 0.5 && tau(1, 1) === 0.5);
  pruefe("… istBelaubt sagt dasselbe für jeden Tag des Jahres – die Laubzeit ist ein Wert in STANDARD", Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i))).every((d) => { const tag = { monat: d.getUTCMonth() + 1, tag: d.getUTCDate() }; return S.istBelaubt(tag) === (S.tauAm(tag) === 0.03) && S.istBelaubt(tag) === (tag.monat >= 5 && tag.monat <= 10); }) && S.istBelaubt({ monat: 4, tag: 20 }, { ab: [4, 20], bis: [10, 31] }) && !S.istBelaubt({ monat: 4, tag: 19 }, { ab: [4, 20], bis: [10, 31] }));
  pruefe("… „immer mit Laub“ geht mit einem einzigen Wert (tauKahl 0,03)", tau(3, 8, { ...S.STANDARD.laub, tauKahl: 0.03 }) === 0.03);
}

// -------------------------------------------------------------------------
// „Schatten um … Uhr“
// -------------------------------------------------------------------------
{
  const moeglich = (stunde) => JAHR_2027.filter((t) => S.uhrzeitMoeglich(t, stunde, HIER));
  const abends = moeglich(19);
  const text = (t) => `${t.tag}.${t.monat}.`;
  pruefe("19 Uhr: möglich genau vom 28. März bis zum 18. September (51,5° Nord)", text(abends[0]) === "28.3." && text(abends.at(-1)) === "18.9." && abends.length === 175, `${text(abends[0])} bis ${text(abends.at(-1))}, ${abends.length} Tage`);
  const imGarten = JAHR_2027.filter((t) => t.monat >= 3 && t.monat <= 10);
  pruefe("10, 13 und 16 Uhr: an jedem Tag von März bis Oktober möglich – am 21. Dezember um 16 Uhr nicht mehr", imGarten.every((t) => [10, 13, 16].every((h) => S.uhrzeitMoeglich(t, h, HIER))) && !S.uhrzeitMoeglich(tag(2027, 12, 21), 16, HIER));
  const s = S.standZurUhrzeit(tag(2027, 6, 8), 16, { ...HIER, drehung: 1.58 });
  const direkt = S.sonnenstand(Date.UTC(2027, 5, 8, 14), 51.5, 7.5);
  pruefe("Stand zur Uhrzeit: 16 Uhr im Juni ist 14 Uhr Weltzeit – mit der Richtung im Messnetz", s.zeit === Date.UTC(2027, 5, 8, 14) && s.hoehe === direkt.hoehe && etwa(s.azimutGitter, direkt.azimut + 1.58, 1e-9) && s.minuteOrt === 960 && s.abschnitt === 2, `Höhe ${s.hoehe.toFixed(1)}°, Azimut ${s.azimut.toFixed(1)}°`);
  pruefe("Welcher Tag? Gewöhnlich heute; von November bis Februar der 15. März, als Ersatz gekennzeichnet", gleich(S.tagFuerUhrzeiten(tag(2027, 6, 8)), { jahr: 2027, monat: 6, tag: 8, ersatz: false }) && [11, 12, 1, 2].every((m) => gleich(S.tagFuerUhrzeiten(tag(2027, m, 28)), { jahr: 2027, monat: 3, tag: 15, ersatz: true })) && [3, 10].every((m) => S.tagFuerUhrzeiten(tag(2027, m, 1)).ersatz === false));
}

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
