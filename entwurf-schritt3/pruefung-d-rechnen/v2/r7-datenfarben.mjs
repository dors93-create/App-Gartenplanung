// Prüfung D (Rechnen), zweiter Versuch – r7: Datenfarben und Kennungen.
// Z12 verlangt je Typenpaar ΔE00 ≥ 10 (8 Sichten) ODER verschiedene
// Kennung, und prüft, dass die Merkmale der Kennung gezeichnet sind – aber
// nur bei 14 px/m. Hier: (1) die Paare unter ΔE00 10 (Rechnung wie Z12,
// übernommen aus tests/planblatt.test.mjs); (2) welche Merkmale bei
// Maßstäben wirklich gezeichnet werden, die eingepasst am Handy vorkommen
// (Bauplan 1.2: Beispielgarten am SE 8,9 px/m, großes Grundstück 2,0,
// schmales 9,9; riesig 1,5); (3) Paare, die sich dann weder in der Farbe
// (ΔE00 ≥ 10) noch in einem gezeichneten Merkmal unterscheiden.
// Nur lesen. Aufruf: node r7-datenfarben.mjs
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 };
const q = (p) => new URL(p, import.meta.url).href;
const pd = await import(q("../../../src/plandaten.js"));
const pb = await import(q("../../../src/planblatt.js"));
const B = await import(q("../../../tests/daten/plan-beispiele.mjs"));
const { bereinigeGarten } = await import(q("../../../src/gaerten.js"));

// --- Farbrechnung wie Z12 ---------------------------------------------------
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const zuLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const ausLinear = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const klemme = (v) => Math.min(1, Math.max(0, v));
const mische = (vorne, hinten, a) => { const v = hex(vorne), h = hex(hinten); return v.map((x, i) => a * x + (1 - a) * h[i]); };
const MACHADO = {
  normal: null,
  protanopie: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopie: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritanopie: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
const sicht = (rgb, art) => { const m = MACHADO[art]; if (!m) return rgb; const l = rgb.map(zuLinear); return m.map((z) => ausLinear(klemme(z[0] * l[0] + z[1] * l[1] + z[2] * l[2]))); };
function lab(rgb) {
  const [r, g, b] = rgb.map(zuLinear);
  const x = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047, y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b, zz = (0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883;
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(zz))];
}
function de2000([L1, a1, b1], [L2, a2, b2]) {
  const rad = Math.PI / 180, C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cm = (C1 + C2) / 2;
  const G = 0.5 * (1 - Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7))), a1p = (1 + G) * a1, a2p = (1 + G) * a2;
  const C1p = Math.hypot(a1p, b1), C2p = Math.hypot(a2p, b2);
  const h = (b, a) => { if (a === 0 && b === 0) return 0; const w = Math.atan2(b, a) / rad; return w < 0 ? w + 360 : w; };
  const h1p = h(b1, a1p), h2p = h(b2, a2p), dLp = L2 - L1, dCp = C2p - C1p;
  let dhp = 0;
  if (C1p * C2p !== 0) { dhp = h2p - h1p; if (dhp > 180) dhp -= 360; else if (dhp < -180) dhp += 360; }
  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin((dhp / 2) * rad), Lpm = (L1 + L2) / 2, Cpm = (C1p + C2p) / 2;
  let hpm = h1p + h2p;
  if (C1p * C2p !== 0) { if (Math.abs(h1p - h2p) <= 180) hpm = (h1p + h2p) / 2; else hpm = h1p + h2p < 360 ? (h1p + h2p + 360) / 2 : (h1p + h2p - 360) / 2; }
  const T = 1 - 0.17 * Math.cos((hpm - 30) * rad) + 0.24 * Math.cos(2 * hpm * rad) + 0.32 * Math.cos((3 * hpm + 6) * rad) - 0.2 * Math.cos((4 * hpm - 63) * rad);
  const dTheta = 30 * Math.exp(-(((hpm - 275) / 25) ** 2)), Rc = 2 * Math.sqrt(Cpm ** 7 / (Cpm ** 7 + 25 ** 7));
  const Sl = 1 + (0.015 * (Lpm - 50) ** 2) / Math.sqrt(20 + (Lpm - 50) ** 2), Sc = 1 + 0.045 * Cpm, Sh = 1 + 0.015 * Cpm * T, Rt = -Math.sin(2 * dTheta * rad) * Rc;
  return Math.sqrt((dLp / Sl) ** 2 + (dCp / Sc) ** 2 + (dHp / Sh) ** 2 + Rt * (dCp / Sc) * (dHp / Sh));
}
const papier = pd.STANDARD.papier.sauber;
const eintraege = Object.entries(pb.PLAN_TYPEN);
const minDe = (p, q) => {
  let d = Infinity;
  for (const fassung of ["grundton", "sauber"]) for (const art of Object.keys(MACHADO)) {
    const fa = fassung === "grundton" ? hex(p.hell) : mische(p.hell, papier, p.sauberDeckkraft);
    const fb = fassung === "grundton" ? hex(q.hell) : mische(q.hell, papier, q.sauberDeckkraft);
    d = Math.min(d, de2000(lab(sicht(fa, art)), lab(sicht(fb, art))));
  }
  return d;
};

// --- Welche Merkmale werden bei welchem Maßstab gezeichnet? -------------
// Je Typ eine Fläche von 6 m × 4 m (wie der Mustergarten in Z12), dazu
// Gartenhaus und Gewächshaus als L-Form, Baum, Nachbarbaum, Hecke, Zaun.
const M = B.ort(454000, 5744500);
const FL = ["haus", "garage", "carport", "ueberdachung", "gartenhaus", "gewaechshaus", "stellplatz", "terrasse", "weg", "pool", "beet", "rasen"];
const objekte = [
  ...FL.map((typ, i) => { const x = 2 + (i % 4) * 9, y = 2 + Math.floor(i / 4) * 7; return { id: typ, typ, art: "flaeche", coords: M.ring(B.R(x, y, x + 6, y + 4)) }; }),
  { id: "baum", typ: "baum", art: "kreis", center: M.punkt(5, 24.5), radius: 2.5 },
  { id: "nachbarbaum", typ: "nachbarbaum", art: "kreis", center: M.punkt(13, 24.5), radius: 2.5 },
  { id: "hecke", typ: "hecke", art: "linie", coords: [M.punkt(20, 24.5), M.punkt(38, 24.5)], breite: 0.8, hoehe: 1.8 },
  { id: "zaun", typ: "zaun", art: "linie", coords: [M.punkt(2, 28.5), M.punkt(38, 28.5)] },
  { id: "gartenhaus-L", typ: "gartenhaus", art: "flaeche", coords: M.ring([[2, 31], [8, 31], [8, 33], [5, 33], [5, 35], [2, 35]]) },
  { id: "gewaechshaus-L", typ: "gewaechshaus", art: "flaeche", coords: M.ring([[11, 31], [17, 31], [17, 33], [14, 33], [14, 35], [11, 35]]) },
];
const garten = bereinigeGarten({ format: "gruenriss-garten", version: 5, id: "g-r7", name: "Farbweg 1", geaendert: Date.UTC(2026, 11, 20), flurstuecke: [{ id: "R7", info: "", lage: "", amtlicheFlaeche: null, ring25832: M.ringUtm(B.R(0, 0, 40, 37)) }], objekte });
function gruppe(svg, id) {
  const start = svg.indexOf(`<g data-id="${id}"`);
  if (start < 0) return "";
  const re = /<g[\s>]|<\/g>/g; re.lastIndex = start; let t = 0, m;
  while ((m = re.exec(svg))) { if (m[0] === "</g>") { if (--t === 0) return svg.slice(start, m.index + 4); } else t++; }
  return "";
}
const merkmaleBei = (s) => {
  const plan = pd.planAusGarten(garten);
  // Ansicht so, dass der ganze Rahmen des Plans mit 20 px Rand im Bild ist
  // (Blattmeter: (0, 0) ist die Mitte des Grundstücks).
  const u = plan.rahmen;
  const ansicht = { s, ox: 20 - u.x1 * s, oy: 20 + u.y2 * s };
  const breite = Math.ceil((u.x2 - u.x1) * s + 40), hoehe = Math.ceil((u.y2 - u.y1) * s + 40);
  const r = pb.zeichnePlan(plan, { stil: "sauber", ansicht, breite, hoehe });
  const r2 = pb.zeichnePlan(pd.planAusGarten(garten), { stil: "skizze", ansicht, breite, hoehe });
  if (r.objekte.length !== objekte.length) throw new Error(`bei ${s} px/m nur ${r.objekte.length} von ${objekte.length} Objekten im Bild`);
  const aus = {};
  for (const o of objekte) {
    const m = (svg) => new Set([...gruppe(svg, o.id).matchAll(/class="pb-m-([a-z-]+)"/g)].map((x) => x[1]));
    aus[o.id] = { sauber: m(r.svg), skizze: m(r2.svg) };
  }
  return aus;
};
const MASSSTAEBE = [14, 11, 8.9, 6, 2.9, 2.0, 1.5];
const tabelle = Object.fromEntries(MASSSTAEBE.map((s) => [s, merkmaleBei(s)]));
console.log("(2) Gezeichnete Merkmale je Maßstab (Sauber; Skizze gleich, sonst angemerkt):");
for (const o of objekte) {
  const soll = pb.PLAN_TYPEN[o.typ].merkmale;
  const zeile = MASSSTAEBE.map((s) => { const m = tabelle[s][o.id]; const fehlt = soll.filter((x) => !m.sauber.has(x)); const fehltSk = soll.filter((x) => !m.skizze.has(x)); return `${s}: ${fehlt.length ? "ohne " + fehlt.join("+") : "alle"}${fehltSk.join() !== fehlt.join() ? ` (Skizze ${fehltSk.length ? "ohne " + fehltSk.join("+") : "alle"})` : ""}`; });
  console.log(`  ${o.id.padEnd(15)} ${soll.join("+").padEnd(28)} | ${zeile.join(" | ")}`);
}
// --- (1) und (3) --------------------------------------------------------
console.log("\n(1)/(3) Typenpaare unter ΔE00 10 (kleinster Wert der 8 Sichten) – und ob sich ihre GEZEICHNETEN Merkmale bei den Maßstäben unterscheiden:");
const paare = [];
for (let i = 0; i < eintraege.length; i++) for (let j = i + 1; j < eintraege.length; j++) {
  const [ta, a] = eintraege[i], [tb, b] = eintraege[j];
  const d = minDe(a, b);
  if (d >= 10) continue;
  const formA = ["baum", "nachbarbaum"].includes(ta) ? "Kreis" : ["hecke", "zaun"].includes(ta) ? "Linie" : "Fläche";
  const formB = ["baum", "nachbarbaum"].includes(tb) ? "Kreis" : ["hecke", "zaun"].includes(tb) ? "Linie" : "Fläche";
  const gleichBei = [];
  if (formA === formB) {
    for (const s of MASSSTAEBE) {
      const ma = tabelle[s][ta].sauber, mb = tabelle[s][tb].sauber;
      const gleich = ma.size === mb.size && [...ma].every((x) => mb.has(x));
      if (gleich) gleichBei.push(`${s} px/m: beide nur [${[...ma].join(", ") || "–"}]`);
    }
  }
  paare.push(`  ${ta}/${tb}: ΔE00 ${d.toFixed(1)}; Form ${formA === formB ? "gleich (" + formA + ")" : formA + " / " + formB}; ${gleichBei.length ? "GLEICHE gezeichnete Merkmale bei " + gleichBei.join("; ") : "Merkmale verschieden bei allen Maßstäben"}`);
}
console.log(paare.join("\n"));
