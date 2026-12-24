// Prüfung D (Rechnen), zweiter Versuch – r6: kleine Mutantenprobe.
// Je Mutante eine Kopie von src/ und tests/ in v2/mutanten2/<id>/ (nie in
// der Arbeitskopie), genau EINE kleine Änderung, dann
// tests/plandaten.test.mjs und tests/planblatt.test.mjs. „ÜBERLEBT“: beide
// bestehen trotz des Fehlers – die Eigenschaft ist nicht wirklich geprüft.
// Aufruf: node r6-mutanten.mjs [gleichzeitig]
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";

const IST = new URL("../../../", import.meta.url).pathname;
const HIER = new URL("./mutanten2/", import.meta.url).pathname;
const PARALLEL = Number(process.argv[2]) || 4;

const M = [
  // Nachprüfung der Mutanten, die im ersten Versuch überlebten
  { id: "m04-umgebung-150m", datei: "src/plandaten.js", was: "Objekte bis 150 m weit weg kommen aufs Blatt (statt 15 m)",
    alt: "const drin = alle.filter(({ p }) => ueberlappen(p.umriss, umgebung));", neu: "const drin = alle.filter(({ p }) => ueberlappen(p.umriss, umRand(umGrundstueck, 150)));" },
  { id: "m07-rahmen-nicht-begrenzt", datei: "src/plandaten.js", was: "Rahmen nicht auf die Umgebung (15 m) begrenzt",
    alt: "    r.x1 = Math.min(r.x1, Math.max(p.umriss.x1, umgebung.x1));\n    r.y1 = Math.min(r.y1, Math.max(p.umriss.y1, umgebung.y1));\n    r.x2 = Math.max(r.x2, Math.min(p.umriss.x2, umgebung.x2));\n    r.y2 = Math.max(r.y2, Math.min(p.umriss.y2, umgebung.y2));",
    neu: "    r.x1 = Math.min(r.x1, p.umriss.x1);\n    r.y1 = Math.min(r.y1, p.umriss.y1);\n    r.x2 = Math.max(r.x2, p.umriss.x2);\n    r.y2 = Math.max(r.y2, p.umriss.y2);" },
  { id: "m12-seitenlaengen-innen", datei: "src/planblatt.js", was: "Seitenlängen des Grundstücks innen statt außen",
    alt: "const seite = umlauf * (ri === 0 ? 1 : -1);", neu: "const seite = -umlauf * (ri === 0 ? 1 : -1);" },
  { id: "m13-emoji-halb-so-breit", datei: "src/planblatt.js", was: "Emoji nur 0,6 statt 1,2 Schriftgrößen breit geschätzt",
    alt: "export const EMOJI_BREITE = 1.2; // in Schriftgrößen", neu: "export const EMOJI_BREITE = 0.6; // in Schriftgrößen" },
  { id: "m14-textkasten-skizze-niedrig", datei: "src/planblatt.js", was: "Kasten der Skizzen-Schrift nur halb so hoch",
    alt: "oben: 0.96, unten: 0.3, halo: 3.2", neu: "oben: 0.48, unten: 0.15, halo: 3.2" },
  { id: "m17-offen-ueber-den-objekten", datei: "src/planblatt.js", was: "„noch offen“ über statt unter den Objekten gemalt",
    alt: "      offenG = speicher.offen.g;\n      farbe += speicher.offen.svg;", neu: "      offenG = speicher.offen.g;\n      var offenSpaeter = speicher.offen.svg;",
    zusatz: [["  farbe += speicher.grund.svg;\n", "  if (typeof offenSpaeter === \"string\") farbe += offenSpaeter;\n  farbe += speicher.grund.svg;\n"]] },
  // Neue Mutanten
  { id: "n1-seitenlaengen-auf-der-linie", datei: "src/planblatt.js", was: "Seitenlängen genau auf der Grenzlinie statt daneben (Abstand 0)",
    alt: "const abst = groesse * 0.55 + 4;", neu: "const abst = 0;" },
  { id: "n2-textkasten-sauber-niedrig", datei: "src/planblatt.js", was: "Kasten der Schrift in „Sauber“ nur halb so hoch",
    alt: "oben: 1.005, unten: 0.295, halo: 2.6", neu: "oben: 0.5, unten: 0.15, halo: 2.6" },
  { id: "n3-hecke-kein-hindernis", datei: "src/planblatt.js", was: "Etiketten dürfen auch Hecken überdecken (nicht nur Zäune)",
    alt: '.filter((g) => g.o.typ !== "rasen" && g.o.typ !== "zaun")', neu: '.filter((g) => g.o.typ !== "rasen" && g.o.art !== "linie")' },
  { id: "n4-nachbarbaum-nur-innen", datei: "src/planblatt.js", was: "Nachbarbaum ohne Namen bekommt kein Etikett daneben",
    alt: '(g.r !== undefined && (!!o.name || o.typ === "nachbarbaum"))', neu: "(g.r !== undefined && !!o.name)" },
  { id: "n5-wackeln-groesser", datei: "src/planblatt.js", was: "Etiketten der Skizze bis 6° schief statt bis 1,4°",
    alt: "zwischen(zufall(streuwert(\"etikett-\" + id)), -1.4, 1.2)", neu: "zwischen(zufall(streuwert(\"etikett-\" + id)), -6, 6)" },
  { id: "n6-kein-ueber-den-rand", datei: "src/planblatt.js", was: "Platz „über den Rand hinaus“ fällt weg",
    alt: 'for (const stelle of ["innen", "aussen", "ueber"]) {', neu: 'for (const stelle of ["innen", "aussen"]) {' },
  { id: "n7-durchmesser-ohne-zeichen", datei: "src/plandaten.js", was: "Durchmesser im Steckbrief ohne „Ø“",
    alt: 'if (o.art === "kreis") zeilen.push(["Krone", `${STANDARD.durchmesser} ${fMeter(o.durchmesser)}`]);', neu: 'if (o.art === "kreis") zeilen.push(["Krone", fMeter(o.durchmesser)]);' },
  { id: "n8-rest-rasen-rand-um-loecher", datei: "src/planblatt.js", was: "Rest-Rasen umrandet auch seine Löcher",
    alt: "svg += s.form(g.o.rest ? aussenRingeVon(g) : g.ringe,", neu: "svg += s.form(g.ringe," },
  { id: "n9-seitenlaengen-auch-kurze", datei: "src/planblatt.js", was: "Seitenlängen auch an zu kurzen Seiten (Text länger als die Seite)",
    alt: "if (meter < 1 || lpx < w + 10) return;", neu: "if (meter < 1) return;" },
];

function anwenden(m, ziel) {
  const pfad = ziel + m.datei;
  let text = readFileSync(pfad, "utf8");
  const n = text.split(m.alt).length - 1;
  if (n !== 1) throw new Error(`${m.id}: Stelle ${n}-mal gefunden`);
  text = text.replace(m.alt, m.neu);
  for (const [a, b] of m.zusatz || []) {
    if (text.split(a).length - 1 !== 1) throw new Error(`${m.id}: Zusatz-Stelle nicht eindeutig`);
    text = text.replace(a, b);
  }
  writeFileSync(pfad, text);
}
function lauf(dir, test) {
  return new Promise((ok) => {
    const p = spawn("node", [`tests/${test}`], { cwd: dir, env: { ...process.env } });
    let aus = "";
    p.stdout.on("data", (d) => (aus += d));
    p.stderr.on("data", (d) => (aus += d));
    const uhr = setTimeout(() => p.kill("SIGKILL"), 15 * 60 * 1000);
    p.on("close", (code) => { clearTimeout(uhr); ok({ code, aus }); });
  });
}
async function eine(m) {
  const dir = HIER + m.id + "/";
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  cpSync(IST + "src", dir + "src", { recursive: true });
  cpSync(IST + "tests", dir + "tests", { recursive: true, filter: (q) => !q.includes("/ausgabe") });
  symlinkSync(IST + "node_modules", dir + "node_modules");
  writeFileSync(dir + "package.json", readFileSync(IST + "package.json"));
  anwenden(m, dir);
  const a = await lauf(dir, "plandaten.test.mjs"), b = await lauf(dir, "planblatt.test.mjs");
  const erg = (r) => (r.aus.match(/ERGEBNIS: .*/) || ["(kein Ergebnis, Code " + r.code + ")"])[0];
  const fehl = (r) => r.aus.split("\n").filter((z) => z.startsWith("FEHLER")).map((z) => z.slice(7, 150)).slice(0, 2).join(" | ");
  // Zeitprüfungen („höchstens … ms“) zählen nicht als Erkennung: Sie
  // scheitern auch ohne Fehler, wenn die Maschine gerade ausgelastet ist.
  const echteFehler = (r) => r.aus.split("\n").filter((z) => z.startsWith("FEHLER") && !/höchstens [\d.]+ ms|deutlich schneller/.test(z));
  const ueberlebt = echteFehler(a).length === 0 && echteFehler(b).length === 0;
  return `${ueberlebt ? "ÜBERLEBT" : "erkannt "}  ${m.id} – ${m.was}\n          plandaten: ${erg(a)}${fehl(a) ? " · " + fehl(a) : ""}\n          planblatt: ${erg(b)}${fehl(b) ? " · " + fehl(b) : ""}`;
}
mkdirSync(HIER, { recursive: true });
// NUR=id1,id2 wählt Mutanten aus (für einen einzelnen, ungestörten Lauf)
if (process.env.NUR) { const nur = process.env.NUR.split(","); M.splice(0, M.length, ...M.filter((m) => nur.includes(m.id))); }
const ergebnisse = new Array(M.length);
let naechste = 0;
await Promise.all(Array.from({ length: PARALLEL }, async () => {
  while (naechste < M.length) {
    const i = naechste++;
    ergebnisse[i] = await eine(M[i]);
    console.error(`fertig: ${M[i].id}`);
  }
}));
const text = ergebnisse.join("\n") + `\n\n${M.length} Mutanten, ${ergebnisse.filter((e) => e.startsWith("ÜBERLEBT")).length} überlebt (beide Einheitstests grün trotz Fehler)\n`;
writeFileSync(new URL(process.env.NUR ? "./r6-mutanten-einzeln.txt" : "./r6-mutanten.txt", import.meta.url), text);
console.log(text);
