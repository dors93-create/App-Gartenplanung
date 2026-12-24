// =========================================================================
// Prüfung Schritt 3 – Datenfarben des Plans (PLAN_TYPEN, Entwurf zeichnen)
// -------------------------------------------------------------------------
// Wie weit liegen die Grundtöne („hell“) der Typen auseinander – normal und
// mit simulierter Farbsehschwäche (Deuteranopie, Protanopie; Matrizen nach
// Machado u. a. 2009, Stärke 1,0)? Maß: CIEDE2000 (ΔE00). Faustregel: unter
// etwa 5 kaum, unter etwa 10 schwer zu unterscheiden (kleine Flächen).
// CLAUDE.md verlangt für Datenfarben eine solche Prüfung (Flächenbilanz).
// Die Farben werden aus zeichnen/planblatt.js gelesen (Textstelle PLAN_TYPEN).
// Aufruf: node werkzeuge/farben-cvd.mjs → messungen/farben-cvd.txt
// =========================================================================
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HIER = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const quelle = readFileSync(path.join(HIER, "../zeichnen/planblatt.js"), "utf8");
const block = quelle.slice(quelle.indexOf("const PLAN_TYPEN = {"), quelle.indexOf("};", quelle.indexOf("const PLAN_TYPEN = {")));
const farben = {};
for (const m of block.matchAll(/^\s+(\w+): \{[^}]*hell: "(#[0-9a-f]{6})"/gim)) farben[m[1]] = m[2];

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const MATRIX = {
  deuteranopie: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  protanopie: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
};
function simuliere(rgb, art) {
  if (!art) return rgb;
  const l = rgb.map(lin), M = MATRIX[art];
  return M.map((z) => gam(Math.min(1, Math.max(0, z[0] * l[0] + z[1] * l[1] + z[2] * l[2]))));
}
function lab(rgb) {
  const [r, g, b] = rgb.map(lin);
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, y = 0.2126 * r + 0.7152 * g + 0.0722 * b, z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}
function de2000([L1, a1, b1], [L2, a2, b2]) {
  const rad = Math.PI / 180, C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cm = (C1 + C2) / 2;
  const G = 0.5 * (1 - Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)));
  const a1p = a1 * (1 + G), a2p = a2 * (1 + G), C1p = Math.hypot(a1p, b1), C2p = Math.hypot(a2p, b2);
  const h = (a, b) => { const w = Math.atan2(b, a) / rad; return w < 0 ? w + 360 : w; };
  const h1p = h(a1p, b1), h2p = h(a2p, b2), dLp = L2 - L1, dCp = C2p - C1p;
  let dhp = h2p - h1p; if (C1p * C2p === 0) dhp = 0; else if (dhp > 180) dhp -= 360; else if (dhp < -180) dhp += 360;
  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin((dhp / 2) * rad), Lpm = (L1 + L2) / 2, Cpm = (C1p + C2p) / 2;
  let hpm = h1p + h2p; if (C1p * C2p !== 0) hpm = Math.abs(h1p - h2p) > 180 ? (h1p + h2p + (h1p + h2p < 360 ? 360 : -360)) / 2 : (h1p + h2p) / 2;
  const T = 1 - 0.17 * Math.cos((hpm - 30) * rad) + 0.24 * Math.cos(2 * hpm * rad) + 0.32 * Math.cos((3 * hpm + 6) * rad) - 0.2 * Math.cos((4 * hpm - 63) * rad);
  const dTheta = 30 * Math.exp(-(((hpm - 275) / 25) ** 2)), RC = 2 * Math.sqrt(Cpm ** 7 / (Cpm ** 7 + 25 ** 7));
  const SL = 1 + (0.015 * (Lpm - 50) ** 2) / Math.sqrt(20 + (Lpm - 50) ** 2), SC = 1 + 0.045 * Cpm, SH = 1 + 0.015 * Cpm * T, RT = -Math.sin(2 * dTheta * rad) * RC;
  return Math.sqrt((dLp / SL) ** 2 + (dCp / SC) ** 2 + (dHp / SH) ** 2 + RT * (dCp / SC) * (dHp / SH));
}
const typen = Object.keys(farben);
const zeilen = [`Datenfarben PLAN_TYPEN (Grundton „hell“) – ${typen.length} Typen: ${typen.map((t) => t + " " + farben[t]).join(", ")}`, ""];
for (const art of [null, "deuteranopie", "protanopie"]) {
  const paare = [];
  for (let i = 0; i < typen.length; i++) for (let j = i + 1; j < typen.length; j++) {
    const d = de2000(lab(simuliere(hex(farben[typen[i]]), art)), lab(simuliere(hex(farben[typen[j]]), art)));
    paare.push([d, typen[i], typen[j]]);
  }
  paare.sort((a, b) => a[0] - b[0]);
  zeilen.push(`${art || "normales Sehen"}: Paare mit ΔE00 < 10: ${paare.filter((p) => p[0] < 10).map(([d, a, b]) => `${a}/${b} ${d.toFixed(1)}`).join(" · ") || "keine"}`);
}
const text = zeilen.join("\n") + "\n";
writeFileSync(path.join(HIER, "messungen/farben-cvd.txt"), text);
process.stdout.write(text);
