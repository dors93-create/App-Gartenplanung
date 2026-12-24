// =========================================================================
// Bauplan Schritt 3 – Nachprüfung Fund 7: sehr große Gärten
// -------------------------------------------------------------------------
// Misst ohne Browser (Node), wie lange das ganze Blatt des Entwurfs
// „zeichnen“ (entwurf-schritt3/zeichnen/planblatt.js, erstellePlan) für
// erfundene Gärten braucht und wie groß das SVG wird – vom Beispielgarten
// bis zu einem „riesigen“ Garten (200 × 200 m = 4 ha, 1000 Objekte, mit
// Rest-Rasen), den die Entwürfe nicht prüfen. Dazu der Maßstab, in dem das
// Grundstück auf dem Handy eingepasst stünde (Breite 390 px, je Seite 26 px
// Rand), die Rechenzeit von planAusGarten (Entwurf einbau) und wie viel
// Zeit davon das Setzen der Etiketten kostet (Profil:
// Anteil der Selbstzeit der Etiketten-Funktionen an der ganzen Zeit).
// Median aus 7 Läufen nach 2 Aufwärmläufen. Liest nur.
// Aufruf: node p7-riesig.mjs → ../messungen/p7-riesig.txt
// =========================================================================
import { writeFileSync } from "node:fs";
import os from "node:os";
import { Session } from "node:inspector/promises";

const E = new URL("../../", import.meta.url); // entwurf-schritt3/
const pb = await import(new URL("zeichnen/planblatt.js", E).href);
const pd = await import(new URL("einbau/kopie/src/plandaten.js", E).href);
const bsp = await import(new URL("zeichnen/beispielgaerten.mjs", E).href);

const median = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
function miss(f, laeufe = 7) {
  let r;
  for (let i = 0; i < 2; i++) r = f();
  const zeiten = [];
  for (let i = 0; i < laeufe; i++) {
    const t0 = performance.now();
    r = f();
    zeiten.push(performance.now() - t0);
  }
  return { ms: median(zeiten), max: Math.max(...zeiten), r };
}

const gaerten = [
  ["Beispielgarten", bsp.beispielGarten(), [24.6, 33]],
  ["groß 95 × 95 m, 300 Objekte, Rest-Rasen", bsp.grosserGarten(true), [95, 95]],
  ["riesig 200 × 200 m, 1000 Objekte, Rest-Rasen", bsp.erzeugeGarten({ breite: 200, tiefe: 200, anzahl: 1000, startwert: 11, restRasen: true }), [200, 200]],
];

const zeilen = [
  `Sehr große Gärten (eigene Messung), Node ${process.version}, ${os.cpus()[0].model}, ${os.cpus().length} Kerne – ${new Date().toISOString()}`,
  "Ganzes Blatt (erstellePlan des Entwurfs zeichnen); Median aus 7 Läufen (in Klammern der langsamste).",
  "",
];
for (const [name, g, [bx, by]] of gaerten) {
  // eingepasst am iPhone 13 hochkant: 390 px breit, je Seite 26 px Rand; Rahmen ≈ Grundstück + 2 × 16 m
  const sHandy = (390 - 52) / (Math.max(bx, by) + 32);
  const d = miss(() => pd.planAusGarten(g));
  zeilen.push(`${name}: ${g.objekte.length} Objekte; eingepasst am Handy etwa ${sHandy.toFixed(1)} px/m; planAusGarten (Entwurf einbau) ${d.ms.toFixed(0)} ms (${d.max.toFixed(0)})`);
  for (const breite of [390, 1000]) {
    for (const stil of ["skizze", "sauber"]) {
      const m = miss(() => pb.erstellePlan(g, { stil, breite }));
      zeilen.push(`  ${stil.padEnd(6)} ${String(breite).padStart(4)} px: ${m.ms.toFixed(0).padStart(4)} ms (${m.max.toFixed(0)}), SVG ${(m.r.svg.length / 1024).toFixed(0)} KB, Etiketten ${m.r.etiketten.gesetzt.length} gesetzt / ${m.r.etiketten.weggelassen.length} weg`);
    }
  }
}

// Profil des riesigen Gartens (Skizze, 390 px): wo bleibt die Zeit?
const [, riesig] = gaerten[2];
const sitzung = new Session();
sitzung.connect();
await sitzung.post("Profiler.enable");
await sitzung.post("Profiler.setSamplingInterval", { interval: 200 });
await sitzung.post("Profiler.start");
for (let i = 0; i < 5; i++) pb.erstellePlan(riesig, { stil: "skizze", breite: 390 });
const { profile } = await sitzung.post("Profiler.stop");
sitzung.disconnect();
// Selbstzeit je Funktion (Anzahl Proben), nach Datei und Funktionsname
const zaehl = new Map();
const knoten = new Map(profile.nodes.map((n) => [n.id, n]));
const proben = profile.samples.length;
for (const id of profile.samples) {
  const n = knoten.get(id);
  const f = n.callFrame;
  const datei = f.url.split("/").slice(-2).join("/") || "(intern)";
  const schluessel = `${f.functionName || "(anonym)"} · ${datei}`;
  zaehl.set(schluessel, (zaehl.get(schluessel) || 0) + 1);
}
const liste = [...zaehl.entries()].sort((a, b) => b[1] - a[1]);
const anteil = (filter) => liste.filter(([k]) => filter(k)).reduce((s, [, n]) => s + n, 0) / proben;
zeilen.push("");
zeilen.push(`Profil riesig, Skizze, 390 px (5 Läufe, ${proben} Proben) – Selbstzeit:`);
zeilen.push(`  rough.js zusammen: ${(100 * anteil((k) => k.includes("roughjs") || k.includes("rough."))).toFixed(0)} %`);
const ETIKETT = ["setzeEtiketten", "kastenTrifftForm", "stoesstAn", "passtInnen", "kandidatenFuer", "passtInForm", "streckeTrifftKasten", "imRing", "imForm", "randAbstand", "abstandStrecke", "kastenVon", "textBreite", "schnittFuer", "passendKuerzen"];
zeilen.push(`  Etiketten-Setzer und seine Geometrie-Helfer: ${(100 * anteil((k) => ETIKETT.some((e) => k.startsWith(e + " ")))).toFixed(0)} %`);
zeilen.push("  die 12 teuersten Funktionen:");
for (const [k, n] of liste.slice(0, 12)) zeilen.push(`    ${((100 * n) / proben).toFixed(1).padStart(5)} %  ${k}`);

const text = zeilen.join("\n") + "\n";
writeFileSync(new URL("../messungen/p7-riesig.txt", import.meta.url), text);
process.stdout.write(text);
