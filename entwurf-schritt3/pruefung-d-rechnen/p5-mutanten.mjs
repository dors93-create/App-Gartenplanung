// =========================================================================
// Prüfung D – p5: kleine Mutantenprobe der Einheitstests von Schritt 3
// -------------------------------------------------------------------------
// Je Mutante: eine Kopie von src/ und tests/ (in mutanten/<id>/, nie in der
// Arbeitskopie), genau EINE kleine, plausible Änderung im Code, dann
// tests/plandaten.test.mjs und tests/planblatt.test.mjs. „überlebt“ heißt:
// beide Tests bestehen trotz des Fehlers – die Eigenschaft ist also nicht
// wirklich geprüft.
// Aufruf: node p5-mutanten.mjs [Anzahl gleichzeitig]
// =========================================================================
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";

const HIER = new URL("./mutanten/", import.meta.url).pathname;
const BASIS = HIER + "basis/";
const PARALLEL = Number(process.argv[2]) || 4;

const M = [
  // --- plandaten.js -------------------------------------------------------
  { id: "m01-offen-eigene-summe", datei: "src/plandaten.js", was: "„noch offen“ aus eigener Summe statt aus der Bilanz",
    alt: "offenQm: offenTeil ? offenTeil.qm : 0,", neu: "offenQm: Math.round(formFlaecheGrad(frei)),",
    vorne: 'import { flaecheVon } from "./gaerten.js";', vorneNeu: 'import { flaecheVon } from "./gaerten.js";\nimport { formFlaeche as formFlaecheGrad } from "./bilanz.js";' },
  { id: "m02-antippen-groesstes", datei: "src/plandaten.js", was: "Antippen: bei Flächen gewinnt das größte statt des kleinsten",
    alt: "} else if (!flaeche || o.flaeche <= flaeche.flaeche) {", neu: "} else if (!flaeche || o.flaeche >= flaeche.flaeche) {" },
  { id: "m03-nordwinkel-vorzeichen", datei: "src/plandaten.js", was: "Drehung in die falsche Richtung",
    alt: "const nordWinkel = STANDARD.nordOben ? nordWinkelAn(ursprung) : 0;", neu: "const nordWinkel = STANDARD.nordOben ? -nordWinkelAn(ursprung) : 0;" },
  { id: "m04-umgebung-150m", datei: "src/plandaten.js", was: "Objekte bis 150 m weit weg kommen aufs Blatt (statt 15 m)",
    alt: "const drin = alle.filter(({ p }) => ueberlappen(p.umriss, umgebung));", neu: "const drin = alle.filter(({ p }) => ueberlappen(p.umriss, umRand(umGrundstueck, 150)));" },
  { id: "m05-linie-mitte-statt-rand", datei: "src/plandaten.js", was: "Antippen: Abstand zur Mittellinie statt zum gezeichneten Rand",
    alt: "const abstand = Math.max(0, abstandZurLinie(punkt, o.punkte) - o.zeichenBreite / 2);", neu: "const abstand = Math.max(0, abstandZurLinie(punkt, o.punkte));" },
  { id: "m06-stapel-groesseres-oben", datei: "src/plandaten.js", was: "Stapelfolge: bei gleichem Rang das größere oben",
    alt: "a.p.rang - b.p.rang || b.p.flaeche - a.p.flaeche || a.nr - b.nr", neu: "a.p.rang - b.p.rang || a.p.flaeche - b.p.flaeche || a.nr - b.nr" },
  { id: "m07-rahmen-nicht-begrenzt", datei: "src/plandaten.js", was: "Rahmen nicht auf die Umgebung begrenzt",
    alt: "r.x2 = Math.max(r.x2, Math.min(p.umriss.x2, umgebung.x2));", neu: "r.x2 = Math.max(r.x2, p.umriss.x2);" },
  { id: "m08-prozent-gerundet", datei: "src/plandaten.js", was: "Prozent selbst gerundet statt aus der Bilanz",
    alt: "offenProzent: offenTeil ? offenTeil.prozent : 0,", neu: "offenProzent: offenTeil ? Math.round(offenTeil.anteil * 100) : 0," },
  { id: "m09-hoehe-etwa-vertauscht", datei: "src/plandaten.js", was: "Steckbrief: „etwa“ bei selbst eingezeichneter Höhe",
    alt: 'const geschaetzt = !!o.herkunft && o.herkunft.quelle === "hoehenmodell";', neu: 'const geschaetzt = !o.herkunft || o.herkunft.quelle !== "hoehenmodell";' },
  // --- beschriftung.js ----------------------------------------------------
  { id: "m10-kurzname-20", datei: "src/beschriftung.js", was: "Name auf 20 statt 19 Zeichen + „…“ gekürzt",
    alt: "return zeichen.slice(0, ETIKETT_NAME_MAX - 1).join(\"\").trimEnd() + \"…\";", neu: "return zeichen.slice(0, ETIKETT_NAME_MAX).join(\"\").trimEnd() + \"…\";" },
  { id: "m11-schnellweg-akzente", datei: "src/beschriftung.js", was: "Schnellweg auch für Akzente zum Aufsetzen (U+0300…)",
    alt: "const einfacherText = /^[\\u0020-\\u02ff\\u2010-\\u20cf]*$/;", neu: "const einfacherText = /^[\\u0020-\\u036f\\u2010-\\u20cf]*$/;" },
  // --- planblatt.js -------------------------------------------------------
  { id: "m12-seitenlaengen-innen", datei: "src/planblatt.js", was: "Seitenlängen innen statt außen",
    alt: "const seite = umlauf * (ri === 0 ? 1 : -1);", neu: "const seite = -umlauf * (ri === 0 ? 1 : -1);" },
  { id: "m13-emoji-halb-so-breit", datei: "src/planblatt.js", was: "Emoji nur 0,6 statt 1,2 Schriftgrößen breit geschätzt",
    alt: "export const EMOJI_BREITE = 1.2; // in Schriftgrößen", neu: "export const EMOJI_BREITE = 0.6; // in Schriftgrößen" },
  { id: "m14-textkasten-niedrig", datei: "src/planblatt.js", was: "Kasten der Skizzen-Schrift nur halb so hoch",
    alt: "oben: 0.96, unten: 0.3, halo: 3.2", neu: "oben: 0.48, unten: 0.15, halo: 3.2" },
  { id: "m15-kein-zuschlag", datei: "src/planblatt.js", was: "Textbreite ohne Zuschlag und 15 % schmaler",
    alt: "return (summe / 1000) * g * 1.03;", neu: "return (summe / 1000) * g * 0.85;" },
  { id: "m16-grundstueck-unten", datei: "src/planblatt.js", was: "Grundstück unter statt über den Objekten",
    alt: "  farbe += speicher.grund.svg;\n", neu: "  farbe = speicher.grund.svg + farbe;\n" },
  { id: "m17-offen-oben", datei: "src/planblatt.js", was: "„noch offen“ über statt unter den Objekten",
    alt: "      offenG = speicher.offen.g;\n      farbe += speicher.offen.svg;", neu: "      offenG = speicher.offen.g;\n      var offenSpaeter = speicher.offen.svg;" ,
    zusatz: [["  farbe += speicher.grund.svg;\n", "  if (typeof offenSpaeter === \"string\") farbe += offenSpaeter;\n  farbe += speicher.grund.svg;\n"]] },
  { id: "m18-zufall-nach-reihenfolge", datei: "src/planblatt.js", was: "Zufall je Objekt hängt von der Reihenfolge im Bild ab",
    alt: "const seed = streuwert(o.id);", neu: "const seed = streuwert(o.id) + gezeichnet.length;" },
  { id: "m19-kulisse-halb", datei: "src/planblatt.js", was: "Kulisse wird nur halb so weit gemalt",
    alt: "const bildL = { x1: -K - ox, y1: -K - oy, x2: breite + K - ox, y2: hoehe + K - oy };", neu: "const bildL = { x1: -K / 2 - ox, y1: -K / 2 - oy, x2: breite + K / 2 - ox, y2: hoehe + K / 2 - oy };" },
  { id: "m20-abstand-0", datei: "src/planblatt.js", was: "Etiketten ohne 2 px Abstand",
    alt: "if (belegt.some((b) => ueberlappt(b, box, 2))) continue;", neu: "if (belegt.some((b) => ueberlappt(b, box, -1))) continue;" },
  { id: "m21-nachbarbaum-durchgezogen", datei: "src/planblatt.js", was: "Nachbarbaum ohne gestrichelten Umriss",
    alt: 'strichart: t.nachbar ? "5 3.5" : undefined', neu: "strichart: undefined" },
  { id: "m22-vereinfacht-1pxm", datei: "src/planblatt.js", was: "vereinfacht erst unter 1 px/m",
    alt: "const vereinfacht = s < STANDARD.vereinfachtUnterPxJeM;", neu: "const vereinfacht = s < 1;" },
  { id: "m23-einpassen-ohne-rand", datei: "src/planblatt.js", was: "Einpassen ohne den Rand für die Seitenlängen",
    alt: "const rand = STANDARD.etikettRandPx;\n  const vb", neu: "const rand = 0;\n  const vb" },
  { id: "m24-speicher-ohne-massstab", datei: "src/planblatt.js", was: "Zwischenspeicher vergisst den Maßstab",
    alt: "const speicher = speicherFuer(plan, `${praefix}|${s}`, () => macheStift(stil, praefix));", neu: "const speicher = speicherFuer(plan, `${praefix}`, () => macheStift(stil, praefix));" },
  { id: "m25-offen-sauber-papier", datei: "src/planblatt.js", was: "„noch offen“ in Sauber in Papierfarbe",
    alt: "sauberFuellung: STANDARD.offenSauber,", neu: "sauberFuellung: STANDARD.papier.sauber," },
  { id: "m26-ueber-den-rand-ueberall", datei: "src/planblatt.js", was: "Etikett über den Rand hinaus ohne Prüfung, worauf es steht",
    alt: "if (!k.innen && stoesstAn(box, hindernisse, e.id)) continue;", neu: "if (!k.innen && !k.ueber && stoesstAn(box, hindernisse, e.id)) continue;" },
  { id: "m27-seitenlaenge-1m-statt-meter", datei: "src/planblatt.js", was: "Seitenlänge aus den Bildpunkten mit falschem Maßstab",
    alt: "const meter = Math.hypot(bm[0] - am[0], bm[1] - am[1]);", neu: "const meter = Math.hypot(bm[0] - am[0], bm[1] - am[1]) * 1.02;" },
];

function anwenden(m, ziel) {
  const pfad = ziel + m.datei;
  let text = readFileSync(pfad, "utf8");
  const ersetze = (alt, neu) => {
    const n = text.split(alt).length - 1;
    if (n !== 1) throw new Error(`${m.id}: „${alt.slice(0, 60)}“ kommt ${n}-mal vor`);
    text = text.replace(alt, () => neu);
  };
  if (m.vorne) ersetze(m.vorne, m.vorneNeu);
  ersetze(m.alt, m.neu);
  for (const [a, n] of m.zusatz || []) ersetze(a, n);
  writeFileSync(pfad, text);
}
function lauf(datei, wo) {
  return new Promise((fertig) => {
    const p = spawn(process.execPath, [datei], { cwd: wo });
    let aus = "";
    p.stdout.on("data", (d) => (aus += d));
    p.stderr.on("data", (d) => (aus += d));
    p.on("close", (code) => {
      const fehler = aus.split("\n").filter((z) => z.startsWith("FEHLER")).map((z) => z.slice(7, 120));
      const ergebnis = (aus.match(/ERGEBNIS: .*/) || ["(kein Ergebnis – Absturz?) " + aus.split("\n").slice(-4).join(" ")])[0];
      fertig({ code, fehler, ergebnis });
    });
  });
}
async function pruefeMutante(m) {
  const wo = HIER + m.id + "/";
  if (existsSync(wo)) rmSync(wo, { recursive: true });
  mkdirSync(wo, { recursive: true });
  cpSync(BASIS + "src", wo + "src", { recursive: true });
  cpSync(BASIS + "tests", wo + "tests", { recursive: true });
  symlinkSync("../../../../node_modules", wo + "node_modules");
  anwenden(m, wo);
  const [a, b] = await Promise.all([lauf("tests/plandaten.test.mjs", wo), lauf("tests/planblatt.test.mjs", wo)]);
  rmSync(wo, { recursive: true });
  return { m, a, b, ueberlebt: a.code === 0 && b.code === 0 };
}
const ergebnisse = [];
const warteschlange = [...M];
await Promise.all(Array.from({ length: PARALLEL }, async () => {
  while (warteschlange.length) {
    const m = warteschlange.shift();
    try {
      ergebnisse.push(await pruefeMutante(m));
    } catch (e) {
      ergebnisse.push({ m, fehler: String(e) });
    }
  }
}));
ergebnisse.sort((x, y) => x.m.id.localeCompare(y.m.id));
let ueberlebt = 0;
for (const r of ergebnisse) {
  if (r.fehler) { console.log(`${r.m.id}: NICHT ANWENDBAR – ${r.fehler}`); continue; }
  if (r.ueberlebt) ueberlebt++;
  console.log(`${r.ueberlebt ? "ÜBERLEBT " : "erkannt  "} ${r.m.id} – ${r.m.was}`);
  console.log(`          plandaten: ${r.a.ergebnis}${r.a.fehler.length ? " · " + r.a.fehler.slice(0, 2).join(" | ") : ""}`);
  console.log(`          planblatt: ${r.b.ergebnis}${r.b.fehler.length ? " · " + r.b.fehler.slice(0, 2).join(" | ") : ""}`);
}
console.log(`\n${ergebnisse.length} Mutanten, ${ueberlebt} überlebt (beide Einheitstests grün trotz Fehler)`);
