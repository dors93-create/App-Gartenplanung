// =========================================================================
// Bauplan Schritt 3 – Nachprüfung Fund 11: Datenfarben des Plans und
// Farbsehschwäche
// -------------------------------------------------------------------------
// Eigene Rechnung (unabhängig vom Skript der Prüfung):
//   - Farbabstand CIEDE2000 (ΔE00, Sharma u. a. 2005) zwischen je zwei Typen
//   - Farbsehschwäche nachgestellt mit den Matrizen von Machado, Oliveira und
//     Fernandes (2009, volle Stärke), angewandt auf lineares sRGB
//   - zwei Fassungen jeder Farbe: der Grundton „hell“ aus PLAN_TYPEN (Entwurf
//     zeichnen, planblatt.js) und die Fläche, wie sie im Stil „Sauber“ auf
//     dem Papier (#fbfaf7) erscheint (Grundton mit der Deckkraft der
//     Hauptfüllung des Symbols – aus planblatt.js abgelesen)
//   - je Typ seine „Kennung“: woran man ihn außer an der Farbe erkennt
//     (aus den Symbol-Funktionen in planblatt.js abgelesen)
// Ausgegeben werden alle Paare mit ΔE00 < 10 (in irgendeiner Sicht) und ob
// sie sich in der Kennung unterscheiden. Paare ohne beides: Handlungsbedarf.
// Aufruf: node p11-farben.mjs → ../messungen/p11-farben.txt
// =========================================================================
import { readFileSync, writeFileSync } from "node:fs";

// ---- Farben aus planblatt.js lesen (nur „hell“) ---------------------------
const quelle = readFileSync(new URL("../../zeichnen/planblatt.js", import.meta.url), "utf8");
const block = quelle.slice(quelle.indexOf("const PLAN_TYPEN = {"), quelle.indexOf("};", quelle.indexOf("const PLAN_TYPEN = {")));
const HELL = {};
for (const m of block.matchAll(/^\s+(\w+): \{ symbol: "(\w+)", hell: "(#[0-9a-f]{6})"/gm)) HELL[m[1]] = { symbol: m[2], hell: m[3] };

// Deckkraft der Hauptfüllung im Stil „Sauber“ (planblatt.js, sauberDeckkraft
// bzw. Vorgabe min(1, deckkraft + 0,3)); Zaun ist eine Linie (volle Farbe)
const DECKKRAFT_SAUBER = { haus: 0.85, garage: 0.85, carport: 0.55, ueberdachung: 0.55, gartenhaus: 0.75, gewaechshaus: 0.7, stellplatz: 0.75, terrasse: 0.8, weg: 0.7, pool: 0.85, beet: 0.75, rasen: 0.55, baum: 0.92, nachbarbaum: 0.85, hecke: 0.85, zaun: 1 };
// Kennung: Form und Muster, woran man den Typ ohne Farbe erkennt
const KENNUNG = {
  haus: "Fläche, kräftiger Rand, Schraffur", garage: "Fläche, kräftiger Rand, Kreuzschraffur",
  carport: "Fläche, gestrichelter Rand, Kreuz und Pfosten", ueberdachung: "Fläche, gestrichelter Rand, Kreuz und Pfosten",
  gartenhaus: "Fläche, Walmdach", gewaechshaus: "Fläche, Sprossen", stellplatz: "Fläche, Pflaster", terrasse: "Fläche, Platten",
  weg: "Fläche, Splitt", pool: "Fläche, Einfassung und Wellen", beet: "Fläche, Buckelrand, Tupfen, Blüten", rasen: "Fläche, Halme",
  baum: "Kreis, Krone mit Schatten", nachbarbaum: "Kreis, Krone gestrichelt", hecke: "Band mit Buckeln", zaun: "Linie mit Pfosten",
};
const PAPIER_SAUBER = "#fbfaf7";

// ---- Farbrechnung --------------------------------------------------------
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const zuLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const ausLinear = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const klemme = (v) => Math.min(1, Math.max(0, v));
function mische(vorne, hinten, a) { // im sRGB-Raum, wie der Browser Deckkraft rechnet
  const v = hex(vorne), h = hex(hinten);
  return v.map((x, i) => a * x + (1 - a) * h[i]);
}
const MACHADO = {
  normal: null,
  protanopie: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopie: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritanopie: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
function sicht(rgb, art) {
  const m = MACHADO[art];
  if (!m) return rgb;
  const l = rgb.map(zuLinear);
  return m.map((z) => ausLinear(klemme(z[0] * l[0] + z[1] * l[1] + z[2] * l[2])));
}
function lab(rgb) {
  const [r, g, b] = rgb.map(zuLinear);
  const x = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047;
  const y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b;
  const z = (0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883;
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}
function de2000([L1, a1, b1], [L2, a2, b2]) {
  const rad = Math.PI / 180;
  const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cm = (C1 + C2) / 2;
  const G = 0.5 * (1 - Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)));
  const a1p = (1 + G) * a1, a2p = (1 + G) * a2;
  const C1p = Math.hypot(a1p, b1), C2p = Math.hypot(a2p, b2);
  const h = (b, a) => { if (a === 0 && b === 0) return 0; const w = Math.atan2(b, a) / rad; return w < 0 ? w + 360 : w; };
  const h1p = h(b1, a1p), h2p = h(b2, a2p);
  const dLp = L2 - L1, dCp = C2p - C1p;
  let dhp = 0;
  if (C1p * C2p !== 0) { dhp = h2p - h1p; if (dhp > 180) dhp -= 360; else if (dhp < -180) dhp += 360; }
  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin((dhp / 2) * rad);
  const Lpm = (L1 + L2) / 2, Cpm = (C1p + C2p) / 2;
  let hpm = h1p + h2p;
  if (C1p * C2p !== 0) { if (Math.abs(h1p - h2p) <= 180) hpm = (h1p + h2p) / 2; else hpm = h1p + h2p < 360 ? (h1p + h2p + 360) / 2 : (h1p + h2p - 360) / 2; }
  const T = 1 - 0.17 * Math.cos((hpm - 30) * rad) + 0.24 * Math.cos(2 * hpm * rad) + 0.32 * Math.cos((3 * hpm + 6) * rad) - 0.2 * Math.cos((4 * hpm - 63) * rad);
  const dTheta = 30 * Math.exp(-(((hpm - 275) / 25) ** 2));
  const Rc = 2 * Math.sqrt(Cpm ** 7 / (Cpm ** 7 + 25 ** 7));
  const Sl = 1 + (0.015 * (Lpm - 50) ** 2) / Math.sqrt(20 + (Lpm - 50) ** 2), Sc = 1 + 0.045 * Cpm, Sh = 1 + 0.015 * Cpm * T;
  const Rt = -Math.sin(2 * dTheta * rad) * Rc;
  return Math.sqrt((dLp / Sl) ** 2 + (dCp / Sc) ** 2 + (dHp / Sh) ** 2 + Rt * (dCp / Sc) * (dHp / Sh));
}
// Selbstprobe mit den Prüfpaaren aus Sharma u. a. (2005), Tabelle 1
const PROBE = [[[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425], [[50, -1.3802, -84.2814], [50, 0, -82.7485], 1.0], [[60.2574, -34.0099, 36.2677], [60.4626, -34.1751, 39.4387], 1.2644], [[22.7233, 20.0904, -46.694], [23.0331, 14.973, -42.5619], 2.0373]];
const probeOk = PROBE.every(([p, q, soll]) => Math.abs(de2000(p, q) - soll) < 1e-4);

// ---- Paare ---------------------------------------------------------------
const typen = Object.keys(HELL);
const zeilen = [
  `Datenfarben PLAN_TYPEN (Entwurf zeichnen) – eigene Rechnung, ${new Date().toISOString()}`,
  `Selbstprobe ΔE00 gegen die Prüfwerte von Sharma u. a. (2005): ${probeOk ? "stimmt" : "FALSCH"}`,
  `${typen.length} Typen: ${typen.map((t) => `${t} ${HELL[t].hell}`).join(", ")}`,
  "",
];
const fassungen = {
  Grundton: (t) => hex(HELL[t].hell),
  "Sauber auf Papier": (t) => mische(HELL[t].hell, PAPIER_SAUBER, DECKKRAFT_SAUBER[t] ?? 0.8),
};
const ohneUnterschied = new Map();
for (const [fname, farbe] of Object.entries(fassungen)) {
  zeilen.push(`${fname}:`);
  for (const art of Object.keys(MACHADO)) {
    const paare = [];
    for (let i = 0; i < typen.length; i++) for (let j = i + 1; j < typen.length; j++) {
      const p = typen[i], q = typen[j];
      const d = de2000(lab(sicht(farbe(p), art)), lab(sicht(farbe(q), art)));
      if (d < 10) {
        const gleicheKennung = KENNUNG[p] === KENNUNG[q];
        paare.push([d, `${p}/${q} ${d.toFixed(1)}${gleicheKennung ? " (GLEICHE Kennung)" : ""}`]);
        if (gleicheKennung) ohneUnterschied.set(`${p}/${q}`, [...(ohneUnterschied.get(`${p}/${q}`) || []), `${fname}, ${art} ${d.toFixed(1)}`]);
      }
    }
    paare.sort((a, b) => a[0] - b[0]);
    zeilen.push(`  ${art.padEnd(12)} ${paare.length} Paare unter 10: ${paare.map((x) => x[1]).join(" · ") || "keine"}`);
  }
  zeilen.push("");
}
zeilen.push("Kennungen (woran man den Typ außer an der Farbe erkennt):");
for (const t of typen) zeilen.push(`  ${t.padEnd(13)} ${KENNUNG[t] || "–"}`);
zeilen.push("");
zeilen.push(`Paare mit ΔE00 < 10 UND gleicher Kennung: ${ohneUnterschied.size ? [...ohneUnterschied.entries()].map(([k, v]) => `${k} (${v.join("; ")})`).join(" | ") : "keine"}`);
// Gegenprobe: Abstand zwischen Carport und Überdachung in allen Sichten
const cu = Object.keys(MACHADO).map((art) => `${art} ${de2000(lab(sicht(hex(HELL.carport.hell), art)), lab(sicht(hex(HELL.ueberdachung.hell), art))).toFixed(1)}`);
zeilen.push(`Carport/Überdachung, Grundton: ${cu.join(", ")}`);
const text = zeilen.join("\n") + "\n";
writeFileSync(new URL("../messungen/p11-farben.txt", import.meta.url), text);
process.stdout.write(text);
